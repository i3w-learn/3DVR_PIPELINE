/**
 * What the lessons taught in the town square share (app/stages/townsquare.json,
 * app/src/builders/square-plan.js): the people, and how one of them is stood in
 * the square. Used by tools/build/helpers.js and tools/build/jobs.js. The name
 * in the air is the clearing's (tools/lib/clearing.js `signs`).
 */

import { at } from './shelf.js';

/**
 * The people. `word` is the name written in the air; `clip` is the model's own
 * way of standing (a model that has one would otherwise stand with its arms
 * straight out).
 *
 * The farmer and the postman were drawn figures until this lesson. The farmer
 * is a real model of a village man whose arms tools/build/farmer.py puts down
 * to his sides; the postman is a real model of a man whose clothes
 * tools/build/postman.py dyes khaki, which is what an Indian postman wears.
 */
export const PEOPLE = {
  doctor: { model: 'realdoctor', word: 'DOCTOR', hindi: 'डॉक्टर' },
  teacher: { model: 'realteacher', word: 'TEACHER', hindi: 'शिक्षिका', clip: 'mixamo.com', clipSpeed: 0.8 },
  police: { model: 'realpolice', word: 'POLICE', hindi: 'पुलिस' },
  farmer: { model: 'realfarmer', word: 'FARMER', hindi: 'किसान' },
  firefighter: { model: 'realfirefighter', word: 'FIREFIGHTER', hindi: 'दमकलकर्मी', clip: 'Take 001', clipSpeed: 0.8 },
  postman: { model: 'realpostman', word: 'POSTMAN', hindi: 'डाकिया', clip: 'mixamo.com', clipSpeed: 0.8 },
};

/**
 * A person who has no way of standing of their own turns slowly a little way
 * to each side, which shows they are a solid person and not a picture. One
 * who breathes and shifts (a `clip`) is left to do that.
 */
const SWAY = { period: 13, swing: 16 };

/**
 * Returns `person(id, who, where)`: one of the people standing on the paving.
 * `where` is `{ x, z }` in the square (the middle if left out), `face` the way
 * they are turned (0 is towards the child's seat from the middle) and `grown`
 * how much bigger than life, if not the plan's.
 */
export function people(library, plan) {
  return (id, who, { x = plan.stand.x, z = plan.stand.z, face = 0, grown = plan.grown } = {}) => {
    const one = PEOPLE[who];
    const size = library[one.model];
    if (!size) throw new Error(`${one.model} is not in the library`);
    const scale = Math.floor(Math.min(grown, plan.tallest / size.height) * 100) / 100;
    const object = {
      id, model: one.model,
      position: at(x, plan.stand.top, z),
      rotation: `0 ${face} 0`,
      scale: at(scale, scale, scale),
      arrive: 'pop',
    };
    if (one.clip) Object.assign(object, { clip: one.clip, clipSpeed: one.clipSpeed });
    else object.turn = SWAY;
    return object;
  };
}

/**
 * Returns `row(key, who[])`: the people named, standing together on a curve
 * round the child, each turned to face the child. Nobody turns from side to
 * side here: six people swaying in step look like a dance.
 */
export function rows(library, plan) {
  const person = people(library, plan);
  return (key, names) =>
    names.map((who, i) => {
      const angle = (i - (names.length - 1) / 2) * plan.row.spread;
      const turn = (angle * Math.PI) / 180;
      const { turn: _sway, ...standing } = person(`${key}${who[0].toUpperCase()}${who.slice(1)}`, who, {
        x: Math.sin(turn) * plan.row.away,
        z: 0.2 - Math.cos(turn) * plan.row.away,
        face: -angle,
        grown: plan.row.grown,
      });
      return standing;
    });
}
