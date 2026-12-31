/**
 * The way of the sun and of the moon over the pond of "Take away: frogs on the pond" (talaiya.js). The child looks to the west: the sun goes down right before it,
 * a little to the right, over the low hills behind the rice fields; when it is dark the moon stands over the same field. Registers nothing.
 */
import { farOf, FAR_BACK, FAR_VIEW as LAND } from './barkha-path.js';
export { farOf, FAR_BACK };
export { curve, gliding, toward } from './jheel-path.js';
import { gliding } from './jheel-path.js';
/** What part of the round the far picture covers: degrees to the side, down and up. */
export const FAR_VIEW = LAND;
/** How high the sun is seen in the evening, and how far to the right. */
const SINK = gliding([[0.8, 20], [0.88, 10.6], [0.91, 8.6], [0.94, 6.9], [0.965, 5.0], [0.985, 3.0], [1.0, 1.2], [1.03, -1.6], [1.1, -7]]);
export function sunAt(s) { return { az: 17.5, el: SINK(s) }; }
/** Where its light comes from: further to the side and a little higher than it is seen, so that frogs and boy have a light and a dark side. */
export function lightAt(s) { const { el } = sunAt(s); return { az: 63, el: el + 15 }; }
