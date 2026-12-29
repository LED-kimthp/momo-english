// 영어 음성 재생 + 효과음. 음성은 audio/*.mp3, 효과음은 그 자리에서 만들어 냅니다.
import { asset, aborted } from './ui.js';
import { clips } from './content.js';

const TEXT = new Map(clips().map((c) => [c.id, c.text]));
const cache = new Map();
const levels = new Set();
let ctx, voiceBus, meter, fxBus, now = null;

export const context = () => ctx;
const talkers = new Set(); // 모모가 말하는 동안 배경음악을 줄이려고 알려 줍니다
export const onTalk = (fn) => talkers.add(fn);
const talk = (on) => talkers.forEach((fn) => fn(on));
export const onLevel = (fn, signal) => { levels.add(fn); signal?.addEventListener('abort', () => levels.delete(fn), { once: true }); };

export function route(type) { // iPhone 무음 스위치·통화 스피커 문제를 피하기 위한 설정
  try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* 지원 안 함 */ }
}

export function unlock() {
  if (!ctx) {
    route('playback');
    ctx = new (globalThis.AudioContext || globalThis.webkitAudioContext)();
    voiceBus = ctx.createGain();
    meter = ctx.createAnalyser();
    meter.fftSize = 512;
    voiceBus.connect(meter).connect(ctx.destination);
    fxBus = ctx.createGain();
    fxBus.gain.value = 0.5;
    fxBus.connect(ctx.destination);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) ctx.resume(); });
  }
  return ctx.resume();
}

