/**
 * Types du pont entre l'application React/Capacitor et le moteur des modules ADULTUS
 * (public/engine/adultus-engine.js, chargé comme script classique).
 */

/** Un rappel calculé par le moteur (échéances, factures, anniversaires, tâches…). */
export interface AdultusReminder {
  /** Date AAAA-MM-JJ */
  date: string;
  /** Texte affiché */
  t: string;
  /** Module à ouvrir (identifiant de route, ex. « admin ») */
  r: string;
}

/** Fonctions globales exposées par le moteur une fois chargé. */
export interface AdultusEngineGlobals {
  reminders?: () => AdultusReminder[];
  badges?: () => void;
  toast?: (message: string) => void;
  backup?: () => string;
  go?: () => void;
}

declare global {
  interface Window extends AdultusEngineGlobals {
    ADULTUS_STANDALONE?: boolean;
    ADULTUS_NATIVE?: 'android' | 'ios' | 'electron' | 'web';
    /** Exécuté par le moteur après sa sauvegarde locale. */
    __adultusSaved?: () => void;
  }
}

export {};
