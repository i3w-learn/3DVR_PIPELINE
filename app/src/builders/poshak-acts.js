/**
 * What happens when in "Our clothes" (poshak.js): where everybody stands and walks, what they do with arms, hands and faces, what hangs on the line,
 * who wears what, which weather it is, how near the view is. Every answer is a pure sum of the step, its second and the language that is heard.
 *
 *   times(plan, i, lang)          the moments of a step: `name` (its thing is named), `act` (what it is for), `c0`, `c1` (the wind takes it; it is worn) …
 *   placeOf(who, i, t, T, from)   { x, y, z, turn, spin, leg }: the way on the ground, in whole steps
 *   pose(who, body, i, t, T, clock, place, all)
 *   line(i, t, T, clock, lens)    what hangs on the front line        changes(i, T)   who puts on what, and when
 *   season(i, t, T)               light, snow, rain                    near(i, t, T)   0 to 1: how far the view has gone in
 *
 *   seat(worn)                    in a headset everybody has places of their own (poshak-chashma.js); called before all else of a frame
 *
 * Places are real metres; -z is away from the child, turn 0 looks at the child.
 */
import { armTo, bow, breathe, fingers, namaste, palmTo, rest, stride, turnHand, wave } from './jadu-folk.js';
import { AT } from './poshak-aangan.js';
import * as CHASHMA from './poshak-chashma.js';
import { SEASONS, between } from './poshak-mausam.js';
import { TAU, after, clamp, clamp01, during, mix, ramp, smooth, some, track } from './poshak-stuff.js';

/** The two places in the game (under the cards), the places to wait at (behind to the left, under the word), mother on the veranda, mother beside a piece on the line. */
const GB = [-0.12, -2.12, 0], GG = [0.48, -2.12, -0.05], BW = [-1.18, -2.5, 0.45], GW = [-0.84, -2.68, 0.38], MV = [2.3, -2.3, -0.48], VIA = [1.15, -2.05, -0.25], MR = [1.46, -1.98, -0.3], MB = [0.76, -1.2, -0.42], MB2 = [1.0, -1.2, -0.5];
/** Where each one stands when a step ends: [x, z, turn]. */
const ENDS = {
  boy: [[0.0, -1.33, 0.08], [-0.06, -1.36, 0.85], BW, GB, [-0.16, -1.44, 0.3], GB, GB, [0.04, -1.36, 0.12], GB, [1.2, -2.2, -0.3], [-0.12, -2.2, 0], [-0.34, -1.62, 0.12]],
  girl: [[0.56, -1.33, -0.1], [0.86, -1.36, -0.85], [0.08, -1.36, 0], GG, [0.64, -1.44, -0.35], GG, GG, [0.6, -1.36, -0.1], GG, [1.86, -1.9, -0.55], [0.5, -2.2, -0.05], [0.24, -1.62, -0.05]],
  ma: [[1.06, -1.72, -0.25], [0.42, -2.05, 0], [0.6, -2.05, -0.1], VIA, [0.24, -1.42, 0], MV, MV, VIA, MV, [1.62, -2.5, -0.35], MV, [0.93, -1.82, -0.25]],
};
const STARTS = { boy: [-0.5, -1.2, 0.15], girl: [0.95, -1.2, -0.2], ma: [0.3, -2.6, Math.PI - 0.12] };
/** What each one has on when a step ends. */
export const WORN = { boy: ['summer', 'tee', 'tee', 'kurta', 'kurta', 'school', 'light', 'light', 'light', 'light', 'rain', 'light'], girl: ['lemon', 'lemon', 'frock', 'frock', 'frock', 'schoolgirl', 'lightgirl', 'lightgirl', 'lightgirl', 'lightgirl', 'raingirl', 'wintergirl'], ma: ['kameez', 'kameez', 'kameez', 'kameez', 'saree', 'saree', 'saree', 'shawl', 'shawl', 'saree', 'saree', 'saree'] };
const BEFORE = { boy: 'summer', girl: 'lemon', ma: 'kameez' };
/** How long a piece flies from the line to who puts it on. The old clothes stay on until it has come down all the way (`DOWN` of that time): nobody is ever bare, not even behind the petals. */
const OVER = 1.25; export const DOWN = 0.84;

/** Who puts on something new: { who, at (second), to (the outfit), fly (which pieces come from the line), petals }. */
const CHANGES = [
  () => [], (T) => [{ who: 'boy', at: T.c0, to: 'tee', fly: ['tee'] }], (T) => [{ who: 'girl', at: T.c0, to: 'frock', fly: ['frock'] }], (T) => [{ who: 'boy', at: T.c0, to: 'kurta', fly: ['kurta'] }],
  (T) => [{ who: 'ma', at: T.c0, to: 'saree', fly: ['silk'], down: 0.56 }],
  (T) => [{ who: 'boy', at: T.c0, to: 'school', fly: ['shirt', 'shorts'] }, { who: 'girl', at: T.c0, to: 'schoolgirl', fly: ['shirtG', 'skirt'] }],
  (T) => [{ who: 'boy', at: T.c0, to: 'light', fly: ['check'] }, { who: 'girl', at: T.c0, to: 'lightgirl', fly: ['cotton'] }],
  (T) => [{ who: 'ma', at: T.c0, to: 'shawl', fly: [] }],
  // The mittens come when they are asked for, or by themselves; in the thaw at the end the warm things are taken off.
  (T) => [{ who: 'boy', at: T.c0, to: 'wool', fly: ['sweater'] }, { who: 'girl', at: T.c0, to: 'woolgirl', fly: ['capG'] }, { who: 'boy', at: T.fetch, over: 0.85, to: 'winter', fly: ['mitten'], petals: false }, { who: 'girl', at: T.fetch + 0.12, over: 0.85, to: 'wintergirl', fly: ['mittenG'], petals: false }, { who: 'boy', at: T.len - 1.95, to: 'light', fly: [] }, { who: 'girl', at: T.len - 1.75, to: 'lightgirl', fly: [] }],
  () => [{ who: 'ma', at: 0.15, to: 'saree', fly: [] }], (T) => [{ who: 'boy', at: T.c0, to: 'rain', fly: ['raincoat'] }, { who: 'girl', at: T.c0 + 0.1, to: 'raingirl', fly: [] }],
  () => [{ who: 'boy', at: 0.12, to: 'light', fly: [] }, { who: 'girl', at: 0.3, to: 'wintergirl', fly: [] }],
];
export const changes = (i, T) => (T.changes ??= CHANGES[i](T).map((c) => ({ over: OVER, down: DOWN, petals: true, ...c })));

export function times(plan, i, lang) {
  const s = plan.steps[i], of = (v) => (typeof v === 'number' ? v : v?.[lang] ?? v?.en ?? 0), name = of(s.at.name), act = of(s.at.act), T = { i, name, act, len: s.length, hello: of(s.at.hello), sun: of(s.at.sun), snow: of(s.at.snow), cap: of(s.at.cap), umbrella: of(s.at.umbrella), yours: of(s.yours) || Infinity, won: Infinity, miss: Infinity };
  T.c0 = [act, Math.max(name + 1.0, act - 0.75), Math.max(name + 1.0, act - 0.2), Math.max(name + 1.0, act - 0.55), Math.max(name + 1.0, act - 0.6), Math.max(name + 1.3, act - 0.3), act + 0.3, act + 0.1, T.cap + 0.85, act, T.umbrella + 0.75, act][i]; T.c1 = T.c0 + OVER;
  /* what the child may ask for with a touch: the hat, the mittens, the umbrella; it comes by itself at this second */ T.fetch = [0, 0, 0, 0, 0, 0, /* (the hat comes at c1 - 0.15 and is on his head 1.35 s later) */ T.c1 + 0.45, 0, T.c1 + 1.7, 0, T.c1 + 1.45, 0][i]; T.bell = i === 5 ? T.c1 + 1.25 : Infinity; T.turns = i === 6 || i === 8 ? T.len - 2.4 : 1e7; return T;
}

/* ------------------------------------------------------------------ ways -- */

