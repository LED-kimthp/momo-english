// 모모: 귀가 길고 말랑한 주황 괴물. 빛이 드는 종이 극장의 종이 인형입니다.
// 귀를 쫑긋 세우고 손을 귀에 대면 "지금 네 말을 듣고 있어"라는 뜻입니다.
import { h, wait, calm } from './ui.js';
import { onLevel } from './audio.js';

const INK = '#321B41', ORANGE = '#FF8630', EDGE = '#C9510C', LIT = '#FFB673';

// 종이 조각. 왼쪽 조각만 그리고 오른쪽은 뒤집어 씁니다. 그래서 양쪽이 같은 각도로 움직입니다
const flip = (s) => `<g transform="translate(300 0) scale(-1 1)">${s}</g>`;
const both = (draw) => draw('l') + flip(draw('r'));
// 종이 두께와 그림자: 조각이 어느 쪽으로 돌아가도 빛은 왼쪽 위, 그림자는 오른쪽 아래
const under = (x, y, fill, o, s) => `<g transform="translate(${x} ${y})" fill="${fill}" opacity="${o}">${s}</g>`;
const paper = (fill, s, far = 1, dark = .13) => under(5 * far, 9 * far, INK, dark, s) + under(1.6, 2.8, EDGE, 1, s) + under(-1.4, -1.8, LIT, 1, s) + `<g fill="${fill}">${s}</g>`;

// 귀: 가운데가 접히는 두 조각 (0,0이 머리에 붙은 곳, 위로 뻗습니다)
const ear = (s, base, tip) => `<g transform="translate(116 112)"><g class="m-ear-${s}">${base}<g class="m-tip-${s}">${tip}</g></g></g>`;
const EAR = '<path d="M-14 10C-24-12-28-36-25-58A25 25 0 0 1 25-58C28-36 22-12 14 10Z"/>', TIP = '<path d="M-25-58A25 25 0 0 0 25-58C26-88 17-110 4-120C-2-124.500-9-123-13-117C-21-104-25-82-25-58Z"/>';
const EARIN = '<path d="M-7 4C-13-16-16-38-14-58A14 14 0 0 1 14-58C15-38 12-16 7 4Z"/>', TIPIN = '<path d="M-14-58A14 14 0 0 0 14-58C14-80 8-97 0-105C-3-108-7-107-8-103C-12-92-14-76-14-58Z"/>';

// 팔과 손: 어깨가 0,0이고 아래로 뻗습니다
const arm = (s, limb, hand) => `<g transform="translate(46 204)"><g class="m-arm-${s}">${limb}<g class="m-hand-${s}">${hand}</g></g></g>`;
const ARM = '<path d="M-8 0C-13 13-14 33-11.500 50H11.500C14 33 13 13 8 0A8 8 0 0 0-8 0Z"/>';
const HAND = '<path class="m-open" d="M-10 42C-20 46-23 58-19.500 66A7.600 7.600 0 0 0-7 72.500A7.100 7.100 0 0 0 7 72.500A7.600 7.600 0 0 0 19.500 66C20.500 63 21 61 20.500 59A7.200 7.200 0 0 0 25.500 46C21 39 14 39 10 42Z"/>';
const KNUCKLE = `<path class="m-open" d="M-6.600 72V64.500M6.600 72V64.500" stroke="${EDGE}" stroke-width="3" stroke-linecap="round"/><path class="m-point" d="M-12 70Q-8 63-12 57M-2 72.500Q2 65-2 59" stroke="${EDGE}" stroke-width="3" stroke-linecap="round" fill="none"/>`;
const POINT = '<path class="m-point" d="M-10 42C-21 46-25 60-18 68C-11 76 8 76 15 70C22 64 22 48 10 42ZM4.500 58V97A7.600 7.600 0 0 0 19.700 97V58Z"/>'; // 주먹에 집게손가락 하나
const PALM = '<g class="m-palm" fill="#FFC9A3"><ellipse cx="0" cy="56" rx="10.500" ry="8.500"/><circle cx="-12.500" cy="67.500" r="3.700"/><circle cx="0" cy="72.500" r="3.700"/><circle cx="12.500" cy="67.500" r="3.700"/></g>';
const foot = (s) => `<g transform="translate(103 291)"><g class="m-foot-${s}">${paper('#F0701F', '<path d="M-31 6C-33-9-18-18 0-18S33-9 31 6A10.800 9.800 0 0 1 10.800 12.500A11.300 9 0 0 1-10.800 12.500A10.800 9.800 0 0 1-31 6Z"/>', .4)}<path d="M-10.800 13V6M10.800 13V6" stroke="${EDGE}" stroke-width="3.600" stroke-linecap="round"/></g></g>`;

