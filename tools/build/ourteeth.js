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

/** The steps, in order, one for each act in teeth-plan.js. `where` is which part of the air the name hangs in. */
const STEPS = [
  {
    act: 'hello', where: 'middle', word: 'TEETH', hindi: 'दाँत', colour: TEETH_COLOURS.title, length: 7500,
    say: { en: 'Hello kids! Welcome to the tooth clinic. Today we will learn about our teeth!', hi: 'नमस्ते बच्चो! दाँतों के क्लिनिक में आपका स्वागत है। आज हम अपने दाँतों के बारे में सीखेंगे!' },
  },
  {
    act: 'milk', where: 'right', word: 'MILK TEETH', hindi: 'दूध के दाँत', colour: TEETH_COLOURS.milk, length: 11500,
    say: { en: 'Little children have milk teeth. When we grow up, a milk tooth falls out, and a new, strong tooth grows in its place.', hi: 'छोटे बच्चों के दूध के दाँत होते हैं। जब हम बड़े होते हैं, तो दूध का दाँत गिर जाता है, और उसकी जगह नया, मज़बूत दाँत आता है।' },
  },
  {
    act: 'front', where: 'middle', word: 'FRONT TEETH', hindi: 'आगे के दाँत', colour: TEETH_COLOURS.front, length: 8500,
    say: { en: 'Our front teeth are sharp. They cut and bite our food, like this apple!', hi: 'हमारे आगे के दाँत तेज़ होते हैं। वे खाना काटते हैं, जैसे यह सेब!' },
  },
  {
    act: 'back', where: 'middle', word: 'BACK TEETH', hindi: 'दाढ़', colour: TEETH_COLOURS.back, length: 8500,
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
    act: 'sweets', where: 'right', word: 'SWEETS', hindi: 'मिठाई', colour: TEETH_COLOURS.sweets, length: 8500,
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

const { room } = plan;
const props = [
  { build: 'teethlife', position: '0 0 0', params: { acts: ACTS.join(' ') }, contact: false },
  // A plant in the corner; two chairs to wait on along the right wall.
  // (A clock hung on the back wall once: it sat behind the names, and looked like a letter fallen out of them.)
  model('realpottedplant', room.right - 0.55, 0, room.back + 0.6, 30, 1.1),
  model('realplasticchair', room.right - 0.4, 0, -0.2, -90),
  model('realplasticchair', room.right - 0.4, 0, 0.55, -90),
];

const stage = {
  id: STAGE,
  _comment:
    'A children\'s tooth clinic (दाँतों का क्लिनिक): the place the our-teeth lesson is taught in. ' +
    'Mint walls with a deeper band below, pale tiles, a window and a poster of a smiling tooth on the back wall. On the left a counter with a white basin and a mirror; in the middle the dentist\'s chair with its lamp; on the right a counter with a big model of the teeth, a friendly tooth, and a plate. ' +
    'The room, the chair, the model, the tooth, the girl and the dentist and all they do are `teethlife` (app/src/builders/teethlife.js); `acts` is what happens, in step order. Where everything stands is `teethPlan` in app/src/builders/teeth-plan.js. ' +
    'The walls throw no shadow: the sun comes in from the open side behind the child, so the chair, the counters and the people each throw a dark one on the floor. ' +
    'WRITTEN BY tools/build/ourteeth.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.3, _comment: 'Dimmed so the sun, not the sky, lights the room: that is what makes a shadow dark.' },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 40 },
  sun: {
    position: '5 8 7', color: '#fff2de', intensity: 2.2,
    _comment: 'High, behind the child and to their right: every chair, counter and person throws a clear dark shadow forward and to the left on the pale tiles.',
  },
  light: {
    sky: '#93a9bd', ground: '#ffffff', intensity: 0.5,
    _comment: 'The soft light from above is dim and cool, so a shadow on the white tiles is dark and clear; the soft light from below is white and strong, so the ceiling, which the sun never reaches, is white and not a grey lid.',
  },
  fog: { color: '#dfe7e6', near: 40, far: 160 },
  shadows: true,
  shadow: { extent: 6, mapSize: 2048, centre: '0 0 -2.6', contactLift: 0.02 },
  start: { position: '0 1.15 0', facing: 0 },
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

const BUDGET = {
  distinctProps: 9,
  why:
    'A clinic is known by its things: the sweets (a lollipop, a heart toffee, a chocolate bar) and the fruit (an apple, a banana, a carrot) are six small models shown three at a time on one plate, and the clock, the plant and the waiting chairs say what kind of room it is. All are light (the lollipop is the heaviest at 6,900 triangles). ' +
    'Not in the checker\'s sum, because they are built and not placed: the girl (about 5,900 triangles) and the dentist (about 7,900), the room, the counters, the chair and its lamp, the big model of the teeth and the friendly tooth, together under 20,000.',
};

const font = await loadFont();
const tables = await loadTables();
// The names a little bigger than teeth-plan.js has them: across the room they were hard to read.
const sign = Object.fromEntries(Object.entries(plan.signs).map(([where, one]) => [where, signs(font, { ...one, word: { ...one.word, most: 0.46, widest: 2.7 }, hindi: { ...one.hindi, y: one.hindi.y - 0.04, height: 0.38 } })]));

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [...sweets, ...fruit];
for (const each of STEPS) {
  const key = each.act[0].toUpperCase() + each.act.slice(1);
  const things = sign[each.where](key, each.word, each.hindi, each.colour);
  objects.push(...things);
  const show = things.map((thing) => thing.id);
  if (each.act === 'sweets') show.push(...sweets.map((one) => one.id));
  if (each.act === 'fruit') show.push(...fruit.map((one) => one.id));
  step(each.say, each.length, { show });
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
    'RINSE: she drinks from her steel cup, swishes, and spits into the basin. SWEETS: sweets on the plate; the friendly tooth frowns, shivers and goes brown in spots, and the dentist shakes a finger. ' +
    'FRUIT: fruit on the plate; the spots go, it smiles, shines and hops. DENTIST: the girl in the chair under the lamp, the dentist looking in her mouth with a little mirror. SMILE: everybody waves. ' +
    'The name of each hangs in the air in solid letters, with its Hindi on a card under it. ' +
    `What happens on each step is \`acts\` in app/stages/${STAGE}.json ("${ACTS.join(' ')}"); it is app/src/builders/teethlife.js. ` +
    'Words, layout and the place all come from tools/build/ourteeth.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
