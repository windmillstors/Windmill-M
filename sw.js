/* WINDMILL Marketing Team app: works offline, always loads the newest version when online.
   Several Windmill apps share windmillinvoice.github.io (and so share one cache store),
   so this app only deletes its OWN old caches (PREFIX), plus the old unnamed "windmill-vNN" ones. */
const PREFIX = "windmill-mkt-";
const C = PREFIX + "v24";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];
const isMine = x => (x.startsWith(PREFIX) || /^windmill-v\d+$/.test(x)) && x !== C;
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(CORE))); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(isMine).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url); if (u.origin !== location.origin) return; // Firebase, maps, fonts: never cached here
  if (r.mode === "navigate" || u.pathname.endsWith(".html") || u.pathname.endsWith("/")) {
    e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put("./index.html", cp)); return res; }).catch(() => caches.open(C).then(c => c.match("./index.html"))));
    return;
  }
  e.respondWith(caches.open(C).then(c => c.match(r)).then(m => m || fetch(r)));
});
