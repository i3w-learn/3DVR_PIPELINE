/**
 * What a figure can do: stand, walk, wave, greet, clap, sit, swing, kick.
 *
 * Each move here is a sum, not a recording. It takes the time (or how far
 * the figure has walked) and fills in a pose: the thirty numbers people-rig.js
 * turns into bones. Nothing is remembered from one frame to the next, so the
 * same moment gives the same pose on every headset, and a lesson that jumps
 * back a step finds everybody where they were.
 *
 * `seed` is who this is. Two children given the same move and different
 * seeds breathe, sway and look about at different moments: a class that
 * moved as one would be a drill, not a class.
 */

import { AT, between, grasp, graspAt, hipsOver, plant, strike, still } from './people-rig.js';

const TAU = Math.PI * 2;
const smooth = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const softLower = (a, b, sharp) => -Math.log(Math.exp(-a * sharp) + Math.exp(-b * sharp)) / sharp;

/** An arm, in one line: swing, out, twist, elbow. */
function arm(p, s, swing, out, twist, elbow) {
  const a = s > 0 ? AT.armR : AT.armL;
  p[a] = swing; p[a + 1] = out; p[a + 2] = twist; p[a + 3] = elbow;
}

/** A leg held by its angles (a sitting leg is not standing on anything): lift, out, twist, knee, foot. */
function leg(p, s, lift, out, twist, knee, foot) {
  const l = s > 0 ? AT.legR : AT.legL;
  p[l] = lift; p[l + 1] = out; p[l + 2] = twist; p[l + 3] = knee; p[l + 4] = foot;
}

/** Breathing, and the head looking about: what a body does when it is doing nothing. */
function breathe(p, t, seed, look = 1) {
  const breath = Math.sin(t * 1.9 + seed * 3.1);
  p[AT.chest] += 0.012 * breath;
  p[AT.armR + 1] += 0.012 * breath;
  p[AT.armL + 1] += 0.012 * breath;
  // Two slow waves that never line up, so the head is not a metronome.
  p[AT.head + 1] += look * (0.2 * Math.sin(t * 0.37 + seed * 5.3) + 0.12 * Math.sin(t * 0.83 + seed * 2.1));
  p[AT.head] += look * 0.05 * Math.sin(t * 0.51 + seed * 4.7);
}

/**
 * Standing, at ease: the weight drifting from one foot to the other, the
 * knees soft, breathing. Both feet stay where they are.
 */
export function stand(figure, p, t, seed = 0) {
  still(p);
  const { h, hipWide, ankle } = figure.size;
  const drift = Math.sin(t * 0.63 + seed * 1.7);

  p[AT.x] = 0.014 * h * drift;
  p[AT.y] = -0.012 * h - 0.004 * h * Math.abs(drift);
  p[AT.tilt] = 0.022 * drift;
  p[AT.chest + 2] = -0.034 * drift;
  p[AT.chest] = 0.015;
  arm(p, 1, 0.05, 0.1, 0, 0.2);
  arm(p, -1, 0.05, 0.1, 0, 0.2);
  breathe(p, t, seed);

  plant(figure, p, 1, hipWide * 1.08, ankle, 0);
  plant(figure, p, -1, -hipWide * 1.08, ankle, 0);
  return p;
}

/**
 * How a figure walks: `stride` is how far one whole cycle (two steps)
 * carries it, in metres, and the walk is worked out from how far it has
 * gone, so a foot that is down never slides, at any pace.
 *
 * `bounce` (0 to 1) is how much of a small child's waddle is in it.
 * `hold` keeps both hands up on the straps of a school bag.
 */
export function gaitOf(figure, { stride, bounce = 0.5, hold = false, sway = 1 } = {}) {
  const { h, hipY } = figure.size;
  return {
    // Two steps of about six tenths of a leg: what people of any size choose.
    stride: stride ?? hipY * 1.24,
    /** The part of a cycle a foot spends on the ground. Over a half: at each step both are down. */
    down: 0.62,
    heel: 0.3,
    toe: 0.62,
    clear: h * (0.035 + 0.02 * bounce),
    arms: 0.3 + 0.28 * bounce,
    waddle: (0.016 + 0.012 * bounce) * sway,
    hold,
  };
}

/** A foot standing on its heel, toes `angle` up: where that puts the ankle. Into `out`: [y, z, pitch]. */
function onHeel(size, out, angle, z) {
  out[0] = size.ankle * Math.cos(angle) + size.heel * Math.sin(angle);
  out[1] = z + size.heel * Math.cos(angle) - size.ankle * Math.sin(angle);
  out[2] = -angle;
}

