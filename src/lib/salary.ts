/**
 * Calcul de salaire bidirectionnel : n'importe quelle période → base annuelle commune → toutes les périodes.
 * Mois : 12 par an · deux semaines : semaines/an ÷ 2 (26 par défaut) · semaine : semaines/an (52 par défaut)
 * Jour : jours travaillés par an · heure : heures travaillées par an (heures/jour × jours/an).
 */
import type { SalaryCalcConfig, SalaryPeriod } from '../types';

export const PERIOD_LABELS: Record<SalaryPeriod, string> = {
  heure: 'Par heure', jour: 'Par jour', semaine: 'Par semaine', 'deux-semaines': 'Toutes les deux semaines', mois: 'Par mois', annee: 'Par année'
};
export const PERIOD_ORDER: SalaryPeriod[] = ['heure', 'jour', 'semaine', 'deux-semaines', 'mois', 'annee'];
export const CURRENCIES: [string, string][] = [['CAD', 'Dollar canadien'], ['USD', 'Dollar américain'], ['EUR', 'Euro'], ['XOF', 'Franc CFA (BCEAO)'], ['GBP', 'Livre sterling'], ['CHF', 'Franc suisse']];

/** Nombre de périodes par année. */
export function perYear(c: SalaryCalcConfig): Record<SalaryPeriod, number> {
  const days = Math.max(0, c.daysAuto ? c.daysPerWeek * c.weeksPerYear : c.daysPerYear);
  return { heure: c.hoursPerDay * days, jour: days, semaine: c.weeksPerYear, 'deux-semaines': c.weeksPerYear / 2, mois: 12, annee: 1 };
}

export interface SalaryResult {
  /** Montants de base (sans heures supplémentaires), dans le type saisi (brut ou net). */
  base: Record<SalaryPeriod, number>;
  gross: Record<SalaryPeriod, number>;
  net: Record<SalaryPeriod, number>;
  overtimeYear: number;
  hourly: number;
  valid: boolean;
}

export function computeSalary(c: SalaryCalcConfig): SalaryResult {
  const py = perYear(c);
  const n = py[c.period];
  const valid = n > 0 && Number.isFinite(c.amount);
  const annual = valid ? c.amount * n : 0;
  const hourly = py.heure > 0 ? annual / py.heure : 0;
  const overtimeYear = c.overtime ? c.overtimeHours * c.weeksPerYear * hourly * c.overtimeRate : 0;
  const total = annual + overtimeYear;
  const d = Math.max(0, Math.min(90, c.deduction)) / 100;
  const grossYear = c.kind === 'brut' ? total : total / (1 - d);
  const netYear = c.kind === 'net' ? total : total * (1 - d);
  const split = (y: number) => Object.fromEntries(PERIOD_ORDER.map((p) => [p, py[p] > 0 ? y / py[p] : 0])) as Record<SalaryPeriod, number>;
  return { base: split(annual), gross: split(grossYear), net: split(netYear), overtimeYear, hourly, valid };
}

export function formatMoney(v: number, currency: string): string {
  const digits = currency === 'XOF' ? 0 : 2;
  try {
    return new Intl.NumberFormat('fr-CA', { style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);
  } catch {
    return `${v.toFixed(digits)} ${currency}`;
  }
}
