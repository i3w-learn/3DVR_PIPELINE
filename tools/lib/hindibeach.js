/**
 * What the three Hindi letter lessons on the letter beach share
 * (tools/build/swar.js, vyanjan.js, matra.js).
 *
 * The beach is where letters live (app/stages/beach.json, and the five
 * English alphabet lessons eng-nur-letters-*): a letter the size of a door
 * hangs in the sky, and a thing whose name begins with it arrives on the sand
 * underneath. The Hindi letters are taught in the same place the same way, so
 * a child who has met "A for Apple" there knows at once what "अ से अनार" is.
 *
 * Kept in one place so that a Hindi letter is the same size, hangs at the
 * same height and takes its colour the same way in all three lessons.
 */

import { at } from './shelf.js';

/** Noto's cap height, in em: what `letter3d` sizes its letters by. */
export const CAP_HEIGHT = 0.714;

/** The seven colours of the letters on the beach, in the order the letters take them. None is yellow: the sand is. */
export const COLOURS = ['#cf1414', '#1557d6', '#0f8a32', '#e25a00', '#7b2fbe', '#d6156f', '#00838a'];
export const colourAt = (n) => COLOURS[((n % COLOURS.length) + COLOURS.length) % COLOURS.length];

/** The card a Hindi word is written on, the same pale yellow as everywhere. */
export const CARD = '#fff3b0';

/**
 * Where the letters hang, as the English alphabet's do: the line they are
 * written on three metres up, nearly seven metres out over the sand.
 * `widest` is the room between the two near palms at that distance.
 *
 * A Hindi letter hangs from its top line, and that line is the same height
 * for every letter: with the English alphabet's size (3) it is 2.6 m over
 * the line the letter is written on. A few letters (इ, ई, झ, ह) have a tail
 * that hangs 0.7 m under that line, and a few (ई, ऐ, ओ, औ) a mark that
 * stands 1.15 m over the top line. So what arrives under a letter with a
 * tail is small, or stands to one side of it.
 */
export const SKY = { feet: 3.0, z: -6.8, widest: 8.2 };

/** How tall the one letter being taught is: as tall as the English alphabet's. */
export const BIG = { height: 3 };

/** How thick a letter is, as a share of its height (the alphabet's 3 m letters are 0.4 m thick). */
const THICK = 0.133;

/** Seconds between one letter of a row beginning to fall and the next. */
const BEAT = 0.55;

/** How wide a letter's ink is, in em. */
function inkEm(font, char) {
  const glyph = font.glyphs[char];
  if (!glyph) throw new Error(`the letter font has no "${char}"`);
  return (glyph.box[2] - glyph.box[0]) / font.unitsPerEm;
}

/** The one big letter of a step, in the middle of the sky (or `x` metres to the right of it). */
export function bigLetter(font, id, char, color, { x = 0, height = BIG.height, more = {} } = {}) {
  inkEm(font, char);
  return {
    id, build: 'letter3d',
    params: { char, height, depth: Math.round(height * THICK * 100) / 100, color, ...more },
    position: at(x, SKY.feet, SKY.z),
  };
}

/**
 * A row of letters side by side in the sky, for "now look at these": each in
 * its own colour, each falling in when its turn comes. As big as lets the
 * whole row fit between the palms, and no bigger than `most`. `first` is how
 * many letters fell before this row, when a set is written on two lines.
 */
export function row(font, key, chars, colours, { gap = 0.42, most = 1.9, feet = 3.5, first = 0 } = {}) {
  const widths = chars.map((char) => inkEm(font, char));
  const sum = widths.reduce((a, b) => a + b, 0);
  const room = SKY.widest - 0.5;
  const em = Math.min(most / CAP_HEIGHT, (room - gap * (chars.length - 1)) / sum);
  const height = Math.floor(em * CAP_HEIGHT * 100) / 100;
  const size = height / CAP_HEIGHT;
  let left = -(sum * size + gap * (chars.length - 1)) / 2;
  return chars.map((char, i) => {
    const width = widths[i] * size;
    const middle = left + width / 2;
    left += width + gap;
    const turn = first + i;
    return {
      id: `${key}${turn + 1}`, build: 'letter3d',
      params: {
        char, height, depth: Math.round(height * THICK * 100) / 100, color: colours[i],
        ...(turn ? { wait: Math.round(turn * BEAT * 100) / 100 } : {}),
      },
      position: at(middle, feet, SKY.z),
    };
  });
}

/**
 * The title for "Hello kids!": its English words one over the other, each in
 * one colour, and the Hindi on a card under them (the card is drawn by the
 * browser, so a word with joined letters such as स्वर comes out right).
 */
export function title(font, words, hindi) {
  const MOST = 1.25, ROOM = 6.4, SPACING = 0.07, LINE = 1.42;
  const perMetre = (word) => ([...word].reduce((sum, c) => sum + font.glyphs[c].advance / font.unitsPerEm, 0) + SPACING * (word.length - 1)) / CAP_HEIGHT;
  const height = Math.min(MOST, Math.floor((ROOM / Math.max(...words.map(perMetre))) * 100) / 100);
  const lines = words.map((word, i) => ({
    id: `title${i + 1}`, build: 'letter3d',
    params: { char: word, height, depth: 0.24, color: COLOURS[i % COLOURS.length], spacing: SPACING },
    position: at(0, SKY.feet + (words.length - 1 - i) * height * LINE, SKY.z),
  }));
  return [
    ...lines,
    {
      id: 'titleHindi', build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: 0.9, card: CARD },
      position: at(0, SKY.feet - 1.3, SKY.z + 0.2),
      arrive: 'pop',
    },
  ];
}

/**
 * One thing that arrives on the sand, from a tool's own list. Checked against
 * the library here, so a model that is missing is found when the tool runs
 * and not by a child looking at empty sand.
 */
export function thing(library, id, spec) {
  if (spec.model && !library[spec.model]) throw new Error(`${spec.model} is not in the library`);
  return { id, ...spec };
}

/**
 * The line that names the thing, in English and Hindi: "अ for अनार — a
 * pomegranate." / "अ से अनार।". The same shape the English alphabet uses
 * ("A for Apple." / "A से Apple — सेब।"), the other way round.
 */
export const forLine = (letter, word, english) => ({
  en: `${letter} for ${word} — ${english}.`,
  hi: `${letter} से ${word}।`,
});
