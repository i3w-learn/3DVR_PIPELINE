#!/usr/bin/env node
/**
 * Lay the "Sounds around me" lesson out on the verandah of a house by a street.
 *
 *   node tools/build/soundsaround.js   writes app/stages/awaazghar.json
 *                                      and app/lessons/eng-nur-sounds-around-me.json
 *
 * A listening lesson with no animals in it (they have their own lessons,
 * eng-nur-animal-sounds and eng-nur-bird-animal-sounds): the everyday sounds
 * of a house and its street. Two steps for each sound. First the voice says
 * "Listen! What is that sound?" and the real sound plays, while the thing
 * makes it and rings of sound go out from it so the child can find it. Then
 * the voice names it, the name hangs over it in solid letters with its Hindi
 * on a card, and the sound comes again with the thing making it.
 *
 * The door bell (its button lights), the pressure cooker (a jet of steam), the
 * phone on the table (it shakes, its screen lit), rain on the tin roof of the
 * shed (falling and splashing), a car horn (the car drives up the street and
 * stops), the temple bell (it swings), the clock (its red hand jumps with each
 * tick), a train's horn (the train runs along the line beyond the street), a
 * knock at the door (it jolts) and clapping (the two children clap).
 *
 * What moves is app/src/builders/soundlife.js; where everything stands, which
 * sound each step plays and when, is app/src/builders/sound-plan.js. The
 * sounds are in app/assets/sfx, each with its record in raw/sfx.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. A clip is named after its step
 * (eng-nur-sounds-around-me-s04.mp3): adding or moving a step means recording
 * again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, CALL, SOUNDS, TITLE_COLOUR, TRAIN_RUN, soundPlan, trainNose } from '../../app/src/builders/sound-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-nur-sounds-around-me';
const STAGE = 'awaazghar';
const plan = soundPlan();
const round = (v) => Math.round(v * 1000) / 1000;

/** The two ways of asking, by turns, so ten sounds are not ten times the same sentence. */
const ASK = [
  { en: 'Listen! What is that sound?', hi: 'सुनो! यह कैसी आवाज़ है?' },
  { en: 'Shh! Listen. What can you hear?', hi: 'श्श्! सुनो। तुम्हें क्या सुनाई दे रहा है?' },
];

/** What the voice says when it names each sound: short, so the sound can come again after it. */
const NAME = {
  doorbell: { en: 'Ding dong! It is the door bell.', hi: 'डिंग डॉन्ग! यह दरवाज़े की घंटी है।' },
  cooker: { en: 'It is the pressure cooker whistle!', hi: 'यह प्रेशर कुकर की सीटी है!' },
  phone: { en: 'Tring tring! The phone is ringing.', hi: 'ट्रिंग ट्रिंग! फ़ोन बज रहा है।' },
  rain: { en: 'Pitter patter! Rain on the tin roof.', hi: 'टप टप! टीन की छत पर बारिश।' },
  horn: { en: 'Beep beep! It is a car horn.', hi: 'पीं पीं! यह गाड़ी का हॉर्न है।' },
  bell: { en: 'Ting ting! It is the temple bell.', hi: 'टन टन! यह मंदिर की घंटी है।' },
  clock: { en: 'Tick tock! The clock is ticking.', hi: 'टिक टिक! घड़ी चल रही है।' },
  train: { en: 'The train blows its horn!', hi: 'रेलगाड़ी हॉर्न बजा रही है!' },
  knock: { en: 'Knock knock! Someone is at the door.', hi: 'खट खट! दरवाज़े पर कोई है।' },
  clap: { en: 'Clap clap! The children are clapping.', hi: 'बच्चे ताली बजा रहे हैं!' },
};

