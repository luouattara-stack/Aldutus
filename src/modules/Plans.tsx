import { useState } from 'react';
import { update, useStore } from '../store';
import { Card, Chip, confirmAction, Empty, Field, HBars, Icon, Modal, PageHead, Progress, Seg, Stat, toast } from '../lib/ui';
import { daysBetween, fmtShort, money, num, resizeImage, sum, today, uid } from '../lib/util';
import { OUTING_TYPES, WISH_CATEGORIES } from '../types';
import type { BudgetLines, Outing, Wish, WishStatus } from '../types';

const total = (b: BudgetLines) => b.transport + b.food + b.activities + b.other;
export function savingPace(w: Wish) {
  const left = Math.max(0, w.price - w.saved);
  if (!w.date || left <= 0) return { left, week: 0, month: 0, days: 0 };
  const days = Math.max(1, daysBetween(today(), w.date));
  return { left, days, week: left / Math.max(1, days / 7), month: left / Math.max(1, days / 30.44) };
}

export default function Plans() {
  const s = useStore((x) => x);
  const [tab, setTab] = useState<'wish' | 'goals' | 'outings'>('wish');
  const [status, setStatus] = useState<WishStatus | 'tous'>('tous');
  const [w, setW] = useState<Wish | null>(null);
  const [o, setO] = useState<Outing | null>(null);
  const wishes = s.wishes.filter((x) => status === 'tous' || x.status === status);
  const newWish = (): Wish => ({ id: '', name: '', price: 0, priority: 'moyenne', saved: 0, status: 'à acheter', category: 'Autres' });
  const zero = (): BudgetLines => ({ transport: 0, food: 0, activities: 0, other: 0 });

  return (
    <div className="fade-in">
      <PageHead title="Achats et sorties" sub="Prépare tes achats, mets de côté et planifie tes sorties avec un budget."
        action={<Seg value={tab} onChange={setTab} options={[['wish', 'Liste de souhaits'], ['goals', 'Objectifs d’achat'], ['outings', 'Sorties']]} />} />

      {tab === 'wish' && (
        <>
          <div className="row between" style={{ marginBottom: 12 }}>
            <div className="chips">{(['tous', 'à acheter', 'planifié', 'acheté'] as const).map((x) => <Chip key={x} on={status === x} onClick={() => setStatus(x)}>{x === 'tous' ? 'Tous' : x}</Chip>)}</div>
            <button className="btn" onClick={() => setW(newWish())}><Icon name="plus" size={18} /> Souhait</button>
          </div>
          <div className="grid" style={{ marginBottom: 16 }}>
            <Card><Stat label="À acheter" value={money(sum(s.wishes.filter((x) => x.status !== 'acheté'), (x) => x.price))} /></Card>
            <Card><Stat label="Déjà économisé" value={money(sum(s.wishes.filter((x) => x.status !== 'acheté'), (x) => x.saved))} tone="gold" /></Card>
          </div>
          {wishes.length ? (
            <div className="grid">
              {wishes.map((x) => (
                <Card key={x.id} className="click" onClick={() => setW(x)}>
                  <div className="row" style={{ alignItems: 'flex-start' }}>
                    {x.image ? <img className="thumb" src={x.image} alt="" /> : <div className="thumb"><Icon name="image" /></div>}
                    <div className="grow">
                      <b>{x.name}</b>
                      <div className="muted small">{x.category} · priorité {x.priority}{x.date ? ' · ' + fmtShort(x.date) : ''}</div>
                      <span className={`tag ${x.status === 'acheté' ? 'ok' : x.status === 'planifié' ? 'gold' : ''}`}>{x.status}</span>
                    </div>
                  </div>
                  <div className="row between small" style={{ marginTop: 10 }}><span>{money(x.saved)} / {money(x.price)}</span><b>{x.price ? Math.round((x.saved / x.price) * 100) : 0} %</b></div>
                  <Progress value={x.price ? (x.saved / x.price) * 100 : 0} tone="gold" />
                </Card>
              ))}
            </div>
          ) : <Empty title="Liste vide">Vêtements, téléphone, meubles, équipement sportif, livres…</Empty>}
        </>
      )}

      {tab === 'goals' && (
        <div className="stack">
          <p className="muted">Pour chaque achat avec un prix et une date limite, ADULTUS calcule combien mettre de côté.</p>
          {s.wishes.filter((x) => x.status !== 'acheté' && x.price > 0).length ? s.wishes.filter((x) => x.status !== 'acheté' && x.price > 0).map((x) => {
            const p = savingPace(x);
            return (
              <Card key={x.id} glow={p.left === 0}>
                <div className="row between"><h3 style={{ margin: 0 }}>{x.name}</h3><b className="gold">{money(x.price)}</b></div>
                <div style={{ margin: '10px 0' }}><Progress value={(x.saved / x.price) * 100} tone="gold" /></div>
                {p.left === 0 ? <p className="ok">Objectif atteint : tu peux l’acheter.</p> : x.date ? (
                  <div className="grid">
                    <Stat label="Reste à économiser" value={money(p.left)} hint={`d’ici le ${fmtShort(x.date)} (${p.days} jours)`} />
                    <Stat label="Par semaine" value={money(p.week)} tone="gold" />
                    <Stat label="Par mois" value={money(p.month)} />
                  </div>
                ) : <p className="muted small">Ajoute une date limite pour calculer l’épargne nécessaire.</p>}
                <div className="row" style={{ marginTop: 10 }}>
                  {[10, 20, 50].map((a) => <button key={a} className="btn sm ghost" onClick={() => update((st) => { const y = st.wishes.find((z) => z.id === x.id) as Wish; y.saved = Math.min(y.price, y.saved + a); })}>+ {a} $ économisés</button>)}
                  <button className="btn sm ghost" onClick={() => setW(x)}>Modifier</button>
                </div>
              </Card>
            );
          }) : <Empty title="Aucun objectif d’achat">Ajoute un souhait avec un prix et une date limite.</Empty>}
        </div>
      )}

      {tab === 'outings' && (
        <>
          <div className="row between" style={{ marginBottom: 12 }}><span className="muted">Compare ton budget prévu au coût réel.</span><button className="btn" onClick={() => setO({ id: '', name: '', type: 'Restaurant', place: '', date: today(), people: 1, planned: zero(), actual: zero(), notes: '', done: false })}><Icon name="plus" size={18} /> Sortie</button></div>
          {s.outings.length ? (
            <div className="grid-2">
              {[...s.outings].sort((a, b) => b.date.localeCompare(a.date)).map((x) => {
                const pl = total(x.planned), ac = total(x.actual);
                return (
                  <Card key={x.id} className="click" onClick={() => setO(x)} glow={!x.done && x.date >= today()}>
                    <div className="row between"><b>{x.name}</b><span className="tag">{x.type}</span></div>
                    <div className="muted small">{fmtShort(x.date)} · {x.place || 'lieu à définir'} · {x.people} pers.</div>
                    <div style={{ marginTop: 10 }}>
                      <HBars format={money} rows={[{ label: 'Budget prévu', value: pl, max: Math.max(pl, ac, 1) }, { label: 'Coût réel', value: ac, max: Math.max(pl, ac, 1), tone: ac > pl ? 'bad' : 'gold' }]} />
                    </div>
                    {x.done && <div className={`small ${ac > pl ? 'bad' : 'ok'}`} style={{ marginTop: 8 }}>{ac > pl ? `Dépassement de ${money(ac - pl)}` : `Économie de ${money(pl - ac)}`} · {money(ac / Math.max(1, x.people))} par personne</div>}
                  </Card>
                );
              })}
            </div>
          ) : <Empty title="Aucune sortie planifiée">Restaurant, cinéma, voyage, musée, activité sportive, sortie entre amis…</Empty>}
        </>
      )}
      {w && <WishForm key={w.id || 'new'} initial={w} onClose={() => setW(null)} />}
      {o && <OutingForm key={o.id || 'new'} initial={o} onClose={() => setO(null)} />}
    </div>
  );
}

