/**
 * What the "in, on, under" lesson's tool (tools/build/inonunder.js) and its
 * builders (inonunder.js, beside this file) must agree on: when each voice
 * says the place word, how the puppy's body bends, and where that puts his
 * mouth. Plain sums, no three.js: the tool runs in Node.
 */

export const DEG = Math.PI / 180;

/* ------------------------------------------------------------ the voice -- */

/**
 * The play is written once, in seconds of its own (`play`), and each language
 * says the place word at a different moment of its clip. Here is that moment
 * for each: the play is hurried or held back a little so that the ball is in
 * its place as the word is spoken, in all four. Numbers are seconds into the
 * step, read off the loudness of each clip (nobody has listened with a stop
 * watch; they are good to about a tenth of a second).
 *
 * Step 1 and step 5 name all three places: on, under, in.
 */
export const CUES = {
  1: { play: [2.6, 3.15, 3.85], en: [2.65, 3.15, 3.75], hi: [2.5, 3.15, 3.9], mr: [2.45, 3.05, 3.95], or: [2.75, 3.2, 4.0] },
  2: { play: [1.6], en: [1.36], hi: [1.68], mr: [2.05], or: [1.5] },
  3: { play: [1.6], en: [1.48], hi: [1.56], mr: [2.1], or: [1.62] },
  4: { play: [1.5], en: [1.4], hi: [1.5], mr: [1.7], or: [1.45] },
  5: { play: [0.4, 1.0, 1.6], en: [0.5, 0.95, 1.42], hi: [0.35, 0.82, 1.42], mr: [0.25, 0.95, 2.15], or: [0.35, 1.01, 1.6] },
};

/** Second `t` of step `step`, heard in `lang`, as a second of the play. */
export function playAt(step, lang, t) {
  const cue = CUES[step];
  if (!cue) return t;
  const heard = cue[lang] ?? cue.en, { play } = cue;
  if (t <= heard[0]) return (t * play[0]) / heard[0];
  for (let i = 1; i < heard.length; i += 1) {
    if (t < heard[i]) return play[i - 1] + ((t - heard[i - 1]) * (play[i] - play[i - 1])) / (heard[i] - heard[i - 1]);
  }
  return play[play.length - 1] + t - heard[heard.length - 1];
}

/* ------------------------------------------------------------ the puppy -- */

/**
 * The puppy in his own units: how tall he stands, where his legs are hung,
 * where his head turns on his neck, how much bigger his head is than its
 * shapes (a puppy is mostly head), and where the ball sits in his mouth,
 * from where his head turns, before the head is grown (its own radius is
 * added to `z`).
 */
export const PUP = { tall: 1.14, hip: 0.38, front: 0.19, hind: -0.2, neck: [0, 0.755, 0.29], head: 1.2, mouth: { y: -0.05, z: 0.365 } };

/** How his body is tipped, and where his hips and shoulders are, for how far he bows, sits, lies or stands on his hind legs (each 0–1). */
export function bodyPose({ bow = 0, sit = 0, lie = 0, rear = 0 }) {
  const tip = bow * 0.42 - sit * 0.62 - rear * 1.0;
  const hipY = PUP.hip - sit * 0.17 - lie * 0.27;
  const long = PUP.front - PUP.hind;
  return { tip, hipY, shoulderY: hipY - long * Math.sin(tip) };
}

/** A place on his body (his own units) once his body is tipped. */
export function onBody(pose, [x, y, z]) {
  const c = Math.cos(pose.tip), s = Math.sin(pose.tip);
  const dy = y - PUP.hip, dz = z - PUP.hind;
  return [x, pose.hipY + dy * c - dz * s, PUP.hind + dy * s + dz * c];
}

/**
 * Where the middle of a ball of radius `r` (metres) is in his mouth. He is
 * `size` metres tall and stands at `at`, turned `yaw`; `nod` and `look` are
 * his head's own turn. `rise` is what his body's tip is taken out of his
 * head by (see the builder): his head stays level as he rears.
 */
export function mouthAt(at, yaw, size, r, { nod = 0, look = 0, ...body } = {}) {
  const s = size / PUP.tall;
  const pose = bodyPose(body);
  const reach = PUP.mouth.z * PUP.head + r / s, drop = PUP.mouth.y * PUP.head;
  const n = nod * DEG, l = look * DEG, w = yaw * DEG;
  const y1 = drop * Math.cos(n) - reach * Math.sin(n), z1 = drop * Math.sin(n) + reach * Math.cos(n);
  const [, ny, nz] = onBody(pose, PUP.neck);
  const lx = z1 * Math.sin(l) * s, ly = (ny + y1) * s, lz = (nz + z1 * Math.cos(l)) * s;
  return [at[0] + lx * Math.cos(w) + lz * Math.sin(w), at[1] + ly, at[2] - lx * Math.sin(w) + lz * Math.cos(w)];
}
