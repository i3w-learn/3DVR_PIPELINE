#!/usr/bin/env node
/**
 * Lay the our-teeth lesson out in a children's tooth clinic.
 *
 *   node tools/build/ourteeth.js   writes app/stages/dantclinic.json
 *                                  and app/lessons/evs-ukg-our-teeth.json
 *
 * One thing about teeth on each step, shown, not told: the dentist's big
 * model of the teeth (a milk tooth falls out and a new one grows; the front
 * teeth bite, the back teeth grind; she brushes it up and down and round and
 * round), a girl who bites an apple, brushes at the basin and rinses, a
 * friendly tooth on the counter that frowns and goes brown over the sweets
 * and shines again over the fruit, and the girl in the dentist's chair under
 * the lamp.
 *
 * The clinic is a warm, bright room a child would like to be in: yellow
 * plaster walls with a sea-green band, a tiled floor, a window onto a garden,
 * posters, strings of flags, toys, balloons, a sofa. The child is walked to
 * what each step is about (`stand`), so the thing the voice names is big and
 * in the middle; a step with a walk is longer by the time the walk takes.
 *
 * What happens is app/src/builders/teethlife.js. Where everything stands is
 * `teethPlan` in app/src/builders/teeth-plan.js. The sweets and the fruit
 * are models, here. The name of each thing hangs in the air in solid letters
 * with its Hindi on a card under it.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. A clip is named after its step
 * (evs-ukg-our-teeth-s04.mp3): adding or moving a step means recording again
 * from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, TEETH_COLOURS, teethPlan } from '../../app/src/builders/teeth-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-ukg-our-teeth';
const STAGE = 'dantclinic';
const plan = teethPlan();

/**
 * The steps, in order, one for each act in teeth-plan.js. `where` is which part of the air the name hangs in.
 * `length` is how long the step's clip needs (what `content:timing` gave it); the walk to the step's place is added to it below.
 */
const STEPS = [
  {
    act: 'hello', where: 'middle', word: 'TEETH', hindi: 'दाँत', colour: TEETH_COLOURS.title, length: 10500,
    say: { en: 'Hello kids! Welcome to the tooth clinic. Today we will learn about our teeth!', hi: 'नमस्ते बच्चो! दाँतों के क्लिनिक में आपका स्वागत है। आज हम अपने दाँतों के बारे में सीखेंगे!' },
  },
  {
    act: 'milk', where: 'right', word: 'MILK TEETH', hindi: 'दूध के दाँत', colour: TEETH_COLOURS.milk, length: 12000,
    say: { en: 'Little children have milk teeth. When we grow up, a milk tooth falls out, and a new, strong tooth grows in its place.', hi: 'छोटे बच्चों के दूध के दाँत होते हैं। जब हम बड़े होते हैं, तो दूध का दाँत गिर जाता है, और उसकी जगह नया, मज़बूत दाँत आता है।' },
  },
  {
    act: 'front', where: 'middle', word: 'FRONT TEETH', hindi: 'आगे के दाँत', colour: TEETH_COLOURS.front, length: 9500,
    say: { en: 'Our front teeth are sharp. They cut and bite our food, like this apple!', hi: 'हमारे आगे के दाँत तेज़ होते हैं। वे खाना काटते हैं, जैसे यह सेब!' },
  },
  {
    act: 'back', where: 'middle', word: 'BACK TEETH', hindi: 'दाढ़', colour: TEETH_COLOURS.back, length: 9000,
    say: { en: 'Our back teeth are big and flat. They chew and grind our food.', hi: 'हमारी दाढ़ें बड़ी और चपटी होती हैं। वे खाने को चबाती और पीसती हैं।' },
  },
  {
    act: 'brush', where: 'left', word: 'BRUSH', hindi: 'ब्रश', colour: TEETH_COLOURS.brush, length: 9000,
    say: { en: 'We brush our teeth two times a day: in the morning, and at night before we sleep.', hi: 'हम दिन में दो बार ब्रश करते हैं: सुबह, और रात को सोने से पहले।' },
  },
  {
    act: 'updown', where: 'right', word: 'UP AND DOWN', hindi: 'ऊपर-नीचे', colour: TEETH_COLOURS.updown, length: 10000,
    say: { en: 'Brush gently, up and down, and round and round. Brush every tooth!', hi: 'धीरे-धीरे ब्रश करो, ऊपर-नीचे, और गोल-गोल। हर दाँत को ब्रश करो!' },
  },
  {
    act: 'rinse', where: 'left', word: 'RINSE', hindi: 'कुल्ला', colour: TEETH_COLOURS.rinse, length: 9500,
    say: { en: 'Then we rinse our mouth with clean water, and spit it out.', hi: 'फिर हम साफ़ पानी से कुल्ला करते हैं, और पानी बाहर थूक देते हैं।' },
  },
  {
    act: 'sweets', where: 'right', word: 'SWEETS', hindi: 'मिठाई', colour: TEETH_COLOURS.sweets, length: 9000,
    say: { en: 'Too many sweets and toffees hurt our teeth. Oh no, the tooth is sad!', hi: 'बहुत ज़्यादा मिठाई और टॉफ़ी हमारे दाँतों को खराब करती हैं। अरे, दाँत उदास हो गया!' },
  },
  {
    act: 'fruit', where: 'right', word: 'FRUIT', hindi: 'फल', colour: TEETH_COLOURS.fruit, length: 9500,
    say: { en: 'Fruits and vegetables keep our teeth strong. Look, the tooth is happy again!', hi: 'फल और सब्ज़ियाँ हमारे दाँतों को मज़बूत रखते हैं। देखो, दाँत फिर से खुश है!' },
  },
  {
    act: 'dentist', where: 'middle', word: 'DENTIST', hindi: 'दाँतों की डॉक्टर', colour: TEETH_COLOURS.dentist, length: 10000,
    say: { en: 'We visit the dentist to check our teeth. Open wide! Your teeth are healthy.', hi: 'हम दाँत दिखाने डॉक्टर के पास जाते हैं। मुँह खोलो! तुम्हारे दाँत स्वस्थ हैं।' },
  },
  {
    act: 'bye', where: 'middle', word: 'SMILE', hindi: 'मुस्कान', colour: TEETH_COLOURS.smile, length: 8000,
    say: { en: 'Brush every day, eat good food, and smile! Bye bye, kids!', hi: 'रोज़ ब्रश करो, अच्छा खाना खाओ, और मुस्कुराओ! बाय-बाय, बच्चो!' },
  },
];
if (STEPS.map((step) => step.act).join(' ') !== ACTS.join(' ')) throw new Error('The steps here and ACTS in teeth-plan.js are not in the same order.');

