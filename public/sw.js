/**
 * sw.js — Service Worker (progressive caching)
 * Caches core assets for fast repeat loads and basic offline play.
 */

const CACHE_NAME  = 'dualrun-v1.0.0';
const CORE_ASSETS = [
  '/',
  '/css/style.css',
  '/js/main.js',
  '/js/config/AssetConfig.js',
  '/js/config/GameConfig.js',
  '/js/game/scenes/BootScene.js',
  '/js/game/scenes/MenuScene.js',
  '/js/game/scenes/GameScene.js',
  '/js/game/scenes/GameOverScene.js',
  '/js/game/entities/Runner.js',
  '/js/game/entities/Fighter.js',
  '/js/game/managers/ObstacleManager.js',
  '/js/game/managers/ProjectileManager.js',
  '/js/game/managers/InputManager.js',
  '/js/ui/CharacterLab.js',
  '/js/utils/StorageManager.js',
  '/manifest.json',
];

/* ── Install: pre-cache core assets ─────────────────────── */
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

/* ── Activate: clean old caches ─────────────────────────── */
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))),
    ).then(() => self.clients.claim()),
  );
});

/* ── Fetch: network-first for HTML, cache-first for assets ─ */
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  /* Always fetch admin panel fresh */
  if (url.pathname === '/admin.html') {
    event.respondWith(fetch(request));
    return;
  }

  /* Network-first for navigation/HTML */
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match('/')),
    );
    return;
  }

  /* Cache-first for JS/CSS/assets */
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (!response || response.status !== 200) return response;
        const clone = response.clone();
        caches.open(CACHE_NAME).then(c => c.put(request, clone));
        return response;
      });
    }),
  );
});
