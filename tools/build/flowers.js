#!/usr/bin/env node
/**
 * Lay the "names of flowers" lesson out on its own plain page.
 *
 *   node tools/build/flowers.js     rewrites app/lessons/evs-ukg-flowers.json
 *                                   and app/stages/phoolbagh.json
 *
 * The place is a page of one pale colour with one thing on it: a raised bed of
 * earth that curves round the child, a metre and a half from them, with a
 * small round pond set into it (app/stages/phoolbagh.json). Six plants stand
 * in the bed, left to right in the order the voice names them: rose,
 * sunflower, marigold, lotus (in the pond), hibiscus, jasmine.
 *
 * The flowers are made by hand (app/src/builders/flowerbed.js), as a picture
 * book draws them: each face turned to the child, each with the thing that
 * tells it from the others made large. They were six real flowers (models) in
 * six pots at the far end of a wooden platform in a garden of trees, a bench,
 * a boulder and a pond, with the name high over them in the sky; nothing
 * happened to any of them.
 *
 * Now the lesson is a story that is seen:
 *   "Flowers bloom on plants"         six small plants come up in the bed, each in bud
 *   "…its own colour"                 a butterfly comes and goes from bud to bud, and each bud it
 *                                     comes to swells and shows its colour
 *   "This is a rose"                  the rose's stem rises, its leaves unfold and its bud
 *                                     opens petal by petal; its name comes up beside it
 *   "The rose has thorns"             its thorns swell, one after another, up the stem, and a soft
 *                                     light touches each as it does
 *   "It smells lovely"                thick soft pink ribbons of scent curl up from it and fade
 *   "It turns its face to the sun"    it has opened facing the child; a round friendly sun comes out
 *                                     high to one side and climbs, and the sunflower's face turns to it
 *   "We make garlands from marigolds" a garland is strung beside it, flower by flower
 *   "The lotus grows in water"        it comes up high out of the pond, and rings spread on the water
 *   "It is our national flower"       it stands a little higher still in a warm light, and the flag of
 *                                     India comes up beside it
 *   "It is deep red"                  the hibiscus swells twice, as a heart beats, and a second one opens
 *   "These little white flowers…"     the jasmine's stars open one after another, and each swells in turn
 *   "…smell very sweet"               curls of scent rise from the bush
 *   "Flowers look best on the plant"  the whole bed in bloom, in full colour, every flower's head
 *                                     clear of the others, and the butterfly visiting each in turn
 *
 * Nothing is drawn round the flower that is named: it is BIG (it fills about
 * half the picture, its head as high as the child's eyes) and in full colour,
 * and the other plants are small and pale. A flower that has been named stays,
 * smaller, so the bed fills. Its name stands in ONE place for all six: beside
 * its head, on the side towards the middle of the page, on one line of the page.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`). They are
 * the words the lesson has always said, in the same order, so the clips
 * recorded for them (evs-ukg-flowers-s01.mp3 …) still belong to them.
 * Marathi and Odia come from raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'evs-ukg-flowers';
const STAGE = 'phoolbagh';

/** The one colour of the page. */
const PAGE = '#cfe6f7';
/** Where the child's eyes are. */
const EYE = { x: 0, y: 1.25, z: 0.2 };

/**
 * The bed: part of a ring round the child. `radius` is how far off its middle
 * line is, `half` how many degrees it goes round to each side, `wide` the
 * metres from its near edge to its far edge and `high` how tall it is: close,
 * and raised, so that a plant a metre tall in it has its head in front of the
 * child's eyes and fills half of what they see.
 */
const BED = { radius: 1.6, half: 36, wide: 0.6, high: 0.62, seed: 5, earth: '#96592e', soil: '#7d4a25', grass: '#6fc54a' };
/** The pond: how much nearer the child its middle is than the bed's middle line, and its radius. */
const POND = { near: 0.06, radius: 0.27 };
/** The top of the soil, where the plants stand (the bed is a little higher along its middle), and the top of the water. */
const SOIL = BED.high + 0.016;
const WATER = BED.high + 0.032;

