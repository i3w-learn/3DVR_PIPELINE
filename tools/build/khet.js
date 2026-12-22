#!/usr/bin/env node
/**
 * Build the cosy farm, and lay the under-the-ground lesson out as a WALK
 * through it.
 *
 *   node tools/build/khet.js     rewrites app/stages/cosyfarm.json
 *                                and app/lessons/hin-lkg-khet-upar-niche.json
 *
 * Manas asked for this on 12 December 2026: "create the whole farm and then
 * show that… when the child starts walking they can explore one by one all
 * the parts", with a picture of a garden game to go by. So the farm is all
 * there from the first moment: a footpath from the gate to a red barn, seven
 * beds beside it, fields of corn, wheat and pumpkins either side, a well, a
 * cart, hay, trees and hills. Nothing appears and nothing is taken away
 * except the names.
 *
 * The lesson is a walk along the path. A step says where the child stands
 * (`stand`) and the land slides them there at a walking pace, never turning
 * them (app/src/behaviours/travel.js); the voice waits until they arrive.
 * Each bed is a low bank of earth cut open on the side the child comes up to,
 * so "a carrot grows under the ground" can be SEEN: the root is in the earth
 * below the ground line and its leaves stand on the grass above.
 *
 * The beds stand left and right of the path by turns, so from the gate the
 * child sees all of them at once, and each walk is a short slant across the
 * path that ends square in front of the next bed.
 *
 * The eight sentences are the lesson's own, word for word, so every recorded
 * clip still belongs to its step. The words are written HERE, in English and
 * Hindi (`say`); Marathi and Odia come from raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { VEG_COLOURS } from '../../app/src/builders/veg-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, cap, n3 } from '../lib/shelf.js';

const LESSON = 'hin-lkg-khet-upar-niche';
const STAGE = 'cosyfarm';

/* ----------------------------------------------------------- the farm -- */

/** A bed: a bank of earth this wide across its flat top, this high, this far back, with sides that slope out this far. */
const BANK = { wide: 2.8, high: 1, deep: 1.3, slope: 0.6 };

/** The beds stand this far either side of the middle of the farm, and this far apart along it; the first is this far in. */
const BEDS = { side: 2.3, first: -6, apart: 5.6 };

/** The child stops this far in front of a bed's cut face. */
const BEFORE = 2.8;

/** Walking from one bed to the next, the child first steps this far past the middle of the path, level with a point this far in front of the bed they are leaving: round its corner, not through it. */
const ROUND = { across: 0.9, before: 1 };

/**
 * The barn at the far end of the path. Off to the LEFT, not straight ahead:
 * straight ahead it stood right behind the plants on the last beds, red
 * behind a red tomato; and to the right it stood behind the ABOVE cards,
 * which are on the right of every bed. From the gate it is still the thing
 * the path leads to.
 */
const BARN = { x: -13, z: -58, grown: 1.5 };

/** Bed number `i`: which side it is on, and where the middle of its cut face meets the ground. */
const bed = (i) => {
  const side = i % 2 === 0 ? -1 : 1;
  return { i, side, x: side * BEDS.side, z: BEDS.first - BEDS.apart * i, high: BANK.high };
};
const standAt = (b) => [b.x, 0, b.z + BEFORE];
const roundCorner = (b) => [-b.side * ROUND.across, 0, b.z + ROUND.before];
const spot = ([x, y, z]) => `${n3(x)} ${n3(y)} ${n3(z)}`;

/**
 * Everything on a bed is the size it was on the old cut bank times this: the
 * child now stands 2.8 m from the bed, not 3.6 m, and a thing three quarters
 * the size looks as big.
 */
const K = 0.78;

/* ------------------------------------------------------- the lesson -- */

