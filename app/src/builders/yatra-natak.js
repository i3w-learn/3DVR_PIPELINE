/**
 * WHAT HAPPENS in "Animals of the hot desert and the cold snow" (yatra.js), step by step: where each animal is, what it does at which word, where the view stands, which
 * place it is and how far the front of the change has run. Every number is a sum of the step's own second, so Back, Next and Pause are always right. Registers nothing.
 *
 *   1 desert: the two travellers greet; a camel lies in the sand   2 it rises, comes, wants no water, walks on under a wandering sun   3 the fox sleeps, night falls, it comes out
 *   4 the lizard sprints and lifts its hot feet   5 the snake slides into the shade and curls up; then the wind rises and SAND BECOMES SNOW   6 the two in warm coats
 *   7 the bear shakes itself and sits   8 the penguin cannot fly; it dives, and one looks into the water from the side; then the storm carries them up into the mountains
 *   9 the yak   10 a rock opens its eyes: the snow leopard   11 the goat climbs; then warm sand blows in from the left   12 both lands side by side
 *
 * In 2, 3, 7, 8 and 12 a game follows (`game` of the plan: `ask`, `self` the second it begins and answers itself).
 */
import { as, curled, dart, glide, kneel, leap, sit, sitUp, trot, turning, waddle, walk } from './yatra-chaal.js';
import { HEIGHT, POOL, WATER } from './yatra-jagah.js';
import { TAU, V, after, blend, clamp01, during, hold, mix, smooth } from './yatra-stuff.js';
import { HAATH } from './yatra-log.js';

/** Where each is at home, in metres of the set. */
const X0 = -2.8, CAMEL = [X0 - 1.75, -5.6], FOX = [2.86, -3.10], LIZARD = [3.05, -3.0], BEAR = [2.50, -4.40], PENGUIN = [1.62, -4.28], YAK = [1.0, -3.5], FAR_CAMEL = [-8.5, -15.5];
/** The seconds at which the large changes begin, counted from the end of their step, and how long they run. */
const CHANGE = { 4: [4.9, 3.7], 7: [3.6, 3.1], 10: [3.3, 2.9] };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), face = (a, b) => Math.atan2(b[0] - a[0], b[b.length - 1] - a[a.length - 1]);
/** A road through points; `at(s)` the place after `s` metres. */
const road = (list, n = 240) => { const c = new THREE.CatmullRomCurve3(list.map((p) => V(p[0], p.length > 2 ? p[1] : 0, p.at(-1))), false, 'centripetal'), P = c.getPoints(n), S = [0]; for (let i = 1; i < P.length; i += 1) S.push(S[i - 1] + P[i].distanceTo(P[i - 1])); const long = S.at(-1), at = (s) => { const q = Math.min(long, Math.max(0, s)); let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= q) a = m; else b = m; } const k = (q - S[a]) / Math.max(1e-6, S[b] - S[a]); return [mix(P[a].x, P[b].x, k), mix(P[a].y, P[b].y, k), mix(P[a].z, P[b].z, k)]; }; return { long, at }; };
/** The snake's road: from the left over the hot sand in front of the small rock, round its corner into the shade beside it, and there round and round, one ring on the other; its head comes to rest on top. `IN`: where on the road the first ring begins. */
const COIL = [5.52, -5.24], SNAKE = (() => { const l = [[2.4, 0, -4.56], [3.2, 0, -4.56], [4.0, 0, -4.56], [4.70, 0, -4.55], [5.20, 0, -4.58], [5.56, 0, -4.76], [5.72, 0, -5.02]]; for (let i = 0; i <= 28; i += 1) { const k = i / 28, a = k * 10.8, r = mix(0.168, 0.088, smooth((k - 0.54) / 0.16)); l.push([COIL[0] + Math.cos(a) * r, 0.116 * smooth((k - 0.52) / 0.14), COIL[1] - Math.sin(a) * r]); } l.push([COIL[0] - 0.02, 0.200, COIL[1] - 0.02], [COIL[0] - 0.07, 0.212, COIL[1] + 0.13]); return road(l); })(), IN = (() => { let d = 2; while (d < SNAKE.long && SNAKE.at(d)[2] > COIL[1]) d += 0.01; return d; })();
/** The penguin's way under water, from where it goes in to where it shoots out: [across, height, ahead]. */
const DIVE = road([[1.00, -0.12, -4.40], [0.50, -0.40, -4.44], [-0.35, -0.62, -4.50], [-1.15, -0.60, -4.56], [-1.58, -0.46, -4.42], [-1.20, -0.36, -4.22], [-0.45, -0.52, -4.18], [0.15, -0.74, -4.20], [0.62, -0.62, -4.24], [0.98, -0.20, -4.27], [1.22, 0.32, -4.28]]);

export class Natak {
  constructor(plan, place) { this.plan = plan; this.lang = 'en'; this.won = {}; const known = new Map(); this.top = (x, z) => { const k = `${x},${z}`; if (!known.has(k)) known.set(k, place.top(x, z)); return known.get(k); }; }
  /** The second of a word in step `i` (from 0). */
  at(i, word) { const a = this.plan.steps[i].at; return (a[this.lang] ?? a.en)[word]; }
  long(i) { return this.plan.steps[i].length; }
  /** The change of the place in step `i`: how far it has run at second `t`, 0 to 1. */
  change(i, t) { const c = CHANGE[i]; return c ? clamp01((t - this.long(i) + c[0]) / c[1]) : 0; }
  /** The moments at which, in a headset, the view goes to another place behind a short blink. */
  cuts(i) { return i === 4 ? [this.long(4) - 5.9] : i === 7 ? [this.at(7, 'swim') + 0.05, this.long(7) - 4.3] : i === 8 ? [this.long(8) - 2.9] : i === 10 ? [this.long(10) - 3.6] : []; }
  /** The second at which the word of the step leaves the picture (before another land is seen). */
  leaves(i) { return i === 4 ? this.long(4) - 5.7 : i === 7 ? this.long(7) - 4.2 : i === 8 ? this.long(8) - 3.2 : i === 10 ? this.long(10) - 3.6 : 1e6; }

  /** The second at which the child is asked something in step `i` (1e6: never). */
  asks(i) { return i === 1 ? Math.max(1.72, this.at(1, 'walk')) + 7.2 : i === 2 ? Math.max(this.at(2, 'night') + 0.45, this.at(2, 'out')) + 3.2 : i === 6 ? this.at(6, 'fur') + 5.4 : i === 7 ? this.at(7, 'swim') + 5.2 : i === 11 ? 7.5 : 1e6; }

