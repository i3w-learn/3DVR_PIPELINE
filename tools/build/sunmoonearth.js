#!/usr/bin/env node
/**
 * Lay out the UKG lesson "Sun, moon and earth": three toy balls with kind
 * faces on one plain night-blue page.
 *
 *   node tools/build/sunmoonearth.js     writes app/lessons/evs-ukg-sun-moon-earth.json
 *                                        and app/stages/neelgagan.json
 *
 * All that is seen, and every move, is in app/src/builders/teengole.js; which
 * places things by the pixel they are seen at on the flat view. This file
 * holds what is SAID (the lines and their lengths, which match the recorded
 * clips: do not change them), WHEN each word of a line is spoken in each
 * language's clip (`cues`, in seconds, read off the clips' loudness), and the
 * NAMES: solid letters with the Hindi on a card under them, all one size, in
 * one place, to the right of the ball. The exceptions: in the first and last
 * steps each of the three has its own name under it; in step 3 SUN is under the
 * Sun, and LIGHT and HEAT beside the Earth they reach; and DAY is under the
 * Earth's bright half.
 *
 * Words in English and Hindi here; Marathi and Odia from raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'evs-ukg-sun-moon-earth';
const STAGE = 'neelgagan';
const NIGHT = '#17235f';

/** Where a name's letters are seen (their middle, in pixels), and DAY's own place. */
const PLACE = [905, 352];
const DAY = [574, 463];
const MOON_AT = [952, 352]; // clear of the Moon's round
const UNDER_SUN = [285, 462];
const LIGHT = [905, 215], HEAT = [905, 345];
const name = (word, hindi, cue, at = PLACE) => ({ word, hindi, at, cue });

/** The first and last steps: each name under its own ball. */
const ROW = 432;
const THREE = {
  sun: name('SUN', 'सूरज', 'sun', [330, ROW]),
  moon: name('MOON', 'चाँद', 'moon', [625, ROW]),
  earth: name('EARTH', 'पृथ्वी', 'earth', [890, ROW]),
};
const END = Object.values(THREE).map((one, i) => ({ ...one, cue: `row${i}` }));

