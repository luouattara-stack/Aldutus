import { useState } from 'react';
import { update, useStore } from '../store';
import { Chip, confirmAction, Empty, Field, Icon, Modal, PageHead, toast } from '../lib/ui';
import { fmtShort, resizeImage, uid } from '../lib/util';
import type { Book } from '../types';

const SPINES = ['#123D32', '#3B2A4A', '#5A2E1E', '#1E3A5A', '#4A3B12', '#2E4A3B'];
const spine = (t: string) => SPINES[[...t].reduce((a, c) => a + c.charCodeAt(0), 0) % SPINES.length];

export default function Books() {
  const books = useStore((x) => x.books);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'tous' | Book['status']>('tous');
  const [edit, setEdit] = useState<Book | null>(null);
  const ql = q.toLowerCase();
  const list = books.filter((b) => (status === 'tous' || b.status === status) && [b.title, b.author, b.category, b.ideas, b.quotes].some((x) => x.toLowerCase().includes(ql)));
  return (
    <div className="fade-in stack">
      <PageHead title="Lectures" sub={`${books.filter((b) => b.status === 'lu').length} livres lus · ${books.filter((b) => b.status === 'en cours').length} en cours`}
        action={<button className="btn" onClick={() => setEdit({ id: '', title: '', author: '', category: '', status: 'à lire', summary: '', ideas: '', quotes: '', lessons: '', reflection: '' })}><Icon name="plus" size={18} /> Livre</button>} />
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <input className="grow" type="search" placeholder="Rechercher titre, auteur, idée, citation…" aria-label="Rechercher un livre" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="chips">{(['tous', 'lu', 'en cours', 'à lire'] as const).map((x) => <Chip key={x} on={status === x} onClick={() => setStatus(x)}>{x === 'tous' ? 'Tous' : x}</Chip>)}</div>
      </div>
      {list.length ? (
        <div className="books">
          {list.map((b) => (
            <div key={b.id}>
              <button className="cover" style={{ width: '100%', background: b.cover ? `url(${b.cover}) center/cover` : spine(b.title) }} onClick={() => setEdit(b)} aria-label={`Ouvrir ${b.title}`}>
                {!b.cover && <><span>{b.title}</span><small>{b.author}</small></>}
              </button>
              <div className="small" style={{ marginTop: 6 }}><b>{b.title}</b><div className="muted">{b.category || '—'} · {b.status}</div></div>
            </div>
          ))}
        </div>
      ) : <Empty title="Aucun livre trouvé" />}
      {edit && <BookForm key={edit.id || 'new'} initial={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

function BookForm({ initial, onClose }: { initial: Book; onClose: () => void }) {
  const [b, setB] = useState(initial);
  const save = () => {
    if (!b.title.trim()) { toast('Indique le titre'); return; }
    update((st) => { if (b.id) Object.assign(st.books.find((x) => x.id === b.id) as Book, b); else st.books.unshift({ ...b, id: uid() }); });
    onClose();
  };
  const del = async () => { if (await confirmAction(`Supprimer « ${b.title} » ?`)) { update((st) => { st.books = st.books.filter((x) => x.id !== b.id); }); onClose(); } };
  const area = (k: 'summary' | 'ideas' | 'quotes' | 'lessons' | 'reflection', l: string) => <Field label={l}><textarea value={b[k]} onChange={(e) => setB({ ...b, [k]: e.target.value })} /></Field>;
  return (
    <Modal title={b.id ? b.title : 'Nouveau livre'} open onClose={onClose} wide
      footer={<>{b.id && <button className="btn ghost" onClick={del}>Supprimer</button>}<button className="btn" onClick={save}>Enregistrer</button></>}>
      <div className="row" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div style={{ width: 110 }}>
          <div className="cover" style={{ background: b.cover ? `url(${b.cover}) center/cover` : spine(b.title || 'x') }}>{!b.cover && <span>{b.title}</span>}</div>
          <label className="btn sm ghost" style={{ marginTop: 6, width: '100%' }}>Couverture<input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) setB({ ...b, cover: await resizeImage(f, 400) }); }} /></label>
          {b.cover && <button className="btn sm ghost" style={{ width: '100%' }} onClick={() => setB({ ...b, cover: undefined })}>Retirer</button>}
        </div>
        <div className="form grow">
          <Field label="Titre"><input value={b.title} onChange={(e) => setB({ ...b, title: e.target.value })} /></Field>
          <Field label="Auteur"><input value={b.author} onChange={(e) => setB({ ...b, author: e.target.value })} /></Field>
          <Field label="Catégorie"><input value={b.category} placeholder="Développement personnel, roman…" onChange={(e) => setB({ ...b, category: e.target.value })} /></Field>
          <Field label="Statut"><select value={b.status} onChange={(e) => setB({ ...b, status: e.target.value as Book['status'] })}><option>lu</option><option>en cours</option><option>à lire</option></select></Field>
          <Field label="Date de lecture"><input type="date" value={b.dateRead ?? ''} onChange={(e) => setB({ ...b, dateRead: e.target.value || undefined })} /></Field>
        </div>
      </div>
      {b.dateRead && <p className="muted small">Lu le {fmtShort(b.dateRead)}</p>}
      <div className="stack" style={{ marginTop: 12 }}>
        {area('summary', 'Résumé')}{area('ideas', 'Idées principales')}{area('quotes', 'Citations importantes')}{area('lessons', 'Leçons retenues')}{area('reflection', 'Réflexion personnelle')}
      </div>
    </Modal>
  );
}
