// 문장으로 말하게 이끄는 흐름. 모든 놀이가 함께 씁니다.
//  묻기 → 아이 대답 → 모모가 되받기 → 문장으로 말하면 일이 일어남(lead) → 이어지는 질문(follow)
import { ASKS, COLORED, COLORS, PETS, SIZES, TRICKS, YESNO, word } from './content.js';
import { tried } from './store.js';
import { fx, preload, say, textOf } from './audio.js';
import { whole } from './match.js';
import { grows } from './crew.js';
import { again, fresh, praise } from './today.js';
import { takeTurn } from './turn.js';

// 이만큼 말해야 문장입니다. "Here you are!"에서 "You are"는 아직 아닙니다 (쉬운 단계는 조금 빠져도 괜찮아요)
export const full = (kid) => (grows(kid) ? 0.75 : 0.6);
export const target = (s) => [{ ...s.key, id: s.id, say: s.en }];
// 아이가 꺼낸 딴 이야기를 받아 줍니다
export const answerBack = ({ momo, signal }, reply) => Promise.all([say(reply.id, signal), momo?.act(reply.act)]);

// 이 문장을 말해야 일이 일어납니다. 낱말만 말하면 문장으로 늘려 들려주고 한 번 더. 두 번째에는 꼭 됩니다.
//  said: 방금 한 말 (벌써 문장이면 다시 시키지 않음), part(): 낱말만 말했을 때 보여 줄 것
//  → 문장으로 말했는지
export async function lead({ mic, momo, line, signal }, s, { prompt = [s.id], said = [], choices = [], kid, chances = 2, part } = {}) {
  const need = full(kid);
  line.set(s);
  preload([s.id]);
  let all = whole(said, s, need), tries = 0, chats = 0, r = null;
  while (!all) {
    line.clear();
    r = await takeTurn({ mic, momo, answers: target(s), choices, prompt, again: s.id, signal, onText: line.light, onPlay: line.sing, enough: (l) => whole(l, s, 0.99), question: s.en, chat: chats < 1 });
    if (r.changed) { prompt = ['your-turn']; continue; }
    if (r.reply) { chats++; await answerBack({ momo, signal }, r.reply); prompt = [s.id]; continue; }
    if (r.by !== 'voice' || r.blob) break;
    all = whole(r.guesses || [], s, need);
    if (all || ++tries >= (r.heard ? chances : 3)) break;
    if (r.heard) part?.();
    prompt = [again(r.heard, true), s.id];
  }
  if (all || (r?.by === 'voice' && r.heard && !r.blob)) tried(s.id, all, kid);
  line.full();
  return all;
}

// 방금 한 말에서 이어지는 질문 → { ask, ko, answers, reply(답), act(답) } | null. 오늘 안 한 질문을 먼저 고릅니다
export function askOn(s) {
  const w = s.word && word(s.word), list = [];
  const pet = PETS.find((p) => p.id === s.word), food = ASKS.find((q) => q.food && q.food === s.word), trick = TRICKS.find((t) => s.id === `ask-${t.id}`);
  const paint = w && COLORED.find(([pic]) => pic === w.art);
  if (pet && !s.id.startsWith('said-')) list.push({ ask: `what-${pet.id}`, ko: '어떤 소리를 낼까요? 흉내 내 봐요!', reply: (a) => [a ? `wow-${pet.id}` : `said-${pet.id}`], act: () => 'jump' });
  if (pet) list.push({ ask: `size-${pet.id}`, ko: '클까요, 작을까요?', answers: SIZES.map((z) => ({ ...z, en: z.id })), right: pet.size, reply: (a) => [a === pet.size ? `sized-${pet.id}` : `z-${pet.size}`], act: () => 'jump' });
  if (food && !s.id.startsWith('ask-')) {
    const loves = food.act !== 'no';
    list.push({ ask: `like-${food.food}`, ko: food.ko, answers: YESNO, reply: (a) => [!a ? 'okay-no' : a === 'no' ? (loves ? 'okay-no' : 'me-neither') : loves ? 'me-too' : 'you-like-it'], act: (a) => (a === 'yes' ? 'munch' : 'wave') });
  }
  if (trick) list.push({ ask: `can-${trick.id}`, ko: `너도 ${ASKS.find((q) => q.id === trick.id).ko}`, answers: YESNO, reply: (a) => [a === 'yes' ? 'together' : 'try-together'], act: () => trick.id });
  if (paint) list.push({ ask: 'q-color', key: `q-color-${w.id}`, ko: '무슨 색일까요?', answers: COLORS.map((c) => ({ id: c.id, en: c.id, hear: c.hear })), reply: (a) => [...(a === paint[1] ? [praise()] : []), `itc-${paint[1]}`], act: () => 'dance' });
  return fresh(list, 1, (q) => q.key || q.ask)[0] || null;
}

// 이어지는 질문을 하고 대답을 듣습니다. 답에 따라 모모의 말이 달라집니다. 조용하면 하지 않은 말을 지어내지 않습니다(said = null)
export async function follow({ mic, momo, line, signal }, q, { choices = [] } = {}) {
  line.set({ id: q.ask, en: textOf(q.ask) });
  preload([q.ask]);
  let prompt = [q.ask], said = null, tries = 0, chats = 0;
  for (;;) {
    const r = await takeTurn({ mic, momo, answers: q.answers || [], choices, prompt, again: q.ask, signal, onPlay: line.sing, question: textOf(q.ask), chat: chats < 1 });
    if (r.id === 'replay') { prompt = [q.ask]; continue; }
    if (r.changed) { prompt = ['your-turn']; continue; }
    if (r.reply) { chats++; await answerBack({ momo, signal }, r.reply); prompt = [q.ask]; continue; }
    if (r.match && q.right && r.match.id !== q.right && !tries++) { await say(`z-${r.match.id}`, signal); prompt = [q.ask]; continue; } // 다른 답: 그 말을 되받고 한 번 더 물어봅니다
    if (r.match) said = r.match.id; else if (!q.answers && (r.heard || r.blob)) said = 'yes';
    if (r.by !== 'voice' || r.blob || r.match || (r.heard && !q.answers) || ++tries >= (r.heard ? 2 : 3)) break;
    prompt = [again(r.heard), q.ask];
  }
  fx('star');
  await Promise.all([say(q.reply(said), signal), momo?.act(q.act(said))]);
}
