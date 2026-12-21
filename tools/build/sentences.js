#!/usr/bin/env node
/**
 * Lay the simple sentences lesson out in a sandstone square of a desert town.
 *
 *   node tools/build/sentences.js    writes app/stages/jaisalchowk.json
 *                                    and app/lessons/eng-ukg-simple-sentences.json
 *
 * A sentence is a few words that tell one whole thing: "The cat sits." Each
 * step reads one, and as the voice reads it the words come up over the square
 * one at a time, in solid letters: the capital letter it starts with in red,
 * the rest in blue, and a red full stop at the end. The sentence then happens
 * in front of the child: the cat sits on the ledge, a parrot flies in and
 * lands, the boy runs across the square, the girl points up at the hot sun,
 * the boy kicks the ball to the girl, a camel walks past. One step stops to
 * show the two rules: the capital letter hops ("a sentence begins with a
 * capital letter") and the full stop hops ("and ends with a full stop").
 *
 * The place (जैसलमेर का चौक) is a square of golden sandstone in a desert
 * town at midday: sandstone paving, sandstone houses with carved balconies
 * all round, a low stone ledge in front, a neem, a water trough, and the sun
 * high and hot. The children and what they do are `wordfolk`
 * (app/src/builders/wordfolk.js); the cat, the parrot and the camel are
 * lesson objects with their own parts (app/src/behaviours/perform.js).
 *
 * WHEN each word comes up is written here (`BEAT`), in seconds from the start
 * of a step, to the pace the voice reads at. Once the clips are recorded,
 * listen to one step and change BEAT, not the words.
 *
 * Words are written HERE in English and Hindi (`say`); Marathi and Odia come
 * from raw/translations/. The Hindi, Marathi and Odia voices read the English
 * sentence, then say what it means; the English words they say are in
 * tools/lib/tts/spoken-data.js. A clip is named after its step
 * (eng-ukg-simple-sentences-s03.mp3): moving a step means recording again
 * from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText, tidy } from '../lib/score.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-ukg-simple-sentences';
const STAGE = 'jaisalchowk';
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (model) => { if (!library[model]) throw new Error(`${model} is not in the library`); return model; };
const round = (v) => Number(v.toFixed(3));
const TINY = 0.0001;

/** When each word comes up: the first at `first`, then one each `gap`; the full stop after the last. */
// Measured from the recorded English clips (Whisper word times, 2026-12-19): the words fall about 0.4 s apart from the start.
const BEAT = { first: 0.1, gap: 0.38, dot: 0.3 };
/** In the rules step: when the capital hops ("capital letter"), and when the full stop does ("full stop"). */
const RULE = { capital: 2.3, dot: 4.65 };

const INK = { capital: '#cf1414', word: '#1c3f8a', title: '#6a2c91' };
/* Where the sentence hangs: over the middle of the square, high enough to clear the children. */
const SIGN = { x: 0, z: -5.0, y: 2.45, height: 0.44 };

/* Where things are. The child stands at the near edge of the square, looking across it. */
const LEDGE = { x: -1.9, z: -4.3, high: 0.62 };
const SUN = [-26, 21, -10];

/* ------------------------------------------------------ who does what -- */