  /** Where the eye is: [across, how high, ahead, how high the ground is under it (that gives the size of the set)], in metres of the set. `worn`: in a headset. */
  view(i, t, worn = false) {
    const k = worn ? 1.08 : 1, back = worn ? 0 : (this.narrow ?? 0) * [0.2, 0.45, 0, 0, 0, 0.2, 0.2, 0.15, 0.3, 0, 0.45, 0.50][i] + (i > 9 ? 0.30 : 0) /* on a narrow window the eye stands further back, so that nobody is cut at the sides */, from = (x, y, z, d, f = y) => [x, worn ? y * (f === y ? 1.06 : 1) : y, z + d * k + back, worn && f === y ? f * 1.06 : f], [c0, c1] = this.cuts(i), goes = (a, b, at, over) => (worn ? (t < at + 0.24 ? a : b) : blend(a, b, smooth((t - at) / over)));
    if (i === 0) return from(X0 + 0.02, 0.92, -4.1, 2.12);
    if (i === 1) return from(X0 + (worn ? 0.20 : mix(-0.30, 0.15, smooth((t - 4.4) / 4))), 1.18, -5.5, 3.3);
    if (i === 2) return from(FOX[0] + 0.06 + 0.05 * smooth((t - 3) / 3), 0.172, FOX[1], worn ? 0.60 : 0.555 + 0.045 * smooth((t - this.at(2, 'night')) / 2.4));
    if (i === 3) return from(LIZARD[0] - 0.02, 0.102, LIZARD[1], 0.285);
    if (i === 4) { const near = this.at(4, 'hide'), q = smooth((t - near + 0.2) / 4.2), c = smooth((t - near - 2.6) / 2.6), a = worn ? from(4.62, 0.38, -4.55, 1.25) : from(mix(4.02, 5.78, q), mix(0.32, 0.30, c), mix(-4.56, COIL[1], c), mix(1.03, 0.92, c)); return goes(a, this.view(5, 0, worn), c0, 1.7); }
    if (i === 5) return from(3.42, 0.92, -4.1, 2.10);
    if (i === 6) return from(2.72 - (worn ? 0.60 : (0.56 + 0.18 * (this.narrow ?? 0)) * smooth((t - this.asks(6) + 1.3) / 1.8)), 1.05, BEAR[1], 2.62);
    if (i === 7) { const a = from(1.20, 0.72, PENGUIN[1], 1.72), b = [worn ? 0.30 : -0.02, -0.25, -3.9 + (worn ? 1.72 : 1.33), 0.72], c = this.view(8, 0, worn); return t < c1 ? goes(a, b, c0, 1.15) : goes(b, c, c1, 1.3); }
    if (i === 8) return goes(from(0.42, 0.95, YAK[1], 2.35), this.view(9, 0, worn), c0, 1.6);
    if (i === 9) return from(-0.86, 1.20, -7.9, 1.62);
    if (i === 10) { const up = worn ? 0 : smooth((t - this.at(10, 'climb') - 0.6) / 2.6), a = [1.62 + 0.70 * up, 1.16 + 0.58 * up, -5.0 + 0.65 * up + back + (worn ? 3.3 : 3.05), worn ? 1.24 : 1.16]; return goes(a, this.view(11, 0, worn), c0, 1.6); }
    return from(worn ? 0.10 : 0, 0.78, -4.0, worn ? 2.6 : 2.0);
  }

  /** The place: { from, to, turn, split, night, storm, hue, sun, clouds, halves }. */
  world(i, t) {
    const cloud = [[0, 0.9], [3.1, 0.8], [5.2, 0.4], [7.3, 0.7], [9.4, 0.9], [1.0, 1], [4.2, 0.8], [7.1, 1], [0, 0.45], [3.3, 0.25], [6.2, 0.6], [2.2, 0.5]][i], calm = { from: 0, to: 0, turn: 0, split: 0, night: 0, storm: 0, hue: 0, sun: 0, clouds: cloud, halves: [1, 1] }, L = this.long(i), k = this.change(i, t), gust = (much) => much * Math.sin(Math.PI * clamp01(k * 0.92 + 0.04)) ** 0.9 * (k > 0 && k < 1 ? 1 : 0);
    if (i < 5) {
      if (i === 1) return { ...calm, sun: clamp01((t - 4.3) / 9) }; if (i === 2) return { ...calm, night: smooth((t - this.at(2, 'night') + 0.75) / 1.5) * (1 - smooth((t - L + 1.25) / 1.1)) };
      if (i === 4) return { ...calm, shade: smooth(t / 1.1) * (1 - smooth(k / 0.6)), to: k > 0 ? 1 : 0, turn: k, storm: Math.max(0.26 * smooth((t - L + 6.2) / 1.3) * (1 - smooth((k - 0.5) / 0.5)), gust(0.80)), hue: smooth((k - 0.10) / 0.45) }; return calm;
    }
    if (i < 7) return { ...calm, from: 1, to: 1, turn: 1, hue: 1 };
    if (i === 7) return { ...calm, from: 1, to: k > 0 ? 2 : 1, turn: k > 0 ? k : 1, storm: gust(0.90), hue: 1 };
    if (i < 10) return { ...calm, from: 2, to: 2, turn: 1, hue: 2 };
    if (i === 10) return k > 0 ? { ...calm, from: 2, to: 0, split: 1, turn: 0.5 * smooth(k), storm: gust(0.80), hue: 2 - 1.6 * smooth(k * 1.6) } : { ...calm, from: 2, to: 2, turn: 1, hue: 2 };
    const a = this.at(11, 'name'), b = this.at(11, 'cold') - 0.55, end = 7.1, left = during(t, a - 0.4, b, 0.4), right = during(t, b, end, 0.4); return { ...calm, from: 2, to: 0, split: 1, turn: 0.5, hue: 0.4, halves: [1 - 0.42 * right, 1 - 0.42 * left] };
  }

  /* ------------------------------------------------------------- desert -- */

