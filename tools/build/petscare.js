#!/usr/bin/env node
/**
 * Pets and how we care for them as a small film before a sunny house, one day long, and its place.
 *
 *   node tools/build/petscare.js     writes app/stages/dulaar.json and app/lessons/gk-lkg-pets-care.json
 *
 * The place and the play are app/src/builders/dulaar.js and its helpers: a house with a verandah and a small garden, brother and sister, and their five pets:
 * a brown and white dog, a striped cat, a grey rabbit, a green parrot on an open perch and a goldfish in a round bowl. Everybody is made for this lesson.
 *
 *   1 PETS     both wave; one after another the five look up          2 DOG      runs in from the garden, skids, is stroked, barks
 *   3 CAT      along the bench, jumps down, rubs along the leg, meow  4 RABBIT   three hops, eats a carrot; "What does the rabbit love?"
 *   5 PARROT   wings wide open, four beats, then talks                6 FISH     comes to the glass, bubbles; "Where does the fish live?"
 *   7 FOOD     each gets its own; "Whose food is this?"               8 WATER    poured clear from a jug, the dog laps; "What do pets drink?"
 *   9 CLEAN    old straw out, wiped, fresh straw in                  10 WALK     on the lead along the garden path; the view goes along
 *  11 GENTLE   the hand goes with the hair                           12 VET      listens, bandages the paw; "Who helps a sick pet?"
 *  13 LOVE     evening, lamps, all close together, the board full
 *
 * Every act lies on its SPOKEN word, in four languages: when each word is said stands in tools/build/pets-times.json, and nowhere else. A pet's own old
 * sound (bark, meow, squawk) is heard at the same second as ever, when its mouth opens.
 *
 * (An older play of this lesson, on the page petghar.json, is still in the history of this tool; the lesson no longer uses it.)
 *
 * What the voice says is written HERE, in English and Hindi; Marathi and Odia come from raw/translations/ (keyed by the English). The voice was recorded for
 * these lines: they are kept word for word.
 */
import { musicOf } from '../lib/lesson-music.js';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'gk-lkg-pets-care', STAGE = 'dulaar', LANGS = ['en', 'hi', 'mr', 'or'];

/** The act that plays it, the least a step lasts (seconds), the word that stands in the picture, what is said. */
const STEPS = [
  { act: 'hello', least: 10, word: ['PETS', 'पालतू जानवर'], say: { en: 'Hello kids! Today we will meet some pets. A pet is an animal that lives with us at home.', hi: 'नमस्ते बच्चो! आज हम पालतू जानवरों से मिलेंगे। पालतू जानवर हमारे साथ घर में रहते हैं।' } },
  { act: 'dog', least: 7.5, word: ['DOG', 'कुत्ता'], say: { en: 'This is a dog. A dog is a good friend. Woof, woof!', hi: 'यह कुत्ता है। कुत्ता अच्छा दोस्त होता है। भौं, भौं!' } },
  { act: 'cat', least: 7, word: ['CAT', 'बिल्ली'], say: { en: 'This is a cat. The cat says meow.', hi: 'यह बिल्ली है। बिल्ली म्याऊँ करती है।' } },
  { act: 'rabbit', least: 8, word: ['RABBIT', 'खरगोश'], say: { en: 'This is a rabbit. A rabbit hops, and it loves carrots.', hi: 'यह खरगोश है। खरगोश फुदकता है, और उसे गाजर बहुत पसंद है।' } },
  { act: 'parrot', least: 7.5, word: ['PARROT', 'तोता'], say: { en: 'This is a parrot. A parrot can fly, and it can talk!', hi: 'यह तोता है। तोता उड़ सकता है, और बोल भी सकता है!' } },
  { act: 'fish', least: 7, word: ['FISH', 'मछली'], say: { en: 'This is a fish. It lives in water, in a fish bowl.', hi: 'यह मछली है। यह पानी में, मछली के बर्तन में रहती है।' } },
  { act: 'food', least: 10, word: ['FOOD', 'खाना'], say: { en: 'Pets need food. Give your pet its food every day.', hi: 'पालतू जानवरों को खाना चाहिए। अपने पालतू को रोज़ खाना दो।' } },
  { act: 'water', least: 10, word: ['WATER', 'पानी'], say: { en: 'Give your pet fresh, clean water to drink.', hi: 'अपने पालतू को पीने के लिए ताज़ा, साफ़ पानी दो।' } },
  { act: 'clean', least: 9, word: ['CLEAN', 'सफ़ाई'], say: { en: "Keep your pet's home clean.", hi: 'अपने पालतू का घर साफ़ रखो।' } },
  { act: 'walk', least: 10.5, word: ['WALK', 'सैर'], say: { en: 'Take your dog for a walk every day.', hi: 'अपने कुत्ते को रोज़ सैर पर ले जाओ।' } },
  { act: 'gentle', least: 8.5, word: ['GENTLE', 'प्यार से'], say: { en: 'Be gentle. Pat your pet softly.', hi: 'प्यार से रहो। अपने पालतू को धीरे से सहलाओ।' } },
  { act: 'vet', least: 11, word: ['VET', 'पशु डॉक्टर'], say: { en: 'When a pet is sick, we take it to the vet. A vet is a doctor for animals.', hi: 'जब पालतू बीमार हो, तो हम उसे पशु डॉक्टर के पास ले जाते हैं।' } },
  { act: 'love', least: 8.5, word: ['LOVE', 'प्यार'], say: { en: 'Love your pets, and take good care of them!', hi: 'अपने पालतू जानवरों से प्यार करो, और उनका अच्छे से ध्यान रखो!' } },
];

