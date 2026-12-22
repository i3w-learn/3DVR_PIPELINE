/**
 * Where things go in the wash yard (app/stages/washroom.json) and in the
 * home the good habits lesson is taught in (app/stages/habithome.json), and
 * the colour each good habit's name is written in.
 *
 * Worked out in one place, for the reason the vegetable farm's plan is: the
 * place's file that stands a platform in the yard and the tool that stands a bar
 * of soap on that platform must agree, and two sums drift. The home is the
 * same: its two rooms (habithome.js), the child who lives in it (habitlife.js)
 * and the tool that hangs each habit's name in the air
 * (tools/build/goodhabits.js) all read `washPlan` and `roomPlan`. Numbers
 * only, so the browser and the tool can both read it.
 *
 * All in the place's own space: the child sits at 0 0 0 and looks along -z.
 */

/**
 * Strong, and all different, so that a new colour says "a new thing". None is
 * grey, white or blue: the names hang against the sky. The milk is white and
 * the towel is white, and a white name would be lost in the clouds, so each
 * takes a colour of its own instead.
 */
export const HABIT_COLOURS = {
  hello: '#6a2c91',
  toothbrush: '#0f8a32',
  soap: '#d6336c',
  towel: '#e8590c',
  comb: '#9c6426',
  fruits: '#d42a20',
  milk: '#1f8a70',
  namaste: '#d99a00',
  /** The two words stood on the platform in the last step. */
  please: '#d6336c',
  thanks: '#0f8a32',
};

/** The yard has no board: the thing being named stands on a low wooden platform, and its name hangs in the air over it. */
export function yardPlan() {
  return {
    /**
     * The platform: where it stands, how high its top is and how wide that top
     * is. Must match the platform in the place's file. It is low, far under
     * the child's eye, so the child looks down on its top and sees the thing's
     * shadow lying on the wood and running off it onto the floor.
     */
    stand: { x: 0, z: -4.3, top: 0.255, wide: 2.55 },
    /** The most room a thing may take front to back. */
    deep: 1.5,
    /** The thing's name in solid letters: the height of their feet, the tallest they may be and the widest the word may be. */
    word: { y: 3.25, z: -4.7, most: 0.75, widest: 5.2 },
    /** Its Hindi name on a card, between the thing and the word: the height of the card's foot, and how tall it is. */
    hindi: { y: 2.45, z: -4.7, height: 0.55 },
  };
}

/**
 * The washroom of the good habits lesson: brushing, washing hands, the bath
 * and the comb all happen here, because that is where they happen.
 *
 * Tiled from the floor to the ceiling. The basin, the tap and the long mirror
 * are on the left wall, the shower is in the far right corner behind a low
 * tiled wall, the toilet is on the right, and the middle of the back wall is
 * left plain for the habit's name. The girl is two to three and a half
 * metres from the seat for everything she does.
 *
 * In the room's own space: the child watching sits at 0 0 0 of it. `at` is
 * where that is in the land: further from the other room than anybody walks
 * (see travel.js), so going from one to the other is a moment of dark and not
 * a walk through a wall. Heights are from the ground; the floor is
 * `room.floor` above that.
 */
export function washPlan() {
  const at = { x: -20, z: 0 };
  /** The inside faces of the four walls, the ceiling, and the top of the floor. The wall is twelve tiles high. */
  const room = { left: -1.3, right: 2.1, back: -3.7, front: 1.8, high: 2.43, floor: 0.03 };
  /** Metres across one wall tile. */
  const tile = 0.2;

  /** The bowl let into the wash counter: its middle, how wide, the height of its rim and of its floor. */
  const bowl = { x: room.left + 0.25, z: -2.15, r: 0.165, rim: 0.615, floor: 0.525 };
  /** The counter along the left wall: from where to where, how far it comes out, how high its top is. */
  const counter = { from: bowl.z - 0.72, to: bowl.z + 1, deep: 0.44, top: 0.57 };
  /** The tap: where it stands on the counter, how high it arches, and where the water leaves it. */
  const tap = { x: room.left + 0.075, z: bowl.z, high: 0.9, mouth: [room.left + 0.235, 0.815, bowl.z] };
  /**
   * The mirror over the counter: a real hole in the wall (see habithome.js).
   * It is long, and reaches well towards the seat: seen from there, the girl
   * at the bowl is reflected not in front of herself but a pace nearer.
   */
  const mirror = { from: bowl.z - 0.5, to: bowl.z + 1.04, low: 0.8, high: 1.6 };
  /** What stands on the counter, each `x z`: the cup of brushes, the soap dish, where the comb lies. */
  const things = {
    cup: [room.left + 0.11, bowl.z + 0.46],
    dish: [room.left + 0.2, bowl.z + 0.28],
    comb: [room.left + 0.3, bowl.z + 0.62],
  };

  /** The shower: the low wall in front of it (its left end, its middle line, how thick and how high), and where the water falls from. */
  const shower = {
    wall: { from: 0.92, z: -2.62, thick: 0.1, high: 0.76 },
    x: 1.34, z: -3.16, head: 2.02,
  };
  /** The towel hangs over the low wall, to one side of her so that she is seen: the middle of it, and the height of the fold. */
  const towel = { x: 1.56, y: shower.wall.high + 0.035, z: shower.wall.z };
  const toilet = { x: room.right, z: -1.92 };
  const mat = { x: 0.26, z: -2.25, wide: 0.86, deep: 0.58, thick: 0.022 };
  /** Under the name, on the back wall: a little shelf with rolled towels and bottles, and the bucket beside it. */
  const shelf = { x: -0.12, wide: 0.62, deep: 0.24, high: 0.78 };
  const bucket = { x: 0.48, z: room.back + 0.2 };

  /** Where the girl is for each thing she does: `x z`, and the way she faces (radians from +z, so 0 is straight down the room at the seat). */
  const washX = room.left + counter.deep + 0.17;
  const spots = {
    /** At the bowl, her body a little open to the room so her face and hands are seen from the side. */
    wash: { x: washX, z: bowl.z, facing: -Math.PI / 2 + 0.3 },
    /** Washing her hands she steps a little closer, so her hands are under the water. */
    scrub: { x: washX - 0.07, z: bowl.z, facing: -Math.PI / 2 + 0.3 },
    /** Under the shower, turned to the seat. */
    bathe: { x: shower.x, z: shower.z, facing: -0.4 },
    /** Round the end of the low wall on her way out of it. */
    round: { x: 0.3, z: -3.3 },
    /** On the bath mat with her towel. */
    dry: { x: mat.x, z: mat.z, facing: -0.1 },
  };

  /** The habit's name, on the plain middle of the back wall and high: over the shelf, beside whatever she is doing. */
  const sign = {
    stand: { x: 0.1 },
    /** The word in solid letters: the height of their feet, the tallest they may be and the widest the word may be. */
    word: { y: 1.93, z: -3.3, most: 0.36, widest: 1.95 },
    /** Its Hindi name on a card under the word: the height of the card's foot, and how tall it is. */
    hindi: { y: 1.5, z: -3.3, height: 0.35 },
  };

  /** How tall the girl is. */
  const child = 1.12;

  return { at, room, tile, bowl, counter, tap, mirror, things, shower, towel, toilet, mat, shelf, bucket, spots, sign, child };
}

