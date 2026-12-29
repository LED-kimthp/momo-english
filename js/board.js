// 이야기 놀이가 함께 쓰는 종이 무대. 놀이는 장면만 적고, 차례·듣기·종이·카메라는 여기서 맡습니다.
//  자리는 무대 상자(b.box)의 백분율입니다: x 0(왼쪽)–100(오른쪽), y 0(바닥)–100(꼭대기), w는 상자의 짧은 쪽을 100으로 본 너비
//  말하기: b.speak(문장, { by, to }) → 듣는 상대(to)가 귀를 기울이고, 아이가 말하면 그 목소리를 되돌려준 뒤 다음 줄로 넘어갑니다
import { h, art, bump, calm, confetti, picture, rand, topBar, wait } from './ui.js';
import { state } from './store.js';
import { fx, playVoice, preload, say, textOf } from './audio.js';
import { sentence } from './content.js';
import { converse, on, personal, question } from './chat.js';
import { createLine } from './line.js';
import { createMomo } from './momo.js';
import { createCrew } from './crew.js';
import { lead } from './frame.js';
import { keepLine, recall } from './encore.js';
import { openEyes } from './eyes.js';
import { SHADE } from './paper.js';
import { auto, micButton, patience, takeTurn } from './turn.js';

const FLOOR = 14; // 바닥 종이의 윗선. 무대 상자 아래에서 이만큼 위

