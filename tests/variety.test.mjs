import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { createSounds } from '../js/sounds.js';

const box = new Map();
globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) };
globalThis.matchMedia = () => ({ matches: false });
globalThis.location = { hostname: 'test' };
globalThis.document = { addEventListener() {}, body: { classList: { toggle() {} } } };
const { fresh, praise, again } = await import('../js/today.js');
const C = await import('../js/content.js');

const recordings = new Map(C.clips().map(({ id, text }) => [id, text]));
const audio = new URL('../audio/', import.meta.url);
const pictures = new Set(readdirSync(new URL('../art/', import.meta.url)).map((name) => name.replace(/\.\w+$/, '')));
const files = new Set(readdirSync(audio, { withFileTypes: true }).filter((file) => file.isFile()).map((file) => file.name));

// 실제 대화와 문장 흐름을 쓰고, 마이크 입력과 녹음 재생만 가짜로 바꿉니다.
const mockIO = `data:text/javascript,${encodeURIComponent(`
  export const responses = [], turns = [], played = [];
  export async function takeTurn(options) {
    turns.push(options);
    if (!responses.length) throw new Error('예정에 없던 듣기: ' + options.prompt.join(', '));
    return responses.shift();
  }
  export const patience = () => 3;
  export async function say(ids) { played.push(...[ids].flat()); }
  export function preload() {}
  export function fx() {}
  export function textOf(id) { return texts.get(id) || ''; }
  export const texts = new Map();
