/**
 * Where everything is in the rhyme "Jack and Jill" (tools/build/rhymejackjill.js),
 * and WHEN each thing in it happens: the hill, the path up it, the well on
 * top, the ways Jack and Jill go, and the beats of every step. Read by the
 * lesson tool (to stand trees and flowers on the hill, hang the words and
 * move the child) and by jackjill.js (to draw the hill and move the
 * children), so the two agree. Nothing here touches the scene: Node reads it.
 *
 * The land. The child starts at the foot (the origin), facing −z. Ahead is one
 * round green hill with a brown earth path up its front and a stone well on
 * its top, against the sky. For "went up the hill" the child walks up the
 * path behind Jack and Jill to a place part of the way up (`UP`), and stays
 * there to the end: from there the well is under four metres away, a little
 * above the child's eyes, and the last of the path comes down the steep top
 * of the hill straight to the child's feet. That is where Jack tumbles.
 *
 * Why the child moves: seen from the foot, two children at a well on top of
 * a real hill are a tenth of the view high, and nobody can see what they do
 * there. That was the fault of the first two versions of this lesson.
 */

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const r2 = (n) => Math.round(n * 100) / 100;

/**
 * The hill: where its middle is, how much wider it is than deep, how high and
 * how far out its round body goes, and the knob on top of it, which is flat
 * for `flat` metres round the middle (the well stands there) and falls
 * steeply to nothing by `knobFoot`.
 */
export const HILL = { x: 0.75, z: -9.6, wide: 1.3, base: 2.1, radius: 7.3, knob: 0.7, flat: 1.05, knobFoot: 2.5 };

/** How high the ground is at a place, in metres. Flat everywhere but the hill. */
export function heightAt(x, z) {
  const r = Math.hypot((x - HILL.x) / HILL.wide, z - HILL.z);
  const s = r / HILL.radius;
  const base = s < 1 ? HILL.base * (1 - s * s) ** 1.3 : 0;
  const knob = HILL.knob * (1 - smooth((r - HILL.flat) / (HILL.knobFoot - HILL.flat)));
  return base + knob;
}

/** The top of the hill. */
export const TOP = heightAt(HILL.x, HILL.z);

/** Where the child stands: at the foot for the hello, and part of the way up from then on ("x y z", as a step's `stand`). */
const UP_Z = -5.65;
export const STANDS = {
  foot: [0, 0, 0],
  up: [0, r2(heightAt(0, UP_Z)), UP_Z],
};

/**
 * The well on the hilltop: a ring of stones, two wooden posts left and right
 * of it with a beam across, a wheel under the beam and the rope over the
 * wheel. Seen square on from where the child stands.
 */
export const WELL = { x: 1.5, z: -9.55, radius: 0.62, high: 0.8, posts: 0.95, beam: 2.15, wheel: 0.11 };

/* ------------------------------------------------------------------ ways -- */

/**
 * A smooth line through `points` ([x, z] each), as many short straight pieces:
 * `{ pts, at, length }`, `at[i]` being how far along `pts[i]` is.
 */
export function way(points, step = 0.08) {
  const pts = [];
  const last = points.length - 1;
  for (let i = 0; i < last; i += 1) {
    const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(last, i + 2)];
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let j = 0; j < n; j += 1) {
      const t = j / n, t2 = t * t, t3 = t2 * t;
      const f = (k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3);
      pts.push({ x: f(0), z: f(1) });
    }
  }
  pts.push({ x: points[last][0], z: points[last][1] });
  return measured(pts);
}

