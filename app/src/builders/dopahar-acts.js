/**
 * What the crow and the squirrel do at every second of "The Thirsty Crow".
 *
 * Nothing here remembers anything: a step and its second give the pose, so Back, Next and Pause
 * always find them where they belong. Every act begins at a word (`at`, from the plan, by the
 * language that is heard); no second of a word stands in this file.
 *
 * HOW HE STANDS. Three quarters from the side, his breast to the right; to speak to the child he
 * turns his head and not himself. So one wing is always the near one (`sides`): it stays low and
 * back when he flies, and the far one goes high, so that his face is free.
 *
 * HOW A BIRD MOVES. The head does not glide, it darts and holds (`dart`). Before he flies he
 * crouches and lifts his wings; the first stroke goes down as he leaves; in the air the body lies
 * flat and the feet are tucked; before he lands he stands up in the air, fans the tail, beats
 * short and strong, puts the feet forward, and sinks into his knees (`fly`).
 *
 * Registers nothing.
 */
import { SEAT, TAU, after, blend, clamp, clamp01, during, mix, smooth, some, wave } from './dopahar-stuff.js';
import { REST, SIZE, stand } from './dopahar-crow.js';
import { along } from './dopahar-plume.js';
import { sit } from './dopahar-gilahri.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Numbers that go from one to the next: [[second, value], …]. `how` long before each second the change begins. */
export function keys(t, list) { if (t <= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i += 1) if (t < list[i][0]) return blend(list[i - 1][1], list[i][1], smooth((t - list[i - 1][0]) / (list[i][0] - list[i - 1][0]))); return list[list.length - 1][1]; }
/** A small number that jumps to a new value every `each` seconds and holds it, as a bird's head does. */
const dart = (c, each, seed) => { const k = Math.floor(c / each), f = c - k * each; return mix(some(k, seed) - 0.5, some(k + 1, seed) - 0.5, smooth((f - each + 0.14) / 0.14)); };
/** A blink: a tenth of a second down and up again. */
const blinks = (c, seed) => { const each = 3.1, k = Math.floor(c / each), at = 0.6 + 1.9 * some(k, seed), f = c - k * each - at; return f > 0 && f < 0.15 ? Math.sin((Math.PI * f) / 0.15) : 0; };
/** The head towards a place. `off`: how far the beak points past it (his face from three quarters), the eyes still on it. */
export function aim(p, [x, y, z], off = 0, high = 0.86 * SIZE, fore = 0.27 * SIZE) { const c = Math.sin(p.yaw), s = Math.cos(p.yaw), dx = x - p.x - c * fore, dy = y - p.y - high - p.up * SIZE, dz = z - p.z - s * fore; return { turn: clamp(wrap(Math.atan2(dx, dz) - p.yaw) + off, -2.1, 2.1), nod: -Math.atan2(dy, Math.hypot(dx, dz)) * 0.7, eyeX: -off * 0.75 }; }
const add = (p, more, k = 1) => { for (const [n, v] of Object.entries(more)) { if (typeof v === 'object' && !Array.isArray(v)) { p[n] = { ...p[n] }; for (const [m, w] of Object.entries(v)) p[n][m] += w * k; } else if (Array.isArray(v)) p[n] = p[n].map((q, i) => q + v[i] * k); else p[n] += v * k; } return p; };
const put = (p, more, k = 1) => { for (const [n, v] of Object.entries(more)) p[n] = blend(p[n], v, k); return p; };

/** `ASIDE`: so far his beak points past the child when he looks at it (some thirty-five degrees), for from the front a beak has no shape. On the old wall beside the pot: his place, and how his beak comes to the heap, over the mouth of the pot, and to the full water (found by trying, so that the tip of his beak really is there). */
const ASIDE = 0.62, HEAP_X = 2.95, LAY = { pitch: 0.62, nod: 1.3, turn: 0.42 }, HERE = { yaw: -1.15 }, PICK = { pitch: 0.5, nod: 1.45, neck: -0.1, long: 0, fore: -0.158, up: -0.085, turn: -0.05, chest: -0.082, tilt: 0, eyeX: 0 }, DROP = { pitch: 0.122, nod: 0.604, neck: -0.22, long: 0.038, fore: 0.105, up: 0.005, turn: -0.075, chest: -0.082, tilt: 0, eyeX: 0 }, SIP = { pitch: 0.539, nod: 1.027, neck: -0.066, long: 0.035, fore: 0.072, up: 0.024, turn: -0.058, chest: -0.046, tilt: 0, eyeX: 0 };

/** Both wings: first what the near one does, then the far one. He looks to the right when `yaw` is more than nothing. */
const sides = (p, near, far = near) => { if (p.yaw < -0.5) return { L: near, R: far }; if (p.yaw > 0.5) return { R: near, L: far }; const k = smooth(p.yaw + 0.5); return { L: blend(near, far, k), R: blend(far, near, k) }; };
/** Minus one to one: to which side he is turned. */
const side = (yaw) => mix(-1, 1, smooth(yaw + 0.5));
const wing = (open, flap, sweep = 0, twist = 0, bend = 0, spread = 1) => ({ open, flap, sweep, twist, bend, spread });
/** Beating on the spot: `b` goes from -1 to 1. The near wing beats lower and further back. */
const beating = (p, b, k = 1) => sides(p, wing(0.72 * k, 0.12 + 0.34 * b, 0.32, 0.1, 0.2 * b), wing(0.76 * k, 0.72 + 0.36 * b, 0, 0.3, 0.2 * b));

/** First the one, then the other, softly from `at` on. Both are asked for the same moment. */
const over = (t, at, long, a, b) => { if (t < at) return a(); const q = b(); q.calm ??= 1; if (t >= at + long) return q; const p = a(); p.calm ??= 1; return blend(p, q, smooth((t - at) / long)); };
/**
 * From one seat to another. Outside its time it gives nothing. Seats: { x, y, z, yaw }. He flies a
 * little towards the child, however the way goes, and leans over, his back to it: so one looks on
 * him from the front and a little from above, the far wing stands high and the near one hangs low.
 */
function fly(t, from, to, A, B, { high = 0.35, rate = 3.3, wide = 1, first = 0.62, low = 0.15, slim = 1 } = {}) {
  const long = to - from, k = (t - from) / long; if (t < from - 0.42 || t > to + 0.75) return null; const dir = Math.atan2(B.x - A.x, B.z - A.z), o = B.x < A.x - 0.1 ? -1 : 1, way = o * clamp(Math.abs(dir), 0.8, 1.3), p = stand({ x: A.x, y: A.y, z: A.z, yaw: A.yaw });
  const pre = smooth((t - from + 0.42) / 0.36), air = clamp01(k), gone = smooth((t - to) / 0.5), turned = wrap(way - A.yaw), back = wrap(B.yaw - way);
  p.yaw = A.yaw + turned * smooth((t - from + 0.3) / 0.5) + back * smooth((k - 0.55) / 0.45); const s = 0.45 * air + 0.55 * smooth(air); p.x = mix(A.x, B.x, s); p.z = mix(A.z, B.z, s); p.y = mix(A.y, B.y, smooth(air * 1.05)) + high * 4 * air * (1 - air) * (1 + 0.25 * (1 - air));
  const beat = (t - from) * rate * TAU, brake = smooth((k - 0.66) / 0.22) * (1 - gone), climb = smooth(k / 0.1 + 0.4), glide = long > 1.3 ? during(t, from + long * 0.3, to - long * 0.27, 0.14) : 0, big = mix(1, 0.07, glide) * mix(1, 0.62, brake) * mix(first, 1, smooth(k / 0.45)), down = Math.sin(beat), up = Math.cos(beat), lead = smooth((t - from) / 0.15), flying = lead * (1 - gone), fold = 1 - 0.24 * Math.max(0, -down) * big, room = mix(1, wide, Math.max(brake, 1 - smooth(k / 0.4)));
  const open = (most) => mix(0.5 * pre, fold * room * most, lead) * (1 - gone), bend = (0.42 * down * big + 0.1 * glide) * flying, twist = 0.6 * brake + 0.1 * climb * flying;
  const near = wing(open(0.96 * mix(slim, 1, smooth(k / 0.7))), mix(0.5 * first * pre, -low + (0.42 - 0.27 * low) * up * big + 0.12 * glide + 0.16 * brake, lead) * (1 - gone), (0.26 + 0.24 * Math.max(0, -down) * big + 0.12 * brake) * Math.max(flying, 0.7 * pre * (1 - gone)), twist * 0.5, bend * 0.7), far = wing(open(1), mix(0.95 * first * pre, 0.24 + 0.74 * up * big + 0.12 * glide + 0.3 * brake, lead) * (1 - gone), (0.06 + 0.3 * Math.max(0, -down) * big) * flying - 0.16 * brake, twist, bend); Object.assign(p, sides({ yaw: o }, near, far));
  p.y += -0.035 * Math.cos(beat - 0.6) * big * flying * smooth(k * 5); p.pitch = 0.2 * pre * (1 - climb * flying) + 0.42 * smooth(k / 0.2) * (1 - smooth((k - 0.6) / 0.2)) - 0.36 * brake; p.roll = o * 0.32 * smooth(k / 0.18) * (1 - smooth((k - 0.62) / 0.26)); const d = t - to; p.up += -0.075 * pre * (1 - smooth((k + 0.02) / 0.08)) + (d > 0 ? -0.14 * Math.exp(-d * 5.5) * Math.sin(d * 9) : 0) - 0.03 * brake * smooth((k - 0.9) / 0.1);
  p.tuck = smooth((k - 0.03) / 0.16) * (1 - smooth((k - 0.62) / 0.26)); const reach = 0.1 * brake * (1 - smooth((k - 0.86) / 0.14)); p.footL = [REST.footL[0], 0, REST.footL[2] + reach]; p.footR = [REST.footR[0], 0, REST.footR[2] + reach]; p.tail = { up: -0.3 * brake + 0.24 * flying * (1 - brake) + 0.5 * pre * (1 - lead), fan: 0.12 + 0.25 * flying + 0.85 * brake, side: 0.12 * Math.sin(beat * 0.5) * flying * (1 - brake) }; p.grip = 0.4 * smooth(d / 0.2);
  // His face stays to be seen: in three quarters, however he flies.
  put(p, { turn: clamp(wrap(o * 0.78 - p.yaw), -1.2, 1.2), nod: 0.06, neck: -0.12, long: 0.012 }, flying * (1 - brake * 0.8)); p.calm = 1 - Math.max(pre, lead) * (1 - gone); return p;
}

