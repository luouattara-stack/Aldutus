import { useSyncExternalStore } from 'react';
import type { AppState, Appearance, Book, DashboardLayout, SalaryCalcConfig, Settings } from './types';
import { DEFAULT_APPEARANCE } from './lib/theme';
import { getBgImage } from './lib/background';
import { RECIPES } from './data/recipes';
import { BUILTIN_PROGRAMS } from './data/programs';
import { today, uid } from './lib/util';
import { persist, readSaved } from './native/storage';

export const STORAGE_KEY = 'adultus3';

const MY_BOOKS: [string, string, string][] = [
  ['La psychologie de l’argent', 'Morgan Housel', 'Finances'],
  ['Comment se faire des amis', 'Dale Carnegie', 'Relations'],
  ['Plus malin que le diable', 'Napoleon Hill', 'Développement personnel'],
  ['Can’t Hurt Me', 'David Goggins', 'Discipline'],
  ['Si tu veux réussir ta vie, commence par faire ton lit', 'William H. McRaven', 'Discipline'],
  ['L’art d’aimer', 'Erich Fromm', 'Philosophie'],
  ['Découvrir un sens à sa vie', 'Viktor E. Frankl', 'Psychologie'],
  ['L’ego est l’ennemi', 'Ryan Holiday', 'Maîtrise de soi']
];

/** Disposition asymétrique de l'accueil : grande carte, cartes côte à côte, carte verticale… */
export function defaultDashboard(): DashboardLayout {
  return {
    v: 2,
    order: ['today', 'water', 'nextActivity', 'progress', 'nextReminder', 'discovery', 'nextWorkout', 'weekGoals', 'calendar', 'expenses', 'balance', 'salary'],
    hidden: ['calendar', 'expenses', 'balance', 'salary'],
    size: { today: 'f', water: 't', nextActivity: 's', progress: 's', nextReminder: 'w', discovery: 'f', nextWorkout: 's', weekGoals: 's', calendar: 'w', expenses: 's', balance: 's', salary: 's' }
  };
}
export function defaultSalaryCalc(): SalaryCalcConfig {
  return { amount: 20, period: 'heure', kind: 'brut', currency: 'CAD', hoursPerDay: 8, daysPerWeek: 5, weeksPerYear: 52, daysPerYear: 260, daysAuto: true, deduction: 25, overtime: false, overtimeHours: 0, overtimeRate: 1.5 };
}

export function defaultState(): AppState {
  const t = today();
  const books: Book[] = MY_BOOKS.map(([title, author, category]) => ({
    id: uid(), title, author, category, status: 'lu', summary: '', ideas: '', quotes: '', lessons: '', reflection: ''
  }));
  const rem = (title: string, time: string, description = '') => ({
    id: uid(), title, description, time, date: t, repeat: 'quotidienne' as const, days: [0, 1, 2, 3, 4, 5, 6], enabled: false, notify: true
  });
  const goal = (title: string, description: string) => ({
    id: uid(), title, description, start: t, frequency: 'quotidien' as const, priority: 'moyenne' as const, status: 'en cours' as const, checks: {}
  });
  return {
    version: 3,
    settings: { name: '', appearance: structuredClone(DEFAULT_APPEARANCE), units: 'metric', rightPanel: true, notifications: true, onboarded: false },
    dashboard: defaultDashboard(),
    jobs: [{ id: uid(), name: 'Emploi principal', rate: 20, hoursPerWeek: 40, daysPerWeek: 5, overtimeHours: 0, overtimeMultiplier: 1.5, frequency: 'aux deux semaines' }],
    tax: { federal: 15, provincial: 5.05, pension: 5.95, insurance: 1.64, other: 0 },
    incomes: [],
    expenses: [],
    wishes: [],
    outings: [],
    goals: [goal('Lire 20 minutes', 'Un chapitre ou une fiche de lecture'), goal('Faire du sport', 'Séance, marche ou mobilité'), goal('Boire suffisamment d’eau', 'Atteindre mon objectif du jour')],
    reminders: [
      rem('Commencer la journée', '07:00'), rem('Boire de l’eau', '08:00'), rem('Pause', '12:30'),
      rem('Entraînement', '18:00'), rem('Lecture', '20:30'), rem('Réflexion personnelle', '21:30')
    ],
    fitness: { mode: 'sans', custom: ['aucun'], level: 0, programs: BUILTIN_PROGRAMS, weekPlan: {}, logs: [], body: [], runs: [] },
    food: { recipes: RECIPES, plan: {}, grocery: [], prefs: { weeklyBudget: 60, people: 1, available: [], maxMinutes: 60, avoid: [] } },
    water: { goal: 2000, log: {}, remindEvery: 0, remindFrom: '09:00', remindTo: '20:00' },
    discover: { history: [], skip: 0 },
    books,
    salaryCalc: { current: defaultSalaryCalc(), saved: [] }
  };
}

