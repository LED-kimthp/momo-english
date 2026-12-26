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

// answers: [{ id, en, hear, also }]  →  { id, score } | null
export function pick(alternatives, answers) {
  let best = null;
  alternatives.forEach((heard, rank) => {
    for (const ans of answers) {
      const s = score(heard, ans) - rank * 0.02;
      if (s > 0.4 && (!best || s > best.score)) best = { id: ans.id, score: s };
    }
  });
  return best;
}
