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
const LIMIT = 120000, FAST = 5;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// 페이지 안에서 아이를 흉내 냅니다
function pretend({ how, hand, again, claude, fast, store }) {
  if (!localStorage.getItem('momo-english-1')) localStorage.setItem('momo-english-1', JSON.stringify(store));
  const st = globalThis.setTimeout.bind(globalThis);
  globalThis.setTimeout = (f, ms = 0, ...a) => st(f, ms / fast, ...a);
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { if (!this.loop) this.playbackRate.value = fast; return start.apply(this, a); };
  const T = (globalThis.__t = { errors: [], heard: 0, music: 0, played: false, loud: 0, end: false, log: [] });
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (...a) { const x = animate.apply(this, a); x.playbackRate = fast; return x; };
  const target = AudioParam.prototype.setTargetAtTime;
  AudioParam.prototype.setTargetAtTime = function (v, ...a) { T.music = v; if (v) T.played = true; return target.call(this, v, ...a); };
  addEventListener('error', (e) => T.errors.push(e.message));
  addEventListener('unhandledrejection', (e) => T.errors.push(`${e.reason?.message || e.reason}`));
  const ce = console.error;
  console.error = (...a) => { T.errors.push(a.map((x) => x?.stack || x).join(' ')); ce(...a); };
  const $ = (s) => document.querySelector(s), text = (s) => $(s)?.textContent || '';
  // 기기에 들어 있는 한국어 목소리 흉내. 손으로 노는 기기에는 없는 것으로 합니다
  globalThis.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  Object.defineProperty(globalThis, 'speechSynthesis', { value: { getVoices: () => (hand ? [] : [{ lang: 'ko-KR', localService: true }]), speak(u) { T.log.push(`부름: ${u.text}`); setTimeout(() => u.onend?.(), 600); }, cancel() {} } });
  const reply = (l) => (/^Is a/.test(l) ? 'big' : /^What color/.test(l) ? ['purple', 'my daddy has a red car', 'green'][k % 3] : /^(Guess|Who)/.test(l) ? ['cat', 'pizza', 'rocket sun'][k % 3] : /^(Do you|Can you|What does)/.test(l) ? ['no', l, 'yes'][k % 3] : l);
  let k = 0;
  // 이름이 "그름이"로만 받아 적히는 아이. 모모가 "구름이?" 하고 물을 때만 "네"라고 합니다
  const named = () => (/^구름이\?/.test(text('.bubble .name')) ? '네' : $('.bubble .name') ? ['아니야', '아니 그름이'][k % 2] : '그름이예요');
  const right = (ko) => (ko && how === 'name' && !JSON.parse(localStorage.getItem('momo-english-1')).kids[0].sure ? named() : ko && how === 'name' ? ($('.bubble .name') ? '네' : '두리예요') : $('.gadget') ? text('.gadget .line') : ko ? ($('.bubble .name') ? ['네', '아니요 두리예요', '응'][k % 3] : ['김하나예요', '몰라요', '제 이름은 두리'][k % 3]) : { say: reply(text('.scene .en')),
    feed: /hungry/.test(text('.order .line')) ? ['milk carrot', 'pizza egg bread cheese apple banana cookie grapes strawberry watermelon'][k % 2] : text('.order .line'),
    pop: reply(text('.order .line')),
    talk: $('.duet.answer') ? ['yes', 'no'][k % 2] : $('.choice.picked') || $('.duet') ? text('.says .line') : ['yes', 'two', 'happy', 'red', 'jump', 'cat', 'five', 'big'][k % 8],
    splash: /want to eat/.test(text('.order .line')) ? 'pizza apple banana bread' : reply(text('.order .line')),
    home: $('.which') ? text('.which .sign') : again ? 'yes' : 'hello',
    pals: /name/.test(text('.says .line')) ? text('.says .line') : ['cat dog', 'lion bear rabbit frog', 'pig monkey elephant'][k % 3] })[$('.room')?.dataset.room] || ($('.pick-row') ? [...document.querySelectorAll('.pick-row')][k % 2].textContent : text('.order:not(.empty) .line')) || 'hello';
  class Fake {
    start() {
      T.heard++;
      T.log.push(`${$('.room')?.dataset.room} 듣기`);
      st(() => { if (T.music) T.loud++; }, 40); // 아이 말을 들을 때 음악이 켜져 있으면 안 됩니다
      this.t = setTimeout(() => {
        k++;
        const ko = this.lang === 'ko-KR', said = how === 'mix' ? [right(ko), ko ? '어 음' : 'blah blah', null, right(ko).split(' ').pop(), right(ko)][k % 5] : right(ko);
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
  if (claude) setInterval(() => { if ($('.encore:not(.which)')) T.end = true; }, 100); // 가짜 Claude는 아무 말이나 "네"로 고를 수 있어서 여기까지만 봅니다
  if (again) setInterval(() => { // "Again?"에 말로 "Yes!" 하면 저절로 한 바퀴 더 시작해야 합니다
    if ($('.encore:not(.which)')) T.asked = true; else if (T.asked && $('.room:not(.home)')) T.end = true;
    if ($('.play-all') && !T.end && !T.errors.length) T.errors.push('말로 이어서 놀지 못함');
  }, 100);
  if (!hand) return;
  const left = hand.split(','); // 손으로 노는 아이: 보이는 것을 쉴 새 없이 누릅니다
  setInterval(() => {
    const pick = (s) => { const l = [...document.querySelectorAll(s)].filter((e) => e.offsetWidth && !e.disabled); return l[Math.floor(Math.random() * l.length)]; };
    if ($('.cover')) return;
    if ($('.room.home')) { if (!left.length) T.end = true; else $(`.door.${left[0]}`)?.click(); return; }
    const out = $('.reward .row:not([hidden]) button:last-child');
    if (out) { if (left[0] === $('.room').dataset.room) left.shift(); out.click(); return; }
    pick('.balloon')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    ($('.gift:not(.open)') || pick(`${$('.choice.picked') ? '' : '.choice, '}.plate, .drop, .reveal, .mic-box[data-s=ready] .mic`))?.click();
  }, 160);
}

// 지금 화면 살피기: 화면 밖으로 나간 것, 마이크와 겹친 것
function look() {
  const T = globalThis.__t, bad = [], $ = (s) => document.querySelector(s), m = $('.mic-box')?.getBoundingClientRect();
  if (!T || !$('.room')) return null;
  for (const b of document.querySelectorAll('button:not(.balloon):not(.sticker):not(.drop), .en, .line, .ko, .pal, .mic-label')) {
    const r = b.getBoundingClientRect();
    if (b.closest('dialog, .shake') || !r.width || getComputedStyle(b).visibility === 'hidden') continue;
    if (r.left < -3 || r.top < -3 || r.right > innerWidth + 3 || r.bottom > innerHeight + 3) bad.push(`화면 밖 ${b.parentElement.className} ${b.className} ${b.textContent.slice(0, 14)} ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`);
    if (m && /choice|plate|\ben\b|reveal/.test(b.className) && !b.classList.contains('eaten') && Math.min(r.right, m.right) - Math.max(r.left, m.left) > 8 && Math.min(r.bottom, m.bottom) - Math.max(r.top, m.top) > 8) bad.push(`마이크와 겹침 ${b.className}`);
  }
  const odd = $('.room').innerText.match(/\b(false|undefined|null|NaN)\b/);
  if (odd) bad.push(`이상한 글자 ${odd[0]}`);
  const duet = $('.bubble .duet'), line = $('.bubble .line');
  if (duet && line) {
    const d = duet.getBoundingClientRect(), l = line.getBoundingClientRect();
    if (d.height && l.height && d.bottom > l.top + 4) bad.push('친구 그림이 글자를 덮음');
    if (line.scrollWidth > $(".bubble").offsetWidth + 4) bad.push('글자가 말풍선 밖으로 나감');
  }
  return { room: $('.room').dataset.room + ($('.reward') ? ' 선물' : ''), card: !!$('.turn-card:not([hidden])'), ready: document.body.classList.contains('hearing'), mark: $('.gadget') ? ` 무대 ${$('.gadget').dataset.gadget}` : $('.which') ? ' 고르기' : $('.encore') ? ' 또놀기' : $('.duet') ? ($('.duet.answer') ? ' 친구대답' : ' 친구질문') : $('.bubble .name') ? ' 이름확인' : ([[/^What color do/, ' 색묻기'], [/^Pop the letter/, ' 글자'], [/^Pop the/, ' 터뜨리기'], [/^(Guess|Who says)/, ' 맞히기'], [/^(It's|They're)/, ' 맞힌문장'], [/^Pop, pop/, ' 마지막판'], [/want to eat|animal do you|want me to/, ' 고르기'], [/please!$/, ' 부탁'], [/hungry/, ' 메뉴'], [/^Here/, ' 건네기'], [/^(No, no|Yes!)/, ' 반응'], [/^(Do you|Can you|What does|Is a|What color is)/, ' 이어묻기'], [/^What's your name/, ' 이름']].find(([re]) => re.test($('.room.pop .order:not(.empty) .line, .room.feed .order .line, .room.splash .order:not(.empty) .line, .room.pals .says .line')?.textContent || ($('.room.say') && /^(Do you|Can you|What does|Is a|What color)/.test($('.room.say .en')?.textContent) ? $('.room.say .en').textContent : '')))?.[1]) || ($('.momo.thinking') ? ' 생각' : $('.says .both') ? ' 문장' : $('.w.said') ? ' 불' : ''), cover: !!$('.cover'),
    moving: !!$('.act-fly, .act-fly1'), bad, end: T.end || !!($('.play-all') && !$('.cover')), T: { ...T, log: T.log.slice(-6) } };
}

const kids = (a, b) => [{ name: '하나', pal: 'rabbit', level: a, met: true, sure: true, seen: 2, words: {} }, { name: '두리', pal: 'lion', level: b, met: true, sure: true, seen: 2, words: {} }];
const TV = [1920, 1080], TABLET = [1180, 820], PHONE = [390, 844], WIDE = [844, 390];
// 덜 해 본 놀이부터 나오니, 보고 싶은 놀이만 덜 한 것으로 적어 둡니다
const first = (list) => Object.fromEntries(['say', 'talk', 'feed', 'pop', 'splash', 'day', 'race', 'hide', 'magic', 'make', 'shop', 'moves', 'wish', 'band', 'lion', 'guess'].map((g) => [g, list.includes(g) ? list.indexOf(g) + 1 : 9]));
const A = ['say', 'feed'], B = ['talk', 'pop'];
const duo = (list, more = {}) => ({ show: 0, metName: true, plays: first(list), kids: kids('easy', 'grow'), ...more, set: { auto: true, games: 2, ...more.set } });
const byHand = (more = {}) => ({ duo: false, ...more, set: { auto: false } });
const CASES = [
  ['큰화면-이름고치기', TV, { how: 'name' }, { set: { auto: true, games: 1 } }],
  ['큰화면-이름확인', TV, { how: 'good' }, duo(['magic'], { set: { games: 1 }, kids: kids('easy', 'grow').map((k) => ({ ...k, seen: 1 })) })],
  ['큰화면-첫날', TV, { how: 'mix' }, { set: { auto: true, games: 2 } }],
  ['큰화면-뒤', TV, { how: 'mix' }, duo(B)],
  ['큰화면-한번더', TV, { how: 'good', again: true }, duo(A, { set: { games: 1 } })],
  ['큰화면-마이크없음', TV, { how: 'none' }, duo(A)],
  ['큰화면-마이크없음-뒤', TV, { how: 'none' }, duo(B)],
  ['큰화면-새놀이-뒤', TV, { how: 'mix' }, duo(['day', 'shop'])],
  ['큰화면-뜻밖의놀이', TV, { how: 'mix' }, duo(['wish', 'guess'])],
  ['휴대폰-소리놀이', PHONE, { how: 'good' }, duo(['band', 'lion'])],
  ['휴대폰-새놀이-뒤', PHONE, { how: 'good' }, duo(['make', 'moves'])],
  ['태블릿-새놀이-뒤', TABLET, { how: 'mix' }, duo(['hide', 'race'])],
  ['큰화면-옛기록', TV, { how: 'good' }, { show: 1, plays: { say: 5, talk: 2 }, words: { cat: { t: 2, o: 1 } }, stickers: [{ id: 'cat', x: 0.3, y: 0.7 }], set: { korean: true, mic: 'hear', auto: true, games: 2 } }],
  ['태블릿', TABLET, { how: 'mix' }, duo(A)],
  ['태블릿-뒤', TABLET, { how: 'good' }, duo(B)],
  ['휴대폰', PHONE, { how: 'good' }, duo(A)],
  ['휴대폰-뒤', PHONE, { how: 'good' }, duo(B)],
  ['눕힌휴대폰', WIDE, { how: 'good' }, duo(A)],
  ['눕힌휴대폰-뒤', WIDE, { how: 'good' }, duo(B)],
  ['손으로-첫날-마이크없음', TABLET, { how: 'none', hand: 'talk' }, { set: { auto: false } }],
  ['손으로-둘이', PHONE, { how: 'good', hand: 'say,feed' }, duo(A, { set: { auto: false } })],
  ['손으로-둘이-뒤', PHONE, { how: 'good', hand: 'pop,talk' }, duo(A, { set: { auto: false } })],
  ['손으로-혼자', TABLET, { how: 'mix', hand: 'say,feed' }, byHand()],
  ['손으로-혼자-뒤', TABLET, { how: 'mix', hand: 'pop,talk' }, byHand()],
  ['방울-큰화면', TV, { how: 'mix' }, duo(['splash'], { set: { games: 1 } })],
  ['방울-휴대폰', PHONE, { how: 'good' }, duo(['splash'], { set: { games: 1 } })],
  ['방울-눕힌휴대폰', WIDE, { how: 'none' }, duo(['splash'], { set: { games: 1 } })],
  ['방울-손으로', TABLET, { how: 'mix', hand: 'splash' }, byHand()],
  ['도움-큰화면', TV, { how: 'mix', claude: true }, duo(A)],
  ['도움-큰화면-뒤', TV, { how: 'mix', claude: true }, duo(B)],
  ['도움-휴대폰-뒤', PHONE, { how: 'mix', claude: true }, duo(B, { topic: 1 })],
].filter(([n]) => n.startsWith(match));

const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', mp3: 'audio/mpeg', woff2: 'font/woff2', png: 'image/png', json: 'application/json' };
// 가짜 Claude 도움: 주소에 ?claude 가 있는 창에서만 켜집니다. 딴 이야기 받아 주기, 알아맞히기, 모르겠음이 번갈아 나옵니다.
let turn = 0, helped = 0;
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/helper/')) {
    const on = !!req.headers.referer?.includes('claude');
    const list = [{ index: null, reply: 'you-like-it', about: 'dog' }, { index: 0, reply: null }, { index: null, reply: 'its-car', about: 'car' }, { index: null, reply: null }];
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
  for (let i = 0; i < 100 && !await ask("(() => { const b = document.querySelector('.start'); b?.click(); return !!b || !!document.querySelector('.room:not(.home)'); })()"); i++) await wait(200); // 컴퓨터가 바빠도 단추가 나올 때까지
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
const lanes = Math.min(14, Math.max(3, os.availableParallelism())); // 컴퓨터가 버거워하지 않게
await Promise.all(Array.from({ length: lanes }, async () => { while (queue.length) if (await run(queue.shift())) failed++; }));
send('Browser.close');
await Promise.race([gone, wait(4000)]);
p.kill();
server.close();
try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* 크롬이 아직 쥐고 있으면 임시 폴더에 남습니다 */ }
if (!match || match.startsWith('도움')) console.log(`Claude 도움을 부른 횟수 ${helped}`);
console.log(failed ? `${failed}가지 상황에 문제가 있어요` : '모두 끝까지 놀았어요');
process.exit(failed ? 1 : 0);
