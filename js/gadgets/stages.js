// 무대 장치 1: 목소리 극장, 되감기, 로켓, 손전등. 말할 때마다 다른 상대가 듣습니다.
import { h, aborted, art, calm, shuffle } from '../ui.js';
import { onLevel } from '../audio.js';

const spring = 'cubic-bezier(.3, 1.6, .5, 1)';
export const move = (el, frames, ms, signal, easing = 'ease-in-out') => { // 끝난 모습을 그대로 둡니다
  const a = el.animate(frames, { duration: calm() ? 1 : ms, easing, fill: 'forwards' });
  signal.addEventListener('abort', () => a.cancel(), { once: true });
  return a.finished.then(() => {}, () => { if (signal.aborted) throw aborted(); }); // 집으로 나가면 뒤따르는 소리도 나지 않게
};

// 목소리 극장: 인형이 내 목소리로 말합니다. 다음에는 다른 인형이 생쥐 목소리로, 끝에는 모모가 거인 목소리로
const CAST = ['frog', 'rabbit-face', 'bear', 'duck', 'cat-face', 'monkey-face', 'pig-face', 'lion', 'octopus', 'parrot'];
const dub = {
  id: 'dub', times: 3, sings: () => true, fits: () => true,
  set({ box, momo, signal, s, talk, wait, picture, fx, bump, party }) {
    const [a, b] = shuffle(CAST.filter((x) => x !== s.art)).slice(0, 2).map((p) => h('div', { class: 'doll' }, art(p), h('i')));
    const show = h('div', { class: 'prop' }, picture());
    box.append(h('div', { class: 'curtain l' }), h('div', { class: 'curtain r' }), h('div', { class: 'dolls' }, a, show, b));
    onLevel((v) => { box.style.setProperty('--mouth', v.toFixed(2)); }, signal);
    return {
      wait: async (i) => { [a, b, momo.el][i]?.classList.add('asks'); bump([a, b, show][i], 'hop'); },
      async step(i, { voice, last }) {
        const talker = [a, b, momo.el][i];
        talker.classList.remove('asks');
        fx('boing');
        await talk(voice, ['me', 'mouse', 'giant'][i], talker);
        if (i === 0) { fx('whoosh'); await move(b, [{ transform: 'none' }, { transform: 'rotate(360deg)' }], 600, signal); }
        if (i === 1) { bump(a, 'shake'); bump(show, 'hop'); }
        if (last) {
          for (const x of [a, b, show]) bump(x, 'hop');
          party();
          fx('tada');
          await momo.act('laugh');
        } else await wait(250);
      },
    };
  },
};

const LEFT = ['duck', 'elephant', 'kangaroo', 'whale', 'fish', 'automobile', 'bus', 'fire-engine', 'locomotive', 'zebra', 'bicycle'];
// 되감기: 미끄러져 첨벙! 다시 말하면 거꾸로 감기고, 끝에는 웅덩이가 썰매가 됩니다
const rewind = {
  id: 'rewind', times: 3, sings: (i) => i === 1, fits: (s) => /^(its|itc|said)-/.test(s.id),
  set({ box, momo, signal, s, wait, picture, fx, bump, talk, party }) {
    const hero = h('div', { class: `hero ${LEFT.includes(s.art) ? 'turned' : ''}` }, picture()), pool = h('div', { class: 'pool' }), arrow = h('div', { class: 'back-arrow', hidden: true, html: '<svg viewBox="0 0 120 100" aria-hidden="true"><path d="M104 78A46 46 0 1 0 24 58" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round"/><path d="M4 44l20 30 26-24z" fill="#fff"/></svg>' });
    const drops = h('div', { class: 'drops-up' }, Array.from({ length: 7 }, (_, i) => h('i', { style: { '--a': `${-78 + i * 26}deg`, '--i': i } })));
    box.append(h('div', { class: 'slope' }), pool, drops, hero, arrow);
    const slide = [{ transform: 'translate(0, 0) rotate(0)' }, { transform: 'translate(calc(var(--u) * 34), calc(var(--u) * 14)) rotate(-10deg)', offset: 0.6 }, { transform: 'translate(calc(var(--u) * 60), calc(var(--u) * 22)) rotate(8deg)' }];
    return {
      wait: async (i) => { if (i === 1) { arrow.hidden = false; bump(arrow, 'hop'); } else bump(hero.firstElementChild, 'hop'); },
      async step(i, { voice, last }) {
        arrow.hidden = true;
        if (i === 0 || i === 2) {
          fx('whoosh');
          await move(hero, slide, 1000, signal, 'cubic-bezier(.5, 0, .8, .6)');
          fx('pop');
          drops.classList.add('up');
          bump(pool, 'squish');
        } else {
          await talk(voice, 'cave');
          fx('boing');
          drops.classList.remove('up');
          await move(hero, [...slide].reverse(), 1200, signal);
        }
        if (last) { // 웅덩이를 썰매처럼 타고 쌩!
          if (i === 1) await move(hero, slide, 700, signal);
          await wait(300);
          fx('tada');
          pool.classList.add('sled');
          party();
          await Promise.all([move(pool, [{ transform: 'none' }, { transform: 'translateX(-9%)', offset: 0.2 }, { transform: 'translateX(140%) rotate(-6deg)' }], 1100, signal, 'ease-in'), move(hero, [slide.at(-1), { transform: 'translate(calc(var(--u) * 170), calc(var(--u) * 10)) rotate(20deg)' }], 1100, signal, 'ease-in'), momo.act('jump')]);
        } else await wait(300);
      },
    };
  },
};

