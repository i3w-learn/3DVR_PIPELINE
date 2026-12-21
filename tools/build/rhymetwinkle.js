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
 * (`skytime`, held at night), with a big sleepy moon, low moonlit clouds and
 * small gold stars that glow in time with the song (`starnight`).
 *
 * THE STAR SINGS THE RHYME TO THE CHILDREN. It is a character (`twinklestar`,
 * app/src/builders/rhymestar.js): plump, glowing gold, with big shiny eyes
 * that blink, a smile and rosy cheeks. It flies in from far off with a trail
 * of sparkles and waves hello; sings "twinkle, twinkle, little star" big and
 * close, flaring on every note; comes closer and tilts its head ("how I
 * wonder what you are"); rises high over a little turning Earth ("up above
 * the world so high"); spins round and is a sparkling diamond with the same
 * face ("like a diamond in the sky"); sings the first two lines again while
 * the whole sky twinkles; sings the whole rhyme with each line's picture
 * coming back in turn; then yawns, shuts its eyes and drifts off to sleep.
 *
 * THE LINES ARE SUNG, NOT SPOKEN: a real sung recording with its own music,
 * cut into the clips by tools/build/twinkleclips.py. That tool measures when
 * each word is sung and writes it to tools/build/twinkle-times.json; this
 * tool reads that file and turns it into the star's mouth (see `song`
 * below). So to move the mouth, change the times THERE (or cut the clips
 * again); everything else the star does and when is in STEPS below, in
 * seconds from the start of the step. The lesson has no music of its own: it
 * would play over the recording's.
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

/**
 * Where the star is, as [x, y, z, metres across]. It fills the clear sky over
 * the words: big, a little left of the middle (the moon is on the right), never
 * behind the words and never over them.
 *   FAR    far off, high on the left: where it comes from, across the sky, so that its trail shows.
 *   ASLEEP where it has drifted to, asleep, when the lesson ends: up and away, still plain to see.
 *   SING   where it sings: about a fifth of the height of the view.
 *   NEAR   closer still, for "how I wonder what you are": about a quarter.
 *   HIGH   high over the little world, on the left.
 */
const FAR = [-7, 9.5, -17, 0.9];
const ASLEEP = [0.3, 7.4, -10.5, 1.6];
const SING = [-0.45, 4.22, -5.0, 2.0];
const NEAR = [-0.45, 3.95, -4.3, 1.85];
const WORLD = { x: -2.9, y: 2.75, z: -6.0, radius: 0.55 };
const HIGH = [-2.45, 4.8, -5.6, 1.9];
/** The star's halo is drawn behind this z, which is behind the words: it never washes over them. */
const BEHIND_WORDS = -5.8;

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
/** How long step `n` (1 is the first) runs, in seconds: the lesson file keeps the lengths (they are set to the clips). */
const lengthOf = (n) => (old?.steps?.[n - 1]?.duration ?? 10000) / 1000;

/* ------------------------------------------------------------------ the song */

/**
 * When each word is sung, measured from the recording by
 * tools/build/twinkleclips.py: { s02: { songEnds, words: [[word, from, to], …] }, … },
 * in seconds from the start of that step's clip, which is the start of the step.
 */
const TIMES = JSON.parse(await fs.readFile(new URL('./twinkle-times.json', import.meta.url), 'utf8'));
const LINES = [LINE.one, LINE.two, LINE.three, LINE.four];
const WORDS_IN = LINES.map((line) => line.split(/\s+/).length);
/** Words sung on two notes: the mouth opens twice, half the word each. */
const TWO_NOTES = new Set(['twinkle', 'little', 'wonder', 'above', 'diamond']);
/** Little words: the mouth opens less. */
const SMALL = new Set(['a', 'i', 'the', 'in', 'so', 'you']);
const round = (n) => Math.round(n * 100) / 100;

/**
 * The song of one clip, for the star. `order` is which lines it sings, in
 * turn (0 is the first line of the rhyme). Gives back:
 *   notes   [[from, to, how wide the mouth opens, which line of the clip], …]
 *   lines   [{ from, to, words: [[word, from, to], …] }, …]
 *   to      when the song (its music too) ends
 * Anything the file lists after those lines (the recording's last echoes) is left out.
 */
