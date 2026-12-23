#!/usr/bin/env node
/**
 * Lay out the "people who help us" lesson: each helper doing their work, on a
 * small patch of their own colour on a plain page.
 *
 *   node tools/build/helperfigures.js   first, once: the five figures that can lift an arm
 *   node tools/build/helpers.js         rewrites app/lessons/evs-lkg-community-helpers.json
 *                                       and app/stages/helperstudio.json
 *
 * ## What was wrong
 *
 * Each helper stood in front of a square of wall that ended in mid air, with
 * half of their name over the wall and half over the page, in thick letters
 * seen from the side. And none of them did anything: the doctor wore a mask
 * over her face and her skin came through her trousers; the police officer's
 * arms hung at his sides while a car stopped by itself; the firefighter's
 * water was a string of blue balls and his hose a yellow stick; the postman
 * looked at the sky while a letter as big as the door flew past him; the wheat
 * grew up over the farmer's tractor. "Thank you" was the same row of six
 * people as "hello".
 *
 * ## What it is now
 *
 * One page of pale sky (app/stages/helperstudio.json) and on it, for each
 * helper, a round patch of ground in that helper's own colour with one small
 * scene on it. Nothing is cut off: there are no walls. The helper is nearly
 * half the height of the picture and DOES the thing the voice says:
 *
 *   doctor       in a white coat with a stethoscope: she lays her hand on the
 *                forehead of a boy ill in bed, and he jumps down, well
 *   teacher      in a saree, with a pointer: she puts its tip on A, then B,
 *                then C as each is written on the board, and two pupils look on
 *   police       he holds his hand up flat, the car stops at the crossing, and
 *                a girl walks over the road to him
 *   farmer       in a turban and dhoti: the wheat comes up knee high beside
 *                him, his tractor stands clear of it, and his basket fills
 *                with food
 *   firefighter  both hands on a hose that runs back to a fire engine: one
 *                unbroken arc of water falls on a burning hut, and the fire
 *                goes out
 *   postman      in a khaki cap with a brown letter bag: a girl comes out of
 *                an open door and he hands her a letter
 *
 * "Hello" has all six in a row, each on a round mat of their own colour, and
 * they wave one after another. "Thank you" is the same six with two children
 * who run in to them, each with a red heart balloon, and everybody waving.
 *
 * Every name is in the same solid letters, thin, the same size, in the
 * helper's colour, turned to face the child, with the Hindi on a card under
 * it; and it stands in the air over the helper with nothing behind it.
 *
 * The figures that lift an arm are copies of the library's own, made by
 * tools/build/helperfigures.js (see there). The lesson has its own table of
 * who is who: tools/lib/square.js is the town square's, and is not touched.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. Every line is the old lesson's line, word for
 * word, and every step is as long as it was, so it keeps the voice already
 * recorded for it (evs-lkg-community-helpers-s03.mp3 is step 3).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, rawSidecar, stageFile } from '../lib/paths.js';
import { at, cap } from '../lib/shelf.js';

const LESSON = 'evs-lkg-community-helpers';
const STAGE = 'helperstudio';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library (node tools/build/helperfigures.js makes the helpers)`); return id; };
const round = (v) => Number(v.toFixed(3));
const radians = (degrees) => (degrees * Math.PI) / 180;
/** As good as not there: a thing that has not come yet, or has gone. */
const TINY = 0.0001;

/* ----------------------------------------------------------- the place -- */

/** The page: one pale sky all round. White coats, khaki, a yellow saree and the warm patches of ground all stand out from it. */
const PAGE = '#cde6f7';
/** Where the child sits and looks from. */
const EYE = { x: 0, y: 1.25, z: 0.2 };
/** Heights, in metres: a scene's patch of ground, a helper's own mat on it, and what stands on them. */
const PATCH = 0.008, MAT = 0.013, G = 0.018;

const stage = {
  id: STAGE,
  _comment:
    'The page the lesson on the people who help us is taught on (tools/build/helpers.js): one pale sky all round, overhead and underfoot, and nothing in it. ' +
    'The lesson lays a round patch of ground on it for each helper, with one small scene on the patch. ' +
    'Written by tools/build/helpers.js: change it there and lay the lesson out again; do not edit this file.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.75 },
  sun: {
    position: '-5 9 8', color: '#fff6e6', intensity: 2.1,
    _comment: 'To the left of the child and behind them: the front of every helper is in the light, and their shadow falls back and to the right.',
  },
  light: { sky: '#f4faff', ground: '#f1e6cf', intensity: 0.4 },
  shadows: true,
  shadow: {
    extent: 13, mapSize: 3072, centre: '0 0 -3.5', contact: 0.3, contactLift: 0.024,
    _comment: 'Everything stands within a few metres of the child, so the shadow picture is stretched over a small box and its edges are sharp. The soft shadow under each figure lies just over the patch of ground.',
  },
  start: { position: at(EYE.x, EYE.y, EYE.z), facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#2f5876', strength: 0.2 } },
  ],
};

/* ---------------------------------------------------------- the pieces -- */

/** A plain block: `w` wide, `h` high and `d` deep, standing on `y`, its middle at `x`, `z`. */
const block = (id, color, x, y, z, w, h, d, more = {}) => ({
  id, build: 'solidshape', contact: false,
  params: { kind: 'cube', size: 1, color },
  position: at(x, y, z), scale: at(w, h, d),
  ...more,
});

/** A round post or drum: `wide` across and `h` high, standing on `y`. */
const drum = (id, color, x, y, z, wide, h, more = {}) => ({
  id, build: 'solidshape', contact: false,
  params: { kind: 'cylinder', size: 1, color },
  position: at(x, y, z), scale: at(round(wide / 0.84), h, round(wide / 0.84)),
  ...more,
});

/** A round patch of flat colour on the floor: `wide` across, and `deep` times that from front to back. */
const patch = (id, color, x, y, z, wide, deep = 1) => ({
  id, build: 'floorspot', contact: false, castShadow: false,
  params: { radius: round(wide / 2), deep, color },
  position: at(x, y, z),
});

/** A real thing standing at a place, `tall` metres high, turned `yaw` degrees. */
const thing = (id, model, x, y, z, tall, yaw = 0, more = {}) => {
  const scale = round(tall / library[need(model)].height);
  return { id, model, contact: false, position: at(x, y, z), rotation: `0 ${yaw} 0`, scale: at(scale, scale, scale), ...more };
};

/** A real thing that plays a part (app/src/behaviours/perform.js): `path` is where it is at each second of the step. */
const mover = (id, model, tall, path, more = {}) => {
  const scale = round(tall / library[need(model)].height);
  return { id, model, contact: false, position: at(...path[0].at), scale: at(scale, scale, scale), perform: { exact: true, path, ...more } };
};

