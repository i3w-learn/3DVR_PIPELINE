/**
 * The ten shapes, the colour each one keeps, and where on the board things go.
 *
 * Numbers and names only, so the browser (shapeland.js, which draws the land)
 * and the tool that lays the shape lessons out (tools/build/shapes.js) can
 * both read it, and a circle is the same red in the floor tiles as on the
 * board.
 */

import { easelPlan } from './easel-plan.js';

/**
 * Deep colours, because the renderer washes a lit colour out towards pastel.
 * In the order the lesson teaches them.
 */
export const SHAPE_COLOURS = {
  circle: '#d42a20',
  square: '#1557d6',
  triangle: '#0f8a32',
  rectangle: '#e25a00',
  oval: '#7b2fbe',
  star: '#e0a800',
  diamond: '#00838a',
  heart: '#d6156f',
  crescent: '#4a3fc7',
  semicircle: '#8f5a1e',
};

/**
 * The board is the size of the painter's easel in colour land and is used the
 * same way (a big one on the left, its name under it, three things on a shelf
 * on the right, four small ones on the tray), so it is the easel's plan.
 */
export const shapePlan = easelPlan;
