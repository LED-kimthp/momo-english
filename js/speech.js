// 아이 말소리 듣기.
//  hear : 브라우저 음성 인식(SpeechRecognition) — 무슨 말인지 알아듣고 대답합니다.
//         브라우저에 따라 소리가 구글·애플 서버로 전송되어 처리될 수 있습니다.
//  echo : 기기 안에서 잠깐 녹음해서 바로 들려줍니다. 저장·전송하지 않습니다.
//  none : 마이크를 쓸 수 없을 때. "말했어요" 단추나 그림 누르기로 놉니다.
import { state } from './store.js';
import { context, route } from './audio.js';
import { pick } from './match.js';

const SURE_PAUSE = 450; // 확실히 알아들은 뒤 기다리는 시간
const SHORT_PAUSE = 1100; // 알아듣지 못한 짧은 말 뒤 기다리는 시간
const SENTENCE_PAUSE = 1500; // 문장의 나머지를 기다리는 시간
const NO_SPEECH = 5500; // 첫 말소리를 기다리는 시간
const NO_TEXT = 2500; // 말소리가 난 뒤 첫 글을 기다리는 시간
const HEAR_LIMIT = 8000; // 음성 인식을 듣는 최대 시간
const STOP_GRACE = 900; // 듣기를 멈춘 뒤 결과를 기다리는 시간
const RECORD_PAUSE = 750; // 녹음 중 말소리 뒤 조용한 시간
const RECORD_LIMIT = 6000; // 녹음하는 최대 시간
const VOICE_WAIT = 200; // 녹음을 멈춘 뒤 소리를 꺼내는 최대 시간

const SR = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && globalThis.MediaRecorder);
let srBroken = false;
let micDenied = false;
let noMic = false;
let keepFailed = false, keepSilent = 0;

export function mode() {
  if (state.set.mic === 'off' || micDenied) return 'none';
  if (state.set.mic === 'hear' && SR && !srBroken) return 'hear';
  return canRecord() ? 'echo' : 'none';
}
export const denied = () => micDenied;
export const missing = () => noMic;
export function retryMic() { micDenied = false; srBroken = false; noMic = false; }

export function canKeep() {
  if (keepFailed || keepSilent >= 2 || mode() !== 'hear' || !canRecord()) return false;
  if (!globalThis.AudioContext && !globalThis.webkitAudioContext) return false;
  const { userAgent = '', userAgentData, maxTouchPoints } = navigator;
  const device = `${userAgent} ${userAgentData?.platform || ''}`;
  // iPad는 데스크톱 사이트에서 Mac으로 보일 수 있습니다.
  return !/Android|iPhone|iPad|iPod/i.test(device) && !(/Mac/i.test(device) && maxTouchPoints > 1);
}

// 큰 화면 놀이를 시작할 때 어른이 있는 동안 허용을 받고, 마이크가 있는지도 봅니다
export async function askMic() {
  if (mode() === 'none' || !navigator.mediaDevices?.getUserMedia) return;
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: true });
    s.getTracks().forEach((t) => t.stop());
  } catch (e) {
    micDenied = true;
    noMic = e?.name === 'NotFoundError';
  }
}

// → { heard, match, text, blob, voice, changed }  changed: 듣는 방식이 바뀌었으니 다시 물어봐 주세요
// onSound(): 목소리가 나기 시작함, onText(글): 듣는 동안 받아 적은 말, enough(글들): 이만하면 다 말한 것인지 (문장을 기다릴 때)
// lang: 아이 이름을 들을 때만 ko-KR
export async function listen({ answers = [], signal, onLevel, onText, onSound, enough, lang = 'en-US', keep = false } = {}) {
  const how = mode();
  route('play-and-record');
  try {
    if (how === 'hear') {
      if (keep && canKeep() && !signal?.aborted) return await recognizeAndKeep(answers, signal, onText, enough, lang, onLevel, onSound);
      return { ...await recognize(answers, signal, onText, enough, lang, null, onSound), voice: null };
    }
    if (how === 'echo') return await record(signal, onLevel);
    return { heard: false, match: null, voice: null, changed: true };
  } finally { route('playback'); }
}

