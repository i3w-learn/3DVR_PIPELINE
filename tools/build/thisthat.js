#!/usr/bin/env node
/**
 * Write "This and That" (eng-ukg-this-that) and its place: node tools/build/thisthat.js writes app/stages/kinara.json and app/lessons/eng-ukg-this-that.json.
 *
 * THIS is for a thing near us, THAT for a thing far away; THESE and THOSE for many. The lesson is one play, `kinara` (app/src/builders/kinara.js): an early morning on a shore. A girl of six and her
 * little brother are the measure. What is near she can lay her hand on; what is far is out over the water, and she stretches her arm, goes on her toes and points:
 *
 *   1 hello        her hand on the bow of the boat (near), her finger to the sail far out (far)
 *   2 This         the painted fishing boat, drawn up on the sand
 *   3 That         a boat like it, far out, under sail
 *   4 This         a crab on a flat stone before them; it walks sideways and waves
 *   5 That         the red and white lighthouse on its rock, its light turning
 *   6 These        seven shells that the foam has washed clean
 *   7 Those        five ships, far out, one after another
 *   8 near, far    all of it once more: each thing lights up at its word
 *
 * What is said is what it always was, so every line keeps its clip; Marathi and Odia come from raw/translations/. The seconds of all words are in tools/build/thisthat-times.json (measured on the
 * clips). No step is ever made shorter than it was (LEAST).
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText } from '../lib/score.js';

const LESSON = 'eng-ukg-this-that', STAGE = 'kinara', TIMES = JSON.parse(await fs.readFile(path.join(ROOT, 'tools', 'build', 'thisthat-times.json'), 'utf8'));
/** How long each step was, in seconds. */
const LEAST = [13.5, 8.5, 8.5, 8.5, 9, 9.5, 9.5, 11];
const LANGS = ['en', 'hi', 'mr', 'or'];
/** So much longer is a step in which a question is asked afterwards. */
const ROUND = 8;
/** The questions: which thing shines, which word is right, the two cards (near at the left, far at the right). Written, never spoken; only words that were taught by then. */
const THIS_THAT = { en: 'This or that?', hi: 'यह या वह?', mr: 'हे की ते?', or: 'ଏହା ନା ସେହା?' }, WHICH = { en: 'Which word is it?', hi: 'कौन-सा शब्द?', mr: 'कोणता शब्द?', or: 'କେଉଁ ଶବ୍ଦ?' };
const ASK = { thatboat: { lit: 'sail', right: 'that', cards: ['this', 'that'], say: THIS_THAT }, thiscrab: { lit: 'crab', right: 'this', cards: ['this', 'that'], say: THIS_THAT }, thatlight: { lit: 'light', right: 'that', cards: ['this', 'that'], say: THIS_THAT }, theseshells: { lit: 'shells', right: 'these', cards: ['these', 'that'], say: WHICH }, thoseships: { lit: 'ships', right: 'those', cards: ['these', 'those'], say: WHICH } };
/** The small word under each card, as the voice says it in that language. */
const TONGUE = { this: { hi: 'यह', mr: 'हे', or: 'ଏହା' }, that: { hi: 'वह', mr: 'ते', or: 'ସେହା' }, these: { hi: 'ये', mr: 'हे', or: 'ଏଗୁଡ଼ିକ' }, those: { hi: 'वे', mr: 'ते', or: 'ସେଗୁଡ଼ିକ' } };

