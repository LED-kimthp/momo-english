// 오프라인 저장. VERSION은 tools/build.mjs 가 바꿔 줍니다.
const VERSION = '8fad213ad3';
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
    let old = false;
    for (const k of await caches.keys()) if (k.startsWith('momo-') && k !== CACHE) { old = true; await caches.delete(k); }
    await self.clients.claim();
    if (old) renew(); // 기다리지 않습니다 (기다리면 다시 여는 화면이 멈춥니다)
  })());
});
// 열려 있는 옛 화면에 새 판이 왔다고 알립니다. 알아듣지 못하는 더 옛날 화면은 바로 다시 엽니다.
async function renew() {
  for (const w of await self.clients.matchAll({ type: 'window' })) {
    const { port1, port2 } = new MessageChannel();
    const heard = new Promise((r) => { port1.onmessage = () => r(true); setTimeout(() => r(false), 1500); });
    w.postMessage('new', [port2]);
    heard.then((ok) => ok || w.navigate(w.url)).catch(() => {});
  }
}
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