/** Into the places of the game when the child's turn comes. */
const toGame = (T, from, to) => [[T.yours - 0.5, ...from], [T.yours + 0.45, ...to]];
/** The ways: [second, x, z, turn]; the first is where the last step ended. */
const PATHS = {
  boy: [
    () => [[1.55, ...STARTS.boy], [2.6, ...ENDS.boy[0]]],
    (T) => [[0.1, 0, 0, 0], [1.05, ...BW], [T.c0 - 0.45, ...BW], [T.c0 + 0.75, -0.06, -1.36, 0.12], [T.c1 + 0.05, -0.06, -1.36, 0.12], [T.c1 + 0.35, ...ENDS.boy[1]]],
    (T) => [[0.1, 0, 0, 0], [1.1, ...BW], [T.c0 + 0.2, ...BW], [T.c0 + 0.8, ...ENDS.boy[2]]],
    (T) => [[0.1, 0, 0, 0], [T.c0 - 0.45, ...BW], [T.c0 + 0.75, 0.0, -1.36, 0.05], [T.c1 + 1.3, 0.0, -1.36, 0.05], [T.c1 + 1.7, 0.0, -1.36, 0.85], [T.c1 + 2.9, 0.0, -1.36, 0.85], ...toGame(T, [0.0, -1.36, 0.2], GB)],
    (T) => [[0.5, 0, 0, 0], [1.35, ...BW], [T.c1 - 0.05, ...BW], [T.c1 + 0.95, ...ENDS.boy[4]]],
    (T) => [[0.1, 0, 0, 0], [1.0, ...BW], [T.c0 - 0.45, ...BW], [T.c0 + 0.75, -0.02, -1.36, 0.1], ...toGame(T, [-0.02, -1.36, 0.1], GB)],
    (T) => [[0.25, 0, 0, 0], [1.4, ...BW], [T.c0 - 0.45, ...BW], [T.c0 + 0.75, -0.02, -1.36, 0.1], ...toGame(T, [-0.02, -1.36, 0.1], GB)],
    () => [[0.1, 0, 0, 0], [0.8, ...ENDS.boy[7]]],
    (T) => [[0.05, 0, 0, 0], [1.05, ...BW], [T.c0 - 0.45, ...BW], [T.c0 + 0.75, -0.02, -1.36, 0.1], ...toGame(T, [-0.02, -1.36, 0.2], GB)],
    (T) => [[T.name + 0.75, 0, 0, 0], [T.name + 1.95, ...ENDS.boy[9]]],
    (T) => [[T.c1 + 0.1, 0, 0, 0], [T.c1 + 1.15, -0.04, -1.34, 0.05], [T.yours - 0.5, -0.04, -1.34, 0.1], [T.yours + 0.45, ...ENDS.boy[10]]],
    () => [[0.2, 0, 0, 0], [0.95, ...ENDS.boy[11]]],
  ],
  girl: [
    () => [[1.5, ...STARTS.girl], [2.35, ...ENDS.girl[0]]],
    (T) => [[0.25, 0, 0, 0], [1.25, ...GW], [T.c0 + 0.25, ...GW], [T.c0 + 0.95, 0.14, -1.74, 1.3], [T.c1 + 0.3, ...ENDS.girl[1]]],
    (T) => [[0.05, 0, 0, 0], [0.55, 0.2, -1.62, -1.2], [1.25, ...GW], [T.c0 - 0.15, ...GW], [T.c0 + 0.6, ...ENDS.girl[2]]],
    (T) => [[0.1, 0, 0, 0], [1.15, ...GW], [T.c0 - 0.15, ...GW], [T.c0 + 0.7, -0.12, -2.0, 0.8], [T.c0 + 1.45, 0.22, -1.72, 0.6], [T.c1 + 0.9, 0.54, -1.36, -0.2], [T.c1 + 1.3, 0.54, -1.36, -0.2], [T.c1 + 1.7, 0.54, -1.36, -0.85], [T.c1 + 2.9, 0.54, -1.36, -0.85], ...toGame(T, [0.54, -1.36, -0.2], GG)],
    (T) => [[0.5, 0, 0, 0], [1.4, ...GW], [T.c1 - 0.35, ...GW], [T.c1 + 0.35, 0.44, -1.98, 1.3], [T.c1 + 0.95, ...ENDS.girl[4]]],
    (T) => [[0.02, 0, 0, 0], [0.5, 0.52, -1.98, -1.0], [1.3, ...GW], [T.c0 - 0.2, ...GW], [T.c0 + 0.75, 0.55, -1.36, -0.1], ...toGame(T, [0.55, -1.36, -0.1], GG)],
    (T) => [[0.1, 0, 0, 0], [1.5, ...GW], [T.c0 - 0.15, ...GW], [T.c0 + 0.75, 0.56, -1.36, -0.05], ...toGame(T, [0.56, -1.36, -0.05], GG)],
    () => [[0.15, 0, 0, 0], [0.85, ...ENDS.girl[7]]],
    (T) => [[0.05, 0, 0, 0], [1.2, ...GW], [T.c0 - 0.15, ...GW], [T.c0 + 0.75, 0.55, -1.36, -0.1], ...toGame(T, [0.55, -1.36, 0.0], GG)],
    (T) => [[T.name + 0.6, 0, 0, 0], [T.name + 1.4, 1.12, -1.82, 1.4], [T.name + 1.95, ...ENDS.girl[9]]],
    (T) => [[T.c1 + 0.25, 0, 0, 0], [T.c1 + 1.25, 0.58, -1.4, -0.1], [T.yours - 0.5, 0.58, -1.4, -0.1], [T.yours + 0.45, ...ENDS.girl[10]]],
    () => [[0.35, 0, 0, 0], [1.0, ...ENDS.girl[11]]],
  ],
  ma: [
    () => [[1.0, ...STARTS.ma], [1.7, 0.3, -2.6, 0.2], [2.0, 0.3, -2.6, 0.2], [3.4, ...ENDS.ma[0]]],
    (T) => [[0.05, 0, 0, 0], [0.7, ...MB], [T.c0 - 0.05, ...MB], [T.c0 + 0.85, ...ENDS.ma[1]]],
    (T) => [[0.1, 0, 0, 0], [0.6, 0.74, -1.86, 0.2], [1.1, ...MB], [T.c0 - 0.05, ...MB], [T.c0 + 0.9, ...ENDS.ma[2]]],
    (T) => [[0.05, 0, 0, 0], [0.85, ...MB], [T.c0 - 0.05, ...MB], [T.c0 + 0.95, 0.32, -2.2, 0], [T.yours - 1.1, 0.32, -2.2, 0], [T.yours + 0.55, ...MV], [T.len - 1.3, ...MV], [T.len - 0.2, ...VIA]], // (behind the two; when the cards come, up to the veranda)
    (T) => [[0.1, 0, 0, 0], [1.05, 1.02, -1.2, -0.5], [T.c0 - 0.05, 1.02, -1.2, -0.5], [T.c0 + 0.85, ...ENDS.ma[4]]],
    (T) => [[0.3, 0, 0, 0], [1.15, ...MB2], [T.c0 - 0.05, ...MB2], [T.c0 + 0.45, 1.06, -1.62, 0.4], [T.c1 + 0.15, ...MR], [T.bell + 1.75, ...MR], [T.bell + 2.4, ...MV]],
    (T) => [[T.act - 3.0, 0, 0, 0], [T.act - 2.15, ...VIA], [T.act - 1.45, 1.02, -1.22, -0.45], [T.c0, 1.02, -1.22, -0.45], [T.c0 + 0.6, 1.05, -1.72, -0.6], [T.yours - 1.4, 1.05, -1.72, -0.6], [T.yours - 0.9, ...VIA], [T.yours, ...MV]],
    (T) => [[T.len - 1.25, 0, 0, 0], [T.len - 0.2, ...VIA]],
    (T) => [[0.05, 0, 0, 0], [1.15, ...MB2], [T.c0 - 0.05, ...MB2], [T.c0 + 0.75, ...VIA], [T.c1 + 0.5, ...MV]],
    () => [[0.2, 0, 0, 0], [0.9, ...ENDS.ma[9]]],
    (T) => [[T.c1 + 1.3, 0, 0, 0], [T.c1 + 1.9, ...ENDS.ma[10]]],
    () => [[0.1, 0, 0, 0], [1.4, ...ENDS.ma[11]]],
  ],
};
/** The places that hold now: those of the flat screen, or those of a headset. */
let lensOn = false, WAYS = PATHS, START = STARTS, BALL = { boy: [0.115, -1.27], girl: [0.62, -1.27] }; const BALLS = BALL;
export let END = ENDS;
export function seat(worn) { if (worn === lensOn) return; lensOn = worn; const C = CHASHMA; [WAYS, START, END, BALL, BELL, HEAP, SHOWN] = worn ? [C.WAYS, C.START, C.END, C.BALL, C.BELL, C.HEAP, C.SHOWN] : [PATHS, STARTS, ENDS, BALLS, BELLS, HEAPS, SHOWNS]; }
/** The frock turns: how far round she is, and how fast (radians a second). */
function twirl(t, T) { let a = 0, v = 0; for (const [from, over, turns] of [[T.c1 - 0.05, 1.9, 2], [T.c1 + 3.0, 1.35, -1]]) { const u = clamp01((t - from) / over); a += turns * TAU * (u * u * u * (u * (u * 6 - 15) + 10)); if (u > 0 && u < 1) v += (turns * TAU * 30 * u * u * (1 - u) ** 2) / over; } return [a, v]; }
/** How high the ground is: the step of the veranda. */
const ground = (x, z) => AT.floor * smooth((x - AT.veranda[0] + 0.16) / 0.16) * smooth((AT.veranda[1] + 0.02 - z) / 0.14);

export function placeOf(who, i, t, T, from = null) {
  const usual = i ? END[who][i - 1] : START[who], off = from ? from.map((v, j) => v - usual[j]) : [0, 0, 0], apart = Math.hypot(off[0], off[1]), late = apart > 0.3, start = from && !late ? from : usual, keys = [...WAYS[who][i](T)]; keys[0] = [keys[0][0], ...start]; let x = keys[0][1], z = keys[0][2], turn = keys[0][3], leg = null;
  for (let j = 0; j < keys.length - 1; j += 1) { const a = keys[j], b = keys[j + 1]; if (t >= b[0]) { [, x, z, turn] = b; continue; } if (t <= a[0]) break; const u = (t - a[0]) / (b[0] - a[0]), far = Math.hypot(b[1] - a[1], b[2] - a[2]), k = 0.45 * u + 0.55 * smooth(u); x = mix(a[1], b[1], k); z = mix(a[2], b[2], k); turn = mix(a[3], b[3], smooth(u)); if (far > 0.16) { /* who walks looks where the way goes, and turns back on arriving; a few steps back are walked backwards */ const back = b[2] - a[2] < -0.3 && Math.abs(b[1] - a[1]) < 0.5, go = clamp(Math.atan2(b[1] - a[1], b[2] - a[2]), -1.3, 1.3), w = (back ? 0 : 0.85) * smooth(clamp01(u / 0.22)) * smooth(clamp01((1 - u) / 0.3)); turn = mix(turn, go, w); } if (far > 0.02) leg = { gone: far * k, far, dx: (b[1] - a[1]) / far, dz: (b[2] - a[2]) / far, over: b[0] - a[0] }; break; }
  // Called on early, from another place than usual: they catch up with a quick run, not with a jump.
  if (late) { const over = clamp(apart / 1.15, 0.6, 1.5), u = clamp01(t / over), k = 1 - (0.35 * u + 0.65 * smooth(u)); x += off[0] * k; z += off[1] * k; turn += off[2] * (1 - smooth(clamp01(u / 0.4))); if (u < 1 && !leg) leg = { gone: apart * (1 - k), far: apart, dx: -off[0] / apart, dz: -off[1] / apart, over }; }
  let spin = 0, y = ground(x, z); if (who === 'girl' && i === 2) { const [a, v] = twirl(t, T); turn += a; spin = v; y += 0.018 * Math.min(1, Math.abs(v) / 5); } return { x, z, y, turn, spin, leg };
}

/* ----------------------------------------------------------------- poses -- */

