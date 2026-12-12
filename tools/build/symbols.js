#!/usr/bin/env node
/**
 * Lay the "national symbols" lesson out on the parade ground.
 *
 *   node tools/build/symbols.js     rewrites app/lessons/evs-ukg-national-symbols.json
 *
 * The place is app/stages/paradeground.json: the ground of a school on the
 * morning of Republic Day, with the national flag flying from a tall mast in
 * the middle of it. "Hello kids!" under the flag; then the flag is named;
 * then ONE symbol at a time stands on the earth in front of the child with
 * its name over it: the tiger, the peacock, the lotus, the mango and the
 * banyan; and at the end the flag again, with JAI HIND under it.
 *
 * The flag is the place's own, so it is there the whole lesson, as it is at
 * a school on that morning. Nothing the lesson shows comes as high as its
 * cloth (see paradePlan in app/src/builders/india-plan.js).
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. Every sentence after the greeting is the one
 * the lesson always had, in the same order, so only the first line is
 * recorded again.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SYMBOL_COLOURS, paradePlan } from '../../app/src/builders/india-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-ukg-national-symbols';
const plan = paradePlan();

/** Every word hung in the air. */
const WORDS = {
  national: { word: 'NATIONAL', hindi: 'राष्ट्रीय प्रतीक', color: SYMBOL_COLOURS.title, style: 'name' },
  symbols: { word: 'SYMBOLS', hindi: 'राष्ट्रीय प्रतीक', color: SYMBOL_COLOURS.title, style: 'name' },
  flag: { word: 'FLAG', hindi: 'तिरंगा', color: SYMBOL_COLOURS.flag, style: 'far' },
  tiger: { word: 'TIGER', hindi: 'बाघ', color: SYMBOL_COLOURS.tiger, style: 'name' },
  peacock: { word: 'PEACOCK', hindi: 'मोर', color: SYMBOL_COLOURS.peacock, style: 'name' },
  lotus: { word: 'LOTUS', hindi: 'कमल', color: SYMBOL_COLOURS.lotus, style: 'name' },
  mango: { word: 'MANGO', hindi: 'आम', color: SYMBOL_COLOURS.mango, style: 'name' },
  banyan: { word: 'BANYAN', hindi: 'बरगद', color: SYMBOL_COLOURS.banyan, style: 'far' },
  jai: { word: 'JAI', hindi: 'जय हिंद', color: SYMBOL_COLOURS.jaihind, style: 'far' },
  hind: { word: 'HIND', hindi: 'जय हिंद', color: SYMBOL_COLOURS.jaihind, style: 'far' },
};

/** A thing on a stool turns right round, slowly; an animal rocks a little to each side, so the child sees the length of it. */
const SPIN = { period: 16 };
const ROCK = { period: 11, swing: 22 };

/**
 * The things, and how tall each stands (`tall`, in metres). The tiger and
 * the peacock are about their real size. The lotus and the mango are a good
 * deal larger than life, or they would be specks on the ground.
 *
 * `face` turns a thing from facing the child (0) towards side on (90).
 * `clip` is the model's own movement, and `stands` how much of the model's
 * height it stands in that movement, so that its name hangs just over it.
 */
const THINGS = {
  // Lying down, as a tiger does in the heat of the day: all of it is seen, and it is calm.
  tiger: { model: 'realtiger', tall: 1.0, face: 62, clip: 'Idle_Lie Prone', stands: 0.72, turn: ROCK },
  // The peacock made with Tripo, the most like a real bird of the three in the library. Manas has not yet picked one.
  peacock: { model: 'peacocktripo', tall: 1.35, face: 68, clip: 'preset:idle', turn: ROCK },
  stool: { model: 'realchowki', tall: 0.45 },
  bowl: { model: 'realbowl', tall: 0.7 },
  lotus: { model: 'reallotus', tall: 0.36, turn: SPIN },
  mango: { model: 'realmango', tall: 0.62, turn: SPIN },
  banyan: { model: 'realbigjungletree', tall: 10.5 },
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 12000, flag: 13500, thing: 8000, anthem: 9500 };

/** The checker counts everything placed, twice over for the sun shadows; a step shows one thing. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 170,
  distinctProps: 9,
  why:
    'The checker counts everything the lesson places at once, and twice over because the ground has sun shadows; a step shows one thing and its name. ' +
    'Nine models stand round the ground (mango trees and the far trees, fence, the pots at the foot of the mast, the dais, its microphone and loudspeakers, the chairs) where a place is allowed four: ' +
    'a school ground on Republic Day is its mast, its dais and its chairs, and with four it is an empty field. All are small: the heaviest is a pot plant.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: THINGS });

const { alone } = plan;

/** A place for a name to hang with nothing under it: `top` is the height its card's foot is measured from. */
const over = (x, z, top) => ({ position: at(x, 0, z), top });

/**
 * "Hello kids!": the heading, low, with the flag over it. NATIONAL SYMBOLS
 * on one line would have letters too small to read, so it is two lines, one
 * over the other, with the Hindi on a card under both.
 */
