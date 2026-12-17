/**
 * Where everything stands in two rooms: the family's one-room home
 * (app/stages/familyhome.json) and the bright classroom
 * (app/stages/brightclassroom.json).
 *
 * Worked out in one place, for the reason the good habits home is
 * (habit-plan.js): the builder that puts a stove on a counter, the one that
 * puts a hand over its pot and the tool that hangs its name above it must
 * all agree, and two sums drift. Numbers only, so the browser and the tools
 * (tools/build/familyhome.js, brightclassroom.js) can both read it.
 *
 * Metres, in the room's own space. The child watching sits at 0 0 and looks
 * along -z, and never moves.
 */

/** The colour each name is written in: strong, and none of them the colour of the wall behind it. */
export const ROOM_COLOURS = {
  home: '#b3261e',
  stove: '#d9480f',
  cupboard: '#0b7285',
  mats: '#6a2c91',
  classroom: '#b3261e',
  friends: '#0f8a4a',
  didi: '#c2255c',
  blackboard: '#6a2c91',
  windows: '#1864ab',
};

/**
 * One room, and a whole family's day in it. The kitchen counter with the
 * stove runs along the left wall under a window; the cupboard stands against
 * the back wall; the door to the yard is to the right of it, open; a rope bed
 * is along the right wall; and the mats are on the floor in the middle.
 */
export function familyPlan() {
  const room = { left: -2.65, right: 3.05, back: -4.35, front: 2.2, high: 2.8, floor: 0.03 };
  /** The line on the walls where the painted border runs, and how tall it is. */
  const border = { low: 0.86, high: 1.06 };

  /** The counter: how far it runs along the left wall, how far it comes out, the height of its top. */
  const counter = { from: room.back, to: -2.05, deep: 0.56, top: 0.74 };
  /** The stove on it: its middle, and the height a pot stands at. The pot that is cooking is on the near ring. */
  const stove = { x: room.left + 0.3, z: -3.0, top: counter.top + 0.115, pot: { x: room.left + 0.31, z: -2.84 }, pan: { x: room.left + 0.31, z: -3.2 } };
  const window = { from: -3.55, to: -2.65, low: 1.18, high: 2.08 };

  /** The cupboard: from where to where, how deep, how high, and its two doors. */
  const cupboard = { from: 0.02, to: 0.96, front: room.back + 0.46, high: 1.8, shelves: [0.1, 0.52, 0.93, 1.34] };
  const door = { from: 1.52, to: 2.5, high: 2.02 };
  /** The rope bed along the right wall: its middle, how much of the model's size it is, the height of its ropes. */
  const bed = { x: 2.52, z: -2.15, scale: 1.15, ropes: 0.485 };

  /** The mat somebody is sitting on, and the one that is rolled up beside it: from where to where across the room, and their middle line. */
  const mat = { from: -1.12, to: 0.06, z: -2.72, deep: 0.98 };
  const roll = { from: 0.2, to: 1.62, z: -2.66, deep: 0.92, r: 0.075 };

  const people = { mother: 1.54, boy: 1.16, girl: 1.08 };
  const spots = {
    /** Beside the stove, a little open to the room, so her face is seen and not her back. */
    mother: { x: -1.72, z: -3.0, facing: -Math.PI / 2 + 0.42 },
    girl: { x: -0.36, z: -2.7, facing: 0.1 },
    /** The boy comes in from the yard, and stops by the cupboard. */
    yard: [[2.06, -5.15], [2.0, -4.3], [1.62, -3.7], [1.34, -3.42]],
    boy: { x: 1.34, z: -3.42, facing: -0.12 },
    opens: { x: 1.3, z: -3.5, facing: -Math.PI / 2 + 0.28 },
  };

  /** When each thing of "the stove, the cupboard, the mats" is named, in seconds of that step: the same in all four languages to a fifth of a second. */
  const named = { stove: 0.35, cupboard: 1.1, mats: 1.9, all: 2.9 };

  const signs = {
    home: { word: { x: 0.2, y: 2.12, z: -3.4, most: 0.42, widest: 1.8 }, hindi: { y: 1.78, height: 0.28 } },
    stove: { word: { x: -1.95, y: 2.22, z: -3.35, most: 0.23, widest: 1.1 }, hindi: { y: 1.93, height: 0.22 } },
    cupboard: { word: { x: 0.5, y: 2.22, z: -3.65, most: 0.23, widest: 1.45 }, hindi: { y: 1.93, height: 0.22 } },
    /** Standing along the back edge of the mat that rolls out, so nobody is behind it. Its card stands beside it. */
    mats: { word: { x: 0.72, y: 0.1, z: -3.16, most: 0.21, widest: 0.9 }, hindi: { y: 0.09, height: 0.22 }, beside: 0.74 },
  };

  return { room, border, counter, stove, window, cupboard, door, bed, mat, roll, people, spots, named, signs };
}

