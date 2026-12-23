#!/usr/bin/env node
/**
 * Lay out the English words of two letters.
 *
 *   node tools/build/twoletters.js   rewrites app/lessons/eng-lkg-two-letter-words.json
 *
 * The lesson runs on into the words of three letters, and it is taught on the
 * same page with the same things (tools/build/threeletters.js writes the page,
 * app/stages/blockmanch.json; app/src/builders/blockwords.js is the blocks,
 * the stand and the child): one plain pale blue page, one low oval stand
 * close to the child, and letters that are toy blocks.
 *
 * Each word is two steps, with the sentences it always had:
 *
 *   "Look: I and N."               two letter blocks tumble onto the stand and
 *                                  stand apart; each hops and lights as the
 *                                  voice names it, and once more after the
 *                                  voice for the class to say. The vowel's
 *                                  block is always the same warm red.
 *   "Together they spell IN — in." the blocks slide together into the word, a
 *                                  light runs along it, it is read, and it
 *                                  rises to let its Hindi meaning in under it
 *                                  on a card; then it hops once more for the
 *                                  class to read.
 *
 * IN, ON, UP, GO, NO and WE are not things that can walk on, so there is no
 * toy beside the word as there is in the lesson of three letters: the word
 * itself is the big thing, in the middle. A word that has been made goes up
 * into a row of small tags along the back. "Hello kids!" shows a child who
 * waves and two blank blocks with faces that tumble in, and the child claps.
 * The last step runs on a few seconds after its voice: all six words come
 * down together, three over three, and hop one after another.
 *
 * Nothing here can be said that was not recorded: the sentences and their
 * clips are the ones the lesson had on the letter beach.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const ID = 'eng-lkg-two-letter-words';
const STAGE = 'blockmanch';

/** The child's eye and the stand, as tools/build/threeletters.js sets them in the page. */
const EYE = { y: 1.25, z: 0 };
const STAND = { z: -2.25, top: 0.55 };

/** The blocks: how big standing on the stand and the air between two standing apart; how big once the word is made, as a tag, and at the very end. */
const BLOCKS = { size: 0.9, gap: 0.4, made: 0.8, tag: 0.24, last: 0.42 };

/** A block's colour: a consonant that comes first is blue, one that comes last is green, and the vowel is always red. */
const COLOUR = { first: '#2f6fe0', vowel: '#f0432c', last: '#22a652' };
const colours = (word) => [...word].map((char, i) => ('AEIOU'.includes(char) ? COLOUR.vowel : i === 0 ? COLOUR.first : COLOUR.last)).join(',');

/** The card a Hindi word is written on, the same pale yellow as everywhere. */
const CARD = '#fff3b0';

const VIEW = { side: 35.5, up: 25 };

/**
 * When things happen in a step, in seconds, set against the four voices.
 * "Look:" is over by 0.9 s, the first letter is named near 1.2 s and the
 * second near 1.9 s. "Together they spell" ends near 1.3 s, the word is said
 * by 1.9 s and what it means by 2.8 s; the longest clip is 3.2 s.
 */
const TIME = {
  beats: [1.2, 1.9],
  echo: [3.3, 4.0],
  slideAt: 0.35, slideFor: 0.85,
  readAt: 1.4,
  leaveAt: 1.95, leaveFor: 0.6,
  card: 2.4,
  reread: 4.3,
  /** The last step: every word comes down, they hop in turn, and all together. */
  finale: 6.4, cheer: 7.9, all: 9.6,
};

/** How long each kind of step is on show, in milliseconds. Never shorter than the lesson had. */
const LENGTH = { hello: 8000, look: 5500, together: 6500, last: 11500 };

const HELLO = { en: 'Hello kids! Let us make small words with two letters.', hi: 'नमस्ते बच्चो! चलो, दो अक्षरों से छोटे शब्द बनाएँ।' };

