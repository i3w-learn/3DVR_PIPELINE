/**
 * What happens in "गिनती 1 से 20", second by second (ghati.js draws it): the morning of a small bee that wakes twenty flowers for a girl.
 *
 * All is a sum of the step and its own second. THE COUNT: a flower counts from the moment it is half open; `count` is how many do, and the figure is
 * only there while it is the same number (`figure`).
 *
 * THE NEW FLOWER GROWS UP. Its stem stretches while it is still a bud, so that it stands clear over the heads of its row; there it opens, large, and its lower
 * rim stays over the others (`FLOOR`). So every flower that counts is seen whole at every moment. Then the row is counted with light: 1, 2, and the
 * new one last; and the new one sinks back into its place (tools/check/ghati-count.js looks at the drawn picture whether anything covers a flower).
 * The rows that are finished stand together as 5, 5, 5 to the right of it (`DONE`), so that also they are seen while the number is said.
 *
 * THE VIEW stands still before each row. From row to row it changes in a dark blink of 0.45 s, four times in the lesson: at the end of the steps of nothing,
 * five, ten and fifteen; girl and bee change their places in that moment. Only at the very end it draws back a little.
 *
 * Each number has its own small surprise (`TURNS`): the same bee, another way to open.
 *   1 the first ray of the sun finds it   2 a drop rolls off on the bee's nose   3 it is late and is tickled   4 it bows to the girl   5 the row sways, light runs along it
 *   6 ring by ring like a firework   7 the bee is lifted by the petals   8 pop, with a swirl   9 pollen, and the bee sneezes   10 two rows dance, a butterfly comes
 *   11 shy: half, shut, open   12 the wind opens it   13 the bee whispers to it   14 it shakes off its dew   15 the row dances and she claps
 *   16 petal after petal   17 it follows the bee round   18 peek-a-boo   19 a bed for a tired bee   20 the whole slope dances
 */
import { LAP, count as fingers, fingersFor } from './ghati-gudiya.js';
import { PLACE, ROWS, SEAT, high } from './ghati-dhara.js';
import { TAU, after, blend, clamp01, drift, during, mix, pop, smooth, some, track } from './ghati-stuff.js';

const rowOf = (n) => Math.floor((n - 1) / 5), seatOf = (n) => (n - 1) % 5;
/** A daisy lies flat open and is broader than the others: so it is a little smaller. */
const BROAD = [1, 1, 1, 0.90];
/** The twenty places: root, height shut and open, size at rest, its own small turn. */
export const BEDS = Array.from({ length: 20 }, (_, i) => { const r = Math.floor(i / 5), q = i % 5, x = PLACE[q], z = ROWS[r].z; return { x, z, y: ROWS[r].y, root: high(x, z), low: 0.27 + 0.05 * some(i, 203), tall: 0.455 + 0.014 * some(i, 204), size: (0.153 + 0.004 * some(i, 205)) * BROAD[r], roll: 0.5 * (some(i, 206) - 0.5), aim: [0.10 * (some(i, 207) - 0.5) - 0.16 * PLACE[q], 0.18 + 0.08 * some(i, 208)] }; });
/** The flower that opens: how large it gets, over what height all of it stays (over the row's ground), and where its middle comes to in the five places: leaning a little to the middle, so that it hides neither the figure nor the girl. */
export const LARGE = 0.305, FLOOR = 0.648;
const AIM = { flat: [-0.434, -0.394, -0.294, -0.113, 0.005], lens: [-0.28, -0.24, -0.16, -0.06, 0.04], both: { flat: -0.392, lens: -0.280 } };
/** ALL THAT WAS COUNTED STAYS SEEN: the finished rows stand together as 5, 5, 5 to the right of the flower that opens (which then always opens beside the figure, `AIM.both`), one over the other, each on its own ledge.
 *  Seen from before row p: where the first of a row stands, the step to the next, how large they are, and how high each row is; all as parts of the distance. */
const DONE = { flat: { 1: [-0.035, 0.107, 0.049, [0.365]], 2: [-0.045, 0.096, 0.044, [0.475, 0.335]], 3: [-0.050, 0.081, 0.037, [0.445, 0.330, 0.215]] }, lens: { 1: [0.030, 0.098, 0.045, [0.36]], 2: [0.015, 0.096, 0.044, [0.465, 0.325]], 3: [0.010, 0.080, 0.036, [0.440, 0.325, 0.210]] } };
/** Before row r one stands here, and before the whole slope (4). In a headset nearly the same. */
const OVER = 0.55, FLAT = [...ROWS.map(({ y, z }) => [0.40, y + OVER, z + 1.28]), [0.144, 0.62, 1.48]], LENS = [...ROWS.map(({ y, z }) => [0.30, y + OVER, z + 1.36]), [0.15, OVER, 1.60]], END = [0.36, 0.60, 1.42];
const beds = new Map(), bedOf = (q, place, lens) => { const r = Math.floor(q / 5), p = Math.min(place, 3); if (r >= p || place === 4 && lens === null) return BEDS[q]; const key = `${q} ${p} ${lens}`; if (!beds.has(key)) { const e = (lens ? LENS : FLAT)[p], [first, step, wide, up] = (lens ? DONE.lens : DONE.flat)[p], b = BEDS[q], d = e[2] - b.z - 0.04, x = e[0] + d * (first + step * (q % 5)); beds.set(key, { ...b, x, root: high(x, b.z), tall: e[1] + d * up[r] - b.y + 0.010 * d * (some(q, 209) - 0.5), size: wide * d * (0.98 + 0.04 * some(q, 205)), aim: [(e[0] - x) / d + 0.10 * (some(q, 207) - 0.5), -0.06 + 0.08 * some(q, 208)] }); } return beds.get(key); };
/** The hour of each place: first light, morning sun, the shade of the tree, full day. */
const HOUR = [0.10, 0.42, 0.72, 1, 0];
/** Seconds the flower stays large after its word; then it takes its place, and the whole row can be counted. */
export const STAY = 2.35, DOWN = STAY + 1.15;
/** The dark moment, so long before the end of a step. */
const CUT = 0.55;
/** From here on it is the child's turn, after the word. */
export const TURN = { 5: 4.1, 8: 3.8, 10: 4.7, 15: 4.1, 20: 5.4 };

