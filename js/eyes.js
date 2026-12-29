// 카메라 그림은 기기 안에서만 살펴보고, 저장하거나 밖으로 보내지 않습니다.
import { state } from './store.js';

let blocked = '';
const devices = () => globalThis.navigator?.mediaDevices;
export const blind = () => blocked;
export const canSee = () => !!(state.set.camera && !blocked && typeof devices()?.getUserMedia === 'function');
const stopTracks = (stream) => stream?.getTracks().forEach((track) => track.stop());
const remember = ({ name } = {}) => {
  if (['NotAllowedError', 'PermissionDeniedError', 'SecurityError'].includes(name)) blocked = 'denied';
  if (['NotFoundError', 'DevicesNotFoundError', 'OverconstrainedError', 'ConstraintNotSatisfiedError'].includes(name)) blocked = 'missing';
};

let allowed = false;
export const mayOpen = () => allowed && canSee(); // 어른이 미리 허용했을 때만 놀이 중에 카메라를 켭니다
export async function askCamera() {
  if (!canSee()) return;
  try { stopTracks(await devices().getUserMedia({ video: true })); allowed = true; }
  catch (e) { remember(e ?? undefined); }
}

const BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/';
const FILES = [
  [BASE + 'vision_bundle.mjs', '538oH5YZFQ2TcCPDVbrhcOkSDjueQ/HiOip77gcZdmk='],
  [BASE + 'wasm/vision_wasm_internal.js', 'lEDPDMDOohgA4xWB7DKu7cxfv530UJeWu8fT+Z5Sq5w='],
  [BASE + 'wasm/vision_wasm_internal.wasm', '+CqObAXgikTMn55+xfhFk1vLsbFQDr6ML0gS+04pF9w='],
  ['https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', '+8KjAIDDxVcJO13fwzRpgTLrNBBEzO4yLM+LzzYHzeE='],
];

async function verified([url, expected]) {
  const response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error('모델 파일을 받지 못했어요');
  const bytes = await response.arrayBuffer();
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  if (btoa(String.fromCharCode(...digest)) !== expected) throw new Error('모델 파일 지문이 달라요');
  return bytes;
}

const blobUrl = (bytes, type) => URL.createObjectURL(new Blob([bytes], { type }));
let assets;
async function handAssets() {
  if (!globalThis.crypto?.subtle) throw new Error('모델 파일을 확인할 수 없어요');
  const [bundle, js, wasm, task] = await Promise.all(FILES.map(verified));
  const url = blobUrl(bundle, 'text/javascript');
  try { return { ...(await import(url)), js, wasm, task }; }
  finally { URL.revokeObjectURL(url); }
}

async function loadHand() {
  const { HandLandmarker, js, wasm, task } = await (assets ??= handAssets());
  const wasmLoaderPath = blobUrl(js, 'text/javascript');
  const wasmBinaryPath = blobUrl(wasm, 'application/wasm');
  const create = (delegate) => HandLandmarker.createFromOptions({ wasmLoaderPath, wasmBinaryPath }, {
    baseOptions: { modelAssetBuffer: new Uint8Array(task.slice(0)), delegate },
    runningMode: 'VIDEO', numHands: 4, minHandDetectionConfidence: .5, minTrackingConfidence: .4,
  });
  try {
    try { return await create('GPU'); } catch { return await create('CPU'); }
  } finally {
    URL.revokeObjectURL(wasmLoaderPath);
    URL.revokeObjectURL(wasmBinaryPath);
  }
}
export const loader = { hand: loadHand };

// 카메라가 열려 있는 동안 모델 하나를 함께 쓰고, 마지막 화면에서 정리합니다.
let users = 0, loading, model, modelTime = 0;
function releaseModel() {
  if (users || !model) return;
  try { model.close(); } catch { /* 이미 닫힘 */ }
  model = loading = null;
}
function useModel() {
  users++;
  loading ??= Promise.resolve().then(() => loader.hand()).then((hand) => {
    model = hand;
    releaseModel();
  }).catch(() => { /* 움직임으로 계속 */ });
  return () => { users--; releaseModel(); };
}

