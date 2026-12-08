#!/usr/bin/env node
/**
 * Lay the two colour lessons out on the easel in colour land.
 *
 *   npm run content:colours     rewrites app/lessons/eng-nur-colors.json
 *                               and app/lessons/eng-nur-colors-check.json
 *
 * A colour lesson is one pattern eight times: a splash of the colour on the
 * canvas, its name under it, and three real things of that colour on the
 * shelf. Worked out here, from the easel's own plan
 * (app/src/builders/easel-plan.js) and each model's size in the library, for
 * the same reason the number lesson is: sixty objects placed by hand is how
 * one ends up a hand's width off the shelf.
 *
 * What it keeps from the lessons as they stand: every step's words, clip and
 * length, in order. Those were written, translated and recorded. So to change
 * a sentence, edit the lesson; to change the layout, edit this and run it again.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { easelPlan } from '../../app/src/builders/easel-plan.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';

/** Where the land stands the easel: the face of its canvas, as z. Must match app/stages/colourland.json. */
const EASEL_Z = -6;

/**
 * The ten colours, in the order the lesson says them.
 *
 * `paint` is the colour itself, for the splash, which is drawn exactly as
 * written. `solid` is the same colour for things the sun falls on (the pot,
 * the letters): deeper, because the renderer washes a lit colour out.
 *
 * `things` are three real things a child knows in that colour, clearest
 * first. `tilt` tips a flat thing up to face the child; `yaw` turns a long
 * thing side on.
 */
const COLOURS = [
  { id: 'red',    word: 'RED',    hindi: 'लाल',    paint: '#e3201b', solid: '#cf1414', things: [{ id: 'apple', model: 'realapplewhole' }, { id: 'strawberry', model: 'realstrawberry' }, { id: 'tomato', model: 'realtomato' }] },
  { id: 'blue',   word: 'BLUE',   hindi: 'नीला',   paint: '#1a5ce6', solid: '#1557d6', things: [{ id: 'bucket', model: 'realbucket' }, { id: 'balloon', model: 'realpartyballoon' }, { id: 'mug', model: 'realmug' }] },
  { id: 'yellow', word: 'YELLOW', hindi: 'पीला',   paint: '#ffd21a', solid: '#e0a800', things: [{ id: 'banana', model: 'realbanana', tilt: 65 }, { id: 'lemon', model: 'reallemon' }, { id: 'mango', model: 'realmango' }] },
  { id: 'green',  word: 'GREEN',  hindi: 'हरा',    paint: '#17a23c', solid: '#0f8a32', things: [{ id: 'greenapple', model: 'realgreenapple' }, { id: 'capsicum', model: 'realcapsicum' }, { id: 'cabbage', model: 'realcabbage' }] },
  { id: 'orange', word: 'ORANGE', hindi: 'नारंगी', paint: '#ff7a00', solid: '#e25a00', things: [{ id: 'orangefruit', model: 'realorange' }, { id: 'carrot', model: 'realcarrot', tilt: 62 }, { id: 'pumpkin', model: 'realpumpkin' }] },
  { id: 'purple', word: 'PURPLE', hindi: 'बैंगनी', paint: '#8a35d0', solid: '#7b2fbe', things: [{ id: 'grapes', model: 'realpurplegrapes' }, { id: 'brinjal', model: 'realeggplant' }, { id: 'flower', model: 'realpurpleflower' }] },
  { id: 'pink',   word: 'PINK',   hindi: 'गुलाबी', paint: '#ff5fa8', solid: '#e0367f', things: [{ id: 'piggybank', model: 'realpiggybank' }, { id: 'donut', model: 'realpinkdonut', tilt: 70 }, { id: 'icelolly', model: 'realpopsicle' }] },
  { id: 'brown',  word: 'BROWN',  hindi: 'भूरा',   paint: '#8b5a2b', solid: '#6e3f1a', things: [{ id: 'teddy', model: 'realteddy' }, { id: 'coconut', model: 'realcoconut' }, { id: 'basket', model: 'realbasket' }] },
  { id: 'black',  word: 'BLACK',  hindi: 'काला',   paint: '#141414', solid: '#1b1b1f', things: [{ id: 'tyre', model: 'realtyre' }, { id: 'cat', model: 'realblackcat' }, { id: 'car', model: 'realcar', yaw: 90 }] },
  // White is shown on dark paper (`paper`): on the white canvas it would be nothing.
  { id: 'white',  word: 'WHITE',  hindi: 'सफ़ेद',  paint: '#ffffff', solid: '#f6f6f6', side: '#a9b3c4', paper: '#2b2e36', things: [{ id: 'milk', model: 'realmilkbottle' }, { id: 'shuttlecock', model: 'realshuttle' }, { id: 'snowman', model: 'realsnowman' }] },
];
const byId = Object.fromEntries(COLOURS.map((c) => [c.id, c]));