export class Acts {
  constructor(plan) { this.lines = new Map();
    this.plan = plan; this.lang = 'en'; this.bar = 0.566; const on = (name, yaw, dx = 0, dy = 0, dz = 0) => { const [x, y, z] = SEAT[name]; return { x: x + dx, y: y + dy, z: z + dz, yaw }; };
    // On the rim he stands at the back on the left, so that one sees his face when he looks in.
    this.here = { x: SEAT.ledge[0] + 0.1, y: SEAT.ledge[1] + 0.005, z: SEAT.ledge[2] - 0.04, ...HERE }; this.on = { wall: on('wall', 0.95, 0.06), wall2: on('wall', 1.02, 0.06), tap: on('tap', 0.9), trough: on('trough', 0.8, -0.22, 0, -0.205), stone: on('stone', 0.92, -0.1, 0, -0.02), rim: { x: SEAT.pot[0] - 0.258, y: SEAT.pot[1] + 0.906, z: SEAT.pot[2] - 0.158, yaw: 1.05 } };
  }
  /** When a word of step `i` is said. */
  at(i, name) { const v = this.plan.steps[i].at[name]; return v[this.lang] ?? v.en; }
  /** Step 3 has a way to go; its flights share the time that is left after he has started. */
  way(i) { const from = this.at(i, 'flew') - 0.05, s = (this.plan.steps[i].story - 2.6 - from) / 6.75; const q = (v) => from + v * s; return { off1: from, tap: q(1.25), drop: q(1.75), off2: q(2.75), trough: q(3.6), peck: q(4.15), off3: q(5.35), stone: q(6.5) }; }
  come(i) { const land = this.at(i, 'sat') + 0.3; return { off: Math.max(this.at(i, 'pot') + 0.85, land - 1.55), land }; }

  /** The crow in step `i` at second `t`. `w`: { child: [x, y, z], clock, felt(name) }. */
  crow(i, t, w) { const act = this.plan.steps[i].act, p = this[`crow_${act}`](i, t, w); return this.live(this.played(p, w), w); }
  /** While the child plays: a right card makes him glad and hop; a wrong one, and he shakes his head, kindly. */
  played(p, { game }) { if (!game) return p; const { won, missed } = game, j = during(won, 0.12, 2.0, 0.2), n = during(missed, 0.05, 0.95, 0.14); if (j > 0) { put(p, { glad: 1, beak: 0.4, worry: 0, lid: 0, nod: -0.04, tongue: 0 }, j); p.y += 0.08 * wave((won - 0.15) / 0.36) + 0.05 * wave((won - 0.55) / 0.32); put(p, beating(p, Math.cos(won * 21), 0.7), during(won, 0.12, 0.95, 0.14)); p.calm = 0; } if (n > 0) { p.turn += 0.26 * n * Math.sin(missed * 13); p.tilt += 0.12 * n; p.calm = 0; } return p; }
  /** What he always does: breathe, blink (not in the air), dart about with his head. */
  live(p, { clock }) { const calm = p.calm ?? 1; delete p.calm; add(p, { chest: 0.014 * Math.sin(clock * 2.1), up: 0.004 * Math.sin(clock * 2.1 + 0.6), turn: 0.2 * dart(clock, 1.15, 3) * calm, tilt: 0.16 * dart(clock, 1.7, 5) * calm, nod: 0.09 * dart(clock, 1.3, 7) * calm, tail: { up: 0.05 * dart(clock, 2.3, 9), fan: 0, side: 0.05 * dart(clock, 1.9, 11) } }); p.blink = Math.max(p.blink, blinks(clock, 13) * (1 - p.glad) * smooth(calm * 5)); return p; }
  /** The answers to a touch on him: he fluffs up and is glad; he hops and beats his wings. */
  touched(p, f, caws = false) { if (!f) return p; const s = f.s; if (caws && f.odd) { p.glad = Math.max(p.glad, during(s, 0.6, 1.5, 0.2)); this.caw(p, during(s, 0, 0.62, 0.12)); } else if (f.odd) { const k = during(s, 0, 1.5, 0.18), r = during(s, 0, 1.1, 0.2); put(p, { glad: 1, beak: 0.3 }, k); add(p, { ruffle: r, tilt: 0.42 * k, up: 0.02 * k, shiver: 0 }); p.shiver = 0.35 * during(s, 0.05, 0.8, 0.2); } else { const h = wave(s / 0.4) * 0.1 + wave((s - 0.42) / 0.36) * 0.06, k = during(s, 0, 1.15, 0.16), b = Math.cos(s * 22); add(p, { y: h, up: -0.05 * wave((s - 0.36) / 0.16) }); put(p, { ...beating(p, b), beak: 0.5, brow: 1 }, k); p.glad = Math.max(p.glad, during(s, 0.7, 1.9, 0.2)); } p.calm = 0.3; return p; }
  /** Hot: beak open, tongue out, the throat beating, the wings held off the body. */
  pant(p, k, clock) { const b = Math.sin(clock * TAU * 2.7); add(p, { beak: (0.5 + 0.1 * b) * k, tongue: (0.62 + 0.22 * b) * k, neck: 0.03 * b * k, up: 0.007 * b * k, worry: 0.85 * k, lid: 0.3 * k }); const droop = wing(0.34, -0.34 + 0.04 * b, 0.3); put(p, { L: droop, R: droop }, k * 0.9); return p; }

  crow_hello(i, t, w) {
    const hello = this.at(i, 'hello'), story = this.at(i, 'story'), name = this.at(i, 'name'), p = stand(this.on.wall), child = aim(p, w.child, 0.56), aside = { turn: 0.05, nod: 0.06, eyeX: 0 };
    put(p, aside); put(p, child, smooth((t - 0.1) / 0.16)); p.brow = during(t, 0.13, 0.9, 0.15); p.up += 0.02 * during(t, 0.12, 0.7, 0.14);
    // He bows as birds do: the whole body goes down in front, the tail up, the wings a little off it.
    const bow = during(t, hello, hello + 1.15, 0.34); add(p, { pitch: 0.42 * bow, nod: 0.42 * bow, up: -0.02 * bow, tail: { up: 0.3 * bow, fan: 0.6 * bow, side: 0 } }); put(p, { L: wing(0.38, 0.14, 0.2), R: wing(0.38, 0.06, 0.2) }, bow);
    // The near wing goes up, half open, as high as his head, and waves.
    const from = Math.max(hello + 1.0, story - 0.75), hi = during(t, from, from + 2.0, 0.32), sway = Math.sin((t - from) * TAU * 1.55); put(p, sides(p, wing(0.72 + 0.04 * sway, 1.02 + 0.12 * sway, 0.04, 0, 0.1 + 0.3 * sway, 0.5 + 0.12 * sway), p.L), hi); add(p, { tilt: 0.16 * hi, pitch: -0.06 * hi }); p.glad = during(t, from + 0.3, from + 1.7, 0.18); p.beak = 0.28 * p.glad;
    // His own name: he draws himself up, his breast grows round, and he looks at the child, proud and glad.
    const proud = during(t, name - 0.12, name + 2.1, 0.34); add(p, { pitch: -0.17 * proud, up: 0.02 * proud, nod: 0.03 * proud, turn: 0.14 * proud, ruffle: 0.45 * proud, tail: { up: 0, fan: 0.4 * proud, side: 0 } }); put(p, { L: wing(0.3, -0.1, 0.25), R: wing(0.3, -0.2, 0.25) }, proud * 0.9); p.glad = Math.max(p.glad, during(t, name + 0.75, name + 2.2, 0.18)); p.calm = 1 - Math.max(bow, proud, hi) * 0.7; return this.touched(p, w.felt('crow'));
  }

  crow_hot(i, t, w) {
    const hot = this.at(i, 'hot'), sun = this.at(i, 'sun'), ground = this.at(i, 'ground'), dry = this.at(i, 'dry'), p = stand(this.on.wall2), child = aim(p, w.child, 0.54);
    put(p, child); const up = during(t, hot - 0.05, hot + 1.05, 0.16); put(p, { turn: 0.1, nod: -0.42, eyeX: 0.1, tilt: -0.22 }, up); p.brow = Math.max(up, during(t, sun, ground + 0.2, 0.2) * 0.8);
    // He fans himself with the far wing, held in front of his breast; it does not help; both wings sink and he pants.
    const shade = during(t, Math.max(hot + 0.5, sun - 0.45), sun + 1.15, 0.36), f = Math.sin(t * 15); put(p, sides(p, p.R, wing(0.82, 0.24 + 0.13 * f, -0.78 + 0.13 * f, 0.9, 0.1 + 0.12 * Math.sin(t * 15 - 0.9))), shade); add(p, { nod: -0.12 * shade, tilt: -0.14 * shade }); p.beak = 0.35 * shade; const pant = after(t, sun + 0.75, 0.5) * (1 - 0.6 * during(t, dry + 0.1, dry + 1.0, 0.2)); this.pant(p, pant, w.clock);
    // The leaf comes down in front of him.
    const look = during(t, ground - 0.25, dry + 1.3, 0.16); put(p, { turn: -0.12, nod: mix(-0.1, 0.72, after(t, ground, 0.35)), eyeX: -0.1, tilt: 0.12 }, look); add(p, { pitch: 0.16 * look, nod: 0.08 * after(t, dry + 1.3, 0.3), up: -0.025 * after(t, sun + 1, 1) }); p.worry = Math.max(p.worry, after(t, dry + 1.2, 0.3) * 0.9); p.calm = 1 - 0.7 * Math.max(look, up); return this.touched(p, w.felt('crow'));
  }

