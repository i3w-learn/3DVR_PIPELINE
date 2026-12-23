/**
 * The score of The Little Red Hen: what the four players do in each step, and
 * at which word (the players are redhen-cast.js; redhenplay.js plays this).
 *
 * A part is a list of changes, [second it begins, what it becomes, seconds it
 * takes], each melting into the next. All places are metres from the middle
 * of the stand's top: x to the child's right, y up, z towards the child.
 *
 * `MARKS` is the second at which each word is said in each language's clip,
 * measured from the recordings (loudness of each clip, and each "said the
 * cat" found again by its sound). Every act is written from these, so each
 * "Not I" and each "I will!" lands on its own animal in all four languages.
 *
 * The Hindi clip of step 10 stops after "कुत्ता बोला": the duck's "I will" and
 * "they all came running" are not in the recording, so there they are acted
 * in the quiet after it, at the pace the clip had.
 *
 * Registers nothing.
 */

export const MARKS = {
  en: {
    1: { hello: 0.45, name: 4.35 },
    2: { peck: 2.7, found: 4.5 },
    3: { ask: 0.45, no: [3.45, 5.45, 7.15] },
    4: { self: 0.7, put: 4.5 },
    5: { water: 0.6, ran: 2.15, shoots: 5.35 },
    6: { sun: 0.45, grew: 1.65, tall: 3.3, gold: 4.4 },
    7: { ask: 0.45, no: [2.55, 4.25, 5.75], so: 7.7 },
    8: { ask: 0.5, no: [2.4, 4.3, 6.35], so: 8.3, flour: 10.3 },
    9: { ask: 0.4, no: [2.45, 4.3, 6.1], so: 7.95, mmm: 10.4 },
    10: { ask: 0.45, will: [3.9, 6.15, 7.75], come: 9.4 },
    11: { not: 0.45, kind: 4.4, share: 5.55 },
    12: { thanks: 0.45, next: 3.75 },
    13: { work: 2.25, share: 3.95 },
  },
  hi: {
    1: { hello: 0.3, name: 5.15 },
    2: { peck: 3.3, found: 5.2 },
    3: { ask: 0.3, no: [4.7, 6.45, 7.85] },
    4: { self: 0.8, put: 5.3 },
    5: { water: 0.9, ran: 2.1, shoots: 6.2 },
    6: { sun: 0.35, grew: 1.95, tall: 3.8, gold: 5.3 },
    7: { ask: 0.3, no: [2.9, 4.9, 6.7], so: 8.55 },
    8: { ask: 0.3, no: [3.2, 5.55, 8.0], so: 10.35, flour: 12.6 },
    9: { ask: 0.3, no: [3.1, 4.85, 7.7], so: 9.9, mmm: 12.6 },
    10: { ask: 0.3, will: [4.15, 5.85, 7.6], come: 8.9 },
    11: { not: 0.3, kind: 5.5, share: 7.4 },
    12: { thanks: 0.3, next: 4.05 },
    13: { work: 2.4, share: 4.9 },
  },
  mr: {
    1: { hello: 0.2, name: 4.9 },
    2: { peck: 3.0, found: 5.3 },
    3: { ask: 0.25, no: [4.85, 7.2, 9.15] },
    4: { self: 0.7, put: 5.5 },
    5: { water: 0.65, ran: 2.8, shoots: 5.15 },
    6: { sun: 0.3, grew: 1.4, tall: 3.2, gold: 4.5 },
    7: { ask: 0.2, no: [3.2, 5.85, 7.95], so: 10.05 },
    8: { ask: 0.3, no: [3.1, 6.8, 9.6], so: 11.6, flour: 14.0 },
    9: { ask: 0.2, no: [3.45, 5.5, 7.7], so: 9.7, mmm: 12.3 },
    10: { ask: 0.2, will: [5.5, 8.3, 10.65], come: 13.0 },
    11: { not: 0.3, kind: 5.05, share: 6.6 },
    12: { thanks: 0.2, next: 5.95 },
    13: { work: 2.1, share: 4.35 },
  },
  or: {
    1: { hello: 0.3, name: 5.1 },
    2: { peck: 3.0, found: 5.4 },
    3: { ask: 0.3, no: [6.25, 8.75, 11.25] },
    4: { self: 0.8, put: 4.8 },
    5: { water: 0.7, ran: 2.4, shoots: 6.05 },
    6: { sun: 0.4, grew: 1.6, tall: 3.4, gold: 5.1 },
    7: { ask: 0.3, no: [3.7, 6.35, 8.75], so: 11.0 },
    8: { ask: 0.35, no: [4.0, 6.65, 8.85], so: 11.4, flour: 13.4 },
    9: { ask: 0.3, no: [4.05, 6.9, 9.1], so: 11.6, mmm: 14.5 },
    10: { ask: 0.3, will: [6.1, 8.05, 9.8], come: 11.65 },
    11: { not: 0.3, kind: 6.7, share: 8.5 },
    12: { thanks: 0.3, next: 4.65 },
    13: { work: 2.95, share: 5.45 },
  },
};

