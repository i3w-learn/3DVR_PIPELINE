#!/usr/bin/env node
/**
 * Lay the "day and night" lesson out as one whole day by a small lake in the mountains, and write its place.
 *
 *   node tools/build/daynight.js     writes app/stages/jheel.json and app/lessons/evs-nur-day-night.json
 *
 * ## The light is the thing taught
 *
 * One place, and one day that never stops: from the first grey before the sun to the next morning. The child looks south
 * over the lake: the sun comes up on the left behind a low ridge, stands high at noon, goes down on the right into its own
 * path of light; then the blue hour, the night with the moon and the stars, and morning again. The sky stands twice, above
 * and in the water. All of it is app/src/builders/jheel.js with its helpers (jheel-*.js); how the light of each hour is
 * made stands in jheel-hours.js.
 *
 * A girl and her little brother live here, with a calf and a rooster; a lotus on the lake is open by day and shut at night.
 *
 *   1  before dawn, wrapped in one shawl on the steps of the veranda, they wait     DAY AND NIGHT
 *   2  the sun lifts over the ridge, the mist glows, the rooster crows              MORNING
 *   3  its light walks over the land and gives everything its colour                SUN
 *   4  the wide blue sky, clouds, a kite far up                                     DAY
 *   5  they play with a ball and the calf by the shore                              PLAY
 *   6  the sun goes down, the birds fly home, the lamps are lit                     EVENING
 *   7  the blue falls, the window glows                                             NIGHT
 *   8  the moon rises over the ridge                                                MOON
 *   9  the stars come out, one by one, then thousands                               STARS
 *   10 they sleep                                                                   SLEEP
 *   11 the night runs out, and the first ray wakes the girl                         MORNING
 *
 * `from`, `to`: the hour at the start and at the end of a step (jheel-hours.js says what the numbers mean); `keys` are
 * moments between them. The hour only ever goes on, and each step begins where the last one ended, so the light has no cut.
 *
 * When each word is spoken, in each of the four languages, stands in tools/build/daynight-times.json; every act goes by
 * that file. What is said and its recordings are the lesson's own: they are read out of the lesson file as it stands and
 * written back (checked below). No step is shorter than it was. (The toy hill before this one was app/stages/dinraat.json
 * with app/src/builders/dinraat.js; those files are kept.)
 */
