#!/usr/bin/env node
/**
 * "Count and match" (Nursery Maths of the sheet, "One-to-one matching"; LKG Maths "Count and match") as one small film: a garden tea party.
 *
 *   node tools/build/countmatch.js    writes app/stages/jodi.json and app/lessons/math-nur-count-match.json
 *
 * Every thing finds its partner: each cup its saucer, each child its chair, each bird its nest, each puppy its bone. One comes at its word, the partner at the next, and
 * their number stands over them. Then apples and samosas are counted and the right figure steps forward.
 *
 * What is said and its recordings are the lesson's own and are not changed here; no step is shorter than it was: both are checked below. Marathi and Odia come from
 * raw/translations/, as for every lesson. When a word is said, in each language, stands in tools/build/countmatch-times.json; every act goes by that.
 *
 * What is seen: app/src/builders/jodi.js and its helpers. Their shapes and pictures come from tools/build/jodi-make.js (children), jodi-pups.js (puppies) and
 * jodi-pictures.js (prints, leaves, the garden far behind). That the count is always true, also after touches: tools/check/jodi-pairs.js.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'math-nur-count-match', STAGE = 'jodi', LANGS = ['en', 'hi', 'mr', 'or'];
const TIMES = JSON.parse(await fs.readFile(new URL('./countmatch-times.json', import.meta.url), 'utf8'));

/** Each act: how long it stays up in milliseconds (never shorter than it was), and what is said. */
const SAY = {
  hello: [9500, { en: 'Hello kids! Today we will count and match. Every thing finds its own partner.', hi: 'नमस्ते बच्चो! आज हम गिनेंगे और मिलाएँगे। हर चीज़ को उसका अपना साथी मिलेगा।' }],
  cups: [14000, { en: 'One cup, one saucer. Two cups, two saucers. Three cups, three saucers. Every cup has its own saucer!', hi: 'एक कप, एक प्लेट। दो कप, दो प्लेट। तीन कप, तीन प्लेट। हर कप की अपनी प्लेट है!' }],
  oneMore: [12500, { en: 'Now there are four cups, but only three saucers. Oh no! One cup has no saucer. There is one more cup.', hi: 'अब चार कप हैं, पर प्लेट सिर्फ़ तीन। अरे! एक कप की प्लेट नहीं है। एक कप ज़्यादा है।' }],
  chairs: [13000, { en: 'One child, one chair. Two children, two chairs. Three children, three chairs. Every child has a chair!', hi: 'एक बच्चा, एक कुर्सी। दो बच्चे, दो कुर्सियाँ। तीन बच्चे, तीन कुर्सियाँ। हर बच्चे की अपनी कुर्सी है!' }],
  nests: [13500, { en: 'One bird, one nest. Two birds, two nests. Three birds, three nests. Every bird has its own nest!', hi: 'एक चिड़िया, एक घोंसला। दो चिड़िया, दो घोंसले। तीन चिड़िया, तीन घोंसले। हर चिड़िया का अपना घोंसला है!' }],
  bones: [13000, { en: 'One dog, one bone. Two dogs, two bones. Three dogs, three bones. Every dog has its own bone!', hi: 'एक कुत्ता, एक हड्डी। दो कुत्ते, दो हड्डियाँ। तीन कुत्ते, तीन हड्डियाँ। हर कुत्ते की अपनी हड्डी है!' }],
  apples: [13000, { en: 'Let us count the apples. One, two, three. Three apples! Which number is three? Here it is, number three!', hi: 'चलो सेब गिनें। एक, दो, तीन। तीन सेब! तीन कौन-सा अंक है? यह रहा, अंक तीन!' }],
  samosas: [12500, { en: 'Now count the samosas. One, two, three, four, five. Five samosas! Which number is five? Here it is, number five!', hi: 'अब समोसे गिनो। एक, दो, तीन, चार, पाँच। पाँच समोसे! पाँच कौन-सा अंक है? यह रहा, अंक पाँच!' }],
  bye: [13000, { en: 'Well done, kids! Count them, then match them, one for one. Can you match your shoes, one for each foot?', hi: 'शाबाश बच्चो! पहले गिनो, फिर एक-एक करके मिलाओ। क्या तुम अपने जूते मिला सकते हो, हर पैर के लिए एक?' }],
};

