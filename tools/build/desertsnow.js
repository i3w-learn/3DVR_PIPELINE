#!/usr/bin/env node
/**
 * Animals of the hot desert and the cold snow as one journey, and its place.
 *
 *   node tools/build/desertsnow.js   writes app/stages/yatra.json and app/lessons/gk-lkg-desert-snow-animals.json
 *
 * The place and the play are app/src/builders/yatra.js and its helpers; what happens at which word stands in yatra-natak.js, and when each word is said, in four languages,
 * in tools/build/desertsnow-times.json and nowhere else. The bodies of the animals are kneaded by tools/build/yatra-shapes.js.
 *
 * (An older play of this lesson, on the page desertsnow.json, is still in the history of this tool; the lesson no longer uses it.)
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia come from raw/translations/. A clip is named after its step (gk-lkg-desert-snow-animals-s03.mp3).
 */
import { musicOf } from '../lib/lesson-music.js';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'gk-lkg-desert-snow-animals';
const STAGE = 'yatra';
const LANGS = ['en', 'hi', 'mr', 'or'];

/** What is said, the act that plays it, the word that stands in the picture, the least a step lasts (seconds); `cold`: written in blue. */
const STEPS = [
  { act: 'desert', least: 10.6, word: ['DESERT', 'रेगिस्तान'], say: { en: "Hello kids! This is a hot desert. Let us meet the animals that live here.", hi: "नमस्ते बच्चो! यह गरम रेगिस्तान है। चलो, यहाँ रहने वाले जानवरों से मिलें।" } },
  { act: 'camel', least: 23, word: ['CAMEL', 'ऊँट'], say: { en: "This is a camel. It can walk for many days without water.", hi: "यह ऊँट है। यह बिना पानी पिए कई दिन चल सकता है।" } },
  { act: 'fox', least: 23.4, word: ['DESERT FOX', 'लोमड़ी'], say: { en: "This is a desert fox. It sleeps in the day and comes out at night.", hi: "यह रेगिस्तानी लोमड़ी है। यह दिन में सोती है और रात को बाहर आती है।" } },
  { act: 'lizard', least: 10.8, word: ['LIZARD', 'छिपकली'], say: { en: "This is a lizard. It runs very fast on the hot sand.", hi: "यह छिपकली है। यह गरम रेत पर बहुत तेज़ दौड़ती है।" } },
  { act: 'snake', least: 16.6, word: ['SNAKE', 'साँप'], say: { en: "This is a snake. It hides near the rocks to stay cool.", hi: "यह साँप है। यह ठंडक के लिए चट्टानों के पास छिपता है।" } },
  { act: 'snow', least: 9.6, word: ['SNOW', 'बर्फ़'], cold: true, say: { en: "Now we are in the cold snow. Brr! Let us meet the animals that live here.", hi: "अब हम ठंडी बर्फ़ में हैं। ब्रर्र! चलो, यहाँ रहने वाले जानवरों से मिलें।" } },
  { act: 'bear', least: 22, word: ['POLAR BEAR', 'ध्रुवीय भालू'], cold: true, say: { en: "This is a polar bear. Its thick white fur keeps it warm.", hi: "यह ध्रुवीय भालू है। इसका घना सफ़ेद फ़र इसे गरम रखता है।" } },
  { act: 'penguin', least: 27.6, word: ['PENGUIN', 'पेंगुइन'], cold: true, say: { en: "This is a penguin. It cannot fly, but it swims very well.", hi: "यह पेंगुइन है। यह उड़ नहीं सकता, पर बहुत अच्छा तैरता है।" } },
  { act: 'yak', least: 12.6, word: ['YAK', 'याक'], cold: true, say: { en: "This is a yak. Its long hair keeps it warm in the mountains.", hi: "यह याक है। इसके लंबे बाल इसे पहाड़ों में गरम रखते हैं।" } },
  { act: 'leopard', least: 10.2, word: ['SNOW LEOPARD', 'हिम तेंदुआ'], cold: true, say: { en: "This is a snow leopard. It lives high up in the snowy mountains.", hi: "यह हिम तेंदुआ है। यह ऊँचे बर्फ़ीले पहाड़ों में रहता है।" } },
  { act: 'goat', least: 14.2, word: ['MOUNTAIN GOAT', 'पहाड़ी बकरी'], cold: true, say: { en: "This is a mountain goat. It climbs the steep rocks.", hi: "यह पहाड़ी बकरी है। यह खड़ी चट्टानों पर चढ़ती है।" } },
  { act: 'both', least: 38.4, word: ['HOT AND COLD', 'गरम और ठंडा'], say: { en: "Some animals live in the hot desert. Some animals live in the cold snow.", hi: "कुछ जानवर गरम रेगिस्तान में रहते हैं। कुछ जानवर ठंडी बर्फ़ में रहते हैं।" } },
];

