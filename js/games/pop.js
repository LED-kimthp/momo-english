// 풍선 팡팡: 색깔과 알파벳을 듣고 그 풍선만 터뜨립니다.
// 큰 화면 놀이에서는 "Red!" 하고 외칠 때마다 그 풍선이 터집니다.
import { h, art, topBar, some, one, wait, aborted, bump, calm } from '../ui.js';
import { COLORS, LETTERS } from '../content.js';
import { state } from '../store.js';
import { say, hush, preload, fx } from '../audio.js';
import { createCrew, grows } from '../crew.js';
import { normalize } from '../match.js';
import { auto, micButton, takeTurn } from '../turn.js';

const NEED = 3;
// 글자 이름을 음성 인식이 흔히 받아 적는 말
const SOUNDS_LIKE = { a: ['hey', 'eh', 'ay'], b: ['be', 'bee', 'bi'], c: ['see', 'sea', 'si'], d: ['the', 'dee'], e: ['he', 'ee'], f: ['if', 'ef'], g: ['gee', 'ji'], h: ['age', 'each'], i: ['eye', 'hi'], j: ['jay'], k: ['okay', 'kay'], l: ['el', 'elle', 'well'], m: ['am', 'em'], n: ['and', 'an', 'en'], o: ['oh', 'owe'], p: ['pee', 'pea'], q: ['queue', 'cute'], r: ['are', 'our'], s: ['yes', 'ass', 'es'], t: ['tea', 'tee'], u: ['you'], v: ['we', 'vee'], w: ['double you'], x: ['ex', 'eggs'], y: ['why'], z: ['zee', 'jee'] };
const balloonSvg = (c) => `<svg viewBox="0 0 100 132" aria-hidden="true">
  <path d="M50 108c-6 8 5 12 0 22" stroke="#321B41" stroke-width="2.500" fill="none" opacity=".45"/>
  <path d="M43 109l7-9 7 9z" fill="${c.dark}"/>
  <path d="M50 3c26 0 44 20 44 46 0 28-24 53-44 53S6 77 6 49C6 23 24 3 50 3z" fill="${c.hex}"/>
  <path d="M22 44c0-14 8-24 19-27" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".65"/></svg>`;

export async function play(root, { signal, home, finish }) {
  const crew = createCrew(root, signal, state.plays.pop % 2);
  const abc = state.plays.pop % 2 === 1; // 한 번은 색깔, 한 번은 알파벳
  const mic = micButton();
  const rounds = crew.duo ? 5 : 4; // 둘이 놀 때 마지막은 함께
  const deck = { colors: some(COLORS, 5), letters: some(LETTERS, 4) };
  const bar = topBar(rounds, home, crew.el);
  const line = h('p', { class: 'line', lang: 'en' });
  const count = h('div', { class: 'need', 'aria-hidden': 'true' });
  const sky = h('div', { class: 'sky' });
  root.append(bar.el, h('div', { class: 'scene pop' }, sky, h('div', { class: 'bubble order' }, line, count), auto() && mic.el));

  for (let i = 0; i < rounds; i++) {
    const letters = abc && i < 4 && grows(crew.kid(i));
    const t = (letters ? deck.letters : deck.colors)[i];
    line.parentElement.classList.add('empty');
    await (i < 4 ? crew.turn(i) : crew.both());
    line.parentElement.classList.remove('empty');
    const name = letters ? `l-${t.id}` : `c-${t.id}`;
    const order = letters ? `pop-l-${t.id}` : `pop-${t.id}`;
    line.textContent = letters ? `Pop the letter ${t.L}!` : `Pop the ${t.id} balloons!`;
    count.replaceChildren(...Array.from({ length: NEED }, () => h('i', letters ? {} : { style: { '--c': t.hex } })));
    bump(line.parentElement, 'arrive');
    const others = some((letters ? LETTERS : COLORS).filter((x) => x.id !== t.id), letters ? 5 : 4);
    preload([order, name, ...others.map((x) => (letters ? `l-${x.id}` : `c-${x.id}`))]);
    await round({ t, others, letters, name, order, sky, count, mic, signal });
    fx('star');
    bar.add();
    if (letters) {
      const gift = h('div', { class: 'reveal' }, art(t.art), h('b', { lang: 'en' }, t.L));
      sky.append(gift);
      await say(`for-${t.id}`, signal);
      await wait(500, signal);
      gift.remove();
    } else await say([one(['yes-1', 'yes-2', 'yes-5']), `itc-${t.id}`], signal);
  }
  finish();
}

