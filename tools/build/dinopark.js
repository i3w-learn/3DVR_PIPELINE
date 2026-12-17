#!/usr/bin/env node
/**
 * Lay the dinosaur park out.
 *
 *   node tools/build/dinopark.js     rewrites app/stages/dinopark.json
 *                                    and app/lessons/evs-ukg-dinosaur-park.json
 *
 * A valley of ferns and palms with a smoking mountain at the end of it, seen
 * from behind a low rope rail. First the whole park, far off in the mist;
 * then one dinosaur at a time, near enough to be seen well, doing what the
 * voice says of it. And all the way through, on the child's own side of the
 * rail, a nest with three eggs in it, one of them with a crack that grows.
 *
 *   volcano       goes off in a fountain of sparks; later ash drifts down
 *   Triceratops   walks out of the trees, tosses its three horns, and eats
 *   Stegosaurus   walks past from end to end, its plates against the sky
 *   Parasaurolophus  comes up with its crest held high, two more behind it
 *   Apatosaurus   the puddle shivers, again and again; then the long neck
 *                 comes over the trees, and the rest of it goes on and on
 *   T-Rex         two palms lean apart and it looks out; it opens its mouth,
 *                 to one side, so the teeth are seen; and it walks on
 *   Pachycephalosaurus  knocks on a boulder with its helmet until it rolls
 *   Velociraptor  is across before one can point, and leaves feathers behind
 *   Pteranodon    its shadow comes over the grass first; then it does
 *   the bones     the earth is brushed off a skeleton, horns and all;
 *                 and then, behind the child's back so to speak, the egg opens
 *
 * ## It is locked, and it stays gentle
 *
 * `gate` is the lesson's own and is copied through untouched: it needs a trial
 * with real children. So: no animal is bigger than it was, none comes nearer
 * than the rail allows (the T-Rex stays fifteen metres off), none runs at the
 * child or looks straight at them with its mouth open, and nothing happens
 * suddenly close by.
 *
 * What each animal does is a score in seconds of its step (see
 * app/src/behaviours/perform.js). The ones whose models came without a walk
 * (Triceratops, Parasaurolophus, Apatosaurus) are moved by the score and walk
 * on their own planted feet (behaviours/legwalk.js).
 *
 * The words are the lesson's own and are not touched here: the steps keep
 * their script and their clips, in their order.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { DINO_COLOURS, dinoPlan } from '../../app/src/builders/dino-plan.js';
import { loadFont } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText, round, tidy } from '../lib/score.js';
import { at, cap } from '../lib/shelf.js';

const LESSON = 'evs-ukg-dinosaur-park';
const STAGE = 'dinopark';

const plan = dinoPlan();
const { nest, puddle, crater, dig, hatch } = plan;
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

/* -------------------------------------------------------- the animals -- */

