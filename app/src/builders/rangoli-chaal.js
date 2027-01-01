/**
 * How the two children of "Patterns" move (rangoli.js): arms that wave, clap, point; walking and running along a
 * way; sitting, lying down and getting up; two hands round a thing. `doer` gives all of it for one child at one second, so that
 * the girl and her friend are moved by the same sums. Registers nothing.
 */
import { HANG, HIPS, SIZE, SMALL, SOLE } from './rangoli-ladki.js';
import { HANDS } from './rangoli-tan.js';
import { TAU, blend, clamp01, during, mix, smooth } from './rangoli-stuff.js';

/** Metres of one unit of this child. */
export const sizeOf = (g) => SIZE * (g.small ? SMALL : 1) * (g.big ?? 1);
const FINGERS3 = [[-0.05, 0.75, 0.8, 0.5], [0.10, -0.03, 0.05, 0.02], [0, -0.03, 0.05, 0.02], [-0.10, -0.02, 0.06, 0.03], [0, 1.25, 1.35, 0.8]];
export const arm = (i, o) => ({ ...HANG[i], lift: 0, head: 0, ...o });
export const REST = [arm(0), arm(1)];
/** A hand that waves (`t`: seconds), hands that clap, arms thrown up, three fingers. */
export const wave = (i, t) => { const s = i ? -1 : 1, w = Math.sin(t * 9.5); return arm(i, { at: [s * (1.36 + 0.10 * w), -0.62, 0.42], along: [s * (0.12 + 0.34 * w), 1, 0.05], palm: [0, 0.02, 1], elbow: [s, -0.8, -0.1], hand: HANDS.open, lift: 0.08 }); };
export const clap = (t) => { const o = 0.5 + 0.5 * Math.cos(t * TAU * 2.6); return [1, -1].map((s, i) => arm(i, { at: [s * (0.15 + 0.32 * o), -1.72, 1.02], along: [s * -0.10, 0.80, 0.55], palm: [-s, 0.05, 0.12], elbow: [s * 0.9, -0.7, -0.2], hand: HANDS.flat })); };
export const cheer = (t) => [1, -1].map((s, i) => arm(i, { at: [s * 1.22, 0.42 + 0.10 * Math.sin(t * 9 + i), 0.12], along: [s * (0.30 + 0.16 * Math.sin(t * 9)), 1, 0], palm: [0, 0, 1], elbow: [s, -0.2, -0.2], hand: HANDS.open, lift: 0.2 }));
export const three = (i, t) => { const s = i ? -1 : 1; return arm(i, { at: [s * 1.24, -0.62 + 0.03 * Math.sin(t * 4), 0.55], along: [s * 0.10, 1, 0.06], palm: [0, 0, 1], elbow: [s * 0.8, -0.9, -0.1], hand: FINGERS3, lift: 0.06 }); };
/** Arm `i` points at a place of the square. */
export function point(i, to, at, turn) { const c = Math.cos(turn), s = Math.sin(turn), dx = (to[0] - at[0]) / SIZE, dz = (to[2] - at[2]) / SIZE, p = [dx * c - dz * s, (to[1] - at[1]) / SIZE + SOLE, dx * s + dz * c], side = i ? -1 : 1, S = [side * 0.62, -1.26, -0.2], d = p.map((v, q) => v - S[q]), l = Math.hypot(...d), u = d.map((v) => v / l); u[2] = Math.max(u[2], 0.16); const n = Math.hypot(...u); return arm(i, { at: S.map((v, q) => v + (u[q] / n) * 1.86), along: u, palm: [0, -0.75, 0.6], elbow: [side * 0.3, -1, 0.1], hand: HANDS.point, lift: 0.12 * Math.max(0, u[1] / n) }); }

