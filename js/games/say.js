// 따라 말해요: 듣고 → 따라 말하기. 다섯 낱말이면 끝. 틀렸다는 말은 하지 않습니다.
// 둘이 놀 때는 번갈아 두 번씩, 마지막 하나는 함께 외칩니다.
import { h, art, topBar, bump, one, wait } from '../ui.js';
import { THEMES, byTheme } from '../content.js';
import { state, save, practice, tried } from '../store.js';
import { say, playBlob, preload, fx } from '../audio.js';
import { createMomo } from '../momo.js';
import { createCrew, grows } from '../crew.js';
import { auto, micButton, takeTurn } from '../turn.js';

export const YES = ['yes-1', 'yes-2', 'yes-3', 'yes-4', 'yes-5'];
const ROUNDS = 5;

export async function play(root, { signal, home, finish }) {
  const theme = THEMES[state.theme++ % THEMES.length];
  save();
  const crew = createCrew(root, signal, state.plays.say % 2);
  const last = ROUNDS - 1;
  const words = [];
  for (let i = 0; i < ROUNDS; i++) { // 아이마다 덜 해 본 말을 고릅니다
    const left = byTheme(theme).filter((w) => !words.includes(w));
    words.push(...practice(left, 1, crew.duo && i < last ? crew.kid(i) : undefined));
  }
  preload([...words.flatMap((w) => [`w-${w.id}`, `its-${w.id}`]), ...YES, 'again-1', 'again-2', 'your-turn', 'louder', 'together', 'try-together', 'nice-1']);
  const practiced = state.plays.say >= 3; // 익숙해지면 뒤쪽은 문장으로

  const bar = topBar(words.length, home, crew.el);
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
    const together = crew.duo && i === last;
    const kid = crew.duo && !together ? crew.kid(i) : undefined;
    const full = practiced && (crew.duo ? !!kid && grows(kid) && i >= 2 : i >= 3);
    const model = full ? `its-${w.id}` : `w-${w.id}`;
    if (together) await crew.both(); else await crew.turn(i);
    pic.replaceChildren(art(w.art, '', w.ko));
    en.textContent = full ? w.its : w.en;
    en.className = `en ${en.textContent.length > 11 ? 'longer' : en.textContent.length > 7 ? 'long' : ''}`;
    ko.textContent = w.ko;
    skip.hidden = true;
    bump(pic.parentElement, 'arrive');
    fx('whoosh');
    const replay = new AbortController();
    pic.addEventListener('click', () => bump(pic, 'squish'), { signal: replay.signal });

    let prompt = [`its-${w.id}`, model, ...(i === 0 && !crew.duo ? ['your-turn'] : [])];
    let misses = 0;
    for (;;) {
      const r = await takeTurn({ mic, momo, answers: [w], choices: [{ id: 'replay', el: pic }], prompt, again: model, skip, signal });
      if (r.by === 'tap') { prompt = [model]; continue; }
      if (r.changed) { prompt = ['your-turn']; continue; }
      if (r.by === 'skip') { await say(`its-${w.id}`, signal); break; }

      const good = r.by === 'button' || r.by === 'auto' || r.blob || r.match;
      if (r.by === 'voice' && r.heard && !r.blob && !together) tried(w.id, !!r.match, kid);
      if (good) {
        if (r.blob) { await say('that-is-you', signal); await playBlob(r.blob, signal); await say(model, signal); }
        fx('star');
        bar.add();
        bump(pic, 'hop');
        const cheer = momo.act(together ? 'dance' : 'jump');
        await say([one(YES), `its-${w.id}`], signal);
        await cheer;
        break;
      }
      misses++;
      // 두 번 말해 봤으면 충분히 잘한 것. 큰 화면 놀이에서는 조용해도 모모가 함께 말하고 넘어갑니다.
      const enough = r.heard && misses >= 2, quiet = auto() && misses >= 3;
      if (enough || quiet) {
        fx('star');
        bar.add();
        const cheer = momo.act('wave');
        await say([enough ? 'nice-1' : 'try-together', `its-${w.id}`], signal);
        await cheer;
        break;
      }
      skip.hidden = auto();
      prompt = [r.heard ? 'again-1' : 'louder', model];
    }
    replay.abort();
    await wait(250, signal);
  }
  finish();
}
