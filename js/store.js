// 이 기기(브라우저) 안에만 저장합니다. 서버로 보내는 것은 없습니다.
const KEY = 'momo-english-1';
const blank = () => ({
  plays: { say: 0, talk: 0, feed: 0, pop: 0 },
  words: {},      // id → { t: 말해 본 횟수, o: 알아들은 횟수 }
  stickers: [],   // { id, x, y } (x, y는 0~1)
  theme: 0,       // 따라 말해요에서 다음에 할 테마
  topic: 0,       // 묻고 답해요에서 다음에 할 이야기
  metName: false,
  set: { korean: true, mic: 'hear' }, // mic: hear(음성 인식) | echo(기기 안 녹음) | off
});

function read() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    const b = blank();
    if (!s || typeof s !== 'object') return b;
    return { ...b, ...s, plays: { ...b.plays, ...s.plays }, set: { ...b.set, ...s.set } };
  } catch { return blank(); }
}

export const state = read();
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 사생활 보호 모드 등 */ }
}
export function reset() {
  const keep = state.set;
  Object.assign(state, blank(), { set: keep });
  save();
}
export function tried(id, ok) {
  const w = (state.words[id] ||= { t: 0, o: 0 });
  w.t++;
  if (ok) w.o++;
  save();
}
// 덜 해 본 말, 어려워한 말이 더 자주 나오도록
export function practice(list, n) {
  const weight = (w) => {
    const s = state.words[w.id];
    return s ? 0.4 + 1.6 * (1 - s.o / s.t) + 1 / (1 + s.t) : 2;
  };
  return list.map((w) => [Math.random() ** (1 / weight(w)), w]).sort((a, b) => b[0] - a[0]).slice(0, n).map((x) => x[1]);
}