/** A walk: how far she has gone (metres) makes the feet; `run`: 0 walking, 1 running. */
export function gait(far, run, on) { const stride = mix(0.62, 0.98, run), p = far / stride, half = (mix(0.155, 0.225, run) / SIZE), feet = [0, 1].map((i) => { const f = (((p + i * 0.5) % 1) + 1) % 1, st = 0.52, k = f < st ? f / st : (f - st) / (1 - st), side = i ? -1 : 1, z = f < st ? mix(half, -half * 1.15, k) : mix(-half * 1.15, half, smooth(k)), up = f < st ? 0 : Math.sin(Math.PI * k) * mix(0.55, 1.15, run), toe = f < st ? -0.55 * smooth((k - 0.62) / 0.38) : mix(-0.75, 0.28, smooth(k)); return { at: [side * 0.27, up * on, z * on], toe: toe * on, out: 0.05 }; }), beat = Math.cos(p * TAU * 2), sw = Math.sin(p * TAU); return { feet, hips: [0, on * (-0.16 - 0.10 * run + 0.09 * beat), 0], bow: on * mix(0.03, 0.14, run), twist: on * 0.12 * sw, arms: [1, -1].map((s, i) => arm(i, { at: [s * 1.0, mix(-2.9, -2.15, run), -0.1 + s * sw * mix(0.7, 1.05, run)], along: [-s * 0.12, mix(-1, 0.05, run), mix(0.15, 1, run)], palm: [-s, -0.1, 0.05], elbow: [s * 0.4, 0, -1], hand: HANDS.soft })) }; }
/** A place on a way, `k` 0 to 1: { at, turn, far, all }. */
export function along(way, k) { const l = [0]; for (let i = 1; i < way.length; i += 1) l.push(l[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][2] - way[i - 1][2])); const all = l.at(-1), on = (d) => { let i = 1; while (i < l.length - 1 && d > l[i]) i += 1; const u = clamp01((d - l[i - 1]) / Math.max(1e-6, l[i] - l[i - 1])); return way[i].map((v, q) => (q === 1 ? mix(way[i - 1][1], v, smooth(u)) : mix(way[i - 1][q], v, u))); }, far = k * all, soft = (d) => { const a = on(Math.max(0, d - 0.16)), b = on(Math.min(all, d + 0.16)), c = on(d); return [(a[0] + b[0] + 2 * c[0]) / 4, (a[1] + b[1] + 2 * c[1]) / 4, (a[2] + b[2] + 2 * c[2]) / 4]; }, p = soft(far), q = soft(Math.min(all, far + 0.12)), o = soft(Math.max(0, far - 0.12)); return { at: p, turn: Math.atan2(q[0] - o[0], q[2] - o[2]), far, all }; }
export const near = (a, b, k) => { const d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + d * k; };


/** A child who stands somewhere and looks at the class. */
export const standing = (at, turn, kids, more = {}) => ({ at: [...at], turn, gaze: [...kids], face: { smile: 0.75 }, arms: [...REST], feet: [{ at: [0.33, 0, -0.04] }, { at: [-0.33, 0, 0.08] }], hips: [0, -0.03, 0], bow: 0, twist: 0, lean: 0, roll: 0, nod: 0, tilt: 0, swing: 0, ...more });
/** Her hips when she sits on something `h` metres above where her feet stand: the thighs lie forward, the shins hang down. */
const JOINT = -3.29, THIGH = 1.92, KNEE = 2.36;
export const seated = (h) => { const y = (h + 0.066) / SIZE, drop = Math.max(-1.2, y - KNEE); return [0, y + SOLE - JOINT, 0.12 - Math.sqrt(THIGH ** 2 - drop ** 2)]; };

