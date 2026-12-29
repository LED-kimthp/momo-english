// 마법 뿅: 말이 곧 주문입니다. "Make it big!" 하면 커지고, "Make it small!" 하면 작아집니다.
//  꼬마 별을 키워 불을 켜고 → 생쥐와 코끼리가 막을 열고 → 모모를 파란 개구리로 바꿨다가 → 구해서 되돌립니다
// 커지는 주문은 거인 목소리로, 작아지는 주문은 생쥐 목소리로 되돌려줍니다.
import { h, art, one, shuffle } from '../ui.js';
import { openBoard } from '../board.js';
import { bunting, cut, over, ply, put, row, wide } from '../paper.js';
import { star } from '../scenery.js';

// 극장 안: 불이 꺼졌을 때(밤)와 켜졌을 때
const hall = (lit) => (f) => {
  const [wall, ring, glow, floor, edge] = lit ? ['#8E7BE0', '#A593EE', '#C3B6FA', '#F6C66A', '#E3A53F'] : ['#2F2A5C', '#39336D', '#453E80', '#4A3E77', '#3A3063'];
  return [
    ply('', wide(`<rect x="-200" y="-200" width="2000" height="1400" fill="${wall}"/><circle cx="800" cy="${f - 160}" r="620" fill="${ring}"/><circle cx="800" cy="${f - 160}" r="400" fill="${glow}"/>`)),
    ply('drift-a', wide(over(row(9, (i) => put(90 + i * 180, 150 + (i % 3) * 90, star(i % 2 ? 13 : 20, lit ? '#FFE99A' : '#6A60A8')))))),
    ply('far', wide(over(bunting(1600, 60, 44, 15, lit ? ['#FFFFFF', '#FCD53F', '#FF9CBD', '#8FD0FB'] : ['#5A5196', '#4D4588', '#655CA3', '#544B90'], 34)))),
    ply('', wide(cut(`M-100 ${f}H1700V1400H-100z`, floor, 8) + row(9, (i) => `<path d="M${i * 200 - 20} ${f + 8}L${i * 230 - 160} 1100" stroke="${edge}" stroke-width="5" opacity=".6"/>`))),
  ];
};
const ROPE = '<path d="M20 0V250" stroke="#FCD53F" stroke-width="9" stroke-linecap="round"/><path d="M20 236L4 300H36z" fill="#F8443F"/><circle cx="20" cy="240" r="13" fill="#FFE99A"/>';
const DRUM = '<ellipse cx="100" cy="122" rx="92" ry="26" fill="#C2342F"/><path d="M8 40V122C8 150 192 150 192 122V40z" fill="#F8443F"/><path d="M8 52L38 138L70 58L100 146L130 58L162 138L192 52" fill="none" stroke="#FFE99A" stroke-width="7"/><ellipse cx="100" cy="40" rx="92" ry="26" fill="#FFF3D6"/><ellipse cx="100" cy="37" rx="80" ry="20" fill="#fff"/>';
const LEGS = '<path d="M60 0V34H40M90 0V34H110" fill="none" stroke="#321B41" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>';

