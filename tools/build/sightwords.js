#!/usr/bin/env node
/**
 * Lay the sight words lesson out at a book fair in a school courtyard.
 *
 *   node tools/build/sightwords.js    writes app/stages/kitabmela.json
 *                                     and app/lessons/eng-ukg-sight-words.json
 *
 * Sight words are the little words that come in almost every sentence: THE,
 * IS, A, I, SEE, CAN, GO, MY, WE, IT. A child learns to read them on sight,
 * not by sounding them out. Each one comes in a short sentence that happens
 * in front of the child as the voice says it: "The ball is red." as the boy
 * kicks the red ball; "A dog runs." as a dog runs across the courtyard; "I
 * can jump." as the girl jumps; "We go to school." as two children walk off
 * to the school gate with their bags; "It can fly." as the crow on the bench
 * takes off.
 *
 * The place is the book fair (tools/lib/kitabmela.js). The children, the ball
 * and what they do are `wordfolk` (app/src/builders/wordfolk.js); the cat,
 * the dog, the kite and the crow are lesson objects with their own parts
 * (app/src/behaviours/perform.js). Each word hangs over its scene as in the
 * other grammar lessons (tools/lib/wordcards.js): the sight word in solid
 * letters, the whole sentence on a white card, and the sentence's Hindi on a
 * yellow card.
 *
 * The Hindi, Marathi and Odia voices say the English sentence, its meaning,
 * and the word again, so the child hears the English words in every
 * language; the English words they say are in tools/lib/tts/spoken-data.js.
 * Words are written HERE in English and Hindi (`say`); Marathi and Odia come
 * from raw/translations/. A clip is named after its step: moving a step means
 * recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { kitabmelaProps, kitabmelaStage, PLACE } from '../lib/kitabmela.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText, tidy } from '../lib/score.js';
import { at } from '../lib/shelf.js';
import { wordSign } from '../lib/wordcards.js';

const LESSON = 'eng-ukg-sight-words';
const STAGE = 'kitabmela';
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (model) => { if (!library[model]) throw new Error(`${model} is not in the library`); return model; };

/** One colour for every sight word, so the child learns them as one set; the title in purple. */
const INK = { title: '#6a2c91', word: '#c8202f' };
const { bench: BENCH, mat: MAT, gate: GATE } = PLACE;
const SPOT = { middle: { x: 0, z: -4.7 } };
const KITE = [3.2, 6.6, -12];
/** Where the crow sits: on the bench's back rail, at its right-hand end (the bench is turned 25°). */
const PERCH = [BENCH.x + 0.57, BENCH.back + 0.02, BENCH.z - 0.54];

/* ------------------------------------------------------ who does what -- */

