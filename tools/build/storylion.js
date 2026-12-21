#!/usr/bin/env node
/**
 * The Lion and the Mouse (शेर और चूहा), told in a clearing of the Gir jungle
 * in the dry season.
 *
 *   node tools/build/storylion.js    rewrites app/stages/girjungle.json
 *                                    and app/lessons/eng-lkg-story-lion-mouse.json
 *
 * Told in the story pattern of the Thirsty Crow (see the note at the top of
 * tools/build/storycrow.js): "Hello kids!" under the title; then one beat of
 * the story a step, its key word in solid letters with the Hindi on a card,
 * and the animals acting the beat while the voice tells it; the moral last.
 *
 * What moves, as a score in seconds from the start of each step:
 *   - the lion lies asleep under the big tree (the sleeping-lion model's own
 *     clips: asleep, waking, a paw swipe, a start);
 *   - the mouse scampers out of the leaves, runs over his back, is pinned
 *     under his paw, is let go and runs off; later runs back and gnaws the
 *     ropes (`perform`, app/src/behaviours/perform.js);
 *   - the hunters' net (app/src/builders/storylion.js) drops on the lion out
 *     of the tree, the mouse's bites open a hole in it at the very seconds
 *     the mouse gnaws, and it falls slack off him.
 *   The hunters are never shown: only their net and its rope. No person with
 *   a weapon in a story for four-year-olds.
 *   For "free" and "friends" the lion stands up: the standing lion model takes
 *   his place there (a sleeping lion has no clip that stands).
 *
 * The place (`girjungle`) is the Gir forest, the lion's own home in India, in
 * the dry months: brown fallen leaves underfoot (no lawn), a big old tree the
 * lion sleeps under, grey rocks, bare teak-like trees, logs, and brown hills
 * round about. The hare-and-tortoise story has its own place.
 *
 * The sheet asked for: LKG English "Story: The Lion and the Mouse" and the
 * Hindi "कहानी: शेर और चूहा".
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-lkg-story-lion-mouse';
const STAGE = 'girjungle';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };
const round = (v) => Number(v.toFixed(3));

/* ------------------------------------------------------- the place -- */

/** Two bare trees in the dry season, built from limbs (perch.js `oldbough`): [x, y, z, radius] points. */
const bareTree = (dx, dz, k = 1) => [
  [[0, -0.15, 0, 0.26], [0.1, 1.2, 0.05, 0.2], [0.05, 2.6, -0.05, 0.16], [0.2, 4.0, 0, 0.11], [0.1, 5.2, 0.1, 0.06], [0.2, 6.0, 0, 0.03]],
  [[0.08, 2.4, 0, 0.12], [0.9, 3.3, 0.2, 0.08], [1.6, 4.3, 0.3, 0.05], [2.0, 5.0, 0.3, 0.02]],
  [[0.1, 3.4, 0, 0.1], [-0.8, 4.2, -0.2, 0.07], [-1.5, 5.0, -0.2, 0.04], [-1.8, 5.6, -0.1, 0.015]],
  [[0.2, 4.4, 0, 0.07], [0.7, 5.2, -0.5, 0.04], [0.9, 5.9, -0.7, 0.015]],
].map((limb) => limb.map(([x, y, z, r]) => [round(dx + x * k), round(y * k), round(dz + z * k), round(r * k)].join(' ')).join(',')).join('|');

