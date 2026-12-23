/**
 * The anganwadi, as numbers: where the gate, the yard, the door and the room
 * are, who is in the school, and what each of them is doing at any second of
 * the lesson.
 *
 * Nothing here draws. The building (anganwadi.js) and the people and birds
 * (schoollife.js) both read it, and so does the lesson file's own layout
 * (the places the child is carried to are the `STOPS` below), which is why
 * it is one file: a child who walks through a door has to find the door
 * where the wall left a gap for it.
 *
 * ## One clock, and it is the lesson's
 *
 * Everything that moves is a sum of the lesson's own seconds (see
 * lesson-seconds.js): the friend who walks in beside the child is beside
 * every child in the room, and the teacher greets them all at the same
 * moment. `beat(n)` is the second at which step `n` of the lesson begins.
 * The numbers below are the lesson's own step lengths; if a step is made
 * longer, the lesson says so as each step begins and the plan moves with it.
 *
 * All places are in metres on the land: the child begins at 0 0, just inside
 * the gate, looking along -z at the school. The yard is a small one, as a
 * village school's is: from the gate the school fills most of what the child
 * sees, and the swing and the ball game are a few steps away.
 */

/** The yard wall and its gate: behind the child, who has just come in. */
export const GATE_Z = 1.6;

/** The front wall of the school, and the room behind it. */
export const DOOR_Z = -9.4;
export const ROOM = { wide: 11, deep: 6.6, high: 3.5, door: 2.4, doorHigh: 2.3, veranda: 1.9, floor: 0.05 };

/**
 * Where the child is carried to, in order (the lesson file's `stand`s). All
 * on one straight line: a ride never turns.
 *
 * The yard stop is a few steps from the swing and the ball game, so the
 * children at play are big. The door stop is three metres from the teacher:
 * she is seen whole, feet and all, and not far from straight ahead. The room
 * stop is just inside the door, far enough back that the two who sit nearest
 * on the mat are seen whole and not from the shoulders up.
 */
export const STOPS = { gate: [0, 0], yard: [0, -1.2], door: [0, -5.3], room: [0, -10.3] };

/**
 * The mat the class sits on, and how far from its middle they sit. They sit
 * in a horseshoe that is open towards the door: nobody has their back to
 * whoever comes in, and the open side is the child's own place.
 */
export const CIRCLE = { x: 0, z: DOOR_Z - 3.3, r: 1.5 };

/** Where the teacher stands to greet, and where she stands to teach. */
export const GREET = [1.8, DOOR_Z + 0.9];
export const TEACH = [3.2, DOOR_Z - 5.5];

/**
 * The swing, and the two who play with a ball.
 *
 * Both are close beside the paved way, a little ahead of where the child
 * stops in the yard: the play is what that step is about, and it has to be
 * in front of them, not out at the two edges of what they can see.
 */
export const SWING = { x: 2.3, z: -4.7, high: 1.9, rope: 1.45, wide: 0.2, swing: 0.5, every: 2.4 };
export const BALL = { a: [-1.75, -3.75], b: [-2.1, -6.2], r: 0.13, every: 9, roll: 1.9 };

/** How long each step of the lesson lasts, in seconds, as the lesson file has it. */
const LENGTHS = [14, 16, 12, 17, 14, 12, 12];
const beats = LENGTHS.reduce((all, length) => [...all, all[all.length - 1] + length], [0]);

// Hear the lesson say when each step really begins (see lesson-seconds.js
// for why the stage is the place to listen). A step made longer than the
// number above pushes every later one back with it.
document.querySelector('#stage')?.addEventListener('lesson-step', (event) => {
  const index = event.detail?.index, at = Number(event.detail?.at);
  if (!Number.isInteger(index) || !Number.isFinite(at) || index >= beats.length) return;
  const late = at - beats[index];
  for (let i = index; i < beats.length; i += 1) beats[i] += late;
});

/** The second of the lesson at which step `n` (counted from 0) begins. */
export const beat = (n) => beats[Math.min(n, beats.length - 1)];

/** Round the corners of a path: three times over, each time cutting every corner off. */
function rounded(points) {
  let line = points;
  for (let pass = 0; pass < 3; pass += 1) {
    const next = [line[0]];
    for (let i = 0; i < line.length - 1; i += 1) {
      const [ax, az] = line[i], [bx, bz] = line[i + 1];
      next.push([ax * 0.75 + bx * 0.25, az * 0.75 + bz * 0.25], [ax * 0.25 + bx * 0.75, az * 0.25 + bz * 0.75]);
    }
    next.push(line[line.length - 1]);
    line = next;
  }
  return line;
}