/** Not there until second `t`, then there (grown in a third of a second), at `where`. */
const comes = (where, t, more = {}) => [
  { t: 0, at: where, size: TINY, stop: true, ...more },
  { t: round(t), at: where, size: TINY, stop: true, ...more },
  { t: round(t + 0.35), at: where, size: 1, stop: true, ...more },
];
const stays = (where, more = {}) => ({ t: 40, at: where, size: 1, stop: true, ...more });

/** Going from `from` to `to` in `hops` little jumps, beginning at second `t`, each `each` seconds long. */
const hopping = (from, to, t, hops, each, yaw, high = 0.16) => Array.from({ length: hops }, (_, i) => {
  const place = (k) => [0, 1, 2].map((n) => round(from[n] + (to[n] - from[n]) * (k / hops)));
  return [
    { t: round(t + i * each), at: place(i), yaw, stop: true, arc: high },
    { t: round(t + i * each + each - 0.1), at: place(i + 1), yaw, stop: true },
  ];
}).flat();

/** Jumping for joy on the spot `where`, `times` times from second `t`. */
const jumps = (where, t, times, yaw, high = 0.24) => Array.from({ length: times }, (_, i) => [
  { t: round(t + i * 0.62), at: where, yaw, stop: true, arc: high },
  { t: round(t + i * 0.62 + 0.5), at: where, yaw, stop: true },
]).flat();

/* ---------------------------------------------------------- the people -- */

/**
 * Who is who: the figure, the name in English and Hindi, and the helper's own
 * colour, which is the colour of the name (`ink`), of the patch of ground the
 * scene stands on (`ground`) and of the round mat under the helper (`mat`).
 */
const PEOPLE = {
  doctor: { model: 'realdoctorcoat', word: 'DOCTOR', hindi: 'डॉक्टर', ink: '#12988a', ground: '#dcf3e8', mat: '#9fdcc9' },
  teacher: { model: 'realteachersaree', word: 'TEACHER', hindi: 'शिक्षिका', ink: '#e2721b', ground: '#fdf0c4', mat: '#f8d877' },
  police: { model: 'realpolicestop', word: 'POLICE', hindi: 'पुलिस', ink: '#3157a6', ground: '#e9edf5', mat: '#b4c6e8' },
  farmer: { model: 'realturbanman', word: 'FARMER', hindi: 'किसान', ink: '#4a962a', ground: '#e3f2c6', mat: '#bfe190' },
  firefighter: { model: 'realfirehose', word: 'FIREFIGHTER', hindi: 'दमकलकर्मी', ink: '#dd3b22', ground: '#fde0d2', mat: '#f7b49d' },
  postman: { model: 'realpostmanbag', word: 'POSTMAN', hindi: 'डाकिया', ink: '#a45f27', ground: '#f9e8c9', mat: '#ecc58c' },
};
const ORDER = ['doctor', 'teacher', 'police', 'farmer', 'firefighter', 'postman'];

/** A little bigger than life: the child is sitting, and looks at a grown-up from three metres away. */
const GROWN = 1.14;
/** A helper with no skeleton turns slowly a little to each side, which shows he is a solid person. */
const SWAY = { period: 13, swing: 9 };
const tallOf = (who) => round(library[need(PEOPLE[who].model)].height * GROWN);

/** Where each hand of a figure is in each attitude, in the figure's own metres (written by tools/build/helperfigures.js). */
const hands = {};
/** And where the end of the thing a figure holds is (the tip of the teacher's pointer). */
const ends = {};
for (const { model } of Object.values(PEOPLE)) {
  const sidecar = JSON.parse(await fs.readFile(rawSidecar(model), 'utf8'));
  hands[model] = sidecar.hands ?? null;
  ends[model] = sidecar.ends ?? null;
}

/** A point of a figure's own space (x to its left, y up, z to its front) as a place on the page, the figure standing at `stood` turned `yaw`. */
function fromFigure([x, y, z], stood, yaw) {
  const c = Math.cos(radians(yaw)), s = Math.sin(radians(yaw));
  return [round(stood[0] + (x * c + z * s) * GROWN), round(stood[1] + y * GROWN), round(stood[2] + (-x * s + z * c) * GROWN)];
}
/** Where the helper's hand is, in the attitude named. */
const handOf = (who, attitude, side, stood, yaw) => fromFigure(hands[PEOPLE[who].model][attitude][side], stood, yaw);

/**
 * A helper standing at `stood`.
 *
 * `turns` is which way they face at which second, [[second, degrees], ...]:
 * each turn takes most of a second and is over at the second given. `play` is
 * the attitude they are in from which second (the figure's own short
 * animations: "rest", "wave", and the one for their work).
 */
function helper(id, who, stood, turns, play = [{ t: 0, move: 'rest' }]) {
  const model = need(PEOPLE[who].model);
  const object = {
    id, model,
    position: at(...stood), rotation: `0 ${turns[0][1]} 0`, scale: at(GROWN, GROWN, GROWN),
  };
  const clips = library[model].clips;
  if (!clips.length) return { ...object, turn: SWAY };
  const walk = [{ t: 0, at: stood, yaw: turns[0][1], stop: true }];
  for (const [t, yaw] of turns.slice(1)) {
    walk.push({ t: round(t - 0.8), at: stood, yaw: walk[walk.length - 1].yaw, stop: true }, { t: round(t), at: stood, yaw, stop: true });
  }
  walk.push({ t: 40, at: stood, yaw: walk[walk.length - 1].yaw, stop: true });
  return {
    ...object,
    perform: { exact: true, moves: Object.fromEntries(clips.map((clip) => [clip, { clip }])), play, path: walk },
  };
}

/* ----------------------------------------------------------- the names -- */

const font = await loadFont();
const tables = await loadTables();

/**
 * One way of writing a name, everywhere: how tall its letters and its Hindi
 * card are, the room between head, card and word, how thick the letters are
 * (thin: a thick letter seen a little from the side is a smear), and the
 * widest the word may be.
 */
const NAME = { tall: 0.28, card: 0.24, gap: 0.06, widest: 2.05, depth: 0.035 };
const wideAt = (word, tall) => tall / letterHeight(font, word, Infinity, 1);
/** How far a thing at `x`, `z` must be turned to face the child squarely. */
const facing = (x, z) => round((Math.atan2(EYE.x - x, EYE.z - z) * 180) / Math.PI);

/**
 * A name in solid letters with its Hindi card under it, the card's foot at
 * `foot`, both over `x`, `z`. A name of two words is two sets of letters on
 * one line.
 *
 * It stands square to the way the child looks, not turned towards them: a
 * name to one side that is turned to face the child is a line that slopes,
 * in the teacher's flat picture, and a name with thin letters needs no
 * turning to be read from where the child sits.
 */
