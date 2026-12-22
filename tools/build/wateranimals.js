#!/usr/bin/env node
/**
 * Lay the water animals lesson out on the sea bed.
 *
 *   node tools/build/wateranimals.js     rewrites app/lessons/eng-nur-water-animals.json
 *
 * The lesson is a dive: "Hello kids!", then ONE animal at a time with its name
 * in the water over it, and the voice says what it is and one thing about it.
 * Ten animals, eleven steps. There is no board: the place is the floor of a
 * shallow sea (app/stages/seabed.json).
 *
 * ## The animal does what the voice says
 *
 * Every animal used to hang in the water over the same boulder, swimming on
 * the spot. But what a child wants to know about a fish is where it is going.
 * So now each one lives here, and shows what is said of it:
 *
 *   fish       three of them weave round the boulder and the coral, and the
 *              first comes up to have a look at the child
 *   turtle     glides across and tips its back to the child: the hard shell
 *   dolphin    blows a ring of bubbles, goes round, and swims through it
 *   whale      comes over, twelve metres long, its shadow crossing the sand
 *   octopus    sits on the boulder with its eight arms waving, jumps off it,
 *              opens them all like a parachute and comes down again
 *   crab       runs along the sand, sideways, and waves its big claw
 *   starfish   holds on to the boulder, and a gold line draws the star it is
 *   seahorse   upright among the weed, rocking along like a horse at a trot
 *   shark      comes out of the blue and past at a slant, its mouth open: the teeth
 *   jellyfish  pulses up through the water, opening and shutting
 *
 * What each does is a score of places and moves in seconds of its step (see
 * app/src/behaviours/perform.js). Its name is said in the first second and a
 * half and the one fact about it from then to the fifth second, so each score
 * has the animal in front of the child at second 0 and doing its fact from
 * second 2. Most then go round again for as long as the step is held.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`). Marathi
 * and Odia come from raw/translations/, as they do for every lesson. A clip is
 * named after its step (eng-nur-water-animals-s07.mp3), so adding or moving a
 * step means recording again from that step on. The words are the ones the
 * lesson had before this layout, so their recordings still fit.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { WATER_COLOURS, seabedPlan } from '../../app/src/builders/water-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { lessonText, round, tidy } from '../lib/score.js';
import { at, cap, n3 } from '../lib/shelf.js';

const LESSON = 'eng-nur-water-animals';

const plan = seabedPlan();
const rock = plan.stand;
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/* --------------------------------------------------- how they are made up -- */

/** An animal with its part to play. `long` is how many metres its longest side is here. */
function animal(id, model, long, score, more = {}) {
  const size = library[model];
  if (!size) throw new Error(`${model} is not in the library`);
  const k = n3(long / Math.max(size.width, size.height, size.depth));
  return {
    id, model, position: at(...score.path[0].at), scale: `${k} ${k} ${k}`, contact: false,
    perform: tidy(score),
    ...more,
  };
}

/** A thing that is light or air or water, and stands on nothing. */
const drawn = (id, build, params, x = 0, y = 0, z = 0, rotation) => ({ id, build, contact: false, castShadow: false, params, position: at(x, y, z), ...(rotation ? { rotation } : {}) });

/**
 * A round that closes on itself: through `points` (each `[x, y, z, more]`,
 * the same time apart) in `period` seconds, as places twice a second. `late`
 * starts an animal that many seconds further on, so two can follow each other
 * on one round. `off` moves the whole round a little.
 */
function circuit(points, period, { late = 0, off = [0, 0, 0] } = {}) {
  const n = points.length;
  const get = (i, k) => points[((i % n) + n) % n][k];
  const value = (u, k) => {
    const s = u * n, i = Math.floor(s), f = s - i;
    const [a, b, c, d] = [get(i - 1, k), get(i, k), get(i + 1, k), get(i + 2, k)];
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  };
  const STEPS = Math.round(period * 2);
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = (i / STEPS) * period, u = (((t + late) / period) % 1 + 1) % 1;
    return { t, at: [0, 1, 2].map((k) => value(u, k) + off[k]) };
  });
}

/** Set something more at every place of a round between two seconds, easing in and out (a roll, a pitch). */
function during(path, from, to, set, soft = 0.8) {
  return path.map((p) => {
    const there = Math.max(0, Math.min(1, Math.min((p.t - from) / soft, (to - p.t) / soft)));
    if (there <= 0) return p;
    const eased = there * there * (3 - 2 * there);
    return { ...p, ...Object.fromEntries(Object.entries(set).map(([k, v]) => [k, round(v * eased)])) };
  });
}

