#!/usr/bin/env node
/**
 * "On, under and in", played by a puppy with three balls on one plain page.
 *
 *   node tools/build/inonunder.js    rewrites app/stages/pilla.json
 *                                    and app/lessons/eng-lkg-in-on-under.json
 *
 * ## The one picture
 *
 * WHERE a thing is. So there is a place to put things (a toy table with
 * nothing under it, a clear tub), a thing to put (a ball), and somebody who
 * puts it there: a puppy. The place is seen being filled, and then it is held
 * still, with its word standing AT it: ON over the table's top, UNDER in the
 * space below, IN at the mouth of the tub.
 *
 * ## What the child sees, line by line
 *
 *   1 "Hello kids! … on, under and in."   he leaps up onto the stand and three
 *                                         balls bounce up after him; the three
 *                                         words pop up in a row as they are
 *                                         said, and the ball of each hops
 *   2 "The red ball is ON the table."     he catches it in his mouth, carries it
 *                                         to the table up on his hind legs and
 *                                         sets it on top; it rocks and settles
 *   3 "The blue ball is UNDER the table." it bounces in, he noses it, it rolls
 *                                         under the table and stops in the
 *                                         middle; he peeps in after it
 *   4 "The yellow ball is IN the tub."    it bounces in, he bats it up, it
 *                                         drops in; he looks in over the rim
 *   5 "On. Under. In."                    each word and its ball hop and light
 *                                         as they are said; then he does all
 *                                         three himself: ON the table, UNDER
 *                                         it, IN the tub with only his ears
 *                                         out, and up he pops
 *
 * He stands between the table and the tub, so he is by both and hides
 * neither. Every step begins and ends with him sitting in that one spot, so
 * nothing jumps from step to step and any step can be opened by itself. A
 * ball that a step does not need is over the back edge of the stand.
 *
 * The sheet's puppy hides in a box, sits on a chair and sleeps under a table.
 * The recorded voice names a red ball on a table, a blue ball under it and a
 * yellow ball in a tub, and the voice wins; so the puppy is the player, and
 * does the sheet's three himself at the end. (It was three balls standing on
 * the roof of a town house, with the town all round.)
 *
 * The drawing is in app/src/builders/inonunder.js; what it and this file must
 * agree on (when each language says the place word, where the puppy's mouth
 * is) in inonunder-plan.js beside it. Times here are seconds of the play.
 *
 * The words are the old ones, to the letter, and no clip changes.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { CUES, mouthAt } from '../../app/src/builders/inonunder-plan.js';
import { letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-lkg-in-on-under';
const STAGE = 'pilla';

const round = (v) => Math.round(v * 1000) / 1000;
const RAD = Math.PI / 180;
const HOLD = 60;

/* ------------------------------------------------------------ the place -- */

const PAGE = '#d9eef7';
const EYE = 1.25;
/** The line everything stands on, and the top of the stand. */
const Z = -2.2;
const TOP = 0.32;
const STAND = { wide: 1.86, deep: 0.86, z: Z - 0.03 };
const TABLE = { x: -0.8, wide: 1.2, deep: 0.54, height: 0.78, thick: 0.065 };
const TUB = { x: 1.04, radius: 0.37, height: 0.4 };
/** The puppy's own spot, between the two. */
const SPOT = { x: 0.235, z: Z - 0.06 };
const PUPPY = 0.76;
const R = 0.155;
const BALL = { red: '#e5322d', blue: '#2a6fe0', yellow: '#ffc914' };
const INK = { on: '#d3161c', under: '#1557d6', in: '#e27a00' };
/** The Hindi in the same ink; the orange one a little deeper, or its thin strokes are lost on the pale page. */
const PEN = { ...INK, in: '#b45a00' };

const onTop = TOP + TABLE.height;
/** Where each ball ends: its middle. */
const RED = [TABLE.x + 0.41, onTop + R, Z + 0.07];
const BLUE = [TABLE.x, TOP + R, Z + 0.02];
const YELLOW = [TUB.x + 0.03, TOP + 0.045 + R, Z + 0.06];
/** Over the back edge of the stand, out of sight. */
const BEHIND = Z - 1.3;

/* ------------------------------------------------------------ the parts -- */

const score = (list) => list.map(([t, v]) => `${round(t)} ${round(v)}`).join(', ');
const wayText = (way) => JSON.stringify(way.map((p) => Object.fromEntries(Object.entries({ ...p, at: p.at.map(round) }).map(([k, v]) => [k, typeof v === 'number' ? round(v) : v]))));

