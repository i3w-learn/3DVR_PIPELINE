/**
 * The land and the water seen from the fort on the hill (app/stages/burjnazara.json),
 * the place the land-and-water-forms lesson is taught in.
 *
 * One file for the shape of the land (landforms.js draws it), the things that
 * stand and move on it and the names hung over it (tools/build/landforms.js
 * places them), so the three cannot drift apart. Numbers and sums only, so the
 * browser and the tool can both read it.
 *
 * All in metres, in the place's own space: the child stands on the roof of a
 * stone bastion at 0 0 0 and looks along -z. The plain is LAND metres below
 * them; every height here is counted from the plain (0), and the land is laid
 * at y = LAND.
 *
 * EVERY form is in front of the child, inside the 40 degrees to each side of
 * straight ahead that a teacher's screen and a headset both show without
 * turning. From left to right:
 *
 *   -55 to -25 degrees   the sea, out to an open horizon (the ocean); an
 *                        island with palms and a lighthouse at -38
 *   -25 to +5            the plain: fields, a village, and the river winding
 *                        across it from the mountains' feet to the sea
 *   +2 to +22            a lake at the foot of the hills
 *   +12 to +38           the hills, green and wooded, behind the lake and beside the desert
 *   +34 and beyond       the desert: dunes from the foot of the fort to the horizon
 *   far ahead, -20 to +35, behind everything: the mountains, snow on their tops
 *
 * Every form has its own part of the view, so an arrow over one points at
 * nothing else.
 */

/** How far below the bastion's roof the plain is, in metres. */
export const LAND = -42;
/** The top of the rock the bastion stands on, over the plain, and how far out its foot is. */
export const ROCK = 39;
export const ROCK_WIDE = 64;
/** The sea, the lake and the river: how high their water stands over the plain. */
export const SEA_LEVEL = -1.4;
export const LAKE_LEVEL = -0.6;

/**
 * Strong and all different; none white, grey or sky blue, since most hang against the sky. The plain's, the river's
 * and the lake's hang against the land (green grass, dark woods, pale rock), where no one colour can be read, so
 * the tool stands those three on a pale board, and they are dark enough for it.
 */
export const FORM_COLOURS = {
  title: '#1c64c4',
  mountain: '#6d3fa8',
  hill: '#2f7d32',
  plain: '#e04a00',
  desert: '#c2185b',
  river: '#0d47a1',
  lake: '#00796b',
  sea: '#283593',
  island: '#8a5a00',
  ocean: '#ad1457',
};

/**
 * What the lesson does on each step, in step order. The tool writes the same
 * list into the place, and landforms.js lights up the form a step names.
 */
export const ACTS = ['hello', 'mountain', 'hill', 'plain', 'desert', 'river', 'lake', 'sea', 'island', 'ocean', 'bye'];

/* ------------------------------------------------------------ the shapes -- */

/** The coast: x of the water's edge at a given z. Sea to the left of it. */
export function coastX(z) {
  const along = z <= 0 ? -42 + 0.37 * z : -42 - 0.35 * z;
  return along + 14 * Math.sin(z / 47) + 6 * Math.sin(z / 17 + 1.3);
}

export const ISLAND = { x: -244, z: -300, radius: 46, high: 15 };

/** The river, from where it leaves the mountains to its mouth in the sea, each [x, z]. */
export const RIVER = {
  points: [[112, -836], [58, -784], [-10, -735], [-62, -610], [-70, -505], [-12, -425], [28, -348], [-26, -288], [-86, -252], [-128, -232], [-190, -214]],
  width: 18,
};

export const LAKE = { x: 48, z: -208, rx: 42, rz: 28 };

/**
 * An open meadow on the side of the nearest hill that faces the fort, over the lake: no tree grows inside it
 * (landforms.js), and the goats of the HILL step graze on it (tools/build/landforms.js). In the woods they
 * were behind the trees and could not be seen.
 */
export const MEADOW = { x: 112, z: -204, radius: 22 };

