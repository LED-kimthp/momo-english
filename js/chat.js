// 꼬리를 무는 대화. 모모가 묻고, 아이 말을 받아 주고, 그 말에서 다음 질문을 고릅니다.
//  "What do you want to eat?" → "피자!" → "Some pizza, please!" → "Here you are!" → "Do you like pizza?" → …
// Claude는 아이가 무슨 말을 했는지 알아듣고 받아 줄 말을 고릅니다. 다음 질문은 여기서 그 말에 맞춰 고릅니다.
// 모두 녹음된 모모의 말이고, 도움이 없어도 이어집니다.
import { AGES, ASKS, COLORED, COLORS, FEELINGS, NUMBERS, PETS, SIZES, SOUNDS, TRICKS, YESNO, ageWord, byTheme, number, sentence, word } from './content.js';
import { one, rand, shuffle, wait } from './ui.js';
import { fx, preload, say, textOf } from './audio.js';
import { whole } from './match.js';
import { again, isNew, praise, tell } from './today.js';
import { answerBack, full, lead } from './frame.js';
import { takeTurn } from './turn.js';

const yes = (a) => a === 'yes';
const named = (w) => ({ ...w, en: w.en || w.id });
const paintOf = (w) => COLORED.find(([pic]) => pic === w.art)?.[1];
const wordOf = (pic) => [...byTheme('food'), ...byTheme('animals'), ...byTheme('sky')].find((w) => w.art === pic)?.id;

