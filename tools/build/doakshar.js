#!/usr/bin/env node
/**
 * Lay the Hindi "words of two letters" lesson out: two letters meet and make a word.
 *
 *   node tools/build/doakshar.js     rewrites app/stages/aksharmanch.json
 *                                    and app/lessons/hin-ukg-do-akshar.json
 *
 * A plain warm page, and on it one low long stage, round at its ends. A word
 * is two steps:
 *
 *   "Look: न, ल."                    the two letters come down one after the
 *                                    other as they are named and stand on the
 *                                    stage, big and well apart, each in its
 *                                    own colour
 *   "Together they make नल — tap."   the same two slide to each other until
 *                                    their top lines meet and are one line,
 *                                    and click: a shine runs along that line
 *                                    and stars fly from where they met. The
 *                                    word goes up, and the thing it names
 *                                    comes up on the stage under it
 *
 * and the thing does what such a thing does: a hand turns the tap and it
 * fills a bucket, fruit drops into the bowl, the lamps of the house come on,
 * a jug pours water into a glass, a straw lands in the juice, the bus drives.
 * "Hello kids!" first: two blank letters with faces come down on the stage,
 * the number 2 pops up over them, and they slide together and are one, as
 * every word after them will.
 *
 * The last word is बस, and its step is the goodbye too: the six words come
 * back small, in a row, and the bus drives along under them from the first
 * to its own.
 *
 * ## What it was, and why it changed
 *
 * It was on the letter beach, with the two longer lessons (akshar.js): the
 * letters hung at the top of the picture between two palms, six metres off,
 * and the thing lay small on the sand in a yellow hoop with a slip of paper
 * over it; the tap lay on its side. The eye went to the palms and the sea.
 * Here there is nothing but the letters, the stage and the one thing, and
 * they fill the middle of the picture.
 *
 * Then, for a while, a joined word had a golden bar laid along its top in
 * place of the letters' own top lines. A learner saw new shapes hanging from
 * a plank. Now nothing is laid over a word: each letter keeps its own top
 * line in its own colour, and the two lines meet, as they do when the word is
 * written (the words of three letters, teenakshar.js, do the same).
 *
 * ## Colours
 *
 * A letter keeps one colour wherever it is met: ल is blue in नल, in फल and
 * in जल, so the child knows it again.
 *
 * All the moving is app/src/builders/aksharmel.js; this file says where
 * everything is and when, and hands it the plan.
 *
 * The lesson's words are written HERE, in English and Hindi; Marathi and
 * Odia come from raw/translations/. A clip is named after its step
 * (hin-ukg-do-akshar-s03.mp3), so the sentences and their order are the ones
 * that were recorded.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'hin-ukg-do-akshar';
const STAGE = 'aksharmanch';

const round = (v, places = 3) => Number(v.toFixed(places));

/* ------------------------------------------------------------- layout -- */

/** Where the child's eyes are. */
const EYE = { x: 0, y: 1.25, z: 0 };

/** The one colour of the page. */
const PAGE = '#ffeccd';

/**
 * The stage: low and long, round at its ends, its middle 2.6 m in front of
 * the child. `wide` and `deep` are half its width and half its depth. It is
 * wide because the two letters of a word stand on it side by side, and its
 * top is as low as it can be with its front edge still over the caption bar
 * of the teacher's flat screen: everything on it is in view from its foot up,
 * and there is the most room over it.
 */
const MANCH = { z: -2.6, top: 0.42, wide: 1.78, deep: 0.88, colours: { top: '#ffd28a', side: '#eda85c', rim: '#fff6e2', band: '#e8613c' } };

/**
 * The letters. Apart, they stand on the stage, 1.2 m tall. Joined, the word
 * goes up to make room for its thing and is drawn smaller; the top of it is
 * then 25 degrees above the child's eyes, which is as far up as a child looks
 * without tipping the head back. `lift` keeps the round of a letter's foot
 * out of the stage.
 */
const LOOK = { tall: 1.2, gap: 0.4, lift: 0.035 };
const WORD = { tall: 0.62, foot: 1.84 };
/** The highest a thing on the stage may reach: clear page between it and the word over it. */
const ROOM = WORD.foot - 0.12;
/** How thick a letter is, as a share of its height: shallow, a tile and not a block. */
const DEEP = 0.11;
/** Font units from a letter's foot to the top of its top line (Noto Sans Devanagari). */
const TOP = 622;

