'use strict';

const scope = self.registration.scope;
const cachePrefix = `mamins-kalendar:${scope}:`;
const release = '3';
const cacheName = cachePrefix + release;
const entry = new URL('index.html', scope).href;
const assets = [
  'index.html', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(assets.map(path => new Request(new URL(path, scope), {cache:'reload'})));
    const html = await (await cache.match(entry)).text();
    if (!html.includes(`name="calendar-release" content="${release}"`)) {
      await caches.delete(cacheName);
      throw new Error('Calendar release is not available yet');
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(cachePrefix) && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  const url = new URL(request.url);
  url.search = '';
  const isAppPage = request.mode === 'navigate' && (url.href === scope || url.href === entry);
  if (!isAppPage && !assets.some(path => new URL(path, scope).href === url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(isAppPage ? entry : url.href)) || fetch(request);
  })());
});
