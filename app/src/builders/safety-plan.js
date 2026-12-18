/**
 * Where everything stands in the flat the home safety lesson is taught in
 * (app/stages/safehome.json), and what happens on each step.
 *
 * One file for the place (written by tools/build/homesafety.js), the people
 * in it (safetylife.js) and the names hung in the air (the same tool), so the
 * three cannot drift apart. Numbers only, so the browser and the tool can
 * both read it.
 *
 * All in the place's own space: the child sits at 0 0 0 and looks along -z,
 * in the living room of a town flat. Ahead is the wall with the television;
 * on the left a glass-block wall with the kitchen behind it, and in front of
 * it a short plastered wall with a switchboard low down; on the right the
 * open side of the room and the balcony, with the town below.
 */

/** Strong and all different, none white or grey: they hang against a pale room. */
export const SAFETY_COLOURS = {
  title: '#c0392b',
  iron: '#d35400',
  socket: '#6a2c91',
  knife: '#1c64c4',
  scissors: '#0f7f86',
  medicine: '#c2185b',
  balcony: '#9c3d10',
  wet: '#0b6fa4',
};

/**
 * What happens on each step of the lesson, in step order: the name of a
 * method in safetylife.js. The tool writes the same list into the place.
 */
export const ACTS = ['hello', 'iron', 'socket', 'knife', 'scissors', 'medicine', 'balcony', 'wet', 'bye'];

export function safetyPlan() {
  const facing = (deg) => (deg * Math.PI) / 180;

  /** The room: the living room's floor runs from x -2.0 to 2.0 and z 1.6 to -4.7; the balcony is past x 2.0. */
  const room = { left: -2.0, right: 2.0, back: -4.72, front: 1.67, ceiling: 2.88, balcony: { from: 2.05, to: 3.85 } };

  /** The ironing board, across the room in front of the child: its middle, and where the iron sits on it. */
  const board = { x: 0.15, z: -2.55, turn: 0, top: 0.9, iron: { dx: 0.0, dz: 0.02 } };

  /** The short wall in front of the glass blocks on the left, and the switchboard low down on it. */
  const pier = { x: -1.95, z: -2.85, long: 1.7, thick: 0.14, high: room.ceiling };
  const socket = { x: pier.x + pier.thick / 2 + 0.01, y: 0.42, z: -2.7, scale: 1.8 };

  /** The low table in the middle of the room, where the knife, the scissors and the medicine are found. */
  const table = { x: 0.2, z: -2.45, top: 0.62, scale: [0.55, 0.78, 0.6] };

  /** The plastic stool by the balcony wall, that a child might climb. */
  const stool = { x: 3.15, z: -2.9, wall: 3.85, wallHigh: 1.15 };

  /** The wet patch of floor, the yellow sign and the mop and bucket. */
  const wet = { x: 0.1, z: -2.35, wide: 1.25, deep: 0.85 };

  /** Who is in the room, and how tall. */
  const people = { boy: 1.18, mummy: 1.54 };

  /** Where each stands at the start of each act (`facing` in radians: 0 looks at the child, +π/2 looks along +x). */
  const spots = {
    hello: { boy: { x: -0.45, z: -2.1, facing: facing(10) }, mummy: { x: 0.55, z: -2.5, facing: facing(-10) } },
    /** Mummy irons behind the board; the boy comes from the left and reaches for the hot iron. */
    iron: {
      mummy: { x: board.x + 0.28, z: board.z - 0.36, facing: facing(-20) },
      boy: { from: { x: -1.4, z: -1.6 }, x: board.x - 0.45, z: board.z + 0.42, facing: facing(125), back: 0.35 },
    },
    /** The boy squats by the switchboard and holds a finger out to it. */
    socket: {
      boy: { from: { x: -0.4, z: -1.6 }, x: socket.x + 0.55, z: socket.z + 0.15, facing: facing(-100), back: 0.35 },
      mummy: { x: 0.9, z: -3.3, facing: facing(-60) },
    },
    knife: {
      boy: { from: { x: -1.3, z: -1.7 }, x: table.x - 0.6, z: table.z + 0.25, facing: facing(115), back: 0.35 },
      mummy: { from: { x: 1.7, z: -3.6 }, x: table.x + 0.62, z: table.z - 0.12, facing: facing(-100) },
    },
    scissors: {
      boy: { from: { x: -1.3, z: -1.7 }, x: table.x - 0.6, z: table.z + 0.25, facing: facing(115), back: 0.35 },
      mummy: { from: { x: 1.7, z: -3.6 }, x: table.x + 0.62, z: table.z - 0.12, facing: facing(-100) },
    },
    medicine: {
      boy: { from: { x: -1.3, z: -1.7 }, x: table.x - 0.6, z: table.z + 0.25, facing: facing(115), back: 0.35 },
      mummy: { from: { x: 1.7, z: -3.6 }, x: table.x + 0.62, z: table.z - 0.12, facing: facing(-100) },
    },
    /** The boy goes out to the balcony, puts a foot on the stool by its wall, and steps back. */
    balcony: {
      boy: { from: { x: 0.6, z: -1.9 }, x: stool.x - 0.55, z: stool.z + 0.05, facing: facing(90), back: 0.45 },
      mummy: { x: 0.9, z: -3.3, facing: facing(-30) },
    },
    /** Mummy has mopped the floor; the boy walks slowly round the wet patch. */
    wet: {
      mummy: { x: 1.7, z: -3.75, facing: facing(-55) },
      boy: { path: [{ x: -1.45, z: -3.2 }, { x: -0.8, z: -3.3 }, { x: 0.0, z: -3.35 }, { x: 0.6, z: -3.2 }, { x: 0.95, z: -2.9 }, { x: 1.05, z: -2.5 }] },
    },
    bye: { boy: { x: -0.45, z: -2.1, facing: facing(10) }, mummy: { x: 0.55, z: -2.5, facing: facing(-10) } },
  };

  /** Where the red "no" sign (or the green tick) hangs on each step, and how big it is. */
  const marks = {
    iron: { x: board.x, y: 1.3, z: board.z, r: 0.2, at: 2.6 },
    socket: { x: socket.x + 0.12, y: socket.y + 0.05, z: socket.z, r: 0.22, at: 2.9 },
    knife: { x: table.x, y: table.top + 0.62, z: table.z, r: 0.19, at: 2.7, until: 6.1 },
    scissors: { x: table.x, y: table.top + 0.62, z: table.z, r: 0.19, at: 2.7, until: 6.1 },
    medicine: { x: table.x, y: table.top + 0.62, z: table.z, r: 0.19, at: 2.7, until: 6.1 },
    balcony: { x: stool.x + 0.25, y: stool.wallHigh + 0.35, z: stool.z, r: 0.26, at: 3.0 },
    wet: { x: wet.x - 0.9, y: 1.12, z: wet.z - 0.3, r: 0.2, at: 1.2, ok: true },
    bye: { x: -1.05, y: 1.3, z: -2.5, r: 0.22, at: 1.0, ok: true },
  };

  /** A name in the air, over the middle of the room: the word in solid letters, its Hindi on a card under it. */
  const word = { y: 2.3, z: -3.9, most: 0.36, widest: 2.4 };
  const hindi = { y: 1.86, z: -3.9, height: 0.32 };
  const signs = {
    middle: { stand: { x: -0.1 }, word, hindi },
    left: { stand: { x: -0.9 }, word, hindi },
    right: { stand: { x: 1.2 }, word: { ...word, z: -3.6 }, hindi: { ...hindi, z: -3.6 } },
  };

  return { room, board, pier, socket, table, stool, wet, people, spots, marks, signs };
}
