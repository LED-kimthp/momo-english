// 온라인 연결: 가짜 Claude와 가짜 저장소로 점검합니다 (진짜 키도 요금도 쓰지 않음)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const HOME = 'https://led-kimthp.github.io', AT = 'https://alluyuuliogbkvrwagrl.supabase.co/functions/v1/momo-helper';
const ENV = { ANTHROPIC_API_KEY: 'TESTONLY-key', SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'TESTONLY-role' };
const used = { understand: 0, report: 0, in: 0, out: 0 };
const gate = { locked: false, setup: 'ab12cd34', salt: null, pass: null, wrong: 0 }; // server/momo.sql의 momo_gate 흉내
let toClaude = [], toStore = [], claude, storeUp = true, live = true;
const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
const says = (text, stop_reason = 'end_turn') => () => json({ stop_reason, content: [{ type: 'text', text }], usage: { input_tokens: 1000, output_tokens: 10 } });

// 묶은 파일을 그대로 돌려 봅니다
let serve;
globalThis.Deno = { serve: (fn) => { serve = fn; }, env: { get: (n) => ENV[n] } };
fs.mkdirSync(new URL('../node_modules/.momo/', import.meta.url), { recursive: true });
const copy = new URL('../node_modules/.momo/online.mjs', import.meta.url);
fs.copyFileSync(new URL('../server/momo-helper.ts', import.meta.url), copy);
await import(copy);

globalThis.fetch = async (url, o = {}) => {
  url = String(url);
  if (url === AT) { if (!live) throw new TypeError('offline'); return serve(new Request(url, { ...o, headers: { ...o.headers, origin: HOME } })); }
  if (url.startsWith('https://db.test/rest/v1/rpc/')) {
    const name = url.split('/').pop(), a = JSON.parse(o.body);
    toStore.push(o.body);
    assert.equal(o.headers.authorization, 'Bearer TESTONLY-role');
    if (!storeUp) return json({}, 500);
    const open = !gate.locked || (gate.pass !== null && a.given === gate.pass);
    if (name === 'momo_door') return json({ locked: gate.locked, ready: gate.pass !== null, salt: gate.salt, shut: gate.wrong >= 10 });
    if (name === 'momo_enter') {
      if (gate.wrong >= 10) return json('wait');
      if (!a.code && gate.pass !== null && a.given === gate.pass) { gate.wrong = 0; return json('ok'); }
      if (a.code && gate.setup === a.code) { Object.assign(gate, { setup: null, salt: a.new_salt, pass: a.given, wrong: 0 }); return json('ok'); }
      gate.wrong++;
      return json('wrong');
    }
    if (name === 'momo_month' && !open) return json(null);
    if (name === 'momo_take') return json(open && used[a.kind] < a.most && !!++used[a.kind]);
    if (name === 'momo_spent') { used.in += a.tokens_in; used.out += a.tokens_out; return new Response(null, { status: 204 }); }
    return json({ calls: used.understand + used.report, in: used.in, out: used.out });
  }
  assert.equal(url, 'https://api.anthropic.com/v1/messages');
  assert.equal(o.headers['x-api-key'], 'TESTONLY-key');
  toClaude.push(JSON.parse(o.body));
  return claude();
};
const box = new Map();
globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) };
globalThis.matchMedia = () => ({ matches: false });
globalThis.location = { hostname: 'led-kimthp.github.io' };
const H = await import('../js/helper.js');
const { state } = await import('../js/store.js');
const words = [{ id: 'cat', en: 'cat' }, { id: 'rabbit', en: 'rabbit' }];
const none = { match: null, reply: null, about: null };
const post = (body, headers = { origin: HOME }, method = 'POST') => serve(new Request(AT, { method, headers, body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined }));

