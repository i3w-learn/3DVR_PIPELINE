#!/usr/bin/env node
/**
 * Lay out the rhyme "Twinkle Twinkle Little Star" as a story on the roof of
 * the girl's home at night, and write its place.
 *
 *   node tools/build/rhymetwinkle.js
 *     writes app/stages/chhatraat.json and app/lessons/eng-nur-rhyme-twinkle.json
 *
 * The place and the play are app/src/builders/chhatraat.js and its helpers
 * (-place, -sky, -star, -heera, -kids, -khel): a worn lime roof with a low
 * parapet, trees and lit windows beyond it, the real Milky Way overhead; the
 * girl of the magic words and the feelings lessons and her friend in their night
 * clothes; and a star with a face that comes to play with them. A step is a line
 * of the rhyme, and the line is ACTED as it is sung:
 *
 *   1 hello       they wave from their beds; the star peeps, winks, comes; they
 *                 hop down, take hands and bounce
 *   2 STAR        it flares on each "twinkle", their fingers twinkle, all bow
 *   3 WONDER      chin on hand, then to each other: what are you?
 *   4 WORLD       the Earth rises and the star climbs high over it; they jump
 *   5 DIAMOND     a cut diamond is born from its light; they shade their eyes
 *   6             lines 1 and 2 again, and the small stars answer
 *   7             the whole song, each line with its play; a dance in a ring
 *   8 GOOD NIGHT  a yawn that jumps over, quilts, a kiss from the star, sleep
 *
 * THE GAME ("Light the star picture", chhatraat-khel.js): after each of the
 * lines 2 to 5 three picture cards; each right one puts a gold star in the sky,
 * the fifth comes when the child touches the star itself in step 6, and lines of
 * light join them. Its texts are GAME below. It waits about seven seconds and
 * then goes on by itself.
 *
 * THE LINES ARE SUNG, NOT SPOKEN: a real voice with harp, strings and bells,
 * set on a steady beat and cut into the clips by tools/build/twinkle-song.js.
 * That tool writes when each word is sung to tools/build/twinkle-times.json; this tool
 * reads that file, and every act goes by it (and so does the star's mouth). The
 * song is at the same seconds in all four languages (in hi, mr and or the
 * meaning is spoken after it), so one set of times fits them all. How long each
 * clip is, is read off the clips themselves. So after a new recording this tool
 * is simply run again (its form, eight beats a line, stands in BEATS below): no second of the song stands anywhere else. The lesson
 * has no music of its own: it would play over the recording's.
 *
 * Other rhymes were copied from the pattern this file once held; the pattern
 * itself is described in tools/lib/rhyme.js.
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come from
 * raw/translations/. A clip is named after its step, so adding or moving a step
 * means recording again from that step on.
 */

