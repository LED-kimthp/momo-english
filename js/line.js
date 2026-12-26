// 문장 한 줄: 모모가 말할 때 낱말이 차례로 튀어 오르고, 아이가 말한 낱말에는 불이 켜집니다.
import { h } from './ui.js';
import { covered } from './match.js';

export function createLine(cls) {
  const el = h('p', { class: cls, lang: 'en' });
  let s = null, words = [];
  return {
    el,
    set(sentence) {
      s = sentence;
      words = s ? s.en.split(' ').map((w) => h('span', { class: 'w' }, w)) : [];
      el.replaceChildren(...words.flatMap((w, i) => (i ? [' ', w] : [w])));
      const n = s?.en.length || 0;
      el.className = `${cls} ${n > 17 ? 'longest' : n > 11 ? 'longer' : n > 7 ? 'long' : ''}`;
    },
    light(text) { if (s) covered(text, s).forEach((on, i) => on && words[i].classList.add('said')); },
    full() { for (const w of words) w.classList.add('said'); },
    clear() { for (const w of words) w.classList.remove('said'); },
    sing(id, seconds) { // 이 문장의 소리가 나올 때만
      if (id !== s?.id) return;
      const all = words.reduce((n, w) => n + w.textContent.length + 1, 0);
      let at = 0;
      for (const w of words) {
        w.classList.remove('sung');
        void w.offsetWidth;
        w.style.setProperty('--at', `${(at / all) * Math.max(0.3, seconds - 0.2)}s`);
        w.classList.add('sung');
        at += w.textContent.length + 1;
      }
    },
  };
}
