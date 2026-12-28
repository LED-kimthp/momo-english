// 처음 만나 이름을 묻고 확인하기.
//  모모: "What's your name?" → 아이: "김서준이에요" → 모모: "서준이?" → 아이: "네!" → 모모: "What a nice name! Nice to meet you!"
//  한국 이름이라서 이때만 한국어로 듣습니다. 이름은 이 기기에만 저장하고 Claude에게 보내지 않습니다.
import { h, art, bump, wait } from './ui.js';
import { WORDS, YESNO, sentence } from './content.js';
import { state, save } from './store.js';
import { canCall, callName, fx, preload, say } from './audio.js';
import { distance, whole } from './match.js';
import { createLine } from './line.js';
import { takeTurn } from './turn.js';

const KO = 'ko-KR';
const FAMILY = '김이박최정강조윤장임한오서신권황안송류전홍고문양손배백허유남심노하곽성차주우구민진지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국';
const START = /^(안녕하세요|안녕|네+|예|응+|웅+|아니요?|아니야|아냐|헬로우?|하이|hello|hi|음+|어+|저는|나는|난|전|(제|내|저의|나의)?\s*이름은|마이|네임|이즈|아이|엠|아임|my|name|is|i|im|am)\s+/i;
const END = /(이라고 ?해요|라고 ?해요|이라고 ?합니다|라고 ?합니다|입니다|이에요|이예요|예요|에요|이야|이요|야|요)$/;
const NOT_NAME = /^(네+|예|응+|아니.*|몰라.*|싫.*|뭐.*|왜.*|엄마|아빠|모모|예스|노|이름|모르겠.*|맞아.*|그래.*|안녕.*|헬로우?|하이|나이스.*|yes|no|okay|ok|hello|hi|hey|bye|nice.*|good.*|what.*|how.*|the|a|an|.*아니(야|에요|예요)?)$/i;
const isWord = (t) => WORDS.some((w) => [w.en, w.many].includes(t.toLowerCase())); // "cat"은 이름이 아니라 낱말입니다
const ends = (s) => (s.charCodeAt(s.length - 1) - 0xac00) % 28 > 0; // 받침으로 끝나는지
const same = (a, b) => { // 소리 하나하나로 풀어서 비슷한지
  const x = a.normalize('NFD'), y = b.normalize('NFD');
  return 1 - distance(x, y) / Math.max(x.length, y.length) >= 0.7;
};

