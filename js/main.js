import { h, aborted, art, bump, confetti, wait, tapped, calm } from './ui.js';
import { state, save } from './store.js';
import { context, unlock, say, preload, hush, fx } from './audio.js';
import { createMomo } from './momo.js';
import { openParent } from './parent.js';
import * as stickers from './stickers.js';
import * as sayGame from './games/say.js';
import * as talk from './games/talk.js';
import * as feed from './games/feed.js';
import * as pop from './games/pop.js';
import * as splash from './games/splash.js';
import * as day from './games/day.js';
import * as race from './games/race.js';
import * as hide from './games/hide.js';
import * as magic from './games/magic.js';
import * as make from './games/make.js';
import * as shop from './games/shop.js';
import * as moves from './games/moves.js';
import * as wish from './games/wish.js';
import * as band from './games/band.js';
import * as lion from './games/lion.js';
import * as guess from './games/guess.js';
import * as pals from './games/pals.js';
import { strangers } from './name.js';
import { badge, kids } from './crew.js';
import { book, doorFace, doorSet, rosette, scenery, ticket } from './scenery.js';
import { askMic, missing } from './speech.js';
import { askCamera } from './eyes.js';
import { auto, isGo, micButton, takeTurn } from './turn.js';
import { YESNO, sentence } from './content.js';
import { playTheme, startMusic } from './music.js';
import { findHelper, needsPass } from './helper.js';
import { passScreen } from './door.js';
import { keepFresh, madeOn, onComing, settled } from './fresh.js';

const stage = document.getElementById('stage');
const wipe = document.getElementById('wipe');
const ROOMS = {
  say: { play: sayGame.play, color: '#58B4F5' },
  talk: { play: talk.play, color: '#3CC9A7' },
  feed: { play: feed.play, color: '#FFB3CF' },
  pop: { play: pop.play, color: '#BFE9FF' },
  splash: { play: splash.play, color: '#C9F3FA' },
  day: { play: day.play, color: '#FFE3A8' },
  race: { play: race.play, color: '#BFE9FF' },
  hide: { play: hide.play, color: '#4B4F9E' },
  magic: { play: magic.play, color: '#8E7BE0' },
  make: { play: make.play, color: '#FFD0A6' },
  shop: { play: shop.play, color: '#FFD9E6' },
  moves: { play: moves.play, color: '#3F3B7A' },
  wish: { play: wish.play, color: '#A8E6F0' },
  band: { play: band.play, color: '#FF9F7A' },
  lion: { play: lion.play, color: '#2F3A6E' },
  guess: { play: guess.play, color: '#FFD98A' },
  stickers: { play: stickers.play, color: '#A5E3F7' },
  pals: { play: pals.play, color: '#3CC9A7' },
  home: { play: home, color: '#7FD4F2' },
};

// 큰 화면 놀이: 놀이 몇 가지를 손대지 않고 이어서 합니다. 덜 해 본 놀이부터, 비슷한 것이 붙지 않게 섞은 차례로 갑니다.
const LIST = ['wish', 'say', 'lion', 'magic', 'feed', 'band', 'race', 'talk', 'guess', 'pop', 'shop', 'hide', 'splash', 'make', 'day', 'moves'];
let show = null; // { list, at }
const ENCORES = 2; // 말로 이어서 놀 수 있는 횟수. 그다음에는 모모도 지쳐서 쉽니다
let encores = 0;
function newShow() {
  const k = state.show++ % LIST.length;
  save();
  const list = [...LIST.slice(k), ...LIST.slice(0, k)].sort((a, b) => state.plays[a] - state.plays[b]);
  show = { list: list.slice(0, state.set.games), more: list.slice(state.set.games), at: 0, asked: -1 };
}

const newcomers = () => state.duo && (!kids().length || strangers().length > 0); // 이름이나 동물 친구를 아직 모를 때

