// 새 판을 올렸을 때 열려 있던 화면이 저절로 새 판으로 바뀌는지 봅니다.
//   node tests/update.mjs [옛 판 폴더]   (폴더가 없으면 지금 판을 흉내 낸 옛 판으로)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { openChrome, root, wait } from './chrome.mjs';
const old = process.argv[2] && path.resolve(process.argv[2]);
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', mp3: 'audio/mpeg', woff2: 'font/woff2', png: 'image/png', json: 'application/json', webmanifest: 'application/json' };
const now = fs.readFileSync(path.join(root, 'sw.js'), 'utf8').match(/VERSION = '(.*?)'/)[1];
const site = () => { // 판을 바꿔 끼울 수 있는 작은 서버. GitHub Pages처럼 10분 동안 기억하라고 말합니다
  const me = { old: true, mute: false };
  me.server = http.createServer((req, res) => {
    const name = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html');
    const f = path.join(me.old && old ? old : root, name);
    if (!fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404).end(); return; }
    let body = fs.readFileSync(f);
    if (me.old && !old) {
      if (name === '/sw.js') body = body.toString().replace(now, '0ld0000000');
      if (name === '/index.html') body = body.toString().replace('<title>', '<title>옛 ');
      if (me.mute && name === '/index.html') body = body.replace('js/main.js', 'js/content.js');
    }
    if (!me.old && name === '/index.html') body = body.toString().replace('<title>', '<title>새 ');
    res.writeHead(200, { 'content-type': MIME[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'max-age=600', 'last-modified': fs.statSync(f).mtime.toUTCString() }).end(body);
  });
  return new Promise((r) => { me.server.listen(0, '127.0.0.1', () => { me.url = `http://localhost:${me.server.address().port}/`; r(me); }); });
};
const c = await openChrome();
let bad = 0;
const say = (ok, name, more = '') => { bad += !ok; console.log(`${ok ? '✓' : '✗'} ${name} ${more}`); };
const title = (p) => p.ask('document.title').catch(() => '');
const until = async (p, want, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if ((await title(p)).startsWith(want)) return ((Date.now() - t) / 1000).toFixed(1); await wait(200); } return ''; };
const kept = (p) => p.ask('navigator.serviceWorker.ready.then((r) => new Promise((ok) => { const f = () => (r.active?.state === "activated" && navigator.serviceWorker.controller ? ok(1) : setTimeout(f, 100)); f(); }))');
async function visit(name, { mute = false, play = false }, check) {
  const s = await site();
  s.mute = mute;
  const p = await c.page([1280, 720]);
  await p.goto(s.url);
  await wait(500);
  await kept(p);
  if (play) { // 시작 화면이 걷히고 놀이가 시작될 때까지
    for (let i = 0; i < 60 && !(await p.ask('!!document.querySelector("#stage > *") && !document.querySelector(".cover")')); i++) { await p.ask('document.querySelector(".start")?.click()'); await wait(250); }
  }
  await check(s, p, name);
  await p.close();
  s.server.close();
}
await Promise.all([
  visit('시작하기 전이면 저절로 새 판으로', {}, async (s, p, name) => {
    s.old = false;
    await p.goto(s.url);
    const t = await until(p, '새', 20000);
    say(t, name, t && `${t}초`);
    let stamp = '';
    for (let i = 0; i < 30 && !stamp; i++) { stamp = await p.ask('document.querySelector(".cover:not(.coming) .stamp")?.textContent || ""').catch(() => ''); await wait(100); }
    say(stamp, '새 판의 시작 화면이 나옴', stamp);
  }),
  !old && visit('알아듣지 못하는 옛 화면도 새 판으로', { mute: true }, async (s, p, name) => {
    s.old = false;
    await p.goto(s.url);
    const t = await until(p, '새', 20000);
    say(t, name, t && `${t}초`);
  }),
  !old && visit('놀이 중에는 끊지 않음', { play: true }, async (s, p, name) => {
    s.old = false;
    await p.ask('navigator.serviceWorker.getRegistration().then((r) => r.update()).then(() => 1)');
    const t = await until(p, '새', 8000);
    say(!t, name);
  }),
]);
await c.close();
console.log(bad ? `${bad}가지가 안 됐어요` : '새 판으로 잘 바뀌어요');
process.exit(bad ? 1 : 0);