/** How open a flower is: `T` is its word; half open exactly there. */
const opening = (t, T, { quick = 0.55, slow = 0.62, over = 1.05 } = {}) => track(t, [[T - quick, 0], [T, 0.5], [T + slow, over], [T + slow + 0.45, 1]]);
const TURNS = {
  3: { open: (t, T) => Math.max(0, 0.10 * during(t, T - 0.95, T - 0.55, 0.12), track(t, [[T - 0.26, 0], [T, 0.5], [T + 0.30, 1.10], [T + 0.62, 0.97], [T + 0.9, 1]])), shake: (t, T) => during(t, T - 0.9, T - 0.1, 0.1) },
  4: { nod: (t, T) => 0.40 * during(t, T + 1.2, T + 2.2, 0.4) },
  6: { open: (t, T) => track(t, [[T - 0.5, 0], [T, 0.5], [T + 0.35, 0.72], [T + 0.55, 0.74], [T + 0.95, 1.06], [T + 1.3, 1]]) },
  8: { open: (t, T) => track(t, [[T - 0.16, 0], [T, 0.5], [T + 0.16, 1.14], [T + 0.42, 0.96], [T + 0.7, 1]]), spin: (t, T) => -TAU * 0.75 * (1 - smooth((t - T + 0.2) / 1.0)) },
  11: { open: (t, T) => track(t, [[T - 1.0, 0], [T - 0.7, 0.30], [T - 0.36, 0.06], [T, 0.5], [T + 0.7, 1.04], [T + 1.1, 1]]) },
  12: { sway: (t, T) => 0.10 * during(t, T - 0.5, T + 1.4, 0.35, 0.7) * (1 + 0.35 * Math.sin(t * 9)) },
  13: { nod: (t, T) => 0.10 * during(t, T - 0.85, T - 0.30, 0.2) + 0.22 * during(t, T + 1.0, T + 2.1, 0.2) * (0.5 - 0.5 * Math.cos((t - T - 1.0) * 11)) },
  14: { shake: (t, T) => during(t, T + 1.0, T + 1.9, 0.12) },
  16: { open: (t, T) => track(t, [[T - 0.55, 0], [T, 0.5], [T + 1.25, 1.02], [T + 1.6, 1]]), turn: 1 },
  17: { round: 1 },
  18: { open: (t, T) => track(t, [[T - 1.0, 0], [T - 0.78, 0.22], [T - 0.50, 0.03], [T - 0.34, 0.03], [T, 0.5], [T + 0.34, 1.10], [T + 0.7, 1]]) },
};
export const openOf = (n, t, T) => (TURNS[n]?.open ?? opening)(t, T);

/** The dewdrop of the second flower: it jumps off the petal, and lands on the bee's nose; seconds after the word. */
const DROP = [1.35, 1.80];
/** Her face at rest: the corners of the mouth up, the lips a little open. */
const CALM = { smile: 1.15, laugh: 0.42 };
/** At rest she counts on her fingers: one hand open before her, the forefinger of the other goes from finger to finger; `k` which one (0 to 4), `tap` how near. */
const TELL = (k, tap) => [{ at: [0.40 - 0.10 * (4 - k), -3.50 + 0.10 * Math.sin((Math.PI * k) / 4) + 0.14 * (1 - tap), 1.72], along: [-0.95, 0.30, -0.08], palm: [-0.1, -0.5, -0.85], elbow: [0.9, -0.8, 0.1], hand: fingersFor(1), free: 1, big: 1.25 }, { at: [-0.98, -4.10, 1.50], along: [0.04, 1, 0.05], palm: [0.02, 0, 1], elbow: [-0.7, -0.9, 0.1], hand: fingersFor(5), free: 1, big: 1.3 }];
/** Hands together and apart: `d` how far. */
export const CLAP = (d) => [1, -1].map((s) => ({ at: [s * (0.13 + d), -3.05, 1.45], along: [s * (-0.10 + d * 0.3), 0.9, 0.42], palm: [-s, 0.05, 0.05], elbow: [s * 0.8, -0.8, -0.2], hand: [[0.10, 0.05, 0.05, 0.02], [0.05, 0.06, 0.08, 0.04], [0, 0.07, 0.08, 0.04], [-0.03, 0.07, 0.09, 0.05], [-0.07, 0.06, 0.10, 0.05]], free: 1 }));
const WIDEHAND = [[0.34, -0.1, -0.03, -0.03], [0.17, -0.03, 0.05, 0.02], [0.04, -0.02, 0.05, 0.02], [-0.09, -0.02, 0.06, 0.03], [-0.22, -0.02, 0.07, 0.03]];
export const JOY = (w) => [1, -1].map((s) => ({ at: [s * 1.62, -0.85 + 0.10 * Math.sin(w + s), 0.65], along: [s * 0.35, 1, 0.05], palm: [0, 0, 1], elbow: [s * 0.7, -0.6, 0.1], hand: WIDEHAND, free: 1, big: 1.15 }));
/** A hand that greets: held up, waving from the wrist. */
export const WAVE = (w) => ({ at: [-1.62 + 0.06 * Math.sin(w), -1.25, 0.95], along: [-0.12 + 0.38 * Math.sin(w), 1, 0.05], palm: [0, 0, 1], elbow: [-0.6, -1, 0.1], hand: WIDEHAND, free: 1, big: 1.25 });
/** Both hands before her eyes. */
const PEEK = [1, -1].map((s) => ({ at: [s * 0.50, -0.92, 1.36], along: [s * -0.16, 1, -0.10], palm: [s * -0.12, 0, -1], elbow: [s * 0.7, -1, 0.2], hand: [[0.1, 0.1, 0.1, 0.05], [0.06, 0.06, 0.08, 0.04], [0, 0.07, 0.08, 0.04], [-0.05, 0.07, 0.09, 0.05], [-0.10, 0.06, 0.10, 0.05]], free: 1, big: 1.1 }));
export const arms = (a, b, k) => { const e = smooth(k); return a.map((p, i) => { const q = b[i], m = blend({ free: 0, big: 1, lift: 0, ...p }, { free: 0, big: 1, lift: 0, ...q }, e), out = 0.55 * Math.sin(Math.PI * e) * Math.min(1, Math.abs(q.at[1] - p.at[1])); m.at = [m.at[0] + (i ? -out : out) * 0.5, m.at[1], m.at[2] + out * 0.35]; return m; }); };

