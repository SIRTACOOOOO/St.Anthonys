/* Service worker. Bump VERSION whenever this file changes.
   - App shell + saved data are pre-cached so the site opens offline.
   - Same-origin pages/scripts: network-first, falling back to the cached copy.
   - data/*.json & data/**: stale-while-revalidate (instant, refreshed in the background), cached as they are used.
   - Public-domain Bible/catechism sources (helloao, thedouayrheims, Gutenberg): cached for 30 days once read, so chapters you've opened work offline.
   - Everything else third-party (CORS helpers, shops, articles) and calendar .ics feeds are never cached. */
const VERSION = 'v31', SHELL_CACHE = 'sa-shell-' + VERSION, DATA_CACHE = 'sa-data-' + VERSION, TEXT_CACHE = 'sa-text-' + VERSION;
const SHELL = ['./', 'index.html', 'config.json', 'parishes.json', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon.svg', 'icons/anthony-green.svg', 'favicon-64.png', 'apple-touch-icon.png', 'articles/index.json', 'data/manifest.json', 'data/feeds.json', 'data/shops.json', 'data/readings.json'];
const PD_HOSTS = /^(bible\.helloao\.org|thedouayrheims\.com|www\.gutenberg\.org|cpbjr\.github\.io)$/;
const MAX_TEXT = 400;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(SHELL_CACHE).then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => ![SHELL_CACHE, DATA_CACHE, TEXT_CACHE].includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('message', (e) => { if (e.data === 'skipWaiting') self.skipWaiting(); });
async function trim(name, max) { const c = await caches.open(name), ks = await c.keys(); for (let i = 0; i < ks.length - max; i++) await c.delete(ks[i]); }
function swr(r, cacheName) {
  return caches.open(cacheName).then((c) => c.match(r).then((m) => {
    const net = fetch(r).then((res) => { if (res.ok) c.put(r, res.clone()); return res; });
    return m ? (net.catch(() => {}), m) : net.catch(() => new Response('{}', { status: 504, headers: { 'content-type': 'application/json' } }));
  }));
}
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET') return; const u = new URL(r.url);
  if (u.origin === location.origin) {
    if (/\.ics$/.test(u.pathname)) return;
    if (/config\.json$/.test(u.pathname)) { e.respondWith(fetch(r).catch(() => caches.match(r))); return; }
    if (/\/data\//.test(u.pathname)) { e.respondWith(swr(r, DATA_CACHE)); return; }
    e.respondWith(fetch(r).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(SHELL_CACHE).then((c) => c.put(r, copy)); } return res; }).catch(() => caches.match(r).then((m) => m || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
    return;
  }
  if (PD_HOSTS.test(u.hostname)) {
    e.respondWith(caches.open(TEXT_CACHE).then((c) => c.match(r).then((m) => m || fetch(r).then((res) => { if (res.ok && res.type !== 'opaque') { c.put(r, res.clone()); trim(TEXT_CACHE, MAX_TEXT); } return res; }))));
  }
});
