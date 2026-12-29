// 오늘 나눈 이야기. 같은 말을 되풀이하지 않고, 아이가 꺼낸 것을 다음 장면에 쓰려고 기억합니다.
// 창을 닫으면 사라집니다. 저장하지도, 어디로 보내지도 않습니다.
import { WORDS, word } from './content.js';
import { normalize } from './match.js';
import { practice } from './store.js';
import { shuffle } from './ui.js';

const told = new Set(); // 이미 한 질문, 이미 나온 그림
const mind = [];        // 아이가 말한 것 (새것이 앞에)
const NAMES = WORDS.map((w) => [w.id, [w.en, w.many].filter(Boolean).map(normalize)]);

export function remember(id) {
  if (!word(id)) return;
  if (mind.includes(id)) mind.splice(mind.indexOf(id), 1);
  mind.unshift(id);
}
// "I like dogs"처럼 말 속에 나온 것을 기억합니다. 모모를 따라 한 말(echo)에 있던 것은 빼고
// → 새로 꺼낸 것들의 id
export function overhear(text, echo = '') {
  const has = (t, n) => ` ${t} `.includes(` ${n} `), said = normalize(text), copy = normalize(echo);
  const found = NAMES.filter(([, names]) => names.some((n) => has(said, n)) && !names.some((n) => has(copy, n))).map(([id]) => id);
  found.forEach(remember);
  return found;
}
export const isNew = (key) => !told.has(key);
export const tell = (key) => { told.add(key); };
// 오늘 아직 안 한 것을 먼저 고릅니다
export function fresh(list, n = 1, key = (x) => x.id) {
  const mixed = shuffle(list);
  const out = [...mixed.filter((x) => !told.has(key(x))), ...mixed.filter((x) => told.has(key(x)))].slice(0, n);
  for (const x of out) told.add(key(x));
  return out;
}
// 낱말 고르기: 아이가 꺼낸 것 → 오늘 안 나온 것 → 나머지. mine을 주면 아이가 꺼낸 것은 그 안에서 찾습니다
export function bring(list, kid, mine = list) {
  const isNew = (w) => !told.has(`w-${w.id}`), left = list.filter(isNew);
  const w = mind.map(word).find((x) => mine.includes(x) && isNew(x)) || practice(left.length ? left : list, 1, kid)[0];
  told.add(`w-${w.id}`);
  return w;
}

// 칭찬과 "한 번 더"도 돌아가면서 합니다
const BAG = { praise: ['yes-1', 'yes-2', 'yes-3', 'yes-4', 'yes-5'], heard: ['again-1', 'again-2'], echo: ['again-1', 'again-2', 'together'], quiet: ['louder', 'your-turn'] };
const bags = {};
let lately = ''; // 방금 한 말
const next = (k) => {
  if (!bags[k]?.length) bags[k] = shuffle(BAG[k]);
  if (bags[k].at(-1) === lately) bags[k].unshift(bags[k].pop());
  return (lately = bags[k].pop());
};
export const praise = () => next('praise');
// echo: 문장을 따라 말하는 중일 때는 "Let's do it together!"도 합니다
export const again = (heard, echo) => next(!heard ? 'quiet' : echo ? 'echo' : 'heard');
