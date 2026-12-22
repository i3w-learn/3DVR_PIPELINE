#!/usr/bin/env node
/**
 * Lay out the UKG lesson "Sun, moon and earth", close up in space.
 *
 *   node tools/build/sunmoonearth.js     writes app/lessons/evs-ukg-sun-moon-earth.json
 *
 * The child floats in space (app/stages/nearspace.json). The Sun burns off to
 * their left; the Earth hangs in front of them, a little to the right, lit on
 * the Sun's side and dark on the other, with India marked on it; the Moon goes
 * round it. Then, for the Moon's shapes, one big Moon in the night sky as it
 * is seen from the Earth: full, half, gone.
 *
 * Everything moves as the voice says it (app/src/builders/sunmoonearth.js):
 * the Sun's light and heat stream across and the Earth lights up; the Earth
 * turns India round to face the child, then two whole turns, then into the
 * day and on into the night; the Moon goes once round the Earth; the lit part
 * of the big Moon shrinks from full to half to nothing.
 *
 * The solar-system lesson (evs-ukg-solar-system) shows all the planets and
 * the day-and-night lesson (evs-nur-day-night) shows the sky from a roof;
 * this one is the three bodies together and why we have day, night and the
 * Moon's shapes.
 *
 * "Hello kids!" first, then ONE thing per step, named by the voice, with its
 * name in solid letters in the air and in Hindi on a card under it. Words in
 * English and Hindi here; Marathi and Odia from raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { wordWidth } from '../lib/lawn.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-ukg-sun-moon-earth';
const STAGE = 'nearspace';

/** Where things are, from the child's feet. The child's eyes are at 1.2. */
const SUN = { x: -8, y: 2.6, z: -9, radius: 2.0 };
const EARTH = { x: 1.5, y: 1.15, z: -6.5, radius: 1.5 };

/** Where a name hangs: over the middle, between the Sun and the Earth. */
const WORD = { x: -0.6, y: 3.55, z: -6.4, most: 0.62, widest: 3.4 };
const HINDI = { x: -0.6, y: 2.98, z: -6.3, height: 0.42 };
const CARD = '#fff3b0';

/**
 * The steps. `earth` is what the Earth does (see earthmoon in the builder:
 * `from`/`to` is which way India faces, 90 towards the child, 180 towards the
 * Sun, going DOWN as the Earth turns forward), `phase` the big Moon, `sun`
 * whether the Sun is in the sky.
 */