function pup(id, way, does, more = {}) {
  const params = { size: PUPPY, ballRadius: R, way: wayText(way), ...more };
  for (const [name, list] of Object.entries(does)) params[name] = score(list);
  return { id, build: 'inonpup', contact: false, params, position: '0 0 0' };
}
const ball = (id, color, way) => ({ id, build: 'inonball', contact: false, params: { radius: R, color: BALL[color], way: wayText(way) }, position: '0 0 0' });

/** A place he is at: on the stand unless `y` says otherwise. */
const p = (t, x, z, yaw, more = {}) => ({ t, at: [x, TOP + (more.up ?? 0), z], yaw, ...(more.arc ? { arc: more.arc } : {}), ...(more.stop ? { stop: true } : {}), ...(more.size ? { size: more.size } : {}) });
/** A ball's place: its middle, `up` over the stand. */
const b = (t, x, z, more = {}) => ({ t, at: [x, more.y ?? TOP + R, z], ...(more.arc ? { arc: more.arc } : {}), ...(more.roll !== undefined ? { roll: more.roll } : {}), ...(more.pitch !== undefined ? { pitch: more.pitch } : {}), ...(more.squash ? { squash: more.squash } : {}) });
const still = (spot, roll = 0) => [{ t: 0, at: spot, roll }];
/** Degrees a ball turns rolling `dx` metres. */
const rolled = (dx) => -dx / R / RAD;

/** A ball that lands at second `t`, hops where it lies and settles. */
const hops = (spot, t, high = 0.14, roll = 0) => [
  { t: 0, at: spot, roll }, { t: t - 0.06, at: spot, roll, squash: 0.86 }, { t: t + 0.02, at: spot, roll, arc: high },
  { t: t + 0.42, at: spot, roll, squash: 0.88 }, { t: t + 0.52, at: spot, roll, squash: 1, arc: high * 0.25 }, { t: t + 0.72, at: spot, roll, squash: 1 },
];

/** How far in front of him the middle of a ball at his mouth is. */
const reachOf = (pose) => mouthAt([0, 0, 0], 0, PUPPY, R, pose);

/* ------------------------------------------------------------ the words -- */

const font = await loadFont();
const wide = (word) => 1 / letterHeight(font, word, Infinity, 1);
const HEIGHT = { on: 0.27, under: 0.205, in: 0.27, row: 0.2 };
const WORD = { on: 'ON', under: 'UNDER', in: 'IN' };
const HINDI = { on: 'ऊपर', under: 'नीचे', in: 'अंदर' };
const PLACE = {
  on: { x: TABLE.x - 0.25, y: onTop + 0.235, z: Z + 0.02 },
  // It hangs in front of the legs, nearer the child, so it is brought in a little: seen from the child's seat its middle is over the ball.
  under: { x: round((TABLE.x * (-Z - TABLE.deep / 2 - 0.06)) / -Z - 0.03), y: onTop - TABLE.thick - 0.255, z: Z + TABLE.deep / 2 + 0.06 },
  in: { x: TUB.x, y: TOP + TUB.height + 0.33, z: Z },
};
/** Where each word's Hindi is from the word's foot: straight under it, but under the table it stands beside the ball. */
const CARD = { on: { hindiX: 0, hindiY: -0.245 }, under: { hindiX: -0.32, hindiY: -0.29 }, in: { hindiX: 0, hindiY: -0.245 } };

function word(id, key, more = {}) {
  const { x, y, z } = PLACE[key];
  return {
    id, build: 'inonword', contact: false, castShadow: false,
    params: { char: WORD[key], height: HEIGHT[key], color: INK[key], hindi: HINDI[key], pen: PEN[key], hindiHeight: 0.26, ...CARD[key], ...more },
    position: at(x, y, z),
  };
}

const GLOW = {
  top: { at: [TABLE.x, onTop, Z], params: { kind: 'top', wide: TABLE.wide, deep: TABLE.deep, high: 0.42 } },
  under: { at: [TABLE.x, TOP, Z], params: { kind: 'under', wide: TABLE.wide - 0.1, deep: TABLE.deep - 0.1, high: TABLE.height - TABLE.thick } },
  tub: { at: [TUB.x, TOP, Z], params: { kind: 'tub', wide: TUB.radius * 2, deep: TUB.radius * 2, high: TUB.height } },
};
const glow = (id, key, shine) => ({ id, build: 'inonglow', contact: false, castShadow: false, params: { ...GLOW[key].params, shine: score(shine) }, position: at(...GLOW[key].at) });
/** Light that comes up as the word is said, and stays, softer. */
const lit = (t) => [[t - 0.15, 0], [t + 0.15, 1], [t + 2.6, 1], [t + 3.6, 0.55]];
/** Light for as long as a word takes. */
const flash = (t) => [[t - 0.08, 0], [t + 0.1, 1], [t + 0.75, 1], [t + 1.3, 0]];

