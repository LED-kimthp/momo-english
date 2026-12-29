// 달빛 잠옷 파티. 부르면 단서가 움직이고, 찾아 주면 친구마다 다르게 나와요.
import { openBoard } from '../board.js';
import { mayOpen, openEyes } from '../eyes.js';
import { bunting, cut, lite, over, ply, put, row, wide } from '../paper.js';
import { star } from '../scenery.js';
import { fresh } from '../today.js';
const MOON = 'M53 2C18-6-8 27 4 56C15 84 55 90 76 62C45 71 22 31 53 2z';
const windowPane = (x, y) => put(x, y, over(
  cut('M0 210V86A92 86 0 0 1 184 86V210z', '#FFE3AB', 6) +
  '<path d="M12 194V86A80 74 0 0 1 172 86V194z" fill="#353873"/>' +
  put(54, 36, cut(MOON, '#FFE292'), -12, .83) +
  put(143, 96, star(12, '#FFF0B5')) + put(45, 148, star(10, '#CBECFF')) +
  '<path d="M12 119H172V128H12zM88 4H96V194H88z" fill="#FFE3AB"/>' +
  cut('M-14 195H198V210H-14z', '#EEAD89', 4)));
const shelf = (x, y, trim) => put(x, y, over(
  '<path d="M10 20L17 89H75L82 20z" fill="#FFBE87"/><path d="M0 20Q0 4 15 4H78Q92 4 92 20Q53 42 0 20z" fill="#F58FB5"/>' +
  row(4, (i) => `<rect x="${111 + i * 22}" y="${15 + i % 2 * 13}" width="18" height="${74 - i % 2 * 13}" rx="4" fill="${['#FFE3AB', '#83DCD2', '#FFABBC', '#BED2FF'][i]}"/>`) +
  cut('M-24 90H224V106H-24z', trim, 5)));

function room([wall, glow, floor, trim], party = false) {
  return (f) => [
    ply('hide-wall', wide(`<rect width="1600" height="1000" fill="${wall}"/><path d="M400 ${f}V420C400 90 1200 90 1200 420V${f}z" fill="${glow}"/>` +
      row(30, (i) => put(25 + (i * 241) % 1570, 135 + (i * 127) % 555, star(i % 2 ? 7 : 11, lite(wall, .42)))))),
    ply('hide-furniture', wide(windowPane(113, Math.max(156, f - 540)) + shelf(1324, Math.max(285, f - 375), trim) +
      (party ? over(bunting(1600, 85, 56, 17, ['#FFE4A5', '#F985AD', '#A0E6DA', '#BEAFF8'], 29)) : ''))),
    ply('hide-floor', wide(cut(`M-10 ${f - 20}H1610V${f + 14}H-10z`, trim, 4) +
      cut(`M-10 ${f}H1610V1050H-10z`, floor, 6) +
      row(10, (i) => `<path d="M${i * 177} ${f + 6}L${800 + (i * 176 - 792) * 1.55} 1050" stroke="${trim}" stroke-width="4" opacity=".38"/>`))),
  ];
}
const BEDROOM = ['#62569F', '#756BB6', '#B99DE0', '#8867B2'];
const PLAYROOM = ['#2F8691', '#439EAA', '#92D6BF', '#4DA9A1'];
const DRESSING = ['#A64579', '#BF5F96', '#F1ADC3', '#CA739F'];
const BATHROOM = ['#4077B3', '#568FCB', '#A0D6EC', '#659BD3'];
const PARTY = ['#6359A6', '#8A79CC', '#E3B3DB', '#A581C6'];

const shape = (w, h, svg) => ({ box: [w, h], svg });
const cushion = (c) => shape(110, 31, cut('M3 17C-1 4 29 1 54 1S112 5 107 18C104 32 8 33 3 17z', c, 2) +
  `<path d="M15 15Q55 3 96 15Q52 12 15 15z" fill="${lite(c, .5)}"/>`);
