#!/usr/bin/env node
/**
 * Lay the "A and An" lesson out on a plain page with one low stand.
 *
 *   node tools/build/aan.js    writes app/stages/aanmanch.json
 *                              and app/lessons/eng-ukg-a-an.json
 *
 * We say AN before a word that begins with a, e, i, o or u, and A before the
 * others. The lesson was at a book fair: a busy courtyard with the things
 * small on a table, the words on cards high over them, and nothing to show
 * WHY one thing gets "an" and the next gets "a". Here there is one calm green
 * page, one low stand close to the child, and two colours that carry the
 * whole rule: orange for "an" and the five letters it goes with, blue for "a"
 * and all the others. "a" is always on the child's left, "an" on their right.
 *
 *   1  hello     the eight things come up small, in two groups; the two tags
 *                fly in, "a" to the left as the voice says A, "an" to the
 *                right as it says AN
 *   2  the rule  a e i o u wake one by one, big and orange, as they are named,
 *                and the "an" tag flies in over them; they draw aside, a few
 *                other letters come up blue, and the "a" tag flies in
 *   3–10         one thing at a time, big, doing something: an apple drops in
 *                and rocks, a ball bounces in, an egg rolls in and a chick
 *                peeps out, a cat hops in and sits, an umbrella pops open and
 *                spins, a dog trots in, barks and wags, an owl flies down and
 *                looks about, a kite swoops in on its string. Over it its two
 *                words: the little word on a tag that flies in, and its name.
 *                "Apple begins with A": the first letter lights, grows and
 *                takes its colour. "So we say AN": the tag and that letter
 *                beat together, in the one colour.
 *   11 goodbye   the two groups again under their tags; each thing lights and
 *                hops as it is named, its name comes up under its tag, and all
 *                eight hop when the voice says "Well done, kids!"
 *
 * The words, and so the recorded clips, are the ones the lesson had; no step
 * is shorter. The four voices say the same things at different seconds, so
 * every moment that follows the voice is given here for each language (they
 * were measured in the clips) and the page picks the one being spoken.
 *
 * The things are app/src/builders/aanthings.js; the stand, the tags and the
 * words are app/src/builders/aanplay.js. The Hindi, Marathi and Odia voices
 * say the English words ("An apple"), the meaning, and the rule in their own
 * language; a small "a" in those lines would be read as the sound in "apple",
 * so the article is written "A" or "An" in what is SAID. What is SEEN is in
 * small letters throughout. Words are written HERE in English and Hindi
 * (`say`); Marathi and Odia come from raw/translations/. A clip is named
 * after its step: moving a step means recording again from that step on.
 *
 * ## Where things are, and why
 *
 * The child's eye is 1.25 m up. The stand's top is 0.42 m up and a thing
 * stands on it 2.35 m away, so its foot is seen over the teacher's caption
 * bar and a thing 1.1 to 1.4 m tall is a third of the height of the picture.
 * Its two words stand on a line 2.0 m up, the top of the tag 25 degrees over
 * the eye, which is as high as a child looks without tipping their head back.
 * The longest pair, "an umbrella", is 30 degrees to either side.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText } from '../lib/score.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-ukg-a-an';
const STAGE = 'aanmanch';

/** The child: where their eye is. */
const EYE = { y: 1.25, z: 0 };
/** The stand: where its middle is, half its width and depth, and how high its top is. */
const STAND = { z: -2.4, wide: 1.8, deep: 0.72, top: 0.42 };
/** How far off a thing stands, and its words over it: the line they stand on and how tall a capital would be. */
const SPOT = -2.35;
const WORDS = { z: -2.42, line: 2.0, cap: 0.3 };
/** The second tier, for the two steps all eight stand together on: where its middle is, half its width and depth, and how high it is over the stand. */
const TIER = { z: -2.76, wide: 1.5, deep: 0.3, high: 0.45 };
/** How far to either side, and how far up, a child should have to look: degrees. */
const VIEW = { side: 34.5, up: 25.6 };

