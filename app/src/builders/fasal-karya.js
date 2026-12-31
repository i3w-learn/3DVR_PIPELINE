/**
 * What happens in the farm yard of "The Little Red Hen", step by step (7 to 13: fasal-phasal.js): for every second of a step
 * how the hen stands, where her hoe is, what the cat, the dog and the duck are doing, how her field
 * looks, how high the gate stands, what hour it is and how near we are. Everything is a sum of the
 * second, so a pause holds all still and Back and Next show the same; and all of it is made of
 * numbers, so that one step can be mixed out of the last one (fasal.js).
 *
 * The seconds are those of the spoken words (tools/build/hen-times.json), language by language. An
 * act that a word names is seen with its doer: she draws back, touches it on the word, the thing
 * answers, then the others do.
 *
 * Registers nothing.
 */
import { BIRD, CAT, DOG } from './fasal-dost.js';
import { handOf, stand } from './fasal-murgi.js';
import { PLANTS, plant } from './fasal-gehu.js';
import { COT } from './fasal-ghar.js';
import { NONE } from './fasal-roti.js';
import { BED, SEAT, TAU, after, arc, bed, blend, clamp, clamp01, deck, during, land, mix, smooth, track, wave } from './fasal-stuff.js';

/* ----------------------------------------------------------- small helps -- */

/** The way from one direction to another, the short way round. */
export const near = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** Which way she stands to be seen as a hen, from the side and a little from before, when she is at (x, z) and the yard at `view`; her head then turns to us. */
export const aside = ([x, z], [close, left], off) => Math.atan2(-left - x, 0.22 - close - z) + off;
/** Her head and her eyes turned to the child, `k` how far. */
export const looks = (k) => ({ turn: -0.6 * k, eyeX: -0.22 * k });
/** How she walks along `keys` [second, x, z, yaw]: where she is, and how far she has gone in all. */
export function walk(t, keys) {
  let gone = 0; for (let i = 0; i < keys.length - 1; i += 1) { const a = keys[i], b = keys[i + 1], long = Math.hypot(b[1] - a[1], b[2] - a[2]) + 0.16 * Math.abs(near(a[3], b[3]) - a[3]); if (t < b[0]) { const k = smooth((t - a[0]) / Math.max(1e-6, b[0] - a[0])); return { x: mix(a[1], b[1], k), z: mix(a[2], b[2], k), yaw: mix(a[3], near(a[3], b[3]), k), gone: gone + long * k }; } gone += long; }
  const [, x, z, yaw] = keys.at(-1); return { x, z, yaw, gone };
}
const STRIDE = 0.42;
/** Her feet and her nodding while she walks. */
export function gait(t, keys) {
  const w = walk(t, keys), /* looked at over a quarter of a second, so that her feet never start or stop with a jerk */ v = (walk(t + 0.13, keys).gone - walk(t - 0.13, keys).gone) / 0.26, k = smooth(v / 0.6), a = (w.gone / STRIDE) * TAU, foot = (o) => { const p = ((a + (o > 0 ? 0 : Math.PI)) % TAU + TAU) % TAU / TAU, stands = p < 0.5, q = stands ? p * 2 : (p - 0.5) * 2; return [o * 0.105, stands ? 0 : 0.085 * k * Math.sin(Math.PI * q), 0.02 + k * STRIDE * 0.42 * (stands ? 0.5 - q : smooth(q) - 0.5), stands ? 0 : k * Math.sin(Math.PI * q) * 0.9]; };
  return { x: w.x, z: w.z, yaw: w.yaw, y: land(w.x, w.z), footL: foot(1), footR: foot(-1), up: -0.055 + 0.022 * k * Math.abs(Math.sin(a)), roll: 0.045 * k * Math.sin(a), neck: 0.13 * k * Math.sin(a * 2), pitch: 0.12 + 0.05 * k, tail: { up: 0.05 * k * Math.sin(a * 2), fan: 0.3, side: 0.08 * k * Math.sin(a) } };
}
/** Adds one set of numbers to another. */
export const plus = (a, b) => { for (const [k, v] of Object.entries(b)) if (typeof v === 'number') a[k] = (a[k] ?? 0) + v; else if (Array.isArray(v)) a[k] = v.map((n, i) => (a[k]?.[i] ?? 0) + n); else a[k] = plus({ ...a[k] }, v); return a; };
/** A wing that is a hand: where, and which way its fingers look. */
export const wing = (at, aim, { hold, palm: turned, seen, ...more } = {}) => ({ open: 1, at, ...handOf(aim, hold, turned, seen), grip: 0.1, spread: 0.1, fan: 0.7, out: 1, ...more });
/** The open palm, its inside up and a little to us, with the grains on it. */
export const palm = (at, aim, more = {}) => wing(at, aim, { hold: [1, 0, 0], palm: Math.PI + 0.55, grip: 0.18, fan: 0.6, ...more });
export const fold = (o) => ({ open: 0, at: [o * 0.3, 0.6, 0.2], ...handOf([0, -0.3, 1]), grip: 0, spread: 0, fan: 0.35, out: 1 });
/** How far a wing has done something: mixes two ways of holding it. */
export const to = (a, b, k) => (k <= 0 ? a : k >= 1 ? b : blend(a, b, k));

