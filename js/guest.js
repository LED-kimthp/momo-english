// 뜻밖의 손님: 이야기 놀이 도중에 한 번, 할 때마다 다른 일이 끼어듭니다. 아이가 문장을 말해야 손님이 움직이고, 끝나면 하던 이야기로 돌아갑니다.
//  openBoard의 b.star()가 부릅니다. 새 손님은 GUESTS에 한 줄 더하면 됩니다: { id, line(그 손님이 시키는 문장), not(같은 문장이 이미 나오는 놀이), run }
import { h, one, rand } from './ui.js';
import { fresh } from './today.js';

export const HOSTS = ['race', 'hide', 'magic', 'make', 'shop', 'moves', 'day'];
const soft = (p) => p.catch(() => {});
const Z = 30;

const BIG = [['elephant', 'elephant', 'thud'], ['cow', 'cow-face', 'stomp'], ['lion', 'lion', 'step'], ['bear', 'bear', 'thud'], ['pig', 'pig-face', 'boing']];
export const GUESTS = [
  // 커다란 친구가 쿵쿵 걸어와 화면을 가로막습니다. 이름을 불러 주면 재채기에 날아갑니다
  ...BIG.map(([id, face, sound]) => ({ id: `big-${id}`, line: `its-${id}`, not: [], async run(b, by, put) {
    const el = put(face, { x: 150, y: 2, w: 78 });
    for (const x of [122, 100, 78, 56]) { b.fx(sound === 'stomp' ? 'thud' : sound, { size: 2 }); b.shake(b.momo.el); await b.go(el, { x, turn: x % 4 ? 5 : -5 }, 330); }
    await b.go(el, { turn: 0 }, 160);
    await b.speak(`its-${id}`, { by, to: el, as: one(['giant', 'mouse']) });
    b.shake(el); b.fx('sneeze', { size: 2 });
    await b.wait(420);
    await b.go(el, { x: -60, y: 40, turn: -540 }, 700, 'ease-in');
  } })),
  // 하늘에서 상자가 살랑살랑. 열면 안에서 무언가 쏟아집니다
  { id: 'parcel', line: 'day-open', not: ['day'], async run(b, by, put) {
    const el = put('wrapped-gift', { x: 50, y: 120, w: 34 });
    b.fx('down');
    for (const [x, y, turn] of [[40, 86, -14], [60, 56, 14], [46, 28, -10], [50, 6, 0]]) await b.go(el, { x, y, turn }, 380, 'ease-in-out');
    b.fx('thud');
    await b.speak('day-open', { by, to: el });
    b.fx('bang'); b.spark(el, 18);
    soft(b.go(el, { size: 0 }, 260));
    const what = one(['cookie', 'star', 'duck', 'strawberry', 'balloon', 'socks', 'fish', 'yo-yo']);
    await Promise.all(Array.from({ length: 9 }, async (_, i) => {
      const x = put(what, { x: 50, y: 16, w: 15, turn: rand(90) - 45 });
      await b.go(x, { x: 6 + i * 11, y: 60 + rand(26), turn: rand(360) }, 420, 'ease-out');
      if (i % 3 === 0) b.fx('boing');
      await b.go(x, { y: -40, turn: rand(720) }, 620, 'ease-in');
    }));
  } },
  // 풍선이 목소리만큼 부풀다가 펑
  { id: 'balloon', line: 'magic-big', not: ['magic'], async run(b, by, put) {
    const el = put('balloon', { x: 50, y: -60, w: 38 });
    await b.go(el, { y: 14 }, 700, 'ease-out');
    let size = 1;
    const off = b.onVoice((v) => { if (v > .15 && size < 1.35) { size += .05 * v; el.style.setProperty('--size', size); } });
    try { await b.speak('magic-big', { by, to: el, as: 'giant' }); } finally { off(); }
    for (const k of [1.4, 1.8, 2.3]) { b.fx('grow'); await b.go(el, { size: k }, 280); b.shake(el); }
    b.fx('bang'); b.spark(el, 24); el.remove();
    b.momo.act('surprise').catch(() => {});
    await b.wait(500);
  } },
  // 기차가 그냥 지나가려고 합니다. 부르면 끼익 서고, 친구들이 우르르 내다봅니다
  { id: 'train', line: 'day-wait', not: ['day'], async run(b, by, put) {
    const el = put('locomotive', { x: 150, y: 2, w: 46 }), pals = ['rabbit-face', 'fox', 'monkey-face'].map((face, i) => put(face, { x: 186 + i * 26, y: 4, w: 24 }));
    const roll = (x, ms, ease) => Promise.all([el, ...pals].map((t, i) => b.go(t, { x: x + (i ? 10 + i * 24 : 0) }, ms, ease)));
    b.fx('train'); await roll(100, 700, 'linear');
    await b.speak('day-wait', { by, to: el });
    b.fx('brake'); await roll(22, 700, 'ease-out');
    b.fx('honk'); for (const p of pals) { b.pop(p); await b.wait(160); }
    b.fx('train'); await roll(-150, 900, 'ease-in');
  } },
  // 누가 자꾸 빼꼼. 찾았다고 말하면 깜짝 놀라 달아납니다
  { id: 'peek', line: 'hide-found', not: ['hide'], async run(b, by, put) {
    const el = put(one(['mouse-face', 'fox', 'octopus', 'zebra', 'kangaroo']), { x: 20, y: -42, w: 34, size: .05 });
    for (const x of [18, 80, 50]) { el.style.setProperty('--t', '0s'); el.style.setProperty('--x', x); await b.wait(90); b.fx('up', { t: .3 }); await b.go(el, { y: -8, size: 1 }, 240, 'ease-out'); await b.wait(320); if (x !== 50) await b.go(el, { y: -42, size: .05 }, 180); }
    await b.speak('hide-found', { by, to: el, as: 'cave' });
    b.fx('spring'); await b.go(el, { y: 52, turn: 360 }, 460, 'ease-out');
    b.fx('steps'); await b.go(el, { x: 140, y: 4, turn: 720 }, 620, 'ease-in');
  } },
  // 수박이 데굴데굴 왔다 갔다. 멈추라고 하면 끼익, 쪼개집니다
  { id: 'melon', line: 'race-stop', not: ['race'], async run(b, by, put) {
    const el = put('watermelon', { x: -40, y: 2, w: 34 });
    b.fx('roll'); await b.go(el, { x: 90, turn: 720 }, 750, 'linear');
    b.fx('boing'); await b.go(el, { x: 16, turn: 0 }, 700, 'linear');
    b.fx('boing'); await b.go(el, { x: 60, turn: 360 }, 520, 'linear');
    await b.speak('race-stop', { by, to: el });
    b.fx('brake'); b.shake(el); await b.wait(300);
    b.fx('crack'); b.spark(el, 16);
    const half = put('watermelon', { x: 60, y: 2, w: 26 });
    await Promise.all([b.go(el, { x: 38, w: 26, turn: 330 }, 260), b.go(half, { x: 80, turn: 30, flip: true }, 260)]);
    b.fx('munch'); b.momo.act('jump').catch(() => {});
    await Promise.all([b.go(el, { x: 4, y: 24, size: .1 }, 460), b.go(half, { x: 4, y: 24, size: .1 }, 560)]);
    b.fx('burp');
  } },
  // 앵무새가 아이가 방금 한 말을 훔쳐서 우스운 목소리로 되풀이합니다
  { id: 'parrot', line: 'day-again', not: ['day'], async run(b, by, put) {
    const el = put('parrot', { x: 130, y: 70, w: 42 }), last = b.last || {};
    b.fx('flap'); await b.go(el, { x: 70, y: 46, turn: -12 }, 520); b.fx('flap'); await b.go(el, { x: 50, y: 20, turn: 0 }, 420);
    const mimic = async (as) => { for (const turn of [10, -10]) soft(b.go(el, { turn }, 200)); await b.voice(last.voice, as, el, last.id || 'day-again'); };
    await mimic('mouse');
    const r = await b.speak('day-again', { by, to: el });
    if (!last.voice) last.voice = r.voice;
    await mimic(one(['giant', 'robot']));
    b.fx('flap'); await b.go(el, { x: -40, y: 90, turn: -20 }, 700, 'ease-in');
  } },
  // 소나기. 비가 온다고 말하면 모모가 우산에 매달려 날아갈 뻔합니다
  { id: 'rain', line: 'day-rain', not: ['day'], async run(b, by, put) {
    const sky = h('div', { class: 'guest-rain' }, Array.from({ length: 26 }, () => h('i', { style: { left: `${rand(100)}%`, 'animation-delay': `-${rand(80) / 100}s` } })));
    b.box.after(sky);
    try {
      b.fx('thunder'); b.fx('rain', { t: 2.4 });
      await b.wait(700);
      await b.speak('day-rain', { by, to: b.momo.el });
      const el = put('umbrella', { x: 50, y: 110, w: 52 });
      b.fx('zip'); await b.go(el, { y: 20 }, 420); b.fx('spring');
      await b.go(el, { turn: 360, w: 80 }, 600);
      b.fx('wind'); await b.go(el, { x: 130, y: 90, turn: 500 }, 700, 'ease-in');
    } finally { sky.remove(); }
  } },
  // 양말 도둑: 불이 꺼지고 눈만 반짝. 잘 자라고 하면 코를 골며 떨어집니다
  { id: 'bats', line: 'day-night', not: ['day'], async run(b, by, put) {
    const dark = h('div', { class: 'guest-dark' });
    b.scene.prepend(dark);
    try {
      b.fx('click'); await b.wait(300);
      const list = [22, 50, 78].map((x, i) => put('bat', { x, y: 120, w: 32 + i % 2 * 10, turn: 180 }));
      for (const el of list) { b.fx('flap'); soft(b.go(el, { y: 30 }, 460)); await b.wait(170); }
      await b.wait(300);
      await b.speak('day-night', { by, to: list[1], as: 'cave' });
      for (const el of list) { b.fx('snore', { t: .5 }); soft(b.go(el, { y: 2, turn: 0 }, 420, 'ease-in').then(() => b.fx('boing'))); await b.wait(260); }
      await b.wait(500);
      b.fx('flap'); await Promise.all(list.map((el, i) => b.go(el, { x: i * 60 - 20, y: 130 }, 600, 'ease-in')));
    } finally { dark.classList.add('off'); setTimeout(() => dark.remove(), 400); }
  } },
];

export async function visit(b, name, by) {
  const [g] = fresh(GUESTS.filter((x) => !x.not.includes(name)), 1, (x) => `guest-${x.id.split('-')[0]}`);
  const mine = [], put = (face, at) => { const el = b.put(face, { z: Z, sound: '', cls: 'guest', ...at }); mine.push(el); return el; };
  b.preload([g.line]);
  b.box.classList.add('has-guest');
  try { await g.run(b, by, put); } finally { mine.forEach((el) => el.remove()); b.box.classList.remove('has-guest'); }
}
