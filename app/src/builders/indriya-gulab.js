/**
 * The roses of "Our five senses" (indriya.js), and leaves with teeth. A rose is a spiral of petals, as it grows: the inner ones stand close and dark
 * round the heart, the outer ones lie open and roll back at their edge, where they are paler. Drops of dew lie on the large one.
 * All of it is laid on a heap (indriya-heap.js).
 */
import { tint } from './indriya-heap.js';
import { TAU, clamp01, mix, smooth, some } from './indriya-stuff.js';

export const LEAF = ['#173c17', '#2f6424', '#5b8a34'];
const HEART = '#43010b', DEEP = '#93091f', OPEN = '#ad1230', RIM = '#cf5570';
/** Three directions that belong to a face that looks along `face`: right, up, out. */
const turned = (face) => { const F = new THREE.Vector3(...face).normalize(), X = new THREE.Vector3(0, 1, 0).cross(F); if (X.length() < 0.01) X.set(1, 0, 0); X.normalize(); return [X, F.clone().cross(X), F]; };
/** Petal `i` of `n` as a surface: `a` 0 to 1 from its foot to its edge, `s` -1 to 1 across; the rose looks along +z and is about 1 wide each way. */
const petal = (i, n, own) => {
  const o = i / (n - 1), turn = i * 2.39996 + own, R = 0.05 + 0.6 * o ** 0.92, W = mix(1.45, 0.66, o ** 0.7), H = mix(0.6, 0.12, o ** 1.35), lean = 0.34 * o ** 1.5, roll = mix(0.015, 0.27, o ** 1.1) * (0.8 + 0.4 * some(i, own)), low = -0.36;
  return (a, s) => {
    const m = Math.abs(s), up = a * (1 - 0.24 * m ** 2.8 + 0.07 * o * (1 - m) ** 2), e = clamp01((up - 0.58) / 0.42), f = Math.sin(Math.min(1, up * 1.2) * Math.PI * 0.5), r = R * (0.26 + 0.74 * f) + lean * up * up * 0.5 + roll * e * e * 0.55 + 0.045 * s * (1 - 0.4 * o) * f, ang = turn + s * W * (0.3 + 0.7 * Math.sin(Math.min(1, 0.12 + up) * Math.PI * 0.5));
    return [Math.cos(ang) * r, Math.sin(ang) * r, low + (H - low) * up ** 0.82 - roll * 0.95 * e ** 3 - 0.09 * o * m ** 3 * e + 0.022 * o * Math.sin(s * 6.5 + i * 3) * up ** 3];
  };
};
/** A rose at `at`, `big` wide each way. `n` petals of `fine` by `fine`; `kind`: 2 for the one that breathes, 2.3 for the others; `dew`: how many drops. */
export function rose(h, at, big, own, face, { n = 15, fine = 4, kind = 2.3, dew = 0 } = {}) {
  const [X, Y, F] = turned(face), put = ([x, y, z]) => [at[0] + (X.x * x + Y.x * y + F.x * z) * big, at[1] + (X.y * x + Y.y * y + F.y * z) * big, at[2] + (X.z * x + Y.z * y + F.z * z) * big], all = Array.from({ length: n }, (_, i) => petal(i, n, own));
  all.forEach((at2, i) => { const o = i / (n - 1); h.net(fine > 5 ? 5 : fine, o > 0.55 || fine > 5 ? fine + 2 : fine, (a, b) => put(at2(a, (b - 0.5) * 2)), (a, b) => { const s = Math.abs(b - 0.5) * 2, c = tint(HEART, DEEP, 0.25 + 1.1 * o ** 0.8 * (0.35 + 0.65 * a)), d = tint(OPEN), r = tint(RIM), k = smooth((o - 0.12) / 0.75) * (0.3 + 0.7 * a), e = 0.75 * smooth((a - 0.72) / 0.3) * smooth(o / 0.6) + 0.2 * o * s ** 4 * a; return c.map((v, q) => mix(mix(v, d[q], k), r[q], e) * (0.92 + 0.16 * some(i, own + 7))); }, { trait: (a) => [0.72, 0, 0.1 + 0.08 * o, 0.12 + 0.12 * a], tag: kind }); });
  for (let k = 0; k < dew; k += 1) { const i = Math.floor(n * (0.42 + 0.58 * some(k, 21))), a = 0.62 + 0.3 * some(k, 22), s = 1.1 * (some(k, 23) - 0.5), g = all[Math.min(n - 1, i)], p = g(a, s), q = g(a - 0.02, s), w = g(a, s + 0.03), N = new THREE.Vector3(p[0] - q[0], p[1] - q[1], p[2] - q[2]).cross(new THREE.Vector3(w[0] - p[0], w[1] - p[1], w[2] - p[2])).normalize(); if (N.z < 0) N.negate(); const P = put(p), D = new THREE.Vector3().addScaledVector(X, N.x).addScaledVector(Y, N.y).addScaledVector(F, N.z); drop(h, P, D.toArray(), big * (0.026 + 0.04 * some(k, 24) ** 2), tint(OPEN, '#ffd9df', 0.06)); }
  for (let q = 0; q < 5; q += 1) { const a = (q / 5) * TAU + own, d = [Math.cos(a), Math.sin(a), -0.35]; h.leaf(put([d[0] * 0.1, d[1] * 0.1, -0.38]), [0, 1, 2].map((c) => X.getComponent(c) * d[0] + Y.getComponent(c) * d[1] + F.getComponent(c) * d[2]), F.toArray(), big * 0.66, big * 0.22, tint(LEAF[0], LEAF[1], 0.5), { sway: 0.15 }); }
  h.lathe([[0.03, -0.62], [0.12, -0.56], [0.15, -0.46], [0.11, -0.36]].map(([r, y]) => [r * big, y * big]), [0, 0, 0], tint(LEAF[1], '#7d8f3c', 0.4), { across: 8, trait: [0.5, 0, 0, 0.1], lay: (p) => put([p[0] / big, p[2] / big, p[1] / big]), flip: true });
}
/** A drop of water that lies on something: a small dome; `n` is where it looks. */
export function drop(h, at, n, r, hue) { const N = new THREE.Vector3(...n).normalize(), X = Math.abs(N.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(N).normalize(), Y = N.clone().cross(X).normalize(); X.crossVectors(Y, N); h.net(3, 6, (a, b) => { const w = b * TAU, q = Math.sin(a * Math.PI * 0.55) * r, z = Math.cos(a * Math.PI * 0.55) * r * 0.82; return [0, 1, 2].map((i) => at[i] + X.getComponent(i) * Math.cos(w) * q + Y.getComponent(i) * Math.sin(w) * q + N.getComponent(i) * z); }, hue, { trait: [0.04, 0, 0, 0.1], tag: 5 }); }
/** A leaf with teeth along its edge, folded at the rib, its side veins sunk in. */
export function toothed(h, at, way, up, long, wide, hues, { rows = 9, bend = 0.3, fold = 0.3, sway = 0.6, own = 0, shine = 0.34 } = {}) {
  const V = (q) => new THREE.Vector3(...q), Y = V(way).normalize(), Z = V(up).addScaledVector(Y, -V(up).dot(Y)).normalize(), X = new THREE.Vector3().crossVectors(Y, Z), c = tint(hues[0], hues[1], own);
  return h.net(rows, 2, (a, b) => { const i = Math.round(a * rows), e = (b - 0.5) * 2, m = Math.abs(e), w = wide * 0.5 * Math.max(0.0, Math.sin(Math.PI * Math.min(1, a * 0.98 + 0.012) ** 0.74)) ** 0.85 * (m > 0.9 && i % 2 === 0 && i > 0 && i < rows ? 0.8 : 1), z = m ** 1.3 * fold * wide * 0.5 * Math.sin(Math.PI * a) - bend * long * a * a + 0.018 * wide * Math.sin(a * 21 + e) * m, along = a * long - (m > 0.9 && i % 2 === 0 ? 0.02 * long : 0); return [0, 1, 2].map((q) => at[q] + Y.getComponent(q) * along + X.getComponent(q) * w * e + Z.getComponent(q) * z); }, (a, b) => { const m = Math.abs(b - 0.5) * 2; return c.map((v) => v * (0.72 + 0.4 * a) * (m > 0.9 ? 1.12 : 1)); }, { trait: (a) => [shine, 0, 0.3, sway * (0.35 + 0.65 * a)], tag: 3 });
}
/** The leaf of a rose: five toothed ones on one stalk. */
export function spray(h, at, way, up, big, own, hues = LEAF) {
  const Y = new THREE.Vector3(...way).normalize(), Z = new THREE.Vector3(...up).addScaledVector(Y, -new THREE.Vector3(...up).dot(Y)).normalize(), X = new THREE.Vector3().crossVectors(Y, Z), p = (k, d = 0) => [0, 1, 2].map((q) => at[q] + Y.getComponent(q) * big * k + Z.getComponent(q) * (-0.25 * big * k * k + d));
  h.bar([p(0), p(0.4), p(0.8)], 0.006, tint('#4a5f27', '#7a3a2a', 0.3), { rows: 3, across: 3, trait: [0.6, 0, 0, 0.4] }); [[0.36, 1], [0.36, -1], [0.66, 1], [0.66, -1], [0.78, 0]].forEach(([k, s], i) => { const w = [0, 1, 2].map((q) => Y.getComponent(q) * (s ? 0.55 : 1) + X.getComponent(q) * s * 0.95 - 0.15 * Z.getComponent(q)); toothed(h, p(k), w, Z.toArray(), big * (s ? 0.44 : 0.52), big * (s ? 0.29 : 0.35), [hues[0], hues[some(i, own) > 0.7 ? 2 : 1]], { own: 0.25 + 0.7 * some(i, own + 1), rows: 5 }); });
}
