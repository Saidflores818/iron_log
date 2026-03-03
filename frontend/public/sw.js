// ⚡ IronLog Service Worker
// Estrategia: Cache-first para assets, Network-first para API

const CACHE_NAME    = "ironlog-v1";
const API_ORIGIN    = "http://127.0.0.1:8000";

// Assets que se cachean al instalar
const PRECACHE_URLS = [
  "/",
  "/index.html",
];

// ── Install: pre-cachear el shell de la app ───────────────────────────────
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

// ── Activate: limpiar caches viejos ───────────────────────────────────────
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(k => k !== CACHE_NAME)
          .map(k => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// ── Fetch: estrategia por tipo de request ─────────────────────────────────
self.addEventListener("fetch", event => {
  const { request } = event;
  const url = new URL(request.url);

  // 1. Requests a la API → Network-first (siempre frescos, sin cache)
  if (url.origin === API_ORIGIN) {
    event.respondWith(
      fetch(request).catch(() =>
        new Response(
          JSON.stringify({ detail: "Sin conexión — revisa tu red" }),
          { status: 503, headers: { "Content-Type": "application/json" } }
        )
      )
    );
    return;
  }

  // 2. Assets de la app (JS, CSS, fonts) → Cache-first
  if (request.method === "GET") {
    event.respondWith(
      caches.match(request).then(cached => {
        if (cached) return cached;

        return fetch(request).then(response => {
          // Solo cachear respuestas válidas
          if (!response || response.status !== 200 || response.type === "opaque") {
            return response;
          }
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, clone));
          return response;
        }).catch(() => {
          // Fallback: devolver index.html para rutas SPA
          if (request.headers.get("accept")?.includes("text/html")) {
            return caches.match("/index.html");
          }
        });
      })
    );
    return;
  }
});

// ── Push notifications (preparado para futuro) ────────────────────────────
self.addEventListener("push", event => {
  const data = event.data?.json() ?? {};
  const opts = {
    body:    data.body    ?? "¡Es hora de entrenar! 💪",
    icon:    "/icons/icon-192.png",
    badge:   "/icons/icon-192.png",
    vibrate: [200, 100, 200],
    data:    { url: data.url ?? "/" },
    actions: [{ action:"open", title:"Ver IronLog" }],
  };
  event.waitUntil(
    self.registration.showNotification(data.title ?? "IronLog", opts)
  );
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(clients.openWindow(event.notification.data?.url ?? "/"));
});