/** The lesson teaches four colours, then four more, then black and white. */
const SETS = [['red', 'blue', 'yellow', 'green'], ['orange', 'purple', 'pink', 'brown'], ['black', 'white']];

/** Which of the tray's four places a set stands its pots in: two pots take the middle two. */
const places = (set) => (set.length === 2 ? [1, 2] : set.map((_, i) => i));

/**
 * The check: which colours each round offers, and the one it asks for.
 * The last round is real things instead of paint: the same red and green as
 * an apple each, so only the colour tells them apart.
 */
const ROUNDS = [
  { colours: ['red', 'blue', 'yellow', 'green'], answer: 'blue' },
  { colours: ['orange', 'purple', 'pink', 'brown'], answer: 'pink' },
  {
    colours: ['green', 'red', 'purple', 'yellow'],
    answer: 'yellow',
    things: { green: { model: 'realgreenapple' }, red: { model: 'realapplewhole' }, purple: { model: 'realpurplegrapes' }, yellow: { model: 'realbanana', tilt: 65 } },
  },
];

/**
 * The checker adds up every model the lesson places, and twice over because
 * the land has sun shadows. This lesson places thirty and shows three.
 */
const TEACH_BUDGET = {
  triangles: 350000,
  drawCalls: 140,
  why: 'All thirty real things for the ten colours are placed, but a step shows one colour and its three things; the checker counts them all at once, and twice over because the land has sun shadows. Measured in the browser at the heaviest steps: 57 draw calls and 63,000 triangles at most.',
};

/** A number as the lesson files write one: three places at most, no trailing zeros. */
const n3 = (v) => String(Number(v.toFixed(3)));
const at = (x, y, z) => `${n3(x)} ${n3(y)} ${n3(z)}`;
const cap = (text) => text[0].toUpperCase() + text.slice(1);

const plan = easelPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;

/**
 * A model stood at `x y` on a ledge, grown or shrunk to fit `fit`.
 *
 * Everything ends up much the same size: a strawberry as big as a bucket is
 * wrong for a shop and right for a page that says "these are red".
 */
function thing(id, { model, tilt, yaw }, x, y, z, fit) {
  const size = library[model];
  if (!size) throw new Error(`${model} is not in the library`);

  // A tipped thing is as tall as its depth stood up, and has to be lifted by
  // the part of it the tip swings below where it stood.
  let { width, height, depth } = size;
  if (yaw) [width, depth] = [depth, width];   // only quarter turns are asked for
  let lift = 0;
  if (tilt) {
    const a = (Math.abs(tilt) * Math.PI) / 180;
    [height, depth, lift] = [
      size.depth * Math.sin(a) + size.height * Math.cos(a),
      size.depth * Math.cos(a) + size.height * Math.sin(a),
      (size.depth / 2) * Math.sin(a),
    ];
  }
  const scale = Math.floor(Math.min(fit.width / width, fit.height / height, fit.depth / depth) * 20) / 20;

  const object = {
    id, model,
    position: at(x, y + lift * scale, z),
    scale: at(scale, scale, scale),
    arrive: { how: 'fall', from: 0.6, duration: 0.7 },
    ring: Math.round(Math.min(0.55, (width * scale) / 2 + 0.04) * 100) / 100,
  };
  if (yaw) object.rotation = `0 ${yaw} 0`;
  if (tilt) {
    object.rotation = `${tilt} 0 0`;
    // The dark patch under a thing tips up with it, and stands behind it like a grey plate.
    object.contact = false;
  }
  return object;
}

