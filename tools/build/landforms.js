#!/usr/bin/env node
/**
 * Lay out the land-and-water-forms lesson: the view from an old fort on a hill.
 *
 *   node tools/build/landforms.js   writes app/stages/burjnazara.json
 *                                   and app/lessons/gk-ukg-land-water-forms.json
 *
 * The child stands on the roof of a stone bastion high on a rocky hill, and is
 * never moved: the lesson is what they see over its railing. The whole land is
 * laid out round them (app/src/builders/landforms-plan.js): far ahead the
 * mountains with snow on their tops; to the right the hills, and far right the
 * desert; down in front the plain with its fields, and a river winding across
 * it from the mountains to the sea; a lake on the plain; to the left the sea,
 * an island with a lighthouse in it, and far out the open ocean.
 *
 * One form a step: it glows (landforms.js lights the step's form) while an
 * arrow points down at it and its name hangs over it, in solid letters and in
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

import { ACTS, FORM_COLOURS, ISLAND, LAKE, LAKE_LEVEL, LAND, RIVER_LINE, SEA_LEVEL, groundAt } from '../../app/src/builders/landforms-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { tidy } from '../lib/score.js';
import { at, cap, n3 } from '../lib/shelf.js';

const LESSON = 'gk-ukg-land-water-forms';
const STAGE = 'burjnazara';

/** The sun, as a direction from the land: low on the child's right and a little behind. Shared by the place's light and the land's own shadows. */
const SUN = [16, 11, 10];

/** A name, for each metre it hangs away: letter height, depth, Hindi card height, room between them, widest it may be. As the balloon ride's. */
const NAME = { letter: 0.075, deep: 0.028, card: 0.07, gap: 0.016, widest: 0.5 };
/** The arrow over a form, for each metre it is away: its length, and the room between its tail and the name. */
const ARROW = { long: 0.085, room: 0.03 };

/**
 * The steps, in order. `spot` is the place on the land the arrow points at,
 * "x z", and `over` how many metres over the ground its tip stops.
 */