/** Each animal's model and size. The sizes are the ones the lesson has always had: they are part of what is to be tried with children. */
const MODEL = {
  triceratops: ['realtriceratops', 0.94], stegosaurus: ['realstegosaurus', 0.75], parasaur: ['realparasaur', 0.83], apatosaurus: ['realapatosaurus', 1.35],
  trex: ['realtrex', 0.875], pachy: ['realpachy', 1], raptor: ['realraptor', 1], pteranodon: ['realpteranodon', 1],
};
/** The bones to walk on, for the three whose models have no walk (names as their files have them). */
const LEGS = {
  triceratops: {
    hips: 'Bone.001_L.001_10, Bone.001_R.001_14, Bone_L.001_27, Bone_R.001_31', knees: 'Bone.001_L.002_9, Bone.001_R.002_13, Bone_L.002_26, Bone_R.002_30',
    feet: 'foot_fr_8, foot_fl_12, foot_br_25, foot_bl_29', root: 'Bone_33', neck: 'Bone.002_7, Bone.003_5', tail: 'Bone.010_24, Bone.011_23, Bone.012_22, Bone.013_21, Bone.014_20, Bone.015_19', jaw: 'jaw_4',
    neckSway: 3.5, tailSway: 2.4, jawOpen: 9, grazeEvery: 9, grazeDip: 9,
  },
  parasaur: {
    hips: 'FrontLeg.L_24, FrontLeg.R_21, BackLeg.L_5, BackLeg.R_2', knees: 'FrontUpLeg.L_23, FrontUpLeg.R_20, BackUpLeg.L_4, BackUpLeg.R_1', feet: 'FrontLowLeg.L_22, FrontLowLeg.R_19, BackLowLeg.L_3, BackLowLeg.R_0',
    root: 'Body_25', neck: 'Shoulders_16, Neck_15, Head_14', tail: 'Tail1_10, Tail2_9, Tail3_8, Tail4_7, Tail5_6', neckSway: 3, tailSway: 3, jawOpen: 0, grazeEvery: 40, grazeDip: 4,
  },
  apatosaurus: old.objects.find((o) => o.id === 'apatosaurus').legwalk,
};
const MOVES = {
  stegosaurus: { walk: { clip: 'Walk', speed: 0.72 }, eat: { clip: 'Eat', speed: 0.55, back: true } },
  trex: { walk: { clip: 'run', speed: 0.5 }, look: { clip: 'idle', speed: 0.7 }, show: { clip: 'roar', from: 2.3, to: 5.9, speed: 0.6, once: true } },
  pachy: { walk: { clip: 'Walk', speed: 0.85 }, stand: { clip: 'IdleA', speed: 0.7 }, bow: { clip: 'EatLow', from: 0.2, to: 1.1, speed: 1.2, once: true } },
  raptor: { run: { clip: 'Walk', speed: 3.1 }, stand: { clip: 'Idle_01', speed: 0.6 }, sniff: { clip: 'Sniff', speed: 0.7 } },
  pteranodon: { fly: { clip: 'flying', from: 1.6, to: 6.4, speed: 2.6 }, soar: { clip: 'flying', from: 7.4, to: 9.6, speed: 0.6, back: true } },
};

/** An animal with its part to play. */
function dino(id, kind, score, more = {}) {
  const [model, size] = MODEL[kind];
  if (!library[model]) throw new Error(`${model} is not in the library`);
  const k = round(size * (more.grow ?? 1));
  const { grow: _, ...rest } = more;
  const moves = score.play ? Object.fromEntries(Object.entries(MOVES[kind]).filter(([name]) => score.play.some((p) => p.move === name))) : undefined;
  return {
    id, model, position: at(...score.path[0].at), scale: `${k} ${k} ${k}`, contact: false,
    perform: { ...(moves ? { moves } : {}), ...tidy(score) },
    ...(LEGS[kind] && !score.play ? { legwalk: LEGS[kind] } : {}), ...rest,
  };
}
/** Something drawn in the headset, that stands on nothing and throws no shadow. */
const drawn = (id, build, params = {}, position = '0 0 0') => ({ id, build, contact: false, castShadow: false, params, position });

/** The degrees one looks going from one place to another. */
const toward = (a, b) => (Math.atan2(b[0] - a[0], b[2] - a[2]) * 180) / Math.PI;

/** A tree that leans out of the way and back: its path is only its leaning. */
const leaning = (id, model, scale, [x, z], yaw, keys) => ({
  id, model, position: at(x, 0, z), scale: at(scale, scale, scale), contact: false,
  perform: tidy({ path: keys.map(([t, roll, pitch = 0]) => ({ t, at: [x, 0, z], yaw, roll, pitch, stop: true })) }),
});

/** Somebody far off, going about their day: there and back along a line, slowly. */
const strolling = (id, kind, a, b, seconds, more = {}) => {
  const yaw = toward(a, b);
  return dino(id, kind, {
    path: [{ t: 0, at: a, yaw }, { t: seconds, at: b, yaw }], ...(MOVES[kind]?.walk ? { play: [{ t: 0, move: 'walk' }] } : {}),
  }, { castShadow: false, ...more });
};

/* ---------------------------------------------------------- the steps -- */

/** The Pteranodon's model flies this far over its own foot, in metres. */
const WINGS = 4.4;

