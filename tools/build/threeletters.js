#!/usr/bin/env node
/**
 * Lay out the English words of three letters, and the page they are taught on.
 *
 *   node tools/build/threeletters.js   rewrites app/lessons/eng-lkg-three-letter-words.json
 *                                      and app/stages/blockmanch.json
 *
 * The lesson was on the letter beach with the words of two letters
 * (tools/build/words.js): letters two metres tall, seven metres off between
 * two palms, and under them on the sand a cat the size of a thumbnail with a
 * yellow hoop round it. This is the same lesson on a plain page with one low
 * oval stand close to the child, and the letters are toy blocks.
 *
 * Each word is two steps, as it always was:
 *
 *   "Look: C, A, T."                    three letter blocks tumble onto the
 *                                       stand and stand apart; each hops and
 *                                       lights as the voice names it, and once
 *                                       more after the voice for the class to
 *                                       say. The block in the middle, the
 *                                       vowel, is always the same warm red.
 *   "Together they spell CAT — a cat."  the blocks slide together into the
 *                                       word, a light runs along it, it is
 *                                       read, and it steps aside to hang on
 *                                       the left with its Hindi under it; on
 *                                       the right the thing it names comes
 *                                       alive: the cat pops out of the door
 *                                       of a little house and stretches, the
 *                                       dog trots in and wags, the sun rises
 *                                       behind the stand with a smile and
 *                                       turning rays, the cup is filled from
 *                                       a teapot and steams, the hen struts
 *                                       in, pecks and lays an egg, the bus
 *                                       drives in along a toy street with
 *                                       children at its windows and toots.
 *
 * A word that has been made goes up into a row of small tags along the back,
 * so the class sees its list grow. "Hello kids!" shows three blank blocks
 * with faces tumbling into a stack while a child claps, and the six things
 * to come look in, small, where the tags will be. The last step runs on a
 * few seconds after its voice: all six things come back in a row on the
 * stand, each word comes down to sit over its own thing, and the bus toots
 * goodbye.
 *
 * The words, and so the sentences and their recorded clips, are the ones the
 * lesson had: nothing here can be said that was not recorded. The blocks,
 * the stand and the hand-made toys are app/src/builders/blockwords.js.
 *
 * ## Where things are, and why
 *
 * The child's eye is 1.25 m up. The stand's top is 0.55 m up and its middle
 * 2.25 m away, so its front lip shows over the teacher's caption bar and a
 * thing on it is seen whole. Blocks standing apart are 0.9 m across and
 * their row 3.1 m wide: 35 degrees to either side, a quarter of the picture
 * high. A toy is about a metre tall two metres away: a third of the picture.
 * The row of tags is 24 degrees over the eye, which is as high as a child
 * looks without tipping their head back.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const ID = 'eng-lkg-three-letter-words';
const STAGE = 'blockmanch';

/** The child: where their eye is. */
const EYE = { y: 1.25, z: 0 };

/** The stand: where its middle is, half its width and depth, and how high its top is. */
const STAND = { z: -2.25, wide: 1.85, deep: 0.72, top: 0.55 };

/** The blocks: how big standing on the stand and the air between them; how big beside the toy, as a tag, and at the very end. */
const BLOCKS = { size: 0.9, gap: 0.2, small: 0.44, tag: 0.2, last: 0.13 };

/** A block's colour by its place in the word: blue, red, green. The vowel is always the red one. */
const COLOURS = ['#2f6fe0', '#f0432c', '#22a652'];

/** The page, and the paler oval of light on it. */
const PAGE = { color: '#dcedfb', light: '#f4faff', shade: '#3d5f8a' };

/** The card a Hindi word is written on, the same pale yellow as everywhere. */
const CARD = '#fff3b0';

/** How far to either side, and how far up, a child should have to look: degrees. */
const VIEW = { side: 35.5, up: 26 };

