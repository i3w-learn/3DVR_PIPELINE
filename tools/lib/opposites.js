/**
 * What the LKG "one against another" lessons share (full and empty, half and
 * whole, hot and cold, wet and dry, open and closed, and the opposites
 * themselves). They are the nursery opposites' lesson (tools/lib/lawn.js)
 * taken to other places: the wash yard, the fruit seller's table, the
 * courtyard of a house. A place gives a `plan` in the shape lawnPlan() has,
 * and the same kit stands things in it and hangs words over them.
 *
 * Here: fitting two words to one size, standing a small thing on a low
 * stand, tipping a bowl towards the child, and the things that are not
 * models (steam, cold mist, drips, the top of the water in a tub: see
 * app/src/builders/vapour.js).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { letterHeight } from './board.js';
import { ROOT } from './paths.js';
import { at } from './shelf.js';

const radians = (degrees) => (degrees * Math.PI) / 180;

/**
 * Write both words of a lesson the same size: over a thing, the size at which
 * the wider word still fits the room a word has (`widest`); on the title
 * line, the size at which the two fit side by side. Changes `plan` in place.
 */
export function sameSize(font, plan, words, title) {
  const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
  const widths = title.words.map((which) => wide(words[which].word));
  const styles = new Set(Object.values(words).map((word) => word.style));
  for (const style of styles) {
    const room = plan.word[style];
    room.letters = Math.min(room.letters, Math.floor((room.widest / Math.max(...widths)) * 100) / 100);
    const line = (plan.title.widest - plan.title.gap * (widths.length - 1)) / widths.reduce((sum, w) => sum + w, 0);
    plan.title.letters[style] = Math.min(plan.title.letters[style] ?? room.letters, Math.floor(line * 100) / 100);
  }
  return plan;
}

/**
 * A bowl (or a tub, or a cup) tipped towards the child, as you tip a bowl to
 * show what is in it: seen level, the inside of a bowl is hidden by its rim.
 * Tipping turns it about the middle of its foot, which would push the near
 * edge of the foot into the stand, so it is lifted by as much as that edge
 * sinks. `placed` is the thing as lawnKit stood it; `deep` is how deep its
 * foot is, front to back, in metres.
 */
export function tipped(placed, deep, tip) {
  const [x, y, z] = placed.position.split(' ').map(Number);
  const [, yaw] = (placed.rotation ?? '0 0 0').split(' ').map(Number);
  const lift = (deep / 2) * 0.6 * Math.sin(radians(tip));
  const { turn, ...still } = placed;
  return { ...still, position: at(x, y + lift, z), rotation: `${tip} ${yaw} 0`, contact: false };
}

/**
 * Steam over a hot thing, or with `sink` the cold mist that rolls off a
 * frozen one. `over` is the thing as lawnKit stood it (it carries `top`);
 * `mouth` is how wide the thing's top is, in metres.
 */
export function vapour(id, over, mouth, more = {}) {
  const [x, , z] = over.position.split(' ').map(Number);
  const { lift = 0, forward = 0, ...params } = more;
  return {
    id, build: 'steam', contact: false, castShadow: false,
    params: { width: mouth, ...params },
    position: at(x, over.top + lift, z + forward),
  };
}

/** Write the lesson file and say so. */
export async function write(file, lesson) {
  await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
  console.log(`${path.relative(ROOT, file)}: ${lesson.objects.length} objects, ${lesson.steps.length} steps`);
}