  camel(i, t, { S, H, child }) {
    const lie = (more = {}) => { const p = kneel(as(S, { x: CAMEL[0], z: CAMEL[1], yaw: 1.22, smile: 0.8, chew: 0.9, spot: child, eyes: { lid: 0.10, soft: 0.2 } }), H, 1, 0.98); return { ...p, neck: [0.10, -0.46 + 0.02 * Math.sin(t * 0.9)], head: [0.35, 0.10, 0], ...more }; };
    if (i === 0) { const k = after(t, this.at(0, 'animals') - 0.2, 0.7); return lie({ head: [mix(0.30, -0.70, k), 0.06, 0], neck: [mix(0.10, -0.25, k), -0.46 + 0.02 * Math.sin(t * 0.9)] }); }
    if (i === 1 || (i === 2 && t < 0.55)) {
      if (i === 2) t += this.long(1); const g = Math.max(1.72, this.at(1, 'walk')), up = 1 - smooth((t - 0.10) / 1.55), ease = (u, v, way) => { const w = way / v, r = 0.45; if (u <= 0) return 0; const a = clamp01(u / r), b = clamp01((u - w) / r); return Math.min(way, v * (u - r * (a - a * a / 2)) + 0 * b); }, s1 = 1.05 * smooth((t - g) / 1.55), s2 = 1.75 * clamp01(0.5 - 0.5 * Math.cos(Math.PI * clamp01((t - g - 2.95) / 3.9))), s = s1 + s2; void ease;
      const n = during(t, g + 1.35, g + 3.0, 0.35), shake = hold(t - g - 1.95, 0.15, 0.75, 0.25), look = during(t, 0.2, g + 0.3, 0.4) + after(t, g + 6.4, 0.7), x = CAMEL[0] + 0.985 * s, z = CAMEL[1] + 0.17 * s, go = clamp01(Math.max(during(t, g, g + 1.55, 0.3), during(t, g + 2.95, g + 6.85, 0.4)));
      let p = as(S, { x, z, yaw: mix(1.22, 1.40, smooth((t - g) / 1.2)), smile: 0.8, chew: 0.6 * (1 - go), spot: child, eyes: { lid: 0.10 + 0.5 * shake, soft: 0.25 }, tail: [0.1, 0], wag: 0.8 }); p = go > 0.01 || up <= 0 ? walk(p, H, s, { long: 1.95, high: 0.17 * Math.max(0.02, go), fold: 0.75 * go, nod: 1.1 * go, sway: 1.1 * go }) : kneel(p, H, up, 0.98);
      // The neck low to the pot, then "no": to and fro; then up again and on over the dunes.
      return { ...p, neck: [p.neck[0] - 0.30 * look + 0.16 * shake * Math.sin(t * 11), p.neck[1] - 0.14 * (1 - n) + 0.30 * n - 0.30 * up], head: [p.head[0] - 0.62 * look + 0.42 * shake * Math.sin(t * 11 + 0.5), p.head[1] + 0.02 - 0.10 * n, p.head[2] + 0.10 * shake * Math.sin(t * 11)] };
    }
    if (i === 11) { const p = as(S, { x: -2.65, z: -7.5, y: Math.max(0, HEIGHT.desert(-2.65, -7.5)), yaw: 0.80, spot: child, smile: 0.8, chew: 0.8, head: [-0.25, 0.02, 0], neck: [-0.10, 0] }), k = smooth((t - this.asks(11) + 1.7) / 1.6); return k > 0 ? as(kneel(p, H, k, 0.98), { neck: [-0.10, -0.46 * k], head: [-0.25, mix(0.02, 0.10, k), 0] }) : p; } if (i > 4) return null;
    const s = 0.35 * (t + 9 * (i - 2)), x = FAR_CAMEL[0] + s; return i < 2 || i > 4 || (i === 4 && this.change(4, t) > 0.35) ? null : walk(as(S, { x, z: FAR_CAMEL[1], y: HEIGHT.desert(x, FAR_CAMEL[1]), yaw: 1.5 }), H, s, { long: 2.0, high: 0.16 });
  }

  fox(i, t, { S, H, child }) {
    if (i === 11) return as(S, { x: -1.24, y: 0.275, z: -3.46, yaw: 0.45, spot: child, smile: 0.8, head: [0.05, -0.05, 0.10 * Math.sin(t * 1.3)] }); if (i !== 2) return null; const bed = as(S, { x: FOX[0], z: FOX[1], yaw: -1.75, smile: 0.6, wag: 0.1, eyes: { lid: 1, happy: 0 } });
    const night = this.at(2, 'night'), out = Math.max(night + 0.45, this.at(2, 'out')), ear = smooth((t - night + 0.15) / 0.35), open = smooth((t - night - 0.25) / 0.30), rise = smooth((t - out + 0.25) / 0.85), name = during(t, 0.15, 1.9, 0.3), rest = 1 - rise;
    const go = clamp01((t - out - 0.60) / 1.5), way = 0.42 * smooth(go); let p = as(bed, { x: FOX[0] - 0.02 * rise + 0.30 * smooth(go), z: FOX[1] + 0.05 * smooth(go), yaw: mix(-1.75, 0.62, smooth((t - out - 0.1) / 0.9)), eyes: { lid: 1 - Math.max(open, 0), happy: 0, wide: 0.25 * during(t, night + 0.4, out + 0.6) }, spot: child, smile: 0.7, breath: 1.6, wag: 0.2 + 0.6 * rise });
    const twitch = 0.45 * name * Math.max(0, Math.sin(t * 5.2)) ** 3; p = as(p, { earL: [0.30 * ear * Math.sin(t * 7) * rest + twitch, 0.30 * ear, 0], earR: [0.30 * ear * Math.sin(t * 6 + 2) * rest, 0.30 * ear, 0] });
    { const off = t - this.long(2) + 1.5; if (off > 0) { const q = 0.5 * off * off * 1.0 + 0.35 * off, k = smooth(off / 0.3); return trot({ ...p, x: p.x + q * k, z: p.z - 0.10 * q, yaw: mix(p.yaw, 1.45, smooth(off / 0.4)) }, H, q, { long: 0.30, high: 0.035, spring: 0.008 }); } } /* the day comes back: off it goes behind the rocks */
    if (rise < 1) p = { ...curled(p, H, rest), coil: -0.66 * smooth(rest) }; if (go > 0 && go < 1) p = walk(p, H, way, { long: 0.24, high: 0.03, fold: 0.9 });
    const tilt = Math.max(0, Math.sin((t - out - 2.3) * 0.9)) ** 2 * after(t, out + 2.3, 0.4); return as(p, { head: [p.head[0] - 0.25 * rise, p.head[1] - 0.05 * rise, p.head[2] + 0.30 * tilt], neck: [p.neck[0] - 0.12 * rise, p.neck[1]], tail: [p.tail[0] + 0.4 * rise, p.tail[1] + 0.25 * rise * Math.sin(t * 4)] });
  }

