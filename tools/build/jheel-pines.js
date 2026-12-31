/**
 * Himalayan cedars and blue pines for the lake of "Day and night" (jheel*.js), grown and drawn needle by needle.
 *
 *   import { grow } from './jheel-pines.js'       used by jheel-land.js (the far woods and the sheet of near trees)
 *
 * A tree is a trunk with some two hundred boughs in loose tiers; each bough carries side twigs that hang a little, each
 * twig its needles. Every needle is drawn as a thin line with its own depth, so what is behind is hidden. Kept is not a
 * finished picture but what it is made of: its colour without any light, which way each point looks, how much sky it sees.
 * So the lesson can light the same tree by the morning, by noon and by the moon.
 */
import { seeded } from '../../app/src/builders/random.js';

const TAU = Math.PI * 2, mix = (a, b, k) => a + (b - a) * k, clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };

/** `W` x `H` points; `kind`: how it grows. Gives { W, H, color (3), look (3: right, up, to us), sky, alpha }, each 0 to 1 (look -1 to 1). */
export function grow({ W, H, seed, wide = 0.3, tiers = 27, bare = 0.13, droop = 0.5, loose = 0.25, lean = 0, hue = 0, fine = 1, over = 2 }) {
  const w = W * over, h = H * over, n = w * h, Z = new Float32Array(n).fill(-1e9), C = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n), S = new Float32Array(n), R = seeded(seed), U = h * 0.965, x0 = w / 2, y0 = h * 0.985;
  /** The tree is one high; x across, y up, z to us. */
  const px = (x) => x0 + x * U, py = (y) => y0 - y * U, sway = (y) => lean * y * y + 0.006 * Math.sin(y * 7 + seed);
  const put = (X, Y, z, c, a, q, k) => { const i = Math.round(X), j = Math.round(Y); if (i < 0 || j < 0 || i >= w || j >= h) return; const o = j * w + i; if (z <= Z[o]) return; Z[o] = z; C[o * 3] = c[0] * k; C[o * 3 + 1] = c[1] * k; C[o * 3 + 2] = c[2] * k; N[o * 3] = a[0]; N[o * 3 + 1] = a[1]; N[o * 3 + 2] = a[2]; S[o] = q; A[o] = 1; };
  const line = (a, b, c, n0, sky, thick = 1, dim = 1) => { const X0 = px(a[0]), Y0 = py(a[1]), X1 = px(b[0]), Y1 = py(b[1]), many = Math.max(1, Math.ceil(Math.max(Math.abs(X1 - X0), Math.abs(Y1 - Y0)))); for (let i = 0; i <= many; i += 1) { const k = i / many, X = mix(X0, X1, k), Y = mix(Y0, Y1, k), z = mix(a[2], b[2], k); for (let q = 0; q < thick; q += 1) put(X + q - (thick - 1) / 2, Y, z, c, n0, sky, dim * mix(0.8, 1.14, k)); } };
  const unit = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  // The trunk: grey brown, furrowed.
  const bark = [0.2, 0.145, 0.105]; for (let y = 0; y < 0.96; y += 0.5 / U) { const r = 0.0125 * (1 - y / 0.97) ** 0.9 + 0.0004, flare = 1 + 0.6 * Math.exp(-y * 40); for (let i = -1; i <= 1; i += 1 / Math.max(2, r * flare * U)) { const nx = i, nz = Math.sqrt(Math.max(0, 1 - i * i)), f = 0.8 + 0.35 * (0.5 + 0.5 * Math.sin(i * 22 + 3 * Math.sin(y * 90 + i * 5))) * (0.6 + 0.4 * R()); put(px(sway(y) + i * r * flare), py(y), nz * r, bark, [nx, 0, nz], 0.55, f); } }
  const span = (y) => { const k = (y - bare) / (1 - bare); return wide * (k < 0.12 ? mix(0.55, 1, smooth(k / 0.12)) : (1 - (k - 0.12) / 0.88) ** 0.82) + 0.008; };
  const greens = [[0.035, 0.068, 0.036], [0.05, 0.092, 0.042], [0.085, 0.135, 0.055], [0.044, 0.085, 0.06]], tint = (k, l) => { const a = greens[l % 4], b = greens[2]; return [0, 1, 2].map((c) => mix(a[c], b[c], k) * (1 + hue * [0.5, 0.1, -0.4][c])); };
  const boughs = []; for (let t = 0; t < tiers; t += 1) { const k = t / (tiers - 1), y = bare + (1 - bare - 0.015) * k ** 0.93, many = Math.round(mix(11, 5, k)); for (let i = 0; i < many; i += 1) boughs.push({ y: y + (R() - 0.5) * (loose / tiers) * 2.2, a: ((i + R() * 0.8) / many) * TAU + t * 2.4, k }); }
  for (const b of boughs) {
    const full = span(b.y) * mix(1 - loose, 1.12, R()) * (R() < 0.08 ? 0.55 : 1), dx = Math.cos(b.a), dz = Math.sin(b.a), up = mix(-0.1, 0.62, b.k ** 1.6) + 0.16 * (R() - 0.5), sag = droop * mix(1.15, 0.35, b.k), at = (s) => [sway(b.y) + dx * full * s, b.y + full * (up * s - sag * s * s + 0.16 * s ** 4), dz * full * s];
    const step = 0.0066 / Math.max(0.8, fine); for (let d = 0; d < full; d += step * 0.5) { const s = d / full, p = at(s), q = at(Math.min(1, s + 0.02)); line(p, q, [0.13, 0.095, 0.07], unit([dx * 0.4, 0.3, dz * 0.4 + 0.5]), 0.3 + 0.3 * s, s < 0.5 ? Math.max(1, Math.round(over * 0.9)) : 1); }
    for (let d = full * 0.12; d < full; d += step) for (const side of [-1, 1]) {
      const s = d / full, p = at(s), long = full * mix(0.4, 0.13, s) * mix(0.55, 1.1, R()) + 0.008, turn = b.a + side * mix(1.15, 0.6, s) + (R() - 0.5) * 0.5, tx = Math.cos(turn), tz = Math.sin(turn), fall = 0.16 + 0.34 * R() + 0.2 * droop, twig = (m) => [p[0] + tx * long * m, p[1] + long * (0.12 * m - fall * m * m), p[2] + tz * long * m], many = Math.max(4, Math.round((long / 0.0016) * fine)), tip = smooth((s - 0.55) / 0.45);
      for (let i = 0; i < many; i += 1) {
        const m = (i + R()) / many, o = twig(m), out = 0.55 + 0.45 * s, r = 0.0088 * mix(1.15, 0.8, b.k) * (0.7 + 0.6 * R()), e = R() * TAU, v = unit([tx * 0.75 + 0.85 * Math.cos(e) * -tz, 0.35 + 0.8 * Math.sin(e) * (Math.sin(e) > 0 ? 1 : 0.35), tz * 0.75 + 0.85 * Math.cos(e) * tx]), to = [o[0] + v[0] * r, o[1] + v[1] * r, o[2] + v[2] * r], look = unit([dx * 0.55 + v[0] * 0.4, 0.5 + v[1] * 0.55, dz * 0.55 + v[2] * 0.4 + 0.12]);
        line(o, to, tint(clamp01(0.18 + 0.6 * tip * m + 0.35 * (R() - 0.35)), Math.floor(R() * 4)), look, clamp01((0.22 + 0.78 * smooth((s * out + m * 0.25 - 0.15) / 0.8)) * (v[1] > -0.1 ? 1 : 0.7)), over > 1 && s > 0.2 ? 2 : 1, 0.78 + 0.44 * R());
      }
    }
  }
  // Under each tier it is dark: what lies well behind its surroundings sees less of the sky.
  const far = 7 * over, D = new Float32Array(n); for (let i = 0; i < n; i += 1) D[i] = A[i] ? Z[i] : 0; const sum = new Float64Array((w + 1) * (h + 1)), cnt = new Float64Array((w + 1) * (h + 1)); for (let y = 0; y < h; y += 1) { let a = 0, c = 0; for (let x = 0; x < w; x += 1) { a += D[y * w + x]; c += A[y * w + x]; sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + a; cnt[(y + 1) * (w + 1) + x + 1] = cnt[y * (w + 1) + x + 1] + c; } }
  const box = (m, x, y) => { const a = Math.max(0, x - far), b = Math.min(w, x + far + 1), c = Math.max(0, y - Math.round(far * 1.5)), d = Math.min(h, y + Math.round(far * 0.6) + 1), q = (i, j) => m[j * (w + 1) + i]; return q(b, d) - q(a, d) - q(b, c) + q(a, c); };
  const out = { W, H, color: new Float32Array(W * H * 3), look: new Float32Array(W * H * 3), sky: new Float32Array(W * H), alpha: new Float32Array(W * H) };
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    let k = 0, sky = 0; const c = [0, 0, 0], l = [0, 0, 0]; for (let b = 0; b < over; b += 1) for (let a = 0; a < over; a += 1) { const X = x * over + a, Y = y * over + b, o = Y * w + X; if (!A[o]) continue; const around = box(sum, X, Y) / Math.max(1, box(cnt, X, Y)), deep = clamp01((around - Z[o]) / 0.075); k += 1; sky += S[o] * (1 - 0.72 * deep); for (let i = 0; i < 3; i += 1) { c[i] += C[o * 3 + i]; l[i] += N[o * 3 + i]; } }
    const o = y * W + x; out.alpha[o] = k / (over * over); if (!k) continue; out.sky[o] = sky / k; const f = Math.hypot(...l) || 1; for (let i = 0; i < 3; i += 1) { out.color[o * 3 + i] = c[i] / k; out.look[o * 3 + i] = l[i] / f; }
  }
  return out;
}
/** A tree with a round crown (an oak, a rhododendron in the hills): heaps of leaves on a forked trunk. The same kinds of numbers come back. */
export function crowned({ W, H, seed, wide = 0.4, heaps = 26, hue = 0, over = 2, red = 0 }) {
  const w = W * over, h = H * over, n = w * h, Z = new Float32Array(n).fill(-1e9), C = new Float32Array(n * 3), N = new Float32Array(n * 3), S = new Float32Array(n), R = seeded(seed), U = h * 0.96, x0 = w / 2, y0 = h * 0.985; const put = (X, Y, z, c, a, q) => { const i = Math.round(X), j = Math.round(Y); if (i < 0 || j < 0 || i >= w || j >= h) return; const o = j * w + i; if (z <= Z[o]) return; Z[o] = z; C.set(c, o * 3); N.set(a, o * 3); S[o] = q; };
  for (let y = 0; y < 0.55; y += 0.5 / U) for (let i = -1; i <= 1; i += 0.06) put(x0 + (0.02 * Math.sin(y * 9 + seed) + i * 0.022 * (1 - y)) * U, y0 - y * U, 0.02 * Math.sqrt(1 - i * i), [0.12, 0.095, 0.075], [i, 0, Math.sqrt(1 - i * i)], 0.4);
  const list = []; for (let i = 0; i < heaps; i += 1) { const a = R() * TAU, k = R() ** 0.6, y = 0.3 + 0.62 * R(), r = wide * (1 - ((y - 0.52) / 0.5) ** 2 * 0.75) * k; list.push([Math.cos(a) * r * 0.78, y, Math.sin(a) * r * 0.78, 0.1 + 0.07 * R()]); }
  for (const [x, y, z, r] of list) for (let i = 0; i < 900; i += 1) { const e = 2 * R() - 1, a = R() * TAU, q = Math.sqrt(1 - e * e), v = [Math.cos(a) * q, e * 0.8 + 0.12, Math.sin(a) * q], d = r * (0.72 + 0.34 * R()), X = x0 + (x + v[0] * d) * U, Y = y0 - (y + v[1] * d * 0.82) * U, zz = z + v[2] * d, sky = clamp01(0.3 + 0.55 * (v[1] * 0.5 + 0.5) + 0.45 * ((y + v[1] * r - 0.55) / 0.45)), k = 0.7 + 0.6 * R(), g = R() < red ? [0.42, 0.05, 0.07] : [0.075 * (1 + hue), 0.118, 0.04 * (1 - hue)], s = Math.max(1, Math.round(0.006 * U)), l = Math.hypot(...v); for (let p = 0; p < s; p += 1) for (let o = 0; o < s; o += 1) put(X + p, Y + o * 0.8, zz, g.map((c) => c * k), v.map((c) => c / l), sky); }
  const out = { W, H, color: new Float32Array(W * H * 3), look: new Float32Array(W * H * 3), sky: new Float32Array(W * H), alpha: new Float32Array(W * H) }; for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { let k = 0; const q = y * W + x; for (let b = 0; b < over; b += 1) for (let a = 0; a < over; a += 1) { const o = (y * over + b) * w + x * over + a; if (Z[o] < -1e8) continue; k += 1; out.sky[q] += S[o]; for (let i = 0; i < 3; i += 1) { out.color[q * 3 + i] += C[o * 3 + i]; out.look[q * 3 + i] += N[o * 3 + i]; } } out.alpha[q] = k / (over * over); if (!k) continue; out.sky[q] /= k; const f = Math.hypot(out.look[q * 3], out.look[q * 3 + 1], out.look[q * 3 + 2]) || 1; for (let i = 0; i < 3; i += 1) { out.color[q * 3 + i] /= k; out.look[q * 3 + i] /= f; } } return out;
}
/** Smaller copies, for the far ones. */
export function halved(t) { const W = t.W >> 1, H = t.H >> 1, o = { W, H, color: new Float32Array(W * H * 3), look: new Float32Array(W * H * 3), sky: new Float32Array(W * H), alpha: new Float32Array(W * H) }; for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { let k = 0; const q = y * W + x; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const p = (y * 2 + b) * t.W + x * 2 + a, w = t.alpha[p]; k += w; o.sky[q] += t.sky[p] * w; for (let i = 0; i < 3; i += 1) { o.color[q * 3 + i] += t.color[p * 3 + i] * w; o.look[q * 3 + i] += t.look[p * 3 + i] * w; } } o.alpha[q] = k / 4; if (k) { o.sky[q] /= k; for (let i = 0; i < 3; i += 1) { o.color[q * 3 + i] /= k; o.look[q * 3 + i] /= k; } } } return o; }
/** The trees of this wood. */
export const KINDS = [
  { seed: 11, wide: 0.205, tiers: 26, droop: 0.42, loose: 0.3 }, { seed: 23, wide: 0.18, tiers: 30, droop: 0.55, loose: 0.36, lean: 0.012, hue: 0.12 }, { seed: 37, wide: 0.215, tiers: 22, droop: 0.34, loose: 0.42, bare: 0.2, hue: -0.1 }, { seed: 52, wide: 0.15, tiers: 32, droop: 0.6, loose: 0.3, hue: 0.05 }, { seed: 71, wide: 0.2, tiers: 24, droop: 0.5, loose: 0.5, bare: 0.24, lean: -0.018, hue: 0.2 },
];
export const ROUND = [{ seed: 5, wide: 0.4, hue: 0.1 }, { seed: 14, wide: 0.44, heaps: 30, hue: 0.35 }, { seed: 29, wide: 0.36, heaps: 22, hue: -0.1, red: 0.2 }];