  crow_thirsty(i, t, w) {
    const y = this.way(i), say = this.at(i, 'thirsty'), on = this.on, rest = (seat) => { const p = stand({ ...seat, grip: 0.4 }); return put(p, aim(p, w.child, 0.52)); }; let p;
    const air = () => fly(t, y.off1, y.tap, on.wall2, on.tap, { high: 0.12, wide: 0.94, first: 0.4, low: 0.25, slim: 0.62 }), air2 = () => fly(t, y.off2, y.trough, on.tap, on.trough, { high: 0.2, rate: 3.2, first: 0.5 }), air3 = () => fly(t, y.off3, y.stone, on.trough, on.stone, { high: 0.24, wide: 0.94, first: 0.5, low: 0.35 });
    /** Down on a seat: what is left of the flight dies away. */
    const down = (seat, flight, at) => { const f = t < at + 0.75 ? flight() : null; return put(rest(seat), f ?? {}, f ? 1 - smooth((t - at) / 0.75) : 0); };
    const wall = () => { const p = rest(on.wall2), gulp = during(t, say - 0.1, say + 0.75, 0.12); add(p, { nod: -0.3 * gulp + 0.25 * during(t, say + 0.3, say + 0.75, 0.12) }); this.pant(p, 1 - gulp * 0.4, w.clock); p.brow = 0.5; return p; };
    // On the post of the tap: he bends down to the spout. One drop, and that was all.
    const tap = () => { const p = down(on.tap, air, y.tap), bend = during(t, y.tap + 0.12, y.drop + 0.75, 0.3); add(p, { pitch: 0.55 * bend, fore: -0.03 * bend, up: -0.05 * bend }); put(p, { turn: -0.55, nod: 0.95 + 0.2 * after(t, y.drop, 0.2), eyeX: 0, beak: 0.55 * after(t, y.drop - 0.35, 0.2) * (1 - after(t, y.drop + 0.35, 0.25)) }, bend); p.worry = during(t, y.drop + 0.4, y.off2 - 0.2, 0.2); p.calm = 1 - bend; return p; };
    // On the back edge of the trough: only dust, and it tickles.
    const trough = () => { const p = down(on.trough, air2, y.trough), peck = during(t, y.peck - 0.38, y.peck + 0.32, 0.22); add(p, { pitch: 0.72 * peck, fore: -0.03 * peck, up: -0.07 * peck }); put(p, { turn: -0.1, nod: 1.05, eyeX: 0 }, peck); const shake = during(t, y.peck + 0.35, y.peck + 0.95, 0.12); add(p, { turn: 0.28 * shake * Math.sin(t * 34), tilt: 0.2 * shake * Math.sin(t * 34 + 1), ruffle: 0.6 * shake, shiver: 0.4 * shake }); p.blink = Math.max(p.blink, during(t, y.peck + 0.4, y.peck + 0.8, 0.06)); p.brow = shake; p.calm = 1 - Math.max(peck, shake); return p; };
    // Before the child: into its eyes, tongue out.
    const stone = () => { const p = down(on.stone, air3, y.stone); this.pant(p, after(t, y.stone + 0.5, 0.4), w.clock); p.brow = 0.6 * after(t, y.stone + 0.4, 0.3); add(p, { tilt: 0.2 * after(t, y.stone + 0.9, 0.2), pitch: 0.06 * after(t, y.stone, 0.4) }); p.calm = 0.4; return p; };
    if (t < y.tap) p = over(t, y.off1 - 0.42, 0.26, wall, air); else if (t < y.trough) p = over(t, y.off2 - 0.42, 0.26, tap, air2); else if (t < y.stone) p = over(t, y.off3 - 0.42, 0.26, trough, air3); else p = stone();
    return this.touched(p, w.felt('crow'));
  }

  crow_pot(i, t, w) {
    const saw = this.at(i, 'saw'), pot = this.at(i, 'pot'), { off, land } = this.come(i), { stone, rim } = this.on, side = { ...stone, yaw: 1.12 }, air = () => fly(t, off, land, side, rim, { high: 0.2, wide: 0.92, first: 0.34, low: 0.5 }); let p;
    const before = () => { const turned = smooth((t - saw - 0.18) / 0.26), p = stand({ ...stone, yaw: mix(stone.yaw, side.yaw, turned) }); p.y += 0.07 * wave((t - saw - 0.16) / 0.3); put(p, aim(p, w.child, 0.48)); this.pant(p, 1 - after(t, saw - 0.1, 0.2), w.clock); const see = after(t, saw - 0.02, 0.14); put(p, { turn: 1.5 - p.yaw, nod: 0.36, eyeX: 0, beak: 0.14, worry: 0 }, see); add(p, { tilt: 0.36 * during(t, saw + 0.45, pot + 0.35, 0.12), up: 0.03 * see, brow: see }); const back = during(t, pot + 0.4, off - 0.4, 0.14); put(p, { ...aim(p, w.child, 0.62), glad: 1, beak: 0.32 }, back); p.calm = 0.5; return p; };
    if (t < land) p = over(t, off - 0.42, 0.26, before, air); else { const f = air(); p = put(this.rimmed(w), f ?? {}, f ? 1 - smooth((t - land) / 0.75) : 0); }
    if (t > land) { const look = during(t, land + 0.45, land + 1.6, 0.2), joy = during(t, land + 1.65, land + 3.4, 0.2), s = t - land - 1.65, b = Math.cos(s * 21); this.dip(p, look * 0.42); put(p, { tilt: 0.3 }, look); put(p, { ...aim(p, w.child, 0.62), glad: 1, beak: 0.42 }, joy); add(p, { y: 0.085 * (wave(s / 0.4) + 0.7 * wave((s - 0.44) / 0.36)) }); put(p, beating(p, b, 0.88), during(s, 0, 0.95, 0.16)); p.calm = 1 - Math.max(look, joy); } return this.touched(p, w.felt('crow'));
  }
  /** On the rim, his toes over the edge, his face to the child. */
  rimmed(w) { const p = stand({ ...this.on.rim, grip: 1, footL: [0.082, 0, 0.03], footR: [-0.082, 0, -0.005] }); return put(p, aim(p, w.child, ASIDE)); }
  /** Down into the pot: 0 he stands, 1 his whole head and neck are in it. */
  dip(p, k, more = 0) {
    if (k <= 0.001) return p; put(p, { turn: 0, tilt: 0, eyeX: 0, nod: 1.4 }, smooth(k * 2.6)); add(p, { pitch: 1.86 * k + 0.2 * more, neck: -1.15 * wave(k * 0.92) , long: 0.05 * k + 0.13 * more, tail: { up: 0.2 * k + 0.25 * more, fan: 0.3 * k + 0.5 * more, side: 0 } });
    // Where the head comes to by all these bends, counted from his feet; then the body goes back until it hangs over the mouth of the pot, and down as far as the legs reach.
    let f = -0.06; const bend = [[0.14, 0.14, p.pitch], [0.07, 0.1, p.pitch + p.chest], [0.042, 0.075 * (1 + 4.6 * p.long), p.pitch + p.chest + p.neck * 0.6 + p.nod * 0.16], [0.02, 0.065 * (1 + 5.4 * p.long), p.pitch + p.chest + p.neck + p.nod * 0.4]]; for (const [a, b, r] of bend) f += a * Math.cos(r) + b * Math.sin(r);
    const over = smooth((k - 0.3) / 0.4), fore = clamp(mix(p.fore, 0.24 - f, over), -0.24, 0.12), sin = Math.sin(p.pitch), cos = Math.cos(p.pitch), hipF = -0.06 + fore + 0.048 * cos - 0.06 * sin, hipH = 0.42 - 0.06 * cos - 0.048 * sin, leg = mix(0.362, 0.384, more), most = Math.sqrt(Math.max(0.02, leg * leg - (hipF - 0.012) ** 2)) - hipH; p.fore = fore; p.up = mix(p.up, most, smooth(k * 1.6)); return p;
  }

