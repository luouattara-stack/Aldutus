import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { update, useStore } from '../store';
import { forecast, goalProgress, monthExpenses, nextWorkout, totalMonthlyNet, upcomingReminders, waterToday } from '../lib/calc';
import { Chip, Icon, Progress, Ring, Stat } from '../lib/ui';
import { addDays, cap, DAYS, fmtDate, fmtShort, money, monday, pad, round1, today, ymd } from '../lib/util';
import { dailyDiscovery } from './Discover';
import { addWater } from './Water';
import { go, MiniCalendar, TodayGoals } from './Shared';
import type { AppState, CardId, CardSize } from '../types';

const TITLES: Record<CardId, string> = {
  today: 'Objectifs du jour', water: 'Hydratation', nextActivity: 'Prochaine activité', progress: 'Progression physique',
  nextReminder: 'Prochain rappel', discovery: 'Découverte du jour', nextWorkout: 'Prochaine séance', weekGoals: 'Objectifs en cours',
  calendar: 'Calendrier', expenses: 'Dépenses du mois', balance: 'Solde prévisionnel', salary: 'Revenu net estimé'
};
const ICONS: Record<CardId, string> = {
  today: 'check', water: 'water', nextActivity: 'calendar', progress: 'fitness', nextReminder: 'bell', discovery: 'discover',
  nextWorkout: 'play', weekGoals: 'goals', calendar: 'calendar', expenses: 'expenses', balance: 'salary', salary: 'salary'
};
const SIZES: CardSize[] = ['s', 'w', 't', 'f'];
const SIZE_NAMES: Record<CardSize, string> = { s: 'petite', w: 'large', t: 'verticale', f: 'pleine largeur' };

/** Heure et date : premier élément visible, centrés, actualisés automatiquement (24 h). */
function HeroClock({ name, summary }: { name: string; summary: string }) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const h = now.getHours();
  const hello = h < 5 ? 'Bonne nuit' : h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
  const date = now.toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <section className="hero" aria-label="Heure et date">
      <time className="hero-time" dateTime={now.toISOString()}>{pad(h)}<span className="hero-sep">:</span>{pad(now.getMinutes())}</time>
      <div className="hero-date">{cap(date)}</div>
      <div className="hero-hello">{hello}{name ? `, ${name}` : ''} · {summary}</div>
    </section>
  );
}

function nextActivity(s: AppState): { date: string; title: string; sub: string; route: 'plans' | 'fitness' } | null {
  const o = s.outings.filter((x) => !x.done && x.date >= today()).sort((a, b) => a.date.localeCompare(b.date))[0];
  const w = nextWorkout(s);
  const list = [
    o && { date: o.date, title: o.name, sub: `${o.type}${o.place ? ' · ' + o.place : ''}`, route: 'plans' as const },
    w && { date: w.date, title: w.name, sub: 'Séance d’entraînement', route: 'fitness' as const }
  ].filter(Boolean) as { date: string; title: string; sub: string; route: 'plans' | 'fitness' }[];
  return list.sort((a, b) => a.date.localeCompare(b.date))[0] ?? null;
}
const when = (d: string) => (d === today() ? 'Aujourd’hui' : d === addDays(today(), 1) ? 'Demain' : cap(fmtDate(d)));

