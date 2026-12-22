#!/usr/bin/env node
/**
 * Lay the road safety lesson out in the street.
 *
 *   node tools/build/roadsafety.js     rewrites app/stages/street.json
 *                                      and app/lessons/evs-lkg-road-safety.json
 *
 * The lesson is one street corner, seen from the footpath, and each step is
 * somebody or something DOING what the voice says. A girl and her mother
 * wave hello. They walk along the footpath. A car, a bus and an auto go by
 * on the road. The traffic light goes red, and a car and an auto come up to
 * it and stop; yellow, and they wait; green, and they go. The bars of the
 * zebra crossing light up and the mother points at them. The two of them
 * stop at the kerb and look right,
 * left and right again; and when everything has stopped they cross, hand in
 * hand, and wave from the other side. The word for each step hangs in the
 * air beside the light, in solid letters with its Hindi on a card under it.
 *
 * The street is three `path`s (the road and two footpaths), the kerbs and
 * the paint (`streetworks`, app/src/builders/street.js), five shops, four
 * plain houses further along, a palm and a fruit stall. What happens in it
 * is `streetlife`
 * (app/src/builders/streetlife.js). Where everything stands is `streetPlan`
 * in app/src/builders/street-plan.js. The child watching sits still, on the
 * footpath, for the whole lesson.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`). A clip
 * is named after its step (evs-lkg-road-safety-s04.mp3), so adding or
 * moving a step means recording again from that step on. Marathi and Odia
 * come from raw/translations/, as they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { STREET_ACTS, STREET_COLOURS, streetPlan } from '../../app/src/builders/street-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-lkg-road-safety';
const STAGE = 'street';

/**
 * The ten steps, in order. One new idea each, in one or two short sentences.
 *
 * `act` is what happens in the street while the line is spoken (see `SCORE`
 * in streetlife.js), `word` and `hindi` are what hangs in the air, `colour`
 * is which of STREET_COLOURS the word is written in, and `long` is how long
 * the step stays up, in milliseconds: long enough for what happens to
 * finish (the walk over the road is nine seconds). `content:timing` makes
 * any step longer whose clip outlasts it.
 */
const STEPS = [
  { act: 'hello', colour: 'hello', long: 7500, word: 'ROAD SAFETY', hindi: 'सड़क सुरक्षा', say: { en: 'Hello kids! Today we will learn to stay safe on the road.', hi: 'नमस्ते बच्चो! आज हम सड़क पर सुरक्षित रहना सीखेंगे।' } },
  { act: 'footpath', colour: 'footpath', long: 8500, word: 'FOOTPATH', hindi: 'फुटपाथ', say: { en: 'We walk on the footpath.', hi: 'हम फुटपाथ पर चलते हैं।' } },
  { act: 'road', colour: 'road', long: 9500, word: 'ROAD', hindi: 'सड़क', say: { en: 'The road is for cars, buses and autos.', hi: 'सड़क कार, बस और ऑटो के लिए है।' } },
  { act: 'red', colour: 'stop', long: 8500, word: 'STOP', hindi: 'रुको', say: { en: 'This is the traffic light. Red means stop.', hi: 'यह ट्रैफ़िक लाइट है। लाल बत्ती का मतलब है रुको।' } },
  { act: 'yellow', colour: 'wait', long: 6500, word: 'WAIT', hindi: 'ठहरो', say: { en: 'Yellow means wait.', hi: 'पीली बत्ती का मतलब है ठहरो।' } },
  { act: 'green', colour: 'go', long: 8000, word: 'GO', hindi: 'चलो', say: { en: 'Green means go.', hi: 'हरी बत्ती का मतलब है चलो।' } },
  { act: 'zebra', colour: 'zebra', long: 8000, word: 'ZEBRA CROSSING', hindi: 'ज़ेबरा क्रॉसिंग', say: { en: 'This is the zebra crossing. We cross the road here.', hi: 'यह ज़ेबरा क्रॉसिंग है। हम सड़क यहीं से पार करते हैं।' } },
  { act: 'look', colour: 'look', long: 11500, word: 'LOOK', hindi: 'देखो', say: { en: 'First we stop. We look right, then left, then right again.', hi: 'पहले हम रुकते हैं। दाएँ देखते हैं, फिर बाएँ, फिर दोबारा दाएँ।' } },
  { act: 'cross', colour: 'hands', long: 13000, word: 'HOLD HANDS', hindi: 'हाथ पकड़ो', say: { en: "The vehicles have stopped. We hold a grown-up's hand and cross.", hi: 'गाड़ियाँ रुक गई हैं। हम बड़ों का हाथ पकड़कर सड़क पार करते हैं।' } },
  { act: 'done', colour: 'done', long: 9000, word: 'WELL DONE', hindi: 'शाबाश', say: { en: 'Well done! Stop, look, and hold hands. Now we are safe on the road.', hi: 'शाबाश! रुको, देखो और हाथ पकड़ो। अब हम सड़क पर सुरक्षित हैं।' } },
];