/** Each hill: [x, z, how high, how wide]. */
export const HILLS = [
  [128, -240, 62, 62],
  [194, -342, 84, 88],
  [95, -370, 44, 56],
  [150, -486, 64, 82],
  [262, -486, 76, 90],
];

/**
 * The mountains are real models (photographed rock and snow), stood on the
 * land far ahead: which model, where its middle is, how many times its own
 * width and height it is drawn, how far it is turned, and how high over the
 * plain its foot stands. A model of a mountain has a flat skirt of snow round
 * its foot and gentle lower slopes, which on a land are a white plate lying on
 * the hills: everything of the model lower than `cut` (in the model's own
 * metres, of its 40) is left out, and the land rises under it instead, `feet`: each [x, z, how wide, how
 * high the land stands where the model begins], a cone of rock and woods
 * the mountain's sides come down onto.
 */
export const MOUNTAINS = [
  { model: 'realpeak', x: 60, z: -1120, wide: 3.9, high: 14.2, turn: 0, base: -62, cut: 14, feet: [[60, -1120, 335, 108]] },
  { model: 'realrange', x: 560, z: -1300, wide: 1.9, high: 12.2, turn: 90, base: -42, cut: 13, feet: [[317, -1262, 250, 120], [736, -1290, 250, 120], [530, -1300, 230, 100]] },
  { model: 'realpeak', x: -215, z: -1330, wide: 3.2, high: 11.4, turn: 140, base: -56, cut: 14, feet: [[-215, -1330, 275, 92]] },
];
/** The top of the middle mountain, the one the lesson points at: [x, metres over the plain, z], measured in the browser. */
export const PEAK = [79, 506, -1076];

/** The desert: everything to the right of a line from the fort, this many degrees right of straight ahead. */
export const DESERT = { from: 34 };

/** The village on the plain: its middle, and each house as [model, x, z, turn in degrees]. */
export const VILLAGE = {
  x: -52, z: -176,
  houses: [
    ['realmudhouse', -66, -166, 20], ['realmudhouse', -48, -190, 110], ['realmudhouse', -34, -170, -40],
    ['realoldhouse', -58, -184, 190], ['realverandahouse', -44, -158, 160], ['realbarn', -74, -186, 70],
  ],
};

/** Smooth noise from about -1 to 1, the same everywhere it is worked out. */
function hash(ix, iz, seed) {
  const s = Math.sin(ix * 127.1 + iz * 311.7 + seed * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
export function noise(x, z, seed = 1) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz, seed), b = hash(ix + 1, iz, seed), c = hash(ix, iz + 1, seed), d = hash(ix + 1, iz + 1, seed);
  return (a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz) * 2 - 1;
}
/** A few octaves of it. */
export function fbm(x, z, seed = 1, octaves = 4) {
  let sum = 0, size = 1, most = 0;
  for (let i = 0; i < octaves; i += 1) {
    sum += noise(x * size, z * size, seed + i * 17) / size;
    most += 1 / size;
    size *= 2.03;
  }
  return sum / most;
}

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
export const smooth = (a, b, v) => { const k = clamp01((v - a) / (b - a)); return k * k * (3 - 2 * k); };

/** The river as many short pieces: a point every few metres along a smooth curve. */
function riverLine() {
  const p = RIVER.points;
  const out = [];
  for (let i = 0; i < p.length - 1; i += 1) {
    const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)];
    const steps = Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 5);
    for (let s = 0; s < steps; s += 1) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      const at = (k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
      out.push([at(0), at(1)]);
    }
  }
  out.push(p[p.length - 1]);
  return out;
}
export const RIVER_LINE = riverLine();
const RIVER_BOX = RIVER_LINE.reduce((box, [x, z]) => [Math.min(box[0], x), Math.max(box[1], x), Math.min(box[2], z), Math.max(box[3], z)], [Infinity, -Infinity, Infinity, -Infinity]);