/** A foot standing on the ball of it, heel `angle` up. */
function onBall(size, out, angle, z) {
  out[0] = size.ankle * Math.cos(angle) + size.ball * Math.sin(angle);
  out[1] = z + size.heel + size.ball + size.ankle * Math.sin(angle) - size.ball * Math.cos(angle);
  out[2] = angle;
}

/**
 * One foot of a walk: where its ankle is and how the foot is pitched, `u` of
 * the way through its own cycle (0 is its heel landing). Answers into `out`:
 * [y, z, pitch, down?].
 */
function footfall(figure, gait, u, out) {
  const { size } = figure;
  const { stride, down } = gait;
  // The mark the heel made as it landed, sliding back under the body.
  const mark0 = (down * stride) / 2 - size.heel * 0.6;
  const mark = mark0 - stride * u;

  // On the heel, toes coming down.
  const rock = down * 0.2;
  // Flat. Then the heel comes up and the foot rolls over the ball of it.
  const peel = down * 0.56;

  if (u < down) {
    out[3] = 1;
    if (u < rock) onHeel(size, out, gait.heel * (1 - smooth(u / rock)), mark);
    else if (u < peel) onHeel(size, out, 0, mark);
    else onBall(size, out, gait.toe * smooth((u - peel) / (down - peel)), mark);
    return out;
  }

  // In the air: from where it left the ground to where it will land, by a
  // low arc, the toes coming up on the way.
  onBall(size, out, gait.toe, mark0 - stride * down);
  const y0 = out[0], z0 = out[1];
  onHeel(size, out, gait.heel, mark0);
  const y1 = out[0], z1 = out[1];
  const v = (u - down) / (1 - down);
  const along = v * v * (3 - 2 * v);
  out[0] = y0 + (y1 - y0) * v + gait.clear * Math.sin(Math.PI * v) * (1 - 0.35 * v);
  out[1] = z0 + (z1 - z0) * along;
  out[2] = gait.toe + (-gait.heel - gait.toe) * smooth(v * 1.15);
  out[3] = 0;
  return out;
}

const footR = [0, 0, 0, 0];
const footL = [0, 0, 0, 0];

/**
 * Walking. `gone` is how far the figure has walked, in metres: the right
 * heel lands at every whole stride of it and the left a half stride after.
 *
 * What is in it, because each was missing from the first try and showed:
 * the heel lands first and the foot rolls off its toes; the body rises over
 * the standing leg and sinks between steps; the hips swing with the legs and
 * the shoulders against them; the arm goes forward with the opposite leg;
 * and the head stays level through all of it, as a walking person's does.
 */
export function walk(figure, p, gone, gait, t = 0, seed = 0) {
  still(p);
  const { h, hipWide, ankle } = figure.size;
  const phase = gone / gait.stride - Math.floor(gone / gait.stride);
  const wave = Math.sin(TAU * (phase - 0.06));
  const step = Math.cos(TAU * phase);

  footfall(figure, gait, phase, footR);
  footfall(figure, gait, (phase + 0.5) % 1, footL);

  // As high as the feet on the ground allow, and never as high as standing.
  const overR = footR[3] ? hipsOver(figure, footR[0], footR[1]) : 9;
  const overL = footL[3] ? hipsOver(figure, footL[0], footL[1]) : 9;
  const high = ankle + (figure.size.thigh + figure.size.shin) * 0.992;
  p[AT.y] = Math.min(softLower(overR, overL, 90 / h), high) - figure.rest[1];
  // Over the foot that is down.
  p[AT.x] = gait.waddle * h * wave;
  p[AT.tilt] = (0.03 + gait.waddle) * wave;
  p[AT.turn] = -0.09 * step;
  p[AT.lean] = 0.03;

  p[AT.chest] = 0.03;
  p[AT.chest + 1] = 0.16 * step;
  p[AT.chest + 2] = -(0.03 + gait.waddle) * 1.1 * wave;
  p[AT.head] = -0.05;
  p[AT.head + 1] = -0.07 * step;
  p[AT.head + 2] = gait.waddle * 0.5 * wave;

  if (gait.hold) {
    // Thumbs under the straps of the bag, elbows out: how a small child
    // carries one. The hands ride up and down a little with each step.
    const jog = 0.012 * h * Math.cos(2 * TAU * phase);
    for (let s = 1; s >= -1; s -= 2) grasp(figure, p, s, s * h * 0.1, up(figure, figure.size.shoulderY - h * 0.075) + s * jog, h * 0.108, 1, 1.2);
  } else {
    // The right arm is back as the right heel lands.
    const swing = gait.arms * Math.cos(TAU * (phase - 0.03));
    arm(p, 1, -swing, 0.1, 0.1, 0.22 + 0.3 * Math.max(0, -swing));
    arm(p, -1, swing, 0.1, 0.1, 0.22 + 0.3 * Math.max(0, swing));
  }
  breathe(p, t, seed, 0.6);

  plant(figure, p, 1, hipWide * 1.05, footR[0], footR[1], footR[2]);
  plant(figure, p, -1, -hipWide * 1.05, footL[0], footL[1], footL[2]);
  return p;
}

