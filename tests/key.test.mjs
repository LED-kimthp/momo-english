// 브라우저에 넣은 키: 가짜 저장소와 가짜 Claude로 점검합니다 (진짜 키도 요금도 쓰지 않음)
import test from 'node:test';
import assert from 'node:assert/strict';

const box = new Map();
globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) };
globalThis.matchMedia = () => ({ matches: false });
globalThis.location = { hostname: 'example.test' };
let calls = [], next;
globalThis.fetch = async (url, o = {}) => { calls.push({ url, ...o }); return next(url, o); };
const reply = (status, body = {}) => async () => ({ ok: status === 200, status, json: async () => body });
const claude = (text, stop_reason = 'end_turn') => reply(200, { stop_reason, content: [{ type: 'text', text }], usage: { input_tokens: 1000, output_tokens: 10 } });

const H = await import('../js/helper.js');
const { state } = await import('../js/store.js');
const KEY = `sk-ant-${'TESTONLY'.repeat(4)}`;
const words = [{ id: 'cat', en: 'cat' }, { id: 'rabbit', en: 'rabbit' }];

test('키가 없으면 아무것도 보내지 않는다', async () => {
  calls = [];
  assert.equal((await H.findHelper()).on, false);
  assert.deepEqual(await H.understand(['lab bit'], words), { match: null, reply: null, about: null });
  assert.equal(calls.length, 0);
});
test('모양이 다르거나 거절된 키, 인터넷이 끊긴 때에는 저장하지 않는다', async () => {
  calls = [];
  assert.equal(await H.saveKey('hello'), 'shape');
  assert.equal(await H.saveKey('https://led-kimthp.github.io/momo-english/key.html'), 'link');
  assert.equal(await H.saveKey('  '), 'empty');
  assert.equal(await H.saveKey('sk-ant-api03-abc...wxyz'), 'cut');
  assert.equal(await H.saveKey('sk-proj-abcdefghijklmnopqrstuvwxyz'), 'other');
  assert.equal(calls.length, 0);
  next = reply(401);
  assert.equal(await H.saveKey(KEY), 'refused');
  next = reply(400);
  assert.equal(await H.saveKey(KEY), 'scope');
  next = async () => { throw new TypeError('offline'); };
  assert.equal(await H.saveKey(KEY), 'offline');
  assert.equal(H.hasHelper(), false);
  assert.ok(![...box.values()].some((v) => v.includes('TESTONLY')));
});
test('맞는 키는 이 브라우저에만 저장하고 Anthropic에만 보낸다', async () => {
  calls = []; next = reply(200);
  assert.equal(await H.saveKey(`  ${KEY}\n`), 'ok');
  assert.ok(H.hasHelper() && H.ownKey());
  assert.ok(!JSON.stringify(state).includes('TESTONLY'));
  state.kids[0].name = '비밀이름';
  next = claude('{"choice":2,"reply":0}');
  assert.deepEqual(await H.understand(['lab bit'], words, { question: 'What is it?' }), { match: { id: 'rabbit', score: 0.7, guessed: true }, reply: null, about: null });
  next = claude('{"choice":0,"reply":1}');
  assert.ok((await H.understand(['can you dance'], words, { chat: true })).reply.id);
  next = claude('첫째 아이는 잘했어요.');
  assert.equal(await H.report([{ label: '첫째 아이', words: [] }]), '첫째 아이는 잘했어요.');
  for (const c of calls) {
    assert.ok(c.url.startsWith('https://api.anthropic.com/v1/'));
    assert.equal(c.headers['x-api-key'], KEY);
    assert.ok(!c.url.includes('sk-ant') && !String(c.body).includes('TESTONLY') && !String(c.body).includes('비밀이름'));
  }
  const used = await H.findHelper();
  assert.equal(used.calls, 3);
  assert.ok(used.dollars > 0 && used.dollars < 0.001);
});
test('거절, 이상한 답, 오류에도 놀이는 이어진다', async () => {
  const none = { match: null, reply: null, about: null };
  for (const n of [claude('{"choice":1', 'max_tokens'), claude('', 'refusal'), claude('엉뚱한 글'), claude('{"choice":9,"reply":999}'), reply(500), reply(429), async () => { throw new Error('끊김'); }]) {
    next = n;
    assert.deepEqual(await H.understand(['lab bit'], words, { chat: true }), none);
  }
});
test('끄면 보내지 않고, 키가 막히면 더 부르지 않고, 지우면 남지 않는다', async () => {
  state.set.helper = false; calls = [];
  await H.understand(['lab bit'], words);
  assert.equal(calls.length, 0);
  state.set.helper = true; next = reply(401);
  await H.understand(['lab bit'], words);
  assert.equal(H.hasHelper(), false);
  await H.understand(['lab bit'], words);
  assert.equal(calls.length, 1);
  next = reply(200);
  assert.equal(await H.saveKey(KEY), 'ok');
  H.forgetKey();
  assert.equal(H.hasHelper(), false);
  assert.ok(![...box.values()].some((v) => v.includes('TESTONLY')));
});
test('하루에 정한 횟수를 넘으면 부르지 않는다', async () => {
  next = reply(200); await H.saveKey(KEY);
  const d = new Date().toLocaleDateString('sv-SE');
  box.set('momo-english-usage', JSON.stringify({ month: d.slice(0, 7), calls: 600, in: 0, out: 0, day: d, dayCalls: 600 }));
  calls = [];
  await H.understand(['lab bit'], words);
  assert.equal(calls.length, 0);
});