/* ------------------------------------------------------- the place -- */

const model = (id, x, y, z, turn = 0, scale = 1, more = {}) => ({
  model: id, position: at(x, y, z), rotation: `0 ${turn} 0`, contact: false,
  ...(scale !== 1 ? { scale: at(scale, scale, scale) } : {}),
  ...more,
});

const { room, toys } = plan;
const n3 = (n) => Math.round(n * 1000) / 1000;
/** One model in many places: each spot is x, z, size, turn, height. */
const planted = (id, spots, more = {}) => ({
  build: 'planted', position: '0 0 0', contact: false, ...more,
  params: { model: id, spots: spots.map((spot) => spot.map(n3).join(' ')).join(', ') },
});
/** The toy shelf against the left wall, far end: the heights are the shelves of `realtoyshelf` at its own size. */
const SHELF = { turn: 90, levels: [0.075, 0.4, 0.717, 1.058, 1.375] };
const onShelf = (along, level, scale) => [toys.shelf.x, toys.shelf.z + along, scale, SHELF.turn, SHELF.levels[level]];
const props = [
  { build: 'teethlife', position: '0 0 0', params: { acts: ACTS.join(' ') }, contact: false },
  // A plant in the far right corner.
  // (A clock hung on the back wall once: it sat behind the names, and looked like a letter fallen out of them.)
  model('realpottedplant', room.right - 0.5, 0, room.back + 0.55, 30, 1.15),
  // The toys a child plays with while they wait: a shelf of them and a rocking horse, far left.
  planted('realtoyshelf', [[toys.shelf.x, toys.shelf.z, 1, SHELF.turn, 0]]),
  planted('realteddylight', [onShelf(-0.2, 3, 1), onShelf(0.2, 1, 0.9)], { castShadow: false }),
  planted('realstackrings', [onShelf(0.2, 2, 1), onShelf(-0.18, 0, 0.9)], { castShadow: false }),
  model('realrockinghorse', toys.horse.x, 0, toys.horse.z, 55, 1.1),
  // Where the families wait, beside and behind the child: a sofa by the right wall (drawn by `teethlife`), a carpet with a children's table by the left. (The door behind is drawn by `teethlife` too.)
  model('realrug', -2.2, 0.02, 0.4, 0, 1.15, { castShadow: false }),
  model('realkidstable', -2.2, 0, 0.4, 25, 1.1),
  // Strings of little flags along the side walls and the wall behind, under the ceiling. None on the far wall: the names hang there.
  {
    build: 'flagline', position: '0 0 0', contact: false, castShadow: false,
    params: { lines: `${room.left + 0.12} ${room.back + 0.1}, ${room.left + 0.12} -1.5, ${room.left + 0.12} ${room.near - 0.12}, 0 ${room.near - 0.12}, ${room.right - 0.12} ${room.near - 0.12}, ${room.right - 0.12} -1.5, ${room.right - 0.12} ${room.back + 0.1}`, height: room.high - 0.2, every: 0.42, size: 0.25, sag: 0.04, poles: false },
  },
  // The garden, seen through the window.
  model('realmangotree', -3.4, 0, -12.5, 40, 1, { castShadow: false }),
  model('realmangotree', -2.0, 0, -18, 160, 1.15, { castShadow: false }),
];

