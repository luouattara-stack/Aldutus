/**
 * Synchronisation entre appareils (facultative), via le projet Supabase gratuit de l'utilisateur.
 *
 * - Chiffrement de bout en bout : la phrase secrète ne quitte jamais l'appareil. Elle produit
 *   (PBKDF2, 310 000 itérations) une clé AES-256-GCM, l'identifiant du coffre et un jeton d'écriture.
 *   Le serveur ne stocke qu'un bloc chiffré illisible.
 * - Fusion à trois voies (dernier état synchronisé, cet appareil, l'autre appareil) : les
 *   changements faits des deux côtés sont conservés ; en cas de conflit sur un même élément,
 *   la modification de cet appareil l'emporte.
 * - Concurrence optimiste : le serveur refuse une écriture basée sur une version périmée.
 */
import { useSyncExternalStore } from 'react';
import { getState, replaceState, subscribe } from '../store';

const CFG_KEY = 'adultus3-sync';
const BASE_KEY = 'adultus3-sync-base';
const SALT = 'adultus-sync-v1';

export interface SyncConfig { url: string; apikey: string; vault: string; token: string; key: string; version: number; last?: string }
export interface SyncStatus { state: 'off' | 'idle' | 'syncing' | 'error' | 'offline'; message?: string; last?: string }

/* ---------- état observable ---------- */
let status: SyncStatus = { state: 'off' };
const listeners = new Set<() => void>();
const setStatus = (s: SyncStatus) => { status = s; listeners.forEach((l) => l()); };
export const useSyncStatus = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => status);

const load = <T,>(k: string): T | null => { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : null; } catch { return null; } };
const save = (k: string, v: unknown) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage plein */ } };
export const getSyncConfig = (): SyncConfig | null => load<SyncConfig>(CFG_KEY);

/* ---------- outils ---------- */
const enc = new TextEncoder(), dec = new TextDecoder();
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (h: string) => new Uint8Array(h.match(/../g)?.map((x) => parseInt(x, 16)) ?? []);
const b64 = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Response(new Blob([data as BlobPart]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}

/** Dérive la clé, l'identifiant du coffre et le jeton d'écriture à partir de la phrase secrète. */
export async function deriveSecrets(passphrase: string): Promise<{ vault: string; token: string; key: string }> {
  const base = await crypto.subtle.importKey('raw', enc.encode(passphrase.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(SALT), iterations: 310_000 }, base, 768));
  return { key: hex(bits.slice(0, 32)), vault: hex(bits.slice(32, 64)), token: hex(bits.slice(64, 96)) };
}

async function aesKey(h: string) { return crypto.subtle.importKey('raw', unhex(h) as BufferSource, 'AES-GCM', false, ['encrypt', 'decrypt']); }

async function encrypt(obj: unknown, keyHex: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const packed = await pipe(enc.encode(JSON.stringify(obj)), new CompressionStream('gzip'));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(keyHex), packed as BufferSource));
  return 'v1.' + b64(iv) + '.' + b64(ct);
}
async function decrypt(text: string, keyHex: string): Promise<unknown> {
  const [v, iv, ct] = text.split('.');
  if (v !== 'v1') throw new Error('Format inconnu');
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, await aesKey(keyHex), unb64(ct)));
  return JSON.parse(dec.decode(await pipe(plain, new DecompressionStream('gzip'))));
}

/* ---------- serveur (fonctions SQL adultus_get / adultus_put) ---------- */
async function rpc<T>(c: Pick<SyncConfig, 'url' | 'apikey'>, fn: string, body: unknown): Promise<T> {
  const headers: Record<string, string> = { apikey: c.apikey, 'Content-Type': 'application/json' };
  if (c.apikey.startsWith('eyJ')) headers.Authorization = `Bearer ${c.apikey}`; // ancienne clé « anon »
  const r = await fetch(`${c.url.replace(/\/+$/, '')}/rest/v1/rpc/${fn}`, { method: 'POST', headers, body: JSON.stringify(body) });
  if (!r.ok) {
    const t = await r.text().catch(() => '');
    if (r.status === 404 || /adultus_(get|put)/.test(t) && /not find|does not exist/i.test(t)) throw new Error('Fonctions introuvables : exécute le script SQL dans Supabase.');
    if (/forbidden/.test(t)) throw new Error('Jeton refusé : ce coffre appartient à une autre phrase secrète.');
    if (r.status === 401) throw new Error('Clé Supabase refusée : vérifie la clé publique.');
    throw new Error(`Serveur : erreur ${r.status}`);
  }
  return (await r.json()) as T;
}
const getRemote = async (c: SyncConfig) => (await rpc<{ data: string; version: number }[]>(c, 'adultus_get', { p_id: c.vault }))[0] ?? null;
const putRemote = (c: SyncConfig, data: string, base: number) => rpc<number>(c, 'adultus_put', { p_id: c.vault, p_token: c.token, p_data: data, p_base: base });