const STEPS = [
  {
    // The three float in as each is named, each with its name under it, and wave.
    say: { en: 'Hello kids! Today we will learn about the Sun, the Moon and the Earth.', hi: 'नमस्ते बच्चो! आज हम सूरज, चाँद और पृथ्वी के बारे में सीखेंगे।' },
    length: 8500,
    names: [THREE.sun, THREE.moon, THREE.earth],
    cues: {
      en: { sun: 2.95, moon: 3.5, earth: 4.15 },
      hi: { sun: 2.0, moon: 2.65, earth: 3.3 },
      mr: { sun: 2.5, moon: 3.4, earth: 4.3 },
      or: { sun: 3.0, moon: 3.75, earth: 4.6 },
    },
  },
  {
    // The Sun alone, big; its flames leap at "ball of fire".
    say: { en: 'This is the Sun. The Sun is a big ball of fire.', hi: 'यह सूरज है। सूरज आग का एक बड़ा गोला है।' },
    length: 8000,
    names: [name('SUN', 'सूरज', 'word')],
    cues: {
      en: { word: 0.9, fire: 2.95 },
      hi: { word: 0.5, fire: 2.35 },
      mr: { word: 0.5, fire: 2.6 },
      or: { word: 0.6, fire: 2.35 },
    },
  },
  {
    // The Sun's light reaches the dark Earth; then its heat, rosy.
    say: { en: 'The Sun gives us light and heat.', hi: 'सूरज हमें रोशनी और गर्मी देता है।' },
    length: 8000,
    names: [name('SUN', 'सूरज', 'word', UNDER_SUN), name('LIGHT', 'रोशनी', 'light', LIGHT), name('HEAT', 'गर्मी', 'heat', HEAT)],
    cues: {
      en: { word: 0.4, light: 1.3, heat: 2.0 },
      hi: { word: 0.3, light: 1.15, heat: 2.15 },
      mr: { word: 0.2, light: 1.35, heat: 2.25 },
      or: { word: 0.3, light: 1.7, heat: 2.45 },
    },
  },
  {
    // The Earth, big; a small house and a waving child pop up on it.
    say: { en: 'This is the Earth. We live on the Earth.', hi: 'यह पृथ्वी है। हम पृथ्वी पर रहते हैं।' },
    length: 8000,
    names: [name('EARTH', 'पृथ्वी', 'word')],
    cues: {
      en: { word: 1.0, live: 2.0 },
      hi: { word: 0.55, live: 1.9 },
      mr: { word: 0.5, live: 1.75 },
      or: { word: 0.5, live: 1.55 },
    },
  },
  {
    // The Earth turns until India faces us; the place glows, and the child waves.
    say: { en: 'This is India. India is our country.', hi: 'यह भारत है। भारत हमारा देश है।' },
    length: 7500,
    names: [name('INDIA', 'भारत', 'india')],
    cues: {
      en: { india: 0.95, ours: 2.6 },
      hi: { india: 0.6, ours: 2.1 },
      mr: { india: 0.6, ours: 2.65 },
      or: { india: 0.6, ours: 1.95 },
    },
  },
  {
    // Two slow turns and on, west to east, the child riding round.
    say: { en: 'The Earth spins round and round, all the time.', hi: 'पृथ्वी हर समय गोल-गोल घूमती रहती है।' },
    length: 9500,
    names: [name('EARTH', 'पृथ्वी', 'word')],
    cues: {
      en: { word: 0.5, spin: 1.2 },
      hi: { word: 0.4, spin: 1.5 },
      mr: { word: 0.4, spin: 1.3 },
      or: { word: 0.5, spin: 1.75 },
    },
  },
  {
    // India comes round into the Sun's light.
    say: { en: 'The side of the Earth that faces the Sun has day.', hi: 'पृथ्वी का जो हिस्सा सूरज की ओर होता है, वहाँ दिन होता है।' },
    length: 9000,
    names: [name('DAY', 'दिन', 'day', DAY)],
    cues: {
      en: { faces: 1.7, day: 3.55 },
      hi: { faces: 1.95, day: 3.4 },
      mr: { faces: 1.8, day: 3.75 },
      or: { faces: 1.8, day: 4.15 },
    },
  },
  {
    // And on into the dark: the window lights, stars twinkle.
    say: { en: 'The side away from the Sun has night.', hi: 'जो हिस्सा सूरज से दूर होता है, वहाँ रात होती है।' },
    length: 8500,
    names: [name('NIGHT', 'रात', 'night')],
    cues: {
      en: { away: 1.0, night: 2.15 },
      hi: { away: 1.75, night: 3.25 },
      mr: { away: 2.0, night: 3.85 },
      or: { away: 2.2, night: 3.65 },
    },
  },
  {
    // The Moon, big; then small, round and round the Earth.
    say: { en: 'This is the Moon. The Moon goes round and round the Earth.', hi: 'यह चाँद है। चाँद पृथ्वी के चारों ओर घूमता है।' },
    length: 10500,
    names: [name('MOON', 'चाँद', 'word', MOON_AT)],
    cues: {
      en: { word: 1.0, goes: 2.6 },
      hi: { word: 0.55, goes: 2.1 },
      mr: { word: 0.5, goes: 2.0 },
      or: { word: 0.8, goes: 2.05 },
    },
  },
  {
    // The Moon hangs dull and grey; then the Sun's light comes over and its near half shines.
    say: { en: 'The Moon has no light of its own. The Sun\'s light makes it shine.', hi: 'चाँद की अपनी रोशनी नहीं होती। सूरज की रोशनी से चाँद चमकता है।' },
    length: 10500,
    names: [name('MOON', 'चाँद', 'word', MOON_AT)],
    cues: {
      en: { word: 0.4, none: 0.95, light: 2.65, shine: 3.7 },
      hi: { word: 0.3, none: 0.75, light: 3.4, shine: 4.9 },
      mr: { word: 0.3, none: 1.2, light: 3.55, shine: 5.15 },
      or: { word: 0.4, none: 1.1, light: 2.9, shine: 4.1 },
    },
  },
  {
    // We see all of the Moon.
    say: { en: 'When we see all of the Moon, it is a full moon.', hi: 'जब हमें पूरा चाँद दिखता है, उसे पूर्णिमा कहते हैं।' },
    length: 9000,
    names: [name('FULL MOON', 'पूर्णिमा', 'word')],
    cues: {
      en: { see: 1.1, word: 2.9 },
      hi: { see: 1.05, word: 2.8 },
      mr: { see: 1.55, word: 3.95 },
      or: { see: 1.6, word: 3.6 },
    },
  },
  {
    // The dark comes over it until we see half of it.
    say: { en: 'On some nights, we see only half of the Moon.', hi: 'कुछ रातों को हमें आधा चाँद ही दिखता है।' },
    length: 9000,
    names: [name('HALF MOON', 'आधा चाँद', 'half')],
    cues: {
      en: { half: 2.2 },
      hi: { half: 1.65 },
      mr: { half: 2.4 },
      or: { half: 2.2 },
    },
  },
  {
    // It goes right away: only stars, and the child looking for it.
    say: { en: 'On some nights, we cannot see the Moon at all. This is the new moon.', hi: 'किसी रात चाँद बिल्कुल नहीं दिखता। इसे अमावस्या कहते हैं।' },
    length: 10500,
    names: [name('NEW MOON', 'अमावस्या', 'word')],
    cues: {
      en: { none: 1.9, word: 3.85 },
      hi: { none: 1.7, word: 3.95 },
      mr: { none: 2.0, word: 3.75 },
      or: { none: 2.1, word: 4.4 },
    },
  },
  {
    // Each does its part as it is said; then all three in a row, laughing.
    say: { en: 'The Sun gives us light. The Earth spins. The Moon goes round the Earth. Well done, kids!', hi: 'सूरज हमें रोशनी देता है। पृथ्वी घूमती है। चाँद पृथ्वी के चारों ओर घूमता है। शाबाश बच्चो!' },
    length: 12500,
    names: END,
    cues: {
      en: { light: 1.3, spin: 2.55, goes: 3.8, done: 6.2 },
      hi: { light: 1.0, spin: 3.7, goes: 5.3, done: 7.75 },
      mr: { light: 1.2, spin: 2.9, goes: 4.6, done: 6.15 },
      or: { light: 1.4, spin: 3.4, goes: 5.2, done: 7.6 },
    },
  },
];
// At the end the names come when the three have lined up again.
for (const cues of Object.values(STEPS.at(-1).cues)) for (let i = 0; i < 3; i += 1) cues[`row${i}`] = Math.round((cues.done + 1.2 + i * 0.15) * 100) / 100;

