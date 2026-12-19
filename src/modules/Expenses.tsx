import { useState } from 'react';
import { update, useStore } from '../store';
import { byCategory, forecast, lastMonths, monthExpenses, monthIncomes, occurrencesInMonth } from '../lib/calc';
import { Card, Chart, confirmAction, Empty, Field, HBars, Icon, Modal, PageHead, Stat, toast } from '../lib/ui';
import { addMonths, cap, fmtMonth, fmtShort, money, monthKey, num, today, uid } from '../lib/util';
import { EXPENSE_CATEGORIES } from '../types';
import type { Expense, ExpenseCategory } from '../types';

export const blankExpense = (): Expense => ({ id: '', name: '', amount: 0, category: 'Alimentation', date: today(), recurring: false, frequency: 'mensuelle' });

export default function Expenses() {
  const s = useStore((x) => x);
  const [ym, setYm] = useState(monthKey());
  const [edit, setEdit] = useState<Expense | null>(null);
  const f = forecast(s, ym);
  const income = monthIncomes(s, ym) || f.estimated;
  const spent = monthExpenses(s, ym);
  const cats = byCategory(s, ym);
  const max = Math.max(1, ...Object.values(cats));
  const months = lastMonths(6);
  const list = s.expenses.filter((e) => occurrencesInMonth(e, ym) > 0).sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="fade-in">
      <PageHead title="Dépenses" sub="Simple et clair : ce qui entre, ce qui sort, ce qui reste."
        action={<button className="btn" onClick={() => setEdit(blankExpense())}><Icon name="plus" size={18} /> Dépense</button>} />
      <div className="row" style={{ marginBottom: 14 }}>
        <button className="icon-btn" aria-label="Mois précédent" onClick={() => setYm(addMonths(ym, -1))}><Icon name="left" /></button>
        <b style={{ minWidth: 150, textAlign: 'center' }}>{cap(fmtMonth(ym))}</b>
        <button className="icon-btn" aria-label="Mois suivant" onClick={() => setYm(addMonths(ym, 1))}><Icon name="right" /></button>
      </div>
      <div className="grid" style={{ marginBottom: 16 }}>
        <Card><Stat label="Revenus" value={money(income)} tone="ok" hint={monthIncomes(s, ym) ? 'revenus reçus' : 'salaire net estimé'} /></Card>
        <Card><Stat label="Dépenses" value={money(spent)} hint={`${list.length} lignes`} /></Card>
        <Card glow><Stat label="Argent restant" value={money(income - spent)} tone={income - spent >= 0 ? 'gold' : 'bad'} /></Card>
      </div>
      <div className="grid-2">
        <Card title="Par catégorie">
          {Object.keys(cats).length ? <HBars format={money} rows={EXPENSE_CATEGORIES.filter((c) => cats[c]).map((c) => ({ label: c, value: cats[c], max, tone: c === 'Loisirs' ? 'gold' : undefined }))} /> : <Empty title="Aucune dépense ce mois-ci" />}
        </Card>
        <Card title="Historique mensuel">
          <Chart ariaLabel="Revenus et dépenses sur 6 mois" bars labels={months.map((m) => fmtMonth(m).slice(0, 4))}
            series={[{ name: 'Revenus', values: months.map((m) => monthIncomes(s, m) || forecast(s, m).estimated) }, { name: 'Dépenses', values: months.map((m) => monthExpenses(s, m)), color: '#D6B76C' }]} format={(n) => Math.round(n) + ' $'} />
        </Card>
      </div>
      <Card title="Lignes du mois" className="" >
        {list.length ? (
          <div className="list">
            {list.map((e) => (
              <div key={e.id} className="item">
                <div className="grow"><b>{e.name}</b><div className="muted small">{e.category} · {e.recurring ? `récurrente (${e.frequency}) depuis le ${fmtShort(e.date)}` : fmtShort(e.date)}</div></div>
                <b>−{money(e.amount * occurrencesInMonth(e, ym))}</b>
                <button className="icon-btn" aria-label="Modifier" onClick={() => setEdit(e)}><Icon name="edit" size={16} /></button>
              </div>
            ))}
          </div>
        ) : <Empty title="Rien ce mois-ci">Ajoute une dépense avec le bouton en haut.</Empty>}
      </Card>
      {edit && <ExpenseForm key={edit.id || 'new'} initial={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

export function ExpenseForm({ initial, onClose }: { initial: Expense; onClose: () => void }) {
  const [e, setE] = useState(initial);
  const save = () => {
    if (!e.name.trim() || !e.amount) { toast('Indique un nom et un montant'); return; }
    update((st) => {
      if (e.id) Object.assign(st.expenses.find((x) => x.id === e.id) as Expense, e);
      else st.expenses.push({ ...e, id: uid() });
    });
    toast('Dépense enregistrée');
    onClose();
  };
  const del = async () => {
    if (!(await confirmAction(`Supprimer « ${e.name} » ?`))) return;
    update((st) => { st.expenses = st.expenses.filter((x) => x.id !== e.id); });
    onClose();
  };
  return (
    <Modal title={e.id ? 'Modifier la dépense' : 'Nouvelle dépense'} open onClose={onClose}
      footer={<>{e.id && <button className="btn ghost" onClick={del}>Supprimer</button>}<button className="btn" onClick={save}>Enregistrer</button></>}>
      <div className="form">
        <Field label="Nom"><input value={e.name} onChange={(x) => setE({ ...e, name: x.target.value })} placeholder="ex. Loyer, épicerie, Netflix" autoFocus /></Field>
        <Field label="Montant ($)"><input type="number" inputMode="decimal" step="0.01" value={e.amount || ''} onChange={(x) => setE({ ...e, amount: num(x.target.value) })} /></Field>
        <Field label="Catégorie"><select value={e.category} onChange={(x) => setE({ ...e, category: x.target.value as ExpenseCategory })}>{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Date"><input type="date" value={e.date} onChange={(x) => setE({ ...e, date: x.target.value })} /></Field>
      </div>
      <label className="item" style={{ cursor: 'pointer' }}><input type="checkbox" checked={e.recurring} onChange={(x) => setE({ ...e, recurring: x.target.checked })} /><span className="grow">Dépense récurrente</span></label>
      {e.recurring && <Field label="Fréquence"><select value={e.frequency} onChange={(x) => setE({ ...e, frequency: x.target.value as Expense['frequency'] })}><option>mensuelle</option><option>hebdomadaire</option><option>annuelle</option></select></Field>}
    </Modal>
  );
}
