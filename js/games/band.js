// 소리 악단. 방금 한 말의 끝 소리로 친구들이 독주하고, 두 아이가 번갈아 악단을 지휘해요.
import { context } from '../audio.js';
import { openBoard } from '../board.js';
import { cloud, cut, flower, ply, put as paperAt, row, sun, tree, tuft, wide } from '../paper.js';
import { createSounds } from '../sounds.js';
import { fresh } from '../today.js';
import { calm, confetti, h, shuffle } from '../ui.js';

// 옛 악보의 첫 소절. 숫자는 으뜸음에서 센 반음, 쌍의 둘째 숫자는 박자 길이.
const TUNES = [
  // 반짝반짝 작은 별: Mozart K.265 주제, Breitkopf & Härtel (1872).
  { id: 'star', notes: [0, 0, 7, 7, 9, 9, [7, 2], 5, 5, 4, 4, 2, 2, [0, 2]], bass: [0, 5, 5, 7] },
  // Old MacDonald: “Ohio”, Tommy's Tunes (1917), 84쪽.
  { id: 'farm', notes: [0, 0, 0, -5, -3, -3, [-5, 2], 4, 4, 2, 2, [0, 3]], bass: [0, 5, 0, 7] },
  // Row, Row, Row Your Boat: Franklin Square Song Collection (1881), 69쪽.
  { id: 'boat', notes: [[0, 3], [0, 3], [0, 2], 2, [4, 3], [4, 2], 2, [4, 2], 5, [7, 6]], bass: [0, 0, 0, 7], round: 6 },
  // Mary Had a Little Lamb: Brotherhood Hymns (1911), 84쪽.
  { id: 'lamb', notes: [4, 2, 0, 2, 4, 4, [4, 2], 2, 2, [2, 2], 4, 7, [7, 2]], bass: [0, 0, 7, 0] },
  // Frère Jacques: Les chansons de Lisette (1926-07-18).
  { id: 'bell', notes: [0, 2, 4, 0, 0, 2, 4, 0, 4, 5, [7, 2], 4, 5, [7, 2]], bass: [0, 0, 0, 0], round: 4 },
  // London Bridge: Jessie H. Bancroft, Games for the Playground, Home, School and Gymnasium (1909).
  { id: 'bridge', notes: [[7, 1.5], [9, .5], 7, 5, 4, 5, [7, 2], 2, 4, [5, 2], 4, 5, [7, 2]], bass: [0, 0, 7, 0] },
];

const ANIMALS = [
  { id: 'cat', art: 'cat-face', line: 'said-cat', ask: 'what-cat', mouth: [50, 80], color: '#f5a637', entrance: 'drum' },
  { id: 'dog', art: 'dog-face', line: 'said-dog', ask: 'says-dog', mouth: [50, 79], color: '#bd793e', entrance: 'wheel' },
  { id: 'duck', art: 'duck', line: 'said-duck', ask: 'what-duck', mouth: [18, 44], color: '#f28340', entrance: 'chute' },
  { id: 'cow', art: 'cow-face', line: 'said-cow', ask: 'what-cow', mouth: [50, 83], color: '#8f6ed0', entrance: 'curtain' },
  { id: 'frog', art: 'frog', line: 'said-frog', ask: 'what-frog', mouth: [50, 63], color: '#40bd7e', entrance: 'spring' },
  { id: 'pig', art: 'pig-face', line: 'said-pig', ask: 'says-pig', mouth: [50, 79], color: '#f07992', entrance: 'balloon' },
  { id: 'lion', art: 'lion', line: 'said-lion', ask: 'what-lion', mouth: [50, 77], color: '#f47a42', entrance: 'cymbal' },
];
const COMMANDS = ['magic-big', 'magic-small', 'race-go', 'race-stop', 'moves-turn'];
const SEATS = [22, 50, 78];
const COLORS = ['#ffbc52', '#f8748a', '#83dfcd', '#b2a0f3', '#ffd979'];
const shape = (w, height, svg) => ({ box: [w, height], svg });
const note = (c) => `<path d="M21 30V8L38 4v9L25 16v14Q23 42 11 37Q5 32 14 29Q18 27 21 30z" fill="${c}"/>`;
const star = (c) => cut('M24 1L30 16L47 17L34 28L38 45L24 36L10 45L14 28L1 17L18 16z', c, 2);

