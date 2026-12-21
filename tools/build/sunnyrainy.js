#!/usr/bin/env node
/**
 * Lay the sunny-day and rainy-day lesson out over the society courtyard.
 *
 *   node tools/build/sunnyrainy.js     writes app/stages/societyyard.json
 *                                      and app/lessons/evs-nur-sunny-rainy.json
 *
 * One courtyard of a housing society, seen through one day that turns: sun,
 * then cloud, then rain, then sun again. The courtyard itself is laid out
 * here too (`stage`, below), so the puddles, the washing and the tree are
 * where the lesson's own things expect them.
 *
 *   SUNNY      the sun in the sky and every pot and chair with a dark shadow
 *   CAP        a boy in a cap, standing in the sun
 *   CLOTHES    the washing on the line, drying in the sun
 *   CLOUDS     the sky goes grey and the shadows go; a dark cloud comes over
 *   RAIN       it rains: drops land and splash, the cement goes dark, puddles fill
 *   UMBRELLA   the boy again, under an umbrella; the rain breaks on it and drips off its rim
 *   RAINCOAT   a girl in a yellow raincoat
 *   PAPER BOAT a paper boat sails across the big puddle, leaving ripples
 *   FROG       a frog hops across the cement and jumps into a puddle: splash, croak
 *   RAINBOW    the rain stops, the sun comes back, and a rainbow stands over the wall
 *
 * "Hello kids!" first; the whole day named again last. Each thing has its
 * name in the air in solid letters with its Hindi on a card under it.
 *
 * The boy, girl, umbrella, cap, frog and boat are real models; the sun, the
 * cloud, the rain, the puddles, the splash and the rainbow are drawn
 * (rainbow.js, rainfall.js, realwater.js, wake.js), because none of them is
 * a thing one can scan.
 *
 * The lesson's words are written HERE, in English and Hindi; Marathi and
 * Odia come from raw/translations/. A clip is named after its step, so
 * adding or moving a step means recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { INK, ids, signs, sky, thing } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'evs-nur-sunny-rainy';

const SAY = {
  hello: { en: 'Hello kids! Today we will see a sunny day and a rainy day.', hi: 'नमस्ते बच्चो! आज हम धूप वाला दिन और बारिश वाला दिन देखेंगे।' },
  sunny: { en: 'Look, the sun is shining. It is a sunny day!', hi: 'देखो, सूरज चमक रहा है। आज धूप वाला दिन है!' },
  cap: { en: 'On a sunny day, we wear a cap.', hi: 'धूप में हम टोपी पहनते हैं।' },
  clothes: { en: 'The sun dries our wet clothes.', hi: 'धूप हमारे गीले कपड़े सुखाती है।' },
  clouds: { en: 'Oh! Dark clouds are coming.', hi: 'अरे! काले बादल आ रहे हैं।' },
  rain: { en: 'Now it is raining. Drip, drop, splash!', hi: 'अब बारिश हो रही है। टप, टप, छप!' },
  umbrella: { en: 'In the rain, we open an umbrella.', hi: 'बारिश में हम छाता खोलते हैं।' },
  raincoat: { en: 'We can wear a raincoat, too.', hi: 'हम रेनकोट भी पहन सकते हैं।' },
  boat: { en: 'Let us sail a paper boat in the puddle!', hi: 'चलो, पानी में कागज़ की नाव चलाएँ!' },
  frog: { en: 'A frog hops in the rain. Croak, croak!', hi: 'बारिश में मेंढक कूदता है। टर्र, टर्र!' },
  rainbow: { en: 'The rain stops. The sun comes out, and look, a rainbow!', hi: 'बारिश रुक गई। सूरज निकल आया, और देखो, इंद्रधनुष!' },
  last: { en: 'A sunny day and a rainy day. Both are fun!', hi: 'धूप वाला दिन और बारिश वाला दिन। दोनों में मज़ा है!' },
};

const WORD = {
  sunny: ['SUNNY', 'धूप'],
  cap: ['CAP', 'टोपी'],
  clothes: ['CLOTHES', 'कपड़े'],
  clouds: ['CLOUDS', 'बादल'],
  rain: ['RAIN', 'बारिश'],
  umbrella: ['UMBRELLA', 'छाता'],
  raincoat: ['RAINCOAT', 'रेनकोट'],
  boat: ['PAPER BOAT', 'कागज़ की नाव'],
  frog: ['FROG', 'मेंढक'],
  rainbow: ['RAINBOW', 'इंद्रधनुष'],
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, step: 7500, boat: 10000, frog: 10000, rainbow: 9000, last: 8000 };

/**
 * Where things are. The child sits at 0 0 0, eyes 1.25 m up, looking along
 * -z. The names hang over the middle of the yard, against the open sky over
 * the wall. The boy stands to the left of them, the girl to the right, both
 * near (under three metres), so each is big in the view and neither is behind
 * a name. The sun light comes from the left.
 */
