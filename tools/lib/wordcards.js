/**
 * A grammar word hung in the air over its scene, as the action words lesson
 * hangs them (tools/build/actionwords.js), so the grammar lessons look like a
 * set: the word in solid letters, a sentence on a white card ("The cow is an
 * animal."), and its Hindi on a yellow card under it. Used by
 * tools/build/namingwords.js and tools/build/describingwords.js.
 *
 * `spot` is where: { x, z, base, k, turn, widest }. `base` is how high the
 * lowest card is (1.66 m near the child); `k` makes the whole sign bigger for
 * a scene far off (a school across the railway line); `turn` (degrees) turns
 * it to face a child who has been walked to one side.
 */

import { SPACING, letterHeight } from './board.js';
import { at } from './shelf.js';

export function wordSign(font, key, spot, word, line, hindi, color) {
  const k = spot.k ?? 1;
  const base = spot.base ?? 1.66;
  const turn = spot.turn ?? 0;
  const rad = (turn * Math.PI) / 180;
  const rot = turn ? { rotation: `0 ${turn} 0` } : {};
  // A card `along` metres to the sign's own right of its middle.
  const place = (along, y) => at(spot.x + along * Math.cos(rad), y, spot.z - along * Math.sin(rad));

  const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
  const GAP = 0.5;
  const words = word.split(' ');
  const perMetre = words.reduce((sum, text) => sum + wide(text), 0) + GAP * (words.length - 1);
  const widest = (spot.widest ?? 2.3) * k * (words.length > 1 ? 1.3 : 1);
  const height = Math.min(0.42 * k, Math.floor((widest / perMetre) * 100) / 100);
  let left = -(perMetre * height) / 2;
  const wordY = base + 0.94 * k;
  const things = words.map((text, i) => {
    const width = wide(text) * height;
    const middle = left + width / 2;
    left += width + GAP * height;
    return {
      id: `word${key}${i === words.length - 1 ? '' : `Part${i + 1}`}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height, depth: 0.26 * k, drop: 3, color, float: true, shadow: false, spacing: SPACING },
      position: place(middle, wordY), ...rot,
    };
  });
  // Without a sentence the Hindi card goes up into its place.
  if (line) {
    things.push({
      id: `line${key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: line, height: 0.38 * k, card: '#ffffff', ink: '#22303c' },
      position: place(0, base + 0.42 * k), ...rot, arrive: 'pop',
    });
  }
  things.push({
    id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
    params: { char: hindi, height: 0.34 * k, card: '#fff3b0' },
    position: place(0, line ? base : base + 0.42 * k), ...rot, arrive: 'pop',
  });
  return things;
}
