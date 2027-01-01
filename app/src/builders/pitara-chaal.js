/**
 * How the toys of "My toys" move (pitara.js): worked out like the real thing, but so that what counts falls on the very word, however long a voice takes.
 * Each `make…` gets the seconds of its words and gives a function: the second of the step in, the whole state of the toy out. So a step can be seen from
 * any second, forwards and backwards, and a touch can start the same play anew.
 *
 * BALL   it falls, is pressed flat where it meets the floor (rubber: 0.09 s), and comes back with three quarters of its height; between two words it flies the
 *        arc that takes exactly that long. After the last word its own series goes on until it only rolls, and the floor slows it.
 * TOP    stepped 240 times a second when it is made: its spin falls by the rub of the nail; upright and still while it is fast, it leans the more the slower
 *        it gets, and goes round its lean the faster (precession: one over spin); when its belly meets the floor it rolls round its nail in a ring and rests.
 * TRAIN  the way along the rails: it draws at each "choo", then runs evenly; car by car it leans in the bends.
 * CAR    let go it is at full speed in a third of a second, breaks away at the turn with its wheels across, and stands after a skid.
 * BLOCKS a falling tower as tools/build/pitara-girna.js worked it out: boxes with weight, edges and friction.
 *
 * True metres, seconds. Registers nothing.
 */
import { BALL } from './pitara-hawa.js';
import { RAILS, TOP, line } from './pitara-lakdi.js';
import { TAU, V, clamp, clamp01, mix, ramp, smooth, way } from './pitara-stuff.js';

const G = 9.81;

/* ----------------------------------------------------------------- ball -- */

/** A way over the floor through places [x, z]: `at(s)` after s metres, `turn(s)` the ball's turning when it rolls there without slipping. */
export function trail(places, r) {
  const c = new THREE.CatmullRomCurve3(places.map(([x, z]) => V(x, 0, z)), false, 'centripetal'), N = 200, P = c.getSpacedPoints(N), long = c.getLength(), Q = [new THREE.Quaternion()], ax = V(), q = new THREE.Quaternion();
  for (let i = 1; i <= N; i += 1) { ax.set(P[i].z - P[i - 1].z, 0, -(P[i].x - P[i - 1].x)); const d = ax.length(); q.setFromAxisAngle(ax.normalize(), d / r); Q.push(q.clone().multiply(Q[i - 1])); }
  const find = (s) => { const x = clamp01(s / long) * N, i = Math.min(N - 1, Math.floor(x)); return [i, x - i]; };
  return { long, at: (s) => { const [i, k] = find(s); return [mix(P[i].x, P[i + 1].x, k), mix(P[i].z, P[i + 1].z, k)]; }, turn: (s, out = new THREE.Quaternion()) => { const [i, k] = find(s); return out.slerpQuaternions(Q[i], Q[i + 1], k); }, head: (s) => { const [i] = find(s); return Math.atan2(P[i + 1].x - P[i].x, P[i + 1].z - P[i].z); } };
}

