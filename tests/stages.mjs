// 한 번 더 말하는 무대(js/encore.js) 점검: 무대마다 실제 속도로 끝까지 가는지, 얼마나 걸리는지 봅니다.
//   node tests/stages.mjs [스크린샷 폴더] [무대 이름 앞부분]
// 목소리는 가짜, 카메라는 크롬이 만든 시험 화면입니다.
import fs from 'node:fs';
import path from 'node:path';
import { openChrome, wait } from './chrome.mjs';

const [shots, match = ''] = process.argv.slice(2);
if (shots) fs.mkdirSync(shots, { recursive: true });
const PLAY = { dub: 'its-frog', rewind: 'its-duck', rocket: 'its-rocket', torch: 'its-frog', order: 'want-pizza', story: 'its-moon', copycat: 'ask-jump', train: 'its-bear', lift: 'said-cow', mirror: 'its-cat' };
const TV = [1280, 720], PHONE = [390, 844], WIDE = [844, 390];
const CASES = Object.entries(PLAY).flatMap(([id, line]) => [[id, line, TV, 'good'], [id, line, PHONE, 'quiet'], [id, line, WIDE, 'none']]).filter(([id]) => id.startsWith(match));

function pretend(how) {
  localStorage.setItem('momo-english-1', JSON.stringify({ metName: true, kids: [{ name: '하나', pal: 'rabbit', level: 'grow', met: true, words: {} }, { name: '두리', pal: 'lion', level: 'grow', met: true, words: {} }], set: { auto: true, music: false } }));
  globalThis.__errors = [];
  addEventListener('error', (e) => __errors.push(e.message));
  addEventListener('unhandledrejection', (e) => __errors.push(`${e.reason?.message || e.reason}`));
  const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = async (c) => { if (how === 'none' && c.audio) throw new DOMException('no mic', 'NotFoundError'); return real(c); };
  globalThis.SpeechRecognition = globalThis.webkitSpeechRecognition = class {
    start() { this.t = setTimeout(() => { if (how === 'quiet') { this.onerror?.({ error: 'no-speech' }); this.onend?.(); return; } this.onspeechstart?.(); this.onresult?.({ results: [Object.assign([{ transcript: globalThis.__line, confidence: 0.9 }], { isFinal: true })] }); this.onend?.(); }, how === 'quiet' ? 2500 : 1100); }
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
  const ac = new AbortController(), root = h('section', { class: 'room say', 'data-room': 'say' }), s = sentence(line);
  globalThis.__line = s.en;
  document.getElementById('stage').replaceChildren(root);
  const crew = createCrew(root, ac.signal, 0), t = performance.now();
  root.prepend(h('header', { class: 'top' }, crew.el));
  globalThis.__done = null;
  encore(root, s, { signal: ac.signal, crew, only: id }).then(() => { globalThis.__done = { ms: Math.round(performance.now() - t), left: document.querySelectorAll('.gadget').length }; }, (e) => { globalThis.__done = { error: e.stack }; }).finally(() => ac.abort());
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
    for (const t0 = Date.now(); !done && Date.now() - t0 < 60000;) {
      const now = await page.ask("({ hearing: document.body.classList.contains('hearing'), done: globalThis.__done })");
      done = now.done;
      if (shots && !done && now.hearing !== hearing) { // 말할 차례마다, 그리고 말한 뒤 한 장씩
        hearing = now.hearing;
        if (!hearing) await wait(1100);
        await page.shot(path.join(shots, `${name}-${n++}${hearing ? '말할차례' : '움직임'}.jpg`));
        if (!hearing && n >= (how === 'quiet' ? 4 : 6)) { await wait(700); await page.shot(path.join(shots, `${name}-${n++}끝.jpg`)); }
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