const PARTS = {
  /** The park from end to end: everybody is here, in the mist. */
  hello: () => [
    strolling('farApatosaurus', 'apatosaurus', [13, 0, -47], [-3, 0, -41], 17),
    strolling('farStegosaurus', 'stegosaurus', [-14, 0, -19], [-7.6, 0, -17.6], 17),
    strolling('farTriceratops', 'triceratops', [13.5, 0, -19.5], [8.6, 0, -17.2], 17),
    dino('farPteranodon', 'pteranodon', { bank: 0.8, loop: [0, 24], path: [[-13, 13, -27], [0, 14.5, -22], [13, 14, -28], [10, 15, -44], [-8, 15, -46], [-16, 14, -38], [-13, 13, -27]].map(([x, y, z], i) => ({ t: i * 4, at: [x, y - WINGS, z] })), play: [{ t: 0, move: 'soar' }, { t: 6, move: 'fly', fade: 0.6 }, { t: 11, move: 'soar', fade: 0.6 }] }, { castShadow: false }),
  ],
  volcano: () => [drawn('lavaShow', 'lavashow')],
  triceratops: () => [dino('triceratops', 'triceratops', {
    path: [{ t: 0, at: [-7.6, 0, -11.2], yaw: 62 }, { t: 4.4, at: [-3.5, 0, -9.0], yaw: 60 }, { t: 6, at: [-2.6, 0, -8.6], yaw: 50, stop: true }, { t: 11, at: [-2.6, 0, -8.6], yaw: 44, stop: true }],
    calls: 7.3,
  }, { sound: 'dinogrowl.mp3' })],
  stegosaurus: () => [dino('stegosaurus', 'stegosaurus', {
    path: [{ t: 0, at: [5.2, 0, -9.4], yaw: -82 }, { t: 5.8, at: [-0.3, 0, -8.6], yaw: -82 }, { t: 6.8, at: [-0.8, 0, -8.55], yaw: -80, stop: true }, { t: 11, at: [-0.8, 0, -8.55], yaw: -80, stop: true }],
    play: [{ t: 0, move: 'walk' }, { t: 6.4, move: 'eat', fade: 0.6 }], calls: 5.8,
  }, { sound: 'dinogrowl.mp3' })],
  parasaur: () => [
    dino('parasaur', 'parasaur', { path: [{ t: 0, at: [5.9, 0, -11.6], yaw: -62 }, { t: 5.2, at: [2.4, 0, -9.5], yaw: -60 }, { t: 6.6, at: [1.8, 0, -9.2], yaw: -54, stop: true }, { t: 11, at: [1.8, 0, -9.2], yaw: -48, stop: true }], calls: 5.4 }, { sound: 'pteranodon.mp3' }),
    strolling('parasaur2', 'parasaur', [13, 0, -20], [7.4, 0, -17.6], 10.5, { grow: 0.9 }), strolling('parasaur3', 'parasaur', [-6, 0, -25], [-12, 0, -23], 10.5),
  ],
  apatosaurus: () => [dino('apatosaurus', 'apatosaurus', {
    path: [{ t: 0, at: [26, 0, -23.5], yaw: -80 }, { t: 12.2, at: [13.4, 0, -21.2], yaw: -80 }, { t: 14.5, at: [12.2, 0, -21], yaw: -78, stop: true }], calls: 11.2,
  }, { sound: 'dinoroar.mp3' })],
  trex: () => [
    dino('trex', 'trex', {
      path: [{ t: 0, at: [5.6, 0, -18.6], yaw: -58 }, { t: 0.8, at: [5.1, 0, -18.4], yaw: -58 }, { t: 2.8, at: [1.0, 0, -15.8], yaw: -56 }, { t: 3.4, at: [0.3, 0, -15.4], yaw: -46, stop: true }, { t: 8.4, at: [0.3, 0, -15.4], yaw: -42, stop: true }, { t: 9.6, at: [-0.8, 0, -15.3], yaw: -84 }, { t: 13, at: [-8, 0, -16.4], yaw: -97 }],
      play: [{ t: 0, move: 'walk' }, { t: 3.0, move: 'show', fade: 0.5 }, { t: 8.1, move: 'walk', fade: 0.7 }], calls: 7.4,
    }, { sound: 'dinogrowl.mp3' }),
    // They lean apart for it and come back, slower, when it has gone by.
    leaning('trexPalmLeft', 'realpalm', 0.95, [2.6, -20.4], 40, [[0, 15], [1.2, 21], [3.4, 17], [5.6, 3], [7, 0]]),
    leaning('trexPalmRight', 'realpalm', 0.9, [8.2, -16.2], 200, [[0, 14], [1.2, 18], [3.4, 13], [5.6, 2], [7, 0]]),
  ],
  pachy: () => [
    dino('pachy', 'pachy', {
      path: [{ t: 0, at: [-4.6, 0, -8.2], yaw: 84 }, { t: 2.4, at: [-1.9, 0, -7.5], yaw: 80, stop: true }, { t: 3.3, at: [-1.9, 0, -7.5], yaw: 80, stop: true }, { t: 3.6, at: [-1.25, 0, -7.4], yaw: 80, stop: true }, { t: 4.3, at: [-1.9, 0, -7.5], yaw: 80, stop: true }, { t: 5.0, at: [-1.9, 0, -7.5], yaw: 80, stop: true }, { t: 5.3, at: [-1.15, 0, -7.4], yaw: 80, stop: true }, { t: 6.4, at: [-1.4, 0, -7.4], yaw: 64, stop: true }, { t: 10.5, at: [-1.4, 0, -7.4], yaw: 36, stop: true }],
      play: [{ t: 0, move: 'walk' }, { t: 2.2, move: 'stand', fade: 0.3 }, { t: 3.0, move: 'bow', fade: 0.2 }, { t: 4.0, move: 'stand', fade: 0.4 }, { t: 4.7, move: 'bow', fade: 0.2 }, { t: 5.9, move: 'stand', fade: 0.6 }], calls: 7.8,
    }, { sound: 'dinogrowl.mp3' }),
    { id: 'knockStone', model: 'realboulder', position: at(1.2, -0.05, -7.3), scale: '1.75 1.7 1.75', contact: false, perform: tidy({ path: [
      [0, 1.2, -0.05, 0], [3.52, 1.2, -0.05, 0], [3.75, 1.26, -0.02, -6], [4.1, 1.21, -0.05, 0], [5.22, 1.21, -0.05, 0], [5.9, 2.15, 0.08, -62, true], [6.9, 2.75, -0.04, -100], [7.4, 2.71, -0.05, -95],
    ].map(([t, x, y, roll, going]) => ({ t, at: [x, y, -7.3], yaw: 30, roll, ...(going ? {} : { stop: true }) })) }) },
  ],
  raptor: () => [
    dino('raptor', 'raptor', {
      path: [{ t: 0, at: [-4.2, 0, -8.6], yaw: 88 }, { t: 1.1, at: [3.4, 0, -8.2], yaw: 88 }, { t: 1.7, at: [6.2, 0, -9.2], yaw: 120 }, { t: 2.5, at: [6.6, 0, -11], yaw: 235 }, { t: 3.3, at: [2.8, 0, -8.4], yaw: 302 }, { t: 3.8, at: [1.1, 0, -7.3], yaw: 298, stop: true }, { t: 5.9, at: [1.1, 0, -7.3], yaw: 294, stop: true }, { t: 6.5, at: [1.1, 0, -7.3], yaw: 312, stop: true }, { t: 8.6, at: [1.1, 0, -7.3], yaw: 302, stop: true }, { t: 9.4, at: [-2, 0, -7.9], yaw: 268 }, { t: 10.6, at: [-11, 0, -10.2], yaw: 260 }],
      play: [{ t: 0, move: 'run' }, { t: 3.65, move: 'stand', fade: 0.25 }, { t: 5.9, move: 'sniff', fade: 0.4 }, { t: 8.5, move: 'run', fade: 0.2 }], calls: 7.3, bank: 0.35,
    }, { sound: 'raptorcall.mp3' }),
    drawn('raptorFeathers', 'feathers', { from: '-2.6 0.6 -8.2', to: '4.2 0.6 -8', during: '0.25 1.4', count: 16 }),
  ],
  pteranodon: () => [dino('pteranodon', 'pteranodon', {
    bank: 0.9, climb: 0.5, loop: [2, 18],
    path: [[0, -9.4, 6.9, -10.6], [1.6, -5.6, 6.7, -11.4], [3.4, 0.4, 6.6, -11.6], [5.6, 8, 7.4, -14.5], [8, 10, 9.6, -24], [10.4, 1, 10.4, -29], [13, -9.5, 9.6, -25], [15.4, -11.8, 8, -16.5], [17.1, -7.6, 6.9, -11.6], [18, -4.2, 6.66, -11.5]].map(([t, x, y, z]) => ({ t, at: [x, y - WINGS, z] })),
    play: [{ t: 0, move: 'soar' }, { t: 4.4, move: 'fly', fade: 0.6 }, { t: 8.2, move: 'soar', fade: 0.6 }, { t: 11.6, move: 'fly', fade: 0.6 }, { t: 14.6, move: 'soar', fade: 0.6 }], calls: 10,
  }, { sound: 'pteranodon.mp3', castShadow: true })],
  bones: () => [
    drawn('fossil', 'fossil', {}, at(dig.x, 0, dig.z)),
    // The secret: when the earth is off the bones and the voice has stopped, the egg opens.
    (() => {
      const egg = [nest.x + plan.eggs[2][0], nest.floor, nest.z + plan.eggs[2][1]], o = hatch.opens;
      const out = [egg[0] + 0.98, 0, egg[2] + 0.42];
      return dino('baby', 'triceratops', {
        path: [
          { t: 0, at: [egg[0], egg[1] + 0.02, egg[2] - 0.02], yaw: 20, pitch: -78, size: 0.36, stop: true }, { t: o + 0.5, at: [egg[0], egg[1] + 0.02, egg[2] - 0.02], yaw: 20, pitch: -78, size: 0.36, stop: true },
          { t: o + 1.6, at: [egg[0], egg[1] + 0.17, egg[2]], yaw: 20, pitch: -66, size: 0.46, stop: true }, { t: o + 2.2, at: [egg[0], egg[1] + 0.17, egg[2]], yaw: -20, pitch: -62, size: 0.46, stop: true }, { t: o + 2.9, at: [egg[0], egg[1] + 0.17, egg[2]], yaw: 38, pitch: -62, size: 0.46, stop: true },
          { t: o + 3.7, at: [egg[0], egg[1] + 0.2, egg[2] + 0.03], yaw: 34, pitch: -50, size: 0.5, stop: true, arc: 0.16 }, { t: o + 4.4, at: out, yaw: 62, pitch: 0, size: 0.74, stop: true }, { t: o + 5.4, at: out, yaw: 8, size: 0.86, stop: true, arc: 0.05 }, { t: o + 5.7, at: [out[0], 0, out[2] + 0.03], yaw: 4, size: 0.95, stop: true, arc: 0.06 }, { t: o + 6.0, at: [out[0], 0, out[2] + 0.05], yaw: 0, size: 1, stop: true }, { t: o + 12, at: [out[0], 0, out[2] + 0.05], yaw: -16, size: 1, stop: true },
        ],
        moves: { look: { clip: 'Animation', speed: 1.9 } }, play: [{ t: 0, move: 'look' }],
        // Paler than the grown one, as the young are, and so seen at once against the grass.
        tint: [2.1, 1.75, 1.3],
      }, { grow: 0.19 });
    })(),
  ],
};
MOVES.triceratops = { look: { clip: 'Animation', speed: 1.9 } };