  crow_low(i, t, w) {
    const low = this.at(i, 'low'), bottom = this.at(i, 'bottom'), beak = this.at(i, 'beak'), reach = this.at(i, 'reach'), p = this.rimmed(w);
    // He looks in with one eye; then puts his head in; looks up at the child; and tries with all he has.
    const peep = during(t, 0.25, low - 0.1, 0.16); put(p, { turn: -0.32, nod: 0.95, tilt: 0.4, eyeX: 0 }, peep); add(p, { pitch: 0.42 * peep, fore: -0.05 * peep, up: -0.05 * peep });
    const first = during(t, low - 0.1, bottom + 0.75, 0.42), up = bottom + 0.75, second = keys(t, [[beak - 0.55, 0], [beak + 0.1, 0.74], [reach - 0.3, 0.76], [reach + 0.25, 0.86], [reach + 1.0, 0.86], [reach + 1.45, 0]]), more = keys(t, [[beak, 0], [reach - 0.1, 0.35], [reach + 0.35, 0.56], [reach + 0.9, 0.56], [reach + 1.3, 0]]); this.dip(p, Math.max(first * 0.78, second), more);
    p.beak = Math.max(0.5 * during(t, bottom - 0.2, bottom + 0.6, 0.15), (0.45 + 0.25 * Math.sin(t * 9) * more) * during(t, beak, reach + 1.0, 0.2)); p.tongue = 0.9 * more; p.worry = 0.9 * during(t, up, beak - 0.4, 0.15);
    // On the tips of his toes, wings out to balance; one foot slips; he beats himself back up.
    const tip = after(t, reach - 0.35, 0.3) * (1 - after(t, reach + 1.5, 0.4)), slip = during(t, reach + 0.3, reach + 1.35, 0.14), b = Math.cos((t - reach) * 27), wob = Math.sin((t - reach) * 11); put(p, sides(p, wing(mix(0.42, 0.6, slip), 0.3 + 0.12 * wob + (-0.05 + 0.34 * b) * slip, 0.3, 0.1, 0.2 * b * slip), wing(mix(0.5, 0.86, slip), 0.6 - 0.12 * wob + (0.3 + 0.45 * b) * slip, 0.1, 0.3, 0.25 * b * slip)), tip); add(p, { pitch: 0.12 * slip + 0.03 * wob * tip, roll: 0.05 * wob * tip, footR: [0, 0.09 * slip * (0.6 + 0.4 * Math.sin(t * 24)), -0.07 * slip] });
    // Safe again, out of breath; he looks at the child, and once more down at the water.
    const back = after(t, reach + 1.5, 0.3), sad = after(t, reach + 1.9, 0.35); add(p, { ruffle: 0.7 * during(t, reach + 1.35, reach + 2.0, 0.15), shiver: 0.5 * during(t, reach + 1.35, reach + 1.9, 0.1) }); p.worry = Math.max(p.worry, back); p.lid = 0.45 * sad; add(p, { nod: 0.1 * sad, up: -0.025 * sad, chest: 0.06 * sad }); p.beak = Math.max(p.beak, 0.34 * during(t, reach + 1.45, reach + 2.6, 0.2)); p.calm = back * 0.6; const f = w.felt('crow'), free = 1 - smooth(Math.max(first, second) / 0.6); if (!f || free <= 0) return p; const calm = p.calm; const q = this.touched(blend(p, p, 1), f); q.calm = calm; return blend(p, q, free);
  }
  /** On the old wall, his face to the child. `x`: where along it. */
  beside(w, x = this.here.x, yaw = this.here.yaw) { const p = stand({ ...this.here, x, yaw }); return put(p, aim(p, w.child, yaw < 0 ? -ASIDE : ASIDE)); }
  /** Walking: from `a` to `b` along the wall, `k` 0 to 1. A foot that stands stays where it is; the head goes on in jerks, as a crow's does. */
  walk(p, a, b, k) {
    const dist = Math.abs(b - a), n = Math.max(2, Math.round(dist / 0.13)), f = clamp01(k) * n, on = smooth(f * 1.5) * smooth((n - f) * 1.5), L = dist / n / SIZE; p.x = mix(a, b, clamp01(k));
    const foot = (s) => { const u = ((f + s) / 2) % 1, up = u > 0.5; return [up ? mix(-L, L, smooth((u - 0.5) * 2)) : mix(L, -L, u * 2), up ? 0.055 * Math.sin((u - 0.5) * TAU) : 0]; }, [lz, ly] = foot(0), [rz, ry] = foot(1), mid = 0.028; p.footL = [REST.footL[0], ly * on, mix(REST.footL[2], mid + lz * 0.5, on)]; p.footR = [REST.footR[0], ry * on, mix(REST.footR[2], mid + rz * 0.5, on)];
    const jerk = Math.sin(f * TAU); add(p, { up: (0.012 * Math.abs(Math.sin(f * Math.PI)) - 0.012) * on, roll: 0.07 * Math.sin(f * Math.PI) * on, long: 0.012 * jerk * on, neck: 0.1 * jerk * on, tail: { up: 0.05 * jerk * on, fan: 0, side: 0.08 * Math.sin(f * Math.PI) * on } }); return p;
  }

  /** When he leaves the rim in step 6, walks, scratches his head, and sees the pebbles. */
  thinks(i) { const think = this.at(i, 'think'), again = this.at(i, 'again'), see = this.at(i, 'pebbles'), land = think - 0.72, a = land + 0.18, b = think + 0.12, c = again + 0.38, d = Math.max(see - 0.2, c + 0.75); return { off: Math.max(0.42, land - 1.15), land, a, b, c, d, see: d, idea: d + 1.75, there: d + 2.7 }; }
  /** How far from the pot he comes down in step 6 to walk; in a headset nearer, so that his beak stays in the lens. */
  get thinkAt() { return this.soft ? 0.16 : 0.28; }
  crow_think(i, t, w) {
    const m = this.thinks(i), near = this.here.x + this.thinkAt, far = near + (this.soft ? 0.24 : 0.42), back = -1.2, seat = { ...this.here, x: near, yaw: 0.95 }, air = () => fly(t, m.off, m.land, this.on.rim, seat, { high: 0.24, wide: 0.9, first: 0.5, low: 0.2 });
    // He does not give up: he shakes the drops of sorrow off, draws himself up, and off he goes.
    const rim = () => { const p = this.rimmed(w), s = during(t, 0.05, 0.5, 0.12); add(p, { ruffle: s, shiver: 0.6 * s, turn: 0.2 * s * Math.sin(t * 36), up: 0.02 * after(t, 0.1, 0.3) }); p.brow = 0.6; p.calm = 1 - s; return p; };
    const walk = () => {
      const turned = smooth((t - m.b - 0.45) / 0.3), yaw = mix(0.95, back, turned), p = stand({ ...this.here, x: near, yaw }); put(p, aim(p, w.child, 0.62 * side(yaw)), 0.6); if (t < m.c) this.walk(p, near, far, (t - m.a) / (m.b - m.a)); else this.walk(p, far, near, (t - m.c) / (m.d - 0.1 - m.c)); p.y += 0.045 * wave((t - m.b - 0.45) / 0.3);
      // Deep in thought: one brow up, his eyes on the sky; and he scratches his head with a claw.
      put(p, { quirk: 1, eyeY: 0.34, eyeX: 0.22 * side(p.yaw), nod: -0.05, tilt: 0.12 }, during(t, m.land + 0.2, m.d - 0.1, 0.25)); const itch = during(t, m.b - 0.1, m.b + 0.62, 0.16), s = Math.sin(t * 44); if (itch > 0) { put(p, { pitch: 0.42, tilt: 0.62, nod: 0.5, neck: 0.42, turn: -0.35, up: -0.02, roll: -0.12, eyeY: 0.1, lid: 0.5 }, itch); p.footR = blend(p.footR, [-0.105 + 0.01 * s, 0.56 + 0.05 * s, 0.3 + 0.02 * s], itch); p.footL = blend(p.footL, [0.03, 0, 0.02], itch); p.tilt += 0.03 * s * itch; } p.calm = 0.25; return p; };
    // There! Pebbles; he looks at them, at the pot, at the pebbles again; and he has it.
    const sees = () => { const s = t - m.see, hop = smooth((s - 2.05) / 0.36), p = stand({ ...this.here, x: mix(near, this.here.x, hop), yaw: mix(back, this.here.yaw, hop) }); p.y += 0.07 * wave((s - 2.05) / 0.36); const heap = { turn: 0.02, nod: 0.86, tilt: 0.34, eyeX: 0, eyeY: -0.1 }, pot = { turn: -0.02, nod: 0.42, tilt: -0.1, eyeX: 0, eyeY: 0 }; put(p, aim(p, w.child, -ASIDE)); put(p, heap, during(s, -0.12, 0.98, 0.13)); put(p, pot, during(s, 0.84, 1.52, 0.13)); put(p, heap, during(s, 1.38, 1.86, 0.13) * 0.8); add(p, { brow: during(s, 0, 1.8, 0.12), pitch: 0.2 * during(s, 0.05, 1.8, 0.2), up: 0.012 }); const joy = during(s, 1.75, 3.5, 0.16); put(p, { glad: 1, beak: 0.42, up: 0.03, pitch: -0.12, ruffle: 0.35, tilt: 0.12 }, joy); put(p, beating(p, Math.cos(s * 20), 0.75), during(s, 1.8, 2.7, 0.14)); p.calm = 1 - Math.max(during(s, 0, 2, 0.2), joy); return p; };
    let p; if (t < m.land) p = over(t, m.off - 0.42, 0.26, rim, air); else { p = over(t, m.see - 0.14, 0.14, walk, sees); const f = t < m.land + 0.75 ? air() : null; if (f) p = put(p, f, 1 - smooth((t - m.land) / 0.42)); } return this.touched(p, w.felt('crow'));
  }

