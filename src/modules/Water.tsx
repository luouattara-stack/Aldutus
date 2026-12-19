import { useState } from 'react';
import { update, useStore } from '../store';
import { waterToday } from '../lib/calc';
import { Card, Chart, Field, PageHead, Ring, Stat, toast } from '../lib/ui';
import { addDays, fmtShort, num, today } from '../lib/util';

export function addWater(ml: number) {
  update((st) => { const d = today(); st.water.log[d] = Math.max(0, (st.water.log[d] ?? 0) + ml); });
}

export default function Water() {
  const s = useStore((x) => x);
  const w = waterToday(s);
  const [custom, setCustom] = useState('');
  const days = [...Array(14)].map((_, k) => addDays(today(), k - 13));
  const vals = days.map((d) => s.water.log[d] ?? 0);
  const reached = days.filter((d) => (s.water.log[d] ?? 0) >= s.water.goal).length;
  let streak = 0;
  for (let k = days.length - 1; k >= 0; k--) { if ((s.water.log[days[k]] ?? 0) >= s.water.goal) streak++; else if (k !== days.length - 1) break; }
  return (
    <div className="fade-in stack">
      <PageHead title="Hydratation" sub="Le compteur repart à zéro chaque jour automatiquement." />
      <div className="grid-2">
        <Card glow={w.pct >= 100}>
          <div style={{ display: 'grid', placeItems: 'center', padding: 10 }}>
            <Ring value={w.pct} size={200} label={<>{(w.ml / 1000).toFixed(2).replace('.', ',')} L</>} sub={`sur ${(s.water.goal / 1000).toFixed(1).replace('.', ',')} L`} />
          </div>
          <div className="row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn" onClick={() => addWater(250)}>+ 250 ml</button>
            <button className="btn" onClick={() => addWater(500)}>+ 500 ml</button>
            <button className="btn ghost" onClick={() => addWater(-250)} disabled={!w.ml}>− 250 ml</button>
          </div>
          <form className="row" style={{ marginTop: 10 }} onSubmit={(e) => { e.preventDefault(); const v = num(custom); if (v) { addWater(v); setCustom(''); } }}>
            <input className="grow" type="number" inputMode="numeric" placeholder="Quantité personnalisée (ml)" aria-label="Quantité personnalisée en millilitres" value={custom} onChange={(e) => setCustom(e.target.value)} />
            <button className="btn ghost" type="submit">Ajouter</button>
          </form>
          {w.pct >= 100 && <p className="ok" style={{ textAlign: 'center' }}>Objectif du jour atteint.</p>}
        </Card>
        <div className="stack">
          <div className="grid">
            <Card><Stat label="Série en cours" value={`${streak} j`} tone="ok" /></Card>
            <Card><Stat label="Objectif atteint" value={`${reached} / 14 j`} /></Card>
          </div>
          <Card title="Mon objectif">
            <Field label="Objectif quotidien (ml)" hint="Les besoins varient selon la personne, l’activité et la chaleur. Fixe un objectif qui te convient ; demande l’avis d’un professionnel de santé en cas de doute.">
              <input type="number" inputMode="numeric" step={100} value={s.water.goal} onChange={(e) => update((st) => { st.water.goal = Math.max(0, num(e.target.value)); })} />
            </Field>
          </Card>
          <Card title="Rappels d’hydratation (facultatif)">
            <div className="form">
              <Field label="Toutes les"><select value={s.water.remindEvery} onChange={(e) => { update((st) => { st.water.remindEvery = +e.target.value; }); toast(+e.target.value ? 'Rappels d’eau activés' : 'Rappels d’eau désactivés'); }}><option value={0}>Désactivé</option><option value={60}>1 heure</option><option value={90}>1 h 30</option><option value={120}>2 heures</option><option value={180}>3 heures</option></select></Field>
              <Field label="De"><input type="time" value={s.water.remindFrom} onChange={(e) => update((st) => { st.water.remindFrom = e.target.value; })} /></Field>
              <Field label="À"><input type="time" value={s.water.remindTo} onChange={(e) => update((st) => { st.water.remindTo = e.target.value; })} /></Field>
            </div>
          </Card>
        </div>
      </div>
      <Card title="14 derniers jours"><Chart ariaLabel="Eau bue par jour" bars labels={days.map(fmtShort)} series={[{ values: vals }]} format={(n) => (n / 1000).toFixed(1) + ' L'} /></Card>
    </div>
  );
}