/* --------------------------------------------------------- their parts -- */

/** The clownfish's round: in front of the boulder close to the child, round the coral, behind, and back. */
const REEF = [[-0.9, 1.35, -3.0], [0.1, 1.3, -2.75], [1.1, 1.42, -3.0], [2.3, 1.25, -4.1], [2.6, 1.05, -6.2], [1.0, 1.5, -7.2], [-1.2, 1.25, -6.6], [-2.5, 1.0, -5.1], [-2.0, 1.2, -3.8]];
const SWIM = { swim: { clip: 'swim cycle', speed: 1.5 } };
function fish(id, long, late, off) {
  const path = circuit(REEF, 12.6, { late, off });
  return animal(id, 'realclownfish', long, { loop: [0, 12.6], bank: 0.4, climb: 0.5, bob: { high: 0.03, every: 1.7 }, path, moves: SWIM, play: [{ t: 0, move: 'swim' }] });
}
/** The first fish stops in front of the child and looks straight at it, as they do. */
function boldFish(id) {
  const there = [0.15, 1.28, -2.45];
  const path = [
    { t: 0, at: [-1.5, 1.45, -3.5], yaw: 72 },
    { t: 1.0, at: [-0.5, 1.36, -2.95], yaw: 66 },
    { t: 1.9, at: [0.1, 1.28, -2.6], yaw: 40 },
    { t: 2.4, at: there, yaw: 6, stop: true },
    { t: 3.0, at: [there[0] + 0.03, 1.32, there[2] + 0.04], yaw: -14, roll: 8, stop: true },
    { t: 3.6, at: [there[0] - 0.02, 1.26, there[2]], yaw: 16, roll: -8, stop: true },
    { t: 4.1, at: there, yaw: 40, stop: true },
    { t: 5.0, at: [1.0, 1.4, -2.95], yaw: 98 },
    { t: 6.2, at: [2.3, 1.25, -4.2] },
    { t: 7.6, at: [2.3, 1.1, -6.2] },
    { t: 9.0, at: [0.7, 1.5, -7.1] },
    { t: 10.4, at: [-1.4, 1.25, -6.4] },
    { t: 11.8, at: [-2.4, 1.2, -5.0] },
    { t: 13.0, at: [-1.5, 1.45, -3.5], yaw: 432 },
  ];
  return animal(id, 'realclownfish', 1.35, { loop: [0, 13], bank: 0.4, path, moves: SWIM, play: [{ t: 0, move: 'swim' }] });
}

/** The turtle: in from the left, across in front, its back tipped to the child while the voice speaks of the shell. */
const TURTLE = [[-1.7, 1.75, -3.6], [0.1, 1.5, -3.15], [2.0, 1.75, -3.8], [3.6, 2.2, -5.6], [2.8, 2.5, -8.6], [0, 2.4, -9.8], [-2.8, 2.3, -8.6], [-3.6, 2.0, -5.6]];
const turtleSwim = { swim: { clip: 'Armature|Tortue Anim', speed: 1.35 } };
function turtle(id, long = 1.75, late = 0) {
  const path = circuit(TURTLE, 18, { late });
  return animal(id, 'realturtle', long, { loop: [0, 18], bank: 0.35, climb: 0.6, path: late ? path : during(path, 0.6, 5.6, { roll: 34 }), moves: turtleSwim, play: [{ t: 0, move: 'swim' }] });
}

