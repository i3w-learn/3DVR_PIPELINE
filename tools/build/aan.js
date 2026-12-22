#!/usr/bin/env node
/**
 * Lay the "A and An" lesson out at the book fair in a school courtyard.
 *
 *   node tools/build/aan.js    writes app/stages/kitabmelaan.json
 *                              and app/lessons/eng-ukg-a-an.json
 *
 * We say AN before a word that begins with a vowel (A, E, I, O, U) and A
 * before the others. The lesson sets the rule out once, then shows eight
 * things in turn, four of each, taking turns: AN apple, A ball, AN egg, A cat,
 * AN umbrella, A dog, AN owl, A kite. Each thing comes as it is named: the
 * apple, the ball and the egg pop up on the low table in front of the child,
 * the cat lies on the mat, the umbrella opens up beside the table, a dog
 * walks up, an owl flies in to the bench, and a kite rocks high in the sky.
 *
 * The place is the book fair of the sight words lesson (tools/lib/kitabmela.js),
 * with a low table set out in front. The children and what they do are
 * `wordfolk` (app/src/builders/wordfolk.js). Over each thing hangs A or AN in
 * solid letters (AN orange, A blue), the words on a white card ("an apple")
 * and the Hindi on a yellow card.
 *
 * The Hindi, Marathi and Odia voices say the English words ("An apple"), the
 * meaning, and the rule in their own language; the English words they say
 * are in tools/lib/tts/spoken-data.js. A small "a" in those lines would be
 * read as the sound in "apple", so the article is always written "A" or "An".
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

const LESSON = 'eng-ukg-a-an';
const STAGE = 'kitabmelaan';
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (model) => { if (!library[model]) throw new Error(`${model} is not in the library`); return model; };

const INK = { title: '#6a2c91', an: '#e8590c', a: '#1c64c4' };
const { mat: MAT, table: TABLE } = PLACE;
const SPOT = { middle: { x: 0, z: -4.7 } };
const KITE = [3.2, 6.6, -12];
const UMBRELLA = { x: -1.55, z: -2.75 };
const ON_TABLE = [TABLE.x, TABLE.top, TABLE.z - 0.1];
/** Where the dog stops and barks: out in the open, to the left of the table and in front of it (behind the chairs it was half hidden). */
const DOG = [-1.35, 0, -2.45];
const DOG_STOPS = [DOG[0], 0.3, DOG[2]];

/* ------------------------------------------------------ who does what -- */

const pointAt = (who, x, z, face, there, from = 1.0) => [{ who, x, z, face, do: 'point', at: there, from }];
const FOLK = {
  hello: [
    { who: 'girl', x: -0.95, z: -2.3, face: 15, do: 'wave' },
    { who: 'boy', x: 0.95, z: -2.35, face: -15, do: 'wave' },
  ],
  rule: [
    { who: 'girl', x: -0.95, z: -2.3, face: 15, do: 'stand' },
    { who: 'boy', x: 0.95, z: -2.35, face: -15, do: 'stand' },
  ],
  apple: pointAt('girl', -0.95, -2.4, 70, [ON_TABLE[0], ON_TABLE[1] + 0.12, ON_TABLE[2]]),
  ball: pointAt('boy', 0.95, -2.45, -70, [ON_TABLE[0], ON_TABLE[1] + 0.15, ON_TABLE[2]]),
  egg: pointAt('girl', -0.95, -2.4, 70, [ON_TABLE[0], ON_TABLE[1] + 0.1, ON_TABLE[2]]),
  cat: pointAt('boy', 0.7, -2.4, 120, [MAT.x, 0.2, MAT.z]),
  umbrella: [{ who: 'girl', x: UMBRELLA.x + 0.15, z: UMBRELLA.z + 0.25, face: 10, do: 'happy', from: 1.4 }],
  dog: [{ who: 'boy', x: 0.9, z: -2.4, face: -60, do: 'stand', at: DOG_STOPS }],
  owl: pointAt('girl', -0.95, -2.4, 70, [ON_TABLE[0], ON_TABLE[1] + 0.35, ON_TABLE[2]], 3.6),
  kite: pointAt('boy', 0.7, -2.6, 165, KITE, 1.4),
  bye: [
    { who: 'girl2', x: -1.6, z: -2.4, face: 20, do: 'wave' },
    { who: 'girl', x: -0.8, z: -2.2, face: 8, do: 'wave' },
    { who: 'boy', x: 0.8, z: -2.25, face: -8, do: 'wave' },
    { who: 'boy2', x: 1.6, z: -2.45, face: -20, do: 'wave' },
  ],
};

