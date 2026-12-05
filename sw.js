/* WINDMILL Marketing Team app: opens offline, loads the newest version when the internet is good */
const C = "windmill-v32";
const F = "windmill-fonts-1";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(CORE))); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C && x !== F).map(x => caches.delete(x)))).then(() => self.clients.claim())); });

// Page: try the network, but if it is slow (weak signal) or offline, open the saved copy after 3.5 s
function page(r) {
  const net = fetch(r).then(res => { if (res && res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put("./index.html", cp)); } return res; });
  const slow = new Promise(ok => setTimeout(ok, 3500)).then(() => caches.match("./index.html"));
  return Promise.race([net.catch(() => caches.match("./index.html")), slow.then(m => m || net)])
    .then(res => res || net)
    .catch(() => caches.match("./index.html"));
}

self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  // Google fonts: keep a copy so the app looks the same offline
  if (u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open(F).then(c => c.match(r).then(m => {
      const n = fetch(r).then(res => { if (res && (res.ok || res.type === "opaque")) c.put(r, res.clone()); return res; }).catch(() => m);
      return m || n;
    })));
    return;
  }
  if (u.origin !== location.origin) return; // Firebase and maps: never cached here
  if (r.mode === "navigate" || u.pathname.endsWith(".html") || u.pathname.endsWith("/")) { e.respondWith(page(r)); return; }
  e.respondWith(caches.match(r).then(m => m || fetch(r)));
});
