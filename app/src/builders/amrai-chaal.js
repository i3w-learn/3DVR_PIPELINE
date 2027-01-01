/**
 * What Bandar Mama does.
 *
 * `poseOf(step, t)` says it all in numbers: where he is, how he leans, where each hand and foot is and how its fingers lie,
 * where he looks, his face, his tail, and how far each piece of clothing has come. Numbers of two moments can be mixed, so
 * one step flows into the next, and an answer to a touch is laid over what he is doing. `wear` puts the numbers on him.
 *
 * Times are the seconds of the sung words (`step.lines[0].words`). His walk goes by the song: a heel on every other beat,
 * the tail flicks just before it.
 */
import { boughAt } from './amrai-ped.js';
import { HOOK, PEG } from './amrai-pegs.js';
import { after, blend, clamp01, during, FALL, G, HID, hop, mix, ring, smooth, SPOT, TABLE, TREE } from './amrai-jagah.js';
import { holdOf, Mama, TALL } from './amrai-mama.js';
import { Clothes } from './amrai-kapde.js';
import { coverCorner } from './amrai-dawat.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), T0 = V(), T1 = V(), M0 = new THREE.Matrix4(), Q0 = new THREE.Quaternion();
/** How far his side is turned to us when he stands. */
export const SIDE = 0.42;
/** Where the shoes stand when he has fished them out from under the table, one before each foot; and where the cap lies till then. */
const SHOES = [[0.134, 0.158, 0.032, 0.20], [-0.134, 0.072, 0.10, -0.20]].map(([x, z, ahead, a]) => [SPOT.x + x * Math.cos(SIDE) + z * Math.sin(SIDE), G, SPOT.z + ahead - x * Math.sin(SIDE) + z * Math.cos(SIDE), SIDE + a]), ROUND = [[-0.06, -1.80], [-0.12, -1.40]], CAPPED = HID.cap;
/** His hips stand this high. */
export const HIP = 0.47 * TALL, ANK = 0.078;

/* ------------------------------------------------------------------ faces */

const face = (o = {}) => ({ lids: 0, wide: 0, joy: 0, brow: [0, 0], knit: 0, happy: 0, hot: 0, swell: [0, 0], ...o, mouth: { open: 0, wide: 0, up: 0.5, round: 0, pout: 0, quiver: 0, skew: 0, out: 0, ...(o.mouth ?? {}) } });
export const FACES = {
  calm: face({ joy: 0.15, knit: -0.35, brow: [0.15, 0.15], mouth: { up: 0.75, wide: 0.2 } }), smile: face({ joy: 0.42, knit: -0.4, brow: [0.28, 0.28], mouth: { up: 1, wide: 0.5 } }), grin: face({ joy: 0.6, knit: -0.75, brow: [0.5, 0.5], mouth: { up: 1, wide: 0.62, open: 0.34 } }),
  laugh: face({ lids: 1, happy: 1, joy: 1, brow: [0.5, 0.5], mouth: { up: 1, wide: 0.6, open: 0.8 } }), bliss: face({ lids: 1, happy: 1, joy: 0.6, brow: [0.6, 0.6], mouth: { up: 1, wide: 0.3 } }), oh: face({ wide: 0.9, brow: [0.95, 0.95], mouth: { open: 0.5, round: 1, up: 0.4 } }),
  wow: face({ wide: 1, joy: 0.35, brow: [0.9, 0.9], knit: -0.4, mouth: { open: 0.62, wide: 0.25, up: 1, round: 0.35 } }),
  shy: face({ joy: 0.3, brow: [0.75, 0.75], knit: 0.35, mouth: { up: 0.8, wide: -0.1, skew: 0.5 } }), proud: face({ joy: 0.35, brow: [0.85, 0.35], mouth: { up: 0.95, wide: 0.15, pout: 0.2, skew: 0.35 } }), busy: face({ brow: [-0.1, 0.25], knit: 0.3, mouth: { up: 0.45, pout: 0.75, round: 0.25 } }), puzzled: face({ brow: [0.9, 0.1], knit: 0.25, mouth: { up: 0.3, skew: 0.7, pout: 0.3 } }),
  beg: face({ wide: 0.75, joy: 0.2, brow: [1, 1], knit: 0.45, mouth: { up: 0.75, pout: 0.55, wide: -0.2 } }), gape: face({ wide: 0.5, joy: 0.4, brow: [0.8, 0.8], knit: -0.3, mouth: { open: 1, round: 0.25, up: 0.7 } }), full: face({ lids: 1, happy: 1, joy: 0.75, brow: [0.65, 0.65], swell: [1, 1], mouth: { up: 0.95, wide: -0.25 } }),
  blow: face({ joy: 0.2, wide: 0.2, brow: [0.55, 0.55], knit: -0.2, swell: [0.55, 0.55], mouth: { open: 0.40, round: 1, pout: 1, up: 0.5, wide: -0.75 } }), burn: face({ wide: 1, brow: [1, 1], knit: -0.55, hot: 1, swell: [1, 1], mouth: { open: 0.95, round: 1.40, pout: 0.25, up: 0.02, out: 0.80 } }), tongue: face({ wide: 0.9, brow: [1, 1], knit: -0.55, hot: 0.95, swell: [0.8, 0.8], mouth: { open: 1, round: 1.30, up: 0.04, out: 1 } }), sip: face({ lids: 1, happy: 1, joy: 0.3, brow: [0.5, 0.5], mouth: { round: 0.8, pout: 0.6, up: 0.6 } }),
};
/** One face, and others over it, each with how much of it there is. */
export const moods = (base, ...list) => list.reduce((f, [n, k]) => { if (k <= 0.001) return f; const o = blend(f, FACES[n], Math.min(1, k)); // Lids never rest half way: they go in a blink.
  const q = smooth((k - 0.38) / 0.24); o.lids = mix(f.lids, FACES[n].lids, q); o.happy = mix(f.happy, FACES[n].happy, smooth((k - 0.2) / 0.2)); return o; }, FACES[base]);

/* ------------------------------------------------------------------ hands: `s` is 1 for his left, -1 for his right */

