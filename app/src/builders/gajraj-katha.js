/**
 * The story of the things in Hathi Raja's lane (gajraj.js), beat by beat: the basket over the food, the plate and its
 * puris, the wooden chair, the squirrel, the small plate of ladoos. Only numbers; who moves them reads the same ones, so
 * a hand is always where its thing is. `things(step, b, won)` gives all of it at beat `b` of a step; `won` is the beat at
 * which the question of the step was answered.
 */
import { ASIDE, BOWL, Khana, PURIS, SWEET, onTable } from './gajraj-khana.js';
import { TAU, after, along, clamp01, during, mix, nudge, smooth, some } from './gajraj-stuff.js';

const HOME = Khana.home();
/** Where the chair waits by the house, and where he sits on it. */
export const CHAIR = { waits: [2.55, -4.70, -0.5], stands: [1.80, -4.00, -1.20] };
/** How far he sits when he sits on it, and when it lies folded on the sand. */
export const ON = 0.82, LOW = 1.66;
/** Step 5: the basket is lifted, the first puri, a dip in the halwa, the mouth; and after the answer the whole pile. */
export const EAT = { lifts: 0.3, up: 2.0, down: 4.6, takes: 5.8, dips: 7.7, eats: 9.9, sweeps: 2.7, all: 5.7, shows: 7.4 };
/** Step 6: the boy pushes the chair, pats the cushion; the king turns round and sits down very slowly. */
export const SIT = { push: 4.0, there: 8.6, pats: [9.4, 10.5], turns: 8.6, turned: 15.4, sinks: 15.0, sits: 21.6 };
/** Step 7: three times "चर"; then the chair holds its breath, and goes down. */
export const CREAK = { cries: [4, 5, 6], folds: 10.4, lands: 14.6, laughs: 17.6 };
/** Step 8, in beats of its own count: a round has six lines of eight beats; the second one comes 64 beats after the first. */
export const ROUND = 64, ALL = { rises: -4.2, stands: 1.6, puri: 27.8, given: 31.4, eaten: 33.8, turns: 35.2, sinks: 38.4, sits: 43.4, cries: [48, 49, 50], folds: 51.0, lands: 54.2, up: 56.6, free: 60.2, rides: 58.2, closed: 60.0, high: 62.0, lowers: 64.9, down: 67.0, logs: 58.0 };
/** Step 9, in seconds: he waves from his chair, gets up, eats the ladoos, and goes. */
export const BYE = { waves: 0.7, waved: 3.8, rises: 3.4, stands: 5.6, takes: 6.9, eats: 8.1, goes: 9.2, dish: [2.8, 5.6] };
/** The plate of ladoos: from the table into the boy's hands, before the great trunk, and empty at his side. */
const DISH = [[BYE.dish[0], [...onTable(SWEET[0], 0.014, SWEET[1]), 0]], [BYE.dish[0] + 0.7, [1.82, 0.70, -2.44, 0.4]], [BYE.dish[1], [0.56, 0.68, -2.25, -0.8]], [BYE.goes - 0.4, [0.56, 0.68, -2.25, -0.8]], [BYE.goes + 0.8, [0.96, 0.60, -2.18, -0.6]]];
const dishAt = (t) => { if (t <= DISH[0][0]) return DISH[0][1]; for (let n = 1; n < DISH.length; n += 1) if (t < DISH[n][0]) { const k = smooth((t - DISH[n - 1][0]) / (DISH[n][0] - DISH[n - 1][0])); return DISH[n][1].map((v, i) => mix(DISH[n - 1][1][i], v, k)); } return DISH.at(-1)[1]; };

const FOLDED = 1 - Math.cos(1.32), fold = (k) => (1 - Math.cos(1.32 * k)) / FOLDED, heavy = (k) => { const c = clamp01(k); return c * c * (0.45 + 0.55 * c); };
/** He lets himself down: slowly, a little stop half way, and the last of it a sigh. */
const sinking = (b, from, to) => { const k = clamp01((b - from) / (to - from)); return 0.52 * smooth(k / 0.52) + 0.48 * smooth((k - 0.50) / 0.50); };
/** How the ground and the seat give at a cry of the chair. */
const jolt = (b, at) => { const a = b - at; return a <= 0 ? 0 : Math.exp(-a * 3.2) * Math.min(1, a * 14); };

