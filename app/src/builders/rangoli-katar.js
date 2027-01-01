/**
 * The rows of "Patterns" (rangoli.js): where every thing of a row is at every second. A thing comes to its place exactly at
 * its spoken word, and every row has its own way to come: balls roll down a wooden slide and along the groove till they rock in
 * their hollows; pots and fruit are lifted over the wall and hop down; flowers grow out of their cups; a car and a duck
 * drive on their wheels; blocks fall one on the other; marigolds slide along their string. Only sums of the step's second; nothing is remembered. Registers nothing.
 */
import { BENCH, PLACES, SHELF, rests } from './rangoli-chauki.js';
import { APPLE, BALL, POT } from './rangoli-cheez.js';
import { BRICK, CUBE, TEDDY } from './rangoli-khilona.js';
import { TAU, V, after, clamp01, mix, smooth } from './rangoli-stuff.js';

/** What each name of the plan is: which shape, how large, how high its middle or foot is over the stone, and how it is turned. */
export const KINDS = {
  red: { shape: 'red', size: 1, lift: BALL, wide: BALL * 2, tall: BALL * 2, round: true, ball: true }, blue: { shape: 'blue', size: 1, lift: BALL, wide: BALL * 2, tall: BALL * 2, round: true, ball: true }, green: { shape: 'green', size: 1, lift: BALL, wide: BALL * 2, tall: BALL * 2, round: true, ball: true },
  big: { shape: 'pot', size: 1, lift: -0.012, wide: 0.5, tall: POT.big }, small: { shape: 'pot', size: POT.small / POT.big, lift: -0.008, wide: 0.32, tall: POT.small },
  marigold: { shape: 'marigold', size: 1, lift: -0.012, wide: 0.28, tall: 0.44, grow: true }, rose: { shape: 'rose', size: 1, lift: -0.012, wide: 0.28, tall: 0.44, grow: true },
  teddy: { shape: 'bear', size: TEDDY, lift: -0.012, wide: 0.24, tall: TEDDY }, car: { shape: 'car', size: 1, lift: -0.003, wide: 0.3, tall: 0.31, ride: true }, duck: { shape: 'duck', size: 1, lift: -0.006, wide: 0.24, tall: 0.345, ride: true },
  ...Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`b${n}`, { shape: 'pile', pile: n, size: 1, lift: -0.002, wide: BRICK, tall: n * CUBE }])),
  orange: { shape: 'genda', size: 0.94, lift: 0.165, wide: 0.31, tall: 0.31, round: true, bead: true }, yellow: { shape: 'yellow', size: 0.94, lift: 0.165, wide: 0.31, tall: 0.31, round: true, bead: true },
  lamp: { shape: 'lamp', size: 1, lift: -0.014, wide: 0.24, tall: 0.27 }, flower: { shape: 'genda', size: 1, lift: 0.155, wide: 0.33, tall: 0.33, round: true },
  apple: { shape: 'apple', size: 1, lift: 0.128, wide: APPLE * 2, tall: 0.33, round: true, dish: true }, banana: { shape: 'banana', size: 1.12, lift: 0.0, wide: 0.34, tall: 0.26, dish: true, thief: true },
};
/** How much larger the things are in their places with a headset on: from there the row is farther off. */
export const LARGER = { red: 1.29, blue: 1.29, green: 1.29, big: 1.04, small: 1.24, marigold: 1.12, rose: 1.12, teddy: 1.14, car: 1.14, duck: 1.24, orange: 1.36, yellow: 1.36, lamp: 1.4, flower: 1.27, apple: 1.26, banana: 1.2, dish: 1.15, cup: 1.12 };
/** The wooden slide at the right end of the row, seen from the side: where the lowest point of a ball runs, from the flat place at the top down into the groove. */
export const TRACK = [[2.02, 0.40], [1.95, 0.398], [1.86, 0.36], [1.77, 0.265], [1.68, 0.13], [1.60, 0.035], [1.53, 0.004], [1.47, -0.002]].map(([x, y]) => [x, BENCH.top + y]);
export const SLIDE = new THREE.CatmullRomCurve3(TRACK.map(([x, y], i) => { const a = TRACK[Math.max(0, i - 1)], b = TRACK[Math.min(TRACK.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return V(x - ((a[1] - b[1]) / l) * BALL * (i ? 1 : 0), y + ((a[0] - b[0]) / l) * BALL, BENCH.z); }), false, 'catmullrom', 0.5);
const DOWN = SLIDE.getLength(), FAST = 2.9, FALL = 0.46, LAST = SLIDE.getPointAt(1).x, TOSS = 0.34, OVER = [1.60, 1.70, -1.985];
/** How long ball `n` (0 to 5) is on its way. */
export const onWay = (n) => TOSS + FALL + (2 * (LAST - PLACES[n])) / FAST;
/** Where a ball is `u` seconds after it was let go: [x, y, z] and how far it has rolled. */
function rolls(n, u) {
  if (u < TOSS) { const p = SLIDE.getPointAt(0); return { at: hop(OVER, [p.x, p.y, p.z], u / TOSS, 0.05), far: -0.25 * (1 - u / TOSS) }; } u -= TOSS; const far = LAST - PLACES[n], T = (2 * far) / FAST; if (u < FALL) { const k = Math.max(0, u / FALL), s = k ** ((FAST * FALL) / DOWN), p = SLIDE.getPointAt(clamp01(s)); return { at: [p.x, p.y, p.z], far: s * DOWN }; }
  const v = Math.min(1, (u - FALL) / T), over = u - FALL - T, rock = over > 0 ? 0.021 * Math.exp(-over * 4.6) * Math.sin(over * TAU * 1.55) : 0, x = LAST - far * (1 - (1 - v) ** 2) - rock; return { at: [x, BENCH.top + BALL - rests(x, BALL), BENCH.z], far: DOWN + LAST - x };
}
/** How a ball is turned that has rolled `far` along the bench to the left: it never slips. Each begins turned its own way. */
export const spun = (far, n) => new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), far / BALL).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5 * Math.sin(n * 2.1 + 0.7), 0.55 * Math.cos(n * 1.7), 0.9 * n)));