/** The page, the round of light on it, and the shadow that falls on its floor. */
const PAGE = { color: '#d6efe2', round: '#f2fcf6', shade: '#3f7a66' };
/** Orange for "an" and a, e, i, o, u; blue for "a" and every other letter; and the ink of the rest of a name. */
const WARM = '#f76707';
const COOL = '#1f6fd6';
const INK = '#2d3142';
const HUES = { warm: WARM, cool: COOL, ink: INK };

/** The letter font's spacing, as app/src/builders/aanplay.js sets it. */
const CAP = 0.717, TRACK = 0.035;

const r2 = (n) => Math.round(n * 100) / 100;
const r3 = (n) => Math.round(n * 1000) / 1000;
const deg = (rad) => (rad * 180) / Math.PI;

/* ------------------------------------------------------- what is said -- */

/**
 * The eight things, in the order they are shown. `tall` is how tall each is
 * drawn in its own step, `small` when it stands with the others. `first` is
 * the letter its name begins with, as the voice says it.
 *
 * `beat` is, for each voice, the second it says that letter ("Apple begins
 * with A") and the second it says the little word ("so we say AN").
 */
const THINGS = [
  { kind: 'apple', article: 'an', first: 'A', mean: 'एक सेब', tall: 1.22, small: 0.5, length: 9000, beat: { en: [2.85, 3.95], hi: [2.5, 4.75], mr: [4.15, 6.3], or: [3.5, 5.75] } },
  { kind: 'ball', article: 'a', first: 'B', mean: 'एक गेंद', tall: 1.22, small: 0.5, length: 9000, beat: { en: [2.2, 3.5], hi: [2.95, 5.1], mr: [2.9, 4.95], or: [3.15, 5.6] } },
  { kind: 'egg', article: 'an', first: 'E', mean: 'एक अंडा', tall: 1.22, small: 0.52, length: 9000, beat: { en: [2.6, 4.05], hi: [2.95, 5.65], mr: [3.35, 5.95], or: [3.65, 6.2] } },
  { kind: 'cat', article: 'a', first: 'C', mean: 'एक बिल्ली', tall: 1.32, small: 0.52, length: 9000, beat: { en: [1.95, 3.1], hi: [2.9, 5.05], mr: [2.9, 5.2], or: [3.4, 6.3] } },
  { kind: 'umbrella', article: 'an', first: 'U', mean: 'एक छाता', tall: 1.32, small: 0.62, length: 9500, beat: { en: [3.2, 4.6], hi: [3.9, 6.2], mr: [4.15, 6.6], or: [4.15, 6.4] } },
  { kind: 'dog', article: 'a', first: 'D', mean: 'एक कुत्ता', tall: 1.22, small: 0.6, length: 9000, beat: { en: [2.5, 3.95], hi: [2.55, 4.6], mr: [3.2, 5.75], or: [3.4, 6.15] } },
  { kind: 'owl', article: 'an', first: 'O', mean: 'एक उल्लू', tall: 1.3, small: 0.6, length: 9500, beat: { en: [2.7, 4.65], hi: [3.35, 5.35], mr: [3.3, 6.2], or: [3.7, 6.15] } },
  { kind: 'kite', article: 'a', first: 'K', mean: 'एक पतंग', tall: 1.4, small: 0.66, length: 9000, beat: { en: [2.4, 3.8], hi: [3.05, 5.45], mr: [3.6, 6.2], or: [3.1, 5.5] } },
];
const thingOf = Object.fromEntries(THINGS.map((thing) => [thing.kind, thing]));

const HELLO = {
  length: 11500,
  say: {
    en: 'Hello kids! Before a naming word we say A or AN. Let\'s learn when!',
    hi: 'नमस्ते बच्चो! संज्ञा शब्द से पहले हम A या AN कहते हैं। चलो सीखें, कब!',
  },
  /** The second each voice says "A", "AN", and "let's learn when". */
  a: { en: 3.55, hi: 3.1, mr: 3.05, or: 5.0 },
  an: { en: 4.1, hi: 4.2, mr: 4.0, or: 6.05 },
  when: { en: 4.9, hi: 5.6, mr: 5.65, or: 7.5 },
};

