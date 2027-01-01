/**
 * Harvest and bread: steps 7 to 13 of "The Little Red Hen" (what came before is in fasal-karya.js,
 * whose `Story` takes these acts over). Three times still the three say "Not I", each time in another
 * way, and each time they grow a little more curious: with one eye when she cuts, with both when the
 * flour falls, with a long neck when the bread smells; and then they come running.
 *
 * All seconds come from the spoken words, and how much time is left after the last of them: in some
 * languages little. Nothing here is a second of its own in the lesson.
 *
 * Registers nothing.
 */
import { BIRD, CAT, DOG, dig, go, waddle } from './fasal-dost.js';
import { stand } from './fasal-murgi.js';
import { MOUTH, OUT, pegAt } from './fasal-ghar.js';
import { NONE, SHEAVES, TABLE, TOP, loaf, onTable, SCORE } from './fasal-roti.js';
import { HOUR, SIDE, aside, bare, eye, cat, dog, duck, fold, gait, looks, palm, paw, plus, sown, to, toUs, walk, wing } from './fasal-karya.js';
import { BED, SEAT, TAU, after, arc, blend, clamp, clamp01, deck, during, land, mix, smooth, track, wave } from './fasal-stuff.js';

/** How the stone of the mill stands when nobody turns it: its peg out of the way, on the far side. */
const STILL = -2.6;
const nods = (t, fast = 13) => Math.max(0, Math.sin(t * fast));
/** From her own places (x to her left, z before her) to the yard's. */
const world = (p, [x, y, z]) => { const c = Math.cos(p.yaw), n = Math.sin(p.yaw); return [p.x + x * c + z * n, p.y + y, p.z - x * n + z * c]; }, course = (p, [x, y, z]) => { const c = Math.cos(p.yaw), n = Math.sin(p.yaw); return [x * c + z * n, y, -x * n + z * c]; };
/** Stubble where the wheat stood. */
const stubble = () => ({ ...sown(), reach: 4.6, full: 0, pop: [1.3, 1.3, 1.3], tall: 0, gold: -1, cut: 1.4, laid: 1.4 });
const near = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** Where she cuts, grinds, bakes, and is the host; and how she stands there. */
const REAP = [-1.18, -2.42], MILL = [-1.79, -1.93], CORNER = [-1.32, -2.06], BAKE = [-1.585, -2.275], FRONT = [-1.32, -2.16], HOST = [-1.16, -2.2], SOWS = [-1.22, -2.44];
const REAPS = aside(REAP, [0.8, 0.05], 0.82), MILLS = -1.0, CORNERS = aside(CORNER, [0.5, 0.62], 0.8), BAKES = -1.25, HOSTS = aside(HOST, [0.4, -0.26], 0.86), FRONTS = aside(FRONT, [0.14, 0.7], 0.8);
/** In a headset: where the child's eye is in the yard while she cuts, grinds, bakes, and is the host. */
const EYES = { cuts: eye(-0.62, -0.53), grinds: eye(-1.65, -0.67), bakes: eye(-1.41, -0.92), table: eye(-0.2, -0.55), field: eye(-0.3, -0.73) };
/** How far the bread shovel is drawn when the bread lies before the mouth; and where it rests, deep in the oven, when she does not need it. */
const DRAWN = 0.5, REST = -0.2;
/** Where the three sit round the bread, and where their plates lie; the fourth is hers. */
const GUESTS = { duck: [0.44, -2.16, -1.02], cat: [1.39, -2.27, -1.0], dog: [2.22, -2.39, -0.98] }, PLATES = [[0.03, -1.9], [0.85, -1.96], [1.6, -2.04], [-0.86, -1.86]];
const SIZE = { cat: 1.14, dog: 0.93, duck: 0.86 };
/** On its feet along `keys` [second, x, z, yaw]. */
function roam(kind, t, keys) {
  const w = walk(t, keys), /* looked at over a fifth of a second: no paw starts or stops with a jerk */ v = (walk(t + 0.11, keys).gone - walk(t - 0.11, keys).gone) / 0.22, size = SIZE[kind], k = clamp01(v / (kind === 'duck' ? 1.0 : 1.7)), p = kind === 'duck' ? waddle(w.gone / size, k) : go(kind, w.gone / size, k); return { ...p, x: w.x, z: w.z, y: land(w.x, w.z), yaw: w.yaw, size };
}
const at = (kind, how, [x, z, yaw]) => ({ ...how, x, z, y: land(x, z), yaw, size: SIZE[kind] });
/** Speaking: the mouth goes, the head lifts, "no" from side to side. */
const no = (t, fast = 8.5) => Math.sin(t * fast) * during(t, 0, 0.95, 0.12), says = (t) => during(t, 0.02, 0.85, 0.1) * (0.5 + 0.5 * Math.sin(t * 14));