function park(f) {
  const hill = (d, c) => cut(d, c, 8), k = (1.6 / (innerWidth / innerHeight)).toFixed(2);
  const fair = (x, y, inner) => `<g transform="translate(${x} ${y}) scale(${k} 1)">${inner}</g>`; // 세운 화면에서도 홀쭉해지지 않게
  return [
    ply('band-sky', wide('<path d="M-20-20H1620V1040H-20z" fill="#ffdec4"/>' + fair(1300, 278, sun(0, 0, 73, '#ffc94f')) +
      fair(180, 223, cloud(0, 0, .68, 1, '#fff5de')) + fair(1220, 408, cloud(0, 0, 1.04, 0, '#fff0d9')) + fair(480, 342, cloud(0, 0, .64, 2, '#fff2de')))),
    ply('band-garden', wide(hill(`M-20 ${f - 265}Q190 ${f - 425} 522 ${f - 185}Q630 ${f - 97} 930 ${f - 228}Q1320 ${f - 450} 1620 ${f - 224}V1030H-20z`, '#9bd0a7') +
      hill(`M-20 ${f - 132}Q272 ${f - 300} 630 ${f - 99}Q960 ${f - 220} 1620 ${f - 127}V1030H-20z`, '#63af90') +
      fair(148, f - 91, tree(0, 0, 1.3, 'round', '#388e7e')) + fair(1458, f - 69, tree(0, 0, 1.16, 'tall', '#388e7e')) +
      row(14, (i) => tuft(32 + i * 117, f - 58 - i % 3 * 23, .8, '#3c9a7f')))),
    ply('band-floor', wide(cut(`M-20 ${f + 12}Q800 ${f + 22} 1620 ${f + 12}V1030H-20z`, '#bd694f', 8) +
      cut(`M0 ${f - 25}Q800 ${f - 53} 1600 ${f - 25}L1630 ${f + 13}Q800 ${f + 44} -30 ${f + 13}z`, '#f5bb76', 5) +
      row(10, (i) => `<path d="M${i * 177} ${f - 31}l${(i - 4.5) * 12} 52" stroke="#a85248" stroke-width="3" opacity=".38"/>`))),
  ];
}

const DRUM = shape(120, 86, cut('M8 24H111V65Q111 83 59 83Q8 83 8 65z', '#eb5c67', 3) +
  '<path d="M10 34L29 75L51 37L72 78L94 35L110 65" fill="none" stroke="#ffca68" stroke-width="6"/><ellipse cx="59" cy="24" rx="52" ry="18" fill="#fff0c6"/>');
const CYMBAL = shape(90, 92, cut('M45 4Q69 10 81 27Q95 51 75 75Q58 94 28 85Q5 79 5 48Q6 14 45 4z', '#ffc344', 4) +
  '<path d="M20 43Q26 23 47 18M62 70q15-11 12-29" fill="none" stroke="#ffe895" stroke-width="5"/>' +
  '<circle cx="45" cy="46" r="12" fill="#d78233"/><circle cx="43" cy="43" r="8" fill="#ffeb92"/>');
const WHEEL = shape(100, 100, cut('M50 5a45 45 0 1 1 0 90a45 45 0 1 1 0-90z', '#427e91', 3) +
  '<circle cx="50" cy="50" r="33" fill="#a2e0d9"/><path d="M18 50H82M50 18V82M27 27L73 73M73 27L27 73" stroke="#fff3cd" stroke-width="5"/>' +
  '<circle cx="50" cy="50" r="11" fill="#f69456"/>');
const CHUTE = shape(122, 86, cut('M4 43Q12 4 61 3Q107 3 116 43Q85 35 61 43Q35 35 4 43z', '#f67892', 3) +
  '<path d="M30 39Q33 11 61 4Q87 10 90 39Q61 33 30 39" fill="#ffe29a"/><path d="M9 45L53 85M61 44V84M113 45L69 85" fill="none" stroke="#81566a" stroke-width="2"/>');
