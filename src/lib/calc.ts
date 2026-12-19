import type { AppState, Expense, ISODate, Job, PayFrequency, Reminder, TaxSettings } from '../types';
import { addDays, addMonths, daysBetween, monday, monthKey, parseDate, sum, today, weekday, ymd } from './util';

/* ---------- Salaire (calculs vérifiables) ---------- */
export const taxRate = (t: TaxSettings): number => (t.federal + t.provincial + t.pension + t.insurance + t.other) / 100;
export const PERIODS: Record<PayFrequency, number> = { hebdomadaire: 52, 'aux deux semaines': 26, 'deux fois par mois': 24, mensuelle: 12 };
export function jobPay(j: Job, t: TaxSettings) {
  const regular = j.rate * j.hoursPerWeek;
  const overtime = j.rate * j.overtimeMultiplier * j.overtimeHours;
  const week = regular + overtime;
  const year = week * 52;
  const r = taxRate(t);
  return {
    regular, overtime, week, year,
    day: j.daysPerWeek ? week / j.daysPerWeek : 0,
    twoWeeks: week * 2,
    month: year / 12,
    perPay: year / PERIODS[j.frequency],
    net: { week: week * (1 - r), twoWeeks: week * 2 * (1 - r), month: (year / 12) * (1 - r), perPay: (year / PERIODS[j.frequency]) * (1 - r), year: year * (1 - r) }
  };
}
export const totalMonthlyNet = (s: AppState): number => sum(s.jobs, (j) => jobPay(j, s.tax).net.month);
export const totalMonthlyGross = (s: AppState): number => sum(s.jobs, (j) => jobPay(j, s.tax).month);

/* ---------- Dépenses ---------- */
/** Nombre de fois qu'une dépense compte dans le mois (les récurrentes se répètent). */
export function occurrencesInMonth(e: Expense, ym: string): number {
  const start = e.date, first = ym + '-01', last = ymd(new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0));
  if (!e.recurring) return e.date.slice(0, 7) === ym ? 1 : 0;
  if (start > last) return 0;
  if (e.frequency === 'mensuelle') return 1;
  if (e.frequency === 'annuelle') return start.slice(5, 7) === ym.slice(5, 7) ? 1 : 0;
  let n = 0;
  for (let d = first; d <= last; d = addDays(d, 1)) if (d >= start && weekday(d) === weekday(start)) n++;
  return n;
}
export const monthExpenses = (s: AppState, ym = monthKey()): number => sum(s.expenses, (e) => e.amount * occurrencesInMonth(e, ym));
export const monthIncomes = (s: AppState, ym = monthKey()): number => sum(s.incomes.filter((i) => i.date.slice(0, 7) === ym), (i) => i.amount);
export function byCategory(s: AppState, ym = monthKey()): Record<string, number> {
  const out: Record<string, number> = {};
  for (const e of s.expenses) {
    const n = occurrencesInMonth(e, ym);
    if (n) out[e.category] = (out[e.category] ?? 0) + e.amount * n;
  }
  return out;
}
/** Solde prévisionnel du mois : revenus reçus (ou salaire net estimé s'ils sont plus faibles) − dépenses du mois. */
export function forecast(s: AppState, ym = monthKey()) {
  const received = monthIncomes(s, ym), estimated = totalMonthlyNet(s);
  const income = Math.max(received, estimated);
  const expenses = monthExpenses(s, ym);
  return { received, estimated, income, expenses, balance: income - expenses };
}
export const lastMonths = (n: number): string[] => [...Array(n)].map((_, i) => addMonths(monthKey(), i - n + 1));

