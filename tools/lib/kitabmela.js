/**
 * The book fair (किताब मेला) in a town school's courtyard: the place the
 * sight words lesson (tools/build/sightwords.js) and the a-and-an lesson
 * (tools/build/aan.js) are taught in.
 *
 * The child stands on the mud-plastered courtyard. Ahead, past a line of
 * flags, is the school's low compound wall with its gate, a BOOK FAIR banner
 * over the gate, and the two-floor school behind it. Book stalls stand to
 * either side under striped awnings, with racks of books beside them and
 * books laid out on a table; a bench on the left, a jute mat on the right, a
 * neem and a mango tree, and the town's houses beyond the walls.
 *
 * Both lessons share this one layout so the two read as one place; each writes
 * its own stage file because each has its own children (`wordfolk`) doing its
 * own things on its own steps.
 */

import { at } from './shelf.js';

/** Where things are that the lessons use. The child stands at 0 0 0 looking along −z. */
export const PLACE = {
  bench: { x: -2.5, z: -3.7, seat: 0.45, back: 0.86 },
  mat: { x: 1.7, z: -3.5 },
  table: { x: 0, z: -2.75, top: 0.6 },
  gate: { x: 0, z: -11.5 },
  wall: -11.5,
  school: -17.5,
};

/**
 * The props of the place, with `folk` (the `wordfolk` params) added last.
 * `need` checks a model is in the library.
 */
