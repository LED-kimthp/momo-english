// 같이 노는 두 아이. 글을 몰라도 알 수 있게 동물 친구와 색으로 차례를 알려 줍니다.
import { h, art, bump } from './ui.js';
import { state } from './store.js';
import { say, fx, callKid } from './audio.js';
import { word } from './content.js';

export const TINT = ['#8D65C5', '#FCD53F'];
export const kids = () => (state.duo && state.kids.every((k) => k.pal) ? state.kids : []);
export const grows = (kid) => kid?.level !== 'easy';
export const badge = (kid, i) => h('span', { class: 'pal', style: { '--tint': TINT[i] } }, art(word(kid.pal).art, '', kid.name || word(kid.pal).ko));

const ARROW = '<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M4 17h28V4l28 20-28 20V31H4z" fill="#FF822D" stroke="#fff" stroke-width="4" stroke-linejoin="round"/></svg>';
// 차례가 된 아이를 알리는 종이 꽃 리본. 색은 그 아이의 색입니다
const petals = (r, R, turn) => Array.from({ length: 16 }, (_, i) => `<circle cx="${(Math.cos((i + turn) * Math.PI / 8) * R).toFixed(1)}" cy="${(Math.sin((i + turn) * Math.PI / 8) * R).toFixed(1)}" r="${r}"/>`).join('') + `<circle r="${R}"/>`;
const ROSETTE = `<svg viewBox="-100 -100 200 236" aria-hidden="true"><g fill="var(--tint)"><path d="M-46 50L-60 126L-36 112L-16 130L-4 60zM46 50L60 126L36 112L16 130L4 60z"/><path d="M-46 50L-60 126L-36 112L-16 130L-4 60zM46 50L60 126L36 112L16 130L4 60z" fill="#321B41" opacity=".2"/></g><g fill="#321B41" opacity=".16" transform="translate(2 5)">${petals(17, 80, 0)}</g><g fill="var(--tint)">${petals(17, 80, 0)}</g><g fill="#321B41" opacity=".12" transform="translate(1 3)">${petals(14, 64, .5)}</g><g fill="var(--tint)">${petals(14, 64, .5)}</g><g fill="#fff" opacity=".38">${petals(14, 64, .5)}</g></svg>`;

// 놀이마다 먼저 하는 아이가 바뀝니다 (first)
export function createCrew(root, signal, first = 0) {
  const team = kids();
  const small = team.map(badge);
  const el = h('div', { class: 'crew', hidden: !team.length }, small);
  const card = h('div', { class: 'turn-card', hidden: true });
  root.append(card);
  const who = (n) => (n + first) % 2;
  let now = [];
  const called = new Set(); // 이름은 놀이마다 처음 한 번만 부르고, 그다음에는 모모 목소리로 동물 친구를 부릅니다
  const mark = (list) => { // 지금 말할 아이: 위쪽 얼굴, 화면 테두리 색, 마이크를 든 친구
    now = list;
    small.forEach((b, i) => b.classList.toggle('on', list.includes(i)));
    if (list.length) root.style.setProperty('--tint', list.length > 1 ? '#FF822D' : TINT[list[0]]);
    for (const el of root.querySelectorAll('.mic-who')) el.replaceChildren(...list.map((i) => art(word(team[i].pal).art)));
  };
  const show = async (list, ids, kid) => {
    mark(list);
    card.replaceChildren(...list.map((i) => h('div', { class: 'turn-pal', style: { '--tint': TINT[i] } }, h('i', { class: 'rosette', html: ROSETTE }), badge(team[i], i), team[i].name && h('b', {}, team[i].name))));
    card.hidden = false;
    bump(card, 'card-in');
    fx('whoosh');
    try {
      if (kid && !called.has(kid)) { called.add(kid); if (await callKid(kid, signal)) ids = ids.slice(1); }
      await say(ids, signal);
    } finally { card.hidden = true; }
  };
  return {
    el,
    duo: team.length === 2,
    kid: (n) => (team.length ? team[who(n)] : undefined),
    // 이름만 불러 다른 아이에게 말을 넘깁니다 (차례 화면보다 짧게)
    call: async (n) => { if (team.length) await show([who(n)], [`w-${team[who(n)].pal}`], team[who(n)]); },
    // 잘 말한 친구에게 다른 아이도 함께 기뻐합니다
    cheer: () => small.forEach((b) => bump(b, 'hop')),
    // 소리 없이 차례만 넘깁니다 (null이면 둘 다). 돌려받은 함수를 부르면 앞의 차례로 돌아갑니다
    pass: (n) => { const before = now; if (team.length) mark(n == null ? [0, 1] : [who(n)]); return () => mark(before); },
    // 누가 누구에게 묻는지: 토끼 → 사자
    duet: (n) => h('div', { class: 'duet' }, badge(team[who(n)], who(n)), h('span', { class: 'to', html: ARROW }), badge(team[who(n + 1)], who(n + 1))),
    turn: async (n) => { if (team.length) await show([who(n)], [`w-${team[who(n)].pal}`, 'your-turn'], team[who(n)]); },
    both: async () => { if (team.length) await show([0, 1], ['together']); },
  };
}
