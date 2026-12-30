// 쉿! 사자. 소곤소곤 발끝으로, 우당탕 달아나다가 사자와 친구가 됩니다.
import { openBoard } from '../board.js';
import { PALS } from '../content.js';
import { bird, cut, leaf, over, ply, put, row, tree, tuft, wide } from '../paper.js';
import { star } from '../scenery.js';
import { fresh } from '../today.js';
import { art, calm, h } from '../ui.js';

const TREASURES = ['cookie', 'balloon', 'teddy-bear', 'kite', 'pizza', 'wrapped-gift'];
const FACES = { cat: 'cat-face', dog: 'dog-face', rabbit: 'rabbit-face', pig: 'pig-face', monkey: 'monkey-face' };
const shape = (w, h, svg) => ({ box: [w, h], svg });
const pickFresh = (list, n, group) => fresh(list, n, (id) => `lion-${group}-${id}`);
const softUntil = .42, loudAbove = .75;
let previous = { names: [], treasure: '', path: '', ending: '' };

function field(chase = false) {
  return (f) => {
    const arch = (x, y, w, foot) => `M${x} ${foot}L${x + 30} ${y + 130}Q${x + w * .4} ${y - 90} ${x + w * .72} ${y + 35}Q${x + w * .92} ${y + 97} ${x + w} ${foot}z`;
    const cave = chase ? '' : over(cut(arch(770, f - 355, 790, f + 19), '#64649C', 9, '#8385B6') +
      cut(arch(894, f - 255, 565, f + 16), '#322D59', 6, '#4E467B') +
      `<path d="M841 ${f - 115}l71-107 51-18-59 100zM1412 ${f - 92}l-35-106 54 58 24 56z" fill="#A79BC4" opacity=".53"/>`);
    return [
      ply('lion-sky', wide(`<rect width="1600" height="1000" fill="#2C315F"/><path d="M0 0H1600V450Q1220 340 785 480T0 462z" fill="#393C77"/>` +
        row(31, (i) => put(42 + i * 241 % 1530, 43 + i * 83 % 425, star(i % 7 ? 5 : 12, i % 2 ? '#FFF0BE' : '#A3AFE6'))))),
      ply('lion-moon', '<svg viewBox="0 0 158 158">' + over(cut('M102 8C33-18-7 46 18 99C39 144 108 151 135 97C84 114 57 61 102 8z', '#FFE6A1', 5) +
        put(144, 37, star(10, '#FFF1CC')) + put(18, 145, star(8, '#FFF1CC'))) + '</svg>'),
      ply('lion-land', wide(over(cut(`M-20 ${f}V${f - 136}Q200 ${f - 294} 520 ${f - 132}T1070 ${f - 170}T1630 ${f - 150}V1040H-20z`, '#386E7E', 6) +
        cut(`M-20 ${f}V${f - 54}Q245 ${f - 184} 768 ${f - 65}T1630 ${f - 117}V1040H-20z`, '#499888', 6)) +
        over(tree(167, f - 70, 1.32, 'round', '#3A727A') + tree(1485, f - 43, .88, 'tall', '#45867D')) + cave +
        over(cut(`M-20 ${f + 28}Q300 ${f - 62} 666 ${f + 3}T1630 ${f - 9}V1040H-20z`, '#72B795', 8) +
        cut(`M-40 ${f + 113}Q315 ${f + 31} 710 ${f + 42}Q1110 ${f + 48} 1490 ${f + 5}L1640 ${f + 53}Q1120 ${f + 104} 782 ${f + 115}Q350 ${f + 112} -40 ${f + 265}z`, '#E9BC83', 5)) +
        over(row(16, (i) => tuft(25 + i * 106, f + (i % 4 === 0 ? -8 : 135 + i % 3 * 21), .35 + i % 4 * .15, i % 2 ? '#3F8B77' : '#529D78'))))),
    ];
  };
}

