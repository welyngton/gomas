// Rede primeiro, cópia guardada depois: sempre atualizado com internet e jogável sem ela.
const C = 'gomas-4';
const FILES = ['./', 'css/style.css', 'vendor/three.module.min.js', 'vendor/three.core.min.js', 'fonts/chango.woff2', 'fonts/baloo2-500.woff2', 'fonts/baloo2-700.woff2', 'fonts/baloo2-800.woff2', 'icons/icon-192.png', 'manifest.webmanifest', 'music/mapa-0.mp3', 'music/mapa-1.mp3', 'music/jogo-0.mp3', 'music/jogo-1.mp3', ...['main', 'gfx', 'sweets', 'regionais', 'engine', 'levels', 'tuning', 'states', 'lugares', 'board3d', 'map3d', 'cenario', 'audio', 'store'].map((f) => `js/${f}.js`)];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(C).then((c) => c.addAll(FILES))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('gomas-') && x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const old = () => caches.match(e.request, { ignoreSearch: true });
  if (/\.(mp3|woff2)$/.test(u.pathname) || u.pathname.includes('/vendor/')) { e.respondWith(old().then((r) => r || fetch(e.request).then((n) => { if (n.ok) { const k = n.clone(); caches.open(C).then((c) => c.put(e.request, k)); } return n; }))); return; }
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(C).then((c) => c.put(e.request, k)); } return r; }).catch(old));
});
