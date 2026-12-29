// 묻고 답해요: 서로 주고받는 대화.
//  1) 몸풀기 문제 하나
//  2) 이어지는 이야기: 아이의 대답에 따라 모모의 다음 말과 행동이 달라집니다 (세 번 주고받기)
//     낱말로 대답하면 그 말을 넣은 문장을 들려주고 한 번 이어 말해 봅니다 (full)
//     딴 이야기를 하면 모모가 받아 주고 다시 물어봅니다 (Claude 도움이 켜졌을 때)
//  3) 수다: 아이가 한 말을 따라 질문이 꼬리를 뭅니다 (chat.js). 둘이 놀 때는 "How about you?" 하고 친구에게도 물어봅니다
//  4) 아이가 모모에게 묻기: 모모가 대답하고 "너는?" 하고 되묻습니다. 혼자 놀 때는 두 번,
//     둘이 놀 때는 한 번 하고, 그다음에는 두 아이가 서로에게 물어봅니다 (askFriend)
import { art, h, topBar, bump, calm, one, picture, rand, shuffle, some, wait } from '../ui.js';
import * as C from '../content.js';
import { state, save, practice, tried } from '../store.js';
import { createCrew, grows } from '../crew.js';
import { say, preload, fx, textOf } from '../audio.js';
import { whole } from '../match.js';
import { createLine } from '../line.js';
import { mode } from '../speech.js';
import { createMomo } from '../momo.js';
import { auto, micButton, takeTurn } from '../turn.js';
import { meet } from '../name.js';
import { again, bring, fresh, praise } from '../today.js';
import { answerBack, full, lead, target } from '../frame.js';
import { asked, converse, personal, question, shown } from '../chat.js';
import { encore, recall } from '../encore.js';

const ansOf = (w) => ({ id: w.id, en: w.en, hear: w.hear });
export const blob = (c) => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M52 6c22-2 40 14 41 36 1 20-6 28-14 38-9 11-24 15-40 12C18 88 6 72 7 50 8 26 28 8 52 6z" fill="${c.hex}"/><path d="M30 30c6-9 16-12 24-11" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".6"/></svg>`;

// 질문 만들기 ----------------------------------------------------------------
const MAKE = {
  guess() { // 그림자 보고 맞히기
    const theme = one(C.THEMES);
    const w = bring(C.byTheme(theme));
    const set = shuffle([w, ...some(C.byTheme(theme).filter((x) => x.id !== w.id), 2)]);
    return {
      ask: [theme === 'animals' ? 'q-who' : 'q-what'], ko: theme === 'animals' ? '누구일까요?' : '무엇일까요?',
      show: art(w.art, 'shadow'), right: w.id, learn: w.id,
      choices: set.map((x) => ({ ...ansOf(x), face: art(x.art, '', x.ko), wrong: `its-${x.id}` })),
      full: () => `its-${w.id}`, reply: () => [praise()], reveal: (el) => el.querySelector('.shadow').classList.remove('shadow'),
    };
  },
  color() {
    const [pic, id] = one(C.COLORED);
    const set = shuffle([C.color(id), ...some(C.COLORS.filter((c) => c.id !== id), 2)]);
    return {
      ask: ['q-color'], ko: '무슨 색일까요?', show: art(pic), right: id,
      choices: set.map((c) => ({ id: c.id, en: c.id, hear: c.hear, face: h('span', { class: 'paint', role: 'img', 'aria-label': c.ko, html: blob(c) }), wrong: `c-${c.id}` })),
      full: () => `itc-${id}`, reply: () => [`likec-${id}`],
    };
  },
  many() {
    const w = one(C.COUNTABLE), n = 1 + rand(state.plays.talk < 2 ? 3 : 5);
    const set = shuffle([n, ...some([1, 2, 3, 4, 5].filter((x) => x !== n), 2)]).sort();
    return {
      ask: [`many-${w.id}`], ko: '몇 개일까요?', right: n,
      show: h('div', { class: `flock n${n}` }, Array.from({ length: n }, () => art(w.art))),
      choices: set.map((x) => ({ id: x, en: C.number(x).en, hear: C.number(x).hear, face: h('b', { class: 'digit', lang: 'en' }, String(x)), wrong: `n-${x}-${w.id}` })),
      full: () => `n-${n}-${w.id}`, reply: () => [praise()],
    };
  },
  sound() {
    const s = one(C.SOUNDS), w = C.word(s.id);
    const set = shuffle([w, ...some(C.byTheme('animals').filter((x) => x.id !== s.id), 2)]);
    return {
      ask: [`says-${s.id}`], ko: '누가 이런 소리를 낼까요?', right: s.id, learn: w.id,
      show: h('p', { class: 'cry', lang: 'en' }, s.s),
      choices: set.map((x) => ({ ...ansOf(x), face: art(x.art, '', x.ko), wrong: `its-${x.id}` })),
      reply: () => [praise(), `said-${s.id}`],
    };
  },
};