  /** What his beak does with one pebble after another (`jobs`, dopahar-kankar.js). Gives back how busy he is. */
  work(p, jobs, t) {
    let busy = 0; jobs.forEach((j, q) => { const before = jobs[q - 1]?.let ?? -9, quick = Math.min(0.26, Math.max(0.19, (j.pick - before) * 0.8)), down = smooth((t - j.pick + quick) / quick) * (1 - smooth((t - j.pick - 0.03) / 0.24)), rise = Math.min(0.3, Math.max(0.16, (j.let - j.pick) * 0.8)), next = jobs[q + 1]?.pick ?? 99, over_ = smooth((t - j.let + rise) / rise) * (1 - smooth((t - j.let - 0.05) / (next - j.let < 0.39 ? Math.max(0.14, (next - j.let) * 0.6) : 0.3))); if (down <= 0 && over_ <= 0 && (t < j.pick || t > j.let)) return;
      const low = { ...PICK, pitch: PICK.pitch + 0.006 * j.n, up: PICK.up - 0.001 * j.n }; put(p, low, down); put(p, DROP, over_); const grip = t >= j.pick && t < j.let; p.beak = mix(p.beak, Math.max(0.55 * down * (t < j.pick ? 1 : 0), grip ? 0.2 : 0, 0.5 * during(t, j.let - 0.04, j.let + 0.3, 0.06)), clamp01(down + over_ + (grip ? 1 : 0))); p.glad *= 1 - Math.max(down, over_); p.brow = Math.max(p.brow, over_ * 0.8); busy = Math.max(busy, down, over_, grip ? 0.7 : 0); }); return busy;
  }
  /** His answer to a touch while he has work to do. `list`: from when to when his beak is needed; so long he only fluffs up his feathers and blinks, and no wing gets in the way. */
  answers(p, w, t, list) { const f = w.felt('crow'); if (!f) return p; const busy = Math.max(0, ...list.map(([a, b]) => during(t, a - 0.75, b + 0.55, 0.4))), q = busy < 1 ? blend(this.touched({ ...p }, f), p, busy) : p, k = busy * during(f.s, 0, 0.9, 0.12); q.ruffle = Math.max(q.ruffle, 0.9 * k); q.shiver = Math.max(q.shiver, 0.6 * k * (f.odd ? 0.4 : 1)); q.blink = Math.max(q.blink, busy * wave((f.s - 0.06) / 0.22)); q.tail = { ...q.tail, fan: q.tail.fan + (f.odd ? 0.25 : 0.7) * k }; return q; }
  crow_plop(i, t, w) {
    const jobs = w.jobs, p = this.beside(w), one = jobs[0], said = this.at(i, 'dropped'); if (!one) return p;
    // The first one he shows to the child; he stretches over the mouth, looks down, and waits a moment.
    const proud = during(t, one.pick + 0.2, said - 0.02, 0.2); put(p, { ...aim(p, w.child, -0.56), pitch: -0.1, up: 0.02, nod: -0.02, tilt: 0.1 }, proud); p.brow = proud; let busy = this.work(p, jobs, t); const wait = during(t, said + 0.05, one.let - 0.2, 0.25), peer = during(t, one.let + 0.06, one.plop + 0.3, 0.12); put(p, { ...DROP, tilt: 0.16 * Math.sin((t - said) * 3.2), beak: 0.2 }, wait); put(p, { ...DROP, tilt: 0.3, beak: 0.1 }, peer); busy = Math.max(busy, wait, peer);
    // Plop! He starts back, and laughs; after each one a little.
    jobs.forEach((j, q) => { const s = t - j.plop, big = q ? 0.5 : 1, free = Math.max(0.05, Math.min(q ? 0.75 : 1.2, (jobs[q + 1]?.pick ?? 99) - 0.24 - j.plop)), k = during(s, 0.02, free, 0.12); add(p, { pitch: -0.26 * big * during(s, 0.02, 0.4, 0.1), up: 0.03 * k }); put(p, { ...aim(p, w.child, -ASIDE), glad: 1, beak: 0.42 }, during(s, 0.2, free, 0.14)); if (!q) { p.y += 0.07 * wave((s - 0.12) / 0.32); put(p, beating(p, Math.cos(s * 21), 0.7), during(s, 0.06, Math.min(0.8, free), 0.12)); } });
    p.calm = 1 - busy; return this.answers(p, w, t, jobs.map((j) => [j.pick, j.let]));
  }
  crow_up(i, t, w) {
    const jobs = w.jobs, p = this.beside(w), busy = this.work(p, jobs, t), last = jobs.at(-1), done = last ? last.plop : 0, ups = ['up1', 'up2', 'up3'].map((n) => this.at(i, n));
    // Between two pebbles he looks at the water as it climbs, and up at the child; when the last is in, he dances.
    const free = clamp01(1 - busy * 3), slow = during(t, this.at(i, 'slowly') - 0.1, ups[0] - 0.55, 0.2); put(p, { turn: -0.02, nod: 0.62, tilt: 0.22 * Math.sin(t * 2.4), eyeX: 0 }, slow * free); const high = during(t, ups[2] + 0.55, ups[2] + 2.0, 0.2) * free; put(p, { ...aim(p, w.child, -ASIDE), glad: 1, beak: 0.4 }, high);
    const s = t - done - 0.35, joy = during(s, 0, 3.4, 0.2); if (joy > 0) { put(p, { ...aim(p, w.child, -ASIDE), glad: 1, beak: 0.45 }, joy); p.y += 0.09 * (wave(s / 0.4) + 0.8 * wave((s - 0.45) / 0.38) + 0.6 * wave((s - 0.88) / 0.34)); { const b = Math.cos(s * 21); put(p, sides(p, wing(0.2, 0.1 + 0.1 * b, 0.2, 0.05, 0.1 * b), wing(0.66, 0.7 + 0.32 * b, 0, 0.3, 0.2 * b)), during(s, 0, 1.3, 0.15)); } } p.calm = 1 - Math.max(busy, joy); return this.answers(p, w, t, jobs.map((j) => [j.pick, j.let]));
  }
  /** Three times his beak goes into the water in step 9; between them he lifts his head, and it runs down his throat. */
  sips(i) { const at = this.at(i, 'drank') + 0.04; return [at, at + 1.35, at + 2.65]; }
  crow_drink(i, t, w) {
    const top = this.at(i, 'top'), sips = this.sips(i), p = this.beside(w), see = during(t, 0.2, top + 0.1, 0.18), tell = during(t, top + 0.05, sips[0] - 0.42, 0.16); put(p, { turn: -0.02, nod: 0.66, tilt: 0.26, eyeX: 0, pitch: 0.12 }, see); p.brow = see; put(p, { ...aim(p, w.child, -ASIDE), glad: 1, beak: 0.36 }, tell); let busy = Math.max(see * 0.6, tell);
    for (const at of sips) { const down = during(t, at - 0.32, at + 0.42, 0.26), up = during(t, at + 0.3, at + 1.08, 0.24), gulp = Math.sin((t - at) * 19); put(p, { ...SIP, beak: 0.14 + 0.1 * Math.max(0, Math.sin((t - at) * 26)) }, down); put(p, { turn: 0.36, nod: -0.62, tilt: 0.06, pitch: -0.1, neck: -0.1, beak: 0.1, eyeX: 0, lid: 0.25 }, up); add(p, { neck: 0.05 * gulp * up, long: 0.006 * gulp * up, ruffle: 0.12 * up * Math.max(0, gulp) }); busy = Math.max(busy, down, up); }
    const s = t - sips[2] - 1.0, joy = during(s, 0, 1.9, 0.2); put(p, { ...aim(p, w.child, -ASIDE), glad: 1, beak: 0.3 }, joy); add(p, { ruffle: 0.7 * during(s, 0.05, 0.7, 0.14), shiver: 0.5 * during(s, 0.05, 0.6, 0.12) }); p.calm = 1 - Math.max(busy, joy); return this.answers(p, w, t, sips.map((q) => [q - 0.1, q + 0.8]));
  }

  /** His round about the tree in step 10. */
  round(i) { const from = this.at(i, 'away') - 0.12; return { from, to: from + 4.5 }; }
  crow_happy(i, t, w) {
    const { from, to } = this.round(i), happy = this.at(i, 'happy'), caws = [this.at(i, 'caw1'), this.at(i, 'caw2')], p = this.beside(w);
    // He shakes the water off; caw, caw!, with his whole body; and up.
    const joy = during(t, happy - 0.15, caws[0] - 0.12, 0.15), s = t - happy; put(p, { glad: 1, beak: 0.3 }, joy); add(p, { ruffle: 0.9 * during(s, -0.05, 0.6, 0.12), shiver: 0.8 * during(s, -0.05, 0.55, 0.1), turn: 0.16 * Math.sin(t * 38) * during(s, -0.05, 0.5, 0.1) }); p.y += 0.06 * wave((s - 0.05) / 0.34); for (const at of caws) this.caw(p, during(t, at - 0.13, at + 0.44, 0.13)); p.calm = 1 - Math.max(joy, during(t, caws[0] - 0.2, caws[1] + 0.6, 0.1));
    this.touched(p, w.felt('crow'), true); if (t > from - 0.45) { const f = this.loop(t, from, to, w); if (t < to) return blend({ ...p, calm: p.calm }, f, smooth((t - from + 0.45) / 0.3)); const back = this.beside(w), d = t - to; put(back, { glad: 1, beak: 0.36 }, during(d, 0.5, 2.2, 0.2)); for (const at of [0.95]) this.caw(back, during(d, at, at + 0.55, 0.13)); back.calm = after(d, 1.6, 0.3); return this.touched(d < 0.75 ? put(back, f, 1 - smooth(d / 0.6)) : back, w.felt('crow'), true); }
    return p;
  }
  /** Caw: he throws himself forward, neck long, beak wide, tail open. */
  caw(p, k) { if (k <= 0) return; put(p, { beak: 1, tongue: 0.25, glad: 0, pitch: 0.2, neck: -0.12, long: 0.035, nod: -0.14, tilt: 0 }, k); add(p, { up: -0.012 * k, tail: { up: -0.1 * k, fan: 0.7 * k, side: 0 } }); put(p, sides(p, wing(0.1, 0.05, 0.1), wing(0.3, 0.3, 0.1)), k); }
  /**
   * One round for joy. He leaves the wall sideways, as in steps 3 and 4: up to the upper right, before the
   * green leaves; there he turns in the air, breast to the child, and sails back over the wall. However the way
   * goes, one sees him from three quarters: his grey breast, his glad face; the far wing is the high one. In a
   * headset (`soft`) the round is a little smaller, so that all of him stays in the lens.
   */
  loop(t, from, to, w) {
    const { x, y, z, yaw } = this.here, wide = this.soft ? 0.6 : 1, high = this.soft ? 0.78 : 1, way = [[x, y, z], [x + 0.34 * wide, y + 0.42 * high, z - 0.04], [x + 0.92 * wide, y + 0.88 * high, z - 0.12], [x + 1.4 * wide, y + 0.96 * high, z - 0.02], [x + 1.02 * wide, y + 0.99 * high, z + 0.2], [x + 0.24 * wide, y + 0.92 * high, z + 0.2], [x - 0.1, y + 0.4, z + 0.04], [x, y, z]], n = way.length - 1, k = clamp01((t - from) / (to - from)), d = t - to, [px, py, pz] = along(way, (0.55 * k + 0.45 * smooth(k)) * n), lead = smooth((t - from) / 0.15), pre = smooth((t - from + 0.42) / 0.36), brake = smooth((k - 0.8) / 0.12), gone = smooth(d / 0.5), flying = lead * (1 - gone);
    // `o`: one while he flies to the right, minus one on the way back; between them he is turned to the child.
    const o = 1 - 2 * smooth((k - 0.36) / 0.24), to_ = Math.atan2(w.child[0] - px, w.child[2] - pz), p = stand({ x: px, y: py, z: pz, yaw: mix(mix(yaw, to_ + 0.92 * o, smooth((t - from + 0.3) / 0.55)), yaw, smooth((k - 0.82) / 0.16)) }), front = 1 - Math.abs(o);
    const beat = (t - from) * 3.1 * TAU, glide = during(k, 0.62, 0.8, 0.05), big = mix(1, 0.08, glide) * mix(1, 0.66, brake) * mix(0.5, 1, smooth(k / 0.12)), down = Math.sin(beat), up = Math.cos(beat), fold = 1 - 0.24 * Math.max(0, -down) * big, open = mix(0.5 * pre, fold, lead) * (1 - gone), bend = (0.42 * down * big + 0.1 * glide) * flying;
    const near = wing(open * mix(0.7, 1, smooth(k / 0.14)), mix(0.25 * pre, -0.38 + 0.32 * up * big + 0.68 * glide + 0.34 * brake + 0.5 * front, lead) * (1 - gone), (0.28 + 0.22 * Math.max(0, -down) * big) * flying, (0.3 * brake + 0.05 + 0.22 * glide) * flying, bend * 0.7), far = wing(open, mix(0.55 * pre, 0.26 + 0.7 * up * big + 0.3 * glide + 0.25 * brake - 0.1 * front, lead) * (1 - gone), (0.06 + 0.3 * Math.max(0, -down) * big - 0.12 * brake) * flying, (0.5 * brake + 0.1) * flying, bend); Object.assign(p, sides({ yaw: o }, near, far));
    p.y += -0.04 * Math.cos(beat - 0.6) * big * flying; p.pitch = 0.2 * pre * (1 - lead) + (0.36 - 0.5 * front) * smooth(k / 0.07) * (1 - smooth((k - 0.74) / 0.12)) - 0.34 * brake * (1 - gone); p.roll = 0.34 * o * smooth(k / 0.06) * (1 - smooth((k - 0.76) / 0.14)); p.up += -0.075 * pre * (1 - smooth((k + 0.01) / 0.03)) + (d > 0 ? -0.14 * Math.exp(-d * 5.5) * Math.sin(d * 9) : 0); p.tuck = smooth((k - 0.01) / 0.05) * (1 - smooth((k - 0.78) / 0.12)); const reach = 0.1 * brake * (1 - smooth((k - 0.95) / 0.05)); p.footL = [REST.footL[0], 0, REST.footL[2] + reach]; p.footR = [REST.footR[0], 0, REST.footR[2] + reach]; p.tail = { up: -0.3 * brake * (1 - gone) + 0.24 * flying * (1 - brake), fan: 0.12 + (0.35 + 0.4 * front + 0.6 * brake) * flying, side: 0.12 * Math.sin(beat * 0.5) * flying * (1 - brake) };
    put(p, { ...aim(p, w.child, mix(0.5, 0.6, front) * (o < 0 ? -1 : 1) * smooth(Math.abs(o) * 3)), neck: -0.1, long: 0.012, glad: during(k, 0.1, 0.94, 0.06), beak: 0.34 * during(k, 0.1, 0.94, 0.06) }, flying); p.calm = 0; return p;
  }