/**
 * When things happen in a step, in seconds, set against the four voices
 * (their pauses were measured in the clips). "Look:" is over by 0.8 s and the
 * three letters are named between 0.9 and 2.4 s. "Together they spell" ends
 * near 1.2 s, the word is said by 1.9 s, and what it names by 3.0 s. The
 * longest clip is 3.5 s, so a toy is heard from 4.3 s on.
 */
const TIME = {
  beats: [1.1, 1.65, 2.2],
  echo: [3.5, 4.2, 4.9],
  slideAt: 0.35, slideFor: 0.85,
  readAt: 1.4,
  leaveAt: 1.95, leaveFor: 0.6,
  /** The toy's act begins. */
  toy: 2.15,
  /** The last step: everyone comes back, and the bus toots goodbye. */
  finale: 7.4, cheer: 9.3, toot: 10.9,
};

/** How long each kind of step is on show, in milliseconds. Never shorter than the lesson had. */
const LENGTH = { hello: 8000, look: 6000, together: 8000, last: 13000 };

const HELLO = { en: 'Hello kids! Let us make words with three letters.', hi: 'नमस्ते बच्चो! चलो, तीन अक्षरों से शब्द बनाएँ।' };

/**
 * The words. `size` is how many metres one of the toy's own units is in its
 * act (a toy is about one unit tall), `spot` where it acts from the middle
 * of the stand's top, `heard` the second of its step its own noise is made,
 * `small` its size in the row at the end and `peep` when it looks in at the
 * beginning.
 */
const WORDS = [
  {
    word: 'CAT', toy: 'cat', hindi: 'बिल्ली', size: 1.12, spot: [0.78, 0, 0.1], sound: 'cat.mp3', heard: 5.45, small: 0.5, peep: 0.42,
    look: { en: 'Look: C, A, T.', hi: 'देखो — C, A, T।' }, together: { en: 'Together they spell CAT — a cat.', hi: 'मिलकर बनता है CAT — बिल्ली।' },
  },
  {
    word: 'DOG', toy: 'dog', hindi: 'कुत्ता', size: 1.1, spot: [0.86, 0, 0.1], sound: 'dog.mp3', heard: 4.35, small: 0.5, peep: 0.42,
    look: { en: 'Look: D, O, G.', hi: 'देखो — D, O, G।' }, together: { en: 'Together they spell DOG — a dog.', hi: 'मिलकर बनता है DOG — कुत्ता।' },
  },
  {
    word: 'SUN', toy: 'sun', hindi: 'सूरज', size: 1.85, spot: [1.02, -0.02, -0.9], small: 0.5, peep: 0.42, sky: true,
    look: { en: 'Look: S, U, N.', hi: 'देखो — S, U, N।' }, together: { en: 'Together they spell SUN — the sun.', hi: 'मिलकर बनता है SUN — सूरज।' },
  },
  {
    word: 'CUP', toy: 'cup', hindi: 'प्याला', size: 1.3, spot: [0.62, 0, 0.12], small: 0.46, peep: 0.5,
    look: { en: 'Look: C, U, P.', hi: 'देखो — C, U, P।' }, together: { en: 'Together they spell CUP — a cup.', hi: 'मिलकर बनता है CUP — प्याला।' },
  },
  {
    word: 'HEN', toy: 'hen', hindi: 'मुर्गी', size: 1.3, spot: [0.8, 0, 0.08], sound: 'hen.mp3', heard: 5.75, small: 0.48, peep: 0.42,
    look: { en: 'Look: H, E, N.', hi: 'देखो — H, E, N।' }, together: { en: 'Together they spell HEN — a hen.', hi: 'मिलकर बनता है HEN — मुर्गी।' },
  },
  {
    word: 'BUS', toy: 'bus', hindi: 'बस', size: 0.95, spot: [0.7, 0, 0.1], sound: 'carhorn.mp3', heard: 4.7, small: 0.3, peep: 0.3,
    look: { en: 'Look: B, U, S.', hi: 'देखो — B, U, S।' }, together: { en: 'Together they spell BUS — a bus.', hi: 'मिलकर बनता है BUS — बस।' },
  },
];

