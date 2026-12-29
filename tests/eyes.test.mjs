import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.matchMedia = () => ({ matches: false });
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => null } });
const { cover, toScreen, motionRatio, fillHold } = await import('../js/eyes.js');
const settled = () => new Promise((resolve) => setImmediate(resolve));

test('가운데를 기준으로 cover하고 좌우를 거울처럼 뒤집는다', () => {
  const view = { left: 100, top: 50, width: 200, height: 200 };
  const area = cover(view, 640, 320);
  assert.deepEqual(area, { left: 0, top: 50, width: 400, height: 200 });
  assert.deepEqual(toScreen({ x: .25, y: .75 }, area), { x: 300, y: 200 });
  assert.deepEqual(toScreen({ x: .75, y: .25 }, area), { x: 100, y: 100 });
  assert.equal(toScreen({ x: 0, y: .5 }, area).x, 400); // 오른쪽 바깥으로 잘림
  assert.equal(cover({ ...view, width: 400 }, 640, 480).top, 0);
});

test('움직인 칸을 거울 좌표로 읽고 잘린 부분은 빼고 센다', () => {
  const mask = new Uint8Array(80 * 45);
  for (let y = 0; y < 45; y++) mask.fill(1, y * 80 + 40, y * 80 + 60);
  const view = { left: 100, top: 50, width: 200, height: 200 };
  const area = cover(view, 640, 320);
  assert.equal(motionRatio(mask, area, area), .25);
  assert.equal(motionRatio(mask, view, area), .5);
  assert.equal(motionRatio(mask, { ...view, width: 100 }, area, view), 1);
  assert.equal(motionRatio(mask, { ...view, left: 200, width: 100 }, area, view), 0);
  assert.equal(motionRatio(mask, { ...view, left: 300 }, area, view), 0);
});

test('잠깐 벗어나면 천천히 줄고, 600ms 뒤부터 쌓아 한 번만 고른다', () => {
  let fill;
  const step = (over, now, elapsed) => (fill = fillHold(fill, over, now, elapsed, 600, 450));
  assert.deepEqual(step([true, true], 599, 100).levels, [0, 0]);
  assert.deepEqual(step([true, true], 700, 101).levels, [100, 100]);
  assert.deepEqual(step([false, false], 800, 100).levels, [50, 50]);
  assert.equal(step([true, true], 1199, 399).clicked, -1);
  assert.equal(step([true, true], 1200, 1).clicked, 0);
  assert.deepEqual(step([false, true], 1300, 100), { levels: [450, 450], clicked: 0 });
});

function camera(t, getUserMedia) {
  let stopped = 0, tick;
  const stream = { getTracks: () => [1, 2].map(() => ({ stop: () => stopped++ })) };
  const video = { play: async () => {}, readyState: 2, currentTime: 0, videoWidth: 640, videoHeight: 480,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 640, height: 480 }) };
  const doc = Object.assign(new EventTarget(), { hidden: false, createElement: (tag) => tag === 'video' ? video : { getContext: () => null } });
  const calls = [];
  Object.defineProperty(globalThis.navigator, 'mediaDevices', { configurable: true, value: {
    getUserMedia: async (options) => { calls.push(options); return getUserMedia ? getUserMedia() : stream; },
  } });
  globalThis.document = doc;
  t.mock.method(globalThis, 'setInterval', (fn) => { tick = fn; return 1; });
  t.mock.method(globalThis, 'clearInterval', () => { tick = null; });
  t.after(() => { delete globalThis.navigator.mediaDevices; delete globalThis.document; });
  return { video, calls, doc, stopped: () => stopped, tick: () => tick?.() };
}

test('다른 지문의 파일은 실행하지 않고 움직임으로 남는다', async (t) => {
  const cam = camera(t);
  const { openEyes, loader } = await import('../js/eyes.js?fingerprint');
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('다른 파일'));
  const blob = t.mock.method(URL, 'createObjectURL', () => assert.fail('확인하지 못한 파일로 Blob 주소를 만들었어요'));
  let loading;
  const load = loader.hand;
  loader.hand = () => (loading = load());
  const abort = new AbortController();
  t.after(() => abort.abort());
  const eyes = await openEyes(abort.signal);
  await assert.rejects(loading, /지문이 달라요/);
  assert.equal(fetch.mock.callCount(), 4);
  assert.equal(blob.mock.callCount(), 0);
  assert.equal(eyes.how(), 'motion');
  abort.abort();
  assert.equal(cam.stopped(), 2);
  assert.equal(cam.video.srcObject, null);
});

