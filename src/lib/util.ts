import type { ISODate } from '../types';

export const uid = (): string => Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 7);
export const pad = (n: number): string => String(n).padStart(2, '0');
export const ymd = (d: Date): ISODate => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = (): ISODate => ymd(new Date());
export const parseDate = (s: ISODate): Date => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
export const addDays = (s: ISODate, n: number): ISODate => {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
};
export const daysBetween = (a: ISODate, b: ISODate): number => Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 864e5);
/** Lundi de la semaine (0 = lundi … 6 = dimanche) */
export const weekday = (s: ISODate): number => (parseDate(s).getDay() + 6) % 7;
export const monday = (s: ISODate): ISODate => addDays(s, -weekday(s));
export const monthKey = (s: ISODate = today()): string => s.slice(0, 7);
export const addMonths = (ym: string, n: number): string => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
export const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
export const DAYS_LONG = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

export const fmtDate = (s: ISODate): string => parseDate(s).toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' });
export const fmtShort = (s: ISODate): string => parseDate(s).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' });
export const fmtMonth = (ym: string): string => parseDate(ym + '-01').toLocaleDateString('fr-CA', { month: 'long', year: 'numeric' });
export const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export const money = (n: number): string =>
  (Math.round((n || 0) * 100) / 100).toLocaleString('fr-CA', { style: 'currency', currency: 'CAD' });
export const num = (v: unknown): number => {
  const n = parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};
export const sum = <T,>(a: T[], f: (x: T) => number): number => a.reduce((s, x) => s + (f(x) || 0), 0);
export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
export const round1 = (n: number): number => Math.round(n * 10) / 10;

/** Choix déterministe : même graine → même résultat (découverte du jour, etc.) */
export const seeded = (seed: string): number => {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return Math.abs(h);
};

/** Réduit une image choisie par l'utilisateur pour la stocker localement (data URL JPEG). */
export function resizeImage(file: File, max = 480): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Image illisible'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Image illisible'));
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
