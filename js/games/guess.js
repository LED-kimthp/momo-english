// 그림자 극장. 아이가 부른 것은 모두 막 뒤에 있다가, 진짜 그림자와 함께 객석에 앉습니다.
import { openBoard } from '../board.js';
import { SOUNDS, WORDS, sentence, word } from '../content.js';
import { createMomo } from '../momo.js';
import { cut, over, ply, put, row, scallop, wide } from '../paper.js';
import { star } from '../scenery.js';
import { fresh } from '../today.js';
import { art, calm, h, one, shuffle } from '../ui.js';

const SHOWS = [
  { id: 'double', cast: ['elephant', 'bear', 'cow'], extra: ['top-hat', 'mouse-face'], fx: 'spring' },
  { id: 'upside', cast: ['duck', 'fish', 'banana'], fx: 'zip' },
  { id: 'pile', cast: ['train', 'rocket', 'bus'], extra: ['carrot', 'top-hat', 'star'], fx: 'roll' },
  { id: 'dance', cast: ['frog', 'lion', 'monkey'], fx: 'squish' },
  { id: 'peek', cast: ['rabbit', 'cat', 'dog'], fx: 'steps' },
  { id: 'echo', cast: ['pig', 'dog', 'cow'], fx: 'knock' },
];
const SETS = [
  ['elephant', 'bear', 'cow', 'pig'], ['duck', 'fish', 'banana', 'boat'], ['train', 'rocket', 'bus', 'fire-truck', 'car'],
  ['frog', 'lion', 'monkey', 'cat'], ['rabbit', 'cat', 'dog', 'carrot'], ['pig', 'dog', 'cow', 'bear'],
];
const FOOD = ['apple', 'banana', 'egg', 'carrot', 'cookie', 'pizza'];
const SKY = ['sun', 'moon', 'star', 'flower', 'tree', 'cloud'];
const ITS = WORDS.filter((w) => ['animals', 'go'].includes(w.theme) || FOOD.includes(w.id) || SKY.includes(w.id)).map((w) => `its-${w.id}`);
const SPELLS = ['magic-big', 'magic-small', 'magic-frog', 'moves-turn', 'make-horns', 'make-hat', 'make-ears', 'day-rain'];
const SOUNDS_OF = { car: 'honk', bus: 'honk', 'fire-truck': 'honk', train: 'train', rocket: 'rocket', duck: 'splash', frog: 'boing', fish: 'bubble',
  elephant: 'thunder', bear: 'thud', rabbit: 'spring', cow: 'bell', banana: 'slide', cookie: 'crunch', star: 'sparkle', cloud: 'wind' };
const SEATS = [12, 31, 50, 69, 88, 22, 40, 60, 78];
const COLORS = ['#FFB763', '#FF8CA9', '#9DE8D8', '#AD9AEF', '#FFDA7C'];
const HORNS = cut('M4 52Q-1 25 16 3Q12 23 34 43L37 54ZM56 54Q79 23 74 3Q97 24 96 52Z', '#FF9865', 3);
const EARS = cut('M15 70Q-7 59 2 23Q7-2 22 6Q38 18 38 69ZM62 69Q63 19 77 6Q94-3 98 23Q107 56 85 70Z', '#FFCDE4', 3) +
  '<path d="M19 60Q7 37 15 17Q28 33 28 62ZM72 62Q72 33 85 17Q93 37 81 60Z" fill="#E972A9"/>';
const LAMP = cut('M37 23V12a13 13 0 0 1 26 0v11h-6V12a7 7 0 0 0-14 0v11z', '#FFDC8A', 2) +
  cut('M16 23H83L76 79H24Z', '#F6AF52', 3) + cut('M27 32H72L68 69H32Z', '#FFF4B6', 2) +
  '<path d="M47 67q-17-9 4-32-1 10 7 16 5 12-8 17z" fill="#FF9D46"/>' +
  cut('M9 20H92V30H9ZM19 76H82V89H19Z', '#FFC568', 3);
const cushion = (color) => ({ box: [120, 45], svg:
  cut('M6 25Q5 2 58 1Q114 0 114 25Q111 42 59 42Q9 43 6 25Z', color, 4) +
  '<path d="M17 21Q34 7 61 9Q86 9 103 20M14 31Q57 49 107 29" fill="none" stroke="#FFF5DA" stroke-width="2" opacity=".65"/>' });

