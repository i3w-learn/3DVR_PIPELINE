/**
 * The mango of "Our five senses" (indriya.js): two cheeks cut in squares and turned out like a hedgehog, wet, in a brass bowl with their juice at the bottom; a whole
 * one with its leaf beside them; and the slice she bites into, before and after the bite.
 */
import { Heap, tint } from './indriya-heap.js';
import { drop, toothed } from './indriya-gulab.js';
import { TAU, clamp01, mix, smooth, some } from './indriya-stuff.js';

const DEEP = '#a53600', FLESH = '#dc5c00', LIGHT = '#f58400', BRASS = '#d79a35', V = (x, y, z) => new THREE.Vector3(x, y, z);
/** The colour of the skin: golden, green round the stalk, red where the sun was. */
const skin = (along, side) => { const g = tint('#f0a21c', '#7f9a26', smooth((0.3 - along) / 0.3) * 0.9), r = tint('#c23a16'), k = 0.75 * smooth((side + 0.25) / 1.0) * smooth((along - 0.05) / 0.3); return g.map((v, q) => mix(v, r[q], k)); };

/** One cheek: its middle at `o`, turned out towards `D`, its long side along `L`. */
function cheek(h, o, D, L, own) {
  const N = V(...D).normalize(), X = V(...L).addScaledVector(N, -V(...L).dot(N)).normalize(), Y = N.clone().cross(X), A = 0.168, B = 0.122, C = 0.088, on = (x, y, z) => [0, 1, 2].map((q) => o[q] + X.getComponent(q) * x + Y.getComponent(q) * y + N.getComponent(q) * z), dome = (u, v) => C * (1 - u * u - v * v);
  // Under the squares: the skin, thick at its rim, and the deep orange between the cuts.
  h.net(6, 20, (a, b) => { const w = b * TAU, [r, z] = [[0, -0.075], [0.62, -0.062], [1.0, -0.024], [1.1, 0.002], [1.07, 0.016], [0.98, 0.014], [0.9, 0.006]][Math.round(a * 6)]; return on(Math.cos(w) * r * A, Math.sin(w) * r * B, z); }, (a, b) => (a > 0.72 ? tint(FLESH, LIGHT, 0.3) : skin(0.5 + 0.5 * Math.cos(b * TAU), Math.sin(b * TAU + own))), { trait: [0.3, 0, 0, 0], tag: 6 });
  h.net(4, 16, (a, b) => { const w = b * TAU, r = a * 0.93; return on(Math.cos(w) * r * A, Math.sin(w) * r * B, dome(Math.cos(w) * r, Math.sin(w) * r) * 0.8 + 0.004); }, tint(DEEP, '#7c2200', 0.4), { trait: [0.3, 0, 0.1, 0], tag: 4, flip: true });
  const nx = 4, ny = 3, sx = (1.72 * A) / nx, sy = (1.72 * B) / ny; for (let i = 0; i < nx; i += 1) for (let j = 0; j < ny; j += 1) {
    const u = ((i + 0.5) / nx - 0.5) * 1.72, v = ((j + 0.5) / ny - 0.5) * 1.72, far = u * u + v * v; if (far > 0.98) continue; const n = V(0, 0, 0).addScaledVector(X, 1.3 * u).addScaledVector(Y, 1.4 * v).addScaledVector(N, 1).normalize(), ax = X.clone().addScaledVector(n, -X.dot(n)).normalize(), ay = n.clone().cross(ax), p = on(u * A, v * B, dome(u, v) * 0.8), s = 0.9 + 0.12 * some(i * 7 + j, own), tall = mix(0.07, 0.05, clamp01(far)) * s, w = sx * 0.44, d = sy * 0.44;
    // A square of fruit: straight sides, a soft edge, a top that is a little round.
    h.net(4, 12, (a, b) => { const row = Math.round(a * 4), q = b * TAU + 0.0001, c = Math.cos(q), e = Math.sin(q), box = 1 / Math.max(Math.abs(c), Math.abs(e)), soft = Math.min(box, 1.2), [k, up] = [[1.0, -0.1], [1.03, 0.5], [0.99, 0.88], [0.84, 1.0], [0, 1.05]][row]; return [0, 1, 2].map((m) => p[m] + ax.getComponent(m) * c * soft * k * w + ay.getComponent(m) * e * soft * k * d + n.getComponent(m) * up * tall); }, (a) => tint(DEEP, a > 0.55 ? LIGHT : FLESH, a > 0.55 ? 0.72 + 0.28 * a : 0.35 + 1.1 * a), { trait: [0.14, 0, 0.16, 0], tag: 4 });
    if (some(i * 5 + j, own + 3) > 0.62) drop(h, [0, 1, 2].map((m) => p[m] + n.getComponent(m) * tall * 1.03 + ax.getComponent(m) * w * 0.3), n.toArray(), 0.0065, tint(LIGHT, '#ffe2a0', 0.12));
  }
}
/** The bowl with two cheeks and their juice; its middle at nothing. */
export function bowl() {
  const h = new Heap(); h.lathe([[0, 0.006], [0.13, 0.004], [0.14, 0.02], [0.1, 0.036], [0.2, 0.048], [0.31, 0.066], [0.345, 0.094], [0.357, 0.099], [0.35, 0.108], [0.328, 0.094], [0.29, 0.07], [0, 0.062]], [0, 0, 0], tint(BRASS), { across: 30, trait: [0.3, 0.55, 0, 0] });
  h.net(2, 24, (a, b) => { const w = b * TAU, r = a * 0.305 * (1 + 0.03 * Math.sin(w * 3 + 1) + 0.02 * Math.sin(w * 7)); return [Math.sin(w) * r, 0.0775 + 0.002 * (1 - a * a), Math.cos(w) * r]; }, (a) => tint('#d66a00', '#f09a1a', a), { trait: [0.05, 0, 0.1, 0], tag: 4 });
  cheek(h, [-0.165, 0.135, -0.03], [-0.34, 0.86, 0.42], [0.75, 0.2, 0.35], 1.0); cheek(h, [0.15, 0.13, -0.07], [0.36, 0.86, 0.4], [-0.75, 0.2, 0.4], 4.0); return h;
}
/** A whole mango lying at `at`, its beak to the right, with a bit of its stalk and a leaf. */
export function whole(h, at, big = 0.17, turn = 0.35) {
  const c = Math.cos(turn), s = Math.sin(turn), put = (x, y, z) => [at[0] + (x * c + z * s) * big, at[1] + y * big, at[2] + (-x * s + z * c) * big]; h.net(16, 18, (a, b) => { const w = b * TAU, r = 0.64 * Math.max(0, Math.sin(Math.PI * a ** 0.94)) ** 0.7 * (1 - 0.1 * a), x = (a - 0.5) * 2.0, bow = -0.16 * x * x + 0.1 * x; return put(x, 0.6 + bow + Math.cos(w) * r * 0.92 + 0.05 * smooth((a - 0.8) / 0.2), Math.sin(w) * r * 0.86); }, (a, b) => skin(a, Math.cos(b * TAU - 0.9)), { trait: [0.32, 0, 0, 0], tag: 6, flip: true });
  h.bar([put(-0.97, 0.4, 0), put(-1.1, 0.5, 0.02), put(-1.22, 0.64, 0.05)], 0.0075, tint('#6b4a22'), { rows: 3, across: 5 }); toothed(h, put(-1.1, 0.52, 0.02), [0.35, 0.62, 0.7], [-0.5, 0.75, 0.2], big * 1.7, big * 0.52, ['#1f4a1a', '#3f7a2a'], { own: 0.7, rows: 11, bend: 0.36, sway: 0.1 }); toothed(h, put(-1.1, 0.5, 0), [-0.5, 0.4, 0.55], [0, 0.8, 0.5], big * 1.35, big * 0.44, ['#245220', '#4c8a30'], { own: 0.5, rows: 11, bend: 0.4, sway: 0.1 });
  for (let k = 0; k < 7; k += 1) { const a = 0.25 + 0.55 * some(k, 41), w = 1.1 * (some(k, 42) - 0.2), r = 0.64 * Math.sin(Math.PI * a ** 0.94) ** 0.7 * (1 - 0.1 * a), x = (a - 0.5) * 2; const n = [0.1, Math.cos(w) * c, Math.sin(w)], p = put(x, 0.6 - 0.16 * x * x + 0.1 * x + Math.cos(w) * r * 0.92, Math.sin(w) * r * 0.86); drop(h, p, n, 0.005 + 0.005 * some(k, 43), tint('#f0a21c', '#ffffff', 0.05)); }
}
/** The slice she eats: 1 long each way from its middle, the skin at its back (-z); `bitten`: her bite is out of its right end. */
export function slice(bitten) {
  const h = new Heap(), round = (x) => Math.sqrt(Math.max(0, 1 - x * x)) ** 0.9, lies = (x, y, z) => [x, y + 0.26 * x * x, z], across = (x, w) => { const k = round(x); return [Math.cos(w) * 0.36 * k, Math.sin(w) < 0 ? Math.sin(w) * 0.15 * k : Math.sin(w) ** 1.25 * 0.36 * k]; };
  if (!bitten) { h.net(16, 14, (a, b) => { const x = mix(-1, 1, a), [y, z] = across(x, b * TAU); return lies(x, y, z); }, (a, b) => { const s = Math.sin(b * TAU); return s < -0.12 ? skin(0.5 + 0.4 * mix(-1, 1, a), 0.4) : tint(DEEP, LIGHT, 0.62 + 0.38 * s); }, { trait: [0.12, 0, 0.18, 0], tag: 4, flip: true }); return h; }
  // Her bite: one round piece is gone from the end, a little deeper in the middle; along its edge four small round teeth have left their marks side by side.
  const END = 0.46, Y = 0.36 * round(END), FRONT = 34, BACK = 6, /* teeth bite from above: the edge at her side stands a little higher */ LEAN = 0.05, N = FRONT + BACK, turn = (b) => { const n = Math.round(b * N); if (n > FRONT) return Math.PI * (1 + (n - FRONT) / BACK); const q = n / FRONT; return mix(Math.acos(1 - 2 * q), Math.PI * q, 0.18); }, bite = (y) => { const e = Math.max(-1, Math.min(1, y / Y)); return END - 0.19 * (1 - e * e) - 0.062 * Math.abs(Math.sin((e * 0.5 + 0.5) * 4 * Math.PI)) - 0.1 * Math.abs(e) ** 5; };
  h.net(8, N, (a, b) => { const w = turn(b), [ye, ze] = across(END, w), far = bite(ye) + LEAN * Math.max(0, ze), x = mix(-1, far, a ** 0.8), [y, z] = across(x, w); return lies(x, y, z); }, (a, b) => { const s = Math.sin(turn(b)), x = mix(-1, 0.3, a ** 0.8); return s < -0.12 ? skin(0.5 + 0.4 * x, 0.4) : tint(DEEP, LIGHT, 0.62 + 0.38 * s); }, { trait: [0.12, 0, 0.18, 0], tag: 4, flip: true });
  // The wet flesh inside: the marks of the teeth run through it from front to back, and it is a little hollow.
  h.net(3, N, (a, b) => { const w = turn(b), [y0, z0] = across(END, w), x0 = bite(y0) + LEAN * Math.max(0, z0), [y1, z1] = across(x0, w), k = 1 - a; return lies(mix(x0, bite(y1 * k) + LEAN * Math.max(0, z1 * k), smooth(a * 1.5)) - 0.045 * smooth(a * 1.5), y1 * k, z1 * k); }, (a) => tint(DEEP, LIGHT, 0.95 - 0.35 * smooth(a * 1.2)), { trait: [0.09, 0, 0.3, 0], tag: 4, flip: true });
  return h;
}
/** One square of the fruit, for the piece that hops out of the bowl. */
export function square(size = 0.03) { const h = new Heap(); h.net(6, 12, (a, b) => { const [k, up] = [[0, -1], [0.86, -0.96], [1, -0.8], [1, 0.8], [0.86, 0.96], [0, 1]][Math.min(5, Math.round(a * 6))], q = b * TAU, c = Math.cos(q), s = Math.sin(q), box = Math.min(1.2, 1 / Math.max(Math.abs(c), Math.abs(s))); return [c * box * k * size, up * size, s * box * k * size]; }, (a) => tint(DEEP, LIGHT, 0.45 + 0.55 * a), { trait: [0.12, 0, 0.16, 0], tag: 4 }); return h; }
/** The drop of juice on her chin. */
export function tear() { const h = new Heap(); h.lathe([[0, -0.5], [0.3, -0.42], [0.44, -0.2], [0.42, 0.05], [0.26, 0.4], [0.1, 0.72], [0, 0.9]], [0, 0, 0], tint('#e87a08', '#ffb030', 0.4), { across: 10, trait: [0.05, 0, 0.2, 0], tag: 5 }); return h; }
