#!/usr/bin/env node
/**
 * Lay the "Sounds around me" lesson out as a guessing game on a plain page.
 *
 *   node tools/build/soundsaround.js   writes app/stages/sunopage.json
 *                                      and app/lessons/eng-nur-sounds-around-me.json
 *
 * A listening lesson with no animals in it (they have their own lessons). Two
 * steps for each sound. First the voice says "Listen! What is that sound?": a
 * girl puts her hand to her ear, and a thing stands beside her as one flat
 * pale shape; then the real sound plays and the shape makes it. Then the voice
 * names it: the colour runs into the shape, its name stands over it in solid
 * letters with its Hindi under it, and the sound comes again with the thing
 * making it, big and close. At the end all ten stand together and light as they
 * are named.
 *
 * What is drawn and how it moves is app/src/builders/awaazkhel.js (the things
 * awaaz-things.js, the children awaaz-folk.js). The sounds are in
 * app/assets/sfx, each with its record in raw/sfx. WHICH sound, and at which
 * second of a step, is `SOUNDS` and `CALL` in app/src/builders/sound-plan.js,
 * as it has always been: the play moves with them.
 *
 * The lesson's words are written HERE, in English and Hindi; Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (eng-nur-sounds-around-me-s04.mp3): adding or moving a step means recording
 * again from that step on. WHEN each word is said in each language is `WHEN`,
 * read off the clips; if a clip is recorded again, change its row.
 *
 * (The lesson used to be taught on the verandah of a house. That place is
 * still in the app: app/stages/awaazghar.json, soundlife.js, sound-plan.js.)
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { CALL, SOUNDS, TITLE_COLOUR } from '../../app/src/builders/sound-plan.js';
import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-nur-sounds-around-me';
const STAGE = 'sunopage';
const PLAY = 'awaazPlay';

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

/** What a thing "says", as the voice says it: two halves one over the other, and the Hindi under them. A cooker and a train say nothing in the voice; a knock and a clap are names already. */
const SAYS = {
  doorbell: { en: ['DING', 'DONG'], hi: 'डिंग डॉन्ग' }, phone: { en: ['TRING', 'TRING'], hi: 'ट्रिंग ट्रिंग' }, rain: { en: ['PITTER', 'PATTER'], hi: 'टप टप' },
  horn: { en: ['BEEP', 'BEEP'], hi: 'पीं पीं' }, bell: { en: ['TING', 'TING'], hi: 'टन टन' }, clock: { en: ['TICK', 'TOCK'], hi: 'टिक टिक' },
};

/** The word over a thing, where the voice names more of it than the list in sound-plan.js does. */
const WORDS = { cooker: 'COOKER WHISTLE' };

/* -------------------------------------------------------------- when -- */

/**
 * When things are said, in seconds from the start of the step, in each language.
 *
 *   hello   `many` "so many sounds"; `listen` "let us listen"; `find` "find them"
 *   ask     by turns: "Listen! What is that sound?" and "Shh! Listen. What can you hear?"
 *   name    `says` the sound words ("Ding", "dong"; for the cooker, its "whistle"); `name` the thing's name; `who` "someone"
 *   bye     `names` the ten; `all` "sounds are all around us"
 */
const WHEN = {
  hello: { en: { many: 1.7, listen: 3.75, find: 4.75 }, hi: { many: 2.15, listen: 4.75, find: 5.9 }, mr: { many: 3.1, listen: 5.0, find: 6.5 }, or: { many: 3.0, listen: 6.45, find: 8.5 } },
  ask: [
    { en: { listen: 0.45, what: 1.2 }, hi: { listen: 0.3, what: 0.95 }, mr: { listen: 0.2, what: 1.3 }, or: { listen: 0.35, what: 1.4 } },
    { en: { shh: 0.15, listen: 1.05, what: 2.0 }, hi: { shh: 0.1, listen: 0.95, what: 1.6 }, mr: { shh: 0.1, listen: 0.85, what: 1.75 }, or: { shh: 0.15, listen: 0.8, what: 1.45 } },
  ],
  doorbell: { en: { says: [0.4, 0.72], name: 1.65 }, hi: { says: [0.3, 0.55], name: 1.4 }, mr: { says: [0.2, 0.6], name: 1.4 }, or: { says: [0.3, 0.75], name: 2.2 } },
  cooker: { en: { says: [1.65], name: 0.8 }, hi: { says: [1.65], name: 0.5 }, mr: { says: [1.4], name: 0.45 }, or: { says: [1.95], name: 0.65 } },
  phone: { en: { says: [0.45, 0.8], name: 1.5 }, hi: { says: [0.3, 0.6], name: 1.5 }, mr: { says: [0.2, 0.55], name: 1.2 }, or: { says: [0.3, 0.7], name: 1.45 } },
  rain: { en: { says: [0.45, 0.8], name: 1.65 }, hi: { says: [0.3, 0.5], name: 2.35 }, mr: { says: [0.2, 0.42], name: 2.35 }, or: { says: [0.3, 0.55], name: 2.15 } },
  horn: { en: { says: [0.4, 0.7], name: 1.75 }, hi: { says: [0.3, 0.52], name: 1.15 }, mr: { says: [0.2, 0.55], name: 1.5 }, or: { says: [0.3, 0.65], name: 1.6 } },
  bell: { en: { says: [0.45, 0.72], name: 1.75 }, hi: { says: [0.3, 0.55], name: 1.6 }, mr: { says: [0.2, 0.6], name: 1.65 }, or: { says: [0.3, 0.7], name: 1.5 } },
  clock: { en: { says: [0.45, 0.7], name: 1.4 }, hi: { says: [0.3, 0.52], name: 1.15 }, mr: { says: [0.2, 0.5], name: 1.3 }, or: { says: [0.3, 0.7], name: 1.2 } },
  train: { en: { says: [1.45], name: 0.55 }, hi: { says: [0.75], name: 0.2 }, mr: { says: [1.2], name: 0.25 }, or: { says: [1.15], name: 0.35 } },
  knock: { en: { says: [0.4, 0.75], name: 0.4, who: 1.3 }, hi: { says: [0.3, 0.52], name: 0.3, who: 1.9 }, mr: { says: [0.3, 0.6], name: 0.3, who: 2.05 }, or: { says: [0.35, 0.7], name: 0.35, who: 2.8 } },
  clap: { en: { says: [0.45, 0.75], name: 0.45 }, hi: { says: [0.95, 1.4], name: 0.95 }, mr: { says: [0.55, 0.95], name: 0.55 }, or: { says: [1.3, 1.7], name: 1.3 } },
  bye: {
    en: { names: [0.4, 1.5, 2.2, 2.95, 3.55, 4.25, 5.15, 5.7, 6.15, 6.7], all: 7.4 }, hi: { names: [0.3, 1.95, 2.65, 3.25, 3.9, 4.55, 5.85, 6.6, 7.6, 8.25], all: 9.6 },
    mr: { names: [0.2, 1.6, 2.35, 3.05, 3.85, 4.7, 6.05, 7.0, 8.0, 9.45], all: 10.3 }, or: { names: [0.3, 1.55, 2.55, 3.1, 3.95, 4.7, 6.25, 7.15, 8.3, 9.55], all: 10.3 },
  },
};