function sign(key, word, hindi, color, x, foot, z, { tall = NAME.tall, card = NAME.card, widest = NAME.widest } = {}) {
  const words = word.split(' ');
  const GAP = 0.5;
  const perMetre = words.reduce((sum, text) => sum + wideAt(text, 1), 0) + GAP * (words.length - 1);
  const height = Math.min(tall, Math.floor((widest / perMetre) * 100) / 100);
  const yaw = 0;
  const rotation = `0 ${yaw} 0`;
  /** A place `along` metres to the right of the middle of the sign, as the child sees it. */
  const along = (metres) => [round(x + metres * Math.cos(radians(yaw))), round(z - metres * Math.sin(radians(yaw)))];
  let left = -(perMetre * height) / 2;
  const letters = words.map((text, i) => {
    const width = wideAt(text, height);
    const [mx, mz] = along(left + width / 2);
    left += width + GAP * height;
    return {
      id: `word${key}${i === words.length - 1 ? '' : `Part${i + 1}`}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height, depth: NAME.depth, drop: 1, color, float: false, shadow: false, spacing: SPACING },
      position: at(mx, round(foot + card + NAME.gap), mz), rotation,
    };
  });
  return [
    ...letters,
    {
      id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: card, card: '#fff4cf' },
      position: at(x, foot, z), rotation,
      arrive: 'pop',
    },
  ];
}

/** The name over the head of the helper `who` standing at `stood`. */
const nameOver = (who, stood) =>
  sign(cap(who), PEOPLE[who].word, PEOPLE[who].hindi, PEOPLE[who].ink, stood[0], round(stood[1] + tallOf(who) + NAME.gap), stood[2]);

/** The patch of ground a helper's scene stands on, and the helper's own round mat on it. */
const ground = (who, stood, middle, wide, deep) => [
  patch(`${who}Ground`, PEOPLE[who].ground, middle[0], PATCH, middle[1], wide, deep),
  patch(`${who}Mat`, PEOPLE[who].mat, stood[0], MAT, stood[2], 1.25, 0.8),
];

/* ------------------------------------------------------------ the sets -- */

const WOOD = '#d6a56c', WOOD_DARK = '#a8743e';

/**
 * The doctor. A boy lies ill on a high bed; she turns to him and lays her hand
 * on his forehead; he is up, jumps down off the bed, well, and skips.
 */
function clinic() {
  const who = 'doctor';
  const stood = [-1.0, G, -2.8];
  const SHEET = '#fffdf6', PILLOW = '#cfe4f3', BLANKET = '#4fb3a5', CROSS = '#e0352b';
  const child = { model: 'realboy', tall: 1.2 };
  const thick = round(library[need(child.model)].depth * (child.tall / library[child.model].height));
  /** She turns only this far to the bed, so her face stays towards us; her hand is then here, and his forehead is put under it. */
  const toBed = 24;
  const hand = handOf(who, 'care', 'left', stood, toBed);
  const bed = { long: 1.62, deep: 0.74, mattress: 0.14, z: round(hand[2] - 0.02) };
  /** The bed is as high as her hand is, less the boy's head. */
  const top = round(hand[1] - 0.25);
  bed.legs = round(top - G - bed.mattress);
  const head = round(hand[0] - 0.1);
  bed.x = round(head - 0.1 + bed.long / 2);
  const feet = round(head + child.tall);
  const lying = [feet, round(top + thick / 2), bed.z];
  /** The blanket over him, from his feet to his chest: the top half of a long round mound. When he is up it lies flat. */
  const cover = { long: 0.98, high: round((thick + 0.035) * 2), deep: round(bed.deep - 0.08) };
  const mound = [round(feet + 0.08 - cover.long / 2), round(top - cover.high / 2), bed.z];
  const flat = [round(feet - 0.3), top, bed.z];
  const onBed = [round(bed.x + 0.2), top, bed.z];
  const down = [round(bed.x + bed.long / 2 + 0.55), G, round(bed.z + 0.04)];
  const turns = 2.4, well = 5.9;
  const leg = (id, dx, dz) => block(id, WOOD_DARK, round(bed.x + dx * (bed.long / 2 - 0.07)), G, round(bed.z + dz * (bed.deep / 2 - 0.07)), 0.08, bed.legs, 0.08);
  const post = { x: round(bed.x + 0.45), z: round(bed.z - 1.0), high: 1.5 };
  return {
    name: nameOver(who, stood),
    things: [
      ...ground(who, stood, [0.1, -3.35], 5.2, 0.74),
      leg('bedLeg1', -1, -1), leg('bedLeg2', 1, -1), leg('bedLeg3', -1, 1), leg('bedLeg4', 1, 1),
      block('bedFrame', WOOD, bed.x, round(G + bed.legs - 0.08), bed.z, bed.long, 0.08, bed.deep),
      block('bedMattress', SHEET, bed.x, round(G + bed.legs), bed.z, round(bed.long - 0.03), bed.mattress, round(bed.deep - 0.03)),
      block('bedPillow', PILLOW, round(head + 0.12), top, bed.z, 0.46, 0.06, 0.52),
      {
        id: 'bedBlanket', build: 'solidshape', contact: false,
        params: { kind: 'sphere', size: 1, color: BLANKET },
        position: at(...mound), scale: at(cover.long, cover.high, cover.deep),
        perform: {
          exact: true,
          path: [
            { t: 0, at: mound, size: 1, stop: true },
            { t: well, at: mound, size: 1, stop: true },
            { t: round(well + 0.25), at: mound, size: TINY, stop: true },
            { t: 40, at: mound, size: TINY, stop: true },
          ],
        },
      },
      {
        ...block('bedBlanketFlat', BLANKET, flat[0], flat[1], flat[2], 0.8, 0.035, round(bed.deep - 0.02)),
        perform: { exact: true, path: [...comes(flat, well), stays(flat)] },
      },
      // The sign of a clinic: a red cross on a round white board, on a post behind the bed.
      drum('clinicPost', WOOD_DARK, post.x, G, post.z, 0.07, post.high),
      {
        id: 'clinicBoard', build: 'solidshape', contact: false,
        params: { kind: 'cylinder', size: 1, color: '#ffffff' },
        position: at(post.x, round(G + post.high + 0.3), round(post.z - 0.03)), rotation: '90 0 0', scale: at(round(0.62 / 0.84), 0.06, round(0.62 / 0.84)),
      },
      { id: 'clinicCross', build: 'sumsign', contact: false, castShadow: false, params: { sign: 'plus', size: 0.36, weight: 0.3, color: CROSS, depth: 0.03 }, position: at(post.x, round(G + post.high + 0.3), round(post.z + 0.04)) },
      // The doctor: she turns a little to the boy, looks at him and lays her hand on his forehead; when he is well she turns to us again and waves.
      helper('doctor', who, stood, [[0, 10], [turns, toBed], [round(well + 1.3), 12]], [
        { t: 0, move: 'rest' },
        { t: round(turns - 0.55), move: 'care', fade: 0.6 },
        { t: round(well - 0.3), move: 'rest', fade: 0.5 },
        { t: round(well + 1.1), move: 'wave', fade: 0.35 },
      ]),
      // Ill, in bed: on his back, his head on the pillow under her hand. (The lighter model of the same boy: half of him is under the blanket.)
      mover('illChild', `${child.model}far`, child.tall, [
        { t: 0, at: lying, yaw: 0, pitch: -90, roll: 90, size: 1, stop: true },
        { t: well, at: lying, yaw: 0, pitch: -90, roll: 90, size: 1, stop: true },
        { t: round(well + 0.25), at: lying, yaw: 0, pitch: -90, roll: 90, size: TINY, stop: true },
        { t: 40, at: lying, yaw: 0, pitch: -90, roll: 90, size: TINY, stop: true },
      ]),
      // Well: up on the bed, a jump down to the floor, and a skip.
      mover('wellChild', child.model, child.tall, [
        ...comes(onBed, well, { yaw: -12 }),
        { t: round(well + 0.6), at: onBed, yaw: -12, stop: true, arc: 0.35 },
        { t: round(well + 1.15), at: down, yaw: -12, stop: true },
        ...jumps(down, well + 1.3, 3, -12),
        stays(down, { yaw: -12 }),
      ]),
    ],
  };
}

/**
 * The teacher. A, B and C are written on the board one under another, and she
 * puts the tip of her pointer on each as it is written; two pupils sit and
 * look.
 *
 * One under another, not in a row: she stands still, her arm goes up to the
 * A, level to the B and down to the C, and the tip of the pointer is on each
 * letter. In a row the B and the C are further from her than the pointer
 * reaches, and to reach them she would have to walk in front of the board.
 */
function classroom() {
  const who = 'teacher';
  const stood = [-1.0, G, -2.8];
  const RUG = '#e2725b', CHALK = '#fff8dc';
  /** She turns this far to the board to point, and the tip of her pointer is then at these three places: the board is stood so that each is on a letter. */
  const point = 22;
  const tips = ['pointa', 'pointb', 'pointc'].map((attitude) => fromFigure(ends[PEOPLE[who].model].pointer[attitude], stood, point));
  const letter = { tall: 0.3, edge: 0.2, head: 0.13 };
  const board = { width: 0.92, x: round(tips[1][0] + 0.13), z: round(Math.min(...tips.map((tip) => tip[2])) - 0.1) };
  board.sill = round(tips[2][1] - letter.tall / 2 - letter.edge - G);
  board.height = round(tips[0][1] + letter.tall / 2 + letter.head - G - board.sill);
  const turned = facing(board.x, board.z);
  /** A place on the board: `dx` to the right of its middle and `out` in front of it. */
  const onBoard = (dx, out) => [round(board.x + dx * Math.cos(radians(turned)) + out * Math.sin(radians(turned))), round(board.z - dx * Math.sin(radians(turned)) + out * Math.cos(radians(turned)))];
  const writes = [2.5, 3.8, 5.1];
  const letters = ['A', 'B', 'C'].map((char, i) => {
    const [x, z] = onBoard(0, 0.07);
    return {
      id: `chalk${char}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char, height: letter.tall, depth: 0.03, drop: 0.3, wait: writes[i], color: CHALK, float: false, shadow: false },
      position: at(x, round(tips[i][1] - letter.tall / 2), z), rotation: `0 ${turned} 0`,
    };
  });
  const leg = (id, dx) => {
    const [x, z] = onBoard(dx, -0.07);
    return block(id, WOOD_DARK, x, G, z, 0.08, round(board.sill + board.height + 0.16), 0.07, { rotation: `0 ${turned} 0` });
  };
  // The pupils sit to the right of the board and in front of it, turned to it: they hide none of it.
  const rug = { x: round(board.x + 1.12), z: -2.86 };
  const pupil = (id, dx, dz) => {
    const x = round(rug.x + dx), z = round(rug.z + dz);
    return thing(id, 'childsit', x, round(G + 0.01), z, 0.78, round((Math.atan2(board.x - x, board.z - z) * 180) / Math.PI));
  };
  return {
    name: nameOver(who, stood),
    things: [
      ...ground(who, stood, [0.25, -3.35], 5.4, 0.74),
      leg('boardLeg1', -0.36), leg('boardLeg2', 0.36),
      { id: 'classBoard', build: 'blackboard', contact: false, params: { width: board.width, height: board.height, sill: board.sill, frame: WOOD_DARK }, position: at(board.x, G, board.z), rotation: `0 ${turned} 0` },
      ...letters,
      patch('classRug', RUG, rug.x, MAT, rug.z, 1.9, 0.5),
      pupil('pupilOne', -0.4, 0.05),
      pupil('pupilTwo', 0.42, -0.05),
      // The teacher: she turns to the board and puts her pointer on each letter as it is written, then turns to us again.
      helper('teacher', who, stood, [[0, 14], [round(writes[0] - 0.5), point], [round(writes[2] + 2.1), 14]], [
        { t: 0, move: 'rest' },
        { t: round(writes[0] - 1.1), move: 'pointa', fade: 0.5 },
        { t: round(writes[1] - 0.2), move: 'pointb', fade: 0.4 },
        { t: round(writes[2] - 0.2), move: 'pointc', fade: 0.4 },
        { t: round(writes[2] + 1.2), move: 'rest', fade: 0.6 },
      ]),
    ],
  };
}