const SPRING = shape(98, 84, '<path d="M22 72H84L16 57L80 42L18 28L79 11" fill="none" stroke="#7657ba" stroke-width="12" stroke-linejoin="round"/>' +
  cut('M7 69H91V79H7zM6 3H89V14H6z', '#be9ffa', 3));
const CURTAIN = shape(102, 126, cut('M7 12H94V100Q71 123 49 108Q27 123 7 103z', '#db4875', 4) +
  '<path d="M29 15H40V110L29 111zM65 15H75V111L65 112z" fill="#f8879e"/><path d="M4 12H100" stroke="#ffd177" stroke-width="10" stroke-linecap="round"/>');
const BALLOON = shape(104, 116, cut('M50 76C-2 55 7 5 44 4C96 1 98 54 55 77L62 86H43z', '#91d9f7', 4) +
  '<path d="M30 36Q30 23 41 18M51 86Q67 96 54 113" fill="none" stroke="#fff5da" stroke-width="4" stroke-linecap="round"/>');
const SCORE = shape(172, 77, cut('M10 11Q42 1 84 12Q124 2 161 11L167 67Q129 57 85 72Q46 60 5 67z', '#ffefc8') +
  '<path d="M84 14V69M20 29Q51 24 73 34M20 37Q51 32 73 42M20 45Q51 40 73 50' +
  'M95 30Q125 21 150 27M95 38Q125 29 150 35M95 46Q125 37 150 43" fill="none" stroke="#ba8069" stroke-width="2"/>' +
  paperAt(106, 20, note('#ba537b'), 0, .76));
const PODIUM = shape(162, 72, cut('M8 28H152L143 59Q80 74 17 59z', '#7c58a3', 4) +
  '<path d="M50 42L54 65M109 42L105 65" stroke="#d0a9e4" stroke-width="9"/>' +
  '<ellipse cx="80" cy="26" rx="73" ry="23" fill="#c9aded"/><ellipse cx="80" cy="24" rx="61" ry="15" fill="#e4ccef"/>');
const BATON = shape(62, 75, '<path d="M11 65L44 26" stroke="#784d70" stroke-width="8" stroke-linecap="round"/>' +
  paperAt(22, 2, star('#ffd25f'), 0, .75));
const CHOICES = {
  'magic-big': paperAt(3, 3, star('#f3a545'), 0, 1.23),
  'magic-small': `<path d="M4 4H60V60H4z" fill="#e2f6ff" stroke="#92cfe8" stroke-width="2" stroke-dasharray="4 4"/>${paperAt(23, 22, star('#8d6bcc'), 0, .4)}`,
  'race-go': '<path d="M5 20H27M2 32H19M7 44H27" stroke="#eb716c" stroke-width="5" stroke-linecap="round"/><path d="M26 24H45V13L63 32L45 51V40H26z" fill="#ee9655"/>',
  'race-stop': '<path d="M19 3H45L61 19V45L45 61H19L3 45V19z" fill="#de5b73"/><path d="M18 20H29V44H18zM35 20H46V44H35z" fill="#fff5da"/>',
  'moves-turn': '<path d="M51 28a20 20 0 1 0-6 18" fill="none" stroke="#378e88" stroke-width="7" stroke-linecap="round"/><path d="M41 27L54 39L62 24z" fill="#378e88"/>',
};
const REVEALS = { drum: DRUM, wheel: WHEEL, chute: CHUTE, curtain: CURTAIN, spring: SPRING, balloon: BALLOON, cymbal: CYMBAL };
const at = (b, picture, x, y, w, z, options = {}) => b.put(picture, { x, y, w, z, sound: '', ...options });
const drift = (b, el, to, ms, ease) => b.go(el, to, ms, ease).catch(() => {});

