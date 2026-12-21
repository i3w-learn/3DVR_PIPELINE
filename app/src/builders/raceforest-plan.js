/**
 * The sums of the storybook forest that the race of the hare and the tortoise
 * runs through (builders/raceforest.js), with no scene in them.
 *
 * Two things read this: the forest's builder, in the headset, which lays the
 * ground and the path; and the lesson's tool on the laptop
 * (tools/build/storyharetortoise.js), which stands the animals, the flowers
 * and the trees on that ground. One copy of the sums, so a hare never runs
 * a hand above the path or a tree stands in it. Nothing here touches the
 * page: Node can read it.
 */

/** A stand-in for chance that gives the same numbers every time. */
export function seeded(seed) {
  let a = (Math.floor(seed) || 1) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);

/**
 * The smooth line through a list of places [x, z], as many short straight
 * pieces (`per` to each stretch between two places). It goes through every
 * place it is given and never swings wide of them.
 */
export function through(points, per = 12) {
  const mirror = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]];
  const P = [mirror(points[0], points[1]), ...points, mirror(points[points.length - 1], points[points.length - 2])];
  const gap = (a, b) => Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])) || 1e-3;
  const out = [];
  for (let i = 1; i < P.length - 2; i += 1) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    const t0 = 0, t1 = t0 + gap(p0, p1), t2 = t1 + gap(p1, p2), t3 = t2 + gap(p2, p3);
    for (let k = 0; k < per; k += 1) {
      const t = t1 + ((t2 - t1) * k) / per;
      const mix = (a, b, ta, tb) => [a[0] + ((b[0] - a[0]) * (t - ta)) / (tb - ta), a[1] + ((b[1] - a[1]) * (t - ta)) / (tb - ta)];
      const a1 = mix(p0, p1, t0, t1), a2 = mix(p1, p2, t1, t2), a3 = mix(p2, p3, t2, t3);
      out.push(mix(mix(a1, a2, t0, t2), mix(a2, a3, t1, t3), t1, t2));
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** A list written "a b c, a b c" as rows of numbers. */
export function rows(text) {
  return String(text ?? '')
    .split(',')
    .map((one) => one.trim().split(/\s+/).map(Number))
    .filter((one) => one.length && one.every(Number.isFinite));
}

/**
 * How high the ground is at a place.
 *
 * Each scene of the story is played in a dell: level where the animals act,
 * and rising gently all round, more steeply the further off. That is what
 * lets a child whose eyes are a metre and a quarter up see the path wind
 * away: on dead level ground a path thirty metres off is a sliver, and on
 * ground that rises to meet the eye it is a ribbon going up into the trees.
 *
 * `dell` is [x, z, level, far, high]: its middle, how many metres from the
 * middle the ground stays level, and how high it has risen `far` metres out.
 */
export function heightAt(dell, x, z) {
  const [cx, cz, level, far, high] = dell;
  const k = Math.max(0, (Math.hypot(x - cx, z - cz) - level) / (far - level));
  // Past `far` it goes on up at the slope it had there.
  return k <= 1 ? high * k ** 1.9 : high * (1 + 1.9 * (k - 1));
}

/** How far a place is from a line of short pieces [[x, z], …]. */
export function offLine(line, x, z) {
  let best = Infinity;
  for (let i = 1; i < line.length; i += 1) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i];
    const dx = bx - ax, dz = bz - az;
    const k = clamp01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1));
    const d = Math.hypot(x - ax - dx * k, z - az - dz * k);
    if (d < best) best = d;
  }
  return best;
}
