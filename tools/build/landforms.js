#!/usr/bin/env node
/**
 * Lay out the land-and-water-forms lesson: the view from an old fort on a hill.
 *
 *   node tools/build/landforms.js   writes app/stages/burjnazara.json
 *                                   and app/lessons/gk-ukg-land-water-forms.json
 *
 * The child stands on the roof of a stone bastion high on a rock by the sea,
 * and is never moved: the lesson is what they see over its railing. The whole
 * land is laid out IN FRONT of them (app/src/builders/landforms-plan.js), every
 * form inside the 40 degrees to each side of straight ahead that a teacher's
 * screen and a headset both show without turning: far ahead the mountains,
 * snow on their tops; a little to the right the wooded hills, a lake at their
 * foot; further right the desert, its dunes running from the foot of the fort
 * to the horizon; down in front the plain with its fields and its village, and
 * a river winding across it from the mountains to the sea; to the left the
 * sea, an island with palms and a lighthouse in it, and far out the open ocean.
 *
 * One form a step: it brightens a little (landforms.js lights the step's form)
 * while an arrow points down at it and its name hangs over it, in solid letters and in
 * Hindi, and something that lives there does what the voice says: an eagle
 * circles in front of the mountains, goats walk on the hill, a tractor
 * ploughs the plain, a camel walks over the dunes, a boat drifts down the
 * river, another floats on the lake, sailing boats cross the sea, and a ship
 * crosses the ocean. What has come stays, so by the end the land is alive.
 *
 * Everything is far off (a hundred metres to a kilometre and a half), so a
 * name is not hung near the child: it stands over its form, out there, and is
 * as many metres tall as it needs to be to read as an ordinary name, as in
 * the balloon ride (tools/build/balloonride.js). Living things are drawn a few
 * times life size, for the same reason.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (gk-ukg-land-water-forms-s04.mp3).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, FORM_COLOURS, ISLAND, LAKE, LAKE_LEVEL, LAND, MEADOW, PEAK, RIVER_LEVEL, RIVER_LINE, SEA_LEVEL, groundAt, toward } from '../../app/src/builders/landforms-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { tidy } from '../lib/score.js';
import { at, cap, n3 } from '../lib/shelf.js';

const LESSON = 'gk-ukg-land-water-forms';
const STAGE = 'burjnazara';

/** The sun, as a direction from the land: on the child's right and a little behind, where the sky picture has its bright spot. Shared by the place's light and the land's own shadows. */
const SUN = [16, 12.5, 9.5];

/** A name, for each metre it hangs away: letter height, depth, Hindi card height, room between them, widest it may be. As the balloon ride's. */
const NAME = { letter: 0.075, deep: 0.028, card: 0.07, gap: 0.016, widest: 0.5 };
/** The arrow over a form, for each metre it is away: its length, and the room between its tail and the name. */
const ARROW = { long: 0.085, room: 0.03 };

/** The title hangs in the sky over the mountains: the foot of its Hindi card. */
const TITLE_AT = [0, 24.5, -46];
/**
 * The steps, in order. `spot` is the place on the land the arrow points at,
 * "x z", and `over` how many metres over the ground its tip stops.
 */
