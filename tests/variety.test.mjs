import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';

const box = new Map();
globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) };
globalThis.matchMedia = () => ({ matches: false });
globalThis.location = { hostname: 'test' };
globalThis.document = { addEventListener() {}, body: { classList: { toggle() {} } } };
const { fresh, praise, again } = await import('../js/today.js');
const { askOn } = await import('../js/frame.js');
const C = await import('../js/content.js');

const recordings = new Map(C.clips().map(({ id, text }) => [id, text]));
const audio = new URL('../audio/', import.meta.url);
const pictures = new Set(readdirSync(new URL('../art/', import.meta.url)).map((name) => name.replace(/\.\w+$/, '')));
const files = new Set(readdirSync(audio, { withFileTypes: true }).filter((file) => file.isFile()).map((file) => file.name));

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
  abort animals answer aria-label art arrive auto away b back-can back-times balloon boing both bubble burp burst
  button card chat choice chosen click crew cry dance dance1 digit dim div dock dock-mic eaten empty en fly food
  forwards give go gone happy hear held hidden hide hop hug hungry img jump jump1 ko line likec- munch name next
  no none p question-pics paint pic picked plate pointercancel pointerdown pointermove pointerup pop pulse quiet replay reveal sad
  said- says shadow shake size size- sizes skip sky sleepy small span squish star stopped stretch table tada tap taps
  tiny tray voice wave waving-hand whoosh yes ask-
`.trim().split(/\s+/));

const words = (items) => items.map(({ id }) => id);
const foods = words(C.byTheme('food'));
const foodQuestions = words(C.ASKS.filter((q) => q.food));
const questions = words(C.ASKS);
const pets = words(C.PETS);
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
  'frame.js': {
    'ask-${t.id}': prefixed('ask', words(C.TRICKS)),
    'can-${trick.id}': prefixed('can', words(C.TRICKS)),
    'itc-${paint[1]}': prefixed('itc', picturedColors),
    'like-${food.food}': prefixed('like', foods),
    'q-color-${w.id}': [], // fresh의 기억 키
    'said-${pet.id}': prefixed('said', pets),
    'size-${pet.id}': prefixed('size', pets),
    'sized-${pet.id}': prefixed('sized', pets),
    'what-${pet.id}': prefixed('what', pets),
    'wow-${pet.id}': prefixed('wow', pets),
    'z-${pet.size}': prefixed('z', words(C.SIZES)),
    'z-${r.match.id}': prefixed('z', words(C.SIZES)),
  },
};

test('놀이 소스의 문장 ID와 템플릿마다 등록된 녹음 파일이 있다', () => {
  const sources = readdirSync(new URL('../js/games/', import.meta.url))
    .filter((file) => file.endsWith('.js')).map((file) => `games/${file}`);
  sources.push('frame.js', 'name.js');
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
      if (token.startsWith('`') && /^[a-z0-9-]*(?:\$\{[^}]+\}[a-z0-9-]*)+$/.test(value)) {
        found.add(value);
        if (!Object.hasOwn(expansions, value)) failures.add(`${at()} → 템플릿의 가능한 값을 등록해 주세요: ${token}`);
        else for (const id of expansions[value]) checkRecording(id, at(), failures);
      } else if (!token.startsWith('/') && /^[a-z][a-z0-9-]*$/.test(value)) {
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

test('이어 묻는 모든 질문에서 가능한 답과 침묵을 각각 받아 준다', (t) => {
  // 후보는 한 문장에 최대 세 가지입니다. 셔플의 앞 두 추첨을 모두 바꿔
  // 이미 물어본 질문들도 빠짐없이 골라 봅니다.
  let rolls = [];
  const draws = [0, 0.4, 0.8];
  t.mock.method(Math, 'random', () => rolls.shift() ?? 0);
  const seenQuestions = new Set();
  const failures = new Set();
  const claimsAnAnswer = /^\s*(?:yes|no)[!.?,]|\b(?:me too|me neither|good job|you (?:said|like|got it)|i heard you|that's right|you're right)\b/i;
  for (const s of C.SENTENCES) {
    const seen = new Set();
    for (let pass = 0; pass < 2; pass++) for (const first of draws) for (const second of draws) {
      rolls = [first, second];
      const q = askOn(s);
      if (!q || seen.has(q.ask)) continue;
      seen.add(q.ask);
      seenQuestions.add(q.ask);
      const at = `${s.id} → ${q.ask}`;
      checkRecording(q.ask, at, failures);
      for (const answer of [...(q.answers ? words(q.answers) : ['yes']), null]) {
        const reply = q.reply(answer);
        if (!Array.isArray(reply) || (answer !== null && !reply.length) || reply.some((id) => typeof id !== 'string' || !id)) {
          failures.add(`${at} (${answer}) → 대답 없음`);
          continue;
        }
        for (const id of reply) {
          checkRecording(id, `${at} (${answer})`, failures);
          const text = recordings.get(id);
          if (answer === null && claimsAnAnswer.test(text ?? '')) failures.add(`${q.ask} (침묵) → ${id}: ${text}`);
        }
      }
    }
  }
  assert.deepEqual([...seenQuestions].sort(), [
    ...prefixed('what', pets), ...prefixed('size', pets), ...prefixed('like', foods),
    ...prefixed('can', words(C.TRICKS)), 'q-color',
  ].sort());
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