const PLAN = {
  word: { x: 0.1, y: 2.55, z: -6.6, most: 0.66, widest: 4.0 },
  hindi: { y: 1.82, height: 0.52 },
  /** Up on the left, between the tree and the names: clear of the tree's crown, and low enough to be in the teacher's picture. */
  sun: { x: -12.5, y: 25.3, z: -50, radius: 4.4 },
  cloud: { x: 0, y: 16, z: -26, width: 90, depth: 18, height: 8 },
  rain: { x: 0.5, y: 0, z: -3.5, width: 30, depth: 26, height: 13 },
  /** A rainbow over the wall: its foot line far off, so the arch stands in the open sky. */
  bow: { x: 0, y: 0, z: -58, radius: 44, band: 1.7 },
  boy: { x: -1.3, z: -2.8, tall: 1.15 },
  /**
   * Held in the boy's hand and LEANT over his head, as a child holds one. Stood straight up from the hand it was a
   * beach parasol beside him: its dome was over his hand, and a long way above him.
   */
  umbrella: { right: 0.3, near: 0.04, up: 0.42, tall: 1.35, wide: 0.62, rim: 0.735, lean: 16, yaw: 20 },
  /** Sits on his head: how far up from his feet, and how far forward of his middle. */
  cap: { up: 0.985, forward: 0.08, long: 0.54, yaw: 14 },
  girl: { x: 1.45, z: -2.9, tall: 1.05 },
  /**
   * The puddles: where on the cement, how far across, and how they are turned. The first is the boat's and the
   * second the frog's, both under four metres from the child; the others lie about the yard, because a yard
   * after rain is wet all over and not in one place.
   */
  puddles: [
    { x: 0.6, z: -3.9, radius: 1.0, yaw: 0 },
    { x: -2.25, z: -3.35, radius: 0.62, yaw: -25 },
    { x: 2.3, z: -7.2, radius: 0.72, yaw: 20 },
    { x: -1.4, z: -7.6, radius: 0.55, yaw: 50 },
    { x: 5.6, z: -2.6, radius: 0.5, yaw: -30 },
  ],
  /** Water stands this high over the cement (realwater.js draws its surface there). */
  level: 0.075,
};

/**
 * The yard itself (app/stages/societyyard.json), in metres. The child stands
 * in the middle of it; the wall runs all round, the flats' own front is the
 * right-hand side.
 */
const YARD = {
  left: -7.6, right: 8.9, far: -10.6, near: 5.3,
  /** The gate in the wall ahead, right of the names: the middles of its two pillars. */
  gate: [1.5, 4.5],
  /** The big tree in the far left corner, and the round brick seat built round its foot. */
  tree: { x: -6.2, z: -7.5, tall: 6.6, seat: 1.05 },
  /**
   * The washing line: on the right, near, its clothes facing the child. It has to be on the right: the sun is on
   * the left, and a cloth hung on the left that faces the child is edge-on to the sun, and dark.
   */
  washing: { x: 4.0, z: -4.8, turn: 50, size: 1.4 },
  /** The door of the flats, and the footpath along their foot. */
  door: { z: -1.6 },
  /** The children's hopscotch: its near end, and how it is turned. */
  hopscotch: { x: -3.3, z: -1.7, turn: 15 },
};

/**
 * The checker allows a place four different models. A yard that is one wall is a car park: the first yard here
 * was that, and it was sent back as "a big empty yard with small things in it".
 */
