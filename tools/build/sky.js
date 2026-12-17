#!/usr/bin/env node
/**
 * Lay the sky out round the balloon.
 *
 *   node tools/build/sky.js     rewrites app/lessons/demo/demo-sky.json
 *
 * Two sentences, and the child in the basket of a hot air balloon to hear
 * them: "We are in the balloon. Look down, the ground is far below", and "The
 * clouds are going past us. Turn your head and look all around". It used to be
 * a drawn country with a drawn rainbow. Now it is the real land of the balloon
 * ride (app/stages/balloonsky.json) thirty metres down, with its river, its
 * fields, its village and a bus that goes along the road; clouds that really
 * go past; an eagle that comes and glides beside the basket; more balloons
 * coming up; and a parrot, which lands on the edge of the basket in front of
 * the child, has a look at them and flies off.
 *
 * The land's things are read from the balloon ride's own lesson, so the two
 * always show one country. The words and their clips are the ones the lesson
 * has always had, and are not written here: they stay in its file.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ROOT, lessonFile } from '../lib/paths.js';
import { lessonText, tidy } from '../lib/score.js';
import { at } from '../lib/shelf.js';

const file = path.join(ROOT, 'app', 'lessons', 'demo', 'demo-sky.json');
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const ride = JSON.parse(await fs.readFile(lessonFile('evs-ukg-balloon-ride'), 'utf8'));

/** What lies on the land: everything of the ride's that is down there, with no names or arrows. */
const LAND = ['river', 'fields', 'house1', 'house2', 'house3', 'house4', 'house5', 'house6', 'house7', 'villageTree1', 'villageTree2', 'villageTree3', 'villageTree4', 'villageTree5', 'road'];
const land = LAND.map((id) => {
  const found = ride.objects.find((one) => one.id === id);
  if (!found) throw new Error(`the balloon ride has no "${id}" any more`);
  return structuredClone(found);
});

const thing = (id, model, scale, score, more = {}) => ({ id, model, position: at(...score.path[0].at), scale: `${scale} ${scale} ${scale}`, contact: false, castShadow: false, perform: tidy(score), ...more });
const drawn = (id, build, params, where = '0 0 0') => ({ id, build, contact: false, castShadow: false, params, position: where });

/** The bus comes up the road, in its own half of it, towards the balloon and past below. */
const bus = thing('bus', 'realbus', 1.5, {
  loop: [0, 30],
  path: [
    { t: 0, at: [54.6, -30, -112] }, { t: 5, at: [54.9, -30, -90] }, { t: 10, at: [57.5, -30, -67] }, { t: 15, at: [65, -30, -43] }, { t: 20, at: [75, -30, -10], stop: true },
    // Far back round the bend, where it is a speck, it starts again.
    { t: 20.02, at: [44, -30, -290], size: 0.01, stop: true }, { t: 21, at: [46, -30, -285], size: 1 }, { t: 25, at: [55, -30, -200] }, { t: 30, at: [54.6, -30, -112] },
  ],
});

/** The eagle: up from behind on the right, beside the basket on still wings, and away ahead. */
const eagle = thing('eagle', 'realeagle', 1.6, {
  nose: 180, bank: -0.8, climb: -0.5, bob: { high: 0.12, every: 4.2 }, loop: [0, 24],
  moves: { fly: { clip: 'motion4', from: 0, to: 3.25, speed: 2.6 }, soar: { clip: 'motion4', from: 2.15, to: 2.4, speed: 0.12, back: true } },
  path: [
    { t: 0, at: [7.5, 0.2, -5] }, { t: 2.5, at: [5.2, 1.2, -7.2] }, { t: 5.5, at: [3.4, 1.9, -8.2] }, { t: 8.5, at: [-0.5, 2.3, -8.8] }, { t: 11.5, at: [-5, 2.8, -11] },
    { t: 15, at: [-10, 4.5, -20] }, { t: 18.5, at: [0, 5, -32] }, { t: 21.5, at: [11, 2, -22] }, { t: 24, at: [7.5, 0.2, -5] },
  ],
  play: [{ t: 0, move: 'fly' }, { t: 2.2, move: 'soar', fade: 0.6 }, { t: 11, move: 'fly', fade: 0.6 }, { t: 16, move: 'soar', fade: 0.6 }, { t: 21, move: 'fly', fade: 0.6 }],
});