  crow_never(i, t, w) {
    const think = this.at(i, 'think'), never = this.at(i, 'never'), will = this.at(i, 'will'), way = this.at(i, 'way'), p = this.beside(w), g = this.gives(i);
    // He tells it with what he did: thinks; stands up tall; and then he gives the child a pebble of his own.
    put(p, { quirk: 1, eyeY: 0.3, eyeX: -0.2, tilt: 0.3, nod: -0.04 }, during(t, think - 0.1, never - 0.2, 0.2)); const proud = during(t, never - 0.12, will + 0.35, 0.26); add(p, { pitch: -0.2 * proud, up: 0.025 * proud, ruffle: 0.5 * proud, nod: -0.03 * proud, tail: { up: 0, fan: 0.4 * proud, side: 0 } }); put(p, sides(p, wing(0.08, 0.06, 0.1), wing(0.66, 0.7, 0.05, 0.2, 0.1)), proud); p.brow = proud; p.glad = during(t, never + 0.5, will + 0.2, 0.16);
    const down = during(t, g.pick - 0.3, g.pick + 0.3, 0.26), hold = during(t, g.pick + 0.08, g.lay - 0.12, 0.26), lay = during(t, g.lay - 0.3, g.lay + 0.36, 0.26); put(p, { ...PICK, pitch: PICK.pitch + 0.09, up: -0.1 }, down); put(p, { ...aim(p, w.child, -0.66), pitch: 0.06, fore: 0.05, long: 0.03, nod: 0.02, tilt: 0.1, beak: 0.2 }, hold); put(p, { ...PICK, ...LAY }, lay); p.beak = Math.max(p.beak * (1 - down), 0.5 * down * (t < g.pick ? 1 : 0.4), 0.5 * during(t, g.lay - 0.03, g.lay + 0.3, 0.06)); const s = t - g.lay - 0.4, joy = during(s, 0, 2.6, 0.2); put(p, { ...aim(p, w.child, -ASIDE), glad: 1, beak: 0.34, tilt: 0.16 }, joy); p.calm = 1 - Math.max(proud, down, hold, lay, joy); return this.answers(p, w, t, [[g.pick, g.lay]]);
  }
  /** When he takes the shining pebble in the last step, and when he lays it down before the child. */
  gives(i) { const pick = Math.max(this.at(i, 'way') - 0.35, this.at(i, 'will') + 0.75); return { pick, lay: pick + 1.5 }; }

  /* ------------------------------------------------------------ the squirrel */