/* ---------------------------------------------------------------- steps -- */

const SAY = {
  hello: { en: 'Hello kids! Today we will learn on, under and in.', hi: 'नमस्ते बच्चो! आज हम ऊपर, नीचे और अंदर सीखेंगे।' },
  on: { en: 'The red ball is ON the table.', hi: 'लाल गेंद मेज़ के ऊपर है।' },
  under: { en: 'The blue ball is UNDER the table.', hi: 'नीली गेंद मेज़ के नीचे है।' },
  in: { en: 'The yellow ball is IN the tub.', hi: 'पीली गेंद टब के अंदर है।' },
  bye: { en: 'On. Under. In.', hi: 'ऊपर, नीचे, अंदर।' },
};
/** No step is shorter than it was; the last is longer, for the puppy's own turn. */
const LENGTH = { hello: 7000, one: 7000, bye: 12500 };

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const tables = await loadTables();
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];
const put = (...made) => { objects.push(...made); return made.map((one) => one.id); };

/** Sitting in his own spot, facing the child: how every step begins and ends. */
const HAPPY = { nod: 6, tail: 55, wag: 0.8 };

/** Where he sits behind his three balls, and where they lie, for the first step and the start of the second. */
const BACK = Z - 0.36;
const LANDS = { red: SPOT.x - 0.36, blue: SPOT.x, yellow: SPOT.x + 0.36 };

/* The balls once they are in their places, for the steps after. */
const [redThere] = put(ball('redThere', 'red', still(RED, 30)));
const [blueThere] = put(ball('blueThere', 'blue', still(BLUE, 40)));

/* 1. Hello: up he leaps, and three balls after him; on, under and in. */
{
  const [on, under, inside] = CUES[1].play;
  const FRONT = Z + 0.26;
  const back = BACK;
  const lands = LANDS;
  const way = [
    p(0, SPOT.x, Z - 0.98, 0, { up: -0.12, arc: 0.24 }), p(0.4, SPOT.x, Z - 0.66, 0), p(0.95, SPOT.x, back, 0, { stop: true }),
    p(1.15, SPOT.x, back, 0, { arc: 0.12 }), p(1.5, SPOT.x, back, 0), p(HOLD, SPOT.x, back, 0),
  ];
  const comes = (color, late, side, say) => {
    const x = lands[color];
    const path = [
      b(0, x + side, BEHIND, { y: TOP - 0.3, pitch: 0 }), b(0.35 + late, x + side, BEHIND, { y: TOP - 0.3, arc: 0.55, pitch: 0 }),
      b(0.8 + late, x + side * 0.6, Z - 0.6, { arc: 0.3, squash: 0.86, pitch: 200 }), b(1.2 + late, x + side * 0.2, Z - 0.02, { arc: 0.16, squash: 0.88, pitch: 420 }),
      b(1.5 + late, x, FRONT, { squash: 0.94, pitch: 520 }), b(1.65 + late, x, FRONT, { squash: 1, pitch: 540 }),
      b(say, x, FRONT, { arc: 0.17, pitch: 540 }), b(say + 0.42, x, FRONT, { squash: 0.88, pitch: 540 }), b(say + 0.55, x, FRONT, { squash: 1, pitch: 540 }),
    ];
    return ball(`${color}Comes`, color, path);
  };
  const red = comes('red', 0, -0.05, on);
  const blue = comes('blue', 0.22, 0.42, under);
  const yellow = comes('yellow', 0.42, 0.1, inside);
  const hello = pup('pup1', way, {
    walk: [[0.3, 0], [0.45, 1], [0.8, 1], [0.95, 0]],
    sit: [[1.6, 0], [2.0, 1]],
    tilt: [[4.8, 0], [5.2, 12], [6.4, 12], [7, 0]],
    nod: [[0, -6], [1.0, 8], [2.4, 4], [on, 20], [inside + 0.6, 20], [inside + 1.0, HAPPY.nod]],
    look: [[on - 0.2, 0], [on, -24], [under - 0.1, -24], [under + 0.05, 0], [inside - 0.1, 0], [inside + 0.05, 24], [inside + 0.7, 24], [inside + 1.1, 0]],
    jaw: [[0, 16]],
    ears: [[0, 0.3], [1.6, 0.2], [on, 0.6], [5, 0.2]],
    tail: [[0, HAPPY.tail]], wag: [[0, 0.6], [1.5, 1]], brow: [[0, 0.8]],
  }, { ballColor: BALL.red });
  // The three words in a row over everything, each as it is said.
  const gap = 0.16;
  const widths = ['on', 'under', 'in'].map((k) => wide(WORD[k]) * HEIGHT.row);
  let left = -(widths[0] + widths[1] + widths[2] + gap * 2) / 2;
  const row = ['on', 'under', 'in'].map((k, i) => {
    const x = left + widths[i] / 2;
    left += widths[i] + gap;
    return { id: `row${i + 1}`, build: 'inonword', contact: false, castShadow: false, params: { char: WORD[k], height: HEIGHT.row, color: INK[k], hindi: HINDI[k], pen: PEN[k], hindiHeight: 0.24, hindiX: 0, hindiY: k === 'under' ? -0.28 : -0.225, from: CUES[1].play[i] - 0.05 }, position: at(x, 1.7, Z - 0.1) };
  });
  const lights = [glow('light1a', 'top', flash(on)), glow('light1b', 'under', flash(under)), glow('light1c', 'tub', flash(inside))];
  step(SAY.hello, LENGTH.hello, { show: put(hello, red, blue, yellow, ...row, ...lights) });
}

