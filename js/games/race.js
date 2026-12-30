// 부릉부릉: 차와 친구들에게 말해서 소풍길을 이어요.
import { openBoard } from '../board.js';
import { cloud, cut, flower, ply, put, row, tree, tuft, wide } from '../paper.js';
import { state } from '../store.js';
import { calm } from '../ui.js';

const COLORS = [
  ['#FFE9B9', '#FFD58A', '#ABD96E', '#4AAE83', '#608198'],
  ['#BBF0FC', '#92DAD3', '#A8D783', '#39A778', '#607B92'],
  ['#E5DAFF', '#BAADEE', '#97CFAF', '#448C91', '#74658F'],
  ['#BFF4E0', '#84D9CA', '#F5DB8A', '#45A894', '#63788E'],
  ['#FFD7DC', '#FFC0B2', '#AEE389', '#428C62', '#89C76C'],
];
const strip = (cls, svg) => ply(`race-strip ${cls}`, `<svg x="0" width="200%" height="100%" viewBox="0 0 3200 1000" preserveAspectRatio="none"><g>${svg}</g><g transform="translate(1600)">${svg}</g></svg>`);
const land = (scene) => (f) => {
  const [sky, hill, grass, leaf, road] = COLORS[scene];
  return [
    ply('', wide(`<rect width="1600" height="1000" fill="${sky}"/>` + cut(`M-30 ${f}V${f - 270}Q160 ${f - 450} 440 ${f - 300}T1010 ${f - 320}T1630 ${f - 320}V1000H-30Z`, hill, 5))),
    strip('race-clouds', row(5, (i) => cloud(120 + i * 335, f - 480 - i % 3 * 75, .85 + i % 3 * .22, i % 3, '#FFF9E8'))),
    ply('', wide(cut(`M-30 ${f - 135}Q190 ${f - 225} 420 ${f - 160}T970 ${f - 162}T1630 ${f - 167}V1005H-30Z`, grass, 5))),
    strip('race-trees', row(8, (i) => i === 3 || i === 4 ? '' : tree(28 + i * 218, f - 108 - i % 2 * 24, .65 + i % 3 * .23, scene === 2 ? 'fir' : 'round', leaf))),
    ply('', wide(scene < 4 ? cut(`M-30 ${f - 94}H1630V${f + 42}H-30Z`, road, 5) : '')),
    strip('race-roadmarks', scene < 4 ? row(10, (i) => `<rect x="${i * 160 + 30}" y="${f + 12}" width="76" height="7" rx="3" fill="#FFF5CF"/>`) : ''),
    strip('race-verge', row(14, (i) => i % 3 === 0 ? flower(28 + i * 112, f + 65 + i % 4 * 17, .58, scene === 4 ? '#FF87AB' : '#FFFFEB') : tuft(28 + i * 112, f + 86 + i % 4 * 12, .66, leaf))),
  ];
};

const shape = (w, h, svg) => ({ box: [w, h], svg });
const oval = (x, y, rx, ry, c) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
const wheel = (x) => `<g transform="translate(${x} 118)"><g class="race-wheel"><circle r="24" fill="#39304C"/><circle r="15" fill="#FCDB91"/><path d="M0-12V12M-12 0H12" stroke="#B47959" stroke-width="5"/><circle r="5" fill="#FFF2D0"/></g></g>`;
const CAR = shape(280, 148, oval(142, 140, 133, 8, '#392A4F33') +
  '<g class="race-chassis">' + cut('M10 101Q10 80 29 76L48 70 75 34Q83 21 102 21H178Q194 21 202 35L223 67 256 76Q270 81 270 98V119H10Z', '#F65B59', 4) +
  cut('M60 67L87 37H125V67ZM139 37H174Q183 37 190 46L204 67H139Z', '#97E4EC', 2) +
  '<path d="M88 42H103L82 63H70ZM146 42H160L146 56Z" fill="#DCF8EF"/><rect x="142" y="77" width="21" height="6" rx="3" fill="#FFB9A2"/><path d="M215 89Q225 100 236 89" fill="none" stroke="#913D55" stroke-width="4" stroke-linecap="round"/>' +
  '<rect class="race-lamp" x="246" y="83" width="23" height="13" rx="6" fill="#FFF4AF"/><rect x="8" y="99" width="16" height="10" rx="4" fill="#FBC9AE"/><path class="race-moustache" d="M226 98Q214 78 203 93Q195 102 190 94Q192 116 213 111L226 105Q240 121 251 105Q240 107 237 98Z" fill="#794631"/>' +
  wheel(62) + wheel(217) + '</g>' +
  `<g class="race-dust">${oval(9, 122, 12, 8, '#FFF1D3')}${oval(-8, 111, 9, 6, '#FFE0A9')}${oval(-24, 127, 7, 4, '#FFF1D3')}</g>`);