export const LATER = {
  /** Beginning of these steps: evening light or morning light, no hoe, the props all away. */
  later(hour) { return { ...this.base(), angle: STILL, hour, field: stubble(), great: 1 }; },
  /** She asks: at the spoken words her beak goes, her eyes go from one to the next, then she shrugs. */
  asking(p, t, T, away = 0) {
    const talk = during(t, T.ask - 0.1, T.cat - 0.55, 0.12), them = during(t, T.ask + 0.5, T.duck + 1.5, 0.4), look = track(t, [[T.cat - 0.4, [0.12, -0.02]], [T.cat, [0.16, -0.1]], [T.dog - 0.45, [0.16, -0.1]], [T.dog - 0.1, [0.1, 0.08]], [T.duck - 0.45, [0.1, 0.08]], [T.duck - 0.1, [0, 0.12]]]), sad = during(t, T.cat + 0.5, T.duck + 1.6, 0.5);
    plus(p, looks((1 - them) * (1 - away))); plus(p, { turn: look[0] * them, nod: look[1] * them, beak: 0.6 * talk * nods(t), tilt: 0.12 * talk * Math.sin(t * 2.6), sad: 0.16 * sad, long: 0.08 * during(t, T.cat - 0.4, T.cat + 0.3, 0.2) }); return them;
  },
  /** Asleep again as before, before anybody has asked. */
  dozing(s, t, T) { this.rests(s, t); for (const n of ['cat', 'dog', 'duck']) { const k = after(t, T[n] - 0.75, 0.4), up = { cat: cat(CAT.lie(1)), dog: dog(DOG.lie()), duck: duck(BIRD.swim()) }[n], us = toUs(1)[n]; s[n] = blend(s[n], up, k); s[n].turn = mix(s[n].turn, us.turn, k); } },

  /* ----------------------------------------------------------- 7. cut -- */

  /** One rolls up small and yawns, one turns on his back, one puts her beak on her breast; when the sickle sings, each opens one eye. */
  no2(s, t, T) {
    { const q = t - T.cat, k = after(q, 0.95, 0.8), c = q > -0.4 ? blend(s.cat, cat(CAT.sleep(1)), k) : s.cat, gape = during(q, 0.75, 1.75, 0.3); plus(c, { turn: 0.5 * no(q) - 0.3 * k * (1 - k), jaw: 0.75 * says(q) + 1.1 * gape, nod: -0.3 * gape, tilt: 0.15 * gape }); c.sleep = q > 0.6 ? after(q, 0.75, 0.3) : c.sleep * (1 - after(q, -0.75, 0.3)); s.cat = c; }
    { const q = t - T.dog, k = after(q, 0.9, 0.8), d = q > -0.4 ? blend(s.dog, dog(DOG.back()), k) : s.dog; plus(d, { turn: 0.42 * no(q, 7.5) * (1 - k), jaw: 0.8 * says(q) }); d.flop = [0.7 * no(q, 7.5), 0.7 * no(q, 7.5)]; d.sleep = q > 0.6 ? after(q, 1.2, 0.3) : d.sleep * (1 - after(q, -0.75, 0.3)); d.up += 0.05 * wave(k); d.x += 0.12 * k; if (k > 0) d.paws.forEach((p, i) => { p[1] += k * (0.02 * Math.sin(t * 1.9 + i) + 0.05 * Math.sin(t * 12 + i * 2) * during(q, 1.4, 2.4, 0.3)); }); s.dog = d; }
    { const q = t - T.duck, k = after(q, 0.95, 0.6), b = q > -0.4 ? blend(s.duck, duck(BIRD.sleep()), k) : s.duck; plus(b, { turn: 0.6 * no(q), beak: 0.9 * says(q), long: 0.5 * during(q, -0.3, 1.0, 0.2), tilt: 0.1 * k }); s.duck = b; }
  },
  /** The seconds of the three strokes: at the words, as much time as this language leaves; or when the child wants the next. */
  strokes(i, T) { const own = this.asked(i) ?? {}, first = T.so + 0.85, gap = clamp((T.turn - first - 1.1) / 3, 0.62, 1.05); let last = -Infinity; return [0, 1, 2].map((n) => { last = Math.max(last + 0.62, Math.min(first + n * gap, own[`cut${n}`] ?? Infinity)); return last; }); },
  /** "So the hen cut it herself": three strokes, three sheaves. */
  cut(t, T, i) {
    const s = this.later(HOUR.gold), cuts = this.strokes(i, T), xs = [-1.18, -0.74, -0.3], fronts = [-0.1, 0.38, 0.7, 1.25], done = cuts[2] + 0.75, keys = [[0, -0.92, -2.3, REAPS], [T.so, -0.92, -2.3, REAPS], [T.so + 0.45, ...REAP, 1.1]]; cuts.forEach((a, n) => { keys.push([a - 0.3, xs[n], -2.42, 1.42], [a + 0.12, xs[n], -2.42, 1.42]); }); keys.push([done, xs[2], -2.42, 1.3], [done + 0.4, xs[2], -2.42, aside([xs[2], -2.42], [0.8, 0.1], 0.7)]);
    const p = stand(gait(t, keys)), f = s.field = { ...stubble(), tall: 1, gold: 1.5, cut: -0.2, laid: -0.2 }, end = after(t, done, 0.4); this.dozing(s, t, T); this.no2(s, t, T); this.asking(p, t, T); plus(p, looks(end)); s.cuts = cuts; s.props = NONE();
    f.cut = cuts.reduce((v, a, n) => mix(v, fronts[n + 1], smooth((t - a + 0.06) / 0.34)), -0.2); f.laid = cuts.reduce((v, a, n) => mix(v, fronts[n + 1], after(t, a + 0.38, 0.22)), -0.2);
    // Her near wing has the sickle: held up while she asks; back, round, and home with each stroke; low at her side when all is cut.
    const HOLD = { h: [-0.3, 0.64, 0.46], up: [-0.1, 0.25, 1], face: [0, -1, 0.2] }, BACK = { h: [-0.46, 0.7, 0.34], up: [-0.55, 0.35, 0.75], face: [0.7, 0.2, 0.6] }, OVER = { h: [0.04, 0.5, 0.56], up: [0.35, 0.1, 0.9], face: [0.6, -0.75, -0.2] }, REST = { h: [-0.4, 0.56, 0.26], up: [-1, 0.12, 0.2], face: [0, 1, 0.1] }; let k = HOLD, bend = 0; cuts.forEach((a, n) => { k = track(t, [[a - (n ? 0.34 : 0.55), k], [a - 0.14, BACK], [a - 0.07, BACK], [a + 0.12, OVER], [a + 0.22, OVER], [a + 0.5, HOLD]]); bend = Math.max(bend, during(t, a - 0.12, a + 0.4, 0.16)); }); k = blend(k, REST, end);
    plus(p, { pitch: 0.24 * bend, chest: 0.1 * bend, up: -0.05 * bend, nod: 0.12 * bend + 0.1 * during(t, T.so, done, 0.4) }); const up = course(p, k.up), l = Math.hypot(...up); s.props.sickle = { at: world(p, k.h), up: up.map((v) => v / l), face: course(p, k.face), size: 0.84 }; s.hold = { at: s.props.sickle.at, axis: s.props.sickle.up, L: null, R: { along: -0.05, aim: course({ yaw: 0 }, [0.6, 0, 0.8]), k: 1 } }; { const over = smooth((k.h[0] + 0.32) / 0.34); s.hold.R.aim = [mix(0.3, 0.9, over), 0, mix(1, 0.4, over)]; }
    // Her far wing gathers what falls, and sets it up behind her: a straw goes round it.
    p.L = to(fold(1), palm([0.34, 0.74, 0.42], [0.5, 0.12, 1], { palm: Math.PI - 0.5 }), during(t, T.ask - 0.1, T.duck + 1.4, 0.4)); cuts.forEach((a, n) => { const q = t - a, g = clamp01((q - 0.36) / 0.62), e = smooth(g), [sx, sz] = SHEAVES[n], from = [xs[n] + 0.75, land(xs[n] + 0.75, -2.95), -2.92]; if (q > 0.3) s.props.sheaf[n] = { at: [mix(from[0], sx, e), mix(from[1], land(sx, sz) - 0.06, e) + 0.34 * arc(g), mix(from[2], sz, e)], lean: 1.25 * (1 - smooth(g * 1.15)) + 0.1 * Math.sin((q - 1.0) * 11) * Math.exp(-(q - 1.0) * 4) * (q > 1 ? 1 : 0), turn: n * 1.7 + 0.4, size: smooth((q - 0.3) / 0.16) }; p.L = to(p.L, wing([0.3, 0.72 + 0.1 * arc(g), 0.42 - 0.26 * e], [0.7, 0.05, 0.8 - 0.8 * e], { hold: [0, 1, 0.2], fan: 0.9, spread: 0.2 }), during(q, -0.2, 1.0, 0.22)); });
    const proud = during(t, done + 0.1, T.long + 3, 0.35) * (1 - after(t, done + 2.6, 0.5)); p.L = to(p.L, wing([0.2, 1.08, 0.34], [-0.75, 0.4, 0.2], { hold: [0, 1, 0.3], fan: 0.7 }), proud); plus(p, { glad: during(t, done + 0.5, done + 2.4, 0.2), tilt: 0.12 * proud, beak: 0.4 * proud * nods(t, 11) * (1 - after(t, done + 1.6, 0.3)) }); p.y += 0.12 * arc((t - done - 0.25) / 0.36);
    // One eye of each opens.
    { const a = cuts[0] + 0.4, shy = 1 - during(t, done + 0.5, done + 1.7, 0.12); s.cat.open = [after(t, a, 0.2) * shy, 0]; s.dog.open = [after(t, a + 0.35, 0.2) * shy, 0]; s.duck.sleep *= 1 - 0.75 * after(t, a + 0.7, 0.25) * shy; s.cat.eyeX = -0.3; s.dog.eyeX = -0.3; }
    s.hen = p; s.view = track(t, [[Math.max(T.duck + 2.4, T.so - 0.4), this.visits(t, T, [0.78, 0.02, 0.3])], [T.so + 0.9, [0.88, 0.16, 0.27]], [done, [0.86, 0.06, 0.27]], [done + 1.1, [0.76, 0.02, 0.28]]]); if (t < T.duck + 2.4) s.view = this.visits(t, T, [0.78, 0.02, 0.3]); /* slowly out of the wheat */ s.view = blend([1.44, 1.3, 0.06], s.view, after(t, 0, 2.4)); s.seat = EYES.cuts; return s;
  },

  /* --------------------------------------------------------- 8. grind -- */

  /** The cat looks away with her nose in the air, the dog draws a paw over his nose, the duck swims round and round. When it dusts white, both eyes look. */
  no3(s, t, T, look) {
    { const q = t - T.cat, k = after(q, 0.85, 0.5) * (1 - look[0]), c = s.cat; if (q > -0.5) { plus(c, { turn: 0.45 * no(q) - 1.15 * k, jaw: 0.75 * says(q), nod: -0.24 * k, neck: -0.12 * k }); c.glad = k * after(q, 1.0, 0.2); c.tail.wave = 1.3 * k; c.sleep = 0; } }
    { const q = t - T.dog, k = after(q, 0.9, 0.5) * (1 - look[1]), d = q > -0.4 ? blend(s.dog, dog(DOG.hide()), k) : s.dog; plus(d, { turn: 0.4 * no(q, 7.5), jaw: 0.8 * says(q) }); d.flop = [0.8 * no(q, 7.5), 0.8 * no(q, 7.5)]; if (q > -0.4) d.sleep = k; s.dog = d; }
    { const q = t - T.duck, k = after(q, 0.9, 2.2), b = s.duck; if (q > -0.4) { plus(b, { turn: 0.6 * no(q) + 0.3 * during(q, 0.9, 3.0, 0.4), beak: 0.9 * says(q), yaw: -TAU * k, nod: -0.16 * during(q, 0.9, 3.0, 0.3), roll: 0.1 * during(q, 1.0, 2.9, 0.4) }); const a = -TAU * k, r = 0.07 * during(q, 0.9, 3.1, 0.4); b.x += r * Math.sin(a); b.z += r * Math.cos(a); b.tail.side = 0.4 * Math.sin(t * 12) * during(q, 0.9, 3.0, 0.3); b.feet.forEach((f, i) => { f[2] += (i ? 1 : -1) * 0.05 * Math.sin(t * 13); }); } }
  },
  /** How far the upper stone has turned `q` seconds after she began to push: it is heavy; every push is felt. */
  turned(q) { if (q <= 0) return 0; const v = 2.7; return v * (q - 1.1 * (1 - Math.exp(-q / 1.1))) + 0.16 * Math.sin(q * v) * smooth(q); },
  /** "So the hen turned the chakki": she stands behind it, her face to us, and lays her weight on the peg, round and round; white flour runs over the spout into the basket. */
  grind(t, T) {
    const s = this.later(HOUR.warm), us = CORNERS, there = T.so + 0.8, end = Math.max(T.turn - 0.6, T.flour + 1.6), g = gait(t, [[0, ...CORNER, us], [T.so - 0.1, ...CORNER, us], [T.so + 0.35, -1.38, -2.08, -0.1], [there, ...MILL, MILLS]]), p = stand(g), look = [T.flour + 0.2, T.flour + 0.55, T.flour + 0.8].map((k) => after(t, k, 0.5)); this.dozing(s, t, T); this.no3(s, t, T, look); this.asking(p, t, T);
    const work = after(t, there - 0.15, 0.35), angle = STILL + this.turned(t - there - 0.15), peg = pegAt(angle), /* 1 when the peg is next to her, -1 when it is on the far side */ close = 0.8 * Math.cos(angle) + 0.6 * Math.sin(angle);
    p.R = to(fold(-1), palm([-0.17, 0.7, 0.53], [0.05, 0.12, 1]), 1 - after(t, T.so + 0.1, 0.3)); s.palm = 1 - after(t, T.so - 0.1, 0.2); p.L = to(p.L, palm([0.36, 0.8, 0.4], [0.7, 0.2, 0.7]), during(t, T.ask - 0.1, T.cat - 0.3, 0.3)); s.angle = angle; s.hold = work > 0 ? { at: peg, axis: [0, 1, 0], /* the long feathers of her wings are lifted off the stone */ L: { along: 0.0, aim: [-0.35, -0.12, 1], spread: 0.75, k: work }, R: { along: 0.05, aim: [0.35, -0.12, 1], spread: 0.75, k: work * 0.98 } } : null;
    plus(p, { fore: work * (0.125 - 0.12 * close), pitch: work * (0.18 - 0.17 * close), /* her breast stays over the stone, not on it */ up: 0.07 * work, chest: -0.05 * work, roll: work * 0.06 * Math.sin(angle), nod: 0.1 * work, turn: 0.4 * work }); const child = during(t, T.flour + 1.1, end + 9, 0.5), shake = during(t, T.flour + 2.3, T.flour + 3.0, 0.15); plus(p, { turn: 0.7 * child, eyeX: 0.2 * child, nod: -0.1 * child, glad: during(t, T.flour + 1.5, T.flour + 2.8, 0.2), beak: 0.45 * during(t, T.flour + 1.3, T.flour + 2.2, 0.2) * nods(t, 11), tilt: 0.12 * child * Math.sin(t * 1.6), ruffle: 0.7 * shake, shiver: 0.7 * shake }); p.dust = after(t, T.flour + 0.4, 1.2);
    s.props = NONE(); s.props.basket = after(t, 0, 0.5); s.props.flour = after(t, T.flour - 0.45, 4.2); s.mills = [there + 0.6, T.flour - 0.35]; s.shakes = t - T.flour - 2.4; for (const [n, k] of [['cat', 0], ['dog', 1], ['duck', 2]]) { const q = look[k]; if (!q) continue; const c = s[n]; c.sleep = Math.min(c.sleep, 1 - q); plus(c, { wide: 0.9 * q, neck: -0.14 * q, turn: (n === 'cat' ? -0.75 : n === 'dog' ? -0.5 : -0.25) * q }); if (n === 'duck') c.long += 0.5 * q; }
    s.hen = p; const home = [0.44, 0.64, 0.36], work0 = [-0.1, 1.45, 0.35]; s.view = t < T.duck + 2.4 && t < T.so ? this.visits(t, T, home) : track(t, [[T.so - 0.1, this.visits(T.so - 0.1, T, home)], [there + 0.35, work0], /* while she asks, she and the mill stand a little further to the left, free of the cards */ [Math.max(there + 1, T.turn - 1.3), work0], [Math.max(there + 2, T.turn - 0.1), [-0.1, 1.2, 0.33]]]); s.seat = EYES.grinds; return s;
  },

  /* ---------------------------------------------------------- 9. bake -- */

  /** The cat stretches and lets herself fall, the dog snores, the duck dives; and then the smell comes. */
  no4(s, t, T, wakes) {
    { const q = t - T.cat, k = after(q, 1.25, 0.6), c = q > -0.4 ? blend(s.cat, cat(CAT.side(1)), k) : s.cat, long = during(q, 0.7, 1.5, 0.3); plus(c, { turn: 0.5 * no(q), jaw: 0.75 * says(q) + 0.5 * long, arch: -0.35 * long, nod: -0.25 * long }); if (q > -0.4) { c.paws[0][2] += 0.12 * long; c.paws[1][2] += 0.12 * long; c.glad = after(q, 0.7, 0.25); c.sleep = 0; } s.cat = c; }
    { const q = t - T.dog, k = after(q, 0.9, 0.45), d = q > -0.4 ? blend(s.dog, dog(DOG.sleep()), k) : s.dog, snore = after(q, 1.6, 0.4) * (0.5 + 0.5 * Math.sin((q - 1.6) * 3.4)); plus(d, { turn: 0.4 * no(q, 7.5), jaw: 0.8 * says(q) + 0.7 * snore }); d.flop = [0.8 * no(q, 7.5) + 0.25 * snore, 0.8 * no(q, 7.5) + 0.25 * snore]; if (q > -0.4) d.sleep = k; d.snore = snore; s.dog = d; }
    { const q = t - T.duck; if (q > -0.4) { const us = s.duck.turn; this.no.duck(s, q); void us; s.duck.sleep = 0; } }
    // Their noses: sniff, up goes the head, open go the eyes.
    const up = { cat: cat(CAT.lie(1)), dog: dog(DOG.lie()), duck: duck(BIRD.swim()) }; for (const n of ['duck', 'dog', 'cat']) { const q = t - wakes[n], k = after(q, 0, 0.7); if (k <= 0) continue; const sniff = Math.sin(q * 17) * during(q, 0.1, 1.5, 0.2), c = blend(s[n], up[n], k); c.sleep = s[n].sleep * (1 - after(q, 0.35, 0.3)); c.glad = Math.max(s[n].glad * (1 - after(q, 0.3, 0.25)), during(q, 1.5, 2.5, 0.2)); c.jaw = (c.jaw ?? 0) * (1 - k); plus(c, { neck: -0.24 * k, nod: -0.16 * k + 0.05 * sniff, wide: after(q, 0.4, 0.3), turn: 0.12 * k }); if (n === 'duck') c.long += 0.9 * k; else c.tail.wave += 1.2 * k; s[n] = c; }
  },
  /**
   * "So the hen baked the bread herself": she lays the white dough on the board of her long shovel, pushes it into the glow; it swells and browns;
   * she draws it out, brown, before our eyes, and its smell goes to three noses. She stands at the side: nothing is before the mouth.
   */
  bake(t, T) {
    const s = this.later(track(t, [[0, HOUR.warm], [T.duck, HOUR.evening - 0.2], [T.mmm, HOUR.evening]])), leave = T.so - 0.85, there = T.so - 0.15, lay = there + 0.05, push = lay + 1.1, out = Math.max(T.mmm - 0.35, push + 1.1), take = out + 1.5, front = take + 1.2, first = Math.min(T.mmm + 0.15, T.long - 4.2), wakes = { duck: first + 1.8, dog: first + 2.3, cat: first + 2.95 }, A = [-1.32, -2.08], us = aside(A, [0.44, 0.64], 0.8);
    const p = stand(gait(t, [[0, ...A, us], [leave, ...A, us], [there, ...BAKE, BAKES], [take + 0.35, ...BAKE, BAKES], [front, ...FRONT, FRONTS]])); this.dozing(s, t, T); this.no4(s, t, T, wakes); this.asking(p, t, T, after(t, leave, 0.4));
    // The dough in her wings: she pats it while she asks.
    const pat = Math.sin(t * 8), press = during(t, 0.2, leave + 0.1, 0.4) * Math.max(0, pat), onto = smooth((t - lay) / 0.35), away = smooth((t - take) / 0.4), held = 1 - onto * (1 - away), high = mix(0.6, 0.63, away), mid = [0, high + 0.012 * press, mix(0.5, 0.56, away)], hand = (o) => palm([o * mix(0.1, 0.15, away), high - mix(0.13, 0.035, away) + 0.24 * (1 - away) * (1 - press) * (o > 0 ? after(t, 0.2, 0.3) * (1 - after(t, leave, 0.3)) : 0), mix(0.4, 0.42, away)], [-0.12 * o, 0.12, 1], { palm: o > 0 ? Math.PI - 0.4 : Math.PI + 0.4, grip: 0.24, fan: 0.75 });
    p.L = to(fold(1), hand(1), held); p.R = to(fold(-1), hand(-1), held);
    // The shovel: its board before the mouth, then in the glow, then before the mouth again. Both wings are on the handle.
    const inn = smooth((t - push) / 0.42) * (1 - smooth((t - out) / 0.45)), draws = during(t, there - 0.22, take + 0.4, 0.38), drawn = mix(REST, DRAWN * (1 - inn), draws), far = 0.52 * (DRAWN - drawn), board = MOUTH.map((v, q) => v + OUT[q] * drawn), grips = during(t, lay + 0.3, take + 0.05, 0.25), first1 = during(t, leave - 0.05, take + 0.4, 0.5), jig = 0.012 * Math.sin(t * 7) * inn; s.props = NONE(); s.props.peel = { at: board, to: OUT, size: after(t, 0.1, 0.5) };
    s.hold = first1 > 0 ? { at: board, axis: OUT, R: { along: 0.87 + far + jig, aim: [0.75, -0.15, 0.7], fan: 0.3, k: first1 }, L: { along: 1.2 + far + jig, aim: [-0.3, -0.25, 1], fan: 0.3, k: grips, over: 1 } } : null; plus(p, { pitch: grips * (0.08 + 0.12 * inn), fore: grips * (0.02 + 0.05 * inn), chest: 0.06 * grips });
    const w = world(p, mid), rise = smooth((t - push - 0.45) / Math.max(0.5, out - push - 0.6)), lies = [board[0], board[1] + 0.012 + 0.06 * (1 - rise), board[2]], k = onto * (1 - away), up = 0.14 * arc(k); s.props.parts = loaf([0, 1, 2].map((q) => mix(w[q], lies[q], k) + (q === 1 ? up : 0)), { size: mix(0.86, 1, rise), turn: SCORE }); s.props.raw = (1 - rise) * (0.55 + 0.4 * press); s.props.baked = rise; s.props.puff = 0.28 * wave((t - push - 0.3) / Math.max(0.5, out - push)); s.bread = { hot: after(t, out, 0.3), at: s.props.parts[0].at.slice() }; s.props.heat = inn;
    s.fire = 0.6 + 0.6 * during(t, leave, take + 0.4, 0.4); s.smoke = 1; const wait = during(t, push + 0.45, out - 0.05, 0.2), proud = during(t, out + 0.4, take, 0.25), smell = during(t, front - 0.1, front + 1.7, 0.3); plus(p, { turn: 0.95 * wait + 0.95 * proud, eyeX: 0.15 * wait + 0.15 * proud, nod: 0.38 * smell, glad: Math.max(during(t, front, front + 1.6, 0.2), during(t, out + 0.55, take - 0.1, 0.2)), beak: 0.5 * wait * nods(t, 11) }); plus(p, looks(after(t, front + 1.5, 0.5))); p.y += 0.1 * arc((t - front - 0.1) / 0.36);
    s.props.scent = [track(t, [[first, 0], [first + 3.6, 1.22]]), track(t, [[first + 2.2, -0.4], [first + 6.5, 0.5]])]; s.hen = p; const home = [0.44, 0.64, 0.36], at0 = [1.17, 1.9, 0.07]; s.view = t < leave ? this.visits(t, T, home) : track(t, [[leave, this.visits(leave, T, home)], [there + 0.35, at0], [take - 0.25, at0], [take + 1.1, [0.14, 0.7, 0.34]]]); s.seat = track(t, [[0.8, EYES.grinds], [4.0, EYES.bakes]]); s.smells = first; return s;
  },

  /* ----------------------------------------------------------- 10. eat -- */

  /** "I will!" three times, and they come running. */
  eat(t, T) {
    const s = this.later(track(t, [[0, HOUR.evening], [T.long, HOUR.evening + 0.25]])), p = stand(gait(t, [[0, ...FRONT, FRONTS], [0.6, ...HOST, HOSTS]])), talk = during(t, T.ask - 0.1, T.cat - 0.6, 0.12), set0 = smooth((t - 0.15) / 0.55), them = during(t, T.ask + 0.8, T.come + 1.2, 0.4), run = T.come - 0.2, over = Math.min(run + 2.1, T.long - 0.6);
    plus(p, looks(1 - them)); plus(p, { turn: 0.12 * them, beak: 0.6 * talk * nods(t), tilt: 0.14 * talk * Math.sin(t * 2.6), long: 0.2 * during(t, T.cat - 0.1, T.cat + 0.8, 0.2), glad: during(t, over, over + 1.8, 0.2), ruffle: 0.3 * during(t, T.cat, T.cat + 0.8, 0.2) });
    s.props = NONE(); s.props.table = smooth(t / 0.4); const w = world(p, [0, 0.8, 0.5]), top = onTable(0.01); s.props.parts = loaf([0, 1, 2].map((q) => mix(w[q], top[q], set0) + (q === 1 ? 0.12 * arc(set0) : 0)), { turn: SCORE }); s.props.baked = 1; s.bread = { hot: 1, at: s.props.parts[0].at }; s.fire = 0.6; s.smoke = 1; s.props.lamp = after(t, 0.8, 1.2) * 0.75; s.props.scent = [1.22, track(t, [[0, 0.3], [2.2, 1.1]])];
    const hold = 1 - after(t, 0.6, 0.3), hand = (o) => wing([o * 0.24, 0.78, 0.46], [-0.35 * o, 0.05, 1], { hold: [o * 0.2, 0, 1], palm: 0, fan: 0.8, grip: 0.12 }), show = during(t, T.ask + 0.3, T.cat - 0.3, 0.35); p.L = to(to(fold(1), hand(1), hold), palm([0.34, 0.74, 0.4], [0.5, 0.1, 1], { palm: Math.PI - 0.5 }), show); p.R = to(to(fold(-1), hand(-1), hold), palm([-0.3, 0.76, 0.48], [0.2, 0.12, 1]), Math.max(show, during(t, run + 0.6, over + 1.0, 0.4)));
    // At its word each jumps up; at "running" they leap down and run, each on a way of its own.
    const awake = { cat: cat(CAT.lie(1)), dog: dog(DOG.lie()), duck: duck(BIRD.swim()) }, eager = (c, q) => plus(c, { wide: 1, neck: -0.2, nod: -0.08 + 0.05 * Math.sin(t * 9), turn: 0.35 }); for (const n of ['cat', 'dog', 'duck']) { eager(awake[n]); if (n === 'duck') awake[n].long = 0.7; }
    const [dx, dz, dy] = GUESTS.dog, [cx, cz, cy] = GUESTS.cat, [bx, bz, by] = GUESTS.duck, home = { cat: [awake.cat.x, awake.cat.z, -1.22], dog: [SEAT.dog[0], SEAT.dog[1], -0.98], duck: [SEAT.tub[0] + 0.02, SEAT.tub[1], -0.95] }, hops = (q) => 0.2 * arc(q / 0.42) + 0.14 * arc((q - 0.45) / 0.38) + 0.1 * arc((q - 0.86) / 0.34);
    { const q = t - T.cat, land1 = run + 0.55, c = roam('cat', t, [[0, ...home.cat], [run, ...home.cat], [land1, 1.62, -3.36, -1.0], [land1 + 0.45, 1.5, -2.66, -0.3], [over - 0.15, cx, cz, cy]]), jump = clamp01((t - run) / 0.55), leap = during(t, run, land1, 0.12); c.y = t < land1 ? mix(awake.cat.y, land(1.62, -3.36), smooth(jump)) + 0.3 * arc(jump) : c.y; c.y += hops(q) * (t < run ? 1 : 0); plus(c, { pitch: 0.4 * leap * (jump - 0.4), wide: 1, turn: 0.5 * (1 - after(t, run, 0.3)), jaw: 0.9 * says(q), nod: -0.1 }); s.cat = blend(awake.cat, c, after(t, T.cat - 0.25, 0.3)); }
    { const q = t - T.dog, c = roam('dog', t, [[0, ...home.dog], [T.dog - 0.1, ...home.dog], [T.dog + 0.35, 2.66, -2.62, -1.1], [run + 0.12, 2.66, -2.62, -1.1], [run + 0.7, 2.4, -2.34, -1.2], [over, dx, dz, dy]]); c.y += hops(q); plus(c, { wide: 1, turn: 0.45 * (1 - after(t, run, 0.3)), jaw: Math.max(0.9 * says(q), 0.55 * after(t, run, 0.4)) }); c.tail.wave = 1.6; c.tail.beat = t * 9; c.flop = [0.5 * wave((q / 0.84) % 1) * (q > 0 && q < 1.2 ? 1 : 0), 0]; c.flop[1] = c.flop[0]; s.dog = blend(awake.dog, c, after(t, T.dog - 0.25, 0.3)); }
    { const q = t - T.duck, land1 = run + 0.75, b = roam('duck', t, [[0, ...home.duck], [run + 0.25, ...home.duck], [land1, 0.62, -2.24, -0.8], [over - 0.1, bx, bz, by]]), jump = clamp01((t - run - 0.25) / 0.5), y0 = awake.duck.y, flap = Math.max(during(q, -0.1, 1.2, 0.15), during(t, run + 0.1, land1 + 0.1, 0.12), 0.7 * during(t, land1, over, 0.2)), wg = { out: flap, up: 0.5 + 0.5 * Math.sin(t * 19), bend: 1 }; if (t < land1) { b.y = mix(y0 + 0.12 * after(q, 0, 0.3), land(0.62, -2.24), smooth(jump)) + 0.36 * arc(jump) + 0.5 * hops(q) * (t < run ? 1 : 0); { const k = 1 - smooth((t - run - 0.12) / 0.5); b.loose = k; b.feet = blend({ f: b.feet }, { f: BIRD.swim().feet }, k).f; } } plus(b, { wide: 1, long: 0.7, beak: Math.max(0.9 * says(q), 0.5 * after(t, run, 0.3) * nods(t, 9)) }); b.L = wg; b.R = wg; s.duck = blend(awake.duck, b, after(t, T.duck - 0.25, 0.3)); s.surfaces = t > run ? t - run - 0.3 : q - 0.1; }
    // There they are, in a row, with great eyes.
    { const k = after(t, over + 0.05, 0.5); if (k > 0) { s.cat = blend(s.cat, this.guest('cat', t), k); s.dog = blend(s.dog, this.guest('dog', t), k); s.duck = blend(s.duck, this.guest('duck', t), k); } s.arrive = over; }
    s.hen = p; s.view = track(t, [[0, [0.14, 0.7, 0.34]], [T.ask + 1.4, [0.62, -0.2, 0.34]], [T.cat - 0.6, [0.62, -0.42, 0.34]], [run, [0.56, -0.44, 0.34]], [over, [0.42, -0.3, 0.32]]]); s.seat = EYES.table; return s;
  },
  /** One of the three beside the bread, sitting, its great eyes on it. */
  guest(n, t) { const how = { cat: CAT.sit, dog: DOG.sit, duck: BIRD.stand }[n](), c = at(n, how, GUESTS[n]); plus(c, { wide: 1, turn: 0.3, nod: 0.06 + 0.04 * Math.sin(t * 3 + (n === 'dog' ? 1 : 0)), eyeX: -0.12 }); if (n === 'duck') c.long = 0.4; else { c.tail.wave = n === 'dog' ? 1.5 : 0.6; c.tail.beat = t * 8; } return c; },

  /* --------------------------------------------------------- 11. share -- */

  /** A moment of stillness; they look at their feet. But she is kind: she breaks the loaf, and gives. */
  share(t, T) {
    const s = this.later(track(t, [[0, HOUR.evening + 0.25], [T.share, HOUR.evening + 0.5]])), p = stand({ x: HOST[0], z: HOST[1], y: land(...HOST), yaw: HOSTS, up: -0.055, pitch: 0.12 }), talk = during(t, T.not - 0.1, T.not + 2.0, 0.12), shame = during(t, T.not + 0.7, T.share - 0.1, 0.5), soft = after(t, T.kind - 0.2, 0.5), grab = T.share - 0.35, tear = T.share + 0.25, gap = clamp((T.turn - tear - 1.9) / 4, 0.5, 0.8), gives = [0, 1, 2, 3].map((n) => tear + 0.8 + n * gap), all = gives[3] + 0.7;
    plus(p, looks(soft * (1 - after(t, grab, 0.3)))); plus(p, { turn: 0.14 * (1 - soft), nod: 0.03, beak: 0.5 * talk * nods(t, 12), sad: 0.22 * (1 - soft), tilt: 0.12 * talk * Math.sin(t * 2) + 0.12 * during(t, T.kind, grab, 0.3), glad: Math.max(during(t, T.kind + 0.05, grab - 0.05, 0.2), during(t, all, all + 1.6, 0.2)) }); plus(p, looks(after(t, all, 0.5)));
    s.props = NONE(); s.props.table = 1; s.props.lamp = mix(0.75, 1, after(t, 0, 2)); s.props.baked = 1; s.fire = 0.5; s.smoke = 1; const open = 0.075 * smooth((t - tear) / 0.3), top = onTable(0.01), parts = s.props.parts = loaf(top, { turn: SCORE, open: 0 }); parts.forEach((q, n) => { const a = q.turn + Math.PI / 4; q.at[0] += open * Math.cos(a); q.at[2] -= open * Math.sin(a); q.at[1] += 0.05 * arc((t - tear) / 0.4); }); s.bread = { hot: 1 + 1.6 * during(t, tear, tear + 1.6, 0.3), at: top };
    // Each part goes from her wing to a plate of leaves; the last is hers.
    const order = [3, 0, 2, 1]; gives.forEach((g, n) => { const q = parts[order[n]], k = clamp01((t - g) / 0.55), [x, z] = PLATES[n], e = smooth(k), y = land(x, z) + 0.03; s.props.plates[n] = { at: [x, y - 0.02, z], size: smooth((t - g + 0.45) / 0.25) }; if (k <= 0) return; q.at = [mix(q.at[0], x - 0.09, e), mix(q.at[1], y + 0.012, e) + 0.2 * arc(k), mix(q.at[2], z + 0.05, e) + 0.12 * arc(k)]; q.turn = mix(q.turn, near(q.turn, -1.75), e); });
    const both = during(t, grab, tear + 0.45, 0.25), pull = smooth((t - tear) / 0.3), on = (o) => wing([o * (0.2 + 0.09 * pull), 0.42 + 0.05 * arc((t - tear) / 0.4), 0.56], [-0.4 * o, -0.35, 1], { hold: [o * 0.2, 0, 1], palm: 0, fan: 0.7, grip: 0.35 }); p.L = to(fold(1), on(1), both); p.R = to(fold(-1), on(-1), both); plus(p, { pitch: 0.26 * both, up: -0.06 * both, nod: 0.18 * both }); gives.forEach((g, n) => { const k = during(t, g - 0.3, g + 0.5, 0.25), e = smooth((t - g + 0.05) / 0.25); if (k > 0) { p.R = to(p.R, palm([mix(-0.14, -0.28, e), mix(0.5, 0.78, e), mix(0.52, 0.6, e)], [0.05, 0.25 * e, 1], { grip: 0.3 * (1 - e) }), k); plus(p, { pitch: 0.14 * k * (1 - e), nod: 0.06 * k }); } });
    // The three: heads down, ears down, a look from below; then up.
    for (const [n, k] of [['duck', 0], ['cat', 1], ['dog', 2]]) { const c = s[n] = this.guest(n, t), mine = after(t, gives[k] + 0.35, 0.3), peek = during(t, T.kind + 0.1, T.share + 3, 0.4), low = shame * (1 - 0.6 * peek); c.wide *= 1 - 0.7 * low; plus(c, { nod: 0.42 * low - 0.1 * peek, neck: 0.22 * low, sad: 0.8 * low, tilt: 0.12 * low * (k - 1), eyeY: 0.3 * peek * low - 0.3 * low }); if (n === 'duck') { c.long -= 0.7 * low; } else { c.ears = [0.9 * low, 0.9 * low]; c.tail.wave *= 1 - low; if (n === 'cat') paw(c, 0, 0.35 * low, [0.04, 0.03, 0.2, 0.3], Math.sin(t * 3)); } c.glad = during(t, gives[k] + 0.4, gives[k] + 1.6, 0.2); plus(c, { nod: 0.22 * mine * (1 - c.glad) }); c.y += 0.09 * arc((t - gives[k] - 0.3) / 0.34); }
    s.hen = p; s.view = track(t, [[0, [0.42, -0.3, 0.32]], [T.kind, [0.5, -0.24, 0.34]], [T.share, [0.56, -0.2, 0.34]], [gives[1], [0.44, -0.3, 0.33]]]); s.seat = EYES.table; return s;
  },

  /* -------------------------------------------------------- 12. thanks -- */

  /** All eat, under the stars; then the cat takes the broom, the dog the bucket, the duck the plates. */
  thanks(t, T) {
    const s = this.later(track(t, [[0, HOUR.evening + 0.5], [2.6, HOUR.night]])), p = stand({ x: HOST[0], z: HOST[1], y: land(...HOST), yaw: HOSTS, up: -0.055, pitch: 0.12 }), ends = T.next - 0.35, bites = [0.42, 0.62, 0.84].map((k) => mix(T.thanks + 0.7, ends, k)), eat = during(t, T.thanks + 1.1, ends, 0.35), thank = during(t, T.thanks - 0.3, T.thanks + 1.2, 0.2), left = 1 - bites.reduce((v, b) => v + 0.32 * after(t, b, 0.12), 0) - 0.04 * after(t, ends, 0.1), fetch = T.next + 0.15, work = after(t, fetch + 0.45, 0.4), end = T.long;
    s.props = NONE(); s.props.table = 1; s.props.lamp = 1; s.props.baked = 1; s.fire = 0.35; s.smoke = 0.5; const order = [3, 0, 2, 1]; s.props.parts = loaf(onTable(), {}); s.crumbs = bites; s.plates = PLATES; PLATES.forEach(([x, z], n) => { const y = land(x, z) + 0.03, q = s.props.parts[order[n]]; q.at = [x - 0.09 * left, y + 0.012, z + 0.05 * left]; q.turn = near(q.turn, -1.75); q.size = left < 0.06 ? 0 : left; s.props.plates[n] = { at: [x, y - 0.02, z], size: 1 }; });
    const chew = eat * (0.5 + 0.5 * Math.sin(t * 11)); for (const [n, how, k] of [['duck', BIRD.eat, 0], ['cat', CAT.eat, 1], ['dog', DOG.eat, 2]]) {
      const sits = this.guest(n, t), eats = at(n, how(), GUESTS[n]); plus(eats, { nod: 0.1 * chew, jaw: 0.6 * chew, beak: 0.6 * chew }); eats.glad = eat; if (n !== 'duck') { eats.tail.wave = 1.4; eats.tail.beat = t * 9; } let c = blend(sits, eats, eat); plus(c, { nod: 0.3 * wave((t - T.thanks + 0.05) / 0.9), jaw: 0.8 * thank * nods(t + k, 11), beak: 0.8 * thank * nods(t + k, 11), turn: 0.2 * thank }); c.glad = Math.max(c.glad, during(t, T.thanks + 0.15, T.thanks + 1.1, 0.15)); if (n === 'cat') paw(c, 0, thank * (1 - eat), [0.1, 0.3, 0.34, 0.4], Math.sin(t * 6));
      // Up on their feet: down goes the head, and comes up with the work in the mouth.
      const [x, z, yaw] = GUESTS[n], q = t - fetch - 0.1 * k, W = Math.sin((t - fetch) * 4.2), keys = { duck: [[0, x, z, yaw], [fetch + 0.9, x, z, yaw], [fetch + 1.7, x + 0.05, z - 0.04, -1.1], [end + 2, x + 0.09, z - 0.05, -1.0]], cat: [[0, x, z, yaw], [fetch + 0.6, x, z, yaw], [fetch + 1.5, x + 0.02, z + 0.02, -0.55], [end + 2, x + 0.06, z + 0.06, -0.35]], dog: [[0, x, z, yaw], [fetch + 0.6, x, z, yaw], [fetch + 1.9, x + 0.08, z - 0.16, -0.62], [end + 2, x + 0.11, z - 0.18, -0.5]] }[n], up = roam(n, t, keys); plus(up, { wide: 0.6, turn: 0.4 * work }); if (n === 'cat') plus(up, { turn: 0.42 * W * work, roll: 0.03 * W * work, nod: 0.05 }); if (n === 'dog') { up.tail.wave = 1.5; up.tail.beat = t * 9; plus(up, { neck: -0.12 * work }); } const dip = wave(q / 0.75); if (n !== 'duck') plus(up, { neck: 0.75 * dip, nod: 0.3 * dip, pitch: 0.12 * dip }); up.glad = during(t, fetch + 1.9 + 0.3 * k, fetch + 3.2 + 0.3 * k, 0.2); s[n] = blend(c, up, after(t, ends + 0.1, 0.35)); }
    s.props.broom = smooth((t - fetch - 0.42) / 0.16); s.props.bucket = smooth((t - fetch - 0.52) / 0.16); s.stack = [0, 1, 2, 3].map((n) => smooth((t - fetch - 0.5 - 0.2 * n) / 0.5)); s.sweeps = work;
    const mine = eat, hug = after(t, T.next + 0.4, 0.5); p.R = to(fold(-1), wing([-0.1, 0.8, 0.42], [0.45, 0.35, -0.15], { hold: [0.6, -0.5, 0.4], grip: 0.35 }), Math.max(mine * 0.0, hug)); p.L = to(fold(1), wing([0.12, 0.78, 0.42], [-0.45, 0.35, -0.15], { hold: [-0.6, -0.5, 0.4], grip: 0.3 }), hug); plus(p, { pitch: 0.5 * mine, neck: 0.32 * mine, nod: (0.72 + 0.14 * Math.sin(t * 9)) * mine, up: -0.05 * mine, beak: 0.4 * mine * nods(t, 12), tilt: 0.14 * hug, turn: 0.1 * (1 - hug), glad: during(t, T.next + 0.6, end + 3, 0.25) * (1 - during(t, T.next + 2.4, T.next + 3.2, 0.2)) }); plus(p, looks(hug));
    s.hen = p; s.view = track(t, [[0, [0.44, -0.3, 0.33]], [ends, [0.42, -0.3, 0.32]], [fetch + 1.2, [0.46, -0.34, 0.32]]]); s.seat = EYES.table; return s;
  },

  /* --------------------------------------------------------- 13. moral -- */

  /** A new morning: all four in the field, row by row; and bread for all. */
  moral(t, T) {
    const s = this.base(), join = T.share, beat = t * 9, end = after(t, join + 0.2, 0.5), rest = after(t, T.turn - 0.4, 0.6); s.hour = HOUR.morning; s.field = { ...bare(), cut: 3, laid: 3 }; s.great = 0; s.field.rows.forEach((r, n) => { const k = clamp01((t - 0.4 - 0.2 * n) / (join + 0.1)); r.cut = smooth(k * 1.15); r.shut = smooth(k * 1.2 - 0.22); }); s.field.pop = [0, 1, 2].map((r) => track(t, [[T.turn - 0.9 + 0.25 * r, -0.3], [T.turn + 0.5 + 0.25 * r, 1.3]])); s.props = NONE(); s.props.table = 1; s.props.baked = 1; const top = onTable(0.01), open = 0.085 * smooth((t - join - 0.45) / 0.3); s.props.parts = loaf(top, { turn: SCORE, open }); s.props.parts.forEach((q, n) => { q.at[1] += 0.07 * arc((t - join - 0.45 - 0.05 * n) / 0.4); }); s.bread = { hot: 0.8 + 1.6 * during(t, join + 0.45, join + 2.2, 0.3), at: top };
    const place = (n, [x0, x1, z, yaw]) => roam(n, t, [[0, x0, z, yaw], [0.4, x0, z, yaw], [join + 0.3, x1, z, yaw]]), W = Math.sin(beat), joy = during(t, join, T.turn + 1.2, 0.3);
    // The dog digs the far row, the cat draws earth over the middle one, the duck stamps the near one down; when it is done she leaps back into her tub.
    { const c = roam('dog', t, [[0, 1.12, -3.5, -0.85], [join - 0.15, 1.08, -3.5, -0.85], [join + 0.55, 0.62, -3.5, -0.85]]), d = { ...dig(beat), x: c.x, y: c.y - 0.02, z: c.z, yaw: c.yaw, size: SIZE.dog }; plus(d, { turn: 0.5 }); const up = at('dog', DOG.sit(), [c.x, c.z, -0.7]); plus(up, { turn: 0.5, wide: 0.6, jaw: 0.5 }); up.tail.wave = 1.6; up.tail.beat = t * 9; s.dog = blend(d, up, end); s.dog.glad = joy; s.dog.y += 0.12 * arc((t - join - 0.5) / 0.4); s.digs = 1 - end; }
    { const c = place('cat', [-0.56, -0.36, -3.0, 0.5]), k = 1 - end; paw(c, 0, k, [0.1 + 0.1 * W, 0.05 + 0.05 * Math.max(0, Math.cos(beat)), 0.34, 0.2]); plus(c, { neck: 0.3 * k, nod: 0.2 * k, turn: 0.15 * k - 0.35 * end }); const up = at('cat', CAT.sit(), [c.x, c.z, 0.3]); plus(up, { turn: -0.2, wide: 0.6 }); s.cat = blend(c, up, end); s.cat.glad = Math.max(joy, 0.0); s.cat.y += 0.12 * arc((t - join - 0.35) / 0.4); s.rakes = k; }
    { const back = join + 0.45, hop = clamp01((t - back) / 0.62), over = smooth(hop), k = 1 - after(t, back - 0.1, 0.3), a = t * 9, swims = duck(BIRD.swim()); let b = place('duck', [0.15, 0.15, -2.44, -0.75]); b.feet = [[0.08, 0.05 * Math.max(0, Math.sin(a)) * k, 0.04, 0], [-0.08, 0.05 * Math.max(0, -Math.sin(a)) * k, 0.04, 0]]; plus(b, { roll: 0.12 * Math.sin(a) * k, turn: 0.35, nod: 0.12 * k, beak: 0.6 * joy * nods(t, 11), wide: 0.5 }); const w = { out: 0.35 * k + joy, up: 0.45 + 0.4 * Math.sin(t * 15), bend: 1 }; b.L = w; b.R = w; b.glad = joy; b.y += 0.1 * arc((t - back + 0.36) / 0.3); if (hop > 0) { plus(swims, { turn: 0.35, wide: 0.5, beak: 0.6 * joy * nods(t, 11) }); swims.L = w; swims.R = w; swims.glad = joy; const y = mix(b.y, swims.y, over) + 0.42 * arc(hop); b = blend(b, swims, over); b.y = y; s.surfaces = t - back - 0.52; } s.duck = b; }
    // She throws the grain.
    const us = FRONTS, p = stand(gait(t, [[0, ...SOWS, 1.5], [join - 0.1, ...SOWS, 1.5], [join + 0.3, ...SOWS, us]])), swing = (t * 0.75) % 1, thr = 1 - end, v = track(swing, [[0, [0, 0]], [0.3, [1, 0]], [0.5, [1, 1]], [0.75, [1, 1]], [1, [0, 0]]]); p.R = to(fold(-1), blend(wing([-0.44, 0.84, 0.16], [-0.6, 0.1, 0.4], { grip: 0.6 }), wing([-0.12, 0.8, 0.52], [0.1, 0.05, 1], { hold: [1, 0, 0], grip: 0, fan: 1 }), v[1]), thr * Math.max(0.35, v[0])); p.L = to(fold(1), palm([0.2, 0.68, 0.46], [-0.2, 0.05, 1], { palm: Math.PI - 0.4 }), thr); plus(p, { chest: 0.1 * thr, nod: 0.16 * thr, turn: 0.1 * thr }); plus(p, looks(end)); s.throws = { swing, k: thr };
    const Q = Math.sin(t * 13); p.L = to(p.L, wing([0.42, 0.94 + 0.05 * Q, 0.26], [0.6, 0.8 + 0.3 * Q, 0.2], { hold: [0, 0.3, -1], seen: [-0.3, 1, -0.3], fan: 1, spread: 0.7 }), joy * (1 - rest)); plus(p, { glad: joy, beak: 0.5 * joy * nods(t, 12) }); p.y += 0.14 * arc((t - join - 0.2) / 0.4);
    s.hen = p; s.view = track(t, [[0, [0.62, 0.26, 0.33]], [join, [0.64, 0.28, 0.33]], [join + 1.2, [0.58, 0.26, 0.33]]]); s.seat = track(t, [[0, EYES.table], [2.6, EYES.field]]); return s;
  },
};
