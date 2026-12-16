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
 *
 * ## A ride is not a walk
 *
 * On the river the child sits in a boat and the boat crosses (`ride` in the
 * lesson, handed to `go`). The same thing is happening, the land sliding the
 * other way, but the rules are tighter, because a ride goes on for most of a
 * minute where a walk is over in five seconds:
 *
 *  - **Slower than a walk**, and never over `RIDE_FASTEST` whatever a lesson
 *    asks for.
 *  - **Seconds to get going, and seconds to stop** (`RIDE_GENTLEST`), on a
 *    curve with no corner in it: the pace swells and dies away like a breath.
 *  - **It does not stop between steps.** Asked for the next place while still
 *    under way, a ride carries on at the pace it has. A walk would jump.
 *  - **Things ride along** (`carry`): the boat and the boatman stay where
 *    they are round the child while the river goes by. They are the still
 *    frame the eye holds on to, which is most of what keeps a ride gentle.
 *  - **A float, not a rock.** The boat may ride up and down a centimetre or
 *    two (`bob`), slowly. It never tips: the horizon stays level.
 *
 * Where the boat is depends only on how long ago the step began, so every
 * headset in the room is in the same place on the river. A headset that
 * stumbles (one long frame while something loads) does not leap forward to
 * make the time up, which would be a jolt; it goes a tenth faster until it
 * is level with the rest again.
 */

/** Metres a second: an easy walk. */
const PACE = 1.7;

/** Seconds to get up to that pace, and to ease off it. */
const EASE = 0.7;

/** Further than this, in metres, is not walked: the view goes dark and the child is there. */
const TOO_FAR = 14;

/** How long the dark of such a jump lasts, in milliseconds. */
const DARK = 320;

/** Metres a second: no ride goes faster, whatever its lesson says. */
const RIDE_FASTEST = 0.8;

/** Seconds: no ride gets up to its pace, or eases off it, quicker than this. */
const RIDE_GENTLEST = 2;

/** Metres up and down, and times a second: the most a floating boat may bob. */
const BOB_MOST = 0.02;
const BOB_QUICKEST = 0.3;

/** How much faster than its pace a ride may go to make up time it lost to a slow frame: a tenth. */
const CATCH_UP = 0.1;

/** Seconds for the bobbing to come in once the boat sets off. */
const BOB_IN = 5;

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

/**
 * A ride over `length` metres that begins at `speed` (0 from rest, or the
 * pace it already has) and ends at rest.
 *
 * Up to `pace`, steady, and down again; the going up and the coming down
 * are half a cosine each, so the pace has no corner where the body would
 * feel a jolt. Too short a way to reach the pace, and it rises as far as it
 * can and comes straight down.
 *
 * @returns {{whole: number, at: (seconds: number) => {gone: number, speed: number}}}
 */
function glide(length, speed, pace, ease) {
  const from = Math.min(speed, pace);
  // The pace it gets up to: the full one if there is room to reach it and
  // to stop from it; less if there is not.
  let top = pace;
  const room = (a, b) => (ease * (b * b - a * a)) / (2 * pace);
  if (room(from, pace) + room(0, pace) > length) top = Math.max(from, Math.sqrt((pace * length) / ease + (from * from) / 2));

  const up = (ease * (top - from)) / pace;
  const risen = ((from + top) / 2) * up;
  // Not even room to stop gently from the pace it has: stop over what there is.
  const down = top > 0 ? Math.min((ease * top) / pace, (2 * Math.max(0, length - risen)) / top) : 0;
  const fallen = (top / 2) * down;
  const steady = top > 0 ? Math.max(0, length - risen - fallen) / top : 0;
  const whole = up + steady + down;

  return {
    whole,
    at(seconds) {
      const t = Math.min(Math.max(seconds, 0), whole);
      if (t < up) {
        return {
          gone: from * t + (top - from) * (t / 2 - (up / (2 * Math.PI)) * Math.sin((Math.PI * t) / up)),
          speed: from + ((top - from) * (1 - Math.cos((Math.PI * t) / up))) / 2,
        };
      }
      if (t < up + steady || down === 0) return { gone: Math.min(length, risen + top * (t - up)), speed: t < whole ? top : 0 };
      const d = t - up - steady;
      return {
        gone: Math.min(length, risen + top * steady + top * (d / 2 + (down / (2 * Math.PI)) * Math.sin((Math.PI * d) / down))),
        speed: (top * (1 + Math.cos((Math.PI * d) / down))) / 2,
      };
    },
  };
}