const RULE = {
  length: 11500,
  say: {
    en: 'When a word begins with A, E, I, O or U, we say AN. With the other letters, we say A.',
    hi: 'जब कोई शब्द A, E, I, O या U से शुरू होता है, तो हम AN कहते हैं। बाकी अक्षरों के साथ हम A कहते हैं।',
  },
  /** For each voice: the seconds it names the five letters, "we say AN", "the other letters", and "we say A". */
  times: {
    en: { v: [1.65, 2.25, 2.85, 3.55, 4.0], an: 5.0, other: 5.7, a: 7.3 },
    hi: { v: [1.39, 1.81, 2.33, 2.75, 3.45], an: 5.2, other: 6.85, a: 8.9 },
    mr: { v: [1.62, 1.97, 2.4, 3.07, 4.1], an: 6.4, other: 7.8, a: 9.2 },
    or: { v: [1.98, 2.36, 2.68, 3.27, 4.0], an: 6.05, other: 7.2, a: 8.7 },
  },
  vowels: 'aeiou',
  /** A few of the other letters: the ones the lesson's own things begin with. */
  others: 'bcdk',
};

const BYE = {
  length: 13000,
  say: {
    en: 'A ball, a cat, a dog, a kite. An apple, an egg, an umbrella, an owl. Well done, kids!',
    hi: 'A ball, A cat, A dog, A kite. An apple, An egg, An umbrella, An owl. शाबाश बच्चो!',
  },
  /** The order the voice names them in: the four of "a", then the four of "an". */
  order: ['ball', 'cat', 'dog', 'kite', 'apple', 'egg', 'umbrella', 'owl'],
  /** For each voice: the second it names each, in that order; and the second it says "Well done". */
  named: {
    en: [0.5, 1.1, 1.75, 2.35, 3.4, 4.3, 5.0, 5.8],
    hi: [0.3, 1.3, 2.05, 2.85, 3.65, 4.65, 5.35, 6.55],
    mr: [0.32, 1.17, 2.09, 2.88, 4.37, 5.55, 6.93, 8.07],
    or: [0.32, 1.3, 2.3, 3.3, 4.0, 5.2, 6.3, 7.65],
  },
  cheer: { en: 6.9, hi: 8.0, mr: 9.2, or: 8.95 },
};

/* -------------------------------------------------- measuring the words -- */

const font = await loadFont();
const tables = await loadTables();

const glyphOf = (char) => {
  const glyph = font.glyphs[char];
  if (!glyph) throw new Error(`the letter font has no "${char}"`);
  return glyph;
};
/** How wide a word is, set as type, with a capital `cap` metres tall: as `setWord` in aanplay.js sets it. */
function wordWide(text, cap) {
  const em = cap / CAP;
  return [...text].reduce((sum, c) => sum + (glyphOf(c).advance / font.unitsPerEm + TRACK) * em, 0) - TRACK * em;
}
/** How wide a tag is, and how tall, and how far its top is over the line its word stands on. */
const tagWide = (article, cap) => wordWide(article, cap) + 0.76 * (cap / CAP);
const tagTop = (cap) => 0.8 * (cap / CAP);
/** How wide a row of letters standing apart is. */
function rowWide(text, cap, gap) {
  const em = cap / CAP;
  return [...text].reduce((sum, c) => sum + ((glyphOf(c).box[2] - glyphOf(c).box[0]) / font.unitsPerEm) * em, 0) + gap * (text.length - 1);
}