function hall(floor) {
  const trim = `M0 ${floor - 15}L1600 ${floor - 11}V${floor + 18}H0z`;
  const wing = cut(`M0 0H295Q218 170 174 340Q133 520 180 ${floor - 36}Q75 ${floor - 12} 0 ${floor - 48}Z`, '#6E315D', 9);
  return [
    ply('guess-wall', wide('<rect width="1600" height="1000" fill="#252043"/>' +
      '<path d="M155 900V479C155 49 1420 22 1445 479V900z" fill="#332752"/><path d="M266 900V495C266 144 1330 117 1334 495V900z" fill="#463260"/>' +
      row(30, (i) => put(100 + i * 53 % 1400, 146 + i * 83 % 580, star(5 + i % 3 * 3, i % 3 ? '#806A9B' : '#E7B773'))))),
    ply('guess-wings', wide(over(wing + `<g transform="translate(1600 0) scale(-1 1)">${wing}</g>` +
      cut(scallop(1600, 118, 12, 22), '#51284F', 7) +
      `<path d="M0 ${floor * .64}Q97 ${floor * .72} 166 ${floor * .59}M1600 ${floor * .64}Q1503 ${floor * .72} 1434 ${floor * .59}"
        fill="none" stroke="#E6A75E" stroke-width="9"/>`))),
    ply('guess-floor', wide(over(cut(trim, '#D58A67', 5) + cut(`M0 ${floor}H1600V1020H0z`, '#673F65', 6) +
      row(11, (i) => `<path d="M${i * 160} ${floor + 6}L${800 + (i - 5) * 239} 1100" stroke="#AB6780" stroke-width="4" opacity=".58"/>`)))),
  ];
}

function theater(box) {
  const light = h('div', { class: 'guess-light' }), screen = h('div', { class: 'guess-sheet' }, light);
  const halves = ['left', 'right'].map((side) => h('div', { class: `guess-rip guess-rip-${side}` }));
  const frame = h('div', { class: 'guess-frame', 'aria-hidden': 'true' },
    h('div', { class: 'guess-recess' }), screen, ...halves,
    h('div', { class: 'guess-rail' }, Array.from({ length: 9 }, () => h('i', { class: 'guess-bulb' }))),
    h('div', { class: 'guess-sill' }));
  box.prepend(frame);
  return { frame, screen };
}

function puppet(picture, extras = []) {
  const face = art(picture);
  const wear = h('span', { class: 'guess-costume' }, extras.map((p, i) => art(p, `guess-piece guess-piece-${i}`)));
  return { el: h('div', { class: 'guess-puppet' }, face, wear), face, wear };
}

function dress(wear, id) {
  if (id === 'make-hat') wear.append(art('top-hat', 'guess-hat'));
  else {
    const svg = id === 'make-horns' ? HORNS : EARS;
    wear.append(h('span', { class: id === 'make-horns' ? 'guess-horns' : 'guess-ears', html: `<svg viewBox="0 0 102 74">${svg}</svg>` }));
  }
}

function rain(offset = 0) {
  return h('div', { class: 'guess-rain' }, Array.from({ length: 17 }, (_, i) => h('i', { style: {
    '--guess-drop-x': `${(i * 37 + 8 + offset * 13) % 98}%`, '--guess-drop-delay': `${((i + offset) % 6) * -.106}s`,
  } })));
}

function pileUp(guests) {
  const base = Math.ceil(guests.length / 2), rest = guests.length - base;
  const rows = [base, Math.ceil(rest / 2), Math.floor(rest / 2)];
  let start = 0;
  return rows.flatMap((count, row) => {
    const group = guests.slice(start, start + count);
    start += count;
    return group.map((guest, i) => {
      const side = i - (count - 1) / 2;
      return { guest, at: { x: 50 + side * 10, y: 15 + row * 12, w: 19 - row * 2, z: 8, turn: side * 11 } };
    });
  });
}

