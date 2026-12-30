import test from 'node:test';
import assert from 'node:assert/strict';

class FakeBuffer {
  constructor(numberOfChannels, length, sampleRate) {
    Object.assign(this, { numberOfChannels, length, sampleRate, duration: length / sampleRate });
    this.channels = Array.from({ length: numberOfChannels }, () => new Float32Array(length));
  }
  getChannelData(i) { return this.channels[i]; }
  copyToChannel(data, i) { this.channels[i].set(data); }
}

class FakeParam {
  value = 1;
  points = [];
  setValueAtTime(value, time) { this.points.push([value, time]); }
  linearRampToValueAtTime(value, time) { this.points.push([value, time]); }
  exponentialRampToValueAtTime(value, time) { this.points.push([value, time]); }
}

class FakeNode {
  connect(target) { this.target = target; return target; }
  disconnect() { this.disconnected = true; }
  start(when) { this.startedAt = when; }
  stop() { this.stopped = true; }
}

class FakeContext {
  currentTime = 10;
  nodes = [];
  destination = new FakeNode();
  level = 0;
  node(kind, props) {
    const node = Object.assign(new FakeNode(), { kind }, props);
    this.nodes.push(node);
    return node;
  }
  createGain() { return this.node('gain', { gain: new FakeParam() }); }
  createBufferSource() { return this.node('buffer', { playbackRate: new FakeParam() }); }
  createOscillator() { return this.node('oscillator', { frequency: new FakeParam() }); }
  createDynamicsCompressor() { return this.node('compressor', { threshold: new FakeParam() }); }
  createMediaStreamSource() { return this.node('mic'); }
  createAnalyser() { return this.node('analyser', { getFloatTimeDomainData: (buf) => buf.fill(this.level) }); }
  createBuffer(...args) { return new FakeBuffer(...args); }
  decodeAudioData() { return Promise.resolve(this.decoded); }
  resume() { return Promise.resolve(); }
}

class FakeRecognition {
  constructor() { FakeRecognition.latest = this; }
  start() { this.started = true; }
  stop() { this.onend(); }
  abort() { this.aborted = true; }
  say(transcript) { this.onresult({ results: [Object.assign([{ transcript }], { isFinal: true })] }); }
  quiet() { this.onerror({ error: 'no-speech' }); }
}

class FakeRecorder {
  mimeType = 'audio/webm';
  state = 'inactive';
  start() { this.state = 'recording'; }
  stop() {
    this.state = 'inactive';
    this.ondataavailable?.({ data: new Blob(['voice']) });
    this.onstop?.();
  }
}

const track = () => ({ stops: 0, stop() { this.stops++; }, getTracks() { return [this]; } });
const flush = () => new Promise((resolve) => setImmediate(resolve));
const answers = [{ id: 'cat', en: 'cat' }];
const mediaDevices = {};
const device = { userAgent: 'Desktop', maxTouchPoints: 0, mediaDevices };
Object.defineProperty(globalThis, 'navigator', { value: device });
Object.assign(globalThis, {
  AudioContext: FakeContext, SpeechRecognition: FakeRecognition, MediaRecorder: FakeRecorder,
  localStorage: { getItem: () => null }, matchMedia: () => ({ matches: false }),
  document: { addEventListener() {}, body: { classList: { toggle() {} } } },
  requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  __PACK__: { 'audio/w-cat.mp3': 'data:audio/mpeg;base64,AA==' },
});
const { context, unlock, playVoice, say, hush } = await import('../js/audio.js');
const { state } = await import('../js/store.js');
await unlock();
const ctx = context();

let session = 0;
async function setup(t) {
  const { timers } = t.mock;
  timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
  const speech = await import(`../js/speech.js?session=${++session}`);
  const stream = track();
  const open = t.mock.method(mediaDevices, 'getUserMedia', async () => {
    assert.equal(FakeRecognition.latest.started, true);
    return stream;
  });
  const decoded = new FakeBuffer(2, 2000, 1000);
  decoded.channels[0].fill(0.16, 640, 1200);
  decoded.channels[1].fill(0.24, 780, 1220);
  Object.assign(ctx, { nodes: [], decoded, level: 0 });
  Object.assign(device, { userAgent: 'Desktop', maxTouchPoints: 0 });
  state.set.mic = 'hear';
  return { ...speech, stream, open, decoded, tick: (ms) => timers.tick(ms) };
}
mediaDevices.getUserMedia = async () => track();

