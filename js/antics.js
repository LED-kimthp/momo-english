// 그림의 장난: 문장을 말하면 카드 속 그림이 튀어나와 할 때마다 다른 짓을 하고 돌아갑니다. 1.5초쯤, 기다리지 않아도 됩니다.
import { calm, h, one, rand, shuffle } from './ui.js';
import { fx } from './audio.js';

const T = (x, y, r = 0, s = 1, sy = s) => ({ transform: `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s}, ${sy})` });
// w: 화면 너비, t: 화면 높이, u: 그림 크기 → [움직임, 걸리는 시간, [[몇 ms 뒤, 소리], ...]]
const ANTICS = {
  bounce: (w, t, u) => [[T(0, 0), T(-w * .16, -t * .3, -20), T(-w * .3, t * .1, -40, 1.1, .8), T(-w * .1, -t * .34, 30), T(w * .16, t * .1, 60, 1.1, .8), T(w * .1, -t * .2, 20), T(0, 0)], 1700, [[0, 'spring'], [560, 'boing'], [1130, 'boing'], [1650, 'thud']]],
  rocket: (w, t) => [[T(0, 0), T(0, 14, 0, 1.15, .8), T(0, -t * 1.1, 0, .9, 1.2), T(0, -t * 1.1, 180, .9, 1.2), T(0, 0, 360, 1.1, .85), T(0, 0, 360)], 1700, [[0, 'shrink'], [260, 'rocket'], [1000, 'down'], [1350, 'bang']]],
  giant: () => [[T(0, 0), T(0, 0, -6, 1.6), T(0, 0, 6, 2.2), T(0, 0, -8, 3), T(0, 0, 0, .3), T(0, 0, 0, 1.2), T(0, 0)], 1500, [[0, 'grow'], [800, 'bang'], [1000, 'spring']]],
  roll: (w) => [[T(0, 0), T(w * .3, 0, 360), T(w * .3, 0, 360, .8, 1.15), T(-w * .3, 0, -540), T(-w * .3, 0, -540, .8, 1.15), T(0, 0, 0)], 1800, [[0, 'roll'], [360, 'boing'], [760, 'roll'], [1080, 'boing']]],
  tiny: (w, t, u) => [[T(0, 0), T(0, u * .3, 0, .25), T(w * .12, u * .3, 0, .25), T(w * .06, u * .1, 0, .25), T(-w * .1, u * .3, 0, .25), T(-w * .04, u * .1, 0, .25), T(0, 0, 0, 1.3), T(0, 0)], 1700, [[0, 'shrink'], [300, 'steps'], [900, 'steps'], [1350, 'pop']]],
  spin: () => [[T(0, 0), T(0, -30, 720, .9), T(0, -30, 1440, 1.15), T(0, 0, 1800, 1)], 1400, [[0, 'wind'], [1150, 'tada']]],
  flat: (w, t, u) => [[T(0, 0), T(0, -t * .35), T(0, u * .3, 0, 1.6, .15), T(0, u * .3, 0, 1.6, .15), T(0, u * .3, 0, 1.7, .12), T(0, -20, 0, .8, 1.4), T(0, 0)], 1600, [[0, 'up'], [380, 'squish'], [1100, 'spring']]],
};
let bag = [];

export function antic(pic, id) {
  const face = pic.firstElementChild;
  if (!face || calm()) return;
  if (!id && !bag.length) bag = shuffle([...Object.keys(ANTICS), 'crowd']);
  const name = id || bag.pop(), r = face.getBoundingClientRect(), w = innerWidth, t = innerHeight;
  const copy = () => { const el = h('div', { class: 'antic', style: { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` } }, face.cloneNode(true)); document.body.append(el); return el; };
  const run = (el, frames, duration, delay = 0) => { el.animate(frames, { duration, delay, easing: 'ease-in-out', fill: 'both' }); setTimeout(() => el.remove(), duration + delay + 30); };
  const sound = (ms, id) => setTimeout(() => { if (!document.body.classList.contains('hearing')) fx(id); }, ms);
  if (name === 'crowd') { // 여럿이 되어 사방으로 튀어 나갑니다
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + .3; run(copy(), [T(0, 0, 0, .4), T(Math.cos(a) * w * .2, Math.sin(a) * t * .22 - 40, rand(200) - 100, .6), T(Math.cos(a) * w * .8, Math.sin(a) * t * .9, rand(720) - 360, .5)], 1300, i * 50); }
    sound(0, 'bang');
    for (let i = 1; i < 5; i++) sound(i * 170, one(['pop', 'boing', 'whoosh']));
    return;
  }
  const [frames, ms, sounds] = ANTICS[name](w, t, r.width);
  run(copy(), frames, ms); // 숨기기 전에 베낍니다
  face.style.visibility = 'hidden';
  setTimeout(() => { face.style.visibility = ''; }, ms);
  for (const [at, id] of sounds) sound(at, id);
}
