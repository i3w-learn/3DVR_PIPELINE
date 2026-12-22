/**
 * Pieces every rhyme and poem lesson shares.
 *
 * THE RHYME PATTERN (first used by tools/build/rhymetwinkle.js; copy it):
 *
 *   1. Step 1 greets ("Hello kids! Let's say a rhyme: …") under the rhyme's
 *      title in solid letters, with the place already set for the rhyme.
 *   2. Then ONE LINE OF THE RHYME PER STEP. The voice says the line; over the
 *      scene hangs the line's KEY WORD in solid letters (STAR, WORLD, …), the
 *      whole line on a caption card under it (`caption`), and the key word in
 *      Hindi on a small card under that. The scene ACTS the line as it is said
 *      (the star twinkles, rises over the world, turns into a diamond …).
 *   3. Last, the whole rhyme once more, all its lines on caption cards, so the
 *      class can say it together.
 *
 *   Languages: an English rhyme is said in English in every language: the
 *   Hindi, Marathi and Odia clips say the English line, then its meaning in
 *   their own words ("Twinkle, twinkle, little star — चमको चमको, छोटे तारे!").
 *   The greeting is in the language. Every English word in such a line must be
 *   in tools/lib/tts/spoken-data.js (WORDS) for hi, mr and or, or the voice
 *   skips it; `narration.js` reports any it cannot say. A Hindi poem is the
 *   other way round: Hindi lines in every language, meaning added in en/mr/or.
 *
 *   The voice is a speaking voice (it cannot sing), so lines are said, slowly — unless a real
 *   singer's recording is cut into the clips, as for Twinkle Twinkle (tools/build/twinkleclips.py).
 *   `rhymeLength` gives a step enough time for that; once the clips exist,
 *   `npm run content:timing` sets each step to its clip.
 */

import { SPACING, letterHeight } from './board.js';
import { wordWidth } from './lawn.js';
import { at } from './shelf.js';

/** How long a step that says `text` should run, in ms: slow enough to say along with. */
export function rhymeLength(text, extra = 0) {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(6500, Math.round(2600 + words * 620 + extra));
}

/**
 * A rhyme line in each language: the English line as it is, and in Hindi the
 * same English line followed by its meaning. (Marathi and Odia come from
 * raw/translations/, keyed by the English, written the same way.)
 */
export function rhymeSay(line, meaning) {
  return { en: line, hi: meaning ? `${line} — ${meaning}` : line };
}

/** The whole line on a pale card: read by the teacher and by a child who knows letters. */
export function caption(id, text, x, y, z, height = 0.26) {
  return {
    id, build: 'glyph', contact: false, castShadow: false,
    params: { char: text, height, card: '#fdf8ea', ink: '#1f2a44' },
    position: at(x, y, z),
    arrive: 'pop',
  };
}

/** A small card with the key word in Hindi. */
export function hindiCard(id, hindi, x, y, z, height = 0.36) {
  return {
    id, build: 'glyph', contact: false, castShadow: false,
    params: { char: hindi, height, card: '#fff3b0' },
    position: at(x, y, z),
    arrive: 'pop',
  };
}

/**
 * The key word in solid letters, its middle at `x`; words of a phrase side by
 * side. `most` is the tallest the letters may be, `widest` the most room.
 */
export function keyWord(font, id, text, color, { x = 0, y, z, most = 0.55, widest = 3.4, side } = {}) {
  const parts = text.split(' ');
  const height = letterHeight(font, text.replace(/ /g, ''), most, widest);
  const gap = 0.45 * height;
  const across = parts.reduce((sum, p) => sum + wordWidth(font, p) * height, 0) + gap * (parts.length - 1);
  let left = x - across / 2;
  return parts.map((part, i) => {
    const wide = wordWidth(font, part) * height;
    const middle = left + wide / 2;
    left += wide + gap;
    const params = { char: part, height, depth: Math.round(height * 30) / 100, drop: 3, color, float: parts.length === 1, shadow: false, spacing: SPACING };
    if (side) params.side = side;
    return {
      id: `${id}${i ? String.fromCharCode(97 + i) : ''}`, build: 'letter3d', contact: false, castShadow: false,
      params,
      position: at(middle, y, z),
    };
  });
}