const yesNo = () => C.YESNO.map((c) => ({ ...c, face: art(c.art, '', c.ko) }));
const digits = (list) => list.map((n) => ({ id: n, en: n > 5 ? C.ageWord(n) : C.number(n).en, hear: [String(n), ...(C.number(n)?.hear || [])], face: h('b', { class: 'digit', lang: 'en' }, String(n)) }));
const paints = (list) => list.map((c) => ({ id: c.id, en: c.id, hear: c.hear, face: h('span', { class: 'paint', role: 'img', 'aria-label': c.ko, html: blob(c) }) }));
export const pics = (list) => list.map((x) => ({ id: x.id, en: x.en || x.id, hear: x.hear, face: art(x.art, '', x.ko) }));
const feelings = (list) => pics(list);
const questionPics = (label, ...names) => h('div', { class: 'question-pics', role: 'img', 'aria-label': label }, names.map((name) => art(name)));
const moodPicture = () => questionPics('웃는 얼굴과 우는 얼굴', 'grinning-face-with-smiling-eyes', 'crying-face');
const hugPicture = () => h('span', { class: 'art', role: 'img', 'aria-label': '두 팔로 꼭 안아 주기',
  html: '<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true"><path d="M50 73C41 67 19 54 19 36c0-19 23-24 31-9 8-15 31-10 31 9 0 18-22 31-31 37Z" fill="#F26389"/><path d="M10 57c6 16 20 26 41 26m39-26c-6 16-20 26-41 26" fill="none" stroke="#8D65C5" stroke-width="12" stroke-linecap="round"/></svg>' });