/**
 * The lesson's eleven steps: the name over each, and how long it stays up, in
 * milliseconds. (Which words are said at each is the lesson file's own.)
 * `sign` moves the name from its usual place, in metres.
 */
const STEPS = [
  { id: 'hello', word: 'DINOSAUR PARK', hindi: 'डायनासोर पार्क', last: 17000 },
  { id: 'volcano', word: 'VOLCANO', hindi: 'ज्वालामुखी', last: 18500, sign: { x: -2.6 } },
  { id: 'triceratops', word: 'TRICERATOPS', hindi: 'ट्राइसेराटॉप्स', last: 11000, sign: { x: -1.2 } },
  { id: 'stegosaurus', word: 'STEGOSAURUS', hindi: 'स्टेगोसॉरस', last: 10500 },
  { id: 'parasaur', word: 'PARASAUROLOPHUS', hindi: 'पैरासॉरोलोफ़स', last: 10500, sign: { x: 0.4 } },
  { id: 'apatosaurus', word: 'APATOSAURUS', hindi: 'एपैटोसॉरस', last: 14500, sign: { x: -3.6, y: -0.3 } },
  { id: 'trex', word: 'T REX', hindi: 'टी-रेक्स', last: 13000, sign: { x: -0.4 } },
  { id: 'pachy', word: 'PACHYCEPHALOSAURUS', hindi: 'पैकीसेफेलोसॉरस', last: 10500 },
  { id: 'raptor', word: 'VELOCIRAPTOR', hindi: 'वेलोसिरैप्टर', last: 10500 },
  { id: 'pteranodon', word: 'PTERANODON', hindi: 'टेरानोडॉन', last: 14000, sign: { y: -2.55 } },
  { id: 'bones', word: 'BONES', hindi: 'हड्डियाँ', last: 18500, sign: { x: 0.6 } },
];

