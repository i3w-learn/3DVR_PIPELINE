#!/usr/bin/env node
/**
 * Lay the "Our clothes" lesson out as one washing day in a courtyard, and write its place.
 *
 *   node tools/build/clothes.js     writes app/stages/poshak.json and app/lessons/evs-nur-clothes.json
 *
 * ## The cloth is the thing taught
 *
 * A courtyard in the hills with one big tree, and a clothes line across it. Each piece hangs there first, big, to be looked at and named; then the wind takes
 * it, a child stands in a swirl of petals, wears it, and does what it is for. The same courtyard lives through summer, winter and rain. A girl, her
 * brother and their mother live here. All of it is app/src/builders/poshak.js with its helpers (poshak-*.js); the clothes are sewn, painted and hung by
 * tools/build/poshak-*.js.
 *
 *   1  mother hangs up the washing, the children peep through it        CLOTHES
 *   2  the boy and his sister kick a ball                               T-SHIRT
 *   3  the girl turns, and it swings after her                          FROCK
 *   4  lamps and marigolds; he gives his sister a sweet                 KURTA
 *   5  long red silk in the wind, then mother in it                     SAREE
 *   6  with bags and water bottles; the bell                            UNIFORM
 *   7  the sun swells: light cotton, a hat, cool water                  SUMMER
 *   8  the first flake; they shiver                                     WINTER
 *   9  warm again: wool, a cap, a small snowman                         SWEATER
 *   10 the cloud, the first big drops; they run under the roof          RAIN
 *   11 out again, into the puddle                                       RAINCOAT
 *   12 the three seasons side by side, each with its clothes            CLOTHES
 *
 * After 4, 6, 7, 9 and 11 it is the child's turn: three pictures of these clothes, which one fits?
 *
 * When each word is spoken, in each of the four languages, stands in tools/build/clothes-times.json (`name`: the thing of the step is named; `act`: what it
 * is for); every act goes by that file. What is said and its recordings are the lesson's own: they are read out of the lesson file as it stands and written
 * back (checked below). No step is shorter than it was. (The low stand before this one was app/stages/kapdemanch.json with app/src/builders/kapdeplay.js;
 * those files are kept.)
 */
