/**
 * How long a walk takes.
 *
 * The sums of a walk that need no scene: how fast, how far is too far, and
 * how many seconds a way of so many metres takes. They are here, apart from
 * travel.js, so that two things can share them:
 *
 *  - travel.js, in the headset, which walks the child and holds the step's
 *    voice back until they have arrived;
 *  - tools/build/step-timing.js, on the laptop, which makes a step last as
 *    long as its walk AND its voice. A step fitted to its voice alone ends
 *    before the voice does, by exactly the time the walk took.
 *
 * One copy of the numbers, so the tool cannot fall out of step with the app.
 * Nothing here touches the scene or the page: Node can read it.
 */

/** Metres a second: an easy walk. */
export const PACE = 1.7;

/** Seconds to get up to that pace, and to ease off it. */
export const EASE = 0.7;

/** Further than this, in metres, is not walked: the view goes dark and the child is there. */
export const TOO_FAR = 14;

/** How long the dark of such a jump lasts, in milliseconds. */
export const DARK = 320;

/** The same place, to a walker: nearer than this, in metres, there is nothing to walk. */
export const SAME_PLACE = 0.01;

/**
 * How far along the way the child is, as a part of it (0 to 1), `seconds`
 * after setting off: up to pace, steady, and easing off. `whole` is how many
 * seconds the way takes.
 */
export function along(seconds, length) {
  const ease = Math.min(EASE, length / PACE);
  const whole = length / PACE + ease;
  const t = Math.min(seconds, whole);
  let gone;
  if (t < ease) gone = (PACE * t * t) / (2 * ease);
  else if (t < whole - ease) gone = PACE * (t - ease / 2);
  else gone = length - (PACE * (whole - t) ** 2) / (2 * ease);
  return { part: Math.min(1, gone / length), whole };
}

/** A place written as "x y z", as three numbers. Nothing written is the middle of the land. */
export function place(text) {
  const [x = 0, y = 0, z = 0] = String(text ?? '0 0 0').trim().split(/\s+/).map(Number);
  return [x || 0, y || 0, z || 0];
}

const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/**
 * How many metres the smooth line through `points` is.
 *
 * The line is the one travel.js walks: three.js's `CatmullRomCurve3`, of the
 * `centripetal` kind, and its length the way three.js measures it, as 200
 * short straight pieces. This is the same sum written out, because the
 * laptop's tools have no three.js. Between two points it is a straight line.
 */
export function wayLength(points, pieces = 200) {
  const last = points.length - 1;
  if (last < 1) return 0;
  // Past each end the line carries on as it was going: a point as far beyond the end as the one before it is behind.
  const beyond = (end, inner) => end.map((v, k) => 2 * v - inner[k]);

  const at = (t) => {
    const p = last * t;
    let i = Math.floor(p);
    let weight = p - i;
    if (weight === 0 && i === last) { i = last - 1; weight = 1; }
    const p0 = i > 0 ? points[i - 1] : beyond(points[0], points[1]);
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = i + 2 <= last ? points[i + 2] : beyond(points[last], points[last - 1]);

    let dt0 = apart(p0, p1) ** 0.5, dt1 = apart(p1, p2) ** 0.5, dt2 = apart(p2, p3) ** 0.5;
    // Two points in the one place.
    if (dt1 < 1e-4) dt1 = 1;
    if (dt0 < 1e-4) dt0 = dt1;
    if (dt2 < 1e-4) dt2 = dt1;

    return [0, 1, 2].map((k) => {
      const t1 = ((p1[k] - p0[k]) / dt0 - (p2[k] - p0[k]) / (dt0 + dt1) + (p2[k] - p1[k]) / dt1) * dt1;
      const t2 = ((p2[k] - p1[k]) / dt1 - (p3[k] - p1[k]) / (dt1 + dt2) + (p3[k] - p2[k]) / dt2) * dt1;
      const c2 = -3 * p1[k] + 3 * p2[k] - 2 * t1 - t2;
      const c3 = 2 * p1[k] - 2 * p2[k] + t1 + t2;
      return p1[k] + t1 * weight + c2 * weight * weight + c3 * weight * weight * weight;
    });
  };

  let length = 0;
  let before = at(0);
  for (let n = 1; n <= pieces; n += 1) {
    const here = at(n / pieces);
    length += apart(before, here);
    before = here;
  }
  return length;
}

/**
 * How long the voice of a step waits for the child to get there, in
 * milliseconds, when the lesson is played from one step to the next: what
 * `travel.go` answers for that move.
 *
 * `from` and `to` are the two steps' `stand` (nothing: the middle of the
 * land), `via` the points the new step names to walk by, and `ride` the
 * lesson's `ride`, if it is one.
 *
 *  - The same place: no wait.
 *  - Too far to walk: the view goes dark and comes back, and the voice waits for that.
 *  - A ride: no wait. The ride is the step, and the voice speaks over it.
 *  - A walk: as long as the way takes at walking pace.
 */
export function walkMs(from, to, via = [], ride = null) {
  const here = place(from), goal = place(to);
  const far = apart(here, goal);
  if (far < SAME_PLACE) return 0;
  if (far > TOO_FAR) return DARK * 2;
  if (ride) return 0;
  return along(Infinity, wayLength([here, ...via.map(place), goal])).whole * 1000;
}
