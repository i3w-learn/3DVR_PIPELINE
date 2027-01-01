#!/usr/bin/env node
/**
 * Lay out the Hindi rhyme "तितली रानी, बड़ी सयानी" as a small film in a flower
 * garden in the early morning, and write its place.
 *
 *   node tools/build/kavitatitli.js     writes app/stages/phulwari.json
 *                                       and app/lessons/hin-nur-kavita-titli.json
 *
 * The place and the play are app/src/builders/phulwari.js and its helpers (phulwari-*.js): a garden seen from the
 * height of a flower, a girl and a boy who lean in over it, and Titli Rani, a living butterfly (an Indian oakleaf: a
 * dry leaf when her wings are shut, deep blue and orange when they open). Each line is acted as it is sung:
 *
 *   1 hello      a dry leaf hangs on the twig; the sun finds it, and it opens: it is she. She bows        तितली रानी
 *   2 queen      she lifts off and climbs through the light; she turns, and dew becomes her crown         तितली
 *   3 clever     the boy's hands close on nothing: she tickles his cheek, and sits on the girl's still hand   सयानी
 *   4 wings      one wing opens before us, the sun behind it; its colours wake one after the other        पंख
 *   5 lovely     everybody loves her                                                                      प्यारे
 *   6 flower     from flower to flower                                                                    फूल
 *   7 nectar     her long tongue in the heart of a flower                                                 रस
 *   8 all        the whole rhyme twice, with a dance between
 *   9 bye        she and her friends rise into the sun                                                    टाटा
 *
 * THE LINES ARE SUNG in Hindi in every language (steps 2 to 8). When each word is sung stands in
 * tools/build/titli-times.json, which the song's own tool writes; every act, and how long a step runs, go by that file
 * and by the clips themselves (`ffprobe`). No second of the song stands here. In English, Marathi and Odia the meaning
 * is spoken after the sung line.
 *
 * What is said and its recordings are the lesson's own and are not changed here (checked below, step for step). No step
 * is shorter than it was. (The toy play before this one was app/stages/titlimanch.json with titlinatak.js; those files
 * are kept, no lesson uses them.)
 */

import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'hin-nur-kavita-titli';
const STAGE = 'phulwari';

/** The poem: what is said, the same in our letters, and what it means. */
const LINE = [
  { hi: 'तितली रानी, तितली रानी,', roman: 'Titli rani, titli rani,', means: 'Butterfly queen, butterfly queen,' },
  { hi: 'बड़ी सयानी, बड़ी सयानी।', roman: 'Badi sayaani, badi sayaani.', means: 'you are so clever, so clever.' },
  { hi: 'रंग-बिरंगे पंख तुम्हारे,', roman: 'Rang birange pankh tumhaare,', means: 'your wings are full of colours,' },
  { hi: 'लगते सबको प्यारे-प्यारे।', roman: 'Lagte sabko pyaare pyaare.', means: 'and everyone thinks they are lovely.' },
  { hi: 'फूल-फूल पर तुम मँडराती,', roman: 'Phool phool par tum mandraati,', means: 'you flutter from flower to flower,' },
  { hi: 'मीठा-मीठा रस पी जाती।', roman: 'Meetha meetha ras pee jaati.', means: 'and drink their sweet, sweet nectar.' },
];
const lineSay = (l) => ({ hi: l.hi, en: `${l.roman.replace(/[,.]$/, '')} — ${l.means}` });
const SAYS = [
  { hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: तितली रानी।', en: 'Hello kids! Let\'s say a Hindi poem: Titli rani — the butterfly queen!' },
  ...LINE.map(lineSay),
  {
    hi: 'अब सब मिलकर बोलो! तितली रानी, तितली रानी, बड़ी सयानी, बड़ी सयानी। रंग-बिरंगे पंख तुम्हारे, लगते सबको प्यारे-प्यारे। फूल-फूल पर तुम मँडराती, मीठा-मीठा रस पी जाती।',
    en: 'Now let\'s say it all together! Titli rani, titli rani, badi sayaani, badi sayaani. Rang birange pankh tumhaare, lagte sabko pyaare pyaare. Phool phool par tum mandraati, meetha meetha ras pee jaati.',
  },
  { hi: 'शाबाश बच्चो! टाटा, तितली रानी!', en: 'Well done, kids! Bye-bye, butterfly queen!' },
];