/** Where thing `n` of a row stands: six places, or for the towers of blocks five between them. */
export const FIVE = [-1.28, -0.78, -0.28, 0.22, 0.72], xOf = (kind, n) => (KINDS[kind].pile ? FIVE[n] : PLACES[n]);
/** From where a thing is lifted (behind the wall), where it is held over the wall. */
export const BACK = { low: 1.10, z: -2.10, hold: 1.55, near: -1.995, far: -2.18 };
/** A car or a duck: from the hands to the end of the bench, and on its wheels to its place. */
const START = 1.72, rides = (n) => 0.45 + 0.42 * Math.sqrt(START - PLACES[n]) * 1.15, wayOf = (kind, n) => (KINDS[kind].ball ? onWay(n) : TOSS + rides(n));
/** The string of the garland: from the right hand of the girl over the wall, along the six places, and up to the hand of the boy. `f`: 0 at her hand, 1 at his. */
const LINE = [[1.40, 1.66, -1.96], [1.37, 1.54, -1.80], [1.33, 1.38, -1.67], ...[5, 4, 3, 2, 1, 0].map((n) => [PLACES[n], BENCH.top + 0.165, BENCH.z]), [-1.33, 1.38, -1.67], [-1.37, 1.54, -1.80], [-1.40, 1.66, -1.96]], CURVE = new THREE.CatmullRomCurve3(LINE.map((p) => V(...p)), false, 'catmullrom', 0.3), WHERE = PLACES.map((x) => { let a = 0.05, b = 0.95; for (let i = 0; i < 24; i += 1) { const m = (a + b) / 2; if (CURVE.getPointAt(m).x > x) a = m; else b = m; } return (a + b) / 2; });
/** The garland once it is done is held up by the two, high over the row: how far (0 to 1), in `up`. */
export function string(f, up = 0) { const p = CURVE.getPointAt(clamp01(f)); if (up <= 0) return [p.x, p.y, p.z]; const x = mix(1.48, -1.48, f), s = 1 - (2 * f - 1) ** 2; return [mix(p.x, x, up), mix(p.y, 1.78 - 0.27 * s, up) + 0.06 * Math.sin(Math.PI * up), mix(p.z, -1.78 + 0.06 * smooth(s * 3), up)]; }
export const beadAt = (n) => WHERE[n];

