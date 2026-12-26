// "이제 네 차례!" — 마이크로 말하기, 그림 누르기를 한꺼번에 기다립니다.
import { h, aborted, wait } from './ui.js';
import { fx, hush, say } from './audio.js';
import { listen, mode } from './speech.js';

const MIC = '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="16" y="4" width="16" height="25" rx="8" fill="currentColor"/><path d="M9 22v2a15 15 0 0 0 30 0v-2M24 39v6M16 45h16" stroke="currentColor" stroke-width="4.500" stroke-linecap="round" fill="none"/></svg>';
const TALK = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 6c11.600 0 20 7 20 16s-8.400 16-20 16c-2 0-4-.2-5.800-.6L8 43l2.400-9C6.500 31 4 27 4 22 4 13 12.400 6 24 6z" fill="currentColor"/><path d="M15 22.500l6 6L33.500 17" stroke="var(--mic)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';

export function micButton() {
  const label = h('span', { class: 'mic-label' });
  const icon = h('span', { class: 'mic-icon' });
  const btn = h('button', { class: 'mic' }, h('i', { class: 'ring' }), h('i', { class: 'ring two' }), icon);
  const el = h('div', { class: 'mic-box' }, btn, label);
  const m = {
    el, btn,
    set(s) { // rest(쉬는 중) | ready(눌러 주세요) | listen(듣는 중)
      const none = mode() === 'none';
      el.dataset.s = s;
      icon.innerHTML = none ? TALK : MIC;
      label.textContent = s === 'listen' ? '듣고 있어요' : s === 'ready' ? (none ? '말하고 눌러요' : '누르고 말해요') : ' ';
      btn.setAttribute('aria-label', none ? '말했어요' : '마이크');
    },
    level(v) { el.style.setProperty('--v', v.toFixed(2)); },
  };
  m.set('rest');
  return m;
}

// → { by: 'voice', heard, match, blob, changed } | { by: 'tap', id } | { by: 'button' } | { by: 'skip' }
export function takeTurn({ mic, momo, answers = [], choices = [], prompt = [], again = null, skip = null, signal, needMic = true }) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(aborted());
    const ac = new AbortController();
    const on = { signal: ac.signal };
    let busy = false, quiet = () => {};
    const done = (v) => { ac.abort(); momo?.listening(false); mic?.set('rest'); mic?.level(0); resolve(v); };
    signal.addEventListener('abort', () => { ac.abort(); reject(aborted()); }, on);

    // 문제를 들려주고, 한참 조용하면 다시 들려줍니다.
    (async () => {
      const talk = new AbortController();
      ac.signal.addEventListener('abort', () => talk.abort(), { once: true });
      quiet = () => talk.abort();
      try {
        await say(prompt, talk.signal);

        if (needMic) mic?.set('ready');
        for (let i = 0; i < 3 && again; i++) { await wait(9000, talk.signal); await say(again, talk.signal); }
      } catch { /* 아이가 먼저 시작함 */ }
    })();

    if (needMic) mic?.btn.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      quiet();
      hush();
      if (mode() === 'none') { fx('star'); done({ by: 'button' }); return; }
      mic.set('listen');
      momo?.listening(true);
      const r = await listen({ answers, signal: ac.signal, onLevel: mic.level });
      if (!ac.signal.aborted) done({ by: 'voice', ...r });
    }, on);
    for (const c of choices) c.el.addEventListener('click', () => { fx('tap'); done({ by: 'tap', id: c.id }); }, on);
    skip?.addEventListener('click', () => done({ by: 'skip' }), on);
  });
}