/** Places of hands are written for a child's plain body, 1.28 m high; on him the same place lies lower, farther out, and before his round belly or his large face. */
const KNOTS = [[0, 0], [0.5, 0.47], [0.6, 0.578], [0.735, 0.70], [0.838, 0.792], [0.90, 0.85], [0.995, 0.915], [1.15, 1.10], [1.28, 1.275], [2, 1.995]];
const onHim = ([x, y, z]) => { let i = 0; while (i < KNOTS.length - 2 && y > KNOTS[i + 1][0]) i += 1; const [a, b] = [KNOTS[i], KNOTS[i + 1]], h = mix(a[1], b[1], (y - a[0]) / (b[0] - a[0])); return [x * 1.10, h, z + (0.048 * Math.exp(-(((h - 0.60) / 0.15) ** 2)) + 0.030 * smooth((h - 0.86) / 0.1)) * clamp01(1.5 - Math.abs(x) / 0.2) * smooth((z + 0.02) / 0.1)]; };
export const hand = (to, f, n, hold, pole = [0.5, -0.5, -0.6]) => ({ to: onHim(to), f, n, pole, hold: holdOf(hold) });
export const HANDS = {
  side: (s) => hand([s * 0.268, 0.500, 0.060], [s * 0.12, -1, 0.16], [-s, 0, 0.25], 'loose'), hip: (s) => hand([s * 0.196, 0.545, 0.045], [-s * 0.45, -0.62, 0.65], [-s * 0.75, 0.05, -0.55], 'flat', [1, 0, -0.35]),
  hello: (s, w = 0) => hand([s * (0.315 + 0.045 * w), 1.055, 0.150], [s * (0.12 + 0.55 * w), 1, 0.05], [0, 0.05, 1], 'open', [1, -0.7, -0.1]), chest: (s) => hand([s * 0.105, 0.735, 0.185], [-s * 0.95, 0.25, 0.02], [0, 0.05, -1], 'flat', [1, -0.35, 0]),
  fold: (s) => hand([s * 0.026, 0.585, 0.285], [-s * 0.04, 1, -0.02], [-s, -0.03, 0.02], 'flat', [0.75, -1, -0.15]), wide: (s) => hand([s * 0.40, 0.80, 0.20], [s * 0.75, 0.25, 0.5], [0, 0.75, 0.65], 'open', [0.3, -1, -0.2]),
  belly: (s, a = 0) => hand([s * 0.075 + 0.030 * Math.cos(a), 0.60 + 0.028 * Math.sin(a), 0.185], [-s * 0.95, 0.12, 0.05], [0, 0, -1], 'flat', [1, -0.2, 0]), mouth: (s) => hand([s * 0.085, 0.925, 0.235], [-s * 0.55, 0.85, 0.10], [-s * 0.1, 0.05, -1], 'flat', [0.9, -0.6, 0.2]),
  up: (s) => hand([s * 0.175, 1.215, 0.045], [s * 0.05, 1, 0.05], [0, 0, 1], 'open', [1, 0.1, -0.2]), face: (s) => hand([s * 0.135, 1.055, 0.215], [-s * 0.35, 1, 0.0], [0, 0, -1], 'open', [0.9, -0.6, 0.2]), brow: (s) => hand([s * 0.165, 1.150, 0.175], [-s * 0.5, 0.85, 0.05], [-s * 0.4, 0.0, -0.9], 'flat', [1, -0.2, 0.1]),
};
export const over = (a, b, k) => (k <= 0.001 ? a : k >= 0.999 ? b : blend(a, b, smooth(k)));

/** Shoe `n` on its way from under the table (0) round his feet to where he steps into it (1). */
const slides = (n, k) => { const [a, b, r] = [HID.shoes[n], SHOES[n], ROUND[n]], q = 1 - k, way = (i, m) => q * q * a[i] + 2 * q * k * m + k * k * b[i]; return [way(0, r[0]), G, way(2, r[1]), mix(a[3], b[3], k) + 0.9 * Math.sin(Math.PI * k) * (n ? -1 : 0.6)]; };
/** He stands, at ease, and breathes: as a monkey stands when it stands up: on bent legs, the back sloping, its side half to us and only the head turned to the child; the tail holds the balance. */
export function atEase(clock, x, z) {
  const b = Math.sin(clock * 1.9), w = Math.sin(clock * 0.62);
  return {
    pivot: [x, G + HIP, z], turn: SIDE, roll: 0, sink: 0.072 + 0.003 * b, sway: [0.012 * w, 0, -0.030], hips: [0.16, 0, 0.02 * w], lean: [0.17 + 0.010 * b, 0.03 * w, -0.025 * w], head: [0, 0, 0.03 * Math.sin(clock * 0.5 + 1)], look: [0, 1.24, 0.22], turns: 0.7,
    hands: [HANDS.side(1), HANDS.side(-1)], feet: [{ to: [0.122, ANK, 0.034], turn: 0.30, tip: 0, roll: 0 }, { to: [-0.122, ANK, -0.044], turn: -0.30, tip: 0, roll: 0 }],
    tail: { up: [0.30, 2.5 + 0.12 * b, -5.6 + 0.4 * Math.sin(clock * 1.1)], side: [1.35 + 0.08 * w, 0.75 + 0.12 * Math.sin(clock * 0.8), -0.5 + 0.35 * Math.sin(clock * 1.3)], to: [x - 0.5, G + 0.5, z - 0.3], hook: 0 }, face: FACES.calm,
    aim: [{ at: [x + 0.6, G + 0.7, z + 0.2], k: 0, near: 0 }, { at: [x - 0.6, G + 0.7, z + 0.2], k: 0, near: 0 }],
    pajama: { up: 1, held: 0, legs: [0, 0], hands: [[0, 0, 0], [0, 0, 0]], fly: 0.1, flap: clock * 1.3, puff: 0, tie: 1 }, kurta: { seen: 1, over: 0, hung: 0, shut: 0, sleeves: [0.12, 0.12], poke: [0, 0, 0], puff: 0 }, cap: { on: 1, at: [0, 0, 0], turn: [0, 0, 0], fall: 0, lift: 0, tilt: 0, spin: 0 }, shoes: [1, 1], fished: [1, 1], thrown: { k: 0, at: [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]] }, drag: [0, 0], smell: 0, busy: 0, sits: 0,
    // Things: the brass plate (0 it leans at the table, 1 in his left hand), what is between his fingers and in his mouth, the thread of syrup, his breath, the steam from his ears and his mouth, the clay cup (1 with him; how far it is tipped) and the small bowl of leaves.
    plate: 0, ball: { hand: 0, mouth: 0, side: 0 }, thread: 0, blows: 0, ears: 0, steams: 0, cup: { his: 0, sip: 0 }, dish: { his: 0, out: 0 },
  };
}
/** While he whirls round, the tail rolls up behind him: stretched out it would sweep through the picture. */
export const rolls = (P, k) => { P.tail.up[0] += 3.1 * k; P.tail.side[0] -= 0.9 * k; };
/** A tail flick just before a beat. */
export const flick = (P, t, at, much = 1) => { const k = during(t, at - 0.22, at + 0.34, 0.18) * much; P.tail.side[1] += 0.9 * k * Math.sin((t - at) * 12); P.tail.up[2] += 1.1 * k; };
/** A small hop on both feet. */
export const jump = (P, t, at, long, high) => { const h = hop(t, at, long), crouch = during(t, at - 0.16, at + 0.02, 0.09) + 0.9 * during(t, at + long - 0.02, at + long + 0.2, 0.1); P.pivot[1] += high * h; P.sink += 0.055 * crouch - 0.010 * h; for (const f of P.feet) { f.tip += 0.75 * Math.min(1, h * 2); f.to[1] += 0.03 * h; } P.lean[0] += 0.10 * crouch; };

export class Chaal {
  constructor(root, plan) { this.root = root; this.plan = plan; this.mama = new Mama(root); this.inHand = 0; }
  get here() { return this.mama.built; }

