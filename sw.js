const VERSION = "2.90.12";
const CACHE_PREFIX = "autonomy-technologies-site-v";
const CACHE = CACHE_PREFIX + VERSION;
// Visited pages and opened PDFs live outside the versioned cache, so a release does not wipe them.
const SAVED = "autonomy-technologies-pages";
const SHELL = [
  "./",
  "./index.html",
  "./offline.html",
  "./manifest.webmanifest",
  "./assets/search.json",
  "./assets/graph-orb.json",
  "./assets/favicon.svg",
  "./assets/favicon-32.png",
  "./assets/apple-touch-icon.png",
  "./assets/fonts/hanken-grotesk-latin.woff2",
  "./css/guide.css",
  "./css/index.css",
  "./css/lab.css",
  "./css/sheet.css",
  "./css/system.css",
  "./js/concept-map.js",
  "./js/guide.js",
  "./js/hud.js",
  "./js/index.js",
  "./js/lab.js",
  "./js/nav.js",
  "./js/offline.js",
  "./js/orb.js",
  "./js/progress.js",
  "./js/search.js",
  "./js/settings.js",
  "./js/tooltip.js",
  "./js/whatsnew.js",
];

self.addEventListener("install", (event) => {
  // "reload" skips the browser's HTTP cache, so a new version never stores the previous release's files.
  // A failed precache must reject the install and leave the previous worker active.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL.map((url) => new Request(url, { cache: "reload" }))))
    .then(() => self.skipWaiting().catch(() => {})));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE).map((key) =>
      // Leave this cache intact if any saved page could not be moved.
      keepSaved(key).then(() => caches.delete(key)).catch(() => {})
    ))).catch(() => {}).then(() => self.clients.claim()).catch(() => {})
  );
});

function isSaved(url) {
  return url.pathname.endsWith(".html") || url.pathname.endsWith(".pdf");
}

// Moves visited pages and PDFs out of an old versioned cache before it is deleted.
function keepSaved(key) {
  return Promise.all([caches.open(key), caches.open(SAVED)]).then(([old, saved]) => old.keys().then((requests) =>
    Promise.all(requests.filter((request) => isSaved(new URL(request.url))).map((request) =>
      saved.match(request).then((have) => have || old.match(request).then((response) => response && saved.put(request, response)))
    ))
  ));
}

function pagesAvailable() {
  return Promise.all([CACHE, SAVED].map((key) => caches.open(key).then((cache) => cache.keys()))).then((lists) => {
    const scope = new URL(self.registration.scope),
      seen = new Set();
    return lists.flat().map((request) => new URL(request.url)).filter((url) => {
      if (seen.has(url.href)) return false;
      seen.add(url.href);
      return url.origin === scope.origin && url.pathname.startsWith(scope.pathname) && url.pathname.endsWith(".html") && !url.pathname.endsWith("/offline.html");
    });
  });
}

function tellClients() {
  return pagesAvailable().then((pages) => self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
    clients.forEach((client) => client.postMessage({ type: "offline-count", count: pages.length }));
  }));
}

async function fetchPage(request) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const signal = request.signal;
  if (signal?.aborted) return null;
  signal?.addEventListener("abort", abort, { once: true });
  const timeout = setTimeout(abort, 3000);
  try {
    return await fetch(new Request(request, { signal: controller.signal }));
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abort);
  }
}

function offlineResponse() {
  return new Response("", { status: 503, statusText: "Offline" });
}

function pageResponse(request, event) {
  const network = fetchPage(request).catch(() => null);
  event.waitUntil(network.then((response) => {
    if (!response || !response.ok) return;
    const copy = response.clone();
    return caches.open(SAVED).then((cache) => cache.put(request, copy)).then(tellClients);
  }).catch(() => {}));
  return network.then((response) => {
    if (response && response.ok) return response;
    // The current shell takes precedence over copies of the hub and offline page saved by earlier releases.
    const shell = caches.match(request, { cacheName: CACHE }).catch(() => null);
    return shell.then((saved) => saved || caches.match(request).catch(() => null)).then((saved) => {
      if (saved || response) return saved || response;
      const offline = new URL("offline.html", self.registration.scope);
      if (request.mode === "navigate" && new URL(request.url).pathname !== offline.pathname) return Response.redirect(offline.href, 302);
      return offlineResponse();
    });
  });
}

function assetResponse(request, event) {
  const cache = caches.open(isSaved(new URL(request.url)) ? SAVED : CACHE).catch(() => null);
  const saved = cache.then((cache) => cache && cache.match(request)).catch(() => null);
  const network = saved.then(() => fetch(request)).catch(() => null);
  event.waitUntil(network.then(async (response) => {
    if (!response || !response.ok) return;
    const copy = response.clone();
    const target = await cache;
    if (target) await target.put(request, copy);
  }).catch(() => {}));
  return saved.then((response) => response || network).then((response) => response || offlineResponse());
}

self.addEventListener("message", (event) => {
  if (event.data && (event.data.type === "offline-count" || event.data.type === "offline-pages") && event.ports[0]) {
    event.waitUntil(pagesAvailable().then((pages) => event.ports[0].postMessage({
      count: pages.length,
      pages: event.data.type === "offline-pages" ? pages.map((url) => url.href) : undefined,
    })).catch(() => {}));
  }
});

self.addEventListener("fetch", (event) => {
  const request = event.request,
    url = new URL(request.url),
    scope = new URL(self.registration.scope);
  if (request.method !== "GET" || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  if (request.mode === "navigate" || url.pathname.endsWith(".html")) event.respondWith(pageResponse(request, event));
  else event.respondWith(assetResponse(request, event));
});