const STEPS = [
  {
    key: 'hello', title: true, sun: true,
    earth: { from: 200, to: 140, over: 9, wait: 0, moon: 'orbit', moonFrom: 300, moonTo: 345, moonOver: 9, moonWait: 0 },
    say: { en: 'Hello kids! Today we will learn about the Sun, the Moon and the Earth.', hi: 'नमस्ते बच्चो! आज हम सूरज, चाँद और पृथ्वी के बारे में सीखेंगे।' },
    length: 8500,
  },
  {
    key: 'sun', word: 'SUN', hindi: 'सूरज', ink: '#f6b81c', sun: true,
    earth: { from: 140, to: 120, over: 8, wait: 0, flare: true },
    say: { en: 'This is the Sun. The Sun is a big ball of fire.', hi: 'यह सूरज है। सूरज आग का एक बड़ा गोला है।' },
    length: 8000,
  },
  {
    key: 'light', word: 'LIGHT', hindi: 'रोशनी', ink: '#ffcf3a', sun: true,
    earth: { from: 120, to: 100, over: 9, wait: 0, lightFrom: 0.08, lightTo: 1, stream: 'earth' },
    say: { en: 'The Sun gives us light and heat.', hi: 'सूरज हमें रोशनी और गर्मी देता है।' },
    length: 8000,
  },
  {
    key: 'earth', word: 'EARTH', hindi: 'पृथ्वी', ink: '#6cc0ff', sun: true,
    earth: { from: 100, to: 90, over: 3, wait: 0.3 },
    say: { en: 'This is the Earth. We live on the Earth.', hi: 'यह पृथ्वी है। हम पृथ्वी पर रहते हैं।' },
    length: 8000,
  },
  {
    key: 'india', word: 'INDIA', hindi: 'भारत', ink: '#ff8a2a', sun: true,
    earth: { from: 90, to: 90, over: 1, wait: 0, india: true, point: true },
    say: { en: 'This is India. India is our country.', hi: 'यह भारत है। भारत हमारा देश है।' },
    length: 7500,
  },
  {
    key: 'spin', word: 'SPIN', hindi: 'घूमना', ink: '#7ff0c0', sun: true,
    earth: { from: 90, to: -630, over: 8, wait: 0.6, india: true },
    say: { en: 'The Earth spins round and round, all the time.', hi: 'पृथ्वी हर समय गोल-गोल घूमती रहती है।' },
    length: 9500,
  },
  {
    key: 'day', word: 'DAY', hindi: 'दिन', ink: '#ffc23a', sun: true,
    earth: { from: 90, to: -230, over: 4.5, wait: 0.5, india: true },
    say: { en: 'The side of the Earth that faces the Sun has day.', hi: 'पृथ्वी का जो हिस्सा सूरज की ओर होता है, वहाँ दिन होता है।' },
    length: 9000,
  },
  {
    key: 'night', word: 'NIGHT', hindi: 'रात', ink: '#9fb8ff', sun: true,
    earth: { from: -230, to: -310, over: 4, wait: 0.8, india: true },
    say: { en: 'The side away from the Sun has night.', hi: 'जो हिस्सा सूरज से दूर होता है, वहाँ रात होती है।' },
    length: 8500,
  },
  {
    key: 'moon', word: 'MOON', hindi: 'चाँद', ink: '#f4f1e8', sun: true,
    earth: { from: 50, to: -40, over: 10, wait: 0, moon: 'orbit', moonFrom: -60, moonTo: 300, moonOver: 9, moonWait: 0.8 },
    say: { en: 'This is the Moon. The Moon goes round and round the Earth.', hi: 'यह चाँद है। चाँद पृथ्वी के चारों ओर घूमता है।' },
    length: 10500,
  },
  {
    key: 'shine', word: 'MOONLIGHT', hindi: 'चाँदनी', ink: '#e9e4ff', sun: true,
    earth: { from: -40, to: -60, over: 10, wait: 0, moon: 'orbit', moonFrom: 230, moonTo: 260, moonOver: 10, moonWait: 0, stream: 'moon' },
    say: { en: 'The Moon has no light of its own. The Sun\'s light makes it shine.', hi: 'चाँद की अपनी रोशनी नहीं होती। सूरज की रोशनी से चाँद चमकता है।' },
    length: 10500,
  },
  {
    key: 'full', word: 'FULL MOON', hindi: 'पूरा चाँद', ink: '#fff6c8',
    phase: { from: 0, to: 0 },
    say: { en: 'When we see all of the Moon, it is a full moon.', hi: 'जब हमें पूरा चाँद दिखता है, उसे पूर्णिमा कहते हैं।' },
    length: 9000,
  },
  {
    key: 'half', word: 'HALF MOON', hindi: 'आधा चाँद', ink: '#fff0a8',
    phase: { from: 0, to: 90, over: 4, wait: 1.2 },
    say: { en: 'On some nights, we see only half of the Moon.', hi: 'कुछ रातों को हमें आधा चाँद ही दिखता है।' },
    length: 9000,
  },
  {
    key: 'new', word: 'NEW MOON', hindi: 'अमावस्या', ink: '#b9c6ff',
    phase: { from: 90, to: 180, over: 4.5, wait: 1.2 },
    say: { en: 'On some nights, we cannot see the Moon at all. This is the new moon.', hi: 'किसी रात चाँद बिल्कुल नहीं दिखता। इसे अमावस्या कहते हैं।' },
    length: 10500,
  },
  {
    key: 'end', title: true, sun: true,
    earth: { from: 30, to: -150, over: 14, wait: 0, moon: 'orbit', moonFrom: 0, moonTo: 270, moonOver: 14, moonWait: 0, india: true },
    say: { en: 'The Sun gives us light. The Earth spins. The Moon goes round the Earth. Well done, kids!', hi: 'सूरज हमें रोशनी देता है। पृथ्वी घूमती है। चाँद पृथ्वी के चारों ओर घूमता है। शाबाश बच्चो!' },
    length: 12500,
  },
];