const BODY = '<path d="M150 77C108 77 77 99 60 132C57 139 53 145 49 150C44 157 37 160 27 161C31 166 36 169 41 171C36 178 30 182 21 184C26 189 32 191 38 191C36 197 36 201 36 206C36 268 84 298 150 298S264 268 264 206C264 201 264 197 262 191C268 191 274 189 279 184C270 182 264 178 259 171C264 169 269 166 273 161C263 160 256 157 251 150C247 145 243 139 240 132C223 99 192 77 150 77Z"/>';
const COAT = '<path d="M150 77C108 77 77 99 60 132C57 139 53 145 49 150C44 157 37 160 27 161C31 166 36 169 41 171C36 178 30 182 21 184C26 189 32 191 38 191C36 198 36 206 37 214C39 226 43 235 50 243C54 238 57 233 59 227C64 239 71 248 81 255C84 248 86 242 87 235C95 246 105 254 117 259C119 252 120 247 120 241C129 251 139 257 150 261C161 257 171 251 180 241C180 247 181 252 183 259C195 254 205 246 213 235C214 242 216 248 219 255C229 248 236 239 241 227C243 233 246 238 250 243C257 235 261 226 263 214C264 206 264 198 262 191C268 191 274 189 279 184C270 182 264 178 259 171C264 169 269 166 273 161C263 160 256 157 251 150C247 145 243 139 240 132C223 99 192 77 150 77Z"/>';
const BELLY = '<path d="M150 229C190 229 214 246 214 265C214 284 187 293 150 293S86 284 86 265C86 246 110 229 150 229Z"/>';
const eye = (x, side) => `<g class="m-eye"><circle cx="${x + 2}" cy="159" r="30" fill="${EDGE}" opacity=".55"/><circle cx="${x}" cy="155" r="30" fill="#fff"/><path d="M${x + 27} 142A30 30 0 0 1 ${x - 14} 181.500A33 33 0 0 0 ${x + 27} 142Z" fill="#E9DDF0"/>
      <g class="m-pupil"><circle cx="${x + side * 3}" cy="157" r="18.500" fill="${INK}"/><path d="M${x + side * 3 - 12} 165A14 14 0 0 0 ${x + side * 3 + 13} 162A17 17 0 0 1 ${x + side * 3 - 12} 165Z" fill="#8A5AA0"/><circle class="m-glint" cx="${x + side * 3 - 6}" cy="150" r="6.600" fill="#fff"/><circle cx="${x + side * 3 + 7}" cy="164" r="2.800" fill="#fff"/><g transform="translate(${x + side * 3} 157)"><path class="m-star" d="M0-16.500L4.900-5.700L16.500-4.600L7.700 3.100L10.200 14.300L0 8.500L-10.200 14.300L-7.700 3.100L-16.500-4.600L-4.900-5.700Z" fill="#FFE36B"/></g></g>
      <path class="m-lid" d="M${x - 32} 157A32 32 0 0 1 ${x + 32} 157Z" fill="#F67A24" stroke="${EDGE}" stroke-width="3"/></g>`;
