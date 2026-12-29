// 다섯 살 발음에 너그러운 말 알아듣기.
// 음성 인식 결과(후보 여러 개)와 정답 후보를 비교해 가장 가까운 정답을 고릅니다.

const NUM = { 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten' };

export function normalize(s) {
  return String(s).toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b(\d+)\b/g, (m) => NUM[m] || m)
    .replace(/\s+/g, ' ').trim();
}

export function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const keep = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = keep;
    }
  }
  return row[b.length];
}

const has = (text, phrase) => ` ${text} `.includes(` ${phrase} `);

// 0(전혀 다름) ~ 1(똑같음)
export function score(heard, answer) {
  const text = normalize(heard);
  if (!text) return 0;
  const names = [answer.en, ...(answer.also || [])].map(normalize);
  if (names.some((n) => has(text, n))) return 1;
  if ((answer.hear || []).map(normalize).some((h) => has(text, h))) return 0.85;
  // 흔한 말("yes"가 S처럼 들림)은 그 말만 했을 때만 인정
  if ((answer.alone || []).some((h) => text.split(' ').every((w) => w === h) || text === h)) return 0.8;
  // 한두 글자 다른 것도 인정: 긴 낱말일수록 너그럽게
  const words = text.split(' ');
  const pieces = [...words, ...words.slice(1).map((w, i) => words[i] + w)];
  let best = 0;
  for (const n of names) {
    const flat = n.replace(/ /g, '');
    if (flat.length < 4) continue;
    for (const p of pieces) best = Math.max(best, 1 - distance(p, flat) / Math.max(p.length, flat.length));
  }
  return best >= 0.6 ? best * 0.8 : 0;
}

// 문장에서 어느 낱말을 말했는지 → [true, false, ...] (s: { en, key }, key는 꼭 들려야 하는 낱말)
export function covered(heard, { en, key }) {
  const said = ` ${normalize(heard)} `.replace(/ it is /g, ' its ').replace(/ they are /g, ' theyre ').trim().split(' ');
  const close = (a, b) => a === b || (Math.min(a.length, b.length) >= 4 && 1 - distance(a, b) / Math.max(a.length, b.length) >= 0.6) || a === `${b}s` || b === `${a}s`;
  const main = key && score(heard, key) > 0.4 ? normalize(key.en).split(' ') : [];
  return en.split(' ').map((w) => { const n = normalize(w); return main.some((k) => close(n, k)) || said.some((x) => close(n, x)); });
}
// 문장으로 말했다고 볼 수 있는지: 중요한 낱말이 들리고, 나머지도 어느 정도(enough) 들렸을 때
export const whole = (list, s, enough = 0.6) => list.some((t) => {
  const c = covered(t, s);
  return score(t, s.key) > 0.4 && c.filter(Boolean).length / c.length >= enough;
});

// "No pizza", "I don't like milk"처럼 싫다고 한 것은 고른 것이 아닙니다
const refused = (text, ans) => ans.id !== 'no' && [ans.en, ...(ans.also || []), ...(ans.hear || [])].map(normalize).some((n) => new RegExp(`\\b(no|not|dont|dont (like|want)|hate)( any| the| an| a| some)? ${n}s?\\b`).test(text));

// answers: [{ id, en, hear, also }]  →  { id, score } | null
export function pick(alternatives, answers) {
  let best = null;
  alternatives.forEach((heard, rank) => {
    const text = normalize(heard);
    for (const ans of answers) {
      if (refused(text, ans)) continue;
      const s = score(heard, ans) - rank * 0.02;
      if (s > 0.4 && (!best || s > best.score)) best = { id: ans.id, score: s };
    }
  });
  return best;
}