test('인식하면서 크기를 알려 주고, 양쪽 무음을 조금 남겨 자릅니다', async (t) => {
  const { listen, canKeep, stream, decoded, tick } = await setup(t);
  const levels = [];
  assert.equal(canKeep(), true);
  const result = listen({ answers, keep: true, onLevel: (v) => levels.push(v) });
  const r = FakeRecognition.latest;
  await flush();
  tick(40);
  ctx.level = 0.2;
  tick(40);
  assert.deepEqual(levels, [0, 1]);
  r.onspeechend();
  assert.equal(stream.stops, 1);
  await flush();
  r.say('cat');
  const { match, text, voice } = await result;
  assert.deepEqual(match, { id: 'cat', score: 1 });
  assert.equal(text, 'cat');
  assert.equal(voice.numberOfChannels, 2);
  assert.equal(voice.length, 820);
  assert.deepEqual(voice.channels[1], decoded.channels[1].slice(520, 1340));
  assert.equal(r.aborted, true);
  assert.ok(ctx.nodes.every((node) => node.disconnected));
  tick(10000);
  assert.deepEqual(levels, [0, 1]);
});

test('기본 듣기와 Android·iOS·데스크톱 모드 iPad에서는 나란히 녹음하지 않습니다', async (t) => {
  const { listen, canKeep, open } = await setup(t);
  const plain = listen();
  FakeRecognition.latest.say('cat');
  assert.equal((await plain).voice, null);
  for (const [userAgent, maxTouchPoints] of [['Android', 1], ['iPhone', 1], ['Macintosh', 5]]) {
    Object.assign(device, { userAgent, maxTouchPoints });
    assert.equal(canKeep(), false);
    const result = listen({ keep: true });
    FakeRecognition.latest.say('cat');
    assert.equal((await result).text, 'cat');
  }
  assert.equal(open.mock.callCount(), 0);
});

test('인식이 먼저 끝나면 바로 답하고 늦게 열린 마이크를 닫습니다', async (t) => {
  const { listen, canKeep, stream, open } = await setup(t);
  const { promise, resolve } = Promise.withResolvers();
  open.mock.mockImplementation(() => promise);
  const result = listen({ keep: true });
  await flush();
  assert.equal(open.mock.callCount(), 1);
  FakeRecognition.latest.say('cat');
  const r = await result;
  assert.equal(r.text, 'cat');
  assert.equal(r.voice, null);
  resolve(stream);
  await flush();
  assert.equal(stream.stops, 1);
  assert.equal(canKeep(), false);
});

test('녹음 허용을 거부해도 인식은 그대로이고, 다시 녹음을 청하지 않습니다', async (t) => {
  const { listen, mode, canKeep, retryMic, open } = await setup(t);
  open.mock.mockImplementation(async () => { throw new DOMException('거부', 'NotAllowedError'); });
  for (let i = 0; i < 2; i++) {
    const result = listen({ keep: true });
    await flush();
    FakeRecognition.latest.say('cat');
    assert.equal((await result).text, 'cat');
    retryMic();
  }
  assert.equal(mode(), 'hear');
  assert.equal(canKeep(), false);
  assert.equal(open.mock.callCount(), 1);
});

test('나란히 듣는 두 차례가 연달아 조용하면 인식만 남습니다', async (t) => {
  const { listen, mode, canKeep, open } = await setup(t);
  ctx.decoded = new FakeBuffer(1, 1000, 1000);
  for (const [i, word] of [null, 'cat', null, null].entries()) {
    const result = listen({ keep: true });
    await flush();
    if (word) FakeRecognition.latest.say(word);
    else FakeRecognition.latest.quiet();
    assert.equal((await result).voice, null);
    assert.equal(canKeep(), i < 3);
  }
  assert.equal(open.mock.callCount(), 4);
  assert.equal(mode(), 'hear');
});

