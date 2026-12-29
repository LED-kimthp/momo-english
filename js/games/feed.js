// 냠냠 먹여요: 듣고 고르기. 끌어다 먹여도 되고, 톡 눌러도 됩니다.
// 큰 화면 놀이에서는 음식 이름이나 개수를 말하면 그 접시가 모모 입으로 날아갑니다.
// 고른 다음에는 문장을 말해야 먹습니다.
//  - 모모가 시킨 음식은 "Here you are!" 하고 건네줍니다
//  - 가운데 두 판은 아이가 메뉴를 고르고 "Do you like milk?" 하고 물어봅니다. 음식에 따라 모모가 좋아하거나 뱉어 냅니다
import { art, h, topBar, bump, calm, one, picture, shuffle, some, wait } from '../ui.js';
import { ASKS, byTheme, number, sentence, FEED_COUNTABLE } from '../content.js';
import { state, practice, tried } from '../store.js';
import { say, preload, fx, textOf } from '../audio.js';
import { createMomo } from '../momo.js';
import { createCrew, grows } from '../crew.js';
import { createLine } from '../line.js';
import { again, bring } from '../today.js';
import { askOn, converse } from '../chat.js';
import { encore, recall } from '../encore.js';
import { answerBack, lead } from '../frame.js';
import { mode } from '../speech.js';
import { auto, micButton, patience, takeTurn } from '../turn.js';

const TREAT = [2, 3]; // 아이가 메뉴를 고르는 판
const taste = (w) => ASKS.find((q) => q.food === w.id); // 모모가 그 음식을 좋아하는지
const hates = (w) => taste(w).act === 'no';

