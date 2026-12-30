// 몸으로 놀아요. 모모와 동물이 네 별을 켜면 달도 무대로 내려옵니다.
import { h, shuffle, one } from '../ui.js';
import { openBoard } from '../board.js';
import { at, cloud, cut, over, ply, put, row, tree, wide } from '../paper.js';
import { star } from '../scenery.js';

const CLAP = { key: 'clap', id: 'moves-clap', art: 'clapping-hands', pal: 'dog-face', cue: 'together', colors: ['#6757AD', '#9C78CF', '#FFD39C', '#F69F82'] };
const NOSE = { key: 'nose', id: 'moves-nose', art: 'nose', pal: 'cat-face', cue: 'moves-paws', colors: ['#286A82', '#509EA0', '#C3EAAE', '#81C899'] };
const TURN = { key: 'turn', id: 'moves-turn', pal: 'frog', cue: 'together', colors: ['#4D4E9A', '#797BD4', '#C5B8F7', '#9F88DC'] };
const STAMP = { key: 'stamp', id: 'moves-stamp', art: 'foot', pal: 'octopus', cue: 'moves-socks', colors: ['#813F75', '#B46391', '#FFC5AF', '#EF8C9E'] };
const NIGHT = ['#36346D', '#555392', '#A09DCB', '#7979AD'];
const ICE = ['#365DA0', '#639BCC', '#C8F4FF', '#96CCE8'];
const DAWN = ['#7550AC', '#AA73C6', '#FFDB8D', '#F7AE76'];
const LAMPS = [16, 32, 48, 64];

const ARROW = { box: [100, 100], svg: cut('M18 57a34 34 0 1 1 55 22l-2 12-28-9 22-22 3 8A23 23 0 1 0 29 56z', '#FFD764', 3) };
const LEAF = { box: [180, 60], svg: cut('M7 34Q15 1 91 4Q159 1 173 29L106 32L159 51Q124 62 54 54Q12 52 7 34z', '#75D782', 4) + '<path fill="#D4FAA4" d="M18 31Q60 14 146 20Q65 20 18 36z"/>' };
const WHISKERS = { box: [168, 42], svg: cut('M74 24L2 5Q1 10 72 29L5 37L73 34zM94 24L165 5Q166 10 96 29L163 37L95 34z', '#FFF4D4', 2, '#FFFFFF') };
const SHOE = { box: [80, 78], svg: cut('M25 3H63V50Q64 58 73 59V72H11Q3 72 4 64Q4 53 22 50z', '#FFAD56', 4) + '<path fill="#FFF0A6" d="M25 8H61V21H24zM7 65H72V72H8z"/>' };
const STEP = { box: [150, 36], svg: cut('M16 2H133L149 17V29H2V17z', '#9E9DE5', 4) + '<path fill="#D9F6FF" d="M16 2H133L149 17H2z"/>' };
const CAPE = { box: [126, 106], svg: cut('M46 4H82Q95 56 124 94Q73 114 2 96Q34 53 46 4z', '#ED5582', 3) + put(60, 73, star(17, '#FFE182')) };
const BURST = { box: [170, 104], svg: row(9, (i) => put(8 + i * 19, 12 + (i * 31) % 86, star(i % 2 ? 9 : 12, ['#FFD761', '#FF9DAB', '#C4F8EF'][i % 3]), i * 17)) };

