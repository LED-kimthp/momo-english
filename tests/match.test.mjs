import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pick, normalize, score } from '../js/match.js';
import { WORDS, COLORS, NUMBERS, FEELINGS, ASKS, LETTERS, COLORED, clips } from '../js/content.js';

const ans = (list) => list.map((x) => ({ id: x.id ?? x.n, en: x.en ?? x.id, hear: x.hear }));

test('정답을 말하면 문장 안에 있어도 알아듣는다', () => {
  for (const w of WORDS) {
    assert.equal(pick([w.en], ans([w]))?.id, w.id);
    assert.equal(pick([`it's a ${w.en}`], ans([w]))?.id, w.id);
  }
});

test('전체 낱말 중에서 골라도 자기 자신이 1등이다', () => {
  for (const w of WORDS) assert.equal(pick([w.en], ans(WORDS))?.id, w.id, w.en);
  for (const c of COLORS) assert.equal(pick([c.id], ans(COLORS))?.id, c.id);
  for (const n of NUMBERS) assert.equal(pick([n.en], ans(NUMBERS))?.id, n.n);
  for (const f of FEELINGS) assert.equal(pick([f.id], ans(FEELINGS))?.id, f.id);
});

test('숫자로 받아 적혀도 알아듣는다', () => {
  assert.equal(normalize('3'), 'three');
  assert.equal(pick(['3'], ans(NUMBERS))?.id, 3);
});

test('아이 발음에 너그럽다', () => {
  const w = (id) => ans(WORDS.filter((x) => x.id === id));
  assert.equal(pick(['elefant'], w('elephant'))?.id, 'elephant');
  assert.equal(pick(['banna'], w('banana'))?.id, 'banana');
  assert.equal(pick(['blah', 'pear'], w('bear'))?.id, 'bear');
});

test('전혀 다른 말이나 빈 말은 정답이 아니다', () => {
  const cat = ans(WORDS.filter((x) => x.id === 'cat'));
  assert.equal(pick(['elephant'], cat), null);
  assert.equal(pick(['', ' '], cat), null);
  assert.equal(pick([], cat), null);
});

test('모모에게 묻는 질문을 구별한다', () => {
  const asks = ASKS.map((q) => ({ id: q.id, en: q.q, hear: q.keys }));
  for (const q of ASKS) assert.equal(pick([q.q], asks)?.id, q.id, q.q);
});

test('모든 말에 음성 파일이, 모든 그림에 그림 파일이 있다', () => {
  const root = new URL('../', import.meta.url);
  const ids = clips().map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length, 'clip id 중복');
  for (const id of ids) assert.ok(fs.existsSync(new URL(`audio/${id}.mp3`, root)), `audio/${id}.mp3`);
  const art = [...WORDS, ...LETTERS, ...FEELINGS, ...ASKS].map((x) => x.art).concat(COLORED.map((c) => c[0]));
  for (const a of art) assert.ok(fs.existsSync(new URL(`art/${a}.svg`, root)), `art/${a}.svg`);
});

test('흔한 말은 그 말만 했을 때만 글자로 인정', () => {
  const S = { id: 's', en: 'S', hear: ['s', 'sun'], alone: ['yes', 'es'] };
  assert.ok(score('yes', S) > 0.4);
  assert.ok(score('yes yes', S) > 0.4);
  assert.equal(score('yes I like it', S), 0);
  assert.equal(score('S', S), 1);
});