/**
 * The game, written and never spoken: after camel, fox, bear and penguin a question with three pictures, `right` the one that fits; at the end three animals ask where they live
 * (1 the desert, 2 the snow). Each answer leaves a stamp in the travel book (app/src/builders/yatra-khel.js).
 */
const GAME = {
  ask: {
    camel: { en: 'Who walks many days without water?', hi: 'बिना पानी पिए कई दिन कौन चलता है?', mr: 'पाणी न पिता अनेक दिवस कोण चालतो?', or: 'ପାଣି ନ ପିଇ ଅନେକ ଦିନ କିଏ ଚାଲେ?' },
    fox: { en: 'Who comes out at night?', hi: 'रात को बाहर कौन आता है?', mr: 'रात्री बाहेर कोण येतो?', or: 'ରାତିରେ ବାହାରକୁ କିଏ ଆସେ?' },
    bear: { en: 'Whose fur is thick and white?', hi: 'किसका फ़र घना और सफ़ेद है?', mr: 'कोणाची फर दाट आणि पांढरी आहे?', or: 'କାହାର ଲୋମ ଘନ ଓ ଧଳା?' },
    penguin: { en: 'Who swims very well?', hi: 'बहुत अच्छा कौन तैरता है?', mr: 'खूप छान कोण पोहतो?', or: 'ବହୁତ ଭଲ କିଏ ପହଁରେ?' },
    both: { en: 'Where does it live?', hi: 'यह कहाँ रहता है?', mr: 'हा प्राणी कुठे राहतो?', or: 'ଏହା କେଉଁଠି ରହେ?' },
  },
  names: {
    en: { camel: 'CAMEL', fox: 'FOX', lizard: 'LIZARD', snake: 'SNAKE', bear: 'BEAR', penguin: 'PENGUIN', yak: 'YAK', goat: 'GOAT', desert: 'DESERT', snow: 'SNOW' },
    hi: { camel: 'ऊँट', fox: 'लोमड़ी', lizard: 'छिपकली', snake: 'साँप', bear: 'भालू', penguin: 'पेंगुइन', yak: 'याक', goat: 'बकरी', desert: 'रेगिस्तान', snow: 'बर्फ़' },
    mr: { camel: 'उंट', fox: 'कोल्हा', lizard: 'पाल', snake: 'साप', bear: 'अस्वल', penguin: 'पेंग्विन', yak: 'याक', goat: 'शेळी', desert: 'वाळवंट', snow: 'बर्फ' },
    or: { camel: 'ଓଟ', fox: 'କୋକିଶିଆଳି', lizard: 'ଝିଟିପିଟି', snake: 'ସାପ', bear: 'ଭାଲୁ', penguin: 'ପେଙ୍ଗୁଇନ', yak: 'ୟାକ', goat: 'ଛେଳି', desert: 'ମରୁଭୂମି', snow: 'ବରଫ' },
  },
  steps: { camel: { cards: ['penguin', 'camel', 'yak'], right: 1 }, fox: { cards: ['camel', 'lizard', 'fox'], right: 2 }, bear: { cards: ['bear', 'snake', 'camel'], right: 0 }, penguin: { cards: ['goat', 'penguin', 'fox'], right: 1 }, both: { rounds: [{ who: 'fox', right: 1 }, { who: 'yak', right: 2 }, { who: 'snake', right: 1 }] } },
};

