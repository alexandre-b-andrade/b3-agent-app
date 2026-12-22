// Service Worker — B3 Agent PWA
// Cache somente o app shell (HTML/JS/CSS). Dados são sempre buscados ao vivo.
const CACHE = "b3agent-v17";
const SHELL = ["./", "./index.html"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ));
  self.clients.claim();
});

self.addEventListener("fetch", e => {
  // Requisições de API (GitHub, Anthropic) sempre vão para a rede
  const url = e.request.url;
  if (url.includes("api.github.com") || url.includes("api.anthropic.com") ||
      url.includes("raw.githubusercontent.com")) {
    return; // deixa o browser tratar normalmente
  }
  if (e.request.method !== "GET") return;
  // Rede primeiro: um deploy aparece na próxima abertura. O cache só serve sem conexão.
  e.respondWith(
    fetch(e.request).then(resp => {
      if (resp.ok && url.startsWith(self.location.origin)) {
        const copy = resp.clone();
        e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy)));
      }
      return resp;
    }).catch(() => caches.match(e.request))
  );
});

// Tocar na notificação traz o app para a frente
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list =>
    list.length ? list[0].focus() : self.clients.openWindow("./index.html")
  ));
});