/** The police officer. He holds his hand up flat to a car; it stops at the zebra crossing; a girl walks over the road to him. */
function road() {
  const who = 'police';
  const stood = [-0.45, G, -2.9];
  const TAR = '#4a4e55', WHITE = '#f7f5ee', KERB = '#d9d3c4';
  const lane = { z: -4.85, wide: 2.3, long: 30 };
  const near = round(lane.z + lane.wide / 2), far = round(lane.z - lane.wide / 2);
  const top = round(G + 0.012);
  const zebra = { x: -2.25, long: 1.25, bars: 5 };
  /** The car begins `from` metres up the road, out of the picture to the child's right. */
  const car = { model: 'realcar', tall: 1.2, z: round(lane.z - 0.05), from: 9.6 };
  const half = round((library[need(car.model)].depth * (car.tall / library[car.model].height)) / 2);
  /** It stops with its nose just past him, so he stands between it and the crossing, and hides neither. */
  const stop = round(stood[0] + 0.3 + half);
  const raised = 1.0, stopped = 3.2, goes = 3.6, each = 0.5, hops = 5;
  const waits = [zebra.x, top, round(far - 0.4)];
  const across = [zebra.x, top, round(near + 0.3)];
  const beside = [round(stood[0] - 0.85), G, round(stood[2] - 0.05)];
  const safe = goes + hops * each;
  return {
    name: nameOver(who, stood),
    things: [
      ...ground(who, stood, [-0.3, -2.9], 4.6, 0.5),
      // The road runs right across the page, off both sides of the picture: it has no ends to look at.
      block('roadTar', TAR, 0, G, lane.z, lane.long, 0.01, lane.wide, { castShadow: false }),
      block('roadKerbNear', KERB, 0, G, round(near + 0.09), lane.long, 0.03, 0.18, { castShadow: false }),
      block('roadKerbFar', KERB, 0, G, round(far - 0.09), lane.long, 0.03, 0.18, { castShadow: false }),
      ...Array.from({ length: zebra.bars }, (_, i) =>
        block(`zebra${i + 1}`, WHITE, zebra.x, top, round(far + 0.26 + i * ((lane.wide - 0.52) / (zebra.bars - 1))), zebra.long, 0.006, 0.24, { castShadow: false })),
      // The car comes along the road from the child's right, and stops short of the crossing when his hand is up.
      mover('roadCar', car.model, car.tall, [
        { t: 0, at: [round(stop + car.from), top, car.z], yaw: -90, stop: true },
        { t: 0.3, at: [round(stop + car.from), top, car.z], yaw: -90, stop: true },
        { t: stopped, at: [stop, top, car.z], yaw: -90, stop: true },
        { t: 40, at: [stop, top, car.z], yaw: -90, stop: true },
      ]),
      // The girl waits on the far side, crosses when the car has stopped, and comes to stand by the officer.
      mover('roadChild', 'realgirlmid', 1.05, [
        { t: 0, at: waits, yaw: 0, stop: true },
        ...hopping(waits, across, goes, hops, each, 0),
        { t: round(safe + 0.1), at: across, yaw: 0, stop: true, arc: 0.12 },
        { t: round(safe + 0.6), at: beside, yaw: 14, stop: true },
        { t: 40, at: beside, yaw: 14, stop: true },
      ]),
      // The officer faces the car and holds his hand up to it until she is across.
      helper('police', who, stood, [[0, 52], [round(safe + 1.4), 12]], [
        { t: 0, move: 'rest' },
        { t: raised, move: 'stop', fade: 0.55 },
        { t: round(safe + 0.4), move: 'rest', fade: 0.6 },
      ]),
    ],
  };
}

