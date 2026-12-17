/* Tienda — service worker.
   · La app (HTML/CSS/JS) se guarda para abrir al instante y sin conexión.
   · Cuando se publica una versión nueva de la tienda, se instala sola y la app se recarga (sin que el cliente haga nada).
   · El catálogo (precios/stock) NO pasa por acá: la app lo pide a la nube y guarda la última copia. */
const VERSION = 'tienda-1.0.32-202612171628';
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'config.js', 'manifest.webmanifest', 'assets/logo-128.png', 'assets/icon-192.png', 'assets/favicon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k.startsWith('tienda-')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
async function redPrimero(req) {
  const c = await caches.open(VERSION);
  try { const r = await fetch(req, { cache: 'no-cache' }); if (r && r.ok) c.put(req, r.clone()); return r; }
  catch (err) { const h = await c.match(req, { ignoreSearch: true }) || await c.match('index.html'); if (h) return h; throw err; }
}
async function cacheYRed(req) {
  const c = await caches.open(VERSION), hit = await c.match(req);
  const red = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => hit);
  return hit || red;
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (url.pathname.endsWith('/config.js') || req.mode === 'navigate') { e.respondWith(redPrimero(req)); return; }
    e.respondWith(redPrimero(req)); return;                 // los archivos de la app siempre se piden primero a internet: así se actualizan solos
  }
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname) || /googleusercontent\.com$/.test(url.hostname) || req.destination === 'image') e.respondWith(cacheYRed(req));
});
