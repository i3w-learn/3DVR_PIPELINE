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
 * at y = LAND. Round the child, from left to right:
 *
 *   left:          the sea, out to an open horizon (the ocean); an island
 *                  with a lighthouse in it; a beach along the coast
 *   ahead:         the plain, with fields; a river winds across it from the
 *                  foot of the mountains to the sea
 *   far ahead:     the mountains, snow on their tops
 *   ahead, right:  a lake on the plain
 *   right:         rounded hills, and beyond them, round to the child's right hand,
 *                  the desert's golden dunes
 *
 * Every form has its own part of the view, so an arrow over one points at
 * nothing else.
 */

/** How far below the bastion's roof the plain is, in metres. */
export const LAND = -30;
/** The top of the rock the bastion stands on, over the plain. */
export const ROCK = 27;
/** The sea, the lake and the river: how high their water stands over the plain. */
export const SEA_LEVEL = -1.6;
export const LAKE_LEVEL = -0.5;

/** Strong and all different; none white, grey or sky blue, since they hang against the sky. */
export const FORM_COLOURS = {
  title: '#1c64c4',
  mountain: '#6d3fa8',
  hill: '#2f7d32',
  plain: '#b4560f',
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
  const along = z <= 0 ? -60 + 0.55 * z : -60 - 0.3 * z;
  return along + 12 * Math.sin(z / 37) + 6 * Math.sin(z / 13 + 1.3);
}

export const ISLAND = { x: -275, z: -205, radius: 50, high: 17 };

/** The river, from where it leaves the mountains to its mouth in the sea, each [x, z]. */
export const RIVER = {
  points: [[118, -660], [104, -590], [78, -520], [62, -455], [30, -400], [14, -340], [-6, -290], [-44, -250], [-92, -218], [-128, -205], [-175, -198]],
  width: 15,
};

export const LAKE = { x: 88, z: -150, rx: 42, rz: 26 };

/** Each hill: [x, z, how high, how wide]. */
export const HILLS = [
  [178, -190, 44, 60],
  [225, -250, 52, 70],
  [140, -262, 26, 46],
  [285, -195, 34, 55],
  [205, -150, 28, 45],
];

/** Each mountain: [x, z, how high, how wide]. */
export const MOUNTAINS = [
  [20, -980, 330, 300],
  [230, -900, 400, 260],
  [430, -1010, 340, 300],
  [-170, -1090, 280, 320],
  [610, -820, 260, 250],
  [130, -1220, 380, 330],
  [-20, -1250, 300, 300],
];
/** Over how many metres the snow lies, with a wander. */
export const SNOW_LINE = 320;

export const DESERT = { x: 265, z: -10, rx: 140, rz: 130 };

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
    const steps = Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 4);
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

/** How far a place is from the middle of the river, in metres. */
export function riverDistance(x, z) {
  let best = Infinity;
  const line = RIVER_LINE;
  for (let i = 0; i < line.length - 1; i += 1) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1];
    const dx = bx - ax, dz = bz - az;
    const k = clamp01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    const d = Math.hypot(x - ax - dx * k, z - az - dz * k);
    if (d < best) best = d;
  }
  return best;
}

/**
 * How much of each form a place is, each 0 to 1, and its height over the
 * plain without the river and the lake cut into it. Light enough to be worked
 * out a million times, which the shadows the hills throw need.
 */
export function shape(x, z) {
  const r = Math.hypot(x, z);

  // The rock under the bastion: steep at the top, easing out onto the plain.
  const t = clamp01((r - 5) / 62);
  const rock = ROCK * (1 - t) ** 2 + (r < 70 ? 2.2 * fbm(x / 9, z / 9, 3) * (1 - t) : 0);

  // The plain: nearly flat, a little roll in it.
  let h = 0.35 * fbm(x / 60, z / 60, 5);

  // Hills: round, soft, grassy and rocky.
  let hill = 0;
  for (const [hx, hz, high, wide] of HILLS) {
    const d = Math.hypot(x - hx, z - hz) / wide;
    if (d < 1) {
      const k = (1 - d * d) ** 2;
      hill = Math.max(hill, k);
      h += high * k * (1 + 0.12 * fbm(x / 25, z / 25, 9));
    }
  }

  // Mountains: tall, steep, ridged.
  let mountain = 0;
  for (const [mx, mz, high, wide] of MOUNTAINS) {
    const d = Math.hypot(x - mx, z - mz) / wide;
    if (d < 1) {
      const k = (1 - d) ** 1.5;
      mountain = Math.max(mountain, smooth(0, 0.25, k));
      const ridges = 1 - Math.abs(noise(x / 70, z / 70, 21));
      h += high * k * (0.78 + 0.32 * ridges * ridges);
    }
  }

  // A far ring of blue hills, round the land side of the horizon (not over the sea).
  if (r > 1500 && x > coastX(z) + 300) h += smooth(1500, 2300, r) * (120 + 110 * fbm(x / 400, z / 400, 31));

  // The desert: low dunes in long crests.
  const dd = Math.hypot((x - DESERT.x) / DESERT.rx, (z - DESERT.z) / DESERT.rz);
  const desert = 1 - smooth(0.75, 1.05, dd);
  if (desert > 0) {
    const crest = Math.abs(Math.sin((x * 0.55 + z * 0.84) / 15 + 1.8 * noise(x / 60, z / 60, 41)));
    h += desert * (1.5 + 9 * crest ** 1.6 + 2 * fbm(x / 30, z / 30, 43));
  }

  // The sea: the beach shelves into it, and it deepens quickly.
  const s = x - coastX(z);
  let sea = 0;
  if (s < 18) {
    const k = smooth(18, -6, s);
    sea = smooth(2, -10, s);
    h = h * (1 - k) + Math.max(-9, s * 0.22) * k;
  }

  // The island: a green hump in the sea with a beach round it.
  const di = Math.hypot(x - ISLAND.x, z - ISLAND.z) / ISLAND.radius;
  let island = 0;
  if (di < 1.4) {
    const k = smooth(1.4, 0, di);
    const top = -9 + (ISLAND.high + 9) * k ** 0.9 + 1.5 * fbm(x / 14, z / 14, 51) * k;
    if (top > h) h = top;
    island = smooth(0.8, 0.55, di);
  }

  if (r < 67 && rock > h) h = rock;

  const plain = clamp01(1 - hill * 1.3 - mountain - desert - sea - island) * smooth(55, 70, r);
  return { h, hill, mountain, desert, sea, island, plain, rock: 1 - smooth(55, 72, r) };
}

/** The height of the land over the plain, with the river's bed and the lake's cut into it. */
export function height(x, z) {
  let { h } = shape(x, z);
  const dr = riverDistance(x, z);
  if (dr < RIVER.width) h = Math.min(h, h - 3.2 * (1 - smooth(RIVER.width * 0.42, RIVER.width, dr)));
  const dl = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
  if (dl < 1.3) h = Math.min(h, h - 3.5 * (1 - smooth(0.85, 1.3, dl)));
  return h;
}

/** Where a thing standing on the land at x z stands, as y in the place's space. */
export function groundAt(x, z) {
  return LAND + height(x, z);
}
