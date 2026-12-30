// 이름 알아듣기, 되풀이하지 않기, 문장으로 이끌기
import test from 'node:test';
import assert from 'node:assert/strict';

const box = new Map();
globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) };
globalThis.matchMedia = () => ({ matches: false });
globalThis.location = { hostname: 'test' };
globalThis.document = { addEventListener() {}, body: { classList: { toggle() {} } } };
const { names, near, sure } = await import('../js/name.js');
const T = await import('../js/today.js');
const { WORDS, byTheme } = await import('../js/content.js');

test('대답에서 이름만 골라낸다', () => {
  for (const [said, first] of [['서준이', '서준이'], ['김서준', '서준이'], ['김서준이에요', '서준이'], ['제 이름은 서준이에요', '서준이'], ['나는 서준이야', '서준이'], ['마이 네임 이즈 서준', '서준이'],
    ['저는 박하나예요', '하나'], ['하나요', '하나'], ['안녕하세요 저는 두리입니다', '두리'], ['민준이요', '민준이'], ['My name is Emma', 'Emma']]) assert.equal(names([said])[0], first, said);
  assert.deepEqual(names(['김서준']), ['서준이', '김서준']); // "서준이?"가 아니면 "김서준?"
  for (const said of ['네', '몰라요', '아니야', '모모', '', '음', '싫어', 'Hello', '안녕하세요', '헬로', 'cat', 'Hi']) assert.deepEqual(names([said]), [], said);
});
test('비슷한 소리로 잘못 받아 적힌 이름은 다른 소리로도 물어본다', () => {
  assert.ok(near('그름이').includes('구름이'));
  assert.ok(near('소준이').includes('서준이'));
  assert.ok(near('세봄이').includes('새봄이'));
  assert.deepEqual(near('하나'), []);
  assert.ok(!near('구름이').includes('구름이'));
  for (const said of ['이름이', '이름', '이름이에요', '이름이야']) { // "이름"은 이름이 아닙니다. 소리가 비슷한 이름으로 물어봅니다
    assert.ok(names([said]).length, said);
    assert.ok(!names([said]).includes('이름이') && !names([said]).includes('이름'), said);
  }
  assert.equal(names(['하느리예요'])[0], '하느리'); // 앞 글자를 성으로 떼지 않습니다
  assert.equal(names(['김유리예요'])[0], '유리');
});
test('네와 아니요를 구별한다', () => {
  for (const s of ['네', '네!', '응', '맞아요', 'yes', '예스', '네 맞아요', '맞아요', '맞아', '네네']) assert.equal(sure([s]), 'yes', s);
  for (const s of ['아니', '아니요', '아니야 두리야', 'no', '틀렸어']) assert.equal(sure([s]), 'no', s);
  for (const s of ['하늘', '예린이', '어진이요', '맞은편']) assert.equal(sure([s]), null, s);
  assert.deepEqual(names(['맞아요']), []);
  for (const said of ['어 두리예요', '네 두리예요', '아니 두리야', '아니요 두리예요']) assert.equal(names([said])[0], '두리', said); // 고쳐 말한 이름
  assert.deepEqual(names(['서준이 아니야']), []);
});
test('아이가 꺼낸 것이 다음에 나온다. 모모를 따라 한 말은 빼고', () => {
  T.overhear('I like dogs', 'What animal do you like?');
  assert.equal(T.bring(byTheme('food'), undefined, WORDS).id, 'dog');
  T.overhear("It's a rocket", "It's a rocket!");
  assert.notEqual(T.bring(byTheme('food'), undefined, WORDS).id, 'rocket');
  T.remember('car');
  assert.equal(byTheme('food').includes(T.bring(byTheme('food'))), true); // 먹을 것을 고를 때 자동차가 나오지는 않습니다
  assert.equal(T.bring(byTheme('animals'), undefined, WORDS).id, 'car');
});
test('한 바퀴 돌 때까지 같은 것을 되풀이하지 않는다', () => {
  const list = [1, 2, 3, 4].map((id) => ({ id: `t${id}` }));
  assert.equal(new Set(list.map(() => T.fresh(list)[0].id)).size, 4);
  assert.ok(T.fresh(list)[0]);
  assert.equal(new Set(Array.from({ length: 5 }, T.praise)).size, 5);
  const seen = byTheme('animals').map(() => T.bring(byTheme('animals')).id);
  assert.ok(new Set(seen).size >= seen.length - 1); // 강아지는 위에서 이미 나왔어요
});
test('이름은 우리말로 부르듯이 부른다', async () => {
  const { vocative } = await import('../js/audio.js');
  for (const [name, call] of [['서준이', '서준아'], ['서준', '서준아'], ['두리', '두리야'], ['하나', '하나야'], ['구름이', '구름아'], ['유이', '유이야'], ['Emma', 'Emma']]) assert.equal(vocative(name), call, name);
});