function recognize(answers, signal, onText, enough, lang, recording, onSound) {
  return new Promise((resolve) => {
    let r;
    try { r = new SR(); } catch { srBroken = true; return resolve({ heard: false, match: null, text: '', guesses: [], changed: true }); }
    r.lang = lang;
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 5;
    let text = '', heard = false, over = false, last = null, guesses = [];
    let speechStarted = false, silence, settle, kill;
    const done = (extra = {}) => {
      if (over) return;
      over = true;
      clearTimeout(limit); clearTimeout(silence); clearTimeout(settle); clearTimeout(kill);
      signal?.removeEventListener('abort', abort);
      try { r.abort(); } catch { /* 이미 끝남 */ }
      if (!signal?.aborted && !extra.changed && !extra.keepConflict) recording?.finish();
      resolve({ heard, match: last, text, guesses, ...extra });
    };
    const abort = () => done();
    const stop = () => {
      clearTimeout(limit); clearTimeout(silence); clearTimeout(settle);
      kill = setTimeout(done, STOP_GRACE);
      try { r.stop(); } catch { done(); }
      if (!signal?.aborted) recording?.finish();
    };
    const limit = setTimeout(stop, HEAR_LIMIT);
    if (signal?.aborted) return done();
    silence = setTimeout(stop, NO_SPEECH);
    signal?.addEventListener('abort', abort, { once: true });
    r.onspeechstart = () => {
      if (over || kill || speechStarted) return;
      heard = speechStarted = true;
      if (!signal?.aborted) onSound?.();
      if (text) return;
      clearTimeout(silence);
      silence = setTimeout(stop, NO_TEXT);
    };
    r.onresult = (e) => {
      if (over) return;
      const alts = [];
      let final = false;
      const said = Array.from(e.results, (res) => res[0].transcript.trim()).join(' ').trim(); // 이어서 한 말 전체
      for (const res of e.results) { for (const alt of res) alts.push(alt.transcript); final ||= res.isFinal; }
      if (kill && !final) return;
      const changed = !!said && said !== text;
      if (said) {
        heard = true;
        text = said;
        guesses = [...new Set([said, ...alts.map((t) => t.trim())].filter(Boolean))].slice(0, 5);
        clearTimeout(silence);
      }
      const match = pick(alts, answers);
      last = match || last;
      if (said) onText?.(said);
      if (over) return;
      if (final) done();
      else if (changed) {
        clearTimeout(settle);
        const sure = enough ? enough(guesses) : match?.score >= 0.95;
        const pause = sure ? SURE_PAUSE : enough ? SENTENCE_PAUSE : SHORT_PAUSE;
        if (!over) settle = setTimeout(enough && sure ? done : stop, pause); // 문장을 다 말했으면 바로, 아니면 뒤에 붙은 말까지 마저 받아 적고
      }
    };
    r.onnomatch = () => { if (!over) heard = true; };
    r.onspeechend = () => { if (!over) recording?.finish(); };
    r.onerror = (e) => {
      if (over) return;
      if (e.error === 'not-allowed') { micDenied = true; done({ changed: true }); }
      else if (e.error === 'audio-capture' && recording?.active()) done({ keepConflict: true });
      else if (['service-not-allowed', 'network', 'language-not-supported', 'audio-capture'].includes(e.error)) { srBroken = true; done({ changed: true }); }
      else done(); // no-speech, aborted
    };
    r.onend = () => done();
    try { r.start(); } catch { srBroken = true; done({ changed: true }); }
    if (!over) recording?.start();
  });
}

const stopMic = (stream) => stream.getTracks().forEach((t) => t.stop());

