import { App } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { isNative, safely } from './platform';
import { flushNative } from './storage';

/** Barre d'état Android assortie au thème. */
export async function setupStatusBar(theme: 'dark' | 'light'): Promise<void> {
  if (!isNative()) return;
  await safely('Barre d’état', () => StatusBar.setOverlaysWebView({ overlay: false }));
  await safely('Barre d’état', () => StatusBar.setBackgroundColor({ color: theme === 'dark' ? '#101413' : '#F2EBDD' }));
  await safely('Barre d’état', () => StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light }));
}

export const hideSplash = (): Promise<void | undefined> =>
  isNative() ? safely('Écran de démarrage', () => SplashScreen.hide({ fadeOutDuration: 250 })) : Promise.resolve();

/**
 * Bouton Retour d'Android : ferme d'abord une fenêtre ouverte (événement
 * « adultus:back » écouté par les fenêtres), puis revient à l'écran précédent,
 * et ne quitte l'application que depuis le tableau de bord.
 */
export function setupBackButton(closeExtra: () => boolean): void {
  if (!isNative()) return;
  void safely('Bouton retour', () =>
    App.addListener('backButton', () => {
      if (document.body.classList.contains('modal-open')) { window.dispatchEvent(new Event('adultus:back')); return; }
      if (closeExtra()) return;
      const h = location.hash.replace('#', '');
      if (h && h !== 'dashboard') location.hash = 'dashboard';
      else void App.exitApp();
    })
  );
}

/** Enregistre tout quand l'application passe en arrière-plan. */
export function setupAppState(onResume: () => void): void {
  if (!isNative()) return;
  void safely('Cycle de vie', () =>
    App.addListener('appStateChange', ({ isActive }: { isActive: boolean }) => {
      if (!isActive) void flushNative();
      else onResume();
    })
  );
}
