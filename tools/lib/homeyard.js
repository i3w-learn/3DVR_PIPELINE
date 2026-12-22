/**
 * What the lessons taught in the home yard share (app/stages/homeyard.json,
 * app/src/builders/home-plan.js): a person standing in the yard, and an arrow
 * and a ring that point at one part of a thing. Used by tools/build/myself.js,
 * bodyparts.js and houseparts.js.
 */

import { POINTER } from '../../app/src/builders/home-plan.js';
import { at, n3 } from './shelf.js';

/**
 * Returns `person(id, who, right, near, more)`: one person standing on the
 * floor of the yard, `who.tall` metres tall, `right` and `near` metres from
 * the place a person stands, facing the child (or turned `who.face` degrees).
 * A person does not spin like a thing on a stand: one who cannot move of
 * themselves (`who.still`) rocks a very little from side to side, as someone
 * does who is standing and looking about.
 */
export function standers(library, plan) {
  return (id, who, right = 0, near = 0, more = {}) => {
    const size = library[who.model];
    if (!size) throw new Error(`${who.model} is not in the library`);
    const grown = Number(n3(who.tall / size.height));
    const object = {
      id, model: who.model,
      position: at(plan.stand.x + right, plan.stand.top, plan.stand.z + near),
      scale: at(grown, grown, grown),
      arrive: 'pop',
    };
    const face = (who.face ?? 0) + (more.face ?? 0);
    if (face) object.rotation = `0 ${face} 0`;
    if (who.clip) {
      object.clip = who.clip;
      if (who.clipSpeed) object.clipSpeed = who.clipSpeed;
    } else if (more.rock !== false) {
      object.turn = { period: 11, swing: more.rock ?? 12 };
    }
    return object;
  };
}

/** Where the child's eyes are: the seat is the middle of the place, and a seated child's eyes are about this high. */
export const EYE = [0, 1.25, 0];

/**
 * The place `out` metres nearer the child than `part`, on the straight line
 * from the child's eyes to it, and how much smaller a thing there must be to
 * look the size it would at `part`. A sign hung there is seen exactly over
 * the part, with nothing of the part's own in front of it: a ring round a
 * door, hung in front of the posts of the porch and not behind them.
 */
export function towardsChild(part, out) {
  const far = Math.hypot(...part.map((v, i) => v - EYE[i]));
  const keep = 1 - out / far;
  return { place: part.map((v, i) => EYE[i] + (v - EYE[i]) * keep), keep };
}

/**
 * An arrow whose tip is at `x y z`, `length` metres long, coming `from` a
 * direction in the upright plane that faces the child: 0 is from the child's
 * right, 90 from above, 180 from the left, 270 from below.
 */
export const arrow = (id, [x, y, z], from, length) => ({
  id, build: 'partarrow', contact: false, castShadow: false,
  params: { length: Number(n3(length)), from, color: POINTER },
  position: at(x, y, z),
  arrive: 'pop',
});

/** A hoop standing upright and facing the child, `wide` by `tall` metres, its middle at `x y z`. */
export const ring = (id, [x, y, z], wide, tall, thick = 0.03) => ({
  id, build: 'partring', contact: false, castShadow: false,
  params: { wide: Number(n3(wide)), tall: Number(n3(tall)), thick, color: POINTER },
  position: at(x, y, z),
  arrive: 'pop',
});
