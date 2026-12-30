// 배경음악: 이 앱을 위해 지은 짧은 곡들. 소리 파일 없이 그 자리에서 만들어 냅니다. 놀이마다 곡이 다릅니다.
// 모모가 말할 때는 작아지고, 아이 말을 들을 때는 꺼지고, 큰일(fx의 tada, bang …)이 나면 잠깐 커지고 빨라집니다.
import { state } from './store.js';
import { context, onBig, onTalk } from './audio.js';

export const RATE = 24000;
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (s) => NOTE[s[0]] + (s[1] === '#' ? 1 : 0) + 12 * (Number(s.at(-1)) + 1);

// 화음: [첫 낮은음, 다음 낮은음, 화음]
const CHORD = {
  C: ['C3', 'G2', 'G3 C4 E4'], Am: ['A2', 'E2', 'A3 C4 E4'], F: ['F2', 'C3', 'A3 C4 F4'], G: ['G2', 'D3', 'G3 B3 F4'],
  Dm: ['D3', 'A2', 'A3 D4 F4'], D7: ['D3', 'A2', 'F#3 C4 D4'], Em: ['E2', 'B2', 'G3 B3 E4'], E7: ['E2', 'B2', 'G#3 B3 D4'],
  A7: ['A2', 'E2', 'G3 C#4 E4'], Gm: ['G2', 'D3', 'A#3 D4 G4'], Bb: ['A#2', 'F2', 'A#3 D4 F4'], C7: ['C3', 'G2', 'A#3 C4 E4'], CM: ['C3', 'G2', 'G3 B3 E4'],
};
// 마디: 화음(둘이면 반씩)과 반 박씩의 멜로디. 점은 쉼표입니다.
const A = ['C  | E5 . G5 . C6 A5 G5 .', 'Am | E5 . G5 A5 . G5 E5 .', 'F  | F5 . A5 . C6 A5 F5 .', 'G  | G5 F5 E5 D5 . B4 D5 .',
  'C  | E5 . G5 . C6 A5 G5 .', 'Am | A5 . C6 D6 . C6 A5 .'];
const TURN = ['F G | C6 A5 F5 . B5 G5 D5 .', 'C  | C5 E5 G5 C6 . . . .'];
const END = ['Dm G | D5 F5 A5 . G5 B5 D6 .', 'C  | C6 . G5 E5 C5 . . .'];
const B = ['F  | A5 . . A5 C6 . A5 .', 'C  | G5 . . G5 C6 . G5 .', 'F  | A5 . C6 . F6 . D6 C6', 'C  | G5 A5 G5 E5 . . . .',
  'D7 | F#5 . A5 . D6 C6 A5 .', 'G  | B5 . G5 . D5 . . .', 'Dm | D5 . F5 . A5 F5 D5 .', 'G  | G5 A5 B5 D6 . B5 G5 .'];