const heading = [
  ...['national', 'symbols'].map((which, i) => {
    const word = WORDS[which];
    const height = letterHeight(font, word.word, plan.heading.letters, plan.heading.widest);
    return {
      id: `wordTitle${i + 1}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: word.word, height, depth: Math.round(height * 30) / 100, drop: 3, color: word.color, float: true, shadow: false, spacing: SPACING },
      position: at(0, plan.heading.lines[i], plan.heading.z),
    };
  }),
  {
    id: 'hindiTitle', build: 'glyph', contact: false, castShadow: false,
    params: { char: WORDS.national.hindi, height: plan.heading.card.height, card: '#fff3b0' },
    position: at(0, plan.heading.card.y, plan.heading.z),
    arrive: 'pop',
  },
];

// The flag's own name, under its cloth and in front of the mast.
const flagName = label('Flag', 'flag', over(plan.under.x, plan.under.z, plan.under.top));

const tiger = thing('tiger', 'tiger', alone);
// The DRAWN peacock, the one this lesson has always shown. The three made
// peacocks in the library (Tripo, Meshy, Sketchfab) are a trial Manas has not
// chosen from, so none of them goes into a lesson until he does. To switch:
// `const peacock = thing('peacock', 'peacock', alone);` (THINGS.peacock names the Tripo one).
const peacock = {
  id: 'peacock', build: 'peacock', params: { height: 1.35 },
  position: thing('peacock', 'peacock', alone).position,
  arrive: 'pop',
  // How high it stands: its name hangs over this.
  top: 1.35,
};

// The lotus floats in a wide wooden bowl of water on the ground: a lotus is a flower of the water.
const bowl = thing('lotusBowl', 'bowl', alone, { turn: undefined });
const bowlScale = Number(bowl.scale.split(' ')[0]);
const rim = library[THINGS.bowl.model].width * bowlScale;
const water = {
  id: 'lotusWater', build: 'watertop', contact: false, castShadow: false,
  params: { radius: Math.round(rim * 0.43 * 100) / 100, color: '#2f7fb8', opacity: 0.92 },
  position: at(alone.x, THINGS.bowl.tall * 0.8, alone.z),
  arrive: 'pop',
};
const lotus = thing('lotus', 'lotus', { ...alone, y: THINGS.bowl.tall * 0.84 });

// The mango stands on a low stool.
const stool = thing('mangoStool', 'stool', alone, { turn: undefined });
const mango = thing('mango', 'mango', { ...alone, y: THINGS.stool.tall });

// The banyan is a great tree: it stands to the left and well back, and its name hangs in front of its trunk.
const banyan = thing('banyan', 'banyan', plan.banyan, { rotation: '0 40 0' });
const banyanName = label('Banyan', 'banyan', over(plan.banyan.label.x, plan.banyan.label.z, plan.banyan.label.top));

// "Jai Hind!", under the flag.
const jaiHind = title('JaiHind', { words: ['jai', 'hind'], hindi: 'जय हिंद' });

const STEPS = [
  {
    say: { en: 'Hello kids! Our country is India. Every country has its own national symbols.', hi: 'नमस्ते बच्चो! हमारे देश का नाम भारत है। हर देश के अपने राष्ट्रीय प्रतीक होते हैं।' },
    length: LENGTH.hello, show: [...heading],
  },
  {
    say: { en: 'This is our national flag — the Tiranga. It is saffron, white and green, with the Ashoka Chakra in the middle.', hi: 'यह हमारा राष्ट्रीय ध्वज है — तिरंगा। इसमें केसरिया, सफ़ेद और हरा रंग है, और बीच में अशोक चक्र।' },
    length: LENGTH.flag, show: [...flagName],
  },
  {
    say: { en: 'The tiger is our national animal.', hi: 'बाघ हमारा राष्ट्रीय पशु है।' },
    length: LENGTH.thing, show: [...label('Tiger', 'tiger', tiger), tiger],
  },
  {
    say: { en: 'The peacock is our national bird.', hi: 'मोर हमारा राष्ट्रीय पक्षी है।' },
    length: LENGTH.thing, show: [...label('Peacock', 'peacock', peacock), peacock],
  },
  {
    say: { en: 'The lotus is our national flower.', hi: 'कमल हमारा राष्ट्रीय फूल है।' },
    length: LENGTH.thing, show: [...label('Lotus', 'lotus', lotus), bowl, water, lotus],
  },
  {
    say: { en: 'The mango is our national fruit.', hi: 'आम हमारा राष्ट्रीय फल है।' },
    length: LENGTH.thing, show: [...label('Mango', 'mango', mango), stool, mango],
  },
  {
    say: { en: 'And the banyan is our national tree.', hi: 'और बरगद हमारा राष्ट्रीय पेड़ है।' },
    length: LENGTH.thing, show: [...banyanName, banyan],
  },
  {
    say: { en: 'When the national anthem plays, we stand up straight. Jai Hind!', hi: 'जब राष्ट्रगान बजता है, हम सीधे खड़े होते हैं। जय हिंद!' },
    length: LENGTH.anthem, show: [...jaiHind],
  },
];

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

const placed = new Map();
const keep = (list) => { for (const one of list) placed.set(one.id, one); return ids(list); };
for (const each of STEPS) step(each.say, each.length, { show: keep(each.show) });

const objects = strip([...placed.values()]);
const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'paradeground',
  notes:
    'The national symbols, on the ground of a school on the morning of Republic Day. The national flag flies from a tall mast in the middle of the ground the whole lesson: it is the place\'s own (app/stages/paradeground.json). ' +
    '"Hello kids!" first, under the flag; then the flag is named (FLAG, तिरंगा); then one symbol at a time stands on the earth in front of the child with its name over it in solid letters and in Hindi: ' +
    'the tiger (lying down, calm), the peacock, the lotus (floating in a wooden bowl of water), the mango (on a low stool, much larger than life) and the banyan (a great tree to the left); and at the end JAI HIND under the flag. ' +
    'The peacock is the drawn one, as before: the three made peacocks in the library are a trial Manas has not yet chosen from. ' +
    'Every sentence after the greeting is the old one. Words and layout both come from tools/build/symbols.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
