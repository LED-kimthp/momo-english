import { h, art, bump, confetti, wait, tapped, calm } from './ui.js';
import { state, save } from './store.js';
import { unlock, say, preload, hush, fx } from './audio.js';
import { createMomo } from './momo.js';
import { openParent } from './parent.js';
import * as stickers from './stickers.js';
import * as sayGame from './games/say.js';
import * as talk from './games/talk.js';
import * as feed from './games/feed.js';
import * as pop from './games/pop.js';

const stage = document.getElementById('stage');
const wipe = document.getElementById('wipe');
const ROOMS = {
  say: { play: sayGame.play, color: '#58B4F5' },
  talk: { play: talk.play, color: '#3CC9A7' },
  feed: { play: feed.play, color: '#FFB3CF' },
  pop: { play: pop.play, color: '#BFE9FF' },
  stickers: { play: stickers.play, color: '#A5E3F7' },
  home: { play: home, color: '#7FD4F2' },
};

let running = null;
let lock = null;
async function go(name, from) {
  running?.abort();
  hush();
  const ac = new AbortController();
  running = ac;
  const { signal } = ac;
  const room = ROOMS[name];
  if (from && !calm()) { // 문이 커지면서 방으로 들어갑니다
    const r = from.getBoundingClientRect();
    wipe.style.background = room.color;
    const at = `${r.left + r.width / 2}px ${r.top + r.height / 2}px`;
    await wipe.animate([{ clipPath: `circle(0 at ${at})`, opacity: 1 }, { clipPath: `circle(150vmax at ${at})`, opacity: 1 }], { duration: 480, easing: 'ease-in', fill: 'forwards' }).finished;
    if (signal.aborted) return;
  }
  const root = h('section', { class: `room ${name}`, 'data-room': name });
  stage.replaceChildren(root);
  document.querySelector('meta[name=theme-color]').content = room.color;
  if (from && !calm()) wipe.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' });
  const goHome = (e) => { fx('tap'); go('home', e?.currentTarget); };
  try {
    await room.play(root, { signal, home: goHome, finish: () => reward(name, root, signal) });
  } catch (e) {
    if (e?.name !== 'AbortError') { console.error(e); if (name !== 'home') go('home'); }
  }
}

async function reward(name, room, signal) {
  state.plays[name]++;
  save();
  const w = stickers.newSticker();
  const momo = createMomo(signal);
  const gift = h('button', { class: 'gift', 'aria-label': '선물 열기' }, art('wrapped-gift'));
  const word = h('p', { class: 'en', lang: 'en' });
  const ko = h('p', { class: 'ko' });
  const next = h('div', { class: 'row', hidden: true });
  const el = h('div', { class: 'reward' }, h('div', { class: 'burst-bg' }), h('div', { class: 'prize' }, gift, word, state.set.korean && ko), next, momo.el);
  room.replaceChildren(el);
  confetti(el);
  fx('tada');
  if (w) {
    preload([`its-${w.id}`]);
    momo.act('dance').catch(() => {});
    const open = tapped(gift, signal);
    say('present', signal).catch(() => {});
    await open;
    hush();
    fx('pop');
    confetti(el, 24);
    gift.classList.add('open');
    gift.replaceChildren(art(w.art, '', w.ko));
    word.textContent = w.en;
    ko.textContent = w.ko;
    fx('star');
    momo.act('jump').catch(() => {});
    await say(`its-${w.id}`, signal);
  } else { // 스티커를 다 모은 뒤
    gift.replaceChildren(art('star'));
    momo.act('dance').catch(() => {});
    await say('all-done', signal);
  }
  const btn = (label, cls, fn) => h('button', { class: `big ${cls}`, onclick: fn }, label);
  next.append(
    btn('또 할래!', 'solid', () => { fx('tap'); go(name); }),
    btn('스티커 나라', 'plain', (e) => { fx('tap'); go('stickers', e.currentTarget); }),
    btn('집으로', 'plain', (e) => { fx('tap'); go('home', e.currentTarget); }));
  next.hidden = false;
}

const HILLS = `<svg class="hills" viewBox="0 0 1200 500" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 210C180 90 380 60 620 120s420 70 580-30v400H0z" fill="#58CF8C"/>
  <path d="M0 330c260-90 520-90 760-40s330 40 440 0v210H0z" fill="#2FB46C"/></svg>`;
const CLOUDS = `<svg class="clouds" viewBox="0 0 600 200" aria-hidden="true"><g fill="#fff">
  <path d="M60 90c-22 0-30-28-8-36 2-24 38-30 48-8 24-6 38 22 22 38-6 6-14 6-22 6z"/><path opacity=".8" d="M430 60c-18 0-26-24-6-30 2-20 32-24 40-6 20-4 32 18 18 30-4 6-12 6-18 6z"/></g></svg>`;

