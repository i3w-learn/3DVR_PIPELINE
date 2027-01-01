#!/usr/bin/env node
/**
 * Lay the UKG lesson "Sun, moon and earth" out: a girl and her grandfather on their roof in the evening, and the sky comes down to them.
 *
 *   node tools/build/sunmoonearth.js     writes app/stages/antriksh.json and app/lessons/evs-ukg-sun-moon-earth.json
 *
 * What is said and its recordings are the lesson's own and stay as they are; `least` is how long each step was, and none becomes shorter. WHEN each word is
 * said in each language stands in tools/build/sunmoonearth-times.json, read off the clips. Here: the names, where they stand, how long a step is, the place.
 * What is seen, and that it is true to nature: app/src/builders/antriksh.js and its helpers; `node tools/build/antriksh-true.mjs` asks it.
 * Pictures: tools/build/antriksh-pictures.js. The two people: tools/build/antriksh-make.js.
 *
 * Words in English and Hindi here; Marathi and Odia from raw/translations/.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'evs-ukg-sun-moon-earth', STAGE = 'antriksh', LANGS = ['en', 'hi', 'mr', 'or'], TIMES = JSON.parse(await fs.readFile(new URL('./sunmoonearth-times.json', import.meta.url), 'utf8'));
const HINDI = { SUN: 'सूरज', MOON: 'चाँद', EARTH: 'पृथ्वी', LIGHT: 'रोशनी', HEAT: 'गर्मी', INDIA: 'भारत', DAY: 'दिन', NIGHT: 'रात', 'FULL MOON': 'पूर्णिमा', 'HALF MOON': 'आधा चाँद', 'NEW MOON': 'अमावस्या' };
/** Where a name stands, in pixels of a screen of 1280 x 720: the middle of its upper edge. Over the two people the sky is calm. */
const PLACE = [1036, 66];
const one = (word, cue = 'word', more = {}) => ({ word, hindi: HINDI[word], cue, at: PLACE, ...more });
/** Sun, Earth and Moon each with its own name under it. */
const ROW = (sun, moon, earth, [a, b, c] = [156, 640, 424]) => [one('SUN', sun, { at: [a, 402], large: 0.58 }), one('MOON', moon, { at: [b, 402], large: 0.58 }), one('EARTH', earth, { at: [c, 402], large: 0.58 })];