const TOOTH = '<path d="M163 205L177 202.500V215C177 218 175 220 172 220H168C165 220 163 218 163 215Z" fill="#fff"/>';
const TONGUE = '#FF6B7E';
const HEART = '<path d="M0 22C-30 4-30-22-13-24C-5-25 0-18 0-14C0-18 5-25 13-24C30-22 30 4 0 22Z"/>';

const draw = (id) => `
<svg viewBox="0 0 300 320" class="momo-svg" aria-hidden="true">
  <defs>
    <radialGradient id="${id}-fur" cx=".34" cy=".2" r=".9"><stop offset="0" stop-color="#FFA354"/><stop offset=".5" stop-color="${ORANGE}"/><stop offset="1" stop-color="#F47820"/></radialGradient>
    <radialGradient id="${id}-belly" cx=".36" cy=".2" r=".9"><stop offset="0" stop-color="#FFF4E0"/><stop offset="1" stop-color="#FFDDB0"/></radialGradient>
  </defs>
  <ellipse class="m-shadow" cx="154" cy="307" rx="96" ry="10" fill="${INK}" opacity=".2"/>
  <g class="m-act">
    <g class="m-all">
      <g class="m-cup">${paper('#F2701D', flip(arm('c', ARM, HAND)), .8, .2)}${flip(arm('c', '', KNUCKLE))}</g>
      ${paper(ORANGE, both((s) => ear(s, EAR, TIP)))}
      <g fill="#FFC09A">${both((s) => ear(s, EARIN, TIPIN))}</g>
      <g class="m-tuft">${paper('#F5751F', '<path d="M136 98C121 86 113 70 116 54C131 61 144 77 150 98Z"/><path d="M152 98C155 78 167 64 185 60C185 76 176 90 162 100Z"/>', .5)}${paper('#FF9A4A', '<path d="M136 98C129 74 135 48 152 33C160 52 165 76 159 98Z"/>', .5)}</g>
      <g class="m-body">
        ${under(7, 12, INK, .1, BODY)}${under(1.8, 3.2, EDGE, 1, BODY)}${under(-1.4, -2, LIT, 1, BODY)}<g fill="#EE6D1D">${BODY}</g>
        ${under(2, 5, '#A33F08', .34, COAT)}<g fill="url(#${id}-fur)" stroke="${LIT}" stroke-width="1.400" stroke-opacity=".7">${COAT}</g>
        ${under(2, 4, '#B8480A', .4, BELLY)}<g fill="url(#${id}-belly)">${BELLY}</g>
        <path d="M150 236C184 236 206 250 206 265C206 279 182 286 150 286S94 279 94 265C94 250 116 236 150 236Z" fill="none" stroke="#EDBE84" stroke-width="2.600" stroke-linecap="round" stroke-dasharray="7 7"/>
      </g>
      <g class="m-face">
        ${both((s) => `<g class="m-cheek-${s}"><ellipse cx="74" cy="197" rx="18" ry="12.500" fill="#FF5D73" opacity=".72"/><ellipse cx="69" cy="193" rx="6" ry="3" fill="#fff" opacity=".4"/></g>`)}
        <g class="m-eyes">${eye(112, 1)}${eye(188, -1)}<g class="m-lash" stroke="${INK}" stroke-width="8" stroke-linecap="round" fill="none"><path d="M87 162Q112 173 137 162"/><path d="M163 162Q188 173 213 162"/></g></g>
        <g class="m-happy" stroke="${INK}" stroke-width="10" stroke-linecap="round" fill="none"><path d="M88 163C95 139 129 139 136 163"/><path d="M164 163C171 139 205 139 212 163"/></g>
        <g class="m-squeeze" stroke="${INK}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M90 140L130 156L92 173"/><path d="M210 140L170 156L208 173"/></g>
        <g class="m-closed" stroke="${INK}" stroke-width="9" stroke-linecap="round" fill="none"><path d="M88 154C96 172 128 172 136 154"/><path d="M164 154C172 172 204 172 212 154"/></g>
        ${both((s) => `<g transform="translate(110 113)"><path class="m-brow-${s}" d="M-14 4Q-1-7 14 1" stroke="#A8420F" stroke-width="8.500" stroke-linecap="round" fill="none"/></g>`)}
        <g class="m-smile">${TOOTH}<path d="M114 202Q150 232 186 202" stroke="${INK}" stroke-width="8.500" stroke-linecap="round" fill="none"/></g>
        <g class="m-grin"><path d="M100 199Q150 214 200 199C205 198 208 201 207 206C203 240 182 260 150 260S97 240 93 206C92 201 95 198 100 199Z" fill="${INK}"/><path d="M116 243C126 229 174 229 184 243C175 253 164 257 150 257S125 253 116 243Z" fill="${TONGUE}"/>${TOOTH}</g>
        <g class="m-o"><ellipse cx="150" cy="221" rx="15" ry="17" fill="${INK}"/><ellipse cx="150" cy="231" rx="9" ry="5.500" fill="${TONGUE}"/></g>
        <path class="m-wavy" d="M120 218Q130 206 140 215T160 215T180 213" stroke="${INK}" stroke-width="8.500" stroke-linecap="round" fill="none"/>
        <g class="m-mouth"><path d="M110 202Q150 212 190 202C194 202 196 205 196 209C196 241 176 263 150 263S104 241 104 209C104 205 106 202 110 202Z" fill="${INK}"/><path d="M123 247C131 234 169 234 177 247C170 256 161 260 150 260S130 256 123 247Z" fill="${TONGUE}"/></g>
        <g class="m-tooth">${TOOTH}</g>
      </g>
      <g transform="translate(264 98)"><g class="m-spark" fill="#FFE36B" stroke="#F59A1B" stroke-width="3" stroke-linejoin="round"><path d="M0-66L11-26L46-46L27-11L66 0L27 11L46 46L11 27L0 66L-11 27L-46 46L-27 11L-66 0L-27-11L-46-46L-11-26Z"/></g></g>
      ${paper('#F2701D', both((s) => arm(s, ARM, HAND + POINT)), .8, .24)}${both((s) => arm(s, '', KNUCKLE + PALM))}
      <g transform="translate(150 248)"><g class="m-heart">${paper('#FF5D73', HEART, .5)}</g></g>
    </g>
    ${both(foot)}
    <g class="m-waves" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"><path d="M314 21Q308 30 314 39"/><path d="M327 14Q318 30 327 46"/><path d="M340 7Q328 30 340 53"/></g>
    <g class="m-dots" fill="#fff"><circle cx="212" cy="62" r="7"/><circle cx="232" cy="38" r="10"/><circle cx="262" cy="8" r="14"/></g>
  </g>
</svg>`;