  /** Everything he does at second `t` of step `i`. `world`: { clock, lang, sec, touch(what, i, t), child: where the child's eyes are }. */
  poseOf(i, t, world) {
    const step = this.plan.steps[i], clock = world.clock(i, t), P = (this[`do_${step.act}`] ?? this.do_later).call(this, step, t, clock, world); P.turn += 0.85 * toChild(P, world); this.sing(step, t, P); const q = world.touch?.('mama', i, t), old = q?.all.at(-2); if (!q) return P; const was = old && q.s < 0.5 ? blend(P, P, 1) : null; this.answer(step, t, q, P); if (!was) return P; this.answer(step, t, old, was); /* A turn that is broken off goes the short way home, and not too fast. */ const spun = step.act === 'show' && (old.k ?? 0) % 5 === 1 ? smooth((old.s - q.s - 0.05) / 0.9) : 0; if (spun > 0.5) was.turn -= Math.PI * 2; return blend(was, P, smooth(q.s / (spun > 0.05 && spun < 0.95 ? 0.5 : 0.26)));
  }
  /** The clothes he has not on yet wait where he will need them. */
  waits(P, what) { const w = (k) => what.includes(k); if (w('pajama')) { P.pajama.held = 1; P.pajama.legs = [1, 1]; P.pajama.tie = 0; P.pajama.up = 0; P.pajama.pegs = 1; P.pajama.fly = 0.05; } else P.pajama.pegs = 0; if (w('kurta')) { P.kurta.seen = 0; P.kurta.hung = 1; P.kurta.over = 1.115; P.kurta.sleeves = [1, 1]; } if (w('cap')) { P.cap.on = 0; P.cap.at = [...CAPPED]; P.cap.turn = [0.10, 0.3, -0.06]; } if (w('shoes')) { P.shoes = [0, 0]; P.fished = [0, 0]; } return P; }

  /** He has just let himself fall out of the tree and hangs by his feet, still swinging, face to face with the child: hello! He is named; then he sees what hangs beside him on the bough: his striped pajama, for the feast! */
  do_hello(step, t, clock, world) {
    const N = world.sec(step.at.name), P = this.waits(atEase(clock, TREE.x, TREE.z), ['pajama', 'kurta', 'cap', 'shoes']), down = FALL, k = smooth((t - down) / 0.80), hook = boughAt(HOOK, this.heavy(step, t), V()), late = t - down - 0.66;
    const swing = late < 0 ? 0 : 0.34 * Math.exp(-late * 0.55) * Math.cos(late * 3.3) + 0.028 * Math.sin(clock * 1.7), roll = Math.PI * k + swing * smooth(late * 5), off = HIP - 0.02 - 0.02 * k; P.roll = roll; P.pivot = [hook.x - Math.sin(roll) * off, hook.y + 0.05 - 0.10 * k + Math.cos(roll) * off + 0.03 * ring(t, down + 0.80, 1, 9, 3), hook.z];
    P.sink = 0.10 * (1 - k); P.sway = [0, 0, 0]; P.hips = [0, 0, 0]; P.feet = [1, -1].map((s) => ({ to: [s * 0.090, ANK + 0.085 * k, 0.01], turn: s * 0.12, tip: 0.25 * k, roll: 0 })); P.lean = [0.05 + 0.03 * Math.sin(clock * 1.9), 0.05 * Math.sin(clock * 0.9), -0.35 * swing]; P.turns = 0.85; P.tail = { up: [-0.5 - 0.6 * k, -0.75 + 1.5 * k, 1.0 * Math.sin(clock * 2.1) - 0.3 + 1.2 * k], side: [0.25, 0.25 * Math.sin(clock * 1.7), 0.9 * Math.sin(clock * 1.7 - 0.8)] };
    // Arms hang from him, over his head; one waves.
    const hang = (s) => hand([s * 0.215, 1.150, 0.075], [s * 0.10, 1, 0.14], [-s * 0.6, 0, 0.7], 'loose', [1, 0.1, -0.3]); P.hands = [hang(1), hang(-1)]; const hi = during(t, down + 0.95, N - 0.05, 0.35), again = during(t, N + 5.0, step.length + 9, 0.5); { const w = Math.sin(t * 8.5); P.hands[1] = over(P.hands[1], hand([-0.335 - 0.05 * w, 0.985, 0.165], [-0.75 - 0.35 * w, 0.62, 0.1], [0.05, 0.05, 1], 'open', [0.6, -1, 0]), Math.max(hi, again)); }
    // His name: a hand on his chest, so proud.
    const me = during(t, N - 0.05, N + 1.75, 0.32); P.hands[0] = over(P.hands[0], HANDS.chest(1), me); P.lean[0] -= 0.12 * me; P.head[0] -= 0.10 * me;
    // And there it is! He looks at it with big eyes, points to it with the whole arm, looks to us: do you see? And claps his feet for joy, as far as they are free.
    const sees = during(t, N + 1.85, N + 3.1, 0.24), points = during(t, N + 2.05, step.length + 9, 0.28), asks = during(t, N + 3.1, N + 4.5, 0.3), again2 = during(t, N + 4.6, N + 5.6, 0.3), wow = during(t, N + 1.95, N + 3.05, 0.16), peg = boughAt(PEG, 1, V()), at = [peg.x + 0.02, peg.y - 0.50, peg.z + 0.10]; P.look = mixAt(P.look, world.room(at), Math.max(sees, again2)); P.aim[0] = { at: [peg.x + 0.10, peg.y - 0.70 + 0.025 * Math.sin((t - N) * 9) * (sees + again2), peg.z + 0.13], k: points, near: 1 }; /* The elbow goes back first: so the arm swings up past it and never turns over. */ P.hands[0] = { ...P.hands[0], pole: mixAt(P.hands[0].pole, [0.45, 0.25, -1], during(t, N + 1.72, step.length + 9, 0.30)) }; P.hands[0] = over(P.hands[0], hand([0.4, 1.0, 0.2], [1, 0.2, 0.1], [0, 0, -1], 'point', [0.45, 0.25, -1]), points); P.lean[1] += 0.10 * (sees + again2);
    const laughs = Math.max(during(t, N + 3.3, N + 4.4, 0.25), during(t, down + 0.75, down + 1.5, 0.2)); P.face = moods('smile', ['grin', Math.max(hi, again, asks)], ['proud', me], ['wow', Math.max(wow, 0.9 * during(t, N + 4.7, N + 5.4, 0.18))], ['laugh', laughs]); const shake = during(t, N + 3.3, N + 4.4, 0.25); P.pivot[1] += 0.008 * Math.sin(t * 19) * shake; P.lean[2] += 0.03 * Math.sin(t * 9.5) * shake; return P;
  }
  /** How much the bough carries. */
  heavy(step, t) { return step.act === 'hello' ? 1 + ring(t, FALL + 0.6, 0.35, 9, 2.6) : step.act === 'pajama' ? 1 - after(t, 0.12, 0.3) + ring(t, 0.3, -0.25, 10, 3) : 0; }