/** The step that says hello, at the gate, with the whole farm ahead. */
const HELLO = {
  word: 'UNDER AND ABOVE', hindi: 'नीचे और ऊपर', color: '#8a4a12',
  say: { en: 'Hello kids! Some vegetables grow under the ground, and some grow above it.', hi: 'नमस्ते बच्चो! कुछ सब्ज़ियाँ ज़मीन के नीचे उगती हैं, और कुछ ज़मीन के ऊपर।' },
};

/** The first bed: bare earth, and two signboards standing on the ground line. */
const SOIL = {
  word: 'SOIL', hindi: 'मिट्टी', color: '#8a4a12',
  ground: { en: 'GROUND', hi: 'ज़मीन', right: 0.95, post: 0.24, height: 0.28 },
  say: { en: 'This is the soil of a field, and on top of it, the ground.', hi: 'यह खेत की मिट्टी है, और ऊपर ज़मीन।' },
};

/**
 * The three that grow under the ground. `long` is how long the root is, in
 * metres on the old bank (far bigger than life); `up` is how much of its top
 * shows above the ground line; `leaves` is the painted plant that stands on
 * the grass over it and how tall that is.
 */
const UNDER = [
  {
    id: 'carrot', model: 'realcarrot2', word: 'CARROT', hindi: 'गाजर', color: VEG_COLOURS.carrot, long: 1.1, up: 0.08,
    leaves: { crop: 'carrottop', tall: 1 },
    say: { en: 'A carrot grows under the ground.', hi: 'गाजर ज़मीन के नीचे उगती है।' },
  },
  {
    id: 'radish', model: 'realradish', word: 'RADISH', hindi: 'मूली', color: '#2f8f1f', long: 1.02, up: 0.08,
    leaves: { crop: 'radishtop', tall: 1 },
    say: { en: 'A radish grows underneath too.', hi: 'मूली भी नीचे उगती है।' },
  },
  {
    id: 'beetroot', model: 'realbeetroot', word: 'BEETROOT', hindi: 'चुकंदर', color: '#a3154f', long: 0.88, up: 0.05,
    leaves: { crop: 'beettop', tall: 0.95 },
    say: { en: 'And so does a beetroot.', hi: 'और चुकंदर भी।' },
  },
];

/**
 * The three that grow above the ground. `plant` is the painted plant; `size`
 * is how big one real vegetable is on it; `hung` is where each hangs, in
 * metres right of the plant's foot and up from it; `lean` tips it.
 */
const ABOVE = [
  {
    id: 'tomato', model: 'realtomato2', word: 'TOMATO', hindi: 'टमाटर', color: VEG_COLOURS.tomato,
    plant: { crop: 'tomatoplant', tall: 1.45, wide: 1.5 }, size: 0.5, across: true, hung: [[-0.36, 0.58], [0.33, 0.84], [0.03, 0.24]],
    say: { en: 'A tomato grows above the ground.', hi: 'टमाटर ज़मीन के ऊपर उगता है।' },
  },
  {
    id: 'corn', model: 'realcorncob', word: 'CORN', hindi: 'भुट्टा', color: VEG_COLOURS.corn,
    plant: { crop: 'cornplant', tall: 1.5 }, size: 0.78, hung: [[0.17, 0.42]], lean: -20,
    say: { en: 'Corn grows above it too.', hi: 'भुट्टा भी ऊपर उगता है।' },
  },
  {
    id: 'brinjal', model: 'realbrinjal2', word: 'BRINJAL', hindi: 'बैंगन', color: VEG_COLOURS.brinjal,
    plant: { crop: 'brinjalplant', tall: 1.4, wide: 1.5 }, size: 0.62, hung: [[-0.33, 0.2], [0.28, 0.36]],
    say: { en: 'And so does a brinjal.', hi: 'और बैंगन भी।' },
  },
];

/** The pair of small cards that says where the vegetable is: the Hindi word and, under it, the English. */
const WHERE = {
  under: { hi: 'नीचे', en: 'UNDER', right: 1.0, y: 0.5 },
  above: { hi: 'ऊपर', en: 'ABOVE', right: 1.22, y: 1.62 },
};
const CARD = { hi: 0.31, en: 0.235, gap: 0.04, colour: '#fff3b0' };