/** The palm held out before her with the grains; the knot of her scarf, where she keeps them. */
const OFFER = palm([-0.17, 0.7, 0.53], [0.05, 0.12, 1]), SCARF = { at: [-0.02, 0.86, 0.44], aim: [0.5, 0.35, -0.25], more: { hold: [0.6, -0.6, 0.4], grip: 0.5 } };

/* ------------------------------------------------------------ the friends -- */

/** Where each of them has its place, and which way it lies there. */
const HOME = {
  cat: { x: SEAT.cot[0] + 0.06, z: SEAT.cot[1] + 0.06, y: deck() + COT.high + 0.03, yaw: -1.22, size: 1.14 },
  dog: { x: SEAT.dog[0] + 0.02, z: SEAT.dog[1], y: land(...SEAT.dog), yaw: -0.94, size: 0.92 },
  duck: { x: SEAT.tub[0] + 0.02, z: SEAT.tub[1], y: land(...SEAT.tub) + 0.115, yaw: -0.95, size: 0.86 },
};
export const cat = (how = CAT.lie(1)) => ({ ...how, ...HOME.cat }), dog = (how = DOG.lie()) => ({ ...how, ...HOME.dog }), duck = (how = BIRD.swim()) => ({ ...how, ...HOME.duck });
/** Their heads and eyes to the child, `k` how far. */
export const toUs = (k) => ({ cat: { turn: 0.85 * k, tilt: -0.05 * k, eyeX: 0.05 * k }, dog: { turn: 0.62 * k, tilt: -0.04 * k, eyeX: 0.05 * k }, duck: { turn: 0.34 * k } });
/** A front paw that waves: `k` how far it is up, `s` where it swings. */
export const paw = (p, i, k, at, s = 0) => { const a = p.paws[i], b = [at[0] + 0.07 * s, at[1], at[2], at[3] ?? 0.4, at[4] ?? 0, at[5] ?? 0, -0.35 * s + (at[6] ?? 0), at[7] ?? 1]; p.paws[i] = blend(a, b, k); };

/* -------------------------------------------------------------- the story -- */

export const HOUR = { dawn: 0, noon: 1, high: 2, glow: 3, gold: 4, warm: 5, evening: 6, night: 7, morning: 8 };
export const HOURLY = Object.keys(HOUR);
/** Where the hoe stands when nobody has it: its blade in the earth behind her. */
const PLANTED = { at: [-2.24, land(-2.24, -3.3) + 0.55, -3.3], up: [-0.1, 1, -0.06], face: [0.6, 0, 1], size: 1, l: 0.12, r: 0 };
/** The place from which she digs, sows and waters: between the water and her field. */
export const WORK = [-1.85, -2.95];
/** In a headset the yard comes to the child: where the child's eye is in it, step by step, so that she stands before it and is large. */
export const eye = (x, z) => [0.22 - z, -x];
const EYES = { asks: eye(-0.25, -0.63), works: eye(-1.0, -1.2) };
/** How near we are, and how far to the side, when she asks; when she works in her field. */
const ASKING = [0.8, -0.3, 0.3], WORKING = [1.12, 0.22, 0.17];
/** How she stands in each place so that we see her well. */
export const SIDE = { hello: aside(SEAT.hello, [0.6, 0], 0.88), grains: aside([-0.74, -2.5], [0.88, 0.08], 0.88), ask: aside(SEAT.ask, ASKING, 0.8), work: aside(WORK, WORKING, 0.8) };
/** The left end of each row, where her blade goes in. */
const ENDS = [0, 1, 2].map((r) => bed([0.06, 0.06, 0.03][r], BED.rows[r]));
/** The order she works in: from the far row to the near one. */
export const ORDER = [2, 1, 0];
/** The spots a grain is dropped on. */
export const SEEDS = 7;
export const seed = (r, i) => { const p = plant(r, Math.round((i / (SEEDS - 1)) * (PLANTS - 1)), [0, 0, 0]); p[1] += 0.0; return p; };
export const bare = () => ({ rows: [0, 1, 2].map(() => ({ cut: 0, shut: 0, wet: 0 })), reach: 0, full: 1, pop: [-0.3, -0.3, -0.3], tall: 0, gold: -1, cut: -1, laid: -1, shade: 0 });
export const sown = () => ({ ...bare(), rows: [0, 1, 2].map(() => ({ cut: 1, shut: 1, wet: 0 })) });

export class Story {
  /** `sec(v)`: the second of a word in the language that is heard; `asked(i)`: what the child has asked for in step i. */
  constructor(plan, sec, asked) { Object.assign(this, { plan, sec, asked }); }
  at(i, t) { const step = this.plan.steps[i], T = Object.fromEntries(Object.entries(step.at).map(([k, v]) => [k, this.sec(v)])); T.end = this.sec(step.clip); T.long = step.length; /* from when it is the child's turn: by then all is done */ T.turn = step.game ? this.sec(step.game.yours) : step.length; return this[step.act].call(this, t, T, i); }
  /** `seat`: how the set stands to a child in a headset, [nearer, to the right]: she is in the middle of the lens and large, and when she goes far to the left it glides after her, slowly and less than half a metre a step. */
  base() { return { seat: EYES.asks, cat: cat(), dog: dog(), duck: duck(), field: bare(), gate: 0, hour: HOUR.dawn, view: [0.6, 0.4, 0.12], hoe: { ...structuredClone(PLANTED), size: 0 }, held: [0, 0], palm: 0, great: 0, leaf: 0.15, props: NONE(), fire: 0, smoke: 0, angle: -2.6 }; }

