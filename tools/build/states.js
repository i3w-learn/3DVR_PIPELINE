#!/usr/bin/env node
/**
 * Lay the "states of India" lesson out in the open country.
 *
 *   node tools/build/states.js     rewrites app/lessons/evs-ukg-states-india.json
 *
 * The place is app/stages/countryside.json: a wide floor of pale earth with
 * green hills round it. "Hello kids!" under 28 STATES; then ONE state at a
 * time: the state's name in solid letters, and under it the thing the
 * sentence is about, with a little of its own land where the sentence names
 * the land:
 *
 *   Rajasthan     a camel on sand            Odisha        turtles on sand
 *   Gujarat       a lion                     West Bengal   a tiger in tall grass
 *   Maharashtra   a mango                    Assam         a rhinoceros in tall grass
 *   Kerala        coconut palms              Punjab        a field of wheat and a tractor
 *
 * and at the end the question, "which state do you live in?".
 *
 * There is NO MAP, on purpose: an outline of India drawn by hand would be
 * wrong somewhere, and its borders are not a thing to approximate. Add one
 * only from an approved Survey of India outline. So the lesson does not say
 * where a state is, only what it is known for.
 *
 * The eight states are the eight the lesson always had: west, south, east,
 * north-east and north are all there. Every one is shown the same way and at
 * the same size of name.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. Every sentence after the greeting is the one
 * the lesson always had, in the same order, so only the first line is
 * recorded again.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { STATE_COLOURS, countryPlan } from '../../app/src/builders/india-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-ukg-states-india';
const plan = countryPlan();

/** Every word hung in the air. */
const WORDS = {
  n28: { word: '28', hindi: 'भारत के 28 राज्य', color: STATE_COLOURS.title, style: 'name' },
  states: { word: 'STATES', hindi: 'भारत के 28 राज्य', color: STATE_COLOURS.title, style: 'name' },
  rajasthan: { word: 'RAJASTHAN', hindi: 'राजस्थान', color: STATE_COLOURS.rajasthan, style: 'name' },
  gujarat: { word: 'GUJARAT', hindi: 'गुजरात', color: STATE_COLOURS.gujarat, style: 'name' },
  maharashtra: { word: 'MAHARASHTRA', hindi: 'महाराष्ट्र', color: STATE_COLOURS.maharashtra, style: 'name' },
  kerala: { word: 'KERALA', hindi: 'केरल', color: STATE_COLOURS.kerala, style: 'far' },
  odisha: { word: 'ODISHA', hindi: 'ओडिशा', color: STATE_COLOURS.odisha, style: 'name' },
  bengal: { word: 'WEST BENGAL', hindi: 'पश्चिम बंगाल', color: STATE_COLOURS.bengal, style: 'name' },
  assam: { word: 'ASSAM', hindi: 'असम', color: STATE_COLOURS.assam, style: 'name' },
  punjab: { word: 'PUNJAB', hindi: 'पंजाब', color: STATE_COLOURS.punjab, style: 'far' },
  your: { word: 'YOUR', hindi: 'तुम्हारा राज्य?', color: STATE_COLOURS.yours, style: 'name' },
  state: { word: 'STATE', hindi: 'तुम्हारा राज्य?', color: STATE_COLOURS.yours, style: 'name' },
};

/** An animal rocks a little to each side, so the child sees the length of it; a thing on a stool turns right round. */
const ROCK = { period: 11, swing: 22 };
const SPIN = { period: 16 };

/**
 * The things, and how tall each stands (`tall`, in metres). The animals, the
 * palms and the tractor are about their real size. The mango is a good deal
 * larger than life, and the turtles a little, or they would be specks.
 *
 * `face` turns a thing from facing the child (0) towards side on (90).
 * `clip` is the model's own movement.
 */
const THINGS = {
  camel: { model: 'realcamel', tall: 2.0, face: 62, clip: 'Armature|Idle_01', turn: ROCK },
  lion: { model: 'reallion', tall: 1.4, face: 58, clip: 'Unreal Take', turn: ROCK },
  stool: { model: 'realchowki', tall: 0.45 },
  mango: { model: 'realmango', tall: 0.62, turn: SPIN },
  palms: { model: 'realpalms', tall: 9 },
  turtle: { model: 'realturtle', tall: 0.72, face: 62, clip: 'Armature|Tortue Anim' },
  turtleFar: { model: 'realturtle', tall: 0.56, clip: 'Armature|Tortue Anim' },
  // `stands`: walking, the tiger holds its head higher than the model's own measure.
  tiger: { model: 'realtiger', tall: 1.1, face: 60, clip: 'Walk', stands: 1.22, turn: ROCK },
  rhino: { model: 'realrhino', tall: 1.5, face: 60, clip: 'Animation', turn: ROCK },
  reeds: { model: 'realcattail', tall: 1.9 },
  tractor: { model: 'realtractor', tall: 2.44, face: 40 },
  bale: { model: 'realhaybale', tall: 0.86 },
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 13000, state: 9500, ask: 9000 };