  /** The runs of the lizard: [second, how long, from, to]. */
  runs() { const r = this.at(3, 'run'), [x, z] = LIZARD, a = [x + 0.02, z], l = [x - 0.30, z - 0.16], b = [x + 0.36, z - 0.10], c = [x - 0.06, z + 0.02]; return [[r - 0.12, 0.26, a, l], [r + 0.42, 0.46, l, b], [r + 2.55, 0.42, b, [x - 0.33, z - 0.05]], [r + 4.1, 0.34, [x - 0.33, z - 0.05], c]]; }
  lizard(i, t, { S, child }) {
    const H = S.feet.map(([a, b, c]) => [a, b, c]); if (i === 11) return lifts(as(S, { x: -0.82, y: 0.275, z: -3.34, yaw: 0.35, spot: child, smile: 0.6, head: [0.1, -0.22, 0] }), 0.6 * during(t, 1, 7, 0.5), t); if (i !== 3) return null;
    const [x, z] = LIZARD, still = as(S, { x: x + 0.02, z, yaw: -0.98, smile: 0.6, spot: child, head: [0.42, -0.22, 0], neck: [0.15, -0.14] }); if (t < 0.45) { const k = smooth((t + 0.12) / 0.55); return dart({ ...still, x: mix(x + 0.42, still.x, k), z: z - 0.06 * (1 - k), yaw: mix(-1.45, still.yaw, k) }, H, 0.4 * k, { long: 0.11 }); }
    // The sand is hot: it lifts its feet in turns, two across; then a flash across the whole picture, a stop, "hot, hot!", and back.
    const R = this.runs(), run = R[0][0]; let p = still, gone = 0, yaw = still.yaw, since = t - 0.4;
    for (const [a, over, from, to] of R) { const way = face(from, to), k = clamp01((t - a) / over), far = Math.hypot(to[0] - from[0], to[1] - from[1]), e = k < 0.15 ? k * k / 0.255 : k > 0.8 ? 1 - ((1 - k) ** 2) / 0.34 : 0.0882 + ((k - 0.15) / 0.65) * (0.8824 - 0.0882), turn = smooth((t - a + 0.16) / 0.16); if (t > a - 0.16) { yaw += wrap(way - yaw) * turn; p = { ...p, yaw }; } if (k > 0) { p = { ...p, x: mix(from[0], to[0], e), z: mix(from[1], to[1], e) }; gone += far * e; since = t - a - over; if (k < 1) return { ...dart(p, H, gone, { long: 0.115, wild: 1.15 }), run: 1 }; } }
    const quietly = smooth(since / 0.25) * (t > run ? 1 : 0), d = wrap(face([p.x, p.z], [child[0], child[2]]) + (p.yaw > 0 ? 0.55 : -0.55) - p.yaw); p = as(p, { yaw: p.yaw + d * quietly * 0.75, head: [mix(0.42, p.yaw > 0 ? -0.35 : 0.35, quietly), -0.22 - 0.05 * Math.sin(t * 5), 0] });
    return lifts(p, t < run ? 0.75 * during(t, 0.7, run - 0.05, 0.25) : during(since, 0.25, 9, 0.3) * (0.70 + 0.30 * (t < R[2][0] ? 1 : 0)), t);
  }

  /** The snake: `at` how far its head has come on its road. */
  snake(i, t, { child }) {
    if (i === 11) { const way = (d) => { const q = d; return [-3.12 + 0.82 * q, Math.max(0, HEIGHT.desert(-3.12 + 0.82 * q, -4.3)) + 0.015, -4.30 + 0.085 * Math.sin(q * 8.5)]; }; return { at: 1.0, way, lift: 0.75, tongue: 1, spot: child, eyes: { soft: 0.3 }, x: 0, y: 0, z: 0, yaw: 0 }; }
    if (i !== 4 || this.change(4, t) > 0.02) return null; const far = this.at(4, 'hide') - 0.35, over = 5.4, k = clamp01((t - far) / over), e = k < 1 ? 0.5 - 0.5 * Math.cos(Math.PI * k) : 1, start = 2.05, s = start + 0.15 * clamp01(t / far) + (SNAKE.long - start - 0.15) * mix(k, e, 0.75), up = 0.85 * during(t, -1, far + 0.5, 0.5) + 0.35 * during(t, far + 0.5, far + over * 0.7, 0.4), near = 0;
    // Its body lies in bends that go along with it; while it is in the open it comes sideways towards us, slowly.
    const way = (d) => { const [x, y, z] = SNAKE.at(d), a = SNAKE.at(d - 0.03), b = SNAKE.at(d + 0.03), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, bend = 0.140 * Math.sin(d * 5.7) * (1 - smooth((d - IN + 1.1) / 0.6)); const X = x - ((b[2] - a[2]) / l) * bend, Z = z + ((b[0] - a[0]) / l) * bend; return [X, y + mix(Math.max(0, HEIGHT.desert(X, Z + near)), Math.max(0, HEIGHT.desert(COIL[0], COIL[1])), smooth((d - IN + 0.35) / 0.4)) + 0.012, Z]; };
    return { at: s, way, lift: up, tongue: 1, spot: child, yaw: 0, x: 0, y: 0, z: near, eyes: { soft: 0.3, lid: 0.35 * after(t, far + over + 0.4, 0.8) } };
  }

  /* --------------------------------------------------------------- snow -- */

  bear(i, t, { S, H, child }) {
    if (i === 11) return sitUp(as(S, { x: 2.30, z: -4.10, y: 0.12, size: 0.74, yaw: -0.72, spot: child, smile: 0.9, head: [0.05, 0.02, 0.06 * Math.sin(t * 1.4)] }), H, 1); if (i !== 6) return null; const [x, z] = BEAR, fur = this.at(6, 'fur'), come = smooth((t + 0.7) / 1.3), Y = -0.98, look = as(S, { x: x + 0.45 * (1 - come), z: z - 0.12 * (1 - come), yaw: Y, smile: 0.9, spot: child, head: [0.58, 0.02, 0], neck: [0.2, 0] });
    if (come < 1) return walk(look, H, 0.48 * come, { long: 1.25, high: 0.12 }); const shake = hold(t - fur + 0.15, 0.2, 1.35, 0.4), down = smooth((t - fur - 1.85) / 1.5), turn = smooth((t - fur - 1.6) / 1.4), W = this.won[6] ?? 1e6, glad = during(t, W, W + 1.9, 0.3);
    let p = as(look, { shake: 0.80 * shake, eyes: { lid: 0.9 * shake, happy: 1 }, yaw: mix(Y, -0.36, turn), head: [mix(0.58, 0.26, turn), 0.02, 0.15 * during(t, fur + 3.6, 1e5, 0.5) * Math.sin(t * 1.4) + 0.10 * glad * Math.sin(t * 8)] }); if (down <= 0 && turn > 0 && turn < 1) p = turning(p, H, turn, Y, -0.36, 1, 0.08); if (down <= 0) return p; p = sitUp(p, H, down); const wave = Math.max(during(t, fur + 3.5, fur + 5.4, 0.4), glad); if (wave > 0) p.feet = p.feet.map((f, n) => (n === 1 ? [f[0] - 0.10 * wave, f[1] + (0.30 + 0.05 * Math.sin(t * 9)) * wave, f[2] + 0.12 * wave, f[3], f[4]] : f)); return p; // he waves with one paw
  }

