// "이제 네 차례!" — 마이크로 말하기, 그림 누르기, 리모컨·키보드를 한꺼번에 기다립니다.
// 큰 화면 놀이(auto)에서는 모모의 말이 끝나면 마이크가 저절로 켜집니다.
import { h, aborted, art, bump, wait } from './ui.js';
import { fx, hush, playVoice, say } from './audio.js';
import { listen, mode } from './speech.js';
import { state } from './store.js';
import { tuneMusic } from './music.js';
import { helping, understand } from './helper.js';
import { normalize } from './match.js';
import { overhear, remember } from './today.js';

// 종이를 오려 만든 노래방 마이크. 아이들은 화면 속 마이크 기호보다 손에 쥐는 마이크를 먼저 압니다
const MIC = '<svg viewBox="0 0 64 104" aria-hidden="true"><path d="M19 46h26l-5.500 51q-.8 6-7.500 6t-7.500-6z" fill="#5B3A73"/><path d="M33 46h12l-5.500 51q-.8 6-6.500 6z" fill="#321B41" opacity=".45"/><circle cx="32" cy="27" r="25.500" fill="#FFF8EA"/><path d="M45 5.200A25.500 25.500 0 0 1 24 51.200C47 47 53 23 45 5.200z" fill="#E4D5EA"/><path d="M12 16q20 9 40 0M7 28q25 10 50 0M22 4q-7 23 0 46M42 4q7 23 0 46" stroke="#C7B2D2" stroke-width="2.600" fill="none"/><rect x="13" y="43" width="38" height="11" rx="5" fill="#FCD53F"/><path d="M36 43h10q5 0 5 5.500T46 54H36z" fill="#E0A91B" opacity=".6"/></svg>';
const TALK = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 6c11.600 0 20 7 20 16s-8.400 16-20 16c-2 0-4-.2-5.800-.6L8 43l2.400-9C6.500 31 4 27 4 22 4 13 12.400 6 24 6z" fill="#fff"/><path d="M15 22.500l6 6L33.500 17" stroke="#0A8F4B" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
// 마이크 뒤로 퍼지는 종이 햇살, "한 번 더"를 뜻하는 도는 화살표, 눌러 달라는 손
const ray = (i) => `<path d="${i % 2 ? 'M-13-54L-4-83Q0-90 4-83L13-54z' : 'M-15-54L-5-92Q0-101 5-92L15-54z'}" transform="rotate(${i * 22.5})"/>`;
const SUN = `<svg viewBox="-100 -100 200 200" aria-hidden="true"><g fill="#321B41" opacity=".13" transform="translate(1.500 4)">${Array.from({ length: 16 }, (_, i) => ray(i)).join('')}</g><g class="rays">${Array.from({ length: 16 }, (_, i) => ray(i)).join('')}</g></svg>`;
const arrow = '<path d="M-74-25A78 78 0 0 1 50-60" /><path d="M58-86L56-54L25-59"/>';
const LOOP = `<svg viewBox="-100 -100 200 200" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">${[['#fff', 23], ['#FF822D', 13]].map(([c, w]) => `<g stroke="${c}" stroke-width="${w}">${arrow}<g transform="rotate(180)">${arrow}</g></g>`).join('')}</svg>`;
const WAVE = '<svg viewBox="-100 -100 200 200" aria-hidden="true" fill="none" stroke-width="11" stroke-linecap="round"><path d="M-70-56A90 90 0 0 0-70 60M70-56A90 90 0 0 1 70 60" stroke="#321B41" opacity=".16" transform="translate(1 4)"/><path d="M-70-58A90 90 0 0 0-70 58M70-58A90 90 0 0 1 70 58" stroke="#fff"/></svg>'; // 말소리가 퍼지는 종이 소리결
const HAND = '<svg viewBox="0 0 64 72" aria-hidden="true"><path d="M24 6c5 0 8 3 8 8v18l17 4c7 2 10 6 9 13l-2 11c-1 7-6 11-13 11H31c-5 0-8-2-11-6L7 47c-3-4-2-8 1-10s7-1 9 2V14c0-5 3-8 7-8z" fill="#FFE3C4" stroke="#fff" stroke-width="6" stroke-linejoin="round" paint-order="stroke"/><path d="M32 32v10M41 35v8M49 37v7" stroke="#E0A878" stroke-width="3" stroke-linecap="round"/></svg>';
// 모모가 말할 때: 귀 기울여 듣는 시간
const EAR = '<svg viewBox="0 0 72 92" aria-hidden="true"><path d="M10 40C6 16 22 5 39 6c18 1 29 16 26 34-2 13-11 17-14 28-3 12-10 19-20 18-9-1-14-8-14-17 0-10-5-16-7-29z" fill="#321B41" opacity=".16" transform="translate(2 4)"/><path d="M10 40C6 16 22 5 39 6c18 1 29 16 26 34-2 13-11 17-14 28-3 12-10 19-20 18-9-1-14-8-14-17 0-10-5-16-7-29z" fill="#FFCFA0" stroke="#fff" stroke-width="5" paint-order="stroke"/><path d="M22 40c-3-14 6-22 17-21 11 0 17 9 14 20-2 8-10 9-12 17-1 5-4 8-8 7" fill="none" stroke="#E88A4A" stroke-width="6.500" stroke-linecap="round"/><path d="M33 43c0-6 4-9 8-7" fill="none" stroke="#E88A4A" stroke-width="6" stroke-linecap="round"/></svg>';
const AGAIN = /^(again-\d|louder|together|try-together)$/; // 다시 해 보자는 말