const LION = shape(460, 246,
  '<ellipse cx="241" cy="224" rx="192" ry="17" fill="#2C234B" opacity=".26"/>' +
  '<g class="lion-tail"><path d="M369 175C448 190 463 127 424 115" stroke="#E3984A" stroke-width="19" stroke-linecap="round" fill="none"/>' +
  cut('M429 126Q409 133 394 118Q404 92 429 102Q444 106 439 119z', '#A54E3D') + '</g>' +
  `<g class="lion-belly">${cut('M107 193Q109 143 175 119Q244 81 330 126Q390 145 393 187Q415 229 335 229H155Q96 227 107 193z', '#E89B48', 5)}` +
  cut('M185 200Q174 159 247 146Q334 124 355 173Q382 220 314 224H218Q189 223 185 200z', '#FFD485') +
  '<path d="M255 153q48-10 74 18m-70-6q28-6 46 5" stroke="#FFE4A6" stroke-width="5" stroke-linecap="round" fill="none"/></g>' +
  '<g class="lion-head">' +
  cut('M54 213Q22 206 33 183Q19 166 32 149Q21 129 39 115Q34 92 57 84Q62 62 85 65Q104 44 124 62Q151 56 159 82Q189 79 190 104Q207 115 199 137Q217 153 200 174Q209 194 185 205Q175 226 147 219Q125 238 104 221Q70 236 54 213z', '#BF6545', 5) +
  '<path d="M48 121l13 12m1-31 15 17m89-15-15 23m39 12-20 11m11 39-26-7" stroke="#F19B58" stroke-width="5" stroke-linecap="round" fill="none"/>' +
  `<g class="lion-ear">${cut('M121 122C109 103 121 74 144 76C167 77 169 111 145 124z', '#FFD589', 3)}` +
  '<path d="M135 114Q122 91 143 91Q156 96 145 113z" fill="#EB9392"/></g>' +
  cut('M54 151C60 116 92 106 126 117C156 126 167 162 155 190C145 213 99 225 68 203C52 192 48 171 54 151z', '#FFC468', 3) +
  '<g class="lion-open-eye"><ellipse cx="113" cy="151" rx="16" ry="18" fill="#FFF5D8"/><ellipse cx="107" cy="152" rx="7" ry="11" fill="#543446"/><circle cx="105" cy="148" r="2.5" fill="#FFF"/></g>' +
  '<path class="lion-lid" d="M101 154q11 10 25-2" fill="none" stroke="#694050" stroke-width="5" stroke-linecap="round"/>' +
  '<path d="M62 156q7 6 15 0" fill="none" stroke="#694050" stroke-width="4" stroke-linecap="round"/>' +
  cut('M58 168Q67 162 80 174Q103 159 125 170Q143 190 120 200Q98 209 87 192Q64 204 53 187Q48 176 58 168z', '#FFE7B7', 2) +
  '<path d="M65 169Q80 160 94 171Q90 181 80 184Q72 181 65 169z" fill="#643647"/>' +
  '<path class="lion-mouth" d="M80 181q7 15 22 8" stroke="#A75455" stroke-width="4" stroke-linecap="round" fill="none"/>' +
  '<path class="lion-smile" d="M79 181q14 24 31 1q-16 10-31-1z" fill="#733D54"/>' +
  '<g class="lion-bubble"><path d="M80 173Q66 178 59 174Q10 182 13 144Q15 113 41 120Q72 122 69 152z" fill="#A1E3EE" fill-opacity=".78" stroke="#E1FBFB" stroke-width="3"/>' +
  '<path d="M24 144Q26 132 36 130" stroke="#FFF" stroke-width="5" stroke-linecap="round" fill="none"/></g></g>' +
  `<g class="lion-paws">${cut('M122 225Q117 203 152 199Q185 200 186 222Q181 233 122 225zM258 228Q258 206 288 202Q325 201 332 220Q329 232 258 228z', '#FFC675', 3)}` +
  '<path d="M136 224l1-7m13 8 1-8m127 7 1-7m12 7 1-8" stroke="#D9874B" stroke-width="3" stroke-linecap="round"/></g>');

const EAR = shape(100, 102, '<path d="M52 1L61 12L76 8L79 23L93 29L88 43L99 55L88 65L91 82L73 83L64 98L52 91L36 102L28 87L13 88L15 72L3 60L11 47L4 33L21 27L23 11L40 15z" fill="#FFD489"/>' +
  '<circle cx="51" cy="51" r="38" fill="#FFF2B8"/><g class="lion-ear-signal">' +
  cut('M40 54C25 42 33 25 50 24C71 22 78 41 65 56Q58 63 55 72Q43 84 38 71Q32 62 40 54z', '#FAAB86', 2) +
  '<path d="M48 55q-12-8-5-16t15-2q5 5 1 11m17-14q8 9 4 20m-53-21q-7 10-4 19" stroke="#AE5670" stroke-width="3.5" stroke-linecap="round" fill="none"/></g>');
