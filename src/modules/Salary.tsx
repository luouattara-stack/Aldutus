import { useState } from 'react';
import { update, useStore } from '../store';
import { jobPay, lastMonths, monthIncomes, PERIODS, taxRate, totalMonthlyGross, totalMonthlyNet } from '../lib/calc';
import { Card, Chart, confirmAction, Empty, Field, Icon, Modal, NumberInput, PageHead, Seg, Stat, toast } from '../lib/ui';
import { fmtMonth, fmtShort, money, num, today, uid } from '../lib/util';
import type { Income, IncomeType, Job, PayFrequency } from '../types';

const FREQS: PayFrequency[] = ['hebdomadaire', 'aux deux semaines', 'deux fois par mois', 'mensuelle'];
const TYPES: IncomeType[] = ['Salaire', 'Prime', 'Pourboires', 'Remboursement', 'Autre'];

export default function Salary({ embedded }: { embedded?: boolean }) {
  const s = useStore((x) => x);
  const [tab, setTab] = useState<'calc' | 'incomes'>('calc');
  const [form, setForm] = useState<Income | null>(null);
  const setJob = (id: string, patch: Partial<Job>) => update((st) => { Object.assign(st.jobs.find((j) => j.id === id) as Job, patch); });
  const r = taxRate(s.tax);
  const months = lastMonths(6);

  return (
    <div className="fade-in">
      {embedded ? (
        <div className="row between" style={{ marginBottom: 14 }}>
          <span className="muted">Tes emplois, tes heures et l’argent réellement reçu.</span>
          <Seg value={tab} onChange={setTab} options={[['calc', 'Mes emplois'], ['incomes', 'Revenus reçus']]} />
        </div>
      ) : (
        <PageHead title="Salaire" sub="Calcule ton salaire selon tes heures et suis l’argent réellement reçu."
          action={<Seg value={tab} onChange={setTab} options={[['calc', 'Calculateur'], ['incomes', 'Revenus reçus']]} />} />
      )}
      <div className="grid" style={{ marginBottom: 16 }}>
        <Card><Stat label="Brut estimé / mois" value={money(totalMonthlyGross(s))} /></Card>
        <Card glow><Stat label="Net estimé / mois" value={money(totalMonthlyNet(s))} tone="gold" hint={`après ${Math.round(r * 1000) / 10} % de retenues`} /></Card>
        <Card><Stat label="Reçu ce mois-ci" value={money(monthIncomes(s))} hint="revenus enregistrés" /></Card>
      </div>

      {tab === 'calc' ? (
        <div className="stack">
          {s.jobs.map((j) => {
            const p = jobPay(j, s.tax);
            return (
              <Card key={j.id} title={j.name || 'Emploi'} action={s.jobs.length > 1 && <button className="icon-btn" aria-label="Supprimer cet emploi" onClick={async () => { if (await confirmAction(`Supprimer l’emploi « ${j.name} » ?`)) update((st) => { st.jobs = st.jobs.filter((x) => x.id !== j.id); }); }}><Icon name="trash" size={18} /></button>}>
                <div className="form">
                  <Field label="Nom de l’emploi"><input value={j.name} onChange={(e) => setJob(j.id, { name: e.target.value })} /></Field>
                  <Field label="Taux horaire ($)"><NumberInput step={0.25} value={j.rate} onChange={(v) => setJob(j.id, { rate: v })} /></Field>
                  <Field label="Heures par semaine"><NumberInput step={0.5} value={j.hoursPerWeek} onChange={(v) => setJob(j.id, { hoursPerWeek: v })} /></Field>
                  <Field label="Jours travaillés / semaine"><NumberInput value={j.daysPerWeek} onChange={(v) => setJob(j.id, { daysPerWeek: v })} /></Field>
                  <Field label="Heures supplémentaires / semaine"><NumberInput step={0.5} value={j.overtimeHours} onChange={(v) => setJob(j.id, { overtimeHours: v })} /></Field>
                  <Field label="Majoration des heures sup."><NumberInput step={0.25} value={j.overtimeMultiplier} onChange={(v) => setJob(j.id, { overtimeMultiplier: v })} /></Field>
                  <Field label="Fréquence de paie"><select value={j.frequency} onChange={(e) => setJob(j.id, { frequency: e.target.value as PayFrequency })}>{FREQS.map((f) => <option key={f}>{f}</option>)}</select></Field>
                </div>
                <div className="scroll-x" style={{ marginTop: 14 }}>
                  <table>
                    <thead><tr><th></th><th className="num">Brut</th><th className="num">Net estimé</th></tr></thead>
                    <tbody>
                      <tr><td>Par jour</td><td className="num">{money(p.day)}</td><td className="num">{money(p.day * (1 - r))}</td></tr>
                      <tr><td>Par semaine</td><td className="num">{money(p.week)}</td><td className="num">{money(p.net.week)}</td></tr>
                      <tr><td>Par deux semaines</td><td className="num">{money(p.twoWeeks)}</td><td className="num">{money(p.net.twoWeeks)}</td></tr>
                      <tr><td>Par mois</td><td className="num">{money(p.month)}</td><td className="num"><b className="gold">{money(p.net.month)}</b></td></tr>
                      <tr><td>Par paie ({j.frequency})</td><td className="num">{money(p.perPay)}</td><td className="num">{money(p.net.perPay)}</td></tr>
                      <tr><td>Par année</td><td className="num">{money(p.year)}</td><td className="num">{money(p.net.year)}</td></tr>
                    </tbody>
                  </table>
                </div>
                <p className="muted small" style={{ marginTop: 10 }}>
                  Calcul : {j.hoursPerWeek} h × {money(j.rate)} = {money(p.regular)}{j.overtimeHours ? ` + ${j.overtimeHours} h sup. × ${money(j.rate * j.overtimeMultiplier)} = ${money(p.overtime)}` : ''} par semaine. Mois = semaine × 52 ÷ 12. Paie = année ÷ {PERIODS[j.frequency]}.
                </p>
              </Card>
            );
          })}
          <button className="btn ghost" onClick={() => update((st) => { st.jobs.push({ id: uid(), name: 'Nouvel emploi', rate: 18, hoursPerWeek: 20, daysPerWeek: 3, overtimeHours: 0, overtimeMultiplier: 1.5, frequency: 'aux deux semaines' }); })}><Icon name="plus" size={18} /> Ajouter un emploi</button>
          <Card title="Retenues (paramètres fiscaux)">
            <p className="muted small">Le salaire net est une <b>estimation</b>. Ajuste ces pourcentages avec ta vraie fiche de paie. Valeurs de départ : ordres de grandeur pour un salaire modeste en Ontario.</p>
            <div className="form">
              {([['federal', 'Impôt fédéral (%)'], ['provincial', 'Impôt provincial (%)'], ['pension', 'RPC / RRQ (%)'], ['insurance', 'Assurance-emploi (%)'], ['other', 'Autres retenues (%)']] as const).map(([k, l]) => (
                <Field key={k} label={l}><NumberInput step={0.05} value={s.tax[k]} onChange={(v) => update((st) => { st.tax[k] = v; })} /></Field>
              ))}
            </div>
            <p className="small" style={{ marginTop: 10 }}>Total des retenues : <b>{Math.round(r * 1000) / 10} %</b></p>
          </Card>
        </div>
      ) : (
        <div className="stack">
          <Card title="Revenus sur 6 mois">
            <Chart ariaLabel="Revenus reçus et salaire net estimé" labels={months.map((m) => fmtMonth(m).split(' ')[0].slice(0, 4))} bars
              series={[{ name: 'Reçu', values: months.map((m) => monthIncomes(s, m)) }, { name: 'Net estimé', values: months.map(() => totalMonthlyNet(s)), color: '#D6B76C' }]} format={(n) => Math.round(n) + ' $'} />
          </Card>
          <Card title="Historique" action={<button className="btn sm" onClick={() => setForm({ id: '', date: today(), employer: s.jobs[0]?.name ?? '', amount: 0, type: 'Salaire', note: '' })}><Icon name="plus" size={16} /> Revenu</button>}>
            {s.incomes.length ? (
              <div className="list">
                {[...s.incomes].sort((a, b) => b.date.localeCompare(a.date)).map((i) => (
                  <div key={i.id} className="item">
                    <div className="grow"><b>{i.employer || i.type}</b><div className="muted small">{fmtShort(i.date)} · {i.type}{i.note ? ' · ' + i.note : ''}</div></div>
                    <b className="ok">+{money(i.amount)}</b>
                    <button className="icon-btn" aria-label="Modifier" onClick={() => setForm(i)}><Icon name="edit" size={16} /></button>
                  </div>
                ))}
              </div>
            ) : <Empty title="Aucun revenu enregistré">Ajoute chaque paie reçue pour comparer avec l’estimation.</Empty>}
          </Card>
        </div>
      )}
      {form && <IncomeForm key={form.id || 'new'} initial={form} onClose={() => setForm(null)} employers={s.jobs.map((j) => j.name)} />}
    </div>
  );
}

