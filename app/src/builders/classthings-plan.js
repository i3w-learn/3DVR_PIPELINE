/**
 * Where everything stands in the school room of "Things in my classroom":
 * the room, the board, the desks, who sits where, where each thing is, and
 * where the child stands to see it. Shared by the builder that draws and
 * moves it all (classthings.js) and by the tool that lays the lesson out
 * (tools/build/classthings.js), so a sign is always over its thing.
 *
 * In metres. The room is a real model (`realplayroom`, a classroom with a
 * plank floor, windows on the left and a blackboard on the far wall); the
 * numbers under `room` are where its walls are when the tool stands it at
 * `room.model`. The child starts at 0 0 0 looking down -z, at the board.
 *
 * ## The desks stand in a horseshoe
 *
 * The four desks do not face the board: they stand down the two sides of
 * the room, turned in to the middle, as the tables of a nursery class do.
 * From the middle the child sees every face and the top of every desk; in
 * rows they saw four backs, and a book behind a back.
 *
 * Each desk, its bench, the child on it and their things are a `pod`. What
 * happens at a desk was worked out for a desk facing the board, so a pod
 * keeps those numbers (`rows`, `columns`, `girl`, `book`...) as its OWN
 * space, and the pod as a whole is turned and put in its place (`fromPod`).
 */

/** What happens on each step, in step order. */
export const ACTS = ['hello', 'blackboard', 'chalk', 'duster', 'desk', 'bench', 'bag', 'book', 'pencil', 'eraser', 'clock', 'dustbin', 'fan', 'bye'];

/**
 * The colour of each step's word. Warm and bright, every one: a name here hangs in front of the dark slate, the
 * grey ceiling or the pale blue wall, and a green, a blue-green or a brown word was lost on them (DUSTBIN in
 * green hung over the green slate).
 */
export const CLASS_COLOURS = {
  hello: '#f03e3e',
  blackboard: '#f59f00',
  chalk: '#7048e8',
  duster: '#c2255c',
  desk: '#f03e3e',
  bench: '#e8590c',
  bag: '#d6336c',
  book: '#1971c2',
  pencil: '#e67700',
  eraser: '#d6336c',
  clock: '#e8590c',
  dustbin: '#f03e3e',
  fan: '#f59f00',
  bye: '#f03e3e',
};

/** A place in a pod's own space, as a place in the room. */
export function fromPod(pod, x, z) {
  const q = (pod.yaw * Math.PI) / 180, dx = x - pod.pivot[0], dz = z - pod.pivot[1];
  return [pod.at[0] + dx * Math.cos(q) + dz * Math.sin(q), pod.at[1] - dx * Math.sin(q) + dz * Math.cos(q)];
}

/** How long the child takes to be walked `metres` (the sum app/src/behaviours/travel.js does). */
export function walkSeconds(metres) {
  const PACE = 1.7, EASE = 0.7;
  return metres < 0.01 ? 0 : metres / PACE + Math.min(EASE, metres / PACE);
}

