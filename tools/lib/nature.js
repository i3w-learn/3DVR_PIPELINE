/**
 * What the four UKG nature lessons share: the seasons, the water cycle, sink
 * and float, and village and city (tools/build/seasons.js, watercycle.js,
 * sinkfloat.js, villagecity.js).
 *
 * Each is one real place with ONE thing on show at a time, and the name of
 * that thing hangs in the air in solid letters with its Hindi on a card under
 * it. Where the name hangs is the lesson's own decision (`where`): over a pond
 * it must leave the vapour and the rain clear, over a street it stands
 * between the two rows of buildings.
 */

import { SPACING, letterHeight } from './board.js';
import { at } from './shelf.js';

/** The colours the names are written in. None is yellow: the card under them is. */
export const INK = {
  sun: '#f5a300',
  sunEdge: '#8a4b00',
  rain: '#1c6fd0',
  cloud: '#5d6f80',
  vapour: '#0f9aa8',
  cold: '#3f6fb3',
  leaf: '#2f8f3a',
  earth: '#b4531c',
  city: '#7a3fb0',
  red: '#d6332b',
};

/**
 * A maker of names for one lesson.
 *
 * `where.word` is the foot of the solid letters (`x`, `y`, `z`), the tallest
 * they may be (`most`) and the widest the word may be (`widest`);
 * `where.hindi` is the foot of the card (`y`) and its height.
 *
 * `sign(key, word, hindi, color, more)` gives the two objects of one name.
 * `more` may move it (`x`, `y`, `z` added to the usual place), make it
 * narrower (`widest`, `most`) or give the letters a darker side (`side`).
 */
export function signs(font, where) {
  return function sign(key, word, hindi, color, more = {}) {
    const dx = more.x ?? 0;
    const dy = more.y ?? 0;
    const dz = more.z ?? 0;
    // The letters have no space among them, so a name of two words ("WATER
    // CYCLE") is two sets of letters side by side on one line.
    const parts = word.split(' ');
    const most = more.most ?? where.word.most;
    const widest = more.widest ?? where.word.widest;
    const wide = (text) => 1 / letterHeight(font, text, Infinity, 1); // metres wide for each metre of height
    const GAP = 0.45;
    const perMetre = parts.reduce((sum, text) => sum + wide(text), 0) + GAP * (parts.length - 1);
    const height = Math.min(most, Math.floor((widest / perMetre) * 100) / 100);
    let left = where.word.x + dx - (perMetre * height) / 2;
    const letters = parts.map((text, i) => {
      const width = wide(text) * height;
      const middle = left + width / 2;
      left += width + GAP * height;
      return {
        id: parts.length > 1 ? `word${key}${i + 1}` : `word${key}`, build: 'letter3d', contact: false, castShadow: false,
        params: { char: text, height, depth: 0.22, drop: 3, color, ...(more.side ? { side: more.side } : {}), float: true, shadow: false, spacing: SPACING },
        position: at(middle, where.word.y + dy, where.word.z + dz),
      };
    });
    return [
      ...letters,
      {
        id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
        params: { char: hindi, height: more.card ?? where.hindi.height, card: '#fff3b0' },
        position: at(where.word.x + dx, where.hindi.y + dy, where.word.z + dz),
        arrive: 'pop',
      },
    ];
  };
}

/** A thing in the sky, or a mark that is not a thing at all: it stands on nothing and throws no shadow. */
export const sky = (id, build, where, params = {}) => ({
  id, build, contact: false, castShadow: false, params,
  position: at(where.x, where.y, where.z),
});

/** A real thing standing at a place, `tall` metres high, turned `yaw` degrees. `library` is the `models` of app/assets/library.json. */
export function thing(library, id, model, where, tall, yaw = 0, more = {}) {
  const entry = library[model];
  if (!entry) throw new Error(`${model} is not in the library`);
  const scale = tall / entry.height;
  return {
    id, model,
    position: at(where.x, where.y ?? 0, where.z),
    rotation: `${more.tilt ?? 0} ${yaw} ${more.lean ?? 0}`,
    scale: at(scale, scale, scale),
    ...Object.fromEntries(Object.entries(more).filter(([key]) => key !== 'tilt' && key !== 'lean')),
  };
}

export const ids = (things) => things.map((one) => one.id);