/** The game, all of its words in one place: what is asked (written, never spoken), the names under the pictures, the three cards of a step and which is right; `more`: how much longer its step lasts. */
const GAME = {
  names: {
    en: { carrot: 'CARROT', bone: 'BONE', shoe: 'SHOE', water: 'WATER', tree: 'TREE', bag: 'BAG', dog: 'DOG', rabbit: 'RABBIT', fish: 'FISH', tea: 'TEA', paint: 'PAINT', vet: 'VET', baker: 'BAKER', barber: 'BARBER', glass: 'WATER' },
    hi: { carrot: 'गाजर', bone: 'हड्डी', shoe: 'जूता', water: 'पानी', tree: 'पेड़', bag: 'थैला', dog: 'कुत्ता', rabbit: 'खरगोश', fish: 'मछली', tea: 'चाय', paint: 'रंग', vet: 'पशु डॉक्टर', baker: 'हलवाई', barber: 'नाई', glass: 'पानी' },
    mr: { carrot: 'गाजर', bone: 'हाड', shoe: 'बूट', water: 'पाणी', tree: 'झाड', bag: 'पिशवी', dog: 'कुत्रा', rabbit: 'ससा', fish: 'मासा', tea: 'चहा', paint: 'रंग', vet: 'पशुवैद्य', baker: 'बेकर', barber: 'न्हावी', glass: 'पाणी' },
    or: { carrot: 'ଗାଜର', bone: 'ହାଡ଼', shoe: 'ଜୋତା', water: 'ପାଣି', tree: 'ଗଛ', bag: 'ବ୍ୟାଗ', dog: 'କୁକୁର', rabbit: 'ଠେକୁଆ', fish: 'ମାଛ', tea: 'ଚା', paint: 'ରଙ୍ଗ', vet: 'ପଶୁ ଡାକ୍ତର', baker: 'ବେକର', barber: 'ବାରିକ', glass: 'ପାଣି' },
  },
  steps: {
    rabbit: { cards: ['bone', 'carrot', 'shoe'], right: 1, ask: { en: 'What does the rabbit love?', hi: 'खरगोश को क्या पसंद है?', mr: 'सशाला काय आवडतं?', or: 'ଠେକୁଆକୁ କଣ ଭଲ ଲାଗେ?' } },
    fish: { cards: ['water', 'tree', 'bag'], right: 0, ask: { en: 'Where does the fish live?', hi: 'मछली कहाँ रहती है?', mr: 'मासा कुठे राहतो?', or: 'ମାଛ କେଉଁଠି ରହେ?' } },
    food: { cards: ['fish', 'rabbit', 'dog'], right: 2, ask: { en: 'Whose food is this?', hi: 'यह किसका खाना है?', mr: 'हे कोणाचं खाणं आहे?', or: 'ଏହା କାହାର ଖାଦ୍ୟ?' } },
    water: { cards: ['tea', 'glass', 'paint'], right: 1, ask: { en: 'What do pets drink?', hi: 'पालतू क्या पीते हैं?', mr: 'पाळीव प्राणी काय पितात?', or: 'ପୋଷା ପ୍ରାଣୀ କଣ ପିଅନ୍ତି?' } },
    vet: { cards: ['vet', 'baker', 'barber'], right: 0, ask: { en: 'Who helps a sick pet?', hi: 'बीमार पालतू की मदद कौन करता है?', mr: 'आजारी प्राण्याला कोण मदत करतं?', or: 'ଅସୁସ୍ଥ ପୋଷା ପ୍ରାଣୀକୁ କିଏ ସାହାଯ୍ୟ କରେ?' } },
  },
};
/** The old sounds of three of them: file and second. */
const CALLS = { dog: ['dog.mp3', 5.3], cat: ['cat.mp3', 3.4], parrot: ['parrot.mp3', 5.0] };
/** From the question to the end of a step: the child has time to choose, then the answer comes by itself, and all are glad. */
const ANSWERS = 9.6;

/** So long an act needs before its question may come. */
const ENOUGH = { food: 6.9, water: 7.2, vet: 8.6 };

