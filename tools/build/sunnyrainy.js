#!/usr/bin/env node
/**
 * Lay the "sunny day and rainy day" lesson out as one unbroken afternoon in a village lane, and write its place.
 *
 *   node tools/build/sunnyrainy.js     writes app/stages/barkha.json and app/lessons/evs-nur-sunny-rainy.json
 *
 * ## The weather is the thing taught
 *
 * One village lane between rice fields, and one afternoon that never stops: sun, a great cloud that comes up over the hills, the first drops on
 * dry earth, full rain, light that breaks through, a rainbow. One number says what the weather is (app/src/builders/barkha-mausam.js), and sky,
 * light, wind, puddle, cloth and skin all follow it. Munia, her little brother Golu and their puppy live in it.
 *
 *   1  they sit on the clay wall and wave: here the sun, over there the rain        SUNNY DAY, RAINY DAY
 *   2  the sun through the banana leaves; they lift their faces into it             SUN
 *   3  the cap goes on, and its peak throws a shadow over his eyes                  CAP
 *   4  the wet washing steams, grows light and flutters                             CLOTHES
 *   5  the cloud comes; she gathers the washing, he and the puppy run               CLOUDS
 *   6  a drop on his nose, one on the leaf, a foot in the puddle                    RAIN
 *   7  the umbrella claps open; the puppy shakes itself                             UMBRELLA
 *   8  she turns in her shining raincoat                                            RAINCOAT
 *   9  the paper boat sails round the puddle                                        PAPER BOAT
 *   10 a frog comes along the wall and calls                                        FROG
 *   11 the rain thins, and the bow grows from one side to the other                 RAINBOW
 *   12 hand in hand into the puddle, in sun and rain together                       SUNNY DAY, RAINY DAY
 *
 * When each word is spoken, in each of the four languages, stands in tools/build/sunnyrainy-times.json; every act goes by that file. What is said and
 * its recordings are the lesson's own: they are read out of the lesson file as it stands and written back (checked below). No step is shorter than it was.
 */
