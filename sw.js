// Service worker de Trouvailles : rend les pages installables et lisibles hors ligne.
// Réseau d'abord pour les fichiers du site ; les données (Supabase) et les autres domaines ne sont jamais mis en cache.
// Les pages demandent leurs fichiers communs avec un numéro (« commun.css?v=15 ») : une page neuve ne reçoit donc
// jamais une vieille feuille de style ou un vieux script, et l'inverse non plus. Changer ce numéro ici ET dans les
// cinq pages à chaque changement de commun.css ou d'acces.js.
const CACHE = "trouvailles-v15";
const BASE = ["./", "index.html", "pile.html", "carte.html", "liste.html", "reglages.html", "acces.js?v=15", "commun.css?v=15", "manifest.json", "icons/icon-192.png", "icons/icon-512.png", "icons/notif-192.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  // Supprime les anciennes versions du cache
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  const url = new URL(req.url);
  // Seulement les lectures du site lui-même ; tout le reste passe tel quel
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  // Une page est toujours revérifiée auprès du serveur : sans cela, le navigateur peut resservir dix minutes
  // une vieille page à côté de fichiers neufs.
  const page = req.mode === "navigate";
  e.respondWith(
    (page ? fetch(req.url, { cache: "no-cache", credentials: "same-origin" }) : fetch(req))
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      })
      // Hors ligne : la copie gardée, même si l'adresse porte un autre numéro ; pour une page inconnue, la liste.
      .catch(() => caches.match(req).then(r => r || caches.match(req, { ignoreSearch: true })).then(r => r || (page ? caches.match("liste.html") : Response.error())))
  );
});
