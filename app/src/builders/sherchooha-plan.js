/**
 * The score of The Lion and the Mouse: who does what, at which second of
 * which step. Played by `sherchooha` (sherchooha.js); plain numbers only.
 *
 * Places are in metres from the middle of the top of the stand: x to the
 * child's right, y up, z towards the child. A turn (`yaw`) of 0 looks at the
 * child, 90 to the child's right.
 *
 * A part is a list of changes: [second it begins, what it becomes, seconds it
 * takes (0.4)]. The first one is how the step opens, and is how the step
 * before it ended.
 */

/**
 * When the words are said, in seconds of the step's clip, in each language.
 * Read off the clips themselves (the silences between the phrases, and how
 * loud each twentieth of a second is). Nothing in the clips is changed.
 */
export const MARKS = {
  en: {
    3: { out: 0.35, run: 2.65 },
    4: { woke: 0.4, angry: 1.6, paw: 3.0, caught: 4.75 },
    5: { please: 0.35, pleaseEnd: 1.4, one: 2.6, end: 4.4 },
    6: { laughed: 0.4, how: 1.8, howEnd: 3.3, but: 3.6, go: 4.4 },
    7: { net: 2.35, caught: 3.95, cannot: 5.1 },
    8: { roars: [0.75, 1.75] },
    9: { heard: 0.8, ran: 2.0, there: 3.3, help: 4.0, helpEnd: 5.1 },
    10: { teeth: 1.0, snips: [2.95, 3.6, 4.22], hole: 4.9 },
    11: { out: 0.7, free: 2.35 },
    12: { thank: 0.3, thankEnd: 1.7, day: 2.8, friends: 3.95 },
    13: { kind: 0.35, small: 1.75, wasted: 3.8 },
  },
  hi: {
    3: { out: 0.3, run: 2.2 },
    4: { woke: 0.25, angry: 1.55, paw: 3.6, caught: 6.0 },
    5: { please: 1.25, pleaseEnd: 2.3, one: 2.85, end: 4.5 },
    6: { laughed: 0.4, how: 1.5, howEnd: 4.0, but: 4.6, go: 5.6 },
    7: { net: 2.1, caught: 4.0, cannot: 5.35 },
    8: { roars: [1.55, 2.75] },
    9: { heard: 2.6, ran: 4.2, there: 5.7, help: 7.2, helpEnd: 8.4 },
    10: { teeth: 1.4, snips: [3.66, 4.12, 4.66], hole: 5.55 },
    11: { out: 0.8, free: 2.65 },
    12: { thank: 1.35, thankEnd: 2.8, day: 3.35, friends: 4.3 },
    13: { kind: 0.45, small: 1.8, wasted: 5.0 },
  },
  mr: {
    3: { out: 0.3, run: 3.25 },
    4: { woke: 0.4, angry: 2.1, paw: 3.6, caught: 6.4 },
    5: { please: 1.65, pleaseEnd: 2.85, one: 3.4, end: 5.6 },
    6: { laughed: 0.4, how: 1.55, howEnd: 4.0, but: 4.8, go: 6.1 },
    7: { net: 3.1, caught: 5.0, cannot: 6.7 },
    8: { roars: [1.3, 2.6] },
    9: { heard: 0.9, ran: 3.0, there: 4.5, help: 6.3, helpEnd: 7.6 },
    10: { teeth: 1.6, snips: [4.76, 5.38, 6.3], hole: 7.05 },
    11: { out: 0.7, free: 2.55 },
    12: { thank: 1.8, thankEnd: 3.8, day: 4.6, friends: 5.9 },
    13: { kind: 0.3, small: 2.85, wasted: 6.15 },
  },
  or: {
    3: { out: 0.4, run: 3.35 },
    4: { woke: 0.6, angry: 2.0, paw: 3.6, caught: 6.2 },
    5: { please: 1.2, pleaseEnd: 3.1, one: 3.6, end: 5.8 },
    6: { laughed: 0.6, how: 1.85, howEnd: 4.9, but: 5.6, go: 6.6 },
    7: { net: 3.1, caught: 4.6, cannot: 6.15 },
    8: { roars: [2.0, 3.6] },
    9: { heard: 1.3, ran: 3.05, there: 4.8, help: 6.5, helpEnd: 8.0 },
    10: { teeth: 1.0, snips: [4.05, 4.48, 4.86], hole: 5.9 },
    11: { out: 0.7, free: 3.0 },
    12: { thank: 1.8, thankEnd: 3.7, day: 4.1, friends: 5.5 },
    13: { kind: 0.4, small: 2.7, wasted: 5.95 },
  },
};

/* ------------------------------------------------------------ the poses -- */

/**
 * The lion's, in his own metres (he looks along +z; x is his left). Heights
 * and places of his hips, chest and head, how his head is turned (down, to
 * his left, tipped), where each paw (R is on the child's side) and foot is,
 * how far his thighs are folded, and how his tail lies.
 */
