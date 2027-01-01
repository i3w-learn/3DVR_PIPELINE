/**
 * The single leaves of "Trees around us" (evs-nur-trees), each worked out from numbers after free photographs of its kind (raw/textures/chhaon.meta.json):
 * outline, colour, the net of its veins and the small swellings between them.
 *
 * `leaf(kind)` gives { w, h, px, bw, y0 }: `px` holds for every point r, g, b (0 to 1, as seen on a screen), alpha, and the slope of the surface to the side
 * and along (-1 to 1). The leaf stands upright: v = 0 below (its stalk), v = 1 at the tip; u = 0 at the left. chhaon-spray.js puts them together to branches.
 */
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), clamp01 = (v) => clamp(v, 0, 1), mix = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); }, ramp = (a, b, x) => smooth((x - a) / (b - a));
export const hex = (h) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16) / 255);
export const blend = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k)));
/** A line of chance numbers that is always the same. */
export function chance(seed) { let s = (seed * 2654435761) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 974634777); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y, s = 1) { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j); return mix(mix(hash(i, j, s), hash(i + 1, j, s), u), mix(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v); }
export const cloud = (x, y, s = 1, n = 4) => { let a = 0, k = 0.5, f = 1, t = 0; for (let i = 0; i < n; i += 1) { a += k * noise(x * f, y * f, s + i); t += k; k *= 0.5; f *= 2.03; } return a / t; };
/** How far (x, y) is from the nearest seams of a net of irregular cells: the finest veins. */
function cells(x, y, s) { const i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9; for (let q = -1; q <= 1; q += 1) for (let p = -1; p <= 1; p += 1) { const d = Math.hypot(i + p + hash(i + p, j + q, s) - x, j + q + hash(i + p, j + q, s + 5) - y); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; }

const line = (keys) => (t) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i += 1) if (t <= keys[i][0]) { const [a, u] = keys[i - 1], [b, v] = keys[i], p = keys[i - 2] ?? [2 * a - b, u], n = keys[i + 1] ?? [2 * b - a, v], d = b - a, k = (t - a) / d, m0 = ((v - p[1]) / (b - p[0])) * d, m1 = ((n[1] - u) / (n[0] - a)) * d; return (2 * k ** 3 - 3 * k * k + 1) * u + (k ** 3 - 2 * k * k + k) * m0 + (-2 * k ** 3 + 3 * k * k) * v + (k ** 3 - k * k) * m1; } return keys.at(-1)[1]; };

/**
 * w, h: size of the picture; long/wide: true size in metres of the blade (its shape follows from that); foot: how much of the height is stalk.
 * edge: half the width along the blade (1 = as wide as the picture allows); pairs: side veins on each side; rise: how steeply they go up; bow: how they bend.
 */
export const LEAVES = {
  mango: { w: 160, h: 640, foot: 0.09, edge: line([[0, 0.02], [0.06, 0.24], [0.2, 0.66], [0.42, 0.95], [0.6, 0.92], [0.78, 0.62], [0.91, 0.25], [1, 0]]), wavy: [0.028, 8], pairs: 21, rise: 0.09, bow: 0.05, main: 0.055, side: 0.016, base: '#3d6420', deep: '#2b4d18', light: '#6a8c34', vein: '#b9c270', stalk: '#8a9a4a', net: 34, netK: 0.12, gloss: 1 },
  mangoyoung: { like: 'mango', base: '#8a9a3c', deep: '#6d8430', light: '#b99b52', vein: '#e0d58e', stalk: '#b08a4e' },
  neem: { w: 160, h: 560, foot: 0.035, lean: 0.24, edge: line([[0, 0.02], [0.05, 0.42], [0.18, 0.78], [0.36, 0.88], [0.58, 0.72], [0.78, 0.44], [0.92, 0.17], [1, 0]]), saw: [15, 0.13], pairs: 13, rise: 0.16, bow: 0.06, main: 0.05, side: 0.02, base: '#648f33', deep: '#4a7526', light: '#8fb045', vein: '#b6cc74', stalk: '#97ad58', net: 26, netK: 0.12, gloss: 0.8 },
  banyan: { w: 352, h: 560, foot: 0.13, edge: line([[0, 0.05], [0.03, 0.42], [0.12, 0.76], [0.3, 0.97], [0.55, 0.96], [0.78, 0.74], [0.92, 0.42], [0.975, 0.2], [1, 0]]), wavy: [0.012, 5], pairs: 6, rise: 0.2, bow: 0.1, main: 0.036, side: 0.017, basal: true, base: '#457031', deep: '#305825', light: '#6d9440', vein: '#c4d18a', stalk: '#a6ab66', net: 22, netK: 0.2, gloss: 1 },
  peepal: { w: 400, h: 680, foot: 0.24, edge: line([[0, 0.63], [0.02, 0.7], [0.08, 0.87], [0.2, 1], [0.34, 0.93], [0.5, 0.68], [0.62, 0.42], [0.71, 0.2], [0.79, 0.075], [0.9, 0.035], [1, 0]]), notch: 0.05, wavy: [0.03, 7], pairs: 7, rise: 0.22, bow: 0.085, main: 0.024, side: 0.013, basal: true, base: '#5c8c35', deep: '#44742a', light: '#8bb04a', vein: '#d6df94', stalk: '#bccb78', net: 26, netK: 0.26, gloss: 0.7 },
  coconut: { w: 96, h: 768, foot: 0, edge: line([[0, 0.42], [0.04, 0.8], [0.2, 0.98], [0.5, 0.86], [0.8, 0.5], [0.95, 0.18], [1, 0]]), pairs: 0, along: 11, main: 0.12, side: 0, base: '#5f8430', deep: '#47692a', light: '#93a94c', vein: '#c6cd7a', stalk: '#c2b466', net: 0, netK: 0, gloss: 1, tip: '#a08a48' },
  banana: { w: 448, h: 1024, foot: 0.0, edge: line([[0, 0.3], [0.03, 0.6], [0.1, 0.86], [0.3, 0.98], [0.6, 0.97], [0.82, 0.86], [0.94, 0.55], [0.985, 0.26], [1, 0]]), pairs: 0, across: 74, main: 0.07, side: 0, base: '#6b9a3a', deep: '#4e7f2e', light: '#94b850', vein: '#d3dc98', stalk: '#cdd88e', net: 0, netK: 0, gloss: 0.8 },
};

