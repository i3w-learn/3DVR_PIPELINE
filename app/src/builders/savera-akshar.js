/**
 * The letters of "Sight words" (savera.js), as children learn to write them: a and g with one storey, a t with a small foot, a capital I with bars, so that it is
 * never taken for an l. Each letter is a few strokes of a round brush, told as lines and arcs; from the same strokes come the print on the board and on the cards
 * (`Chhapa`: a picture of distances, sharp at every size) and the big letters that can be touched (`thos`: solid ones). (akshar: letter.) Registers nothing.
 *
 * One em is 1: a small letter is 0.5 high, a tall one 0.75, a tail hangs down 0.25.
 */
export const BRUSH = 0.092, SMALL = 0.5, TALL = 0.75, TAIL = 0.25;
const D = Math.PI / 180, arc = (cx, cy, rx, ry, a, b) => { const n = Math.max(4, Math.ceil(Math.abs(b - a) / 11)); return Array.from({ length: n + 1 }, (_, i) => { const q = (a + ((b - a) * i) / n) * D; return [cx + rx * Math.cos(q), cy + ry * Math.sin(q)]; }); }, ring = (cx) => arc(cx, 0.25, 0.19, 0.208, 90, 450);
const X = 0.456, B = 0.044, T = 0.708, H = 0.74, stem = (x, a = X, b = B) => [[x, a], [x, b]], arch = (x, r) => [[x, B], [x, 0.27], ...arc(x + r, 0.272, r, 0.184, 180, 0), [x + 2 * r, B]];
/** Every letter: how wide, and its strokes (a point alone is a dot). */
export const LETTERS = {
  a: [0.55, [ring(0.255), stem(0.445)]], b: [0.55, [stem(0.10, H), ring(0.29)]], c: [0.47, [arc(0.255, 0.25, 0.19, 0.208, 48, 312)]], d: [0.55, [ring(0.255), stem(0.445, H)]],
  e: [0.52, [[[0.072, 0.262], [0.438, 0.262], ...arc(0.255, 0.25, 0.187, 0.208, 6, 312)]]], f: [0.36, [[[0.325, 0.69], ...arc(0.265, 0.60, 0.115, 0.105, 78, 180), [0.15, B]], [[0.045, X], [0.29, X]]]],
  g: [0.55, [ring(0.255), [[0.445, X], [0.445, -0.07], ...arc(0.265, -0.07, 0.18, 0.136, 0, -148)]]], h: [0.54, [stem(0.10, H), arch(0.10, 0.172)]], i: [0.21, [stem(0.105), [[0.105, 0.655]]]], j: [0.27, [[[0.16, X], [0.16, -0.08], ...arc(0.055, -0.08, 0.105, 0.126, 0, -112)], [[0.16, 0.655]]]],
  k: [0.48, [stem(0.10, H), [[0.385, X], [0.105, 0.19]], [[0.205, 0.285], [0.405, B]]]], l: [0.21, [stem(0.105, H)]], m: [0.78, [stem(0.10), arch(0.10, 0.145), arch(0.39, 0.145)]], n: [0.54, [stem(0.10), arch(0.10, 0.172)]], o: [0.52, [ring(0.26)]], p: [0.55, [stem(0.10, X, -0.206), ring(0.29)]],
  r: [0.37, [stem(0.10), [[0.10, 0.27], ...arc(0.262, 0.272, 0.162, 0.184, 180, 62)]]], s: [0.43, [[...arc(0.213, 0.353, 0.136, 0.103, 38, 270), ...arc(0.213, 0.147, 0.144, 0.103, 90, -142)]]], t: [0.37, [[[0.155, 0.645], [0.155, 0.145], ...arc(0.255, 0.145, 0.10, 0.101, 180, 292)], [[0.045, X], [0.30, X]]]],
  u: [0.54, [[[0.095, X], [0.095, 0.228], ...arc(0.265, 0.228, 0.17, 0.184, 180, 360), [0.435, X]], stem(0.435)]], v: [0.48, [[[0.06, X], [0.24, B]], [[0.24, B], [0.42, X]]]], w: [0.68, [[[0.06, X], [0.20, B]], [[0.20, B], [0.34, 0.43]], [[0.34, 0.43], [0.48, B]], [[0.48, B], [0.62, X]]]], y: [0.49, [[[0.06, X], [0.25, 0.05]], [[0.43, X], [0.165, -0.206]]]],
  A: [0.62, [[[0.06, B], [0.31, T]], [[0.31, T], [0.56, B]], [[0.155, 0.27], [0.465, 0.27]]]], I: [0.42, [stem(0.21, T), [[0.085, T], [0.335, T]], [[0.085, B], [0.335, B]]]], M: [0.74, [stem(0.09, T), [[0.09, T], [0.37, 0.20]], [[0.37, 0.20], [0.65, T]], stem(0.65, T)]], T: [0.56, [[[0.055, T], [0.505, T]], stem(0.28, T)]],
  W: [0.86, [[[0.06, T], [0.245, B]], [[0.245, B], [0.43, 0.64]], [[0.43, 0.64], [0.615, B]], [[0.615, B], [0.80, T]]]], S: [0.52, [[...arc(0.26, 0.545, 0.175, 0.165, 36, 270), ...arc(0.26, 0.212, 0.185, 0.168, 90, -144)]]], '.': [0.17, [[[0.075, 0.05]]]], ' ': [0.27, []], C: [0.6, [arc(0.32, 0.376, 0.25, 0.334, 46, 314)]], H: [0.66, [stem(0.10, T), stem(0.55, T), [[0.10, 0.385], [0.55, 0.385]]]], O: [0.72, [arc(0.36, 0.376, 0.285, 0.334, 90, 450)]], L: [0.48, [[[0.10, T], [0.10, B]], [[0.10, B], [0.42, B]]]],
};
const unknown = (c) => { throw new Error(`[savera] no letter "${c}"`); }, of = (c) => LETTERS[c] ?? unknown(c);
/** How wide a word is, and where each of its letters begins. */
export const measure = (word) => { const at = []; let x = 0; for (const c of word) { at.push(x); x += of(c)[0]; } return { wide: x, at }; };
/** The words of a line: where each begins, how wide each is; `all`: the whole line. */
export const line = (text, gap = of(' ')[0]) => { let x = 0; const words = text.split(' ').map((word) => { const wide = measure(word).wide, w = { word, x, wide }; x += wide + gap; return w; }); return { words, all: x - gap }; };
/** What a word really covers: left, right, below, above. */
export const ink = (word) => { const m = measure(word), r = BRUSH / 2; let [l, R, b, t] = [9, -9, 9, -9]; [...word].forEach((c, i) => { for (const s of of(c)[1]) for (const [x, y] of s) { l = Math.min(l, m.at[i] + x - r); R = Math.max(R, m.at[i] + x + r); b = Math.min(b, y - r); t = Math.max(t, y + r); } }); return [l, R, b, t]; };

