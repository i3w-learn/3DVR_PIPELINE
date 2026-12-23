#!/usr/bin/env node
/**
 * Count up to ten, then back from ten to zero, at a rocket launch site by the
 * sea, and learn that zero means nothing.
 *
 *   node tools/build/countdown.js    rewrites app/stages/launchsite.json
 *                                    and app/lessons/math-lkg-countdown-zero.json
 *
 * The child stands on the sand of a launch site. Ahead, by the sea, a rocket
 * stands on its concrete pad beside a red steel tower. First the voice counts
 * up, one to ten, and the ten numbers come to stand in a row on the sand as
 * they are said. Then it counts back from ten, each number coming up big
 * beside the rocket as it is said and going from the row, until the row is
 * empty. An arrow over the row shows which way the count is going: it points
 * right and goes from number to number as the count goes up, turns round, and
 * points left and goes back along the row as the count comes down. At
 * "Zero!" fire lights under the rocket, smoke rolls out over the
 * pad and the rocket climbs into the sky until it is gone: now there are zero
 * rockets.
 * Then two more ways of seeing zero, close to the child: three mangoes are
 * taken out of a basket one by one until it is empty, and two birds fly from
 * their nest one by one until it is empty.
 *
 * The sheet asked for: LKG Maths "Counting backwards 10 to 1" and "Concept of zero".
 *
 * WHEN each number comes up, and when each mango and bird goes, is written
 * here, in seconds from the start of its step (`beat`), and played by
 * `perform` (app/src/behaviours/perform.js). The voice is written to the same
 * beat. If a recorded line runs slower or faster, change the beat, not the words.
 *
 * Three of the clips were not recorded for this lesson but cut from clips that
 * were, on 22 December 2026, when there was no voice engine to hand: the count
 * up is the end of math-ukg-tens-ones-s02 ("…let us count them: one, two, …
 * ten!"), and "Hello kids! The rocket is ready to fly." and "Let us count back
 * from ten!" are the two halves of this lesson's old first line. The count up
 * was also brought to one pace in the four languages (English and Hindi a
 * tenth slower, Marathi and Odia a tenth faster), so that one `beat` fits all
 * of them to about a fifth of a second. raw/audio/<lang>.json says so for each.
 *
 * The launch itself is drawn by app/src/builders/launchsite.js: the tower,
 * the flame and the smoke. The rocket's climb is written twice to the same
 * sum (`climbed`): once here as the rocket's path, once there for the flame
 * under it, so they stay together.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'math-lkg-countdown-zero';
const STAGE = 'launchsite';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };
const round = (v) => Number(v.toFixed(3));
const TINY = 0.0001;

/* ------------------------------------------------------- the place -- */

/** The launch pad: where its middle stands, how high its top is, and the rocket on it. */
const PAD = { x: 7, z: -24, top: 0.7 };
const ROCKET = { tall: 15, climb: 5, rise: 9 };
const TOWER = { height: 18, off: 5.2, reach: 2.6, arms: '7,13' };