  /** Down with a half turn, the pajama snatched from the bough; shaken out; he holds it open before him, steps in with one leg, then with the other; up with a jump; the string pulled and it bows itself. */
  do_pajama(step, t, clock, world) {
    const [, , c, d] = step.lines[0].words.map((w) => w[0]), end = step.lines[0].to, P = this.waits(atEase(clock, TREE.x, TREE.z), ['kurta', 'cap', 'shoes']), M = step.means[world.lang], land = 0.60, k = smooth((t - 0.04) / (land - 0.04)), hook = boughAt(HOOK, 1, V());
    // The turn in the air.
    if (k < 1) { P.roll = Math.PI * (1 - k); P.pivot = [mix(hook.x, TREE.x, k), mix(hook.y - 0.05 - HIP - 0.07, G + HIP, k * k * 0.6 + k * 0.4) + 0.12 * Math.sin(Math.PI * k), mix(hook.z, TREE.z, k)]; const tuck = Math.sin(Math.PI * k); for (const [n, f] of P.feet.entries()) { f.to[1] += 0.22 * tuck; f.to[2] += 0.10 * tuck; f.to[0] *= 1 - 0.2 * tuck; f.tip = 0.4 * tuck; void n; } }
    P.sink += 0.12 * during(t, land - 0.05, land + 0.34, 0.12); P.lean[0] += 0.22 * during(t, land - 0.05, land + 0.36, 0.13); const J = P.pajama, beat = step.beat, ins = [c - 0.50, c - 0.02].map((from) => clamp01((t - from) / 0.46)), low = after(t, c - 0.80, 0.30), pull = after(t, d - 0.18, 0.42), bent = low * (1 - pull), held = 1 - after(t, d - 0.04, 0.28);
    // Shaken out: up on the beat, and its legs kick.
    const wave = (t - 0.62) * (TAU2 / (beat * 2)), up = smooth(0.5 + 0.5 * Math.sin(wave)), flag = during(t, 0.50, c - 0.72, 0.2), dips = Math.sin(Math.PI * ins[0]) ** 2 + Math.sin(Math.PI * ins[1]) ** 2, hx = mix(mix(0.176, 0.150, low), 0.150, pull), hy = mix(mix(0.725 + 0.060 * up * flag - 0.10 * during(t, land - 0.14, land + 0.46, 0.16), 0.285 - 0.030 * dips + 0.055 * smooth((ins[1] - 0.70) / 0.30), low), 0.555, pull), hz = mix(mix(0.265, 0.235, low), 0.075, pull); J.held = held; J.legs = ins.map((u) => 1 - smooth((u - 0.72) / 0.28)); J.pegs = 1 - after(t, 0.08, 0.40); J.fly = mix(0.35, 0.22 + 0.85 * flag * (0.35 + 0.65 * Math.max(0, Math.cos(wave))), after(t, 0.5, 0.2)) * (1 - 0.85 * low) + 0.7 * during(t, 0.1, 0.6, 0.15); J.flap = wave * 1.9 + t * 3; J.up = mix(0.30 + 0.12 * smooth((ins[1] - 0.70) / 0.30), 1, pull) + 0.035 * during(t, d + 0.08, d + 0.4, 0.14); J.tie = after(t, end - 0.34, 0.24);
    const grip = (s, out = 0) => hand([s * (hx + out), hy, hz], [-s * 0.25, -0.55, 0.55], [-s * 0.7, 0.1, -0.7], 'fist', [1, -0.1, -0.25]); J.hands = [1, -1].map((s) => { const [x, y, z] = onHim([s * hx, hy, hz]); return [x, y - 0.012, z + 0.032]; }); const holds = after(t, 0.05, 0.25) * (1 - after(t, d + 0.42, 0.25)); P.hands = P.hands.map((h, n) => over(h, grip(n ? -1 : 1, 0.012 + 0.02 * pull), holds));
    // Down to it. One leg: up over the band and down through the cloth till the foot comes out below; the other leg the same, with a small hop to stay on his feet.
    P.lean[0] += 0.46 * bent; P.sink += 0.050 * bent; P.tail.up[1] += 0.5 * bent; const back = after(t, d + 0.12, 0.26); ins.forEach((u, n) => { if (u <= 0) return; const s = n ? -1 : 1, f = P.feet[n], lift = smooth(u / 0.40), ahead = smooth((u - 0.16) / 0.34), down = smooth((u - 0.50) / 0.50), want = [mix(mix(f.to[0], s * 0.086, lift), s * 0.100, down), mix(mix(f.to[1], 0.350, lift), ANK, down), mix(mix(f.to[2], 0.195, ahead), 0.165, down)]; f.to = f.to.map((v, i) => mix(want[i], v, back)); f.tip += (-0.35 * Math.sin(Math.PI * clamp01(u / 0.5)) + 0.85 * Math.sin(Math.PI * clamp01((u - 0.42) / 0.58))) * (1 - back); f.turn *= 1 - 0.6 * lift * (1 - back); f.pole = [0.12 + 0.25 * lift * (1 - down), 1.5 * smooth(u / 0.12) * (1 - smooth((u - 0.84) / 0.16)), 1]; const e = Math.sin(Math.PI * u); P.sway[0] -= s * 0.040 * e; P.lean[2] += s * 0.09 * e; P.hips[2] -= s * 0.08 * e; }); { const h = hop(t, c + 0.10, 0.22); P.pivot[1] += 0.035 * h; } jump(P, t, d + 0.12, 0.26, 0.05);
    // The string: pulled to both sides; it bows itself.
    const tug = during(t, d + 0.42, end + 0.12, 0.2), wide = after(t, end - 0.42, 0.3); P.hands = P.hands.map((h, n) => { const s = n ? -1 : 1; return over(h, hand([s * mix(0.045, 0.20, wide), 0.545 + 0.03 * wide, 0.205], [-s * 0.6, -0.1, 0.6], [-s * 0.2, -0.3, -0.9], 'pinch', [1, -0.1, 0]), tug); }); P.sink -= 0.010 * wide * tug; P.lean[0] -= 0.06 * wide * tug; P.busy = Math.max(during(t, 0.0, d + 0.80, 0.3), during(t, d + 0.30, end + 0.30, 0.3));
    // So! Hands on the hips, and he turns to show it, one side and the other, on the beat. While the meaning is told: up with it once more.
    const shows = after(t, end + 0.1, 0.35), turnTo = (from, to) => during(t, from, to, 0.34), B = end + 0.35; P.hands = P.hands.map((h, n) => over(h, HANDS.hip(n ? -1 : 1), shows)); const sway = Math.sin((t - B) * TAU2 / (beat * 4)) * shows * (1 - 0.65 * after(t, 9.5, 1)); P.sway[0] += 0.030 * sway; P.hips[2] += 0.075 * sway; P.lean[2] -= 0.10 * sway; P.turn += 0.34 * turnTo(B + 0.15, B + 1.5) - 0.30 * turnTo(B + 1.5, B + 2.9); P.lean[0] -= 0.07 * shows; P.head[0] -= 0.06 * shows;
    const m = M ? M[0] + 0.95 * (M[1] - M[0]) * 0.55 : 5.6, hitch = during(t, m - 0.35, m + 0.55, 0.2); P.hands = P.hands.map((h, n) => over(h, grip2(n ? -1 : 1, 0.03 * during(t, m - 0.05, m + 0.4, 0.12)), hitch)); J.up += 0.045 * during(t, m - 0.05, m + 0.42, 0.12); jump(P, t, m, 0.28, 0.06); J.puff = during(t, m, m + 0.8, 0.2) + during(t, d + 0.1, d + 0.7, 0.2);
    for (let n = 0; n < 5; n += 1) flick(P, t, B + n * beat * 2, 0.7); const asks = during(t, B + 2.9, step.length + 9, 0.6), aside = during(t, 10.6, 12.2, 0.4); P.look = mixAt(P.look, world.room([1.4, 1.2, -2.0]), aside); P.head[2] += 0.10 * asks * Math.sin(clock * 0.7);
    P.face = moods('smile', ['grin', during(t, 0.4, c - 0.70, 0.2)], ['busy', Math.max(during(t, c - 0.72, d - 0.12, 0.15), during(t, d + 0.45, end + 0.05, 0.15))], ['oh', during(t, c + 0.06, c + 0.40, 0.12)], ['grin', during(t, d - 0.1, d + 0.5, 0.15)], ['proud', during(t, end + 0.1, B + 2.9, 0.2)], ['laugh', during(t, m + 0.05, m + 0.9, 0.16)]); return P;
  }