/** `hits`: when it meets the floor (the words). `high`: how high its middle is when it is let go. `road`: places on the floor from under the hand to where it rests. */
export function makeBounce({ hits, high, road, keep = 0.74, falls = high - BALL /* he may push it down: then it springs as if it had fallen from so high */ }) {
  const PRESS = 0.085, r = BALL, way2 = trail(road, r), drop = high - r, fall = Math.min(0.42, Math.sqrt((2 * drop) / G) * 1.18), push = 1 - drop / Math.max(drop, falls), start = hits[0] - fall, B = []; let h = Math.max(drop, falls);
  // Between two words: the height that belongs to that time in the air, held within what rubber can do.
  hits.forEach((t, i) => { h *= keep; const next = hits[i + 1]; if (next) { const air = next - t - PRESS, own = (G * air * air) / 8; h = clamp(own, h * 0.62, h * 1.25); B.push({ t, air, h }); } else B.push({ t, air: 2 * Math.sqrt((2 * h) / G) * 1.04, h }); });
  while (B.at(-1).h > 0.012) { const p = B.at(-1), q = p.h * keep * 0.86; B.push({ t: p.t + PRESS + p.air, h: q, air: 2 * Math.sqrt((2 * q) / G) * 1.04 }); } const last = B.at(-1), rolls = last.t + PRESS + last.air;
  // Along the floor: even while it bounces (each touch takes a little), then the floor slows it to rest at the end of its road.
  const run = way2.long * 0.66, speed = run / (rolls - start), rest = way2.long - run, slow = (2 * rest) / speed, stop = rolls + slow, along = (t) => (t <= start ? 0 : t < rolls ? (t - start) * speed : run + rest * (1 - (1 - clamp01((t - rolls) / slow)) ** 2));
  const at = (t) => {
    let y = high, press = 0, v = 0; if (t > start && t < hits[0]) { const k = (t - start) / fall; y = r + drop * (1 - mix(k * k, k, push)); v = (drop * mix(2 * k, 1, push)) / fall; press = -0.045 * k; }
    else if (t >= hits[0]) { let i = B.length - 1; while (i > 0 && t < B[i].t) i -= 1; const b = B[i], q = t - b.t, hard = 0.18 * Math.sqrt(b.h / keep / Math.max(drop, falls)); if (q < PRESS) { press = hard * Math.sin((Math.PI * q) / PRESS) ** 0.8; y = r; } else if (q < PRESS + b.air) { const k = (q - PRESS) / b.air; y = r + 4 * b.h * k * (1 - k); v = Math.abs((4 * b.h * (1 - 2 * k)) / b.air); press = -0.045 * Math.min(1, v / 2.4) + 0.035 * Math.exp(-k * b.air * 16) * Math.sin(k * b.air * 90); } else y = r; }
    const s = along(t), [x, z] = way2.at(s); return { at: [x, y, z], press, turn: way2.turn(s), speed: v, held: t <= start, s };
  };
  return Object.assign(at, { start, fall, hits: B.map((b) => ({ t: b.t, h: b.h })), rolls, stop, road: way2 });
}

/* ------------------------------------------------------------------ top -- */

