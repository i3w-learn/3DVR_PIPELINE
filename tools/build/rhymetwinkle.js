#!/usr/bin/env node
/**
 * Lay out the rhyme "Twinkle Twinkle Little Star" on a village roof at night.
 *
 *   node tools/build/rhymetwinkle.js     writes app/lessons/eng-nur-rhyme-twinkle.json
 *
 * THE RHYME PATTERN — this is the first rhyme; the others copy it (the shared
 * pieces and the full rules are in tools/lib/rhyme.js):
 *
 *   - Step 1: "Hello kids! Let's say a rhyme: …" under the title.
 *   - One line of the rhyme per step. Over the scene: the line's KEY WORD in
 *     solid letters, the whole line on a caption card under it, the key word in
 *     Hindi on a small card under that. The scene ACTS the line while it is
 *     said, on the step's own clock (so every headset shows the same, and Pause
 *     holds it).
 *   - Then the whole rhyme once more on stacked caption cards, said together.
 *   - An English rhyme is said in English in every language; hi/mr/or add the
 *     meaning in their own words after the line. Every English word in those
 *     lines must be in tools/lib/tts/spoken-data.js.
 *
 * Here: the child sits on their rope cot on the flat mud roof of a village
 * house (app/stages/gaonchhat.json). The night sky is full of stars
 * (`skytime`, held at night). One gold star (`twinklestar`,
 * app/src/builders/rhymestar.js) flies in from far off and twinkles in front
 * of them ("little star"), comes closer ("what you are"), rises high over a
 * little turning Earth ("up above the world so high"), turns into a sparkling
 * diamond ("like a diamond in the sky"), and turns back into a star while the
 * whole sky twinkles ("twinkle, twinkle" again).
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come from
 * raw/translations/. A clip is named after its step, so adding or moving a step
 * means recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { caption, hindiCard, keyWord, rhymeLength, rhymeSay } from '../lib/rhyme.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-nur-rhyme-twinkle';
const STAGE = 'gaonchhat';

const LINE = {
  one: 'Twinkle, twinkle, little star,',
  two: 'How I wonder what you are!',
  three: 'Up above the world so high,',
  four: 'Like a diamond in the sky.',
};

/** Where things hang, in front of the child, over the middle of the roof (the wall is at z = −7). */
const ROW = {
  // Lifted (21 Dec 2026) so the cards sit on the night sky, clear of the village roofs behind.
  word: { y: 2.75, z: -5.4 },
  caption: { y: 2.12, z: -5.3 },
  hindi: { y: 1.66, z: -5.25 },
};

/** Where the star is: far off and high when the rhyme begins; close, over the words; high over the little world. */
const FAR = { at: '0 11 -18', size: 0.8 };
const CLOSE = { at: '0 4.55 -6.2', size: 1.1 };
const CLOSER = { at: '0 4.45 -5.7', size: 1.25 };
const WORLD = { x: -2.9, y: 2.75, z: -6.0, radius: 0.55 };
const HIGH = { at: `${WORLD.x} 5.2 -6.4`, size: 0.85 };

/** The night: held at half past nine, stars out. `stars` brings the big twinkling ones forward. */
const night = (id, stars) => ({
  id, build: 'skytime', contact: false, castShadow: false,
  params: { from: 21.5, to: 21.5, over: 1, wait: 0, stars },
  position: '0 0 0',
});

const star = (id, from, to, more = {}) => ({
  id, build: 'twinklestar', contact: false, castShadow: false,
  params: { from: from.at, to: to.at, size0: from.size, size1: to.size, ...more },
  position: '0 0 0',
});

