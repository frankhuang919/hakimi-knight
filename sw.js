// 哈基米骑士 v30.5 - 极速缓存与「边玩边下载完整离线包」Service Worker
const CACHE_NAME = 'hakimi-knight-v30.5';

const CORE_ASSETS = [
  './',
  'index.html',
  'manifest.json',
  'dist/style.min.css?v=30.5',
  'dist/app.min.js?v=30.5',
  'assets/bg_title.webp',
  'assets/merchant_crow.webp',
  'assets/icon-192.png',
];

const FULL_OFFLINE_ASSETS = [
  'assets/bg_swarm.webp',
  'assets/bg_ghost.webp',
  'assets/bg_abyss.webp',
  'assets/bg_blood.webp',
  'assets/bg_finale.webp',
  'assets/bg_altar.webp',
  'assets/boss_final_emperor.webp',
  'assets/hero_heavy.webp',
  'assets/hero_magic.webp',
  'assets/hero_commander.webp',
  'assets/hero_shield.webp',
  'assets/hero_spear.webp',
  'assets/hero_paladin.webp',
  'assets/hero_alchemist.webp',
  'assets/hero_priest.webp',
  'assets/hero_wuwang.webp',
  'assets/hero_pope.webp',
  'assets/icon-512.png',
  'assets/bgm/bgm_menu.mp3',
  'assets/bgm/bgm_battle_early.mp3',
  'assets/bgm/bgm_abyss.mp3',
  'assets/bgm/bgm_blood.mp3',
  'assets/bgm/bgm_boss_finale.mp3',
  'assets/bgm/bgm_sanctum.mp3',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(CORE_ASSETS.map((u) => cache.add(u)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// 边玩边静默逐个下载完整离线包（不抢占玩家当前网络，下次断网也能 100% 完整游玩！）
let trickleRunning = false;
async function trickleCacheAll() {
  if (trickleRunning) return;
  trickleRunning = true;
  try {
    const cache = await caches.open(CACHE_NAME);
    let cachedCount = 0;
    for (const url of FULL_OFFLINE_ASSETS) {
      const hit = await cache.match(url);
      if (hit) {
        cachedCount++;
        continue;
      }
      try {
        const res = await fetch(url, { cache: 'no-cache' });
        if (res && res.ok && res.status === 200) {
          await cache.put(url, res);
          cachedCount++;
        }
      } catch {}
    }
    const clients = await self.clients.matchAll({ includeUncontrolled: true });
    clients.forEach((c) => c.postMessage({
      type: 'OFFLINE_READY',
      cached: cachedCount,
      total: FULL_OFFLINE_ASSETS.length,
    }));
  } finally {
    trickleRunning = false;
  }
}

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CACHE_ALL_OFFLINE') {
    trickleCacheAll();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // HTML 导航走网络优先（联网总能拿到最新版，断网自动回退本地缓存！）
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put('index.html', clone));
        }
        return res;
      }).catch(() => caches.match('index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  // 静态资源与 MP3/WebP 走缓存优先（秒开 + 全离线畅玩！）
  event.respondWith(
    caches.match(req, { ignoreSearch: false }).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, clone));
        }
        return res;
      });
    })
  );
});
