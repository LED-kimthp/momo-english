// 하루 놀이: 말 한마디에 종이집과 친구들이 움직입니다.
import { openBoard } from '../board.js';
import { cloud, cut, over, ply, put, row, sun, tree, tuft, wide } from '../paper.js';
import { mode } from '../speech.js';
import { fresh } from '../today.js';
const rect = (x, y, w, h, c, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const oval = (x, y, rx, ry, c) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
const shape = (box, svg) => ({ box, svg });
const strip = (x, y, w, h, c) => cut(`M${x} ${y}h${w}v${h}h-${w}z`, c, 4);
const PALETTE = {
  bed: ['#FAD7CB', '#FFEBD8', '#F4AE89'], hall: ['#FADFA0', '#FFF0B8', '#E6AF66'],
  school: ['#AEDEF6', '#E2F8FF', '#9ACF77'], kitchen: ['#BEE9CD', '#EDFFC9', '#83CCD0'],
  table: ['#FCDFAD', '#FFF2CD', '#EBA18E'], pantry: ['#FFD6DD', '#FFF0E1', '#D9B4ED'],
  lift: ['#D9D5FA', '#EFE7FF', '#A7AADF'], rain: ['#BAD9F1', '#E2F7FF', '#8EBECB'],
  hill: ['#AEE8F0', '#DFF8FE', '#95D497'], pond: ['#C1EFF5', '#E2FDFF', '#80D5DB'],
  park: ['#B9EAFF', '#EAFCFF', '#A7DA83'], grove: ['#B5ECD8', '#EDFFCE', '#73C795'],
  bath: ['#BCECEE', '#E6FAF4', '#91CBD9'], book: ['#CFBDF6', '#F6E3FF', '#B391D5'],
  night: ['#837DD0', '#ADA0EC', '#685BA8'],
};
const grounds = new Set(['school', 'rain', 'hill', 'pond', 'park', 'grove']);
const windowCut = (c) => rect(0, 0, 234, 238, '#FFF7E6', 26) +
  row(4, (i) => rect(14 + i % 2 * 108, 14 + (i >> 1) * 106, 96, 94, c, 12)) + cloud(112, 65, .52);
const shelf = (c) => strip(-14, 98, 270, 24, '#CB8C75') +
  row(4, (i) => put(25 + i * 41, 24 + (i % 2) * 14, rect(0, 0, 34, 74 - (i % 2) * 14, i % 2 ? c : '#FAAE79', 6), i === 3 ? -13 : 0));
const backdrop = (place) => (f) => {
  const [wall, light, ground] = PALETTE[place], outside = grounds.has(place);
  const sky = place === 'night' ? row(12, (i) => dot(72 + i * 132, 140 + i % 3 * 95, 5 + i % 3 * 3, '#FFE5A0')) :
    outside ? cloud(365, 270, 1.25) + cloud(1260, 175, 1.25, 2) + (place === 'rain' ? '' : sun(1070, 250, 43)) :
  put(164, f - 385, windowCut(place === 'bath' ? '#90DAEE' : '#8BCDEB')) + put(1260, f - 325, shelf('#A080CE'));
  const sides = outside ? tree(215, f + 33, 1.64, 'round', '#55AE79') + tree(1420, f + 95, 1.7, 'tall', '#48A988') +
    row(8, (i) => tuft(i < 4 ? 100 + i * 91 : 1160 + (i - 4) * 110, f + 75 + i % 3 * 35, .78, '#529B77')) :
    put(1350, f - 140, cut('M16 65H128L110 128H36z', '#ED986D') + tuft(74, 68, 1.5, '#5AB295'));
  return [
    ply('day-wall', wide(rect(-200, -200, 2000, 1400, wall) + oval(800, f - 260, 575, 410, light))),
    ply('day-sky', wide(over(sky))),
    ply('day-floor', wide(cut(`M-100 ${f}Q800 ${f - 24} 1700 ${f}V1200H-100z`, ground, 7) +
  oval(810, f + 104, 495, 77, light) + oval(810, f + 99, 452, 59, ground) + over(sides))),
  ];
};
const PILLOW = shape([150, 72], cut('M11 10Q16 4 35 10Q77 2 113 10Q135 1 139 12L133 37L139 58Q140 69 119 62Q75 69 33 62Q12 70 10 59L15 37z', '#FF91A8', 4));
const QUILT = shape([150, 84], cut('M5 10Q80-1 144 12L141 74Q74 87 6 74z', '#A78CF4', 4) +
  row(5, (i) => dot(18 + i * 28, 30 + (i % 2) * 21, 7, '#EFE2FF')));
const TOWEL = shape([155, 113], cut('M9 8H145L152 91Q101 111 10 100z', '#F888AB', 4) +
  row(4, (i) => rect(11, 20 + i * 17, 130 + i, 5, '#FFD5CE', 2)));
const TRAY = shape([170, 100], oval(87, 55, 82, 42, '#D294BA') + oval(84, 47, 81, 42, '#FFF5DF') + oval(84, 48, 61, 28, '#F6DEC9'));
const DESK = shape([250, 75], rect(27, 38, 20, 34, '#BE7759', 7) + rect(200, 38, 20, 34, '#BE7759', 7) +
  cut('M9 7H235Q243 7 246 17L249 37Q249 47 236 48H10Q0 48 2 37L5 15z', '#DEA17D', 4));
const FORK = shape([43, 132], cut('M4 5H10V32H17V5H23V32H29V5H35V43Q34 58 24 59V123Q22 131 16 126V59Q4 56 4 43z', '#9CB8D7'));
const BOWL = shape([150, 90], oval(75, 29, 72, 23, '#F8BB82') + cut('M5 30Q20 73 40 80H109Q132 73 145 30z', '#F68B67') + oval(75, 30, 64, 15, '#AC655C'));
const SOUP = shape([130, 36], oval(65, 22, 61, 12, '#F39B2C') + oval(63, 18, 61, 12, '#FFC653') + dot(69, 14, 5, '#F18142'));
const DOOR = shape([70, 140], cut('M4 136V14Q4 4 13 4H59Q65 4 65 14V136z', '#74BCCA', 3) + rect(14, 16, 40, 75, '#A9E0E5', 8) + dot(51, 104, 5, '#FFF5C7'));
const ARROW = shape([60, 74], cut('M22 1H36V38H56L29 70L2 38H22z', '#F7B831'));
const HILL = shape([300, 130], cut('M0 130V34Q60 4 122 26Q214 62 300 130z', '#9ADB86', 6) + '<path d="M52 38Q120 30 176 66" fill="none" stroke="#C6F0AE" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 14"/>');
const CART = shape([155, 92], cut('M4 9H149L134 59H20z', '#F07759') + dot(32, 65, 23, '#69518D') + dot(121, 65, 23, '#69518D') + dot(32, 65, 10, '#FFE585') + dot(121, 65, 10, '#FFE585'));
const WATER = shape([180, 66], oval(90, 35, 87, 26, '#83CDEB') + oval(87, 30, 80, 22, '#B1F0FC') + oval(125, 35, 27, 3, '#FFFFFF'));
const BOAT = shape([145, 70], cut('M3 27L39 37L69 4L101 37L139 27L113 62H30z', '#FFD663') +
  '<path d="M3 27L80 46L139 27L113 62H30z" fill="#FFAF56"/>');
const SWING = shape([150, 148], cut('M20 2H130L145 145H131L116 15H34L19 145H5z', '#9CCE6E', 3));
const SEAT = shape([90, 134], strip(10, 0, 5, 115, '#BC814E') + strip(73, 0, 5, 115, '#BC814E') + strip(4, 112, 78, 13, '#F8BD57'));
const BUBBLE = shape([80, 80], dot(42, 43, 34, '#76CBF0') + dot(37, 36, 32, '#B7EDFF') + oval(25, 22, 12, 6, '#FFFFFF') + dot(57, 55, 5, '#F3DEFF'));
const SOCK = shape([62, 70], cut('M7 6H40V43L56 47Q64 64 46 66H21Q5 65 7 50z', '#F6C052', 3) + rect(8, 14, 32, 9, '#FFF0B5', 3));
const ZIP = shape([24, 95], row(9, (i) => rect(5 + i % 2 * 5, i * 9, 11, 6, '#F8D79A', 2)));
const PULL = shape([28, 37], cut('M6 4H19L23 29Q20 36 10 33L4 28z', '#F9BB56') + dot(13, 12, 4, '#784F76'));
function theatre(b) {
  let by = 0, spare = 1;
  const voices = new Map(), line = b.ui.line, prop = (art, x, y, w, o) => b.put(art, { x, y, w, cls: 'day-piece', ...o });
  const pal = (art, x = 80, y = 15) => prop(art, x, y, 25, { z: 7 }), momo = b.momo.el;
  const scene = async (place) => {
    b.clear(); await b.paper(backdrop(place));
    await b.turn(by); spare = 1;
  };
  // 공용 무대의 조용한 차례도 장면마다 한 번만 다시 들려줍니다.
  const speak = async (id, to, last) => {
    const clear = line.clear;
    let attempts = 0, mic = mode();
    line.clear = () => {
  clear(); const next = mode();
  if (attempts++ && next === mic) {
    if (spare) spare--;
    else queueMicrotask(() => { if (!b.signal.aborted) to.click(); });
      }
  mic = next;
    };
    try { return await b.speak(id, { to, by: last ? 'both' : by++, chances: 2 }); } finally { line.clear = clear; }
  };
  const cue = async (id, to, reaction, { last = false, reply, from = to, retell } = {}) => {
    const onMomo = to === momo;
    momo.classList.toggle('day-listener', onMomo);
    if (last && b.duo) await b.crew.both();
    const { voice } = await speak(id, to, last);
    if (voice) voices.set(id, voice);
    to.classList.add('day-delighted');
    if (!onMomo) b.spark(to, 7);
    await reaction();
    if (reply) await b.tell(reply, { from });
    if (retell) await b.voice(voices.get(id), retell[0], retell[1], id);
    await b.wait(500);
    to.classList.remove('day-delighted'); momo.classList.remove('day-listener');
  };
  const move = (el, at, ms = 760) => b.go(el, at, ms), together = (...moves) => Promise.all(moves);
  const spring = async (el, at, ms = 1200) => {
    b.fx('boing');
    await b.go(el, at, ms, 'cubic-bezier(.23, 1.4, .48, 1)');
  };
  return { prop, pal, momo, scene, cue, move, together, spring };
}
async function morning(b) {
  const { prop, pal, momo, scene, cue, move, together, spring } = theatre(b);
  await scene('bed'); prop('bed', 52, 14, 56);
  let bear = prop('teddy-bear', 47, 19, 15, { fade: true, z: 4 });
  const pillow = prop(PILLOW, 50, 34, 25, { z: 5 }), quilt = prop(QUILT, 56, 21, 26, { z: 6 });
  await cue('day-bear', momo, async () => {
    await together(move(pillow, { x: 72, y: 23, turn: 27 }), spring(bear, { x: 47, y: 43, w: 27, fade: false }));
    await move(quilt, { x: 46, y: 61, w: 18, turn: -15 });
  }, { reply: 'day-am-bed' });
  await b.star(); await scene('hall');
  bear = pal('teddy-bear', 54, 28);
  const duck = pal('duck'), sock = prop(SOCK, 39, 21, 10, { turn: -22 });
  const left = prop('running-shoe', 47, 14, 15, { turn: 35 }), right = prop('running-shoe', 61, 14, 15, { turn: -35, flip: true });
  await cue('day-sock', momo, () => spring(sock, { x: 51, y: 27, w: 13, turn: 360 }));
  await cue('day-shoes', duck, async () => {
    await together(move(left, { x: 61, y: 25, turn: -28 }), move(right, { x: 47, y: 33, turn: 28 }));
    await together(move(left, { y: 15, turn: 0 }), move(right, { y: 15, turn: 0 }), b.hop(duck, { x: 76 }, 3, 510));
  }, { reply: 'day-am-feet' });
  await b.star(); await scene('hall');
  const rabbit = pal('rabbit-face'), basket = prop('basket', 52, 32, 34, { z: 5 });
  bear = prop('teddy-bear', 51, 30, 17, { fade: true });
  prop(SOCK, 47, 39, 6, { z: 6 });
  const hat = prop(SOCK, 54, 42, 6, { fade: true, z: 6 });
  await cue('day-bear', rabbit, async () => {
    await move(basket, { x: 62, y: 27, turn: 38 });
    await together(spring(bear, { x: 42, y: 15, w: 26, turn: -360, fade: false }), move(hat, { x: 38, y: 34, w: 12, turn: -17, fade: false }, 900));
  }, { reply: 'day-am-hat' });
  await b.star(); await scene('hall');
  const coat = prop('coat', 53, 15, 46), zip = prop(ZIP, 53, 26, 5, { z: 4 }), pull = prop(PULL, 53, 23, 7, { z: 5 }); prop('backpack', 82, 15, 19);
  await cue('day-zip', momo, () => together(move(pull, { y: 54 }, 940), move(zip, { y: 29, w: 7 }, 940), move(coat, { w: 42, turn: 5 }, 940)), { reply: 'day-am-zip' });
  await b.star(); await scene('school');
  const cat = pal('cat-face'), bag = prop('backpack', 46, 16, 30, { z: 5 }); prop('school', 53, 34, 39);
  bear = prop('teddy-bear', 46, 21, 11, { fade: true, z: 6 });
  const littleBag = prop('backpack', 53, 27, 9, { fade: true, z: 8 });
  await cue('day-school', momo, () => b.hop(bag, { x: 55, y: 16 }, 3, 620));
  await cue('day-open', cat, () => move(bag, { turn: -22, x: 49, w: 33 }));
  await cue('day-bear', cat, async () => {
    await together(spring(bear, { x: 59, y: 20, w: 26, fade: false }), move(littleBag, { x: 65, y: 21, fade: false }, 900));
    await together(b.hop(bear, { x: 46, y: 32 }, 3, 580), b.hop(littleBag, { x: 52, y: 33 }, 3, 580));
  }, { last: true, reply: 'day-am-school', retell: ['mouse', bear] });
  await b.star();
}
async function meal(b) {
  const { prop, pal, momo, scene, cue, move, together, spring } = theatre(b), table = () => prop(DESK, 54, 9, 59);
  await scene('kitchen'); table();
  const bowl = prop('bowl-with-spoon', 58, 23, 28), fork = prop(FORK, 42, 29, 7, { turn: -25 }), spoon = prop('spoon', 32, 16, 12, { fade: true, turn: -85 });
  const carrot = prop('carrot', 58, 26, 8, { fade: true, z: 5 });
  await cue('day-spoon', momo, async () => {
    await together(move(fork, { x: 40, y: 21, turn: -70 }), spring(spoon, { x: 52, y: 41, w: 20, turn: 18, fade: false }));
    await spring(carrot, { y: 53, w: 15, fade: false, turn: 25 }); b.pop(bowl);
  }, { reply: 'day-me-carrot' });
  await b.star(); await scene('table'); table();
  prop(BOWL, 53, 19, 40);
  const soup = prop(SOUP, 53, 33, 20, { fade: true }), pot = prop('bowl-with-spoon', 75, 26, 24, { z: 3 });
  await cue('day-more', momo, async () => {
    await move(pot, { x: 63, y: 44, turn: -55 }); b.fx('splash'); await together(spring(soup, { w: 34, y: 37, fade: false }), move(pot, { x: 77, y: 27, turn: 0 }, 820));
  }, { reply: 'day-me-soup' });
  await b.star(); await scene('kitchen'); table();
  const cat = pal('cat-face'), duck = pal('duck', 27, 15), pepper = prop('hot-pepper', 53, 23, 23), plain = prop('bowl-with-spoon', 66, 20, 20);
  const cup = prop('cup-with-straw', 39, 20, 16, { fade: true, z: 6 });
  await cue('day-spicy', cat, () => together(spring(pepper, { x: 67, y: 48, turn: 132, w: 12 }), move(plain, { x: 53, w: 26 })));
  await cue('day-water', duck, () => spring(cup, { x: 56, y: 27, w: 26, turn: -12, fade: false }), { reply: 'day-me-mild', from: cat });
  await b.star(); await scene('table'); table();
  const server = pal('cat-face'); prop(TRAY, 53, 22, 40);
  const rice = [0, 1, 2].map((i) => prop('cooked-rice', 61, 49, 9, { fade: true, z: 3 + i }));
  await cue('day-more', server, async () => {
    for (const [i, pile] of rice.entries()) await spring(pile, { x: 50 + i * 3, y: 26 + i * 8, w: 22 - i * 4, turn: i * 10, fade: false }, 570);
    b.shake(rice[2]);
  });
  const scoop = prop('spoon', 35, 21, 19, { turn: -65 });
  await cue('day-spoon', server, () => spring(scoop, { x: 51, y: 34, turn: 35 }), { reply: 'day-me-rice' });
  await b.star(); await scene('pantry');
  const bear = pal('teddy-bear'), fruit = prop('basket', 62, 41, 20, { z: 4 }), plate = prop(TRAY, 52, 13, 48);
  const eyes = [46, 58].map((x) => prop(shape([20, 20], dot(10, 10, 9, '#754965')), x, 33, 4)), banana = prop('banana', 63, 42, 10, { z: 5 });
  await cue('day-wait', bear, () => together(move(fruit, { turn: 31 }), ...eyes.map((eye) => spring(eye, { y: 38 }, 700))));
  await cue('day-more', bear, async () => {
    await spring(banana, { x: 52, y: 19, w: 27, turn: -35 }); b.pop(plate);
    await move(prop('banana', 63, 34, 10), { x: 79, y: 24, w: 15, turn: -38 }, 900);
  }, { last: true, reply: 'day-me-smile', retell: ['giant', bear] });
  await b.star();
}
async function outing(b) {
  const { prop, pal, momo, scene, cue, move, together, spring } = theatre(b);
  await scene('lift');
  const car = prop('elevator', 57, 35, 44), arrow = prop(ARROW, 57, 69, 10, { z: 5 }), doors = [48, 66].map((x, i) => prop(DOOR, x, 37, 17, { z: 4, flip: !!i }));
  const basket = prop('basket', 57, 38, 14, { fade: true, z: 6 });
  await cue('day-down', momo, async () => {
    b.fx('bell'); b.fx('down', { t: 1.3 }); await together(move(car, { y: 12 }, 1350), move(arrow, { y: 48 }, 1350), ...doors.map((d) => move(d, { y: 14 }, 1350)));
  });
  await cue('day-open', momo, () => together(move(doors[0], { x: 42 }), move(doors[1], { x: 72 }), spring(basket, { y: 21, fade: false })), { reply: 'day-out-lobby' });
  await b.star(); await scene('rain');
  const cat = pal('cat-face'), umbrella = prop('umbrella', 51, 24, 18, { turn: -45, z: 9 }); prop('cloud', 58, 63, 31);
  const drops = [35, 49, 62, 73].map((x, i) => prop(BUBBLE, x, 48 + i % 2 * 9, 5, { z: 2, cls: 'day-piece day-drop' }));
  await cue('day-rain', cat, async () => {
    await spring(umbrella, { x: 50, y: 49, w: 32, turn: 180 });
    await together(move(umbrella, { turn: 360, x: 55 }), ...drops.map((d) => move(d, { y: 16, fade: true }, 840)));
  }, { reply: 'day-out-rain' });
  await b.star(); await scene('hill'); prop(HILL, 40, 11, 95, { z: 0 });
  const duck = pal('duck', 37, 50), bear = pal('teddy-bear', 76, 18), cart = prop(CART, 41, 38, 36, { z: 8 });
  await cue('day-wait', duck, () => together(move(cart, { turn: -12 }), b.hop(bear, { x: 50, y: 47 }, 3, 560)));
  await cue('day-down', duck, () => together(move(duck, { x: 64, y: 29 }, 1720), move(bear, { x: 77, y: 28 }, 1720), move(cart, { x: 70, y: 18, turn: 9 }, 1720)), { reply: 'day-out-cart' });
  await b.star(); await scene('pond');
  const walker = pal('teddy-bear', 80, 16), puddle = prop(WATER, 57, 16, 44);
  const mirror = prop('teddy-bear', 63, 17, 13, { turn: 180, fade: true, flip: true, cls: 'day-piece day-reflection' });
  await cue('day-puddle', walker, async () => {
    b.shake(puddle);
    await b.hop(walker, { x: 61, y: 38 }, 3, 530);
    await move(mirror, { fade: false, x: 61, y: 28 });
    await b.hop(walker, { x: 35, y: 22 }, 3, 480);
  }, { reply: 'day-out-dry' });
  await b.star(); await scene('pond');
  prop(HILL, 38, 11, 68, { z: 0 });
  const rabbit = pal('rabbit-face', 39, 49), train = prop('locomotive', 43, 29, 40, { z: 8 }), keeper = pal('teddy-bear'); prop(WATER, 54, 11, 56);
  const boat = prop(BOAT, 71, 24, 10, { fade: true }), lid = prop('basket', 57, 22, 21, { z: 9 });
  await cue('day-down', rabbit, () => together(move(train, { x: 30, y: 13 }, 1460), move(rabbit, { x: 26, y: 33 }, 1460)));
  await cue('day-open', keeper, async () => {
    await together(move(lid, { x: 68, turn: 42 }), spring(boat, { x: 57, y: 20, w: 26, fade: false }));
    await move(prop('umbrella', 64, 22, 11), { x: 52, y: 28, w: 17, turn: -20 }, 820);
    await move(boat, { x: 48, y: 17, turn: -6 }, 900);
  }, { last: true, reply: 'day-out-boat', retell: ['cave', boat] });
  await b.star();
}
async function playground(b) {
  const { prop, pal, momo, scene, cue, move, together, spring } = theatre(b);
  await scene('park');
  let bear = pal('teddy-bear', 45, 18);
  const rabbit = pal('rabbit-face'), duck = pal('duck', 62, 15);
  for (const [i, x] of [32, 45, 58, 71].entries()) prop('foot', x, 13 + i % 2 * 7, 9, { turn: i % 2 ? -18 : 18 });
  await cue('day-play', rabbit, async () => {
    await b.hop(rabbit, { x: 83 }, 2, 520);
    for (const pal of [bear, duck, rabbit]) { b.pop(pal); await b.wait(400); }
  }, { reply: 'day-pl-room' });
  await b.star(); await scene('grove');
  prop(SWING, 57, 13, 48);
  const seat = prop(SEAT, 57, 21, 25, { cls: 'day-piece day-seat' });
  bear = prop('teddy-bear', 57, 25, 19, { z: 4, cls: 'day-piece day-rider' });
  const swing = async (angles) => {
    for (const turn of angles) { b.fx('wind', { t: 0.7 }); await together(move(seat, { turn }, 710), move(bear, { x: 57 + turn * .32, y: 25 + Math.abs(turn) * .15, turn }, 710)); }
  };
  await cue('day-push', momo, () => swing([12, -8, 0]));
  await cue('day-again', momo, () => swing([38, -34, 24, -16, 0]), { reply: 'day-pl-ears' });
  await b.star(); await scene('park');
  const slidePal = pal('rabbit-face'); prop('playground-slide', 55, 21, 52);
  bear = prop('teddy-bear', 41, 14, 22, { z: 5 });
  prop('star', 67, 12, 15);
  await cue('day-again', slidePal, async () => {
    await b.hop(bear, { x: 46, y: 56 }, 3, 480);
    b.fx('down', { t: 0.8 }); await move(bear, { x: 68, y: 16, turn: 22 }, 790);
    await b.hop(bear, { x: 67 }, 1, 880);
  }, { reply: 'day-pl-slide' });
  await b.star(); await scene('grove');
  const cat = pal('cat-face'), kite = prop('kite', 52, 56, 23, { turn: -15 }), paw = prop('waving-hand', 65, 29, 12, { fade: true, z: 5 });
  prop('deciduous-tree', 40, 13, 48, { z: 0 });
  await cue('day-reach', cat, async () => {
    await spring(paw, { x: 59, y: 59, fade: false, turn: 15 });
    await together(move(kite, { x: 52, y: 31, turn: 20 }), move(paw, { y: 34, fade: true }));
  }, { reply: 'day-pl-kite' });
  await b.star(); await scene('park');
  const driver = pal('duck'), friend = pal('teddy-bear', 37, 17), tail = prop('kite', 51, 19, 23, { z: 3 });
  const parade = [0, 1, 2].map((i) => prop('duck', 55 + i * 7, 19, 7, { fade: true }));
  await cue('day-play', friend, () => together(b.hop(friend, { x: 37, y: 22 }, 3, 500), spring(tail, { y: 34, turn: -20 })));
  const fan = prop('waving-hand', 76, 22, 13, { turn: -55 });
  await cue('day-push', driver, () => together(move(fan, { turn: 52 }), spring(tail, { y: 42, turn: 17 })));
  await cue('day-again', driver, async () => {
    await spring(tail, { x: 61, y: 60, turn: 13 }, 1090);
    for (const [i, flag] of parade.entries()) await spring(flag, { x: 58 - i * 8, y: 52 - i * 7, w: 11, fade: false }, 530);
  }, { last: true, reply: 'day-pl-parade', retell: ['mouse', driver] });
  await b.star();
}
async function bedtime(b) {
  b.music('night');
  const { prop, pal, momo, scene, cue, move, together, spring } = theatre(b);
  await scene('bath'); prop('bathtub', 54, 14, 55);
  prop('duck', 67, 34, 17);
  const bubbles = [31, 40, 50, 59, 69].map((x) => prop(BUBBLE, x, 28, 9, { fade: true, z: 4, cls: 'day-piece day-bubble' }));
  await cue('day-bubbles', momo, async () => {
    await together(...bubbles.map((bubble, i) => spring(bubble, { y: 40 + i % 3 * 9, w: 11 + i % 3 * 4, fade: false }, 950 + i * 180)));
    await spring(bubbles[0], { x: 20, y: 29, w: 20 });
  }, { reply: 'day-pm-beard' });
  await b.star(); await scene('bath');
  const bear = pal('teddy-bear', 63, 29), towel = prop(TOWEL, 45, 40, 23, { turn: -14, z: 6 });
  await cue('day-towel', momo, async () => {
    await spring(towel, { x: 59, y: 25, w: 28, turn: 24 });
    await together(move(towel, { x: 51, y: 28, turn: -38 }), b.hop(bear, { x: 60, y: 27 }, 2, 720));
  }, { reply: 'day-pm-cape' });
  await b.star(); await scene('bath');
  const duck = pal('duck', 72, 15), brush = prop('toothbrush', 46, 19, 22, { turn: -22 });
  const cup = prop('cup-with-straw', 53, 18, 20), foam = prop('bubbles', 50, 35, 19, { fade: true, z: 4 });
  const nook = prop(DOOR, 88, 14, 14, { turn: 12, z: 3 });
  await cue('day-brush', momo, async () => {
    await spring(brush, { x: 44, y: 43, w: 29, turn: 38 });
    for (const turn of [14, 38, 14]) await move(brush, { turn }, 320);
    await move(brush, { x: 54, y: 26, w: 15, turn: -15 }); b.shake(cup);
  });
  await cue('day-bubbles', duck, () => spring(foam, { x: 55, y: 53, w: 24, fade: false }));
  await cue('day-night', duck, async () => {
    await b.hop(duck, { x: 86, y: 17 }, 2, 540);
    await together(move(duck, { fade: true, size: .3 }), move(nook, { turn: 0, z: 8 }));
  }, { reply: 'day-pm-duck', from: momo });
  await b.star(); await scene('book');
  const book = prop('open-book', 52, 11, 43, { turn: -12 }), whale = prop('whale', 55, 16, 23, { fade: true, z: 7 });
  await cue('day-read', momo, () => together(move(book, { turn: 0, w: 45 }), spring(whale, { y: 40, w: 30, fade: false })));
  await cue('day-night', whale, async () => {
    b.fx('squish'); await move(whale, { y: 19, w: 12, fade: true });
    await move(book, { w: 26, turn: -22 });
  }, { reply: 'day-pm-whale', from: momo });
  await b.star(); await scene('night');
  prop('bed', 58, 15, 54);
  const sleeper = pal('teddy-bear', 57, 34), cover = prop(QUILT, 58, 18, 31, { z: 8 }), moon = prop('crescent-moon', 78, 62, 14);
  const snore = prop(BUBBLE, 66, 51, 9, { fade: true, z: 9, cls: 'day-piece day-snore' });
  await cue('day-night', sleeper, async () => {
    await together(move(cover, { y: 32, turn: -6 }), move(moon, { size: .68, fade: true }, 1120));
    await together(move(sleeper, { turn: -7 }), spring(snore, { w: 15, y: 48, fade: false }));
  }, { last: true, reply: 'day-pm-snore', from: momo, retell: ['mouse', sleeper] });
  await b.star();
}
export async function play(root, { signal, home, finish }) {
  const b = openBoard(root, { signal, home, finish }, 'day', 5), [story] = fresh([morning, meal, outing, playground, bedtime], 1, (story) => story.name);
  // 이야기가 끝나기 전에는 공용 무대의 쉼표에서도 저절로 돌아옵니다.
  const stage = root.parentElement, wake = new MutationObserver(() => stage.querySelector(':scope > .nap')?.click());
  if (b.auto) wake.observe(stage, { childList: true });
  try { await story(b); } finally { wake.disconnect(); }
  await b.end();
}