const plan = streetPlan();
const { walk, road, shops } = plan;
const font = await loadFont();
const tables = await loadTables();

/* ------------------------------------------------------- the place -- */

/** What happens on each step, in step order: the one thing the place must agree with the lesson about. */
const acts = STEPS.map((step) => step.act).join(' ');
if (acts !== STREET_ACTS.join(' ')) throw new Error(`The steps here (${acts}) are not the acts streetlife.js plays (${STREET_ACTS.join(' ')}).`);

/** A strip of ground running along the street: `from` and `to` are its two edges in z, `high` how far its top is raised, `tint` a colour it is dyed. */
const strip = (surface, from, to, long, high, tile, tint) => ({
  build: 'path',
  position: at(0, high, (from + to) / 2),
  rotation: '0 90 0',
  contact: false,
  params: { length: long * 2, width: Math.round(Math.abs(from - to) * 100) / 100, kerb: 0, surface, repeat: Math.round((long * 2) / tile), ...(tint ? { tint } : {}) },
});

/** The stone of the footpaths: the paving, dyed a warm grey. Left white, a third of what the child sees is a glare. */
const STONE = '#c4b8a4';

/** A shop: two floors, a veranda on pillars, its name on a board. Its doorway stands open and it has no lamp of its own (see `doors` and `hallLamp` in building.js). */
const shop = (x, z, facing, width, sign, wall, trim) => ({
  build: 'building',
  position: at(x, 0, z),
  rotation: `0 ${facing} 0`,
  contact: false,
  // The two behind the child stand with their backs to the sun: the shadow they would throw falls where nobody is looking.
  ...(facing === 180 ? { castShadow: false } : {}),
  params: { floors: 2, width, depth: 7, floorHeight: 2.9, windows: 4, veranda: true, sign, wall, trim, roof: '#cfc7b4', doors: false, hallLamp: false },
});

/** A palm on a footpath. It throws no sun shadow (its leaves are a second drawing of 1,800 triangles); the dark patch at its foot stands it on the ground. */
const palm = (x, z, turn, size) => ({ model: 'realpalm', position: at(x, walk.high, z), rotation: `0 ${turn} 0`, scale: at(size, size, size), castShadow: false });

/**
 * A plain house further along the street, where the child looks only when
 * they turn their head to follow a bus: no veranda, no name, no shadow. The
 * street goes on, and it costs one drawing instruction. (This street used
 * to end in a ring of far trees. They were thirty megabytes of pictures.)
 */
const house = (x, z, facing, floors, wall, trim) => ({
  build: 'building',
  position: at(x, 0, z),
  rotation: `0 ${facing} 0`,
  contact: false,
  castShadow: false,
  params: { floors, width: 12, depth: 7, floorHeight: 2.9, windows: 4, veranda: false, wall, trim, roof: '#c9c0ae', doors: false, hallLamp: false },
});

const props = [
  // The road, and a footpath each side of it, one kerb stone higher.
  strip('asphalt', road.from, road.to, road.long, 0, 2.6),
  strip('paving', walk.near.from, walk.near.to, walk.near.long, walk.high - 0.02, 2, STONE),
  strip('paving', walk.far.from, walk.far.to, walk.far.long, walk.high - 0.02, 2, STONE),
  // The kerb stones, the zebra crossing and the other paint, and two lamp posts.
  { build: 'streetworks', position: '0 0 0', contact: false, castShadow: false, params: { lamps: `-14.4 ${road.to - 0.35} 1, 9 ${road.from + 0.35} -1` } },
  // Three shops across the road, facing the child, and two behind the child.
  shop(-11.3, shops.far, 0, 10, 'CLINIC', '#e8eee4', '#2f6b52'),
  shop(0, shops.far, 0, 11, 'KIRANA STORE', '#f2e6cd', '#8c3b2a'),
  shop(11.3, shops.far, 0, 10, 'POST OFFICE', '#efe3d6', '#7a4a8c'),
  shop(-6.1, shops.near, 180, 11, 'BANK', '#e9ecf0', '#2f4f7a'),
  shop(6.1, shops.near, 180, 11, 'BUS STAND', '#f2ece0', '#8e3047'),
  // And the street going on, to the left and to the right.
  house(-22.6, shops.far - 0.6, 0, 3, '#e9dcc4', '#7a5a3a'),
  house(22.6, shops.far - 0.6, 0, 1, '#dfe6ea', '#3f6a86'),
  house(-18.6, shops.near + 0.6, 180, 1, '#ece4d2', '#6b7a3a'),
  house(18.6, shops.near + 0.6, 180, 3, '#eadfd8', '#8a4a3a'),
  // One palm across the road, clear of the light and of the words in the air. (Each palm placed is its own copy of the palm's picture.)
  palm(6.6, walk.far.to + 0.8, 211, 0.85),
  // A fruit stall on the far footpath, in front of the clinic.
  { build: 'stall', position: at(-8.4, walk.high, walk.far.to + 0.95), rotation: '0 0 0', contact: false, castShadow: false, params: { awning: '#c8402f', goods: '#e8872b, #d9433a, #7fae3e, #f0c93a', seed: 1 } },
  // The traffic light, the vehicles, and the girl and her mother.
  { build: 'streetlife', position: '0 0 0', contact: false, castShadow: false, params: { acts } },
];