  /** To the feast, through the light of the lamps: chest out, a heel on every other beat; his nose goes before him; at the table he bows. */
  do_dawat(step, t, clock, world) { const at = world.room;
    const [a, , c] = step.lines[0].words.map((w) => w[0]), M = step.means[world.lang], P = this.waits(atEase(clock, SPOT.x, SPOT.z), ['kurta', 'cap', 'shoes']), beat = step.beat * 2, heels = [a, a + beat, a + beat * 2], n = heels.length, D = [SPOT.x - TREE.x, SPOT.z - TREE.z];
    // Where each foot is: it lands with its heel on the beat.
    const along = (i) => (i + 1) / n, place = [0, 0], lift = [0, 0], tip = [0, 0]; for (let s = 0; s <= n; s += 1) { const foot = s % 2, land = s < n ? heels[s] : heels[n - 1] + 0.42, from = land - (s < n ? 0.52 : 0.34), u = clamp01((t - from) / (land - from)), before = s < 2 ? 0 : along(s - 2), to = s < n ? along(s) : 1; if (t > from) { place[foot] = mix(before, to, smooth(u)); lift[foot] = (s < n ? 0.13 : 0.05) * Math.sin(Math.PI * u) ** 1.2; tip[foot] = u >= 1 ? -0.42 * (1 - after(t, land, 0.12)) * (s < n ? 1 : 0) : 0.75 * Math.sin(Math.PI * Math.min(1, u * 1.6)) * (u < 0.62 ? 1 : 0) - 0.42 * smooth((u - 0.6) / 0.4) * (s < n ? 1 : 0); } }
    const going = during(t, -0.6, heels[n - 1] + 0.35, 0.4), mid = (place[0] + place[1]) / 2, turn = 0.72 * going; P.pivot = [mix(TREE.x, SPOT.x, mid), G + HIP, mix(TREE.z, SPOT.z, mid)]; P.turn = turn; const cs = Math.cos(turn), sn = Math.sin(turn); P.feet.forEach((f, i) => { const d = (place[i] - mid) / TALL, x = D[0] * d, z = D[1] * d; f.to[0] = f.to[0] * mix(1, 0.7, going) + x * cs - z * sn; f.to[2] += x * sn + z * cs; f.to[1] += lift[i] + 0.02 * Math.abs(tip[i]); f.tip += tip[i]; f.turn *= mix(1, 1.6, going); });
    const ph = (t - a) / beat * Math.PI, sw = Math.sin(ph) * going; P.sink += 0.018 * going * (0.5 + 0.5 * Math.cos(ph * 2)) - 0.012 * going; P.sway[0] += 0.026 * Math.cos(ph) * going; P.hips = [0, 0.16 * sw, 0.06 * Math.cos(ph) * going]; P.lean = [P.lean[0] - 0.13 * going, -0.26 * sw, -0.07 * Math.cos(ph) * going];
    // The feast lies under a cloth. At its word the tail has it by the corner and whisks it away, up and over behind him.
    { const pull = a + 0.13, q = coverCorner(t, pull); P.tail.to = [q[0] - 0.01, q[1] + 0.015, q[2]]; P.tail.hook = during(t, a - 0.42, pull + 0.62, 0.22); P.look = mixAt(P.look, at([TABLE.x - 0.4, G + TABLE.high + 0.1, TABLE.z + 0.2]), during(t, a - 0.42, a + 0.5, 0.18)); }
    // Arms swing wide, each with the other leg.
    P.hands = P.hands.map((h, i) => { const s = i ? -1 : 1, q = -s * Math.sin(ph) * (i ? 1 : 1); return over(h, hand([s * 0.285, 0.555 + 0.05 * Math.abs(q), 0.05 + 0.17 * q], [s * 0.1, -0.8, 0.35 + 0.5 * q], [-s, 0, 0.2], 'loose', [0.7, -0.4, -0.7]), going); }); for (const h of heels) flick(P, t, h, 1);
    // The smell of the feast draws his nose.
    const nose = during(t, a + 0.15, c - 0.1, 0.3), sniff = Math.max(nose, M ? during(t, M[0] - 0.2, M[1] - 0.4, 0.35) : during(t, 4.7, 6.2, 0.35)), near = after(t, c + 1.5, 0.6), bowl = [TABLE.x - 0.05, G + TABLE.high + 0.25, TABLE.z]; P.look = mixAt(P.look, at(bowl), Math.max(nose, during(t, c + 1.4, 6.6, 0.4))); P.smell = sniff; P.head[0] -= 0.16 * sniff + 0.035 * Math.sin(t * 17) * sniff; P.lean[0] += 0.12 * sniff * near;
    // "Aaye!": he bows to the guests with folded hands.
    const fold = during(t, c - 0.05, c + 1.45, 0.3), bow = during(t, c + 0.22, c + 1.35, 0.36); P.hands = P.hands.map((h, i) => over(h, HANDS.fold(i ? -1 : 1), fold)); P.turn += 0.42 * during(t, c - 0.1, c + 1.55, 0.35); P.hips[0] += 0.24 * bow; P.lean[0] += 0.30 * bow; P.head[0] -= 0.02 * bow; P.sink += 0.012 * bow; P.look = mixAt(P.look, at([1.45, 1.22, -1.9]), during(t, c, c + 0.85, 0.25)); P.tail.up[1] += 0.5 * bow;
    // Hands on his belly, round and round: how good it smells!
    const yum = M ? during(t, M[0] - 0.1, M[1] + 0.5, 0.35) : during(t, 4.8, 6.9, 0.35), show = during(t, 7.3, 9.2, 0.4); P.turn += 0.30 * during(t, c + 1.5, 6.7, 0.45); P.hands[1] = over(P.hands[1], HANDS.belly(-1, t * 6.5), yum); P.hands[0] = over(P.hands[0], hand([0.33, 0.70, 0.24], [0.75, 0.05, 0.55], [0.1, 0.85, 0.4], 'open', [0.4, -1, -0.2]), Math.max(show, during(t, 4.0, 4.8, 0.3)));
    P.hands[0] = over(P.hands[0], HANDS.hip(1), after(t, 9.4, 0.5)); P.face = moods('smile', ['grin', during(t, 0, a + 0.3, 0.2)], ['bliss', during(t, a + 0.5, c - 0.35, 0.16)], ['grin', during(t, c + 0.9, 4.6, 0.2)], ['bliss', during(t, (M ? M[0] : 4.7) + 0.35, (M ? M[1] : 6.2) + 0.3, 0.16)], ['laugh', during(t, 7.35, 8.3, 0.16)]); return P;
  }