  /** 1. She hurries out of the house, waves to us, shows us her yard, and says her name with a hop. */
  hello(t, T) {
    const s = this.base(), h = SEAT.hello, us = SIDE.hello, g = gait(t, [[-0.75, -1.95, -4.3, 0.5], [0.05, -1.72, -3.2, 0.7], [0.5, -1.25, -2.4, 0.95], [1.15, ...h, us], [T.story + 0.05, ...h, us], [T.story + 0.5, ...h, us + 0.2], [T.name - 0.7, ...h, us + 0.2], [T.name - 0.2, ...h, us]]), hi = during(t, T.hello - 0.25, T.story - 0.05, 0.3), show = during(t, T.story, T.name - 0.5, 0.4), name = after(t, T.name - 0.4, 0.35), far = during(t, T.story, T.name - 1.0, 0.35), W = Math.sin(t * 11);
    const p = stand({ ...g }); p.y += 0.2 * arc((t - T.name) / 0.42) + 0.08 * arc((t - T.name - 0.5) / 0.34) + 0.26 * arc((t - 0.08) / 0.44); p.up += -0.05 * wave((t - T.name + 0.16) / 0.22) - 0.05 * wave((t - T.name - 0.4) / 0.2);
    p.L = to(fold(1), wing([0.4 + 0.04 * W, 0.98, 0.3], [0.45 + 0.45 * W, 1, 0.2], { hold: [1, 0, -0.2], fan: 1, spread: 0.75 }), hi); p.L = to(p.L, wing([0.46, 0.84, 0.3], [0.8, 0.22, 0.7], { hold: [0, 0.4, -1], fan: 1, spread: 0.7 }), show); p.R = to(fold(-1), wing([-0.06, 0.74, 0.44], [0.7, 0.3, 0.3], { fan: 0.6 }), name * (1 - after(t, T.name + 1.9, 0.5)));
    plus(p, looks(1 - far)); plus(p, { turn: 0.25 * far, nod: -0.05 * hi, tilt: 0.1 * Math.sin(t * 3) * hi + 0.16 * during(t, T.name + 2.0, T.long + 1, 0.4), beak: 0.6 * hi * Math.max(0, Math.sin(t * 13)) + 0.5 * name * Math.max(0, Math.sin(t * 12)) * (1 - after(t, T.name + 1.0, 0.2)), glad: during(t, T.name + 0.1, T.name + 1.5, 0.14), ruffle: 0.35 * during(t, T.name, T.name + 0.9, 0.2) });
    s.hen = p; this.lazy(s, t, T.story); s.view = track(t, [[0, [0.7, 0.3, 0.2]], [1.5, [0.46, -0.06, 0.15]], [T.name - 0.3, [0.46, -0.08, 0.15]], [T.name + 0.9, [0.62, -0.1, 0.24]]]); return s;
  }

  /** The three wave from where they lie: a paw, a paw and a tail, a wing. */
  lazy(s, t, at) {
    const { cat: c, dog: d, duck: b } = s, k = during(t, at + 0.1, at + 1.9, 0.3), w = Math.sin((t - at) * 8), k2 = during(t, at + 0.45, at + 2.3, 0.3), w2 = Math.sin((t - at) * 7), k3 = during(t, at + 0.8, at + 2.7, 0.3), w3 = Math.sin((t - at) * 9), us = toUs(1); plus(c, us.cat); plus(d, us.dog); plus(b, us.duck);
    paw(c, 0, k, [0.2, 0.36, 0.42, 0.5], w); plus(c, { tilt: 0.1 * k, nod: -0.05 * k, glad: k }); paw(d, 0, k2, [0.24, 0.42, 0.5, 0.5], w2); plus(d, { tilt: -0.12 * k2 }); d.jaw = 0.5 * k2; d.tail.wave += 1.2 * k2; plus(b, { tilt: 0.14 * k3, glad: k3 }); b.L = { out: k3, up: 0.6 + 0.35 * w3 }; b.beak = 0.5 * k3 * Math.max(0, w3);
  }