const report = [];
/** Throw if a thing `across` metres from the middle, or `high` metres up, `z` away, is more than a child should have to turn to. */
function seen(what, across, high, z) {
  const far = EYE.z - z;
  const side = deg(Math.atan2(across, far));
  const up = deg(Math.atan2(high - EYE.y, far));
  if (side > VIEW.side) throw new Error(`${what} reaches ${across.toFixed(2)} m to the side: ${side.toFixed(1)} degrees`);
  if (up > VIEW.up) throw new Error(`${what} reaches ${high.toFixed(2)} m up: ${up.toFixed(1)} degrees over the eye`);
  report.push(`${what}: ${side.toFixed(1)}° to the side, ${up.toFixed(1)}° up`);
}

/* ---------------------------------------------------------------- the page */

const stage = {
  id: STAGE,
  _comment:
    'The page the "A and An" lesson is taught on (tools/build/aan.js): one calm pale green all round, overhead and underfoot, a paler round of light on it, and in front of that one low oval stand close to the child. ' +
    'Each thing comes onto the stand in its turn and does something, with its two words over it; nothing else is here to look at. ' +
    'Written by tools/build/aan.js: change it there and lay the lesson out again; do not edit this file.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.4, _comment: 'Low: it is kept for the shine on the letters and the toys, and a bright sky washes their colour out.' },
  sun: {
    position: '-4.5 9 8',
    color: '#fff6ea',
    intensity: 1.5,
    _comment: 'To the left of the child and behind them: the front of the thing on the stand is in the light, and its shadow falls back across the stand.',
  },
  light: { sky: '#ffffff', ground: '#d2ecdf', intensity: 0.62 },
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
      id: 'manch', build: 'aanstand', contact: false,
      params: { wide: STAND.wide, deep: STAND.deep, high: STAND.top, glow: 3.8, glowAt: '0 1.6 -3.2', glowColor: PAGE.round },
      position: at(0, 0, STAND.z),
    },
  ],
};

/* -------------------------------------------------------------- the lesson */

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];
const ids = (placed) => placed.map((one) => one.id);
const table = (value) => JSON.stringify(value);
const each = (langs, f) => Object.fromEntries(Object.entries(langs).map(([lang, value]) => [lang, f(value, lang)]));

/**
 * All eight, small, in two groups: the four of "a" to the child's left and
 * the four of "an" to their right, two in front on the stand and two behind
 * and above them on the tier. The same on the first step and the last.
 */
const GROUPS = { x: 0.92, front: -2.08, rise: STAND.top + TIER.high };
const PLACES = {
  ball: [-1.27, STAND.top, GROUPS.front], cat: [-0.58, STAND.top, GROUPS.front],
  dog: [-1.22, GROUPS.rise, TIER.z], kite: [-0.5, GROUPS.rise, TIER.z],
  apple: [0.58, STAND.top, GROUPS.front], egg: [1.27, STAND.top, GROUPS.front],
  umbrella: [0.56, GROUPS.rise, TIER.z], owl: [1.27, GROUPS.rise, TIER.z],
};
const LAST = 11;
const tier = {
  id: 'tier', build: 'aantier', contact: false,
  params: { wide: TIER.wide, deep: TIER.deep, high: TIER.high, grows: 1, at: 0.1 },
  position: at(0, STAND.top, TIER.z),
};
const minis = BYE.order.map((kind, slot) => ({
  id: `small${kind[0].toUpperCase()}${kind.slice(1)}`, build: 'aanthing', contact: false,
  params: {
    kind, tall: thingOf[kind].small, mode: 'mini', slot, last: LAST, seed: slot * 1.3 + 0.4,
    // Those on the tier have their names written just over them, and hop low.
    hop: PLACES[kind][1] > STAND.top ? 0.09 : 0.16,
    named: table(each(BYE.named, (times) => times[slot])),
    cheer: table(BYE.cheer),
  },
  position: at(...PLACES[kind]),
}));
objects.push(tier, ...minis);
/** The tallest of the eight as they stand together: nothing written may come lower than this. */
const heads = Math.max(...BYE.order.map((kind) => PLACES[kind][1] + thingOf[kind].small));