/** How far the chair has folded: 0 stands, 1 lies flat. */
function folds(act, b) {
  if (act === 'creak') return heavy((b - CREAK.folds) / (CREAK.lands - CREAK.folds)); if (act !== 'together') return 0;
  if (b < 20) return 1 - after(b, 0.4, 2.6); return heavy((b - ALL.folds) / (ALL.lands - ALL.folds)) * (1 - after(b, ALL.up, 1.8));
}
/** How far he sits: 0 stands, ON on the chair, LOW on the sand. */
export function sits(act, b) {
  const low = (LOW - ON) * fold(folds(act, b)); if (act === 'sit') return ON * sinking(b, SIT.sinks, SIT.sits); if (act === 'creak') return ON + low + CREAK.cries.reduce((s, c, n) => s + (0.05 + 0.02 * n) * jolt(b, c) + 0.012 * after(b, c, 0.2), 0) * (1 - fold(folds(act, b)));
  if (act === 'bye') return ON - ON * after(b * 0.44, BYE.rises, BYE.stands - BYE.rises); if (act !== 'together') return 0;
  if (b < 20) return LOW * (1 - after(b, ALL.rises, ALL.stands - ALL.rises)); const c = b - (b > 70 ? ROUND : 0), down = ON * sinking(c, ALL.sinks, ALL.sits); if (b > 70) return down + 0.035 * ALL.cries.reduce((s, n) => s + jolt(c, n), 0);
  return b < ALL.up ? down + low + ALL.cries.reduce((s, n) => s + 0.06 * jolt(b, n), 0) : LOW * (1 - after(b, ALL.up, ALL.free - ALL.up));
}
/** How the great bump and the cries shake everybody at beat `b`: 0 to 1. */
export const bumps = (act, b) => { const at = act === 'creak' ? [[CREAK.lands, 1], ...CREAK.cries.map((c) => [c, 0.28])] : act === 'together' ? [[ALL.lands, 1], ...ALL.cries.map((c) => [c, 0.25]), [115.5, 0.8], [116, 1]] : []; let k = 0; for (const [n, much] of at) { const a = (b - n) * 0.44; if (a > 0) k += much * Math.exp(-a * 3.6) * clamp01(a * 16); } return Math.min(1, k); };

const PUSH = along([[SIT.push, ...CHAIR.waits], [SIT.there, ...CHAIR.stands]]), ZERO = [0, 0, 0, 0];
function chair(act, b, before) {
  if (before) return { at: CHAIR.waits, lean: 0, side: 0, bend: ZERO, pegs: [0, 0, 0], cushion: [0, 0, 0, 0, 0], logs: 0, hop: 0, roll: 0 };
  const o = { at: CHAIR.stands, lean: 0, side: 0, bend: ZERO, pegs: [0, 0, 0], cushion: [0, 0, 0, 0, 0], logs: 0, hop: 0, roll: 0 }, on = clamp01((sits(act, b) - 0.62) / 0.20); o.cushion = [0, 0, 0, 0, 0.78 * on];
  if (act === 'sit') { const p = PUSH(b), going = during(b, SIT.push, SIT.there, 0.5); o.at = [p.x, p.z, p.turn]; o.hop = 0.018 * Math.abs(Math.sin(b * Math.PI)) * going; o.roll = 0.020 * Math.sin(b * Math.PI) * going + 0.05 * Math.sin((b - SIT.there) * 7) * Math.exp(-Math.max(0, b - SIT.there) * 2) * (b > SIT.there ? 1 : 0); for (const at of SIT.pats) o.cushion[4] += 0.35 * nudge(b, at, 0.8); }
  const cry = act === 'creak' ? CREAK.cries : act === 'together' && b > 20 && b < 70 ? ALL.cries : null, F = folds(act, b);
  if (cry) {
    const [p, q, r] = cry.map((c) => after(b, c, 0.14)), [P, Q, R] = cry.map((c) => jolt(b, c)), up = act === 'together' ? 1 - after(b, ALL.up, 1.8) : 1, own = [0.24 * p + 0.06 * r + 0.10 * P, 0.05 * q + 0.10 * r + 0.06 * R, 0.05 * p + 0.10 * r + 0.05 * R, 0.24 * q + 0.08 * r + 0.10 * Q];
    o.bend = own.map((v) => mix(v * up, 1, F)); const s = (1 - F) * up; o.lean = (0.040 * p - 0.050 * q + 0.055 * r) * s; o.side = (-0.045 * p + 0.085 * q - 0.045 * r) * s; o.pegs = cry.map((c) => clamp01((b - c) / 1.9) * up); o.hop = 0.012 * (P + Q + R);
  } else if (F > 0) o.bend = [F, F, F, F]; if (act === 'together' && b < 20) o.pegs = [0, 1, 2].map(() => 1 - after(b, 0.4, 2.0));
  if (act === 'bye') o.logs = 6; if (act === 'together') { o.logs = clamp01((b - ALL.logs) / 8.4) * 6; const k = o.logs % 1; if (o.logs > 0 && o.logs < 6) o.hop += 0.014 * nudge(k, 0.0, 0.5); if (b > 70) o.hop += 0.008 * ALL.cries.reduce((s, n) => s + jolt(b - ROUND, n), 0); }
  return o;
}

