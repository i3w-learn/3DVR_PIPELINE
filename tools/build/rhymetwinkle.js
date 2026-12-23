#!/usr/bin/env node
/**
 * Lay out the rhyme "Twinkle Twinkle Little Star" as a little play in a plain
 * night sky, and write its place.
 *
 *   node tools/build/rhymetwinkle.js
 *     writes app/stages/taragagan.json and app/lessons/eng-nur-rhyme-twinkle.json
 *
 * The place (app/stages/taragagan.json): one deep night blue all round,
 * overhead and underfoot (app/src/builders/studio.js), and nothing in it. It
 * was a village roof at night, a ride up through the clouds and a rolling sea
 * of cloud, with a big moon with a face over the words: the star was a quarter
 * of the picture and nobody on the screen was looking at it.
 *
 * The play (`taranatak`, app/src/builders/taranatak.js): a child in pyjamas on
 * one soft white cloud, on the left, and one little star on the right, big and
 * golden with a kind face. A step is a line of the rhyme, and the line is
 * ACTED as it is sung:
 *
 *   1 hello     the child floats in and waves; the small stars come out one by
 *               one; the star peeps from behind the title, winks, and comes out
 *   2 STAR      it flares on each "twinkle", and bows at "little star"
 *   3 WONDER    the child's hand goes to the chin, a thought cloud rises with a
 *               tiny star in it, and the star tilts its head and smiles back
 *   4 WORLD     a small round world slides in low and the star climbs high over it
 *   5 DIAMOND   the star turns this way and that, a cut diamond comes out of it at the word,
 *               and they shine side by side
 *   6           lines 1 and 2 again, a little bigger
 *   7           the whole song, each line's picture as it is sung, the line
 *               written up with its key word in gold; then a dance
 *   8 GOOD NIGHT  a yawn, a blanket, a kiss from the star, a new moon
 *
 * THE LINES ARE SUNG, NOT SPOKEN: a real sung recording with its own music,
 * cut into the clips by tools/build/twinkleclips.py. That tool measures when
 * each word is sung and writes it to tools/build/twinkle-times.json; this tool
 * reads that file, and every act goes by it (and so does the star's mouth). The
 * song is at the same seconds in all four languages (in hi, mr and or the
 * meaning is spoken after it), so one set of times fits them all. The lesson
 * has no music of its own: it would play over the recording's.
 *
 * Other rhymes were copied from the pattern this file once held; the pattern
 * itself is described in tools/lib/rhyme.js.
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come from
 * raw/translations/. A clip is named after its step, so adding or moving a step
 * means recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { rhymeLength, rhymeSay } from '../lib/rhyme.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-nur-rhyme-twinkle';
const STAGE = 'taragagan';
/** The page: a deep night blue that the white cloud and the gold star stand clear of; and the shade it goes to at "good night". */
const NIGHT = '#1f2f86', LATE = '#17225f';

const LINE = {
  one: 'Twinkle, twinkle, little star,',
  two: 'How I wonder what you are!',
  three: 'Up above the world so high,',
  four: 'Like a diamond in the sky.',
};
const LINES = [LINE.one, LINE.two, LINE.three, LINE.four];
/** Which act plays each line. */
const ACTS = ['twinkle', 'wonder', 'high', 'diamond'];

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
/** How long step `n` (1 is the first) runs, in seconds: the lesson file keeps the lengths (they are set to the clips). */
const lengthOf = (n) => (old?.steps?.[n - 1]?.duration ?? 10000) / 1000;
const r2 = (n) => Math.round(n * 100) / 100;

/* ------------------------------------------------------------------ the song */

/** When each word is sung: { s02: { songEnds, words: [[word, from, to], …] }, … }, in seconds from the start of the step. */
const TIMES = JSON.parse(await fs.readFile(new URL('./twinkle-times.json', import.meta.url), 'utf8'));
const WORDS_IN = LINES.map((line) => line.split(/\s+/).length);
/** Words sung on two notes: the mouth opens twice, half the word each. */
const TWO_NOTES = new Set(['twinkle', 'little', 'wonder', 'above', 'diamond']);
/** Little words: the mouth opens less. */
const SMALL = new Set(['a', 'i', 'the', 'in', 'so', 'you']);

/**
 * The song of one clip. `order` is which lines it sings, in turn (0 is the
 * first line of the rhyme). Gives the notes for the star's mouth, and each
 * line with the moments its act goes by. Anything the file lists after those
 * lines (the recording's last echoes) is left out.
 */
