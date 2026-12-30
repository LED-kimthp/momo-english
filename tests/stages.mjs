// 한 번 더 말하는 무대(js/encore.js)와 카메라 놀이(splash) 점검: 실제 속도로 끝까지 가는지, 얼마나 걸리는지 봅니다.
//   node tests/stages.mjs [스크린샷 폴더] [무대 이름 앞부분]
// 목소리는 가짜, 카메라는 크롬이 만든 시험 화면입니다.
import fs from 'node:fs';
import path from 'node:path';
import { openChrome, wait } from './chrome.mjs';

const [shots, match = ''] = process.argv.slice(2);
if (shots) fs.mkdirSync(shots, { recursive: true });
const PLAY = { splash: '', dub: 'its-frog', rewind: 'its-duck', rocket: 'its-rocket', torch: 'its-frog', order: 'want-pizza', story: 'its-moon', copycat: 'ask-jump', train: 'its-bear', lift: 'said-cow', mirror: 'its-cat' };
const TV = [1280, 720], PHONE = [390, 844], WIDE = [844, 390];
const CASES = Object.entries(PLAY).flatMap(([id, line]) => [[id, line, TV, 'good'], [id, line, PHONE, 'quiet'], [id, line, WIDE, 'none']]).filter(([id, , size]) => id.startsWith(match) && (id !== 'splash' || size === TV)); // 놀이 하나를 통째로 보는 것은 큰 화면에서만 (다른 화면은 session.mjs)

function pretend(how) {
  localStorage.setItem('momo-english-1', JSON.stringify({ metName: true, kids: [{ name: '하나', pal: 'rabbit', level: 'grow', met: true, sure: true, seen: 2, words: {} }, { name: '두리', pal: 'lion', level: 'grow', met: true, sure: true, seen: 2, words: {} }], set: { auto: true, music: false } }));
  globalThis.__errors = [];
  addEventListener('error', (e) => __errors.push(e.message));
  addEventListener('unhandledrejection', (e) => __errors.push(`${e.reason?.message || e.reason}`));
  const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = async (c) => { if (how === 'none' && c.audio) throw new DOMException('no mic', 'NotFoundError'); return real(c); };
  const said = () => { const l = document.querySelector('.tank .order .line')?.textContent; return document.querySelector('.tank .cue.ask') && /^(Is|Are|Do|Can)\b/.test(l) ? 'yes' : l || globalThis.__line; }; // 네·아니요로 묻는 말에는 "yes"
  globalThis.SpeechRecognition = globalThis.webkitSpeechRecognition = class {
    start() { this.t = setTimeout(() => { if (how === 'quiet') { this.onerror?.({ error: 'no-speech' }); this.onend?.(); return; } this.onspeechstart?.(); this.onresult?.({ results: [Object.assign([{ transcript: said(), confidence: 0.9 }], { isFinal: true })] }); this.onend?.(); }, how === 'quiet' ? 2500 : 1100); }
    stop() { clearTimeout(this.t); this.onend?.(); }
    abort() { clearTimeout(this.t); }
  };
}
async function show(id, line) { // 페이지 안에서 무대 하나만 엽니다
  const m = (f) => import(new URL(`../${f}`, location.href).href);
  const [{ encore }, { sentence }, { createCrew }, { h }, { askCamera }, { askMic }, { unlock }] = await Promise.all(['js/encore.js', 'js/content.js', 'js/crew.js', 'js/ui.js', 'js/eyes.js', 'js/speech.js', 'js/audio.js'].map(m));
  dispatchEvent(new KeyboardEvent('keydown', { key: 'x' }));
  await unlock();
  await askMic();
  await askCamera();
  const game = id === 'splash', ac = new AbortController(), root = h('section', { class: `room ${game ? id : 'say'}`, 'data-room': game ? id : 'say' }), s = sentence(line);
  globalThis.__line = s?.en;
  document.getElementById('stage').replaceChildren(root);
  const t = performance.now();
  globalThis.__done = null;
  const start = async () => {
    if (game) { // 놀이 하나를 통째로
      root.append((await m('js/scenery.js')).scenery(id));
      await new Promise((finish, no) => { m('js/games/splash.js').then((g) => g.play(root, { signal: ac.signal, home() {}, finish })).catch(no); });
      return;
    }
    const crew = createCrew(root, ac.signal, 0);
    root.prepend(h('header', { class: 'top' }, crew.el));
    await encore(root, s, { signal: ac.signal, crew, only: id });
  };
  start().then(() => { globalThis.__done = { ms: Math.round(performance.now() - t), left: document.querySelectorAll('.gadget').length }; }, (e) => { globalThis.__done = { error: e.stack }; }).finally(() => ac.abort());
}

const chrome = await openChrome(['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']);
let failed = 0;
const queue = [...CASES];
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let c; (c = queue.shift());) {
    const [id, line, size, how] = c, name = `${id}-${size[0]}`, page = await chrome.page(size, `(${pretend})('${how}')`);
    await page.goto(`${chrome.base}tests/stage.html`);
    for (let i = 0; i < 50 && !await page.ask("!!document.getElementById('stage')"); i++) await wait(100);
    await page.ask(`(${show})('${id}', '${line}')`);
    let done, n = 0, hearing = false;
    for (const t0 = Date.now(); !done && Date.now() - t0 < (id === 'splash' ? 170000 : 60000);) {
      const now = await page.ask("({ hearing: document.body.classList.contains('hearing'), done: globalThis.__done })");
      done = now.done;
      if (shots && !done && now.hearing !== hearing) { // 말할 차례마다, 그리고 말한 뒤 한 장씩
        hearing = now.hearing;
        if (!hearing) await wait(1100);
        await page.shot(path.join(shots, `${name}-${n++}${hearing ? '말할차례' : '움직임'}.jpg`));
        if (id !== 'splash' && !hearing && n >= (how === 'quiet' ? 4 : 6)) { await wait(700); await page.shot(path.join(shots, `${name}-${n++}끝.jpg`)); }
      }
      await wait(60);
    }
    const errors = [...await page.ask('__errors'), done?.error, !done && '끝나지 않음', done?.left && '무대가 남아 있음'].filter(Boolean);
    if (errors.length) failed++;
    console.log(`${errors.length ? '✗' : '✓'} ${name} ${how} ${((done?.ms || 0) / 1000).toFixed(1)}초 ${errors.join(' / ')}`);
    await page.close();
  }
}));
await chrome.close();
console.log(failed ? `${failed}가지 무대에 문제가 있어요` : '무대가 모두 끝까지 갔어요');
process.exit(failed ? 1 : 0);