/** The farmer. The wheat comes up knee high beside him, his tractor stands clear of it, and his basket fills with food. */
function field() {
  const who = 'farmer';
  const stood = [-1.0, G, -2.8];
  const EARTH = '#9a6a3c';
  const plot = { x: 0.5, z: -3.85, long: 1.9, deep: 1.5, high: 0.05 };
  const wheat = { model: 'cosywheat', tall: 0.62, rows: 3, each: 6 };
  const plants = [];
  for (let r = 0; r < wheat.rows; r += 1) {
    for (let i = 0; i < wheat.each; i += 1) {
      const x = round(plot.x - plot.long / 2 + 0.22 + (i + (r % 2) * 0.5) * ((plot.long - 0.62) / (wheat.each - 1)));
      const z = round(plot.z - plot.deep / 2 + 0.28 + r * ((plot.deep - 0.56) / (wheat.rows - 1)));
      const where = [x, round(G + plot.high), z];
      const yaw = ((i * 47 + r * 31) % 80) - 40;
      plants.push(mover(`wheat${r + 1}${i + 1}`, wheat.model, wheat.tall, [
        { t: 0, at: where, yaw, size: 0.12, stop: true },
        { t: round(2.0 + r * 0.2), at: where, yaw, size: 0.12, stop: true },
        { t: round(5.2 + r * 0.2), at: where, yaw, size: 1, stop: true },
        { t: 40, at: where, yaw, size: 1, stop: true },
      ]));
    }
  }
  // His basket, at his side; the food he has grown comes into it when the wheat is up.
  const basket = { x: -0.12, z: -2.72, tall: 0.34 };
  const rim = round(G + basket.tall * 0.62);
  const food = [
    ['foodCabbage', 'realcabbage', 0.2, [-0.07, 0, -0.05], 5.5],
    ['foodTomato', 'realtomato2', 0.12, [0.12, 0.02, 0.08], 5.9],
    ['foodCarrot', 'realcarrot2', 0.24, [0.14, 0.0, -0.1], 6.3],
    ['foodTomatoTwo', 'realtomato2', 0.12, [-0.1, 0.03, 0.12], 6.7],
  ].map(([id, model, tall, [dx, dy, dz], t]) => {
    const where = [round(basket.x + dx), round(rim + dy), round(basket.z + dz)];
    return mover(id, model, tall, [...comes(where, t), stays(where)], { });
  });
  return {
    name: nameOver(who, stood),
    things: [
      ...ground(who, stood, [0.6, -3.6], 6.2, 0.74),
      block('fieldEarth', EARTH, plot.x, G, plot.z, plot.long, plot.high, plot.deep),
      // To one side and behind, clear of the wheat.
      thing('fieldTractor', 'realtractor', 2.55, G, -4.6, 1.55, -34),
      ...plants,
      thing('farmBasket', 'realbasketlight', basket.x, G, basket.z, basket.tall, 0),
      ...food,
      { ...helper('farmer', who, stood, [[0, 12]]) },
    ],
  };
}

