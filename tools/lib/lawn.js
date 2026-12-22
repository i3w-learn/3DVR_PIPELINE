/**
 * The things every "one against another" lesson on the park lawn is made of
 * (app/stages/sizepark.json): a thing standing on the grass, a word hanging
 * over it, and the title with both words on one line.
 *
 * Big and small was written first (tools/build/bigsmall.js); long and short,
 * tall and short, near and far and the rest are the same lesson with other
 * words and other things. None of this knows what big or small is: a lesson's
 * tool gives it its WORDS and its THINGS and gets back the three functions.
 *
 *   const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words, things });
 */

import { SPACING, letterHeight } from './board.js';
import { at } from './shelf.js';

/** The card a Hindi word is written on, the same pale yellow in every lesson. */
const CARD = '#fff3b0';

/**
 * `library` is the model library, `font` the letters' font, `plan` is
 * lawnPlan() (app/src/builders/size-plan.js).
 *
 * `words`: each word the lesson teaches, as
 *   { word: 'BIG', hindi: 'बड़ा', color, style }
 * where `style` names one of the plan's ways of writing a word over a thing
 * (`loud`, `quiet` or `even`).
 *
 * `things`: each thing the lesson stands on the lawn, as
 *   { model, tall, face, clip, turn, stands, stretch }
 * `tall` is its height in metres. `face` turns it from facing the child (0)
 * towards side on (90). `clip` is the model's own movement, and `stands` how
 * much of the model's height it stands in that movement, so that its word
 * hangs just over it. `stretch` is `[wide, high, deep]`, for the lesson that
 * needs the same thing long and short, or thick and thin.
 */
/**
 * The air between the two words of one name ("IN FRONT"), for each metre the
 * letters are tall. The solid letters have no space among them, so a name of
 * two words is two sets of letters stood side by side.
 */
const WORD_GAP = 0.45;

/** How wide a name is for each metre its letters are tall, whether it is one word or several. */
export function wordWidth(font, text) {
  const parts = text.split(' ');
  return parts.reduce((sum, part) => sum + 1 / letterHeight(font, part, Infinity, 1), 0) + WORD_GAP * (parts.length - 1);
}

export function lawnKit({ library, font, plan, words, things }) {
  /** How wide a word is for each metre its letters are tall. */
  const wide = (text) => wordWidth(font, text);

  /** A name in solid letters, its middle at `x`: one set of letters for each of its words (the second is `<id>b`, and so on). */
  const letters = (id, word, height, x, y, z) => {
    const parts = word.word.split(' ');
    if (parts.length === 1) return [solid(id, word.word, word.color, height, x, y, z)];
    let left = x - (wide(word.word) * height) / 2;
    return parts.map((part, i) => {
      const across = wide(part) * height;
      const middle = left + across / 2;
      left += across + WORD_GAP * height;
      return solid(i ? `${id}${String.fromCharCode(97 + i)}` : id, part, word.color, height, middle, y, z);
    });
  };

  const solid = (id, char, color, height, x, y, z) => ({
    id, build: 'letter3d', contact: false, castShadow: false,
    params: { char, height, depth: Math.round(height * 30) / 100, drop: 3, color, float: true, shadow: false, spacing: SPACING },
    position: at(x, y, z),
  });

  /**
   * One thing standing at `spot` ({ x, z }, and `y` if it is not on the
   * grass). The object carries `top` (the height of its top) for the label
   * that hangs over it; `strip()` takes that off again before the lesson is
   * written. `more` is anything else the object should say.
   */
  function thing(id, name, spot, more = {}) {
    const what = things[name];
    if (!what) throw new Error(`the lesson has no thing called ${name}`);
    const size = library[what.model];
    if (!size) throw new Error(`${what.model} is not in the library`);
    const grown = Math.round((what.tall / size.height) * 100) / 100;
    const [across, up, deep] = what.stretch ?? [1, 1, 1];
    const foot = spot.y ?? 0;
    const object = {
      id, model: what.model,
      position: at(spot.x, foot, spot.z),
      rotation: `0 ${what.face ?? 0} 0`,
      scale: at(grown * across, grown * up, grown * deep),
      arrive: 'pop',
      turn: what.turn,
      top: foot + size.height * grown * up * (what.stands ?? 1),
      ...more,
    };
    if (what.clip) object.clip = what.clip;
    return object;
  }

  /**
   * A word over a thing: the word in solid letters, and its Hindi on a card
   * between the thing and the letters. `hindi` is for a thing whose Hindi
   * name wants another form of the word (गेंद is feminine: बड़ी, not बड़ा).
   */
  function label(id, which, over, hindi) {
    const word = words[which];
    if (!word) throw new Error(`the lesson has no word called ${which}`);
    const style = plan.word[word.style];
    const [x, , z] = over.position.split(' ').map(Number);
    const cardFoot = over.top + style.gap;
    const height = Math.min(style.letters, Math.floor((style.widest / wide(word.word)) * 100) / 100);
    return [
      ...letters(`word${id}`, word, height, x, cardFoot + style.card + style.lift, z - style.back),
      {
        id: `hindi${id}`, build: 'glyph', contact: false, castShadow: false,
        params: { char: hindi ?? word.hindi, height: style.card, card: CARD },
        position: at(x, cardFoot, z - style.back),
        arrive: 'pop',
      },
    ];
  }

  /**
   * The title: the words named in `spec.words` side by side on one line, each
   * as it is always written, and `spec.hindi` on a card under them.
   */
  function title(id, spec) {
    const shown = spec.words.map((which) => words[which]);
    const heights = shown.map((word) => plan.title.letters[word.style]);
    const widths = shown.map((word, i) => wide(word.word) * heights[i]);
    const all = widths.reduce((sum, w) => sum + w, 0) + plan.title.gap * (shown.length - 1);
    if (all > plan.title.widest) throw new Error(`the title is ${all.toFixed(2)} m wide, and the plan allows ${plan.title.widest}`);
    let left = -all / 2;
    const line = shown.flatMap((word, i) => {
      const middle = left + widths[i] / 2;
      left += widths[i] + plan.title.gap;
      return letters(`word${id}${i + 1}`, word, heights[i], middle, plan.title.y, plan.title.z);
    });
    return [
      ...line,
      {
        id: `hindi${id}`, build: 'glyph', contact: false, castShadow: false,
        params: { char: spec.hindi, height: plan.title.card.height, card: CARD },
        position: at(0, plan.title.card.y, plan.title.z),
        arrive: 'pop',
      },
    ];
  }

  /** The ids of a list of placed things, for a step's `show`. */
  const ids = (placed) => placed.map((one) => one.id);

  /** The placed things as the lesson file wants them: without the `top` a label hangs by. */
  const strip = (placed) => placed.map(({ top, ...object }) => object);

  return { thing, label, title, ids, strip };
}
