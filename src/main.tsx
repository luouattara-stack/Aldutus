import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { restoreNative } from './native/storage';
import { isNative } from './native/platform';

const root = document.getElementById('root');
if (!root) throw new Error('Élément #root introuvable');

// Les données sont relues depuis le stockage natif AVANT de charger le store,
// qui lit l'état au chargement du module.
void (async () => {
  await Promise.all([restoreNative('adultus3'), restoreNative('adultus3-bg')]);
  const { default: App } = await import('./App');
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
})();

// Version web installable (Chrome, Edge) : fonctionne hors connexion grâce au service worker.
if ('serviceWorker' in navigator && location.protocol === 'https:' && !isNative()) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => undefined); });
}