function song(clip, order) {
  const timed = TIMES[clip];
  const need = order.reduce((sum, n) => sum + WORDS_IN[n], 0);
  if (!timed || timed.words.length < need) throw new Error(`twinkle-times.json: ${clip} needs ${need} sung words, has ${timed?.words.length ?? 0}`);
  const notes = [], lines = [];
  let next = 0;
  for (const n of order) {
    const words = timed.words.slice(next, next + WORDS_IN[n]);
    next += WORDS_IN[n];
    words.forEach(([word, from, to], k) => {
      const plain = word.toLowerCase().replace(/[^a-z]/g, '');
      if (TWO_NOTES.has(plain)) notes.push([from, r2((from + to) / 2), 0.85], [r2((from + to) / 2), to, 0.7]);
      else notes.push([from, to, k === words.length - 1 ? 1 : SMALL.has(plain) ? 0.6 : 0.85]);
    });
    const span = (first, last = first) => [words[first][1], words[last][2]];
    // twinkle, twinkle, "little star" · how, wonder, "what you are" · up, high · like, diamond, sky
    const moments = [[[0], [1], [2, 3]], [[0], [2], [3, 5]], [[0], [5]], [[0], [2], [5]]][n];
    lines.push({
      act: ACTS[n], from: words[0][1], to: words.at(-1)[2],
      words: moments.map((m) => span(...m)),
    });
  }
  return { notes, lines };
}

/** The acts of a song, each lasting until the next begins, the last until `end`. */
const played = (lines, end, more = {}) => lines.map((line, i) => ({ ...line, to: r2(lines[i + 1]?.from ?? end), ...more }));

/* ----------------------------------------------------------------- the names */

/**
 * The solid name over the child's head and its Hindi card under it: one place
 * and one letter height for them all. Two words go one over the other. The
 * child is on the left of the picture and the star on the right, so the name
 * is on clear sky beside the star, and over nobody's face.
 */
const NAME = { x: -1.3, z: -2.8, foot: 1.7, card: 0.31, gap: 0.08, row: 0.41 };
const INK = '#ffc21a', SIDE = '#b9780a', CARD = '#fff3cf';
const font = await loadFont();
/** As tall as lets the longest of them be 1.95 m wide. */
const LETTERS = Math.min(...['TWINKLE', 'DIAMOND', 'WONDER'].map((w) => letterHeight(font, w, 0.32, 1.95)));

/** Unseen until second `t`, then it pops up; gone again at `until`. */
const popAt = (spot, t, until) => ({
  exact: true,
  path: [
    { t: 0, at: spot, size: 0.001 },
    { t: Math.max(0.05, t), at: spot, size: 0.001 },
    { t: t + 0.22, at: spot, size: 1.1 },
    { t: t + 0.4, at: spot, size: 1, stop: true },
    ...(until ? [{ t: until - 0.25, at: spot, size: 1, stop: true }, { t: until, at: spot, size: 0.001, stop: true }] : []),
  ],
});
function named(key, rows, hindi, comes = 0.3, goes) {
  const y = NAME.foot + NAME.card + NAME.gap;
  const spot = (h) => [NAME.x, r2(h), NAME.z];
  return [
    ...rows.map((char, i) => {
      const h = y + (rows.length - 1 - i) * NAME.row;
      return {
        id: `word${key}${rows.length > 1 ? 'AB'[i] : ''}`, build: 'letter3d', contact: false, castShadow: false,
        params: { char, height: LETTERS, depth: r2(LETTERS * 0.2), drop: 0, color: INK, side: SIDE, float: false, shadow: false, spacing: SPACING },
        position: at(...spot(h)),
        perform: popAt(spot(h), comes + i * 0.25, goes),
      };
    }),
    {
      id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
      // A space at each end: the card is drawn on a picture as wide as its letters are many, and the tail of चूँ ran off its edge.
      params: { char: ` ${hindi} `, height: NAME.card, card: CARD },
      position: at(...spot(NAME.foot)),
      perform: popAt(spot(NAME.foot), comes + rows.length * 0.25, goes),
    },
  ];
}

/* ----------------------------------------------------------------- the steps */

const again = song('s06', [0, 1]);
const whole = song('s07', [0, 1, 2, 3, 0, 1]);
const SONG_FROM = whole.lines[0].from, SONG_TO = whole.lines.at(-1).to;
/** One line a step: the song of clip `n`, its one act to the end of the step. */
const oneLine = (n, line) => { const s = song(`s0${n}`, [line]); return { notes: s.notes, play: played(s.lines, lengthOf(n)) }; };
const joined = `${LINE.one} ${LINE.two.replace(/^How/, 'how')}`;