// 가운데를 비운 채, 다른 색의 하늘과 옆 종이를 겹칩니다.
const hall = ([sky, hill, floor, edge]) => (f) => [
  ply('', wide(`<rect width="1600" height="1000" fill="${sky}"/>${cut(`M-20 ${f - 126}Q220 ${f - 305} 510 ${f - 172}T1110 ${f - 192}Q1410 ${f - 315} 1620 ${f - 152}V1100H-20z`, hill, 7)}`)),
  ply('', wide(over(row(20, (i) => put(37 + i * 82, 83 + (i * 107) % 380, star(6 + (i * 5) % 11, i % 3 ? '#CEC8F5' : '#FFE3A4'))) +
    cloud(190, 220, .68, 0, hill, '#D6CBFB') + cloud(1450, 264, .9, 2, hill, '#D6CBFB')))),
  ply('', at('bl', 24, 62, [260, 430], over(tree(46, 370, 1.35, 'fir', hill) + tree(156, 401, 1.7, 'tall', sky))) +
    at('br', 20, 61, [260, 430], over(tree(176, 390, 1.6, 'tall', sky) + tree(235, 363, 1.23, 'fir', hill)))),
  ply('', wide(cut(`M0 ${f}Q800 ${f - 37} 1600 ${f}V1100H0z`, floor, 9) +
    `<path d="M0 ${f + 86}Q800 ${f + 37} 1600 ${f + 86}V1100H0z" fill="${edge}"/>`)),
];

const classed = (name) => h('i', { class: `moves-${name}`, 'aria-hidden': 'true' });
const stageBeats = (face, speed) => {
  face.style.setProperty('--moves-beat', `${speed}ms`);
  face.append(h('span', { class: 'moves-beats', 'aria-hidden': 'true' }, [0, 1, 2, 3].map((i) => h('i', { style: { '--moves-i': i } }))));
};

// 한 장면에서 다시 들려주는 말은 한 번이면 충분합니다.
async function sayMove(b, id, to, by, retry) {
  const { line } = b.ui, { sing } = line, stage = b.root.parentElement;
  let first = true;
  line.sing = (clip, duration) => {
    if (clip === id && b.auto) {
      if (first) first = false;
      else if (retry.left) retry.left--;
      else { to.click(); return; }
    }
    sing(clip, duration);
  };
  const watch = new MutationObserver(() => stage.querySelector(':scope > .nap')?.click());
  if (b.auto && stage) watch.observe(stage, { childList: true });
  try { return await b.speak(id, { to, by, chances: retry.left + 1 }); }
  finally { watch.disconnect(); line.sing = sing; }
}

async function momoMoves(b, move, momo, curtains) {
  const { key, art } = move;
  if (key === 'clap') {
    const hands = b.put(art, { x: 38, y: 28, w: 20, z: 7, cls: 'moves-hands' });
    b.fx('knock');
    await b.wait(380);
    b.fx('pop');
    b.spark(hands);
    curtains.classList.add('moves-open');
    b.fx('whoosh');
    await b.momo.act('cheer');
    hands.remove();
  } else if (key === 'nose') {
    momo.classList.add('moves-touch');
    const nose = b.put(art, { x: 39, y: 37, w: 10, z: 7 });
    b.fx('honk');
    await b.go(nose, { x: 26, y: 44 }, 500);
    await b.go(nose, { x: 19, y: 52, turn: -35 }, 450);
    b.pop(nose);
    await b.momo.act('surprise');
    momo.classList.remove('moves-touch');
    nose.remove();
  } else if (key === 'turn') {
    const cape = b.put(CAPE, { x: 26, y: 22, w: 28, z: 4, cls: 'moves-cape' });
    b.fx('wind');
    b.go(momo, { turn: 360 }, 890).catch(() => {});
    await b.go(cape, { x: 40, y: 28, turn: 380 }, 890);
    for (const x of [36, 30, 26]) await b.go(cape, { x, turn: 320 + x * 2, y: 22 }, 360);
    await b.go(momo, { turn: 0 }, 0);
    cape.remove();
  } else {
    const socks = [-1, 1].map((s) => b.put('socks', { x: 26 + s * 5, y: 23, w: 13, z: 7, flip: s < 0 }));
    await b.momo.act('jump');
    b.fx('thud');
    b.go(socks[0], { x: 12, y: 45, turn: -145 }, 620).catch(() => {});
    await b.go(socks[1], { x: 47, y: 51, turn: 160 }, 620);
    await b.go(socks[0], { x: 13, y: 8, turn: -360, fade: true }, 550);
    await b.go(socks[1], { x: 47, y: 8, turn: 360, fade: true }, 550);
    socks.forEach((sock) => sock.remove());
  }
}