/* ------------------------------------------------------------------------------------------- the print -- */
const FINE = 66, PAD = 0.17, UP = 0.86, LOW = 0.36;
/** All words that are ever printed, on one picture of distances: 0.5 on the edge of the brush, more inside. `cell(word)`: [u, v, wide, high] with a border of `PAD`. */
export class Chhapa {
  constructor(words, W = 1024) {
    this.cells = new Map(); let x = 0, y = 0; const high = Math.ceil((UP + LOW) * FINE); for (const w of new Set(words)) { const wide = Math.ceil((measure(w).wide + 2 * PAD) * FINE); if (x + wide > W) { x = 0; y += high; } this.cells.set(w, [x, y, wide, high]); x += wide; } const N = this.N = [W, y + high], data = new Uint8Array(N[0] * N[1]);
    const map = this.map = new THREE.DataTexture(data, N[0], N[1], THREE.RedFormat); map.magFilter = map.minFilter = THREE.LinearFilter; map.generateMipmaps = false; map.unpackAlignment = 1;
    this.done = (async () => { let since = performance.now(); for (const [w, [X0, Y0, wide, tall]] of this.cells) { const m = measure(w); [...w].forEach((c, n) => { for (const s of of(c)[1]) { const P = s.length > 1 ? s : [s[0], [s[0][0] + 1e-4, s[0][1]]]; for (let i = 0; i < P.length - 1; i += 1) { const a = [P[i][0] + m.at[n] + PAD, P[i][1] + LOW], b = [P[i + 1][0] + m.at[n] + PAD, P[i + 1][1] + LOW], R = BRUSH / 2 + PAD, d = [b[0] - a[0], b[1] - a[1]], l2 = d[0] ** 2 + d[1] ** 2, x0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - R) * FINE)), x1 = Math.min(wide - 1, Math.ceil((Math.max(a[0], b[0]) + R) * FINE)), y0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - R) * FINE)), y1 = Math.min(tall - 1, Math.ceil((Math.max(a[1], b[1]) + R) * FINE)), dot = s.length > 1 ? 0 : 0.012;
      for (let j = y0; j <= y1; j += 1) for (let q = x0; q <= x1; q += 1) { const px = (q + 0.5) / FINE - a[0], py = (j + 0.5) / FINE - a[1], k = Math.max(0, Math.min(1, (px * d[0] + py * d[1]) / l2)), far = Math.hypot(px - d[0] * k, py - d[1] * k) - BRUSH / 2 - dot, v = Math.max(0, Math.min(255, Math.round(255 * (0.5 - far / (2 * PAD))))), at = (Y0 + j) * N[0] + X0 + q; if (v > data[at]) data[at] = v; } } } }); if (performance.now() - since > 12) { await new Promise((r) => { setTimeout(r); }); since = performance.now(); } } map.needsUpdate = true; this.ready = true; })();
  }
  /** The word's place on the picture, and how it lies round its beginning on the base line, in ems. */
  cell(word) { const c = this.cells.get(word); if (!c) throw new Error(`[savera] never printed: ${word}`); const [x, y, w, h] = c; return { uv: [x / this.N[0], y / this.N[1], w / this.N[0], h / this.N[1]], box: [-PAD, -LOW, w / FINE - PAD, h / FINE - LOW] }; }
  remove() { this.map.dispose(); }
}

