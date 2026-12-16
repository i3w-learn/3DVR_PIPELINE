/**
 * Where everything is on the river (app/stages/river.json).
 *
 * Worked out in one place, for the reason the sea bed's plan is: three things
 * must agree to the centimetre and three sums drift. The ground is a sheet
 * that dips under the water and climbs out of it on the far side; the water
 * goes see-through where it is shallow, so it has to know how deep it is
 * everywhere; and every hut, tree, reed and child has to stand ON the ground
 * and not in it or over it. So the shape of the land is one function,
 * `groundHeight`, and the browser (builders/riverland.js) and the tool that
 * writes the land's file (tools/build/river.js) both ask it.
 *
 * Numbers only, and nothing from the browser, so both can read it.
 *
 * All in the land's own space. The child sits in a boat at 0 0 0, on the
 * floor of the boat, and looks along -z, across the river. The river runs
 * left to right (+x is downstream). y = 0 is the floor of the boat, so the
 * water lies a little under it.
 */

/** A linear congruential generator: the same river on every headset (see builders/random.js). */
function seeded(seed = 1) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const bump = (x, at, wide) => Math.exp(-(((x - at) / wide) ** 2));

export const RIVER = {
  /**
   * The water's surface, in metres over the floor of the child's boat: a
   * little under it. The boat is drawn sitting IN the water (see `BOAT`), and
   * its floor boards are a hand above the river.
   */
  level: -0.07,
  /** The middle of the river straight ahead of the child, and half its width there. */
  centre: -12.4,
  half: 15.6,
  /** How fast the river bends away, either side of the child: it is never seen to its end. */
  bendRight: 0.00055,
  bendLeft: 0.0005,
  /** Metres a second the surface drifts downstream (+x). Slow: it is a wide lowland river. */
  flow: 0.32,

  /**
   * The bridge. Two lengths of the wooden bridge end to end, from a spit of
   * the near bank to a spit of the far one, a little slantwise so that its far
   * half is in front of the child and not off to one side.
   */
  bridge: { near: [-15.2, 2.2], far: [-8.4, -26.6], scale: 1.14, deck: 1.32, sink: 1.19 },

  /** The steps down to the water on the far bank, where the boat is going. */
  ghat: { x0: -2.6, x1: 9.4, top: 1.02, back: -37.5, front: -28.9, steps: 7, rise: 0.18, tread: 0.52 },

  /** The banyan and the round stone seat built about its foot. */
  banyan: { x: -9.6, z: -35.2, seat: 2.7 },

  /**
   * A bar of sand in the middle of the river, off to the right of the boat's
   * way, where the egrets stand. Two humps run together; each is
   * [x, z, how long, how wide, how high it would stand off the deep bed].
   */
  shoal: [[11.6, -12.7, 4.6, 1.9, 2.05], [7.6, -11.6, 2.4, 1.4, 1.25]],
};

/**
 * The child's boat: the wooden boat, made bigger, turned so its bow points
 * across the river, and set so the child is on the bench at the back with
 * their feet on its floor. Measured from the child's seat.
 */
export const BOAT = {
  scale: 1.4,
  /** Where the model's own middle goes: its floor is 0.40 up and its back bench 0.70 astern, before it is made bigger. */
  position: [0, -0.56, -0.98],
  /** Half its length and half its width at the water, and how far ahead of the child its middle is. */
  halfLong: 2.75,
  halfWide: 0.74,
  middle: -0.98,
};

/** z of the middle of the river at x. */
export function riverCentre(x) {
  return RIVER.centre + (x >= 0 ? -RIVER.bendRight : RIVER.bendLeft) * x * x;
}

/** Half the river's width at x: it breathes a little. */
function riverHalf(x) {
  return RIVER.half + 1.3 * Math.sin(x / 31 + 0.6);
}

/**
 * z of the water's edge on the child's side, and on the far side.
 *
 * Two waves of different length, so no stretch of bank repeats the last, and
 * a spit of land pushed out into the water where each end of the bridge
 * stands. The GLSL in `shoreGLSL` below is this same sum: change one, change
 * both.
 */