const QUILT = shape(256, 113, cut('M8 24Q82-2 167 10Q215 11 242 23L251 87Q222 104 188 90Q155 110 119 96Q81 113 45 99Q21 106 0 95z', '#8F75D0', 5) +
  '<path d="M11 29Q103 1 236 27L235 40Q112 12 9 42z" fill="#CAB2F3"/><path d="M93 24L82 100M171 22L164 97" stroke="#AF99EA" stroke-width="4" stroke-dasharray="4 6"/>' +
  row(5, (i) => put(30 + i * 49, 57 + i % 2 * 20, star(12, i % 2 ? '#F8ADC5' : '#FFE7A4'))));
const CUSHION = shape(146, 58, cut('M4 37Q-4 11 23 9Q48 17 76 6Q130-6 141 22Q144 29 139 43Q115 56 79 48Q37 58 10 49z', '#E681A0', 3) +
  '<path d="M15 29Q48 30 77 18Q110 9 130 25M18 42Q48 47 79 35T132 37" stroke="#FFB6C8" stroke-width="4" stroke-linecap="round" fill="none"/>');
const ROCK = shape(108, 60, cut('M4 48L15 26L43 5L76 8L101 29L104 51Q61 64 4 48z', '#9183B6') +
  '<path d="M18 28L47 10L72 12L59 29z" fill="#C3B6D9"/><path d="M59 29L101 32L103 49L58 54z" fill="#736496"/>');
const TREE = shape(144, 170, tree(70, 165, .98, 'round', '#42A781'));
const PUDDLE = shape(230, 71, cut('M4 43Q11 24 55 25Q71-2 111 14Q143 25 173 17Q213 13 225 32Q244 55 205 59Q171 61 142 58Q101 72 68 59Q2 66 4 43z', '#60C6DD', 4) +
  '<path d="M22 43q21-9 47-2t46-3m29-3q25 5 55-7m-85 23q24-10 53-1" stroke="#D4F4EE" stroke-width="5" stroke-linecap="round" fill="none"/>');
const LILY = shape(108, 38, cut('M5 18Q-2 7 28 4Q74-4 101 12Q119 29 82 33Q23 38 5 18z', '#8DCA70') +
  '<path d="M76 4L51 25L89 9z" fill="#D4EB9C"/>');
const TWIG = shape(103, 150, '<path d="M22 146Q42 103 43 63Q45 29 90 18" fill="none" stroke="#A57061" stroke-width="10" stroke-linecap="round"/>' +
  leaf(42, 98, -62, 45, 24, '#91B765') + leaf(53, 59, 37, 42, 25, '#56A682') + leaf(78, 24, 66, 35, 20, '#E8BF67'));
const LEAF = (i) => shape(100, 112, leaf(50, 104, -18 + i * 8, 98, 67, ['#ED9D69', '#D5D671', '#F1C769'][i % 3]));
const CRATE = shape(162, 107, cut('M5 19L78 3L154 21L149 91L83 102L11 89z', '#D98962', 4) +
  '<path d="M6 23L78 8L154 24L83 48z" fill="#61405E"/><path d="M83 48L154 24L149 91L83 102z" fill="#FFBC7F"/><path d="M102 51L127 44L126 66L102 70z" fill="#FFE2A9"/>');
const LID = shape(165, 56, cut('M4 19L79 3L159 22V32L84 53L4 33z', '#FFBF88', 3) +
  '<path d="M57 9l18-4 79 21-16 4z" fill="#FFE8B5"/>');
const MUSHROOM = shape(112, 119, cut('M43 45L68 46L78 103Q71 120 29 107z', '#FFF1C7', 3) +
  cut('M4 55Q5 19 43 7Q94-9 108 47Q113 68 80 72Q-4 80 4 55z', '#E9839B', 3) +
  '<path d="M19 41q5-15 17-15q11 2 5 12t-22 3m43-15q7-13 16-8t4 13q-14 8-20-5m12 23q14-10 20 0q2 12-16 11z" fill="#FFE3B5"/>');