const STEPS = [
  { words: ROW('sun', 'moon', 'earth'), least: 8.5, long: 9.0, say: { en: 'Hello kids! Today we will learn about the Sun, the Moon and the Earth.', hi: 'नमस्ते बच्चो! आज हम सूरज, चाँद और पृथ्वी के बारे में सीखेंगे।' } },
  { words: [one('SUN')], least: 8.0, long: 8.5, say: { en: 'This is the Sun. The Sun is a big ball of fire.', hi: 'यह सूरज है। सूरज आग का एक बड़ा गोला है।' } },
  { words: [one('SUN', 'word', { until: 'light' }), one('LIGHT', 'light', { until: 'heat' }), one('HEAT', 'heat')], least: 8.0, long: 9.2, say: { en: 'The Sun gives us light and heat.', hi: 'सूरज हमें रोशनी और गर्मी देता है।' } },
  { words: [one('EARTH')], least: 8.0, long: 9.0, say: { en: 'This is the Earth. We live on the Earth.', hi: 'यह पृथ्वी है। हम पृथ्वी पर रहते हैं।' } },
  { words: [one('INDIA', 'india')], least: 7.5, long: 8.4, say: { en: 'This is India. India is our country.', hi: 'यह भारत है। भारत हमारा देश है।' } },
  { words: [one('EARTH')], least: 9.5, long: 10.4, say: { en: 'The Earth spins round and round, all the time.', hi: 'पृथ्वी हर समय गोल-गोल घूमती रहती है।' } },
  { words: [one('DAY', 'day')], least: 9.0, long: 9.4, say: { en: 'The side of the Earth that faces the Sun has day.', hi: 'पृथ्वी का जो हिस्सा सूरज की ओर होता है, वहाँ दिन होता है।' } },
  { words: [one('NIGHT', 'night')], least: 8.5, long: 9.4, say: { en: 'The side away from the Sun has night.', hi: 'जो हिस्सा सूरज से दूर होता है, वहाँ रात होती है।' } },
  { words: [one('MOON')], least: 10.5, long: 11.2, say: { en: 'This is the Moon. The Moon goes round and round the Earth.', hi: 'यह चाँद है। चाँद पृथ्वी के चारों ओर घूमता है।' } },
  { words: [one('MOON')], least: 10.5, long: 11.0, say: { en: 'The Moon has no light of its own. The Sun\'s light makes it shine.', hi: 'चाँद की अपनी रोशनी नहीं होती। सूरज की रोशनी से चाँद चमकता है।' } },
  { words: [one('FULL MOON')], least: 9.0, long: 9.6, say: { en: 'When we see all of the Moon, it is a full moon.', hi: 'जब हमें पूरा चाँद दिखता है, उसे पूर्णिमा कहते हैं।' } },
  { words: [one('HALF MOON', 'half')], least: 9.0, long: 9.4, say: { en: 'On some nights, we see only half of the Moon.', hi: 'कुछ रातों को हमें आधा चाँद ही दिखता है।' } },
  { words: [one('NEW MOON')], least: 10.5, long: 10.8, say: { en: 'On some nights, we cannot see the Moon at all. This is the new moon.', hi: 'किसी रात चाँद बिल्कुल नहीं दिखता। इसे अमावस्या कहते हैं।' } },
  { words: ROW('light', 'goes', 'spin', [126, 650, 432]), least: 12.5, long: 13.0, say: { en: 'The Sun gives us light. The Earth spins. The Moon goes round the Earth. Well done, kids!', hi: 'सूरज हमें रोशनी देता है। पृथ्वी घूमती है। चाँद पृथ्वी के चारों ओर घूमता है। शाबाश बच्चो!' } },
];

/**
 * After five of the steps one thing is asked (antriksh-khel.js); it is written, never spoken. `wait`: how long after a word of the step (or after the voice, whichever is
 * later) the turn of the child begins. `cards`: the pictures, in the order of CARDS there.
 */
