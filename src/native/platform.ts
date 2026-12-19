import { Capacitor } from '@capacitor/core';

export type AdultusPlatform = 'android' | 'ios' | 'electron' | 'web';

/** Détecte où tourne ADULTUS : application Android, Windows (Electron) ou navigateur. */
export function detectPlatform(): AdultusPlatform {
  if (Capacitor.isNativePlatform()) return Capacitor.getPlatform() === 'ios' ? 'ios' : 'android';
  if (typeof navigator !== 'undefined' && /Electron/i.test(navigator.userAgent)) return 'electron';
  return 'web';
}

export const isNative = (): boolean => Capacitor.isNativePlatform();

/** Exécute une fonction native sans jamais bloquer l'application si le plugin manque. */
export async function safely<T>(label: string, fn: () => Promise<T>): Promise<T | undefined> {
  try {
    return await fn();
  } catch (error) {
    console.warn(`[Adultus] ${label} indisponible :`, error);
    return undefined;
  }
}