/** One colour to a letter, wherever it is met. */
const INK = { न: '#d4321c', ल: '#1c56c4', फ: '#1c8a3a', घ: '#7a30ac', र: '#e86a00', ज: '#00868e', स: '#cc1f6a', ब: '#93441a' };

/**
 * When things happen, in seconds from the start of the step. The clips were
 * measured: in every language the two letters are named between about 1.2 s
 * and 1.9 s of a "look" step; in a "together" step the word is said at about
 * 1.4 s to 1.8 s and what it means between 2.1 s and 3.3 s.
 */
const TIMES = {
  /** look: the first letter begins to come down, and how long after it the next. */
  first: 0.8, beat: 0.6,
  /** look: each hops and swells again in turn, for the class to say it. */
  again: 3.1, pause: 1.0,
  /** join: the slide, the going up, when the thing comes up, and when the word swells once more. */
  slide: [0.3, 1.3], rise: [1.5, 2.1], thing: 2.1, say: 5.0,
};

/**
 * "Hello kids!": two blank letters with faces. `lands` is when each is down,
 * `join` the slide that makes them one, `hops` their two jumps for joy after.
 * The number comes up over them when the second is down.
 */
const HELLO_SHOW = { size: 0.66, line: 1.18, gap: 0.5, lands: [1.75, 2.35], join: [4.3, 5.1], hops: [5.9, 6.7] };
const NUMBER = { tall: 0.44, foot: 1.44, at: 2.8, hops: [5.3, 5.9, 6.7] };

/**
 * The goodbye, in the last word's step: from `from` the six words go small
 * (`tall` a letter, its foot at `foot`, `gap` of clear page between one word
 * and the next) and into a row, one every `beat`; the bus goes small too (`bus` times as drawn) and to
 * the left end of the road, and over `drive` it runs along under the words,
 * its middle from `run[0]` to `run[1]`. `say` is when the last word swells to
 * be said again: sooner than the others', to leave the goodbye its time.
 */
const RECAP = { from: 4.7, tidy: 0.6, beat: 0.09, tall: 0.22, foot: 1.3, gap: 0.17, drive: [5.7, 7.35], run: [-1.15, 1.15], bus: 0.85, say: 3.7 };

/** The bus: how many times as big as drawn while it is the picture, how far its nose is turned to the child (radians), and the road it is on: how long, how wide. */
const BUS = { size: 1.9, turn: 0.1, road: [3.05, 1.0] };

/** How much bigger than drawn the bowl is shown; the fruit in it are set out for a bowl of the drawn size. */
const BOWL = 2;

/**
 * The words, as they were recorded. `thing` is the picture aksharmel.js
 * draws, and `size` how much bigger than drawn it is shown on the stage (the
 * bus sets its own size: see BUS). Each is as big as the room under the word
 * lets it be. The tall, thin ones stand `front` metres nearer the child than
 * the word is: they are bigger to the eye for it, and the word is as clear of
 * them as it was.
 */
const HELLO = { en: 'Hello kids! Let us make small words with two letters.', hi: 'नमस्ते बच्चो! चलो, दो अक्षरों से छोटे शब्द बनाएँ।' };
const WORDS = [
  { word: 'नल', look: { en: 'Look: न, ल.', hi: 'देखो — न और ल।' }, together: { en: 'Together they make नल — tap.', hi: 'मिलकर बनता है — नल। नल का मतलब tap।' }, thing: 'tap', size: 1.13, front: 0.45 },
  { word: 'फल', look: { en: 'Look: फ, ल.', hi: 'देखो — फ और ल।' }, together: { en: 'Together they make फल — fruit.', hi: 'मिलकर बनता है — फल। फल का मतलब fruit।' }, thing: 'fruit', size: BOWL },
  { word: 'घर', look: { en: 'Look: घ, र.', hi: 'देखो — घ और र।' }, together: { en: 'Together they make घर — house.', hi: 'मिलकर बनता है — घर। घर का मतलब house।' }, thing: 'house', size: 1.25 },
  { word: 'जल', look: { en: 'Look: ज, ल.', hi: 'देखो — ज और ल।' }, together: { en: 'Together they make जल — water.', hi: 'मिलकर बनता है — जल। जल का मतलब water।' }, thing: 'water', size: 1.12, front: 0.45 },
  { word: 'रस', look: { en: 'Look: र, स.', hi: 'देखो — र और स।' }, together: { en: 'Together they make रस — juice.', hi: 'मिलकर बनता है — रस। रस का मतलब juice।' }, thing: 'juice', size: 1.56, front: 0.2 },
  { word: 'बस', look: { en: 'Look: ब, स.', hi: 'देखो — ब और स।' }, together: { en: 'Together they make बस — a bus.', hi: 'मिलकर बनता है — बस। बस का मतलब a bus।' }, thing: 'bus', size: 1 },
];