  /** 2. She pecks in the yard; golden grains look out of the earth, one by one; she lifts them on her wing for us. */
  grains(t, T) {
    const s = this.base(), /* in some languages the wheat is named before the grains: she lifts them when both are said */ L = Math.max(T.wheat, T.grains + 0.25), at = [-0.74, -2.5], g = gait(t, [[0, ...at, 0.95], [L - 0.35, ...at, 0.95], [L + 0.25, ...at, SIDE.grains]]), p = stand({ ...g }), taps = [T.hen - 0.35, T.hen + 0.35, T.peck, T.peck + 0.5, T.peck + 0.95], down = Math.max(0.45 * after(t, 0.2, 0.5) * (1 - after(t, T.found - 0.3, 0.3)), ...taps.map((a) => track(t, [[a - 0.3, 0], [a, 1], [a + 0.09, 0.96], [a + 0.32, 0]]))), sees = after(t, T.found - 0.15, 0.25), scoop = during(t, Math.min(T.grains, T.wheat + 0.45) - 0.1, L + 0.1, 0.35) * (1 - after(t, L - 0.2, 0.3)), lift = after(t, L - 0.25, 0.45), bent = sees * (1 - lift);
    plus(p, looks(lift)); plus(p, { pitch: 0.98 * down + 0.42 * bent + 0.16 * scoop, up: -0.09 * down - 0.05 * bent - 0.04 * scoop, chest: 0.24 * down + 0.12 * bent, neck: 0.3 * down, nod: 0.95 * down + 0.6 * bent, tail: { up: 0.25 * down, fan: 0, side: 0 }, tilt: 0.22 * during(t, T.found, L - 0.2, 0.3), beak: 0.25 * during(t, T.found, T.found + 0.7, 0.15) + 0.5 * lift * Math.max(0, Math.sin(t * 12)) * (1 - after(t, L + 0.9, 0.2)), long: 0.12 * during(t, T.found, T.found + 0.6, 0.12), glad: during(t, L + 0.15, L + 1.5, 0.15), ruffle: 0.3 * during(t, T.found, T.found + 0.5, 0.12) });
    p.R = to(fold(-1), palm([-0.12, 0.2, 0.62], [0.05, -0.35, 1]), after(t, L - 0.75, 0.35)); p.R = to(p.R, OFFER, lift); s.palm = lift; s.found = T.found; s.lifts = L - 0.2; s.hen = p; plus(s.cat, { nod: 0.12 }); s.view = track(t, [[0, [0.86, 0.02, 0.42]], [T.found - 0.3, [0.98, -0.04, 0.5]], [L - 0.4, [1.0, -0.04, 0.5]], [L + 0.5, [0.94, 0.0, 0.34]], [T.turn - 0.3, [0.94, 0.0, 0.34]], [T.turn + 0.7, [0.92, -0.13, 0.34]]]); return s;
  }

  /** The hoe stands on the ground at her far side, a little before her. */
  staff(p, k = 1) { const c = Math.cos(p.yaw), n = Math.sin(p.yaw), f = mix(-0.05, 0.46, k), l = mix(0.16, 0.24, k); return { at: [p.x + l * c + f * n, p.y + 0.6 + 0.03 * Math.sin(Math.PI * k), p.z - l * n + f * c], up: [0.1 * n * k, 1, 0.1 * c * k], face: [n, 0, c], size: k > 0.02 ? 1 : 0, l: 0.12, r: 0 }; }

  /** 3. The hoe in one wing, a palm of grain in the other: "who will help me?" The cat turns on her back, the dog hides his nose, the duck dives. */
  plant(t, T) {
    const s = this.base(), here = SEAT.ask, us = SIDE.ask, p = stand(gait(t, [[0, -0.8, -2.46, 1.1], [0.75, ...here, us], [T.asked - 0.1, ...here, us], [T.asked + 0.4, ...here, us + 0.1], [T.duck + 1.9, ...here, us + 0.1], [T.duck + 2.5, ...here, us]])), says = during(t, T.ask - 0.1, T.asked - 0.1, 0.12), begs = during(t, T.ask - 0.15, T.duck + 1.7, 0.4), look = track(t, [[T.asked, [0, 0]], [T.asked + 0.4, [0.2, -0.08]], [T.dog - 0.45, [0.2, -0.08]], [T.dog - 0.15, [0.12, 0.08]], [T.duck - 0.45, [0.12, 0.08]], [T.duck - 0.15, [0.02, 0.14]], [T.duck + 1.8, [0.02, 0.14]], [T.duck + 2.3, [0, 0]]]), them = during(t, T.asked, T.duck + 2.3, 0.4), shrug = during(t, T.duck + 2.4, T.duck + 3.7, 0.3), sad = during(t, T.cat + 0.5, T.duck + 2.6, 0.5);
    s.hoe = this.staff(p, after(t, 0.1, 0.6)); s.held = [after(t, 0.2, 0.4), 0]; s.grasp = { L: { along: 0.12, aim: [0.1, 0.05, 1] }, R: { along: 0, aim: [0, 0, 1] } };
    p.R = to(OFFER, palm([-0.24 + 0.03 * Math.sin(t * 3), 0.7, 0.54], [-0.05, 0.14, 1]), begs); s.palm = 1; p.R = to(p.R, palm([-0.46, 0.76, 0.3], [-0.75, 0.2, 0.65]), shrug); plus(p, looks(1 - them)); plus(p, { turn: look[0], nod: look[1], beak: 0.6 * says * Math.max(0, Math.sin(t * 13)), tilt: 0.12 * says * Math.sin(t * 2.6) + 0.14 * shrug, sad: 0.5 * sad, up: 0.025 * shrug - 0.02 * sad, long: 0.06 * during(t, T.cat - 0.4, T.cat + 0.3, 0.2) });
    for (const [n, at] of [['cat', T.cat], ['dog', T.dog], ['duck', T.duck]]) this.no[n](s, t - at, T); s.view = this.visits(t, T, [0.8, -0.26, 0.4]); s.hen = p; return s;
  }

  /** While they answer, we go softly nearer to the one that speaks, and back to her when all have. */
  visits(t, T, home) { const [n, a, u] = home, V3 = { cat: [n + 0.34, a - 0.32, u + 0.02], dog: [n + 0.27, a - 0.34, u + 0.06], duck: [n + 0.25, a - 0.1, u + 0.06] }; return track(t, [[0, home], [T.cat - 1.0, home], [T.cat + 0.1, V3.cat], [Math.max(T.cat + 0.12, T.dog - 0.75), V3.cat], [T.dog + 0.15, V3.dog], [Math.max(T.dog + 0.17, T.duck - 0.75), V3.dog], [T.duck + 0.15, V3.duck], [T.duck + 1.35, V3.duck], [T.duck + 2.4, home]]); }