// 반짝이는 손을 따라가고, 몸을 움직이면 전구에 빛이 빨리 모입니다.
async function together(b, move, pal, lamp) {
  const { key } = move, made = [];
  const putAt = (shape, x, y, w, z, cls) => { const el = b.put(shape, { x, y, w, z, cls }); made.push(el); return el; };
  const ripple = putAt(h('span', { class: 'moves-wave' }), 62, 17, 54, 3, 'moves-ripple');
  if (key === 'clap') putAt(BURST, 62, 42, 57, 7, 'moves-burst');
  if (key === 'nose') putAt(WHISKERS, 62, 30, 46, 7, 'moves-whiskers');
  if (key === 'turn') putAt(LEAF, 62, 18, 54, 4, 'moves-leaf');
  if (key === 'stamp') for (let i = 0; i < 8; i++) {
    const boot = putAt(SHOE, 42 + i * 5.7, 22 - Math.abs(i - 3.5) * 1.2, 10, 7, 'moves-boot');
    boot.style.setProperty('--moves-i', i);
  }
  pal.classList.add('moves-playing', `moves-${key}`);
  b.fx({ clap: 'pop', nose: 'boing', turn: 'whoosh', stamp: 'tap' }[key]);
  let eyes, closed = false, charge = 0;
  b.eyes().then((camera) => { if (closed) camera?.close(); else eyes = camera; }).catch(() => {});
  try {
    for (let beat = 0; beat < 12; beat++) {
      const motion = eyes?.moving() || 0;
      charge = Math.min(1, charge + (1 + motion * 2.1) / 12);
      ripple.style.setProperty('--moves-reach', 1 + motion * .62);
      lamp.style.setProperty('--moves-charge', charge);
      if (charge >= .999 && !lamp.classList.contains('moves-lit')) { lamp.classList.add('moves-lit'); b.fx('star'); }
      await b.wait(300);
    }
  } finally { closed = true; eyes?.close(); }
  pal.classList.remove('moves-playing');
  made.forEach((el) => el.remove());
}

// 동물마다 별이 전구까지 가는 길도 다릅니다.
async function sendLight(b, key, pal, lamp, x) {
  const light = b.put('star', { x: 62, y: 38, w: 12, z: 7 });
  const route = {
    clap: [[72, 48, 460], [49, 58, 720], [68, 70, 720], [x, 63, 900]],
    nose: [[83, 30, 520], [71, 25, 620], [53, 38, 720], [x, 63, 940]],
    turn: [[54, 26, 600], [39, 36, 700], [48, 56, 740], [x, 63, 820]],
    stamp: [[62, 27, 480], [53, 36, 560], [46, 47, 560], [39, 59, 560], [x, 63, 680]],
  }[key];
  b.pop(light);
  await b.wait(600);
  for (const [i, [a, y, ms]] of route.entries()) {
    b.fx('drip');
    await b.go(light, { x: a, y, turn: (i + 1) * 72 }, ms, 'ease-in-out');
  }
  light.remove();
  b.spark(lamp, 16);
  b.pop(pal);
  await b.wait(850);
}

