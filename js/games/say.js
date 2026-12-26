// 따라 말해요: 듣고 → 따라 말하기. 다섯 낱말이면 끝. 틀렸다는 말은 하지 않습니다.
import { h, art, topBar, bump, one, wait } from '../ui.js';
import { THEMES, byTheme } from '../content.js';
import { state, save, practice, tried } from '../store.js';
import { say, playBlob, preload, fx } from '../audio.js';
import { createMomo } from '../momo.js';
import { micButton, takeTurn } from '../turn.js';

export const YES = ['yes-1', 'yes-2', 'yes-3', 'yes-4', 'yes-5'];

export async function play(root, { signal, home, finish }) {
  const theme = THEMES[state.theme++ % THEMES.length];
  save();
  const words = practice(byTheme(theme), 5);
  preload([...words.flatMap((w) => [`w-${w.id}`, `its-${w.id}`]), ...YES, 'again-1', 'again-2', 'your-turn', 'louder']);
  const sentences = state.plays.say >= 3; // 익숙해지면 뒤쪽 두 개는 문장으로

  const bar = topBar(words.length, home);
  const momo = createMomo(signal);
  const mic = micButton();
  const pic = h('button', { class: 'pic', 'aria-label': '다시 듣기' });
  const en = h('p', { class: 'en', lang: 'en' });
  const ko = h('p', { class: 'ko' });
  const skip = h('button', { class: 'skip', hidden: true }, '다음');
  root.append(bar.el, h('div', { class: 'scene say' },
    h('div', { class: 'card' }, pic, en, state.set.korean && ko),
    h('div', { class: 'dock' }, momo.el, h('div', { class: 'dock-mic' }, mic.el, skip))));

  for (const [i, w] of words.entries()) {
    const full = sentences && i >= 3;
    const model = full ? `its-${w.id}` : `w-${w.id}`;
    pic.replaceChildren(art(w.art, '', w.ko));
    en.textContent = full ? w.its : w.en;
    ko.textContent = w.ko;
    skip.hidden = true;
    bump(pic.parentElement, 'arrive');
    fx('whoosh');
    const replay = new AbortController();
    pic.addEventListener('click', () => bump(pic, 'squish'), { signal: replay.signal });

    let prompt = [`its-${w.id}`, model, ...(i === 0 ? ['your-turn'] : [])];
    let misses = 0;
    for (;;) {
      const r = await takeTurn({ mic, momo, answers: [w], choices: [{ id: 'replay', el: pic }], prompt, again: model, skip, signal });
      if (r.by === 'tap') { prompt = [model]; continue; }
      if (r.changed) { prompt = ['your-turn']; continue; }
      if (r.by === 'skip') { await say(`its-${w.id}`, signal); break; }

      const good = r.by === 'button' || r.blob || r.match;
      if (r.by === 'voice' && !r.blob) tried(w.id, !!r.match);
      if (good) {
        if (r.blob) { await say('that-is-you', signal); await playBlob(r.blob, signal); await say(model, signal); }
        fx('star');
        bar.add();
        bump(pic, 'hop');
        const cheer = momo.act('jump');
        await say([one(YES), `its-${w.id}`], signal);
        await cheer;
        break;
      }
      misses++;
      if (r.heard && misses >= 2) { // 두 번 말해 봤으면 충분히 잘한 것
        fx('star');
        bar.add();
        const cheer = momo.act('wave');
        await say(['nice-1', `its-${w.id}`], signal);
        await cheer;
        break;
      }
      skip.hidden = false;
      prompt = [r.heard ? 'again-1' : 'louder', model];
    }
    replay.abort();
    await wait(250, signal);
  }
  finish();
}