const HELLO = {
  en: 'Hello kids! There are so many sounds around us. Let us listen and find them!',
  hi: 'नमस्ते बच्चो! हमारे आसपास कितनी सारी आवाज़ें हैं। चलो सुनें और उन्हें ढूँढें!',
};
const BYE = {
  en: 'Door bell, cooker, phone, rain, car horn, temple bell, clock, train, knock and clap. Sounds are all around us!',
  hi: 'दरवाज़े की घंटी, कुकर, फ़ोन, बारिश, हॉर्न, मंदिर की घंटी, घड़ी, रेलगाड़ी, खट-खट और ताली। हमारे चारों ओर आवाज़ें हैं!',
};

/* ------------------------------------------------------- the place -- */

const put = (model, x, z, turn = 0, scale = 1, y = 0) => ({
  model, position: at(x, y, z), rotation: `0 ${turn} 0`, contact: false,
  ...(scale !== 1 ? { scale: at(scale, scale, scale) } : {}),
});

const props = [
  // The verandah: pale plaster underfoot from the house to the front wall, the plainest floor for a shadow.
  {
    build: 'path', position: '0 0 -1.6', rotation: '0 90 0', contact: false, castShadow: false,
    params: { length: 18, width: 7.8, kerb: 0, surface: 'plaster', tint: '#ddd2bd', repeat: 12 },
  },
  // The street beyond the wall, with kerbs.
  {
    build: 'path', position: at(0, 0, plan.street.z), rotation: '0 90 0', contact: false, castShadow: false,
    params: { length: 90, width: plan.street.width, kerb: 0.14, surface: 'asphalt', repeat: 30 },
  },
  // The railway line far off across the open ground.
  { build: 'railway', position: at(0, 0, plan.rail.z), rotation: '0 90 0', params: { length: 220 }, contact: false, castShadow: false },
  { build: 'soundlife', position: '0 0 0', params: { acts: ACTS.join(' ') }, contact: false },

  // The pressure cooker on the stove; a bicycle under the shed; pots by the posts.
  put('realcooker', plan.cooker.x, plan.cooker.z, 30, 1, plan.cooker.y),
  put('realbicyclelight', plan.shed.x + 0.1, plan.shed.z + 0.35, 80),
  put('realpottedplant', -1.55, -4.35, 0, 0.7),
  put('realpottedplant', 1.55, -4.35, 0, 0.7),
  put('realmatka', -3.2, -1.2, 0),

  // Behind the child, the house itself; along the sides, the neighbours.
  put('realverandahouse', 0, 7.6, 0),
  put('realoldhouse', -10.5, -1.5, 90),
  put('realshophouse', 10.6, -1.0, -90),
  // Across the street, houses at the two ends and the open ground between them, so the railway shows.
  put('realshophouse', -12.5, -12.0, 0),
  put('realoldhouse', -21, -12.5, 0),
  put('realverandahouse', 13.0, -12.3, 0),
  put('realshophouse', 21.5, -12.0, 0),
  put('realneem', -6.5, -12.2, 20, 0.8),
  // Beyond the line, a far row of houses.
  put('realoldhouse', -14, -34, 0),
  put('realshophouse', 2, -36, 0),
  put('realverandahouse', 18, -35, 0),
];