const WORDS = [
  { word: 'IN', look: { en: 'Look: I and N.', hi: 'देखो — I और N।' }, together: { en: 'Together they spell IN — in.', hi: 'मिलकर बनता है IN — अंदर।' }, means: 'अंदर' },
  { word: 'ON', look: { en: 'Look: O and N.', hi: 'देखो — O और N।' }, together: { en: 'Together they spell ON — on.', hi: 'मिलकर बनता है ON — ऊपर।' }, means: 'ऊपर' },
  { word: 'UP', look: { en: 'Look: U and P.', hi: 'देखो — U और P।' }, together: { en: 'Together they spell UP — up.', hi: 'मिलकर बनता है UP — ऊपर की ओर।' }, means: 'ऊपर की ओर' },
  { word: 'GO', look: { en: 'Look: G and O.', hi: 'देखो — G और O।' }, together: { en: 'Together they spell GO — go.', hi: 'मिलकर बनता है GO — जाओ।' }, means: 'जाओ' },
  { word: 'NO', look: { en: 'Look: N and O.', hi: 'देखो — N और O।' }, together: { en: 'Together they spell NO — no.', hi: 'मिलकर बनता है NO — नहीं।' }, means: 'नहीं' },
  { word: 'WE', look: { en: 'Look: W and E.', hi: 'देखो — W और E।' }, together: { en: 'Together they spell WE — we.', hi: 'मिलकर बनता है WE — हम।' }, means: 'हम' },
];

const r2 = (n) => Math.round(n * 100) / 100;
const r3 = (n) => Math.round(n * 1000) / 1000;
const deg = (rad) => (rad * 180) / Math.PI;
const vec = (x, y, z) => ({ x: r3(x), y: r3(y), z: r3(z) });
const sideways = (across, back = 0) => deg(Math.atan2(across, EYE.z - STAND.z + back));
const upward = (up, back = 0) => deg(Math.atan2(STAND.top + up - EYE.y, EYE.z - STAND.z + back));

const font = await loadFont();
const tables = await loadTables();
// The page is the other lesson's to write: this one only stands on it.
await fs.access(stageFile(STAGE)).catch(() => { throw new Error(`app/stages/${STAGE}.json is missing: run tools/build/threeletters.js first`); });

const file = lessonFile(ID);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(ID, tables, old);
const objects = [];
const ids = (placed) => placed.map((one) => one.id);

/** Everything hangs from the middle of the stand's top. */
const HOME = at(0, STAND.top, STAND.z);

/** The row of tags along the back: where the `i`th of six is. */
const TAGS = { pitch: 0.8, up: 2.07, back: 1.05 };
const tagAt = (i) => [(i - 2.5) * TAGS.pitch, TAGS.up, -TAGS.back];

/** Where a word hangs once it is made: in the middle, its Hindi under it. */
const MADE = [0, 0.93, 0];

/** The end: three words over three. */
const WALL = { pitch: 1.05, up: [1.14, 0.45], z: 0.1 };
const wallAt = (i) => [((i % 3) - 1) * WALL.pitch, WALL.up[Math.floor(i / 3)], WALL.z];

const lookStep = (n) => 2 + n * 2, joinStep = (n) => 3 + n * 2;
const LAST = joinStep(WORDS.length - 1);
/** When the `n`th word hops at the end: one after another, and all together. */
const cheers = (n) => `${r2(TIME.cheer + n * 0.22)},${TIME.all}`;

const words = WORDS.map((entry, n) => {
  for (const char of entry.word) if (!font.glyphs[char]) throw new Error(`the letter font has no "${char}"`);
  return {
    id: `w${n + 1}`, build: 'blockword', contact: false,
    params: {
      word: entry.word, colors: colours(entry.word), size: BLOCKS.size, gap: BLOCKS.gap,
      look: lookStep(n), join: joinStep(n),
      beats: TIME.beats.join(','), echo: TIME.echo.join(','),
      slideAt: TIME.slideAt, slideFor: TIME.slideFor, readAt: TIME.readAt, rereadAt: TIME.reread,
      leaveAt: TIME.leaveAt, leaveFor: TIME.leaveFor,
      left: vec(...MADE), small: BLOCKS.made,
      tag: vec(...tagAt(n)), tagSize: BLOCKS.tag,
      finaleStep: LAST, finaleAt: r2(TIME.finale + n * 0.1),
      finale: vec(...wallAt(n)), finaleSize: BLOCKS.last,
      cheers: cheers(n),
    },
    position: HOME,
  };
});