function song(clip, order) {
  const timed = TIMES[clip];
  const need = order.reduce((sum, n) => sum + WORDS_IN[n], 0);
  if (!timed || timed.words.length < need) throw new Error(`twinkle-times.json: ${clip} needs ${need} sung words, has ${timed?.words.length ?? 0}`);
  const notes = [], lines = [];
  let next = 0;
  order.forEach((n, line) => {
    const words = timed.words.slice(next, next + WORDS_IN[n]);
    next += WORDS_IN[n];
    lines.push({ from: words[0][1], to: words.at(-1)[2], words });
    words.forEach(([word, from, to], k) => {
      const plain = word.toLowerCase().replace(/[^a-z]/g, '');
      if (TWO_NOTES.has(plain)) {
        const half = (from + to) / 2;
        notes.push([round(from), round(half), 0.85, line], [round(half), round(to), 0.68, line]);
      } else notes.push([round(from), round(to), k === words.length - 1 ? 1 : SMALL.has(plain) ? 0.6 : 0.85, line]);
    });
  });
  return { notes, lines, from: lines[0].from, to: timed.songEnds };
}
/** When `word` begins in a line of a song. */
const wordAt = (line, word) => line.words.find(([w]) => w.toLowerCase().startsWith(word))[1];

const SUNG = {
  star: song('s02', [0]),
  wonder: song('s03', [1]),
  world: song('s04', [2]),
  diamond: song('s05', [3]),
  sky: song('s06', [0, 1]),
  together: song('s07', [0, 1, 2, 3, 0, 1]),
};
/** In the long last song the music starts here, before the first word. */
const TOGETHER_MUSIC_FROM = 4;

/** The night: held at half past nine, stars out. `stars` brings the big twinkling ones forward. */
const night = (id, stars) => ({
  id, build: 'skytime', contact: false, castShadow: false,
  params: { from: 21.5, to: 21.5, over: 1, wait: 0, stars },
  position: '0 0 0',
});

/**
 * The star of one step. `path` is where it is when: [[second, place], …].
 * `sung` is the step's song and `musicFrom` when its music starts (if before
 * the first word). `acts` are the small parts it plays, `gem` when it is the
 * diamond. `n` is the step's number: its clip is named after it.
 */
const star = (id, n, { path, sung, musicFrom, acts = [], gem = [], twinkle = 0.8 }) => ({
  id, build: 'twinklestar', contact: false, castShadow: false,
  params: {
    path: JSON.stringify(path.map(([t, place]) => [round(t), ...place])),
    sing: sung ? JSON.stringify(sung.notes) : '',
    musicFrom: sung ? round(musicFrom ?? Math.max(0, sung.from - 0.3)) : -1,
    musicTo: sung ? sung.to : -1,
    voice: `${LESSON}-s${String(n).padStart(2, '0')}`,
    acts: JSON.stringify(acts.map((act) => ({ ...act, t: round(act.t), ...(act.for ? { for: round(act.for) } : {}) }))),
    gem: JSON.stringify(gem.map((pair) => pair.map(round))),
    twinkle,
    haloZ: BEHIND_WORDS,
  },
  position: '0 0 0',
});

/** It shines for the whole of a sung line: every note sets off a flare. */
const shine = (line) => ({ t: line.from, do: 'shine', for: line.to - line.from });
/** It tilts its head from "wonder" to the end of the line. */
const wonder = (line) => ({ t: wordAt(line, 'wonder'), do: 'tilt', for: line.to - wordAt(line, 'wonder') + 0.4, much: 0.2 });

/** The long last song: the lines in turn, each with its own picture. */
const [T_STAR, T_WONDER, T_WORLD, T_DIAMOND, T_STAR2, T_WONDER2] = SUNG.together.lines;

/**
 * The steps. `star` is the star's part: every time in it is in seconds from
 * the start of the step. The sung words' times come from the recording (SUNG).
 */