const BED = shape(240, 125, cut('M3 120V23Q3 7 20 7H49Q61 7 61 29V55H220Q235 55 235 72V120H215V98H24V120z', '#9361B5', 3) +
  '<path d="M25 91H215V120H25z" fill="#493668"/>' + cut('M25 52H213Q222 52 222 72H25z', '#FFF3DC') +
  cut('M25 49Q28 33 67 36L85 50z', '#B6E3FA'));
const QUILT = shape(204, 79, cut('M3 7Q81 1 129 7Q158 12 197 5L201 63Q181 70 158 64Q127 76 103 66Q72 76 48 65Q24 73 1 65z', '#F38BB1', 3) +
  row(6, (i) => put(19 + i * 33, 28 + i % 2 * 17, star(9, i % 2 ? '#FFD9EC' : '#FFE4A5'))));
const EARS = shape(80, 73, cut('M33 71Q4 52 6 15Q9-2 22 6Q39 14 43 71zM44 72Q43 13 62 6Q77 0 76 20Q74 54 52 73z', '#FFF3E1', 2) +
  '<path d="M33 58Q15 37 15 17Q25 11 33 58zM52 57Q55 16 66 14Q70 29 52 57z" fill="#F595B1"/>');
const CRATE = shape(200, 112, cut('M6 19L92 4L192 22L183 104L93 109L15 89z', '#DA914A', 4) +
  '<path d="M7 23L94 9L189 24L97 44z" fill="#62405D"/><path d="M97 44L189 24L181 101L97 108z" fill="#FFC57C"/><path d="M135 37L154 33L153 67L134 71z" fill="#FFE4AB"/>');
const LID = shape(208, 55, cut('M4 22L94 3L201 22V33L103 51L4 34z', '#FFBE72', 3) +
  '<path d="M4 22L94 3L201 22L104 41z" fill="#FFCE93"/><path d="M72 8L90 4L184 24L163 28z" fill="#FFF0BC"/>');
const NOSE = shape(90, 56, '<ellipse cx="45" cy="34" rx="41" ry="20" fill="#FFE1BB"/>' +
  cut('M20 14Q31-3 59 4Q79 9 66 27Q44 52 24 29Q17 21 20 14z', '#573650'));
const ROD = shape(210, 35, cut('M7 8H201Q209 8 209 16T201 24H7Q0 24 0 16T7 8z', '#FFC176', 3) +
  '<circle cx="8" cy="15" r="8" fill="#FFE0A1"/><circle cx="201" cy="15" r="8" fill="#FFE0A1"/>');
const DRAPE = shape(102, 156, cut('M3 4H98V140Q77 154 55 144Q32 155 3 143z', '#FF728E', 3) +
  '<path d="M20 7H34V148L20 146zM62 7H77V146L62 148z" fill="#FF9CB0"/><path d="M3 131Q34 145 56 134Q79 144 98 133V141Q76 152 55 144Q32 155 3 143z" fill="#FFCF83"/>');
const TAIL = shape(108, 90, cut('M5 76C41 82 32 43 41 20C61-17 112 2 101 31C97 43 79 39 81 27C82 16 65 17 60 27C55 40 68 96 7 87z', '#FFAF56', 2) +
  '<path d="M41 26L58 31L58 41L38 37zM37 52L57 57L55 65L34 62z" fill="#D9774E"/>');
const TUB = shape(230, 116, cut('M7 33Q43 16 116 17Q193 17 220 33Q217 77 190 96L186 109H166L161 99H67L61 109H41L36 95Q13 79 7 33z', '#F2FBFF', 3) +
  '<path d="M15 42Q114 65 212 40Q203 80 179 92H54Q23 79 15 42z" fill="#B8E9EE"/><ellipse cx="114" cy="35" rx="92" ry="14" fill="#5DBACD"/>' +
  cut('M174 27V12Q174 2 189 2T204 12V22H195V13H183V29z', '#FFCD85', 2));
