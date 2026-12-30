// 이 기기(브라우저) 안에만 저장합니다. (Claude 도움을 켰을 때 보내는 것은 helper.js에 있습니다)
const KEY = 'momo-english-1';
// pal: 동물 친구, level: grow(조금씩 어렵게) | easy(짧은 문장), name: 화면에만 보이고 이 기기에만 저장
// sure: 이름이 맞다고 확인했는지, seen: 확인한 횟수 (두 번이면 다시 묻지 않음)
const kid = () => ({ name: '', sure: false, seen: 0, pal: null, level: 'grow', met: false, words: {} });
const blank = () => ({
  plays: { say: 0, talk: 0, feed: 0, pop: 0, splash: 0, day: 0, race: 0, hide: 0, magic: 0, make: 0, shop: 0, moves: 0, wish: 0, band: 0, lion: 0, guess: 0 },
  words: {},      // id → { t: 말해 본 횟수, o: 알아들은 횟수 }
  stickers: [],   // { id, x, y } (x, y는 0~1)
  theme: 0,       // 따라 말해요에서 다음에 할 테마
  topic: 0,       // 묻고 답해요에서 다음에 할 이야기
  metName: false,
  show: 0,        // 큰 화면 놀이를 한 횟수 (첫 놀이가 매번 바뀝니다)
  duo: true,      // 둘이 번갈아 놀기
  kids: [kid(), kid()],
  // mic: hear(음성 인식) | echo(기기 안 녹음) | off
  // helper: Claude 도움 (온라인 주소이거나 보호자가 키를 넣은 곳에서만)
  // auto: 손대지 않고 이어지는 큰 화면 놀이 (컴퓨터에서는 기본으로 켜짐), games: 한 번에 할 놀이 수
  set: { korean: true, mic: 'hear', music: true, helper: true, auto: !matchMedia('(pointer: coarse)').matches, games: 4,
    camera: true, // 손과 움직임으로 놀 때 카메라 사용
  },
});

function read() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    const b = blank();
    if (!s || typeof s !== 'object') return b;
    if (Array.isArray(s.kids)) b.kids = b.kids.map((k, i) => ({ ...k, ...s.kids[i] }));
    return { ...b, ...s, kids: b.kids, plays: { ...b.plays, ...s.plays }, set: { ...b.set, ...s.set } };
  } catch { return blank(); }
}

export const state = read();
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 사생활 보호 모드 등 */ }
}
export function reset() {
  const { set, duo } = state;
  const kids = state.kids.map(({ name, sure, seen, level }) => ({ ...kid(), name, sure, seen, level }));
  Object.assign(state, blank(), { set, duo, kids });
  save();
}
export function tried(id, ok, who = state) {
  const w = (who.words[id] ||= { t: 0, o: 0 });
  w.t++;
  if (ok) w.o++;
  save();
}
// 덜 해 본 말, 어려워한 말이 더 자주 나오도록
export function practice(list, n, who = state) {
  const weight = (w) => {
    const s = who.words[w.id] || state.words[w.id]; // 혼자 놀던 때의 기록도 이어서 씁니다
    return s ? 0.4 + 1.6 * (1 - s.o / s.t) + 1 / (1 + s.t) : 2;
  };
  return list.map((w) => [Math.random() ** (1 / weight(w)), w]).sort((a, b) => b[0] - a[0]).slice(0, n).map((x) => x[1]);
}