function stageProps(b) {
  b.scene.classList.add('band-stage');
  const bulbs = Array.from({ length: 13 }, (_, i) => h('i', { style: { '--band-light': COLORS[i % COLORS.length] } }));
  const string = h('div', { class: 'band-string', 'aria-hidden': 'true' }, bulbs);
  const drapes = [0, 1].map((i) => h('div', { class: `band-drape band-drape-${i}`, 'aria-hidden': 'true' }));
  const keys = Array.from({ length: 12 }, (_, i) => h('i', { style: { '--band-key': COLORS[i % COLORS.length] } }));
  const keyboard = h('div', { class: 'band-keyboard', 'aria-hidden': 'true' }, keys);
  const crowd = h('div', { class: 'band-crowd', 'aria-hidden': 'true', html: `<svg viewBox="0 0 1000 122" preserveAspectRatio="none">${row(19, (i) => {
    const color = ['#422c58', '#593663', '#70416b'][i % 3];
    const head = i % 3 === 1 ? 'M-20 39V11L-9 16Q3 10 14 16L23 10V39a22 20 0 0 1-43 0z' : 'M-21 38a22 23 0 1 1 44 0a22 22 0 0 1-44 0z';
    return `<g class="band-spectator" transform="translate(${28 + i * 53} ${17 + i * 19 % 27})" fill="${color}" style="--band-delay:${i % 5 * -60}ms">
      <path d="${head}M-35 110V96Q-31 63 0 61Q31 63 35 96V110z"/>
      <path class="band-hands" d="M-26 78L-12 60M26 78L12 60" stroke="#b477a0" stroke-width="9" stroke-linecap="round"/>
    </g>`;
  })}</svg>` });
  b.scene.prepend(...drapes, string);
  b.scene.append(keyboard, crowd);
  const podium = at(b, PODIUM, 50, 13, 21, 4);
  const stand = shape(172, 126, cut('M77 38H93V113H147V122H20V113H77z', '#6c3d65') + SCORE.svg);
  const score = at(b, stand, 50, 16, 22, 5, { cls: 'band-listener' });
  const baton = at(b, BATON, 58, 23, 9, 6, { cls: 'band-baton' });
  const cymbal = at(b, CYMBAL, 93, 15, 10, 4, { turn: 28 });
  for (const [i, x] of SEATS.entries()) {
    const mat = shape(128, 26, `<ellipse cx="64" cy="14" rx="62" ry="11" fill="${COLORS[i]}"/><ellipse cx="64" cy="11" rx="54" ry="6" fill="#fff1c6" opacity=".5"/>`);
    at(b, mat, x, i === 1 ? 30 : 16, 23, 3);
  }
  return { bulbs, keys, keyboard, podium, score, baton, cymbal };
}

function makePlayer(b, animal, i, pose) {
  const x = SEATS[i], y = i === 1 ? 32 : 18;
  const el = at(b, animal.art, x, y, 22, 7, { cls: 'band-player band-listener', ...pose });
  const fig = el.querySelector('.fig');
  fig.style.setProperty('--band-color', animal.color);
  fig.append(h('i', { class: 'band-mouth', 'aria-hidden': 'true', style: { left: `${animal.mouth[0]}%`, top: `${animal.mouth[1]}%` } }));
  const fly = h('div', { class: 'band-fly', 'aria-hidden': 'true' });
  el.append(fly);
  return { ...animal, el, fig, fly, x, y, instrument: null, loud: .5 };
}