/** The firefighter. A hut is on fire; he holds a hose that runs back to the fire engine; one arc of water falls on the flames and they go out. */
function blaze() {
  const who = 'firefighter';
  const stood = [-0.95, G, -2.85];
  const aims = 66;
  const hut = { model: 'realthatchhouse', tall: 2.3, x: 1.55, z: -4.55 };
  const fires = [{ x: 1.3, y: 1.52, z: -4.0, radius: 0.95 }, { x: 1.95, y: 1.5, z: -4.05, radius: 0.7 }];
  const engine = { model: 'realfiretruck', tall: 1.5, x: -2.6, z: -5.4, yaw: 62 };
  const right = handOf(who, 'hold', 'right', stood, aims);
  const left = handOf(who, 'hold', 'left', stood, aims);
  /** The water falls here: on the roof between the two fires. */
  const falls = [round((fires[0].x * 2 + fires[1].x) / 3), round(fires[0].y + 0.42), round(fires[0].z + 0.05)];
  // The nozzle: on from his front hand, pointed up over the roof.
  const reach = [falls[0] - left[0], 0, falls[2] - left[2]];
  const flat = Math.hypot(reach[0], reach[2]);
  const aim = [round((reach[0] / flat) * 0.86), 0.5, round((reach[2] / flat) * 0.86)];
  const mouth = [round(left[0] + aim[0] * 0.16), round(left[1] + aim[1] * 0.16 + 0.02), round(left[2] + aim[2] * 0.16)];
  const NOZZLE = 0.24;
  const tip = [round(mouth[0] + aim[0] * NOZZLE), round(mouth[1] + aim[1] * NOZZLE), round(mouth[2] + aim[2] * NOZZLE)];
  // The hose: from the engine along the ground, up behind him past his hip, and through both his hands.
  const hip = fromFigure([-0.3, 0.72, -0.2], stood, aims);
  const behind = fromFigure([-0.42, 0.03, -0.75], stood, aims);
  const hose = [
    [round(engine.x + 0.75), 0.34, round(engine.z + 0.95)],
    [round(engine.x + 0.95), 0.05, round(engine.z + 1.35)],
    [-2.05, 0.05, -3.75],
    [round(behind[0] - 0.25), 0.05, round(behind[2] - 0.3)],
    [behind[0], 0.06, behind[2]],
    hip,
    [right[0], round(right[1] - 0.01), right[2]],
    [left[0], round(left[1] - 0.01), left[2]],
    mouth,
  ];
  const starts = 2.2, out = 5.9;
  const on = [
    { t: 0, at: tip, size: TINY, stop: true },
    { t: starts, at: tip, size: TINY, stop: true },
    { t: round(starts + 0.55), at: tip, size: 1, stop: true },
    { t: round(out + 0.2), at: tip, size: 1, stop: true },
    { t: round(out + 0.7), at: tip, size: TINY, stop: true },
    { t: 40, at: tip, size: TINY, stop: true },
  ];
  /** A fire on the roof: flames only. It burns until the water reaches it, and is out at second `out`. */
  const burns = fires.map((one, i) => {
    const where = [one.x, one.y, one.z];
    return {
      id: `fireFlames${i + 1}`, build: 'campfire', contact: false, castShadow: false,
      params: { radius: one.radius, bare: true },
      position: at(...where),
      perform: {
        exact: true,
        path: [
          { t: 0, at: where, size: 1, stop: true },
          { t: round(starts + 0.7), at: where, size: 1, stop: true },
          { t: round(out - 0.4 + i * 0.3), at: where, size: 0.14, stop: true },
          { t: round(out - 0.1 + i * 0.3), at: where, size: TINY, stop: true },
          { t: 40, at: where, size: TINY, stop: true },
        ],
      },
    };
  });
  return {
    name: nameOver(who, stood),
    things: [
      ...ground(who, stood, [0.0, -3.7], 5.6, 0.84),
      thing('fireEngine', engine.model, engine.x, G, engine.z, engine.tall, engine.yaw),
      thing('fireHut', hut.model, hut.x, G, hut.z, hut.tall, -20),
      ...burns,
      {
        id: 'fireHose', build: 'firehose', contact: false,
        params: { points: hose.map((p) => at(...p)).join(', '), thick: 0.075, aim: at(...aim), nozzle: NOZZLE },
        position: '0 0 0',
      },
      {
        id: 'fireWater', build: 'waterjet', contact: false, castShadow: false,
        params: { to: at(round(falls[0] - tip[0]), round(falls[1] - tip[1]), round(falls[2] - tip[2])), rise: 0.42, thick: 0.05, spread: 0.26, color: '#8fd1ff' },
        position: at(...tip),
        perform: { exact: true, path: on },
      },
      // He stands to the hose, turned to the fire, and keeps hold of it when the fire is out: the hose is in his hands.
      helper('firefighter', who, stood, [[0, aims]], [{ t: 0, move: 'hold' }]),
    ],
  };
}

/** The postman. A girl comes out of the open door of her house, and he hands her a letter. */
function doorstep() {
  const who = 'postman';
  const stood = [-1.0, G, -2.85];
  const WALL = '#fbe3bd', ROOF = '#c9552f', STEP = '#d9c7a6', DARK = '#6b4526', PANE = '#a9d6ee', PAPER = '#fffdf2', STAMP = '#e0352b';
  // Her house: the whole of a small one, with its roof on, to the right of him and behind. His name is over the page, clear of it.
  const house = { x: 2.0, front: -4.15, wide: 2.5, high: 2.0, deep: 1.1, roof: 0.72 };
  const door = { x: round(house.x - 0.55), tall: 1.72 };
  const doorWide = round(library[need('realdooropen')].width * (door.tall / library.realdooropen.height));
  /** He turns this far to her: his face is still towards us. */
  const gives = 58;
  const hand = handOf(who, 'give', 'right', stood, gives);
  const girl = { model: 'realgirlmid', tall: 1.05, yaw: -52 };
  const inDoor = [door.x, round(G + 0.1), round(house.front + 0.12)];
  const meets = [round(hand[0] + 0.66), G, round(hand[2] - 0.12)];
  const out = 1.2, there = 2.9, given = 4.6;
  /**
   * The letter: a white envelope with a red stamp, no bigger than a real
   * one. In his hand, held out; then across to her, held in front of her.
   */
  const letter = { wide: 0.26, high: 0.175 };
  const held = [round(hand[0] + 0.04), round(hand[1] - 0.03), round(hand[2] + 0.05)];
  const hers = [round(meets[0] - 0.2), round(G + 0.6), round(meets[2] + 0.17)];
  const carried = (id, color, [dx, dy, dz], w, h, d) => {
    const from = [round(held[0] + dx), round(held[1] + dy), round(held[2] + dz)];
    const to = [round(hers[0] + dx), round(hers[1] + dy), round(hers[2] + dz)];
    return {
      ...block(id, color, ...from, w, h, d, { castShadow: false }),
      perform: {
        exact: true,
        path: [
          { t: 0, at: from, yaw: 0, size: TINY, stop: true },
          { t: 2.3, at: from, yaw: 0, size: TINY, stop: true },
          { t: 2.6, at: from, yaw: 0, size: 1, stop: true },
          { t: round(given - 0.9), at: from, yaw: 0, size: 1, stop: true },
          { t: given, at: to, yaw: 0, size: 1, stop: true },
          { t: 40, at: to, yaw: 0, size: 1, stop: true },
        ],
      },
    };
  };
  const window = { x: round(house.x + 0.62), y: 1.0, wide: 0.6 };
  return {
    name: nameOver(who, stood),
    things: [
      ...ground(who, stood, [0.2, -3.6], 5.6, 0.8),
      block('houseWall', WALL, house.x, G, round(house.front - house.deep / 2), house.wide, house.high, house.deep),
      {
        id: 'houseRoof', build: 'solidshape', contact: false,
        params: { kind: 'pyramid', size: 1, color: ROOF },
        position: at(house.x, round(G + house.high), round(house.front - house.deep / 2)),
        scale: at(round((house.wide + 0.4) / 0.877), house.roof, round((house.deep + 0.4) / 0.877)),
      },
      block('houseDoorway', DARK, door.x, G, round(house.front + 0.012), round(doorWide - 0.06), round(door.tall + 0.06), 0.02, { castShadow: false }),
      block('houseStep', STEP, door.x, G, round(house.front + 0.24), round(doorWide + 0.36), 0.1, 0.46),
      thing('houseDoor', 'realdooropen', door.x, round(G + 0.1), round(house.front + 0.03), door.tall, 0),
      block('houseWindowFrame', '#ffffff', window.x, round(G + window.y), round(house.front + 0.012), round(window.wide + 0.12), round(window.wide + 0.12), 0.03, { castShadow: false }),
      block('houseWindow', PANE, window.x, round(G + window.y + 0.06), round(house.front + 0.022), window.wide, window.wide, 0.03, { castShadow: false }),
      // The red post box he empties, behind him.
      thing('postbox', 'realpostbox', -2.3, G, -4.0, 1.35, 18),
      // The girl: in her doorway, then out to meet him, and a jump when she has her letter.
      mover('doorChild', girl.model, girl.tall, [
        { t: 0, at: inDoor, yaw: -8, stop: true },
        { t: out, at: inDoor, yaw: -8, stop: true },
        ...hopping(inDoor, meets, out, 3, round((there - out) / 3), girl.yaw, 0.12),
        ...jumps(meets, given + 0.5, 3, girl.yaw, 0.2),
        { t: 40, at: meets, yaw: girl.yaw, stop: true },
      ]),
      carried('letter', PAPER, [0, 0, 0], letter.wide, letter.high, 0.012),
      carried('letterStamp', STAMP, [0.08, 0.098, 0.004], 0.052, 0.058, 0.012),
      // The postman: he turns to her and holds the letter out; when she has it he turns to us again.
      helper('postman', who, stood, [[0, 14], [2.1, gives], [round(given + 2.2), 20]], [
        { t: 0, move: 'rest' },
        { t: 1.9, move: 'give', fade: 0.6 },
        { t: round(given + 0.3), move: 'rest', fade: 0.6 },
      ]),
    ],
  };
}