const STEPS = [
  {
    key: 'Hello', title: true,
    say: {
      en: 'Hello kids! Let\'s say a rhyme: Twinkle Twinkle Little Star.',
      hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: Twinkle Twinkle Little Star.',
    },
    // It flies in from far off, twirls as it arrives, waves hello with a wink, and hops when the rhyme is named.
    star: {
      path: [[0, FAR], [3.2, SING]],
      acts: [{ t: 2.5, do: 'twirl', for: 1 }, { t: 3.9, do: 'wave', for: 2.6 }, { t: 4.7, do: 'wink', for: 0.7 }, { t: 8.4, do: 'hop', for: 1.6, much: 0.1 }],
    },
    stars: 0.4,
  },
  {
    key: 'Star', word: 'STAR', hindi: 'तारा', ink: '#ffd23f', side: '#c98a00', line: LINE.one,
    say: rhymeSay(LINE.one, 'चमको चमको, छोटे तारे!'),
    // It sings, big and close, and twinkles: a flare of light on every note.
    star: { path: [[0, SING]], sung: SUNG.star, acts: [shine(SUNG.star.lines[0]), { t: SUNG.star.to + 0.9, do: 'wink', for: 0.7 }], twinkle: 1 },
    stars: 0.5,
  },
  {
    key: 'Wonder', word: 'WONDER', hindi: 'सोचूँ', ink: '#9fc4ff', side: '#4a6fb8', line: LINE.two,
    say: rhymeSay(LINE.two, 'सोचूँ मैं, तुम क्या हो प्यारे!'),
    // It comes closer, and tilts its head at "wonder".
    star: { path: [[0.2, SING], [2.6, NEAR]], sung: SUNG.wonder, acts: [wonder(SUNG.wonder.lines[0])] },
    stars: 0.5,
  },
  {
    key: 'World', word: 'WORLD', hindi: 'दुनिया', ink: '#7fd0ff', side: '#2a6f9a', line: LINE.three, world: { wait: 0.2 },
    say: rhymeSay(LINE.three, 'दुनिया से ऊपर, इतने ऊँचे,'),
    // It rises high over the little turning world.
    star: { path: [[0.05, NEAR], [2.3, HIGH]], sung: SUNG.world, acts: [{ t: SUNG.world.to + 0.6, do: 'hop', for: 1.2, n: 1, much: 0.1 }] },
    stars: 0.5,
  },
  {
    key: 'Diamond', word: 'DIAMOND', hindi: 'हीरा', ink: '#e8f6ff', side: '#6f9fd8', line: LINE.four,
    say: rhymeSay(LINE.four, 'आसमान में हीरे जैसे।'),
    // It flies back to the middle, spins round at "diamond" and is a sparkling diamond; just before the step ends it spins back.
    star: {
      path: [[0.2, HIGH], [1.9, SING]], sung: SUNG.diamond,
      gem: [[wordAt(SUNG.diamond.lines[0], 'diamond') - 0.12, lengthOf(5) - 1.5]],
      acts: [{ t: wordAt(SUNG.diamond.lines[0], 'diamond') + 0.3, do: 'shine', for: lengthOf(5) - 4.2 }],
    },
    stars: 0.6,
  },
  {
    key: 'Sky', word: 'SKY', hindi: 'आसमान', ink: '#bcd0ff', side: '#5a6fb8', lines: [LINE.one, LINE.two],
    say: {
      en: `${LINE.one} ${LINE.two.toLowerCase().replace(/^how i/, 'how I')}`,
      hi: `${LINE.one} ${LINE.two.toLowerCase().replace(/^how i/, 'how I')} — चमको चमको छोटे तारे, सोचूँ मैं, तुम क्या हो प्यारे!`,
    },
    // It sings the first two lines while the whole sky twinkles with it; then a hop and a wink.
    star: {
      path: [[0, SING]], sung: SUNG.sky,
      acts: [shine(SUNG.sky.lines[0]), wonder(SUNG.sky.lines[1]), { t: SUNG.sky.to + 0.6, do: 'hop', for: 1.6, much: 0.1 }, { t: SUNG.sky.to + 2.8, do: 'wink', for: 0.7 }],
      twinkle: 1,
    },
    stars: 1, glow: 1,
  },
  {
    key: 'Together', together: true,
    say: {
      en: `Now let's say it all together! ${LINE.one} ${LINE.two.replace(/^How/, 'how')} ${LINE.three} ${LINE.four.replace(/^Like/, 'like')}`,
      hi: `अब सब मिलकर बोलो! ${LINE.one} ${LINE.two.replace(/^How/, 'how')} ${LINE.three} ${LINE.four.replace(/^Like/, 'like')}`,
    },
    // The whole song, with each line's own picture in turn: it shines (star), comes closer and tilts its head
    // (wonder), rises over the little world (world), is the diamond (diamond), shines again, comes closer again;
    // and when the words are done it goes back, waves and winks while the music ends.
    world: { wait: T_WORLD.from - 0.3, until: T_WORLD.to + 0.3 },
    star: {
      sung: SUNG.together, musicFrom: TOGETHER_MUSIC_FROM,
      path: [
        [0, SING],
        [T_WONDER.from - 0.3, SING], [T_WONDER.from + 1.7, NEAR],
        [T_WORLD.from, NEAR], [T_WORLD.from + 2.2, HIGH],
        [T_DIAMOND.from - 0.2, HIGH], [T_DIAMOND.from + 1.6, SING],
        [T_WONDER2.from - 0.3, SING], [T_WONDER2.from + 1.7, NEAR],
        [T_WONDER2.to + 0.3, NEAR], [T_WONDER2.to + 2.5, SING],
      ],
      gem: [[wordAt(T_DIAMOND, 'diamond') - 0.12, T_DIAMOND.to - 0.5]],
      acts: [
        { t: 0.3, do: 'hop', for: 1.6, much: 0.1 },
        shine(T_STAR), wonder(T_WONDER),
        { t: wordAt(T_DIAMOND, 'diamond') + 0.3, do: 'shine', for: T_DIAMOND.to - wordAt(T_DIAMOND, 'diamond') - 0.8 },
        shine(T_STAR2), wonder(T_WONDER2),
        { t: T_WONDER2.to + 2.6, do: 'wave', for: 2.4 }, { t: T_WONDER2.to + 3.4, do: 'wink', for: 0.7 },
      ],
      twinkle: 0.9,
    },
    stars: 0.8, glow: 1,
  },
  {
    key: 'Bye', bye: true,
    say: { en: 'Well done, kids! Good night, little star!', hi: 'शाबाश बच्चो! शुभ रात्रि, छोटे तारे!' },
    // A hop for "well done"; then it yawns, shuts its eyes, and drifts up and away, asleep.
    star: {
      path: [[4.4, SING], [9.4, ASLEEP]],
      acts: [{ t: 0.2, do: 'hop', for: 1.5, much: 0.1 }, { t: 2.3, do: 'yawn', for: 1.9 }, { t: 4.3, do: 'sleep' }],
      twinkle: 1,
    },
    stars: 1,
  },
];

