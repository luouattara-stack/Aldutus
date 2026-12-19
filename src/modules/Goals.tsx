import { useEffect, useState } from 'react';
import { update, useStore } from '../store';
import { goalProgress, nextOccurrence } from '../lib/calc';
import { Card, Chip, confirmAction, Empty, Field, Icon, Modal, PageHead, Progress, Seg, toast } from '../lib/ui';
import { DAYS, fmtShort, num, pad, today, uid } from '../lib/util';
import { notificationsAllowed } from '../native/notify';
import type { Goal, GoalFrequency, Reminder, RepeatMode } from '../types';

const FREQS: GoalFrequency[] = ['quotidien', 'hebdomadaire', 'mensuel', 'long terme'];
const EXAMPLES = ['Lire 20 minutes', 'Faire du sport', 'Boire suffisamment d’eau', 'Économiser 500 $', 'Me coucher à 23 h', 'Apprendre quelque chose', 'Faire une activité extérieure'];

export default function Goals() {
  const s = useStore((x) => x);
  const [tab, setTab] = useState<'goals' | 'reminders'>('goals');
  const [g, setG] = useState<Goal | null>(null);
  const [r, setR] = useState<Reminder | null>(null);
  const [perm, setPerm] = useState<boolean | null>(null);
  useEffect(() => { void notificationsAllowed(false).then(setPerm); }, []);
  const d = today();
  const newGoal = (title = ''): Goal => ({ id: '', title, description: '', start: d, frequency: 'quotidien', priority: 'moyenne', status: 'en cours', checks: {} });
  const newRem = (): Reminder => ({ id: '', title: '', description: '', time: '08:00', date: d, repeat: 'quotidienne', days: [0, 1, 2, 3, 4], enabled: true, notify: true });
  const repeatText = (x: Reminder) => x.repeat === 'aucune' ? `une fois, le ${fmtShort(x.date)}` : x.repeat === 'quotidienne' ? 'tous les jours' : x.days.length === 7 ? 'tous les jours' : x.days.map((k) => DAYS[k]).join(', ');

  return (
    <div className="fade-in">
      <PageHead title="Objectifs et rappels" sub="Ce que tu veux accomplir, et ce qu’ADULTUS doit te rappeler."
        action={<Seg value={tab} onChange={setTab} options={[['goals', 'Objectifs'], ['reminders', 'Rappels']]} />} />
      {tab === 'goals' ? (
        <>
          <div className="row between" style={{ marginBottom: 12 }}>
            <div className="chips">{EXAMPLES.filter((e) => !s.goals.some((x) => x.title === e)).slice(0, 4).map((e) => <Chip key={e} onClick={() => setG(newGoal(e))}>+ {e}</Chip>)}</div>
            <button className="btn" onClick={() => setG(newGoal())}><Icon name="plus" size={18} /> Objectif</button>
          </div>
          {FREQS.map((f) => {
            const L = s.goals.filter((x) => x.frequency === f);
            if (!L.length) return null;
            return (
              <div key={f} style={{ marginBottom: 18 }}>
                <h3 style={{ textTransform: 'capitalize' }}>{f === 'long terme' ? 'À long terme' : f === 'quotidien' ? 'Quotidiens' : f === 'hebdomadaire' ? 'Hebdomadaires' : 'Mensuels'}</h3>
                <div className="grid">
                  {L.map((x) => {
                    const p = goalProgress(x);
                    return (
                      <Card key={x.id} glow={x.status === 'atteint'}>
                        <div className="row between" style={{ alignItems: 'flex-start' }}>
                          <div className="grow"><b>{x.title}</b>{x.description && <div className="muted small">{x.description}</div>}</div>
                          <span className={`tag ${x.priority === 'haute' ? 'gold' : ''}`}>{x.priority}</span>
                        </div>
                        <div className="muted small" style={{ margin: '6px 0' }}>Depuis le {fmtShort(x.start)}{x.end ? ` · jusqu’au ${fmtShort(x.end)}` : ''} · {x.status}</div>
                        <div className="row between small"><span>{x.target ? `${x.current ?? 0} / ${x.target} ${x.unit ?? ''}` : 'Progression'}</span><b>{Math.round(p)} %</b></div>
                        <Progress value={p} />
                        <div className="row" style={{ marginTop: 10 }}>
                          {x.target ? (
                            <input type="number" inputMode="decimal" aria-label="Valeur actuelle" style={{ maxWidth: 120 }} value={x.current ?? 0} onChange={(e) => update((st) => { const y = st.goals.find((z) => z.id === x.id) as Goal; y.current = num(e.target.value); if (y.target && y.current >= y.target) y.status = 'atteint'; })} />
                          ) : x.frequency !== 'long terme' && (
                            <button className={`btn sm ${x.checks[d] ? '' : 'ghost'}`} onClick={() => update((st) => { const y = st.goals.find((z) => z.id === x.id) as Goal; y.checks[d] = !y.checks[d]; })}><Icon name="check" size={16} /> {x.checks[d] ? 'Fait aujourd’hui' : 'Marquer fait'}</button>
                          )}
                          <button className="btn sm ghost" onClick={() => setG(x)}>Modifier</button>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {!s.goals.length && <Empty title="Aucun objectif">Commence par un objectif quotidien simple.</Empty>}
        </>
      ) : (
        <>
          {perm === false && s.settings.notifications && (
            <Card glow><div className="row between"><span className="grow">Autorise les notifications pour recevoir tes rappels, même application fermée (Android).</span><button className="btn sm" onClick={async () => { const ok = await notificationsAllowed(true); setPerm(ok); toast(ok ? 'Notifications autorisées' : 'Notifications refusées : active-les dans les réglages du téléphone'); }}>Autoriser</button></div></Card>
          )}
          <div className="row between" style={{ margin: '12px 0' }}><span className="muted">{s.reminders.filter((x) => x.enabled).length} rappels actifs</span><button className="btn" onClick={() => setR(newRem())}><Icon name="plus" size={18} /> Rappel</button></div>
          <Card>
            {s.reminders.length ? (
              <div className="list">
                {[...s.reminders].sort((a, b) => a.time.localeCompare(b.time)).map((x) => {
                  const n = nextOccurrence(x);
                  return (
                    <div key={x.id} className="item">
                      <input type="checkbox" aria-label={`Activer ${x.title}`} checked={x.enabled} onChange={(e) => update((st) => { (st.reminders.find((z) => z.id === x.id) as Reminder).enabled = e.target.checked; })} />
                      <b className="gold" style={{ fontFamily: 'var(--mono)', width: 56 }}>{x.time}</b>
                      <div className="grow" onClick={() => setR(x)} style={{ cursor: 'pointer' }}>
                        <div className={x.enabled ? '' : 'muted'}>{x.title}</div>
                        <div className="muted small">{repeatText(x)}{x.notify ? '' : ' · sans notification'}{x.snoozedUntil && new Date(x.snoozedUntil) > new Date() ? ` · reporté à ${new Date(x.snoozedUntil).toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' })}` : ''}{n && x.enabled ? ` · prochain : ${n.toLocaleDateString('fr-CA', { weekday: 'short' })} ${pad(n.getHours())}:${pad(n.getMinutes())}` : ''}</div>
                      </div>
                      {x.enabled && <button className="btn sm ghost" onClick={() => { update((st) => { (st.reminders.find((z) => z.id === x.id) as Reminder).snoozedUntil = new Date(Date.now() + 10 * 60_000).toISOString(); }); toast('Reporté de 10 minutes'); }}>+10 min</button>}
                    </div>
                  );
                })}
              </div>
            ) : <Empty title="Aucun rappel" />}
          </Card>
          <p className="muted small" style={{ marginTop: 10 }}>Sur Android, les rappels arrivent même application fermée, selon tes autorisations et l’économie d’énergie du téléphone (Samsung : Paramètres → Batterie → Limites d’utilisation en arrière-plan → retire Adultus des applications en veille). Sur Windows, ils s’affichent tant que l’application est ouverte.</p>
        </>
      )}
      {g && <GoalForm key={g.id || 'new' + g.title} initial={g} onClose={() => setG(null)} />}
      {r && <ReminderForm key={r.id || 'new'} initial={r} onClose={() => setR(null)} />}
    </div>
  );
}

function GoalForm({ initial, onClose }: { initial: Goal; onClose: () => void }) {
  const [g, setG] = useState(initial);
  const [numeric, setNumeric] = useState(!!initial.target);
  const save = () => {
    if (!g.title.trim()) { toast('Donne un titre à ton objectif'); return; }
    const v = numeric ? g : { ...g, target: undefined, current: undefined, unit: undefined };
    update((st) => { if (v.id) Object.assign(st.goals.find((x) => x.id === v.id) as Goal, v); else st.goals.push({ ...v, id: uid() }); });
    onClose();
  };
  const del = async () => { if (await confirmAction(`Supprimer « ${g.title} » ?`)) { update((st) => { st.goals = st.goals.filter((x) => x.id !== g.id); }); onClose(); } };
  return (
    <Modal title={g.id ? 'Modifier l’objectif' : 'Nouvel objectif'} open onClose={onClose}
      footer={<>{g.id && <button className="btn ghost" onClick={del}>Supprimer</button>}<button className="btn" onClick={save}>Enregistrer</button></>}>
      <Field label="Titre"><input value={g.title} onChange={(e) => setG({ ...g, title: e.target.value })} /></Field>
      <Field label="Description"><textarea value={g.description} onChange={(e) => setG({ ...g, description: e.target.value })} /></Field>
      <div className="form" style={{ marginTop: 12 }}>
        <Field label="Fréquence"><select value={g.frequency} onChange={(e) => setG({ ...g, frequency: e.target.value as GoalFrequency })}>{FREQS.map((f) => <option key={f}>{f}</option>)}</select></Field>
        <Field label="Priorité"><select value={g.priority} onChange={(e) => setG({ ...g, priority: e.target.value as Goal['priority'] })}><option>haute</option><option>moyenne</option><option>basse</option></select></Field>
        <Field label="Date de début"><input type="date" value={g.start} onChange={(e) => setG({ ...g, start: e.target.value })} /></Field>
        <Field label="Date limite"><input type="date" value={g.end ?? ''} onChange={(e) => setG({ ...g, end: e.target.value || undefined })} /></Field>
        <Field label="Statut"><select value={g.status} onChange={(e) => setG({ ...g, status: e.target.value as Goal['status'] })}><option>en cours</option><option>atteint</option><option>en pause</option></select></Field>
      </div>
      <label className="item" style={{ cursor: 'pointer' }}><input type="checkbox" checked={numeric} onChange={(e) => setNumeric(e.target.checked)} /><span className="grow">Objectif chiffré (ex. économiser 500 $, lire 12 livres)</span></label>
      {numeric && <div className="form">
        <Field label="Cible"><input type="number" inputMode="decimal" value={g.target ?? ''} onChange={(e) => setG({ ...g, target: num(e.target.value) })} /></Field>
        <Field label="Actuel"><input type="number" inputMode="decimal" value={g.current ?? ''} onChange={(e) => setG({ ...g, current: num(e.target.value) })} /></Field>
        <Field label="Unité"><input value={g.unit ?? ''} placeholder="$, livres, km…" onChange={(e) => setG({ ...g, unit: e.target.value })} /></Field>
      </div>}
    </Modal>
  );
}

function ReminderForm({ initial, onClose }: { initial: Reminder; onClose: () => void }) {
  const [r, setR] = useState(initial);
  const save = () => {
    if (!r.title.trim()) { toast('Donne un titre au rappel'); return; }
    if ((r.repeat === 'hebdomadaire' || r.repeat === 'personnalisée') && !r.days.length) { toast('Choisis au moins un jour'); return; }
    update((st) => { if (r.id) Object.assign(st.reminders.find((x) => x.id === r.id) as Reminder, r); else st.reminders.push({ ...r, id: uid() }); });
    toast('Rappel enregistré');
    onClose();
  };
  const del = async () => { if (await confirmAction(`Supprimer le rappel « ${r.title} » ?`)) { update((st) => { st.reminders = st.reminders.filter((x) => x.id !== r.id); }); onClose(); } };
  const toggleDay = (k: number) => setR({ ...r, days: r.days.includes(k) ? r.days.filter((x) => x !== k) : [...r.days, k].sort() });
  return (
    <Modal title={r.id ? 'Modifier le rappel' : 'Nouveau rappel'} open onClose={onClose}
      footer={<>{r.id && <button className="btn ghost" onClick={del}>Supprimer</button>}<button className="btn" onClick={save}>Enregistrer</button></>}>
      <Field label="Titre"><input value={r.title} onChange={(e) => setR({ ...r, title: e.target.value })} placeholder="ex. Boire de l’eau" /></Field>
      <Field label="Description (facultatif)"><input value={r.description} onChange={(e) => setR({ ...r, description: e.target.value })} /></Field>
      <div className="form" style={{ marginTop: 12 }}>
        <Field label="Heure"><input type="time" value={r.time} onChange={(e) => setR({ ...r, time: e.target.value })} /></Field>
        <Field label={r.repeat === 'aucune' ? 'Date' : 'À partir du'}><input type="date" value={r.date} onChange={(e) => setR({ ...r, date: e.target.value })} /></Field>
        <Field label="Répétition"><select value={r.repeat} onChange={(e) => setR({ ...r, repeat: e.target.value as RepeatMode, days: e.target.value === 'hebdomadaire' ? [0] : r.days })}><option>aucune</option><option>quotidienne</option><option>hebdomadaire</option><option>personnalisée</option></select></Field>
      </div>
      {(r.repeat === 'hebdomadaire' || r.repeat === 'personnalisée') && (
        <div className="chips" style={{ marginTop: 12 }}>{DAYS.map((dd, k) => <Chip key={dd} on={r.days.includes(k)} onClick={() => toggleDay(k)}>{dd}</Chip>)}</div>
      )}
      <label className="item" style={{ cursor: 'pointer' }}><input type="checkbox" checked={r.enabled} onChange={(e) => setR({ ...r, enabled: e.target.checked })} /><span className="grow">Rappel activé</span></label>
      <label className="item" style={{ cursor: 'pointer' }}><input type="checkbox" checked={r.notify} onChange={(e) => setR({ ...r, notify: e.target.checked })} /><span className="grow">Envoyer une notification</span></label>
    </Modal>
  );
}
