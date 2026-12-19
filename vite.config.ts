import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' : indispensable pour Capacitor (Android) et Electron (Windows), qui chargent les fichiers en local.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist', target: 'es2020', sourcemap: false, emptyOutDir: true },
  server: { port: 5173 }
});