/** A height up the standing body, as the chest sees it (see `grasp`). */
const up = (figure, y) => y - figure.rest[1] - figure.chestUp;

/**
 * A wave, with the +x hand: the arm up and out, and the hand going from
 * side to side. Laid over whatever the pose already is, `much` of the way
 * (0 to 1), so a wave can be raised and lowered.
 */
export function wave(figure, p, t, much = 1, s = 1) {
  const { h, shoulderY } = figure.size;
  const to = Math.sin(t * 8.5);
  grasp(figure, p, s, s * h * (0.25 + 0.07 * to), up(figure, shoulderY + h * 0.19), h * 0.09, much, 1.1);
  p[AT.chest + 2] += -s * 0.05 * smooth(much);
  return p;
}

/** Namaste: the palms together at the chest and the head a little bowed. */
export function namaste(figure, p, much = 1) {
  const { h, shoulderY } = figure.size;
  for (let s = 1; s >= -1; s -= 2) grasp(figure, p, s, s * h * 0.02, up(figure, shoulderY - h * 0.1), h * 0.128, much, 0.9);
  p[AT.head] += 0.2 * smooth(much);
  p[AT.chest] += 0.07 * smooth(much);
  return p;
}

/** Clapping: the hands in front of the chest, meeting `beats` times a second. */
export function clap(figure, p, t, much = 1, beats = 2) {
  const { h, shoulderY } = figure.size;
  // Apart slowly and together quickly: a clap, not a flap.
  const apart = Math.abs(Math.sin(t * Math.PI * beats)) ** 0.6;
  for (let s = 1; s >= -1; s -= 2) grasp(figure, p, s, s * h * (0.03 + 0.075 * apart), up(figure, shoulderY - h * 0.11), h * 0.18, much, 0.8);
  p[AT.head] += -0.05 * smooth(much);
  return p;
}

/** One hand straight up: "me, me!" */
export function reach(figure, p, t, much = 1, s = 1) {
  const { h, shoulderY } = figure.size;
  grasp(figure, p, s, s * h * (0.19 + 0.012 * Math.sin(t * 6)), up(figure, shoulderY + h * 0.4), h * 0.04, much);
  return p;
}

/** An arm held out to the side, open: "come in". */
export function usher(figure, p, much = 1, s = 1) {
  const { h, shoulderY } = figure.size;
  grasp(figure, p, s, s * h * 0.36, up(figure, shoulderY - h * 0.13), h * 0.08, much, 0.2);
  return p;
}

/**
 * Sitting cross-legged on the floor, as a class sits on its mat. The hands
 * rest on the knees; the body rocks a very little, and breathes.
 */
export function sit(figure, p, t, seed = 0) {
  still(p);
  const { h, hipY, hipWide, thigh } = figure.size;
  const rock = Math.sin(t * 0.8 + seed * 2.9);

  // How high the hips are off the floor: more for a figure with more to sit on.
  p[AT.y] = (figure.size.seat ?? h * 0.082) - hipY;
  p[AT.lean] = 0.03;
  p[AT.tilt] = 0.02 * rock;
  p[AT.chest] = 0.06 + 0.012 * Math.sin(t * 0.5 + seed);
  p[AT.chest + 2] = -0.02 * rock;
  for (let s = 1; s >= -1; s -= 2) {
    // One shin lies in front of the other.
    const front = s > 0 ? 0 : 0.14;
    leg(p, s, 1.42 - front * 0.4, 0.72, 1.28, 2.25 - front, 0.5);
    // A hand on each knee, wherever legs of this length put the knees.
    grasp(figure, p, s, s * (hipWide + thigh * 0.66), h * 0.012, thigh * 0.6, 1, 0.9);
  }
  breathe(p, t, seed);
  return p;
}

/**
 * On a swing, sitting on the seat (which is where the figure's own spot on
 * the ground is put). `rate` is how fast the swing is going forwards, from
 * -1 to 1: the legs go out in front on the way forward and tuck under on
 * the way back, as a child pumps one. `rope` is how far to each side of the
 * middle of the seat a rope hangs, in metres: a hand holds each.
 */