// 로켓: 하나 둘 셋 하고 말하면 불이 붙고, 다시 말하면 날개가 펴지고, 끝에는 달에 닿아 문이 열립니다
const rocket = {
  id: 'rocket', times: 3, sings: (i) => i === 1, fits: () => true,
  set({ box, momo, signal, wait, picture, fx, bump, talk, party }) {
    const ship = h('div', { class: 'ship' }, art('rocket'), h('i', { class: 'fire' })), moon = h('div', { class: 'moon' }, h('div', { class: 'port' }, picture()));
    const sky = h('div', { class: 'climb' }, moon, ...[18, 38, 60, 80].map((x, i) => h('div', { class: 'puff', style: { left: `${x}%`, top: `${[34, 62, 44, 70][i]}%` } }, art('cloud'))));
    box.append(sky, ship);
    const up = (i) => ['translate(0, 0)', 'translateY(calc(var(--u) * -7))', 'translateY(calc(var(--u) * -15))', 'translate(calc(var(--u) * -25), calc(var(--u) * -20)) scale(.8)'][i];
    return {
      wait: async (i) => { ship.classList.add('ready'); if (i) bump(ship.firstElementChild, 'shake'); },
      async step(i, { voice, last }) {
        ship.classList.replace('ready', 'burning');
        fx('whoosh');
        sky.style.setProperty('--fall', last ? 1 : (i + 1) / 3);
        await Promise.all([move(ship, [{ transform: up(i) }, { transform: `${up(i)} translateY(calc(var(--u) * 2))`, offset: 0.2 }, { transform: last ? up(3) : up(i + 1) }], 1200, signal), voice && i === 1 && talk(voice, 'cave')]);
        if (i === 0) ship.classList.add('winged');
        if (last) {
          fx('tada');
          moon.classList.add('open');
          party();
          await momo.act('cheer');
        } else { ship.classList.remove('burning'); await wait(200); }
      },
    };
  },
};

// 손전등 탐정: 저녁 정원에서 손으로 빛을 움직여 찾고, 무엇인지 알려 줍니다. 손이 안 보이면 빛이 스스로 찾아갑니다
const SPOTS = [[24, 58], [73, 46], [48, 66]];
const torch = {
  id: 'torch', times: 3, sees: true, fits: (s) => s.id.startsWith('its-'),
  set({ box, momo, signal, wait, picture, fx, bump, eyes, party }) {
    const hid = h('div', { class: 'hid' }, picture()), night = h('div', { class: 'dusk' }), twinkle = h('div', { class: 'eyes-2' }, h('i'), h('i'));
    const bush = (x, y, k) => h('div', { class: 'bush', style: { left: `${x}%`, top: `${y}%`, '--k': k } }, art('deciduous-tree'));
    box.append(...[[8, 40, 1.2], [33, 52, 0.9], [60, 38, 1.1], [86, 50, 1.25]].map((b) => bush(...b)), hid, night, twinkle);
    let to = [50, 30], at = [50, 30], stop = false, found = false;
    const place = (el, [x, y]) => { el.style.left = `${x}%`; el.style.top = `${y}%`; };
    (function shine() { // 빛은 손을 따라가고, 손이 없으면 반짝이는 눈 쪽으로 천천히
      if (signal.aborted || stop || !night.isConnected) { if (!night.isConnected && !signal.aborted && !stop) requestAnimationFrame(shine); return; }
      const r = box.getBoundingClientRect(), hand = !found && eyes?.hands()[0];
      const goal = hand ? [((hand.x - r.left) / r.width) * 100, ((hand.y - r.top) / r.height) * 100] : to;
      at = at.map((v, k) => v + (goal[k] - v) * (hand ? 0.25 : 0.035));
      night.style.setProperty('--x', `${at[0].toFixed(1)}%`);
      night.style.setProperty('--y', `${at[1].toFixed(1)}%`);
      requestAnimationFrame(shine);
    })();
    return {
      async wait(i) {
        found = false;
        hid.classList.remove('seen');
        place(hid, SPOTS[i]); place(twinkle, SPOTS[i]);
        twinkle.hidden = false;
        fx('tap');
        to = SPOTS[i];
        for (let t = 0; t < 2600 && Math.hypot(at[0] - to[0], at[1] - to[1]) > 9; t += 100) await wait(100); // 빛이 닿을 때까지 (길어야 2.6초)
        found = true;
        twinkle.hidden = true;
        hid.classList.add('seen');
        bump(hid.firstElementChild, 'hop');
        momo.act('surprise').catch(() => {});
        fx('star');
      },
      async step(i, { last }) {
        fx('boing');
        if (!last) { await move(hid.firstElementChild, [{ transform: 'none' }, { transform: 'translateY(-60%) rotate(12deg)', offset: 0.5 }, { transform: 'translateY(40%) scale(.2)' }], 700, signal); hid.classList.remove('seen'); hid.firstElementChild.getAnimations().forEach((a) => a.cancel()); return; }
        stop = true; // 불이 환하게 켜지고 모두 만납니다
        night.classList.add('day');
        fx('tada');
        party();
        await Promise.all([move(hid, [{ transform: 'translate(-50%, -50%)' }, { transform: 'translate(-50%, -50%) scale(1.7)' }], 700, signal, spring), momo.act('jump')]);
      },
    };
  },
};

export const STAGES = [dub, rewind, rocket, torch];
