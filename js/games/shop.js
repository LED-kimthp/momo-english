// 쿠키를 사고, 포장하고, 앞치마를 받아요. "Here you are!"가 가게를 움직입니다.
import { openBoard } from '../board.js';
import { cut, cloud, ply, put, row, tuft, wide } from '../paper.js';
import { grows } from '../crew.js';
import { fresh } from '../today.js';

const cloth = ['#EE6C84', '#F5A746', '#36AE9A', '#8D79D8'];
const palette = [
  ['#FFE3AE', '#FFF6DF', '#FFC87D'], ['#FFD9D6', '#FFF0E6', '#FFAFA6'],
  ['#B5ECDF', '#E9F9EA', '#8ED7CA'], ['#E0D7FF', '#F9EFFF', '#C2AFEE'],
  ['#BAEAFB', '#D7F1AF', '#A0D47C'],
];
const customers = [
  { id: 'shop-bus', face: 'elephant', item: 'bus' },
  { id: 'shop-umbrella', face: 'duck', item: 'umbrella' },
  { id: 'shop-car', face: 'octopus', item: 'automobile' },
];
const rect = (x, y, w, h, c, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const oval = (x, y, w, h, c) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/>`;
const piece = (w, h, svg) => ({ box: [w, h], svg });
const plate = piece(180, 42, oval(90, 24, 87, 16, '#F6B554') + oval(89, 18, 87, 16, '#FFF6E2') + oval(89, 19, 65, 9, '#FBDFAF'));
const slot = piece(100, 54, cut('M15 7H72L96 47H4z', '#7D67BD') + rect(27, 15, 40, 6, '#49386F', 3) + rect(35, 29, 36, 8, '#D5F4CF', 3));
const counter = piece(320, 122, cut('M16 26H302L292 110Q160 127 28 110z', '#D97950') +
  row(8, (i) => rect(43 + i * 31, 39, 26, 65, i % 2 ? '#E88C62' : '#F3A676', 7)) +
  cut('M22 5H296Q308 5 316 16L318 27Q318 35 305 35H14Q0 35 2 26L6 16Q12 5 22 5z', '#FFC376'));
const shutter = piece(300, 104, cut('M0 0H296V88Q296 100 284 100H12Q0 100 0 88z', '#A58ACE') +
  row(5, (i) => rect(4, i * 18, 291, 13, i % 2 ? '#BCA5E1' : '#CAB5E7', 5)) + rect(130, 83, 38, 10, '#8063AE', 5));
const bag = piece(126, 124, cut('M3 19Q60-4 122 20L111 112Q64 127 13 112z', '#B36C46') +
  `<g class="shop-fold">${cut('M4 24Q61 47 121 24L109 111Q61 126 15 111z', '#F5C281')}${cut('M4 24L28 52L15 111z', '#E5A76A')}${oval(69, 81, 18, 17, '#FFEDD2')}</g>`);
const apron = piece(120, 130, cut('M45 34C15-11 108-10 79 34H70C89 0 37 0 54 34z', '#DF4268') +
  cut('M40 29H83Q82 63 105 73L115 122Q61 136 6 122L18 73Q42 63 40 29z', '#F1708F') + cut('M40 81H82V99Q62 122 40 99z', '#FFB0BD'));
const table = piece(320, 112, cut('M63 27H91L63 107H37zM228 27H256L282 107H255z', '#C46D48') +
  cut('M32 9H285L316 42H2z', '#FFE2AF') + cut('M84 10H236L254 42L241 54L222 47L203 55L184 47L165 56L146 47L127 54L108 47L67 52L69 42z', '#F67F92') +
  row(7, (i) => rect(88 + i * 21, 27, 13, 8, '#FFADB7', 2)));
const half = piece(100, 51, cut('M4 6L23 7L36 3L51 7L66 4L80 7L95 4Q91 47 48 48Q10 46 4 6z', '#D9894D') +
  oval(27, 20, 6, 4, '#865035') + oval(64, 21, 7, 5, '#865035') + oval(47, 34, 5, 4, '#865035'));
const puddle = piece(220, 56, oval(110, 32, 107, 22, '#79D6F2') + oval(114, 25, 83, 12, '#B6EFFA') + oval(71, 27, 26, 3, '#F1FCFF'));

const awning = (c) => cut('M265 6H1330L1410 78V106H185V78z', '#FFF7E6') +
  row(6, (i) => `<path d="M${265 + i * 177} 8h89l${-79 + i * 26} 70h-102zM${185 + i * 204} 78h102v28q-51 44-102 0z" fill="${c}"/>`) +
  row(6, (i) => `<path d="M${287 + i * 204} 78h102v28q-51 44-102 0z" fill="#FFEDD1"/>`);
const windowPane = (x, y) => rect(x, y, 196, 200, '#FFFBEC', 42) + rect(x + 13, y + 13, 170, 174, '#9BD9ED', 32) +
  `<path d="M${x + 25} ${y + 104}l94-83h34l-128 112z" fill="#F4FBFF" opacity=".64"/>` +
  rect(x + 90, y + 14, 14, 172, '#FFF2D8', 5) + rect(x - 8, y + 188, 212, 18, '#F6C990', 6);
const backdrop = (i) => (f) => {
  const [sky, floor, edge] = palette[i];
  const outside = i === 4;
  const details = outside ? cloud(230, f - 475, 1.45) + cloud(1385, f - 480, 1.55, 2) +
    cut(`M-40 ${f}V${f - 145}Q230 ${f - 350} 585 ${f}Q1090 ${f - 296} 1640 ${f - 105}V${f}z`, '#A3DA80') :
    rect(174, f - 526, 1252, 530, '#FFF9EB', 50) + rect(196, f - 511, 1208, 508, floor, 42) +
    windowPane(235, f - 319) + windowPane(1170, f - 319) + put(0, f - 535, awning(cloth[i]));
  const ground = outside ? row(8, (n) => tuft(75 + n * 203, f + 60 + (n % 2) * 48, 1, edge)) :
    row(10, (n) => cut(`M${n * 170 - 50} ${f + 8}l45 0 66 200h-65z`, edge, 0));
  return [
    ply('', wide(rect(-20, -20, 1640, 1040, sky))),
    ply('shop-scenery', wide(details)),
    ply('', wide(cut(`M-20 ${f}H1620V1050H-20z`, floor, 7) + ground)),
  ];
};

// 받는 곳까지 포물선을 그리고, 닿을 때 반짝입니다.
const pass = async (b, el, x, y, w, ms = 1400) => {
  const from = Number(el.style.getPropertyValue('--x')), up = Math.max(y, Number(el.style.getPropertyValue('--y')));
  b.fx('whoosh');
  await b.go(el, { x: (from + x) / 2, y: up + 13, turn: -24 }, ms * .49, 'ease-out');
  await b.go(el, { x, y, w, turn: 0 }, ms * .51, 'ease-in');
  b.fx('pop'); b.spark(el, 8);
};
const appear = (b, art, x, y, w, z = 4, cls = '') => b.put(art, { x, y, w, z, cls });

async function trick(b, item, guest, toy) {
  if (item === 'bus') {
    await b.go(toy, { x: 77, y: 35, turn: 24 }, 750);
    for (const turn of [-24, 20, 0]) { b.fx('honk'); await b.go(toy, { turn, y: 41 }, 850); }
    await Promise.all([b.hop(guest, { x: 76, y: 27 }, 2, 880), b.go(toy, { x: 76, y: 54, turn: 12 }, 970)]);
    b.fx('tap'); b.spark(toy, 10);
  } else if (item === 'umbrella') {
    const water = appear(b, puddle, 72, 10, 41, 2);
    await b.go(toy, { x: 72, y: 34, turn: 173, w: 26 }, 700);
    await Promise.all([b.go(guest, { y: 21, w: 23 }, 850), b.go(water, { w: 52 }, 850)]);
    for (const x of [60, 82, 73]) {
      b.spark(water, 7); b.fx('splash');
      await Promise.all([b.go(guest, { x }, 700), b.go(toy, { x, turn: x === 60 ? 161 : 180 }, 700)]);
    }
  } else {
    await b.go(toy, { x: 69, y: 27, turn: -12 }, 760);
    for (const turn of [125, 245, 360]) {
      b.fx('boing');
      await Promise.all([b.go(toy, { x: 72, y: 31, turn }, 700), b.go(guest, { turn, y: 29 }, 700)]);
    }
    await Promise.all([b.go(guest, { y: 24 }, 750), b.go(toy, { x: 51, y: 22, w: 19 }, 750)]);
  }
}

export async function play(root, { signal, home, finish }) {
  const b = openBoard(root, { signal, home, finish }, 'shop');
  const selected = fresh(customers, 2);
  const order = grows(b.crew.kid(0)) ? 'shop-cookie' : 'want-cookie';
  b.preload([order, 'shop-door', 'shop-coin', 'here-you-are', 'shop-thanks', 'shop-wrap', 'shop-day',
    'shop-switch', 'shop-my-coin', 'go-say', 'shop-surprise', ...selected.map((c) => c.id)]);
  const voices = [];
  const handoff = async (by, to) => {
    const { voice } = await b.speak('here-you-are', { by, to });
    if (voice) voices.push(voice);
  };
  const wave = (x, y, w = 12) => appear(b, 'waving-hand', x, y, w, 9, 'shop-wave');

  // 1. 셔터 너머 모모에게 쿠키를 사고 동전을 굴려요.
  await b.paper(backdrop(0));
  const clerk = appear(b, b.momo.el, 63, 30, 34, 3, 'shop-clerk');
  const door = appear(b, shutter, 52, 33, 58, 4);
  const sign = appear(b, 'cookie', 43, 43, 16, 5, 'shop-sign');
  const desk = appear(b, counter, 52, 13, 59, 5);
  const dish = appear(b, plate, 32, 17, 26, 6);
  const till = appear(b, slot, 47, 33, 14, 6);
  await b.turn(0);
  b.pop(sign);
  await b.tell('shop-door');
  await b.speak(order, { by: 0, to: clerk, chances: 1 });
  b.fx('door');
  await Promise.all([b.go(door, { y: 58, w: 46 }, 940), b.go(sign, { x: 28, y: 60, w: 11 }, 940)]);
  b.pop(clerk);
  const coin = appear(b, 'coin', 16, 19, 13, 8, 'shop-offer');
  const payHand = wave(17, 9);
  await b.tell('shop-coin', { from: clerk });
  await handoff(1, clerk);
  payHand.remove();
  coin.classList.remove('shop-offer');
  b.fx('coin');
  await b.go(coin, { x: 44, y: 37, turn: 440, w: 8 }, 1320);
  await b.go(coin, { x: 47, y: 35, size: .15, fade: true }, 650);
  coin.remove(); b.pop(till);
  const cookie = appear(b, 'cookie', 63, 39, 15, 8);
  await pass(b, cookie, 32, 19, 20, 1400);
  await b.hop(cookie, { y: 19 }, 3, 970);
  await b.speak('shop-thanks', { by: 2, to: clerk });
  await b.go(clerk, { y: 27, turn: 24, size: .88 }, 700);
  await b.go(clerk, { y: 30, turn: 0, size: 1 }, 700);
  await b.star();

  // 2. 곰이 쿠키를 싸고 앞치마를 건네요. 건네는 차례는 번갈아요.
  b.scene.append(b.momo.el);
  b.clear(desk, dish, cookie);
  await b.paper(backdrop(1));
  const bear = appear(b, 'bear', 72, 33, 28, 4);
  const sack = appear(b, bag, 62, 14, 14, 7);
  const bib = appear(b, apron, 84, 15, 17, 6);
  await b.turn(4);
  await b.go(sack, { x: 52, y: 29, w: 21 }, 1240);
  await b.tell('shop-wrap', { from: bear });
  await handoff(4, bear);
  await pass(b, cookie, 52, 36, 10, 1290);
  await b.go(cookie, { y: 33, size: .15, fade: true }, 550);
  cookie.remove();
  sack.classList.add('shop-packed');
  b.pop(sack);
  await pass(b, sack, 30, 19, 18, 1320);
  const paw = wave(84, 48);
  await b.speak('shop-day', { by: 5, to: bear });
  paw.remove();
  await Promise.all([pass(b, bib, 24, 42, 22, 1840), b.go(desk, { turn: 360 }, 1840)]);
  b.pop(bib);
  await b.star();

  // 3–4. 손님 둘이 물건을 사고 제각각 장난을 해요.
  for (const [i, { id, face, item }] of selected.entries()) {
    b.clear(desk, sack, bib);
    await b.paper(backdrop(i + 2));
    await b.turn(i ? 9 : 7);
    const cash = appear(b, slot, 40, 36, 15, 6);
    const toy = appear(b, item, 50, 39, 20, 6, 'shop-offer');
    const guest = b.put(face, { x: 86, y: 21, w: 31, z: 4, fade: true });
    await b.go(guest, { x: 81, y: 21, fade: false }, 930);
    await b.hop(guest, { x: 73, y: 25 }, 3, 820);
    if (!i) await b.tell('shop-switch');
    await b.tell(id, { from: guest });
    const payment = appear(b, 'coin', 70, 21, 10, 7);
    if (i) {
      await b.tell('shop-my-coin', { from: guest });
      await b.speak('shop-thanks', { by: 9, to: guest });
    }
    await handoff(i ? 10 : 7, guest);
    toy.classList.remove('shop-offer');
    await Promise.all([pass(b, toy, 71, 36, 21, 1380), b.go(payment, { x: 40, y: 42, w: 5, turn: -360 }, 1020)]);
    await b.go(payment, { y: 37, fade: true, size: .2 }, 400);
    payment.remove(); b.pop(cash);
    await trick(b, item, guest, toy);
    const bye = wave(86, 43, 10);
    await b.speak('shop-day', { by: i ? 11 : 8, to: guest });
    b.fx('whoosh');
    await Promise.all([b.go(guest, { x: 106, y: 36, fade: true }, 1540), b.go(toy, { x: 107, y: 40, fade: true }, 1540), b.go(bye, { x: 99, fade: true }, 700)]);
    guest.remove(); toy.remove(); bye.remove();
    const glass = appear(b, face, 83, 54, 16, 2, 'shop-reflection');
    const glimpse = appear(b, item, 86, 48, 11, 2, 'shop-reflection');
    await Promise.all([b.go(glass, { x: 88 }, 850), b.go(glimpse, { x: 90, turn: 34 }, 850)]);
    await Promise.all([b.go(glass, { x: 91, fade: true }, 740), b.go(glimpse, { x: 94, fade: true }, 740)]);
    glass.remove(); glimpse.remove();
    await b.star();
  }

  // 5. 둘이 쿠키를 나눠요. 토끼가 아이 목소리로 한 조각을 돌려줍니다.
  b.clear(sack, desk);
  const rabbit = appear(b, 'rabbit-face', 60, 37, 31, 4);
  const empty = appear(b, plate, 70, 33, 23, 7);
  const closing = appear(b, shutter, 52, 76, 58, 2);
  await b.go(closing, { y: 64 }, 910);
  b.pop(rabbit);
  if (b.duo) await b.crew.both();
  await handoff('both', rabbit);
  await pass(b, sack, 69, 37, 21, 1490);
  sack.remove();
  const halves = [appear(b, half, 67, 40, 12, 8), appear(b, half, 73, 40, 12, 8)];
  b.fx('crunch');
  await Promise.all([pass(b, halves[0], 28, 25, 19, 1400), b.go(halves[1], { y: 49, turn: 180 }, 1400)]);
  await b.voice(voices[0], 'mouse', rabbit, 'here-you-are');
  voices.length = 0;
  await b.tell('shop-surprise', { from: rabbit });
  await b.speak('shop-thanks', { by: 'both', to: rabbit });
  b.fx('tada');
  await Promise.all([b.go(desk, { w: 8, turn: 180, fade: true }, 740), b.go(closing, { y: 94, fade: true }, 740), b.paper(backdrop(4))]);
  desk.remove(); empty.remove(); closing.remove();
  const picnic = b.put(table, { x: 51, y: 16, w: 12, z: 5 });
  const friends = selected.map(({ face }, i) => b.put(face, { x: i ? 92 : 8, y: 29, w: 25, z: 3, fade: true }));
  await Promise.all([b.go(picnic, { w: 60 }, 880), ...friends.map((p, i) => b.go(p, { x: i ? 78 : 23, fade: false }, 880)),
    b.go(halves[0], { x: 40, y: 33, turn: 25 }, 880), b.go(halves[1], { x: 61, y: 33, w: 19, turn: 0 }, 880)]);
  b.party(); await b.star();
  for (const p of [...friends, rabbit]) await b.hop(p, {}, 2, 1060);
  await b.end();
}
