/**
 * What the tools that lay out a "one thing at a time" lesson share (shapes,
 * fruits): a lesson that greets the class and then holds up one named thing
 * per step. Shapes does it on a board, with the name on its left and the
 * thing on its right; fruits does it in a market, and uses only the words,
 * the clip names and the sum that fits a long name.
 *
 * Kept in one place so that the words are looked up, the clips are named and
 * a long name is fitted the same way in every such lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { FONTS_DIR, RAW_DIR } from './paths.js';
import { at } from './shelf.js';

/** Room between the letters of a name, as a share of the font size. */
export const SPACING = 0.07;
/** Noto's cap height, in em: what `letter3d` sizes its letters by. */
const CAP_HEIGHT = 0.714;

/**
 * Where things go on such a board, in the board's own plan (easel-plan.js):
 * the name on the left at the height of the board's middle, and the one thing
 * being shown on the right, on a short shelf, with the board to itself.
 */
export const ONE = {
  word: { x: -1.95, y: 2.42 },
  hindi: { x: -1.95, y: 1.98 },
  x: 1.62,
  shelf: 2.9,
  /** How wide a name may be: from just inside the board's left edge to the thing on the right. */
  nameWidth: 3.15,
};

/** The Marathi and Odia tables: English sentence → its translation. */
export async function loadTables() {
  const table = async (lang) => JSON.parse(await fs.readFile(path.join(RAW_DIR, 'translations', `${lang}.json`), 'utf8'));
  return { mr: await table('mr'), or: await table('or') };
}

/** The outlines `letter3d` draws with, for measuring a word before it is built. */
export async function loadFont() {
  return JSON.parse(await fs.readFile(path.join(FONTS_DIR, 'letters-3d.json'), 'utf8'));
}

/** A line in all four languages: English and Hindi as written, the others from the tables. */
export function line(tables, say) {
  const script = { hi: say.hi, en: say.en };
  for (const lang of ['mr', 'or']) {
    if (!tables[lang][say.en]) throw new Error(`raw/translations/${lang}.json has no line for "${say.en}"`);
    script[lang] = tables[lang][say.en];
  }
  return script;
}

/**
 * How tall a name's letters are: as tall as a short word's (`most`), or as
 * tall as will let a long one ("RECTANGLE", "POMEGRANATE") fit in `widest`
 * metres. Left alone, that is the space beside the thing on a board.
 */
export function letterHeight(font, word, most = 0.46, widest = ONE.nameWidth) {
  const em = [...word].reduce((sum, c) => sum + font.glyphs[c].advance / font.unitsPerEm, 0) + SPACING * (word.length - 1);
  return Math.min(most, Math.floor(((widest * CAP_HEIGHT) / em) * 100) / 100);
}

/** A name on the left of the board: the word in solid letters, and its Hindi on a card under it. */
export function heading(font, key, word, hindi, color, z) {
  return [
    {
      id: `word${key}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: word, height: letterHeight(font, word), depth: 0.12, drop: 3, color, float: false, shadow: false, spacing: SPACING },
      position: at(ONE.word.x, ONE.word.y, z + 0.2),
    },
    {
      id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: 0.4, card: '#fff3b0' },
      position: at(ONE.hindi.x, ONE.hindi.y, z + 0.1),
      arrive: 'pop',
    },
  ];
}

/** The lesson's title, in the middle of the board, for the step that says hello. */
export function title(word, hindi, color, mid, z) {
  return [
    {
      id: 'helloWord', build: 'letter3d', contact: false, castShadow: false,
      params: { char: word, height: 0.72, depth: 0.16, drop: 3, color, float: false, shadow: false, spacing: SPACING },
      position: at(0, mid - 0.05, z + 0.2),
    },
    {
      id: 'helloHindi', build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: 0.5, card: '#fff3b0' },
      position: at(0, mid - 0.62, z + 0.1),
      arrive: 'pop',
    },
  ];
}

/**
 * The steps of one lesson, added one at a time. Each gets its clip's name
 * from its place (`<lesson>-s07.mp3`), and keeps the length `content:timing`
 * gave it to fit its clip.
 *
 * Which length is a step's own: the one the step in the same place had, if
 * that step said the same sentence. A lesson may say one sentence many times
 * ("Ten.", "Listen! What is that sound?"), each time with its own clip and its
 * own length, so the sentence alone does not say which length is meant.
 *
 * Where the lesson has changed shape (a step added, taken out or moved) the
 * place no longer answers, and the sentence is gone by instead: the first
 * time it is said gets the length of the first time it was said before, the
 * second the second, and so on. A sentence said more often than before has
 * no length to keep, and starts from the one its tool gives it.
 */
export function stepsFor(lesson, tables, old) {
  const before = old?.steps ?? [];
  /** Each sentence's lengths in the lesson as it stands, in the order it is said. */
  const said = new Map();
  for (const step of before) {
    const en = step.script?.en;
    if (!said.has(en)) said.set(en, []);
    said.get(en).push(step.duration);
  }
  /** How many times each sentence has been added so far. */
  const count = new Map();

  const steps = [];
  const add = (say, length, more) => {
    const nth = count.get(say.en) ?? 0;
    count.set(say.en, nth + 1);
    const was = before[steps.length];
    const kept = was?.script?.en === say.en ? was.duration : said.get(say.en)?.[nth];
    steps.push({
      duration: Math.max(length, kept ?? 0),
      script: line(tables, say),
      audio: `${lesson}-s${String(steps.length + 1).padStart(2, '0')}.mp3`,
      ...more,
    });
  };
  return { steps, add };
}