const BIRD = (i) => shape(111, 83, put(49, 62, bird(['#DDB4E7', '#93DCCB', '#FFC489'][i], '#FFF0C0')));
const OWL = shape(122, 126, cut('M12 98Q3 76 19 47L12 16L39 28Q61 18 83 28L109 15L101 46Q118 69 110 101Q86 128 50 120Q24 117 12 98z', '#BF85CA', 4) +
  '<path d="M20 88Q27 55 50 58Q54 39 61 40Q75 40 81 58Q106 57 105 89Q89 115 63 114Q34 114 20 88z" fill="#FFD2CA"/>' +
  '<g fill="#FFF2D3"><circle cx="42" cy="62" r="22"/><circle cx="82" cy="62" r="22"/></g>' +
  '<g fill="#5A4266"><circle cx="46" cy="63" r="9"/><circle cx="77" cy="58" r="10"/></g><path d="M51 75L72 73L64 90z" fill="#F4A64A"/>');
const DUST = shape(144, 64, cut('M4 38Q11 24 31 30Q33 13 56 20Q71-4 94 17Q116 8 123 29Q140 25 141 44Q138 54 117 55Q91 68 73 55Q48 67 31 54Q5 56 4 38z', '#FCE4B4'));
const POP = shape(120, 120, put(60, 60, star(55, '#FFDE81') + star(37, '#FFF7D3')));

const PATH = [
  { id: 'leaves', sound: 'crunch', lines: ['race-stop', 'moves-stamp'], props: [[LEAF(0), 43, 13, 14], [LEAF(1), 53, 14, 13], [LEAF(2), 61, 13, 11]] },
  { id: 'puddle', sound: 'drip', lines: ['ask-jump', 'day-puddle'], props: [[PUDDLE, 49, 12, 37], [LILY, 49, 14, 13], ['duck', 51, 15, 8]] },
  { id: 'birds', sound: 'flap', lines: ['day-night', 'ask-fly'],
    props: [[TWIG, 53, 14, 16], [BIRD(0), 42, 25, 12], [BIRD(1), 50, 33, 12], [BIRD(2), 60, 40, 12]] },
  { id: 'high', sound: 'up', lines: ['magic-small', 'day-reach'], props: [[TWIG, 54, 14, 29], ['kite', 60, 43, 13], [ROCK, 47, 14, 15]] },
  { id: 'wait', sound: 'steps', lines: ['day-play', 'day-wait'], props: [[MUSHROOM, 40, 14, 12], ['mouse-face', 37, 14, 11]] },
  { id: 'box', sound: 'knock', lines: ['day-open', 'hide-box'], props: [[CRATE, 51, 13, 24], [LID, 51, 25, 25]] },
];
const MAGIC = ['magic-big', 'magic-frog', 'itc-blue'];

const prop = (b, art, x, y, w, cls = 'lion-prop', z = 5) => b.put(art, { x, y, w, cls, z, sound: '' });
const pawsTo = (b, pals, positions, ms) => Promise.all(pals.map((p, i) => b.go(p, positions[i], ms)));
const atX = (el) => Number(el.style.getPropertyValue('--x'));
const onGround = (pals, x, to = {}) => pals.map((_, i) => ({ x: x + i * 17, y: 14, turn: 0, ...to }));
const effects = (b, name, at = .5, size = 1, v = .8) => {
  if (!b.signal.aborted && !document.body.classList.contains('hearing')) b.fx(name, { at, size, v });
};

async function scatter(b, x, y, dust = false) {
  const propArt = dust ? DUST : POP;
  const pieces = Array.from({ length: dust ? 4 : 5 }, (_, i) => prop(b, propArt, x, y, dust ? 11 : 7, 'lion-particle', 9));
  try {
    await Promise.all(pieces.map((p, i) => b.go(p, { x: x + (i - 1.5) * 10, y: y + (dust ? 2 : 11) + i % 2 * 7,
      w: dust ? 17 + i * 2 : 3, fade: true, turn: dust ? i * 15 : 100 + i * 45 }, dust ? 640 : 480, 'ease-out')));
  } finally { pieces.forEach((p) => p.remove()); }
}

async function walk(b, pals, x, careful) {
  pals.forEach((p) => p.classList.add('lion-tiptoe'));
  effects(b, 'steps', .44, careful ? .65 : 1, careful ? .44 : .74);
  try { await pawsTo(b, pals, onGround(pals, x), careful ? 1530 : 1050); }
  finally { pals.forEach((p) => p.classList.remove('lion-tiptoe')); }
}

