#!/usr/bin/env node
/**
 * Lay the blends lesson out: two glass letters melt into one and are said as one.
 *
 *   node tools/build/blends.js    writes app/stages/kaanch.json and app/lessons/eng-ukg-blends.json
 *
 * In a glassblower's workshop in the evening a boy of six and his old grandmother stand at the long bench. A blend is one step, to the voice's "B and L say bluh. Bluh, block. Block!":
 *
 *   "B and L"        two thick letters of coloured glass stand apart on the bench; each glows from inside as it is named
 *   "say bluh"       they glide together, touch at the sound and grow into one piece; one light runs through both; the boy's palms do the same
 *   "Bluh, block."   the pair goes up to the beam, the other letters of clear glass come down beside it at the same moment, and the thing itself comes out of the light, near and big
 *   after the voice  the thing goes on acting, and everything answers a touch; after the crab, frog, plate, stone and train the two letters leave the word and the child brings them back
 *
 * All the drawing and moving is app/src/builders/kaanch*.js; this file says the words and the seconds. When each letter, blend and word is said, in each language, is in
 * tools/build/blends-times.json, measured in the clips. The lesson's words are written HERE, in English and Hindi; Marathi and Odia come from raw/translations/. A clip is named after
 * its step (eng-ukg-blends-s04.mp3), so the sentences and their order are the ones that were recorded.
 */

import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-ukg-blends';
const STAGE = 'kaanch';
const PLAY = 'mel';
const TIMES = JSON.parse(await fs.readFile(new URL('./blends-times.json', import.meta.url), 'utf8'));

/** How long each kind of step is on show, in milliseconds; a step is never shorter than it was. */
const LENGTH = { hello: 10000, blend: 9500, game: 16500, long: 18500, bye: 11000 };

/** Each blend: the word, the sound as the voice writes it ("bluh": the two letters said together), what the Hindi sentence calls it. */
const BLENDS = [
  { word: 'block', sound: 'bluh', means: 'लकड़ी का गुटका' },
  { word: 'crab', sound: 'kruh', means: 'केकड़ा' },
  { word: 'flag', sound: 'fluh', means: 'झंडा' },
  { word: 'frog', sound: 'fruh', means: 'मेंढक' },
  { word: 'grapes', sound: 'gruh', means: 'अंगूर' },
  { word: 'plate', sound: 'pluh', means: 'थाली' },
  { word: 'snake', sound: 'snuh', means: 'साँप' },
  { word: 'stone', sound: 'stuh', means: 'पत्थर' },
  { word: 'train', sound: 'truh', means: 'रेलगाड़ी' },
];
for (const b of BLENDS) {
  const [one, two] = b.word.toUpperCase();
  const cap = (text) => `${text[0].toUpperCase()}${text.slice(1)}`;
  b.say = {
    en: `${one} and ${two} say ${b.sound}. ${cap(b.sound)}, ${b.word}. ${cap(b.word)}!`,
    hi: `${one} और ${two} मिलकर — ${b.sound}। ${b.sound}, ${b.word} — ${b.means}!`,
  };
}

const HELLO = {
  en: 'Hello kids! When two letters are said together, they make a blend. Let us hear them!',
  hi: 'नमस्ते बच्चो! जब दो अक्षर एक साथ बोले जाते हैं, तो मिश्रित ध्वनि बनती है। चलो सुनें!',
};
const BYE = {
  en: 'Block, crab, flag, frog, grapes, plate, snake, stone, train. Well done!',
  hi: 'block, crab, flag, frog, grapes, plate, snake, stone, train। शाबाश!',
};

/**
 * The noises of the lesson that are recorded (app/assets/sfx/), at the seconds they always had: the frog croaks, the train's horn sounds, hands clap for "Well done!". The lesson plays
 * an object's noise when that object is asked for by name, so each is an object of the lesson that draws nothing itself.
 */
const PARTS = { frog: 'frog.mp3', train: 'trainhorn.mp3', cheer: 'clapping.mp3' };
const CALLS = { 4: { frog: 6.6 }, 9: { train: 6.4 }, 10: { cheer: { en: 8.5, hi: 6.8, mr: 8.5, or: 7.9 } } };

/**
 * A round of cards after these steps (numbered from 0, the greeting): which two letters are gone from the word? Only blends that were heard by then. `from`: not before this second (the
 * frog has croaked, the stone is home again, the horn has sounded). What the old glassblower asks is WRITTEN in a bubble, never spoken.
 */
