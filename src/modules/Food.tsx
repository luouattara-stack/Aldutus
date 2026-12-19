import { useState } from 'react';
import { update, useStore } from '../store';
import { AVOID_OPTIONS, BUDGET_FRIENDLY, MEAL_SLOTS } from '../data/recipes';
import { Card, Chip, confirmAction, DishIllustration, Empty, Field, Icon, Modal, PageHead, Seg, Stat, toast } from '../lib/ui';
import { addDays, DAYS, fmtShort, monday, money, num, round1, seeded, sum, today, uid } from '../lib/util';
import { GROCERY_CATEGORIES } from '../types';
import type { GroceryCategory, GroceryItem, MealSlot, Recipe } from '../types';

const key = (d: string, slot: MealSlot) => `${d}|${slot}`;
const avoided = (r: Recipe, avoid: string[]) => avoid.some((a) => r.tags.includes(a));

export default function Food() {
  const [tab, setTab] = useState<'recipes' | 'plan' | 'grocery' | 'eco'>('recipes');
  return (
    <div className="fade-in">
      <PageHead title="Alimentation" sub="Repas ivoiriens et économiques, planning de la semaine et liste d’épicerie."
        action={<Seg value={tab} onChange={setTab} options={[['recipes', 'Recettes'], ['plan', 'Semaine'], ['grocery', 'Épicerie'], ['eco', 'Mode économie']]} />} />
      {tab === 'recipes' && <Recipes />}
      {tab === 'plan' && <Planner />}
      {tab === 'grocery' && <Grocery />}
      {tab === 'eco' && <Economy onDone={() => setTab('plan')} />}
      <p className="muted small" style={{ marginTop: 16 }}>Les coûts, calories et protéines sont des estimations indicatives (prix moyens à Toronto), pas des mesures exactes.</p>
    </div>
  );
}