async function arrive(b, animal, i, fx) {
  const mode = animal.entrance, x = SEATS[i], y = i === 1 ? 32 : 18;
  const side = i === 2 ? 1 : -1;
  const starts = {
    drum: { y: y - 7, w: 13, fade: true },
    wheel: { x: side < 0 ? -15 : 115, turn: side * 440 },
    chute: { y: 71, x: x - side * 11, turn: -19 },
    curtain: { y, x: x + side * 4, fade: true },
    spring: { y: y - 9, w: 13, fade: true },
    balloon: { y: 6, x: x + side * 23, turn: 19 },
    cymbal: { x: side < 0 ? -12 : 112, y: y + 4, turn: -side * 55 },
  };
  const player = makePlayer(b, animal, i, starts[mode]);
  const prop = at(b, REVEALS[mode], starts[mode].x ?? x, mode === 'chute' ? 86 : mode === 'balloon' ? 26 : y - 3, 24, 9, { cls: 'band-reveal' });
  const land = { x, y, w: 22, turn: 0, fade: false };
  if (mode === 'drum' || mode === 'spring' || mode === 'curtain') {
    fx('knock', { at: x / 100 });
    await b.go(prop, { turn: side * 15 }, 520);
    fx(mode === 'drum' ? 'bang' : mode === 'spring' ? 'spring' : 'zip', { at: x / 100, v: .78 });
    drift(b, prop, { x: x + side * 15, y: y + (mode === 'drum' ? 10 : 3), turn: side * 80, fade: true }, 880);
    await b.go(player.el, { ...land, y: y + (mode === 'curtain' ? 7 : 22), turn: -side * 17 }, 530, 'ease-out');
  } else {
    fx({ chute: 'flap', balloon: 'up', cymbal: 'roll', wheel: 'roll' }[mode], { at: x / 100, t: 1.2 });
    drift(b, prop, { x, y: mode === 'chute' || mode === 'balloon' ? y + 30 : y - 3, turn: mode === 'wheel' ? 600 : 25 }, 1150);
    await b.go(player.el, { ...land, y: y + 9, turn: mode === 'wheel' ? side * 14 : -12 }, 1180, 'ease-out');
    fx(mode === 'cymbal' ? 'crash' : mode === 'balloon' ? 'pop' : 'whoosh', { at: x / 100, v: .67 });
    drift(b, prop, { x: x + side * 26, y: mode === 'chute' ? 71 : y - 13, turn: side * 130, fade: true }, 900);
  }
  fx('thud', { at: x / 100, v: .58 });
  await b.go(player.el, land, 690, 'cubic-bezier(.34,.7,.45,1.25)');
  prop.remove();
  return player;
}

// 크기를 잴 수 없는 기기도 속삭임과 우렁찬 소리를 번갈아 만나요.
const strength = (loud, turn) => loud == null ? [.36, .73, .52][turn % 3] : Math.max(.21, Math.min(.92, loud));

function watchVoice(b, target, respond) {
  let rose = false;
  const set = (v) => {
    if (!document.body.classList.contains('hearing')) return;
    target.style.setProperty('--band-voice', Math.min(1, v * 1.7));
    if (v >= .11 && !rose) { rose = true; respond(); }
  };
  const stop = b.onVoice(set);
  const observer = new MutationObserver(() => { if (b.mic.el.classList.contains('heard') && !rose) set(.35); });
  observer.observe(b.mic.el, { attributes: true, attributeFilter: ['class'] });
  return () => {
    observer.disconnect();
    stop();
    target.style.removeProperty('--band-voice');
  };
}

function pulse(b, player, semi, tune) {
  const p = (semi + 24) % 12;
  player.fig.style.setProperty('--band-bounce', `${-4 - 11 * player.loud}%`);
  b.bump(player.el, 'band-hit');
  const spark = h('i', { class: 'band-flying-note', style: { '--band-side': `${(p % 3 - 1) * 67}%` },
    html: `<svg viewBox="0 0 49 49">${tune.id === 'star' ? star(COLORS[p % COLORS.length]) : note(COLORS[p % COLORS.length])}</svg>` });
  player.fly.append(spark);
  spark.addEventListener('animationend', () => spark.remove(), { once: true });
}