const DEG = Math.PI / 180;
/** A place on the floor: `deg` round from straight ahead (the child's right is more), `far` metres from the child. */
const round = (deg, far = BED.radius) => [EYE.x + far * Math.sin(deg * DEG), EYE.z - far * Math.cos(deg * DEG)];

/**
 * Names, and the things that are shown with a flower (the sun, the garland),
 * stand on one flat sheet square to the way the child faces, this far in
 * front of them: about as far off as the plants, so a name is beside its
 * flower for both eyes.
 */
const SHEET = 1.42;
const sheetZ = EYE.z - SHEET;

/**
 * The teacher's flat picture: 1280 by 720, eighty degrees from top to bottom,
 * and the words of the lesson over everything below line 580. `F` is the
 * dots across a thing a metre wide a metre off. Used only to print, at the
 * end, how big each flower is in that picture.
 */
const F = 360 / Math.tan(40 * DEG);
const BAR = 580;

/**
 * A name: how tall its letters are, how tall the Hindi card under it is and
 * the gap between the two, in metres: one size for every flower's name.
 * `TITLE` is the lesson's own name on the first step.
 */
const NAME = { tall: 0.115, card: 0.15, gap: 0.035 };
const TITLE = { tall: 0.2, card: 0.22, gap: 0.045 };
const CARD = '#fff8e2';
/**
 * Where every flower's name stands: on one line of the page (`row`, how far
 * above the child's eyes the middle of the word and card is for each metre
 * off: a little above eye level, where the heads of the flowers are), and
 * `gap` clear of the edge of the flower's head (as much to the side for each
 * metre off), on the side of it that is towards the middle of the page.
 */
const NAMES = { row: 0.175, gap: 0.06 };

/**
 * The flowers, in the order the lesson names them, which is also their order
 * in the bed from the child's left. `at` is where each stands, in degrees
 * round from straight ahead, and `far` how much farther off than the bed's
 * middle line: the tall ones stand back and the low ones forward, so that a
 * leaf of one never runs through a leaf of the next.
 *
 * `size` is how many times its own size it is drawn while it is named: big
 * enough to fill a little over half the picture, with a head some forty to
 * fifty centimetres across. `rest` is the share of that it is drawn at once it
 * has been named and stands back for the next (low enough to be under the line
 * the names stand on), and `finale` on the last step, when the whole bed is
 * the picture: the sizes that keep every head clear of its neighbours', the
 * tall ones behind.
 *
 * `head` is where its head is, in its own measures at its own size 1 (metres
 * right of its stem, metres up, and half its width), `top` how tall it is,
 * `perch` where the butterfly sits on it and `bud` where it sits on its bud.
 * `fact` is the second of its step the voice comes to what is said about it.
 */