import { musicOf } from '../lib/lesson-music.js';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'evs-nur-sunny-rainy', STAGE = 'barkha', LANGS = ['en', 'hi', 'mr', 'or'];
/** What is said, in English: the lesson must agree. How long each step was before; it never gets shorter. */
const SAYS = ['Hello kids! Today we will see a sunny day and a rainy day.', 'Look, the sun is shining. It is a sunny day!', 'On a sunny day, we wear a cap.', 'The sun dries our wet clothes.', 'Oh! Dark clouds are coming.', 'Now it is raining. Drip, drop, splash!', 'In the rain, we open an umbrella.', 'We can wear a raincoat, too.', 'Let us sail a paper boat in the puddle!', 'A frog hops in the rain. Croak, croak!', 'The rain stops. The sun comes out, and look, a rainbow!', 'A sunny day and a rainy day. Both are fun!'];
const LEAST = [7.5, 7.5, 7.5, 7.5, 7.5, 7.5, 7.5, 7.5, 10, 10, 9, 8];
const TIMES = JSON.parse(await fs.readFile(new URL('./sunnyrainy-times.json', import.meta.url), 'utf8')), at = (n) => TIMES[`s${String(n).padStart(2, '0')}`];
const run = promisify(execFile), CLIPS = await Promise.all(SAYS.map((_, i) => Promise.all(LANGS.map((lang) => run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`)]).then(({ stdout }) => Math.round(Number(stdout) * 100) / 100)))));
/**
 * The steps. `signs`: the word in the sky, its Hindi, and which spoken word brings it. `weather`: the one number of the weather (what it
 * means stands in app/src/builders/barkha-mausam.js) at moments of the step: a second, a spoken word, or a word and so much later. Each step
 * begins with the weather in which the last one ended, so the light has no cut.
 */
const STEPS = [
  { act: 'hello', signs: [{ word: 'SUNNY DAY', small: 'धूप वाला दिन', at: 'sunny' }, { word: 'RAINY DAY', small: 'बारिश वाला दिन', at: 'rainy', right: true }], weather: [[0, 0], [7.5, 0]] },
  { act: 'sun', signs: [{ word: 'SUN', small: 'सूरज', at: 'sun' }], weather: [[0, 0], [7.5, 0]] },
  { act: 'cap', tells: 5.6, signs: [{ word: 'CAP', small: 'टोपी', at: 'cap' }], weather: [[0, 0], [7.5, 0]] },
  { act: 'clothes', signs: [{ word: 'CLOTHES', small: 'कपड़े', at: 'clothes' }], weather: [[0, 0], [4.5, 0.02], [7.5, 0.5]] },
  { act: 'clouds', tells: 9.0, length: 11, signs: [{ word: 'CLOUDS', small: 'बादल', at: 'clouds' }], weather: [[0, 0.5], ['dark', 0.84], [2.3, 1.0], [4.2, 1.2], [5.6, 1.5], [8, 1.7], [11, 2.15]] },
  { act: 'rain', signs: [{ word: 'RAIN', small: 'बारिश', at: 'rain' }], weather: [[0, 2.15], ['rain', 2.55], ['splash', 3.0], [7.5, 3.0]] },
  { act: 'umbrella', tells: 6.6, signs: [{ word: 'UMBRELLA', small: 'छाता', at: 'umbrella' }], weather: [[0, 3], [7.5, 3]] },
  { act: 'raincoat', signs: [{ word: 'RAINCOAT', small: 'रेनकोट', at: 'raincoat' }], weather: [[0, 3], [7.5, 3.1]] },
  { act: 'boat', signs: [{ word: 'PAPER BOAT', small: 'कागज़ की नाव', at: 'boat' }], weather: [[0, 3.1], [3, 3.4], [10, 3.5]] },
  { act: 'frog', tells: 7.4, croak: 5.6, signs: [{ word: 'FROG', small: 'मेंढक', at: 'frog' }], weather: [[0, 3.5], [10, 3.6]] },
  { act: 'rainbow', tells: 8.0, signs: [{ word: 'RAINBOW', small: 'इंद्रधनुष', at: 'rainbow' }], weather: [[0, 3.6], ['stops', 4.05], [['sun', 0.4], 4.45], [['rainbow', -0.65], 4.8], [['rainbow', 0.4], 5.0], [9, 5.1]] },
  { act: 'both', signs: [{ word: 'SUNNY DAY', small: 'धूप वाला दिन', at: 'sunny' }, { word: 'RAINY DAY', small: 'बारिश वाला दिन', at: 'rainy', right: true }], weather: [[0, 5.1], ['rainy', 5.9], [8, 6]] },
];
/**
 * The game, "Little boats with a light" (app/src/builders/barkha-khel.js): what is asked after a line, in few and easy words, written and not spoken. `cards`: which three
 * pictures of the sheet textures/barkha_cards.webp (tools/build/barkha-cards.js; their names stand below in the same order), `right`: which of the three fits.
 */
const NAMES = {
  en: ['cap', 'umbrella', 'raincoat', 'rain', 'sun', 'stars', 'kite', 'frog', 'hen', 'cat', 'rainbow', 'moon', 'snow'],
  hi: ['टोपी', 'छाता', 'रेनकोट', 'बारिश', 'सूरज', 'तारे', 'पतंग', 'मेंढक', 'मुर्गी', 'बिल्ली', 'इंद्रधनुष', 'चाँद', 'बर्फ़'],
  mr: ['टोपी', 'छत्री', 'रेनकोट', 'पाऊस', 'सूर्य', 'तारे', 'पतंग', 'बेडूक', 'कोंबडी', 'मांजर', 'इंद्रधनुष्य', 'चंद्र', 'बर्फ'],
  or: ['ଟୋପି', 'ଛତା', 'ରେନକୋଟ', 'ବର୍ଷା', 'ସୂର୍ଯ୍ୟ', 'ତାରା', 'ଗୁଡ଼ି', 'ବେଙ୍ଗ', 'କୁକୁଡ଼ା', 'ବିଲେଇ', 'ଇନ୍ଦ୍ରଧନୁ', 'ଜହ୍ନ', 'ବରଫ'],
};
const AGAIN = { en: 'Hmm, look once more!', hi: 'अरे, फिर से देखो!', mr: 'अरे, पुन्हा बघ!', or: 'ଆରେ, ଆଉଥରେ ଦେଖ!' };
const ASK = {
  cap: { cards: [1, 0, 2], right: 1, en: ['What do we wear in the sun?', 'Yes! A cap!'], hi: ['धूप में हम क्या पहनते हैं?', 'हाँ! टोपी!'], mr: ['उन्हात आपण काय घालतो?', 'हो! टोपी!'], or: ['ଖରାରେ ଆମେ କ\'ଣ ପିନ୍ଧୁ?', 'ହଁ! ଟୋପି!'] },
  clouds: { cards: [3, 4, 5], right: 0, en: ['What do dark clouds bring?', 'Yes! Rain!'], hi: ['काले बादल क्या लाते हैं?', 'हाँ! बारिश!'], mr: ['काळे ढग काय आणतात?', 'हो! पाऊस!'], or: ['କଳା ବାଦଲ କ\'ଣ ଆଣେ?', 'ହଁ! ବର୍ଷା!'] },
  umbrella: { cards: [0, 6, 1], right: 2, en: ['What keeps us dry?', 'Yes! An umbrella!'], hi: ['बारिश में हम क्या खोलते हैं?', 'हाँ! छाता!'], mr: ['पावसात आपण काय उघडतो?', 'हो! छत्री!'], or: ['ବର୍ଷାରେ ଆମେ କ\'ଣ ଖୋଲୁ?', 'ହଁ! ଛତା!'] },
  frog: { cards: [8, 7, 9], right: 1, en: ['Who likes the rain?', 'Yes! The frog!'], hi: ['बारिश किसे पसंद है?', 'हाँ! मेंढक को!'], mr: ['पाऊस कोणाला आवडतो?', 'हो! बेडकाला!'], or: ['ବର୍ଷା କାହାକୁ ଭଲ ଲାଗେ?', 'ହଁ! ବେଙ୍ଗକୁ!'] },
  rainbow: { cards: [10, 11, 12], right: 0, en: ['What comes after the rain?', 'Yes! A rainbow!'], hi: ['बारिश के बाद क्या आता है?', 'हाँ! इंद्रधनुष!'], mr: ['पावसानंतर काय दिसते?', 'हो! इंद्रधनुष्य!'], or: ['ବର୍ଷା ପରେ କ\'ଣ ଦେଖାଯାଏ?', 'ହଁ! ଇନ୍ଦ୍ରଧନୁ!'] },
};
const game = (act) => { if (!ASK[act]) return {}; const { cards, right, ...say } = ASK[act]; return { game: { cards, right, ...Object.fromEntries(Object.entries(say).map(([lang, [ask, yes]]) => [lang, { ask, yes, wrong: AGAIN[lang], names: NAMES[lang] }])) } }; };
/** From when it is the child's turn: after the clip and after the act (`tells` seconds). How long such a step runs: the cards, about seven seconds to choose, and the joy when it is right. */
const yours = (i, tells) => Object.fromEntries(LANGS.map((l, q) => [l, Math.round(Math.max(CLIPS[i][q] + 0.35, tells) * 100) / 100])), asks = (i, tells) => Math.ceil((Math.max(...Object.values(yours(i, tells))) + 1.35 + 6.6 + 4.2) * 10) / 10;
const plan = { steps: STEPS.map(({ tells, ...s }, i) => ({ number: i + 1, ...s, ...game(s.act), ...(tells && { yours: yours(i, tells) }), length: Math.max(s.length ?? 0, LEAST[i], Math.max(...CLIPS[i]) + 1, tells ? asks(i, tells) : 0), at: at(i + 1) })) };
plan.steps.forEach((s, i) => { const next = plan.steps[i + 1]; if (next && Math.abs(next.weather[0][1] - s.weather.at(-1)[1]) > 1e-9) throw new Error(`the light would jump between steps ${i + 1} and ${i + 2}`); for (const w of [...s.signs.map((q) => q.at), ...s.weather.map(([a]) => (Array.isArray(a) ? a[0] : a)).filter((a) => typeof a === 'string')]) if (!s.at?.[w]) throw new Error(`step ${i + 1}: no time for the word "${w}"`); });

const stage = {
  id: STAGE,
  _comment: 'A village lane between rice fields, for "Sunny day and rainy day". Sky, hills, fields, house, water and everybody in it are the play\'s own (app/src/builders/barkha.js and its helpers), because they change with the weather; the play also turns the colour, the strength and the direction of these lights through the afternoon and puts them back when it ends. WRITTEN BY tools/build/sunnyrainy.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.3, _comment: 'Only for a little shine in eyes and wet things: the sky that is seen is the play\'s.' },
  sun: { position: '-5 6 1', color: '#ffe9c8', intensity: 3, _comment: 'Turned by the play with the weather.' },
  light: { sky: '#cfe0f4', ground: '#8f7a5a', intensity: 1.2 },
  fog: { color: '#c9d8e4', near: 200, far: 2000 },
  shadows: true, shadow: { extent: 4.4, mapSize: 2048, centre: '0.1 0.4 -3.2', contact: 0 },
  start: { position: '0 1.12 0', facing: 0 }, props: [],
};
const old = JSON.parse(await fs.readFile(lessonFile(LESSON), 'utf8')); if (old.steps.length !== SAYS.length) throw new Error(`${LESSON} has ${old.steps.length} steps, and there are ${SAYS.length} here`);
const play = { id: 'weatherPlay', build: 'barkha', contact: false, sound: 'frog.mp3', params: { plan: '' }, position: '0 0 0' };
const steps = old.steps.map((was, i) => { if (was.script.en !== SAYS[i]) throw new Error(`step ${i + 1}: the lesson says "${was.script.en}", and this says "${SAYS[i]}"`); return { duration: Math.round(plan.steps[i].length * 1000), script: was.script, audio: was.audio, show: [play.id] }; });
play.params.plan = JSON.stringify(plan);
const lesson = { id: LESSON, template: 'identify', stage: STAGE, music: musicOf('evs-nur-sunny-rainy'), notes: 'One afternoon in a village lane between rice fields, without a cut, and the weather is what is played: Munia, her little brother Golu and their puppy sit in the sun while it rains far away over the hills (SUNNY DAY, RAINY DAY); the sun shines through the banana leaves (SUN); the cap goes on and shades his eyes (CAP); the wet washing steams and dries (CLOTHES); a great cloud comes and the washing is gathered in (CLOUDS); a drop on the nose, one on the leaf, a foot in the puddle (RAIN); the umbrella claps open (UMBRELLA); she turns in her raincoat (RAINCOAT); the paper boat sails (PAPER BOAT); a frog hops along the wall and calls (FROG); the rain thins and the bow grows (RAINBOW); hand in hand they jump into the puddle (SUNNY DAY, RAINY DAY). The child can make the weather by touching it, and after five of the lines a card round sets a small paper boat with a light on the water. The place is app/stages/barkha.json, the play app/src/builders/barkha.js. When each word is spoken stands in tools/build/sunnyrainy-times.json. The words said are kept from the lesson as it stands; layout and times come from tools/build/sunnyrainy.js: change them there.', objects: [play], steps };
for (const [i, s] of steps.entries()) if (s.duration < LEAST[i] * 1000) throw new Error(`step ${i + 1} would be shorter than it was`);
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`); await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, lessonFile(LESSON))}: ${steps.map((s) => s.duration).join(' ')}`);