export async function play(root, { signal, home, finish }) {
  const crew = createCrew(root, signal, state.plays.feed % 2);
  const bar = topBar(5, home, crew.el);
  const mic = micButton();
  const momo = createMomo(signal);
  const line = createLine('line'), talks = auto() || mode() !== 'none';
  const ui = { mic, momo, line, signal };
  const table = h('div', { class: 'table' });
  root.append(bar.el, h('div', { class: 'scene feed' }, h('div', { class: 'bubble order' }, line.el), momo.el, table, talks && mic.el));
  const counts = [4, 1, 0].slice(0, state.plays.feed); // 놀이를 할수록 "두 개, 세 개" 문제가 늘어납니다
  const order = (text) => {
    line.set(text ? { en: text } : null);
    line.el.parentElement.classList.toggle('empty', !text);
    if (text) bump(line.el.parentElement, 'arrive');
  };
  // 고른 접시를 들고 문장으로 말하면 먹습니다. 접시를 한 번 더 눌러도 됩니다
  const hand = async (p, s, kid, chances) => {
    p.el.classList.add('chosen');
    fx('tap');
    if (talks) await lead(ui, s, { said: p.said, kid, chances, choices: [{ id: 'give', el: p.el }], part: () => bump(p.el.firstElementChild, 'hop') });
    else { order(s.en); await say(s.id, signal); }
    p.el.classList.remove('chosen');
  };
  const lay = (plates) => {
    for (const [j, p] of plates.entries()) {
      p.el = h('button', { class: 'plate', 'aria-label': `${p.w.ko}${p.n > 1 ? ` ${p.n}개` : ''}`, style: { '--i': j } },
        h('span', { class: `flock n${p.n}` }, Array.from({ length: p.n }, () => art(p.w.art))));
    }
    table.replaceChildren(...plates.map((p) => p.el));
  };
  const eaten = [];
  // 무엇을 먹일지는 아이 마음. 싫어하는 음식도 하나 섞여 있어요
  const treat = async (kid) => {
    const foods = byTheme('food').filter((w) => !eaten.includes(w)), good = foods.filter((w) => !hates(w));
    const liked = bring(good, kid); // 아이가 아까 말한 음식이 있으면 그것부터
    const plates = shuffle([one(foods.filter(hates)), liked, one(good.filter((w) => w !== liked))]).map((w) => ({ right: true, name: `its-${w.id}`, w, n: 1 }));
    const names = plates.map((p) => `w-${p.w.id}`);
    preload(['go-feed', ...names, ...plates.flatMap((p) => [`ask-${taste(p.w).id}`, `ans-${taste(p.w).id}`])]);
    order(textOf('go-feed'));
    lay(plates);
    const onPlay = (id) => { const p = plates[names.indexOf(id)]; if (p) bump(p.el.firstElementChild, 'hop'); }; // 이름을 들려주는 접시가 폴짝
    const menu = ['go-feed', ...names];
    const p = auto() ? await tell(plates, menu, 'go-feed', { mic, momo, signal, onPlay }) : await choose(plates, menu, 'go-feed', momo, signal, onPlay);
    eaten.push(p.w);
    const q = taste(p.w);
    for (const x of plates) if (x !== p) x.el.disabled = true;
    await hand(p, sentence(`ask-${q.id}`), kid); // "Do you like milk?"
    const back = await eat(p.el, momo, signal);
    crew.cheer();
    order(q.a);
    const spit = async () => { // 퉤! 싫어하는 음식은 접시째 돌아옵니다
      await wait(500, signal);
      fx('boing');
      p.el.style.visibility = '';
      back();
    };
    await Promise.all([say(`ans-${q.id}`, signal), momo.act(q.act), hates(p.w) && spit()]);
    if (!talks) return;
    await converse(ui, askOn(sentence(`ask-${q.id}`)), { kid, show: (x) => { // "How about you? Do you like milk?"
      order(textOf(x.ask));
      table.replaceChildren(h('div', { class: 'plate talk' }, picture(x)));
    } });
  };
  preload(['yum-1', 'yum-2', 'yum-3', 'again-1', 'again-2', 'louder', 'together', 'here-you-are']);
  await momo.act('wave');

  const singles = practice(byTheme('food'), 5);
  for (let i = 0; i < 5; i++) {
    const together = crew.duo && i === 4;
    const kid = crew.duo && !together ? crew.kid(i) : undefined;
    const counting = counts.includes(i) && !together && grows(kid); // 쉬운 단계나 다 함께 할 때는 세지 않습니다
    order('');
    table.replaceChildren();
    if (together) await crew.both(); else await crew.turn(i);
    if (TREAT.includes(i)) {
      await treat(kid);
      bar.add();
      await wait(300, signal);
      continue;
    }
    let ask, text, plates;
    if (counting) {
      const w = one(FEED_COUNTABLE), n = 2 + Math.floor(Math.random() * 3);
      ask = `want-${n}-${w.id}`;
      text = `${['', '', 'Two', 'Three', 'Four'][n]} ${w.many}, please!`;
      plates = shuffle([n, ...some([1, 2, 3, 4].filter((x) => x !== n), 2)])
        .map((x) => ({ right: x === n, name: `n-${x}-${w.id}`, w, n: x }));
    } else {
      const w = singles[i];
      ask = `want-${w.id}`;
      text = w.want;
      plates = shuffle([w, ...some(byTheme('food').filter((x) => x.id !== w.id), 2)])
        .map((x) => ({ right: x === w, name: `its-${x.id}`, w: x, n: 1 }));
    }
    order(text);
    lay(plates);
    preload([ask, ...plates.map((p) => p.name)]);

    let prompt = [ask];
    for (;;) {
      const p = auto() ? await tell(plates, prompt, ask, { mic, momo, signal }) : await choose(plates, prompt, ask, momo, signal);
      if (!p.right) {
        fx('no');
        if (!counting) tried(singles[i].id, false, kid);
        p.el.disabled = true;
        bump(p.el, 'shake');
        await say(p.name, signal);
        prompt = [ask];
        continue;
      }
      if (!counting) tried(p.w.id, true, kid);
      p.said = []; // 고른 말과 건네는 말은 따로
      for (const x of plates) if (x !== p) x.el.disabled = true;
      await hand(p, sentence('here-you-are'), kid);
      await eat(p.el, momo, signal);
      bar.add();
      crew.cheer();
      await Promise.all([say([`yum-${1 + Math.floor(Math.random() * 3)}`, p.name], signal), momo.act('munch')]);
      if (i === 1 && talks) await encore(root, sentence(counting ? p.name : `want-${p.w.id}`), { signal, crew, at: i + 1 }); // 이번에는 아이들이 주문합니다
      break;
    }
    await wait(200, signal);
  }
  if (talks) await recall(root, { signal, crew });
  fx('burp');
  await Promise.all([momo.act('hug'), wait(700, signal)]);
  finish();
}