export const LION_POSES = {
  sleep: { hip: [0.33, -0.62], chest: [0.36, 0.06], arch: [0.03], head: [-0.02, 0.4, 0.6], turn: [4, -40, -9], pawR: [-0.36, 0, 0.86], pawL: [0.3, 0, 0.98], footR: [-0.42, 0, -0.28], footL: [0.42, 0, -0.3], fold: [1], tailA: [-0.3, 0.06, -1.15], tailB: [-0.66, 0.07, -0.72] },
  sphinx: { hip: [0.34, -0.62], chest: [0.46, 0.06], arch: [0.02], head: [0, 0.98, 0.3], turn: [2, -44, 0], pawR: [-0.28, 0, 0.72], pawL: [0.26, 0, 0.76], footR: [-0.42, 0, -0.28], footL: [0.42, 0, -0.3], fold: [1], tailA: [-0.2, 0.08, -1.15], tailB: [-0.55, 0.12, -0.95] },
  sit: { hip: [0.36, -0.36], chest: [0.8, 0.02], arch: [0], head: [0, 1.31, 0.2], turn: [4, -46, 0], pawR: [-0.2, 0, 0.3], pawL: [0.2, 0, 0.32], footR: [-0.36, 0, 0.0], footL: [0.36, 0, 0.0], fold: [1], tailA: [-0.2, 0.08, -0.95], tailB: [-0.62, 0.14, -0.72] },
  stand: { hip: [0.78, -0.5], chest: [0.8, 0.14], arch: [0], head: [0, 1.24, 0.42], turn: [4, -46, 0], pawR: [-0.2, 0, 0.2], pawL: [0.2, 0, 0.22], footR: [-0.2, 0, -0.54], footL: [0.2, 0, -0.52], fold: [0], tailA: [0, 0.7, -1.2], tailB: [-0.12, 1.15, -1.18] },
  caught: { hip: [0.38, -0.55], chest: [0.5, 0.04], arch: [0.04], head: [0, 0.98, 0.24], turn: [4, -46, 0], pawR: [-0.26, 0, 0.5], pawL: [0.26, 0, 0.54], footR: [-0.38, 0, -0.25], footL: [0.38, 0, -0.27], fold: [1], tailA: [-0.2, 0.08, -0.95], tailB: [-0.5, 0.1, -0.7] },
  roar: { hip: [0.36, -0.52], chest: [0.6, 0.02], arch: [0.02], head: [0, 1.08, 0.12], turn: [-30, -40, 0], pawR: [-0.26, 0, 0.42], pawL: [0.26, 0, 0.46], footR: [-0.38, 0, -0.25], footL: [0.38, 0, -0.27], fold: [1], tailA: [-0.2, 0.08, -0.95], tailB: [-0.5, 0.2, -0.75] },
  through: { hip: [0.7, -0.5], chest: [0.6, 0.18], arch: [0.05], head: [0, 0.82, 0.56], turn: [8, -34, 0], pawR: [-0.2, 0, 0.3], pawL: [0.2, 0, 0.32], footR: [-0.2, 0, -0.54], footL: [0.2, 0, -0.52], fold: [0.2], tailA: [0, 0.6, -1.15], tailB: [-0.1, 0.8, -1.25] },
  stretch: { hip: [0.86, -0.46], chest: [0.44, 0.26], arch: [-0.04], head: [0, 0.84, 0.58], turn: [-10, -42, 0], pawR: [-0.26, 0, 0.88], pawL: [0.26, 0, 0.9], footR: [-0.2, 0, -0.54], footL: [0.2, 0, -0.52], fold: [0], tailA: [0, 1.0, -1.0], tailB: [-0.1, 1.45, -0.85] },
  bow: { hip: [0.78, -0.5], chest: [0.52, 0.2], arch: [0.02], head: [-0.04, 0.44, 0.7], turn: [6, -26, 0], pawR: [-0.3, 0, 0.46], pawL: [0.34, 0, 0.5], footR: [-0.2, 0, -0.54], footL: [0.2, 0, -0.52], fold: [0], tailA: [0, 0.8, -1.2], tailB: [-0.12, 1.25, -1.1] },
};

/** The mouse's, in his own metres (0.6 tall to the tips of his ears). */
export const MOUSE_POSES = {
  up: { hip: [0.13, -0.02], chest: [0.255, 0], head: [0, 0.4, 0.02], turn: [4, 0, 0], handR: [-0.09, 0.2, 0.09], handL: [0.09, 0.2, 0.09], footR: [-0.07, 0, 0.04], footL: [0.07, 0, 0.04], tailA: [0.03, -0.24], tailB: [0.2, -0.36, 0.05] },
  plead: { hip: [0.13, -0.02], chest: [0.25, 0.01], head: [0, 0.395, 0.03], turn: [-6, 0, 0], handR: [-0.022, 0.235, 0.135], handL: [0.022, 0.235, 0.135], footR: [-0.07, 0, 0.05], footL: [0.07, 0, 0.05], tailA: [0.03, -0.24], tailB: [0.05, -0.36, 0.1] },
  duck: { hip: [0.11, -0.12], chest: [0.12, 0.05], head: [0, 0.18, 0.16], turn: [-6, 0, 0], handR: [-0.1, 0.03, 0.2], handL: [0.1, 0.03, 0.2], footR: [-0.09, 0, -0.06], footL: [0.09, 0, -0.06], tailA: [0.03, -0.22], tailB: [0.04, -0.36, 0.1] },
  run: { hip: [0.14, -0.13], chest: [0.145, 0.08], head: [0, 0.235, 0.2], turn: [2, 0, 0], handR: [-0.055, 0.03, 0.13], handL: [0.055, 0.03, 0.13], footR: [-0.075, 0, -0.1], footL: [0.075, 0, -0.1], tailA: [0.16, -0.2], tailB: [0.2, -0.44, 0] },
  bite: { hip: [0.14, -0.05], chest: [0.26, 0.03], head: [0, 0.375, 0.1], turn: [2, 0, 0], handR: [-0.05, 0.3, 0.2], handL: [0.05, 0.25, 0.2], footR: [-0.075, 0, 0.02], footL: [0.075, 0, 0.02], tailA: [0.03, -0.24], tailB: [0.22, -0.36, 0.06] },
  sit: { hip: [0.12, -0.02], chest: [0.235, -0.01], head: [0, 0.375, 0.02], turn: [4, 0, 0], handR: [-0.06, 0.17, 0.11], handL: [0.06, 0.17, 0.11], footR: [-0.09, 0.01, 0.11], footL: [0.09, 0.01, 0.11], tailA: [0.02, -0.2], tailB: [0.04, -0.3, 0.16] },
};