const twice = (a, b) => [...a, ...b, ...a];
// bpm: 빠르기, beats: 한 마디의 박, swing: 뒤 칸을 늦추는 만큼, lead·back: 악기, style: 반주, drums: 북
export const SONGS = {
  // 통통 튀는 피아노 (첫 화면)
  home: { bpm: 116, beats: 4, swing: 0.12, lead: 'piano', back: 'piano', style: 'stride', bars: [...A, ...TURN, ...A, ...END, ...B, ...A, ...END] },
  // 달리는 밴조
  race: { bpm: 150, beats: 4, swing: 0, lead: 'pluck', back: 'pluck', style: 'stride', drums: 'train', bars: twice(
    ['G | G5 B5 D6 B5 G5 B5 D6 B5', 'G | G5 A5 B5 G5 D5 . D5 .', 'C | C6 E6 C6 A5 G5 A5 C6 .', 'D7 | A5 F#5 D5 F#5 A5 . A5 .', 'G | G5 B5 D6 B5 G5 B5 D6 B5', 'G | B5 A5 G5 E5 D5 . D5 .', 'C D7 | E5 G5 C6 . D6 C6 A5 F#5', 'G | G5 . B5 . G5 . . .'],
    ['Em | E5 G5 B5 . B5 A5 G5 .', 'C | C6 . G5 . E5 . G5 .', 'G | B5 . D6 . B5 G5 B5 .', 'D7 | A5 . . A5 B5 A5 F#5 .', 'Em | E5 G5 B5 . E6 D6 B5 .', 'C | E6 D6 C6 . G5 . C6 .', 'D7 | D6 C6 A5 C6 D6 . F#5 .', 'G | G5 . D5 . G5 . . .']) },
  // 살금살금 (숨바꼭질)
  sneak: { bpm: 106, beats: 4, swing: 0.1, lead: 'marimba', back: 'pluck', style: 'tiptoe', drums: 'tick', bars: twice(
    ['Am | A4 . C5 . E5 . D#5 .', 'E7 | E5 . . . B4 . . .', 'Am | A4 . C5 . E5 . A5 .', 'E7 | G#5 . E5 . . . . .', 'Dm | F5 . D5 . A4 . . .', 'Am | E5 . C5 . A4 . . .', 'E7 | B4 . D5 . G#4 . B4 .', 'Am | A4 . . . A4 . . .'],
    ['C | E5 G5 . E5 C5 . . .', 'G | D5 F5 . D5 B4 . . .', 'C | E5 G5 . C6 . . G5 .', 'E7 | E5 . G#5 . B5 . . .', 'Am | C6 . A5 . E5 . C5 .', 'Dm | F5 . A5 . F5 . D5 .', 'E7 | E5 . D5 . C5 . B4 .', 'Am | A4 . E5 . A4 . . .']) },
  // 반짝이는 왈츠 (마법)
  magic: { bpm: 132, beats: 3, swing: 0, lead: 'bell', back: 'piano', style: 'waltz', bars: twice(
    ['Dm | D5 . F5 A5 D6 .', 'A7 | C#6 . A5 . E5 .', 'Dm | F5 . A5 . F5 .', 'Gm | G5 . A#5 . D6 .', 'Dm | A5 . F5 . D5 .', 'A7 | E5 . G5 . C#5 .', 'Dm | D5 . . . . .', 'A7 | A5 . . . . .'],
    ['F | F5 . A5 . C6 .', 'C | E5 . G5 . C6 .', 'Gm | D5 . G5 . A#5 .', 'Dm | A5 . F5 . . .', 'Bb | D6 . A#5 . F5 .', 'F | C6 . A5 . F5 .', 'A7 | E5 . A5 . C#6 .', 'Dm | D6 . . . . .']) },
  // 뒤뚱뒤뚱 (괴물, 먹이기)
  funny: { bpm: 114, beats: 4, swing: 0.14, lead: 'marimba', back: 'piano', bass: 'tuba', style: 'stride', drums: 'snap', bars: twice(
    ['F | C5 . A4 C5 F5 . C5 .', 'F | A5 . F5 . C5 . . .', 'C7 | G5 . E5 G5 C6 . G5 .', 'F | A5 . . . F5 . . .', 'F | C5 . A4 C5 F5 . C5 .', 'Bb | D6 . A#5 . F5 . . .', 'C7 | E5 G5 C6 . A#5 . G5 .', 'F | F5 . C5 . F5 . . .'],
    ['Dm | A5 A5 . A5 F5 . D5 .', 'Am | E5 E5 . E5 C5 . A4 .', 'Bb | D5 . F5 . A#5 . F5 .', 'C7 | G5 . . . C5 . . .', 'Dm | A5 A5 . A5 D6 . A5 .', 'Bb | A#5 . A5 . G5 . F5 .', 'C7 | E5 . F5 . G5 . A#5 .', 'F | A5 . C6 . F5 . . .']) },
  // 살랑살랑 보사노바 (가게, 하루)
  breeze: { bpm: 122, beats: 4, swing: 0, lead: 'marimba', back: 'piano', style: 'bossa', drums: 'shaker', bars: twice(
    ['CM | G5 . E5 . B4 . D5 E5', 'CM | . . G5 . E5 . . .', 'Dm | A5 . F5 . D5 . E5 F5', 'G | . . B5 . G5 . . .', 'Em | B5 . G5 . E5 . G5 .', 'A7 | C#6 . A5 . G5 . E5 .', 'Dm G | D5 . F5 A5 B5 . G5 .', 'C | C6 . . G5 C5 . . .'],
    ['F | C6 . A5 . F5 . A5 .', 'CM | B5 . G5 . E5 . . .', 'Dm | F5 . A5 . C6 . A5 .', 'G | B5 . D6 . G5 . . .', 'F | A5 . C6 . F6 . C6 .', 'Em | B5 . G5 . E5 . B4 .', 'Dm | D5 . F5 . A5 . F5 .', 'G | G5 . A5 . B5 . D6 .']) },
  // 물결치는 하프 (방울, 무엇이든 나라)
  sea: { bpm: 92, beats: 4, swing: 0, lead: 'bell', back: 'harp', style: 'waves', bars: twice(
    ['F | C6 . . . A5 . . .', 'Am | C6 . . . E5 . . .', 'Bb | D6 . . . F5 . A#5 .', 'C | G5 . . . . . . .', 'F | A5 . . C6 F6 . . .', 'Dm | D6 . . A5 . . . .', 'Bb C | A#5 . D6 . C6 . E5 .', 'F | F5 . . . . . . .'],
    ['Dm | A5 . . F5 D5 . . .', 'Am | E5 . . A5 C6 . . .', 'Bb | D6 . C6 . A#5 . F5 .', 'F | A5 . . . C5 . . .', 'Gm | D6 . . A#5 G5 . . .', 'Am | C6 . . A5 E5 . . .', 'Bb | F5 . A#5 . D6 . F6 .', 'C | E6 . . . C6 . . .']) },
  // 쿵짝쿵짝 (춤)
  dance: { bpm: 126, beats: 4, swing: 0, lead: 'synth', back: 'pluck', bass: 'tuba', style: 'disco', drums: 'disco', bars: twice(
    ['Am | A5 . A5 C6 . A5 . G5', 'F | F5 . F5 A5 . F5 . E5', 'C | E5 . E5 G5 . E5 . G5', 'G | D5 . D5 B5 . G5 . .', 'Am | A5 . C6 E6 . C6 . A5', 'F | A5 . C6 F6 . C6 . A5', 'C | G5 . C6 E6 . D6 . C6', 'G | B5 . D6 . G5 . B5 .'],
    ['F | A5 C6 . A5 C6 . F6 .', 'G | B5 D6 . B5 D6 . G5 .', 'Am | C6 E6 . C6 E6 . A5 .', 'C | G5 . E5 . G5 . C6 .', 'F | A5 C6 . A5 C6 . F6 .', 'G | B5 D6 . G5 B5 . D6 .', 'C | C6 . . G5 C6 . E6 .', 'G | D6 . B5 . G5 . . .']) },
  // 자장가
  night: { bpm: 92, beats: 3, swing: 0, lead: 'bell', back: 'harp', style: 'waltz', bars: twice(
    ['C | E5 . . G5 . .', 'Am | C6 . . A5 . .', 'F | A5 . C6 . A5 .', 'G | G5 . . . . .', 'C | E5 . G5 . E5 .', 'Dm | F5 . A5 . F5 .', 'G | D5 . F5 . B4 .', 'C | C5 . . . . .'],
    ['F | A5 . . C6 . .', 'C | G5 . . E5 . .', 'Dm | F5 . A5 . D6 .', 'G | B5 . . G5 . .', 'F | A5 . C6 . F6 .', 'C | E6 . . C6 . .', 'Dm G | D6 . A5 . B5 .', 'C | C6 . . . . .']) },
};
// 소리 크기나 빠르기를 t초 동안 고르게 바꾸기 (음악 전체 크기는 tuneMusic만 바꿉니다)
const glide = (param, v, t) => { const now = context().currentTime; param.cancelScheduledValues(now); param.setValueAtTime(param.value, now); param.linearRampToValueAtTime(v, now + t); };
// 방 이름 → 곡. 비워 두면 조용합니다 (내 목소리 악단은 아이 목소리가 음악입니다)
const ROOM = { say: 'funny', talk: 'breeze', feed: 'funny', pop: 'race', splash: 'sea', day: 'breeze', hide: 'sneak', make: 'funny', shop: 'breeze', moves: 'dance', wish: 'sea', lion: 'sneak', shadow: 'magic', band: '' };

