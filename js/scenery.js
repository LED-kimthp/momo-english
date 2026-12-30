// 놀이방마다 다른 무대. 종이를 겹겹이 세운 작은 극장입니다: 뒤로 갈수록 밝고, 가운데는 비워 둡니다.
// 장(ply)은 뒤에서 앞으로 쌓이고, 저마다 아주 천천히 흔들립니다. 색은 방 색에서 가져옵니다.
import { h } from './ui.js';
import { SHADE, at, bird, bunting, burst, cloud, cut, deep, flower, foam, frond, hole, leaf, lite, mix, monstera, over, ply, put, row, scallop, stem, sun, tree, tuft, wide } from './paper.js';

const critter = (cls, w, hgt, inner) => `<div class="critter ${cls}"><svg viewBox="0 0 ${w} ${hgt}" overflow="visible">${inner}</svg></div>`;
const birdie = (cls, c, wing) => critter(`birdie ${cls}`, 120, 90, put(60, 56, bird(c, wing)));
// 눕힌 화면에서는 모모가 위쪽에 서므로 바닥을 올려 발이 땅에 닿게 합니다
const wider = () => innerWidth > innerHeight;
const lift = (y, inner) => `<g transform="translate(0 ${y})">${inner}</g>`;
const beam = '<svg class="beam" viewBox="0 0 100 100" preserveAspectRatio="none"><linearGradient id="beam-fade" x1="0" y1="0" x2=".75" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".26"/><stop offset=".85" stop-color="#fff" stop-opacity="0"/></linearGradient><path d="M-6-6H7L52 106H20zM12-6H17L78 106H64zM25-6H40L128 106H96z" fill="url(#beam-fade)"/></svg>'; // 왼쪽 위에서 드는 빛