/** Where things stand. The lazy corner never changes; the work place is left of it. */
export const LAZY = { cat: [0.16, 0.085, -0.02], dog: [0.91, 0.03, -0.02], duck: [1.63, 0, -0.1] };
const ASK = [-0.62, 0, 0.02];
export const HEAP = [-1.14, 0, 0.26];
/** The little field: its middle, half its width and depth, and how far it is tipped towards the child. */
export const FIELD = { x: -1.34, z: -0.08, wide: 0.45, deep: 0.43, tip: 14, front: 0.05 };
const BY_FIELD = [-0.57, 0, -0.02];
export const CHAKKI = [-1.2, 0, -0.03];
export const OVEN = { at: [-1.46, 0, -0.12], turn: 38 };
export const BOARD = [-0.94, 0, 0.26];
const EAT_AT = [-1.16, 0, 0.05];
const MET = { cat: [-0.38, 0, 0.05], dog: [0.25, 0, 0.02], duck: [0.86, 0, 0.05] };

/* ------------------------------------------------------------ the hen's hands -- */

const W = {
  rest: [[-0.31, 0.0, 0.08], [0.31, 0.0, 0.08]],
  offer: [[-0.31, 0.0, 0.08], [0.47, 0.17, 0.28]],
  hi: [[-0.31, 0.0, 0.08], [0.47, 0.6, 0.1]],
  up: [[-0.47, 0.56, 0.1], [0.47, 0.56, 0.1]],
  show: [[-0.31, 0.0, 0.08], [0.5, 0.36, 0.2]],
  left: [[-0.38, 0.6, 0.1], [0.31, 0.0, 0.08]],
  shrug: [[-0.49, 0.2, 0.18], [0.49, 0.2, 0.18]],
  sleeves: [[-0.07, 0.13, 0.4], [0.07, 0.17, 0.4]],
  chest: [[-0.13, 0.07, 0.38], [0.13, 0.07, 0.38]],
  waiter: [[-0.31, 0.51, 0.24], [0.31, 0.0, 0.08]],
  waiterOffer: [[-0.31, 0.51, 0.24], [0.54, 0.2, 0.26]],
  drop: [[-0.16, 0.14, 0.44], [0.16, 0.05, 0.4]],
  pat: [[-0.18, -0.04, 0.46], [0.18, -0.04, 0.46]],
};

/** The duck's wings are shorter, and lie along her when she floats. */
const D = {
  rest: [[-0.225, 0.08, 0.1], [0.225, 0.08, 0.1]],
  hi: [[-0.225, 0.08, 0.1], [0.36, 0.5, 0.14]],
  up: [[-0.36, 0.48, 0.12], [0.36, 0.48, 0.12]],
  shrug: [[-0.36, 0.22, 0.16], [0.36, 0.22, 0.16]],
  chest: [[-0.1, 0.12, 0.38], [0.1, 0.12, 0.38]],
};

/** The hen asks: turns to the lazy corner, holds out a wing, looks at each as it answers; then a small shrug, sleeves up, a nod. */
function asks(m, from) {
  const [a, b, c] = m.no, e = c + 0.75;
  return {
    done: c + 1.7,
    yaw: [[0, from], [0.02, 50, 0.5], [e, 8, 0.35]],
    wing: [[0, 'rest'], [Math.max(0.05, m.ask - 0.2), 'offer', 0.4], [e - 0.05, 'shrug', 0.25], [e + 0.45, 'sleeves', 0.25], [e + 0.95, 'rest', 0.25]],
    look: [[0, 0], [a, -4, 0.3], [b, 8, 0.3], [c, 16, 0.3], [e, 0, 0.3]],
    tilt: [[0, 0], [m.ask, 6, 0.4], [a - 0.2, 0, 0.3], [e, 10, 0.25], [e + 0.45, 0, 0.25]],
    nod: [[0, 0], [e + 0.5, 13, 0.18], [e + 0.75, 0, 0.18]],
    talk: [[m.ask, a - 0.8]],
    rub: [e + 0.45, e + 0.95],
  };
}