/** How far a place is from the middle of the river, in metres (anything over 90 is just "far"). */
export function riverDistance(x, z) {
  if (x < RIVER_BOX[0] - 90 || x > RIVER_BOX[1] + 90 || z < RIVER_BOX[2] - 90 || z > RIVER_BOX[3] + 90) return 999;
  let best = Infinity;
  const line = RIVER_LINE;
  for (let i = 0; i < line.length - 1; i += 1) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1];
    if (Math.abs(x - ax) > best + 6 || Math.abs(z - az) > best + 6) continue;
    const dx = bx - ax, dz = bz - az;
    const k = clamp01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    const d = Math.hypot(x - ax - dx * k, z - az - dz * k);
    if (d < best) best = d;
  }
  return best;
}

/** How far a place is from the lake's middle: 1 at its shore. */
export const lakeDistance = (x, z) => Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);

/**
 * How much of each form a place is, each 0 to 1, and its height over the
 * plain without the river and the lake cut into it. Light enough to be worked
 * out a hundred thousand times, which the shadows the hills throw need.
 */
export function shape(x, z) {
  const r = Math.hypot(x, z);
  const angle = Math.atan2(x, -z); // 0 straight ahead, positive to the right

  // The rock under the bastion: steep at the top, easing out onto the plain.
  const t = clamp01((r - 4) / ROCK_WIDE);
  const rock = ROCK * (1 - t) ** 1.8 + (r < ROCK_WIDE + 6 ? 2.6 * fbm(x / 9, z / 9, 3) * (1 - t) : 0);

  // The plain: nearly flat, a little roll in it.
  let h = 0.5 * fbm(x / 70, z / 70, 5);

  // The sea first, since nothing else may stand in it but the island.
  const s = x - coastX(z);
  const sea = smooth(2, -10, s);

  // Hills: round, soft, wooded.
  let hill = 0, hillHigh = 0;
  for (const [hx, hz, high, wide] of HILLS) {
    const d = Math.hypot(x - hx, z - hz) / wide;
    if (d < 1) {
      const k = (1 - d * d) ** 2;
      hill = Math.max(hill, k);
      hillHigh += high * k * (1 + 0.16 * fbm(x / 28, z / 28, 9) + 0.05 * fbm(x / 9, z / 9, 11));
    }
  }
  h += hillHigh;

  // The desert: everything right of a line from the fort, up to the hills' feet. Dunes in long
  // crests, each with a gentle side the wind climbs and a steep side the sand slides down.
  const edge = (DESERT.from * Math.PI) / 180 + 0.09 * noise(r / 130, 3.7, 47);
  const into = r * Math.sin(Math.min(Math.PI / 2, Math.max(-Math.PI / 2, angle - edge)));
  // Behind the child's right shoulder it thins out again, so there is no hard edge straight behind.
  const desert = smooth(-6, 30, into) * smooth(3.1, 2.5, angle) * smooth(ROCK_WIDE - 8, ROCK_WIDE + 16, r) * (1 - sea) * (1 - smooth(0.0, 0.045, hill));
  if (desert > 0) {
    const p = (x * 0.82 - z * 0.57) / 54 + 1.25 * noise(x / 95, z / 95, 41);
    const f = p - Math.floor(p);
    const up = f < 0.7 ? f / 0.7 : (1 - f) / 0.3;
    const crest = up * up * (3 - 2 * up);
    const tall = 7.5 + 4.5 * fbm(x / 150, z / 150, 43) + 22 * smooth(260, 1100, r);
    h += desert * (1.4 + tall * crest + 0.9 * fbm(x / 21, z / 21, 45));
  }

  // The mountains' feet: the land climbs, in wooded ridges, to where the mountains stand. Under each
  // mountain it rises in a cone, which the mountain's sides come down onto. The river comes out of a
  // valley cut through all of it.
  let foot = 0;
  if (z < -700 && r < 2200) {
    const valley = smooth(22, 110, riverDistance(x, z));
    foot = smooth(735, 890, -z - 0.14 * Math.abs(x - 80)) * (1 - desert) * (1 - smooth(1600, 2100, r)) * valley;
    const ridges = 1 - Math.abs(noise(x / 130, z / 130, 21));
    if (foot > 0) h += foot * (58 + 80 * ridges * ridges + 30 * fbm(x / 60, z / 60, 23));
    for (const { feet } of MOUNTAINS) {
      for (const [fx, fz, wide, high] of feet) {
        const d = Math.hypot(x - fx, z - fz) / wide;
        if (d >= 1) continue;
        const cone = high * 2.1 * (1 - d) ** 0.9 * (0.82 + 0.3 * ridges + 0.1 * fbm(x / 40, z / 40, 25)) * valley * (1 - desert);
        if (cone > h) h = cone;
        foot = Math.max(foot, smooth(1, 0.8, d) * valley * (1 - desert));
      }
    }
  }

  // A far ring of blue hills, round the land side of the horizon (not over the sea).
  if (r > 1500 && s > 300) h += smooth(1500, 2300, r) * (120 + 110 * fbm(x / 400, z / 400, 31)) * (1 - 0.6 * desert);

  // The sea: the beach shelves into it, and it deepens quickly.
  if (s < 20) {
    const k = smooth(20, -6, s);
    h = h * (1 - k) + Math.max(-9, s * 0.2) * k;
  }

  // The island: a hump in the sea with a beach round it.
  const di = Math.hypot(x - ISLAND.x, z - ISLAND.z) / ISLAND.radius;
  let island = 0;
  if (di < 1.4) {
    const k = smooth(1.4, 0, di);
    const top = -9 + (ISLAND.high + 9) * k ** 0.85 + 1.6 * fbm(x / 13, z / 13, 51) * k;
    if (top > h) h = top;
    island = smooth(1.02, 0.7, di);
  }

  const onRock = r < ROCK_WIDE + 6 && rock > h;
  if (onRock) h = rock;

  const plain = clamp01(1 - hill * 1.4 - foot * 1.5 - desert - sea - island) * smooth(ROCK_WIDE - 6, ROCK_WIDE + 10, r);
  return { h, hill, foot, desert, sea, island, plain, rock: 1 - smooth(ROCK_WIDE - 12, ROCK_WIDE + 8, r) };
}

