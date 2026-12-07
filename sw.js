/* SMAR7Temu: simpan kulit app supaya boleh dibuka cepat & dipasang. Data sentiasa terus dari Apps Script. */
/* OneSignal: noti push walaupun app ditutup */
try { importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js'); } catch (e) {}
const CACHE = 'smar7temu-v24';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== 'GET') return; // Apps Script tidak dicache
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
});

/* Tekan notifikasi → buka / fokus Papan Unit */
self.addEventListener('notificationclick', e => {
  if (!(e.notification.data && e.notification.data.s7t)) return; // noti OneSignal diurus oleh OneSignal
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './?page=ketua', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if (c.url.indexOf('page=ketua') > -1 && 'focus' in c) return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