const stage = {
  id: STAGE,
  _comment:
    'One corner of a street, for the road safety lesson. The child sits on the footpath at 0 0 0 and looks across the road, which runs from left to right: ' +
    'a zebra crossing straight ahead, the traffic light on the far footpath to the right of it, three shops across the road and two behind. ' +
    'The road and the footpaths are `path`s; the kerbs and the paint are `streetworks` (app/src/builders/street.js); ' +
    'the light, the car, the auto, the bus, the girl and her mother are `streetlife` (app/src/builders/streetlife.js), and `acts` is what happens on each step of the lesson, in step order. ' +
    'Where everything stands is `streetPlan` in app/src/builders/street-plan.js. ' +
    'WRITTEN BY tools/build/roadsafety.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.4 },
  ground: { color: 'grass_color.jpg', normal: 'grass_normal.jpg', rough: 'grass_rough.jpg', ao: 'grass_ao.jpg', repeat: 80 },
  sun: {
    position: '6 14 7', color: '#fff3e0', intensity: 2.1,
    _comment: 'High, behind the child and to the right: the shop fronts across the road, the side of every vehicle and the faces of people coming over the crossing are all in the light, and shadows fall away from the child.',
  },
  light: { sky: '#dfe9ef', ground: '#b7a888', intensity: 0.18 },
  fog: { color: '#d3dfe8', near: 26, far: 95, _comment: 'A town\'s haze: a vehicle coming up the road is seen growing out of it, and not appearing.' },
  shadows: true,
  shadow: {
    extent: 16, mapSize: 1024, centre: '0 0 -5',
    _comment: 'A box from the shops behind the child to the shops across the road, and a map a quarter the size of the one this street had: the shadows are those of buildings and of two people, and the headset was short of breath.',
  },
  start: { position: '0 1.2 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

/** A word in the air: solid letters, and its Hindi on a card under them. */
const over = signs(font, plan.signs);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8').catch(() => '{}'));
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

STEPS.forEach(({ colour, long, word, hindi, say }, i) => {
  const things = over(`Step${i + 1}`, word, hindi, STREET_COLOURS[colour]);
  // The words hang seven metres off: their curves are cut coarser than a letter held up close (see `curve` and `bevel` in letter3d.js).
  for (const thing of things) if (thing.build === 'letter3d') Object.assign(thing.params, { curve: 3, bevel: 0 });
  // And the Hindi card is drawn at half the dots a card on a table gets (see `sharp` in glyph.js).
  for (const thing of things) if (thing.build === 'glyph') thing.params.sharp = 256;
  objects.push(...things);
  step(say, long, { show: things.map((thing) => thing.id) });
});

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Road safety on our street, seen from the footpath, one idea a step, and each one is somebody or something DOING it in front of the child. ' +
    '"Hello kids!": a girl and her mother wave. They walk along the footpath (which lights up under them). A car, a bus and an auto go by on the road. ' +
    'The traffic light goes red, and a car and an auto come up to it and stop at their lines; yellow, and they wait; green, and they go. ' +
    'The bars of the zebra crossing light up, and the mother points at them. The two of them stop at the kerb and look right, then left, then right again, ' +
    'with their backs to the child, so that a child who copies them looks the right way (vehicles keep to the left in India: the near lane comes from the right). ' +
    'When everything has stopped they cross, hand in hand, and wave from the other side; then the light goes green and the road goes on. ' +
    'The word for each step hangs in the air to the left of the light, with its Hindi on a card under it. ' +
    'Everything runs on the lesson\'s clock: it is the same on every headset, stops on Pause, and each step is the right picture from its first moment. ' +
    `What happens on each step is \`acts\` in app/stages/${STAGE}.json ("${acts}"). ` +
    'Words, layout and the place all come from tools/build/roadsafety.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