export function nearShore(x) {
  const { bridge } = RIVER;
  return riverCentre(x) + riverHalf(x)
    + 0.8 * Math.sin(x / 9.7 + 1.3) + 0.35 * Math.sin(x / 4.3 + 0.4)
    - 3.4 * bump(x, bridge.near[0], 4.2);
}

export function farShore(x) {
  const { bridge, ghat } = RIVER;
  const wild = riverCentre(x) - riverHalf(x)
    + 0.8 * Math.sin(x / 11.9 + 4.0) + 0.35 * Math.sin(x / 3.9 + 2.2)
    + 2.6 * bump(x, bridge.far[0], 4.0);
  // Along the ghat the edge is built, not grown: a straight line under the steps.
  return wild + (ghat.front + GHAT_EDGE - wild) * ghatSpan(x);
}

/** How far in front of the top step the water's edge lies, under the steps where nobody sees it. */
const GHAT_EDGE = 0.6;

/** 1 along the ghat, 0 away from it, and a few metres of bank between the two. */
function ghatSpan(x) {
  const { ghat } = RIVER;
  return smoothstep(ghat.x0 - 3.5, ghat.x0 + 0.5, x) * (1 - smoothstep(ghat.x1 - 0.5, ghat.x1 + 3.5, x));
}

/** Metres into the water from its nearest edge (minus: that far up the bank). */
export function intoWater(x, z) {
  return Math.min(nearShore(x) - z, z - farShore(x));
}

/** How deep the water would be `s` metres in from its edge, were there no sand bar. */
export function depthAt(s) {
  if (s <= 0) return 0;
  return 0.12 * (1 - Math.exp(-s / 0.5)) + 1.7 * smoothstep(0.6, 6, s);
}

/** Metres the sand bar lifts the bed at x, z. */
export function shoalRise(x, z) {
  let up = 0;
  for (const [cx, cz, long, wide, high] of RIVER.shoal) up += high * Math.exp(-(((x - cx) / long) ** 2) - ((z - cz) / wide) ** 2);
  return up;
}

/** How deep the water is at x, z: nothing on the banks, nothing on the sand bar. */
export function waterDepth(x, z) {
  return Math.max(0, depthAt(intoWater(x, z)) - shoalRise(x, z));
}

/**
 * The same thing for the water's shader, which has to know where its edge is
 * to go see-through there.
 *
 * `riverShores(x)` gives z of the near edge and of the far one. They are
 * worked out at the corners of the water's sheet, not at every dot on the
 * screen: both run straight in z and bend slowly in x, so the sheet is cut
 * into narrow strips and the graphics chip fills in between. `riverDepth`
 * then takes the metres in from the nearer edge and gives the depth.
 */
export function shoreGLSL() {
  const f = (n) => (Number.isInteger(n) ? `${n}.0` : `${n}`);
  const { bridge, ghat, shoal } = RIVER;
  return /* glsl */ `
    vec2 riverShores(float x) {
      float centre = ${f(RIVER.centre)} + (x >= 0.0 ? -${f(RIVER.bendRight)} : ${f(RIVER.bendLeft)}) * x * x;
      float halfWide = ${f(RIVER.half)} + 1.3 * sin(x / 31.0 + 0.6);
      float a = (x - (${f(bridge.near[0])})) / 4.2;
      float b = (x - (${f(bridge.far[0])})) / 4.0;
      float near = centre + halfWide + 0.8 * sin(x / 9.7 + 1.3) + 0.35 * sin(x / 4.3 + 0.4) - 3.4 * exp(-a * a);
      float far = centre - halfWide + 0.8 * sin(x / 11.9 + 4.0) + 0.35 * sin(x / 3.9 + 2.2) + 2.6 * exp(-b * b);
      float ghat = smoothstep(${f(ghat.x0 - 3.5)}, ${f(ghat.x0 + 0.5)}, x) * (1.0 - smoothstep(${f(ghat.x1 - 0.5)}, ${f(ghat.x1 + 3.5)}, x));
      far += (${f(+(ghat.front + GHAT_EDGE).toFixed(3))} - far) * ghat;
      return vec2(near, far);
    }
    float riverDepth(float s, vec2 p) {
      if (s <= 0.0) return 0.0;
      float deep = 0.12 * (1.0 - exp(-s / 0.5)) + 1.7 * smoothstep(0.6, 6.0, s);
      ${shoal.map(([cx, cz, long, wide, high]) => `{ vec2 d = (p - vec2(${f(cx)}, ${f(cz)})) / vec2(${f(long)}, ${f(wide)}); deep -= ${f(high)} * exp(-dot(d, d)); }`).join(' ')}
      return max(deep, 0.0);
    }`;
}