export function compose(name = 'home') {
  const { bpm, beats, swing, style, bars } = SONGS[name], notes = [], hits = [];
  const add = (t, d, n, v, who) => notes.push({ t, d, m: midi(n), v, who });
  bars.forEach((bar, i) => {
    const [chords, tune] = bar.split('|').map((s) => s.trim().split(/\s+/)), at = i * beats;
    const chord = (b) => CHORD[chords[Math.min(chords.length - 1, Math.floor((b * chords.length) / beats))]];
    const strum = (b, v, d = 0.45) => { for (const n of chord(b)[2].split(' ')) add(at + b, d, n, v, 'back'); };
    const low = (b, k, v = 0.55, d = 0.8) => add(at + b, d, chord(b)[k], v, 'bass');
    if (style === 'stride') for (let b = 0; b < 4; b++) { if (b % 2) strum(b, 0.3); else low(b, b && chords.length === 1 ? 1 : 0); }
    if (style === 'tiptoe') { low(0, 0, 0.5, 0.35); low(2, 1, 0.42, 0.35); if (i % 2) strum(3, 0.18, 0.25); }
    if (style === 'waltz') { low(0, 0, 0.5, 1.2); strum(1, 0.17, 0.7); strum(2, 0.15, 0.7); }
    if (style === 'bossa') { low(0, 0, 0.5, 1.3); low(1.5, 1, 0.36, 0.45); low(2, 1, 0.46, 1.3); low(3.5, 0, 0.36, 0.45); for (const b of i % 2 ? [0, 1, 2.5] : [0.5, 1.5, 3]) strum(b, 0.18, 0.35); }
    if (style === 'waves') { const up = chord(0)[2].split(' '); [chord(0)[0], ...up, up[2], up[1], up[0], up[1]].forEach((n, k) => add(at + k / 2, 1.6, k === 5 ? n.replace(/\d/, (d) => Number(d) + 1) : n, 0.26, 'back')); low(0, 0, 0.36, 2.4); }
    if (style === 'disco') { for (let b = 0; b < 4; b++) { low(b, 0, 0.5, 0.35); strum(b + 0.5, 0.2, 0.2); } }
    tune.forEach((n, k) => { // 뒤 칸을 조금 늦춰서 통통 튀게
      if (n === '.') return;
      let rest = 1;
      while (tune[k + rest] === '.' && rest < 4) rest++;
      add(at + Math.floor(k / 2) + (k % 2 ? 0.5 + swing : 0), rest * 0.5 - 0.02, n, k % 4 ? 0.62 : 0.74, 'lead');
    });
    const { drums } = SONGS[name], hit = (b, kind, v) => hits.push({ t: at + b, kind, v });
    if (drums === 'train') for (let b = 0; b < 4; b += 0.5) { if (!(b % 2)) hit(b, 'kick', 0.8); if (b % 2 === 1) hit(b, 'snare', 0.4); hit(b, 'hat', b % 1 ? 0.3 : 0.18); }
    if (drums === 'tick') { hit(1, 'wood', 0.35); hit(3, 'wood', 0.35); if (i % 4 === 3) hit(3.5, 'wood', 0.25); }
    if (drums === 'snap') { hit(0, 'kick', 0.5); hit(1, 'snap', 0.4); hit(2, 'kick', 0.4); hit(3, 'snap', 0.4); }
    if (drums === 'shaker') { for (let b = 0; b < 4; b += 0.5) hit(b, 'hat', b % 1 ? 0.26 : 0.13); hit(0, 'kick', 0.4); hit(2, 'kick', 0.4); for (const b of i % 2 ? [1, 2.5] : [0, 1.5, 3]) hit(b, 'wood', 0.2); }
    if (drums === 'disco') for (let b = 0; b < 4; b++) { hit(b, 'kick', 0.9); hit(b + 0.5, 'hat', 0.34); if (b % 2) hit(b, 'snap', 0.55); }
  });
  const beat = 60 / bpm;
  return { notes: notes.map((n) => ({ ...n, t: n.t * beat, d: n.d * beat })), hits: hits.map((x) => ({ ...x, t: x.t * beat })), length: bars.length * beats * beat };
}