function IncomeForm({ initial, onClose, employers }: { initial: Income; onClose: () => void; employers: string[] }) {
  const [cur, setV] = useState<Income>(initial);
  const save = () => {
    if (!cur.amount) { toast('Indique un montant'); return; }
    update((st) => {
      if (cur.id) Object.assign(st.incomes.find((x) => x.id === cur.id) as Income, cur);
      else st.incomes.push({ ...cur, id: uid() });
    });
    toast('Revenu enregistré');
    onClose();
  };
  const del = async () => {
    if (!(await confirmAction('Supprimer ce revenu ?'))) return;
    update((st) => { st.incomes = st.incomes.filter((x) => x.id !== cur.id); });
    onClose();
  };
  return (
    <Modal title={cur.id ? 'Modifier le revenu' : 'Nouveau revenu'} open onClose={onClose}
      footer={<>{cur.id && <button className="btn ghost" onClick={del}>Supprimer</button>}<button className="btn" onClick={save}>Enregistrer</button></>}>
      <div className="form">
        <Field label="Date de paiement"><input type="date" value={cur.date} onChange={(e) => setV({ ...cur, date: e.target.value })} /></Field>
        <Field label="Employeur"><input list="employers" value={cur.employer} onChange={(e) => setV({ ...cur, employer: e.target.value })} /><datalist id="employers">{employers.map((e) => <option key={e} value={e} />)}</datalist></Field>
        <Field label="Montant reçu ($)"><input type="number" inputMode="decimal" step="0.01" value={cur.amount || ''} onChange={(e) => setV({ ...cur, amount: num(e.target.value) })} /></Field>
        <Field label="Type"><select value={cur.type} onChange={(e) => setV({ ...cur, type: e.target.value as IncomeType })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
      </div>
      <Field label="Note"><input value={cur.note} onChange={(e) => setV({ ...cur, note: e.target.value })} /></Field>
    </Modal>
  );
}