AFRAME.registerComponent('travel', {
  init() {
    /** Where the child stands in the land now, and where they are going. */
    this.here = new THREE.Vector3();
    this.goal = new THREE.Vector3();
    this.way = null;
    this.clock = 0;
    this.dark = null;

    /** Metres a second the child is going now. Only a ride keeps count. */
    this.speed = 0;
    /** What rides along with the child (see `carry`): the thing, and where it is from the child's seat. */
    this.carried = [];
    /** The float of a boat: how high and how often, how far it has come in (0 to 1), and its own clock. */
    this.bob = { height: 0, hz: 0, on: 0, full: 0, clock: 0, lift: 0 };
  },

  /**
   * Keep a thing with the child while the land goes by: the boat they sit in.
   * It stays where it was put, measured from the child's seat.
   */
  carry(object3D) {
    if (this.carried.some((c) => c.object3D === object3D)) return;
    this.carried.push({ object3D, seat: object3D.position.clone() });
    this.place();
  },

  /** Let go of a carried thing: it is leaving the scene. */
  drop(object3D) {
    this.carried = this.carried.filter((c) => c.object3D !== object3D);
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
   * `how.ride` makes it a ride and not a walk: `{ pace, ease, bob, bobHz }`,
   * in metres a second, seconds, metres and times a second. See the top of
   * this file for what changes. Nothing waits for a ride to arrive, because
   * the ride IS the step: so a ride answers 0.
   *
   * @returns {number} how long it will take, in milliseconds: what is said
   *   at the new place should wait until the child has got there.
   */
  go(stand, { via = [], atOnce = false, jump = false, ride = null } = {}) {
    const goal = point(stand);
    const sameGoal = goal.distanceTo(this.goal) < 0.01;
    this.goal.copy(goal);

    if (atOnce) {
      clearTimeout(this.dark);
      this.dark = null;
      this.still();
      this.arrive();
      return 0;
    }
    // Asked again for where they already are, or are already going.
    if (sameGoal) return this.dark ? DARK * 2 : this.way?.ride ? 0 : this.left();

    const far = goal.distanceTo(this.here);
    // A ride under way carries on to the new place. A walk under way jumps.
    const riding = Boolean(ride && this.way?.ride);
    if (jump || (this.way && !riding) || this.dark || far > TOO_FAR) {
      clearTimeout(this.dark);
      // A walk stops where it is while the view goes dark. A ride does not:
      // a boat that stopped dead would be the one jolt of the whole crossing.
      // It glides on into the dark, and is put in its new place there.
      if (!this.way?.ride) this.way = null;
      const fade = document.querySelector('[view-fade]')?.components?.['view-fade'];
      fade?.to(1);
      this.dark = setTimeout(() => {
        this.dark = null;
        this.still();
        this.arrive();
        fade?.to(0);
      }, DARK);
      return DARK * 2;
    }

    const points = [this.here.clone(), ...via.map(point), goal];
    // A ride goes in one straight line, and a straight line is measured
    // exactly: the pace on it is the pace asked for, to the millimetre. (A
    // curve is measured in short pieces, and the pace along it wavers by a
    // hundredth; nobody walking notices, somebody sitting still might.)
    const curve = ride && !via.length
      ? new THREE.LineCurve3(points[0], goal.clone())
      : new THREE.CatmullRomCurve3(points, false, 'centripetal');
    this.way = { curve, length: curve.getLength() };
    this.clock = 0;

    if (ride) {
      const pace = Math.min(Math.max(Number(ride.pace) || 0.5, 0.05), RIDE_FASTEST);
      const ease = Math.max(Number(ride.ease) || RIDE_GENTLEST, RIDE_GENTLEST);
      this.way.ride = glide(this.way.length, this.speed, pace, ease);
      // The time this leg has truly taken, slow frames and all (see `tick`),
      // and how hard it may hurry: never past the fastest a ride may go.
      this.way.truly = 0;
      this.way.hurry = Math.max(0, Math.min(CATCH_UP, RIDE_FASTEST / pace - 1));
      // Afloat from here on: the bobbing comes in slowly and stays.
      this.bob.height = Math.min(Math.max(Number(ride.bob) || 0, 0), BOB_MOST);
      this.bob.hz = Math.min(Math.max(Number(ride.bobHz) || 0, 0), BOB_QUICKEST);
      this.bob.full = 1;
      return 0;
    }
    this.speed = 0;
    return along(Infinity, this.way.length).whole * 1000;
  },

  /** At rest, and not afloat: a place the child was put, not one they rode to. */
  still() {
    this.speed = 0;
    this.bob.on = 0;
    this.bob.full = 0;
    this.bob.clock = 0;
    this.bob.lift = 0;
  },

  /** Milliseconds of the present walk still to go. */
  left() {
    if (!this.way) return 0;
    return Math.max(0, along(Infinity, this.way.length).whole - this.clock) * 1000;
  },

  arrive() {
    this.way = null;
    this.speed = 0;
    this.here.copy(this.goal);
    this.place();
  },

  /**
   * The land lies the other way from where the child stands in it, and what
   * rides with the child is put back where the child is. Both in the one
   * place, so the boat cannot be a frame behind the river.
   */
  place() {
    const { x, z } = this.here;
    const y = this.here.y + this.bob.lift;
    this.el.object3D.position.set(-x, -y, -z);
    for (const { object3D, seat } of this.carried) object3D.position.set(x + seat.x, y + seat.y, z + seat.z);
  },

  tick(_, delta) {
    // A frame that took a second (a tab left and come back to) is not a
    // second of walking: the child would be thrown forward.
    const step = Math.min(delta, 50) / 1000;
    const afloat = this.floating(step);
    if (!this.way) {
      if (afloat) this.place();
      return;
    }

    if (this.way.ride) {
      // Every headset should be at the same place on the river. One that had
      // a long frame is behind the others by what was cut from it above; it
      // makes that up a tenth at a time, never in one go. (A second at most
      // is owed for any one frame: a headset taken off and put back on does
      // not chase the minute it missed.)
      this.way.truly += Math.min(delta, 1000) / 1000;
      const behind = this.way.truly - (this.clock + step);
      this.clock += step + Math.max(0, Math.min(behind, step * this.way.hurry));
      const { gone, speed } = this.way.ride.at(this.clock);
      this.speed = speed;
      this.way.curve.getPointAt(this.way.length > 0 ? Math.min(1, gone / this.way.length) : 1, this.here);
      this.place();
      if (this.clock < this.way.ride.whole) return;
      // Gliding on into the dark of a jump, it has no place of its own to
      // arrive at: the jump will put it where it is going.
      if (this.dark) { this.way = null; this.speed = 0; } else this.arrive();
      return;
    }
    this.clock += step;
    const { part, whole } = along(this.clock, this.way.length);
    this.way.curve.getPointAt(part, this.here);
    this.place();
    if (this.clock >= whole) this.arrive();
  },

  /**
   * The float of the boat for this frame. Says whether there is any.
   *
   * It counts its own time from the moment the boat first set off, so it is
   * the same on every headset, and it comes in over a few seconds: the first
   * thing the child feels is the boat moving off, not the water.
   */
  floating(step) {
    const { bob } = this;
    if (!bob.full && !bob.on) return false;
    bob.on = Math.min(bob.full, bob.on + step / BOB_IN);
    bob.clock += step;
    const swell = bob.on * bob.on * (3 - 2 * bob.on);
    bob.lift = bob.height * swell * Math.sin(bob.clock * bob.hz * Math.PI * 2);
    return bob.height > 0;
  },

  remove() {
    clearTimeout(this.dark);
    this.dark = null;
    this.carried = [];
    this.el.object3D.position.set(0, 0, 0);
  },
});