/**
 * The room she comes out to: where she says hello, has her fruit and her
 * milk, and greets her mother. The door to the garden is on the left, the
 * window on the right, and the table stands in front of the window.
 *
 * The child watching sits at one of two places in it (`seats`), a pace and a
 * half apart, so that whatever is going on is straight in front of them.
 */
export function roomPlan() {
  const room = { left: -2.7, right: 3.4, back: -4.1, front: 2.4, high: 2.7, floor: 0.03 };
  /** How high the colour on the lower part of the walls comes. */
  const dado = 0.92;
  const seats = { middle: { x: -0.55, z: 0 }, table: { x: 1.25, z: -0.55 } };

  /** The table, and the seat behind it: the middle of the seat, the height of its top, and which way somebody sitting on it faces. */
  const size = 0.72;
  const table = {
    size,
    position: [seats.table.x, room.floor, -1.92],
    top: room.floor + 0.8 * size,
    wide: 1.773 * size,
    deep: 1.042 * size,
    seat: { x: seats.table.x, z: -2.44, top: room.floor + 0.34, facing: 0 },
    /** The bowl of fruit to one side, the plate of vegetables to the other, and the glass, so nothing is in front of her. */
    fruit: [seats.table.x - 0.42, -1.96],
    greens: [seats.table.x + 0.42, -1.9],
    glass: [seats.table.x + 0.24, -2.1],
  };

  /** The open shelf against the left-hand wall: its middle, how much of the model's size it is, and how high each of its boards is. */
  const rackSize = 0.85;
  const rack = { x: room.left + 0.2, z: -2.75, size: rackSize, boards: [0.04, 0.37, 0.7, 1.03, 1.36].map((y) => room.floor + y * rackSize) };

  /** The rug in the middle of the floor: its middle, how much of the model's size it is, and half its size each way. */
  const rug = { x: seats.middle.x, z: -2.1, scale: 0.85, across: 0.87, deep: 0.61, thick: 0.01 };

  /** The window and the door, both in the back wall: `from`/`to` along the wall, `low`/`high` up it. */
  const window = { from: 2.16, to: 3.06, low: 1, high: 1.9 };
  const door = { from: -2.35, to: -1.325, high: 2 };

  /** Who is in the room, and how tall. */
  const people = { child: 1.12, mother: 1.54 };

  const spots = {
    hello: { x: seats.middle.x, z: -2.05, facing: 0 },
    /** The greeting: her mother just in at the door and the girl across the rug from her, face to face, both a little open to the room. */
    mother: { x: seats.middle.x - 0.68, z: -2.2, facing: Math.PI / 2 - 0.5 },
    greet: { x: seats.middle.x + 0.66, z: -2.15, facing: -Math.PI / 2 + 0.5 },
  };

  const word = { y: 2.08, z: -3.6, most: 0.4, widest: 1.75 };
  const hindi = { y: 1.6, z: -3.6, height: 0.38 };
  /** A name over the rug, and a name over the table: that one a little to the left, so the window is not behind it. */
  const signs = {
    middle: { stand: { x: seats.middle.x }, word, hindi },
    table: { stand: { x: seats.table.x - 0.32 }, word, hindi },
    /**
     * PLEASE over THANK YOU, in the last step: under the card, in the gap
     * between the mother's head and the girl's. The middle of the two
     * lines, the height of the lower one's feet, and how tall the letters are.
     */
    polite: { x: seats.middle.x + 0.06, y: 1.1, z: -3.6, tall: 0.16 },
  };

  return { room, dado, seats, table, rack, rug, window, door, people, spots, signs };
}
