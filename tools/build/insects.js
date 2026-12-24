#!/usr/bin/env node
/**
 * Lay the insects lesson out in the flower garden.
 *
 *   node tools/build/insects.js     rewrites app/lessons/eng-nur-insects.json
 *
 * The lesson is a walk in a garden, looking at what lives there, one insect
 * at a time: "Hello kids!", then ONE insect on a tree stump, alone, with its
 * name in the air over it, and the voice says what it is and one thing about
 * it. There is no board: the place is a real garden
 * (app/stages/flowergarden.json), and the insect is the thing to look at.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), because
 * the layout and the words are one decision: a step exists for each insect
 * that is named. Marathi and Odia come from raw/translations/, as they do
 * for every lesson. A clip is named after its step (eng-nur-insects-s07.mp3),
 * so adding or moving a step means recording again from that step on. The
 * first seven insects are in the order, and say the words, the lesson had
 * before it moved to the garden, so the clips recorded for them still fit.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { INSECT_COLOURS, gardenPlan } from '../../app/src/builders/insect-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, cap } from '../lib/shelf.js';

/**
 * The insects, in the order the lesson says them.
 *
 * `say` is the line the voice speaks while the insect is the one thing on the
 * stump: its name, then one thing about it.
 *
 * `size` is how long the insect's longest side is on the stump, in metres.
 * Every one is hundreds of times bigger than life, or an ant could not be
 * seen from a school bench at all.
 *
 * `face` turns the insect on the stump (degrees, anticlockwise seen from
 * above) so the child sees its side or its three-quarter view, not its nose.
 * `tip` tips it towards the child, so its back (a ladybird's spots, a
 * butterfly's wings) is what is seen. `hover` holds a flier in the air that
 * many metres over the stump. `lift` (metres) is how far a tipped insect is
 * raised so its feet stay on the stump, where the guess from its box is wrong.
 * `clip` is a movement the model came with.
 */
const INSECTS = [
  {
    id: 'ant', model: 'realant', word: 'ANT', hindi: 'चींटी', size: 2.4, face: 40,
    clip: 'CINEMA_4D_Main', clipSpeed: 0.7,
    say: { en: 'This is an ant. The ant works very hard.', hi: 'यह चींटी है। चींटी बहुत मेहनती होती है।' },
  },
  {
    id: 'bee', model: 'realhoneybee', word: 'BEE', hindi: 'मधुमक्खी', size: 1.6, face: 25, hover: 0.3,
    say: { en: 'This is a bee. The bee makes honey.', hi: 'यह मधुमक्खी है। मधुमक्खी शहद बनाती है।' },
  },
  {
    id: 'butterfly', model: 'realbutterfly2', word: 'BUTTERFLY', hindi: 'तितली', size: 2.1, face: 30, tip: 38, hover: 0.2,
    clip: 'metarig|2', clipSpeed: 0.8,
    say: { en: 'This is a butterfly. The butterfly has colourful wings.', hi: 'यह तितली है। तितली के पंख रंग-बिरंगे हैं।' },
  },
  {
    id: 'ladybird', model: 'realladybug', word: 'LADYBIRD', hindi: 'लेडीबग', size: 1.8, face: 35,
    say: { en: 'This is a ladybird. It has black spots on its red back.', hi: 'यह लेडीबग है। इसकी लाल पीठ पर काले धब्बे हैं।' },
  },
  {
    id: 'dragonfly', model: 'realdragonfly', word: 'DRAGONFLY', hindi: 'व्याध पतंगा', size: 2.9, face: 85, hover: 0.35,
    say: { en: 'This is a dragonfly. It flies near water.', hi: 'यह व्याध पतंगा है। यह पानी के पास उड़ता है।' },
  },
  {
    id: 'grasshopper', model: 'realgrasshopper', word: 'GRASSHOPPER', hindi: 'टिड्डा', size: 2.1, face: 70,
    clip: 'Take 001', clipSpeed: 0.6,
    say: { en: 'This is a grasshopper. The grasshopper jumps high.', hi: 'यह टिड्डा है। टिड्डा ऊँचा कूदता है।' },
  },
  {
    id: 'housefly', model: 'realhouseflylight', word: 'HOUSEFLY', hindi: 'मक्खी', size: 2.0, face: 40,
    say: { en: 'This is a housefly. It sits on dirt, so keep your food covered.', hi: 'यह मक्खी है। मक्खी गंदगी पर बैठती है, इसलिए खाना ढककर रखो।' },
  },
  {
    id: 'mosquito', model: 'realmosquito2', word: 'MOSQUITO', hindi: 'मच्छर', size: 2.1, face: 50, hover: 0.25,
    say: { en: 'This is a mosquito. The mosquito bites us.', hi: 'यह मच्छर है। मच्छर हमें काटता है।' },
  },
  {
    id: 'cockroach', model: 'realcockroach2', word: 'COCKROACH', hindi: 'तिलचट्टा', size: 3.0, face: 50, tip: 22, lift: 0.12,
    clip: 'giant_cockroach_armature|idle', clipSpeed: 0.8,
    say: { en: 'This is a cockroach. The cockroach runs very fast.', hi: 'यह तिलचट्टा है। तिलचट्टा बहुत तेज़ भागता है।' },
  },
  {
    id: 'beetle', model: 'realrhinobeetle', word: 'BEETLE', hindi: 'भृंग', size: 2.3, face: 60,
    clip: 'Beetle|idle', clipSpeed: 0.8,
    say: { en: 'This is a beetle. It has a horn on its head.', hi: 'यह भृंग है। इसके सिर पर सींग है।' },
  },
];

