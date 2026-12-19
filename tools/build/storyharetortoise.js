#!/usr/bin/env node
/**
 * The Hare and the Tortoise (खरगोश और कछुआ), raced on a dirt track through
 * dry scrub hills.
 *
 *   node tools/build/storyharetortoise.js    rewrites app/stages/daudpath.json
 *                                            and app/lessons/eng-lkg-story-hare-tortoise.json
 *
 * Told in the story pattern of tools/build/storycrow.js (read its note): the
 * title and "Hello kids!" first, then one beat of the story a step with its key
 * word in solid letters and its Hindi on a card, the animals acting the beat
 * while the voice tells it, and the moral last.
 *
 * The place (`daudpath`) is a race track of pale sandy earth laid across the
 * child's view, from the start on the left to a finish line of bunting on the
 * right, about four metres off all the way, so the whole race is seen side
 * on without turning round. Red earth, rocks and thorn scrub, a big mango
 * tree on the far side of the track halfway (where the hare naps), bare brown
 * hills: no lawn. A deer, a fox and a monkey watch from beyond the finish and
 * cheer the winner.
 *
 * The tortoise walks the whole race in four steps (race, sleep, steady,
 * finish), never stopping; the hare is past the tree in a moment and sleeps
 * there through two of them, wakes, and arrives after the tortoise. Each
 * animal's part is a score in seconds from the start of its step (`perform`).
 * If a recorded line runs longer, `npm run content:timing` lengthens the step;
 * move the beats, not the words.
 *
 * The sheet asked for: LKG English "Story: The Hare and the Tortoise", and
 * Hindi "कहानी: खरगोश और कछुआ".
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-lkg-story-hare-tortoise';
const STAGE = 'daudpath';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };
const round = (v) => Number(v.toFixed(3));
const TINY = 0.0001;
const DEG = Math.PI / 180;

/* ------------------------------------------------------- the track -- */

/** Start on the left, finish on the right, a little nearer: about four metres off all the way. */
const S = [-3.1, -4.4];
const F = [2.4, -3.2];
const D = [F[0] - S[0], F[1] - S[1]];
const LEN = Math.hypot(...D);
const ALONG = [D[0] / LEN, D[1] / LEN];
/** Across the track, towards the child. */
const NEAR = [-ALONG[1], ALONG[0]];
/** Which way an animal running from start to finish faces, in degrees (0 faces the child, +Z). */
const RUNYAW = round(Math.atan2(ALONG[0], ALONG[1]) / DEG);

/** A point `u` of the way from start (0) to finish (1), `side` metres towards the child. */
const P = (u, side = 0, y = 0) => [round(S[0] + D[0] * u + NEAR[0] * side), y, round(S[1] + D[1] * u + NEAR[1] * side)];

/** The two lanes: the tortoise's nearer the child, the hare's further off. */
const TLANE = 0.32;
const HLANE = -0.32;

/** The mango tree on the far side of the track, a little before halfway, and the hare's bed in its shade. */
const TREE_U = 0.36;
const TREE = P(TREE_U, -2.6);
const NAP = P(TREE_U + 0.1, -1.25);

const middle = P(0.5);
const trackYaw = round(Math.atan2(-ALONG[0], -ALONG[1]) / DEG); // the path's own length runs along its -Z