// 말로 고르기: 못 알아들어도 두세 번이면 알맞은 접시로 넘어갑니다
async function tell(plates, first, order, { mic, momo, signal, onPlay }) {
  let prompt = first, misses = 0, chats = 0;
  for (;;) {
    const open = plates.filter((p) => !p.el.disabled);
    const counting = plates.some((p) => p.n > 1);
    const answers = open.map((p) => (counting ? { id: p.name, en: number(p.n).en, hear: number(p.n).hear } : { id: p.name, en: p.w.en, hear: p.w.hear }));
    const r = await takeTurn({ mic, momo, answers, choices: open.map((p) => ({ id: p.name, el: p.el })), prompt, signal, onPlay, question: textOf(order), chat: chats < 1 });
    if (r.changed) { prompt = [order]; continue; }
    if (r.reply) { chats++; await answerBack({ momo, signal }, r.reply); prompt = [order]; continue; }
    const said = open.find((p) => p.name === (r.by === 'tap' ? r.id : r.match?.id));
    if (said) { said.said = r.guesses; return said; }
    misses++;
    if (r.by !== 'voice' || r.blob || (r.heard && misses >= 2) || misses >= patience()) return one(open.filter((p) => p.right));
    prompt = [again(r.heard), order];
  }
}

// 톡 누르기와 끌기를 함께 받습니다
function choose(plates, prompt, order, momo, signal, onPlay) {
  return new Promise((resolve, reject) => {
    const ac = new AbortController();
    const on = { signal: ac.signal };
    signal.addEventListener('abort', () => { ac.abort(); reject(new DOMException('stopped', 'AbortError')); }, on);
    const done = (p) => { ac.abort(); momo.gape(0); resolve(p); };
    (async () => {
      await say(prompt, ac.signal, onPlay);
      for (let i = 0; i < 4; i++) { await wait(7000, ac.signal); await say(order, ac.signal); }
    })().catch(() => {});

    for (const p of plates) {
      let from = null;
      p.el.addEventListener('pointerdown', (e) => {
        if (from) return;
        from = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
        p.el.setPointerCapture(e.pointerId);
        p.el.classList.add('held');
      }, on);
      p.el.addEventListener('pointermove', (e) => {
        if (from?.id !== e.pointerId) return;
        const dx = e.clientX - from.x, dy = e.clientY - from.y;
        if (Math.hypot(dx, dy) > 12) from.moved = true;
        if (!from.moved) return;
        p.el.style.translate = `${dx}px ${dy}px`;
        const m = momo.el.getBoundingClientRect();
        const far = Math.hypot(e.clientX - (m.left + m.width / 2), e.clientY - (m.top + m.height * 0.68)) / m.width;
        momo.gape(Math.max(0, Math.min(1, 1.35 - far * 1.3)));
      }, on);
      const drop = (e) => {
        if (from?.id !== e.pointerId) return;
        const { moved } = from;
        from = null;
        p.el.classList.remove('held');
        momo.gape(0);
        if (e.type === 'pointercancel' || !moved) { p.el.style.translate = ''; return; }
        const m = momo.el.getBoundingClientRect();
        const over = e.clientX > m.left && e.clientX < m.right && e.clientY > m.top && e.clientY < m.bottom;
        p.dropped = performance.now();
        if (!over || !p.right) p.el.style.translate = '';
        if (over) done(p);
      };
      p.el.addEventListener('pointerup', drop, on);
      p.el.addEventListener('pointercancel', drop, on);
      p.el.addEventListener('click', () => { if (!(performance.now() - (p.dropped || -1e4) < 300)) done(p); }, on);
    }
  });
}

// → 접시를 제자리로 돌려보내는 함수
async function eat(plate, momo, signal) {
  momo.gape(1);
  const m = momo.el.getBoundingClientRect(), f = plate.getBoundingClientRect();
  const [x = 0, y = 0] = (getComputedStyle(plate).translate || '').split(' ').map((v) => parseFloat(v) || 0);
  const to = `${x + m.left + m.width / 2 - (f.left + f.width / 2)}px ${y + m.top + m.height * 0.7 - (f.top + f.height / 2)}px`;
  plate.classList.add('eaten');
  const fly = plate.animate(
    [{ translate: `${x}px ${y}px`, scale: 1 }, { translate: to, scale: 0.12 }],
    { duration: calm() ? 1 : 420, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' });
  await Promise.race([fly.finished, wait(700, signal)]);
  plate.style.visibility = 'hidden';
  momo.gape(0);
  fx('munch');
  return () => fly.reverse();
}
