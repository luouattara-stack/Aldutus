import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { ReactNode, RefObject } from 'react';
import { POSES } from '../data/exercises';

/* ---------- Icônes (traits simples) ---------- */
const PATHS: Record<string, string> = {
  dashboard: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
  salary: 'M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
  expenses: 'M3 6h18v12H3zM3 10h18M7 15h3',
  plans: 'M6 6h15l-1.5 9h-12zM6 6 5 3H2M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM18 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  goals: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01',
  fitness: 'M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12',
  food: 'M4 3v8a3 3 0 0 0 6 0V3M7 3v18M17 3c-2 2-2 6 0 8v10',
  water: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
  discover: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM16 8l-2 6-6 2 2-6z',
  books: 'M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',
  bell: 'M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0',
  plus: 'M12 5v14M5 12h14', close: 'M6 6l12 12M18 6 6 18', check: 'M5 12l5 5L20 7', edit: 'M4 20h4L20 8l-4-4L4 16z',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6', up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6',
  play: 'M7 4l13 8-13 8z', panel: 'M3 4h18v16H3zM15 4v16', menu: 'M4 6h16M4 12h16M4 18h16', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 3',
  calendar: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-3.5-3.5', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  resize: 'M4 9V4h5M20 15v5h-5M4 4l7 7M20 20l-7-7', image: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15 9h.01'
};
export function Icon({ name, size = 20 }: { name: keyof typeof PATHS | string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name] ?? PATHS.dashboard} />
    </svg>
  );
}

/* ---------- Mise en page ---------- */
export function Card({ title, action, children, glow, className = '', onClick }: { title?: ReactNode; action?: ReactNode; children?: ReactNode; glow?: boolean; className?: string; onClick?: () => void }) {
  return (
    <section className={`card ${glow ? 'glow' : ''} ${className}`} onClick={onClick}>
      {(title || action) && (
        <header className="card-h">
          {title && <h3 className="label">{title}</h3>}
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
export function PageHead({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="page-h">
      <div>
        <h1>{title}</h1>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}
export function Stat({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: ReactNode; tone?: 'gold' | 'ok' | 'bad' }) {
  return (
    <div className="stat">
      <div className="label">{label}</div>
      <div className={`stat-v ${tone ?? ''}`}>{value}</div>
      {hint && <div className="muted small">{hint}</div>}
    </div>
  );
}
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <b>{title}</b>
      {children && <div>{children}</div>}
    </div>
  );
}
export function Seg<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="seg" role="tablist">
      {options.map(([v, l]) => (
        <button key={v} role="tab" aria-selected={v === value} className={v === value ? 'on' : ''} onClick={() => onChange(v)}>
          {l}
        </button>
      ))}
    </div>
  );
}
export function Progress({ value, tone }: { value: number; tone?: 'gold' | 'bad' }) {
  return (
    <div className="bar" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <i className={tone ?? ''} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}
export function Ring({ value, size = 120, label, sub }: { value: number; size?: number; label: ReactNode; sub?: ReactNode }) {
  const r = size / 2 - 10, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, value));
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" style={{ stroke: 'var(--track)' }} strokeWidth="10" />
        {v > 0 && <circle className="ring-glow" cx={size / 2} cy={size / 2} r={r} fill="none" style={{ stroke: 'var(--neon)' }} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(c * v) / 100} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />}
      </svg>
      <div className="ring-c">
        <div className="ring-v">{label}</div>
        {sub && <div className="muted small">{sub}</div>}
      </div>
    </div>
  );
}
export function Chip({ on, children, onClick }: { on?: boolean; children: ReactNode; onClick?: () => void }) {
  return (
    <button className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  );
}

/* ---------- Formulaires ---------- */
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small className="muted">{hint}</small>}
    </label>
  );
}
export function NumberInput({ value, onChange, step = 1, min, ...rest }: { value: number; onChange: (n: number) => void; step?: number; min?: number; placeholder?: string; 'aria-label'?: string }) {
  const [txt, setTxt] = useState(String(value ?? ''));
  useEffect(() => setTxt(String(value ?? '')), [value]);
  return (
    <input type="number" inputMode="decimal" step={step} min={min} value={txt} {...rest}
      onChange={(e) => { setTxt(e.target.value); const n = parseFloat(e.target.value.replace(',', '.')); if (Number.isFinite(n)) onChange(n); else if (e.target.value === '') onChange(0); }} />
  );
}