/** Where the belly meets the floor when it leans. */
export const LAID = Math.atan2(0.147, 0.094);
/** `land`: when its nail meets the floor; `long`: how many seconds until it has fallen; `at`: where; `from`: where it leaves the hand, [x, y, z]; `cord`: how long the throw takes. */
export function makeSpin({ land, long, at, from, cord = 0.34 }) {
  const F = 240, dt = 1 / F, S = []; let turn = 0, ring = 0.6, lean = 0.20, fell = null, x = 0, z = 0; const W0 = TAU * 7.5, fallAt = long;
  for (let i = 0; i <= (long + 3.4) * F; i += 1) {
    const t = i * dt; if (fell === null) {
      // Spin: the nail's rub takes the same each second, the air a little of what is there.
      const k = clamp01(t / fallAt), spin = W0 * (1 - 0.80 * k ** 1.25), go = clamp(26 / spin, 0.55, 9) * (1 + 2.0 * smooth((k - 0.80) / 0.2)); turn += spin * dt; ring += go * TAU * 0.40 * dt;
      // It stands up within a second; near the end each round is wider than the last.
      const stand = 0.20 * Math.exp(-t * 2.6) * (1 + 0.35 * Math.sin(t * 21)), nod = 0.020 * Math.sin(t * 13.7) * k, wide = 0.022 + 0.05 * k + 0.30 * smooth((k - 0.52) / 0.48) ** 1.7 + 0.72 * smooth((k - 0.88) / 0.12) ** 2; lean = Math.min(LAID, stand + wide + nod * k); x += Math.sin(ring) * lean * 0.05 * dt; z += Math.cos(ring) * lean * 0.05 * dt; if (k >= 1 || lean >= LAID - 1e-3) { fell = { t, spin, go: Math.min(9, go * TAU * 0.40), ring }; lean = LAID; } S.push([turn, ring, lean, x, z, spin]);
    } else { // (its rings are counted so that it always falls away from the child) It lies on nail and belly and rolls round the nail; the floor takes its swing; at the end it rocks once back.
      const q = t - fell.t, slow = Math.exp(-q * 1.55), go = 3.6 * slow * (q < 2.6 ? 1 : 1) - 0.55 * Math.exp(-((q - 2.15) ** 2) / 0.10), hop = q < 0.30 ? 0.085 * Math.sin((Math.PI * q) / 0.15) ** 2 * (q < 0.15 ? 1 : 0.35) : 0; ring += go * dt; /* rolling: the belly's own round is that much shorter than the ring it runs */ turn -= go * dt * (Math.hypot(0.147, 0.094) / 0.094); S.push([turn, ring, LAID - hop, x, z, Math.abs(go) * 1.8]);
    }
  }
  const back = fell ? 1.75 - (fell.ring % TAU) : 0; for (const s of S) s[1] += back; const ring0 = 0.6 + back;
  const state = (t) => {
    const q = t - land; if (q < 0) { // Thrown: the cord unwinds, it comes down turning and a little aslant.
      const k = clamp01((q + cord) / cord), held = q < -cord; return { at: [mix(from[0], at[0], k), mix(from[1], 0, held ? 0 : k * k), mix(from[2], at[1], k)], ring: ring0, lean: held ? 0 : 0.20 * k, turn: held ? 0 : -W0 * cord * (0.5 - 0.5 * k * k) * 1, blur: ramp(0.3, 1, k) * 0.82, wound: 1 - k, spin: k * W0, held, hum: 0 };
    }
    const f = Math.min(S.length - 1.001, q * F), i = Math.floor(f), k = f - i, a = S[i], b = S[i + 1], w = a.map((v, n) => mix(v, b[n], k)), rate = w[5] / W0; return { at: [at[0] + w[3], 0, at[1] + w[4]], ring: w[1], lean: w[2], turn: w[0], blur: 0.86 * smooth((rate - 0.22) / 0.5), wound: 0, spin: w[5], held: false, lies: q > fell.t, hum: clamp01(rate) * (q < fell.t ? 1 : 0) };
  };
  return Object.assign(state, { land, falls: land + (fell?.t ?? long), rests: land + (fell?.t ?? long) + 2.7, S });
}
const AXIS = V(), UP = V(0, 1, 0), QA = new THREE.Quaternion(), QB = new THREE.Quaternion();
/** Put the top where a state says: it leans to the side `ring` tells and turns about its own axis. */
export function setTop(top, s) { AXIS.set(Math.cos(s.ring), 0, -Math.sin(s.ring)); QA.setFromAxisAngle(AXIS, s.lean); QB.setFromAxisAngle(UP, s.turn % TAU); top.group.position.set(...s.at); top.group.quaternion.copy(QA).multiply(QB); top.show({ blur: s.blur, wound: s.wound }); }
/** How far the top's knob goes from its nail. */
export const KNOB = TOP.tall;

/* ---------------------------------------------------------------- train -- */

