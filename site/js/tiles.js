// The mosaics. Each one is a grid of coloured cells, grown from a fixed seed so it looks the same on every visit.
// A cell is a colour plus an optional sign: o ring, O ring with dot, s square, S square with dot, x cross, d dot.
let seed = 20261223;
const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = a => a[rnd() * a.length | 0];
const BLUES = ['#0061fe', '#0061fe', '#0a7dff', '#0a7dff', '#0b85fb', '#3d9bfd', '#3d9bfd', '#05a9ff', '#05a9ff', '#2fb4f3', '#a3ccfd', '#a3ccfd', '#b4d3fb', '#1a6fe8'];
const WARM = ['#ff8a5c', '#ffd34f', '#ffd34f', '#f49ae0', '#9b7bf4', '#43d9b4', '#d5f25e'];
const cell = warm => (rnd() < warm ? pick(WARM) : pick(BLUES)) + (rnd() < .7 ? pick(['o', 'o', 'O', 'S', 'S', 'x', 'x', 'd']) : '');
/** deep(c, r) says how far inside the shape a cell is: 1 or more is solid, 0 to 1 is a ragged edge, below 0 is empty. */
const sheet = (cols, rows, deep, warm = .06) => ({
  x: Array.from({ length: cols + 1 }, (_, i) => i), y: Array.from({ length: rows + 1 }, (_, i) => i),
  cells: Array.from({ length: cols * rows }, (_, i) => rnd() < deep(i % cols, i / cols | 0) ? cell(warm) : null),
});
/** Lengths that wander a little from one row to the next. */
const wander = (n, lo, hi) => { let v = (lo + hi) / 2; return Array.from({ length: n }, () => (v = Math.max(lo, Math.min(hi, v + (rnd() - .5) * 2.6)))); };

const drop = [20, 17, 17.6, 15, 13.5, 9.5, 10], corner = flip => (c, r) => drop[flip ? 6 - c : c] - r;
const ring = (cols, rows, [t, ri, b, l]) => { const T = wander(cols, ...t), B = wander(cols, ...b), L = wander(rows, ...l), R = wander(rows, ...ri); return (c, r) => Math.max(T[c] - r, B[c] - (rows - 1 - r), L[r] - c, R[r] - (cols - 1 - c)); };
const wide = innerWidth >= 1200;

export default {
  moreL: sheet(7, 20, corner(false), .02),
  moreR: sheet(7, 20, corner(true), .07),
  focus: sheet(37, 37, ring(37, 37, wide ? [[9, 11], [5, 7], [4.4, 6.4], [5.4, 7.2]] : [[9, 11], [5, 7], [4, 6], [5, 7]])),
  strip: sheet(wide ? 53 : 42, 6, () => 1, .05),
  frame: sheet(70, 23, ring(70, 23, [[1.6, 2.4], [2.2, 3.6], [1.5, 2.6], [2.2, 3.6]]), .05),
  infra: sheet(30, 31, (c, r) => r > 28 ? (c < 27 || rnd() < .5 ? 1 : 0) : c < 2 ? (r > 9 ? 1 : r / 14 + (c ? 0 : .2)) : 0, .05),
};
