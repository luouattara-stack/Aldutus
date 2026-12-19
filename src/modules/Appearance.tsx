import { useState } from 'react';
import { update, useStore } from '../store';
import { compressBackground, setBgImage, useBgImage } from '../lib/background';
import { computeTheme, DEFAULT_APPEARANCE, PALETTES, paletteOf } from '../lib/theme';
import { Card, confirmAction, Field, Seg, toast } from '../lib/ui';
import { bgStyle } from './Backdrop';
import type { Appearance, Background, DisplayMode, PaletteId } from '../types';

const MODES: [DisplayMode, string][] = [['light', 'Clair'], ['dark', 'Sombre'], ['follow', 'Suivi des couleurs']];
const BG_MODES: [Background['mode'], string, string][] = [
  ['full', 'Tout l’écran', 'L’image remplit l’arrière-plan'],
  ['discreet', 'Discrète', 'L’image reste en retrait derrière les cartes'],
  ['blur', 'Floutée', 'Effet verre dépoli'],
  ['dim', 'Assombrie', 'Assombrissement automatique pour la lisibilité']
];

/** Aperçu d'une palette : fond, surface et bouton, dans le mode choisi. */
function Swatch({ ap, id, on, onPick }: { ap: Appearance; id: PaletteId; on: boolean; onPick: () => void }) {
  const t = computeTheme({ ...ap, palette: id }).vars;
  const p = paletteOf({ ...ap, palette: id });
  return (
    <button className={`swatch ${on ? 'on' : ''}`} onClick={onPick} aria-pressed={on} aria-label={`Palette ${p.name}`}
      style={{ background: `linear-gradient(160deg, ${t['--surface-solid']}, ${t['--bg']})`, color: t['--text'], boxShadow: on ? `0 0 0 2px ${p.accent}, 0 0 22px ${p.accent}88` : undefined }}>
      <span className="sw-dots"><i style={{ background: p.accent, boxShadow: `0 0 10px ${p.accent}` }} /><i style={{ background: p.secondary }} /><i style={{ background: p.deep }} /></span>
      <span className="sw-btn" style={{ background: t['--btn-grad'], color: t['--on-accent'] }}>Aa</span>
      <span className="sw-name">{p.name}</span>
    </button>
  );
}

