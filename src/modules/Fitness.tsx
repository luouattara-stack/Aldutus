import { useEffect, useMemo, useState } from 'react';
import { getState, update, useStore } from '../store';
import { EXERCISES, MUSCLE_GROUPS } from '../data/exercises';
import { advice, ALL_EQUIPMENT, equipmentFor, exerciseById, isAvailable, LEVELS, MODE_LABELS, needsRest, records, resolveItem, volume } from '../lib/fitness';
import { Card, Chart, Chip, confirmAction, Empty, Field, Icon, Modal, PageHead, PoseFigure, Seg, Stat, toast } from '../lib/ui';
import { addDays, DAYS, DAYS_LONG, fmtShort, monday, num, pad, round1, today, uid, weekday } from '../lib/util';
import type { ActiveWorkout, BodyEntry, Equipment, EquipmentMode, Exercise, Level, Program, RunEntry, SessionItem, SessionTemplate } from '../types';

type Tab = 'today' | 'equipment' | 'library' | 'programs' | 'progress';

export default function Fitness() {
  const s = useStore((x) => x);
  const [tab, setTab] = useState<Tab>('today');
  if (s.fitness.active) return <WorkoutMode />;
  return (
    <div className="fade-in">
      <PageHead title="Fitness et Home Gym" sub="Exercices adaptés à ton matériel, programmes, mode entraînement et progression, sans IA."
        action={<Seg value={tab} onChange={setTab} options={[['today', 'Aujourd’hui'], ['equipment', 'Équipement'], ['library', 'Exercices'], ['programs', 'Programmes'], ['progress', 'Progression']]} />} />
      {tab === 'today' && <Today onPrograms={() => setTab('programs')} />}
      {tab === 'equipment' && <EquipmentTab />}
      {tab === 'library' && <Library />}
      {tab === 'programs' && <Programs />}
      {tab === 'progress' && <Progress />}
    </div>
  );
}

/* ---------- Démarrer une séance ---------- */
export function startWorkout(session: SessionTemplate) {
  const s = getState();
  const eq = equipmentFor(s.fitness.mode, s.fitness.custom), used = new Set<string>();
  const items = session.items.map((it) => resolveItem(it, eq, s.fitness.level, used)).filter((it) => exerciseById(it.exerciseId));
  if (!items.length) { toast('Aucun exercice compatible avec ton matériel'); return; }
  update((st) => {
    st.fitness.active = { name: session.name, startedAt: Date.now(), index: 0, restUntil: 0, items: items.map((it) => ({ ...it, log: { exerciseId: it.exerciseId, sets: [], goodTechnique: true, pain: 0 } })) };
  });
}