  penguin(i, t, { S, H, child }) {
    if (i === 11) return as(S, { x: 1.32, z: -3.84, y: 0.12, yaw: -0.62, spot: child, smile: 0.6, wings: [0.25 + 0.2 * Math.sin(t * 3), 0.25 + 0.2 * Math.sin(t * 3)] }); if (i !== 7 || this.change(7, t) > 0.42) return null; const [X, Z] = PENGUIN, fly = this.at(7, 'fly') - 0.1, swim = this.at(7, 'swim'), drop = swim - 0.62, way = 4.3, W = this.won[7] ?? 1e6;
    // It comes waddling; it beats its flippers and hops, and hops, and stays on the ground; it lets itself fall on its belly, slides over the rim, and flies: under water.
    const w = clamp01((t + 0.4) / 1.35), base = as(S, { x: X + 0.22 * (1 - w), z: Z, yaw: -0.42, spot: child, smile: 0.6 }); if (t < drop) { if (w < 1) return waddle(base, H, 0.24 * w); const flap = during(t, fly, drop - 0.05, 0.15), q = Math.max(0, t - fly) / 0.42, h = q % 1, n = Math.floor(q), up = flap * Math.max(0, Math.sin(Math.PI * clamp01((h - 0.12) / 0.7))), away = smooth((t - drop + 0.42) / 0.42); void n; return as(base, { wings: [1.45 * flap, 1.45 * flap], flap: 1.1 * flap, y: 0.13 * up, squash: 0.8 * flap * (1 - up) * (h < 0.15 || h > 0.8 ? 1 : 0), feet: H.map(([a, , b]) => [a * (1 + 0.15 * up), 0, b - 0.02 * up, 0.2 * up, 0.5 * up]), head: [0, -0.32 * flap, 0.08 * Math.sin(t * 6) * flap], yaw: mix(-0.42, -1.45, away) }); }
    const s0 = t - drop, down = smooth(s0 / 0.40), slide = clamp01((s0 - 0.14) / 0.56), u = (s0 - 0.62) / way; if (u <= 0) return glide(as(base, { x: mix(X, 1.02, slide * slide), z: mix(Z, -4.45, slide), y: -0.18 * smooth((slide - 0.75) / 0.25), yaw: -1.45 }), H, down, { push: Math.sin(t * 9) });
    if (u < 1) { const e = 0.12 * smooth(u * 5) + 0.88 * mix(u, smooth(u), 0.35), s = Math.min(DIVE.long - 0.001, e * DIVE.long), a = DIVE.at(s - 0.05), b = DIVE.at(Math.min(DIVE.long, s + 0.05)), p = DIVE.at(s), flat = Math.hypot(b[0] - a[0], b[2] - a[2]), tilt = -Math.atan2(b[1] - a[1], Math.max(0.001, flat)); return as(glide(as(base, { x: p[0], y: p[1] - 0.10, z: p[2], yaw: Math.atan2(b[0] - a[0], b[2] - a[2]) }), H, 1, { row: Math.sin(t * 8.5) }), { tilt, roll: 0.25 * Math.sin(u * 9), spot: null, under: p[1] < WATER }); }
    // Out it shoots, lands on its feet, shakes itself, looks at the child.
    const j = clamp01((t - drop - 0.62 - way) / 0.42), k = smooth(j), land = t - drop - 0.62 - way - 0.42, flap = Math.max(during(land, 0.35, 1.3, 0.2), during(t, W, W + 1.8, 0.2)), hop = during(t, W, W + 1.8, 0.2) * Math.abs(Math.sin((t - W) * 7)); return as(glide(as(base, { x: mix(1.22, 1.62, k), y: mix(0.22, 0, k * k) + 0.22 * Math.sin(Math.PI * k) * (1 - k) + 0.07 * hop, z: mix(-4.30, Z, k), yaw: mix(1.5, -0.42, smooth(j * 1.3)), squash: 0.9 * hold(land, 0.06, 0.05, 0.25) }), H, 1 - smooth(j / 0.9)), { tilt: -0.6 * (1 - k), wings: [Math.max(0.7 * (1 - k), 0.9 * flap), Math.max(0.7 * (1 - k), 0.9 * flap)], flap: 0.8 * flap, shake: 0.5 * during(land, 0.25, 1.0, 0.2), head: [0, 0, 0.12 * Math.sin(t * 1.6) * after(land, 1.3, 0.5)] });
  }

  yak(i, t, { S, H, child }) { if (i === 11) return as(S, { x: 1.24, z: -5.20, yaw: -0.46, spot: child, smile: 0.9, chew: 0.7, head: [0.35, 0.04, 0], sway: Math.sin(t * 1.6) }); if (i !== 8) return null; const [x, z] = YAK, hair = this.at(8, 'hair'), wind = during(t, hair, 1e5, 0.6), come = smooth((t + 0.6) / 1.3), p = as(S, { x: x + 0.35 * (1 - come), z, yaw: -1.02, spot: child, smile: 0.9, neck: [0.25, 0.10], head: [0.62, 0.05, 0.10 * wind * Math.sin(t * 1.7)], sway: wind * Math.sin(t * 2), wag: 1, chew: 0.7, roll: 0.02 * wind * Math.sin(t * 1.9) }); return come < 1 ? walk(p, H, 0.35 * come, { long: 1.3 }) : p; }