/**
 * When thing `n`, that lies in its place at `a`, is lifted (`show`), held (`still`) and let go (`go`). The answer is not to be seen before the voice
 * says it: with `quick` it is lifted and let go in one move.
 */
export function timing(kind, a, n, quick = false) { const K = KINDS[kind], far = K.ball || K.ride, go = a - (far ? wayOf(kind, n) : quick ? 0.36 : 0.46), rise = quick ? 0.24 : far ? 0.42 : 0.5; return { go, rise, show: go - rise - (quick ? 0.02 : far ? 0.2 : 0.12), hop: a - go }; }
/** How long after the first sound of the answer it lies in its place. */
export const late = (kind) => { const K = KINDS[kind]; return K.ball || K.ride ? wayOf(kind, 5) + 0.22 : K.pile ? 0.42 + 0.17 * (K.pile - 1) : K.grow ? 0.5 : K.thief ? 0.72 : 0.58; };
/** Who lifts thing `n` of a row over the wall; '' when it comes by itself. */
export const lifter = (kind, n) => { const K = KINDS[kind]; return K.ball || K.ride ? 'girl' : K.grow || K.pile || K.bead ? '' : kind === 'teddy' ? { 0: 'boy', 3: 'girl' }[n] ?? '' : K.thief ? '' : { 0: 'boy', 5: 'girl' }[n] ?? ''; };
/** A hop from `a` to `b` in one second (k from 0 to 1), `high` over the higher of the two. */
export function hop(a, b, k, high = 0.1) { const top = Math.max(a[1], b[1]) + high, up = Math.sqrt(top - a[1]), down = Math.sqrt(top - b[1]), all = up + down, q = k * all, y = q < up ? top - (up - q) ** 2 : top - (q - up) ** 2; return [mix(a[0], b[0], k), y, mix(a[2], b[2], k)]; }
/** A hop over the wall of the bench, `low` what of the thing is below its middle: it crosses the wall only while it is higher than that. */
export function overWall(a, b, k, low = 0) { const top = Math.max(BENCH.wall + 0.10 + low, Math.max(a[1], b[1]) + 0.06), p = hop(a, b, k, top - Math.max(a[1], b[1])), up = Math.sqrt(top - a[1]), mid = up / (up + Math.sqrt(top - b[1])); return [p[0], p[1], mix(a[2], b[2], smooth((k - mid + 0.2) / 0.4))]; }
/** After it has landed: two small bounces, and it is pressed together a little. */
export const bounce = (u, high = 0.05) => { if (u <= 0) return 0; const a = 0.24, b = 0.15; return u < a ? high * 4 * (u / a) * (1 - u / a) : u < a + b ? high * 0.32 * 4 * ((u - a) / b) * (1 - (u - a) / b) : 0; };
export const pressed = (u) => (u <= 0 ? 0 : 0.10 * Math.exp(-u * 13) * Math.cos(u * 26));
/** The light a thing gives at its word. */
export const lights = (u) => (u < -0.06 ? 0 : smooth((u + 0.06) / 0.1) * Math.exp(-Math.max(0, u - 0.25) * 2.6));
/** How much of a thing is below the point it is told to be at. */
export const under = (kind) => (KINDS[kind].round ? KINDS[kind].tall / 2 : 0);

/** The place of thing `kind` at rest in place `n`. */
export const rest = (kind, n) => { const K = KINDS[kind], x = xOf(kind, n); return [x, K.ball ? BENCH.top + BALL - rests(x, BALL) : BENCH.top + K.lift + (K.dish ? 0.005 : 0), BENCH.z]; };
/**
 * Thing `n` of a row at second `t`; it lies in its place at `a`. `held`: lifted over the wall by one of the two, by the girl from the right, by
 * the boy from the left (else it comes by itself). Gives null while it is not there.
 */
