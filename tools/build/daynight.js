#!/usr/bin/env node
/**
 * Lay the "day and night" lesson out on a town roof, under a whole day's sky.
 *
 *   node tools/build/daynight.js     writes app/lessons/evs-nur-day-night.json
 *
 * The child sits on the flat roof of a town house (app/stages/skyroof.json),
 * where the whole sky is open over them, and one day goes by: it is still
 * dark when the lesson says hello; the sun comes up on their left, climbs and
 * crosses in front of them while a boy flies his kite, and goes down orange on
 * their right; the sky goes dark, the moon comes out, then the stars, and
 * the boy is asleep on the rope cot under his quilt. Last, the night goes and
 * the sun comes up again. The roof's shadows swing round with the sun and
 * fade at dusk, because the land's own light moves with it
 * (app/src/builders/daynight.js, `skytime`).
 *
 * "Hello kids!" first, then ONE thing per step, named by the voice, with its
 * name in solid letters in the air in front of the child and in Hindi on a
 * card under it.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (evs-nur-day-night-s03.mp3), so adding or moving a step means recording
 * again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { wordWidth } from '../lib/lawn.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-nur-day-night';
const STAGE = 'skyroof';

/**
 * The day, a step at a time. `sky` is the hour the step starts at and the
 * hour it comes to, and how many seconds that takes; the next step starts
 * where this one ended. Past 24 is the next morning.
 *
 * `word` is the name hung in front of the child; `ink` its colour: warm in
 * daylight, pale at night so it can be read against a dark sky.
 */
const STEPS = [
  {
    key: 'hello', title: true,
    sky: { from: 5.0, to: 5.45, over: 6 },
    say: { en: 'Hello kids! Today we will learn about day and night.', hi: 'नमस्ते बच्चो! आज हम दिन और रात के बारे में सीखेंगे।' },
    length: 7000,
  },
  {
    key: 'morning', word: 'MORNING', hindi: 'सुबह', ink: '#f08a3c',
    sky: { from: 5.45, to: 7.1, over: 7, wait: 0.6 },
    say: { en: 'This is morning. The sun comes up.', hi: 'यह सुबह है। सूरज निकलता है।' },
    length: 9000,
  },
  {
    key: 'sun', word: 'SUN', hindi: 'सूरज', ink: '#f6b81c',
    sky: { from: 7.1, to: 9.4, over: 4 },
    say: { en: 'This is the sun. The sun gives us light.', hi: 'यह सूरज है। सूरज हमें रोशनी देता है।' },
    length: 7500,
  },
  {
    key: 'day', word: 'DAY', hindi: 'दिन', ink: '#2f8fd8',
    sky: { from: 9.4, to: 11.2, over: 4 },
    say: { en: 'It is day. The sky is bright and blue.', hi: 'अब दिन है। आसमान साफ़ और नीला है।' },
    length: 7500,
  },
  {
    key: 'play', word: 'PLAY', hindi: 'खेलना', ink: '#e2493b', play: true,
    sky: { from: 11.2, to: 15.4, over: 8 },
    say: { en: 'In the day, we play.', hi: 'दिन में हम खेलते हैं।' },
    length: 8500,
  },
  {
    key: 'evening', word: 'EVENING', hindi: 'शाम', ink: '#ee6a2c',
    sky: { from: 15.4, to: 18.45, over: 8, wait: 0.3 },
    say: { en: 'This is evening. The sun goes down.', hi: 'यह शाम है। सूरज डूबता है।' },
    length: 9500,
  },
  {
    key: 'night', word: 'NIGHT', hindi: 'रात', ink: '#bcd0ff',
    sky: { from: 18.45, to: 20.6, over: 4.5 },
    say: { en: 'This is night. The sky is dark.', hi: 'यह रात है। आसमान में अँधेरा है।' },
    length: 7500,
  },
  {
    key: 'moon', word: 'MOON', hindi: 'चाँद', ink: '#fff2b0', moon: 1,
    sky: { from: 20.6, to: 21.4, over: 3 },
    say: { en: 'This is the moon. The moon shines at night.', hi: 'यह चाँद है। चाँद रात में चमकता है।' },
    length: 7500,
  },
  {
    key: 'stars', word: 'STARS', hindi: 'तारे', ink: '#ffe07a', stars: 1,
    sky: { from: 21.4, to: 22.2, over: 3 },
    say: { en: 'These are the stars. The stars twinkle.', hi: 'ये तारे हैं। तारे टिमटिमाते हैं।' },
    length: 7500,
  },
  {
    key: 'sleep', word: 'SLEEP', hindi: 'सोना', ink: '#c9b8ff', sleep: true,
    sky: { from: 22.2, to: 23.2, over: 3 },
    say: { en: 'At night, we sleep.', hi: 'रात में हम सोते हैं।' },
    length: 8000,
  },
  {
    key: 'again', title: true,
    sky: { from: 23.2, to: 31.0, over: 9, wait: 0.4 },
    say: { en: 'Night goes, and the morning comes again!', hi: 'रात जाती है, और फिर से सुबह आती है!' },
    length: 10500,
  },
];

