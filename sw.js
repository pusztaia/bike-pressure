// Service Worker for Bicycle Tire Pressure Calculator
// Enables 100% offline functionality on mobile and desktop.
//
// Strategy: network-first. Online, every load gets the current files and
// refreshes the cache; offline (or on a very slow connection) the cached
// copy is served. The cache therefore never needs a manual version bump.

const CACHE_NAME = 'bike-pressure-v8';

// How long to wait for the network before falling back to the cache.
const NETWORK_TIMEOUT_MS = 3000;

const STATIC_ASSETS = [
    './',
    './index.html',
    './css/style.css',
    './js/model.js',
    './js/tires.js',
    './js/chart.js',
    './js/app.js',
    './manifest.json',
    './icons/apple-touch-icon.png',
    './icons/favicon-32.png',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-192.png',
    './icons/icon-maskable-512.png',
    './icons/icon.svg'
];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            // 'reload' skips the browser's HTTP cache, which could hand back stale files.
            .then(cache => cache.addAll(STATIC_ASSETS.map(url => new Request(url, { cache: 'reload' }))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

async function cachedResponse(request) {
    const cache = await caches.open(CACHE_NAME);
    // ignoreSearch: `icon.png?v=3` and `index.html?store=…` find the stored file (only plain URLs are stored).
    const match = await cache.match(request, { ignoreSearch: true });
    if (match) return match;
    // Offline navigation to any URL of the app falls back to the app shell.
    return request.mode === 'navigate' ? cache.match('./index.html') : undefined;
}

// Fetches from the network (revalidating with the server) and stores the result.
async function fetchAndCache(request) {
    const response = await fetch(request.url, { cache: 'no-cache' });
    if (response.ok && !new URL(request.url).search) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request.url, response.clone());
    }
    return response;
}

// Where each open page came from ('cache' or 'network'), by client id. Its files
// follow it, so an old cached page never runs newer code (or the other way round).
// shortcut: one small entry per page load, never pruned, and lost when the browser stops
// the worker (files then race on their own again); fine for one person's app.
const pageSource = new Map();

async function networkFirst(event) {
    const { request } = event;
    const cached = await cachedResponse(request);
    const source = pageSource.get(event.clientId);
    if (cached && source === 'cache') return cached;

    const network = fetchAndCache(request);
    // Let a slow download finish in the background so the next load is current.
    event.waitUntil(network.catch(() => {}));

    if (!cached) return network;

    const fresh = network.then(response => (response.ok ? response : cached)).catch(() => cached);
    // A page that came from the network waits longer for its files from the network too,
    // but not forever: a connection that hangs still falls back to the cache.
    const wait = source === 'network' ? 4 * NETWORK_TIMEOUT_MS : NETWORK_TIMEOUT_MS;
    const timeout = new Promise(resolve => setTimeout(() => resolve(cached), wait));
    const response = await Promise.race([fresh, timeout]);
    if (request.mode === 'navigate' && event.resultingClientId) {
        pageSource.set(event.resultingClientId, response === cached ? 'cache' : 'network');
    }
    return response;
}

self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;
    if (new URL(event.request.url).origin !== self.location.origin) return;
    event.respondWith(networkFirst(event));
});
