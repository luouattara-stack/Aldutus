import { useRef, useState } from 'react';
import { backupJson, defaultState, parseBackup, replaceState, update, useStore } from '../store';
import { Card, confirmAction, Field, PageHead, Seg, toast } from '../lib/ui';
import { exportFile } from '../native/files';
import { notificationsAllowed } from '../native/notify';
import { detectPlatform } from '../native/platform';
import { go } from './Shared';

export const ACCENTS: [string, string][] = [['#046B50', 'Émeraude'], ['#8A6A22', 'Or'], ['#1F5F8B', 'Bleu'], ['#5B3A8C', 'Violet'], ['#A4472F', 'Corail']];

export default function Settings() {
  const s = useStore((x) => x.settings);
  const water = useStore((x) => x.water.goal);
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<typeof s>) => update((st) => { Object.assign(st.settings, patch); });
  const size = new Blob([backupJson()]).size;
  return (
    <div className="fade-in stack">
      <PageHead title="Paramètres" sub="Tout est enregistré sur cet appareil. Aucun compte, aucune connexion requise." />
      <div className="grid-2">
        <Card title="Profil">
          <Field label="Prénom (pour l’accueil)"><input value={s.name} onChange={(e) => set({ name: e.target.value })} /></Field>
        </Card>
        <Card title="Apparence">
          <Field label="Thème"><Seg value={s.theme} onChange={(v) => set({ theme: v })} options={[['dark', 'Sombre'], ['light', 'Clair']]} /></Field>
          <div className="field"><span className="label">Couleur d’accent</span>
            <div className="row">{ACCENTS.map(([c, l]) => <button key={c} aria-label={l} title={l} onClick={() => set({ accent: c })} style={{ width: 36, height: 36, borderRadius: 999, background: c, border: s.accent === c ? '3px solid var(--text)' : '2px solid transparent', cursor: 'pointer' }} />)}</div>
          </div>
          <label className="item" style={{ cursor: 'pointer' }}><input type="checkbox" checked={s.rightPanel} onChange={(e) => set({ rightPanel: e.target.checked })} /><span className="grow">Colonne de droite (ordinateur) : calendrier, rappels, objectifs</span></label>
        </Card>
        <Card title="Notifications et rappels">
          <label className="item" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={s.notifications} onChange={async (e) => {
              const on = e.target.checked;
              if (on) { const ok = await notificationsAllowed(true); if (!ok) toast('Permission refusée : active les notifications d’Adultus dans les réglages du téléphone'); }
              set({ notifications: on });
            }} />
            <span className="grow">Activer les notifications locales</span>
          </label>
          <button className="btn sm ghost" onClick={() => go('goals')}>Configurer mes rappels</button>
          <button className="btn sm ghost" style={{ marginLeft: 8 }} onClick={() => go('water')}>Rappels d’eau</button>
        </Card>
        <Card title="Unités et objectifs">
          <Field label="Unités"><Seg value={s.units} onChange={(v) => set({ units: v })} options={[['metric', 'kg, cm'], ['imperial', 'lb, po']]} /></Field>
          <p className="muted small">Objectif d’eau : {water} ml · tes objectifs personnels se règlent dans « Objectifs et rappels ».</p>
        </Card>
        <Card title="Sauvegarde">
          <p className="muted small">Données : {(size / 1024).toFixed(0)} Ko. Exporte régulièrement un fichier de sauvegarde (Google Drive, courriel, carte SD…).</p>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <button className="btn" disabled={busy} onClick={async () => { setBusy(true); const ok = await exportFile(backupJson()); setBusy(false); toast(ok ? 'Sauvegarde exportée' : 'Export impossible'); }}>Exporter une sauvegarde</button>
            <button className="btn ghost" onClick={() => file.current?.click()}>Restaurer</button>
            <input ref={file} type="file" accept="application/json,.json" hidden onChange={async (e) => {
              const f = e.target.files?.[0]; e.target.value = '';
              if (!f) return;
              try {
                const data = parseBackup(await f.text());
                if (await confirmAction('Remplacer toutes les données actuelles par cette sauvegarde ?', 'Restaurer')) { replaceState(data); toast('Sauvegarde restaurée'); }
              } catch { toast('Fichier de sauvegarde invalide'); }
            }} />
          </div>
        </Card>
        <Card title="Réinitialiser">
          <p className="muted small">Efface toutes les données de l’application sur cet appareil.</p>
          <button className="btn ghost" onClick={async () => { if (await confirmAction('Tout effacer ? Cette action est irréversible sans sauvegarde.', 'Tout effacer')) { replaceState(defaultState()); toast('Application réinitialisée'); } }}>Tout effacer</button>
        </Card>
      </div>
      <p className="muted small">ADULTUS 3.0 · {detectPlatform()} · fonctionne hors connexion, sans intelligence artificielle, sans clé API ni abonnement.</p>
    </div>
  );
}