/** Where a name hangs: in front of the child, over the middle of the roof, against the sky. */
const WORD = { y: 2.45, z: -6.2, most: 0.72, widest: 3.6 };
const HINDI = { y: 1.9, z: -6.1, height: 0.46 };
const CARD = '#fff3b0';

/** The rope cot (in the stage, at 0.95 0 -2.55, scaled 1.25): where its webbing is. */
const COT = { x: 0.95, z: -2.55, top: 0.5 * 1.25 - 0.06 };

/** The boy who flies the kite, and where the kite flies: up and to the left, over the roofs. */
const BOY = { x: -1.35, z: -3.9 };
const HAND = { x: BOY.x + 0.24, y: 0.98, z: BOY.z + 0.12 };

const BUDGET = {
  distinctProps: 12,
  triangles: 190000,
  why:
    'The roof is the rooftop of "on, under and in" (twelve models: the parapet, the water tank, the washing line, the cot, plants, chairs, and the town\'s buildings over the wall), ' +
    'because a roof in a town is made of many small things and one wall is not a roof. Nothing the lesson itself names is heavy: the sun, the moon, the stars and the sky are drawn, ' +
    'and the only models it adds are the boy (11,000 triangles), shown twice (with his kite, and asleep), and the kite. The checker counts the boy twice, though he is never shown twice at once.',
};

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

/** Solid letters for a name of one or more words, side by side, its middle at x = 0. */
const WORD_GAP = 0.45;
function name(key, text, color, height = letterHeight(font, text.replace(/ /g, ''), WORD.most, WORD.widest)) {
  const parts = text.split(' ');
  const across = wordWidth(font, text) * height;
  let left = -across / 2;
  return parts.map((part, i) => {
    const wide = wordWidth(font, part) * height;
    const middle = left + wide / 2;
    left += wide + WORD_GAP * height;
    return {
      id: `word${key}${i ? String.fromCharCode(97 + i) : ''}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: part, height, depth: Math.round(height * 30) / 100, drop: 3, color, float: parts.length === 1, shadow: false, spacing: SPACING },
      position: at(middle, WORD.y, WORD.z),
    };
  });
}

const card = (key, hindi) => ({
  id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
  params: { char: hindi, height: HINDI.height, card: CARD },
  position: at(0, HINDI.y, HINDI.z),
  arrive: 'pop',
});

const sky = (key, { from, to, over, wait }, more) => ({
  id: `sky${key}`, build: 'skytime', contact: false, castShadow: false,
  params: { from, to, over, ...(wait !== undefined ? { wait } : {}), ...more },
  position: '0 0 0',
});

// The title: DAY AND NIGHT, the day words in gold and NIGHT in pale blue. Two lines would hide the sky, so one.
const TITLE_HEIGHT = Math.min(0.62, Math.floor((5.2 / wordWidth(font, 'DAY AND NIGHT')) * 100) / 100);
const title = [];
{
  const across = wordWidth(font, 'DAY AND NIGHT') * TITLE_HEIGHT;
  let left = -across / 2;
  const parts = ['DAY', 'AND', 'NIGHT'];
  const colours = ['#f6b81c', '#f4f1e8', '#9fb8ff'];
  parts.forEach((part, i) => {
    const wide = wordWidth(font, part) * TITLE_HEIGHT;
    title.push({
      id: `wordTitle${i ? String.fromCharCode(97 + i) : ''}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: part, height: TITLE_HEIGHT, depth: Math.round(TITLE_HEIGHT * 30) / 100, drop: 3, color: colours[i], side: i === 2 ? '#5a6fb8' : undefined, float: false, shadow: false, spacing: SPACING },
      position: at(left + wide / 2, WORD.y, WORD.z),
    });
    left += wide + WORD_GAP * TITLE_HEIGHT;
  });
  for (const t of title) if (t.params.side === undefined) delete t.params.side;
  title.push(card('Title', 'दिन और रात'));
}

