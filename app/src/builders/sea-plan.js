/**
 * The sums the water animals lesson shares between the tool that lays it out
 * (tools/build/wateranimals.js) and the builder that draws it (seatoys.js).
 *
 * The crab walks on a mound of sand that the browser draws, and the lesson's
 * score says where its feet are; the octopus's arms are drawn by the browser,
 * and the tool hangs a number at the tip of each. Two sums drift apart; these
 * are the one.
 *
 * Numbers only, so the browser and the tool can both read it.
 */

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const ease = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const DEG = Math.PI / 180;

/** "0:12 6.2:12 7:72" as [[0, 12], [6.2, 12], [7, 72]]: at each second, a number. A bare "3.5" is [3.5]. */
export function keyed(text) {
  return String(text ?? '').trim().split(/\s+/).filter(Boolean).map((one) => one.split(':').map(Number));
}

/** The number a keyed list gives at second `t`: it eases from each to the next, and holds the first and the last. */
export function keyedAt(keys, t) {
  if (!keys.length) return 0;
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i + 1 < keys.length; i += 1) {
    const [a, from] = keys[i], [b, to] = keys[i + 1];
    if (t <= b) return from + (to - from) * ease((t - a) / Math.max(1e-6, b - a));
  }
  return keys[keys.length - 1][1];
}

/**
 * How far open (0 to 1) a list of windows is at second `t`. Each window is
 * [from, long]: it eases open over `inn` seconds from `from`, and shut over
 * `out` seconds by `from + long`.
 */
export function openAt(windows, t, inn = 0.3, out = 0.3) {
  let most = 0;
  for (const [from, long] of windows) {
    const u = t - from;
    if (u <= 0 || u >= long) continue;
    most = Math.max(most, Math.min(ease(u / inn), ease((long - u) / out)));
  }
  return most;
}

/**
 * The mound of sand: where its middle is, half of how wide (x) and how deep
 * (z) it is, and how high its top is over the floor.
 */
export const MOUND = { x: 0, z: -2.55, wide: 3.15, deep: 1.5, high: 0.62 };

/** How high the sand is at a place on the floor. Round on top, steeper at its edge: a heap, not a table. */
export function sandY(x, z, m = MOUND) {
  const u = (x - m.x) / m.wide, v = (z - m.z) / m.deep;
  const k = 1 - u * u - v * v;
  return k <= 0 ? 0 : m.high * k ** 0.7;
}

/**
 * The octopus, as it is drawn (its own measure: the lesson scales it). Its
 * arms leave the foot of its head side by side and hang down in a fan that
 * faces the child, so all eight can be counted: `roots` is where each leaves
 * (x), `leans` how far from straight down it hangs (degrees, towards +x),
 * `parts` how long its three parts are, and `lift` how much further out it
 * swings when it is the one being counted.
 */
export const OCTO = {
  roots: [-0.2, -0.145, -0.09, -0.03, 0.03, 0.09, 0.145, 0.2],
  leans: [-72, -52, -32, -11, 11, 32, 52, 72],
  parts: [0.2, 0.17, 0.14],
  lift: 14,
  /** How much each part bends on from the one before, outwards, at rest. */
  curl: [0, 8, 14],
};

/**
 * Where the tip of arm `i` is when it is lifted (counted), in the octopus's
 * own measure from the foot of its head: [x, y]. `beyond` goes that much
 * further along the way the tip points: where its number stands.
 */
export function octoTip(i, beyond = 0, lifted = 1) {
  const side = Math.sign(OCTO.leans[i]);
  let a = (OCTO.leans[i] + side * OCTO.lift * lifted) * DEG;
  let x = OCTO.roots[i], y = 0;
  OCTO.parts.forEach((long, k) => {
    a += side * OCTO.curl[k] * DEG;
    x += Math.sin(a) * long;
    y -= Math.cos(a) * long;
  });
  return [x + Math.sin(a) * beyond, y - Math.cos(a) * beyond];
}

/** A jellyfish's beat: how many seconds one squeeze and release takes. An umbrella beside it opens and shuts in the same time. */
export const PULSE = 1.7;

/** How far squeezed (0 to 1) a jellyfish is at lesson second `now`: a quick squeeze, a slow release. */
export function squeeze(now, late = 0) {
  const u = ((((now + late) / PULSE) % 1) + 1) % 1;
  return u < 0.28 ? ease(u / 0.28) : 1 - ease((u - 0.28) / 0.72);
}