const BUDGET = {
  distinctProps: 15,
  triangles: 195000,
  drawCalls: 110,
  why:
    'A housing-society yard is made of many small things, and with few of them it was an empty car park. Fifteen models are placed one by one where a place is allowed four ' +
    '(the wall, a block of flats, a veranda house, an old house, the corner shop, a far tall block, the tree, a bench, the washing line, the seesaw, a ball, a bicycle, the water tank, a bucket, a car); ' +
    'four more kinds (wall, chairs, palms in pots, leafy plants in pots) are each fetched once and drawn in all their places with one instruction. The buildings are light (the flats are 518 triangles) and throw no shadow. ' +
    'Triangles: the checker adds every lesson thing at once and counts each shadow caster twice. That is about 100,000 for the boy, his cap, his umbrella, the girl, the frog, the boat and the two pigeons, ' +
    'which are never shown together (the most in one step is the boy, his cap and the pigeons). Measured in the browser, looking ahead, shadow pass included: 90,000 to 125,000 a step, under the usual 150,000. ' +
    'Drawing instructions: the checker counts 106, of which 25 are those same lesson things; the corner shop seen through the gate is 16 and the washing line 11. ' +
    'The sun, the cloud, the rain, the puddles and the rainbow are drawn, and so are the gate, the brick seat, the flats\' door, the footpath, the tap, the hedge and the flower bed (app/src/builders/societyyard.js, garden.js).',
};

const font = await loadFont();
const tables = await loadTables();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const sign = signs(font, PLAN);

/* ---------------------------------------------------------------- the place */

const STAGE = 'societyyard';
const { left: L, right: R, far: FAR, near: NEAR } = YARD;
const WALL = 6.26; // metres: one length of the wall model
/** A length of the boundary wall from `a` to `b` along x, on the line z. */
const wallAhead = (a, b, z, more = {}) => ({ model: 'realyardwall', position: at((a + b) / 2, 0, z), rotation: '0 0 0', scale: at((b - a) / WALL, 1, 1), ...more });
const spots = (list) => list.map((spot) => spot.map(n3).join(' ')).join(', ');
/** One kind of thing stood in many places: fetched once and drawn with one instruction ("x z size turn [height]"). */
const many = (model, places, comment) => ({ build: 'planted', contact: false, position: '0 0 0', ...(comment ? { _comment: comment } : {}), params: { model, spots: spots(places) } });
const [gateLeft, gateRight] = YARD.gate;
const treeScale = YARD.tree.tall / library.realoakfull.height;