const FLOWERS = [
  {
    id: 'rose', word: 'ROSE', hindi: 'गुलाब', color: '#d81f26', at: -33, far: 0, size: 1.0, rest: 0.6, finale: 0.8, length: 9000,
    head: { x: 0, y: 0.78, r: 0.25 }, top: 1.0, perch: [0, 0.99, 0.12], bud: [0, 0.49, 0.06],
    fact: 2.7, scent: 5.0, scentSize: 0.75, scentEdge: '#f48fb1', scentCore: '#ffe3ee',
    say: { en: 'This is a rose. The rose has thorns. It smells lovely.', hi: 'यह गुलाब है। गुलाब में काँटे होते हैं। इसकी ख़ुशबू बहुत अच्छी है।' },
  },
  {
    id: 'sunflower', word: 'SUNFLOWER', hindi: 'सूरजमुखी', color: '#d98e00', at: -20, far: 0.12, size: 0.88, rest: 0.52, finale: 1, length: 8500,
    head: { x: 0, y: 1.1, r: 0.32 }, top: 1.42, perch: [0, 1.41, 0.1], bud: [0, 0.68, 0.08],
    fact: 2.6,
    say: { en: 'This is a sunflower. It turns its face to the sun.', hi: 'यह सूरजमुखी है। यह सूरज की तरफ़ मुँह करता है।' },
  },
  {
    id: 'marigold', word: 'MARIGOLD', hindi: 'गेंदा', color: '#ef6c00', at: -8.5, far: -0.1, size: 1.2, rest: 0.58, finale: 0.7, length: 8500,
    head: { x: 0, y: 0.72, r: 0.3 }, top: 0.93, perch: [0, 0.93, 0.1], bud: [0, 0.5, 0.06],
    fact: 2.9,
    say: { en: 'This is a marigold. We make garlands from marigolds.', hi: 'यह गेंदा है। गेंदे की माला बनती है।' },
  },
  {
    id: 'lotus', word: 'LOTUS', hindi: 'कमल', color: '#d9408a', at: 9, far: -POND.near, size: 1.0, rest: 0.54, finale: 0.6, length: 10000,
    head: { x: 0, y: 0.93, r: 0.3 }, top: 1.14, perch: [0.02, 1.14, 0.16], bud: [0, 0.56, 0.04],
    fact: 2.5, fact2: 5.3,
    say: { en: 'This is a lotus. The lotus grows in water. It is our national flower.', hi: 'यह कमल है। कमल पानी में खिलता है। यह हमारा राष्ट्रीय फूल है।' },
  },
  {
    id: 'hibiscus', word: 'HIBISCUS', hindi: 'गुड़हल', color: '#b71c1c', at: 20.5, far: 0.12, size: 1.12, rest: 0.56, finale: 0.96, length: 8500,
    head: { x: -0.05, y: 0.84, r: 0.21 }, top: 1.04, perch: [-0.05, 1.04, 0.1], bud: [-0.03, 0.52, 0.06],
    fact: 2.9,
    say: { en: 'This is a hibiscus. It is deep red.', hi: 'यह गुड़हल है। इसका रंग गहरा लाल है।' },
  },
  {
    id: 'jasmine', word: 'JASMINE', hindi: 'चमेली', color: '#12863a', at: 34, far: -0.04, size: 1.0, rest: 0.6, finale: 0.72, length: 9000,
    head: { x: 0, y: 0.72, r: 0.34 }, top: 0.93, perch: [0, 0.9, 0.14], bud: [0.01, 0.52, 0.12],
    fact: 2.5, scent: 4.6, scentSize: 0.75, scentEdge: '#efc862', scentCore: '#fffbe4',
    say: { en: 'This is jasmine. These little white flowers smell very sweet.', hi: 'यह चमेली है। ये छोटे सफ़ेद फूल बहुत महकते हैं।' },
  },
];

/** How big the small plants are drawn on the first step, when they are the picture, and while each waits for its own step. */
const EARLY = 1.2;
const WAIT = 0.85;

const HELLO = {
  length: 10000,
  say: {
    en: 'Hello kids! Flowers bloom on plants. Every flower has its own colour and its own smell.',
    hi: 'नमस्ते बच्चो! फूल पौधों पर खिलते हैं। हर फूल का अपना रंग और अपनी ख़ुशबू होती है।',
  },
  /** The lesson's name, over the middle of the bed (how high the middle of the word and card is, as the names' line is given), and the second it comes. */
  title: { word: 'FLOWERS', hindi: 'फूल', color: '#c2185b', row: 0.44, comes: 0.9 },
  /** The small plants come up one after another from this second; the butterfly comes to the first bud at `wave` and to each next one `waveEach` later, and each bud it comes to shows its colour. */
  comes: 1.5, each: 0.25, wave: 3.7, waveEach: 0.82,
};

const LAST = {
  length: 9000,
  say: {
    en: 'Flowers look best on the plant. We do not pluck them for no reason.',
    hi: 'फूल पौधे पर ही सुंदर लगते हैं। हम उन्हें बेवजह नहीं तोड़ते।',
  },
  /** The butterfly comes to the first flower at this second, and to each next one `each` later; it sits on each for `sits`. */
  comes: 1.0, each: 1.32, sits: 0.5,
};

/** The second of its step a flower's name comes up at: as it is named. */
const NAMED = 0.9;

/**
 * The sun the sunflower turns to: where it ends up on the sheet (metres right
 * of the child's middle, and up: high to the child's left, clear of the
 * flower and of its name), how far it climbs to get there, the second it comes
 * and how long it climbs for.
 */