const stage = {
  id: STAGE,
  _comment:
    'The verandah of a house by a street (आवाज़ों वाला घर): the place the "Sounds around me" lesson is taught in. ' +
    'Pale plaster underfoot, a white-washed front wall waist high with a door in it on the right, and beyond it a street, open ground and a railway line, with houses at the two ends. ' +
    'On the verandah, from left to right: a little shrine with a brass bell, the open kitchen counter with a pressure cooker on the stove, a small table with a mobile phone, two posts and a beam with a clock on it, two children, and a shed with a tin roof. ' +
    'What moves and makes each sound is `soundlife` (app/src/builders/soundlife.js); `acts` is what happens on each step. Where everything stands is `soundPlan` in app/src/builders/sound-plan.js. ' +
    'WRITTEN BY tools/build/soundsaround.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, turn: -116 },
  ground: { color: 'drymud_color.jpg', normal: 'drymud_normal.jpg', rough: 'drymud_rough.jpg', ao: 'drymud_ao.jpg', repeat: 50 },
  sun: {
    position: '-4.5 10.5 11', color: '#fff3e0', intensity: 2.3,
    _comment: 'Behind the child and to the left: the verandah is in sun from side to side, and everything on it throws a clear dark shadow forward and to the right across the pale plaster.',
  },
  light: { sky: '#e2e9ee', ground: '#a69c8c', intensity: 0.22 },
  fog: { color: '#d6dfe4', near: 40, far: 130 },
  shadows: true,
  shadow: { extent: 14, mapSize: 3072, centre: '0 0 -3', contactLift: 0.02 },
  start: { position: '0 1.1 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();
const sign = Object.fromEntries(Object.entries(plan.signs).map(([where, one]) => [where, signs(font, one)]));

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];
const once = new Set();
const keep = (things) => { for (const thing of things) if (!once.has(thing.id)) { once.add(thing.id); objects.push(thing); } return things.map((thing) => thing.id); };

/** A body for a sound to come out of, at the place it comes from, made at second `calls` of its step. */
const source = (id, file, where, calls) => ({
  id, build: 'soundsource', contact: false, castShadow: false, position: at(...where), sound: file,
  perform: { path: [{ t: 0, at: where.map(round), stop: true }], calls },
});

/** The car: parked in the street (the listen step), or driving up from the right and stopping (the name step). */
const CAR_YAW = -90;
const CAR_BIG = 1.22;
const car = (id, drives) => {
  const { stop, from } = plan.car;
  const path = drives
    ? [{ t: 0, at: [from.x, 0, from.z], yaw: CAR_YAW }, { t: 0.6, at: [from.x, 0, from.z], yaw: CAR_YAW }, { t: 3.9, at: [stop.x, 0, stop.z], yaw: CAR_YAW, stop: true }]
    : [{ t: 0, at: [stop.x, 0, stop.z], yaw: CAR_YAW, stop: true }];
  // A fifth bigger than life: the street is beyond the waist-high front wall, and at its own size only the roof of the car showed over it.
  return { id, model: 'realcar', position: at(stop.x, 0, stop.z), rotation: `0 ${CAR_YAW} 0`, scale: at(CAR_BIG, CAR_BIG, CAR_BIG), contact: false, perform: { path } };
};

/** The train, running right to left along the line: an engine and a coach, placed second by second from `trainNose` so the rings follow it. */
const LOCO = 9.0, COACH = 23.2;
const train = (prefix, call) => [['Engine', 'realtrain', LOCO / 2], ['Coach', 'reallhbcoach', LOCO + TRAIN_RUN.gap + COACH / 2]].map(([part, model, back]) => {
  const path = [];
  for (let t = 0; t <= call + 9; t += 0.5) path.push({ t, at: [round(trainNose(t - call) + back), plan.rail.y, plan.rail.z], yaw: -90 });
  return { id: `${prefix}${part}`, model, position: at(path[0].at[0], plan.rail.y, plan.rail.z), rotation: '0 -90 0', contact: false, perform: { path } };
});

/** Where each sound comes from, for its source (the car and the train make theirs where they are at that moment). */
const from = (id) => {
  const p = plan;
  return {
    doorbell: [p.button.x, p.button.y, p.button.z + 0.05], knock: [p.door.x, 1.35, p.door.z + 0.1],
    cooker: [p.cooker.x, p.cooker.y + p.cooker.whistle + 0.1, p.cooker.z], phone: [p.phone.x, p.phone.y + 0.1, p.phone.z],
    rain: [p.shed.x, p.shed.high + 0.3, p.shed.z], horn: [p.car.stop.x, 1.0, p.car.stop.z],
    bell: [p.bell.x, p.bell.y - p.bell.drop, p.bell.z], clock: [p.clock.x, p.clock.y, p.clock.z + 0.06],
    train: [TRAIN_RUN.atHorn, 2.4, p.rail.z], clap: [(p.kids.girl.x + p.kids.boy.x) / 2, 1.0, (p.kids.girl.z + p.kids.boy.z) / 2],
  }[id];
};

const title = sign.middle('Title', 'SOUNDS', 'आवाज़ें', TITLE_COLOUR);
const listen = sign.middle('Listen', 'LISTEN', 'सुनो', TITLE_COLOUR);
step(HELLO, 8500, { show: keep(title) });

SOUNDS.forEach(({ id, file, long, word, hindi, colour }, i) => {
  const key = id[0].toUpperCase() + id.slice(1);
  const extra = (kind) => {
    if (id === 'horn') return [car(`car${kind}`, kind === 'Name')];
    if (id === 'train') return train(`train${kind}`, CALL[kind.toLowerCase()]);
    return [];
  };

  // Listen: the voice asks, the sound plays and the thing makes it.
  const asked = [source(`sound${key}Listen`, file, from(id), CALL.listen), ...extra('Listen')];
  step(ASK[i % 2], Math.round((CALL.listen + long + 1.6) * 1000), { show: [...keep(listen), ...keep(asked)] });

  // Name: the voice names it, the name hangs over it, and the sound comes again.
  const named = [...sign[id](key, word, hindi, colour), source(`sound${key}Name`, file, from(id), CALL.name), ...extra('Name')];
  step(NAME[id], Math.round((CALL.name + long + 1.4) * 1000), { show: keep(named) });
});
step(BYE, 11000, { show: keep(title) });

// `stepsFor` remembers a step's fitted length by its sentence, and the two "Listen!" sentences are each said five times,
// over sounds of different lengths. Give every step back the length its own place in the lesson had, so a rebuild changes nothing.
steps.forEach((made, i) => {
  const was = old?.steps?.[i];
  if (was && was.script?.en === made.script.en && was.audio === made.audio) made.duration = was.duration;
});

const BUDGET = {
  distinctProps: 10,
  triangles: 270000,
  drawCalls: 520,
  why:
    'Measured in the browser, shadows counted: 61,000 to 83,000 triangles and 89 to 107 draw calls a step, and at most 98,000 triangles and 119 draw calls while the train is in view. ' +
    'Nine different models stand in the place (four kinds of house, the neem, the cooker, a bicycle, potted plants and a water pot) where a place is allowed four: ' +
    'a street is known by its houses, and the cooker and bicycle are the things the lesson points at. The heaviest are the neem and the bicycle. ' +
    'The checker adds every step\'s car and train together; a step shows at most one car, or one engine and one coach (about 32,000 triangles). ' +
    'Not in the checker\'s sum, because they are built and not placed: the two children (about 6,000 triangles each), the counter, shrine, posts, clock, table, phone, wall, door and shed.',
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Sounds around me: the everyday sounds of a house and its street, on the verandah of a house (app/stages/awaazghar.json). No animals (they have their own lessons). ' +
    'Two steps a sound: "Listen! What is that sound?", then the real sound plays while the thing makes it and rings of sound go out from it; then the voice names it, the name hangs over it in solid letters with its Hindi on a card, and the sound comes again. ' +
    'Door bell (its button lights), pressure cooker (steam), phone (shakes, screen lit), rain on the tin roof of the shed (falling, splashing), car horn (the car drives up and stops), temple bell (swings), clock (the red hand jumps with each tick), train horn (the train runs along the line), a knock (the door jolts), clapping (the two children clap). ' +
    `The sound of each step is a \`soundsource\` object with \`sound\` and \`perform.calls\`: ${CALL.listen} s into a listen step, ${CALL.name} s into a name step, after the sentence. If a recorded sentence runs past that, shorten it or move CALL in app/src/builders/sound-plan.js. ` +
    'Words, layout and the place all come from tools/build/soundsaround.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