/* 2. ON: he trots to the table with the red ball, stands up and sets it on top. */
{
  const [said] = CUES[2].play;
  const pose = { rear: 1, nod: -14 };
  const reach = reachOf(pose);
  const drops = RED[0] + 0.05;
  const x = drops + reach[2];
  const lets = said - 0.13;
  const hop = Math.max(0.02, RED[1] + 0.035 - (TOP + reach[1]));
  // The red ball hops up off the stand and he catches it in his mouth.
  const CATCH = 0.34;
  const caught = mouthAt([SPOT.x, TOP, BACK], 0, PUPPY, R, { nod: 4 });
  // He is up on his hind legs before he is at the table, so the ball comes in over its edge and not under it.
  const clear = TABLE.x + TABLE.wide / 2 + R + 0.05 + reach[2];
  const way = [
    p(0, SPOT.x, BACK, 0), p(CATCH, SPOT.x, BACK, 0, { stop: true }), p(0.92, clear, Z - 0.02, -90), p(1.05, clear - 0.04, Z, -90),
    p(lets - 0.05, x, Z, -90, { up: hop, stop: true }), p(lets + 0.05, x, Z, -90, { up: hop }), p(lets + 0.3, x + 0.06, Z, -90), p(lets + 0.6, x + 0.17, Z, -90, { stop: true }),
    p(3.9, x + 0.17, Z, -90), p(4.5, SPOT.x, SPOT.z, 0, { stop: true }), p(HOLD, SPOT.x, SPOT.z, 0),
  ];
  const sets = pup('pup2', way, {
    walk: [[CATCH, 0], [CATCH + 0.12, 0.8], [1.2, 0.5], [1.35, 0], [3.95, 0], [4.05, 0.8], [4.4, 0.8], [4.55, 0]],
    rear: [[CATCH, 0], [0.8, 1], [3.6, 0.92], [4.0, 0]],
    paws: [[CATCH, 0], [0.8, 50], [lets, 70], [lets + 0.3, 118], [3.6, 118], [4.0, 0]],
    sit: [[0, 1], [0.24, 0], [4.6, 0], [5.0, 1]],
    nod: [[0, 22], [CATCH, 4], [0.75, -26], [1.1, -26], [lets, pose.nod], [lets + 0.2, 2], [3.7, 2], [4.4, HAPPY.nod]],
    look: [[0, 0], [2.3, 0], [2.7, 62], [3.6, 62], [4.1, 0], [5.1, 0], [5.5, -26], [6.3, -26], [6.7, 0]],
    jaw: [[0, 16], [CATCH - 0.1, 40], [CATCH, 26], [lets - 0.08, 26], [lets, 42], [lets + 0.35, 14]],
    ears: [[0, 0.2], [said, 0.7], [3, 0.3]],
    tail: [[0, 50]], wag: [[0, 0.5], [said, 1]], brow: [[0, 0.8]],
    hold: [[CATCH - 0.02, 0], [CATCH, 1], [lets - 0.01, 1], [lets, 0]],
  }, { ballColor: BALL.red });
  const from = [drops, RED[1] + 0.035, Z];
  const red = ball('redSet', 'red', [
    { t: 0, at: [LANDS.red, TOP + R, Z + 0.26], pitch: 540, size: 1, arc: 0.22 }, { t: CATCH - 0.01, at: caught, pitch: 600, size: 1 }, { t: CATCH, at: caught, size: 0.001 }, { t: CATCH + 0.02, at: from, pitch: 0, size: 0.001 }, { t: lets - 0.005, at: from, size: 0.001 }, { t: lets, at: from, size: 1, roll: -12 },
    { t: said, at: [drops - 0.005, RED[1], Z + 0.01], size: 1, roll: -8, squash: 0.92 },
    { t: said + 0.45, at: [RED[0] - 0.05, RED[1], RED[2]], roll: 38, squash: 1 }, { t: said + 0.95, at: [RED[0] + 0.022, RED[1], RED[2]], roll: 24 },
    { t: said + 1.35, at: [RED[0] - 0.008, RED[1], RED[2]], roll: 33 }, { t: said + 1.65, at: RED, roll: 30 },
  ]);
  // The other two hop away over the back of the stand: their turn comes.
  const off = (id, color, late) => ball(id, color, [
    b(0, LANDS[color], Z + 0.26, { pitch: 540 }), b(0.05 + late, LANDS[color], Z + 0.26, { pitch: 540, arc: 0.3 }), b(0.4 + late, LANDS[color] + 0.2, Z - 0.5, { pitch: 340, arc: 0.3, squash: 0.9 }),
    b(0.75 + late, LANDS[color] + 0.3, BEHIND, { y: TOP - 0.35, pitch: 100, squash: 1 }), { ...b(0.8 + late, LANDS[color] + 0.3, BEHIND, { y: TOP - 0.35 }), size: 0.001 },
  ]);
  step(SAY.on, LENGTH.one, { show: put(sets, red, off('blueOff', 'blue', 0.1), off('yellowOff', 'yellow', 0), word('wordOn', 'on', { from: said, says: `${said + 0.05}` }), glow('light2', 'top', lit(said))) });
}