export const auto = () => !!state.set.auto;
export const isGo = (e) => !e.repeat && [' ', 'Enter', 'ArrowRight', 'PageDown'].includes(e.key) && !document.querySelector('dialog[open]');
const TALK_TIME = 4200; // 마이크가 없을 때 아이가 말할 시간
const NAP_AFTER = 8;    // 이만큼 잇따라 조용하면 마이크를 끄고 쉽니다
const HUSH = 450;       // 스피커에 남은 모모 목소리를 아이 말로 착각하지 않게 기다리는 시간
const NAP_TIME = [25000, 25000, 25000, 120000]; // 쉬었다가 저절로 다시 불러 보는 시간. 처음에는 금방, 그다음에는 2분에 한 번
const NAPS = 13;        // 저절로 깨어 보는 횟수(20분쯤). 그래도 조용하면 누를 때까지 쉽니다
let silent = 0, naps = 0;
// 잇따라 조용하면 같은 말을 여러 번 조르지 않고, 한 번씩만 물어보며 놀이를 이어 갑니다
export const patience = () => (silent >= 3 ? 1 : 3);

export function micButton() {
  const label = h('span', { class: 'mic-label' });
  const icon = h('span', { class: 'mic-icon' });
  const who = h('span', { class: 'mic-who' }); // 지금 말할 아이의 동물 친구 (crew.js가 넣어 줍니다)
  const btn = h('button', { class: 'mic' }, h('i', { class: 'mic-sun', html: SUN }), h('i', { class: 'ring two', html: WAVE }), h('i', { class: 'ring', html: WAVE }), h('i', { class: 'mic-disc' }),
    h('i', { class: 'mic-ear', html: EAR }), who, icon, h('i', { class: 'mic-dots' }, h('b'), h('b'), h('b')), h('i', { class: 'mic-loop', html: LOOP }), h('i', { class: 'mic-tap', html: HAND }));
  const el = h('div', { class: 'mic-box' }, btn, label);
  let t, turn = '';
  const m = {
    el, btn,
    turn(kind) { turn = kind; el.dataset.turn = kind; }, // ask(모모가 묻는 말에 대답) | echo(따라 말하기)
    set(s) { // rest(쉬는 중) | think(생각하는 중) | ready(눌러 주세요) | listen(듣는 중) | play(아이 목소리를 되돌려주는 중)
      const none = mode() === 'none';
      const caught = s === 'rest' && el.classList.contains('heard'); // 말을 잘 받았다는 표시를 잠깐 보여 주고 쉽니다
      el.classList.remove('heard', 'again', 'got');
      el.classList.toggle('press', s === 'ready' && !auto());
      clearTimeout(t);
      if (caught) { el.classList.add('got'); t = setTimeout(() => el.classList.remove('got'), 850); } // 움직임을 줄인 기기에서도 잠깐 머물게
      el.dataset.s = s;
      icon.innerHTML = none ? TALK : MIC;
      label.textContent = s === 'listen' ? (turn === 'echo' ? '따라 말해요' : turn === 'ask' ? '대답해요' : none ? '크게 말해 봐요' : '듣고 있어요')
        : s === 'play' ? '내 목소리!'
        : s === 'think' ? '생각하고 있어요'
        : s === 'ready' && !auto() ? (none ? '말하고 눌러요' : '누르고 말해요') : '';
      btn.setAttribute('aria-label', none ? '말했어요' : '마이크');
    },
    peak: 0, watch: new Set(), // 이번에 말한 목소리의 크기, 크기를 함께 볼 무대
    level(v) { el.style.setProperty('--v', v.toFixed(2)); if (v > 0.3) el.classList.add('heard'); m.peak = Math.max(m.peak, v); m.watch.forEach((f) => f(v)); },
    heard() { el.classList.add('heard'); bump(who.childElementCount ? who : icon, 'hop'); }, // 아이 목소리가 들어올 때마다 폴짝
    cue(id) { if (AGAIN.test(id)) el.classList.add('again'); },
  };
  m.set('rest');
  return m;
}

