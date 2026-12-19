import { useState } from 'react';
import { Card, confirmAction, Field, toast } from '../lib/ui';
import { getSyncConfig, linkCode, linkDevice, linkWithCode, SETUP_SQL, syncNow, unlinkDevice, useSyncStatus } from '../lib/sync';

const copy = async (text: string, what: string) => {
  try { await navigator.clipboard.writeText(text); toast(`${what} copié`); } catch { toast('Copie impossible : sélectionne le texte et copie-le à la main'); }
};
const ago = (iso?: string) => {
  if (!iso) return 'jamais';
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 1 ? 'à l’instant' : m < 60 ? `il y a ${m} min` : new Date(iso).toLocaleString('fr-CA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};

export default function SyncSettings() {
  const st = useSyncStatus();
  const linked = !!getSyncConfig() && st.state !== 'off';
  const [url, setUrl] = useState('');
  const [key, setKey] = useState('');
  const [pass, setPass] = useState('');
  const [pass2, setPass2] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [guide, setGuide] = useState(false);
  const [showCode, setShowCode] = useState(false);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try { await fn(); } catch (e) { toast(e instanceof Error ? (e.name === 'OperationError' ? 'Phrase secrète différente de celle du coffre' : e.message) : 'Erreur'); }
    setBusy(false);
  };

  const activate = () => run(async () => {
    if (!/^(https:\/\/.+|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)/.test(url.trim())) throw new Error('Adresse du projet invalide (https://….supabase.co)');
    if (key.trim().length < 20) throw new Error('Clé publique invalide');
    if (pass.length < 12) throw new Error('Phrase secrète : 12 caractères minimum');
    if (pass !== pass2) throw new Error('Les deux phrases secrètes ne correspondent pas');
    const r = await linkDevice(url, key, pass, 'join', () => confirmAction('Un coffre existe déjà pour cette phrase secrète. Ses données vont remplacer celles de cet appareil. Continuer ?', 'Récupérer'));
    if (r === 'cancelled') return;
    toast(r === 'created' ? 'Coffre créé : cet appareil est synchronisé' : 'Données récupérées : appareil relié');
    setPass(''); setPass2('');
  });

  return (
    <Card title="Synchronisation entre appareils" glow={linked}>
      {linked ? (
        <div className="stack">
          <div className="row">
            <span className={`tag ${st.state === 'error' ? 'bad' : st.state === 'offline' ? 'gold' : 'ok'}`}>
              {st.state === 'syncing' ? 'Synchronisation…' : st.state === 'error' ? 'Erreur' : st.state === 'offline' ? 'Hors ligne' : 'Activée'}
            </span>
            <span className="muted small">Dernière synchronisation : {ago(st.last)}</span>
          </div>
          {st.state === 'error' && <p className="bad small">{st.message}</p>}
          <p className="muted small">Tes données sont chiffrées sur l’appareil avec ta phrase secrète avant d’être envoyées. Les changements apparaissent sur l’autre appareil en quelques secondes quand il est ouvert et connecté. Le fond d’écran reste propre à chaque appareil.</p>
          <div className="row">
            <button className="btn" disabled={busy || st.state === 'syncing'} onClick={() => run(syncNow)}>Synchroniser maintenant</button>
            <button className="btn ghost" onClick={() => setShowCode(!showCode)}>{showCode ? 'Masquer le code' : 'Relier un autre appareil'}</button>
          </div>
          {showCode && (
            <div className="stack">
              <p className="small">Sur l’autre appareil : Paramètres → Synchronisation → <b>« J’ai un code de liaison »</b>, puis colle ce code. Il donne accès à tes données : envoie-le-toi seulement (Quick Share, note personnelle…), ne le partage avec personne.</p>
              <textarea readOnly value={linkCode() ?? ''} aria-label="Code de liaison" style={{ fontFamily: 'var(--mono)', fontSize: 12, minHeight: 90 }} onFocus={(e) => e.target.select()} />
              <button className="btn sm" onClick={() => copy(linkCode() ?? '', 'Code de liaison')}>Copier le code</button>
            </div>
          )}
          <button className="btn sm ghost" onClick={async () => { if (await confirmAction('Arrêter la synchronisation sur cet appareil ? Tes données restent sur l’appareil et dans le coffre.', 'Déconnecter')) { unlinkDevice(); toast('Synchronisation désactivée sur cet appareil'); } }}>Déconnecter cet appareil</button>
        </div>
      ) : (
        <div className="stack">
          <p className="muted small">Relie ton téléphone et ton ordinateur grâce à ton propre projet Supabase gratuit. Tout est chiffré avec une phrase secrète que toi seul connais : personne d’autre, pas même Supabase, ne peut lire tes données. Facultatif : ADULTUS marche très bien sans.</p>
          <button className="btn sm ghost" onClick={() => setGuide(!guide)}>{guide ? 'Masquer le guide' : 'Comment préparer Supabase (5 min, une seule fois)'}</button>
          {guide && (
            <ol className="small" style={{ paddingLeft: 20, margin: 0 }}>
              <li>Va sur <b>supabase.com</b>, crée un compte gratuit, puis <b>New project</b> (nom : Adultus, région : Canada). Garde le mot de passe de la base quelque part.</li>
              <li>Dans le projet, ouvre <b>SQL Editor</b> → <b>New query</b>, colle le script ci-dessous et clique sur <b>Run</b>.</li>
              <li>Clique sur <b>Connect</b> (en haut) ou va dans <b>Project Settings → API Keys</b> : copie l’<b>URL du projet</b> et la <b>clé publique</b> (« publishable », commence par sb_publishable_, ou l’ancienne clé « anon »). N’utilise jamais la clé secrète.</li>
              <li>Colle-les ci-dessous, choisis une phrase secrète et touche <b>Activer</b>. Fais-le d’abord sur l’appareil qui a tes données.</li>
            </ol>
          )}
          {guide && <>
            <textarea readOnly value={SETUP_SQL} aria-label="Script SQL" style={{ fontFamily: 'var(--mono)', fontSize: 11, minHeight: 140 }} onFocus={(e) => e.target.select()} />
            <button className="btn sm" onClick={() => copy(SETUP_SQL, 'Script SQL')}>Copier le script SQL</button>
          </>}
          <div className="form">
            <Field label="URL du projet"><input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://xxxx.supabase.co" autoComplete="off" spellCheck={false} /></Field>
            <Field label="Clé publique (publishable / anon)"><input value={key} onChange={(e) => setKey(e.target.value)} placeholder="sb_publishable_…" autoComplete="off" spellCheck={false} /></Field>
            <Field label="Phrase secrète (12 caractères min.)" hint="La même sur tous tes appareils. Impossible à récupérer si tu l’oublies."><input type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="new-password" /></Field>
            <Field label="Confirme la phrase secrète"><input type="password" value={pass2} onChange={(e) => setPass2(e.target.value)} autoComplete="new-password" /></Field>
          </div>
          <p className="muted small">Si un coffre existe déjà pour cette phrase secrète, ses données <b>remplacent</b> celles de cet appareil. Sinon, un nouveau coffre est créé avec les données d’ici.</p>
          <button className="btn" disabled={busy} onClick={activate}>{busy ? 'Connexion…' : 'Activer la synchronisation'}</button>
          <details>
            <summary className="small" style={{ cursor: 'pointer', padding: '8px 0' }}>J’ai un code de liaison (appareil déjà relié)</summary>
            <div className="stack">
              <textarea value={code} onChange={(e) => setCode(e.target.value)} placeholder="ADX1:…" aria-label="Code de liaison" style={{ fontFamily: 'var(--mono)', fontSize: 12, minHeight: 80 }} />
              <button className="btn" disabled={busy || !code.trim()} onClick={() => run(async () => {
                if (!(await confirmAction('Les données du coffre vont remplacer celles de cet appareil. Continuer ?', 'Relier'))) return;
                await linkWithCode(code); setCode(''); toast('Appareil relié et synchronisé');
              })}>Relier cet appareil</button>
            </div>
          </details>
        </div>
      )}
    </Card>
  );
}
