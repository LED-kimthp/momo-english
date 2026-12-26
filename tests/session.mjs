// 두 아이가 처음부터 끝까지 노는 점검. 크롬만 있으면 됩니다(따로 설치할 것 없음).
//   node tests/session.mjs [스크린샷 폴더] [상황 이름 앞부분]
// 가짜 목소리와 빨리 감기로 여러 상황과 화면 크기를 한꺼번에 돌립니다. 1분쯤 걸립니다.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const [shots, match = ''] = process.argv.slice(2);
const root = path.resolve(import.meta.dirname, '..');
const LIMIT = 60000, FAST = 5;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// 페이지 안에서 아이를 흉내 냅니다
function pretend({ how, hand, fast, store }) {
  if (!localStorage.getItem('momo-english-1')) localStorage.setItem('momo-english-1', JSON.stringify(store));
  const st = globalThis.setTimeout.bind(globalThis);
  globalThis.setTimeout = (f, ms = 0, ...a) => st(f, ms / fast, ...a);
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { if (!this.loop) this.playbackRate.value = fast; return start.apply(this, a); };
  const T = (globalThis.__t = { errors: [], heard: 0, music: 0, played: false, loud: 0, end: false, log: [] });
  const target = AudioParam.prototype.setTargetAtTime;
  AudioParam.prototype.setTargetAtTime = function (v, ...a) { T.music = v; if (v) T.played = true; return target.call(this, v, ...a); };
  addEventListener('error', (e) => T.errors.push(e.message));
  addEventListener('unhandledrejection', (e) => T.errors.push(`${e.reason?.message || e.reason}`));
  const ce = console.error;
  console.error = (...a) => { T.errors.push(a.map((x) => x?.stack || x).join(' ')); ce(...a); };
  const $ = (s) => document.querySelector(s), text = (s) => $(s)?.textContent || '';
  const KO = { red: '빨강', orange: '주황', yellow: '노랑', green: '초록', blue: '파랑', purple: '보라', pink: '분홍', brown: '갈색' };
  const want = () => { const l = text('.room.pop .order .line'); return l.match(/letter (\w)/)?.[1] || l.match(/the (\w+)/)?.[1]; };
  let k = 0;
  const right = () => ({ say: text('.scene .en'), feed: text('.order .line'), pop: want(),
    talk: $('.choice.picked') ? text('.says .line') : ['yes', 'two', 'happy', 'red', 'jump', 'cat', 'five', 'big'][k % 8],
    pals: ['cat dog', 'lion bear rabbit frog', 'pig monkey elephant'][k % 3] })[$('.room')?.dataset.room] || 'hello';
  class Fake {
    start() {
      T.heard++;
      T.log.push(`${$('.room')?.dataset.room} 듣기`);
      st(() => { if (T.music) T.loud++; }, 40); // 아이 말을 들을 때 음악이 켜져 있으면 안 됩니다
      this.t = setTimeout(() => {
        k++;
        const said = how === 'mix' ? [right(), 'blah blah', null, right().split(' ').pop(), right()][k % 5] : right();
        T.log.push(`아이: ${said}`);
        if (said === null) { this.onerror?.({ error: 'no-speech' }); this.onend?.(); return; }
        this.onspeechstart?.();
        this.onresult?.({ results: [Object.assign([{ transcript: said, confidence: 0.9 }], { isFinal: true })] });
        this.onend?.();
      }, 700);
    }
    stop() { clearTimeout(this.t); this.onend?.(); }
    abort() { clearTimeout(this.t); }
  }
  globalThis.SpeechRecognition = globalThis.webkitSpeechRecognition = Fake;
  navigator.mediaDevices.getUserMedia = async () => { if (how === 'none') throw new DOMException('no mic', 'NotFoundError'); return { getTracks: () => [{ stop() {} }] }; };
  if (!hand) return;
  const left = hand.split(','); // 손으로 노는 아이: 보이는 것을 쉴 새 없이 누릅니다
  setInterval(() => {
    const pick = (s) => { const l = [...document.querySelectorAll(s)].filter((e) => e.offsetWidth && !e.disabled); return l[Math.floor(Math.random() * l.length)]; };
    if ($('.cover')) return;
    if ($('.room.home')) { if (!left.length) T.end = true; else $(`.door.${left[0]}`)?.click(); return; }
    const out = $('.reward .row:not([hidden]) button:last-child');
    if (out) { if (left[0] === $('.room').dataset.room) left.shift(); out.click(); return; }
    const w = want();
    if (w) [...document.querySelectorAll('.balloon')].find((b) => b.getAttribute('aria-label') === (KO[w] || w))?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    ($('.gift:not(.open)') || pick(`${$('.choice.picked') ? '' : '.choice, '}.plate, .mic-box[data-s=ready] .mic`))?.click();
  }, 160);
}