/* ---------------------------------------------------------- the place -- */

const far = { contact: false, castShadow: false };
const at1 = (model, x, z, yaw, size, more = {}) => ({ model, position: at(x, more.y ?? 0, z), rotation: `0 ${yaw} 0`, scale: at(size, size, size), contact: false, ...(more.castShadow === false ? { castShadow: false } : {}) });
const props = [
  { build: 'dunes', position: '0 0 0', ...far, _comment: 'The valley: mossy earth, level in the middle and rising to low hills.', params: { texture: 'earth', radius: 175, inner: 60, height: 13, repeat: 66, arc: 360, facing: 0, seed: 12, matte: true, segments: 120, tint: '#b9c486' } },
  { model: 'realvolcano', position: at(crater.x, -3.5, crater.z), rotation: '0 0 0', scale: '0.8 1.05 0.8', ...far },
  { build: 'eruption', position: at(crater.x, crater.y, crater.z), contact: false, params: { height: 70, mouth: crater.mouth, puffs: 90, wind: { x: -20, y: 4 }, bombs: 4 } },
  { model: 'realvolcano', position: '-92 -3.5 78', rotation: '0 140 0', scale: '0.7 0.95 0.7', ...far },
  { build: 'eruption', position: '-92 39.3 78', contact: false, params: { height: 48, mouth: 4.5, puffs: 40, wind: { x: 12, y: -8 }, bombs: 0 } },
  { model: 'realvolcano', position: '-104 -3.5 -70', rotation: '0 250 0', scale: '0.6 0.8 0.6', ...far },
  { build: 'mist', position: '0 0 0', contact: false, _comment: 'Morning mist along the foot of the hills: what stands in it comes out of it.', params: { count: 84, inner: 46, outer: 130, size: 16, height: 3, opacity: 0.2, color: '#dbe3dd' } },
  { build: 'mist', position: '0 0 0', contact: false, params: { count: 26, inner: 30, outer: 44, size: 8, height: 1.4, opacity: 0.13, color: '#e6ece6', seed: 8 } },
  { build: 'treeline', position: '0 0 0', ...far, params: { model: 'realoakfar', count: 18, inner: 44, outer: 96, arc: 360, height: 12, seed: 103 } },
  { build: 'treeline', position: '0 0 0', ...far, params: { model: 'realjungletreefar', count: 14, inner: 40, outer: 92, arc: 360, height: 14, seed: 37 } },
  at1('realoakfull', -17, -19, 40, 0.8), at1('realjunglefull', 23, -20, 200, 0.85), at1('realoakfull', -19, -4, 130, 0.85, { castShadow: false }), at1('realjunglefull', 18, -3, 75, 0.75, { castShadow: false }),
  at1('realpalm', -9.8, -14, 60, 1), at1('realpalm', -12.6, -11.5, 170, 0.85), at1('realpalm', 13.5, -13.5, 180, 1), at1('realpalm', 2, -46, 90, 1.3, { castShadow: false }), at1('realpalm', -9, -40, 20, 1.2, { castShadow: false }),
  { build: 'treeline', position: '0 0 -9', ...far, _comment: 'Ferns, thick to the sides and thin in the middle, where the dinosaurs come.', params: { model: 'realfern', count: 26, inner: 11, outer: 20, arc: 300, facing: 0, height: 1, seed: 5 } },
  ...[[-4.6, -5.2, 20, 1], [-6.1, -5.6, 140, 1.25], [-7.9, -6.4, 60, 1.1], [5.2, -5.3, 200, 1.1], [6.8, -5.8, 320, 1.3], [8.6, -6.4, 100, 1], [-3.5, -3.1, 260, 0.75], [3.9, -2.9, 40, 0.8], [-6.3, -11.4, 10, 1.35], [7.1, -12.3, 250, 1.4]].map(([x, z, yaw, size]) => at1('realfern', x, z, yaw, size)),
  at1('realboulder', -6.9, -7.6, 60, 1.9, { y: -0.1 }), at1('realboulder', 8.8, -8.4, 200, 2.3, { y: -0.15 }), at1('realrocks', 6.4, -7.4, 30, 1.6, { castShadow: false }), at1('realstumps', -8.8, -9.4, 70, 0.8),
  { build: 'roperail', position: at(0, 0, plan.rail), contact: false, params: { length: 17, gap: 1.9 } },
  { model: 'realnest', position: at(nest.x, 0, nest.z), rotation: '0 25 0', scale: at(nest.grow, nest.grow, nest.grow), contact: true, _comment: 'The nest on the child\'s side of the rail. Its eggs are `dinonest`.' },
  { build: 'dinonest', position: at(nest.x, 0, nest.z), contact: false },
  { build: 'waterbody', position: at(puddle.x, 0, puddle.z), ...far, _comment: 'A puddle by the child: it shivers when the Apatosaurus walks.', params: { shape: 'pond', radius: puddle.radius, stretch: puddle.stretch, color: '#4a5a4c', mud: '#4f4630', trees: 2, rim: 0.2 } },
  { build: 'tremor', position: at(puddle.x, 0.085, puddle.z), ...far },
  { build: 'holdlegs', position: '0 0 0', ...far },
  { build: 'grassfield', position: '0 0 0', ...far, params: { count: 330, inner: 5, outer: 34, height: 0.5, seed: 9, avoid: ['0 -8.6 4.2', '-4 -9 2.6', '4 -9 2.6', '0.5 -6.8 3.4'] } },
];