const ROUNDS = { 2: { pairs: ['BL', 'CR'], right: 1 }, 4: { pairs: ['FR', 'BL', 'FL'], right: 0, from: 8.0 }, 6: { pairs: ['GR', 'FR', 'PL'], right: 2 }, 8: { pairs: ['SN', 'ST', 'PL'], right: 1, from: 8.4 }, 9: { pairs: ['TR', 'SN', 'CR'], right: 0, from: 8.2 } };
const SAYS = {
  en: { ask: 'Which two letters are missing?', yes: 'Yes!', wrong: 'Look again!' },
  hi: { ask: 'कौन-से दो अक्षर छूट गए?', yes: 'हाँ! शाबाश!', wrong: 'फिर से देखो!' },
  mr: { ask: 'कोणती दोन अक्षरे हरवली?', yes: 'हो! शाब्बास!', wrong: 'पुन्हा बघ!' },
  or: { ask: 'କେଉଁ ଦୁଇଟି ଅକ୍ଷର ନାହିଁ?', yes: 'ହଁ! ସାବାସ୍!', wrong: 'ଆଉଥରେ ଦେଖ!' },
};
for (const [i, r] of Object.entries(ROUNDS)) { const known = BLENDS.slice(0, Number(i)).map((b) => b.word.slice(0, 2).toUpperCase()); if (r.pairs[r.right] !== known.at(-1) || r.pairs.some((p) => !known.includes(p))) throw new Error(`round ${i} asks for a blend that was not just taught`); }

const stage = {
  id: STAGE,
  _comment: "The glassblower's workshop of 'Blends' in the evening. The room and all in it are drawn by app/src/builders/kaanch.js; here is only its light. WRITTEN BY tools/build/blends.js: change the place there, not here.",
  sky: { hdri: 'kaanch.jpg', intensity: 0.34, _comment: 'Seen only as the shine on brass and wood and as the soft light of the room.' },
  sun: { position: '-2.6 4.0 2.4', color: '#ffdcae', intensity: 2.1, _comment: 'The big lamp over the bench, a little to the left and before the people.' },
  light: { sky: '#8fa3b8', ground: '#8a5c3c', intensity: 0.55 },
  shadows: true,
  shadow: { extent: 2.5, mapSize: 2048, centre: '0 1.0 -1.5', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add } = stepsFor(LESSON, tables, old), show = [PLAY, ...Object.keys(PARTS)];

add(HELLO, LENGTH.hello, { show });
BLENDS.forEach((b, n) => { const round = ROUNDS[n + 1]; add(b.say, round ? (round.from ? LENGTH.long : LENGTH.game) : LENGTH.blend, { show }); });
add(BYE, LENGTH.bye, { show });
for (const [lang, t] of Object.entries(TIMES)) {
  if (typeof t === 'string') continue;
  t.pairs.forEach((p, i) => { if (p.length !== 6 || p.some((v, k) => k && v < p[k - 1])) throw new Error(`blends-times.json: ${lang} ${BLENDS[i].word} should be six seconds, in order`); });
}

const { about, ...seconds } = TIMES; void about;
const plan = { words: BLENDS.map((b) => b.word.toUpperCase()), things: BLENDS.map((b) => b.word), long: steps.map((s) => s.duration / 1000), times: seconds, calls: CALLS, rounds: ROUNDS, says: SAYS };
const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('eng-ukg-blends'),
  notes:
    'UKG English "Blends", in a glassblower\'s workshop in the evening (app/stages/kaanch.json). One thing is on it, app/src/builders/kaanch.js: a boy of six, his old grandmother the glassblower, and thick letters of coloured glass. ' +
    'Each blend has three beats that follow the voice: the two letters glow as they are named, they glide together at the blend and melt into one piece, and at the word the pair stands on the beam with the other letters beside it and the thing itself comes out of the light. ' +
    'The frog, the train and the clapping are objects of their own (kaanchpart) only because the lesson plays a noise by the name of its object. ' +
    'When each letter, blend and word is said, in each language, is in tools/build/blends-times.json. Words come from tools/build/blends.js: change them there.',
  objects: [
    { id: PLAY, build: 'kaanch', contact: false, params: { plan: JSON.stringify(plan) }, position: at(0, 0, 0) },
    ...Object.entries(PARTS).map(([id, sound]) => ({ id, build: 'kaanchpart', contact: false, sound, position: at(0, 0.9, -2) })),
  ],
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${lesson.objects.length} objects, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