test('두 마이크가 부딪히면 같은 차례에 인식만 다시 시작합니다', async (t) => {
  const { listen, mode, canKeep, stream, open } = await setup(t);
  const result = listen({ keep: true });
  const first = FakeRecognition.latest;
  await flush();
  first.onerror({ error: 'audio-capture' });
  await flush();
  const next = FakeRecognition.latest;
  assert.notEqual(next, first);
  assert.equal(stream.stops, 1);
  next.say('cat');
  assert.equal((await result).text, 'cat');
  assert.equal(mode(), 'hear');
  assert.equal(canKeep(), false);
  assert.equal(open.mock.callCount(), 1);
});

test('변환이 지연되면 200ms에 소리를 포기하고 인식 결과를 돌려줍니다', async (t) => {
  const { listen, canKeep, stream, tick } = await setup(t);
  const { promise, resolve } = Promise.withResolvers();
  const decode = t.mock.method(ctx, 'decodeAudioData', () => promise);
  const result = listen({ keep: true });
  let ready = false;
  result.then(() => { ready = true; });
  await flush();
  FakeRecognition.latest.say('cat');
  await flush();
  assert.equal(decode.mock.callCount(), 1);
  assert.equal(stream.stops, 1);
  tick(199);
  await flush();
  assert.equal(ready, false);
  tick(1);
  const r = await result;
  resolve(ctx.decoded);
  assert.equal(r.text, 'cat');
  assert.equal(r.voice, null);
  assert.equal(canKeep(), false);
});

for (const stage of ['마이크가 열리기 전', '소리를 담는 동안', '변환하는 동안']) {
  test(`${stage} 중단하면 자원을 정리하고 다시 담을 수 있습니다`, async (t) => {
    const { listen, canKeep, stream, open, tick } = await setup(t);
    const controller = new AbortController();
    const { promise, resolve } = Promise.withResolvers();
    if (stage === '마이크가 열리기 전') open.mock.mockImplementation(() => promise);
    if (stage === '변환하는 동안') t.mock.method(ctx, 'decodeAudioData', () => new Promise(() => {}));
    const result = listen({ keep: true, signal: controller.signal, onLevel: () => assert.fail('중단 뒤 크기를 읽었어요') });
    await flush();
    if (stage === '변환하는 동안') { FakeRecognition.latest.say('cat'); await flush(); }
    controller.abort();
    assert.equal((await result).voice, null);
    resolve(stream);
    await flush();
    assert.equal(stream.stops, 1);
    assert.ok(ctx.nodes.every((node) => node.disconnected));
    tick(10000);
    assert.equal(canKeep(), true);
  });
}

test('기기 안에서만 듣는 방식은 예전 blob과 같은 소리를 voice로 줍니다', async (t) => {
  const { listen, stream, open, decoded, tick } = await setup(t);
  open.mock.mockImplementation(async () => stream);
  t.mock.method(performance, 'now', () => Date.now());
  state.set.mic = 'echo';
  const result = listen();
  await flush();
  tick(280);
  ctx.level = 0.2;
  for (let i = 0; i < 6; i++) tick(40);
  ctx.level = 0;
  tick(800);
  const r = await result;
  assert.equal(r.heard, true);
  assert.equal(await r.blob.text(), 'voice');
  assert.equal(r.voice, decoded);
  assert.equal(stream.stops, 1);
  assert.ok(ctx.nodes.every((node) => node.disconnected));
});

test('다섯 가지 목소리를 재생하고 부드럽게 시작하며 작은 소리의 증폭을 제한합니다', async () => {
  for (const [as, rate, count] of [['me', 1, 1], ['mouse', 1.45, 1], ['giant', 0.72, 1], ['cave', 1, 3], ['robot', 1, 1]]) {
    ctx.nodes = [];
    const buffer = new FakeBuffer(1, 1000, 1000);
    buffer.channels[0].fill(as === 'cave' ? 1 : 0.001);
    const result = playVoice(buffer, undefined, as);
    const sources = ctx.nodes.filter((node) => node.kind === 'buffer');
    assert.equal(sources.length, count);
    assert.ok(sources.every((node) => node.playbackRate.value === rate && node.buffer === buffer));
    const [envelope] = ctx.nodes;
    assert.deepEqual(envelope.gain.points[0], [0, 10]);
    const gain = envelope.gain.points[1][0];
    if (as === 'cave') {
      assert.deepEqual(sources.map((node) => node.startedAt), [10, 10.17, 10.34]);
      assert.ok(gain * (1 + sources[1].target.gain.value + sources[2].target.gain.value) < 0.5);
      assert.equal(sources[0].onended, undefined);
    } else assert.equal(gain, 3);
    const robot = ctx.nodes.find((node) => node.kind === 'oscillator');
    assert.equal(Boolean(robot), as === 'robot');
    if (robot) assert.equal(robot.startedAt, 10);
    sources.at(-1).onended();
    await result;
    assert.ok(sources.every((node) => node.stopped));
    assert.ok(ctx.nodes.every((node) => node.disconnected));
  }
});

