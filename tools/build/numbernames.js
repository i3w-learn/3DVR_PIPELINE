#!/usr/bin/env node
/**
 * Number names, one to twenty: each number's English name spelt out, letter
 * by letter, on the counting board in number land.
 *
 *   node tools/build/numbernames.js    rewrites app/lessons/math-ukg-number-names.json
 *
 * The sheet asked for: UKG Maths "Number names 1 to 20".
 *
 * math-nur-count-1-20 already stands each number on the board with its name
 * under it, its Hindi card and that many real things, and only says "17.".
 * This lesson keeps that picture as it is (the same objects, read from that
 * lesson, so the two can never drift apart) and teaches what it leaves out:
 * how the name is written. The name is not shown whole. The voice says it,
 * then spells it, and each letter comes up in its place as it is said; at the
 * name said again, the whole word hops once. Then its Hindi.
 *
 *   en  "Seventeen. S, E, V, E, N, T, E, E, N. Seventeen!"
 *   hi  "सेवनटीन। S, E, V, E, N, T, E, E, N। सेवनटीन — सत्रह!"
 *
 * Every language says the English name first, so the spelling starts at the
 * same moment in all four and one set of beats serves them all.
 *
 * WHEN each letter comes up is written here (`BEAT`), in seconds from the
 * start of its step, and played by `perform` (app/src/behaviours/perform.js),
 * so it is the same on every headset and holds still on Pause. The beats are
 * a guess at the voice's pace until the clips exist: once they are recorded,
 * listen to one long name (SEVENTEEN) and change BEAT, not the words.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { NUMBERS } from '../lib/tts/spoken-data.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-ukg-number-names';
const SOURCE = 'math-nur-count-1-20';
const BOARD_Z = -6;

/** When the spelling starts, how far apart the letters come, and the pause before the name is said again. */
const BEAT = { first: 1.2, gap: 0.65, then: 0.35, after: 3.0 };
// Measured from the recorded English clips (Whisper word times, 2026-12-19):
// for each number 1–20, [first letter, gap between letters, the name said again].
// A letter is set to pop a tenth of a second before the voice says it.
const TIMES = [[0.58, 0.46, 1.98], [0.65, 0.55, 2.45], [0.52, 0.46, 3.06], [0.62, 0.55, 2.96], [0.56, 0.64, 3.06], [0.68, 0.5, 2.36], [0.74, 0.63, 3.96], [0.7, 0.67, 3.96], [0.88, 0.59, 3.34], [0.86, 0.67, 2.9], [0.68, 0.56, 4.06], [1.1, 0.67, 4.9], [1.0, 0.71, 6.7], [1.2, 0.46, 5.14], [1.0, 0.71, 6.18], [1.08, 0.62, 5.52], [0.92, 0.49, 5.56], [0.76, 0.54, 5.34], [0.98, 0.55, 5.7], [0.96, 0.74, 5.64]];
const TINY = 0.0001;
const round = (v) => Number(v.toFixed(3));

const NAMES = 'One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen Twenty'.split(' ');
/** The English names as each script writes them, for the voice and the captions. */
const SAID = {
  hi: 'वन टू थ्री फ़ोर फ़ाइव सिक्स सेवन एट नाइन टेन इलेवन ट्वेल्व थर्टीन फ़ोर्टीन फ़िफ़्टीन सिक्सटीन सेवनटीन एटीन नाइनटीन ट्वेंटी'.split(' '),
  mr: 'वन टू थ्री फोर फाइव्ह सिक्स सेव्हन एट नाइन टेन इलेव्हन ट्वेल्व्ह थर्टीन फोर्टीन फिफ्टीन सिक्स्टीन सेव्हन्टीन एटीन नाइन्टीन ट्वेन्टी'.split(' '),
  or: 'ୱନ ଟୁ ଥ୍ରୀ ଫୋର ଫାଇଭ ସିକ୍ସ ସେଭେନ ଏଟ ନାଇନ ଟେନ ଇଲେଭେନ ଟ୍ୱେଲଭ ଥର୍ଟିନ ଫୋର୍ଟିନ ଫିଫ୍ଟିନ ସିକ୍ସଟିନ ସେଭେନଟିନ ଏଟିନ ନାଇନଟିନ ଟ୍ୱେଣ୍ଟି'.split(' '),
};
const STOP = { hi: '।', mr: '.', or: '।' };

