/**
 * Where everything stands in the village school room of "Things in my
 * classroom": the room, the board, the desks, who sits where, and where each
 * thing is. Shared by the builder that draws and moves it all
 * (classthings.js) and by the tool that lays the lesson out
 * (tools/build/classthings.js), so a sign is always over its thing.
 *
 * In metres; the child stands at 0 0 0 looking down -z, at the back of the
 * room, with the board straight ahead on the far wall.
 */

/** What happens on each step, in step order. */
export const ACTS = ['hello', 'blackboard', 'chalk', 'duster', 'desk', 'bench', 'bag', 'book', 'pencil', 'eraser', 'clock', 'dustbin', 'fan', 'bye'];

/** The colour of each step's word. */
export const CLASS_COLOURS = {
  hello: '#1c7ed6',
  blackboard: '#2b8a3e',
  chalk: '#7048e8',
  duster: '#c2255c',
  desk: '#a0522d',
  bench: '#e8590c',
  bag: '#d6336c',
  book: '#1971c2',
  pencil: '#e67700',
  eraser: '#d6336c',
  clock: '#5f3dc4',
  dustbin: '#2f9e44',
  fan: '#0c8599',
  bye: '#1c7ed6',
};

export function classPlanOf() {
  /** The room: its walls, how high they are, and the ridge of the tin roof down the middle. */
  const room = { left: -3.7, right: 3.7, back: -5.6, front: 1.7, wall: 3.0, ridge: 3.9 };
  /** The roof's height over a place across the room. */
  room.roofAt = (x) => room.ridge - ((room.ridge - room.wall) * Math.abs(x)) / room.right;

  /** The board: its edges on the back wall, and how far it stands off it. */
  const board = { left: -1.5, right: 1.5, low: 0.95, high: 2.1, z: room.back + 0.06 };
  /** What the teacher writes: A, B and C along one line, each `tall` metres high. */
  const letters = { at: [-0.95, -0.3, 0.38], y: 1.3, tall: 0.5, wide: 0.4 };
  /** When she writes, in seconds of the chalk step; and when the duster goes over it all, in the duster step. */
  const writing = { from: 1.6, to: 6.6 };
  const wiping = { from: 1.5, to: 6.3, rows: [1.74, 1.54, 1.34], from_x: -1.3, to_x: 0.75, wide: 0.15 };
  /** Where the duster and a stick of chalk lie when not in use: on the ledge at the foot of the board. */
  const ledge = { y: board.low - 0.02, duster: 1.15, chalk: 0.8 };

  /** The teacher: where she stands when she is not at the board, and how far off the board she stands to write. */
  const teacher = { home: { x: -2.05, z: -4.55 }, writes: board.z + 0.46, height: 1.56 };
  /** Her table, at the front on the left, and her chair. */
  const table = { x: -2.75, z: -3.95, wide: 1.0, deep: 0.56, high: 0.74 };

  /**
   * The desks: two rows of two, a bench behind each. `x` is the middle of a
   * desk and its bench; the near row is the girl's and the boy's.
   */
  const desk = { wide: 1.2, deep: 0.42, high: 0.52, bench: 0.3, benchDeep: 0.26, gap: 0.5 };
  const rows = [{ desk: -2.45 }, { desk: -3.75 }].map((row) => ({ ...row, bench: row.desk + desk.gap }));
  const columns = [-1.25, 1.25];

  /** The girl, on the near right bench; her book, pencil and eraser on her desk in front of her. */
  const girl = { x: 1.0, z: rows[0].bench, height: 1.02 };
  const book = { x: 0.82, z: rows[0].desk + 0.06, wide: 0.19, long: 0.26 };
  const pencil = { x: 1.22, z: rows[0].desk + 0.08 };
  const eraser = { x: 1.25, z: rows[0].desk - 0.06 };
  /** The boy, standing in the gap between the desks until he sits on his bench, on the near left. */
  const boy = { x: -0.95, z: rows[0].bench, height: 1.08, waits: { x: -0.42, z: rows[0].desk + 0.2 } };
  /** His school bag, standing on his desk; and where his book goes when he takes it out. */
  const bag = { x: -1.48, z: rows[0].desk - 0.02 };
  const boyBook = { x: -0.92, z: rows[0].desk + 0.06 };
  /** Two more of the class, on the far row. */
  const others = [
    { kind: 'girl', x: -1.0, z: rows[1].bench, height: 0.98 },
    { kind: 'boy', x: 1.3, z: rows[1].bench, height: 1.04 },
  ];

  /** The clock on the back wall, right of the board. */
  const clock = { x: 2.55, y: 2.3, z: room.back + 0.05, r: 0.28 };
  /** The dustbin, in the gap between the desks, near the child. */
  const dustbin = { x: 0.35, z: -2.05, r: 0.17, high: 0.42 };
  /** When the girl throws her paper in, in seconds of the dustbin step. */
  const toss = { crumple: 0.8, from: 2.6, to: 3.4 };
  /** The two ceiling fans, over the desks; how low the blades hang. */
  const fans = { at: [[-1.3, -3.1], [1.3, -3.1]], y: 2.78, blade: 0.62 };
  /** The windows in the left wall (from where to where along it), and the door in the right. */
  const windows = { spans: [[-4.7, -3.6], [-2.6, -1.5]], low: 1.0, high: 2.15 };
  const door = { from: -1.25, to: -0.25, high: 2.1 };

  return { room, board, letters, writing, wiping, ledge, teacher, table, desk, rows, columns, girl, book, pencil, eraser, boy, bag, boyBook, others, clock, dustbin, toss, fans, windows, door };
}