function round({ t, others, letters, name, order, sky, count, mic, signal }) {
  return new Promise((resolve, reject) => {
    const ac = new AbortController();
    const live = new Set();
    let popped = 0, born = 0, timer = 0, raf = 0, last = performance.now(), lastLane = -1;
    const stop = () => { ac.abort(); clearTimeout(timer); cancelAnimationFrame(raf); };
    signal.addEventListener('abort', () => { stop(); reject(aborted()); }, { signal: ac.signal });
    const speak = (ids) => say(ids, ac.signal).catch(() => {});
    // 외치기: 말할 때마다 하나씩, "red red red"는 세 개를 한꺼번에
    const shout = async () => {
      const answers = [t, ...others].map((x) => (letters ? { id: x.id, en: x.L, hear: [x.id, x.word], alone: SOUNDS_LIKE[x.id] } : { id: x.id, en: x.id, hear: x.hear }));
      let misses = 0;
      await say(order, ac.signal);
      for (;;) {
        const r = await takeTurn({ mic, answers, signal: ac.signal });
        if (r.changed) continue;
        const other = r.match && r.match.id !== t.id && [...live].find((b) => b.t.id === r.match.id && b.y > 0);
        if (other) { bump(other.el.firstElementChild, 'shake'); fx('boing'); await say(letters ? `l-${other.t.id}` : `c-${other.t.id}`, ac.signal); await say(name, ac.signal); continue; }
        const right = r.match?.id === t.id;
        // 소리는 냈는데 못 알아들었을 때도 두 번째에는 터집니다
        if (!right && r.by === 'voice' && !r.blob && ++misses % (r.heard ? 2 : 3)) { await say(r.heard ? name : order, ac.signal); continue; }
        misses = 0;
        const times = right ? Math.max(1, normalize(r.text).split(' ').filter((w) => w === normalize(letters ? t.L : t.id)).length) : 1;
        for (let k = 0; k < times; k++) { await popOne(); await wait(260, ac.signal); }
        await say(name, ac.signal);
      }
    };
    const popOne = async () => {
      const H = sky.clientHeight;
      for (;;) { // 화면에 충분히 올라온 정답 풍선이 생길 때까지 잠깐 기다립니다
        const b = [...live].filter((x) => x.t === t && x.y < H - x.el.offsetHeight * 0.7).sort((p, q) => p.y - q.y)[0];
        if (b) { hit(b); return; }
        await wait(120, ac.signal);
      }
    };
    if (auto()) shout().catch(() => {});
    else (async () => {
      await say(order, ac.signal);
      for (;;) { await wait(8000, ac.signal); await say(order, ac.signal); }
    })().catch(() => {});

    const spawn = () => {
      const w = sky.clientWidth, H = sky.clientHeight;
      const size = Math.max(96, Math.min(150, Math.min(w, H) * 0.24));
      // 화면에 정답 풍선이 늘 한 개는 떠 있게
      const hits = [...live].filter((b) => b.t === t).length;
      const what = auto() && born < 4 ? (born % 2 ? one(others) : t) : hits === 0 && born > 0 || Math.random() < 0.42 ? t : one(others);
      const c = letters ? one(COLORS) : what;
      const lanes = Math.max(3, Math.floor(w / size));
      // 바로 앞 풍선과 겹치지 않는 줄만 고릅니다
      const free = Array.from({ length: lanes }, (_, i) => i)
        .filter((i) => i !== lastLane && !(auto() && Math.abs((i + 0.5) / lanes - 0.5) * w < size * 0.9) && // 가운데 마이크 뒤로 숨지 않게
           ![...live].some((b) => b.lane === i && b.y > H - size * 1.25));
      if (!free.length) { timer = setTimeout(spawn, 250); return; }
      const lane = lastLane = one(free);
      const x = (lane + 0.5) * (w / lanes) - size / 2;
      const el = h('button', { class: 'balloon', 'aria-label': letters ? what.L : what.ko, style: { width: `${size}px` }, html: balloonSvg(c) });
      if (letters) el.append(h('b', { lang: 'en' }, what.L));
      const b = { t: what, el, lane, x, y: auto() && born < 4 ? H * (0.42 + born * 0.13) : H + 10, // 큰 화면에서는 처음부터 몇 개 떠 있게
        v: H / (auto() ? 14 : calm() ? 13 : 9.5), sway: Math.random() * 6 };
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); hit(b); });
      el.addEventListener('click', (e) => { if (e.detail === 0) hit(b); }); // 키보드
      sky.append(el);
      live.add(b);
      born++;
      timer = setTimeout(spawn, auto() && born < 4 ? 120 : live.size > 7 ? 1500 : 850);
    };
    const hit = (b) => {
      if (ac.signal.aborted || !live.has(b)) return;
      hush();
      if (b.t !== t) { fx('boing'); bump(b.el.firstElementChild, 'shake'); speak(letters ? `l-${b.t.id}` : `c-${b.t.id}`); return; }
      live.delete(b);
      fx('pop');
      burst(b);
      count.children[popped++]?.classList.add('on');
      if (popped < NEED) { if (!auto()) speak(name); return; }
      stop();
      for (const o of live) { o.el.classList.add('away'); setTimeout(() => o.el.remove(), 600); }
      resolve();
    };
    const burst = (b) => {
      b.el.classList.add('burst');
      setTimeout(() => b.el.remove(), 260);
    };
    const step = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      for (const b of live) {
        b.y -= b.v * dt;
        b.el.style.transform = `translate(${b.x + Math.sin(now / 900 + b.sway) * 9}px, ${b.y}px)`;
        if (b.y < -b.el.offsetHeight) { live.delete(b); b.el.remove(); }
      }
      raf = requestAnimationFrame(step);
    };
    spawn();
    raf = requestAnimationFrame(step);
  });
}
