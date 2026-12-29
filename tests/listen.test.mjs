import test from 'node:test';
import assert from 'node:assert/strict';

class FakeRecognition {
  starts = 0;
  stops = 0;
  aborts = 0;
  constructor() { FakeRecognition.latest = this; }
  start() { this.starts++; }
  stop() { this.stops++; }
  abort() { this.aborts++; }
  result(transcript, isFinal = false) {
    const result = Object.assign([{ transcript }], { isFinal });
    this.onresult({ results: [result] });
  }
}

globalThis.localStorage = { getItem: () => null };
globalThis.matchMedia = () => ({ matches: false });
globalThis.SpeechRecognition = FakeRecognition;
const { listen, mode } = await import('../js/speech.js');
const answers = [{ id: 'cat', en: 'cat' }];

function start(t, options) {
  const { timers } = t.mock;
  timers.enable({ apis: ['setTimeout'] });
  const result = listen({ answers, ...options });
  return { r: FakeRecognition.latest, result, tick: (ms) => timers.tick(ms) };
}

test('확실한 말은 450ms, 같은 글이 다시 와도 더 기다리지 않는다', async (t) => {
  const { r, result, tick } = start(t);
  r.result('cat');
  tick(300);
  r.result(' cat ');
  tick(149);
  assert.equal(r.stops, 0);
  tick(1);
  assert.equal(r.stops, 1);
  assert.equal(r.aborts, 0);
  tick(900);
  assert.equal(r.aborts, 1);
  assert.deepEqual(await result, { heard: true, match: { id: 'cat', score: 1 }, text: 'cat', guesses: ['cat'], voice: null });
});

test('알아들은 말 뒤에 붙은 말까지 마저 받아 적는다', async (t) => {
  const { r, result, tick } = start(t);
  r.result('cat');
  tick(450);
  assert.equal(r.stops, 1);
  r.result('cat but not today', true);
  assert.equal((await result).text, 'cat but not today');
});

test('짧은 말은 글이 바뀔 때마다 마지막 글에서 1100ms를 기다린다', async (t) => {
  const { r, result, tick } = start(t);
  r.result('dog');
  tick(1000);
  r.result('dog please');
  tick(1099);
  assert.equal(r.stops, 0);
  tick(1);
  assert.equal(r.stops, 1);
  tick(900);
  assert.equal((await result).text, 'dog please');
});

test('문장이 아직이면 1500ms, 문장이 충분하면 450ms를 기다린다', async (t) => {
  const options = { enough: (guesses) => guesses.includes('I see a cat') };
  const { r, result, tick } = start(t, options);
  r.result('cat');
  tick(1499);
  assert.equal(r.stops, 0);
  tick(1);
  assert.equal(r.stops, 1);
  tick(900);
  assert.equal((await result).text, 'cat');

  const complete = listen({ answers, ...options });
  const next = FakeRecognition.latest;
  next.result('I see');
  tick(1400);
  next.result('I see a cat');
  tick(449);
  assert.equal(next.aborts, 0);
  tick(1);
  assert.equal(next.aborts, 1);
  assert.equal((await complete).text, 'I see a cat');
});

for (const [name, speechAt, stopAt] of [
  ['말소리 없이 5500ms', null, 5500],
  ['말소리부터 2500ms', 2000, 4500],
  ['말소리가 늦게 나도 말소리부터 2500ms', 5499, 7999],
]) {
  test(`${name}에 멈추고, 끝났다는 소식이 없으면 900ms 뒤에 마친다`, async (t) => {
    const { r, result, tick } = start(t);
    if (speechAt !== null) {
      tick(speechAt);
      r.onspeechstart();
    }
    tick(stopAt - (speechAt ?? 0) - 1);
    assert.equal(r.stops, 0);
    tick(1);
    assert.equal(r.stops, 1);
    tick(899);
    assert.equal(r.aborts, 0);
    tick(1);
    assert.equal(r.aborts, 1);
    assert.deepEqual(await result, { heard: speechAt !== null, match: null, text: '', guesses: [], voice: null });
    tick(10000);
    assert.equal(r.stops, 1);
  });
}

test('글이 계속 바뀌면 8000ms에 멈추고 마지막 확정 결과를 받는다', async (t) => {
  const seen = [];
  const { r, result, tick } = start(t, { onText: (text) => seen.push(text) });
  for (let i = 0; i < 8; i++) {
    r.result(`dog ${i}`);
    tick(999);
    assert.equal(r.aborts, 0);
    assert.equal(r.stops, 0);
    tick(1);
  }
  assert.equal(r.stops, 1);
  r.result('늦은 중간 결과');
  assert.equal(seen.at(-1), 'dog 7');
  r.result('a dog', true);
  assert.equal((await result).text, 'a dog');
  tick(10000);
  assert.equal(r.stops, 1);
  assert.equal(r.aborts, 1);
});

test('취소하거나 인식이 끝난 뒤 늦게 온 결과와 오류는 버린다', async (t) => {
  const controller = new AbortController();
  const seen = [];
  const { r, result, tick } = start(t, { signal: controller.signal, onText: (text) => seen.push(text) });
  r.result('dog');
  controller.abort();
  r.result('cat', true);
  r.onerror({ error: 'not-allowed' });
  r.onend();
  assert.equal((await result).text, 'dog');
  assert.deepEqual(seen, ['dog']);
  assert.equal(mode(), 'hear');
  tick(10000);
  assert.equal(r.stops, 0);
  assert.equal(r.aborts, 1);

  const ended = listen();
  const next = FakeRecognition.latest;
  next.onend();
  assert.equal((await ended).heard, false);
  tick(10000);
  assert.equal(next.stops, 0);
  assert.equal(next.aborts, 1);
});