/* ------------------------------------------------------------ the lesson -- */

/** The six helpers, in the order the lesson says them: the line that is said, and the scene they work in. */
const HELPERS = [
  { set: clinic, say: { en: 'This is a doctor. When we are ill, the doctor makes us well.', hi: 'यह डॉक्टर हैं। जब हम बीमार होते हैं, डॉक्टर हमें ठीक करते हैं।' } },
  { set: classroom, say: { en: 'This is a teacher. She teaches us.', hi: 'यह शिक्षिका हैं। वे हमें पढ़ाती हैं।' } },
  { set: road, say: { en: 'This is a police officer. The police keep us safe.', hi: 'यह पुलिस हैं। पुलिस हमारी रक्षा करती है।' } },
  { set: field, say: { en: 'This is a farmer. The farmer grows our food.', hi: 'यह किसान हैं। किसान हमारे लिए अनाज उगाते हैं।' } },
  { set: blaze, say: { en: 'This is a firefighter. Firefighters put out fires.', hi: 'यह दमकलकर्मी हैं। वे आग बुझाते हैं।' } },
  { set: doorstep, say: { en: 'This is a postman. The postman brings our letters.', hi: 'यह डाकिया हैं। डाकिया हमारी चिट्ठियाँ लाते हैं।' } },
];

/** "Hello kids!": the title, and all six standing together. */
const HELLO = {
  word: 'HELPERS', hindi: 'हमारे मददगार', ink: '#2f6fb7',
  say: { en: 'Hello kids! These are our community helpers. Every one of them helps us.', hi: 'नमस्ते बच्चो! ये हमारे मददगार हैं। ये सब हमारी मदद करते हैं।' },
};
/** The end: all six again, the children who come to them, and thank you. */
const THANKS = {
  word: 'THANK YOU', hindi: 'धन्यवाद', ink: '#e0447c',
  say: { en: 'When they help us, we say — thank you!', hi: 'जब ये हमारी मदद करें, तो हम कहते हैं — धन्यवाद!' },
};

/** How long a step stays up, in milliseconds; a step is never shorter than it was. */
const LENGTH = { hello: 10500, person: 8000, thanks: 7500 };

/**
 * The six together: on a curve round the child, `away` metres off and `spread`
 * degrees apart, each turned to face the child and standing on a round mat of
 * their own colour. They wave one after another, and then all together.
 */
const ROW = { away: 3.6, spread: 13.4, ground: '#fbf3df', first: 1.2, each: 0.6, long: 1.6, all: 5.6 };
const TITLE = { foot: 2.3, z: round(EYE.z - ROW.away), tall: 0.4, card: 0.3, widest: 3.4 };
const places = ORDER.map((who, i) => {
  const angle = (i - (ORDER.length - 1) / 2) * ROW.spread;
  return { who, angle, stood: [round(EYE.x + ROW.away * Math.sin(radians(angle))), G, round(EYE.z - ROW.away * Math.cos(radians(angle)))] };
});
const together = [
  patch('rowGround', ROW.ground, 0, PATCH, round(EYE.z - ROW.away + 0.25), 6.2, 0.4),
  ...places.map(({ who, stood }) => patch(`row${cap(who)}Mat`, PEOPLE[who].mat, stood[0], MAT, stood[2], 0.86, 0.8)),
  ...places.map(({ who, angle, stood }, i) => {
    const begins = round(ROW.first + i * ROW.each), ends = round(begins + ROW.long);
    return helper(`row${cap(who)}`, who, stood, [[0, round(-angle)]], [
      { t: 0, move: 'rest' },
      { t: begins, move: 'wave', fade: 0.3 },
      // One whose own wave is hardly over when everybody's begins goes on waving.
      ...(ends < ROW.all - 0.9 ? [{ t: ends, move: 'rest', fade: 0.4 }, { t: ROW.all, move: 'wave', fade: 0.35 }] : []),
    ]);
  }),
];

/**
 * "Thank you": a girl and a boy run in to the helpers from either side, each
 * with a red heart balloon; they stop in front of the row, between two
 * helpers and hiding neither, turn to us, and jump.
 */