/** `from`: where on the rails its engine stands; `pulls`: when it puffs (the words); `goes`: when it runs evenly; `speed` metres a second. */
export function makeTrain({ from, pulls, goes, speed = 0.62, quick = speed /* where it is hidden behind the boy and the chest it is quicker, so that it is soon in front again */ }) {
  const own = (s) => { const q = (((s + line.long / 2) % line.long) + line.long) % line.long - line.long / 2; return mix(speed, quick, smooth((q - 0.40) / 0.45) + smooth((-0.72 - q) / 0.45)); }, F = 120, S = [from], v = [0]; for (let i = 1; i <= 40 * F; i += 1) { const t = i / F; let a = t >= goes - 0.5 ? (own(S[i - 1]) - v[i - 1]) * (v[i - 1] > speed + 0.05 ? 6 : 3.4) : t > pulls[0] ? -v[i - 1] * 1.9 : 0; for (const p of pulls) if (t >= p && t < p + 0.16) a += 1.15; v.push(Math.max(0, v[i - 1] + a / F)); S.push(S[i - 1] + v[i] / F); }
  const read = (l, t) => { const x = clamp(t * F, 0, l.length - 1.001), i = Math.floor(x); return mix(l[i], l[i + 1], x - i); };
  // Smoke: at each pull, and then at every quarter turn of its great wheels… slower, so that each puff is seen.
  const puffs = [...pulls.map((t) => ({ t: t + 0.02, big: 1 }))]; for (let t = goes; t < 40; t += 0.46) puffs.push({ t, big: 0.62 });
  return Object.assign((t) => ({ s: read(S, t), fast: read(v, t), shake: clamp01(read(v, t) / speed) }), { puffs, long: line.long, high: RAILS.high });
}

/* ------------------------------------------------------------------ car -- */

/** `goes`: when it is let go (at "fast"). It starts at `from` [x, z], runs to `far`, breaks away, comes back and stands at `end`, its side to the child. */
export function makeRace({ goes, from, far, end }) {
  const [x0, z0] = from, [x1, z1] = far, [x2, z2] = end, a = -Math.PI / 2, T = { off: 0.20, there: 0.60, round: 1.12, back: 1.70, still: 2.25 };
  const keys = [[0, x0, z0], [T.off, mix(x0, x1, 0.14), z0], [T.there, mix(x0, x1, 0.90), z1], [(T.there + T.round) / 2, x1, mix(z1, z2, 0.42)], [T.round, mix(x1, x2, 0.12), mix(z1, z2, 0.86)], [T.back, mix(x1, x2, 0.72), z2], [T.still, x2, z2]];
  const place = (q) => (q <= 0 ? [x0, z0] : q < T.off ? (() => { const k = q / T.off; return [mix(x0, keys[1][1], k * k * (2 - k)), z0]; })() : way(q, keys)), R = [0]; for (let i = 1; i <= 360; i += 1) { const p = place((i - 1) / 120), n = place(i / 120); R.push(R[i - 1] + Math.hypot(n[0] - p[0], n[1] - p[1])); }
  const heading = (q) => (q < T.there - 0.14 ? a : mix(a, a + Math.PI * 1.0, smooth((q - (T.there - 0.14)) / (T.round - T.there + 0.10))) - (q > T.back - 0.1 ? 0.20 * Math.sin(Math.PI * 0.5 * smooth((q - T.back + 0.1) / 0.55)) : 0));
  return Object.assign((t) => {
    const q = t - goes, p = place(q), p2 = place(q + 0.02), p1 = place(q - 0.02), fast = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 0.04, f0 = Math.hypot(...place(q - 0.03).map((v, i) => p1[i] - v)) / 0.01, i = clamp(q, 0, 2.99) * 120, run = R[Math.floor(i)], push = clamp((fast - Math.abs(f0)) * 0.0, -1, 1); void push;
    const go = smooth(q / 0.10) * (1 - smooth((q - 0.30) / 0.2)), brake = smooth((q - T.back + 0.02) / 0.18) * (1 - smooth((q - T.still) / 0.22)), swing = smooth((q - T.there + 0.1) / 0.15) * (1 - smooth((q - T.round) / 0.2)), sway = q > T.still ? 0.03 * Math.exp(-(q - T.still) * 6) * Math.sin((q - T.still) * 26) : 0;
    return { at: [p[0], 0, p[1]], way: heading(q), roll: run, fast, lean: [-0.055 * go + 0.075 * brake + sway, 0.10 * swing - 0.05 * brake], steer: 0.42 * swing - 0.25 * brake, slip: Math.max(swing, brake), dust: q > 0 && q < 0.35 ? 0.7 * go : Math.max(swing, brake), done: q > T.still + 0.3 };
  }, { T, goes, stops: goes + T.still });
}