  /** The kurta comes down on him and his head does not find the hole; the hands are lost in its sleeves; the cap falls over his eyes; one stamp for each shoe. */
  do_kurta(step, t, clock, world) {
    const [a, b, c, d] = step.lines[0].words.map((w) => w[0]), end = step.lines[0].to, M = step.means[world.lang], P = this.waits(atEase(clock, SPOT.x, SPOT.z), ['cap', 'shoes']), K = P.kurta, C = P.cap;
    // He ducks, jumps up to it, has it by the hem and pulls it down over himself; he is in it, and nobody knows where.
    const grab = 0.31, falls = smooth((t - grab) / 0.30) ** 1.2, pop = after(t, b - 0.16, 0.54), in0 = during(t, 0.54, b - 0.08, 0.12), wild = Math.sin(t * 15), reach = during(t, 0.02, 0.78, 0.22); K.hung = 1 - after(t, grab - 0.05, 0.12); jump(P, t, 0.14, 0.36, 0.19); P.busy = Math.max(during(t, 0, b + 0.3, 0.26), during(t, c - 0.05, c + 1.0, 0.26)); K.over = mix(1.115, 0.37, falls) * (1 - pop) + 0.02 * wild * in0; K.shut = after(t, 0.46, 0.16) * (1 - after(t, b - 0.24, 0.20)); K.puff = in0 + ring(t, b + 0.12, 0.8, 12, 3); K.poke = [Math.sin(t * 11) * 0.6, 0.5 + 0.5 * Math.sin(t * 7.3), 0.055 * in0 * Math.max(0, Math.sin(t * 13))];
    P.hands = P.hands.map((h, n) => { const s = n ? -1 : 1, q = Math.sin(t * 14 + n * 2.2); const y = 0.2 + K.over - 0.085; return over(over(h, hand([s * 0.165, Math.min(1.245, y), 0.085 + 0.09 * falls], [s * mix(0.05, -0.35, falls), mix(1, -0.55, falls), mix(0.12, 0.70, falls)], [0, 0, 1], t > grab - 0.04 ? 'pinch' : 'open', [1, 0.1 - 0.5 * falls, -0.2]), reach), hand([s * (0.27 + 0.07 * q), 0.92 + 0.14 * Math.sin(t * 11 + n * 1.7), 0.10 + 0.08 * q], [s * 0.6, 0.7, 0.3], [0, 0, 1], 'open', [1, -0.2, 0]), during(t, 0.52, b + 0.16, 0.26)); }); P.lean[2] += 0.13 * Math.sin(t * 9) * in0; P.lean[1] += 0.20 * Math.sin(t * 7) * in0; P.sway[0] += 0.03 * Math.sin(t * 9 + 1) * in0; P.head[2] += 0.18 * Math.sin(t * 9) * in0; for (const [n, f] of P.feet.entries()) f.to[1] += 0.035 * in0 * Math.max(0, Math.sin(t * 9 + n * Math.PI)); P.look = mixAt(P.look, world.room([SPOT.x, 2.6, -1.5]), during(t, -1, 0.46, 0.15));
    // Out! And the sleeves are longer than he is.
    const long = 1 - after(t, 6.0, 0.4), lost = during(t, b - 0.08, c - 0.05, 0.28), flap = Math.sin((t - b) * 10); K.sleeves = [mix(0.10, 1, long), mix(0.10, 1, long)]; P.hands = P.hands.map((h, n) => { const s = n ? -1 : 1; return over(h, hand([s * (0.355 + 0.03 * flap * s), 0.745 + 0.05 * flap * s, 0.17], [s * 0.8, -0.15 + 0.45 * flap * s, 0.4], [0, -1, 0.2], 'flat', [0.6, -0.5, -0.6]), lost); }); P.pivot[1] += 0.03 * hop(t, b, 0.24);
    // The tail brings the cap: it slips under the cloth of the table, hooks it, carries it round behind him up beside his head and tosses it over him; it falls over his eyes. A push with the sleeve: there!
    const takes = smooth((t - (c - 0.74)) / 0.50), toss = clamp01((t - (c - 0.24)) / 0.18), top = [SPOT.x + 0.01, G + 1.62, SPOT.z], side = [SPOT.x - 0.31, G + 1.20, SPOT.z - 0.02], bow = (n) => (1 - takes) ** 3 * CAPPED[n] + 3 * takes * (1 - takes) ** 2 * [-0.20, G + 0.40, -2.12][n] + 3 * takes ** 2 * (1 - takes) * [SPOT.x - 0.70, G + 0.62, SPOT.z - 0.40][n] + takes ** 3 * side[n], tip = [0, 1, 2].map(bow), drops = clamp01((t - (c - 0.06)) / 0.17) ** 1.6, shoved = after(t, c + 0.36, 0.2);
    C.at = [mix(tip[0], top[0], smooth(toss)), mix(tip[1], top[1], Math.sin(toss * Math.PI / 2)), mix(tip[2], top[2], toss)]; C.turn = [0.1 * (1 - takes), 0.3 + 3 * toss, -0.06 + 0.34 * Math.sin(Math.PI * takes) + 0.25 * takes * (1 - toss)]; C.on = t < c - 0.06 ? 0 : smooth((t - c + 0.06) / 0.06); C.lift = 0.19 * (1 - drops); C.fall = drops * (1 - shoved); C.tilt = 0.35 * shoved;
    P.tail.to = [tip[0] + 0.07 * smooth(toss * 1.4), tip[1] + 0.02 + 0.10 * smooth(toss * 1.4), tip[2]]; P.tail.hook = during(t, c - 1.02, c + 0.72, 0.27);
    // And back under the cloth at once: it sweeps the shoes out over the ground, one after the other, and lets go; they slide to his feet.
    P.fished = [0.07, 0].map((late) => clamp01((t - c - 0.10 - late) / 0.46)).map((u) => 1 - (1 - u) ** 1.9); { const [p, q] = [0, 1].map((n) => slides(n, Math.min(0.62, P.fished[n]))), w = smooth((t - (c - 0.14)) / 0.26), at = [0.01 + mix(p[0], q[0], 0.4), G + 0.055, -0.045 + mix(p[2], q[2], 0.4)]; P.tail.to = P.tail.to.map((v, n) => mix(v, at[n] + (n === 1 ? 0.28 * Math.sin(Math.PI * w) * (1 - w) : 0), w)); } P.look = mixAt(P.look, C.at, during(t, c - 0.50, c - 0.10, 0.14));
    const push = during(t, c + 0.12, c + 0.84, 0.26); P.hands[1] = over(P.hands[1], HANDS.brow(-1), push); P.head[0] -= 0.14 * during(t, c + 0.3, c + 0.8, 0.16) - 0.10 * during(t, c + 0.05, c + 0.4, 0.1);
    // One stamp for each shoe.
    const S = [d, d + 0.38], away = 0.12; S.forEach((at, n) => { const from = at - 0.26, u = clamp01((t - from) / 0.26); P.feet[n].to[1] += 0.17 * Math.sin(Math.PI * Math.min(1, u ** 1.4)); P.feet[n].to[2] += away * smooth(u) - away * after(t, end + 0.25 + 0.2 * n, 0.3); P.feet[n].to[0] += (n ? -1 : 1) * 0.009 * smooth(u); P.feet[n].tip += -0.3 * Math.sin(Math.PI * u); P.shoes[n] = t >= at - 0.03 ? 1 : 0; }); P.pivot[2] += 0.10 * after(t, d - 0.15, 0.4) - 0.10 * after(t, end + 0.2, 0.5); P.sink += 0.05 * (during(t, d - 0.02, d + 0.2, 0.08) + during(t, d + 0.36, d + 0.6, 0.08)); K.puff += during(t, d, d + 0.5, 0.1); P.sway[0] += -0.03 * during(t, d - 0.25, d + 0.02, 0.1) + 0.03 * during(t, d + 0.14, d + 0.4, 0.1);
    // How does it look? He looks for his hands: shakes the sleeves, and there they are.
    const search = during(t, end + 0.7, 6.2, 0.35), found = during(t, 5.95, 7.6, 0.25), sh = Math.sin(t * 13) * during(t, 5.1, 6.1, 0.2); P.hands = P.hands.map((h, n) => { const s = n ? -1 : 1; return over(over(h, hand([s * 0.215, 0.80 + 0.05 * sh * s, 0.255], [s * 0.35, 0.65 + 0.4 * sh * s, 0.6], [0, -0.6, 0.6], 'flat', [0.9, -0.6, 0]), search), HANDS.wide(s), found); }); P.look = mixAt(P.look, world.room([SPOT.x + 0.30 * Math.sin((t - end) * 2.1), 1.1, SPOT.z + 0.55]), during(t, end + 0.75, 5.9, 0.25)); P.pivot[1] += 0.035 * hop(t, 6.05, 0.26);
    const rest = after(t, 7.8, 0.5); P.hands = P.hands.map((h, n) => over(h, n ? HANDS.side(-1) : HANDS.hip(1), rest)); void M;
    P.face = moods('smile', ['oh', during(t, 0, 0.4, 0.1)], ['oh', during(t, b - 0.02, b + 0.34, 0.1)], ['puzzled', during(t, b + 0.38, c - 0.15, 0.14)], ['oh', during(t, c - 0.02, c + 0.5, 0.1)], ['grin', during(t, c + 0.5, end, 0.14)], ['proud', during(t, end + 0.05, end + 0.9, 0.18)], ['puzzled', during(t, end + 0.9, 5.95, 0.2)], ['laugh', during(t, 6.0, 7.2, 0.15)]); return P;
  }
  do_later(step, t, clock) { const P = atEase(clock, SPOT.x, SPOT.z); P.hands[0] = HANDS.hip(1); P.face = FACES.smile; return P; }