function measured(pts) {
  const at = [0];
  for (let i = 1; i < pts.length; i += 1) at.push(at[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  return { pts, at, length: at[at.length - 1] };
}

/** `gone` metres along a way: where that is and which way it runs there. Past either end: the end. */
export function along(line, gone) {
  const { pts, at } = line;
  const g = Math.max(0, Math.min(line.length, gone));
  let lo = 0, hi = at.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (at[mid] <= g) lo = mid; else hi = mid; }
  const k = (g - at[lo]) / Math.max(1e-6, at[hi] - at[lo]);
  const p = pts[lo], q = pts[hi];
  return { x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k, facing: Math.atan2(q.x - p.x, q.z - p.z), done: gone >= line.length };
}

/** The part of a way between two distances along it, moved `off` metres to its right (less than nought: to its left), then on to `end` ([x, z]) if there is one. */
export function lane(line, from, to, off, end) {
  const pts = [];
  for (let g = from; g < to; g += 0.08) {
    const w = along(line, g);
    pts.push({ x: w.x - Math.cos(w.facing) * off, z: w.z + Math.sin(w.facing) * off });
  }
  if (end) {
    // Round the corner to the place it ends at, not straight at it.
    const p = pts[pts.length - 1];
    const far = Math.hypot(end[0] - p.x, end[1] - p.z);
    const n = Math.max(2, Math.ceil(far / 0.08));
    for (let i = 1; i <= n; i += 1) pts.push({ x: p.x + ((end[0] - p.x) * i) / n, z: p.z + ((end[1] - p.z) * i) / n });
  }
  return measured(pts);
}

/**
 * The brown path, down its middle: from behind the child at the foot, up the
 * front of the hill, past where the child stands for the rest of the rhyme,
 * round the left of the steep top and across it to the well.
 */
export const PATH = way([
  [0.5, 5], [0.1, 1.6], [0, 0], [0, -2.3], [0.22, -3.7], [0, -4.8], [0, UP_Z],
  [-0.3, -6.6], [-0.5, -7.35], [-1.05, -8.15], [-0.75, -8.8], [0, -9.05], [0.7, -9.05],
]);
export const PATH_WIDE = 1.25;

/**
 * Where the two children stand. Jill is on the child's left and Jack on the
 * right all the way through, so they never have to cross.
 */
export const SPOTS = {
  /** At the foot, facing the child (their places on the path: see `CLIMB`). */
  jillFoot: { x: -0.5, z: -2.3 },
  jackFoot: { x: 0.5, z: -2.3 },
  /** At the well: Jack at its left side, where he works the rope and hides neither the well nor the pail; Jill a step to his left, watching. */
  jackWell: { x: 0.75, z: -9.2 },
  jillWell: { x: -0.3, z: -9.35 },
  /** In front of the child after the tumble, two steps away (so they are seen whole, feet and all): where they sit, get up, laugh and wave. */
  jackNear: { x: 0, z: -7.6 },
  jillNear: { x: -1, z: -7.55 },
};

/**
 * The ways they walk up: side by side on the path, Jill on its left and Jack
 * on its right, half a metre from its middle, and each round to their place
 * at the well. Each is one smooth line of its own. (A line drawn half a metre
 * inside the path's last tight bend doubles back on itself, and a child on it
 * spins round for a moment: so these are set out by hand, beside the path's
 * own points.)
 */
export const CLIMB = {
  jack: way([
    [SPOTS.jackFoot.x, SPOTS.jackFoot.z], [0.7, -3.7], [0.5, -4.8], [0.5, UP_Z], [0.2, -6.6], [0, -7.35],
    [-0.42, -7.95], [-0.38, -8.45], [0.1, -8.88], [SPOTS.jackWell.x, SPOTS.jackWell.z],
  ]),
  jill: way([
    [SPOTS.jillFoot.x, SPOTS.jillFoot.z], [-0.28, -3.7], [-0.5, -4.8], [-0.5, UP_Z], [-0.8, -6.6], [-1, -7.35],
    [-1.5, -8.15], [-1.3, -8.85], [-0.85, -9.25], [SPOTS.jillWell.x, SPOTS.jillWell.z],
  ]),
  /** How far up their ways they have got when the child, walking behind them, stops: a step and a half ahead of the child. */
  ahead: 5.1,
};

/** Where each trips, on the path at the edge of the top; and the tumbles, down the path to the child's feet. */
export const TUMBLE = {
  jack: way([[0, -8.98], [-0.6, -8.7], [-0.5, -8.15], [SPOTS.jackNear.x, SPOTS.jackNear.z]], 0.06),
  jill: way([[-0.42, -9.02], [-0.98, -8.7], [-1.22, -8.15], [SPOTS.jillNear.x, SPOTS.jillNear.z]], 0.06),
};

/** Where the pail bounces as it rolls down beside Jack, and where it comes to rest on its side. */
export const PAIL_BOUNCES = [[0.42, -8.5], [0.72, -8.1], [0.92, -7.85]];
export const PAIL_REST = { x: 1.05, z: -7.65 };

/* ----------------------------------------------------------------- beats -- */

/**
 * WHEN things happen in each step: every number is a part of the step's
 * SPOKEN time (0 is the moment the voice begins, 1 the end of the step), so a
 * step made longer (a slower voice, a sung line) stretches its acting with
 * it and nothing here need change. To move a moment (the trip onto the word
 * "fell", say), change its number here. The steps' lengths are handed to
 * `jackjilllife` by the lesson tool (`times`), with the seconds the child
 * spends walking before the voice starts (`walks`): run the tool again after
 * the lengths change.
 */
export const BEATS = {
  /** They wave from the start; Jack holds the pail up between `show`; Jill gives a hop at `hop`. */
  hello: { show: [0.4, 0.62], hop: 0.68 },
  /** They reach the well by `arrive`. (They turn and set off as the step begins and are `CLIMB.ahead` up the path when the child stops walking.) */
  up: { arrive: 0.55 },
  /**
   * The pail is on the hook by `hook`, at the bottom by `down`, starts up at `dip` (full), is up by `top`; Jack has
   * it off the hook and in his hand by `off`, and they cheer from `cheer`. (He takes it off here, not at the start
   * of the next line: there he has a second and a half to walk to the edge and trip on the word "fell".)
   */
  fetch: { hook: 0.1, down: 0.36, dip: 0.44, top: 0.74, off: 0.82, cheer: 0.85 },
  /** Jack walks to the edge with the pail, trips at `trip`, is sitting at the child's feet by `land`, and holds his head from `hold`. */
  fell: { trip: 0.16, land: 0.52, hold: 0.58 },
  /** Jill runs to the edge, trips at `trip` and is sitting beside Jack by `land`; his stars are gone by `stars`. */
  tumble: { trip: 0.1, land: 0.5, stars: 0.42 },
  /** Up between `up`, dusting themselves off between `dust`, jumping between `jump`, laughing from `laugh`, waving from `wave`. */
  fine: { up: [0.02, 0.16], dust: [0.17, 0.28], jump: [0.29, 0.47], laugh: 0.47, wave: 0.74 },
  /** They clap along, and wave from `wave`. */
  together: { wave: 0.82 },
  bye: { hop: 0.45 },
};