/* --------------------------------------------------------------------------------------- the solid ones -- */
/** One letter as a body of strokes with round edges: `r` half as wide as the brush, `deep` half as thick. */
export function thos(c, r = BRUSH / 2, deep = 0.055, round = 12) {
  const P = [], N = [], I = [], e = 0.62, S = Array.from({ length: round }, (_, i) => { const a = (i / round) * Math.PI * 2, C = Math.cos(a), Z = Math.sin(a), p = (v, k) => Math.sign(v) * Math.abs(v) ** k; return [p(C, e), p(Z, e), p(C, 2 - e) / r, p(Z, 2 - e) / deep]; });
  /* where a stroke turns sharply it is two strokes, each with a round end */ const bends = (s) => { const out = [[s[0]]]; for (let i = 1; i < s.length; i += 1) { out.at(-1).push(s[i]); const a = s[i - 1], b = s[i], d = s[i + 1]; if (d && (b[0] - a[0]) * (d[0] - b[0]) + (b[1] - a[1]) * (d[1] - b[1]) < 0.5 * Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(d[0] - b[0], d[1] - b[1])) out.push([b]); } return out; };
  for (const s of of(c)[1].flatMap(bends)) {
    let L = s.length > 1 ? s : [s[0], [s[0][0] + 1e-3, s[0][1]]]; const loop = s.length > 9 && Math.hypot(L[0][0] - L.at(-1)[0], L[0][1] - L.at(-1)[1]) < 1e-3, rows = [], big = s.length > 1 ? 1 : 1.12; if (L.length === 2) L = [L[0], [(L[0][0] + L[1][0]) / 2, (L[0][1] + L[1][1]) / 2], L[1]];
    const way = (i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], [p, q] = loop && (i === 0 || i === L.length - 1) ? [L.at(-2), L[1]] : [a, b], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }, caps = [0.98, 0.86, 0.62, 0.34];
    if (!loop) { const t = way(0); for (const k of caps) rows.push([L[0], t, -k, Math.sqrt(1 - k * k)]); } L.forEach((p, i) => rows.push([p, way(i), 0, 1])); if (!loop) { const t = way(L.length - 1); for (const k of [...caps].reverse()) rows.push([L.at(-1), t, k, Math.sqrt(1 - k * k)]); }
    const first = P.length / 3; for (const [p, [tx, ty], k, w] of rows) for (const [u, z, nu, nz] of S) { const R = r * big; P.push(p[0] + tx * k * R - ty * u * R * w, p[1] + ty * k * R + tx * u * R * w, z * deep * (0.35 + 0.65 * w)); const n = [-ty * nu * w + (tx * k) / r, tx * nu * w + (ty * k) / r, nz], l = Math.hypot(...n) || 1; N.push(n[0] / l, n[1] / l, n[2] / l); }
    for (let j = 0; j < rows.length - 1; j += 1) for (let i = 0; i < round; i += 1) { const a = first + j * round + i, b = first + j * round + ((i + 1) % round); I.push(a, b, b + round, a, b + round, a + round); } if (!loop) for (const [at, turn] of [[first, 1], [first + (rows.length - 1) * round, 0]]) for (let i = 1; i < round - 1; i += 1) I.push(at, at + (turn ? i + 1 : i), at + (turn ? i : i + 1));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
