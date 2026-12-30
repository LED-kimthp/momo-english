// 방울 톡톡: 손으로 고르고, 말로 터뜨립니다. 카메라에 아이가 거울처럼 보이고 방울이 떠 있어요.
//  1) "What do you want to eat?" 방울에 손을 대면 그 방울이 가운데로 옵니다 (말로 골라도 됩니다)
//  2) "Some pizza, please!" 문장으로 말하면 방울이 커지고, 한 번 더 말하면 펑! 둘이 놀 때는 친구가 터뜨립니다. 낱말만 말하면 흔들리기만 합니다
//  3) 거기서 대화가 이어집니다 (chat.js)
//  셋째 판은 몸 놀이: "Can you jump?" 하고 모모에게 시킨 다음 같이 뛰고, 음악이 멈추면 얼음!
//  마지막에는 다 함께 외치고 쏟아지는 방울을 마음껏 터뜨립니다
// 카메라가 없으면 말이나 손가락으로 고르고, 아무도 고르지 않으면 모모가 하나 골라 이어 갑니다.
import { art, h, topBar, bump, calm, confetti, one, picture, rand, shuffle, some, wait } from '../ui.js';
import { COLORS, PETS, TRICKS, WORDS, byTheme, sentence, word } from '../content.js';
import { state } from '../store.js';
import { say, preload, fx, textOf } from '../audio.js';
import { asked, converse, follow, nextAfter, question } from '../chat.js';
import { createLine } from '../line.js';
import { createMomo } from '../momo.js';
import { createCrew } from '../crew.js';
import { answerBack, lead } from '../frame.js';
import { keepLine, recall } from '../encore.js';
import { openEyes } from '../eyes.js';
import { tuneMusic } from '../music.js';
import { bring, fresh, praise, tell } from '../today.js';
import { auto, micButton, patience, takeTurn } from '../turn.js';

const item = (w, face = art(w.art, '', w.ko)) => ({ id: w.id, en: w.en || w.id, hear: w.hear, face, w });
const menu = (list, kid) => { const w = bring(list, kid, WORDS.filter((x) => list.includes(x))); return shuffle([w, ...some(list.filter((x) => x !== w), 3)]); };
// ask: 물어보는 말, items: 방울 속 그림, say: 말해야 터지는 문장, back: 터진 뒤 모모의 말, next: 이어지는 질문
const MISSIONS = {
  eat: (kid) => ({ ask: 'q-eat', ko: '먹고 싶은 방울을 잡아요!', items: menu(byTheme('food'), kid).map((w) => item(w)), say: (x) => `want-${x.id}`, back: () => ['here-you-are'], act: 'munch', next: true }),
  animal: (kid) => ({ ask: 'q-animal', ko: '좋아하는 동물 방울을 잡아요!', items: menu(byTheme('animals'), kid).map((w) => item(w)), say: (x) => `its-${x.id}`, back: (x) => [PETS.some((p) => p.id === x.id) ? `too-${x.id}` : 'you-like-it'], act: 'jump', next: true }),
  color: () => ({ ask: 'q-likecolor', ko: '좋아하는 색 방울을 잡아요!', items: some(COLORS, 4).map((c) => ({ ...item(c, h('span', { class: 'dye' })), tint: c.hex })), say: (x) => `itc-${x.id}`, back: (x) => [`likec-${x.id}`], act: 'dance', next: true }),
  guess: () => ({ ask: 'q-what', ko: '무엇이 들었을까요? 하나 잡아 봐요!', items: fresh(WORDS.filter((w) => ['go', 'sky'].includes(w.theme)), 4, (w) => `w-${w.id}`).map((w) => item(w, art(w.art, 'shadow', '그림자'))), secret: true, say: (x) => `its-${x.id}`, back: () => [praise()], act: 'jump' }),
  trick: () => ({ ask: 'q-trick', ko: '모모한테 시킬 방울을 잡아요!', items: shuffle(TRICKS).map((t) => item(t)), say: (x) => `ask-${x.id}`, back: (x) => [`ans-${x.id}`], act: (x) => x.id }),
};