// 이어지는 이야기 --------------------------------------------------------------
const askFood = (ui) => momoAsks(ui, {
  ask: ['q-eat'], ko: '뭐 먹고 싶어요?', show: art('face-savoring-food', '', '입맛을 다시는 얼굴'), choices: pics(menu()),
  check: (id) => `like-${id}`, full: (id) => `want-${id}`, reply: () => ['here-you-are'], act: () => 'wave', give: true,
});
// 아이가 아까 말한 음식이 있으면 메뉴에 꼭 들어갑니다
const menu = () => { const w = bring(C.byTheme('food')); return shuffle([w, ...some(C.byTheme('food').filter((x) => x !== w), 2)]); };
const TOPICS = {
  async food(ui) {
    const show = art(C.word(await askFood(ui)).art);
    const good = await momoAsks(ui, { ask: ['q-yummy'], ko: '맛있어요?', show, choices: yesNo(), quiet: 'quiet', reply: (id) => [id === 'quiet' ? 'okay-no' : `yummy-${id}`], act: (id) => ({ yes: 'jump', no: 'hug' })[id] || 'wave' });
    if (good !== 'no') await momoAsks(ui, { ask: ['q-share'], ko: '모모도 좀 줄래요?', show, choices: yesNo(), reply: (id) => [`share-${id}`], act: (id) => (id === 'yes' ? 'munch' : 'wave'), after: (id) => id === 'yes' && fx('burp') });
  },
  async feeling(ui) {
    const id = await momoAsks(ui, {
      ask: ['q-how'], ko: '오늘 기분이 어때요?', show: moodPicture(), choices: feelings(some(C.FEELINGS, 3)),
      reply: (x) => (x === 'sad' ? [] : [`feel-${x}`]), act: (x) => (x === 'sad' ? 'wave' : C.FEELINGS.find((f) => f.id === x).act), // 슬프면 안아 줄지 먼저 물어봅니다
    });
    if (id === 'hungry') { await askFood(ui); return; }
    {
      const ko = { happy: '같이 춤출까요?', sleepy: '노래 불러 줄까요?', sad: '안아 줄까요?' }[id];
      const act = { happy: 'dance', sleepy: 'dance1', sad: 'hug' }[id];
      const show = id === 'sad' ? hugPicture() : art('musical-notes', '', '음표');
      await momoAsks(ui, { ask: [`q-${id}`], ko, show, choices: yesNo(), reply: (x) => [`${id}-${x}`], act: (x) => (x === 'yes' ? act : 'wave') });
    }
    if (id === 'sad') return; // 슬픈 아이 앞에서 "나는 기뻐!" 하지 않습니다
    ui.momo.happy(true);
    const faces = C.FEELINGS.filter((f) => ['happy', 'sad'].includes(f.id));
    await momoAsks(ui, {
      ask: ['q-me'], ko: '모모는 지금 기분이 어떨까요?', show: moodPicture(), right: 'happy', choices: feelings(faces).map((f) => ({ ...f, wrong: 'again-1' })),
      reply: () => ['me-happy'],
    });
    ui.momo.happy(false);
  },
  async animal(ui) {
    const pets = fresh(C.PETS, 3, (p) => `pet-${p.id}`);
    const animals = pets.map((p) => C.word(p.id));
    const show = questionPics('동물 친구들', ...animals.map((w) => w.art));
    const id = await momoAsks(ui, { ask: ['q-animal'], ko: '어떤 동물이 좋아요?', show, choices: pics(animals), reply: (x) => [`too-${x}`], give: true });
    const pet = C.PETS.find((p) => p.id === id), pic = C.word(id).art;
    const [next] = fresh([{ id: `size-${id}` }, { id: `what-${id}` }]);
    if (next.id.startsWith('size')) await momoAsks(ui, {
      ask: [`size-${id}`], ko: '클까요, 작을까요?', show: art(pic), right: pet.size,
      choices: C.SIZES.map((z) => ({ id: z.id, en: z.id, hear: z.hear, wrong: `z-${z.id}`, face: art(pic, z.id === 'small' ? 'tiny' : '', z.id === 'small' ? '작아요' : '커요') })),
      reply: () => [`sized-${id}`],
    });
    else await freely(ui, { ask: [`what-${id}`], ko: '어떤 소리를 낼까요? 흉내 내 봐요!', show: art(pic), reply: (heard) => [heard ? `wow-${id}` : `said-${id}`], act: 'jump' });
  },
  async trick(ui) {
    const actions = questionPics('뛰기, 춤추기, 날기', ...C.TRICKS.map((t) => t.art));
    const id = await momoAsks(ui, { ask: ['q-trick'], ko: '모모한테 뭘 시킬까요?', show: actions, choices: pics(C.TRICKS), reply: () => ['yes-1'], act: () => 'wave', give: true });
    const show = art(C.TRICKS.find((t) => t.id === id).art);
    let times = 1;
    await momoAsks(ui, {
      ask: ['q-times'], ko: '몇 번 할까요?', show, choices: digits(some([1, 2, 3, 4, 5], 3).sort()),
      perform: async (n) => { times = n; await repeat(ui, id, n); },
    });
    await momoAsks(ui, {
      ask: ['q-again'], ko: '또 할까요?', show, choices: yesNo(),
      perform: async (x) => {
        await say(`again-${x}`, ui.signal);
        if (x === 'yes') await repeat(ui, id, Math.min(5, times + 1)); else await ui.momo.act('stretch');
      },
    });
  },
};
async function repeat(ui, trick, n) { // 아이가 말한 만큼 세면서 하기
  for (let i = 1; i <= n; i++) {
    fx(trick === 'fly' ? 'whoosh' : 'boing');
    await Promise.all([say(`cnt-${i}`, ui.signal), ui.momo.act(`${trick}1`)]);
  }
}