/**
 * Her way along the front edge of the table, from her corner to the one beside the chair: she wants to see it from near.
 * So she sits right there when it creaks. A hop from place to place: [x, z] of the table.
 */
const EDGE = [[0.415, 0.175], [0.20, 0.250], [0.00, 0.255], [-0.19, 0.250], [-0.45, -0.10]], GOES = 9.4, BACK = 37, HOP = 1.3;
/** Where she is `k` hops along that way, how high, and which way she looks. */
const hopped = (k) => { const n = Math.min(EDGE.length - 2, Math.floor(k)), f = Math.min(1, k - n), e = smooth(clamp01((f - 0.12) / 0.76)), [p, q] = [EDGE[n], EDGE[n + 1]]; return { x: mix(p[0], q[0], e), z: mix(p[1], q[1], e), high: 4 * e * (1 - e) * (n === 3 ? 0.085 : 0.035), run: clamp01(Math.min(k, EDGE.length - 1 - k) * 3) }; };
/** The squirrel: on the table beside the bowl; what frightens her makes her leap. `at` and `turn` are of the table. */
function squirrel(act, b, clock) {
  const o = { at: onTable(0.415, 0.004, 0.175), turn: -0.65, up: 1, look: [0.35 * Math.sin(clock * 0.7) * smooth(Math.sin(clock * 0.31) * 2), 0.05], tail: 1, hop: 0, nib: smooth(Math.sin(clock * 0.8) * 3 + 0.8), flick: 0, nut: 1 };
  const leap = (at, high, long = 1.1) => { const k = (b - at) / long; if (k > 0 && k < 1) { o.hop = Math.max(o.hop, 4 * high * k * (1 - k)); o.nib = 0; o.up = mix(o.up, 0.35, Math.sin(Math.PI * k)); } }, scared = (from, to) => { const k = during(b, from, to, 0.6); o.nib *= 1 - k; o.flick = Math.max(o.flick, k); o.look = [mix(o.look[0], -0.75, k), mix(o.look[1], 0.15, k)]; };
  const way = act === 'sit' ? clamp01((b - GOES) / (HOP * 4)) : act === 'creak' ? 1 - clamp01((b - BACK) / (HOP * 4)) : 0; if (way > 0) { const w = hopped(way * 4), back = act === 'creak'; o.at = onTable(w.x, 0.004, w.z); o.hop = w.high; o.turn = mix(mix(-0.65, -0.95, way), back ? 0.9 : -1.9, w.run); o.up = mix(1, 0.35, w.run); o.nib *= 1 - w.run; o.tail = mix(o.tail ?? 1, 0.1, w.run); }
  if (act === 'creak') { CREAK.cries.forEach((c, n) => leap(c + 0.05, 0.10 + 0.05 * n)); scared(3.9, 17); leap(CREAK.lands, 0.30, 1.7); for (let n = 0; n < 6; n += 1) leap(CREAK.laughs + 0.6 + n * 1.5, 0.07, 1.2); }
  if (act === 'eat') { scared(EAT.lifts - 0.6, EAT.lifts + 3); o.up = 1 - 0.8 * during(b, EAT.lifts - 0.4, EAT.lifts + 2.2, 0.5); }
  if (act === 'together') { for (let n = 4; n < 116; n += 2) if (!(n > 45 && n < 56)) leap(n, 0.07, 1.3); ALL.cries.forEach((c, n) => leap(c + 0.05, 0.10 + 0.04 * n)); scared(47.9, 56); leap(ALL.lands, 0.28, 1.7); leap(115.5, 0.10, 1.2); leap(117, 0.12, 1.3); }
  if (act === 'bye') { o.nib *= 0.3; o.flick = 0.5 * during(b, 2, 9, 1); for (const n of [3, 5, 7, 24, 26, 28]) leap(n, 0.07, 1.3); }
  return o;
}

