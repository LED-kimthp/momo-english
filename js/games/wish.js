// 말하면 뿅: 살아 있는 선물 상자에게 무엇이든 말하면 그것이 튀어나옵니다. 나온 것끼리 만나면 뜻밖의 일이 일어납니다.
//  상자 열기 → 아이마다 하나씩 불러내기(서른두 가지 가운데 아무거나) → 둘이 만남 → 말로 바꾸기, 날씨, 여러 마리 가운데 둘 → 다 함께 "Go, go, go!"
// 무엇을 말했느냐에 따라 무대가 달라지고, 말한 것은 끝까지 남아서 아이 목소리로 제 이름을 말합니다.
import { h, art, one, rand, shuffle } from '../ui.js';
import { openBoard } from '../board.js';
import { SOUNDS, WORDS, sentence, word } from '../content.js';
import { cloud, cut, flower, lite, over, ply, put, row, sun, tree, tuft, wide } from '../paper.js';
import { star } from '../scenery.js';
import { fresh } from '../today.js';

// 무대: 할 때마다 다른 나라에서 놀고, 해와 달을 부르면 하늘이 바뀝니다
const LAND = {
  meadow: ['#BDEBFA', '#DDF6FD', '#A9DF8B', '#6CC97F', '#46B26C', 'round', '#FF87B7'],
  candy: ['#FFD6E8', '#FFEAF3', '#FFB6CF', '#C9A6F2', '#A97FE6', 'tall', '#FFF1A8'],
  beach: ['#A9E7F5', '#D8F7FB', '#5CC5DE', '#FFE2A0', '#F6C874', 'fir', '#FF7F6E'],
  night: ['#2B3270', '#3A4290', '#3F5F9E', '#36568C', '#2B4577', 'fir', '#FFE99A'],
  snow: ['#CFE4F7', '#EAF5FF', '#B9D6EE', '#F3FAFF', '#DCEBF8', 'fir', '#8FC4F2'],
};
const land = (name) => (f) => {
  const [sky, ring, far, hill, floor, kind, bloom] = LAND[name], night = name === 'night';
  const k = 1.6 / (innerWidth / innerHeight), fair = (x, y, inner) => `<g transform="translate(${x} ${y}) scale(${k.toFixed(2)} 1)">${inner}</g>`; // 세운 화면에서도 홀쭉해지지 않게
  const few = (n) => Math.max(2, Math.round(n / Math.max(1, k * .8)));
  return [
    ply('', wide(`<rect x="-200" y="-200" width="2000" height="1400" fill="${sky}"/><circle cx="420" cy="${f - 330}" r="560" fill="${ring}" opacity=".7"/><circle cx="420" cy="${f - 330}" r="330" fill="${lite(ring, night ? .08 : .5)}" opacity=".7"/>`)),
    ply('drift-a', wide(over(night ? row(14, (i) => fair(60 + i * 118, 90 + (i * 137) % 330, star(i % 3 ? 9 : 16, '#FFE99A'))) : row(few(4), (i) => fair(180 + i * 1500 / few(4), 150 + i % 2 * 130, cloud(0, 0, 1 + i % 3 * .3, i % 3)))))),
    ply('far', wide(cut(`M-60 ${f - 90}Q180 ${f - 260} 460 ${f - 130}T960 ${f - 150}T1660 ${f - 170}V1100H-60z`, far, 6))),
    ply('', wide(over(row(few(5), (i) => fair(90 + i * 1500 / few(5), f - 26, tree(0, 0, 1 + i % 2 * .4, kind, lite(floor, night ? .12 : .06))))))),
    ply('', wide(cut(`M-60 ${f - 14}Q400 ${f - 44} 800 ${f - 8}T1660 ${f - 16}V1200H-60z`, hill, 7) + cut(`M-60 ${f + 74}Q500 ${f + 40} 900 ${f + 78}T1660 ${f + 60}V1200H-60z`, floor, 7))),
    ply('sway-a', wide(row(few(9), (i) => fair(70 + i * 1640 / few(9), f + 128, i % 2 ? tuft(0, 0, 1, lite(floor, .18)) : flower(0, 0, .8, bloom))))),
  ];
};
// 살아 있는 상자: 뚜껑이 입입니다
const BOX = '<g class="wish-lid"><path d="M4 74H216V104H4z" fill="#FFD23F"/><path d="M110 74H216V104H110z" fill="#F5B921"/><path d="M96 74H124V104H96z" fill="#F8443F"/><path d="M110 74C80 14 26 18 34 48C40 72 86 76 110 74z" fill="#FF6A63"/><path d="M110 74C140 14 194 18 186 48C180 72 134 76 110 74z" fill="#E8352F"/><circle cx="110" cy="66" r="14" fill="#FFB3AE"/></g>'
  + '<path class="wish-dark" d="M16 100H204V122H16z" fill="#5A2A4E"/><path d="M14 104H206L198 214H22z" fill="#1FB5C6"/><path d="M110 104H206L198 214H110z" fill="#169CB0"/><path d="M97 104H123L122 214H98z" fill="#F8443F"/>'
  + '<g class="wish-eyes"><circle cx="66" cy="146" r="19" fill="#fff"/><circle cx="154" cy="146" r="19" fill="#fff"/><circle class="wish-pupil" cx="66" cy="148" r="9" fill="#321B41"/><circle class="wish-pupil" cx="154" cy="148" r="9" fill="#321B41"/></g><ellipse cx="46" cy="174" rx="12" ry="7" fill="#FF9CBD"/><ellipse cx="174" cy="174" rx="12" ry="7" fill="#FF9CBD"/>';