/** Low swells in the land, so no bank is a ruled line: nothing where the bank meets the water. */
function swell(x, z, d) {
  return (0.28 * Math.sin(x / 13 + z / 17) * Math.sin(z / 11 - x / 29) + 0.16 * Math.sin(x / 5.3 + 1.7) * Math.sin(z / 6.1 + 0.3))
    * Math.min(1, d / 9);
}

/**
 * How high the ground is at x, z: the river's bed, the wet sand, the bank,
 * and the land behind it. The far bank climbs more than the near one, so the
 * village on it is seen spread out and not edge-on from a seat a metre over
 * the water.
 */
export function groundHeight(x, z, { shoal = true } = {}) {
  const { level, ghat, bridge, banyan } = RIVER;
  const s = intoWater(x, z);
  if (s > 0) return level - depthAt(s) + (shoal ? shoalRise(x, z) : 0);

  const d = -s;
  const far = z < riverCentre(x);
  // A stride of wet sand first, then the bank proper: a metre of earth the
  // river has cut, steeper in some places than in others.
  const cut = 2.1 + 1.3 * Math.sin(x / 7.3 + (far ? 1.1 : 4.0)) * Math.sin(x / 17.1 + 0.7);
  const lip = 0.18 * (1 - Math.exp(-d / 0.8)) + 0.98 * smoothstep(1.0, 1.0 + cut, d);
  const rise = (far ? 5.2 : 2.4) * (1 - Math.exp(-d / (far ? 62 : 70)));
  let y = level + lip + rise + swell(x, z, d);

  if (far) {
    // The ghat: a flat yard at the head of the steps. It stops a stride
    // short of the top step, where the stone landing takes over, and the
    // bank is left to fall away under the steps.
    const yard = ghatSpan(x) * smoothstep(ghat.back - 5, ghat.back, z) * (1 - smoothstep(ghat.front - 0.9, ghat.front - 0.1, z));
    y += (ghat.top - y) * yard;
    // And level ground under the banyan's seat.
    const seat = 1 - smoothstep(banyan.seat + 0.5, banyan.seat + 4, Math.hypot(x - banyan.x, z - banyan.z));
    y += (ghat.top + 0.12 - y) * seat;
  }

  // The bridge comes ashore on a ramp of earth at each end, up to its deck.
  for (const [bx, bz] of [bridge.near, bridge.far]) {
    const mound = bump(Math.hypot(x - bx, z - (bz + (bz > 0 ? 1.2 : -1.2))), 0, 3.1);
    y += Math.max(0, bridge.deck - 0.05 - y) * mound;
  }
  return y;
}

/** How far the child's boat goes, in metres along -z, by the end of each step: see `stands`. */
export const RIDE = {
  /** Metres a second. A country boat being poled: slower than a walk. */
  pace: 0.5,
  /** Seconds to come up to that pace, and to ease off it. */
  ease: 2.5,
  /** Metres the boat rides up and down, and how often (a second). */
  bob: 0.012,
  bobHz: 0.2,
  /**
   * Where the boat comes to rest: its bow a boat's width short of the steps.
   * Not right up against them. From here the steps, the children on them and
   * the boat tied up beside them are all in front of the child; any nearer
   * and the tied-up boat, which the last step points at, would be round
   * beside their shoulder.
   */
  end: 18.2,
};

/**
 * The boatman and his pole.
 *
 * He stands on the board across the bow and poles the boat along: the pole's
 * foot goes down to the river bed, stays where it was put while the boat
 * slides past it, and is brought forward again. How far the boat has come
 * says where in a stroke he is, so his arm keeps time with the boat on
 * every headset, slow as it sets off and still when it stops.
 */
