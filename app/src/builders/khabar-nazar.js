/**
 * From where the child sees each step of "How we send news and talk" (khabar.js), and at which hour. (nazar: look.) Registers nothing.
 *
 * `flat`, `worn`: where the child's eyes are on a flat screen and in a headset (there all stands nearer together: khabar-paas.js), [x, height, z] in metres; `hour(t, W)`: one of HOURS or two of them blended
 * (`W(name)`: when a word is said); `word`, `cards`: where they stand before the child: [x, top or middle, z, how wide, how large].
 */
import { smooth } from './khabar-stuff.js';

/** How long the postman is on his way in step 2: from `postman` + 0.1 on. */
export const RIDE = 7.0;
const ONE = { flat: [0.03, 0.88, 0], worn: [0.6, 1.05, 0.15], hour: () => 'morning' };
/** The terrace of grandmother, seen towards the valley and the town: here they meet, and here all seven things stand. `turn`: how far the child is turned to the left. */
export const MEET = { flat: [3.0, 0.95, 1.0], worn: [3.05, 1.08, 1.1], turn: -0.52, near: [-0.225, 0.06, -0.39] };
export const VIEWS = [
  { ...ONE },
  { ...ONE, hour: (t, W) => { const k = (t - W('postman') - 0.1) / RIDE; return k < 0.16 ? 'morning' : k < 0.3 ? ['morning', 'gold', smooth((k - 0.16) / 0.14)] : k < 0.44 ? ['gold', 'night', smooth((k - 0.3) / 0.14)] : k < 0.66 ? 'night' : ['night', 'morning', smooth((k - 0.66) / 0.2)]; } },
  { ...ONE, hour: () => 'day' }, { ...ONE, hour: () => ['day', 'gold', 0.6] }, { ...ONE, hour: () => 'gold' }, { ...ONE, hour: () => 'lamps' }, { ...ONE }, { ...ONE, hour: () => 'day' },
  /* they meet: the view goes slowly nearer once they hold each other */ { ...MEET, hour: () => 'warm', closer: (t) => smooth((t - 6.6) / 3.4) }, { ...MEET, hour: () => ['warm', 'lamps', 0.72] },
];
