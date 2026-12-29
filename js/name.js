// 처음 만나 이름을 묻고 확인하기.
//  모모: "What's your name?" → 아이: "김서준이에요" → 모모: "Are you 서준이?" → 아이: "네!" → 모모: "What a nice name!" → "I'm 서준이!"
//  아니라고 하면 넘어가지 않고, 고쳐 말한 이름과 비슷한 소리의 이름으로 맞을 때까지 다시 묻습니다.
//  한국 이름이라서 이때만 한국어로 듣습니다. 이름은 이 기기에만 저장하고 Claude에게 보내지 않습니다.
import { h, aborted, art, bump, wait } from './ui.js';
import { WORDS, YESNO, sentence } from './content.js';
import { state, save } from './store.js';
import { canCall, callName, fx, keepVoice, playVoice, preload, say } from './audio.js';
import { whole } from './match.js';
import { createLine } from './line.js';
import { patience, takeTurn } from './turn.js';

const KO = 'ko-KR';
const FAMILY = '김이박최정강조윤장임한오서신권황안송류전홍고문양손배백허유남심노하곽성차주우구민진지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국';
const START = /^(안녕하세요|안녕|네+|예|응+|웅+|아니요?|아니야|아냐|헬로우?|하이|hello|hi|음+|어+|저는|나는|난|전|(제|내|저의|나의)?\s*이름은|마이|네임|이즈|아이|엠|아임|my|name|is|i|im|am)\s+/i;
const END = /(이라고 ?해요|라고 ?해요|이라고 ?합니다|라고 ?합니다|입니다|이에요|이예요|예요|에요|이야|이요|야|요)$/;
const NOT_NAME = /^(네+|예|응+|아니.*|몰라.*|싫.*|뭐.*|왜.*|엄마|아빠|모모|예스|노|이름|모르겠.*|맞아.*|그래.*|안녕.*|헬로우?|하이|나이스.*|yes|no|okay|ok|hello|hi|hey|bye|nice.*|good.*|what.*|how.*|the|a|an|.*아니(야|에요|예요)?)$/i;
const isWord = (t) => WORDS.some((w) => [w.en, w.many].includes(t.toLowerCase())); // "cat"은 이름이 아니라 낱말입니다
const ends = (s) => (s.charCodeAt(s.length - 1) - 0xac00) % 28 > 0; // 받침으로 끝나는지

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

// 이어서 읽으면 소리가 같은 이름은 같은 이름입니다: 구르미 = 구름이
const NEXT = { 'ᆨ': 'ᄀ', 'ᆫ': 'ᄂ', 'ᆮ': 'ᄃ', 'ᆯ': 'ᄅ', 'ᆷ': 'ᄆ', 'ᆸ': 'ᄇ', 'ᆺ': 'ᄉ', 'ᆽ': 'ᄌ', 'ᆾ': 'ᄎ' };
const sound = (n) => n.toLowerCase().normalize('NFD').replace(/([ᆨᆫᆮᆯᆷᆸᆺᆽᆾ])ᄋ/g, (_, c) => NEXT[c]);
// 아이 말은 비슷한 소리로 잘못 받아 적히기 쉽습니다(ㅡ와 ㅜ, ㅓ와 ㅗ, ㅐ와 ㅔ). "아니"라고 하면 이 가운데서도 물어봅니다
const TWIN = { 'ᅳ': 'ᅮ', 'ᅮ': 'ᅳ', 'ᅥ': 'ᅩ', 'ᅩ': 'ᅥ', 'ᅢ': 'ᅦ', 'ᅦ': 'ᅢ' };
export function near(name) {
  const x = [...name.normalize('NFD')];
  return x.flatMap((c, i) => (TWIN[c] ? [[...x.slice(0, i), TWIN[c], ...x.slice(i + 1)].join('').normalize('NFC')] : []));
}

const put = (ui, ...kids) => { ui.bubble.classList.remove('empty', 'both'); ui.bubble.replaceChildren(...kids); bump(ui.bubble, 'arrive'); };
const met = new WeakSet(); // 오늘 이름을 물어본 아이
// 이름을 아직 확실히 모르는 아이들. 놀이를 시작할 때 한 번 물어봅니다
export const strangers = () => (state.duo ? state.kids.filter((k) => !k.sure && !met.has(k)) : []);

// "Are you 서준이?" → { ok: true | false | null(대답이 없음), other: 고쳐 말한 이름, voice: 이름만 되풀이했을 때 그 목소리 }
// name 대신 voice가 있으면 아이가 말한 목소리를 그대로 들려주며 묻습니다. no: 벌써 아니라고 한 이름들
async function isIt(ui, name, voice, no) {
  const { momo, mic, tray, ko, signal } = ui;
  put(ui, name ? h('p', { class: 'name' }, `${name}?`) : art('musical-notes'));
  ko.textContent = '이름이 맞아요?';
  const open = YESNO.map((c, i) => ({ id: c.id, el: h('button', { class: 'choice', style: { '--i': i } }, art(c.art, '', c.ko)) }));
  tray.replaceChildren(...open.map((c) => c.el));
  const call = (sig) => (voice ? playVoice(voice, sig) : callName(name, sig, true));
  for (let i = 0; i < 2; i++) {
    const r = await takeTurn({ mic, momo, prompt: ['are-you', call], choices: open, lang: KO, signal, replay: false, enough: (l) => sure(l) != null });
    if (r.changed) return { ok: null };
    const said = r.by === 'tap' ? r.id : sure(r.guesses);
    if (said) bump(open.find((c) => c.id === said).el, 'hop');
    const heard = names(said === 'yes' ? r.guesses?.slice(0, 1) : r.guesses);
    const other = heard.find((n) => !(name && sound(n) === sound(name)) && !no.has(sound(n))); // "아니, 두리야"나 "두리!"처럼 고쳐 말했을 때
    if (other) return { ok: false, other };
    if (said) return { ok: said === 'yes' };
    if (r.by !== 'voice') return { ok: true };
    if (i && heard.length) return { ok: true, unsure: true, voice: r.voice }; // 두 번 다 이름만 말했으면 "네"인지 알 수 없어서, 아이 목소리로 부르고 다음에 또 묻습니다
  }
  return { ok: null };
}
// 어른이 직접 적기
function write(ui) {
  const box = h('input', { class: 'name', type: 'text', maxlength: '8', autocomplete: 'off', 'aria-label': '이름' });
  const form = h('form', { class: 'write' }, box, h('button', { class: 'big solid' }, '좋아요'));
  put(ui, form);
  ui.tray.replaceChildren();
  box.focus();
  return new Promise((ok, no) => {
    const end = () => ok(box.value.trim());
    const t = setTimeout(end, 60000); // 적다가 자리를 떠도 놀이가 멈추지 않게
    form.addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(t); end(); });
    ui.signal.addEventListener('abort', () => { clearTimeout(t); no(aborted()); }, { once: true });
  });
}