const props = [
  // The track: pale sandy earth, from a little behind the start to well past the finish.
  { build: 'path', contact: false, castShadow: false, position: at(middle[0], 0.004, middle[2]), rotation: at(0, trackYaw, 0),
    params: { length: round(LEN + 4), width: 1.8, kerb: 0, surface: 'earth', repeat: 7, tint: '#e0b38e' },
    _comment: 'The race track, start (left) to finish (right).' },

  // Start and finish: a string of flags across the track at each.
  { build: 'flagline', position: '0 0 0', contact: false, castShadow: false,
    params: {
      lines: `${P(0, 1.9).filter((_, i) => i !== 1).join(' ')}, ${P(0, -1.15).filter((_, i) => i !== 1).join(' ')}; ${P(1, 1.9).filter((_, i) => i !== 1).join(' ')}, ${P(1, -1.15).filter((_, i) => i !== 1).join(' ')}`,
      height: 1.9, every: 0.34, size: 0.24, sag: 0.08,
    },
    _comment: 'Bunting on two poles across the track at the start and at the finish; the near pole stands well off the track so it never hides a runner.' },

  // The mango tree halfway, where the hare lies down.
  { model: need('realmangotree'), position: at(TREE[0], 0, TREE[2]), rotation: '0 40 0', scale: '0.8 0.8 0.8', contact: false,
    _comment: 'The tree the hare naps under: on the far side of the track, a little before halfway.' },

  // Rocks and scrub along the track.
  { model: need('realboulder'), position: at(...P(0.18, -1.6)), rotation: '0 30 0', contact: false },
  { model: need('realboulder'), position: at(...P(0.78, 1.7)), rotation: '0 120 0', scale: '0.8 0.8 0.8', contact: false },
  { model: need('realrocks'), position: at(...P(0.78, -1.5)), rotation: '0 70 0', contact: false },
  { model: need('realrocks'), position: at(...P(0.3, 1.45)), rotation: '0 -20 0', contact: false },
  { model: need('realboulder'), position: at(...P(-0.25, -1.9)), rotation: '0 200 0', scale: '1.3 1.1 1.3', contact: false },

  // Far trees in a ring, and bare brown hills.
  { build: 'treeline', position: '0 0 0', contact: false, castShadow: false,
    params: { model: need('realmangotreefar'), count: 16, inner: 22, outer: 60, arc: 360, facing: 0, height: 8, seed: 31 } },
  { build: 'hills', params: { radius: 110, count: 16, height: 20, width: 42, color: '#a27a50', haze: '#e7d6bb', seed: 12 },
    position: '0 0 0', castShadow: false, contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'A race track of pale sandy earth across red scrubland, for the story of the hare and the tortoise: start (bunting) on the left, finish (bunting) on the right, both about four metres off; ' +
    'a mango tree on the far side halfway (where the hare naps), rocks and thorn scrub, far trees, bare brown hills: no lawn (Manas, 16 December 2026). WRITTEN BY tools/build/storyharetortoise.js: change the place there, not here.',
  sky: { hdri: 'beach.jpg', intensity: 0.55, turn: 0, _comment: 'A clear sky; the sun lights the place, so the shadows are dark.' },
  ground: { color: 'sand_color.jpg', normal: 'sand_normal.jpg', rough: 'sand_rough.jpg', ao: 'sand_ao.jpg', repeat: 40 },
  sun: {
    position: '-8 13 7', color: '#fff0d2', intensity: 2.6,
    _comment: 'High and hard, from behind the child on the left: the runners throw short dark shadows away to the right.',
  },
  light: { sky: '#e4ecf2', ground: '#b98a62', intensity: 0.3 },
  fog: { color: '#e9dcc4', near: 40, far: 140 },
  shadows: true,
  shadow: { extent: 11, mapSize: 3072, centre: '0 0 -4', contactLift: 0.02, _comment: 'Tight round the track, so the animals\' shadows are sharp.' },
  start: { position: '0 1.25 0.2', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

/** Where a beat's word hangs: over the track right of the tree, in front of its crown. */
const WHERE = {
  word: { x: 1.75, y: 2.35, z: -3.2, most: 0.42, widest: 2.8 },
  hindi: { y: 1.88, height: 0.3 },
};

const BEATS = {
  hello: {
    key: 'Title', word: 'HARE AND TORTOISE', hindi: 'खरगोश और कछुआ', ink: '#d6332b',
    say: { en: 'Hello kids! Let us hear a story. It is called The Hare and the Tortoise.', hi: 'नमस्ते बच्चो! आओ, एक कहानी सुनें। इसका नाम है खरगोश और कछुआ।' },
  },
  fast: {
    key: 'Fast', word: 'FAST', hindi: 'तेज़', ink: '#d6332b',
    say: { en: 'Once there was a hare. He could run very fast. He laughed at the tortoise. You are so slow!', hi: 'एक खरगोश था। वह बहुत तेज़ दौड़ता था। वह कछुए पर हँसा। तुम कितने धीमे हो!' },
  },
  slow: {
    key: 'Slow', word: 'SLOW', hindi: 'धीमा', ink: '#00756b',
    say: { en: 'The tortoise walked slowly, step by step. He said, let us have a race!', hi: 'कछुआ धीरे-धीरे, एक-एक कदम चलता था। उसने कहा, चलो, दौड़ लगाते हैं!' },
  },
  race: {
    key: 'Race', word: 'RACE', hindi: 'दौड़', ink: '#1c5fc0',
    say: { en: 'Ready, steady, go! The race began. The hare ran far ahead.', hi: 'एक, दो, तीन, दौड़ो! दौड़ शुरू हुई। खरगोश बहुत आगे निकल गया।' },
  },
  sleep: {
    key: 'Sleep', word: 'SLEEP', hindi: 'सोना', ink: '#5b3fb0',
    say: { en: 'The tortoise was far behind. I have time for a nap, said the hare. He lay down under a tree and fell asleep.', hi: 'कछुआ बहुत पीछे था। खरगोश ने सोचा, मैं थोड़ा सो लेता हूँ। वह पेड़ के नीचे लेटकर सो गया।' },
  },
  steady: {
    key: 'Steady', word: 'STEADY', hindi: 'लगातार', ink: '#2f8f3a',
    say: { en: 'The tortoise did not stop. Slowly and steadily, he walked on, past the sleeping hare.', hi: 'कछुआ रुका नहीं। धीरे-धीरे, लगातार, वह सोते हुए खरगोश के पास से आगे निकल गया।' },
  },
  finish: {
    key: 'Finish', word: 'FINISH', hindi: 'मंज़िल', ink: '#b4531c',
    say: { en: 'On and on he walked, and he reached the finish line!', hi: 'वह चलता रहा, चलता रहा, और मंज़िल तक पहुँच गया!' },
  },
  wake: {
    key: 'Wake', word: 'WAKE UP', hindi: 'जागना', ink: '#a0461f',
    say: { en: 'The hare woke up. He ran as fast as he could. But it was too late!', hi: 'खरगोश की नींद खुली। वह पूरी तेज़ी से दौड़ा। पर अब बहुत देर हो चुकी थी!' },
  },
  win: {
    key: 'Win', word: 'WIN', hindi: 'जीत', ink: '#c2185b',
    say: { en: 'The tortoise won the race! All the animals cheered for him.', hi: 'कछुआ दौड़ जीत गया! सब जानवरों ने उसके लिए तालियाँ बजाईं।' },
  },
  moral: {
    key: 'Moral', word: 'SLOW AND STEADY', hindi: 'धीरे-धीरे, लगातार', ink: '#c2185b',
    say: { en: 'Slow and steady wins the race. Do not show off, and never stop trying!', hi: 'धीरे-धीरे और लगातार चलने वाला ही जीतता है। घमंड मत करो, और कोशिश मत छोड़ो!' },
  },
};

/** How long each step stays up, in ms; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 8500, fast: 11000, slow: 10000, race: 9500, sleep: 13000, steady: 11000, finish: 9000, wake: 10500, win: 9000, moral: 10000 };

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

/* ------------------------------------------------------ the animals -- */

/** The hare, twice as big as life so it reads across the track (a picture-book size, like the crow's). */
const HARE = {
  k: 2.2,
  moves: {
    idle: { clip: 'Armature|Idle  ' },
    run: { clip: 'Armature|run ', speed: 1.6 },
    walk: { clip: 'Armature|walk', speed: 1.1 },
    nap: { clip: 'Armature|Idle  ', from: 0.4, to: 0.4 },
  },
};

/** The tortoise, twice as big too; its walk is the model's own (`Object_0`, 4.2 seconds a stride pair). */
const TORT = {
  k: 2.0,
  moves: {
    walk: { clip: 'Object_0', speed: 1.4 },
    plod: { clip: 'Object_0', speed: 0.9 },
    still: { clip: 'Object_0', from: 0.05, to: 0.05 },
  },
};

function animal(kind, model, id, path, play, more = {}) {
  const k = kind.k;
  const used = Object.fromEntries(Object.entries(kind.moves).filter(([name]) => play.some((p) => p.move === name)));
  return {
    id, model, position: at(...path[0].at), scale: at(k, k, k), contact: false,
    perform: { moves: used, play, path: path.map((p) => ({ ...p, t: round(p.t) })), ...more },
  };
}
const hare = (id, path, play, more) => animal(HARE, need('realhare'), id, path, play, more);
const tortoise = (id, path, play, more) => animal(TORT, need('realtortoise'), id, path, play, more);

/** The tortoise walking from `u0` to `u1` along its lane between seconds `t0` and `t1`, a place every metre or so. */
function plod(u0, u1, t0, t1, { from = 0, stopAtEnd = true } = {}) {
  const n = Math.max(2, Math.ceil(Math.abs(u1 - u0) * LEN / 0.8));
  const out = [];
  if (from < t0) out.push({ t: from, at: P(u0, TLANE), yaw: RUNYAW, stop: true });
  for (let i = 0; i <= n; i += 1) {
    const k = i / n;
    out.push({ t: t0 + (t1 - t0) * k, at: P(u0 + (u1 - u0) * k, TLANE), yaw: RUNYAW, ...(i === 0 || (i === n && stopAtEnd) ? { stop: true } : {}) });
  }
  return out;
}

/** The tortoise's place in the race at the start and end of each step. */
const RACE = { race: [0, 0.14], sleep: [0.14, 0.36], steady: [0.36, 0.7], finish: [0.7, 1.1] };

/** Facing the child, a little turned towards the track. */
const FACE = 20;
/** Where the hare stands at the start, and the tortoise beside it. */
const HSTART = P(0, HLANE);
const TSTART = P(0, TLANE);
/** Where the tortoise ends: just over the line. And where the hare stops, after it. */
const TEND = P(1.1, TLANE);
const HEND = P(0.9, HLANE - 0.35);

/* 1. Hello: the two of them at the start, the hare looking about, the tortoise still. */
const hare1 = hare('hare1', [{ t: 0, at: HSTART, yaw: FACE, stop: true }], [{ t: 0, move: 'idle' }]);
const tort1 = tortoise('tort1', [{ t: 0, at: TSTART, yaw: FACE + 15, stop: true }], [{ t: 0, move: 'still' }]);
objects.push(hare1, tort1);
step(BEATS.hello.say, LENGTH.hello, { show: [...word(BEATS.hello), hare1.id, tort1.id] });

/* 2. Fast: the hare dashes off along the track and back in a wide loop, then stands by the tortoise and laughs (hops). */
const loop = [
  { t: 0, at: HSTART, yaw: FACE, stop: true },
  { t: 1.2, at: HSTART, yaw: RUNYAW, stop: true },
  { t: 2.0, at: P(0.22, HLANE) },
  { t: 2.8, at: P(0.42, -0.9) },
  { t: 3.5, at: P(0.38, 1.4) },
  { t: 4.3, at: P(0.15, 1.5) },
  { t: 5.0, at: P(-0.05, 0.9) },
  { t: 5.6, at: P(-0.03, HLANE), yaw: 60, stop: true },
  { t: 6.4, at: P(-0.03, HLANE), yaw: 60, stop: true },
  { t: 6.7, at: P(-0.03, HLANE), yaw: 60, arc: 0.18 },
  { t: 7.0, at: P(-0.03, HLANE), yaw: 60, stop: true, arc: 0.18 },
  { t: 7.3, at: P(-0.03, HLANE), yaw: 60, stop: true },
];
const hare2 = hare('hare2', loop, [{ t: 0, move: 'idle' }, { t: 1.1, move: 'run', fade: 0.15 }, { t: 5.5, move: 'idle', fade: 0.25 }], { bank: 0.15 });
const tort2 = tortoise('tort2', [{ t: 0, at: TSTART, yaw: FACE + 15, stop: true }, { t: 6.0, at: TSTART, yaw: FACE + 15, stop: true }, { t: 7.5, at: TSTART, yaw: -40, stop: true }], [{ t: 0, move: 'still' }]);
objects.push(hare2, tort2);
step(BEATS.fast.say, LENGTH.fast, { show: [...word(BEATS.fast), hare2.id, tort2.id] });

/* 3. Slow: the tortoise walks slowly up to the line, step by step; the hare waits there, tapping about. */
const HWAIT = P(-0.03, HLANE);
const tort3 = tortoise('tort3', [
  { t: 0, at: P(-0.2, TLANE), yaw: RUNYAW, stop: true },
  { t: 0.6, at: P(-0.2, TLANE), yaw: RUNYAW, stop: true },
  { t: 6.0, at: TSTART, yaw: RUNYAW, stop: true },
  { t: 7.4, at: TSTART, yaw: -40, stop: true },
], [{ t: 0, move: 'still' }, { t: 0.5, move: 'plod', fade: 0.3 }, { t: 6.0, move: 'still', fade: 0.4 }]);
const hare3 = hare('hare3', [{ t: 0, at: HWAIT, yaw: 60, stop: true }, { t: 4, at: HWAIT, yaw: 20, stop: true }, { t: 7, at: HWAIT, yaw: 60, stop: true }], [{ t: 0, move: 'idle' }], { loop: [0, 7] });
objects.push(tort3, hare3);
step(BEATS.slow.say, LENGTH.slow, { show: [...word(BEATS.slow), tort3.id, hare3.id] });

/* 4. Race: go! The hare is off and past the tree in moments; the tortoise sets off, slowly. */
const GO = 2.6;
const hare4 = hare('hare4', [
  { t: 0, at: HSTART, yaw: RUNYAW, stop: true },
  { t: GO, at: HSTART, yaw: RUNYAW, stop: true },
  { t: GO + 1.4, at: P(0.3, HLANE) },
  { t: GO + 2.4, at: P(0.5, HLANE) },
  { t: GO + 3.2, at: P(0.6, HLANE - 0.1), yaw: RUNYAW + 150, stop: true },
  { t: GO + 4.4, at: P(0.6, HLANE - 0.1), yaw: RUNYAW + 150, stop: true },
], [{ t: 0, move: 'idle' }, { t: GO - 0.1, move: 'run', fade: 0.1 }, { t: GO + 3.0, move: 'idle', fade: 0.25 }]);
const tort4 = tortoise('tort4', plod(...RACE.race, GO + 0.2, LENGTH.race / 1000, { from: 0, stopAtEnd: false }), [
  { t: 0, move: 'still' }, { t: GO, move: 'walk', fade: 0.3 },
]);
objects.push(hare4, tort4);
step(BEATS.race.say, LENGTH.race, { show: [...word(BEATS.race), hare4.id, tort4.id] });

/* 5. Sleep: the hare looks back down the track, ambles back to the tree, lies down and sleeps (Z z z). The tortoise plods on. */
const HLOOK = P(0.6, HLANE - 0.1);
const LIE = 7.0;
const hare5 = hare('hare5', [
  { t: 0, at: HLOOK, yaw: RUNYAW + 150, stop: true },
  { t: 3.2, at: HLOOK, yaw: RUNYAW + 150, stop: true },
  { t: 3.8, at: HLOOK, yaw: RUNYAW + 200, stop: true },
  { t: 6.0, at: NAP, yaw: -150 },
  { t: 6.6, at: NAP, yaw: 30, stop: true },
  { t: LIE, at: NAP, yaw: 30, pitch: -14, stop: true },
], [{ t: 0, move: 'idle' }, { t: 3.6, move: 'walk', fade: 0.25 }, { t: 6.4, move: 'nap', fade: 0.6 }]);
const zAbove = (id) => ({
  id, build: 'sleepz', contact: false, castShadow: false,
  params: { size: 0.3, rise: 0.9, every: 3.4 },
  position: at(NAP[0] + 0.15, 0.92, NAP[2]),
});
const z5 = { ...zAbove('sleepZ5'), arrive: 'fade' };
const tort5 = tortoise('tort5', plod(...RACE.sleep, 0, LENGTH.sleep / 1000, { stopAtEnd: false }), [{ t: 0, move: 'walk' }]);
objects.push(hare5, tort5, z5);
step(BEATS.sleep.say, LENGTH.sleep, { show: [...word(BEATS.sleep), hare5.id, tort5.id, z5.id] });

/* 6. Steady: the hare asleep under the tree; the tortoise walks on past him. */
const asleep = (id) => hare(id, [{ t: 0, at: NAP, yaw: 30, pitch: -14, stop: true }, { t: 1.6, at: NAP, yaw: 30, pitch: -20, stop: true }, { t: 3.2, at: NAP, yaw: 30, pitch: -14, stop: true }], [{ t: 0, move: 'nap' }], { loop: [0, 3.2] });
const hare6 = asleep('hare6');
const z6 = zAbove('sleepZ6');
const tort6 = tortoise('tort6', plod(...RACE.steady, 0, LENGTH.steady / 1000, { stopAtEnd: false }), [{ t: 0, move: 'walk' }]);
objects.push(hare6, z6, tort6);
step(BEATS.steady.say, LENGTH.steady, { show: [...word(BEATS.steady), hare6.id, z6.id, tort6.id] });

/* 7. Finish: the tortoise over the line; the hare still asleep; the watchers turn to look. */
const hare7 = asleep('hare7');
const z7 = zAbove('sleepZ7');
const tort7 = tortoise('tort7', [
  ...plod(RACE.finish[0], RACE.finish[1], 0, 6.2),
  { t: 7.2, at: TEND, yaw: FACE, stop: true },
], [{ t: 0, move: 'walk' }, { t: 6.1, move: 'still', fade: 0.5 }]);
objects.push(hare7, z7, tort7);

/* The watchers beyond the finish: a deer, a fox and a monkey on a rock. They cheer on steps 7 and 9. */
const DEER = P(1.18, -2.6);
const FOX = P(1.3, 1.3);
const ROCK = P(1.22, -1.1);
const watchers = [
  { id: 'deer', model: need('realdeer'), position: at(...DEER), rotation: '0 -110 0', contact: false,
    perform: { moves: { eat: { clip: 'Stand_Eating_01', speed: 0.8 } }, play: [{ t: 0, move: 'eat' }], path: [{ t: 0, at: DEER, yaw: -110, stop: true }] } },
  { id: 'fox', model: need('realfox'), position: at(...FOX), rotation: '0 -120 0', contact: false,
    perform: { moves: { idle: { clip: 'A3_Stand_Idle_01' } }, play: [{ t: 0, move: 'idle' }], path: [{ t: 0, at: FOX, yaw: -120, stop: true }] } },
  { id: 'monkeyRock', model: need('realboulder'), position: at(...ROCK), rotation: '0 10 0', scale: '0.9 0.9 0.9', contact: false },
];
const ROCKTOP = round(library.realboulder.height * 0.9 - 0.04);
const MONKEY = [ROCK[0], ROCKTOP, ROCK[2]];
/** The monkey on its rock: sitting, or jumping for joy (`cheer` from second `from`). */
const monkey = (id, cheer = null) => {
  const path = [{ t: 0, at: MONKEY, yaw: -140, stop: true }];
  if (cheer !== null) for (let i = 0; i < 4; i += 1) path.push({ t: cheer + i * 0.55, at: MONKEY, yaw: -140, stop: true, arc: 0.28 });
  path.push({ t: (cheer ?? 0) + 2.4, at: MONKEY, yaw: -140, stop: true });
  return { id, model: need('realmonkey'), position: at(...MONKEY), contact: false, perform: { path } };
};
const monkeyStill = monkey('monkeySit');
const monkeyCheer7 = monkey('monkeyCheer7', 6.3);
objects.push(...watchers, monkeyStill, monkeyCheer7);
const watch = ids(watchers);
for (const s of steps) s.show.push(...watch, monkeyStill.id);
step(BEATS.finish.say, LENGTH.finish, { show: [...word(BEATS.finish), hare7.id, z7.id, tort7.id, ...watch, monkeyCheer7.id] });

/* 8. Wake up: the Z z z stop, the hare jumps up, looks, and runs flat out to the finish; the tortoise is already there. */
const hare8 = hare('hare8', [
  { t: 0, at: NAP, yaw: 30, pitch: -14, stop: true },
  { t: 1.2, at: NAP, yaw: 30, stop: true },
  { t: 1.5, at: NAP, yaw: 30, stop: true, arc: 0.25 },
  { t: 1.9, at: NAP, yaw: 80, stop: true },
  { t: 3.0, at: NAP, yaw: 80, stop: true },
  { t: 3.8, at: P(0.55, HLANE) },
  { t: 5.2, at: P(0.85, HLANE) },
  { t: 6.1, at: HEND, yaw: FACE - 20, stop: true },
], [{ t: 0, move: 'nap' }, { t: 1.1, move: 'idle', fade: 0.2 }, { t: 3.0, move: 'run', fade: 0.1 }, { t: 6.0, move: 'idle', fade: 0.3 }]);
const tortDone = (id) => tortoise(id, [{ t: 0, at: TEND, yaw: FACE, stop: true }], [{ t: 0, move: 'still' }]);
const tort8 = tortDone('tort8');
const ZAT = [round(NAP[0] + 0.15), 0.92, NAP[2]];
const z8 = { ...zAbove('sleepZ8'), perform: { path: [{ t: 0, at: ZAT, stop: true }, { t: 1.0, at: ZAT, stop: true }, { t: 1.1, at: ZAT, size: TINY, stop: true }] } };
objects.push(hare8, tort8, z8);
step(BEATS.wake.say, LENGTH.wake, { show: [...word(BEATS.wake), hare8.id, tort8.id, z8.id, ...watch, monkeyStill.id] });

/* 9. Win: the tortoise at the finish, the monkey jumping for joy, the hare with his head down. */
const tort9 = tortoise('tort9', [{ t: 0, at: TEND, yaw: FACE, stop: true }, { t: 2.5, at: TEND, yaw: FACE - 30, stop: true }, { t: 5, at: TEND, yaw: FACE, stop: true }], [{ t: 0, move: 'still' }], { loop: [0, 5] });
const hare9 = hare('hare9', [{ t: 0, at: HEND, yaw: FACE - 20, stop: true }, { t: 1.5, at: HEND, yaw: FACE - 20, pitch: -14, stop: true }], [{ t: 0, move: 'idle' }]);
const monkeyCheer9 = monkey('monkeyCheer9', 1.0);
objects.push(tort9, hare9, monkeyCheer9);
step(BEATS.win.say, LENGTH.win, { show: [...word(BEATS.win), tort9.id, hare9.id, ...watch, monkeyCheer9.id] });

/* 10. The moral: the two of them at the finish. */
const tort10 = tortDone('tort10');
const hare10 = hare('hare10', [{ t: 0, at: HEND, yaw: FACE - 20, stop: true }], [{ t: 0, move: 'idle' }]);
objects.push(tort10, hare10);
step(BEATS.moral.say, LENGTH.moral, { show: [...word(BEATS.moral), tort10.id, hare10.id, ...watch, monkeyStill.id] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Hare and the Tortoise, told in the story pattern (see tools/build/storycrow.js): "Hello kids!" under the title, then one beat of the story a step, each with its key word in solid letters and Hindi on a card, the animals acting it, and the moral last. ' +
    'On a sandy race track across dry scrubland: the hare shows off, running rings round the tortoise; the race starts and the hare is far ahead in moments; he naps under the mango tree (Z z z) while the tortoise walks on, never stopping, past him and over the finish line; ' +
    'the hare wakes and runs, too late. A deer, a fox and a monkey watch at the finish; the monkey jumps for joy. Moral: slow and steady wins the race. ' +
    'Covers the sheet\'s LKG English "Story: The Hare and the Tortoise" and Hindi "कहानी: खरगोश और कछुआ" (the Hindi narration tells it in Hindi).',
  budget: {
    triangles: 560000,
    distinctProps: 8,
    why:
      'One hare and one tortoise are on screen at a time, but each step has its own copy of each (a part replays from its first second, so every step that moves them differently needs its own), and the checker adds all ten copies of each together, twice over for the sun shadow. ' +
      'In the browser the busiest step (the moral, with the words, both runners and the three watchers) draws about 105,000 triangles a frame, shadows included. The place itself is light: a mango tree, three boulders, two heaps of stones, far trees and hills.',
  },
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
