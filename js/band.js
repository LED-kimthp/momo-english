// 목소리 악기: 아이가 말한 소리 하나를 높낮이를 바꿔 가며 연주합니다. 소리는 메모리에만 두고 저장하지 않습니다.
import { context } from './audio.js';

// 말의 마지막 토막(“The cat says, meow!”의 meow): 끝에서 거슬러 가며 조용한 틈을 만나면 거기서부터
export function lastWord(buffer, most = 0.75) {
  const d = buffer.getChannelData(0), step = Math.round(buffer.sampleRate * 0.02), rms = [];
  for (let i = 0; i + step <= d.length; i += step) { let s = 0; for (let k = i; k < i + step; k++) s += d[k] * d[k]; rms.push(Math.sqrt(s / step)); }
  const top = Math.max(...rms, 0.0001);
  let end = rms.length - 1;
  while (end > 0 && rms[end] < top * 0.16) end--;
  let at = end, quiet = 0;
  while (at > 0 && (end - at) * 0.02 < most) { quiet = rms[at] < top * 0.12 ? quiet + 1 : 0; if (quiet >= 3 && end - at > 8) { at += 3; break; } at--; }
  return [at * 0.02, Math.min(buffer.duration, (end + 2) * 0.02)];
}
// 소리에서 가장 힘 있는 곳부터 씁니다 (말하기 전의 조용한 틈을 건너뜀)
function begin(buffer, from, to) {
  const d = buffer.getChannelData(0), step = Math.round(buffer.sampleRate * 0.01), start = Math.round(from * buffer.sampleRate);
  let peak = 0;
  for (let i = start; i < Math.min(d.length, to * buffer.sampleRate); i++) peak = Math.max(peak, Math.abs(d[i]));
  for (let i = start; i < d.length; i += step) if (Math.abs(d[i]) > peak * 0.22) return [Math.max(0, i / buffer.sampleRate - 0.015), peak];
  return [from, peak];
}
// buffer가 없으면(소리를 못 읽은 기기) 부드러운 "뚜" 소리로 대신합니다. last: 마지막 낱말만 쓰기
export function sampler(buffer, last = true) {
  const ctx = context(), out = ctx.createGain(), live = new Set();
  out.gain.value = 0.9;
  out.connect(ctx.destination);
  const [from, to] = !buffer ? [0, 0] : last ? lastWord(buffer) : [0, buffer.duration], [at, peak] = buffer ? begin(buffer, from, to) : [0, 1];
  const loud = Math.min(4, 0.34 / (peak || 1));
  return {
    seconds: buffer ? to - at : 0.3,
    // semi: 반음(0이 제 목소리, 12면 한 옥타브 위), when: 지금부터 몇 초 뒤, t: 길이, v: 세기
    note(semi = 0, when = 0, { v = 1, t = 0.45 } = {}) {
      const s = ctx.currentTime + Math.max(0, when), g = ctx.createGain(), src = buffer ? ctx.createBufferSource() : ctx.createOscillator();
      if (buffer) { src.buffer = buffer; src.playbackRate.value = 2 ** (semi / 12); } else { src.type = 'triangle'; src.frequency.value = 262 * 2 ** (semi / 12); }
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(Math.max(0.001, v * (buffer ? loud : 0.3)), s + 0.012);
      g.gain.setValueAtTime(Math.max(0.001, v * (buffer ? loud : 0.3)), s + Math.max(0.02, t - 0.06));
      g.gain.exponentialRampToValueAtTime(0.0001, s + t);
      src.connect(g).connect(out);
      if (buffer) src.start(s, at); else src.start(s);
      src.stop(s + t + 0.02);
      live.add(src);
      src.onended = () => { live.delete(src); g.disconnect(); };
    },
    stop() { for (const s of live) { try { s.stop(); } catch { /* 이미 끝남 */ } } live.clear(); },
    close() { this.stop(); setTimeout(() => out.disconnect(), 200); },
  };
}