// "너는?" 되묻기 ---------------------------------------------------------------
const BACK = {
  like: (ui, q) => {
    const momoLikes = q.act !== 'no';
    const w = C.word(q.food);
    return momoAsks(ui, {
      ask: ['about-you', `like-${w.id}`], again: `like-${w.id}`, ko: `너는? ${w.ko} 좋아해요?`, show: art(w.art), choices: yesNo(),
      reply: (id, heard) => (id === 'yes' ? [momoLikes ? 'me-too' : 'you-like-it'] : [momoLikes || !heard ? 'okay-no' : 'me-neither']), act: (id) => (id === 'yes' ? 'munch' : 'wave'),
    });
  },
  // 할 수 있는지 되묻거나, 몇 번 할지 정하게 합니다
  can: (ui, q) => (fresh([{ id: 'back-can' }, { id: 'back-times' }])[0].id === 'back-times' ? momoAsks(ui, {
    ask: ['q-times'], ko: '몇 번 할까요?', show: art(q.art), choices: digits([1, 2, 3]), perform: (n) => repeat(ui, q.id, n),
  }) : momoAsks(ui, {
    ask: ['about-you', `can-${q.id}`], again: `can-${q.id}`, ko: '너는? 할 수 있어요?', show: art(q.art), choices: yesNo(),
    reply: (id) => [id === 'yes' ? 'together' : 'try-together'], act: () => q.act,
  })),
  name: (ui) => askName(ui),
  how: (ui) => momoAsks(ui, { ask: ['about-you', 'q-how'], again: 'q-how', ko: '너는? 기분이 어때요?', show: moodPicture(), choices: feelings(some(C.FEELINGS, 3)), reply: (x) => [`feel-${x}`], act: (x) => C.FEELINGS.find((f) => f.id === x).act }),
  old: (ui) => momoAsks(ui, { ask: ['about-you', 'q-old'], again: 'q-old', ko: '너는? 몇 살이에요?', show: art('birthday-cake', '', '생일 케이크'), choices: digits(C.AGES), reply: (x) => [`old-${x}`] }),
  color: (ui) => momoAsks(ui, { ask: ['about-you', 'q-likecolor'], again: 'q-likecolor', ko: '너는? 무슨 색이 좋아요?', show: art('rainbow', '', '무지개'), choices: paints(some(C.COLORS, 3)), reply: (x) => [`likec-${x}`], act: () => 'dance' }),
  hide: (ui) => freely(ui, { ask: ['q-where'], ko: '이번엔 네가 숨어요! 어디 있어요?', show: art('see-no-evil-monkey', '', '눈을 가린 원숭이'), reply: () => ['found-you'], act: 'hide' }),
};
const askBack = (ui, q) => (q.food ? BACK.like : C.TRICKS.some((t) => t.id === q.id) ? BACK.can : BACK[q.id])(ui, q);

export async function play(root, { signal, home, finish }) {
  const crew = createCrew(root, signal, state.plays.talk % 2);
  const bar = topBar(7, home, crew.el), addStar = bar.add;
  let stars = 0;
  bar.add = () => { stars++; addStar(); };
  const momo = createMomo(signal);
  const mic = micButton();
  const bubble = h('div', { class: 'bubble' });
  const ko = h('p', { class: 'ko' });
  const tray = h('div', { class: 'tray' });
  root.append(bar.el, h('div', { class: 'scene talk' },
    h('div', { class: 'chat' }, momo.el, h('div', { class: 'says' }, bubble, state.set.korean && ko)),
    tray, h('div', { class: 'dock-mic' }, mic.el)));
  const ui = { bar, momo, mic, bubble, ko, tray, signal, star: true, asked: new Set(), crew, step: 0 };
  preload(['again-1', 'again-2', 'louder', 'your-turn', 'ask-me', 'show-me', 'about-you']);

  const met = crew.kid(0) || { get met() { return state.metName; } };
  if (!met.met && (mode() !== 'none' || auto())) await askName(ui);
  else await momoAsks(ui, MAKE[one(Object.keys(MAKE))]());

  const topics = Object.keys(TOPICS); // 할 때마다 다른 이야기
  await TOPICS[topics[state.topic++ % topics.length]](ui);
  while (stars < 4) { bar.add(); await wait(200, signal); } // 아이 대답에 따라 이야기가 일찍 끝나기도 합니다
  save();
  await chat(ui);

  for (let i = 0; i < (crew.duo ? 1 : 2); i++) {
    ui.star = false;
    const q = await kidAsks(ui);
    ui.star = true; // 묻고, 듣고, 되묻는 말에 답해야 별 하나
    ui.same = true; // 물어본 아이가 이어서 대답합니다
    await askBack(ui, q);
    if (!i && (auto() || mode() !== 'none')) await encore(root, C.sentence(`ask-${q.id}`), { signal, crew, at: ui.step }); // 모모 말고 다른 친구들에게도 물어봅니다
  }
  if (crew.duo) {
    const foods = fresh(C.ASKS.filter((q) => q.food && !ui.asked.has(q.id)), 2, (q) => `friend-${q.id}`);
    const first = await askFriend(ui, foods[0]);
    const second = await askFriend(ui, foods[1]);
    fx('star');
    bar.add();
    if (first && first === second) { fx('tada'); await Promise.all([say('yes-4', signal), momo.act('jump')]); }
  }
  await recall(root, { signal, crew });
  finish();
}