`)}`;
const { responses, turns, played, texts } = await import(mockIO);
for (const [id, line] of recordings) texts.set(id, line);
const chatURL = new URL('../js/chat.js', import.meta.url).href;
const frameURL = new URL('../js/frame.js', import.meta.url).href;
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if ([chatURL, frameURL].includes(context.parentURL) && ['./turn.js', './audio.js'].includes(specifier)) {
      return { url: mockIO, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
const { askOn, converse, follow, nextAfter, question } = await import(chatURL).finally(() => hooks.deregister());

function checkRecording(id, at, failures) {
  if (!recordings.get(id)?.trim()) failures.add(`${at} → content.js에 ${id} 없음`);
  const file = `${id}.mp3`;
  if (!files.has(file) || !statSync(new URL(file, audio)).size) failures.add(`${at} → audio/${file} 없음 또는 빈 파일`);
}

test('같은 날 여러 판에 걸쳐 모든 후보가 한 번씩 나온 뒤에야 되풀이한다', (t) => {
  t.mock.method(Math, 'random', () => 0.5);
  for (const key of [undefined, (value) => `custom-${value}`]) {
    const pool = C.PETS.map(({ id }) => key ? id : { id: `test-${id}` });
    const seen = new Set();
    for (const n of [2, 1, 3, 2]) {
      // 매 판마다 목록과 객체를 다시 만들어도 같은 후보로 기억해야 합니다.
      const round = key ? [...pool] : pool.map((item) => ({ ...item }));
      const picked = fresh(round, n, key);
      assert.equal(picked.length, n);
      for (const value of picked) {
        const id = key ? key(value) : value.id;
        assert.ok(pool.some((candidate) => (key ? key(candidate) : candidate.id) === id), id);
        if (seen.size < pool.length) assert.ok(!seen.has(id), `${id}가 한 바퀴 전에 다시 나왔어요`);
        seen.add(id);
      }
    }
    assert.equal(seen.size, pool.length);
  }
});

// 소리 ID처럼 생긴 낱말 중 UI, 이벤트, 상태, 효과음에 쓰이는 것들입니다.
const otherStrings = new Set(`
  abort animals ans- answer aria-label art arrive ask ask- auto away b back-can back-times balloon boing both bubble burp burst
  button card chat choice chosen click crew cry dance dance1 digit dim div dock dock-mic eaten empty en fly food
  forwards give go gone happy hear held hidden hide hop hug hungry img jump jump1 ko line like- likec- many- munch name next
  no none number p q question-pics paint pic picked plate pointercancel pointerdown pointermove pointerup pop pulse quiet replay reveal sad sad-
  said said- says says- shadow shake share size size- sizes skip sky sleepy small span squish star stopped stretch table tada tap taps
  tiny tray voice wave waving-hand what- whoosh yes yummy
  echo form input off pen submit text write
  animal ball big cheer color drops dye eat frozen function glow guess i laugh mirror paw seen spray surprise trick
`.trim().split(/\s+/));

const words = (items) => items.map(({ id }) => id);
const foods = words(C.byTheme('food'));
const foodQuestions = words(C.ASKS.filter((q) => q.food));
const questions = words(C.ASKS);
const pets = words(C.PETS);
const animals = words(C.byTheme('animals'));
const colors = words(C.COLORS);
const picturedColors = [...new Set(C.COLORED.map(([, id]) => id))];
const sounds = words(C.SOUNDS);
const letters = words(C.LETTERS);
const yesNo = words(C.YESNO);
const quantities = [1, 2, 3, 4, 5];
const moods = ['happy', 'sleepy', 'sad'];
const prefixed = (prefix, values) => values.map((value) => `${prefix}-${value}`);
const counted = (prefix, counts, items) => counts.flatMap((n) => prefixed(`${prefix}-${n}`, items));

// 각 소스의 템플릿을 실제로 대입할 수 있는 값으로 펼칩니다. 녹음 목록을 후보로 쓰지 않습니다.
const substitutions = {
  'games/feed.js': {
    'ans-${q.id}': prefixed('ans', foodQuestions),
    'ans-${taste(p.w).id}': prefixed('ans', foodQuestions),
    'ask-${q.id}': prefixed('ask', foodQuestions),
    'ask-${taste(p.w).id}': prefixed('ask', foodQuestions),
    'its-${w.id}': prefixed('its', foods),
    'its-${x.id}': prefixed('its', foods),
    'n-${x}-${w.id}': counted('n', [1, 2, 3, 4], words(C.FEED_COUNTABLE)),
    'w-${p.w.id}': prefixed('w', foods),
    'want-${n}-${w.id}': counted('want', [2, 3, 4], words(C.FEED_COUNTABLE)),
    'want-${w.id}': prefixed('want', foods),
    'want-${p.w.id}': prefixed('want', foods),
    'yum-${1 + Math.floor(Math.random() * 3)}': prefixed('yum', [1, 2, 3]),
  },
  'games/pals.js': {
    'its-${id}': prefixed('its', C.PALS),
    'w-${id}': prefixed('w', C.PALS),
  },
  'games/pop.js': {
    '${size}px': [], // CSS
    '${x}-${i}': [], // fresh의 기억 키
    'pop-color-${x.id}': [], // fresh의 기억 키
    'for-${L.id}': prefixed('for', letters),
    'its-${w.id}': prefixed('its', words(C.WORDS)),
    'likec-${id}': prefixed('likec', colors),
    'pop-${c.id}': prefixed('pop', colors),
    'pop-${id}': prefixed('pop', colors),
    'pop-l-${L.id}': prefixed('pop-l', letters),
    'says-${w.id}': prefixed('says', sounds),
  },
  'games/splash.js': {
    'want-${x.id}': prefixed('want', foods),
    'its-${x.id}': prefixed('its', words(C.WORDS)),
    'too-${x.id}': prefixed('too', pets),
    'itc-${x.id}': prefixed('itc', picturedColors),
    'likec-${x.id}': prefixed('likec', picturedColors),
    'ask-${x.id}': prefixed('ask', words(C.TRICKS)),
    'ans-${x.id}': prefixed('ans', words(C.TRICKS)),
    'can-${x.id}': prefixed('can', words(C.TRICKS)),
    'cnt-${i + 1}': prefixed('cnt', quantities),
    '${x.id}1': [], // 몸짓 ID
    'w-${w.id}': [], // fresh의 기억 키
  },
  'games/talk.js': {
    '${id}-${x}': moods.flatMap((id) => prefixed(id, yesNo)),
    '${trick}1': [], // 몸짓 ID
    'again-${x}': prefixed('again', yesNo),
    'ans-${chosen.id}': prefixed('ans', questions),
    'ans-${q.id}': prefixed('ans', questions),
    'ask-${chosen.id}': prefixed('ask', questions),
    'ask-${own.id}': prefixed('ask', questions),
    'ask-${q.id}': prefixed('ask', questions),
    'c-${c.id}': prefixed('c', colors),
    'can-${q.id}': prefixed('can', words(C.TRICKS)),
    'cnt-${i}': prefixed('cnt', quantities),
    'feel-${x}': prefixed('feel', words(C.FEELINGS)),
    'friend-${q.id}': [], // fresh의 기억 키
    'itc-${id}': prefixed('itc', picturedColors),
    'its-${w.id}': prefixed('its', words(C.WORDS)),
    'its-${x.id}': prefixed('its', words(C.WORDS)),
    'like-${id}': prefixed('like', foods),
    'like-${w.id}': prefixed('like', foods),
    'likec-${id}': prefixed('likec', picturedColors),
    'likec-${x}': prefixed('likec', colors),
    'many-${w.id}': prefixed('many', words(C.COUNTABLE)),
    'n-${n}-${w.id}': counted('n', quantities, words(C.COUNTABLE)),
    'n-${x}-${w.id}': counted('n', quantities, words(C.COUNTABLE)),
    'old-${x}': prefixed('old', C.AGES),
    'pet-${p.id}': [], // fresh의 기억 키
    'q-${id}': prefixed('q', moods),
    'said-${id}': prefixed('said', pets),
    'said-${s.id}': prefixed('said', sounds),
    'says-${s.id}': prefixed('says', sounds),
    'share-${id}': prefixed('share', yesNo),
    'size-${id}': prefixed('size', pets),
    'sized-${id}': prefixed('sized', pets),
    'too-${x}': prefixed('too', pets),
    'want-${id}': prefixed('want', foods),
    'what-${id}': prefixed('what', pets),
    'wow-${id}': prefixed('wow', pets),
    'yummy-${id}': prefixed('yummy', yesNo),
    'z-${z.id}': prefixed('z', words(C.SIZES)),
  },
  'chat.js': {
    '${id}-${a || \'no\'}': [...moods, 'share', 'yummy'].flatMap((id) => prefixed(id, yesNo)),
    'ans-${a}': prefixed('ans', words(C.TRICKS)),
    'c-${a}': prefixed('c', colors),
    'can-${a}': prefixed('can', words(C.TRICKS)),
    'cnt-${a}': prefixed('cnt', quantities),
    'feel-${a}': prefixed('feel', words(C.FEELINGS)),
    'itc-${c}': prefixed('itc', picturedColors),
    'its-${a}': prefixed('its', animals),
    'like-${a}': prefixed('like', foods),
    'like-${id}': prefixed('like', foods),
    'like-${s.word}': prefixed('like', foods),
    'likec-${a}': prefixed('likec', colors),
    'many-${id}': prefixed('many', words(C.COUNTABLE)),
    'n-${n}-${id}': counted('n', quantities, words(C.COUNTABLE)),
    'old-${a}': prefixed('old', C.AGES),
    'q-${a}': prefixed('q', moods),
    'q-color@${id}': ['q-color'],
    'q-share@${id}': ['q-share'],
    'q-yummy@${a}': ['q-yummy'],
    'q-yummy@${id}': ['q-yummy'],
    'said-${id}': prefixed('said', sounds),
    'says-${s.id}': prefixed('says', sounds),
    'size-${id}': prefixed('size', pets),
    'sized-${id}': prefixed('sized', pets),
    'too-${a}': prefixed('too', pets),
    'w-${a}': prefixed('w', animals),
    'want-${a}': prefixed('want', foods),
    'what-${id}': prefixed('what', pets),
    'wow-${id}': prefixed('wow', pets),
    'yummy-${a}': prefixed('yummy', yesNo),
    'z-${a}': prefixed('z', words(C.SIZES)),
    'z-${size}': prefixed('z', words(C.SIZES)),
  },
};

// 이야기 놀이(js/board.js)는 무대 소품 이름이 많아서, 이 놀이 문장의 머리말이 붙은 ID와 직접 말하는 자리만 봅니다
const PLAYS = ['day', 'race', 'hide', 'magic', 'make', 'shop', 'moves', 'wish', 'band', 'lion', 'guess'];
test('이야기 놀이가 말하는 문장마다 녹음이 있다', () => {
  const failures = new Set();
  for (const name of PLAYS) {
    const source = readFileSync(new URL(`../js/games/${name}.js`, import.meta.url), 'utf8').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '');
    const css = readFileSync(new URL(`../css/games/${name}.css`, import.meta.url), 'utf8'); // 무대 모양 이름은 뺍니다
    const ids = [...source.matchAll(/'((?:race|hide|magic|make|shop|moves|day|play|q|ask|say|its|want)-[a-z0-9-]+)'/g)].map((m) => m[1])
      .filter((id) => recordings.has(id) || !(pictures.has(id) || new RegExp(`\\.${id}(?![a-z0-9-])`).test(css) || new RegExp(`(?:cls: [^,}]*|ply\\(|pair\\([^\n]*, )'${id}'`).test(source)));
    ids.push(...[...source.matchAll(/\.(?:tell|speak)\(\[?((?:\s*'[a-z0-9-]+',?)+)/g)].flatMap((m) => [...m[1].matchAll(/'([a-z0-9-]+)'/g)].map((x) => x[1])));
    assert.ok(ids.length > 4, `${name}: 말하는 문장이 너무 적어요`);
    for (const id of new Set(ids)) checkRecording(id, `js/games/${name}.js`, failures);
    assert.doesNotMatch(source, /\bimport\s*\{[^}]*\n/, `${name}: import는 한 줄로`);
  }
  assert.deepEqual([...failures], []);
});

// 효과음은 js/sounds.js에서 그 자리에서 만듭니다. 없는 이름을 부르면 조용해질 뿐이라 여기서 잡습니다
const EFFECTS = new Set(createSounds({ sampleRate: 8000, currentTime: 0, createBuffer: (n, size) => ({ getChannelData: () => new Float32Array(size) }) }, {}).names());
test('부르는 효과음마다 소리가 있다', () => {
  const failures = [];
  const files = [...readdirSync(new URL('../js/games/', import.meta.url)).map((f) => `games/${f}`), ...readdirSync(new URL('../js/', import.meta.url)).filter((f) => f.endsWith('.js'))];
  let seen = 0;
  for (const file of files) {
    const source = readFileSync(new URL(`../js/${file}`, import.meta.url), 'utf8');
    for (const [, name] of source.matchAll(/\bfx\('([a-z]+)'/g)) { seen++; if (!EFFECTS.has(name)) failures.push(`js/${file} → ${name}`); }
  }
  assert.ok(seen > 60 && EFFECTS.size > 40);
  assert.deepEqual(failures, []);
});

test('놀이 소스의 문장 ID와 템플릿마다 등록된 녹음 파일이 있다', () => {
  const sources = readdirSync(new URL('../js/games/', import.meta.url))
    .filter((file) => file.endsWith('.js') && !PLAYS.includes(file.slice(0, -3))).map((file) => `games/${file}`);
  sources.push('frame.js', 'chat.js', 'name.js');
  const failures = new Set();
  for (const file of sources) {
    const source = readFileSync(new URL(`../js/${file}`, import.meta.url), 'utf8');
    // 주석을 먼저 건너뛰고, 문자열과 ID 형태의 템플릿을 읽습니다.
    const tokens = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`[^`]*`/g;
    const expansions = substitutions[file] ?? {};
    const found = new Set();
    for (const { 0: token, index } of source.matchAll(tokens)) {
      const value = token.slice(1, -1);
      const at = () => `js/${file}:${source.slice(0, index).split('\n').length}`;
      if (token.startsWith('`') && /^[a-z0-9@-]*(?:\$\{[^}]+\}[a-z0-9@-]*)+$/.test(value)) {
        found.add(value);
        if (!Object.hasOwn(expansions, value)) { if (!/^\$\{[^}]+\}(px|deg|s)$/.test(value)) failures.add(`${at()} → 템플릿의 가능한 값을 등록해 주세요: ${token}`); } // 길이, 각도, 시간은 소리가 아닙니다
        else for (const id of expansions[value]) checkRecording(id, at(), failures);
      } else if (!token.startsWith('/') && /^[a-z][a-z0-9-]*$/.test(value)) {
        if (EFFECTS.has(value) && /\bfx\([^;\n]*$/.test(source.slice(source.lastIndexOf('\n', index) + 1, index))) continue; // 효과음 이름
        const directClip = /\b(?:say|sentence|textOf|preload)\(\s*\[?\s*$/.test(source.slice(Math.max(0, index - 60), index));
        if (directClip || !(otherStrings.has(value) || pictures.has(value))) checkRecording(value, at(), failures);
      }
    }
    for (const template of Object.keys(expansions)) {
      if (!found.has(template)) failures.add(`js/${file} → 소스에서 찾지 못한 템플릿: ${template}`);
    }
  }
  // s.id, s.reply와 공통 격려 함수가 돌려주는 ID도 재생됩니다.
  for (const s of C.SENTENCES) {
    for (const id of [s.id, ...(s.reply ?? [])]) checkRecording(id, `SENTENCES/${s.id}`, failures);
  }
  for (const [pick, count] of [[praise, 5], [() => again(true), 2], [() => again(true, true), 3], [() => again(false), 2]]) {
    for (let i = 0; i < count; i++) checkRecording(pick(), 'js/today.js', failures);
  }
  assert.deepEqual([...failures], []);
});

const coloredWords = C.WORDS.filter((w) => C.COLORED.some(([art]) => art === w.art));
const questionCases = [
  [prefixed('like', foods), yesNo],
  [prefixed('what', pets), ['yes']],
  [prefixed('size', pets), words(C.SIZES)],
  [prefixed('says', sounds), animals],
  [prefixed('many', words(C.COUNTABLE)), quantities],
  [prefixed('can', words(C.TRICKS)), yesNo],
  [['q-how'], words(C.FEELINGS)],
  [prefixed('q', moods), yesNo],
  [['q-eat'], foods],
  [foods.flatMap((id) => [`q-yummy@${id}`, `q-share@${id}`]), yesNo],
  [['q-animal'], animals],
  [['q-likecolor', ...coloredWords.map(({ id }) => `q-color@${id}`)], colors],
  [['q-old'], C.AGES],
  [['q-trick'], words(C.TRICKS)],
  [['q-where'], null],
].flatMap(([keys, ids]) => keys.map((key) => ({ key, ids })));

test('문장에서 시작할 수 있는 질문을 빠짐없이 고르고 녹음을 확인한다', (t) => {
  let roll = 0;
  t.mock.method(Math, 'random', () => roll);
  const seenQuestions = new Set();
  const failures = new Set();
  for (const s of C.SENTENCES) {
    for (let i = 0; i < 12; i++) {
      // 후보가 1~4개인 목록에서 모든 위치를 한 번 이상 고릅니다.
      roll = (i + 0.5) / 12;
      const q = askOn(s);
      if (!q) continue;
      seenQuestions.add(q.key);
      for (const id of [q.ask, ...(q.lead ?? [])]) checkRecording(id, `${s.id} → ${q.key}`, failures);
    }
  }
  assert.deepEqual([...seenQuestions].sort(), [
    ...prefixed('what', pets), ...prefixed('size', pets), ...prefixed('like', foods),
    ...prefixed('can', words(C.TRICKS)), ...prefixed('many', words(C.COUNTABLE)),
    ...coloredWords.map(({ id }) => `q-color@${id}`), 'q-how', 'q-old', 'q-likecolor',
  ].sort());
  assert.deepEqual([...failures], []);
});

const silence = { by: 'voice', heard: false };
const unknown = { by: 'voice', heard: true, text: 'zibble', guesses: ['zibble'] };
const voice = (id) => ({ by: 'voice', heard: true, match: { id } });

function script(...input) {
  responses.splice(0, responses.length, ...input);
  turns.length = played.length = 0;
  const acts = [];
  return { acts, ui: { signal: new AbortController().signal, momo: { act: (id) => acts.push(id) } } };
}

async function playQuestion(q, ...input) {
  const { ui, acts } = script(...input);
  const result = await follow(ui, q);
  assert.equal(responses.length, 0, `${q.key} → 예정한 듣기 횟수`);
  assert.deepEqual(turns[0].prompt, [...(q.lead ?? []), q.ask], q.key);
  assert.equal(turns[0].chat, true, q.key);
  return { result, prompts: turns.map(({ prompt }) => prompt), audio: [...played], acts };
}

function checkReply(ids, at, failures, { required = true, neutral = false } = {}) {
  const claimsAnAnswer = /^\s*(?:yes|no)[!.?,]|\b(?:me too|me neither|good job|you (?:said|like|got it)|i heard you|that's right|you're right)\b/i;
  if (required && !ids.length) failures.add(`${at} → 대답 없음`);
  for (const id of ids) {
    checkRecording(id, at, failures);
    const line = recordings.get(id) ?? '';
    if (neutral && claimsAnAnswer.test(line)) failures.add(`${at} → ${id}: ${line}`);
  }
}

test('모든 대화 질문이 가능한 답, 침묵, 딴 이야기, 못 알아들은 말을 받아 준다', async (t) => {
  let roll = 0;
  t.mock.method(Math, 'random', () => roll);
  const keys = new Set(questionCases.map(({ key }) => key));
  const sideReply = C.REPLIES.find(({ id }) => id === 'hello');
  assert.ok(sideReply);
  const failures = new Set();
  for (const { key, ids } of questionCases) {
    // 개수 질문은 화면에 나올 수 있는 개수를 모두 확인합니다.
    for (const n of key.startsWith('many-') ? quantities : [1]) {
      roll = (n - 0.5) / quantities.length;
      const q = question(key);
      const at = q.n ? `${key} (${q.n}개)` : key;
      assert.deepEqual(q.answers ? words(q.answers) : null, ids, at);
      assert.equal(q.n ?? n, n, at);
      checkRecording(q.ask, at, failures);
      for (const id of [...(ids ?? ['yes']), null]) {
        const label = `${at} (${id ?? '침묵'})`;
        const replyIds = q.reply(id);
        assert.ok(Array.isArray(replyIds) && replyIds.every((clip) => typeof clip === 'string' && clip), label);
        const wrong = id != null && q.right != null && id !== q.right;
        const heard = ids ? voice(id) : { by: 'voice', heard: true, text: 'hello' };
        const input = id == null ? [silence, silence] : wrong ? [heard, heard] : [heard];
        const run = await playQuestion(q, ...input);
        assert.deepEqual(run.result, { q, said: id, reply: null, about: null, quiet: id == null }, label);
        if (wrong) {
          assert.deepEqual(run.prompts[1], [q.ask], label);
          assert.equal(run.audio[0], q.wrong(id), label);
          const corrected = await playQuestion(q, heard, voice(q.right));
          assert.equal(corrected.result.said, q.right, label);
          assert.deepEqual(corrected.prompts[1], [q.ask], label);
          checkReply(corrected.audio.slice(1), `${label} → ${q.right}`, failures);
        }
        const sad = key === 'q-how' && id === 'sad';
        checkReply(run.audio.slice(wrong ? 1 : 0), label, failures, { required: id != null && !sad, neutral: id == null });
        if (wrong) checkRecording(run.audio[0], label, failures);
        if (id == null) assert.ok(['louder', 'your-turn'].includes(run.prompts[1][0]) && run.prompts[1][1] === q.ask, label);
        assert.deepEqual(run.acts, [q.act(id)], label);
        const next = q.then?.(id) ?? [];
        assert.ok(next.every((candidate) => keys.has(candidate)), `${label} → ${next.join(', ')}`);
        if (sad) assert.ok(next.includes('q-sad'), label); // 바로 안아 줄지 묻습니다.
      }

      const side = await playQuestion(q, { ...unknown, reply: sideReply, about: 'train' });
      assert.deepEqual(side.result, { q, said: null, reply: sideReply, about: 'train' }, at);
      assert.deepEqual(side.audio, [sideReply.id], at);
      assert.deepEqual(side.acts, [sideReply.act], at);
      checkReply(side.audio, `${at} (딴 이야기)`, failures);

      // 자유 질문은 정해진 낱말 없이도 말소리만 들리면 받아 줍니다.
      const fixed = ids && !q.free;
      const missed = await playQuestion(q, ...(fixed ? [unknown, unknown] : [unknown]));
      assert.deepEqual(missed.result, { q, said: ids ? null : 'yes', reply: null, about: null, quiet: false }, at);
      if (fixed) {
        assert.ok(['again-1', 'again-2'].includes(missed.prompts[1][0]) && missed.prompts[1][1] === q.ask, at);
        assert.deepEqual(missed.audio, ['nice-2'], at);
      }
      checkReply(missed.audio, `${at} (못 알아들은 말)`, failures, { neutral: !!ids });
    }
  }
  assert.deepEqual([...failures], []);
});

test('converse는 다음 질문이 있어도 지정한 횟수만 묻는다', async (t) => {
  t.mock.method(Math, 'random', () => 0);
  for (const [limit, count] of [[0, 0], [1, 1], [undefined, 2], [4, 4]]) {
    const { ui } = script(...Array.from({ length: count }, () => ({ by: 'auto' })));
    const asked = [];
    const choices = [];
    await converse(ui, question('q-old'), { turns: limit, show(q) { asked.push(q); return choices; } });
    assert.equal(asked.length, count);
    assert.equal(turns.length, count);
    assert.equal(responses.length, 0);
    for (const [i, q] of asked.entries()) {
      assert.equal(turns[i].prompt.at(-1), q.ask);
      assert.equal(turns[i].choices, choices);
      if (i) assert.notEqual(q.ask, asked[i - 1].ask);
    }
    if (count) assert.ok(nextAfter({ q: asked.at(-1) }), '계속 물을 수 있어도 설정한 횟수에서 끝나요');
  }
});

test('딴 이야기로 주제가 바뀌어도 같은 녹음 질문을 잇따라 하지 않는다', async (t) => {
  t.mock.method(Math, 'random', () => 0);
  const reply = C.REPLIES.find(({ id }) => id === 'its-bear');
  assert.ok(reply);
  const { ui } = script({ by: 'voice', heard: true, text: 'a bear', reply, about: 'bear' }, { by: 'auto' });
  const asked = [];
  await converse(ui, question('q-color@tree'), { turns: 2, show(q) { asked.push(q.key); } });
  assert.equal(asked.length, 2);
  assert.notEqual(turns[0].prompt.at(-1), turns[1].prompt.at(-1), asked.join(' → '));
});

test('마지막 질문에서도 슬프다는 대답을 받아 준다', async () => {
  const { ui, acts } = script(voice('sad'), voice('yes'));
  await converse(ui, question('q-how'), { turns: 1 });
  assert.deepEqual(turns.map(({ again }) => again), ['q-how', 'q-sad']); // 안아 줄지 묻고 끝냅니다
  assert.ok(played.length > 0 || acts.includes('hug'), 'q-how → sad: 마지막 차례에 말을 받아 주거나 안아 주어야 해요');
  const failures = new Set();
  checkReply(played, 'q-how (마지막 차례에 sad)', failures, { required: false });
  assert.deepEqual([...failures], []);
});

test('Claude의 대답 목록은 ID와 대사가 겹치지 않고 모두 녹음되어 있다', () => {
  assert.ok(C.REPLIES.length > 0);
  const ids = new Set();
  const texts = new Set();
  const failures = new Set();
  for (const { id, text } of C.REPLIES) {
    if (ids.has(id)) failures.add(`중복 ID: ${id}`);
    ids.add(id);
    const normalized = text?.toLowerCase().replace(/[’‘]/g, "'").trim().replace(/\s+/g, ' ');
    if (!normalized || texts.has(normalized)) failures.add(`비어 있거나 중복된 대사: ${id}`);
    texts.add(normalized);
    checkRecording(id, 'REPLIES', failures);
  }
  assert.deepEqual([...failures], []);
});