const L = 1, R = 0, W = new THREE.Vector3();
/** Clapping: the palms meet `rate` times a second before the chest. */
function claps(who, t, much, rate = 2.4) { if (much <= 0) return; const k = Math.abs(Math.sin(t * rate * Math.PI)), gap = 0.008 + who.reach * 0.3 * k ** 0.8; for (const i of [R, L]) { const s = who.arms[i].s; palmTo(who, i, s * gap, who.torso * 0.8, who.front + who.palm * 0.95, [-s * 0.1, 0.85, 0.55], [-s, 0, 0.02], { much, hold: 'flat' }); } }
/** Both hands at the cheeks: "oh!" */
function wonders(who, much) { for (const i of [R, L]) { const s = who.arms[i].s; palmTo(who, i, s * who.R * 0.78, who.torso + who.R * 0.72, who.R * 0.62, [-s * 0.25, 1, 0.1], [-s, 0.1, -0.35], { much, along: 0.5, hold: 'give' }); } }
/** The arm goes out and points with one finger: to a place as the body sees it. */
function points(who, i, x, y, z, much) { armTo(who, i, x, y, z, much); const S = who.arms[i].shoulder.position, d = [x - S.x, y - S.y, z - S.z]; turnHand(who, i, d, [-who.arms[i].s * 0.4, -1, 0], much); fingers(who, i, 'one', much); }
/** A kick with foot `i` at second `at`: back, through the ball, down again. */
function kick(who, i, t, at) { const u = t - at; if (u < -0.42 || u > 0.55) return; const f = who.feet[i], back = during(u, -0.42, 0.0, 0.24, 0.12), on = during(u, -0.1, 0.5, 0.1, 0.34); f.z += -0.13 * back + 0.17 * on; f.y += 0.055 * back + 0.06 * on; f.tip += 0.7 * back - 0.5 * on; who.body.rotation.x += 0.1 * back - 0.09 * on; who.hips.position.y -= who.leg * 0.03 * Math.max(back, on); for (const a of who.arms) { const same = (a.s > 0 ? 1 : 0) === i ? 1 : -1; a.shoulder.rotation.x += same * (0.5 * back - 0.55 * on); a.shoulder.rotation.z += a.s * 0.3 * Math.max(back, on); } }
/** Arms a little away from the sides, for a wide skirt. */
const out = (who, k = 0.12) => { for (const a of who.arms) a.shoulder.rotation.z += a.s * k; };
/** Small hops of joy. */
const hop = (who, t, much, rate = 2.2) => { const k = Math.abs(Math.sin(t * rate * Math.PI)); who.group.position.y += 0.05 * k * much * (who.tall / 1.06); who.hips.position.y -= who.leg * 0.05 * (1 - k) ** 3 * much; for (const f of who.feet) f.tip += 0.25 * k * much; };

export const kicks = (T) => { const l = []; for (let at = T.c1 + 0.55, n = 0; at < T.len - 0.75; at += 1.12, n += 1) l.push([at, n % 2 ? 'girl' : 'boy']); return l; };

/** Eyes shut for joy: never longer than half a second. */
const glee = (t, ...at) => { let k = 0; for (const a of at) k = Math.max(k, during(t, a, a + 0.5, 0.13, 0.15)); return k; };
/** A hand over the eyes against the sun. */
function shades(who, i, much) { const s = who.arms[i].s; palmTo(who, i, s * who.R * 0.12, who.torso + who.R * 1.42, who.R * 1.12, [-s, 0.16, 0.12], [0, -1, 0.12], { much, along: 0.6, hold: 'flat' }); }
/** Fans the face with one hand. */
function fans(who, i, t, much) { const s = who.arms[i].s, w = Math.sin(t * 15); palmTo(who, i, s * who.R * (0.85 + 0.1 * w), who.torso + who.R * 0.75, who.R * 1.25, [-s * 0.15, 1, 0.1], [-s, 0, -0.5 + 0.55 * w], { much, along: 0.5, hold: 'flat' }); }
/** Arms crossed, hands on the upper arms, shivering. */
function shivers(who, t, much) { if (much <= 0) return; for (const i of [R, L]) { const s = who.arms[i].s; palmTo(who, i, -s * who.wide * 0.86, who.torso * (i ? 0.66 : 0.76), who.front * 0.86, [-s, 0.35, -0.25], [-s * 0.1, 0, -1], { much, hold: 'give' }); } const q = much * (0.6 + 0.4 * Math.sin(t * 3.1)); who.body.rotation.z += 0.014 * Math.sin(t * 41) * q; who.body.rotation.y += 0.016 * Math.sin(t * 37 + 1) * q; who.head.rotation.z += 0.012 * Math.sin(t * 43 + 2) * q; who.body.rotation.x += 0.09 * much; who.hips.position.y -= who.leg * 0.035 * much; }
/** The open palm out in front, to catch what falls. */
function catches(who, i, much, side = 0.12, up = 0.92) { const s = who.arms[i].s; palmTo(who, i, s * side, who.torso * up, 0.24, [s * 0.1, 0.12, 1], [0, 1, 0.05], { much, hold: 'give' }); }
/** Marching on the spot. */
function march(who, t, much, rate = 2.1) { if (much <= 0) return; const p = Math.sin(t * rate * Math.PI), f = who.feet[p > 0 ? L : R]; f.y += 0.07 * Math.abs(p) * much; f.z += 0.03 * Math.abs(p) * much; f.tip += 0.3 * Math.abs(p) * much; who.hips.position.x += (p > 0 ? -1 : 1) * 0.012 * Math.abs(p) * much; for (const a of who.arms) a.shoulder.rotation.x += (a.s > 0 ? 1 : -1) * 0.5 * p * much; }
/** One jump: down into the knees, up, and down again on both feet at second `at` + 0.42. */
export const LAND = 0.42; function jump(who, t, at, high) { const u = t - at; if (u < -0.22 || u > 0.85) return; const air = clamp01(u / LAND), y = u > 0 && u < LAND ? 4 * high * air * (1 - air) : 0, bend = during(u, -0.22, 0.1, 0.14, 0.12) + 0.9 * during(u, LAND - 0.03, LAND + 0.4, 0.08, 0.3); who.group.position.y += y; who.hips.position.y -= who.leg * 0.17 * bend; who.body.rotation.x += 0.14 * bend; for (const f of who.feet) { f.y += 0.05 * (y / Math.max(0.01, high)); f.tip += 0.4 * Math.sin(Math.PI * air) * (u > 0 && u < LAND ? 1 : 0); } for (const a of who.arms) { a.shoulder.rotation.z += a.s * (0.75 * (y / Math.max(0.01, high)) + 0.35 * bend); } }
/** A hand goes to a place in the set. */
function handTo(who, i, x, y, z, f, n, how) { who.body.updateWorldMatrix(true, false); W.set(x, y, z); who.group.parent.localToWorld(W); who.body.worldToLocal(W); palmTo(who, i, W.x, W.y, W.z, f, n, how); }

/**
 * One body in one moment: joints, then face and eyes. `see(x, y, z, much)` turns head and eyes to a place in the set.
 * Gives { look, see: [x, y, z, how much the head goes] }.
 */
export function pose(name, who, i, t, T, clock, place, all) {
  rest(who); who.even = true; breathe(who, clock); if (place.leg) stride(short(who), place.leg.gone, place.leg.far, ...local(place.leg, place.turn)); const face = { smile: name === 'ma' ? 0.55 : i === 6 ? 1.5 : 1.2 }, eye = [0, 0.8, 0.13], out2 = { look: face, see: [...eye, 0.6] }, sees = (x, y, z, much = 0.75) => { out2.see = [x, y, z, much]; }, other = (n, up = 0) => { const p = all[n].place; sees(p.x, (n === 'ma' ? 1.44 : 0.9) + up, p.z); };
  if (name === 'girl' && (i > 0 || t > 2)) out(who, i >= 2 ? 0.2 : 0.14); if (name === 'ma') { for (const a of who.arms) a.shoulder.rotation.z += a.s * (i === 7 || i === 8 ? 0.12 : 0.05); } const h = { face, sees, other, clock, place, all, out: out2 }; ACTS[i][name](who, t, T, h); if (T.yours < 1e6 && t > T.yours - 0.3) plays(name, who, t, T, h); return out2;
}
/** They walk in short, quick steps: the shared `stride` measures a step by the length of the leg. */
const short = (who) => (who.spec.dress === 'saree' ? who : Object.create(who, { leg: { value: who.leg > 0.5 ? 0.515 : 0.27 } }));
const local = (leg, turn) => { const c = Math.cos(-turn), s = Math.sin(-turn); return [leg.dx * c + leg.dz * s, -leg.dx * s + leg.dz * c]; };
/** Peeping round a cloth: the head and the shoulders come out to one side, a hand holds the edge. */
function peeps(who, side, much, h) { who.body.rotation.z -= side * 0.2 * much; who.head.rotation.z += side * 0.16 * much; who.hips.position.x += side * 0.02 * much; const i = side > 0 ? R : L, s = who.arms[i].s; armTo(who, i, s * 0.13, who.torso * 1.06, 0.2, much); turnHand(who, i, [-s * 0.25, 1, 0.25], [s * 0.2, 0, 1], much); fingers(who, i, 'grab', much); void h; }

/** While the cards are up: they look at them, wonder and point; a right one makes them jump and clap, for a wrong one they tilt the head and smile. */
function plays(name, who, t, T, h) {
  const { face, sees } = h, on = during(t, T.yours, Math.min(T.won + 0.5, 1e6), 0.5, 0.4), [x, y, z] = T.sight ?? [0.26, 1.02, -0.8], joy = during(t, T.won + 0.25, T.won + 2.5, 0.25, 0.4), i = name === 'boy' ? R : L; if (name !== 'ma') { if (on > 0.3) sees(x, y, z, 0.62); const p = on * during((t - T.yours) % 5.2, name === 'boy' ? 0.5 : 2.9, name === 'boy' ? 2.5 : 4.9, 0.4, 0.4); if (T.i !== 10 || name === 'boy') points(who, i, who.arms[i].s * 0.12, who.torso * 1.42, 0.2, p); face.oh = 0.35 * during(t, T.yours + 0.2, T.yours + 1.1, 0.25); face.browUp = 0.45 * on; const no = during(t, T.miss + 0.1, T.miss + 1.5, 0.3); who.head.rotation.z += (name === 'boy' ? 0.16 : -0.16) * no; if (T.i !== 10 || name === 'boy') claps(who, t, joy, 2.6); if (t > T.won + 0.2) { if (joy > 0.3) h.out.see = [0, 0.8, 0.13, 0.6]; hop(who, t - T.won + (name === 'boy' ? 0 : 0.2), during(t, T.won + 0.3, T.won + 2.1, 0.2, 0.3), 1.9); } face.laugh = Math.max(face.laugh ?? 0, 0.85 * joy); face.glad = Math.max(face.glad ?? 0, glee(t, T.won + 0.7)); }
  else { if (on > 0.3) sees(x, y, z, 0.6); claps(who, t, joy, 2.1); face.laugh = Math.max(face.laugh ?? 0, 0.5 * joy); if (joy > 0.4) h.other(t < T.won + 1.3 ? 'boy' : 'girl'); }
}
/** Mother beside a piece on the line: one hand at its peg, the other shows it; then she steps back, claps, and folds her hands. `x`, `low`: where the free hand shows. */
function holdsUp(who, t, T, h, x, low = 0.86) {
  /* (in a headset she stands between two uniforms, and has the other one in her left hand) */ if (lensOn) x = [0, 0.33, 0.33, 0.33, 0, 0.08, 0, 0, 0.2][T.i] ?? x; const two = lensOn && T.i === 5, { face, sees, all } = h, w = changes(T.i, T)[0]?.who ?? 'boy', on = during(t, 0.75, T.c0 + 0.25, 0.4, 0.4); face.smile = 0.85; if (t < T.c0) { if ((t * 0.55) % 1 > 0.45) h.out.see = [0, 0.8, 0.13, 0.55]; else sees(x, 1.0, -0.8, 0.5); } handTo(who, R, x + 0.02, lensOn ? 1.0 : 1.085, -0.8, [-0.55, 0.75, 0.35], [-0.6, -0.1, 0.75], { much: on, hold: 'grab' }); /* the other hand lies on her hip */ if (two) handTo(who, L, 0.3, 1.0, -0.8, [0.55, 0.75, 0.35], [0.6, -0.1, 0.75], { much: on, hold: 'grab' }); else palmTo(who, L, who.wide * 0.98, 0.17, 0.06, [-0.75, -0.45, 0.5], [-0.8, 0, -0.45], { much: on, hold: 'give' }); void low;
  claps(who, t, during(t, T.c1 + 0.1, T.c1 + 2.4, 0.5, 0.5), 1.9); if (t > T.c0 + 0.1 && t < T.c1 + 2.2) h.other(w === 'ma' ? 'girl' : w); face.laugh = 0.45 * during(t, T.c1, T.c1 + 2.2); folds(who, ramp(T.c1 + 2.4, T.c1 + 2.9, t)); void all;
}
/** Her hands folded before her. */
function folds(who, b) { for (const j of [R, L]) { const s = who.arms[j].s; palmTo(who, j, s * 0.055, 0.2, who.front + 0.055, [-s, 0.12, 0.1], [0, 0, -1], { much: b, hold: 'flat', along: 0.6 }); } }
/** He or she looks down at what is on now, and both hands stroke it. */
function admires(who, t, much, h, wide = 0.085) { if (much <= 0) return; for (const j of [R, L]) { const s = who.arms[j].s; palmTo(who, j, s * wide, who.torso * (0.42 + 0.1 * Math.sin(t * 5)), who.front + 0.05, [-s * 0.5, -0.8, 0.2], [0, 0, -1], { much, hold: 'give' }); } who.head.rotation.x += 0.2 * much; if (much > 0.4) h.sees(h.place.x, 0.5, h.place.z + 0.4, 0.4); }
/** They wait and look at the piece on the line. */
function wants(who, i, t, T, h, x, y = 0.9) { const w = during(t, Math.max(0.6, T.name - 0.15), T.c0 + 0.2, 0.35, 0.3); points(who, i, who.arms[i].s * 0.15, who.torso * 1.3, 0.19, w); if (t < T.c0 && t > 0.5) h.sees(x, y, -0.8, 0.6); h.face.oh = 0.5 * during(t, T.name - 0.1, T.name + 0.7, 0.2); h.face.browUp = 0.45 * w; }

