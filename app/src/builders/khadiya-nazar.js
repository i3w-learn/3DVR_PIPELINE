/**
 * From where the child sees each step of "Things in our classroom" (khadiya.js). (nazar: look.) Registers nothing.
 *
 * `flat`, `worn`: the child's eyes on a flat screen and in a headset: { at: [x, height, z] in the metres of the room, big: how many times larger the room stands round the child }; `turn`: how
 * far the room is turned round the child. In a headset the room is never tipped: walls stand upright, the floor is level, and where the floor is seen it is the one under the child's own feet
 * (height times big is how high the eyes are, 1.2 m). What lies on a desk is shown on a sloping board instead (`slope`, khadiya-dhalaan.js). On a flat screen `tip` is how far the picture looks down.
 * `back`: on a screen that is not wide the eye goes back so many metres times what is missing, so that the cards have room.
 * `moved`: [what, [x, y, z]]: in a headset these things and people stand so much aside or higher; `stage`: the low stage [left, right, back, front] they then stand on; it is as high as they are lifted.
 * In a headset the child is set back 0.6 m (core/headset-seat.js) and another place comes in one dark blink.
 */
import { BOARD, CLOCK, DESK, FAN } from './khadiya-kamra.js';

const both = (flat, worn, more = {}) => ({ flat: { big: 1, tip: 0, ...flat }, worn: { big: 1, tip: 0, ...worn }, turn: 0, ...more }), Z = BOARD.at[2], HIGH = 1.2;
/** In a headset: so many times larger, the floor under the feet. */
const grown = (big, x, z, turn = 0) => ({ at: [x, HIGH / big, z], big, turn });
/** Where A, B and C are written; where the girl writes. */
export const ABC = [BOARD.at[0] + 0.07, BOARD.at[1] + 0.01], SHEET = [DESK.at[0] - 0.24, DESK.at[1] + 0.001, DESK.at[2] - 0.105];
const ROOMY = both({ at: [0.22, 1.16, 0.42] }, grown(1, 0.42, 0.02)), WRITE = both({ at: [BOARD.at[0] - 0.55, 1.25, Z + 1.84] }, { at: [BOARD.at[0] + 0.20, 1.2, Z + 2.15], moved: [['bin', 'step'], [1.95, 0, -0.70]] }), NEAR = both({ at: [ABC[0] - 0.10, ABC[1] - 0.005, Z + 0.37], big: 3 }, { at: [ABC[0] - 0.09, ABC[1] + 0.03, Z + 0.50], big: 2.8 });
/** Book, paper, pencil, eraser on the sloping board. */
const SLOPED = both({ at: [-0.14, 0.77, -0.18], slope: 0.94 }, { at: [0.06, 1.2, -0.46], slope: 0.80, high: 0.16, big2: 3.85 }, { hers: true });
export const VIEWS = [
  ROOMY, WRITE, NEAR, NEAR,
  both({ at: [1.74, 0.74, -0.54], tip: 0.13, turn: -0.30 }, { ...grown(1, 1.42, -0.72), moved: [['desk', 'seat', 'ladki', 'ladka', 'book0', 'book1', 'book2'], [0, 0.42, 0]], hidden: ['step'], stage: [0.70, 2.14, -2.36, -1.36] }), both({ at: [-0.98, 0.70, -0.80], tip: 0.17 }, { ...grown(1, -1.06, -1.02), moved: [['bench', 'ladka'], [0, 0.55, 0]], stage: [-1.82, 0.19, -2.26, -1.42] }, { turn: 0.10 }), both({ at: [-1.22, 0.60, -1.20], tip: 0.10, back: 1.6 }, { ...grown(1.2, -1.33, -1.325), moved: [['bench', 'ladka', 'bag', 'book0'], [0, 0.14, 0]], stage: [-1.82, -0.34, -2.26, -1.50] }),
  SLOPED, SLOPED, SLOPED,
  both({ at: [CLOCK.at[0] - 0.08, 1.14, CLOCK.at[2] + 1.10], turn: 0.05, back: 1.4 }, { ...grown(1, CLOCK.at[0] - 0.09, CLOCK.at[2] + 0.88, -0.157), moved: [['clock'], [0, -0.2, 0]] }), both({ at: [-0.20, 0.72, -1.02], tip: 0.10, turn: -0.05, back: 1.4 }, { ...grown(1, 0.26, -1.05), moved: [['bin', 'ball', 'ladki'], [0, 0.42, 0]], hidden: ['step'], stage: [-0.44, 0.82, -2.32, -1.58] }), both({ at: [FAN.at[0] - 0.50, 0.92, FAN.at[2] + 1.05], turn: 0.09 }, { ...grown(1, FAN.at[0] - 0.38, FAN.at[2] + 0.97), moved: [['chart'], [0, 0.16, 0]] }), ROOMY,
];
export const viewOf = (i) => VIEWS[i];