export default function AppearanceSettings() {
  const ap = useStore((x) => x.settings.appearance);
  const image = useBgImage();
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<Appearance>) => update((st) => { Object.assign(st.settings.appearance, patch); });
  const setBg = (patch: Partial<Background>) => update((st) => { Object.assign(st.settings.appearance.bg, patch); });
  const st = bgStyle(ap.bg);
  const slider = (label: string, k: keyof Background, min: number, max: number, unit = ' %') => (
    <Field label={`${label} : ${ap.bg[k] as number}${unit}`}>
      <input type="range" min={min} max={max} value={ap.bg[k] as number} onChange={(e) => setBg({ [k]: +e.target.value })} />
    </Field>
  );

  return (
    <>
      <Card title="Apparence">
        <Field label="Mode d’affichage"><Seg value={ap.mode} onChange={(v) => set({ mode: v })} options={MODES} /></Field>
        <p className="muted small" style={{ marginTop: 6 }}>{ap.mode === 'follow' ? 'Le fond et les cartes prennent les nuances de la palette choisie.' : ap.mode === 'light' ? 'Fond ivoire doux, texte sombre.' : 'Anthracite et noir profond, relief et halos discrets (par défaut).'}</p>
        <div className="label" style={{ margin: '14px 0 8px' }}>Palette</div>
        <div className="swatches">
          {PALETTES.map((p) => <Swatch key={p.id} ap={ap} id={p.id} on={ap.palette === p.id} onPick={() => set({ palette: p.id })} />)}
          <label className={`swatch custom ${ap.palette === 'custom' ? 'on' : ''}`} style={{ background: `linear-gradient(160deg, ${ap.custom}, #0b0d0d)` }}>
            <input type="color" value={ap.custom} aria-label="Couleur personnalisée" onChange={(e) => set({ palette: 'custom', custom: e.target.value })} onClick={() => set({ palette: 'custom' })} />
            <span className="sw-name">Personnalisée</span>
          </label>
        </div>
        <div className="form" style={{ marginTop: 14 }}>
          <Field label={`Intensité des effets lumineux : ${ap.glow} %`}><input type="range" min={0} max={100} value={ap.glow} onChange={(e) => set({ glow: +e.target.value })} /></Field>
          <Field label={`Opacité des cartes : ${ap.cardOpacity} %`}><input type="range" min={40} max={100} value={ap.cardOpacity} onChange={(e) => set({ cardOpacity: +e.target.value })} /></Field>
        </div>
        <button className="btn sm ghost" style={{ marginTop: 10 }} onClick={async () => {
          if (await confirmAction('Revenir à l’apparence d’origine (Émeraude, mode sombre) ? Ton image de fond est conservée.', 'Réinitialiser')) {
            update((x) => { x.settings.appearance = structuredClone(DEFAULT_APPEARANCE); });
            toast('Apparence réinitialisée');
          }
        }}>Réinitialiser l’apparence</button>
      </Card>

      <Card title="Arrière-plan">
        <div className="bg-preview" aria-label="Aperçu de l’arrière-plan">
          {image ? <><img src={image} alt="" style={st.img} /><div className="veil" style={st.veil} /></> : <div className="bg-empty">Fond du thème</div>}
          <div className="bg-sample">
            <div className="bg-sample-time">20:45</div>
            <div className="card bg-sample-card"><span className="label">Hydratation</span><div className="bar"><i style={{ width: '62%' }} /></div></div>
          </div>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <label className="btn">{busy ? 'Chargement…' : image ? 'Changer d’image' : 'Choisir une image'}
            <input type="file" accept="image/*" hidden onChange={async (e) => {
              const f = e.target.files?.[0]; e.target.value = '';
              if (!f) return;
              setBusy(true);
              try {
                const data = await compressBackground(f);
                if (setBgImage(data)) { setBg({ x: 50, y: 50, zoom: 100 }); toast('Fond d’écran appliqué'); } else toast('Image trop lourde pour le stockage local');
              } catch { toast('Image illisible'); }
              setBusy(false);
            }} />
          </label>
          {image && <button className="btn ghost" onClick={async () => { if (await confirmAction('Retirer le fond d’écran et revenir au fond du thème ?', 'Réinitialiser')) { setBgImage(null); setBg({ ...DEFAULT_APPEARANCE.bg }); } }}>Réinitialiser le fond</button>}
        </div>
        <p className="muted small" style={{ marginTop: 6 }}>Galerie sur Android, fichiers sur Windows. L’image est compressée et gardée sur l’appareil, disponible hors ligne.</p>
        {image && (
          <div className="stack" style={{ marginTop: 10 }}>
            <div className="mode-pick">{BG_MODES.map(([m, l, d]) => <button key={m} className={ap.bg.mode === m ? 'on' : ''} onClick={() => setBg({ mode: m })}><b>{l}</b><span>{d}</span></button>)}</div>
            <div className="form">
              {slider('Cadrage horizontal', 'x', 0, 100)}
              {slider('Cadrage vertical', 'y', 0, 100)}
              {slider('Zoom', 'zoom', 100, 250)}
              {slider('Luminosité', 'brightness', 30, 130)}
              {slider('Voile', 'veil', 0, 90)}
            </div>
            <Field label="Couleur du voile"><Seg value={ap.bg.veilTint} onChange={(v) => setBg({ veilTint: v })} options={[['dark', 'Sombre'], ['theme', 'Couleur du thème']]} /></Field>
            <label className="item" style={{ cursor: 'pointer' }}><input type="checkbox" checked={ap.bg.blur} onChange={(e) => setBg({ blur: e.target.checked })} /><span className="grow">Flou</span></label>
          </div>
        )}
      </Card>
    </>
  );
}
