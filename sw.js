/* Keeps a copy of the app on the phone so it opens without internet.
   Change VERSION whenever any app file changes, so phones pick up the update. */
const VERSION = 'planner-v1';
const FILES = ['./', 'index.html', 'app.js', 'foods.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
const FONT = 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&display=swap';

async function saveFont(cache) {
  const res = await fetch(FONT, { mode: 'cors', credentials: 'omit' });
  if (!res.ok) return;
  const css = await res.clone().text();
  await cache.put(FONT, res);
  const urls = [...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map(m => m[1]);
  await Promise.all([...new Set(urls)].map(async u => {
    const r = await fetch(u, { mode: 'cors', credentials: 'omit' });
    if (r.ok) await cache.put(u, r);
  }));
}

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(VERSION);
  await cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
  await saveFont(cache).catch(() => {}); // the app still works with the system font
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('planner-') && k !== VERSION) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(e.request.mode === 'navigate' ? 'index.html' : e.request.url);
    return hit || fetch(e.request);
  })());
});