// 이름을 묻고, 들은 이름을 불러서 맞는지 확인합니다. 아니라고 하면 맞을 때까지 다시 묻습니다.
// 글로는 끝내 못 알아듣는 이름은 아이가 말한 목소리 그대로 불러 줍니다.
// kid: 두 아이 가운데 하나 (혼자 놀 때는 없음), taken: 다른 아이의 이름
export async function meet(ui, kid, taken = '') {
  const { momo, mic, tray, ko, signal } = ui;
  const pen = h('button', { class: 'pen' }, '이름 직접 쓰기');
  const ask = () => { put(ui, h('p', { class: 'line', lang: 'en' }, "What's your name?")); ko.textContent = '이름이 뭐예요?'; tray.replaceChildren(pen); };
  preload(['q-name', 'are-you', 'oops-name', 'nice-name', 'nice-meet', 'i-am', 'say-this']);
  const no = new Set(taken ? [sound(taken)] : []);
  let name = '', own = null, certain = false, prompt = ['q-name'], quiet = 0, rounds = 0;
  while (!name && !own && rounds < 7) {
    ask();
    const r = await takeTurn({ mic, momo, choices: [{ id: 'pen', el: pen }], prompt, again: 'q-name', lang: KO, signal });
    if (r.changed) { prompt = ['your-turn']; continue; }
    if (r.by === 'tap') { name = await write(ui); if (name) { finish(name); break; } prompt = ['q-name']; continue; }
    if (r.by !== 'voice') break; // 들을 수 없는 방식이면 인사만 합니다
    if (!r.heard) { if (++quiet >= patience()) break; prompt = ['louder', 'q-name']; continue; }
    quiet = 0;
    rounds++;
    let list = names(r.guesses);
    const open = () => { list = list.filter((n, i) => !no.has(sound(n)) && list.findIndex((x) => sound(x) === sound(n)) === i); return list.length; };
    for (let i = 0; canCall() && i < 4 && open(); i++) {
      const n = list.shift(), a = await isIt(ui, n, null, no);
      if (a.ok) { finish(n, a.voice, a.unsure); break; }
      if (a.ok === null) break; // 대답이 없으면 이름부터 다시 묻습니다
      no.add(sound(n));
      list = [...(a.other ? [a.other] : []), ...near(n), ...list];
    }
    if (!name && !own && r.voice && (!canCall() || rounds > 1 || !names(r.guesses).length)) { // "Are you (아이 목소리)?"
      const a = await isIt(ui, '', r.voice, no);
      if (a.ok) finish(canCall() ? '' : names(r.guesses)[0] || '', r.voice);
    }
    prompt = ['oops-name', 'q-name'];
  }
  function finish(n, voice = null, unsure = !!voice) { name = n; own = voice; certain = !unsure; }

  tray.replaceChildren();
  ko.textContent = '만나서 반가워요!';
  if (kid) {
    met.add(kid);
    kid.met = true;
    if (name) kid.name = name.slice(0, 8); else if (own) kid.name = '';
    kid.sure = !!name && certain;
    keepVoice(kid, own);
  }
  state.metName = true;
  save();
  if (!name && !own) { put(ui, art('waving-hand')); await Promise.all([say('nice-meet', signal), momo.act('wave')]); return; }
  put(ui, name ? h('p', { class: 'name' }, `${name}!`) : art('musical-notes'));
  fx('star');
  const call = (sig) => (own ? playVoice(own, sig) : callName(name, sig));
  await Promise.all([say('nice-name', signal), momo.act('wave')]);
  // "I'm 서준이!" 제 이름을 문장으로 말해 봅니다
  put(ui, h('p', { class: 'line', lang: 'en' }, name ? `I'm ${name}!` : "I'm …!"));
  ko.textContent = '따라 말해요!';
  await takeTurn({ kind: 'echo', mic, momo, prompt: ['say-this', 'i-am', call], lang: KO, signal });
  fx('star');
  await momo.act('jump');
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
    const r = await takeTurn({ kind: 'echo', mic, momo, answers: [{ ...s.key, id: s.id, say: s.en }], prompt, again: s.id, signal, onText: line.light, onPlay: line.sing, enough: (l) => whole(l, s, 0.99), question: 'Now you ask me!' });
    if (r.changed) { prompt = ['your-turn']; i--; continue; }
    if (r.by !== 'voice' || r.heard) break;
    prompt = ['louder', s.id];
  }
  line.set({ en: 'My name is Momo!' });
  fx('star');
  await Promise.all([say('ans-name', signal), momo.act('jump')]);
  await wait(300, signal);
}