const r2 = (n) => Math.round(n * 100) / 100;
const r3 = (n) => Math.round(n * 1000) / 1000;
const deg = (rad) => (rad * 180) / Math.PI;
const vec = (x, y, z) => ({ x: r3(x), y: r3(y), z: r3(z) });

const font = await loadFont();
const tables = await loadTables();

/** The angle a point `across` metres to the side, `back` metres behind the stand's middle, is at from the eye; and one `up` metres over the stand's top. */
const sideways = (across, back = 0) => deg(Math.atan2(across, EYE.z - STAND.z + back));
const upward = (up, back = 0) => deg(Math.atan2(STAND.top + up - EYE.y, EYE.z - STAND.z + back));

/* ---------------------------------------------------------------- the page */

const stage = {
  id: STAGE,
  _comment:
    'The page the English words of three letters are taught on (tools/build/threeletters.js): one pale sky blue all round, overhead and underfoot, a paler oval of light on it, and in front of the light one low oval stand with a painted border. ' +
    'Letter blocks tumble onto the stand, slide together into a word and step aside; the thing the word names comes alive beside it. Nothing else is here to look at. ' +
    'Written by tools/build/threeletters.js: change it there and lay the lesson out again; do not edit this file.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.4, _comment: 'Low: it is kept for the shine on the blocks, and a bright sky washes their colour out.' },
  sun: {
    position: '-4.5 9 8',
    color: '#fff6e6',
    intensity: 1.5,
    _comment: 'To the left of the child and behind them: the fronts of the blocks and of the toys are in the light, and their shadows fall back across the stand.',
  },
  light: { sky: '#ffffff', ground: '#dbe7f5', intensity: 0.62 },
  shadows: true,
  shadow: {
    extent: 8,
    mapSize: 3072,
    centre: `0 0 ${STAND.z}`,
    contact: 0.3,
    _comment: 'Everything is on or over the one stand, so the shadow picture is stretched over a small box and its edges are sharp.',
  },
  start: { position: `0 ${EYE.y} ${EYE.z}`, facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE.color, shade: PAGE.shade, strength: 0.32 } },
    {
      id: 'manch', build: 'blockmanch', contact: false,
      params: { wide: STAND.wide, deep: STAND.deep, tall: STAND.top, light: PAGE.light, beads: COLOURS.join(',') },
      position: at(0, 0, STAND.z),
    },
  ],
};

/* -------------------------------------------------------------- the lesson */

const file = lessonFile(ID);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(ID, tables, old);
const objects = [];
const ids = (placed) => placed.map((one) => one.id);

/** Everything hangs from the middle of the stand's top. */
const HOME = at(0, STAND.top, STAND.z);

/** The row of tags along the back, and the row of toys on the stand at the end: where the `i`th of six is. */
const TAGS = { pitch: 0.8, up: 2.07, back: 1.05 };
/**
 * The row at the end is as far apart, to the eye, as the tags were: a word comes straight down to its thing.
 * The sun is not in the row. It is up in the sky over its word, where a sun is, and bigger than the rest.
 */
const ROW = { z: 0.08, tagUp: 0.7 };
ROW.pitch = r3(TAGS.pitch * (EYE.z - STAND.z - ROW.z) / (EYE.z - STAND.z + TAGS.back));
const SKY = { size: 1.2, up: 1.62, back: 0.9 };
const tagAt = (i) => [(i - 2.5) * TAGS.pitch, TAGS.up, -TAGS.back];
const rowAt = (i) => [(i - 2.5) * ROW.pitch, 0, ROW.z];

/** Where a word waits beside its toy: its middle. */
const BESIDE = [-0.86, 0.98, 0.05];

/** The sun at the end: over the `n`th place of the row, as the eye sees it, its middle `SKY.up` over the stand. */
const skyOver = (n) => {
  const far = (EYE.z - STAND.z + SKY.back) / (EYE.z - STAND.z - ROW.z);
  return vec(rowAt(n)[0] * far, SKY.up - 0.49 * SKY.size, -SKY.back);
};
/** When the `n`th word and its thing hop at the end: one after another along the row, and all together as the bus toots. */
const cheers = (n) => `${r2(TIME.cheer + n * 0.2)},${r2(TIME.toot + 0.05)}`;