const STEPS = [
  {
    act: 'hello', word: 'LAND AND WATER', hindi: 'ज़मीन और पानी', colour: FORM_COLOURS.title, length: 9500,
    name: TITLE_AT, widest: 0.9,
    say: {
      en: 'Hello kids! We are standing on an old fort, high up on a hill. Look at the land and the water all around us!',
      hi: 'नमस्ते बच्चो! हम पहाड़ी पर बने एक पुराने किले पर खड़े हैं। देखो, हमारे चारों ओर ज़मीन और पानी!',
    },
  },
  {
    act: 'mountain', word: 'MOUNTAIN', hindi: 'पहाड़', length: 9000, spot: [PEAK[0], PEAK[2]], top: PEAK[1], over: 16,
    say: {
      en: 'Far away are the mountains. A mountain is very, very high. Its top is covered with snow.',
      hi: 'दूर पहाड़ हैं। पहाड़ बहुत, बहुत ऊँचा होता है। उसकी चोटी बर्फ़ से ढकी है।',
    },
  },
  {
    act: 'hill', word: 'HILL', hindi: 'पहाड़ी', length: 9000, spot: [126, -236], over: 7,
    say: {
      en: 'Look to the right. These are hills. A hill is high land too, but smaller than a mountain.',
      hi: 'दाईं ओर देखो। ये पहाड़ियाँ हैं। पहाड़ी भी ऊँची ज़मीन है, पर पहाड़ से छोटी।',
    },
  },
  {
    act: 'plain', word: 'PLAIN', hindi: 'मैदान', length: 9000, spot: [6, -140], over: 4, board: true,
    say: {
      en: 'Down in front of us is a plain. The land is flat and wide. Farmers grow crops here.',
      hi: 'हमारे सामने नीचे मैदान है। यहाँ ज़मीन समतल और चौड़ी है। किसान यहाँ फ़सल उगाते हैं।',
    },
  },
  {
    act: 'desert', word: 'DESERT', hindi: 'रेगिस्तान', length: 11000, spot: toward(42, 190), over: 20, widest: 0.42,
    say: {
      en: 'Now look far to the right. This is a desert. It is dry and sandy, with very little water. A camel walks on the sand.',
      hi: 'अब दूर दाईं ओर देखो। यह रेगिस्तान है। यह सूखा और रेतीला है, यहाँ पानी बहुत कम है। ऊँट रेत पर चलता है।',
    },
  },
  {
    act: 'river', word: 'RIVER', hindi: 'नदी', length: 9500, spot: [28, -348], over: 3, board: true,
    say: {
      en: 'This is a river. Its water flows from the mountains, across the plain, all the way to the sea.',
      hi: 'यह नदी है। इसका पानी पहाड़ों से निकलकर, मैदान से होते हुए, समुद्र तक बहता है।',
    },
  },
  {
    act: 'lake', word: 'LAKE', hindi: 'झील', length: 9000, spot: [LAKE.x, LAKE.z], over: 3, water: LAKE_LEVEL, board: true,
    say: {
      en: 'This is a lake. It is water with land all around it. A boat floats on it.',
      hi: 'यह झील है। इसके चारों ओर ज़मीन है, और बीच में पानी। इस पर एक नाव तैर रही है।',
    },
  },
  {
    act: 'sea', word: 'SEA', hindi: 'समुद्र', length: 10000, spot: [-170, -283], over: 4, water: SEA_LEVEL,
    say: {
      en: 'Now look to the left. This is the sea. It is very big, and its water is salty. Boats sail on it.',
      hi: 'अब बाईं ओर देखो। यह समुद्र है। यह बहुत बड़ा है, और इसका पानी खारा है। इस पर नावें चलती हैं।',
    },
  },
  {
    act: 'island', word: 'ISLAND', hindi: 'द्वीप', length: 9000, spot: [ISLAND.x + 14, ISLAND.z], over: 22,
    say: {
      en: 'This is an island. It is land with water all around it. A lighthouse stands on it.',
      hi: 'यह द्वीप है। इसके चारों ओर पानी है, और बीच में ज़मीन। इस पर एक प्रकाश-स्तंभ खड़ा है।',
    },
  },
  {
    act: 'ocean', word: 'OCEAN', hindi: 'महासागर', length: 10500, spot: toward(-31, 1250), over: 8, water: SEA_LEVEL,
    say: {
      en: 'Far, far away, the sea becomes an ocean. An ocean is the biggest water of all. Big ships cross it.',
      hi: 'बहुत दूर, समुद्र महासागर बन जाता है। महासागर सबसे बड़ा जल है। बड़े जहाज़ उसे पार करते हैं।',
    },
  },
  {
    act: 'bye', word: 'LAND AND WATER', hindi: 'ज़मीन और पानी', colour: FORM_COLOURS.title, length: 12000,
    name: TITLE_AT, widest: 0.9,
    say: {
      en: 'Mountains, hills, plains, deserts and islands are land. Rivers, lakes, seas and oceans are water. Well done, kids!',
      hi: 'पहाड़, पहाड़ी, मैदान, रेगिस्तान और द्वीप ज़मीन हैं। नदी, झील, समुद्र और महासागर पानी हैं। शाबाश बच्चो!',
    },
  },
];
if (STEPS.map((step) => step.act).join(' ') !== ACTS.join(' ')) throw new Error('The steps here and ACTS in landforms-plan.js are not in the same order.');

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/* ------------------------------------------------------------ the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The view from an old fort on a hill (बुर्ज से नज़ारा): the place the land-and-water-forms lesson is taught in. ' +
    'The child stands on the roof of a round stone bastion, an iron railing in front and a battlement behind, high on a rock by the sea, and is never moved. ' +
    'Every land and water form is in front of them, inside 40 degrees to each side: far ahead, snow mountains (real models) beyond wooded foothills; a little to the right, round wooded hills with a lake at their foot; further right a desert, its dunes running from the foot of the fort to the horizon; down in front, a plain of fields with a village, and a river winding across it from the mountains to the sea; to the left the sea, an island with palms and a lighthouse, and far out the open ocean. ' +
    'The land, its mountains, village, trees and its own shadows are `formsland`, the sea, the lake and the river `formswater`, the bastion `formsbastion` (app/src/builders/landforms.js); the shape of it all is app/src/builders/landforms-plan.js. ' +
    '`acts` is what each step names, in step order: that form glows while it is named. ' +
    'WRITTEN BY tools/build/landforms.js: change the place there, not here.',
  sky: {
    hdri: 'cloudy.jpg', intensity: 0.5, turn: 5,
    _comment: 'White clouds in a blue sky over the mountains. Turned so the bright spot in the photographed sky is where the sun light comes from, and dimmed so the sun, not the sky, lights the land: that is what makes a shadow dark.',
  },
  sun: {
    position: at(...SUN), color: '#fff0d8', intensity: 2.4,
    _comment: 'On the child\'s right and a little behind. The railing and the battlement throw dark shadows across the bastion\'s roof; far off, the land shades itself from the same sun (formsland): the hills lay their shadows over the plain to the left, every dune has a bright side and a dark one, and every tree its own shadow.',
  },
  light: { sky: '#dce8f2', ground: '#b8a98a', intensity: 0.2 },
  fog: { color: '#d9e3ec', near: 520, far: 3600 },
  shadows: true,
  shadow: { extent: 6, mapSize: 2048, centre: '0 -1 0.5', contactLift: 0.02 },
  start: { position: '0 1.15 0', facing: 0 },
  props: [
    { build: 'formsland', position: at(0, LAND, 0), contact: false, castShadow: false, params: { sun: SUN.join(' '), acts: ACTS.join(', ') } },
    { build: 'formswater', position: at(0, LAND, 0), contact: false, castShadow: false, params: { acts: ACTS.join(', ') } },
    { build: 'formsbastion', position: '0 0 0', contact: false },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ---------------------------------------------------- names and arrows -- */

