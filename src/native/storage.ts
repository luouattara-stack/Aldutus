import { Preferences } from '@capacitor/preferences';
import { isNative, safely } from './platform';

/** Clé sous laquelle le moteur enregistre toutes les données ADULTUS. */
export const DATA_KEY = 'adultus2';

let pending: ReturnType<typeof setTimeout> | undefined;
let lastWritten = '';

/**
 * Sur Android, le stockage du WebView peut être vidé par le système.
 * Les données sont donc recopiées dans le stockage natif de l'application
 * (SharedPreferences via @capacitor/preferences) et restaurées au démarrage.
 */
export async function hydrateStorage(): Promise<'native' | 'local'> {
  if (!isNative()) return 'local';
  const res = await safely('Préférences', () => Preferences.get({ key: DATA_KEY }));
  const nativeValue = res?.value ?? null;
  const localValue = localStorage.getItem(DATA_KEY);
  if (nativeValue && nativeValue !== localValue) localStorage.setItem(DATA_KEY, nativeValue);
  else if (!nativeValue && localValue) await persistNow(localValue);
  lastWritten = localStorage.getItem(DATA_KEY) ?? '';
  return 'native';
}

async function persistNow(value: string): Promise<void> {
  if (value === lastWritten) return;
  lastWritten = value;
  await safely('Sauvegarde native', () => Preferences.set({ key: DATA_KEY, value }));
}

/** Intercepte les écritures du moteur pour les recopier (avec un léger délai) dans le stockage natif. */
export function mirrorWrites(onSaved?: () => void): void {
  if (!isNative()) return;
  const original = Storage.prototype.setItem;
  Storage.prototype.setItem = function (this: Storage, key: string, value: string) {
    original.call(this, key, value);
    if (this === localStorage && key === DATA_KEY) {
      clearTimeout(pending);
      pending = setTimeout(() => {
        void persistNow(value);
        onSaved?.();
      }, 800);
    }
  };
}

/** Force l'écriture immédiate (appelée quand l'application passe en arrière-plan). */
export async function flushStorage(): Promise<void> {
  clearTimeout(pending);
  const value = localStorage.getItem(DATA_KEY);
  if (value) await persistNow(value);
}
