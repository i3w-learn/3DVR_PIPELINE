/**
 * Where everything stands in the house by the street (app/stages/awaazghar.json),
 * the place the "Sounds around me" lesson is taught in, which sound each step
 * plays, and when.
 *
 * One file for the place (written by tools/build/soundsaround.js), what moves
 * in it (soundlife.js) and the lesson's steps (the same tool), so the three
 * cannot drift apart. Numbers only, so the browser and the tool can both read it.
 *
 * All in the place's own space: the child stands at 0 0 0 on the paved
 * verandah of a house and looks along -z, out over a low front wall to the
 * street, the open ground beyond it and a railway line far off.
 *
 *   far left:      a little shrine with a brass bell hung in front of it
 *   left:          the open kitchen counter, a pressure cooker on the stove
 *   middle, near:  a small table with a mobile phone lying on it
 *   middle, back:  two verandah posts and the beam across them, a clock on the beam
 *   right of it:   a girl and a boy, who look at each sound and clap at the end
 *   right, back:   the door in the front wall, its bell button on the post
 *   far right:     a shed with a tin roof
 *   beyond:        the street (a car), then the railway line (a train)
 */

const deg = (d) => (d * Math.PI) / 180;

/**
 * The sounds, in the order the lesson plays them. `file` is in
 * app/assets/sfx; `long` is how many seconds it lasts; `word` and `hindi` are
 * the name hung in the air.
 */
export const SOUNDS = [
  { id: 'doorbell', file: 'doorbell.mp3', long: 4.3, word: 'DOOR BELL', hindi: 'दरवाज़े की घंटी', colour: '#c2410c' },
  { id: 'cooker', file: 'cookerwhistle.mp3', long: 4.0, word: 'COOKER', hindi: 'कुकर की सीटी', colour: '#0f766e' },
  { id: 'phone', file: 'phonering.mp3', long: 3.75, word: 'PHONE', hindi: 'फ़ोन', colour: '#1d4ed8' },
  { id: 'rain', file: 'tinrain.mp3', long: 8.0, word: 'RAIN', hindi: 'बारिश', colour: '#0369a1' },
  { id: 'horn', file: 'carhorn.mp3', long: 2.0, word: 'CAR HORN', hindi: 'गाड़ी का हॉर्न', colour: '#b91c1c' },
  { id: 'bell', file: 'templebell.mp3', long: 6.0, word: 'TEMPLE BELL', hindi: 'मंदिर की घंटी', colour: '#a16207' },
  { id: 'clock', file: 'clocktick.mp3', long: 5.0, word: 'CLOCK', hindi: 'घड़ी', colour: '#6d28d9' },
  { id: 'train', file: 'trainhorn.mp3', long: 4.5, word: 'TRAIN', hindi: 'रेलगाड़ी', colour: '#be123c' },
  { id: 'knock', file: 'doorknock.mp3', long: 3.6, word: 'KNOCK', hindi: 'खट-खट', colour: '#7c2d12' },
  { id: 'clap', file: 'clapping.mp3', long: 3.4, word: 'CLAP', hindi: 'ताली', colour: '#15803d' },
];

/**
 * Two steps for each sound. On the first ("Listen! What is that sound?") the
 * voice asks, then the sound plays at `listen` seconds and the thing makes it;
 * on the second the voice names it, then at `name` seconds the sound comes
 * again with the thing making it, so the name and the sound go together. Both
 * are after the sentence: a sound over the voice loses both.
 */
export const CALL = { listen: 4.6, name: 5.2 };

/** The train: how fast it runs (metres a second), where the front of its engine is when its horn begins (x along the line), and the gap between two coaches. */
export const TRAIN_RUN = { speed: 17, atHorn: 30, gap: 0.35 };

/** Where the front of the train is along the line (x), `u` seconds after its horn began: running right to left. */
export function trainNose(u) {
  return TRAIN_RUN.atHorn - TRAIN_RUN.speed * u;
}

/** Strong and all different; none white, grey or sky blue, since they hang against the sky. */
export const TITLE_COLOUR = '#7e22ce';

/**
 * What happens on each step, in step order: `hello`, then `listen:<sound>` and
 * `name:<sound>` for each sound, then `bye`. The tool writes the same list
 * into the place.
 */
export const ACTS = ['hello', ...SOUNDS.flatMap(({ id }) => [`listen:${id}`, `name:${id}`]), 'bye'];

export function soundPlan() {
  /** The open kitchen: a counter with a two-burner stove on it, the cooker on the right burner. */
  const counter = { x: -2.3, z: -2.55, top: 0.86, long: 1.3, deep: 0.62, turn: deg(30) };
  const cooker = { x: -2.05, y: counter.top + 0.04, z: -2.7, whistle: 0.33 };

  /** The little shrine: a white niche on a plinth, turned to the child; the bell hangs from a bracket in front of it. */
  const shrine = { x: -4.0, z: -3.9, turn: deg(46), plinth: 0.75 };
  const bell = { x: shrine.x + 0.55, y: 1.95, z: shrine.z + 0.5, drop: 0.32 };

  /** The verandah's edge: two posts and a beam across, the clock on the beam's front. */
  const posts = { x: 1.05, z: -4.35, high: 2.6 };
  const clock = { x: 0, y: 2.3, z: posts.z + 0.14, r: 0.24 };

  /** A small table, the mobile lying on it. */
  const table = { x: -0.75, z: -2.05, top: 0.62 };
  const phone = { x: table.x, y: table.top, z: table.z };

  /** The two children, side by side. */
  const kids = { girl: { x: 0.62, z: -2.45, height: 1.1 }, boy: { x: 1.3, z: -2.75, height: 1.18 } };

  /** The front wall, waist high, with a door in it on the right between two tall posts. */
  const wall = { z: -5.5, high: 0.78, from: -8.5, to: 9.0 };
  const door = { x: 2.65, z: wall.z, wide: 1.0, high: 2.05, post: 0.28, top: 2.45 };
  const button = { x: door.x + door.wide / 2 + door.post / 2, y: 1.3, z: wall.z + door.post / 2 + 0.01 };

  /** The tin shed on the right: four posts, a roof of corrugated tin sloping down to the front. */
  const shed = { x: 4.3, z: -4.0, wide: 2.4, deep: 2.0, low: 2.05, high: 2.45 };

  /** The street beyond the wall, where the car drives up and stops. */
  const street = { z: -8.7, width: 5.2 };
  const car = { stop: { x: 0, z: street.z + 0.9 }, from: { x: 16, z: street.z + 0.9 } };

  /** The railway line far off across the open ground, and the train on it running right to left. */
  const rail = { z: -15.5, y: 0.24 };

  /** A name in the air, over where its sound came from: the word in solid letters, its Hindi on a card under it. */
  const sign = (x, y = 3.0, z = -3.7) => ({ stand: { x }, word: { y, z, most: 0.4, widest: 2.3 }, hindi: { y: y - 0.46, z, height: 0.32 } });
  const signs = {
    middle: sign(0, 3.15),
    doorbell: sign(2.3), knock: sign(2.3),
    cooker: sign(-1.9), phone: sign(-0.6),
    rain: sign(2.1, 3.05), horn: sign(0, 3.15),
    bell: sign(-2.6), clock: sign(0, 3.15),
    train: sign(0, 3.15), clap: sign(0.9),
  };

  return { counter, cooker, shrine, bell, posts, clock, table, phone, kids, wall, door, button, shed, street, car, rail, signs };
}
