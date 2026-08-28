"use strict";

const CACHE_VERSION = "hattriko-pwa-v14";
const APP_SHELL = [
  "/",
  "/manifest.json",
  "/favicon.png",
  "/apple-touch-icon.png",
  "/assets/styles.css?v=20260828-url-routes-v3",
  "/assets/app.js?v=20260828-url-routes-v3",
  "/assets/pwa.js?v=20260828-url-routes-v3",
  "/assets/hattriko-logo.png",
  "/assets/pwa-icon-192.png",
  "/assets/pwa-icon-512.png",
  "/assets/football-ball.png",
  "/assets/x-cleats-cutout.png",
  "/assets/o-penalty-mark.png",
  "/sounds/match-start.mp3",
  "/sounds/correct-move.mp3",
  "/sounds/wrong-move.mp3",
  "/sounds/countdown.mp3",
  "/sounds/timeout.mp3",
  "/sounds/ranked-search.mp3",
  "/sounds/goal.mp3"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_VERSION).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key.startsWith("hattriko-pwa-") && key !== CACHE_VERSION)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE_VERSION);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request, {ignoreSearch: request.mode === "navigate"});
    if (cached) return cached;
    if (request.mode === "navigate") return cache.match("/");
    throw error;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_VERSION);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate" || ["/players.json", "/teams.json"].includes(url.pathname)) {
    event.respondWith(networkFirst(request));
    return;
  }
  if (url.pathname === "/sw.js") return;
  event.respondWith(cacheFirst(request));
});