export function kitabmelaProps(need, folk, { table = false } = {}) {
  const FAR = { castShadow: false, contact: false };
  const { bench, mat, gate, wall, school } = PLACE;
  return [
    // The courtyard: mud plaster, a warm sandy brown, from the wall back past the child.
    {
      build: 'path', position: at(0, 0, (wall + 9) / 2), rotation: '0 90 0', contact: false, castShadow: false,
      params: { length: 40, width: 9 - wall, kerb: 0, surface: 'plaster', tint: '#d9b98a', repeat: 18 },
    },
    // The compound wall ahead with its gate, the banner over the gate, and the school behind.
    { build: 'wall', position: at(gate.x, 0, wall), params: { length: 30, height: 1.6, gate: 3.4, wall: '#efe0bd', trim: '#9b3b2a' }, contact: false },
    { model: need('realwoodgateopen'), position: at(gate.x - 1.15, 0, wall), rotation: '0 -60 0', contact: false },
    // The banners, tied on the wall's face either side of the gate.
    {
      build: 'glyph', position: at(gate.x - 3.4, 0.95, wall + 0.35), contact: false, castShadow: false,
      params: { char: 'BOOK FAIR', height: 0.62, card: '#c8202f', ink: '#fff6d8' },
    },
    { build: 'glyph', position: at(gate.x + 3.4, 0.95, wall + 0.35), contact: false, castShadow: false, params: { char: 'किताब मेला', height: 0.62, card: '#f4c430', ink: '#5a1a10' } },
    {
      build: 'building', position: at(4.5, 0, school), contact: false,
      params: { floors: 2, width: 20, depth: 8, floorHeight: 3.3, windows: 7, veranda: true, sign: 'SCHOOL', wall: '#f2deb0', trim: '#2b5d9a', roof: '#d2c9b4' },
    },
    { build: 'flagpole', position: at(-7.5, 0, wall - 2.2), contact: false },
    // Flags strung across the courtyard, high over the stalls.
    { build: 'flagline', position: at(0, 0, 0), contact: false, castShadow: false, params: { lines: '-6.5 -7.8, 6.5 -7.8', height: 4.1 } },

    // The book stalls, left and right, turned in towards the child.
    { build: 'bookstall', position: at(-5.2, 0, -5.6), rotation: '0 65 0', params: { width: 2.6, depth: 1.4, awning: '#1f6fd0', seed: 3 }, contact: false },
    { build: 'bookstall', position: at(5.2, 0, -5.6), rotation: '0 -65 0', params: { width: 2.6, depth: 1.4, awning: '#c8402f', seed: 7 }, contact: false },
    { build: 'shelf', position: at(-5.9, 0, -2.9), rotation: '0 80 0', params: { width: 1.6, height: 1.5, shelves: 4, contents: 'files', frame: '#7a5530', back: '#c9a777' }, contact: false },
    { build: 'shelf', position: at(5.9, 0, -2.9), rotation: '0 -80 0', params: { width: 1.6, height: 1.5, shelves: 4, contents: 'files', frame: '#7a5530', back: '#c9a777' }, contact: false },
    // A table of books in front of the left stall: books laid out flat, two piles.
    { model: need('realwoodtable'), position: at(-4.6, 0, -3.4), rotation: '0 70 0', scale: '0.8 1 0.8', contact: false },
    ...[[-4.75, -3.7, 10], [-4.45, -3.15, -25], [-4.85, -3.1, 40], [-4.4, -3.75, 75]].map(([x, z, turn]) => ({ model: need('realbook'), position: at(x, 0.8, z), rotation: `0 ${turn} 0`, scale: '1.4 1.4 1.4', contact: false })),
    ...[0, 1, 2, 3].map((i) => ({ model: 'realbook', position: at(-4.6, 0.8 + i * 0.04, -3.45), rotation: `0 ${15 * i} 0`, scale: '1.4 1.4 1.4', contact: false })),

    // On the courtyard: the bench on the left, a jute mat on the right.
    { model: need('realwoodbench'), position: at(bench.x, 0, bench.z), rotation: '0 25 0', contact: false },
    // The mat: a durrie, saffron with a red border, the kind a school lays out for children to sit on.
    { build: 'mats', position: at(mat.x, 0, mat.z), rotation: '0 0 0', params: { rows: 1, columns: 1, width: 1.3, depth: 0.95, mat: '#e9a93a', border: '#c4452f' }, contact: false, castShadow: false },
    ...(table ? [{ model: need('realkidstable'), position: at(PLACE.table.x, 0, PLACE.table.z - 0.2), rotation: '0 0 0', scale: '0.8 1 0.6', contact: false }] : []),

    // Trees in the courtyard's corners, behind the stalls.
    { model: need('realneem'), position: at(-9.5, 0, -8.5), rotation: '0 40 0', scale: '0.85 0.85 0.85', contact: false },
    { model: need('realmangotreedeep'), position: at(9.6, 0, -9.0), rotation: '0 160 0', scale: '0.85 0.85 0.85', contact: false },

    // Behind and beside the child: the courtyard's other walls and the town's houses over them.
    { build: 'wall', position: at(0, 0, 8.5), rotation: '0 180 0', params: { length: 30, height: 1.8, gate: 0, pillarEvery: 5, wall: '#efe0bd', trim: '#9b3b2a' }, contact: false },
    { build: 'wall', position: at(-12, 0, -1.5), rotation: '0 90 0', params: { length: 20, height: 1.8, gate: 0, pillarEvery: 5, wall: '#efe0bd', trim: '#9b3b2a' }, contact: false },
    { build: 'wall', position: at(12, 0, -1.5), rotation: '0 -90 0', params: { length: 20, height: 1.8, gate: 0, pillarEvery: 5, wall: '#efe0bd', trim: '#9b3b2a' }, contact: false },
    { model: need('realshophouse'), position: at(-17, 0, 2), rotation: '0 90 0', ...FAR },
    { model: 'realshophouse', position: at(17, 0, -4), rotation: '0 -90 0', ...FAR },
    { model: need('realbrickshop'), position: at(4, 0, 15), rotation: '0 180 0', ...FAR },
    { model: 'realshophouse', position: at(-8, 0, 15), rotation: '0 180 0', ...FAR },
    { model: need('realflatsfive'), position: at(22, 0, -30), rotation: '0 -10 0', ...FAR },

    { build: 'wordfolk', position: '0 0 0', params: folk, contact: false },
  ];
}

/** The stage: sun, sky and shadows, as the other grammar-word places have them. */
export function kitabmelaStage(id, props, comment) {
  return {
    id,
    _comment: comment,
    sky: { hdri: 'field.jpg', intensity: 0.34, turn: -116 },
    ground: { color: 'drymud_color.jpg', normal: 'drymud_normal.jpg', rough: 'drymud_rough.jpg', ao: 'drymud_ao.jpg', repeat: 50 },
    sun: {
      position: '-11.8 11.7 7', color: '#fff1da', intensity: 2.3,
      _comment: 'Low and to the child\'s left, a little behind them: the children, the stalls and the bench throw clear dark shadows to the right and away, across the courtyard.',
    },
    light: { sky: '#e2e9ee', ground: '#b0926a', intensity: 0.2 },
    fog: { color: '#d8dfe2', near: 40, far: 120 },
    shadows: true,
    shadow: { extent: 15, mapSize: 3072, centre: '0 0 -5', contactLift: 0.02 },
    start: { position: '0 1.1 0', facing: 0 },
    props,
  };
}