// 아무도 없을 때: 마이크를 끄고 쉽니다. 20분쯤은 저절로 다시 불러 보고, 누르면 바로 시작합니다
function nap(signal) {
  return new Promise((resolve, reject) => {
    const ac = new AbortController();
    const on = { signal: ac.signal };
    const el = h('button', { class: 'nap' }, h('b', {}, '모모가 쉬고 있어요'), h('span', {}, naps < NAPS ? '마이크는 꺼졌어요. 조금 뒤에 다시 불러 볼게요.' : '마이크는 꺼졌어요. 화면이나 스페이스 키를 누르면 다시 놀아요.'));
    const again = naps++ < NAPS ? setTimeout(() => end(() => { silent = NAP_AFTER - 2; resolve(); }), NAP_TIME[Math.min(naps, NAP_TIME.length) - 1]) : 0;
    const end = (fn) => { clearTimeout(again); ac.abort(); el.remove(); tuneMusic({ resting: false }); fn(); };
    tuneMusic({ resting: true });
    const wake = () => end(() => { silent = naps = 0; fx('star'); resolve(); });
    el.addEventListener('click', wake, on);
    addEventListener('keydown', (e) => { if (isGo(e)) { e.preventDefault(); wake(); } }, on);
    signal.addEventListener('abort', () => end(() => { silent = naps = 0; reject(aborted()); }), on);
    document.getElementById('stage').append(el);
  });
}

// 지금 모모가 묻는 건지, 따라 말해 달라는 건지. 글을 몰라도 알 수 있게 그림(물음표 | 앵무새)과 종이 색, 소리로 알려 줍니다
let kindBefore = '', taught = false;
function cue(mic, kind) {
  mic?.turn?.(kind);
  const room = mic?.el?.closest?.('.gadget, .room');
  room?.querySelectorAll('.cue').forEach((x) => x.remove());
  const paper = room && [...room.querySelectorAll('.order:not(.empty), .says .bubble, .card')][0];
  paper?.append(h('i', { class: `cue ${kind}`, 'aria-hidden': 'true' }, kind === 'echo' ? art('parrot') : h('b', {}, '?')));
}
// 방금 한 말을 아이 목소리로 바로 되돌려줍니다. 가끔은 생쥐나 거인이 되어서
const AS = ['me', 'me', 'mouse', 'me', 'giant', 'me', 'cave', 'me', 'robot'];
let plays = 0;
async function playBack(voice, { mic, momo, signal, as: want }) {
  if (!voice || voice.duration > 5) return;
  if (!plays) await say('that-is-you', signal); // 처음 한 번만 "That's you! Listen!"
  mic?.set('play');
  const as = want || AS[plays % AS.length];
  plays++;
  if (as !== 'me') momo?.act('peek').catch(() => {});
  try { await playVoice(voice, signal, as); } finally { mic?.set('rest'); }
}

// kind: ask(대답할 차례) | echo(따라 말할 차례), replay: 아이 목소리를 되돌려줄지 (무대에서는 무대가 직접), as: 되돌려줄 때의 목소리(me|mouse|giant|cave|robot)
// question: 모모가 한 말, chat: 딴 이야기를 하면 모모가 받아 줄지 (Claude 도움이 켜졌을 때 r.reply = { id, act })
// → { by: 'voice', heard, match, text, blob, voice, changed, reply } | { by: 'tap', id } | { by: 'button' } | { by: 'auto' } | { by: 'skip' }
//   auto: 마이크 없이 말할 시간만 준 경우, more: 대답에 덧붙인 말을 뒤에서 알아보는 중이면 그 결과(Promise)
export async function takeTurn(options) {
  const { kind = 'ask', answers = [], replay = true, mic, signal } = options;
  let { prompt = [] } = options;
  prompt = [prompt].flat();
  cue(mic, kind);
  const first = !AGAIN.test(prompt[0]) && prompt[0] !== 'your-turn';
  if (kind === 'echo' && first && prompt[0] === answers[0]?.id && (kindBefore !== 'echo' || prompt[0].startsWith('ask-'))) { // 묻다가 따라 말하기로 바뀔 때, 그리고 따라 할 말이 질문일 때
    prompt = [taught ? 'say-this' : 'go-say', ...prompt];
    taught = true;
  }
  kindBefore = kind;
  if (first && prompt.length && !signal.aborted) prompt = [() => { fx(kind); return wait(kind === 'ask' ? 330 : 300, signal); }, ...prompt];
  const r = await once({ ...options, prompt });
  if (replay && r.heard && !r.changed) await playBack(r.voice, options);
  if (r.by !== 'voice' || r.heard) silent = naps = 0;
  else if (!r.changed && ++silent >= NAP_AFTER && auto()) await nap(options.signal);
  return r;
}