// 땅에서 땅까지 이어진 둥근 무지개
const BOW = { svg: ['#F8443F', '#FF9A2E', '#FFD23F', '#2FBF71', '#3F8CFF', '#8E63C7'].map((c, i) => `<path d="M${14 + i * 13} 128A${106 - i * 13} ${106 - i * 13} 0 0 1 ${226 - i * 13} 128" fill="none" stroke="${c}" stroke-width="13.500"/>`).join(''), box: [240, 132] };
const look = (w) => (w.id === 'rainbow' ? BOW : w.art);

const WIDE = { elephant: 40, lion: 31, bear: 31, cow: 32, pig: 26, monkey: 25, duck: 19, frog: 19, egg: 15, bus: 36, train: 40, 'fire-truck': 38, airplane: 36, bike: 27, rocket: 27, sun: 26, moon: 24, star: 22, rainbow: 60, flower: 24, tree: 44, cloud: 34, snowman: 29, strawberry: 18, cookie: 18, watermelon: 26 };
const SKY = ['sun', 'moon', 'cloud', 'rainbow'], HEAVY = ['elephant', 'lion', 'bear', 'cow', 'bus', 'train', 'fire-truck', 'watermelon', 'tree'];
const RIDE = { bus: 'honk', car: 'engine', train: 'train', airplane: 'wind', boat: 'splash', bike: 'bell', rocket: 'rocket', 'fire-truck': 'honk' };
const SPOT = [[24, 13], [56, 13], [40, 5], [66, 5], [10, 6]];
const SPELL = ['magic-big', 'magic-small', 'magic-blue', 'magic-frog', 'race-go', 'moves-turn', 'day-night'];
const NUMBER = [[/\b(two|to|too|tu|2)\b/, 2], [/\b(three|tree|free|3)\b/, 3], [/\b(four|for|4)\b/, 4], [/\b(five|fine|5)\b/, 5]];