/** How long each kind of step is on show, in milliseconds; a step is never shorter than it was. */
const LENGTH = { hello: 8500, look: 6000, together: 8000 };

/**
 * The fruit in the bowl: the lesson's own models, dropped in one after
 * another by aksharmel.js. `at` is from the middle of the stage's top, `turn`
 * in degrees, `wait` the seconds after the bowl has come.
 */
const FRUIT = [
  { id: 'banana', model: 'realbanana', at: [0.02, 0.19, -0.2], turn: [0, 15, 0], scale: 2.9, wait: 0.25 },
  { id: 'mango', model: 'realmango', at: [-0.2, 0.15, 0.03], turn: [0, 20, 0], scale: 3.3, wait: 0.45 },
  { id: 'apple', model: 'realapple', at: [0.2, 0.15, 0.03], turn: [0, -30, 0], scale: 3.9, wait: 0.65 },
  { id: 'orange', model: 'realorange', at: [0.0, 0.13, 0.21], turn: [0, 0, 0], scale: 3.3, wait: 0.85 },
  { id: 'pomegranate', model: 'realpomegranate', at: [0.02, 0.33, -0.02], turn: [0, 0, 0], scale: 3.1, wait: 1.05 },
];

/* ------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the Hindi words of two letters are made on: one warm cream all round, overhead and underfoot, and nothing in it. ' +
    'The lesson stands one low long stage in front of the child; the letters stand and meet on it, and the thing the word names comes up on it. ' +
    'Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/doakshar.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.35, _comment: 'Low: it is kept only for the shine on the letters, and a bright sky washes their colour out.' },
  sun: {
    position: '-5.5 7.5 6', color: '#fff4e2', intensity: 1.2,
    _comment: 'To the child\'s left, in front of the letters and above them: their faces are in the light, and what stands on the stage throws its shadow to the right and back across the top of the stage.',
  },
  light: { sky: '#fffaf0', ground: '#f6dcb6', intensity: 0.62 },
  shadows: true,
  shadow: { extent: 5, mapSize: 3072, centre: at(0, 0, MANCH.z), contact: 0.3, contactLift: 0.012, _comment: 'Everything is within a metre or two of the stage, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: at(EYE.x, EYE.y, EYE.z), facing: 0 },
  props: [
    // No shadow on the floor: the caption bar hides the floor near by, and a shadow thrown far back shows over the bar as a brown blot.
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#9a6a3a', strength: 0 } },
  ],
};

/* ------------------------------------------------------ the letters -- */

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

function glyphOf(char) {
  const glyph = font.glyphs[char];
  if (!glyph) throw new Error(`the letter font has no "${char}": a word with a matra or a half letter cannot be built this way`);
  return glyph;
}

/** How wide a letter is, in letter heights. */
const wide = (char) => (glyphOf(char).box[2] - glyphOf(char).box[0]) / TOP;

/** Where the middle of each letter of `word` is when they stand `gap` clear of each other, the row centred; in letter heights. */
function apartRow(word, gap) {
  const widths = [...word].map(wide);
  const all = widths.reduce((sum, w) => sum + w, 0) + gap * (widths.length - 1);
  let left = -all / 2;
  return widths.map((w) => { const middle = left + w / 2; left += w + gap; return round(middle); });
}

/**
 * Where the middle of each letter is when the word is set as type is: each
 * letter begins where the one before it ends, which is what makes their top
 * lines one line. The word is centred; in letter heights.
 */