function flutter(layer, x, y, color, count = 14) {
  if (calm()) return null;
  const bits = h('div', { class: 'guess-flutter', 'aria-hidden': 'true', style: { left: x, top: y, '--guess-bit': color } },
    Array.from({ length: count }, (_, i) => h('i', { style: {
      '--guess-angle': `${i * 360 / count}deg`, '--guess-far': `${8 + i % 5 * 3}cqmin`, '--guess-delay': `${i % 4 * 35}ms`,
    } })));
  layer.append(bits);
  return bits;
}

const glide = (b, el, to, ms, ease) => b.go(el, to, ms, ease).catch(() => {});
const utter = (b, r, as, el, id) => b.voice(r.voice, as, el, id);
const animal = (id) => SOUNDS.some((s) => s.id === id) ? `said-${id}` : null;
const noise = (p) => SOUNDS_OF[p.id] || (p.theme === 'food' ? 'pop' : p.theme === 'go' ? 'whoosh' : 'boing');

export async function play(root, { signal, home, finish }) {
  const b = openBoard(root, { signal, home, finish }, 'guess', 5);
  root.classList.add('guess-theater');
  const { frame, screen } = theater(b.box);
  const lamp = b.put({ box: [100, 94], svg: LAMP }, { x: 8, y: 31, w: 11, z: 4, cls: 'guess-lamp', sound: '' });
  const audience = [], cast = new Set();
  let turn = 0, alternate = one([true, false]);
  // 목소리 크기를 모르는 기기에서는 작고 크게 번갈아 나옵니다.
  function power(r) {
    alternate = !alternate;
    return r.loud ?? (alternate ? .76 : .29);
  }
  const stopMeter = b.onVoice((v) => {
    if (document.body.classList.contains('hearing')) b.scene.style.setProperty('--guess-level', v.toFixed(2));
  });

  async function listen(fn) {
    try { return await fn(); }
    finally { b.scene.style.removeProperty('--guess-level'); }
  }

  async function takeSeat(p, el, r, as) {
    const i = audience.length, x = SEATS[i], y = i < 5 ? 3 : 12, w = i < 5 ? 16 : 14;
    const seat = b.put(cushion(COLORS[i % COLORS.length]), { x, y: y - 2, w: w + 3, z: i < 5 ? 5 : 4, sound: '' });
    const land = { x, y, w, z: i < 5 ? 7 : 6, turn: 0 };
    const roll = p.theme === 'go' || p.theme === 'food';
    b.fx(roll ? 'roll' : 'up', { at: x / 100, t: .7, size: .8 });
    await b.go(el, { x: (x + 50) / 2, y: 26, w: w + 6, turn: roll ? (x < 50 ? -335 : 335) : (x < 50 ? -22 : 22) }, 740, 'ease-out');
    await b.go(el, { ...land, turn: roll ? (x < 50 ? -360 : 360) : 0 }, 740, 'ease-in');
    b.fx('thud', { at: x / 100, size: .65 });
    b.bump(seat.querySelector('.fig'), 'guess-squash');
    b.bump(el.querySelector('.fig'), 'guess-squash');
    audience.push({ p, el, r, as, land });
  }

  async function guest(p, r, level, side) {
    const el = b.put(p.art, { x: 50, y: 31, w: 13, z: 9, cls: 'guess-actor', fade: true, sound: '' });
    const x = 50 + side * 21, roll = p.theme === 'go' || p.theme === 'food', big = level > .57;
    const as = big ? 'giant' : 'mouse', bits = flutter(b.box, '50%', '46%', big ? '#FF9FA7' : '#B9F7E0');
    b.bump(frame, 'guess-jolt');
    b.fx(big ? 'bang' : 'pop', { size: .65 + level, at: .52 });
    await b.go(el, { x: 50 + side * 12, y: big ? 59 : 48, w: 19 + level * 13, fade: false, turn: side * 18 }, 430, 'ease-out');
    b.fx(roll ? 'roll' : 'down', { at: x / 100, t: .55 });
    const motion = b.go(el, { x, y: 19, turn: roll ? side * 360 : 0 }, 680, 'ease-in');
    await Promise.all([motion, utter(b, r, as, el, `its-${p.id}`)]);
    bits?.remove();
    b.fx(noise(p), { at: x / 100, size: .65 + level });
    // 막은 그대로 밝습니다. 손님은 고개를 갸웃하더니 객석으로 갑니다.
    b.bump(el.querySelector('.fig'), 'guess-tilt');
    await takeSeat(p, el, r, as);
  }

  async function showShadow(show, p) {
    const answer = `its-${p.id}`, ask = p.theme === 'animals' ? 'q-who' : 'q-what';
    const actor = puppet(p.art, show.extra);
    const shadow = h('div', { class: `guess-projection guess-trick-${show.id}` }, actor.el);
    frame.classList.remove('guess-open');
    screen.append(shadow);
    b.fx(show.fx, { at: .55, size: .82 });
    b.bump(shadow, 'guess-enter');
    await b.go(lamp, { x: 9 + turn % 2 * 5, turn: turn % 2 ? -12 : 10 }, 780);
    const lookalikes = SETS[SHOWS.indexOf(show)].filter((id) => id !== p.id);
    let r, level;
    for (let tryNo = 0; tryNo < 2; tryNo++) {
      const ideas = shuffle([answer, `its-${one(lookalikes)}`]);
      r = await listen(() => b.anything(ITS, { by: turn++, first: tryNo ? [] : [ask], ideas, replay: false }));
      level = power(r);
      const chosen = r.id || (r.heard || r.voice ? r.idea : answer);
      if (chosen === answer) break;
      await guest(word(sentence(chosen).word), r, level, tryNo ? -1 : 1);
      r = null;
      if (tryNo) break;
      shadow.classList.add('guess-clear');
      b.fx('grow', { t: .48, size: .76 });
      await b.go(lamp, { x: 19, turn: 16, w: 14 }, 650);
      const clue = p.id === 'rabbit' ? 'hide-ears' : animal(p.id);
      if (clue) await b.tell(clue, { from: shadow });
      else b.fx(noise(p), { at: .52, size: .54, t: .55 });
    }

    const as = show.id === 'echo' ? (level > .57 ? 'giant' : 'cave') : level > .57 ? 'giant' : 'mouse';
    if (show.id === 'echo' && r?.voice) {
      b.bump(actor.el, 'guess-rattle');
      await utter(b, r, as, shadow, answer);
    }
    // 그림과 같은 자리에 색종이 인형이 나타납니다.
    frame.classList.add('guess-open');
    const flip = show.id === 'upside', fell = show.id === 'dance';
    const pal = b.put(p.art, { x: 50, y: 26, w: 25, turn: flip ? 172 : fell ? -47 : 0, z: 8, cls: 'guess-actor', sound: '' });
    const bits = flutter(b.box, '50%', '49%', COLORS[audience.length % COLORS.length]);
    b.fx(show.id === 'pile' || level > .57 ? 'bang' : 'pop', { at: .54, size: .7 + level });
    await Promise.all([
      b.go(pal, { x: 55, y: 24 + level * 10, w: 26 + level * 8, turn: flip ? 360 : fell ? 22 : 0 }, 820, 'ease-out'),
      r && (show.id !== 'echo' || !r.voice) ? utter(b, r, as, pal, answer) : null,
      ...((show.extra || []).map(async (pic, i) => {
        const scrap = b.put(pic, { x: 45 + i * 6, y: 46, w: show.id === 'double' && i === 1 ? 7 : 14, z: 8, sound: '' });
        await b.go(scrap, { x: i % 2 ? 92 : 12, y: 12 + i * 5, turn: i % 2 ? 350 : -345, fade: true }, 1050 + i * 180);
        scrap.remove();
      })),
    ]);
    bits?.remove();
    shadow.remove();
    b.fx(flip || fell ? 'thud' : noise(p), { at: .57, size: .78 });
    await b.go(pal, { x: 50, y: 22, w: 26, turn: flip ? 360 : 0 }, 510);
    const greeting = await listen(() => b.speak(answer, { by: turn++, to: pal, chances: 1, replay: false }));
    const small = power(greeting) < .5;
    const helloAs = small ? 'mouse' : 'giant';
    b.fx(small ? 'spring' : 'up', { at: .52, size: small ? .58 : 1.35, t: .6 });
    await Promise.all([
      utter(b, greeting, helloAs, pal, answer),
      b.go(pal, { x: small ? 41 : 60, y: small ? 35 : 41, w: small ? 17 : 33, turn: small ? -14 : 14 }, 610, 'ease-out'),
    ]);
    b.fx(animal(p.id) ? 'step' : noise(p), { at: small ? .44 : .59, size: small ? .66 : 1.18 });
    await takeSeat(p, pal, greeting.voice ? greeting : r || greeting, helloAs);
    await b.star();
  }

  function transform(shadow, actor, costume, id, level) {
    const strength = .68 + level, bits = flutter(b.box, '50%', '48%', '#AEF1E5');
    b.bump(shadow, 'guess-rattle');
    switch (id) {
      case 'magic-big':
        costume.scale = Math.max(costume.scale + .16, 2.04 + level * .42);
        b.bump(frame, 'guess-jolt');
        b.momo.act('surprise').catch(() => {});
        b.fx('grow', { size: strength, t: .66 });
        break;
      case 'magic-small':
        costume.scale = Math.min(costume.scale * .7, .42 - level * .11);
        b.fx('shrink', { size: strength, t: .59 });
        break;
      case 'magic-frog':
        costume.picture = 'frog';
        actor.face.src = art(costume.picture).src;
        actor.wear.querySelectorAll('.guess-piece').forEach((piece) => piece.remove());
        b.bump(actor.el, 'guess-frog-hop');
        b.fx('pop', { size: strength });
        break;
      case 'moves-turn':
        costume.angle += level > .57 ? 720 : 360;
        b.fx('roll', { t: .88, size: strength });
        break;
      case 'day-rain':
        screen.append(rain(costume.wet++));
        b.fx('rain', { t: 1.18, size: strength });
        break;
      default:
        if (costume.parts.has(id)) {
          const piece = actor.wear.querySelector(id === 'make-hat' ? '.guess-hat' : id === 'make-ears' ? '.guess-ears' : '.guess-horns');
          b.bump(piece, 'guess-squash');
        } else dress(actor.wear, id);
        costume.parts.add(id);
        b.fx(id === 'make-hat' ? 'flap' : 'spring', { size: strength });
    }
    actor.el.style.setProperty('--guess-scale', costume.scale);
    actor.el.style.setProperty('--guess-spin', `${costume.angle}deg`);
    return bits;
  }

  async function finale() {
    const [ending] = fresh(['stack', 'momo', 'mouse'], 1, (id) => `guess-ending-${id}`);
    const tower = ending === 'stack' ? pileUp(shuffle(audience)) : [];
    const faces = tower.slice(-3).map(({ guest }) => guest.p.art);
    const picture = faces.pop() || (ending === 'momo' ? 'waving-hand' : 'mouse-face');
    const costume = { picture, scale: 1, angle: 0, parts: new Set(), wet: 0 };
    const actor = puppet(picture, faces);
    const shadow = h('div', { class: `guess-projection guess-finale guess-finale-${ending}` }, actor.el);
    screen.append(shadow);
    frame.classList.remove('guess-open');
    b.music(one(['sneak', 'funny']));
    b.fx('door', { at: .5 });
    await b.go(lamp, { x: 16, w: 12, turn: -14 }, 820);
    const spells = fresh(SPELLS, 4, (id) => `guess-spell-${id}`);
    let lastSpell;
    for (const [i, ideas] of [spells.slice(0, 2), spells.slice(2)].entries()) {
      const r = await listen(() => b.anything(SPELLS, { by: turn++, first: i ? [] : ['play-magic'], ideas, replay: false }));
      const id = r.id || r.idea || ideas[0], level = power(r);
      const bits = transform(shadow, actor, costume, id, level);
      const as = level > .57 ? 'giant' : 'cave';
      lastSpell = r;
      await Promise.all([utter(b, r, as, shadow, id), b.go(lamp, { x: i ? 9 : 19, turn: i ? -21 : 19 }, 880)]);
      bits?.remove();
      if (id === 'magic-frog') b.fx('boing', { size: .85 + level });
      if (!i) await b.star();
    }

    // 막 조각, 등불, 범인이 한꺼번에 움직입니다.
    const bits = flutter(b.box, '50%', '43%', '#FFD77B', 24);
    const reveal = puppet(costume.picture);
    costume.parts.forEach((id) => dress(reveal.wear, id));
    for (let i = 0; i < costume.wet; i++) frame.append(rain(i));
    const head = tower.at(-1)?.at.y ?? 24;
    const mask = b.put(reveal.el, { x: 50, y: 37, w: 22 * costume.scale, z: 8, cls: 'guess-reveal', fade: true, sound: '' });
    const culprit = ending === 'momo'
      ? b.put(createMomo(signal, 'guess-double-momo').el, { x: 50, y: 13, w: 24, z: 8, fade: true, sound: '' })
      : ending === 'mouse' ? b.put('mouse-face', { x: 50, y: 13, w: 11, z: 8, fade: true, sound: '' }) : null;
    b.music('dance');
    if (ending === 'momo') b.scene.classList.add('guess-momo-trick');
    frame.classList.add('guess-crash');
    b.bump(frame, 'guess-jolt');
    b.fx('crash', { at: .52, size: 1.15 });
    glide(b, lamp, { x: 11, y: 11, turn: -62, w: 9 }, 850, 'ease-in');
    await Promise.all([
      b.go(mask, { y: head + 13, w: Math.max(9, Math.min(34, 22 * costume.scale)), turn: 9, fade: false, z: 10 }, 650),
      culprit && b.go(culprit, { y: 20, fade: false }, 650),
      ...tower.map(({ guest, at }) => b.go(guest.el, at, 680)),
    ]);
    bits?.remove();
    shadow.remove();
    b.fx(ending === 'stack' ? 'spring' : ending === 'mouse' ? 'shrink' : 'flap', { at: .52 });
    await Promise.all([
      b.go(mask, { x: 81, y: 9, turn: 75, w: 17, z: 5 }, 1080, 'ease-in'),
      culprit && b.go(culprit, { x: 49, y: 34, turn: -12, w: ending === 'mouse' ? 15 : 26 }, 720, 'ease-out'),
      ...tower.map(({ guest: { el, land } }, i) => b.go(el, { ...land, y: land.y + 14 + (i % 2) * 6, turn: i % 2 ? 23 : -23 }, 920, 'ease-out')),
    ]);
    if (culprit) {
      b.fx(ending === 'mouse' ? 'boing' : 'step', { size: .85 });
      await Promise.all([
        b.go(culprit, { y: 15, turn: 0 }, 560, 'ease-in'),
        utter(b, lastSpell, ending === 'mouse' ? 'mouse' : 'me', culprit, 'ans-hide'),
      ]);
      if (ending === 'momo') {
        await b.go(culprit, { x: 0, y: 5, w: 17, fade: true }, 700);
        culprit.remove();
        b.scene.classList.remove('guess-momo-trick');
      }
    }
    await b.star();

    // 손님들이 객석에서 나와 차례로 인사합니다.
    for (const [i, { p, el, r, as, land }] of audience.entries()) {
      const cry = animal(p.id), x = land.x;
      b.fx(noise(p), { at: x / 100, size: .66, t: .46 });
      await Promise.all([
        utter(b, r, as, el, cry || `its-${p.id}`),
        b.go(el, { x: land.x, y: land.y + 13, w: land.w + 5, z: 9, turn: i % 2 ? 12 : -12 }, 510, 'ease-out'),
      ]);
      if (cry && r.voice) await b.tell(cry, { from: el });
      await b.go(el, land, 490, 'ease-in');
    }
    const goodbye = flutter(b.box, '50%', '52%', '#FFE194', 26);
    b.fx('tada', { at: .55 });
    await b.momo.act('cheer');
    goodbye?.remove();
  }

  try {
    const route = fresh(SHOWS, 3, (show) => `guess-trick-${show.id}`);
    b.preload([...ITS, ...SPELLS, 'magic-door', 'q-who', 'q-what', 'play-magic', 'hide-ears', 'ans-hide', ...SOUNDS.map((s) => `said-${s.id}`)]);
    await b.paper(hall);
    b.fx('bell', { at: .24 });
    b.bump(frame, 'guess-enter');
    await b.tell('magic-door', { act: 'wave' });
    for (const show of route) {
      const options = show.cast.filter((id) => !cast.has(id));
      const [who] = fresh(options, 1, (id) => `guess-cast-${id}`);
      cast.add(who);
      await showShadow(show, word(who));
    }
    await finale();
    await b.end();
  } finally {
    stopMeter();
    b.scene.classList.add('guess-still');
  }
}