const FOLK = {
  hello: [
    { who: 'girl', x: -0.55, z: -2.8, face: 8, do: 'wave' },
    { who: 'boy', x: 0.55, z: -2.9, face: -8, do: 'wave' },
  ],
  cat: [{ who: 'girl', x: -0.2, z: -2.7, face: -55, do: 'point', at: [LEDGE.x, LEDGE.high + 0.2, LEDGE.z], hand: -1, from: 2.6 }],
  rules: [
    // The girl stands clear of the ledge, so the cat on it is seen beside her and not behind her head.
    { who: 'girl', x: -0.6, z: -3.0, face: 10, do: 'stand' },
    { who: 'boy', x: 1.1, z: -3.1, face: -10, do: 'stand' },
  ],
  bird: [{ who: 'girl', x: 0.4, z: -2.7, face: 40, do: 'point', at: [2.3, 1.3, -4.6], hand: 1, from: 2.2 }],
  runs: [
    { who: 'boy', x: -3.2, z: -3.3, face: 90, do: 'walk', to: [3.4, -3.3], pace: 2.2, from: 2.4 },
    { who: 'girl', x: -1.6, z: -2.4, face: 30, do: 'clap', from: 2.6 },
  ],
  sun: [
    { who: 'girl', x: -0.5, z: -2.8, face: 30, do: 'point', at: SUN, hand: -1, from: 2.4 },
    { who: 'boy', x: 0.6, z: -2.9, face: -20, do: 'stand', at: SUN },
  ],
  ball: [
    { who: 'boy', x: -1.1, z: -3.0, face: 90, do: 'kick', from: 2.6 },
    { who: 'girl', x: 1.6, z: -3.3, face: -80, do: 'clap', from: 3.6 },
  ],
  camel: [
    // Well apart, so the camel is seen walking past between them.
    { who: 'girl', x: -1.7, z: -2.6, face: 0, do: 'stand', at: [0, 1.4, -7.2] },
    { who: 'boy', x: 1.7, z: -2.7, face: 0, do: 'stand', at: [0, 1.4, -7.2] },
  ],
  bye: [
    { who: 'girl', x: -0.55, z: -2.8, face: 8, do: 'wave' },
    { who: 'boy', x: 0.55, z: -2.9, face: -8, do: 'wave' },
  ],
};
const BALL = { from: [-0.86, -2.98], to: [1.35, -3.25], time: 1.6 };

/* ------------------------------------------------------------ the steps -- */

const SENTENCES = [
  {
    act: 'cat', words: ['The', 'cat', 'sits'], hindi: 'बिल्ली बैठी है।',
    say: { en: 'The cat sits. Read it with me: the cat sits.', hi: 'The cat sits. — बिल्ली बैठी है।' },
  },
  {
    act: 'rules', words: ['The', 'cat', 'sits'], hindi: null,
    say: {
      en: 'Look! A sentence begins with a capital letter, and it ends with a full stop.',
      hi: 'देखो! वाक्य बड़े अक्षर से शुरू होता है, और पूर्ण विराम पर ख़त्म होता है।',
    },
  },
  {
    act: 'bird', words: ['I', 'see', 'a', 'bird'], hindi: 'मुझे एक चिड़िया दिखती है।',
    say: { en: 'I see a bird. Read it with me: I see a bird.', hi: 'I see A bird. — मुझे एक चिड़िया दिखती है।' },
  },
  {
    act: 'runs', words: ['The', 'boy', 'runs'], hindi: 'लड़का दौड़ता है।',
    say: { en: 'The boy runs. Read it with me: the boy runs.', hi: 'The boy runs. — लड़का दौड़ता है।' },
  },
  {
    act: 'sun', words: ['The', 'sun', 'is', 'hot'], hindi: 'सूरज गरम है।',
    say: { en: 'The sun is hot. Read it with me: the sun is hot.', hi: 'The sun is hot. — सूरज गरम है।' },
  },
  {
    act: 'ball', words: ['We', 'play', 'ball'], hindi: 'हम गेंद खेलते हैं।',
    say: { en: 'We play ball. Read it with me: we play ball.', hi: 'We play ball. — हम गेंद खेलते हैं।' },
  },
  {
    act: 'camel', words: ['The', 'camel', 'walks'], hindi: 'ऊँट चलता है।',
    say: { en: 'The camel walks. Read it with me: the camel walks.', hi: 'The camel walks. — ऊँट चलता है।' },
  },
];

const HELLO = {
  en: 'Hello kids! A sentence is a few words that tell us one whole thing. Let us read some!',
  hi: 'नमस्ते बच्चो! कुछ शब्द मिलकर एक पूरी बात बताते हैं — उसे वाक्य कहते हैं। चलो कुछ वाक्य पढ़ें!',
};
const BYE = {
  en: 'Capital letter at the start, full stop at the end. Well done, kids!',
  hi: 'शुरू में बड़ा अक्षर, अंत में पूर्ण विराम। शाबाश बच्चो!',
};
const ACTS = ['hello', ...SENTENCES.map((s) => s.act), 'bye'];