// 받아 적은 말들 → 불러 볼 이름들. "김서준" → ["서준이", "김서준"]
export function names(guesses = []) {
  const first = [], full = [];
  for (const g of guesses) {
    let t = String(g).replace(/[.,!?~'’]/g, '').trim();
    for (let was = ''; was !== t;) { was = t; t = t.replace(START, ''); }
    t = t.replace(/\s/g, '');
    if (NOT_NAME.test(t)) continue;
    const short = t.replace(END, '');
    if (short.length >= 2) t = short;
    if (/^[a-z]{2,12}$/i.test(t)) { if (!isWord(t) && !NOT_NAME.test(t)) first.push(t[0].toUpperCase() + t.slice(1).toLowerCase()); continue; }
    if (!/^[가-힣]{2,5}$/.test(t) || NOT_NAME.test(t)) continue;
    const base = t.length >= 3 && t.endsWith('이') && ends(t.slice(0, -1)) ? t.slice(0, -1) : t; // 서준이 → 서준
    const given = base.length === 3 && FAMILY.includes(base[0]) ? base.slice(1) : base;
    first.push(ends(given) ? `${given}이` : given);
    if (given !== base) full.push(base);
  }
  return [...new Set([...first, ...full])].slice(0, 4);
}
// 네 / 아니요 → yes | no | null
export function sure(guesses = []) {
  const list = guesses.map((g) => String(g).toLowerCase().replace(/[.,!?~]/g, ' ').trim().split(/\s+/));
  if (list.some((l) => l.some((t) => /^(아니|아냐|틀[렸려]|no$|nope$|노+$)/.test(t)))) return 'no';
  // 낱말 하나가 통째로 "네"일 때만. "예린이"나 "어진이"는 이름입니다
  return list.some((l) => l.some((t) => /^(yes|yeah|yep|예스|예쓰|넵|넹|엉|오케이|okay|ok|(네+|예|응+|웅+|어+)?(맞아요?|맞습니다|그래요?)|네+|예|응+|웅+|어+)$/.test(t))) ? 'yes' : null;
}

const put = (ui, ...kids) => { ui.bubble.classList.remove('empty', 'both'); ui.bubble.replaceChildren(...kids); bump(ui.bubble, 'arrive'); };

// "서준이?" → { ok: true | false | null(조용함), other: 새로 말한 이름 }
async function isIt(ui, name) {
  const { momo, mic, tray, ko, signal } = ui;
  put(ui, h('p', { class: 'name' }, `${name}?`));
  ko.textContent = '이름이 맞아요?';
  const open = YESNO.map((c, i) => ({ id: c.id, el: h('button', { class: 'choice', style: { '--i': i } }, art(c.art, '', c.ko)) }));
  tray.replaceChildren(...open.map((c) => c.el));
  for (let i = 0; i < 2; i++) {
    await callName(name, signal, true);
    const r = await takeTurn({ mic, momo, choices: open, lang: KO, signal, enough: (l) => sure(l) != null });
    if (r.changed) return { ok: null };
    const said = r.by === 'tap' ? r.id : sure(r.guesses);
    if (said) bump(open.find((c) => c.id === said).el, 'hop');
    const heard = names(r.guesses);
    if (said !== 'no' && heard.some((n) => n === name || same(n, name))) return { ok: true }; // 이름을 한 번 더 말한 것도 "네"
    const other = (said === 'yes' ? names(r.guesses?.slice(0, 1)) : heard)[0]; // "어, 두리예요"처럼 고쳐 말했을 때
    if (other) return { ok: false, other };
    if (said) return { ok: said === 'yes' };
    if (r.by !== 'voice') return { ok: true };
  }
  return { ok: null };
}

// 이름을 묻고, 들은 이름을 불러서 맞는지 확인합니다. 두 번 넘게 어긋나면 이름 없이 넘어갑니다.
// kid: 두 아이 가운데 하나 (혼자 놀 때는 없음), taken: 다른 아이의 이름
export async function meet(ui, kid, taken = '') {
  const { momo, mic, tray, ko, signal } = ui;
  const ask = () => { put(ui, h('p', { class: 'line', lang: 'en' }, "What's your name?")); ko.textContent = '이름이 뭐예요?'; tray.replaceChildren(); };
  const known = kid?.name || '';
  preload(['q-name', 'nice-name', 'okay-no', 'again-2']);
  let name = '', prompt = ['q-name'], misses = 0;
  while (!name && misses < 3) {
    ask();
    const r = await takeTurn({ mic, momo, prompt, again: 'q-name', lang: KO, signal });
    if (r.changed) { prompt = ['your-turn']; continue; }
    if (r.by !== 'voice' || r.blob) break; // 알아들을 수 없는 방식이면 인사만 합니다
    let list = names(r.guesses).filter((n) => n !== taken);
    if (known && list.some((n) => same(n, known))) { name = known; break; } // 아는 이름이면 다시 묻지 않습니다
    if (!list.length || !canCall()) {
      if (list.length) { name = list[0]; break; } // 한국어 목소리가 없는 기기: 화면에만 보여 줍니다
      misses++;
      prompt = [r.heard ? 'again-2' : 'louder', 'q-name'];
      continue;
    }
    for (let i = 0; i < 3 && list.length && !name; i++) {
      const n = list.shift(), { ok, other } = await isIt(ui, n);
      if (ok) name = n;
      else if (ok === null) { misses = 9; break; }
      else if (other && other !== n && other !== taken) list = [other, ...list.filter((x) => x !== other)];
      else await say('okay-no', signal);
    }
    misses++;
    prompt = ['again-2', 'q-name'];
  }
  tray.replaceChildren();
  ko.textContent = '만나서 반가워요!';
  if (name) {
    put(ui, h('p', { class: 'name' }, `${name}!`));
    fx('star');
    if (canCall()) await callName(name, signal);
    if (kid) kid.name = name.slice(0, 8);
  } else put(ui, art('waving-hand'));
  if (kid) kid.met = true;
  state.metName = true;
  save();
  await Promise.all([say('nice-name', signal), momo.act('wave')]);
}

// "Now you ask me!" 이번에는 아이가 모모의 이름을 물어봅니다
export async function askMomoName(ui) {
  const { momo, mic, tray, ko, signal } = ui;
  const s = sentence('ask-name'), line = createLine('line');
  line.set(s);
  tray.replaceChildren();
  put(ui, line.el);
  ko.textContent = '이번에는 모모 이름을 물어봐요!';
  preload(['ask-me', s.id, 'ans-name']);
  let prompt = ['ask-me', s.id];
  for (let i = 0; i < 2; i++) {
    const r = await takeTurn({ mic, momo, answers: [{ ...s.key, id: s.id, say: s.en }], prompt, again: s.id, signal, onText: line.light, onPlay: line.sing, enough: (l) => whole(l, s, 0.99), question: 'Now you ask me!' });
    if (r.changed) { prompt = ['your-turn']; i--; continue; }
    if (r.by !== 'voice' || r.heard) break;
    prompt = ['louder', s.id];
  }
  line.set({ en: 'My name is Momo!' });
  fx('star');
  await Promise.all([say('ans-name', signal), momo.act('jump')]);
  await wait(300, signal);
}
