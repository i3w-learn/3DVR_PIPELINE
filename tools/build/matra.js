#!/usr/bin/env node
/**
 * Lay out the Hindi matras lesson (मात्राएँ): the letter wears the matra.
 *
 *   node tools/build/matra.js     rewrites app/lessons/hin-ukg-matra.json
 *                                 and app/stages/matramanch.json
 *
 * A matra is the sign a vowel leaves on a consonant: क and the aa matra make
 * का. The lesson keeps क in mind first ("This is क. Keep it in mind."). Then
 * each of six matras takes three steps:
 *
 *   "This is the aa matra."            sign   the matra comes down from the shelf, big
 *   "क with the aa matra makes का."     wear   it flies to क and settles where it is written
 *   "का for काजू — a cashew."           word   the whole word, and the thing it names
 *
 * What is seen is drawn by app/src/builders/matraplay.js; its notes say how.
 * Here are the words, the outlines and where they stand, and the moments.
 *
 * ## The outlines
 *
 * A Hindi font draws कि as two outlines: a ि whose hook is as long as क is
 * wide, and क after it. Which outline is used in each string (`SHAPED`), and
 * where it stands, is what the browser's own shaping of the whole string
 * gives with this same font file: each string was drawn by the browser and
 * laid over the outlines set as below, and the two are the same picture.
 * Change a word and that has to be found out again.
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come
 * from raw/translations/. A clip is named after its step
 * (hin-ukg-matra-s03.mp3), so adding or moving a step means recording again
 * from that step on, unless the sentence is one the lesson already had.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import opentype from 'opentype.js';

import { loadTables, stepsFor } from '../lib/board.js';
import { forLine } from '../lib/hindibeach.js';
import { FONTS_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const ID = 'hin-ukg-matra';
const STAGE = 'matramanch';
const BASE = 'क';

const round = (v, places = 3) => Number(v.toFixed(places));

/** How long a step lasts, in thousandths of a second, before a clip's own length is known. */
const LENGTH = { hello: 7000, base: 6000, matra: 6000, joined: 7000, thing: 5500 };

/* ------------------------------------------------------------ layout -- */

const EYE = 1.25;
const PAGE = '#d6ece6';
/** The low stand, 2.6 m from the child; `wide` and `deep` are half its width and depth. */
const STAND = { z: -2.6, top: 0.36, wide: 1.95, deep: 0.72, colours: { top: '#b7ddd2', side: '#8cc4b6', rim: '#f7fffb', band: '#ffb347' } };
/** One deep colour for क, one bright one for every matra, a calm one for the rest of a word. */
const INKS = { ka: '#2a2f8f', matra: '#ff6a00', waiting: '#eda36b', rest: '#3f8f86', dots: '#8fb9ae' };
/** Font units from a letter's foot to its top line (Noto Sans Devanagari); a letter's height is this. */
const UNIT = 622;

/** How big क is, where it waits, and where a matra shows itself and gets ready to fly. */
const LOOK = { tall: 1.4, hello: 0.8, near: 1.28, foot: STAND.top + 0.035, aside: { x: -1.12, size: 0.74 }, show: { x: 0.8 }, ready: { x: 1.5, y: 1.55 } };
const SHELF = { y: 2.74, wide: 3.5, tall: 0.31, gap: 0.24, color: '#e9b27a', cord: '#cfa476' };
/** The row the six come down in, over the letter's head, for "the matras". */
const ROW = { y: 2.06, gap: 0.2, tall: 0.42 };
const WORD = { tall: 0.56 };
/** When a matra goes back to its shelf, in a word's step. */
const BACK = 3.75;

/* ------------------------------------------------------ the outlines -- */

/** The font's own names for the outlines the shaper uses. `i` and `ii` are the ones whose hooks fit क. */
const NAMES = {
  ka: 'ka-deva', aa: 'aaMatra-deva', i: 'iMatra-deva.04', ii: 'iiMatra-deva.03', u: 'uMatra-deva', e: 'eMatra-deva', o: 'oMatra-deva',
  ja: 'ja-deva', uu: 'uuMatra-deva', ta: 'ta-deva', ba: 'ba-deva', dda: 'dddha-deva', tta: 't_ta-deva', la: 'la-deva', Ta: 'tta-deva',
};