/* ---------- Fenêtre modale ---------- */
export function Modal({ title, open, onClose, children, footer, wide }: { title: string; open: boolean; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const back = () => onClose();
    window.addEventListener('keydown', k);
    window.addEventListener('adultus:back', back);
    document.body.classList.add('modal-open');
    return () => {
      window.removeEventListener('keydown', k);
      window.removeEventListener('adultus:back', back);
      document.body.classList.remove('modal-open');
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="modal-h">
          <h2>{title}</h2>
          <button className="icon-btn" aria-label="Fermer" onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        <div className="modal-b">{children}</div>
        {footer && <footer className="modal-f">{footer}</footer>}
      </div>
    </div>
  );
}

/* ---------- Toasts et confirmations (état global léger) ---------- */
type Toast = { id: number; text: string };
let toasts: Toast[] = [];
const tl = new Set<() => void>();
export function toast(text: string): void {
  const t = { id: Date.now() + Math.random(), text };
  toasts = [...toasts, t];
  tl.forEach((l) => l());
  setTimeout(() => {
    toasts = toasts.filter((x) => x !== t);
    tl.forEach((l) => l());
  }, 2800);
}
export function Toasts() {
  const list = useSyncExternalStore((l) => (tl.add(l), () => tl.delete(l)), () => toasts);
  return (
    <div className="toasts" aria-live="polite">
      {list.map((t) => (
        <div key={t.id}>{t.text}</div>
      ))}
    </div>
  );
}
type Ask = { text: string; ok: string; resolve: (v: boolean) => void } | null;
let ask: Ask = null;
const al = new Set<() => void>();
export function confirmAction(text: string, ok = 'Supprimer'): Promise<boolean> {
  return new Promise((resolve) => {
    ask = { text, ok, resolve };
    al.forEach((l) => l());
  });
}
export function ConfirmHost() {
  const a = useSyncExternalStore((l) => (al.add(l), () => al.delete(l)), () => ask);
  const done = (v: boolean) => {
    a?.resolve(v);
    ask = null;
    al.forEach((l) => l());
  };
  return (
    <Modal title="Confirmer" open={!!a} onClose={() => done(false)}
      footer={<><button className="btn ghost" onClick={() => done(false)}>Annuler</button><button className="btn danger" onClick={() => done(true)}>{a?.ok}</button></>}>
      <p>{a?.text}</p>
    </Modal>
  );
}

/* ---------- Graphiques ---------- */
function useWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T | null>(null);
  const [w, setW] = useState(600);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(200, e.contentRect.width)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}