function openMic(signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return resolve(null);
    const stop = () => resolve(null);
    signal?.addEventListener('abort', stop, { once: true });
    Promise.resolve().then(() => {
      if (signal?.aborted) return null;
      return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    }).then((stream) => {
      signal?.removeEventListener('abort', stop);
      if (signal?.aborted) { if (stream) stopMic(stream); resolve(null); }
      else resolve(stream);
    }, (error) => {
      signal?.removeEventListener('abort', stop);
      reject(error);
    });
  });
}

function capture(stream, onLevel, onFrame) {
  const ctx = context();
  const parts = [];
  let rec, src, an, tick, ended = false, settle;
  const result = new Promise((resolve) => { settle = resolve; });
  const stop = () => {
    if (ended) return;
    ended = true;
    clearInterval(tick);
    src?.disconnect(); an?.disconnect();
    try { if (rec && rec.state !== 'inactive') rec.stop(); } catch { /* 이미 끝남 */ }
    stopMic(stream);
  };
  const finish = (blob) => {
    if (rec) rec.onstop = rec.onerror = rec.ondataavailable = null;
    parts.length = 0;
    settle(blob);
  };
  const discard = () => { stop(); finish(null); };
  try {
    rec = new MediaRecorder(stream);
    if (onLevel || onFrame) {
      src = ctx.createMediaStreamSource(stream);
      an = ctx.createAnalyser();
      an.fftSize = 1024;
      src.connect(an);
    }
    rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    rec.onstop = () => {
      if (!ended) return discard();
      finish(parts.length ? new Blob(parts, { type: rec.mimeType }) : null);
    };
    rec.onerror = discard;
    rec.start();
    if (an) {
      const buf = new Float32Array(an.fftSize);
      tick = setInterval(() => {
        an.getFloatTimeDomainData(buf);
        const v = Math.sqrt(buf.reduce((s, x) => s + x * x, 0) / buf.length);
        onFrame?.(v);
        onLevel?.(Math.min(1, v * 9));
      }, 40);
    }
  } catch (e) { discard(); throw e; }
  return { ctx, result, stop, discard, active: () => !ended };
}

function trimSpeech(ctx, buffer) {
  // 짧게 나눠 말소리가 있는 첫 구간과 마지막 구간을 찾습니다.
  const { length, sampleRate, numberOfChannels } = buffer;
  const step = Math.ceil(sampleRate * 0.02);
  const rms = new Float32Array(Math.ceil(length / step));
  const channels = Array.from({ length: numberOfChannels }, (_, i) => buffer.getChannelData(i));
  let peak = 0;
  for (let i = 0; i < rms.length; i++) {
    const start = i * step, end = Math.min(length, start + step);
    for (const data of channels) {
      let sum = 0;
      for (let j = start; j < end; j++) sum += data[j] ** 2;
      rms[i] = Math.max(rms[i], Math.sqrt(sum / (end - start)));
    }
    peak = Math.max(peak, rms[i]);
  }
  const threshold = Math.max(0.003, Math.min(0.018, peak * 0.12));
  const first = rms.findIndex((v) => v >= threshold);
  if (first < 0) return null;
  const last = rms.findLastIndex((v) => v >= threshold);
  const pad = Math.ceil(sampleRate * 0.12);
  const start = Math.max(0, first * step - pad), end = Math.min(length, (last + 1) * step + pad);
  if (start === 0 && end === length) return buffer;
  const trimmed = ctx.createBuffer(numberOfChannels, end - start, sampleRate);
  channels.forEach((data, i) => trimmed.copyToChannel(data.subarray(start, end), i));
  return trimmed;
}