/* ---------- Rappels ---------- */
export function nextOccurrence(r: Reminder, from = new Date()): Date | null {
  if (!r.enabled) return null;
  if (r.repeat === 'aucune') return oneOff(r);
  if (r.snoozedUntil && new Date(r.snoozedUntil) > from) return new Date(r.snoozedUntil);
  const [h, m] = r.time.split(':').map(Number);
  for (let k = 0; k < 370; k++) {
    const d = ymd(new Date(from.getFullYear(), from.getMonth(), from.getDate() + k));
    const at = parseDate(d);
    at.setHours(h || 0, m || 0, 0, 0);
    if (at <= from) continue;
    if (r.repeat === 'quotidienne' && d >= r.date) return at;
    if ((r.repeat === 'hebdomadaire' || r.repeat === 'personnalisée') && r.days.includes(weekday(d)) && d >= r.date) return at;
  }
  return null;
}
export function upcomingReminders(s: AppState, limit = 5) {
  return s.reminders
    .map((r) => ({ r, at: nextOccurrence(r) }))
    .filter((x): x is { r: Reminder; at: Date } => !!x.at && x.r.enabled)
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, limit);
}
function oneOff(r: Reminder): Date | null {
  const [h, m] = r.time.split(':').map(Number);
  const at = parseDate(r.date);
  at.setHours(h || 0, m || 0, 0, 0);
  return at > new Date() ? at : null;
}

/* ---------- Objectifs ---------- */
export function goalProgress(g: AppState['goals'][number]): number {
  if (g.status === 'atteint') return 100;
  if (g.target) return Math.max(0, Math.min(100, ((g.current ?? 0) / g.target) * 100));
  const days = Object.keys(g.checks).filter((d) => g.checks[d]);
  if (g.frequency === 'quotidien') {
    const span = Math.max(1, Math.min(7, daysBetween(g.start, today()) + 1));
    return (days.filter((d) => d >= addDays(today(), -6)).length / span) * 100;
  }
  if (g.frequency === 'hebdomadaire') return days.some((d) => d >= monday(today())) ? 100 : 0;
  if (g.frequency === 'mensuel') return days.some((d) => d.slice(0, 7) === monthKey()) ? 100 : 0;
  return g.end ? Math.max(0, Math.min(100, (daysBetween(g.start, today()) / Math.max(1, daysBetween(g.start, g.end))) * 100)) : 0;
}

/* ---------- Calendrier ---------- */
export interface CalEvent { date: ISODate; label: string; kind: 'sortie' | 'rappel' | 'objectif' | 'sport' | 'achat' }
export function events(s: AppState, from: ISODate, to: ISODate): CalEvent[] {
  const out: CalEvent[] = [];
  const inR = (d?: string) => !!d && d >= from && d <= to;
  s.outings.forEach((o) => inR(o.date) && out.push({ date: o.date, label: o.name, kind: 'sortie' }));
  s.reminders.forEach((r) => r.enabled && r.repeat === 'aucune' && inR(r.date) && out.push({ date: r.date, label: `${r.time} ${r.title}`, kind: 'rappel' }));
  s.goals.forEach((g) => g.status !== 'atteint' && inR(g.end) && out.push({ date: g.end as string, label: 'Échéance : ' + g.title, kind: 'objectif' }));
  s.wishes.forEach((w) => w.status !== 'acheté' && inR(w.date) && out.push({ date: w.date as string, label: 'Achat : ' + w.name, kind: 'achat' }));
  const prog = s.fitness.programs.find((p) => p.id === s.fitness.activeProgram);
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const plan = s.fitness.weekPlan[weekday(d)];
    if (plan && plan !== 'repos' && prog) {
      const sess = prog.sessions.find((x) => x.id === plan);
      if (sess) out.push({ date: d, label: 'Séance : ' + sess.name, kind: 'sport' });
    }
    if (s.fitness.logs.some((l) => l.date === d)) out.push({ date: d, label: 'Séance faite', kind: 'sport' });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
export function nextWorkout(s: AppState): { date: ISODate; name: string } | null {
  const prog = s.fitness.programs.find((p) => p.id === s.fitness.activeProgram);
  if (!prog) return null;
  for (let k = 0; k < 7; k++) {
    const d = addDays(today(), k);
    const plan = s.fitness.weekPlan[weekday(d)];
    if (!plan || plan === 'repos') continue;
    if (k === 0 && s.fitness.logs.some((l) => l.date === d)) continue;
    const sess = prog.sessions.find((x) => x.id === plan);
    if (sess) return { date: d, name: sess.name };
  }
  return null;
}
export function waterToday(s: AppState) {
  const ml = s.water.log[today()] ?? 0;
  return { ml, goal: s.water.goal, pct: s.water.goal ? (ml / s.water.goal) * 100 : 0 };
}