async function home(root, { signal }) {
  const momo = createMomo(signal);
  const door = (name, title, inside) => {
    const el = h('button', { class: `door ${name}`, 'data-go': name },
      h('span', { class: 'arch' }, h('span', { class: 'inside' }, inside), h('span', { class: 'leaf' }, h('i'))),
      h('span', { class: 'sign' }, title));
    el.addEventListener('click', async () => {
      if (root.dataset.leaving) return;
      root.dataset.leaving = '1';
      fx('whoosh');
      el.classList.add('opened');
      const line = say(`go-${name}`, signal).catch(() => {});
      await Promise.all([line, wait(420, signal).catch(() => {})]);
      go(name, el.firstElementChild);
    });
    return el;
  };
  const n = state.stickers.length;
  const gear = h('button', { class: 'gear', 'aria-label': '보호자 방 (꾹 누르기)' }, h('i', { class: 'fill' }), '보호자');
  let hold = 0;
  const open = () => openParent();
  gear.addEventListener('pointerdown', () => { gear.classList.add('holding'); hold = setTimeout(() => { gear.classList.remove('holding'); open(); }, 1200); });
  for (const t of ['pointerup', 'pointerleave', 'pointercancel']) gear.addEventListener(t, () => { clearTimeout(hold); gear.classList.remove('holding'); });
  gear.addEventListener('contextmenu', (e) => e.preventDefault());
  gear.addEventListener('click', (e) => { if (e.detail === 0) open(); }); // 키보드·화면 읽기 도구

  root.append(h('div', { html: CLOUDS + HILLS, class: 'back' }), gear,
    h('h1', { class: 'title' }, h('span', {}, '모모랑'), ' ', h('span', {}, '영어놀이')),
    h('div', { class: 'yard' },
      h('div', { class: 'doors' },
        door('say', '따라 말해요', [art('parrot'), art('musical-notes', 'mini')]),
        door('talk', '묻고 답해요', h('span', { class: 'qa', lang: 'en' }, h('b', {}, '?'), h('b', {}, '!'))),
        door('feed', '냠냠 먹여요', [art('red-apple'), art('cookie', 'mini')]),
        door('pop', '풍선 팡팡', art('balloon'))),
      h('div', { class: 'front' }, momo.el,
        h('button', { class: 'book', onclick: (e) => { fx('tap'); go('stickers', e.currentTarget); } },
          h('span', { class: 'fan' }, (n ? state.stickers.slice(-3).map((s) => art(stickers.artOf(s.id))) : [art('star')])),
          h('span', { class: 'sign' }, `스티커 나라 ${n}`)))));
  momo.el.addEventListener('click', () => { momo.act('jump').catch(() => {}); fx('boing'); });
  preload(['go-say', 'go-talk', 'go-feed', 'go-pop', 'go-stickers']);

  if (!started) await start(root, momo, signal);
}

let started = false;
// 브라우저는 한 번 누른 뒤에야 소리를 낼 수 있어서 시작 단추가 필요합니다.
async function start(root, momo, signal) {
  root.classList.add('waiting');
  const btn = h('button', { class: 'start' }, h('span', { html: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 7.500c0-2.700 3-4.300 5.200-2.800l17 12.300c1.900 1.400 1.900 4.200 0 5.600l-17 12.300C15 36.500 12 34.900 12 32.200z" fill="currentColor"/></svg>' }), '시작');
  const ua = navigator.userAgent;
  const inApp = /KAKAOTALK|NAVER\(|Instagram|FBAN|FBAV|Line\//i.test(ua);
  const kakao = /KAKAOTALK/i.test(ua);
  const note = h('div', { class: 'start-note' },
    inApp
      ? ['여기서는 마이크가 안 될 수 있어요. ', kakao && location.protocol === 'https:'
        ? h('a', { href: `kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}` }, '크롬·사파리로 열기')
        : '크롬이나 사파리로 열어 주세요.']
      : '마이크는 따라 말하기와 대답하기에 써요. 자세한 내용은 보호자 방에 있어요.');
  const cover = h('div', { class: 'cover' }, btn, note);
  root.append(cover);
  await tapped(btn, signal);
  started = true;
  await unlock();
  fx('star');
  cover.remove();
  root.classList.remove('waiting');
  momo.act('wave').catch(() => {});
  try { lock = await navigator.wakeLock?.request('screen'); } catch { /* 지원 안 함 */ }
  await say('hello', signal);
  keepAudio();
}

// 두 번째부터는 인터넷 없이도 되도록 저장해 둡니다 (http로 열었을 때만)
function keepAudio() {
  navigator.serviceWorker?.ready.then((r) => r.active?.postMessage('keep-all')).catch(() => {});
}
if ('serviceWorker' in navigator && !globalThis.__PACK__ && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) hush();
  else if (started && lock?.released) { try { lock = await navigator.wakeLock.request('screen'); } catch { /* 괜찮음 */ } }
});
document.addEventListener('contextmenu', (e) => { if (e.target.closest('#stage')) e.preventDefault(); });
document.addEventListener('gesturestart', (e) => e.preventDefault());

go('home');