export async function play(root, { signal, home, finish }) {
  const b = openBoard(root, { signal, home, finish }, 'moves', 5);
  const moves = [CLAP, ...shuffle([NOSE, TURN, STAMP])], last = one([CLAP, STAMP]);
  const voices = new Map();
  b.preload([...moves.flatMap(({ id, cue }) => [id, cue]), 'moves-door', 'moves-freeze', 'moves-moon-turn', 'moves-end']);
  const curtains = h('div', { class: 'moves-curtains', 'aria-hidden': 'true' }, classed('drape'), classed('drape'));
  b.scene.prepend(curtains);
  const lamps = LAMPS.map((x) => b.put('star', { x, y: 62, w: 11, z: 4, cls: 'moves-lamp' }));
  const moon = b.put('crescent-moon', { x: 81, y: 60, w: 23, turn: -9, z: 5, cls: 'moves-moon moves-asleep' });
  moon.querySelector('.fig').append(classed('moon-eye'), classed('moon-cheek'));
  stageBeats(moon, 470);
  const momo = b.put(b.momo.el, { x: 26, y: 22, w: 32, z: 5, cls: 'moves-momo' });
  stageBeats(momo, 670);
  await b.paper(hall(NIGHT));
  await b.tell('moves-door');

  for (const [i, move] of moves.entries()) {
    const by = i * 2, retry = { left: 1 };
    if (i) await b.paper(hall(move.colors));
    await b.turn(by);
    momo.style.setProperty('--moves-beat', `${670 - i * 40}ms`);
    const { voice } = await sayMove(b, move.id, momo, by, retry);
    if (voice) voices.set(move.id, voice);
    await momoMoves(b, move, momo, curtains);
    if (!i) await b.paper(hall(move.colors));
    const pal = b.put(move.pal, { x: 76, y: 18, w: 23, z: 6, fade: true, cls: 'moves-pal' });
    stageBeats(pal, 600 - i * 40);
    b.fx('steps');
    await b.go(pal, { x: 62, y: 23, w: 34, fade: false }, 900);
    await b.hop(pal, {}, 2, 500);
    await b.tell(move.cue, { from: move === STAMP ? momo : pal });
    const hint = b.put(move.art || ARROW, { x: 62, y: 12, w: 13, z: 6, cls: 'moves-hint' });
    const reply = await sayMove(b, move.id, pal, by + 1, retry);
    if (reply.voice) voices.set(move.id, reply.voice);
    await together(b, move, pal, lamps[i]);
    hint.remove();
    await sendLight(b, move.key, pal, lamps[i], LAMPS[i]);
    await b.star();
    await b.go(pal, { x: 83, y: 16, w: 23, fade: true }, 800);
    pal.remove();
  }

  await b.paper(hall(ICE));
  await b.turn(8);
  const ice = b.put({ box: [135, 130], svg: cut('M20 3L108 12L133 62L113 123L27 127L2 77z', '#C9F5FF', 3) }, { x: 26, y: 19, w: 37, z: 4, cls: 'moves-ice' });
  momo.classList.add('moves-frozen');
  await b.tell('moves-freeze');
  await b.wait(1620);
  const sign = b.put(last.art, { x: 73, y: 38, w: 16, z: 5, cls: 'moves-hint' });
  await b.tell('moves-moon-turn', { from: momo });
  if (b.duo) await b.crew.both();
  const { voice } = await sayMove(b, last.id, moon, 'both', { left: 1 });
  b.fx('tada');
  moon.classList.replace('moves-asleep', 'moves-awake');
  moon.querySelector('.fig').append(classed('moon-feet'));
  momo.classList.remove('moves-frozen');
  ice.remove(); sign.remove();
  const steps = [0, 1, 2, 3].map((i) => b.put(STEP, { x: 80 - 9 * i, y: 53 - 10 * i, w: 18, z: 4, cls: 'moves-step' }));
  await b.paper(hall(DAWN));
  for (const [i, step] of steps.entries()) {
    step.classList.add('moves-step-lit');
    await b.hop(moon, { x: 80 - 9 * i, y: 57 - 10 * i }, 1, 570);
  }
  await b.go(moon, { x: 55, y: 17, w: 32, turn: 0 }, 650);
  await b.voice(voices.get(last.id) || voice, 'mouse', moon, last.id);
  voices.clear();
  await b.tell('moves-end', { from: momo });
  b.party();
  moon.classList.add('moves-dance');
  await b.momo.act('dance');
  await b.hop(moon, { x: 68, y: 23 }, 2, 540);
  await b.momo.act('dance');
  await b.star();
  await b.end();
}