const NAME = { sun: ['Sun', 'सूरज', 'सूर्य', 'ସୂର୍ଯ୍ୟ'], moon: ['Moon', 'चाँद', 'चंद्र', 'ଜହ୍ନ'], lamp: ['Lamp', 'दीया', 'दिवा', 'ଦୀପ'], day: ['Day', 'दिन', 'दिवस', 'ଦିନ'], night: ['Night', 'रात', 'रात्र', 'ରାତି'], rain: ['Rain', 'बारिश', 'पाऊस', 'ବର୍ଷା'], kite: ['Kite', 'पतंग', 'पतंग', 'ଗୁଡ଼ି'], half: ['Half moon', 'आधा चाँद', 'अर्धा चंद्र', 'ଅଧା ଜହ୍ନ'], new: ['New moon', 'अमावस्या', 'अमावस्या', 'ଅମାବାସ୍ୟା'], full: ['Full moon', 'पूर्णिमा', 'पौर्णिमा', 'ପୂର୍ଣ୍ଣିମା'], earth: ['Earth', 'पृथ्वी', 'पृथ्वी', 'ପୃଥିବୀ'] };
const PICTURE = ['sun', 'moon', 'lamp', 'day', 'night', 'rain', 'kite', 'half', 'new', 'earth'], WRONG = ['Look again!', 'फिर से देखो!', 'पुन्हा बघा!', 'ପୁଣି ଦେଖ!'];
const GAME = {
  3: { wait: ['heat', 3.3], cards: ['lamp', 'sun', 'moon'], right: 1, ask: ['What gives us light and heat?', 'हमें रोशनी और गर्मी कौन देता है?', 'आपल्याला प्रकाश आणि उष्णता कोण देतो?', 'ଆମକୁ ଆଲୋକ ଓ ଉତ୍ତାପ କିଏ ଦିଏ?'], yes: ['Yes! The Sun!', 'हाँ! सूरज!', 'हो! सूर्य!', 'ହଁ! ସୂର୍ଯ୍ୟ!'] },
  7: { wait: ['day', 3.0], cards: ['day', 'night', 'rain'], right: 0, ask: ['The side that faces the Sun has …', 'सूरज की ओर वाले हिस्से में क्या होता है?', 'सूर्याकडच्या बाजूला काय असते?', 'ସୂର୍ଯ୍ୟ ଆଡ଼କୁ ଥିବା ପାଖରେ କ\'ଣ ହୁଏ?'], yes: ['Yes! Day!', 'हाँ! दिन!', 'हो! दिवस!', 'ହଁ! ଦିନ!'] },
  9: { wait: ['goes', 6.6], cards: ['kite', 'sun', 'moon'], right: 2, ask: ['What goes round the Earth?', 'पृथ्वी के चारों ओर कौन घूमता है?', 'पृथ्वीभोवती कोण फिरतो?', 'ପୃଥିବୀ ଚାରିପଟେ କିଏ ଘୂରେ?'], yes: ['Yes! The Moon!', 'हाँ! चाँद!', 'हो! चंद्र!', 'ହଁ! ଜହ୍ନ!'] },
  11: { wait: ['word', 3.0], cards: ['half', 'full', 'new'], right: 1, ask: ['Which is the full moon?', 'पूर्णिमा का चाँद कौन-सा है?', 'पौर्णिमेचा चंद्र कोणता?', 'ପୂର୍ଣ୍ଣିମାର ଜହ୍ନ କେଉଁଟି?'], yes: ['Yes! Full moon!', 'हाँ! पूर्णिमा!', 'हो! पौर्णिमा!', 'ହଁ! ପୂର୍ଣ୍ଣିମା!'] },
  14: { wait: ['done', 3.2], cards: ['moon', 'sun', 'earth'], right: 2, ask: ['Which one do we live on?', 'हम किस पर रहते हैं?', 'आपण कशावर राहतो?', 'ଆମେ କେଉଁଠି ରହୁ?'], yes: ['Yes! The Earth!', 'हाँ! पृथ्वी!', 'हो! पृथ्वी!', 'ହଁ! ପୃଥିବୀ!'] },
};
/** When the voice ends, in seconds, in each language; the child has at least this long to choose (the cards rise, there is time to look, and then the right one lights by itself). */
const ENDS = { 3: [2.97, 3.45, 3.51, 3.99], 7: [4.12, 4.61, 5.18, 5.12], 9: [5.18, 4.31, 4.13, 4.21], 11: [4.13, 4.42, 5.26, 5.24], 14: [7.5, 8.99, 7.45, 9.55] }, PLAY = 1.35 + 5.4 + 4.5;
const byLang = (l) => Object.fromEntries(LANGS.map((n, q) => [n, l[q]])), games = STEPS.map((_, i) => { const g = GAME[i + 1]; if (!g) return {}; const at = TIMES[`s${String(i + 1).padStart(2, '0')}`], yours = byLang(LANGS.map((n, q) => Math.round(Math.max(ENDS[i + 1][q] + 0.5, at[g.wait[0]][n] + g.wait[1]) * 100) / 100)); return { yours, game: { right: g.right, cards: g.cards.map((c) => PICTURE.indexOf(c === 'full' ? 'moon' : c)), ...byLang(LANGS.map((_, q) => ({ ask: g.ask[q], yes: g.yes[q], wrong: WRONG[q], names: g.cards.map((c) => NAME[c][q]) }))) }, needs: Math.max(...Object.values(yours)) + PLAY }; });