/** Everything at beat `b` of a step; mixed out of the last step by gajraj.js. */
export function things(step, b, won, clock) {
  const { act } = step, n = ['hello', 'march', 'swing', 'home', 'eat', 'sit', 'creak', 'together', 'bye'].indexOf(act), C = HOME.cover, P = HOME.plate, w = b - won, all = Array.from({ length: PURIS }, (_, i) => i);
  const o = { cover: C, plate: P, left: all.map(() => (n < 4 ? 1 : 0)), puff: all.map(() => (n < 4 ? 0.25 : 1)), tip: all.map(() => 0), palm: 0, halwa: n < 4 ? 1 : n < 7 ? 0.72 : 1, steam: 0, chair: chair(act, b, n < 5), squirrel: squirrel(act, b, clock), dish: act === 'bye' ? dishAt(b * 0.44) : DISH[0][1] };
  const lying = [ASIDE[0], 0, ASIDE[2], C[3] + 0.5, 0]; if (n > 4) o.cover = lying;
  if (act === 'eat') {
    // Up with both hands, and round to the sand beside the table.
    const u = after(b, EAT.lifts, EAT.up - EAT.lifts), k = after(b, EAT.up - 0.2, EAT.down - EAT.up); o.cover = C.map((v, i) => mix(v, lying[i], i === 1 ? smooth((k - 0.25) / 0.75) : k)); o.cover[1] += 0.185 * u * (1 - smooth((k - 0.35) / 0.65)); o.cover[4] = 0.30 * Math.sin(Math.PI * k);
    o.puff = all.map((i) => { const v = clamp01((b - EAT.lifts - 0.7 - 0.30 * i) / 1.3); return 0.25 + 0.75 * (v <= 0 ? 0 : v >= 1 ? 1 : 1 + 2.4 * (v - 1) ** 3 + 1.4 * (v - 1) ** 2); }); o.steam = after(b, EAT.lifts + 0.6, 1.4) * (1 - 0.65 * after(b, 14, 6)); o.halwa = 1 - 0.28 * after(b, EAT.dips - 0.4, 0.7);
    o.left = all.map((i) => (i === 8 ? 1 - after(b, EAT.takes - 0.06, 0.12) : 1 - after(w, EAT.sweeps + 0.05 * i - 0.06, 0.12))); o.tip = all.map((i) => (i === 8 ? during(b, EAT.takes - 0.06, EAT.eats + 0.25, 0.12) * (1 - after(b, EAT.eats - 0.15, 0.35)) : after(w, EAT.sweeps + 0.05 * i - 0.06, 0.12) * (1 - after(w, EAT.all + 0.16 * i, 0.4))));
    const up = after(w, EAT.shows, 1.3); o.plate = P.map((v, i) => mix(v, [P[0] + 0.14, 0.735, P[2] - 0.15, -0.20, 1.0][i], up)); o.plate[1] += 0.03 * Math.sin(Math.PI * up);
  }
  if (act === 'together' || act === 'bye') {
    // On the first beats a new pile rises, one puri after the other; the top one is fed to him in each round.
    const pop = (from) => { const v = clamp01((b - from) / 1.3); return v <= 0 ? 0 : v >= 1 ? 1 : 1 + 2.4 * (v - 1) ** 3 + 1.4 * (v - 1) ** 2; }; if (act === 'together') { o.left = all.map((i) => pop(-3.6 + 0.62 * i)); o.halwa = mix(0.72, 1, after(b, -3, 3)); o.steam = 0.75 * after(b, -3, 3) * (1 - after(b, 120, 6)); const c = b - (b > 56 ? ROUND : 0), again = b > 56 ? pop(60) : pop(-3.6 + 0.62 * 8); o.left[8] = again * (1 - after(c, ALL.puri - 0.06, 0.12)); o.palm = during(c, ALL.puri - 0.06, ALL.given + 0.06, 0.12); o.tip[8] = during(c, ALL.given - 0.06, ALL.eaten + 0.25, 0.12) * (1 - after(c, ALL.eaten - 0.15, 0.35)); } else { o.left = all.map((i) => (i === 8 ? 0 : 1)); o.steam = 0.3; }
  }
  return o;
}
/** How the steam rises over warm food: `add(x, y, z, size, strong, turn)`. */
export function steam(k, clock, add) { if (k <= 0.02) return; for (const [n, x, z, y] of [[0, 0.09, -0.05, 0.26], [1, BOWL[0], BOWL[1], 0.19]]) for (let i = 0; i < 6; i += 1) { const a = (clock * 0.42 + i / 6 + n * 0.37) % 1, s = Math.sin(clock * 1.3 + i * 2.1 + n) * 0.05 * a, p = onTable(x + s + 0.05 * (some(i, n) - 0.5), y + 0.52 * a, z); add(p[0], p[1], p[2], 0.13 + 0.26 * a, k * 0.34 * Math.sin(Math.PI * a) ** 1.2, some(i, n + 4) * TAU); } }