/**
 * The step that says hello: the lesson's title in the air, and a few of the
 * lesson's own insects together on the stump under it, so what the child is
 * about to be shown one by one is first seen together.
 *
 * `in` is where an insect sits: metres right of the stump's middle, above its
 * top, and towards the child.
 */
const HELLO = {
  word: 'INSECTS', hindi: 'कीड़े',
  group: [
    { id: 'Ladybird', model: 'realladybug', size: 0.9, face: 30, in: [-0.72, 0, 0.05] },
    { id: 'Grasshopper', model: 'realgrasshopper', size: 1.1, face: 110, in: [0.75, 0, -0.2] },
    { id: 'Ant', model: 'realant', size: 0.8, face: -30, in: [0.05, 0, 0.6] },
    { id: 'Butterfly', model: 'realbutterfly2', size: 1.2, face: 20, tip: 35, in: [1.05, 1.0, -0.1], clip: 'metarig|2', clipSpeed: 0.8 },
    { id: 'Bee', model: 'realhoneybee', size: 0.85, face: 20, in: [-1.1, 0.9, 0] },
  ],
  say: { en: 'Hello kids! Today we will learn the names of insects.', hi: 'नमस्ते बच्चो! आज हम कीड़ों के नाम सीखेंगे।' },
};

/**
 * An insect is alive: it does not go round and round like a pot on a wheel.
 * It rocks a little from side to side, as if it were looking about, so the
 * child sees round it and it still faces them.
 */
const ROCK = { period: 9, swing: 28 };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, insect: 7500 };

/**
 * The checker adds up every model the lesson places, and twice over because
 * the place has sun shadows. This lesson places ten insects and a group of
 * five more, and shows one. The garden also needs more models than the four
 * the checker allows a place: see `why`.
 */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 7,
  why:
    'All the insects and the hello group are placed, but a step shows one of them; the checker counts them all at once, and twice over because the garden has sun shadows. ' +
    'Seven models stand in the garden (tree stump, park bench, mango tree, big stone, fern, lotus, fence) where a place is allowed four: a garden is many small things, ' +
    'and its flowers, bulrushes and far trees are five more light models drawn many times over by a builder. All twelve together are about 4.2 MB.',
};