const ACTS = [
  { // 1. They peep through the washing, run out from behind it; mother pins up the last piece and turns round.
    boy(who, t, T, h) { const { face, sees } = h; peeps(who, 1, during(t, -1, 1.75, 0.3, 0.3), h); face.laugh = 0.75 * during(t, 0.12, 1.5, 0.25) + 0.7 * during(t, 2.7, 4.0, 0.3); face.browUp = 0.4 * during(t, 0.1, 1.2); wave(who, L, t, during(t, 0.25, 1.62, 0.35)); if (t > 1.7 && t < 2.6) sees(0.6, 0.9, -1.0, 0.5); const a = during(t, T.name - 0.15, T.len - 0.5, 0.45, 0.5); /* he shows the clothes with both arms */ for (const j of [R, L]) { const s = who.arms[j].s; palmTo(who, j, s * 0.17, who.torso * 1.3, 0.13, [s * 0.5, 0.8, 0.25], [0, 0.15, 1], { much: a, hold: 'open' }); } if (a > 0.4) sees(0.15 + 0.35 * Math.sin((t - T.name) * 1.5), 1.05, -0.8, 0.45); face.laugh = Math.max(face.laugh, 0.5 * a); },
    girl(who, t, T, h) { const { face, sees } = h; peeps(who, -1, during(t, -1, 1.5, 0.3, 0.3), h); face.laugh = 0.6 * during(t, 0.3, 1.5, 0.25) + 0.75 * during(t, 2.4, 3.9, 0.3); face.glad = glee(t, 0.8, 5.4); wave(who, R, t + 0.3, during(t, 2.4, T.name + 0.6, 0.35)); if (t > 1.7 && t < 2.5) h.other('boy'); const a = during(t, T.name + 0.55, T.len - 0.4, 0.45, 0.4); if (a > 0) { points(who, R, -0.24, who.torso * 1.32, 0.16, a); sees(0.15, 1.0, -0.8, 0.6 * a); } },
    ma(who, t, T, h) { const { face, sees } = h; const a = 1 - ramp(0.7, 1.25, t); for (const j of [R, L]) { const s = who.arms[j].s; palmTo(who, j, s * 0.13, 0.62 + 0.02 * Math.sin(t * 5 + j * 2), 0.27, [-s * 0.2, 1, 0.2], [0, 0, 1], { much: a, hold: 'grab' }); } if (a > 0.5) sees(0.6, 1.5, -2.9, 0.5); face.smile = 0.8; face.laugh = 0.45 * during(t, 2.4, 3.7) + 0.4 * during(t, T.name + 0.3, T.name + 2.2); claps(who, t, during(t, T.name + 0.2, T.name + 2.4, 0.5, 0.5), 1.8); folds(who, during(t, 2.2, T.name + 0.35, 0.6, 0.4) + ramp(T.name + 2.3, T.name + 2.8, t)); if (t > 1.8 && t < 3.6) h.other(t < 2.6 ? 'boy' : 'girl'); },
  },
  { // 2. The T-shirt; they kick the ball to each other.
    boy(who, t, T, h) { wants(who, L, t, T, h, 0.1); const on = during(t, T.c0 + 0.7, T.c1 + 0.3, 0.3, 0.3); admires(who, t, on, h); h.face.laugh = 0.7 * on; balls('boy', who, t, T, h); },
    girl(who, t, T, h) { const { face, sees } = h; if (t < T.c0 && t > 0.5) sees(0.1, 0.9, -0.8, 0.55); face.browUp = 0.4 * during(t, T.name - 0.3, T.c0 + 0.3, 0.35); face.laugh = 0.6 * during(t, T.c0 + 0.4, T.c1 + 0.5); balls('girl', who, t, T, h); },
    ma(who, t, T, h) { holdsUp(who, t, T, h, 0.33); },
  },
  { // 3. The frock; she turns, and it swings after her.
    boy(who, t, T, h) { const { face, sees, other } = h; if (t < T.c0) sees(0.1, 0.9, -0.8, 0.55); else other('girl'); const b = during(t, T.c1 - 0.1, T.len - 0.5, 0.4, 0.4); claps(who, t, b); face.laugh = 0.65 * b; face.oh = 0.5 * during(t, T.c0 + 0.1, T.c1 - 0.1, 0.2); face.browUp = 0.5 * during(t, T.c0, T.c1 + 0.4); },
    girl(who, t, T, h) { const { face, sees } = h; const w = during(t, 0.6, T.c0 + 0.3, 0.35, 0.3); if (t < T.c0) sees(0.12, 0.85, -0.8, 0.7); wonders(who, during(t, T.name - 0.1, T.c0 + 0.1, 0.35, 0.3)); face.oh = 0.55 * during(t, T.name, T.name + 0.7, 0.2); face.browUp = 0.5 * w; const [, v] = twirl(t, T), k = clamp01(Math.abs(v) / 4), hold = during(t, T.c0 + 0.7, T.len, 0.4, 0.01); for (const j of [R, L]) { const s = who.arms[j].s; palmTo(who, j, s * mix(0.165, 0.235, k), who.torso * mix(-0.02, 0.62, k), 0.05, [s * mix(0.45, 0.9, k), mix(-0.8, 0.12, k), 0.1], [s * 0.1, -1, mix(0.7, 0.1, k)], { much: hold, hold: 'give' }); } face.laugh = 0.8 * clamp01(k + during(t, T.c1 + 1.3, T.c1 + 2.9, 0.3)); if (Math.abs(v) > 0.3) { const p = Math.sin(t * 13); who.feet[p > 0 ? L : R].y += 0.03 * Math.abs(p) * k; who.head.rotation.y -= clamp(v * 0.05, -0.35, 0.35); for (const f of who.feet) f.tip += 0.35 * k; h.out.see[3] = 0.6 * (1 - k); } const c = during(t, T.c1 + 2.05, T.c1 + 3.0, 0.3, 0.3); /* a small bow with the skirt in her hands */ who.hips.position.y -= who.leg * 0.06 * c; who.head.rotation.z += 0.12 * c; },
    ma(who, t, T, h) { holdsUp(who, t, T, h, 0.36, 0.78); },
  },
  { // 4. The kurta; lamps and marigolds; he gives his sister a sweet.
    boy(who, t, T, h) { wants(who, L, t, T, h, 0.1); const { face } = h, show = during(t, T.c1 + 0.1, T.c1 + 1.55, 0.4, 0.35), give = during(t, T.c1 + 1.35, T.c1 + 2.85, 0.45, 0.45), back = during(t, T.c1 + 3.0, T.yours - 0.2, 0.35, 0.35); sweetHand(who, L, Math.max(show, give), give); if (show > 0.5) face.laugh = 0.55 * show; if (give > 0.3) h.other('girl'); face.laugh = Math.max(face.laugh ?? 0, 0.5 * give, 0.55 * back); palmTo(who, R, -0.075, who.torso * 0.5, who.front + 0.045, [0.8, 0.5, 0], [0, 0, -1], { much: show * 0.95, hold: 'flat' }); wave(who, R, t, back); },
    girl(who, t, T, h) { const { face, sees } = h; if (t < T.c0) sees(0.1, 0.9, -0.8, 0.6); claps(who, t, during(t, T.c0 + 0.6, T.c1 + 1.0, 0.35, 0.35)); face.laugh = 0.55 * during(t, T.c0 + 0.6, T.c1 + 1.5) + 0.6 * during(t, T.c1 + 2.4, T.c1 + 3.1); const take = during(t, T.c1 + 1.5, T.yours - 0.2, 0.45, 0.3), eat = during(t, T.c1 + 2.95, T.c1 + 3.9, 0.4, 0.4); if (t > T.c1 + 1.2 && t < T.c1 + 2.9) h.other('boy'); takes(who, R, take, eat); face.oh = 0.6 * during(t, T.c1 + 3.1, T.c1 + 3.45, 0.14); face.glad = glee(t, T.c1 + 3.5); },
    ma(who, t, T, h) { holdsUp(who, t, T, h, 0.33, 0.8); },
  },
  { // 5. The saree: the silk flies out from mother's hand, then she is in it, and the children come to her.
    boy(who, t, T, h) { const { face, sees } = h; if (t < T.c0) sees(0.3, 0.9, -0.8, 0.55); else h.other('ma'); face.oh = 0.6 * during(t, T.c0 + 0.5, T.c1 + 0.3, 0.25); face.browUp = 0.6 * during(t, T.c0 + 0.3, T.c1 + 0.8); const c = during(t, T.c1 + 0.9, T.len + 9, 0.5); if (c > 0) { who.body.rotation.z -= 0.09 * c; who.head.rotation.z -= 0.13 * c; palmTo(who, L, 0.13, who.torso * 0.78, 0.13, [0.75, 0.5, 0.2], [0.5, 0, -0.8], { much: c, hold: 'flat' }); h.out.see = [0, 0.8, 0.13, 0.55]; face.laugh = 0.45 * c * (0.7 + 0.3 * Math.sin(t * 2)); } },
    girl(who, t, T, h) { const { face } = h; if (t > T.c0) h.other('ma'); else h.sees(0.3, 0.9, -0.8, 0.55); face.laugh = 0.55 * during(t, 0.4, T.c0 + 0.4); claps(who, t, during(t, T.c0 + 0.3, T.c1 - 0.3, 0.3, 0.3)); const c = during(t, T.c1 + 0.9, T.len + 9, 0.5); if (c > 0) { who.body.rotation.z += 0.09 * c; who.head.rotation.z += 0.13 * c; palmTo(who, R, -0.13, who.torso * 0.78, 0.13, [-0.75, 0.5, 0.2], [-0.5, 0, -0.8], { much: c, hold: 'flat' }); h.out.see = [0, 0.8, 0.13, 0.55]; } face.laugh = Math.max(face.laugh, 0.5 * c); },
    ma(who, t, T, h) { const { face } = h, on = during(t, 0.85, T.c0 + 0.3, 0.4, 0.4), f = 0.03 * Math.sin(t * 5.2); /* she holds the end of the silk, and it flies */ handTo(who, R, lensOn ? 0.53 : 0.62, (lensOn ? 0.96 : 1.0) + f, -0.92, [-0.7, 0.45, 0.5], [-0.4, -0.2, 0.85], { much: on, hold: 'grab' }); palmTo(who, L, who.wide * 0.98, 0.17, 0.06, [-0.75, -0.45, 0.5], [-0.8, 0, -0.45], { much: on, hold: 'give' }); if (t < T.c0) h.out.see = (t * 0.5) % 1 > 0.4 ? [0, 0.8, 0.13, 0.55] : [0.4, 1.0, -0.8, 0.5]; const a = during(t, T.c0 + 0.8, T.c1 + 0.75, 0.4, 0.4); for (const j of [R, L]) { const s = who.arms[j].s; palmTo(who, j, s * 0.3, 0.28, 0.12, [s * 0.75, -0.35, 0.4], [0, 0.35, 1], { much: a, hold: 'open' }); } face.smile = 0.85; face.laugh = 0.4 * during(t, T.c1, T.c1 + 1.0) + 0.35 * during(t, T.c1 + 2.0, T.c1 + 3.4); const c = during(t, T.c1 + 0.8, T.len + 9, 0.6); /* a hand on each of them */ for (const j of [R, L]) { const s = who.arms[j].s, p = h.all[j === L ? 'girl' : 'boy'].place; palmTo(who, j, (p.x - h.place.x) * 0.86, 0.74 - who.leg + 0.02, p.z - h.place.z + 0.05, [s * 0.35, -0.9, 0.2], [-s * 0.45, -0.3, 0.6], { much: c, hold: 'give' }); } if (t > T.c1 + 0.9 && t < T.c1 + 2.6) h.other(t < T.c1 + 1.7 ? 'girl' : 'boy'); },
  },
  { // 6. The uniform: bags on their backs, the bell rings, they march and wave.
    boy(who, t, T, h) { wants(who, L, t, T, h, 0.0); off(who, 'boy', t, T, h); },
    girl(who, t, T, h) { const { sees, face } = h; if (t < T.c0 && t > 0.5) sees(0.36, 0.85, -0.8, 0.6); face.browUp = 0.4 * during(t, T.name - 0.3, T.c0 + 0.3, 0.35); off(who, 'girl', t, T, h); },
    ma(who, t, T, h) { holdsUp(who, t, T, h, 0.56, 0.74); const r = during(t, T.bell - 0.35, T.bell + 1.7, 0.35, 0.45); if (r > 0) { /* she pulls the cord of the bell */ handTo(who, R, BELL[0] + 0.02, BELL[1] - 0.37 - 0.05 * pull(t, T), BELL[2] - 0.02, [-0.3, 0.9, 0.3], [-0.5, 0, 0.8], { much: r, hold: 'grab' }); h.sees(BELL[0], BELL[1], BELL[2], 0.6 * r); h.face.laugh = 0.5 * r; } wave(who, L, t, during(t, T.bell + 1.9, T.yours - 0.2, 0.4, 0.4)); },
  },
  { // 7. Summer: the sun swells, they shade their eyes; light cotton comes; a hat, a cup of cool water.
    boy(who, t, T, h) { hot(who, L, t, T, h); const { face } = h, on = during(t, T.c0 + 0.6, T.c1 + 0.7, 0.3, 0.35), H = T.fetch; admires(who, t, on, h); face.laugh = Math.max(face.laugh ?? 0, 0.6 * on, 0.75 * during(t, H + 0.6, H + 2.0, 0.3)); const b = during(t, H + 0.3, H + 1.7, 0.35, 0.4); /* both hands at the brim of the hat */ for (const j of [R, L]) { const s = who.arms[j].s; palmTo(who, j, s * who.R * 1.18, who.torso + who.R * 1.42, who.R * 0.5, [-s * 0.2, 0.85, 0.3], [-s, -0.2, 0.1], { much: b, hold: 'give' }); } if (t > H - 0.3 && t < H + 0.4) h.sees(h.place.x + 0.1, 1.3, h.place.z + 0.3, 0.5); face.glad = glee(t, H + 0.9); if (t > T.turns) windy(who, R, t, T, h); },
    girl(who, t, T, h) { hot(who, R, t, T, h); const { face } = h, on = during(t, T.c0 + 0.6, T.c1 + 0.4, 0.3, 0.3); admires(who, t, on, h, 0.12); face.laugh = Math.max(face.laugh ?? 0, 0.55 * on); const [take, drink] = sips(t, T), s = who.arms[L].s; if (take > 0 && t < T.c1 + 1.3) h.other('ma'); palmTo(who, L, mix(s * 0.13, s * 0.035, drink), mix(who.torso * 0.86, who.torso + who.R * 0.36, drink), mix(0.21, who.R * 1.28, drink), [-s * mix(0.35, 0.85, drink), 0.1, mix(0.9, 0.25, drink)], [-s * mix(0.85, 0.3, drink), 0, mix(-0.35, -1, drink)], { much: take, hold: 'grab' }); who.head.rotation.x -= 0.2 * drink; face.laugh = Math.max(face.laugh * (1 - drink), 0.7 * during(t, T.c1 + 3.0, T.c1 + 4.0, 0.3)); face.oh = 0.5 * drink; face.glad = glee(t, T.c1 + 3.1); if (t > T.turns) windy(who, L, t, T, h); },
    ma(who, t, T, h) { const { face, sees } = h; face.smile = 0.8; const on = during(t, T.act - 1.45, T.c0 + 0.25, 0.4, 0.35); shades(who, L, during(t, T.sun, T.act - 1.6, 0.4, 0.35)); if (t > T.sun - 0.2 && t < T.act - 1.6) sees(...SUN, 0.4); handTo(who, R, lensOn ? 0.18 : 0.62, lensOn ? 1.0 : 1.085, -0.8, [-0.55, 0.75, 0.35], [-0.6, -0.1, 0.75], { much: on, hold: 'grab' }); handTo(who, L, lensOn ? 0.48 : 0.7, 0.8, -0.86, [-0.75, 0.1, 0.55], [0.1, 0.95, 0.5], { much: on * 0.9, hold: 'give' }); const [take] = sips(t, T), give = Math.max(during(t, T.c0 + 0.5, T.c1 + 1.3, 0.4, 0.4), during(t, T.yours - 1.8, T.yours + 0.7, 0.4, 0.4)); palmTo(who, R, -0.2, 0.36, 0.3, [-0.45, 0.1, 0.9], [0.85, 0, 0.35], { much: give, hold: 'grab' }); if (t > T.c0 && t < T.yours - 0.8) h.other('girl'); void take; face.laugh = 0.45 * during(t, T.c1 + 1.0, T.c1 + 3.4); folds(who, during(t, Math.max(T.c1 + 1.9, T.fetch + 0.5), T.yours - 1.8, 0.5, 0.3)); if (t > T.turns) sees(-0.6, 1.9, -2.2, 0.5); },
  },
  { // 8. Winter: they hug themselves; the first flake lands on her nose; then it snows and all grows white.
    boy(who, t, T, h) { const { face, sees } = h, f = FLAKE(T); shivers(who, t, during(t, T.act - 0.35, T.len + 9, 0.5) * (1 - 0.95 * during(t, f + 1.1, f + 4.0, 0.4, 0.5))); /* a shiver that is fun: big eyes and a grin */ face.cold = 0.7; face.smile = 1.5; face.wide = 0.55; face.browUp = 0.3; if (t > f - 0.5 && t < f + 1.3) h.other('girl', 0.05); points(who, L, 0.17, who.torso * 1.05, 0.17, during(t, f + 0.15, f + 1.15, 0.3)); face.laugh = 0.75 * during(t, f + 0.2, f + 1.5, 0.25); const c = during(t, f + 1.4, f + 4.0, 0.4, 0.4); catches(who, R, c, 0.13); if (c > 0.4) sees(h.place.x - 0.1, 1.1 + 0.25 * Math.sin(t * 1.3), h.place.z + 0.5, 0.5); face.oh = 0.4 * during(t, f + 1.5, f + 2.4, 0.3); },
    girl(who, t, T, h) { const { face, sees } = h, f = FLAKE(T); shivers(who, t + 0.4, during(t, T.act - 0.25, T.len + 9, 0.5) * (1 - 0.95 * during(t, f + 1.0, f + 4.2, 0.4, 0.5))); /* a shiver that is fun: big eyes and a grin */ face.cold = 0.7; face.smile = 1.5; face.wide = 0.55; face.browUp = 0.3; if (t > f - 1.1 && t < f) sees(h.place.x + 0.02, 1.2 - 0.25 * clamp01(t - f + 1.1), h.place.z + 0.3, 0.5); const n = during(t, f - 0.05, f + 0.95, 0.12, 0.2); /* she squints at her nose */ if (n > 0.3) { h.out.see = [0, 0.8, 0.13, 0.5]; h.out.squint = n; } face.oh = 0.75 * n; face.browUp = 0.8 * n; face.laugh = 0.8 * during(t, f + 0.95, f + 2.4, 0.2); face.glad = glee(t, f + 1.05); const c = during(t, f + 1.9, f + 4.2, 0.4, 0.4); catches(who, L, c, 0.12); catches(who, R, c, 0.12, 0.88); if (c > 0.4 && t > f + 2.2) sees(h.place.x + 0.05, 0.75, h.place.z + 0.3, 0.55); },
    ma(who, t, T, h) { const { face } = h; face.smile = 0.7; face.browUp = 0.3; const a = during(t, 0.2, T.c0 + 0.5, 0.35, 0.3), b = ramp(T.c0 + 0.9, T.c0 + 1.5, t); shivers(who, t, a * 0.8); /* she draws the shawl together */ for (const j of [R, L]) { const s = who.arms[j].s; palmTo(who, j, s * 0.05, 0.4 + 0.03 * (j ? 1 : -1), who.front + 0.09, [-s * 0.85, 0.35, 0.15], [0, 0, -1], { much: b, hold: 'fist' }); } if (t > T.c1) h.other(t % 4 < 2 ? 'girl' : 'boy'); },
  },
  { // 9. The sweater and the cap: warm again; mittens clap, a snowman comes rolling.
    boy(who, t, T, h) { const c = during(t, -1, T.c0 + 0.2, 0.01, 0.4) * (1 - 0.8 * during(t, T.name - 0.1, T.c0 + 0.2, 0.3)); shivers(who, t, c); wants(who, L, t, T, h, 0.1); warm(who, 'boy', t, T, h); },
    girl(who, t, T, h) { const c = during(t, -1, T.c0 + 0.2, 0.01, 0.4) * (1 - 0.8 * during(t, T.name - 0.1, T.c0 + 0.2, 0.3)), { face, sees } = h; shivers(who, t + 0.4, c); if (t < T.c0 && t > 0.6) sees(t > T.cap - 0.2 ? 0.45 : 0.1, 0.95, -0.8, 0.6); points(who, L, 0.15, who.torso * 1.3, 0.19, during(t, T.cap - 0.1, T.c0 + 0.2, 0.3)); face.browUp = 0.4 * during(t, T.name, T.c0, 0.3); const p = during(t, T.c0 + 0.9, T.c1 + 1.0, 0.35, 0.4); /* both hands at the cap */ for (const j of [R, L]) { const s = who.arms[j].s; palmTo(who, j, s * who.R * 1.06, who.torso + who.R * 1.35, who.R * 0.35, [-s * 0.15, 0.9, 0.2], [-s, 0, 0.05], { much: p, hold: 'give' }); } warm(who, 'girl', t, T, h); },
    ma(who, t, T, h) { holdsUp(who, t, T, h, 0.6, 0.86); if (t > SNOWMAN(T) && t < SNOWMAN(T) + 1.8) h.sees(...HEAP, 0.5); wave(who, R, t, during(t, SNOWMAN(T) + 1.8, T.yours - 0.2, 0.4, 0.4)); },
  },
  { // 10. The rain: the first big drops; they run under the roof and hold out their hands.
    boy(who, t, T, h) { const { face, sees } = h, run = T.name + 0.75; if (t < run) sees(h.place.x, 1.6, h.place.z + 0.5, 0.6); catches(who, L, during(t, 0.15, run + 0.1, 0.35, 0.25), 0.13); face.oh = 0.55 * during(t, T.name - 0.1, run + 0.2, 0.25); face.browUp = 0.6 * during(t, 0.1, run + 0.5); face.laugh = 0.7 * during(t, run + 0.3, run + 2.4, 0.3); const c = during(t, run + 1.9, T.len - 0.3, 0.45, 0.4); catches(who, R, c, 0.2, 0.95); if (c > 0.4) (t % 3 < 1.6 ? sees(0.75, 0.62, -1.3, 0.6) : h.other('girl')); face.laugh = Math.max(face.laugh, 0.45 * c); face.glad = glee(t, run + 3.2); },
    girl(who, t, T, h) { const { face, sees } = h, run = T.name + 0.6; if (t < run) sees(h.place.x, 1.6, h.place.z + 0.5, 0.6); const u = during(t, T.name - 0.05, run + 1.1, 0.25, 0.3); /* both hands over her head as she runs */ for (const j of [R, L]) { const s = who.arms[j].s; palmTo(who, j, s * who.R * 0.35, who.torso + who.R * 2.05, who.R * 0.25, [-s, 0.1, 0.15], [0, -1, 0], { much: u, hold: 'flat' }); } face.oh = 0.5 * during(t, T.name - 0.1, run + 0.2, 0.25); face.laugh = 0.8 * during(t, run + 0.2, run + 2.6, 0.3); claps(who, t, during(t, run + 2.0, run + 4.0, 0.4, 0.4)); const c = during(t, run + 4.2, T.len - 0.3, 0.4, 0.4); catches(who, R, c, 0.14, 0.95); if (t > run + 1.4) (t % 3.4 < 2 ? sees(0.3, 0.4, -1.5, 0.55) : (h.out.see = [0, 0.8, 0.13, 0.55])); face.glad = glee(t, run + 2.3); },
    ma(who, t, T, h) { const { face, sees } = h, a = during(t, T.name - 0.1, T.name + 2.2, 0.4, 0.5); if (lensOn) { /* in a headset the children stay before the eyes: she does not call them, she holds out a hand too */ catches(who, R, during(t, T.name + 0.2, T.len - 0.3, 0.5, 0.4), 0.2, 0.9); } else /* come, quickly! */ for (const j of [R, L]) { const s = who.arms[j].s, b = Math.sin(t * 7); palmTo(who, j, s * 0.24, 0.5 + 0.03 * b, 0.32, [s * 0.1, 0.5 + 0.2 * b, 0.8], [0, 0.8, -0.4], { much: a, hold: 'open' }); } face.smile = 0.8; face.laugh = 0.5 * during(t, T.name + 1.2, T.name + 3.4); if (t < T.name + 3) h.other(t % 2 < 1 ? 'boy' : 'girl'); else sees(-0.2, 0.9, -1.6, 0.5); if (!lensOn) folds(who, ramp(T.name + 2.2, T.name + 2.8, t)); },
  },
  { // 11. The raincoat and the umbrella: out again, and into the puddle.
    boy(who, t, T, h) { const { face, sees } = h; if (t < T.c0) sees(t > T.umbrella - 0.1 ? 0.5 : 0, 0.9, -0.8, 0.6); points(who, R, -0.15, who.torso * 1.3, 0.19, during(t, T.name - 0.1, T.c0 + 0.2, 0.3)); face.browUp = 0.5 * during(t, 0.4, T.c0); face.oh = 0.4 * during(t, T.umbrella, T.umbrella + 0.7, 0.2); let joy = 0; for (const [at, w] of splashes(T)) if (w === 'boy') { jump(who, t, at, 0.13); joy = Math.max(joy, during(t, at, at + 1.1, 0.2, 0.4)); if (Math.abs(t - at - 0.2) < 0.3) sees(h.place.x, 0.1, h.place.z + 0.4, 0.5); } face.laugh = Math.max(0.5 * during(t, T.c1 - 0.2, T.yours, 0.3), 0.9 * joy); face.glad = glee(t, splashes(T)[0][0] + 0.45); },
    girl(who, t, T, h) { const { face, sees } = h; if (t < T.c0) sees(t > T.umbrella - 0.1 ? 0.5 : 0.1, 0.9, -0.8, 0.6); const u = after(t, T.umbrella - 0.05, 0.3) * (1 - after(t, T.c0, 0.4)); claps(who, t, u); const g = ramp(T.fetch + 0.15, T.fetch + 0.75, t); if (g > 0) { const [x, y, z] = HOLD(t, T); palmTo(who, L, x, y - who.leg, z, [-0.55, 0.5, 0.55], [-0.75, 0, -0.5], { much: g, hold: 'fist' }); } let joy = 0; for (const [at, w] of splashes(T)) if (w === 'girl') { jump(who, t, at, 0.06); joy = Math.max(joy, during(t, at, at + 1.0, 0.2, 0.4)); } else if (Math.abs(t - at - 0.5) < 0.45) h.other('boy', -0.3); face.laugh = Math.max(0.6 * during(t, T.fetch, T.yours, 0.3), 0.85 * joy, 0.55 * u); face.glad = glee(t, splashes(T)[1][0] + 0.45); },
    ma(who, t, T, h) { const { face } = h; face.smile = 0.85; if (t > T.c0) h.other('boy'); else h.sees(0.2, 0.9, -0.8, 0.5); claps(who, t, during(t, T.c1, T.c1 + 1.6, 0.4, 0.4), 1.9); wave(who, L, t, during(t, T.c1 + 2.2, T.yours - 0.2, 0.4, 0.4)); face.laugh = 0.5 * during(t, T.c1 + 1.5, T.yours); },
  },
  { // 12. All three seasons side by side; each shows the clothes for it, and they bow.
    boy(who, t, T, h) { ends(who, 'boy', t, T, h); }, girl(who, t, T, h) { ends(who, 'girl', t, T, h); },
    ma(who, t, T, h) { const { face } = h; face.smile = 0.85; const b = T.act + 2.6; if (t < b) h.other(t < T.act + 1 ? 'boy' : 'girl'); /* the umbrella lies on her shoulder: she stands in the rain */ palmTo(who, L, 0.1, 0.44, who.front + 0.1, [-0.35, 0.75, 0.45], [-0.75, 0, -0.5], { much: ramp(0.3, 0.9, t), hold: 'fist' }); const n = during(t, b + 0.4, b + 1.5, 0.4, 0.4); who.head.rotation.x += 0.3 * n; who.body.rotation.x += 0.07 * n; wave(who, R, t, during(t, b + 2.0, T.len + 9, 0.4)); face.laugh = 0.45 * during(t, b + 1.6, T.len + 9, 0.4); },
  },
];
/** Where the sun stands when it swells; the bell under the eave; where the snowman stands. */
export const SUN = [0.7, 8.0, -17]; const BELLS = [1.2, 1.52, -1.46], HEAPS = [1.02, 0.35, -1.66]; export let BELL = BELLS, HEAP = HEAPS;
export const pull = (t, T) => { let k = 0; for (const a of [0, 0.5, 1.0]) k += Math.max(0, Math.sin(Math.PI * clamp01((t - T.bell - a) / 0.3))); return k; };
/** The first flake is on her nose at this second; the snowman comes rolling from this one on. */
export const FLAKE = (T) => T.snow - 0.35, SNOWMAN = (T) => T.c1 + 0.35;
/** When they jump into the puddle, and who. */
export const splashes = (T) => [[T.fetch + 0.35, 'boy'], [T.fetch + 1.25, 'girl'], [T.fetch + 2.15, 'boy'], [T.fetch + 3.0, 'girl']].filter(([at]) => at < T.yours - 1.2);
/** Where she holds the stick of the umbrella, as her body sees it (y from the ground). */
export const HOLD = (t, T) => { const low = ramp(T.yours - 0.4, T.yours + 0.4, t); return [0.115, mix(0.8, 0.7, low), 0.12]; };
/** The cup: how far she has it (from mother's hand to hers), how far it is at her mouth. */
export const sips = (t, T) => [during(t, T.c1 + 0.55, T.yours - 0.9, 0.5, 0.4), during(t, T.c1 + 1.35, T.c1 + 2.85, 0.45, 0.45)];
/** Off to school: hands at the straps, the bell, marching, waving. */
function off(who, name, t, T, h) { const { face } = h, up = during(t, T.c0 + 1.0, T.bell + 0.35, 0.35, 0.35), m = during(t, T.bell + 0.5, T.yours - 0.5, 0.4, 0.4), i = name === 'boy' ? R : L; for (const j of [R, L]) { const s = who.arms[j].s; palmTo(who, j, s * 0.078, who.torso * 0.82, who.front + 0.075, [-s * 0.35, 0.9, 0.1], [-s * 0.2, 0, -1], { much: up, hold: 'fist' }); } march(who, t + (name === 'boy' ? 0 : 0.5), m); wave(who, i, t, during(t, T.bell + 0.85, T.yours - 0.4, 0.4, 0.4)); if (t > T.bell - 0.1 && t < T.bell + 0.8) h.sees(...BELL, 0.6); face.oh = 0.5 * during(t, T.bell, T.bell + 0.6, 0.15); face.laugh = Math.max(0.55 * up, 0.75 * m); face.glad = glee(t, T.bell + 1.6 + (i ? 0.7 : 0)); }
/** The hot sun: a hand over the eyes, then a wipe and a fan. */
function hot(who, i, t, T, h) { const { face, sees } = h, a = during(t, T.sun - 0.25, T.act - 0.9, 0.4, 0.35), b = during(t, T.act - 0.9, T.c0 + 0.1, 0.35, 0.3); shades(who, i, a); fans(who, i ? R : L, t, b); if (t < T.sun + 1.2 && t > 0.15) sees(...SUN, 0.42); else if (t < T.c0) sees(0.2, 0.9, -0.8, 0.55); face.oh = 0.5 * during(t, T.sun, T.sun + 1.1, 0.25) + 0.4 * b; face.browUp = 0.4 * a; }
/** The wind turns: they look up at the leaves, and it grows cold. */
function windy(who, i, t, T, h) { const a = during(t, T.turns + 0.3, T.turns + 1.7, 0.4, 0.4); h.sees(-0.5 + 0.5 * Math.min(2, t - T.turns), 1.5, -2.2, 0.6); points(who, i, who.arms[i].s * 0.14, who.torso * 1.45, 0.18, a); h.face.oh = 0.5 * a; h.face.browUp = 0.5; shivers(who, t, 0.7 * ramp(T.turns + 1.6, T.turns + 2.3, t)); }
/** Warm again: mittens clap, both look at the snowman. */
function warm(who, name, t, T, h) { const { face } = h, on = during(t, T.c0 + 0.8, T.c1 + 0.35, 0.3, 0.3), s0 = SNOWMAN(T), f = T.fetch + 0.95; if (name === 'boy') admires(who, t, on, h); if (t > s0 + 0.1 && t < s0 + 1.7) h.sees(...HEAP, 0.6); const c = during(t, f, f + 1.7, 0.25, 0.35); claps(who, t, c, 2.8); if (name === 'boy' && t > T.fetch - 0.1 && t < f) h.sees(h.place.x, 0.75, h.place.z + 0.3, 0.5); for (const j of [R, L]) { /* they hold out their hands for the mittens */ const s = who.arms[j].s; palmTo(who, j, s * 0.11, who.torso * 0.72, 0.21, [s * 0.05, 0.25, 1], [0, 1, 0.1], { much: during(t, T.fetch - 0.2, f, 0.3, 0.25), hold: 'open' }); } face.laugh = Math.max(face.laugh ?? 0, 0.55 * on, 0.8 * c, 0.6 * during(t, s0 + 0.8, s0 + 2.4, 0.3)); face.glad = Math.max(glee(t, f + 0.5 + (name === 'boy' ? 0 : 0.6))); }
/** The end: each shows a season with its clothes; the bow; a wave. */
function ends(who, name, t, T, h) { const { face, sees } = h, b = T.act + 2.6, i = name === 'boy' ? R : L, turn = lit(t, T), at = SHOWN[Math.max(0, turn)]; if (turn >= 0 && t < b) sees(at, 1.05, -0.8, 0.5); points(who, i, who.arms[i].s * 0.13, who.torso * 1.45, 0.2, during(t, T.act - 0.1, b - 0.1, 0.4, 0.35)); face.laugh = 0.45 * during(t, T.act, b, 0.4) + 0.6 * during(t, b + 1.7, T.len + 9, 0.4); namaste(who, during(t, b, b + 1.9, 0.5, 0.5), 0); bow(who, during(t, b + 0.4, b + 1.5, 0.4, 0.4)); wave(who, i, t, during(t, b + 2.0, T.len + 9, 0.4)); face.glad = glee(t, b + 2.6 + (i ? 0.4 : 0)); }
/** The last step: which of the three seasons is lit now (0 summer, 1 winter, 2 rain, -1 none), and where their clothes hang. */
const SHOWNS = [-0.13, 0.17, 0.68]; export let SHOWN = SHOWNS; export const lit = (t, T) => { const k = Math.floor((t - T.act + 0.15) / 0.85); return k < 0 || k > 2 ? -1 : k; };
/** The game with the ball: who has the turn swings the foot; the other waits with bent knees; both look at the ball. */
function balls(name, who, t, T, h) { if (t < T.c1 + 0.2) return; const b = ballAt(t, T), foot = name === 'boy' ? L : R; h.sees(b[0], b[1], b[2], 0.6); let joy = 0; for (const [at, w] of kicks(T)) { if (w === name) { kick(who, foot, t, at); joy = Math.max(joy, during(t, at, at + 0.9, 0.12, 0.4)); } else { const c = during(t, at, at + 0.95, 0.3, 0.3); who.hips.position.y -= who.leg * 0.05 * c; for (const a of who.arms) a.shoulder.rotation.z += a.s * 0.25 * c; } } h.face.laugh = Math.max(h.face.laugh ?? 0, 0.45 + 0.4 * joy); h.face.oh = 0; }
/** Where the ball is: on the ground by the boy's foot, or on its way. */
export function ballAt(t, T) { const rest2 = BALL, l = kicks(T); let at = rest2.boy, y = 0.088, roll = 0; for (const [k, who] of l) { if (t < k) break; const a = rest2[who], b = rest2[who === 'boy' ? 'girl' : 'boy'], u = clamp01((t - k) / 0.72), e = 1 - (1 - u) ** 1.7; at = [mix(a[0], b[0], e), a[1]]; y = 0.088 + 0.17 * Math.max(0, 4 * (u / 0.62) * (1 - u / 0.62)) + 0.03 * Math.max(0, Math.sin(Math.PI * clamp01((u - 0.62) / 0.38))); roll = at[0]; } return [at[0], y, at[1], -(at[0] - rest2.boy[0]) / 0.088]; }
/** A sweet in the open hand: before the chest, or held out to the other. */
function sweetHand(who, i, much, give) { const s = who.arms[i].s; palmTo(who, i, mix(s * 0.1, s * 0.03, give), who.torso * mix(0.72, 0.74, give), mix(0.16, 0.235, give), [-s * mix(0.5, 0.05, give), 0.12, mix(0.8, 1, give)], [0, 1, 0.05], { much, hold: 'give' }); }
function takes(who, i, much, eat) { const s = who.arms[i].s; palmTo(who, i, mix(s * 0.06, s * 0.02, eat), mix(who.torso * 0.74, who.torso + who.R * 0.42, eat), mix(0.2, who.R * 1.12, eat), [-s * mix(0.3, 0.75, eat), mix(0.1, 0.55, eat), mix(0.9, 0.1, eat)], [mix(0, 0, eat), mix(1, 0.3, eat), mix(0.05, -1, eat)], { much, hold: 'give' }); }
/** Which hand has the sweet: [who, how large]. */
export const sweetAt = (t, T) => { const s = after(t, T.c1 + 0.25, 0.3); if (s <= 0) return null; const over = ramp(T.c1 + 2.0, T.c1 + 2.4, t), /* two bites */ gone = 0.4 * ramp(T.c1 + 3.2, T.c1 + 3.34, t) + 0.6 * ramp(T.c1 + 3.6, T.c1 + 3.74, t); return { over, k: s * (1 - gone) }; };