export function classPlanOf() {
  /** The room: where its model stands, and where that puts its walls, its floor and its ceiling. */
  const room = { model: [0.86, -0.05, 0], left: -2.74, right: 4.47, back: -5.26, front: 5.33, floor: 0.02, ceiling: 3.2 };

  /** The board: our own slate, hung over the model's blackboard. Its edges, and how far it stands off the wall. */
  const board = { left: -1.56, right: 1.56, low: 1.04, high: 2.33, z: -5.05 };
  /** What the teacher writes: A, B and C along one line, each `tall` metres high. */
  const letters = { at: [-1.02, -0.26, 0.5], y: 1.36, tall: 0.6, wide: 0.48 };
  /** When she writes, in seconds of the chalk step; and when the duster goes over it all, in the duster step. */
  const writing = { from: 1.6, to: 6.6 };
  const wiping = { from: 1.5, to: 6.3, rows: [1.88, 1.67, 1.46], from_x: -1.36, to_x: 0.86, wide: 0.16 };
  /** Where the duster and a stick of chalk lie when not in use: on the ledge at the foot of the board. */
  const ledge = { y: board.low - 0.03, duster: 1.15, chalk: 0.8 };

  /** The teacher: where she stands when she is not at the board, and how far off the board she stands to write. */
  const teacher = { home: { x: -2.0, z: -4.62 }, writes: board.z + 0.46, height: 1.56 };
  /** Her table, by the right wall under the map, its long side along the wall; her chair behind it. */
  const table = { x: 3.55, z: -3.0, wide: 1.15, deep: 0.62, high: 0.74, yaw: -90 };

  /**
   * A desk and its bench, in a pod's own space: two rows of two, a bench
   * behind each. `x` is the middle of a desk and its bench.
   */
  const desk = { wide: 1.2, deep: 0.44, high: 0.52, bench: 0.3, benchDeep: 0.27, gap: 0.5 };
  const rows = [{ desk: -2.45 }, { desk: -3.75 }].map((row) => ({ ...row, bench: row.desk + desk.gap }));
  const columns = [-1.25, 1.25];

  /**
   * The four pods: the middle of the desk in the pod's own space (`pivot`),
   * where that is in the room (`at`), and how far the pod is turned
   * (degrees; 0 would face the board). The boy and the girl are nearer the
   * child, and turned a little more than square-on, so they are seen from
   * the front.
   */
  const pods = {
    boy: { pivot: [columns[0], rows[0].desk], at: [-1.4, -1.6], yaw: -120 },
    girl: { pivot: [columns[1], rows[0].desk], at: [1.4, -1.6], yaw: 120 },
    other0: { pivot: [columns[0], rows[1].desk], at: [-1.5, -3.7], yaw: -96 },
    other1: { pivot: [columns[1], rows[1].desk], at: [1.5, -3.7], yaw: 96 },
  };

  /** The girl, on her bench; her book, pencil and eraser on her desk in front of her. In her pod's space. */
  const girl = { x: 1.0, z: rows[0].bench, height: 1.02 };
  /** A big picture book: `wide` is one cover, so it is twice that across when open. */
  const book = { x: 0.92, z: rows[0].desk + 0.04, wide: 0.24, long: 0.32 };
  const pencil = { x: 1.34, z: rows[0].desk + 0.1 };
  const eraser = { x: 1.38, z: rows[0].desk - 0.07 };
  /** The boy, standing at the end of his desk until he sits on his bench. In his pod's space. */
  const boy = { x: -0.95, z: rows[0].bench, height: 1.08, waits: { x: -0.42, z: rows[0].desk + 0.2 } };
  /** His school bag, standing on his desk; and where his book goes when he takes it out. */
  const bag = { x: -1.48, z: rows[0].desk - 0.02 };
  const boyBook = { x: -0.92, z: rows[0].desk + 0.06 };
  /** Two more of the class, each in a pod of their own. */
  const others = [
    { kind: 'girl', x: -1.0, z: rows[1].bench, height: 0.98, pod: 'other0' },
    { kind: 'boy', x: 1.3, z: rows[1].bench, height: 1.04, pod: 'other1' },
  ];

  /** The clock on the far wall, right of the board, low enough to read. */
  const clock = { x: 2.38, y: 1.74, z: room.back + 0.03, r: 0.4 };
  /** The number chart over it (it also hides the small clock the room's model has there). */
  const numbers = { x: 2.45, y: 2.64, z: room.back + 0.1, wide: 0.92, high: 0.62 };
  /** The alphabet chart, left of the board. */
  const alphabet = { x: -2.17, y: 1.78, z: room.back + 0.04, wide: 0.84, high: 1.02 };
  /** The dustbin, by the girl's desk, on the side the child sees. In her pod's space. */
  const dustbin = { x: 0.45, z: -1.6, r: 0.2, high: 0.5 };
  /** The same, in the room: for those who look at it from elsewhere. */
  const bin = fromPod(pods.girl, dustbin.x, dustbin.z);
  dustbin.room = { x: bin[0], z: bin[1] };
  /** When the girl throws her paper in, in seconds of the dustbin step. */
  const toss = { crumple: 0.8, from: 2.6, to: 3.4 };
  /** The two ceiling fans, over the desks; how low the blades hang. */
  const fans = { at: [[-1.3, -2.5], [1.3, -2.5]], y: 2.7, blade: 0.66 };

  /**
   * Where the child stands for each step (x, z). Six places: the back of the
   * room for the whole class and the fans, the middle for the board (the
   * boy's and the girl's desks are then beside the child, out of the way),
   * one in front of the boy's desk, one in front of the girl's, one nearer
   * the clock, and one back from the dustbin. The child's eyes are at `eye`, the height of a child
   * sitting in class: on the teacher's flat screen the caption bar covers
   * whatever is more than about 23 degrees below them, so from standing
   * height a desk top had to be two metres off to be seen at all; from here
   * it can be a metre and a half off, and a floor thing two and a bit.
   */
  // The boy's and the girl's places are straight in front of their desks and two metres back: from nearer and to
  // one side (-1.0 0.1 and 0.7 0.1) the desk was at the edge of the picture, the boy cut off by it, and the girl's
  // book down in the corner.
  const SPOTS = { back: [0, 0.9], board: [0, -1.5], boy: [-1.45, 0.75], girl: [1.35, 0.5], clock: [0.6, -1.5], bin: [2.0, 0.75] };
  const eye = 0.9;
  const stands = {
    hello: SPOTS.back, blackboard: SPOTS.board, chalk: SPOTS.board, duster: SPOTS.board,
    desk: SPOTS.boy, bench: SPOTS.boy, bag: SPOTS.boy,
    book: SPOTS.girl, pencil: SPOTS.girl, eraser: SPOTS.girl,
    clock: SPOTS.clock, dustbin: SPOTS.bin, fan: SPOTS.back, bye: SPOTS.back,
  };
  /**
   * How long the walk to each step's place takes, from the step before. The
   * voice waits for it (lesson-sync.js), so whatever happens on the step
   * waits for it too.
   */
  const walks = {};
  ACTS.forEach((act, i) => {
    const from = stands[ACTS[i - 1]] ?? stands[act], to = stands[act];
    walks[act] = walkSeconds(Math.hypot(to[0] - from[0], to[1] - from[1]));
  });

  /**
   * The small things, shown big: a stick of chalk, a duster, a pencil and an
   * eraser are too small to see across a room, so on its own step a big one
   * hangs in the air beside its name and turns slowly. Where, and how long
   * it is.
   */
  const heroes = {
    chalk: { x: -1.5, y: 1.72, z: -4.2, long: 0.6 },
    duster: { x: -1.5, y: 1.72, z: -4.2, long: 0.56 },
    pencil: { x: 0.8, y: 1.2, z: -1.35, long: 0.66 },
    eraser: { x: 0.8, y: 1.18, z: -1.35, long: 0.4 },
  };

  return { room, board, letters, writing, wiping, ledge, teacher, table, desk, rows, columns, pods, girl, book, pencil, eraser, boy, bag, boyBook, others, clock, numbers, alphabet, dustbin, toss, fans, stands, eye, walks, heroes };
}
