// D12: hand-written service worker. Only /offline, its static files and the icons are cached.
// Pages behind the session hold health data and are never stored in Cache Storage.
const CACHE = "tensikami-v1";
const OFFLINE = "/offline";
const PRECACHE = [OFFLINE, "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(PRECACHE);
      // The offline page needs its CSS and font too, which this worker has not seen fetched yet.
      const html = await (await cache.match(OFFLINE)).text();
      const assets = new Set(html.match(/\/_next\/static\/[^"'\s)\\]+/g));
      await cache.addAll([...assets]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Network first; offline falls back to the cached /offline page, never to a cached app page.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const offline = await caches.match(OFFLINE);
        return offline ?? Response.error();
      }),
    );
    return;
  }

  // Build output has a content hash in the name, so a cached copy never goes stale.
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE);
          await cache.put(request, response.clone());
        }
        return response;
      })(),
    );
  }
  // Everything else goes to the network untouched and is not cached.
});

// Payload from lib/push.ts: { title, body, url }.
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    // A payload that is not JSON still shows the default notification.
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "Waktunya cek tensi", {
      body: data.body || "",
      icon: "/icons/icon-192.png",
      lang: "id",
      data: { url: data.url || "/catat" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  // Same origin only: a payload can never send the user to another site.
  let target = new URL(
    event.notification.data?.url || "/catat",
    self.location.origin,
  );
  if (target.origin !== self.location.origin)
    target = new URL("/catat", self.location.origin);

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const open = windows.find(
        (client) => new URL(client.url).origin === self.location.origin,
      );
      if (open) {
        await open.focus();
        // navigate() works only on a window this worker controls.
        const moved = await open.navigate(target.href).catch(() => null);
        if (moved) return;
      }
      await self.clients.openWindow(target.href);
    })(),
  );
});