// 수다: 혼자면 네 번, 둘이면 두 번씩 이어서 주고받습니다
async function chat(ui) {
  const { momo, mic, tray, ko, signal, crew } = ui, line = createLine('line'), first = personal();
  for (let k = 0; k < (crew.duo ? 2 : 1); k++) {
    const kid = await nextKid(ui);
    await converse({ momo, mic, line, signal }, k ? { ...question(first.key), lead: ['about-you'] } : first, { turns: crew.duo ? 2 : 4, kid, show: (q) => {
      setBubble(ui, picture(q), line.el);
      ko.textContent = q.ko;
      const open = faces(q).map((c, i) => ({ id: c.id, el: h('button', { class: 'choice', style: { '--i': i } }, c.face) }));
      tray.replaceChildren(...open.map((c) => c.el));
      return open;
    } });
  }
  fx('star');
  ui.bar.add();
}
// 대답을 떠올리게 돕는 그림. 여기에 없는 말을 해도 알아듣습니다
function faces(q) {
  const list = shown(q), kind = q.answers?.[0];
  if (!kind) return [];
  if (q.ask.startsWith('size-')) return list.map((z) => ({ id: z.id, face: art(q.art, z.id === 'small' ? 'tiny' : '', z.id === 'small' ? '작아요' : '커요') }));
  if (typeof kind.id === 'number') return digits(list.map((x) => x.id).sort());
  return kind.hex ? paints(list) : pics(list);
}

// 친구에게 묻기: 한 아이가 "Do you like pizza?" 하고 물으면 다른 아이가 대답합니다. 대답에 따라 음식이 그 아이에게 가거나 모모가 먹습니다.
async function askFriend(ui, q) {
  const { momo, mic, tray, ko, signal, crew } = ui;
  const n = ui.step++, s = C.sentence(`ask-${q.id}`);
  tray.replaceChildren();
  ko.textContent = '';
  setBubble(ui);
  preload([s.id, 'you-like-it', 'okay-no', 'here-you-are']);
  await crew.turn(n);
  const line = createLine('line');
  line.set(s);
  const food = art(q.art), duet = crew.duet(n);
  setBubble(ui, duet, food, line.el);
  ko.textContent = `친구한테 물어봐요: ${q.ko}`;
  let prompt = [s.id];
  for (let i = 0; ; i++) {
    const r = await takeTurn({ kind: 'echo', mic, momo, answers: target(s), prompt, again: s.id, signal, onText: line.light, onPlay: line.sing, enough: (l) => whole(l, s, 0.99), question: s.en });
    if (r.changed) { prompt = ['your-turn']; i--; continue; }
    if (r.by === 'voice' && r.match) tried(s.id, !!r.match.guessed || whole(r.guesses || [], s), crew.kid(n));
    if (r.by !== 'voice' || r.blob || whole(r.guesses || [], s, full(crew.kid(n))) || i >= 1) break; // 낱말만 말했으면 질문을 끝까지 한 번 더
    prompt = [r.heard ? 'again-2' : 'louder', s.id];
  }
  line.full();
  fx('star');

  await crew.call(n + 1); // 이제 친구가 대답할 차례
  duet.classList.add('answer');
  bump(duet, 'hop');
  ko.textContent = '친구가 물어봤어요. 좋아해요?';
  const open = yesNo().map((c, i) => ({ ...c, el: h('button', { class: 'choice', style: { '--i': i } }, c.face) }));
  tray.replaceChildren(...open.map((c) => c.el));
  let id = null, misses = 0;
  prompt = [s.id];
  while (id == null) {
    const r = await takeTurn({ mic, momo, answers: open, choices: open, prompt, again: s.id, signal, question: s.en });
    if (r.changed) { prompt = ['your-turn']; continue; }
    id = r.by === 'tap' ? r.id : r.match?.id ?? null;
    const unclear = r.by !== 'voice' || r.blob;
    if (id == null && (++misses >= 2 || unclear)) {
      if (auto() || misses >= 4) id = 'quiet'; else tray.classList.add('pulse');
    }
    prompt = unclear ? ['show-me'] : [again(r.heard), s.id];
  }
  tray.classList.remove('pulse');
  for (const c of open) c.el.classList.toggle('dim', c.id !== id);
  if (id !== 'quiet') bump(open.find((c) => c.id === id).el, 'hop');
  crew.cheer();
  if (id === 'yes') {
    await say('you-like-it', signal);
    await crew.call(n); // 이제 물어본 아이가 건네줄 차례
    duet.classList.remove('answer');
    tray.replaceChildren();
    const give = C.sentence('here-you-are'), giveLine = createLine('line');
    line.el.replaceWith(giveLine.el);
    ko.textContent = give.ko;
    await lead({ mic, momo, line: giveLine, signal }, give, { kid: crew.kid(n), chances: 1 });
  }
  const to = id === 'yes' ? duet.lastElementChild : momo.el; // 좋아하면 친구에게, 아니면 모모 입으로
  const a = food.getBoundingClientRect(), b = to.getBoundingClientRect();
  food.style.zIndex = 9;
  const fly = food.animate([{}, { translate: `${b.left + b.width / 2 - a.left - a.width / 2}px ${b.top + b.height * 0.6 - a.top - a.height / 2}px`, scale: 0.15 }], { duration: calm() ? 1 : 600, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'forwards' });
  await Promise.all([id === 'yes' ? null : say('okay-no', signal), (async () => {
    await Promise.race([fly.finished, wait(900, signal)]);
    food.style.visibility = 'hidden';
    fx('munch');
    if (id === 'yes') bump(to, 'hop'); else await momo.act('munch');
  })()]);
  if (id === 'yes') await say(praise(), signal);
  await wait(300, signal);
  return id === 'quiet' ? null : id;
}

