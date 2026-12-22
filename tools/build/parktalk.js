#!/usr/bin/env node
/**
 * Lay the picture talk lesson out in a busy city park.
 *
 *   node tools/build/parktalk.js   writes app/stages/shaharpark.json
 *                                  and app/lessons/eng-lkg-picture-talk-park.json
 *
 * Picture talk: the child stands in a park full of people, and the voice asks
 * "What do you see?" and answers it, one thing a step, as that thing happens:
 * "I see a swing. The girl swings high!" The swing, the slide and the
 * see-saw stand on a sand play area; a fountain plays at the back; an
 * ice-cream cart stands near on the right, a gardener waters a flower bed
 * behind it, two children fly a kite on the left, and a lady walks her dog
 * across in front. Round the park: paved walks, a few lawns inside a hedge,
 * benches, lamps, and the blocks of flats of the city all round, so the view
 * ends in a town and not in green hills.
 *
 * What happens is app/src/builders/parktalk.js; where everything stands is
 * `parkPlan` in app/src/builders/park-plan.js. The dog is the lesson's own
 * object, walking on its own clip. Each name hangs over its thing as in the
 * grammar lessons (tools/lib/wordcards.js): the word in solid letters, the
 * sentence on a white card ("I see a swing."), its Hindi on a yellow card.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. A clip is named after its step
 * (eng-lkg-picture-talk-park-s04.mp3): adding or moving a step means
 * recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, PARK_COLOURS, parkPlan } from '../../app/src/builders/park-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText, tidy } from '../lib/score.js';
import { at } from '../lib/shelf.js';
import { wordSign } from '../lib/wordcards.js';

const LESSON = 'eng-lkg-picture-talk-park';
const STAGE = 'shaharpark';
const plan = parkPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (model) => { if (!library[model]) throw new Error(`${model} is not in the library`); return model; };

/** A sign over a thing at (x, z), turned to face the child. `base` is how high its lowest card is; `k` makes it bigger, for a thing far off. */
const over = (x, z, base, k = 1) => ({ x, z, base, k, turn: Math.round((Math.atan2(-x, -z) * 180) / Math.PI) });

