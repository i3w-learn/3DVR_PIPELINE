/**
 * What the lessons taught in the jungle clearing share (app/stages/jungle.json,
 * app/src/builders/animal-plan.js): a name in the air, and an animal standing
 * under it. Used by tools/build/wildanimals.js and tools/build/animaltraits.js.
 */

import { SPACING, letterHeight } from './board.js';
import { at } from './shelf.js';

/** Which way an animal stands if it does not say: three quarters on, so the child sees its face and its side. */
export const FACE = 55;

/**
 * Returns `sign(key, word, hindi, color)`: a name in the air over the animal —
 * the word in solid letters, and its Hindi on a card under it. The letters
 * have no space among them, so two words ("WILD ANIMALS") are two sets of
 * letters side by side on one line, with a gap between, both small enough
 * that the line fits.
 */
export function signs(font, plan) {
  // How wide a word is for each metre of letter height.
  const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
  const GAP = 0.5;
  return (key, word, hindi, color) => {
    const words = word.split(' ');
    const perMetre = words.reduce((sum, text) => sum + wide(text), 0) + GAP * (words.length - 1);
    // A title of two words may run wider than one animal's name: nothing stands under its ends.
    const widest = words.length > 1 ? plan.word.widest * 1.3 : plan.word.widest;
    const height = Math.min(plan.word.most, Math.floor((widest / perMetre) * 100) / 100);
    let left = -(perMetre * height) / 2;
    const letters = words.map((text, i) => {
      const width = wide(text) * height;
      const middle = left + width / 2;
      left += width + GAP * height;
      return {
        id: `word${key}${i === words.length - 1 ? '' : `Part${i + 1}`}`, build: 'letter3d', contact: false, castShadow: false,
        params: { char: text, height, depth: 0.26, drop: 3, color, float: true, shadow: false, spacing: SPACING },
        position: at(plan.stand.x + middle, plan.word.y, plan.word.z),
      };
    });
    return [
      ...letters,
      {
        id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
        params: { char: hindi, height: plan.hindi.height, card: '#fff3b0' },
        position: at(plan.stand.x, plan.hindi.y, plan.hindi.z),
        arrive: 'pop',
      },
    ];
  };
}

/**
 * Returns `standing(id, animal, right, near)`: one animal standing on the
 * ground, `animal.long` metres from nose to tail and no taller than the plan
 * allows, `right` and `near` metres from the middle of the clearing.
 */
export function standers(library, plan) {
  return (id, animal, right = 0, near = 0) => {
    const size = library[animal.model];
    if (!size) throw new Error(`${animal.model} is not in the library`);
    const grown = Math.floor(Math.min(animal.long / Math.max(size.width, size.depth), plan.tallest / size.height) * 100) / 100;
    const object = {
      id, model: animal.model,
      position: at(plan.stand.x + right, plan.stand.top, plan.stand.z + near),
      rotation: `0 ${animal.face ?? FACE} 0`,
      scale: at(grown, grown, grown),
      arrive: 'pop',
    };
    if (animal.clip) object.clip = animal.clip;
    return object;
  };
}