const BUDGET = {
  distinctProps: 4,
  triangles: 60000,
  why: 'Everything here is drawn in code: the Sun, the Earth with its clouds and air, the Moon and the stars. No downloaded models.',
};

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const WORD_GAP = 0.45;
/** Solid letters for a name of one or more words, side by side, its middle at WORD.x. */
function name(key, text, colors) {
  const height = Math.min(WORD.most, Math.floor((WORD.widest / wordWidth(font, text)) * 100) / 100,
    ...text.split(' ').map((part) => letterHeight(font, part, WORD.most, WORD.widest)));
  const parts = text.split(' ');
  const across = wordWidth(font, text) * height;
  let left = WORD.x - across / 2;
  return parts.map((part, i) => {
    const wide = wordWidth(font, part) * height;
    const middle = left + wide / 2;
    left += wide + WORD_GAP * height;
    return {
      id: `word${key}${i ? String.fromCharCode(97 + i) : ''}`, build: 'letter3d', contact: false, castShadow: false,
      params: {
        char: part, height, depth: Math.round(height * 30) / 100, drop: 3,
        color: Array.isArray(colors) ? colors[i] : colors, float: parts.length === 1, shadow: false, spacing: SPACING,
      },
      position: at(middle, WORD.y, WORD.z),
    };
  });
}

const card = (key, hindi) => ({
  id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
  params: { char: hindi, height: HINDI.height, card: CARD },
  position: at(HINDI.x, HINDI.y, HINDI.z),
  arrive: 'pop',
});

const KEY = (s) => s.key[0].toUpperCase() + s.key.slice(1);

// The Sun, one for every step it is in. Its own light is off: each step's Earth carries the Sun's light.
const sun = {
  id: 'theSun', build: 'sun', contact: false, castShadow: false,
  params: { radius: SUN.radius, intensity: 0, distance: 0, spin: 120 },
  position: at(SUN.x, SUN.y, SUN.z),
};

const title = [
  ...name('Title', 'SUN MOON EARTH', ['#f6b81c', '#f4f1e8', '#6cc0ff']),
  card('Title', 'सूरज, चाँद और पृथ्वी'),
];

const objects = [sun, ...title];
const ids = (things) => things.map((thing) => thing.id);

for (const s of STEPS) {
  const shown = [];
  if (s.sun) shown.push(sun);
  if (s.title) shown.push(...title);
  if (s.word) {
    const named = [...name(KEY(s), s.word, s.ink), card(KEY(s), s.hindi)];
    objects.push(...named);
    shown.push(...named);
  }
  if (s.earth) {
    const e = {
      id: `earth${KEY(s)}`, build: 'earthmoon', contact: false, castShadow: false,
      params: {
        earthAt: `${EARTH.x} ${EARTH.y} ${EARTH.z}`, radius: EARTH.radius,
        sunAt: `${SUN.x} ${SUN.y} ${SUN.z}`,
        ...s.earth,
      },
      position: '0 0 0',
    };
    objects.push(e);
    shown.push(e);
  }
  if (s.phase) {
    const m = {
      id: `moon${KEY(s)}`, build: 'moonphase', contact: false, castShadow: false,
      params: { radius: 1.45, ...s.phase },
      position: at(-0.6, 1.2, -6.4),
    };
    objects.push(m);
    shown.push(m);
  }
  step(s.say, s.length, { show: ids(shown) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Sun, the Earth and the Moon, close up in space. "Hello kids!" with all three; then the Sun (it glows brighter), its light and heat (sparks stream across and the dark Earth lights up), ' +
    'the Earth (it turns until India faces the child), India (a pin with its name), the Earth spinning (two whole turns), day (India turns into the Sun\'s light) and night (on round into the dark), ' +
    'the Moon going once round the Earth, and the Moon shining with the Sun\'s light (sparks stream to it). Then one big Moon as seen from the Earth: full, half (the lit part shrinks), new (gone). ' +
    'Last, all three again. Moves are timed on the step\'s clock (app/src/builders/sunmoonearth.js). Words and layout come from tools/build/sunmoonearth.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
