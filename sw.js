// 一度開けば電波の弱い場所でも遊べるようにする。本体は常に最新版を優先し、版が固定された CDN のファイルは保存分を使う。
const NAME = 'touge-cache-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('touge-cache-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
const put = async (q, r) => { if (r.ok || r.type === 'opaque') { const c = await caches.open(NAME); await c.put(q, r.clone()); } return r; };
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  if (u.hostname === 'cdn.jsdelivr.net') e.respondWith(caches.match(q).then(h => h || fetch(q).then(r => put(q, r))));
  else if (u.origin === location.origin && u.pathname.startsWith(new URL(self.registration.scope).pathname)) e.respondWith(fetch(q).then(r => put(q, r)).catch(async () => (await caches.match(q, { ignoreSearch: true })) || Response.error()));
});