/* 3. UNDER: the blue ball bounces in; he noses it and it rolls under the table and stops in the middle. */
{
  const [said] = CUES[3].play;
  const pose = { bow: 0.75, nod: 26 };
  const ahead = reachOf(pose)[2] - 0.02;
  const meets = TABLE.x + TABLE.wide / 2 + 0.13;
  const PUSH = 0.86;
  const x0 = meets + ahead;
  const PEEP = x0 - 0.12;
  const way = [
    p(0, SPOT.x, SPOT.z, 0), p(0.6, x0 + 0.05, Z, -90, { stop: true }), p(PUSH - 0.08, x0 + 0.05, Z, -90), p(PUSH + 0.12, x0 - 0.05, Z, -90, { stop: true }),
    p(1.5, x0 - 0.05, Z, -90), p(1.9, PEEP, Z + 0.03, -90, { stop: true }), p(4.6, PEEP, Z + 0.03, -90), p(5.2, SPOT.x, SPOT.z, 0, { stop: true }), p(HOLD, SPOT.x, SPOT.z, 0),
  ];
  const noses = pup('pup3', way, {
    walk: [[0.05, 0], [0.2, 0.8], [0.5, 0.8], [0.65, 0], [4.65, 0], [4.8, 0.8], [5.1, 0.8], [5.25, 0]],
    sit: [[0, 1], [0.25, 0], [5.3, 0], [5.7, 1]],
    bow: [[0.4, 0], [PUSH - 0.05, pose.bow], [said - 0.1, 0.7], [said + 0.3, 1], [4.4, 1], [4.8, 0]],
    nod: [[0, HAPPY.nod], [0.5, 30], [PUSH - 0.06, 34], [PUSH + 0.08, 14], [said, 10], [said + 0.3, 20], [2.8, 20], [3.1, 12], [4.5, 12], [5.2, HAPPY.nod]],
    look: [[0, 0], [2.7, 0], [3.1, 58], [4.4, 58], [4.9, 0], [5.8, 0], [6.1, -26], [6.6, -26], [7, 0]],
    tilt: [[said + 0.2, 0], [said + 0.6, 10], [2.7, 10], [3.1, -8], [4.4, -8], [4.8, 0]],
    jaw: [[0, 14], [0.5, 4], [PUSH + 0.1, 4], [said, 16]],
    ears: [[0, 0.2], [said, 0.8], [3, 0.4]],
    tail: [[0, 55], [said, 78], [4.6, 78], [5.2, 55]], wag: [[0, 0.5], [said, 1]], brow: [[0, 0.8]],
  });
  const r = rolled(BLUE[0] - meets);
  const blue = ball('blueRolls', 'blue', [
    b(0, meets + 0.16, BEHIND + 0.3, { y: TOP + 0.02, arc: 0.26, roll: 0 }), b(0.34, meets + 0.07, Z - 0.42, { arc: 0.12, squash: 0.86 }), b(0.62, meets, Z, { squash: 0.94 }), b(0.72, meets, Z, { squash: 1, roll: 0 }), b(PUSH, meets, Z, { roll: 0 }),
    { t: PUSH + 0.3, at: [meets + (BLUE[0] - meets) * 0.58, BLUE[1], Z], roll: r * 0.58 }, { t: said, at: [BLUE[0] - 0.02, BLUE[1], BLUE[2]], roll: r + 8.8 },
    { t: said + 0.35, at: [BLUE[0] + 0.008, BLUE[1], BLUE[2]], roll: r - 3.5 }, { t: said + 0.7, at: BLUE, roll: r },
  ]);
  // It is left turned as the next steps find it.
  objects.find((o) => o.id === blueThere).params.way = wayText(still(BLUE, r));
  step(SAY.under, LENGTH.one, { show: [redThere, ...put(noses, blue, word('wordUnder', 'under', { from: said, says: `${said + 0.05}` }), glow('light3', 'under', lit(said)))] });
}