/* ---------- fusion à trois voies ---------- */
type J = unknown;
const isObj = (x: J): x is Record<string, J> => !!x && typeof x === 'object' && !Array.isArray(x);
const same = (a: J, b: J) => a === b || JSON.stringify(a) === JSON.stringify(b);
const keyed = (x: J): x is { id: string }[] => Array.isArray(x) && x.length > 0 && x.every((i) => isObj(i) && typeof i.id === 'string');

export function merge3(base: J, local: J, remote: J): J {
  if (same(local, remote)) return local;
  if (same(local, base)) return remote;
  if (same(remote, base)) return local;
  if (isObj(local) && isObj(remote)) {
    const b = isObj(base) ? base : {};
    const out: Record<string, J> = {};
    for (const k of new Set([...Object.keys(local), ...Object.keys(remote)])) {
      const v = merge3(b[k], local[k], remote[k]);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  const arrs = [base, local, remote].filter(Array.isArray) as J[][];
  if (Array.isArray(local) && Array.isArray(remote) && arrs.every((a) => !a.length || keyed(a)) && (keyed(local) || keyed(remote))) {
    const map = (a: J) => new Map((Array.isArray(a) ? (a as { id: string }[]) : []).map((i) => [i.id, i as J]));
    const B = map(base), L = map(local), R = map(remote);
    const ids = [...L.keys(), ...[...R.keys()].filter((id) => !L.has(id))];
    return ids.map((id) => merge3(B.get(id), L.get(id), R.get(id))).filter((v) => v !== undefined);
  }
  return local; // conflit sur une valeur simple : cet appareil l'emporte
}

/** Ce qui reste propre à chaque appareil : la séance en cours. */
function keepLocalOnly(merged: J, local: J): J {
  if (isObj(merged) && isObj(local) && isObj(merged.fitness) && isObj(local.fitness)) {
    const f = { ...merged.fitness };
    if (local.fitness.active === undefined) delete f.active; else f.active = local.fitness.active;
    return { ...merged, fitness: f };
  }
  return merged;
}

/* ---------- moteur ---------- */
let running: Promise<void> | null = null;
let again = false;

/** Synchronise maintenant (télécharge, fusionne, envoie). */
export function syncNow(): Promise<void> {
  if (running) { again = true; return running; }
  running = (async () => {
    do { again = false; await syncOnce(); } while (again);
  })().finally(() => { running = null; });
  return running;
}

async function syncOnce(): Promise<void> {
  const c = getSyncConfig();
  if (!c) { setStatus({ state: 'off' }); return; }
  if (!navigator.onLine) { setStatus({ state: 'offline', last: c.last }); return; }
  setStatus({ state: 'syncing', last: c.last });
  try {
    for (let attempt = 0; attempt < 4; attempt++) {
      const remote = await getRemote(c);
      const local = getState();
      const base = load<J>(BASE_KEY);
      let next: J = local;
      if (remote) {
        if (remote.version === c.version && same(local, base)) break; // rien de neuf
        next = remote.version === c.version ? local : keepLocalOnly(merge3(base, local, await decrypt(remote.data, c.key)), local);
      }
      if (!same(next, local)) replaceState(next);
      const merged = getState();
      if (remote && same(merged, await decrypt(remote.data, c.key))) {
        c.version = remote.version;
      } else {
        const v = await putRemote(c, await encrypt(merged, c.key), remote ? remote.version : 0);
        if (v < 0) continue; // l'autre appareil a écrit entre-temps : on recommence
        c.version = v;
      }
      save(BASE_KEY, merged);
      break;
    }
    c.last = new Date().toISOString();
    save(CFG_KEY, c);
    setStatus({ state: 'idle', last: c.last });
  } catch (e) {
    const msg = e instanceof Error ? (e.name === 'OperationError' ? 'Déchiffrement impossible : phrase secrète différente.' : e.message === 'Failed to fetch' ? 'Serveur injoignable (projet en pause ou adresse incorrecte ?)' : e.message) : 'Erreur inconnue';
    setStatus({ state: 'error', message: msg, last: c.last });
  }
}

/**
 * Relie cet appareil. mode « join » : récupère les données du coffre (remplace celles de cet appareil) ;
 * « merge » : fusionne les deux ; « create » : envoie les données de cet appareil dans un nouveau coffre.
 */
export async function linkDevice(url: string, apikey: string, passphrase: string, mode: 'join' | 'merge' | 'auto' = 'auto', confirmJoin?: () => Promise<boolean>): Promise<'created' | 'joined' | 'merged' | 'cancelled'> {
  const s = await deriveSecrets(passphrase);
  const c: SyncConfig = { url: url.trim().replace(/\/+$/, ''), apikey: apikey.trim(), ...s, version: 0 };
  const remote = await getRemote(c);
  if (!remote) {
    const v = await putRemote(c, await encrypt(getState(), c.key), 0);
    if (v < 0) throw new Error('Réessaie dans un instant.');
    save(CFG_KEY, { ...c, version: v, last: new Date().toISOString() });
    save(BASE_KEY, getState());
    setStatus({ state: 'idle', last: new Date().toISOString() });
    return 'created';
  }
  const data = await decrypt(remote.data, c.key);
  if (confirmJoin && !(await confirmJoin())) return 'cancelled';
  if (mode === 'join' || mode === 'auto') {
    replaceState(data);
    save(BASE_KEY, getState());
    save(CFG_KEY, { ...c, version: remote.version, last: new Date().toISOString() });
    setStatus({ state: 'idle', last: new Date().toISOString() });
    return 'joined';
  }
  // Fusion sans historique commun : base vide, les listes sont réunies.
  save(BASE_KEY, {});
  save(CFG_KEY, { ...c, version: -1 });
  await syncNow();
  return 'merged';
}

export function unlinkDevice(): void {
  save(CFG_KEY, null);
  save(BASE_KEY, null);
  setStatus({ state: 'off' });
}

/** Code de liaison : permet de relier un autre appareil sans retaper l'adresse, la clé et la phrase. */
export function linkCode(): string | null {
  const c = getSyncConfig();
  return c ? 'ADX1:' + btoa(JSON.stringify({ u: c.url, a: c.apikey, v: c.vault, t: c.token, k: c.key })) : null;
}
export async function linkWithCode(code: string): Promise<'joined'> {
  const j = JSON.parse(atob(code.trim().replace(/^ADX1:/, ''))) as { u: string; a: string; v: string; t: string; k: string };
  const c: SyncConfig = { url: j.u, apikey: j.a, vault: j.v, token: j.t, key: j.k, version: 0 };
  const remote = await getRemote(c);
  if (!remote) throw new Error('Coffre introuvable.');
  replaceState(await decrypt(remote.data, c.key));
  save(BASE_KEY, getState());
  save(CFG_KEY, { ...c, version: remote.version, last: new Date().toISOString() });
  setStatus({ state: 'idle', last: new Date().toISOString() });
  return 'joined';
}

/** Démarre la synchronisation automatique : au lancement, après chaque changement, au retour du réseau. */
let started = false;
export function startAutoSync(): void {
  if (started) return;
  started = true;
  const c = getSyncConfig();
  setStatus(c ? { state: 'idle', last: c.last } : { state: 'off' });
  let t = 0;
  const soon = (ms: number) => { clearTimeout(t); t = window.setTimeout(() => { if (getSyncConfig()) void syncNow(); }, ms); };
  subscribe(() => { if (getSyncConfig() && !running) soon(4000); });
  window.addEventListener('online', () => soon(500));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') soon(300); });
  setInterval(() => { if (document.visibilityState === 'visible') soon(0); }, 60_000);
  soon(800);
}

export const SETUP_SQL = `-- ADULTUS : coffre de synchronisation chiffré (à exécuter une fois dans Supabase → SQL Editor)
create table if not exists public.adultus_vaults (
  id text primary key,
  token_hash text not null,
  data text not null,
  version bigint not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.adultus_vaults enable row level security;
revoke all on public.adultus_vaults from anon, authenticated;

create or replace function public.adultus_get(p_id text)
returns table(data text, version bigint)
language sql security definer set search_path = public as $$
  select data, version from adultus_vaults where id = p_id;
$$;

create or replace function public.adultus_put(p_id text, p_token text, p_data text, p_base bigint)
returns bigint language plpgsql security definer set search_path = public as $$
declare cur adultus_vaults%rowtype; h text := encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
begin
  if length(p_data) > 8000000 then raise exception 'too_large'; end if;
  select * into cur from adultus_vaults where id = p_id for update;
  if not found then
    if p_base <> 0 then return -1; end if;
    insert into adultus_vaults(id, token_hash, data) values (p_id, h, p_data);
    return 1;
  end if;
  if cur.token_hash <> h then raise exception 'forbidden'; end if;
  if cur.version <> p_base then return -1; end if;
  update adultus_vaults set data = p_data, version = cur.version + 1, updated_at = now() where id = p_id;
  return cur.version + 1;
end $$;

grant execute on function public.adultus_get(text) to anon;
grant execute on function public.adultus_put(text, text, text, bigint) to anon;`;