  /** The three ways to say no, `t` seconds after it is said. First they look and shake their heads; then each shows how much it means it. */
  no = {
    /** The cat rolls over, belly to the sun, all paws loose; and is asleep. */
    cat: (s, t) => { const up = during(t, -0.4, 1.1, 0.25), sh = Math.sin(t * 9) * during(t, 0, 1.0, 0.12), over = after(t, 0.9, 0.75), on = after(t, 3.2, 0.9), us = toUs(1).cat; let c = blend(cat(CAT.lie(1)), cat(CAT.side(1)), over); if (on > 0) c = blend(c, cat(CAT.sleep(1)), on); plus(c, { turn: us.turn * (1 - over) + 0.45 * sh, tilt: us.tilt * (1 - over), neck: -0.12 * up, jaw: 0.75 * during(t, 0.02, 0.8, 0.1) * (0.5 + 0.5 * Math.sin(t * 14)) }); c.up += 0.05 * wave(over) + 0.05 * wave(on); const k = over * (1 - on); c.paws.forEach((q, i) => { q[1] += (0.02 * Math.sin(t * 1.7 + i) + 0.035 * Math.sin(t * 11 + i * 2) * (1 - after(t, 2.2, 0.8))) * k; }); c.glad = after(t, 1.2, 0.25) * (1 - on); c.sleep = on; c.tail.wave = 0.4 * k; s.cat = c; },
    /** The dog shakes his ears, lies down again and draws a paw over his nose. */
    dog: (s, t) => { const up = during(t, -0.4, 1.0, 0.25), sh = Math.sin(t * 7.5) * during(t, 0, 1.0, 0.12), k = after(t, 0.95, 0.5), us = toUs(1).dog, d = blend(dog(DOG.lie()), dog(DOG.hide()), k); plus(d, { turn: us.turn * mix(1, 0.75, k) + 0.4 * sh, tilt: us.tilt, neck: -0.1 * up, jaw: 0.8 * during(t, 0.02, 0.85, 0.1) * (0.5 + 0.5 * Math.sin(t * 13)) }); d.flop = [0.7 * sh, 0.7 * sh]; d.sleep = after(t, 1.2, 0.25); s.dog = d; },
    /** The duck shakes her head, turns her tail to us and dives. */
    duck: (s, t) => { const sh = Math.sin(t * 8.5) * during(t, 0, 0.95, 0.12), turn = after(t, 0.85, 0.4) * (1 - after(t, 4.6, 0.7)), dive = during(t, 1.15, 4.4, 0.4), b = blend(duck(BIRD.swim()), duck(BIRD.dive()), dive); plus(b, { turn: toUs(1).duck.turn * (1 - dive) + 0.6 * sh, long: 0.5 * during(t, -0.3, 1.0, 0.2), beak: 0.9 * during(t, 0.02, 0.8, 0.1) * (0.5 + 0.5 * Math.sin(t * 15)), yaw: 2.0 * turn }); b.y += 0.12 * dive; const q = Math.sin(t * 9) * 0.06; b.feet.forEach((f, i) => { f[2] += (i ? -q : q) * dive; }); b.tail.side = 0.45 * Math.sin(t * 13) * dive; s.splash = t - 1.32; s.surfaces = t - 4.3; s.duck = b; },
  };

  /** Where the three are when they have said no: resting, `t` seconds of the step. */
  rests(s, t) { s.cat = cat(CAT.sleep(1)); s.dog = dog(DOG.hide()); s.duck = duck(BIRD.swim()); plus(s.cat, { turn: 0.55 }); plus(s.dog, { turn: 0.46, sleep: 1 }); plus(s.duck, { turn: 0.3 + 0.25 * Math.sin(t * 0.5) }); s.dog.sleep = 1; }

  /** Which row is sown when: at the spoken words, or when the child asks for it. */
  sows(i, T) { const from = Math.min(T.put, T.row), gap = Math.max(0.85, (T.end - from - 0.7) / 2.4), own = this.asked(i) ?? {}; return ORDER.map((r, n) => ({ r, at: Math.min(from + n * Math.min(1.05, gap), own[`row${r}`] ?? Infinity) })); }
  digs(T) { return ORDER.map((r, n) => ({ r, at: T.did - 1.28 + n * 0.66 })); }

