// 풍선 팡팡: 문장으로 말하면 풍선이 터지고, 안에서 무언가 나옵니다.
//  1) "What color do you like?" 아이가 색을 고르면 모모가 되받아 확인합니다: "Red! I like red, too!"
//  2) "Pop the red balloons!" 하고 말하면 그 색이 한꺼번에 터집니다. 낱말만 말하면 흔들리기만 합니다
//  3) "Guess! What is it?" 그림자를 맞히고 "It's a rocket!" 하고 말합니다. 아이가 아까 꺼낸 것이 나오기도 합니다
//  4) 거기서 대화가 이어집니다: "Do you like pizza?", "What does a cow say?"
// 둘이 놀 때는 한 아이가 터뜨리고, 친구가 맞힙니다. 마지막에는 함께 "Pop, pop, balloons!"
import { art, h, topBar, bump, calm, one, picture, wait } from '../ui.js';
import { COLORS, LETTERS, SOUNDS, WORDS, byTheme, color, sentence } from '../content.js';
import { state, tried } from '../store.js';
import { say, preload, fx, textOf } from '../audio.js';
import { createLine } from '../line.js';
import { createMomo } from '../momo.js';
import { createCrew, grows } from '../crew.js';
import { again, bring, fresh, praise } from '../today.js';
import { askOn, converse } from '../chat.js';
import { encore, recall } from '../encore.js';
import { answerBack, full, lead } from '../frame.js';
import { whole } from '../match.js';
import { auto, micButton, takeTurn } from '../turn.js';

const ROUNDS = 3; // 그리고 마지막에 다 함께 한 판
const TAPS = 3;   // 손으로 터뜨릴 때는 세 개
const INSIDE = [byTheme('animals'), byTheme('food'), WORDS.filter((w) => ['go', 'sky'].includes(w.theme))]; // 판마다 풍선에 숨는 것
// 쪽을 이어 붙인 종이풍선: 뒤 하늘에 그림자가 지고, 빛은 왼쪽 위에서 듭니다
const balloonSvg = (c) => `<svg viewBox="0 0 100 132" aria-hidden="true">
  <path d="M50 3c26 0 44 20 44 46 0 28-24 53-44 53S6 77 6 49C6 23 24 3 50 3z" fill="#321B41" opacity=".13" transform="translate(5 7)"/>
  <path d="M50 108c-6 8 5 12 0 22" stroke="#321B41" stroke-width="2.500" stroke-linecap="round" fill="none" opacity=".5"/>
  <path d="M42 110l8-11 8 11-8-3z" fill="${c.dark}"/>
  <path d="M50 3c26 0 44 20 44 46 0 28-24 53-44 53S6 77 6 49C6 23 24 3 50 3z" fill="${c.hex}"/>
  <path d="M50 3c26 0 44 20 44 46 0 28-24 53-44 53 16-12 27-32 27-53S66 12 50 3z" fill="${c.dark}" opacity=".5"/>
  <path d="M50 3c10 10 13 28 13 46S59 88 50 102C41 88 37 67 37 49S40 13 50 3z" fill="#fff" opacity=".2"/>
  <path d="M50 3C34 12 23 28 23 49s11 41 27 53C30 102 6 77 6 49 6 23 24 3 50 3z" fill="#fff" opacity=".1"/>
  <path d="M15 47c0-13 6-23 14-29 3-2 6 1 4 4-5 7-8 14-9 25-1 6-9 6-9 0z" fill="#fff" opacity=".72"/></svg>`;