export default function Dashboard({ rightPanel }: { rightPanel: boolean }) {
  const s = useStore((x) => x);
  const [editing, setEditing] = useState(false);
  const L = s.dashboard;
  const size = (id: CardId): CardSize => L.size[id] ?? 's';
  const visible = L.order.filter((c) => !L.hidden.includes(c));

  const move = (id: CardId, d: number) => update((st) => {
    const o = st.dashboard.order.filter((x) => !st.dashboard.hidden.includes(x));
    const i = o.indexOf(id), j = i + d;
    if (j < 0 || j >= o.length) return;
    const all = st.dashboard.order, a = all.indexOf(o[i]), b = all.indexOf(o[j]);
    [all[a], all[b]] = [all[b], all[a]];
  });
  const hide = (id: CardId) => update((st) => { st.dashboard.hidden.push(id); });
  const show = (id: CardId) => update((st) => { st.dashboard.hidden = st.dashboard.hidden.filter((x) => x !== id); });
  const resize = (id: CardId) => update((st) => { const cur = st.dashboard.size[id] ?? 's'; st.dashboard.size[id] = SIZES[(SIZES.indexOf(cur) + 1) % SIZES.length]; });

  const d = today();
  const daily = s.goals.filter((g) => g.status === 'en cours' && g.frequency === 'quotidien');
  const doneDaily = daily.filter((g) => g.checks[d]).length;

  const body = (id: CardId): ReactNode => {
    switch (id) {
      case 'today':
        return <>{daily.length > 0 && <div className="tile-meta"><Progress value={(doneDaily / daily.length) * 100} /><span className="small muted">{doneDaily} / {daily.length}</span></div>}<TodayGoals /></>;
      case 'water': {
        const w = waterToday(s);
        const big = size('water') !== 's';
        return (
          <div className="water-tile">
            <Ring value={w.pct} size={big ? 148 : 112} label={`${(w.ml / 1000).toFixed(2).replace('.', ',')} L`} sub={`sur ${(w.goal / 1000).toFixed(1).replace('.', ',')} L`} />
            <div className="water-btns">
              <button className="btn sm" onClick={() => addWater(250)}>+ 250 ml</button>
              <button className="btn sm ghost" onClick={() => addWater(500)}>+ 500 ml</button>
            </div>
          </div>
        );
      }
      case 'nextActivity': {
        const a = nextActivity(s);
        return a ? <button className="tile-link" onClick={() => go(a.route)}><span className="tile-big">{when(a.date)}</span><b>{a.title}</b><span className="muted small">{a.sub}</span></button>
          : <button className="btn sm ghost" onClick={() => go('plans')}>Planifier une sortie</button>;
      }
      case 'progress': {
        const mon = monday(d);
        const days = [...Array(7)].map((_, k) => addDays(mon, k));
        const n = s.fitness.logs.filter((l) => l.date >= mon).length;
        const planned = Object.values(s.fitness.weekPlan).filter((x) => x && x !== 'repos').length;
        const w = [...s.fitness.body].filter((b) => b.weight).sort((a, b) => a.date.localeCompare(b.date));
        const delta = w.length > 1 ? round1((w.at(-1)?.weight ?? 0) - (w[0].weight ?? 0)) : null;
        return (
          <button className="tile-link" onClick={() => go('fitness')}>
            <span className="tile-big">{n}{planned ? <small> / {planned}</small> : ''}</span>
            <span className="muted small">séance{n > 1 ? 's' : ''} cette semaine</span>
            <span className="week-dots" aria-hidden="true">{days.map((x, k) => <i key={x} className={s.fitness.logs.some((l) => l.date === x) ? 'on' : x === d ? 'now' : ''} title={DAYS[k]} />)}</span>
            {w.length > 0 && <span className="small">{w.at(-1)?.weight} {s.settings.units === 'imperial' ? 'lb' : 'kg'}{delta !== null && <span className={delta <= 0 ? 'ok' : 'gold'}> ({delta > 0 ? '+' : ''}{delta})</span>}</span>}
          </button>
        );
      }
      case 'nextReminder': {
        const up = upcomingReminders(s, 3);
        if (!up.length) return <button className="btn sm ghost" onClick={() => go('goals')}>Activer mes rappels</button>;
        const [n, ...rest] = up;
        return (
          <div className="reminder-tile" onClick={() => go('goals')}>
            <div><span className="tile-big">{pad(n.at.getHours())}:{pad(n.at.getMinutes())}</span><b>{n.r.title}</b><div className="muted small">{n.at.toDateString() === new Date().toDateString() ? 'Aujourd’hui' : cap(fmtDate(ymd(n.at)))}</div></div>
            {size('nextReminder') !== 's' && rest.length > 0 && <div className="list small">{rest.map(({ r, at }) => <div key={r.id} className="item"><span className="tag">{pad(at.getHours())}:{pad(at.getMinutes())}</span><span className="grow">{r.title}</span></div>)}</div>}
          </div>
        );
      }
      case 'discovery': {
        const x = dailyDiscovery(s);
        return <button className="tile-link discovery-tile" onClick={() => go('discover')}><span className="tag violet">{x.category}</span><b className="tile-title">{x.title}</b><span className="muted small">{x.description}</span><span className="small">{x.duration} · {x.cost} · {x.difficulty}</span></button>;
      }
      case 'nextWorkout': {
        const w = nextWorkout(s);
        return w ? <div><span className="tile-big">{when(w.date)}</span><b>{w.name}</b><button className="btn sm" style={{ marginTop: 10 }} onClick={() => go('fitness')}><Icon name="play" size={16} /> Commencer</button></div>
          : <button className="btn sm ghost" onClick={() => go('fitness')}>Choisir un programme</button>;
      }
      case 'weekGoals': {
        const g = s.goals.filter((x) => x.status === 'en cours' && x.frequency !== 'quotidien');
        return g.length ? <div className="col">{g.slice(0, 4).map((x) => <div key={x.id}><div className="row between small"><span>{x.title}</span><b>{Math.round(goalProgress(x))} %</b></div><Progress value={goalProgress(x)} /></div>)}</div>
          : <button className="btn sm ghost" onClick={() => go('goals')}>Définir un objectif</button>;
      }
      case 'calendar': return <MiniCalendar bare />;
      case 'expenses': return <button className="tile-link" onClick={() => go('expenses')}><Stat label="Ce mois-ci" value={money(monthExpenses(s))} hint={`${s.expenses.length} dépenses`} /></button>;
      case 'balance': { const f = forecast(s); return <button className="tile-link" onClick={() => go('expenses')}><Stat label="Fin du mois" value={money(f.balance)} tone={f.balance >= 0 ? 'gold' : 'bad'} hint="estimation" /></button>; }
      case 'salary': return <button className="tile-link" onClick={() => go('finance')}><Stat label="Net estimé / mois" value={money(totalMonthlyNet(s))} hint="estimation" /></button>;
    }
  };

  const week = s.fitness.logs.filter((l) => l.date >= monday(d)).length;
  return (
    <div className="dash">
      <HeroClock name={s.settings.name} summary={daily.length ? `${doneDaily} objectif${doneDaily > 1 ? 's' : ''} sur ${daily.length} aujourd’hui` : `${week} séance${week > 1 ? 's' : ''} cette semaine`} />
      <div className="row between dash-tools">
        <span className="label">Ma journée</span>
        <button className="btn sm ghost" onClick={() => setEditing(!editing)}>{editing ? 'Terminer' : 'Personnaliser'}</button>
      </div>
      {editing && <p className="muted small">Flèches : déplacer · carré : changer la taille (petite, large, verticale, pleine largeur) · croix : masquer.</p>}
      <div className={`dash-grid ${editing ? 'editing' : ''}`}>
        {visible.map((id) => (
          <section key={id} className={`card tile size-${size(id)} tile-${id} ${(id === 'calendar' || id === 'weekGoals') && rightPanel ? 'in-right' : ''}`} aria-label={TITLES[id]}>
            <header className="tile-h">
              <span className="tile-ic"><Icon name={ICONS[id]} size={16} /></span>
              <span className="label grow">{TITLES[id]}</span>
              {editing && <span className="edit-ctl">
                <button className="icon-btn sm" aria-label={`Avancer ${TITLES[id]}`} onClick={() => move(id, -1)}><Icon name="left" size={15} /></button>
                <button className="icon-btn sm" aria-label={`Reculer ${TITLES[id]}`} onClick={() => move(id, 1)}><Icon name="right" size={15} /></button>
                <button className="icon-btn sm" aria-label={`Taille : ${SIZE_NAMES[size(id)]}`} title={SIZE_NAMES[size(id)]} onClick={() => resize(id)}><Icon name="resize" size={15} /></button>
                <button className="icon-btn sm" aria-label={`Masquer ${TITLES[id]}`} onClick={() => hide(id)}><Icon name="close" size={15} /></button>
              </span>}
            </header>
            <div className="tile-b">{body(id)}</div>
          </section>
        ))}
      </div>
      {editing && L.hidden.length > 0 && (
        <section className="card" style={{ marginTop: 16 }}>
          <div className="label" style={{ marginBottom: 10 }}>Cartes masquées</div>
          <div className="chips">{L.hidden.map((id) => <Chip key={id} onClick={() => show(id)}>+ {TITLES[id]}</Chip>)}</div>
        </section>
      )}
      <p className="muted small" style={{ textAlign: 'center', marginTop: 18 }}>{fmtShort(d)} · tout est enregistré sur cet appareil</p>
    </div>
  );
}