const props = [
  // The sea behind the pad, and its shore.
  {
    build: 'waterbody', params: { shape: 'river', length: 300, width: 120, color: '#3390a4', flow: 0.05, mud: '#d2c19a', swell: 0.07 },
    position: '0 0 -102', castShadow: false, contact: false,
  },
  { build: 'shore', params: { length: 280, reach: 3.0, period: 7.5 }, position: '0 0 -42', castShadow: false, contact: false },

  // The pad and its tower, the tower on the far side of the rocket from the middle of the view.
  {
    build: 'launchtower', params: { height: TOWER.height, pad: PAD.top, off: TOWER.off, reach: TOWER.reach, arms: TOWER.arms },
    position: at(PAD.x, 0, PAD.z), rotation: '0 180 0', contact: false,
    _comment: 'Turned round so the tower stands on the right of the rocket, away from the numbers.',
  },

  // Launch control on the left: a long low white building, a water tower, and the flag.
  {
    build: 'building', params: { floors: 2, width: 16, depth: 8, windows: 7, veranda: false, wall: '#eef0ee', trim: '#1f4e8c', roof: '#cfd3d6', glass: '#6f97b8' },
    position: '-17 0 -18', rotation: '0 55 0', contact: false,
  },
  { build: 'flagpole', params: { height: 8 }, position: '-6 0 -12', contact: false },

  // The hall where rockets are put together, on the right, far back.
  {
    build: 'building', params: { floors: 4, width: 14, depth: 12, windows: 0, veranda: false, wall: '#f1f1ec', trim: '#9a2b24', roof: '#c9c9c4', glass: '#8aa3b8' },
    position: '22 0 -14', rotation: '0 -70 0', contact: false,
  },

  // A low fence between the watchers' sand and the pad.
  ...[-7.5, -4.6, -1.7, 1.2, 4.1, 7, 9.9, 12.8].map((x) => ({ model: need('realfence'), position: at(x, 0, -11), contact: false })),

  // Behind the child: the bus that brought the watchers, and a chaat cart.
  { model: need('realbuslight'), position: '-7 0 10', rotation: '0 75 0', contact: false },
  { model: need('realchaatcartlight'), position: '5 0 7', rotation: '0 -150 0', contact: false },

  // The lighthouse far along the coast, palms near and far, and the dunes behind the child.
  { model: need('reallighthouse'), position: '-46 0 -44', contact: false },
  { model: need('realpalmtree'), position: '-9 0 -3', rotation: '0 140 0', scale: '0.85 0.85 0.85' },
  { model: need('realpalmtree'), position: '10 0 -5', rotation: '0 -40 0', scale: '0.9 0.9 0.9' },
  { model: need('realpalmtree'), position: '14 0 2', rotation: '0 70 0', scale: '0.95 0.95 0.95' },
  {
    build: 'dunes', params: { radius: 110, inner: 24, height: 3.4, arc: 210, facing: 180, seed: 3 },
    position: '0 0 0', castShadow: false, contact: false,
  },
  {
    build: 'treeline', params: { model: 'realpalmfar', count: 9, inner: 30, outer: 50, arc: 170, facing: 180, height: 8, seed: 5 },
    position: '0 0 0', castShadow: false, contact: false,
  },
];