  squirrel(i, t, w) { const act = this.plan.steps[i].act, p = this[`squirrel_${act}`](i, t, w), c = w.clock; if (w.game) { const { won, missed } = w.game, j = during(won, 0.2, 2.0, 0.18), n = during(missed, 0.1, 1.0, 0.14); p.glad = Math.max(p.glad, j); p.paws = Math.max(p.paws, j * (0.7 + 0.3 * Math.sin(won * 20))); p.up += 0.5 * j; p.y += 0.07 * wave((won - 0.25) / 0.34) + 0.05 * wave((won - 0.65) / 0.3); p.turn += 0.4 * n * Math.sin(missed * 13); } p.turn += 0.3 * dart(c, 1.4, 21) * (p.calm ?? 1); p.nod += 0.12 * dart(c, 1.1, 22); p.blink = Math.max(p.blink, blinks(c + 1.3, 23) * (1 - p.glad)); p.flick += 0.35 * Math.sin(c * 1.7) + 0.5 * wave((c % 4.3) / 0.35); p.tail += 0.2 * Math.sin(c * 1.1); p.up += 0.03 * Math.sin(c * 4.1); delete p.calm; const f = w.felt('squirrel'); if (f) { const s = f.s; if (f.odd) { const k = during(s, 0, 1.5, 0.16); p.up += 0.9 * k; p.paws = Math.max(p.paws, k); p.glad = Math.max(p.glad, k); p.flick += 1.6 * k * Math.sin(s * 16); p.ears += k; } else { p.y += 0.16 * wave(s / 0.52) + 0.06 * wave((s - 0.56) / 0.32); p.yaw += TAU * smooth(s / 0.54); p.squash += wave((s - 0.5) / 0.14); p.glad = Math.max(p.glad, during(s, 0.4, 1.8, 0.16)); } } return p; }
  /** Its head towards a place. */
  see(p, at) { const a = aim(p, at, 0, 0.4, 0.05); return { turn: clamp(a.turn, -1.3, 1.3), nod: a.nod }; }
  get wallSeat() { return { x: -1.2, y: 0.572, z: -1.44, yaw: 0.9 }; }
  /** Beside the tap. In a headset (`soft`) a little further off, where no card stands before it. */
  get tapSeat() { return this.soft ? [0.27, 0.02, -3.65] : [0.14, 0.02, -2.92]; }
  /** On the old wall, near the pot, until he needs the place. */
  get nearSeat() { return { x: 3.72, y: SEAT.ledge[1] + 0.004, z: SEAT.ledge[2] + 0.05, yaw: -0.62 }; }
  squirrel_hello(i, t, w) { const p = sit(this.wallSeat), hello = this.at(i, 'hello'), story = this.at(i, 'story'), name = this.at(i, 'name'), him = this.see(p, [SEAT.wall[0], 1.6, SEAT.wall[2]]), you = this.see(p, w.child); put(p, him, 1 - during(t, story + 0.5, name - 0.1, 0.15)); put(p, you, during(t, story + 0.5, name - 0.1, 0.15)); const bow = during(t, hello + 0.45, hello + 1.25, 0.25); add(p, { lean: 0.7 * bow, nod: 0.3 * bow }); const hi = during(t, story + 0.55, story + 1.9, 0.2); p.wave = hi; p.wavy = t * 15; p.up += 0.5 * hi; p.glad = Math.max(hi, during(t, name + 0.6, name + 2.2, 0.2)); p.paws = during(t, name + 0.5, name + 1.9, 0.2) * (0.75 + 0.25 * Math.sin(t * 20)); p.calm = 1 - Math.max(hi, bow); return p; }
  squirrel_hot(i, t, w) { const p = sit(this.wallSeat), sun = this.at(i, 'sun'), ground = this.at(i, 'ground'), dry = this.at(i, 'dry'); put(p, this.see(p, w.child)); const up = during(t, sun - 0.3, sun + 0.9, 0.18); put(p, { turn: 0.8, nod: -0.5 }, up); const wipe = during(t, sun + 0.9, ground + 0.1, 0.2); p.wave = wipe * (0.86 + 0.14 * Math.sin(t * 8)); p.wavy = 0; add(p, { nod: 0.25 * wipe, lean: 0.12 * after(t, sun + 1, 0.8) }); put(p, this.see(p, [0.14, 0.6, -1.4]), during(t, ground + 0.1, dry + 1.6, 0.16)); p.calm = 1 - Math.max(up, wipe); return p; }
  /** It watches from the wall, runs after him to the foot of the tap, and watches again. */
  squirrel_thirsty(i, t, w) { const y = this.way(i), p = sit(this.wallSeat), from = y.drop + 0.45, wait = () => { const him = this.crow_thirsty(i, t, w), look = this.see(p, [him.x, him.y + 0.95, him.z]); put(p, look); p.paws = during(t, this.at(i, 'thirsty') - 0.1, y.off1, 0.2); p.up += 0.7 * during(t, y.off1 + 0.45, from - 0.1, 0.3); const duck = during(t, y.off1 - 0.46, y.off1 + 0.45, 0.2); p.up -= 0.9 * duck; p.x -= 0.2 * duck; p.lean += 0.25 * duck; p.ears += duck; return p; }; // it ducks away from his wings
    const him = this.crow_thirsty(i, t, w), by = this.tapSeat, there = Math.max(from + 2.5, y.trough + 0.1); return over(t, from, 0.42, wait, () => this.run(t, from, there, [[-1.2, 0.572, -1.44], [-1.38, 0.3, -1.86], [-1.45, 0.02, -2.3], [-1.0, 0.02, -2.75], [-0.4, 0.02, -2.85], by], w, (p) => { put(p, { yaw: 0.75 }, smooth((t - there) / 0.2)); put(p, this.see({ ...p, yaw: 0.75 }, [him.x, him.y + 0.8, him.z]), smooth((t - there) / 0.3)); p.up += 0.5 * during(t, y.peck, y.peck + 1.2, 0.2); })); }
  run(t, from, to, way, w, last = null) {
    // One soft line through the places, run with one speed that swells and dies away, in small bounds.
    const line = this.lines.get(way.join()) ?? this.line(way), k = clamp01((t - from) / (to - from)), at = 0.25 * k + 0.75 * smooth(k), hops = Math.max(2, Math.round(line.long / 0.55)), f = (at * hops) % 1, up = 0.5 - 0.5 * Math.cos(f * TAU), spot = (q) => { let i = 0; const l = clamp01(q) * line.long; while (i < line.far.length - 2 && line.far[i + 1] < l) i += 1; const e = clamp01((l - line.far[i]) / Math.max(1e-5, line.far[i + 1] - line.far[i])); return line.pts[i].map((v, d) => mix(v, line.pts[i + 1][d], e)); }, [x, y, z] = spot(at), a = spot(at - 0.04), b = spot(at + 0.04);
    const p = sit({ x, y: y + 0.07 * up * Math.min(1, 6 * at, 6 * (1 - at)), z, yaw: Math.atan2(b[0] - a[0], b[2] - a[2]) }), going = Math.min(smooth((t - from + 0.1) / 0.2), 1 - smooth((t - to) / 0.28)); p.lean = 1.25 * going; p.side = 1 - 0.85 * going; p.squash = 0.35 * going * (1 - up); p.up = -0.2 * going; p.flick = 0.7 * going * Math.sin(f * TAU); if (t > to && last) last(p); void w; return p; }
  /** The line of a run, with how far each of its points is from the start. Kept, for it is asked for sixty times a second. */
  line(way) { const pts = [], far = [0], n = way.length - 1, low = Math.min(...way.map((q) => q[1])); for (let i = 0; i <= n * 12; i += 1) { const q = along(way, i / 12); q[1] = Math.max(low, q[1]); pts.push(q); if (i) far.push(far[i - 1] + Math.hypot(...q.map((v, d) => v - pts[i - 1][d]))); } const line = { pts, far, long: far.at(-1) }; if (this.lines.size > 40) this.lines.clear(); this.lines.set(way.join(), line); return line; }
  squirrel_pot(i, t, w) {
    // Round behind the trough and the pot to the old wall: from there one can look in.
    const { off, land } = this.come(i), from = off + 0.35, long = 1.75, seat = this.nearSeat; const wait = () => { const [x, y, z] = this.tapSeat, p = sit({ x, y, z, yaw: 0.75 }), him = this.crow_pot(i, t, w); put(p, this.see(p, [him.x, him.y + 0.8, him.z])); p.up += 0.4 * during(t, this.at(i, 'saw') + 0.3, from, 0.2); return p; }, run = () => this.run(t, from, from + long, [this.tapSeat, [0.8, 0.02, -3.15], [1.7, 0.02, -3.2], [2.7, 0.02, -3.1], [3.5, 0.03, -2.98], [seat.x, seat.y, seat.z]], w), there = () => { const p = sit(seat), joy = during(t, land + 1.7, land + 3.4, 0.2); put(p, this.see(p, [SEAT.pot[0], 1.5, SEAT.pot[2]]), 1 - joy); put(p, this.see(p, w.child), joy); p.paws = joy * (0.7 + 0.3 * Math.sin(t * 20)); p.glad = joy; p.up += 0.8 * during(t, land - 0.2, land + 1.6, 0.25) + 0.3 * joy; p.y += 0.05 * joy * Math.abs(Math.sin(t * 9)); return p; };
    return t < from + long - 0.1 ? over(t, from, 0.22, wait, run) : over(t, from + long - 0.1, 0.34, run, there);
  }
  squirrel_low(i, t, w) { const p = sit(this.nearSeat), low = this.at(i, 'low'), reach = this.at(i, 'reach'), look = this.see(p, [SEAT.pot[0], 0.7, SEAT.pot[2]]); put(p, look); const lean = during(t, low, reach + 0.3, 0.4), fright = during(t, reach + 0.35, reach + 1.6, 0.15), sad = after(t, reach + 2.0, 0.3); add(p, { lean: 0.42 * lean, up: 0.6 * lean + 0.5 * fright, ears: fright }); p.paws = fright; p.flick += fright * Math.sin(t * 22); put(p, this.see(p, w.child), sad); add(p, { nod: 0.2 * sad, tilt: 0.3 * sad }); p.calm = 1 - fright; return p; }
  /** Its place on the old wall, and its place on the rim of the pot. */
  get ledgeSeat() { return { x: 4.3, y: SEAT.ledge[1] + 0.004, z: SEAT.ledge[2] + 0.03, yaw: -0.62 }; }
  get rimSeat() { return { x: SEAT.pot[0] - 0.235, y: SEAT.pot[1] + 0.912, z: SEAT.pot[2] - 0.195, yaw: 0.62 }; }
  /** Beside him on the old wall it thinks as he thinks, a little later. */
  squirrel_think(i, t, w) {
    const m = this.thinks(i), b = this.ledgeSeat, a = this.nearSeat, from = 0.12, to = 0.95, wait = () => { const p = sit(a); return put(p, this.see(p, [SEAT.pot[0], 1.6, SEAT.pot[2]])); }, run = () => this.run(t, from, to, [[a.x, a.y, a.z], [4.0, b.y, a.z - 0.02], [b.x, b.y, b.z]], w);
    const there = () => { const p = sit(b), late = t - 0.32, you = this.see(p, w.child), him = this.see(p, [this.here.x + 0.4, 1.5, this.here.z]), heap = this.see(p, [2.95, 0.66, -2.3]); put(p, him); put(p, { ...you, nod: -0.3, tilt: 0.3 }, during(late, m.land + 0.4, m.b - 0.1, 0.2)); const itch = during(late, m.b - 0.05, m.b + 0.75, 0.16); p.wave = itch * 0.92; p.wavy = t * 34; add(p, { tilt: 0.34 * itch, nod: 0.12 * itch }); put(p, { ...you, nod: -0.3, tilt: -0.3 }, during(late, m.c, m.d - 0.2, 0.2)); put(p, heap, during(late, m.see, m.idea, 0.16)); const joy = during(late, m.idea, m.idea + 1.7, 0.16); put(p, you, joy); p.glad = joy; p.paws = joy * (0.75 + 0.25 * Math.sin(t * 20)); p.up += 0.7 * during(late, m.see, m.idea + 1.6, 0.2); p.y += 0.05 * joy * Math.abs(Math.sin(t * 9)); p.calm = 1 - Math.max(joy, itch); return p; };
    return t < to - 0.06 ? over(t, from, 0.16, wait, run) : over(t, to - 0.06, 0.3, run, there);
  }
  squirrel_plop(i, t, w) { const p = sit(this.ledgeSeat), pot = this.see(p, [SEAT.pot[0] + 0.1, 0.7, SEAT.pot[2]]); put(p, pot); p.up += 0.4; for (const [q, j] of w.jobs.entries()) { const s = t - j.plop, k = during(s, 0.05, q ? 0.8 : 1.4, 0.14); if (k <= 0) continue; put(p, this.see(p, w.child), k * 0.85); p.glad = Math.max(p.glad, k); p.paws = Math.max(p.paws, k * (0.75 + 0.25 * Math.sin(t * 20))); p.y += (q ? 0.05 : 0.1) * wave((s - 0.05) / 0.36); p.ears = during(s, 0, 0.3, 0.08); } p.calm = 0.5; return p; }
  /** When it rolls its own pebble to the heap in step 8, and is back. */
  rolls(i) { const from = this.at(i, 'slowly') - 0.1; return { from, to: from + 1.25, back: from + 2.5 }; }
  squirrel_up(i, t, w) {
    const r = this.rolls(i), b = this.ledgeSeat, near = [HEAP_X + 0.52, b.y, -2.37], seat = () => this.squirrel_plop(i, t, w), away = [[b.x, b.y, b.z], [4.0, b.y, -2.4], [3.7, b.y, -2.385], near], go = () => { const p = this.run(t, r.from, r.to, away, w); p.y -= 0.05 * during(t, r.from + 0.2, r.to, 0.1); p.paws = 0.7; put(p, { nod: 0.35, glad: after(t, r.to, 0.2) }, after(t, r.to - 0.2, 0.2)); return p; }, home = () => this.run(t, r.to + 0.35, r.back, [near, [3.75, b.y, -2.38], [b.x, b.y, b.z]], w, (p) => put(p, { yaw: b.yaw }, smooth((t - r.back) / 0.25)));
    if (t < r.from + 0.2) return over(t, r.from, 0.2, seat, go); if (t < r.to + 0.55) return over(t, r.to + 0.35, 0.2, go, home); return over(t, r.back + 0.05, 0.3, home, seat);
  }
  /** It comes over the wall behind him and leaps to the rim: water for it too. */
  squirrel_drink(i, t, w) {
    const top = this.at(i, 'top'), from = 0.3, to = Math.max(1.9, top + 0.6), b = this.ledgeSeat, r = this.rimSeat, wait = () => { const p = sit(b); return put(p, this.see(p, [SEAT.pot[0], 0.9, SEAT.pot[2]])); }, run = () => this.run(t, from, to, [[b.x, b.y, b.z], [3.6, b.y, -2.66], [3.05, b.y, -2.68], [2.72, b.y + 0.2, -2.62], [r.x, r.y, r.z]], w);
    const there = () => { const p = sit(r), sips = this.sips(i).map((s) => s + 0.6); put(p, this.see(p, w.child)); for (const s of sips) { const k = during(t, s - 0.25, s + 0.5, 0.22), up = during(t, s + 0.4, s + 1.0, 0.16); put(p, { turn: 0.25, nod: 0.75, tilt: 0 }, k); add(p, { lean: 1.05 * k, nod: 0.05 * k * Math.sin(t * 26) }); put(p, { turn: -0.2, nod: -0.1 }, up); p.glad = Math.max(p.glad, up); p.paws = Math.max(p.paws, 0.8 * up); } p.calm = 0.5; return p; };
    return t < to - 0.06 ? over(t, from, 0.2, wait, run) : over(t, to - 0.06, 0.3, run, there);
  }
  squirrel_happy(i, t, w) {
    const { from, to } = this.round(i), b = this.ledgeSeat, r = this.rimSeat, go = from + 1.5, end = go + 1.7, him = (p) => { const c = this.crow_happy(i, t, w); return this.see(p, [c.x, c.y + 0.7, c.z]); }, rim = () => { const p = sit(r), joy = Math.max(during(t, this.at(i, 'happy') - 0.1, this.at(i, 'caw1'), 0.15), during(t, this.at(i, 'caw2') + 0.2, from + 0.4, 0.15)); put(p, him(p)); put(p, this.see(p, w.child), joy); p.glad = joy; p.paws = joy * (0.75 + 0.25 * Math.sin(t * 20)); const boo = Math.max(...['caw1', 'caw2'].map((n) => during(t, this.at(i, n), this.at(i, n) + 0.4, 0.1))); p.ears = boo; p.up += 0.5 * boo + 0.5 * during(t, from + 0.3, go, 0.2); p.calm = 1 - Math.max(joy, boo); return p; };
    const run = () => this.run(t, go, end, [[r.x, r.y, r.z], [2.72, b.y + 0.2, -2.6], [3.05, b.y, -2.6], [3.6, b.y, -2.5], [b.x, b.y, b.z]], w), there = () => { const p = sit(b); put(p, him(p)); p.up += 0.6 * (1 - after(t, to, 0.3)); const joy = during(t, to + 0.3, to + 2.2, 0.2); put(p, this.see(p, w.child), joy); p.glad = joy; p.paws = joy * (0.75 + 0.25 * Math.sin(t * 20)); p.y += 0.05 * joy * Math.abs(Math.sin(t * 9)); return p; };
    return t < end - 0.06 ? over(t, go, 0.2, rim, run) : over(t, end - 0.06, 0.3, run, there);
  }
  squirrel_never(i, t, w) { const p = sit(this.ledgeSeat), think = this.at(i, 'think'), never = this.at(i, 'never'), g = this.gives(i), you = this.see(p, w.child), him = this.see(p, [this.here.x - 0.2, 1.3, this.here.z + 0.2]); put(p, you); put(p, { ...you, nod: -0.25, tilt: -0.3 }, during(t, think, never - 0.15, 0.2)); const proud = during(t, never, this.at(i, 'will') + 0.4, 0.2); p.up += 0.9 * proud; p.wave = proud; p.wavy = t * 14; p.glad = proud; put(p, him, during(t, g.pick - 0.2, g.lay + 0.4, 0.2)); const joy = during(t, g.lay + 0.45, g.lay + 2.4, 0.2); p.glad = Math.max(p.glad, joy); p.paws = joy * (0.75 + 0.25 * Math.sin(t * 20)); p.calm = 1 - Math.max(joy, proud); return p; }

