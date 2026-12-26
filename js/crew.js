// 같이 노는 두 아이. 글을 몰라도 알 수 있게 동물 친구와 색으로 차례를 알려 줍니다.
import { h, art, bump } from './ui.js';
import { state } from './store.js';
import { say, fx } from './audio.js';
import { word } from './content.js';

export const TINT = ['#8D65C5', '#FCD53F'];
export const kids = () => (state.duo && state.kids.every((k) => k.pal) ? state.kids : []);
export const grows = (kid) => kid?.level !== 'easy';
export const badge = (kid, i) => h('span', { class: 'pal', style: { '--tint': TINT[i] } }, art(word(kid.pal).art, '', kid.name || word(kid.pal).ko));

// 놀이마다 먼저 하는 아이가 바뀝니다 (first)
export function createCrew(root, signal, first = 0) {
  const team = kids();
  const small = team.map(badge);
  const el = h('div', { class: 'crew', hidden: !team.length }, small);
  const card = h('div', { class: 'turn-card', hidden: true });
  root.append(card);
  const who = (n) => (n + first) % 2;
  const show = async (list, ids) => {
    small.forEach((b, i) => b.classList.toggle('on', list.includes(i)));
    root.style.setProperty('--tint', list.length > 1 ? '#FF822D' : TINT[list[0]]);
    card.replaceChildren(...list.map((i) => h('div', { class: 'turn-pal' }, badge(team[i], i), team[i].name && h('b', {}, team[i].name))));
    card.hidden = false;
    bump(card, 'card-in');
    fx('whoosh');
    try { await say(ids, signal); } finally { card.hidden = true; }
  };
  return {
    el,
    duo: team.length === 2,
    kid: (n) => (team.length ? team[who(n)] : undefined),
    turn: async (n) => { if (team.length) await show([who(n)], [`w-${team[who(n)].pal}`, 'your-turn']); },
    both: async () => { if (team.length) await show([0, 1], ['together']); },
  };
}