function WishForm({ initial, onClose }: { initial: Wish; onClose: () => void }) {
  const [w, setW] = useState(initial);
  const save = () => {
    if (!w.name.trim()) { toast('Donne un nom à ton souhait'); return; }
    update((st) => { if (w.id) Object.assign(st.wishes.find((x) => x.id === w.id) as Wish, w); else st.wishes.push({ ...w, id: uid() }); });
    onClose();
  };
  const del = async () => { if (await confirmAction(`Supprimer « ${w.name} » ?`)) { update((st) => { st.wishes = st.wishes.filter((x) => x.id !== w.id); }); onClose(); } };
  return (
    <Modal title={w.id ? 'Modifier le souhait' : 'Nouveau souhait'} open onClose={onClose}
      footer={<>{w.id && <button className="btn ghost" onClick={del}>Supprimer</button>}<button className="btn" onClick={save}>Enregistrer</button></>}>
      <div className="row" style={{ marginBottom: 12 }}>
        {w.image ? <img className="thumb" src={w.image} alt="" /> : <div className="thumb"><Icon name="image" /></div>}
        <label className="btn sm ghost">Image (facultatif)<input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) setW({ ...w, image: await resizeImage(f) }); }} /></label>
        {w.image && <button className="btn sm ghost" onClick={() => setW({ ...w, image: undefined })}>Retirer</button>}
      </div>
      <div className="form">
        <Field label="Nom de l’objet"><input value={w.name} onChange={(e) => setW({ ...w, name: e.target.value })} /></Field>
        <Field label="Catégorie"><select value={w.category} onChange={(e) => setW({ ...w, category: e.target.value as Wish['category'] })}>{WISH_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Prix estimé ($)"><input type="number" inputMode="decimal" value={w.price || ''} onChange={(e) => setW({ ...w, price: num(e.target.value) })} /></Field>
        <Field label="Déjà économisé ($)"><input type="number" inputMode="decimal" value={w.saved || ''} onChange={(e) => setW({ ...w, saved: num(e.target.value) })} /></Field>
        <Field label="Priorité"><select value={w.priority} onChange={(e) => setW({ ...w, priority: e.target.value as Wish['priority'] })}><option>haute</option><option>moyenne</option><option>basse</option></select></Field>
        <Field label="Date souhaitée"><input type="date" value={w.date ?? ''} onChange={(e) => setW({ ...w, date: e.target.value || undefined })} /></Field>
        <Field label="Statut"><select value={w.status} onChange={(e) => setW({ ...w, status: e.target.value as WishStatus })}><option>à acheter</option><option>planifié</option><option>acheté</option></select></Field>
      </div>
    </Modal>
  );
}