const lookStep = (n) => 2 + n * 2, joinStep = (n) => 3 + n * 2;
const LAST = joinStep(WORDS.length - 1);

// What every word and toy is, before any step is written: a step shows the tags of the words made before it.
const words = WORDS.map((entry, n) => {
  for (const char of entry.word) if (!font.glyphs[char]) throw new Error(`the letter font has no "${char}"`);
  return {
    id: `w${n + 1}`, build: 'blockword', contact: false,
    params: {
      word: entry.word, colors: COLOURS.join(','), size: BLOCKS.size, gap: BLOCKS.gap,
      look: lookStep(n), join: joinStep(n),
      beats: TIME.beats.join(','), echo: TIME.echo.join(','),
      slideAt: TIME.slideAt, slideFor: TIME.slideFor, readAt: TIME.readAt, leaveAt: TIME.leaveAt, leaveFor: TIME.leaveFor,
      left: vec(...BESIDE), small: BLOCKS.small,
      tag: vec(...tagAt(n)), tagSize: BLOCKS.tag,
      finaleStep: LAST, finaleAt: r2(TIME.finale + n * 0.1),
      finale: vec(rowAt(n)[0], ROW.tagUp, ROW.z + 0.05), finaleSize: BLOCKS.last,
      cheers: cheers(n),
    },
    position: HOME,
  };
});

const toys = WORDS.map((entry, n) => ({
  id: entry.toy, build: 'wordtoy', contact: false,
  ...(entry.sound ? { sound: entry.sound } : {}),
  params: {
    kind: entry.toy, size: entry.size,
    step: joinStep(n), at: TIME.toy, spot: vec(...entry.spot),
    callAt: entry.heard ?? 0,
    peepStep: 1, peepAt: r2(4.1 + n * 0.3), peep: vec(tagAt(n)[0], TAGS.up - 0.2, -TAGS.back), peepSize: entry.peep,
    finaleStep: LAST, finaleAt: r2(TIME.finale + 0.25 + n * 0.12),
    finale: entry.sky ? skyOver(n) : vec(...rowAt(n)), finaleSize: entry.sky ? SKY.size : entry.small,
    tootAt: entry.toy === 'bus' ? TIME.toot : 0,
    cheers: entry.toy === 'bus' ? cheers(n).split(',')[0] : cheers(n),
  },
  position: HOME,
}));

/** The Hindi for a word, on a card under it while it waits beside its toy. It is put away when everyone comes back at the end. */
const cards = WORDS.map((entry, n) => {
  const place = [BESIDE[0], r3(STAND.top + BESIDE[1] - BLOCKS.small / 2 - 0.28), r3(STAND.z + BESIDE[2])];
  const shown = r2(TIME.toy + 0.25);
  const path = [
    { t: 0, at: place, yaw: 0, size: 0.001, stop: true },
    { t: shown, at: place, yaw: 0, size: 0.001, stop: true },
    { t: r2(shown + 0.3), at: place, yaw: 0, size: 1.08 },
    { t: r2(shown + 0.48), at: place, yaw: 0, size: 1, stop: true },
  ];
  if (n === WORDS.length - 1) {
    path.push({ t: r2(TIME.finale - 0.3), at: place, yaw: 0, size: 1, stop: true }, { t: TIME.finale, at: place, yaw: 0, size: 0.001, stop: true });
  }
  return {
    id: `hindi${n + 1}`, build: 'glyph', contact: false, castShadow: false,
    params: { char: entry.hindi, height: 0.27, card: CARD },
    position: at(...place),
    perform: { exact: true, path },
  };
});