const plan = { steps: STEPS.map(({ words, long, least }, i) => ({ words, length: Math.round(10 * Math.max(long, least, games[i].needs ?? 0)) / 10, at: { ...TIMES[`s${String(i + 1).padStart(2, '0')}`], ...(i === 8 ? { turn: games[i].yours } : {}) }, ...(games[i].game ? { yours: games[i].yours, game: games[i].game } : {}) })) };

const stage = {
  id: STAGE,
  _comment: 'A roof terrace over a small Indian town in the evening, under the Milky Way, for the lesson about the Sun, the Moon and the Earth. All that is seen is the lesson\'s own (app/src/builders/antriksh.js and its helpers). WRITTEN BY tools/build/sunmoonearth.js: change the place there, not here.',
  sky: { hdri: 'antriksh.jpg', intensity: 0.75, _comment: 'The same evening all round, for the soft light from it and for the shine in brass and eyes.' },
  sun: { position: '-6 1.6 3', color: '#ffc78c', intensity: 2.8, _comment: 'The play moves it: it stands where the Sun of the lesson stands.' },
  light: { sky: '#8c9be6', ground: '#a8765a', intensity: 0.95 },
  fog: { color: '#1a2150', near: 30, far: 90 },
  shadows: true,
  shadow: { extent: 1.9, mapSize: 1024, centre: '1.1 0.7 -1.7', contact: 0 },
  start: { position: '0 1.02 0', facing: 0 },
  props: [],
};

const file = lessonFile(LESSON), old = JSON.parse(await fs.readFile(file, 'utf8')); old.steps.forEach((s, i) => { s.duration = STEPS[i].least * 1000; /* the length is set here, not kept from the last time */ }); const { steps, add } = stepsFor(LESSON, await loadTables(), old);
for (const [i] of STEPS.entries()) for (const lang of LANGS) await fs.access(path.join(AUDIO_DIR, lang, `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`));
const play = { id: 'skyPlay', build: 'antriksh', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
STEPS.forEach(({ say }, i) => add(say, Math.round(plan.steps[i].length * 1000), { show: [play.id] }));
const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('evs-ukg-sun-moon-earth'),
  notes:
    'A girl of six, Tara, and her grandfather on the roof of their house in the evening, over a small town and under the Milky Way (app/stages/antriksh.json, app/src/builders/antriksh.js). They look up, and the sky comes down to them: Sun, Earth and Moon float in the dark over the terrace and light their faces. ' +
    'The Sun alone, with loops of fire at "ball of fire"; its light runs to the Earth, and the two warm their hands in its heat; the Earth from near, with one warm light where we live; India turned to face us, under a soft warm light and with no border drawn; three calm turns, west to east, and the girl turns with it; the side towards the Sun has day, bright and with a kite over our country; then the same Earth turns away from the Sun and has night, with the lights of its towns; the Moon, near, and then twice round the Earth; the Moon dark until the Sun\'s light reaches it. ' +
    'Full, half and new moon: the Moon over the roofs shows how it looks, the small Sun, Earth and Moon beside it show why. Last, all three again at their names. After steps 3, 7, 9, 11 and 14 one thing is asked with three cards, and each right one lights a lamp on the wall. ' +
    'Light is true at every moment: there is one Sun, and what is lit follows from where things stand (tools/build/antriksh-true.mjs asks it in every step and language). Not true to nature, as in every such model: how large the three are beside each other, and how far apart. ' +
    'Earth and Moon are pictures of NASA; see docs/CREDITS.md. Words, places and times come from tools/build/sunmoonearth.js and tools/build/sunmoonearth-times.json: change them there.',
  objects: [play],
  steps,
};
for (const [i, s] of steps.entries()) { const was = old.steps[i]; if (JSON.stringify(was.script) !== JSON.stringify(s.script) || was.audio !== s.audio) throw new Error(`step ${i + 1} would change what is said`); if (s.duration < STEPS[i].least * 1000 - 1) throw new Error(`step ${i + 1} would be shorter than it was`); }
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