/* ------------------------------------------------------- the place -- */

const STONE = '#d9ad66';
const TRIM = '#8a4b1f';
const FAR = { castShadow: false, contact: false };
const house = (x, z, turn, floors, width, more = {}) => ({
  build: 'building', position: at(x, 0, z), rotation: `0 ${turn} 0`, contact: false,
  params: { floors, width, depth: 7, floorHeight: 3.2, windows: Math.max(2, Math.round(width / 2.4)), veranda: false, wall: STONE, trim: TRIM, roof: '#cf9f5c', glass: '#5d6f78', ...more },
});
const props = [
  // The square: golden sandstone paving all over.
  {
    build: 'path', position: at(0, 0, -2), contact: false, castShadow: false,
    params: { length: 36, width: 36, kerb: 0, surface: 'paving', tint: '#e3bf86', repeat: 30 },
  },
  // The low stone ledge in front and to the left, where the cat sits, and one to the right where the parrot lands.
  { build: 'wall', position: at(LEDGE.x, 0, LEDGE.z), params: { length: 2.2, height: LEDGE.high, thickness: 0.45, pillarEvery: 100, gate: 0, wall: '#d2a25c', trim: '#b98745' }, contact: false },
  { build: 'wall', position: at(2.6, 0, -4.8), params: { length: 1.8, height: 0.9, thickness: 0.45, pillarEvery: 100, gate: 0, wall: '#d2a25c', trim: '#b98745' }, contact: false },
  // A neem over a stone water trough, off to the right.
  { model: need('realneem'), position: at(6.2, 0, -6.8), rotation: '0 35 0', scale: '0.9 0.9 0.9', contact: false },
  { model: need('realclaypot'), position: at(5.0, 0, -5.4), rotation: '0 40 0', contact: false },
  { model: 'realclaypot', position: at(5.4, 0, -5.2), rotation: '0 100 0', scale: '0.8 0.8 0.8', contact: false },
  { model: need('realcharpai'), position: at(-6.0, 0, -3.2), rotation: '0 70 0', contact: false },

  // Sandstone houses all round the square, two and three floors, with balconies.
  // The two in front stand apart, with a street running away between them to a low house and the fort:
  // the sentence hangs over that gap, against the sky, where its letters can be read (over a wall of the same brown they could not).
  house(-13.5, -16.5, 12, 2, 9),
  house(1.5, -25, 0, 1, 11),
  house(14, -16, -15, 2, 8),
  house(-15, -6, 80, 2, 10),
  house(15, -3, -90, 2, 10),
  // Two floors, not three: a taller house here laid its shadow over the ground at the child's feet.
  house(-14, 6, 100, 2, 9),
  house(13.5, 7, -100, 2, 9),
  house(-5, 13, 180, 2, 10),
  house(6, 13, 180, 3, 9),
  // The fort's walls up on the hill beyond, for a desert town's skyline.
  { build: 'wall', position: at(0, 0, -34), params: { length: 60, height: 7, thickness: 1.2, pillarEvery: 8, gate: 0, wall: '#c89a55', trim: '#a87b3c' }, ...FAR },

  // Strings of little flags from house to house, high over the street: the colour in a square that is otherwise all one stone.
  { build: 'flagline', position: at(0, 0, 0), ...FAR, params: { poles: false, height: 7, sag: 0.03, lines: '-9.5 -11.5, 10.5 -11.5' } },

  // The sun, high and hot, over the square to the front left.
  { build: 'sundisc', position: at(...SUN), params: { radius: 2.2, color: '#ffe066', rays: 12 }, ...FAR },

  { build: 'wordfolk', position: '0 0 0', params: { acts: ACTS.join(' '), plan: JSON.stringify({ acts: FOLK, ball: BALL }) }, contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'A square of golden sandstone in a desert town at midday (जैसलमेर का चौक): the place the simple sentences lesson is taught in. ' +
    'Sandstone paving underfoot; a low stone ledge in front to the left, another to the right; a neem with clay pots, a rope cot; sandstone houses of two and three floors all round, and a long fort wall on the skyline beyond. ' +
    'The sun stands high to the left, hot and bright, and every shadow falls to the right. ' +
    'The children and what they do on each step are `wordfolk` (app/src/builders/wordfolk.js). ' +
    'WRITTEN BY tools/build/sentences.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.36, turn: -116 },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 60 },
  sun: {
    position: '-12 12 4', color: '#fff3d6', intensity: 2.5,
    _comment: 'High to the child\'s left, where the sun disc hangs: the houses in front are lit across their faces, and the children and the ledges throw short dark shadows to the right.',
  },
  light: { sky: '#e6ecef', ground: '#b49468', intensity: 0.2 },
  fog: { color: '#e4dccb', near: 40, far: 130 },
  shadows: true,
  shadow: { extent: 16, mapSize: 3072, centre: '0.5 0 -4', contactLift: 0.02 },
  start: { position: '0 1.1 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();
const scaleOf = (height) => height / 0.714 / font.unitsPerEm;

/** How wide `text` is, and where its letters' boxes start and end, in font units. */
function measure(text) {
  const glyphs = [...text].map((c) => font.glyphs[c]);
  const pens = [];
  let pen = 0;
  for (const g of glyphs) { pens.push(pen); pen += g.advance + SPACING * font.unitsPerEm; }
  const left = pens[0] + glyphs[0].box[0];
  const right = pens.at(-1) + glyphs.at(-1).box[2];
  return { left, right, width: right - left };
}

const p = (t, where, size = 1) => ({ t: round(t), at: where, yaw: 0, size, stop: true });
const pop = (t, where) => [p(0, where, TINY), p(t, where, TINY), p(t + 0.2, where, 1.12), p(t + 0.36, where)];

/**
 * A sentence in solid letters, its words coming up one at a time: the first
 * letter (the capital) is its own piece, in red; the full stop is a red ball.
 * `rules`: every piece is there from the start, and the capital and the full
 * stop hop when the voice names them.
 */
function sentence(key, words, rules = false) {
  const h = SIGN.height;
  const s = scaleOf(h);
  const space = 0.7 * h;
  const dot = 0.2 * h;
  // The pieces in order: capital, rest of the first word, the other words, the dot.
  const pieces = [{ text: words[0][0], ink: INK.capital, word: 0 }];
  if (words[0].length > 1) pieces.push({ text: words[0].slice(1), ink: INK.word, word: 0, joined: true });
  words.slice(1).forEach((w, i) => pieces.push({ text: w, ink: INK.word, word: i + 1 }));
  for (const piece of pieces) piece.width = measure(piece.text).width * s;
  const gapOf = (piece) => (piece.joined ? SPACING * h / 0.714 : space);
  const total = pieces.reduce((sum, piece, i) => sum + piece.width + (i ? gapOf(piece) : 0), 0) + space * 0.35 + dot * 2;
  let left = SIGN.x - total / 2;
  const things = pieces.map((piece, i) => {
    if (i) left += gapOf(piece);
    const middle = round(left + piece.width / 2);
    left += piece.width;
    const where = [middle, SIGN.y, SIGN.z];
    const t = BEAT.first + piece.word * BEAT.gap;
    let path = pop(t, where);
    if (rules) {
      path = [p(0, where)];
      if (i === 0) {
        const up = [middle, round(SIGN.y + 0.12), SIGN.z];
        path.push(p(RULE.capital, where), p(RULE.capital + 0.2, up, 1.3), p(RULE.capital + 0.5, where), p(RULE.capital + 0.7, up, 1.3), p(RULE.capital + 1.0, where));
      }
    }
    return {
      id: `${key}_${i}`, build: 'letter3d', contact: false, castShadow: false, position: at(...where),
      params: { char: piece.text, height: h, depth: 0.12, drop: 0, color: piece.ink, float: false, shadow: false, spacing: SPACING },
      perform: { path },
    };
  });
  // The full stop: a red ball sitting on the line just after the last word.
  const where = [round(left + space * 0.35 + dot), SIGN.y, SIGN.z];
  const t = BEAT.first + (words.length - 1) * BEAT.gap + BEAT.dot;
  let path = pop(t, where);
  if (rules) {
    const up = [where[0], round(SIGN.y + 0.12), SIGN.z];
    path = [p(0, where), p(RULE.dot, where), p(RULE.dot + 0.2, up, 1.6), p(RULE.dot + 0.5, where), p(RULE.dot + 0.7, up, 1.6), p(RULE.dot + 1.0, where)];
  }
  things.push({
    id: `${key}_dot`, build: 'solidshape', contact: false, castShadow: false, position: at(...where),
    params: { kind: 'sphere', size: round(dot * 2), color: INK.capital }, perform: { path },
  });
  return things;
}

/** A card under the sentence: the Hindi on yellow, or (in the rules step) a label on white. */
const card = (id, char, x, y, color = '#fff3b0', perform) => ({
  id, build: 'glyph', contact: false, castShadow: false, params: { char, height: 0.32, card: color, ...(color === '#ffffff' ? { ink: '#22303c' } : {}) },
  position: at(x, y, SIGN.z), ...(perform ? { perform } : { arrive: 'pop' }),
});

/** A title in solid letters, with its Hindi card: for hello and bye. */
function title(key) {
  const h = 0.56;
  const m = measure('SENTENCES');
  const word = {
    id: `${key}Word`, build: 'letter3d', contact: false, castShadow: false,
    params: { char: 'SENTENCES', height: Math.min(h, round(3.6 / (m.width * scaleOf(1)))), depth: 0.15, drop: 3, color: INK.title, float: true, shadow: false, spacing: SPACING },
    position: at(SIGN.x, SIGN.y, SIGN.z),
  };
  return [word, card(`${key}Hindi`, 'वाक्य', SIGN.x, SIGN.y - 0.45)];
}

/** An animal with a part to play: `long` metres at its longest. */
function actor(id, model, long, score, more = {}) {
  const size = library[need(model)];
  const k = round(long / Math.max(size.width, size.height, size.depth));
  return { id, model, position: at(...score.path[0].at), scale: `${k} ${k} ${k}`, contact: false, perform: tidy(score), ...more };
}

const WITH = {
  // A cat sitting on the ledge, washing and looking about.
  cat: () => [{
    id: 'cat', model: need('realcat'), position: at(LEDGE.x + 0.2, LEDGE.high, LEDGE.z), rotation: '0 30 0', scale: '1.6 1.6 1.6',
    arrive: 'pop', clip: 'Take 001', clipSpeed: 0.8, contact: false, sound: 'cat.mp3',
  }],
  // The rules step: the same sentence, the cat still on the ledge.
  rules: () => [{
    id: 'catRules', model: 'realcat', position: at(LEDGE.x + 0.2, LEDGE.high, LEDGE.z), rotation: '0 30 0', scale: '1.6 1.6 1.6',
    clip: 'Take 001', clipSpeed: 0.8, contact: false,
  }],
  // A parrot flies in from the left over the square and lands on the ledge to the right.
  bird: () => [actor('parrot', 'realparrot', 0.8, {
    path: [
      { t: 0, at: [-5.5, 4.2, -7.5] },
      { t: 2.0, at: [-5.5, 4.2, -7.5] },
      { t: 4.4, at: [1.0, 2.4, -5.6] },
      { t: 5.6, at: [2.45, 0.92, -4.8], yaw: -30, stop: true },
      { t: 40, at: [2.45, 0.92, -4.8], yaw: -30, stop: true },
    ],
    moves: { land: { clip: 'Land', once: true } },
    play: [{ t: 0, move: 'land' }],
    bank: 0.4,
    calls: 6.4,
  }, { sound: 'parrot.mp3' })],
  // The camel walks slowly across the square, left to right, behind the children.
  camel: () => [actor('camel', 'realcamel', 3.0, {
    path: [
      { t: 0, at: [-8.5, 0, -7.2], yaw: 90 },
      { t: 2.2, at: [-6.6, 0, -7.2], yaw: 90 },
      { t: 14, at: [6.6, 0, -7.2], yaw: 90 },
      { t: 40, at: [30, 0, -7.2], yaw: 90 },
    ],
    moves: { walk: { clip: 'Armature|WalkCycle', speed: 0.9 } },
    play: [{ t: 0, move: 'walk' }],
  })],
};

const BUDGET = {
  distinctProps: 10,
  triangles: 200000,
  drawCalls: 140,
  why:
    'A town square is known by its houses: ten sandstone houses all round, built and not placed, so not in the checker\'s sum. ' +
    'The checker adds up every step\'s things at once (the cat, the parrot and the camel are never on screen together), and twice for the sun\'s shadows. ' +
    'Each sentence is a few solid words and a ball, a handful of draw calls a step.',
};

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add } = stepsFor(LESSON, tables, old);
const objects = [];

const hello = title('hello');
objects.push(...hello);
add(HELLO, 9000, { show: hello.map((o) => o.id) });

for (const each of SENTENCES) {
  const key = `say${each.act[0].toUpperCase()}${each.act.slice(1)}`;
  const rules = each.act === 'rules';
  const things = [...sentence(key, each.words, rules), ...(WITH[each.act]?.() ?? [])];
  if (rules) {
    // Two labels, each coming up as the voice names it: under the capital on the left, under the full stop on the right.
    const first = things[0], last = things.find((o) => o.id.endsWith('_dot'));
    const xFirst = Number(first.position.split(' ')[0]), xLast = Number(last.position.split(' ')[0]);
    const lowY = SIGN.y - 0.45;
    things.push(card(`${key}Capital`, 'Capital letter (बड़ा अक्षर)', round(xFirst - 0.2), lowY, '#ffffff', { path: pop(RULE.capital, [round(xFirst - 0.2), lowY, SIGN.z]) }));
    things.push(card(`${key}Dot`, 'Full stop (पूर्ण विराम)', round(xLast + 0.1), round(lowY - 0.42), '#ffffff', { path: pop(RULE.dot, [round(xLast + 0.1), round(lowY - 0.42), SIGN.z]) }));
  } else {
    things.push(card(`${key}Hindi`, each.hindi, SIGN.x, SIGN.y - 0.45));
  }
  objects.push(...things);
  add(each.say, rules ? 10000 : each.act === 'camel' ? 12000 : 9500, { show: things.map((o) => o.id) });
}

const bye = title('bye');
objects.push(...bye);
add(BYE, 8000, { show: bye.map((o) => o.id) });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'UKG English "Simple sentences", in a sandstone square of a desert town (app/stages/jaisalchowk.json). "Hello kids!": a girl and a boy wave under SENTENCES. ' +
    'Then six short sentences, one a step. As the voice reads each, its words come up one at a time in solid letters over the square: the capital it starts with in red, the rest in blue, a red ball for the full stop; ' +
    'its Hindi on a yellow card. Then it happens: the cat sits on the ledge; a parrot flies in and lands ("I see a bird."); the boy runs across the square; the girl points up at the hot sun; the boy kicks the ball to the girl ("We play ball."); a camel walks past. ' +
    'After the first sentence one step shows the rules: the capital hops as the voice says "capital letter", the full stop as it says "full stop", each with a label. ' +
    `When each word comes up is \`BEAT\` (and \`RULE\`) in tools/build/sentences.js, to the pace of the voice: change it there. What the children do on each step is \`wordfolk\` in app/stages/${STAGE}.json.`,
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