/** The words that stand at the upper left. */
const WORDS = { hello: ['COUNT AND MATCH', 'गिनो और मिलाओ'], cups: ['CUP AND SAUCER', 'कप और प्लेट'], oneMore: ['ONE MORE', 'एक ज़्यादा'], chairs: ['CHILD AND CHAIR', 'बच्चा और कुर्सी'], nests: ['BIRD AND NEST', 'चिड़िया और घोंसला'], bones: ['DOG AND BONE', 'कुत्ता और हड्डी'], apples: ['THREE', 'तीन'], samosas: ['FIVE', 'पाँच'], bye: ['ONE FOR ONE', 'एक के लिए एक'] };
const ACTS = Object.keys(SAY), least = (act) => SAY[act][0] / 1000;
/** The questions, written and never spoken, in the four languages: three cards each, a figure or a thing, with one word. */
const NUMBERS = { en: ['one', 'two', 'three', 'four', 'five'], hi: ['एक', 'दो', 'तीन', 'चार', 'पाँच'], mr: ['एक', 'दोन', 'तीन', 'चार', 'पाच'], or: ['ଏକ', 'ଦୁଇ', 'ତିନି', 'ଚାରି', 'ପାଞ୍ଚ'] }, NAMES = { chair: { en: 'chair', hi: 'कुर्सी', mr: 'खुर्ची', or: 'ଚୌକି' }, bone: { en: 'bone', hi: 'हड्डी', mr: 'हाड', or: 'ହାଡ଼' }, nest: { en: 'nest', hi: 'घोंसला', mr: 'घरटे', or: 'ବସା' } };
const WRONG = { en: 'Look again!', hi: 'फिर से देखो!', mr: 'पुन्हा बघा!', or: 'ପୁଣି ଦେଖ!' }, GAME = {
  oneMore: { cards: [1, 2, 3], right: 0, ask: { en: 'How many cups have no saucer?', hi: 'कितने कप की प्लेट नहीं है?', mr: 'किती कपांना बशी नाही?', or: 'କେତୋଟି କପ୍‌ର ପ୍ଲେଟ୍ ନାହିଁ?' }, yes: { en: 'Yes! One cup!', hi: 'हाँ! एक कप!', mr: 'हो! एक कप!', or: 'ହଁ! ଗୋଟିଏ କପ୍!' } },
  chairs: { cards: ['chair', 'bone', 'nest'], right: 0, ask: { en: 'What does each child need?', hi: 'हर बच्चे को क्या चाहिए?', mr: 'प्रत्येक मुलाला काय हवे?', or: 'ପ୍ରତ୍ୟେକ ପିଲାକୁ କ’ଣ ଦରକାର?' }, yes: { en: 'Yes! A chair!', hi: 'हाँ! कुर्सी!', mr: 'हो! खुर्ची!', or: 'ହଁ! ଚୌକି!' } },
  bones: { cards: [1, 3, 5], right: 1, ask: { en: 'Three dogs. How many bones?', hi: 'तीन कुत्ते। कितनी हड्डियाँ?', mr: 'तीन कुत्रे. किती हाडे?', or: 'ତିନୋଟି କୁକୁର। କେତୋଟି ହାଡ଼?' }, yes: { en: 'Yes! Three bones!', hi: 'हाँ! तीन हड्डियाँ!', mr: 'हो! तीन हाडे!', or: 'ହଁ! ତିନୋଟି ହାଡ଼!' } },
  apples: { cards: [2, 3, 5], right: 1, ask: { en: 'Which number is three?', hi: 'तीन कौन-सा अंक है?', mr: 'तीन हा अंक कोणता?', or: 'ତିନି କେଉଁ ସଂଖ୍ୟା?' }, yes: { en: 'Yes! Number three!', hi: 'हाँ! अंक तीन!', mr: 'हो! अंक तीन!', or: 'ହଁ! ସଂଖ୍ୟା ତିନି!' } },
  samosas: { cards: [5, 4, 3], right: 0, ask: { en: 'Which number is five?', hi: 'पाँच कौन-सा अंक है?', mr: 'पाच हा अंक कोणता?', or: 'ପାଞ୍ଚ କେଉଁ ସଂଖ୍ୟା?' }, yes: { en: 'Yes! Number five!', hi: 'हाँ! अंक पाँच!', mr: 'हो! अंक पाँच!', or: 'ହଁ! ସଂଖ୍ୟା ପାଞ୍ଚ!' } },
};
const gameOf = (act) => { const g = GAME[act]; return { cards: g.cards, right: g.right, ...Object.fromEntries(LANGS.map((l) => [l, { ask: g.ask[l], yes: g.yes[l], wrong: WRONG[l], names: g.cards.map((c) => (typeof c === 'number' ? NUMBERS[l][c - 1] : NAMES[c][l])) }])) }; };
/** When a line is told and shown, in each language: only then it is asked. The cards come up, there is time to choose, and then the right one lights by itself (jodi-khel.js), `alone` seconds before the end: longer where the boy still has to bring the saucer. */
const SHOWN = { oneMore: 1.5, chairs: 2.9, bones: 2.9, apples: 1.9, samosas: 1.9 }, yours = (i) => Object.fromEntries(LANGS.map((l) => [l, Math.round(100 * Math.max(TIMES[ACTS[i]][l].at(-1) + SHOWN[ACTS[i]], TIMES.clips[l][i] + (ACTS[i] === 'chairs' ? 1.2 : 0.7))) / 100])), alone = (act) => (act === 'oneMore' ? 6.2 : 4.5), CHOOSE = 1.35 + 5.4, PAIRS = 2.9, FEAST = 2.7 + 8.3;
const longOf = (i) => { const act = ACTS[i]; if (GAME[act]) return Math.max(least(act), Math.ceil((Math.max(...Object.values(yours(i))) + CHOOSE + alone(act)) * 10) / 10); if (act === 'bye') return Math.max(least(act), Math.ceil((Math.max(...LANGS.map((l) => TIMES.bye[l].at(-1))) + FEAST) * 10) / 10); if (TIMES[act].names.includes('every')) return Math.max(least(act), Math.ceil((Math.max(...LANGS.map((l) => TIMES[act][l].at(-1))) + PAIRS) * 10) / 10); return least(act); };