function Today({ onPrograms }: { onPrograms: () => void }) {
  const s = useStore((x) => x);
  const prog = s.fitness.programs.find((p) => p.id === s.fitness.activeProgram);
  const d = today(), wd = weekday(d), plan = s.fitness.weekPlan[wd];
  const todaySession = prog?.sessions.find((x) => x.id === plan);
  const doneToday = s.fitness.logs.filter((l) => l.date === d);
  const week = s.fitness.logs.filter((l) => l.date >= monday(d));
  const rest = needsRest(s.fitness.logs);
  return (
    <div className="stack">
      <div className="grid">
        <Card glow={!!todaySession && !doneToday.length}>
          <div className="label">Séance du jour</div>
          {doneToday.length ? <><h3 style={{ marginTop: 8 }}>Séance faite</h3><p className="muted">{doneToday.map((l) => l.name).join(', ')} · bravo.</p></>
            : plan === 'repos' || rest ? <><h3 style={{ marginTop: 8 }}>Jour de repos</h3><p className="muted">{rest ? 'Trois jours d’entraînement d’affilée : ton corps a besoin de récupérer. Une séance de mobilité légère est possible.' : 'Prévu dans ton planning. Marche, étirements ou rien du tout.'}</p></>
            : todaySession ? <><h3 style={{ marginTop: 8 }}>{todaySession.name}</h3><p className="muted">{todaySession.items.length} exercices · {prog?.name}</p><button className="btn" onClick={() => startWorkout(todaySession)}><Icon name="play" size={18} /> Commencer ma séance</button></>
            : <><h3 style={{ marginTop: 8 }}>Pas de séance prévue</h3><p className="muted">Choisis un programme ou lance une séance libre.</p><button className="btn ghost" onClick={onPrograms}>Voir les programmes</button></>}
        </Card>
        <Card><Stat label="Cette semaine" value={`${week.length} séance${week.length > 1 ? 's' : ''}`} hint={`${week.reduce((a, l) => a + l.minutes, 0)} min · ${Math.round(week.reduce((a, l) => a + volume(l), 0))} kg soulevés`} /></Card>
        <Card><Stat label="Matériel" value={MODE_LABELS[s.fitness.mode]} hint={`Niveau ${LEVELS[s.fitness.level].toLowerCase()}`} /></Card>
      </div>
      {prog && (
        <Card title={`Planning de la semaine · ${prog.name}`}>
          <div className="scroll-x">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(92px, 1fr))', gap: 6 }}>
              {DAYS.map((dd, k) => {
                const date = addDays(monday(d), k), done = s.fitness.logs.some((l) => l.date === date);
                return (
                  <div key={dd} className={`card ${k === wd ? 'selected' : ''}`} style={{ padding: 10 }}>
                    <div className="label">{dd}</div>
                    <select aria-label={`Séance du ${DAYS_LONG[k]}`} style={{ marginTop: 6, fontSize: 14, minHeight: 40, padding: '6px 8px' }} value={s.fitness.weekPlan[k] ?? ''} onChange={(e) => update((st) => { st.fitness.weekPlan[k] = e.target.value as SessionTemplate['id']; })}>
                      <option value="">—</option><option value="repos">Repos</option>
                      {prog.sessions.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                    </select>
                    {done && <div className="small ok" style={{ marginTop: 4 }}>✓ faite</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      )}
      <Card title="Séances libres">
        <div className="chips">
          {(prog?.sessions ?? s.fitness.programs.find((p) => p.id === 'sans-equipement')?.sessions ?? []).map((x) => <Chip key={x.id} onClick={() => startWorkout(x)}>▶ {x.name}</Chip>)}
          {s.fitness.programs.find((p) => p.id === 'mobilite')?.sessions.map((x) => <Chip key={x.id} onClick={() => startWorkout(x)}>▶ Mobilité (jour de repos)</Chip>)}
        </div>
      </Card>
    </div>
  );
}

/* ---------- Équipement ---------- */
function EquipmentTab() {
  const s = useStore((x) => x);
  const eq = equipmentFor(s.fitness.mode, s.fitness.custom);
  const count = EXERCISES.filter((e) => isAvailable(e, eq)).length;
  return (
    <div className="stack">
      <Card title="Mon matériel">
        <div className="grid">
          {(Object.keys(MODE_LABELS) as EquipmentMode[]).map((m) => (
            <button key={m} className={`card click ${s.fitness.mode === m ? 'selected' : ''}`} style={{ textAlign: 'left', color: 'inherit', font: 'inherit' }} onClick={() => update((st) => { st.fitness.mode = m; })}>
              <b>{MODE_LABELS[m]}</b>
              <div className="muted small">{m === 'perso' ? 'Coche ce que tu possèdes' : m === 'salle' ? 'Machines, poulies, barres et poids libres' : m === 'sans' ? 'Poids du corps uniquement' : 'Plus les exercices au poids du corps'}</div>
            </button>
          ))}
        </div>
        {s.fitness.mode === 'perso' && (
          <div className="chips" style={{ marginTop: 12 }}>
            {ALL_EQUIPMENT.filter((x) => x !== 'aucun').map((x) => <Chip key={x} on={s.fitness.custom.includes(x)} onClick={() => update((st) => { const c = st.fitness.custom; st.fitness.custom = c.includes(x) ? c.filter((y) => y !== x) : [...c, x as Equipment]; })}>{x}</Chip>)}
          </div>
        )}
        <p className="muted small" style={{ marginTop: 12 }}>{count} exercices sur {EXERCISES.length} sont faisables avec ce matériel. Les programmes choisissent automatiquement des exercices compatibles.</p>
      </Card>
      <Card title="Mon niveau">
        <Seg value={String(s.fitness.level)} onChange={(v) => update((st) => { st.fitness.level = +v as Level; })} options={LEVELS.map((l, i) => [String(i), l] as [string, string])} />
      </Card>
    </div>
  );
}

/* ---------- Bibliothèque ---------- */
function Library() {
  const s = useStore((x) => x);
  const [group, setGroup] = useState('Pectoraux');
  const [q, setQ] = useState('');
  const [onlyMine, setOnlyMine] = useState(true);
  const [open, setOpen] = useState<Exercise | null>(null);
  const eq = equipmentFor(s.fitness.mode, s.fitness.custom);
  const list = EXERCISES.filter((e) => (q ? e.name.toLowerCase().includes(q.toLowerCase()) : e.group === group) && (!onlyMine || isAvailable(e, eq)));
  return (
    <div className="stack">
      <div className="row">
        <input className="grow" type="search" placeholder="Rechercher un exercice" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un exercice" />
        <label className="row small" style={{ cursor: 'pointer' }}><input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} /> Avec mon matériel</label>
      </div>
      {!q && <div className="chips">{MUSCLE_GROUPS.map((g) => <Chip key={g} on={g === group} onClick={() => setGroup(g)}>{g}</Chip>)}</div>}
      {list.length ? (
        <div className="grid">
          {list.map((e) => (
            <Card key={e.id} className="click" onClick={() => setOpen(e)}>
              <div style={{ color: 'var(--text)' }}><PoseFigure pose={e.pose} weights={e.equipment.some((x) => x === 'haltères' || x === 'kettlebell')} size={180} /></div>
              <b>{e.name}</b>
              <div className="muted small">{e.muscles}</div>
              <div className="chips" style={{ marginTop: 6 }}><span className="tag ok">{LEVELS[e.level]}</span><span className="tag">{e.equipment.map((x) => (x === 'aucun' ? 'sans matériel' : x)).join(', ')}</span></div>
            </Card>
          ))}
        </div>
      ) : <Empty title="Aucun exercice">Change de groupe ou décoche « Avec mon matériel ».</Empty>}
      {open && <ExerciseSheet ex={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function ExerciseSheet({ ex, onClose }: { ex: Exercise; onClose: () => void }) {
  const s = useStore((x) => x);
  const a = advice(s, ex);
  const reps = ex.unit === 'sec' ? `${ex.repsLow} à ${ex.repsHigh} secondes` : `${ex.repsLow} à ${ex.repsHigh} répétitions`;
  return (
    <Modal title={ex.name} open onClose={onClose} wide>
      <div className="grid-2">
        <div style={{ color: 'var(--text)', textAlign: 'center' }}><PoseFigure pose={ex.pose} weights={ex.equipment.some((x) => x === 'haltères' || x === 'kettlebell')} size={260} /><div className="muted small">Illustration schématique de la position</div></div>
        <div className="col">
          <div className="chips"><span className="tag ok">{LEVELS[ex.level]}</span><span className="tag">{ex.group}</span><span className="tag">{ex.equipment.map((x) => (x === 'aucun' ? 'sans matériel' : x)).join(', ')}</span></div>
          <div><b>Muscles sollicités</b><div className="muted">{ex.muscles}</div></div>
          <div className="grid"><Stat label="Séries" value={ex.sets} /><Stat label="Objectif" value={`${ex.repsLow}-${ex.repsHigh}${ex.unit === 'sec' ? ' s' : ''}`} /><Stat label="Repos" value={ex.rest >= 60 ? `${round1(ex.rest / 60)} min` : `${ex.rest} s`} /></div>
        </div>
      </div>
      <div className="stack" style={{ marginTop: 14 }}>
        <div><h4>Position de départ</h4><p>{ex.start}</p></div>
        <div><h4>Technique</h4><p>{ex.technique}</p></div>
        <div><h4>Respiration</h4><p>{ex.breathing}</p></div>
        <div><h4>Erreurs fréquentes</h4><p>{ex.mistakes}</p></div>
        <div className="grid-2"><div><h4>Plus facile</h4><p>{ex.easier}</p></div><div><h4>Plus difficile</h4><p>{ex.harder}</p></div></div>
        <Card glow={a.kind === 'up'}><div className="label">Conseil de progression</div><p style={{ marginTop: 6 }}>{a.text}</p><div className="muted small">Format : {ex.sets} séries de {reps}.</div></Card>
      </div>
    </Modal>
  );
}

/* ---------- Programmes ---------- */
function Programs() {
  const s = useStore((x) => x);
  const [edit, setEdit] = useState<Program | null>(null);
  const activate = (p: Program) => update((st) => {
    st.fitness.activeProgram = p.id;
    const days = p.sessions.length === 1 ? [0, 2, 4] : p.sessions.length === 2 ? [0, 1, 3, 4] : [0, 1, 2, 4, 5];
    st.fitness.weekPlan = {};
    for (let k = 0; k < 7; k++) st.fitness.weekPlan[k] = days.includes(k) ? p.sessions[days.indexOf(k) % p.sessions.length].id : 'repos';
    toast(`Programme « ${p.name} » activé, planning créé`);
  });
  return (
    <div className="stack">
      <div className="row between"><span className="muted">Les exercices s’adaptent à ton matériel et ton niveau au moment de la séance.</span><button className="btn" onClick={() => setEdit({ id: '', name: 'Mon programme', description: '', custom: true, sessions: [{ id: uid(), name: 'Séance A', items: [] }] })}><Icon name="plus" size={18} /> Créer un programme</button></div>
      <div className="grid">
        {s.fitness.programs.map((p) => (
          <Card key={p.id} glow={p.id === s.fitness.activeProgram}>
            <div className="row between"><b>{p.name}</b>{p.custom && <span className="tag gold">perso</span>}</div>
            <p className="muted small" style={{ margin: '6px 0' }}>{p.description || `${p.sessions.length} séance(s)`}</p>
            <div className="small muted">{p.sessions.map((x) => `${x.name} (${x.items.length})`).join(' · ')}</div>
            <div className="row" style={{ marginTop: 10 }}>
              {p.id === s.fitness.activeProgram ? <span className="tag ok">Programme actif</span> : <button className="btn sm" onClick={() => activate(p)}>Activer</button>}
              <button className="btn sm ghost" onClick={() => startWorkout(p.sessions[0])}>▶ Essayer</button>
              {p.custom && <button className="btn sm ghost" onClick={() => setEdit(p)}>Modifier</button>}
            </div>
          </Card>
        ))}
      </div>
      {edit && <ProgramEditor key={edit.id || 'new'} initial={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

function ProgramEditor({ initial, onClose }: { initial: Program; onClose: () => void }) {
  const s = useStore((x) => x);
  const [p, setP] = useState(initial);
  const [si, setSi] = useState(0);
  const eq = equipmentFor(s.fitness.mode, s.fitness.custom);
  const options = useMemo(() => EXERCISES.filter((e) => isAvailable(e, eq)), [eq]);
  const sess = p.sessions[si];
  const setSess = (patch: Partial<SessionTemplate>) => setP({ ...p, sessions: p.sessions.map((x, k) => (k === si ? { ...x, ...patch } : x)) });
  const setItem = (k: number, patch: Partial<SessionItem>) => setSess({ items: sess.items.map((x, j) => (j === k ? { ...x, ...patch } : x)) });
  const moveItem = (k: number, d: number) => { const it = [...sess.items], j = k + d; if (j < 0 || j >= it.length) return; [it[k], it[j]] = [it[j], it[k]]; setSess({ items: it }); };
  const save = () => {
    if (!p.sessions.some((x) => x.items.length)) { toast('Ajoute au moins un exercice'); return; }
    update((st) => { const v = { ...p, id: p.id || uid() }; const i = st.fitness.programs.findIndex((x) => x.id === v.id); if (i >= 0) st.fitness.programs[i] = v; else st.fitness.programs.push(v); });
    toast('Programme enregistré');
    onClose();
  };
  const del = async () => { if (await confirmAction(`Supprimer « ${p.name} » ?`)) { update((st) => { st.fitness.programs = st.fitness.programs.filter((x) => x.id !== p.id); if (st.fitness.activeProgram === p.id) st.fitness.activeProgram = undefined; }); onClose(); } };
  return (
    <Modal title="Créer mon programme" open onClose={onClose} wide footer={<>{p.id && <button className="btn ghost" onClick={del}>Supprimer</button>}<button className="btn" onClick={save}>Enregistrer</button></>}>
      <div className="form">
        <Field label="Nom du programme"><input value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></Field>
        <Field label="Description"><input value={p.description} onChange={(e) => setP({ ...p, description: e.target.value })} /></Field>
      </div>
      <div className="chips" style={{ margin: '12px 0' }}>
        {p.sessions.map((x, k) => <Chip key={x.id} on={k === si} onClick={() => setSi(k)}>{x.name}</Chip>)}
        <Chip onClick={() => { setP({ ...p, sessions: [...p.sessions, { id: uid(), name: `Séance ${String.fromCharCode(65 + p.sessions.length)}`, items: [] }] }); setSi(p.sessions.length); }}>+ Séance</Chip>
      </div>
      {sess && (
        <>
          <div className="row"><Field label="Nom de la séance"><input value={sess.name} onChange={(e) => setSess({ name: e.target.value })} /></Field>{p.sessions.length > 1 && <button className="btn sm ghost" onClick={() => { setP({ ...p, sessions: p.sessions.filter((_, k) => k !== si) }); setSi(0); }}>Retirer la séance</button>}</div>
          <div className="list" style={{ marginTop: 10 }}>
            {sess.items.map((it, k) => (
              <div key={k} className="item" style={{ flexWrap: 'wrap' }}>
                <select className="grow" aria-label="Exercice" value={it.exerciseId} onChange={(e) => { const ex = exerciseById(e.target.value); setItem(k, { exerciseId: e.target.value, repsLow: ex?.repsLow ?? 8, repsHigh: ex?.repsHigh ?? 12, rest: ex?.rest ?? 60 }); }} style={{ flex: '1 1 220px' }}>
                  {options.map((e) => <option key={e.id} value={e.id}>{e.group} · {e.name}</option>)}
                </select>
                <label className="small">Séries<input type="number" style={{ width: 70 }} value={it.sets} onChange={(e) => setItem(k, { sets: Math.max(1, num(e.target.value)) })} /></label>
                <label className="small">Min<input type="number" style={{ width: 70 }} value={it.repsLow} onChange={(e) => setItem(k, { repsLow: num(e.target.value) })} /></label>
                <label className="small">Max<input type="number" style={{ width: 70 }} value={it.repsHigh} onChange={(e) => setItem(k, { repsHigh: num(e.target.value) })} /></label>
                <label className="small">Repos (s)<input type="number" style={{ width: 80 }} value={it.rest} onChange={(e) => setItem(k, { rest: num(e.target.value) })} /></label>
                <button className="icon-btn" aria-label="Monter" onClick={() => moveItem(k, -1)}><Icon name="up" size={16} /></button>
                <button className="icon-btn" aria-label="Descendre" onClick={() => moveItem(k, 1)}><Icon name="down" size={16} /></button>
                <button className="icon-btn" aria-label="Retirer" onClick={() => setSess({ items: sess.items.filter((_, j) => j !== k) })}><Icon name="trash" size={16} /></button>
              </div>
            ))}
          </div>
          <button className="btn sm ghost" style={{ marginTop: 10 }} onClick={() => { const e = options[0]; if (e) setSess({ items: [...sess.items, { exerciseId: e.id, sets: e.sets, repsLow: e.repsLow, repsHigh: e.repsHigh, rest: e.rest }] }); }}><Icon name="plus" size={16} /> Ajouter un exercice</button>
        </>
      )}
    </Modal>
  );
}

/* ---------- Mode entraînement ---------- */
function WorkoutMode() {
  const s = useStore((x) => x);
  const A = s.fitness.active as ActiveWorkout;
  const [now, setNow] = useState(Date.now());
  const [chrono, setChrono] = useState(0);
  const [entry, setEntry] = useState({ kg: '', reps: '', sec: '' });
  const [finish, setFinish] = useState(false);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, []);
  const cur = A.items[A.index], ex = exerciseById(cur.exerciseId) as Exercise;
  const restLeft = Math.max(0, Math.ceil((A.restUntil - now) / 1000));
  const elapsed = Math.floor((now - A.startedAt) / 1000);
  const setNo = cur.log.sets.length + 1, timed = ex.unit === 'sec';
  const adv = advice(s, ex, cur);
  const lastSet = cur.log.sets.at(-1);
  useEffect(() => { setEntry({ kg: lastSet ? String(lastSet.kg || '') : '', reps: '', sec: '' }); }, [A.index]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (A.restUntil && restLeft === 0 && now - A.restUntil < 600) { try { navigator.vibrate?.(300); } catch { /* sans vibreur */ } } }, [restLeft]); // eslint-disable-line react-hooks/exhaustive-deps
  const chronoSec = chrono ? Math.floor((now - chrono) / 1000) : 0;
  const mutate = (fn: (a: ActiveWorkout) => void) => update((st) => { if (st.fitness.active) fn(st.fitness.active); });
  const validate = () => {
    const sec = timed ? num(entry.sec) || chronoSec : 0, reps = timed ? 0 : num(entry.reps);
    if (timed ? !sec : !reps) { toast(timed ? 'Indique les secondes tenues' : 'Indique les répétitions faites'); return; }
    setChrono(0);
    mutate((a) => { a.items[a.index].log.sets.push({ kg: num(entry.kg), reps, sec }); a.restUntil = Date.now() + a.items[a.index].rest * 1000; });
    setEntry({ ...entry, reps: '', sec: '' });
  };
  const goTo = (i: number) => mutate((a) => { a.index = Math.max(0, Math.min(a.items.length - 1, i)); a.restUntil = 0; });
  return (
    <div className="fade-in stack">
      <div className="row between">
        <div><div className="label ok">● Séance en cours</div><h2 style={{ margin: 0 }}>{A.name}</h2></div>
        <div className="timer" style={{ fontSize: 34 }} aria-label="Chronomètre de la séance">{pad(Math.floor(elapsed / 60))}:{pad(elapsed % 60)}</div>
      </div>
      <div className="chips">{A.items.map((it, k) => <Chip key={k} on={k === A.index} onClick={() => goTo(k)}>{it.log.sets.length >= it.sets ? '✓ ' : ''}{exerciseById(it.exerciseId)?.name}</Chip>)}</div>
      {restLeft > 0 && (
        <div className="rest-box">
          <div className="label" style={{ color: 'inherit', opacity: 0.8 }}>Repos</div>
          <div className="timer">{Math.floor(restLeft / 60)}:{pad(restLeft % 60)}</div>
          <div className="row" style={{ justifyContent: 'center', marginTop: 10 }}>
            <button className="btn sm ghost" onClick={() => mutate((a) => { a.restUntil += 30_000; })}>+30 s</button>
            <button className="btn sm gold" onClick={() => mutate((a) => { a.restUntil = 0; })}>Passer le repos</button>
          </div>
        </div>
      )}
      <div className="grid-2">
        <Card>
          <div style={{ color: 'var(--text)', textAlign: 'center' }}><PoseFigure pose={ex.pose} weights={ex.equipment.some((x) => x === 'haltères' || x === 'kettlebell')} size={240} /></div>
          <h3>{ex.name}</h3>
          <div className="muted small">{ex.muscles}</div>
          <p style={{ marginTop: 8 }}>{ex.technique}</p>
          <p className="muted small">Respiration : {ex.breathing}</p>
          <div className={`small ${adv.kind === 'up' ? 'ok' : adv.kind === 'stop' || adv.kind === 'down' ? 'bad' : 'gold'}`}>{adv.text}</div>
        </Card>
        <Card glow>
          <div className="row between"><div className="label">Série {Math.min(setNo, cur.sets)} sur {cur.sets}</div><div className="muted small">Objectif {cur.repsLow}-{cur.repsHigh}{timed ? ' s' : ' reps'} · repos {cur.rest} s</div></div>
          <table style={{ marginTop: 8 }}>
            <tbody>{cur.log.sets.map((x, k) => <tr key={k}><td>Série {k + 1}</td><td className="num">{x.kg ? `${x.kg} ${s.settings.units === 'imperial' ? 'lb' : 'kg'} × ` : ''}{timed ? `${x.sec} s` : `${x.reps} reps`}</td><td className="ok">✓</td></tr>)}</tbody>
          </table>
          {cur.log.sets.length < cur.sets + 2 && (
            <div className="form" style={{ marginTop: 10 }}>
              {!ex.equipment.every((x) => x === 'aucun') && <Field label={`Charge (${s.settings.units === 'imperial' ? 'lb' : 'kg'})`}><input type="number" inputMode="decimal" value={entry.kg} onChange={(e) => setEntry({ ...entry, kg: e.target.value })} /></Field>}
              {timed ? (
                <Field label="Secondes tenues">
                  <div className="row"><input className="grow" type="number" inputMode="numeric" value={entry.sec || (chrono ? String(chronoSec) : '')} onChange={(e) => setEntry({ ...entry, sec: e.target.value })} /><button className="btn sm ghost" onClick={() => { if (chrono) { setEntry({ ...entry, sec: String(chronoSec) }); setChrono(0); } else setChrono(Date.now()); }}>{chrono ? 'Stop' : 'Chrono'}</button></div>
                </Field>
              ) : <Field label="Répétitions faites"><input type="number" inputMode="numeric" value={entry.reps} onChange={(e) => setEntry({ ...entry, reps: e.target.value })} /></Field>}
            </div>
          )}
          <button className="btn" style={{ width: '100%', marginTop: 12 }} onClick={validate}><Icon name="check" size={18} /> Valider la série</button>
          <label className="item" style={{ cursor: 'pointer' }}><input type="checkbox" checked={cur.log.goodTechnique} onChange={(e) => mutate((a) => { a.items[a.index].log.goodTechnique = e.target.checked; })} /><span className="grow">Bonne technique sur toutes les séries</span></label>
          <Field label="Douleur ressentie">
            <select value={cur.log.pain} onChange={(e) => { const v = +e.target.value as 0 | 1 | 2 | 3; mutate((a) => { a.items[a.index].log.pain = v; }); if (v >= 2) toast('Douleur notée : arrête cet exercice si elle augmente'); }}>
              <option value={0}>Aucune</option><option value={1}>Légère gêne</option><option value={2}>Modérée</option><option value={3}>Forte</option>
            </select>
          </Field>
        </Card>
      </div>
      <div className="row between">
        <button className="btn ghost" disabled={A.index === 0} onClick={() => goTo(A.index - 1)}><Icon name="left" size={18} /> Précédent</button>
        <button className="btn ghost" onClick={async () => { if (await confirmAction('Abandonner la séance ? Les séries saisies seront perdues.', 'Abandonner')) update((st) => { st.fitness.active = undefined; }); }}>Abandonner</button>
        {A.index < A.items.length - 1 ? <button className="btn" onClick={() => goTo(A.index + 1)}>Exercice suivant <Icon name="right" size={18} /></button> : null}
        <button className="btn gold" onClick={() => setFinish(true)}>Terminer la séance</button>
      </div>
      {finish && <FinishModal onClose={() => setFinish(false)} />}
    </div>
  );
}

function FinishModal({ onClose }: { onClose: () => void }) {
  const A = getState().fitness.active as ActiveWorkout;
  const [effort, setEffort] = useState(7);
  const [fatigue, setFatigue] = useState(3);
  const done = A.items.filter((it) => it.log.sets.length);
  const save = () => {
    if (!done.length) { toast('Valide au moins une série'); return; }
    update((st) => {
      st.fitness.logs.push({ id: uid(), date: today(), name: A.name, minutes: Math.round((Date.now() - A.startedAt) / 60000), effort, fatigue, items: done.map((it) => it.log) });
      st.fitness.active = undefined;
      const g = st.goals.find((x) => /sport/i.test(x.title) && x.status === 'en cours');
      if (g) g.checks[today()] = true;
    });
    toast('Séance enregistrée');
  };
  return (
    <Modal title="Fin de séance" open onClose={onClose} footer={<button className="btn" onClick={save}>Enregistrer la séance</button>}>
      <p>{done.length} exercices · {done.reduce((a, it) => a + it.log.sets.length, 0)} séries · {Math.round((Date.now() - A.startedAt) / 60000)} min</p>
      <Field label={`Difficulté ressentie : ${effort} / 10`}><input type="range" min={1} max={10} value={effort} onChange={(e) => setEffort(+e.target.value)} /></Field>
      <Field label={`Fatigue générale : ${fatigue} / 5`}><input type="range" min={1} max={5} value={fatigue} onChange={(e) => setFatigue(+e.target.value)} /></Field>
      <p className="muted small">Une fatigue de 4 ou 5 empêche la progression automatique à la séance suivante.</p>
    </Modal>
  );
}

/* ---------- Progression ---------- */
function Progress() {
  const s = useStore((x) => x);
  const [body, setBody] = useState(false);
  const [run, setRun] = useState(false);
  const unit = s.settings.units === 'imperial' ? 'lb' : 'kg';
  const weights = [...s.fitness.body].filter((b) => b.weight).sort((a, b) => a.date.localeCompare(b.date)).slice(-20);
  const weeks = [...Array(8)].map((_, i) => addDays(monday(today()), -7 * (7 - i)));
  const runs = [...s.fitness.runs].sort((a, b) => a.date.localeCompare(b.date));
  const best5 = runs.filter((r) => r.kind === 'Course' && r.km >= 5).sort((a, b) => a.minutes / a.km - b.minutes / b.km)[0];
  const pace = (r: RunEntry) => { const p = r.minutes / r.km; return `${Math.floor(p)}:${pad(Math.round((p % 1) * 60))} /km`; };
  const meas = [...s.fitness.body].filter((b) => b.waist || b.chest || b.arm).sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="stack">
      <div className="grid">
        <Card><Stat label="Séances au total" value={s.fitness.logs.length} hint={`${s.fitness.logs.filter((l) => l.date.slice(0, 7) === today().slice(0, 7)).length} ce mois-ci`} /></Card>
        <Card><Stat label="Poids actuel" value={weights.at(-1) ? `${weights.at(-1)?.weight} ${unit}` : '—'} hint={weights.length > 1 ? `${round1((weights.at(-1)?.weight ?? 0) - (weights[0].weight ?? 0))} ${unit} depuis le début` : ''} /></Card>
        <Card><Stat label="Course : meilleur 5 km et +" value={best5 ? pace(best5) : '—'} hint={`${round1(runs.reduce((a, r) => a + r.km, 0))} km au total`} /></Card>
      </div>
      <div className="grid-2">
        <Card title="Séances par semaine"><Chart ariaLabel="Séances par semaine" bars labels={weeks.map(fmtShort)} series={[{ values: weeks.map((w) => s.fitness.logs.filter((l) => monday(l.date) === w).length) }]} /></Card>
        <Card title="Poids corporel" action={<button className="btn sm" onClick={() => setBody(true)}>+ Mesure</button>}>
          <Chart ariaLabel="Poids corporel" labels={weights.map((w) => fmtShort(w.date))} series={[{ values: weights.map((w) => w.weight ?? NaN) }]} format={(n) => round1(n) + ''} />
        </Card>
        <Card title="Records personnels">
          {records(s.fitness.logs).length ? <div className="list">{records(s.fitness.logs).slice(0, 10).map((r) => <div key={r.id} className="item small"><span className="grow">{exerciseById(r.id)?.name}</span><b>{r.kg ? `${r.kg} ${unit} × ${r.reps}` : r.sec ? `${r.sec} s` : `${r.reps} reps`}</b><span className="muted">{fmtShort(r.date)}</span></div>)}</div> : <Empty title="Pas encore de record">Termine une séance pour les voir.</Empty>}
        </Card>
        <Card title="Course et endurance" action={<button className="btn sm" onClick={() => setRun(true)}>+ Sortie</button>}>
          <Chart ariaLabel="Distance par semaine" bars labels={weeks.map(fmtShort)} series={[{ values: weeks.map((w) => round1(runs.filter((r) => monday(r.date) === w).reduce((a, r) => a + r.km, 0))) }]} format={(n) => round1(n) + ' km'} />
          <div className="list">{runs.slice(-5).reverse().map((r) => <div key={r.id} className="item small"><span className="grow">{r.kind} · {r.km} km en {r.minutes} min</span><span className="muted">{pace(r)} · {fmtShort(r.date)}</span></div>)}</div>
        </Card>
      </div>
      <Card title="Mensurations">
        {meas.length ? <div className="scroll-x"><table><thead><tr><th>Date</th><th className="num">Taille</th><th className="num">Poitrine</th><th className="num">Bras</th><th className="num">Cuisse</th><th className="num">Hanches</th></tr></thead><tbody>{meas.slice(0, 8).map((m) => <tr key={m.id}><td>{fmtShort(m.date)}</td><td className="num">{m.waist ?? '—'}</td><td className="num">{m.chest ?? '—'}</td><td className="num">{m.arm ?? '—'}</td><td className="num">{m.thigh ?? '—'}</td><td className="num">{m.hips ?? '—'}</td></tr>)}</tbody></table></div> : <p className="muted small">Ajoute tes mensurations (en cm) avec « + Mesure », toutes les 2 à 4 semaines.</p>}
      </Card>
      <Card title="Historique des séances">
        {s.fitness.logs.length ? <div className="list">{[...s.fitness.logs].reverse().slice(0, 15).map((l) => <div key={l.id} className="item"><div className="grow"><b>{l.name}</b><div className="muted small">{fmtShort(l.date)} · {l.minutes} min · difficulté {l.effort}/10 · {l.items.length} exercices</div></div><button className="icon-btn" aria-label="Supprimer" onClick={async () => { if (await confirmAction('Supprimer cette séance de l’historique ?')) update((st) => { st.fitness.logs = st.fitness.logs.filter((x) => x.id !== l.id); }); }}><Icon name="trash" size={16} /></button></div>)}</div> : <Empty title="Aucune séance" />}
      </Card>
      {body && <BodyForm unit={unit} onClose={() => setBody(false)} />}
      {run && <RunForm onClose={() => setRun(false)} />}
    </div>
  );
}

function BodyForm({ unit, onClose }: { unit: string; onClose: () => void }) {
  const [b, setB] = useState<BodyEntry>({ id: uid(), date: today() });
  const f = (k: keyof BodyEntry, l: string) => <Field label={l}><input type="number" inputMode="decimal" step="0.1" value={(b[k] as number | undefined) ?? ''} onChange={(e) => setB({ ...b, [k]: e.target.value ? num(e.target.value) : undefined })} /></Field>;
  return (
    <Modal title="Nouvelle mesure" open onClose={onClose} footer={<button className="btn" onClick={() => { update((st) => { st.fitness.body.push(b); }); onClose(); }}>Enregistrer</button>}>
      <div className="form">
        <Field label="Date"><input type="date" value={b.date} onChange={(e) => setB({ ...b, date: e.target.value })} /></Field>
        {f('weight', `Poids (${unit})`)}{f('waist', 'Tour de taille (cm)')}{f('chest', 'Poitrine (cm)')}{f('arm', 'Bras (cm)')}{f('thigh', 'Cuisse (cm)')}{f('hips', 'Hanches (cm)')}
      </div>
    </Modal>
  );
}
function RunForm({ onClose }: { onClose: () => void }) {
  const [r, setR] = useState<RunEntry>({ id: uid(), date: today(), km: 0, minutes: 0, kind: 'Course' });
  return (
    <Modal title="Nouvelle sortie" open onClose={onClose} footer={<button className="btn" onClick={() => { if (!r.km || !r.minutes) { toast('Indique la distance et la durée'); return; } update((st) => { st.fitness.runs.push(r); }); onClose(); }}>Enregistrer</button>}>
      <div className="form">
        <Field label="Activité"><select value={r.kind} onChange={(e) => setR({ ...r, kind: e.target.value as RunEntry['kind'] })}><option>Course</option><option>Marche</option><option>Vélo</option><option>Natation</option></select></Field>
        <Field label="Date"><input type="date" value={r.date} onChange={(e) => setR({ ...r, date: e.target.value })} /></Field>
        <Field label="Distance (km)"><input type="number" inputMode="decimal" step="0.01" value={r.km || ''} onChange={(e) => setR({ ...r, km: num(e.target.value) })} /></Field>
        <Field label="Durée (min)"><input type="number" inputMode="decimal" value={r.minutes || ''} onChange={(e) => setR({ ...r, minutes: num(e.target.value) })} /></Field>
      </div>
    </Modal>
  );
}