test('영상의 새 프레임만 살피고 닫힌 뒤 도착한 모델도 정리한다', async (t) => {
  const cam = camera(t);
  const { openEyes, loader, askCamera } = await import('../js/eyes.js?frames');
  const times = [];
  let closed = 0, finish;
  const pending = new Promise((resolve) => { finish = resolve; });
  loader.hand = () => pending;
  const hand = { close: () => closed++, detectForVideo: (_, time) => {
    times.push(time);
    return { landmarks: [Array.from({ length: 21 }, (_, i) => ({ x: i === 8 ? .25 : .5, y: .5 }))] };
  } };
  await askCamera();
  assert.deepEqual(cam.calls[0], { video: true });
  assert.equal(cam.stopped(), 2);
  const abort = new AbortController();
  t.after(() => abort.abort());
  const eyes = await openEyes(abort.signal);
  assert.equal(eyes.how(), 'motion');
  assert.deepEqual(cam.calls[1], { video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }, audio: false });
  finish(hand);
  await settled();
  assert.equal(eyes.how(), 'hands');
  cam.tick(); cam.tick();
  cam.doc.hidden = true;
  cam.video.currentTime = 1;
  cam.tick();
  cam.doc.hidden = false;
  cam.tick();
  assert.equal(times.length, 2);
  assert.ok(times[1] > times[0]);
  assert.deepEqual(eyes.hands(), [{ x: 400, y: 240 }]);

  let now = times[1], clicks = 0;
  t.mock.method(performance, 'now', () => now);
  const item = { el: { getBoundingClientRect: () => ({ left: 370, top: 210, width: 64, height: 64 }), click: () => clicks++ } };
  const frame = (ms) => { now += ms; cam.video.currentTime++; cam.tick(); };
  eyes.watch([item, item], { hold: 50 });
  frame(50);
  assert.equal(clicks, 1);
  frame(50);
  assert.equal(clicks, 1);
  eyes.watch([item], { hold: 50 });
  for (let i = 0; i < 11; i++) frame(50);
  assert.equal(clicks, 1);
  frame(50);
  assert.equal(clicks, 2);

  abort.abort();
  assert.equal(closed, 1);

  const late = Promise.withResolvers();
  loader.hand = () => late.promise;
  const other = await openEyes();
  other.close();
  late.resolve(hand);
  await settled();
  assert.equal(closed, 2);
  assert.equal(cam.stopped(), 6);
});

test('카메라가 없으면 null을 돌려주고 다시 열지 않는다', async (t) => {
  const { openEyes, canSee, blind, askCamera } = await import('../js/eyes.js?missing');
  assert.equal(canSee(), false);
  assert.equal(await openEyes(), null);
  const cam = camera(t, () => { throw new DOMException('카메라 없음', 'NotFoundError'); });
  assert.equal(canSee(), true);
  assert.equal(await openEyes(AbortSignal.abort()), null);
  assert.equal(cam.calls.length, 0);
  assert.equal(await openEyes(), null);
  assert.equal(blind(), 'missing');
  assert.equal(canSee(), false);
  await askCamera();
  assert.equal(cam.calls.length, 1);
});

test('허용 창에 답이 없으면 기다리지 않고, 늦게 온 카메라는 바로 끈다', async (t) => {
  let answer;
  let stopped = 0;
  camera(t, () => new Promise((ok) => { answer = ok; }));
  const { openEyes } = await import('../js/eyes.js?slow');
  assert.equal(await openEyes(undefined, 5), null);
  answer({ getTracks: () => [{ stop: () => stopped++ }] });
  await settled();
  assert.equal(stopped, 1);
  const abort = new AbortController();
  const leaving = openEyes(abort.signal, 60000);
  abort.abort(); // 집으로 나감
  assert.equal(await leaving, null);
});

test('아이 모습을 비추지 않는 무대에서도 상자 위에서 손을 찾는다', async (t) => {
  const cam = camera(t);
  Object.assign(cam.video, { getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }), classList: { add() {} } });
  const { openEyes, loader } = await import('../js/eyes.js?over');
  loader.hand = async () => ({ close() {}, detectForVideo: () => ({ landmarks: [Array.from({ length: 21 }, () => ({ x: .25, y: .5 }))] }) });
  const eyes = await openEyes();
  await settled();
  cam.tick();
  assert.deepEqual(eyes.hands(), []);
  eyes.over({ append() {}, getBoundingClientRect: () => ({ left: 100, top: 100, width: 640, height: 480 }) });
  assert.deepEqual(eyes.hands(), [{ x: 580, y: 340 }]);
  eyes.close();
});