/** How far behind the cut a plant stands on the grass, and how far in front of the plant its vegetables hang. */
const BEHIND = 0.16 * K;
const IN_FRONT = 0.26 * K;

/** A name over a bed: the height of the letters' feet, the tallest they may be, the widest the word may be, and how far behind the cut it hangs. */
const NAME = { y: 3.0, most: 0.58, widest: 4, back: 0.8, hindiY: 2.38, hindiHigh: 0.43 };
/** The title, over the path, seen from the gate. */
const TITLE = { y: 3.05, most: 0.6, widest: 4.4, z: -5.6, hindiY: 2.42, hindiHigh: 0.44 };

/**
 * How long a step stays up, in milliseconds: the walk to its bed (about five
 * seconds) and then the time the old lesson gave it. `content:timing`
 * lengthens any its clip outlasts.
 */
const WALK = 5500;
const LENGTH = { hello: 9000, soil: 8000 + 3500, thing: 7000 + WALK };

const BUDGET = {
  triangles: 420000,
  drawCalls: 170,
  distinctProps: 18,
  why:
    'The whole farm stands at once, because the lesson is a walk through it: seven beds with the six vegetables on them, the barn, the well, the cart, hay, barrels and crates. ' +
    'The checker counts every model placed, twice over because the farm has sun shadows, and allows a place four kinds of model where a farm needs a dozen. ' +
    'The fields, the trees and the fences are each ONE model drawn in many places with one instruction (the `planted` builder), and the sky, the ground, the beds and the plants are drawn by builders and download nothing. ' +
    'Every model on the farm is a simple picture-book one (a tree is about 200 triangles, a corn plant 240). NOT YET MEASURED ON A HEADSET: if the walk is not smooth there, thin the fences first (they are a third of the count).',
};

/* --------------------------------------------------------------- tools -- */

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const measured = (model) => {
  if (!library[model]) throw new Error(`${model} is not in the library`);
  return library[model];
};

/** The same farm every time: a stand-in for chance that always gives the same numbers. */
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const random = seeded(20261212);
const between = (a, b) => a + random() * (b - a);

/** A painted plant standing on the grass of a bed, `right` metres from its middle and `back` metres behind the cut. */
const plantOn = (b, { crop, tall, wide }, right = 0, back = BEHIND, size = 1) => ({
  build: 'cropplant', contact: false,
  params: wide ? { crop, tall: Number(n3(tall * K * size)), wide: Number(n3(wide * K * size)) } : { crop, tall: Number(n3(tall * K * size)) },
  position: at(b.x + right, b.high - 0.03, b.z - back),
});

/** One that grows under the ground: the real root set into the earth of the cut, its leaves on the grass above it, and more of its leaves along the bed. */
function under(b, veg) {
  const size = measured(veg.model);
  const long = veg.long * K;
  const grown = Number(n3(long / size.height));
  return [
    {
      model: veg.model, contact: false,
      // Its middle is just in front of the cut, so the near half of it stands out of the earth.
      position: at(b.x, b.high - long + veg.up * K, b.z + 0.03),
      scale: at(grown, grown, grown),
    },
    plantOn(b, veg.leaves),
    // Two more of the same along the bed, further back: their roots are in the earth, where roots are, and cannot be seen.
    plantOn(b, veg.leaves, -0.9, 0.62, 0.72),
    plantOn(b, veg.leaves, 0.86, 0.7, 0.66),
  ];
}

/** One that grows above the ground: the painted plant on the grass, and the real vegetables hung on the near side of it. */
function above(b, veg) {
  const size = measured(veg.model);
  const grown = Number(n3((veg.size * K) / (veg.across ? size.width : size.height)));
  const hung = veg.hung.map(([across, up]) => {
    const thing = {
      model: veg.model, contact: false,
      position: at(b.x + across * K, b.high + up * K, b.z - BEHIND + IN_FRONT),
      scale: at(grown, grown, grown),
    };
    if (veg.lean) thing.rotation = `0 0 ${veg.lean}`;
    return thing;
  });
  return [plantOn(b, veg.plant), ...hung];
}

