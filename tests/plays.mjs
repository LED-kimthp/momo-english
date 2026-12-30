// 이야기 놀이(js/board.js를 쓰는 열한 가지)를 하나씩 처음부터 끝까지 해 보는 점검. 크롬만 있으면 됩니다.
//   node tests/plays.mjs [스크린샷 폴더] [놀이 이름, 쉼표로 여럿] [크기-상황, 쉼표로 여럿]
//   상황: good(잘 따라 말함) quiet(말이 없음) none(마이크 없음) half(낱말만 말함). real을 붙이면 실제 속도로 (움직임을 눈으로 볼 때)
import fs from 'node:fs';
import path from 'node:path';
import { openChrome, wait } from './chrome.mjs';

const [shots = '', only = '', kinds = 'tv-good,phone-quiet,wide-none,tablet-half'] = process.argv.slice(2);
const GAMES = only ? only.split(',') : ['day/morning', 'day/meal', 'day/outing', 'day/playground', 'day/bedtime', 'race', 'hide', 'magic', 'make', 'shop', 'moves', 'wish', 'band', 'lion', 'guess'];
const SIZE = { tv: [1920, 1080], phone: [390, 844], wide: [844, 390], tablet: [820, 1180] };
const CASES = GAMES.flatMap((g) => kinds.split(',').map((k) => [g, ...k.split('-')]));
if (shots) fs.mkdirSync(shots, { recursive: true });