export function ride(figure, p, rate, rope, t, seed = 0) {
  still(p);
  const { h, hipY } = figure.size;
  const pump = Math.max(-1, Math.min(1, rate));

  // The seat of the figure on the seat of the swing.
  p[AT.y] = (figure.size.seat ? figure.size.seat * 0.92 : h * 0.075) - hipY;
  p[AT.lean] = -0.1 - 0.16 * pump;
  p[AT.chest] = 0.08;
  p[AT.head] = 0.06 + 0.1 * pump;
  breathe(p, t, seed, 0.4);
  for (let s = 1; s >= -1; s -= 2) {
    leg(p, s, 1.42 + 0.1 * pump, 0.1, 0, 1.2 - 0.85 * pump, -0.25 - 0.3 * pump);
    // A rope in each hand, where it passes the shoulder.
    graspAt(figure, p, s, s * rope, h * 0.4, 0);
  }
  return p;
}

/**
 * A kick with the +x foot, `part` of the way through (0 to 1): the leg drawn
 * back, swung through the ball, and set down again. The other foot stays
 * where it is and the arms go out for balance.
 */
export function kick(figure, p, part, t, seed = 0, s = 1) {
  stand(figure, p, t, seed);
  const { h, hipWide, ankle } = figure.size;
  // Back to a quarter of the way, through by a half, down by the end.
  const back = part < 0.3 ? smooth(part / 0.3) : part < 0.5 ? 1 - 2 * smooth((part - 0.3) / 0.2) : -1 + smooth((part - 0.5) / 0.5);
  const up = Math.sin(Math.PI * Math.min(1, part / 0.85)) ** 0.7;

  p[AT.x] += -s * 0.03 * h * up;
  p[AT.tilt] += -s * 0.05 * up;
  p[AT.lean] += -0.07 * back * up;
  p[AT.turn] += s * 0.16 * back * up;
  plant(figure, p, s, s * hipWide * 1.05, ankle + h * (0.03 + 0.05 * Math.max(0, -back)) * up, -h * 0.17 * back * up, 0.35 * back * up);
  plant(figure, p, -s, -s * hipWide * 1.08, ankle, 0);
  for (let side = 1; side >= -1; side -= 2) {
    const a = side > 0 ? AT.armR : AT.armL;
    p[a + 1] += 0.5 * up;
    p[a] += side * s * 0.35 * back * up;
  }
  return p;
}

/** A little jump for joy: `part` of the way through it, 0 to 1. Arms up. */
export function hop(figure, p, part, t, seed = 0) {
  stand(figure, p, t, seed);
  const { h, hipWide, ankle } = figure.size;
  // Crouch, spring, land, straighten.
  const air = part > 0.25 && part < 0.75 ? Math.sin(((part - 0.25) / 0.5) * Math.PI) : 0;
  const crouch = part < 0.25 ? Math.sin((part / 0.25) * Math.PI * 0.5) * (1 - part / 0.25) * 2 : part > 0.75 ? Math.sin(((part - 0.75) / 0.25) * Math.PI) : 0;
  const lift = h * 0.09 * air;

  p[AT.y] = -0.012 * h - 0.05 * h * crouch + lift;
  for (let s = 1; s >= -1; s -= 2) {
    plant(figure, p, s, s * hipWide * 1.08, ankle + lift * 0.85, 0, 0.5 * air);
    reach(figure, p, t, air > 0 ? 0.3 + 0.7 * air : 0, s);
  }
  return p;
}

/**
 * Turn the head to look at a place. `toX toZ` is the place as the figure
 * sees it: across (+x) and ahead (+z) of its own nose, in metres; `up` is
 * how far above its eyes. A neck turns only so far.
 */
export function lookAt(p, toX, toZ, up = 0, much = 1) {
  const k = smooth(much);
  const turn = Math.max(-1.15, Math.min(1.15, Math.atan2(toX, toZ) - p[AT.turn] - p[AT.chest + 1]));
  const nod = Math.max(-0.5, Math.min(0.5, -Math.atan2(up, Math.hypot(toX, toZ))));
  p[AT.head + 1] += (turn - p[AT.head + 1]) * k;
  p[AT.head] += (nod - p[AT.chest] - p[AT.lean] - p[AT.head]) * k;
  return p;
}

/**
 * A figure left to itself: standing at ease, breathing and looking about,
 * and waving or greeting for good if its pose says so. This is what the
 * `person` builder runs when a lesson asks for one that is alive.
 */
export function alive(figure, pose, t, seed = 0) {
  const p = stand(figure, figure.pose, t, seed);
  if (pose === 'wave') {
    // Up for a few waves, down for a rest, and up again.
    const turn = (t + seed * 3) % 9;
    wave(figure, p, t, Math.min(turn / 0.6, (5.2 - turn) / 0.6));
  }
  if (pose === 'namaste') namaste(figure, p, 1);
  strike(figure, p);
}

export { between, strike };
