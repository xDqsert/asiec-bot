// Service Worker: сначала сеть, кеш только как запасной вариант (чтобы обновления доходили сразу)
const CACHE = "asiec-v2";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const mine = url.origin === location.origin;
  const proxy = url.hostname.endsWith("workers.dev");
  if (!mine && !proxy) return;

  e.respondWith((async () => {
    try {
      const r = await fetch(req, mine ? { cache: "no-cache" } : undefined);
      if (r.ok) { const c = await caches.open(CACHE); c.put(req, r.clone()); }
      return r;
    } catch (err) {
      const cached = await caches.match(req);
      return cached || new Response("", { status: 503 });
    }
  })());
});