/** The height of the land over the plain, with the river's bed and the lake's cut into it. */
export function height(x, z) {
  let { h } = shape(x, z);
  const dr = riverDistance(x, z);
  if (dr < RIVER.width) h = Math.min(h, h - 3.4 * (1 - smooth(RIVER.width * 0.4, RIVER.width, dr)));
  const dl = lakeDistance(x, z);
  if (dl < 1.3) h = Math.min(h, h - 3.6 * (1 - smooth(0.82, 1.3, dl)));
  return h;
}

/** Where a thing standing on the land at x z stands, as y in the place's space. */
export function groundAt(x, z) {
  return LAND + height(x, z);
}

/** A place a given number of degrees right of straight ahead and a given number of metres off, as [x, z]. */
export function toward(degrees, far) {
  const a = (degrees * Math.PI) / 180;
  return [Math.sin(a) * far, -Math.cos(a) * far];
}

/**
 * How high the river's water stands over the plain at each point of RIVER_LINE:
 * it follows the land down, never runs uphill, and meets the sea at the sea's level.
 */
function riverLevel() {
  const line = RIVER_LINE;
  const along = [0];
  for (let i = 1; i < line.length; i += 1) along.push(along[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const total = along[along.length - 1];
  const level = line.map(([x, z], i) => {
    const toSea = smooth(total - 70, total - 10, along[i]);
    return (shape(x, z).h - 1.0) * (1 - toSea) + SEA_LEVEL * toSea + 0.04;
  });
  for (let i = level.length - 2; i >= 0; i -= 1) level[i] = Math.max(level[i], level[i + 1]);
  return { level, along };
}
export const { level: RIVER_LEVEL, along: RIVER_ALONG } = riverLevel();