const stage = {
  id: STAGE,
  _comment:
    'The courtyard of a housing society in an Indian town, where the children of the flats play: the sunny-day and rainy-day lesson is taught here. ' +
    'The child stands on the cement of a small yard with things all round, as such a yard has. On the RIGHT, the side the sun shines on, is the front of the block of flats itself: its door under a canopy, a footpath along its foot with a bicycle, pots, chairs and a water tank. ' +
    'Ahead is the boundary wall with the gate in it (one leaf open: the lane and a shop are seen through it), a bed of flowers and pots along its foot and a seesaw; the sky over the wall is left open for the names and the rainbow. ' +
    'In the far left corner a big tree stands in a round brick seat, with a bench by it; the tap with its bucket is on the left wall. The washing hangs on its line on the right, near, in the sun. A hopscotch is chalked on the cement. ' +
    'No grass and no hill anywhere: the ground is cement and the horizon is roofs. The sun comes in from the left over the low wall, so every person, pot and puddle throws a clear dark shadow. ' +
    'WRITTEN BY tools/build/sunnyrainy.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.36, turn: -116, _comment: 'Turned so the bright spot in the photographed sky is on the child\'s left, where the sun light below comes from.' },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 60 },
  sun: { position: '-11.8 11.7 7', color: '#fff3e0', intensity: 2.3, _comment: 'Low on the child\'s left and a little behind: shadows fall to the right and away, on to the open cement.' },
  light: { sky: '#dde7ee', ground: '#8a8172', intensity: 0.26 },
  fog: { color: '#d9dfe3', near: 45, far: 150 },
  shadows: true,
  shadow: { extent: 15, mapSize: 3072, centre: '0.5 0 -3.5', contactLift: 0.02 },
  start: { position: '0 1.25 0.2', facing: 0 },
  props: [
    {
      build: 'path', contact: false, castShadow: false, position: at((L + R) / 2, 0, (FAR + NEAR) / 2),
      _comment: 'The yard: cement slabs from wall to flats, dyed a warm grey. Left its own pale colour it burnt out to plain white in the sun, with no joint or shadow to be seen on it.',
      params: { length: NEAR - FAR + 0.6, width: R - L + 0.6, kerb: 0, surface: 'paving', tint: '#bdb5a8', repeat: 11 },
    },
    {
      build: 'path', contact: false, castShadow: false, position: at((L + R) / 2, 0, FAR + 0.95), rotation: '0 90 0',
      _comment: 'A band of red-oxide floor along the foot of the wall ahead, as old yards have.',
      params: { length: R - L, width: 1.5, kerb: 0, surface: 'plaster', tint: '#b9705a', repeat: 12 },
    },
    {
      build: 'path', contact: false, castShadow: false, position: at(0, 0, FAR - 4.2), rotation: '0 90 0',
      _comment: 'The lane outside the gate.',
      params: { length: 80, width: 6.6, kerb: 0.12, surface: 'asphalt', repeat: 26, lane: true },
    },
    {
      build: 'yardmarks', contact: false, castShadow: false, position: '0 0 0',
      _comment: 'Drawn on the cement: the joints between the slabs, and the children\'s hopscotch.',
      params: { slabs: [L + 0.3, FAR + 1.7, R - 1.7, NEAR - 0.3].map(n3).join(' '), every: 1.6, joint: '#7b7468', hopscotch: `${YARD.hopscotch.x} ${YARD.hopscotch.z} ${YARD.hopscotch.turn}` },
    },
    {
      build: 'yardworks', contact: false, castShadow: true, position: '0 0 0',
      _comment: 'Built of brick and iron (societyyard.js): the gate with its lamps, the round seat round the tree, the door of the flats under its canopy, the footpath along the flats, the tap on its post.',
      params: {
        gate: `${gateLeft} ${gateRight} ${FAR}`,
        seat: `${YARD.tree.x} ${YARD.tree.z} ${YARD.tree.seat} 0.42`,
        door: `${n3(R - 0.06)} ${YARD.door.z} -90`,
        footpath: `${n3(R - 1.7)} ${n3(FAR + 0.3)} ${n3(R - 0.05)} ${n3(NEAR - 0.3)} 0.1`,
        tap: `${n3(L + 0.4)} -2.2 90`,
      },
    },

    // The society's boundary wall. Ahead, in three lengths, with the gate between the second and the third.
    wallAhead(L, (L + gateLeft - 0.31) / 2, FAR, { _comment: 'The boundary wall ahead, either side of the gate: the sky and the roofs beyond show over it.' }),
    wallAhead((L + gateLeft - 0.31) / 2, gateLeft - 0.31, FAR),
    wallAhead(gateRight + 0.31, R + 0.1, FAR),
    {
      build: 'planted', contact: false, position: '0 0 0',
      _comment: 'And down the left side (the side the sun comes from: it shades only a strip of the yard) and behind the child: the wall closes the yard all round, so no ground is seen running off to the sky.',
      params: {
        model: 'realyardwall',
        spots: spots([
          [L, FAR + WALL / 2, 1, 90], [L, FAR + WALL * 1.5, 1, 90], [L, FAR + WALL * 2.5, 1, 90],
          [L + WALL / 2, NEAR, 1, 180], [L + WALL * 1.5, NEAR, 1, 180], [L + WALL * 2.5, NEAR, 1, 180],
        ]),
      },
    },

    // The flats: the block the children live in is the right-hand side of the yard, its front in the sun.
    { _comment: 'On the right, the sunny side: the block of flats the children live in. Its own front wall is the side of the yard.', model: 'realflatsfive', position: at(R + 6.46, 0, -3), rotation: '0 -90 0', scale: '1 1 1', contact: false, castShadow: false },
    { _comment: 'Across the lane, ahead on the right: the next block.', model: 'realflatsfive', position: '27 0 -34', rotation: '0 -30 0', scale: '1 1 1', contact: false, castShadow: false },
    { _comment: 'Behind the child, over the wall: another block.', model: 'realflatsfive', position: '-2 0 16', rotation: '0 180 0', scale: '1 1 1', contact: false, castShadow: false },

    // The neighbours, over the wall on the left and across the lane.
    { _comment: 'Beyond the left wall: low houses, so the sun comes in over them.', model: 'realverandahouse', position: '-13.6 0 -1.5', rotation: '0 90 0', scale: '1 1 1', contact: false, castShadow: false },
    { model: 'realoldhouse', position: '-15.2 0 -12', rotation: '0 90 0', scale: '1 1 1', contact: false, castShadow: false },
    { _comment: 'Across the lane, seen through the gate: the corner shop.', model: 'realkiranashop', position: '5.6 0 -19.6', rotation: '0 -8 0', scale: '1 1 1', contact: false, castShadow: false },
    { _comment: 'Far off: a tall block, so the edge of the world is a town.', model: 'realflatsnine', position: '-46 0 -58', rotation: '0 25 0', scale: '1 1 1', contact: false, castShadow: false },

    // The tree in the corner, in its round brick seat, and the bench by it.
    { _comment: 'A big old tree in the far left corner: its shade falls across the corner and on to the wall, away from the names.', model: 'realoakfull', position: at(YARD.tree.x, 0.3, YARD.tree.z), rotation: '0 40 0', scale: at(treeScale, treeScale, treeScale), contact: false },
    { _comment: 'A bench in the shade of the tree, against the wall.', model: 'realwoodbench', position: at(-3.5, 0, FAR + 0.85), rotation: '0 0 0', scale: '1 1 1' },

    // The washing, near, in the sun.
    { _comment: 'The washing, hung out in the sun on the right: near, and turned so the clothes face the child.', model: 'realwashline', position: at(YARD.washing.x, 0, YARD.washing.z), rotation: `0 ${YARD.washing.turn} 0`, scale: at(YARD.washing.size, YARD.washing.size, YARD.washing.size) },

    // Along the wall ahead: a bed of flowers, pots, and the seesaw.
    {
      build: 'flowerbed', contact: false, castShadow: false, position: '0 0 0',
      _comment: 'A bed of marigolds and vinca at the foot of the wall ahead.',
      params: { beds: [`-0.85 ${n3(FAR + 0.75)} 2.7 0.75`], bands: ['#ff9a1f', '#f24e8a', '#ffd21f', '#fbfaf2'], thick: 18, soil: '#5a4030', kerb: '#b9452e', seed: 5 },
    },
    { _comment: 'The children\'s seesaw, on the left in front of the tree, and a ball left beside it.', model: 'realseesawwood', position: '-4.2 0 -5.9', rotation: '0 22 0', scale: '1.2 1.2 1.2' },
    { model: 'realredball', position: '-2.7 0 -6.7', rotation: '0 0 0', scale: '1.2 1.2 1.2' },

    // Along the flats: a bicycle, chairs by the door, pots, the water tank.
    { _comment: 'A bicycle left by the flats\' door, plastic chairs and potted plants along their front, the black water tank.', model: 'realbicyclelight', position: at(R - 1.0, 0.1, -6.6), rotation: '0 -8 0', scale: '1 1 1' },
    many('realplasticchair', [[R - 2.2, FAR + 1.0, 1, -25], [R - 3.1, FAR + 0.85, 1, 20]], 'Two plastic chairs in the corner by the gate.'),
    { model: 'realwatertank', position: at(R - 0.8, 0.1, 2.3), rotation: '0 0 0', scale: '1 1 1' },

    // By the tap on the left wall: a bucket under it, and pots.
    { _comment: 'A bucket under the tap, and pots along the left wall.', model: 'realbucket', position: at(L + 1.02, 0.05, -2.2), rotation: '0 0 0', scale: '1.3 1.3 1.3', contact: false },
    many('realpottedpalm', [
      [gateLeft - 0.75, FAR + 0.8, 1.15, 20], [gateRight + 0.75, FAR + 0.8, 1.15, 200],
      [R - 2.1, -3.5, 1.0, 130], [R - 2.1, 0.3, 1.0, 10], [L + 1.45, -0.3, 1.1, 0],
    ], 'Palms in white pots: either side of the gate, either side of the flats\' door, and by the tap.'),
    many('realpottedplant', [
      [R - 0.75, -4.4, 0.95, 0, 0.1], [R - 0.75, -8.6, 1.0, 60, 0.1], [R - 0.7, -5.5, 0.8, 140, 0.1], [R - 0.7, 3.4, 0.9, 100, 0.1],
      [L + 1.55, -4.6, 1.1, 70], [L + 1.55, 2.4, 0.95, 200], [-2.0, NEAR - 1.5, 1.0, 40],
    ], 'Leafy plants in clay pots, along the flats and the left wall.'),
    {
      build: 'hedges', contact: false, position: '0 0 0',
      _comment: 'A clipped hedge along the foot of the left wall (with a gap at the tap) and of the wall behind the child: those two walls face away from the sun, and bare they were two long dull sheets.',
      params: {
        runs: [
          [L + 0.62, YARD.tree.z + 1.5, L + 0.62, -3.3], [L + 0.62, -1.1, L + 0.62, NEAR - 0.62],
          [L + 0.62, NEAR - 0.62, 0.6, NEAR - 0.62], [6.4, NEAR - 0.62, R - 1.9, NEAR - 0.62],
        ].map((run) => run.map(n3).join(' ')),
        height: 0.95, thick: 0.62,
      },
    },
    { _comment: 'Behind the child: a car parked along the wall.', model: 'realcar', position: at(3.5, 0, NEAR - 1.55), rotation: '0 90 0', scale: '1 1 1', castShadow: false },
  ],
};