// 질문: { key, ask(녹음), ko, art·n(그림), answers(없으면 아무 말이나), right, wrong(답), reply(답), act(답), then(답) → 이어질 질문들, thing(무엇 이야기인지) }
// free: 정해진 답이 아니어도 그대로 받아 줍니다. key는 녹음 이름이고, 무엇에 대해 묻는지는 @ 뒤에 붙입니다 ("q-color@frog")
const KINDS = {
  like(id) {
    const q = ASKS.find((x) => x.food === id), loves = q.act !== 'no';
    return { ko: q.ko, answers: YESNO, reply: (a) => [!a ? 'okay-no' : yes(a) ? (loves ? 'me-too' : 'you-like-it') : loves ? 'okay-no' : 'me-neither'], act: (a) => (yes(a) ? 'munch' : 'wave'), then: (a) => [yes(a) ? `q-yummy@${id}` : 'q-eat'] };
  },
  what: (id) => ({ ko: '어떤 소리를 낼까요? 흉내 내 봐요!', free: true, answers: [{ id: 'yes', en: SOUNDS.find((s) => s.id === id).s, hear: SOUNDS.find((s) => s.id === id).hear }], reply: (a) => [a ? `wow-${id}` : `said-${id}`], act: () => 'jump' }),
  size(id) {
    const { size } = PETS.find((p) => p.id === id);
    return { ko: '클까요, 작을까요?', answers: SIZES.map(named), right: size, wrong: (a) => `z-${a}`, reply: (a) => [a === size ? `sized-${id}` : `z-${size}`], act: () => 'jump' };
  },
  says: (id) => ({ ko: '누가 이런 소리를 낼까요?', art: 'musical-notes', answers: byTheme('animals'), right: id, wrong: (a) => `its-${a}`, reply: (a) => [...(a === id ? [praise()] : []), `said-${id}`], act: () => 'jump' }),
  many(id) {
    const n = 1 + rand(5);
    return { ko: '몇 개일까요?', n, answers: NUMBERS.map((x) => ({ ...x, id: x.n })), right: n, wrong: (a) => `cnt-${a}`, reply: (a) => [...(a === n ? [praise()] : []), `n-${n}-${id}`], act: () => 'jump' };
  },
  can(id) {
    const t = TRICKS.find((x) => x.id === id);
    return { ko: `너도 ${ASKS.find((q) => q.id === id).ko}`, art: t.art, thing: null, answers: YESNO, reply: (a) => [yes(a) ? 'together' : 'try-together'], act: () => id, then: () => ['q-trick'] };
  },
};
const yesNo = (id, ko, act, more) => ({ ko, answers: YESNO, reply: (a) => [`${id}-${a || 'no'}`], act: (a) => (yes(a) ? act : 'wave'), ...more });
const ASK = {
  how: () => ({ ko: '오늘 기분이 어때요?', art: 'grinning-face-with-smiling-eyes', answers: FEELINGS.map(named), reply: (a) => (a === 'sad' ? [] : [a ? `feel-${a}` : 'okay-no']), act: (a) => (a && a !== 'sad' ? FEELINGS.find((f) => f.id === a).act : 'wave'), then: (a) => (a ? [a === 'hungry' ? 'q-eat' : `q-${a}`] : []) }),
  happy: () => yesNo('happy', '같이 춤출까요?', 'dance', { art: 'musical-notes', then: (a) => (yes(a) ? ['can-jump', 'q-trick'] : []) }),
  sleepy: () => yesNo('sleepy', '노래 불러 줄까요?', 'dance1', { art: 'crescent-moon' }),
  sad: () => yesNo('sad', '안아 줄까요?', 'hug', { art: 'crying-face' }),
  eat: () => ({ ko: '뭐 먹고 싶어요?', art: 'face-savoring-food', answers: byTheme('food'), full: (a) => `want-${a}`, reply: (a) => [a ? 'here-you-are' : 'okay-no'], act: () => 'wave', then: (a) => (a ? [`like-${a}`, `q-yummy@${a}`] : []) }),
  yummy: (id) => yesNo('yummy', '맛있어요?', 'jump', { reply: (a) => [a ? `yummy-${a}` : 'okay-no'], then: (a) => [yes(a) ? `q-share@${id}` : 'q-eat'] }),
  share: () => yesNo('share', '모모도 좀 줄래요?', 'munch'),
  animal: () => ({ ko: '어떤 동물이 좋아요?', art: 'lion', answers: byTheme('animals'), reply: (a) => (!a ? ['okay-no'] : PETS.some((p) => p.id === a) ? [`too-${a}`] : [`w-${a}`, 'you-like-it']), act: (a) => (a ? 'jump' : 'wave'), then: (a) => (a ? [...on(a), ...sounds(a)] : []) }),
  likecolor: () => ({ ko: '무슨 색이 좋아요?', art: 'rainbow', answers: COLORS.map(named), reply: (a) => [a ? `likec-${a}` : 'okay-no'], act: () => 'dance', then: (a) => COLORED.filter(([, c]) => c === a).flatMap(([pic]) => on(wordOf(pic))).filter((k) => !k.startsWith('q-color')) }),
  color(id) {
    const c = paintOf(word(id));
    return { ko: '무슨 색일까요?', answers: COLORS.map(named), right: c, wrong: (a) => `c-${a}`, reply: (a) => [...(a === c ? [praise()] : []), `itc-${c}`], act: () => 'dance', then: () => ['q-likecolor'] };
  },
  old: () => ({ ko: '몇 살이에요?', art: 'birthday-cake', answers: AGES.map((n) => ({ id: n, en: ageWord(n), hear: [String(n), ...(number(n)?.hear || [])] })), reply: (a) => [a ? `old-${a}` : 'okay-no'], act: () => 'jump' }),
  trick: () => ({ ko: '모모한테 뭘 시킬까요?', art: 'kangaroo', answers: TRICKS.map(named), reply: (a) => [a ? `ans-${a}` : 'okay-no'], act: (a) => a || 'wave', then: (a) => (a ? [`can-${a}`] : []) }),
  where: () => ({ ko: '이번엔 네가 숨어요! 어디 있어요?', art: 'see-no-evil-monkey', reply: () => ['found-you'], act: () => 'hide' }),
};
export function question(key) {
  const [ask, at] = key.split('@'), cut = ask.indexOf('-'), kind = ask.slice(0, cut), rest = ask.slice(cut + 1);
  const thing = kind === 'q' ? at || null : rest;
  const q = kind === 'q' ? ASK[rest](at) : KINDS[kind](rest);
  return { key, ask, thing, art: thing && word(thing)?.art, ...q };
}