function finishRecording(mic, signal, trim) {
  return new Promise((resolve) => {
    const deadline = performance.now() + VOICE_WAIT;
    let blob = null, over = false;
    const end = (voice, decoded = false) => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
      mic.discard();
      resolve({ blob, voice, decoded });
    };
    const cancel = () => { blob = null; end(null); };
    const timer = setTimeout(() => end(null), VOICE_WAIT);
    if (signal?.aborted) return cancel();
    signal?.addEventListener('abort', cancel, { once: true });
    mic.stop();
    mic.result.then(async (data) => {
      if (over || !data) return end(null);
      blob = data;
      const bytes = await blob.arrayBuffer();
      if (over || performance.now() >= deadline) return end(null);
      const buffer = await mic.ctx.decodeAudioData(bytes);
      if (over || performance.now() >= deadline) return end(null);
      const voice = trim ? trimSpeech(mic.ctx, buffer) : buffer;
      if (performance.now() >= deadline) return end(null);
      end(voice, true);
    }).catch(() => end(null));
  });
}

async function recognizeAndKeep(answers, signal, onText, enough, lang, onLevel, onSound) {
  const ac = new AbortController();
  let mic, saved, opening = false, tookPart = false;
  const cancel = () => { ac.abort(); mic?.discard(); };
  const finish = () => {
    if (saved || ac.signal.aborted) return;
    if (!mic) { if (opening) keepFailed = true; cancel(); return; } // 늦게 열린 마이크를 기다리지 않습니다.
    tookPart = mic.active();
    saved = finishRecording(mic, ac.signal, true);
  };
  const start = () => {
    opening = true;
    openMic(ac.signal).then((stream) => {
      if (!stream) return;
      if (ac.signal.aborted) return stopMic(stream);
      mic = capture(stream, onLevel);
    }).catch(() => { if (!ac.signal.aborted) keepFailed = true; }).finally(() => { opening = false; });
  };
  const active = () => opening || mic?.active() || tookPart;
  signal?.addEventListener('abort', cancel, { once: true });
  try {
    const r = await recognize(answers, signal, onText, enough, lang, { start, finish, active }, onSound);
    if (r.keepConflict) {
      keepFailed = true;
      cancel();
      // 마이크가 부딪히면 같은 차례에 음성 인식만 다시 켭니다.
      return { ...await recognize(answers, signal, onText, enough, lang, null, onSound), voice: null };
    }
    if (r.changed) return { ...r, voice: null };
    if (tookPart && !signal?.aborted) keepSilent = r.heard ? 0 : keepSilent + 1;
    const recording = await saved;
    if (recording && !recording.decoded && !signal?.aborted) keepFailed = true;
    return { ...r, voice: signal?.aborted ? null : recording?.voice ?? null };
  } finally {
    signal?.removeEventListener('abort', cancel);
    cancel();
  }
}

async function record(signal, onLevel) {
  const empty = { heard: false, match: null, blob: null, voice: null };
  let mic;
  try {
    const stream = await openMic(signal);
    if (!stream) return empty;
    if (signal?.aborted) { stopMic(stream); return empty; }
    const t0 = performance.now();
    let floor = 0.01, loudMs = 0, voicedAt = 0, prev = t0, stop;
    const quiet = new Promise((resolve) => { stop = resolve; });
    mic = capture(stream, onLevel, (v) => {
      const t = performance.now();
      if (t - t0 < 250) floor = Math.max(floor, Math.min(v, 0.04));
      else if (v > Math.max(0.018, floor * 2.2)) { loudMs += t - prev; voicedAt = t; }
      prev = t;
      if (loudMs > 140 && t - voicedAt >= RECORD_PAUSE) stop();
    });
    const limit = setTimeout(stop, RECORD_LIMIT);
    signal?.addEventListener('abort', stop, { once: true });
    try { await Promise.race([quiet, mic.result]); } finally {
      clearTimeout(limit);
      signal?.removeEventListener('abort', stop);
    }
    if (signal?.aborted) return empty;
    if (!mic.active()) throw new Error('녹음이 멈췄어요');
    if (loudMs <= 140) return empty;
    const { blob, voice } = await finishRecording(mic, signal, false);
    return signal?.aborted ? empty : { ...empty, heard: true, blob, voice };
  } catch {
    if (signal?.aborted) return empty;
    micDenied = true;
    return { ...empty, changed: true };
  } finally { mic?.discard(); }
}