export const PUNT = {
  /**
   * Where he stands, from the child's seat: on the bow board, toward the
   * pole's side. And how far he is turned to that side, in degrees: nearly
   * square to the water, so the arm that holds the pole is the one the child sees.
   */
  stand: [0.22, 0.585, -3.08],
  turn: 85,
  /** Strokes from bank to bank. A whole number: he ends as he began, the pole down beside the bow. */
  strokes: 8,
  /** The part of each stroke the pole's foot is on the bed and he is pushing. The rest, he is bringing it forward. */
  push: 0.45,
  /**
   * The line on the bed the foot keeps to (x), and where along the boat it
   * is put down (z): just ahead of the bow. Far enough out that the pole
   * clears the boat's side all the way back.
   */
  side: 1.7,
  plant: -4.0,
  /** How far under the water the bed is taken to be where he poles, and how high off it the foot is brought forward. */
  deep: 1.0,
  lift: 0.22,
  /** How far the pole is let slip through his fist as he lifts it. */
  slip: 0.16,
  /**
   * The pole: how long, and how thick at its top and at its foot. Its top
   * comes a hand above his fist and no more: longer, and from the child's
   * seat it crosses his face.
   */
  long: 3.4,
  thin: 0.019,
  thick: 0.026,
};

/** Metres of river to one stroke of the pole. */
export const strokeLength = () => RIDE.end / PUNT.strokes;

/**
 * Where the child is for each step, given how long each step lasts.
 *
 * Step 1 is at the bank and nothing moves. From step 2 the boat goes at one
 * steady pace to the far side, and that takes all the steps there are: so a
 * step's place is not where the boat stops in it but a little way PAST where
 * it will be when the next step begins. The boat is then still at its pace
 * when the next step comes, and carries on without a pause. Only if the next
 * step does not come (the teacher has paused) does it ease off and wait there.
 *
 * @param {number[]} durations  milliseconds, one for each step
 * @returns {string[]} one `stand` for each step
 */
export function stands(durations) {
  const { pace, ease, end } = RIDE;
  // Room for the easing off, and for a step that arrives a second and a half late.
  const past = (pace * ease) / 2 + pace * 1.5;
  const out = ['0 0 0'];
  let gone = -(pace * ease) / 2; // the easing in costs half its time in distance
  for (let i = 1; i < durations.length; i += 1) {
    gone += (durations[i] / 1000) * pace;
    const here = i === durations.length - 1 ? end : Math.min(end, gone + past);
    out.push(`0 0 ${(-here).toFixed(2)}`);
  }
  return out;
}

/**
 * Everything that grows or lies about, as places: worked out from a seed, so
 * it is the same on every headset and the same in the tool.
 *
 * Each list is what the builder draws in one go (see `riverside` in
 * builders/riverland.js). A spot is [x, z, size, turn in radians].
 */
