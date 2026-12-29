// 문장으로 말하게 이끄는 흐름. 모든 놀이가 함께 씁니다.
//  묻기 → 아이 대답 → 모모가 되받기 → 문장으로 말하면 일이 일어남(lead) → 이어지는 대화(chat.js)
import { tried } from './store.js';
import { preload, say } from './audio.js';
import { whole } from './match.js';
import { grows } from './crew.js';
import { again } from './today.js';
import { patience, takeTurn } from './turn.js';

// 이만큼 말해야 문장입니다. "Here you are!"에서 "You are"는 아직 아닙니다 (쉬운 단계는 조금 빠져도 괜찮아요)
export const full = (kid) => (grows(kid) ? 0.75 : 0.6);
export const target = (s) => [{ ...s.key, id: s.id, say: s.en }];
// 아이가 꺼낸 딴 이야기를 받아 줍니다
export const answerBack = ({ momo, signal }, reply) => Promise.all([say(reply.id, signal), momo?.act(reply.act)]);

// 이 문장을 말해야 일이 일어납니다. 낱말만 말하면 문장으로 늘려 들려주고 한 번 더. 두 번째에는 꼭 됩니다.
//  said: 방금 한 말 (벌써 문장이면 다시 시키지 않음), part(): 낱말만 말했을 때 보여 줄 것
//  as, replay: 아이 목소리를 어떤 목소리로 되돌려줄지, 되돌려줄지
//  → 문장으로 말했는지
export async function lead(ui, s, { prompt = [s.id], said = [], choices = [], kid, chances = 2, part, as, replay = true } = {}) {
  const { mic, momo, line, signal } = ui;
  const need = full(kid);
  line.set(s);
  preload([s.id]);
  let all = whole(said, s, need), tries = 0, chats = 0, r = null;
  while (!all) {
    line.clear();
    r = await takeTurn({ kind: 'echo', as, replay, mic, momo, answers: target(s), choices, prompt, again: s.id, signal, onText: line.light, onPlay: line.sing, enough: (l) => whole(l, s, 0.99), question: s.en, chat: chats < 1 });
    if (r.changed) { prompt = ['your-turn']; continue; }
    if (r.voice) ui.voice = r.voice; // 놀이가 나중에 다시 쓸 수 있게
    if (r.reply) { chats++; await answerBack({ momo, signal }, r.reply); prompt = [s.id]; continue; }
    if (r.by !== 'voice' || r.blob) break;
    all = whole(r.guesses || [], s, need);
    if (all || ++tries >= (r.heard ? chances : patience())) break;
    if (r.heard) part?.();
    prompt = [again(r.heard, true), s.id];
  }
  if (all || (r?.by === 'voice' && r.heard && !r.blob)) tried(s.id, all, kid);
  line.full();
  return all;
}