const FOLK = {
  hello: [
    { who: 'girl', x: -0.5, z: -2.7, face: 8, do: 'wave' },
    { who: 'boy', x: 0.5, z: -2.8, face: -8, do: 'wave' },
  ],
  // Near the child and in the middle: the ball is what the sentence is about, and far off to the right it was a red dot.
  the: [{ who: 'boy', x: -1.0, z: -2.9, face: 80, do: 'kick', from: 1.2 }],
  is: [{ who: 'girl', x: 0.35, z: -2.85, face: 70, do: 'point', at: [MAT.x, 0.2, MAT.z], from: 1.0 }],
  // He stands back, beside the mat, and the dog runs past in front of him (it used to run behind him and was hidden).
  a: [{ who: 'boy', x: 0.6, z: -3.9, face: -20, do: 'stand', at: [0, 0.3, -2.9] }],
  i: [{ who: 'girl', x: 0, z: -2.9, face: 0, do: 'happy', from: 0.6 }],
  see: [{ who: 'boy', x: 0.6, z: -3.0, face: 165, do: 'point', at: KITE, from: 1.6 }],
  can: [
    { who: 'girl', x: -0.5, z: -2.8, face: 8, do: 'clap', from: 0.8 },
    { who: 'boy', x: 0.5, z: -2.9, face: -8, do: 'clap', from: 0.8 },
  ],
  go: [
    { who: 'girl', x: -0.4, z: -2.9, face: 0, do: 'walk', to: [GATE.x - 0.4, GATE.z + 0.6], from: 1.2, hold: true },
    { who: 'boy', x: 0.45, z: -3.0, face: 0, do: 'walk', to: [GATE.x + 0.45, GATE.z + 0.6], from: 1.4, hold: true },
  ],
  my: [{ who: 'girl', x: -0.55, z: -2.9, face: -70, do: 'point', at: [BENCH.x + 0.1, BENCH.seat + 0.2, BENCH.z], from: 0.6 }],
  we: [
    { who: 'girl2', x: -1.3, z: -3.2, face: 15, do: 'wave' },
    { who: 'girl', x: -0.45, z: -2.9, face: 6, do: 'wave', both: true },
    { who: 'boy', x: 0.42, z: -2.95, face: -6, do: 'wave', both: true },
    { who: 'boy2', x: 1.25, z: -3.25, face: -15, do: 'wave' },
  ],
  it: [{ who: 'boy', x: 0.7, z: -2.7, face: -70, do: 'point', at: [PERCH[0], PERCH[1] + 0.2, PERCH[2]], to: 3.4, from: 0.8 }],
  bye: [
    { who: 'girl2', x: -1.3, z: -3.2, face: 15, do: 'clap', from: 0.4 },
    { who: 'girl', x: -0.45, z: -2.9, face: 6, do: 'wave' },
    { who: 'boy', x: 0.42, z: -2.95, face: -6, do: 'wave' },
    { who: 'boy2', x: 1.25, z: -3.25, face: -15, do: 'clap', from: 0.4 },
  ],
};
const BALL = { from: [-0.76, -2.86], to: [0.7, -3.0], time: 2.8 };

/* ------------------------------------------------------------ the steps -- */

/** A sight word's step: the sentence, its meaning in Hindi, and the word. */
function sight(act, word, line, hindi, length, more = {}) {
  return {
    act, word, line, hindi, length, ...more,
    say: { en: `${line} Read the word: ${word}!`, hi: `${line} ${hindi} यह शब्द है — ${word}.` },
  };
}

const STEPS = [
  {
    act: 'hello', word: 'SIGHT WORDS', hindi: 'देखते ही पढ़ो', ink: INK.title, length: 9000,
    say: {
      en: 'Hello kids! Some little words come again and again. Let\'s learn to read them on sight!',
      hi: 'नमस्ते बच्चो! कुछ छोटे शब्द बार-बार आते हैं। चलो उन्हें देखते ही पढ़ना सीखें!',
    },
  },
  sight('the', 'THE', 'The ball is red.', 'गेंद लाल है।', 8500),
  sight('is', 'IS', 'The cat is on the mat.', 'बिल्ली चटाई पर है।', 8500, { with: 'cat' }),
  sight('a', 'A', 'A dog runs.', 'एक कुत्ता दौड़ता है।', 8000, { with: 'dog' }),
  sight('i', 'I', 'I can jump.', 'मैं कूद सकती हूँ।', 8000),
  sight('see', 'SEE', 'I see the kite.', 'मुझे पतंग दिखती है।', 8500, { with: 'kite' }),
  sight('can', 'CAN', 'We can clap.', 'हम ताली बजा सकते हैं।', 8000),
  sight('go', 'GO', 'We go to school.', 'हम स्कूल जाते हैं।', 9000),
  sight('my', 'MY', 'My bag is on the bench.', 'मेरा बस्ता बेंच पर है।', 8500, { with: 'bag' }),
  sight('we', 'WE', 'We wave to you.', 'हम तुम्हें हाथ हिलाते हैं।', 8000),
  sight('it', 'IT', 'It can fly.', 'यह उड़ सकता है।', 8000, { with: 'crow' }),
  {
    act: 'bye', word: 'SIGHT WORDS', hindi: 'देखते ही पढ़ो', ink: INK.title, length: 12000,
    say: {
      en: 'The, is, a, I, see, can, go, my, we, it. Now you can read them!',
      // The article as a capital: a small "a" in a Hindi line is read as the sound in "apple".
      hi: 'The, is, A, I, see, can, go, my, we, it. अब तुम इन्हें पढ़ सकते हो!',
    },
  },
];
const ACTS = STEPS.map((step) => step.act);