function Recipes() {
  const s = useStore((x) => x);
  const [origin, setOrigin] = useState<'tous' | Recipe['origin']>('tous');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Recipe | null>(null);
  const list = s.food.recipes.filter((r) => (origin === 'tous' || r.origin === origin) && r.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="stack">
      <div className="row">
        <input className="grow" type="search" placeholder="Rechercher une recette" aria-label="Rechercher une recette" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="chips">{(['tous', 'Ivoirien', 'Canada économique'] as const).map((o) => <Chip key={o} on={origin === o} onClick={() => setOrigin(o)}>{o === 'tous' ? 'Toutes' : o}</Chip>)}</div>
      </div>
      <div className="grid">
        {list.map((r) => (
          <Card key={r.id} className="click" onClick={() => setOpen(r)}>
            <div className="row" style={{ alignItems: 'flex-start' }}>
              <DishIllustration color={r.color} size={72} />
              <div className="grow"><b>{r.name}</b><div className="muted small">{r.origin} · {r.minutes} min</div>
                <div className="chips" style={{ marginTop: 6 }}><span className="tag gold">≈ {money(r.costPerPortion)} / portion</span>{r.protein && <span className="tag ok">≈ {r.protein} g prot.</span>}</div></div>
            </div>
          </Card>
        ))}
      </div>
      {!list.length && <Empty title="Aucune recette" />}
      {open && <RecipeSheet r={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function RecipeSheet({ r, onClose }: { r: Recipe; onClose: () => void }) {
  const [n, setN] = useState(r.portions);
  const [day, setDay] = useState(today());
  const [slot, setSlot] = useState<MealSlot>(r.slots[0] ?? 'Déjeuner');
  const fmtQty = (q: number, u: string) => { const v = round1(q * n); return u ? `${v} ${u}` : `${v}`; };
  return (
    <Modal title={r.name} open onClose={onClose} wide footer={
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <input type="date" aria-label="Jour" value={day} onChange={(e) => setDay(e.target.value)} style={{ maxWidth: 170 }} />
        <select aria-label="Repas" value={slot} onChange={(e) => setSlot(e.target.value as MealSlot)} style={{ maxWidth: 170 }}>{MEAL_SLOTS.map((m) => <option key={m}>{m}</option>)}</select>
        <button className="btn" onClick={() => { update((st) => { st.food.plan[key(day, slot)] = r.id; }); toast('Ajouté au planning'); onClose(); }}>Ajouter au planning</button>
      </div>}>
      <div className="row" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <DishIllustration color={r.color} size={130} />
        <div className="grid grow">
          <Stat label="Temps" value={`${r.minutes} min`} />
          <Stat label="Coût estimé" value={money(r.costPerPortion * n)} hint={`≈ ${money(r.costPerPortion)} / portion`} tone="gold" />
          {r.kcal && <Stat label="Calories (estim.)" value={`≈ ${r.kcal}`} hint="par portion" />}
          {r.protein && <Stat label="Protéines (estim.)" value={`≈ ${r.protein} g`} hint="par portion" tone="ok" />}
        </div>
      </div>
      <div className="row" style={{ marginTop: 12 }}><span>Portions</span><button className="icon-btn" aria-label="Moins" onClick={() => setN(Math.max(1, n - 1))}>−</button><b>{n}</b><button className="icon-btn" aria-label="Plus" onClick={() => setN(n + 1)}>+</button></div>
      <h4>Ingrédients</h4>
      <div className="list">{r.ingredients.map((x) => <div key={x.name} className="item small"><span className="grow">{x.name}</span><b>{fmtQty(x.qty, x.unit)}</b></div>)}</div>
      <h4>Préparation</h4>
      <ol>{r.steps.map((x, k) => <li key={k} style={{ marginBottom: 6 }}>{x}</li>)}</ol>
      <div className="grid-2"><div><h4>Conservation</h4><p>{r.storage}</p></div><div><h4>Version moins chère</h4><p>{r.cheaper}</p></div></div>
    </Modal>
  );
}

function Planner() {
  const s = useStore((x) => x);
  const [start, setStart] = useState(monday(today()));
  const [pick, setPick] = useState<{ d: string; slot: MealSlot } | null>(null);
  const days = [...Array(7)].map((_, k) => addDays(start, k));
  const rec = (id?: string) => s.food.recipes.find((r) => r.id === id);
  const cost = sum(days, (d) => sum(MEAL_SLOTS, (m) => rec(s.food.plan[key(d, m)])?.costPerPortion ?? 0)) * s.food.prefs.people;
  return (
    <div className="stack">
      <div className="row between">
        <div className="row"><button className="icon-btn" aria-label="Semaine précédente" onClick={() => setStart(addDays(start, -7))}><Icon name="left" size={18} /></button><b>Semaine du {fmtShort(start)}</b><button className="icon-btn" aria-label="Semaine suivante" onClick={() => setStart(addDays(start, 7))}><Icon name="right" size={18} /></button></div>
        <div className="row">
          <span className="tag gold">≈ {money(cost)} pour {s.food.prefs.people} pers.</span>
          <button className="btn sm" onClick={() => { buildGrocery(days); toast('Liste d’épicerie générée'); }}>Générer l’épicerie</button>
          <button className="btn sm ghost" onClick={async () => { if (await confirmAction('Vider le planning de cette semaine ?', 'Vider')) update((st) => { days.forEach((d) => MEAL_SLOTS.forEach((m) => delete st.food.plan[key(d, m)])); }); }}>Vider</button>
        </div>
      </div>
      <div className="scroll-x">
        <table>
          <thead><tr><th></th>{days.map((d, k) => <th key={d} className={d === today() ? 'gold' : ''}>{DAYS[k]} {+d.slice(8)}</th>)}</tr></thead>
          <tbody>{MEAL_SLOTS.map((m) => (
            <tr key={m}><td className="small muted">{m}</td>{days.map((d) => { const r = rec(s.food.plan[key(d, m)]); return (
              <td key={d} style={{ minWidth: 120 }}><button className={`chip ${r ? 'on' : ''}`} style={{ width: '100%', justifyContent: 'flex-start', textAlign: 'left', whiteSpace: 'normal' }} onClick={() => setPick({ d, slot: m })}>{r ? r.name : '+'}</button></td>
            ); })}</tr>
          ))}</tbody>
        </table>
      </div>
      {pick && (
        <Modal title={`${pick.slot} · ${fmtShort(pick.d)}`} open onClose={() => setPick(null)}>
          <div className="list">
            {s.food.plan[key(pick.d, pick.slot)] && <button className="item btn ghost" onClick={() => { update((st) => { delete st.food.plan[key(pick.d, pick.slot)]; }); setPick(null); }}>Retirer le repas</button>}
            {s.food.recipes.filter((r) => r.slots.includes(pick.slot)).map((r) => (
              <button key={r.id} className="item" style={{ textAlign: 'left', background: 'none', border: 0, color: 'inherit', font: 'inherit', cursor: 'pointer' }} onClick={() => { update((st) => { st.food.plan[key(pick.d, pick.slot)] = r.id; }); setPick(null); }}>
                <DishIllustration color={r.color} size={40} /><span className="grow">{r.name}</span><span className="muted small">≈ {money(r.costPerPortion)}</span>
              </button>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}

/** Regroupe les ingrédients du planning en une liste par catégorie (quantités additionnées). */
function buildGrocery(days: string[]) {
  update((st) => {
    const acc = new Map<string, { qty: number; unit: string; category: GroceryCategory }>();
    for (const d of days) for (const m of MEAL_SLOTS) {
      const r = st.food.recipes.find((x) => x.id === st.food.plan[key(d, m)]);
      if (!r) continue;
      for (const i of r.ingredients) {
        const k = `${i.name}|${i.unit}`, cur = acc.get(k) ?? { qty: 0, unit: i.unit, category: i.category };
        cur.qty += i.qty * st.food.prefs.people;
        acc.set(k, cur);
      }
    }
    const manual = st.food.grocery.filter((g) => !g.id.startsWith('auto-'));
    st.food.grocery = [...manual, ...[...acc].map(([k, v]) => ({ id: 'auto-' + uid(), name: k.split('|')[0], qty: v.unit ? `${round1(v.qty)} ${v.unit}` : `${Math.ceil(v.qty)}`, category: v.category, checked: false }))];
  });
}

function Grocery() {
  const s = useStore((x) => x);
  const [name, setName] = useState('');
  const [cat, setCat] = useState<GroceryCategory>('Autres');
  const g = s.food.grocery;
  const set = (id: string, patch: Partial<GroceryItem>) => update((st) => { Object.assign(st.food.grocery.find((x) => x.id === id) as GroceryItem, patch); });
  const total = sum(g, (x) => x.price ?? 0), paid = sum(g.filter((x) => x.checked), (x) => x.price ?? 0);
  return (
    <div className="stack">
      <div className="grid">
        <Card><Stat label="Articles" value={`${g.filter((x) => x.checked).length} / ${g.length}`} hint="cochés" /></Card>
        <Card><Stat label="Total estimé" value={money(total)} hint={`${money(paid)} déjà dans le panier`} tone="gold" /></Card>
        <Card><Stat label="Budget de la semaine" value={money(s.food.prefs.weeklyBudget)} hint={total > s.food.prefs.weeklyBudget ? `Dépassé de ${money(total - s.food.prefs.weeklyBudget)}` : 'Dans le budget'} tone={total > s.food.prefs.weeklyBudget ? 'bad' : 'ok'} /></Card>
      </div>
      <form className="row" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; update((st) => { st.food.grocery.push({ id: uid(), name: name.trim(), qty: '', category: cat, checked: false }); }); setName(''); }}>
        <input className="grow" placeholder="Ajouter un article" aria-label="Article" value={name} onChange={(e) => setName(e.target.value)} />
        <select aria-label="Catégorie" value={cat} onChange={(e) => setCat(e.target.value as GroceryCategory)} style={{ maxWidth: 190 }}>{GROCERY_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <button className="btn" type="submit"><Icon name="plus" size={18} /></button>
      </form>
      {g.length ? GROCERY_CATEGORIES.map((c) => {
        const L = g.filter((x) => x.category === c);
        if (!L.length) return null;
        return (
          <Card key={c} title={c}>
            <div className="list">{L.map((x) => (
              <div key={x.id} className="item">
                <input type="checkbox" aria-label={x.name} checked={x.checked} onChange={(e) => set(x.id, { checked: e.target.checked })} />
                <span className={`grow ${x.checked ? 'done' : ''}`}>{x.name} {x.qty && <span className="muted small">· {x.qty}</span>}</span>
                <input type="number" inputMode="decimal" placeholder="Prix" aria-label={`Prix ${x.name}`} style={{ width: 90 }} value={x.price ?? ''} onChange={(e) => set(x.id, { price: e.target.value ? num(e.target.value) : undefined })} />
                <button className="icon-btn" aria-label="Retirer" onClick={() => update((st) => { st.food.grocery = st.food.grocery.filter((y) => y.id !== x.id); })}><Icon name="trash" size={16} /></button>
              </div>
            ))}</div>
          </Card>
        );
      }) : <Empty title="Liste vide">Planifie ta semaine puis « Générer l’épicerie », ou ajoute des articles à la main.</Empty>}
      {g.some((x) => x.checked) && <button className="btn ghost" onClick={() => update((st) => { st.food.grocery = st.food.grocery.filter((x) => !x.checked); })}>Retirer les articles cochés</button>}
    </div>
  );
}

function Economy({ onDone }: { onDone: () => void }) {
  const s = useStore((x) => x);
  const p = s.food.prefs;
  const setP = (patch: Partial<typeof p>) => update((st) => { Object.assign(st.food.prefs, patch); });
  const candidates = s.food.recipes.filter((r) => !avoided(r, p.avoid) && r.minutes <= p.maxMinutes);
  const score = (r: Recipe) => r.costPerPortion - (p.available.some((a) => r.ingredients.some((i) => i.name.includes(a))) ? 1.5 : 0) - (r.tags.includes('économique') ? 0.5 : 0);
  const generate = () => {
    const start = monday(today());
    const plan: Record<string, string> = {};
    let cost = 0;
    for (const m of MEAL_SLOTS) {
      const pool = candidates.filter((r) => r.slots.includes(m)).sort((a, b) => score(a) - score(b));
      if (!pool.length) continue;
      const top = pool.slice(0, Math.min(pool.length, Math.max(3, Math.ceil(pool.length * 0.6))));
      const offset = seeded(start + m + s.discover.skip) % top.length;
      for (let k = 0; k < 7; k++) {
        const d = addDays(start, k);
        // Rotation dans les recettes les moins chères : pas le même plat deux jours de suite.
        const r = top[(offset + k) % top.length];
        plan[key(d, m)] = r.id;
        cost += r.costPerPortion * p.people;
      }
    }
    if (!Object.keys(plan).length) { toast('Aucune recette ne correspond : assouplis tes critères'); return; }
    update((st) => { Object.assign(st.food.plan, plan); });
    toast(`Semaine générée · ≈ ${money(cost)}${cost > p.weeklyBudget ? ' (au-dessus du budget)' : ''}`);
    onDone();
  };
  return (
    <div className="stack">
      <Card title="Mes critères">
        <div className="form">
          <Field label="Budget par semaine ($)"><input type="number" inputMode="decimal" value={p.weeklyBudget} onChange={(e) => setP({ weeklyBudget: num(e.target.value) })} /></Field>
          <Field label="Nombre de personnes"><input type="number" min={1} value={p.people} onChange={(e) => setP({ people: Math.max(1, num(e.target.value)) })} /></Field>
          <Field label="Temps max par repas (min)"><input type="number" value={p.maxMinutes} onChange={(e) => setP({ maxMinutes: num(e.target.value) })} /></Field>
        </div>
        <h4>Aliments que j’ai déjà</h4>
        <div className="chips">{BUDGET_FRIENDLY.map((a) => <Chip key={a} on={p.available.includes(a)} onClick={() => setP({ available: p.available.includes(a) ? p.available.filter((x) => x !== a) : [...p.available, a] })}>{a}</Chip>)}</div>
        <h4>À éviter</h4>
        <div className="chips">{AVOID_OPTIONS.map((a) => <Chip key={a} on={p.avoid.includes(a)} onClick={() => setP({ avoid: p.avoid.includes(a) ? p.avoid.filter((x) => x !== a) : [...p.avoid, a] })}>{a}</Chip>)}</div>
      </Card>
      <Card glow>
        <p>{candidates.length} recettes correspondent. Le mode économie privilégie haricots, lentilles, œufs, riz, légumes surgelés et ce que tu as déjà, puis varie les repas sur 7 jours.</p>
        <button className="btn" onClick={generate}>Générer ma semaine économique</button>
      </Card>
      <Card title="Les moins chères pour tes critères">
        <div className="list">{[...candidates].sort((a, b) => score(a) - score(b)).slice(0, 8).map((r) => <div key={r.id} className="item small"><DishIllustration color={r.color} size={36} /><span className="grow">{r.name}</span><b className="gold">≈ {money(r.costPerPortion)}</b></div>)}</div>
      </Card>
    </div>
  );
}