let made = 0; // 모모가 여럿이어도 색 이름이 겹치지 않게
export const MOMO_SVG = draw('momo');

// 몸짓마다 걸리는 시간. style.css의 .act-* 와 같아야 합니다
const TIME = { jump: 1100, dance: 2600, fly: 2600, wave: 1300, hide: 2400, hug: 1700, munch: 1200, no: 1200, stretch: 2200,
  jump1: 780, dance1: 900, fly1: 1300,
  laugh: 1900, proud: 2100, shh: 1900, highfive: 2000, peek: 2300, cheer: 1900, surprise: 1400, sleepy: 2800 };
// 몸짓마다 짓는 표정 [언제부터, 표정]. 움직임을 줄인 화면에서도 표정은 바뀝니다
//   눈: glad ^^ / squeeze >< / shut 감음 / half 졸림 / wide 동그랗게 / star 반짝, 입: grin / o / wavy, 눈썹: up / worry / firm
const FACE = {
  jump: [[0, 'glad grin up']], jump1: [[0, 'glad grin up']],
  dance: [[0, 'glad grin up'], [1300, 'wide grin up'], [1950, 'glad grin up']], dance1: [[0, 'glad grin up']],
  fly: [[0, 'wide up'], [330, 'glad grin up'], [1350, 'wide o worry'], [1820, 'squeeze wavy worry'], [2280, 'grin up']], fly1: [[0, 'glad grin up']],
  wave: [[0, 'grin up']],
  hide: [[0, 'up'], [1050, 'wide grin up']],
  hug: [[0, 'grin up'], [480, 'shut worry']],
  munch: [[0, 'glad'], [980, 'glad grin']],
  no: [[0, 'squeeze wavy firm']],
  stretch: [[0, 'half o worry'], [560, 'shut o up'], [1650, 'glad grin up']],
  laugh: [[0, 'wide o up'], [230, 'squeeze grin up']],
  proud: [[0, 'wide up'], [260, 'star worry'], [1120, 'star up'], [1720, 'glad grin up']],
  shh: [[0, 'wide up'], [250, 'wide o up']],
  highfive: [[0, 'wide grin up'], [1080, 'glad grin up']],
  peek: [[0, 'shut'], [1170, 'wide grin up'], [1800, 'glad grin up']],
  cheer: [[0, 'glad grin up']],
  surprise: [[0, 'squeeze'], [150, 'wide o up']],
  sleepy: [[0, 'half worry'], [500, 'shut o worry'], [1500, 'half worry'], [1900, 'shut worry'], [2500, 'half']],
};