export function riverPlan() {
  const { ghat, bridge, banyan } = RIVER;
  const random = seeded(2026);
  const between = (a, b) => a + random() * (b - a);

  /** Is this spot clear of the things that are built? */
  const built = (x, z, room = 0) => {
    if (x > ghat.x0 - 2 - room && x < ghat.x1 + 2 + room && z < ghat.front + 2 + room && z > ghat.back - 2 - room) return true;
    if (Math.hypot(x - banyan.x, z - banyan.z) < banyan.seat + 0.6 + room) return true;
    for (const [bx, bz] of [bridge.near, bridge.far]) if (Math.hypot(x - bx, z - bz) < 3.2 + room) return true;
    return HOUSES.some((h) => Math.hypot(x - h.x, z - h.z) < h.room + room);
  };

  // The far trees: a wood along each bank, thin at the water and thick behind.
  const woods = { far: [], near: [] };
  const wood = (list, count, side, from, to, wide) => {
    let tries = 0;
    while (list.length < count && tries < count * 30) {
      tries += 1;
      const x = between(-wide, wide);
      const d = from + (random() ** 0.8) * (to - from);
      const z = side < 0 ? farShore(x) - d : nearShore(x) + d;
      if (built(x, z, 5)) continue;
      // Not shoulder to shoulder: a wood has gaps the sky shows through.
      if (list.some((t) => Math.hypot(t[0] - x, t[1] - z) < 7.5)) continue;
      list.push([x, z, between(0.75, 1.25), between(0, Math.PI * 2)]);
    }
  };
  wood(woods.far, 24, -1, 19, 84, 110);
  wood(woods.near, 6, 1, 13, 55, 70);

  // Grass in tufts: thick on the lip of each bank, thinning inland.
  const tufts = { far: [], near: [] };
  const sow = (list, count, side, wide) => {
    let tries = 0;
    while (list.length < count && tries < count * 20) {
      tries += 1;
      const x = between(-wide, wide) * (random() < 0.6 ? 0.45 : 1);
      const d = 2.0 + (random() ** 1.9) * 30;
      const z = side < 0 ? farShore(x) - d : nearShore(x) + d;
      if (built(x, z, -0.4)) continue;
      list.push([x, z, between(0.5, 1.15) * (d < 7 ? 1.3 : 1), between(0, Math.PI)]);
    }
  };
  sow(tufts.far, 900, -1, 56);
  sow(tufts.near, 260, 1, 46);

  // Kans grass: the tall grass with white plumes that stands along every
  // sandy river in the plains. In clumps on the top of each bank and on the
  // sand bar, never in a row.
  const kans = [];
  const clump = (cx, cz, count, wide) => {
    for (let i = 0; i < count; i += 1) {
      const x = cx + between(-wide, wide), z = cz + between(-wide, wide) * 0.6;
      if (built(x, z, -0.2) || intoWater(x, z) > 0.2) continue;
      kans.push([x, z, between(0.75, 1.3), between(0, Math.PI)]);
    }
  };
  for (const x of [-27, -21.5, -15, 12.2, 17, 20.5, 26, 33, 41, -36, -46, 52]) clump(x, farShore(x) - between(2.6, 5.5), 6, 1.5);
  for (const x of [-9, -3.5, 4.5, 11, 19, -17, -26, 28]) clump(x, nearShore(x) + between(2.6, 5), 5, 1.4);
  clump(RIVER.shoal[0][0] + 0.8, RIVER.shoal[0][1] - 0.1, 7, 1.2);

  // Bushes: low and dark, on the bank top and about the huts, so the ground is not bare between the trees.
  const shrubs = [];
  let tries = 0;
  while (shrubs.length < 46 && tries < 900) {
    tries += 1;
    const x = between(-70, 70), d = 4.5 + random() ** 1.5 * 40;
    const z = farShore(x) - d;
    if (built(x, z, 1.2) || shrubs.some((b) => Math.hypot(b[0] - x, b[1] - z) < 3)) continue;
    shrubs.push([x, z, between(0.8, 1.9), between(0, Math.PI)]);
  }
  tries = 0;
  while (shrubs.length < 60 && tries < 400) {
    tries += 1;
    const x = between(-50, 50), z = nearShore(x) + 5 + random() * 22;
    if (built(x, z, 1.2)) continue;
    shrubs.push([x, z, between(0.8, 1.9), between(0, Math.PI)]);
  }

  // Reeds stand in the shallows, in beds, with open water between the beds.
  const beds = [
    // [x, side, how long the bed is, how many]
    [-6.2, 1, 5.5, 22], [5.6, 1, 4.6, 18], [12.5, 1, 4, 12], [-22, 1, 6, 14],
    [-5.2, -1, 4.2, 14], [13.4, -1, 5.5, 20], [21.5, -1, 5, 14], [-17.5, -1, 5, 14], [30, -1, 6, 12], [24, 1, 6, 12],
  ];
  const reeds = [];
  for (const [bx, side, long, count] of beds) {
    for (let i = 0; i < count; i += 1) {
      const x = bx + between(-long, long) / 2;
      const into = between(-0.5, 1.5); // from just up the sand to ankle-deep
      const z = side < 0 ? farShore(x) + into : nearShore(x) - into;
      reeds.push([x, z, between(0.8, 1.35), between(0, Math.PI)]);
    }
  }

  // Bulrushes, the real ones: a few where the boat passes close.
  const bulrushes = [
    [-4.9, -2.6, 1.05, 0.4], [-5.5, -1.9, 0.9, 2.1], [12.3, farShore(12.3) + 0.6, 1.1, 0.9],
  ];

  // Lily pads lie on slack water out of the current: three rafts of them.
  const rafts = [
    [-3.4, -1.6, 2.3, 44], [12.6, farShore(12.6) + 3.2, 2.6, 34], [-13.2, farShore(-13.2) + 3.4, 2.2, 22], [8.8, nearShore(8.8) - 3, 1.8, 14],
  ];
  const pads = [];
  for (const [cx, cz, r, count] of rafts) {
    let tries = 0, laid = 0;
    while (laid < count && tries < count * 20) {
      tries += 1;
      const a = between(0, Math.PI * 2), d = Math.sqrt(random()) * r;
      const x = cx + Math.cos(a) * d * 1.5, z = cz + Math.sin(a) * d;
      const size = between(0.13, 0.27);
      if (pads.some((p) => Math.hypot(p[0] - x, p[1] - z) < (p[2] + size) * 0.95)) continue;
      // The boat's own way is kept open: nothing lies where the hull goes.
      if (Math.abs(x) < 1.7 && z < 3) continue;
      pads.push([x, z, size, between(0, Math.PI * 2)]);
      laid += 1;
    }
  }

  // Dark ground under whatever stands on it: [x, z, how wide, how dark].
  const shade = [
    [banyan.x, banyan.z, 8.5, 0.5],
    ...HOUSES.map((h) => [h.x, h.z, h.room * 1.25, 0.3]),
    ...TREES.map((t) => [t.x, t.z, t.shade, 0.32]),
    ...woods.far.map(([x, z, k]) => [x, z, 5.5 * k, 0.36]),
    ...woods.near.map(([x, z, k]) => [x, z, 5.5 * k, 0.36]),
  ];

  // Bare trodden earth: the yard, round the huts, and the paths between. [x, z, how wide].
  const worn = [
    [2.5, -33.5, 8.5], [banyan.x, banyan.z, 6], [bridge.far[0] - 1.2, bridge.far[1] - 4, 3.5], [bridge.near[0] + 1, bridge.near[1] + 4, 3.5],
    ...HOUSES.map((h) => [h.x, h.z + h.room * 0.6, h.room * 0.9]),
    // The path from the bridge to the ghat, and from the ghat up to the huts.
    ...[0.2, 0.4, 0.6, 0.8].map((t) => [bridge.far[0] + (ghat.x0 - bridge.far[0]) * t, bridge.far[1] - 5 - 3 * Math.sin(t * Math.PI), 2.4]),
    [5, -40, 3], [10, -41.5, 3], [-2, -41, 3], [0, 9.5, 3.2], [-6, 9, 2.6], [-11, 8, 2.6],
  ];

  return { woods, tufts, kans, shrubs, reeds, bulrushes, pads, shade, worn };
}

