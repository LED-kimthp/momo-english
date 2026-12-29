// 무대 장치 2: 배달, 달 그림책, 따라쟁이 개구리, 기차, 엘리베이터, 거울. 말할 때마다 어딘가로 갑니다.
import { h, art, calm, shuffle } from '../ui.js';
import { move } from './stages.js';

const FRIENDS = ['bear', 'rabbit-face', 'cat-face', 'monkey-face', 'pig-face', 'cow-face', 'elephant', 'duck', 'lion', 'zebra', 'kangaroo'];
const others = (s, n) => shuffle(FRIENDS.filter((x) => x !== s.art)).slice(0, n);
const thing = (s) => /^(its|itc|want|n|said)-/.test(s.id); // 무엇인가를 말하는 문장이라야 싣거나 손에 올릴 수 있습니다
const at = (x, y, r = 0, s = 1) => `translate(calc(var(--u) * ${x}), calc(var(--u) * ${y})) rotate(${r}deg) scale(${s})`;

// 배달: 창구에 주문하면 음식이 나오고, 차에 말하면 싣고 달리고, 끝에는 상자가 활짝 펴져 잔칫상이 됩니다
const order = {
  id: 'order', times: 3, fits: (s) => /^want-/.test(s.id),
  set({ box, momo, signal, wait, picture, fx, bump, party }) {
    const food = h('div', { class: 'food' }, picture()), hatch = h('div', { class: 'hatch' }, h('i', { class: 'awning' }), h('i', { class: 'shutter' }), food);
    const car = h('div', { class: 'car' }, art('automobile'), h('div', { class: 'crate' }, h('i'), h('i')));
    const guests = h('div', { class: 'guests' }, [...others({ art: '' }, 2), 'octopus'].map((p) => art(p)));
    box.append(h('div', { class: 'road' }), hatch, guests, car);
    return {
      wait: async (i) => { if (i === 0) bump(hatch, 'shake'); if (i === 1) { fx('whoosh'); await move(car, [{ transform: at(-90, 0) }, { transform: 'none' }], 800, signal, 'ease-out'); } if (i === 2) bump(guests, 'hop'); },
      async step(i, { last }) {
        if (i === 0) {
          fx('boing');
          hatch.classList.add('open');
          await move(food, [{ transform: at(0, 6, 0, 0.3) }, { transform: at(0, -1, 0, 1.15), offset: 0.7 }, { transform: 'none' }], 700, signal);
        } else if (i === 1) {
          fx('tap');
          await move(food, [{ transform: 'none' }, { transform: at(12, -16, 20, 0.9), offset: 0.5 }, { transform: at(24, 6, 0, 0.5) }], 700, signal);
          food.style.visibility = 'hidden';
          car.classList.add('full');
          fx('whoosh');
          await move(car, [{ transform: 'none' }, { transform: at(-3, 0, 2), offset: 0.15 }, { transform: at(34, 0) }], 1100, signal, 'ease-in-out');
        }
        if (last) {
          await wait(200);
          guests.classList.add('feast');
          guests.replaceChildren(...[...guests.children].flatMap((g) => [g, picture('dish')]));
          fx('tada');
          party();
          fx('munch');
          await momo.act('munch');
        } else await wait(250);
      },
    };
  },
};

// 달 그림책(조용한 무대): 창밖에서, 연못에서, 이불 무늬에서 같은 것을 또 찾습니다
const story = {
  id: 'story', times: 3, fits: (s) => /^its-/.test(s.id),
  set({ box, momo, signal, wait, picture, fx, bump }) {
    const pages = [
      h('div', { class: 'page window' }, picture(), h('i', { class: 'fog a' }), h('i', { class: 'fog b' })),
      h('div', { class: 'page pond' }, picture('mirrored'), h('i', { class: 'ripple' }), h('i', { class: 'ripple two' })),
      h('div', { class: 'page quilt' }, art(others({ art: 'bear' }, 1)[0], 'sleeper'), h('div', { class: 'cover-up' }, Array.from({ length: 6 }, () => picture()))),
    ];
    const book = h('div', { class: 'storybook' }, pages);
    box.append(book);
    return {
      wait: async (i) => { pages.forEach((p, k) => p.classList.toggle('now', k === i)); if (i) fx('whoosh'); await wait(350); },
      async step(i, { last }) {
        pages[i].classList.add('found');
        bump(pages[i].firstElementChild, 'hop');
        await wait(900);
        if (!last) return;
        if (i !== 2) { pages.forEach((p, k) => p.classList.toggle('now', k === 2)); pages[2].classList.add('found'); fx('whoosh'); }
        await Promise.all([move(book, [{ transform: 'none' }, { transform: 'scale(.82)' }], 1200, signal), momo.act('sleepy')]);
      },
    };
  },
};