export function coming(kind, n, t, a, held = false, quick = false) {
  const K = KINDS[kind], to = rest(kind, n), own = 0.5 * n + 0.3, u = t - a, still = { at: to, turn: turned(K, own, u), size: K.size, press: 0, u };
  if (K.grow) { if (u < -0.46) return null; const k = smooth((u + 0.46) / 0.46), over = u > 0 ? 0.09 * Math.exp(-u * 5) * Math.sin(u * 15) : 0; return { ...still, size: Math.max(0.03, k ** 1.3 * (1 + over)) }; }
  if (K.pile) { const tops = Array.from({ length: K.pile }, (_, q) => { const v = u + (K.pile - 1 - q) * 0.17, land = v + 0; if (land < -0.44) return null; if (land >= 0) return { up: 0, turn: 0 }; const end = [0, to[1] + q * CUBE, BENCH.z], p = overWall([0, 1.0, BACK.far], end, (land + 0.44) / 0.44); return { up: p[1] - end[1], back: p[2] - end[2], turn: 0.7 * smooth(-land / 0.44) }; }); if (tops.every((q) => !q)) return null; return { ...still, tops, press: 0.6 * pressed(u) }; }
  if (K.bead) { const f = WHERE[n], T = 0.34 + 0.62 * f, k = clamp01((u + T) / T); if (u < -T) return null; const over = u > 0 ? 0.010 * Math.exp(-u * 5) * Math.sin(u * 16) : 0, q = f * (1 - (1 - k) ** 2) + over; return { ...still, at: string(q), f: q, size: K.size * smooth(0.25 + k * 5), turn: [0.95 + 5 * (f - q), 0.2 * Math.sin(own * 5), 0.1 * Math.sin(own * 3)] }; }
  const T = timing(kind, a, n, quick), k = smooth((t - T.show) / T.rise); if (t < T.show && (held || K.ball || K.ride)) return null;
  if (K.ball) { if (t < T.go) { const p = OVER; return { ...still, at: [p[0], mix(1.06, p[1], k), mix(BACK.z, p[2], k)], turn: spun(-0.25, n), held: true }; } const r = rolls(n, t - T.go); return { ...still, at: r.at, turn: spun(r.far, n) }; }
  if (K.ride) { const p = [START - 0.12, 1.56, OVER[2]]; if (t < T.go) return { ...still, at: [p[0], mix(1.0, p[1], k), mix(BACK.z, p[2], k)], turn: [0, 0, 0], roll: 0, held: true }; const v = t - T.go; if (v < TOSS) return { ...still, at: hop(p, [START, to[1], BENCH.z], v / TOSS, 0.06), turn: [0, 0, 0], roll: 0 }; const R = rides(n), q = Math.min(1, (v - TOSS) / R), over = u > 0 ? 0.012 * Math.exp(-u * 5) * Math.sin(u * 11) : 0, x = mix(to[0], START, (1 - q) ** 2) - over, far = START - x; return { ...still, at: [x, to[1], to[2]], turn: [0, 0, kind === 'duck' ? 0.05 * Math.sin(far * 34) * (1 - q) : 0], roll: far, press: 0.3 * pressed(u) }; }
  if (!held) { if (u < -0.66) return null; const v = (u + 0.66) / 0.66, thin = mix(K.shape === 'pot' ? 0.5 : 0.66, 1, smooth((v - 0.58) / 0.4)), p = u < 0 ? overWall([inward(to[0], kind === 'big'), BACK.low - K.tall * 0.5, BACK.far], to, v, under(kind) * thin - 0.05) : [to[0], to[1] + bounce(u), to[2]]; return { ...still, size: K.size * thin, at: p, press: pressed(u) }; }
  /* it is carried beside the head, never before the face: at the ends of the row outside, else inside; and a big thing low, half of it behind the wall */ const x = { 0: -1.52, 3: 0.80, 4: 0.84, 5: 1.55 }[n] ?? 0, up = [x, kind === 'teddy' ? 1.27 : kind === 'big' ? 1.20 : K.shape === 'pot' ? 1.34 : BACK.hold + (K.round ? 0.12 : 0.06), BACK.near - (kind === 'big' ? 0.20 : K.shape === 'pot' ? 0.12 : kind === 'teddy' ? 0.06 : 0)]; if (t < T.go) return { ...still, at: [x, mix(BACK.low - K.tall * 0.5, up[1], k), mix(BACK.z, up[2], k)], held: true };
  if (u < 0) { const v = (t - T.go) / T.hop, p = overWall(up, to, v, under(kind) - 0.04); return { ...still, at: [mix(x, to[0], smooth((v - 0.3) / 0.7)), p[1], p[2]] }; } return { ...still, at: [to[0], to[1] + bounce(u), to[2]], press: pressed(u) };
}
/** How a thing that is no ball is turned: it turns a little while it hops, and a pot rocks on its foot before it stands. */
function turned(K, own, u) { const w = u > 0 ? Math.exp(-u * 5.5) * Math.sin(u * 21) : 0, spin = u < 0 ? -0.9 * smooth(-u / 0.6) : 0; if (K.pile || K.ride) return [0, 0, 0]; if (K.grow) return [0.03 * w, 0.18 * Math.sin(own * 4), 0.05 * w]; switch (K.shape) { case 'banana': return [0, 0.12 * Math.sin(own * 3), 0.07 * w]; case 'lamp': return [0.05 * w, spin, 0.05 * w]; case 'bear': return [0.04 * w, spin * 0.6, 0.05 * w]; case 'genda': case 'yellow': return [0.95 + 0.1 * w, 0.25 * Math.sin(own * 5) + spin, 0.1 * w]; default: return [0.05 * w, own * 1.7 + spin, 0.05 * w]; } }
/** Behind the wall the things keep to the middle, beside the two heads and not before them. */
const inward = (x, big = false) => x * (Math.abs(x) > 0.5 && Math.abs(x) < 1 ? (big ? 0.55 : 0.72) : big || Math.abs(x) > 0.3 ? 0.95 : 0.6);
/** Away again: over the wall; a flower goes back into its cup. `k`: 0 it stands, 1 it is gone. */
export function going(p, k, kind) { if (k <= 0) return p; if (k >= 1) return null; const K = KINDS[kind]; if (K.grow) return { ...p, size: Math.max(0.03, 1 - smooth(k)) }; const thin = mix(1, K.shape === 'pot' ? 0.5 : 0.62, smooth(k * 1.8)), x = p.at[0], out = Math.abs(x) > 1 ? Math.sign(x) * 1.6 : inward(x, kind === 'big'); return { ...p, size: p.size * thin, at: overWall(p.at, [mix(x, out, Math.min(1, k * 2)), 0.95 - (K.round ? 0 : K.tall * 0.5), BACK.far], k, under(kind) * thin - 0.06), press: 0, turn: p.turn?.isQuaternion ? p.turn.clone().premultiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -2.4 * k)) : [p.turn[0] - 0.3 * k, p.turn[1], p.turn[2]] }; }
/** Along the low step from its right end (`side` 1) or its left end (-1), out of sight, to place `x`, `u` seconds after it began; it takes `ALONG` seconds. */
export const ALONG = 0.85;
export function card(kind, x, size, u, n, away = 0, side = 1) {
  const K = KINDS[kind], y = SHELF.y + (K.round ? (K.ball ? BALL : K.lift) * size + (K.ball ? 0 : 0.004) : K.lift * size + 0.004), z = SHELF.z; if (u <= 0) return null; const from = 2.0 * side, k = clamp01(u / ALONG), out = smooth(away), X = (away > 0 ? mix(x, -2.05, out * out) : mix(from, x, 1 - (1 - k) ** 2)), far = from - X, base = { size: K.size * size, press: 0 };
  if (away >= 1) return null; if (K.ball) return { ...base, at: [X, y, z], turn: spun(far / size, n + 3) }; if (K.ride) return { ...base, at: [X, y, z], turn: [0, 0, 0], roll: far }; const hops = away > 0 ? Math.abs(Math.sin(out * TAU)) : k < 1 ? Math.abs(Math.sin(k * TAU)) * (1 - 0.5 * k) : 0, yaw = K.pile || K.bead || K.shape === 'bear' ? 0.10 * (n - 1) : K.grow ? 0.15 * (n - 1) : 0.4 * (n - 1); return { ...base, at: [X, y + 0.11 * hops, z], turn: [K.bead ? 0.95 : 0, yaw + 1.2 * (1 - k), 0], press: k >= 1 ? pressed(u - ALONG) : 0 };
}
export { V, after };

/** The row of the first step, lamp, flower, lamp, flower: thing `n` at second `t`. They hop over the wall one after the other as soon as the lesson begins, and go when `off` has come. */
export function first(kind, n, t, off) { const p = coming(kind, n, t, 0.62 + 0.3 * n); return p && going(p, clamp01((t - off - 0.05 * n) / 0.62), kind); }