/** Each word as the shaper sets it: [outline, font units from the word's beginning]. The first two are क and its matra. */
const SHAPED = {
  काजू: [['ka', 0], ['aa', 768], ['ja', 1027], ['uu', 1769]],
  किताब: [['ka', 259], ['i', 0], ['ta', 1027], ['aa', 1597], ['ba', 1856]],
  कीड़ा: [['ka', 0], ['ii', 768], ['dda', 1027], ['aa', 1562]],
  कुत्ता: [['ka', 0], ['u', 546], ['tta', 768], ['aa', 1459]],
  केला: [['ka', 0], ['e', 548], ['la', 768], ['aa', 1446]],
  कोट: [['ka', 0], ['o', 768], ['Ta', 1027]],
};

const font = opentype.parse((await fs.readFile(path.join(FONTS_DIR, 'NotoSansDevanagari-Regular.ttf'))).buffer);
const byName = {};
for (let i = 0; i < font.numGlyphs; i += 1) { const g = font.glyphs.get(i); byName[g.name] = g; }
const glyphs = {};
for (const [key, name] of Object.entries(NAMES)) {
  const g = byName[name];
  if (!g) throw new Error(`the font has no outline called ${name}`);
  const b = g.getBoundingBox();
  glyphs[key] = {
    box: [b.x1, b.y1, b.x2, b.y2].map(Math.round),
    commands: g.getPath(0, 0, font.unitsPerEm).commands.map((c) => [c.type, ...[c.x1, c.y1, c.x2, c.y2, c.x, c.y].filter((v) => v !== undefined).map((v) => round(v, 1))]),
  };
}

/** The left, foot, right and top of some outlines set in their places. */
const around = (set) => set.reduce(([a, b, c, d], [key, x]) => { const [x0, y0, x1, y1] = glyphs[key].box; return [Math.min(a, x + x0), Math.min(b, y0), Math.max(c, x + x1), Math.max(d, y1)]; }, [1e9, 1e9, -1e9, -1e9]);

/* -------------------------------------------------------- the matras -- */

/** The six, in the order the lesson always taught them. `word.top` is how high the top of the written word is. */
const MATRAS = [
  { name: 'aa', sign: 'ा', joined: 'का', word: 'काजू', english: 'a cashew', thing: 'cashews', size: 0.95, front: 0.2 },
  { name: 'i', sign: 'ि', joined: 'कि', word: 'किताब', english: 'a book', over: true, thing: 'book', size: 0.88, front: 0.1 },
  { name: 'ee', sign: 'ी', joined: 'की', word: 'कीड़ा', english: 'an insect', thing: 'ladybird', size: 0.95, front: -0.1 },
  // Under the letter: the letter goes up by as much as the sign hangs down.
  { name: 'u', sign: 'ु', joined: 'कु', word: 'कुत्ता', english: 'a dog', lift: 0.45, small: 1.2, thing: 'puppy', size: 0.86, front: 0.2 },
  { name: 'e', sign: 'े', joined: 'के', word: 'केला', english: 'a banana', over: true, small: 1.2, thing: 'banana', size: 0.84, front: 0.2 },
  { name: 'o', sign: 'ो', joined: 'को', word: 'कोट', english: 'a coat', thing: 'coat', size: 0.9, front: 0.2 },
];
const WORD_TOP = 2.56;

/**
 * When each thing is said, in seconds, measured in every clip
 * (loudness of the clip against time). `hello`: the greeting; `matras`: the
 * word "matras". `base`: "क", and "keep it in mind". `sign`: the matra's
 * name. `wear`: the new syllable. `word`: the syllable, then the word.
 */