/** All that child `g` can be told to do at second `t`. */
export function doer(g, t, kids) {
  const SIZE = sizeOf(g);
  const own = (p) => { const c = Math.cos(g.turn), s = Math.sin(g.turn), dx = (p[0] - g.at[0]) / SIZE, dz = (p[2] - g.at[2]) / SIZE; return [dx * c - dz * s, (p[1] - g.at[1]) / SIZE + SOLE, dx * s + dz * c]; };
  const world = (q) => { const c = Math.cos(g.turn), s = Math.sin(g.turn), x = q[0] * SIZE, z = q[2] * SIZE; return [g.at[0] + x * c + z * s, g.at[1] + (q[1] - SOLE) * SIZE, g.at[2] - x * s + z * c]; };
  const look = (to, k = 1) => { if (k > 0) g.gaze = blend(g.gaze, to, k); }, more = (n, k) => { g.face[n] = Math.max(g.face[n] ?? 0, k); };
  /* on a long way up or down a hand swings out to its side, never past the ears */
  const arms = (list, k = 1) => { if (k > 0) g.arms = g.arms.map((a, q) => { if (!list[q]) return a; const b = blend(a, list[q], k), far = Math.min(1.05, 0.3 * Math.abs(list[q].at[1] - a.at[1])) * 4 * k * (1 - k); return { ...b, at: [b.at[0] + (q ? -far : far), b.at[1], b.at[2]] }; }); };
  /* straight to a place: for a hand that already is before the body */
  const lead = (list, k = 1) => { if (k > 0) g.arms = g.arms.map((a, q) => (list[q] ? blend(a, list[q], k) : a)); };
  const hop = (from, high = 0.5, n = 2, each = 0.36) => { const k = (t - from) / each; if (k <= 0 || k >= n) return; const f = k % 1, up = Math.sin(Math.PI * f), dip = (x) => Math.sin(Math.PI * x) ** 2, bend = f < 0.16 ? (k < 1 ? dip(f / 0.16) * 0.6 : 1 - f / 0.16) : f > 0.84 ? (k > n - 1 ? dip((f - 0.84) / 0.16) * 0.6 : (f - 0.84) / 0.16) : 0; g.hips = [g.hips[0], g.hips[1] - 0.32 * bend, g.hips[2]]; g.feet = g.feet.map((q) => ({ ...q, toe: (q.toe ?? 0) - 0.5 * up })); g.hop = Math.max(g.hop ?? 0, high * up); g.swing += 0.10 * up; };
  /** Runs (or walks) along `way` between two seconds; before that it stands at its beginning, afterwards at its end, turned `will`. */
  const go = (way, from, to, { was = null, will = g.turn, run = 1, free = true, eyes = true } = {}) => {
    const k = clamp01((t - from) / Math.max(0.01, to - from)), e = 0.5 * k + 0.5 * smooth(k), r = along(way, e), on = k <= 0 || k >= 1 ? 0 : smooth(Math.min(k / 0.10, (1 - k) / 0.12)), w = gait(r.far, run, on); g.at = r.at; const first = was ?? r.turn; g.turn = k >= 1 ? will : near(near(first, r.turn, smooth(k / 0.12)), will, smooth((k - 0.84) / 0.16)); if (on <= 0) return k;
    if (eyes) g.gaze = blend([r.at[0] + 3 * Math.sin(g.turn), r.at[1] + 1.1, r.at[2] + 3 * Math.cos(g.turn)], kids, 0.35 + 0.65 * smooth((k - 0.75) / 0.25)); if (free) g.arms = g.arms.map((a, q) => blend(a, w.arms[q], on)); g.feet = g.feet.map((f, q) => blend({ toe: 0, out: 0.12, ...f }, w.feet[q], on)); g.hips = g.hips.map((v, q) => mix(v, w.hips[q], on)); g.bow = mix(g.bow, w.bow, on); g.twist = mix(g.twist, free ? w.twist : 0, on); g.swing += 0.12 * Math.sin((r.far / 0.98) * TAU) * on; more('laugh', 0.5 * run * on); return k;
  };
  /** Sits on something `h` high; `k`: 0 stands, 1 sits. The feet stay where they are. */
  const sit = (h, k = 1) => { if (k <= 0) return; g.seat = [h / SIZE + SOLE, k]; const s = seated(h); g.hips = g.hips.map((v, q) => mix(v, s[q], k)); g.hips[2] -= 0.35 * Math.sin(Math.PI * k); g.bow += 0.42 * Math.sin(Math.PI * k); g.feet = g.feet.map((f, q) => blend(f, { at: [q ? -0.31 : 0.31, 0, 0.0], toe: 0, out: 0.08 }, k)); };
  /** Both hands round something `wide` metres broad whose middle is at `p`. */
  const both = (p, wide, k = 1) => { const q = own(p), r = wide / 2 / sizeOf(g) + 0.10; lead([1, -1].map((s, i) => arm(i, { at: [q[0] + s * r, q[1] - 0.10, q[2] - 0.32], along: [-s * 0.22, 0.12, 1], palm: [-s, 0.05, 0.15], elbow: [s * 0.9, -0.8, -0.5], hand: HANDS.cup, free: 1 })), k); };
  return { own, world, look, more, arms, lead, hop, go, sit, both, during: (a, b, up, down) => during(t, a, b, up, down) };
}
/** Where her hips are in the set, for `sit` and `tip`. */
export const hipOf = (g) => { const SIZE = sizeOf(g), c = Math.cos(g.turn), s = Math.sin(g.turn), x = g.hips[0] * SIZE, z = (HIPS[2] + g.hips[2]) * SIZE; return [g.at[0] + x * c + z * s, g.at[1] + (HIPS[1] + g.hips[1] - SOLE) * SIZE, g.at[2] - x * s + z * c]; };