/** The huts of the village on the far bank: which model, where, which way it faces, and the room it takes. */
export const HOUSES = [
  { model: 'realthatchhouse', x: 6.5, z: -44.5, turn: -8, room: 4.6 },
  { model: 'realmudhouse', x: 19.5, z: -47, turn: -24, room: 5.6 },
  { model: 'realmudhouse', x: -22.5, z: -45.5, turn: 28, room: 5.2, scale: 0.9 },
  { model: 'realverandahouse', x: 33, z: -56, turn: -35, room: 6.2 },
];

/** The trees that are each a model of their own, near enough to be looked at: where, how big, and how wide their shade is. */
export const TREES = [
  { model: 'realpalms', x: 13, z: -52.5, turn: 40, scale: 1.05, shade: 4 },
  { model: 'realpalm', x: -1.5, z: -49, turn: 0, scale: 1.1, shade: 2.6 },
  { model: 'realpalm', x: 25.5, z: -42.5, turn: 130, scale: 0.95, shade: 2.6 },
  { model: 'realpalm', x: -15.5, z: -52, turn: 250, scale: 1.2, shade: 2.6 },
  { model: 'realbananaplant', x: 11.6, z: -40.2, turn: 70, scale: 0.9, shade: 2.4 },
  { model: 'realbamboo', x: 22, z: -38.2, turn: 300, scale: 1.0, shade: 2.6 },
];

/**
 * The living things that are models, and where each begins. What they then
 * DO is in builders/riverlife.js; the tool that writes the land's file
 * (tools/build/river.js) stands each one here under the name given, and that
 * name is how riverlife finds it.
 */