/* 4. IN: the yellow ball bounces in; he bats it up and it drops into the tub. */
{
  const [said] = CUES[4].play;
  const ahead = reachOf({ nod: 20 })[2];
  const meets = TUB.x - TUB.radius - R - 0.06;
  const x0 = meets - ahead - 0.02;
  const HIT = 0.88;
  const LOOK = TUB.x - TUB.radius - 0.42;
  const way = [
    p(0, SPOT.x, SPOT.z, 0), p(0.55, x0, Z, 90, { stop: true }), p(HIT - 0.12, x0, Z, 90), p(HIT + 0.05, x0 + 0.05, Z, 90, { up: 0.03 }), p(HIT + 0.3, x0 + 0.02, Z, 90, { stop: true }),
    p(1.9, x0 + 0.02, Z, 90), p(2.4, LOOK, Z + 0.04, 90, { stop: true }), p(4.7, LOOK, Z + 0.04, 90), p(5.3, SPOT.x, SPOT.z, 0, { stop: true }), p(HOLD, SPOT.x, SPOT.z, 0),
  ];
  const bats = pup('pup4', way, {
    walk: [[0.05, 0], [0.2, 0.8], [0.45, 0.8], [0.6, 0], [1.95, 0], [2.05, 0.6], [2.3, 0.6], [2.4, 0], [4.75, 0], [4.9, 0.8], [5.2, 0.8], [5.35, 0]],
    sit: [[0, 1], [0.25, 0], [5.4, 0], [5.8, 1]],
    paw: [[0.6, 0], [HIT - 0.14, -20], [HIT + 0.06, 95], [HIT + 0.3, 60], [HIT + 0.6, 0]],
    rear: [[HIT - 0.12, 0], [HIT + 0.08, 0.3], [HIT + 0.5, 0], [2.2, 0], [2.6, 0.62], [4.5, 0.62], [4.8, 0]],
    paws: [[2.2, 0], [2.6, 88], [4.5, 88], [4.8, 0]],
    nod: [[0, HAPPY.nod], [0.5, 26], [HIT - 0.1, 30], [HIT + 0.1, -8], [said - 0.1, -10], [said + 0.1, 14], [2.6, 34], [3.4, 34], [3.8, 14], [4.6, 14], [5.3, HAPPY.nod]],
    look: [[0, 0], [3.4, 0], [3.8, -58], [4.6, -58], [5.1, 0], [5.9, 0], [6.2, 26], [6.6, 26], [7, 0]],
    jaw: [[0, 14], [0.5, 6], [HIT + 0.1, 16]],
    ears: [[0, 0.2], [HIT, 0.8], [3, 0.4]],
    tail: [[0, 55], [HIT, 70]], wag: [[0, 0.5], [said, 1]], brow: [[0, 0.8]],
  });
  const OVER = HIT + 0.02;
  const yellow = ball('yellowIn', 'yellow', [
    b(0, meets - 0.12, BEHIND + 0.3, { y: TOP + 0.02, arc: 0.26, roll: 0 }), b(0.34, meets - 0.05, Z - 0.4, { arc: 0.12, squash: 0.86 }), b(0.62, meets, Z + 0.04, { squash: 0.94 }), b(0.72, meets, Z + 0.04, { squash: 1, roll: 0 }), b(OVER - 0.02, meets, Z + 0.04, { squash: 0.9, roll: 0 }),
    { t: OVER, at: [meets, TOP + R, Z + 0.04], roll: 0, squash: 1, arc: 0.74 },
    { t: said, at: [YELLOW[0] - 0.02, YELLOW[1], YELLOW[2]], roll: -260, squash: 0.84, arc: 0.13 }, { t: said + 0.34, at: [YELLOW[0] + 0.03, YELLOW[1], YELLOW[2]], roll: -300, squash: 0.92, arc: 0.03 },
    { t: said + 0.56, at: [YELLOW[0] + 0.02, YELLOW[1], YELLOW[2]], roll: -312, squash: 1 }, { t: said + 1.0, at: [YELLOW[0] - 0.006, YELLOW[1], YELLOW[2]], roll: -300 }, { t: said + 1.4, at: YELLOW, roll: -304 },
  ]);
  step(SAY.in, LENGTH.one, { show: [redThere, blueThere, ...put(bats, yellow, word('wordIn', 'in', { from: said, says: `${said + 0.05}` }), glow('light4', 'tub', lit(said)))] });
}

