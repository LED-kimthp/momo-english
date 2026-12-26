// 놀이방마다 다른 배경 장식. 글자와 그림이 잘 보이도록 방 색과 비슷한 색만 씁니다.
// top은 위쪽에, floor는 바닥에 붙습니다.
import { h } from './ui.js';

const row = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const leaf = (x, y, r, s, c) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 0C46-34 60-104 0-190C-60-104-46-34 0 0z" fill="${c}"/><path d="M0-14V-150" stroke="#fff" stroke-opacity=".22" stroke-width="6" stroke-linecap="round"/></g>`;
const flag = (x, y, c, r) => `<path d="M${x - 34} ${y}h68l-34 66z" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`;
const cloud = (x, y, s, o) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity="${o}"><circle cx="0" cy="0" r="44"/><circle cx="54" cy="-26" r="54"/><circle cx="112" cy="-2" r="42"/><rect x="-44" y="0" width="198" height="44" rx="22"/></g>`;
const daisy = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0v34" stroke="#1E8E54" stroke-width="7" stroke-linecap="round"/>${row(5, (i) => `<circle cx="${(Math.cos(i * 1.257) * 13).toFixed(1)}" cy="${(Math.sin(i * 1.257) * 13).toFixed(1)}" r="10" fill="${c}"/>`)}<circle r="8" fill="#FCD53F"/></g>`;
const pine = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-9" y="-20" width="18" height="40" rx="6" fill="#8A5A3C"/><circle cx="0" cy="-66" r="52" fill="#23A05D"/><circle cx="-30" cy="-44" r="34" fill="#23A05D"/><circle cx="32" cy="-42" r="36" fill="#1C8C50"/></g>`;
const sun = (x, y, r) => `<g transform="translate(${x} ${y})"><circle r="${r * 1.5}" fill="#FCD53F" opacity=".25"/><circle r="${r}" fill="#FCD53F"/></g>`;

const FLAGS = ['#56D6B6', '#2DB292', '#74E0C5'];
const TOP = {
  say: `${cloud(300, 210, 1.1, .22)}${cloud(1180, 150, .9, .22)}
    ${leaf(-20, -30, 150, 1.5, '#2F8FDB')}${leaf(90, -50, 172, 1.25, '#3C9DE6')}${leaf(-40, 120, 118, 1.2, '#2682CC')}
    ${leaf(1620, -30, 210, 1.5, '#2F8FDB')}${leaf(1510, -50, 188, 1.25, '#3C9DE6')}${leaf(1640, 120, 242, 1.2, '#2682CC')}`,
  talk: `<path d="M-20 26Q400 190 800 70T1620 26" fill="none" stroke="#2DAE8F" stroke-width="7"/>
    ${row(15, (i) => { const t = (i + .5) / 15, x = -20 + t * 1640; const y = 26 + (t < .5 ? 4 * t * (1 - 2 * t) * 210 + 2 * t * 44 : 44 * (2 - 2 * t) + 4 * (t - .5) * (2 - 2 * t) * -28); return flag(x, y, FLAGS[i % 3], (t < .5 ? 14 - t * 50 : 4 - (t - .5) * 16)); })}`,
  feed: `${row(8, (i) => row(3, (j) => `<circle cx="${100 + i * 200 + (j % 2) * 100}" cy="${90 + j * 130}" r="15" fill="#fff" opacity=".3"/>`))}
    ${row(16, (i) => `<path d="M${i * 100} 0h100v62a50 50 0 0 1-100 0z" fill="${i % 2 ? '#FFC9DC' : '#FF94BB'}"/>`)}`,
  pop: `${sun(1400, 160, 84)}${cloud(160, 250, 1.2, .95)}${cloud(980, 330, .9, .8)}${cloud(560, 150, .7, .7)}`,
  home: `${sun(1330, 170, 78)}${cloud(110, 170, 1.25, 1)}${cloud(1010, 130, .85, .85)}${cloud(520, 250, .7, .7)}`,
};
const FLOOR = {
  say: `<ellipse cx="800" cy="120" rx="760" ry="92" fill="#4AA5EA"/><ellipse cx="800" cy="120" rx="600" ry="66" fill="#5DB4F4"/>
    ${row(9, (i) => `<path d="M${40 + i * 190} 250q10-52-14-78q34 14 30 78q6-60 40-74q-22 28-16 74z" fill="#1F75BB"/>`)}`,
  talk: `<ellipse cx="800" cy="112" rx="700" ry="96" fill="#1C9378"/><ellipse cx="800" cy="112" rx="560" ry="72" fill="#35B797"/><ellipse cx="800" cy="112" rx="400" ry="48" fill="#4CCBAB"/>`,
  feed: `${row(16, (i) => row(3, (j) => ((i + j) % 2 ? '' : `<rect x="${i * 100}" y="${j * 90}" width="100" height="90" fill="#F28DB1"/>`)))}<rect width="1600" height="14" fill="#CF5A87"/>`,
  pop: `<path d="M0 150C260 40 520 60 800 120s560 20 800-50v230H0z" fill="#8FE0A8"/><path d="M0 210C300 130 620 150 900 180s500 10 700-30v150H0z" fill="#58CF8C"/>${daisy(180, 210, 1, '#fff')}${daisy(700, 200, .8, '#FF87B7')}${daisy(1380, 196, 1, '#fff')}`,
};
const svg = (cls, w, hgt, inner, fit) => (inner ? `<svg class="${cls}" viewBox="0 0 ${w} ${hgt}" preserveAspectRatio="${fit}" aria-hidden="true">${inner}</svg>` : '');

export const HOME_LAND = `<svg class="hills" viewBox="0 0 1600 620" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 200C240 60 520 70 820 140s560 60 780-60v540H0z" fill="#7ADFA3"/>
  <path d="M0 330C320 200 700 230 1010 270s430 10 590-50v400H0z" fill="#58CF8C"/>
  <path d="M0 470C360 390 720 410 1020 430s430 0 580-30v220H0z" fill="#2FB46C"/></svg>
  <svg class="garden" viewBox="0 0 1600 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  ${daisy(70, 200, 1.1, '#fff')}${daisy(420, 244, .9, '#FF87B7')}${daisy(600, 210, .8, '#fff')}${daisy(980, 250, 1, '#FCD53F')}${daisy(1230, 214, .8, '#fff')}${daisy(1530, 236, 1.1, '#FF87B7')}</svg>
  <svg class="woods" viewBox="0 0 1600 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${pine(90, 230, .9)}${pine(210, 258, .65)}${pine(1500, 214, 1)}${pine(1390, 246, .62)}</svg>`;

export function scenery(name) {
  return h('div', { class: `back deco ${name}`, 'aria-hidden': 'true', html:
    svg('deco-top', 1600, 520, TOP[name], 'xMidYMin slice') + (name === 'home' ? HOME_LAND : svg('deco-floor', 1600, 250, FLOOR[name], 'none')) });
}