export function openBoard(root, { signal, home, finish }, name, stars = 5) {
  const crew = createCrew(root, signal, state.plays[name] % 2);
  const bar = topBar(stars, home, crew.el), mic = micButton(), momo = createMomo(signal), line = createLine('line');
  const ko = h('p', { class: 'ko' }), order = h('div', { class: 'bubble order empty' }, line.el, state.set.korean && ko);
  const box = h('div', { class: 'b-box' }), glow = h('div', { class: 'glow' });
  const scene = h('div', { class: 'scene tank board' }, box, glow, order, momo.el, mic.el);
  root.append(bar.el, scene);
  const ui = { mic, momo, line, signal, voice: null };
  let draw = null, back = root.querySelector('.back');

  const show = (id, hint) => { // 위쪽 종이에 할 말을 적습니다. null이면 걷습니다
    order.classList.toggle('empty', !id);
    if (!id) return;
    line.set(sentence(id) || { id, en: textOf(id) });
    ko.textContent = hint || sentence(id)?.ko || '';
    bump(order, 'arrive');
  };
  const paint = (el) => { const r = box.getBoundingClientRect(); el.innerHTML = SHADE + [draw(Math.round((r.bottom - r.height * FLOOR / 100) / innerHeight * 1000))].flat().join(''); };
  addEventListener('resize', () => { if (draw) paint(back); }, { signal });
  const set = (el, o) => { for (const k of ['x', 'y', 'w', 'turn', 'size', 'flip', 'z']) if (o[k] != null) el.style.setProperty(`--${k}`, k === 'flip' ? (o[k] ? -1 : 1) : o[k]); if (o.fade != null) el.style.opacity = o.fade ? 0 : 1; };

  const b = {
    root, box, scene, crew, momo, mic, signal, ui, show, fx, bump, preload,
    duo: crew.duo,
    wait: (ms) => wait(ms, signal),
    // 배경 갈아 끼우기: f(바닥 윗선의 세로 자리, 0–1000)가 ply(...)들을 돌려줍니다. 앞 배경 위로 새 배경이 떠오릅니다
    async paper(f) {
      draw = f;
      const el = h('div', { class: 'back deco fresh', 'aria-hidden': 'true' });
      paint(el);
      back.after(el);
      const old = back;
      back = el;
      await wait(calm() ? 0 : 500, signal);
      old.remove();
      el.classList.remove('fresh');
    },
    // 종이 인형 세우기: what은 그림 이름이나 직접 만든 요소(svg 글이면 { svg: '...', box: [너비, 높이] })
    put(what, { x = 50, y = 4, w = 24, z, turn, flip, fade, size, cls = '', before } = {}) {
      const face = typeof what === 'string' ? art(what) : what.svg ? h('span', { class: 'cutout', style: { aspectRatio: `${what.box[0]} / ${what.box[1]}` }, html: `<svg viewBox="0 0 ${what.box[0]} ${what.box[1]}" overflow="visible">${what.svg}</svg>` }) : what;
      const el = h('div', { class: `prop ${cls}` }, h('div', { class: 'fig' }, face));
      set(el, { x, y, w, z, turn, flip, fade, size });
      if (before) before.before(el); else box.append(el);
      return el;
    },
    // 옮기기: { x, y, w, turn(도), size(배율), flip, fade } 가운데 바꿀 것만. ms 동안 움직이고 끝날 때까지 기다립니다
    async go(el, to, ms = 700, ease = 'cubic-bezier(.35, 0, .25, 1)') {
      if (calm()) ms = Math.min(ms, 60);
      el.style.setProperty('--t', `${ms}ms`);
      el.style.setProperty('--ease', ease);
      el.getBoundingClientRect();
      set(el, to);
      await wait(ms, signal);
    },
    pop: (el) => { bump(el.querySelector('.fig') || el, 'hop'); fx('boing'); },
    shake: (el) => bump(el.querySelector('.fig') || el, 'shake'),
    // 폴짝폴짝 건너가기
    async hop(el, to, n = 3, ms = 260) {
      const from = { x: Number(el.style.getPropertyValue('--x')), y: Number(el.style.getPropertyValue('--y')) };
      for (let i = 1; i <= n; i++) {
        const t = i / n, x = from.x + ((to.x ?? from.x) - from.x) * t, y = from.y + ((to.y ?? from.y) - from.y) * t;
        fx('boing');
        await b.go(el, { x: (x + from.x + ((to.x ?? from.x) - from.x) * (i - 1) / n) / 2, y: y + 9 }, ms / 2, 'ease-out');
        await b.go(el, { x, y }, ms / 2, 'ease-in');
      }
    },
    spark(el, n = 12) { // 반짝이가 사방으로 튑니다
      if (calm()) return;
      const a = el.getBoundingClientRect(), at = scene.getBoundingClientRect();
      const dots = h('div', { class: 'spray stars', style: { left: `${a.left + a.width / 2 - at.left}px`, top: `${a.top + a.height / 2 - at.top}px` } },
        Array.from({ length: n }, (_, i) => h('i', { style: { '--a': `${(360 / n) * i + rand(20)}deg`, '--far': `${Math.max(a.width, 60) * (0.6 + Math.random() * 0.5)}px` } })));
      scene.append(dots);
      setTimeout(() => dots.remove(), 700);
    },
    party: () => confetti(scene),

    // 모모나 친구(from)가 하는 말. 아이가 따라 할 말이 아니므로 종이는 걷습니다
    async tell(ids, { act, from } = {}) {
      show(null);
      from?.classList.add('talks');
      try { await Promise.all([say(ids, signal), act && momo.act(act)]); } finally { from?.classList.remove('talks'); }
    },
    turn: (n) => crew.turn(n), // "토끼! 네 차례!"
    // 문장 하나를 말하게 합니다.
    //  by: 말할 아이 번호('both'면 함께), to: 들을 상대, first: 먼저 할 말, part(): 낱말만 말했을 때, as: 되돌려줄 목소리(me|mouse|giant|cave|robot), said: 방금 한 말
    //  → { full: 문장으로 말했는지, voice: 아이 목소리(없으면 null) }
    async speak(id, { by = 0, to, first = [], part, as, said, chances = 2, hint, replay } = {}) {
      const s = sentence(id), both = by === 'both', kid = both ? undefined : crew.kid(by);
      preload([id, ...first]);
      crew.pass(both ? null : by);
      show(id, hint);
      to?.classList.add('hears');
      ui.voice = null;
      let full;
      try {
        full = await lead(ui, s, { prompt: [...first, id], kid, chances, said, as, replay, choices: to ? [{ id: 'go', el: to }] : [], part: () => { if (to) b.shake(to); fx('boing'); part?.(); } });
      } finally { to?.classList.remove('hears'); }
      keepLine(s);
      crew.cheer();
      fx('star');
      show(null);
      return { full, voice: ui.voice };
    },
    // 둘 가운데 고르기. list: [{ id: 문장, el: 그 그림 }]. 하나씩 들려주고 물어봅니다 → 고른 것 (고른 문장을 끝까지 말해 본 뒤)
    async pick(list, { by = 0, first = [], as } = {}) {
      const kid = crew.kid(by), all = list.map((x) => ({ ...x, s: sentence(x.id) }));
      preload(all.map((x) => x.id));
      crew.pass(by);
      const rows = all.map((x) => h('span', { class: 'pick-row' }, picture(x.s), h('span', { lang: 'en' }, x.s.en)));
      const two = h('div', { class: 'picks' }, rows);
      show(all[0].id);
      order.classList.add('two');
      line.el.before(two);
      const light = (i) => { all.forEach((x, k) => x.el.classList.toggle('lit', k === i)); rows.forEach((r, k) => r.classList.toggle('lit', k === i)); if (i >= 0) bump(all[i].el.querySelector('.fig') || all[i].el, 'hop'); };
      let x = null, r, tries = 0, pulse = 0, prompt = [...first, all[0].id, all[1].id, 'your-turn'];
      const beat = setInterval(() => { if (document.body.classList.contains('hearing')) light(++pulse % all.length); }, 1100);
      try {
        while (!x) {
          r = await takeTurn({ kind: 'ask', mic, momo, answers: all.map((y) => ({ ...y.s.key, id: y.id, say: y.s.en })), choices: all.map((y) => ({ id: y.id, el: y.el })), prompt, signal, as, onPlay: (id) => { const i = all.findIndex((y) => y.id === id); if (i >= 0) light(i); }, question: 'Which one do you want?' });
          if (r.changed) { prompt = ['your-turn']; continue; }
          x = all.find((y) => y.id === (r.by === 'tap' ? r.id : r.match?.id));
          if (!x && (r.by !== 'voice' || r.blob || ++tries >= Math.min(2, patience()))) x = all[r.heard ? pulse % all.length : 0]; // 못 알아들었으면 말할 때 반짝이던 그림으로
          prompt = [all[0].id, all[1].id, 'your-turn'];
        }
      } finally { clearInterval(beat); light(-1); two.remove(); order.classList.remove('two'); }
      show(null);
      for (const y of all) if (y !== x) y.el.classList.add('left-out');
      b.pop(x.el);
      ui.voice = r.voice || null;
      const spoken = await b.speak(x.id, { by, to: x.el, said: r.guesses || [], chances: 1, as });
      return { ...x, voice: spoken.voice || r.voice || null };
    },
    // 잠깐 이야기 나누기: 그것(낱말)에 대해, 없으면 아이 자신에 대해. 놀이마다 한 번쯤
    async chat(by = 0, about = '') {
      const keys = about ? on(about) : [], q = keys.length ? question(keys[rand(keys.length)]) : personal();
      const spot = h('div', { class: 'b-chat' });
      box.append(spot);
      crew.pass(by);
      try { await converse(ui, q, { turns: 1, kid: crew.kid(by), show: (x) => { show(x.ask, x.ko); const el = h('div', { class: 'talk-pic' }, picture(x)); spot.replaceChildren(el); return [{ id: 'next', el }]; } }); } finally { spot.remove(); show(null); }
    },
    // 모아 둔 아이 목소리를 등장인물 입으로 (없으면 모모의 말을 그 목소리로)
    async voice(voice, as, face, id) {
      face?.classList.add('talks');
      try { if (voice) await playVoice(voice, signal, as); else if (id) await say(id, signal, null, as === 'me' ? 'mouse' : as); } finally { face?.classList.remove('talks'); }
    },
    async star() { fx('star'); bar.add(); await wait(300, signal); },
    // 카메라: 쓰는 장면에서만 켜고 돌려받은 eyes.close()로 끕니다. 못 켜면 null. 영상은 비추지 않고 손 자리에 반짝이만 띄웁니다
    async eyes() {
      const eyes = await openEyes(signal, 6000).catch(() => null);
      if (!eyes) return null;
      eyes.over?.(box);
      let open = true;
      const paws = [], close = eyes.close.bind(eyes);
      const stop = () => { open = false; paws.forEach((p) => p.remove()); close(); };
      signal.addEventListener('abort', stop, { once: true });
      (function follow() {
        if (!open) return;
        const at = scene.getBoundingClientRect(), hands = eyes.hands();
        while (paws.length < hands.length) { const p = h('i', { class: 'paw' }); paws.push(p); glow.append(p); }
        paws.forEach((p, i) => { p.hidden = !hands[i]; if (hands[i]) p.style.translate = `${hands[i].x - at.left}px ${hands[i].y - at.top}px`; });
        requestAnimationFrame(follow);
      })();
      return { moving: () => eyes.moving(), hands: () => eyes.hands(), watch: (...a) => eyes.watch(...a), close: stop };
    },
    clear: (...keep) => { for (const el of [...box.children]) if (!keep.includes(el)) el.remove(); },
    async end() { show(null); await recall(root, { signal, crew }); finish(); },
    auto: auto(),
  };
  return b;
}