test('재생 중단과 hush는 예약된 메아리와 로봇 소리까지 끕니다', async () => {
  ctx.nodes = [];
  const controller = new AbortController();
  const result = playVoice(ctx.decoded, controller.signal, 'cave');
  controller.abort();
  await assert.rejects(result, { name: 'AbortError' });
  assert.ok(ctx.nodes.filter((node) => node.kind === 'buffer').every((node) => node.stopped));
  assert.ok(ctx.nodes.every((node) => node.disconnected));

  ctx.nodes = [];
  const robot = playVoice(ctx.decoded, undefined, 'robot');
  hush();
  await robot;
  assert.equal(ctx.nodes.find((node) => node.kind === 'oscillator').stopped, true);
  await assert.rejects(playVoice(ctx.decoded, controller.signal), { name: 'AbortError' });
});

test('모모의 녹음도 골라 바꿀 수 있고 onPlay는 메아리 끝까지 셉니다', async () => {
  for (const [as, duration] of [[undefined, ctx.decoded.duration], ['giant', ctx.decoded.duration / 0.72], ['cave', ctx.decoded.duration + 0.34]]) {
    ctx.nodes = [];
    const seen = [];
    const said = say('w-cat', undefined, (...args) => seen.push(args), as);
    await flush();
    assert.deepEqual(seen, [['w-cat', duration]]);
    if (as === undefined) assert.deepEqual(ctx.nodes.map((node) => node.kind), ['buffer']);
    ctx.nodes.filter((node) => node.kind === 'buffer').at(-1).onended();
    await said;
  }
});

test('말하기 차례가 keep을 보내고 같은 voice를 돌려줍니다', async (t) => {
  const { stream, open, decoded } = await setup(t);
  open.mock.mockImplementation(async () => stream);
  decoded.channels[0].fill(0.15);
  state.set.auto = false;
  const { takeTurn } = await import('../js/turn.js');
  const btn = new EventTarget();
  const signal = new AbortController().signal;
  let heard = 0;
  const result = takeTurn({ answers, signal, keep: true, replay: false, mic: { btn, set() {}, level() {}, cue() {}, heard() { heard++; } } });
  btn.dispatchEvent(new Event('click'));
  await flush();
  FakeRecognition.latest.onspeechstart();
  assert.equal(heard, 1); // 소리를 내자마자 화면이 알아차립니다
  FakeRecognition.latest.say('cat');
  const r = await result;
  assert.equal(r.by, 'voice');
  assert.equal(r.voice, decoded);
  assert.equal(stream.stops, 1);
});

test('음성 인식을 만들 수 없는 브라우저에서는 다른 방법으로 바꿉니다', async (t) => {
  t.after(() => { globalThis.SpeechRecognition = FakeRecognition; });
  globalThis.SpeechRecognition = class { constructor() { throw new DOMException('막힘', 'SecurityError'); } };
  const { listen, mode } = await setup(t);
  assert.equal(mode(), 'hear');
  const r = await listen({ answers });
  assert.equal(r.changed, true);
  assert.notEqual(mode(), 'hear');
});

test('녹음 파일 대신 나오던 기기 목소리도 hush로 끕니다', async (t) => {
  let cancels = 0;
  const fetch = globalThis.fetch;
  t.after(() => { delete globalThis.speechSynthesis; delete globalThis.SpeechSynthesisUtterance; globalThis.fetch = fetch; });
  globalThis.fetch = async () => new Response('', { status: 404 });
  globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  globalThis.speechSynthesis = { getVoices: () => [], speak() {}, cancel() { cancels++; } };
  const talking = say('w-dog');
  for (let i = 0; i < 20; i++) await flush();
  assert.equal(cancels, 0);
  hush();
  await talking;
  assert.equal(cancels, 1);
});
