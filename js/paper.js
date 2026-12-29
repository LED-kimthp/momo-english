// 종이 극장의 종이: 오려 낸 모양을 만드는 도구들.
// 빛은 언제나 왼쪽 위에서 듭니다. 그래서 종이의 왼쪽 위 단면은 밝고(cut), 접은 종이는 빛 쪽 면이 더 밝습니다(fold).
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => `#${rgb(a).map((x, i) => Math.round(x + (rgb(b)[i] - x) * t).toString(16).padStart(2, '0')).join('')}`;
export const lite = (c, t = .3) => mix(c, '#ffffff', t);
export const deep = (c, t = .15) => mix(c, '#321B41', t);
export const row = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const r1 = (n) => Math.round(n * 10) / 10;
const pt = (x, y) => `${r1(x)} ${r1(y)}`;

// 두께가 있는 종이 한 장: 밝은 단면을 먼저 깔고, 같은 모양을 조금 밀어 덮습니다
export const cut = (d, c, k = 3, edge = lite(c, .5)) => `<path d="${d}" fill="${edge}"/><path d="${d}" fill="${c}" transform="translate(${r1(k * .7)} ${k})"/>`;
// 가운데가 뚫린 액자 종이 (hole 바깥이 종이)
export const hole = (d, c, k = 5) => `<g fill-rule="evenodd">${cut(`M-200-200H1800V1200H-200z${d}`, c, k)}</g>`;
export const put = (x, y, inner, turn = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${inner}</g>`;
// 같은 장 안에서 겹친 종이끼리의 그림자
export const over = (inner) => `<g filter="url(#paper-lift)">${inner}</g>`;
export const SHADE = '<svg class="shade-kit" width="0" height="0" aria-hidden="true"><filter id="paper-lift" x="-20%" y="-20%" width="150%" height="150%"><feDropShadow dx="4" dy="7" stdDeviation="6" flood-color="#321B41" flood-opacity=".3"/></filter></svg>';

// turn만큼 돌린 종이에서, 왼쪽(-1)이나 오른쪽(1) 면이 받는 빛
const sunny = (c, turn, side) => {
  const a = turn * Math.PI / 180, lit = (-Math.cos(a) - Math.sin(a)) * side * -.7071 * -1;
  return lit > 0 ? lite(c, lit * .24) : deep(c, -lit * .13);
};
// 가운데를 접은 나뭇잎. 아래 끝이 (x, y), 길이 l, 폭 w
export function leaf(x, y, turn, l, w, c) {
  const half = (s) => `<path d="M0 0C${pt(s * w * .62, -l * .16)} ${pt(s * w * .66, -l * .62)} ${pt(0, -l)}z" fill="${sunny(c, turn, s)}"/>`;
  return put(x, y, half(-1) + half(1), turn);
}
// 갈라진 큰 잎(몬스테라)
export function monstera(x, y, turn, l, w, c, n = 5) {
  const wide = (t) => w * .5 * Math.sin(Math.PI * Math.min(1, t * .86 + .16)) ** .72;
  const half = (s) => {
    let d = `M0 0C${pt(s * w * .2, l * .1)} ${pt(s * wide(.02), l * .06)} ${pt(s * wide(.06), -l * .04)}`;
    for (let i = 0; i < n; i++) {
      const a = .06 + i * .86 / n, b = a + .86 / n, m = (a + b) / 2;
      d += `Q${pt(s * wide(m) * 1.14, -l * (m + .02))} ${pt(s * wide(b) * .96, -l * (b + .015))}`;
      if (i < n - 1) d += `Q${pt(s * wide(b) * .7, -l * (b - .035))} ${pt(s * wide(b) * .34, -l * (b - .06))}Q${pt(s * wide(b) * .74, -l * (b - .01))} ${pt(s * wide(b) * .98, -l * (b + .05))}`;
    }
    return `<path d="${d}L0 ${r1(-l)}z" fill="${sunny(c, turn, s)}"/>`;
  };
  return put(x, y, half(-1) + half(1), turn);
}
// 야자 잎: 휘어진 줄기를 따라 접은 잎이 늘어섭니다
export function frond(x, y, turn, l, w, c, n = 11) {
  const side = (s) => {
    let d = '';
    for (let i = 0; i < n; i++) {
      const t = .1 + i * .88 / n, bx = l * t * t * .16, by = -l * t, long = w * Math.sin(Math.PI * (t * .8 + .16)) ** .7, up = long * .5;
      d += `M${pt(bx, by + l * .03)}Q${pt(bx + s * long * .5, by - up * .1)} ${pt(bx + s * long, by - up)}Q${pt(bx + s * long * .42, by - up * .72)} ${pt(bx, by - l * .035)}z`;
    }
    return `<path d="${d}" fill="${sunny(c, turn, s)}"/>`;
  };
  return put(x, y, `${side(-1)}${side(1)}<path d="M0 0Q0 ${r1(-l * .55)} ${pt(l * .16, -l)}" fill="none" stroke="${deep(c, .2)}" stroke-width="${r1(l * .018)}" stroke-linecap="round"/>`, turn);
}
// 한 뿌리에서 부채처럼 펼쳐진 잎 무더기 (from도에서 to도까지 n장)
export const burst = (x, y, from, to, n, l, w, c, seed = 1) => row(n, (i) => {
  const k = ((i * 7 + seed * 3) % 5) / 5, turn = from + (to - from) * (i + .5) / n;
  return leaf(x, y, r1(turn), l * (.74 + k * .34), w * (.86 + k * .26), i % 2 ? c : lite(c, .1));
});
// 가장자리를 방울 거품처럼 오린 구멍 (1600×1000 자리). 둥근 네모를 따라 거품이 고르게 늘어섭니다.
// wide() 안에서 늘어나도 거품이 찌그러지지 않게, 지금 화면 비율로 미리 셈해 둡니다
export function foam(x0, y0, x1, y1, size, seed = 1) {
  const k = 1600 / 1000 / (innerWidth / innerHeight), w = (x1 - x0) / k, l = y1 - y0, r = Math.min(w, l) * .34, arc = Math.PI * r / 2;
  const run = [[w - 2 * r, (t) => [r + t, 0]], [arc, (t) => [w - r + Math.sin(t / r) * r, r - Math.cos(t / r) * r]], [l - 2 * r, (t) => [w, r + t]], [arc, (t) => [w - r + Math.cos(t / r) * r, l - r + Math.sin(t / r) * r]],
    [w - 2 * r, (t) => [w - r - t, l]], [arc, (t) => [r - Math.sin(t / r) * r, l - r + Math.cos(t / r) * r]], [l - 2 * r, (t) => [0, l - r - t]], [arc, (t) => [r - Math.cos(t / r) * r, r - Math.sin(t / r) * r]]];
  const all = run.reduce((sum, [long]) => sum + long, 0), n = Math.max(12, Math.round(all / size));
  const p = Array.from({ length: n }, (_, i) => { let d = (i + .5 + .2 * Math.sin(i * 2.3 + seed)) * all / n; for (const [long, f] of run) { if (d <= long) return f(d); d -= long; } return [r, 0]; });
  const spot = ([x, y]) => pt(x0 + x * k, y0 + y);
  return `M${spot(p[0])}${p.map((q, i) => { const e = p[(i + 1) % n], d = Math.hypot(e[0] - q[0], e[1] - q[1]) * .56; return `A${r1(d * k)} ${r1(d)} 0 0 1 ${spot(e)}`; }).join('')}z`;
}
// 가위로 오린 구름 세 가지
const CLOUD = [
  'M-96 40C-128 40-138 4-108-8C-112-44-66-58-44-38C-30-84 40-88 56-44C84-62 122-40 114-8C142 2 134 40 104 40z',
  'M-78 34C-108 36-114 0-84-8C-80-40-38-46-22-26C-2-62 58-52 62-16C92-24 112 32 78 34z',
  'M-130 36C-156 34-154 2-126-2C-122-30-84-34-70-14C-56-50-2-56 14-24C36-46 78-34 78-6C104-16 132 4 122 24C120 34 110 36 100 36z',
];
export const cloud = (x, y, s, k = 0, c = '#FFFFFF', edge = '#FFFFFF') => put(x, y, cut(CLOUD[k], c, 4, edge), 0, s);
// 접은 살이 달린 해
export const sun = (x, y, r, c = '#FCD53F', n = 18) => put(x, y, `${over(row(n, (i) => { const a = i * 360 / n, w = r1(r * .19), far = r1(-r * (i % 2 ? 1.34 : 1.58)); return put(0, 0, `<path d="M0 ${far}L${-w} ${r1(-r * .9)}H0z" fill="${sunny('#FFB92E', a, -1)}"/><path d="M0 ${far}L${w} ${r1(-r * .9)}H0z" fill="${sunny('#FFB92E', a, 1)}"/>`, a); }))}${over(`<circle r="${r}" fill="${lite(c, .55)}"/><circle cx="2" cy="4" r="${r - 2}" fill="${c}"/>`)}`);
// 반으로 접은 나무
const TREE = {
  round: [-150, 'M0-20C-64-22-72-140 0-150', 'M0-20C64-22 72-140 0-150'],
  tall: [-210, 'M0-20C-52-30-46-150 0-210', 'M0-20C52-30 46-150 0-210'],
  fir: [-190, 'M0-24H-62L-30-80H-48L-22-130H-34L0-190', 'M0-24H62L30-80H48L22-130H34L0-190'],
};
export const tree = (x, y, s, k, c) => put(x, y, `<path d="M-7 0L-5-60H5L7 0z" fill="#9B5B3A"/><path d="M0 0V-60H5L7 0z" fill="#7F452B"/><path d="${TREE[k][1]}z" fill="${lite(c, .2)}"/><path d="${TREE[k][2]}z" fill="${c}"/>`, 0, s);
// 두 겹으로 오린 꽃
const petals = (n, r, w) => { let d = ''; for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n, b = a + Math.PI / n * 2, p = (t, q) => pt(Math.sin(t) * q, -Math.cos(t) * q); d += `${i ? '' : `M${p(a, r * .5)}`}C${p(a + .02, r * w)} ${p(b - .02, r * w)} ${p(b, r * .5)}`; } return `${d}z`; };
export const flower = (x, y, s, c, heart = '#FCD53F', n = 6) => put(x, y, `${cut(petals(n, 30, 1.5), c, 2)}<path d="${petals(n, 15, 1.5)}" fill="${deep(heart, .14)}" transform="translate(2 3)"/><path d="${petals(n, 15, 1.5)}" fill="${heart}"/>`, (x * 7) % 40, s);
export const stem = (x, y, l, c = '#1E8E54') => `<path d="M${x} ${y}q${r1(l * .08)} ${r1(l * .5)} 0 ${l}" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round"/>${leaf(x + 2, y + l * .8, 48, l * .44, l * .24, c)}${leaf(x, y + l * .7, -52, l * .38, l * .22, c)}`;
// 칼집을 내어 세운 풀
export const tuft = (x, y, s, c) => put(x, y, `<path d="M-15 0Q-18-26-28-40Q-6-26-5 0z" fill="${lite(c, .16)}"/><path d="M-7 0Q-4-38 5-58Q11-32 7 0z" fill="${lite(c, .3)}"/><path d="M5 0Q10-24 27-34Q17-16 16 0z" fill="${c}"/>`, 0, s);
// 종이새: 날개(wing)만 따로 접혔다 펴집니다
export const bird = (c, wing) => `<path d="M-46 4L-20-8Q4-20 26-8L44-14L30 4Q12 22-14 14z" fill="${c}"/><path d="M44-14L56-9L36-3z" fill="#FF822D"/><circle cx="33" cy="-9" r="2.600" fill="#321B41"/><g class="flap"><path d="M12-4L-30-58L-14-2z" fill="${lite(wing, .3)}"/><path d="M12-4L-30-58L-34-14L-14-2z" fill="${wing}"/></g>`;
// 줄에 매단 삼각 깃발. 줄은 (0,y0)에서 가운데가 dip만큼 처집니다
export function bunting(w, y0, dip, n, colors, size = 34, y1 = y0) {
  const y = (t) => y0 + (y1 - y0) * t + 4 * dip * t * (1 - t);
  return `<path d="M0 ${y0}Q${w / 2} ${r1((y0 + y1) / 2 + dip * 2)} ${w} ${y1}" fill="none" stroke="#fff" stroke-width="5" stroke-opacity=".9"/>${row(n, (i) => { const t = (i + .5) / n, a = Math.atan(((y1 - y0) + 4 * dip * (1 - 2 * t)) / w) * 57.3, c = colors[i % colors.length]; return put(r1(t * w), r1(y(t)), `<path d="M${-size} 0H0V${size * 1.9}z" fill="${lite(c, .2)}"/><path d="M0 0H${size}L0 ${size * 1.9}z" fill="${c}"/>`, r1(a)); })}`;
}
// 주름 잡은 종이 막
export const pleats = (x, y, w, h, n, c) => row(n, (i) => `<path d="M${r1(x + i * w / n)} ${y}h${r1(w / n / 2 + .6)}v${h}h${r1(-w / n / 2 - .6)}z" fill="${lite(c, .2)}"/><path d="M${r1(x + (i + .5) * w / n)} ${y}h${r1(w / n / 2 + .6)}v${h}h${r1(-w / n / 2 - .6)}z" fill="${deep(c, .06)}"/>`);
// 물결무늬로 오린 아래 단 (위는 곧은 선)
export const scallop = (w, y, n, r, x = 0) => `M${x} ${y - 400}H${x + w}V${y}${row(n, (i) => `Q${r1(x + w - (i + .5) * w / n)} ${y + r * 2} ${r1(x + w - (i + 1) * w / n)} ${y}`)}z`;

// 한 장(ply): 같은 높이에 떠 있는 종이들. 그림자는 안쪽 svg에 있어 움직여도 다시 그리지 않습니다
export const ply = (cls, inner) => `<div class="ply ${cls}"><svg width="100%" height="100%">${inner}</svg></div>`;
// 화면 너비에 맞춰 늘어나는 땅과 액자 (가로 1600, 세로 1000 기준)
export const wide = (inner) => `<svg viewBox="0 0 1600 1000" preserveAspectRatio="none" width="100%" height="100%" overflow="visible">${inner}</svg>`;
// 모서리나 가장자리에 붙는 무리. 모양은 늘어나지 않습니다
const SPOT = { l: 'xMin', c: 'xMid', r: 'xMax', t: 'YMin', m: 'YMid', b: 'YMax' };
export function at(spot, w, hgt, box, inner, fit = 'meet') {
  const [v, s] = spot, x = s === 'l' ? 0 : s === 'r' ? 100 - w : (100 - w) / 2, y = v === 't' ? 0 : v === 'b' ? 100 - hgt : (100 - hgt) / 2;
  return `<svg x="${x}%" y="${y}%" width="${w}%" height="${hgt}%" viewBox="0 0 ${box[0]} ${box[1]}" preserveAspectRatio="${fit === 'none' ? fit : `${SPOT[s]}${SPOT[v]} ${fit}`}" overflow="visible">${inner}</svg>`;
}