  /** 4. "Then I will do it myself." Over the water, three strokes of the hoe, and grain by grain, row by row, into the earth. */
  sow(t, T, i) {
    const s = this.base(), a = SEAT.ask, us = SIDE.work, jump = T.self + 0.55, digs = this.digs(T), sows = this.sows(i, T), first = Math.min(...sows.map((q) => q.at)), last = Math.max(...sows.map((q) => q.at)), done = Math.max(last + 1.3, T.end + 0.1), aimAt = (r) => mix(Math.atan2(ENDS[r][0] - WORK[0], ENDS[r][2] - WORK[1]), 1.35, 0.12);
    const keys = [[0, ...a, SIDE.ask], [jump, ...a, SIDE.ask], [jump + 0.62, ...WORK, 1.5]]; digs.forEach(({ r, at }) => keys.push([at - 0.26, ...WORK, aimAt(r)], [at + 0.1, ...WORK, aimAt(r)])); keys.push([Math.max(digs[2].at + 0.4, first - 0.5), ...WORK, 1.3], [done, ...WORK, 1.3], [done + 0.4, ...WORK, us]);
    const p = stand(gait(t, keys)), over = clamp01((t - jump - 0.02) / 0.6), will = during(t, T.self - 0.1, jump, 0.2), ours = Math.max(1 - after(t, jump - 0.1, 0.3), after(t, done, 0.4)); p.y = mix(land(...a), land(...WORK), smooth(over)) + 0.5 * arc(over); { const k = smooth(over / 0.3) * (1 - smooth((over - 0.7) / 0.3)); p.footL = blend(p.footL, [0.105, 0.03, 0.1, 0.5], k); p.footR = blend(p.footR, [-0.105, 0.02, -0.06, 0.6], k); } p.up += -0.08 * wave((t - jump + 0.2) / 0.3) - 0.07 * wave((t - jump - 0.6) / 0.24);
    // The hoe: it comes with her, goes up, comes down, three times; then she stands it in the earth behind her.
    const carry = this.staff(p); let hoe = carry, both = 0, bend = 0; s.dig = [];
    digs.forEach(({ r, at }, n) => { const e = ENDS[r], h = [e[0] - WORK[0], 0, e[2] - WORK[1]], l = Math.hypot(h[0], h[2]); h[0] /= l; h[2] /= l; /* her far hand holds the top before her breast, her near hand further down, where we see it; the blade goes up before her and comes down in an arc */ const pose = (f, y, to) => { const c = [WORK[0] + h[0] * f - h[2] * 0.13, p.y + y, WORK[1] + h[2] * f + h[0] * 0.13]; /* the rows lie higher and lower: her hands are as high as the handle is long */ if (to) c[1] = clamp(to[1] + Math.sqrt(Math.max(0.01, 0.49 - (c[0] - to[0]) ** 2 - (c[2] - to[2]) ** 2)), p.y + 0.56, p.y + 0.8); const up = to ? [c[0] - to[0], c[1] - to[1], c[2] - to[2]] : /* the near row lies towards us: there the blade goes up more to the side, clear of her face */ [-h[0] * (r ? 0.62 : 0.9), r ? -0.78 : -0.12, -h[2] * (r ? 0.62 : 0.9)], long = Math.hypot(...up), l = to ? long - 0.6 : 0.12; return { at: up.map((v, q) => c[q] - (v / long) * l), up: up.map((v) => v / long), face: [-h[0], to ? 0 : 0.6, -h[2]], size: 1, l, r: l - 0.23 }; }, far = 0.6 * Math.max(0, l - 0.8), raised = pose(0.42, 0.66, null), down = pose(0.38 + far, 0, [e[0], e[1] - 0.01, e[2]]), drawn = pose(0.34 + far, 0, [e[0] - h[0] * 0.09, e[1], e[2] - h[2] * 0.09]), from = n ? hoe : carry; hoe = track(t, [[at - (n ? 0.42 : 0.6), from], [at - 0.2, raised], [at - 0.12, raised], [at, down], [at + 0.08, down], [at + 0.2, drawn]]); if (t > at - 0.42) bend = Math.max(bend, track(t, [[at - 0.42, 0], [at - 0.14, 0], [at, 1], [at + 0.12, 0.95], [at + 0.3, 0.35], [at + 0.5, 0]])); s.dig.push({ at, e, t: t - at }); });
    both = during(t, digs[0].at - 0.74, digs[2].at + 0.45, 0.42); const put = after(t, digs[2].at + 0.35, 0.4), away = after(t, digs[2].at + 0.75, 0.55); s.hoe = put > 0 ? blend(hoe, PLANTED, put) : hoe; s.held = [1 - away, both]; s.grasp = { L: { along: s.hoe.l, aim: blend([0.1, 0.05, 1], [-1, -0.1, 0.35], both) }, R: { along: s.hoe.r, aim: [1, -0.1, 0.35], fan: 0.1 } };
    plus(p, looks(ours)); plus(p, { pitch: 0.42 * bend, up: -0.05 * bend, chest: 0.12 * bend, nod: 0.25 * bend + 0.2 * both, beak: 0.6 * during(t, T.self, jump, 0.1) * Math.max(0, Math.sin(t * 13)), tilt: -0.1 * will, long: 0.12 * will, ruffle: 0.25 * will });
    // The grains: she tucks them into her scarf; from there she takes them, a wingful for each row, and throws.
    const tuck = wing(SCARF.at, SCARF.aim, SCARF.more), glad = during(t, done, T.long + 3, 0.4) * (1 - after(t, done + 2.2, 0.5)), W = Math.sin(t * 13); p.R = to(palm([-0.46, 0.76, 0.3], [-0.75, 0.2, 0.65]), OFFER, after(t, 0.05, 0.3)); p.R = to(p.R, tuck, after(t, jump - 0.28, 0.25)); p.R = to(p.R, fold(-1), after(t, jump + 0.2, 0.3)); s.palm = 1 - after(t, jump - 0.05, 0.12); p.L = fold(1);
    for (const { at } of sows) { const k = t - at; if (k < -0.6 || k > 0.75) continue; const v = track(k, [[-0.6, [0, 0, 0]], [-0.36, [1, 0, 0]], [-0.28, [1, 0, 0]], [-0.1, [1, 1, 0]], [0.12, [1, 1, 1]], [0.42, [1, 1, 1]], [0.75, [0, 0, 1]]]), h = blend(tuck, blend(wing([-0.44, 0.84, 0.16], [-0.6, 0.1, 0.4], { grip: 0.6 }), wing([-0.12, 0.8, 0.52], [0.1, 0.05, 1], { hold: [1, 0, 0], grip: 0, fan: 1 }), v[2]), v[1]); p.R = to(p.R, h, v[0]); plus(p, { chest: 0.12 * v[0], nod: 0.2 * v[0], roll: 0.05 * (v[2] - 0.5) * v[0], pitch: 0.12 * v[2] * v[0] }); }
    p.L = to(p.L, wing([0.42, 0.84 + 0.1 * W, 0.2], [0.8, 0.5 + 0.5 * W, 0.3], { hold: [0, 0.3, -1], seen: [-0.3, 1, -0.3], fan: 1, spread: 0.7 }), glad); plus(p, { glad: during(t, done + 0.2, done + 1.4, 0.15), nod: -0.05 * glad });
    for (const { r, at } of digs) s.field.rows[r].cut = clamp01((t - at) / 0.62); for (const { r, at } of sows) s.field.rows[r].shut = smooth((t - at - 0.85) / 0.75); s.sows = sows; s.hen = p; this.rests(s, t);
    s.view = track(t, [[0, [0.8, -0.26, 0.4]], [jump - 0.1, [0.86, -0.2, 0.36]], [jump + 0.95, [1.06, 0.2, 0.2]], [done, [1.08, 0.18, 0.19]], [T.long, WORKING]]); s.seat = EYES.works; return s;
  }