const { swing, slide, seesaw, fountain, cart, bed, kite } = plan;
const STEPS = [
  {
    act: 'hello', spot: over(0, -4.4, 1.95), word: 'PARK', line: 'What do you see?', hindi: 'पार्क', length: 8500,
    say: { en: 'Hello kids! We are in the park. Let\'s look and talk. What do you see?', hi: 'नमस्ते बच्चो! हम पार्क में हैं। चलो देखें और बात करें। तुम्हें क्या दिखता है?' },
  },
  {
    act: 'swing', spot: over(swing.x + 0.5, swing.z - 0.6, 2.7, 1.0), word: 'SWING', line: 'I see a swing.', hindi: 'झूला', length: 9000,
    say: { en: 'What do you see? I see a swing. The girl swings high, up and back!', hi: 'तुम्हें क्या दिखता है? मुझे झूला दिखता है। लड़की ऊँचा झूला झूल रही है, आगे और पीछे!' },
  },
  {
    act: 'slide', spot: over(slide.x, slide.z, 2.65, 1.2), word: 'SLIDE', line: 'I see a slide.', hindi: 'फिसलपट्टी', length: 10000,
    say: { en: 'What do you see? I see a slide. The boy climbs up, and whoosh, down he goes!', hi: 'तुम्हें क्या दिखता है? मुझे फिसलपट्टी दिखती है। लड़का ऊपर चढ़ता है, और सर्र से नीचे फिसलता है!' },
  },
  {
    act: 'seesaw', spot: over(seesaw.x, seesaw.z - 0.3, 1.95, 1.1), word: 'SEESAW', line: 'I see a seesaw.', hindi: 'सी-सॉ', length: 8500,
    say: { en: 'What do you see? I see a seesaw. Up and down, up and down!', hi: 'तुम्हें क्या दिखता है? मुझे सी-सॉ दिखता है। ऊपर-नीचे, ऊपर-नीचे!' },
  },
  {
    act: 'fountain', spot: over(fountain.x, fountain.z, 3.2, 1.8), word: 'FOUNTAIN', line: 'I see a fountain.', hindi: 'फव्वारा', length: 9000,
    say: { en: 'What do you see? I see a fountain. The water goes up, and falls down. Splash!', hi: 'तुम्हें क्या दिखता है? मुझे फव्वारा दिखता है। पानी ऊपर जाता है, और नीचे गिरता है। छपाक!' },
  },
  {
    act: 'icecream', spot: over(cart.x - 1.0, cart.z - 0.6, 2.5, 0.85), word: 'ICE CREAM', line: 'I see an ice cream cart.', hindi: 'आइसक्रीम', length: 10000,
    say: { en: 'What do you see? I see an ice cream cart. The boy gets an ice cream. Yummy!', hi: 'तुम्हें क्या दिखता है? मुझे आइसक्रीम की गाड़ी दिखती है। लड़के को आइसक्रीम मिलती है। वाह, मज़ेदार!' },
  },
  {
    act: 'dog', spot: over(-0.9, -3.6, 1.95, 0.9), word: 'DOG', line: 'I see a dog on a lead.', hindi: 'कुत्ता', length: 9000,
    say: { en: 'What do you see? I see a dog on a lead. The lady takes her dog for a walk.', hi: 'तुम्हें क्या दिखता है? मुझे पट्टे से बँधा कुत्ता दिखता है। दीदी अपने कुत्ते को सैर करा रही हैं।' },
  },
  {
    act: 'gardener', spot: over(bed.x - 0.4, bed.z, 2.35, 1.4), word: 'GARDENER', line: 'I see a gardener.', hindi: 'माली', length: 8500,
    say: { en: 'What do you see? I see a gardener. She waters the flowers.', hi: 'तुम्हें क्या दिखता है? मुझे माली दीदी दिखती हैं। वे फूलों को पानी दे रही हैं।' },
  },
  {
    act: 'kite', spot: over(-2.4, -6.6, 2.8, 1.2), word: 'KITE', line: 'I see a kite.', hindi: 'पतंग', length: 9500,
    say: { en: 'What do you see? I see a kite. The children fly the kite high in the sky!', hi: 'तुम्हें क्या दिखता है? मुझे पतंग दिखती है। बच्चे आसमान में ऊँची पतंग उड़ा रहे हैं!' },
  },
  {
    act: 'bye', spot: over(0, -4.4, 1.95), word: 'PARK', line: 'What a happy park!', hindi: 'पार्क', length: 11500,
    say: {
      en: 'Swing, slide, seesaw, fountain, ice cream, dog, gardener and kite. What a happy park! Bye bye, kids!',
      hi: 'झूला, फिसलपट्टी, सी-सॉ, फव्वारा, आइसक्रीम, कुत्ता, माली और पतंग। कितना खुशियों भरा पार्क! बाय-बाय, बच्चो!',
    },
  },
];
if (STEPS.map((step) => step.act).join(' ') !== ACTS.join(' ')) throw new Error('The steps here and ACTS in park-plan.js are not in the same order.');

/* ------------------------------------------------------- the place -- */

const FAR = { castShadow: false, contact: false };
const model = (id, x, y, z, turn = 0, scale = 1, more = {}) => ({
  model: need(id), position: at(x, y, z), rotation: `0 ${turn} 0`, contact: false,
  ...(scale !== 1 ? { scale: at(scale, scale, scale) } : {}),
  ...more,
});

