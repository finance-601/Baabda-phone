// Keeps the phone app available with no connection. It tries for a fresh copy of the app (to get updates)
// and falls back to the copy kept on the phone. The app itself never sends anything anywhere.
const CACHE = 'bf-phone-v5';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
const url = p => new URL(p, self.registration.scope).href;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(url))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url); u.hash = ''; u.search = '';
  if (!ASSETS.map(url).includes(u.href)) return;
  const key = u.href === url('./') ? url('./index.html') : u.href;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 3000);
      const res = await fetch(key, { signal: ctl.signal, cache: 'no-store' }); clearTimeout(t);
      if (res.ok) { cache.put(key, res.clone()); return res; }
      throw new Error('bad response');
    } catch {
      return (await cache.match(key)) || new Response('Offline, and the app is not yet saved on this phone.', { status: 503, headers: { 'Content-Type': 'text/plain' } });
    }
  })());
});
