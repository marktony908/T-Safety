const CACHE_NAME = 't-safety-v2';
const ASSETS_TO_CACHE = [
    '/',
    '/index.html',
    '/manifest.json',
    '/pwa-192x192.png',
    '/pwa-512x512.png',
    '/src/main.jsx',
    '/src/App.jsx'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            console.log('Opened cache');
            return cache.addAll(ASSETS_TO_CACHE);
        })
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    // Skip Service Worker for local development if requested
    const isLocalhost = self.location.hostname === 'localhost' || self.location.hostname === '127.0.0.1';

    // For API calls, we generally want to go straight to network
    if (event.request.url.includes('/api/')) {
        return event.respondWith(fetch(event.request).catch(networkErrorResponse));
    }

    event.respondWith(
        caches.match(event.request).then((response) => {
            // Cache hit - return response
            if (response) {
                return response;
            }

            return fetch(event.request).then((networkResponse) => {
                // Check if we received a valid response
                if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
                    return networkResponse;
                }

                // Clone the response
                const responseToCache = networkResponse.clone();

                caches.open(CACHE_NAME).then((cache) => {
                    // Don't cache dynamic content or API calls (already handled above)
                    cache.put(event.request, responseToCache);
                });

                return networkResponse;
            }).catch(() => networkErrorResponse());
        }).catch(() => {
            // If both fail, show offline page for navigation or return error response
            if (event.request.mode === 'navigate') {
                return caches.match('/index.html');
            }
            return networkErrorResponse();
        })
    );
});

// Helper for fallback response
function networkErrorResponse() {
    return new Response(
        JSON.stringify({
            error: "Network error occurred",
            message: "The Service Worker could not reach the server. Please check your connection."
        }),
        {
            status: 503,
            statusText: "Service Unavailable",
            headers: { "Content-Type": "application/json" }
        }
    );
}
