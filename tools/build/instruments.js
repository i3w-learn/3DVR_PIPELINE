#!/usr/bin/env node
/**
 * Lay the musical instruments lesson out at the bandstand in the park.
 *
 *   node tools/build/instruments.js     rewrites app/lessons/hin-nur-vadya-yantra.json
 *
 * The lesson is a music teacher showing the instruments before the evening's
 * music: "Hello kids!", then ONE instrument on the rug, alone, with its name
 * in the air over it, and the voice says what it is and one thing about it.
 * Nine instruments, ten steps. There is no board: the place is a real park
 * (app/stages/musicpark.json), and the instrument is the thing to look at.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), because
 * the layout and the words are one decision: a step exists for each
 * instrument that is named. Marathi and Odia come from raw/translations/, as
 * they do for every lesson. A clip is named after its step
 * (hin-nur-vadya-yantra-s07.mp3), so adding or moving a step means recording
 * again from that step on.
 *
 * The name in solid letters is the English one and the Hindi one is on the
 * card under it, as in the fruit market and on the farm: the solid-letter
 * font has the Hindi letters but none of the vowel signs that join on to
 * them, so it cannot write तबला.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { MUSIC_COLOURS, parkPlan } from '../../app/src/builders/music-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, cap, shelfThing } from '../lib/shelf.js';

const LESSON = 'hin-nur-vadya-yantra';

/**
 * The nine instruments, in the order the lesson says them. The order is the
 * old lesson's, so a sentence that did not change is still said at the step
 * its clip is named after (tabla 2, flute 5, guitar 6, drum 7); the sitar
 * stands where the dholak was, because no good dholak could be found, and
 * the piano is new at the end. The colour of each name is in music-plan.js.
 *
 * `say` is the line the voice speaks while the instrument is the one thing on
 * the rug: its name, then one thing about how it is played or what a child
 * can see on it.
 *
 * `size` is how long the instrument's longest side is on the rug, in metres.
 * All are bigger than life, or a flute could not be seen from a school bench,
 * but the piano is still the biggest and the tabla is still small beside it.
 *
 * `tilt` tips an instrument up to face the child: the guitar lies on its
 * back and is stood right up; the harmonium and the piano have their keys on
 * top, above the eye of a child on a bench, and are tipped forward enough to
 * show them. `yaw` turns a long thing side on. `lean` lifts one end of a thing
 * that lies flat (the flute, which flat on the rug is a line). `upend` stands
 * a thing that lies on its back with its neck to one side up on its end,
 * face to the child (the violin).
 *
 * `turn` is how it moves once it has landed. A number is seconds for one
 * full turn. Most instruments have a face and a back that says nothing (the
 * back of a guitar is a board), so they rock from side to side instead and
 * the strings or keys never leave the child.
 */