const props = [
  // The big old tree the lion sleeps under, behind him and a little left: its shade is the reason he lies there.
  { model: need('realbigjungletree'), position: '-2.6 0 -6.5', rotation: '0 30 0', contact: false },

  // Bare dry-season trees, grey, on both sides and behind.
  // (The one on the right stands well out to the side: nearer the middle its trunk crossed the story's word.)
  { build: 'oldbough', params: { limbs: bareTree(7.6, -5.2), tint: '#cdbba2', seed: 3 }, position: '0 0 0', contact: false },
  { build: 'oldbough', params: { limbs: bareTree(-6.5, -1.5, 1.2), tint: '#cdbba2', seed: 8 }, position: '0 0 0', contact: false },
  { build: 'oldbough', params: { limbs: bareTree(6.5, 3.5, 1.1), tint: '#cdbba2', seed: 12 }, position: '0 0 0', contact: false },
  { build: 'oldbough', params: { limbs: bareTree(-4.5, 6.5, 1.1), tint: '#cdbba2', seed: 5 }, position: '0 0 0', contact: false },

  // Grey rocks: the outcrops of the Gir hills.
  { model: need('realcliff'), position: '6 0 -9', rotation: '0 -30 0', scale: '1.3 1 1.3', contact: false },
  { model: need('realcliff'), position: '-9 0 -7', rotation: '0 50 0', contact: false },
  { model: need('realcliff'), position: '9 0 2', rotation: '0 -100 0', scale: '1.2 0.8 1.2', contact: false },
  { model: need('realboulder'), position: '3.3 0 -5.4', rotation: '0 20 0', contact: false },
  { model: need('realboulder'), position: '-3.2 0 1.8', rotation: '0 100 0', scale: '1.4 1.2 1.4', contact: false },

  // A fallen log on the right, where the mouse has its hole.
  { model: need('realtrunklog'), position: '2.5 0 -3.5', rotation: '0 70 0', scale: '0.9 0.9 0.9', contact: false },

  // More forest further off.
  { model: need('realjungletreefar'), position: '-12 0 -14', rotation: '0 10 0', contact: false },
  { model: need('realjungletreefar'), position: '11 0 -19', rotation: '0 80 0', contact: false },
  { model: need('realjungletreefar'), position: '14 0 -8', rotation: '0 150 0', contact: false },
  { model: need('realjungletreefar'), position: '-14 0 6', rotation: '0 200 0', contact: false },
  { model: need('realjungletreefar'), position: '8 0 13', rotation: '0 260 0', contact: false },
  { model: need('realjungletreefar'), position: '-3 0 11', rotation: '0 120 0', contact: false },
  { model: need('realjungletreefar'), position: '-11 0 -2', rotation: '0 300 0', contact: false },

  // Rocks behind the child too, so the clearing is closed in all round.
  { model: need('realcliff'), position: '2 0 10', rotation: '0 170 0', scale: '1.3 0.9 1.3', contact: false },
  { model: need('realcliff'), position: '-9 0 9', rotation: '0 130 0', contact: false },
  { model: need('realboulder'), position: '3.5 0 4', rotation: '0 60 0', contact: false },

  // Brown hills all round, hazed by the dry heat.
  { build: 'hills', params: { radius: 110, count: 16, height: 16, width: 42, color: '#8a6e4a', haze: '#e2d6bf', seed: 11 },
    position: '0 0 0', castShadow: false, contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'A clearing in the Gir jungle in the dry season, for the story of the lion and the mouse. Fallen brown leaves underfoot (no lawn), a big old tree the lion sleeps under, ' +
    'bare grey trees, grey rock outcrops and boulders, a fallen log, and brown hills round about. WRITTEN BY tools/build/storylion.js: change the place there, not here.',
  sky: { hdri: 'beach.jpg', intensity: 0.55, turn: 90, _comment: 'A clear sky: the sun, not the sky, lights the clearing, so the shadows are dark.' },
  ground: { color: 'dryleaves_color.jpg', normal: 'dryleaves_normal.jpg', rough: 'dryleaves_rough.jpg', ao: 'dryleaves_ao.jpg', repeat: 40 },
  sun: {
    position: '8 13 7', color: '#fff0d6', intensity: 2.6,
    _comment: 'High and hard from the child\'s right and behind: the lion, the mouse and the net throw short dark shadows to the left.',
  },
  light: { sky: '#e1eaf0', ground: '#a98a62', intensity: 0.32 },
  fog: { color: '#e4d9c4', near: 35, far: 140 },
  shadows: true,
  shadow: { extent: 11, mapSize: 3072, centre: '0 0 -4.2', contactLift: 0.02, _comment: 'Tight round the lion and the log, so their shadows are sharp.' },
  start: { position: '0 1.25 0.2', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

/** Where a beat's word hangs: up over the lion, in the open sky right of the big tree, clear of the animals and of every trunk, near enough to read. */
const WHERE = {
  word: { x: 1.6, y: 2.52, z: -4.6, most: 0.55, widest: 2.8 },
  hindi: { y: 2.06, height: 0.36 },
};

/**
 * The lion: the standing model (its own clip is an idle: breath, a turn of the
 * head, a snarl), lying down by being sunk into the leaves to his belly. He
 * lies a little left of the middle, three steps away, turned to the child's
 * left and a little towards them, so his face is seen.
 */
const SINK = -0.55;
const LY = -42;
const DIR = [Math.sin(LY * Math.PI / 180), Math.cos(LY * Math.PI / 180)];
const SIDE = [DIR[1], -DIR[0]]; // his right flank, towards the child
/**
 * How far off the story is acted. At under three metres the lion lay at the
 * child's feet: on a flat screen he was half behind the teacher's bar, and the
 * mouse was never seen at all. At four and a half he is in the middle of the picture.
 */
const FAR = -1.7;
const LION = [0.05, SINK, round(-2.8 + FAR)];
const along = (from, f = 0, s = 0, y = from[1]) => [round(from[0] + DIR[0] * f + SIDE[0] * s), round(y), round(from[2] + DIR[1] * f + SIDE[1] * s)];
const LIONMOVES = {
  sleep: { clip: 'Unreal Take', from: 0.05, to: 0.05 },
  look: { clip: 'Unreal Take', speed: 0.8 },
  snarl: { clip: 'Unreal Take', speed: 1.3 },
};

/** The mouse: between three and four times life, so it reads from the child's seat. Home is a hole by the fallen log. */
const MK = 3.6;
const HOME = [1.75, 0, round(-2.05 + FAR)];
const BACK = 0.42; // the top of the lying lion's back
const MOUSEMOVES = {
  run: { clip: 'SandMouseALL_Run', speed: 1.1 },
  walk: { clip: 'SandMouseALL_Walk' },
  sit: { clip: 'SandMouseALL_Idle' },
  fidget: { clip: 'SandMouseALL_Idle2' },
  gnaw: { clip: 'SandMouseALL_Attack', speed: 1.4 },
};

/** Where the mouse is caught: just in front of his face. */
const CAUGHT = along(LION, 1.2, 0.35, 0);
/** Where the lion's paws come down when he pounces. */
const POUNCE = along(LION, 0.3, 0, -0.3);

/** The net over him: lined up with him, its hole low on his front right, where the child can see it open. */
const NET = { long: 1.55, wide: 0.75, high: 0.8, hole: '45 0.12' };
const AT_HOLE = along([LION[0], 0, LION[2]], 1.2, 0.62, 0); // just outside the hem under the hole
/** Facing in at the hole: towards the middle of the lion. */
const FACE = round(Math.atan2(LION[0] - AT_HOLE[0], LION[2] - AT_HOLE[2]) * 180 / Math.PI);
const BITES = [2.0, 3.0, 4.0, 5.0, 6.0];

const BEATS = {
  hello: {
    key: 'Title', word: 'LION AND MOUSE', hindi: 'शेर और चूहा', ink: '#8a4b0f',
    say: { en: 'Hello kids! Let us hear a story. It is called The Lion and the Mouse.', hi: 'नमस्ते बच्चो! आओ, एक कहानी सुनें। इसका नाम है शेर और चूहा।' },
  },
  sleep: {
    key: 'Sleep', word: 'SLEEP', hindi: 'सोना', ink: '#3b4a8c',
    say: { en: 'One hot afternoon, a big lion was sleeping under a tree in the jungle.', hi: 'एक गर्म दोपहर, जंगल में एक बड़ा शेर पेड़ के नीचे सो रहा था।' },
  },
  mouse: {
    key: 'Mouse', word: 'MOUSE', hindi: 'चूहा', ink: '#6b5a4a',
    say: { en: 'A little mouse came out to play. He ran up and down, right over the lion!', hi: 'एक छोटा चूहा खेलने निकला। वह शेर के ऊपर इधर-उधर दौड़ने लगा!' },
  },
  angry: {
    key: 'Angry', word: 'ANGRY', hindi: 'गुस्सा', ink: '#c62828',
    say: { en: 'The lion woke up. He was angry! He caught the little mouse with his big paw.', hi: 'शेर जाग गया। उसे गुस्सा आया! उसने अपने बड़े पंजे से छोटे चूहे को पकड़ लिया।' },
  },
  please: {
    key: 'Please', word: 'PLEASE', hindi: 'कृपया', ink: '#7b2fb5',
    say: { en: '"Please let me go," said the mouse. "One day, I will help you."', hi: 'चूहा बोला, "कृपया मुझे छोड़ दो। एक दिन मैं तुम्हारी मदद करूँगा।"' },
  },
  letgo: {
    key: 'LetGo', word: 'LET GO', hindi: 'छोड़ दिया', ink: '#2f8f3a',
    say: { en: 'The lion laughed. "How can a little mouse help me?" But he let the mouse go.', hi: 'शेर हँसा। "एक छोटा चूहा मेरी क्या मदद करेगा?" पर उसने चूहे को छोड़ दिया।' },
  },
  net: {
    key: 'Net', word: 'NET', hindi: 'जाल', ink: '#5d4037',
    say: { en: 'Some days later, a hunter\'s net fell on the lion. He was caught! He could not get out.', hi: 'कुछ दिन बाद, शेर पर शिकारी का जाल गिरा। शेर फँस गया! वह बाहर नहीं निकल पाया।' },
  },
  roar: {
    key: 'Roar', word: 'ROAR', hindi: 'दहाड़', ink: '#d84315',
    say: { en: 'The lion roared and roared for help.', hi: 'शेर मदद के लिए ज़ोर-ज़ोर से दहाड़ने लगा।' },
  },
  help: {
    key: 'Help', word: 'HELP', hindi: 'मदद', ink: '#1565c0',
    say: { en: 'The little mouse heard him. He ran to the lion and said, "I will help you!"', hi: 'छोटे चूहे ने उसकी आवाज़ सुनी। वह दौड़कर शेर के पास आया और बोला, "मैं तुम्हारी मदद करूँगा!"' },
  },
  bite: {
    key: 'Bite', word: 'BITE', hindi: 'कुतरना', ink: '#00756b',
    say: { en: 'He bit the ropes with his sharp teeth. Snip, snip, snip! He made a big hole.', hi: 'उसने अपने तेज़ दाँतों से रस्सियाँ कुतर दीं। कट, कट, कट! उसने एक बड़ा छेद बना दिया।' },
  },
  free: {
    key: 'Free', word: 'FREE', hindi: 'आज़ाद', ink: '#f57c00',
    say: { en: 'The lion came out of the net. He was free!', hi: 'शेर जाल से बाहर आ गया। वह आज़ाद हो गया!' },
  },
  friends: {
    key: 'Friends', word: 'FRIENDS', hindi: 'दोस्त', ink: '#c2185b',
    say: { en: '"Thank you, little friend!" said the lion. From that day, they were good friends.', hi: 'शेर बोला, "धन्यवाद, छोटे दोस्त!" उस दिन से वे अच्छे दोस्त बन गए।' },
  },
  moral: {
    key: 'Moral', word: 'BE KIND', hindi: 'दयालु बनो', ink: '#2e7d32',
    say: { en: 'Be kind to everyone. No one is too small to help. A kindness is never wasted.', hi: 'सब पर दया करो। कोई भी मदद करने के लिए छोटा नहीं होता। भलाई कभी बेकार नहीं जाती।' },
  },
};

/** How long each step stays up, in ms; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 8000, sleep: 8000, mouse: 9500, angry: 10000, please: 8500, letgo: 10000, net: 10500, roar: 7500, help: 10000, bite: 10000, free: 8000, friends: 10000, moral: 10000 };

const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, WHERE);
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const ids = (list) => list.map((one) => one.id);
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

const word = (beat) => {
  const made = sign(beat.key, beat.word, beat.hindi, beat.ink);
  objects.push(...made);
  return ids(made);
};

/** An animal with its part to play: `path` and `play` as perform.js reads them. */
function actor(id, model, k, moves, path, play, more = {}) {
  const used = Object.fromEntries(Object.entries(moves).filter(([name]) => play.some((p) => p.move === name)));
  const first = path[0];
  return {
    id, model, position: at(...first.at), rotation: `0 ${first.yaw ?? 0} 0`, scale: at(k, k, k), contact: false,
    perform: { moves: used, play, path: path.map((p) => ({ ...p, t: round(p.t) })), ...more },
  };
}
const lion = (id, path, play, more) => actor(id, need('reallion'), 1, LIONMOVES, path, play, more);
const mouse = (id, path, play, more) => actor(id, need('realfieldmouse'), MK, MOUSEMOVES, path, play, more);
const net = (id, params) => ({
  id, build: 'lionnet', contact: false,
  params: { long: NET.long, wide: NET.wide, high: NET.high, hole: NET.hole, ...params },
  position: at(LION[0], 0, LION[2]), rotation: `0 ${LY} 0`,
});

/** Asleep where he lies, breathing slowly. */
const asleep = (t = 0) => ({ t, at: LION, yaw: LY, stop: true });
const BREATH = { bob: { high: 0.012, every: 3.2 } };

/* 1. Hello: the lion asleep under the big tree; the mouse peeps out of its hole by the log. */
const lion1 = lion('lion1', [asleep(0)], [{ t: 0, move: 'sleep' }], BREATH);
const mouse1 = mouse('mouse1', [{ t: 0, at: HOME, yaw: -100, stop: true }, { t: 3, at: HOME, yaw: -70, stop: true }, { t: 6, at: HOME, yaw: -110, stop: true }], [{ t: 0, move: 'fidget' }], { loop: [0, 6] });
objects.push(lion1, mouse1);
step(BEATS.hello.say, LENGTH.hello, { show: [...word(BEATS.hello), lion1.id, mouse1.id] });

/* 2. Sleep: only the lion, fast asleep; the mouse is in its hole. */
const lion2 = lion('lion2', [asleep(0)], [{ t: 0, move: 'sleep' }], BREATH);
objects.push(lion2);
step(BEATS.sleep.say, LENGTH.sleep, { show: [...word(BEATS.sleep), lion2.id] });

/* 3. The mouse comes out and runs up onto his back, along it, down by his head, back over, and down in front of his face. */
const tail = along(LION, -0.75, 0.45, 0);
const onBack = (f) => along(LION, f, 0.05, BACK);
const mouse3 = mouse('mouse3', [
  { t: 0, at: HOME, yaw: -100, stop: true },
  { t: 1.2, at: HOME, stop: true },
  { t: 2.2, at: tail },
  { t: 2.6, at: onBack(-0.5), arc: 0.05 },
  { t: 3.4, at: onBack(0.25) },
  { t: 3.9, at: along(LION, 0.55, -0.45, 0.05) },
  { t: 4.5, at: along(LION, 0.1, -0.55, 0) },
  { t: 5.1, at: onBack(-0.2), arc: 0.05 },
  { t: 5.9, at: onBack(0.45) },
  { t: 6.6, at: along(LION, 0.95, 0.45, 0) },
  { t: 7.2, at: CAUGHT, yaw: -20, stop: true },
], [{ t: 0, move: 'fidget' }, { t: 1.2, move: 'run', fade: 0.15 }, { t: 7.2, move: 'sit', fade: 0.2 }]);
const lion3 = lion('lion3', [asleep(0)], [{ t: 0, move: 'sleep' }], BREATH);
objects.push(lion3, mouse3);
step(BEATS.mouse.say, LENGTH.mouse, { show: [...word(BEATS.mouse), lion3.id, mouse3.id] });

/* 4. He wakes, rises on his front, snarls, and pounces: his paws come down on the mouse. */
const lion4 = lion('lion4', [
  asleep(0),
  { t: 1.4, at: LION, yaw: LY, stop: true },
  { t: 2.4, at: along(LION, 0, 0, -0.3), yaw: LY, stop: true },
  { t: 4.4, at: along(LION, 0, 0, -0.3), yaw: LY, stop: true },
  { t: 4.8, at: POUNCE, yaw: LY, stop: true, arc: 0 },
], [{ t: 0, move: 'sleep' }, { t: 1.3, move: 'look', fade: 0.4 }, { t: 3.2, move: 'snarl', fade: 0.2 }]);
const mouse4 = mouse('mouse4', [
  { t: 0, at: CAUGHT, yaw: -20, stop: true },
  { t: 2.4, at: CAUGHT, yaw: -20, stop: true },
  { t: 2.8, at: CAUGHT, yaw: 70, stop: true },
  { t: 4.4, at: CAUGHT, yaw: 70, stop: true },
  { t: 4.7, at: along(CAUGHT, 0.12, 0.08, 0), yaw: 40, stop: true, arc: 0.04 },
], [{ t: 0, move: 'sit' }, { t: 2.4, move: 'fidget', fade: 0.15 }]);
objects.push(lion4, mouse4);
step(BEATS.angry.say, LENGTH.angry, { show: [...word(BEATS.angry), lion4.id, mouse4.id] });

/* 5. Please: the mouse, held under his nose, begs; the lion looks down at it. */
const HELD = along(CAUGHT, 0.12, 0.08, 0);
const lion5 = lion('lion5', [{ t: 0, at: POUNCE, yaw: LY, stop: true }], [{ t: 0, move: 'look' }]);
const mouse5 = mouse('mouse5', [{ t: 0, at: HELD, yaw: 40, stop: true }, { t: 3, at: HELD, yaw: 60, stop: true }, { t: 6, at: HELD, yaw: 40, stop: true }], [{ t: 0, move: 'gnaw' }, { t: 2.2, move: 'fidget', fade: 0.3 }], { loop: [0, 6] });
objects.push(lion5, mouse5);
step(BEATS.please.say, LENGTH.please, { show: [...word(BEATS.please), lion5.id, mouse5.id] });

/* 6. He laughs (his head goes back and forth), lifts his paws, and the mouse runs home; he lies down again. */
const lion6 = lion('lion6', [
  { t: 0, at: POUNCE, yaw: LY, stop: true },
  { t: 5.0, at: POUNCE, yaw: LY, stop: true },
  { t: 5.6, at: along(LION, 0, 0, -0.3), yaw: LY, stop: true },
  { t: 7.6, at: along(LION, 0, 0, -0.3), yaw: LY, stop: true },
  { t: 8.6, at: LION, yaw: LY, stop: true },
], [{ t: 0, move: 'snarl' }, { t: 2.5, move: 'look', fade: 0.4 }, { t: 8.4, move: 'sleep', fade: 0.6 }]);
const mouse6 = mouse('mouse6', [
  { t: 0, at: HELD, yaw: 40, stop: true },
  { t: 5.3, at: HELD, yaw: 40, stop: true },
  { t: 5.8, at: along(HELD, 0.1, 0.55, 0) },
  { t: 6.6, at: [0.6, 0, round(-1.6 + FAR)] },
  { t: 7.4, at: HOME },
  { t: 7.7, at: HOME, yaw: -100, stop: true },
  { t: 8.1, at: HOME, yaw: -100, size: 0.001, stop: true },
], [{ t: 0, move: 'sit' }, { t: 5.3, move: 'run', fade: 0.15 }]);
objects.push(lion6, mouse6);
step(BEATS.letgo.say, LENGTH.letgo, { show: [...word(BEATS.letgo), lion6.id, mouse6.id] });

/* 7. The net: down out of the tree onto him; he heaves against it and cannot get out. */
const HEAVES7 = [5.0, 6.6, 8.2];
const heaving = (times, base = LION) => times.flatMap((h) => [
  { t: h, at: base, yaw: LY, stop: true },
  { t: h + 0.45, at: [base[0], round(base[1] + 0.09), base[2]], yaw: LY, stop: true },
  { t: h + 0.9, at: base, yaw: LY, stop: true },
]);
const lion7 = lion('lion7', [asleep(0), ...heaving(HEAVES7)], [{ t: 0, move: 'sleep' }, { t: 3.4, move: 'snarl', fade: 0.2 }]);
const net7 = net('net7', { drop: 3.0, heave: HEAVES7.join(',') });
objects.push(lion7, net7);
step(BEATS.net.say, LENGTH.net, { show: [...word(BEATS.net), lion7.id, net7.id] });

/* 8. He roars and roars, heaving in the net. */
const HEAVES8 = [0.6, 2.2, 3.8, 5.4];
const lion8 = lion('lion8', [{ t: 0, at: LION, yaw: LY, stop: true }, ...heaving(HEAVES8)], [{ t: 0, move: 'snarl' }], { calls: 2.6 });
lion8.sound = 'bigroar.mp3';
const net8 = net('net8', { heave: HEAVES8.join(',') });
objects.push(lion8, net8);
step(BEATS.roar.say, LENGTH.roar, { show: [...word(BEATS.roar), lion8.id, net8.id] });

/* 9. The mouse hears, pops out of its hole, and runs to the net, to the hem by the lion's front. */
const lion9 = lion('lion9', [{ t: 0, at: LION, yaw: LY, stop: true }, ...heaving([1.0, 7.0])], [{ t: 0, move: 'look' }]);
const net9 = net('net9', { heave: '1,7' });
const mouse9 = mouse('mouse9', [
  { t: 0, at: HOME, yaw: -100, size: 0.001, stop: true },
  { t: 0.8, at: HOME, yaw: -100, size: 0.001, stop: true },
  { t: 1.2, at: HOME, yaw: -100, size: 1, stop: true },
  { t: 3.0, at: HOME, yaw: -120, stop: true },
  { t: 3.8, at: [0.7, 0, round(-1.6 + FAR)] },
  { t: 4.8, at: AT_HOLE },
  { t: 5.1, at: AT_HOLE, yaw: FACE, stop: true },
], [{ t: 0, move: 'fidget' }, { t: 3.0, move: 'run', fade: 0.15 }, { t: 5.1, move: 'fidget', fade: 0.2 }]);
objects.push(lion9, net9, mouse9);
step(BEATS.help.say, LENGTH.help, { show: [...word(BEATS.help), lion9.id, net9.id, mouse9.id] });

/* 10. He bites the ropes: snip, snip, snip; a strand parts at each bite and the hole grows. */
const lion10 = lion('lion10', [{ t: 0, at: LION, yaw: LY, stop: true }], [{ t: 0, move: 'look' }]);
const net10 = net('net10', { bites: BITES.join(',') });
const mouse10 = mouse('mouse10', [{ t: 0, at: AT_HOLE, yaw: FACE, stop: true }], [
  ...BITES.map((b) => ({ t: round(b - 0.45), move: 'gnaw', fade: 0.1 })),
  { t: 7.0, move: 'fidget', fade: 0.3 },
]);
objects.push(lion10, net10, mouse10);
step(BEATS.bite.say, LENGTH.bite, { show: [...word(BEATS.bite), lion10.id, net10.id, mouse10.id] });

/* 11. Free: the mouse steps back, the net falls slack and slides off him, and he gets up on his feet. */
const STAND = along([LION[0], 0, LION[2]], 0.15, 0, 0);
const lion11 = lion('lion11', [
  { t: 0, at: LION, yaw: LY, stop: true },
  { t: 1.6, at: LION, yaw: LY, stop: true },
  { t: 3.0, at: STAND, yaw: LY, stop: true },
  { t: 4.6, at: STAND, yaw: -35, stop: true },
], [{ t: 0, move: 'look' }, { t: 3.0, move: 'snarl', fade: 0.3 }, { t: 5.0, move: 'look', fade: 0.4 }]);
const net11 = net('net11', { had: BITES.length, slack: 1.0 });
const ASIDE = [0.5, 0, round(-1.45 + FAR)];
const mouse11 = mouse('mouse11', [
  { t: 0, at: AT_HOLE, yaw: FACE, stop: true },
  { t: 0.3, at: AT_HOLE, yaw: FACE, stop: true },
  { t: 1.1, at: ASIDE },
  { t: 1.4, at: ASIDE, yaw: -80, stop: true },
], [{ t: 0, move: 'fidget' }, { t: 0.3, move: 'run', fade: 0.1 }, { t: 1.4, move: 'sit', fade: 0.2 }]);
objects.push(lion11, net11, mouse11);
step(BEATS.free.say, LENGTH.free, { show: [...word(BEATS.free), lion11.id, net11.id, mouse11.id] });

/* 12. Friends: the lion bends to the mouse; the mouse hops up onto his back and sits there. */
const RIDE = [round(STAND[0] + 0.02), 0.95, round(STAND[2] + 0.02)];
const NET_OFF = net('netOff', { had: BITES.length, slack: 0 });
const lion12 = lion('lion12', [{ t: 0, at: STAND, yaw: -35, stop: true }], [{ t: 0, move: 'look' }]);
const mouse12 = mouse('mouse12', [
  { t: 0, at: ASIDE, yaw: -80, stop: true },
  { t: 3.0, at: ASIDE, yaw: -80, stop: true },
  { t: 3.8, at: along(STAND, -0.1, 0.45, 0) },
  { t: 4.4, at: RIDE, yaw: LY, arc: 0.25, stop: true },
  { t: 5.4, at: RIDE, yaw: -35, stop: true },
], [{ t: 0, move: 'sit' }, { t: 3.0, move: 'run', fade: 0.15 }, { t: 4.6, move: 'fidget', fade: 0.3 }]);
objects.push(NET_OFF, lion12, mouse12);
step(BEATS.friends.say, LENGTH.friends, { show: [...word(BEATS.friends), NET_OFF.id, lion12.id, mouse12.id] });

/* 13. The moral: the two friends together, the empty net lying in the leaves. */
const lion13 = lion('lion13', [{ t: 0, at: STAND, yaw: -35, stop: true }], [{ t: 0, move: 'look' }]);
const mouse13 = mouse('mouse13', [{ t: 0, at: RIDE, yaw: -35, stop: true }], [{ t: 0, move: 'fidget' }], { loop: [0, 7] });
objects.push(lion13, mouse13);
step(BEATS.moral.say, LENGTH.moral, { show: [...word(BEATS.moral), NET_OFF.id, lion13.id, mouse13.id] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Lion and the Mouse, told in the story pattern of the Thirsty Crow (see tools/build/storycrow.js): "Hello kids!" under the title, then one beat of the story a step, each with its key word in solid letters and Hindi on a card, the animals acting it, and the moral last. ' +
    'In a clearing of the Gir jungle in the dry season: the lion sleeps under a big tree; a mouse runs over his back; he wakes, pounces and holds it; it begs, he laughs and lets it go. ' +
    'Later a hunter\'s net falls on him (only the net is seen, never a hunter); he roars; the mouse runs to the net and bites the ropes, a strand parting at each bite, until there is a hole; the net falls off, he stands, and the mouse rides on his back. Moral: be kind; no one is too small to help. ' +
    'Covers the sheet\'s LKG English "Story: The Lion and the Mouse" and the Hindi "कहानी: शेर और चूहा".',
  budget: {
    triangles: 340000,
    drawCalls: 210,
    distinctProps: 8,
    why:
      'The checker adds up every object of every step: the lion is placed thirteen times and the mouse eleven (one each per step, because each step plays its own part), and counts them all at once. ' +
      'A step shows one lion, one mouse and at most one net: measured in the browser, the busiest step draws about 92,000 triangles. ' +
      'A Gir clearing is known by its big shade tree, grey rock outcrops and boulders, a fallen log, and the forest beyond; the bare trees and hills are built from numbers. ' +
      'The heavy ones (the shade tree, the rocks) are few and far; the story\'s own net is built from numbers too.',
  },
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