// 1. "Hello kids! Before a naming word we say A or AN. Let's learn when!"
{
  const cap = 0.4;
  const mid = 2.0;                          // the middle of each tag's card
  if (mid - 0.525 * (cap / CAP) < heads + 0.06) throw new Error('the two tags of the first step hang into the things under them');
  const tags = [
    {
      id: 'tagA', build: 'aantag', contact: false,
      params: { article: 'a', cap, color: COOL, from: -1, said: table(HELLO.a), again: table(HELLO.when) },
      position: at(-GROUPS.x, mid, WORDS.z),
    },
    {
      id: 'tagAn', build: 'aantag', contact: false,
      params: { article: 'an', cap, color: WARM, from: 1, said: table(HELLO.an), again: table(each(HELLO.when, (t) => r2(t + 0.25))) },
      position: at(GROUPS.x, mid, WORDS.z),
    },
  ];
  seen('hello, the "an" tag', GROUPS.x + tagWide('an', cap) / 2, mid + 0.525 * (cap / CAP), WORDS.z);
  objects.push(...tags);
  step(HELLO.say, HELLO.length, { show: ids([tier, ...minis, ...tags]) });
}

// 2. "When a word begins with A, E, I, O or U, we say AN. With the other letters, we say A."
{
  const big = { cap: 0.74, gap: 0.2, base: 0.25, tagUp: 1.24 };
  const side = { small: 0.5, aside: 0.86, base2: 0.5, tagUp2: 0.76 };
  const tagCap = 0.36;
  const rule = {
    id: 'rule', build: 'aanrule', contact: false,
    params: {
      vowels: RULE.vowels, others: RULE.others, ...big, ...side, tagCap, ...HUES, pale: '#a9c4b8',
      times: table(RULE.times), until: r2(RULE.length / 1000 - 1.5),
    },
    position: at(0, STAND.top, STAND.z),
  };
  seen('the rule, five letters in a row', rowWide(RULE.vowels, big.cap, big.gap) / 2, STAND.top + big.base + big.tagUp + 0.525 * (tagCap / CAP), STAND.z);
  seen('the rule, side by side', side.aside + (rowWide(RULE.vowels, big.cap, big.gap) * side.small) / 2, STAND.top + side.base2 + side.tagUp2 + 0.525 * (tagCap / CAP), STAND.z);
  objects.push(rule);
  step(RULE.say, RULE.length, { show: [rule.id] });
}

// 3–10. "An apple. Apple begins with A, so we say AN."
for (const [n, thing] of THINGS.entries()) {
  const { kind, article, first, mean, tall } = thing;
  const An = article === 'an' ? 'An' : 'A';
  const Name = kind[0].toUpperCase() + kind.slice(1);
  const say = {
    en: `${An} ${kind}. ${Name} begins with ${first}, so we say ${article.toUpperCase()}.`,
    hi: `${An} ${kind} — ${mean}। ${Name}, ${first} से शुरू होता है, इसलिए हम ${article.toUpperCase()} कहते हैं।`,
  };
  const seconds = thing.length / 1000;

  const wide = tagWide(article, WORDS.cap) + 0.26 * (WORDS.cap / CAP) + wordWide(kind, WORDS.cap);
  seen(`"${article} ${kind}"`, wide / 2, WORDS.line + tagTop(WORDS.cap), WORDS.z);
  // A tail (the p of "apple") hangs under the line: the thing must stand clear of it.
  const tail = Math.max(0, ...[...kind].map((c) => -glyphOf(c).box[1] / font.unitsPerEm)) * (WORDS.cap / CAP);
  if (STAND.top + tall > WORDS.line - tail - 0.03) throw new Error(`the ${kind} is ${tall} m tall: it reaches into its own words`);

  const shown = [
    {
      // The thing itself. Its second turn begins a second after the voice has said its little word.
      id: kind, build: 'aanthing', contact: false,
      params: { kind, tall, mode: 'act', at: 0.3, seed: n * 0.9 + 0.2, encore: table(each(thing.beat, ([, tag]) => r2(Math.min(tag + 1.0, seconds - 2.0)))) },
      position: at(0, STAND.top, SPOT),
    },
    {
      id: `${kind}Words`, build: 'aanlabel', contact: false,
      params: { article, word: kind, cap: WORDS.cap, ...HUES, nameAt: 1.15, times: table(thing.beat), until: r2(seconds - 1.5) },
      position: at(0, WORDS.line, WORDS.z),
    },
    {
      // What it is called in Hindi, on a small card at the front of the stand, to the child's right: clear of the thing's feet.
      id: `${kind}Hindi`, build: 'glyph', contact: false, castShadow: false,
      params: { char: mean, height: 0.19, card: '#ffdf6b', ink: '#3a2a12' },
      position: at(1.1, STAND.top, -1.98),
      arrive: 'pop',
    },
  ];
  objects.push(...shown);
  step(say, thing.length, { show: ids(shown) });
}