export function leaf(kind) {
  const own = LEAVES[kind], P = own.like ? { ...LEAVES[own.like], ...own } : own, { w, h, foot } = P, px = new Float32Array(w * h * 6), high = new Float32Array(w * h), C = Object.fromEntries(['base', 'deep', 'light', 'vein', 'stalk'].map((n) => [n, hex(P[n])])), tip = P.tip && hex(P.tip), aspect = w / h / (1 - foot);
  for (let j = 0, o = 0; j < h; j += 1) for (let i = 0; i < w; i += 1, o += 1) {
    const v = 1 - (j + 0.5) / h, t = (v - foot) / (1 - foot), bendAt = P.lean ? P.lean * (0.5 - 2 * (t - 0.5) ** 2) : 0; let x = ((i + 0.5) / w) * 2 - 1; x = x * 1.04 - (P.lean ? bendAt - P.lean * 0.25 : 0); const s = Math.sign(x) || 1, a = Math.abs(x);
    let e = t >= 0 ? P.edge(clamp01(t)) : 0; if (P.wavy) e *= 1 + P.wavy[0] * (Math.sin(t * P.wavy[1] * 3.1 + s * 1.3) + 0.6 * Math.sin(t * P.wavy[1] * 5.7 + s * 2.1)); if (P.lean) e *= s > 0 ? 1.06 : 0.94;
    if (P.saw && t > 0.02) { const q = (t * P.saw[0] + (s > 0 ? 0.3 : 0)) % 1; e *= 1 - P.saw[1] * (q ** 1.4) * ramp(0, 0.1, t) + P.saw[1] * 0.35; }
    /* the two lobes of a heart hang lower than the stalk */ let inside = t >= 0 ? e - a : -1; if (P.notch) { const low = -P.notch * Math.sin(clamp01(a / 0.62) * Math.PI) ** 0.8; if (t < 0 && t > low && a < 0.63) inside = Math.min(0.2, (t - low) * 6); }
    const stalkW = (P.main * 0.5) * mix(1.35, 0.95, clamp01(v / Math.max(0.001, foot))), onStalk = t < 0.02 && foot > 0 ? stalkW - a : -1, soft = 2.4 / w; const alpha = Math.max(clamp01(0.5 + inside / soft), clamp01(0.5 + onStalk / soft));
    /* veins: how near is the closest side vein that leaves the middle one below and climbs outward */
    const reach = clamp01(a / Math.max(0.05, e)), mainW = P.main * (1 - 0.72 * clamp01(t)), dMain = a / mainW; let vein = Math.exp(-(dMain ** 4)), hill = 0.9 * Math.exp(-(dMain * dMain) * 1.2), swell = 0;
    if (P.pairs) { const rise = P.rise * (1 - 0.35 * t), climb = rise * a * (P.basal ? 1 : 1) + P.bow * a * a, from = t - climb * 1.0, n = from * P.pairs + (s > 0 ? 0 : 0.42) + 0.5 * (noise(from * 9 + (s > 0 ? 0 : 40), 2, 9) - 0.5), f = n - Math.floor(n), d = Math.min(f, 1 - f) / P.pairs, sw = (P.side / 2) * (1 - 0.65 * reach) * aspect * 1.2, inBlade = from > 0.005 ? 1 : 0, k = Math.exp(-((d / Math.max(1e-4, sw)) ** 2)) * (1 - ramp(0.86, 1, reach)) * inBlade; vein = Math.max(vein, 0.85 * k); hill = Math.max(hill, 0.55 * k); swell = Math.sin(Math.PI * clamp01(f)) ** 0.7 * (1 - 0.5 * reach) * 0.7;
      if (P.basal) { /* the strongest pair starts at the foot and runs along the edge */ const q = t - (0.17 * a + 0.55 * a ** 3), db = Math.abs(q), kb = Math.exp(-((db / (sw * 1.2)) ** 2)) * (1 - ramp(0.55, 0.85, a)) * (t > -0.02 ? 1 : 0); vein = Math.max(vein, 0.9 * kb); hill = Math.max(hill, 0.6 * kb); } }
    let fine = 0; if (P.netK) { const g = P.net, c = cells(x * g * aspect * 1.35, t * g, 3); fine = 1 - ramp(0.02, 0.2, c); const c2 = cells(x * g * aspect * 3.1, t * g * 2.4, 7); fine = Math.max(fine, 0.45 * (1 - ramp(0.02, 0.24, c2))); }
    if (P.along) { const q = x / Math.max(0.12, e) * P.along * 0.5, f = Math.abs(q - Math.round(q)); fine = 0.5 * (1 - ramp(0.05, 0.3, f)); swell = 0.4 * f; }
    if (P.across) { const q = (t - 0.05 * a * (1 - 0.3 * t)) * P.across, f = Math.abs(q - Math.round(q)), strong = Math.round(q) % 4 === 0 ? 0.75 : 0.45; fine = strong * (1 - ramp(0.04, 0.32, f)) * (0.85 + 0.3 * noise(q * 0.7, a * 9, 5)); swell = 0.55 * f + 0.3 * noise(q * 0.25, a * 2, 8); }
    const big = cloud(x * 1.6 + 3, t * 4.2, 11, 3), small = cloud(x * 9, t * 24, 21, 3); let c = blend(C.deep, C.base, ramp(0.25, 0.65, big)); c = blend(c, C.light, 0.55 * ramp(0.55, 0.95, big) + 0.25 * ramp(0.75, 1, reach) + 0.12 * swell); c = c.map((q) => q * (0.9 + 0.2 * small));
    c = blend(c, C.vein, fine * P.netK * 0.9 + (P.across ? fine * 0.3 : 0) + (P.along ? fine * 0.4 : 0)); c = blend(c, C.vein, vein * 0.92); /* a thin pale rim */ const rim = 1 - ramp(0.0, 0.055, inside / Math.max(0.2, e)); c = blend(c, C.light, 0.5 * rim); if (t < 0.02) c = blend(c, C.stalk, clamp01(1 - inside * 20)); if (tip) c = blend(c, tip, ramp(0.86, 1, t) * 0.85);
    /* small signs of life: a few pale or brown spots */ const spot = noise(x * 13 + 7, t * 40, 33), sp = ramp(0.955, 0.985, spot) * (kind === 'mangoyoung' ? 0 : 0.5); c = blend(c, hex('#8a7a3a'), sp);
    const p = o * 6; px[p] = c[0]; px[p + 1] = c[1]; px[p + 2] = c[2]; px[p + 3] = alpha; high[o] = swell * 0.6 - fine * P.netK * 0.8 - (P.across || P.along ? fine * 0.35 : 0) - hill * 0.55 + 0.25 * big;
  }
  /* slopes; at the rim nothing falls away */
  const at = (i, j) => high[clamp(j, 0, h - 1) * w + clamp(i, 0, w - 1)], deep = 0.0125 * w; for (let j = 0, o = 0; j < h; j += 1) for (let i = 0; i < w; i += 1, o += 6) { px[o + 4] = clamp(-(at(i + 1, j) - at(i - 1, j)) * deep * 0.5, -0.75, 0.75); px[o + 5] = clamp((at(i, j + 1) - at(i, j - 1)) * deep * 0.5, -0.75, 0.75); }
  return { w, h, px, foot };
}