/* -------------------------------------------------------------- the line -- */

/** Where a piece belongs: whose it is, and which of their pieces. */
export const OWNER = { tee: ['boy', 'tee'], kurta: ['boy', 'kurta'], frock: ['girl', 'frock'], shirt: ['boy', 'shirt'], shorts: ['boy', 'shorts', 'school'], shirtG: ['girl', 'shirt'], skirt: ['girl', 'skirt', 'schoolgirl'], check: ['boy', 'check'], cotton: ['girl', 'cotton'], sweater: ['boy', 'sweater'], cap: ['boy', 'cap'], capG: ['girl', 'cap'], mitten: ['boy', 'mitten'], mittenG: ['girl', 'mitten'], raincoat: ['boy', 'raincoat'] };
/**
 * What hangs on the front line: { n: the piece, x, y (under the rope), z, k: how large, a, b: how much it sways }; what somebody puts on leaves it in its change.
 * In a headset (`lens`) the pieces are a little smaller and stand closer to the word.
 */
export function line(i, t, T, clock, lens = false) {
  const breeze = (own) => 0.045 * Math.sin(clock * 1.25 + own) + 0.02 * Math.sin(clock * 2.3 + own * 2), late = (x0, x1, a, b) => { const k = ramp(a, b, t), v = smooth(clamp01((t - a) / (b - a)) + 0.12) - k; return [mix(x0, x1, k), (x1 - x0) * v * 1.2 + 0.1 * (x1 - x0) * Math.exp(-Math.max(0, t - b) * 1.6) * Math.sin(Math.max(0, t - b) * 5.2) * (t > b ? 1 : 0)]; }, l = [], gust = changes(i, T).length ? 0.35 * during(t, T.c0 - 0.35, T.c1, 0.4) : 0;
  const come = (n, x, k, from = 0, { y = 0, z = 0, until = Infinity, own = 1.4, over = 0.62, tip = 0 } = {}) => { const [at, b] = late(1.8, x, from, from + over), [gone, b2] = until < 1e6 ? late(0, 1.9, until, until + 0.7) : [0, 0]; if (t < from || t > until + 0.75) return; l.push({ n, x: at + gone, y, z, k, a: breeze(own) + gust, b: (-b - b2) * 0.3 + tip }); };
  if (i === 0) { const g = 0.22 * during(t, T.name - 0.3, T.name + 1.8, 0.4, 1.2) * Math.sin(clock * 4.2), a = Math.max(1.75, T.name - 0.5); if (t < 2.3) { const [x, b] = late(-0.06, 1.8, 1.45, 2.2), [x2, b2] = late(0.45, 2.3, 1.45, 2.2); l.push({ n: 'tee', x, k: 1.5, a: breeze(1), b: 0.04 - b * 0.3 }, { n: 'frock', x: x2, k: 0.98, a: breeze(2.2), b: -0.03 - b2 * 0.3 }); } if (t > a) for (const [j, [n, x, k]] of [['tee', -0.17, 0.66], ['frock', 0.09, 0.53], ['kurta', 0.33, 0.56]].entries()) { const from = Math.max(2.25, a) + j * 0.12, [at, b] = late(1.8, x, from, from + 0.7); if (t > from) l.push({ n, x: at, k, a: breeze(j) + g, b: -b * 0.3 }); } }
  if (i === 1) { const [x, b] = late(-0.17, 0.1, 0, 0.6), k = ramp(0, 0.7, t); l.push({ n: 'tee', x, k: mix(0.66, 1.52, k), a: breeze(1) + gust, b: -b * 0.5 }); if (t < 0.9) for (const [n, x0, k0] of [['frock', 0.09, 0.53], ['kurta', 0.33, 0.56]]) { const [x2, b2] = late(x0, x0 + 1.6, 0, 0.75); l.push({ n, x: x2, k: k0, a: breeze(2.2), b: -b2 * 0.3 }); } }
  if (i === 2) come('frock', 0.12, 1.16); if (i === 3) come('kurta', 0.1, 1.22); if (i === 4) come('silk', 0.17, 0.72);
  // Two whole uniforms: a shirt with the shorts, a shirt with the skirt.
  if (i === 5) { const k = 1.06; come('shirt', -0.07, k, 0, { own: 1 }); come('shorts', -0.07, k, 0, { y: -0.35 * k, z: -0.022, own: 1 }); come('shirtG', 0.34, k, 0.1, { own: 1.5 }); come('skirt', 0.34, k, 0.1, { y: -0.345 * k, z: -0.022, own: 1.5 }); }
  if (i === 6) { const from = Math.max(1.5, T.act - 1.6); come('check', -0.06, 1.22, from, { own: 1 }); come('cotton', 0.38, 1.02, from + 0.12, { own: 2 }); }
  if (i === 8) { come('sweater', 0.03, 1.42); come('capG', 0.46, 0.95, Math.max(0.35, T.cap - 1.0), { own: 2.6, tip: 0.16 }); /* the mittens hang beside the heads, never over them (in a headset the board with the word fills the place left of the boy) */ come('mitten', lens ? 0.13 : -0.2, 0.7, T.c1 - 0.1, { own: 3 }); come('mittenG', lens ? 0.62 : 0.18, 0.7, T.c1, { own: 3.7 }); }
  if (i === 10) come('raincoat', -0.02, 1.22);
  if (i === 11) for (const [j, [n, x, k, y]] of [['cotton', SHOWN[0] - 0.075, 0.54, 0], ['sweater', SHOWN[1] - 0.07, 0.62, 0], ['cap', SHOWN[1] + 0.09, 0.5, 0], ['raincoat', SHOWN[2], 0.62, 0]].entries()) { const own = j < 1 ? 0 : j < 3 ? 1 : 2, on = during(t, T.act - 0.15 + own * 0.85, T.act + 0.7 + own * 0.85, 0.25), up = j === 2 ? 0.14 : 0; come(n, x, k * (1 + 0.14 * on), j === 3 ? 1.35 : 0.3 + j * 0.12, { y, own: j * 1.3, tip: up }); const q = l.at(-1); if (q) q.a += 0.3 * on * Math.sin((t - T.act) * 7); }
  /* (in a headset some hang at a place of their own; what comes or goes keeps its way) */ if (lens) for (const q of l) { q.x = q.x * 0.84 + 0.05 + (CHASHMA.ASIDE[i === 0 && t < 2.25 ? 'first' : i]?.[q.n] ?? 0); q.k *= 0.84; if (q.y) q.y *= 0.84; } return l;
}
/** The word: from which second it hangs, and until when. Before the season turns it rolls up: what a word says is true as long as it hangs there. */
export const word = (i, t, T) => (i === 0 ? pop2(t, T.name - 0.12) : i === 7 || i === 9 ? pop2(t, Math.max(0.1, T.name - 0.12)) : Math.max(1 - ramp(0, 0.28, t), pop2(t, Math.max(0.32, T.name - 0.12)))) * (1 - ramp(T.turns - 0.1, T.turns + 0.3, t)), wordOf = (i, t) => (i && i !== 7 && i !== 9 && t < 0.3 ? i - 1 : i);
const pop2 = (t, from) => { const u = (t - from) / 0.55; return u <= 0 ? 0 : u >= 1 ? 1 : 1 - (1 - u) ** 3; };
/** How high the line is pulled: it comes down when mother stands beside a piece (then it does not cross her face), and goes up over the heads for what follows. */
export const hoist = (i, t, T) => { const low = [0, 1, 1, 1, 1, 1, 1, 0, 1, 0, 0, 0][i]; /* in a headset only half as far: the cloth with the word stays over the heads of the two who wait */ const d = lensOn ? 0.5 : 1; return low ? (i === 6 ? 1 - d * during(t, T.act - 2.5, T.c0 + 1.0, 0.7, 0.9) : 1 - d * during(t, -0.2, T.c0 + 1.0, 0.7, 0.9)) * (i === 4 ? /* over mother's head */ 2 : 1) : 1; };

