// 아이 말소리 듣기.
//  hear : 브라우저 음성 인식(SpeechRecognition) — 무슨 말인지 알아듣고 대답합니다.
//         브라우저에 따라 소리가 구글·애플 서버로 전송되어 처리될 수 있습니다.
//  echo : 기기 안에서 잠깐 녹음해서 바로 들려줍니다. 저장·전송하지 않습니다.
//  none : 마이크를 쓸 수 없을 때. "말했어요" 단추나 그림 누르기로 놉니다.
import { state } from './store.js';
import { context, route } from './audio.js';
import { pick } from './match.js';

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

const SETTLE = 550; // 알아들은 뒤에도 아이가 말을 이어 가는지 잠깐 기다립니다
function recognize(answers, signal, onText, enough, lang) {
  return new Promise((resolve) => {
    const r = new SR();
    r.lang = lang;
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 5;
    let text = '', heard = false, over = false, last = null, guesses = [], settle = 0;
    const done = (extra = {}) => {
      if (over) return;
      over = true;
      clearTimeout(stop); clearTimeout(kill); clearTimeout(settle);
      try { r.abort(); } catch { /* 이미 끝남 */ }
      resolve({ heard, match: last, text, guesses, ...extra });
    };
    const stop = setTimeout(() => { try { r.stop(); } catch { done(); } }, 8000);
    const kill = setTimeout(done, 10500);
    signal?.addEventListener('abort', () => done(), { once: true });
    r.onspeechstart = () => { heard = true; };
    r.onresult = (e) => {
      const alts = [];
      let final = false;
      const said = Array.from(e.results, (res) => res[0].transcript.trim()).join(' ').trim(); // 이어서 한 말 전체
      for (const res of e.results) { for (const alt of res) alts.push(alt.transcript); final ||= res.isFinal; }
      if (alts.some((t) => t.trim())) { heard = true; text = said; guesses = [...new Set([said, ...alts.map((t) => t.trim())].filter(Boolean))].slice(0, 5); onText?.(said); }
      last = pick(alts, answers) || last;
      // 말이 끝났으면 바로, 확실히 알아들었으면 말을 끊지 않게 잠깐 기다렸다가 반응합니다.
      clearTimeout(settle);
      if (final) done();
      else if (enough ? enough(guesses) : last?.score >= 0.95) settle = setTimeout(done, SETTLE);
    };
    r.onnomatch = () => { heard = true; };
    r.onerror = (e) => {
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
      if ((heard && t - voicedAt > 900) || t - t0 > 7500) return ok();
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
