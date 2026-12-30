import { openBoard } from '../board.js';
import { grows } from '../crew.js';
import { at, bunting, cut, over, ply, put, row, wide } from '../paper.js';
import { shuffle } from '../ui.js';
const BODY = 'M61 205C39 171 55 88 83 65C113 39 191 39 222 69C251 97 262 177 239 215C218 251 89 251 61 205Z';
const ARM = cut('M65 136C37 127 10 146 10 180C10 195 18 216 36 214C48 212 49 201 41 194C31 184 36 167 55 168Z', '#EDA265');
const SHORT = cut('M67 134C40 134 25 153 28 169C31 190 50 186 54 170L70 161Z', '#EDA265');
const FOOT = cut('M122 215C115 243 101 245 77 244C42 242 35 273 58 282C79 290 126 284 136 267L143 221Z', '#EDA265');
const SMALL = cut('M122 217C116 245 86 236 85 257C84 277 123 282 135 264L145 221Z', '#EDA265');
const EAR = cut('M87 111C55 119 22 94 25 68C28 45 58 50 75 71L94 99Z', '#F08FB6') +
  '<path d="M76 101C54 102 37 85 39 72C51 68 66 87 76 101Z" fill="#FFCEE2"/>';
const HORN = cut('M76 81Q52 52 57 17Q64 2 69 19Q79 42 106 60Z', '#8064D9') +
  '<path d="M60 34Q71 37 80 34L85 42Q73 48 62 44Z" fill="#D7C9FF"/>';
const pair = (shape, cls) => `<g class="${cls}-left">${shape}</g><g transform="translate(300) scale(-1 1)"><g class="${cls}-right">${shape}</g></g>`;
const MONSTER = `<g class="make-head"/><g class="make-limbs">${pair(SMALL, 'make-foot')}</g><path class="make-edge" d="${BODY}"/><path class="make-skin" d="${BODY}" transform="translate(3 5)"/>` +
  '<path d="M79 113Q88 77 118 69Q136 66 139 72Q137 78 124 80Q98 85 86 113Q81 122 79 113Z" fill="#fff" opacity=".44"/>' +
  '<ellipse cx="84" cy="165" rx="14" ry="8" fill="#EC7894" opacity=".72"/><ellipse cx="218" cy="165" rx="14" ry="8" fill="#EC7894" opacity=".72"/>' +
  '<g class="make-face"/><g class="make-mouth"/><g class="make-hat"/><g class="make-spots"/>';
const eyes = (three, x = 150, y = 125, s = 1) => put(x, y,
  (three ? [-35, 0, 35] : [-29, 29]).map((dx, i) => {
    const r = three ? 16 : 24, dy = three && i === 1 ? -11 : 0;
    return put(dx, dy, `<g class="make-eye" style="--make-lag:${i * 240}ms">
      <path class="make-lid" d="M${-r} 3Q0 16 ${r} 3Q0 24 ${-r} 3Z" fill="#583052"/>
      <g class="make-open"><ellipse rx="${r}" ry="${r * 1.16}" fill="#FFFCED"/>
      <circle class="make-pupil" cx="2" cy="3" r="${r * .49}" fill="#392C58"/>
      <circle cx="-1" cy="-1" r="${r * .16}" fill="#fff"/></g></g>`);
  }).join(''), 0, s);
const mouth = (big) => put(150, 173, '<path d="M-40-7Q0 9 40-7Q36 30 0 31Q-36 30-40-7Z" fill="#57304F"/>' +
  '<path d="M-19 26Q0 10 20 26Q3 36-19 26Z" fill="#F2799E"/><path d="M-33-5Q-24-2-14 1Q-17 15-23 13Q-30 12-33-5Z" fill="#FFF6DC"/>', 0, big ? 1 : .57);
const hat = (high) => high ? cut('M109 63Q92 53 106 47L120 45L116 7Q150-6 188 7L181 45Q214 45 203 57Q191 71 109 63Z', '#6449AB') +
  '<path d="M120 31Q152 40 184 31L181 45Q150 53 121 46Z" fill="#F6AA52"/>' :
  cut('M111 52Q112 13 151 13Q186 13 194 45Q226 47 210 58Q175 67 111 61Z', '#F66F64') +
  '<path d="M151 15Q176 17 184 46L166 47Q166 28 151 15Z" fill="#FFA695"/><circle cx="151" cy="13" r="6" fill="#FFD179"/>';
const DRAWER = cut('M22 64H202Q213 64 213 77V140Q213 151 202 151H22Q10 151 10 140V77Q10 64 22 64Z', '#A15EC5') +
  '<rect x="24" y="78" width="175" height="55" rx="12" fill="#CC8DEB"/><ellipse cx="112" cy="105" rx="16" ry="10" fill="#FFE197"/>';
