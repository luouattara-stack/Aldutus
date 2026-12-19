// Génère dist/sw.js : met en cache tous les fichiers de l'application pour qu'elle fonctionne hors connexion.
import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const files = [];
const walk = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(relative(dist, p).split('\\').join('/')); });
walk(dist);
const list = ['./', ...files.filter((f) => f !== 'sw.js').map((f) => './' + f)];
const version = createHash('sha1').update(list.join('|')).digest('hex').slice(0, 10);
writeFileSync(join(dist, 'sw.js'), `// Adultus — mise en cache hors connexion (généré automatiquement)
const CACHE = 'adultus-${version}';
const FILES = ${JSON.stringify(list)};
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request).catch(() => caches.match('./'))));
});
`);
console.log(`sw.js : ${list.length} fichiers, version ${version}`);