const FOAM = shape(170, 80, cut('M10 64Q-5 47 14 35Q12 13 41 19Q59-7 83 14Q112-3 130 25Q153 16 159 38Q180 51 158 70Q135 86 113 73Q84 86 61 72Q30 86 10 64z', '#E1FAFF', 2) +
  '<g fill="#FFF"><circle cx="38" cy="35" r="10"/><circle cx="71" cy="25" r="12"/><circle cx="108" cy="30" r="10"/><circle cx="137" cy="46" r="8"/></g>');
const BILL = shape(81, 47, cut('M3 20Q13 4 42 7Q68 15 77 29Q72 45 40 43Q11 43 3 20z', '#FFA73A', 3) +
  '<path d="M16 26Q42 39 71 28Q54 45 16 26z" fill="#DE7041"/>');
const sock = (c, band) => shape(85, 106, cut('M33 5H76V63C76 90 52 101 20 98C-4 97-4 69 20 62L33 58z', c, 3) +
  `<path d="M33 6H76V23H33zM33 29H76V37H33zM11 68Q28 74 28 99Q4 99 3 85Q1 76 11 68z" fill="${band}"/>`);

const SPOTS = [
  { id: 'hide-bed', hint: 'hide-ears', pal: 'rabbit-face', colors: BEDROOM, base: BED, clue: EARS, cover: QUILT,
    coverAt: [59, 19, 44], clueAt: [65, 12, 13], lift: { x: 64, y: 39, turn: 16, size: .89 }, peek: { x: 64, y: 22, turn: -6 } },
  { id: 'hide-box', hint: 'hide-box-hint', pal: 'dog-face', colors: PLAYROOM, base: CRATE, clue: NOSE, cover: LID,
    coverAt: [60, 36, 42], clueAt: [66, 32, 15], lift: { x: 47, y: 46, turn: -32, size: .78 }, peek: { x: 67, y: 35, turn: 8 } },
  { id: 'hide-curtain', hint: 'hide-curtain-hint', pal: 'cat-face', colors: DRESSING, base: ROD, clue: TAIL, cover: DRAPE,
    coverAt: [48, 22, 23], clueAt: [77, 22, 13], lift: { x: 37, y: 25, turn: 5, size: .64 }, peek: { x: 73, y: 26, turn: -28 } },
  { id: 'hide-bath', hint: 'hide-bath-hint', pal: 'duck', colors: BATHROOM, base: TUB, clue: BILL, cover: FOAM,
    coverAt: [59, 32, 40], clueAt: [71, 31, 14], lift: { x: 48, y: 43, turn: -24, size: .69 }, peek: { x: 70, y: 34, turn: -12 } },
];
const seats = [22, 40, 58];
const cushions = ['#FFE09A', '#9BE5D4', '#FFABCB'];
const place = (b, art, [x, y, w], cls, z) => b.put(art, { x, y, w, cls, z });
const move = (b, el, to, ms, ease) => b.go(el, to, ms, ease).catch(() => {});