import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { loadTables, stepsFor } from '../lib/board.js';
import { rhymeSay } from '../lib/rhyme.js';
import { AUDIO_DIR, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'eng-nur-rhyme-twinkle';
const STAGE = 'chhatraat';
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
const LANGS = ['en', 'hi', 'mr', 'or'];
/** How long each step ran before there was a game: it never gets shorter than this. Seconds. */
const LEAST = [12.5, 11.5, 12, 11.5, 10.5, 20.5, 51.5, 9.5];
const run = promisify(execFile);
/** How long the clip of step `n` (1 is the first) is in each language, in seconds. */
const CLIPS = await Promise.all(LEAST.map((_, i) => Promise.all(LANGS.map((lang) => run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s0${i + 1}.mp3`)]).then(({ stdout }) => Number(stdout))))));
const r2 = (n) => Math.round(n * 100) / 100;

/* ------------------------------------------------------------------ the song */

/** When each word is sung: { s02: { songEnds, words: [[word, from, to], …] }, … }, in seconds from the start of the step. */
const TIMES = JSON.parse(await fs.readFile(new URL('./twinkle-times.json', import.meta.url), 'utf8'));
const WORDS_IN = LINES.map((line) => line.split(/\s+/).length);
/** Which word of each line is written in gold, and what stands before and after it. */
const KEY = [3, 2, 3, 2], SAID = [['Twinkle, twinkle, little', 'STAR', ''], ['How I', 'WONDER', 'what you are!'], ['Up above the', 'WORLD', 'so high,'], ['Like a', 'DIAMOND', 'in the sky.']];
/**
 * The song's form: eight beats a line; one syllable on each of the beats 0 to 5, the last long one on beat 6.
 * The whole song (step 7) begins with four beats of the harp alone and has eight beats without words before its last two lines.
 */
const BEATS = { line: 8, harp: 4, dance: 8 };
/** How long before its beat the first sound of a line begins (the beat is where the vowel sounds), in seconds. */
const EARLY = [0.12, 0.04, 0.04, 0.08];
/** One beat in seconds: from the first line of the whole song to the same line sung again are five lines' time (four lines and the dance). */
const BEAT = (() => { const w = TIMES.s07.words, again = WORDS_IN.reduce((sum, n) => sum + n, 0); return (w[again][1] - w[0][1]) / (BEATS.line * LINES.length + BEATS.dance); })();
/** How wide the mouth opens on each of a line's seven notes. */
const LOUD = [[0.85, 0.7, 0.85, 0.7, 0.85, 0.7, 1], [0.85, 0.6, 0.85, 0.7, 0.85, 0.6, 1], [0.85, 0.85, 0.7, 0.6, 0.85, 0.6, 1], [0.85, 0.6, 0.85, 0.7, 0.6, 0.6, 1]];

/**
 * The song of one clip. `order` is which lines it sings, in turn (0 is the
 * first line of the rhyme). Gives the notes for the star's mouth and the
 * children's knees, and each line with the moments its act goes by: each begins
 * on its beat and lasts as long as its words are sung.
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
    const zero = words[0][1] + EARLY[n], on = (beat) => r2(zero + beat * BEAT), ends = words.at(-1)[2];
    for (let k = 0; k < 7; k += 1) notes.push([on(k), k < 6 ? on(k + 0.92) : ends, LOUD[n][k]]);
    // twinkle, twinkle, "little star" · how, wonder, "what you are" · up, high · like, diamond, sky: [beat, last word]
    const moments = [[[0, 0], [2, 1], [4, 3]], [[0, 0], [2, 2], [4, 5]], [[0, 0], [6, 5]], [[0, 0], [2, 2], [6, 5]]][n];
    lines.push({ act: ACTS[n], from: words[0][1], to: ends, words: moments.map(([beat, last]) => [on(beat), words[last][2]]), key: on([6, 2, 4, 2][n]), keyEnds: words[KEY[n]][2] });
  }
  return { notes, lines, beat: Math.round(BEAT * 1e4) / 1e4, first: r2(lines[0].from + EARLY[order[0]]) };
}

/** The acts of a song, each lasting until the next begins, the last until `end`. */
const played = (lines, end, more = {}) => lines.map((line, i) => ({ ...line, to: r2(lines[i + 1]?.from ?? end), ...more }));

/** The music of clip `n` ends here (after it, in hi, mr and or, the meaning is spoken). */
const SUNG = (n) => TIMES[`s0${n}`]?.songEnds ?? 0;
/** From when it is the child's turn in step `n`, for each language: after its clip, and after what they do when the line is over. */
const yours = (n) => Object.fromEntries(LANGS.map((lang, l) => [lang, r2(n === 8 ? GOOD_NIGHT + 13.0 : Math.max(CLIPS[n - 1][l] + 0.35, SUNG(n) + (n === 6 ? 3.2 : 2.4)))]));
/** "Good night" is said from here on in step 8 (from 2.2 in hi to 2.5 in mr). */
const GOOD_NIGHT = 2.3;
/** How long a step runs: the longest clip, then the cards rise, about seven seconds to choose, and the joy when it is right. */
const lengthOf = (n) => {
  const turn = Math.max(...Object.values(yours(n))), clip = Math.max(...CLIPS[n - 1]);
  const need = n === 1 ? clip + 1.2 : n === 8 ? GOOD_NIGHT + 18.4 : n === 7 ? clip + 1.6 : n === 6 ? turn + 5.6 + 5.1 : turn + 1.35 + 6.8 + 4.5;
  return Math.max(LEAST[n - 1], Math.ceil(need * 10) / 10);
};

/* ----------------------------------------------------------------- the names */

/** The solid word in the sky over her, one or two rows, its Hindi under it, and the second it comes. */
const named = (rows, hindi, wordAt = 0.3) => ({ rows, hindi, wordAt });

/* ----------------------------------------------------------------- the steps */

const again = song('s06', [0, 1]);
const whole = song('s07', [0, 1, 2, 3, 0, 1]);
/** The lines of a song with what is written of each. */
const written = (lines, end) => played(lines, end).map((l) => ({ ...l, said: SAID[ACTS.indexOf(l.act)] }));
/** One line a step: the song of clip `n`, its one act to the end of the step. */
const oneLine = (n, line) => { const s = song(`s0${n}`, [line]); return { notes: s.notes, beat: s.beat, first: s.first, play: played(s.lines, lengthOf(n)) }; };
const joined = `${LINE.one} ${LINE.two.replace(/^How/, 'how')}`;
/** The star glints a few times more on its own after its line, on the beat. */
const glints = (n, lines) => { const from = TIMES[`s0${n}`].words[0][1] + EARLY[0] + lines * BEATS.line * BEAT; return [[r2(from + 2 * BEAT), 0.6], [r2(from + 4 * BEAT), 0.7]]; };
/** The beats of the whole song: the harp alone, the dance, the last chord. */
const whole7 = (() => { const first = whole.first - BEATS.harp * BEAT, dance = whole.lines[3].from + EARLY[3] + BEATS.line * BEAT; return { first: r2(first), at: { dance: [r2(dance), r2(dance + BEATS.dance * BEAT)], chord: r2(dance + (BEATS.dance + 2 * BEATS.line) * BEAT) } }; })();

const STEPS = [
  {
    say: { en: 'Hello kids! Let\'s say a rhyme: Twinkle Twinkle Little Star.', hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: Twinkle Twinkle Little Star.' },
    // The name of the rhyme is said from second 4.4 (en) to 6.4 (or): the star comes out as it begins.
    at: { peep: 3.4, comes: 5.0 },
    names: named(['TWINKLE', 'TWINKLE'], 'टिमटिम तारा', 4.4),
  },
  { say: rhymeSay(LINE.one, 'चमको चमको, छोटे तारे!'), ...oneLine(2, 0), glints: glints(2, 1), names: named(['STAR'], 'तारा') },
  { say: rhymeSay(LINE.two, 'सोचूँ मैं, तुम क्या हो प्यारे!'), ...oneLine(3, 1), names: named(['WONDER'], 'सोचूँ') },
  { say: rhymeSay(LINE.three, 'दुनिया से ऊपर, इतने ऊँचे,'), ...oneLine(4, 2), names: named(['WORLD'], 'दुनिया') },
  { say: rhymeSay(LINE.four, 'आसमान में हीरे जैसे।'), ...oneLine(5, 3), names: named(['DIAMOND'], 'हीरा') },
  {
    say: { en: joined, hi: `${joined} — चमको चमको छोटे तारे, सोचूँ मैं, तुम क्या हो प्यारे!` },
    notes: again.notes, beat: again.beat, first: again.first, play: written(again.lines, SUNG(6) + 0.6), glints: glints(6, 2),
    names: named(['STAR'], 'तारा'),
  },
  {
    say: {
      en: `Now let's say it all together! ${joined} ${LINE.three} ${LINE.four.replace(/^Like/, 'like')}`,
      hi: `अब सब मिलकर बोलो! ${joined} ${LINE.three} ${LINE.four.replace(/^Like/, 'like')}`,
    },
    together: true,
    notes: whole.notes,
    beat: whole.beat, ...whole7, play: written(whole.lines, whole.lines.at(-1).to + 0.6).map((l, i) => (i === 3 ? { ...l, to: whole7.at.dance[0] } : l)),
    names: named(['TWINKLE', 'TWINKLE'], 'टिमटिम तारा'),
  },
  {
    say: { en: 'Well done, kids! Good night, little star!', hi: 'शाबाश बच्चो! शुभ रात्रि, छोटे तारे!' },
    at: { night: GOOD_NIGHT },
    names: named(['GOOD', 'NIGHT'], 'शुभ रात्रि', GOOD_NIGHT - 0.1),
  },
];

/* ------------------------------------------------------------------ the game */

/** Every written sentence of the game: en, hi, mr, or. They are written, never spoken. */
const GAME = {
  /** Step 2 to 5: what the star asks, what it says when it is right, the three cards by their number in `names`, and which one is right. */
  asks: {
    2: { ask: ['Touch the star!', 'तारे को छुओ!', 'ताऱ्याला हात लाव!', 'ତାରାକୁ ଛୁଅଁ!'], yes: ['Yes! A star!', 'हाँ! यह तारा है!', 'हो! हा तारा आहे!', 'ହଁ! ଏହା ତାରା!'], cards: [1, 0, 2], right: 1 },
    3: { ask: ['What is a star?', 'तारा क्या है?', 'तारा म्हणजे काय?', 'ତାରା କ\'ଣ?'], yes: ['A light, far, far away!', 'बहुत दूर की एक रोशनी!', 'खूप दूरचा एक प्रकाश!', 'ବହୁତ ଦୂରର ଏକ ଆଲୁଅ!'], cards: [3, 4, 5], right: 0 },
    4: { ask: ['Where is the star?', 'तारा कहाँ है?', 'तारा कुठे आहे?', 'ତାରା କେଉଁଠି ଅଛି?'], yes: ['Up, up, so high!', 'ऊपर, बहुत ऊपर!', 'वर, खूप वर!', 'ଉପରେ, ବହୁତ ଉପରେ!'], cards: [7, 8, 6], right: 2 },
    5: { ask: ['What shines like the star?', 'तारे जैसा क्या चमकता है?', 'ताऱ्यासारखं काय चमकतं?', 'ତାରା ଭଳି କ\'ଣ ଚମକେ?'], yes: ['The diamond shines!', 'हीरा चमकता है!', 'हिरा चमकतो!', 'ହୀରା ଚମକେ!'], cards: [10, 9, 11], right: 1 },
  },
  wrong: ['Look at the sky again.', 'आसमान को फिर से देखो।', 'आकाशाकडे पुन्हा बघ.', 'ଆକାଶକୁ ପୁଣି ଦେଖ।'],
  names: [
    ['Star', 'तारा', 'तारा', 'ତାରା'], ['Moon', 'चाँद', 'चंद्र', 'ଜହ୍ନ'], ['Lantern', 'लालटेन', 'कंदील', 'ଲଣ୍ଠନ'],
    ['Far light', 'दूर की रोशनी', 'दूरचा प्रकाश', 'ଦୂର ଆଲୁଅ'], ['Flower', 'फूल', 'फूल', 'ଫୁଲ'], ['Fish', 'मछली', 'मासा', 'ମାଛ'],
    ['Up high', 'ऊपर', 'वर', 'ଉପରେ'], ['In the pot', 'मटके में', 'माठात', 'ମାଠିଆରେ'], ['Under bed', 'खाट के नीचे', 'खाटेखाली', 'ଖଟ ତଳେ'],
    ['Diamond', 'हीरा', 'हिरा', 'ହୀରା'], ['Potato', 'आलू', 'बटाटा', 'ଆଳୁ'], ['Shoe', 'जूता', 'बूट', 'ଜୋତା'],
  ],
  /** Step 6: touch the star itself. Step 7: the small stars. Step 8: once more. */
  touch: { ask: ['Touch me!', 'मुझे छुओ!', 'मला हात लाव!', 'ମୋତେ ଛୁଅଁ!'], yes: ['Look! A star picture!', 'देखो! तारों की तस्वीर!', 'बघ! ताऱ्यांचं चित्र!', 'ଦେଖ! ତାରାର ଚିତ୍ର!'] },
  sing: ['Sing with us! Touch the little stars.', 'साथ गाओ! छोटे तारों को छुओ।', 'आमच्यासोबत गा! छोट्या ताऱ्यांना हात लाव.', 'ଆମ ସହ ଗାଅ! ଛୋଟ ତାରାକୁ ଛୁଅଁ।'],
  night: ['Good night!', 'शुभ रात्रि!', 'शुभ रात्री!', 'ଶୁଭ ରାତ୍ରି!'],
};
function game(n) {
  const said = (make) => Object.fromEntries(LANGS.map((lang, l) => [lang, make(l)])), a = GAME.asks[n]; if (n === 1) return undefined;
  if (a) return { right: a.right, cards: a.cards, ...said((l) => ({ ask: a.ask[l], yes: a.yes[l], wrong: GAME.wrong[l], names: GAME.names.map((w) => w[l]) })) };
  return said((l) => (n === 6 ? { ask: GAME.touch.ask[l], yes: GAME.touch.yes[l] } : n === 7 ? { ask: GAME.sing[l] } : { yes: GAME.night[l] }));
}

/* ----------------------------------------------------------------- the place */

const stage = {
  id: STAGE,
  _comment:
    'The roof of the girl\'s home at night, for the rhyme "Twinkle Twinkle Little Star". The roof, the trees and houses beyond it, the sky, the moon and the Earth are all the play\'s own ' +
    '(app/src/builders/chhatraat-place.js, chhatraat-sky.js). WRITTEN BY tools/build/rhymetwinkle.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.3, _comment: 'Only for a little shine on brass and in eyes: the sky that is seen is the play\'s.' },
  sun: { position: '-4 3.8 4', color: '#b9caff', intensity: 1.35, _comment: 'The moon: cool, from the upper left where it stands in the sky and a little from the child\'s side, so that faces are clear.' },
  light: { sky: '#7f93e6', ground: '#8a6f78', intensity: 0.6 },
  fog: { color: '#2a3878', near: 7, far: 62 },
  shadows: true,
  shadow: { extent: 3.6, mapSize: 2048, centre: '-0.2 0.6 -2.6', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const tables = await loadTables();
const { steps, add: step } = stepsFor(LESSON, tables, null);

/** What the play needs of a step: its act, the lines with the seconds of their words, the notes for the mouth, its word. */
const ACT = ['hello', 'twinkle', 'wonder', 'high', 'diamond', 'again', 'together', 'night'];
const plan = { steps: STEPS.map((s, i) => ({ number: i + 1, act: ACT[i], length: lengthOf(i + 1), lines: s.play, notes: s.notes, ...s.names, ...(s.glints && { glints: s.glints }), ...(s.at && { at: s.at }), ...(s.beat && { beat: s.beat, first: s.first }), yours: yours(i + 1), game: game(i + 1) })) };
const play = { id: 'twinklePlay', build: 'chhatraat', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
const objects = [play];
STEPS.forEach((s, i) => step(s.say, Math.round(lengthOf(i + 1) * 1000), { show: [play.id] }));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The rhyme "Twinkle Twinkle Little Star", a line a step, as one small film on the roof of the children\'s home at night (app/stages/chhatraat.json, app/src/builders/chhatraat.js): the girl and her friend in their night clothes under the real Milky Way, and a star with a kind face that comes over the parapet to play the song with them. ' +
    'It flares on each "twinkle" and bows at "little star" (STAR); they wonder, chin on hand (WONDER); the Earth rises beyond the parapet and the star climbs high over it (WORLD); a cut diamond is born from its light (DIAMOND); lines 1 and 2 again, and small stars answer; the whole song with a dance; and all go to sleep (GOOD NIGHT). ' +
    'THE GAME, "Light the star picture": after each of the steps 2 to 5 the star asks one thing and three picture cards rise (look at one, point at it or tap it). A card that does not fit sinks: "Look at the sky again." The right one lets a small gold star take its place in the sky; in step 6 the child touches the star itself and the fifth comes, and lines of light join them to a star picture. In step 7 every small star twinkles back when it is touched, in step 8 the star winks once more. Nobody has to play: after about seven seconds it goes on by itself. ' +
    'The lines are a real sung recording with its own music, on a steady beat, cut into the clips by tools/build/twinkle-song.js, which also writes when each word is sung (tools/build/twinkle-times.json): every act, and the star\'s mouth, go by that file. ' +
    'So the lesson has no music of its own. In Hindi, Marathi and Odia the meaning is spoken after the sung line. ' +
    'Words, layout and times come from tools/build/rhymetwinkle.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