// 지금 화면 살피기: 화면 밖으로 나간 것, 마이크와 겹친 것
function look() {
  const T = globalThis.__t, bad = [], $ = (s) => document.querySelector(s), m = $('.mic-box')?.getBoundingClientRect();
  if (!T || !$('.room')) return null;
  for (const b of document.querySelectorAll('button:not(.balloon):not(.sticker), .en, .line, .ko, .pal, .mic-label')) {
    const r = b.getBoundingClientRect();
    if (b.closest('dialog, .shake') || !r.width || getComputedStyle(b).visibility === 'hidden') continue;
    if (r.left < -3 || r.top < -3 || r.right > innerWidth + 3 || r.bottom > innerHeight + 3) bad.push(`화면 밖 ${b.className} ${b.textContent.slice(0, 14)}`);
    if (m && /choice|plate|\ben\b/.test(b.className) && !b.classList.contains('eaten') && Math.min(r.right, m.right) - Math.max(r.left, m.left) > 8 && Math.min(r.bottom, m.bottom) - Math.max(r.top, m.top) > 8) bad.push(`마이크와 겹침 ${b.className}`);
  }
  return { room: $('.room').dataset.room + ($('.reward') ? ' 선물' : ''), card: !!$('.turn-card:not([hidden])'), ready: document.body.classList.contains('hearing'), mark: $('.momo.thinking') ? ' 생각' : $('.says .both') ? ' 문장' : $('.w.said') ? ' 불' : '', cover: !!$('.cover'),
    moving: !!$('.act-fly, .act-fly1'), bad, end: T.end || !!($('.play-all') && !$('.cover')), T: { ...T, log: T.log.slice(-6) } };
}

const kids = (a, b) => [{ name: '하나', pal: 'rabbit', level: a, met: true, words: {} }, { name: '두리', pal: 'lion', level: b, met: true, words: {} }];
const TV = [1920, 1080], TABLET = [1180, 820], PHONE = [390, 844], WIDE = [844, 390];
const duo = (show, more = {}) => ({ show, metName: true, plays: { say: 3, talk: 2, feed: 3, pop: 1 }, kids: kids('easy', 'grow'), ...more, set: { auto: true, games: 2, ...more.set } });
const byHand = (more = {}) => ({ duo: false, ...more, set: { auto: false } });
const CASES = [
  ['큰화면-첫날', TV, { how: 'mix' }, { set: { auto: true, games: 2 } }],
  ['큰화면-뒤', TV, { how: 'mix' }, duo(2)],
  ['큰화면-마이크없음', TV, { how: 'none' }, duo(0, { plays: { say: 0, talk: 1, feed: 0, pop: 0 } })],
  ['큰화면-마이크없음-뒤', TV, { how: 'none' }, duo(2, { plays: { say: 0, talk: 1, feed: 0, pop: 0 } })],
  ['큰화면-옛기록', TV, { how: 'good' }, { show: 1, plays: { say: 5, talk: 2 }, words: { cat: { t: 2, o: 1 } }, stickers: [{ id: 'cat', x: 0.3, y: 0.7 }], set: { korean: true, mic: 'hear', auto: true, games: 2 } }],
  ['태블릿', TABLET, { how: 'mix' }, duo(0)],
  ['태블릿-뒤', TABLET, { how: 'good' }, duo(2)],
  ['휴대폰', PHONE, { how: 'good' }, duo(0)],
  ['휴대폰-뒤', PHONE, { how: 'good' }, duo(2)],
  ['눕힌휴대폰', WIDE, { how: 'good' }, duo(0)],
  ['눕힌휴대폰-뒤', WIDE, { how: 'good' }, duo(2)],
  ['손으로-둘이', PHONE, { how: 'good', hand: 'say,feed' }, duo(0, { set: { auto: false } })],
  ['손으로-둘이-뒤', PHONE, { how: 'good', hand: 'pop,talk' }, duo(0, { set: { auto: false } })],
  ['손으로-혼자', TABLET, { how: 'mix', hand: 'say,feed' }, byHand()],
  ['손으로-혼자-뒤', TABLET, { how: 'mix', hand: 'pop,talk' }, byHand()],
  ['도움-큰화면', TV, { how: 'mix', claude: true }, duo(0)],
  ['도움-큰화면-뒤', TV, { how: 'mix', claude: true }, duo(2)],
  ['도움-휴대폰-뒤', PHONE, { how: 'mix', claude: true }, duo(2, { topic: 1 })],
].filter(([n]) => n.startsWith(match));