function pretend(how, fast) {
  localStorage.setItem('momo-english-1', JSON.stringify({ metName: true, kids: [{ name: '하나', pal: 'rabbit', level: 'grow', met: true, sure: true, seen: 2, words: {} }, { name: '두리', pal: 'lion', level: 'grow', met: true, sure: true, seen: 2, words: {} }], set: { auto: true, music: false } }));
  const st = setTimeout;
  globalThis.setTimeout = (f, ms = 0, ...a) => st(f, ms / fast, ...a);
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { if (!this.loop) this.playbackRate.value *= fast; return start.apply(this, a); };
  const T = (globalThis.__t = { errors: [], turns: 0, lines: [] });
  addEventListener('error', (e) => T.errors.push(e.message));
  addEventListener('unhandledrejection', (e) => T.errors.push(`${e.reason?.message || e.reason}`));
  const ce = console.error;
  console.error = (...a) => { T.errors.push(a.map((x) => x?.stack || x).join(' ')); ce(...a); };
  const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = async (c) => { if (how === 'none') throw new DOMException('no device', 'NotFoundError'); return real(c); };
  const text = () => (document.querySelector('.pick-row') ? [...document.querySelectorAll('.pick-row')].at(-1).textContent : [...document.querySelectorAll('.order:not(.empty) .line')].at(-1)?.textContent) || 'yes';
  globalThis.SpeechRecognition = globalThis.webkitSpeechRecognition = class {
    start() {
      T.turns++;
      this.t = setTimeout(() => {
        const said = text();
        T.lines.push(said);
        if (how === 'quiet') { this.onerror?.({ error: 'no-speech' }); this.onend?.(); return; }
        this.onspeechstart?.();
        this.onresult?.({ results: [Object.assign([{ transcript: how === 'half' ? said.replace(/[^a-z' ]/gi, '').split(' ').at(-1) : said, confidence: 0.9 }], { isFinal: true })] });
        this.onend?.();
      }, 800);
    }
    stop() { clearTimeout(this.t); this.onend?.(); }
    abort() { clearTimeout(this.t); }
  };
}
async function open(name) { // 페이지 안에서 놀이 하나만 엽니다. 'day/meal'이면 하루 놀이의 그 이야기, 'shop@melon'이면 가게 무대에 그 손님만
  const [game, guest] = name.split('@'), [id, story] = game.split('/');
  const m = (f) => import(new URL(`../${f}`, location.href).href);
  const [{ play }, { scenery }, { h }, { askCamera }, { askMic }, { unlock }] = await Promise.all([`js/games/${id}.js`, 'js/scenery.js', 'js/ui.js', 'js/eyes.js', 'js/speech.js', 'js/audio.js'].map(m));
  const only = guest && (async (root, o) => {
    const [{ openBoard }, { GUESTS, visit }, { tell }] = await Promise.all(['js/board.js', 'js/guest.js', 'js/today.js'].map(m));
    for (const g of GUESTS) if (g.id.split('-')[0] !== guest) tell(`guest-${g.id.split('-')[0]}`);
    const b = openBoard(root, o, id, 5);
    b.put('wrapped-gift', { x: 30, w: 20 });
    await visit(b, id, 1);
    o.finish();
  });
  if (story) (await m('js/today.js')).fresh(['morning', 'meal', 'outing', 'playground', 'bedtime'].filter((x) => x !== story), 4, (x) => x);
  await unlock();
  await askMic();
  await askCamera();
  const ac = new AbortController(), root = h('section', { class: `room ${id}`, 'data-room': id }, scenery(id));
  document.getElementById('stage').replaceChildren(root);
  const t = performance.now();
  new Promise((finish, no) => { (only || play)(root, { signal: ac.signal, home() {}, finish }).catch(no); })
    .then(() => { globalThis.__done = { ms: Math.round(performance.now() - t) }; }, (e) => { globalThis.__done = { error: e.stack }; }).finally(() => ac.abort());
}
function look() { // 화면 밖으로 나가거나 겹친 글자
  const $ = (s) => document.querySelector(s), order = $('.board .order:not(.empty)'), bad = [];
  const r = order?.getBoundingClientRect(), mic = $('.board .mic')?.getBoundingClientRect();
  if (r && r.width) {
    if (r.left < -2 || r.right > innerWidth + 2 || r.top < -2) bad.push(`종이가 화면 밖 ${order.textContent.slice(0, 20)}`);
    for (const row of order.querySelectorAll('.pick-row')) { const q = row.getBoundingClientRect(); if (q.left < r.left || q.right > r.right) bad.push(`고를 말이 종이 밖 ${row.textContent}`); }
    for (const p of document.querySelectorAll('.prop.hears')) { if (p.getAnimations().some((a) => a.transitionProperty)) continue; const q = p.getBoundingClientRect(), mx = (q.left + q.right) / 2, my = (q.top + q.bottom) / 2; if (mx < 0 || mx > innerWidth || my < 0 || my > innerHeight) bad.push('듣는 친구가 화면 밖'); else if (mx > r.left && mx < r.right && my > r.top && my < r.bottom) bad.push('듣는 친구가 종이 뒤에 숨음'); }
  }
  if (mic && (mic.right > innerWidth + 2 || mic.bottom > innerHeight + 2)) bad.push('마이크가 화면 밖');
  return { bad, done: globalThis.__done || null, t: globalThis.__t, stars: document.querySelectorAll('.stars .star.on, .stars .on').length, ready: !!order && document.body.classList.contains('hearing') };
}

const chrome = await openChrome(['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']);
let failed = 0;
const queue = [...CASES];
await Promise.all(Array.from({ length: 7 }, async () => {
  for (let c; (c = queue.shift());) {
    const [id, size, how = 'good', real] = c, name = `${id.replace(/[/@]/g, '-')}-${size}-${how}`, page = await chrome.page(SIZE[size], `(${pretend})('${how}', ${real ? 1 : 4})`);
    await page.goto(`${chrome.base}tests/stage.html`);
    for (let i = 0; i < 50 && !await page.ask("!!document.getElementById('stage')"); i++) await wait(100);
    await page.ask(`(${open})('${id}')`);
    const t0 = Date.now(), bad = new Set();
    let r, n = 0, was = false;
    while (Date.now() - t0 < (real ? 260000 : 110000)) {
      r = await page.ask(`(${look})()`);
      r.bad.forEach((b) => bad.add(b));
      if (shots && (real || (r.ready && !was))) await page.shot(path.join(shots, `${name}-${String(n++).padStart(3, '0')}.jpg`), 60);
      was = r.ready;
      if (r.done) break;
      await wait(real ? 700 : 130);
    }
    const wrong = [...new Set([...(r.t?.errors || []), ...bad, ...(r.done ? (r.done.error ? [r.done.error] : []) : [`끝까지 가지 못함: ${r.t?.lines.slice(-3).join(' / ')}`])])];
    if (wrong.length) failed++;
    console.log(`${wrong.length ? '✗' : '✓'} ${name} ${((Date.now() - t0) / 1000).toFixed(0)}초 말하기 ${r.t?.turns}번${wrong.map((w) => `\n    ${w}`).join('')}`);
    await page.close();
  }
}));
await chrome.close();
process.exit(failed ? 1 : 0);
