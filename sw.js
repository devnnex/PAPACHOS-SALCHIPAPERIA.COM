const CACHE_VERSION = "papacho-static-v4";
const IMAGE_CACHE = "papacho-images-v4";
const APP_ASSETS = [
  "./",
  "./index.html",
  "./admin.html",
  "./style.css",
  "./admin.css",
  "./app.js",
  "./admin.js",
  "./apps-script.gs",
  "./manifest.json",
  "./productos.tsv",
  "./productos.xsv",
  "./extras.tsv",
  "./extras.xsv",
  "./sound/alert.mp3",
  "./images/logo.png",
  "./images/optimized/bebidas.webp",
  "./images/optimized/bg.webp",
  "./images/optimized/burger-clasica.webp",
  "./images/optimized/burger-mixta.webp",
  "./images/optimized/logo.webp",
  "./images/optimized/morrongo.webp",
  "./images/optimized/perro-clasico.webp",
  "./images/optimized/perro-mixto.webp",
  "./images/optimized/picadas.webp",
  "./images/optimized/salchichoripapacho.webp",
  "./images/optimized/salchicostilluda.webp",
  "./images/optimized/salchicrispy.webp",
  "./images/optimized/salchimixta.webp",
  "./images/optimized/salchipollo.webp",
  "./images/optimized/salchipork.webp"
];

self.addEventListener("install", event => {
  event.waitUntil(
    Promise.all([
      caches.open(CACHE_VERSION).then(cache => cache.addAll(APP_ASSETS.filter(asset => !isImageUrl(asset)))),
      caches.open(IMAGE_CACHE).then(cache => cache.addAll(APP_ASSETS.filter(isImageUrl)))
    ])
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => ![CACHE_VERSION, IMAGE_CACHE].includes(key))
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (isImageRequest(request, url)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, "./index.html"));
    return;
  }

  if (isStaticAppAsset(url)) {
    event.respondWith(staleWhileRevalidate(request));
  }
});

function isImageRequest(request, url) {
  return request.destination === "image" || /\.(png|jpe?g|webp|gif|svg)$/i.test(url.pathname);
}

function isStaticAppAsset(url) {
  return /\.(css|js|json|tsv|xsv|mp3)$/i.test(url.pathname);
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  const cache = await caches.open(IMAGE_CACHE);
  cache.put(request, response.clone());
  return response;
}

async function networkFirst(request, fallbackUrl) {
  try {
    const response = await fetch(request);
    const cache = await caches.open(CACHE_VERSION);
    cache.put(request, response.clone());
    return response;
  } catch {
    return caches.match(request).then(cached => cached || caches.match(fallbackUrl));
  }
}

async function staleWhileRevalidate(request) {
  const cached = await caches.match(request);
  const refresh = fetch(request).then(response => {
    caches.open(CACHE_VERSION).then(cache => cache.put(request, response.clone()));
    return response;
  }).catch(() => cached);
  return cached || refresh;
}

function isImageUrl(value) {
  return /\.(png|jpe?g|webp|gif|svg)$/i.test(String(value || ""));
}