/** The boy flying his kite on the roof, the kite high over the town to the left, and its string. */
function kiteFlying() {
  const boy = {
    id: 'kiteBoy', model: 'realboy', contact: true,
    position: at(BOY.x, 0, BOY.z), rotation: '0 25 0', scale: '1 1 1',
  };
  // The kite rides the wind: it swings from side to side and dips, over and over.
  const kite = {
    id: 'kite', model: 'realpatang', contact: false, castShadow: false,
    position: at(-6.5, 8.5, -15), rotation: '0 20 0', scale: '2.4 2.4 2.4',
    perform: {
      path: [
        { t: 0, at: [-6.5, 8.6, -15], yaw: 20, roll: -8, pitch: -6 },
        { t: 2.2, at: [-5.2, 9.4, -15.5], yaw: 22, roll: 10, pitch: -12 },
        { t: 4.4, at: [-7.4, 8.2, -14.6], yaw: 18, roll: -14, pitch: -4 },
        { t: 6.4, at: [-6.0, 9.1, -15.2], yaw: 21, roll: 6, pitch: -10 },
        { t: 8.4, at: [-6.5, 8.6, -15], yaw: 20, roll: -8, pitch: -6 },
      ],
      loop: [0, 8.4],
    },
  };
  const string = {
    id: 'kiteString', build: 'kiteline', contact: false, castShadow: false,
    params: { kite: 'kite', sag: 0.07 },
    position: at(HAND.x, HAND.y, HAND.z),
  };
  return [boy, kite, string];
}

/** The boy asleep on the rope cot, under his quilt, his head on the pillow, and "Z z z" over him. */
function asleep() {
  // Lying on his back, face up, his feet towards the right and his head on the pillow at the left,
  // the end nearer the child, so that his face is seen over the pillow and not hidden behind the quilt.
  // The model's own origin is under its feet: they go here, and his head comes 1.06 m to the left.
  const lying = {
    id: 'sleepBoy', model: 'realboy', contact: false,
    position: at(COT.x + 0.55, COT.top + 0.06, COT.z), rotation: '-90 0 90', scale: '0.9 0.9 0.9',
  };
  // The quilt from his feet to his shoulders; its pillow lies just past its top edge, under his head.
  const quilt = {
    id: 'sleepQuilt', build: 'quilt', contact: false,
    params: { length: 1.0, width: 0.82, rise: 0.29, pillow: 0.5 },
    position: at(COT.x + 0.25, COT.top, COT.z), rotation: '0 180 0',
  };
  const zzz = {
    id: 'sleepZ', build: 'sleepz', contact: false, castShadow: false,
    params: { size: 0.2, rise: 0.6, every: 3.6 },
    position: at(COT.x - 0.5, COT.top + 0.4, COT.z + 0.05),
  };
  return [lying, quilt, zzz];
}

const objects = [...title];
const ids = (things) => things.map((thing) => thing.id);

for (const s of STEPS) {
  const shown = [];
  const daySky = sky(s.key[0].toUpperCase() + s.key.slice(1), s.sky, { ...(s.moon ? { moon: s.moon } : {}), ...(s.stars ? { stars: s.stars } : {}) });
  objects.push(daySky);
  shown.push(daySky);
  if (s.title) shown.push(...title);
  if (s.word) {
    const key = s.key[0].toUpperCase() + s.key.slice(1);
    const named = [...name(key, s.word, s.ink), card(key, s.hindi)];
    objects.push(...named);
    shown.push(...named);
  }
  if (s.play) {
    const things = kiteFlying();
    objects.push(...things);
    shown.push(...things);
  }
  if (s.sleep) {
    const things = asleep();
    objects.push(...things);
    shown.push(...things);
  }
  step(s.say, s.length, { show: ids(shown) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'One whole day over a town roof. "Hello kids!" in the dark before dawn; then the sun comes up on the left (MORNING), climbs (SUN), the sky is bright and blue (DAY), ' +
    'a boy flies his kite on the roof while the sun crosses in front of the child (PLAY), the sun goes down orange on the right (EVENING), the sky goes dark (NIGHT), ' +
    'the moon comes out (MOON), then the stars twinkle (STARS), and the boy is asleep on the rope cot under his quilt (SLEEP). Last, the night goes and the sun rises again. ' +
    'The roof\'s shadows swing round with the sun and fade at dusk: the land\'s light moves with the sky (app/src/builders/daynight.js, skytime). ' +
    'Words and layout come from tools/build/daynight.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