/* ------------------------------------------------------- the place -- */

const folk = { acts: ACTS.join(' '), plan: JSON.stringify({ acts: FOLK, ball: BALL }) };
/**
 * The words hang in the middle of the view, so the middle is kept clear for them: the school is one floor (with two, the word sat on
 * its windows and blue trim and could not be read), and the flags hang along the compound wall, under the cards, not across the word.
 */
const clearSky = (prop) => {
  if (prop.build === 'building') return { ...prop, params: { ...prop.params, floors: 1 } };
  if (prop.build === 'flagline') return { ...prop, params: { ...prop.params, lines: '-7 -11.1, 7 -11.1', height: 2.9 } };
  // The white flats, once hidden by the school's top floor, go round to the right, out from behind the word.
  if (prop.model === 'realflatsfive') return { ...prop, position: '42 0 -20', rotation: '0 -60 0' };
  return prop;
};
const props = kitabmelaProps(need, folk).map(clearSky);
const stage = kitabmelaStage(
  STAGE, props,
  'A book fair in a town school\'s courtyard (किताब मेला): the place the sight words lesson is taught in. ' +
  'The child stands on the mud-plastered courtyard; ahead the compound wall with its gate, BOOK FAIR banners and a line of flags, and the low school behind it. ' +
  'Book stalls under striped awnings left and right, racks of books, a table of books, a bench, a jute mat, a neem and a mango tree, and the town\'s houses over the walls. ' +
  'The children, the ball and what they do on each step are `wordfolk` (app/src/builders/wordfolk.js). ' +
  'WRITTEN BY tools/build/sightwords.js (the place itself is tools/lib/kitabmela.js): change it there, not here.',
);
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();

/** An animal with a part to play: its size is `long` metres at its longest. */
function actor(id, model, long, score, more = {}) {
  const size = library[need(model)];
  const k = Math.round((long / Math.max(size.width, size.height, size.depth)) * 1000) / 1000;
  return { id, model, position: at(...score.path[0].at), scale: `${k} ${k} ${k}`, contact: false, perform: tidy(score), ...more };
}

/** The crow's round: a circle over the left-hand book stall, starting and ending at its near corner. */
const ROUND = Array.from({ length: 9 }, (_, i) => {
  const a = ((41 + i * 45) * Math.PI) / 180;
  return [Math.round((-4.3 + 1.9 * Math.cos(a)) * 100) / 100, Math.round((-6.3 + 1.9 * Math.sin(a)) * 100) / 100];
});

