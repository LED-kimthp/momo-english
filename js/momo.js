// 모모: 귀가 커다란 주황 괴물. 귀를 쫑긋 세우면 "지금 네 말을 듣고 있어"라는 뜻입니다.
import { h, bump, wait, calm } from './ui.js';
import { onLevel } from './audio.js';

const EAR = `
  <path d="M118 112C84 104 34 66 38 30 41 2 112 34 136 98Z" fill="#FF822D"/>
  <path d="M110 97C88 87 54 58 57 39 60 25 102 54 119 92Z" fill="#FFB48A"/>`;

export const MOMO_SVG = `
<svg viewBox="0 0 300 320" class="momo-svg" aria-hidden="true">
  <ellipse class="m-shadow" cx="150" cy="306" rx="92" ry="10" fill="#321B41" opacity=".18"/>
  <g class="m-all">
    <g class="m-ear-l">${EAR}</g>
    <g transform="translate(300 0) scale(-1 1)"><g class="m-ear-r">${EAR}</g></g>
    <ellipse cx="110" cy="296" rx="32" ry="15" fill="#D65A10"/>
    <ellipse cx="190" cy="296" rx="32" ry="15" fill="#D65A10"/>
    <g class="m-body">
      <path d="M126 88c0-20 12-26 14-42 8 8 10 14 11 22 5-9 12-13 20-15-3 14 2 22 6 36z" fill="#FF822D"/>
      <path d="M150 78c74 0 114 60 114 126 0 66-48 94-114 94S36 270 36 204C36 138 76 78 150 78z" fill="#FF822D"/>
      <path d="M36.500 196C35 268 82 298 150 298s115-30 113.500-102C258 250 212 276 150 276S42 250 36.500 196z" fill="#E8661A" opacity=".55"/>
      <ellipse cx="150" cy="262" rx="62" ry="32" fill="#FFD9A8"/>
      <path d="M58 150l14 7M52 170l15 4M242 150l-14 7M248 170l-15 4" stroke="#D65A10" stroke-width="6" stroke-linecap="round"/>
    </g>
    <path class="m-arm-l" d="M58 214C38 222 28 238 30 256" stroke="#E8661A" stroke-width="25" stroke-linecap="round" fill="none"/>
    <path class="m-arm-r" d="M242 214C262 222 272 238 270 256" stroke="#E8661A" stroke-width="25" stroke-linecap="round" fill="none"/>
    <ellipse cx="78" cy="196" rx="17" ry="11" fill="#FF5D73" opacity=".65"/>
    <ellipse cx="222" cy="196" rx="17" ry="11" fill="#FF5D73" opacity=".65"/>
    <g class="m-eye"><circle cx="112" cy="154" r="29" fill="#fff"/><g class="m-pupil"><circle cx="114" cy="157" r="16" fill="#321B41"/><circle cx="120" cy="150" r="5.500" fill="#fff"/></g></g>
    <g class="m-eye"><circle cx="188" cy="154" r="29" fill="#fff"/><g class="m-pupil"><circle cx="186" cy="157" r="16" fill="#321B41"/><circle cx="192" cy="150" r="5.500" fill="#fff"/></g></g>
    <g class="m-happy" stroke="#321B41" stroke-width="9" stroke-linecap="round" fill="none"><path d="M90 160c8-18 36-18 44 0"/><path d="M166 160c8-18 36-18 44 0"/></g>
    <path class="m-smile" d="M118 204q32 24 64 0" stroke="#321B41" stroke-width="8" stroke-linecap="round" fill="none"/>
    <g class="m-mouth">
      <path d="M112 202q38 10 76 0c4 0 6 3 6 7 0 32-20 54-44 54s-44-22-44-54c0-4 2-7 6-7z" fill="#321B41"/>
      <path d="M124 246c8-12 44-12 52 0-7 11-16 17-26 17s-19-6-26-17z" fill="#FF5D73"/>
      <path d="M164 206l13-2.500v13c0 3-2 5-5 5h-3c-3 0-5-2-5-5z" fill="#fff"/>
    </g>
  </g>
</svg>`;

export function createMomo(signal, cls = '') {
  const el = h('div', { class: `momo ${cls}`, html: MOMO_SVG });
  let hold = 0; // 입을 벌리고 있는 정도 (먹을 때)
  const mouth = (v) => {
    const m = Math.max(v, hold);
    el.style.setProperty('--mouth', m.toFixed(2));
    el.classList.toggle('open', m > 0.06);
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

  const TIME = { jump: 1100, dance: 2600, fly: 2600, wave: 1300, hide: 2400, hug: 1700, munch: 1200, no: 1200, stretch: 2200,
    jump1: 780, dance1: 900, fly1: 1300 };
  return {
    el, look,
    listening(on) { el.classList.toggle('listening', on); },
    thinking(on) { el.classList.toggle('thinking', on); },
    happy(on) { el.classList.toggle('happy', on); },
    gape(v) { hold = v; mouth(0); },
    // 몸으로 대답하기
    async act(name) {
      el.classList.remove('listening');
      const svg = el.firstElementChild;
      if (['jump', 'dance', 'hug', 'stretch', 'jump1', 'dance1'].includes(name)) el.classList.add('happy');
      if (!calm()) bump(svg, `act-${name}`);
      try { await wait(TIME[name] || 900, signal); } finally { el.classList.remove('happy'); }
    },
  };
}