const TIMES = {
  en: { hello: 0.45, matras: 1.95, base: [0.9, 1.5], sign: [1.1, 0.95, 0.9, 1.0, 1.0, 0.95], wear: [2.9, 2.3, 2.25, 2.6, 2.3, 2.25], word: [[0.45, 1.05], [0.45, 1.0], [0.5, 1.1], [0.45, 1.0], [0.45, 1.0], [0.45, 0.95]] },
  hi: { hello: 0.3, matras: 2.1, base: [0.55, 1.4], sign: [0.6, 0.6, 0.6, 0.6, 0.6, 0.6], wear: [2.1, 1.85, 2.25, 1.75, 1.8, 1.9], word: [[0.3, 0.85], [0.25, 0.65], [0.3, 0.65], [0.3, 0.75], [0.3, 0.65], [0.25, 0.7]] },
  mr: { hello: 0.2, matras: 2.35, base: [0.5, 1.75], sign: [0.6, 0.6, 0.6, 0.6, 0.6, 0.6], wear: [2.4, 2.2, 2.15, 2.4, 2.35, 2.25], word: [[0.2, 0.95], [0.3, 0.8], [0.3, 1.1], [0.2, 0.8], [0.2, 0.85], [0.25, 0.85]] },
  or: { hello: 0.3, matras: 2.65, base: [0.7, 1.5], sign: [0.7, 0.75, 0.75, 0.75, 0.75, 0.8], wear: [2.55, 2.5, 2.35, 2.3, 2.7, 2.4], word: [[0.3, 0.7], [0.35, 0.85], [0.35, 0.75], [0.35, 0.95], [0.3, 0.8], [0.3, 0.8]] },
};

/** Where the middle of each of the six is in a row of them, each `tall` to a letter and as wide as it is, with the same `gap` of clear page between. */
function inRow({ tall, gap }) {
  const wide = MATRAS.map((m) => { const b = glyphs[SHAPED[m.word][1][0]].box; return ((b[2] - b[0]) / UNIT) * tall * (m.small ?? 1); });
  let left = -(wide.reduce((a, b) => a + b, 0) + gap * (wide.length - 1)) / 2;
  return wide.map((w) => { const middle = left + w / 2; left += w + gap; return round(middle); });
}
const slots = inRow(SHELF), row = inRow(ROW);
const matras = MATRAS.map((m, i) => {
  const [[, ka], [glyph, place], ...rest] = SHAPED[m.word];
  // The syllable alone begins where the word does.
  const syllable = around([['ka', ka], [glyph, place]]);
  const whole = around(SHAPED[m.word]);
  // While it shows itself the sign stands beside a round of dots as wide as this, where the letter would be.
  const template = around([[glyph, place]]);
  const middle = ka + (glyphs.ka.box[0] + glyphs.ka.box[2]) / 2;
  return {
    glyph, ka, at: place,
    lift: m.lift ?? 0,
    ...(m.over ? { over: true } : {}),
    ...(m.small ? { small: m.small } : {}),
    mid: round((syllable[0] + syllable[2]) / 2, 1),
    show: round((Math.min(template[0], middle - 0.43 * UNIT) + Math.max(template[2], middle + 0.43 * UNIT)) / 2, 1),
    slot: slots[i], row: row[i],
    word: { mid: round((whole[0] + whole[2]) / 2, 1), foot: round(WORD_TOP - (whole[3] > UNIT ? 0 : 0.08) - (whole[3] / UNIT) * WORD.tall), rest: rest.map(([key, x]) => ({ glyph: key, at: x })) },
    thing: m.thing, size: m.size, front: m.front,
  };
});

/* --------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the Hindi matras are taught on: one pale sea-green all round, overhead and underfoot, and nothing in it. ' +
    'The lesson stands one low stand in front of the child and hangs one small shelf over it (app/src/builders/matraplay.js). ' +
    'Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/matra.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.35, _comment: 'Low: it is kept only for the shine on the letters, and a bright sky washes their colour out.' },
  sun: { position: '-4.5 7.5 6.5', color: '#fff6e8', intensity: 1.15, _comment: 'To the child\'s left, in front and above: every face is in the light, and shadows fall to the right and back on the stand.' },
  light: { sky: '#ffffff', ground: '#cfe6de', intensity: 0.62 },
  shadows: true,
  shadow: { extent: 5, mapSize: 3072, centre: at(0, 0, STAND.z), contact: 0.3, contactLift: 0.012 },
  start: { position: at(0, EYE, 0), facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#3d6a60', strength: 0 } },
  ],
};

/* -------------------------------------------------------- the lesson -- */