function thanking() {
  /** The heart is the top `body` of the balloon, and its string hangs below. */
  const BALLOON = { model: 'realheartballoon', tall: 0.62, body: 0.295, big: 1.5 };
  /** When the children are in their places, when they let the hearts go, and when the hearts are up beside the words. */
  const there = 3.3, lets = 3.45, up = 5.3;
  const child = (key, model, tall, side) => {
    const gap = radians(side * ROW.spread);
    // They begin out of the picture, and stop three metres from the child who watches: nobody's feet are nearer.
    const from = [side * 5.2, G, -2.6];
    const to = [round(EYE.x + (ROW.away - 0.6) * Math.sin(gap)), G, round(EYE.z - (ROW.away - 0.6) * Math.cos(gap))];
    const runs = side < 0 ? 90 : -90, faces = side < 0 ? 16 : -16;
    const comes = [
      { t: 0, at: from, yaw: runs, stop: true },
      ...hopping(from, to, 0.5, 6, 0.38, runs, 0.14),
      { t: there, at: to, yaw: faces, stop: true },
    ];
    const walk = [...comes, ...jumps(to, 4.4, 4, faces, 0.22), { t: 40, at: to, yaw: faces, stop: true }];
    // As the child runs in, the heart floats just over the child's own head: the child stops in a gap of the row, and
    // a heart over the child is in the gap too. Held out in a hand it was in front of the helper on that side.
    const over = round(tall - BALLOON.body + 0.03);
    const held = comes.map(({ yaw, ...one }) => ({ ...one, at: [one.at[0], round(one.at[1] + over), round(one.at[2] - 0.1)], yaw: 0, size: 1 }));
    // Then the child lets it go. It goes straight up the gap, between two heads, to under the words; out along under
    // them, over the heads, to past their end; and up to the end of the words THANK YOU, where it stays, bigger, and
    // bobs. On the way it is in front of no face and of no letter.
    const depth = (z) => EYE.z - z;
    const rising = [side * round(Math.tan(Math.abs(gap)) * depth(-2.7)), 1.64, -2.7];
    const along = [side * 1.7, 1.71, -2.9];
    const high = [round(side * (TITLE.widest / 2 + 0.5)), 2.13, TITLE.z];
    const bob = (t, dy) => ({ t, at: [high[0], round(high[1] + dy), high[2]], yaw: 0, size: BALLOON.big });
    const floats = [
      { t: lets, at: held[held.length - 1].at, yaw: 0, size: 1, stop: true },
      { t: round(lets + 0.65), at: rising.map(round), yaw: 0, size: 1 },
      { t: round(lets + 1.35), at: along, yaw: 0, size: 1.1 },
      { ...bob(up, 0), stop: true },
      bob(round(up + 0.7), 0.06),
      { ...bob(round(up + 1.4), 0), stop: true },
      { ...bob(40, 0), stop: true },
    ];
    return [
      { ...mover(`thanks${key}`, model, tall, walk), castShadow: false },
      { ...mover(`heart${key}`, BALLOON.model, BALLOON.tall, [...held, ...floats]), castShadow: false },
    ];
  };
  return [
    ...child('Girl', 'realgirlfar', 1.05, -1),
    ...child('Boy', 'realboyfar', 1.18, 1),
  ];
}

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

const title = sign('Hello', HELLO.word, HELLO.hindi, HELLO.ink, 0, TITLE.foot, TITLE.z, TITLE);
const thanks = sign('Thanks', THANKS.word, THANKS.hindi, THANKS.ink, 0, TITLE.foot, TITLE.z, TITLE);
const children = thanking();
const objects = [...title, ...together];
const ids = (things) => things.map((one) => one.id);
const shown = [];

// "Hello kids!": the title, and the six together.
step(HELLO.say, LENGTH.hello, { show: ids([...title, ...together]) });
shown.push([...title, ...together]);

for (const { set, say } of HELPERS) {
  const made = set();
  const things = [...made.name, ...made.things].map((one) => JSON.parse(JSON.stringify(one)));
  objects.push(...things);
  // "This is a doctor.": the one helper at work, and their name over them.
  step(say, LENGTH.person, { show: ids(things) });
  shown.push(things);
}

// "Thank you!": the six together again, and the children.
objects.push(...thanks, ...children);
step(THANKS.say, LENGTH.thanks, { show: ids([...thanks, ...together, ...children]) });
shown.push([...thanks, ...together, ...children]);

/** What one step puts on screen: its models' triangles, and again for each that throws a shadow. */
const weigh = (things) => things.reduce((sum, one) => sum + (library[one.model]?.triangles ?? 0) * (one.castShadow === false ? 1 : 2), 0);
const heaviest = Math.max(...shown.map(weigh));
const whole = weigh(objects);
const calls = objects.reduce((sum, one) => sum + (library[one.model]?.meshes ?? 0), 0);
if (heaviest > 150000) throw new Error(`a step puts ${heaviest} triangles on screen: more than a headset draws`);

/**
 * The checker adds up every thing of every step as if all were on screen at
 * once, and counts it twice over because the page has sun shadows.
 */
const BUDGET = {
  triangles: Math.ceil((whole * 1.04) / 10000) * 10000,
  drawCalls: Math.ceil((calls + 12) / 10) * 10,
  why:
    'Each helper is in the lesson twice (at work in their own scene, and in the row of six), and each scene has its own things (a bed and a boy, two pupils, a car and a girl, a tractor and wheat, a hut and a fire engine, a house and a girl). ' +
    `A step shows one scene or the row, never both: the most on screen at once is ${heaviest.toLocaleString('en')} triangles with the shadow pass (the row of six and the two children), under the 150,000 a headset draws. ` +
    'The checker counts all eight steps together, and twice over for the shadows.',
};

const seen = new Set();
for (const { id } of objects) {
  if (seen.has(id)) throw new Error(`two things are called ${id}`);
  seen.add(id);
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'The people who help us, each doing their work on a round patch of their own colour, on a plain page of pale sky. "Hello kids!" first, with all six in a row, waving one after another. ' +
    'Then one at a time, with their name over their head in solid letters and in Hindi: the DOCTOR in her white coat lays her hand on the forehead of a boy ill in bed, and he jumps down well; ' +
    'the TEACHER points with her pointer at A, B and C as they are written on the board; the POLICE officer holds up his hand, a car stops at the zebra crossing and a girl walks over; ' +
    'the FARMER stands by his wheat as it grows knee high, and his basket fills with food; the FIREFIGHTER holds a hose from the fire engine, and one arc of water puts a burning hut out; ' +
    'the POSTMAN in his cap, with his letter bag, hands a letter to a girl who has come out of her door. At the end two children run in to the six with red heart balloons, everybody waves and the lesson says thank you. ' +
    'Words and layout both come from tools/build/helpers.js, and the figures that lift an arm from tools/build/helperfigures.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps; heaviest step ${heaviest.toLocaleString('en')} triangles, budget ${BUDGET.triangles.toLocaleString('en')} / ${BUDGET.drawCalls} calls`);