async function obstacle(b, spot, props, id, level, pals) {
  const [a, c, d] = props;
  if (spot.id === 'leaves') {
    const stomp = id === 'moves-stamp';
    if (stomp) await pawsTo(b, pals, onGround(pals, 35, { y: 20 }), 270);
    else await pawsTo(b, pals, pals.map((p) => ({ x: atX(p), turn: -12 })), 430);
    effects(b, 'crunch', .44, level === 2 || stomp ? 1.4 : .63);
    await Promise.all([pawsTo(b, pals, onGround(pals, 39), 570),
      ...props.map((p, i) => b.go(p, { x: 33 + i * 14, y: 19 + (i + 1) * (stomp ? 8 : 4) + level * 4, turn: (i - 1) * 120, fade: true }, 1060))]);
  } else if (spot.id === 'puddle') {
    const jump = id === 'ask-jump';
    effects(b, jump ? 'boing' : 'bubble', .43);
    await Promise.all([b.go(c, { x: jump ? 46 : 43, turn: 12 }, 660),
      pawsTo(b, pals, onGround(pals, 37, { y: jump ? 31 : 20, turn: -9 }), 670)]);
    effects(b, level ? 'splash' : 'drip', .49, .7 + level * .4);
    await Promise.all([b.go(d, { x: 61, y: level === 2 ? 37 : 20, turn: level === 2 ? 370 : 16, w: level === 2 ? 16 : 10 }, 1060),
      b.go(a, { w: 37 + level * 4 }, 650), pawsTo(b, pals, onGround(pals, 41), 930)]);
  } else if (spot.id === 'birds') {
    const sleep = id === 'day-night';
    effects(b, sleep ? 'snore' : 'flap', .55, .55 + level * .3, .63);
    await Promise.all(props.slice(1).map((p, i) => b.go(p, sleep ?
      { x: 43 + i * 8, y: 23 + i * 5, size: .86, turn: 16 + i * 5 } :
      { x: 22 + i * 19, y: 64 + level * 3, turn: -22 + i * 15, fade: true }, 1190)));
  } else if (spot.id === 'high') {
    const small = id === 'magic-small';
    effects(b, small ? 'shrink' : 'spring', .51, .65 + level * .4);
    await Promise.all([b.go(a, small ? { w: 13 } : { turn: 13 + level * 9 }, 830),
      b.go(c, { x: 49, y: small ? 28 : 42 + level * 4, turn: 85 + level * 80 }, 960),
      pawsTo(b, pals, onGround(pals, 36, { y: small ? 14 : 26 + level * 3 }), 950)]);
    effects(b, 'zip', .52, .83);
    await Promise.all([b.go(c, { x: 36, y: 25, turn: 8 }, 800), pawsTo(b, pals, onGround(pals, 36), 810)]);
  } else if (spot.id === 'wait') {
    const play = id === 'day-play';
    effects(b, play ? 'spring' : 'steps', .39, .55 + level * .5);
    await Promise.all([b.go(c, { x: 29, y: play ? 39 + level * 6 : 24, turn: play ? 360 : -12 }, 730),
      pawsTo(b, pals, onGround(pals, play ? 36 : 27, { turn: 8 }), 740)]);
    effects(b, 'boing', .45, .55);
    await Promise.all([b.go(c, { x: 48, y: 30, turn: 0 }, 800), pawsTo(b, pals, onGround(pals, 31), 820)]);
  } else {
    const peek = id === 'hide-box';
    effects(b, 'door', .52);
    if (peek) await b.go(pals[1], { x: 49, y: 20, turn: 24 }, 560);
    const owl = prop(b, OWL, 52, 16, 10, 'lion-box-guest', 4);
    await Promise.all([b.go(c, { x: 62, y: 37 + level * 5, turn: 78 + level * 22 }, 790),
      b.go(owl, { x: 52, y: 27, w: 13 }, 650)]);
    effects(b, 'pop', .54, .8 + level * .45);
    await Promise.all([scatter(b, 51, 35), b.go(owl, { x: 28, y: level === 2 ? 66 : 54, turn: 360, fade: true }, 1070),
      pawsTo(b, pals, onGround(pals, 37), 890)]);
    owl.remove();
  }
}

