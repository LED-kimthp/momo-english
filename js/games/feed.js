// 냠냠 먹여요: 듣고 고르기. 끌어다 먹여도 되고, 톡 눌러도 됩니다.
// 큰 화면 놀이에서는 음식 이름이나 개수를 말하면 그 접시가 모모 입으로 날아갑니다.
import { h, art, topBar, bump, some, shuffle, one, wait, calm } from '../ui.js';
import { byTheme, number, FEED_COUNTABLE } from '../content.js';
import { state, practice, tried } from '../store.js';
import { say, preload, fx } from '../audio.js';
import { createMomo } from '../momo.js';
import { createCrew, grows } from '../crew.js';
import { auto, micButton, takeTurn } from '../turn.js';

export async function play(root, { signal, home, finish }) {
  const crew = createCrew(root, signal, state.plays.feed % 2);
  const bar = topBar(5, home, crew.el);
  const mic = micButton();
  const momo = createMomo(signal);
  const line = h('p', { class: 'line', lang: 'en' });
  const table = h('div', { class: 'table' });
  root.append(bar.el, h('div', { class: 'scene feed' }, h('div', { class: 'bubble order' }, line), momo.el, table, auto() && mic.el));
  const counts = Math.min(3, state.plays.feed); // 놀이를 할수록 "두 개, 세 개" 문제가 늘어납니다
  preload(['yum-1', 'yum-2', 'yum-3', 'again-2', 'louder', 'together']);
  await momo.act('wave');

  const singles = practice(byTheme('food'), 5);
  for (let i = 0; i < 5; i++) {
    const together = crew.duo && i === 4;
    const kid = crew.duo && !together ? crew.kid(i) : undefined;
    const counting = i >= 5 - counts && grows(kid);
    line.textContent = '';
    line.parentElement.classList.add('empty');
    table.replaceChildren();
    if (together) await crew.both(); else await crew.turn(i);
    let order, text, plates;
    if (counting) {
      const w = one(FEED_COUNTABLE), n = 2 + Math.floor(Math.random() * 3);
      order = `want-${n}-${w.id}`;
      text = `${['', '', 'Two', 'Three', 'Four'][n]} ${w.many}, please!`;
      plates = shuffle([n, ...some([1, 2, 3, 4].filter((x) => x !== n), 2)])
        .map((x) => ({ right: x === n, name: `n-${x}-${w.id}`, w, n: x }));
    } else {
      const w = singles[i];
      order = `want-${w.id}`;
      text = w.want;
      plates = shuffle([w, ...some(byTheme('food').filter((x) => x.id !== w.id), 2)])
        .map((x) => ({ right: x === w, name: `its-${x.id}`, w: x, n: 1 }));
    }
    line.textContent = text;
    line.parentElement.classList.remove('empty');
    bump(line.parentElement, 'arrive');
    for (const [j, p] of plates.entries()) {
      p.el = h('button', { class: 'plate', 'aria-label': `${p.w.ko}${p.n > 1 ? ` ${p.n}개` : ''}`, style: { '--i': j } },
        h('span', { class: `flock n${p.n}` }, Array.from({ length: p.n }, () => art(p.w.art))));
    }
    table.replaceChildren(...plates.map((p) => p.el));
    preload([order, ...plates.map((p) => p.name)]);

    let prompt = [order];
    for (;;) {
      const p = auto() ? await tell(plates, prompt, order, { mic, momo, signal }) : await choose(plates, prompt, order, momo, signal);
      if (!p.right) {
        fx('no');
        if (!counting) tried(singles[i].id, false, kid);
        p.el.disabled = true;
        bump(p.el, 'shake');
        await say(p.name, signal);
        prompt = [order];
        continue;
      }
      if (!counting) tried(p.w.id, true, kid);
      await eat(p.el, momo, signal);
      bar.add();
      await Promise.all([say([`yum-${1 + Math.floor(Math.random() * 3)}`, p.name], signal), momo.act('munch')]);
      break;
    }
    await wait(200, signal);
  }
  fx('burp');
  await Promise.all([momo.act('hug'), wait(700, signal)]);
  finish();
}

// 말로 고르기: 못 알아들어도 두세 번이면 알맞은 접시로 넘어갑니다
async function tell(plates, first, order, { mic, momo, signal }) {
  let prompt = first, misses = 0;
  for (;;) {
    const open = plates.filter((p) => !p.el.disabled);
    const counting = plates.some((p) => p.n > 1);
    const answers = open.map((p) => (counting ? { id: p.name, en: number(p.n).en, hear: number(p.n).hear } : { id: p.name, en: p.w.en, hear: p.w.hear }));
    const r = await takeTurn({ mic, momo, answers, choices: open.map((p) => ({ id: p.name, el: p.el })), prompt, signal });
    if (r.changed) { prompt = [order]; continue; }
    const said = open.find((p) => p.name === (r.by === 'tap' ? r.id : r.match?.id));
    if (said) return said;
    misses++;
    if (r.by !== 'voice' || r.blob || (r.heard && misses >= 2) || misses >= 3) return open.find((p) => p.right);
    prompt = [r.heard ? 'again-2' : 'louder', order];
  }
}

// 톡 누르기와 끌기를 함께 받습니다
function choose(plates, prompt, order, momo, signal) {
  return new Promise((resolve, reject) => {
    const ac = new AbortController();
    const on = { signal: ac.signal };
    signal.addEventListener('abort', () => { ac.abort(); reject(new DOMException('stopped', 'AbortError')); }, on);
    const done = (p) => { ac.abort(); momo.gape(0); resolve(p); };
    (async () => {
      await say(prompt, ac.signal);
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
}