function OutingForm({ initial, onClose }: { initial: Outing; onClose: () => void }) {
  const [o, setO] = useState(initial);
  const lines: [keyof BudgetLines, string][] = [['transport', 'Transport'], ['food', 'Nourriture'], ['activities', 'Activités'], ['other', 'Autres']];
  const save = () => {
    if (!o.name.trim()) { toast('Donne un nom à la sortie'); return; }
    update((st) => { if (o.id) Object.assign(st.outings.find((x) => x.id === o.id) as Outing, o); else st.outings.push({ ...o, id: uid() }); });
    onClose();
  };
  const del = async () => { if (await confirmAction(`Supprimer « ${o.name} » ?`)) { update((st) => { st.outings = st.outings.filter((x) => x.id !== o.id); }); onClose(); } };
  return (
    <Modal title={o.id ? 'Modifier la sortie' : 'Nouvelle sortie'} open onClose={onClose} wide
      footer={<>{o.id && <button className="btn ghost" onClick={del}>Supprimer</button>}<button className="btn" onClick={save}>Enregistrer</button></>}>
      <div className="form">
        <Field label="Nom de la sortie"><input value={o.name} onChange={(e) => setO({ ...o, name: e.target.value })} /></Field>
        <Field label="Type"><select value={o.type} onChange={(e) => setO({ ...o, type: e.target.value as Outing['type'] })}>{OUTING_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Lieu"><input value={o.place} onChange={(e) => setO({ ...o, place: e.target.value })} /></Field>
        <Field label="Date"><input type="date" value={o.date} onChange={(e) => setO({ ...o, date: e.target.value })} /></Field>
        <Field label="Participants"><input type="number" min={1} value={o.people} onChange={(e) => setO({ ...o, people: Math.max(1, num(e.target.value)) })} /></Field>
      </div>
      <div className="scroll-x" style={{ marginTop: 14 }}>
        <table>
          <thead><tr><th></th><th>Budget prévu ($)</th><th>Dépensé réellement ($)</th></tr></thead>
          <tbody>
            {lines.map(([k, l]) => (
              <tr key={k}><td>{l}</td>
                <td><input type="number" inputMode="decimal" aria-label={`${l} prévu`} value={o.planned[k] || ''} onChange={(e) => setO({ ...o, planned: { ...o.planned, [k]: num(e.target.value) } })} /></td>
                <td><input type="number" inputMode="decimal" aria-label={`${l} réel`} value={o.actual[k] || ''} onChange={(e) => setO({ ...o, actual: { ...o.actual, [k]: num(e.target.value) } })} /></td></tr>
            ))}
            <tr><td><b>Total</b></td><td><b>{money(total(o.planned))}</b></td><td><b className={total(o.actual) > total(o.planned) ? 'bad' : 'ok'}>{money(total(o.actual))}</b></td></tr>
          </tbody>
        </table>
      </div>
      <Field label="Notes (activités prévues, réservation…)"><textarea value={o.notes} onChange={(e) => setO({ ...o, notes: e.target.value })} /></Field>
      <label className="item" style={{ cursor: 'pointer' }}><input type="checkbox" checked={o.done} onChange={(e) => setO({ ...o, done: e.target.checked })} /><span className="grow">Sortie terminée</span></label>
    </Modal>
  );
}