// 둘이 놀 때 차례를 넘깁니다. 지금 차례인 아이를 돌려줍니다.
async function nextKid(ui) {
  if (!ui.crew?.duo) return undefined;
  if (ui.same) { ui.same = false; return ui.crew.kid(ui.step - 1); }
  ui.tray.replaceChildren();
  ui.ko.textContent = '';
  setBubble(ui);
  await ui.crew.turn(ui.step);
  return ui.crew.kid(ui.step++);
}
const setBubble = (ui, ...kids) => {
  ui.bubble.replaceChildren(...kids.filter(Boolean));
  ui.bubble.classList.toggle('empty', !kids.some(Boolean));
  ui.bubble.classList.toggle('both', kids.filter(Boolean).length > 1);
  if (kids.some(Boolean)) bump(ui.bubble, 'arrive');
};
const cheer = async (ui, ids, act = 'jump') => {
  if (ui.star) { fx('star'); ui.bar.add(); ui.crew?.cheer(); }
  await Promise.all([say(ids, ui.signal), ui.momo.act(act)]);
};

// 낱말로 대답했으면 문장으로 한 번 더. 이미 문장으로 말했으면 그냥 지나갑니다.
async function inFull(ui, id, r, hit, kid) {
  const s = C.sentence(id), line = createLine('line');
  setBubble(ui, hit.face.cloneNode(true), line.el);
  ui.ko.textContent = s.ko;
  await lead({ ...ui, line }, s, { said: r.guesses, kid, choices: [{ id: 'next', el: hit.el }] });
}

// 정해진 답이 없는 말: 무슨 말이든 하면 됩니다
async function freely(ui, { ask, ko: hint, show, reply, act }) {
  const { momo, mic, tray, ko, signal } = ui;
  await nextKid(ui);
  setBubble(ui, show);
  ko.textContent = hint;
  tray.replaceChildren();
  let prompt = ask, heard = false;
  for (let i = 0; ; i++) {
    const r = await takeTurn({ mic, momo, prompt, again: ask.at(-1), signal });
    if (r.changed) { prompt = ['your-turn']; continue; }
    heard = !!(r.heard || r.blob);
    if (r.by !== 'voice' || r.heard || i >= 2) break;
    prompt = ['louder', ask.at(-1)];
  }
  await cheer(ui, reply(heard), act);
  await wait(250, signal);
}

async function askName(ui) {
  const kid = await nextKid(ui);
  await meet(ui, kid, kid && state.kids.find((k) => k !== kid).name);
  if (ui.star) { fx('star'); ui.bar.add(); }
  await wait(250, ui.signal);
}

// 잘 들었는지 자신이 없으면 되물어봅니다: "Do you like pizza?" → { yes | no }
async function isThis(ui, hit, clip) {
  const { momo, mic, tray, ko, signal } = ui;
  const before = [...tray.children], hint = ko.textContent;
  setBubble(ui, hit.face.cloneNode(true));
  ko.textContent = '이게 맞아요?';
  const open = yesNo().map((c, i) => ({ ...c, el: h('button', { class: 'choice', style: { '--i': i } }, c.face) }));
  tray.replaceChildren(...open.map((c) => c.el));
  let ok = true;
  for (let i = 0; i < 2; i++) {
    const r = await takeTurn({ mic, momo, answers: open, choices: open, prompt: [clip], again: clip, signal, question: textOf(clip) });
    if (r.changed) { i--; continue; }
    const id = r.by === 'tap' ? r.id : r.match?.id;
    if (id) { ok = id === 'yes'; bump(open.find((c) => c.id === id).el, 'hop'); break; }
    if (r.by !== 'voice') break;
  }
  tray.replaceChildren(...before);
  ko.textContent = hint;
  if (!ok) { setBubble(ui); await say('okay-no', signal); }
  return ok;
}

