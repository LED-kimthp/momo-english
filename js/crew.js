// 같이 노는 두 아이. 글을 몰라도 알 수 있게 동물 친구와 색으로 차례를 알려 줍니다.
import { h, art, bump } from './ui.js';
import { state } from './store.js';
import { say, fx, canCall, callName } from './audio.js';
import { word } from './content.js';

export const TINT = ['#8D65C5', '#FCD53F'];
export const kids = () => (state.duo && state.kids.every((k) => k.pal) ? state.kids : []);
export const grows = (kid) => kid?.level !== 'easy';
export const badge = (kid, i) => h('span', { class: 'pal', style: { '--tint': TINT[i] } }, art(word(kid.pal).art, '', kid.name || word(kid.pal).ko));

const ARROW = '<svg viewBox="0 0 60 40" aria-hidden="true"><path d="M5 20h44M35 6l15 14-15 14" stroke="#321B41" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';

// 놀이마다 먼저 하는 아이가 바뀝니다 (first)
export function createCrew(root, signal, first = 0) {
  const team = kids();
  const small = team.map(badge);
  const el = h('div', { class: 'crew', hidden: !team.length }, small);
  const card = h('div', { class: 'turn-card', hidden: true });
  root.append(card);
  const who = (n) => (n + first) % 2;
  const show = async (list, ids, name) => {
    small.forEach((b, i) => b.classList.toggle('on', list.includes(i)));
    root.style.setProperty('--tint', list.length > 1 ? '#FF822D' : TINT[list[0]]);
    card.replaceChildren(...list.map((i) => h('div', { class: 'turn-pal' }, badge(team[i], i), team[i].name && h('b', {}, team[i].name))));
    card.hidden = false;
    bump(card, 'card-in');
    fx('whoosh');
    try {
      if (name && canCall() && await callName(name, signal)) ids = ids.slice(1); // 이름을 알면 동물 대신 이름을 부릅니다
      await say(ids, signal);
    } finally { card.hidden = true; }
  };
  return {
    el,
    duo: team.length === 2,
    kid: (n) => (team.length ? team[who(n)] : undefined),
    // 이름만 불러 다른 아이에게 말을 넘깁니다 (차례 화면보다 짧게)
    call: async (n) => { if (team.length) await show([who(n)], [`w-${team[who(n)].pal}`], team[who(n)].name); },
    // 잘 말한 친구에게 다른 아이도 함께 기뻐합니다
    cheer: () => small.forEach((b) => bump(b, 'hop')),
    // 무대에서 말할 아이의 얼굴 (null이면 둘 다)
    faces: (n) => (!team.length ? [] : n == null ? team.map(badge) : [badge(team[who(n)], who(n))]),
    // 누가 누구에게 묻는지: 토끼 → 사자
    duet: (n) => h('div', { class: 'duet' }, badge(team[who(n)], who(n)), h('span', { class: 'to', html: ARROW }), badge(team[who(n + 1)], who(n + 1))),
    turn: async (n) => { if (team.length) await show([who(n)], [`w-${team[who(n)].pal}`, 'your-turn'], team[who(n)].name); },
    both: async () => { if (team.length) await show([0, 1], ['together']); },
  };
}