const ROOM = {
  // 마을: 해가 떠오르는 언덕. 하늘도 해를 둘러싼 종이 테입니다
  home: () => [
    ply('sky-rings', `${at('tl', 100, 100, [1000, 1000], row(4, (i) => `<circle cx="150" cy="120" r="${1500 - i * 330}" fill="${['#8EDBF5', '#A3E3F8', '#BCECFB', '#D8F5FD'][i]}" ${i ? 'filter="url(#paper-lift)"' : ''}/>`))}`),
    beam,
    ply('drift-a', at('tl', 60, 40, [1000, 500], sun(130, 118, 118))),
    ply('far drift-b', at('tr', 60, 60, [1000, 600], `${over(cloud(810, 250, 1.15, 0))}${over(cloud(330, 318, .8, 1, '#F1FBFF'))}`) + at('tl', 40, 60, [640, 600], over(cloud(330, 420, .72, 2, '#F1FBFF')))),
    ply('drift-a', wide(`${cut('M-100 560C120 470 330 440 560 520S1010 600 1230 500S1560 430 1700 470V1100H-100z', '#A6E8B4', 6)}`)),
    ply('drift-b', wide(cut('M-100 700C160 560 420 560 700 640S1210 700 1420 600S1640 560 1700 570V1100H-100z', '#6FD58F', 7))
      + at('bl', 50, 52, [900, 560], `${tree(48, 250, .8, 'tall', '#2FB56D')}${tree(116, 262, .62, 'round', '#25A35F')}`) + at('br', 50, 52, [900, 560], `${tree(850, 222, .86, 'fir', '#2FB56D')}${tree(778, 240, .64, 'tall', '#25A35F')}`)),
    ply('', wide(cut('M-100 860C200 740 520 760 830 800S1340 830 1700 730V1100H-100z', '#3FC078', 8)) + at('bl', 60, 30, [1000, 300], `${tuft(330, 250, 1, '#2BA765')}`) + at('br', 60, 30, [1000, 300], tuft(560, 262, 1.1, '#2BA765'))),
    ply('near', wide(cut('M-100 985C140 930 330 965 560 970S1080 990 1290 955S1600 930 1700 950V1100H-100z', '#23A35F', 8))
      + at('bl', 60, 22, [1000, 240], `${stem(66, 150, 90)}${flower(66, 142, 1, '#FFFFFF')}${stem(420, 186, 60)}${flower(420, 180, .8, '#FF87B7')}`) + at('br', 60, 22, [1000, 240], `${stem(950, 140, 100)}${flower(950, 132, 1.1, '#FF87B7')}${stem(610, 184, 60)}${flower(610, 178, .8, '#FFFFFF')}`)),
    birdie('b1', '#FFFFFF', '#CFE9F7'),
  ],
  // 따라 말해요: 앵무새가 사는 숲속 빈터. 멀리 있는 잎일수록 길고 밝습니다
  say: () => [
    ply('', wide('<rect x="-200" y="-200" width="2000" height="1400" fill="#C4E8FF"/>') + at('tl', 100, 100, [1000, 1000], '<circle cx="360" cy="300" r="620" fill="#D8F1FF"/><circle cx="360" cy="300" r="380" fill="#EEFAFF"/>')),
    birdie('b1', '#FF87B7', '#F2559B'),
    ply('drift-a', at('tl', 50, 62, [700, 620], burst(-40, -20, 96, 186, 7, 560, 170, '#9AD3FB')) + at('tr', 50, 62, [700, 620], burst(740, -20, -96, -186, 7, 560, 170, '#9AD3FB', 2))
      + at('bl', 44, 60, [620, 600], burst(-60, 560, -8, 88, 7, 430, 130, '#9AD3FB', 3)) + at('br', 44, 60, [620, 600], burst(680, 560, 8, -88, 7, 430, 130, '#9AD3FB', 1))),
    ply('', `${wide(lift(wider() ? -168 : 0, cut('M-100 738C200 696 520 712 820 718S1400 700 1700 732V1400H-100z', '#C9EDA0', 7)))}${at('tl', 46, 58, [640, 580], `${over(burst(-50, -30, 100, 178, 6, 440, 150, '#63B7F4', 4))}${over(frond(-40, 200, 84, 400, 130, '#4BA6EA'))}`)}${at('tr', 46, 58, [640, 580], `${over(burst(690, -30, -100, -178, 6, 440, 150, '#63B7F4', 2))}${over(frond(680, 200, -84, 400, 130, '#4BA6EA'))}`)}
      ${over(wide(cut('M-100 946C240 916 520 930 800 934S1380 920 1700 946V1100H-100z', '#A5DD7C', 8)))}${at('bl', 40, 44, [600, 480], over(burst(-50, 470, 0, 76, 5, 300, 110, '#4BA6EA', 2)))}${at('br', 40, 44, [600, 480], over(burst(650, 470, 0, -76, 5, 300, 110, '#4BA6EA', 4)))}`),
    beam,
    ply('sway-l corner', at('tl', 100, 100, [600, 540], `${over(monstera(-40, -10, 128, 340, 270, '#23A565'))}${over(leaf(150, -60, 158, 300, 130, '#1B8F56'))}${over(leaf(-40, 150, 112, 250, 116, '#2FBC79'))}${over(monstera(60, -70, 146, 270, 220, '#38C983', 4))}`)),
    ply('sway-r corner', at('tr', 100, 100, [600, 540], `${over(leaf(640, 130, -112, 280, 126, '#2FBC79'))}${over(monstera(640, -20, -130, 330, 260, '#1B8F56'))}${over(monstera(500, -70, -160, 260, 210, '#23A565', 4))}${over(leaf(620, -60, -146, 260, 120, '#38C983'))}`)),
    ply('near', at('bl', 40, 36, [600, 420], `${over(leaf(40, 440, 34, 230, 100, '#1B8F56'))}${over(leaf(-10, 430, 12, 280, 120, '#2FBC79'))}${over(leaf(90, 450, 58, 190, 88, '#23A565'))}${over(flower(92, 366, 1.25, '#FF87B7'))}`)
      + at('br', 40, 36, [600, 420], `${over(leaf(560, 440, -34, 220, 100, '#23A565'))}${over(leaf(612, 430, -10, 290, 122, '#1B8F56'))}${over(leaf(520, 450, -60, 180, 86, '#2FBC79'))}${over(flower(520, 372, 1.1, '#FCD53F', '#FF822D'))}`)),
  ],
  // 묻고 답해요: 막이 오른 인형극 무대
  talk: () => [
    ply('', wide('<rect x="-200" y="-200" width="2000" height="1400" fill="#C4F4E6"/>') + at('tl', 100, 100, [1000, 1000], '<circle cx="360" cy="280" r="380" fill="#E4FCF5"/>')),
    ply('drift-a', wide(hole('M190 700V330C190 60 480-40 800-40S1410 60 1410 330V700z', '#8FE6D0', 6))),
    ply('', wide(lift(wider() ? -114 : -70, cut('M-100 650H1700V1400H-100z', '#5FD6BA', 8))) + `<svg viewBox="0 0 1600 1000" preserveAspectRatio="none" width="100%" height="100%">${over('<ellipse cx="800" cy="850" rx="690" ry="128" fill="#F3FFFB"/><ellipse cx="803" cy="856" rx="688" ry="126" fill="#7FE3CB"/>')}<ellipse cx="803" cy="856" rx="560" ry="96" fill="#A4EEDB"/></svg>`),
    ply('far', at('tc', 72, 40, [1200, 400], over(put(0, 0, bunting(1200, 120, 60, 13, ['#FFFFFF', '#FCD53F', '#FF9CBD', '#8FD0FB'], 27))))),
    critter('hang h1', 100, 300, over(`<path d="M50-200V190" stroke="#fff" stroke-width="4"/>${put(50, 212, star(44, '#FCD53F'))}`)),
    critter('hang h2', 100, 300, over(`<path d="M50-200V150" stroke="#fff" stroke-width="4"/>${put(62, 196, moon('#FCD53F'))}`)),
    beam,
    ply('sway-l drape', at('ml', 100, 100, [300, 1000], drape(), 'none')),
    ply('sway-r drape', at('mr', 100, 100, [300, 1000], put(300, 0, `<g transform="scale(-1 1)">${drape()}</g>`), 'none')),
    ply('near', wide(cut(scallop(2000, 86, 15, 15, -200), '#2DB897', 6))),
  ],
  // 냠냠 먹여요: 창으로 햇빛이 드는 소풍 부엌
  feed: () => [
    ply('', wide('<rect x="-200" y="-200" width="2000" height="1400" fill="#FFC9DB"/>') + at('tl', 100, 100, [1000, 1000], '<circle cx="330" cy="260" r="640" fill="#FFD7E5"/><circle cx="330" cy="260" r="400" fill="#FFE7EF"/>')),
    ply('', wide(cut(`M-100 1100V500${row(30, (i) => `Q${-70 + i * 60} 474 ${-40 + i * 60} 500`)}V1100z`, '#FFB3CC', 4))),
    ply('drift-a', at('tl', 42, 62, [700, 680], windowPane())),
    critter('hang lamp', 160, 300, over(`<path d="M80-200V120" stroke="#fff" stroke-width="4"/><path d="M58 206a22 22 0 0 0 44 0z" fill="#FFF3C4"/><path d="M64 118H96L150 206H10z" fill="${lite('#FCD53F', .35)}"/><path d="M80 118H96L150 206H80z" fill="#FCC72F"/><path d="M66 104H94V120H66z" fill="#fff"/>`)),
    beam,
    ply('', wide(gingham())),
    ply('near drift-b', wide(awning())),
  ],
  // 풍선 팡팡: 바람 부는 풍선 언덕
  pop: () => [
    ply('sky-rings', at('tl', 100, 100, [1000, 1000], row(4, (i) => `<circle cx="150" cy="110" r="${1560 - i * 350}" fill="${['#A9E3FB', '#BFECFD', '#D3F3FE', '#E9FAFF'][i]}" ${i ? 'filter="url(#paper-lift)"' : ''}/>`))),
    beam,
    ply('', at('tl', 60, 40, [1000, 500], sun(130, 118, 104))),
    ply('far drift-b', at('tr', 60, 60, [1000, 600], `${over(cloud(840, 330, 1.05, 0))}${over(cloud(430, 210, .7, 1, '#F4FCFF'))}`) + at('ml', 40, 60, [640, 600], over(cloud(250, 260, .8, 2)))),
    critter('ship', 200, 300, over(ship())),
    ply('drift-a', wide(cut('M-100 800C160 700 470 690 760 760S1300 800 1700 690V1100H-100z', '#A6E8B4', 7)) + at('br', 50, 40, [900, 420], `${tree(300, 246, .5, 'round', '#5CCB87')}${tree(352, 250, .42, 'tall', '#4DBE7A')}`)),
    ply('', wide(cut('M-100 890C260 800 610 830 900 860S1410 870 1700 800V1100H-100z', '#6FD58F', 8))),
    ply('near', wide(cut('M-100 975C240 930 520 950 800 962S1340 955 1700 925V1100H-100z', '#3FC078', 8))
      + at('bc', 60, 24, [1000, 260], `${stem(330, 170, 70)}${flower(330, 162, .9, '#FFFFFF')}${stem(690, 176, 64)}${flower(690, 168, .8, '#FF87B7')}${tuft(500, 236, .8, '#2BA765')}`)),
  ],
  // 스티커 나라: 하늘, 산, 찻길, 풀밭, 연못. 스티커가 처음 놓이는 자리와 맞췄습니다
  stickers: () => [
    ply('sky-rings', at('tl', 100, 100, [1000, 1000], row(4, (i) => `<circle cx="120" cy="90" r="${1500 - i * 330}" fill="${['#93DDF6', '#A9E5F9', '#C2EEFC', '#DCF7FE'][i]}" ${i ? 'filter="url(#paper-lift)"' : ''}/>`))),
    beam,
    ply('', at('tl', 60, 40, [1000, 500], sun(130, 118, 104))),
    ply('far drift-b', at('tl', 60, 50, [1000, 520], over(cloud(520, 330, .8, 2))) + at('tr', 60, 50, [1000, 520], over(cloud(700, 190, 1, 0)))),
    ply('drift-a', wide(cut('M-100 560L120 380L250 460L420 300L600 470L720 410L900 540L1090 350L1270 480L1400 400L1700 560V1100H-100z', '#9FD9EE', 6))),
    ply('', wide(cut('M-100 540C200 440 460 450 760 510S1340 540 1700 440V1100H-100z', '#A6E8B4', 7)) + at('mr', 50, 60, [900, 620], `${tree(800, 300, .7, 'fir', '#5CCB87')}${tree(730, 312, .54, 'tall', '#4DBE7A')}`)),
    ply('', wide(`${cut('M-100 640C280 560 620 570 900 600S1430 620 1700 560V1100H-100z', '#6FD58F', 8)}<path d="M-100 700C280 630 640 640 920 664S1430 690 1700 630" fill="none" stroke="#fff" stroke-width="66"/><path d="M-100 703C280 633 640 643 920 667S1430 693 1700 633" fill="none" stroke="#F6D9A0" stroke-width="58"/><path d="M-100 703C280 633 640 643 920 667S1430 693 1700 633" fill="none" stroke="#fff" stroke-width="7" stroke-dasharray="44 34"/>`)),
    ply('near', wide(`${cut('M-100 800C240 730 600 760 860 780S1390 800 1700 730V1100H-100z', '#3FC078', 8)}`) + at('bc', 70, 30, [1100, 340], over(`${cut('M330 190C300 110 480 70 620 96S850 130 838 210S640 300 500 282S350 262 330 190z', '#7FD4F2', 5, '#FFFFFF')}<path d="M440 170q30-14 62 0M600 220q36-16 74 0" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/>`))
      + at('bl', 40, 30, [660, 340], `${stem(80, 190, 90)}${flower(80, 182, 1, '#FFFFFF')}${tuft(250, 290, 1, '#2BA765')}`) + at('br', 40, 30, [660, 340], `${stem(590, 180, 90)}${flower(590, 172, 1, '#FF87B7')}${tuft(430, 300, 1, '#2BA765')}`)),
    birdie('b1', '#FFFFFF', '#CFE9F7'),
  ],
  // 방울 톡톡: 빛이 드는 물속. 가운데에는 거울처럼 비친 아이들이 들어옵니다
  splash: () => [
    ply('', wide('<rect x="-200" y="-200" width="2000" height="1400" fill="#C9F3FA"/>') + at('tl', 100, 100, [1000, 1000], '<circle cx="380" cy="300" r="400" fill="#E9FCFF"/>')),
    beam,
    ply('far', at('bc', 100, 60, [1600, 700], reef())),
    critter('fishy f1', 130, 80, fish('#FF822D', '#FCD53F')),
    critter('fishy f2', 130, 80, fish('#FF87B7', '#FFFFFF')),
    ply('drift-a', wide(hole(foam(190, 110, 1410, 880, 205), '#A9D0FB', 6))),
    ply('drift-b', wide(hole(foam(96, 58, 1504, 925, 225, 2), '#8EA0F2', 6))
      + at('bl', 46, 60, [500, 640], over(`${weed(120, 640, 380, '#8D65C5', 1)}${weed(210, 650, 260, '#A483DA', -1)}`)) + at('br', 46, 60, [500, 640], over(`${weed(400, 640, 400, '#8D65C5', -1)}${weed(300, 650, 240, '#A483DA', 1)}`))),
    ply('sway-b', at('bl', 46, 46, [520, 460], `${over(coral(100, 470, 1.25, '#FF6F91'))}${over(shell(236, 420, 1, '#FCD53F'))}`) + at('br', 46, 46, [520, 460], `${over(coral(420, 470, 1.35, '#FF9A3D'))}${over(shell(280, 424, .85, '#FF87B7'))}`)),
    ply('near', wide(cut('M-100 962C200 910 420 950 700 966S1300 950 1700 920V1100H-100z', '#6F7FE0', 8)) + at('tl', 40, 40, [600, 420], over(wave())) + at('tr', 40, 40, [600, 420], put(600, 0, `<g transform="scale(-1 1)">${over(wave())}</g>`))),
    critter('bubbles', 300, 500, `${ball(60, 420, 26)}${ball(180, 300, 18)}${ball(110, 120, 34)}${ball(240, 40, 14)}`),
  ],
};

