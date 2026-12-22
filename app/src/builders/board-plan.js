/**
 * Where on the counting board things go.
 *
 * Worked out in one place, because the board that draws a box and the lesson
 * that stands an apple in it must agree to the centimetre, and two sums always
 * drift. `countboard` (app/src/builders/numberland.js) draws from this; the
 * tool that lays out a number lesson (tools/build/numbers.js) places from it.
 * It touches nothing but numbers, so both the browser and the tool can read it.
 *
 * All in the board's own space: x across, y up from the floor, z out of the
 * face towards the child. The board's face is at z = 0.
 */
export function boardPlan({ cols = 5, rows = 2, cell = 0.95, rise = 1.3, left = 2.5, sill = 0.4 } = {}) {
  const gap = 0.22;                      // between the edge, the number's side and the boxes
  const shelf = 0.1;                     // thickness of a ledge
  const width = gap * 3 + left + cols * cell;
  const boxesLeft = -width / 2 + gap * 2 + left;
  const floor = sill + 0.25;             // top of the lowest ledge
  const top = floor + rows * rise;

  return {
    cols, rows, cell, rise, shelf, sill, width, floor, top,
    height: top + 0.2 - sill,
    /** The middle of the clear part on the left, where the big number hangs. */
    numberX: -width / 2 + gap + left / 2,
    boxesLeft,
    boxesWidth: cols * cell,
    /** Box `n` (1 is top left, as a page is read): where a thing stands in it. */
    box(n) {
      const col = (n - 1) % cols;
      const row = Math.floor((n - 1) / cols);   // 0 is the top row
      const y = floor + (rows - 1 - row) * rise;
      return {
        x: boxesLeft + cell * (col + 0.5),
        y,                                      // the ledge it stands on
        mid: y + (rise - shelf) / 2,            // the middle of the open box
      };
    },
  };
}

/**
 * Where the tens go: a rack standing on top of the counting board, one place
 * for each ten up to a hundred.
 *
 * The board's ten boxes are the ones. A number above ten is so many tens and
 * so many ones, and a ten is not counted thing by thing: it comes as a tray
 * of ten, in its own place on the rack, with the count so far written on it
 * (10, 20, 30 …). `tensrack` and `tenstray` (app/src/builders/tens.js) draw
 * from this, and the tool that lays out the counting lessons
 * (tools/build/counting.js) places from it.
 *
 * In the board's own space, as boardPlan() is: x across, y up from the floor.
 */
export function rackPlan(board = boardPlan(), { places = 10, height = 0.8 } = {}) {
  const border = 0.18;                                 // the board's own frame, which the rack stands on
  const bottom = board.sill + board.height + border;   // the top of that frame
  const pitch = board.width / places;

  return {
    places, pitch, border, bottom, height,
    width: board.width,
    top: bottom + height,
    /** How big a tray is: a little smaller than its place, so the rack shows round it. */
    tray: { width: pitch - 0.09, height: height - 0.1 },
    /** Place `n` (1 is on the left, as a line is read): the middle of it. */
    place(n) {
      return { x: -board.width / 2 + pitch * (n - 0.5), y: bottom + height / 2 };
    },
  };
}