const SUN = { at: [-1.05, 2.06], rise: [0.14, 0.22], radius: 0.16, comes: 2.9, over: 3.4 };

/** The garland of marigolds: where its knot is on the sheet, how wide and long it is, the second it comes and the second its first flower is strung. */
const GARLAND = { at: [-0.9, 1.95], wide: 0.42, drop: 0.5, count: 15, flower: 0.108, comes: 2.8, strung: 3.2, each: 0.13 };

/**
 * The flag: where its pole stands (degrees round, and metres from the child:
 * on the grass at the back of the bed, between the two small plants there),
 * how tall the pole is, how wide the flag, and the second it comes.
 */
const FLAG = { at: 26.5, far: BED.radius + 0.2, height: 1.2, wide: 0.54, comes: 5.3 };

/** The butterfly: metres from wing tip to wing tip. */
const BUTTERFLY = { size: 0.2 };

const font = await loadFont();
const tables = await loadTables();
const ids = (things) => things.map((one) => one.id);
const r3 = (v) => Number(n3(v));
const cap = (text) => text[0].toUpperCase() + text.slice(1);

/**
 * Where a point of a plant is in the world. `local` is in the plant's own
 * measures at its own size 1 (metres to the child's right of its foot, up,
 * and towards the child); `scale` is how big the plant is drawn.
 */
function world(flower, [lx, ly, lz = 0], scale = flower.size) {
  const [x, z] = round(flower.at, BED.radius + flower.far), a = flower.at * DEG;
  return [x + scale * (lx * Math.cos(a) - lz * Math.sin(a)), (flower.id === 'lotus' ? WATER : SOIL) + scale * ly, z + scale * (lx * Math.sin(a) + lz * Math.cos(a))];
}
/** As the child sees a place: how far right of straight ahead and how far above their eyes it is, for each metre it is off. */
const seen = ([x, y, z]) => [(x - EYE.x) / (EYE.z - z), (y - EYE.y) / (EYE.z - z)];
/** The same, as a dot of the teacher's flat picture. */
const dot = (place) => { const [right, up] = seen(place); return [640 + F * right, 360 - F * up]; };

/* ------------------------------------------------------- the place -- */

const pondAt = FLOWERS.find((one) => one.id === 'lotus').at;
const stage = {
  id: STAGE,
  _comment:
    'The page the names of flowers are taught on: one pale sky blue all round, overhead and underfoot, and one thing on it, a raised bed of earth that curves round the child a metre and a half from them (the `baghbed` builder): ' +
    'brown soil along its middle, soft grass along its edges, a lip of turf over its side, and a small round pond set into it for the lotus. The lesson stands six plants in it, left to right in the order they are named. ' +
    'No fence, tree, hut or hill: the flowers are the only things to look at. ' +
    'Drawn by app/src/builders/studio.js and flowerbed.js. WRITTEN BY tools/build/flowers.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.75 },
  sun: {
    position: '-6.5 9 7.5', color: '#fff6e6', intensity: 2.1,
    _comment: 'To the child\'s left and a little behind them: the faces of the flowers, which are turned to the child, are in the light.',
  },
  light: { sky: '#f4faff', ground: '#bcd9ee', intensity: 0.3 },
  shadows: true,
  shadow: { extent: 9, mapSize: 3072, centre: at(0, 0, EYE.z - BED.radius), contact: 0.3, contactLift: 0.012, _comment: 'Everything stands within a few metres of the child, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: at(EYE.x, EYE.y, EYE.z), facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#3d5f7a', strength: 0.45 } },
    {
      build: 'baghbed', position: at(EYE.x, 0, EYE.z), contact: false, castShadow: false,
      _comment: 'The bed, curving round where the child is. Its top is at a seated child\'s chest, so the flowers on it are in front of their eyes. It throws no shadow: on a plain floor that is a patch a child cannot name.',
      params: {
        radius: BED.radius, half: BED.half, wide: BED.wide, high: BED.high, seed: BED.seed, earth: BED.earth, soil: BED.soil, grass: BED.grass,
        places: FLOWERS.filter((one) => one.id !== 'lotus').map((one) => one.at).join(' '),
        pond: `${pondAt} ${POND.near} ${POND.radius}`,
      },
    },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

