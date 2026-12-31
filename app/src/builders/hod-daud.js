/**
 * THE RACE of "First, second, third: the race" (hod.js), as sums and nothing else: who is where at every moment, in every language.
 * It asks for nothing (no page, no three), so tools/test/ordinal-race.test.js can prove in a second that what is taught is true:
 *
 *  - in the run everybody is read from the side, left to right; the last order of the run is the order of the finish;
 *  - each goes through the gate AT its word ("comes first", "comes second" ...): horse, camel, donkey, goat, duck, whatever is touched.
 *
 * PLACES. x goes along the track, to the right; the child looks at it from the side (along -z) from EYE. A runner's x is the place of its NOSE.
 * In the run the runners stay before the child and the ground goes by under them: `roll` is how far. A runner's own way over the
 * ground is roll + x, so its feet do not slide. Registers nothing.
 */
export const ORDER = ['ghoda', 'oont', 'gadha', 'bakri', 'battakh'];
/** How high the child's eye is over the track: in the run it stands on the grassy bank over against it, at the finish close to the track. */
export const HIGH = { run: 2.02, end: 1.30 };
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };

/** The five lanes of the run: how far from the child, and how high each lies: they lie on a bank that rises away from the child, so that none hides another. */
export const LANES = { battakh: { z: -3.78, y: 0 }, bakri: { z: -4.80, y: 0.06 }, gadha: { z: -5.90, y: 0.24 }, ghoda: { z: -7.30, y: 0.74 }, oont: { z: -8.90, y: 1.62 } };
export const SPEED = 2.3, RUN_ENDS = 13.0;
/** How fast each can go, metres a second: at that it runs with all its might. */
export const MIGHT = { ghoda: 2.3, oont: 2.3, gadha: 2.1, bakri: 2.1, battakh: 1.6 };
/** One stride of each [when it only just moves, when it runs with all its might], metres. */
export const STRIDES = { ghoda: [1.30, 2.35], oont: [1.65, 2.75], gadha: [0.90, 1.62], bakri: [0.78, 1.55], battakh: [0.24, 0.44] };

/** How far the ground has gone by, `e` seconds after "go". It sets off softly. */
const RISE = 1.5;
export const roll = (e) => (e <= 0 ? 0 : e < RISE ? SPEED * RISE * ((e / RISE) ** 3 - 0.5 * (e / RISE) ** 4) : SPEED * (e - RISE * 0.5));
/** What is lost when one stops for `hold` seconds from `at` on (its feet stand on the ground then, `deep` 1). */
const lost = (e, at, hold, deep = 1, ramp = 0.4) => { const up = (q) => (q <= 0 ? 0 : q < ramp ? ramp * ((q / ramp) ** 3 - 0.5 * (q / ramp) ** 4) : q - ramp * 0.5); return deep * SPEED * (up(e - at) - up(e - at - hold)); };

/** The run: [from, to (parts of the whole run), metres gained or lost against the others]. */
const GAINS = {
  gadha: [[0.02, 0.27, 2.45], [0.58, 0.94, 1.00]], oont: [[0.02, 0.28, 5.55], [0.50, 0.86, -2.00]], ghoda: [[0.02, 0.27, 0.65], [0.38, 0.78, 4.20]], bakri: [[0.04, 0.27, -1.28], [0.50, 0.85, -0.15]], battakh: [[0.03, 0.27, -1.62], [0.72, 0.98, 0.40]],
};
/** The donkey stops for a thistle; the duck falls over her own feet, and gets up again. Parts of the run, and seconds. */
export const THISTLE = { at: 0.44, hold: 1.15 }, TUMBLE = { at: 0.60, hold: 0.85, deep: 0.40 };
const longOf = (go) => RUN_ENDS - go;
export const thistleAt = (go) => go + THISTLE.at * longOf(go);
export const tumbleAt = (go) => go + TUMBLE.at * longOf(go);

/** Where the nose of `who` is in second `t` of the run (step 2), when "go" is said in second `go`. */
export function noseInRun(who, t, go) {
  const e = t - go, long = longOf(go); if (e <= 0) return 0; let x = 0; for (const [a, b, by] of GAINS[who]) x += by * smooth((e / long - a) / (b - a));
  if (who === 'gadha') x -= lost(e, THISTLE.at * long, THISTLE.hold); if (who === 'battakh') x -= lost(e, TUMBLE.at * long, TUMBLE.hold, TUMBLE.deep); return x;
}
/** The same as the child sees it: how far to the right, as a part of how far away it is. */
export const seenAt = (who, x) => x / -LANES[who].z;
/** Everybody in the run, the first one first. */
export const orderInRun = (t, go) => [...ORDER].sort((a, b) => seenAt(b, noseInRun(b, t, go)) - seenAt(a, noseInRun(a, t, go)));

/** THE FINISH. The gate, and the way of each through it: how far off it runs by, how fast, how far behind the gate its nose comes to rest. */
export const GATE = { x: -2.00, near: -2.45, far: -6.35, high: 2.62 };
export const FINISH = {
  ghoda: { z: -4.75, fast: 2.5, room: 2.2, first: 2.9 }, oont: { z: -5.5, fast: 2.4, room: 2.25, first: 2.7 }, gadha: { z: -4.45, fast: 2.2, room: 1.75, first: 2.3 }, bakri: { z: -4.2, fast: 2.2, room: 1.6, first: 2.1 }, battakh: { z: -4.0, fast: 1.4, room: 1.3, first: 1.75 },
};
/** So soon after its word each stands still: before it is named again, when the boy pins its ribbon on. */
export const SOON = 1.3;
/** Where the nose of `who` is in second `t` of its own step, when its word ("comes first") is said in second `word`: just at the gate then. */
const braking = (who, word) => { const { fast, room, first } = FINISH[who], v = Math.min(fast, first / Math.max(0.3, word)), most = room / v, held = Math.max(0, Math.min(most - 0.25, 2 * most - SOON)); return { v, held, T: 2 * (most - held) }; };
export function noseAtGate(who, t, word) {
  const { v, held, T } = braking(who, word), e = t - word; if (e <= held) return GATE.x + v * e; const q = Math.min(T, e - held); return GATE.x + v * (held + q - (q * q) / (2 * T));
}
export const restsAt = (who, word) => { const { held, T } = braking(who, word); return word + held + T; };
/** Who is through the gate in second `t` of step `step` (3 to 7), in the order in which they came. `cross`: when the word of each of these steps is said. */
export function through(step, t, cross) { const done = ORDER.slice(0, Math.max(0, Math.min(5, step - 3))), now = ORDER[step - 3]; if (now && step <= 7 && noseAtGate(now, t, cross) >= GATE.x) done.push(now); return done; }

/** The way over the ground turned into strides: how many are done in second `t` and with how much might it runs. `way(t)`: metres over the ground. */
export function strides(who, way, t, from = 0) {
  const [low, high] = STRIDES[who], full = MIGHT[who], dt = 1 / 40, n = Math.max(1, Math.ceil((t - from) / dt)), h = (t - from) / n; let turns = 0, was = way(from), fast = 0;
  if (t <= from) return { turns: 0, might: 0 }; for (let i = 1; i <= n; i += 1) { const now = way(from + i * h), v = Math.max(0, (now - was) / h); fast = v; const m = smooth(v / full); turns += (v * h) / (low + (high - low) * m); was = now; } return { turns, might: smooth(fast / full) };
}