/* ----------------------------------------------------------- the places -- */

/** Where he lies and sits, under the tree; and how he is turned. */
const L = [-0.62, 0, -0.12], LY = 58;
/** Where he stands when he is free: a step out of the net. */
const F = [-0.12, 0, -0.1], FY = 50;
/** The mouse's places: before the lion's nose; by the lion as the story opens; the back of the stand, where he comes up from below. */
const CAUGHT = [0.5, 0, 0.46];
const BESIDE = [0.92, 0, 0.32];
const EDGE = [1.42, 0, -0.62], UNDER = [1.5, -0.76, -1.16];
/** Beside the net, at its front, where the ropes are that he bites; and out of the lion's way. */
const AT_NET = [0.38, 0, 0.3], ASIDE = [1.12, 0, 0.3];

/** The net: the lion it lies over, the hole in it (degrees round from the child, degrees up, how wide), the three ropes across the hole (degrees round), the tree it falls from, and where it sinks to. */
export const NET = {
  lion: { at: L, yaw: LY },
  hole: { round: 56, lift: 20, r: 0.5 },
  ropes: [76, 58, 40],
  /** Where his face looks out of it. */
  face: [-0.22, 0.9, 0.52],
  from: [-0.7, 1.55, -0.45],
  heap: [-0.85, -0.3],
};

/** A place on the sleeping lion: `z` along him, `y` up, `x` to his left, as a place on the stand. */
const on = (x, y, z) => { const a = (LY * Math.PI) / 180; const X = x * 0.96, Z = z * 0.96; return [L[0] + X * Math.cos(a) + Z * Math.sin(a), y, L[2] - X * Math.sin(a) + Z * Math.cos(a)]; };

const STAY = (p) => [[0, p]];

/** How a sleeping lion is, all but his pose. */
const asleep = { at: STAY(L), yaw: STAY(LY), sleep: STAY(1) };

/* ----------------------------------------------------------- the score -- */