/** How wide a word is, in metres, in letters `tall` metres high. */
const wide = (text, tall) => tall / letterHeight(font, text, Infinity, 1);

/** As good as not there: a thing that has not come yet. */
const TINY = 0.001;
/** Long after any step has ended. */
const ALWAYS = 120;

/**
 * Not there until second `t` of each step that shows it; then it grows, a
 * little too big, and settles. A step's seconds begin at nothing, so shown
 * again in a later step it comes up again at the same moment.
 */
function later(object, t) {
  const here = object.position.split(' ').map(Number);
  const yaw = Number((object.rotation ?? '0 0 0').split(' ')[1]);
  const place = (when, size) => ({ t: r3(when), at: here, yaw, size, stop: true });
  const from = Math.max(0.05, t);
  return { ...object, perform: { exact: true, path: [place(0, TINY), place(from, TINY), place(from + 0.24, 1.12), place(from + 0.4, 1), place(ALWAYS, 1)] } };
}

/**
 * A name: the word in solid letters and its Hindi on a card under it, on the
 * sheet, square to the way the child faces (a word turned towards them leans
 * in the picture). `x` is its middle, metres right of the child's middle;
 * `row` how far above the child's eyes the middle of the word and card
 * together is, for each metre off. It comes up at second `comes`.
 */
