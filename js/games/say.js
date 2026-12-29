// 따라 말해요: 문장을 듣고 → 따라 말하면 → 모모가 그 뜻대로 대답하거나 움직입니다. 다섯 문장이면 끝.
// 둘째와 셋째 문장 뒤에는 그 말에서 대화가 이어집니다. 둘이 놀 때는 친구가 대답합니다. (chat.js)
// 첫째와 넷째 문장은 무대에서 몇 번 더 말해 봅니다. (encore.js)
// 낱말만 말해도 받아 주고, 틀렸다는 말은 하지 않습니다. 둘이 놀 때는 번갈아 두 번씩, 마지막 하나는 함께 외칩니다.
import { h, art, topBar, bump, wait } from '../ui.js';
import { SCENES } from '../content.js';
import { state, save, practice, tried } from '../store.js';
import { say, playBlob, preload, fx, textOf } from '../audio.js';
import { again, praise } from '../today.js';
import { askOn, converse } from '../chat.js';
import { encore, keepLine, recall } from '../encore.js';
import { answerBack, full, target } from '../frame.js';
import { whole } from '../match.js';
import { createLine } from '../line.js';
import { createMomo } from '../momo.js';
import { createCrew, grows } from '../crew.js';
import { auto, micButton, takeTurn } from '../turn.js';

const ROUNDS = 5;
// 문장 그림: 개수를 말하는 문장은 그만큼 보여 줍니다
export const picture = (s) => (s.n > 1 ? h('span', { class: `flock n${s.n}` }, Array.from({ length: s.n }, () => art(s.art))) : art(s.art, '', s.ko));

export async function play(root, { signal, home, finish }) {
  const scene = SCENES[state.theme++ % SCENES.length];
  save();
  const crew = createCrew(root, signal, state.plays.say % 2);
  const last = ROUNDS - 1;
  const lines = [];
  for (let i = 0; i < ROUNDS; i++) { // 아이마다 단계에 맞고 덜 해 본 문장을 고릅니다. 같은 낱말은 되도록 한 번만
    const kid = crew.duo && i < last ? crew.kid(i) : undefined;
    const step = grows(kid) && !(crew.duo && i === last) && (i % 2 || i === 2) ? 2 : 1;
    const left = scene.filter((s) => !lines.includes(s));
    const fresh = left.filter((s) => !s.word || !lines.some((l) => l.word === s.word));
    const fit = [fresh.filter((s) => s.step === step), fresh, left].find((l) => l.length);
    lines.push(...practice(fit, 1, kid));
  }
  preload([...lines.flatMap((s) => [s.id, ...(s.reply || [])]), 'again-1', 'again-2', 'your-turn', 'louder', 'together', 'try-together', 'nice-1']);

  const bar = topBar(lines.length, home, crew.el);
  const momo = createMomo(signal);
  const mic = micButton();
  const pic = h('button', { class: 'pic', 'aria-label': '다시 듣기' });
  const line = createLine('en');
  const ko = h('p', { class: 'ko' });
  const skip = h('button', { class: 'skip', hidden: true }, '다음');
  root.append(bar.el, h('div', { class: 'scene say' },
    h('div', { class: 'card' }, pic, line.el, state.set.korean && ko),
    h('div', { class: 'dock' }, momo.el, h('div', { class: 'dock-mic' }, mic.el, skip))));

  for (const [i, s] of lines.entries()) {
    const together = crew.duo && i === last;
    const kid = crew.duo && !together ? crew.kid(i) : undefined;
    if (together) await crew.both(); else await crew.turn(i);
    pic.replaceChildren(picture(s));
    line.set(s);
    ko.textContent = s.ko;
    skip.hidden = true;
    bump(pic.parentElement, 'arrive');
    fx('whoosh');
    const replay = new AbortController();
    pic.addEventListener('click', () => bump(pic, 'squish'), { signal: replay.signal });

    let prompt = [s.id, ...(i === 0 && !crew.duo ? ['your-turn'] : [])];
    let misses = 0, chats = 0;
    for (;;) {
      line.clear();
      const r = await takeTurn({ mic, momo, answers: target(s), choices: [{ id: 'replay', el: pic }], prompt, again: s.id, skip, signal,
        onText: line.light, onPlay: line.sing, enough: (l) => whole(l, s, 0.99), question: s.en, chat: chats < 1 });
      if (r.by === 'tap') { prompt = [s.id]; continue; }
      if (r.changed) { prompt = ['your-turn']; continue; }
      if (r.reply) { chats++; await answerBack({ momo, signal }, r.reply); prompt = [s.id]; continue; }
      if (r.by === 'skip') { await say(s.id, signal); break; }

      const all = whole(r.guesses || [], s, full(kid));
      if (r.by === 'voice' && r.heard && !r.blob && !together) {
        tried(s.id, !!all, kid);
        if (s.word) tried(s.word, !!r.match, kid);
      }
      // 낱말만 말했으면 한 번만 더 문장으로 (함께 말할 때는 낱말만으로도 충분)
      if (r.match && !all && !misses && !together) {
        misses++;
        fx('star');
        bump(pic, 'squish');
        prompt = grows(kid) ? ['yes-1', 'again-2', s.id] : ['yes-1', s.id];
        continue;
      }
      if (r.by === 'button' || r.by === 'auto' || r.blob || r.match || all) {
        if (r.blob) { await say('that-is-you', signal); await playBlob(r.blob, signal); await say(s.id, signal, line.sing); }
        line.full();
        fx('star');
        bar.add();
        bump(pic, 'hop');
        const cheer = momo.act(together ? 'dance' : s.act);
        await say(s.reply || praise(), signal);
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
        await say([enough ? 'nice-1' : 'try-together', s.id], signal, line.sing);
        await cheer;
        break;
      }
      skip.hidden = auto();
      prompt = [again(r.heard, true), s.id];
    }
    replay.abort();
    crew.cheer();
    await wait(350, signal);
    const q = (i === 1 || i === 2) && askOn(s);
    if (q) {
      await crew.call(i + 1); // 둘이 놀 때는 친구가 대답합니다
      skip.hidden = true;
      await converse({ mic, momo, line, signal }, q, { kid: crew.kid(i + 1), show: (x) => {
        ko.textContent = x.ko;
        pic.replaceChildren(picture(x));
        bump(pic.parentElement, 'arrive');
        return [{ id: 'replay', el: pic }];
      } });
      bump(pic, 'hop');
      await wait(300, signal);
    }
    if (i === 0 || i === 3) await encore(root, s, { signal, crew, at: i + 1 }); else keepLine(s); // 같은 말을 다른 무대에서 또 해 봅니다
  }
  await recall(root, { signal, crew });
  finish();
}