const TIMES = JSON.parse(await fs.readFile(path.join(ROOT, 'tools', 'build', 'pets-times.json'), 'utf8'));
const r2 = (n) => Math.round(n * 100) / 100, two = (n) => String(n).padStart(2, '0'), run = promisify(execFile);
const HEARD = await Promise.all(STEPS.map((_, i) => Promise.all(LANGS.map(async (lang) => Number((await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s${two(i + 1)}.mp3`)])).stdout)))));
/** Where the file of times names no moment for a question, it comes when the voice has ended and the act has been seen. */
for (const [i, s] of STEPS.entries()) { const t = TIMES[`s${two(i + 1)}`]; if (GAME.steps[s.act] && !t.ask) t.ask = Object.fromEntries(LANGS.map((lang, q) => [lang, r2(Math.max(HEARD[i][q] + 0.5, ENOUGH[s.act] ?? 0))])); }
const asks = (n) => (GAME.steps[STEPS[n - 1].act] ? Math.max(...Object.values(TIMES[`s${two(n)}`].ask)) + ANSWERS : 0);
const lengthOf = (n) => r2(Math.max(STEPS[n - 1].least, Math.max(...HEARD[n - 1]) + 1.2, asks(n)));
const timesOf = (n) => Object.fromEntries(LANGS.map((lang) => { const t = TIMES[`s${two(n)}`], own = Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v[lang]])); return [lang, { ...own, word: own.name ?? own.pets }]; }));

const stage = {
  id: STAGE,
  _comment: 'A small house with a verandah and a garden in the sun, for "Pets and how we care for them". House, garden, air and everybody in it are all the play\'s own (app/src/builders/dulaar.js and its helpers). WRITTEN BY tools/build/petscare.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, _comment: 'Only for the shine in eyes, on wet noses and on glass: the sky that is seen is the play\'s.' },
  sun: { position: '4.7 2.9 3.4', color: '#ffd29a', intensity: 3.0, _comment: 'Low and golden from the right and before: every face is clear and has a shadow side, and the shadows are long.' },
  light: { sky: '#bcd0ec', ground: '#9a6a3c', intensity: 0.92 },
  shadows: true,
  shadow: { extent: 4.2, mapSize: 2048, centre: '0 0.6 -2.6', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const { steps, add: step } = stepsFor(LESSON, await loadTables(), null);
const plan = { steps: STEPS.map(({ act, word }, i) => ({ number: i + 1, act, word, length: lengthOf(i + 1), at: timesOf(i + 1), ...(GAME.steps[act] ? { game: GAME.steps[act] } : {}) })), game: { names: GAME.names } };
const play = { id: 'petPlay', build: 'dulaar', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
const calls = Object.entries(CALLS).map(([act, [sound, at]]) => ({ id: `${act}Call`, build: 'dulaar-call', contact: false, castShadow: false, params: { at }, position: '0 0.5 -2', sound }));
STEPS.forEach(({ act, say }, i) => step(say, Math.round(lengthOf(i + 1) * 1000), { show: [play.id, ...(CALLS[act] ? [`${act}Call`] : [])] }));

// The voice was recorded for these lines: nothing about them may change, and no step may be shorter than it ever was.
const file = lessonFile(LESSON), old = JSON.parse(await fs.readFile(file, 'utf8').catch(() => 'null'));
if (old && old.steps.length !== steps.length) throw new Error(`${steps.length} steps, where the voice has ${old.steps.length}`);
for (const [i, s] of steps.entries()) {
  const was = old?.steps[i];
  if (was && (JSON.stringify(was.script) !== JSON.stringify(s.script) || was.audio !== s.audio)) throw new Error(`step ${i + 1} does not say what its clip says`);
  if (s.duration < STEPS[i].least * 1000) throw new Error(`step ${i + 1} is shorter than it was`);
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('gk-lkg-pets-care'),
  notes:
    'Pets and how we care for them as one small film before a sunny house with a verandah and a garden, one day long (app/stages/dulaar.json, app/src/builders/dulaar.js). ' +
    'Each step is a scene with only who is named: the DOG runs in and is stroked, the CAT comes along the bench and rubs along the girl, the RABBIT hops to its carrot, the PARROT flies and talks, the FISH comes to the glass. Then the care: each gets its FOOD, WATER from a jug, a CLEAN house with fresh straw, a WALK on the lead, a GENTLE hand, the VET with stethoscope and bandage, and in the evening LOVE. ' +
    'Small questions, in writing only, with three picture cards; the right one lights by itself after a while and hangs a name tag on the board. ' +
    'Each act lies on its spoken word in every language (tools/build/pets-times.json). Pets, children and board answer when they are touched. ' +
    'Covers the sheet\'s LKG G.K. "Pets and their care". Words, layout and times come from tools/build/petscare.js: change them there.',
  objects: [play, ...calls],
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