async function bytes(url) {
  if (url.startsWith('data:')) return Uint8Array.from(atob(url.split(',')[1]), (c) => c.charCodeAt(0)).buffer;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.arrayBuffer();
}
export function load(id) {
  if (!cache.has(id)) {
    const p = bytes(asset(`audio/${id}.mp3`)).then((b) => ctx.decodeAudioData(b));
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return cache.get(id);
}
export const preload = (ids) => ids.forEach((id) => load(id).catch(() => {}));

export function hush() { now?.(); }

function mouth(playing) {
  const buf = new Uint8Array(meter.fftSize);
  let frame;
  const tick = () => {
    if (now !== playing) return;
    meter.getByteTimeDomainData(buf);
    let sum = 0;
    for (const v of buf) sum += ((v - 128) / 128) ** 2;
    const v = Math.min(1, Math.sqrt(sum / buf.length) * 4.5);
    levels.forEach((f) => f(v));
    if (now === playing) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(frame); levels.forEach((f) => f(0)); };
}

const voiceRate = (as) => as === 'mouse' ? 1.45 : as === 'giant' ? 0.72 : 1;
const echoes = [[0.17, 0.28], [0.34, 0.14]];
const voiceDuration = (buffer, as) => buffer.duration / voiceRate(as) + (as === 'cave' ? echoes.at(-1)[0] : 0);

function voiceGain(buffer) {
  let peak = 0, sum = 0;
  for (let i = 0; i < buffer.numberOfChannels; i++) {
    for (const v of buffer.getChannelData(i)) {
      peak = Math.max(peak, Math.abs(v));
      sum += v * v;
    }
  }
  const rms = Math.sqrt(sum / (buffer.length * buffer.numberOfChannels));
  // 작은 말은 살리고, 메아리가 겹쳐도 갑자기 커지지 않게 합니다.
  return peak ? Math.min(3, 0.10 / rms, 0.32 / peak) : 1;
}

function playBuffer(buffer, signal, lips, as) {
  return new Promise((ok, no) => {
    if (signal?.aborted) return no(aborted());
    hush();
    const duration = voiceDuration(buffer, as);
    const taps = as === 'cave' ? [[0, 1], ...echoes] : [[0, 1]];
    const nodes = [], sources = [];
    let output = voiceBus, envelope, gain, robot, timer, shutMouth;
    if (as !== undefined) {
      output = ctx.createGain();
      envelope = output.gain;
      gain = voiceGain(buffer);
      nodes.push(output);
      output.connect(voiceBus);
    }
    if (as === 'robot') {
      const mod = ctx.createGain(), depth = ctx.createGain();
      robot = ctx.createOscillator();
      robot.frequency.value = 38;
      mod.gain.value = 0.55;
      depth.gain.value = 0.45;
      robot.connect(depth).connect(mod.gain);
      mod.connect(output);
      output = mod;
      nodes.push(robot, depth, mod);
    }
    for (const [delay, volume] of taps) {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = voiceRate(as);
      if (delay) {
        const echo = ctx.createGain();
        echo.gain.value = volume;
        src.connect(echo).connect(output);
        nodes.push(echo);
      } else src.connect(output);
      nodes.push(src);
      sources.push({ src, delay });
    }
    const last = sources.at(-1).src;
    const end = () => {
      if (now !== end) return;
      now = null;
      clearTimeout(timer);
      last.onended = null;
      signal?.removeEventListener('abort', end);
      for (const { src } of sources) { try { src.stop(); } catch { /* 이미 끝남 */ } }
      try { robot?.stop(); } catch { /* 이미 끝남 */ }
      nodes.forEach((node) => node.disconnect());
      shutMouth?.();
      talk(false);
      signal?.aborted ? no(aborted()) : ok();
    };
    now = end;
    talk(true);
    if (now !== end || signal?.aborted) return end();
    last.onended = end;
    // 소리 장치가 멈춰 있어도 놀이가 멈추지 않게
    timer = setTimeout(end, duration * 1000 + 700);
    signal?.addEventListener('abort', end, { once: true });
    const at = ctx.currentTime;
    try {
      if (envelope) {
        envelope.setValueAtTime(0, at);
        envelope.linearRampToValueAtTime(gain, at + Math.min(0.012, duration / 3));
        envelope.setValueAtTime(gain, at + duration - Math.min(0.025, duration / 3));
        envelope.linearRampToValueAtTime(0, at + duration);
      }
      robot?.start(at);
      for (const { src, delay } of sources) src.start(at + delay);
      if (lips) shutMouth = mouth(end);
    } catch (error) { no(error); end(); }
  });
}

export function playVoice(buffer, signal, as = 'me') {
  return playBuffer(buffer, signal, false, as);
}

function robot(text, signal) { // 음성 파일을 못 읽을 때만 기기의 목소리를 씁니다
  return new Promise((ok, no) => {
    if (!globalThis.speechSynthesis || !text) return ok();
    if (signal?.aborted) return no(aborted());
    hush();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.85;
    const end = () => { // hush()로도 멈춥니다. 마이크가 켜진 뒤까지 소리가 남지 않게
      if (now !== end) return;
      now = null;
      clearTimeout(t);
      u.onend = u.onerror = null;
      signal?.removeEventListener('abort', end);
      speechSynthesis.cancel();
      talk(false);
      signal?.aborted ? no(aborted()) : ok();
    };
    now = end;
    talk(true);
    const t = setTimeout(end, 5000);
    u.onend = u.onerror = end;
    signal?.addEventListener('abort', end, { once: true });
    speechSynthesis.speak(u);
  });
}

// 아이 이름은 녹음해 둘 수 없어서 기기에 들어 있는 한국어 목소리로 부릅니다.
// 인터넷에서 소리를 만들어 오는 목소리는 쓰지 않습니다. 이름이 밖으로 나가지 않게요.
const korean = () => globalThis.speechSynthesis?.getVoices().find((v) => /^ko/i.test(v.lang) && v.localService);
try { korean(); } catch { /* 목소리 목록은 한 번 물어봐야 채워집니다 */ }
export const canCall = () => !!korean();
// 글로 못 알아듣는 이름은 아이가 말한 목소리 그대로 부릅니다. 창을 닫으면 사라지고, 어디에도 저장하지 않습니다
const voices = new WeakMap();
export const keepVoice = (kid, voice) => { if (kid && voice) voices.set(kid, voice); else if (kid) voices.delete(kid); };
export async function callKid(kid, signal, ask) {
  const own = kid && voices.get(kid);
  if (!own) return kid?.name && canCall() ? callName(kid.name, signal, ask) : false;
  await playVoice(own, signal);
  return true;
}
// → 정말로 불렀는지
export function callName(name, signal, ask = false) {
  return new Promise((ok, no) => {
    const voice = korean();
    if (signal?.aborted) return no(aborted());
    if (!voice || !name) return ok(false);
    hush();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(`${name}${ask ? '?' : '!'}`);
    Object.assign(u, { voice, lang: voice.lang, pitch: 1.4, rate: 0.9 });
    let beat = 0;
    const lips = setInterval(() => levels.forEach((f) => f(beat++ % 2 ? 0.1 : 0.6)), 130); // 모모 입도 함께 움직입니다
    const end = (stopped) => {
      if (now !== end) return;
      now = null;
      clearInterval(lips); clearTimeout(limit);
      levels.forEach((f) => f(0));
      talk(false);
      signal?.removeEventListener('abort', cut);
      if (stopped !== 'said') speechSynthesis.cancel();
      signal?.aborted ? no(aborted()) : ok(stopped === 'said');
    };
    const cut = () => end();
    const limit = setTimeout(cut, 4000); // 소리가 안 나는 기기에서도 멈추지 않게
    now = end;
    talk(true);
    u.onend = () => end('said');
    u.onerror = () => end('failed');
    signal?.addEventListener('abort', cut, { once: true });
    speechSynthesis.speak(u);
  });
}

// say('w-cat', signal) 또는 say(['yes-1', 'its-cat'], signal)
// onPlay(id, 초): 소리가 나기 시작할 때
export const textOf = (ids) => [ids].flat().map((id) => TEXT.get(id)).filter(Boolean).join(' ');
export async function say(ids, signal, onPlay, as) {
  for (const id of [ids].flat()) {
    let buffer = null;
    try { buffer = await load(id); } catch { /* 아래에서 대신 말함 */ }
    if (signal?.aborted) throw aborted();
    onPlay?.(id, buffer ? voiceDuration(buffer, as) : 1.5);
    if (buffer) await playBuffer(buffer, signal, !id.startsWith('ask-'), as);
    else await robot(TEXT.get(id), signal);
  }
}
export async function playBlob(blob, signal) {
  let buffer;
  try { buffer = await ctx.decodeAudioData(await blob.arrayBuffer()); } catch { return; }
  await playBuffer(buffer, signal, false);
}

// 효과음 -----------------------------------------------------------------
function tone(f, { to = f, t = 0.15, at = 0, type = 'sine', v = 0.5 } = {}) {
  const s = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, s);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), s + t);
  g.gain.setValueAtTime(0.0001, s);
  g.gain.exponentialRampToValueAtTime(v, s + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, s + t);
  o.connect(g).connect(fxBus);
  o.start(s);
  o.stop(s + t + 0.02);
}
function noise({ t = 0.1, at = 0, f = 1800, v = 0.5, q = 0.8 } = {}) {
  const s = ctx.currentTime + at;
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * t), ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const src = ctx.createBufferSource();
  src.buffer = b;
  const lp = ctx.createBiquadFilter();
  lp.type = 'bandpass'; lp.frequency.value = f; lp.Q.value = q;
  const g = ctx.createGain();
  g.gain.value = v;
  src.connect(lp).connect(g).connect(fxBus);
  src.start(s);
}
const FX = {
  tap: () => tone(520, { to: 700, t: 0.09, v: 0.3 }),
  pop: () => { noise({ t: 0.09, f: 1500, v: 1.2 }); tone(420, { to: 90, t: 0.12, v: 0.5 }); },
  star: () => [784, 988, 1319].forEach((f, i) => tone(f, { at: i * 0.08, t: 0.28, type: 'triangle', v: 0.4 })),
  no: () => tone(260, { to: 200, t: 0.18, type: 'triangle', v: 0.35 }),
  mic: () => tone(660, { to: 990, t: 0.12, v: 0.3 }),
  ask: () => { tone(523, { t: 0.13, type: 'triangle', v: 0.34 }); tone(659, { to: 988, at: 0.13, t: 0.24, type: 'triangle', v: 0.36 }); }, // 응? 하고 올라가는 소리
  echo: () => { tone(1250, { to: 2000, t: 0.08, v: 0.22 }); tone(1500, { to: 2500, at: 0.11, t: 0.09, v: 0.24 }); tone(2100, { to: 1300, at: 0.22, t: 0.1, v: 0.2 }); }, // 앵무새 짹짹
  munch: () => [0, 0.17, 0.34].forEach((at) => noise({ at, t: 0.1, f: 900, v: 1.4, q: 1.4 })),
  boing: () => tone(180, { to: 560, t: 0.24, type: 'triangle', v: 0.45 }),
  whoosh: () => noise({ t: 0.45, f: 600, v: 0.7, q: 0.5 }),
  burp: () => { for (let i = 0; i < 9; i++) tone(105 - i * 4 + (i % 2) * 22, { to: 70, at: i * 0.045, t: 0.07, type: 'sawtooth', v: 0.4 }); },
  tada: () => { [523, 659, 784].forEach((f, i) => tone(f, { at: i * 0.11, t: 0.2, type: 'triangle', v: 0.4 })); [1047, 784, 659].forEach((f) => tone(f, { at: 0.36, t: 0.7, type: 'triangle', v: 0.28 })); },
};
export function fx(name) { if (ctx) FX[name]?.(); }
