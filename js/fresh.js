// 새 판이 온라인에 올라오면 스스로 바꿉니다. 저장해 둔 옛 화면이 계속 나오지 않게 합니다.
// 놀이 중에는 끊지 않고, 시작하기 전이나 한참 쉬었다 돌아왔을 때 바꿉니다.
const box = 'serviceWorker' in navigator && !globalThis.__PACK__ && location.protocol.startsWith('http') ? navigator.serviceWorker : null;
const AWAY = 60000, EVERY = 1800000;
let ready = false; // 새 판을 다 받아서, 다시 열기만 하면 되는 때
let coming = false;
let reg = null;
const ears = new Set();
const tell = (on) => { if (coming !== on) { coming = on; ears.forEach((f) => f(on)); } };
let look; // 새 판이 있는지 다 물어보면 풀립니다
const looked = new Promise((r) => { look = r; });
export async function settled() { // 시작하기 전에: 새 판이 있으면 받을 때까지 기다립니다 (길어도 몇 초)
  await Promise.race([looked, new Promise((r) => { setTimeout(r, 4000); })]);
  while (coming || (ready && box)) await new Promise((r) => { setTimeout(r, 200); });
}
export const onComing = (f) => { ears.add(f); if (coming) f(true); return () => ears.delete(f); };
export const madeOn = () => new Date(document.lastModified);

const swap = () => { ready = false; location.reload(); };
export async function keepFresh(quiet) { // quiet(): 지금 다시 열어도 놀이가 끊기지 않으면 true
  if (!box) return look();
  const old = !!box.controller; // 처음 온 기기는 이미 새 판입니다
  const turn = () => { if (ready && quiet()) swap(); };
  box.addEventListener('message', (e) => {
    if (e.data !== 'new') return;
    e.ports[0]?.postMessage('ok'); // 대답이 없는 옛 화면은 sw.js가 바로 다시 엽니다
    ready = true;
    turn();
  });
  let left = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { left = Date.now(); return; }
    if (ready && Date.now() - left > AWAY) swap();
    else reg?.update().catch(() => {});
  });
  setInterval(turn, 60000);
  setInterval(() => reg?.update().catch(() => {}), EVERY);
  try {
    reg = await box.register('sw.js');
    if (!old) return look();
    const watch = (w) => {
      if (!w || w.state === 'activated' || w.state === 'redundant') return;
      tell(true);
      w.addEventListener('statechange', () => { if (w.state === 'redundant') tell(false); });
      setTimeout(() => tell(false), 25000); // 느린 인터넷에서는 기다리지 않고 놉니다
    };
    reg.addEventListener('updatefound', () => watch(reg.installing));
    watch(reg.installing);
    await reg.update();
    watch(reg.installing);
  } catch { /* 저장을 막아 둔 브라우저이거나 인터넷이 없을 때 */ }
  look();
}
export async function refresh() { // 어른이 "새 판 받기"를 눌렀을 때
  try {
    const { version } = await (await fetch('files.json', { cache: 'no-store' })).json();
    if (box) { for (const k of await caches.keys()) if (k.startsWith('momo-') && k !== `momo-${version}`) await caches.delete(k); await (await box.getRegistration())?.update(); }
  } catch { /* 인터넷이 없으면 그대로 */ }
  location.reload();
}