  /** 5. She lifts the gate; the water runs down to her rows, the earth drinks, and the green looks out. */
  water(t, T, i) {
    const s = this.base(), own = this.asked(i) ?? {}, lift = Math.min(Math.min(T.let, T.water), own.gate ?? Infinity), runs = Math.max(lift + 0.12, T.ran - 0.75), g0 = SEAT.gate, by = WORK, yaw = Math.atan2(g0[0] - by[0], g0[1] - by[1]);
    const p = stand(gait(t, [[-0.6, ...WORK, SIDE.work], [Math.max(0.1, lift - 0.4), ...by, yaw], [T.ran + 0.1, ...by, yaw], [T.ran + 0.8, ...WORK, 1.2], [T.shoots + 0.7, ...WORK, 1.2], [T.shoots + 1.2, ...WORK, SIDE.work]])), up = after(t, lift - 0.02, 0.3), bend = during(t, -0.3, lift + 0.34, 0.3) * (1 - 0.6 * up), hold = 1 - after(t, T.ran + 0.1, 0.4), peer = during(t, T.soon - 0.2, T.shoots + 0.5, 0.35), joy = after(t, T.shoots + 0.75, 0.3), hop = arc((t - T.shoots - 0.8) / 0.4) * 0.17 + arc((t - T.shoots - 1.3) / 0.34) * 0.09;
    s.gate = up * (1 + 0.12 * wave((t - lift - 0.2) / 0.4)); const grip = [g0[0], land(...g0) - 0.03 + 0.49 + 0.2 * s.gate, g0[1]]; s.grip = grip; s.pulls = hold; p.y += hop; plus(p, { pitch: 0.5 * bend + 0.32 * peer, up: -0.12 * bend - 0.06 * peer, chest: 0.12 * bend, nod: 0.45 * bend + 0.38 * peer + 0.2 * during(t, lift, T.soon, 0.4), glad: during(t, T.shoots + 0.85, T.shoots + 2.3, 0.15), tilt: 0.14 * Math.sin(t * 2.2) * peer, long: 0.1 * peer, beak: 0.6 * joy * Math.max(0, Math.sin(t * 12)) * (1 - after(t, T.shoots + 2.0, 0.3)), ruffle: 0.3 * during(t, T.shoots + 0.7, T.shoots + 1.5, 0.2) });
    s.hoe = structuredClone(PLANTED); plus(p, looks(joy)); const W = Math.sin(t * 15), clap = joy * (1 - after(t, T.shoots + 2.4, 0.5)); p.L = to(p.L, wing([0.5, 0.8 + 0.13 * W, 0.12], [0.9, 0.35 + 0.6 * W, 0.1], { hold: [0, 0.3, -1], seen: [-0.3, 1, -0.3], fan: 1, spread: 0.8 }), clap); p.R = to(p.R, wing([-0.46, 0.66 + 0.12 * W, -0.02], [-0.8, -0.1 + 0.5 * W, -0.2], { hold: [0, 0.3, -1], seen: [-0.3, 1, -0.3], fan: 1, spread: 0.9 }), clap); p.R = to(p.R, wing([-0.2, 0.7, 0.5], [0.05, -0.2, 1], { hold: [0.3, 1, 0], fan: 0.8, spread: 0.2 }), during(t, T.ran + 0.4, T.soon + 0.1, 0.4));
    const f = s.field = sown(); f.reach = t < runs ? 0 : track(t, [[runs, 0], [mix(runs, T.soon, 0.5), 2.0], [T.soon + 0.1, 4.0], [T.soon + 0.8, 4.6]]); f.rows.forEach((r, n) => { r.wet = after(t, T.soon - 0.8 + 0.2 * n, 1.4); }); f.full = 1 - 0.75 * after(t, T.soon + 0.2, 2.2); f.pop = [0, 1, 2].map((r) => track(t, [[T.shoots - 0.2 + 0.4 * r, -0.3], [T.shoots + 0.9 + 0.4 * r, 1.3]]));
    s.runs = runs; s.shoots = T.shoots; s.hour = HOUR.noon; s.hen = p; this.rests(s, t); { const k = during(t, T.ran + 0.4, T.soon - 0.3, 0.4); s.duck.long = 0.5 * k; s.duck.turn = -0.6 * k; s.duck.nod = 0.1 * k; } s.view = track(t, [[0, WORKING], [0.8, [1.06, 0.36, 0.22]], [T.ran, [1.06, 0.36, 0.22]], [T.soon + 0.2, [1.16, 0.18, 0.24]], [T.soon + 2.6, [1.14, 0.2, 0.22]], [T.turn - 0.2, [0.88, 0.06, 0.24]]]); s.seat = EYES.works; return s;
  }

