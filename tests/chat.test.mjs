// 꼬리를 무는 대화: 다음 질문이 아이 말과 이어지는지, 모두 녹음되어 있는지
import test from 'node:test';
import assert from 'node:assert/strict';
import cases from './chat-cases.json' with { type: 'json' };

const box = new Map();
globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) };
globalThis.matchMedia = () => ({ matches: false });
globalThis.location = { hostname: 'test' };
globalThis.document = { addEventListener() {}, body: { classList: { toggle() {} } } };
const { PERSONAL, askOn, asked, nextAfter, on, question, shown } = await import('../js/chat.js');
const { REPLIES, SENTENCES, SOUNDS, TRICKS, WORDS, clips, sentence } = await import('../js/content.js');
const recorded = new Map(clips().map((c) => [c.id, c.text]));
const ALL = [...new Set([...PERSONAL, 'q-trick', 'q-where', 'q-happy', 'q-sleepy', 'q-sad', ...WORDS.flatMap((w) => on(w.id)), ...WORDS.filter((w) => w.theme === 'food').flatMap((w) => [`q-yummy@${w.id}`, `q-share@${w.id}`]), ...SOUNDS.map((s) => `says-${s.id}`), ...TRICKS.map((t) => `can-${t.id}`)])];

test('모든 질문과 답이 녹음되어 있고, 이어지는 질문도 있는 질문이다', () => {
  for (const key of ALL) {
    const q = question(key), said = [null, ...(q.answers?.map((a) => a.id) || ['yes'])];
    assert.ok(q.ko && q.art, key);
    for (const id of [q.ask, ...said.flatMap((a) => q.reply(a)), ...(q.right != null ? q.answers.map((a) => q.wrong(a.id)) : [])]) assert.ok(recorded.has(id), `${key}: ${id}`);
    if (q.full) for (const a of q.answers) assert.ok(sentence(q.full(a.id)), key);
    for (const next of said.flatMap((a) => q.then?.(a) || [])) assert.ok(ALL.includes(next), `${key} → ${next}`);
    if (q.right != null) assert.ok(shown(q).some((a) => a.id === q.right), key); // 맞는 답은 꼭 보여 줍니다
    assert.ok(shown(q).length <= 3);
  }
});
test('딴 이야기를 받아 준 뒤에도 이어 갈 질문이 있다', () => {
  for (const reply of REPLIES) for (const key of ['q-eat', 'size-cat', 'like-pizza']) assert.ok(recorded.has(nextAfter({ q: question(key), reply })?.ask), reply.id);
});
test('여러 상황에서 엉뚱한 질문으로 이어지지 않는다', () => {
  const ids = new Map([...recorded].filter(([id]) => !/^(ask|play)-/.test(id)).map(([id, text]) => [text, id]));
  let tried = 0;
  for (const c of cases) {
    const about = (t) => WORDS.find((w) => t.includes(` ${w.en}`))?.id;
    const key = (text) => { const id = ids.get(text); return ['q-yummy', 'q-share'].includes(id) ? `${id}@${c.history.map((x) => about(x.momo)).filter(Boolean).at(-1) || 'pizza'}` : id; };
    if (['q-who', 'q-what'].includes(ids.get(c.question))) continue; // 맞히기 놀이에서만 하는 질문
    for (const x of c.history) asked(key(x.momo));
    asked(key(c.question));
    const q = question(key(c.question)), said = c.choice[0] ? q.answers.find((a) => a.en === c.answers[c.choice[0] - 1])?.id : c.answers.length || !c.reply.includes('none') ? null : 'yes';
    const reply = c.reply[0] === 'none' ? null : { id: c.reply[0] };
    for (let i = 0; i < 20; i++) {
      const next = nextAfter({ q, said, reply }).ask;
      assert.ok(next.startsWith('says-') || !c.bad.includes(next), `${c.name} → ${next}`); // 동물 이야기 뒤에 다른 동물 소리를 묻는 것은 괜찮아요
    }
    tried++;
  }
  assert.ok(tried > 30);
});
test('모모에게 되물으면 모모도 "너는?" 하고 묻는다', () => {
  const s = askOn(sentence('ask-like-milk'));
  assert.deepEqual([s.ask, s.lead], ['like-milk', ['about-you']]);
  assert.equal(askOn(sentence('ask-name')), null);
});
test('슬프거나 무서운 아이에게는 신나는 질문을 하지 않는다', () => {
  for (const id of ['sad-no', 'sad-yes']) for (let i = 0; i < 20; i++) assert.ok(['q-sad', 'q-animal', 'q-likecolor', 'q-eat'].includes(nextAfter({ q: question('can-jump'), reply: { id } }).ask));
});
test('문장에서 시작하는 질문도 모두 녹음되어 있다', () => {
  let n = 0;
  for (const s of SENTENCES) { const q = askOn(s); if (q) { n++; assert.ok(recorded.has(q.ask), s.id); } }
  assert.ok(n > 100);
});