/** The checker counts everything placed, twice over for the sun shadows; a step shows one state's thing. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 170,
  distinctProps: 6,
  why:
    'The checker counts everything the lesson places at once, and twice over because the ground has sun shadows; a step shows one state: its name and one thing. ' +
    'Six models stand round the country (two kinds of mango tree, a farmhouse, hay bales, bulrushes round the pond, a fence) where a place is allowed four: ' +
    'open country with four is a bare floor. All are small: the heaviest is the mango tree.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: THINGS });

const { alone, back } = plan;

/** A place for a name to hang with nothing under it: `top` is the height its card's foot is measured from. */
const over = (x, z, top) => ({ position: at(x, 0, z), top });

/** A name of two words ("WEST BENGAL"): the words side by side with a space between, and one Hindi card under both. */
function twoWords(id, which, overThing) {
  const word = WORDS[which];
  const style = plan.word[word.style];
  const parts = word.word.split(' ');
  const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
  const GAP = 0.45;
  const perMetre = parts.reduce((sum, text) => sum + wide(text), 0) + GAP * (parts.length - 1);
  const height = Math.min(style.letters, Math.floor((style.widest / perMetre) * 100) / 100);
  const [x, , z] = overThing.position.split(' ').map(Number);
  const cardFoot = overThing.top + style.gap;
  let left = x - (perMetre * height) / 2;
  const letters = parts.map((text, i) => {
    const width = wide(text) * height;
    const middle = left + width / 2;
    left += width + GAP * height;
    return {
      id: `word${id}${i + 1}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height, depth: Math.round(height * 30) / 100, drop: 3, color: word.color, float: true, shadow: false, spacing: SPACING },
      position: at(middle, cardFoot + style.card + style.lift, z - style.back),
    };
  });
  return [
    ...letters,
    {
      id: `hindi${id}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: word.hindi, height: style.card, card: '#fff3b0' },
      position: at(x, cardFoot, z - style.back),
      arrive: 'pop',
    },
  ];
}

/** Sand laid over the earth: the desert of Rajasthan, and the beach of Odisha. */
const sand = (id) => ({
  id, build: 'path', contact: false, castShadow: false,
  params: { length: plan.sand.length, width: plan.sand.width, kerb: 0, surface: 'sand', repeat: 9, tint: plan.sand.tint },
  position: at(0, plan.sand.lift, plan.sand.z),
});

/** Tall grass behind an animal that lives in it. */
const reeds = (id) => plan.reeds.map((spot, i) => thing(`${id}Grass${i + 1}`, 'reeds', spot, { rotation: `0 ${spot.turn} 0`, turn: undefined }));

// Rajasthan: a camel on the sand.
const camel = thing('camel', 'camel', { ...back, z: back.z + 0.5 });
const desert = sand('desertSand');

// Gujarat: a lion.
const lion = thing('lion', 'lion', alone);

// Maharashtra: a mango on a low stool.
const stool = thing('mangoStool', 'stool', plan.stool, { turn: undefined });
const mango = thing('mango', 'mango', { ...plan.stool, y: plan.stool.top });

// Kerala: coconut palms, well back, and the name in front of them.
const palms = plan.palms.map((spot, i) => thing(`palms${i + 1}`, 'palms', spot, { rotation: `0 ${spot.turn} 0` }));
const keralaName = label('Kerala', 'kerala', over(plan.palmsName.x, plan.palmsName.z, plan.palmsName.top));

// Odisha: turtles on the beach. One near, two further up the sand.
const turtle = thing('turtle', 'turtle', { x: 0, z: -3.6 });
const turtles = [
  thing('turtle2', 'turtleFar', { x: -2.3, z: -5.3 }, { rotation: '0 38 0' }),
  thing('turtle3', 'turtleFar', { x: 2.2, z: -5.8 }, { rotation: '0 80 0' }),
];
const beach = sand('beachSand');

// West Bengal: a tiger in the tall grass of the Sundarbans.
const tiger = thing('tiger', 'tiger', alone);
const tigerGrass = reeds('tiger');

// Assam: a rhinoceros in tall grass.
const rhino = thing('rhino', 'rhino', back);
const rhinoGrass = reeds('rhino');