/**
 * A path to walk: the corners rounded, and how far along it each point is,
 * so somebody can be put exactly `gone` metres down it. A walk is worked out
 * from the metres walked, and a path measured any other way lets feet slide.
 */
export function route(points) {
  const line = rounded(points);
  const far = [0];
  for (let i = 1; i < line.length; i += 1) far.push(far[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  return { line, far, length: far[far.length - 1] };
}

/** The point `metres` down a route, written into `out` at `which` and the place after it. */
function pointOn(path, metres, out, which) {
  const s = Math.max(0, Math.min(path.length, metres));
  let i = 1;
  while (i < path.far.length - 1 && path.far[i] < s) i += 1;
  const span = path.far[i] - path.far[i - 1] || 1;
  const k = (s - path.far[i - 1]) / span;
  out[which] = path.line[i - 1][0] + (path.line[i][0] - path.line[i - 1][0]) * k;
  out[which + 1] = path.line[i - 1][1] + (path.line[i][1] - path.line[i - 1][1]) * k;
}

/**
 * Where somebody is who has walked `gone` metres of a route, into `out`
 * (five numbers long): [x, z, the way they face]. Facing is taken a little
 * ahead and a little behind, so a body turns through a corner and does not
 * snap round it.
 */
export function along(path, gone, out) {
  pointOn(path, gone - 0.22, out, 3);
  const bx = out[3], bz = out[4];
  pointOn(path, gone + 0.22, out, 3);
  out[2] = Math.atan2(out[3] - bx, out[4] - bz);
  pointOn(path, gone, out, 0);
  return out;
}

/** A place on the mat, by its angle round the circle: 0 is the side nearest the door. */
const seat = (degrees) => {
  const a = (degrees * Math.PI) / 180;
  return [CIRCLE.x + Math.sin(a) * CIRCLE.r, CIRCLE.z + Math.cos(a) * CIRCLE.r];
};

/** In at the door and round the outside of the mat to a place on it. */
const inside = (degrees) => {
  const side = Math.sign(degrees) || 1;
  const [x, z] = seat(degrees);
  const round = Math.abs(degrees) > 100 ? [[side * 2.45, CIRCLE.z + 0.6]] : [];
  return [[side * 0.35, DOOR_Z - 0.9], [side * 1.95, DOOR_Z - 2.3], ...round, [x + side * 0.5, z + 0.15], [x, z]];
};

const PACE = 0.7;

/**
 * The children, in the school's uniform (a white shirt, and navy below).
 * `kind` is which model they are made from (people-model.js). `wear` and
 * `hold` are only for a child who has to be drawn because the model could
 * not be fetched (people-real.js): hair, a bag, and holding its straps.
 * `walks` is the way one comes to school: where from, and at what second
 * they set off (`from` is a step of the lesson and `after` the seconds into
 * it). One with no `walks` was here before the lesson began.
 *
 * The side of the mat nearest the door is left empty. That place is the
 * child's own.
 *
 * Nobody is ever half in the picture for long. The two who come in with the
 * child are already a few steps ahead when the lesson begins; the one who
 * comes while the child looks at the school comes across the grass from the
 * side; and the late one goes by in the last moments of the playground step,
 * so that he is well ahead, and seen whole, all the way up to the door.
 */
export const CHILDREN = [
  // Two friends came in at the gate with the child, and are a few steps
  // ahead on the paving as the lesson begins.
  {
    name: 'asha', kind: 'girl', height: 1.02, wear: { hair: 'plaits', backpack: '#c8437a', pocket: '#f0c85a', bottle: '#3f8f5c' }, hold: true,
    walks: [[-0.95, 8.5], [-0.95, GATE_Z], [-0.85, -3], [-0.6, -8], ...inside(-152)], from: 0, after: -15.9, seat: -152,
  },
  {
    name: 'ravi', kind: 'boy', height: 1.06, wear: { backpack: '#2f62a0', pocket: '#dfe6ee' },
    walks: [[0.95, 9.3], [0.95, GATE_Z], [0.85, -3], [0.6, -8], ...inside(152)], from: 0, after: -17.4, seat: 152,
  },
  // One comes across the grass from the right while the child is looking at
  // the school, in front of the swing and onto the paving, and is at the
  // door before them.
  {
    name: 'meena', kind: 'girl', height: 0.98, wear: { hair: 'bunches', ribbon: '#e8b830', backpack: '#d2602c', pocket: '#f3e2c0' }, hold: true,
    walks: [[9.5, -2.0], [3.4, -2.6], [1.1, -3.0], [0.8, -4.5], [0.65, -8], ...inside(95)], from: 1, after: -5.8, seat: 95,
  },
  // And one is late, and goes up the yard just ahead of the child to the
  // door, where he stops to say namaste to the teacher before he goes in. He
  // keeps to the paving: the two with the ball are on the grass just beside
  // it, and he goes past them, not through their game.
  {
    name: 'sonu', kind: 'boy', height: 1.0, wear: { backpack: '#b8323c', pocket: '#e8b830', bottle: '#2f62a0' },
    walks: [[-1.0, 7], [-0.95, GATE_Z], [-0.9, -4.5], [-0.75, -7], [-0.25, DOOR_Z + 1.05], ...inside(-95)], from: 3, after: -13.8, seat: -95,
    greets: 15.25,
  },
  // Three were early, and are on the mat already.
  { name: 'gauri', kind: 'girl', height: 0.99, wear: { hair: 'plaits', ribbon: '#2f8a4f' }, seat: 180 },
  { name: 'aman', kind: 'boy', height: 1.03, seat: 124 },
  { name: 'pinky', kind: 'girl', height: 0.95, wear: { hair: 'bunches', ribbon: '#d9362b' }, seat: -124 },
].map((child, i) => {
  const path = child.walks ? route(child.walks) : null;
  return { ...child, pace: PACE, seed: 1.7 + i * 2.39, path, place: seat(child.seat) };
});

/** The second of the lesson at which a child sets off. */
export const setsOff = (child) => beat(child.from) + child.after;

/**
 * How far a child has walked by second `t`. One who `greets` stands still
 * for a moment at that many metres along the way.
 */
const GREETING = 2.4;
export function walked(child, t) {
  const time = t - setsOff(child);
  if (time <= 0) return 0;
  if (!child.greets) return Math.min(child.path.length, time * child.pace);
  const until = child.greets / child.pace;
  if (time < until) return time * child.pace;
  if (time < until + GREETING) return child.greets;
  return Math.min(child.path.length, child.greets + (time - until - GREETING) * child.pace);
}

/** Is this child, at second `t`, standing to greet? 0 to 1: rising, held, falling. */
export function greeting(child, t) {
  if (!child.greets) return 0;
  const into = t - setsOff(child) - child.greets / child.pace;
  return Math.max(0, Math.min(1, into / 0.4, (GREETING - into) / 0.4));
}

/**
 * The teacher's way from the door to the board. She sets off as the child
 * is carried in, and walks in ahead of them.
 */
export const TEACHER = {
  height: 1.54,
  path: route([GREET, [0.75, DOOR_Z + 0.25], [1.2, DOOR_Z - 1.5], [3.3, CIRCLE.z + 0.9], [3.35, TEACH[1] + 0.9], TEACH]),
  pace: 0.72,
  /** Seconds into the classroom step before she turns to go in. */
  turns: 0.7,
};

/**
 * The sparrows: each has a few perches and goes round them for ever, staying
 * `rests` seconds on each and taking a second to fly to the next. `y` is how
 * high a perch is: the top of the wall, the roof, the ground.
 */
const WALL = 1.17, EAVE = ROOM.high - 0.1, EDGE = DOOR_Z + ROOM.veranda + 0.1;
export const SPARROWS = [
  { perches: [[2.9, WALL, GATE_Z], [4.1, WALL, GATE_Z], [3.3, 0, -1.9]], rests: 5.5 },
  { perches: [[4.3, 0, -3.1], [3.6, 0, -2.5], [4.9, 0, -3.6]], rests: 4.2 },
  { perches: [[-3.2, WALL, GATE_Z], [-4.4, WALL, GATE_Z], [-3.7, 0, -2.2]], rests: 6.4 },
  { perches: [[5.4, 0, -4.4], [6.2, 0, -3.8], [4.8, 0, -5.0]], rests: 3.6 },
  { perches: [[-4.2, 0, -3.6], [-3.4, 0, -2.9], [-4.9, 0, -4.1]], rests: 4.7 },
  { perches: [[-2.6, EAVE, EDGE], [-3.9, EAVE, EDGE], [-3.3, 0, -6.4]], rests: 7.1 },
  { perches: [[3.4, EAVE, EDGE], [4.5, EAVE, EDGE], [2.9, EAVE, EDGE]], rests: 5.2 },
];