const stage = {
  id: STAGE,
  _comment:
    'A children\'s tooth clinic (दाँतों का क्लिनिक): the place the our-teeth lesson is taught in. ' +
    'A warm, bright room: sunny yellow walls of real plaster with a sea-green band and pale stars below, big cream and green floor tiles, white woodwork, a window with orange curtains onto a garden, and posters (a smiling tooth, brush morning and night, good food and sweets, how tall are you). ' +
    'On the left a cupboard with orange doors, a white basin, a tap and a mirror; in the middle the dentist\'s orange chair with its lamp on an arm, its tray of tools and its rinsing bowl; on the right a cupboard with blue doors, and on it a big model of the teeth, a friendly tooth, and a plate. ' +
    'Toys for the wait: a shelf of them and a rocking horse far left, balloons far right, a sofa and a carpet with a children\'s table beside the child. ' +
    'The room, the chair, the model, the tooth, the girl and the dentist and all they do are `teethlife` (app/src/builders/teethlife.js); `acts` is what happens, in step order. Where everything stands is `teethPlan` in app/src/builders/teeth-plan.js. ' +
    'The walls and the ceiling throw no shadow: the sun comes in over the wall behind the child, so the chair, the cupboards and the people each throw a dark one on the floor. ' +
    'WRITTEN BY tools/build/ourteeth.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.32, _comment: 'A blue sky through the window. Dimmed so the sun, not the sky, lights the room: that is what makes a shadow dark.' },
  ground: { color: 'grass_color.jpg', normal: 'grass_normal.jpg', rough: 'grass_rough.jpg', ao: 'grass_ao.jpg', repeat: 44, _comment: 'The garden, seen through the window.' },
  sun: {
    position: '5 8 7', color: '#fff2de', intensity: 2.2,
    _comment: 'High, behind the child and to their right: every chair, cupboard and person throws a clear dark shadow forward and to the left on the pale tiles.',
  },
  light: {
    sky: '#b9c4cc', ground: '#ffe9c4', intensity: 0.3,
    _comment: 'The soft light of a room is dim, so a shadow on the pale tiles is dark and clear, and warm from below, as yellow walls throw it back. The ceiling and the walls give back some of their own colour (teethlife.js), so they stay bright though this is dim.',
  },
  fog: { color: '#dfe9ee', near: 60, far: 200 },
  shadows: true,
  shadow: { extent: 6, mapSize: 3072, centre: '0 0 -2.6', contactLift: 0.02, _comment: 'The box is the far part of the room, where everything happens, so a shadow is drawn sharp.' },
  start: { position: at(0, plan.eye, 0), facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
for (const id of ['reallollipop', 'realheartcandy', 'realcandybar', 'realapple', 'realbanana', 'realcarrot']) {
  if (!library[id]) throw new Error(`No ${id} in the library.`);
}
// On the plate: shown about twice life size, so they can be seen from where the child stands.
const BIG = 2.2;
const onPlate = plan.bench.top + 0.026;
const { plate } = plan;
const dish = (id, model, dx, dz, turn, more = {}) => ({
  id, model, contact: false, arrive: 'pop',
  position: at(plate.x + dx, onPlate, plate.z + dz),
  rotation: `0 ${turn} 0`,
  scale: at(BIG, BIG, BIG),
  ...more,
});
const sweets = [
  dish('sweetLolly', 'reallollipop', -0.08, 0.02, 20, { rotation: '0 20 70', position: at(plate.x - 0.08, onPlate + 0.06, plate.z + 0.02) }),
  dish('sweetHeart', 'realheartcandy', 0.07, -0.05, -20, { scale: at(1.6, 1.6, 1.6) }),
  dish('sweetBar', 'realcandybar', 0.04, 0.09, 30),
];
const fruit = [
  dish('fruitApple', 'realapple', -0.08, -0.04, 0),
  dish('fruitBanana', 'realbanana', 0.06, 0.06, -30),
  dish('fruitCarrot', 'realcarrot', 0.05, -0.08, 60),
];

/** A real brush and paste, shown big in the air by the name on the BRUSH step: the brush in the girl's hand is too small to see from here. */
const brushPaste = { id: 'heroBrushPaste', model: 'realbrushpaste', contact: false, arrive: 'pop', position: at(-0.75, 1.38, -2.4), rotation: '0 90 0', scale: at(4.4, 4.4, 4.4) };
if (!library.realbrushpaste) throw new Error('No realbrushpaste in the library.');

const BUDGET = {
  distinctProps: 9,
  why:
    'A children\'s clinic is known by its things. In the lesson: the sweets (a lollipop, a heart toffee, a chocolate bar) and the fruit (an apple, a banana, a carrot), six small models shown three at a time on one plate, and a real brush and paste shown big on the BRUSH step. In the place: a plant, a rocking horse, a carpet with a children\'s table, two trees in the garden, and a shelf with two teddies and two ring toys. All are light (the lollipop is the heaviest at 6,900 triangles). ' +
    'Not in the checker\'s sum, because they are built and not placed: the girl (about 5,900 triangles) and the dentist (about 7,900), and the room, the cupboards, the dentist\'s chair with its lamp, the sofa, the door, the balloons, the big model of the teeth and the friendly tooth, together about 30,000. The whole view is about 65,000 triangles.',
};

const font = await loadFont();
const tables = await loadTables();
// The names a little bigger than teeth-plan.js has them: across the room they were hard to read.
const sign = Object.fromEntries(Object.entries(plan.signs).map(([where, one]) => [where, signs(font, { ...one, word: { ...one.word, most: 0.46, widest: 2.7 }, hindi: { ...one.hindi, y: one.hindi.y - 0.04, height: 0.38 } })]));

/** A step with a walk in it is longer by the walk, to the half second above. */
const walkOf = (act) => Math.ceil(plan.walks[act] * 2) * 500;

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [...sweets, ...fruit, brushPaste];
for (const each of STEPS) {
  const key = each.act[0].toUpperCase() + each.act.slice(1);
  const things = sign[each.where](key, each.word, each.hindi, each.colour);
  objects.push(...things);
  const show = things.map((thing) => thing.id);
  if (each.act === 'sweets') show.push(...sweets.map((one) => one.id));
  if (each.act === 'fruit') show.push(...fruit.map((one) => one.id));
  if (each.act === 'brush') show.push(brushPaste.id);
  const [sx, sz] = plan.stands[each.act];
  step(each.say, each.length + walkOf(each.act), { show, stand: at(sx, 0, sz) });
}

// Thin letters: the shared helper's depth was made for big names twenty steps off; on a name this
// small and this near, letters as deep as they are tall read as a row of slabs seen from below.
for (const o of objects) if (o.build === 'letter3d') o.params.depth = Math.min(o.params.depth, Math.max(0.04, Math.round(o.params.height * 28) / 100));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Our teeth, in a children\'s tooth clinic (app/stages/dantclinic.json). "Hello kids!": the girl and the dentist wave, and the friendly tooth on the counter bobs. ' +
    'MILK TEETH: the dentist points at her big model of the teeth; they glow, a lower front tooth wobbles, falls out onto the counter, and a new one grows in its place. ' +
    'FRONT TEETH: the model\'s front teeth light up and snap shut; the girl bites her apple and the bite is gone from it. BACK TEETH: the back teeth light up and grind; she chews. ' +
    'BRUSH: at the basin, in front of the mirror, she brushes, with froth at her mouth. UP AND DOWN: the dentist brushes the big model with a big brush, up and down, then round and round. ' +
    'BRUSH also shows a real brush and paste, big, in the air by the name. RINSE: she drinks from her steel cup, swishes, and spits into the basin. SWEETS: sweets on the plate; the friendly tooth frowns, shivers and goes brown in spots, and the dentist shakes a finger. ' +
    'FRUIT: fruit on the plate; the spots go, it smiles, shines and hops. DENTIST: the girl in the chair under the lamp, the dentist looking in her mouth with a little mirror. SMILE: everybody waves. ' +
    'The name of each hangs in the air in solid letters, with its Hindi on a card under it. ' +
    'The child is walked to what each step is about (`stand`: the big model, the basin, the counter, the chair), so it is big and in the middle; a step with a walk is longer by the time the walk takes, and what happens on it waits for the walk, as the voice does. ' +
    `What happens on each step is \`acts\` in app/stages/${STAGE}.json ("${ACTS.join(' ')}"); it is app/src/builders/teethlife.js. ` +
    'Words, layout and the place all come from tools/build/ourteeth.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