const BUDGET = {
  distinctProps: 9,
  triangles: 120000,
  why:
    'A village roof is made of many small things: the mud wall, two rope cots, clay pots, a lantern, and the village\'s mud and thatched houses and palms over the wall. ' +
    'The singing star and its face, its diamond, the little Earth, the moon, the clouds and the night sky are drawn in code.',
};

const font = await loadFont();
const tables = await loadTables();
const { steps, add: step } = stepsFor(LESSON, tables, old);

const objects = [];
const ids = (things) => things.map((thing) => thing.id);
/**
 * A key word in solid letters (`keyWord`), which settles into place from just above it. The usual fall is
 * from three metres up; here that is where the star is, and the word would come down from behind it.
 */
const word = (...how) => keyWord(...how).map((letters) => ({ ...letters, params: { ...letters.params, drop: 0.5 } }));

// Two small lamps just in front of the cards, reaching about a metre and a half: at night the moon alone leaves them grey.
const lamps = [-1.3, 1.3].map((x, i) => ({
  id: `cardLamp${i + 1}`, build: 'cardlamp', contact: false, castShadow: false,
  params: { intensity: 3.2, reach: 1.7 },
  position: at(x, 2.2, -4.55),
}));
objects.push(...lamps);

// The title: TWINKLE TWINKLE, gold and pale; the whole name on its card; its Hindi under it.
const title = [
  ...word(font, 'wordTitle', 'TWINKLE TWINKLE', '#ffd23f', { y: ROW.word.y, z: ROW.word.z, most: 0.5, widest: 4.6, side: '#c98a00' }),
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
  ...word(font, 'wordBye', 'GOOD NIGHT', '#c9b8ff', { y: ROW.word.y, z: ROW.word.z, most: 0.5, widest: 4.2, side: '#6a5ab8' }),
  hindiCard('hindiBye', 'शुभ रात्रि', 0, ROW.caption.y, ROW.caption.z),
];
objects.push(...bye);