// Punjab: a field of ripe wheat, a tractor at the edge of it, and bales of straw.
const wheat = {
  id: 'wheat', build: 'wheatfield', contact: false, castShadow: false,
  params: { width: plan.wheat.width, depth: plan.wheat.depth, gap: 0.34, height: plan.wheat.height, seed: 3 },
  position: at(plan.wheat.x, 0, plan.wheat.z),
  arrive: 'pop',
};
const tractor = thing('tractor', 'tractor', plan.tractor);
const bales = plan.bales.map((spot, i) => thing(`bale${i + 1}`, 'bale', spot, { rotation: `0 ${spot.turn} 0` }));
const punjabName = label('Punjab', 'punjab', over(plan.wheatName.x, plan.wheatName.z, plan.wheatName.top));

const STEPS = [
  {
    say: { en: 'Hello kids! India is a very big country. It has twenty-eight states. Every state has something special.', hi: 'नमस्ते बच्चो! भारत बहुत बड़ा देश है। इसमें अट्ठाईस राज्य हैं। हर राज्य की अपनी ख़ास बात है।' },
    length: LENGTH.hello, show: [...title('Title', { words: ['n28', 'states'], hindi: 'भारत के 28 राज्य' })],
  },
  {
    say: { en: 'Rajasthan has a desert. Camels walk there.', hi: 'राजस्थान में रेगिस्तान है। वहाँ ऊँट चलते हैं।' },
    length: LENGTH.state, show: [...label('Rajasthan', 'rajasthan', camel), desert, camel],
  },
  {
    say: { en: 'Lions live in the Gir forest of Gujarat.', hi: 'गुजरात के गिर जंगल में शेर रहते हैं।' },
    length: LENGTH.state, show: [...label('Gujarat', 'gujarat', lion), lion],
  },
  {
    say: { en: 'Maharashtra is famous for its Alphonso mangoes.', hi: 'महाराष्ट्र के हापुस आम बहुत मशहूर हैं।' },
    length: LENGTH.state, show: [...label('Maharashtra', 'maharashtra', mango), stool, mango],
  },
  {
    say: { en: 'Kerala has many, many coconut trees.', hi: 'केरल में नारियल के बहुत पेड़ हैं।' },
    length: LENGTH.state, show: [...keralaName, ...palms],
  },
  {
    say: { en: 'Every year, lakhs of turtles come to the beaches of Odisha.', hi: 'ओडिशा के समुद्र तट पर हर साल लाखों कछुए आते हैं।' },
    length: LENGTH.state, show: [...label('Odisha', 'odisha', turtle), beach, turtle, ...turtles],
  },
  {
    say: { en: 'Tigers live in the Sundarbans of West Bengal.', hi: 'पश्चिम बंगाल के सुंदरबन में बाघ रहते हैं।' },
    length: LENGTH.state, show: [...twoWords('Bengal', 'bengal', tiger), ...tigerGrass, tiger],
  },
  {
    say: { en: 'The one-horned rhinoceros lives in Assam.', hi: 'असम में एक सींग वाला गैंडा रहता है।' },
    length: LENGTH.state, show: [...label('Assam', 'assam', rhino), ...rhinoGrass, rhino],
  },
  {
    say: { en: 'The fields of Punjab grow lots of wheat.', hi: 'पंजाब के खेतों में ख़ूब गेहूँ उगता है।' },
    length: LENGTH.state, show: [...punjabName, wheat, tractor, ...bales],
  },
  {
    say: { en: 'Which state do you live in? Ask your teacher.', hi: 'तुम किस राज्य में रहते हो? अपनी दीदी से पूछो।' },
    length: LENGTH.ask, show: [...title('Yours', { words: ['your', 'state'], hindi: 'तुम्हारा राज्य?' })],
  },
];

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

const placed = new Map();
const keep = (list) => { for (const one of list) placed.set(one.id, one); return ids(list); };
for (const each of STEPS) step(each.say, each.length, { show: keep(each.show) });

const objects = strip([...placed.values()]);
const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'countryside',
  notes:
    'Eight states of India, one at a time, in open country (app/stages/countryside.json): the state\'s name in solid letters and in Hindi, and the thing its sentence is about: ' +
    'a camel on sand (Rajasthan), a lion (Gujarat), a mango (Maharashtra), coconut palms (Kerala), turtles on sand (Odisha), a tiger in tall grass (West Bengal), a rhinoceros in tall grass (Assam), a field of wheat with a tractor (Punjab). ' +
    '"Hello kids!" first, under 28 STATES; a question at the end. ' +
    'No map on purpose: a hand-drawn outline of India would be wrong somewhere, and its borders are not a thing to approximate. Add one only from an approved Survey of India outline. ' +
    'Every state is shown the same way, with the same care. Every sentence after the greeting is the old one. Words and layout both come from tools/build/states.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