/* ------------------------------------------------------------ the steps -- */

/**
 * One thing's step: A or AN over it, the words on the white card, the Hindi
 * on the yellow one. `first` is the letter the thing's name begins with.
 */
function thing(act, article, name, first, hindi, mean, length, more = {}) {
  const An = article === 'AN' ? 'An' : 'A';
  const Name = name[0].toUpperCase() + name.slice(1);
  return {
    act, word: article, line: `${An.toLowerCase()} ${name}`, hindi, ink: article === 'AN' ? INK.an : INK.a, length, with: act, ...more,
    say: {
      en: `${An} ${name}. ${Name} begins with ${first}, so we say ${article}.`,
      hi: `${An} ${name} — ${mean}। ${Name}, ${first} से शुरू होता है, इसलिए हम ${article} कहते हैं।`,
    },
  };
}

const STEPS = [
  {
    act: 'hello', word: 'A AND AN', hindi: 'ए और ऐन', ink: INK.title, length: 9000,
    say: {
      en: 'Hello kids! Before a naming word we say A or AN. Let\'s learn when!',
      hi: 'नमस्ते बच्चो! संज्ञा शब्द से पहले हम A या AN कहते हैं। चलो सीखें, कब!',
    },
  },
  {
    act: 'rule', word: 'A E I O U', line: 'an before a, e, i, o, u', hindi: 'इनसे पहले AN', ink: INK.an, length: 10000,
    say: {
      en: 'When a word begins with A, E, I, O or U, we say AN. With the other letters, we say A.',
      hi: 'जब कोई शब्द A, E, I, O या U से शुरू होता है, तो हम AN कहते हैं। बाकी अक्षरों के साथ हम A कहते हैं।',
    },
  },
  thing('apple', 'AN', 'apple', 'A', 'एक सेब', 'एक सेब', 9000),
  thing('ball', 'A', 'ball', 'B', 'एक गेंद', 'एक गेंद', 9000),
  thing('egg', 'AN', 'egg', 'E', 'एक अंडा', 'एक अंडा', 9000),
  thing('cat', 'A', 'cat', 'C', 'एक बिल्ली', 'एक बिल्ली', 9000),
  thing('umbrella', 'AN', 'umbrella', 'U', 'एक छाता', 'एक छाता', 9500),
  thing('dog', 'A', 'dog', 'D', 'एक कुत्ता', 'एक कुत्ता', 9000),
  thing('owl', 'AN', 'owl', 'O', 'एक उल्लू', 'एक उल्लू', 9500),
  thing('kite', 'A', 'kite', 'K', 'एक पतंग', 'एक पतंग', 9000),
  {
    act: 'bye', word: 'A AND AN', hindi: 'ए और ऐन', ink: INK.title, length: 13000,
    say: {
      en: 'A ball, a cat, a dog, a kite. An apple, an egg, an umbrella, an owl. Well done, kids!',
      hi: 'A ball, A cat, A dog, A kite. An apple, An egg, An umbrella, An owl. शाबाश बच्चो!',
    },
  },
];
const ACTS = STEPS.map((step) => step.act);

/* ------------------------------------------------------- the place -- */

