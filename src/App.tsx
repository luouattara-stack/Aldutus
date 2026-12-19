import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { getState, subscribe, update, useStore } from './store';
import { upcomingReminders } from './lib/calc';
import { ConfirmHost, Icon, Modal, toast, Toasts } from './lib/ui';
import { pad } from './lib/util';
import { listenActions, notificationsAllowed, scheduleAll, startInAppScheduler } from './native/notify';
import { hideSplash, setupAppState, setupBackButton, setupStatusBar } from './native/lifecycle';
import Dashboard from './modules/Dashboard';
import Backdrop from './modules/Backdrop';
import { applyTheme } from './lib/theme';
import { startAutoSync } from './lib/sync';
import { blankExpense, ExpenseForm } from './modules/Expenses';
import { go, NAV, RightPanel } from './modules/Shared';
import { addWater } from './modules/Water';
import type { Expense, Route } from './types';

const Finance = lazy(() => import('./modules/Finance'));
const Expenses = lazy(() => import('./modules/Expenses'));
const Plans = lazy(() => import('./modules/Plans'));
const Goals = lazy(() => import('./modules/Goals'));
const Fitness = lazy(() => import('./modules/Fitness'));
const Food = lazy(() => import('./modules/Food'));
const Water = lazy(() => import('./modules/Water'));
const Discover = lazy(() => import('./modules/Discover'));
const Books = lazy(() => import('./modules/Books'));
const Settings = lazy(() => import('./modules/Settings'));

const ROUTES = NAV.map((n) => n.id);
const readRoute = (): Route => {
  const h = location.hash.replace('#', '') as Route;
  return ROUTES.includes(h) ? h : 'dashboard';
};