const SAY = {
  hello: { en: 'Hello kids! Let us learn the matras.', hi: 'नमस्ते बच्चो! चलो, मात्राएँ सीखें।' },
  base: { en: `This is ${BASE}. Keep it in mind.`, hi: `यह ${BASE} है। इसे याद रखो।` },
  matra: (m) => ({ en: `This is the ${m.name} matra.`, hi: `यह ${m.sign} मात्रा है।` }),
  joined: (m) => ({ en: `${BASE} with the ${m.name} matra makes ${m.joined}.`, hi: `${BASE} में ${m.sign} मात्रा लगी — ${m.joined}।` }),
};

const plan = {
  at: [0, STAND.top, STAND.z],
  unit: UNIT,
  stand: { wide: STAND.wide, deep: STAND.deep, ...STAND.colours },
  disc: { radius: 2.75, y: 1.3, back: 1.1, color: '#f3fbf7' },
  ink: INKS,
  look: LOOK,
  shelf: SHELF,
  row: ROW,
  word: WORD,
  back: BACK,
  times: TIMES,
  matras,
  glyphs,
};
const acts = ['hello', 'base', ...MATRAS.flatMap((_, n) => [`sign:${n}`, `wear:${n}`, `word:${n}`])].join(' ');
const play = { id: 'matraplay', build: 'matraplay', position: '0 0 0', contact: false, params: { acts, plan: JSON.stringify(plan) } };

const tables = await loadTables();
const file = lessonFile(ID);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(ID, tables, old);
const show = { show: [play.id] };
step(SAY.hello, LENGTH.hello, show);
step(SAY.base, LENGTH.base, show);
for (const m of MATRAS) {
  step(SAY.matra(m), LENGTH.matra, show);
  step(SAY.joined(m), LENGTH.joined, show);
  step(forLine(m.joined, m.word, m.english), LENGTH.thing, show);
}
// The voice is recorded: no line may change here without its clip, and no step may get shorter.
steps.forEach((one, i) => {
  const was = old.steps[i];
  if (JSON.stringify(Object.entries(one.script).sort()) !== JSON.stringify(Object.entries(was.script).sort()) || one.audio !== was.audio || one.duration < was.duration) throw new Error(`step ${i + 1} is not what was recorded`);
});

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Hindi matras, after the vowels and the consonants: THE LETTER WEARS THE MATRA. One plain page, one low stand, one shelf over it. क is one solid letter in one deep colour from the first step to the last; the six matras (ा ि ी ु े ो) are all one bright colour and wait on the shelf, pale until each has had its turn. ' +
    '"Hello kids!": the six come down in a row over क, hop and settle on the shelf. Then क walks up, bows and sparkles ("Keep it in mind."). Then each matra in three steps: it comes down big and shows itself beside a round of pale dots, the place of a letter ("This is the aa matra."); ' +
    'it flies to क and settles where it is written, after, before, under or on top, and the two hop as one at the new sound ("क with the aa matra makes का."); the syllable goes up and becomes the word, the rest of it in a calm third colour, and the thing it names comes up on the stand and does one small thing ("का for काजू"): ' +
    'a hand picks a cashew, a book opens, a ladybird crawls, a puppy wags its tail, a banana peels itself half way, a coat buttons itself. Then the matra is back on the shelf, bright: done. ' +
    'Every syllable and word is set with the outlines and the places the browser\'s own shaping gives (see tools/build/matra.js), so the joining is the font\'s and each part can still have its own colour. ' +
    `What each step is is \`acts\` ("${acts}"), played by app/src/builders/matraplay.js. Words, layout, times and the place all come from tools/build/matra.js: change them there.`,
  objects: [play],
  steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}\n${path.relative(ROOT, file)}: ${steps.length} steps, plan ${Math.round(play.params.plan.length / 1024)} KB`);