export async function momoAsks(ui, q) {
  const { momo, mic, tray, bubble, ko, signal } = ui;
  const kid = await nextKid(ui);
  setBubble(ui, q.show);
  asked(q.ask.at(-1)); // 수다에서 같은 질문을 또 하지 않게
  ko.textContent = q.ko;
  const easy = q.right != null && q.choices.length > 2 && !grows(kid); // 쉬운 단계는 둘 중에 고르기
  const drop = easy && one(q.choices.filter((c) => c.id !== q.right));
  let open = q.choices.filter((c) => c !== drop).map((c) => ({ ...c, el: h('button', { class: 'choice' }, c.face) }));
  tray.replaceChildren(...open.map((c) => c.el));
  open.forEach((c, i) => c.el.style.setProperty('--i', i));
  preload([...q.ask, ...open.map((c) => c.wrong).filter(Boolean)]);

  let prompt = q.ask, misses = 0, chats = 0, checked = false, heard = true;
  for (;;) {
    const r = await takeTurn({ mic, momo, answers: open, choices: open, prompt, again: q.again || q.ask, signal, question: textOf(q.ask), chat: chats < 2 });
    if (r.changed) { prompt = ['your-turn']; continue; }
    let id = r.by === 'tap' ? r.id : r.match?.id;
    if (id == null && r.reply) { chats++; await answerBack(ui, r.reply); prompt = [q.again || q.ask].flat(); continue; }
    // 큰 화면 놀이: 못 알아들어도 멈추지 않고 모모가 하나 골라 이어 갑니다
    // 네, 아니요로 답할 때는 하지 않은 말을 지어내지 않게 조용한 쪽(quiet, 보통 "아니요")으로
    if (id == null && auto() && (r.by !== 'voice' || r.blob || misses >= (r.heard ? 1 : 2))) { heard = false; id = q.right ?? (open.some((c) => c.id === 'yes') ? q.quiet || 'no' : one(open).id); }

    if (id == null) { // 말은 했는데 뭔지 모를 때: 한 번 더, 그다음엔 손으로 보여 달라고
      misses++;
      const show = r.blob || r.by === 'button' || misses >= 2;
      if (show) tray.classList.add('pulse');
      prompt = show ? ['show-me'] : [again(r.heard), ...q.ask];
      continue;
    }
    const hit = open.find((c) => c.id === id);
    if (q.check && !checked && r.by === 'voice' && r.match?.score < 0.95) { // 비슷하게만 들렸으면 확인하고, 아니라고 하면 다시 묻습니다
      checked = true;
      if (!await isThis(ui, hit, q.check(id))) { setBubble(ui, q.show); prompt = [q.again || q.ask].flat(); continue; }
    }
    if (q.right != null && id !== q.right) { // 다른 답: 그 이름을 알려 주고 하나 줄여 줍니다
      fx('no');
      if (q.learn) tried(q.learn, false, kid);
      bump(hit.el, 'shake');
      await say(hit.wrong, signal);
      hit.el.disabled = true;
      open = open.filter((c) => c !== hit);
      prompt = q.ask;
      continue;
    }
    tray.classList.remove('pulse');
    if (q.learn && r.match) tried(q.learn, true, kid);
    else if (q.learn && r.by === 'tap') tried(q.learn, true, kid);
    q.reveal?.(bubble);
    if (hit) { // 조용했으면(quiet) 아무것도 고르지 않은 그대로
      for (const c of open) c.el.classList.toggle('dim', c !== hit);
      bump(hit.el, 'hop');
    }
    if (q.give) setBubble(ui, hit.face.cloneNode(true));
    if (q.full) { fx('tap'); await inFull(ui, q.full(id), r, hit, kid); }
    if (q.perform) {
      fx('star');
      if (ui.star) ui.bar.add();
      await q.perform(id);
    } else await cheer(ui, q.reply(id, heard), q.act?.(id));
    q.after?.(id);
    await wait(300, signal);
    return id;
  }
}