const STEPS = {
  /* Hello: they sit side by side and greet the child; the mouse waves both hands and hops at his name. */
  1: () => ({
    lion: { at: STAY(L), yaw: STAY(LY), pose: [[0, 'sit']], joy: [[0, 0], [5.0, 1, 0.2], [6.4, 0, 0.2]], jaw: [[0, 0], [0.6, 0.35], [2.2, 0], [4.9, 0.45], [6.6, 0.1]], tilt: [[0, 0], [2.6, -8, 0.7], [4.4, 5, 0.7]], wag: [[0, 0.5], [4.8, 1]], ears: [[0, 0.4]], nod: [[0, 0], [0.7, 8, 0.3], [1.1, 0, 0.4]] },
    mouse: { path: STAY(BESIDE), pose: [[0, 'up']], face: STAY(-14), cheer: [[0, 0], [0.5, 1, 0.3], [2.4, 0, 0.4], [5.3, 1, 0.25], [7.6, 0, 0.4]], hop: [[0, 0], [0.6, 1, 0.2], [2.2, 0, 0.3], [5.3, 1, 0.2], [7.2, 0, 0.3]], jaw: [[0, 0.2], [0.6, 0.7], [2.4, 0.15], [5.3, 0.7], [7.4, 0.15]], ears: [[0, 0.6]], look: [[0, 0], [2.9, -46, 0.4], [4.6, 0, 0.4]] },
  }),
  /* The mouse scampers off to play; the lion yawns, lies down and is fast asleep under his tree. */
  2: () => ({
    lion: { at: STAY(L), yaw: STAY(LY), pose: [[0, 'sit'], [0.15, 'sphinx', 0.8], [0.85, 'sleep', 0.9]], jaw: [[0, 0.1], [0.05, 0.8, 0.35], [0.75, 0, 0.5]], shut: [[0, 0], [0.1, 1, 0.3]], sleep: [[0, 0], [0.8, 1, 0.8]] },
    mouse: { path: [[0, BESIDE], [0.15, BESIDE], [0.9, EDGE], [1.2, UNDER]], pose: [[0, 'up']], face: STAY(120) },
    zzz: [[0, 0], [1.7, 1, 0.6]],
  }),
  /* The mouse pops up at the back, comes down to the front and dances; at "ran" he is off: up the lion's back, over his mane, down his nose, and up and over again. */
  3: ({ out, run: r }) => {
    // In a language that says "ran" late he runs a little faster, so that he is back in time.
    const k = Math.min(1, (9.1 - r) / 6.35), q = (x) => r + x * (x > 0 ? k : 1);
    const rump = on(-0.02, 0.665, -0.74), back = on(-0.02, 0.715, -0.2), mane = on(-0.02, 0.96, 0.5), nose = on(-0.24, 0.62, 0.92), ground = [0.66, 0, 0.42];
    return {
      lion: { ...asleep, pose: [[0, 'sleep']], ears: [[0, 0], [q(2.2), 0.6, 0.2], [q(2.7), 0, 0.4]], nod: [[0, 0], [q(2.75), 5, 0.15], [q(3.1), 0, 0.4], [q(4.0), 5, 0.15], [q(4.4), 0, 0.4]] },
      mouse: {
        path: [[0, UNDER], [out - 0.3, UNDER], [out + 0.05, EDGE, 0, 1, 0.1], [out + 0.45, EDGE], [out + 1.25, [0.86, 0, 0.46], 0, 1], [r, [0.86, 0, 0.46]],
          [q(0.45), [0.2, 0, 0.66]], [q(0.95), [-0.9, 0, 0.44]], [q(1.3), on(-0.3, 0.25, -1.05)], [q(1.6), rump], [q(2.15), back], [q(2.6), mane], [q(3.0), nose], [q(3.3), ground],
          [q(3.7), [0.86, 0, 0.3]], [q(4.05), nose], [q(4.5), mane, 0, 1], [q(5.6), mane], [q(6.0), nose], [q(6.35), CAUGHT, 0, 1]],
        pose: [[0, 'up'], [q(6.3), 'sit', 0.3]], face: [[0, -20], [q(4.4), 0, 0.3], [q(6.2), -18, 0.3]],
        cheer: [[0, 0], [out + 1.3, 1, 0.2], [q(-0.35), 0, 0.3], [q(4.6), 1, 0.2], [q(5.4), 0, 0.2]], hop: [[0, 0], [out + 1.3, 1, 0.2], [q(-0.3), 0, 0.2], [q(4.6), 0.8, 0.2], [q(5.3), 0, 0.2]],
        jaw: [[0, 0.1], [out + 1.2, 0.7], [q(6), 0.5]], joy: [[0, 0], [q(4.6), 1, 0.1], [q(5.4), 0, 0.1]], ears: [[0, 1], [out + 0.6, 0.5]],
      },
      zzz: [[0, 1], [q(2.2), 0, 0.3], [q(6.6), 1, 0.5]],
    };
  },
  /* His eyes open, his head comes up; a frown and a puff of breath; then his big paw comes down, softly, over the mouse. */
  4: ({ woke, angry, paw, caught }) => ({
    lion: {
      at: STAY(L), yaw: STAY(LY), sleep: [[0, 1], [woke, 0, 0.3]], pose: [[0, 'sleep'], [woke + 0.25, 'sphinx', 0.7]],
      wide: [[0, 0], [woke + 0.2, 1, 0.3], [angry, 0, 0.3]], brow: [[0, 0], [woke + 0.2, -0.3, 0.3], [angry, 1, 0.35]], lid: [[0, 0], [angry, 0.9, 0.35]], puff: [[0, 0], [angry, 1, 0.25]],
      ears: [[0, 0], [woke + 0.2, 0.8, 0.2], [angry, -0.5, 0.3]], look: [[0, 0], [woke + 0.5, 6, 0.4], [paw, 22, 0.4]], nod: [[0, 0], [angry, -5, 0.3], [paw, 13, 0.5]],
      gaze: [[0, [0, 0]], [paw, [0.7, -0.6], 0.4]], wag: [[0, 0], [angry, 0.9, 0.3]],
      reach: [[0, 0], [paw, 1, 0.8]], reachAt: [[0, [0.3, 0.75, 0.3]], [paw + 0.5, [0.42, 0.56, 0.5], 0.6], [caught - 0.45, [0.26, 0.22, 0.27], 0.5]], pawTip: [[0, 0], [paw, -0.8, 0.6], [caught - 0.4, 0.12, 0.4]],
    },
    mouse: {
      path: STAY(CAUGHT), pose: [[0, 'sit'], [woke + 0.4, 'up', 0.3], [caught - 0.35, 'duck', 0.35]], face: [[0, -18], [woke + 0.6, -62, 0.3], [paw + 0.3, -30, 0.3], [caught - 0.3, -8, 0.3]],
      look: [[0, 0], [woke + 0.6, 0]], nod: [[0, 0], [woke + 0.6, -14, 0.3], [caught - 0.3, -4, 0.3]], jaw: [[0, 0.5], [woke + 0.3, 0.1], [angry, 0.55, 0.2]], brow: [[0, 0], [woke + 0.6, -1, 0.3]], wide: [[0, 0], [woke + 0.4, 1, 0.2]],
      ears: [[0, 0.5], [woke + 0.3, 1, 0.2], [angry, -0.7, 0.3]], shake: [[0, 0], [angry + 0.1, 1, 0.3]],
    },
    breaths: [angry + 0.15, angry + 0.95],
    zzz: [[0, 1], [woke - 0.2, 0, 0.3]],
  }),
  /* The mouse stands between the toes with his hands together, and begs; at "one day" a thought comes: a tiny mouse helping a lion. */
  5: ({ please, pleaseEnd, one, end }) => ({
    lion: {
      at: STAY(L), yaw: STAY(LY), pose: [[0, 'sphinx']], brow: [[0, 1], [please + 0.5, 0.35, 0.8], [one, -0.35, 0.8]], lid: [[0, 0.9], [please + 0.5, 0.35, 0.8], [one, 0, 0.6]], puff: [[0, 1], [please, 0, 0.8]],
      ears: [[0, -0.5], [please, 0.4, 0.6]], look: [[0, 22]], nod: [[0, 13]], tilt: [[0, 0], [one, 12, 0.8]], gaze: [[0, [0.7, -0.6]]], wag: [[0, 0.3]],
      reach: STAY(1), reachAt: [[0, [0.26, 0.22, 0.27]], [0.1, [0.29, 0.0, 0.34], 0.5]], pawTip: [[0, 0.12], [0.1, 0, 0.4]],
    },
    mouse: {
      path: [[0, CAUGHT], [0.1, CAUGHT], [0.45, [0.63, 0, 0.5], 0, 1]], pose: [[0, 'duck'], [0.05, 'plead', 0.4]], face: [[0, -8], [0.1, -40, 0.4], [one, -14, 0.4], [end + 0.2, -44, 0.4]],
      nod: [[0, -4], [0.1, -12, 0.4], [one, -2, 0.4], [end + 0.2, -12, 0.4]], talk: [[please, pleaseEnd], [one, end]], brow: [[0, -1]], wide: [[0, 1], [one, 0.5]], ears: [[0, -0.7], [0.2, -0.45, 0.4], [one, 0.4, 0.4]],
      shake: [[0, 1], [one, 0, 0.5]], rub: [[0, 0], [0.4, 1, 0.3]],
    },
    thought: [[0, 0], [one, 1, 0.45]], thoughtAt: [1.55, 1.12, 0.05], thoughtWide: 1.2, thoughtFrom: [0.74, 0.62, 0.42], thoughtTo: [1.22, 0.8, 0.1],
  }),
  /* He laughs with his whole body, looks at so little a helper; then the paw comes up, and the mouse runs free, and waves. */
  6: ({ laughed, how, howEnd, but, go }) => ({
    lion: {
      at: STAY(L), yaw: STAY(LY), pose: [[0, 'sphinx'], [go + 0.7, 'sit', 0.9]], laugh: [[0, 0], [laughed, 1, 0.25], [how - 0.1, 0, 0.3], [howEnd - 0.1, 0.8, 0.2], [but + 0.1, 0, 0.3]],
      look: [[0, 22], [laughed, 2, 0.3], [how, 20, 0.3], [howEnd, 4, 0.3], [but, 20, 0.3], [go + 0.9, 12, 0.6]], nod: [[0, 13], [laughed, -16, 0.3], [how - 0.1, 12, 0.35], [howEnd, -12, 0.3], [but, 10, 0.3], [go + 0.8, 0, 0.6]],
      talk: [[how, howEnd - 0.1]], brow: [[0, -0.35], [laughed, 0, 0.3]], ears: [[0, 0.4]], gaze: [[0, [0.7, -0.6]], [go + 0.8, [0.6, -0.1], 0.5]], wag: [[0, 0.3], [laughed, 1]], tilt: [[0, 12], [laughed, 0, 0.3]], jaw: [[0, 0], [go + 1.2, 0.3]],
      reach: [[0, 1], [go + 0.9, 0, 0.7]], reachAt: [[0, [0.29, 0.0, 0.34]], [but + 0.1, [0.2, 0.44, 0.44], Math.max(0.5, go - but - 0.1)]], pawTip: [[0, 0], [but + 0.1, -0.7, 0.5]],
    },
    mouse: {
      path: [[0, [0.63, 0, 0.5]], [go, [0.63, 0, 0.5]], [go + 0.5, [1.12, 0, 0.5]], [go + 1.0, [1.5, 0, 0.16], 0, 1], [20, [1.5, 0, 0.16]]], pose: [[0, 'plead'], [but, 'up', 0.4]], face: [[0, -44], [go + 1.0, -34, 0.3]],
      nod: [[0, -12], [go, 0, 0.3]], brow: [[0, -1], [but + 0.3, 0, 0.4]], wide: [[0, 0.5]], ears: [[0, 0.4], [laughed, -0.3, 0.3], [but + 0.3, 0.8, 0.3]], shake: [[0, 0], [laughed, 0.7, 0.2], [how, 0, 0.3]], rub: [[0, 1], [how, 0, 0.3]],
      cheer: [[0, 0], [go + 1.1, 1, 0.25]], hop: [[0, 0], [go + 1.1, 1, 0.2], [go + 2.6, 0, 0.3]], jaw: [[0, 0], [go + 0.9, 0.7, 0.3]],
    },
    thought: [[0, 1], [0.05, 0, 0.3]], thoughtAt: [1.55, 1.12, 0.05], thoughtWide: 1.2, thoughtFrom: [0.74, 0.62, 0.42], thoughtTo: [1.22, 0.8, 0.1],
  }),
  /* The light goes down and comes up; out of the tree a net drops on the lion. He pushes, and pushes, and cannot get out. */
  7: ({ net, caught, cannot }) => ({
    lion: {
      at: STAY(L), yaw: STAY(LY), pose: [[0, 'sit'], [net + 0.36, 'caught', 0.4]], look: [[0, 12], [0.2, 0, 0.5]], jaw: [[0, 0.3], [0.3, 0, 0.4], [net + 0.3, 0.6, 0.2], [caught + 0.4, 0.1, 0.4]], wide: [[0, 0], [net + 0.3, 1, 0.2]], brow: [[0, 0], [net + 0.4, -0.9, 0.3]],
      ears: [[0, 0.4], [net + 0.3, -0.6, 0.2]], strain: [[0, 0], [caught - 0.1, 1, 0.3], [caught + 0.75, 0.1, 0.2], [cannot, 1, 0.2], [cannot + 1.6, 0, 0.5]], gaze: [[0, [0.6, -0.1]], [0.2, [0, 0], 0.4], [net - 0.1, [0, 0.8], 0.2], [net + 0.7, [0, 0], 0.3]],
      nod: [[0, 0], [net - 0.15, -12, 0.25], [net + 0.45, 4, 0.3], [cannot + 1.7, 14, 0.6]], wag: [[0, 0.5], [net, 0, 0.3]],
    },
    mouse: { path: [[0, [1.5, 0, 0.16]], [0.1, [1.5, 0, 0.16]], [0.65, EDGE], [0.95, UNDER]], pose: [[0, 'up']], face: STAY(-34), cheer: [[0, 1], [0.05, 0, 0.2]] },
    net: { from: net - 0.02, falls: net, strain: [[0, 0], [caught - 0.1, 1, 0.3], [caught + 0.75, 0.1, 0.2], [cannot, 1.2, 0.2], [cannot + 1.6, 0, 0.5]] },
    sun: [[0, 0], [0.1, 1, 0.75], [0.95, 0, 0.75]],
  }),
  /* He throws back his head and roars, twice; the roar goes out in the air. */
  8: ({ roars: [one, two] }) => ({
    lion: {
      at: STAY(L), yaw: STAY(LY), pose: [[0, 'caught'], [one - 0.3, 'roar', 0.3], [one + 0.72, 'caught', 0.25], [two - 0.28, 'roar', 0.28], [two + 1.3, 'caught', 0.5]], brow: [[0, -0.9]], ears: [[0, -0.6]], wide: [[0, 1], [0.1, 0]],
      nod: [[0, 14], [0.1, 0, 0.3], [two + 1.6, 12, 0.6]], jaw: [[0, 0.1], [one - 0.15, 1, 0.2], [one + 0.7, 0.1, 0.2], [two - 0.15, 1, 0.2], [two + 1.25, 0.1, 0.4]], strain: [[0, 0]],
    },
    mouse: { path: STAY(UNDER), pose: [[0, 'up']] },
    net: { strain: [[0, 0], [one - 0.1, 0.5, 0.2], [one + 0.7, 0], [two - 0.1, 0.5, 0.2], [two + 1.2, 0]] },
    roars: [one, two, two + 0.62], roarWay: 0.3, calls: two,
  }),
  /* Far off at the back, two ears come up, then the mouse; he listens, runs all the way in, and says it. */
  9: ({ heard, ran, there, help, helpEnd }) => ({
    lion: {
      at: STAY(L), yaw: STAY(LY), pose: [[0, 'caught']], brow: [[0, -0.9], [there, -0.4, 0.4], [helpEnd, 0, 0.4]], ears: [[0, -0.6], [ran + 0.4, 0.6, 0.3]], nod: [[0, 12], [ran + 0.3, 4, 0.4]], look: [[0, 0], [ran + 0.3, 26, 0.4]], gaze: [[0, [0, 0]], [ran + 0.3, [0.7, -0.5], 0.4]],
      jaw: [[0, 0.1], [helpEnd, 0.35, 0.3]], wag: [[0, 0], [help, 0.7]],
    },
    mouse: {
      path: [[0, UNDER], [0.1, UNDER], [Math.min(0.55, heard), EDGE, 0, 1, 0.08], [ran, EDGE], [ran + 0.45, [1.35, 0, 0.1]], [Math.max(ran + 1.1, there), [0.86, 0, 0.5], 0, 1]], pose: [[0, 'up']], face: [[0, -30], [ran, -60, 0.3], [there + 0.3, -52, 0.3], [help + 0.2, -22, 0.4]],
      ears: [[0, 1]], tilt: [[0, 0], [heard, 14, 0.3], [heard + 0.7, -12, 0.3], [ran - 0.2, 0, 0.2]], wide: [[0, 0.8]], cheer: [[0, 0], [help, 0.9, 0.3], [helpEnd, 0.2, 0.4]], hop: [[0, 0], [help, 0.8, 0.2], [helpEnd - 0.2, 0, 0.3]], talk: [[help, helpEnd]],
      nod: [[0, 0], [there + 0.2, -8, 0.3]],
    },
    net: { strain: [[0, 0]] },
  }),
  /* He takes a rope in his hands and bites: snip, snip, snip, each rope at its word; and the hole opens. */
  10: ({ teeth, snips, hole }) => ({
    lion: {
      at: STAY(L), yaw: STAY(LY), pose: [[0, 'caught']], brow: [[0, 0]], look: [[0, 26], [0.3, 20, 0.4], [hole, 24, 0.5]], nod: [[0, 4], [snips[0], 9, 0.4]], gaze: [[0, [0.7, -0.5]]], ears: [[0, 0.6]], jaw: [[0, 0.35], [0.4, 0, 0.3], [hole, 0.55, 0.3]], wag: [[0, 0.7]], wide: [[0, 0], [snips[0], 0.6, 0.1]], joy: [[0, 0], [hole + 0.5, 1, 0.1], [hole + 1.5, 0, 0.1]],
    },
    mouse: {
      path: [[0, [0.86, 0, 0.5]], [0.15, [0.86, 0, 0.5]], [0.5, AT_NET, 0, 1], [snips[0] + 0.12, AT_NET], [snips[1] - 0.1, [0.33, 0, 0.44], 0, 1], [snips[1] + 0.1, [0.33, 0, 0.44]], [snips[2] - 0.08, [0.2, 0, 0.58], 0, 1], [snips[2] + 0.25, [0.2, 0, 0.58]], [Math.max(hole, snips[2] + 0.6), [0.86, 0, 0.5], 0, 1]],
      jump: [[0, 0], [0.5, 1, 0.1], [snips[2] + 0.15, 0, 0.1]], pose: [[0, 'up'], [0.3, 'bite', 0.4], [snips[2] + 0.2, 'up', 0.3]], face: [[0, -22], [0.4, -64, 0.3], [hole - 0.1, -26, 0.3]],
      gnaw: [[0, 0], [teeth - 0.3, 1, 0.2], [snips[0] - 0.2, 0, 0.1]], bites: snips, jaw: [[0, 0.1], [snips[0] - 0.32, 0.9, 0.15], [snips[0] + 0.1, 0.2, 0.1], [snips[1] - 0.25, 0.9, 0.12], [snips[1] + 0.1, 0.2, 0.1], [snips[2] - 0.24, 0.9, 0.12], [snips[2] + 0.12, 0.2, 0.1], [hole, 0.7, 0.2]],
      ears: [[0, 1], [0.4, 0.3]], cheer: [[0, 0.2], [0.2, 0, 0.2], [hole, 1, 0.25], [hole + 2.2, 0.2, 0.4]], hop: [[0, 0], [hole, 1, 0.2], [hole + 1.8, 0, 0.3]],
    },
    net: { snaps: snips, hole: [[0, 0], [snips[0], 0.2, 0.18], [snips[1], 0.4, 0.18], [snips[2], 0.62, 0.2], [hole, 1.3, 0.6]], strain: [[0, 0]] },
  }),
  /* The lion steps out through the hole, the net sinks behind him; free, he stretches long and shakes his mane. */
  11: ({ out, free }) => ({
    lion: {
      at: [[0, L], [out, F, Math.max(1.3, free - out - 0.1)]], yaw: [[0, LY], [out + 0.6, FY, 1]], pose: [[0, 'caught'], [out - 0.45, 'through', 0.55], [free - 0.35, 'stand', 0.5], [free + 1.2, 'stretch', 0.7], [free + 2.9, 'stand', 0.6]], walk: [[0, 0], [out, 1, 0.3], [free - 0.3, 0, 0.3]],
      look: [[0, 24], [out, 0, 0.5]], nod: [[0, 9], [out, 0, 0.4], [free, -8, 0.4], [free + 1.2, 0, 0.4]], jaw: [[0, 0.55], [free, 0.7, 0.3], [free + 1.3, 0.8, 0.4], [free + 2.7, 0.35, 0.4]], joy: [[0, 0], [free + 0.2, 1, 0.1], [free + 2.9, 0, 0.1]], ears: [[0, 0.6]], wag: [[0, 0.7], [free, 1.2, 0.3]], tilt: [[0, 0]],
      strain: [[0, 0], [free + 0.15, 0.9, 0.2], [free + 1.0, 0, 0.3]],
    },
    mouse: {
      path: [[0, [0.86, 0, 0.5]], [0.1, [0.86, 0, 0.5]], [0.6, ASIDE, 0, 1]], pose: [[0, 'up']], face: [[0, -26], [0.6, -40, 0.3]], cheer: [[0, 0.2], [free, 1, 0.25], [free + 3, 0.2, 0.4]], hop: [[0, 0], [free, 1, 0.2], [free + 2.8, 0, 0.4]], jaw: [[0, 0.7]], ears: [[0, 0.6]], nod: [[0, 0], [0.7, -10, 0.3]],
    },
    net: { cut: true, hole: [[0, 1.3], [out + 0.1, 1.5, 0.6]], slump: [[0, 0], [free - 0.55, 1, 0.9]], strain: [[0, 0]] },
  }),
  /* He bows his big head down to the mouse and thanks him; the mouse climbs his nose to his mane; up they go together, and a heart. */
  12: ({ thank, thankEnd, day, friends }) => ({
    lion: {
      at: STAY(F), yaw: STAY(FY), pose: [[0, 'stand'], [0.05, 'bow', 0.9], [Math.max(day + 1.0, friends - 0.3), 'stand', 1.0]], look: [[0, 0]], jaw: [[0, 0.35], [0.2, 0.1, 0.3], [friends + 0.6, 0.4, 0.3]], talk: [[Math.max(thank, 0.5), thankEnd + 0.1]], brow: [[0, 0], [0.2, -0.4, 0.4], [day, 0, 0.4]],
      gaze: [[0, [0, 0]], [0.3, [0.6, 0], 0.3], [day, [0, 0.4], 0.4], [friends + 0.6, [0, 0], 0.4]], joy: [[0, 0], [friends + 0.7, 1, 0.1], [friends + 2.6, 0, 0.1]], ears: [[0, 0.6]], wag: [[0, 1]], tilt: [[0, 0]],
    },
    mouse: {
      path: [[0, ASIDE], [0.15, ASIDE], [0.75, [0.98, 0, 0.42], 0, 1], [day - 0.1, [0.98, 0, 0.42]], [day + 0.4, [0.4, 0.06, 0.16], 'head'], [day + 0.95, [0.0, 0.43, 0.06], 'head', 1], [30, [0.0, 0.43, 0.06], 'head']],
      pose: [[0, 'up'], [day + 0.9, 'sit', 0.3]], face: [[0, -40], [0.7, -62, 0.3], [day + 0.8, 0, 0.4]], nod: [[0, -10], [0.8, 0, 0.4], [day + 0.9, 24, 0.4]], jaw: [[0, 0.7], [0.4, 0.2], [day + 1, 0.45]], ears: [[0, 0.6]], cheer: [[0, 0.2], [0.2, 0, 0.3], [friends + 0.6, 1, 0.3], [friends + 2.6, 0.2, 0.4]], joy: [[0, 0], [friends + 0.6, 1, 0.1], [friends + 2.6, 0, 0.1]], brow: [[0, 0]],
    },
    net: { cut: true, hole: [[0, 1.5]], slump: [[0, 1]], strain: [[0, 0]] },
    hearts: [friends + 0.9, friends + 1.5, friends + 2.1], heartAt: [0.98, 1.25, 0.2],
  }),
  /* Side by side in golden light: the lion sits, the mouse slides down and leans on his paw. */
  13: ({ kind, small, wasted }) => ({
    lion: {
      at: STAY(F), yaw: [[0, FY], [0.1, 26, 1]], pose: [[0, 'stand'], [0.1, 'sit', 1]], look: [[0, 0], [0.1, 24, 1], [small, 36, 0.5], [wasted, 24, 0.5]], nod: [[0, 0], [small, 14, 0.5], [wasted, 0, 0.5]], tilt: [[0, 0], [wasted + 0.2, 9, 0.6]], jaw: [[0, 0.4], [small, 0.1, 0.4], [wasted, 0.45, 0.4]], joy: [[0, 0], [wasted + 0.4, 1, 0.1], [wasted + 2.4, 0, 0.1]], ears: [[0, 0.6]], wag: [[0, 1]], gaze: [[0, [0, 0]], [small, [0.5, -0.6], 0.4], [wasted, [0, 0], 0.4]],
    },
    mouse: {
      path: [[0, [0.0, 0.43, 0.06], 'head'], [0.35, [0.0, 0.43, 0.06], 'head'], [0.75, [0.42, 0.1, 0.16], 'head'], [1.25, [0.72, 0, 0.44], 0, 1], [wasted - 0.05, [0.72, 0, 0.44]], [wasted + 0.35, [0.5, 0, 0.42], 0, 1]], pose: [[0, 'sit'], [1.2, 'up', 0.3], [wasted + 0.3, 'sit', 0.4]], face: [[0, 0], [1.2, -16, 0.3]],
      cheer: [[0, 0.2], [0.2, 0, 0.2], [small + 0.1, 1, 0.3], [wasted - 0.3, 0, 0.3]], hop: [[0, 0], [small + 0.1, 0.9, 0.2], [wasted - 0.4, 0, 0.3]], jaw: [[0, 0.7]], ears: [[0, 0.6]], lean: [[0, 0], [wasted + 0.4, 11, 0.4]], joy: [[0, 0], [wasted + 0.5, 1, 0.1], [wasted + 2.5, 0, 0.1]],
    },
    gold: [[0, 0], [0.1, 1, 1.2]],
    hearts: [wasted + 0.7, wasted + 1.6], heartAt: [0.98, 1.0, 0.2],
  }),
};

/** The score of a step, for the language being spoken. */
export function scoreOf(step, lang) {
  const make = STEPS[step];
  return make ? make((MARKS[lang] ?? MARKS.en)[step] ?? {}) : null;
}