/** A name over a bed, in solid letters with the Hindi on a card. */
const nameOver = (b) => signs(font, {
  stand: { x: b.x },
  word: { y: NAME.y, z: b.z - NAME.back, most: NAME.most, widest: NAME.widest },
  hindi: { y: NAME.hindiY, z: b.z - NAME.back, height: NAME.hindiHigh },
});

/** The pair of cards that says where: the Hindi word, and the English under it. */
function where(b, key, { hi, en, right, y }) {
  const card = (id, char, height, foot) => ({
    id, build: 'glyph', contact: false, castShadow: false,
    params: { char, height, card: CARD.colour },
    position: at(b.x + right, foot, b.z + 0.02),
    arrive: 'pop',
  });
  return [card(`${key}Hindi`, hi, CARD.hi, y), card(`${key}English`, en, CARD.en, y - CARD.gap - CARD.en)];
}

/** One model as a prop of the farm. */
const prop = (model, x, z, more = {}) => {
  const p = { model, position: at(x, 0, z) };
  if (more.turn) p.rotation = `0 ${more.turn} 0`;
  if (more.grown) p.scale = at(more.grown, more.grown, more.grown);
  if (more.castShadow === false) p.castShadow = false;
  return p;
};

/** One model stood in many places: `spots` is a list of [x, z, grown, turned]. */
const planted = (model, spots, castShadow = true) => {
  measured(model);
  return {
    build: 'planted', position: '0 0 0', contact: false, castShadow,
    params: { model, spots: spots.map(([x, z, grown = 1, turn = 0]) => `${n3(x)} ${n3(z)} ${n3(grown)} ${Math.round(turn)}`).join(', ') },
  };
};

/** A plot of one crop: rows that run away from the child, between `x0` and `x1`, from `z0` back to `z1`. */
function plot(x0, x1, z0, z1, gapX, gapZ, grown) {
  const spots = [];
  for (let x = x0; x <= x1 + 1e-6; x += gapX) {
    for (let z = z0; z >= z1 - 1e-6; z -= gapZ) {
      spots.push([x + between(-0.12, 0.12), z + between(-0.15, 0.15), grown * between(0.88, 1.12), between(0, 360)]);
    }
  }
  return spots;
}

/* ---------------------------------------------------- the farm's file -- */

const beds = [0, 1, 2, 3, 4, 5, 6].map(bed);
const [soilBed, ...cropBeds] = beds;
const crops = [...UNDER, ...ABOVE];

const props = [];

// The footpath: in at the gate, up to each bed in turn, and on to the barn door.
const walked = [[0, 0, 7], [0, 0, 0]];
beds.forEach((b, i) => {
  if (i > 0) walked.push(roundCorner(beds[i - 1]));
  walked.push(standAt(b));
});
walked.push(roundCorner(beds[beds.length - 1]), [-2.5, 0, BARN.z + 14], [BARN.x + 3, 0, BARN.z + 10], [BARN.x, 0, BARN.z + 6.5]);

