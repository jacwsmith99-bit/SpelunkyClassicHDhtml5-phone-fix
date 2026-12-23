const cacheName = 'SPLCACHE-v1.2.3-diagnostics';

self.addEventListener("install", (event) => {
    console.log("[Service Worker] Install");
    event.waitUntil(
        (async () => {
            const cache = await caches.open(cacheName);
            console.log("[Service Worker] Caching everything");
            try {
                await cache.addAll(filesList);
            } catch (error) {
                console.error(`[Service Worker] ${error}`);
                for (let f of filesList) {
                    try {
                        //console.log(`[Service Worker] Caching ${f}`);
                        await cache.add(f);
                    } catch (error) {
                        console.error(`[Service Worker] ${error}:`, f);
                    }
                }
            }
            await self.skipWaiting();
        })(),
    );
});

self.addEventListener("activate", (e) => {
    e.waitUntil(
        caches.keys().then((keyList) => {
            return Promise.all(
                keyList.map((key) => {
                    if (key === cacheName) {
                        return;
                    }
                    console.warn(`[Service Worker] Cache removed: ${key}`);
                    return key.startsWith("SPLCACHE-") ? caches.delete(key) : undefined;
                }),
            );
        }).then(() => self.clients.claim()),
    );
});

self.addEventListener("fetch", (event) => {
    if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
    event.respondWith(
        (async () => {
            const cache = await caches.open(cacheName);
            const url = new URL(event.request.url);
            const fresh = event.request.mode === "navigate" || /\/(setup\.js|style\.css|index\.html)$/.test(url.pathname);
            if (fresh) {
                try {
                    const response = await fetch(event.request, {cache: "no-cache"});
                    if (response.ok) {
                        await cache.put(event.request, response.clone());
                        return response;
                    }
                } catch (error) { /* Offline: use cached resources below. */ }
            }
            const cachedResponse = await cache.match(event.request) || (event.request.mode === "navigate" ? await cache.match(event.request, {ignoreSearch:true}) : undefined);
            if (cachedResponse) {
                console.log(`[Service Worker] Fetching resource: ${event.request.url}`);
                return cachedResponse;
            }
            try {
                const networkResponse = await fetch(event.request);
                if (networkResponse.ok) {
                    const cache = await caches.open(cacheName);
                    console.log(`[Service Worker] Caching new resource: ${event.request.url}`);
                    cache.put(event.request, networkResponse.clone());
                }
                return networkResponse;
            } catch (error) {
                console.error(`[Service Worker] ${error}`, event.request.url);
                return Response.error();
            }
        })(),
    );
});

const filesList = [
    "/",
    "/favicon.ico",
    "/style.css",
    "/index.html",
    "/game.unx",
    "/runner.js",
    "/setup.js",
    "/runner.data",
    "/runner.wasm",
    "/assets/icons/icon-192.png",
    "/assets/icons/icon-512.png",
    "/assets/icons/icon-64.png"
];