export function createMomo(signal, cls = '') {
  const el = h('div', { class: `momo ${cls}`, html: draw(`momo${++made}`) }), svg = el.firstElementChild;
  let hold = 0, shown = 0, turn = 0, quiet; // hold: 입을 벌리고 있는 정도 (먹을 때)
  const mouth = (v) => {
    shown = v > shown || !v ? v : shown * .6 + v * .4; // 벌릴 때는 바로, 다물 때는 부드럽게
    const m = Math.max(shown, hold);
    el.style.setProperty('--mouth', m.toFixed(2));
    el.classList.toggle('open', m > 0.06);
    if (v > 0.06) { // 낱말 사이에 잠깐 쉬어도 말하는 몸짓은 이어집니다
      el.classList.add('talking');
      clearTimeout(quiet);
      quiet = setTimeout(() => el.classList.remove('talking'), 420);
    }
  };
  mouth(0);
  onLevel(mouth, signal);
  const look = (x, y) => {
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height * 0.48);
    const d = Math.hypot(dx, dy) || 1, k = Math.min(9, d / 22);
    el.style.setProperty('--lx', `${(dx / d) * k}px`);
    el.style.setProperty('--ly', `${(dy / d) * k}px`);
  };
  addEventListener('pointermove', (e) => look(e.clientX, e.clientY), { signal, passive: true });
  addEventListener('pointerdown', (e) => look(e.clientX, e.clientY), { signal, passive: true });

  // 하던 몸짓을 거두고 편한 자세로
  const rest = () => {
    svg.classList.remove(...Object.keys(TIME).map((n) => `act-${n}`));
    el.classList.remove('happy');
    delete el.dataset.face;
  };
  return {
    el, look,
    // 아이 말을 들을 때는 하던 몸짓보다 듣는 자세가 먼저입니다
    listening(on) { if (on && 'face' in el.dataset) { turn++; rest(); } el.classList.toggle('listening', on); },
    thinking(on) { el.classList.toggle('thinking', on); },
    happy(on) { el.classList.toggle('happy', on); },
    gape(v) { hold = v; el.classList.toggle('gape', v > 0.3); mouth(0); },
    // 몸으로 대답하기
    async act(name) {
      const mine = ++turn, total = TIME[name] || 900;
      let at = 0;
      el.classList.remove('listening');
      rest();
      if (!calm()) { void svg.getBoundingClientRect(); svg.classList.add(`act-${name}`); }
      try {
        for (const [t, face] of [...(FACE[name] || []), [total]]) {
          if (t > at) await wait(t - at, signal);
          at = t;
          if (face && mine === turn) el.dataset.face = face;
        }
      } finally { if (mine === turn) rest(); }
    },
  };
}
