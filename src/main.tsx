import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import './boot.css';

const root = document.getElementById('root');
if (!root) throw new Error('Élément #root introuvable');

// StrictMode monte deux fois les effets en développement : le démarrage
// est protégé contre ce double appel (voir bootOnce dans App.tsx).
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>
);