const stage = {
  id: STAGE,
  _comment:
    'A rocket launch site by the sea. The child stands on the sand where people watch from, behind a low fence. Ahead, with the sea behind it, a rocket stands on a round concrete pad beside a red steel tower; ' +
    'launch control and the flag on the left, the big white hall where rockets are put together on the right, a lighthouse far along the coast, palms, and dunes behind the child. ' +
    'Sand, sea and sky: no green field (Manas, 16 December 2026). Made for the countdown lesson. WRITTEN BY tools/build/countdown.js: change the place there, not here.',
  sky: { hdri: 'beach.jpg', intensity: 0.5, _comment: 'Dimmed so the sun, not the sky, lights the place: that is what makes a shadow dark.' },
  ground: { color: 'sand_color.jpg', normal: 'sand_normal.jpg', rough: 'sand_rough.jpg', ao: 'sand_ao.jpg', repeat: 40 },
  sun: {
    position: '-10 12 7', color: '#fff2dc', intensity: 2.3,
    _comment: 'To the child\'s left and a little behind: the rocket, the tower and the things on the table all throw clear shadows to the right.',
  },
  light: { sky: '#d6e8f4', ground: '#e0d2ab', intensity: 0.28 },
  fog: { color: '#e3e3de', near: 60, far: 200 },
  shadows: true,
  shadow: { extent: 22, mapSize: 3072, centre: '3 0 -13', contactLift: 0.02, _comment: 'Wide enough for the rocket and its tower 24 metres out, and the table close by.' },
  start: { position: '0 1.25 0.2', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

/** Where a number hangs: left of the rocket, near enough to read. The Hindi card under it. */
const WHERE = {
  word: { x: -1.4, y: 2.55, z: -5.6, most: 1.3, widest: 3.2 },
  hindi: { y: 1.62, height: 0.42 },
};

/** Ink for the numbers, turn by turn from ten down. None is yellow: the card under them is. */
const INKS = ['#d6332b', '#1c5fc0', '#2f8f3a', '#7b2fb5', '#c2185b', '#00756b', '#b4531c'];
/** A number's own ink, the same in the row and beside the rocket. */
const inkOf = (n) => INKS[(10 - n) % INKS.length];
const TITLE_INK = '#1c5fc0';
const ZERO_INK = '#d6332b';

const HINDI = { 10: 'दस', 9: 'नौ', 8: 'आठ', 7: 'सात', 6: 'छह', 5: 'पाँच', 4: 'चार', 3: 'तीन', 2: 'दो', 1: 'एक', 0: 'शून्य' };

/** The count up, in one breath: the second each number, one to ten, comes to stand in the row. */
const UP = {
  beat: [0.2, 0.7, 1.35, 1.9, 2.5, 3.15, 3.7, 4.45, 4.95, 5.35],
  say: { en: 'One, two, three, four, five, six, seven, eight, nine, ten!', hi: 'एक, दो, तीन, चार, पाँच, छह, सात, आठ, नौ, दस!' },
};
/** "Let us count back from ten!": the second the ten in the row jumps. */
const BACK = { beat: 1.0, say: { en: 'Let us count back from ten!', hi: 'चलो दस से उल्टी गिनती गिनें!' } };

/** The count back, step by step: which numbers each step says, and the second each comes up. */
const COUNT = [
  { numbers: [10, 9, 8], beat: [0.1, 0.8, 1.3], say: { en: 'Ten. Nine. Eight.', hi: 'दस। नौ। आठ।' } },
  { numbers: [7, 6, 5, 4], beat: [0.1, 0.9, 1.6, 2.1], say: { en: 'Seven. Six. Five. Four.', hi: 'सात। छह। पाँच। चार।' } },
  { numbers: [3, 2, 1], beat: [0.1, 0.85, 1.5], say: { en: 'Three. Two. One.', hi: 'तीन। दो। एक।' } },
];

const HELLO = { key: 'Title', word: 'COUNTDOWN', hindi: 'उल्टी गिनती', say: { en: 'Hello kids! The rocket is ready to fly.', hi: 'नमस्ते बच्चो! रॉकेट उड़ने के लिए तैयार है।' } };
const BLAST = { ignite: 0.7, lift: 1.7, say: { en: 'Zero! Blast off! Up goes the rocket!', hi: 'शून्य! रॉकेट ऊपर उड़ चला!' } };
const GONE = { say: { en: 'Where is the rocket? It has gone up into the sky. Now there are zero rockets here. Zero means nothing.', hi: 'रॉकेट कहाँ है? वह आसमान में उड़ गया। अब यहाँ शून्य रॉकेट हैं। शून्य का मतलब है कुछ नहीं।' } };
const MANGOES = { beat: [2.9, 3.45, 3.95], say: { en: 'Here is a basket with three mangoes. One, two, three.', hi: 'यह टोकरी है, इसमें तीन आम हैं। एक, दो, तीन।' } };
const TAKEOUT = { beat: [1.7, 2.1, 2.5], say: { en: 'Let us take them out. Two. One. Zero! The basket is empty.', hi: 'चलो इन्हें बाहर निकालें। दो। एक। शून्य! टोकरी खाली है।' } };
const NEST = { beat: [2.3, 3.6], say: { en: 'Two birds sit in the nest. One flies away. The other flies away. Zero birds! The nest is empty.', hi: 'घोंसले में दो चिड़ियाँ बैठी हैं। एक उड़ गई। दूसरी भी उड़ गई। शून्य चिड़ियाँ! घोंसला खाली है।' } };
const BYE = { say: { en: 'Well done, kids! We counted back from ten to zero. Zero means nothing!', hi: 'शाबाश बच्चो! हमने दस से शून्य तक उल्टी गिनती गिनी। शून्य का मतलब है कुछ नहीं!' } };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6000, up: 8500, back: 5500, count: 5500, blast: 12000, gone: 10000, things: 9000, bye: 8500 };

const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, WHERE);
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const ids = (list) => list.map((one) => one.id);
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

/** Parse an "x y z" position back into numbers. */
const xyz = (text) => text.split(' ').map(Number);

/**
 * A number that comes up at second `from` of its step and goes at `to` (or
 * stays, if `to` is left out): its letters and its Hindi card, each too small
 * to see until then. They appear where they stand; they do not fall in.
 */
function number(key, n, ink, from, to) {
  const made = sign(key, String(n), HINDI[n], ink);
  for (const one of made) {
    if (one.build === 'letter3d') one.params.drop = 0;
    delete one.arrive;
    const where = xyz(one.position);
    const p = (t, size) => ({ t: round(t), at: where, yaw: 0, size, stop: true });
    const path = [p(0, TINY)];
    if (from > 0) path.push(p(from, TINY));
    path.push(p(from + 0.25, 1));
    if (to !== undefined) path.push(p(to - 0.2, 1), p(to, TINY));
    one.perform = { path };
  }
  return made;
}