const WITH = {
  // The cat lies on the mat, its tail and head going as cats' do.
  cat: () => [{
    id: 'cat', model: need('realcat'), position: at(MAT.x, 0.02, MAT.z), rotation: '0 -40 0', scale: '1.5 1.5 1.5',
    clip: 'Take 001', clipSpeed: 0.8, arrive: 'fade', sound: 'cat.mp3', contact: false,
  }],
  // A dog runs across the courtyard from the left, right in front of the child, and away to the right.
  dog: () => [actor('dog', 'realdog', 1.0, {
    path: [
      { t: 0, at: [-5.0, 0, -3.6] },
      { t: 1.2, at: [-3.2, 0, -3.1] },
      { t: 3.6, at: [1.2, 0, -2.7] },
      { t: 5.2, at: [3.3, 0, -3.6] },
      { t: 5.6, at: [3.6, 0, -3.9], yaw: -60, stop: true },
      { t: 30, at: [3.6, 0, -3.9], yaw: -60, stop: true },
    ],
    moves: { run: { clip: 'Animation', speed: 2.0 }, stand: { clip: 'Animation', from: 0, to: 0 } },
    play: [{ t: 0, move: 'run' }, { t: 5.4, move: 'stand', fade: 0.3 }],
    calls: 6.0,
  }, { sound: 'dog.mp3' })],
  // A diamond kite high over the courtyard, rocking in the wind on its string.
  kite: () => [{
    id: 'kite', model: need('realdiamondkite'), position: at(...KITE), scale: '3.2 3.2 3.2', contact: false, castShadow: false,
    perform: tidy({
      path: [0, 1.6, 3.2, 4.8, 6.4, 8.0, 9.6, 11.2, 12.8, 14.4].map((t, i) => ({
        t, at: [KITE[0] + (i % 2 ? 0.35 : -0.35), KITE[1] + (i % 3 === 1 ? 0.25 : 0), KITE[2]], yaw: 0, roll: i % 2 ? 14 : -12, pitch: -10,
      })),
    }),
  }],
  bag: () => [{
    id: 'bag', model: need('schoolbag'), position: at(BENCH.x + 0.1, BENCH.seat, BENCH.z + 0.05), rotation: '0 10 0', scale: '1.3 1.3 1.3', arrive: 'pop', contact: false,
  }],
  // The crow sits on the bench's back, looks about, caws, and flies up and away over the book stall.
  crow: () => [actor('crow', 'realcrow', 2.3, {
    path: [
      { t: 0, at: PERCH, yaw: 30, stop: true },
      { t: 2.6, at: PERCH, yaw: 30, stop: true },
      // Up, and round and round over the book stall on the left: in view for as long as the voice speaks (it used to fly off and leave
      // the courtyard empty), and never behind the cards in the middle.
      { t: 3.2, at: [PERCH[0] - 0.3, PERCH[1] + 0.6, PERCH[2] - 0.3] },
      ...ROUND.map(([x, z], i) => ({ t: 4.2 + i * 0.75, at: [x, 2.7 + 0.3 * Math.sin((i * Math.PI) / 4), z] })),
    ],
    loop: [4.2, 4.2 + (ROUND.length - 1) * 0.75],
    moves: {
      fly: { clip: 'root|TakeOff', from: 7.44, to: 8.31, speed: 1.7 },
      look: { clip: 'root|TakeOff', from: 0.2, to: 4.2, speed: 0.9 },
      caw: { clip: 'root|TakeOff', from: 4.55, to: 6.1, speed: 0.95, once: true },
    },
    play: [{ t: 0, move: 'look' }, { t: 1.0, move: 'caw' }, { t: 3.0, move: 'fly', fade: 0.15 }],
    bank: 0.4,
  })],
};

const BUDGET = {
  distinctProps: 16,
  maxTriangles: 140000,
  why:
    'A book fair in a school courtyard is known by its things: book stalls, racks and a table of books, banners, flags, the school and its wall, a bench, trees and the town over the walls. ' +
    'Not in the checker\'s sum, because they are built and not placed: the children (about 6,000 triangles each; a page shows one to four), the ball, the stalls, the racks and the buildings.',
};

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];
for (const each of STEPS) {
  const key = each.act[0].toUpperCase() + each.act.slice(1);
  const things = [
    ...wordSign(font, key, SPOT.middle, each.word, each.act === 'hello' || each.act === 'bye' ? undefined : each.line, each.hindi, each.ink ?? INK.word),
    ...(each.with ? WITH[each.with]() : []),
  ];
  objects.push(...things);
  step(each.say, each.length, { show: things.map((thing) => thing.id) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Sight words, at a book fair in a school courtyard (app/stages/kitabmela.json). "Hello kids!": a girl and a boy wave. ' +
    'Then ten sight words, each in a sentence that happens as it is said: THE (the boy kicks the red ball), IS (a cat lying on the mat; the girl points), A (a dog runs across the courtyard), ' +
    'I (the girl jumps for joy), SEE (a kite high over the courtyard; the boy points up), CAN (two children clap), GO (two children walk off to the school gate with their bags), ' +
    'MY (a bag on the bench; the girl points), WE (four children wave), IT (the crow on the bench caws and flies away); and the ten words again at the end. ' +
    'Each word hangs over its scene: the word in solid red letters, the sentence on a white card, its Hindi on a yellow card. The hi/mr/or voices say the English sentence, its meaning, and the word. ' +
    `What the children do on each step is \`wordfolk\` in app/stages/${STAGE}.json (app/src/builders/wordfolk.js). Words, layout and the place come from tools/build/sightwords.js and tools/lib/kitabmela.js: change them there.`,
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