/* ------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the "Sounds around me" lesson is played on: one soft sea green all round, overhead and underfoot, and nothing in it (app/src/builders/studio.js). The lesson stands one low wide stand in front of the child. ' +
    'WRITTEN BY tools/build/soundsaround.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.36, _comment: 'Low: kept for a little shine on the brass and the steel; a bright sky washes the colours out.' },
  sun: { position: '-4.5 7.5 6', color: '#fff6e8', intensity: 1.2, _comment: 'To the child\'s left, in front of the stand and above it: every face is in the light, and shadows fall short, back and to the right.' },
  light: { sky: '#fffdf8', ground: '#dcebe8', intensity: 0.55 },
  shadows: true,
  shadow: { extent: 4, mapSize: 3072, centre: '0 0 -2.3', contact: 0.3, contactLift: 0.012 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [{ build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: '#a5d8d5', shade: '#3c7a7a', strength: 0 } }],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, await loadTables(), old);

/** Where the sounds come from: the thing beside the girl. */
const FROM = [0.2, 1.25, -2.2];
/** A body for a sound to come out of: `calls` is the second of its step at which it is made. */
const source = (id, file, calls) => ({
  id, build: 'soundsource', contact: false, castShadow: false, position: at(...FROM), sound: file,
  perform: { path: [{ t: 0, at: FROM, stop: true }], calls },
});

const play = { id: PLAY, build: 'awaazkhel', contact: false, position: '0 0 0', params: {} };
const objects = [play];
const acts = [];
/** One step: what is said, what is seen, and the sound it plays, if it plays one. */
const add = (say, length, act, when, sound = null, made = null) => {
  if (made) objects.push(made);
  step(say, length, { show: [PLAY, ...(made ? [made.id] : [])] });
  acts.push({ act, ...(sound ? { sound } : {}), length: steps[steps.length - 1].duration, at: when });
};

add(HELLO, 8500, 'hello', WHEN.hello);
SOUNDS.forEach(({ id, file, long }, i) => {
  const key = id[0].toUpperCase() + id.slice(1);
  add(ASK[i % 2], Math.round((CALL.listen + long + 1.6) * 1000), 'ask', WHEN.ask[i % 2], id, source(`sound${key}Listen`, file, CALL.listen));
  add(NAME[id], Math.round((CALL.name + long + 1.4) * 1000), 'name', WHEN[id], id, source(`sound${key}Name`, file, CALL.name));
});
add(BYE, 11000, 'bye', WHEN.bye);

play.params.plan = JSON.stringify({
  calls: CALL,
  signs: [{ id: 'sounds', word: 'SOUNDS', hindi: 'आवाज़ें', color: TITLE_COLOUR }, { id: 'listen', word: 'LISTEN', hindi: 'सुनो', color: TITLE_COLOUR }],
  sounds: SOUNDS.map(({ id, word, hindi, colour }) => ({ id, word: WORDS[id] ?? word, hindi, color: colour, ...(SAYS[id] ? { says: SAYS[id] } : {}) })),
  steps: acts,
});

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Sounds around me, as a guessing game on a plain page (app/stages/sunopage.json). No animals (they have their own lessons). ' +
    'Two steps a sound: "Listen! What is that sound?" with the thing as one flat pale shape that makes the real sound; then the voice names it, the colour runs into it, its name stands over it with its Hindi, and the sound comes again with the thing making it. ' +
    'Door bell (the girl presses its button), pressure cooker (the whistle jumps and steams), phone (the handset leaps), rain on a tin roof (falls and splashes), car horn (the car shakes at each beep), temple bell (swings), clock (the red hand jumps, the pendulum swings), train (steam from its horn, its wheels turn), a knock (a friend knocks, and the door opens), clapping (the children clap). ' +
    'At the end all ten stand in two rows of five and each lights as it is named. ' +
    `The sound of each step is a \`soundsource\` object with \`sound\` and \`perform.calls\`: ${CALL.listen} s into a listen step, ${CALL.name} s into a name step, after the sentence. ` +
    'The play is app/src/builders/awaazkhel.js. Words, layout and the moments of the voice come from tools/build/soundsaround.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