const STEPS = [
  {
    say: { en: 'Hello kids! Let\'s say a rhyme: Twinkle Twinkle Little Star.', hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: Twinkle Twinkle Little Star.' },
    // The name of the rhyme is said from second 4.4 (en) to 6.4 (or): the star comes out as it begins.
    play: [{ act: 'hello', from: 0, to: lengthOf(1), words: [[5.6, 7]] }],
    names: named('Title', ['TWINKLE', 'TWINKLE'], 'टिमटिम तारा', 1.4),
  },
  { say: rhymeSay(LINE.one, 'चमको चमको, छोटे तारे!'), ...oneLine(2, 0), names: named('Star', ['STAR'], 'तारा') },
  { say: rhymeSay(LINE.two, 'सोचूँ मैं, तुम क्या हो प्यारे!'), ...oneLine(3, 1), names: named('Wonder', ['WONDER'], 'सोचूँ') },
  { say: rhymeSay(LINE.three, 'दुनिया से ऊपर, इतने ऊँचे,'), ...oneLine(4, 2), names: named('World', ['WORLD'], 'दुनिया') },
  { say: rhymeSay(LINE.four, 'आसमान में हीरे जैसे।'), ...oneLine(5, 3), names: named('Diamond', ['DIAMOND'], 'हीरा') },
  {
    say: { en: joined, hi: `${joined} — चमको चमको छोटे तारे, सोचूँ मैं, तुम क्या हो प्यारे!` },
    notes: again.notes, play: played(again.lines, lengthOf(6), { big: true, sway: true }),
    names: [
      ...named('StarAgain', ['STAR'], 'तारा', 0.3, again.lines[1].from - 0.05),
      ...named('WonderAgain', ['WONDER'], 'सोचूँ', again.lines[1].from),
    ],
  },
  {
    say: {
      en: `Now let's say it all together! ${joined} ${LINE.three} ${LINE.four.replace(/^Like/, 'like')}`,
      hi: `अब सब मिलकर बोलो! ${joined} ${LINE.three} ${LINE.four.replace(/^Like/, 'like')}`,
    },
    together: true,
    notes: whole.notes,
    play: [
      { act: 'ready', from: 0, to: SONG_FROM - 0.3, written: 'title', sway: true },
      ...played(whole.lines, SONG_TO + 0.4, { big: true, sway: true }).map((a) => ({ ...a, written: a.act })),
      { act: 'cheer', from: SONG_TO + 0.4, to: lengthOf(7), written: 'title', sway: true, big: true },
    ],
    names: [],
  },
  {
    say: { en: 'Well done, kids! Good night, little star!', hi: 'शाबाश बच्चो! शुभ रात्रि, छोटे तारे!' },
    // "Good night" is said from second 2.2 (hi) to 2.5 (mr).
    play: [{ act: 'night', from: 0, to: lengthOf(8), words: [[2.4, 5]] }],
    names: named('Bye', ['GOOD', 'NIGHT'], 'शुभ रात्रि', 2.2),
  },
];

/* ----------------------------------------------------------------- the place */

const stage = {
  id: STAGE,
  _comment:
    'The night sky the rhyme "Twinkle Twinkle Little Star" is played in: one deep blue all round, overhead and underfoot, and nothing in it. The lesson floats a white cloud with a child on it in front of us, small stars, and one big golden star ' +
    '(app/src/builders/taranatak.js). Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/rhymetwinkle.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.3, _comment: 'Low: it is kept for a little shine on the round faces and the solid letters.' },
  sun: { position: '-2.5 5 7', color: '#fff0dc', intensity: 1.1, _comment: 'Soft and warm, from in front and above, a little to the left: a dark page, but every face is in the light.' },
  light: { sky: '#dfe6ff', ground: '#8f9be0', intensity: 0.6 },
  shadows: true,
  shadow: { extent: 4, mapSize: 2048, centre: '-1 0.6 -2.4', contact: 0, _comment: 'For the child\'s own shadow on the cloud.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: NIGHT, shade: '#0c1440', strength: 0, floor: 0.1 } },
  ],
};

const tables = await loadTables();
const { steps, add: step } = stepsFor(LESSON, tables, old);

const play = {
  id: 'twinklePlay', build: 'taranatak', contact: false,
  params: {
    parts: JSON.stringify(STEPS.map((s) => s.play)),
    notes: JSON.stringify(Object.fromEntries(STEPS.flatMap((s, i) => (s.notes ? [[i + 1, s.notes]] : [])))),
    night: NIGHT, late: LATE,
  },
  position: '0 0 0',
};
const objects = [play, ...STEPS.flatMap((s) => s.names)];
for (const s of STEPS) step(s.say, rhymeLength(s.say.en, s.together ? 2500 : 1200), { show: [play.id, ...s.names.map((o) => o.id)] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The rhyme "Twinkle Twinkle Little Star", a line a step, as a little play in a plain night-blue sky (app/stages/taragagan.json, app/src/builders/taranatak.js): a child in pyjamas floats on one white cloud, and one plump golden star with a kind face sings to the child. ' +
    'The child floats in and waves, and the star peeps from behind the title and winks; it flares on each "twinkle" and bows at "little star" (STAR); the child wonders, a hand to the chin, a thought cloud with a tiny star in it (WONDER); ' +
    'a small round world slides in low and the star climbs high over it (WORLD); the star turns this way and that and a cut diamond comes out of it, and they shine side by side (DIAMOND); lines 1 and 2 again; the whole song, each line written up with its key word in gold and its picture played as it is sung; ' +
    'and the child yawns, lies down under a blanket, the star blows a kiss, and a new moon slides in (GOOD NIGHT). ' +
    'The lines are a real sung recording with its own music, cut into the clips by tools/build/twinkleclips.py, which also writes when each word is sung (tools/build/twinkle-times.json): every act, and the star\'s mouth, go by that file. ' +
    'So the lesson has no music of its own. In Hindi, Marathi and Odia the meaning is spoken after the sung line. ' +
    'Words, layout and times come from tools/build/rhymetwinkle.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); letters ${LETTERS} m; app/stages/${STAGE}.json`);
