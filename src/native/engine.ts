import type { AdultusPlatform } from './platform';

/** Lit une liaison globale du moteur (const/let de script classique, invisibles sur window). */
function engineGlobal<T>(name: string): T | undefined {
  try {
    return (0, eval)(`typeof ${name} !== 'undefined' ? ${name} : undefined`) as T | undefined;
  } catch {
    return undefined;
  }
}

/** Charge le moteur des modules une fois la coque React affichée (ses éléments doivent exister). */
export function loadEngine(platform: AdultusPlatform): Promise<void> {
  window.ADULTUS_NATIVE = platform;
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = './engine/adultus-engine.js';
    s.async = false;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Le moteur ADULTUS (engine/adultus-engine.js) est introuvable.'));
    document.body.appendChild(s);
  });
}

type ActionMap = Record<string, (...args: unknown[]) => unknown>;

/** Remplace une action du moteur (ex. l'export de sauvegarde) par sa version native. */
export function overrideAction(name: string, fn: (...args: unknown[]) => unknown): boolean {
  const A = engineGlobal<ActionMap>('A');
  if (!A) return false;
  A[name] = fn;
  return true;
}

export const engineBackup = (): string | undefined => engineGlobal<() => string>('backup')?.();
export const engineToast = (m: string): void => engineGlobal<(s: string) => void>('toast')?.(m);
export const engineReminders = () => (typeof window.reminders === 'function' ? window.reminders() : []);

/** Ferme la fenêtre de dialogue ou le menu ouverts. Renvoie true si quelque chose a été fermé. */
export function closeOverlays(): boolean {
  const dlg = document.getElementById('dlg') as HTMLDialogElement | null;
  if (dlg?.open) {
    dlg.close();
    return true;
  }
  const pop = document.querySelector('.pop');
  if (pop) {
    pop.remove();
    return true;
  }
  const res = document.getElementById('sres');
  if (res && !res.hidden) {
    res.hidden = true;
    return true;
  }
  return false;
}
