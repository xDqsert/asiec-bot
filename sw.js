// Service Worker для offline
const CACHE = "asiec-v1";
const SHELL = ["./", "./index.html", "./manifest.json"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL).catch(() => {})));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks =>
    Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);

  // Прокси-запросы: network-first, кеш на 30 мин
  if (url.hostname.includes("workers.dev") || url.hostname.includes("asiec")) {
    e.respondWith((async () => {
      try {
        const r = await fetch(e.request);
        const c = await caches.open(CACHE);
        c.put(e.request, r.clone());
        return r;
      } catch (err) {
        const cached = await caches.match(e.request);
        return cached || new Response("", { status: 503 });
      }
    })());
    return;
  }

  // Свой аппшик: cache-first
  if (url.origin === location.origin) {
    e.respondWith((async () => {
      const cached = await caches.match(e.request);
      if (cached) return cached;
      try {
        const r = await fetch(e.request);
        const c = await caches.open(CACHE);
        c.put(e.request, r.clone());
        return r;
      } catch (err) {
        return (await caches.match("./index.html")) || new Response("", { status: 503 });
      }
    })());
  }
});