/* ------------------------------------------------------------- the weather */

// (Not `sun`: the land's own sun light is the page's `#sun`, and a lesson
// thing of the same name would be taken for it.)
const sun = sky('sunDisc', 'sunglow', PLAN.sun, { radius: PLAN.sun.radius });
const grey = sky('greySky', 'overcast', { x: 0, y: 0, z: 0 });
const cloud = sky('rainCloud', 'stormcloud', PLAN.cloud, {
  width: PLAN.cloud.width, depth: PLAN.cloud.depth, height: PLAN.cloud.height, puffs: 140, size: 13, drift: 1.5, seed: 6,
});

/** Where the umbrella's handle is, and the top and rim of its dome: the rain stops there. */
const held = { x: PLAN.boy.x + PLAN.umbrella.right, y: PLAN.umbrella.up, z: PLAN.boy.z + PLAN.umbrella.near };
/** A point this far up the leant pole (the lean is about the model's own z, then it is turned by its yaw). */
const upPole = (far) => {
  const lean = (PLAN.umbrella.lean * Math.PI) / 180, yaw = (PLAN.umbrella.yaw * Math.PI) / 180;
  const side = -Math.sin(lean) * far;
  return { x: held.x + side * Math.cos(yaw), y: held.y + Math.cos(lean) * far, z: held.z - side * Math.sin(yaw) };
};
const domeTop = upPole(PLAN.umbrella.tall), domeRim = upPole(PLAN.umbrella.tall * PLAN.umbrella.rim);
const dome = [domeTop.x, domeTop.y, domeTop.z, PLAN.umbrella.wide, domeRim.y].map(n3).join(' ');
const rain = sky('rainFall', 'rainfall', PLAN.rain, {
  width: PLAN.rain.width, depth: PLAN.rain.depth, height: PLAN.rain.height, drops: 520, near: 340, reach: 10, seed: 5,
  // The puddles start filling when the rain does and stay full for the boat and the frog;
  // the cement dries once the sun is back.
  after: 0.8, fills: 6, drains: 0, dries: 6,
  roofs: [`cone ${dome} #umbrella`],
});