// The fields either side: [crop, how much it is grown, gap between rows, gap along a row], nearest the gate first.
const FIELDS = {
  left: [['cosycorn', 1.25, 1.5, 1.35], ['cosywheat', 1.35, 0.8, 0.75], ['cosypumpkin', 1.5, 2.1, 2.2], ['cosypeas', 1.25, 1.6, 1.5]],
  right: [['cosytomato', 1.2, 1.6, 1.5], ['cosycarrot', 1.3, 1.0, 0.95], ['cosypotato', 1.4, 1.5, 1.4], ['cosyonion', 1.3, 1.0, 0.95]],
};
const PLOT = { near: 7.4, far: 13.2, first: -3.5, long: 8.4, gap: 2 };
const plots = [];
for (const [side, list] of [[-1, FIELDS.left], [1, FIELDS.right]]) {
  list.forEach(([model, grown, gapX, gapZ], i) => {
    const z0 = PLOT.first - i * (PLOT.long + PLOT.gap);
    const x0 = side < 0 ? -PLOT.far : PLOT.near;
    const x1 = side < 0 ? -PLOT.near : PLOT.far;
    plots.push({ model, spots: plot(x0 + 0.5, x1 - 0.5, z0 - 0.5, z0 - PLOT.long + 0.5, gapX, gapZ, grown), soil: [(x0 + x1) / 2, z0 - PLOT.long / 2, x1 - x0, PLOT.long] });
  });
}

props.push(
  { build: 'cosysky', position: '0 0 0', contact: false, castShadow: false, params: {} },
  {
    build: 'cosyground', position: '0 0 0', contact: false, castShadow: false,
    params: {
      path: walked.map(([x, , z]) => `${n3(x)} ${n3(z)}`).join(', '),
      plots: plots.map(({ soil }) => soil.map((v) => n3(v)).join(' ')).join(', '),
    },
  },
);

// The seven beds, and what grows on six of them.
for (const b of beds) {
  props.push({ build: 'soilcut', position: at(b.x, 0, b.z), contact: false, params: { ...BANK, seed: 5 + b.i * 3 } });
}
cropBeds.forEach((b, i) => {
  const veg = crops[i];
  props.push(...(i < UNDER.length ? under(b, veg) : above(b, veg)));
});

// The yard at the far end: the barn, the well, a cart, hay, barrels.
props.push(
  prop('cosybarn', BARN.x, BARN.z, { grown: BARN.grown }),
  prop('cosywell', 7, BARN.z + 10, { turn: -25, grown: 1.2 }),
  prop('cosywagon', BARN.x + 9.5, BARN.z + 3.5, { turn: 35 }),
  prop('cosyhaystack', BARN.x - 7.6, BARN.z + 6, { turn: 20 }),
  prop('cosyhay', BARN.x + 5.4, BARN.z + 8.4, { turn: 60 }),
  prop('cosyhay', BARN.x - 5, BARN.z + 8.8, { turn: 15 }),
  prop('cosybarrels', BARN.x + 4.2, BARN.z + 6.4, { turn: -20 }),
  // Crates of flowers by the path, and a cart of hay near the gate.
  prop('cosycrate', 3.7, -4.6, { turn: 20, grown: 1.3 }),
  prop('cosycrate', -4.2, -13.4, { turn: -30, grown: 1.3 }),
  prop('cosycrate', 4.3, -30.2, { turn: 40, grown: 1.3 }),
  prop('cosyhay', -4.6, -24.6, { turn: 35 }),
  prop('cosyhay', 4.5, -19, { turn: -20 }),
);

// The fields.
for (const { model, spots } of plots) props.push(planted(model, spots));

// Fences between the beds and the fields, a gate behind the child, and a fence round the yard.
{
  const run = [];
  const LONG = 2.05;
  for (const x of [-6.6, 6.6]) for (let z = 1.2; z > BARN.z + 16; z -= LONG) run.push([x, z - LONG / 2, 1, 90]);
  for (const x of [-5.15, -3.1, 3.1, 5.15]) run.push([x, 2.2, 1, 0]);
  for (let x = -13.4; x <= 13.5; x += LONG) if (Math.abs(x) > 7) run.push([x, 2.2, 1, 0]);
  props.push(planted('cosyfence', run));
}

