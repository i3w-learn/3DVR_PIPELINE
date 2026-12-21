#!/usr/bin/env node
/**
 * The Little Red Hen (नन्ही लाल मुर्गी), told in a farm yard at the edge of a
 * wheat field.
 *
 *   node tools/build/storyhen.js    rewrites app/stages/khalihan.json
 *                                   and app/lessons/eng-lkg-story-red-hen.json
 *
 * Told in the story pattern of the Thirsty Crow (see tools/build/storycrow.js):
 * "Hello kids!" under the title, then one beat of the story a step with its
 * key word in solid letters and Hindi on a card, the scene acting the beat
 * while the voice tells it, and the moral last.
 *
 * The hen finds grains of wheat. "Who will help me plant it?" "Not I," say the
 * cat, the dog and the duck, lazing in the shade. So she plants it, lets the
 * water in, and it comes up, grows tall and turns gold. Nobody helps her cut
 * it, grind it at the chakki or bake the bread either; she does it all. When
 * she asks who will help her EAT it, they all come running. She is kind: she
 * shares it, and they promise to help next time. Moral: help with the work.
 *
 * The jobs are all drawn in app/src/builders/storyhen.js (the plot, the
 * chakki, the chulha, the plate of rotis), each on the lesson's clock, and the
 * animals' parts are scores for perform.js written here, on the same seconds.
 * One object per step for anything that does something different on that
 * step, because a part replays from its first second each time its step comes
 * round. If a recorded line runs slower or faster, move the beat (the `T`
 * table below), not the words; `npm run content:timing` lengthens a step to
 * its clip.
 *
 * The place (`khalihan`) is a farm yard of beaten earth at harvest time: the
 * hen's own small plot, a stone chakki on a red cloth, a mud chulha, a rope
 * cot under a tree where the three lazy friends rest, and beyond a low bund
 * the big wheat field running gold to the flat horizon, with mud houses on
 * both sides and behind. No lawn.
 *
 * The sheet asked for: LKG English "Story: The Little Red Hen".
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-lkg-story-red-hen';
const STAGE = 'khalihan';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };
const round = (v) => Number(v.toFixed(3));
const TINY = 0.0001;
const DEG = Math.PI / 180;
/** The way to turn to look from one place at another, in degrees (0 faces the child). */
const face = (from, to) => round(Math.atan2(to[0] - from[0], to[2] - from[2]) / DEG);

/* ------------------------------------------------------- the place -- */

/**
 * How far off the whole yard's work is set. It was first laid out from 2.3 m:
 * on a flat screen the chakki and the eating animals were then half behind the
 * teacher's bar whenever a line ran to two rows. This moves it all off together.
 */
const OFF = -0.6;
/** The hen's plot, left; the chakki, right and near; the chulha, right and back. */
const PLOT = { x: -1.2, z: round(-3.1 + OFF), width: 1.3, depth: 1.0, rows: 4 };
const rowZ = (r) => round(PLOT.z + PLOT.depth / 2 - ((r + 0.5) / PLOT.rows) * PLOT.depth);
/** Where the channel comes into the plot, through a gap in its left side, dammed by a clod. */
const GATE = [round(PLOT.x - PLOT.width / 2 - 0.05), 0, PLOT.z];
const CHAKKI = { x: 1.45, z: round(-2.6 + OFF) };
const CHULHA = { x: 1.75, z: round(-3.8 + OFF) };
const BAKED = { x: 1.3, z: round(-3.5 + OFF) };
/** The spilt grains she finds, in front of the plot. */
const GRAINS = { x: -0.2, z: round(-2.35 + OFF) };
/** The three lazy friends, in the shade by the cot at the back. */
const LAZY = { cat: [-0.25, 0, round(-4.25 + OFF)], dog: [0.35, 0, round(-4.5 + OFF)], duck: [0.9, 0, round(-4.25 + OFF)] };
/** Where they all eat at the end: the plate in the middle, the hen behind it. */
const PLATE = [0.4, 0, round(-3.05 + OFF)];
const FEAST = { hen: [0.4, 0, round(-3.5 + OFF)], cat: [-0.1, 0, round(-2.95 + OFF)], dog: [1.02, 0, round(-3.4 + OFF)], duck: [0.72, 0, round(-2.55 + OFF)] };