const puddles = PLAN.puddles.map((puddle, i) => ({
  id: `puddle${i + 1}`, build: 'waterbody', contact: false, castShadow: false,
  params: { shape: 'pond', radius: puddle.radius, rainfed: Number(n3(puddle.radius * 1.1)), stretch: 1.5, mud: '#5c5a55', color: '#3a5560', trees: 0 },
  position: at(puddle.x, 0, puddle.z),
  rotation: `0 ${puddle.yaw} 0`,
}));

const bow = sky('bow', 'rainbowband', PLAN.bow, { band: -1, radius: PLAN.bow.radius, width: PLAN.bow.band, opacity: 0.92, sweep: 2.4 });

/* ------------------------------------------------------------ the people */

const boy = thing(library, 'boy', 'realkid', PLAN.boy, PLAN.boy.tall, 14, { arrive: 'pop' });
const capScale = PLAN.cap.long / library.realcap.depth;
const cap = {
  id: 'cap', model: 'realcap', contact: false,
  position: at(PLAN.boy.x, PLAN.cap.up, PLAN.boy.z + PLAN.cap.forward),
  rotation: `0 ${PLAN.cap.yaw} 0`,
  scale: at(capScale, capScale, capScale),
  arrive: 'pop',
};
const umbrella = thing(library, 'umbrella', 'realumbrella', held, PLAN.umbrella.tall, PLAN.umbrella.yaw, { arrive: 'pop', contact: false, lean: PLAN.umbrella.lean });
const girl = thing(library, 'girl', 'realraincoatgirl', PLAN.girl, PLAN.girl.tall, -14, { arrive: 'pop' });

/**
 * Life in the yard while the sun is out: two pigeons pecking on the cement by the gate. When the clouds come
 * they are gone (birds take shelter before the rain), and they are back with the rainbow.
 */