async function tumble(b, spot, pal, base, cover, other, seat) {
  const land = { x: seat, y: 7, w: 17, turn: 0 };
  b.spark(pal);
  if (spot.id === 'hide-bed') {
    const board = place(b, 'carrot', [64, 28, 29], 'hide-carrot', 6);
    move(b, cover, { y: 54, turn: 23 }, 800);
    b.fx('whoosh');
    move(b, board, { x: 78, y: 20, turn: -12 }, 1080);
    await b.go(pal, { x: 78, y: 35, turn: 18, w: 28 }, 1080);
    move(b, board, { x: 45, y: 12, turn: 18 }, 1500);
    await b.go(pal, { x: 45, y: 29, turn: -17 }, 1500);
    move(b, board, { x: 81, y: 7, turn: 120, w: 13 }, 1320);
    await b.hop(pal, { x: seat, y: 8 }, 3, 900);
    await b.go(pal, land, 1300);
  } else if (spot.id === 'hide-box') {
    for (const [x, y, turn] of [[74, 43, 17], [63, 24, -13], [44, 39, -19], [32, 17, 10]]) {
      b.fx('boing');
      move(b, base, { x, y, turn }, 870, 'ease-in-out');
      move(b, cover, { x: x - 9, y: y + 23, turn: turn - 28, w: 29 }, 870);
      await b.go(pal, { x: x + 1, y: y + 14, turn, w: 25 }, 870, 'ease-in-out');
    }
    b.pop(pal);
    move(b, base, { x: 78, y: 12, turn: -13, w: 32 }, 1230);
    move(b, cover, { x: 78, y: 28, turn: 8, w: 33 }, 1230);
    await b.hop(pal, land, 3, 900);
    await b.go(pal, land, 1200);
  } else if (spot.id === 'hide-curtain') {
    const cord = place(b, shape(22, 122, cut('M8 2H13V96L20 115Q11 123 2 115L8 96z', '#FFD280', 2)), [70, 35, 7], 'hide-cord', 4);
    for (const [x, turn] of [[76, 23], [55, -33], [72, 16], [60, -12]]) {
      b.fx('whoosh');
      move(b, cord, { x, turn: turn * -.5 }, 810, 'ease-in-out');
      await b.go(pal, { x, y: 35, turn, w: 26 }, 810, 'ease-in-out');
    }
    move(b, other, { turn: -7 }, 720);
    await b.hop(pal, land, 4, 800);
    await b.go(pal, land, 1100);
  } else {
    const beard = place(b, FOAM, [70, 41, 16], 'hide-beard', 8);
    b.pop(pal);
    for (const [x, y, turn] of [[78, 32, 20], [72, 16, -13], [35, 18, -22], [42, 11, 8]]) {
      b.fx(x < 50 ? 'whoosh' : 'pop');
      move(b, beard, { x, y: y + 1, turn }, 840, 'ease-in-out');
      await b.go(pal, { x, y, turn, w: 27 }, 840, 'ease-in-out');
    }
    b.spark(beard);
    move(b, beard, { x: 30, y: 32, turn: -40, fade: true }, 1260);
    await b.hop(pal, land, 3, 920);
    await b.go(pal, land, 1200);
  }
}