/* --------------------------------------------------------- the lazy corner -- */

/** Which way the cat lies: well round towards the hen, or a little the other way, so that the dog's ear is never over her face. */
const catLies = (side) => (side < 0 ? -26 : 3);
const CAT_YAW = 26, DOG_YAW = -10, DUCK_YAW = -28;
/** Resting: the same in every step, so nothing jumps. `side` is the way the cat lies (she turns over at each "Not I"). */
const catRest = (side) => ({ at: [[0, LAZY.cat]], yaw: [[0, catLies(side)]], pose: [[0, 'lie']], shut: [[0, 1]] });
const dogRest = () => ({ at: [[0, LAZY.dog]], yaw: [[0, DOG_YAW]], pose: [[0, 'lie']], shut: [[0, 1]] });
const duckRest = () => ({ at: [[0, LAZY.duck]], yaw: [[0, DUCK_YAW]], shut: [[0, 1]], wing: [[0, 'rest']], swim: 1 });

/** "Not I": the cat lifts, yawns wide, turns over and sinks back. */
const catNo = (t, side, ask) => ({
  ...catRest(side), pose: [[0, 'lie'], [t - 0.22, 'lift', 0.25], [t + 0.42, 'stretch', 0.35], [t + 1.1, 'lift', 0.3], [t + 1.45, 'lie', 0.35]],
  yaw: [[0, catLies(side)], [t - 0.2, catLies(side) * 0.45, 0.25], [t + 1.0, catLies(-side), 0.6]],
  shut: [[0, 1], [ask + 0.5, 0.5, 0.3], [t - 0.2, 0.25, 0.2], [t + 0.4, 1, 0.15]],
  jaw: [[0, 0], [t + 0.42, 1, 0.22], [t + 1.0, 0, 0.25]], talk: [[t, t + 0.42]], glow: t,
});
/** The dog lifts one ear, shakes his head, and puts his chin back on his paws. */
const dogNo = (t, ask) => ({
  ...dogRest(), pose: [[0, 'lie'], [t - 0.22, 'lift', 0.25], [t + 1.35, 'lie', 0.4]],
  yaw: [[0, DOG_YAW], [t - 0.2, DOG_YAW * 0.4, 0.25], [t + 1.35, DOG_YAW, 0.4]],
  ear: [[0, 0], [t - 0.12, 1, 0.22], [t + 1.3, 0, 0.35]],
  shut: [[0, 1], [ask + 0.7, 0.5, 0.3], [t - 0.2, 0.22, 0.2], [t + 1.5, 1, 0.4]],
  shakes: [t + 0.28, t + 1.25], talk: [[t, t + 0.45]], glow: t,
});
/** The duck lifts, shakes her head, and paddles once round in her tub. */
const duckNo = (t, ask) => ({
  ...duckRest(), rise: [[0, 0], [t - 0.22, 1, 0.25], [t + 1.0, 0, 0.5]],
  yaw: [[0, DUCK_YAW], [t - 0.2, -8, 0.25], [t + 1.05, DUCK_YAW + 360, 1.5]],
  wing: [[0, 'rest'], [t - 0.1, 'shrug', 0.3], [t + 0.9, 'rest', 0.35]],
  shut: [[0, 1], [ask + 0.9, 0.5, 0.3], [t - 0.2, 0.15, 0.2], [t + 2.4, 1, 0.4]],
  shakes: [t + 0.1, t + 1.05], talk: [[t, t + 0.45]], glow: t,
});
const saysNo = (m, side) => ({ cat: catNo(m.no[0], side, m.ask), dog: dogNo(m.no[1], m.ask), duck: duckNo(m.no[2], m.ask) });
const resting = (side) => ({ cat: catRest(side), dog: dogRest(), duck: duckRest() });

/** The three awake beside the hen: upright, where they ran to. */
const met = (yaws = [-24, -24, -24]) => ({
  cat: { at: [[0, MET.cat]], yaw: [[0, yaws[0]]], pose: [[0, 'up']] },
  dog: { at: [[0, MET.dog]], yaw: [[0, yaws[1]]], pose: [[0, 'up']] },
  duck: { at: [[0, MET.duck]], yaw: [[0, yaws[2]]], wing: [[0, 'rest']] },
});

/* --------------------------------------------------------------- the steps -- */