// 11. "A ball, a cat, a dog, a kite. An apple, an egg, an umbrella, an owl. Well done, kids!"
{
  const cap = 0.2, tagCap = 0.32;
  const line = r3(heads + 0.24 * (cap / CAP) + 0.06);         // clear of the tallest head by the depth of a tail ("egg", "apple")
  const tagUp = r3((0.76 + 0.1) * (cap / CAP) + 0.525 * (tagCap / CAP));
  const roll = (article, x, from) => ({
    id: article === 'an' ? 'rollAn' : 'rollA', build: 'aanroll', contact: false,
    params: {
      article, words: BYE.order.slice(from, from + 4).join(','), cap, tagCap, tagUp, ...HUES,
      times: table(each(BYE.named, (times) => times.slice(from, from + 4))), cheer: table(BYE.cheer),
    },
    position: at(x, line, WORDS.z),
  });
  const rolls = [roll('a', -GROUPS.x, 0), roll('an', GROUPS.x, 4)];
  seen('goodbye, "umbrella" under its tag', GROUPS.x + wordWide('umbrella', cap) / 2, line + tagUp + 0.525 * (tagCap / CAP), WORDS.z);
  objects.push(...rolls);
  step(BYE.say, BYE.length, { show: ids([tier, ...minis, ...rolls]) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  ...(old?.next ? { next: old.next } : {}),
  notes:
    '"A and An" on a plain pale green page with one low oval stand close to the child (app/stages/aanmanch.json). Two colours carry the rule: orange for "an" and a, e, i, o, u; blue for "a" and every other letter. "a" is always on the left, "an" on the right. ' +
    '"Hello kids!": the eight things come up small in two groups, and the two tags fly in as the voice says A and AN. ' +
    'The rule once: a e i o u wake one by one, big and orange, as they are named, and the "an" tag flies in over them; they draw aside, b c d k come up blue, and the "a" tag flies in. ' +
    'Then eight things taking turns, each big and doing something: an apple drops in and rocks, a ball bounces in, an egg rolls in and a chick peeps out, a cat hops in and sits, an umbrella pops open and spins, a dog trots in, barks and wags, an owl flies down and looks about, a kite swoops in on its string. ' +
    'Over each its two words in small letters: the little word on a tag that flies in, and the name. "Apple begins with A": the first letter lights, grows and takes its colour. "So we say AN": the tag and that letter beat together. Its Hindi is on a small yellow card at the front of the stand. ' +
    'Last, the two groups again under their tags: each thing lights and hops as it is named, its name comes up under its tag, and all eight hop at "Well done, kids!". Nothing is ringed. ' +
    'Every moment follows the voice, and the four voices differ, so the seconds are given for each language in tools/build/aan.js. The things are app/src/builders/aanthings.js; the stand, tags and words are app/src/builders/aanplay.js. Change words, timing and layout in tools/build/aan.js.',
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(lessonFile(LESSON), lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: the page`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps (${steps.map((one) => one.duration / 1000).join(', ')} s)`);
for (const one of report) console.log(`  ${one}`);
