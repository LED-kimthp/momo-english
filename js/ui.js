// 화면을 만드는 작은 도구들
export const asset = (path) => globalThis.__PACK__?.[path] ?? path;

export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null && x !== false));
  return el;
}

export const art = (name, cls = '', alt = '') =>
  h('img', { class: `art ${cls}`, src: asset(`art/${name}.svg`), alt, draggable: 'false' });

// 문장 그림: 개수를 말하는 문장은 그만큼 보여 줍니다
export const picture = (s, cls = '') => (s.n > 1 ? h('span', { class: `flock n${s.n} ${cls}` }, Array.from({ length: s.n }, () => art(s.art))) : art(s.art, cls, s.ko));
export const aborted = () => new DOMException('stopped', 'AbortError');

export function wait(ms, signal) {
  return new Promise((ok, no) => {
    if (signal?.aborted) return no(aborted());
    const t = setTimeout(() => { signal?.removeEventListener('abort', stop); ok(); }, ms);
    const stop = () => { clearTimeout(t); no(aborted()); };
    signal?.addEventListener('abort', stop, { once: true });
  });
}

export function tapped(el, signal) {
  return new Promise((ok, no) => {
    if (signal?.aborted) return no(aborted());
    el.addEventListener('click', ok, { once: true, signal });
    signal?.addEventListener('abort', () => no(aborted()), { once: true });
  });
}

export const rand = (n) => Math.floor(Math.random() * n);
export const one = (list) => list[rand(list.length)];
export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const some = (list, n) => shuffle(list).slice(0, n);

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// 한 번 재생하고 사라지는 CSS 움직임
export function bump(el, name) {
  el.classList.remove(name);
  void el.offsetWidth;
  el.classList.add(name);
  el.addEventListener('animationend', (e) => { if (e.target === el) el.classList.remove(name); }, { once: true });
}

const PAPER = ['#F8312F', '#FF822D', '#FCD53F', '#1DBF69', '#1E9BF0', '#8D65C5', '#FF87B7'];
export function confetti(root, n = 46) {
  if (calm()) return;
  const box = h('div', { class: 'confetti', 'aria-hidden': 'true' });
  for (let i = 0; i < n; i++) {
    box.append(h('i', { style: {
      left: `${rand(100)}%`, background: PAPER[i % PAPER.length],
      '--dx': `${rand(160) - 80}px`, '--spin': `${rand(900) - 450}deg`,
      '--t': `${1.6 + Math.random() * 1.6}s`, '--d': `${Math.random() * 0.5}s`,
      'border-radius': i % 3 ? '3px' : '50%',
    } }));
  }
  root.append(box);
  setTimeout(() => box.remove(), 4200);
}

const STAR = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3.5c1.3 0 2.3.8 2.9 2l3.5 7.3 8 1.1c2.8.4 3.9 3.7 1.9 5.7l-5.8 5.7 1.4 8c.4 2.7-2.4 4.7-4.8 3.4L20 32.9l-7.1 3.8c-2.4 1.3-5.2-.7-4.8-3.4l1.4-8-5.8-5.7c-2-2-.9-5.3 1.9-5.7l8-1.1 3.5-7.3c.6-1.2 1.6-2 2.9-2z"/></svg>';

const HOME = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 5 4.5 18.2c-1 .9-.4 2.6 1 2.6H8v11.7C8 34 9 35 10.500 35H16v-8.500a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2V35h5.500c1.500 0 2.500-1 2.500-2.500V20.800h2.500c1.400 0 2-1.700 1-2.600z" fill="currentColor"/></svg>';

// 놀이 화면 위쪽: 집으로 단추 + 별 다섯 개
export function topBar(total, onHome, side) {
  const stars = Array.from({ length: total }, () => h('span', { class: 'star', html: STAR }));
  const row = h('div', { class: 'stars', role: 'img', 'aria-label': `별 ${total}개 중 0개` }, stars);
  let n = 0;
  return {
    el: h('header', { class: 'top' },
      h('button', { class: 'round home', 'aria-label': '집으로', html: HOME, onclick: onHome }), row, side),
    add() {
      if (n >= total) return;
      stars[n++].classList.add('on');
      row.setAttribute('aria-label', `별 ${total}개 중 ${n}개`);
    },
  };
}
export const ICON = { STAR, HOME };
