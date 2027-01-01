#!/usr/bin/env node
/**
 * Lay out the Hindi poem "हाथी राजा कहाँ चले" as a small film in a village lane in the last golden hour, and write
 * its place.
 *
 *   node tools/build/kavitahathi.js     writes app/stages/gajraj.json
 *                                       and app/lessons/hin-nur-kavita-hathi.json
 *
 * The place and the play are app/src/builders/gajraj.js and its helpers: a sandy lane between clay walls, a neighbour's
 * hut with a straw roof, gulmohar in flower, strings of marigolds, a house washed with indigo. Round the bend comes
 * Hathi Raja, a young bull elephant with painted brow, bells and a gold crown. A girl asks him where he is going, and
 * leads him home by his trunk; her small brother and a mynah do all that he does. Each line is acted as it is sung:
 *
 *   1 hello         the ground trembles, and the girl looks into her pot; round the bend he comes; he trumpets a greeting
 *   2 हाथी          he marches past; the girl asks him: where to? his trunk shows it
 *   3 सूँड           the trunk swings wide on the beat, the children with it; one great puff into the boy's hair
 *   4 घर            she takes the tip of his trunk and leads him home; the mynah lays marigolds round his crown
 *   5 हलवा-पूरी      the boy lifts the basket off; one puri, a dip in the halwa, then the whole pile
 *   6 कुर्सी         the boy pushes his chair up; the king looks at it, at himself, at the child, and sits down very slowly
 *   7 चर-चर        three times the chair gives a little, then it folds under him, softly; a silence, and all three laugh
 *   8 all together  the whole song twice; in the music between he swings the girl in his trunk, and the chair is mended
 *                   with logs; the second time it holds
 *   9 टाटा          he takes the ladoos off the plate, and walks away into the sun; one last wave of the trunk
 *
 * THE GAME (steps 2, 3, 5, 7): the girl asks, three cards, and each right answer puts a ladoo on the plate of step 9. A
 * child who touches nothing sees the right card answer by itself. All that stands in the lane answers a touch at once.
 *
 * (An older play of this lesson, hathiraja.js on the stage hathimanch.json, is still there; this lesson no longer uses
 * it.)
 *
 * THE LINES ARE SUNG (steps 2 to 8), in Hindi in every language. When each word is sung stands in
 * tools/build/hathi-times.json, which the song's own tool writes; every act and the singing mouths go by that file and
 * by the clips themselves (`ffprobe`). It is a slow proud march: his fore feet fall on the big drum, beats 0 and 2 of a
 * bar, and his hind feet on the bells between. In English, Marathi and Odia the meaning is spoken after the sung line.
 *
 * What is said, and its recordings, are the lesson's own and are not changed here: they are read out of the lesson file
 * as it stands and written back. No step is shorter than it was.
 */

import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'hin-nur-kavita-hathi', STAGE = 'gajraj', LANGS = ['en', 'hi', 'mr', 'or'];
/** The lines, and which act plays each. */
const LINES = ['हाथी राजा कहाँ चले?', 'सूँड हिला कर कहाँ चले?', 'मेरे घर भी आओ ना,', 'हलवा-पूरी खाओ ना।', 'आओ बैठो कुर्सी पर,', 'कुर्सी बोली चर-चर-चर!'], ACTS = ['march', 'swing', 'home', 'eat', 'sit', 'creak'];
/** Which word of each line the scene is about, and how far a mouth opens on each word. */
const KEY = [0, 0, 1, 0, 2, 2], LOUD = [[1, 0.9, 0.85, 0.8], [0.9, 0.75, 0.7, 0.85, 0.8], [0.8, 0.9, 0.7, 1, 0.8], [1, 0.95, 0.8], [0.9, 0.95, 0.85, 0.75], [0.85, 0.9, 1]];
/** How long each step ran before: it never gets shorter than this. Seconds. */
const LEAST = [12, 7.58, 8.2, 8.2, 6.96, 7.58, 8.5, 59, 10.5];