const pigeon = (id, x, z, yaw, speed) => ({
  id, model: 'realpigeon',
  position: at(x, 0, z), rotation: `0 ${yaw} 0`, scale: at(1.7, 1.7, 1.7),
  clip: 'SKM_Pigeon|SKM_Pigeon|Pigeon_Bite', clipSpeed: speed,
  arrive: 'pop',
});
const pigeons = [pigeon('pigeon1', 0.9, -5.3, -70, 0.8), pigeon('pigeon2', 2.0, -6.3, 130, 0.65)];

/* ------------------------------------------------- the boat and the frog */

const pool = PLAN.puddles[0];
const BOAT_SIZE = 0.85; // metres long: four times a real one, or it is a white speck at four metres
const boatScale = BOAT_SIZE / library.realpaperboat.width;
const boat = {
  id: 'boat', model: 'realpaperboat', contact: false, castShadow: true,
  position: at(pool.x - 0.95, PLAN.level, pool.z + 0.1),
  scale: at(boatScale, boatScale, boatScale),
  arrive: 'pop',
  perform: {
    bob: { high: 0.012, every: 1.6 },
    loop: [0, 16],
    path: [
      { t: 0, at: [pool.x - 0.95, PLAN.level, pool.z + 0.1], yaw: 8 },
      { t: 4, at: [pool.x - 0.2, PLAN.level, pool.z - 0.12], yaw: -6 },
      { t: 8, at: [pool.x + 0.75, PLAN.level, pool.z + 0.05], yaw: 10 },
      { t: 12, at: [pool.x + 0.05, PLAN.level, pool.z + 0.22], yaw: 175 },
      { t: 16, at: [pool.x - 0.95, PLAN.level, pool.z + 0.1], yaw: 368 },
    ],
  },
};
const boatWake = {
  id: 'boatWake', build: 'wake', contact: false, castShadow: false,
  params: { of: 'boat', level: PLAN.level, every: 0.5, life: 2.6, from: 0.18, to: 0.9 },
  position: at(0, 0, 0),
};

const pond = PLAN.puddles[1];
const FROG_LONG = 0.56; // well over life: a real frog is a thumb at four metres
const frogScale = FROG_LONG / library.realfrog.width;
const sitting = PLAN.level - 0.04; // half in the water once it is in
const hops = [
  [pond.x - 1.6, 0, pond.z + 1.35],
  [pond.x - 1.15, 0, pond.z + 0.95],
  [pond.x - 0.7, 0, pond.z + 0.55],
  [pond.x, sitting, pond.z],
];
/** When each hop lands: three on the cement, then the big one into the puddle. */
const LAND = [0, 1.2, 2.4, 3.8];
const frog = {
  id: 'frog', model: 'realfrog', contact: false,
  position: at(...hops[0]),
  scale: at(frogScale, frogScale, frogScale),
  sound: 'frog.mp3',
  arrive: 'pop',
  perform: {
    // Its own front is along +x: turned so it looks the way it hops.
    nose: 90,
    calls: 5.6,
    path: [
      { t: LAND[0], at: hops[0], stop: true, arc: 0.28 },
      { t: LAND[1], at: hops[1], stop: true, arc: 0.28 },
      { t: LAND[2], at: hops[2], stop: true, arc: 0.45 },
      { t: LAND[3], at: hops[3], stop: true },
    ],
  },
};
const frogSplash = {
  id: 'frogSplash', build: 'splash', contact: false, castShadow: false,
  params: { during: `${LAND[3]} ${LAND[3]}`, drops: 60, size: 0.04, high: 0.55, wide: 0.6, rings: 5, across: 1.4, seed: 4 },
  position: at(pond.x, PLAN.level, pond.z),
};

/* ----------------------------------------------------------------- names */

const signsOf = Object.fromEntries(Object.entries(WORD).map(([key, [word, hindi]]) => {
  const color = {
    sunny: INK.sun, cap: INK.red, clothes: INK.city, clouds: '#5b21b6', rain: INK.rain, // clouds: a strong violet, the slate ink was lost against the grey sky
    umbrella: INK.red, raincoat: INK.earth, boat: INK.rain, frog: INK.leaf, rainbow: INK.city,
  }[key];
  // UMBRELLA is moved right and made narrower: the open umbrella over the boy's head stood in front of its first letter.
  const more = key === 'sunny' ? { side: INK.sunEdge } : key === 'umbrella' ? { x: 0.75, widest: 3.2 } : {};
  return [key, sign(key[0].toUpperCase() + key.slice(1), word, hindi, color, more)];
}));