const W = 80, H = 45, STEP = 1000 / 15;
// 가로 뒤집기와 가운데 기준 cover를 함께 적용합니다.
export function cover(rect, width, height) {
  const scale = Math.max(rect.width / width, rect.height / height);
  const w = width * scale, h = height * scale;
  return { left: rect.left + (rect.width - w) / 2, top: rect.top + (rect.height - h) / 2, width: w, height: h };
}
export const toScreen = ({ x, y }, area) => ({ x: area.left + (1 - x) * area.width, y: area.top + y * area.height });

export function motionRatio(mask, box, area, view = box) {
  const right = Math.min(box.left + box.width, view.left + view.width);
  const bottom = Math.min(box.top + box.height, view.top + view.height);
  const left = Math.max(box.left, view.left), top = Math.max(box.top, view.top);
  if (right <= left || bottom <= top || !area.width || !area.height) return 0;
  const x0 = Math.max(0, Math.floor(W * (1 - (right - area.left) / area.width)));
  const x1 = Math.min(W, Math.ceil(W * (1 - (left - area.left) / area.width)));
  const y0 = Math.max(0, Math.floor(H * (top - area.top) / area.height));
  const y1 = Math.min(H, Math.ceil(H * (bottom - area.top) / area.height));
  if (x1 <= x0 || y1 <= y0) return 0;
  let sum = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) sum += mask[y * W + x];
  return sum / ((x1 - x0) * (y1 - y0));
}

export function fillHold({ levels = [], clicked = -1 } = {}, over, now, elapsed, readyAt, hold) {
  if (clicked >= 0) return { levels, clicked };
  const time = Math.min(elapsed, Math.max(0, now - readyAt));
  const next = over.map((inside, i) => Math.max(0, Math.min(hold, (levels[i] ?? 0) + (inside ? time : -elapsed / 2))));
  return { levels: next, clicked: now >= readyAt ? next.findIndex((ms, i) => over[i] && ms >= hold) : -1 };
}

const inside = ({ x, y }, box, extra = 0) => {
  const dx = box.width * extra / 2, dy = box.height * extra / 2;
  return box.width > 0 && box.height > 0 && x >= box.left - dx && x <= box.left + box.width + dx
    && y >= box.top - dy && y <= box.top + box.height + dy;
};