const GARAGE = shape(260, 230, cut('M16 222V80L130 12 244 80V222Z', '#E8955D', 5) +
  cut('M6 90L130 8 251 86 240 100 130 32 17 104Z', '#FFCC63', 4) +
  '<circle cx="130" cy="63" r="15" fill="#FFF3CD"/><rect x="44" y="97" width="162" height="128" rx="6" fill="#9A5969"/>' +
  '<g class="race-shutter"><rect x="49" y="100" width="153" height="122" rx="5" fill="#ECAD7F"/><path d="M52 125H199M52 149H199M52 173H199M52 197H199" stroke="#FFD7A6" stroke-width="5"/><rect x="116" y="204" width="20" height="7" rx="3" fill="#A35F59"/></g>');
const CROSS = shape(150, 54, row(5, (i) => cut(`M${6 + i * 25} 48L${29 + i * 20} 3H${41 + i * 20}L${22 + i * 25} 48Z`, '#FFF3D9', 1)));
const FLAG = shape(68, 85, '<rect x="8" y="8" width="6" height="73" rx="3" fill="#956151"/>' + cut('M12 10Q31 2 58 15L57 46Q29 33 12 42Z', '#68DC76', 2));
const LIGHT = shape(80, 142, '<rect x="34" y="95" width="12" height="47" rx="5" fill="#57637C"/>' +
  cut('M18 1H60Q70 1 70 13V101Q70 111 59 111H18Q8 111 8 101V13Q8 1 18 1Z', '#464461', 4) +
  '<circle class="race-red" cx="40" cy="26" r="13"/><circle cx="40" cy="55" r="12" fill="#BC8A45"/><circle class="race-green" cx="40" cy="84" r="13"/>');
const MUD = shape(240, 58, oval(120, 29, 118, 26, '#9E654A') + oval(115, 23, 103, 20, '#BD8055') + oval(63, 16, 27, 5, '#E5B582'));
const SPLAT = shape(100, 75, cut('M43 56Q11 61 17 49Q20 43 33 45Q4 31 13 22Q23 14 45 38Q25 5 39 3Q49 0 56 36Q75 4 86 12Q90 23 64 46Q97 33 98 46Q99 59 71 57Q77 73 61 71Z', '#A56849', 3));
const TUNNEL = shape(190, 140, cut('M3 136V91C3-23 184-23 184 91V136Z', '#9B85CF', 5) +
  '<path d="M24 137V94C24 7 164 7 164 94V137Z" fill="#514472"/>' +
  '<path d="M40 135V98C40 28 148 28 148 98V135Z" fill="#342D54"/>' +
  row(3, (i) => `<g class="race-bulb" style="--race-delay:${i * .3}s"><circle cx="${58 + i * 36}" cy="${i === 1 ? 43 : 57}" r="9"/><path d="M${51 + i * 36} 61h14l9 50h-32z" fill="#FFE2A3" opacity=".23"/></g>`));
const ROPE = shape(180, 38, '<path d="M5 8Q88 55 175 13" fill="none" stroke="#C68B59" stroke-width="8" stroke-linecap="round"/><path d="M5 6Q88 52 175 10" fill="none" stroke="#FFE0A2" stroke-width="3" stroke-dasharray="6 4"/>');
const HOSE = shape(148, 100, '<path d="M10 7C5 134 102 112 125 34" fill="none" stroke="#574768" stroke-width="10" stroke-linecap="round"/><path d="M127 35l10-15" stroke="#FFE188" stroke-width="14" stroke-linecap="round"/>');
const GAUGE = shape(118, 83, cut('M4 79V63A54 54 0 0 1 112 63V79Z', '#FFF3CB', 3) +
  '<path d="M23 61A36 36 0 0 1 95 61" fill="none" stroke="#FFB17C" stroke-width="9"/><path d="M59 25A36 36 0 0 1 95 61" fill="none" stroke="#70CB84" stroke-width="9"/><g class="race-needle"><path d="M59 62V31" stroke="#704D65" stroke-width="6" stroke-linecap="round"/><circle cx="59" cy="62" r="8" fill="#704D65"/></g>');
const MAT = shape(270, 102, cut('M45 4H221L267 85H2Z', '#FC8298', 4) +
  '<path d="M31 36H240L252 60H18ZM72 5H99L87 85H51ZM169 5H196L220 85H184Z" fill="#FFB4AC"/><path d="M5 90H264" stroke="#FFE9C6" stroke-width="8" stroke-dasharray="4 7"/>');
const TABLE = shape(222, 123, cut('M36 49H54L48 121H28ZM168 49H185L195 121H175Z', '#C45059', 3) +
  cut('M31 26H194L219 65H3Z', '#FF776F', 3) + cut('M5 66H218V81H5Z', '#D94C58', 2));