/** Where the girl sits in row r. */
const stone = (r) => [SEAT.x, ROWS[r].y, ROWS[r].z + SEAT.z];
/** The four that open before the count, from the nearest up: which, how far aside and how high its head goes, how large it gets. */
const FOUR = [{ q: 18, x: 0.36, y: 0.62, size: 0.27 }, { q: 10, x: -0.92, y: 0.76, size: 0.40 }, { q: 9, x: 0.94, y: 0.78, size: 0.47 }, { q: 0, x: -0.82, y: 0.86, size: 0.54 }];
/** When the four open: at "bloom", between, at "colour", at "smell". */
const fourAt = (w) => [w.bloom, Math.max(w.bloom + 1.15, (w.bloom + w.colour) / 2), w.colour, w.smell];
/**
 * @param {number} i the step, from 0
 * @param {number} t its second
 * @param {{ T: number, w: object, long: number, clock: number, lens: boolean, yours: number, right: number, wrong: number }} o the second at which the flower opens (its number word, or a touch just before it);
 *   the step's other words; its length; from when on it is the child's turn, when the right card was chosen, and when the last one that does not fit (none: Infinity)
 */
export function stateAt(i, t, o) {
  const { T, w, long, clock, lens, yours = Infinity, right = Infinity, wrong = Infinity } = o, n = i >= 1 && i <= 20 ? i : 0, r = n ? rowOf(n) : 3, last = i === 21, change = i === 0 || n === 5 || n === 10 || n === 15, cut = change ? long - CUT : Infinity, past = t >= cut, place = i === 0 ? (past ? 0 : 4) : last ? 4 : past ? r + 1 : r;
  // The view.
  const spots = lens ? LENS : FLAT, view = { eye: [...spots[place]], blink: change ? clamp01(1 - Math.abs(t - cut) / 0.225) : 0 }; if (last) view.eye = blend(spots[3], lens ? spots[4] : END, smooth(t / 4.6)); else if (n && !past) view.eye[2] -= 0.03 * smooth((t - T + 0.3) / 2) * (1 - smooth((t - T - STAY) / 1.6));

  // The flowers.
  const flowers = BEDS.map((b, f) => ({ open: last || f < n - 1 ? 1 : 0, rise: 0, grow: 0, sway: 0.010 * drift(clock * 0.9, f), bob: 0, nod: 0, spin: 0, shake: 0, glow: 0, dew: 1, turn: 0, swell: 0 })), dance = (q, on, at, wide = 1) => { const f = flowers[q]; f.sway += on * 0.045 * wide * Math.sin(at * 4.2) * (Math.floor(q / 5) % 2 ? -1 : 1); f.bob += on * 0.018 * Math.abs(Math.sin(at * 4.2)); };
  /** Counted with light: full rows as a whole, then one by one, the new one last. */
  const counted = (from) => { for (let q = 0; q < n; q += 1) { const own = Math.floor(q / 5) === r, at = own ? from + 0.12 * r + 0.24 * (q % 5) : from + 0.12 * Math.floor(q / 5), k = Math.exp(-(((t - at) / 0.15) ** 2)); flowers[q].glow += (own ? 0.62 : 0.40) * k; flowers[q].swell += (own ? 0.05 : 0.03) * k; } };
  let hero = -1; const back = T + STAY, turn = TURNS[n] ?? {};
  if (n) { hero = n - 1; const f = flowers[hero]; f.open = openOf(n, t, T); f.rise = smooth((t - 0.08) / (T - 0.55)) * (1 - smooth((t - back - 0.42) / 0.73)); f.grow = after(t, T - 0.46, 0.98) * (1 - after(t, back, 0.62)); f.bob = 0.03 * Math.sin((t - T) * 9) * Math.exp(-Math.max(0, t - T) * 2.6) * (t > T); f.nod = turn.nod?.(t, T) ?? 0; f.spin = turn.spin?.(t, T) ?? -0.35 * (1 - smooth((t - T + 0.5) / 1.3)); f.shake = turn.shake?.(t, T) ?? 0; f.turn = turn.turn ?? 0; f.sway += turn.sway?.(t, T) ?? 0; f.glow = 0.16 * during(t, 0.1, T, 0.4, 0.3) + 0.18 * during(t, T - 0.1, T + 0.6, 0.15, 0.4); counted(T + 0.62); if (wrong < Infinity) counted(wrong + 0.9);
    if (n === 12) flowers.forEach((q, k) => { if (k !== hero && Math.floor(k / 5) === r) q.sway += 0.7 * turn.sway(t - 0.06 * (k % 5), T) * (q.open > 0.5 ? 0.45 : 1); });
    // Five, ten, fifteen, twenty: when the new one is back, the full rows sway.
    if (n % 5 === 0) { const on = during(t, T + DOWN - 0.5, Math.min(long - 0.9, yours + 1.2), 0.5, 0.9) + 0.9 * during(t, right + 0.1, Math.min(right + 3, long - 0.8), 0.4, 0.7); if (on > 0) for (let q = 0; q < n; q += 1) dance(q, on, t - T - 0.09 * (q % 5) - 0.08 * Math.floor(q / 5)); } }
  if (last) flowers.forEach((f, q) => { const at = t - (q % 5) * 0.16 - Math.floor(q / 5) * 0.22; dance(q, 1, at * 0.62, 0.9); f.glow += 0.35 * Math.exp(-(((at - 1.0) / 0.3) ** 2)); });
  // Before the count: one of each kind, on every ledge one, shows its colour and goes back to sleep. Nothing is open when the bee begins.
  if (i === 0) { const at = fourAt(w), shut = cut - 1.35; FOUR.forEach(({ q }, k) => { const f = flowers[q], a = at[k] - 0.12, z = shut + 0.12 * (3 - k); f.open = track(t, [[a, 0], [a + 0.85, 1.05], [a + 1.2, 1], [z, 1], [z + 0.75, 0]]); f.grow = after(t, a - 0.45, 1.0) * (1 - after(t, z, 0.95)); f.rise = f.grow; f.spin = -0.5 * (1 - smooth((t - a) / 1.2)); f.glow = 0.25 * during(t, a - 0.3, a + 1.2, 0.3, 0.6); f.sway += 0.02 * Math.sin((t - a) * 5) * during(t, a + 0.8, a + 2.4, 0.4); }); flowers.forEach((f, q) => { const a = t - w.flowers + 0.5 - (q % 5) * 0.12 - (3 - Math.floor(q / 5)) * 0.12; if (a > 0 && a < 1.3) { f.sway += 0.10 * Math.sin(a * 5) * Math.sin((Math.PI * a) / 1.3); f.glow += 0.25 * Math.sin((Math.PI * a) / 1.3); } }); }
  const count = i === 0 ? 0 : flowers.filter((f) => f.open >= 0.5).length;

  // Where every head is.
  const { eye } = view, kind = lens ? 'lens' : 'flat', goal = (q) => eye[0] + (lens ? 1.24 : 1.16) * (n > 5 ? AIM.both[kind] : AIM[kind][q % 5]), ride = n === 17 ? { a: 1.2 + TAU * smooth((t - T - 0.55) / 1.75), k: during(t, T + 0.3, T + STAY - 0.1, 0.4) } : null, heads = flowers.map((f, q) => {
    const b = bedOf(q, i === 0 ? 0 : place, lens), up = smooth(f.open * 1.4), g = f.grow, four = i === 0 ? FOUR.find((v) => v.q === q) : null, big = four ? four.size : LARGE * BROAD[Math.floor(q / 5)], size = mix(b.size, big, g) * (1 + f.swell * (1 - g)), rest = mix(b.low, b.tall, up), high1 = four ? four.y : FLOOR + size, tall = mix(rest, high1, f.rise), from = four ? 0.52 : n > 15 ? 0.625 : 0.65, over = smooth((tall - from) / (four ? 0.40 : n > 15 ? 0.105 : 0.14)) * (four ? f.rise : 1), small = q === hero && n > 17 ? 1 - 0.50 * Math.sin(Math.PI * over) * (1 - g) : 1 /* on its way back it goes through the free lane between the rows */, p = [mix(b.x, four ? four.x : q !== hero ? b.x : goal(q), over), b.y + tall, b.z + 0.04 + 0.08 * f.rise]; p[0] += f.sway * (q === hero && n > 5 ? 0.6 - 0.35 * g : 0.6 + 0.8 * g); p[1] += f.bob * (1 + g);
    const to = [eye[0] - p[0], eye[1] - p[1], eye[2] - p[2]], l = Math.hypot(...to), look = [mix(b.aim[0], to[0] / l - 0.08, g) + f.sway * 1.5, mix(b.aim[1], to[1] / l + 0.12, g) - f.nod * 1.3, mix(1, to[2] / l, g)]; if (f.shake) { look[0] += 0.22 * f.shake * Math.sin(t * 34); p[0] += 0.012 * f.shake * Math.sin(t * 34 + 1); } if (ride && q === hero) { look[0] += 0.42 * ride.k * Math.cos(ride.a); look[1] += 0.36 * ride.k * Math.sin(ride.a); } p[1] -= 0.05 * f.nod; p[2] += 0.05 * f.nod; return { at: p, look, size: size * small, roll: b.roll + f.spin, root: [b.x, b.root, b.z], lean: [f.sway * 0.8 + 0.25 * (p[0] - b.x), -0.03 * g], turn: f.turn }; });

  const s = { goal: n ? goal(hero) : 0, i, n, r, place, view, flowers, heads, hero, count, day: i === 0 ? (past ? HOUR[0] : 0.04) : last ? 1 : HOUR[place] + (n && !past ? 0.035 * seatOf(n) : 0), dawn: place === 4 || past ? -9 : ROWS[place].y - 0.45 }; s.figure = figure(s, t, { T, long, yours, right }); s.girl = girl(s, t, { ...o, cut }); s.bee = bee(s, t, { ...o, cut, ride }); s.titli = butterflies(s, t, o);
  s.drop = n === 2 && t > T + DROP[0] - 0.4 && t < T + DROP[1] + 0.9 ? { from: [heads[1].at[0] - 0.02, heads[1].at[1] - 0.02, heads[1].at[2] + 0.12], k: clamp01((t - T - DROP[0]) / (DROP[1] - DROP[0])), after: t - T - DROP[1], up: smooth((t - T - DROP[0] + 0.4) / 0.3) } : null;
  s.pollen = n ? { at: heads[hero].at, wide: heads[hero].size, from: n === 9 ? T + 2.12 : T - 0.05, n: n === 9 ? 44 : n === 6 ? 40 : 24, puff: n === 9 } : null; s.dew = n === 14 ? { at: heads[hero].at, wide: heads[hero].size, a: t - T - 1.02 } : null; s.wind = 1 + (n === 12 ? 5 * during(t, T - 0.6, T + 1.5, 0.35, 0.9) : 0); s.ray = n === 1 && !past ? during(t, 0.05, T + STAY + 0.4, 0.7, 0.9) : 0; s.rain = last ? t : -1; return s;
}
/** The figure: it comes as the flower is half open, and stays to the end of the step; while the class is asked how many there are, it is away. */
function figure({ n, i, count }, t, { T, long, yours, right }) { if (i === 21) return { n: 20, k: 1 }; if (!n || count !== n) return { n: 0, k: 0 }; const asked = after(t, yours - 0.05, 0.25) * (1 - after(t, right + 0.25, 0.35)); return { n, k: pop(t, T - 0.001, 0.42) * (1 - asked), away: after(t, long - 0.16, 0.14) * (i < 20 ? 1 : 0) }; }

