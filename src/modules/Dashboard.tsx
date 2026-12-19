import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { update, useStore } from '../store';
import { forecast, goalProgress, monthExpenses, nextWorkout, totalMonthlyNet, upcomingReminders, waterToday } from '../lib/calc';
import { Card, Chip, Icon, Progress, Ring, Stat } from '../lib/ui';
import { cap, fmtDate, fmtShort, money, monday, pad, today, ymd } from '../lib/util';
import { dailyDiscovery } from './Discover';
import { go, MiniCalendar, TodayGoals } from './Shared';
import type { CardId } from '../types';

const TITLES: Record<CardId, string> = {
  today: 'Objectifs du jour', salary: 'Salaire estimé', expenses: 'Dépenses du mois', balance: 'Solde prévisionnel',
  weekGoals: 'Objectifs de la semaine', nextReminder: 'Prochain rappel', nextWorkout: 'Prochaine séance', water: 'Eau',
  nextActivity: 'Prochaine activité', calendar: 'Calendrier', discovery: 'Découverte du jour'
};

export function useClock(): Date {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export default function Dashboard({ rightPanel }: { rightPanel: boolean }) {
  const s = useStore((x) => x);
  const now = useClock();
  const [editing, setEditing] = useState(false);
  const h = now.getHours();
  const hello = h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
  const L = s.dashboard;
  const visible = L.order.filter((c) => !L.hidden.includes(c) && !((c === 'calendar' || c === 'today') && rightPanel && !editing));

  const move = (id: CardId, d: number) => update((st) => {
    const o = st.dashboard.order, i = o.indexOf(id), j = i + d;
    if (j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j], o[i]];
  });
  const hide = (id: CardId) => update((st) => { st.dashboard.hidden.push(id); });
  const show = (id: CardId) => update((st) => { st.dashboard.hidden = st.dashboard.hidden.filter((x) => x !== id); });
  const wide = (id: CardId) => update((st) => {
    const w = st.dashboard.wide;
    st.dashboard.wide = w.includes(id) ? w.filter((x) => x !== id) : [...w, id];
  });

  const body = (id: CardId): ReactNode => {
    switch (id) {
      case 'today': return <TodayGoals />;
      case 'salary': {
        const net = totalMonthlyNet(s);
        return <div onClick={() => go('salary')}><Stat label="Net estimé par mois" value={money(net)} hint={`${s.jobs.length} emploi${s.jobs.length > 1 ? 's' : ''} · estimation`} /></div>;
      }
      case 'expenses': {
        const e = monthExpenses(s);
        return <div onClick={() => go('expenses')}><Stat label="Ce mois-ci" value={money(e)} hint={`${s.expenses.length} dépenses enregistrées`} /></div>;
      }
      case 'balance': {
        const f = forecast(s);
        return <div onClick={() => go('expenses')}><Stat label="Fin du mois" value={money(f.balance)} tone={f.balance >= 0 ? 'gold' : 'bad'} hint={`${money(f.income)} de revenus − ${money(f.expenses)}`} /></div>;
      }
      case 'weekGoals': {
        const g = s.goals.filter((x) => x.status === 'en cours' && x.frequency !== 'long terme');
        return g.length ? <div className="col">{g.slice(0, 4).map((x) => <div key={x.id}><div className="row between small"><span>{x.title}</span><b>{Math.round(goalProgress(x))} %</b></div><Progress value={goalProgress(x)} /></div>)}</div>
          : <button className="btn sm ghost" onClick={() => go('goals')}>Définir un objectif</button>;
      }
      case 'nextReminder': {
        const n = upcomingReminders(s, 1)[0];
        return n ? <div><div className="stat-v gold">{pad(n.at.getHours())}:{pad(n.at.getMinutes())}</div><div>{n.r.title}</div><div className="muted small">{n.at.toDateString() === now.toDateString() ? 'Aujourd’hui' : cap(fmtDate(ymd(n.at)))}</div></div>
          : <button className="btn sm ghost" onClick={() => go('goals')}>Activer mes rappels</button>;
      }
      case 'nextWorkout': {
        const w = nextWorkout(s);
        return w ? <div><div className="stat-v">{w.date === today() ? 'Aujourd’hui' : cap(fmtDate(w.date)).split(' ')[0]}</div><div>{w.name}</div><button className="btn sm" style={{ marginTop: 10 }} onClick={() => go('fitness')}><Icon name="play" size={16} /> Commencer</button></div>
          : <button className="btn sm ghost" onClick={() => go('fitness')}>Choisir un programme</button>;
      }
      case 'water': {
        const w = waterToday(s);
        return (
          <div className="row" style={{ gap: 16 }}>
            <Ring value={w.pct} size={110} label={`${(w.ml / 1000).toFixed(1)} L`} sub={`sur ${(w.goal / 1000).toFixed(1)} L`} />
            <div className="col">
              <button className="btn sm" onClick={() => update((st) => { st.water.log[today()] = (st.water.log[today()] ?? 0) + 250; })}>+ 250 ml</button>
              <button className="btn sm ghost" onClick={() => update((st) => { st.water.log[today()] = (st.water.log[today()] ?? 0) + 500; })}>+ 500 ml</button>
            </div>
          </div>
        );
      }
      case 'nextActivity': {
        const o = s.outings.filter((x) => !x.done && x.date >= today()).sort((a, b) => a.date.localeCompare(b.date))[0];
        return o ? <div onClick={() => go('plans')}><div className="stat-v">{fmtShort(o.date)}</div><div>{o.name}</div><div className="muted small">{o.place} · budget {money(o.planned.transport + o.planned.food + o.planned.activities + o.planned.other)}</div></div>
          : <button className="btn sm ghost" onClick={() => go('plans')}>Planifier une sortie</button>;
      }
      case 'calendar': return <MiniCalendar />;
      case 'discovery': {
        const d = dailyDiscovery(s);
        return <div onClick={() => go('discover')} style={{ cursor: 'pointer' }}><span className="tag">{d.category}</span><h4 style={{ marginTop: 8 }}>{d.title}</h4><div className="muted small">{d.duration} · {d.cost}</div></div>;
      }
    }
  };

  const doneThisWeek = s.fitness.logs.filter((l) => l.date >= monday(today())).length;
  return (
    <div className="fade-in">
      <section className="card glow" style={{ marginBottom: 16 }}>
        <div className="row between" style={{ alignItems: 'flex-end' }}>
          <div className="grow">
            <div className="label">{cap(fmtDate(today()))}</div>
            <h1 style={{ margin: '8px 0 4px' }}>{hello}{s.settings.name ? `, ${s.settings.name}` : ''}.</h1>
            <div className="muted">{doneThisWeek} séance{doneThisWeek > 1 ? 's' : ''} cette semaine · {s.goals.filter((g) => g.checks[today()]).length} objectif(s) coché(s) aujourd’hui</div>
          </div>
          <div className="hero-clock" aria-label="Heure actuelle">{pad(now.getHours())}:{pad(now.getMinutes())}</div>
        </div>
      </section>
      <div className="row between" style={{ marginBottom: 12 }}>
        <span className="label">Mon tableau de bord</span>
        <button className="btn sm ghost" onClick={() => setEditing(!editing)}>{editing ? 'Terminer' : 'Personnaliser'}</button>
      </div>
      {editing && <p className="muted small">Déplace, agrandis ou masque les cartes. Les cartes masquées peuvent être remises en bas.</p>}
      <div className={`dash-grid ${editing ? 'editing' : ''}`}>
        {visible.map((id) => (
          <Card key={id} title={TITLES[id]} className={L.wide.includes(id) ? 'wide' : ''}
            action={editing ? <div className="edit-ctl">
              <button className="icon-btn" aria-label="Avancer" onClick={() => move(id, -1)}><Icon name="up" size={16} /></button>
              <button className="icon-btn" aria-label="Reculer" onClick={() => move(id, 1)}><Icon name="down" size={16} /></button>
              <button className="icon-btn" aria-label="Changer la largeur" onClick={() => wide(id)}><Icon name="resize" size={16} /></button>
              <button className="icon-btn" aria-label="Masquer" onClick={() => hide(id)}><Icon name="close" size={16} /></button>
            </div> : undefined}>
            {body(id)}
          </Card>
        ))}
      </div>
      {editing && L.hidden.length > 0 && (
        <Card title="Cartes masquées">
          <div className="chips">{L.hidden.map((id) => <Chip key={id} onClick={() => show(id)}>+ {TITLES[id]}</Chip>)}</div>
        </Card>
      )}
    </div>
  );
}
