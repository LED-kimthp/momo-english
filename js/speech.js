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

const SR = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && globalThis.MediaRecorder);
let srBroken = false;
let micDenied = false;
let noMic = false;

export function mode() {
  if (state.set.mic === 'off' || micDenied) return 'none';
  if (state.set.mic === 'hear' && SR && !srBroken) return 'hear';
  return canRecord() ? 'echo' : 'none';
}
export const denied = () => micDenied;
export const missing = () => noMic;
export function retryMic() { micDenied = false; srBroken = false; noMic = false; }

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

// → { heard, match, text, blob, changed }  changed: 듣는 방식이 바뀌었으니 다시 물어봐 주세요
// onText(글): 듣는 동안 받아 적은 말, enough(글들): 이만하면 다 말한 것인지 (문장을 기다릴 때)
// lang: 아이 이름을 들을 때만 ko-KR
export async function listen({ answers = [], signal, onLevel, onText, enough, lang = 'en-US' } = {}) {
  const how = mode();
  route('play-and-record');
  try {
    if (how === 'hear') return await recognize(answers, signal, onText, enough, lang);
    if (how === 'echo') return await record(signal, onLevel);
    return { heard: false, match: null, changed: true };
  } finally { route('playback'); }
}

function recognize(answers, signal, onText, enough, lang) {
  return new Promise((resolve) => {
    const r = new SR();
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
      resolve({ heard, match: last, text, guesses, ...extra });
    };
    const abort = () => done();
    const stop = () => {
      clearTimeout(limit); clearTimeout(silence); clearTimeout(settle);
      kill = setTimeout(done, STOP_GRACE);
      try { r.stop(); } catch { done(); }
    };
    const limit = setTimeout(stop, HEAR_LIMIT);
    if (signal?.aborted) return done();
    silence = setTimeout(stop, NO_SPEECH);
    signal?.addEventListener('abort', abort, { once: true });
    r.onspeechstart = () => {
      if (over || kill || speechStarted) return;
      heard = speechStarted = true;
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
    r.onerror = (e) => {
      if (over) return;
      if (e.error === 'not-allowed') { micDenied = true; done({ changed: true }); }
      else if (['service-not-allowed', 'network', 'language-not-supported', 'audio-capture'].includes(e.error)) { srBroken = true; done({ changed: true }); }
      else done(); // no-speech, aborted
    };
    r.onend = () => done();
    try { r.start(); } catch { srBroken = true; done({ changed: true }); }
  });
}

async function record(signal, onLevel) {
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  } catch {
    micDenied = true;
    return { heard: false, match: null, changed: true };
  }
  const ctx = context();
  let rec;
  try { rec = new MediaRecorder(stream); rec.start(); } catch {
    micDenied = true;
    stream.getTracks().forEach((t) => t.stop());
    return { heard: false, match: null, changed: true };
  }
  const src = ctx.createMediaStreamSource(stream);
  const an = ctx.createAnalyser();
  an.fftSize = 1024;
  src.connect(an);
  const parts = [];
  rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
  const buf = new Float32Array(an.fftSize);
  const t0 = performance.now();
  let floor = 0.01, loudMs = 0, voicedAt = 0, prev = t0;
  await new Promise((ok) => {
    const tick = () => {
      if (signal?.aborted) return ok();
      an.getFloatTimeDomainData(buf);
      const v = Math.sqrt(buf.reduce((s, x) => s + x * x, 0) / buf.length);
      const t = performance.now();
      if (t - t0 < 250) floor = Math.max(floor, Math.min(v, 0.04));
      else if (v > Math.max(0.018, floor * 2.2)) { loudMs += t - prev; voicedAt = t; }
      prev = t;
      onLevel?.(Math.min(1, v * 9));
      const heard = loudMs > 140;
      if ((heard && t - voicedAt >= RECORD_PAUSE) || t - t0 >= RECORD_LIMIT) return ok();
      setTimeout(tick, 40);
    };
    tick();
  });
  const stopped = new Promise((ok) => { rec.onstop = ok; });
  rec.stop();
  await stopped;
  stream.getTracks().forEach((t) => t.stop());
  src.disconnect();
  const heard = loudMs > 140;
  return { heard, match: null, blob: heard ? new Blob(parts, { type: rec.mimeType }) : null };
}