const pot = (id, colour, i) => ({
  id, build: 'paintpot', contact: false,
  params: { color: colour.solid, size: 0.58 },
  position: at(plan.potX[i], plan.tray.y, EASEL_Z + plan.potZ),
  arrive: 'pop',
});

const dab = (id, colour, i, shape = i) => ({
  id, build: 'paintsplash', contact: false, castShadow: false,
  params: { color: colour.paint, width: plan.dab.width, height: plan.dab.height, shape },
  position: at(plan.potX[i], plan.dab.y, EASEL_Z + 0.02),
  arrive: 'pop',
});

/* ------------------------------------------------------------ the lesson -- */

async function teach() {
  const file = lessonFile('eng-nur-colors');
  const old = JSON.parse(await fs.readFile(file, 'utf8'));
  const objects = [
    { id: 'shelf', build: 'easelshelf', contact: false, params: {}, position: at(plan.shelf.x, plan.shelf.y, EASEL_Z) },
  ];
  const steps = [];
  let k = 0;

  for (const set of SETS) {
    const pots = set.map((id) => `pot${cap(id)}`);
    // A colour shown on dark paper brings its paper with it, wherever it is splashed.
    const dabs = set.flatMap((id) => (byId[id].paper ? [`card${cap(id)}`, `dab${cap(id)}`] : [`dab${cap(id)}`]));
    const place = places(set);

    set.forEach((id, n) => {
      const colour = byId[id];
      const name = cap(id);
      const i = place[n];
      objects.push(pot(`pot${name}`, colour, i), dab(`dab${name}`, colour, i));
      if (colour.paper) {
        objects.push({
          id: `card${name}`, build: 'paper', contact: false, castShadow: false,
          params: { color: colour.paper, width: plan.dab.width + 0.12, height: plan.dab.height + 0.12 },
          position: at(plan.potX[i], plan.dab.y, EASEL_Z + 0.008),
          arrive: 'pop',
        });
        objects.push({
          id: `paper${name}`, build: 'paper', contact: false, castShadow: false,
          params: { color: colour.paper, width: plan.width - 0.16, height: plan.height - 0.16 },
          position: at(0, plan.bottom + plan.height / 2, EASEL_Z + 0.008),
        });
      }

      objects.push({
        id: `splash${name}`, build: 'paintsplash', contact: false, castShadow: false,
        params: { color: colour.paint, width: plan.splash.width, height: plan.splash.height, shape: COLOURS.indexOf(colour) },
        position: at(plan.splash.x, plan.splash.y, EASEL_Z + 0.02),
        arrive: 'pop',
      });
      // Six letters have to fit where three do: the long words are set a little smaller.
      objects.push({
        id: `word${name}`, build: 'letter3d', contact: false, castShadow: false,
        params: { char: colour.word, height: colour.word.length > 5 ? 0.39 : 0.46, depth: 0.12, drop: 3, color: colour.solid, ...(colour.side ? { side: colour.side } : {}), float: false, shadow: false, spacing: 0.07 },
        position: at(plan.word.x, plan.word.y, EASEL_Z + 0.2),
      });
      objects.push({
        id: `hindi${name}`, build: 'glyph', contact: false, castShadow: false,
        params: { char: colour.hindi, height: 0.4, card: '#fff3b0' },
        position: at(plan.hindi.x, plan.hindi.y, EASEL_Z + 0.1),
        arrive: 'pop',
      });
      colour.things.forEach((t, j) => {
        objects.push(thing(`${id}_${t.id}`, t, plan.thingX[j], plan.shelf.y, EASEL_Z + plan.thingZ, plan.fit));
      });
    });

    // "Look at these colours": the four pots, and a splash of each over it.
    steps.push({ ...old.steps[k], show: ['shelf', ...pots, ...dabs] });
    delete steps.at(-1).highlight;
    k += 1;

    // "This is red": the canvas is given over to that one colour.
    for (const id of set) {
      const colour = byId[id];
      const name = cap(id);
      steps.push({
        ...old.steps[k],
        highlight: `pot${name}`,
        show: ['shelf', ...pots, ...(colour.paper ? [`paper${name}`] : []), `splash${name}`, `word${name}`, `hindi${name}`, ...colour.things.map((t) => `${id}_${t.id}`)],
      });
      k += 1;
    }
  }
  if (k !== old.steps.length) throw new Error(`eng-nur-colors has ${old.steps.length} steps; this lays out ${k}`);

  const lesson = {
    id: old.id,
    template: 'identify',
    stage: 'colourland',
    notes:
      'Ten colours on the easel in colour land: four, four more, then black and white. Each set opens with its paint pots ' +
      'and a splash of each on the canvas. Then one colour at a time: the canvas is given over to it — a big splash ' +
      'of exactly that colour, its name in solid letters and in Hindi under it, and three real things of that colour ' +
      'dropping onto the shelf (red: an apple, a strawberry, a tomato). The pot of that colour hops. ' +
      'White is shown on a sheet of dark paper, because on the white canvas it would not show at all. ' +
      'Laid out by `npm run content:colours` (tools/build/colours.js), not by hand: change a sentence here, change the layout there.',
    budget: TEACH_BUDGET,
    objects,
    steps,
  };
  await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
  console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
}