/** Fusionne une sauvegarde avec l'état par défaut (nouvelles clés ajoutées sans perte). */
function hydrate(raw: unknown): AppState {
  const base = defaultState();
  if (!raw || typeof raw !== 'object') return base;
  const s = raw as Partial<AppState>;
  const merged: AppState = { ...base, ...s, version: 3 } as AppState;
  const old = (s.settings ?? {}) as Partial<Settings> & { theme?: string };
  const ap = old.appearance ?? ({} as Partial<Appearance>);
  merged.settings = { ...base.settings, ...old, appearance: { ...base.settings.appearance, ...ap, bg: { ...base.settings.appearance.bg, ...(ap.bg ?? {}) } } };
  // Ancienne version : thème clair conservé.
  if (!old.appearance && old.theme === 'light') merged.settings.appearance.mode = 'light';
  delete (merged.settings as Partial<Settings> & { theme?: string; accent?: string }).theme;
  delete (merged.settings as Partial<Settings> & { theme?: string; accent?: string }).accent;
  // Nouvelle disposition de l'accueil (v2) : remplace l'ancienne grille.
  merged.dashboard = s.dashboard && (s.dashboard as Partial<DashboardLayout>).v === 2 ? { ...base.dashboard, ...s.dashboard } : base.dashboard;
  for (const id of base.dashboard.order) if (!merged.dashboard.order.includes(id)) merged.dashboard.order.push(id);
  merged.salaryCalc = { current: { ...base.salaryCalc.current, ...(s.salaryCalc?.current ?? {}) }, saved: s.salaryCalc?.saved ?? [] };
  merged.tax = { ...base.tax, ...(s.tax ?? {}) };
  merged.fitness = { ...base.fitness, ...(s.fitness ?? {}) };
  const custom = merged.fitness.programs.filter((p) => p.custom);
  merged.fitness.programs = [...BUILTIN_PROGRAMS, ...custom];
  merged.food = { ...base.food, ...(s.food ?? {}), prefs: { ...base.food.prefs, ...(s.food?.prefs ?? {}) } };
  const customRecipes = (s.food?.recipes ?? []).filter((r) => r.custom);
  merged.food.recipes = [...RECIPES, ...customRecipes];
  merged.water = { ...base.water, ...(s.water ?? {}) };
  merged.discover = { ...base.discover, ...(s.discover ?? {}) };
  return merged;
}

let state: AppState = hydrate(readSaved(STORAGE_KEY));
const listeners = new Set<() => void>();

export function getState(): AppState {
  return state;
}

/** Modifie l'état : la fonction reçoit une copie modifiable. Sauvegarde automatique. */
export function update(fn: (draft: AppState) => void): void {
  const draft = structuredClone(state);
  fn(draft);
  state = draft;
  persist(STORAGE_KEY, JSON.stringify(state));
  listeners.forEach((l) => l());
}

export function replaceState(next: unknown): void {
  state = hydrate(next);
  persist(STORAGE_KEY, JSON.stringify(state));
  listeners.forEach((l) => l());
}

export function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useStore<T>(select: (s: AppState) => T): T {
  return useSyncExternalStore(subscribe, () => select(state));
}

export function backupJson(): string {
  return JSON.stringify({ app: 'Adultus', version: 3, exportedAt: new Date().toISOString(), data: state, background: getBgImage() }, null, 1);
}

export function parseBackup(text: string): unknown {
  const j = JSON.parse(text) as { data?: unknown; app?: string };
  const data = j && typeof j === 'object' && 'data' in j ? j.data : j;
  if (!data || typeof data !== 'object' || !('settings' in (data as object))) throw new Error('Ce fichier n’est pas une sauvegarde Adultus.');
  return data;
}
