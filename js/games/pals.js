// 처음 만나는 날: 이름을 묻고 확인한 다음, 두 아이가 차례로 좋아하는 동물을 골라 자기 친구로 삼습니다.
// 마지막에는 아이들이 모모의 이름을 물어봅니다.
import { h, topBar, some } from '../ui.js';
import { word, PALS } from '../content.js';
import { state, save } from '../store.js';
import { createMomo } from '../momo.js';
import { TINT, badge } from '../crew.js';
import { askMomoName, meet, strangers } from '../name.js';
import { micButton } from '../turn.js';
import { momoAsks, pics } from './talk.js';

export async function play(root, { signal, home, next }) {
  const crew = h('div', { class: 'crew' });
  const bar = topBar(2, home, crew);
  const momo = createMomo(signal);
  const mic = micButton();
  const bubble = h('div', { class: 'bubble' });
  const ko = h('p', { class: 'ko' });
  const tray = h('div', { class: 'tray four' });
  root.append(bar.el, h('div', { class: 'scene talk' },
    h('div', { class: 'chat' }, momo.el, h('div', { class: 'says' }, bubble, ko)),
    tray, h('div', { class: 'dock-mic' }, mic.el)));
  const ui = { bar, momo, mic, bubble, ko, tray, signal, star: true };
  const first = state.kids.some((k) => !k.pal);
  for (const [i, kid] of state.kids.entries()) {
    root.style.setProperty('--tint', TINT[i]);
    const other = state.kids[1 - i];
    if (strangers().includes(kid)) await meet(ui, kid, other.sure ? other.name : '');
    if (kid.pal) { crew.append(badge(kid, i)); continue; }
    const free = PALS.filter((id) => id !== state.kids[1 - i].pal || i === 0);
    kid.pal = await momoAsks(ui, {
      ask: ['q-animal'], ko: `${kid.name || (i ? '두 번째 친구' : '첫 번째 친구')}, 어떤 동물이 좋아요?`,
      show: h('p', { class: 'line', lang: 'en' }, 'What animal do you like?'),
      choices: pics(some(free, 4).map(word)), give: true, check: (id) => `w-${id}`, reply: (id) => [`its-${id}`, 'yes-5'],
    });
    crew.append(badge(kid, i));
    save();
  }
  root.style.setProperty('--tint', '#FF822D');
  if (first) await askMomoName(ui); // 이름만 다시 확인하는 날에는 바로 놀러 갑니다
  next();
}
