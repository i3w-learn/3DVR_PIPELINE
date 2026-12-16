#!/usr/bin/env node
/**
 * Lay out the river, and the lesson that crosses it.
 *
 *   node tools/build/river.js     rewrites app/stages/river.json and the
 *                                 places in app/lessons/evs-ukg-river-crossing.json
 *
 * The child sits in a boat at the near bank of a wide, slow river. For the
 * first step nothing moves. Then the boat is poled across, slower than a
 * walk, to the stone steps of a village on the far side, and gets there as
 * the lesson ends. On the way: a wooden bridge to the left, a bar of sand
 * with egrets on it to the right, ducks, fish that leap, and two children
 * waiting at the head of the steps.
 *
 * Where everything is comes from app/src/builders/river-plan.js: the shape
 * of the land is worked out there once, and this tool stands each thing on
 * it. So a hut is never knee-deep in a bank, and moving the river moves the
 * village with it.
 *
 * The WORDS are not written here. The lesson's steps, with their sentences,
 * clips and lengths, are read from the lesson and written back untouched;
 * so is its gate. This tool owns what is where: the lesson's three things,
 * each step's place on the crossing (`stand`), and how the boat rides (`ride`).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ROOT, lessonFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';
import {
  RIVER, RIDE, BOAT, PUNT, HOUSES, TREES, LIFE, groundHeight, nearShore, riverPlan, stands,
} from '../../app/src/builders/river-plan.js';

const LESSON = 'evs-ukg-river-crossing';
const STAGE_FILE = path.join(ROOT, 'app', 'stages', 'river.json');

const turned = (degrees) => `0 ${n3(degrees)} 0`;
const sized = (k) => at(k, k, k);
/** Standing on the ground at x, z. */
const stood = (x, z, sink = 0) => at(x, groundHeight(x, z) - sink, z);
/** A thing that is only looked at from far off: no shadow of its own, and no dark patch under it (the ground is already darkened there). */
const FAR = { castShadow: false, contact: false };

const plan = riverPlan();

/* ----------------------------------------------------------- the bridge -- */

// Two lengths of the wooden bridge, end to end from bank to bank.
const { bridge } = RIVER;
const [nx, nz] = bridge.near, [fx, fz] = bridge.far;
const span = Math.hypot(fx - nx, fz - nz);
const heading = (Math.atan2(nx - fx, nz - fz) * 180) / Math.PI;
const along = (t) => [nx + (fx - nx) * t, nz + (fz - nz) * t];
const bridgeAt = (t) => at(along(t)[0], -bridge.sink, along(t)[1]);
// The model is 13 m long; this is how much bigger it must be for two to span the river.
const bridgeScale = span / 2 / 13;

/* ------------------------------------------------------------ the boats -- */

/** The boat at the far side: tied up at the foot of the steps, a little askew. */
const MOORED = { x: 5.1, z: -23.95, turn: 97 };
const mooredLine = (() => {
  const a = (MOORED.turn * Math.PI) / 180, reach = BOAT.halfLong - BOAT.halfWide;
  return [MOORED.x - Math.sin(a) * reach, MOORED.z - Math.cos(a) * reach, MOORED.x + Math.sin(a) * reach, MOORED.z + Math.cos(a) * reach];
})();

/* ------------------------------------------------------------- the land -- */

const spots = (list) => list.map(([x, z, size, turn]) => `${n3(x)} ${n3(z)} ${n3(size)} ${Math.round((turn * 180) / Math.PI)} ${n3(groundHeight(x, z) - 0.15)}`).join(', ');

const props = [
  { build: 'riverbanks', position: '0 0 0', ...FAR },
  {
    build: 'riverwater', position: '0 0 0', ...FAR,
    params: {
      bridge: [nx, nz, fx, fz].map(n3).join(' '),
      bridgeDeck: bridge.deck,
      bridgeWide: n3(0.9 * bridgeScale),
      moored: mooredLine.map(n3).join(' '),
    },
  },
  { build: 'riverside', position: '0 0 0', ...FAR },
  { build: 'ghat', position: '0 0 0', contact: false },
  { build: 'riverlife', position: '0 0 0', ...FAR },

  // The boat the child sits in, and that carries them across.
  { build: 'riverboat', aboard: true, position: at(...BOAT.position), rotation: turned(180), scale: sized(BOAT.scale), contact: false },

  // The near half of the bridge. The far half is the lesson's.
  { model: 'realbridge', position: bridgeAt(0.25), rotation: turned(heading), scale: sized(bridgeScale), ...FAR },

  // The village.
  ...HOUSES.map((h) => ({ model: h.model, position: stood(h.x, h.z, 0.12), rotation: turned(h.turn), scale: sized(h.scale ?? 1), ...FAR })),
  { model: 'realbigjungletree', position: stood(RIVER.banyan.x, RIVER.banyan.z, 0.1), rotation: turned(40), scale: sized(1.12), ...FAR },
  { model: 'realcharpai', position: stood(-3.6, -37.2), rotation: turned(24), scale: sized(1.25), ...FAR },
  ...TREES.map((t) => ({ model: t.model, position: stood(t.x, t.z, 0.1), rotation: turned(t.turn), scale: sized(t.scale), ...FAR })),

  // The woods behind each bank: one light tree, drawn many times.
  { build: 'planted', position: '0 0 0', ...FAR, params: { model: 'realoakfar', spots: spots(plan.woods.far) } },
  { build: 'planted', position: '0 0 0', ...FAR, params: { model: 'realoakfar', spots: spots(plan.woods.near) } },
  { build: 'planted', position: '0 0 0', ...FAR, params: { model: 'realcattail', spots: plan.bulrushes.map(([x, z, size, turn]) => `${n3(x)} ${n3(z)} ${n3(size)} ${Math.round((turn * 180) / Math.PI)} ${n3(RIVER.level - 0.12)}`).join(', ') } },

  // The living things that are models. `riverlife` finds each by its name and moves it.
  ...LIFE.ducks.map((d) => ({ id: d.id, model: 'realduck', position: at(d.round[0], RIVER.level - 0.07, d.round[1]), scale: sized(1.15), ...FAR })),
  ...LIFE.children.map((c) => ({ id: c.id, model: c.model, position: at(c.x, RIVER.ghat.top + 0.02, c.z), rotation: turned(c.turn), scale: sized(c.scale), castShadow: false })),
];