const run = promisify(execFile), r2 = (n) => Math.round(n * 100) / 100;
/** How long the clip of step `n` (1 is the first) is in each language, in seconds. */
const HEARD = await Promise.all(LEAST.map((_, i) => Promise.all(LANGS.map((lang) => run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s0${i + 1}.mp3`)]).then(({ stdout }) => Number(stdout))))));

/* ------------------------------------------------------------------ the song */

/** When each word is sung: { s02: { songEnds, words: [[word, from, to], …] }, …, s08: { …, beat, bar, firstBeat, music, lastChord } }, from the start of the step. */
const TIMES = JSON.parse(await fs.readFile(new URL('./hathi-times.json', import.meta.url), 'utf8')), S8 = TIMES.s08, BEAT = S8.beat;
/** The first word of a line begins a little before its beat, everywhere by the same: so the first beat of the short clips is known too. */
const EARLY = S8.firstBeat + S8.music[0][1] * BEAT - S8.words[0][1], BEAT0 = r2(TIMES.s02.words[0][1] + EARLY), SUNG = (n) => TIMES[`s0${n}`]?.songEnds ?? 0;

/** The song of one clip; `order` says which lines it sings, in turn. */
function song(clip, order) {
  const timed = TIMES[clip], need = order.reduce((sum, n) => sum + LOUD[n].length, 0); if (!timed || timed.words.length !== need) throw new Error(`hathi-times.json: ${clip} needs ${need} sung words, has ${timed?.words.length ?? 0}`);
  const notes = [], lines = []; let next = 0;
  for (const n of order) { const words = timed.words.slice(next, next + LOUD[n].length); next += LOUD[n].length; words.forEach(([, from, to], k) => notes.push([from, to, LOUD[n][k]])); lines.push({ act: ACTS[n], from: words[0][1], to: words.at(-1)[2], words: words.map(([, from, to]) => [from, to]), said: LINES[n], key: words[KEY[n]][1] }); }
  return { notes, lines };
}
/** After the song has ended the meaning is spoken in English, Marathi and Odia: from when to when. */
const meaning = (n) => Object.fromEntries(LANGS.flatMap((lang, l) => (SUNG(n) && n !== 8 && HEARD[n - 1][l] > SUNG(n) + 0.7 ? [[lang, [r2(SUNG(n)), r2(HEARD[n - 1][l])]]] : [])));
/** What they still do after the longest clip, in seconds. */
const AFTER = [3.9, 0, 0, 4.0, 0, 4.9, 0, 3.4, 9.2];
/** When it is the child's turn, in the steps with a question: a little after the last word, and after the great act of the step (`SHOWN`). Then the cards come up, a child has about five seconds, and the right one answers by itself 4.5 s before the end. */
const ASKED = [2, 3, 5, 7], SHOWN = { 2: 6.2, 3: 8.6, 5: 6.6, 7: 11.2 }, TURN = 1.35 + 5.2 + 4.5, yours = (n) => (ASKED.includes(n) ? Object.fromEntries(LANGS.map((lang, l) => [lang, r2(Math.max(HEARD[n - 1][l] + 0.4, SHOWN[n] ?? 0))])) : undefined);
const lengthOf = (n) => Math.max(LEAST[n - 1], Math.ceil((ASKED.includes(n) ? Math.max(...Object.values(yours(n))) + TURN : Math.max(...HEARD[n - 1]) + AFTER[n - 1]) * 10) / 10);

/* ----------------------------------------------------------------- the steps */

const line = (n) => ({ ...song(`s0${n}`, [n - 2]), beat0: BEAT0, beat: BEAT }), sung = (n, k) => TIMES[`s0${n}`].words[k][1];
/** The word over them: Hindi and large, English small under it, and the moment it comes. */
const named = (word, small, wordAt) => ({ word, small, wordAt }), each = (en, hi, mr, or) => ({ en, hi, mr, or });
/** In step 1 he walks to his own time: his first step is this many seconds after the ground first trembles. */
const COMES = 0.75, steps1 = (n) => r2(COMES + n * BEAT);
const STEPS = [
  // When the voice says his name was read off the loudness of each clip.
  { act: 'hello', beat0: COMES, beat: BEAT, at: { flies: steps1(10.5), greets: steps1(18.5) }, ...named('हाथी राजा', 'King Elephant', each(3.1, 3.42, 4.5, 5.8)) },
  { act: 'march', ...line(2), ...named('हाथी', 'Elephant', sung(2, 0)) },
  { act: 'swing', ...line(3), at: { puffs: r2(BEAT0 + 12 * BEAT) }, ...named('सूँड', 'Trunk', sung(3, 0)) },
  { act: 'home', ...line(4), at: { takes: r2(sung(4, 3) + 0.15) }, ...named('घर', 'Home', sung(4, 1)) },
  { act: 'eat', row: 0.22, ...line(5), ...named('हलवा-पूरी', 'Halwa puri', sung(5, 0)) },
  { act: 'sit', ...line(6), ...named('कुर्सी', 'Chair', sung(6, 2)) },
  { act: 'creak', row: -0.36, ...line(7), ...named('चर-चर', 'Creak', sung(7, 2)) },
  { act: 'together', tells: [0.5, 3.9], ...song('s08', [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]), beat0: S8.firstBeat, beat: BEAT, at: { music: S8.music.map((m) => m.map((b) => r2(S8.firstBeat + b * BEAT))), chord: S8.lastChord, ends: S8.songEnds } },
  { act: 'bye', tells: [4.6, 7.9], beat0: 0, beat: BEAT, ...named('टाटा', 'Bye-bye', each(1.63, 2.86, 1.16, 3.58)) },
];

/* ------------------------------------------------------------------ the game */

/**
 * "Feed the king" (gajraj-khel.js): what the girl asks after the line, the three cards, and which is right; each right
 * answer puts a ladoo on the plate. In the order of LANGS. Written, never spoken. The order of `names` is that of the
 * pictures on the sheet (tools/build/gajraj-cards.js).
 */
const GAME = {
  asks: {
    2: { ask: ['Who is walking here?', 'यहाँ कौन चल रहा है?', 'इथे कोण चालतंय?', 'ଏଠି କିଏ ଚାଲୁଛି?'], yes: ['Yes! The elephant!', 'हाँ! हाथी!', 'हो! हत्ती!', 'ହଁ! ହାତୀ!'], cards: [1, 0, 2], right: 1 },
    3: { ask: ['What does he swing?', 'वह क्या हिला रहा है?', 'तो काय हलवतोय?', 'ସେ କ\'ଣ ହଲାଉଛି?'], yes: ['Yes! His trunk!', 'हाँ! अपनी सूँड!', 'हो! त्याची सोंड!', 'ହଁ! ତା\' ଶୁଣ୍ଢ!'], cards: [3, 4, 5], right: 0 },
    5: { ask: ['What does he eat?', 'वह क्या खाता है?', 'तो काय खातो?', 'ସେ କ\'ଣ ଖାଏ?'], yes: ['Yes! Halwa puri!', 'हाँ! हलवा-पूरी!', 'हो! हलवा-पुरी!', 'ହଁ! ହାଲୁଆ-ପୁରୀ!'], cards: [7, 8, 6], right: 2 },
    7: { ask: ['What did the chair say?', 'कुर्सी क्या बोली?', 'खुर्ची काय म्हणाली?', 'ଚଉକି କ\'ଣ କହିଲା?'], yes: ['Yes! Char-char!', 'हाँ! चर-चर!', 'हो! चर-चर!', 'ହଁ! ଚର-ଚର!'], cards: [1, 9, 5], right: 1 },
  },
  wrong: ['Not this one. Try again!', 'यह नहीं। फिर से देखो!', 'हे नाही. पुन्हा बघ!', 'ଏହା ନୁହେଁ। ପୁଣି ଦେଖ!'],
  names: [['Elephant', 'हाथी', 'हत्ती', 'ହାତୀ'], ['Cat', 'बिल्ली', 'मांजर', 'ବିଲେଇ'], ['Frog', 'मेंढक', 'बेडूक', 'ବେଙ୍ଗ'], ['Trunk', 'सूँड', 'सोंड', 'ଶୁଣ୍ଢ'], ['Bat', 'बल्ला', 'बॅट', 'ବ୍ୟାଟ୍'], ['Bell', 'घंटी', 'घंटी', 'ଘଣ୍ଟି'], ['Halwa puri', 'हलवा-पूरी', 'हलवा-पुरी', 'ହାଲୁଆ-ପୁରୀ'], ['Stones', 'पत्थर', 'दगड', 'ପଥର'], ['Shoe', 'जूता', 'बूट', 'ଜୋତା'], ['Chair', 'कुर्सी', 'खुर्ची', 'ଚଉକି']],
  /** In step 7 the cards carry sounds. */
  sounds: { 9: ['Char-char', 'चर-चर', 'चर-चर', 'ଚର-ଚର'], 1: ['Meow', 'म्याऊँ', 'म्याव', 'ମିଆଉଁ'], 5: ['Ting-ting', 'टन-टन', 'टण-टण', 'ଟଣ-ଟଣ'] },
  /** Step 8 and step 9: play freely. */
  king: ['Touch King Elephant!', 'हाथी राजा को छुओ!', 'हत्ती राजाला हात लाव!', 'ହାତୀ ରାଜାଙ୍କୁ ଛୁଅଁ!'],
  bye: ['Touch the ladoos! Bye-bye!', 'लड्डू को छुओ! टाटा!', 'लाडूला हात लाव! टाटा!', 'ଲଡ଼ୁକୁ ଛୁଅଁ! ଟାଟା!'],
};
function game(n) {
  const said = (make) => Object.fromEntries(LANGS.map((lang, l) => [lang, make(l)])), a = GAME.asks[n];
  if (a) return { right: a.right, cards: a.cards, ...said((l) => ({ ask: a.ask[l], yes: a.yes[l], wrong: GAME.wrong[l], names: GAME.names.map((w, k) => (n === 7 && GAME.sounds[k] ? GAME.sounds[k][l] : w[l])) })) };
  return n === 8 ? said((l) => ({ ask: GAME.king[l] })) : n === 9 ? said((l) => ({ ask: GAME.bye[l] })) : undefined;
}

/* ----------------------------------------------------------------- the place */

const stage = {
  id: STAGE,
  _comment:
    'A village lane in the last golden hour, for the poem "हाथी राजा कहाँ चले". Sand, walls, huts, trees, garlands and sky are all the play\'s own (app/src/builders/gajraj.js and its helpers). ' +
    'WRITTEN BY tools/build/kavitahathi.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, _comment: 'Only for the shine in eyes, on brass and gold: the sky that is seen is the play\'s.' },
  sun: { position: '-5.0 4.1 3.6', color: '#ffca8c', intensity: 3.25, _comment: 'Low, from the left and a little from the child\'s side, so that faces are in it and shadows are long.' },
  light: { sky: '#b9c6ee', ground: '#c99a68', intensity: 0.72 },
  shadows: true,
  shadow: { extent: 4.5, mapSize: 2048, centre: '-0.2 1 -4.0', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const file = lessonFile(LESSON), old = JSON.parse(await fs.readFile(file, 'utf8')); if (old.steps.length !== STEPS.length) throw new Error(`${LESSON} has ${old.steps.length} steps, and there are acts for ${STEPS.length}`);
const plan = { steps: STEPS.map((s, i) => ({ number: i + 1, length: lengthOf(i + 1), clip: Object.fromEntries(LANGS.map((lang, l) => [lang, r2(HEARD[i][l])])), sung: SUNG(i + 1), means: meaning(i + 1), yours: yours(i + 1), ...s, game: game(i + 1) })) };
const play = { id: 'hathiPlay', build: 'gajraj', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
const steps = old.steps.map((was, i) => ({ duration: Math.round(lengthOf(i + 1) * 1000), script: was.script, ...(was.audio ? { audio: was.audio } : {}), show: [play.id] }));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Hindi poem "हाथी राजा कहाँ चले", a line a step, as one small film in a village lane in the last golden hour (app/stages/gajraj.json, app/src/builders/gajraj.js). ' +
    'Round the bend of the lane comes Hathi Raja, a young bull elephant with painted brow, bells and a gold crown; a girl asks him where he is going (हाथी), he swings his trunk and the children with him (सूँड), and she leads him home by his trunk (घर). There he eats halwa and puris (हलवा-पूरी), sits down on a chair that is too small (कुर्सी), and it creaks and folds under him, softly, so that all laugh (चर-चर); after the song of the whole class he goes, waving (टाटा). ' +
    'In steps 2, 3, 5 and 7 the girl asks and three cards come; each right answer lays a ladoo on his plate, and the right card answers by itself for a child who touches nothing. ' +
    'The lines are sung in Hindi in every language: when each word is sung stands in tools/build/hathi-times.json, and every act and the singing mouths go by that file. In English, Marathi and Odia the meaning is spoken after the sung line. ' +
    'The words said are kept from the lesson as it stands; layout and times come from tools/build/kavitahathi.js: change them there.',
  objects: [play],
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); first beat ${BEAT0}; ${path.relative(ROOT, stageFile(STAGE))}`);
