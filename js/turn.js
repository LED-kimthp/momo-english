// "이제 네 차례!" — 마이크로 말하기, 그림 누르기, 리모컨·키보드를 한꺼번에 기다립니다.
// 큰 화면 놀이(auto)에서는 모모의 말이 끝나면 마이크가 저절로 켜집니다.
import { h, aborted, wait } from './ui.js';
import { fx, hush, say } from './audio.js';
import { listen, mode } from './speech.js';
import { state } from './store.js';
import { tuneMusic } from './music.js';
import { helping, understand } from './helper.js';
import { normalize } from './match.js';
import { overhear, remember } from './today.js';

const MIC = '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="16" y="4" width="16" height="25" rx="8" fill="currentColor"/><path d="M9 22v2a15 15 0 0 0 30 0v-2M24 39v6M16 45h16" stroke="currentColor" stroke-width="4.500" stroke-linecap="round" fill="none"/></svg>';
const TALK = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 6c11.600 0 20 7 20 16s-8.400 16-20 16c-2 0-4-.2-5.800-.6L8 43l2.400-9C6.500 31 4 27 4 22 4 13 12.400 6 24 6z" fill="currentColor"/><path d="M15 22.500l6 6L33.500 17" stroke="var(--mic)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';

export const auto = () => !!state.set.auto;
export const isGo = (e) => !e.repeat && [' ', 'Enter', 'ArrowRight', 'PageDown'].includes(e.key) && !document.querySelector('dialog[open]');
const TALK_TIME = 4200; // 마이크가 없을 때 아이가 말할 시간
const NAP_AFTER = 8;    // 이만큼 잇따라 조용하면 마이크를 끄고 쉽니다
const HUSH = 450;       // 스피커에 남은 모모 목소리를 아이 말로 착각하지 않게 기다리는 시간
const NAP_TIME = [25000, 25000, 25000, 120000]; // 쉬었다가 저절로 다시 불러 보는 시간. 처음에는 금방, 그다음에는 2분에 한 번
const NAPS = 13;        // 저절로 깨어 보는 횟수(20분쯤). 그래도 조용하면 누를 때까지 쉽니다
let silent = 0, naps = 0;

export function micButton() {
  const label = h('span', { class: 'mic-label' });
  const icon = h('span', { class: 'mic-icon' });
  const btn = h('button', { class: 'mic' }, h('i', { class: 'ring' }), h('i', { class: 'ring two' }), icon);
  const el = h('div', { class: 'mic-box' }, btn, label);
  const m = {
    el, btn,
    set(s) { // rest(쉬는 중) | think(생각하는 중) | ready(눌러 주세요) | listen(듣는 중)
      const none = mode() === 'none';
      el.dataset.s = s;
      icon.innerHTML = none ? TALK : MIC;
      label.textContent = s === 'listen' ? (none ? '크게 말해 봐요' : '듣고 있어요')
        : s === 'think' ? '생각하고 있어요'
        : s === 'ready' ? (none ? '말하고 눌러요' : '누르고 말해요') : ' ';
      btn.setAttribute('aria-label', none ? '말했어요' : '마이크');
    },
    level(v) { el.style.setProperty('--v', v.toFixed(2)); },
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

// question: 모모가 한 말, chat: 딴 이야기를 하면 모모가 받아 줄지 (Claude 도움이 켜졌을 때 r.reply = { id, act })
// → { by: 'voice', heard, match, text, blob, voice, changed, reply } | { by: 'tap', id } | { by: 'button' } | { by: 'auto' } | { by: 'skip' }
//   auto: 마이크 없이 말할 시간만 준 경우, more: 대답에 덧붙인 말을 뒤에서 알아보는 중이면 그 결과(Promise)
export async function takeTurn(options) {
  const r = await once(options);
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

function once({ mic, momo, answers = [], choices = [], prompt = [], again = null, skip = null, signal, needMic = true, onText, enough, onPlay, question = '', chat = false, lang, keep = false }) {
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
      if (mode() === 'none') {
        if (!auto()) { fx('star'); done({ by: 'button' }); return; }
        mic?.set('listen');
        ear(true);
        try { await wait(TALK_TIME, ac.signal); done({ by: 'auto' }); } catch { /* 먼저 눌렀음 */ }
        return;
      }
      mic?.set('listen');
      ear(true);
      const r = await listen({ answers, signal: ac.signal, onLevel: mic?.level, onText, enough, lang, keep });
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
    (async () => {
      const talk = new AbortController();
      ac.signal.addEventListener('abort', () => talk.abort(), { once: true });
      quiet = () => talk.abort();
      try {
        await say(prompt, talk.signal, onPlay);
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