const stage = {
  id: STAGE,
  _comment: "A garden under a flowering gulmohar, late in the afternoon, for the lesson about counting and matching. All that is seen is the lesson's own (app/src/builders/jodi.js and its helpers). WRITTEN BY tools/build/countmatch.js: change the place there, not here.",
  sky: { hdri: 'indriya.jpg', intensity: 0.62, _comment: "A garden all round, for the soft light from it and the shine on glaze; what is seen of the garden is the play's own picture." },
  sun: { position: '-4.2 3.25 3.3', color: '#ffd59c', intensity: 3.5, _comment: 'From the left and before the children, warm, not high: faces are in the light.' },
  light: { sky: '#d9e8f4', ground: '#86946a', intensity: 0.80 },
  shadows: true,
  shadow: { extent: 1.6, mapSize: 2048, centre: '0 0.9 -0.7', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const file = lessonFile(LESSON), old = JSON.parse(await fs.readFile(file, 'utf8')), { steps, add } = stepsFor(LESSON, await loadTables(), old);
for (const [i] of ACTS.entries()) for (const lang of LANGS) await fs.access(path.join(AUDIO_DIR, lang, `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`));
const plan = { steps: ACTS.map((act, i) => ({ act, word: WORDS[act][0], hindi: WORDS[act][1], length: longOf(i), at: TIMES[act], ...(GAME[act] ? { yours: yours(i), alone: alone(act), game: gameOf(act) } : {}) })) };
const play = { id: 'gardenParty', build: 'jodi', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
ACTS.forEach((act, i) => add(SAY[act][1], Math.round(longOf(i) * 1000), { show: [play.id] }));
const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('math-nur-count-match'),
  notes:
    'Count and match, one for one, as one small film: a garden tea party under a flowering gulmohar, late in the afternoon (app/stages/jodi.json, app/src/builders/jodi.js). ' +
    'Every thing finds its own partner: three cups and three saucers of one glaze each; a fourth cup has no saucer ("one more"), and only after the line and its question the boy finds it in the basket; three children and three cane chairs; three bulbuls and three nests; three puppies and three bones. ' +
    'One comes at its word, its partner at the next, they fit, a soft light lies under both and their number stands over them. Then three apples and five samosas are counted, each at its word, and of three figures on wooden plates the right one comes forward. At the end the girl puts on her shoes, left on left and right on right, and all friends sit down to eat in golden light. ' +
    'THE GAME: after five steps one question is written, never spoken, and three cards come up; the right one lights a paper lantern on the bough of the gulmohar, a wrong one only shakes its head, and if nobody chooses the right one lights by itself. ' +
    'A waiting one that is touched comes next, at its word: the pairs that stand are always as many as the number just said (tools/check/jodi-pairs.js). The hot kettle stands on a stone by itself, more than two metres from the children. ' +
    'Covers the sheet\'s Nursery Maths "One-to-one matching" and LKG Maths "Count and match". Words, layout and times come from tools/build/countmatch.js and countmatch-times.json: change them there.',
  objects: [play],
  steps,
};
/* what is said stays, and no step is shorter */ steps.forEach((s, i) => { const was = old.steps[i]; if (JSON.stringify(s.script) !== JSON.stringify(was.script) || JSON.stringify(s.audio) !== JSON.stringify(was.audio)) throw new Error(`step ${i + 1}: what is said has changed`); if (s.duration < SAY[ACTS[i]][0]) throw new Error(`step ${i + 1}: shorter than it was`); });

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