/**
 * The row: the ten numbers standing on the sand between the child and the
 * fence, one on the child's left to ten on the right, each as tall as a
 * child's knee and throwing its own shadow.
 */
const ROW = { z: -6, apart: 0.9, tall: 0.66, thick: 0.2, ten: 0.22 };
/** Ten is two figures wide: it stands a little further off, and the whole row a little to the left to stay in the middle. */
const rowAt = (n) => [round((n - 5.5) * ROW.apart + (n === 10 ? ROW.ten : 0) - ROW.ten / 2), 0, ROW.z];

/** One number of the row. `path` is how it moves in its step; with none it stands still. */
function inRow(id, n, path) {
  return {
    id, build: 'letter3d', contact: false,
    params: { char: String(n), height: ROW.tall, depth: ROW.thick, drop: 0, color: inkOf(n), float: false, shadow: false, spacing: SPACING },
    position: at(...rowAt(n)),
    ...(path ? { perform: { path } } : {}),
  };
}
const rowPoint = (n) => (t, size, lift = 0) => ({ t: round(t), at: [rowAt(n)[0], lift, ROW.z], yaw: 0, size, stop: true });

/** A number that comes to stand in the row at second `t` of its step: it grows out of the sand, a little too big, and settles. */
function comesUp(n, t) {
  const p = rowPoint(n);
  return inRow(`up${n}`, n, [p(0, TINY), p(t, TINY), p(t + 0.16, 1.2), p(t + 0.32, 1)]);
}

/** A number standing in the row that jumps twice at second `t`: here is where the count back begins. */
function jumps(n, t) {
  const p = rowPoint(n);
  return inRow(`jump${n}`, n, [p(0, 1), p(t, 1), p(t + 0.16, 1, 0.3), p(t + 0.32, 1), p(t + 0.48, 1, 0.3), p(t + 0.64, 1)]);
}

/** A number that leaves the row at second `t`, as it is counted: a small hop (it stays under the arrow), and it is gone. */
function goes(n, t) {
  const p = rowPoint(n);
  return inRow(`go${n}`, n, [p(0, 1), p(t, 1), p(t + 0.18, 1.1, 0.25), p(t + 0.45, TINY, 0.45)]);
}

/** The numbers still standing in the row, one to `most`. Not ten: it only ever jumps or goes, and a thing no step shows is shown by all of them. */
const standing = Array.from({ length: 9 }, (_, i) => inRow(`row${i + 1}`, i + 1));
const stillThere = (most) => standing.slice(0, most);

/**
 * The arrow over the row: which way the count is going. It points to the
 * child's right while the count goes up and to the left while it comes back,
 * and it goes from number to number with the voice.
 */
const ARROW = { long: 1.5, y: 1.28, color: '#ff7a00', takes: 0.28 };
/** Where the arrow's tip is when the arrow is over number `n`: `way` is 1 pointing right, -1 pointing left. */
const over = (n, way) => [round(rowAt(n)[0] + (way * ARROW.long) / 2), ARROW.y, ROW.z];
const stay = (t, where, size = 1) => ({ t: round(t), at: where, yaw: 0, size, stop: true });
function arrow(id, way, path) {
  return {
    id, build: 'partarrow', contact: false, castShadow: false,
    params: { length: ARROW.long, from: way > 0 ? 180 : 0, color: ARROW.color, nudge: 0.1 },
    position: at(...path[0].at),
    perform: { path },
  };
}

/* The rocket, standing on its pad: the same model twice, once still (the count) and once that climbs (the launch). */
const rocketScale = round(ROCKET.tall / library[need('realrocket')].height);
const foot = [PAD.x, PAD.top, PAD.z];
const rocket = { id: 'rocket', model: 'realrocket', position: at(...foot), scale: at(rocketScale, rocketScale, rocketScale), contact: false };

/** The rocket's climb: still until `lift`, then faster and faster (the same sum as launchsite.js `climbed`). */
function climbPath() {
  const path = [{ t: 0, at: foot, yaw: 0, stop: true }, { t: BLAST.lift, at: foot, yaw: 0, stop: true }];
  for (let s = 0.4; s <= ROCKET.rise + 0.001; s += 0.4) {
    const y = PAD.top + 0.5 * ROCKET.climb * s * s;
    path.push({ t: round(BLAST.lift + s), at: [PAD.x, round(y), PAD.z], yaw: 0 });
  }
  // Gone: too far up to see, and then not there at all.
  const last = path[path.length - 1];
  path.push({ t: round(last.t + 0.3), at: last.at, yaw: 0, size: TINY, stop: true });
  return path;
}
const rocketGo = { ...rocket, id: 'rocketGo', perform: { path: climbPath() } };
const fire = {
  id: 'fire', build: 'rocketfire', contact: false, castShadow: false,
  params: { ignite: BLAST.ignite, lift: BLAST.lift, climb: ROCKET.climb, nozzle: 1.4, flame: 6, puffs: 24, spread: 15 },
  position: at(...foot),
};
objects.push(rocket, rocketGo, fire);