// "Hello kids!": a child waves; three blank blocks with faces tumble down and stack, one, two, three;
// the child claps; and the six things to come look in, small, where their words will be.
const hello = [
  {
    id: 'kid', build: 'blockkid', contact: false, sound: 'clapping.mp3',
    params: { size: 1.02, girl: true, step: 1, waveAt: 0.4, watchAt: 2.3, clapAt: 4.3, side: 1, callAt: 6.4 },
    position: at(-1.08, STAND.top, STAND.z + 0.18), rotation: '0 14 0',
  },
  {
    id: 'pals', build: 'blockpals', contact: false,
    params: { colors: COLOURS.join(','), size: 0.56, step: 1, lands: '2.9,3.25,3.6', cheerAt: 4.6 },
    position: at(0.42, STAND.top, STAND.z + 0.05),
  },
];
objects.push(...hello, ...toys);
step(HELLO, LENGTH.hello, { show: [...ids(hello), ...ids(toys)] });

const report = [];
WORDS.forEach((entry, n) => {
  const made = ids(words.slice(0, n));
  step(entry.look, LENGTH.look, { show: [...made, words[n].id] });
  const last = n === WORDS.length - 1;
  step(entry.together, last ? LENGTH.last : LENGTH.together, {
    show: [...made, words[n].id, cards[n].id, ...(last ? ids(toys) : [toys[n].id])],
  });
});
objects.push(...words, ...cards);

// What a child has to turn or lift their head for.
{
  const apart = (BLOCKS.size * 3 + BLOCKS.gap * 2) / 2;
  const tagEdge = Math.abs(tagAt(0)[0]) + BLOCKS.tag * 1.5;
  const checks = [
    ['the blocks standing apart', sideways(apart), 0],
    ['the word beside its toy', sideways(Math.abs(BESIDE[0]) + BLOCKS.small * 1.5, -BESIDE[2]), upward(BESIDE[1] + BLOCKS.small / 2, -BESIDE[2])],
    ['the row of tags', sideways(tagEdge, TAGS.back), upward(TAGS.up + BLOCKS.tag / 2, TAGS.back)],
    ['the row at the end', sideways(Math.abs(rowAt(0)[0]) + 0.22, -ROW.z), upward(SKY.up + SKY.size / 2, SKY.back)],
  ];
  for (const [what, side, up] of checks) {
    if (side > VIEW.side) throw new Error(`${what}: ${side.toFixed(1)} degrees to the side`);
    if (up > VIEW.up) throw new Error(`${what}: ${up.toFixed(1)} degrees up`);
    report.push(`${what}: ${side.toFixed(1)}° to the side${up ? `, ${up.toFixed(1)}° up` : ''}`);
  }
}

const lesson = {
  id: old.id,
  template: 'match',
  stage: STAGE,
  // Nothing is ringed and no line is drawn: a block lights as it is named, and the thing comes alive beside its word.
  link: false,
  ...(old.next ? { next: old.next } : {}),
  notes:
    'English words of three letters on a plain pale blue page with one low oval stand. "Hello kids!": a child waves, three blank blocks with faces tumble into a stack, the child claps, and the six things to come look in, small, along the back. ' +
    'Then each word in two steps. "Look: C, A, T.": three letter blocks tumble onto the stand and stand apart; each hops and lights as it is named, and once more after the voice. The middle block, the vowel, is always red. ' +
    '"Together they spell CAT — a cat.": the blocks slide together into the word, a light runs along it, and it steps aside to the left with its Hindi under it; on the right the thing comes alive: ' +
    'a cat pops out of the door of a little house and stretches, a dog trots in, wags and barks, the sun rises behind the stand with a smile and turning rays, a cup is filled from a teapot and steams, a hen struts in, pecks and lays an egg, a bus drives in along a toy street with children at its windows and toots. ' +
    'Each word made goes up into a row of small tags along the back. The last step runs on after its voice: all six things come back in a row, each word comes down over its own thing, and the bus toots goodbye. ' +
    'Nothing is ringed. Words, timing and layout come from tools/build/threeletters.js and app/src/builders/blockwords.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: the page`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
for (const line of report) console.log(`  ${line}`);
