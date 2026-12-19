/** Modèle de données d'ADULTUS. Tout est stocké localement sur l'appareil. */

export type Id = string;
export type ISODate = string; // AAAA-MM-JJ

export type Route =
  | 'dashboard' | 'finance' | 'expenses' | 'plans' | 'goals' | 'fitness'
  | 'food' | 'water' | 'discover' | 'books' | 'settings';

export type PaletteId = 'emeraude' | 'bleu-diamant' | 'bleu-nuit' | 'rouge-rubis' | 'rouge-sang' | 'or-royal' | 'argent' | 'rose-lotus' | 'rose-fraise' | 'orange-flamme' | 'custom';
export type DisplayMode = 'light' | 'dark' | 'follow';
export interface Background {
  mode: 'full' | 'discreet' | 'blur' | 'dim';
  x: number; y: number; zoom: number; brightness: number; veil: number; veilTint: 'dark' | 'theme'; blur: boolean;
}
export interface Appearance { palette: PaletteId; custom: string; mode: DisplayMode; glow: number; cardOpacity: number; bg: Background }

export interface Settings {
  name: string;
  appearance: Appearance;
  units: 'metric' | 'imperial';
  rightPanel: boolean;
  notifications: boolean;
  onboarded: boolean;
}

/* ---------- Salaire ---------- */
export type PayFrequency = 'hebdomadaire' | 'aux deux semaines' | 'deux fois par mois' | 'mensuelle';
export interface Job {
  id: Id; name: string; rate: number; hoursPerWeek: number; daysPerWeek: number;
  overtimeHours: number; overtimeMultiplier: number; frequency: PayFrequency;
}
export interface TaxSettings { federal: number; provincial: number; pension: number; insurance: number; other: number }
export type IncomeType = 'Salaire' | 'Prime' | 'Pourboires' | 'Remboursement' | 'Autre';
export interface Income { id: Id; date: ISODate; employer: string; amount: number; type: IncomeType; note: string }

/* ---------- Dépenses ---------- */
export const EXPENSE_CATEGORIES = ['Logement', 'Transport', 'Alimentation', 'Téléphone', 'Loisirs', 'Santé', 'Autres'] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export interface Expense {
  id: Id; name: string; amount: number; category: ExpenseCategory; date: ISODate;
  recurring: boolean; frequency: 'mensuelle' | 'hebdomadaire' | 'annuelle';
}

/* ---------- Achats et sorties ---------- */
export type WishStatus = 'à acheter' | 'planifié' | 'acheté';
export const WISH_CATEGORIES = ['Vêtements', 'Téléphone', 'Meubles', 'Équipement sportif', 'Livres', 'Accessoires', 'Autres'] as const;
export interface Wish {
  id: Id; name: string; image?: string; price: number; priority: 'haute' | 'moyenne' | 'basse';
  date?: ISODate; saved: number; status: WishStatus; category: (typeof WISH_CATEGORIES)[number];
}
export const OUTING_TYPES = ['Restaurant', 'Cinéma', 'Voyage', 'Musée', 'Activité sportive', 'Sortie entre amis', 'Autre'] as const;
export interface BudgetLines { transport: number; food: number; activities: number; other: number }
export interface Outing {
  id: Id; name: string; type: (typeof OUTING_TYPES)[number]; place: string; date: ISODate; people: number;
  planned: BudgetLines; actual: BudgetLines; notes: string; done: boolean;
}

/* ---------- Objectifs et rappels ---------- */
export type GoalFrequency = 'quotidien' | 'hebdomadaire' | 'mensuel' | 'long terme';
export interface Goal {
  id: Id; title: string; description: string; start: ISODate; end?: ISODate; frequency: GoalFrequency;
  priority: 'haute' | 'moyenne' | 'basse'; status: 'en cours' | 'atteint' | 'en pause';
  /** Objectif chiffré facultatif (ex. économiser 500 $) */
  target?: number; current?: number; unit?: string;
  /** Jours cochés pour les objectifs répétés */
  checks: Record<ISODate, boolean>;
}
export type RepeatMode = 'aucune' | 'quotidienne' | 'hebdomadaire' | 'personnalisée';
export interface Reminder {
  id: Id; title: string; description: string; time: string; date: ISODate; repeat: RepeatMode;
  /** 0 = lundi … 6 = dimanche, pour hebdomadaire / personnalisée */
  days: number[]; enabled: boolean; notify: boolean; snoozedUntil?: string;
}

