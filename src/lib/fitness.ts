import { EXERCISES } from '../data/exercises';
import type { AppState, Equipment, EquipmentMode, Exercise, ExerciseLog, Level, SessionItem, WorkoutLog } from '../types';
import { addDays, today } from './util';

export const MODE_LABELS: Record<EquipmentMode, string> = {
  sans: 'Sans équipement', haltères: 'Haltères', élastiques: 'Élastiques', traction: 'Barre de traction',
  banc: 'Banc et haltères', kettlebell: 'Kettlebell', salle: 'Salle de sport', perso: 'Équipement personnalisé'
};
export const ALL_EQUIPMENT: Equipment[] = ['aucun', 'haltères', 'élastiques', 'barre de traction', 'banc', 'kettlebell', 'salle'];
export const LEVELS = ['Débutant', 'Intermédiaire', 'Amateur', 'Avancé'];

export function equipmentFor(mode: EquipmentMode, custom: Equipment[]): Set<Equipment> {
  const m: Record<EquipmentMode, Equipment[]> = {
    sans: ['aucun'], haltères: ['aucun', 'haltères'], élastiques: ['aucun', 'élastiques'], traction: ['aucun', 'barre de traction'],
    banc: ['aucun', 'haltères', 'banc'], kettlebell: ['aucun', 'kettlebell'], salle: ALL_EQUIPMENT, perso: ['aucun', ...custom]
  };
  return new Set(m[mode]);
}
export const isAvailable = (e: Exercise, eq: Set<Equipment>): boolean => e.equipment.every((x) => eq.has(x));
export const exerciseById = (id: string): Exercise | undefined => EXERCISES.find((e) => e.id === id);

/** Choisit un exercice concret pour un emplacement « group:… » selon le matériel et le niveau. */
export function resolveItem(item: SessionItem, eq: Set<Equipment>, level: Level, used: Set<string>): SessionItem {
  if (!item.exerciseId.startsWith('group:')) return item;
  const [group, forced] = item.exerciseId.slice(6).split('|');
  const fits = (e: Exercise) =>
    e.group === group && isAvailable(e, eq) && e.level <= level + 1 &&
    (!forced || (forced === 'aucun' ? e.equipment.every((x) => x === 'aucun') : e.equipment.includes(forced as Equipment)));
  const pool = EXERCISES.filter(fits).sort((a, b) => Math.abs(a.level - level) - Math.abs(b.level - level));
  const pick = pool.find((e) => !used.has(e.id)) ?? pool[0] ?? EXERCISES.find((e) => e.group === group && e.equipment.every((x) => x === 'aucun'));
  if (!pick) return item;
  used.add(pick.id);
  const timed = pick.unit === 'sec';
  return { ...item, exerciseId: pick.id, repsLow: timed ? Math.max(item.repsLow, pick.repsLow) : item.repsLow, repsHigh: timed ? Math.max(item.repsHigh, pick.repsHigh) : item.repsHigh };
}

export const history = (logs: WorkoutLog[], exerciseId: string) =>
  logs.filter((l) => l.items.some((i) => i.exerciseId === exerciseId))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((l) => ({ date: l.date, fatigue: l.fatigue, log: l.items.find((i) => i.exerciseId === exerciseId) as ExerciseLog }));

export interface Advice { kind: 'up' | 'hold' | 'down' | 'stop'; text: string }

/**
 * Progression par règles, sans IA :
 * - douleur signalée → pas d'augmentation, version plus facile ;
 * - technique dégradée ou fatigue importante → maintenir ;
 * - toutes les séries au haut de la fourchette → progression modérée ;
 * - deux séances sous le bas de la fourchette → alléger.
 */