function playScore(b, stage, fx, instruments) {
  // 같은 오디오 시각에 음을 예약하고, 화면은 그 시각을 따라갑니다.
  return async (players, tune, style = '', guests = []) => {
    const clock = context();
    const lead = players.at(-1), cues = [], voices = [];
    const phrase = tune.notes.map((n) => Array.isArray(n) ? n : [n, 1]);
    const beats = phrase.reduce((sum, [, d]) => sum + d, 0);
    const fast = style === 'race-go', freeze = style === 'race-stop', spin = style === 'moves-turn';
    const length = freeze ? 4.7 : fast ? 5 : 5.4, copies = fast ? 2 : 1;
    const beat = (freeze ? 3.1 : length - .5) / (beats * copies);
    const shift = style === 'magic-big' ? -9 : style === 'magic-small' ? 3 : 0;
    const visual = (at, run) => cues.push({ at, run });
    const active = (keys, el) => { keys.forEach((k) => k.classList.toggle('band-active', k === el)); };
    const add = (player, semi, at, dur, v) => {
      if (at >= length - .22) return;
      const pitch = Math.max(-9, Math.min(12, semi + shift));
      const t = Math.min(.72, dur, length - at - .13);
      voices.push({ player, pitch, at, t, v: v * (.4 + player.loud * .6) });
      visual(at, () => {
        pulse(b, player, pitch, tune);
        active(stage.keys, stage.keys[(pitch + 24) % 12]);
        active(stage.bulbs, stage.bulbs[(pitch + 24 + players.indexOf(player) * 3) % stage.bulbs.length]);
        b.bump(stage.baton.querySelector('.fig'), 'band-conduct');
      });
    };
    for (let i = 0, at = 0; i < copies; i++) {
      for (const [semi, d] of phrase) {
        add(lead, semi, at, beat * d * .9, shift < 0 ? 1 : .82);
        if (tune.round && players.length > 1 && !freeze) {
          const echo = at + tune.round * beat;
          if (echo < length - .6) add(players[0], semi, echo, beat * d * .8, .44);
        }
        at += d * beat;
      }
    }
    if (players.length > 1) {
      const bass = players[players.length === 3 ? 1 : 0];
      const interval = beat * beats / 4;
      for (let i = 0; i < 4 * copies; i++) {
        const at = i * interval, root = tune.bass[i % 4];
        if (at >= (freeze ? 3 : length - .4)) break;
        if (!tune.round || bass !== players[0] || freeze) add(bass, root > 2 ? root - 12 : root - 5, at, .52, .57);
        visual(at, () => b.fx('thud', { at: bass.x / 100, size: 1.3, v: .23 }));
        if (players.length === 3 && at + interval / 2 < (freeze ? 3 : length - .4)) {
          const off = at + interval / 2;
          if (!tune.round || freeze) add(players[0], root, off, .24, .42);
          visual(off, () => {
            if (i % 4 === 1) {
              b.bump(stage.cymbal, 'band-hiccup');
              fx('crash', { at: .84, v: .16 });
            } else {
              b.fx('click', { at: players[0].x / 100, v: .4 });
            }
          });
        }
      }
    }
    guests.forEach((guest, i) => {
      add(guest, i ? 2 : -2, .21 + i * .39, .3, .57);
      add(guest, i ? 7 : 5, length - 1.55 + i * .45, .34, .62);
      if (!freeze) add(guest, 0, length - .6, .38, .62);
    });
    if (spin && !calm()) for (const [i, player] of players.entries()) {
      visual(i * .25, () => drift(b, player.el, { turn: (i % 2 ? -1 : 1) * 360 }, 1150));
      visual(2.7 + i * .25, () => drift(b, player.el, { turn: 0 }, 1150));
    }
    if (freeze) {
      visual(3.13, () => {
        instruments.forEach((s) => s.stop());
        b.scene.classList.add('band-freeze');
        active(stage.keys); active(stage.bulbs);
        fx('brake', { v: .7 });
      });
      visual(3.7, () => { b.bump(lead.el, 'band-hiccup'); fx('zip', { at: lead.x / 100, v: .55 }); });
    }
    if (fast) visual(length - .45, () => { b.bump(stage.keyboard, 'band-rattle'); fx('crash', { v: .55 }); });
    if (style === 'magic-big' || style === 'magic-small') {
      const size = shift < 0 ? 1.26 : .68;
      players.forEach((p) => drift(b, p.el, { size }, 380));
      fx(shift < 0 ? 'grow' : 'shrink', { t: .32, v: .63 });
    }
    cues.sort((a, c) => a.at - c.at);
    const hasClock = clock?.state === 'running';
    const wallStart = performance.now() + 50;
    const start = hasClock ? clock.currentTime + .05 : wallStart / 1000;
    const now = () => hasClock && clock.state === 'running' ? clock.currentTime : start + (performance.now() - wallStart) / 1000;
    for (const { player, pitch, at, t, v } of voices) {
      if (!b.signal.aborted && !document.body.classList.contains('hearing')) player.instrument?.note(pitch, hasClock ? start + at - clock.currentTime : at + .05, { t, v });
    }
    let index = 0, frame, stop;
    try {
      await new Promise((resolve) => {
        const draw = () => {
          const elapsed = now() - start;
          while (index < cues.length && cues[index].at <= elapsed) cues[index++].run();
          if (elapsed >= length) resolve();
          else frame = requestAnimationFrame(draw);
        };
        stop = resolve;
        if (b.signal.aborted) return stop();
        b.signal.addEventListener('abort', stop, { once: true });
        frame = requestAnimationFrame(draw);
      });
    } finally {
      cancelAnimationFrame(frame);
      b.signal.removeEventListener('abort', stop);
      instruments.forEach((s) => s.stop());
      active(stage.keys); active(stage.bulbs);
      b.scene.classList.remove('band-freeze');
      for (const p of players) {
        p.fly.replaceChildren();
        if (!b.signal.aborted) drift(b, p.el, { size: 1, turn: 0 }, 320);
      }
      guests.forEach((guest) => guest.fly.replaceChildren());
    }
    await b.wait(0);
  };
}