export async function play(root, { signal, home, finish }) {
  const crew = createCrew(root, signal, state.plays.pop % 2);
  const abc = state.plays.pop % 2 === 1; // 두 번에 한 번은 글자 풍선도 나옵니다
  const mic = micButton(), momo = createMomo(signal), line = createLine('line');
  const bar = topBar(ROUNDS + 1, home, crew.el);
  const ko = h('p', { class: 'ko' });
  const bubble = h('div', { class: 'bubble order empty' }, line.el, state.set.korean && ko);
  const sky = createSky(signal);
  root.append(bar.el, h('div', { class: 'scene pop' }, sky.el, bubble, momo.el, mic.el));
  const ui = { mic, momo, line, signal };
  const show = (s, hint) => {
    bubble.classList.toggle('empty', !s);
    if (!s) return;
    line.set(s);
    ko.textContent = hint;
    bump(bubble, 'arrive');
  };
  preload(['q-likecolor', 'q-who', 'q-what', 'nice-1', 'go-pop']);

  const used = new Set(); // 이번 놀이에서 터뜨린 색
  const other = () => fresh(COLORS.filter((x) => !used.has(x.id)), 1, (x) => `pop-color-${x.id}`)[0];
  for (let i = 0; i < ROUNDS; i++) {
    show(null);
    sky.float(COLORS);
    await crew.turn(i);
    const kid = crew.kid(i), L = abc && i === 1 && grows(kid) && fresh(LETTERS)[0];
    const c = L ? null : i < (crew.duo ? 2 : 1) ? await pickColor() : other(); // 좋아하는 색은 아이마다 한 번만 물어봅니다
    if (c) used.add(c.id);
    const s = sentence(L ? `pop-l-${L.id}` : `pop-${c.id}`);
    sky.float(L ? COLORS : [c], L?.L);
    show(s, s.ko);
    await burstAll(s, kid);
    crew.cheer();
    if (L) await letterGift(L); else await guess(bring(INSIDE[i], crew.kid(i + 1), WORDS), i);
    fx('star');
    bar.add();
    await wait(300, signal);
  }

  // 마지막 판: 다 함께 외치면 모두 터집니다
  show(null);
  sky.float(COLORS);
  if (crew.duo) await crew.both();
  for (const c of [other(), null]) { // 새 색 한 번, 그리고 모든 풍선
    const s = sentence(c ? `pop-${c.id}` : 'go-pop');
    sky.float(c ? [c] : COLORS);
    show(s, s.ko);
    await burstAll(s, undefined, 1);
  }
  bar.add();
  crew.cheer();
  await Promise.all([say(praise(), signal), momo.act('dance')]);
  await recall(root, { signal, crew });
  finish();

  // 떠 있는 풍선이 그대로 보기가 됩니다
  async function pickColor() {
    const picks = COLORS.map((c) => ({ id: c.id, el: h('button') })); // 풍선을 누르면 대신 눌리는 단추
    sky.onTap = (b) => picks.find((p) => p.id === b.c.id).el.click();
    show({ id: 'q-likecolor', en: textOf('q-likecolor') }, '무슨 색이 좋아요?');
    let id = null, misses = 0, chats = 0, prompt = ['q-likecolor'];
    while (id == null) {
      const r = await takeTurn({ mic, momo, answers: COLORS.map((c) => ({ id: c.id, en: c.id, hear: c.hear })), choices: picks, prompt, again: 'q-likecolor', signal, onPlay: line.sing, question: textOf('q-likecolor'), chat: chats < 1 });
      if (r.changed) { prompt = ['your-turn']; continue; }
      if (r.reply) {
        const said = r.reply.id.startsWith('likec-') && r.reply.id.slice(6);
        if (said) { id = said; break; }
        chats++;
        await answerBack(ui, r.reply);
        prompt = ['q-likecolor'];
        continue;
      }
      id = r.by === 'tap' ? r.id : r.match?.id ?? null;
      if (id == null && (r.by !== 'voice' || r.blob || ++misses >= 2)) id = one(COLORS).id;
      prompt = [again(r.heard), 'q-likecolor'];
    }
    sky.onTap = null;
    sky.float([color(id)]);
    preload([`pop-${id}`]);
    await Promise.all([say(`likec-${id}`, signal), momo.act('jump1')]);
    return color(id);
  }

  async function burstAll(s, kid, chances) {
    const enough = h('button');
    let taps = 0;
    sky.onTap = (b) => { sky.hit(b); if (++taps >= TAPS) enough.click(); };
    await lead(ui, s, { kid, chances, choices: [{ id: 'taps', el: enough }], part: sky.wobble });
    sky.onTap = null;
    await Promise.all([sky.popAll(), momo.act('jump')]);
  }

  async function letterGift(L) {
    const gift = h('div', { class: 'reveal' }, art(L.art), h('b', { lang: 'en' }, L.L));
    sky.el.append(gift);
    line.set({ id: `for-${L.id}`, en: textOf(`for-${L.id}`) });
    ko.textContent = '';
    await say(`for-${L.id}`, signal, line.sing);
    await wait(500, signal);
    gift.remove();
  }

  // 그림자 맞히기. 둘이 놀 때는 풍선을 터뜨린 아이가 아니라 친구가 맞힙니다
  async function guess(w, i) {
    const kid = crew.kid(i + 1), s = sentence(`its-${w.id}`);
    const shade = art(w.art, 'shadow', w.ko), gift = h('button', { class: 'reveal' }, shade);
    const [ask] = fresh([w.theme === 'animals' ? 'q-who' : 'q-what', ...(SOUNDS.some((x) => x.id === w.id) ? [`says-${w.id}`] : [])], 1, (x) => (x.startsWith('says') ? x : `${x}-${i}`));
    preload([ask, s.id]);
    sky.el.append(gift);
    show({ id: ask, en: textOf(ask) }, w.theme === 'animals' ? '누구일까요?' : '무엇일까요?');
    await crew.call(i + 1);
    let r, misses = 0, chats = 0, prompt = [ask];
    for (;;) {
      r = await takeTurn({ mic, momo, answers: byTheme(w.theme), choices: [{ id: w.id, el: gift }], prompt, again: ask, signal, onPlay: line.sing, question: textOf(ask), chat: chats < 1 });
      if (r.changed) { prompt = ['your-turn']; continue; }
      if (r.reply && r.reply.id !== s.id) { chats++; await answerBack(ui, r.reply); prompt = [ask]; continue; }
      if (r.by !== 'voice' || r.match || r.blob || r.reply || ++misses >= 2) break;
      prompt = [again(r.heard), ask];
    }
    const right = r.match?.id === w.id || r.reply?.id === s.id;
    if (r.by === 'voice' && r.heard && !r.blob) tried(w.id, right, kid);
    shade.classList.remove('shadow'); // 틀려도 꾸짖지 않고 열어 보여 줍니다
    bump(gift, 'hop');
    fx(right || r.by === 'tap' ? 'star' : 'boing');
    show(s, s.ko);
    if (r.match && !(right && whole(r.guesses || [], s, full(kid)))) await say(right ? praise() : 'nice-1', signal); // 벌써 문장으로 말했으면 칭찬은 아래에서 한 번만
    await lead(ui, s, { said: r.guesses, kid, choices: [{ id: 'next', el: gift }], chances: grows(kid) ? 2 : 1 });
    bump(gift, 'hop');
    await Promise.all([say(s.reply || praise(), signal), momo.act(s.act)]);
    const q = askOn(s.reply?.[0]?.startsWith('said-') ? sentence(s.reply[0]) : s);
    if (q) {
      await crew.call(i); // 이번에는 풍선을 터뜨린 아이에게 물어봅니다
      await converse(ui, q, { kid: crew.kid(i), show: (x) => {
        show({ id: x.ask, en: textOf(x.ask) }, x.ko);
        const both = x.ask.startsWith('size-'); // 큰 것과 작은 것을 나란히
        gift.classList.toggle('sizes', both);
        gift.replaceChildren(picture(x), ...(both ? [art(x.art, 'tiny')] : []));
        bump(gift, 'hop');
        return [{ id: 'next', el: gift }];
      } });
    }
    if (i === 1) await encore(root, s, { signal, crew, at: i });
    gift.classList.add('gone');
    await wait(260, signal);
    gift.remove();
  }
}

