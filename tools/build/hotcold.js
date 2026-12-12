#!/usr/bin/env node
/**
 * Lay the "hot and cold" lesson out in the courtyard of a house.
 *
 *   node tools/build/hotcold.js     rewrites app/lessons/eng-lkg-hot-cold.json
 *
 * One of the LKG opposites (see tools/build/fullempty.js, which was the
 * first). "Hello kids!", then ONE cup of tea alone with the word HOT over it,
 * then ONE ice cream alone with the word COLD, then the two side by side;
 * then a pot off the stove and an ice lolly the same way.
 *
 * Hot and cold cannot be seen in a model: a cup of tea is the same model hot
 * or cold. What a child sees is what the heat and the cold DO. So white steam
 * rises from the tea and the pot, and pale blue mist rolls down off the ice
 * cream and the lolly (app/src/builders/vapour.js). HOT is written in red and
 * COLD in blue, the colours a tap is marked with.
 *
 * The place is the courtyard of the festivals lesson
 * (app/stages/festivalyard.json), and the things stand on a chowki, the low
 * wooden seat a house brings out into its yard: tea is drunk there.
 *
 * The sentences that name the things are the lesson's old ones, word for
 * word, so they keep their recorded voice. The words are written HERE, in
 * English and Hindi (`say`); Marathi and Odia come from raw/translations/.
 * A clip is named after its step (eng-lkg-hot-cold-s03.mp3).
 */

import fs from 'node:fs/promises';

import { yardPlan } from '../../app/src/builders/festival-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { sameSize, vapour, write } from '../lib/opposites.js';
import { LIBRARY_FILE, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-lkg-hot-cold';
const yard = yardPlan();

/**
 * How words hang over the chowki, in the shape the lawn's plan has
 * (app/src/builders/size-plan.js). `even` is a word over one thing alone;
 * `pair` is the same word smaller, for two things side by side on the chowki.
 */
const plan = {
  word: {
    even: { letters: 0.68, card: 0.5, gap: 0.3, lift: 0.14, widest: 3, back: 0.2 },
    pair: { letters: 0.5, card: 0.42, gap: 0.26, lift: 0.12, widest: 1.3, back: 0.2 },
  },
  title: { y: 3.75, z: -5.2, gap: 0.5, widest: 5.6, letters: {}, card: { y: 3.02, height: 0.5 } },
};

/** Red for hot and blue for cold, as a tap is marked. */
const COLOUR = { hot: '#d42a20', cold: '#1976d2' };

const WORDS = {
  hot: { word: 'HOT', hindi: 'गरम', color: COLOUR.hot, style: 'even' },
  cold: { word: 'COLD', hindi: 'ठंडा', color: COLOUR.cold, style: 'even' },
};
WORDS.hotPair = { ...WORDS.hot, style: 'pair' };
WORDS.coldPair = { ...WORDS.cold, style: 'pair' };

/** The title over the courtyard at the start and the end. */
const TITLE = { words: ['hot', 'cold'], hindi: 'गरम और ठंडा' };

/**
 * The things, and how tall each stands on the chowki, in metres: about ten
 * times life size, or a cup could not be seen from a school bench. `mouth` is
 * how wide the top of it is at that size, which is how wide its steam or its
 * mist starts.
 */
const THINGS = {
  tea: { model: 'realteacup', tall: 0.7, mouth: 0.7 },
  teaSmall: { model: 'realteacup', tall: 0.52, mouth: 0.52 },
  icecream: { model: 'realicecream', tall: 1.5, mouth: 0.46 },
  icecreamSmall: { model: 'realicecream', tall: 1.2, mouth: 0.38 },
  pot: { model: 'realpot', tall: 0.58, mouth: 0.8 },
  lolly: { model: 'realpopsicle', tall: 1.5, mouth: 0.46 },
};

/** Steam: white, rising a metre or so and thinning out. */
const STEAM = { height: 0.95, size: 0.36, puffs: 12, life: 3.4, opacity: 0.85 };
/** Cold mist: pale blue, starting near the top of the frozen thing and rolling down round it. */
const MIST = { sink: true, color: '#9fd6ff', height: 1.1, size: 0.5, puffs: 18, life: 4.6, opacity: 1 };

/** Where things stand on the chowki: metres right of its middle. One alone is in the middle. */
const SPOT = { alone: 0, left: -0.78, right: 0.8 };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, one: 7000, both: 7500, bye: 9500 };

/** As for festivals: the checker counts everything placed at once and twice over, and a courtyard is known by its things. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 12,
  why:
    'The checker counts everything the lesson places at once, and twice over because the courtyard has sun shadows; a step shows two things at most. ' +
    'The courtyard itself is seven models (wall, house, door, garland, two trees, a pot) where a place is allowed four, as it is for the festivals lesson, and the chowki, the cup, the ice cream, the pot and the lolly make twelve.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
sameSize(font, plan, WORDS, TITLE);
const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: THINGS });

/**
 * The chowki's own model is a small stool; it is stretched to the size the
 * plan gives it (as tools/build/festivals.js does), and wider than that, so
 * that a cup and an ice cream can stand on it well apart, each under its word.
 */
const WIDE = 2.5;
const stool = library.realchowki;
const CHOWKI = {
  id: 'chowki', model: 'realchowki',
  position: at(yard.stand.x, 0, yard.stand.z),
  scale: at(WIDE / stool.width, yard.stand.top / stool.height, yard.stand.deep / stool.depth),
};