const stage = {
  id: STAGE,
  _comment:
    'The dinosaur park: a valley of ferns and palms with a smoking mountain at the end of it, seen from behind a low rope rail, with a nest of eggs and a rain puddle on the child\'s own side. ' +
    'Where things stand and when the small surprises happen is `dinoPlan` in app/src/builders/dino-plan.js. WRITTEN BY tools/build/dinopark.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.42, turn: -116, _comment: 'Turned so the bright spot in the photographed sky is where the sun light below comes from.' },
  ground: { color: 'grass_color.jpg', normal: 'grass_normal.jpg', rough: 'grass_rough.jpg', ao: 'grass_ao.jpg', repeat: 60 },
  sun: { position: '-11.8 11.7 7', color: '#ffeccd', intensity: 2.25, _comment: 'Low, from the child\'s left and a little behind: every dinosaur throws a long clear shadow to the right, and a flier\'s shadow arrives before it does.' },
  light: { sky: '#dfe8e4', ground: '#5a6040', intensity: 0.24 },
  fog: { color: '#cfdad3', near: 30, far: 200 },
  shadows: true,
  shadow: { extent: 30, mapSize: 3072, centre: '2 0 -15', _comment: 'From the rail to the trees: where every named animal comes.' },
  start: { position: '0 1.25 0.2', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* --------------------------------------------------------- the lesson -- */

const sign = signs(font, { word: { x: 0, y: 4.25, z: -6.6, most: 0.86, widest: 6.2 }, hindi: { y: 3.5, height: 0.56 } });
const objects = [], steps = [];
STEPS.forEach((one, i) => {
  const name = sign(cap(one.id), one.word, one.hindi, DINO_COLOURS[one.id], one.sign), cast = PARTS[one.id]();
  objects.push(...name, ...cast);
  const was = old.steps[i];
  steps.push({ duration: one.last, script: was.script, audio: was.audio, show: [...name, ...cast].map((o) => o.id) });
});

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  gate: old.gate,
  notes:
    'A dinosaur park, seen from behind a low rail. LOCKED until it has been tried with real children (`gate`). The whole park first, far off in the mist; then the volcano; then one animal at a time, near enough to be seen well, showing what the voice says of it, with its name in solid letters and in Hindi. ' +
    'The surprises are small, or far off, and slow enough to point at: the puddle that shivers before the Apatosaurus is seen, the palms that lean apart for the T-Rex (fifteen metres away, its open mouth turned aside), the shadow that comes before the Pteranodon, the feathers the Velociraptor leaves. ' +
    'On the child\'s side of the rail is a nest with three eggs that stir at the end of most steps; one has a crack that grows, and at the end of the last step, after the voice has finished, a baby Triceratops climbs out of it. ' +
    'No animal is bigger than it was before this layout and none comes over the rail. Every movement runs on the lesson\'s clock and stops on Pause. The words and their clips are as they were. ' +
    'Layout and place come from tools/build/dinopark.js: change them there.',
  budget: {
    triangles: 560000, drawCalls: 190, distinctProps: 16,
    why:
      'Raised by Manas on 2026-09-25 (full trees and a shadow under the Apatosaurus matter more here than the standard cap). Every animal of every step is placed and a step shows one with its companions; the checker counts them all at once, and twice over because the park has sun shadows. ' +
      'More than four models stand in the valley: a valley is what grows in it. Test on the headset before release.',
  },
  objects,
  steps,
};
await fs.writeFile(file, lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