/* 5. On. Under. In: each as it is said; then the puppy himself, on, under and in. */
{
  const [on, under, inside] = CUES[5].play;
  const [ON, UNDER, IN] = [3.55, 6.1, 9.0];
  const back = Z - 0.62;
  const seat = [TABLE.x + 0.28, Z - 0.14];
  const den = [TABLE.x + 0.39, Z - 0.16];
  const tub = [TUB.x - 0.1, Z - 0.1];
  const way = [
    p(0, SPOT.x, SPOT.z, 0), p(2.35, SPOT.x, SPOT.z, 0),
    p(2.6, SPOT.x, SPOT.z - 0.2, -150), p(3.0, seat[0] + 0.05, back, -90), p(3.1, seat[0], back, 0, { arc: 0.3 }),
    p(ON, seat[0], seat[1], 0, { up: TABLE.height, stop: true }), p(4.1, seat[0], seat[1], 0, { up: TABLE.height, arc: 0.07 }), p(4.4, seat[0], seat[1], 0, { up: TABLE.height }), p(4.9, seat[0], seat[1], 0, { up: TABLE.height, arc: 0.16 }),
    p(5.3, den[0], back - 0.04, 0, { stop: true }), p(5.45, den[0], back, 0), p(UNDER, den[0], den[1], 0, { stop: true }), p(7.3, den[0], den[1], 0),
    p(7.7, den[0] + 0.05, back, 30), p(8.3, tub[0] - 0.05, back, 60), p(8.45, tub[0], back, 0, { arc: 0.42 }),
    p(IN, tub[0], tub[1], 0, { up: 0.045, stop: true }), p(HOLD, tub[0], tub[1], 0, { up: 0.045 }),
  ];
  const POPS = IN + 1.0;
  const plays = pup('pup5', way, {
    walk: [[2.35, 0], [2.5, 1], [2.9, 1], [3.05, 0], [5.4, 0], [5.5, 0.7], [5.95, 0.7], [UNDER, 0], [7.3, 0], [7.45, 1], [8.3, 1], [8.45, 0]],
    sit: [[0, 1], [2.25, 1], [2.45, 0], [ON - 0.05, 0], [ON + 0.25, 1], [4.7, 1], [4.9, 0], [IN - 0.1, 0], [IN, 1]],
    bow: [[5.4, 0], [5.8, 0.8], [UNDER, 1], [7.2, 1], [7.5, 0]],
    lie: [[5.4, 0], [5.8, 0.75], [UNDER, 1], [7.2, 1], [7.6, 0], [IN - 0.1, 0], [IN + 0.05, 1], [POPS, 1], [POPS + 0.2, 0]],
    nod: [[0, HAPPY.nod], [on, 14], [2.2, 14], [2.6, 0], [ON + 0.2, 10], [5.4, 14], [UNDER, -2], [7.2, -2], [7.6, 0], [IN - 0.1, 0], [IN + 0.08, 38], [POPS, 38], [POPS + 0.2, 4]],
    look: [[0, 0], [on - 0.1, -30], [under + 0.3, -30], [inside, 34], [inside + 0.5, 34], [2.3, 0]],
    tilt: [[ON + 0.3, 0], [ON + 0.7, 10], [4.6, 10], [4.9, 0], [UNDER, 0], [UNDER + 0.4, -10], [7.1, -10], [7.4, 0], [POPS + 0.3, 0], [POPS + 0.7, 10]],
    jaw: [[0, 14], [IN, 14], [IN + 0.1, 0], [POPS, 0], [POPS + 0.2, 22]],
    ears: [[0, 0.3], [IN, 0.5], [IN + 0.1, 1], [POPS, 1], [POPS + 0.4, 0.4]],
    tail: [[0, 60]], wag: [[0, 1]], brow: [[0, 0.8]],
  });
  const roll = JSON.parse(objects.find((o) => o.id === blueThere).params.way)[0].roll;
  const red = ball('redHops', 'red', hops(RED, on, 0.14, 30));
  // It moves over a little for him as he crawls in beside it, and is still under the table.
  const room = [BLUE[0] - 0.07, BLUE[1], BLUE[2]];
  const blue = ball('blueHops', 'blue', [...hops(BLUE, under, 0.09, roll), { t: UNDER - 0.35, at: BLUE, roll }, { t: UNDER + 0.1, at: room, roll: roll + rolled(-0.07) }]);
  const yellow = ball('yellowHops', 'yellow', hops(YELLOW, inside, 0.16, -304));
  const says = (t, more) => `${t}, ${more + 0.05}`;
  const shine = (t, more) => [...flash(t), [more - 0.1, 0], [more + 0.1, 1], [more + 1.2, 1], [more + 1.7, 0]];
  step(SAY.bye, LENGTH.bye, { show: put(
    plays, red, blue, yellow,
    word('byeOn', 'on', { says: says(on, ON) }), word('byeUnder', 'under', { says: says(under, UNDER) }),
    // He comes up under IN, and up it goes over his head.
    word('byeIn', 'in', { says: says(inside, IN), lift: score([[IN - 0.6, 0], [IN - 0.25, 0.44]]) }),
    glow('light5a', 'top', shine(on, ON)), glow('light5b', 'under', shine(under, UNDER)), glow('light5c', 'tub', shine(inside, IN)),
  ) });
}