test('문이 열려 있으면 비밀번호 없이 바로 쓰고, 하루 횟수는 그대로 지킨다', async () => {
  assert.equal(await H.needsPass(H.findHelper()), '');
  assert.ok(H.viaOnline() && !H.byPass());
  claude = says('{"choice":2,"reply":0}');
  assert.equal((await H.understand(['lab bit'], words)).match.id, 'rabbit');
  assert.equal(used.understand, 1);
  used.understand = 600; toClaude = [];
  assert.deepEqual(await H.understand(['lab bit'], words), none);
  assert.equal(toClaude.length, 0);
  Object.assign(used, { understand: 0, report: 0, in: 0, out: 0 });
});
test('문을 잠그면 비밀번호를 정하기 전에는 닫혀 있고, 설정 번호가 있어야 정할 수 있다', async () => {
  gate.locked = true;
  assert.equal(await H.needsPass(H.findHelper()), 'new');
  assert.ok(!H.hasHelper());
  assert.equal(await H.openDoor('4829'), 'new');
  assert.equal(await H.openDoor('4829', 'zzzz'), 'wrong');
  assert.equal(await H.openDoor('4829', 'ab12cd34'), 'ok');
  assert.ok(H.viaOnline());
  assert.equal(await H.needsPass(H.findHelper()), ''); // 이 기기에서는 다시 묻지 않습니다
  assert.equal(await H.openDoor('1111', 'ab12cd34'), 'wrong'); // 설정 번호는 한 번만
});
test('비밀번호는 어디에도 그대로 남지 않는다', () => {
  assert.ok(![toStore.join(), JSON.stringify([...box]), JSON.stringify(gate)].join().includes('"4829"'));
  const token = box.get('momo-english-pass');
  assert.match(token, /^[0-9a-f]{64}$/);
  assert.ok(!JSON.stringify(gate).includes(token) && !toStore.join().includes(token)); // 저장소를 봐도 들어올 수 없습니다
});
test('다른 기기는 비밀번호를 넣어야 하고, 모르면 Claude를 쓸 수 없다', async () => {
  const token = box.get('momo-english-pass');
  H.leaveDoor(); toClaude = [];
  assert.equal(await H.needsPass(H.findHelper()), 'shut');
  assert.deepEqual(await H.understand(['lab bit'], words), none);
  for (const pass of [undefined, '', 'x', 'a'.repeat(64), gate.pass]) assert.equal(await (await post({ ask: 'understand', heard: ['cat'], answers: ['cat'], pass })).json().then((x) => x.index), null);
  assert.equal(toClaude.length, 0);
  for (const b of [{ ask: 'open' }, { ask: 'open', password: '123' }, { ask: 'open', password: '12345' }, { ask: 'open', password: 'abcd' }, { ask: 'set', password: '4829' }]) assert.equal((await post(b)).status, 400);
  assert.equal(await H.openDoor('0000'), 'wrong');
  assert.equal(await H.openDoor('4829'), 'ok');
  assert.equal(box.get('momo-english-pass'), token);
});
test('열 번 틀리면 맞는 비밀번호도 잠시 받지 않는다. 이미 들어온 기기는 계속 쓴다', async () => {
  for (let i = 0; i < 10; i++) assert.equal((await (await post({ ask: 'open', password: `100${i}` })).json()).said, 'wrong');
  assert.equal((await (await post({ ask: 'open', password: '4829' })).json()).said, 'wait');
  assert.equal((await H.findHelper()).on, true);
  gate.wrong = 0;
});
test('비밀번호로 들어온 기기에서는 켜지고, 키는 화면에 오지 않는다', async () => {
  const s = await H.findHelper();
  assert.equal(s.on, true);
  assert.ok(H.hasHelper() && H.viaOnline() && !H.ownKey());
  assert.ok(!JSON.stringify(s).includes('TESTONLY'));
  claude = says('{"choice":2,"reply":0}');
  assert.deepEqual(await H.understand(['lab bit'], words, { question: 'What is it?' }), { match: { id: 'rabbit', score: 0.7, guessed: true }, reply: null, about: null });
  claude = says('{"choice":0,"reply":1}');
  assert.ok((await H.understand(['can you dance'], words, { chat: true })).reply.id);
  claude = says('첫째 아이는 잘했어요.');
  assert.equal(await H.report([{ label: '첫째 아이', name: '비밀이름', words: [{ word: 'cat', tried: 2, understood: 1 }] }]), '첫째 아이는 잘했어요.');
  assert.ok(!JSON.stringify(toClaude).includes('비밀이름'));
  assert.equal((await H.findHelper()).calls, 3);
  assert.ok(used.in === 3000 && used.out === 30);
});
test('아이가 한 말은 저장소로 가지 않는다', () => {
  assert.ok(toStore.length > 3);
  assert.ok(!/lab bit|dance|cat|아이/.test(toStore.join()));
});
test('다른 곳에서 온 부탁과 모양이 다른 부탁은 Claude에게 가지 않는다', async () => {
  toClaude = [];
  const good = { ask: 'understand', heard: ['cat'], answers: ['cat'] };
  assert.equal((await post(good, {})).status, 403);
  assert.equal((await post(good, { origin: 'https://example.com' })).status, 403);
  assert.equal((await post(good, { origin: HOME }, 'GET')).status, 405);
  for (const b of ['', '[', 'null', {}, { ask: 'chat', text: 'hi' }, { ...good, heard: ['x'.repeat(300)] }, { ...good, answers: [] }, { ask: 'report', kids: [null] }]) assert.ok((await post(b)).status >= 400, JSON.stringify(b));
  assert.equal((await post('x'.repeat(30000))).status, 413);
  assert.equal(toClaude.length, 0);
  const pre = await post(null, { origin: HOME }, 'OPTIONS');
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('access-control-allow-origin'), HOME);
});
test('하루 횟수를 다 쓰거나 세지 못하면 부르지 않고, 놀이는 이어진다', async () => {
  toClaude = []; claude = says('{"choice":1,"reply":0}');
  used.understand = 600;
  assert.deepEqual(await H.understand(['lab bit'], words), none);
  used.report = 20;
  assert.equal(await H.report([{ label: '첫째 아이', words: [] }]), null);
  used.understand = used.report = 0; storeUp = false;
  assert.deepEqual(await H.understand(['lab bit'], words), none);
  storeUp = true;
  assert.equal(toClaude.length, 0);
});
test('거절, 오류, 끊김에도 놀이는 이어지고, 끄면 보내지 않는다', async () => {
  for (const c of [says('', 'refusal'), says('엉뚱한 글'), () => json({}, 401), () => json({}, 529), () => { throw new Error('끊김'); }]) { claude = c; assert.deepEqual(await H.understand(['lab bit'], words, { chat: true }), none); }
  live = false;
  assert.deepEqual(await H.understand(['lab bit'], words), none);
  assert.equal((await H.findHelper()).on, false);
  live = true;
  await H.findHelper();
  state.set.helper = false; toClaude = [];
  await H.understand(['lab bit'], words);
  assert.equal(toClaude.length, 0);
});
test('켤 때 연결이 안 됐어도 조금 뒤 저절로 다시 이어진다', async (t) => {
  state.set.helper = true;
  const real = setTimeout, nap = (ms) => new Promise((r) => { real(r, ms); }); // 컴퓨터가 바빠도 답이 올 때까지 기다리게
  t.mock.timers.enable({ apis: ['setTimeout'] });
  live = false;
  await H.findHelper();
  assert.equal(H.helping(), false);
  t.mock.timers.tick(5000); // 아직 안 됨
  await nap(60);
  assert.equal(H.helping(), false);
  live = true;
  for (let i = 0; i < 4 && !H.helping(); i++) { t.mock.timers.tick(15000); for (let k = 0; k < 40 && !H.helping(); k++) await nap(10); }
  assert.equal(H.helping(), true);
});
test('올릴 파일에 키나 비밀이 들어 있지 않다', () => {
  assert.ok(!/sk-ant-[A-Za-z0-9]{8}|eyJ[A-Za-z0-9_-]{10}|sb_secret/.test(fs.readFileSync(new URL('../server/momo-helper.ts', import.meta.url), 'utf8')));
});
