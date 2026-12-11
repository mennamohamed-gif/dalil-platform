/* Service worker: بيخلي دليل يتثبّت كتطبيق ويفتح حتى لو النت فصل أو السيرفر كان نايم */
const CACHE = 'dalil-shell-v4';
const HOLDING = '/offline.html';
const NETWORK_TIMEOUT_MS = 6000;

/* ملفات التطبيق الأساسية اللي بنحفظها أول ما الـ service worker يتثبّت */
const SHELL = [
  HOLDING,
  '/manifest.webmanifest',
  '/css/style.css',
  '/js/icons.js',
  '/js/common.js',
  '/js/effects.js',
  '/js/home.js',
  '/js/store.js',
  '/js/track.js',
  '/js/merchant.js',
  '/js/admin.js',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
];

const ASSET_EXT = /\.(css|js|png|jpe?g|webp|svg|ico|webmanifest|woff2?)$/i;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function timeout(ms) {
  return new Promise((resolve) => setTimeout(() => resolve(null), ms));
}

/* الصفحات: الشبكة الأول، ولو السيرفر نايم أو النت فصل بنعرض صفحة الانتظار */
async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const res = await Promise.race([fetch(request), timeout(NETWORK_TIMEOUT_MS)]);
    if (res && res.ok) return res;
    // A 503 (instance waking) or a timeout: show the holding page instead.
    if (res && res.status === 503) {
      const holding = await cache.match(HOLDING);
      if (holding) return holding;
      return res;
    }
    if (res) return res;
  } catch (e) {}
  const holding = await cache.match(HOLDING);
  if (holding) return holding;
  return new Response('', { status: 504, statusText: 'offline' });
}

/* الملفات الثابتة (تصميم، سكربتات، أيقونات): الشبكة الأول عشان التحديثات توصل فوراً،
   والكاش بديل وقت انقطاع النت. بيانات الـ API مش بتتخزن ولا بتتعرض من الكاش. */
async function networkFirstAsset(request) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(request);
    if (res && res.ok) {
      cache.put(request, res.clone()).catch(() => {});
      return res;
    }
    const hit = await cache.match(request);
    return hit || res;
  } catch (e) {
    const hit = await cache.match(request);
    if (hit) return hit;
    return new Response('', { status: 504, statusText: 'offline' });
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // بيانات مباشرة من السيرفر: ممنوع تتخزن، عشان التحديث التلقائي يفضل شغال
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/img/')) return;

  const isNavigation = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
  if (isNavigation && url.pathname !== HOLDING) {
    event.respondWith(networkFirst(req));
    return;
  }
  if (ASSET_EXT.test(url.pathname)) {
    event.respondWith(networkFirstAsset(req));
  }
});


/* ===== إشعارات الويب ===== */
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; }
  catch (e) { data = { title: 'دليل', body: event.data ? event.data.text() : '' }; }
  const title = data.title || 'دليل';
  const body = data.body || '';
  const url = data.url || '/';
  const options = {
    body,
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    dir: 'rtl',
    lang: 'ar',
    tag: data.tag || undefined,
    renotify: !!data.renotify,
    vibrate: [90, 40, 90],
    data: { url },
  };
  event.waitUntil((async () => {
    await self.registration.showNotification(title, options);
    const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    cs.forEach((c) => { try { c.postMessage({ type: 'dalil-push', title, body, url }); } catch (e) {} });
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (c.url.indexOf(self.location.origin) === 0) {
        try { await c.focus(); c.postMessage({ type: 'dalil-navigate', url }); return; } catch (e) {}
      }
    }
    await self.clients.openWindow(url);
  })());
});