export async function play(root, { signal, home, finish }) {
  const b = openBoard(root, { signal, home, finish }, 'magic', 5);
  b.preload(['magic-door', 'magic-star', 'magic-big', 'magic-small', 'magic-mouse', 'magic-elephant']);
  root.classList.add('dark');
  await b.paper(hall(false));

  // 1. 꼬마 별에 불 켜기
  await b.turn(0);
  const wand = b.put('magic-wand', { x: 96, y: 96, w: 24, turn: 160, z: 7 }), light = b.put('star', { x: 52, y: 40, w: 6 });
  b.fx('whoosh');
  await b.go(wand, { x: 68, y: 48, turn: 0 }, 900);
  await b.tell(['magic-door', 'magic-star'], { act: 'surprise' });
  const cast = async (id, to, o = {}) => { // 지팡이가 가리키고, 말하면 반짝! 하고 주문이 통합니다
    const r = await b.speak(id, { to, ...o });
    b.bump(wand.querySelector('.fig'), 'cast');
    b.fx('star');
    b.spark(to, 16);
    return r;
  };
  await cast('magic-big', light, { by: 0, as: 'giant' });
  b.fx('tada');
  b.go(light, { w: 34, y: 62, turn: 360 }, 900, 'cubic-bezier(.3, 1.6, .5, 1)').catch(() => {});
  root.classList.remove('dark');
  await b.paper(hall(true));
  await b.star();

  // 2, 3. 막 열기: 생쥐는 커져야, 코끼리는 작아져야 줄에 닿습니다
  const drapes = ['one', 'two'].map((k) => h('div', { class: `magic-drape ${k}` }));
  b.box.prepend(...drapes);
  drapes.forEach((d) => b.bump(d, 'arrive'));
  await b.go(light, { y: 74, w: 22 }, 500);
  const sides = shuffle([0, 1]);
  for (const [i, big] of [true, false].entries()) {
    const side = sides[i], drape = drapes[side], x = side ? 84 : 16, rope = b.put({ svg: ROPE, box: [40, 300] }, { x: x + (side ? 6 : -6), y: 52, w: 7, z: 5 });
    await b.turn(i + 1);
    const pal = b.put(big ? 'mouse-face' : 'elephant', { x: big ? x : 50, y: 2, w: big ? 9 : 52, z: 6 });
    b.go(wand, { x: x + (side ? -24 : 24), y: 44, turn: side ? 0 : 60 }, 600).catch(() => {});
    if (big) { await b.hop(pal, {}, 2, 300); await b.tell('magic-mouse', { from: pal }); } else {
      await b.go(pal, { x: side ? 72 : 28 }, 700);
      b.shake(drape); b.shake(pal); b.fx('boing');
      await b.tell('magic-elephant', { from: pal });
    }
    await cast(big ? 'magic-big' : 'magic-small', pal, { by: i + 1, as: big ? 'giant' : 'mouse' });
    b.fx(big ? 'whoosh' : 'boing');
    await b.go(pal, { w: big ? 44 : 14 }, 700, 'cubic-bezier(.3, 1.7, .5, 1)');
    await b.hop(pal, { x: x + (side ? 3 : -3) }, big ? 1 : 3, 260);
    b.go(rope, { y: 36 }, 350).catch(() => {});
    await b.go(pal, { y: 9 }, 160);
    await b.go(pal, { y: 2 }, 220);
    drape.classList.add('open');
    b.fx('whoosh');
    await b.wait(500);
    if (big) { pal.querySelector('.fig').append(h('div', { class: 'magic-skirt' })); await b.go(pal, { turn: 360 }, 700); } // 막이 감겨 치마가 됩니다
    else { b.fx('pop'); b.pop(pal); await b.go(pal, { x: 50, turn: side ? -720 : 720 }, 1100); } // 에취! 하고 제가 굴러갑니다
    await b.star();
    await b.go(pal, { y: -60 }, 500);
    pal.remove(); rope.remove();
  }

  // 4. 모모의 차례: 파랗게, 그리고 개구리로
  drapes.forEach((d) => d.remove());
  await b.turn(3);
  await b.go(wand, { x: 24, y: 50, turn: -70 }, 700);
  await b.tell('magic-watch', { act: 'proud' });
  const momo = b.momo.el;
  await cast('magic-blue', momo, { by: 3 });
  momo.classList.add('blue');
  await b.tell('itc-blue', { act: 'surprise' });
  await b.wait(300);
  await cast('magic-frog', momo, { by: 4 });
  b.fx('pop');
  momo.classList.add('away');
  const frog = b.put('frog', { x: 4, y: 0, w: 38, z: 6, cls: 'blue' });
  b.pop(frog);
  await b.tell('its-frog', { from: frog });
  await b.star();
  await b.hop(frog, { x: 44, y: 2 }, 3, 380);
  await b.go(frog, { y: 10 }, 200, 'ease-out');
  await b.go(frog, { y: -26 }, 420, 'ease-in'); // 폴짝 뛰다 무대 아래로
  b.fx('squish');

  // 5. 북이나 풍선을 키워 모모를 구하고, 원래대로
  await b.turn(4);
  const drum = one([true, false]), lift = drum ? b.put({ svg: DRUM, box: [200, 160] }, { x: 70, y: 2, w: 9 }) : b.put('balloon', { x: 70, y: 4, w: 9 });
  await b.go(wand, { x: 86, y: 40, turn: 0 }, 500);
  await b.tell('magic-lift', { from: frog });
  await cast('magic-big', lift, { by: 4, as: 'giant' });
  await b.go(lift, { w: drum ? 46 : 40 }, 700, 'cubic-bezier(.3, 1.7, .5, 1)');
  if (drum) {
    b.go(lift, { x: 50 }, 400).catch(() => {});
    await b.go(frog, { x: 50, y: 24 }, 500);
    for (const y of [54, 30, 44, 30]) { b.fx('boing'); if (y < 40) b.shake(lift); await b.go(frog, { y }, 330, 'ease-in-out'); }
  } else {
    await b.go(lift, { x: 46, y: 6 }, 500);
    b.go(lift, { y: 40 }, 1300).catch(() => {});
    await b.go(frog, { x: 46, y: 18 }, 1300);
  }
  await b.star();
  await b.tell('magic-return', { from: frog });
  if (b.duo) await b.crew.both();
  await cast('magic-back', frog, { by: 'both' });
  b.fx('tada');
  frog.remove();
  momo.classList.remove('blue', 'away');
  b.go(lift, { y: 120 }, 900).catch(() => {});
  b.party();
  await b.momo.act('cheer');
  // 인사하려는데 지팡이가 개굴! 하고 뛰어갑니다
  wand.querySelector('.fig').append(h('span', { class: 'magic-legs', html: `<svg viewBox="0 0 150 40">${LEGS}</svg>` }));
  await b.tell('magic-hop', { act: 'surprise' });
  await b.hop(wand, { x: 130, y: 30 }, 5, 300);
  await b.end();
}