/** When each word is spoken, and how long each clip is. */
const TIMES = JSON.parse(await fs.readFile(path.join(ROOT, 'tools', 'build', 'desertsnow-times.json'), 'utf8'));
const r2 = (n) => Math.round(n * 100) / 100, two = (n) => String(n).padStart(2, '0'), run = promisify(execFile);
const HEARD = await Promise.all(STEPS.map((_, i) => Promise.all(LANGS.map(async (lang) => Number((await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s${two(i + 1)}.mp3`)])).stdout)))));
/** A step lasts at least as long as it always did, and until its longest clip has been heard and a breath more. */
const lengthOf = (n) => r2(Math.max(STEPS[n - 1].least, Math.max(...HEARD[n - 1]) + 1.4));
/** The times of a step, by language; `word` is when its written word comes. */
const timesOf = (n, at = 'name') => Object.fromEntries(LANGS.map((lang) => [lang, { ...Object.fromEntries(Object.entries(TIMES[`s${two(n)}`]).map(([k, v]) => [k, v[lang]])), word: TIMES[`s${two(n)}`][at][lang] }]));

const stage = {
  id: STAGE,
  _comment:
    'The dunes of the Thar, a coast of ice and the high Himalaya, for "Animals of the hot desert and the cold snow". Ground, air, rocks, trees, ice, water, animals and people are all the play\'s own (app/src/builders/yatra.js and its helpers); it also colours the lights of this stage for each place and for the night. WRITTEN BY tools/build/desertsnow.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.30, _comment: 'Only for the shine in eyes, on wet noses and on ice: the sky that is seen is the play\'s.' },
  sun: { position: '-4.4 2.7 2.5', color: '#ffcf92', intensity: 3.3, _comment: 'A low gold sun from the left and a little from before: every face is clear and has a shadow side.' },
  light: { sky: '#b9cdf0', ground: '#c98f4e', intensity: 0.95 },
  shadows: true,
  shadow: { extent: 4.2, mapSize: 2048, centre: '0 0.6 -3.0', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const { steps, add: step } = stepsFor(LESSON, await loadTables(), null);
const plan = { steps: STEPS.map(({ act, word, at, cold = false }, i) => ({ number: i + 1, act, word, cold, length: lengthOf(i + 1), at: timesOf(i + 1, at), ...(GAME.steps[act] ? { game: GAME.steps[act] } : {}) })), game: { ask: Object.fromEntries(STEPS.map(({ act }, i) => [i, GAME.ask[act]]).filter(([, a]) => a)), names: GAME.names } };
const play = { id: 'journeyPlay', build: 'yatra', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
STEPS.forEach(({ say }, i) => step(say, Math.round(lengthOf(i + 1) * 1000), { show: [play.id] }));

// The voice was recorded for these lines: nothing about them may change, and no step may be shorter than it ever was.
const LEAST = [10500, 9000, 9000, 9000, 9000, 9500, 9000, 9000, 9000, 9000, 9000, 9000], file = lessonFile(LESSON), old = JSON.parse(await fs.readFile(file, 'utf8').catch(() => 'null'));
if (old && old.steps.length !== steps.length) throw new Error(`${steps.length} steps, where the voice has ${old.steps.length}`);
for (const [i, s] of steps.entries()) {
  const was = old?.steps[i];
  if (was && (JSON.stringify(was.script) !== JSON.stringify(s.script) || was.audio !== s.audio)) throw new Error(`step ${i + 1} does not say what its clip says`);
  if (s.duration < LEAST[i]) throw new Error(`step ${i + 1} is shorter than it was`);
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('gk-lkg-desert-snow-animals'),
  notes:
    'Animals of the hot desert and the cold snow as one journey (app/stages/yatra.json, app/src/builders/yatra.js). A girl and her grandfather travel with a wooden sledge. ' +
    'In the dunes of the Thar a camel rises and walks, a desert fox sleeps until night falls and then comes out, a lizard runs over the hot sand and a snake slides into the shade of the rocks. ' +
    'Then the wind turns and the sand becomes snow before the child\'s eyes: on a coast of ice a polar bear shakes its fur and sits down, a penguin slides on its belly and swims under water; ' +
    'high in the Himalaya a yak stands in the wind, a snow leopard opens its eyes on a rock and a mountain goat climbs. At the end both lands are seen side by side. ' +
    'Each act lies on its spoken word in every language (tools/build/desertsnow-times.json). Words, places and times come from tools/build/desertsnow.js: change them there.',
  objects: [play],
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