export async function play(root, { signal, home, finish }) {
  const b = openBoard(root, { signal, home, finish }, 'hide', 5);
  const route = [SPOTS[0], ...fresh(SPOTS.slice(1), 2)];
  const pals = [], voices = [];
  let turn = 0;
  const speak = (id, to, by = 'both') => b.speak(id, { to, by, chances: 2 });
  const mats = seats.map((x, i) => place(b, cushion(cushions[i]), [x, 4, 20], 'hide-cushion', 2));
  await b.paper(room(BEDROOM));
  const house = place(b, 'house', [56, 15, 46], 'hide-house', 6);
  await b.tell('hide-party', { act: 'wave' });
  b.spark(house);
  await b.go(house, { size: 1.15, fade: true }, 720);
  const guests = route.map((spot, i) => place(b, spot.pal, [seats[i], 7, 17], 'hide-guest', 5));
  await Promise.all(guests.map((pal, i) => b.hop(pal, { x: 32 + 18 * i, y: 23 }, i + 1, 650)));
  b.fx('whoosh');
  await Promise.all(guests.map((pal, i) => b.go(pal, { x: 15 + i * 35, y: 44, turn: 30 - i * 30, fade: true, w: 9 }, 720)));
  b.clear(...mats);

  for (const [i, spot] of route.entries()) {
    if (i) await b.paper(room(spot.colors));
    await b.turn(turn);
    const curtain = spot.id === 'hide-curtain';
    const base = place(b, spot.base, curtain ? [59, 57, 46] : [59, 12, 53], 'hide-base', 3);
    const clue = place(b, spot.clue, spot.clueAt, 'hide-clue', i === 0 ? 7 : 5);
    const cover = place(b, spot.cover, spot.coverAt, 'hide-cover', 6);
    const other = curtain && place(b, DRAPE, [69, 22, 23], 'hide-cover', 6);
    if (i === 0) {
      await b.tell('hide-empty');
      await speak('ask-hide', clue, turn++);
      b.pop(clue);
      await b.go(clue, { y: 17, w: 17, turn: -16 }, 750);
    } else {
      b.shake(cover);
      b.fx('tap');
      await b.go(clue, { x: spot.clueAt[0] + 5, turn: -16 }, 870);
    }
    await b.tell(spot.hint);
    await speak(spot.id, cover, turn++);
    b.fx('whoosh');
    if (other) move(b, other, { x: 82, y: 25, turn: -7, size: .64 }, 870);
    await b.go(cover, spot.lift, 1450);
    clue.remove();
    const pal = b.put(spot.pal, { ...spot.peek, w: 22, z: 7, cls: 'hide-guest' });
    b.pop(pal);
    const { voice } = await speak('hide-found', pal);
    if (voice) voices.push({ voice, pal });
    await tumble(b, spot, pal, base, cover, other, seats[i]);
    pals.push(pal);
    await b.star();
    b.clear(...mats, ...pals);
  }

  // 아이가 숨을 때에만 카메라를 잠깐 쓰고, 움직임을 보면 모모가 돌아봐요.
  await b.paper(room(PARTY, true));
  await b.turn(turn);
  const peek = place(b, 'see-no-evil-monkey', [55, 16, 33], 'hide-guest', 4);
  await b.tell('q-where', { act: 'hide' });
  const socks = [sock('#93DFD5', '#FFE29A'), sock('#FC99BC', '#FFF0BA')].map((art, i) =>
    place(b, art, [36 + i * 38, 14, 20], 'hide-sock', 5));
  const eyes = mayOpen() ? await openEyes(signal, 1800) : null;
  try {
    eyes?.over(b.box);
    const { left, right, top, bottom } = socks[0].getBoundingClientRect();
    b.momo.look((left + right) / 2, (top + bottom) / 2);
    await b.tell('hide-socks', { act: 'wave' });
    if (eyes) await b.tell('hide-wiggle');
    for (const [i, s] of socks.entries()) {
      move(b, s, { y: 19, turn: i ? 24 : -24 }, 1080);
      await b.go(peek, { x: i ? 61 : 46, turn: i ? 18 : -18 }, 1080);
      if (eyes?.moving() > .035) b.momo.look(innerWidth / 2, innerHeight * .42);
    }
  } finally {
    eyes?.close();
    eyes?.video.remove();
  }
  await speak('ask-hide', socks[1], turn++);
  b.fx('boing');
  await Promise.all(socks.map((s, i) => b.hop(s, { x: 24 + 58 * i, y: 12 }, 3, 750)));
  await b.star();
  if (b.duo) await b.crew.both();
  await speak('hide-found', peek);
  b.spark(peek, 18);
  b.party();
  peek.remove();
  [14, 86].forEach((x, i) => {
    place(b, cushion('#D1BAFF'), [x, 5, 16], 'hide-cushion', 2);
    move(b, socks[i], { x, y: 7, w: 14, turn: i ? 12 : -12 }, 1320);
  });
  mats.forEach((mat, i) => move(b, mat, { x: 32 + 18 * i, w: 17 }, 1320));
  await Promise.all([b.tell('found-you', { act: 'cheer' }),
    ...pals.map((p, i) => b.hop(p, { x: 32 + 18 * i, y: 8 }, 3, 900))]);
  await b.star();
  const { voice, pal } = voices.at(-1) || { pal: pals[0] };
  b.pop(pal);
  await b.voice(voice, 'mouse', pal, 'hide-found');
  await Promise.all(pals.map((p) => b.hop(p, {}, 3, 850)));
  await b.end();
}