let running = null;
let lock = null;
let entering = '';
let place = '', since = 0; // 지금 있는 방과 들어온 때
async function go(name, from) {
  if (from && entering === name) return; // 문이 커지는 동안 또 눌러도 처음부터 다시 하지 않습니다
  entering = '';
  place = name;
  since = Date.now();
  playTheme(name);
  running?.abort();
  hush();
  const ac = new AbortController();
  running = ac;
  const { signal } = ac;
  const room = ROOMS[name];
  if (from && !calm()) { // 문이 커지면서 방으로 들어갑니다
    const r = from.getBoundingClientRect();
    entering = name;
    wipe.style.background = room.color;
    const at = `${r.left + r.width / 2}px ${r.top + r.height / 2}px`;
    await wipe.animate([{ clipPath: `circle(0 at ${at})`, opacity: 1 }, { clipPath: `circle(150vmax at ${at})`, opacity: 1 }], { duration: 480, easing: 'ease-in', fill: 'forwards' }).finished;
    if (signal.aborted) return;
    entering = '';
  }
  const root = h('section', { class: `room ${name}`, 'data-room': name }, scenery(name === 'pals' ? 'talk' : name));
  stage.replaceChildren(root);
  document.querySelector('meta[name=theme-color]').content = room.color;
  if (from && !calm()) wipe.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' });
  const goHome = (e) => { show = null; fx('tap'); go('home', e?.currentTarget); };
  try {
    await room.play(root, { signal, home: goHome, next: () => go('home'), finish: () => reward(name, root, signal) });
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
  const el = h('div', { class: 'reward' }, h('div', { class: 'prize' }, rosette(), gift, word, state.set.korean && ko), next, momo.el);
  room.replaceChildren(el);
  const team = kids();
  if (team.length) el.append(h('div', { class: 'crew cheer' }, team.map(badge)));
  confetti(el);
  fx('tada');
  if (w) {
    preload([`its-${w.id}`]);
    momo.act('dance').catch(() => {});
    if (auto()) { // 하나, 둘, 셋! 다 같이 세면 선물이 열립니다
      await say('present', signal);
      for (const n of [1, 2, 3]) { bump(gift, 'hop'); fx('boing'); await say(`cnt-${n}`, signal); await wait(260, signal); }
    } else {
      const open = tapped(gift, signal);
      say('present', signal).catch(() => {});
      await open;
    }
    hush();
    fx('bang');
    confetti(el, 24);
    gift.classList.add('open');
    gift.replaceChildren(art(w.art, '', w.ko));
    word.textContent = w.its;
    word.classList.add(w.its.length > 14 ? 'longest' : 'longer');
    ko.textContent = w.ko;
    fx('star');
    momo.act('jump').catch(() => {});
    await say(`its-${w.id}`, signal);
  } else { // 스티커를 다 모은 뒤
    gift.replaceChildren(art('star'));
    momo.act('dance').catch(() => {});
    await say('all-done', signal);
  }
  if (show) {
    if (show.list[show.at] === name) show.at++;
    await wait(1600, signal);
    go('home');
    return;
  }
  const btn = (label, cls, fn) => h('button', { class: `big ${cls}`, onclick: fn }, label);
  next.append(
    btn('또 할래!', 'solid', () => { fx('tap'); go(name); }),
    btn('스티커 나라', 'plain', (e) => { fx('tap'); go('stickers', e.currentTarget); }),
    btn('집으로', 'plain', (e) => { fx('tap'); go('home', e.currentTarget); }));
  next.hidden = false;
}

// 줄에 매단 글자 깃발
const garland = (text) => h('span', { 'aria-hidden': 'true', html: '<svg class="string" viewBox="0 0 100 20" preserveAspectRatio="none"><path d="M-14-22L0 0Q50 30 100 0L114-22" vector-effect="non-scaling-stroke"/></svg>' },
  [...text].map((c, i, all) => { const t = (i + .5) / all.length; return h('b', { style: { '--sag': (4 * t * (1 - t)).toFixed(2), '--lean': `${((.5 - t) * 9).toFixed(1)}deg` } }, h('i', {}, c)); }));

async function home(root, { signal }) {
  const momo = createMomo(signal);
  const door = (name, i) => {
    const el = h('button', { class: `door ${name}`, 'data-go': name, style: { '--i': i } }, arch(name), h('span', { class: 'sign' }, DOORS[name][0]));
    el.addEventListener('click', async () => {
      if (root.dataset.leaving) return;
      if (show && show.list[show.at] !== name) show = null; // 직접 고르면 고른 놀이만
      root.dataset.leaving = '1';
      fx('door');
      el.classList.add('opened');
      const line = say(`play-${name}`, signal).catch(() => {});
      await Promise.all([line, wait(420, signal).catch(() => {})]);
      if (signal.aborted) return; // 그사이 어른이 멈췄음
      go(newcomers() ? 'pals' : name, el.firstElementChild); // 동물 친구를 고르다 나갔으면 이어서 고릅니다
    });
    return el;
  };
  const n = state.stickers.length;
  const gear = h('button', { class: 'gear', 'aria-label': '보호자 방 (꾹 누르기)' }, h('i', { class: 'fill' }), '보호자');
  let hold = 0;
  const open = () => { // 어른이 설정하는 동안에는 저절로 이어지지 않게 멈춥니다
    show = null;
    running?.abort();
    hush();
    openParent(() => go('home'));
  };
  gear.addEventListener('pointerdown', () => { gear.classList.add('holding'); hold = setTimeout(() => { gear.classList.remove('holding'); open(); }, 1200); });
  for (const t of ['pointerup', 'pointerleave', 'pointercancel']) gear.addEventListener(t, () => { clearTimeout(hold); gear.classList.remove('holding'); });
  gear.addEventListener('contextmenu', (e) => e.preventDefault());
  gear.addEventListener('click', (e) => { if (e.detail === 0) open(); }); // 키보드·화면 읽기 도구

  const team = kids();
  root.append(gear,
    h('h1', { class: 'title', 'aria-label': '모모랑 영어놀이' }, garland('모모랑'), ' ', garland('영어놀이')),
    ...(team.length ? [h('div', { class: 'crew house' }, team.map(badge))] : []), // append는 false도 글자로 적습니다
    h('div', { class: 'yard' },
      h('div', { class: 'doors' },
        Object.keys(DOORS).map(door)),
      h('div', { class: 'front' }, momo.el,
        h('button', { class: 'book', onclick: (e) => { fx('tap'); go('stickers', e.currentTarget); } },
          h('span', { class: 'fan', html: book }, (n ? state.stickers.slice(-3).map((s) => art(stickers.artOf(s.id))) : [art('star')])),
          h('span', { class: 'sign' }, `스티커 나라 ${n}`)))));
  momo.el.addEventListener('click', () => { momo.act('jump').catch(() => {}); fx('boing'); });
  preload(auto() && show ? ['q-play', ...show.list, ...show.more.slice(0, 1)].map((n) => (n === 'q-play' ? n : `play-${n}`)) : ['go-stickers']);

  if (show) for (const n of show.list.slice(0, show.at)) root.querySelector(`.door.${n}`).append(h('span', { class: 'did' }, art('star')));
  if (!started) {
    const door = await needsPass(found);
    if (signal.aborted) return;
    if (door) await passScreen(root, door, signal);
    await start(root, momo, signal);
    if (auto()) newShow();
    if (newcomers()) { go('pals'); return; }
  } else if (show && newcomers()) { go('pals'); return; }
  if (!auto()) return;
  if (missing()) root.append(h('p', { class: 'mic-note' }, '마이크가 없어서 말할 시간만 드려요. 마이크를 꽂고 새로고침하면 말을 알아들어요.'));
  if (show && show.at < show.list.length) {
    await wait(missing() && show.at === 0 ? 4000 : 1100, signal);
    if (!missing() && show.more.length && show.asked !== show.at) await which(root, momo, signal);
    root.querySelector(`.door.${show.list[show.at]}`).click();
    return;
  }
  if (show) { // 다 놀았어요
    show = null;
    confetti(root);
    fx('tada');
    momo.act('dance').catch(() => {});
    await say('all-done', signal);
    if (!missing() && encores < ENCORES && await oneMore(root, momo, signal)) {
      encores++;
      await Promise.all([say('again-yes', signal), momo.act('jump')]);
      newShow();
      go('home');
      return;
    }
    await say('again-no', signal);
  }
  const more = h('button', { class: 'play-all', html: ticket() + PLAY });
  more.append(h('span', {}, '이어서 놀기'));
  more.addEventListener('click', () => { encores = 0; newShow(); fx('star'); go('home'); });
  addEventListener('keydown', (e) => { if (isGo(e)) { e.preventDefault(); more.click(); } }, { signal });
  root.append(more);
}
// 작은 극장: 안쪽 무대, 인형, 양쪽으로 걷히는 막, 앞면
const DOORS = { // 이름: 간판, 안에 선 인형
  say: ['따라 말해요', () => [art('parrot'), art('musical-notes', 'mini')]],
  talk: ['묻고 답해요', () => h('span', { class: 'qa', lang: 'en' }, h('b', {}, '?'), h('b', {}, '!'))],
  feed: ['냠냠 먹여요', () => [art('red-apple'), art('cookie', 'mini')]],
  pop: ['풍선 팡팡', () => art('balloon')],
  splash: ['방울 톡톡', () => art('fish')],
  magic: ['마법 뿅', () => art('magic-wand')],
  day: ['하루 놀이', () => art('teddy-bear')],
  race: ['부릉부릉', () => art('automobile')],
  hide: ['꼭꼭 숨어라', () => art('see-no-evil-monkey')],
  make: ['괴물 친구', () => art('octopus')],
  shop: ['가게 놀이', () => art('shopping-cart')],
  moves: ['흔들흔들', () => art('kangaroo')],
  wish: ['말하면 뿅', () => art('wrapped-gift')],
  band: ['소리 악단', () => art('cat-face')],
  lion: ['쉿! 사자', () => art('lion')],
  guess: ['그림자 극장', () => h('span', { class: 'dim' }, art('rabbit-face'))],
};
const arch = (name) => h('span', { class: 'arch' },
  h('span', { class: 'well' }, h('span', { class: 'set', html: doorSet(name) }), h('span', { class: 'inside' }, DOORS[name][1]()), h('span', { class: 'leaf' }, h('i')), h('span', { class: 'leaf two' }, h('i'))),
  h('span', { class: 'face', html: doorFace(name) }));

// "What do you want to play?" 두 문 가운데 아이가 말한 놀이로 갑니다. 조용하면 차례대로 갑니다
async function which(root, momo, signal) {
  show.asked = show.at;
  const mic = micButton(), team = kids(), kid = team[show.at % (team.length || 1)];
  const two = [show.list[show.at], show.more[0]].map((name) => { const s = sentence(`play-${name}`); return { name, s, el: h('button', { class: `door ${name}` }, arch(name), h('span', { class: 'sign', lang: 'en' }, s.en)) }; });
  const box = h('div', { class: 'encore which' }, h('p', { class: 'line', lang: 'en' }, 'What do you want to play?'), h('div', { class: 'pair' }, two.map((x) => x.el)), mic.el);
  const light = (i) => { two.forEach((x, k) => { x.el.classList.toggle('lit', k === i); x.el.classList.toggle('opened', k === i); }); if (i >= 0) bump(two[i].el, 'hop'); };
  root.append(box);
  if (kid) box.append(h('div', { class: 'asks' }, badge(kid)));
  let name = null, pulse = 0;
  const beat = setInterval(() => { if (document.body.classList.contains('hearing')) light(++pulse % 2); }, 1200);
  try {
    for (let i = 0, prompt = ['q-play', two[0].s.id, two[1].s.id]; i < 2 && !name; i++, prompt = [two[0].s.id, two[1].s.id, 'your-turn']) {
      const r = await takeTurn({ kind: 'ask', mic, momo, answers: two.map((x) => ({ ...x.s.key, id: x.name, say: x.s.en })), choices: two.map((x) => ({ id: x.name, el: x.el })), prompt, signal, question: 'What do you want to play?', onPlay: (id) => { const k = two.findIndex((x) => x.s.id === id); if (k >= 0) light(k); } });
      name = r.by === 'tap' ? r.id : r.match?.id ?? (r.blob || r.heard ? two[pulse % 2].name : null); // 못 알아들었으면 말할 때 열려 있던 문으로
    }
  } finally { clearInterval(beat); }
  light(two.findIndex((x) => x.name === (name || two[0].name)));
  if (name) fx('star');
  await wait(500, signal);
  box.remove();
  if (name === two[1].name) { // 고르지 않은 놀이는 다음 차례로 미룹니다
    show.more.splice(0, 1, show.list[show.at]);
    show.list[show.at] = name;
  } else show.more.push(show.more.shift());
}
// "Again?" 손대지 않고 말로 대답합니다. 조용하면 그만 놉니다
async function oneMore(root, momo, signal) {
  const mic = micButton();
  const open = YESNO.map((c, i) => ({ ...c, hear: c.id === 'yes' ? [...c.hear, 'again', 'one more', 'one more time', 'more', 'play'] : c.hear, el: h('button', { class: 'choice', style: { '--i': i } }, art(c.art, '', c.ko)) }));
  const box = h('div', { class: 'encore' }, h('p', { class: 'line', lang: 'en' }, 'Again?'), h('div', { class: 'tray' }, open.map((c) => c.el)), mic.el);
  root.append(box);
  let id = null;
  for (let i = 0; i < 2 && id == null; i++) {
    const r = await takeTurn({ replay: false, mic, momo, answers: open, choices: open, prompt: ['q-again'], again: 'q-again', signal, question: 'Again?' });
    id = r.by === 'tap' ? r.id : r.match?.id ?? null;
    if (r.by === 'button') id = 'yes';
  }
  if (id) bump(open.find((c) => c.id === id).el, 'hop');
  await wait(400, signal);
  box.remove();
  return id === 'yes';
}
const PLAY = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 7.500c0-2.700 3-4.300 5.200-2.800l17 12.300c1.900 1.400 1.900 4.200 0 5.600l-17 12.300C15 36.500 12 34.900 12 32.200z" fill="currentColor"/></svg>';

let started = false;
const found = findHelper();
// 브라우저는 한 번 누른 뒤에야 소리를 낼 수 있어서 시작 단추가 필요합니다.
async function start(root, momo, signal) {
  root.classList.add('waiting');
  const btn = h('button', { class: 'start', html: ticket() }, h('span', { html: PLAY }), h('span', {}, '시작'));
  const ua = navigator.userAgent;
  const inApp = /KAKAOTALK|NAVER\(|Instagram|FBAN|FBAV|Line\//i.test(ua);
  const kakao = /KAKAOTALK/i.test(ua);
  const note = h('div', { class: 'start-note' },
    inApp
      ? ['여기서는 마이크가 안 될 수 있어요. ', kakao && location.protocol === 'https:'
        ? h('a', { href: `kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}` }, '크롬·사파리로 열기')
        : '크롬이나 사파리로 열어 주세요.']
      : auto() ? '한 번만 누르면 끝까지 저절로 이어져요. 마이크와 카메라를 물으면 허용해 주세요. 카메라 화면은 이 기기 안에서만 보고 저장하지 않아요. 말소리는 브라우저의 음성 인식(구글 등)이, 받아 적은 글은 Claude가 처리할 수 있어요. 보호자 방에서 끌 수 있어요.'
        : '마이크는 따라 말하기와 대답하기에 써요. 받아 적은 글은 Claude가 알아듣는 데 쓸 수 있어요. 자세한 내용은 보호자 방에 있어요.');
  const on = madeOn();
  const stamp = h('p', { class: 'stamp' }, `놀이 ${LIST.length}가지 · ${on.getMonth() + 1}월 ${on.getDate()}일 판`);
  const cover = h('div', { class: 'cover' }, btn, note, stamp);
  const said = [...note.childNodes];
  const off = onComing((yes) => { btn.disabled = yes; cover.classList.toggle('coming', yes); note.replaceChildren(...(yes ? ['새 놀이를 받고 있어요. 잠깐만요!'] : said)); });
  root.append(cover);
  btn.focus({ preventScroll: true }); // 리모컨이나 엔터 키로도 시작
  const press = tapped(btn, signal);
  press.catch(() => {});
  if (auto()) { // 소리가 이미 허용된 창이면 누르지 않아도 시작합니다
    unlock().catch(() => {});
    await wait(1500, signal);
    if (context().state !== 'running') await press;
  } else await press;
  await unlock();
  await settled();
  if (signal.aborted) throw aborted();
  started = true;
  off();
  if (auto()) {
    if (innerWidth > innerHeight && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    let late = false; // 놀이가 시작된 뒤에 허용 창이 뜨지 않게
    await Promise.race([askMic().then(() => late || askCamera()), wait(30000, signal)]);
    late = true;
  }
  startMusic();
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
keepFresh(() => !started || (place === 'home' && !show && Date.now() - since > 600000));
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) hush();
  else if (started && lock?.released) { try { lock = await navigator.wakeLock.request('screen'); } catch { /* 괜찮음 */ } }
});
addEventListener('keydown', (e) => { // 어른이 멈출 때
  if (e.key === 'Escape' && started && !document.querySelector('dialog[open], .play-all')) { show = null; go('home'); }
});
document.addEventListener('contextmenu', (e) => { if (e.target.closest('#stage')) e.preventDefault(); });
document.addEventListener('gesturestart', (e) => e.preventDefault());

// 어른이 키를 넣으러 온 주소 (#key). 놀이가 열려 있던 창에서 눌러도 나오게 합니다.
function keyRoom() {
  if (location.hash !== '#key') return false;
  if (document.querySelector('dialog.parent')) return true;
  show = null;
  running?.abort();
  hush();
  openParent(() => { history.replaceState(null, '', location.pathname + location.search); go('home'); }, true);
  return true;
}
addEventListener('hashchange', keyRoom);
if (!keyRoom()) go('home');