// Trees all round, in three kinds; bushes at the feet of some.
{
  const kinds = { kitoak: [], kittree: [], kitpine: [] };
  const names = Object.keys(kinds);
  const tree = (x, z) => kinds[names[Math.floor(random() * names.length)]].push([x + between(-1.5, 1.5), z + between(-1.5, 1.5), between(0.9, 1.45), between(0, 360)]);
  for (let z = 14; z > BARN.z - 18; z -= 6.5) { tree(-17.5, z); tree(17.5, z); if (random() < 0.55) tree(-24, z + 3); if (random() < 0.55) tree(24, z - 3); }
  for (let x = -12; x <= 12; x += 6) { tree(x, BARN.z - 13); tree(x, 13); }
  // A few behind the last beds, where the barn used to be: something to walk towards.
  tree(4.5, BARN.z + 2); tree(-1.5, BARN.z - 2); tree(10, BARN.z - 3);
  for (const [model, spots] of Object.entries(kinds)) props.push(planted(model, spots));

  const bushes = [];
  const big = [];
  for (let z = 4; z > BARN.z - 4; z -= 4.5) {
    (random() < 0.5 ? bushes : big).push([-14.6 + between(-0.6, 0.6), z + between(-1, 1), between(0.9, 1.4), between(0, 360)]);
    (random() < 0.5 ? bushes : big).push([14.6 + between(-0.6, 0.6), z + between(-1, 1), between(0.9, 1.4), between(0, 360)]);
  }
  props.push(planted('kitbush', bushes), planted('kitbushlarge', big));
}

// Flowers: on the side of the path that has no bed, opposite each bed, and along the fences.
{
  const kinds = { kitflowerred: [], kitfloweryellow: [], kitflowerpurple: [] };
  const names = Object.keys(kinds);
  const clump = (x, z, n) => {
    for (let k = 0; k < n; k += 1) kinds[names[Math.floor(random() * names.length)]].push([x + between(-0.8, 0.8), z + between(-0.8, 0.8), between(0.6, 1), between(0, 360)]);
  };
  for (const b of beds) { clump(-b.side * 4.2, b.z + 0.6, 6); clump(b.side * 5.1, b.z - 2.6, 4); }
  for (let z = 0; z > BARN.z + 16; z -= 3.2) { clump(-5.9, z, 2); clump(5.9, z, 2); }
  for (const [model, spots] of Object.entries(kinds)) props.push(planted(model, spots, false));

  const rocks = [[-4.6, -1.8], [4.9, -9.4], [-4.9, -20.3], [5, -37.2], [-8.4, BARN.z + 12], [3.2, BARN.z + 11]].map(([x, z]) => [x, z, between(0.5, 0.9), between(0, 360)]);
  props.push(planted('kitrock', rocks));

  // Tufts of grass all over the green between the fences: a lawn with nothing on it is a carpet.
  const tufts = [];
  const onBedOrPath = (x, z) => beds.some((b) => Math.abs(x - b.x) < 2.4 && z < b.z + 1.2 && z > b.z - 2.6) || Math.abs(x) < 1.3;
  for (let k = 0; k < 420; k += 1) {
    const x = between(-6.3, 6.3);
    const z = between(BARN.z + 4, 6);
    if (onBedOrPath(x, z)) continue;
    tufts.push([x, z, between(0.8, 1.7), between(0, 360)]);
  }
  props.push(planted('cosygrass', tufts, false));
}