const stage = {
  id: 'river',
  // The same sky as before, turned so its sun stands to the left and a
  // little ahead: the far bank is lit from the side, and the sun's sparkle
  // lies on the water where the child is looking.
  sky: { hdri: 'cloudy.jpg', intensity: 1.1, turn: 186 },
  // No lawn laid under everything: the river has its own ground (`riverbanks`),
  // which goes down under the water and up the far bank.
  sun: { position: '-8.96 12.2 -5.18', color: '#fff1d6', intensity: 1.7 },
  light: { sky: '#dfe7ee', ground: '#6b6a4c', intensity: 0.45 },
  shadows: true,
  // Only what is in the boat throws a real shadow, so the box is small and sharp.
  shadow: { extent: 9, mapSize: 2048, centre: '0 0 -1.5' },
  // The haze is the colour of this sky where it meets the land, so far things fade into the sky and not to a line against it.
  fog: { color: '#c6c8d3', near: 30, far: 210 },
  // The teacher looks from the child's seat.
  start: { position: '0 1.2 0', facing: 0 },
  props,
};

await fs.writeFile(STAGE_FILE, `${JSON.stringify(stage, null, 2)}\n`);

/* ----------------------------------------------------------- the lesson -- */

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const names = Object.fromEntries(old.objects.map((o) => [o.id, o.name]));

const mid = along(0.5), farHalf = along(0.75);
const objects = [
  {
    id: 'bridge', model: 'realbridge',
    position: bridgeAt(0.75), rotation: turned(heading), scale: sized(bridgeScale),
    // The ring lies on the water under the middle of the whole bridge, not of this half of it.
    afloat: { ring: `${n3(mid[0] - farHalf[0])} ${n3(mid[1] - farHalf[1])}`, radius: 4.4 },
    name: names.bridge, ...FAR,
  },
  {
    id: 'boat', build: 'riverboat',
    position: at(MOORED.x, BOAT.position[1], MOORED.z), rotation: turned(MOORED.turn), scale: sized(BOAT.scale),
    afloat: { radius: 3.0, rock: 1.3 },
    name: names.boat, ...FAR,
  },
  {
    // The grown-up in OUR boat: he stands on the bow board and poles us across
    // (builders/riverman.js; where he stands is PUNT.stand in river-plan.js).
    id: 'boatman', build: 'boatman', aboard: true,
    position: at(...PUNT.stand), rotation: turned(PUNT.turn),
    // He stands in the boat's own shadow box, but only the boat throws one: his is the dark patch at his feet.
    name: names.boatman, castShadow: false,
  },
];

const places = stands(old.steps.map((s) => s.duration));
const steps = old.steps.map((step, i) => {
  const { stand, via, ...rest } = step;
  return i ? { ...rest, stand: places[i] } : rest;
});

const { objects: _o, steps: _s, ride: _r, budget: _b, notes: _n, ...head } = old;
const lesson = {
  ...head,
  notes:
    'The child sits in a boat and is taken across a wide, slow river to the steps of a village. Nothing moves in step 1; from step 2 the boat is poled across at half a metre a second and comes to rest at the far steps before the last step. ' +
    'The boatman stands in the bow of the child\'s own boat and poles it along, a stroke to every two and a bit metres, and stands still with his pole down when the boat does; the boat that is pointed at is tied up at the far steps; the bridge is to the left. ' +
    'Laid out by tools/build/river.js from app/src/builders/river-plan.js: change places there. The words, clips and lengths of the steps are not touched by the tool.',
  // How the boat goes: see behaviours/travel.js. Slower than a walk, seconds
  // to get under way, and a float of about a centimetre.
  ride: { pace: RIDE.pace, ease: RIDE.ease, bob: RIDE.bob, bobHz: RIDE.bobHz },
  budget: {
    distinctProps: 14,
    why: 'A river bank is many kinds of thing, each used once or twice: huts, a banyan, palms, bananas, bamboo, a bridge, two boats, ducks and people. Most are light and far away; the count of triangles and of drawing instructions is inside the usual budget.',
  },
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);

console.log(`${path.relative(ROOT, STAGE_FILE)}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps, stands ${places.join(' | ')}`);
console.log(`bridge: ${n3(span)} m, two lengths at ${n3(bridgeScale)}, heading ${n3(heading)}°; near bank at the child ${n3(nearShore(0))} m behind`);