// 어떤 것에 대해 물어볼 수 있는 질문들
export function on(id) {
  const w = word(id);
  if (!w) return [];
  return [...(PETS.some((p) => p.id === id) ? [`what-${id}`, `size-${id}`] : []), ...(w.theme === 'food' ? [`like-${id}`] : []), ...(w.many ? [`many-${id}`] : []), ...(paintOf(w) ? [`q-color@${id}`] : [])];
}
const sounds = (not) => SOUNDS.filter((s) => s.id !== not).map((s) => `says-${s.id}`);
export const PERSONAL = ['q-animal', 'q-eat', 'q-likecolor', 'q-how', 'q-old', 'can-jump', 'can-dance', 'can-fly']; // 누구에게나 물어볼 수 있는 말
const SMALL = [...PERSONAL, 'q-trick', 'q-where'], GENTLE = ['q-animal', 'q-likecolor', 'q-eat'], CALM = [...GENTLE, 'q-how', 'q-old'];
// 아이가 모모에게 물어봤으면 "너는?" 하고 되묻습니다
const MIRROR = { how: 'q-how', old: 'q-old', color: 'q-likecolor', jump: 'can-jump', dance: 'can-dance', fly: 'can-fly' };
const FEEL = { 'feel-happy': ['q-happy'], 'feel-sleepy': ['q-sleepy'], 'feel-hungry': ['q-eat'], hello: ['q-how'] };

// 오늘 안 한 질문을 먼저. 다 했으면 방금 하지 않은 것 가운데서
const lately = [];
const pick = (now, ...groups) => {
  const lists = groups.filter(Boolean).map((g) => g.filter((k) => k.split('@')[0] !== now)).filter((g) => g.length); // 방금 한 말은 바로 또 하지 않습니다
  const key = lists.map((g) => one(g.filter(isNew))).find(Boolean) || lists.map((g) => one(g.filter((k) => !lately.includes(k)))).find(Boolean) || one(lists.flat());
  return key ? question(key) : null;
};
// 물어본 것을 적어 둡니다. "Who says, moo?"를 했으면 "What does a cow say?"는 이미 아는 것
export function asked(key) {
  const same = [...new Set([key, key.replace(/^says-/, 'what-'), key.replace(/^what-/, 'says-'), key.replace(/^q-happy$/, 'can-dance')])];
  same.forEach(tell);
  lately.unshift(...same);
  lately.length = Math.min(lately.length, 8);
}
// 방금 말한 문장에서 시작하는 질문 → 질문 | null
export function askOn(s) {
  const [kind, own] = [s.id.split('-')[0], s.id.slice(4)];
  if (kind === 'ask') return MIRROR[own] ? { ...question(MIRROR[own]), lead: ['about-you'] } : s.word ? { ...question(`like-${s.word}`), lead: ['about-you'] } : null;
  return s.word ? pick('', on(s.word).filter((k) => !(kind === 'said' && k.startsWith('what-')) && !(s.n && k.startsWith('many-')))) : null;
}
// 아이의 대답 다음에 할 질문. said: 고른 답, reply: 딴 이야기를 받아 준 말, about: 아이가 꺼낸 것
export function nextAfter({ q, said = null, reply = null, about = null }) {
  const id = reply?.id || '';
  if (said === 'sad') return question('q-sad'); // 슬프다고 하면 언제나 안아 줄지 묻습니다
  if (id.startsWith('sad-') || q.key === 'q-sad') return pick(q.ask, q.key === 'q-sad' || id === 'sad-yes' ? [] : ['q-sad'], GENTLE); // 무섭거나 아프거나 슬플 때
  const own = id.startsWith('ans-') ? id.slice(4) : '', back = MIRROR[own] || (own.startsWith('like-') ? own : '');
  if (back && back !== q.key && isNew(back)) return { ...question(back), lead: ['about-you'] };
  const animal = word(about || q.thing)?.theme === 'animals', no = said === 'no' || id.endsWith('-no'); // 싫다고 한 것은 더 묻지 않습니다
  return pick(q.ask, FEEL[id], about && about !== q.thing && on(about), !reply && q.then?.(said), !no && q.thing && on(q.thing), animal && sounds(about || q.thing), said == null && !reply ? CALM : SMALL); // 못 알아들었으면 몸 놀이는 시키지 않습니다
}
export const personal = () => pick('', PERSONAL);