  /** 6. Sun and clouds run over her field; the wheat climbs over her head, sways, and turns to gold from left to right; she goes in among it. */
  grow(t, T) {
    const s = this.base(), us = SIDE.work, into = [-1.06, -2.93], go = T.gold + 1.0, p = stand(gait(t, [[0, ...WORK, us], [T.sun + 0.3, ...WORK, 1.15], [go, ...WORK, 1.15], [go + 1.3, ...into, 0.95], [T.long, ...into, 0.9]])), high = track(t, [[T.grew - 0.35, 0], [T.grew + 0.7, 0.42], [T.tall + 0.1, 0.72], [T.tall + 0.9, 1]]), wow = during(t, T.tall - 0.2, T.gold + 0.1, 0.3), in1 = after(t, go + 0.9, 0.5), sees = after(t, T.sun + 0.1, 0.4) * (1 - after(t, go + 1.5, 0.5)), W = Math.sin(t * 2.4);
    plus(p, looks(Math.max(1 - after(t, T.sun, 0.4), after(t, go + 1.6, 0.5)))); plus(p, { turn: 0.1 * sees, nod: sees * mix(0.42, -0.42, high), long: 0.3 * wow, up: 0.03 * wow, tilt: 0.12 * Math.sin(t * 2) * sees, beak: 0.6 * wow * (0.5 + 0.5 * Math.sin(t * 5)) + 0.5 * in1 * Math.max(0, Math.sin(t * 12)) * (1 - after(t, go + 2.6, 0.3)), glad: during(t, go + 1.8, T.long + 3, 0.2) * (1 - after(t, go + 3.4, 0.3)), ruffle: 0.35 * during(t, T.tall, T.tall + 0.7, 0.15), wide: 0.8 * wow }); p.y += 0.14 * arc((t - T.tall - 0.1) / 0.4);
    // Wings up for joy when it stands over her; then the far one strokes along the ears.
    const joy = (o) => wing([0.46 * o, 0.98 + 0.05 * Math.sin(t * 12), 0.16], [0.7 * o, 0.9, 0.2], { hold: [0, 0.3, -1], seen: [-0.3 * o, 1, -0.3], fan: 1, spread: 0.7 }); p.L = to(fold(1), joy(1), wow); p.R = to(fold(-1), joy(-1), wow); p.L = to(p.L, wing([0.3, 1.0 + 0.04 * W, 0.42], [0.5 + 0.3 * W, 0.25, 1], { hold: [1, 0, -0.2], fan: 0.9, spread: 0.3 }), in1); p.R = to(p.R, wing([-0.2, 0.72 + 0.03 * W, 0.46], [0.2, 0.2 + 0.2 * W, 1], { hold: [1, 0, 0], fan: 0.9, spread: 0.2 }), in1);
    s.hoe = structuredClone(PLANTED); s.field = { ...sown(), reach: 4.6, full: 0.25 * (1 - after(t, 0, 1.5)), pop: [1.3, 1.3, 1.3], tall: high, gold: track(t, [[T.gold - 0.25, -0.2], [T.gold + 1.9, 1.5]]) }; s.field.rows.forEach((r) => { r.wet = mix(1, 0.25, after(t, 0.5, 3)); }); s.great = after(t, T.gold - 0.1, 2.2);
    // Days run by: clouds fly, their shade runs over the yard, the sun climbs, and sinks behind the wheat.
    s.hour = track(t, [[0, HOUR.noon], [T.sun + 0.6, HOUR.high], [T.gold - 0.4, HOUR.high], [T.gold + 1.7, HOUR.glow]]); const days = T.gold + 0.6 - T.sun; s.rush = 26 * smooth((t - T.sun) / days); s.veil = [0.3, 0.52, 0.74].reduce((v, k) => Math.max(v, wave((t - T.sun - days * (k - 0.09)) / (days * 0.2))), 0);
    s.hen = p; this.rests(s, t); s.duck.turn += 0.3 * wow; s.view = track(t, [[0, [0.88, 0.06, 0.24]], [T.grew, [0.96, 0.3, 0.2]], [T.tall + 0.6, [1.3, 1.2, 0.08]], [go, [1.34, 1.26, 0.07]], [go + 1.8, [1.46, 1.32, 0.06]]]); s.seat = EYES.works; return s;
  }
}