// "Hello kids!": the title, and the rocket waiting on its pad.
// Up against the sky, in orange: at the numbers' height and in blue it hung across the blue-striped office and the flagpole, and was hard to read.
const title = sign(HELLO.key, HELLO.word, HELLO.hindi, '#e8590c', { most: 0.62, widest: 3.6, y: 0.95, x: 0.5 });
objects.push(...title);
step(HELLO.say, LENGTH.hello, { show: [...ids(title), rocket.id] });

// The count up: each number comes up big beside the rocket as it is said, and comes to stand in the row.
{
  const shown = [];
  UP.beat.forEach((t, i) => {
    const n = i + 1;
    const made = [...number(`Up${n}`, n, inkOf(n), t, UP.beat[i + 1]), comesUp(n, t)];
    objects.push(...made);
    shown.push(...ids(made));
  });
  // The arrow points right, and goes to each number as it comes up.
  const path = [stay(0, over(1, 1), TINY), stay(0.15, over(1, 1))];
  UP.beat.forEach((t, i) => { if (i > 0) path.push(stay(t, over(i, 1)), stay(t + ARROW.takes, over(i + 1, 1))); });
  const goingUp = arrow('arrowUp', 1, path);
  objects.push(goingUp);
  step(UP.say, LENGTH.up, { show: [...shown, goingUp.id, rocket.id] });
}

// "Let us count back from ten!": the whole row stands, and its ten jumps.
objects.push(...standing);
const tenJumps = jumps(10, BACK.beat);
objects.push(tenJumps);
// The arrow has turned round. It runs once along the whole row, ten to one, to show the way back, and comes to wait over the ten.
const turned = arrow('arrowTurn', -1, [
  stay(0, over(10, -1), TINY), stay(0.2, over(10, -1)), stay(BACK.beat + 1, over(10, -1)), stay(BACK.beat + 2.8, over(1, -1)),
  stay(4.4, over(1, -1)), stay(4.6, over(1, -1), TINY), stay(4.7, over(10, -1), TINY), stay(4.9, over(10, -1)),
]);
objects.push(turned);
step(BACK.say, LENGTH.back, { show: [...ids(stillThere(9)), tenJumps.id, turned.id, rocket.id] });

// The count back: each number comes up as it is said and goes as the next one comes, and it leaves the row.
for (const part of COUNT) {
  const shown = [];
  part.numbers.forEach((n, i) => {
    const next = part.beat[i + 1];
    const made = [...number(`N${n}`, n, inkOf(n), part.beat[i], next), goes(n, part.beat[i])];
    objects.push(...made);
    shown.push(...ids(made));
  });
  const least = part.numbers[part.numbers.length - 1];
  // The arrow points left: as a number is said and goes, the arrow moves on to the one below it. After one it points at nothing.
  const path = [stay(0, over(part.numbers[0], -1))];
  part.numbers.forEach((n, i) => path.push(stay(part.beat[i], over(n, -1)), stay(part.beat[i] + ARROW.takes, over(n - 1, -1))));
  const goingBack = arrow(`arrowBack${part.numbers[0]}`, -1, path);
  objects.push(goingBack);
  step(part.say, LENGTH.count, { show: [...ids(stillThere(least - 1)), ...shown, goingBack.id, rocket.id] });
}

// "Zero! Blast off!": the zero comes up, fire under the rocket, smoke over the pad, and up it goes.
const zeroBlast = number('Blast0', 0, ZERO_INK, 0.2);
objects.push(...zeroBlast);
step(BLAST.say, LENGTH.blast, { show: [...ids(zeroBlast), rocketGo.id, fire.id] });

// "Zero rockets here": the empty pad, and the zero.
const zeroGone = number('Gone0', 0, ZERO_INK, 0.2);
objects.push(...zeroGone);
step(GONE.say, LENGTH.gone, { show: ids(zeroGone) });