// 악기: 배음 [몇 배, 세기, 잦아드는 빠르기]
const VOICES = {
  bell: { long: 1.7, parts: [[1, 1, 2.6], [2.01, 0.3, 3.4], [3.9, 0.24, 6], [6.6, 0.1, 10]] },
  marimba: { long: 0.7, parts: [[1, 1, 6.5], [3.93, 0.3, 17], [9.2, 0.08, 32]] },
  pluck: { long: 0.8, parts: [[1, 1, 5], [2, 0.6, 6.2], [3, 0.42, 7.6], [4, 0.28, 9], [5, 0.18, 11], [6, 0.1, 13]] },
  harp: { long: 1.9, parts: [[1, 1, 2.3], [2, 0.42, 3.4], [3, 0.16, 5], [4, 0.07, 7]] },
  tuba: { long: 0.9, parts: [[1, 1, 3], [2, 0.7, 3.4], [3, 0.42, 4], [4, 0.2, 5], [5, 0.1, 6]], soft: 0.03 },
  synth: { long: 0.6, parts: [[1, 1, 3.4], [3, 0.3, 4], [5, 0.16, 5], [7, 0.08, 6]] },
};
// 피아노 한 음: 배음마다 다른 빠르기로 잦아들고, 처음에 해머 소리가 살짝 납니다
function piano(m, seconds = 1.1) {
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
function key(kind, m) {
  if (kind === 'piano') return piano(m);
  const { long, parts, soft = 0.004 } = VOICES[kind], f = 440 * 2 ** ((m - 69) / 12), out = new Float32Array(Math.ceil(long * RATE));
  for (const [k, amp, fall] of parts) {
    if (f * k > RATE * 0.42) break;
    const w = (2 * Math.PI * f * k) / RATE;
    for (let i = 0; i < out.length; i++) out[i] += amp * Math.exp((-fall * i) / RATE) * Math.sin(w * i);
  }
  for (let i = 0; i < RATE * soft; i++) out[i] *= i / (RATE * soft);
  return out;
}
function drum(kind) {
  const n = Math.ceil(RATE * { kick: 0.2, snare: 0.14, hat: 0.05, wood: 0.07, snap: 0.09 }[kind]), out = new Float32Array(n);
  let seed = 7, last = 0;
  for (let i = 0; i < n; i++) {
    seed = (seed * 16807) % 2147483647;
    const s = i / RATE, hiss = seed / 1073741823.5 - 1, bright = hiss - last;
    last = hiss;
    if (kind === 'kick') out[i] = Math.sin(2 * Math.PI * (48 * s + 3.2 * (1 - Math.exp(-s * 34)))) * Math.exp(-s * 17);
    if (kind === 'snare') out[i] = hiss * 0.6 * Math.exp(-s * 30) + Math.sin(2 * Math.PI * 190 * s) * 0.4 * Math.exp(-s * 34);
    if (kind === 'hat') out[i] = bright * 0.5 * Math.exp(-s * 90);
    if (kind === 'wood') out[i] = (Math.sin(2 * Math.PI * 1080 * s) + 0.5 * Math.sin(2 * Math.PI * 1720 * s)) * Math.exp(-s * 75);
    if (kind === 'snap') out[i] = bright * 0.8 * (Math.exp(-s * 60) + 0.8 * Math.exp(-Math.abs(s - 0.012) * 260));
  }
  return out;
}

// 곡을 소리로. 화면이 끊기지 않게 rest()에서 조금씩 쉬어 가며 만듭니다
export async function render(name = 'home', rest = null) {
  const song = SONGS[name], { notes, hits, length } = compose(name), out = new Float32Array(Math.round(length * RATE)), keys = new Map(), free = Math.round(RATE * 0.09);
  const mix = (sound, t, v, hold = Infinity) => {
    const from = Math.round(t * RATE);
    for (let i = 0; i < Math.min(sound.length, hold + free * 4); i++) // 끝에서 넘친 소리는 처음으로 이어집니다
      out[(from + i) % out.length] += sound[i] * v * (i < hold ? 1 : Math.exp(-(i - hold) / free));
  };
  let t = performance.now();
  const breathe = async () => { if (rest && performance.now() - t > 7) { await rest(); t = performance.now(); } };
  for (const { t: at, d, m, v, who } of notes) {
    const kind = who === 'lead' ? song.lead : who === 'bass' ? song.bass || song.back : song.back, id = `${kind}${m}`;
    if (!keys.has(id)) keys.set(id, key(kind, m));
    mix(keys.get(id), at, v, Math.round(d * RATE));
    await breathe();
  }
  for (const { t: at, kind, v } of hits) {
    if (!keys.has(kind)) keys.set(kind, drum(kind));
    mix(keys.get(kind), at, v);
    await breathe();
  }
  let peak = 0, sum = 0;
  for (const x of out) { peak = Math.max(peak, Math.abs(x)); sum += x * x; }
  const g = Math.min(0.92 / peak, 0.17 / Math.sqrt(sum / out.length)); // 곡마다 크기가 비슷하게
  for (let i = 0; i < out.length; i++) out[i] *= g;
  return out;
}

let gain = null, talking = false, hearing = false, resting = false, cheer = 0;
let want = 'home', now = null; // 듣고 싶은 곡, 지금 나오는 곡 { name, src, own }
const made = new Map();
const LOUD = 0.17;
export function tuneMusic(change = {}) {
  if ('hearing' in change) hearing = change.hearing;
  if ('resting' in change) resting = change.resting;
  if (!gain) return;
  const off = !state.set.music || hearing || resting || document.hidden;
  const ctx = context();
  gain.gain.cancelScheduledValues(ctx.currentTime);
  gain.gain.setTargetAtTime(off ? 0 : talking ? LOUD * 0.3 : cheer ? LOUD * 1.6 : LOUD, ctx.currentTime, off || talking ? 0.05 : cheer ? 0.08 : 0.35);
}
const pause = () => new Promise((r) => { setTimeout(r, 12); });
async function buffer(name) {
  if (made.has(name)) return made.get(name);
  const data = await render(name, pause), b = context().createBuffer(1, data.length, RATE);
  b.copyToChannel(data, 0);
  if (made.size > 3) made.delete([...made.keys()].find((k) => k !== 'home'));
  made.set(name, b);
  return b;
}
async function change() {
  const ctx = context(), name = want;
  if (!gain || now?.name === name) return;
  const old = now, t = ctx.currentTime;
  now = { name };
  if (old?.own) { glide(old.own.gain, 0, 0.9); old.src.stop(t + 1); }
  if (!name) return;
  const b = await buffer(name);
  if (want !== name || now.name !== name || now.src) return; // 만드는 동안 다른 방으로 갔음
  const own = ctx.createGain(), src = ctx.createBufferSource();
  own.gain.value = 0;
  glide(own.gain, 1, 0.9);
  src.buffer = b;
  src.loop = true;
  src.connect(own).connect(gain);
  src.onended = () => own.disconnect();
  src.start();
  now = { name, src, own };
}
// 방이나 장면에 어울리는 곡으로 (방 이름이나 곡 이름)
export function playTheme(name) {
  want = ROOM[name] ?? (SONGS[name] ? name : 'home');
  change().catch(() => {});
}
export function startMusic() {
  const ctx = context();
  if (gain || !ctx) return;
  gain = ctx.createGain();
  gain.gain.value = 0;
  gain.connect(ctx.destination);
  onTalk((on) => { talking = on; tuneMusic(); });
  onBig(() => { // 신나는 순간: 잠깐 크고 빠르게
    clearTimeout(cheer);
    const rate = now?.src?.playbackRate;
    if (rate) glide(rate, 1.07, 0.2);
    cheer = setTimeout(() => { cheer = 0; if (rate) glide(rate, 1, 0.8); tuneMusic(); }, 2600);
    tuneMusic();
  });
  document.addEventListener('visibilitychange', () => tuneMusic());
  setTimeout(() => { change().then(() => tuneMusic(), () => {}); }, 60); // 첫 인사가 끊기지 않게 조금 뒤에 만듭니다
}