/* ------------------------------------------------------------- the check -- */

async function check() {
  const file = lessonFile('eng-nur-colors-check');
  const old = JSON.parse(await fs.readFile(file, 'utf8'));
  if (old.steps.length !== ROUNDS.length) throw new Error(`eng-nur-colors-check has ${old.steps.length} steps; this lays out ${ROUNDS.length}`);

  const objects = [];
  const steps = ROUNDS.map((round, r) => {
    const show = [];
    let answer = [];

    round.colours.forEach((id, i) => {
      const colour = byId[id];
      const mine = [];
      if (round.things) {
        // Real things, on a shelf right across the white canvas.
        const object = thing(`r${r + 1}_${id}`, round.things[id], plan.potX[i], plan.wide.y, EASEL_Z + plan.thingZ, plan.wideFit);
        objects.push(object);
        mine.push(object.id);
      } else {
        // Paint: the pot and the splash over it are one answer, touch either.
        objects.push(pot(`r${r + 1}pot${cap(id)}`, colour, i), dab(`r${r + 1}dab${cap(id)}`, colour, i, i + r + 1));
        mine.push(`r${r + 1}pot${cap(id)}`, `r${r + 1}dab${cap(id)}`);
      }
      show.push(...mine);
      if (id === round.answer) answer = mine;
    });

    if (round.things) {
      objects.push({ id: `r${r + 1}shelf`, build: 'easelshelf', contact: false, params: { width: plan.wide.width }, position: at(plan.wide.x, plan.wide.y, EASEL_Z) });
      show.unshift(`r${r + 1}shelf`);
    }

    return { ...old.steps[r], show, answer: answer.length === 1 ? answer[0] : answer };
  });

  const lesson = {
    id: old.id,
    template: 'sort',
    stage: 'colourland',
    notes:
      'The check for the colours lesson, on the same easel. Rounds one and two offer four pots of paint with a splash ' +
      'of each over it; the pot and its splash are one answer and either may be touched. Round three offers real ' +
      'things instead (a green apple, a red apple, purple grapes, a banana), so the colour has to be found on a thing ' +
      'and not only in paint. Laid out by `npm run content:colours` (tools/build/colours.js).',
    ...(old.budget ? { budget: old.budget } : {}),
    objects,
    steps,
  };
  await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
  console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
}

await teach();
await check();