function joinedRow(word) {
  let pen = 0, right = 0;
  const middles = [];
  for (const char of word) {
    const { advance, box } = glyphOf(char);
    middles.push(pen + (box[0] + box[2]) / 2);
    right = pen + box[2];
    pen += advance;
  }
  const centre = (glyphOf([...word][0]).box[0] + right) / 2;
  return middles.map((middle) => round((middle - centre) / TOP));
}

/** How far from the middle the outer edge of the widest row of letters standing apart is, in metres. */
function widest() {
  let most = 0;
  for (const { word } of WORDS) {
    const row = apartRow(word, LOOK.gap / LOOK.tall);
    for (const [i, char] of [...word].entries()) most = Math.max(most, (Math.abs(row[i]) + wide(char) / 2) * LOOK.tall);
  }
  return most;
}
const degrees = (rad) => rad * 180 / Math.PI;
const side = degrees(Math.atan2(widest(), EYE.z - MANCH.z));
if (side > 35) throw new Error(`the letters standing apart reach ${side.toFixed(1)} degrees to the side; 35 is as far as a child sees without turning`);
if (widest() > MANCH.wide - 0.1) throw new Error(`the letters standing apart reach ${widest().toFixed(2)} m from the middle; the stage they stand on is ${MANCH.wide} m`);
const high = degrees(Math.atan2(WORD.foot + WORD.tall * 1.03 - EYE.y, EYE.z - MANCH.z));
if (high > 25.5) throw new Error(`the top of a joined word is ${high.toFixed(1)} degrees above the child's eyes; 25 is as far up as a child looks`);
// On the teacher's flat screen (1280 x 720, 437 px to the metre at a metre, eyes level with row 360) the caption bar begins at row 580.
const edge = 360 + 437 * (EYE.y - MANCH.top) / (EYE.z - MANCH.z - MANCH.deep);
if (edge > 576) throw new Error(`the front edge of the stage is at row ${edge.toFixed(0)} of the flat screen; the caption bar hides everything below 580`);
/** Where the middle of each word of the goodbye row is, and how far out the row reaches: the words are as wide as they are, and the same clear page is between each two. */
const wordWide = (word) => { const row = joinedRow(word); const chars = [...word]; return (row[row.length - 1] + wide(chars[chars.length - 1]) / 2 - (row[0] - wide(chars[0]) / 2)) * RECAP.tall; };
const rowWide = WORDS.reduce((sum, { word }) => sum + wordWide(word), 0) + RECAP.gap * (WORDS.length - 1);
const slots = [];
WORDS.reduce((left, { word }) => { slots.push(round(left + wordWide(word) / 2)); return left + wordWide(word) + RECAP.gap; }, -rowWide / 2);
const rowEdge = degrees(Math.atan2(rowWide / 2, EYE.z - MANCH.z));
if (rowEdge > 35) throw new Error(`the row of six words reaches ${rowEdge.toFixed(1)} degrees to the side; 35 is as far as a child sees without turning`);
for (const { word, front = 0 } of WORDS) if (front > MANCH.deep - 0.4) throw new Error(`the picture of ${word} stands ${front} m to the front; the stage is ${MANCH.deep} m deep from its middle`);
if (Math.abs(RECAP.run[1]) + RECAP.bus * 0.53 > MANCH.wide) throw new Error('the small bus would drive off the end of the stage');

/* ------------------------------------------------------ the lesson -- */

const need = (model) => { if (!library[model]) throw new Error(`${model} is not in the library`); return model; };
const rad = (deg) => round(deg * Math.PI / 180);

