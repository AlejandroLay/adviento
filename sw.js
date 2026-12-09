// Offline support: once the calendar has been opened with internet, it also opens without it
// (airplane mode, poor roaming). Everything it caches is the same encrypted content the site serves.
const CACHE = 'adviento-lauri';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./'])).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const put = (key, res) => { if (res && (res.ok || res.type === 'opaque')) caches.open(CACHE).then(c => c.put(key, res)); };

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // the page itself: always try the network first so new versions arrive; fall back to the saved copy
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => { put('./', res.clone()); return res; }).catch(() => caches.match('./')));
    return;
  }
  // encrypted photos, songs and letter: their names change with each publish, so a saved copy is always right
  if (url.origin === location.origin && /\/a\/[0-9a-f]+\.bin$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => { put(req, res.clone()); return res; })));
    return;
  }
  // fonts: saved copy first, refreshed in the background
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.match(req).then(hit => {
      const net = fetch(req).then(res => { put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});
