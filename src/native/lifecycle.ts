import { App } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { closeOverlays } from './engine';
import { isNative, safely } from './platform';
import { flushStorage } from './storage';

/** Barre d'état Android assortie au thème (fond noir profond, icônes claires). */
export async function setupStatusBar(theme: 'dark' | 'light'): Promise<void> {
  if (!isNative()) return;
  await safely('Barre d’état', () => StatusBar.setOverlaysWebView({ overlay: false }));
  await safely('Barre d’état', () => StatusBar.setBackgroundColor({ color: theme === 'dark' ? '#101413' : '#F2EBDD' }));
  await safely('Barre d’état', () => StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light }));
}

export const hideSplash = (): Promise<void | undefined> =>
  isNative() ? safely('Écran de démarrage', () => SplashScreen.hide({ fadeOutDuration: 250 })) : Promise.resolve();

/**
 * Bouton Retour d'Android : ferme d'abord une fenêtre ouverte, puis revient
 * à l'écran précédent, et ne quitte l'application que depuis le tableau de bord.
 */
export function setupBackButton(): void {
  if (!isNative()) return;
  void safely('Bouton retour', () =>
    App.addListener('backButton', () => {
      if (closeOverlays()) return;
      const h = location.hash.replace('#', '');
      if (h && h !== 'dash') history.back();
      else void App.exitApp();
    })
  );
}

/** Enregistre tout quand l'application passe en arrière-plan ; exécute onResume au retour. */
export function setupAppState(onResume: () => void): void {
  if (!isNative()) return;
  void safely('Cycle de vie', () =>
    App.addListener('appStateChange', ({ isActive }: { isActive: boolean }) => {
      if (!isActive) void flushStorage();
      else onResume();
    })
  );
}

/** Petite vibration quand on valide une série ou coche une habitude. */
export function setupHaptics(): void {
  if (!isNative()) return;
  document.addEventListener(
    'click',
    (e) => {
      const el = (e.target as HTMLElement | null)?.closest('[data-a="lvDone"],[data-a="hbTog"],[data-a="chalTog"],[data-ch="habit"]');
      if (el) void safely('Vibration', () => Haptics.impact({ style: ImpactStyle.Light }));
    },
    true
  );
}
