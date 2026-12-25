// Network first for the app's own files (updates arrive by themselves), cache as offline fallback.
const CACHE = 'shop-v11';
const SHELL = ['./', 'index.html', 'app.js', 'catalog.js', 'app.css', 'manifest.webmanifest', 'vendor/supabase.js', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const own = url.origin === self.location.origin;
  const font = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!own && !font) return; // data calls go straight to the network
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), own ? 4000 : 8000);
      const res = await fetch(req, { signal: ctl.signal }); clearTimeout(t);
      if (res.ok || res.type === 'opaque') cache.put(own && req.mode === 'navigate' ? './' : req, res.clone());
      return res;
    } catch {
      return (await cache.match(req, { ignoreSearch: req.mode === 'navigate' })) || (req.mode === 'navigate' ? cache.match('./') : Response.error());
    }
  })());
});
// notifications from the family, also when the app is closed
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch {}
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    if (cs.some(c => c.visibilityState === 'visible' && c.focused)) return; // the app is open and shows it itself
    return self.registration.showNotification(d.title || 'הקניות של הבית', { body: d.body || '', icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', tag: d.tag || 'shop', renotify: true, lang: 'he', dir: 'rtl', data: { go: d.go || 'list' } });
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const go = e.notification.data?.go || 'list';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs[0];
    if (c) { c.postMessage({ go }); return c.focus(); }
    return self.clients.openWindow('./?go=' + encodeURIComponent(go));
  }));
});
