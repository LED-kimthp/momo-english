// 배경음악: 이 앱을 위해 지은 흥겨운 피아노 곡. 소리 파일 없이 그 자리에서 만들어 냅니다.
// 모모가 말할 때는 작아지고, 아이 말을 들을 때는 꺼집니다.
import { state } from './store.js';
import { context, onTalk } from './audio.js';

export const RATE = 24000;
const BEAT = 60 / 116;
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (s) => NOTE[s[0]] + (s[1] === '#' ? 1 : 0) + 12 * (Number(s.at(-1)) + 1);

// 화음: [첫 박 낮은음, 셋째 박 낮은음, 둘째·넷째 박 화음]
const CHORD = {
  C: ['C3', 'G2', 'G3 C4 E4'], Am: ['A2', 'E2', 'A3 C4 E4'], F: ['F2', 'C3', 'A3 C4 F4'], G: ['G2', 'D3', 'G3 B3 F4'],
  Dm: ['D3', 'A2', 'A3 D4 F4'], D7: ['D3', 'A2', 'F#3 C4 D4'],
};
// 마디: 화음(둘이면 반씩)과 여덟 칸의 멜로디. 점은 쉼표입니다.
const A = ['C  | E5 . G5 . C6 A5 G5 .', 'Am | E5 . G5 A5 . G5 E5 .', 'F  | F5 . A5 . C6 A5 F5 .', 'G  | G5 F5 E5 D5 . B4 D5 .',
  'C  | E5 . G5 . C6 A5 G5 .', 'Am | A5 . C6 D6 . C6 A5 .'];
const TURN = ['F G | C6 A5 F5 . B5 G5 D5 .', 'C  | C5 E5 G5 C6 . . . .'];
const END = ['Dm G | D5 F5 A5 . G5 B5 D6 .', 'C  | C6 . G5 E5 C5 . . .'];
const B = ['F  | A5 . . A5 C6 . A5 .', 'C  | G5 . . G5 C6 . G5 .', 'F  | A5 . C6 . F6 . D6 C6', 'C  | G5 A5 G5 E5 . . . .',
  'D7 | F#5 . A5 . D6 C6 A5 .', 'G  | B5 . G5 . D5 . . .', 'Dm | D5 . F5 . A5 F5 D5 .', 'G  | G5 A5 B5 D6 . B5 G5 .'];
const SONG = [...A, ...TURN, ...A, ...END, ...B, ...A, ...END];

export function compose() {
  const notes = [];
  SONG.forEach((bar, i) => {
    const [chords, tune] = bar.split('|').map((s) => s.trim().split(/\s+/));
    const at = i * 4;
    for (let b = 0; b < 4; b++) {
      const [low, fifth, mid] = CHORD[chords[Math.min(chords.length - 1, Math.floor(b * chords.length / 4))]];
      if (b % 2) for (const n of mid.split(' ')) notes.push({ t: at + b, d: 0.45, m: midi(n), v: 0.3 });
      else notes.push({ t: at + b, d: 0.8, m: midi(b && chords.length === 1 ? fifth : low), v: 0.55 });
    }
    tune.forEach((n, k) => { // 뒤 칸을 조금 늦춰서 통통 튀게
      if (n !== '.') notes.push({ t: at + Math.floor(k / 2) + (k % 2 ? 0.62 : 0), d: tune[k + 1] === '.' ? 0.95 : 0.55, m: midi(n), v: k % 4 ? 0.62 : 0.74 });
    });
  });
  return { notes: notes.map((n) => ({ ...n, t: n.t * BEAT, d: n.d * BEAT })), length: SONG.length * 4 * BEAT };
}

// 피아노 한 음: 배음마다 다른 빠르기로 잦아들고, 처음에 해머 소리가 살짝 납니다
function piano(m, seconds) {
  const f = 440 * 2 ** ((m - 69) / 12), out = new Float32Array(Math.ceil(seconds * RATE));
  for (let p = 1; p <= 7; p++) {
    const fp = f * p * Math.sqrt(1 + 0.0004 * p * p);
    if (fp > RATE * 0.42) break;
    const amp = [0, 1, 0.52, 0.3, 0.17, 0.09, 0.06, 0.035][p] * (m > 76 && p > 2 ? 0.6 : 1), fall = (1.7 + p * 0.95) * (f / 260) ** 0.45;
    const w = (2 * Math.PI * fp) / RATE;
    for (let i = 0; i < out.length; i++) out[i] += amp * Math.exp((-fall * i) / RATE) * Math.sin(w * i);
  }
  for (let i = 0; i < RATE * 0.012; i++) out[i] = out[i] * Math.min(1, i / (RATE * 0.003)) + Math.sin(i * 12.9898) * 0.05 * (1 - i / (RATE * 0.012));
  return out;
}

export function render() {
  const { notes, length } = compose();
  const out = new Float32Array(Math.round(length * RATE)), keys = new Map(), free = Math.round(RATE * 0.09);
  for (const { t, d, m, v } of notes) {
    if (!keys.has(m)) keys.set(m, piano(m, 1.1));
    const key = keys.get(m), from = Math.round(t * RATE), hold = Math.round(d * RATE);
    for (let i = 0; i < Math.min(key.length, hold + free * 4); i++) // 끝에서 넘친 소리는 처음으로 이어집니다
      out[(from + i) % out.length] += key[i] * v * (i < hold ? 1 : Math.exp(-(i - hold) / free));
  }
  let peak = 0;
  for (const x of out) peak = Math.max(peak, Math.abs(x));
  for (let i = 0; i < out.length; i++) out[i] *= 0.9 / peak;
  return out;
}

let gain = null, talking = false, hearing = false, resting = false;
const LOUD = 0.17;
export function tuneMusic(change = {}) {
  if ('hearing' in change) hearing = change.hearing;
  if ('resting' in change) resting = change.resting;
  if (!gain) return;
  const off = !state.set.music || hearing || resting || document.hidden;
  const ctx = context();
  gain.gain.cancelScheduledValues(ctx.currentTime);
  gain.gain.setTargetAtTime(off ? 0 : talking ? LOUD * 0.3 : LOUD, ctx.currentTime, off || talking ? 0.05 : 0.35);
}
export function startMusic() {
  const ctx = context();
  if (gain || !ctx) return;
  gain = ctx.createGain();
  gain.gain.value = 0;
  gain.connect(ctx.destination);
  onTalk((on) => { talking = on; tuneMusic(); });
  document.addEventListener('visibilitychange', () => tuneMusic());
  setTimeout(() => { // 첫 인사가 끊기지 않게 조금 뒤에 만듭니다
    const data = render(), buffer = ctx.createBuffer(1, data.length, RATE), src = ctx.createBufferSource();
    buffer.copyToChannel(data, 0);
    src.buffer = buffer;
    src.loop = true;
    src.connect(gain);
    src.start();
    tuneMusic();
  }, 60);
}