// The lesson's own name, for "Hello kids!": the yard stood empty and nameless on the first step.
const title = sign('Title', 'SUNNY AND RAINY', 'धूप और बारिश', INK.city, { widest: 4.4 });

const objects = [
  ...title, ...Object.values(signsOf).flat(),
  sun, grey, cloud, rain, ...puddles, bow,
  boy, cap, umbrella, girl, ...pigeons, boat, boatWake, frog, frogSplash,
];
const { steps, add: step } = stepsFor(LESSON, tables, old);
const wet = [grey.id, cloud.id, rain.id, ...ids(puddles)];
const sunny = [sun.id, ...ids(pigeons)];

// "Hello kids!": the courtyard on a bright morning.
step(SAY.hello, LENGTH.hello, { show: [...ids(title), ...sunny, boy.id] });
// "Look, the sun is shining. It is a sunny day!"
step(SAY.sunny, LENGTH.step, { show: [...ids(signsOf.sunny), ...sunny] });
// "On a sunny day, we wear a cap."
step(SAY.cap, LENGTH.step, { show: [...ids(signsOf.cap), ...sunny, boy.id, cap.id] });
// "The sun dries our wet clothes.": the washing on the line in the yard, in the sun.
step(SAY.clothes, LENGTH.step, { show: [...ids(signsOf.clothes), ...sunny] });
// "Oh! Dark clouds are coming.": the light goes dull, the shadows go.
step(SAY.clouds, LENGTH.step, { show: [...ids(signsOf.clouds), grey.id, cloud.id] });
// "Now it is raining. Drip, drop, splash!": drops land, the cement darkens, the puddles fill.
step(SAY.rain, LENGTH.step, { show: [...ids(signsOf.rain), ...wet] });
// "In the rain, we open an umbrella.": the boy again, the rain breaking on the umbrella.
step(SAY.umbrella, LENGTH.step, { show: [...ids(signsOf.umbrella), ...wet, boy.id, umbrella.id] });
// "We can wear a raincoat, too."
step(SAY.raincoat, LENGTH.step, { show: [...ids(signsOf.raincoat), ...wet, girl.id] });
// "Let us sail a paper boat in the puddle!"
step(SAY.boat, LENGTH.boat, { show: [...ids(signsOf.boat), ...wet, boat.id, boatWake.id] });
// "A frog hops in the rain. Croak, croak!": three hops on the cement, then into the puddle.
step(SAY.frog, LENGTH.frog, { show: [...ids(signsOf.frog), ...wet, frog.id, frogSplash.id] });
// "The rain stops. The sun comes out, and look, a rainbow!"
step(SAY.rainbow, LENGTH.rainbow, { show: [...ids(signsOf.rainbow), ...sunny, bow.id, ...ids(puddles)] });
// "A sunny day and a rainy day. Both are fun!"
step(SAY.last, LENGTH.last, { show: [...sunny, bow.id, ...ids(puddles), boy.id, cap.id, girl.id] });

// Thin letters: the shared helper's depth was made for big names twenty steps off; on a name this
// small and this near, letters as deep as they are tall read as a row of slabs seen from below.
for (const o of objects) if (o.build === 'letter3d') o.params.depth = Math.min(o.params.depth, Math.max(0.04, Math.round(o.params.height * 28) / 100));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'A sunny day and a rainy day, as one housing-society courtyard through one day. "Hello kids!" first. ' +
    'SUNNY: the sun and dark shadows. CAP: a boy in a cap. CLOTHES: the washing drying on the line. CLOUDS: grey sky, a dark cloud, the shadows go. ' +
    'RAIN: drops land and splash, the cement darkens, puddles fill. UMBRELLA: the boy under an umbrella, the rain breaking on it. RAINCOAT: a girl in a yellow raincoat. ' +
    'PAPER BOAT: it sails across the big puddle. FROG: it hops across the cement and into a puddle, splash, croak. RAINBOW: the rain stops, the sun comes back, a rainbow over the wall. ' +
    'Each name in solid letters and in Hindi. The weather, puddles and rainbow are drawn. Words and layout both come from tools/build/sunnyrainy.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
const stageFile = path.join(ROOT, 'app', 'stages', `${STAGE}.json`);
await fs.writeFile(stageFile, `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile)}; ${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