import { musicOf } from '../lib/lesson-music.js';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'evs-nur-clothes', STAGE = 'poshak', LANGS = ['en', 'hi', 'mr', 'or'];
/** What is said, in English: the lesson must agree. How long each step was before; it never gets shorter. */
const SAYS = ['Hello kids! Today we will learn about our clothes.', 'This is a T-shirt. We wear it when we play.', 'This is a frock. Girls wear a pretty frock.', 'This is a kurta. We wear a kurta on festivals.', 'This is a saree. Mother wears a saree.', 'This is a school uniform. We wear it to school.', 'In summer the sun is hot. We wear light cotton clothes.', 'In winter it is very cold, and snow falls.', 'We wear a warm sweater and a woollen cap.', 'In the rainy season it rains a lot.', 'We wear a raincoat and carry an umbrella.', 'We wear the right clothes for every season!'];
const LEAST = [7.5, 7.5, 7.5, 7.5, 7.5, 7.5, 8.5, 8.5, 8.5, 8.5, 8.5, 8];
const TIMES = JSON.parse(await fs.readFile(new URL('./clothes-times.json', import.meta.url), 'utf8')), at = (n) => TIMES[`s${String(n).padStart(2, '0')}`];
const run = promisify(execFile), CLIPS = await Promise.all(SAYS.map((_, i) => Promise.all(LANGS.map((lang) => run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`)]).then(({ stdout }) => Math.round(Number(stdout) * 100) / 100)))));

/**
 * The game, "Which clothes fit?" (app/src/builders/poshak-khel.js): what is asked after five of the lines, in few and easy words, written and not spoken.
 * `cards`: which three pictures of the sheet textures/poshak_cards.webp (tools/build/poshak-cards.js; their names stand below in the same order), `right`:
 * which of the three fits. The words for the clothes are those of the lesson's own sentences.
 */
const NAMES = {
  en: ['Kurta', 'Uniform', 'Raincoat', 'Saree', 'Woollen cap', 'Cotton shirt', 'Sweater', 'Mittens', 'T-shirt', 'Umbrella', 'Frock'],
  hi: ['कुर्ता', 'वर्दी', 'रेनकोट', 'साड़ी', 'ऊनी टोपी', 'सूती कमीज़', 'स्वेटर', 'दस्ताने', 'टी-शर्ट', 'छाता', 'फ्रॉक'],
  mr: ['कुर्ता', 'गणवेश', 'रेनकोट', 'साडी', 'लोकरीची टोपी', 'सुती शर्ट', 'स्वेटर', 'हातमोजे', 'टी-शर्ट', 'छत्री', 'फ्रॉक'],
  or: ['କୁର୍ତ୍ତା', 'ସ୍କୁଲ ପୋଷାକ', 'ରେନକୋଟ', 'ଶାଢ଼ୀ', 'ଉଲ ଟୋପି', 'ସୂତା ସାର୍ଟ', 'ସ୍ୱେଟର', 'ଦସ୍ତାନା', 'ଟି-ସାର୍ଟ', 'ଛତା', 'ଫ୍ରକ୍'],
};
const AGAIN = { en: 'Hmm, look once more!', hi: 'अरे, फिर से देखो!', mr: 'अरे, पुन्हा बघ!', or: 'ଆରେ, ଆଉଥରେ ଦେଖ!' };
const ASK = {
  kurta: { cards: [1, 0, 2], right: 1, en: ['What for the festival?', 'Yes! The kurta!'], hi: ['त्योहार पर क्या पहनें?', 'हाँ! कुर्ता!'], mr: ['सणाला काय घालायचं?', 'हो! कुर्ता!'], or: ['ପର୍ବରେ କ\'ଣ ପିନ୍ଧିବା?', 'ହଁ! କୁର୍ତ୍ତା!'] },
  uniform: { cards: [1, 3, 4], right: 0, en: ['What for school?', 'Yes! The uniform!'], hi: ['स्कूल में क्या पहनें?', 'हाँ! वर्दी!'], mr: ['शाळेत काय घालायचं?', 'हो! गणवेश!'], or: ['ସ୍କୁଲକୁ କ\'ଣ ପିନ୍ଧିବା?', 'ହଁ! ସ୍କୁଲ ପୋଷାକ!'] },
  summer: { cards: [6, 7, 5], right: 2, en: ['What when it is hot?', 'Yes! Light cotton!'], hi: ['गर्मी में क्या पहनें?', 'हाँ! सूती कमीज़!'], mr: ['उन्हाळ्यात काय घालायचं?', 'हो! सुती शर्ट!'], or: ['ଗ୍ରୀଷ୍ମରେ କ\'ଣ ପିନ୍ଧିବା?', 'ହଁ! ସୂତା ସାର୍ଟ!'] },
  sweater: { cards: [8, 6, 9], right: 1, en: ['What when it is cold?', 'Yes! The sweater!'], hi: ['सर्दी में क्या पहनें?', 'हाँ! स्वेटर!'], mr: ['थंडीत काय घालायचं?', 'हो! स्वेटर!'], or: ['ଶୀତରେ କ\'ଣ ପିନ୍ଧିବା?', 'ହଁ! ସ୍ୱେଟର!'] },
  raincoat: { cards: [2, 10, 4], right: 0, en: ['What when it rains?', 'Yes! The raincoat!'], hi: ['बारिश में क्या पहनें?', 'हाँ! रेनकोट!'], mr: ['पावसात काय घालायचं?', 'हो! रेनकोट!'], or: ['ବର୍ଷାରେ କ\'ଣ ପିନ୍ଧିବା?', 'ହଁ! ରେନକୋଟ!'] },
};
const game = (act) => { if (!ASK[act]) return {}; const { cards, right, ...say } = ASK[act]; return { game: { cards, right, ...Object.fromEntries(Object.entries(say).map(([lang, [ask, yes]]) => [lang, { ask, yes, wrong: AGAIN[lang], names: NAMES[lang] }])) } }; };

/** The steps. `yours`: when the child's turn begins (three cards; at least seven seconds to choose; the right one lights by itself 4.5 s before the end). `word`, `small`: what is printed on the cloth, and its Hindi; `hue`: the colour of its letters. */
const STEPS = [
  { act: 'hello', length: 9, word: 'CLOTHES', small: 'कपड़े', hue: '#b3261e' },
  { act: 'tshirt', length: 9.5, word: 'T-SHIRT', small: 'टी-शर्ट', hue: '#0e6f86' },
  { act: 'frock', length: 9.5, word: 'FROCK', small: 'फ्रॉक', hue: '#c01f5b' },
  { act: 'kurta', length: 21, yours: 8.2, word: 'KURTA', small: 'कुर्ता', hue: '#b4480c' },
  { act: 'saree', length: 10, word: 'SAREE', small: 'साड़ी', hue: '#9a1240' },
  { act: 'uniform', length: 21, yours: 8.2, word: 'UNIFORM', small: 'स्कूल की वर्दी', hue: '#1d3f86' },
  { act: 'summer', length: 23.2, yours: 10.3, word: 'SUMMER', small: 'गर्मी', hue: '#c8480a' },
  { act: 'winter', length: 10.5, word: 'WINTER', small: 'सर्दी', hue: '#1b4fa0' },
  { act: 'sweater', length: 22.6, yours: 9.6, word: 'SWEATER', small: 'स्वेटर', hue: '#b3161f' },
  { act: 'rain', length: 10, word: 'RAIN', small: 'बारिश', hue: '#1c4f7c' },
  { act: 'raincoat', length: 23, yours: 10.3, word: 'RAINCOAT', small: 'रेनकोट', hue: '#b06a00' },
  { act: 'all', length: 11, word: 'CLOTHES', small: 'कपड़े', hue: '#b3261e' },
];
const plan = { steps: STEPS.map((s, i) => ({ number: i + 1, ...s, length: Math.max(s.length, LEAST[i], Math.max(...CLIPS[i]) + 1), at: at(i + 1), ...game(s.act) })) };

const stage = {
  id: STAGE,
  _comment: 'A courtyard in the hills with one big tree, a painted wall and the veranda of a house, for "Our clothes". Everything that is seen is the play\'s own (app/src/builders/poshak.js and its helpers), because it lives through summer, winter and rain; the play also turns the colour, the strength and the direction of these lights with the season and puts them back when it ends. WRITTEN BY tools/build/clothes.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.6, _comment: 'Only for the soft light from all round and a little shine in eyes, brass and wet things: the sky that is seen is the play\'s.' },
  sun: { position: '-4.8 13.2 5.4', color: '#fff0cf', intensity: 3.7, _comment: 'Turned by the play from season to season.' },
  light: { sky: '#d9ecfb', ground: '#d0ad7c', intensity: 0.95 },
  fog: { color: '#cfe0ea', near: 40, far: 400 },
  shadows: true,
  shadow: { extent: 5.2, mapSize: 2048, centre: '0.2 0.6 -3.6', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const old = JSON.parse(await fs.readFile(lessonFile(LESSON), 'utf8')); if (old.steps.length !== SAYS.length) throw new Error(`${LESSON} has ${old.steps.length} steps, and there are ${SAYS.length} here`);
const play = { id: 'clothesPlay', build: 'poshak', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
const steps = old.steps.map((was, i) => { if (was.script.en !== SAYS[i]) throw new Error(`step ${i + 1}: the lesson says "${was.script.en}", and this says "${SAYS[i]}"`); return { duration: Math.round(plan.steps[i].length * 1000), script: was.script, audio: was.audio, show: [play.id] }; });

const lesson = {
  id: LESSON, template: 'identify', stage: STAGE, music: musicOf('evs-nur-clothes'),
  notes: 'Washing day in a courtyard in the hills: a girl, her brother and their mother. Each piece of clothing hangs on the line first, big, and is named; then the wind takes it, a child stands in a swirl of petals, wears it and does what it is for: T-SHIRT (they kick a ball), FROCK (she turns and it swings), KURTA (lamps, marigolds, a sweet for his sister), SAREE (long red silk, then mother in it), UNIFORM (bags and water bottles). Then the same courtyard lives through SUMMER (light cotton, a hat, cool water), WINTER (the first snow; SWEATER and cap, a small snowman) and RAIN (RAINCOAT and umbrella, the puddle), and at the end the three seasons stand side by side, each with its clothes. After five of the lines three pictures ask which clothes fit, and each right answer pins a small flag on the line. Clothes, people, tree, sun, clouds and puddle answer a touch. The name stands on a cloth on the same line, in large English letters with the Hindi word small under it. Covers the sheet\'s LKG GK "Our clothes" and UKG EVS "Seasons and clothes". Words, times and the place come from tools/build/clothes.js: change them there. What is said and its recordings are as they were.',
  objects: [play], steps,
};
for (const [i, s] of steps.entries()) if (s.duration < LEAST[i] * 1000) throw new Error(`step ${i + 1} would be shorter than it was`);
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`); await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); ${path.relative(ROOT, stageFile(STAGE))}`);