  leopard(i, t, { S, H, child }) {
    if (i === 11) { const x = 2.75, z = -5.50; return sit(as(S, { x, z, y: this.top(x, z) - 0.02, yaw: -0.6, spot: child, smile: 0.6, head: [0.3, 0, 0], tail: [0.5, 0.3 * Math.sin(t)], wag: 1 }), H, 1, 0.27); } if (i !== 9 && !(i === 8 && t > this.long(8) - 3.1)) return null; if (i === 8) t = -1;
    // She lies asleep, curled up, her tail round over her paws. Then two eyes open, she gets up, stretches, and sits.
    const open = smooth((t - 0.30) / 0.35), rise = smooth((t - 0.75) / 0.75), long = during(t, 1.25, 2.35, 0.4), up = smooth((t - 2.05) / 0.7), high = this.at(9, 'high'), gaze = during(t, Math.max(2.6, high - 0.1), high + 2.2, 0.5), [x, z] = [-0.74, -7.80];
    let p = as(S, { x: x + 0.14 * (1 - rise), z: z - 0.10 * (1 - rise), y: this.top(-0.74, -7.75), yaw: mix(-2.6, -0.78, smooth((t - 0.65) / 1.0)), spot: gaze > 0.5 || open < 0.3 ? null : child, smile: 0.6, stone: 0, eyes: { lid: 1 - open, happy: 0, wide: 0 }, head: [0.42 * rise - 0.9 * gaze, -0.16 * gaze, 0], neck: [0.22 * rise - 0.25 * gaze, 0], tail: [0.65 * rise + 0.5 * long, 0.35 * Math.sin(t * 1.3) * rise], coil: 0.10 * Math.sin(t * 1.2) * rise, wag: 1.2 * rise });
    if (rise < 1) p = curled(p, H, 1 - rise, { drop: 0.41 }); { const l = 1 - rise; p = as(p, { coil: mix(p.coil, -1.05, smooth(l)), tail: [p.tail[0] - 0.5 * l, p.tail[1]] }); } if (long > 0) p = as(p, { pitch: p.pitch + 0.30 * long, hip: [p.hip[0] - 0.02 * long, p.hip[1] - 0.06 * long], feet: p.feet.map(([a, b, c, f, e], n) => [a, b, c + (n < 2 ? 0.15 : 0) * long, f, e]), neck: [p.neck[0], p.neck[1] - 0.35 * long], head: [p.head[0], p.head[1] - 0.10 * long, p.head[2]] });
    return up > 0 ? sit(p, H, up, 0.27) : p;
  }

  /** Where the goat stands: the ground, three ledges; and the seconds of its jumps. */
  ledges() { return this.road ??= [[0.86, 0, -4.86], [1.95, this.top(1.95, -5.2), -5.2], [2.95, this.top(2.95, -5.55), -5.55], [4.2, this.top(4.2, -5.9), -5.9]]; }
  jumps() { const go = this.at(10, 'climb') - 0.15; return [go, go + 1.25, go + 2.6]; }
  goat(i, t, { S, H, child }) {
    if (i === 11) { const x = 3.72, z = -5.8; return as(S, { x, y: this.top(x, z), z, yaw: -0.5, spot: child, smile: 0.7, chew: 0.5, head: [0.15, 0.05, 0] }); } if (i !== 10) return null;
    const R = this.ledges(), J = this.jumps(); let p = as(S, { x: R[0][0], y: 0, z: R[0][2], yaw: 0.78, spot: child, smile: 0.7, head: [-0.45, 0, 0], neck: [-0.15, 0] });
    J.forEach((h, n) => { const k = clamp01((t - h) / 0.72), [a, b] = [R[n], R[n + 1]]; if (t < h - 0.30) return; const to = face([a[0], a[2]], [b[0], b[2]]), turn = smooth((t - h + 0.30) / 0.30), air = clamp01((k - 0.20) / 0.64), e = air, high = b[1] - a[1], rest = n === 2 ? 0.55 : 0.80, yaw0 = mix(p.yaw, to, turn), back = smooth((t - h - 0.80) / 0.45);
      p = { ...p, x: mix(a[0], b[0], e), y: a[1] + high * smooth(air / 0.85) + (0.22 + 0.12 * high) * 4 * air * (1 - air) * (1 - 0.4 * air), z: mix(a[2], b[2], e), yaw: mix(yaw0, rest, back), head: [mix(-0.10, -0.40, back), mix(-0.18 * turn, 0, back), 0] }; if (k > 0 && k < 1) p = leap({ ...p }, H, k, { high: 0.10, kick: 0.30 }); });
    const top = J[2] + 1.2; return as(p, { chew: 0.5 * after(t, top, 0.5), head: [p.head[0], p.head[1] - 0.12 * during(t, top + 0.2, top + 1.6, 0.4), p.head[2]] });
  }

  /* ------------------------------------------------------------- people -- */