/**
 * A classroom in the morning: the blackboard across the back wall, two tall
 * windows in the left wall, the class on two mats that open towards the child
 * watching, who has a small mat of their own in the gap.
 */
export function classPlan() {
  const room = { left: -3.35, right: 3.35, back: -6.1, front: 2.4, high: 3.1, floor: 0.03 };
  const dado = 0.82;
  /** The two windows in the left wall: from where to where along it, and up it. */
  const windows = { low: 0.98, high: 2.28, spans: [[-5.2, -4.1], [-3.45, -2.35]] };
  /** The board: its edges on the back wall, and how far it stands off it. */
  const board = { left: -1.75, right: 1.45, low: 0.86, high: 2.06, z: room.back + 0.06 };

  /** The long mats on each side: the line down the middle of each, from its far end to its near one, and how wide it is. */
  const mats = { left: [[-0.95, -4.25], [-2.0, -1.95]], right: [[0.95, -4.25], [2.0, -1.95]], wide: 0.86 };
  /** The child's own place, empty, between the two. */
  const yours = { x: 0, z: -2.55, wide: 0.8, deep: 0.62 };

  /** The class: where each sits. They face across to each other, a little towards the board. */
  const seats = [
    { kind: 'girl', x: -1.0, z: -4.05, height: 1.0 }, { kind: 'boy', x: -1.42, z: -3.1, height: 1.05 }, { kind: 'girl', x: -1.82, z: -2.2, height: 0.98 },
    { kind: 'boy', x: 1.0, z: -4.05, height: 1.02 }, { kind: 'girl', x: 1.42, z: -3.1, height: 0.97 }, { kind: 'boy', x: 1.82, z: -2.2, height: 1.04 },
  ];

  const didi = {
    height: 1.56,
    /** Beside the board with the class in front of her, and then at the board to write. */
    stands: { x: 1.06, z: -5.42, facing: -0.16 },
    writes: { z: -5.62, facing: Math.PI + 0.42 },
  };
  /** What she writes: three letters, each `size` metres tall, along one line. */
  const letters = { at: [-1.12, -0.6, -0.08], y: 1.32, tall: 0.36, wide: 0.28 };
  /** When she begins to write and when she has done, in seconds of that step. */
  const writing = { from: 1.75, to: 5.6 };
  /** The step about the windows: when the light comes up. */
  const light = { from: 0.3, full: 2.1 };

  const word = { x: -0.12, y: 2.24, z: -4.3, most: 0.4, widest: 3 };
  const hindi = { y: 1.93, height: 0.27 };
  const signs = {
    board: { word, hindi },
    /** Over the class. */
    friends: { word: { ...word, x: 0 }, hindi },
    /** Beside the windows the child is being told to look at. */
    windows: { word: { ...word, x: -1.05, widest: 2.3 }, hindi },
  };

  return { room, dado, windows, board, mats, yours, seats, didi, letters, writing, light, signs };
}