  /** The mouth sings with the notes. */
  sing(step, t, P) {
    let k = 0, n = 0; (step.notes ?? []).forEach(([from, to, much], j) => { if (t > from - 0.08 && t < to + 0.06) { const v = much * after(t, from - 0.05, 0.1) * (1 - after(t, to - 0.09, 0.12)); if (v > k) { k = v; n = j; } } }); if (k <= 0.03 || P.kurta.shut > 0.4) return; const m = P.face.mouth, hot = P.face.hot > 0.7 ? 1 : 0, round = hot ? 1.35 : [0.15, 0.5, 0.2, 0.75][n % 4], j = Math.min(1, k * 1.4); /* With a burning tongue he sings an "ooh", not a smile. */ P.face = { ...P.face, mouth: { ...m, open: hot ? mix(m.open, 0.80 + 0.20 * k, j) : mix(m.open * (1 - j), 0.72 * k * (0.86 + 0.14 * Math.sin(t * 9)), j), round: mix(m.round, round, j), pout: m.pout * (1 - j), up: mix(m.up, hot ? 0 : 0.85, j * 0.6), wide: mix(m.wide, hot ? 0 : 0.35 - 0.3 * round, j) } };
  }

  /** He was touched: at once, and another time in another way. */
  answer(step, t, { s, n }, P) {
    const e = during(s, 0, 1.55, 0.18), shake = Math.sin(s * 24) * Math.exp(-s * 1.2) * e, laugh = during(s, 0.02, 1.4, 0.12), free = 1 - smooth(P.busy); P.look = mixAt(P.look, [0, 1.24, 0.22], e); // Hands that are busy with his clothes go on with it.
    if (step.act === 'hello' && n) { // He swings like a bell.
      P.hands[1] = over(P.hands[1], HANDS.chest(-1), during(s, 0, 1.5, 0.22)); const a = -0.30 * Math.sin(s * 5.6) * smooth(s * 6) * (1 - smooth((s - 1.1) / 0.6)); const hookY = P.pivot[1] - Math.cos(P.roll) * (HIP + 0.075), hookX = P.pivot[0] + Math.sin(P.roll) * (HIP + 0.075); P.roll += a; P.pivot = [hookX - Math.sin(P.roll) * (HIP + 0.075), hookY + Math.cos(P.roll) * (HIP + 0.075), P.pivot[2]]; P.face = moods('grin', ['laugh', laugh]); return;
    }
    if (n) { // A hop, and the tail makes a loop. In the kurta: the cap falls over his eyes again.
      jump(P, s, 0.10, 0.36, 0.12); P.tail.up[2] += 3.6 * e; P.tail.side[1] += 0.7 * Math.sin(s * 12) * e; if (step.act === 'kurta' && P.cap.on > 0.9) { P.cap.fall = Math.max(P.cap.fall, during(s, 0.30, 1.05, 0.12)); P.hands[1] = over(P.hands[1], HANDS.brow(-1), during(s, 0.72, 1.35, 0.18)); P.cap.lift += 0.05 * hop(s, 0.12, 0.3); } P.hands = P.hands.map((h, i) => over(h, HANDS.wide(i ? -1 : 1), during(s, 0.0, 0.65, 0.14) * free * (1 - 0.45 * smooth(P.kurta.sleeves[0])))); P.pajama.puff += during(s, 0.1, 0.8, 0.15); P.face = moods('grin', ['laugh', laugh]); return;
    }
    // It tickles.
    P.sink += 0.035 * e; P.lean[2] += 0.10 * shake; P.lean[0] += 0.16 * e; P.head[2] += 0.16 * e; P.sway[0] += 0.014 * shake; P.hands = P.hands.map((h, i) => over(h, { ...HANDS.belly(i ? -1 : 1, s * 20), pole: [0.9, 0.1, -0.6] }, e * free * (1 - smooth(P.aim[i].k)))); P.face = moods('grin', ['laugh', laugh]);
  }