export async function play(root, { signal, home, finish }) {
  const b = openBoard(root, { signal, home, finish }, 'lion', 5);
  const names = pickFresh(PALS.filter((name) => !previous.names.includes(name)), 2, 'friend');
  const [treasure] = pickFresh(TREASURES.filter((id) => id !== previous.treasure), 1, 'treasure');
  const path = fresh(PATH, 4, (spot) => `lion-path-${spot.id}`);
  if (path.map((spot) => spot.id).join() === previous.path) [path[0], path[1]] = [path[1], path[0]];
  const food = treasure === 'cookie' || treasure === 'pizza';
  const endings = food ? ['share', 'return', 'play'] : ['return', 'play'];
  const [ending] = pickFresh(endings.filter((id) => id !== previous.ending), 1, 'ending');
  previous = { names, treasure, path: path.map((spot) => spot.id).join(), ending };
  const lastLine = { share: 'shop-thanks', return: 'here-you-are', play: 'moves-turn' }[ending];
  const quietMotion = calm();
  let unmeasured = 0;
  b.preload(['its-lion', 'day-night', 'race-go', 'here-you-are', 'day-play', 'shop-surprise', lastLine, ...path.flatMap((spot) => spot.lines)]);
  const lion = prop(b, LION, 76, 14, 57, 'lion-sleeper', 3);
  const ear = prop(b, EAR, 54, innerWidth > innerHeight ? 51 : 57, 12, 'lion-lantern', 8);
  const quilt = prop(b, QUILT, 83, 30, 36, 'lion-quilt', 4);
  const cushion = prop(b, CUSHION, 66, 14, 23, 'lion-cushion', 1);
  const prize = prop(b, treasure, 23, 28, 15, 'lion-prize', 2);
  const pals = names.map((name, i) => prop(b,
    h('span', {}, h('span', { class: 'lion-pal-picture' }, art(FACES[name] || name)),
      h('span', { class: 'lion-pal-bubble', 'aria-hidden': 'true' }),
      h('span', { class: i ? 'lion-rock-mask' : 'lion-tree-mask', 'aria-hidden': 'true' })),
    10 + i * 17, 14, 18, 'lion-pal', 6));
  const pose = (value) => { lion.dataset.pose = value; };
  const snore = (big = false) => { pose('sleep'); effects(b, 'snore', .7, big ? 1.7 : .94, big ? .95 : .64); };

  // 귀 불빛은 말하는 동안 소리 없이 커집니다. 받아쓰기만 되는 기기에서도 귀가 까닥여요.
  async function listen(turn) {
    ear.classList.add('lion-ready');
    const set = (v) => {
      if (document.body.classList.contains('hearing')) ear.style.setProperty('--lion-volume', 1 + Math.min(1, v) * .95);
    };
    const stop = b.onVoice(set);
    const monitor = new MutationObserver(() => { if (b.mic.el.classList.contains('heard')) ear.classList.add('lion-caught'); });
    monitor.observe(b.mic.el, { attributes: true, attributeFilter: ['class'] });
    try { return await turn(); }
    finally { monitor.disconnect(); stop(); ear.classList.remove('lion-ready', 'lion-caught'); ear.style.removeProperty('--lion-volume'); }
  }

  const sayIt = (id, to, by) => listen(() => b.speak(id, { to, by, chances: 1, replay: false }));
  const sizeOf = (loud) => loud == null ? unmeasured++ % 3 : loud < softUntil ? 0 : loud > loudAbove ? 2 : 1;
  const echo = async (r, as, face) => {
    if (!r.voice || r.voice.duration > 5) return;
    await b.voice(r.voice, as, face).catch((error) => { if (signal.aborted) throw error; });
  };

  async function tuck(to, by, second = false) {
    const r = await sayIt('day-night', to, by);
    snore(true);
    const smallQuilt = second && prop(b, QUILT, atX(pals[1]), 37, 19, 'lion-quilt', 7);
    await Promise.all([b.go(quilt, { y: 16, x: 83, turn: 0, fade: false }, 1020),
      smallQuilt && b.go(smallQuilt, { y: 16, turn: -9 }, 950), echo(r, second ? 'mouse' : 'cave', to)]);
    if (smallQuilt) {
      effects(b, 'flap', .45);
      await b.go(smallQuilt, { x: 64, y: 39, turn: 140, fade: true }, 850);
      smallQuilt.remove();
    }
    await b.go(quilt, { y: 24, turn: 12, fade: true }, 780);
  }

  async function react(level, r, pal, step) {
    const line = level === 2 ? 'giant' : level === 1 ? 'robot' : 'mouse';
    if (level === 0) {
      pose('giggle');
      effects(b, 'sparkle', .58, .65);
      await Promise.all([scatter(b, 65, 34), walk(b, pals, 25 + step * 3, true), echo(r, line, pal)]);
    } else if (level === 1) {
      pose('alert');
      pals.forEach((p) => p.classList.add('lion-freeze'));
      effects(b, 'click', .61);
      await Promise.all([b.wait(quietMotion ? 450 : 1250), echo(r, line, pal)]);
      pals.forEach((p) => p.classList.remove('lion-freeze'));
      snore();
      await walk(b, pals, 25 + step * 3, true);
    } else {
      pose('startled');
      effects(b, 'bang', .65, 1.2);
      await Promise.all([scatter(b, 62, 36),
        pawsTo(b, pals, onGround(pals, 12 + step * 3, { y: 20 }).map((p, i) => ({ ...p, turn: i ? 325 : -300 })), 760),
        echo(r, line, pal)]);
      effects(b, 'thud', .42, 1.1);
      await pawsTo(b, pals, onGround(pals, 15 + step * 3, { turn: -13 }), 420);
      await b.tell('day-night', { from: lion });
      snore();
      await walk(b, pals, 25 + step * 3, false);
    }
    pose('sleep');
  }

  // 아는 엉뚱한 말은 주문으로, 처음 듣는 말은 종이 버섯의 재주로 받아 줍니다.
  async function surprise(id) {
    const frog = id === 'magic-frog', big = id === 'magic-big', blue = id === 'itc-blue';
    const mushroom = prop(b, MUSHROOM, 49, 18, 10, 'lion-prop', 8);
    effects(b, big ? 'grow' : 'pop', .52);
    let toy = mushroom;
    if (frog || blue) {
      await b.go(mushroom, { y: 26, turn: -13 }, 270);
      if (blue) mushroom.classList.add('lion-blue');
      if (frog) {
        toy = prop(b, 'frog', 49, 26, 10, 'lion-prop', 8);
        mushroom.remove();
      }
      effects(b, 'sparkle', .52);
    }
    await b.go(toy, { y: frog ? 49 : 33, w: big ? 31 : 19, turn: frog ? 360 : -22 }, 730);
    effects(b, 'spring', .52);
    await b.go(toy, { x: 29, y: 20, turn: -135, fade: true }, 780);
    toy.remove();
  }

  async function race(to, i) {
    const r = await sayIt('race-go', to, 'both');
    const strength = r.loud ?? [.62, .88][i], distance = 14 + strength * 30;
    b.music('race');
    pose('up');
    effects(b, 'roll', .53, .8 + strength, .95);
    pals.forEach((p) => p.classList.add('lion-running'));
    const x = atX(pals[0]), tumble = onGround(pals, x - distance, { y: 18 + strength * 9, turn: -180 - strength * 230 });
    try {
      await Promise.all([scatter(b, x + 10, 14, true), pawsTo(b, pals, tumble, 1030),
        b.go(lion, { x: (i ? 74 : 82) - strength * 9, y: 17, turn: i ? -7 : 11 }, 1080),
        b.go(prize, { x: (i ? 63 : 71) - strength * 9, y: 34, turn: -29 }, 1080), echo(r, 'cave', to)]);
      effects(b, 'thud', .35, 1.2);
      await pawsTo(b, pals, onGround(pals, Math.max(12, x - distance + 12)), 680);
    } finally { pals.forEach((p) => p.classList.remove('lion-running')); }
  }

  try {
    quilt.style.opacity = '0';
    pose('sleep');
    await b.paper(field());
    snore();
    effects(b, 'whoosh', .65, .8);
    await Promise.all([b.go(prize, { x: 66, y: 24, turn: 355, w: 17 }, 1570), pawsTo(b, pals, onGround(pals, 12, { turn: -18 }), 900)]);
    effects(b, 'boing', .69);
    await b.tell('its-lion', { from: pals[0] });
    await tuck(lion, 0);

    for (const [i, spot] of path.entries()) {
      const props = spot.props.map(([art, x, y, w]) => prop(b, art, x, y, w, 'lion-obstacle', 4));
      effects(b, spot.sound, .5, .65, .64);
      await pawsTo(b, pals, onGround(pals, 12 + i * 2), 850);
      const r = await listen(() => b.anything([...spot.lines, ...MAGIC], { by: (i + 1) % 2, ideas: spot.lines, replay: false }));
      const level = sizeOf(r.loud), id = r.id || r.idea || spot.lines[1];
      if (MAGIC.includes(r.id) || (!r.id && r.heard && r.text)) {
        await Promise.all([surprise(r.id), react(level, r, pals[i % 2], i)]);
      } else await react(level, r, pals[i % 2], i);
      await obstacle(b, spot, props, id, level, pals);
      await Promise.all(props.map((p) => b.go(p, { fade: true }, 410)));
      props.forEach((p) => p.remove());
      await b.star();
      if (i === 1) await tuck(pals[1], 1, true);
    }

    // 발끝에 물건이 닿는 순간, 이번에는 둘이서 크게 불러요.
    await walk(b, pals, 43, true);
    effects(b, 'bell', .62);
    await Promise.all([b.go(prize, { x: 63, y: 29, turn: -13 }, 770), scatter(b, 63, 29)]);
    ear.classList.add('lion-race-cue');
    await race(pals[1], 0);
    cushion.remove();
    quilt.remove();
    await b.paper(field(true));
    await pawsTo(b, pals, onGround(pals, 40), 850);
    await race(pals[0], 1);
    ear.classList.remove('lion-race-cue');

    // 사자가 쫓아온 까닭을 이제 알게 됩니다.
    b.music(ending === 'play' ? 'dance' : 'night');
    const x = Math.max(16, atX(pals[0]) + 8);
    await Promise.all([b.go(lion, { x: 79, y: 14, turn: 0 }, 790),
      b.go(prize, { x: 59, y: 27, turn: 0, w: 18 }, 800), pawsTo(b, pals, onGround(pals, x), 800)]);
    pose('giggle');
    effects(b, 'pop', .59);
    await scatter(b, 60, 31);
    if (ending === 'play') {
      await b.tell('day-play', { from: lion });
      const r = await sayIt(lastLine, lion, 'both');
      effects(b, 'tada', .63);
      await Promise.all([echo(r, 'mouse', lion), scatter(b, 58, 40),
        ...[lion, ...pals, prize].map((p) => b.go(p, { turn: quietMotion ? 10 : 360, y: p === prize ? 47 : 25 }, 1130))]);
      await Promise.all([b.go(lion, { y: 14 }, 550), b.go(prize, { y: 28 }, 550), pawsTo(b, pals, onGround(pals, x), 550)]);
    } else if (ending === 'share') {
      const half = (side) => prop(b, treasure, 59, 27, 18, `lion-half-${side}`, 7);
      const portions = [half('left'), half('right')];
      prize.remove();
      effects(b, 'crack', .6);
      await Promise.all(portions.map((p, i) => b.go(p, { x: i ? 71 : x + 15, y: 25, turn: i ? 12 : -12 }, 930)));
      await b.tell('shop-surprise', { from: lion });
      const r = await sayIt(lastLine, lion, 0);
      effects(b, 'munch', .65);
      await Promise.all([echo(r, 'mouse', pals[0]),
        ...portions.map((p) => b.go(p, { y: 32, w: 5, fade: true }, 860))]);
      effects(b, 'burp', .69, .7);
      snore(true);
    } else {
      await b.tell('here-you-are', { from: lion });
      await b.go(prize, { x: x + 17, y: 30 }, 930);
      const r = await sayIt(lastLine, pals[0], 1);
      effects(b, 'sparkle', .47);
      await Promise.all([b.go(prize, { x, y: 26, turn: -16 }, 950), echo(r, 'mouse', pals[1])]);
      snore(true);
    }
    if (ending !== 'play') {
      pals.forEach((p) => p.classList.add('lion-snoozer'));
      await pawsTo(b, pals, onGround(pals, x).map((p, i) => ({ ...p, turn: i ? 28 : -34, size: .85 })), 990);
      effects(b, 'snore', .4, .53, .82);
    }
    await b.star();
    await b.wait(1050);
    b.music('band'); // 반주가 없는 곡 자리
    await b.end();
  } finally {
    root.classList.add('lion-still');
  }
}
