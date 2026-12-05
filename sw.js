importScripts("https://storage.googleapis.com/workbox-cdn/releases/7.1.0/workbox-sw.js");
const { routing, strategies } = workbox;
// Pages: try the network, fall back to the last copy when offline.
routing.registerRoute(({ request }) => request.mode === "navigate", new strategies.NetworkFirst({ cacheName: "edutask-pages" }));
// Static files and CDN libraries: serve fast, refresh in the background.
routing.registerRoute(({ url }) => url.hostname === "cdn.jsdelivr.net" || (url.origin === location.origin && /\.(css|js|png|webmanifest)$/.test(url.pathname)), new strategies.StaleWhileRevalidate({ cacheName: "edutask-assets" }));
// Supabase API calls are never cached, so grades and deadlines are always live.