const TRAY = cut('M15 44Q4 34 15 20Q41 1 114 1Q189 1 213 20Q225 34 213 44Q192 64 114 64Q34 64 15 44Z', '#E99047') +
  '<ellipse cx="114" cy="29" rx="89" ry="20" fill="#FFCC74"/>';
const GLASS = cut('M68 248Q30 214 30 137C30 62 59 20 108 18C160 16 191 64 191 137Q191 216 151 248Z', '#A252C4', 7) +
  '<path d="M78 231Q47 198 47 136C47 73 70 38 111 36C152 36 175 75 175 136Q175 199 143 231Z" fill="#BDEDFC"/>' +
  '<path d="M58 111Q61 77 82 59L110 47L55 136Z" fill="#EAFEFF"/><path d="M59 148L128 51L140 57L61 170Z" fill="#EAFEFF" opacity=".75"/>' +
  '<path d="M105 50Q110 77 132 81Q111 86 106 110Q101 84 80 81Q102 77 105 50Z" fill="#fff"/>';
const DROP = 'M115 23Q124 49 151 81C184 124 178 173 115 175C56 175 47 129 81 82Q105 51 115 23Z';
const paint = (c) => cut(DROP, c, 5) + '<path d="M83 113Q90 96 100 89Q111 85 104 99Q91 114 88 128Q79 133 83 113Z" fill="#fff" opacity=".8"/>';
const card = (shape) => cut('M24 50Q111 28 203 53L194 166Q111 187 27 166Z', '#FFF3D1', 5) + shape;
const shape = (svg, w = 225, h = 185) => ({ svg, box: [w, h] });
const DOOR = cut('M23 248V94Q23 12 110 12Q197 12 197 94V248Z', '#B463AC', 6) +
  '<path d="M40 244V99Q40 32 111 32Q181 32 181 99V244Z" fill="#714577"/><path d="M41 245V95Q43 47 86 35L104 217Z" fill="#E99BC5"/><circle cx="83" cy="160" r="7" fill="#FFE39D"/>';
const RUG = cut('M17 64L58 38H183L210 64L184 91H45Z', '#F484A7', 5) +
  '<path d="M56 44H78L53 84H35ZM99 43H119L114 86H92ZM142 43H163L175 84H153Z" fill="#FFD5A8"/>';
// 가운데는 비워 두고, 좌우 벽과 바닥만 갈아 끼웁니다.
const ROOMS = [
  ['#F9BA78', '#FFDC9F', '#F2A75F', '#D58151', '#B36BCD'],
  ['#8CD8C4', '#BCF0D6', '#F5D680', '#E9B765', '#43B5A6'],
  ['#C4ADF2', '#E4CDFF', '#B697E9', '#9474CF', '#7D69C5'],
  ['#ADDFF7', '#DBF4FD', '#FFD18A', '#F3B66E', '#5C98D8'],
  ['#EAA8CF', '#FBCDE4', '#E39AC8', '#CA76B2', '#BA6DB6'],
];
const windowPaper = cut('M15 168V87Q15 8 103 8Q191 8 191 87V168Z', '#FFF2C8', 6) +
  '<path d="M34 150V88Q34 29 102 28Q173 28 173 88V150Z" fill="#91D9F7"/><path d="M34 105H172V114H34ZM98 30H108V150H98Z" fill="#FFFADE"/>';
const shelf = (c) => cut('M4 142H209V158H4Z', c, 5) + row(4, (i) => put(22 + i * 43, 134,
  cut(`M0 2V-${38 + i * 12}H31V2Z`, ['#F6849E', '#FFE48B', '#82D7CB', '#F5AA6A'][i]), (i % 2) * 9));
