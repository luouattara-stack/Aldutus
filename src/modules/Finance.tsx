import { useState } from 'react';
import { defaultSalaryCalc, update, useStore } from '../store';
import { computeSalary, CURRENCIES, formatMoney, PERIOD_LABELS, PERIOD_ORDER, perYear } from '../lib/salary';
import { taxRate } from '../lib/calc';
import { Card, confirmAction, Field, Icon, PageHead, Seg, toast } from '../lib/ui';
import { num, round1, uid } from '../lib/util';
import Salary from './Salary';
import type { SalaryCalcConfig, SalaryPeriod } from '../types';

export default function Finance() {
  const [tab, setTab] = useState<'calc' | 'jobs'>('calc');
  return (
    <div className="fade-in">
      <PageHead title="Finance" sub={tab === 'calc' ? 'Calcul de salaire : saisis un montant dans n’importe quelle période.' : 'Emplois, heures et revenus reçus.'}
        action={<Seg value={tab} onChange={setTab} options={[['calc', 'Calcul de salaire'], ['jobs', 'Emplois et revenus']]} />} />
      {tab === 'calc' ? <SalaryCalculator /> : <Salary embedded />}
    </div>
  );
}

function SalaryCalculator() {
  const c = useStore((x) => x.salaryCalc.current);
  const saved = useStore((x) => x.salaryCalc.saved);
  const tax = useStore((x) => x.tax);
  const [raw, setRaw] = useState<string | null>(null);
  const [opts, setOpts] = useState(false);
  const [cfgName, setCfgName] = useState('');
  const set = (patch: Partial<SalaryCalcConfig>) => update((st) => { Object.assign(st.salaryCalc.current, patch); });
  const r = computeSalary(c);
  const py = perYear(c);
  const fmt = (v: number) => formatMoney(v, c.currency);
  const main = c.kind === 'brut' ? r.gross : r.net, other = c.kind === 'brut' ? r.net : r.gross;
  // Changer de période garde le même salaire : le montant est converti.
  const switchPeriod = (p: SalaryPeriod) => { setRaw(null); set({ period: p, amount: Math.round(r.base[p] * 100) / 100 }); };
  const daysYear = c.daysAuto ? c.daysPerWeek * c.weeksPerYear : c.daysPerYear;

  return (
    <div className="stack">
      <Card glow className="calc-head">
        <h2 style={{ marginBottom: 12 }}>Calcul de salaire</h2>
        <div className="calc-input">
          <input aria-label="Montant" inputMode="decimal" value={raw ?? (c.amount ? String(c.amount).replace('.', ',') : '')} placeholder="0"
            onChange={(e) => { setRaw(e.target.value); set({ amount: num(e.target.value.replace(/\s/g, '').replace(',', '.')) }); }}
            onBlur={() => setRaw(null)} />
          <select aria-label="Devise" value={c.currency} onChange={(e) => set({ currency: e.target.value })}>{CURRENCIES.map(([k, l]) => <option key={k} value={k} title={l}>{k}</option>)}</select>
        </div>
        <div className="period-pick" role="radiogroup" aria-label="Période du montant saisi">
          {PERIOD_ORDER.map((p) => <button key={p} role="radio" aria-checked={c.period === p} className={c.period === p ? 'on' : ''} onClick={() => switchPeriod(p)}>{PERIOD_LABELS[p].replace('Toutes les deux semaines', '2 semaines')}</button>)}
        </div>
        <div className="row between" style={{ marginTop: 12 }}>
          <Seg value={c.kind} onChange={(v) => { setRaw(null); set({ kind: v }); }} options={[['brut', 'Montant brut'], ['net', 'Montant net']]} />
          <button className="btn sm ghost" onClick={async () => { if (await confirmAction('Remettre le calculateur à zéro ?', 'Réinitialiser')) { setRaw(null); update((st) => { st.salaryCalc.current = defaultSalaryCalc(); }); } }}><Icon name="close" size={16} /> Réinitialiser</button>
        </div>
      </Card>

      {!r.valid ? <Card><p className="bad">Vérifie les paramètres : le nombre d’heures, de jours ou de semaines ne peut pas être nul.</p></Card> : (
        <div className="salary-grid">
          {PERIOD_ORDER.map((p) => (
            <button key={p} className={`card salary-card ${c.period === p ? 'selected' : ''} ${p === 'annee' || p === 'mois' ? 'big' : ''}`} onClick={() => switchPeriod(p)} aria-label={`${PERIOD_LABELS[p]} : ${fmt(main[p])}`}>
              <span className="label">{PERIOD_LABELS[p]}</span>
              <span className="salary-v">{fmt(main[p])}</span>
              <span className="muted small">{c.kind === 'brut' ? 'Brut' : 'Net'} · {c.kind === 'brut' ? 'net estimé' : 'brut estimé'} {fmt(other[p])}</span>
              {c.period === p && <span className="tag ok">Montant saisi</span>}
            </button>
          ))}
        </div>
      )}

      <p className="muted small">
        {c.kind === 'brut' ? 'Les montants affichés sont des salaires BRUTS (avant impôts et retenues).' : 'Les montants affichés sont des salaires NETS (après retenues).'} Le {c.kind === 'brut' ? 'net' : 'brut'} est une estimation basée sur {round1(c.deduction)} % de retenues : ce n’est pas un calcul fiscal officiel.
        {c.overtime && r.overtimeYear > 0 && ` Heures supplémentaires incluses : ${fmt(r.overtimeYear)} par an.`}
      </p>

      <Card title="Paramètres de calcul" action={<button className="btn sm ghost" onClick={() => setOpts(!opts)}>{opts ? 'Masquer' : 'Modifier'}</button>}>
        <div className="muted small">{c.hoursPerDay} h/jour · {c.daysPerWeek} j/semaine · {c.weeksPerYear} semaines/an · {round1(daysYear)} jours/an · {round1(py.heure)} h/an · 12 mois · {round1(py['deux-semaines'])} paies aux 2 semaines</div>
        {opts && (
          <div className="stack" style={{ marginTop: 12 }}>
            <div className="form">
              <Field label="Heures travaillées par jour"><input type="number" inputMode="decimal" step={0.5} value={c.hoursPerDay} onChange={(e) => set({ hoursPerDay: num(e.target.value) })} /></Field>
              <Field label="Jours travaillés par semaine"><input type="number" inputMode="decimal" step={0.5} value={c.daysPerWeek} onChange={(e) => set({ daysPerWeek: num(e.target.value) })} /></Field>
              <Field label="Semaines travaillées par année"><input type="number" inputMode="decimal" value={c.weeksPerYear} onChange={(e) => set({ weeksPerYear: num(e.target.value) })} /></Field>
              <Field label="Jours de travail par année" hint={c.daysAuto ? 'Calculé : jours/semaine × semaines' : 'Valeur de ton contrat'}>
                <input type="number" inputMode="decimal" value={round1(daysYear)} onChange={(e) => set({ daysPerYear: num(e.target.value), daysAuto: false })} />
              </Field>
            </div>
            {!c.daysAuto && <button className="btn sm ghost" onClick={() => set({ daysAuto: true })}>Recalculer les jours automatiquement</button>}
            <div className="form">
              <Field label="Retenues estimées (%)" hint="Impôts, RRQ/RPC, assurance-emploi…">
                <input type="number" inputMode="decimal" step={0.5} value={c.deduction} onChange={(e) => set({ deduction: num(e.target.value) })} />
              </Field>
            </div>
            <button className="btn sm ghost" onClick={() => set({ deduction: round1(taxRate(tax) * 100) })}>Utiliser mes retenues de « Emplois » ({round1(taxRate(tax) * 100)} %)</button>
            <label className="item" style={{ cursor: 'pointer' }}><input type="checkbox" checked={c.overtime} onChange={(e) => set({ overtime: e.target.checked })} /><span className="grow">Inclure les heures supplémentaires</span></label>
            {c.overtime && (
              <div className="form">
                <Field label="Heures supplémentaires par semaine"><input type="number" inputMode="decimal" step={0.5} value={c.overtimeHours} onChange={(e) => set({ overtimeHours: num(e.target.value) })} /></Field>
                <Field label="Majoration (× taux horaire)"><input type="number" inputMode="decimal" step={0.25} value={c.overtimeRate} onChange={(e) => set({ overtimeRate: num(e.target.value) })} /></Field>
              </div>
            )}
          </div>
        )}
      </Card>

      <Card title="Configurations enregistrées">
        <form className="row" style={{ marginBottom: 8 }} onSubmit={(e) => {
          e.preventDefault();
          update((st) => { st.salaryCalc.saved.push({ id: uid(), name: cfgName.trim() || `${fmt(c.amount)} ${PERIOD_LABELS[c.period].toLowerCase()}`, config: structuredClone(st.salaryCalc.current) }); });
          setCfgName('');
          toast('Configuration enregistrée');
        }}>
          <input className="grow" aria-label="Nom de la configuration" placeholder="Nom (ex. Offre entrepôt)" value={cfgName} onChange={(e) => setCfgName(e.target.value)} />
          <button className="btn" type="submit">Enregistrer</button>
        </form>
        {saved.length ? (
          <div className="list">{saved.map((x) => (
            <div key={x.id} className="item">
              <span className="grow">{x.name}<div className="muted small">{formatMoney(x.config.amount, x.config.currency)} · {PERIOD_LABELS[x.config.period].toLowerCase()} · {x.config.kind}</div></span>
              <button className="btn sm ghost" onClick={() => { setRaw(null); update((st) => { st.salaryCalc.current = structuredClone(x.config); }); toast('Configuration chargée'); }}>Charger</button>
              <button className="icon-btn" aria-label={`Supprimer ${x.name}`} onClick={() => update((st) => { st.salaryCalc.saved = st.salaryCalc.saved.filter((y) => y.id !== x.id); })}><Icon name="trash" size={16} /></button>
            </div>
          ))}</div>
        ) : <p className="muted small">Facultatif : enregistre un contrat ou une offre d’emploi pour la retrouver plus tard.</p>}
      </Card>
    </div>
  );
}