export async function play(root, { signal, home, finish }) {
  const b = openBoard(root, { signal, home, finish }, 'wish', 5);
  b.preload(['play-wish', 'show-me', 'race-go', 'here-you-are']);
  const home0 = one(['meadow', 'candy', 'beach']);
  let place = home0;
  const go = async (name) => { if (name !== place) { place = name; root.classList.toggle('dark', name === 'night'); await b.paper(land(name)); } };
  await b.paper(land(place));
  const box = b.put({ svg: BOX, box: [220, 220] }, { x: 84, y: 12, w: 34, z: 4, cls: 'wish-box' }), things = [];
  const soft = (p) => p.catch(() => {}); // 기다리지 않는 움직임
  const others = (t) => things.filter((x) => x !== t && !x.sky);
  const quake = (t) => others(t).forEach((x) => b.pop(x.el));
  const lid = (on) => box.classList.toggle('open', on);
  const cry = async (t) => { if (SOUNDS.some((s) => s.id === t.id)) await b.tell(`said-${t.id}`, { from: t.el }); };
  const face = (t, id) => { t.id = id; t.w = word(id); t.el.querySelector('.fig').replaceChildren(art(t.w.art)); };
  const size = (t) => (WIDE[t.id] || 22) * (t.k || 1);
  const grow = (t, k, ms = 600) => { t.k = Math.max(.35, Math.min(2.1, (t.k || 1) * k)); return b.go(t.el, { w: size(t) }, ms, 'cubic-bezier(.3, 1.8, .5, 1)'); };
  const weather = (cls, n = 22) => { const el = h('div', { class: `wish-sky ${cls}` }, Array.from({ length: n }, () => h('i', { style: { left: `${rand(100)}%`, 'animation-delay': `-${rand(190) / 100}s` } }))); b.scene.append(el); return el; };
  const shower = async () => { b.fx('rain', { t: 1.8 }); const el = weather('rain'); others().forEach((t) => b.shake(t.el)); await b.wait(1700); el.remove(); };
  const across = async (el, w, sound, { y = 13, back = true, to } = {}) => { // 화면을 가로질러 나갔다가 반대쪽에서 돌아옵니다
    b.fx(sound, { t: 1.1 });
    await b.go(el, { x: -34, y }, 950, 'ease-in');
    if (!back) return;
    el.style.setProperty('--t', '0s');
    el.style.setProperty('--x', 134);
    await b.wait(120);
    b.fx(sound, { t: 1 });
    await b.go(el, { x: to, y }, 900, 'ease-out');
  };

  // 나오자마자 저마다 하는 짓. 두 번째로 만나도 다르게, 말한 낱말의 생김새와 소리를 살립니다
  const ENTER = {
    elephant: async (t) => { b.fx('thud', { size: 2 }); quake(t); await b.wait(450); },
    lion: async (t) => { b.shake(b.scene); quake(t); await cry(t); },
    frog: (t) => b.hop(t.el, {}, 3, 300),
    rabbit: (t) => b.hop(t.el, { x: t.at[0] + 6 }, 3, 280),
    duck: async (t) => { for (const turn of [16, -16, 12, 0]) { b.fx('step'); await b.go(t.el, { turn, x: t.at[0] + turn / 4 }, 190); } await cry(t); },
    fish: async (t) => { b.fx('splash'); b.spark(t.el, 10); for (const turn of [70, -50, 60, 0]) { b.fx('squish'); await b.go(t.el, { turn, y: turn ? 22 : t.at[1] }, 200); } },
    monkey: async (t) => { await b.go(t.el, { turn: 360, y: 46 }, 500); await b.go(t.el, { turn: 720, y: t.at[1] }, 420); },
    pig: async (t) => { await b.go(t.el, { x: t.at[0] - 14, turn: -360 }, 650); await b.go(t.el, { x: t.at[0], turn: 0 }, 600); await cry(t); },
    egg: async (t) => { // 알인 줄 알았더니
      for (let i = 0; i < 2; i++) { b.shake(t.el); b.fx('knock'); await b.wait(480); }
      b.fx('crack'); b.spark(t.el, 14); face(t, one(['duck', 'frog'])); t.k = 1; b.go(t.el, { w: size(t) }, 300).catch(() => {}); b.pop(t.el);
      await b.tell(`its-${t.id}`, { act: 'surprise', from: t.el });
    },
    milk: async (t) => { await b.go(t.el, { turn: 40 }, 260); b.fx('splash'); b.spark(t.el, 12); await b.go(t.el, { turn: 0 }, 260); },
    pizza: async (t) => { b.fx('whoosh'); await b.go(t.el, { x: 6, y: 50, turn: 720 }, 700); await b.go(t.el, { x: t.at[0], y: t.at[1], turn: 1440 }, 700); t.el.style.setProperty('--turn', 0); },
    watermelon: async (t) => { b.fx('roll'); await b.go(t.el, { x: 8, turn: -540 }, 800); b.fx('thud'); b.shake(b.momo.el); await b.go(t.el, { x: t.at[0], turn: 0 }, 800); },
    grapes: async (t) => { for (let i = 0; i < 3; i++) { b.fx('bubble'); b.spark(t.el, 7); await b.wait(220); } },
    train: (t) => across(t.el, t, 'train', { to: t.at[0] }),
    car: (t) => across(t.el, t, 'engine', { to: t.at[0] }),
    bus: async (t) => { b.fx('honk'); quake(t); await b.wait(420); await across(t.el, t, 'engine', { to: t.at[0] }); },
    'fire-truck': async (t) => { b.fx('honk'); await b.wait(350); b.fx('honk'); await shower(); },
    bike: async (t) => { b.fx('bell'); await b.wait(300); await across(t.el, t, 'bell', { to: t.at[0] }); },
    airplane: async (t) => { b.fx('wind'); await b.go(t.el, { x: 8, y: 58, turn: -14 }, 900); await b.go(t.el, { x: 62, y: 66, turn: 10 }, 800); await b.go(t.el, { x: t.at[0], y: t.at[1], turn: 0 }, 700); },
    boat: async (t) => { const sea = h('div', { class: 'wish-sea' }); b.box.append(sea); b.fx('splash'); for (const turn of [12, -12, 9, 0]) await b.go(t.el, { turn, y: 20 }, 420, 'ease-in-out'); sea.remove(); await b.go(t.el, { y: t.at[1] }, 250); },
    rocket: async (t) => {
      for (const n of ['cnt-3', 'cnt-2', 'cnt-1']) { await b.tell(n); b.shake(t.el); }
      b.fx('rocket'); t.el.classList.add('fire'); await b.go(t.el, { y: 130 }, 900, 'ease-in'); t.el.classList.remove('fire');
      t.el.style.setProperty('--turn', 180); await b.wait(250);
      b.fx('down'); await b.go(t.el, { y: t.at[1] }, 700, 'ease-in'); b.fx('bang'); quake(t); b.spark(t.el, 16); await b.go(t.el, { turn: 0 }, 350);
    },
    sun: async (t) => { await go(home0); b.fx('up'); await b.go(t.el, { x: 30, y: 54 }, 700); for (const x of others(t)) soft(b.hop(x.el, {}, 2, 260)); await b.go(t.el, { turn: 180 }, 700); },
    moon: async (t) => { b.fx('up'); b.music('night'); soft(b.go(t.el, { x: 30, y: 54 }, 900)); await go('night'); await b.tell('day-night', { act: 'surprise' }); if (others(t).length) { b.fx('snore'); others(t).forEach((x) => x.el.classList.add('sleeps')); await b.wait(1100); others(t).forEach((x) => x.el.classList.remove('sleeps')); } },
    star: async (t) => { for (const x of [t, ...others(t)]) { b.spark(x.el, 12); b.fx('sparkle'); await b.wait(200); } await b.go(t.el, { turn: 360 }, 600); t.el.style.setProperty('--turn', 0); },
    rainbow: async (t) => { t.el.style.setProperty('--z', 1); b.fx('grow'); await b.go(t.el, { x: 40, y: 12, w: 78 }, 800); for (const x of others(t)) { b.fx('down'); soft(b.go(x.el, { y: 40 }, 300).then(() => b.go(x.el, { y: x.at[1] }, 400))); } await b.wait(750); },
    flower: async (t) => { b.fx('grow'); await b.go(t.el, { w: 40 }, 700); await b.go(t.el, { w: size(t) }, 400); },
    tree: async (t) => { t.el.style.setProperty('--w', 5); await b.wait(120); b.fx('grow'); await b.go(t.el, { w: size(t) }, 900, 'cubic-bezier(.3, 1.6, .5, 1)'); b.fx('spring'); quake(t); },
    cloud: async (t) => { await b.go(t.el, { x: 34, y: 52 }, 700); await shower(); },
    snowman: async (t) => { b.fx('wind'); const el = weather('snow', 26); await go('snow'); [b.momo.el, ...others(t).map((x) => x.el)].forEach((x) => x.classList.add('cold')); await b.wait(1100); b.fx('sneeze'); b.shake(b.momo.el); await b.wait(600); root.querySelectorAll('.cold').forEach((x) => x.classList.remove('cold')); el.remove(); },
  };
  // 상자에서 튀어나오기. odd: 상자가 잘못 알아들어서 이상하게 나온 것
  const out = async (id, voice, odd) => {
    const w = word(id), at = SPOT[things.length % SPOT.length], el = b.put(look(w), { x: 84, y: 20, w: 7, z: 3, cls: 'wish-thing', sound: '' }), t = { id, w, el, at, voice, sky: SKY.includes(id) };
    if (odd) t.k = one([.5, 1.7]);
    things.push(t);
    lid(true);
    b.fx(one(['pop', 'bang', 'spring']));
    b.spark(box, 10);
    b.shake(box);
    await b.go(el, { x: 74, y: 60, w: size(t) * .7, turn: odd ? 540 : one([-360, 360]) }, 480, 'ease-out');
    el.style.setProperty('--z', things.length > 2 ? 6 : 3);
    await b.go(el, { x: at[0], y: at[1], w: size(t), turn: odd ? 540 : 0 }, 460, 'ease-in');
    lid(false);
    delete el.dataset.sound;
    b.fx(HEAVY.includes(id) ? 'thud' : w.theme === 'food' ? one(['squish', 'crunch']) : 'boing', { size: size(t) / 22 });
    b.bump(el.querySelector('.fig'), 'wish-land');
    if (odd) { await b.wait(500); b.fx('spring'); el.style.setProperty('--turn', 180); await b.go(el, { turn: 0 }, 500); }
    await ENTER[id]?.(t);
    if (!ENTER[id]) { if (SOUNDS.some((s) => s.id === id)) await cry(t); else await b.hop(el, {}, 2, 260); }
    return t;
  };

  // 둘이 만나면. 앞의 것부터 맞는 일이 일어납니다
  const is = (t, theme) => t.w.theme === theme;
  const meet = async (p, q) => {
    const has = (theme) => (is(p, theme) ? p : is(q, theme) ? q : null), pal = has('animals'), food = has('food'), ride = has('go'), sky = has('sky');
    if (pal && food) { // 달려가서 냠냠, 배가 뿔룩, 꺼억
      await b.hop(pal.el, { x: food.at[0] - 4, y: food.at[1] }, 2, 300);
      for (const k of [.7, .4, .12]) { b.fx('munch'); b.shake(pal.el); await b.go(food.el, { size: k }, 330); }
      food.el.remove(); things.splice(things.indexOf(food), 1); pal.at = food.at;
      await grow(pal, 1.55); b.fx('burp', { size: 1.6 }); b.shake(pal.el); quake(pal);
      await b.wait(450);
    } else if (pal && ride) { // 올라타고 부릉, 반대쪽에서 뒤집혀 돌아옴
      await b.hop(pal.el, { x: ride.at[0], y: ride.at[1] + size(ride) * .5 }, 2, 300);
      const sound = RIDE[ride.id], trip = (x, ms, ease) => Promise.all([b.go(ride.el, { x }, ms, ease), b.go(pal.el, { x }, ms, ease)]);
      b.fx(sound); await trip(-40, 900, 'ease-in');
      for (const t of [ride, pal]) { t.el.style.setProperty('--t', '0s'); t.el.style.setProperty('--x', 140); }
      ride.el.style.setProperty('--turn', 180); ride.el.style.setProperty('--y', 40); pal.el.style.setProperty('--y', 4); await b.wait(120); // 이번엔 친구가 차를 이고 옵니다
      b.fx('steps'); await trip(ride.at[0], 1100, 'ease-out');
      b.fx('thud'); await Promise.all([b.go(ride.el, { turn: 0, y: ride.at[1] }, 420), b.go(pal.el, { x: pal.at[0], y: pal.at[1] }, 420)]);
    } else if (pal && p.w.theme === q.w.theme) { // 작은 친구가 큰 친구 머리 위로, 흔들흔들
      const [low, top] = size(p) >= size(q) ? [p, q] : [q, p];
      await b.hop(top.el, { x: low.at[0], y: low.at[1] + size(low) * .82 }, 2, 330);
      for (const turn of [9, -11, 14, -16]) { b.fx('slide'); await Promise.all([b.go(low.el, { turn }, 300), b.go(top.el, { turn: -turn, x: low.at[0] + turn / 3 }, 300)]); }
      b.fx('crash'); soft(b.go(low.el, { turn: 0 }, 260)); await b.go(top.el, { x: top.at[0], y: top.at[1], turn: 360 }, 520); top.el.style.setProperty('--turn', 0); b.pop(top.el); await cry(top);
    } else if (sky && (pal || food || ride)) { // 하늘 친구에게 매달려 둥실 떠오름
      const t = pal || food || ride;
      soft(b.go(sky.el, { x: 40, y: 56 }, 600)); b.fx('up');
      await b.go(t.el, { x: 40, y: 48, turn: 20 }, 800);
      for (const turn of [-20, 20, -14]) { b.fx('wind', { t: .5 }); await b.go(t.el, { turn, x: 40 + turn / 3 }, 380, 'ease-in-out'); }
      b.fx('down'); await b.go(t.el, { x: t.at[0], y: t.at[1], turn: 0 }, 600, 'ease-in'); b.fx('thud'); b.spark(t.el); if (!sky.sky) await b.go(sky.el, { x: sky.at[0], y: sky.at[1] }, 400);
    } else if (food && ride) { // 싣고 가다가 와르르
      await b.go(food.el, { x: ride.at[0], y: ride.at[1] + size(ride) * .6 }, 420);
      b.fx(RIDE[ride.id]); await Promise.all([b.go(ride.el, { x: 14, turn: -6 }, 800), b.go(food.el, { x: 14, turn: -20 }, 800)]);
      b.fx('brake'); await b.go(food.el, { x: 50, y: 48, turn: 360 }, 450); b.fx('crunch'); await b.go(food.el, { x: food.at[0], y: food.at[1], turn: 720 }, 350); food.el.style.setProperty('--turn', 0);
      await b.go(ride.el, { x: ride.at[0], turn: 0 }, 500);
    } else { // 둘이 콩! 부딪히면 크기가 바뀜
      b.fx('whoosh'); await Promise.all([b.go(p.el, { x: 34 }, 420, 'ease-in'), b.go(q.el, { x: 46 }, 420, 'ease-in')]);
      b.fx('bang'); b.spark(p.el, 18); p.k = 1.6; q.k = .5;
      await Promise.all([b.go(p.el, { x: p.at[0], w: size(p), turn: -360 }, 650), b.go(q.el, { x: q.at[0], w: size(q), turn: 360 }, 650)]); for (const t of [p, q]) t.el.style.setProperty('--turn', 0);
    }
  };

  // 아이가 부르는 것이 나옵니다. 낱말만 말하면 상자 틈으로 얼굴만 내밀고, 문장으로 말하면 뿅
  const call = async (by, from, first = ['show-me']) => {
    const r = await b.anything(from.map((w) => `its-${w.id}`), { by, first, ideas: fresh(from, 2, (w) => `wish-${w.id}`).map((w) => `its-${w.id}`), as: 'giant' });
    const id = r.id || r.idea;
    b.shake(box); b.fx(r.id ? 'drum' : 'sneeze');
    if (!r.id) { await b.wait(900); return out(word(sentence(id).word).id, r.voice, true); } // 못 알아들으면 상자가 재채기하며 엉뚱한 크기로 뱉어 냅니다
    lid(true);
    const w = word(sentence(id).word), peek = b.put(w.art, { x: 84, y: 26, w: 13, z: 3, cls: 'wish-peek', sound: '' });
    const said = await b.speak(id, { by, to: peek, said: r.said, chances: 1, as: 'mouse' });
    peek.remove();
    return out(w.id, said.voice || r.voice, false);
  };

  // 1. 상자를 열어요. 아이가 말해야 입을 벌립니다
  await b.turn(0);
  await b.hop(box, { x: 60 }, 2, 340); b.fx('sneeze'); b.shake(box);
  await b.hop(box, { x: 84 }, 2, 340);
  await b.speak('play-wish', { by: 0, to: box });
  lid(true); b.fx('bang'); b.spark(box, 20); b.shake(box);
  await b.wait(500);
  lid(false);
  const pets = WORDS.filter((w) => w.theme === 'animals');
  await call(0, WORDS);
  await b.star();

  // 2. 다른 아이가 하나 더 부르면 둘이 만납니다
  await b.turn(1);
  await call(1, WORDS);
  if (things.length > 1) await meet(things[0], things[1]);
  await b.star();

  // 3, 4. 할 때마다 다른 두 가지: 말로 바꾸기, 날씨 부르기, 우르르 여러 마리
  const cast = async (id, loud) => {
    const all = things.filter((t) => t.el.isConnected), strong = loud == null || loud > .6;
    if (id === 'magic-big') { b.fx('grow'); await Promise.all(all.map((t) => grow(t, strong ? 1.9 : 1.4))); b.fx('thud', { size: 2 }); b.shake(b.scene); }
    if (id === 'magic-small') { b.fx('shrink'); await Promise.all(all.map((t) => grow(t, .4))); for (const t of all) soft(b.hop(t.el, {}, 3, 200)); await b.wait(650); }
    if (id === 'magic-blue') { for (const t of [...all.map((x) => x.el), box]) { b.fx('squish'); b.spark(t, 8); t.classList.add('blue'); await b.wait(180); } await b.tell('itc-blue', { act: 'surprise' }); }
    if (id === 'magic-frog') { for (const t of all) { b.fx('pop'); b.spark(t.el, 10); face(t, 'frog'); t.sky = false; t.at = SPOT[things.indexOf(t) % SPOT.length]; soft(b.go(t.el, { x: t.at[0], y: t.at[1], w: size(t) }, 400)); await b.wait(260); } await b.tell('said-frog'); all.forEach((t) => soft(b.hop(t.el, {}, 3, 260))); await b.wait(800); }
    if (id === 'race-go') { b.fx('engine'); await Promise.all(all.map(async (t, i) => { await b.wait(i * 160); await b.go(t.el, { x: -30 }, 700, 'ease-in'); t.el.style.setProperty('--t', '0s'); t.el.style.setProperty('--x', 130); await b.wait(100); b.fx('whoosh'); await b.go(t.el, { x: t.sky ? 36 : t.at[0] }, 800, 'ease-out'); })); b.fx('brake'); }
    if (id === 'moves-turn') { for (const turn of [360, 0]) { b.fx('wind'); await Promise.all([...all.map((t) => t.el), box].map((el) => b.go(el, { turn }, 750, 'ease-in-out'))); } b.fx('spring'); all.forEach((t) => b.shake(t.el)); await b.wait(400); }
    if (id === 'day-night') { b.music('night'); await go('night'); all.forEach((t) => t.el.classList.add('sleeps')); b.fx('snore'); await b.wait(1300); b.fx('sneeze'); b.shake(box); all.forEach((t) => { t.el.classList.remove('sleeps'); b.pop(t.el); }); await b.wait(600); await go(home0); b.music('wish'); }
  };
  const spell = async (by) => { // 다 같이 바뀌는 주문. 외치면 더 크게
    const r = await b.anything(SPELL, { by, first: ['q-trick'], ideas: fresh(SPELL.map((id) => ({ id })), 2, (x) => `wish-${x.id}`).map((x) => x.id) }), id = r.id || r.idea;
    const s = r.id ? await b.speak(id, { by, to: things[0]?.el || box, said: r.said, chances: 1, as: id === 'magic-small' ? 'mouse' : 'giant' }) : r;
    await cast(id, s.loud ?? r.loud);
  };
  const sky = async (by) => { // 날씨를 부르면 하늘이 통째로 바뀝니다
    const from = WORDS.filter((w) => ['sun', 'moon', 'rainbow', 'cloud', 'snowman', 'star'].includes(w.id) && !things.some((t) => t.id === w.id));
    await call(by, from);
  };
  const crowd = async (by) => { // "Three ducks!" 하면 세 마리가 하늘에서 떨어집니다
    const some = fresh(WORDS.filter((w) => w.many), 2, (w) => `many-${w.id}`), ids = WORDS.filter((w) => w.many).flatMap((w) => [2, 3, 4, 5].map((n) => `n-${n}-${w.id}`));
    const r = await b.anything(ids, { by, first: ['show-me'], ideas: some.map((w, i) => `n-${i ? 5 : 3}-${w.id}`) }), hit = sentence(r.id || r.idea);
    const n = NUMBER.find(([re]) => re.test(r.text.toLowerCase()))?.[1] || (some.some((w) => w.id === hit.word) ? sentence(r.idea).word === hit.word ? sentence(r.idea).n : 3 : 3), id = `n-${n}-${hit.word}`, w = word(hit.word);
    if (r.id) await b.speak(id, { by, to: box, said: r.said, chances: 1, as: 'mouse' });
    b.fx('drum'); b.shake(box); await b.wait(500);
    const list = [];
    for (let i = 0; i < n; i++) {
      const x = 8 + i * (66 / Math.max(1, n - 1)), el = b.put(w.art, { x, y: 118, w: w.theme === 'food' ? 15 : 18, z: 6, turn: rand(60) - 30, sound: '' });
      list.push(el);
      soft(b.tell(`cnt-${i + 1}`)); b.fx('down', { t: .4 });
      await b.go(el, { y: 4 + (i % 2) * 5, turn: 0 }, 430, 'ease-in');
      b.fx(one(['thud', 'squish', 'boing', 'pop'])); b.bump(el.querySelector('.fig'), 'wish-land'); if (i === n - 1) quake();
      await b.wait(230);
    }
    list.forEach((el) => soft(b.hop(el, {}, 2, 280)));
    await b.wait(700);
    for (const el of list) { b.fx('whoosh'); soft(b.go(el, { x: 84, y: 30, w: 4 }, 380).then(() => el.remove())); lid(true); await b.wait(130); }
    await b.wait(450); lid(false); b.fx('burp', { size: 1.4 }); b.shake(box);
  };
  const acts = shuffle([spell, sky, crowd]);
  await b.turn(2);
  await acts[0](2);
  await b.star();
  await b.turn(3);
  await acts[1](3);
  await b.star();
  await acts[2](4);

  // 5. 나온 것들이 아이 목소리로 제 이름을 말하고, 둘이 함께 외치면 할 때마다 다른 끝
  for (const t of things.slice(-3)) { b.pop(t.el); await b.voice(t.voice, size(t) > 27 ? 'giant' : 'mouse', t.el, `its-${t.id}`); }
  if (b.duo) await b.crew.both();
  await b.speak('race-go', { by: 'both', to: box, as: 'giant' });
  const suck = async () => { // 상자가 모두 삼키기
    lid(true); b.fx('wind');
    for (const t of things) { b.fx('up', { t: .35 }); await b.go(t.el, { x: 84, y: 34, w: 5, turn: 540 }, 420, 'ease-in'); t.el.style.opacity = 0; }
    lid(false);
  };
  const [end] = fresh(['burst', 'rocket', 'momo'], 1, (x) => `wish-end-${x}`);
  await suck();
  if (end === 'burst') { // 배불러서 부풀다가 펑, 불꽃놀이
    b.fx('munch'); b.shake(box); await b.wait(500); b.fx('burp'); await b.wait(400);
    b.fx('drum'); b.go(box, { w: 62, x: 74 }, 900).catch(() => {}); await b.wait(900);
    lid(true); b.fx('bang');
    things.forEach((t, i) => { t.el.style.opacity = 1; t.k = 1.2; soft(b.go(t.el, { x: 8 + i * 16, y: 44 + (i % 2) * 18, w: size(t) * .8, turn: 720 }, 800, 'ease-out').then(() => b.go(t.el, { y: t.at[1], x: t.at[0], turn: 720 }, 500, 'ease-in')).then(() => b.fx('boing'))); });
    await b.go(box, { w: 24, x: 88 }, 600);
    await b.wait(800);
  } else if (end === 'rocket') { // 상자가 로켓이 되어 달나라로
    for (const n of ['cnt-3', 'cnt-2', 'cnt-1']) { b.shake(box); await b.tell(n); }
    box.classList.add('fire'); b.fx('rocket'); await b.go(box, { x: 50, y: 40, w: 28 }, 900, 'ease-in');
    soft(b.go(box, { y: 60 }, 1200)); await go('night'); const moon = b.put('crescent-moon', { x: 50, y: 34, w: 44, z: 2 }); b.pop(moon);
    box.classList.remove('fire'); b.fx('thud'); lid(true);
    things.forEach((t, i) => { t.el.style.opacity = 1; t.k = .8; soft(b.go(t.el, { x: 16 + i * 17, y: 40 + (i % 2) * 22, w: size(t) * .7, turn: 360 }, 1500)); });
    await b.wait(1500); b.fx('sparkle');
  } else { // 모모까지 꿀꺽했다가, 모모가 모두를 머리에 이고 나옴
    const momo = b.momo.el;
    b.fx('up'); momo.classList.add('away'); await b.wait(350); b.fx('munch'); b.shake(box); await b.wait(500);
    for (const x of [70, 90, 60, 84]) { b.fx('boing'); await b.go(box, { x, turn: (x - 77) }, 260); }
    await b.go(box, { turn: 0 }, 200); lid(true); b.fx('bang'); b.spark(box, 20); momo.classList.remove('away');
    things.forEach((t, i) => { t.el.style.opacity = 1; t.k = .7; t.el.style.setProperty('--z', 9); soft(b.go(t.el, { x: 6 + (i % 2) * 5, y: 46 + i * 9, w: size(t) * .6, turn: i % 2 ? 368 : 352 }, 800)); });
    await b.wait(800); await b.tell('ans-hide', { act: 'surprise' });
  }
  b.party();
  await b.momo.act('cheer');
  await b.star();
  await b.end();
}
