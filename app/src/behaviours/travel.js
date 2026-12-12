/**
 * Walking through a land.
 *
 * Every lesson until the farm walk kept the child in one spot and brought the
 * things to them. A farm is not like that: the carrots are in one bed and the
 * corn is in another, and going from the one to the other is half of what a
 * visit to a farm is. So a step of a lesson may say where in the land the
 * child stands for it (`stand: "x y z"`), and this is what takes them there.
 *
 * ## The land moves, the child does not
 *
 * The child's head is the one thing in the scene we must never push about:
 * the headset puts the camera where the head is, sixty times a second, and
 * anything else that moved the camera would fight it. So the walk is done the
 * other way round. This sits on the stage, which holds the whole land, and
 * slides the LAND the opposite way. To the eye the two are the same thing.
 *
 * ## Why it goes the way it goes
 *
 * Moving a seated child through a world is the surest way there is to make
 * them feel ill, and three rules keep it gentle:
 *
 *  - **Never a turn.** The land only slides; it is never spun. The child
 *    looks the way they were looking the whole way. Turning the view for
 *    someone is what upsets a stomach first.
 *  - **A steady walking pace.** It is the speeding up and the slowing down
 *    that the body notices, not the going. So the walk gets up to an easy
 *    pace quickly, holds it, and eases off at the end.
 *  - **A long way is not walked.** Jumping from the first bed to the last
 *    would be a rush past everything between. For that the view goes dark,
 *    the child is simply there, and it comes back (see view-fade.js).
 *
 * The way is a smooth line through the points a step names in `via`, so a
 * walk can go round a bed and not through it.
 */

/** Metres a second: an easy walk. */
const PACE = 1.7;

/** Seconds to get up to that pace, and to ease off it. */
const EASE = 0.7;

/** Further than this, in metres, is not walked: the view goes dark and the child is there. */
const TOO_FAR = 14;

/** How long the dark of such a jump lasts, in milliseconds. */
const DARK = 320;

const point = (text) => {
  const [x = 0, y = 0, z = 0] = String(text ?? '0 0 0').trim().split(/\s+/).map(Number);
  return new THREE.Vector3(x || 0, y || 0, z || 0);
};

/**
 * How far along the way the child is, as a part of it (0 to 1), `seconds`
 * after setting off: up to pace, steady, and easing off.
 */
function along(seconds, length) {
  const ease = Math.min(EASE, length / PACE);
  const whole = length / PACE + ease;
  const t = Math.min(seconds, whole);
  let gone;
  if (t < ease) gone = (PACE * t * t) / (2 * ease);
  else if (t < whole - ease) gone = PACE * (t - ease / 2);
  else gone = length - (PACE * (whole - t) ** 2) / (2 * ease);
  return { part: Math.min(1, gone / length), whole };
}

AFRAME.registerComponent('travel', {
  init() {
    /** Where the child stands in the land now, and where they are going. */
    this.here = new THREE.Vector3();
    this.goal = new THREE.Vector3();
    this.way = null;
    this.clock = 0;
    this.dark = null;
  },

  /**
   * Take the child to `stand`.
   *
   * `how.via` is the points to walk by on the way. `how.atOnce` puts them
   * there with no walk and no dark: a lesson that has just been built starts
   * where its first step says, and nobody should watch the land slide into
   * place. `how.jump` goes dark, puts them there and comes back.
   *
   * A jump is also what happens, asked for or not, when the place is too far
   * to walk to, and when a walk is still under way: a teacher pressing Next
   * twice is skipping ahead, and the straight line from the middle of one
   * walk to the end of another may go through a bed.
   *
   * @returns {number} how long it will take, in milliseconds: what is said
   *   at the new place should wait until the child has got there.
   */
  go(stand, { via = [], atOnce = false, jump = false } = {}) {
    const goal = point(stand);
    const sameGoal = goal.distanceTo(this.goal) < 0.01;
    this.goal.copy(goal);

    if (atOnce) {
      clearTimeout(this.dark);
      this.dark = null;
      this.arrive();
      return 0;
    }
    // Asked again for where they already are, or are already going.
    if (sameGoal) return this.dark ? DARK * 2 : this.left();

    const far = goal.distanceTo(this.here);
    if (jump || this.way || this.dark || far > TOO_FAR) {
      clearTimeout(this.dark);
      this.way = null;
      const fade = document.querySelector('[view-fade]')?.components?.['view-fade'];
      fade?.to(1);
      this.dark = setTimeout(() => {
        this.dark = null;
        this.arrive();
        fade?.to(0);
      }, DARK);
      return DARK * 2;
    }

    const points = [this.here.clone(), ...via.map(point), goal];
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    this.way = { curve, length: curve.getLength() };
    this.clock = 0;
    return along(Infinity, this.way.length).whole * 1000;
  },

  /** Milliseconds of the present walk still to go. */
  left() {
    if (!this.way) return 0;
    return Math.max(0, along(Infinity, this.way.length).whole - this.clock) * 1000;
  },

  arrive() {
    this.way = null;
    this.here.copy(this.goal);
    this.place();
  },

  /** The land lies the other way from where the child stands in it. */
  place() {
    this.el.object3D.position.copy(this.here).negate();
  },

  tick(_, delta) {
    if (!this.way) return;
    // A frame that took a second (a tab left and come back to) is not a
    // second of walking: the child would be thrown forward.
    this.clock += Math.min(delta, 50) / 1000;
    const { part, whole } = along(this.clock, this.way.length);
    this.way.curve.getPointAt(part, this.here);
    this.place();
    if (this.clock >= whole) this.arrive();
  },

  remove() {
    clearTimeout(this.dark);
    this.dark = null;
    this.el.object3D.position.set(0, 0, 0);
  },
});