function name(key, { word, hindi, color }, x, row, comes, { tall, card, gap } = NAME) {
  const mid = EYE.y + row * SHEET - (tall - card) / 2;
  return [
    later({
      id: `word${key}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: word, height: tall, depth: r3(Math.max(0.03, tall * 0.26)), drop: 0, color, float: false, shadow: false, spacing: SPACING },
      position: at(x, mid + gap / 2, sheetZ),
    }, comes),
    later({
      id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: card, card: CARD },
      position: at(x, mid - gap / 2 - card, sheetZ),
    }, comes + 0.12),
  ];
}

/**
 * Where a flower's name stands: beside its head, clear of it, on the side
 * towards the middle of the page (the three on the child's left have theirs
 * to the right of the head, the three on the right to the left of it).
 */
function nameX(flower) {
  const side = flower.at < 0 ? 1 : -1;
  const [edge] = seen(world(flower, [flower.head.x + side * flower.head.r, flower.head.y, 0.05]));
  return EYE.x + (edge + side * NAMES.gap) * SHEET + (side * wide(flower.word, NAME.tall)) / 2;
}

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

// The six plants: there from the first step to the last, each in its own place, and they do not move.
const plants = FLOWERS.map((flower, i) => {
  const lotus = flower.id === 'lotus';
  const [x, z] = round(flower.at, BED.radius + flower.far);
  // On the first step they come up one after another from the child's left, and then each shows its colour as the butterfly comes to it.
  const params = {
    kind: flower.id, size: flower.size, step: i + 2, last: FLOWERS.length + 2, page: PAGE,
    early: EARLY, wait: WAIT, rest: flower.rest, finale: flower.finale,
    comes: r3(HELLO.comes + HELLO.each * i), wave: r3(HELLO.wave + HELLO.waveEach * i), fact: flower.fact,
  };
  if (flower.fact2 !== undefined) params.fact2 = flower.fact2;
  if (flower.scent !== undefined) Object.assign(params, { scent: flower.scent, scentSize: flower.scentSize ?? 1, scentEdge: flower.scentEdge, scentCore: flower.scentCore });
  if (flower.id === 'sunflower') {
    // Where the sun ends up, from the foot of the plant, in the plant's own directions: it is turned to face the child.
    const a = flower.at * DEG, dx = SUN.at[0] - x, dz = sheetZ - z;
    Object.assign(params, {
      sun: `${n3(dx * Math.cos(a) + dz * Math.sin(a))} ${n3(SUN.at[1] - SOIL)} ${n3(-dx * Math.sin(a) + dz * Math.cos(a))}`,
      sunRise: `${n3(SUN.rise[0])} ${n3(SUN.rise[1])}`, sunFrom: SUN.comes, sunOver: SUN.over,
    });
  }
  return {
    id: flower.id, build: 'baghflower', contact: false, castShadow: false, params,
    position: at(x, lotus ? WATER : SOIL, z),
    // Turned to face the child.
    rotation: `0 ${n3(-flower.at)} 0`,
  };
});
objects.push(...plants);

/** A butterfly that goes to the places given ("second, place") one after another. */
const butterfly = (id, path) => ({
  id, build: 'baghflier', contact: false, castShadow: false,
  params: { size: BUTTERFLY.size, path: path.map(([t, [x, y, z]]) => `${n3(t)} ${n3(x)} ${n3(y)} ${n3(z)}`).join(', ') },
  position: at(0, 0, 0),
});
/** Far off the page, up to the child's left and up to their right: where the butterfly comes from and goes to. */
const AWAY = { left: [-2.3, 2.5, sheetZ], right: [2.6, 2.7, sheetZ] };

// "Hello kids! Flowers bloom on plants…": the bed, the small plants coming up in bud, the lesson's name,
// and a butterfly that goes from bud to bud: each bud it comes to shows its colour.
{
  const title = name('Flowers', HELLO.title, 0, HELLO.title.row, HELLO.title.comes, TITLE);
  const path = [[HELLO.wave - 1.7, AWAY.left]];
  FLOWERS.forEach((flower, i) => {
    const on = world(flower, flower.bud, flower.size * EARLY), t = HELLO.wave + HELLO.waveEach * i;
    path.push([t, on], [t + 0.38, on]);
  });
  path.push([HELLO.wave + HELLO.waveEach * FLOWERS.length + 0.9, AWAY.right]);
  const visitor = butterfly('butterflyHello', path);
  objects.push(...title, visitor);
  step(HELLO.say, HELLO.length, { show: ids([...plants, ...title, visitor]) });
}

// One flower at a time.
for (const flower of FLOWERS) {
  const shown = name(cap(flower.id), flower, nameX(flower), NAMES.row, NAMED);

  if (flower.id === 'sunflower') {
    const [x, y] = SUN.at;
    // Its long rays point at the middle of the flower's head, and stop well short of it.
    const head = world(flower, [flower.head.x, flower.head.y, 0.06]);
    const far = Math.hypot(head[0] - x, head[1] - y), reach = (1.95 * SUN.radius + 0.26) / far;
    shown.push(later({
      id: 'sun', build: 'baghsun', contact: false, castShadow: false,
      params: { radius: SUN.radius, rise: `${n3(SUN.rise[0])} ${n3(SUN.rise[1])}`, from: SUN.comes, over: SUN.over, reach: `${n3((head[0] - x) * reach)} ${n3((head[1] - y) * reach)}` },
      position: at(x, y, sheetZ),
    }, SUN.comes));
  }

  if (flower.id === 'marigold') {
    const [x, y] = GARLAND.at;
    shown.push(later({
      id: 'garland', build: 'baghgarland', contact: false, castShadow: false,
      params: { wide: GARLAND.wide, drop: GARLAND.drop, count: GARLAND.count, flower: GARLAND.flower, from: GARLAND.strung, each: GARLAND.each },
      position: at(x, y, sheetZ),
    }, GARLAND.comes));
  }

  if (flower.id === 'lotus') {
    const [x, z] = round(FLAG.at, FLAG.far);
    shown.push(later({
      id: 'flag', build: 'baghflag', contact: false, castShadow: false,
      params: { height: FLAG.height, wide: FLAG.wide },
      position: at(x, SOIL, z),
    }, FLAG.comes));
  }

  objects.push(...shown);
  step(flower.say, flower.length, { show: ids([...plants, ...shown]) });
}

// "Flowers look best on the plant…": the whole bed in bloom, and the butterfly, which visits every flower in turn.
{
  const path = [[0.15, AWAY.left]];
  FLOWERS.forEach((flower, i) => {
    const on = world(flower, flower.perch, flower.size * flower.finale), t = LAST.comes + LAST.each * i;
    path.push([t, on], [t + LAST.sits, on]);
  });
  const visitor = butterfly('butterfly', path);
  objects.push(visitor);
  step(LAST.say, LAST.length, { show: ids([...plants, visitor]) });
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'The names of six flowers, on a plain page of one pale colour with one thing on it: a raised bed of earth that curves round the child, a metre and a half from them, with a small round pond set into it. ' +
    'Six plants, made by hand as a picture book draws them (the `baghflower` builder), stand in the bed from the first step to the last, left to right in the order they are named: rose, sunflower, marigold, lotus (in the pond), hibiscus, jasmine. ' +
    '"Hello kids! Flowers bloom on plants…" first: the six come up as small plants in bud, and a butterfly goes from bud to bud; each bud it comes to swells and shows its colour. Then one flower at a time: its stem rises, its leaves unfold and its bud opens petal by petal, ' +
    'BIG: it fills a little over half the picture, its head as high as the child\'s eyes. Its name comes up as it is said, in solid letters with its Hindi on a card under it, always in the same place: beside the flower\'s head, on the side towards the middle of the page, on one line of the page. ' +
    'Nothing is drawn round it: the flower being named is big and in full colour, and the other plants are small and pale. A flower that has been named stays, smaller, so the bed fills. ' +
    'What the voice says is seen: the rose\'s thorns swell one after another with a soft light on each, and thick soft ribbons of scent curl up from it; the sunflower opens facing the child, then a round friendly sun comes out high to one side and climbs and the sunflower\'s face turns to it; a garland of marigolds is strung flower by flower; ' +
    'the lotus comes up high out of the water, rings spread round it, and as it is called our national flower it stands a little higher in a warm light and the flag of India comes up beside it; the hibiscus swells twice as its deep red is named and a second one opens; the jasmine\'s little white stars open one after another and their scent rises. ' +
    'The last step is the whole bed in bloom in full colour, every head clear of the others and the tall ones behind, with the butterfly visiting each flower in turn. ' +
    'Every step keeps the sentence it has always had. Words, layout and the place all come from tools/build/flowers.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);

// How big each flower is in the teacher's flat picture: while it is named, and on the last step.
const p0 = (v) => String(Math.round(v)).padStart(4);
console.log('  while it is named:       head at     top  foot  tall  share of the picture over the words   head across   its name from … to');
for (const flower of FLOWERS) {
  const foot = dot(world(flower, [0, 0, 0])), top = dot(world(flower, [flower.head.x, flower.top, 0.05])), head = dot(world(flower, [flower.head.x, flower.head.y, 0.05]));
  const across = (2 * flower.head.r * flower.size * F) / (EYE.z - world(flower, [0, 0, 0.05])[2]);
  const w = (wide(flower.word, NAME.tall) * F) / SHEET, x = 640 + ((nameX(flower) - EYE.x) * F) / SHEET;
  console.log(`  ${flower.id.padEnd(10)} ${p0(head[0])},${p0(head[1])}   ${p0(top[1])}  ${p0(foot[1])}  ${p0(foot[1] - top[1])}  ${p0((100 * (foot[1] - top[1])) / BAR)}%   ${p0(across)} dots = ${n3(2 * flower.head.r * flower.size)} m   ${p0(x - w / 2)} … ${p0(x + w / 2)}`);
}
console.log(`  the names' line: ${p0(360 - F * NAMES.row)}; once named, a plant's top is at: ${FLOWERS.map((flower) => p0(dot(world(flower, [0, flower.top, 0.05], flower.size * flower.rest))[1])).join(' ')}`);
console.log('  on the last step:        head at    across   clear of the next head by');
const last = FLOWERS.map((flower) => {
  const scale = flower.size * flower.finale, head = dot(world(flower, [flower.head.x, flower.head.y, 0.05], scale));
  return { flower, head, r: (flower.head.r * scale * F) / (EYE.z - world(flower, [0, 0, 0.05], scale)[2]) };
});
last.forEach(({ flower, head, r }, i) => {
  const next = last[i + 1];
  const clear = next ? Math.hypot(next.head[0] - head[0], next.head[1] - head[1]) - r - next.r : NaN;
  console.log(`  ${flower.id.padEnd(10)} ${p0(head[0])},${p0(head[1])}   ${p0(2 * r)}   ${next ? p0(clear) : '   -'}`);
});