// 따라쟁이 개구리: "Can you jump?" 하고 물으면 개구리가 몸으로 대답하고, 카메라가 있으면 아이가 움직인 만큼 크게 뜁니다
const TRICK = { jump: [0, -26, 0], dance: [-9, -3, 9], fly: [0, -34, 26] };
const copycat = {
  id: 'copycat', times: 3, sees: true, fits: (s) => /^ask-(jump|dance|fly)$/.test(s.id),
  set({ box, momo, signal, s, wait, fx, bump, eyes, party }) {
    const kind = s.id.slice(4), [x0, y, x1] = TRICK[kind], act = `${kind}1`;
    const cast = ['frog', ...others({ art: 'frog' }, 1)].map((p, i) => h('div', { class: `jumper j${i}` }, art(p)));
    const seesaw = h('div', { class: 'seesaw' }), wave = h('div', { class: 'wave' });
    box.append(seesaw, wave, ...cast);
    let big = 0.8; // 아이가 움직인 만큼
    const feel = setInterval(() => { const m = eyes?.moving() || 0; big = Math.max(big * 0.985, Math.min(1.5, 0.7 + m * 5)); wave.style.setProperty('--m', Math.min(1, m * 5).toFixed(2)); }, 100);
    signal.addEventListener('abort', () => clearInterval(feel), { once: true });
    const hop = async (el, k) => { fx('boing'); await move(el, [{ transform: 'none' }, { transform: at(x0 * k, y * k * 0.7, -8), offset: 0.3 }, { transform: at(x1 * k * 0.6, y * k, 8), offset: 0.6 }, { transform: 'none' }], 620, signal); bump(el.firstElementChild, 'squish'); };
    return {
      wait: async (i) => { bump(cast[i === 1 ? 1 : 0].firstElementChild, 'shake'); },
      async step(i, { last }) {
        const el = cast[i === 1 ? 1 : 0];
        await hop(el, i ? big : 0.8);
        await hop(el, i ? big * 1.1 : 0.9);
        if (!last) return;
        clearInterval(feel);
        fx('tada');
        party();
        await Promise.all([hop(cast[0], 1.2), hop(cast[1], 1.2), momo.act(kind)]);
        await wait(100);
      },
    };
  },
};

