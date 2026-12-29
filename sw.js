// 오프라인 저장. VERSION은 tools/build.mjs 가 바꿔 줍니다.
const VERSION = 'e8a3dd6fee';
const CACHE = `momo-${VERSION}`;
const files = () => fetch('files.json', { cache: 'no-cache' }).then((r) => r.json());

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const { shell } = await files();
    const c = await caches.open(CACHE);
    await c.addAll(['./', ...shell].map((u) => new Request(u, { cache: 'no-cache' })));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('momo-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('message', (e) => {
  if (e.data !== 'keep-all') return;
  e.waitUntil((async () => {
    const { audio } = await files();
    const c = await caches.open(CACHE);
    for (let i = 0; i < audio.length; i += 8) {
      await Promise.allSettled(audio.slice(i, i + 8).map(async (u) => { if (!(await c.match(u))) await c.add(u); }));
    }
  })().catch(() => {}));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(e.request);
    if (res.status === 200 && /\/(audio|art|fonts|icons|js|css)\//.test(url.pathname)) c.put(e.request, res.clone());
    return res;
  })());
});
