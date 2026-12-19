import { useEffect, useState } from 'react';
import { Shell } from './shell/Shell';
import { detectPlatform, isNative } from './native/platform';
import { hydrateStorage, mirrorWrites } from './native/storage';
import { listenNotificationTaps, scheduleReminders } from './native/notifications';
import { exportBackupNative } from './native/files';
import { engineBackup, engineReminders, engineToast, loadEngine, overrideAction } from './native/engine';
import { hideSplash, setupAppState, setupBackButton, setupHaptics, setupStatusBar } from './native/lifecycle';

type Phase = 'loading' | 'ready' | 'error';

/** Recalcule et reprogramme les notifications Android, au plus une fois toutes les 5 s. */
let notifTimer: ReturnType<typeof setTimeout> | undefined;
const refreshNotifications = () => {
  clearTimeout(notifTimer);
  notifTimer = setTimeout(() => void scheduleReminders(engineReminders()), 5000);
};

/** Démarrage unique, même si React monte deux fois le composant (StrictMode). */
let booting: Promise<void> | null = null;
function bootOnce(): Promise<void> {
  if (booting) return booting;
  booting = (async () => {
    const platform = detectPlatform();
    await hydrateStorage();
    mirrorWrites(refreshNotifications);
    await loadEngine(platform);
    if (isNative()) {
      overrideAction('expJSON', async () => {
        const json = engineBackup();
        if (!json) return;
        const ok = await exportBackupNative(json);
        engineToast(ok ? 'Sauvegarde prête à enregistrer ou envoyer' : 'Export impossible pour le moment');
      });
      setupBackButton();
      setupHaptics();
      setupAppState(refreshNotifications);
      listenNotificationTaps();
      refreshNotifications();
    }
    await setupStatusBar(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
  })();
  return booting;
}

export default function App() {
  const [phase, setPhase] = useState<Phase>('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    bootOnce()
      .then(() => {
        if (!cancelled) setPhase('ready');
        return hideSplash();
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : String(e));
        setPhase('error');
        void hideSplash();
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <Shell />
      {phase === 'loading' && (
        <div className="boot" role="status" aria-label="Chargement">
          <div className="boot-logo">A</div>
          <div className="boot-name">
            ADULT<span>US</span>
          </div>
        </div>
      )}
      {phase === 'error' && (
        <div className="boot" role="alert">
          <div className="boot-name">Adultus n’a pas pu démarrer</div>
          <p style={{ maxWidth: 360, textAlign: 'center', color: '#a39d8c' }}>{error}</p>
          <button onClick={() => location.reload()}>Réessayer</button>
        </div>
      )}
    </>
  );
}