const STEPS = [
  {
    key: 'Hello', title: true,
    say: {
      en: 'Hello kids! Let\'s say a rhyme: Twinkle Twinkle Little Star.',
      hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: Twinkle Twinkle Little Star.',
    },
    star: [FAR, FAR, { over: 1, twinkle: 0.9 }],
    stars: 0.4,
  },
  {
    key: 'Star', word: 'STAR', hindi: 'तारा', ink: '#ffd23f', side: '#c98a00', line: LINE.one,
    say: rhymeSay(LINE.one, 'चमको चमको, छोटे तारे!'),
    star: [FAR, CLOSE, { over: 3.2, wait: 0.2, twinkle: 1 }],
    stars: 0.5,
  },
  {
    key: 'Wonder', word: 'WONDER', hindi: 'सोचूँ', ink: '#9fc4ff', side: '#4a6fb8', line: LINE.two,
    say: rhymeSay(LINE.two, 'सोचूँ मैं, तुम क्या हो प्यारे!'),
    star: [CLOSE, CLOSER, { over: 2.5, wait: 0.6, twinkle: 0.9 }],
    stars: 0.5,
  },
  {
    key: 'World', word: 'WORLD', hindi: 'दुनिया', ink: '#7fd0ff', side: '#2a6f9a', line: LINE.three, world: true,
    say: rhymeSay(LINE.three, 'दुनिया से ऊपर, इतने ऊँचे,'),
    star: [CLOSER, HIGH, { over: 3, wait: 0.5, twinkle: 0.8 }],
    stars: 0.5,
  },
  {
    key: 'Diamond', word: 'DIAMOND', hindi: 'हीरा', ink: '#e8f6ff', side: '#6f9fd8', line: LINE.four,
    say: rhymeSay(LINE.four, 'आसमान में हीरे जैसे।'),
    star: [HIGH, CLOSE, { over: 2, wait: 0.2, twinkle: 0.8, gem: 1.4 }],
    stars: 0.6,
  },
  {
    key: 'Sky', word: 'SKY', hindi: 'आसमान', ink: '#bcd0ff', side: '#5a6fb8', lines: [LINE.one, LINE.two],
    say: {
      en: `${LINE.one} ${LINE.two.toLowerCase().replace(/^how i/, 'how I')}`,
      hi: `${LINE.one} ${LINE.two.toLowerCase().replace(/^how i/, 'how I')} — चमको चमको छोटे तारे, सोचूँ मैं, तुम क्या हो प्यारे!`,
    },
    star: [CLOSE, CLOSE, { over: 1, twinkle: 1, unGem: 0.3 }],
    stars: 1,
  },
  {
    key: 'Together', together: true,
    say: {
      en: `Now let's say it all together! ${LINE.one} ${LINE.two.replace(/^How/, 'how')} ${LINE.three} ${LINE.four.replace(/^Like/, 'like')}`,
      hi: `अब सब मिलकर बोलो! ${LINE.one} ${LINE.two.replace(/^How/, 'how')} ${LINE.three} ${LINE.four.replace(/^Like/, 'like')}`,
    },
    star: [CLOSE, { at: '0 4.75 -6.4', size: 1 }, { over: 2, twinkle: 0.9 }],
    stars: 0.8,
  },
  {
    key: 'Bye', bye: true,
    say: { en: 'Well done, kids! Good night, little star!', hi: 'शाबाश बच्चो! शुभ रात्रि, छोटे तारे!' },
    star: [{ at: '0 4.75 -6.4', size: 1 }, FAR, { over: 4, wait: 1.2, twinkle: 1 }],
    stars: 1,
  },
];

const BUDGET = {
  distinctProps: 9,
  triangles: 120000,
  why:
    'A village roof is made of many small things: the mud wall, two rope cots, clay pots, a lantern, and the village\'s mud and thatched houses and palms over the wall. ' +
    'The star, its diamond, the little Earth and the night sky are drawn in code.',
};

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const objects = [];
const ids = (things) => things.map((thing) => thing.id);

// Two small lamps just in front of the cards, reaching about a metre and a half: at night the moon alone leaves them grey.
const lamps = [-1.3, 1.3].map((x, i) => ({
  id: `cardLamp${i + 1}`, build: 'cardlamp', contact: false, castShadow: false,
  params: { intensity: 3.2, reach: 1.7 },
  position: at(x, 2.2, -4.55),
}));
objects.push(...lamps);