function girl({ n, i, place, view, heads, hero }, t, { T, w, long, clock, yours = Infinity, right = Infinity, wrong = Infinity }) {
  const last = i === 21, g = { at: stone(place === 4 ? 3 : place), sit: SEAT.high, arms: LAP, face: { ...CALM }, nod: 0, roll: 0.03 * Math.sin(clock * 0.7), swing: 0, bow: 0.02, lean: 0 }, { eye } = view, look = (p, k) => { g.gaze = blend(g.gaze, p, smooth(k)); }, F = g.face, more = (name, k) => { F[name] = Math.max(F[name] ?? 0, k); };
  g.turn = Math.atan2(eye[0] - g.at[0], eye[2] - g.at[2]) * 0.92; g.gaze = [...eye];
  /* at rest: which flower of the row she is at, and the finger for it */ const own = n ? ((clock * 0.9) % 5 + 5) % 5 : 0, k5 = Math.floor(own), step5 = smooth((own - k5 - 0.72) / 0.28), many = n ? Math.max(1, seatOf(n) + 1) : 1, at5 = (k5 % many), REST = n ? TELL(mix(k5, (k5 + 1) % 5, step5), Math.sin(Math.PI * clamp01((own - k5) / 0.72))) : LAP; if (n) { g.arms = REST; const p = heads[rowOf(n) * 5 + at5].at; g.gaze = blend(g.gaze, [p[0], p[1] + 0.22, p[2] + 0.35], 0.75 * smooth((t - T - DOWN) / 0.5) * (1 - after(t, yours - 0.2, 0.4))); }
  if (n) { const h = heads[hero].at; look(h, during(t, 0.1, T + 1.15, 0.35, 0.4)); look([h[0], h[1] - 0.2, h[2]], during(t, T + STAY - 0.1, T + DOWN + 0.1, 0.4, 0.4)); more('oh', 0.75 * during(t, T - 0.25, T + 0.55, 0.18, 0.3)); F.laugh *= 1 - during(t, T - 0.25, T + 0.55, 0.18, 0.3); F.wide = during(t, T - 0.4, T + 0.7, 0.2); F.browUp = 0.8 * during(t, T - 0.4, T + 0.8, 0.2); more('laugh', 0.72 * during(t, T + 0.6, T + 2.4, 0.3, 0.6)); F.glad = 0.20 * during(t, T + 0.9, T + 1.9, 0.25, 0.3); g.lean = -0.05 * during(t, T - 0.5, T + 1.2, 0.5); g.nod += 0.10 * Math.sin((t - T) * 7) * during(t, T + 0.9, T + 2.2, 0.2);
    const to = Math.min(long - 0.75, n % 5 === 0 || n === 8 ? yours - 0.1 : 99, T + (n > 10 ? 4.0 : 6.5)), up = during(t, T + 0.12, to, 0.42, 0.45), beat = (t - T) * 6.6; if (n <= 10) g.arms = arms(REST, fingers(n, LAP), up); else if (n === 18) { g.arms = arms(REST, PEEK, during(t, T - 1.0, T + 0.10, 0.34, 0.26)); g.arms = arms(g.arms, JOY((t - T) * 6), during(t, T + 0.22, T + 2.4, 0.4, 0.5)); } else g.arms = arms(REST, n % 5 === 0 || n === 17 ? JOY((t - T) * 6) : CLAP(0.20 * Math.abs(Math.sin(beat * 0.72))), up);
    if (n === 4) { /* she bows back */ const b = during(t, T + 1.5, T + 2.6, 0.4); g.bow += 0.20 * b; g.nod += 0.22 * b; } if (n === 13) { g.roll += 0.14 * during(t, T - 0.9, T + 0.1, 0.3); } if (n === 12) g.swing = 0.5 * during(t, T - 0.4, T + 1.4, 0.3, 0.6) * (0.7 + 0.3 * Math.sin(t * 9)); if (n === 19) { g.roll += 0.18 * during(t, T + 1.3, T + 2.5, 0.4); }
    if (n % 5 === 0) { const d = during(t, T + DOWN - 0.5, yours + 0.6, 0.5) + during(t, right + 0.1, Math.min(right + 3, long - 0.9), 0.4); g.lean += 0.08 * d * Math.sin((t - T) * 4.2); more('laugh', 0.6 * d); }
    // Her question; a card that does not fit; the right one.
    const ask = during(t, yours, Math.min(right, long - 0.8), 0.5, 0.3), no = during(t, wrong + 0.1, wrong + 2.0, 0.3, 0.5), yes = during(t, right + 0.05, Math.min(right + 2.8, long - 0.8), 0.25, 0.5); if (ask > 0) { look([eye[0] - 0.12, eye[1] - 0.35, eye[2]], ask * (0.5 + 0.5 * Math.sin((t - yours) * 1.4 - 1))); F.browUp = Math.max(F.browUp, 0.55 * ask); g.roll += 0.07 * ask * Math.sin((t - yours) * 1.1); } g.tilt = no > 0 ? 0.10 * no * Math.sin((t - wrong) * 9) : 0; look([0, view.eye[1] - 0.1, ROWS[place === 4 ? 3 : place].z], no); if (yes > 0) { more('laugh', 0.85 * yes); F.glad = Math.max(F.glad, 0.3 * during(t, right + 0.3, right + 1.2, 0.2)); g.arms = arms(g.arms, JOY((t - right) * 7), yes); } }
  if (i === 0) { const a = fourAt(w), of = (k) => heads[FOUR[k].q].at; g.arms = arms(LAP, [LAP[0], WAVE(t * 8.5)], during(t, 0.25, 2.2, 0.4, 0.45)); more('laugh', 0.55 * during(t, 0.2, 1.8, 0.3, 0.5)); a.forEach((v, k) => { look(of(k), during(t, v - 0.2, v + (k > 1 ? 1.0 : 0.9), 0.3)); }); more('oh', 0.5 * during(t, a[0] + 0.1, a[0] + 0.9, 0.2, 0.4)); F.wide = during(t, a[0], a[3] + 1, 0.3); const sm = a[3] + 1.0; g.nod += -0.10 * during(t, sm, sm + 1.2, 0.3, 0.5); F.shut = during(t, sm + 0.2, sm + 0.75, 0.12); more('laugh', 0.5 * during(t, sm + 0.9, sm + 2.0, 0.3)); }
  if (last) { g.arms = arms(LAP, JOY(t * 5), during(t, 0.5, long - 2.2, 0.5, 0.7)); more('laugh', 0.7 * during(t, 0.3, long - 1.8, 0.4, 0.8)); F.glad = 0.25 * during(t, 1.4, 3.0, 0.3); look([g.at[0] - 0.25, g.at[1] + 1.9, g.at[2] + 0.5], during(t, 1.6, 4.4, 0.5) + during(t, 6.2, 8.0, 0.5)); g.lean = 0.06 * Math.sin(t * 2.6); }
  return g;
}

