/**
 * The way of the sun and what part of the round the far picture covers, for "Sunny day and rainy day" (barkha*.js): the
 * same for the lesson and for the tool that makes the far land (tools/build/barkha-land.js). Registers nothing.
 */
const RAD = Math.PI / 180;
/** The far picture: degrees to each side, down and up; and from how many metres on it shows the land (nearer, the lesson has land of its own). */
export const FAR_VIEW = { side: 90, low: -2.2, high: 11, near: 62 };
/** How far off a spot is, kept as a number from 0 to 1, and back. */
export const farOf = (metres) => Math.min(1, Math.max(0, Math.log2(Math.max(16, metres) / 16) / 9.2)), FAR_BACK = '16.0 * exp2(9.2 * (F))';
/** A direction, for degrees to the side and up: x to the right, y up, z towards us. */
export const toward = (az, el) => [Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), -Math.cos(az * RAD) * Math.cos(el * RAD)];