const plan = {
  at: [0, MANCH.top, MANCH.z],
  stage: { wide: MANCH.wide, deep: MANCH.deep, ...MANCH.colours },
  disc: { radius: 2.8, y: 1.15, back: 1.1, color: '#fff6e2' },
  look: { tall: LOOK.tall, foot: round(MANCH.top + LOOK.lift) },
  word: WORD,
  deep: DEEP,
  times: TIMES,
  hello: { ...HELLO_SHOW, colors: [INK.न, INK.फ] },
  number: { char: '2', color: INK.ल, ...NUMBER },
  // The lesson's name, for "Hello kids!". It cannot be solid letters: "अक्षर" has a half letter in it and "दो" a matra, and only the browser's own writing joins those.
  title: { parts: [{ text: 'दो', color: INK.ल }, { text: ' अक्षर के शब्द', color: '#6d2a9c' }], height: 0.66, at: [0, 2.2, MANCH.z], font: 'lib/fonts/NotoSansDevanagari-Regular.ttf' },
  words: WORDS.map(({ word, thing, size, front }, n) => ({
    word,
    letters: [...word].map((char) => ({ char, color: INK[char] })),
    apart: apartRow(word, LOOK.gap / LOOK.tall),
    joined: joinedRow(word),
    thing,
    size,
    ...(front ? { front } : {}),
    ...(n === WORDS.length - 1 ? { say: RECAP.say } : {}),
  })),
  bus: BUS,
  recap: { ...RECAP, slots },
  room: round(ROOM - MANCH.top),
  models: {
    fruit: FRUIT.map(({ id, at: where, turn, scale, wait }) => ({ id, at: where.map((v) => round(v * BOWL)), turn: turn.map(rad), scale: round(scale * BOWL), wait })),
  },
};

const acts = ['hello', ...WORDS.flatMap((_, n) => [`look:${n}`, `join:${n}`])].join(' ');

const show = { id: 'mel', build: 'aksharmel', position: '0 0 0', contact: false, params: { acts, plan: JSON.stringify(plan) } };

/** The fruit: placed far under the floor and no bigger than a seed until aksharmel.js drops each into the bowl. */
const fruit = FRUIT.map(({ id, model }) => ({ id, model: need(model), position: at(0, -3, MANCH.z), scale: '0.001 0.001 0.001', contact: false }));

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

step(HELLO, LENGTH.hello, { show: [show.id] });
for (const entry of WORDS) {
  step(entry.look, LENGTH.look, { show: [show.id] });
  step(entry.together, LENGTH.together, { show: [show.id, ...(entry.thing === 'fruit' ? fruit.map((one) => one.id) : [])] });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  next: 'hin-ukg-teen-akshar',
  notes:
    'Hindi words of two letters, with no matra, made in front of the child on a plain warm page with one low long stage. "Hello kids!" first: under the lesson\'s name two blank letters with faces come down on the stage, the number 2 pops up over them, ' +
    'and they slide together until their top lines are one line: what every word after them does. ' +
    'Then each word in two steps. "Look: न, ल.": the two letters come down one after the other as they are named and stand on the stage, big and well apart, each in its own colour, and a little later each hops in turn for the class to say it again. ' +
    '"Together they make नल — tap.": the same two slide to each other until their top lines meet, and click: a shine runs along the line and stars fly from where they met. Nothing is laid over the word: each letter keeps its own top line in its own colour, as when the word is written. ' +
    'The word goes up and the thing it names comes up on the stage under it, as big as the room under the word lets it be, and does what it does: a hand turns the tap and it fills a bucket, then is shut and drips; fruit drops into the bowl; the lamps of the house come on and its chimney smokes; ' +
    'a clear jug pours water into a glass (जल is water to drink, with no tap in the picture, so that it is not taken for नल); a straw lands in the glass of juice; the bus drives on the road along the stage. ' +
    'The last step is the goodbye as well: after बस has been said the six words come back small, in a row, and the bus, small too, drives along under them from नल to बस, each word jumping as it goes under, and stops under its own. ' +
    'A letter keeps one colour in every word it is in (ल is blue in नल, फल and जल). Nothing is drawn round anything and nothing points: what is being said is the thing that moves. ' +
    'The six words are नल, फल, घर, जल, रस and बस; the sheet\'s LKG Hindi "दो अक्षर वाले शब्द" asks for जल, घर, फल and नल. Runs on into the words of three letters. ' +
    `What each step is is \`acts\` ("${acts}"), played by app/src/builders/aksharmel.js. Words, layout and the place all come from tools/build/doakshar.js: change them there.`,
  objects: [show, ...fruit],
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${lesson.objects.length} objects, ${steps.length} steps (widest ${side.toFixed(1)} deg, highest ${high.toFixed(1)} deg, stage edge at row ${edge.toFixed(0)})`);
