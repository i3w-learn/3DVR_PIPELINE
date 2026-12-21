#!/usr/bin/env node
/**
 * The Greedy Dog (लालची कुत्ता), told at a village stream with a plank bridge.
 *
 *   node tools/build/storydog.js    rewrites app/stages/naalapul.json
 *                                   and app/lessons/eng-lkg-story-greedy-dog.json
 *
 * Told in the story pattern of tools/build/storycrow.js (read its note): the
 * title first, then one beat of the story a step, each with its key word in
 * solid letters and its Hindi on a card, the dog acting the beat while the
 * voice tells it, and the moral last.
 *
 * The one thing the child must SEE is the other dog in the water. So it is
 * really there (`inwater`, app/src/builders/storydog.js): when the dog stops
 * on the bridge and looks over the edge, a dog with a bone looks back up at
 * him from the stream, upside down, dim and shivering with the ripples. When
 * he barks his bone drops, the bone in the water comes up to meet it, they
 * meet at the surface with a splash, and both are gone; the real one is seen
 * sinking. Then the other dog is still there, with no bone: it was only him.
 *
 * The other dog is drawn head to head with him, looking back up at him, not
 * straight under him: straight under him is under the planks, where nobody
 * could see it. It is drawn through the water, after it (see `inwater`).
 *
 * The place (`naalapul`) is a village stream in the dry months: a shallow
 * brown stream across the view, a footbridge of planks on the left, stony
 * earth banks with reeds, mud and thatch houses and a big shady tree on the
 * far side, and bare hills behind. No lawn.
 *
 * The story is told in two spots. Its first three steps (hello, hungry, the
 * bone) are told in a house's yard on the far bank, with the child standing
 * in the yard (`stand`) and the dog two or three steps away: seen from the
 * near bank he was a speck across the water. From the bridge step on the
 * child stands by the stream, where the dog comes to them. The two spots
 * are far enough apart that the view cuts from one to the other, as a film
 * does, and does not walk.
 *
 * The sheet asked for: LKG/UKG English "Story: The Greedy Dog" and Hindi
 * "कहानी: लालची कुत्ता".
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-lkg-story-greedy-dog';
const STAGE = 'naalapul';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };
const round = (v) => Number(v.toFixed(3));
const TINY = 0.0001;
const DEG = Math.PI / 180;

/* ------------------------------------------------------- the place -- */

/** The stream: across the view, its near edge a little over two metres in front of the child. */
const STREAM = { z: -4.0, width: 3.6 };
/** The water's surface (waterbody lays its sheet this high). */
const SURFACE = 0.075;
/** The bridge, on the left, running away from the child across the stream. */
const BRIDGE = { x: -1.4, z: STREAM.z, length: 4.8, width: 0.95, height: 0.3, ramp: 0.55 };
const DECK = BRIDGE.height;
const NEAR_END = round(BRIDGE.z + BRIDGE.length / 2);
const FAR_END = round(BRIDGE.z - BRIDGE.length / 2);

/**
 * The yard on the far bank where the story begins: the child stands here, in front of a village house, for the first
 * three steps, with the dog two or three steps away. It is more than fourteen metres from the place by the stream where
 * the rest is told, so going from the one to the other is not a walk: the view goes dark for a moment and the child is
 * there (travel.js), as a film cuts from one scene to the next.
 */
const YARD = { x: 12.5, z: -7.6 };
const yard = (dx, dz, y = 0) => [round(YARD.x + dx), y, round(YARD.z + dz)];
/** The bone, lying in the open in the yard, in front of the child and a little to the left: the child sees it before the dog does. */
const BONE_AT = yard(-1.0, -2.6, 0.03);

