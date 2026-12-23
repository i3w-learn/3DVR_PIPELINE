/**
 * Where everything stands in the room the home safety lesson is taught in
 * (app/stages/safehome.json), and what happens on each step.
 *
 * One file for the place (written by tools/build/homesafety.js), the people
 * in it (safetylife.js) and the names on the wall (the same tool), so the
 * three cannot drift apart. Numbers only, so the browser and the tool can
 * both read it.
 *
 * All in the place's own space: the child sits at 0 0 0 and looks along -z.
 * It is one warm corner of a home: a cream wall three metres ahead with one
 * window in it, a wooden floor, and nothing else that stays. Each step
 * changes only the furniture: an ironing board, a low table (a blue cloth on
 * it for the knife and the scissors, or the medicine), the balcony's railing with the town
 * far below, a wet patch of floor. For the plug point, which is low on a
 * wall, the child is near the wall.
 *
 * Everything is within three metres of the child and the thing being taught
 * is nearest: the people stand behind it or beside it, never in front.
 */

/** Every name is the one colour: the lesson has one voice. */
export const SAFETY_COLOUR = '#cf3f2a';

/**
 * What happens on each step of the lesson, in step order: the name of a
 * method in safetylife.js. The tool writes the same list into the place.
 */
export const ACTS = ['hello', 'iron', 'socket', 'knife', 'scissors', 'medicine', 'balcony', 'wet', 'bye'];