// 무대 소품 ---------------------------------------------------------------------
export function star(r, c) {
  return row(5, (i) => put(0, 0, `<path d="M0 0V${-r}L${(-r * .3).toFixed(1)} ${(-r * .4).toFixed(1)}z" fill="${lite(c, i > 2 || !i ? .45 : .1)}"/><path d="M0 0V${-r}L${(r * .3).toFixed(1)} ${(-r * .4).toFixed(1)}z" fill="${i > 2 ? lite(c, .15) : deep(c, .1)}"/>`, i * 72));
}
function moon(c) { return `<path d="M14-44C-22-40-34 18 2 38C-46 40-64-36-14-50C-4-52 6-50 14-44z" fill="${lite(c, .5)}" transform="translate(-2 -3)"/><path d="M14-44C-22-40-34 18 2 38C-46 40-64-36-14-50C-4-52 6-50 14-44z" fill="${c}"/>`; }
// 옆으로 걷어 묶은 막
function drape() {
  const n = 5, tones = ['#1FA383', '#3CC9A7', '#27B090', '#4FD6B7', '#22A889'];
  const edge = (t) => `C${190 * t + 20} 260 ${120 * t} 430 ${44 * t} 560`;
  return `${over(row(n, (i) => { const t = 1 - i / n; return `<path d="M-60-40H${250 * t + 10}${edge(t)}L-60 580z" fill="${tones[i]}"/>`; }))}${over(row(4, (i) => `<path d="M-60 560L${40 - i * 12} 556C${120 - i * 30} 700 ${120 - i * 28} 860 ${104 - i * 26} 1060H-60z" fill="${tones[(i + 1) % n]}"/>`))}${over(`<path d="M-60 540L70 548Q84 566 66 584L-60 590z" fill="#FFE27A"/><path d="M-60 545L70 552Q80 568 64 580L-60 588z" fill="#FCD53F"/>`)}`;
}
// 격자무늬 식탁보: 종이띠를 엮었습니다
function gingham() {
  const w = 90, top = 668, n = 20;
  const cells = row(n, (i) => row(4, (j) => { const a = i % 2, b = j % 2; return a || b ? `<rect x="${-100 + i * w}" y="${top + 34 + j * 84}" width="${w + .5}" height="84.500" fill="${a && b ? '#F58CB0' : '#FFB9D0'}"/>` : ''; }));
  return `${cut(`M-100 ${top}H1700V1100H-100z`, '#FFE9F0', 5, '#FFFFFF')}${cells}<path d="M-100 ${top + 5}H1700V${top + 34}${row(30, (i) => `Q${1700 - i * 60 - 30} ${top + 58} ${1700 - (i + 1) * 60} ${top + 34}`)}z" fill="#CF5A87" opacity=".22" transform="translate(4 8)"/><path d="M-100 ${top + 5}H1700V${top + 34}${row(30, (i) => `Q${1700 - i * 60 - 30} ${top + 58} ${1700 - (i + 1) * 60} ${top + 34}`)}z" fill="#fff"/>${row(30, (i) => `<circle cx="${1670 - i * 60}" cy="${top + 32}" r="5" fill="#FF9CBD"/>`)}`;
}
function awning() {
  const n = 16, w = 1800 / n;
  return row(n, (i) => { const x = -100 + i * w; return `<path d="M${x} -60H${x + w + .5}V86Q${x + w / 2} 130 ${x} 86z" fill="${i % 2 ? '#FFC9DA' : '#FF9CBD'}"/>`; });
}
function windowPane() {
  const drape = `<path d="M-168-150H-20C-30-70-70-20-120 20L-168 24z" fill="#FFE4ED"/>${row(3, (i) => `<path d="M${-150 + i * 42}-150h20C${-150 + i * 34} -70 ${-160 + i * 20} -20 ${-160 + i * 10} 14h-8C${-170 + i * 22} -30 ${-160 + i * 36} -90 ${-150 + i * 42}-150z" fill="#FF9CBD"/>`)}`;
  return put(330, 330, `${over('<rect x="-190" y="-170" width="380" height="340" rx="20" fill="#fff"/>')}<path d="M-164-144H164V136H-164z" fill="#A9E3FB"/><path d="M-164-144H30A194 194 0 0 1-164 50z" fill="#D3F3FE"/>${over('<path d="M-164 60C-90 0-20 20 40 44S130 40 164 16V136H-164z" fill="#A6E8B4"/>')}${over('<path d="M-164 100C-60 60 60 90 164 66V136H-164z" fill="#58CF8C"/>')}${over(cloud(70, -50, .46, 0))}${over('<path d="M-7-160H7V140H-7zM-170-22H170V-8H-170z" fill="#fff"/>')}${over(drape)}${over(`<g transform="scale(-1 1)">${drape}</g>`)}${over('<path d="M-214 144H214V170H-214z" fill="#fff"/><path d="M-210 150H214V170H-210z" fill="#FFD9E5"/>')}${over(`${stem(96, 60, 60)}<path d="M66 104H130L122 146H74z" fill="#FF9A5C"/><path d="M98 104H130L122 146H98z" fill="#EE7F3C"/>`)}${over(flower(96, 54, .8, '#FF6F91'))}`);
}
function ship() {
  const tones = ['#F8312F', '#FF822D', '#FCD53F', '#FFFFFF', '#FCD53F', '#FF822D', '#F8312F'];
  return `${row(7, (i) => { const a = -90 + i * 180 / 7, b = a + 180 / 7, x = (t) => 100 + 84 * Math.sin(t * Math.PI / 180); return `<path d="M100 10Q${(x(a) * 1.16 - 16).toFixed(1)} 90 ${(100 + (x(a) - 100) * .28).toFixed(1)} 196H${(100 + (x(b) - 100) * .28).toFixed(1)}Q${(x(b) * 1.16 - 16).toFixed(1)} 90 100 10z" fill="${i < 3 ? lite(tones[i], .22) : i > 3 ? deep(tones[i], .06) : tones[i]}"/>`; })}<path d="M80 198L84 236M120 198L116 236" stroke="#9B5B3A" stroke-width="4"/><path d="M78 234H122L116 268H84z" fill="#C98B5B"/><path d="M100 234H122L116 268H100z" fill="#A86B40"/>`;
}
function fish(c, fin) { return `<path d="M20 40C44 6 92 8 116 40C92 72 44 74 20 40z" fill="${c}"/><path d="M20 40C44 6 92 8 116 40z" fill="${lite(c, .25)}"/><path d="M26 40L2 16Q10 40 2 64z" fill="${fin}"/><path d="M66 16L84 0L88 20z" fill="${fin}"/><path d="M58 28C70 32 70 50 58 54" stroke="${fin}" stroke-width="6" fill="none"/><circle cx="96" cy="34" r="6" fill="#fff"/><circle cx="97" cy="34" r="3.500" fill="#321B41"/>`; }
function reef() { return `${over(burst(470, 640, -34, 30, 5, 260, 74, '#A6E6F2', 2))}${over(burst(1130, 640, -30, 36, 5, 300, 80, '#A6E6F2', 4))}${over('<path d="M200 700C330 560 480 600 620 640S900 660 1010 610S1300 560 1420 700z" fill="#97DDEE"/>')}`; }
function weed(x, y, l, c, s) { return put(x, y, row(5, (i) => { const t = .18 + i * .17; return `${leaf(0, -l * t, 38 * s, l * .3, l * .14, c)}${leaf(0, -l * (t + .07), -40 * s, l * .28, l * .13, lite(c, .1))}`; }) + `<path d="M0 0Q${14 * s} ${-l * .5} 0 ${-l}" stroke="${deep(c, .12)}" stroke-width="9" fill="none" stroke-linecap="round"/>`); }
function coral(x, y, s, c) { return put(x, y, `<path d="M-14 0C-12-60-70-70-74-128Q-64-146-52-128C-50-96-22-92-14-76C-14-120-34-150-22-196Q-8-212 4-196C8-150 0-130 12-92C22-104 48-112 50-150Q62-168 74-150C74-104 40-86 22-52C16-34 18-18 18 0z" fill="${lite(c, .4)}"/><path d="M-12 3C-10-57-68-67-71-124Q-64-140-54-124C-50-92-20-88-11-70C-11-116-31-146-19-190Q-8-206 2-190C6-146-2-126 14-86C26-100 51-108 53-144Q62-160 72-144C71-100 40-82 24-49C18-31 20-15 20 3z" fill="${c}"/>`, 0, s); }
function shell(x, y, s, c) { return put(x, y, `${row(7, (i) => { const a = -78 + i * 26; return `<path d="M0 0L${(Math.sin((a - 13) * Math.PI / 180) * 70).toFixed(1)} ${(-Math.cos((a - 13) * Math.PI / 180) * 66).toFixed(1)}Q${(Math.sin(a * Math.PI / 180) * 88).toFixed(1)} ${(-Math.cos(a * Math.PI / 180) * 84).toFixed(1)} ${(Math.sin((a + 13) * Math.PI / 180) * 70).toFixed(1)} ${(-Math.cos((a + 13) * Math.PI / 180) * 66).toFixed(1)}z" fill="${i % 2 ? lite(c, .42) : c}"/>`; })}<path d="M-20 4Q0-14 20 4L12 14H-12z" fill="${deep(c, .12)}"/>`, 0, s); }
function wave() { return `<path d="M-40-40H560C520 40 440 20 400 70C350 30 290 60 250 110C190 70 130 110 100 170C40 150 0 210-40 250z" fill="${lite('#6F7FE0', .5)}"/><path d="M-44-46H556C516 34 436 14 396 64C346 24 286 54 246 104C186 64 126 104 96 164C36 144-4 204-44 244z" fill="#6F7FE0"/>`; }
function ball(x, y, r) { return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".5"/><circle cx="${x + 2}" cy="${y + 3}" r="${r - 3}" fill="#A5E3F7" opacity=".6"/><path d="M${x - r * .55} ${y}A${r * .6} ${r * .6} 0 0 1 ${x} ${y - r * .58}" stroke="#fff" stroke-width="${r * .18}" stroke-linecap="round" fill="none"/>`; }

// 마을의 작은 극장들 ----------------------------------------------------------------
// face: 앞면(지붕과 벽, 가운데가 뚫려 있음), set: 안에 세운 작은 무대. 그 사이에서 막(leaf)이 걷힙니다
const WALL = 'M8 288V138C8 84 50 44 100 44S192 84 192 138V288z', DOORWAY = 'M26 276V142C26 98 58 68 100 68S174 98 174 142V276z';
const front = (c, trim, wall = WALL) => `${`<g fill-rule="evenodd">${cut(`${wall}${DOORWAY}`, c, 3)}</g>`}<path d="M26 276V142C26 98 58 68 100 68S174 98 174 142V276" fill="none" stroke="${trim}" stroke-width="7"/><path d="M4 284H196L190 300H10z" fill="${lite(c, .45)}"/><path d="M4 287H196L190 300H10z" fill="${deep(c, .1)}"/>`;
const FACE = {
  say: () => `${over(burst(100, 74, -74, 74, 7, 74, 34, '#2FBC79', 2))}${over(burst(100, 84, -50, 50, 4, 66, 34, '#1B8F56', 1))}${front('#2E8FE0', '#A9DBFD')}${over(flower(44, 74, .62, '#FF87B7'))}${over(flower(152, 70, .5, '#FCD53F', '#FF822D'))}`,
  talk: () => `${front('#1FA383', '#C4F4E6', 'M10 288V96H190V288z')}${over(row(8, (i) => { const x = -2 + i * 25.5, n = x + 25.5; return `<path d="M100 14Q${100 + (x - 100) * .42} 60 ${x} 92Q${x + 12.750} 112 ${n} 92Q${100 + (n - 100) * .42} 60 100 14z" fill="${i % 2 ? '#3CC9A7' : '#E9FDF7'}"/>`; }))}<path d="M100 18V-14" stroke="#9B5B3A" stroke-width="4" stroke-linecap="round"/><path d="M101-14L134-4L101 8z" fill="#FF6F91"/><path d="M101 8L134-4L101-3z" fill="#E4527A"/>`,
  feed: () => `<path d="M138 60V12H162V60z" fill="#FFFFFF"/><path d="M150 12H162V60H150z" fill="#FFD0E0"/>${over(`<path d="M100 12L-4 76H204z" fill="${lite('#F0608F', .28)}"/><path d="M100 12L204 76H100z" fill="#E4527F"/>`)}${front('#F0608F', '#FFE7EF', 'M10 288V70H190V288z')}${over(row(7, (i) => `<path d="M${2 + i * 28} 72h28.400v20q-14 18-28 0z" fill="${i % 2 ? '#FFFFFF' : '#FF9CBD'}"/>`))}`,
  pop: () => `${over(`${put(44, 52, balloon('#F8312F'), -16)}${put(158, 44, balloon('#1E9BF0'), 14)}`)}${front('#FFBE2E', '#FFF3C4')}${over(put(100, 50, cut(CAP, '#FFFFFF', 3, '#FFFFFF')))}`,
  splash: () => `${front('#8D65C5', '#E4D6FA')}${over(put(100, 82, row(9, (i) => put(0, 0, `<path d="M0 0L-13-60Q0-82 13-60z" fill="${i % 2 ? '#FFD9E6' : '#FF87B7'}"/>`, -72 + i * 18))))}${over(`<circle cx="100" cy="80" r="11" fill="#fff"/><circle cx="101" cy="82" r="9" fill="#FCE4F0"/>`)}${ball(24, 62, 12)}${ball(176, 50, 9)}${ball(186, 78, 6)}`,
};
const pin = (x, y, r, c) => put(x, y, star(r, c)); // 종이 별 하나
Object.assign(FACE, {
  // 해가 떠오르는 집
  day: () => `${over(put(100, 50, `${row(11, (i) => put(0, 0, '<path d="M0 0L-10-74Q0-88 10-74z" fill="' + (i % 2 ? '#FF822D' : '#FFC23E') + '"/>', -80 + i * 16))}<circle r="44" fill="#FFE27A"/>`))}${front('#FF9B54', '#FFF0D2')}${over(`<path d="M100 8L-2 78L14 92L100 34L186 92L202 78z" fill="${lite('#D9552B', .1)}"/><path d="M100 8L202 78L186 92L100 34z" fill="#C2451F"/>`)}`,
  // 바둑판 깃발과 신호등
  race: () => `${front('#F8443F', '#FFE3DF')}${over(`<path d="M4 30H196V62H4z" fill="#FFFFFF"/>${row(12, (i) => row(2, (j) => ((i + j) % 2 ? '' : `<rect x="${4 + i * 16}" y="${30 + j * 16}" width="16" height="16" fill="#3B2B52"/>`)))}`)}${over(`<rect x="66" y="-18" width="68" height="30" rx="15" fill="#4A3A63"/><circle cx="82" cy="-3" r="8" fill="#FF6F6A"/><circle cx="100" cy="-3" r="8" fill="#FCD53F"/><circle cx="118" cy="-3" r="8" fill="#4FD37F"/>`)}`,
  // 초승달이 뜬 밤 지붕
  hide: () => `${front('#5A5FC0', '#D9DBFF')}${over(put(100, 34, '<path d="M14-44A46 46 0 1 0 40 26A38 38 0 1 1 14-44z" fill="#FCD53F"/>', 12))}${over(pin(30, 70, 15, '#FFF3C4') + pin(172, 62, 18, '#FFF3C4') + pin(158, 20, 10, '#FFF3C4'))}`,
  // 마술 모자
  magic: () => `${over(pin(34, 34, 20, '#FCD53F') + pin(170, 26, 15, '#FF9CC5') + pin(178, 70, 11, '#FCD53F'))}${front('#8E62D9', '#EBDDFF')}${over(`<path d="M58 44L50-30Q100-44 150-30L142 44z" fill="#4A2F7A"/><path d="M100-40Q126-38 150-30L142 44H100z" fill="#3B2466"/><path d="M57 34L55 14Q100 4 145 14L143 34Q100 24 57 34z" fill="#FF6FA8"/><path d="M22 46Q100 20 178 46Q174 62 100 58Q26 62 22 46z" fill="#5A3A90"/>`)}`,
  // 뿔 달린 괴물 입
  make: () => `${over('<path d="M34 66Q8 40 18-2Q44 16 66 50z" fill="#FFF0D2"/><path d="M166 66Q192 40 182-2Q156 16 134 50z" fill="#F5DDB0"/>')}${front('#22B39A', '#FFFFFF')}${over('<circle cx="74" cy="42" r="23" fill="#FFFFFF"/><circle cx="126" cy="42" r="23" fill="#FFFFFF"/><circle cx="79" cy="46" r="11" fill="#3B2B52"/><circle cx="121" cy="46" r="11" fill="#3B2B52"/><circle cx="75" cy="42" r="4" fill="#fff"/><circle cx="117" cy="42" r="4" fill="#fff"/>')}${over(row(5, (i) => `<path d="M${46 + i * 22} ${[108, 82, 74, 82, 108][i]}l10 22l11-${[24, 24, 22, 20, 18][i]}z" fill="#FFFFFF"/>`))}`,
  // 줄무늬 차양을 친 가게
  shop: () => `${front('#3AA0E8', '#E2F3FF', 'M10 288V70H190V288z')}${over(row(8, (i) => `<path d="M${10 + i * 22.500} 26h22.500L${-6 + (i + 1) * 26.500} 84q-13 18-26.500 0z" fill="${i % 2 ? '#FFFFFF' : '#FF6F61'}"/>`))}${over('<circle cx="100" cy="8" r="25" fill="#FCD53F"/><circle cx="102" cy="10" r="18" fill="#FFE99A"/>')}${over(pin(101, 10, 12, '#FFB02E'))}`,
  // 전구가 빙 둘러 켜진 춤 무대
  moves: () => `${front('#EE4F92', '#FFE0EE')}${over(row(9, (i) => { const a = (-160 + i * 17.500) * Math.PI / 180; return `<circle cx="${(100 + Math.cos(a) * 84).toFixed(1)}" cy="${(138 + Math.sin(a) * 84).toFixed(1)}" r="9" fill="${i % 2 ? '#FFFFFF' : '#FFE27A'}"/>`; }))}${over('<path d="M84 34V-14L132-24V22" fill="none" stroke="#5B2A86" stroke-width="7"/><ellipse cx="74" cy="36" rx="14" ry="10" fill="#5B2A86" transform="rotate(-18 74 36)"/><ellipse cx="122" cy="25" rx="14" ry="10" fill="#5B2A86" transform="rotate(-18 122 25)"/>')}`,
  // 뚜껑이 열린 선물 상자
  wish: () => `${front('#12A5B8', '#D6F8FC', 'M10 288V84H190V288z')}${over('<path d="M-4 58H204V92H-4z" fill="#FFD23F"/><path d="M100 58H204V92H100z" fill="#F7BE2B"/><path d="M86 58H114V92H86z" fill="#F8443F"/>')}${over('<path d="M100 56C70 6 30 6 34 34C38 56 78 56 100 56z" fill="#FF6A63"/><path d="M100 56C130 6 170 6 166 34C162 56 122 56 100 56z" fill="#F8443F"/><circle cx="100" cy="52" r="13" fill="#FFD9D6"/>')}`,
  // 건반이 걸린 음악당
  band: () => `${front('#F26B3A', '#FFE6D9')}${over(`<path d="M6 34H194V84H6z" fill="#FFFFFF"/>${row(8, (i) => `<path d="M${6 + i * 23.5} 34V84" stroke="#D9CBE4" stroke-width="2"/>`)}${row(7, (i) => (i === 2 || i === 6 ? '' : `<rect x="${22 + i * 23.5}" y="34" width="14" height="30" rx="2" fill="#3B2B52"/>`))}`)}${over('<path d="M84 22V-22L128-32V12" fill="none" stroke="#4A3A63" stroke-width="7" stroke-linejoin="round"/><ellipse cx="74" cy="24" rx="13" ry="9" fill="#4A3A63"/><ellipse cx="118" cy="14" rx="13" ry="9" fill="#4A3A63"/>')}`,
  // 사자 갈기를 두른 동굴
  lion: () => `${over(row(13, (i) => put(100, 116, '<path d="M0-70Q-20-100 0-128Q20-100 0-70z" fill="' + (i % 2 ? '#C9682B' : '#E58A3A') + '"/>', -96 + i * 16)))}${front('#F4B24A', '#FFF0CF')}${over('<path d="M60 44Q74 34 88 44M112 44Q126 34 140 44" fill="none" stroke="#5B3323" stroke-width="7" stroke-linecap="round"/><path d="M88 58H112L100 72z" fill="#7A3F2A"/>')}`,
  // 등불이 켜진 그림자 극장
  guess: () => `${front('#3F3A6B', '#FFD98A')}${over('<circle cx="100" cy="30" r="40" fill="#FFE7A8"/><circle cx="100" cy="30" r="29" fill="#FFF6DA"/>')}<path d="M82 52V26L78-2Q90 4 92 18H108Q110 4 122-2L118 26V52z" fill="#3F3A6B"/>`,
});
const CAP = 'M-82 26C-104 24-104-2-82-4C-84-30-50-36-40-18C-30-46 14-50 24-24C40-44 74-34 70-10C96-14 104 22 80 26z';
const balloon = (c) => `<path d="M0 0C-24-14-30-34-26-50C-22-68 22-68 26-50C30-34 24-14 0 0z" fill="${lite(c, .2)}"/><path d="M0 0C10-20 10-50 0-63C14-64 24-60 26-50C30-34 24-14 0 0z" fill="${c}"/>`;
const SET = {
  say: () => `<rect width="140" height="210" fill="#CDECFF"/><circle cx="30" cy="34" r="54" fill="#EEFAFF"/>${over(burst(-10, 0, 100, 178, 5, 92, 34, '#83C8FA'))}${over(burst(152, 4, -100, -178, 5, 88, 34, '#83C8FA', 2))}${over(cut('M-10 176C40 160 100 164 150 172V220H-10z', '#A5DD7C', 3))}${over(leaf(8, 214, 10, 66, 26, '#23A565') + leaf(134, 216, -14, 74, 28, '#1B8F56'))}`,
  talk: () => `<rect width="140" height="210" fill="#C9F5E8"/><circle cx="34" cy="40" r="62" fill="#EBFDF8"/>${over(cut('M-10 160H150V220H-10z', '#7FE3CB', 3))}<ellipse cx="70" cy="186" rx="60" ry="14" fill="#B5F2E2"/>`,
  feed: () => `<rect width="140" height="210" fill="#FFD7E5"/><circle cx="34" cy="40" r="62" fill="#FFECF3"/>${over(`<rect x="-6" y="158" width="152" height="60" fill="#fff"/>${row(8, (i) => row(3, (j) => (i % 2 || j % 2 ? `<rect x="${-6 + i * 20}" y="${166 + j * 18}" width="20" height="18" fill="${i % 2 && j % 2 ? '#F27BA3' : '#FFB4CD'}"/>` : '')))}`)}`,
  pop: () => `<rect width="140" height="210" fill="#B4E7FC"/><circle cx="24" cy="30" r="70" fill="#D6F4FE"/><circle cx="24" cy="30" r="40" fill="#F1FCFF"/>${over(cloud(112, 66, .3, 0))}${over(cut('M-10 166C30 146 84 158 150 150V220H-10z', '#8FE0A8', 3))}${over(cut('M-10 190C40 172 100 186 150 178V220H-10z', '#58CF8C', 3))}`,
  splash: () => `<rect width="140" height="210" fill="#BDEFF8"/><circle cx="30" cy="40" r="62" fill="#E6FBFF"/>${over(weed(18, 210, 120, '#8D65C5', 1) + weed(126, 212, 100, '#A483DA', -1))}${over(cut('M-10 184C40 172 100 180 150 176V220H-10z', '#8EA0F2', 3))}${over(shell(104, 188, .24, '#FCD53F'))}${ball(48, 46, 11)}${ball(92, 28, 7)}${ball(100, 74, 14)}`,
};
Object.assign(SET, {
  day: () => `<rect width="140" height="210" fill="#FFF0C2"/><circle cx="30" cy="40" r="62" fill="#FFF8DF"/>${over(cut('M-10 150H150V220H-10z', '#FFC98A', 3))}<ellipse cx="70" cy="184" rx="58" ry="14" fill="#FFE3B8"/>`,
  race: () => `<rect width="140" height="210" fill="#BFE9FF"/><circle cx="30" cy="34" r="50" fill="#E9F8FF"/>${over(cut('M-10 130C30 112 90 118 150 126V220H-10z', '#7ED99A', 3))}<path d="M46 122H94L150 214H-10z" fill="#6B6784"/><path d="M67 128h6l2 16h-10zM64 154h12l3 22H61z" fill="#FFFFFF"/>`,
  hide: () => `<rect width="140" height="210" fill="#373C8C"/><circle cx="36" cy="40" r="60" fill="#474DA6"/>${over(pin(34, 40, 9, '#FFE99A') + pin(100, 26, 7, '#FFE99A') + pin(116, 70, 6, '#FFE99A'))}${over(cut('M-10 168C40 156 100 160 150 170V220H-10z', '#6C74D6', 3))}`,
  magic: () => `<rect width="140" height="210" fill="#C9B4F7"/><path d="M70-10L-20 210H160z" fill="#E4D8FC"/>${over(pin(26, 46, 9, '#FCD53F') + pin(112, 38, 8, '#FFFFFF') + pin(120, 96, 7, '#FCD53F'))}${over(cut('M-10 172H150V220H-10z', '#F4B65F', 3))}`,
  make: () => `<rect width="140" height="210" fill="#FFD9B0"/><circle cx="30" cy="40" r="62" fill="#FFECD6"/>${over(cut('M-10 166C40 150 100 156 150 168V220H-10z', '#FF9F7A', 3))}`,
  shop: () => `<rect width="140" height="210" fill="#FFF3D6"/>${row(3, (i) => `<rect x="-4" y="${44 + i * 36}" width="148" height="7" fill="#E8B77A"/>${row(4, (j) => `<rect x="${8 + j * 34}" y="${26 + i * 36}" width="${18 + (i + j) % 2 * 5}" height="18" rx="4" fill="${['#FF9CBD', '#8EDBF5', '#A6E8B4', '#FCD53F'][(i + j) % 4]}"/>`)}`)}${over(cut('M-10 166H150V220H-10z', '#58B4F5', 3))}`,
  moves: () => `<rect width="140" height="210" fill="#5D3FA3"/><path d="M24-10L-30 214H70z" fill="#8463CC"/><path d="M116-10L72 214H172z" fill="#8463CC"/>${over(cut('M-10 172H150V220H-10z', '#FF9CC5', 3))}`,
  wish: () => `<rect width="140" height="210" fill="#C9F4FA"/><circle cx="34" cy="40" r="62" fill="#EBFCFF"/>${over(pin(30, 48, 10, '#FCD53F') + pin(112, 36, 8, '#FF87B7') + pin(118, 84, 7, '#FFFFFF'))}${over(cut('M-10 168C40 154 100 158 150 168V220H-10z', '#8FE0A8', 3))}`,
  band: () => `<rect width="140" height="210" fill="#FFE1D1"/><path d="M70-10L-20 210H160z" fill="#FFF0E6"/>${over(cut('M-10 170H150V220H-10z', '#D9713F', 3))}`,
  lion: () => `<rect width="140" height="210" fill="#39427E"/><circle cx="104" cy="42" r="24" fill="#FFF0B8"/>${over(pin(30, 40, 7, '#FFE99A') + pin(58, 22, 5, '#FFE99A'))}${over(cut('M-10 160C40 146 100 150 150 162V220H-10z', '#5F9A6B', 3))}`,
  guess: () => `<rect width="140" height="210" fill="#4B457C"/><rect x="8" y="24" width="124" height="150" rx="10" fill="#FFE7A8"/><circle cx="70" cy="100" r="54" fill="#FFF6DA"/>${over(cut('M-10 172H150V220H-10z', '#322D58', 3))}`,
});
export const doorFace = (name) => `<svg viewBox="0 0 200 300">${FACE[name]?.() || ''}</svg>`;
export const doorSet = (name) => `<svg viewBox="0 0 140 210" preserveAspectRatio="xMidYMax slice">${SET[name]?.() || ''}</svg>`;
// 시작 단추: 극장 입장권
export const ticket = (c = '#FF822D') => `<svg class="ticket" viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">${cut('M10 0H290Q300 0 300 10V34A16 16 0 0 0 300 66V90Q300 100 290 100H10Q0 100 0 90V66A16 16 0 0 0 0 34V10Q0 0 10 0z', c, 2)}<path d="M88 10V92" stroke="#fff" stroke-width="3" stroke-dasharray="7 7" vector-effect="non-scaling-stroke"/><path class="print" d="M10 0H290Q300 0 300 10V34A16 16 0 0 0 300 66V90Q300 100 290 100H10Q0 100 0 90V66A16 16 0 0 0 0 34V10Q0 0 10 0z" vector-effect="non-scaling-stroke"/></svg>`;
export const book = `<svg class="pages" viewBox="0 0 220 70" aria-hidden="true">${cut('M6 14Q58-6 110 14Q162-6 214 14V60Q162 42 110 62Q58 42 6 60z', '#F8312F', 2)}<path d="M14 10Q62-10 110 10V56Q62 36 14 52z" fill="#FFFFFF"/><path d="M206 10Q158-10 110 10V56Q158 36 206 52z" fill="#E6F3FA"/></svg>`;
// 선물 뒤에서 한 겹씩 피어나는 종이 꽃장식
const RINGS = [[480, 28, '#FFDD63'], [344, 24, '#FF8DB2'], [292, 24, '#FFC3D8'], [226, 20, '#FFFFFF']];
export const rosette = () => h('div', { class: 'burst-bg', 'aria-hidden': 'true', html: SHADE + RINGS.map(([r, n, c]) => {
  const x = (r * Math.sin(Math.PI / n)).toFixed(1), y = (-r * .94).toFixed(1), side = (s, f) => `<path d="M0 0L${s * x} ${y}Q0 ${(-r * 1.09).toFixed(1)} 0 ${(-r * 1.015).toFixed(1)}z" fill="${f}"/>`;
  return `<svg viewBox="-500 -500 1000 1000">${over(row(n, (i) => put(0, 0, side(-1, lite(c, .22)) + side(1, r === 226 ? '#FFF1F6' : c), i * 360 / n)))}</svg>`;
}).join('') });

export function scenery(name) {
  return h('div', { class: `back deco in-${name}`, 'aria-hidden': 'true', html: `${SHADE}${(ROOM[name] || ROOM.home)().join('')}` });
}