// 풍선이 떠다니는 하늘. 놀이가 끝날 때까지 하나를 씁니다
function createSky(signal) {
  const el = h('div', { class: 'sky' });
  const live = new Set();
  let kinds = [], letter = '', timer = 0, raf = 0, last = performance.now(), lastLane = -1, quick = 0;
  signal.addEventListener('abort', () => { clearTimeout(timer); cancelAnimationFrame(raf); }, { once: true });
  const inView = (b) => b.y > -b.el.offsetHeight * 0.3 && b.y < el.clientHeight - b.el.offsetHeight * 0.7;
  const sky = {
    el,
    onTap: null,
    // 이 색들만 떠다니게. 나머지는 흩어집니다
    float(colors, text = '') {
      for (const b of [...live]) if (!colors.includes(b.c) || b.letter !== text) { live.delete(b); b.el.classList.add('away'); setTimeout(() => b.el.remove(), 600); }
      kinds = colors; letter = text; quick = 5;
      clearTimeout(timer);
      spawn();
    },
    wobble() { for (const b of live) if (inView(b)) bump(b.el.firstElementChild, 'shake'); fx('boing'); },
    hit(b) {
      if (!live.delete(b)) return;
      fx(one(['pop', 'bang', 'pop', 'down', 'squish']));
      b.el.classList.add('burst');
      setTimeout(() => b.el.remove(), 260);
    },
    async popAll() {
      while ([...live].filter(inView).length < 4 && add(el.clientHeight * (0.25 + Math.random() * 0.3))) { /* 터질 것이 모자라면 바로 띄웁니다 */ }
      kinds = [];
      clearTimeout(timer);
      await wait(200, signal);
      for (const b of [...live].filter(inView).sort((p, q) => p.y - q.y)) { sky.hit(b); await wait(130, signal); }
      for (const b of live) { b.el.classList.add('away'); setTimeout(() => b.el.remove(), 600); }
      live.clear();
    },
  };
  const spawn = () => {
    if (!kinds.length || signal.aborted) return;
    const ok = live.size < 9 && add(quick > 0 ? el.clientHeight * (0.3 + Math.random() * 0.45) : null);
    if (ok && quick > 0) quick--;
    timer = setTimeout(spawn, quick > 0 ? 120 : ok ? 900 : 300);
  };
  // 풍선 하나 띄우기. y를 주면 그 높이에서 나타납니다. 빈자리가 없으면 false
  const add = (y) => {
    const w = el.clientWidth, H = el.clientHeight;
    const size = Math.max(90, Math.min(170, Math.min(w, H) * 0.22)), lanes = Math.max(3, Math.floor(w / (size * 1.06)));
    const at = y ?? H + 10;
    const free = Array.from({ length: lanes }, (_, i) => i).filter((i) => (i !== lastLane || lanes < 4) && ![...live].some((b) => b.lane === i && Math.abs(b.y - at) < size * 1.35));
    if (!free.length || !kinds.length) return false;
    const lane = lastLane = one(free), c = one(kinds);
    const b = { c, letter, lane, y: at, x: (lane + 0.5) * (w / lanes) - size / 2, v: H / (calm() ? 20 : 15), sway: Math.random() * 6 };
    b.el = h('button', { class: 'balloon', 'aria-label': letter || c.ko, style: { width: `${size}px` }, html: balloonSvg(c) });
    if (letter) b.el.append(h('b', { lang: 'en' }, letter));
    const tap = () => { if (live.has(b)) sky.onTap?.(b); };
    b.el.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(); });
    b.el.addEventListener('click', (e) => { if (e.detail === 0) tap(); }); // 키보드
    el.append(b.el);
    live.add(b);
    return true;
  };
  const step = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (const b of live) {
      b.y -= b.v * dt;
      b.el.style.transform = `translate(${b.x + Math.sin(now / 900 + b.sway) * 9}px, ${b.y}px)`;
      if (b.y < -b.el.offsetHeight - 90) { live.delete(b); b.el.remove(); }
    }
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return sky;
}
