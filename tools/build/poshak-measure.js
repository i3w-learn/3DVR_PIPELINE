/**
 * The bodies of "Our clothes" (app/src/builders/poshak*.js) as measures, in metres: how tall, how wide at each height, where the joints are.
 *
 * Everybody stands with the feet on y = 0 and looks along +z; +x is to THEIR left. The arms hang a little away from the sides (`HANG`).
 * poshak-cloth.js sews clothes round them, poshak-body.js makes the skin; both ask here, so that they fit.
 */
import { add, clamp, clamp01, dot, len, limb, melt, mix, ramp, sub } from './poshak-form.js';

/** How far the arms stand off while they are tied to their bones. */
export const HANG = 0.8;

/** `rings`: [height, half width, half depth, how far forward the middle is]. `R`: half the width of the head. */
export const BODIES = {
  child: {
    tall: 1.06, R: 0.132, eyes: 0.912, neck: 0.775, waist: 0.565, hip: 0.445, knee: 0.2485, ankle: 0.052, legX: 0.056, shoulder: [0.106, 0.721, -0.004], upper: 0.136, fore: 0.136, arm: [0.0305, 0.027, 0.019], leg: [0.062, 0.044, 0.028], foot: 0.15, sit: 0.4,
    rings: [[0.4, 0.092, 0.074, -0.002], [0.445, 0.106, 0.087, -0.004], [0.5, 0.109, 0.091, 0], [0.555, 0.103, 0.089, 0.006], [0.61, 0.101, 0.084, 0.006], [0.66, 0.104, 0.079, 0.003], [0.7, 0.106, 0.072, 0], [0.73, 0.09, 0.059, -0.003], [0.751, 0.061, 0.05, -0.004], [0.772, 0.0405, 0.041, -0.003], [0.8, 0.037, 0.038, 0.002], [0.84, 0.037, 0.038, 0.006]],
  },
  mother: {
    tall: 1.6, R: 0.126, eyes: 1.459, neck: 1.33, waist: 1.0, hip: 0.815, knee: 0.445, ankle: 0.075, legX: 0.082, shoulder: [0.15, 1.236, -0.012], upper: 0.248, fore: 0.248, arm: [0.041, 0.035, 0.0225], leg: [0.09, 0.056, 0.034], foot: 0.225, sit: 0.75,
    rings: [[0.74, 0.14, 0.105, -0.01], [0.82, 0.162, 0.122, -0.014], [0.9, 0.158, 0.118, -0.01], [0.97, 0.134, 0.1, 0], [1.02, 0.122, 0.092, 0.004], [1.08, 0.126, 0.094, 0.008], [1.14, 0.136, 0.108, 0.02], [1.18, 0.14, 0.108, 0.02], [1.225, 0.144, 0.088, 0.004], [1.265, 0.134, 0.068, -0.01], [1.295, 0.092, 0.056, -0.014], [1.318, 0.056, 0.05, -0.012], [1.35, 0.046, 0.046, -0.006], [1.4, 0.045, 0.045, 0.004]],
  },
};

