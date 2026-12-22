/**
 * Where everything is on the milkweed plant of the butterfly life-cycle
 * lesson, and when it happens. Read by the builder that draws the plant and
 * the little lives on it (butterflycycle.js) and by the tool that writes the
 * lesson (tools/build/butterflycycle.js), so the butterfly the tool flies in
 * lands on the very leaf the builder draws.
 *
 * The plant is a milkweed (आक, the Indian milkweed): broad grey-green leaves
 * in pairs up a thick stem, the plant a monarch butterfly lays its eggs on
 * and its caterpillar eats. It is drawn about seven times life size, so a
 * child a metre away can see an egg on a leaf: the leaf the story happens on
 * is as long as the child's arm. Everything on it happens on its upper half
 * (w < 0), the half that faces the child.
 *
 * Numbers are in metres. `PLANT.at` is the plant's place in the land (the top
 * of its pot), and every other point is from there: x to the child's right,
 * y up, z towards the child. Times are seconds into a step.
 *
 * Plain numbers only: no three.js here, so the tool can read it in Node.
 */

/** The plant's place in the land: the middle of the top of its pot. The child is at 0 0 0, eyes 1.25 up, looking along -z. */
export const PLANT = { at: [0.1, 0.72, -1.15] };

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/**
 * A leaf's frame: where it leaves the stem (`base`), the line of its midrib
 * (`u`), across it (`v`) and out of its upper face (`n`), and its size.
 * `up` is roughly the way the upper face looks; it is squared to the midrib.
 */
export function frame(base, dir, up, length, width) {
  const u = unit(dir);
  const n = unit(add(up, scale(u, -dot(up, u))));
  const v = cross(n, u);
  return { base, u, v, n, length, width };
}

/** How wide a milkweed leaf is at `s` along its midrib (0 at the stem, 1 at the tip), as a share of its widest: a broad oval, round at the tip. */
export function halfWidth(s) {
  if (s <= 0 || s >= 1) return 0;
  return Math.pow(Math.sin(Math.PI * Math.pow(s, 0.85)), 0.75);
}

/**
 * A point on a leaf's upper face. `s` along the midrib (0 stem, 1 tip); `w`
 * across it (-1 one edge, 1 the other); `lift` metres out of the face. The
 * leaf is cupped a little (its edges rise) and its tip droops.
 */
export function leafPoint(f, s, w, lift = 0) {
  const half = (halfWidth(s) * f.width) / 2;
  const cup = f.width * 0.05 * w * w * halfWidth(s);
  const droop = -0.06 * f.length * s * s;
  const along = s * f.length;
  return add(add(add(f.base, scale(f.u, along)), scale(f.v, w * half)), scale(f.n, cup + droop + lift));
}

/** The stem: up the middle of the pot, leaning a little away from the child. */
export const STEM = [[0, -0.03, 0], [0.01, 0.3, -0.04], [0, 0.62, -0.08], [-0.02, 0.96, -0.12]];

/**
 * The leaf where the story happens: low on the stem, reaching out to the
 * child's left and a little towards them, its upper face turned up towards
 * the child's eyes.
 */
export const HERO = frame([-0.03, 0.4, -0.02], [-1, 0.1, 0.3], [0.05, 0.5, 0.86], 0.76, 0.46);

/** The other leaves, in pairs up the stem as a milkweed grows them: [base, dir, up, length, width]. */
export const LEAVES = [
  [[0.03, 0.4, -0.05], [1, 0.1, -0.45], [0, 1, 0.35], 0.62, 0.38],
  [[0.01, 0.2, -0.03], [-0.5, 0.0, -1], [0, 1, 0], 0.58, 0.36],
  [[0.02, 0.21, -0.02], [0.75, 0.02, 0.9], [0, 1, 0.3], 0.5, 0.31],
  [[0.01, 0.58, -0.08], [-0.45, 0.18, -1], [0, 1, -0.1], 0.56, 0.34],
  [[0.01, 0.59, -0.06], [0.2, 0.2, 1], [0, 0.8, 0.6], 0.36, 0.23],
  [[-0.01, 0.76, -0.1], [-1, 0.3, 0.2], [0, 1, 0.3], 0.5, 0.31],
  [[0, 0.78, -0.1], [1, 0.28, -0.3], [0, 1, 0.1], 0.48, 0.3],
  [[-0.02, 0.9, -0.12], [-1, 0.35, 0.25], [0, 1, 0.25], 0.34, 0.22],
  [[-0.02, 0.91, -0.12], [1, 0.4, -0.3], [0, 1, -0.1], 0.34, 0.22],
  [[0.02, 0.06, -0.01], [1, -0.1, 0.1], [0, 1, 0.2], 0.48, 0.3],
];

/** The twig the pupa hangs from: out to the child's right, a little towards them. */
export const TWIG = { from: [0.01, 0.64, -0.08], to: [0.46, 0.68, 0.08], thick: 0.02 };
/** Where on the twig the caterpillar hangs, as a share of the way along it, and how long it hangs (the pupa). */
export const HANG = { along: 0.7, pupa: 0.26 };

/** A point along the twig, 0 at the stem, 1 at its end; its underside, where the silk is. */
export function twigPoint(k) {
  const p = add(TWIG.from, scale(add(TWIG.to, scale(TWIG.from, -1)), k));
  return add(p, [0, -TWIG.thick, 0]);
}

/** The cluster of flowers at the top, where the butterfly first comes to drink. */
export const FLOWERS = { at: [-0.02, 1.0, -0.12], wide: 0.2 };

/** Where the eggs are laid on the hero leaf: [s, w]. */
export const EGGS = [[0.56, -0.36]];
/** How big an egg is (its height), drawn about thirty times life size so a child can see it at a metre. */
export const EGG = { tall: 0.05 };

/**
 * The bites taken out of the hero leaf, one after another, in leaf space:
 * [s, w-side, depth]. The caterpillar starts at the edge near the eggs and
 * eats its way along it towards the tip, then round the tip.
 */
export const BITES = [
  [0.6, -1, 0.3], [0.66, -1, 0.34], [0.54, -1, 0.3], [0.72, -1, 0.36], [0.48, -1, 0.26],
  [0.78, -1, 0.4], [0.84, -1, 0.42], [0.42, -1, 0.24], [0.9, -0.6, 0.38], [0.94, 0, 0.3],
  [0.9, 0.6, 0.34], [0.84, 1, 0.36], [0.6, -0.6, 0.15], [0.7, -0.55, 0.16], [0.78, 1, 0.3],
  [0.36, -1, 0.2], [0.72, 1, 0.28], [0.64, 1, 0.24],
];

/** The plant's own point, in the land: for the tool. */
export const inLand = (p) => add(PLANT.at, p);