/** The parrot: in from the left, down on the front edge of the basket, a look at the child with its wings half open, and off again. */
const RIM = { x: 0.34, y: 0.755, z: -0.93 };
const FEET = -0.41 * 1.15;
const parrot = thing('parrot', 'realparrot', 1.15, {
  loop: [0, 20],
  moves: {
    fly: { clip: 'Land', from: 0.73, to: 1.46, speed: 2.1, back: true }, fold: { clip: 'Land', from: 1.46, to: 2.35, speed: 1.5, once: true },
    sit: { clip: 'Land', from: 2.4, to: 2.9, speed: 0.4, back: true }, open: { clip: 'Land', from: 0.1, to: 1.0, speed: 1, once: true },
  },
  path: [
    { t: 0, at: [-5.5, 2.4 + FEET, -6], yaw: 60 }, { t: 1.6, at: [-2, 1.9 + FEET, -3.2], yaw: 52 }, { t: 2.8, at: [RIM.x - 0.3, RIM.y + 0.35 + FEET, RIM.z - 0.5], yaw: 30 },
    { t: 3.2, at: [RIM.x, RIM.y + FEET, RIM.z], yaw: 12, pitch: -12, stop: true }, { t: 3.7, at: [RIM.x, RIM.y + FEET, RIM.z], yaw: 4, stop: true },
    { t: 5.5, at: [RIM.x, RIM.y + FEET, RIM.z], yaw: -24, stop: true }, { t: 7.5, at: [RIM.x, RIM.y + FEET, RIM.z], yaw: 20, stop: true }, { t: 10.4, at: [RIM.x, RIM.y + FEET, RIM.z], yaw: 110, stop: true },
    { t: 12.2, at: [3.4, 1.9 + FEET, -3.4], yaw: 118 }, { t: 15, at: [9, 3.6 + FEET, -10], yaw: 170 }, { t: 17.6, at: [0, 4 + FEET, -14], yaw: 270 }, { t: 20, at: [-5.5, 2.4 + FEET, -6], yaw: 420 },
  ],
  play: [{ t: 0, move: 'fly' }, { t: 3.1, move: 'fold', fade: 0.15 }, { t: 3.8, move: 'sit' }, { t: 7.8, move: 'open', fade: 0.25 }, { t: 8.9, move: 'fold', fade: 0.3 }, { t: 9.6, move: 'sit' }, { t: 10.4, move: 'fly', fade: 0.2 }],
  calls: 8,
}, { sound: 'parrot.mp3' });

/** More balloons, going up slowly, each on its own breath of wind. */
const balloon = (id, x, y, z, scale, late) => thing(id, 'realballoon', scale, {
  loop: [0, 40], bob: { high: 0.35, every: 7 + late },
  path: [{ t: 0, at: [x, y, z], yaw: late * 60, stop: true }, { t: 20, at: [x + 2.5, y + 5, z + 2], yaw: late * 60 + 14, stop: true }, { t: 40, at: [x, y, z], yaw: late * 60, stop: true }],
});

const always = [
  ...land, bus,
  drawn('clouds', 'cloudpast', { clouds: 16, puffs: 16, speed: 2.4, seed: 5 }),
  balloon('balloon1', -17, -7, -38, 1.3, 1), balloon('balloon2', 21, 1, -62, 1.5, 2), balloon('balloon3', -38, 6, -95, 1.7, 3),
];
/** What each step has besides: the bird on the basket while the child looks down over its edge, and the eagle when they look all round. */
const EXTRA = [[parrot], [eagle]];
/** How long a step stays up, in milliseconds. */
const LENGTH = [14000, 16000];

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'balloonsky',
  notes:
    'Up in a hot air balloon, over the real land of the balloon ride lesson: its river, fields and village thirty metres down and a bus going along the road. Clouds go past on both sides (cloudpast), never through the basket. ' +
    'On the first step a parrot lands on the edge of the basket in front of the child, opens its wings and flies off; on the second an eagle glides beside them. ' +
    'The child is never moved. The words and their clips are the ones the lesson has always had. Written by tools/build/sky.js: change the layout there.',
  budget: {
    triangles: 260000, drawCalls: 190,
    why: 'The village under the balloon (seven houses, five trees), three balloons and two birds. All of it but the birds and the basket is twenty metres away or more.',
  },
  objects: [...always, ...EXTRA.flat()],
  steps: old.steps.map((step, i) => ({ duration: LENGTH[i], script: step.script, audio: step.audio, show: [...always, ...EXTRA[i]].map((one) => one.id) })),
};
await fs.writeFile(file, lessonText(lesson));
console.log(`${path.relative(ROOT, file)}: ${lesson.objects.length} objects, ${lesson.steps.length} steps`);