export function advice(s: AppState, ex: Exercise, item?: SessionItem): Advice {
  const H = history(s.fitness.logs, ex.id);
  const last = H.at(-1);
  const lo = item?.repsLow ?? ex.repsLow, hi = item?.repsHigh ?? ex.repsHigh;
  const unit = s.settings.units === 'imperial' ? 'lb' : 'kg';
  if (!last) return { kind: 'hold', text: `Première fois : choisis une charge ou une variante que tu peux faire proprement sur ${lo} à ${hi} ${ex.unit === 'sec' ? 'secondes' : 'répétitions'}.` };
  const L = last.log;
  if (L.pain >= 2) return { kind: 'stop', text: `Douleur signalée la dernière fois : pas d’augmentation. Allège de 10 à 20 % ou passe à la version plus facile (${ex.easier}). Si la douleur persiste, consulte un professionnel de santé.` };
  if (!L.goodTechnique) return { kind: 'hold', text: 'Technique à consolider : garde la même charge et les mêmes répétitions.' };
  if (last.fatigue >= 4) return { kind: 'hold', text: 'Fatigue importante la dernière fois : maintiens, n’augmente pas aujourd’hui.' };
  const vals = L.sets.map((x) => (ex.unit === 'sec' ? x.sec : x.reps));
  if (!vals.length) return { kind: 'hold', text: 'Aucune série enregistrée la dernière fois.' };
  const kg = Math.max(0, ...L.sets.map((x) => x.kg));
  if (vals.every((v) => v >= hi)) {
    if (kg > 0) {
      const inc = (/squat|soulev|presse|fente|hip|swing|bulgare|leg/i.test(ex.name) ? 5 : 2.5) * (unit === 'lb' ? 2 : 1);
      return { kind: 'up', text: `Objectif atteint sur toutes les séries : passe à ${kg + inc} ${unit} et vise ${lo} répétitions.` };
    }
    if (ex.unit === 'sec') return { kind: 'up', text: `Objectif atteint : ajoute 5 à 10 secondes par série, ou essaie : ${ex.harder}.` };
    return { kind: 'up', text: `Objectif atteint : ajoute 2 répétitions par série, ou passe à : ${ex.harder}.` };
  }
  const prev = H.at(-2);
  const prevVals = prev ? prev.log.sets.map((x) => (ex.unit === 'sec' ? x.sec : x.reps)) : [];
  if (Math.min(...vals) < lo && prevVals.length && Math.min(...prevVals) < lo)
    return { kind: 'down', text: kg ? `Deux séances sous ${lo} : redescends à ${Math.round(kg * 0.9 * 2) / 2} ${unit}.` : `Deux séances sous ${lo} : passe à la version plus facile (${ex.easier}).` };
  return { kind: 'hold', text: `Garde ${kg ? kg + ' ' + unit : 'la même version'} et ajoute ${ex.unit === 'sec' ? 'quelques secondes' : 'une répétition'} par série jusqu’à ${hi}.` };
}

export const volume = (l: WorkoutLog): number => l.items.reduce((s, i) => s + i.sets.reduce((a, x) => a + x.kg * x.reps, 0), 0);

export function records(logs: WorkoutLog[]) {
  const best: Record<string, { id: string; kg: number; reps: number; sec: number; e1: number; date: string }> = {};
  for (const l of logs)
    for (const it of l.items)
      for (const x of it.sets) {
        const e1 = x.kg ? x.kg * (1 + x.reps / 30) : x.reps || x.sec;
        const b = best[it.exerciseId];
        if (!b || e1 > b.e1) best[it.exerciseId] = { id: it.exerciseId, kg: x.kg, reps: x.reps, sec: x.sec, e1, date: l.date };
      }
  return Object.values(best).sort((a, b) => b.date.localeCompare(a.date));
}

/** Règle de repos : après 3 jours d'entraînement consécutifs, proposer une journée de repos. */
export function needsRest(logs: WorkoutLog[]): boolean {
  const days = new Set(logs.map((l) => l.date));
  return [1, 2, 3].every((k) => days.has(addDays(today(), -k)));
}