/** A thing standing on the chowki, `right` metres from its middle. */
const onChowki = (id, name, right) => thing(id, name, { x: yard.stand.x + right, y: yard.stand.top, z: yard.stand.z + 0.1 });

/**
 * A hot thing: it, and steam going up from its top. Its word hangs over the
 * steam and not in it (`top` is where a word is hung from), or the steam
 * would drift across the letters.
 */
function hot(id, name, right) {
  const it = onChowki(id, name, right);
  const steam = vapour(`${id}Steam`, it, THINGS[name].mouth, { ...STEAM, seed: id.length });
  return [{ ...it, top: it.top + STEAM.height * 0.85 }, steam];
}

/** A cold thing: it, and mist rolling down from near its top, just behind it so that the thing itself stays clear. */
function cold(id, name, right) {
  const it = onChowki(id, name, right);
  const tall = THINGS[name].tall;
  return [it, vapour(`${id}Mist`, it, THINGS[name].mouth, { ...MIST, lift: -tall * 0.15, forward: -0.16, seed: id.length })];
}

// Everything the lesson places.
const heading = title('Title', TITLE);

const tea = hot('tea', 'tea', SPOT.alone);
const icecream = cold('icecream', 'icecream', SPOT.alone);
const teaToo = hot('teaToo', 'teaSmall', SPOT.left);
const icecreamToo = cold('icecreamToo', 'icecreamSmall', SPOT.right);
const pot = hot('pot', 'pot', SPOT.alone);
const lolly = cold('lolly', 'lolly', SPOT.alone);

const teaWord = label('Tea', 'hot', tea[0]);
// An ice cream is feminine in Hindi, and so is a kulfi: "ठंडी".
const icecreamWord = label('Icecream', 'cold', icecream[0], 'ठंडी');
// Side by side, the two words hang level: over the taller of the steam and the ice cream.
const level = Math.max(teaToo[0].top, icecreamToo[0].top);
const teaTooWord = label('TeaToo', 'hotPair', { ...teaToo[0], top: level });
const icecreamTooWord = label('IcecreamToo', 'coldPair', { ...icecreamToo[0], top: level }, 'ठंडी');
const potWord = label('Pot', 'hot', pot[0]);
const lollyWord = label('Lolly', 'cold', lolly[0], 'ठंडी');

const placed = [
  CHOWKI, ...heading,
  ...tea, ...teaWord, ...icecream, ...icecreamWord,
  ...teaToo, ...teaTooWord, ...icecreamToo, ...icecreamTooWord,
  ...pot, ...potWord, ...lolly, ...lollyWord,
];
const objects = strip(placed);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);
const show = (...groups) => ({ show: ['chowki', ...ids(groups.flat())] });

// "Hello kids!": the title, and a hot cup of tea beside a cold ice cream.
step({ en: 'Hello kids! Today we will learn hot and cold.', hi: 'नमस्ते बच्चो! आज हम गरम और ठंडा सीखेंगे।' }, LENGTH.hello, show(heading, teaToo, icecreamToo));

// One hot thing: steam rises from it.
step({ en: 'Tea is hot. Careful!', hi: 'चाय गरम है। ध्यान से!' }, LENGTH.one, show(tea, teaWord));

// One cold thing: mist rolls off it.
step({ en: 'Ice cream is cold.', hi: 'आइसक्रीम ठंडी है।' }, LENGTH.one, show(icecream, icecreamWord));

// The two side by side, each under its word.
step({ en: 'The tea is hot. The ice cream is cold.', hi: 'चाय गरम है। आइसक्रीम ठंडी है।' }, LENGTH.both, show(teaToo, teaTooWord, icecreamToo, icecreamTooWord));

// Another hot thing…
step({ en: 'A pot off the stove is hot.', hi: 'चूल्हे से उतरा बर्तन गरम है।' }, LENGTH.one, show(pot, potWord));

// …and another cold one.
step({ en: 'An ice lolly is cold.', hi: 'बर्फ़ की कुल्फ़ी ठंडी है।' }, LENGTH.one, show(lolly, lollyWord));

// The end: the title again, and the one thing a child must remember about hot things.
step(
  {
    en: 'Hot, and cold. Remember, never touch a hot thing. Ask a grown-up.',
    hi: 'गरम, और ठंडा। याद रखो, गरम चीज़ को कभी मत छुओ। बड़ों से कहो।',
  },
  LENGTH.bye, show(heading, teaToo, icecreamToo),
);

await write(file, {
  id: old.id,
  template: 'identify',
  stage: 'festivalyard',
  // The LKG opposites run on, one lesson into the next.
  next: 'math-lkg-wet-dry',
  notes:
    'Hot and cold in the courtyard of a house, on a chowki. "Hello kids!" first, under the two words, with a cup of tea and an ice cream. ' +
    'Then tea alone (HOT, with steam rising from it) and an ice cream alone (COLD, with pale mist rolling down off it), and the two side by side; then a pot off the stove and an ice lolly the same way. ' +
    'The steam and the mist are what make hot and cold something a child can see. HOT is always red and COLD always blue. ' +
    'Everything is about ten times life size, or it could not be seen. The sentences that name the things are the old ones, word for word. ' +
    'Words and layout both come from tools/build/hotcold.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
});