let before = ''; // 바로 앞에 주고받은 말. "너는?", "그거 또"를 알아듣는 데 씁니다. 저장하지 않습니다
const context = (q) => [textOf(q.ask), q.thing && `(They are talking about: ${word(q.thing).en}.)`, before && `(Just before: ${before})`].filter(Boolean).join(' ');

// 질문 하나를 하고 대답을 받아 줍니다. 딴 이야기를 하면 그 이야기로 넘어가고, 조용하면 하지 않은 말을 지어내지 않습니다
//  → { q, said, reply, about } (nextAfter에 그대로 넘깁니다)
// onSay(문장): 문장으로 말해 볼 차례에 그 그림을 보여 줄 때
export async function follow(ui, q, { choices = [], kid, onSay } = {}) {
  const { mic, momo, line, signal } = ui, open = !q.answers;
  line?.set({ id: q.ask, en: textOf(q.ask) });
  preload([q.ask]);
  asked(q.key);
  let prompt = [...(q.lead || []), q.ask], said = null, misses = 0, other = 0, r;
  for (;;) {
    r = await takeTurn({ mic, momo, answers: q.answers || [], choices, prompt, again: q.ask, signal, onPlay: line?.sing, question: context(q), chat: true });
    if (r.id === 'replay') { prompt = [q.ask]; continue; }
    if (r.changed) { prompt = ['your-turn']; continue; }
    if (r.reply) {
      before = `"${textOf(q.ask)}" - "${r.text}"`;
      await answerBack(ui, r.reply);
      return { q, said: null, reply: r.reply, about: r.about };
    }
    said = (r.by === 'tap' ? q.answers?.find((a) => a.id === r.id)?.id : r.match?.id) ?? (open && (r.heard || r.blob) ? 'yes' : null);
    if (said != null && q.right != null && said !== q.right && !other++) { await say(q.wrong(said), signal); prompt = [q.ask]; continue; } // 다른 답: 그 말을 되받고 한 번 더
    if (r.by !== 'voice' || r.blob || said != null || (q.free && r.heard) || ++misses >= 2) break;
    prompt = [again(r.heard), q.ask];
  }
  before = r.text ? `"${textOf(q.ask)}" - "${r.text}"` : '';
  fx('star');
  if (said != null && q.full && r.by === 'voice') { // 낱말로 대답했으면 문장으로 한 번
    const s = sentence(q.full(said));
    if (!whole(r.guesses || [], s, full(kid)) && line) {
      await onSay?.(s);
      await lead(ui, s, { kid, chances: 1 });
    }
  }
  await Promise.all([say(said == null && r.heard && !q.free ? ['nice-2'] : q.reply(said), signal), momo?.act(q.act(said))]);
  const extra = !r.about && r.more ? await Promise.race([r.more, wait(900, signal)]) : null; // 대답에 덧붙인 말("Blue! 아빠 차!")
  return { q, said, reply: null, about: r.about || extra?.about || null, quiet: r.by === 'voice' && !r.heard };
}

// 몇 번 이어서 주고받기. show(질문): 화면에 보여 주고, 누를 수 있는 답이 있으면 돌려줍니다
export async function converse(ui, q, { turns = 2, show, kid } = {}) {
  before = '';
  for (let i = 0; q && i < turns; i++) {
    const choices = (await show?.(q)) || [];
    const last = await follow(ui, q, { choices, kid, onSay: show && ((s) => show({ ...s, ask: s.id })) });
    await wait(250, ui.signal);
    if (last.quiet) return; // 조용하면 묻기를 그만두고 다음 장면으로
    if (last.said === 'sad') turns = Math.max(turns, i + 2); // 슬프다고 하면 꼭 안아 주고 끝냅니다
    q = i + 1 < turns ? nextAfter(last) : null;
  }
}
// 보기로 보여 줄 답: 네·아니요는 그대로, 나머지는 셋만 (맞는 답은 꼭)
export const shown = (q) => (!q.answers ? [] : q.answers.length < 4 ? q.answers : shuffle([...q.answers.filter((a) => a.id === q.right), ...shuffle(q.answers.filter((a) => a.id !== q.right))].slice(0, 3)));
