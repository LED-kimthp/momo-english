import cp from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
// Claude 도움 점검: 가짜 Claude 서버를 씁니다. 진짜 키도, 인터넷도, 요금도 쓰지 않습니다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'momo-'));
process.env.MOMO_USAGE = path.join(dir, 'usage.json');
let reply, calls = [];
const fake = http.createServer(async (req, res) => {
  let body = '';
  for await (const p of req) body += p;
  calls.push({ key: String(req.headers['x-api-key'] || req.headers.authorization), url: req.url, ...JSON.parse(body) });
  await reply(res);
});
await new Promise((ok) => fake.listen(0, '127.0.0.1', ok));
process.env.MOMO_API_URL = `http://127.0.0.1:${fake.address().port}`;
const { answer, createHelper, readKey } = await import('../tools/helper.mjs');
const { REPLIES } = await import('../js/content.js');

const says = (text, stop = 'end_turn') => (res) => res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({
  id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', stop_reason: stop, stop_sequence: null,
  content: [{ type: 'text', text }], usage: { input_tokens: 400, output_tokens: 10 } }));
const fails = (status, type) => (res) => res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify({ type: 'error', error: { type, message: 'x' } }));
const ask = (helper) => answer(helper, 'understand', { heard: ['lab bit', 'talkie'], answers: ['dog', 'rabbit', 'cat'] });
const NONE = { index: null, reply: null, about: null };
test.after(() => { fake.close(); fake.closeAllConnections(); fs.rmSync(dir, { recursive: true, force: true }); });

test('키가 없으면 꺼져 있다', async () => {
  assert.equal(await createHelper(''), null);
  assert.deepEqual(await answer(null, 'status', {}), { on: false });
  assert.equal(await ask(null), null);
});
test('못 알아들은 말을 고를 수 있는 답 가운데서 짐작한다', async () => {
  const helper = await createHelper('test-key');
  calls = []; reply = says('{"choice":2,"reply":0}');
  assert.deepEqual(await ask(helper), { index: 1, reply: null, about: null });
  assert.equal(calls[0].model, 'claude-haiku-5-5');
  assert.ok(calls[0].key.endsWith('test-key'));
  assert.equal(calls[0].output_config.format.type, 'json_schema');
  reply = says('{"choice":0,"reply":0}');
  assert.deepEqual(await ask(helper), NONE);
  reply = says('{"choice":9,"reply":999}');
  assert.deepEqual(await ask(helper), NONE);
  const s = helper.status();
  assert.equal(s.on, true);
  assert.ok(s.calls === 3 && s.dollars > 0);
  assert.ok(!JSON.stringify(s).includes('test-key'));
});
test('딴 이야기에는 준비된 모모의 말 가운데서 고른다', async () => {
  const helper = await createHelper('test-key');
  const n = REPLIES.findIndex((r) => r.id === 'ans-dance') + 1;
  const talk = (more) => answer(helper, 'understand', { heard: ['can you dance'], answers: ['yes', 'no'], question: 'Is it yummy?', ...more });
  calls = []; reply = says(`{"choice":0,"reply":${n}}`);
  assert.deepEqual(await talk({ chat: true }), { index: null, reply: 'ans-dance', about: null });
  assert.ok(calls[0].system.includes(`${n}. when the child asks Momo "Can you dance?"`));
  assert.ok(calls[0].messages[0].content.includes('Is it yummy?'));
  assert.deepEqual(await talk({ chat: false }), NONE);
  reply = says(`{"choice":1,"reply":${n}}`);
  assert.deepEqual(await talk({ chat: true }), { index: 0, reply: null, about: null });
  reply = says('{"choice":0,"reply":0,"about":2}');
  assert.equal((await talk({ chat: true })).about, 'dog'); // 아이가 꺼낸 것은 다음 장면에 씁니다
});
test('거절, 이상한 답, 오류, 느린 답에도 멈추지 않는다', async () => {
  const helper = await createHelper('test-key');
  for (const r of [says('', 'refusal'), says('{"cho'), fails(500, 'api_error'), fails(429, 'rate_limit_error')]) { reply = r; assert.deepEqual(await ask(helper), NONE); }
  reply = () => {};
  const t = Date.now();
  assert.deepEqual(await ask(helper), NONE);
  assert.ok(Date.now() - t < 3000);
});
test('키가 틀리면 더 부르지 않는다', async () => {
  const helper = await createHelper('wrong');
  reply = fails(401, 'authentication_error');
  assert.deepEqual(await ask(helper), NONE);
  assert.equal(helper.status().on, false);
  calls = [];
  await ask(helper);
  assert.equal(calls.length, 0);
});
test('기록 정리에는 부르는 말과 낱말 횟수만 보낸다', async () => {
  const helper = await createHelper('test-key');
  calls = []; reply = says('첫째 아이는 rabbit을 잘했어요.');
  const out = await answer(helper, 'report', { kids: [{ label: '첫째 아이', name: '비밀이름', words: [{ word: 'rabbit', tried: 3, understood: 2, extra: '비밀' }] }] });
  assert.equal(out.text, '첫째 아이는 rabbit을 잘했어요.');
  assert.ok(!JSON.stringify(calls).includes('비밀'));
});
test('모양이 다른 부탁은 Claude에게 보내지 않는다', async () => {
  const helper = await createHelper('test-key');
  calls = [];
  for (const b of [{}, { heard: 'x', answers: ['a'] }, { heard: ['x'], answers: [] }, { heard: ['x'.repeat(999)], answers: ['a'] }]) assert.equal(await answer(helper, 'understand', b), null);
  assert.equal(await answer(helper, 'report', { kids: [{ label: 'a', words: [{ word: 'x', tried: -1, understood: 0 }] }] }), null);
  assert.equal(await answer(helper, 'other', {}), null);
  assert.equal(calls.length, 0);
});

test('맥에서는 키체인에서 키를 읽고, 없으면 꺼진 채로 둔다', () => {
  const real = { platform: process.platform, run: cp.execFileSync, env: process.env.MOMO_API_KEY };
  delete process.env.MOMO_API_KEY;
  Object.defineProperty(process, 'platform', { value: 'darwin' });
  try {
    let asked;
    cp.execFileSync = (file, args) => { asked = [file, ...args]; return 'test-key\n'; };
    syncBuiltinESMExports();
    assert.equal(readKey(), 'test-key');
    assert.deepEqual(asked, ['/usr/bin/security', 'find-generic-password', '-s', 'momo-english', '-w']);
    cp.execFileSync = () => { throw new Error('not found'); };
    syncBuiltinESMExports();
    assert.equal(readKey(), '');
  } finally {
    cp.execFileSync = real.run;
    syncBuiltinESMExports();
    Object.defineProperty(process, 'platform', { value: real.platform });
    if (real.env) process.env.MOMO_API_KEY = real.env;
  }
});