async function kidAsks(ui) {
  const { momo, mic, tray, ko, signal } = ui;
  const kid = await nextKid(ui);
  const speech = createLine('line');
  speech.set({ en: 'Ask me!' });
  setBubble(ui, speech.el);
  ko.textContent = '이번에는 모모한테 물어보세요!';
  const left = C.ASKS.filter((q) => !ui.asked.has(q.id));
  const foods = left.filter((q) => q.food), acts = left.filter((q) => !q.food);
  const list = shuffle([...fresh(acts, 2, (q) => `ask-${q.id}`), ...fresh(foods, 1, (q) => `ask-${q.id}`)])
    .map((q) => ({ ...q, en: q.q, hear: q.keys, el: h('button', { class: 'choice ask' }, art(q.art, '', q.ko)) }));
  tray.replaceChildren(...list.map((q) => q.el));
  list.forEach((c, i) => c.el.style.setProperty('--i', i));
  preload(list.flatMap((q) => [`ask-${q.id}`, `ans-${q.id}`]));

  let chosen = null, prompt = ['ask-me'], misses = 0, chats = 0;
  const choose = (q) => { // 고르면 질문을 들려주고, 아이가 따라 물어봅니다
    chosen = q;
    list.forEach((x) => x.el.classList.toggle('picked', x === q));
    speech.set(C.sentence(`ask-${q.id}`));
    ko.textContent = q.ko;
    bump(q.el, 'hop');
  };
  if (auto()) { // 큰 화면 놀이에서는 모모 친구가 먼저 질문을 하나 들려줍니다
    await say('ask-me', signal);
    choose(one(list));
    prompt = [`ask-${chosen.id}`];
  }
  for (;;) {
    const r = await takeTurn({
      kind: chosen ? 'echo' : 'ask', mic, momo, answers: list, choices: list, prompt, signal,
      again: chosen ? `ask-${chosen.id}` : 'ask-me', needMic: !!chosen || mode() === 'hear',
      onText: speech.light, onPlay: speech.sing, enough: (l) => list.some((q) => whole(l, C.sentence(`ask-${q.id}`), 0.99)),
      question: 'Now you ask me!', chat: chats < 2,
    });
    if (r.by === 'tap') {
      choose(list.find((q) => q.id === r.id));
      prompt = [`ask-${chosen.id}`];
      continue;
    }
    if (r.changed) { prompt = chosen ? ['your-turn'] : ['ask-me']; continue; }
    // 그림에 없는 것을 물어봐도 대답합니다
    const own = r.reply ? C.ASKS.find((q) => `ans-${q.id}` === r.reply.id) : !r.match && r.guesses && C.ASKS.find((q) => whole(r.guesses, C.sentence(`ask-${q.id}`), 0.99));
    if (own) { chosen = own; tried(`ask-${own.id}`, true, kid); break; }
    if (r.reply) { chats++; await answerBack(ui, r.reply); prompt = chosen ? [`ask-${chosen.id}`] : ['ask-me']; continue; }
    if (r.match) { // 무엇을 묻고 싶은지 알았으면, 질문을 끝까지 말해 보게 이끕니다
      choose(list.find((q) => q.id === r.match.id));
      const s = C.sentence(`ask-${chosen.id}`);
      if (r.by !== 'voice' || r.blob) break;
      if (whole(r.guesses || [], s, full(kid))) tried(s.id, true, kid);
      else await lead({ mic, momo, line: speech, signal }, s, { kid, chances: 1 });
      break;
    }
    misses++;
    if (!chosen) { tray.classList.add('pulse'); prompt = ['show-me']; continue; }
    if (r.by === 'voice' && !r.match && !r.blob && (!r.heard || misses < 2) && misses < 4) {
      prompt = [again(r.heard), `ask-${chosen.id}`];
      continue;
    }
    break;
  }
  tray.classList.remove('pulse');
  if (!list.some((q) => q.id === chosen.id)) { // 그림에 없던 질문이면 그 그림을 보여 줍니다
    tray.replaceChildren(h('button', { class: 'choice ask picked' }, art(chosen.art, '', chosen.ko)));
    await wait(250, signal);
  }
  list.forEach((q) => { q.el.classList.toggle('picked', q === chosen); q.el.classList.toggle('dim', q !== chosen); });
  ko.textContent = chosen.ko;
  speech.set({ en: chosen.a });
  ui.asked.add(chosen.id);
  await cheer(ui, [`ans-${chosen.id}`], chosen.act);
  await wait(400, signal);
  return chosen;
}