const folk = { acts: ACTS.join(' '), plan: JSON.stringify({ acts: FOLK }) };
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
const props = kitabmelaProps(need, folk, { table: true }).map(clearSky);
const stage = kitabmelaStage(
  STAGE, props,
  'The book fair in a town school\'s courtyard (किताब मेला), as in the sight words lesson, with a low table set out in front of the child: the place the "A and An" lesson is taught in. ' +
  'Ahead the compound wall with its gate, BOOK FAIR banners and a line of flags, and the low school behind it; book stalls, racks and a table of books left and right, a bench, a jute mat, trees and the town over the walls. ' +
  'The children and what they do on each step are `wordfolk` (app/src/builders/wordfolk.js). ' +
  'WRITTEN BY tools/build/aan.js (the place itself is tools/lib/kitabmela.js): change it there, not here.',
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
/** A thing on the table, `size` times life so it reads from the child's place, turning slowly. */
const onTable = (id, model, size, more = {}) => ({
  id, model: need(model), position: at(...ON_TABLE), rotation: '0 0 0', scale: at(size, size, size), contact: false, arrive: 'pop',
  turn: { period: 9, swing: 40 }, ...more,
});

const WITH = {
  apple: () => [onTable('apple', 'realapple', 4.2)],
  ball: () => [onTable('ball', 'realredball', 1.5)],
  egg: () => [onTable('egg', 'realegg', 5.2)],
  cat: () => [{
    id: 'cat', model: need('realcat'), position: at(MAT.x, 0.02, MAT.z), rotation: '0 -40 0', scale: '1.5 1.5 1.5',
    clip: 'Take 001', clipSpeed: 0.8, arrive: 'fade', sound: 'cat.mp3', contact: false,
  }],
  umbrella: () => [{
    id: 'umbrella', model: need('realumbrella'), position: at(UMBRELLA.x, 0, UMBRELLA.z), rotation: '0 25 0', scale: '0.85 0.85 0.85', contact: false, arrive: 'pop',
  }],
  // A dog walks up from the left, between the bench and the table, stops, and barks.
  dog: () => [actor('dog', 'realdog', 1.0, {
    path: [
      { t: 0, at: [-4.8, 0, -5.2] },
      { t: 3.4, at: [DOG[0] - 0.4, 0, DOG[2] - 0.3] },
      { t: 4.0, at: DOG, yaw: 70, stop: true },
      { t: 30, at: DOG, yaw: 70, stop: true },
    ],
    moves: { walk: { clip: 'Animation', speed: 1.3 }, stand: { clip: 'Animation', from: 0, to: 0 } },
    play: [{ t: 0, move: 'walk' }, { t: 3.8, move: 'stand', fade: 0.3 }],
    calls: 5.2,
  }, { sound: 'dog.mp3' })],
  // The owl flies in from the right and lands on the table in front of the child. (On the bench's back it was a small dark shape
  // against the dark book stall, with the girl standing in front of it.)
  owl: () => [{
    id: 'owl', model: need('realowl'), position: at(...ON_TABLE), rotation: '0 0 0', scale: '1.4 1.4 1.4', contact: false,
    arrive: { how: 'fly', side: 1, from: 7, duration: 3.2 }, sound: 'owl.mp3',
  }],
  kite: () => [{
    id: 'kite', model: need('realdiamondkite'), position: at(...KITE), scale: '3.2 3.2 3.2', contact: false, castShadow: false,
    perform: tidy({
      path: [0, 1.6, 3.2, 4.8, 6.4, 8.0, 9.6, 11.2, 12.8, 14.4].map((t, i) => ({
        t, at: [KITE[0] + (i % 2 ? 0.35 : -0.35), KITE[1] + (i % 3 === 1 ? 0.25 : 0), KITE[2]], yaw: 0, roll: i % 2 ? 14 : -12, pitch: -10,
      })),
    }),
  }],
};

const BUDGET = {
  distinctProps: 17,
  maxTriangles: 140000,
  why:
    'A book fair in a school courtyard is known by its things: book stalls, racks and a table of books, banners, flags, the school and its wall, a bench, trees, the town over the walls, and the low table the lesson\'s things are set on. ' +
    'Not in the checker\'s sum, because they are built and not placed: the children (about 6,000 triangles each; a page shows one to four), the stalls, the racks and the buildings.',
};

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];
for (const each of STEPS) {
  const key = each.act[0].toUpperCase() + each.act.slice(1);
  const things = [
    ...wordSign(font, key, SPOT.middle, each.word, each.line, each.hindi, each.ink),
    ...(each.with ? WITH[each.with]() : []),
  ];
  objects.push(...things);
  step(each.say, each.length, { show: things.map((one) => one.id) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    '"A and An", at the book fair in a school courtyard (app/stages/kitabmelaan.json), with a low table set out in front of the child. "Hello kids!": a girl and a boy wave. ' +
    'The rule once (AN before a word that begins with A, E, I, O or U), then eight things taking turns: AN apple, A ball, AN egg (each pops up on the table, turning), A cat (lying on the mat), ' +
    'AN umbrella (pops up open beside the table; the girl jumps under it), A dog (walks up and barks), AN owl (flies in to the table), A kite (rocking high in the sky). ' +
    'Over each thing: A or AN in solid letters (AN orange, A blue), the words on a white card, the Hindi on a yellow card. The hi/mr/or voices say the English words, the meaning and the rule. ' +
    `What the children do on each step is \`wordfolk\` in app/stages/${STAGE}.json (app/src/builders/wordfolk.js). Words, layout and the place come from tools/build/aan.js and tools/lib/kitabmela.js: change them there.`,
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