const play = {
  id: 'teenGole', build: 'teengole', contact: false, castShadow: false,
  params: {
    cues: JSON.stringify(Object.fromEntries(['en', 'hi', 'mr', 'or'].map((lang) => [lang, STEPS.map((s) => s.cues[lang])]))),
    names: JSON.stringify(STEPS.map((s) => s.names)),
  },
  position: '0 0 0',
};

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, await loadTables(), old);
for (const s of STEPS) step(s.say, s.length, { show: [play.id] });

// The clips cannot be made again: the lines, their clips and their lengths must be what they were.
steps.forEach((made, i) => {
  const was = old.steps[i];
  if (made.audio !== was.audio || JSON.stringify(made.script) !== JSON.stringify(was.script) || made.duration < was.duration) throw new Error(`${LESSON}: step ${i + 1} no longer matches its clip`);
});

const stage = {
  id: STAGE,
  _comment:
    'The place of the lesson "Sun, moon and earth": one deep night blue all round, overhead and underfoot, and nothing in it. The lesson floats the Sun, the Moon and the Earth in front of the child, and a few tiny still stars (app/src/builders/teengole.js). ' +
    'WRITTEN BY tools/build/sunmoonearth.js: change the place there, not here.',
  sun: { position: '-3 5 7', color: '#fff4e2', intensity: 1 },
  light: { sky: '#dfe6ff', ground: '#8f9be0', intensity: 0.6, _comment: 'The balls are painted by their own shaders and take no light from here.' },
  sky: { hdri: 'cloudy.jpg', intensity: 0.3, _comment: 'Not seen: the plain page covers it.' },
  shadows: false,
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: NIGHT, shade: '#0c1440', strength: 0, floor: 0.1 } },
  ],
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Sun, the Moon and the Earth as three toy balls with kind faces, floating before the child on one plain night-blue page (app/stages/neelgagan.json); all drawn and played by `teengole` (app/src/builders/teengole.js). ' +
    'They float in as they are named and wave; the Sun alone, its flames leaping at "ball of fire"; its light and then its rosy heat reach the Earth; the Earth, with a small house and a waving child on it; the Earth close, India turned to face us, glowing; ' +
    'two slow turns, west to east; India in the Sun\'s light (DAY), then round in the dark, its window lit (NIGHT); the Moon by itself, big, then small and going round the Earth, before it and behind it; the Moon dull and grey until the Sun\'s light makes its near half shine; ' +
    'full, half and new moon, as the child on the Earth\'s dark side sees it: all of it, half of it, and only stars; last, each does its part as it is said and all three line up and laugh. ' +
    'Whenever two are seen together the Sun is the biggest (at least half as wide again as the Earth) and the Moon the smallest. From step 6 the Sun is always on the child\'s left, and all light and dark follow it. The Earth\'s surface is the app\'s own picture of it, only lit brighter. ' +
    'Each act is timed to its word in each language\'s clip. The lines, the word times and the names come from tools/build/sunmoonearth.js: change them there.',
  budget: {
    distinctProps: 4,
    triangles: 60000,
    why: 'Everything here is drawn in code: the three balls, the small child and house, and the stars. No downloaded models.',
  },
  objects: [play],
  steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
