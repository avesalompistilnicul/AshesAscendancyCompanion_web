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
const CODE = /\.(html|js|css|webmanifest)$|\/$/;
const BASE = new URL('./', location.href).href;
const KEEP = new Set(FILES.map(f => new URL(f, BASE).href)); // the only same-origin files ever cached
const FONT_HOST = /^fonts\.(googleapis|gstatic)\.com$/;

// One cache, named once, never versioned: entries are replaced in place, so it cannot grow with deploys.
// prune() drops anything that is no longer part of the app (renamed images, old font versions).
async function prune(c) {
  const css = await c.match(FONT_CSS);
  const fonts = new Set(css ? [...(await css.text()).matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]) : []);
  for (const req of await c.keys()) {
    const u = req.url;
    if (KEEP.has(u) || u === FONT_CSS || fonts.has(u)) continue;
    await c.delete(req);
  }
}

async function refreshFonts(c) { // cache the stylesheet (CORS, never opaque) and its Latin font files
  const r = await fetch(FONT_CSS, { mode: 'cors', cache: 'no-cache' });
  if (!r.ok) return;
  const text = await r.clone().text();
  const urls = [...text.matchAll(/\/\* (latin(?:-ext)?) \*\/[^}]*?url\((https:[^)]+)\)/g)].map(m => m[2]);
  await Promise.all(urls.map(async u => { if (!(await c.match(u))) { const f = await fetch(u, { mode: 'cors' }); if (f.ok) await c.put(u, f); } }).map(p => p.catch(() => {})));
  await c.put(FONT_CSS, r);
  await prune(c);
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
    try { await refreshFonts(c); } catch (err) { /* offline at install: fonts get cached on a later visit */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await prune(await caches.open(CACHE));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url), same = url.origin === location.origin;
  const nav = req.mode === 'navigate';
  const key = nav ? new URL('index.html', BASE).href : same ? url.origin + url.pathname : req.url; // ignore ?query on our own files
  if (same ? !(nav || KEEP.has(key)) : !FONT_HOST.test(url.hostname)) return; // not ours to cache: plain network
  if (nav || (same && CODE.test(url.pathname))) {
    // network first (so an online phone always gets the latest code), cache when offline
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try {
        const r = await fetch(req, { cache: 'no-cache' });
        if (r.ok) c.put(key, r.clone());
        if (nav) e.waitUntil(refreshFonts(c).catch(() => {})); // online launch: refresh fonts, drop anything stale
        return r;
      } catch (err) {
        return (await c.match(key)) || (await c.match(new URL('index.html', BASE).href)) || Response.error();
      }
    })());
    return;
  }
  if (url.href === FONT_CSS) { // font stylesheet: from cache (refreshed on each online launch, see above)
    e.respondWith((async () => {
      const c = await caches.open(CACHE), hit = await c.match(FONT_CSS);
      if (hit) return hit;
      await refreshFonts(c).catch(() => {}); return (await c.match(FONT_CSS)) || fetch(req);
    })());
    return;
  }
  // images, rulebook pages, font files: cache first, refreshed in place in the background when online
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(key);
    const net = fetch(same ? key : req).then(r => { if (r.ok && (same || r.type === 'cors')) c.put(key, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || Response.error();
  })());
});