/** The dolphin: past the child, back round, and through the ring it blew. Round and round, every twelve seconds. */
const RING = { x: 0.35, y: 1.6, z: -4.1, yaw: 62, lap: 12, blown: 1.0, through: 4.35 };
function dolphin(id) {
  const way = (RING.yaw * Math.PI) / 180;
  const along = (d, up = 0) => [RING.x + Math.sin(way) * d, RING.y - 0.42 + up, RING.z + Math.cos(way) * d];
  const path = [
    { t: 0, at: [-1.9, 1.3, -3.9] },
    { t: 0.9, at: [-0.2, 1.45, -3.3] },
    { t: 1.7, at: [1.7, 1.5, -3.7] },
    { t: 2.3, at: [2.7, 1.55, -5.1] },
    { t: 2.9, at: [1.6, 1.6, -6.9] },
    { t: 3.5, at: [-0.9, 1.55, -6.5] },
    { t: 3.95, at: along(-1.75) },
    { t: RING.through, at: along(0) },
    { t: 4.75, at: along(1.75) },
    { t: 5.5, at: [3.5, 1.9, -3.9] },
    { t: 6.6, at: [4.7, 2.3, -6.6] },
    { t: 8.0, at: [2.6, 2.7, -9.4] },
    { t: 9.6, at: [-1.8, 2.5, -9.2] },
    { t: 11.0, at: [-3.5, 1.7, -6.4] },
    { t: RING.lap, at: [-1.9, 1.3, -3.9] },
  ];
  return animal(id, 'realdolphin', 2.5, { loop: [0, RING.lap], bank: 0.55, climb: 0.8, path, moves: { swim: { clip: 'Take 001', speed: 1.7 } }, play: [{ t: 0, move: 'swim' }] });
}

/** The whale: twelve metres of it, across the whole view and away into the blue, and back. */
const WHALE = [[4.5, 2.6, -9.6], [-1.5, 2.3, -8.7], [-7.5, 2.9, -10], [-12.5, 4.2, -15], [-10, 5, -22], [0, 5, -25], [10, 4.4, -22], [12.5, 3.4, -15]];
const whale = (id) => animal(id, 'realwhale', 12, { loop: [0, 34], bank: 0.3, climb: 0.6, path: circuit(WHALE, 34), moves: { swim: { clip: 'Take 001', speed: 0.8 } }, play: [{ t: 0, move: 'swim' }] });

/** The octopus: at home on the boulder, up off it with a push, and down again with every arm spread. */
function octopus(id) {
  const home = [rock.x, rock.top - 0.02, rock.z + 0.1];
  return animal(id, 'realoctopus', 1.85, {
    loop: [0, 9],
    path: [
      { t: 0, at: home, yaw: 206, stop: true },
      { t: 1.5, at: home, yaw: 196, stop: true },
      { t: 1.85, at: [home[0], home[1] - 0.06, home[2]], yaw: 196, size: 0.94, stop: true },
      { t: 2.6, at: [home[0] + 0.1, home[1] + 0.55, home[2] + 0.2], yaw: 182, size: 1.02, stop: true },
      { t: 4.6, at: [home[0] + 0.05, home[1] + 0.12, home[2] + 0.05], yaw: 214, size: 1.08 },
      { t: 5.1, at: home, yaw: 218, size: 1, stop: true },
      { t: 9, at: home, yaw: 206, stop: true },
    ],
  }, { flex: { kind: 'arms', from: 0.07, to: 0.3, amount: 0.05, period: 2.6, tint: '2.6 1.75 1.6' } });
}

/** The crab: it looks at the child and runs to one side, and then to the other. It never turns the way it goes: that is the joke of a crab. */
function crab(id, z = -2.85, long = 1.05, late = 0) {
  const run = [];
  const go = (t, from, to) => { run.push({ t, at: [from, 0.02, z], yaw: 0, stop: true }, { t: t + 1.15, at: [to, 0.02, z + 0.06], yaw: 0, stop: true }); };
  run.push({ t: 0, at: [-0.95, 0.02, z], yaw: 4, stop: true });
  go(1.3 + late, -0.95, 0.35); go(2.75 + late, 0.35, 1.45); go(5.3 + late, 1.45, 0.1); go(6.7 + late, 0.1, -0.95);
  run.push({ t: 9 + late, at: [-0.95, 0.02, z], yaw: 4, stop: true });
  const dance = { scuttle: { clip: 'Dance', speed: 3.6 }, wave: { clip: 'Dance', speed: 0.85 } };
  return animal(id, 'realcrab', long, {
    loop: [0, 9 + late], bob: { high: 0.012, every: 0.21 }, path: run, moves: dance,
    play: [{ t: 0, move: 'wave' }, { t: 1.3 + late, move: 'scuttle', fade: 0.15 }, { t: 3.95 + late, move: 'wave', fade: 0.2 }, { t: 5.3 + late, move: 'scuttle', fade: 0.15 }, { t: 7.9 + late, move: 'wave', fade: 0.2 }],
  });
}