function useRoute(): Route {
  const [r, setR] = useState(readRoute());
  useEffect(() => {
    const on = () => { setR(readRoute()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return r;
}

function useClock(): Date {
  const [d, setD] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setD(new Date()), 15_000); return () => clearInterval(t); }, []);
  return d;
}

let started = false;
/** Démarrage unique : notifications, cycle de vie Android, rappels dans l'application. */
function bootOnce(closePopups: () => boolean) {
  if (started) return;
  started = true;
  void hideSplash();
  setupBackButton(closePopups);
  let timer = 0;
  const reschedule = () => { clearTimeout(timer); timer = window.setTimeout(() => void scheduleAll(getState()), 800); };
  let prev = '';
  subscribe(() => {
    const s = getState();
    const sig = JSON.stringify([s.settings.notifications, s.reminders, s.water.remindEvery, s.water.remindFrom, s.water.remindTo]);
    if (sig !== prev) { prev = sig; reschedule(); }
  });
  if (getState().settings.notifications) void notificationsAllowed(true).then(() => reschedule());
  setupAppState(reschedule);
  listenActions(
    (id, until) => update((st) => { const r = st.reminders.find((x) => x.id === id); if (r) r.snoozedUntil = until.toISOString(); }),
    () => undefined
  );
  startInAppScheduler(getState, (title, body) => toast(`${title} · ${body}`));
  startAutoSync();
}

export default function App() {
  const route = useRoute();
  const settings = useStore((s) => s.settings);
  const active = useStore((s) => !!s.fitness.active);
  const now = useClock();
  const [bell, setBell] = useState(false);
  const [more, setMore] = useState(false);
  const [quick, setQuick] = useState(false);
  const [expense, setExpense] = useState<Expense | null>(null);
  const popups = useRef({ bell, more, quick });
  popups.current = { bell, more, quick };

  useEffect(() => {
    bootOnce(() => {
      const p = popups.current;
      if (p.bell || p.more || p.quick) { setBell(false); setMore(false); setQuick(false); return true; }
      return false;
    });
  }, []);
  const ap = settings.appearance;
  useEffect(() => {
    const t = applyTheme(ap);
    void setupStatusBar(t.bar, t.light);
  }, [ap.palette, ap.custom, ap.mode, ap.glow, ap.cardOpacity]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setMore(false); setBell(false); setQuick(false); }, [route]);

  const showRight = settings.rightPanel && route === 'dashboard';
  const up = upcomingReminders(getState(), 6);
  const page = (() => {
    switch (route) {
      case 'finance': return <Finance />;
      case 'expenses': return <Expenses />;
      case 'plans': return <Plans />;
      case 'goals': return <Goals />;
      case 'fitness': return <Fitness />;
      case 'food': return <Food />;
      case 'water': return <Water />;
      case 'discover': return <Discover />;
      case 'books': return <Books />;
      case 'settings': return <Settings />;
      default: return <Dashboard rightPanel={showRight} />;
    }
  })();
  const bottom: Route[] = ['dashboard', 'expenses', 'fitness'];
  const label = (r: Route) => NAV.find((n) => n.id === r);

  return (
    <div className={`layout ${showRight ? '' : 'no-right'}`}>
      <Backdrop />
      <nav className="side" aria-label="Navigation principale">
        <div className="logo"><i>A</i><span>ADULT<b>US</b></span></div>
        {NAV.map((n) => (
          <a key={n.id} href={`#${n.id}`} className={`nav-a ${route === n.id ? 'on' : ''}`} aria-current={route === n.id ? 'page' : undefined}>
            <Icon name={n.icon} />{n.label}{n.id === 'fitness' && active && <span className="tag ok" style={{ marginLeft: 'auto' }}>●</span>}
          </a>
        ))}
      </nav>

      <main className="main">
        <header className={`topbar ${route === 'dashboard' ? 'floating' : ''}`}>
          {route !== 'dashboard' && <span className="clock" aria-label="Heure">{pad(now.getHours())}:{pad(now.getMinutes())}</span>}
          <span className="grow" />
          <div style={{ position: 'relative' }}>
            <button className="icon-btn" aria-label="Notifications et prochains rappels" aria-expanded={bell} onClick={() => { setBell(!bell); setMore(false); }}>
              <Icon name="bell" />{up.length > 0 && <span className="dot">{up.length}</span>}
            </button>
            {bell && (
              <div className="pop" role="dialog" aria-label="Prochains rappels">
                <b>Prochains rappels</b>
                {up.length ? <div className="list">{up.map(({ r, at }) => (
                  <div key={r.id} className="item small"><span className="tag gold">{at.toDateString() === new Date().toDateString() ? `${pad(at.getHours())}:${pad(at.getMinutes())}` : `${at.toLocaleDateString('fr-CA', { weekday: 'short' })} ${r.time}`}</span><span className="grow">{r.title}</span></div>
                ))}</div> : <p className="muted small">Aucun rappel actif.</p>}
                <button className="btn sm ghost" style={{ marginTop: 8 }} onClick={() => go('goals')}>Gérer mes rappels</button>
              </div>
            )}
          </div>
          {route === 'dashboard' && (
            <button className="icon-btn hide-mobile" aria-label={settings.rightPanel ? 'Masquer la colonne de droite' : 'Afficher la colonne de droite'} onClick={() => update((s) => { s.settings.rightPanel = !s.settings.rightPanel; })}><Icon name="panel" /></button>
          )}
          <button className="icon-btn" aria-label="Paramètres" onClick={() => go('settings')}><Icon name="settings" /></button>
        </header>
        <Suspense fallback={<div className="muted" style={{ padding: 40 }}>Chargement…</div>}><div key={route} className="page">{page}</div></Suspense>
      </main>

      {showRight && <RightPanel />}

      <nav className="bottom-nav" aria-label="Navigation mobile">
        {bottom.slice(0, 2).map((r) => <button key={r} className={route === r ? 'on' : ''} onClick={() => go(r)}><Icon name={label(r)?.icon ?? ''} />{label(r)?.short}</button>)}
        <button className="fab" aria-label="Ajout rapide" onClick={() => setQuick(true)}><Icon name="plus" size={26} /></button>
        <button className={route === 'fitness' ? 'on' : ''} onClick={() => go('fitness')}><Icon name="fitness" />Fitness</button>
        <button className={!bottom.includes(route) ? 'on' : ''} onClick={() => setMore(true)}><Icon name="menu" />Plus</button>
      </nav>

      {more && (
        <Modal title="Toutes les sections" open onClose={() => setMore(false)}>
          <div className="more-grid">
            {NAV.map((n) => <button key={n.id} className={route === n.id ? 'on' : ''} onClick={() => go(n.id)}><Icon name={n.icon} size={24} />{n.short}</button>)}
          </div>
        </Modal>
      )}
      {quick && (
        <Modal title="Ajout rapide" open onClose={() => setQuick(false)}>
          <div className="more-grid">
            <button onClick={() => { setQuick(false); setExpense(blankExpense()); }}><Icon name="expenses" size={24} />Dépense</button>
            <button onClick={() => { addWater(250); setQuick(false); toast('+ 250 ml d’eau'); }}><Icon name="water" size={24} />+ 250 ml</button>
            <button onClick={() => { addWater(500); setQuick(false); toast('+ 500 ml d’eau'); }}><Icon name="water" size={24} />+ 500 ml</button>
            <button onClick={() => go('fitness')}><Icon name="fitness" size={24} />Séance</button>
            <button onClick={() => go('goals')}><Icon name="goals" size={24} />Rappel</button>
            <button onClick={() => go('finance')}><Icon name="salary" size={24} />Revenu</button>
          </div>
        </Modal>
      )}
      {expense && <ExpenseForm key="quick" initial={expense} onClose={() => setExpense(null)} />}
      <Toasts />
      <ConfirmHost />
    </div>
  );
}