const props = [
  // The stream itself, and the bridge over it.
  { build: 'waterbody', castShadow: false, contact: false, position: at(0, 0, STREAM.z),
    params: { shape: 'river', length: 90, width: STREAM.width, color: '#3b5a4e', flow: 0.12, mud: '#6a5338', rim: 0.9, trees: 3 },
    _comment: 'A slow shallow village stream running across the view, brown-green: the dog\'s bridge crosses it on the left.' },
  { build: 'plankbridge', params: { length: BRIDGE.length, width: BRIDGE.width, height: BRIDGE.height, ramp: BRIDGE.ramp, seed: 5 },
    position: at(BRIDGE.x, 0, BRIDGE.z), contact: false,
    _comment: 'Rough planks on two log beams, on posts in the water; a rope on the left only, so nothing stands between the child and the water on the right.' },

  // Reeds and stones along both banks.
  // The two clumps on the near bank stand well out to the sides: a reed is a thin tall line, and one in front of the child crosses the whole story.
  { model: need('realreeds'), position: '-7.4 0 -2.0', rotation: '0 5 0', contact: false },
  { model: need('realreeds'), position: '7.2 0 -2.1', rotation: '0 -8 0', contact: false },
  { model: need('realreeds'), position: '3.6 0 -6.1', rotation: '0 178 0', contact: false },
  { model: need('realreeds'), position: '-6.8 0 -6.0', rotation: '0 184 0', contact: false },
  { model: need('realboulder'), position: '3.3 0 -2.3', rotation: '0 40 0', scale: '1 0.7 1', contact: false },
  { model: need('realboulder'), position: '-3.3 0 -5.95', rotation: '0 120 0', scale: '1.1 0.7 1', contact: false },
  { model: need('realrocks'), position: '2.4 0 -6.2', rotation: '0 70 0', contact: false },
  { model: need('realrocks'), position: '-2.6 0 -1.9', rotation: '0 10 0', contact: false },

  // The far bank: the big shady tree by the bridge, the village behind.
  // The tree is the deep-green one (the lime one shouts louder than the dog). The thatch house stands behind it on the left:
  // the middle of the far bank is left open, so the story's word hangs against hills and sky and not against a roof.
  { model: need('realmangotreedeep'), position: '-4.6 0 -9.2', rotation: '0 30 0', contact: false },
  { model: need('realthatchhouse'), position: '-3.2 0 -16', rotation: '0 14 0', contact: false },
  { model: need('realmudhouse'), position: '-10.5 0 -13', rotation: '0 25 0', contact: false },

  // The yard, further along the far bank to the right: a house on its right, a mud wall behind and on its left,
  // a rope cot and a water pot, a tree and a thatch roof over the wall. The story's first three steps are told here.
  { model: need('realmudhouse'), position: at(...yard(7.4, -4.6)), rotation: '0 -90 0', contact: false },
  { model: need('realmudwall'), position: at(...yard(1.2, -8.4)), rotation: '0 0 0', contact: false },
  { model: need('realmudwall'), position: at(...yard(-4.6, -5.4)), rotation: '0 90 0', contact: false },
  { model: need('realcharpai'), position: at(...yard(-1.9, -4.9)), rotation: '0 18 0', contact: false },
  { model: need('realclaypot'), position: at(...yard(2.3, -4.3)), rotation: '0 0 0', scale: '1.4 1.4 1.4', contact: false },
  { model: need('realclaypot'), position: at(...yard(2.75, -4.0)), rotation: '0 70 0', contact: false },
  { model: need('realthatchhouse'), position: at(...yard(-6.2, -12.5)), rotation: '0 10 0', contact: false },
  { model: need('realhandpump'), position: at(...yard(-3.7, -3.4)), rotation: '0 90 0', contact: false },
  { model: need('realbananaplant'), position: at(...yard(-5.4, -9.4)), rotation: '0 40 0', contact: false, castShadow: false },
  { model: need('realmangotreedeep'), position: at(...yard(10.5, -9.5)), rotation: '0 100 0', contact: false, castShadow: false },

  // The near bank, behind and beside the child: more houses and a wall, so it is a village all round.
  { model: need('realthatchhouse'), position: '-8 0 5', rotation: '0 150 0', contact: false },
  { model: need('realmudhouse'), position: '6 0 9', rotation: '0 200 0', contact: false },
  { model: need('realmudwall'), position: '-1 0 7', rotation: '0 178 0', contact: false },
  { model: need('realmangotreedeep'), position: '9 0 1', rotation: '0 -60 0', contact: false },

  // Bare dry hills all round.
  { build: 'hills', params: { radius: 110, count: 18, height: 20, width: 42, color: '#8f7656', haze: '#dfd5c2', seed: 12 },
    position: '0 0 0', castShadow: false, contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'A village stream in the dry months, for the story of the greedy dog. A slow brown-green stream across the view, a footbridge of planks on posts on the left, ' +
    'stony earth banks with reeds and boulders, a big mango tree and mud and thatch houses on the far bank, houses behind the child, bare hills all round: no lawn. ' +
    'Further along the far bank, to the right, is a house\'s yard (a mud wall on two sides, a rope cot, water pots, a hand pump, a banana plant): the story\'s first three steps are told there, with the child standing in it. ' +
    'The bridge, the dog in the water and the splash are app/src/builders/storydog.js. WRITTEN BY tools/build/storydog.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.5, turn: 40, _comment: 'Dimmed so the sun, not the sky, lights the place: that is what makes a shadow dark.' },
  ground: { color: 'earth_color.jpg', normal: 'earth_normal.jpg', rough: 'earth_rough.jpg', ao: 'earth_ao.jpg', repeat: 36 },
  sun: {
    position: '8 12 5', color: '#fff0d6', intensity: 2.5,
    _comment: 'High on the child\'s right and a little behind: the dog and the bridge throw short dark shadows to the left, onto the planks and the water.',
  },
  light: { sky: '#dfe8ee', ground: '#b99e7c', intensity: 0.3 },
  fog: { color: '#e3dccd', near: 45, far: 160 },
  shadows: true,
  shadow: { extent: 11, mapSize: 3072, centre: '-0.8 0 -4.4', contactLift: 0.02, _comment: 'Tight round the bridge and the far bank where the dog goes, so his shadow is sharp. The land slides under the child when they stand in the yard, so there the same box lies round the yard.' },
  start: { position: '0 1.25 0.2', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

/** Where a beat's word hangs: up over the stream, right of the bridge and the tree, above the dog, near enough to read. */
const WHERE = {
  word: { x: 1.1, y: 2.42, z: -4.6, most: 0.5, widest: 2.6 },
  hindi: { y: 1.96, height: 0.34 },
};

/** In the yard the word hangs the same way off from the child, over the back wall. */
const IN_YARD = { x: round(YARD.x - 0.9), z: round(YARD.z) };
const STAND_IN_YARD = at(YARD.x, 0, YARD.z);
/** The dark of the cut from the yard to the stream, in milliseconds (travel.js): the step it opens is that much longer. */
const CUT = 700;

/** The dog: a little over life, so he reads across the stream. */
const K = 1.2;
const MOVES = { walk: { clip: 'Animation', speed: 1.3 }, stand: { clip: 'Animation', from: 0, to: 0 } };
/** Where his mouth is, from his feet, at this size: forward and up. */
const MOUTH = { fwd: 0.6 * K, up: 0.4 * K };
/** The bone: big, as a dog's prize is in a picture book, and drawn whiter than the model so it shows on the dry earth. */
const BONE = { k: 1.7, tint: [1.35, 1.3, 1.2] };

/** Where his mouth is when he stands at `where`, turned `yaw` and tipped `pitch` (degrees; nose down is negative). */
function mouthAt(where, yaw = 0, pitch = 0) {
  const tip = -pitch * DEG;
  const { fwd, up } = MOUTH;
  const y = up * Math.cos(tip) - fwd * Math.sin(tip);
  const ahead = up * Math.sin(tip) + fwd * Math.cos(tip);
  return [round(where[0] + ahead * Math.sin(yaw * DEG)), round(where[1] + y), round(where[2] + ahead * Math.cos(yaw * DEG))];
}

/** A dog with his part to play: `path` and `play` as perform.js reads them. */
function dog(id, pathList, play, more = {}, extra = {}) {
  const used = Object.fromEntries(Object.entries(MOVES).filter(([name]) => play.some((p) => p.move === name)));
  return {
    id, model: need('realdog'), position: at(...pathList[0].at), scale: at(K, K, K), contact: false,
    // The paths here say nose-down as a negative pitch; the model faces +z, so on screen nose-down is a positive turn about x.
    perform: { moves: used, play, path: pathList.map((p) => ({ ...p, t: round(p.t), ...(p.pitch ? { pitch: -p.pitch } : {}) })), ...more },
    ...extra,
  };
}

/** The bone in his mouth, all the way along his path: crosswise in his jaws, turned and tipped as his head is. */
function carried(id, pathList, more = []) {
  return {
    id, model: need('realbone'), position: at(...mouthAt(pathList[0].at, pathList[0].yaw ?? 0, pathList[0].pitch ?? 0)), scale: at(BONE.k, BONE.k, BONE.k), contact: false,
    perform: {
      tint: BONE.tint,
      path: [
        ...pathList.map((p) => ({ t: round(p.t), at: mouthAt(p.at, p.yaw ?? 0, p.pitch ?? 0), yaw: p.yaw ?? 0, roll: 0, stop: p.stop ?? false, ...(p.size ? { size: p.size } : {}) })),
        ...more,
      ].sort((a, b) => a.t - b.t),
    },
  };
}

/** Where he stops on the bridge: over the middle of the stream, at its right-hand edge, looking over it. */
const STOP = [round(BRIDGE.x + 0.22), DECK, round(STREAM.z)];
const LOOK = { yaw: 90, pitch: -14 };
const HIS_MOUTH = mouthAt(STOP, LOOK.yaw, LOOK.pitch);

/**
 * The dog in the water is the dog on the bridge, mirrored in the surface:
 * the same place across, as far below the water as he is above it, upside
 * down, turned the same way, his nose tipped up as far as the real one's is
 * tipped down. So when he looks down over the edge, a face with a bone looks
 * up at him; the rest of that dog is under the planks, and they hide it
 * (`surface` in `inwater`).
 */
const mirrored = (where) => [where[0], round(2 * SURFACE - where[1]), where[2]];

/** The dog in the water, on the given path of the real dog (whose pitches are nose-down negative). */
function reflection(id, pathList, play, params = {}) {
  const used = Object.fromEntries(Object.entries(MOVES).filter(([name]) => play.some((p) => p.move === name)));
  // Upside down (scale y -1), a nose-down tip of the real dog is a nose-up tip of this one: the same number, read the other way.
  const path = pathList.map((p) => ({ ...p, t: round(p.t), at: mirrored(p.at), ...(p.pitch ? { pitch: p.pitch } : {}) }));
  return {
    id, build: 'inwater', castShadow: false, contact: false,
    params: { model: 'realdog', opacity: 0.55, tint: '#8a9ca6', surface: SURFACE, ...params },
    position: at(...path[0].at), scale: at(K, -K, K),
    perform: { moves: used, play, path },
  };
}

/** A bone in the water: `path` is where it is (already in the water), `size` how big. */
function boneInWater(id, pathList, params = {}, size = BONE.k) {
  return {
    id, build: 'inwater', castShadow: false, contact: false,
    params: { model: 'realbone', opacity: 0.6, tint: '#93a8a2', wobble: 0.03, surface: SURFACE, ...params },
    position: at(...pathList[0].at), scale: at(size, -size, size),
    perform: { path: pathList.map((p) => ({ ...p, t: round(p.t) })) },
  };
}

/** The bone in the other dog's mouth: the real bone's path in his mouth, mirrored. */
const reflectedBone = (id, bone, params = {}) => boneInWater(id, bone.perform.path.map((p) => ({ ...p, at: mirrored(p.at) })), params);

const BEATS = {
  hello: {
    key: 'Title', word: 'GREEDY DOG', hindi: 'लालची कुत्ता', ink: '#1f2a44',
    say: { en: 'Hello kids! Let us hear a story. It is called The Greedy Dog.', hi: 'नमस्ते बच्चो! आओ, एक कहानी सुनें। इसका नाम है लालची कुत्ता।' },
  },
  hungry: {
    key: 'Hungry', word: 'HUNGRY', hindi: 'भूखा', ink: '#b4531c',
    say: { en: 'There was a dog. He was very hungry. He looked here and there for food.', hi: 'एक कुत्ता था। उसे बहुत भूख लगी थी। वह खाना ढूँढ़ते हुए इधर-उधर घूमा।' },
  },
  bone: {
    key: 'Bone', word: 'BONE', hindi: 'हड्डी', ink: '#8a6a2c',
    say: { en: 'At last, he found a big bone! He picked it up in his mouth. He was very happy.', hi: 'आख़िर में उसे एक बड़ी हड्डी मिली! उसने उसे मुँह में उठा लिया। वह बहुत खुश हुआ।' },
  },
  bridge: {
    key: 'Bridge', word: 'BRIDGE', hindi: 'पुल', ink: '#6b4a2b',
    say: { en: 'He wanted to eat it alone, at home. So he walked over a little bridge, across the stream.', hi: 'वह उसे अकेले, घर पर खाना चाहता था। इसलिए वह नदी के ऊपर एक छोटे पुल पर चल पड़ा।' },
  },
  water: {
    key: 'Water', word: 'WATER', hindi: 'पानी', ink: '#1c5fc0',
    say: { en: 'On the bridge, he looked down into the water. He saw another dog, with a bone in his mouth!', hi: 'पुल पर उसने नीचे पानी में देखा। उसे एक और कुत्ता दिखा, जिसके मुँह में भी हड्डी थी!' },
  },
  greedy: {
    key: 'Greedy', word: 'GREEDY', hindi: 'लालची', ink: '#7b2fb5',
    say: { en: 'That bone looked bigger! The greedy dog thought, I want that bone too!', hi: 'वह हड्डी और बड़ी लग रही थी! लालची कुत्ते ने सोचा, मुझे वह हड्डी भी चाहिए!' },
  },
  bark: {
    key: 'Bark', word: 'BARK', hindi: 'भौंकना', ink: '#d6332b',
    say: { en: 'He opened his mouth to bark. Woof! Woof! Splash! His bone fell into the water!', hi: 'उसने भौंकने के लिए मुँह खोला। भौं! भौं! छपाक! उसकी हड्डी पानी में गिर गई!' },
  },
  gone: {
    key: 'Reflection', word: 'REFLECTION', hindi: 'परछाईं', ink: '#00756b',
    say: { en: 'The bone went down, down, down. There was no other dog. It was only his own reflection in the water!', hi: 'हड्डी नीचे, नीचे, नीचे चली गई। वहाँ कोई और कुत्ता नहीं था। वह तो पानी में उसकी अपनी परछाईं थी!' },
  },
  sad: {
    key: 'Sad', word: 'SAD', hindi: 'उदास', ink: '#5d6470',
    say: { en: 'Now he had no bone at all. The greedy dog was very sad. He walked home slowly.', hi: 'अब उसके पास कोई हड्डी नहीं बची। लालची कुत्ता बहुत उदास हो गया। वह धीरे-धीरे घर चला गया।' },
  },
  moral: {
    key: 'Moral', word: "DON'T BE GREEDY", hindi: 'लालच मत करो', ink: '#c2185b',
    say: { en: 'Do not be greedy. Be happy with what you have.', hi: 'लालच मत करो। जो तुम्हारे पास है, उसी में खुश रहो।' },
  },
};

/** How long each step stays up, in ms; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 8000, hungry: 10500, bone: 10000, bridge: 11000 + CUT, water: 10000, greedy: 9000, bark: 10000, gone: 11000, sad: 11000, moral: 9000 };

const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, WHERE);
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const ids = (list) => list.map((one) => one.id);
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

const word = (beat, more) => {
  const made = sign(beat.key, beat.word, beat.hindi, beat.ink, more);
  objects.push(...made);
  return ids(made);
};

const P = (t, where, more = {}) => ({ t, at: where, ...more });
const still = (t, where, yaw, pitch = 0) => ({ t, at: where, yaw, pitch, stop: true });

/* 1. Hello: the dog in the yard, two steps from the child, looking about; the bone lies near, where he has not looked yet. */
const HOME = yard(0.9, -3.1);
const dog1 = dog('dog1', [still(0, HOME, -30), still(2, HOME, 20), still(4, HOME, -30)], [{ t: 0, move: 'stand' }], { loop: [0, 4] });
objects.push(dog1);
step(BEATS.hello.say, LENGTH.hello, { show: [...word(BEATS.hello, IN_YARD), dog1.id, 'boneLying'], stand: STAND_IN_YARD });

/* 2. Hungry: he goes round the yard, nose down: at the water pot, then under the rope cot. Nothing. (Each turn is a stop: the path tool swings wide between a moving point and a stop.) */
const SNIFF1 = yard(1.6, -3.9);
const SNIFF2 = yard(-0.6, -4.1);
const dog2 = dog('dog2', [
  still(0, HOME, -30),
  still(0.8, HOME, 145),
  P(2.0, SNIFF1, { yaw: 145, stop: true }),
  still(2.4, SNIFF1, 120, -14),
  still(3.6, SNIFF1, 120, -14),
  still(4.2, SNIFF1, 258),
  P(5.6, SNIFF2, { yaw: 258, stop: true }),
  still(6.0, SNIFF2, 230, -14),
  still(7.2, SNIFF2, 230, -14),
  still(7.8, SNIFF2, 270),
  still(8.8, SNIFF2, 320),
], [
  { t: 0, move: 'stand' }, { t: 0.8, move: 'walk', fade: 0.2 }, { t: 2.0, move: 'stand', fade: 0.3 },
  { t: 4.2, move: 'walk', fade: 0.2 }, { t: 5.6, move: 'stand', fade: 0.3 },
]);
objects.push(dog2);
step(BEATS.hungry.say, LENGTH.hungry, { show: [...word(BEATS.hungry, IN_YARD), dog2.id, 'boneLying'], stand: STAND_IN_YARD });

/* 3. The bone: he turns, sees it lying there, trots to it, right in front of the child, picks it up and lifts his head, pleased. */
const BY_BONE = [round(BONE_AT[0] + MOUTH.fwd + 0.02), 0, BONE_AT[2]];
const PICK = 4.2;
const dog3Path = [
  still(0, SNIFF2, -40),
  still(0.9, SNIFF2, -20),
  P(2.5, BY_BONE, { yaw: -50, stop: true }),
  still(3.0, BY_BONE, -90),
  still(3.5, BY_BONE, -90, -16),
  still(PICK, BY_BONE, -90, -16),
  still(PICK + 0.6, BY_BONE, -90, 6),
  still(5.6, BY_BONE, -90, 0),
  still(6.6, BY_BONE, -30, 4),
  still(7.4, BY_BONE, -60, 0),
  still(8.2, BY_BONE, -30, 4),
];
const dog3 = dog('dog3', dog3Path, [{ t: 0, move: 'stand' }, { t: 0.9, move: 'walk', fade: 0.2 }, { t: 2.5, move: 'stand', fade: 0.3 }]);
// The bone lies on the ground until he takes it; from then on it is in his mouth.
const lying = { at: BONE_AT, yaw: 8, stop: true };
const bone3 = carried('bone3', dog3Path.filter((p) => p.t >= PICK), [
  { t: 0, ...lying }, { t: round(PICK - 0.05), ...lying },
]);
// From step 1 it lies there, waiting to be found.
const boneLying = { id: 'boneLying', model: need('realbone'), position: at(...BONE_AT), scale: at(BONE.k, BONE.k, BONE.k), contact: false, perform: { tint: BONE.tint, path: [{ t: 0, ...lying }] } };
objects.push(dog3, bone3, boneLying);
step(BEATS.bone.say, LENGTH.bone, { show: [...word(BEATS.bone, IN_YARD), dog3.id, bone3.id], stand: STAND_IN_YARD });

/*
 * 4. The bridge. The child is by the stream now (no `stand`: the middle of the land; the view cuts there). The dog comes
 * trotting along the far bank from the yard with the bone in his mouth, up onto the planks, out over the water, and stops in the middle.
 */
const FROM_YARD = [2.5, 0, -6.95];
const dog4Path = [
  P(0, FROM_YARD, { yaw: -92, stop: true }),
  P(2.9, [BRIDGE.x, 0, round(FAR_END - BRIDGE.ramp - 0.15)], { yaw: -40 }),
  P(3.6, [BRIDGE.x, DECK, round(FAR_END + 0.1)], { yaw: 0 }),
  P(6.0, STOP, { yaw: 0, stop: true }),
  still(7.0, STOP, 40),
  still(8.0, STOP, LOOK.yaw, -6),
];
const dog4 = dog('dog4', dog4Path, [{ t: 0, move: 'walk' }, { t: 5.4, move: 'stand', fade: 0.3 }]);
const bone4 = carried('bone4', dog4Path);
objects.push(dog4, bone4);
step(BEATS.bridge.say, LENGTH.bridge, { show: [...word(BEATS.bridge), dog4.id, bone4.id] });

/* 5. The water: he looks over the edge, and there in the water is a dog with a bone, looking up at him. */
const looking = (t) => still(t, STOP, LOOK.yaw, LOOK.pitch);
const dog5Path = [still(0, STOP, LOOK.yaw, -6), looking(1.2), looking(4.5), still(5.3, STOP, LOOK.yaw, -4), still(6.2, STOP, LOOK.yaw, LOOK.pitch)];
const dog5 = dog('dog5', dog5Path, [{ t: 0, move: 'stand' }]);
const bone5 = carried('bone5', dog5Path);
const APPEAR = 2.2;
const other5 = reflection('other5', dog5Path, [{ t: 0, move: 'stand' }], { appear: APPEAR });
const otherBone5 = reflectedBone('otherBone5', bone5, { appear: APPEAR });
objects.push(dog5, bone5, other5, otherBone5);
step(BEATS.water.say, LENGTH.water, { show: [...word(BEATS.water), dog5.id, bone5.id, other5.id, otherBone5.id] });

/* 6. Greedy: he leans further over and stares at the other bone, this way and that; the dog in the water does the same. */
const dog6Path = [looking(0), still(1.2, STOP, LOOK.yaw, -22), still(3.2, STOP, LOOK.yaw, -22), still(3.8, STOP, 72, -20), still(4.6, STOP, 106, -20), still(5.4, STOP, LOOK.yaw, -22)];
const dog6 = dog('dog6', dog6Path, [{ t: 0, move: 'stand' }]);
const bone6 = carried('bone6', dog6Path);
const other6 = reflection('other6', dog6Path, [{ t: 0, move: 'stand' }], { appear: -1 });
const otherBone6 = reflectedBone('otherBone6', bone6, { appear: -1 });
objects.push(dog6, bone6, other6, otherBone6);
step(BEATS.greedy.say, LENGTH.greedy, { show: [...word(BEATS.greedy), dog6.id, bone6.id, other6.id, otherBone6.id] });

/* 7. Bark: he throws his head up to bark, twice; his bone drops, the bone in the water comes up to meet it, splash, and both are gone. */
const BARKS = [2.4, 3.0];
const DROP = 2.45;
const FALL = 0.42;
const SPLASH = round(DROP + FALL);
const toss = (b) => [still(b - 0.12, STOP, LOOK.yaw, -18), still(b, STOP, LOOK.yaw, 10), still(b + 0.22, STOP, LOOK.yaw, -12)];
const dog7Path = [still(0, STOP, LOOK.yaw, -22), still(1.6, STOP, LOOK.yaw, -18), ...BARKS.flatMap(toss), still(4.2, STOP, LOOK.yaw, -24), still(8, STOP, LOOK.yaw, -24)];
const dog7 = dog('dog7', dog7Path, [{ t: 0, move: 'stand' }], { calls: BARKS[0] - 0.05 }, { sound: 'dog.mp3' });
const SPLASH_AT = [HIS_MOUTH[0], SURFACE, HIS_MOUTH[2]];
const bone7 = carried('bone7', dog7Path.filter((p) => p.t < DROP), [
  { t: DROP, at: mouthAt(STOP, LOOK.yaw, 10), yaw: LOOK.yaw, stop: true },
  // A size is a smooth curve too: it must be held flat up to the moment it changes, or the bone swells as it falls.
  { t: SPLASH, at: SPLASH_AT, yaw: LOOK.yaw + 40, roll: 30, size: 1 },
  { t: round(SPLASH + 0.02), at: SPLASH_AT, yaw: LOOK.yaw + 40, roll: 30, size: 1, stop: true },
  { t: round(SPLASH + 0.05), at: SPLASH_AT, yaw: LOOK.yaw + 40, roll: 30, size: TINY, stop: true },
]);
const other7 = reflection('other7', dog7Path, [{ t: 0, move: 'stand' }], { appear: -1, stir: SPLASH });
const otherBone7 = reflectedBone('otherBone7', bone7, { appear: -1 });
// The real bone, seen in the water as it goes down to the bottom.
const UNDER = round(SURFACE - 0.03);
const sinking7 = boneInWater('sinking7', [
  { t: 0, at: [SPLASH_AT[0], UNDER, SPLASH_AT[2]], yaw: 130, size: TINY, stop: true },
  { t: round(SPLASH - 0.01), at: [SPLASH_AT[0], UNDER, SPLASH_AT[2]], yaw: 130, size: TINY, stop: true },
  { t: SPLASH, at: [SPLASH_AT[0], UNDER, SPLASH_AT[2]], yaw: 130, size: 1, stop: true },
  { t: round(SPLASH + 3.2), at: [round(SPLASH_AT[0] + 0.15), -0.7, round(SPLASH_AT[2] + 0.1)], yaw: 190, roll: 40, stop: true },
], { appear: SPLASH, vanish: round(SPLASH + 2.4), opacity: 0.9, tint: '#d2dacd', surface: -999 });
const splash7 = { id: 'splash7', build: 'bonesplash', castShadow: false, contact: false, params: { at: String(SPLASH), size: 1, seed: 4 }, position: at(...SPLASH_AT) };
objects.push(dog7, bone7, other7, otherBone7, sinking7, splash7);
step(BEATS.bark.say, LENGTH.bark, { show: [...word(BEATS.bark), dog7.id, bone7.id, other7.id, otherBone7.id, sinking7.id, splash7.id] });

/* 8. Gone: the rings spread and the water settles; the dog in the water is still there, with no bone. It was only him. */
const dog8Path = [still(0, STOP, LOOK.yaw, -24), still(3.0, STOP, LOOK.yaw, -24), still(3.8, STOP, 66, -18), still(5.2, STOP, 112, -18), still(6.2, STOP, LOOK.yaw, -22)];
const dog8 = dog('dog8', dog8Path, [{ t: 0, move: 'stand' }]);
const other8 = reflection('other8', dog8Path, [{ t: 0, move: 'stand' }], { appear: -1, stir: -1.2 });
const rings8 = { id: 'rings8', build: 'bonesplash', castShadow: false, contact: false, params: { at: '-0.6', size: 1, seed: 4 }, position: at(...SPLASH_AT) };
objects.push(dog8, other8, rings8);
step(BEATS.gone.say, LENGTH.gone, { show: [...word(BEATS.gone), dog8.id, other8.id, rings8.id] });

/* 9. Sad: head hanging, he turns away from the water and walks slowly back along the bridge, towards the child. */
const TURN = 3.6;
const BACK_HOME = [BRIDGE.x, DECK, round(NEAR_END - 0.95)];
const dog9Path = [
  still(0, STOP, LOOK.yaw, -22),
  still(TURN - 0.6, STOP, LOOK.yaw, -26),
  still(TURN + 0.6, [BRIDGE.x, DECK, STOP[2]], 0, -12),
  P(TURN + 4.0, BACK_HOME, { yaw: 0, pitch: -12, stop: true }),
  still(TURN + 5.0, BACK_HOME, 20, -13),
];
const dog9 = dog('dog9', dog9Path, [{ t: 0, move: 'stand' }, { t: TURN, move: 'walk', fade: 0.3 }, { t: TURN + 4.0, move: 'stand', fade: 0.4 }]);
// While he still looks over the edge he is still in the water; as he turns away, he is gone from it.
const other9 = reflection('other9', dog9Path.slice(0, 3), [{ t: 0, move: 'stand' }], { appear: -1, vanish: TURN - 0.5 });
objects.push(dog9, other9);
step(BEATS.sad.say, LENGTH.sad, { show: [...word(BEATS.sad), dog9.id, other9.id] });

/* 10. The moral: the dog, sad, at the near end of the bridge, head down; no bone. */
const dog10 = dog('dog10', [still(0, BACK_HOME, 20, -13), still(3, BACK_HOME, -10, -11), still(6, BACK_HOME, 20, -13)], [{ t: 0, move: 'stand' }], { loop: [0, 6] });
objects.push(dog10);
step(BEATS.moral.say, LENGTH.moral, { show: [...word(BEATS.moral), dog10.id] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Greedy Dog, told in the story pattern (see tools/build/storycrow.js): "Hello kids!" under the title, then one beat of the story a step, each with its key word in solid letters and Hindi on a card, the scene acting it, and the moral last. ' +
    'In a village by a stream. The first three steps are told in a house\'s yard on the far bank, where the child stands (`stand`) with the dog two or three steps away: the hungry dog sniffs at the water pots and under the rope cot, then finds a bone lying right in front of the child and picks it up. ' +
    'Then the view cuts to the stream (the two spots are more than fourteen metres apart, so it is a cut, not a walk; the bridge step is 700 ms longer for it): he trots along the far bank, carries the bone onto a plank bridge, stops over the water and looks down: a dog with a bone looks back up at him from the water. ' +
    'He wants that bone too, barks, his own bone drops, the bone in the water comes up to meet it, splash, and both are gone; the real one is seen sinking. The other dog is still there, with no bone: it was his reflection. He walks home sad. Moral: do not be greedy. ' +
    'Covers the sheet\'s English "Story: The Greedy Dog" and Hindi "कहानी: लालची कुत्ता". The reflection is drawn through the water (`inwater`, app/src/builders/storydog.js), head to head with him rather than under the planks, where it could not be seen.',
  budget: {
    distinctProps: 11,
    triangles: 245000,
    drawCalls: 130,
    why:
      'The checker counts every step\'s things at once and every caster twice (about 239,000); measured in the browser (renderer.info, shadow pass included) a step draws 45,000 to 80,000 triangles in 42 to 117 draws, ' +
      'the most on the bark step, where the dog, his bone, the dog and bone in the water, the sinking bone and the splash are all up. ' +
      'A village stream is known by its reeds and stones, the big tree, the mud and thatch houses and a wall, a rope cot and a pot by a door. ' +
      'The yard where the story starts, with the dog close to the child, added two kinds of thing, a hand pump and a banana plant (8,500 triangles together), and a second house, wall, tree and pot of kinds already there: ' +
      'that is the 30,000 more than before. The bridge, the water, the dog in the water and the splash are built from numbers.',
  },
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