const ROCK = { period: 9, swing: 32 };
const INSTRUMENTS = [
  {
    id: 'tabla', model: 'realtabla', word: 'TABLA', hindi: 'तबला', size: 1.2,
    say: { en: 'This is the tabla. It is played with the hands.', hi: 'यह तबला है। इसे हाथों से बजाते हैं।' },
  },
  {
    id: 'sitar', model: 'realsitar', word: 'SITAR', hindi: 'सितार', size: 1.9, turn: ROCK,
    say: { en: 'This is the sitar. It has many strings.', hi: 'यह सितार है। इसमें बहुत सारे तार होते हैं।' },
  },
  {
    id: 'harmonium', model: 'realharmonium', word: 'HARMONIUM', hindi: 'हारमोनियम', size: 1.6, tilt: 40, turn: ROCK,
    say: { en: 'This is the harmonium. We press its keys to play.', hi: 'यह हारमोनियम है। इसकी पट्टियाँ दबाकर बजाते हैं।' },
  },
  {
    id: 'flute', model: 'realbansuri', word: 'FLUTE', hindi: 'बाँसुरी', size: 1.9, lean: 32, turn: ROCK,
    say: { en: 'This is the flute. We blow into it to play.', hi: 'यह बाँसुरी है। इसमें फूँक मारकर बजाते हैं।' },
  },
  {
    id: 'guitar', model: 'realguitar', word: 'GUITAR', hindi: 'गिटार', size: 1.9, tilt: 90, turn: ROCK,
    say: { en: 'This is the guitar. We pluck its strings.', hi: 'यह गिटार है। इसके तार छेड़कर बजाते हैं।' },
  },
  {
    id: 'drum', model: 'realdhol', word: 'DRUM', hindi: 'ढोल', size: 1.45, yaw: 90,
    say: { en: 'This is the drum. It is played with sticks.', hi: 'यह ढोल है। इसे डंडियों से बजाते हैं।' },
  },
  {
    id: 'trumpet', model: 'realtrumpet', word: 'TRUMPET', hindi: 'तुरही', size: 1.8,
    say: { en: 'This is the trumpet. It makes a loud sound.', hi: 'यह तुरही है। इसकी आवाज़ बहुत तेज़ होती है।' },
  },
  {
    id: 'violin', model: 'realviolin', word: 'VIOLIN', hindi: 'वायलिन', size: 1.9, upend: true, turn: ROCK,
    say: { en: 'This is the violin. It is played with a bow.', hi: 'यह वायलिन है। इसे गज से बजाते हैं।' },
  },
  {
    id: 'piano', model: 'realpiano', word: 'PIANO', hindi: 'पियानो', size: 1.9, tilt: 12,
    // A piano is a heavy thing: it is tipped only as far as shows the keys, and it rocks less than the rest.
    turn: { period: 10, swing: 20 },
    say: { en: 'This is the piano. It has black and white keys.', hi: 'यह पियानो है। इसमें काली और सफ़ेद पट्टियाँ होती हैं।' },
  },
];

/**
 * The step that says hello: the lesson's title in the air, and five of the
 * lesson's own instruments set out on the rug under it, the way a band's
 * instruments wait before the players come. What the child is about to be
 * shown one by one is first seen together.
 *
 * `at` is where an instrument stands on the rug: metres right of the rug's
 * middle and metres towards the child. `size`, `tilt` and `yaw` are as above.
 */
const HELLO = {
  word: 'INSTRUMENTS', hindi: 'वाद्य यंत्र',
  group: [
    { id: 'Sitar', model: 'realsitar', size: 1.75, at: [-0.05, -0.45] },
    { id: 'Tabla', model: 'realtabla', size: 0.75, at: [-0.85, -0.25] },
    { id: 'Guitar', model: 'realguitar', size: 1.45, tilt: 90, at: [0.82, -0.4] },
    { id: 'Trumpet', model: 'realtrumpet', size: 0.95, at: [-0.42, 0.45] },
    { id: 'Drum', model: 'realdhol', size: 0.9, yaw: 90, at: [0.6, 0.42] },
  ],
  say: { en: 'Hello kids! Today we will learn the names of musical instruments.', hi: 'नमस्ते बच्चो! आज हम वाद्य यंत्रों के नाम सीखेंगे।' },
};

/** Seconds an instrument takes to turn once round on the rug: slow enough to look at, quick enough that a step shows its back. */
const TURN = 12;

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, instrument: 7500 };

/**
 * The checker adds up every model the lesson places, and twice over because
 * the place has sun shadows. This lesson places nine instruments and five
 * more for the hello step, and shows one. The park also needs more models
 * than the checker allows a place: see `why`.
 */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 8,
  why:
    'All nine instruments and the five of the hello step are placed, but a step shows one of them; the checker counts them all at once, and twice over because the park has sun shadows. ' +
    'Eight models stand in the park (wooden platform, rug, bandstand, loudspeaker, microphone stand, bench, plastic chair, mango tree) where a place is allowed four: ' +
    'a place for music that is only grass is a field, and it is these few things that say a concert is about to begin. All eight are small, under 2.5 MB together.',
};