/** What a word means, in Hindi, on a card under it. The last one is put away when every word comes back. */
const cards = WORDS.map((entry, n) => {
  // In front of the faces of the blocks, so that nothing of it is ever behind them.
  const place = [MADE[0], r3(STAND.top + MADE[1] - BLOCKS.made / 2 - 0.27), r3(STAND.z + MADE[2] + 0.32)];
  const path = [
    { t: 0, at: place, yaw: 0, size: 0.001, stop: true },
    { t: TIME.card, at: place, yaw: 0, size: 0.001, stop: true },
    { t: r2(TIME.card + 0.3), at: place, yaw: 0, size: 1.08 },
    { t: r2(TIME.card + 0.48), at: place, yaw: 0, size: 1, stop: true },
  ];
  if (n === WORDS.length - 1) {
    path.push({ t: r2(TIME.finale - 0.3), at: place, yaw: 0, size: 1, stop: true }, { t: TIME.finale, at: place, yaw: 0, size: 0.001, stop: true });
  }
  return {
    id: `hindi${n + 1}`, build: 'glyph', contact: false, castShadow: false,
    params: { char: entry.means, height: 0.3, card: CARD },
    position: at(...place),
    perform: { exact: true, path },
  };
});

// "Hello kids!": a child waves; two blank blocks with faces tumble down, one, two; the child claps.
const hello = [
  {
    id: 'kid', build: 'blockkid', contact: false, sound: 'clapping.mp3',
    params: { size: 1.02, girl: true, step: 1, waveAt: 0.4, watchAt: 2.3, clapAt: 4.3, side: 1, callAt: 6.6 },
    position: at(-1.08, STAND.top, STAND.z + 0.18), rotation: '0 14 0',
  },
  {
    id: 'pals', build: 'blockpals', contact: false,
    params: { colors: `${COLOUR.first},${COLOUR.vowel}`, size: 0.62, step: 1, lands: '2.9,3.4', cheerAt: 4.6 },
    position: at(0.42, STAND.top, STAND.z + 0.05),
  },
];
objects.push(...hello);
step(HELLO, LENGTH.hello, { show: ids(hello) });

WORDS.forEach((entry, n) => {
  const made = ids(words.slice(0, n));
  const last = n === WORDS.length - 1;
  step(entry.look, LENGTH.look, { show: [...made, words[n].id] });
  step(entry.together, last ? LENGTH.last : LENGTH.together, { show: [...made, words[n].id, cards[n].id] });
});
objects.push(...words, ...cards);

// What a child has to turn or lift their head for.
const report = [];
{
  const checks = [
    ['the blocks standing apart', sideways(BLOCKS.size + BLOCKS.gap / 2), 0],
    ['the word once made', sideways(BLOCKS.made * 1.1), upward(MADE[1] + BLOCKS.made / 2 + 0.1)],
    ['the row of tags', sideways(Math.abs(tagAt(0)[0]) + BLOCKS.tag, TAGS.back), upward(TAGS.up + BLOCKS.tag / 2, TAGS.back)],
    ['the six words at the end', sideways(WALL.pitch + BLOCKS.last, -WALL.z), upward(WALL.up[0] + BLOCKS.last / 2, -WALL.z)],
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
  // Nothing is ringed and no line is drawn: a block lights as it is named.
  link: false,
  ...(old.next ? { next: old.next } : {}),
  notes:
    'English words of two letters on the plain pale blue page of the word lessons, with one low oval stand. "Hello kids!": a child waves, two blank blocks with faces tumble in, and the child claps. ' +
    'Then each word in two steps. "Look: I and N.": two letter blocks tumble onto the stand and stand apart; each hops and lights as it is named, and once more after the voice. The vowel is always the red block. ' +
    '"Together they spell IN — in.": the blocks slide together into the word, a light runs along it, and it rises to let its Hindi meaning in under it on a card; it hops once more for the class to read. ' +
    'Each word made goes up into a row of small tags along the back. The last step runs on after its voice: all six words come down together, three over three, and hop in turn. ' +
    'Runs on into the words of three letters, which are taught the same way. Words, timing and layout come from tools/build/twoletters.js and app/src/builders/blockwords.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
for (const line of report) console.log(`  ${line}`);