async function mishap(b, player, fx, scene) {
  if (scene === 'sneeze') {
    const sheets = Array.from({ length: 3 }, (_, i) => at(b, SCORE, player.x + i * 6 - 6, player.y + 18, 12, 10, { fade: true }));
    b.bump(player.el, 'band-hiccup');
    fx('sneeze', { at: player.x / 100 });
    await b.wait(430);
    await Promise.all(sheets.map((sheet, i) => b.go(sheet, { x: 12 + i * 37, y: 61 - i * 7, turn: -70 + i * 75, fade: false }, 900, 'ease-out')));
    await Promise.all(sheets.map((sheet, i) => b.go(sheet, { x: 6 + i * 42, y: 10, turn: 55 - i * 44, fade: true }, 1050)));
    sheets.forEach((sheet) => sheet.remove());
  } else {
    const disk = at(b, CYMBAL, player.x, player.y + 1, 14, 10);
    fx('roll', { at: player.x / 100, t: .8 });
    await b.go(disk, { x: player.x > 50 ? 9 : 91, y: 16, turn: player.x > 50 ? -630 : 630 }, 1150);
    fx('crash', { at: player.x > 50 ? .13 : .87, v: .72 });
    b.bump(player.el, 'band-hiccup');
    await b.go(disk, { y: 1, turn: 710, fade: true }, 1140);
    disk.remove();
  }
}