/* ---------- Fitness ---------- */
export type Equipment = 'aucun' | 'haltères' | 'élastiques' | 'barre de traction' | 'banc' | 'kettlebell' | 'salle';
export type EquipmentMode = 'sans' | 'haltères' | 'élastiques' | 'traction' | 'banc' | 'kettlebell' | 'salle' | 'perso';
export type Level = 0 | 1 | 2 | 3;
export interface Exercise {
  id: string; name: string; group: string; muscles: string; equipment: Equipment[]; level: Level;
  unit: 'reps' | 'sec'; sets: number; repsLow: number; repsHigh: number; rest: number;
  start: string; technique: string; breathing: string; mistakes: string; easier: string; harder: string; pose: string;
}
export interface SessionItem { exerciseId: string; sets: number; repsLow: number; repsHigh: number; rest: number }
export interface SessionTemplate { id: Id; name: string; items: SessionItem[] }
export interface Program { id: Id; name: string; description: string; sessions: SessionTemplate[]; custom: boolean }
export interface SetLog { kg: number; reps: number; sec: number }
export interface ExerciseLog { exerciseId: string; sets: SetLog[]; goodTechnique: boolean; pain: 0 | 1 | 2 | 3 }
export interface WorkoutLog { id: Id; date: ISODate; name: string; minutes: number; effort: number; fatigue: number; items: ExerciseLog[] }
export interface BodyEntry { id: Id; date: ISODate; weight?: number; waist?: number; chest?: number; arm?: number; thigh?: number; hips?: number }
export interface RunEntry { id: Id; date: ISODate; km: number; minutes: number; kind: 'Course' | 'Marche' | 'Vélo' | 'Natation' }
export interface ActiveWorkout {
  name: string; startedAt: number; index: number; restUntil: number;
  items: (SessionItem & { log: ExerciseLog })[];
}

/* ---------- Alimentation ---------- */
export const GROCERY_CATEGORIES = ['Fruits et légumes', 'Protéines', 'Féculents', 'Produits laitiers', 'Épicerie sèche', 'Autres'] as const;
export type GroceryCategory = (typeof GROCERY_CATEGORIES)[number];
export type MealSlot = 'Petit-déjeuner' | 'Déjeuner' | 'Dîner' | 'Collation';
export interface Ingredient { name: string; qty: number; unit: string; category: GroceryCategory }
export interface Recipe {
  id: string; name: string; origin: 'Ivoirien' | 'Canada économique'; slots: MealSlot[]; minutes: number; portions: number;
  costPerPortion: number; kcal?: number; protein?: number; ingredients: Ingredient[]; steps: string[];
  storage: string; cheaper: string; tags: string[]; color: string; custom?: boolean;
}
export interface GroceryItem { id: Id; name: string; qty: string; category: GroceryCategory; checked: boolean; price?: number }
export interface FoodPrefs { weeklyBudget: number; people: number; available: string[]; maxMinutes: number; avoid: string[] }

/* ---------- Découvertes ---------- */
export interface Discovery {
  id: string; title: string; description: string; category: string; duration: string; cost: string;
  gear: string; difficulty: 'facile' | 'moyen' | 'difficile'; source?: string;
}
export interface DiscoveryEntry { id: string; date: ISODate; status: 'à essayer' | 'essayé' | 'passé' }

/* ---------- Lectures ---------- */
export interface Book {
  id: Id; title: string; author: string; cover?: string; category: string; dateRead?: ISODate;
  status: 'lu' | 'en cours' | 'à lire'; summary: string; ideas: string; quotes: string; lessons: string; reflection: string;
}

/* ---------- Tableau de bord ---------- */
export type CardId = 'progress' | 'salary' | 'expenses' | 'balance' | 'weekGoals' | 'nextReminder' | 'nextWorkout' | 'water' | 'nextActivity' | 'calendar' | 'today' | 'discovery';
/** Taille des cartes : s = petite, w = large, t = verticale, f = toute la largeur. */
export type CardSize = 's' | 'w' | 't' | 'f';
export interface DashboardLayout { v: 2; order: CardId[]; hidden: CardId[]; size: Partial<Record<CardId, CardSize>> }

/* ---------- Finance : calcul de salaire ---------- */
export type SalaryPeriod = 'heure' | 'jour' | 'semaine' | 'deux-semaines' | 'mois' | 'annee';
export interface SalaryCalcConfig {
  amount: number; period: SalaryPeriod; kind: 'brut' | 'net'; currency: string;
  hoursPerDay: number; daysPerWeek: number; weeksPerYear: number; daysPerYear: number; daysAuto: boolean;
  deduction: number; overtime: boolean; overtimeHours: number; overtimeRate: number;
}
export interface SavedSalaryCalc { id: Id; name: string; config: SalaryCalcConfig }

export interface AppState {
  version: 3;
  settings: Settings;
  dashboard: DashboardLayout;
  jobs: Job[];
  tax: TaxSettings;
  incomes: Income[];
  expenses: Expense[];
  wishes: Wish[];
  outings: Outing[];
  goals: Goal[];
  reminders: Reminder[];
  fitness: {
    mode: EquipmentMode; custom: Equipment[]; level: Level;
    programs: Program[]; activeProgram?: Id; weekPlan: Record<number, Id | 'repos' | ''>;
    logs: WorkoutLog[]; body: BodyEntry[]; runs: RunEntry[]; active?: ActiveWorkout;
  };
  food: { recipes: Recipe[]; plan: Record<string, string>; grocery: GroceryItem[]; prefs: FoodPrefs };
  water: { goal: number; log: Record<ISODate, number>; remindEvery: number; remindFrom: string; remindTo: string };
  discover: { history: DiscoveryEntry[]; skip: number };
  books: Book[];
  salaryCalc: { current: SalaryCalcConfig; saved: SavedSalaryCalc[] };
}