const ASKS = { eat: 'q-eat', animal: 'q-animal', color: 'q-likecolor', guess: 'q-what' };

export async function play(root, { signal, home, finish }) {
  const crew = createCrew(root, signal, state.plays.splash % 2);
  const bar = topBar(4, home, crew.el), mic = micButton(), momo = createMomo(signal), line = createLine('line');
  const ko = h('p', { class: 'ko' }), order = h('div', { class: 'bubble order empty' }, line.el, state.set.korean && ko);
  const drops = h('div', { class: 'drops' }), glow = h('div', { class: 'glow' }), scene = h('div', { class: 'scene tank' }, h('div', { class: 'mirror' }), drops, glow, order, momo.el, mic.el);
  root.append(bar.el, scene);
  const ui = { mic, momo, line, signal };
  const show = (id, hint) => {
    order.classList.toggle('empty', !id);
    if (!id) return;
    line.set(sentence(id) || { id, en: textOf(id) });
    ko.textContent = hint || sentence(id)?.ko || '';
    bump(order, 'arrive');
  };
  preload(['q-eat', 'q-animal', 'q-likecolor', 'q-what', 'q-trick', 'here-you-are', 'sleepy-no', 'go-pop']);

  let eyes = null;
  const opening = openEyes(signal, 9000).then((e) => { // 카메라가 늦게 켜져도 놀이는 먼저 시작합니다
    if (!e || signal.aborted) return;
    eyes = e;
    scene.firstElementChild.append(e.video);
    scene.classList.add('seen');
    const paws = [];
    (function follow() { // 손을 알아보면 반짝이가 따라다닙니다
      if (signal.aborted || !eyes) { paws.forEach((p) => p.remove()); return; }
      const at = scene.getBoundingClientRect(), hands = eyes.hands();
      while (paws.length < hands.length) { const p = h('i', { class: 'paw' }); paws.push(p); glow.append(p); }
      paws.forEach((p, i) => { p.hidden = !hands[i]; if (hands[i]) p.style.translate = `${hands[i].x - at.left}px ${hands[i].y - at.top}px`; });
      requestAnimationFrame(follow);
    })();
  }).catch(() => {});
  await Promise.race([opening, wait(2500, signal)]);

  tell('q-trick');
  const list = [...fresh(Object.keys(ASKS).map((id) => ({ id })), 2, (m) => ASKS[m.id]).map((m) => m.id), 'trick']; // 오늘 이미 물어본 것은 되도록 빼고, 수다에서도 겹치지 않게 적어 둡니다
  for (const [i, name] of list.entries()) {
    show(null);
    drops.replaceChildren();
    await crew.turn(i);
    const kid = crew.kid(i), m = MISSIONS[name](kid);
    preload(m.items.flatMap((x) => [m.say(x), ...m.back(x)]));
    asked(m.ask);
    const x = await grab(m), s = sentence(m.say(x));
    show(s.id);
    const part = () => { bump(x.el.firstElementChild, 'shake'); fx('boing'); }, choices = [{ id: 'pop', el: x.el }];
    await lead(ui, s, { prompt: m.secret ? [m.ask] : [s.id], said: x.said, kid, choices, part });
    x.face.classList.remove('shadow');
    x.el.classList.add('big'); // 한 번 말하면 커지고, 한 번 더 말하면 펑!
    fx('drip');
    bump(x.face, 'hop');
    momo.act('surprise').catch(() => {});
    await wait(700, signal);
    await crew.call(i + 1);
    await lead(ui, s, { prompt: crew.duo ? [s.id] : ['again-2', s.id], kid: crew.kid(i + 1), choices, part, chances: 1 });
    keepLine(s);
    await burst(x);
    crew.cheer();
    order.classList.add('empty');
    crew.pass(i); // 이야기는 방울을 고른 아이와 이어 갑니다
    await Promise.all([say(m.back(x), signal), momo.act(typeof m.act === 'function' ? m.act(x) : m.act)]);
    if (name === 'trick') await body(x, kid);
    else {
      const about = m.secret ? { q: { key: s.id, thing: x.id } } : { q: question(m.ask), said: x.id };
      await converse(ui, nextAfter(about), { turns: 1, kid, show: talkAbout }); // 목소리를 되돌려 듣는 시간이 있어서 한 번만 묻습니다
    }
    fx('star');
    bar.add();
    await wait(300, signal);
  }
  await shower();
  eyes?.close(); // 카메라는 쓰고 나면 바로 끕니다
  eyes = null;
  scene.classList.remove('seen');
  bar.add();
  await recall(root, { signal, crew });
  finish();

  function talkAbout(q) {
    show(q.ask, q.ko);
    const el = h('button', { class: 'drop talk' }, h('span', { class: 'ball' }, picture(q)));
    drops.replaceChildren(el);
    return [{ id: 'next', el }];
  }

  // 방울 고르기: 손을 대거나, 누르거나, 이름을 말하거나
  async function grab(m) {
    for (const [i, x] of m.items.entries()) x.el = h('button', { class: `drop ${x.tint ? 'dyed' : ''}`, 'aria-label': x.w.ko, style: { '--i': i, '--tint': x.tint || '#fff' } }, h('span', { class: 'ball' }, x.face));
    drops.replaceChildren(...m.items.map((x) => x.el));
    show(m.ask, m.ko);
    fx('splash');
    let x = null, prompt = [m.ask], misses = 0, chats = 0;
    while (!x) {
      const stop = eyes?.watch(m.items, { onHover: (y, v) => y.el.style.setProperty('--fill', v.toFixed(2)) });
      let r;
      try { r = await takeTurn({ mic, momo, answers: m.items, choices: m.items, prompt, again: m.ask, signal, onPlay: line.sing, question: textOf(m.ask), chat: !m.secret && chats < 1 }); } finally { stop?.(); }
      if (r.changed) { prompt = [m.ask]; continue; }
      if (r.reply) { chats++; await answerBack(ui, r.reply); prompt = [m.ask]; continue; }
      x = m.items.find((y) => y.id === (r.by === 'tap' ? r.id : r.match?.id));
      if (x) x.said = r.guesses || [];
      else if (++misses >= (r.heard ? 3 : patience()) || (auto() && (r.by !== 'voice' || r.blob))) x = one(m.items);
      prompt = [m.ask];
    }
    // 잡은 방울은 가운데로, 나머지는 하늘로
    fx('tap');
    const a = x.el.getBoundingClientRect(), b = drops.getBoundingClientRect();
    for (const y of m.items) { y.el.style.setProperty('--fill', 0); y.el.disabled = y !== x; if (y !== x) y.el.classList.add('away'); }
    x.el.style.translate = `${b.left + b.width / 2 - a.left - a.width / 2}px ${b.top + b.height / 2 - a.top - a.height / 2}px`;
    x.el.classList.add('held');
    return x;
  }

  async function burst(x) {
    fx('bubble');
    x.el.classList.add('burst');
    spray(x.el);
    if (!calm()) bump(x.face, 'hop');
    await wait(500, signal);
  }
  function spray(el, n = 12) { // 물방울이 튑니다
    if (calm()) return;
    const a = el.getBoundingClientRect(), at = scene.getBoundingClientRect();
    const box = h('div', { class: 'spray', style: { left: `${a.left + a.width / 2 - at.left}px`, top: `${a.top + a.height / 2 - at.top}px` } },
      Array.from({ length: n }, (_, i) => h('i', { style: { '--a': `${(360 / n) * i + rand(20)}deg`, '--far': `${a.width * (0.6 + Math.random() * 0.5)}px` } })));
    scene.append(box);
    setTimeout(() => box.remove(), 700);
  }

  // 몸 놀이: "How about you? Can you jump?" → 같이 셋까지 → 음악이 멈추면 얼음!
  async function body(x, kid) {
    const q = { ...question(`can-${x.id}`), lead: ['about-you'] };
    await follow(ui, q, { kid, choices: talkAbout(q) });
    order.classList.add('empty');
    const balls = Array.from({ length: 3 }, (_, i) => h('span', { class: 'drop small', style: { '--i': i } }, h('span', { class: 'ball' }, art(word('star').art))));
    drops.replaceChildren(...balls);
    for (const [i, el] of balls.entries()) { // 움직일수록 빨리 터집니다. 가만히 있어도 조금 뒤에는 넘어갑니다
      let power = 0;
      for (let t = 0; t < 1600 && power < 1; t += 100) { await wait(100, signal); power += (eyes ? eyes.moving() * 1.6 : 0.12) + 0.02; el.style.setProperty('--fill', Math.min(1, power).toFixed(2)); }
      fx('pop');
      el.classList.add('burst');
      spray(el, 8);
      await Promise.all([say(`cnt-${i + 1}`, signal), momo.act(`${x.id}1`)]);
    }
    tuneMusic({ hearing: true }); // 음악이 뚝!
    scene.classList.add('frozen');
    try {
      await say('sleepy-no', signal); // "Okay! Shh! Let's rest."
      let moved = 0, n = 0;
      for (let t = 0; t < 2400; t += 100) { await wait(100, signal); n++; moved += eyes ? eyes.moving() : 0; }
      scene.classList.remove('frozen');
      fx('tada');
      await Promise.all([say(!eyes ? 'yes-1' : moved / n < 0.06 ? 'yes-4' : 'nice-1', signal), momo.act('laugh')]);
    } finally { scene.classList.remove('frozen'); tuneMusic({ hearing: false }); }
  }

  // 마지막: 다 함께 "Pop, pop, balloons!" 하고 외치면 방울이 쏟아집니다
  async function shower() {
    drops.replaceChildren(...some(WORDS, 5).map((w, i) => h('span', { class: 'drop small', style: { '--i': i } }, h('span', { class: 'ball' }, art(w.art)))));
    show('go-pop');
    if (crew.duo) await crew.both();
    await lead(ui, sentence('go-pop'), { chances: 1 });
    order.classList.add('empty');
    drops.replaceChildren();
    const live = new Set(), box = drops.getBoundingClientRect();
    for (let i = 0; i < 12; i++) {
      const w = one(WORDS), el = h('button', { class: 'drop rain', 'aria-label': w.ko, style: { left: `${4 + ((i * 37) % 84)}%`, '--y': `${8 + ((i * 29) % 66)}%`, '--t': `${5 + Math.random() * 2.5}s`, '--d': `${(i * 0.45).toFixed(2)}s` } }, h('span', { class: 'ball' }, art(w.art)));
      const d = { el };
      el.addEventListener('click', () => { if (!live.delete(d)) return; fx('bubble'); spray(el, 8); el.classList.add('burst'); setTimeout(() => el.remove(), 260); });
      live.add(d);
      drops.append(el);
    }
    const end = performance.now() + 9500;
    let stop = () => {};
    const inside = (d) => { const r = d.el.getBoundingClientRect(); return r.bottom > box.top + 20 && r.top < box.bottom - 20; };
    while (live.size && performance.now() < end) { // 손이 닿는 것부터 터집니다. 카메라가 없으면 모모가 도와줍니다
      stop();
      const near = [...live].filter(inside);
      if (eyes) stop = eyes.watch(near, { hold: 60, rest: 0 }) || stop;
      else if (near.length && !rand(3)) one(near).el.click();
      await wait(250, signal);
    }
    stop();
    for (const d of [...live]) if (inside(d)) d.el.click(); else d.el.remove();
    confetti(scene);
    await Promise.all([say(praise(), signal), momo.act('cheer')]);
  }
}
