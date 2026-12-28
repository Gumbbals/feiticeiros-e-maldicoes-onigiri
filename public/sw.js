/* O site antigo registrava um service worker que guardava as telas dele. Este arquivo o substitui: apaga só aquele cache,
   se remove e recarrega as abas abertas. Não toca nas fichas (IndexedDB e localStorage). */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('fm-v')) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) await c.navigate(c.url).catch(() => undefined);
})()));