const HELLO = {
  en: 'Hello kids! Every number has a name. Let us spell the names of the numbers, from one to twenty.',
  hi: 'नमस्ते बच्चो! हर संख्या का एक नाम होता है। चलो, एक से बीस तक संख्याओं के अंग्रेज़ी नाम की स्पेलिंग सीखें।',
};
const BYE = {
  en: 'Well done! Now you can spell the number names from one to twenty.',
  hi: 'शाबाश! अब तुम एक से बीस तक संख्याओं के नाम की स्पेलिंग जानते हो।',
};

/** The line for number n, in all four languages. */
export function sayNumber(n) {
  const name = NAMES[n - 1];
  const letters = [...name.toUpperCase()].join(', ');
  const script = { en: `${name}. ${letters}. ${name}!` };
  for (const lang of ['hi', 'mr', 'or']) {
    const w = SAID[lang][n - 1];
    script[lang] = `${w}${STOP[lang]} ${letters}${STOP[lang]} ${w} — ${NUMBERS[lang][n]}!`;
  }
  return script;
}

const font = await loadFont();
const tables = await loadTables();
// The board's own picture of one to twenty, written by tools/build/counting.js (the lesson itself is now a walk along a path).
const source = JSON.parse(await fs.readFile(path.join(ROOT, 'tools', 'build', 'numbernames-board.json'), 'utf8'));
const byId = new Map(source.objects.map((o) => [o.id, o]));
let old = null;
try { old = JSON.parse(await fs.readFile(lessonFile(LESSON), 'utf8')); } catch { /* first build */ }

const objects = [];
const kept = new Set();
const keep = (id) => {
  if (kept.has(id)) return;
  const o = byId.get(id);
  if (!o) throw new Error(`${SOURCE} has no object ${id}`);
  kept.add(id);
  objects.push(structuredClone(o));
};

const xyz = (s) => s.split(' ').map(Number);
const p = (t, where, size) => ({ t: round(t), at: where, yaw: 0, size, stop: true });

/**
 * The name `word` (as `like`, the count lesson's whole-word object, stands it)
 * as one letter3d a letter, each in its own place along the word and unseen
 * until its beat. At `hop` the whole word jumps once.
 */
