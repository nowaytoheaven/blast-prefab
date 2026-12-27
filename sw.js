// Network first for the page so a new version shows at the next opening; cache first for the versioned files it loads.
const CACHE = "blast-prefab-v3";
// Never skipWaiting: Safari stops the old worker at once and cuts the files of the page being loaded (0.9.18 stayed on its opening screen).
// The new worker takes over at the next opening of the app.
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["./", "./manifest.webmanifest", "./prefab-192.png", "./prefab-512.png", "./logo-prefab.png"]))); });
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => caches.open(CACHE)).then((c) => Promise.all(["./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./splash-logo.png"].map((u) => c.delete(u)))) /* former logo */
  .then(() => self.clients.claim())));
// The page names every file of its version, those loaded later too (PDF, Excel, Word): all are kept, then those of older versions leave.
self.addEventListener("message", (e) => { if (e.data?.cache) e.waitUntil(caches.open(CACHE).then(async (c) => {
  const all = await Promise.all(e.data.cache.map(async (u) => !!(await c.match(u)) || c.add(u).then(() => true, () => false)));
  if (e.data.whole && all.every(Boolean)) { const keep = new Set(e.data.cache.map((u) => new URL(u, location.href).href)); for (const q of await c.keys()) if (/\/[^/]+-[\w-]{8}\.(js|css|webp)$/.test(q.url) && !keep.has(q.url)) await c.delete(q); }
})); });
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  // pages beside the app, like the entry page of testers, must never be kept in its place
  if (e.request.mode === "navigate" && !["", "index.html"].includes(new URL(e.request.url).pathname.slice(new URL(self.registration.scope).pathname.length))) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const page = e.request.mode === "navigate", key = page ? "./" : e.request;
    const hit = await c.match(key);
    if (hit && !page) return hit;
    const net = fetch(e.request, page ? { cache: "no-cache" } : undefined).then((r) => { if (r.ok) c.put(key, r.clone()); return r; });
    if (!hit) return net;
    return Promise.race([net.catch(() => hit), new Promise((ok) => setTimeout(() => ok(hit), 4000))]);
  }));
});
