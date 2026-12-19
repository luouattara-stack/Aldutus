import { Preferences } from '@capacitor/preferences';
import { isNative, safely } from './platform';

/**
 * Stockage local d'ADULTUS.
 * - Navigateur et Windows : localStorage.
 * - Android : localStorage + copie dans le stockage natif de l'application
 *   (SharedPreferences via @capacitor/preferences), restaurée au démarrage.
 */
let timer: ReturnType<typeof setTimeout> | undefined;
let pendingKey = '';
let pendingValue = '';

export function readSaved(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function persist(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch (e) {
    console.warn('[Adultus] Stockage local plein ou indisponible', e);
  }
  if (!isNative()) return;
  pendingKey = key;
  pendingValue = value;
  clearTimeout(timer);
  timer = setTimeout(() => void flushNative(), 700);
}

export async function flushNative(): Promise<void> {
  clearTimeout(timer);
  if (!pendingKey) return;
  const key = pendingKey, value = pendingValue;
  pendingKey = '';
  await safely('Sauvegarde native', () => Preferences.set({ key, value }));
}

/** À appeler avant de charger l'état : récupère la copie native si le WebView a été vidé. */
export async function restoreNative(key: string): Promise<void> {
  if (!isNative()) return;
  const res = await safely('Préférences', () => Preferences.get({ key }));
  const nativeValue = res?.value ?? null;
  const local = localStorage.getItem(key);
  if (nativeValue && nativeValue !== local) localStorage.setItem(key, nativeValue);
  else if (!nativeValue && local) await safely('Préférences', () => Preferences.set({ key, value: local }));
}
