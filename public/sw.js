const CACHE_NAME = 'dragon-orders-v2';
const CACHE_VERSION = 'v2.0.0';
const OFFLINE_URLS = ['/', '/add', '/checkin', '/orders', '/date', '/settings', '/analytics', '/recycle', '/backup', '/confirm'];

const urlsToPrecache = [
  '/',
  '/add',
  '/checkin',
  '/orders',
  '/date',
  '/settings',
  '/analytics',
  '/recycle',
  '/backup',
  '/confirm',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(urlsToPrecache).catch(() => {
        console.log('预缓存部分失败');
      });
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((cacheName) => cacheName !== CACHE_NAME)
          .map((cacheName) => caches.delete(cacheName))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') {
    return;
  }

  const request = event.request;
  const url = new URL(request.url);

  // 跳过跨域请求
  if (url.origin !== self.location.origin) {
    return;
  }

  // 导航请求：优先网络，回退缓存首页
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseClone);
          });
          return response;
        })
        .catch(() => {
          return caches.match('/').then((cached) => cached || Response.redirect('/'));
        })
    );
    return;
  }

  // 其他资源：缓存优先策略
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) {
        // 缓存命中，同时后台更新
        fetch(request)
          .then((response) => {
            if (response && response.status === 200) {
              const responseClone = response.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(request, responseClone);
              });
            }
          })
          .catch(() => {});
        return cached;
      }

      // 缓存未命中，从网络获取并缓存
      return fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const responseClone = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseClone);
            });
          }
          return response;
        })
        .catch(() => {
          return cached || new Response('', { status: 408, statusText: '网络不可用' });
        });
    })
  );
});

self.addEventListener('push', (event) => {
  const options = {
    body: event.data ? event.data.text() : '您有新的订单通知',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-72.png',
    vibrate: [200, 100, 200],
    tag: 'dragon-orders-notification',
    renotify: true,
  };

  event.waitUntil(self.registration.showNotification('龙哥订单助手', options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow('/'));
});