export function safetyPlan() {
  const facing = (deg) => (deg * Math.PI) / 180;
  const round = (n) => Math.round(n * 1000) / 1000;

  /** The room: its back wall's face is `back` ahead of the child. The colours are the wall, the band along its foot, the floor and the ceiling. */
  const room = { back: -2.7, width: 6.2, depth: 5, height: 3.0, wall: '#fbdfa6', dado: '#f2c685', floor: '#d9a86f', ceiling: '#fff6e8' };
  /** How high the eyes of whoever watches on a screen are: a small child's, so the boy is met eye to eye. */
  const eye = 0.85;
  /** The one window, on the back wall to the left: its middle, and how big. */
  const window = { x: -2.0, y: 1.6, wide: 0.9, high: 0.92 };
  /** The teddy's own little shelf on the back wall, where it sits and watches when it has nothing else to do (`teddy` is how big it is there), and the plant in the far corner. */
  const sill = { x: -1.0, y: 1.4, z: round(room.back + 0.11), wide: 0.46, deep: 0.2, teddy: 1.15 };
  const plant = { x: 2.52, z: round(room.back + 0.42) };

  /**
   * The ironing board, across the view in front of the child: its middle, and
   * the iron on it. The iron is a part of the board's model: `dx` along the
   * board from its middle, its foot `base` above the floor, `long` and `tall`
   * as the model has it. safetylife.js makes it `grow` times that size, to be
   * seen, and slides it `slide` metres to and fro under mummy's hand.
   */
  const ironing = { x: 0.1, z: -1.78, turn: 0, iron: { dx: 0.017, dz: 0.0, base: 0.657, long: 0.515, tall: 0.245, grow: 1.5, slide: 0.07 } };

  /**
   * The plug point is low on a wall, so for its step the child is near the
   * wall: a wall like the room's own stands right across it, `z` ahead, and
   * the plug point is on that, several times life size (`wide` is its plate).
   */
  const socket = { x: 0.62, y: 0.72, z: -1.5, wide: 0.62 };

  /**
   * The low table near the child; for the knife and the scissors it stands
   * `near` metres nearer still. On it then is a blue cloth on a rest, tipped
   * `tilt` degrees up towards the child, so a flat thing laid on it (a knife,
   * a pair of scissors) faces the child and is not seen edge-on. `foot` is
   * where the cloth's near edge is, `face` the middle of its face and `out`
   * the way that looks. Once the thing is lifted the rest folds down and the
   * cloth lies flat on the table.
   */
  const table = { x: 0, z: -1.55, wide: 1.76, deep: 0.46, top: 0.6, near: 0.28 };
  const tilt = 54, lean = facing(tilt);
  const board = { x: -0.02, tilt, wide: 1.12, long: 0.5, thick: 0.016, foot: round(table.z + table.near + table.deep / 2 - 0.1) };
  board.face = { x: board.x, y: round(table.top + (board.long / 2) * Math.sin(lean)), z: round(board.foot - (board.long / 2) * Math.cos(lean)) };
  board.out = { y: round(Math.cos(lean)), z: round(Math.sin(lean)) };
  /**
   * How big the knife and the scissors are shown on the cloth (`scale` times
   * life, a picture book's size, and so `long`), and how much of that they
   * are once a grown-up has them in her hand (`held`).
   */
  const blade = { knife: { scale: 3.4, long: round(0.3 * 3.4), held: 0.42 }, scissors: { scale: 4.4, long: round(0.2 * 4.4), held: 0.55 } };
  /** The tomato mummy slices, on its own little board on the table to the right of the cloth (`wide` and `deep` are the board). */
  const tomato = { x: 0.72, z: round(table.z + table.near - 0.03), r: 0.1, wide: 0.32, deep: 0.28 };
  /** The shelf high on the wall where the scissors are put away. */
  const shelf = { x: 1.7, y: 1.5, wide: 0.8, deep: 0.22 };

  /** The medicine: the bottle and a spoon by it on the right of the table, one wrapped sweet on the left. `held` as for the blades. */
  const bottle = { x: 0.24, y: table.top, z: round(table.z - 0.03), scale: 3.6, tall: round(0.14 * 3.6), held: 0.62 };
  const sweet = { x: -0.4, y: table.top, z: round(table.z - 0.03), scale: 1.25 };

  /**
   * The balcony: its railing right across the room (a low kerb, upright bars
   * and a rail on top), the town far below beyond it, and a plastic chair by
   * the railing with the teddy up on it. `away` is where mummy pulls the
   * chair to.
   */
  const balcony = {
    rail: { z: -2.2, long: 6.2, high: 1.0, kerb: 0.3, thick: 0.14 },
    chair: { x: 0.1, z: -1.84, turn: 180, seat: 0.43, away: { x: 1.0, z: -1.78 } },
    teddy: { scale: 2.2 },
    /** The line where the far ground meets the sky, as high as the child's own eyes: all the town is below it. */
    horizon: 0.98,
  };

  /** The wet patch of floor, and the mop and bucket that made it. */
  const wet = { x: -0.42, z: -2.33, wide: 2.7, deep: 0.58, mop: { x: 2.1, z: -2.4 }, bucket: { x: 1.3, z: -2.45 } };

  /** Who is here, and how tall. The teddy is the boy's: it has a little yellow helmet on. `tall` is the model's own height. */
  const people = { boy: 1.18, mummy: 1.54 };
  /**
   * Their faces are a model's and cannot move, so a smile is laid over the
   * mouth when the safe thing is done: where the mouth is, measured from the
   * joint of the head as parts of their height (`up`, and `out` in front),
   * and how wide the smile is.
   */
  const faces = { boy: { up: 0.0525, out: 0.101, wide: 0.04, lip: '#a3413a' }, mummy: { up: 0.0578, out: 0.0775, wide: 0.032, lip: '#6f2224' } };
  const teddy = { x: 0.02, z: -1.74, scale: 1.55, tall: 0.3 };

  /** Where each stands on each act (`facing` in radians: 0 looks at the child, +π/2 looks along +x). */
  const atTable = {
    /** He comes in from the left with his hands behind his back, and stops well short of the cloth. */
    boy: { from: { x: -2.4, z: -2.03 }, x: -1.3, z: -2.0, back: 0.18 },
    /** Behind the table, by the handle; `aside` is the one step she takes along the table, knife in hand, to the tomato. */
    mummy: { x: 0.51, z: -1.66, facing: facing(-8), aside: 0.55 },
  };
  const spots = {
    hello: { boy: { x: -0.62, z: -1.9, facing: facing(10) }, mummy: { x: 0.66, z: -2.05, facing: facing(-12) } },
    /** Mummy irons behind the board; the boy comes from the left and stops at the end of it. */
    iron: {
      mummy: { x: ironing.x + 0.36, z: ironing.z - 0.38, facing: facing(-20) },
      boy: { from: { x: ironing.x - 2.3, z: ironing.z + 0.02 }, x: ironing.x - 1.16, z: ironing.z + 0.02, back: 0.2 },
    },
    /** His teddy sits on a little stool to the left; the boy goes along the wall from it to the plug point, and back. */
    socket: {
      boy: { from: { x: socket.x - 1.16, z: socket.z + 0.24 }, x: socket.x - 0.9, z: socket.z + 0.22, back: 0.14 },
      stool: { x: socket.x - 1.5, z: socket.z + 0.28, top: 0.36, teddy: 1.3 },
    },
    knife: atTable,
    scissors: { ...atTable, shelf: { x: shelf.x - 0.42, z: round(room.back + 0.36) } },
    medicine: {
      boy: { from: { x: -2.0, z: -2.02 }, x: -0.92, z: -2.0, back: 0.2 },
      mummy: { x: 0.58, z: -1.95, facing: facing(-16) },
    },
    /** The boy watches the teddy wobble; mummy comes in from the right and pulls the chair away; then he stands at the railing. */
    balcony: {
      boy: { x: -0.98, z: -1.82, rail: { x: -0.28, z: -1.95 } },
      mummy: { from: { x: 2.5, z: -1.75 }, x: 0.86, z: -1.76 },
    },
    /** He comes running in from the left, stops short of the wet patch, and goes round the front of it in tiny slow steps; mummy is by her mop. */
    wet: {
      mummy: { x: 1.74, z: -2.28, facing: facing(-36) },
      boy: { run: { x: -2.95, z: -2.0 }, path: [{ x: -2.12, z: -2.0 }, { x: -1.72, z: -1.74 }, { x: 0.6, z: -1.74 }] },
    },
    /** Side by side and close: the teddy in his arms, her hand on his head. */
    bye: { boy: { x: -0.24, z: -1.9, facing: facing(6) }, mummy: { x: 0.3, z: -2.03, facing: facing(-8) } },
  };

  /**
   * A name: the word in solid letters, its Hindi on a card under it with a
   * clear gap, high on the back wall above everybody's head. `y` is the foot
   * of the letters and the foot of the card. On the plug point's step the
   * wall is nearer, so the name is lower and smaller there and looks the
   * same size.
   */
  const name = (x, z, k, foot) => ({
    stand: { x },
    word: { y: round(foot + 0.48 * k), z, most: round(0.26 * k), widest: round(2.0 * k) },
    hindi: { y: foot, z, height: round(0.3 * k) },
  });
  const signs = {
    wall: name(0.1, round(room.back + 0.1), 1, 1.9),
    near: name(round(socket.x + 0.12), round(socket.z + 0.07), 0.55, 1.2),
  };

  return { room, eye, window, sill, plant, ironing, socket, table, board, blade, tomato, shelf, bottle, sweet, balcony, wet, people, faces, teddy, spots, signs };
}