let readyAt = 0;
function cameraEyes(video, stream, signal, ctx) {
  const release = useModel();
  const mask = new Uint8Array(W * H), gray = new Uint8Array(W * H);
  const page = document;
  let frame = video, closed = false, nextLook = 0, sameModel = true, fresh = true, lastFrame = -1, lastAt = 0, amount = 0, points = [], watcher;
  const how = () => !closed && sameModel && model ? 'hands' : 'motion';
  const geometry = () => {
    const view = frame.getBoundingClientRect();
    return { view, area: cover(view, video.videoWidth || 1, video.videoHeight || 1) };
  };
  const hands = () => {
    const { view, area } = geometry();
    return page.hidden ? [] : points.map((point) => toScreen(point, area)).filter((point) => inside(point, view));
  };
  const tick = () => {
    if (page.hidden || video.readyState < 2 || video.currentTime === lastFrame) return;
    const now = performance.now(), elapsed = fresh ? 0 : Math.min(STEP, now - lastAt);
    if (ctx) {
      ctx.drawImage(video, 0, 0, W, H);
      const { data } = ctx.getImageData(0, 0, W, H);
      for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
        const value = (77 * data[p] + 150 * data[p + 1] + 29 * data[p + 2]) >> 8;
        mask[i] = !fresh && Math.abs(value - gray[i]) > 30 ? 1 : 0;
        gray[i] = value;
      }
    }
    lastFrame = video.currentTime;
    lastAt = now;
    fresh = false;
    const { view, area } = geometry();
    const whole = motionRatio(mask, view, area);
    amount += (whole - amount) * .25;
    if (how() === 'hands' && now >= nextLook) {
      try {
        modelTime = Math.max(now, modelTime + 1);
        points = model.detectForVideo(video, modelTime).landmarks.map((p) => ({ x: (p[8].x + p[9].x) / 2, y: (p[8].y + p[9].y) / 2 }));
        const took = performance.now() - now;
        if (took > 25) nextLook = now + took * 2; // 느린 컴퓨터에서는 손을 드문드문 찾아서 놀이가 끊기지 않게
      } catch { sameModel = false; points = []; }
    }
    watcher?.(now, elapsed, whole, view, area);
  };
  const timer = setInterval(tick, STEP);
  const reset = () => { fresh = true; points = []; amount = 0; };
  page.addEventListener('visibilitychange', reset);
  const close = () => {
    if (closed) return;
    closed = true;
    reset(); watcher = null;
    clearInterval(timer);
    page.removeEventListener('visibilitychange', reset);
    signal?.removeEventListener('abort', close);
    stopTracks(stream); video.srcObject = null;
    release();
  };
  signal?.addEventListener('abort', close, { once: true });
  // 화면에 아이 모습을 비추지 않는 무대: 이 상자를 카메라 화면이라고 여기고 손의 자리를 찾습니다
  const over = (el) => { frame = el; video.classList.add('unseen'); el.append(video); };
  return { video, how, hands, over, moving: () => amount, close, watch(items, { hold = 450, rest = 600, onHover } = {}) {
    if (closed) return () => {};
    let fill;
    const run = (now, elapsed, whole, view, area) => {
      const handMode = how() === 'hands', seen = handMode ? hands() : [];
      const touched = items.map(({ el }) => {
        const box = el.getBoundingClientRect();
        return handMode ? seen.some((point) => inside(point, box, .12)) : whole < .45 && motionRatio(mask, box, area, view) > .12;
      });
      fill = fillHold(fill, touched, now, elapsed, readyAt, hold);
      const { clicked, levels } = fill;
      for (let i = 0; i < items.length && watcher === run; i++) onHover?.(items[i], hold > 0 ? levels[i] / hold : Number(i === clicked));
      if (clicked < 0 || watcher !== run) return;
      watcher = null;
      readyAt = now + rest;
      items[clicked].el.click();
    };
    watcher = run;
    return () => { if (watcher === run) watcher = null; };
  } };
}

// 카메라가 늦거나 허용 창에 아무도 답하지 않아도 놀이는 기다리지 않습니다 (늦게 온 카메라는 바로 끕니다)
function openCamera(signal, limit) {
  return new Promise((ok, no) => {
    let over = false;
    const end = (fn, v) => { if (over) return; over = true; clearTimeout(t); signal?.removeEventListener('abort', none); fn(v); };
    const none = () => end(ok, null), t = setTimeout(none, limit);
    signal?.addEventListener('abort', none, { once: true });
    devices().getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }, audio: false })
      .then((stream) => { if (over || signal?.aborted) { stopTracks(stream); none(); } else end(ok, stream); }, (e) => end(no, e));
  });
}

export async function openEyes(signal, limit = 4000) {
  if (signal?.aborted || !canSee()) return null;
  let stream;
  try {
    stream = await openCamera(signal, limit);
    if (!stream || signal?.aborted) { stopTracks(stream); return null; }
    const video = document.createElement('video');
    video.defaultMuted = video.muted = video.playsInline = video.autoplay = true;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    video.srcObject = stream;
    const playing = video.play();
    const eyes = cameraEyes(video, stream, signal, ctx);
    allowed = true;
    playing?.catch(eyes.close);
    return eyes;
  } catch (e) {
    stopTracks(stream);
    if (!stream && !signal?.aborted) remember(e ?? undefined);
    return null;
  }
}