const plan = gardenPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/**
 * A name in the air over the stump: the word in solid letters, and its Hindi
 * on a card under it. The letters are thick and solid; they drop in from
 * above and then bob a little in the air, as the letters on the letter beach do.
 */
function sign(key, word, hindi, color) {
  return [
    {
      id: `word${key}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: word, height: letterHeight(font, word, plan.word.most, plan.word.widest), depth: 0.24, drop: 3, color, float: true, shadow: false, spacing: SPACING },
      position: at(plan.stand.x, plan.word.y, plan.word.z),
    },
    {
      id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: plan.hindi.height, card: '#fff3b0' },
      position: at(plan.stand.x, plan.hindi.y, plan.hindi.z),
      arrive: 'pop',
    },
  ];
}

const file = lessonFile('eng-nur-insects');
const old = JSON.parse(await fs.readFile(file, 'utf8'));

/**
 * One insect at `right up near` of the middle of the stump's top, `size`
 * metres along its longest side. It pops into being where it sits (an insect
 * does not fall out of the sky) and then rocks or moves as it would.
 */
function placed(id, insect, [right, up, near] = [0, insect.hover ?? 0, 0]) {
  const size = library[insect.model];
  if (!size) throw new Error(`${insect.model} is not in the library`);

  const k = Math.floor((insect.size / Math.max(size.width, size.depth)) * 20) / 20;
  const face = ((insect.face ?? 0) * Math.PI) / 180;
  const tip = ((insect.tip ?? 0) * Math.PI) / 180;
  // Tipped towards the child, the near edge swings below where it sat: lift it by that much,
  // unless the insect says how much (its box is not its body: legs and feelers stick out).
  const deep = Math.abs(size.width * Math.sin(face)) + Math.abs(size.depth * Math.cos(face));
  const lift = insect.lift ?? (deep / 2) * Math.sin(tip) * k;

  const thing = {
    id, model: insect.model,
    position: at(plan.stand.x + right, plan.stand.top + up + lift, plan.stand.z + near),
    scale: at(k, k, k),
    arrive: 'pop',
    turn: insect.turn ?? ROCK,
  };
  if (insect.face || insect.tip) thing.rotation = `${insect.tip ?? 0} ${insect.face ?? 0} 0`;
  // The dark patch under a thing tips up with it, and a thing in the air has none.
  if (insect.tip || up > 0) thing.contact = false;
  if (insect.clip) {
    thing.clip = insect.clip;
    if (insect.clipSpeed) thing.clipSpeed = insect.clipSpeed;
  }
  return thing;
}

const group = HELLO.group.map((insect) => placed(`group${insect.id}`, insect, insect.in));
const objects = [...sign('Hello', HELLO.word, HELLO.hindi, INSECT_COLOURS.hello), ...group];
const { steps, add: step } = stepsFor('eng-nur-insects', tables, old);

// "Hello kids!": the title, and a few insects together to say what the word means.
step(HELLO.say, LENGTH.hello, { show: ['wordHello', 'hindiHello', ...group.map((thing) => thing.id)] });

for (const insect of INSECTS) {
  const name = cap(insect.id);
  objects.push(...sign(name, insect.word, insect.hindi, INSECT_COLOURS[insect.id]));
  objects.push(placed(insect.id, insect));

  // "This is an ant. The ant works very hard.": the one insect, and its name over it.
  step(insect.say, LENGTH.insect, { show: [`word${name}`, `hindi${name}`, insect.id] });
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'flowergarden',
  notes:
    `${INSECTS.length} insects in a flower garden, one at a time. ` +
    '"Hello kids!" first, over a few insects together on a tree stump. Then each insect alone on the stump, with its name in the air over it in solid letters and in Hindi, ' +
    'while the voice names it and says one thing about it ("This is a bee. The bee makes honey."). ' +
    'Every insect is hundreds of times bigger than life so it can be seen from a bench. ' +
    'Words and layout both come from `node tools/build/insects.js`: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