const plan = parkPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/**
 * A name in the air over the rug: the word in solid letters, and its Hindi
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

/** How a thing comes to the rug: it drops from a little way up, so the eye is on the rug when it lands. */
const FALL = { how: 'fall', from: 1.6, duration: 0.8 };

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

/** The scale that fits a thing `wide` by `tall` by `deep` as it stands into `size` metres, in the twentieths the lesson files use. */
const fitted = (size, wide, tall, deep) => Math.floor(Math.min(size / wide, size / tall, plan.deep / deep) * 20) / 20;

/** One thing stood on the rug at `right` and `near` of its middle, `size` metres along its longest side and no deeper than the rug has room for. */
function onRug(id, thing, right = 0, near = 0) {
  const [x, top, z] = [plan.stand.x + right, plan.stand.top, plan.stand.z + near];
  const size = library[thing.model];
  if (!size) throw new Error(`${thing.model} is not in the library`);

  if (thing.lean) {
    // One end lifted: turned about the line of sight, and raised by what the other end swings below the rug.
    const a = (thing.lean * Math.PI) / 180;
    const k = fitted(thing.size, size.width * Math.cos(a) + size.height * Math.sin(a), size.width * Math.sin(a) + size.height * Math.cos(a), size.depth);
    return {
      id, model: thing.model, position: at(x, top + (size.width / 2) * Math.sin(a) * k, z), scale: at(k, k, k),
      rotation: `0 0 ${thing.lean}`, contact: false, arrive: FALL,
    };
  }
  if (thing.upend) {
    // Stood on its end: its length becomes its height, and what was its top faces the child.
    const k = fitted(thing.size, size.depth, size.width, size.height);
    return {
      id, model: thing.model, position: at(x, top + (size.width / 2) * k, z), scale: at(k, k, k),
      rotation: '0 -90 -90', contact: false, arrive: FALL,
    };
  }
  const fit = { width: thing.size, height: thing.size, depth: plan.deep };
  const { ring, ...stood } = shelfThing(library, id, thing, x, top, z, fit);
  return { ...stood, arrive: FALL };
}

// The hello step's instruments stand still: five things turning at once is a fairground, not a band's corner.
const group = HELLO.group.map((thing) => onRug(`hello${thing.id}`, thing, ...thing.at));
const objects = [...sign('Hello', HELLO.word, HELLO.hindi, MUSIC_COLOURS.hello), ...group];
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the title, and a few instruments to say what the word means.
step(HELLO.say, LENGTH.hello, { show: ['wordHello', 'hindiHello', ...group.map((thing) => thing.id)] });

for (const instrument of INSTRUMENTS) {
  const name = cap(instrument.id);
  objects.push(...sign(name, instrument.word, instrument.hindi, MUSIC_COLOURS[instrument.id]));
  // Once it has landed it turns or rocks slowly: this is 3D, and the light sliding over it says it is a solid thing.
  objects.push({ ...onRug(instrument.id, instrument), turn: instrument.turn ?? TURN });

  // "This is the tabla. It is played with the hands.": the one instrument, and its name over it.
  step(instrument.say, LENGTH.instrument, { show: [`word${name}`, `hindi${name}`, instrument.id] });
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'musicpark',
  notes:
    'Nine musical instruments at the bandstand in the park, one at a time, the way a music teacher shows them before the music starts. ' +
    '"Hello kids!" first, over five instruments set out on the rug. Then each instrument alone on the rug on the low wooden platform, with its name in the air over it in solid letters and in Hindi, ' +
    'while the voice names it and says one thing about it ("This is the tabla. It is played with the hands."). ' +
    'All are bigger than life so they can be seen from a bench, but the piano is still the biggest. ' +
    'Words and layout both come from `node tools/build/instruments.js`: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