export const LIFE = {
  /** Two ducks that paddle a slow round by the lily pads, to the left of where the boat sets off. */
  ducks: [
    { id: 'river-duck-a', round: [-5.6, -4.4, 2.7, 1.5], lap: 46, lead: 0 },
    { id: 'river-duck-b', round: [-5.6, -4.4, 2.7, 1.5], lap: 46, lead: 0.07 },
  ],
  /** Two children at the head of the steps on the far bank, who see the boat coming. */
  children: [
    { id: 'river-boy', model: 'realboyfar', x: -1.95, z: -29.55, turn: 8, scale: 1.0 },
    { id: 'river-girl', model: 'realgirlfar', x: -0.8, z: -29.7, turn: -4, scale: 1.02 },
  ],
};

/* ------------------------------------------------- how the land is cut up -- */

/**
 * x of every strip the ground and the water are cut into: a hand apart by
 * the boat, metres apart far away, out to `reach` either side.
 */
export function strips(reach) {
  const out = [0];
  let x = 0, step = 0.7;
  while (x < reach) {
    x = Math.min(reach, x + step);
    out.push(x);
    out.unshift(-x);
    step *= 1.045;
  }
  return out;
}

/** How the sheet of ground is cut: how far it reaches, and where its rows lie. */
export const SHEET = {
  reach: 150,
  waterReach: 420,
  /** Metres up each bank, from the water's edge, where the ground has a row of corners. Close together at the lip. */
  upNear: [0, 0.3, 0.7, 1.2, 1.8, 2.6, 3.5, 4.5, 6, 8, 11, 15, 20, 27, 36, 48, 65],
  upFar: [0, 0.3, 0.7, 1.2, 1.8, 2.6, 3.5, 4.5, 6, 8, 10, 12.5, 15, 18, 22, 27, 33, 40, 50, 62, 78, 100],
  /** And metres into the water from each edge: the bed is only seen in the shallows. */
  down: [0.3, 0.8, 1.6, 3, 6],
  /** The sand bar, laid over the bed as a round of its own. */
  spokes: 30,
  hoops: 9,
  /** The far woods and the hills behind them: how far apart the corners of each band are, and how many there are. */
  woodStep: 3.5,
  hills: 96,
};

/**
 * What each of the river's own builders asks the headset to draw: how many
 * triangles, in how many instructions, with which pictures.
 *
 * The budget check (tools/check/rules) counts models by looking them up in
 * the library. These are not models; they are made here, from these numbers.
 * So the numbers say what they cost, and the check counts the river as it is
 * and not as five props that weigh nothing.
 */
export function riverCost() {
  const plan = riverPlan();
  const columns = strips(SHEET.reach).length;
  const rows = SHEET.upFar.length + SHEET.down.length * 2 + 1 + SHEET.upNear.length;
  const bar = SHEET.spokes + (SHEET.hoops - 1) * SHEET.spokes * 2;
  const woods = Math.ceil((4 * 2 * 148 + 2 * 160) / SHEET.woodStep) * 2;
  return {
    riverbanks: {
      triangles: (rows - 1) * (columns - 1) * 2 + bar + woods + SHEET.hills * 2,
      calls: 3,
      textures: ['grass_color.jpg', 'earth_color.jpg', 'earth_normal.jpg', 'sand_color.jpg'],
    },
    riverwater: { triangles: (strips(SHEET.waterReach).length - 1) * 2, calls: 1 },
    riverside: {
      // Tufts are two crossed cards; kans grass, bushes and reeds three; a pad is one; a stone is a ball of eighty; a lotus about a hundred.
      triangles: (plan.tufts.far.length + plan.tufts.near.length) * 4 + (plan.kans.length + plan.shrubs.length + plan.reeds.length + 26) * 6
        + plan.pads.length * 2 + 21 * 80 + 8 * 104,
      calls: 7,
    },
    ghat: { triangles: 16 * 12 + 2 * 28 + 88, calls: 1, textures: ['paving_color.jpg', 'paving_normal.jpg'] },
    // A fish, three egrets, the wings and bodies of everything that flies, a kite, washing, pots.
    riverlife: { triangles: 2600, calls: 12 },
    // The wooden boat (its triangles are the model's).
    riverboat: { model: 'realboat', triangles: 0, calls: 1 },
    // The man (the model's triangles) and his pole.
    boatman: { model: 'realturbanman', triangles: 340, calls: 2 },
  };
}
