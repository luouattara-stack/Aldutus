import type { Program, SessionItem } from '../types';

/**
 * Programmes préenregistrés. Chaque exercice est décrit par un groupe musculaire
 * (« group:Pectoraux », éventuellement « |haltères » pour imposer un matériel) :
 * au lancement, ADULTUS choisit l'exercice qui correspond au matériel et au niveau
 * de l'utilisateur (voir lib/fitness.ts → resolveItem).
 */
const g = (group: string, sets: number, lo: number, hi: number, rest: number, eq = ''): SessionItem => ({
  exerciseId: `group:${group}${eq ? '|' + eq : ''}`, sets, repsLow: lo, repsHigh: hi, rest
});
const s = (name: string, items: SessionItem[]) => ({ id: 'b-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name, items });
const p = (id: string, name: string, description: string, sessions: ReturnType<typeof s>[]): Program => ({ id, name, description, sessions, custom: false });

export const BUILTIN_PROGRAMS: Program[] = [
  p('full-body', 'Full Body', 'Tout le corps en une séance, 2 à 3 fois par semaine.', [
    s('Full Body', [g('Quadriceps', 3, 8, 12, 90), g('Pectoraux', 3, 8, 12, 90), g('Dos', 3, 8, 12, 90), g('Fessiers', 3, 10, 15, 60), g('Épaules', 2, 10, 12, 60), g('Abdominaux', 3, 30, 45, 45)])
  ]),
  p('haut', 'Haut du corps', 'Pectoraux, dos, épaules et bras.', [
    s('Haut du corps', [g('Pectoraux', 3, 8, 12, 90), g('Dos', 3, 8, 12, 90), g('Épaules', 3, 10, 12, 60), g('Biceps', 2, 10, 12, 60), g('Triceps', 2, 10, 12, 60)])
  ]),
  p('bas', 'Bas du corps', 'Cuisses, fessiers, mollets et gainage.', [
    s('Bas du corps', [g('Quadriceps', 4, 8, 12, 90), g('Ischio-jambiers', 3, 8, 12, 90), g('Fessiers', 3, 10, 15, 60), g('Mollets', 3, 12, 20, 45), g('Abdominaux', 2, 30, 45, 45)])
  ]),
  p('ppl', 'Push / Pull / Legs', 'Trois séances : pousser, tirer, jambes.', [
    s('Push', [g('Pectoraux', 4, 8, 12, 90), g('Épaules', 3, 8, 12, 90), g('Triceps', 3, 10, 12, 60), g('Pectoraux', 2, 12, 15, 60)]),
    s('Pull', [g('Dos', 4, 8, 12, 90), g('Dos', 3, 10, 12, 60), g('Biceps', 3, 10, 12, 60), g('Avant-bras', 2, 30, 45, 45)]),
    s('Legs', [g('Quadriceps', 4, 8, 12, 120), g('Ischio-jambiers', 3, 8, 12, 90), g('Fessiers', 3, 10, 15, 60), g('Mollets', 3, 12, 20, 45)])
  ]),
  p('muscle', 'Prise de muscle', 'Haut / bas du corps, volume modéré à élevé, 8 à 12 répétitions.', [
    s('Haut (muscle)', [g('Pectoraux', 4, 8, 12, 90), g('Dos', 4, 8, 12, 90), g('Épaules', 3, 10, 12, 60), g('Biceps', 3, 10, 12, 60), g('Triceps', 3, 10, 12, 60)]),
    s('Bas (muscle)', [g('Quadriceps', 4, 8, 12, 120), g('Ischio-jambiers', 4, 8, 12, 90), g('Fessiers', 3, 10, 12, 90), g('Mollets', 4, 12, 15, 45)])
  ]),
  p('force', 'Force', 'Peu de répétitions, charges lourdes, repos longs.', [
    s('Force A', [g('Quadriceps', 5, 3, 6, 180), g('Pectoraux', 5, 3, 6, 180), g('Dos', 5, 3, 6, 180)]),
    s('Force B', [g('Ischio-jambiers', 5, 3, 6, 180), g('Épaules', 5, 3, 6, 150), g('Dos', 4, 4, 6, 150)])
  ]),
  p('perte-poids', 'Perte de poids', 'Circuit dynamique : enchaîne avec peu de repos.', [
    s('Circuit', [g('Cardio', 3, 30, 40, 20), g('Quadriceps', 3, 15, 20, 20), g('Pectoraux', 3, 10, 15, 20), g('Cardio', 3, 30, 40, 20), g('Fessiers', 3, 15, 20, 20), g('Abdominaux', 3, 30, 40, 30)])
  ]),
  p('endurance', 'Endurance', 'Cardio et répétitions longues.', [
    s('Endurance', [g('Cardio', 4, 40, 60, 30), g('Mollets', 3, 20, 25, 30), g('Quadriceps', 3, 20, 25, 30), g('Cardio', 4, 40, 60, 30), g('Abdominaux', 3, 40, 60, 30)])
  ]),
  p('abdos', 'Abdominaux', 'Gainage et abdominaux, 15 à 20 minutes.', [
    s('Abdominaux', [g('Abdominaux', 3, 30, 45, 30), g('Abdominaux', 3, 10, 15, 30), g('Abdominaux', 3, 20, 40, 30), g('Cardio', 2, 30, 30, 30)])
  ]),
  p('mobilite', 'Mobilité', 'Souplesse et récupération, idéal les jours de repos.', [
    s('Mobilité', [g('Mobilité', 2, 30, 45, 15), g('Mobilité', 2, 30, 45, 15), g('Étirements', 2, 30, 45, 15), g('Étirements', 2, 30, 45, 15), g('Étirements', 2, 30, 45, 15)])
  ]),
  p('debutant', 'Programme débutant', 'Pour reprendre en douceur : 2 à 3 séances par semaine.', [
    s('Débutant', [g('Quadriceps', 2, 10, 12, 90), g('Pectoraux', 2, 8, 10, 90), g('Dos', 2, 8, 10, 90), g('Abdominaux', 2, 20, 30, 60), g('Étirements', 1, 30, 30, 15)])
  ]),
  p('sans-equipement', 'Programme sans équipement', 'Uniquement le poids du corps, à la maison.', [
    s('Poids du corps A', [g('Quadriceps', 3, 12, 20, 60, 'aucun'), g('Pectoraux', 3, 8, 15, 60, 'aucun'), g('Dos', 3, 8, 12, 60, 'aucun'), g('Fessiers', 3, 12, 20, 60, 'aucun'), g('Abdominaux', 3, 30, 45, 45, 'aucun')]),
    s('Poids du corps B', [g('Cardio', 3, 30, 40, 30, 'aucun'), g('Quadriceps', 3, 10, 12, 60, 'aucun'), g('Triceps', 3, 8, 12, 60, 'aucun'), g('Ischio-jambiers', 3, 10, 12, 60, 'aucun'), g('Abdominaux', 3, 10, 15, 45, 'aucun')])
  ]),
  p('halteres', 'Programme avec haltères', 'Une paire d’haltères suffit.', [
    s('Haltères A', [g('Quadriceps', 4, 8, 12, 90, 'haltères'), g('Pectoraux', 4, 8, 12, 90, 'haltères'), g('Dos', 4, 8, 12, 90, 'haltères'), g('Épaules', 3, 10, 12, 60, 'haltères')]),
    s('Haltères B', [g('Ischio-jambiers', 4, 8, 12, 90, 'haltères'), g('Biceps', 3, 10, 12, 60, 'haltères'), g('Triceps', 3, 10, 12, 60, 'haltères'), g('Épaules', 3, 12, 15, 60, 'haltères')])
  ])
];