/** The starfish: holding on to the face of the boulder, its arms curling a little, creeping round by a finger's breadth. */
const STAR = { long: 1.5, x: 0, y: 1.42, z: -3.75, lean: -14 };
function starfish(id, spot = STAR, yaw = 0) {
  const { x, y, z, lean, long } = spot;
  const foot = y - long / 2;
  return animal(id, 'realstarfish', long, {
    path: [{ t: 0, at: [x, foot, z], yaw, pitch: lean, stop: true }, { t: 6, at: [x, foot + 0.015, z], yaw, pitch: lean, stop: true }, { t: 12, at: [x, foot, z], yaw, pitch: lean, stop: true }],
    loop: [0, 12],
  }, { flex: { kind: 'curl', from: 0.006, to: 0.027, at: '0 0.025', amount: 0.0028, period: 4.6, tint: '1.75 0.82 0.5' } });
}

/** The seahorse: side on, so the horse's head is plain, rocking along as a horse does at a slow trot, with its tail curled. */
function seahorse(id, x, z, { long = 1.35, late = 0, face = 90, roam = 0.42 } = {}) {
  const path = [];
  // A trot: up and forward, down and back, once a second.
  const BEATS = 12;
  for (let i = 0; i <= BEATS * 2; i += 1) {
    const t = i * 0.5, along = Math.sin(((t + late) / BEATS) * Math.PI * 2) * roam;
    const side = face > 0 ? 1 : -1;
    path.push({ t, at: [x + side * along, 0.72 + (i % 2 ? 0.14 : 0), z], yaw: face - 12 * side, pitch: i % 2 ? -11 : 9, stop: true });
  }
  return animal(id, 'realseahorse', long, { loop: [0, BEATS], path, moves: { sway: { clip: 'ArmatureAction', speed: 1.1 } }, play: [{ t: 0, move: 'sway' }] });
}

/**
 * The shark: out of the blue on the left, across in front at a slant with its
 * mouth open, so its teeth are seen as they are spoken of, and away to the
 * right. It is never coming at the child: it passes, three and a half metres off.
 */
const SHARK = [[-3.2, 1.65, -6.9], [-1.1, 1.4, -5.0], [0.9, 1.32, -3.95], [3.1, 1.6, -4.1], [5.3, 2.2, -7], [4, 2.8, -11.5], [-0.8, 2.9, -13], [-4.6, 2.4, -10.5]];
const shark = (id) => animal(id, 'realshark', 3.4, {
  loop: [0, 17], bank: 0.4, climb: 0.6, path: circuit(SHARK, 17),
  moves: { swim: { clip: 'Swim', from: 0, to: 1.3, speed: 1.2, back: true }, open: { clip: 'Swim', from: 1.95, to: 2.95, speed: 0.8, back: true } },
  play: [{ t: 0, move: 'swim' }, { t: 1.2, move: 'open', fade: 0.5 }, { t: 5.4, move: 'swim', fade: 0.6 }],
});

/**
 * A jellyfish: each time it shuts it goes up, and while it opens it sinks a
 * little. One beat of the model's own movement is a hair over two seconds.
 * (It was modelled lying over to one side; the pitch and the roll stand it up
 * with its umbrella on top.)
 */
const BEAT = 2.083;
function jellyfish(id, x, z, { long = 1.35, low = 0.5, beats = 4, late = 0, climb = 0.15 } = {}) {
  const path = [];
  const tip = { pitch: -40, roll: -30 };
  for (let i = 0; i < beats; i += 1) {
    const t = i * BEAT, up = low + i * climb;
    path.push({ t, at: [x + Math.sin(i * 1.3 + late) * 0.08, up, z], yaw: i * 14, ...tip }, { t: t + 0.75, at: [x + Math.sin(i * 1.3 + 0.6 + late) * 0.08, up + climb * 1.25, z], yaw: i * 14 + 6, ...tip });
  }
  // And down again, open, like a parachute.
  const top = beats * BEAT;
  path.push({ t: top, at: [x, low + beats * climb, z], yaw: beats * 14, ...tip }, { t: top + BEAT * 2, at: path[0].at, yaw: 0, ...tip, stop: true });
  return animal(id, 'realjellyfish', long, {
    loop: [0, top + BEAT * 2], path,
    moves: { beat: { clip: 'Object_0', speed: 1 }, open: { clip: 'Object_0', from: 0, to: 0.3, speed: 0.6 / (BEAT * 2), back: true } },
    play: [{ t: 0, move: 'beat' }, { t: top, move: 'open', fade: 0.5 }],
  });
}