export interface Series { name?: string; values: number[]; color?: string }
export function Chart({ labels, series, height = 180, bars, format = (n: number) => String(Math.round(n)), ariaLabel }: { labels: string[]; series: Series[]; height?: number; bars?: boolean; format?: (n: number) => string; ariaLabel: string }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const H = height, P = { l: 44, r: 10, t: series.length > 1 ? 22 : 10, b: 24 };
  const all = series.flatMap((s) => s.values).filter(Number.isFinite);
  const colors = ['var(--neon)', 'var(--violet)', 'var(--bad)'];
  if (!all.length) return <div ref={ref} className="chart-empty muted">Pas encore de données</div>;
  let mn = bars ? Math.min(0, ...all) : Math.min(...all), mx = Math.max(...all);
  if (mn === mx) { mx += 1; if (!bars) mn -= 1; }
  const n = labels.length, iw = W - P.l - P.r;
  const X = (i: number) => P.l + (n < 2 ? iw / 2 : (i * iw) / (n - 1));
  const Xb = (i: number) => P.l + (i + 0.5) * (iw / n);
  const Y = (v: number) => H - P.b - ((v - mn) / (mx - mn)) * (H - P.t - P.b);
  const step = Math.ceil(n / Math.max(2, Math.floor(iw / 64)));
  return (
    <div ref={ref} className="chart">
      <svg width={W} height={H} role="img" aria-label={ariaLabel}>
        <defs>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        {[0, 1, 2, 3].map((k) => {
          const v = mn + ((mx - mn) * k) / 3, y = Y(v);
          return <g key={k}><line x1={P.l} x2={W - P.r} y1={y} y2={y} stroke="currentColor" strokeOpacity=".08" /><text x={P.l - 6} y={y + 4} fontSize="11" textAnchor="end" fill="currentColor" opacity=".55">{format(v)}</text></g>;
        })}
        {labels.map((l, i) => (i % step === 0 || i === n - 1) && <text key={i} x={bars ? Xb(i) : X(i)} y={H - 6} fontSize="11" textAnchor="middle" fill="currentColor" opacity=".55">{l}</text>)}
        {series.map((s, si) => {
          const c = s.color ?? colors[si];
          if (bars) {
            const bw = Math.max(4, Math.min(30, iw / n / (series.length + 0.6)));
            return <g key={si}>{s.values.map((v, i) => Number.isFinite(v) && <rect key={i} x={Xb(i) - (bw * series.length) / 2 + si * bw} y={Math.min(Y(v), Y(Math.max(0, mn)))} width={bw - 2} height={Math.abs(Y(Math.max(0, mn)) - Y(v))} rx="3" style={{ fill: c }} filter="url(#glow)"><title>{`${labels[i]} : ${format(v)}`}</title></rect>)}</g>;
          }
          const pts = s.values.map((v, i) => (Number.isFinite(v) ? `${X(i)},${Y(v)}` : null)).filter(Boolean).join(' ');
          return <g key={si}><polyline points={pts} fill="none" style={{ stroke: c }} strokeWidth="2.5" strokeLinejoin="round" filter="url(#glow)" />{s.values.map((v, i) => Number.isFinite(v) && <circle key={i} cx={X(i)} cy={Y(v)} r="3.5" style={{ fill: c }}><title>{`${labels[i]} : ${format(v)}`}</title></circle>)}</g>;
        })}
        {series.length > 1 && series.map((s, si) => <g key={'l' + si}><rect x={P.l + si * 130} y={4} width={10} height={10} rx="2" style={{ fill: s.color ?? colors[si] }} /><text x={P.l + 14 + si * 130} y={13} fontSize="11" fill="currentColor">{s.name}</text></g>)}
      </svg>
    </div>
  );
}
export function HBars({ rows, format }: { rows: { label: string; value: number; max: number; tone?: 'gold' | 'bad' }[]; format: (n: number) => string }) {
  return (
    <div className="hbars">
      {rows.map((r) => (
        <div key={r.label} className="hbar">
          <div className="row between"><span>{r.label}</span><b>{format(r.value)}</b></div>
          <Progress value={r.max ? (r.value / r.max) * 100 : 0} tone={r.tone} />
        </div>
      ))}
    </div>
  );
}

/* ---------- Illustrations ---------- */
export function PoseFigure({ pose, weights, size = 200 }: { pose: string; weights?: boolean; size?: number }) {
  const j = POSES[pose] ?? POSES.stand;
  const L = (a: number, b: number) => <line x1={j[a][0]} y1={j[a][1]} x2={j[b][0]} y2={j[b][1]} />;
  return (
    <svg viewBox="0 -4 120 74" width={size} style={{ maxWidth: '100%' }} role="img" aria-label="Illustration de la position">
      <line x1="4" y1="65" x2="116" y2="65" stroke="currentColor" strokeOpacity=".2" strokeWidth="2" />
      {pose === 'pull' && <line x1="36" y1="5" x2="84" y2="5" stroke="#D6B76C" strokeWidth="3" />}
      {pose === 'row' && <line x1="28" y1="21" x2="70" y2="21" stroke="#D6B76C" strokeWidth="3" />}
      {pose === 'dip' && <rect x="30" y="42" width="22" height="22" fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth="2" />}
      <g stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" fill="none">{L(1, 2)}{L(1, 3)}{L(3, 4)}{L(1, 5)}{L(5, 6)}{L(2, 7)}{L(7, 8)}{L(2, 9)}{L(9, 10)}</g>
      <circle cx={j[0][0]} cy={j[0][1]} r="5.5" style={{ fill: 'var(--accent)' }} stroke="currentColor" strokeWidth="2" />
      {weights && <><rect x={j[4][0] - 4} y={j[4][1] - 2} width="8" height="4" rx="1" fill="#D6B76C" /><rect x={j[6][0] - 4} y={j[6][1] - 2} width="8" height="4" rx="1" fill="#D6B76C" /></>}
    </svg>
  );
}
export function DishIllustration({ color, size = 96 }: { color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="Illustration du plat">
      <circle cx="50" cy="52" r="44" fill="#F2EBDD" opacity=".9" />
      <circle cx="50" cy="52" r="34" fill="#e6dccb" />
      <ellipse cx="40" cy="52" rx="18" ry="14" fill="#fbf8f1" />
      <ellipse cx="60" cy="50" rx="18" ry="15" fill={color} />
      <circle cx="56" cy="45" r="3" fill="#046B50" /><circle cx="64" cy="54" r="2.5" fill="#D6B76C" />
    </svg>
  );
}