  /* ------------------------------------------------------------ the view */

  /**
   * Where the set stands on a flat screen: [aside, up, nearer]. It goes with him, slowly. Each place
   * also names the lowest thing that must be seen (its height and its z). `bar`: how far below the
   * middle the caption begins, as a slope; if that thing would be under the caption, the set stands a
   * little higher, and if that is not enough, further back.
   */
  seat(i, t) { const s = this.plan.steps[i], ask = s.game?.right !== undefined ? after(t, (s.yours[this.lang] ?? s.yours.en) - 0.35, 1.2) : 0, seen = this.stand(i, t); return ask ? blend(seen, this.asking(i), ask) : seen; }
  /** Further back, everybody moved to the right: the left half is free for the cards. */
  asking(i) { const { act } = this.plan.steps[i], [x, z, low, deep] = act === 'thirsty' ? [-0.68, 0, 0.26, -1.2]   : [act === 'low' ? -1.44 : act === 'drink' ? -1.68 : -1.84, 0.02, 0.12, -1.66], d = 0.22 - deep - z; return [x, Math.max(0, 1.26 - this.bar * d - low), z]; }
  stand(i, t) {
    const act = this.plan.steps[i].act, wall = [0.5, -1.36], foot = [0.06, -2.5], basin = [0.06, -2.36], pot = [0.12, -1.66], rock = [0.26, -1.2], place = (list) => { const [x, , z, y, deep] = keys(t, list), d = 0.22 - deep - z, need = Math.max(0, 1.26 - this.bar * d - y), most = act === 'pot' || i < 3 ? 0.46 : 1.2, up = most * (1 - Math.exp(-need / most)); return [x, Math.min(need, up), z - Math.max(0, need - up) / this.bar]; };
    if (act === 'hello') return place([[0, [0.5, 0, 0.2, ...wall]], [3.2, [0.5, 0, 0.34, ...wall]]]); if (act === 'hot') return place([[0, [0.5, 0, 0.34, ...wall]], [this.at(i, 'dry') + 1.5, [0.44, 0, 0.36, ...wall]]]);
    if (act === 'thirsty') { const y = this.way(i); return place([[y.off1 - 0.95, [0.44, 0, 0.36, ...wall]], [y.off1 + 0.05, [0.24, 0, 0.32, ...wall]], [y.tap + 0.1, [0.1, 0, 0.98, ...foot]], [y.off2 - 0.2, [0.06, 0, 1.1, ...foot]], [y.trough + 0.2, [-0.42, 0, 1.16, ...basin]], [y.off3 - 0.2, [-0.46, 0, 1.24, ...basin]], [y.stone + 0.1, [-0.9, 0, 0.04, ...rock]], [y.stone + 2.0, [-0.98, 0, 0.1, ...rock]]]); }
    if (act === 'pot') { const { off, land } = this.come(i); return place([[off - 0.2, [-0.98, 0, 0.1, ...rock]], [land + 0.25, [-1.82, 0, 0.12, ...pot]], [land + 2, [-1.9, 0, 0.2, ...pot]]]); } const near = [-1.95, 0, 0.56, ...pot]; if (act === 'low') return place([[0, [-1.9, 0, 0.2, ...pot]], [this.at(i, 'low') + 0.7, near]]); const work = [-2.62, 0, 0.74, ...pot], close = [-2.6, 0, 1.0, ...pot]; if (act === 'think') { const m = this.thinks(i); return place([[m.off - 0.2, near], [m.land + 0.1, [-2.72, 0, 0.6, ...pot]], [m.d - 0.5, [-2.72, 0, 0.62, ...pot]], [m.see + 0.5, [-2.72, 0, 0.94, ...pot]]]); }
    if (act === 'plop') return place([[0, work], [this.at(i, 'picked') + 0.2, work], [this.at(i, 'plop') - 0.2, close], [this.at(i, 'third') + 1.2, close], [this.at(i, 'third') + 3.0, work]]); const rim = [-2.44, 0, 0.74, ...pot]; if (act === 'drink') { const s = this.sips(i); return place([[0, work], [s[0] - 0.7, rim], [s[2] + 0.4, rim]]); }
    if (act === 'happy') { const r = this.round(i), wide = [-2.7, 0, 0.12, ...pot]; return place([[r.from - 0.4, rim], [r.from + 0.9, wide], [r.to - 0.9, wide], [r.to + 0.5, work]]); } return place([[0, work]]);
  }
  /** Where the written word stands: further out where he flies about, and on a wide low screen, which has the room. In a headset nearer to the middle, for its lens is round. */
  wordAt(i, soft = false) { if (soft) return [...({ hello: [-1.46, 2.74], thirsty: [-1.54, 2.86], pot: [-1.78, 2.86], low: [-1.74, 2.84], happy: [-1.55, 2.86], never: [-1.45, 2.74] }[this.plan.steps[i].act] ?? [-1.55, 2.78]), -3.08]; const wide = clamp01((0.56 - this.bar) / 0.04) * 0.2; return [({ hello: -1.77, hot: -1.77, thirsty: -2.4, low: -2.24 }[this.plan.steps[i].act] ?? -2.1) - wide, 3.1, -3.08]; }
  /** Where it stands in a headset: one calm place for each step (two in the long one, and slowly from one to the other), never up or down. */
  softly(i, t = 0) { if (this.plan.steps[i].act === 'thirsty') { const y = this.way(i); return [mix(-0.3, -0.86, smooth((t - y.off3 + 0.4) / 1.9)), 0, 0]; } return { hello: [0.2, 0, 0.05], hot: [0.2, 0, 0.05], pot: [-1.2, 0, 0], happy: [-2.45, 0, 0.1], low: [-1.62, 0, 0.1] }[this.plan.steps[i].act] ?? [-2.1, 0, 0.1]; }
}