function spelt(key, word, like, hop, first = BEAT.first, gap = BEAT.gap) {
  const { height, color, depth } = like.params;
  const em = height / 0.714;
  const scale = em / font.unitsPerEm;
  const glyphs = [...word].map((c) => font.glyphs[c]);
  // Where each letter's pen starts, as letter3d lays a word: advance plus spacing.
  const pens = [];
  let pen = 0;
  for (const g of glyphs) { pens.push(pen); pen += g.advance + SPACING * font.unitsPerEm; }
  const left = pens[0] + glyphs[0].box[0];
  const right = pens.at(-1) + glyphs.at(-1).box[2];
  const middle = (left + right) / 2;
  const [x0, y0, z0] = xyz(like.position);
  return glyphs.map((g, i) => {
    const centre = (pens[i] + (g.box[0] + g.box[2]) / 2 - middle) * scale;
    const where = [round(x0 + centre), y0, z0];
    const t = first + i * gap;
    return {
      id: `${key}_${i}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: word[i], height, depth, drop: 0, color, float: false, shadow: false },
      position: at(...where),
      perform: {
        path: [
          p(0, where, TINY), p(t, where, TINY), p(t + 0.22, where, 1.12), p(t + 0.4, where, 1),
          p(hop, where, 1), p(hop + 0.18, [where[0], round(y0 + 0.12), z0], 1.08), p(hop + 0.4, where, 1),
        ],
      },
    };
  });
}

const { steps, add } = stepsFor(LESSON, tables, old);

// "Hello kids!": the title on the empty board, down its clear left side where
// every number stands (the boxes fill the right), sized to fit there.
const LEFT = { x: -2.44, wide: 1.9 };
const titleWord = (id, char, y, color) => ({
  id, build: 'letter3d', contact: false, castShadow: false,
  params: { char, height: letterHeight(font, char, 0.5, LEFT.wide), depth: 0.14, drop: 3, color, float: false, shadow: false, spacing: SPACING },
  position: at(LEFT.x, y, BOARD_Z + 0.3),
});
const title = [
  titleWord('titleA', 'NUMBER', 2.1, '#7b2fbe'),
  titleWord('titleB', 'NAMES', 1.45, '#cf1414'),
  { id: 'titleHindi', build: 'wordcard', contact: false, castShadow: false, params: { char: 'संख्याओं के नाम', height: 0.3, card: '#fff3b0' }, position: at(LEFT.x - 0.025, 0.74, BOARD_Z + 0.12), arrive: 'pop' },
];
objects.push(...title);
add(HELLO, 9000, { show: title.map((o) => o.id), highlight: 'titleA' });

for (let n = 1; n <= 20; n += 1) {
  const from = source.steps[n - 1];
  const wordId = from.show.find((id) => id.startsWith('word'));
  if (!wordId) throw new Error(`${SOURCE} step ${n} shows no word`);
  const like = byId.get(wordId);
  const word = NAMES[n - 1].toUpperCase();
  if (like.params.char !== word) throw new Error(`${SOURCE} step ${n} spells ${like.params.char}, not ${word}`);

  const [first, gap, hop] = TIMES[n - 1];
  const letters = spelt(`spell${n}`, word, like, hop, first, gap);
  objects.push(...letters);

  const show = [];
  for (const id of from.show) {
    if (id === wordId) { show.push(...letters.map((o) => o.id)); continue; }
    keep(id);
    show.push(id);
  }
  const say = sayNumber(n);
  add({ en: say.en, hi: say.hi }, Math.round((hop + BEAT.after) * 2) * 500, {
    show,
    highlight: from.show.find((id) => /^(num|onesDigit)/.test(id)),
  });
  // Marathi and Odia follow one pattern: the tables must say the same.
  for (const lang of ['mr', 'or']) {
    if (steps.at(-1).script[lang] !== say[lang]) throw new Error(`raw/translations/${lang}.json: "${say.en}" should be "${say[lang]}"`);
  }
}

objects.push(...title.map((o) => ({ ...o, id: `${o.id}End` })));
add(BYE, 6500, { show: title.map((o) => `${o.id}End`), highlight: 'titleAEnd' });

const lesson = {
  id: LESSON,
  template: 'count',
  stage: 'numberland',
  notes:
    'UKG Maths "Number names 1 to 20", in number land on the counting board. Each number stands as math-nur-count-1-20 shows it ' +
    '(the big number, its Hindi card and that many real things in the boxes, the tens as trays from eleven on: the very same objects, ' +
    'read from that lesson), but its English name is spelt: the voice says the name, then spells it, and each letter comes up in its ' +
    'place as it is said; at the name said again the whole word hops; then its Hindi. When each letter comes up is written in ' +
    'tools/build/numbernames.js (`BEAT`), to the pace of the voice: change it there.',
  budget: {
    ...source.budget,
    drawCalls: 190,
    why: `${source.budget.why} Each name is also spelt as one solid letter a letter (112 letters for all twenty), but a step shows only its own name's letters, nine at most.`,
  },
  objects,
  steps,
};

const file = lessonFile(LESSON);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