/** Where the bee waits: in the calm sky beside the figure, where the big flower was and where the next bud comes up to it. So it never stands before a flower that counts. */
const waitAt = (n, lens) => { const e = (lens ? LENS : FLAT)[rowOf(n)]; return { at: [e[0] - 0.46, e[1] + (lens ? 0.62 : 0.56), e[2] - (lens ? 1.44 : 1.22)], turn: 0.4 }; };
/** Where it is when step i ends; after the dark moment before the next row. */
const restOf = (i, lens) => (i === 21 ? { at: [-0.35, 0.95, 0.9], turn: 0.3 } : waitAt(i % 5 === 0 && i < 20 ? i + 1 : i, lens));
function bee({ n, i, view, heads, hero, goal }, t, { T, w, long, clock, cut, ride, lens, yours = Infinity, right = Infinity }) {
  const { eye } = view, S = 0.072, b = { at: [0, 0, 0], size: S, flap: 1, turn: 0, nose: 0.12, bank: 0, face: { smile: 1, gaze: [0, 0] }, head: [0, 0, 0], tail: [0, 0], feet: [], stretch: 0 }, F = b.face, hum = (p) => [p[0] + 0.014 * drift(clock * 2.2, 1), p[1] + 0.018 * drift(clock * 2.7, 2), p[2] + 0.012 * drift(clock * 2.4, 3)], fly = (keys) => { /* a way through places, softly bent */ let k = 0; while (k < keys.length - 2 && t >= keys[k + 1].t) k += 1; const a = keys[k], c = keys[Math.min(keys.length - 1, k + 1)], e = smooth((t - a.t) / Math.max(1e-3, c.t - a.t)), arc = (c.arc ?? 0.05) * Math.sin(Math.PI * e), d = Math.hypot(...c.at.map((v, q) => v - a.at[q])), v = Math.sin(Math.PI * e) * d; b.at = a.at.map((x, q) => mix(x, c.at[q], e)); b.at[1] += arc; const turnBy = ((c.turn - a.turn + Math.PI * 3) % TAU) - Math.PI; b.turn = a.turn + turnBy * smooth(e * 1.6 - 0.3); b.nose += -0.30 * v + (a.nose ?? 0) * (1 - e) + (c.nose ?? 0) * e; b.bank = -(c.at[0] - a.at[0]) * 0.9 * Math.sin(Math.PI * e); b.flap = mix(a.flap ?? 1, c.flap ?? 1, e); };
  F.shut = (() => { const q = (clock + 1.1) % 3.7; return q < 0.17 ? Math.sin((Math.PI * q) / 0.17) : 0; })();
  if (n) {
    const { at: h, size: R } = heads[hero], side = seatOf(n) > 2 ? -1 : 1, was = restOf(i - 1, lens), wait = waitAt(n, lens), bud = [h[0] + side * 0.085, h[1] + 0.150, h[2] + 0.075], off = n > 5 ? [h[0] + side * 0.10, h[1] + R + 0.10, h[2] + 0.10] /* over it: to its right the finished rows are seen */ : [h[0] + side * (R + 0.13), h[1] + 0.10 + 0.3 * R, h[2] + 0.13], back = T + STAY, come = [goal, BEDS[hero].y + FLOOR + BEDS[hero].size, BEDS[hero].z + 0.12] /* where the bud will be: it does not fly to meet it below, past the finished rows */, P = [{ t: 0, at: was.at, turn: was.turn }, { t: T - 0.66, at: [come[0] + side * 0.085, come[1] + 0.150, come[2] + 0.075], turn: -1.05 * side, nose: -0.42 }, { t: T - 0.30, at: bud, turn: -1.05 * side, nose: -0.46 }], sit = { t: T + 1.25, at: [h[0] + side * R * 0.42, h[1] + R * 0.66, h[2] + 0.115], turn: -0.55 * side, flap: 0, nose: 0.05 };
    if (n === 7) P.push({ t: T + 0.05, at: [h[0], h[1] + R * 0.80 + 0.09, h[2] + 0.10], turn: -0.3 * side, nose: 0.2, arc: 0.02 }, { t: T + 0.55, at: [h[0] + side * 0.05, h[1] + R + 0.10, h[2] + 0.12], turn: 0.4 * side, nose: 0.35, arc: 0.06 }, { ...sit, t: T + 1.15 }); else if (n === 13) P.splice(1, 2, { t: T - 0.80, at: [come[0] + side * 0.215, come[1] + 0.03, come[2] + 0.10], turn: -1.2 * side, nose: 0 }, { t: T - 0.28, at: [h[0] + side * 0.205, h[1] + 0.03, h[2] + 0.10], turn: -1.2 * side, nose: 0 }, { t: T + 0.30, at: off, turn: -0.75 * side, arc: 0.06 }, { t: T + 0.75, at: off, turn: -0.45 * side }, sit); else P.push({ t: T + 0.30, at: off, turn: -0.75 * side, arc: 0.10 }, { t: T + 0.75, at: off, turn: -0.45 * side }, sit);
    if (n === 17) { P.splice(-1, 1); } else P.push({ ...sit, t: back - 0.22 }); const top = [goal + side * 0.10, BEDS[hero].y + FLOOR + 2 * LARGE + 0.10, h[2] + 0.10]; P.push({ t: back + 0.34, at: top, turn: -0.4 * side, arc: 0.04 }, { t: back + 1.2, ...wait, arc: 0.03 }); fly(P); const seated = n === 17 ? 0 : during(t, sit.t - 0.08, back - 0.15, 0.12, 0.12); b.seated = seated > 0.5 ? { n: hero, side } : null; b.at = blend(hum(b.at), b.at, Math.max(seated, during(t, T - 0.7, T - 0.3, 0.1)));
    if (ride) { const k = during(t, T + 0.35, back + 0.2, 0.5, 0.5), a = ride.a; b.at = blend(b.at, [h[0] + R * 1.0 * Math.cos(a), h[1] + R * 1.0 * Math.sin(a), h[2] + 0.17], k); b.turn = mix(b.turn, -Math.PI * 0.5 * Math.sin(a), k * 0.7); b.nose += 0.5 * k * Math.cos(a); }
    b.stretch = 0.10 * during(t, T - 0.36, T - 0.12, 0.08) - 0.10 * during(t, T - 0.62, T - 0.38, 0.1); b.tail = [0.22 * seated * Math.sin(t * 6), 0.10 * Math.sin(t * 3)]; F.oh = during(t, T - 0.2, T + 0.5, 0.12, 0.25); F.laugh = Math.max(during(t, T + 0.75, T + 2.0, 0.2, 0.3), during(t, right + 0.1, right + 1.8, 0.2, 0.4)); b.head = [side * 0.40 * during(t, T + 0.6, back, 0.4), 0.12 * during(t, T + 1.6, back, 0.4), 0.10 * Math.sin(t * 2.2) * seated];
    if (n === 2) { /* the drop lands on its nose */ const k = during(t, T + DROP[1], T + DROP[1] + 0.65, 0.05); b.head[2] += 0.35 * k * Math.sin(t * 38); } if (n === 3) b.tail[0] += 0.5 * during(t, T - 0.95, T - 0.1, 0.1) * Math.sin(t * 30); if (n === 9) { const s1 = T + 2.1; b.head[1] += 0.45 * during(t, s1 - 0.6, s1, 0.4, 0.06) - 0.55 * during(t, s1, s1 + 0.3, 0.05, 0.2); F.shut = Math.max(F.shut, during(t, s1 - 0.2, s1 + 0.25, 0.12)); F.laugh *= 1 - during(t, s1 - 0.5, s1 + 0.4, 0.2); }
    if (n === 13) { const k = during(t, T - 0.82, T - 0.28, 0.1); F.oh = Math.max(F.oh, k * (0.35 + 0.35 * Math.sin(t * 24))); b.head[1] += 0.10 * k * Math.sin(t * 12); } if (n === 19) { /* so soft a bed: it lies down, and its eyes fall shut for a moment */ const k = during(t, T + 1.35, back - 0.2, 0.3, 0.15); b.lie = k; b.head[2] += 0.30 * k; b.tail[0] *= 1 - k; F.laugh *= 1 - k; F.oh = Math.max(F.oh, 0.7 * during(t, T + 0.95, T + 1.45, 0.2)); F.shut = Math.max(F.shut, during(t, T + 1.55, T + 2.08, 0.12)); }
    if (t >= cut) { const end = restOf(i, lens); b.at = hum(end.at); b.turn = end.turn; b.bank = 0; b.seated = null; b.flap = 1; }
  } else if (i === 0) { /* before the eyes of the class it flies from flower to flower: always near, and beside the one that opens */ const a = fourAt(w), near = (k, s1, far = 1.30) => { const { at, size } = heads[FOUR[k].q], goal = [FOUR[k].x + s1 * (FOUR[k].size * 0.92 + 0.10 * (eye[2] - at[2])), BEDS[FOUR[k].q].y + FOUR[k].y + 0.06 * (eye[2] - at[2]), at[2]], d = goal.map((v, q) => v - eye[q]), l = Math.hypot(...d); void size; return d.map((v, q) => eye[q] + (v / l) * far); }, end = restOf(0, lens); b.size = 0.084; fly([{ t: 0, at: [eye[0] - 0.62, eye[1] + 0.02, eye[2] - 1.22], turn: 0.6 }, { t: 1.2, at: [eye[0] - 0.40, eye[1] + 0.10, eye[2] - 1.25], turn: 0.3 }, { t: a[0] - 0.2, at: near(0, -1), turn: 1.1, nose: -0.25 }, { t: a[0] + 0.55, at: near(0, -1), turn: 0.9, nose: -0.1 }, { t: a[1] - 0.15, at: near(1, 1), turn: -1.1, nose: -0.2 }, { t: a[1] + 0.45, at: near(1, 1), turn: -0.9 }, { t: a[2] - 0.1, at: near(2, -1), turn: 1.1, nose: -0.2 }, { t: a[2] + 0.4, at: near(2, -1), turn: 0.9 }, { t: a[3] - 0.05, at: near(3, 1), turn: -1.1, nose: -0.2 }, { t: a[3] + 1.6, at: near(3, 1), turn: -0.8 }, { t: a[3] + 2.6, at: [eye[0] - 0.02, eye[1] + 0.40, eye[2] - 1.30], turn: 0.1, arc: 0.03 }, { t: long, at: [eye[0] - 0.02, eye[1] + 0.42, eye[2] - 1.30], turn: 0 }]); if (t >= cut) { b.at = end.at; b.turn = end.turn; b.bank = 0; b.size = S; b.nose = 0.12; } b.at = hum(b.at); F.laugh = during(t, 0.3, 1.5, 0.3) + during(t, a[3] + 1.0, a[3] + 2.4, 0.3);
  } else { /* over the whole valley */ const a = t * 0.9, from = restOf(20, lens), k = smooth(t / 1.5), at = [-0.06 + 0.13 * Math.sin(a), 1.06 + 0.05 * Math.sin(a * 2), eye[2] - 1.38 + 0.10 * Math.cos(a)].map((v, q) => mix(from.at[q], v, k)); b.at = hum(at); b.turn = 0.35 + 0.55 * Math.cos(a); b.bank = -0.3 * Math.cos(a); F.laugh = during(t, 0.4, 3.2, 0.4); }
  return b;
}
/** The butterflies: one comes at ten; over the broad meadow there are three. They stay behind the row, never before a flower that counts. */
function butterflies({ n, i, place }, t, { T, clock }) {
  const out = [], one = (own, x, y, z, wide, tall, size, k = 1) => { const a = clock * (0.52 + 0.13 * own) + own * 2.3, fast = 7.5 + own, glide = smooth(0.5 + 0.8 * Math.sin(clock * 0.9 + own * 2)); if (k > 0.01) out.push({ at: [x + wide * Math.sin(a), y + tall * Math.sin(a * 1.7 + own) + 0.018 * Math.sin(clock * fast), z + 0.14 * Math.cos(a)], turn: 0.7 * Math.cos(a) * (wide > 0 ? 1 : -1), flap: mix(1.15, 0.35, glide) * Math.abs(Math.sin(clock * fast * 0.5)) + 0.12, size, own, k }); };
  if (n === 10 && place === 1) { const k = smooth((t - T - 1.4) / 2.4), { y, z } = ROWS[1]; if (k > 0) one(0, mix(2.9, 1.86, k), y + mix(1.3, 0.92, k), z - 0.36, 0.10, 0.05, 0.095); }
  if (place === 3 || i === 21 || (i === 15 && place === 3)) { one(0, -0.98, 0.42, -0.72, 0.18, 0.08, 0.085); one(1, 2.05, 0.96, -1.0, 0.16, 0.07, 0.085); one(2, -0.30, 0.70 - 0.02, -1.25, 0.28, 0.05, 0.080); } return out;
}
