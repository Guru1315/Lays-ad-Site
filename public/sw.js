const SHELL_CACHE = "crunch-lab-shell-v1";
const STATIC_CACHE = "crunch-lab-static-v1";
const APP_ROOT = new URL("/", self.location.origin).href;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL_CACHE);
    const response = await fetch("/", { cache: "reload" });
    if (!response.ok) throw new Error("Could not cache the Crunch Lab app shell.");
    await shell.put(APP_ROOT, response.clone());

    const html = await response.text();
    const assets = new Set([
      "/manifest.webmanifest",
      "/offline.html",
      "/crunch-lab-app-icon-192.jpg",
      "/crunch-lab-app-icon-512.jpg",
    ]);
    for (const match of html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)) {
      assets.add(match[1]);
    }

    const staticCache = await caches.open(STATIC_CACHE);
    await Promise.all([...assets].map(async (path) => {
      try {
        const asset = await fetch(path);
        if (asset.ok) await staticCache.put(path, asset);
      } catch {
        // A single optional asset should not prevent app installation.
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith("crunch-lab-") && ![SHELL_CACHE, STATIC_CACHE].includes(key))
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok && url.pathname === "/") {
          const shell = await caches.open(SHELL_CACHE);
          await shell.put(APP_ROOT, response.clone());
        }
        return response;
      } catch {
        const cached = await caches.match(request, { ignoreSearch: true });
        return cached || caches.match("/offline.html");
      }
    })());
    return;
  }

  if (url.pathname.startsWith("/_next/static/") ||
      ["/manifest.webmanifest", "/crunch-lab-app-icon-192.jpg", "/crunch-lab-app-icon-512.jpg"].includes(url.pathname)) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(STATIC_CACHE);
          await cache.put(request, response.clone());
          const keys = await cache.keys();
          if (keys.length > 100) await cache.delete(keys[0]);
        }
        return response;
      } catch {
        return new Response("Offline", { status: 503, statusText: "Offline" });
      }
    })());
  }
});
