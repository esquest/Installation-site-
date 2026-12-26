// Opens instantly and without a signal. Files come from the phone first and are refreshed behind the scenes.
const CACHE = 'bonsai-3';
const FILES = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest', 'js/app.js', 'js/engine.js', 'js/weather.js', 'js/almanac.js', 'js/guide.js', 'js/steps.js', 'js/today.js', 'js/pictures.js', 'js/store.js', 'js/ics.js', 'js/tree3d.js',
  'vendor/three.module.min.js', 'fonts/zen-400.woff2', 'fonts/zen-700.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/tree.webp'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('bonsai-') && x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // weather always goes to the network
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});
