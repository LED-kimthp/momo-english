// 스티커 나라: 모은 스티커를 끌어서 놓고, 누르면 영어로 말해 줍니다.
import { h, art, bump, ICON, wait } from './ui.js';
import { WORDS, word } from './content.js';
import { state, save, practice } from './store.js';
import { say, preload } from './audio.js';

const SPOT = { // 테마마다 처음 놓이는 자리
  animals: [0.06, 0.94, 0.62, 0.9], food: [0.06, 0.94, 0.7, 0.94], go: [0.06, 0.94, 0.5, 0.72], sky: [0.06, 0.94, 0.1, 0.34],
};
const AT = { airplane: [0.2, 0.8, 0.1, 0.3], rocket: [0.2, 0.8, 0.1, 0.3], flower: [0.05, 0.95, 0.6, 0.9], tree: [0.05, 0.95, 0.46, 0.6], snowman: [0.1, 0.9, 0.55, 0.85] };

export const total = WORDS.length;
export const artOf = (id) => word(id)?.art ?? 'star';

export function newSticker() {
  const left = WORDS.filter((w) => !state.stickers.some((s) => s.id === w.id));
  if (!left.length) return null;
  const [w] = practice(left, 1);
  const [x0, x1, y0, y1] = AT[w.id] || SPOT[w.theme];
  // 다른 스티커와 가장 덜 겹치는 자리 찾기
  let best = null;
  for (let i = 0; i < 24; i++) {
    const p = { x: x0 + Math.random() * (x1 - x0), y: y0 + Math.random() * (y1 - y0) };
    const d = Math.min(1, ...state.stickers.map((s) => Math.hypot(s.x - p.x, s.y - p.y)));
    if (!best || d > best.d) best = { ...p, d };
  }
  state.stickers.push({ id: w.id, x: best.x, y: best.y });
  save();
  return w;
}

export async function play(root, { signal, home }) {
  const land = h('div', { class: 'land' });
  const n = state.stickers.length;
  root.append(
    h('header', { class: 'top' },
      h('button', { class: 'round home', 'aria-label': '집으로', html: ICON.HOME, onclick: home }),
      h('p', { class: 'tally' }, `${n} / ${total}`)),
    h('div', { class: 'scene stickers' }, land,
      n === 0 && h('p', { class: 'empty-note' }, '놀이를 끝내면 여기에 스티커가 생겨요!')));
  preload(state.stickers.map((s) => `its-${s.id}`));
  land.style.setProperty('--many', n > 24 ? 0.72 : n > 12 ? 0.85 : 1);

  for (const s of state.stickers) {
    const w = word(s.id);
    if (!w) continue;
    const el = h('button', { class: 'sticker', 'aria-label': w.ko }, art(w.art));
    const put = () => { el.style.left = `${s.x * 100}%`; el.style.top = `${s.y * 100}%`; el.style.zIndex = Math.round(s.y * 100); };
    put();
    let from = null;
    el.addEventListener('pointerdown', (e) => {
      from = { x: e.clientX, y: e.clientY, sx: s.x, sy: s.y, moved: false };
      el.setPointerCapture(e.pointerId);
      el.classList.add('held');
    });
    el.addEventListener('pointermove', (e) => {
      if (!from) return;
      const dx = e.clientX - from.x, dy = e.clientY - from.y;
      if (Math.hypot(dx, dy) > 10) from.moved = true;
      if (!from.moved) return;
      const r = land.getBoundingClientRect();
      s.x = Math.min(0.96, Math.max(0.04, from.sx + dx / r.width));
      s.y = Math.min(0.95, Math.max(0.06, from.sy + dy / r.height));
      put();
    });
    const up = () => { if (from?.moved) { el.dataset.moved = '1'; save(); } from = null; el.classList.remove('held'); };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('click', () => {
      if (el.dataset.moved) { delete el.dataset.moved; return; }
      bump(el.firstElementChild, 'hop');
      say(`its-${w.id}`, signal).catch(() => {});
    });
    land.append(el);
  }
  await say('go-stickers', signal);
  await wait(0, signal);
}