// 기차: 칸이 붙고, 손님이 타고, 칙칙폭폭 떠납니다
const train = {
  id: 'train', times: 3, fits: thing,
  set({ box, momo, signal, wait, picture, fx, bump, party }) {
    const engine = h('div', { class: 'engine' }, art('locomotive')), wagon = h('div', { class: 'wagon' }, h('div', { class: 'load' }), h('i'), h('i'));
    const rail = h('div', { class: 'cars' }, engine, wagon), hill = h('div', { class: 'rails' });
    const riders = others({ art: '' }, 2).map((p) => art(p, 'rider'));
    const cargo = h('div', { class: 'cargo' }, picture());
    box.append(hill, rail, h('div', { class: 'platform' }, cargo, riders));
    const load = wagon.firstElementChild;
    const hopOn = async (el) => { const from = el.getBoundingClientRect(); load.append(el); const to = el.getBoundingClientRect(); fx('boing'); await move(el, [{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)` }, { transform: `translate(${(from.left - to.left) / 2}px, ${(from.top - to.top) / 2 - 120}px)`, offset: 0.5 }, { transform: 'none' }], 650, signal); };
    return {
      wait: async (i) => { bump(i === 0 ? cargo : i === 1 ? riders[0].parentElement : engine, 'hop'); },
      async step(i, { last }) {
        if (i === 0) await hopOn(cargo);
        if (i === 1) for (const r of riders) await hopOn(r);
        if (last) {
          fx('tada');
          rail.classList.add('chug');
          party();
          momo.act('wave').catch(() => {});
          await move(rail, [{ transform: 'none' }, { transform: 'translateX(-4%)', offset: 0.2 }, { transform: 'translateX(130%)' }], 1900, signal, 'ease-in');
        } else await wait(200);
      },
    };
  },
};

// 엘리베이터: 문이 열릴 때마다 다른 층, 다른 친구. 친구가 내 목소리를 따라 합니다
const lift = {
  id: 'lift', times: 3, sings: (i, n) => i < n - 1, fits: () => true,
  set({ box, momo, signal, talk, wait, picture, fx, bump, party }) {
    const guests = others({ art: '' }, 2), cabin = h('div', { class: 'cabin' }), num = h('b', { class: 'floor-no', lang: 'en' }, '1');
    const frame = h('div', { class: 'lift' }, h('div', { class: 'dial' }, num, h('i')), cabin, h('i', { class: 'gate l' }), h('i', { class: 'gate r' }));
    box.append(frame);
    const fill = (i, last) => cabin.replaceChildren(...(last ? [art(guests[0]), picture('main'), art(guests[1])] : [art(guests[i])]));
    return {
      async wait(i) { if (!i) { bump(frame, 'shake'); return; } fx('tap'); frame.classList.remove('open'); await wait(420); frame.classList.add('moving'); num.textContent = i + 1; bump(num, 'hop'); await wait(500); frame.classList.remove('moving'); },
      async step(i, { voice, last }) {
        fill(i, last);
        fx('star');
        frame.classList.add('open');
        await wait(420);
        if (last) { fx('tada'); party(); for (const el of cabin.children) bump(el, 'hop'); await momo.act('peek'); return; }
        await talk(voice, i ? 'robot' : 'mouse', cabin.firstElementChild);
        bump(cabin.firstElementChild, 'hop');
        await wait(350);
      },
    };
  },
};

// 거울(카메라가 있을 때만): 말하면 그것이 내 손 위에 내려앉습니다. 화면은 저장하지 않습니다
const mirror = {
  id: 'mirror', times: 3, sees: true, fits: (s, { camera }) => camera && thing(s),
  set({ box, momo, signal, wait, picture, fx, bump, eyes, party }) {
    const glass = h('div', { class: 'glass' }, eyes.video), pets = [];
    box.append(glass);
    let on = true;
    (function follow(t) { // 손이 보이면 손 위로, 안 보이면 화면 안에서 둥실둥실
      if (!on || signal.aborted) return;
      const r = glass.getBoundingClientRect(), hands = eyes.hands();
      if (r.width) pets.forEach((p, i) => {
        const hand = hands.length ? hands[i % hands.length] : null, k = i - (pets.length - 1) / 2;
        const goal = hand ? [hand.x - r.left + (hands.length > 1 ? 0 : k * r.width * 0.14), hand.y - r.top - r.height * 0.06] : [r.width * (0.5 + k * 0.24) + Math.sin((t || 0) / 700 + i) * r.width * 0.03, r.height * 0.45 + Math.cos((t || 0) / 600 + i * 2) * r.height * 0.05];
        p.at = p.at ? p.at.map((v, j) => v + (goal[j] - v) * 0.16) : [goal[0], -r.height * 0.2];
        p.el.style.transform = `translate(${p.at[0].toFixed(1)}px, ${p.at[1].toFixed(1)}px) translate(-50%, -50%)`;
      });
      requestAnimationFrame(follow);
    })();
    const land = (cls = '') => { const el = h('div', { class: `pet ${cls}` }, picture()); glass.append(el); pets.push({ el }); fx('boing'); bump(el.firstElementChild, 'hop'); };
    return {
      wait: async () => { bump(glass, 'hop'); },
      async step(i, { last }) {
        land(i ? 'more' : '');
        await wait(i ? 500 : 900);
        if (last) {
          land('more');
          fx('tada');
          for (let k = 0; k < 14 && !calm(); k++) { const d = h('i', { class: 'fall', style: { '--x': `${(k * 37) % 100}%`, '--d': `${(k % 7) * 0.12}s` } }, picture()); glass.append(d); }
          party();
          await momo.act('proud');
          on = false;
        }
      },
      close() { on = false; },
    };
  },
};

export const TRIPS = [order, story, copycat, train, lift, mirror];