/* ---------------------------------------------- zero, close to the child -- */

/** The watchers' table on the sand, just in front of the child, for the basket and its mangoes. Knee high, so the child looks down into the basket and sees the mangoes in it. */
const TABLE = { z: -2.1, scale: [1.05, 0.58, 0.7] };
const TOP = round(library[need('realwoodtable')].height * TABLE.scale[1]);
const table = { id: 'table', model: 'realwoodtable', position: at(0, 0, TABLE.z), scale: TABLE.scale.map(n3).join(' '), contact: false };

const BASKET = { x: -0.28, k: 2.3 };
const basketBox = library[need('realbasketlight')];
const basket = { id: 'basket', model: 'realbasketlight', position: at(BASKET.x, TOP, TABLE.z), scale: at(BASKET.k, BASKET.k, BASKET.k), contact: false };
const BASKET_HIGH = round(basketBox.height * BASKET.k);

/** The three mangoes: where each lies in the basket, and where it is put down on the table. */
const MANGO = { k: 1.9 };
const inBasket = [
  [round(BASKET.x - 0.15), round(TOP + BASKET_HIGH * 0.55), round(TABLE.z + 0.05)],
  [round(BASKET.x + 0.02), round(TOP + BASKET_HIGH * 0.62), round(TABLE.z - 0.06)],
  [round(BASKET.x + 0.17), round(TOP + BASKET_HIGH * 0.55), round(TABLE.z + 0.06)],
];
const onTable = [[0.32, TOP, TABLE.z], [0.52, TOP, TABLE.z + 0.04], [0.72, TOP, TABLE.z - 0.02]].map((p) => p.map(round));
const YAWS = [20, -35, 70];

/** A mango in the basket that gives a little hop as it is counted (step "three mangoes"). */
function countedMango(i) {
  const home = inBasket[i];
  const up = [home[0], round(home[1] + 0.12), home[2]];
  const t = MANGOES.beat[i];
  const p = (time, where) => ({ t: round(time), at: where, yaw: YAWS[i], stop: true });
  return {
    id: `mango${i + 1}`, model: 'realmango', position: at(...home), scale: at(MANGO.k, MANGO.k, MANGO.k), contact: false,
    perform: { path: [p(0, home), p(t, home), p(t + 0.18, up), p(t + 0.36, home)] },
  };
}

/** A mango taken out of the basket and put down on the table at its beat (step "take them out"). */
function takenMango(i) {
  const home = inBasket[i];
  const there = onTable[i];
  const t = TAKEOUT.beat[i];
  const p = (time, where, more = {}) => ({ t: round(time), at: where, yaw: YAWS[i], stop: true, ...more });
  return {
    id: `mangoOut${i + 1}`, model: 'realmango', position: at(...home), scale: at(MANGO.k, MANGO.k, MANGO.k), contact: false,
    perform: { path: [p(0, home), p(t, home, { arc: 0.3 }), p(t + 0.6, there)] },
  };
}

const counted = [0, 1, 2].map(countedMango);
const three = number('Three', 3, INKS[3], 0.2);
objects.push(table, basket, ...counted, ...three);
step(MANGOES.say, LENGTH.things, { show: [table.id, basket.id, ...ids(counted), ...ids(three)] });

const taken = [0, 1, 2].map(takenMango);
// The number on the card follows the basket: three, then two, one, zero as each mango comes out.
const left = [
  number('Left3', 3, INKS[3], 0, TAKEOUT.beat[0] + 0.3),
  number('Left2', 2, INKS[4], TAKEOUT.beat[0] + 0.3, TAKEOUT.beat[1] + 0.3),
  number('Left1', 1, INKS[5], TAKEOUT.beat[1] + 0.3, TAKEOUT.beat[2] + 0.3),
  number('Left0', 0, ZERO_INK, TAKEOUT.beat[2] + 0.3),
].flat();
objects.push(...taken, ...left);
step(TAKEOUT.say, LENGTH.things, { show: [table.id, basket.id, ...ids(taken), ...ids(left)] });

