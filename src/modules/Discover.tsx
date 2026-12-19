import { useState } from 'react';
import { update, useStore } from '../store';
import { DISCOVERIES, DISCOVERY_CATEGORIES } from '../data/discoveries';
import { Card, Chip, Empty, PageHead, Seg, toast } from '../lib/ui';
import { addDays, fmtShort, monday, seeded, today } from '../lib/util';
import type { AppState, Discovery, DiscoveryEntry } from '../types';

/** Idées pas encore vues (ou passées il y a plus de 60 jours), pour éviter les répétitions. */
function pool(s: AppState, category?: string): Discovery[] {
  const recent = new Set(s.discover.history.filter((h) => h.status !== 'passé' || h.date >= addDays(today(), -60)).map((h) => h.id));
  const base = DISCOVERIES.filter((d) => !category || d.category === category);
  const fresh = base.filter((d) => !recent.has(d.id));
  return fresh.length ? fresh : base;
}
const pick = (list: Discovery[], seed: string) => list[seeded(seed) % list.length];

export function dailyDiscovery(s: AppState, category?: string): Discovery {
  return pick(pool(s, category), `jour-${today()}-${s.discover.skip}-${category ?? ''}`);
}
export function weeklyDiscovery(s: AppState): Discovery {
  const L = pool(s).filter((d) => d.id !== dailyDiscovery(s).id);
  return pick(L.length ? L : DISCOVERIES, `semaine-${monday(today())}`);
}
const mark = (id: string, status: DiscoveryEntry['status']) => update((st) => {
  st.discover.history = st.discover.history.filter((h) => h.id !== id);
  st.discover.history.unshift({ id, date: today(), status });
  if (status === 'passé') st.discover.skip++;
});

function Idea({ d, label }: { d: Discovery; label: string }) {
  const h = useStore((x) => x.discover.history.find((y) => y.id === d.id));
  return (
    <Card glow>
      <div className="row between"><span className="label">{label}</span><span className="tag">{d.category}</span></div>
      <h2 style={{ margin: '10px 0 6px' }}>{d.title}</h2>
      <p>{d.description}</p>
      <div className="chips">
        <span className="tag">⏱ {d.duration}</span><span className="tag gold">{d.cost}</span><span className="tag">Matériel : {d.gear}</span>
        <span className={`tag ${d.difficulty === 'facile' ? 'ok' : d.difficulty === 'difficile' ? 'bad' : ''}`}>{d.difficulty}</span>
      </div>
      {d.source && <p className="muted small">Pour aller plus loin : {d.source}</p>}
      <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
        <button className="btn" onClick={() => { mark(d.id, 'à essayer'); toast('Ajouté à « À essayer »'); }} disabled={h?.status === 'à essayer'}>Je veux essayer</button>
        <button className="btn gold" onClick={() => { mark(d.id, 'essayé'); toast('Bravo, noté comme essayé'); }} disabled={h?.status === 'essayé'}>Déjà essayé</button>
        <button className="btn ghost" onClick={() => mark(d.id, 'passé')}>Autre suggestion</button>
      </div>
    </Card>
  );
}

export default function Discover() {
  const s = useStore((x) => x);
  const [cat, setCat] = useState('');
  const [tab, setTab] = useState<'idea' | 'history'>('idea');
  const byId = (id: string) => DISCOVERIES.find((d) => d.id === id);
  return (
    <div className="fade-in stack">
      <PageHead title="Découvre quelque chose de nouveau" sub={`${DISCOVERIES.length} idées enregistrées sur l’appareil, disponibles hors connexion.`}
        action={<Seg value={tab} onChange={setTab} options={[['idea', 'Suggestions'], ['history', 'Mon historique']]} />} />
      {tab === 'idea' ? (
        <>
          <div className="chips"><Chip on={!cat} onClick={() => setCat('')}>Toutes</Chip>{DISCOVERY_CATEGORIES.map((c) => <Chip key={c} on={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}</div>
          <Idea d={dailyDiscovery(s, cat || undefined)} label="Découverte du jour" />
          {!cat && <Idea d={weeklyDiscovery(s)} label="Défi de la semaine" />}
        </>
      ) : (
        <div className="grid-2">
          {(['à essayer', 'essayé'] as const).map((st) => {
            const L = s.discover.history.filter((h) => h.status === st);
            return (
              <Card key={st} title={st === 'à essayer' ? `À essayer (${L.length})` : `Déjà essayé (${L.length})`}>
                {L.length ? <div className="list">{L.map((h) => { const d = byId(h.id); return d && (
                  <div key={h.id} className="item">
                    <div className="grow"><div>{d.title}</div><div className="muted small">{d.category} · {fmtShort(h.date)}</div></div>
                    {st === 'à essayer' && <button className="btn sm ghost" onClick={() => mark(h.id, 'essayé')}>Fait</button>}
                    <button className="btn sm ghost" aria-label="Retirer" onClick={() => update((x) => { x.discover.history = x.discover.history.filter((y) => y.id !== h.id); })}>×</button>
                  </div>); })}</div> : <Empty title="Rien pour l’instant" />}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