const props = [
  // The sand play area under the swing, the slide and the see-saw.
  { build: 'sandpit', position: at(-1.3, 0, -5.0), params: { width: 9.2, depth: 3.9 }, contact: false, castShadow: false },
  // Lawns inside a kerb at the back, either side of the fountain, and a low clipped hedge round the back of the park.
  { build: 'lawns', position: '0 0 0', params: { panels: ['-6.0 -10.6 4.4 4.6', '7.2 -12.6 3.2 4.0'] }, contact: false, castShadow: false },
  { build: 'hedges', position: '0 0 0', params: { runs: ['-9.5 -15.6 9.5 -15.6', '-9.5 -15.6 -9.5 -1.5', '9.5 -15.6 9.5 -1.5'], height: 0.8, thick: 0.55 }, contact: false },
  // The flower bed the gardener waters: marigolds, white flowers, red.
  {
    build: 'flowerbed', position: '0 0 0', contact: false, castShadow: false,
    params: { beds: [`${bed.x} ${bed.z} ${bed.wide} ${bed.deep}`], bands: ['#ff8a1f', '#f5f2e6', '#d6333b'], thick: 34, seed: 4, mirror: false },
  },
  // Lamps along the walks.
  { build: 'lampposts', position: '0 0 0', params: { spots: ['-7.4 -2.2', '7.4 -2.2', '-7.4 -9.0', '7.6 -10.2', '-2.6 -14.6', '3.4 -14.6'], height: 3.3 }, contact: false },
  // Benches round the edge, a tree or two for shade.
  model('realparkbench', -7.6, 0, -5.4, 90),
  model('realparkbench', 7.8, 0, -6.4, -90),
  model('realparkbench', -3.6, 0, -13.8, 0),
  model('realneem', -8.0, 0, -12.6, 30, 0.85),
  model('realmangotreedeep', 8.2, 0, -15.0, 120, 0.9),
  model('realneem', 3.2, 0, -16.6, -40, 0.7, FAR),
  // A railing round the outside, beyond the hedge.
  ...[-15, -9, -3, 3, 9, 15].map((x) => model('realfence', x, 0, -17.4, 0, 1, FAR)),
  // The city all round: blocks of flats and offices, behind the child too.
  model('realflatsfive', -24, 0, -34, 20, 1, FAR),
  model('realflatsnine', 6, 0, -42, 0, 1, FAR),
  model('realflatsnine', 27, 0, -26, -35, 1, FAR),
  model('realofficeblock', -10, 0, -56, 0, 1, FAR),
  model('realflatsfive', 34, 0, 2, -90, 1, FAR),
  model('realflatsnine', -33, 0, -6, 90, 1, FAR),
  model('realflatsfive', 0, 0, 32, 180, 1, FAR),
  model('realflatsfive', -26, 0, 22, 130, 1, FAR),
  model('realflatsnine', 26, 0, 24, -130, 1, FAR),
  // Everything that moves.
  { build: 'parktalk', position: '0 0 0', params: { acts: ACTS.join(' ') }, contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'A busy city park (शहर का पार्क): the place the picture talk lesson is taught in. ' +
    'The child stands on a paved walk looking over a sand play area: a swing on the left (its beam running away, so the seat is seen swinging side-on), a slide in the middle (its ladder on the left), a see-saw on the right; a round stone fountain playing at the back. ' +
    'Near on the right an ice-cream cart under a red and white umbrella, the lady who sells behind it; behind that a gardener at a bed of marigolds. Near on the left two children with a kite high over the trees. Lawns inside a kerb, a low hedge, benches, lamps, a neem and a mango tree; blocks of flats all round, behind the child too. ' +
    'Everybody and what they do, the swing, the see-saw, the fountain, the cart, the kite and its string are `parktalk` (app/src/builders/parktalk.js); where everything stands is `parkPlan` in app/src/builders/park-plan.js. ' +
    'WRITTEN BY tools/build/parktalk.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.36, turn: -60 },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 70 },
  sun: {
    position: '-10 12 8', color: '#fff1da', intensity: 2.3,
    _comment: 'Low, to the child\'s left and a little behind: every child, the swing frame, the slide and the cart throw a long dark shadow forward and to the right, across the sand and the paving.',
  },
  light: { sky: '#e2e9ee', ground: '#a8a092', intensity: 0.22 },
  fog: { color: '#d8dfe2', near: 45, far: 140 },
  shadows: true,
  shadow: { extent: 14, mapSize: 3072, centre: '0.5 0 -5.8', contactLift: 0.02 },
  start: { position: '0 1.1 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();

/** The dog, walking its path across in front of the child, on the lady's lead. */
function dogActor() {
  const size = library[need('realdog')];
  const k = Math.round((1.0 / Math.max(size.width, size.height, size.depth)) * 1000) / 1000;
  const score = {
    path: plan.dog.path,
    moves: { walk: { clip: 'Animation', speed: 1.2 }, stand: { clip: 'Animation', from: 0, to: 0 } },
    play: [{ t: 0, move: 'walk' }, { t: 6.5, move: 'stand', fade: 0.3 }],
    calls: 7.2,
  };
  const walking = { id: 'parkDog', model: 'realdog', position: at(...score.path[0].at), scale: `${k} ${k} ${k}`, contact: false, perform: tidy(score), sound: 'dog.mp3' };
  // For the last step: the same dog, standing where its walk ended, so it does not walk across again.
  const end = plan.dog.path.at(-1);
  const resting = {
    id: 'parkDogRest', model: 'realdog', position: at(...end.at), rotation: `0 ${end.yaw} 0`, scale: `${k} ${k} ${k}`, contact: false,
    perform: tidy({ path: [{ t: 0, at: end.at, yaw: end.yaw, stop: true }], moves: { stand: { clip: 'Animation', from: 0, to: 0 } }, play: [{ t: 0, move: 'stand' }] }),
  };
  return [walking, resting];
}

const BUDGET = {
  distinctProps: 9,
  why:
    'A city park is known by its things: benches, trees, a railing, and the blocks of flats all round that say it is in a city and not in the fields. The flats are far and light (under 2,000 triangles each) and throw no shadow. ' +
    'Not in the checker\'s sum, because they are built and not placed: the ten people (about 6,000 triangles a child and 8,000 a lady), the swing, the see-saw, the fountain and its water, the cart, the kite, the slide, the sand, the lawns, the hedge, the flower bed and the lamps.',
};

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const [dog, dogRest] = dogActor();
const objects = [dog, dogRest];
for (const each of STEPS) {
  const key = each.act[0].toUpperCase() + each.act.slice(1);
  const things = wordSign(font, key, each.spot, each.word, each.line, each.hindi, PARK_COLOURS[each.act]);
  objects.push(...things);
  const show = things.map((thing) => thing.id);
  if (each.act === 'dog') show.push(dog.id);
  if (each.act === 'bye') show.push(dogRest.id);
  step(each.say, each.length, { show });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Picture talk, in a busy city park (app/stages/shaharpark.json). Each step asks "What do you see?" and answers it as the thing happens. "Hello kids!": the two children with the kite turn and wave. ' +
    'SWING: the girl on the swing swings high. SLIDE: the boy climbs the ladder, sits at the top, slides down and jumps for joy. SEESAW: two children go up and down. FOUNTAIN: the middle jet climbs high and falls back. ' +
    'ICE CREAM: the boy walks to the cart, the lady hands him a cone, and he licks it. DOG: a lady walks her dog across in front on its lead; the dog barks. GARDENER: she lifts her can and waters the marigolds. ' +
    'KITE: the kite climbs high; the girl tugs the string, the boy points and jumps. PARK: everybody waves. ' +
    'Each name hangs over its thing: the word in solid letters, the sentence on a white card ("I see a swing."), the Hindi on a yellow card. ' +
    `What happens on each step is \`acts\` in app/stages/${STAGE}.json; it is app/src/builders/parktalk.js. Words, layout and the place all come from tools/build/parktalk.js: change them there.`,
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