export async function play(root, { signal, home, finish }) {
  const b = openBoard(root, { signal, home, finish }, 'band', 5);
  b.music('band');
  const roster = fresh(ANIMALS, 3, (p) => `band-animal-${p.id}`);
  const songs = fresh(TUNES, TUNES.length, (t) => `band-tune-${t.id}`);
  const tricks = shuffle(COMMANDS), ending = fresh(['balloons', 'stars', 'flowers'], 1, (x) => `band-end-${x}`)[0];
  const stunts = shuffle(['sneeze', 'cymbal']);
  const players = [], instruments = new Set();
  let turn = 0;
  const clock = context(), bus = clock?.createGain();
  if (bus) { bus.gain.value = .52; bus.connect(clock.destination); }
  const sounds = bus && createSounds(clock, bus);
  const fx = (name, o) => { if (!signal.aborted && !document.body.classList.contains('hearing')) sounds?.play(name, o); };
  const stopAll = () => instruments.forEach((s) => s.stop());
  const silence = () => { stopAll(); bus?.disconnect(); };
  signal.addEventListener('abort', silence, { once: true });
  b.preload([...roster.flatMap(({ line, ask }) => [line, ask]), ...COMMANDS, 'play-band', 'day-again']);

  const stage = stageProps(b), perform = playScore(b, stage, fx, instruments);
  const record = async (player, result, n, id = player.line) => {
    player.loud = strength(result.loud, n);
    if (player.instrument && id === player.line && !result.voice) return;
    const sample = await b.instrument(result.voice, id).catch(() => null);
    if (sample) instruments.add(sample);
    if (signal.aborted) { sample?.close(); signal.throwIfAborted(); }
    player.instrument = sample;
  };
  const listen = async (target, ask) => {
    stopAll();
    const react = () => b.bump(target, 'band-listen-hit');
    const stop = watchVoice(b, target, react);
    try { const r = await ask(); react(); return r; } finally { stop(); }
  };
  const say = async (id, to, first = []) => {
    const n = turn++;
    const r = await listen(to, () => b.speak(id, { by: n, to, first, chances: 1, replay: false }));
    return { r, n };
  };
  const tuneFor = (p, i) => p.id === 'cat' ? TUNES[0] : songs[(i + 1) % songs.length];
  const conduct = async (ideas, tune, used) => {
    const n = turn++;
    const choices = COMMANDS.filter((id) => id !== used);
    const r = await listen(stage.baton, () => {
      const answer = b.anything(choices, { by: n, ideas, replay: false });
      for (const [i, chip] of [...b.scene.querySelectorAll('.pick-row')].entries()) {
        chip.firstElementChild.replaceWith(h('span', { class: 'band-choice-icon', 'aria-hidden': 'true', html: `<svg viewBox="0 0 64 64">${CHOICES[ideas[i]]}</svg>` }));
      }
      return answer;
    });
    const command = r.id || r.idea || ideas[0];
    const guest = { ...players[n % players.length], loud: strength(r.loud, n) };
    if (r.voice) await record(guest, r, n, command);
    if (!r.id && (r.heard || r.voice)) {
      await mishap(b, guest, fx, stunts[n % stunts.length]);
    }
    await perform(players, tune, command, r.voice ? [guest] : []);
    return command;
  };

  try {
    await b.paper(park);
    fx('whoosh', { t: .75 });
    b.scene.classList.add('band-open');
    await b.wait(calm() ? 160 : 900);
    for (const [i, animal] of roster.entries()) {
      const player = await arrive(b, animal, i, fx);
      players.push(player);
      const first = await say(player.line, player.el, [player.ask]);
      await record(player, first.r, first.n);
      await perform(players, tuneFor(player, i));
      await b.star();
    }

    // 같은 말을 악보와 다른 단원에게. 독주하던 소리가 이제 낮은 반주와 돌림노래가 돼요.
    const firstCommand = await conduct(tricks.slice(0, 2), songs[3]);
    await mishap(b, players[1], fx, stunts[0]);
    for (const [i, player] of shuffle(players).slice(0, 2).entries()) {
      const listener = i === 0 ? stage.score : players[(players.indexOf(player) + 1) % players.length].el;
      const { r, n } = await say(player.line, listener);
      await record(player, r, n);
      await perform(players.filter((p) => p !== player).concat(player), songs[i]);
    }
    await conduct(tricks.slice(2).filter((id) => id !== firstCommand).slice(0, 2), songs[4], firstCommand);
    await b.star();

    const together = await say('play-band', stage.baton);
    const duet = { ...players[0] };
    await record(duet, together.r, together.n, 'play-band');
    await perform([players[1], duet], songs[5]);

    const again = await say('day-again', stage.podium);
    const encore = { ...players[2] };
    await record(encore, again.r, again.n, 'day-again');
    fx('drum');
    b.bump(stage.podium, 'band-hiccup');
    await b.wait(650);
    await perform(players, songs[0], '', [duet, encore]);
    fx('tada');
    confetti(b.scene);
    const finale = ending === 'balloons' ? BALLOON : ending === 'stars' ? shape(49, 49, star('#ffcf57')) : shape(82, 82, flower(41, 41, .9, '#fa829a'));
    const gifts = SEATS.map((x, i) => at(b, finale, x, 16, 11 + i * 2, 10, { fade: true }));
    await Promise.all(gifts.map((el, i) => b.go(el, { y: 51 + i * 6, turn: i * 22 - 20, fade: false }, 1100, 'ease-out')));
    b.scene.classList.add('band-applause');
    for (let i = 0; i < 12; i++) {
      fx('click', { at: .15 + i * 7 % 11 / 15, v: .48 });
      await b.wait(i % 3 ? 108 : 186);
    }
    await b.star();
    b.show(null);
    finish(); // 남은 문장은 다음 놀이에서 만나요.
  } finally {
    signal.removeEventListener('abort', silence);
    if (!signal.aborted) { silence(); instruments.forEach((s) => s.close()); }
    instruments.clear();
    b.ui.voice = null;
    b.scene.classList.remove('band-applause', 'band-freeze');
  }
}