/** The measures at a height, softly between the rings. */
export function ringAt(rings, y) {
  let i = 0; while (i < rings.length - 2 && y > rings[i + 1][0]) i += 1; const a = rings[i], b = rings[i + 1], k = clamp01((y - a[0]) / (b[0] - a[0])), p = rings[Math.max(0, i - 1)], q = rings[Math.min(rings.length - 1, i + 2)], out = [y];
  for (let c = 1; c < 4; c += 1) { const m0 = i ? ((b[c] - p[c]) / (b[0] - p[0])) * (b[0] - a[0]) : b[c] - a[c], m1 = i < rings.length - 2 ? ((q[c] - a[c]) / (q[0] - a[0])) * (b[0] - a[0]) : b[c] - a[c], k2 = k * k, k3 = k2 * k; out.push((2 * k3 - 3 * k2 + 1) * a[c] + (k3 - 2 * k2 + k) * m0 + (-2 * k3 + 3 * k2) * b[c] + (k3 - k2) * m1); } return out;
}
/** A tube through the rings, `more` wider everywhere: about the distance to it. `n` 2 is an oval, more is squarer. */
export function tube(rings, x, y, z, more = 0, n = 2.3) {
  const lo = rings[0][0], hi = rings[rings.length - 1][0], h = clamp(y, lo, hi), [, w0, d0, c] = ringAt(rings, h), w = w0 + more, d = d0 + more, a = Math.abs(x) / w + 1e-6, b = Math.abs(z - c) / d + 1e-6, s = a ** n + b ** n, f = s ** (1 / n), g = s ** (1 / n - 1), q = Math.hypot((g * a ** (n - 1)) / w, (g * b ** (n - 1)) / d);
  // Where the tube narrows quickly (the shoulders) the way to it is shorter than straight in.
  const e = 0.006, [, w1] = ringAt(rings, clamp(h + e, lo, hi)), [, w2] = ringAt(rings, clamp(h - e, lo, hi)), lean = (w2 - w1) / (2 * e), side = ((f - 1) / Math.max(q, 1e-6)) / Math.hypot(1, lean * clamp01(a)), over = Math.max(lo - y, y - hi); return over > 0 ? (side > 0 ? Math.hypot(side, over) : Math.max(side, over)) : Math.max(side, Math.max(lo - y, y - hi));
}
/** An arm's frame: `s` 1 her left. */
export const armOf = (B, s) => { const S = [B.shoulder[0] * s, B.shoulder[1], B.shoulder[2]], d = [s * Math.sin(HANG), -Math.cos(HANG), 0], elbow = add(S, d, B.upper), wrist = add(elbow, d, B.fore); return { S, d, elbow, wrist, along: (p) => dot(sub(p, S), d), off: (p) => { const q = sub(p, S), a = dot(q, d); return len(...sub(q, d.map((v) => v * a))); } }; };
export const legOf = (B, s) => ({ top: [B.legX * s, B.hip, -0.002], knee: [B.legX * s, B.knee, 0.003], ankle: [B.legX * s, B.ankle, -0.002] });
export const armSkin = (B, s) => { const A = armOf(B, s); return ([x, y, z]) => melt(limb(x, y, z, A.S, A.elbow, B.arm[0], B.arm[1]), limb(x, y, z, A.elbow, A.wrist, B.arm[1], B.arm[2]), 0.01); };
export const legSkin = (B, s) => { const L = legOf(B, s); return ([x, y, z]) => melt(limb(x, y, z, L.top, L.knee, B.leg[0], B.leg[1]), limb(x, y, z, L.knee, L.ankle, B.leg[1], B.leg[2]), 0.012); };
/** The whole body without head, hands and feet: what clothes lie on. */
export function bodyOf(B) { const A = [armSkin(B, 1), armSkin(B, -1)], L = [legSkin(B, 1), legSkin(B, -1)]; return (p) => { const s = p[0] >= 0 ? 0 : 1; let d = tube(B.rings, p[0], p[1], p[2]); if (p[1] < B.hip + 0.12) d = melt(d, L[s](p), 0.02); return melt(d, A[s](p), 0.02); }; }

/** The bones that clothes are tied to, and where each turns. */
export const BONES = ['hips', 'chest', 'armL', 'foreL', 'armR', 'foreR', 'thighL', 'shinL', 'thighR', 'shinR', 'head', 'footL', 'footR', 'handL', 'handR'];
/**
 * How much each bone moves a place of the cloth. `how.legs`: 0 it hangs from the hips (a skirt), 1 it goes with each leg (trousers).
 */
export function ties(B, p, how = {}) {
  const w = new Float32Array(BONES.length), s = p[0] >= 0 ? 1 : -1, A = armOf(B, s), dT = tube(B.rings, ...p), dA = limb(...p, A.S, add(A.wrist, A.d, 0.3), B.arm[0], B.arm[2]), a = A.along(p), k = B.tall / 1.06;
  let arm = how.sleeves === false ? 0 : ramp(-0.03 * k, 0.035 * k, dT - dA) * ramp(-0.045 * k, 0.03 * k, a); if (p[1] < B.waist && how.sleeves !== 'long') arm = 0;
  const fore = ramp(B.upper - 0.035 * k, B.upper + 0.035 * k, a), chest = ramp(B.waist - 0.05 * k, B.waist + 0.06 * k, p[1]), L = s > 0 ? 2 : 4, G = s > 0 ? 6 : 8;
  w[L] = arm * (1 - fore); w[L + 1] = arm * fore; const rest = 1 - arm; const head = how.hood ? rest * ramp(B.neck - 0.012 * k, B.neck + 0.05 * k, p[1]) : 0; w[10] = head; w[1] = rest * chest - head; let low = rest * (1 - chest); const legs = (how.legs ?? 0) * ramp(B.hip + 0.03 * k, B.hip - 0.06 * k, p[1]);
  if (legs > 0) { const mid = mix(0.5, 1, ramp(0, 0.022 * k, Math.abs(p[0]))), shin = (how.shins ?? 1) * ramp(B.knee + 0.035 * k, B.knee - 0.035 * k, p[1]), O = s > 0 ? 8 : 6, go = low * legs; w[G] += go * mid * (1 - shin); w[G + 1] += go * mid * shin; w[O] += go * (1 - mid) * (1 - shin); w[O + 1] += go * (1 - mid) * shin; low -= go; }
  w[0] = low; return w;
}