// The soft night, all through: the big sleepy moon, low clouds that drift, and little gold stars that glow in
// time with each step's music ({ step number: [from, to, how strongly] }).
const softNight = {
  id: 'softNight', build: 'starnight', contact: false, castShadow: false,
  params: {
    music: JSON.stringify(Object.fromEntries(STEPS.flatMap((s, i) => (s.star.sung
      ? [[i + 1, [round(s.star.musicFrom ?? Math.max(0, s.star.sung.from - 0.3)), s.star.sung.to, s.glow ?? 0.7]]]
      : [])))),
  },
  position: '0 0 0',
};
objects.push(softNight);

STEPS.forEach((s, i) => {
  const shown = [];
  const sky = night(`sky${s.key}`, s.stars);
  const theStar = star(`star${s.key}`, i + 1, s.star);
  objects.push(sky, theStar);
  shown.push(sky, softNight, theStar, ...lamps);

  if (s.title) shown.push(...title);
  if (s.together) shown.push(...verse);
  if (s.bye) shown.push(...bye);

  if (s.word) {
    const named = [
      ...word(font, `word${s.key}`, s.word, s.ink, { y: ROW.word.y, z: ROW.word.z, side: s.side }),
      hindiCard(`hindi${s.key}`, s.hindi, 0, ROW.hindi.y, ROW.hindi.z, 0.42),
    ];
    const lines = s.lines ?? [s.line];
    // One line: on the caption row. Two lines: the second just under it, the Hindi card lower.
    lines.forEach((text, i) => named.push(caption(`caption${s.key}${i ? i + 1 : ''}`, text, 0, ROW.caption.y - i * 0.36, ROW.caption.z, 0.3)));
    if (lines.length > 1) named.find((o) => o.id === `hindi${s.key}`).position = at(0, ROW.hindi.y - 0.36, ROW.hindi.z);
    objects.push(...named);
    shown.push(...named);
  }

  // The little world: there for the whole "world" step; in the song at the end, only while its line is sung.
  if (s.world) {
    const world = {
      id: `littleWorld${s.together ? 'Again' : ''}`, build: 'littleworld', contact: false, castShadow: false,
      params: { radius: WORLD.radius, turn: 20, wait: round(s.world.wait), ...(s.world.until ? { until: round(s.world.until) } : {}) },
      position: at(WORLD.x, WORLD.y, WORLD.z),
    };
    objects.push(world);
    shown.push(world);
  }

  step(s.say, rhymeLength(s.say.en, s.together ? 2500 : 1200), { show: ids(shown) });
});

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The rhyme "Twinkle Twinkle Little Star", a line a step, on the flat mud roof of a village house at night, the child on their rope cot under a sky full of stars, a big sleepy moon and low clouds. ' +
    'THE STAR SINGS IT: a plump gold star with a friendly face (eyes that blink, a mouth that opens on every sung word, rosy cheeks). It flies in with a trail of sparkles and waves hello, ' +
    'sings and twinkles big and close (STAR), comes closer and tilts its head (WONDER), rises high over a little turning Earth (WORLD), spins into a sparkling diamond with the same face (DIAMOND), ' +
    'sings again while the whole sky twinkles (SKY); then the whole song with each line\'s picture in turn, and it yawns and drifts off to sleep (good night). ' +
    'Each line: key word in solid letters, the line on a caption card, the word in Hindi. ' +
    'The lines are a real sung recording with its own music, cut into the clips by tools/build/twinkleclips.py, which also writes when each word is sung (tools/build/twinkle-times.json): the star\'s mouth follows that file. ' +
    'So the lesson has no music of its own. In Hindi, Marathi and Odia the meaning is spoken after the sung line. ' +
    'Words, layout and the star\'s part come from tools/build/rhymetwinkle.js (the rhyme pattern is described there and in tools/lib/rhyme.js): change them there.',
  budget: BUDGET,
  // The lines are SUNG: a real recording with its own music, cut into the clips by
  // tools/build/twinkleclips.py. So no music loop under it — two tunes at once would clash.
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