// The title: TWINKLE TWINKLE, gold and pale; the whole name on its card; its Hindi under it.
const title = [
  ...keyWord(font, 'wordTitle', 'TWINKLE TWINKLE', '#ffd23f', { y: ROW.word.y, z: ROW.word.z, most: 0.5, widest: 4.6, side: '#c98a00' }),
  caption('captionTitle', 'Twinkle Twinkle Little Star', 0, ROW.caption.y, ROW.caption.z, 0.28),
  hindiCard('hindiTitle', 'टिमटिम तारा', 0, ROW.hindi.y, ROW.hindi.z),
];
objects.push(...title);

// The whole rhyme, a card a line, for saying it together.
const verse = [LINE.one, LINE.two, LINE.three, LINE.four].map((text, i) =>
  caption(`captionVerse${i + 1}`, text, 0, 3.0 - i * 0.42, -5.3, 0.3));
objects.push(...verse);

// Good night.
const bye = [
  ...keyWord(font, 'wordBye', 'GOOD NIGHT', '#c9b8ff', { y: ROW.word.y, z: ROW.word.z, most: 0.5, widest: 4.2, side: '#6a5ab8' }),
  hindiCard('hindiBye', 'शुभ रात्रि', 0, ROW.caption.y, ROW.caption.z),
];
objects.push(...bye);

for (const s of STEPS) {
  const shown = [];
  const sky = night(`sky${s.key}`, s.stars);
  const [from, to, more] = s.star;
  const theStar = star(`star${s.key}`, from, to, more);
  objects.push(sky, theStar);
  shown.push(sky, theStar, ...lamps);

  if (s.title) shown.push(...title);
  if (s.together) shown.push(...verse);
  if (s.bye) shown.push(...bye);

  if (s.word) {
    const named = [
      ...keyWord(font, `word${s.key}`, s.word, s.ink, { y: ROW.word.y, z: ROW.word.z, side: s.side }),
      hindiCard(`hindi${s.key}`, s.hindi, 0, ROW.hindi.y, ROW.hindi.z, 0.42),
    ];
    const lines = s.lines ?? [s.line];
    // One line: on the caption row. Two lines: the second just under it, the Hindi card lower.
    lines.forEach((text, i) => named.push(caption(`caption${s.key}${i ? i + 1 : ''}`, text, 0, ROW.caption.y - i * 0.36, ROW.caption.z, 0.3)));
    if (lines.length > 1) named.find((o) => o.id === `hindi${s.key}`).position = at(0, ROW.hindi.y - 0.36, ROW.hindi.z);
    objects.push(...named);
    shown.push(...named);
  }

  if (s.world) {
    const world = {
      id: 'littleWorld', build: 'littleworld', contact: false, castShadow: false,
      params: { radius: WORLD.radius, turn: 20, wait: 0.2 },
      position: at(WORLD.x, WORLD.y, WORLD.z),
    };
    objects.push(world);
    shown.push(world);
  }

  step(s.say, rhymeLength(s.say.en, s.together ? 2500 : 1200), { show: ids(shown) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The rhyme "Twinkle Twinkle Little Star", a line a step, on the flat mud roof of a village house at night, the child on their rope cot under a sky full of stars. ' +
    'One gold star flies in and twinkles (STAR), comes closer (WONDER), rises high over a little turning Earth (WORLD), turns into a sparkling diamond (DIAMOND), ' +
    'and turns back while the whole sky twinkles (SKY); then the whole rhyme together, and good night. Each line: key word in solid letters, the line on a caption card, the word in Hindi. ' +
    'The rhyme is said in English in every language, with its meaning after it in Hindi, Marathi and Odia. ' +
    'Words and layout come from tools/build/rhymetwinkle.js (the rhyme pattern is described there and in tools/lib/rhyme.js): change them there.',
  budget: BUDGET,
  // A lullaby: a music box plays the tune softly under the voice, on a loop
  // (made by tools/build/musicbox.py). The voice is a soft, slow lullaby: tools/build/lullaby.js.
  music: { src: 'twinkle-musicbox.mp3', volume: 0.22 },
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