import { musicOf } from '../lib/lesson-music.js';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'evs-nur-day-night', STAGE = 'jheel', LANGS = ['en', 'hi', 'mr', 'or'];
/** What is said, in English: the lesson must agree. How long each step was before; it never gets shorter. */
const SAYS = ['Hello kids! Today we will learn about day and night.', 'This is morning. The sun comes up.', 'This is the sun. The sun gives us light.', 'It is day. The sky is bright and blue.', 'In the day, we play.', 'This is evening. The sun goes down.', 'This is night. The sky is dark.', 'This is the moon. The moon shines at night.', 'These are the stars. The stars twinkle.', 'At night, we sleep.', 'Night goes, and the morning comes again!'];
const LEAST = [7, 9, 7.5, 7.5, 8.5, 9.5, 7.5, 7.5, 7.5, 8, 10.5];
const TIMES = JSON.parse(await fs.readFile(new URL('./daynight-times.json', import.meta.url), 'utf8')), at = (n) => TIMES[`s${String(n).padStart(2, '0')}`];
const run = promisify(execFile), CLIPS = await Promise.all(SAYS.map((_, i) => Promise.all(LANGS.map((lang) => run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`)]).then(({ stdout }) => Math.round(Number(stdout) * 100) / 100)))));

/**
 * How the day ends, in seconds from the moment where "we play" goes over into "this is evening": in the last two and a half
 * seconds of the play (the round is over then, no word and no card is up) the sun goes on to late afternoon; when EVENING
 * is said the light is golden and the sun low over the ridge; at "the sun goes down" one sees it sink, and go behind.
 * One line through both steps, so the light has no corner where they meet.
 */
const DUSK = [[-20.9, 0.42], [-6, 0.585], [-2.5, 0.64], [0, 0.905], [0.5, 0.932], [2.2, 0.949], [5.4, 0.978], [8.4, 1.004], [13, 1.045]];

/** The steps. `word`, `small`: the word in the sky and its Hindi; `wordAt`: which spoken word brings it. */
const STEPS = [
  { act: 'wait', length: 10.5, from: -0.115, to: -0.052, word: 'DAY AND NIGHT', small: 'दिन और रात', wordAt: 'day' },
  { act: 'morning', length: 11.5, from: -0.052, to: 0.062, sunrise: 'sun', word: 'MORNING', small: 'सुबह', wordAt: 'morning' },
  { act: 'sun', length: 10.5, tells: 7.2, from: 0.062, to: 0.15, word: 'SUN', small: 'सूरज', wordAt: 'sun' },
  { act: 'day', length: 10.5, from: 0.15, to: 0.42, word: 'DAY', small: 'दिन', wordAt: 'day' },
  { act: 'play', length: 12.5, tells: 8.7, from: 0.42, to: 0.905, dusk: 'before', word: 'PLAY', small: 'खेलना', wordAt: 'play' },
  { act: 'evening', length: 13, from: 0.905, to: 1.045, dusk: 'after', word: 'EVENING', small: 'शाम', wordAt: 'evening' },
  { act: 'night', length: 10.5, from: 1.045, to: 1.25, hours: [[0, 1.045], [2.6, 1.13], [5, 1.185], [10.5, 1.25]], word: 'NIGHT', small: 'रात', wordAt: 'night' },
  { act: 'moon', length: 10.5, tells: 6.6, from: 1.25, to: 1.45, hours: [[0, 1.25], [0.5, 1.262], [2.4, 1.3], [5.5, 1.37], [18, 1.45]], word: 'MOON', small: 'चाँद', wordAt: 'moon' },
  { act: 'stars', length: 11.5, from: 1.45, to: 1.56, hours: [[0, 1.45], [0.6, 1.455], [5, 1.53], [11.5, 1.56]], word: 'STARS', small: 'तारे', wordAt: 'stars' },
  { act: 'sleep', length: 11, tells: 6.4, from: 1.56, to: 1.66, word: 'SLEEP', small: 'सोना', wordAt: 'sleep' },
  { act: 'again', length: 14, from: 1.66, to: 2.055, hours: [[0, 1.66], [0.55, 1.735], [1.7, 1.93], [3.2, 1.972], [4.7, 1.998], [6.6, 2.02], [14, 2.055]], word: 'MORNING', small: 'सुबह', wordAt: 'morning' },
];
/**
 * The game, "Light the lamps" (app/src/builders/jheel-khel.js): what is asked after a line, in few and easy words, written and not spoken. `cards`: which
 * three pictures of the sheet textures/jheel_cards.jpg (tools/build/jheel-cards.js; their names stand below in the same order), `right`: which of the three fits.
 */
const NAMES = {
  en: ['sun', 'moon', 'lamp', 'day', 'night', 'rain', 'rainbow', 'sleep', 'ball', 'kite'],
  hi: ['सूरज', 'चाँद', 'दीया', 'दिन', 'रात', 'बारिश', 'इंद्रधनुष', 'सोना', 'गेंद', 'पतंग'],
  mr: ['सूर्य', 'चंद्र', 'दिवा', 'दिवस', 'रात्र', 'पाऊस', 'इंद्रधनुष्य', 'झोप', 'चेंडू', 'पतंग'],
  or: ['ସୂର୍ଯ୍ୟ', 'ଜହ୍ନ', 'ଦୀପ', 'ଦିନ', 'ରାତି', 'ବର୍ଷା', 'ଇନ୍ଦ୍ରଧନୁ', 'ଶୋଇବା', 'ବଲ୍', 'ଗୁଡ଼ି'],
};
const AGAIN = { en: 'Hmm, look once more!', hi: 'अरे, फिर से देखो!', mr: 'अरे, पुन्हा बघ!', or: 'ଆରେ, ଆଉଥରେ ଦେଖ!' };
const ASK = {
  sun: { cards: [1, 0, 2], right: 1, en: ['What gives us light in the day?', 'Yes! The sun!'], hi: ['दिन में रोशनी कौन देता है?', 'हाँ! सूरज!'], mr: ['दिवसा उजेड कोण देतो?', 'हो! सूर्य!'], or: ['ଦିନରେ ଆମକୁ ଆଲୁଅ କିଏ ଦିଏ?', 'ହଁ! ସୂର୍ଯ୍ୟ!'] },
  play: { cards: [3, 4, 5], right: 0, en: ['When do we play?', 'Yes! In the day!'], hi: ['हम कब खेलते हैं?', 'हाँ! दिन में!'], mr: ['आपण कधी खेळतो?', 'हो! दिवसा!'], or: ['ଆମେ କେବେ ଖେଳୁ?', 'ହଁ! ଦିନରେ!'] },
  moon: { cards: [0, 6, 1], right: 2, en: ['What shines at night?', 'Yes! The moon!'], hi: ['रात में क्या चमकता है?', 'हाँ! चाँद!'], mr: ['रात्री काय चमकते?', 'हो! चंद्र!'], or: ['ରାତିରେ କ\'ଣ ଚମକେ?', 'ହଁ! ଜହ୍ନ!'] },
  sleep: { cards: [8, 7, 9], right: 1, en: ['What do we do at night?', 'Yes! We sleep!'], hi: ['रात में हम क्या करते हैं?', 'हाँ! हम सोते हैं!'], mr: ['रात्री आपण काय करतो?', 'हो! आपण झोपतो!'], or: ['ରାତିରେ ଆମେ କ\'ଣ କରୁ?', 'ହଁ! ଆମେ ଶୋଉ!'] },
};
const game = (act) => { if (!ASK[act]) return {}; const { cards, right, ...say } = ASK[act]; return { game: { cards, right, ...Object.fromEntries(Object.entries(say).map(([lang, [ask, yes]]) => [lang, { ask, yes, wrong: AGAIN[lang], names: NAMES[lang] }])) } }; };
/** From when it is the child's turn: after the clip and after the act (`tells` seconds). How long such a step runs: the cards, about seven seconds to choose, and the joy when it is right. */
const yours = (i, tells) => Object.fromEntries(LANGS.map((l, q) => [l, Math.round(Math.max(CLIPS[i][q] + 0.35, tells) * 100) / 100])), asks = (i, tells) => Math.ceil((Math.max(...Object.values(yours(i, tells))) + 1.35 + 6.6 + 4.2) * 10) / 10;
const plan = { steps: STEPS.map(({ wordAt, tells, ...s }, i) => ({ number: i + 1, ...s, ...game(s.act), ...(tells && { yours: yours(i, tells) }), length: Math.max(s.length, LEAST[i], Math.max(...CLIPS[i]) + 1, tells ? asks(i, tells) : 0), clip: Object.fromEntries(LANGS.map((l, q) => [l, CLIPS[i][q]])), at: at(i + 1), wordAt: at(i + 1)[wordAt] })) };
for (const s of plan.steps) if (s.dusk) { const from = s.dusk === 'before' ? s.length : 0; s.line = DUSK.map(([t, hour]) => [Math.round((t + from) * 100) / 100, hour]); delete s.dusk; if (from ? Math.abs(s.line[0][0]) > 0.01 : s.length !== DUSK.at(-1)[0]) throw new Error(`step ${s.number} is ${s.length} seconds long: the line of the dusk no longer fits`); }
plan.steps.forEach((s, i) => { const next = plan.steps[i + 1]; if (next && Math.abs(next.from - s.to) > 1e-9) throw new Error(`the light would jump between steps ${i + 1} and ${i + 2}`); });

const stage = {
  id: STAGE,
  _comment: 'A small lake below a hill house in the mountains, for "Day and night". Sky, lake, woods, house and everybody in it are the play\'s own (app/src/builders/jheel.js and its helpers), because they change with the hour; the play also turns the colour, the strength and the direction of these lights through the day and puts them back when it ends. WRITTEN BY tools/build/daynight.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.3, _comment: 'Only for a little shine in brass, eyes and wet things: the sky that is seen is the play\'s.' },
  sun: { position: '-4 5 1.5', color: '#ffe2bd', intensity: 2, _comment: 'Turned by the play from hour to hour.' },
  light: { sky: '#cfdcf0', ground: '#8f8a6a', intensity: 0.85 },
  fog: { color: '#c9d4dc', near: 40, far: 400 },
  shadows: true,
  shadow: { extent: 4.2, mapSize: 2048, centre: '0.5 0.4 -3.5', contact: 0 },
  start: { position: '0.2 1.12 -0.95', facing: 0 },
  props: [],
};

const old = JSON.parse(await fs.readFile(lessonFile(LESSON), 'utf8')); if (old.steps.length !== SAYS.length) throw new Error(`${LESSON} has ${old.steps.length} steps, and there are ${SAYS.length} here`);
/** The rooster's crow is the play's own sound: it asks for it at the moment it always came. */
const play = { id: 'dayPlay', build: 'jheel', contact: false, sound: 'rooster.mp3', params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
const steps = old.steps.map((was, i) => { if (was.script.en !== SAYS[i]) throw new Error(`step ${i + 1}: the lesson says "${was.script.en}", and this says "${SAYS[i]}"`); return { duration: Math.round(plan.steps[i].length * 1000), script: was.script, audio: was.audio, show: [play.id] }; });
steps.forEach((s, i) => { const p = plan.steps[i]; p.length = s.duration / 1000; if (p.hours && (p.hours[0][1] !== p.from || p.hours.at(-1)[1] !== p.to || p.hours.at(-1)[0] > p.length)) throw new Error(`step ${i + 1}: its hours do not go from ${p.from} to ${p.to} within ${p.length} s`); }); play.params.plan = JSON.stringify(plan);

const lesson = {
  id: LESSON, template: 'identify', stage: STAGE, music: musicOf('evs-nur-day-night'),
  notes: 'One whole day by a small lake below a hill house in the mountains, without a cut: before dawn a girl and her little brother sit in one shawl and wait for the light (DAY AND NIGHT); the sun lifts over the ridge, the mist glows, the rooster crows and the lotus opens (MORNING); its light walks over the land and gives everything its colour (SUN); a wide blue sky with clouds and a kite (DAY); they play with a ball and their calf by the shore (PLAY); the sun goes down into its path of light (EVENING); the blue falls and the window glows (NIGHT); the moon makes a silver road (MOON); the stars (STARS); they sleep (SLEEP); and the first ray wakes the girl (MORNING). The sky stands twice, above and in the water. The place is app/stages/jheel.json, the play app/src/builders/jheel.js. When each word is spoken stands in tools/build/daynight-times.json. The words said are kept from the lesson as it stands; layout and times come from tools/build/daynight.js: change them there.',
  objects: [play], steps,
};
for (const [i, s] of steps.entries()) if (s.duration < LEAST[i] * 1000) throw new Error(`step ${i + 1} would be shorter than it was`);
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`); await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); ${path.relative(ROOT, stageFile(STAGE))}`);