const ANY = [{ id: 'any', en: 'any answer that fits the question' }]; // 정해진 답이 없는 질문
// 아이가 꺼낸 것을 기억해 둡니다. 답에 다른 말을 덧붙였으면("Blue! 아빠 차!") 놀이를 멈추지 않고 뒤에서 Claude에게 물어봅니다
function listenFor(r, answers, question, signal) {
  const echo = answers.map((a) => a.say || '').join(' ');
  const [other] = overhear(r.text, echo).filter((id) => id !== r.match?.id);
  if (r.about) { remember(r.about); return null; }
  if (other && r.match) return Promise.resolve({ about: other });
  const hit = r.match && answers.find((a) => a.id === r.match.id);
  if (!hit || r.match.guessed || !helping()) return null;
  const known = normalize(`${hit.say || hit.en}`).split(' ');
  if (r.text.split(/\s+/).filter((w) => !known.includes(normalize(w))).length < 2) return null;
  return understand(r.guesses, answers, { question, signal }).then((x) => { if (signal.aborted) return null; remember(x.about); return x; }).catch(() => null);
}

function once({ mic, momo, answers = [], choices = [], prompt = [], again = null, skip = null, signal, needMic = true, onText, enough, onPlay, question = '', chat = false, lang, keep = true }) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(aborted());
    const ac = new AbortController();
    const on = { signal: ac.signal };
    let busy = false, quiet = () => {};
    const ear = (v) => { document.body.classList.toggle('hearing', v); tuneMusic({ hearing: v }); momo?.listening(v); };
    const done = (v) => { ac.abort(); ear(false); mic?.set('rest'); mic?.level(0); resolve(v); };
    signal.addEventListener('abort', () => { ac.abort(); ear(false); reject(aborted()); }, on);

    const begin = async () => {
      if (busy) return;
      busy = true;
      quiet();
      hush();
      try { await hear(); } catch { if (!ac.signal.aborted) done({ by: 'voice', heard: false }); } // 뜻밖의 고장에도 놀이는 이어집니다
    };
    const hear = async () => {
      if (mode() === 'none') {
        if (!auto()) { fx('star'); done({ by: 'button' }); return; }
        mic?.set('listen');
        ear(true);
        try { await wait(TALK_TIME, ac.signal); done({ by: 'auto' }); } catch { /* 먼저 눌렀음 */ }
        return;
      }
      mic?.set('listen');
      ear(true);
      const r = await listen({ answers, signal: ac.signal, onLevel: mic?.level, onSound: () => mic?.heard(), onText: (t) => { mic?.heard(); onText?.(t); }, enough, lang, keep });
      if (ac.signal.aborted) return;
      if (r.heard && !r.match && r.guesses?.length && (answers.length || chat) && helping()) { // 못 알아들은 말은 Claude에게 한 번 더 물어봅니다 (길어야 3초)
        mic?.set('think');
        momo?.listening(false);
        momo?.thinking(true);
        try { Object.assign(r, await understand(r.guesses, answers.length ? answers : ANY, { question, chat, signal: ac.signal })); } finally { momo?.thinking(false); }
        if (ac.signal.aborted) return;
      }
      if (r.heard && r.text && !lang) r.more = listenFor(r, answers, question, signal);
      done({ by: 'voice', ...r });
    };

    // 문제를 들려주고, 한참 조용하면 다시 들려줍니다.
    const playing = (id, sec) => { mic?.cue(id); onPlay?.(id, sec); };
    (async () => {
      const talk = new AbortController();
      ac.signal.addEventListener('abort', () => talk.abort(), { once: true });
      quiet = () => talk.abort();
      try {
        for (const p of prompt) await (typeof p === 'function' ? p(talk.signal) : say(p, talk.signal, playing)); // 녹음 이름이나, 직접 소리를 내는 일
        if (needMic) mic?.set('ready');
        if (needMic && auto()) { tuneMusic({ hearing: true }); await wait(HUSH, talk.signal); begin(); return; }
        for (let i = 0; i < 3 && again; i++) { await wait(9000, talk.signal); await say(again, talk.signal, onPlay); }
      } catch { /* 아이가 먼저 시작함 */ }
    })();

    if (needMic) {
      mic?.btn.addEventListener('click', () => {
        if (busy && mode() === 'none') { fx('star'); done({ by: 'button' }); } else begin();
      }, on);
      if (auto()) addEventListener('keydown', (e) => { // 어른이 리모컨이나 키보드로 넘겨줄 때
        if (!isGo(e)) return;
        e.preventDefault();
        hush();
        fx('star');
        done({ by: 'button' });
      }, on);
    }
    for (const c of choices) c.el.addEventListener('click', () => { fx('tap'); hush(); done({ by: 'tap', id: c.id }); }, on);
    skip?.addEventListener('click', () => done({ by: 'skip' }), on);
  });
}