const props = [
  // The cot in the shade, behind the friends, and the tree over it.
  // (The tree stands well to the right: nearer the middle its trunk and leaves crossed the story's word.)
  { model: need('realcharpai'), position: at(0.35, 0, round(-5.15 + OFF)), rotation: '0 4 0', contact: false },
  { model: need('realneem'), position: '4.9 0 -6.3', rotation: '0 35 0', scale: '0.85 0.85 0.85', contact: false },
  // Hay bales and a water pot about the yard.
  { model: need('realhaybale'), position: '-2.6 0 -5.2', rotation: '0 70 0', contact: false },
  { model: need('realhaybale'), position: '-3.4 0 -4.8', rotation: '0 100 0', contact: false },
  { model: need('realhaybale'), position: '3.0 0 -2.9', rotation: '0 15 0', contact: false },
  { model: need('realmatka'), position: '2.3 0 -4.1', rotation: '0 0 0', contact: false },

  // The big field beyond the bund: wheat, gold, to the horizon.
  { build: 'wheatfield', params: { width: 44, depth: 16, gap: 0.5, height: 0.95, seed: 6 }, position: '0 0 -14.6', contact: false, castShadow: false,
    _comment: 'Ripe wheat from just past the bund to far away: the yard is at the field\'s edge at harvest.' },
  { build: 'wheatfield', params: { width: 60, depth: 30, gap: 1.1, height: 0.95, seed: 9 }, position: '0 0 -36', contact: false, castShadow: false },
  // Trees standing in the fields far off.
  { model: need('realmangotreefar'), position: '-14 0 -30', rotation: '0 20 0', contact: false },
  { model: need('realmangotreefar'), position: '9 0 -34', rotation: '0 140 0', contact: false },
  { model: need('realmangotreefar'), position: '22 0 -26', rotation: '0 80 0', contact: false },

  // The yard's mud houses on the left, the right and behind.
  { model: need('realmudhouse'), position: '-9 0 -1', rotation: '0 90 0', contact: false },
  { model: need('realthatchhouse'), position: '-8 0 8', rotation: '0 130 0', contact: false },
  { model: need('realoldhouse'), position: '9.5 0 2', rotation: '0 -90 0', contact: false },
  { model: need('realmudhouse'), position: '1 0 10.5', rotation: '0 180 0', contact: false },
  { model: need('realmudwall'), position: '-6.2 0 -6.6', rotation: '0 0 0', contact: false },
  { model: need('realmudwall'), position: '7.2 0 -6.6', rotation: '0 0 0', contact: false },
  { model: need('realmudwall'), position: '-6 0 9.5', rotation: '0 175 0', contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'A farm yard of dry beaten earth at the edge of the wheat at harvest, for the story of the little red hen: her own small plot on the left, a stone chakki on a red cloth near on the right, a mud chulha further back, ' +
    'a rope cot under a tree at the back where the three lazy friends rest, and beyond a low bund the big wheat field running gold to the flat horizon. Mud houses on both sides and behind. No lawn. ' +
    'WRITTEN BY tools/build/storyhen.js: change the place there, not here.',
  sky: { hdri: 'beach.jpg', intensity: 0.6, turn: 0, _comment: 'A clear bright sky: the sun, not the sky, lights the place, so the shadows are dark.' },
  ground: { color: 'drymud_color.jpg', normal: 'drymud_normal.jpg', rough: 'drymud_rough.jpg', ao: 'drymud_ao.jpg', repeat: 34 },
  sun: {
    position: '-8 12 7', color: '#fff1d6', intensity: 2.6,
    _comment: 'Morning sun from the child\'s left and behind: the hen, the friends, the chakki and the wheat throw dark shadows ahead and to the right.',
  },
  light: { sky: '#e6edf2', ground: '#b89470', intensity: 0.32 },
  fog: { color: '#eadfc8', near: 35, far: 140 },
  shadows: true,
  shadow: { extent: 12, mapSize: 3072, centre: '0.2 0 -4', contactLift: 0.02, _comment: 'Tight round the yard, so the hen and the jobs throw sharp shadows.' },
  start: { position: '0 1.25 0.3', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const WHERE = {
  word: { x: -0.5, y: 2.6, z: -5.8, most: 0.6, widest: 4.0 },
  hindi: { y: 1.86, height: 0.54 },
};

/** The animals, their sizes in metres tall, and the pieces of their own animation they use. */
const CAST = {
  hen: {
    model: 'realhen', tall: 0.62,
    moves: {
      peck: { clip: 'peck_idle2', speed: 1 },
      stand: { clip: 'peck_idle2', from: 0, to: 0 },
      walk: { clip: 'walk01', speed: 1.1 },
    },
  },
  cat: { model: 'realcat', tall: 0.42, moves: { idle: { clip: 'Take 001' } } },
  dog: {
    model: 'realdog', tall: 0.72,
    moves: { walk: { clip: 'Animation', speed: 1.3 }, run: { clip: 'Animation', speed: 2.2 }, stand: { clip: 'Animation', from: 0, to: 0 } },
  },
  duck: {
    model: 'realduck', tall: 0.5,
    moves: { walk: { clip: 'walk', speed: 1 }, run: { clip: 'walk', speed: 1.7 }, stand: { clip: 'walk', from: 0, to: 0 } },
  },
};

const BEATS = {
  hello: {
    key: 'Title', word: 'LITTLE RED HEN', hindi: 'नन्ही लाल मुर्गी', ink: '#c62828',
    say: { en: 'Hello kids! Let us hear a story. It is called The Little Red Hen.', hi: 'नमस्ते बच्चो! आओ, एक कहानी सुनें। इसका नाम है नन्ही लाल मुर्गी।' },
  },
  grains: {
    key: 'Grains', word: 'GRAINS', hindi: 'दाने', ink: '#b5761b',
    say: { en: 'One day, the little red hen was pecking in the yard. She found some grains of wheat.', hi: 'एक दिन नन्ही लाल मुर्गी आँगन में दाना चुग रही थी। उसे गेहूँ के कुछ दाने मिले।' },
  },
  notI: {
    key: 'NotI', word: 'NOT I', hindi: 'मैं नहीं', ink: '#5d4037',
    say: {
      en: '"Who will help me plant the wheat?" asked the hen. "Not I," said the cat. "Not I," said the dog. "Not I," said the duck.',
      hi: '"गेहूँ बोने में कौन मेरी मदद करेगा?" मुर्गी ने पूछा। "मैं नहीं," बिल्ली बोली। "मैं नहीं," कुत्ता बोला। "मैं नहीं," बत्तख बोली।',
    },
  },
  plant: {
    key: 'Plant', word: 'PLANT', hindi: 'बोना', ink: '#6d4c2f',
    say: { en: '"Then I will plant it myself," said the hen. And she did. She put the grains in the ground, row by row.', hi: '"तो मैं ख़ुद बोऊँगी," मुर्गी ने कहा। और उसने बो दिया। उसने एक-एक कतार में दाने ज़मीन में डाले।' },
  },
  water: {
    key: 'Water', word: 'WATER', hindi: 'पानी', ink: '#1c5fc0',
    say: { en: 'She let the water in. The water ran into her little field. Soon, small green shoots came up!', hi: 'उसने पानी छोड़ा। पानी उसके छोटे खेत में बह आया। जल्दी ही छोटे-छोटे हरे अंकुर निकल आए!' },
  },
  grow: {
    key: 'Grow', word: 'GROW', hindi: 'बढ़ना', ink: '#2e7d32',
    say: { en: 'The sun shone, and the wheat grew. It grew tall, and it turned gold!', hi: 'धूप खिली, और गेहूँ बढ़ने लगा। वह लंबा हो गया, और सुनहरा हो गया!' },
  },
  cut: {
    key: 'Cut', word: 'CUT', hindi: 'काटना', ink: '#ad1457',
    say: {
      en: '"Who will help me cut the wheat?" "Not I," said the cat. "Not I," said the dog. "Not I," said the duck. So the hen cut it herself.',
      hi: '"गेहूँ काटने में कौन मेरी मदद करेगा?" "मैं नहीं," बिल्ली बोली। "मैं नहीं," कुत्ता बोला। "मैं नहीं," बत्तख बोली। तो मुर्गी ने ख़ुद गेहूँ काटा।',
    },
  },
  grind: {
    key: 'Grind', word: 'GRIND', hindi: 'पीसना', ink: '#546e7a',
    say: {
      en: '"Who will help me grind the wheat?" "Not I," said the cat. "Not I," said the dog. "Not I," said the duck. So the hen turned the chakki, and made the flour herself.',
      hi: '"गेहूँ पीसने में कौन मेरी मदद करेगा?" "मैं नहीं," बिल्ली बोली। "मैं नहीं," कुत्ता बोला। "मैं नहीं," बत्तख बोली। तो मुर्गी ने ख़ुद चक्की चलाई और आटा बनाया।',
    },
  },
  bake: {
    key: 'Bake', word: 'BAKE', hindi: 'सेंकना', ink: '#e65100',
    say: {
      en: '"Who will help me bake the bread?" "Not I," said the cat. "Not I," said the dog. "Not I," said the duck. So the hen baked the bread herself. Mmm, it smelled so good!',
      hi: '"रोटी सेंकने में कौन मेरी मदद करेगा?" "मैं नहीं," बिल्ली बोली। "मैं नहीं," कुत्ता बोला। "मैं नहीं," बत्तख बोली। तो मुर्गी ने ख़ुद रोटी सेंकी। वाह, कितनी अच्छी ख़ुशबू आई!',
    },
  },
  eat: {
    key: 'Eat', word: 'EAT', hindi: 'खाना', ink: '#6a1b9a',
    say: {
      en: '"Who will help me eat the bread?" asked the hen. "I will!" said the cat. "I will!" said the dog. "I will!" said the duck. And they all came running!',
      hi: '"रोटी खाने में कौन मेरी मदद करेगा?" मुर्गी ने पूछा। "मैं!" बिल्ली बोली। "मैं!" कुत्ता बोला। "मैं!" बत्तख बोली। और सब दौड़े चले आए!',
    },
  },
  share: {
    key: 'Share', word: 'SHARE', hindi: 'बाँटना', ink: '#00838f',
    say: { en: '"You did not help me," said the hen. But the little red hen was kind. She shared the bread with them all.', hi: '"तुमने मेरी मदद नहीं की," मुर्गी ने कहा। पर नन्ही लाल मुर्गी दयालु थी। उसने सबके साथ रोटी बाँटी।' },
  },
  help: {
    key: 'Help', word: 'HELP', hindi: 'मदद', ink: '#2e7d32',
    say: { en: '"Thank you!" said the cat, the dog and the duck. "Next time, we will help you!"', hi: '"धन्यवाद!" बिल्ली, कुत्ते और बत्तख ने कहा। "अगली बार हम तुम्हारी मदद करेंगे!"' },
  },
  moral: {
    key: 'Moral', word: 'WORK TOGETHER', hindi: 'मिलकर काम करो', ink: '#c2185b',
    say: { en: 'Always help with the work. When we all work together, we can all share the bread!', hi: 'काम में हमेशा मदद करो। जब हम सब मिलकर काम करते हैं, तो सब मिलकर रोटी खाते हैं!' },
  },
};

/** How long each step stays up, in ms; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 8000, grains: 9500, notI: 12000, plant: 12500, water: 11500, grow: 9500, cut: 15500, grind: 17000, bake: 17500, eat: 13500, share: 12000, help: 9500, moral: 10000 };

/**
 * When each animal says its line, in seconds into the step, on the "Not I"
 * steps (the question takes about four seconds; each answer about two).
 */
const SAYS = { cat: 4.4, dog: 6.4, duck: 8.4 };
// Measured from the recorded English clips (Whisper word times, 2026-12-19): when
// each animal starts its "Not I" (or "I will!" on step 10), step by step.
const SAYS_AT = {
  3: { cat: 3.2, dog: 5.0, duck: 6.7 },
  7: { cat: 2.1, dog: 3.85, duck: 5.3 },
  8: { cat: 2.0, dog: 3.45, duck: 5.0 },
  9: { cat: 2.1, dog: 3.9, duck: 5.5 },
  10: { cat: 3.1, dog: 4.85, duck: 6.7 },
};

const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, WHERE);
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const ids = (list) => list.map((one) => one.id);
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

/* -------------------------------------------------------- the actors -- */

/** An animal with its part to play: `path` and `play` as perform.js reads them. */
function actor(who, id, path, play, more = {}) {
  const cast = CAST[who];
  const k = cast.tall / library[need(cast.model)].height;
  const used = Object.fromEntries(Object.entries(cast.moves).filter(([name]) => play.some((p) => p.move === name)));
  return {
    id, model: cast.model, position: at(...path[0].at), scale: at(k, k, k), contact: false,
    perform: { moves: used, play, path: tidy(path), ...more },
  };
}

/** A path in time order, one place a second-mark (the later one wins). */
function tidy(path) {
  const byT = new Map();
  for (const p of [...path].sort((a, b) => a.t - b.t)) byT.set(round(p.t), { ...p, t: round(p.t), at: p.at.map(round) });
  return [...byT.values()];
}

/** Standing still, facing `yaw`. */
const still = (where, yaw, t = 0) => ({ t, at: where, yaw, stop: true });

/** A walk from `from` to `to` between t0 and t1, then turning to `yaw`. */
function walk(from, to, t0, t1, yaw) {
  const way = face(from, to);
  return [
    { t: t0, at: from, yaw: way, stop: true },
    { t: t1, at: to, yaw: way, stop: true },
    ...(yaw === undefined ? [] : [{ t: t1 + 0.5, at: to, yaw, stop: true }]),
  ];
}

/** Pecks at the ground in front, from second `t`, `n` times. */
function pecks(where, yaw, t, n = 2) {
  const out = [];
  for (let i = 0; i < n; i += 1) {
    const s = t + i * 0.55;
    out.push({ t: s, at: where, yaw, stop: true }, { t: s + 0.2, at: where, yaw, pitch: -38, stop: true }, { t: s + 0.4, at: where, yaw, stop: true });
  }
  return out;
}

/** "Not I": the animal shakes its head (its whole body, as a small one does) and turns its back, at second `t`. */
function notI(where, yaw, t, away) {
  return [
    still(where, yaw, 0), still(where, yaw, t),
    { t: t + 0.18, at: where, yaw: yaw + 25, stop: true },
    { t: t + 0.36, at: where, yaw: yaw - 25, stop: true },
    { t: t + 0.54, at: where, yaw: yaw + 25, stop: true },
    { t: t + 0.72, at: where, yaw, stop: true },
    { t: t + 1.4, at: where, yaw: away, stop: true },
  ];
}

/** The hen's place by the friends' heads: they face her when she asks. */
const lazyYaw = { cat: 20, dog: -10, duck: -30 };
const awayYaw = { cat: 170, dog: 160, duck: 200 };

/** The three friends resting, facing about the yard. */
function lazy(n) {
  return [
    actor('cat', `cat${n}`, [still(LAZY.cat, lazyYaw.cat)], [{ t: 0, move: 'idle' }]),
    actor('dog', `dog${n}`, [still(LAZY.dog, lazyYaw.dog)], [{ t: 0, move: 'stand' }]),
    actor('duck', `duck${n}`, [still(LAZY.duck, lazyYaw.duck)], [{ t: 0, move: 'stand' }]),
  ];
}

/** The three friends asked, each saying "Not I" and turning away on its second. `hen` is where she asks from. */
function refuse(n, hen) {
  const toHen = (who) => face(LAZY[who], hen);
  return [
    actor('cat', `cat${n}`, notI(LAZY.cat, toHen('cat'), (SAYS_AT[n] ?? SAYS).cat, awayYaw.cat), [{ t: 0, move: 'idle' }]),
    actor('dog', `dog${n}`, notI(LAZY.dog, toHen('dog'), (SAYS_AT[n] ?? SAYS).dog, awayYaw.dog), [{ t: 0, move: 'stand' }]),
    actor('duck', `duck${n}`, notI(LAZY.duck, toHen('duck'), (SAYS_AT[n] ?? SAYS).duck, awayYaw.duck), [{ t: 0, move: 'stand' }]),
  ];
}

/* ----------------------------------------------------- the jobs, a step at a time -- */

const plot = (id, params) => ({ id, build: 'henplot', contact: false, params: { width: PLOT.width, depth: PLOT.depth, rows: PLOT.rows, per: 9, channel: 1.5, ...params }, position: at(PLOT.x, 0, PLOT.z) });
const chakki = (id, params = {}) => ({ id, build: 'chakki', contact: false, params, position: at(CHAKKI.x, 0, CHAKKI.z) });
const chulha = (id, params = {}) => ({ id, build: 'chulha', contact: false, params, position: at(CHULHA.x, 0, CHULHA.z) });
const plate = (id, where, params) => ({ id, build: 'rotiplate', contact: false, params, position: at(...where) });

const word = (beat) => {
  const made = sign(beat.key, beat.word, beat.hindi, beat.ink);
  objects.push(...made);
  return ids(made);
};
const put = (...list) => { objects.push(...list); return ids(list); };

/* Things that stand still through several steps. */
const plotBare = plot('plotBare', {});
const chakkiFull = chakki('chakkiFull', { grain: '1,1' });
const chulhaCold = chulha('chulhaCold', { fire: false });
put(plotBare, chakkiFull, chulhaCold);
const yardEarly = [chakkiFull.id, chulhaCold.id];
/* The three friends lazing in the shade: the same part on every step they only rest, so one copy serves them all. */
const resting = lazy('Rest');
put(...resting);
const restIds = ids(resting);

/* 1. Hello: the hen pecking about the yard, the three friends resting in the shade. */
const HEN0 = [0.35, 0, round(-2.2 + OFF)];
const hen1 = actor('hen', 'hen1', [still(HEN0, -30)], [{ t: 0, move: 'peck' }]);
step(BEATS.hello.say, LENGTH.hello, { show: [...word(BEATS.hello), ...put(hen1), ...restIds, plotBare.id, ...yardEarly] });

/* 2. Grains: she walks across, pecking, and finds the spilt grains. */
const AT_GRAINS = [round(GRAINS.x + 0.32), 0, round(GRAINS.z + 0.05)];
const grainsAll = { id: 'grainsAll', build: 'grainscatter', contact: false, params: { count: 36, spread: 0.16 }, position: at(GRAINS.x, 0, GRAINS.z) };
const hen2 = actor('hen', 'hen2', [
  still(HEN0, -30), ...walk(HEN0, AT_GRAINS, 1.2, 3.4), ...pecks(AT_GRAINS, -100, 4.4, 3), still(AT_GRAINS, -60, 7), still(AT_GRAINS, -100, 8),
], [{ t: 0, move: 'peck' }, { t: 1.2, move: 'walk', fade: 0.2 }, { t: 3.4, move: 'stand', fade: 0.3 }]);
step(BEATS.grains.say, LENGTH.grains, { show: [...word(BEATS.grains), ...put(hen2, grainsAll), ...restIds, plotBare.id, ...yardEarly] });

/* 3. Not I: she turns to the friends and asks; each says no and turns its back. */
const ASK1 = AT_GRAINS;
const hen3 = actor('hen', 'hen3', [still(ASK1, -100), still(ASK1, -100, 0.4), still(ASK1, face(ASK1, LAZY.dog), 1.2)], [{ t: 0, move: 'stand' }]);
step(BEATS.notI.say, LENGTH.notI, { show: [...word(BEATS.notI), ...put(hen3, ...refuse(3, ASK1)), grainsAll.id, plotBare.id, ...yardEarly] });

/* 4. Plant: she goes to the end of each row and drops the grains in, front row first. */
const ROW_END = (r) => [round(PLOT.x + PLOT.width / 2 + 0.2), 0, rowZ(r)];
const sowAt = [5.6, 7.0, 8.4, 9.8];
const grainsSown = { id: 'grainsSown', build: 'grainscatter', contact: false, params: { count: 36, spread: 0.16, gone: '2.6,5.6,7.0,8.4' }, position: at(GRAINS.x, 0, GRAINS.z) };
const hen4Path = [still(ASK1, face(ASK1, LAZY.dog)), ...pecks(AT_GRAINS, -100, 1.6, 2), ...walk(AT_GRAINS, ROW_END(0), 3.4, 4.9)];
sowAt.forEach((s, r) => {
  if (r > 0) hen4Path.push(...walk(ROW_END(r - 1), ROW_END(r), s - 1.1, s - 0.5));
  hen4Path.push(...pecks(ROW_END(r), -90, s - 0.2, 1));
});
const hen4 = actor('hen', 'hen4', hen4Path, [
  { t: 0, move: 'stand' }, { t: 3.4, move: 'walk', fade: 0.2 }, { t: 4.9, move: 'stand', fade: 0.3 },
  ...sowAt.slice(1).flatMap((s) => [{ t: s - 1.1, move: 'walk', fade: 0.15 }, { t: s - 0.5, move: 'stand', fade: 0.2 }]),
]);
const plotSow = plot('plotSow', { sow: sowAt.map((s) => s + 0.1).join(',') });
step(BEATS.plant.say, LENGTH.plant, { show: [...word(BEATS.plant), ...put(hen4, grainsSown, plotSow), ...restIds, ...yardEarly] });

/* 5. Water: she walks round to the channel and pecks away the clod; the water runs in, the earth goes dark, and shoots come up. */
const BY_GATE = [GATE[0], 0, round(GATE[2] + 0.34)];
const FRONT_R = [round(PLOT.x + PLOT.width / 2 + 0.2), 0, round(PLOT.z + PLOT.depth / 2 + 0.25)];
const FRONT_L = [round(GATE[0] - 0.05), 0, FRONT_R[2]];
const hen5 = actor('hen', 'hen5', [
  still(ROW_END(3), -90), ...walk(ROW_END(3), FRONT_R, 0.4, 1.1), ...walk(FRONT_R, FRONT_L, 1.15, 2.7), ...walk(FRONT_L, BY_GATE, 2.75, 3.2, 180),
  ...pecks(BY_GATE, 180, 3.75, 2), still(BY_GATE, 120, 5.3), still(BY_GATE, 120, 8.6),
  ...walk(BY_GATE, FRONT_L, 8.8, 9.3), ...walk(FRONT_L, FRONT_R, 9.35, 10.9, 0),
], [{ t: 0, move: 'stand' }, { t: 0.4, move: 'walk', fade: 0.2 }, { t: 3.2, move: 'stand', fade: 0.3 }, { t: 8.8, move: 'walk', fade: 0.2 }, { t: 10.9, move: 'stand', fade: 0.3 }]);
const plotWater = plot('plotWater', { sown: true, water: '4.6,8.2', grow: '8.0,11,0,0.14' });
step(BEATS.water.say, LENGTH.water, { show: [...word(BEATS.water), ...put(hen5, plotWater), ...restIds, ...yardEarly] });

/* 6. Grow: she stands by and watches the wheat grow tall and turn gold. */
const WATCH = FRONT_R;
const hen6 = actor('hen', 'hen6', [still(WATCH, -100), still(WATCH, -100, 6), still(WATCH, -60, 7), still(WATCH, -100, 8.4)], [{ t: 0, move: 'peck' }], { loop: [0, 9] });
const plotGrow = plot('plotGrow', { sown: true, wet: true, grow: '0.6,7.5,0.14,0.7' });
step(BEATS.grow.say, LENGTH.grow, { show: [...word(BEATS.grow), ...put(hen6, plotGrow), ...restIds, ...yardEarly] });

/* 7. Cut: she asks; nobody helps; she goes down the plot and cuts it row by row, and it is tied in sheaves. */
const cutAt = [10.6, 11.9, 13.2, 14.5];
const hen7Path = [still(WATCH, -100), still(WATCH, -100, 0.3), still(WATCH, face(WATCH, LAZY.dog), 1.0), still(WATCH, face(WATCH, LAZY.dog), 9.4), ...walk(WATCH, ROW_END(0), 9.5, 10.2)];
cutAt.forEach((s, r) => {
  if (r > 0) hen7Path.push(...walk(ROW_END(r - 1), ROW_END(r), s - 1.0, s - 0.45));
  hen7Path.push(...pecks(ROW_END(r), -90, s - 0.25, 1));
});
const hen7 = actor('hen', 'hen7', hen7Path, [
  { t: 0, move: 'stand' }, { t: 9.5, move: 'walk', fade: 0.15 }, { t: 10.2, move: 'stand', fade: 0.2 },
  ...cutAt.slice(1).flatMap((s) => [{ t: s - 1.0, move: 'walk', fade: 0.15 }, { t: s - 0.45, move: 'stand', fade: 0.2 }]),
]);
const plotCut = plot('plotCut', { sown: true, wet: true, grow: '0,1,0.7,0.7', cut: cutAt.map((s) => s + 0.1).join(',') });
step(BEATS.cut.say, LENGTH.cut, { show: [...word(BEATS.cut), ...put(hen7, plotCut, ...refuse(7, WATCH)), ...yardEarly] });

/* 8. Grind: she goes to the chakki, asks; nobody helps; she walks round and round pushing the peg, and the flour comes. */
const plotReaped = plot('plotReaped', { sown: true, wet: true, reaped: true, grow: '0,1,0.7,0.7' });
put(plotReaped);
const R = 0.47;
const GRIND = { from: 10.4, to: 16.0, turns: 2 };
const round0 = [CHAKKI.x, 0, round(CHAKKI.z + R)];
const hen8Path = [still(ROW_END(3), -90), ...walk(ROW_END(3), round0, 0.3, 2.6), still(round0, face(round0, LAZY.dog), 3.2), still(round0, face(round0, LAZY.dog), 10.0), still(round0, 90, 10.4)];
for (let i = 1; i <= GRIND.turns * 12; i += 1) {
  const a = (i / 12) * Math.PI * 2;
  const t = GRIND.from + (i / (GRIND.turns * 12)) * (GRIND.to - GRIND.from);
  // Round with the peg: just outside it, facing the way it goes.
  hen8Path.push({ t, at: [round(CHAKKI.x + Math.sin(a) * R), 0, round(CHAKKI.z + Math.cos(a) * R)], yaw: round(Math.atan2(Math.cos(a), -Math.sin(a)) / DEG), stop: i === GRIND.turns * 12 });
}
const hen8 = actor('hen', 'hen8', hen8Path, [
  { t: 0, move: 'stand' }, { t: 0.3, move: 'walk', fade: 0.2 }, { t: 2.6, move: 'stand', fade: 0.3 },
  { t: GRIND.from, move: 'walk', fade: 0.2 }, { t: GRIND.to, move: 'stand', fade: 0.3 },
]);
const chakkiGrind = chakki('chakkiGrind', { turn: `${GRIND.from},${GRIND.to}`, turns: GRIND.turns, grain: '1,0.1', flour: '0,1' });
step(BEATS.grind.say, LENGTH.grind, { show: [...word(BEATS.grind), ...put(hen8, chakkiGrind, ...refuse(8, round0)), plotReaped.id, chulhaCold.id] });

/* 9. Bake: at the chulha, she asks; nobody helps; the fire is lit and the roti cooks, browns and puffs up, and goes on the pile. */
const chakkiDone = chakki('chakkiDone', { grain: '0.1,0.1', flour: '1,1' });
const BY_CHULHA = [round(CHULHA.x - 0.5), 0, round(CHULHA.z + 0.35)];
const hen9 = actor('hen', 'hen9', [
  still(round0, 90), ...walk(round0, BY_CHULHA, 0.3, 2.4), still(BY_CHULHA, face(BY_CHULHA, LAZY.dog), 3.0), still(BY_CHULHA, face(BY_CHULHA, LAZY.dog), 10.0),
  still(BY_CHULHA, 60, 10.6), ...pecks(BY_CHULHA, 60, 13.4, 2), still(BY_CHULHA, 140, 15.5),
], [{ t: 0, move: 'stand' }, { t: 0.3, move: 'walk', fade: 0.2 }, { t: 2.4, move: 'stand', fade: 0.3 }]);
const chulhaBake = chulha('chulhaBake', { bake: '10.8,14.2' });
const plateBake = plate('plateBake', [BAKED.x, 0, BAKED.z], { count: 3, come: '15.0' });
step(BEATS.bake.say, LENGTH.bake, { show: [...word(BEATS.bake), ...put(hen9, chulhaBake, plateBake, chakkiDone, ...refuse(9, BY_CHULHA)), plotReaped.id] });

/* 10. Eat: she sets the bread down in the yard and asks; "I will!" and each comes running to the plate. */
const chulhaWarm = chulha('chulhaWarm', { cooked: true });
const plateFull = plate('plateFull', PLATE, { count: 4 });
const hen10 = actor('hen', 'hen10', [still(FEAST.hen, 0), still(FEAST.hen, 0, 0.5), still(FEAST.hen, face(FEAST.hen, LAZY.dog), 1.2), still(FEAST.hen, face(FEAST.hen, LAZY.dog), 3.6), still(FEAST.hen, 0, 4.2)], [{ t: 0, move: 'stand' }]);
const come = (who, n, move, hop) => {
  const from = LAZY[who];
  const to = FEAST[who];
  const t0 = SAYS_AT[10][who] + 0.5;
  const t1 = t0 + (who === 'duck' ? 2.2 : 1.6);
  const path = [still(from, face(from, FEAST.hen)), still(from, face(from, FEAST.hen), t0)];
  if (hop) {
    // The cat bounds across in three leaps.
    for (let i = 1; i <= 3; i += 1) {
      const k = i / 3;
      path.push({ t: t0 + k * (t1 - t0), at: [from[0] + (to[0] - from[0]) * k, 0, from[2] + (to[2] - from[2]) * k], yaw: face(from, to), stop: true, ...(i < 3 ? { arc: 0.18 } : {}) });
    }
    path[1].arc = 0.18;
  } else {
    path.push(...walk(from, to, t0, t1).slice(1));
  }
  path.push(still(to, face(to, PLATE), t1 + 0.6));
  return actor(who, `${who}${n}`, path, hop ? [{ t: 0, move: 'idle' }] : [{ t: 0, move: 'stand' }, { t: t0, move, fade: 0.15 }, { t: t1, move: 'stand', fade: 0.25 }]);
};
step(BEATS.eat.say, LENGTH.eat, { show: [...word(BEATS.eat), ...put(hen10, plateFull, chulhaWarm, come('cat', 10, null, true), come('dog', 10, 'run'), come('duck', 10, 'run')), chakkiDone.id, plotReaped.id] });

/* 11. Share: she looks at them ("You did not help me"), then gives each a roti from the plate. */
const atFeast = (who, n, path, play) => actor(who, `${who}${n}`, path, play);
const feastYaw = (who) => face(FEAST[who], PLATE);
const before = (who) => { const p = FEAST[who]; const k = 0.42; return [round(p[0] + (PLATE[0] - p[0]) * k), 0.012, round(p[2] + (PLATE[2] - p[2]) * k)]; };
const giveAt = { cat: 6.6, dog: 8.0, duck: 9.4 };
const plateShare = plate('plateShare', PLATE, { count: 4, gone: Object.values(giveAt).join(',') });
const hen11Path = [still(FEAST.hen, 0), still(FEAST.hen, 0, 3.2)];
for (const who of ['cat', 'dog', 'duck']) {
  const s = giveAt[who];
  hen11Path.push(still(FEAST.hen, face(FEAST.hen, FEAST[who]), s - 0.5), { t: s - 0.15, at: FEAST.hen, yaw: face(FEAST.hen, FEAST[who]), pitch: -25, stop: true }, still(FEAST.hen, face(FEAST.hen, FEAST[who]), s + 0.3));
}
hen11Path.push(still(FEAST.hen, 0, 11));
const hen11 = actor('hen', 'hen11', hen11Path, [{ t: 0, move: 'stand' }]);
const rotis11 = ['cat', 'dog', 'duck'].map((who) => {
  const s = giveAt[who];
  const top = [PLATE[0], 0.08, PLATE[2]];
  return {
    id: `roti11${who}`, build: 'roti', contact: false, params: { r: 0.11 }, position: at(...top),
    perform: { path: [
      { t: 0, at: top, size: TINY, stop: true },
      { t: s - 0.02, at: top, size: TINY, stop: true },
      { t: s, at: top, size: 1, stop: true, arc: 0.25 },
      { t: s + 0.6, at: before(who), stop: true },
    ] },
  };
});
const sit = (who, n, more = []) => atFeast(who, n, [still(FEAST[who], feastYaw(who)), ...more], [{ t: 0, move: who === 'cat' ? 'idle' : 'stand' }]);
// Each one, when its roti comes, bows its head to it.
const nod = (who, s) => [still(FEAST[who], feastYaw(who), s + 0.6), { t: s + 0.9, at: FEAST[who], yaw: feastYaw(who), pitch: -22, stop: true }, still(FEAST[who], feastYaw(who), s + 1.3)];
step(BEATS.share.say, LENGTH.share, { show: [...word(BEATS.share), ...put(hen11, plateShare, ...rotis11, sit('cat', 11, nod('cat', giveAt.cat)), sit('dog', 11, nod('dog', giveAt.dog)), sit('duck', 11, nod('duck', giveAt.duck))), chulhaWarm.id, chakkiDone.id, plotReaped.id] });

/* 12. Help: "Thank you!" they all bow to the hen, then promise to help next time. */
const plateLeft = plate('plateLeft', PLATE, { count: 1 });
const rotiAt = (who) => ({ id: `roti${who}`, build: 'roti', contact: false, params: { r: 0.11 }, position: at(...before(who)) });
const rotisDown = ['cat', 'dog', 'duck'].map(rotiAt);
const thank = (who, n, t) => {
  const toHen = face(FEAST[who], FEAST.hen);
  return atFeast(who, n, [
    still(FEAST[who], feastYaw(who)), still(FEAST[who], toHen, 0.6), still(FEAST[who], toHen, t),
    { t: t + 0.3, at: FEAST[who], yaw: toHen, pitch: -25, stop: true }, still(FEAST[who], toHen, t + 0.7),
    { t: t + 4.6, at: FEAST[who], yaw: toHen, pitch: -15, stop: true }, still(FEAST[who], toHen, t + 5.0),
  ], [{ t: 0, move: who === 'cat' ? 'idle' : 'stand' }]);
};
const hen12 = actor('hen', 'hen12', [still(FEAST.hen, 0), still(FEAST.hen, 0, 7), { t: 7.4, at: FEAST.hen, yaw: 0, pitch: -20, stop: true }, still(FEAST.hen, 0, 7.8)], [{ t: 0, move: 'stand' }]);
step(BEATS.help.say, LENGTH.help, { show: [...word(BEATS.help), ...put(hen12, plateLeft, ...rotisDown, thank('cat', 12, 1.0), thank('dog', 12, 1.2), thank('duck', 12, 1.4)), chulhaWarm.id, chakkiDone.id, plotReaped.id] });

/* 13. The moral: all four eating together round the plate. */
const eat = (who, n) => {
  const y = feastYaw(who);
  const bites = [];
  for (let s = 1; s < 9; s += 2.2) bites.push(still(FEAST[who], y, s), { t: s + 0.25, at: FEAST[who], yaw: y, pitch: -30, stop: true }, still(FEAST[who], y, s + 0.6));
  return atFeast(who, n, [still(FEAST[who], y), ...bites], [{ t: 0, move: who === 'cat' ? 'idle' : 'stand' }]);
};
const hen13 = actor('hen', 'hen13', [still(FEAST.hen, 0)], [{ t: 0, move: 'peck' }], { loop: [0, 8] });
step(BEATS.moral.say, LENGTH.moral, { show: [...word(BEATS.moral), ...put(hen13, eat('cat', 13), eat('dog', 13), eat('duck', 13)), plateLeft.id, ...ids(rotisDown), chulhaWarm.id, chakkiDone.id, plotReaped.id] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Little Red Hen, told in the story pattern (see tools/build/storycrow.js and tools/build/storyhen.js): "Hello kids!" under the title, then one beat of the story a step, each with its key word in solid letters and Hindi on a card, the scene acting it, and the moral last. ' +
    'In a farm yard at the edge of the wheat: the hen finds grains; the cat, the dog and the duck, lazing in the shade, each say "Not I" and turn away; she plants the grains row by row, pecks the clod out of the channel so the water runs in, ' +
    'and the wheat comes up, grows tall and turns gold; nobody helps her cut it (she does, row by row, and it stands in sheaves), grind it (she walks round and round the chakki, pushing its peg, and the flour comes) or bake it (the roti cooks and puffs on the chulha). ' +
    'When she asks who will help her eat it, they all come running; she is kind and shares it, they thank her and promise to help next time. Moral: help with the work. Covers the sheet\'s LKG English "Story: The Little Red Hen".',
  budget: {
    triangles: 450000,
    drawCalls: 140,
    distinctProps: 9,
    why:
      'A farm yard at harvest is known by its mud houses (two kinds and an older one), the mud walls between them, the rope cot and the tree over it where the lazy friends rest, the hay bales, a water pot, and far trees in the fields. ' +
      'All but the tree are small; the story\'s own things (the plot and its wheat, the chakki, the chulha, the rotis) are built from numbers. ' +
      'The checker counts every step\'s copies of the four animals at once (one copy a step each, so the story can replay a step from its start) and every caster twice: under 450,000. ' +
      'Measured in the browser (renderer.info, shadow pass included): 108,000 to 135,000 a step.',
  },
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