  /** Put it on him. `world`: { clock, blink: 0 to 1 }. */
  wear(P, world) {
    const m = this.mama, { b, place } = m, room = this.root.matrixWorld; if (!m.built) return; m.rest(); m.u.clock.value = world.now;
    place.rotation.set(0, P.turn, P.roll, 'YXZ'); place.position.set(0, -HIP, 0).applyQuaternion(place.quaternion).add(T0.fromArray(P.pivot)); b.hips.position.x += P.sway[0]; b.hips.position.y -= P.sink; b.hips.position.z += P.sway[2]; b.hips.rotation.set(...P.hips); b.spine.rotation.set(...P.lean.map((v) => v * 0.45)); b.chest.rotation.set(...P.lean.map((v) => v * 0.55)); m.fix();
    // The head follows his eyes a part of the way, and never so far that his face is lost.
    { const { chest } = b; T0.fromArray(P.look); chest.worldToLocal(T0).sub(T1.set(0, 0.384, 0.02)); const yaw = Math.max(-0.7, Math.min(0.7, Math.atan2(T0.x, Math.max(0.05, T0.z)))) * P.turns, tilt = -Math.max(-0.42, Math.min(0.42, Math.atan2(T0.y, Math.hypot(T0.x, T0.z)))) * 0.7, base = Math.cos(P.roll) >= 0 ? wrap(P.turn - toChild(P, world) + P.hips[1] + P.lean[1]) : 0, all = base + yaw + P.head[1], most = 0.48, y = Math.max(-1.15, Math.min(1.15, all > most ? most - base : all < -most ? -most - base : yaw + P.head[1])) * smooth((2.5 - Math.abs(base)) / 0.9); b.neck.rotation.set((tilt + P.head[0]) * 0.35, y * 0.35, P.head[2] * 0.4, 'YXZ'); b.head.rotation.set((tilt + P.head[0]) * 0.65, y * 0.65, P.head[2] * 0.6, 'YXZ'); } m.fix();
    P.hands.forEach((h, i) => { const q = P.aim[i].k > 0.001 ? this.aimed(P.aim[i], i, h) : h; m.reach(i, q.to, { pole: q.pole, f: q.f, n: q.n }); m.curl(i, h.hold); }); P.feet.forEach((f, i) => { const hip = m.home[i ? 'thighR' : 'thighL'].at.y - P.sink, [x, y, z] = f.to; m.stand(i, [x, Math.min(y, hip - Math.sqrt(Math.max(0, 0.029 - (z - P.sway[2]) ** 2))), z], f); }); /* While he holds the trousers before him, a touch on them is a touch on him. */ this.inHand = (P.pajama.held || 0) * (1 - (P.pajama.pegs || 0)); /* No foot comes so near to his hip that the knee turns over. */ { const at = (l, k) => (k < 0.5 ? mix(l[0], l[1], smooth(k * 2)) : mix(l[1], l[2], smooth(k * 2 - 1))); m.tail((k) => at(P.tail.up, k), (k) => at(P.tail.side, k)); if (P.tail.hook > 0.001) m.tailTo(T0.fromArray(P.tail.to).applyMatrix4(M0.copy(place.matrix).invert()).clone(), P.tail.hook); } m.settle(); void room;
    // Clothes.
    const c = this.clothes ??= new Clothes(m), J = P.pajama, K = P.kurta, inside = K.hung < 0.5; place.updateMatrix(); M0.copy(place.matrix).invert(); const toOwn = (v) => v.applyMatrix4(M0), hands = J.hands.map((h) => V(...h)); let round = null; if (J.pegs > 0.001) { // The two loops of its string go round the wood, and it hangs under it.
      const on = boughAt(PEG, world.heavy, V()), way = boughAt(PEG + 0.03, world.heavy, V()).sub(boughAt(PEG - 0.03, world.heavy, V())).normalize(), R = 0.112, low = 0.215, side = V(-way.z, 0, way.x).normalize(); [1, -1].forEach((s, i) => { const p = on.clone().addScaledVector(way, s * 0.186); p.y -= low; hands[i].lerp(toOwn(p), J.pegs); });
      round = (s, q) => { const a = (q * 2 - 1) * 2.25, l = Math.max(0, Math.abs(q * 2 - 1) - 0.62) / 0.38, p = on.clone().addScaledVector(way, s * 0.115); p.addScaledVector(side, -Math.sin(a) * R * -1 * (1 - 0.45 * l)); p.y += mix(Math.cos(a) * R, -low + 0.004, smooth(l)); return toOwn(p); }; }
    Q0.copy(place.quaternion).invert(); m.u.worn.value.set(inside ? (K.over < 0.05 ? 1 : K.over < 0.42 ? 0.6 : K.over < 0.91 ? 0.4 : 0) : 0, J.held < 0.5 && J.up > 0.96 ? 1 : 0, 0); m.dressed(m.u.worn.value.y < 0.5 ? 0 : m.u.worn.value.x > 0.75 ? 2 : 1); m.u.lost.value.set(...[0, 1].map((n) => (inside && K.over < 1.082 && K.sleeves[n] > 0.9 ? 1 : 0))); const ground = Math.cos(P.roll) > 0.95 ? (G + 0.012 - place.position.y) / TALL : -9; c.kurtaAt({ ...K, seen: K.seen > 0.05, lifted: 1 - smooth((K.seen - 0.05) / 0.9), drag: P.drag, sits: smooth(P.sits * 2.4), floor: ground + 0.004 }); c.pajamaAt({ ...J, tuck: inside ? (1 - smooth(K.over / 0.2)) * (1 - smooth(P.sits * 3)) : 0, seen: 1, hands, drag: P.drag, hung: J.pegs, round, down: V(0, -1, 0).applyQuaternion(Q0), out: V(0, 0, 1).applyQuaternion(Q0), floor: ground }); c.capAt({ ...P.cap, seen: 1 }); c.shoesAt(P.shoes, [0, 1].map((n) => slides(n, P.fished[n]).map((v, j) => (P.thrown.k > 0.5 ? P.thrown.at[n][j] : v)).concat(P.thrown.k > 0.5 ? P.thrown.at[n][4] : []))); m.settle();
    // The face; lids go quickly from open to shut and never rest between.
    const f = P.face, lids = Math.max(smooth((f.lids - 0.3) / 0.35), world.blink * (1 - f.happy)), child = T1.fromArray(P.look); place.worldToLocal(child); m.u.hot.value = f.hot; m.u.swell.value.set(...f.swell); m.face.show({ ...f, lids: [lids, lids], happy: smooth((f.happy - 0.2) / 0.4), look: m.look(child.x, child.y, child.z) });
  }
  /** A hand that goes to a place of the set (`near` 1: as far as it reaches, with its fingers there), or points to it with the whole arm (`near` 0). */
  aimed({ at, k, near }, i, h) {
    const m = this.mama, S = i ? 'R' : 'L', from = m.at(`arm${S}`, m.home[`arm${S}`].at, V()), to = V(...at).applyMatrix4(M0.copy(m.place.matrix).invert()), d = to.clone().sub(from), long = d.length() || 1, arm = m.size.arm + m.size.fore; d.divideScalar(long); const wrist = near > 0.5 ? to.clone().addScaledVector(d, -0.13).sub(from).clampLength(0.08, arm * 0.985).add(from) : from.clone().addScaledVector(d, arm * 0.93), down = V(0, -1, 0).applyQuaternion(Q0.copy(m.place.quaternion).invert()), n = near > 0.5 ? V(...h.n) : down.addScaledVector(d, -down.dot(d)).normalize(), e = smooth(k), blendTo = (a, b) => a.map((v, j) => mix(v, b[j], e));
    return { to: blendTo(h.to, wrist.toArray()), f: blendTo(h.f, near > 0.5 ? V(...h.f).multiplyScalar(0.5).add(d).toArray() : d.toArray()), n: blendTo(h.n, n.toArray()), pole: h.pole };
  }
  /** Where his middle and his face are, in the room of the set. */
  middle() {
    const p = this.mama.b.spine.getWorldPosition(V()).sub(this.root.position), [fx, fy] = this.faceAt(), k = this.inHand, y = p.y + 0.1 * Math.cos(this.mama.place.rotation.z), x0 = Math.min(p.x - 0.26 - 0.08 * k, fx - 0.17), x1 = Math.max(p.x + 0.26 + 0.18 * k, fx + 0.17), y0 = Math.min(y - 0.43 - 0.39 * k, fy - 0.18), y1 = Math.max(y + 0.43, fy + 0.18);
    this.wide = (x1 - x0) / 0.52; this.tall = (y1 - y0) / 0.86; return [(x0 + x1) / 2, (y0 + y1) / 2, p.z];
  }
  noseAt() { const p = this.mama.b.head.localToWorld(T0.set(0, 0.092, 0.21)).sub(this.root.position); return [p.x, p.y, p.z]; }
  faceAt() { const h = this.mama.b.head, p = h.localToWorld(T0.set(0, 0.12, 0.10)).sub(this.root.position); return [p.x, p.y, p.z]; }
  dispose() { this.mama.dispose(); }
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** How far he must turn to stand with his face to the child. */
export const toChild = (P, world) => { const [x, , z] = world.child; return Math.atan2(x - P.pivot[0], z - P.pivot[2]); };
const TAU2 = Math.PI * 2; export const mixAt = (a, b, k) => (k <= 0 ? a : a.map((v, i) => mix(v, b[i], k)));
/** Thumbs in the waistband. */
const grip2 = (s, up) => hand([s * 0.185, 0.560 + up, 0.090], [-s * 0.5, -0.55, 0.45], [-s * 0.7, 0, -0.6], 'fist', [1, 0, -0.3]);
