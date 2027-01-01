/**
 * The same story with everything nearer together, for a headset only (khabar.js). (paas: near.)
 *
 * A lens shows less to the side than a flat screen. So in a headset both homes stand closer to each other, girl and grandmother are within about 22 degrees of the
 * middle, and the thing that is taught stands on the inner side of whoever uses it, larger. The flat screen never comes here. Places are told as the child sees
 * them: [how far to the right of the eyes, how far before them]. They change only between two steps, under the dark blink of khabar.js. Registers nothing.
 */
import { BOX, HERO, RING, SETS, SLOT, TABLE, TOP, round, slotOf } from './khabar-acts.js';
import { VIEWS } from './khabar-nazar.js';

const [CX, , CZ] = VIEWS[0].worn, P = (right, far) => [CX + right, CZ - far], on = ([x, z], y = 0) => [x, y, z], who = (right, far, yaw) => [...P(right, far), yaw], two = (y, a, b) => [a, b].map(([right, far, yaw, size]) => [CX + right, y, CZ - far, yaw, size]);
/** How far each home goes, [to the side, in depth]: the town house to the right, grandmother's to the left and a little back. The road in the valley comes up just between them. */
const TOWN = [1.3, 0], HILL = [-0.31, -0.35];
/** The red box: where the letter is posted; behind the girl in all other steps. */
const POST = P(-1.0, 2.08), BACK = P(-1.24, 2.62);
/** Step 10: the seven things in two rows, one behind the other: [which way, how far off, how high, how much larger]. */
const ROWS = RING.all.map((_, j) => ({ a: [-0.49, -0.326, -0.3, 0, 0.24, 0.326, 0.48][j], r: j % 2 ? 1.45 : 1.86, high: j % 2 ? 0.42 : 0.64, k: [1.1, 0.95, 1.0, 1.0, 1.06, 0.86, 1.04][j] }));
const people = [
  { mithi: who(-0.6, 1.78, 0.32), nani: who(0.76, 2.12, -0.32) }, { mithi: who(-0.6, 1.78, 0.32), nani: who(0.76, 2.12, -0.32) },
  { mithi: who(-0.8, 1.98, 0.4), nani: who(0.86, 2.1, -0.4) }, {}, { mithi: who(-0.84, 2.06, 0.42), nani: who(0.85, 1.86, -0.5) },
  { mithi: who(-0.94, 2.14, 0.7), nani: who(0.98, 2.24, -0.66) }, { mithi: who(-0.6, 1.78, 0.32), nani: who(0.56, 1.9, -0.28) }, { mithi: who(-0.83, 1.98, 0.62), nani: who(0.9, 2.02, -0.5) }, null,
  { mithi: round(-0.165, 2.34), nani: round(0.03, 2.44) },
];
export const PAAS = {
  town: TOWN, hill: HILL, people, middle: CX, rows: ROWS,
  walks: { talk: who(-0.86, 1.95, 0.6), talks: who(-0.52, 1.74, 0.3), listen: who(0.94, 2.1, -0.55), listens: who(0.6, 1.95, -0.3), home: people[1].mithi, post: [POST[0] + 0.62, POST[1] - 0.12, -1.16] },
  /** From hand to hand in step 2; grandmother's tea in step 7. */
  meet: [CX + 0.42, 0.86, CZ - 2.42], tea: [on(P(1.06, 1.86)), on(P(1.0, 1.74), TOP)],
  /** How large what is held or used is: telephone, receiver, mobile, newspaper, letter. */
  size: { phone: 1.7, receiver: 1.12, mobile: 1.5, paper: 0.95, letter: 1.35 },
};
const TABLES = [on(P(-0.44, 1.68)), on(P(0.44, 1.68))], NEAR = { HERO: [CX, HERO[1], HERO[2]], TABLE: TABLES, SETS: { radio: two(TOP, [-0.43, 1.94, 0.2, 1.2], [0.43, 1.94, -0.16, 1.2]), tv: two(0, [-0.49, 2.16, 0.16, 0.86], [0.49, 2.16, -0.16, 0.86]), laptop: two(TOP, [-0.43, 2.06, 0.1, 1.7], [0.43, 2.06, -0.1, 1.7]) } };
const FLAT = JSON.parse(JSON.stringify({ HERO, TABLE, SETS, BOX: BOX.at }));
/** Lays the places that everybody reads: `near` in a headset while the valley is seen (step `i` from 0), or as on the flat screen. */
export function lays(near, i) {
  const L = near ? NEAR : FLAT, put = (a, b) => { b.forEach((v, q) => { if (Array.isArray(v)) put(a[q], v); else a[q] = v; }); }; put(HERO, L.HERO); put(TABLE, L.TABLE); for (const n of Object.keys(SETS)) put(SETS[n], L.SETS[n]);
  put(BOX.at, near ? on(i < 2 ? POST : BACK) : FLAT.BOX); put(SLOT, slotOf());
}
