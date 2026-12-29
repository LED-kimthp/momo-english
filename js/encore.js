// 한 번 더 말하고 싶어지는 무대. 같은 문장을 두세 번 더 말하는데, 말할 때마다 들을 상대와 일어나는 일이 달라집니다.
//  모모가 들려줌 → 아이가 말함 → 무대가 움직임 → 다음 상대가 기다림 → … → 뜻밖의 끝
// 장치(gadget): { id, fits(문장, 형편), times, set(무대) → 장면, 장면.wait(몇 번째), 장면.step(몇 번째, 결과), 장면.close() }
// 마이크나 카메라가 없어도, 조용해도 끝까지 갑니다.
import { h, art, bump, confetti, one, shuffle, wait } from './ui.js';
import { fx, playVoice, preload, say } from './audio.js';
import { SENTENCES, sentence } from './content.js';
import { state } from './store.js';
import { whole } from './match.js';
import { full, target } from './frame.js';
import { createLine } from './line.js';
import { createMomo } from './momo.js';
import { auto, micButton, takeTurn } from './turn.js';
import { STAGES } from './gadgets/stages.js';
import { TRIPS } from './gadgets/trips.js';
import { mayOpen, openEyes } from './eyes.js';

const GADGETS = [...STAGES, ...TRIPS];
let bag = [], last = ''; // 모든 장치가 한 번씩 나온 뒤에야 되풀이합니다
export function choose(s, now) {
  const fit = GADGETS.filter((g) => g.fits(s, now));
  if (!fit.some((g) => bag.includes(g.id))) bag = [...bag, ...shuffle(fit.map((g) => g.id))];
  const g = fit.find((x) => x.id === bag.find((id) => id !== last && fit.some((f) => f.id === id))) || one(fit);
  bag = bag.filter((id) => id !== g.id);
  last = g.id;
  return g;
}

// 오늘 말해 본 문장. 몇 분 뒤 다른 무대에서 다시 만납니다
const said = [];
export const keepLine = (s) => { if (s?.art && !said.some((x) => x.id === s.id)) said.push({ id: s.id, at: performance.now() }); };
export function oldLine(minutes = 2.5) {
  const i = said.findIndex((x) => performance.now() - x.at > minutes * 60000);
  return i < 0 ? null : sentence(said.splice(i, 1)[0].id);
}
export const plain = (s) => !!s && SENTENCES.includes(s) && s.en.split(' ').length <= 5; // 짧은 문장만 무대에 올립니다

// 놀이 끝에, 몇 분 전에 말해 본 문장을 다른 무대에서 한 번 더 만납니다
export async function recall(root, options) {
  const s = oldLine();
  if (s) await encore(root, s, { ...options, times: 2, old: true });
}

// at: 먼저 말할 아이 번호, times: 몇 번 더 말할지, only: 정해진 무대
export async function encore(root, s, { signal, crew, at = 0, times, only = '', old = false }) {
  if (!plain(s)) return;
  if (!old) keepLine(s);
  let g = GADGETS.find((x) => x.id === only) || choose(s, { duo: crew.duo, camera: mayOpen() });
  const eyes = g.sees && mayOpen() ? await openEyes(signal) : null; // 카메라는 쓰는 무대에서만 켜고, 끝나면 끕니다
  if (g.id === 'mirror' && !eyes) g = choose(s, { duo: crew.duo, camera: false });
  const mic = micButton(), momo = createMomo(signal), line = createLine('line');
  const ko = h('p', { class: 'ko' }, s.ko), box = h('div', { class: 'g-box' }), who = h('div', { class: 'g-who' });
  const words = h('div', { class: 'bubble order' }, line.el, state.set.korean && ko);
  const el = h('div', { class: `gadget g-${g.id}`, 'data-gadget': g.id }, h('div', { class: 'g-back', 'aria-hidden': 'true' }), box, words, momo.el, who, mic.el);
  const under = [...root.children].filter((x) => x.classList.contains('scene'));
  root.append(el);
  under.forEach((x) => x.classList.add('behind'));
  line.set(s);
  preload([s.id]);
  const talk = async (voice, as, face) => { // 아이 목소리가 있으면 그 목소리로, 없으면 모모의 말을 재미있게 바꿔서
    face?.classList.add('talks');
    try { await (voice ? playVoice(voice, signal, as) : say(s.id, signal, null, as === 'me' ? 'mouse' : as)); } finally { face?.classList.remove('talks'); }
  };
  const stage = { box, momo, line, signal, s, eyes, duo: crew.duo, talk, wait: (ms) => wait(ms, signal), fx, bump, party: () => confetti(el), picture: (cls = '') => art(s.art, cls, s.ko) };
  const n = times || g.times || 2;
  let scene = null;
  try {
    fx('whoosh');
    scene = await g.set(stage, n);
    await wait(500, signal);
    let quiet = 0;
    for (let i = 0; i < n; i++) {
      const lastOne = i === n - 1, both = crew.duo && lastOne;
      who.replaceChildren(...crew.faces(both ? null : at + i));
      bump(who, 'hop');
      await scene.wait?.(i); // 이번 말을 기다리는 상대가 보입니다
      const r = await hear(i, both ? undefined : crew.kid(at + i));
      quiet = r.heard || r.by !== 'voice' ? 0 : quiet + 1;
      crew.cheer();
      fx('star');
      await scene.step(i, { voice: r.voice || null, heard: !!r.heard, last: lastOne || quiet > 1 });
      if (quiet > 1) break; // 두 번 잇따라 조용하면 무대를 마무리합니다
      await wait(200, signal);
    }
    await wait(500, signal);
    el.classList.add('gone');
    await wait(320, signal);
  } finally {
    scene?.close?.();
    eyes?.close();
    under.forEach((x) => x.classList.remove('behind'));
    el.remove();
  }

  async function hear(i, kid) {
    let prompt = [s.id];
    for (let k = 0; ; k++) {
      line.clear();
      const r = await takeTurn({ mic, momo, answers: target(s), choices: [{ id: 'go', el: box }], prompt, again: s.id, signal, keep: true, onText: line.light, onPlay: line.sing, enough: (l) => whole(l, s, 0.99), question: s.en });
      if (r.changed) { prompt = ['your-turn']; continue; }
      line.full();
      if (k || i || r.heard || r.by !== 'voice' || !auto() || full(kid) < 0) return r; // 첫 번째만 한 번 더 기다려 줍니다
      prompt = ['louder', s.id];
    }
  }
}