/** What somebody wears in this moment. */
export function wears(name, i, t, T) { let on = i ? WORN[name][i - 1] : BEFORE[name]; for (const c of changes(i, T)) if (c.who === name && t >= c.at + c.over * c.down) on = c.to; return on; }
/** How far a piece is on its way from the line (0) to who puts it on (1), and which change it is; null while it hangs. */
export function flight(n, i, t, T) { for (const c of changes(i, T)) if (c.fly.includes(n)) return t >= c.at ? { c, u: clamp01((t - c.at) / c.over) } : null; return null; }
/** The petals round everybody who changes now: [{ who, k }]. */
export const petals = (i, t, T) => changes(i, T).filter((c) => c.petals && t > c.at && t < c.at + c.over + 0.4).map((c) => ({ who: c.who, k: clamp01((t - c.at - 0.06) / (c.over + 0.35)) }));
/** How festive it is. */
export const feast = (i, t, T) => (i === 3 ? ramp(T.c0 + 0.2, T.c1 + 0.6, t) : i === 4 ? 1 - ramp(0, 0.7, t) : 0);

/* --------------------------------------------------------------- weather -- */

/** Light, snow and rain of a moment. The seasons go over into each other in one flow: the last seconds of a step belong already to the next. */
export function season(i, t, T) {
  const S = SEASONS; if (i < 6) { const f = feast(i, t, T); return f > 0.001 ? between(S.summer, S.feast, f) : S.summer; }
  if (i === 6) { const k = ramp(T.sun - 0.3, T.sun + 1.3, t), w = between(S.summer, S.noon, k); if (t < T.turns) return w; const u = t - T.turns, q = between(w, S.cold, ramp(0.1, 2.2, u)); return { ...q, ground: { ...q.ground, gold: ramp(0, 0.9, u), leaf: 1 - 0.8 * ramp(0.7, 2.4, u) }, wind: 0.35 + 1.5 * during(u, 0, 9, 0.8), blow: 0.02 + 0.5 * clamp01(u / 2.4) }; }
  if (i === 7) { const f = T.snow, w = between(S.cold, S.winter, ramp(f - 0.6, f + 2.6, t)); return { ...w, ground: { ...w.ground, gold: 1, leaf: 0.2 * (1 - ramp(0, 1.4, t)), snow: ramp(f - 0.1, f + 3.4, t) }, wind: mix(1.6, 0.35, ramp(0.3, 2.6, t)), blow: Math.min(1, 0.52 + 0.48 * clamp01(t / 2.2)), snowing: ramp(f - 0.2, f + 1.6, t), cold: ramp(0, 1.5, t) }; }
  if (i === 8) { if (t < T.turns) return S.winter; const u = t - T.turns, w = between(S.winter, S.thaw, ramp(0.1, 2.3, u)); return { ...w, snowing: S.winter.snowing * (1 - ramp(0, 0.7, u)), ground: { ...w.ground, snow: 1 - ramp(0.1, 2.4, u) * 0.9, gold: 0, leaf: ramp(0.7, 2.4, u) } }; }
  if (i === 9) { const w = between(S.thaw, S.rain, ramp(0, T.name + 0.5, t)), k = 0.22 * ramp(T.name - 0.1, T.name + 0.15, t) + 0.78 * ramp(T.act - 0.2, T.act + 1.2, t); return { ...w, raining: k, ground: { ...w.ground, snow: 0.1 * (1 - ramp(0, 0.5, t)), drops: k, wet: 0.45 + 0.55 * ramp(T.name, T.name + 1.4, t), pool: 0.35 + 0.65 * ramp(T.act, T.act + 2.8, t) } }; }
  if (i === 10) return S.rain; const k = ramp(0.1, 1.3, t); return { ...between(S.rain, S.recap, k), zones: k };
}
/** How far the view has gone in: near to who wears it now, and back again for the cards. */
export const near = (i, t, T) => { const at = [null, T.c1 + 0.1, T.c1 + 0.1, T.c1 + 0.1, null, T.c1 + 0.1, T.c1 - 0.2, 0.5, T.c1 + 0.1, T.name + 2.0, T.c1 + 1.1, null][i]; return at === null ? 0 : (i === 9 ? 0.62 : 1) * ramp(at, at + 1.6, t) * (T.yours < 1e6 ? 1 - ramp(T.yours - 0.7, T.yours + 0.5, t) : 1); };
/** The cloud that brings the rain: 0 far, 1 over the yard. */
export const cloud = (i, t, T) => (i === 8 ? 0.45 * ramp(T.turns + 0.6, T.len, t) : i === 9 ? 0.45 + 0.55 * ramp(0, T.act, t) : i === 10 ? 1 : 0);
void track; void some;