/** What each step does, what is said, and what is asked after it (written only, never spoken): `near`, `many` say which word is right. */
const all = [
  { act: 'hello', say: { en: 'Hello kids! We say this for a thing that is near. We say that for a thing that is far. Let\'s look!', hi: 'नमस्ते बच्चो! पास की चीज़ के लिए हम दिस कहते हैं, यानी यह। दूर की चीज़ के लिए हम दैट कहते हैं, यानी वह। चलो देखें!' } },
  { act: 'thisboat', word: 'this', say: { en: 'This is a boat. It is near me. This!', hi: 'दिस इज़ अ बोट। यह नाव है। नाव मेरे पास है। दिस!' } },
  { act: 'thatboat', word: 'that', say: { en: 'That is a boat. It is far away. That!', hi: 'दैट इज़ अ बोट। वह नाव है। नाव बहुत दूर है। दैट!' } },
  { act: 'thiscrab', word: 'this', say: { en: 'This is a crab. It is near me. This!', hi: 'दिस इज़ अ क्रैब। यह केकड़ा है। केकड़ा मेरे पास है। दिस!' } },
  { act: 'thatlight', word: 'that', say: { en: 'That is a lighthouse. It is far away. That!', hi: 'दैट इज़ अ लाइटहाउस। वह दीपस्तंभ है। वह बहुत दूर है। दैट!' } },
  { act: 'theseshells', word: 'these', say: { en: 'These are shells. Many things, near me. These!', hi: 'दीज़ आर शेल्स। ये सीपियाँ हैं। बहुत सारी, मेरे पास। दीज़!' } },
  { act: 'thoseships', word: 'those', say: { en: 'Those are ships. Many things, far away. Those!', hi: 'दोज़ आर शिप्स। वे जहाज़ हैं। बहुत सारे, बहुत दूर। दोज़!' } },
  { act: 'bye', say: { en: 'This and these are near. That and those are far. Well done, kids!', hi: 'दिस और दीज़ पास की चीज़ों के लिए। दैट और दोज़ दूर की चीज़ों के लिए। शाबाश बच्चो!' } },
];
for (const { act } of all) for (const [name, row] of Object.entries(TIMES[act])) for (const l of LANGS) if (!(row[l] > 0)) throw new Error(`no second for ${act} ${name} in ${l}`);

const stage = {
  id: STAGE,
  _comment: 'A shore in the early morning, for "This and That". All that is seen is the lesson\'s own (app/src/builders/kinara.js and its helpers), its sun too goes with the play. WRITTEN BY tools/build/thisthat.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.42, _comment: 'Only until the play has its own sky, which all that shines mirrors.' },
  sun: { position: '5.9 3.2 -12.3', color: '#ffc27a', intensity: 3.3, _comment: 'Over the sea on the right, a hand high; the play sets it.' },
  light: { sky: '#b3d1ff', ground: '#cc9e70', intensity: 1.05 },
  shadows: true, shadow: { extent: 3, mapSize: 2048, centre: '0 0.4 -3.9', contact: 0 }, start: { position: '0 1.2 0', facing: 0 }, props: [],
};
const plan = { eye: 1.2, tongue: TONGUE, steps: all.map(({ say, ...s }, i) => ({ ...s, at: TIMES[s.act], long: LEAST[i], length: LEAST[i] + (ASK[s.act] ? ROUND : 0), ...(ASK[s.act] ? { ask: ASK[s.act] } : {}) })) };

const file = lessonFile(LESSON), old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null), before = structuredClone(old?.steps ?? []); old?.steps?.forEach((s, i) => { s.duration = LEAST[i] * 1000; });
const { steps, add } = stepsFor(LESSON, await loadTables(), old), play = { id: 'kinaraPlay', build: 'kinara', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
all.forEach(({ say }, i) => add(say, Math.round(plan.steps[i].length * 1000), { show: [play.id] }));
for (const [i, s] of steps.entries()) { const was = before[i]; if (was && (JSON.stringify(was.script) !== JSON.stringify(s.script) || was.audio !== s.audio)) throw new Error(`step ${i + 1} would change what is said`); if (s.duration < LEAST[i] * 1000 - 1) throw new Error(`step ${i + 1} would be shorter than it was`); }
const lesson = {
  id: LESSON, template: 'identify', stage: STAGE, music: musicOf('eng-ukg-this-that'),
  notes: 'An early morning on a shore (app/stages/kinara.json, app/src/builders/kinara.js). A girl of six and her little brother with his bucket are the measure of near and far: near things she lays her hand on, far things are out over the water, and she goes on her toes, stretches her arm and points. THIS: a painted fishing boat on the sand, a crab on a flat stone. THAT: a boat under sail, a lighthouse with its turning light. THESE: seven shells laid bare by the foam. THOSE: five ships one after another. THIS and THESE always stand large and warm at one place near us, THAT and THOSE blue at one place out over the sea, each with its small Hindi word. After five of the steps a question waits for the child: a thing shines, and of two cards, a hand that lies on a thing and a finger that points far out, one has the right word; it lights by itself after a while. At the end each thing lights up at its word. The words are what the lesson has always said, so the clips are the old ones. Words, layout and times come from tools/build/thisthat.js and tools/build/thisthat-times.json: change them there.',
  objects: [play], steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, lessonText(lesson));
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.reduce((s, x) => s + x.duration, 0) / 1000} s); app/stages/${STAGE}.json`);
