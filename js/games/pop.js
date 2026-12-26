// 풍선 팡팡: 색깔과 알파벳을 듣고 그 풍선만 터뜨립니다.
import { h, art, topBar, some, one, wait, aborted, bump, calm } from '../ui.js';
import { COLORS, LETTERS } from '../content.js';
import { state } from '../store.js';
import { say, hush, preload, fx } from '../audio.js';

const NEED = 3;
const balloonSvg = (c) => `<svg viewBox="0 0 100 132" aria-hidden="true">
  <path d="M50 108c-6 8 5 12 0 22" stroke="#321B41" stroke-width="2.500" fill="none" opacity=".45"/>
  <path d="M43 109l7-9 7 9z" fill="${c.dark}"/>
  <path d="M50 3c26 0 44 20 44 46 0 28-24 53-44 53S6 77 6 49C6 23 24 3 50 3z" fill="${c.hex}"/>
  <path d="M22 44c0-14 8-24 19-27" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".65"/></svg>`;

export async function play(root, { signal, home, finish }) {
  const letters = state.plays.pop % 2 === 1; // 한 번은 색깔, 한 번은 알파벳
  const targets = some(letters ? LETTERS : COLORS, 4);
  const bar = topBar(4, home);
  const line = h('p', { class: 'line', lang: 'en' });
  const count = h('div', { class: 'need', 'aria-hidden': 'true' });
  const sky = h('div', { class: 'sky' });
  root.append(bar.el, h('div', { class: 'scene pop' }, sky, h('div', { class: 'bubble order' }, line, count)));

  for (const t of targets) {
    const name = letters ? `l-${t.id}` : `c-${t.id}`;
    const order = letters ? `pop-l-${t.id}` : `pop-${t.id}`;
    line.textContent = letters ? `Pop the letter ${t.L}!` : `Pop the ${t.id} balloons!`;
    count.replaceChildren(...Array.from({ length: NEED }, () => h('i', letters ? {} : { style: { '--c': t.hex } })));
    bump(line.parentElement, 'arrive');
    const others = some((letters ? LETTERS : COLORS).filter((x) => x.id !== t.id), letters ? 5 : 4);
    preload([order, name, ...others.map((x) => (letters ? `l-${x.id}` : `c-${x.id}`))]);
    await round({ t, others, letters, name, order, sky, count, signal });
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

function round({ t, others, letters, name, order, sky, count, signal }) {
  return new Promise((resolve, reject) => {
    const ac = new AbortController();
    const live = new Set();
    let popped = 0, born = 0, timer = 0, raf = 0, last = performance.now(), lastLane = -1;
    const stop = () => { ac.abort(); clearTimeout(timer); cancelAnimationFrame(raf); };
    signal.addEventListener('abort', () => { stop(); reject(aborted()); }, { signal: ac.signal });
    const speak = (ids) => say(ids, ac.signal).catch(() => {});
    (async () => {
      await say(order, ac.signal);
      for (;;) { await wait(8000, ac.signal); await say(order, ac.signal); }
    })().catch(() => {});

    const spawn = () => {
      const w = sky.clientWidth, H = sky.clientHeight;
      const size = Math.max(96, Math.min(150, Math.min(w, H) * 0.24));
      // 화면에 정답 풍선이 늘 한 개는 떠 있게
      const hits = [...live].filter((b) => b.t === t).length;
      const what = hits === 0 && born > 0 || Math.random() < 0.42 ? t : one(others);
      const c = letters ? one(COLORS) : what;
      const lanes = Math.max(3, Math.floor(w / size));
      // 바로 앞 풍선과 겹치지 않는 줄만 고릅니다
      const free = Array.from({ length: lanes }, (_, i) => i)
        .filter((i) => i !== lastLane && ![...live].some((b) => b.lane === i && b.y > H - size * 1.25));
      if (!free.length) { timer = setTimeout(spawn, 250); return; }
      const lane = lastLane = one(free);
      const x = (lane + 0.5) * (w / lanes) - size / 2;
      const el = h('button', { class: 'balloon', 'aria-label': letters ? what.L : what.ko, style: { width: `${size}px` }, html: balloonSvg(c) });
      if (letters) el.append(h('b', { lang: 'en' }, what.L));
      const b = { t: what, el, lane, x, y: H + 10, v: H / (calm() ? 13 : 9.5), sway: Math.random() * 6 };
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); hit(b); });
      el.addEventListener('click', (e) => { if (e.detail === 0) hit(b); }); // 키보드
      sky.append(el);
      live.add(b);
      born++;
      timer = setTimeout(spawn, live.size > 7 ? 1500 : 850);
    };
    const hit = (b) => {
      if (ac.signal.aborted || !live.has(b)) return;
      hush();
      if (b.t !== t) { fx('boing'); bump(b.el.firstElementChild, 'shake'); speak(letters ? `l-${b.t.id}` : `c-${b.t.id}`); return; }
      live.delete(b);
      fx('pop');
      burst(b);
      count.children[popped++]?.classList.add('on');
      if (popped < NEED) { speak(name); return; }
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
