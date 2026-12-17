/**
 * How low the rain-fed water in the land stands, as one number everything
 * that cares can read.
 *
 * Rain fills things: a puddle that was not there, a pond that had drawn back
 * from its bank. The rain (rainfall.js) and the water (realwater.js) are two
 * builders that know nothing of each other, and a lesson may have two
 * showers and five puddles. So the rain says here whether it is pouring, and
 * every sheet of water that asked to be rain-fed reads `low`:
 *
 *   0  full. This is also what it is in every land where no lesson brought
 *      rain, so a pond there is the pond it always was.
 *   1  as low as it goes: the puddles are dry ground and the pond has drawn
 *      back as far as it was told to.
 *
 * Registers nothing; builders import it.
 */

export const rainNow = { low: 0 };

/** The showers in the land that fill things, and whether each is coming down now. */
const showers = new Map();
let lastFrame = -1;

/** A shower that fills things has been set up: until it has rained, the land is dry. */
export function joinRain(shower) {
  if (!showers.size) rainNow.low = 1;
  showers.set(shower, false);
}

export function leaveRain(shower) {
  showers.delete(shower);
  if (!showers.size) rainNow.low = 0;
}

/**
 * Called by every shower, every frame.
 *
 * @param {object} shower   who is asking
 * @param {boolean} pouring is it coming down now
 * @param {number} frame    this frame's time, so that two showers count one frame once
 * @param {number} dt       seconds since the last frame (0 while the lesson is held)
 * @param {{fills: number, drains: number}} takes seconds to fill from empty, and to dry out again (0: it stays)
 */
export function letItRain(shower, pouring, frame, dt, { fills, drains }) {
  showers.set(shower, pouring);
  if (frame === lastFrame) return;
  lastFrame = frame;
  const raining = [...showers.values()].some(Boolean);
  if (raining) rainNow.low = Math.max(0, rainNow.low - dt / Math.max(0.1, fills));
  else if (drains > 0) rainNow.low = Math.min(1, rainNow.low + dt / drains);
}