const PLATE = shape(72, 39, oval(36, 22, 34, 16, '#DAAB85') + oval(36, 17, 34, 16, '#FFF6D6') + oval(36, 17, 23, 10, '#FADCAE'));
const HANDLE = shape(72, 58, '<path d="M11 49V25Q11 7 35 7T61 25V49" fill="none" stroke="#D68E40" stroke-width="15"/><path d="M11 46V25Q11 7 35 7T61 25V46" fill="none" stroke="#FFE18B" stroke-width="8"/>');

export async function play(root, { signal, home, finish }) {
  const b = openBoard(root, { signal, home, finish }, 'race', 5);
  b.preload(['race-picnic', 'race-ready', 'race-go', 'race-stop', 'race-ducks', 'race-clear', 'race-mud', 'race-tunnel', 'race-empty', 'race-fill', 'race-finish', 'race-picnic-car']);
  await b.paper(land(0));
  const garage = b.put(GARAGE, { x: 29, y: 16, w: 45, z: 1 });
  const car = b.put(CAR, { x: 51, y: 15, w: 37, z: 4, cls: 'race-car' });
  const move = (el, where, ms) => b.go(el, where, ms).catch(() => {});
  const roll = async (ms) => {
    root.classList.add('race-rolling');
    b.fx('engine', { t: ms / 1000 });
    try {
      if (calm()) { await b.wait(900); return; }
      await b.go(car, { x: 56, y: 16, turn: -3 }, ms * .42);
      b.fx('boing');
      await b.go(car, { x: 47, y: 20, turn: 3 }, ms * .28, 'ease-in-out');
      await b.go(car, { x: 52, y: 15, turn: 0 }, ms * .30);
    } finally { root.classList.remove('race-rolling'); }
  };
  const speak = (id, to, by) => b.speak(id, { to, by, as: id === 'race-fill' ? undefined : 'robot' }); // 차 안 확성기로 들리는 목소리
  const brake = async (x) => {
    b.fx('brake');
    await b.go(car, { x, turn: 12 }, 320);
    await b.go(car, { turn: -5 }, 400);
    await b.go(car, { turn: 0 }, 530);
  };
  const voices = [];

  // 차고 문이 올라가고 차가 길로 나와요.
  await b.turn(0);
  car.classList.add('race-ready');
  await b.tell(['race-picnic', 'race-ready']);
  voices.push((await speak('race-go', car, 0)).voice);
  garage.classList.add('race-open');
  car.classList.remove('race-ready');
  move(garage, { x: 1, fade: true }, 2040);
  b.pop(car);
  await roll(3600);
  await b.star();

  // 빨간불에 차가 멈추고, 막내는 한 번 더 불러요.
  b.clear(car);
  await b.paper(land(1));
  const cross = b.put(CROSS, { x: 70, y: 9, w: 38, z: 1 });
  const light = b.put(LIGHT, { x: 20, y: 22, w: 13, z: 2 });
  const mama = b.put('duck', { x: 76, y: 20, w: 21, z: 3, cls: 'race-mama-duck' });
  const baby = b.put('duck', { x: 90, y: 10, w: 16, z: 5 });
  move(car, { x: 46, y: 14, turn: 0 }, 650);
  await b.turn(1);
  await b.tell('race-ducks');
  await speak('race-stop', light, 1);
  await brake(40);
  move(mama, { x: 71, y: 29 }, 1620);
  await b.hop(baby, { x: 80, y: 18 }, 2, 540);
  await speak('race-stop', baby, 2);
  baby.classList.add('race-backstep');
  await b.hop(baby, { x: 86, y: 27 }, 2, 720);
  const frog = b.put('frog', { x: 33, y: 24, w: 19, z: 3 });
  const flag = b.put(FLAG, { x: 25, y: 31, w: 11, z: 7, turn: -62 });
  await b.tell('race-clear', { from: frog });
  voices.push((await speak('race-go', frog, 3)).voice);
  light.classList.add('race-clear');
  b.pop(frog);
  move(flag, { x: 27, y: 42, turn: 12 }, 600);
  for (const pal of [mama, baby, frog, flag, light, cross]) move(pal, { fade: true }, 600);
  await roll(3600);
  await b.star();

  // 네 번 놀면 두 길을 양쪽에서 한 번씩 만나요.
  b.clear(car);
  await b.paper(land(2));
  const trip = state.plays.race || 0, mud = trip % 2 === 0;
  const x = trip % 4 < 2 ? 78 : 23, other = 100 - x;
  const way = b.put(mud ? MUD : TUNNEL, { x, y: mud ? 9 : 13, w: mud ? 36 : 35, z: 2 });
  b.put(mud ? TUNNEL : MUD, { x: other, y: 23, w: 25, z: 1, cls: 'race-closed' });
  const pal = b.put(mud ? 'pig-face' : 'bat', { x, y: mud ? 25 : 46, w: 22, z: 3, cls: mud ? '' : 'race-bat' });
  await b.turn(4);
  await b.tell(mud ? 'race-mud' : 'race-tunnel');
  voices.push((await speak('race-go', pal, 4)).voice);
  b.pop(pal);
  if (mud) {
    const rope = b.put(ROPE, { x: (x + 50) / 2, y: 21, w: 31, z: 5, turn: x > 50 ? -21 : 21 });
    move(pal, { x: x > 50 ? 86 : 15, y: 18 }, 840);
    b.fx('spring');
    await b.go(car, { x: x > 50 ? 63 : 37, turn: x > 50 ? -14 : 14 }, 720);
    rope.remove();
    const splat = b.put(SPLAT, { x, y: 20, w: 13, z: 6 });
    move(splat, { x: 58, y: 43, w: 26, turn: 50, fade: true }, 850);
    car.classList.add('race-muddy');
    b.fx('squish');
    await b.go(car, { x: 50, y: 17, turn: 0 }, 700);
  } else {
    pal.classList.add('race-wings');
    way.classList.add('race-lit');
    b.fx('tada');
    await b.go(car, { x, w: 24, fade: true }, 1320);
    await b.go(car, { x: 50, w: 37, fade: false, turn: 0 }, 700);
  }
  await roll(3600);
  await b.star();

  // 버스도 꾸벅. 호스를 붙이면 바늘이 뛰어올라요.
  b.clear(car);
  await b.paper(land(3));
  const pump = b.put('fuel-pump', { x: 22, y: 23, w: 20, z: 4 });
  const gauge = b.put(GAUGE, { x: 22, y: 53, w: 21, z: 3 });
  const bus = b.put('bus', { x: 77, y: 18, w: 27, z: 4, flip: true, cls: 'race-bus' });
  await b.turn(5);
  await speak('race-stop', bus, 5);
  b.fx('honk');
  b.pop(bus);
  await brake(49);
  await b.tell('race-empty');
  await speak('race-fill', pump, 6);
  const hose = b.put(HOSE, { x: 32, y: 17, w: 26, z: 5, cls: 'race-hose' });
  b.fx('bubble');
  gauge.classList.add('race-full');
  await b.wait(780);
  b.fx('spring');
  b.shake(car);
  hose.remove();
  await speak('race-go', bus, 7);
  bus.classList.add('race-bus-go');
  move(bus, { x: 86, y: 24, w: 21 }, 840);
  await roll(3600);
  car.classList.remove('race-muddy');
  await b.star();

  // 모모가 손잡이를 당기면 바퀴는 접시, 차는 탁자가 돼요.
  b.clear(car);
  await b.paper(land(4));
  b.put(MAT, { x: 50, y: 6, w: 58, z: 1 });
  await b.go(car, { y: 21, x: 52 }, 650);
  const grip = b.put(HANDLE, { x: 28, y: 31, w: 12, z: 5, turn: -85 });
  const momo = b.put(b.momo.el, { x: 20, y: 21, w: 25, z: 6, cls: 'race-host' });
  await b.tell('race-finish', { from: momo });
  if (b.duo) await b.crew.both();
  await speak('race-go', momo, 'both');
  b.fx('engine');
  move(grip, { x: 21, y: 39, turn: -135, fade: true }, 630);
  move(momo, { x: 22, y: 26, turn: -20 }, 570);
  car.classList.add('race-fold');
  await b.wait(650);
  car.remove();
  const table = b.put(TABLE, { x: 52, y: 17, w: 43, z: 3, cls: 'race-table' });
  const plates = [43, 61].map((x) => b.put(PLATE, { x, y: 29, w: 11, turn: -120, z: 4 }));
  plates.forEach((plate, i) => move(plate, { x: i ? 68 : 36, y: 26, w: 15, turn: 0 }, 700));
  const pizza = b.put('pizza', { x: 52, y: 29, w: 18, z: 5 });
  b.fx('tada');
  await b.hop(pizza, { y: 40 }, 2, 560);
  await b.go(pizza, { y: 33, turn: -11 }, 730);
  const guest = b.put('duck', { x: 85, y: 11, w: 17, z: 6, flip: true, cls: 'race-backstep' });
  await b.hop(guest, { x: 72, y: 11 }, 2, 730);
  await b.voice(voices.find(Boolean), 'mouse', guest, 'race-go');
  await b.tell('race-picnic-car', { from: momo });
  b.spark(table, 18);
  await b.star();
  b.pop(momo);
  await b.go(guest, { x: 75, y: 19, turn: -12 }, 870);
  await b.wait(900);
  b.scene.append(b.momo.el);
  await b.end();
}
