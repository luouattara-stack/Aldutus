import { useState } from 'react';
import { update, useStore } from '../store';
import { events, goalProgress, upcomingReminders } from '../lib/calc';
import { Card, Empty, Icon, Progress } from '../lib/ui';
import { addDays, addMonths, DAYS, fmtDate, fmtMonth, monday, monthKey, pad, today } from '../lib/util';
import type { Route } from '../types';

export const NAV: { id: Route; label: string; icon: string; short: string }[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: 'dashboard', short: 'Accueil' },
  { id: 'finance', label: 'Finance', icon: 'salary', short: 'Finance' },
  { id: 'expenses', label: 'Dépenses', icon: 'expenses', short: 'Dépenses' },
  { id: 'plans', label: 'Achats et sorties', icon: 'plans', short: 'Achats' },
  { id: 'goals', label: 'Objectifs et rappels', icon: 'goals', short: 'Objectifs' },
  { id: 'fitness', label: 'Fitness et Home Gym', icon: 'fitness', short: 'Fitness' },
  { id: 'food', label: 'Alimentation', icon: 'food', short: 'Repas' },
  { id: 'water', label: 'Hydratation', icon: 'water', short: 'Eau' },
  { id: 'discover', label: 'Découvertes', icon: 'discover', short: 'Découvrir' },
  { id: 'books', label: 'Lectures', icon: 'books', short: 'Lectures' },
  { id: 'settings', label: 'Paramètres', icon: 'settings', short: 'Réglages' }
];
export const go = (r: Route): void => {
  location.hash = r;
};

/** Mini calendrier mensuel avec points sur les jours qui ont des événements. */
export function MiniCalendar({ bare }: { bare?: boolean } = {}) {
  const s = useStore((x) => x);
  const [ym, setYm] = useState(monthKey());
  const [sel, setSel] = useState(today());
  const first = ym + '-01', start = monday(first);
  const ev = events(s, start, addDays(start, 41));
  const has = new Set(ev.map((e) => e.date));
  const dayEv = ev.filter((e) => e.date === sel);
  const nav = (<div className="row">
        <button className="icon-btn" style={{ width: 36, height: 36 }} aria-label="Mois précédent" onClick={() => setYm(addMonths(ym, -1))}><Icon name="left" size={16} /></button>
        <button className="icon-btn" style={{ width: 36, height: 36 }} aria-label="Mois suivant" onClick={() => setYm(addMonths(ym, 1))}><Icon name="right" size={16} /></button>
      </div>);
  const content = (
    <>
      <div className="small muted" style={{ marginBottom: 8, textTransform: 'capitalize' }}>{fmtMonth(ym)}</div>
      <div className="cal">
        {DAYS.map((d) => <div key={d} className="muted small">{d.slice(0, 2)}</div>)}
        {[...Array(42)].map((_, i) => {
          const d = addDays(start, i);
          if (i >= 35 && d.slice(0, 7) !== ym) return null;
          return (
            <button key={d} className={`d ${d.slice(0, 7) !== ym ? 'o' : ''} ${d === today() ? 't' : ''} ${d === sel ? 's' : ''} ${has.has(d) ? 'e' : ''}`} onClick={() => setSel(d)} aria-label={`${fmtDate(d)}${has.has(d) ? ', événements' : ''}`}>
              {+d.slice(8)}
            </button>
          );
        })}
      </div>
      <div style={{ marginTop: 12 }}>
        <div className="small muted" style={{ textTransform: 'capitalize' }}>{fmtDate(sel)}</div>
        {dayEv.length ? <div className="list">{dayEv.map((e, k) => <div key={k} className="item small"><span className={`tag ${e.kind === 'sport' ? 'ok' : e.kind === 'objectif' ? 'gold' : ''}`}>{e.kind}</span><span className="grow">{e.label}</span></div>)}</div> : <div className="small muted">Rien de prévu.</div>}
      </div>
    </>
  );
  if (bare) return <div><div className="row between" style={{ marginBottom: 6 }}><span />{nav}</div>{content}</div>;
  return <Card title="Calendrier" action={nav}>{content}</Card>;
}

/** Objectifs du jour : cases à cocher. */
export function TodayGoals({ compact }: { compact?: boolean }) {
  const goals = useStore((x) => x.goals);
  const d = today();
  const list = goals.filter((g) => g.status === 'en cours' && (g.frequency === 'quotidien' || g.frequency === 'hebdomadaire'));
  const toggle = (id: string) => update((s) => {
    const g = s.goals.find((x) => x.id === id);
    if (g) g.checks[d] = !g.checks[d];
  });
  if (!list.length) return <Empty title="Aucun objectif du jour"><button className="btn sm ghost" onClick={() => go('goals')}>Créer un objectif</button></Empty>;
  return (
    <div className="list">
      {list.slice(0, compact ? 5 : 20).map((g) => (
        <label key={g.id} className="item" style={{ cursor: 'pointer' }}>
          <input type="checkbox" checked={!!g.checks[d]} onChange={() => toggle(g.id)} />
          <span className={`grow ${g.checks[d] ? 'done' : ''}`}>{g.title}{g.frequency === 'hebdomadaire' && <span className="muted small"> · cette semaine</span>}</span>
          {!compact && <span style={{ width: 70 }}><Progress value={goalProgress(g)} /></span>}
        </label>
      ))}
    </div>
  );
}

export function UpcomingList({ limit = 4 }: { limit?: number }) {
  const s = useStore((x) => x);
  const up = upcomingReminders(s, limit);
  if (!up.length) return <Empty title="Aucun rappel actif"><button className="btn sm ghost" onClick={() => go('goals')}>Configurer mes rappels</button></Empty>;
  return (
    <div className="list">
      {up.map(({ r, at }) => (
        <div key={r.id} className="item">
          <span className="tag gold">{at.toDateString() === new Date().toDateString() ? `${pad(at.getHours())}:${pad(at.getMinutes())}` : at.toLocaleDateString('fr-CA', { weekday: 'short' }) + ' ' + r.time}</span>
          <span className="grow">{r.title}</span>
        </div>
      ))}
    </div>
  );
}

export function RightPanel() {
  return (
    <aside className="right" aria-label="Informations rapides">
      <MiniCalendar />
      <Card title="Prochains rappels"><UpcomingList /></Card>
      <Card title="Objectifs en cours"><GoalsProgress /></Card>
    </aside>
  );
}

/** Progression des objectifs (colonne de droite). */
export function GoalsProgress() {
  const goals = useStore((x) => x.goals).filter((g) => g.status === 'en cours');
  if (!goals.length) return <Empty title="Aucun objectif"><button className="btn sm ghost" onClick={() => go('goals')}>Créer un objectif</button></Empty>;
  return (
    <div className="col">
      {goals.slice(0, 5).map((g) => (
        <div key={g.id}><div className="row between small"><span>{g.title}</span><b>{Math.round(goalProgress(g))} %</b></div><Progress value={goalProgress(g)} /></div>
      ))}
    </div>
  );
}