const stage = {
  id: STAGE,
  _comment:
    'The cosy farm: a picture-book farm the child WALKS through (Manas asked for it on 12 December 2026, with a picture of a garden game to go by). ' +
    'A footpath runs from the gate to a red barn; seven beds of earth stand left and right of it by turns, each cut open on the side the child comes up to, with a vegetable growing in or on it; ' +
    'fields of corn, wheat, pumpkins, peas, tomatoes, carrots, potatoes and onions lie either side behind fences, with a well, a cart and hay in the yard, trees all round and soft hills beyond. ' +
    'The sky and the ground are drawn (app/src/builders/cosyfarm.js) in the same plain bright colours as the things on them; the photographed sky is kept only for its light. ' +
    'WRITTEN BY tools/build/khet.js: change the farm there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.5, turn: -116 },
  sun: {
    position: '-11.8 12.5 7', color: '#fff1d8', intensity: 2.1,
    _comment: "Low and to the child's left, a little behind them: a bed's cut face is in the light, and everything throws a clear shadow to the right and away.",
  },
  light: { sky: '#e4f0ff', ground: '#a6d488', intensity: 0.32 },
  fog: { color: '#d6edff', near: 60, far: 210 },
  shadows: true,
  shadow: {
    extent: 24, mapSize: 3072, centre: '0 0 -6', contactLift: 0.02,
    _comment: 'The shadow picture is stretched over the twenty-four metres round the child, wherever in the farm they have walked to: the land slides, the light does not.',
  },
  start: { position: '0 1.25 0.2', facing: 0 },
  props,
};
const stageFile = path.join(ROOT, 'app/stages', `${STAGE}.json`);
await fs.writeFile(stageFile, `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);
const ids = (things) => things.map((one) => one.id);

// "Hello kids! …": at the gate, the whole farm ahead, and the title over the path.
{
  const title = signs(font, {
    stand: { x: 0 },
    word: { y: TITLE.y, z: TITLE.z, most: TITLE.most, widest: TITLE.widest },
    hindi: { y: TITLE.hindiY, z: TITLE.z, height: TITLE.hindiHigh },
  })('Hello', HELLO.word, HELLO.hindi, HELLO.color);
  objects.push(...title);
  step(HELLO.say, LENGTH.hello, { show: ids(title), stand: spot([0, 0, 0]) });
}

// "This is the soil of a field, and on top of it, the ground.": the first bed, bare, and a signboard at either end of its ground line.
{
  const b = soilBed;
  const name = nameOver(b)('Soil', SOIL.word, SOIL.hindi, SOIL.color);
  const board = (id, char, right) => ({
    id, build: 'glyph', contact: false,
    params: { char, height: SOIL.ground.height, card: CARD.colour, post: SOIL.ground.post },
    position: at(b.x + right, b.high - 0.02, b.z - BEHIND),
    arrive: 'pop',
  });
  const boards = [board('groundEnglish', SOIL.ground.en, -SOIL.ground.right), board('groundHindi', SOIL.ground.hi, SOIL.ground.right)];
  objects.push(...name, ...boards);
  step(SOIL.say, LENGTH.soil, { show: ids([...name, ...boards]), stand: spot(standAt(b)) });
}

// One bed a step: the walk to it, its name over it, and UNDER or ABOVE beside its vegetable.
cropBeds.forEach((b, i) => {
  const veg = crops[i];
  const isUnder = i < UNDER.length;
  const name = nameOver(b)(cap(veg.id), veg.word, veg.hindi, veg.color);
  const cards = where(b, veg.id, isUnder ? WHERE.under : WHERE.above);
  objects.push(...name, ...cards);
  step(veg.say, LENGTH.thing, {
    show: ids([...name, ...cards]),
    stand: spot(standAt(b)),
    via: [spot(roundCorner(beds[b.i - 1]))],
  });
});

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'Under the ground and above it, as a WALK through the cosy farm (Manas asked for the walk and the picture-book farm on 12 December 2026). ' +
    'The whole farm is there from the start: a path from the gate to a red barn, seven beds beside it, fields, a well, trees. "Hello kids!" at the gate. ' +
    'Then each step walks the child to the next bed (`stand`, and `via` to go round the corner of the bed they are leaving) and the voice speaks when they arrive: ' +
    'the bare earth and the ground line; a carrot, a radish and a beetroot, each a real root set into the cut earth below the line with its leaves above; ' +
    'and a tomato, a cob of corn and a brinjal, each hung on its plant above the line. Only the names come and go: each bed\'s name over it, and UNDER or ABOVE beside its vegetable. ' +
    'The eight sentences are the old ones, word for word. The farm (app/stages/cosyfarm.json) and this lesson are both written by tools/build/khet.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile)}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