/* ---------------------------------------------------------------- stage -- */

const stage = {
  id: STAGE,
  _comment:
    'The place of "on, under and in": one plain pale page with a low round stand close to the child and a white round of light behind it. On the stand a toy table with nothing under it, and a clear tub. Nothing else is here: the puppy, the balls and the words are the lesson\'s. ' +
    'Drawn by app/src/builders/studio.js and inonunder.js. The child sits at 0 0 0 and looks along -z. WRITTEN BY tools/build/inonunder.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.5 },
  sun: { position: '-1.4 9 4', color: '#fff8ec', intensity: 0.95, _comment: 'High, and a little in front: it lights every face, and a ball on the table throws its shadow on the table.' },
  light: { sky: '#ffffff', ground: '#f7ead4', intensity: 0.6, _comment: 'Plenty of soft light from all round, so the space under the table is shaded and never dark.' },
  shadows: true,
  shadow: { extent: 5, mapSize: 2048, centre: at(0, 0, Z), contact: 0.3, contactLift: 0.012, _comment: 'Everything stands within two metres of one spot, so the shadow picture is stretched over a small box and its edges are clean.' },
  start: { position: at(0, EYE, 0), facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#5a7f92', strength: 0.22 } },
    { build: 'inonstand', position: at(0, 0, STAND.z), contact: false, castShadow: false, params: { wide: STAND.wide, deep: STAND.deep, height: TOP, round: 2.55, roundY: 1.2 } },
    { build: 'inontable', position: at(TABLE.x, TOP, Z), contact: false, params: { wide: TABLE.wide, deep: TABLE.deep, height: TABLE.height, thick: TABLE.thick } },
    { build: 'inontub', position: at(TUB.x, TOP, Z), contact: false, params: { radius: TUB.radius, height: TUB.height } },
  ],
};

/* --------------------------------------------------------------- lesson -- */

const lesson = {
  id: old.id,
  // No ring is drawn round anything: the word at its place, and soft light on it, do the pointing.
  template: 'identify',
  stage: STAGE,
  notes:
    'On, under and in, played by a puppy on one plain page: a toy table, a clear tub and three balls. "Hello kids!": he leaps up onto the stand with three balls bouncing after him, and the three words pop up as they are said. ' +
    'He sets the red ball ON the table, noses the blue ball UNDER it, bats the yellow ball IN the tub, each as its line says it, and the balls stay. Each word stands at its place in the colour of its ball, and the place glows softly. ' +
    'At the end each word and its ball hop as they are said, and then the puppy does all three himself. The sheet\'s puppy (in, on, under) is the player because the recorded lines name balls. ' +
    'The four languages say the place word at different moments; CUES in app/src/builders/inonunder-plan.js holds them. The sentences are the ones the lesson always had, so its clips are unchanged. ' +
    'Place, words and parts all come from tools/build/inonunder.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps: ${steps.map((s) => s.duration).join(' ')}`);