const STEPS = [
  {
    act: 'hello', word: 'LAND AND WATER', hindi: 'ज़मीन और पानी', colour: FORM_COLOURS.title, length: 9500,
    name: [0, 0, -46], widest: 0.9,
    say: {
      en: 'Hello kids! We are standing on an old fort, high up on a hill. Look at the land and the water all around us!',
      hi: 'नमस्ते बच्चो! हम पहाड़ी पर बने एक पुराने किले पर खड़े हैं। देखो, हमारे चारों ओर ज़मीन और पानी!',
    },
  },
  {
    act: 'mountain', word: 'MOUNTAIN', hindi: 'पहाड़', length: 9000, spot: [230, -900], over: 18,
    say: {
      en: 'Far away are the mountains. A mountain is very, very high. Its top is covered with snow.',
      hi: 'दूर पहाड़ हैं। पहाड़ बहुत, बहुत ऊँचा होता है। उसकी चोटी बर्फ़ से ढकी है।',
    },
  },
  {
    act: 'hill', word: 'HILL', hindi: 'पहाड़ी', length: 9000, spot: [178, -190], over: 5,
    say: {
      en: 'Look to the right. These are hills. A hill is high land too, but smaller than a mountain.',
      hi: 'दाईं ओर देखो। ये पहाड़ियाँ हैं। पहाड़ी भी ऊँची ज़मीन है, पर पहाड़ से छोटी।',
    },
  },
  {
    act: 'plain', word: 'PLAIN', hindi: 'मैदान', length: 9000, spot: [-18, -150], over: 3,
    say: {
      en: 'Down in front of us is a plain. The land is flat and wide. Farmers grow crops here.',
      hi: 'हमारे सामने नीचे मैदान है। यहाँ ज़मीन समतल और चौड़ी है। किसान यहाँ फ़सल उगाते हैं।',
    },
  },
  {
    act: 'desert', word: 'DESERT', hindi: 'रेगिस्तान', length: 11000, spot: [205, -34], over: 14,
    say: {
      en: 'Now look far to the right. This is a desert. It is dry and sandy, with very little water. A camel walks on the sand.',
      hi: 'अब दूर दाईं ओर देखो। यह रेगिस्तान है। यह सूखा और रेतीला है, यहाँ पानी बहुत कम है। ऊँट रेत पर चलता है।',
    },
  },
  {
    act: 'river', word: 'RIVER', hindi: 'नदी', length: 9500, spot: [14, -340], over: 2,
    say: {
      en: 'This is a river. Its water flows from the mountains, across the plain, all the way to the sea.',
      hi: 'यह नदी है। इसका पानी पहाड़ों से निकलकर, मैदान से होते हुए, समुद्र तक बहता है।',
    },
  },
  {
    act: 'lake', word: 'LAKE', hindi: 'झील', length: 9000, spot: [LAKE.x, LAKE.z], over: 3, water: LAKE_LEVEL,
    say: {
      en: 'This is a lake. It is water with land all around it. A boat floats on it.',
      hi: 'यह झील है। इसके चारों ओर ज़मीन है, और बीच में पानी। इस पर एक नाव तैर रही है।',
    },
  },
  {
    act: 'sea', word: 'SEA', hindi: 'समुद्र', length: 10000, spot: [-330, -330], over: 3, water: SEA_LEVEL,
    say: {
      en: 'Now look to the left. This is the sea. It is very big, and its water is salty. Boats sail on it.',
      hi: 'अब बाईं ओर देखो। यह समुद्र है। यह बहुत बड़ा है, और इसका पानी खारा है। इस पर नावें चलती हैं।',
    },
  },
  {
    act: 'island', word: 'ISLAND', hindi: 'द्वीप', length: 9000, spot: [ISLAND.x + 22, ISLAND.z - 14], over: 24, widest: 0.3, nameSpot: [-214, -255],
    say: {
      en: 'This is an island. It is land with water all around it. A lighthouse stands on it.',
      hi: 'यह द्वीप है। इसके चारों ओर पानी है, और बीच में ज़मीन। इस पर एक प्रकाश-स्तंभ खड़ा है।',
    },
  },
  {
    act: 'ocean', word: 'OCEAN', hindi: 'महासागर', length: 10500, spot: [-980, -1180], over: 6, water: SEA_LEVEL,
    say: {
      en: 'Far, far away, the sea becomes an ocean. An ocean is the biggest water of all. Big ships cross it.',
      hi: 'बहुत दूर, समुद्र महासागर बन जाता है। महासागर सबसे बड़ा जल है। बड़े जहाज़ उसे पार करते हैं।',
    },
  },
  {
    act: 'bye', word: 'LAND AND WATER', hindi: 'ज़मीन और पानी', colour: FORM_COLOURS.title, length: 12000,
    name: [0, 0, -46], widest: 0.9,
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
    'The child stands on the roof of a round stone bastion, an iron railing in front and a battlement behind, high on a rock over a wide land, and is never moved. ' +
    'Far ahead, mountains with snow on their tops; to the right, round hills, and far right a desert of golden dunes; down in front, a plain of fields with a river winding across it from the mountains to the sea, and a lake; to the left the sea, an island with a lighthouse, and far out the open ocean. ' +
    'The land, its trees and its own shadows are `formsland`, the sea, the lake and the river `formswater`, the bastion `formsbastion` (app/src/builders/landforms.js); the shape of it all is app/src/builders/landforms-plan.js. ' +
    '`acts` is what each step names, in step order: that form glows while it is named. ' +
    'WRITTEN BY tools/build/landforms.js: change the place there, not here.',
  sky: { hdri: 'beach.jpg', intensity: 0.5, turn: 0 },
  sun: {
    position: at(...SUN), color: '#fff0d8', intensity: 2.4,
    _comment: 'Low on the child\'s right and a little behind, where the sky picture has its sun. The railing and the battlement throw dark shadows across the bastion\'s roof; far off, the land shades itself from the same sun (formsland), so the hills lay long shadows over the plain to the left and each mountain shades its neighbour.',
  },
  light: { sky: '#dce8f2', ground: '#b8a98a', intensity: 0.2 },
  fog: { color: '#dfe5ea', near: 650, far: 3400 },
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

/** A name in the air, facing the child, the foot of its Hindi card at x y z. As in the balloon ride. */
function name(key, { word, hindi, colour, widest = NAME.widest }, [x, y, z]) {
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
  return [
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
  const ground = step.water !== undefined ? LAND + step.water : groundAt(x, z);
  const tip = ground + step.over;
  const long = ARROW.long * far;
  const key = cap(step.act);
  return [
    { id: `arrow${key}`, build: 'partarrow', contact: false, castShadow: false, params: { length: Number(n3(long)), from: 90 }, position: at(x, tip, z) },
    // The island is at the edge of what a flat screen shows: its name hangs a little to the right of its arrow (`nameSpot`), so all of it is in view.
    ...name(key, { ...step, colour: FORM_COLOURS[step.act] }, nearer([step.nameSpot?.[0] ?? x, tip + long * 1.16 + ARROW.room * far, step.nameSpot?.[1] ?? z])),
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
function eagle(id, cx, cy, cz, radius, period, phase) {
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

/** The stretch of the river the boat drifts down, every 24 metres: across the plain, past the arrow. */
const DOWNSTREAM = RIVER_LINE.slice(Math.round(RIVER_LINE.length * 0.5), Math.round(RIVER_LINE.length * 0.8)).filter((_, i) => i % 6 === 0);

const LIFE = {
  mountain: [eagle('eagleOne', 70, 38, -300, 34, 26, 0), eagle('eagleTwo', 150, 52, -380, 42, 32, 2)],
  hill: [
    living('goatOne', 'realgoat', 7, {
      loop: [0, 40], path: walkOver([[150, -160], [160, -170], [172, -168]], 40),
      moves: { walk: { clip: 'Armature|walk', speed: 0.9 } }, play: [{ t: 0, move: 'walk' }],
    }),
    living('goatTwo', 'realgoat', 7, {
      loop: [0, 46], path: walkOver([[142, -186], [154, -196], [166, -192]], 46),
      moves: { walk: { clip: 'Armature|walk', speed: 0.8 } }, play: [{ t: 0, move: 'walk' }],
    }),
    living('goatThree', 'realgoat', 7, {
      loop: [0, 30], path: [{ t: 0, at: onGround(160, -150), yaw: -120, stop: true }, { t: 30, at: onGround(160, -150), yaw: -120, stop: true }],
      moves: { stand: { clip: 'Armature|idle', speed: 1 } }, play: [{ t: 0, move: 'stand' }],
    }),
  ],
  plain: [
    living('tractor', 'realtractor', 2.6, {
      loop: [0, 60], path: walkOver([[-62, -132], [-30, -144], [4, -156], [30, -166]], 60),
      bob: { high: 0.05, every: 0.7 },
    }),
  ],
  desert: [
    living('camel', 'realcamel', 5.5, {
      loop: [0, 70], path: walkOver([[176, -62], [190, -48], [204, -34], [218, -20], [232, -6]], 70), nose: 180,
      moves: { walk: { clip: 'Armature|WalkCycle', speed: 0.9 } }, play: [{ t: 0, move: 'walk' }],
    }),
  ],
  river: [
    thing('riverBoat', 'realhouseboat', 2.4, {
      position: at(...onWater(-0.85)(...DOWNSTREAM[0])),
      perform: tidy({ loop: [0, 90], bob: { high: 0.12, every: 2.6 }, path: sail([...DOWNSTREAM, ...DOWNSTREAM.slice(0, -1).reverse()], 90, -0.85) }),
    }),
  ],
  lake: [
    living('lakeBoat', 'realboat', 2.4, {
      loop: [0, 50], bob: { high: 0.08, every: 2.4 },
      path: [
        { t: 0, at: onWater(LAKE_LEVEL)(LAKE.x - 22, LAKE.z + 4) },
        { t: 25, at: onWater(LAKE_LEVEL)(LAKE.x + 18, LAKE.z - 6) },
        { t: 50, at: onWater(LAKE_LEVEL)(LAKE.x - 22, LAKE.z + 4) },
      ],
    }),
  ],
  sea: [
    living('sailOne', 'realsailboat', 2.6, { loop: [0, 120], bob: { high: 0.25, every: 3.1 }, path: sail([[-250, -300], [-300, -380], [-360, -460], [-300, -380], [-250, -300]], 120, SEA_LEVEL) }),
    living('sailTwo', 'realsailboat', 2.3, { loop: [0, 140], bob: { high: 0.25, every: 3.4 }, path: sail([[-420, -260], [-380, -170], [-330, -90], [-380, -170], [-420, -260]], 140, SEA_LEVEL) }),
  ],
  island: [
    thing('lighthouse', 'reallighthouse', 1.5, { position: at(...onGround(ISLAND.x - 8, ISLAND.z + 6)) }),
  ],
  ocean: [
    living('ship', 'realship', 5, { loop: [0, 240], bob: { high: 0.3, every: 5 }, path: sail([[-1150, -1050], [-850, -1320], [-1150, -1050]], 240, SEA_LEVEL) }),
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
    'Not in its sum, because they are built and not placed: the land (one mesh of about 50,000 triangles, from the rock under the fort to the horizon), its trees (mango trees and palms, each kind one batch, about 30,000 together), the water and the bastion. ' +
    'Ten kinds of model, where a place is allowed four, because each form has its own life: that is what tells a child the sea is sailed on and the desert walked over.',
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Land and water forms, seen from an old fort high on a hill (app/stages/burjnazara.json). The child stands on the roof of a stone bastion and is never moved. ' +
    '"Hello kids!" first, with LAND AND WATER over the view. Then one form a step: it glows while an arrow points down at it and its name hangs over it in solid letters and in Hindi, and something that lives there does what the voice says. ' +
    'MOUNTAIN, far ahead, snow on top, two eagles circling in front. HILL, on the right, goats walking on it. PLAIN, down in front, fields and a tractor ploughing. DESERT, far right, golden dunes and a camel walking. ' +
    'RIVER, winding across the plain from the mountains to the sea, a boat drifting down it. LAKE, on the plain, a rowing boat on it. SEA, on the left, two sailing boats. ISLAND, in the sea, with a lighthouse. OCEAN, far out to the left, a ship crossing it. ' +
    'Last, all of it together. What has come stays, so the land fills with life step by step. ' +
    'The land and its glow are app/src/builders/landforms.js, its shape app/src/builders/landforms-plan.js. Words, names and living things come from tools/build/landforms.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};

const { lessonText } = await import('../lib/score.js');
await fs.writeFile(lessonFile(LESSON), lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