const LANGS = ['en', 'hi', 'mr', 'or'];
/** How long each step ran before: it never gets shorter than this. Seconds. */
const LEAST = [10.06, 8.5, 7.58, 7, 7, 7.58, 16, 22.22, 32];
const run = promisify(execFile);
/** How long the clip of step `n` (1 is the first) is in each language, in seconds. */
const CLIPS = await Promise.all(LEAST.map((_, i) => Promise.all(LANGS.map((lang) => run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s0${i + 1}.mp3`)]).then(({ stdout }) => Number(stdout))))));
const r2 = (n) => Math.round(n * 100) / 100;
const each = (...times) => Object.fromEntries(LANGS.map((lang, i) => [lang, r2(times[i])]));

/* ------------------------------------------------------------------ the song */

/** When each word is sung: { s02: { songEnds, words: [[word, from, to], …] }, …, s08: { …, beat, bar, firstBeat, music, lastChord } }, from the start of the step. */
const TIMES = JSON.parse(await fs.readFile(new URL('./titli-times.json', import.meta.url), 'utf8'));
const SUNG = (n) => TIMES[`s0${n}`]?.songEnds ?? 0, BEAT = TIMES.s08.beat;
/** The six lines: which act plays each, how many words it has, how far the mouth opens on each word. */
const LINES = [{ act: 'queen', loud: [0.7, 0.9, 0.7, 1] }, { act: 'clever', loud: [0.7, 1, 0.7, 1] }, { act: 'wings', loud: [0.9, 1, 0.8] }, { act: 'lovely', loud: [0.7, 0.8, 1] }, { act: 'flower', loud: [0.9, 0.6, 0.7, 1] }, { act: 'nectar', loud: [0.9, 1, 0.8, 0.8] }];
/** The song of one clip; `order` says which lines it sings, in turn. */
function song(clip, order) {
  const timed = TIMES[clip], need = order.reduce((sum, n) => sum + LINES[n].loud.length, 0); if (!timed || timed.words.length !== need) throw new Error(`titli-times.json: ${clip} needs ${need} sung words, has ${timed?.words.length ?? 0}`);
  const notes = [], lines = []; let next = 0; for (const n of order) { const { act, loud } = LINES[n], words = timed.words.slice(next, next + loud.length); next += loud.length; words.forEach(([, from, to], k) => notes.push([from, to, loud[k]])); lines.push({ act, from: words[0][1], to: words.at(-1)[2], words: words.map(([, from, to]) => [from, to]) }); }
  return { notes, lines };
}
/** When the meaning is spoken in step `n`, by language; in Hindi there is none, and the same moment is quiet. */
const MEANING_AFTER = 0.2;
const meaning = (n) => (SUNG(n) && n !== 8 ? { from: each(...LANGS.map(() => SUNG(n) + MEANING_AFTER)), to: each(...CLIPS[n - 1].map((v) => Math.max(v, SUNG(n) + MEANING_AFTER))) } : undefined);

/** How long the act of a step goes on after its line is over, before it is the child's turn. Seconds. */
const TELLS = [0, 0, 5.2, 6.8, 5.7, 7.2, 3.3, 7.0, 0, 0];
/** From when it is the child's turn in step `n`, for each language: after its clip, and after the act. */
const yours = (n) => each(...CLIPS[n - 1].map((clip) => Math.max(clip + 0.35, (SUNG(n) || clip) + TELLS[n])));
/** How long a step runs: the longest clip and the act; then the cards (2, 4, 6, 7), about seven seconds to choose, and the joy when it is right. */
const CARDS = [2, 4, 6, 7];
const lengthOf = (n) => { const clip = Math.max(...CLIPS[n - 1]), turn = Math.max(...Object.values(yours(n))), need = n === 1 ? clip + 3.6 : n === 3 ? turn + 9 : n === 5 ? turn : n === 8 ? Math.max(54.5, clip + 8.2) : CARDS.includes(n) ? turn + 1.35 + 6.8 + 4.2 : n === 9 ? /* time for the gold feather to sail down and to be held out */ 35 : clip; return Math.max(LEAST[n - 1], Math.ceil(need * 10) / 10); };

/* ----------------------------------------------------------------- the steps */

const wordOf = (n, k) => TIMES[`s0${n}`].words[k][1], line = (n, order) => song(`s0${n}`, order), eight = TIMES.s08, beat8 = (n) => r2(eight.firstBeat + n * eight.beat);
/** The word over the garden, the English word small under it, and the moment it comes. */
const named = (word, small, wordAt) => ({ word, small, wordAt });
/** Read off the four clips' own loudness: "titli rani" in step 1, "ta-ta" in step 9. */
const NAME = each(3.25, 3.6, 4.4, 5.85), BYE = each(2.25, 2.1, 2.15, 1.95);
/**
 * The game, "Open the buds" (app/src/builders/phulwari-khel.js): what is asked after a line, in few and easy words, written and not spoken. `cards`: which three
 * pictures of the sheet textures/titli_cards.jpg (tools/build/titli-cards.js; their names stand below in the same order), `right`: which of the three fits.
 */
const NAMES = {
  hi: ['तितली', 'मछली', 'गाय', 'पंख', 'पहिए', 'जूते', 'फूल', 'कुर्सी', 'गाड़ी', 'रस', 'चाय', 'दूध'],
  en: ['butterfly', 'fish', 'cow', 'wings', 'wheels', 'shoes', 'flower', 'chair', 'car', 'nectar', 'tea', 'milk'],
  mr: ['फुलपाखरू', 'मासा', 'गाय', 'पंख', 'चाके', 'बूट', 'फूल', 'खुर्ची', 'गाडी', 'रस', 'चहा', 'दूध'],
  or: ['ପ୍ରଜାପତି', 'ମାଛ', 'ଗାଈ', 'ଡେଣା', 'ଚକ', 'ଜୋତା', 'ଫୁଲ', 'ଚୌକି', 'ଗାଡ଼ି', 'ରସ', 'ଚା', 'କ୍ଷୀର'],
};
const AGAIN = { hi: 'अरे, फिर से देखो!', en: 'Hmm, look once more!', mr: 'अरे, पुन्हा बघ!', or: 'ଆରେ, ଆଉଥରେ ଦେଖ!' };
const ASK = {
  queen: { cards: [1, 0, 2], right: 1, hi: ['यहाँ कौन उड़ रही है?', 'हाँ! तितली रानी!'], en: ['Who is flying here?', 'Yes! Butterfly Queen!'], mr: ['इथे कोण उडत आहे?', 'हो! फुलपाखरू राणी!'], or: ['ଏଠି କିଏ ଉଡ଼ୁଛି?', 'ହଁ! ପ୍ରଜାପତି ରାଣୀ!'] },
  wings: { cards: [4, 5, 3], right: 2, hi: ['तितली किससे उड़ती है?', 'हाँ! अपने पंखों से!'], en: ['What does she fly with?', 'Yes! With her wings!'], mr: ['फुलपाखरू कशाने उडते?', 'हो! पंखांनी!'], or: ['ପ୍ରଜାପତି କେଉଁଥିରେ ଉଡ଼େ?', 'ହଁ! ଡେଣାରେ!'] },
  flower: { cards: [6, 8, 7], right: 0, hi: ['तितली कहाँ बैठती है?', 'हाँ! फूल पर!'], en: ['Where does she sit?', 'Yes! On a flower!'], mr: ['फुलपाखरू कुठे बसते?', 'हो! फुलावर!'], or: ['ପ୍ରଜାପତି କେଉଁଠି ବସେ?', 'ହଁ! ଫୁଲ ଉପରେ!'] },
  nectar: { cards: [10, 9, 11], right: 1, hi: ['तितली क्या पीती है?', 'हाँ! फूलों का रस!'], en: ['What does she drink?', 'Yes! Sweet nectar!'], mr: ['फुलपाखरू काय पिते?', 'हो! फुलांचा रस!'], or: ['ପ୍ରଜାପତି କ\'ଣ ପିଏ?', 'ହଁ! ଫୁଲର ରସ!'] },
};
const game = (act) => { const { cards, right, ...say } = ASK[act]; return { game: { cards, right, ...Object.fromEntries(Object.entries(say).map(([lang, [ask, yes]]) => [lang, { ask, yes, wrong: AGAIN[lang], names: NAMES[lang] }])) } }; };
/** Step 8: each line written up as it is sung, in two rows; its key word (true) is gold. */
const VERSE = {
  queen: { rows: [[['तितली', true], ['रानी,', false]], [['तितली', true], ['रानी,', false]]], small: 'Butterfly queen' },
  clever: { rows: [[['बड़ी', false], ['सयानी,', true]], [['बड़ी', false], ['सयानी।', true]]], small: 'so clever' },
  wings: { rows: [[['रंग-बिरंगे', false]], [['पंख', true], ['तुम्हारे,', false]]], small: 'wings of every colour' },
  lovely: { rows: [[['लगते', false], ['सबको', false]], [['प्यारे-प्यारे।', true]]], small: 'everyone loves them' },
  flower: { rows: [[['फूल-फूल', true], ['पर', false]], [['तुम', false], ['मँडराती,', false]]], small: 'from flower to flower' },
  nectar: { rows: [[['मीठा-मीठा', false]], [['रस', true], ['पी', false], ['जाती।', false]]], small: 'sweet, sweet nectar' },
};
const STEPS = [
  { act: 'hello', at: { name: NAME }, ...named('तितली रानी', 'Butterfly Queen', NAME) },
  { act: 'queen', ...line(2, [0]), ...named('तितली', 'butterfly', wordOf(2, 0)), ...game('queen') },
  { act: 'clever', ...line(3, [1]), ...named('सयानी', 'clever', wordOf(3, 1)) },
  { act: 'wings', ...line(4, [2]), ...named('पंख', 'wings', wordOf(4, 1)), ...game('wings') },
  { act: 'lovely', ...line(5, [3]), ...named('प्यारे', 'lovely', wordOf(5, 2)) },
  { act: 'flower', ...line(6, [4]), ...named('फूल', 'flower', wordOf(6, 0)), ...game('flower') },
  { act: 'nectar', ...line(7, [5]), ...named('रस', 'nectar', wordOf(7, 1)), ...game('nectar') },
  { act: 'all', ...line(8, [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]), first: eight.firstBeat, at: { music: eight.music.map((m) => m.map(beat8)), chord: eight.lastChord, ends: eight.songEnds } },
  { act: 'bye', at: { bye: BYE }, ...named('टाटा', 'bye-bye', BYE) },
];

/* ----------------------------------------------------------------- the place */

const stage = {
  id: STAGE,
  _comment:
    'A flower garden in the early morning, seen from the height of a flower, for the Hindi rhyme "तितली रानी". The flowers, the grass, the dew, what is far and soft, and everybody in it are all the play\'s own (app/src/builders/phulwari.js and its helpers). ' +
    'WRITTEN BY tools/build/kavitatitli.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.3, _comment: 'Only for a little shine in gold and in fine legs: the far green that is seen is the play\'s.' },
  sun: { position: '-3.2 4.6 3.4', color: '#fff0d8', intensity: 1.75, _comment: 'The soft light of the open sky from before and above, so that every face is clear. The low sun behind the garden is the play\'s own.' },
  light: { sky: '#e6efd2', ground: '#8f9a5a', intensity: 0.85 },
  fog: { color: '#b4c882', near: 6, far: 30 },
  shadows: true,
  shadow: { extent: 3.2, mapSize: 2048, centre: '0 1.0 -2.8', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const file = lessonFile(LESSON), old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null), tables = await loadTables(), { steps, add: step } = stepsFor(LESSON, tables, old);
const plan = { beat: BEAT, bar: eight.bar, verse: VERSE, steps: STEPS.map((s, i) => ({ number: i + 1, length: lengthOf(i + 1), yours: yours(i + 1), clip: each(...CLIPS[i]), sung: SUNG(i + 1), means: meaning(i + 1), ...s })) };
const play = { id: 'titliPlay', build: 'phulwari', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
SAYS.forEach((say, i) => step(say, Math.round(lengthOf(i + 1) * 1000), { show: [play.id] }));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Hindi rhyme "तितली रानी, बड़ी सयानी", a line a step, as one small film in a flower garden in the early morning, seen from the height of a flower (app/stages/phulwari.json, app/src/builders/phulwari.js). Titli Rani is a living butterfly, an Indian oakleaf: a dry leaf when her wings are shut, deep blue and orange when they open; a girl and a boy lean in over the flowers. ' +
    'A dry leaf on a twig opens in the sun, and it is she; she bows (तितली रानी); she climbs through the light, turns, and drops of dew become her crown (तितली); she slips out of the boy\'s hands, taps his nose, and sits on the girl\'s still hand: whoever is quiet may be near her (सयानी); one wing opens before the sun and its colours wake one after the other (पंख); then प्यारे, फूल, रस, the whole rhyme twice, and टाटा. ' +
    'The lines are sung in Hindi in every language; in English, Marathi and Odia the meaning is spoken after them. When each word is sung stands in tools/build/titli-times.json, and every act goes by that file. ' +
    'Words, layout and times come from tools/build/kavitatitli.js: change them there.',
  objects: [play],
  steps,
};

for (const [i, s] of steps.entries()) {
  const before = old?.steps?.[i]; if (before && (JSON.stringify(before.script) !== JSON.stringify(s.script) || before.audio !== s.audio)) throw new Error(`step ${i + 1} would change what is said`); if (s.duration < LEAST[i] * 1000 - 1) throw new Error(`step ${i + 1} would be shorter than it was`);
}
await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