/* -------------------------------------------------------------- the steps -- */

/**
 * The ten animals, in the order the lesson says them. The colour of each name
 * is in water-plan.js. `say` is the line the voice speaks. `sign` moves the
 * name from its usual place.
 */
const ANIMALS = [
  {
    id: 'fish', word: 'FISH', hindi: 'मछली',
    cast: () => [boldFish('fish'), fish('fish2', 0.8, 5.6, [0.1, 0.4, 0]), fish('fish3', 0.65, 7.9, [-0.2, 0.1, -0.2]), drawn('fishBubbles', 'bubbletrail', { of: 'fish', count: 14, up: 0.36, forward: 0.55, size: 0.07, during: '2.3 4.4' })],
    say: { en: 'This is a fish. The fish swims in the water.', hi: 'यह मछली है। मछली पानी में तैरती है।' },
  },
  { id: 'turtle', word: 'TURTLE', hindi: 'कछुआ', cast: () => [turtle('turtle'), drawn('turtleBubbles', 'bubbletrail', { of: 'turtle', count: 10, up: 0.35, forward: 0.9, size: 0.06 })], say: { en: 'This is a turtle. The turtle has a hard shell on its back.', hi: 'यह कछुआ है। कछुए की पीठ पर कड़ा खोल होता है।' } },
  {
    id: 'dolphin', word: 'DOLPHIN', hindi: 'डॉल्फ़िन', sign: { y: 0.25 },
    cast: () => [
      dolphin('dolphin'),
      drawn('dolphinRing', 'bubblering', { from: RING.blown, to: RING.through + 0.1, every: RING.lap, wide: 1.75 }, RING.x, RING.y, RING.z, `0 ${RING.yaw} 0`),
      drawn('dolphinBubbles', 'bubbletrail', { of: 'dolphin', count: 34, up: 0.6, forward: 1, life: 2.2 }),
    ],
    say: { en: 'This is a dolphin. The dolphin is very clever.', hi: 'यह डॉल्फ़िन है। डॉल्फ़िन बहुत समझदार होती है।' },
  },
  {
    id: 'whale', word: 'WHALE', hindi: 'व्हेल', sign: { y: -2.45, z: 1.65, most: 0.5, card: 0.36 },
    cast: () => [whale('whale'), fish('whaleFish', 0.5, 0, [0.6, 0, 0.1]), fish('whaleFish2', 0.42, 11.6, [0.4, 0.2, 0])],
    say: { en: 'This is a whale. The whale is the biggest animal of all.', hi: 'यह व्हेल है। व्हेल सबसे बड़ा जानवर है।' },
  },
  { id: 'octopus', word: 'OCTOPUS', hindi: 'ऑक्टोपस', sign: { y: 0.35 }, cast: () => [octopus('octopus'), drawn('octopusBubbles', 'bubbletrail', { of: 'octopus', count: 26, up: 0.2, forward: 0, size: 0.1, life: 2, during: '1.85 2.9' })], say: { en: 'This is an octopus. It has eight arms.', hi: 'यह ऑक्टोपस है। इसकी आठ भुजाएँ हैं।' } },
  { id: 'crab', word: 'CRAB', hindi: 'केकड़ा', sign: { y: -0.9 }, cast: () => [crab('crab')], say: { en: 'This is a crab. The crab walks sideways.', hi: 'यह केकड़ा है। केकड़ा टेढ़ा चलता है।' } },
  {
    id: 'starfish', word: 'STARFISH', hindi: 'तारा मछली', sign: { y: -0.15 },
    cast: () => [starfish('starfish'), drawn('starfishLine', 'starline', { radius: STAR.long * 0.66, turn: 8, from: 1.9 }, STAR.x, STAR.y, STAR.z + 0.12, `${STAR.lean} 0 0`)],
    say: { en: 'This is a starfish. It looks like a star.', hi: 'यह तारा मछली है। यह तारे जैसी दिखती है।' },
  },
  {
    id: 'seahorse', word: 'SEAHORSE', hindi: 'समुद्री घोड़ा',
    cast: () => [seahorse('seahorse', 0, -3.0), seahorse('seahorse2', 2.35, -4.9, { long: 0.95, late: 3, face: -90 }), seahorse('seahorse3', -2.5, -5.0, { long: 0.85, late: 7 })],
    say: { en: 'This is a seahorse. It looks like a little horse.', hi: 'यह समुद्री घोड़ा है। यह छोटे घोड़े जैसा दिखता है।' },
  },
  { id: 'shark', word: 'SHARK', hindi: 'शार्क', sign: { y: 0.1 }, cast: () => [shark('shark')], say: { en: 'This is a shark. The shark has sharp teeth.', hi: 'यह शार्क है। शार्क के दाँत नुकीले होते हैं।' } },
  {
    id: 'jellyfish', word: 'JELLYFISH', hindi: 'जेलीफ़िश', sign: { y: 0.3 },
    cast: () => [jellyfish('jellyfish', 0, -3.1), jellyfish('jellyfish2', -2.6, -6, { long: 1.1, low: 1.0, late: 2, beats: 5 }), jellyfish('jellyfish3', 2.9, -6.6, { long: 0.95, low: 0.8, late: 4, beats: 6, climb: 0.2 })],
    say: { en: 'This is a jellyfish. The jellyfish looks like an umbrella.', hi: 'यह जेलीफ़िश है। जेलीफ़िश छाते जैसी दिखती है।' },
  },
];