const STEPS = {
  // Hello: she walks in waving; three sleepy waves from the lazy corner.
  1: (m) => {
    const w = [m.name - 1.5, m.name - 0.6, m.name + 0.3];
    return {
      hen: {
        at: [[0, [-1.75, 0, 0.05]], [0.1, ASK, 2.3]], yaw: [[0, 55], [2.0, 6, 0.5]],
        wing: [[0, 'rest'], [0.05, 'hi', 0.3], [2.6, 'rest', 0.4], [m.name - 0.1, 'up', 0.35], [m.name + 1.6, 'rest', 0.4]],
        waves: [[0.2, 2.6], [m.name, m.name + 1.6]], joy: [[0, 0], [m.name + 0.1, 1, 0.1], [m.name + 1.7, 0, 0.1]], hops: [m.name + 0.2, m.name + 0.75], talk: [[m.hello, m.hello + 0.8]],
      },
      cat: { ...catRest(-1), shut: [[0, 1], [w[0], 0.45, 0.3], [w[0] + 1.7, 1, 0.5]], pose: [[0, 'lie'], [w[0], 'wave', 0.45], [w[0] + 1.5, 'lie', 0.5]], waves: [[w[0] + 0.2, w[0] + 1.6]], yaw: [[0, -CAT_YAW], [w[0], -14, 0.4], [w[0] + 1.6, -CAT_YAW, 0.5]] },
      dog: { ...dogRest(), shut: [[0, 1], [w[1], 0.45, 0.3], [w[1] + 1.7, 1, 0.5]], pose: [[0, 'lie'], [w[1], 'wave', 0.45], [w[1] + 1.5, 'lie', 0.5]], waves: [[w[1] + 0.2, w[1] + 1.6]], yaw: [[0, DOG_YAW], [w[1], -12, 0.4], [w[1] + 1.6, DOG_YAW, 0.5]] },
      duck: { ...duckRest(), shut: [[0, 1], [w[2], 0.45, 0.3], [w[2] + 1.7, 1, 0.5]], wing: [[0, 'rest'], [w[2], 'hi', 0.45], [w[2] + 1.6, 'rest', 0.5]], waves: [[w[2] + 0.2, w[2] + 1.7]], yaw: [[0, DUCK_YAW], [w[2], -8, 0.4], [w[2] + 1.6, DUCK_YAW, 0.5]] },
    };
  },

  // Peck, peck; and there are grains of wheat! She holds one up.
  2: (m) => {
    const f = m.found;
    return {
      ...resting(-1),
      hen: {
        at: [[0, ASK], [0.2, [-0.68, 0, 0.0], 0.7]], yaw: [[0, 6], [0.1, -58, 0.6], [f + 1.5, -14, 0.4]],
        pecks: [1.1, 1.85, m.peck, m.peck + 0.65], wide: [[0, 0], [f - 0.05, 1, 0.15], [f + 1.0, 0, 0.3]],
        pitch: [[0, 0], [f + 0.75, 40, 0.35], [f + 1.2, 0, 0.35]], nod: [[0, 0], [f, 22, 0.25], [f + 1.2, -8, 0.3]],
        wing: [[0, 'rest'], [f - 0.05, 'shrug', 0.25], [f + 0.7, 'drop', 0.35], [f + 1.2, 'show', 0.4], [f + 3.3, 'rest', 0.4]],
        joy: [[0, 0], [f + 1.5, 1, 0.1], [f + 3.4, 0, 0.1]], hops: [f + 1.7, f + 2.25],
      },
      heap: { at: f - 0.1, glow: [[0, 0], [f, 1, 0.3]] }, prize: { from: f + 1.05, to: f + 3.35 },
    };
  },

  // The question, and three "Not I"s.
  3: (m) => {
    const q = asks(m, -14), e = q.done;
    return {
      ...saysNo(m, -1),
      hen: { at: [[0, [-0.68, 0, 0]], [0.05, ASK, 0.5]], ...q, yaw: [...q.yaw, [e + 0.3, -40, 0.5]], nod: [...q.nod, [e + 0.6, 20, 0.4], [e + 1.6, 0, 0.4]] },
      heap: { glow: [[0, 1]] },
    };
  },

  // Three scratches make three furrows; grains one by one, row by row; soil patted over.
  4: (m) => {
    const s = m.self, L = [-1.68, 0, -0.62], R = [-1.0, 0, -0.62], P = 1.5, rows = [m.put, m.put + P, m.put + 2 * P], done = m.put + 3 * P - 0.1;
    return {
      ...resting(1),
      hen: {
        at: [[0, ASK], [0.05, [-0.68, 0, 0.08], 0.5], [s + 1.75, [-0.78, 0, -0.62], 0.7], [s + 2.45, L, Math.max(0.9, m.put - s - 2.6)], [rows[0] + 0.05, R, P - 0.2], [rows[1] + 0.05, L, P - 0.2], [rows[2] + 0.05, R, P - 0.2], [done + 0.95, [-0.66, 0, -0.45], 0.4], [done + 1.35, BY_FIELD, 0.35]],
        yaw: [[0, -40], [0.05, -84, 0.4], [s + 1.75, -150, 0.3], [s + 2.4, -80, 0.3], [rows[0] - 0.2, 12, 0.3], [rows[1], -12, 0.3], [rows[2], 12, 0.3], [done, 0, 0.2], [done + 1.3, -30, 0.4]],
        scratches: [s, s + 0.55, s + 1.1],
        wing: [[0, 'rest'], [rows[0] - 0.25, 'drop', 0.3], [done, 'pat', 0.2], [done + 0.95, 'rest', 0.3]],
        pitch: [[0, 0], [rows[0] - 0.2, 14, 0.3], [done, 24, 0.25], [done + 0.95, 0, 0.3]], sows: [rows[0], done], pats: [done + 0.1, done + 0.95], joy: [[0, 0], [done + 1.0, 1, 0.1]],
      },
      heap: { gone: 0.1 }, field: { rise: 0.35, furrows: [s, s + 0.55, s + 1.1], sow: rows, close: done + 0.1 },
    };
  },

  // The can tips, the water runs along the rows, and small green shoots come up.
  5: (m) => ({
    ...resting(1),
    hen: {
      at: [[0, BY_FIELD]], yaw: [[0, -30], [0.05, -52, 0.4], [m.ran + 2.2, -30, 0.5], [m.shoots + 1.7, -16, 0.5]],
      wing: [[0, 'rest'], [m.ran + 2.3, 'rest', 0.3], [m.shoots + 1.3, 'up', 0.35]],
      nod: [[0, 0], [m.water, 14, 0.4], [m.ran + 2.3, 8, 0.4], [m.shoots + 1.4, -4, 0.3]],
      wide: [[0, 0], [m.shoots - 0.1, 1, 0.2], [m.shoots + 1.4, 0, 0.2]], joy: [[0, 0], [m.shoots + 1.5, 1, 0.1]], hops: [m.shoots + 1.6, m.shoots + 2.15],
    },
    can: { lift: 0.05, pour: [m.water + 0.1, m.ran + 1.9], down: m.ran + 2.2 },
    field: { sown: 1, water: m.ran - 0.35, shoots: m.shoots - 0.05 },
  }),

  // The sun, the wheat as tall as the hen, and gold from the top down.
  6: (m) => ({
    ...resting(1),
    hen: {
      at: [[0, BY_FIELD]], yaw: [[0, -16], [m.grew - 0.1, -38, 0.5], [m.gold + 1.4, -10, 0.5]],
      nod: [[0, 0], [m.sun, -16, 0.4], [m.grew, 6, 0.4], [m.tall - 0.3, -14, 0.8], [m.gold + 1.4, -2, 0.4]],
      look: [[0, 0], [m.sun, -22, 0.4], [m.grew, 0, 0.4]],
      wing: [[0, 'up'], [0.05, 'rest', 0.4], [m.tall, 'hi', 0.6], [m.gold, 'shrug', 0.3], [m.gold + 1.4, 'up', 0.35], [m.gold + 3.0, 'rest', 0.4]],
      wide: [[0, 0], [m.tall, 0.8, 0.4], [m.gold + 1.2, 0, 0.3]], joy: [[0, 1], [0.1, 0, 0.1], [m.gold + 1.4, 1, 0.1], [m.gold + 3.1, 0, 0.1]], hops: [m.gold + 1.5, m.gold + 2.0],
    },
    sun: m.sun - 0.15,
    field: { sown: 1, wet: 1, grow: [[0, 0.12], [m.grew - 0.1, 0.42, 1.1], [m.tall - 0.35, 1, 1.1]], gold: [m.gold - 0.05, 1.5] },
  }),

  // Three "Not I"s; then swish, swish, swish, and three sheaves.
  7: (m) => {
    const q = asks(m, -10), c = [0, 0.95, 1.9].map((k) => Math.max(q.done + 0.4, m.so + 0.4) + k), end = c[2] + 1.05;
    return {
      ...saysNo(m, 1),
      hen: {
        at: [[0, BY_FIELD]], ...q, yaw: [...q.yaw, [q.done - 0.1, -62, 0.35], [end, -14, 0.4]], wing: [...q.wing, [end + 0.1, 'up', 0.3], [end + 0.85, 'rest', 0.3]],
        pitch: [[0, 0], [q.done, 16, 0.3], [end - 0.1, 0, 0.3]], joy: [[0, 0], [end + 0.1, 1, 0.1]], hops: [end + 0.2], swings: c,
      },
      sickle: { take: q.done - 0.1, down: end - 0.1 },
      field: { sown: 1, wet: 1, grow: [[0, 1]], gold: [-9, 1], cut: c },
    };
  },

  // Three "Not I"s; then round and round goes the chakki, and out comes the flour.
  8: (m) => {
    const q = asks(m, -14), go = Math.max(q.done, m.so - 0.05), G = [-0.61, 0, -0.24];
    return {
      ...saysNo(m, -1),
      hen: {
        at: [[0, BY_FIELD], [0.02, ASK, 0.4], [q.done - 0.2, G, 0.4]], ...q, yaw: [...q.yaw, [q.done - 0.2, -58, 0.35], [m.flour + 2.6, -30, 0.4]],
        crouch: [[0, 0], [go - 0.1, 0.1, 0.3]], pitch: [[0, 0], [go, 12, 0.3]], nod: [...q.nod, [go, 10, 0.3], [m.flour + 2.6, 0, 0.3]],
        joy: [[0, 0], [m.flour + 2.65, 1, 0.1]], flour: m.flour + 1.3,
      },
      chakki: { rise: 0.05, pour: go, turn: [go + 0.25, 16.2], flour: m.flour },
      sheaf: { left: 1 },
    };
  },

  // Three "Not I"s; then she kneads, pats, bakes; and the smell goes across to three noses.
  9: (m) => {
    const q = asks(m, -30), go = Math.max(q.done, m.so - 0.1), M = m.mmm, K = [-0.52, 0, -0.04];
    const pat = go + (M - go) * 0.44, slide = M - 1.05, out = M - 0.1, gap = Math.min(0.85, (17.0 - (M + 1.7)) / 2);
    const sniff = [M + 1.6, M + 1.6 + gap, M + 1.6 + 2 * gap];
    const n = saysNo(m, 1);
    const wakes = (who, t, yaw) => ({ ...who, pose: [...who.pose, [t - 0.2, 'lift', 0.3]], shut: [...who.shut, [t - 0.1, 0.12, 0.25]], sniff: t, yaw: [...who.yaw, [t - 0.2, yaw, 0.4]] });
    return {
      hen: {
        at: [[0, [-0.61, 0, -0.24]], [0.02, K, 0.4]], ...q, yaw: [...q.yaw, [q.done - 0.1, -46, 0.3], [out + 0.9, -12, 0.4]],
        pitch: [[0, 0], [go, 18, 0.3], [slide - 0.05, 8, 0.2], [out + 0.6, 0, 0.3]], nod: [...q.nod, [go, 12, 0.3], [out + 0.6, -10, 0.4]],
        shut: [[0, 0], [M + 0.45, 1, 0.2], [M + 1.5, 0, 0.2]], joy: [[0, 0], [M + 1.6, 1, 0.1]], wing: [...q.wing, [M + 0.4, 'chest', 0.4], [M + 1.7, 'up', 0.4], [M + 2.9, 'rest', 0.4]],
      },
      bake: { rise: 0.05, knead: [go, pat], pat: [pat, slide], slide, out },
      smell: M + 0.35,
      cat: wakes(n.cat, sniff[0], -30), dog: wakes(n.dog, sniff[1], -30),
      duck: { ...n.duck, sniff: sniff[2], rise: [...n.duck.rise, [sniff[2] - 0.2, 1, 0.3]], shut: [...n.duck.shut, [sniff[2] - 0.1, 0.1, 0.25]] },
    };
  },

  // "Who will help me eat?" "I will!" "I will!" "I will!" And they all come running.
  10: (m) => {
    const [a, b, c] = m.will, go = m.come;
    const jump = (who, t, k, over) => {
      const run = go + k * 0.24, long = 1.2;
      const from = LAZY[who];
      return {
        at: [[0, from], [t - 0.15, [from[0], from[1], from[2] + 0.02], 0.2], [run, MET[who], long]],
        pose: [[0, 'lift'], [t - 0.2, 'cheer', 0.28], [run - 0.15, 'run', 0.25], [run + long - 0.15, 'up', 0.3]],
        yaw: [[0, -30], [t - 0.2, -8, 0.25], [run - 0.2, -84, 0.25], [run + long - 0.15, -24, 0.3]],
        shut: [[0, 0.12], [t - 0.15, 0, 0.1]], wide: [[0, 0], [t - 0.1, 1, 0.15], [run + long, 0, 0.3]], joy: [[0, 0], [t + 0.7, 1, 0.05], [run - 0.1, 0, 0.05], [run + long + 0.1, 1, 0.05]],
        hops: [t - 0.12, t + 0.5, ...(over ? [over] : []), run + long + 0.1], wags: [[0, 0], [t, 1, 0.2]], ears: [[0, 0], [t - 0.1, 0.5, 0.2], [run + long, 0, 0.3]], talk: [[t, t + 0.55]], glow: t, gallop: [run, run + long],
      };
    };
    const cat = jump('cat', a, 0), dog = jump('dog', b, 1), duck = jump('duck', c, 2, go + 0.42);
    delete duck.pose;
    duck.wing = [[0, 'rest'], [c - 0.2, 'hi', 0.28], [go + 0.3, 'up', 0.25], [go + 1.8, 'rest', 0.3]];
    duck.flaps = [go + 0.3, go + 1.75]; duck.rise = [[0, 1]]; duck.swim = go + 0.5;
    return {
      cat, dog, duck,
      hen: {
        at: [[0, [-0.52, 0, -0.04]], [0.05, EAT_AT, 1.2]], yaw: [[0, -12], [0.02, -60, 0.2], [0.85, 34, 0.4]],
        wing: [[0, 'rest'], [0.02, 'waiter', 0.35], [Math.max(0.9, m.ask + 0.4), 'waiterOffer', 0.4], [a - 0.3, 'waiter', 0.4]],
        look: [[0, 0], [a, 4, 0.3], [b, 10, 0.3], [c, 14, 0.3], [go + 0.6, 4, 0.4]], talk: [[m.ask, a - 0.9]],
        wide: [[0, 0], [go, 0.8, 0.3], [go + 1.6, 0, 0.3]], joy: [[0, 0], [go + 1.7, 1, 0.05]],
      },
      bread: { from: 'board', in: 'waiter' }, board: { sink: 0.1 },
    };
  },

  // "You did not help me." Three sorry heads. But she is kind: a piece for each.
  11: (m) => {
    const S = m.share, sorry = m.not + 1.0, give = [S + 0.75, S + 1.45, S + 2.15];
    const w = met();
    const feels = (who, i) => ({
      ...w[who], ...(who === 'duck' ? { wing: [[0, 'rest'], [sorry + i * 0.2, 'chest', 0.4], [m.kind + 0.4, 'rest', 0.4], [give[i] - 0.1, 'chest', 0.35]] } : { pose: [[0, 'up'], [sorry + i * 0.2, 'sorry', 0.5], [m.kind + 0.3 + i * 0.12, 'up', 0.5], [give[i] - 0.1, 'hold', 0.35]] }),
      nod: [[0, 0], [sorry + i * 0.2, who === 'duck' ? 26 : 6, 0.5], [m.kind + 0.3, 0, 0.4]],
      yaw: [...w[who].yaw, [give[i] + 0.4, -8, 0.4]],
      sad: [[0, 0], [sorry, 1, 0.4], [m.kind + 0.5, 0, 0.4]], shut: [[0, 0], [sorry + i * 0.2, 0.5, 0.4], [m.kind + 0.3, 0, 0.3]], ears: [[0, 0], [sorry, -1, 0.4], [m.kind + 0.4, 0, 0.4]],
      wide: [[0, 0], [m.kind + 0.6, 0.5, 0.3], [give[i], 0, 0.2]], joy: [[0, 0], [give[i] + 0.45, 1, 0.05]], wags: [[0, 0], [give[i], 1, 0.3]], hops: [give[i] + 0.55],
    });
    return {
      cat: feels('cat', 0), dog: feels('dog', 1), duck: feels('duck', 2),
      hen: {
        at: [[0, EAT_AT]], yaw: [[0, 34]], wing: [[0, 'waiter'], [0.05, 'chest', 0.4]], look: [[0, 4], [0.1, 0, 0.3]],
        tilt: [[0, 0], [m.not, 5, 0.4], [m.kind, -5, 0.5], [S, 0, 0.3]], sad: [[0, 0], [m.not, 0.7, 0.3], [m.kind - 0.1, 0, 0.4]],
        talk: [[m.not, m.not + 1.3]], joy: [[0, 0], [m.kind - 0.05, 1, 0.05], [S - 0.05, 0, 0.05], [give[2] + 0.4, 1, 0.05]], nod: [[0, 0], [S, 12, 0.3], [give[2] + 0.4, 0, 0.3]],
      },
      bread: { from: 'waiter', in: 'chest', broken: S + 0.1, give },
    };
  },

  // "Thank you!" Three bows; then each lifts a tool: next time, we will help you.
  12: (m) => {
    const N = m.next, w = met([-8, -8, -8]);
    const act = (who, i) => ({
      ...w[who], yaw: [[0, -8], [0.02, -26, 0.3], [2.1, -8, 0.4]],
      nod: [[0, 0], [m.thanks - 0.05, 28, 0.35], [m.thanks + 0.75, 0, 0.35]], sad: [[0, 0]], shut: [[0, 0]],
      ...(who === 'duck' ? { wing: [[0, 'chest'], [N - 0.2 + i * 0.4, 'up', 0.4]] } : { pose: [[0, 'hold'], [N - 0.2 + i * 0.4, 'cheer', 0.4]] }),
      joy: [[0, 1]], wags: [[0, 1]], hops: [N + i * 0.4, N + i * 0.4 + 0.55, N + 2.6 + i * 0.1], chews: [m.thanks + 1.2, N - 0.3], talk: [[m.thanks, m.thanks + 0.6], [N, N + 1.4]],
    });
    return {
      cat: act('cat', 0), dog: act('dog', 1), duck: act('duck', 2),
      hen: { at: [[0, EAT_AT]], yaw: [[0, 34]], wing: [[0, 'chest'], [N + 0.3, 'left', 0.4], [N + 4.4, 'rest', 0.4]], joy: [[0, 1]], nod: [[0, 0], [m.thanks + 0.8, 14, 0.25], [m.thanks + 1.15, 0, 0.25]], chews: [m.thanks + 1.4, N - 0.2], waves: [[N + 0.5, N + 4.3]], hops: [N + 1.4, N + 1.95] },
      pieces: { eaten: [m.thanks + 1.3, N - 0.25] },
      tools: { at: [N - 0.25, N + 0.15, N + 0.55] },
    };
  },

  // All four at work; then the loaf is shared, and everyone waves.
  13: (m) => {
    const S = m.share, bye = S + 2.9;
    const spots = { hen: [-1.1, 0, 0.02], cat: [-0.36, 0, 0.08], dog: [0.36, 0, 0.08], duck: [1.03, 0, 0.02] };
    const down = (yaw) => [[S - 0.1, yaw, 0.4]];
    const treat = (i) => ({ joy: [[0, 0], [0.7, 1, 0.05]], hops: [bye + 0.1 + i * 0.12, bye + 0.7 + i * 0.12], chews: [S + 1.2, bye - 0.2], waves: [[bye, 99]], wags: [[0, 1]] });
    return {
      hen: { at: [[0, EAT_AT], [S - 0.1, spots.hen, 0.6]], yaw: [[0, 34], [0.05, 18, 0.4], ...down(12)], wing: [[0, 'rest'], [0.05, 'chest', 0.4], [bye - 0.1, 'left', 0.35]], crouch: [[0, 0], [S + 0.4, 0.12, 0.4]], ...treat(0) },
      cat: { at: [[0, MET.cat], [0.05, [-0.62, 0, -0.05], 0.4], [S - 0.1, spots.cat, 0.6]], yaw: [[0, -8], [0.05, 38, 0.4], ...down(4)], pose: [[0, 'cheer'], [0.05, 'hold', 0.4], [S + 0.3, 'sit', 0.45]], ...treat(1) },
      dog: { at: [[0, MET.dog], [0.05, [0.36, 0, -0.02], 0.4], [S - 0.1, spots.dog, 0.6]], yaw: [[0, -8], [0.05, 10, 0.4], ...down(-4)], pose: [[0, 'cheer'], [S + 0.3, 'sit', 0.45]], march: [0.2, S - 0.1], ...treat(2) },
      duck: { at: [[0, MET.duck], [0.05, [0.93, 0, -0.1], 0.5], [S - 0.1, spots.duck, 0.6]], yaw: [[0, -8], [0.05, 42, 0.4], ...down(-12)], wing: [[0, 'up'], [0.05, 'rest', 0.4], [S, 'chest', 0.4], [bye - 0.1, 'hi', 0.35]], crouch: [[0, 0], [S + 0.4, 0.06, 0.4]], ...treat(3) },
      bread: { from: 'chest', in: 'chest', gone: S + 0.15 },
      pieces: { fly: S + 0.15 },
      tools: { work: S - 0.1 },
    };
  },
};

export const HANDS = { hen: W, duck: D };
export const scoreOf = (step, lang) => STEPS[step]?.((MARKS[lang] ?? MARKS.en)[step]) ?? null;