const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', mp3: 'audio/mpeg', woff2: 'font/woff2', png: 'image/png', json: 'application/json' };
// 가짜 Claude 도움: 주소에 ?claude 가 있는 창에서만 켜집니다. 딴 이야기 받아 주기, 알아맞히기, 모르겠음이 번갈아 나옵니다.
let turn = 0, helped = 0;
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/helper/')) {
    const on = !!req.headers.referer?.includes('claude');
    const list = [{ index: null, reply: 'you-like-it' }, { index: 0, reply: null }, { index: null, reply: 'ans-like-banana' }, { index: null, reply: null }];
    const out = req.url.endsWith('status') ? { on, calls: 0, dollars: 0 } : (helped++, list[turn++ % list.length]);
    req.resume();
    setTimeout(() => res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(out)), 150);
    return;
  }
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': MIME[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => { server.listen(0, '127.0.0.1', r); });
const base = `http://localhost:${server.address().port}/`;
if (shots) fs.mkdirSync(shots, { recursive: true });

const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((f) => f && fs.existsSync(f));
if (!chrome) { console.error('크롬을 찾지 못했어요. CHROME 환경 변수로 위치를 알려 주세요.'); process.exit(2); }
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'momo-session-'));
const p = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', '--no-first-run', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', `--user-data-dir=${dir}`, 'about:blank'], { stdio: 'ignore' });
const gone = new Promise((r) => { p.on('exit', r); });
let port;
for (let i = 0; i < 60 && !port; i++) { await wait(200); try { port = fs.readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').split('\n'); } catch { /* 아직 켜지는 중 */ } }
const ws = new WebSocket(`ws://127.0.0.1:${port[0]}${port[1]}`);
await new Promise((r) => { ws.onopen = r; });
let id = 0;
const wants = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); wants.get(d.id)?.(d.result ?? {}); wants.delete(d.id); };
const send = (method, params = {}, sessionId) => new Promise((r) => { wants.set(++id, r); ws.send(JSON.stringify({ id, method, params, sessionId })); });

async function run([name, [width, height], how, store]) {
  const { browserContextId } = await send('Target.createBrowserContext');
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId: s } = await send('Target.attachToTarget', { targetId, flatten: true });
  const ask = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, userGesture: true }, s)).result?.value;
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }, s);
  await send('Page.enable', {}, s);
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `(${pretend})(${JSON.stringify({ ...how, fast: FAST, store })})` }, s);
  await send('Page.navigate', { url: base + (how.claude ? '?claude' : '') }, s);
  await wait(1200);
  await ask("document.querySelector('.start')?.click()");
  const t0 = Date.now(), rooms = [], bad = new Set(), seen = new Set();
  let last = null, same = 0;
  while (Date.now() - t0 < LIMIT) {
    const r = await ask(`(${look})()`);
    if (r) {
      same = last?.room === r.room ? same + 1 : 0;
      last = r;
      if (rooms.at(-1) !== r.room) rooms.push(r.room);
      if (!r.moving && same > 2) for (const b of r.bad) bad.add(`${r.room}: ${b}`);
      const key = r.room + (r.card ? ' 차례' : '') + r.mark;
      if (shots && !r.cover && same > 2 && !seen.has(key) && (r.ready || r.card || r.mark || /home|선물/.test(r.room))) {
        seen.add(key);
        const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 75 }, s);
        if (data) fs.writeFileSync(path.join(shots, `${name} ${key}.jpg`), Buffer.from(data, 'base64'));
      }
      if (r.end) break;
    }
    await wait(150);
  }
  const T = last?.T, wrong = [...new Set(T?.errors)].slice(0, 4);
  if (!last?.end) wrong.push(`끝까지 가지 못함 (${T?.log.join(' / ')})`);
  if (T?.loud) wrong.push(`듣는 동안 음악이 켜져 있음 ${T.loud}번`);
  if (!T?.played) wrong.push('배경음악이 나오지 않음');
  wrong.push(...[...bad].slice(0, 6));
  console.log(`${wrong.length ? '✗' : '✓'} ${name} ${((Date.now() - t0) / 1000).toFixed(0)}초  ${rooms.join(' > ')}${wrong.map((w) => `\n    ${w}`).join('')}`);
  await send('Target.disposeBrowserContext', { browserContextId });
  return wrong.length;
}
const queue = [...CASES].sort((a, b) => b[0].includes('뒤') - a[0].includes('뒤')); // 오래 걸리는 것부터
let failed = 0;
const lanes = Math.min(10, Math.max(3, os.availableParallelism() - 2)); // 컴퓨터가 버거워하지 않게
await Promise.all(Array.from({ length: lanes }, async () => { while (queue.length) if (await run(queue.shift())) failed++; }));
send('Browser.close');
await Promise.race([gone, wait(4000)]);
p.kill();
server.close();
try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* 크롬이 아직 쥐고 있으면 임시 폴더에 남습니다 */ }
if (!match || match.startsWith('도움')) console.log(`Claude 도움을 부른 횟수 ${helped}`);
console.log(failed ? `${failed}가지 상황에 문제가 있어요` : '모두 끝까지 놀았어요');
process.exit(failed ? 1 : 0);