const degrees = (radians) => (radians * 180) / Math.PI;
const facing = (x, z) => degrees(Math.atan2(-x, -z));

/**
 * A name in the air, facing the child, the foot of its Hindi card at x y z. As in the balloon ride.
 * `board` stands the English word on a pale board, for a name that hangs in front of the land and not the sky:
 * over grass, woods and rock together, letters of any one colour could not be read.
 */
function name(key, { word, hindi, colour, widest = NAME.widest, board = false }, [x, y, z]) {
  const far = Math.hypot(x, z);
  const turn = facing(x, z);
  const rotation = `0 ${n3(turn)} 0`;
  const along = [Math.cos((turn * Math.PI) / 180), -Math.sin((turn * Math.PI) / 180)];
  const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
  const GAP = 0.5;
  const words = word.split(' ');
  const perMetre = words.reduce((sum, text) => sum + wide(text), 0) + GAP * (words.length - 1);
  const height = Math.min(NAME.letter * far, Math.floor(((widest * far) / perMetre) * 100) / 100);
  const card = NAME.card * far;
  let left = -(perMetre * height) / 2;
  const letters = words.map((text, i) => {
    const width = wide(text) * height;
    const middle = left + width / 2;
    left += width + GAP * height;
    return {
      id: `word${key}${i === words.length - 1 ? '' : `Part${i + 1}`}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height: Number(n3(height)), depth: Number(n3(NAME.deep * far)), drop: Number(n3(height * 1.5)), color: colour, float: true, shadow: false, spacing: SPACING },
      position: at(x + along[0] * middle, y + card + NAME.gap * far, z + along[1] * middle),
      rotation,
    };
  });
  const behind = NAME.deep * far * 0.62; // just behind the letters' backs, away from the child
  const plate = !board ? [] : [{
    id: `board${key}`, build: 'glyph', contact: false, castShadow: false,
    params: { char: ' ', height: Number(n3(height * 1.5)), width: Number(n3(perMetre * height + height * 0.7)), card: '#fffbe6' },
    position: at(x + (x / far) * behind, y + card + NAME.gap * far - height * 0.26, z + (z / far) * behind),
    rotation,
    arrive: 'pop',
  }];
  return [
    ...plate,
    ...letters,
    {
      id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: Number(n3(card)), card: '#fff3b0' },
      position: at(x, y, z),
      rotation,
      arrive: 'pop',
    },
  ];
}

/**
 * A name more than NAME_FARTHEST metres off is hung nearer, on the same line from
 * the child's eye, and sized for where it hangs, so it looks the same. Past that
 * range the Hindi word sank into its own card: the screen cannot tell apart the
 * small gap between them that far away (the ocean's card read only "महा").
 */
const NAME_FARTHEST = 600;
const EYE = [0, 1.15 + 1.6, 0];
function nearer([x, y, z]) {
  const far = Math.hypot(x, z);
  if (far <= NAME_FARTHEST) return [x, y, z];
  const k = NAME_FARTHEST / far;
  return [x * k, EYE[1] + (y - EYE[1]) * k, z * k];
}

/** The arrow over a form and its name over the arrow. */
function pointOut(step) {
  const [x, z] = step.spot;
  const far = Math.hypot(x, z);
  const ground = step.top !== undefined ? LAND + step.top : step.water !== undefined ? LAND + step.water : groundAt(x, z);
  const tip = ground + step.over;
  const long = ARROW.long * far;
  const key = cap(step.act);
  return [
    { id: `arrow${key}`, build: 'partarrow', contact: false, castShadow: false, params: { length: Number(n3(long)), from: 90 }, position: at(x, tip, z) },
    ...name(key, { ...step, colour: FORM_COLOURS[step.act] }, nearer([x, tip + long * 1.16 + ARROW.room * far, z])),
  ];
}

/* ------------------------------------------------------- living things -- */

/** A model at a size: `scale` times its own. */
function thing(id, model, scale, more) {
  if (!library[model]) throw new Error(`${model} is not in the library`);
  return { id, model, scale: at(scale, scale, scale), contact: false, castShadow: false, ...more };
}

/** Something that lives here, doing what it does all through its step and after. */
function living(id, model, scale, score) {
  return thing(id, model, scale, { position: at(...score.path[0].at), perform: tidy(score) });
}

/** A place on the ground, as [x, y, z]. */
const onGround = (x, z) => [x, groundAt(x, z), z];
const onWater = (level) => (x, z) => [x, LAND + level, z];

/** The eagle circles in front of the mountains, wings out, high over the plain. */
function eagle(id, [cx, cz], cy, radius, period, phase) {
  const path = [];
  const N = 12;
  for (let i = 0; i <= N; i += 1) {
    const a = phase + (i / N) * Math.PI * 2;
    path.push({ t: (i / N) * period, at: [cx + Math.cos(a) * radius, cy + Math.sin(a * 2) * 2, cz + Math.sin(a) * radius] });
  }
  return living(id, 'realeagle', 9, {
    loop: [0, period], bank: 0.5, path,
    moves: { soar: { clip: 'motion4', from: 2.15, to: 2.4, speed: 0.12, back: true }, fly: { clip: 'motion4', from: 0, to: 3.25, speed: 2.9 } },
    play: [{ t: 0, move: 'soar' }],
  });
}

/** A walk along points of the ground, there and back, `period` seconds round. */
function walkOver(points, period, ground = onGround) {
  const there = points.map(([x, z]) => ground(x, z));
  const round = [...there, ...there.slice(0, -1).reverse()];
  return round.map((spot, i) => ({ t: (i / (round.length - 1)) * period, at: spot }));
}

/** Things that drift on water, slowly along points, bobbing on the waves. */
function sail(points, period, level) {
  return points.map(([x, z], i) => ({ t: (i / (points.length - 1)) * period, at: onWater(level)(x, z) }));
}

/** The stretch of the river the boat drifts down, a point every 30 metres with the water's height there: across the plain, past the arrow. */
const DOWNSTREAM = RIVER_LINE.map(([x, z], i) => [x, LAND + RIVER_LEVEL[i] + 0.1, z])
  .slice(Math.round(RIVER_LINE.length * 0.5), Math.round(RIVER_LINE.length * 0.8)).filter((_, i) => i % 6 === 0);

const LIFE = {
  // Two eagles circle between the fort and the mountains, a little above the child's eyes.
  mountain: [eagle('eagleOne', toward(3, 230), 16, 36, 26, 0), eagle('eagleTwo', toward(13, 330), 34, 48, 32, 2)],
  // Goats on the meadow of the nearest hill, on the side that faces the fort, over the lake. Ten times life
  // size: the hill is 230 metres off, and at six times they were dots (and behind the trees).
  hill: [
    living('goatOne', 'realgoat', 10, {
      loop: [0, 40], path: walkOver([[MEADOW.x - 15, MEADOW.z + 9], [MEADOW.x - 4, MEADOW.z + 10], [MEADOW.x + 8, MEADOW.z + 7]], 40),
      moves: { walk: { clip: 'Armature|walk', speed: 0.9 } }, play: [{ t: 0, move: 'walk' }],
    }),
    living('goatTwo', 'realgoat', 10, {
      loop: [0, 46], path: walkOver([[MEADOW.x + 14, MEADOW.z - 8], [MEADOW.x + 2, MEADOW.z - 9], [MEADOW.x - 10, MEADOW.z - 6]], 46),
      moves: { walk: { clip: 'Armature|walk', speed: 0.8 } }, play: [{ t: 0, move: 'walk' }],
    }),
    living('goatThree', 'realgoat', 10, {
      loop: [0, 30], path: [{ t: 0, at: onGround(MEADOW.x + 16, MEADOW.z + 3), yaw: -120, stop: true }, { t: 30, at: onGround(MEADOW.x + 16, MEADOW.z + 3), yaw: -120, stop: true }],
      moves: { stand: { clip: 'Armature|idle', speed: 1 } }, play: [{ t: 0, move: 'stand' }],
    }),
  ],
  // A tractor works the fields between the fort and the lake.
  plain: [
    living('tractor', 'realtractor', 3, {
      loop: [0, 60], path: walkOver([[-18, -152], [-2, -156], [14, -160], [30, -164]], 60),
      bob: { high: 0.05, every: 0.7 },
    }),
  ],
  // A camel walks over the dunes nearest the fort.
  desert: [
    living('camel', 'realcamel', 6, {
      loop: [0, 70], path: walkOver([toward(45, 156), toward(43.5, 168), toward(42, 180), toward(40.5, 192), toward(39, 204)], 70), nose: 180,
      moves: { walk: { clip: 'Armature|WalkCycle', speed: 0.9 } }, play: [{ t: 0, move: 'walk' }],
    }),
  ],
  river: [
    thing('riverBoat', 'realhouseboat', 2.4, {
      position: at(...DOWNSTREAM[0]),
      perform: tidy({ loop: [0, 90], bob: { high: 0.12, every: 2.6 }, path: [...DOWNSTREAM, ...DOWNSTREAM.slice(0, -1).reverse()].map((spot, i, all) => ({ t: (i / (all.length - 1)) * 90, at: spot })) }),
    }),
  ],
  lake: [
    living('lakeBoat', 'realboat', 2.6, {
      loop: [0, 50], bob: { high: 0.08, every: 2.4 },
      path: [
        { t: 0, at: onWater(LAKE_LEVEL)(LAKE.x - 20, LAKE.z + 4) },
        { t: 25, at: onWater(LAKE_LEVEL)(LAKE.x + 16, LAKE.z - 5) },
        { t: 50, at: onWater(LAKE_LEVEL)(LAKE.x - 20, LAKE.z + 4) },
      ],
    }),
  ],
  // Two sailing boats: one in front of the island, one further out.
  sea: [
    living('sailOne', 'realsailboat', 4.5, { loop: [0, 120], bob: { high: 0.25, every: 3.1 }, path: sail([[-146, -215], [-160, -250], [-176, -292], [-160, -250], [-146, -215]], 120, SEA_LEVEL) }),
    living('sailTwo', 'realsailboat', 6, { loop: [0, 140], bob: { high: 0.25, every: 3.4 }, path: sail([[-330, -470], [-372, -520], [-420, -580], [-372, -520], [-330, -470]], 140, SEA_LEVEL) }),
  ],
  island: [
    thing('lighthouse', 'reallighthouse', 1.5, { position: at(...onGround(ISLAND.x - 8, ISLAND.z + 6)) }),
  ],
  ocean: [
    living('ship', 'realship', 5, { loop: [0, 240], bob: { high: 0.3, every: 5 }, path: sail([toward(-36, 1150), toward(-29, 1300), toward(-36, 1150)], 240, SEA_LEVEL) }),
  ],
};

/* ------------------------------------------------------------- the lesson -- */

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];
const alive = [];
for (const each of STEPS) {
  const signs = each.spot ? pointOut(each) : name(cap(each.act), each, each.name);
  objects.push(...signs);
  const life = LIFE[each.act] ?? [];
  objects.push(...life);
  alive.push(...life.map((made) => made.id));
  // What has come stays: the land fills with life, step by step. The camel and the tractor, the two
  // heavy models, are there only on their own steps, so no step draws more than a headset can.
  const own = { camel: 'desert', tractor: 'plain' };
  const living = alive.filter((id) => !own[id] || own[id] === each.act);
  step(each.say, each.length, { show: [...signs.map((made) => made.id), ...living] });
}

const BUDGET = {
  triangles: 140000,
  drawCalls: 90,
  distinctProps: 10,
  why:
    'What the checker counts is the living things and the lighthouse, each drawn several times life size so it can be seen from the fort: two eagles, three goats, a tractor (10,000 triangles, shown only on the plain step), a camel (26,000 triangles, shown only on the desert step), two kinds of boat, two sailing boats and a ship. None throws a shadow, because the sun\'s shadows reach only the bastion. ' +
    'Not in its sum, because they are built and not placed (measured in the browser, the whole view is 120,000 to 170,000 triangles a frame, most on the camel\'s step): the land (one mesh of about 56,000 triangles, cut into slices so only what is in front is drawn, about 35,000), three snow mountains (real models, 20,000 together), the village\'s six houses (4,300), the water (8,000), the bastion (4,000), and about 5,000 trees, which cost 2 triangles each because each is a picture of a real tree stood up facing the fort, with 2 more for its shadow. ' +
    'Ten kinds of model, where a place is allowed four, because each form has its own life: that is what tells a child the sea is sailed on and the desert walked over.',
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Land and water forms, seen from an old fort high on a rock by the sea (app/stages/burjnazara.json). The child stands on the roof of a stone bastion and is never moved, and never has to turn: every form is in front, inside 40 degrees to each side. ' +
    '"Hello kids!" first, with LAND AND WATER in the sky over the mountains. Then one form a step: it brightens a little while an arrow points down at it and its name hangs over it in solid letters and in Hindi, and something that lives there does what the voice says. ' +
    'MOUNTAIN, far ahead, real snow mountains over wooded foothills, two eagles circling in front. HILL, a little to the right, wooded, goats on its grass. PLAIN, down in front, fields of mustard, wheat and paddy with a village, and a tractor working. DESERT, further right, golden dunes to the horizon and a camel walking. ' +
    'RIVER, winding across the plain from the mountains\' feet to the sea, a boat drifting down it. LAKE, at the foot of the hills, a rowing boat on it. SEA, on the left, two sailing boats. ISLAND, in the sea, with palms and a lighthouse. OCEAN, far out to the left, a ship crossing it. ' +
    'Last, all of it together. What has come stays, so the land fills with life step by step. ' +
    'The land and how it is drawn are app/src/builders/landforms.js, its shape app/src/builders/landforms-plan.js. Words, names and living things come from tools/build/landforms.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};

const { lessonText } = await import('../lib/score.js');
await fs.writeFile(lessonFile(LESSON), lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