const workshop = (i) => (f) => {
  const [wall, panel, floor, seam, trim] = ROOMS[i];
  return [
    ply('', wide(`<path d="M-30-30H1640V1200H-30Z" fill="${wall}"/><path d="M245 ${f}V245Q245 106 405 106H1195Q1355 106 1355 245V${f}Z" fill="${panel}"/>`)),
    ply('', wide(over(bunting(1600, 63, 60, 13, ['#FFF2AF', '#FF8BAA', '#57C5BA', '#FFF9E1'], 27)))),
    ply('', at('ml', 23, 55, [210, 210], over(i % 2 ? shelf(trim) : windowPaper)) + at('mr', 22, 58, [215, 215], over(i % 2 ? windowPaper : shelf(trim)))),
    ply('', wide(cut(`M-50 ${f}H1650V1200H-50Z`, floor, 9) + row(8, (j) => `<path d="M${j * 230} ${f + 10}L${j * 340 - 390} 1150" stroke="${seam}" stroke-width="5" opacity=".55"/>`))),
  ];
};
export async function play(root, { signal, home, finish }) {
  const b = openBoard(root, { signal, home, finish }, 'make', 5);
  const said = [[], []];
  let by = 0;
  // 공용 쉼 화면은 이 놀이에서 잠깐만 쉬고 스스로 일어납니다.
  const stage = root.parentElement;
  const rest = new MutationObserver(() => {
    const nap = stage.querySelector(':scope > .nap');
    if (nap && !nap.dataset.makeWake) {
      nap.dataset.makeWake = '1';
      b.wait(900).then(() => { if (nap.isConnected) nap.click(); }, () => {});
    }
  });
  if (b.auto && stage) rest.observe(stage, { childList: true });
  signal.addEventListener('abort', () => rest.disconnect(), { once: true });
  const scene = async (i) => { await b.paper(workshop(i)); if (i < 4) await b.turn(by); };
  await scene(0);
  const friend = b.put(shape(MONSTER, 300, 300), { x: 50, y: 10, w: 39, cls: 'make-friend', z: 3 });
  const fill = (el, slot, svg) => { el.querySelector(`.make-${slot}`).innerHTML = svg; };
  const tray = b.put(shape(TRAY, 225, 68), { x: 50, y: 2, w: 34, cls: 'make-tray', z: 4 });
  const fly = (el, to, ms) => b.go(el, to, ms, 'cubic-bezier(.28, 1.24, .42, 1)');
  const wobble = async (el, turns, ms = 620) => {
    for (const turn of turns) await b.go(el, { turn }, ms, 'ease-in-out');
  };
  const choose = async (a, c, { y = 27, drawer = false } = {}) => {
    const cls = grows(b.crew.kid(by)) ? 'make-choice' : 'make-choice make-easy';
    const list = [a, c].map(([id, svg], i) => ({
      id, el: b.put(shape(drawer ? DRAWER + svg : card(svg)), { x: i ? 79 : 21, y, w: 27, cls, z: 5 }),
    }));
    const picked = await b.pick(list, { by });
    said[by++ % 2].unshift(picked);
    list.filter(({ el }) => el !== picked.el).forEach(({ el }) => el.remove());
    return picked;
  };
  const stick = async ({ el }, x = 50, y = 24) => {
    b.fx('whoosh');
    await fly(el, { x, y: y + 11, w: 21, turn: -20 }, 530);
    await fly(el, { y, w: 8, fade: true, turn: 20 }, 400);
    el.remove();
    b.fx('squish');
  };
  const smile = (big) => put(-35, -65, mouth(big));
  // 서랍에서 눈이 쟁반으로 쏟아집니다.
  const door = b.put(shape(DOOR, 225, 255), { x: 50, y: 9, w: 45, before: friend });
  friend.classList.add('make-peek');
  await b.go(friend, { x: 44, size: .66 }, 0);
  await fly(friend, { x: 50, size: 1, y: 10 }, 1010);
  await b.go(door, { fade: true }, 450); door.remove();
  await b.tell(['make-door', 'make-eyes-cue']);
  const eyeChoice = await choose(['make-big-eyes', eyes(false, 112, 49)], ['make-three-eyes', eyes(true, 112, 49)], { drawer: true });
  const three = eyeChoice.id === 'make-three-eyes';
  b.fx('bubble');
  const loose = b.put(shape(eyes(three, 112, 38), 225, 78), { x: eyeChoice.el.style.getPropertyValue('--x'), y: 31, w: 23, z: 6, cls: 'make-loose' });
  await b.hop(loose, { x: 50, y: 7 }, three ? 3 : 2, 540);
  await fly(eyeChoice.el, { w: 13, fade: true, y: 15 }, 480); eyeChoice.el.remove();
  await wobble(tray, [-9, 8, 0]);
  await b.star();
  // 얼굴에 붙이려다가 발끝이 먼저 두리번거립니다.
  await scene(1);
  friend.classList.remove('make-peek');
  await b.speak(eyeChoice.id, { by: by++, to: friend });
  b.fx('zip');
  await fly(loose, { y: 11, w: 20, turn: -10 }, 420);
  friend.classList.add('make-look-down');
  await wobble(loose, [17, -17, 12, 0], 540);
  b.fx('spring');
  await fly(loose, { y: 27, w: 29 }, 620);
  fill(friend, 'face', eyes(three));
  loose.remove(); tray.remove();
  friend.classList.remove('make-look-down');
  b.pop(friend);
  await b.tell('make-mouth-cue', { from: friend });
  const lip = await choose(['make-big-mouth', smile(true)], ['make-small-mouth', smile(false)]);
  await stick(lip);
  fill(friend, 'mouth', mouth(lip.id === 'make-big-mouth'));
  friend.classList.add('make-laugh');
  b.fx('burp');
  await b.wait(1950); friend.classList.remove('make-laugh');
  await b.star();
  // 귀나 뿔을 붙이고, 팔로 발과 악수하거나 발끼리 인사합니다.
  await scene(2);
  await b.tell('make-parts-cue', { from: friend });
  let limbLine;
  for (const head of shuffle([true, false])) {
    const choices = head ? [['make-ears', put(52, 28, EAR)], ['make-horns', put(33, 69, HORN)]] :
      [['make-arms', put(76, -60, ARM)], ['make-feet', put(23, -138, FOOT)]];
    const part = await choose(...choices);
    await stick(part, 50, head ? 38 : 16);
    const arms = part.id === 'make-arms';
    if (!head) limbLine = part.id;
    fill(friend, head ? 'head' : 'limbs', head ? pair(part.id === 'make-ears' ? EAR : HORN, 'make-ear') :
      pair(arms ? ARM : SHORT, 'make-arm') + pair(arms ? SMALL : FOOT, 'make-foot'));
    friend.classList.add(head ? 'make-wag' : arms ? 'make-handshake' : 'make-highfive');
    await wobble(friend, [-12, 10, -7, 0], 760);
  }
  const rug = b.put(shape(RUG, 225, 110), { x: 82, y: 20, w: 26 });
  await b.speak(limbLine, { by: by++, to: rug });
  b.fx('slide');
  await fly(rug, { x: 51, y: 2, w: 57, turn: 0 }, 930);
  await b.hop(friend, { x: 53 }, 3, 790);
  await wobble(friend, [17, -15, 15, -10, 0], 780);
  await b.go(rug, { fade: true }, 380); rug.remove();
  await b.star();
  // 한 방울로 색칠하고 모자를 쓰면 꾸벅 졸아요.
  await scene(3);
  await b.tell('q-color');
  const color = await choose(['itc-blue', paint('#4EB7F0')], ['itc-pink', paint('#F877AD')]);
  await stick(color);
  friend.classList.add(color.id === 'itc-blue' ? 'make-blue' : 'make-pink');
  friend.classList.add('make-painted');
  b.spark(friend, 16);
  await wobble(friend, [-10, 12, 0], 930); friend.classList.remove('make-painted');
  const palette = b.put('artist-palette', { x: 82, y: 25, w: 26 });
  await b.speak(color.id, { by: by++, to: palette });
  for (const [x, y, r] of [[116, 207, 8], [151, 223, 10], [185, 207, 7]]) {
    friend.querySelector('.make-spots').insertAdjacentHTML('beforeend', `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--make-light)"/>`);
    b.fx('drip'); await b.go(friend, { turn: (x - 151) / r }, 570);
  }
  await fly(palette, { x: 84, y: 11, w: 11, fade: true }, 590); palette.remove();
  await b.tell('make-dress-cue', { from: friend });
  const cap = await choose(['make-hat', put(-36, 61, hat(true))], ['make-cap', put(-36, 61, hat(false))]);
  const high = cap.id === 'make-hat';
  await stick(cap, 50, 42);
  fill(friend, 'hat', hat(high));
  await wobble(friend, [-14, 27, -17, 25, 0], 850);
  friend.classList.add('make-asleep');
  await b.star();
  // 거울이 먼저 눈을 뜨고, 친구가 두 아이의 목소리로 인사합니다.
  await scene(4);
  const mirror = b.put(shape(GLASS + '<g class="make-reflection"/>', 225, 250), { x: 76, y: 9, w: 39, cls: 'make-mirror make-asleep' });
  fill(mirror, 'reflection', eyes(three, 110, 140, .8));
  await fly(friend, { x: 30 }, 950);
  await b.tell('make-wake');
  if (b.duo) await b.crew.both();
  await b.speak(eyeChoice.id, { by: 'both', to: mirror });
  mirror.classList.remove('make-asleep');
  b.spark(mirror);
  b.fx('tada');
  await b.wait(three ? 1020 : 760);
  friend.classList.remove('make-asleep');
  await b.hop(friend, { x: 34, y: 10 }, 3, 720);
  await wobble(friend, [-13, 13, 0], 730);
  for (const picks of said) {
    const { voice, id } = picks.find(({ voice }) => voice) || picks[0];
    await b.voice(voice, 'me', friend, id);
    await b.wait(520);
  }
  b.fx('thud');
  friend.classList.add('make-foot-hat');
  await b.wait(850);
  b.fx('boing');
  await b.hop(friend, { x: 27 }, 3, 850);
  await b.hop(friend, { x: 46 }, 3, 850);
  await wobble(friend, [24, 6, 22, 5, 20, 0], 790);
  await b.star();
  b.party();
  await b.wait(1580);
  rest.disconnect();
  await b.end();
}