  /** Girl and grandfather: where each stands in step `i` at second `t`, what they do. `cold`: in which clothes. */
  people(i, t, { child, hero }) {
    const G = { rani: { arms: [[], []], face: { smile: 0.7 }, look: hero ?? child }, dada: { arms: [[], []], face: { smile: 0.65 }, look: hero ?? child } }, { rani: girl, dada: old } = G, N = this.at(i, 'name'), L = this.long(i), W = this.won[i] ?? 1e6, put = (g, d) => { girl.at = g; old.at = d; }, both = (k, f, g = f) => { for (const n of [0, 1]) { girl.arms[n].push([k, f]); old.arms[n].push([k, g]); } }, to = (p, spot) => p.toOwn(spot), cheer = during(t, W + 0.1, W + 2.0, 0.3);
    girl.cold = old.cold = i > 4 ? 1 : 0;
    if (i === 0) {
      const meet = this.at(0, 'animals'), hi = during(t, 0.10, N - 0.05, 0.3), hot = during(t, N - 0.10, N + 2.2, 0.4), call = during(t, meet - 0.1, meet + 2.4, 0.45), go = smooth((t - 7.7) / 2.4), walks = during(t, 7.6, 10.2, 0.4);
      put([X0 + mix(0.52, 2.10, go), mix(-4.10, -5.85, go), mix(0.05, -1.15, smooth((t - 7.4) / 1.0)) + 0], [X0 + mix(1.24, 1.42, go), mix(-4.28, -5.62, go), mix(-0.12, -1.25, smooth((t - 7.4) / 1.0))]);
      girl.go = old.go = walks; girl.arms[1].push([hi, (p, n) => HAATH.wave(p, n, t)]); for (const n of [0, 1]) old.arms[n].push([hi, (p, q) => HAATH.namaste(p, q)]);
      // "Hot": she shades her eyes, he wipes his brow.
      girl.arms[0].push([hot, (p, n) => HAATH.roof(p, n)()]); old.arms[0].push([hot, (p, n) => HAATH.roof(p, n, Math.sin((t - N) * 3.6), 1)()]);
      if (hero) { girl.arms[1].push([call, (p, n) => HAATH.point(p, n, to(p, [CAMEL[0] + 1.1, 1.2, CAMEL[1]]))]); } old.arms[0].push([call, (p, n) => HAATH.come(p, n, t)]);
      const on = call > 0.4 && t < meet + 1.3; girl.look = on ? hero ?? child : t > 7.7 ? hero ?? child : child; old.look = t > 7.7 ? hero ?? child : child; girl.face = { smile: 0.7, laugh: 0.75 * hi + 0.55 * call, glad: 0.25 * hot }; old.face = { smile: 0.7, laugh: 0.35 * hi + 0.4 * call, oh: 0.25 * during(t, N, N + 1.4, 0.3) };
    }
    if (i === 1) {
      const g = Math.max(1.72, this.at(1, 'walk')), sip = during(t, 0.5, g + 0.95, 0.4), give = during(t, g + 0.95, g + 3.0, 0.4), back = smooth((t - g - 2.9) / 3.0), bye = during(t, g + 5.6, g + 8.2, 0.4);
      { const turn = smooth((t - g - 2.8) / 0.5) * (1 - smooth((t - g - 5.5) / 0.6)); /* they go on ahead of it, on the far side, and turn to it */ put([X0 + mix(2.10, 4.60, back), mix(-5.85, -6.35, smooth(back * 2)), mix(-0.62, -0.42, back) + 2.0 * turn], [X0 + mix(1.42, 3.94, back), mix(-5.62, -6.55, smooth(back * 2)), mix(-1.15, -0.36, back) + 2.4 * turn]); } girl.go = old.go = during(t, g + 3.0, g + 5.8, 0.3);
      old.pot = { hand: 1, tip: -0.9 * during(t, 0.9, g + 0.7, 0.3) }; old.arms[1].push([1, (p, n) => HAATH.drink(p, n, sip)()]); old.arms[1].push([give, (p, n) => ({ ...HAATH.show(p, n, to(p, [X0 + 0.72, 1.36, -5.42]), 0.86), hand: HAATH.drink(p, n, 0)().hand })]); old.look = sip > 0.4 ? child : hero ?? child; old.face = { smile: 0.7, laugh: 0.5 * during(t, g + 2.2, g + 4.6), shut: 0.0 };
      girl.arms[0].push([during(t, N - 0.1, N + 1.3, 0.35), (p, n) => HAATH.point(p, n, to(p, [CAMEL[0] + 1.2, 1.7, CAMEL[1]]))]); girl.arms[0].push([bye, (p, n) => HAATH.wave(p, n, t)]); old.arms[0].push([bye, (p, n) => HAATH.wave(p, n, t + 0.3, { fast: 1.2 })]); girl.look = during(t, g + 1.6, g + 3.4) > 0.5 ? child : hero ?? child; girl.face = { smile: 0.7, laugh: 0.7 * during(t, g + 1.9, g + 4.6) + 0.5 * cheer, wide: 0.2 };
    }
    if (i === 2 || i === 3 || (i === 4 && t < this.cuts(4)[0] - 0.2)) return {};
    if (i === 4 || i === 5) {
      // They come over the sand with the wind, hold their hats, and when the snow has come they stand in coats and caps.
      const e = i === 4 ? t - this.long(4) : t, go = smooth((e + 5.4) / 4.4), k = this.change(4, i === 4 ? t : this.long(4)), brr = i === 5 ? this.at(5, 'brr') : 1e6, meet = i === 5 ? this.at(5, 'animals') : 1e6; put([3.42 + mix(-1.9, -0.52, go), -4.12, mix(1.1, 0.12, smooth((e + 1.8) / 0.9))], [3.42 + mix(-1.1, 0.24, go), -4.32, mix(1.1, -0.02, smooth((e + 1.8) / 0.9))]); girl.go = old.go = during(e, -5.5, -1.2, 0.5); girl.cold = old.cold = i === 5 || k > 0.52 ? 1 : 0; girl.look = old.look = child; const gust = during(e, -5.2, -1.6, 0.5);
      girl.lean = old.lean = 0.10 * gust; girl.arms[0].push([gust, (p, n) => HAATH.roof(p, n)()]); girl.face = { smile: 0.5, laugh: 0, wide: 0.3 * during(e, -2.2, 1.0) }; old.face = { smile: 0.6 };
      if (i === 5) { const ah = during(t, 0.10, brr - 0.15, 0.3), hug = during(t, brr - 0.15, brr + 1.25, 0.25), rub = during(t, brr + 1.05, meet + 0.1, 0.3), call = during(t, meet, meet + 2.6, 0.4), end = after(t, meet + 2.6, 0.5); girl.arms[1].push([ah, (p, n) => HAATH.wide(p, n)]); girl.arms[0].push([ah, (p, n) => HAATH.wide(p, n)]); old.arms[0].push([ah, (p, n) => HAATH.wide(p, n)]); both(hug, (p, n) => HAATH.hug(p, n, t)); both(rub, (p, n) => HAATH.rub(p, n, t)); girl.arms[1].push([call, (p, n) => HAATH.come(p, n, t)]); old.arms[0].push([call, (p, n) => HAATH.point(p, n, [1.2, 1.35, 1.0])]); girl.arms[0].push([end, (p, n) => HAATH.wave(p, n, t)]); { const off = smooth((t - L + 1.7) / 1.55), turn = smooth((t - L + 1.8) / 0.4) * (1 - smooth((t - L + 0.35) / 0.35)); if (off > 0) { girl.at = [mix(girl.at[0], 4.10, off), mix(girl.at[1], -5.15, off), mix(0.12, -0.42, smooth(off)) + 1.9 * turn]; old.at = [mix(old.at[0], 4.72, off), mix(old.at[1], -5.55, off), mix(-0.02, -0.48, smooth(off)) + 1.9 * turn]; girl.go = old.go = during(t, L - 1.75, L - 0.05, 0.25); } } /* they make room for the bear */ girl.roll = 0.022 * hug * Math.sin(t * 44); old.roll = 0.014 * hug * Math.sin(t * 39); girl.face = { smile: 0.7, laugh: 0.7 * ah * after(t, 0.4) + 0.75 * rub + 0.5 * call + 0.5 * end, oh: 0.45 * hug, wide: 0.3 * ah, puff: 0.3 * hug }; old.face = { smile: 0.7, laugh: 0.45 * rub + 0.3 * call, oh: 0.3 * hug }; }
    }
    if (i === 6) { const fur = this.at(6, 'fur'), duck = during(t, fur, fur + 1.6, 0.25), clap = Math.max(during(t, fur + 3.0, fur + 4.8, 0.4), cheer); put([4.10, -5.15, -0.42], [4.72, -5.55, -0.48]); girl.arms[0].push([during(t, N - 0.1, N + 1.2, 0.35), (p, n) => HAATH.point(p, n, to(p, [BEAR[0], 1.1, BEAR[1]]))]); girl.arms[1].push([duck, (p, n) => HAATH.roof(p, n)()]); for (const n of [0, 1]) girl.arms[n].push([clap, (p, q) => HAATH.clap(p, q, t)]); girl.face = { smile: 0.7, laugh: 0.8 * Math.max(duck, clap), glad: 0.3 * clap }; old.face = { smile: 0.7, laugh: 0.4 * clap }; if (t > fur + 4.6 && Math.sin(t * 0.8) > 0) girl.look = old.look = child; }
    if (i === 7) { const back = t > L - 4.6, e = t - L; if (!back) { put([3.30, -5.75, -0.55], [3.98, -6.05, -0.5]); const f = this.at(7, 'fly'); if (t > this.at(7, 'swim') + 1.2) return {}; girl.arms[0].push([during(t, f, f + 1.3, 0.3), (p, n) => HAATH.wings(p, n, t)]); girl.arms[1].push([during(t, f, f + 1.3, 0.3), (p, n) => HAATH.wings(p, n, t)]); girl.face = { smile: 0.7, laugh: 0.7 * during(t, f, f + 2) }; } else if (this.change(7, t) < 0.44) return {}; else { const go = smooth((e + 4.6) / 3.6); put([-1.12 - 1.3 * (1 - go), -4.55, 0.55], [-1.78 - 1.3 * (1 - go), -4.80, 0.5]); girl.go = old.go = during(e, -4.6, -0.8, 0.5); girl.look = old.look = child; girl.arms[0].push([during(e, -3.4, -0.6, 0.5), (p, n) => HAATH.roof(p, n)()]); } }
    if (i === 8) { const off = smooth((t - this.cuts(8)[0] + 1.6) / 2.8), wide = smooth((t - this.cuts(8)[0] + 1.6) / 0.7); put([-1.12 - 2.9 * off, -4.55 - 0.9 * smooth(off * 2), mix(0.55, -1.5, wide)], [-1.78 - 2.9 * off, -4.80 - 0.9 * smooth(off * 2), mix(0.5, -1.5, wide)]); girl.go = old.go = during(t, this.cuts(8)[0] - 1.5, this.cuts(8)[0] + 1.3, 0.3); const h = this.at(8, 'hair'), hug = during(t, h - 0.1, h + 2.6, 0.4), end = during(t, h + 3.0, h + 5.8, 0.5); girl.arms[1].push([during(t, N - 0.1, N + 0.9, 0.3), (p, n) => HAATH.point(p, n, to(p, [YAK[0], 1.0, YAK[1]]))]); both(hug, (p, n) => HAATH.rub(p, n, t)); girl.arms[0].push([end, (p, n) => HAATH.wave(p, n, t)]); girl.face = { smile: 0.7, laugh: 0.6 * hug + 0.6 * end }; old.face = { smile: 0.7, laugh: 0.4 * hug }; if (end > 0.4) girl.look = old.look = child; if (t > this.cuts(8)[0] + 1.3) return {}; }
    if (i === 9) return {};
    if (i === 10) { const J = this.jumps(), wow = during(t, J[0], J[2] + 1.4, 0.4), back = this.change(10, t); if (t > this.cuts(10)[0] - 0.1) { const e = t - L, go = smooth((e + 3.4) / 2.8); put([mix(0.75, 0.27, go), mix(-4.7, -3.98, go), -0.10], [mix(-0.85, -0.27, go), mix(-4.8, -4.10, go), 0.10]); girl.go = old.go = during(e, -3.4, -0.5, 0.4); old.cold = back > 0.72 ? 0 : 1; girl.look = old.look = child; } else { put([-0.42, -5.15, 0.55], [-1.10, -5.35, 0.5]); girl.arms[0].push([during(t, N - 0.1, N + 1.3, 0.3), (p, n) => HAATH.point(p, n, to(p, [1.0, 1.0, -4.6]))]); for (const n of [0, 1]) girl.arms[n].push([during(t, J[2] + 0.7, J[2] + 2.6, 0.3), (p, q) => HAATH.clap(p, q, t)]); old.arms[0].push([wow, (p, n) => HAATH.point(p, n, to(p, hero ?? [2, 2, -5]))]); girl.face = { smile: 0.7, wide: 0.4 * wow, laugh: 0.7 * after(t, J[2] + 0.6, 0.4) }; } }
    if (i === 11) { const c = this.at(11, 'cold'), hot = during(t, N - 0.3, N + 1.7, 0.4), brr = during(t, c - 0.2, c + 1.7, 0.35), end = Math.max(during(t, 7.0, 1e5, 0.5) * 0, cheer); put([0.30, -3.98, -0.10], [-0.21, -4.10, 0.10]); old.cold = 0; girl.look = old.look = child; old.arms[1].push([hot, (p, n) => HAATH.show(p, n, [-1.3, 0.9, 0.9])]); old.arms[0].push([hot, (p, n) => HAATH.roof(p, n, Math.sin((t - N) * 3.6), 1)()]); for (const n of [0, 1]) girl.arms[n].push([brr, (p, q) => HAATH.hug(p, q, t)]); girl.roll = 0.02 * brr * Math.sin(t * 44); girl.face = { smile: 0.7, laugh: 0.6 * hot + 0.6 * after(t, c + 1.7, 0.4), oh: 0.35 * brr }; old.face = { smile: 0.7, laugh: 0.5 * brr }; for (const n of [0, 1]) girl.arms[n].push([end, (p, q) => HAATH.clap(p, q, t)]); }
    // Their feet stand on the ground, whatever land it is.
    const land = i < 4 ? 'desert' : i > 7 ? 'high' : null; for (const s of [girl, old]) { if (land) s.y = HEIGHT[land](s.at[0], s.at[1]); s.way = Math.hypot(s.at[0], s.at[1] * 1.0) + s.at[0] * 0.5; } return G;
  }
}
/** It stands on hot sand: two feet across are lifted, then the two others. */
const lifts = (p, k, t) => (k <= 0.01 ? p : as(p, { feet: p.feet.map((f, n) => { const a = Math.max(0, Math.sin(t * 6.4 + (n === 0 || n === 3 ? 0 : Math.PI))) ** 0.7 * k; return [f[0] * (1 + 0.12 * a), f[1] + 0.024 * a, f[2] + 0.005 * a, 0, 0]; }), tail: [0.22 * k, 0.25 * Math.sin(t * 3)], hip: [0.004 * k, 0], roll: 0.06 * k * Math.sin(t * 6.4) }));
export { HAATH, POOL, TAU };