/** The step that says hello: the sea with everybody in it going about their own business. */
const HELLO = {
  word: 'WATER ANIMALS', hindi: 'पानी के जानवर',
  cast: () => [
    turtle('helloTurtle', 1.4, 17.2),
    fish('helloFish', 0.95, 0.4, [0, -0.1, 0]), fish('helloFish2', 0.7, 11.8, [0, 0.15, 0]), fish('helloFish3', 0.6, 5.5, [0.1, 0.2, 0]),
    crab('helloCrab', -2.95, 0.85),
    starfish('helloStarfish', { long: 0.8, x: 0.35, y: 0.95, z: -3.55, lean: -30 }),
    seahorse('helloSeahorse', 2.1, -3.9, { long: 1, face: -90 }),
  ],
  say: { en: 'Hello kids! Today we will learn the names of water animals.', hi: 'नमस्ते बच्चो! आज हम पानी के जानवरों के नाम सीखेंगे।' },
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 7500, animal: 8500 };

/**
 * The checker adds up every model the lesson places, and twice over because
 * the place has sun shadows. This lesson places ten animals, their companions
 * and a hello full of them, and shows one step's at a time. The sea bed also
 * needs more models than the four a place is allowed: see `why`.
 */
const BUDGET = {
  triangles: 420000,
  drawCalls: 190,
  distinctProps: 8,
  why:
    'Every animal of every step is placed, but a step shows one of them with its companions; the checker counts them all at once, and twice over because the sea bed has light and shadow from the surface. ' +
    'The most on show at once is the three jellyfish, about 37,000 triangles. ' +
    'More than four models stand on the sea bed (a boulder, pebbles, three corals, waving weed and so on): a sea floor that is only sand is a desert, ' +
    'and the scattered weed and small coral are one batch each. Together they are about 4 MB.',
};

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const sign = signs(font, plan);
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

function shown(name, cast, say, length) {
  objects.push(...name, ...cast);
  step(say, length, { show: [...name, ...cast].map((one) => one.id) });
}

// "Hello kids!": the title, over the sea with everybody in it.
shown(sign('Hello', HELLO.word, HELLO.hindi, WATER_COLOURS.hello), HELLO.cast(), HELLO.say, LENGTH.hello);
// "This is a dolphin. The dolphin is very clever.": the one animal, showing it, and its name over it.
for (const one of ANIMALS) shown(sign(cap(one.id), one.word, one.hindi, WATER_COLOURS[one.id], one.sign), one.cast(), one.say, LENGTH.animal);

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'seabed',
  notes:
    'Ten water animals on the floor of a shallow sea, one at a time, each going about its life and showing what the voice says of it. ' +
    '"Hello kids!" first, with several of them at home. Then the fish comes up to look at the child; the turtle tips its shell to them; the dolphin blows a ring of bubbles and swims through it; ' +
    'the whale, twelve metres long, passes with its shadow on the sand; the octopus jumps off its rock and opens its eight arms; the crab runs sideways; a gold line draws the star the starfish is; ' +
    'the seahorse trots; the shark goes past with its mouth open; the jellyfish pulses up through the water. ' +
    'Every movement runs on the lesson\'s clock: it is the same on every headset and stops on Pause (app/src/behaviours/perform.js). ' +
    'Words and layout both come from tools/build/wateranimals.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, lessonText(lesson));
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
