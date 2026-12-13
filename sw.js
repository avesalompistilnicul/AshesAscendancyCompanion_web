/* Offline cache for the Ashes Ascendancy companion.
   App code (HTML, JS, CSS) is network-first, so a phone with signal always gets the latest version;
   images, rulebook pages and fonts are served from the cache and refreshed in the background.
   Everything below is cached on first visit, so the app works at the table with no signal. */
const CACHE = 'ashes-v1';
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=Alegreya+Sans:ital,wght@0,400;0,500;0,700;0,800;1,400&display=swap';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css', 'js/data.js', 'js/app.js',
  'img/art/arren-frostpeak.webp', 'img/art/arren-portrait.webp', 'img/art/cover.webp',
  'img/art/issa-brightmore.webp', 'img/art/issa-portrait.webp', 'img/art/scatha-feathers.webp',
  'img/art/scatha-kalani.webp', 'img/art/scatha-portrait.webp', 'img/art/title-art.webp',
  'img/dice/artifice.webp', 'img/dice/astral.webp', 'img/dice/ceremonial.webp', 'img/dice/charm.webp',
  'img/dice/divine.webp', 'img/dice/dragon-basic.webp', 'img/dice/dragon-class.webp',
  'img/dice/dragon-power.webp', 'img/dice/illusion.webp', 'img/dice/natural.webp', 'img/dice/sympathy.webp',
  'img/dice/time.webp', 'img/icon-180.png', 'img/icon-512.png', 'img/sym/basic.png', 'img/sym/discard.png',
  'img/sym/exhaust.png', 'img/sym/intent-center.png', 'img/sym/intent-left.png', 'img/sym/intent-right.png',
  'img/sym/main.png', 'img/sym/side.png', 'img/sym/two-player.png', 'img/tokens/exhaustion.webp',
  'img/tokens/first-player.webp', 'img/tokens/shield.webp', 'img/tokens/status.webp',
  'img/tokens/threat.webp', 'img/tokens/wound.webp', 'rules/pages/p-01.webp', 'rules/pages/p-02.webp',
  'rules/pages/p-03.webp', 'rules/pages/p-04.webp', 'rules/pages/p-05.webp', 'rules/pages/p-06.webp',
  'rules/pages/p-07.webp', 'rules/pages/p-08.webp', 'rules/pages/p-09.webp', 'rules/pages/p-10.webp',
  'rules/pages/p-11.webp', 'rules/pages/p-12.webp', 'rules/pages/p-13.webp', 'rules/pages/p-14.webp',
  'rules/pages/p-15.webp', 'rules/pages/p-16.webp', 'rules/pages/p-17.webp', 'rules/pages/p-18.webp',
  'rules/pages/p-19.webp', 'rules/pages/p-20.webp', 'rules/pages/p-21.webp', 'rules/pages/p-22.webp',
  'rules/pages/p-23.webp', 'rules/pages/p-24.webp', 'rules/pages/p-25.webp', 'rules/pages/p-26.webp',
  'rules/pages/p-27.webp', 'rules/pages/p-28.webp', 'rules/pages/p-29.webp', 'rules/pages/p-30.webp',
  'rules/pages/p-31.webp', 'rules/pages/p-32.webp'
];
const KNOWN = new Set(FILES.map(f => new URL(f, location.href).href));
const MAX_FONTS = 16;
// One cache, refreshed in place: only files listed above (and a handful of font files) are ever stored,
// each under one key, so the cache cannot grow. A new CACHE name deletes the old cache on activate.
async function keep(c, key, r) {
  if (KNOWN.has(key)) return c.put(key, r);
  if (key === FONT_CSS) return c.put(key, r);
  if (/fonts\.gstatic\.com/.test(key) && (await c.match(key) || (await c.keys()).filter(k => k.url.includes('gstatic')).length < MAX_FONTS)) return c.put(key, r);
}
const CODE = /\.(html|js|css|webmanifest)$|\/$/;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
    try { // fonts: cache the stylesheet and the font files it names
      const r = await fetch(FONT_CSS); await c.put(FONT_CSS, r.clone());
      const urls = [...(await r.text()).matchAll(/\/\* (latin(?:-ext)?) \*\/[^}]*?url\((https:[^)]+)\)/g)].map(m => m[2]); // Latin subsets only
      await Promise.all(urls.map(u => fetch(u).then(f => f.ok && c.put(u, f)).catch(() => {})));
    } catch (err) { /* offline at install: fonts get cached on a later visit */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url), same = url.origin === location.origin;
  if (!same && !/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return;
  const key = same ? url.origin + url.pathname : req.url; // ignore ?query on our own files
  if (req.mode === 'navigate' || (same && CODE.test(url.pathname))) {
    // network first, fall back to the cache when offline
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try {
        const r = await fetch(req, { cache: 'no-cache' });
        if (r.ok) e.waitUntil(keep(c, req.mode === 'navigate' ? new URL('index.html', location.href).href : key, r.clone()));
        return r;
      } catch (err) {
        return (await c.match(req.mode === 'navigate' ? 'index.html' : key)) || (await c.match('index.html')) || Response.error();
      }
    })());
    return;
  }
  // cache first, refresh in the background
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(key);
    const net = fetch(req).then(r => { if (r.ok) keep(c, key, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || Response.error();
  })());
});
