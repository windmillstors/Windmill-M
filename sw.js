/* WINDMILL Marketing Team app: opens instantly from the phone, updates quietly in the background */
const C = "windmill-v48";
const F = "windmill-fonts-1";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", e => {
  self.skipWaiting();
  // fresh copies, not the browser's short-term cache
  e.waitUntil(caches.open(C).then(c => Promise.all(CORE.map(u => fetch(new Request(u, { cache: "reload" })).then(r => { if (r.ok) return c.put(u, r); }).catch(() => {})))));
});
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C && x !== F).map(x => caches.delete(x)))).then(() => self.clients.claim())); });

// Page: open the saved copy at once (no waiting for the network); refresh the saved copy in the background
function page(e) {
  const net = fetch(e.request.url, { cache: "no-store", credentials: "same-origin" }).then(res => { if (res && res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put("./index.html", cp)); } return res; });
  return caches.match("./index.html").then(m => {
    if (m) { e.waitUntil(net.catch(() => {})); return m; }
    return net.catch(() => caches.match("./index.html"));
  });
}

self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open(F).then(c => c.match(r).then(m => {
      const n = fetch(r).then(res => { if (res && (res.ok || res.type === "opaque")) c.put(r, res.clone()); return res; }).catch(() => m);
      return m || n;
    })));
    return;
  }
  if (u.origin !== location.origin) return; // Firebase and maps: never cached here
  if (r.mode === "navigate" || u.pathname.endsWith(".html") || u.pathname.endsWith("/")) { e.respondWith(page(e)); return; }
  e.respondWith(caches.match(r).then(m => m || fetch(r)));
});
