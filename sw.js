// Network first for the page so a new version shows at the next opening; cache first for the versioned files it loads.
const CACHE = "blast-prefab-v3";
// Never skipWaiting: Safari stops the old worker at once and cuts the files of the page being loaded (0.9.18 stayed on its opening screen).
// The new worker takes over at the next opening of the app.
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["./", "./manifest.webmanifest", "./prefab-192.png", "./prefab-512.png", "./logo-prefab.png"]))); });
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => caches.open(CACHE)).then((c) => Promise.all(["./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./splash-logo.png"].map((u) => c.delete(u)))) /* former logo */
  .then(() => self.clients.claim())));
self.addEventListener("message", (e) => { if (e.data?.cache) e.waitUntil(caches.open(CACHE).then((c) => Promise.all(e.data.cache.map(async (u) => { if (!(await c.match(u))) await c.add(u).catch(() => {}); })))); });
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