/* The nest: on a tree stump to the right of the number, two crows in it, who fly off one after the other. */
const POST = { x: 0.7, z: -3.2, k: 1.1 };
const post = { id: 'stump', model: 'realstump2', position: at(POST.x, 0, POST.z), rotation: '0 30 0', scale: at(POST.k, POST.k, POST.k), contact: false };
const POST_TOP = round(library[need('realstump2')].height * POST.k);
const NESTK = 2.0;
const nest = { id: 'nest', model: 'realnest', position: at(POST.x, round(POST_TOP - 0.03), POST.z), scale: at(NESTK, NESTK, NESTK), contact: false };
const CROW = { k: 2.2, moves: {
  fly: { clip: 'root|TakeOff', from: 7.44, to: 8.31, speed: 1.7 },
  look: { clip: 'root|TakeOff', from: 0.2, to: 4.2, speed: 0.9 },
} };
const sitY = round(POST_TOP + 0.08);

/** A crow sitting in the nest, looking about, that takes off at `go` and flies away to the `side`. */
function crow(id, dx, yaw, go, side) {
  const home = [round(POST.x + dx), sitY, POST.z];
  const p = (t, where, more = {}) => ({ t: round(t), at: where, ...more });
  return {
    id, model: 'realcrow', position: at(...home), scale: at(CROW.k, CROW.k, CROW.k), contact: false,
    perform: {
      moves: CROW.moves,
      play: [{ t: 0, move: 'look' }, { t: go - 0.1, move: 'fly', fade: 0.15 }],
      path: [
        p(0, home, { yaw, stop: true }),
        p(go, home, { yaw, stop: true }),
        p(go + 0.6, [round(home[0] + side * 1.2), round(home[1] + 0.9), round(home[2] - 0.6)]),
        p(go + 1.6, [round(home[0] + side * 4.5), round(home[1] + 3), round(home[2] - 4)]),
        p(go + 2.8, [round(home[0] + side * 9), round(home[1] + 6), round(home[2] - 9)], { size: TINY }),
      ],
      bank: 0.4,
    },
  };
}
const crows = [crow('crowA', -0.2, 70, NEST.beat[0], -1), crow('crowB', 0.2, -70, NEST.beat[1], 1)];
const birdsLeft = [
  number('Birds2', 2, INKS[1], 0, NEST.beat[0] + 0.4),
  number('Birds1', 1, INKS[2], NEST.beat[0] + 0.4, NEST.beat[1] + 0.4),
  number('Birds0', 0, ZERO_INK, NEST.beat[1] + 0.4),
].flat();
objects.push(post, nest, ...crows, ...birdsLeft);
step(NEST.say, LENGTH.things, { show: [post.id, nest.id, ...ids(crows), ...ids(birdsLeft)] });

// Well done: the zero again, and the empty basket on the table.
step(BYE.say, LENGTH.bye, { show: [...ids(zeroGone), table.id, basket.id] });

/** The place has more different things than the checker's usual four, and the launch its own. */
const BUDGET = {
  triangles: 240000,
  drawCalls: 160,
  distinctProps: 12,
  why:
    'A launch site is known by its pad and red tower, launch control and the flag, the big hall, the fence the watchers stand behind, and the lighthouse, palms and dunes of the coast. ' +
    'The checker adds every step\'s things together (the rocket twice, the mangoes twice, both crows, the row of ten numbers three times over: coming, standing and going), but a step shows only its own: the rocket and the row, or the table and basket, or the stump and nest.',
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Counting up to ten, back from ten, and zero, at a rocket launch site by the sea. "Hello kids!" first, under COUNTDOWN, with the rocket waiting on its pad. ' +
    'Then the count up in one step (asked for on 22 December 2026: first one to ten, then ten, nine, eight): each number comes up big with its Hindi card as it is said, and comes to stand in a row of ten on the sand. "Let us count back from ten!", and the ten in the row jumps. ' +
    'Then the count back in three steps (10 9 8; 7 6 5 4; 3 2 1), each number coming up big as it is said and hopping out of the row, so the row is empty at one. An orange arrow over the row shows the way the count goes: pointing right and moving one to ten on the way up, pointing left and moving ten to one on the way back. At "Zero! Blast off!" fire lights under the rocket, smoke rolls over the pad and the rocket climbs until it is gone; ' +
    'the next step shows the empty pad: zero rockets. Then zero close by: three mangoes counted in a basket, taken out one by one as the number goes 3, 2, 1, 0; two crows in a nest fly off one after the other, 2, 1, 0. ' +
    'Covers the sheet\'s LKG Maths "Counting backwards 10 to 1" and "Concept of zero". When each number comes up and each mango and bird goes is written in tools/build/countdown.js (`beat`), to the pace of the voice: change it there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
