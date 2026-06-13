/* =========================================================================
   Service worker — mode hors-ligne pour « Échelle du stress »
   Stratégie :
     • Pages HTML        → réseau d'abord, cache en secours (contenu toujours frais)
     • CSS / JS / polices → cache d'abord, puis mise à jour en arrière-plan
   ⚠️  Après une modification du contenu, incrémentez VERSION ci-dessous
       pour forcer la mise à jour chez les visiteurs.
   ========================================================================= */
const VERSION = "v1";
const CACHE = "echelle-stress-" + VERSION;
const CORE = [
  "./",
  "./index.html",
  "./assets/styles.css",
  "./assets/app.js",
  "./favicon.svg",
  "./manifest.webmanifest"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const accept = req.headers.get("accept") || "";
  const isHTML = req.mode === "navigate" || accept.includes("text/html");

  if (isHTML) {
    // Réseau d'abord : on garde toujours la dernière version en ligne.
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put("./index.html", copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match("./index.html")))
    );
    return;
  }

  // Ressources statiques : cache d'abord, rafraîchissement silencieux ensuite.
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && (res.status === 200 || res.type === "opaque")) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
