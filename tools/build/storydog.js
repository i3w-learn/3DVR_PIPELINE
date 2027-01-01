#!/usr/bin/env node
/**
 * The Greedy Dog (लालची कुत्ता) as a small film at a clear stream in a hill village, late in
 * the afternoon, and its place.
 *
 *   node tools/build/storydog.js    writes app/stages/puliya.json
 *                                   and app/lessons/eng-lkg-story-greedy-dog.json
 *
 * The place and the play are app/src/builders/puliya.js and its helpers: a small bridge of old
 * planks from bank to bank, water so clear that the sand is seen through it, and on the water the
 * true mirror picture of whoever stands above it. A child must understand by itself that the other
 * dog is he himself: he moves at the same moment, he has the same red cloth, and the same bone.
 *
 *   1 hello     he trots onto the bridge, sits down and beats the planks with his tail
 *   2 HUNGRY    his nose along the ground: an empty pot, a leaf; his belly growls
 *   3 BONE      he digs, and out comes a great white bone; he dances with it
 *   4 BRIDGE    nobody must see it: he looks round, and off over the planks
 *   5 LOOK      in the middle he looks down, and another dog looks up
 *   6 GREEDY    that bone looks bigger; he wants it too, and his mouth waters
 *   7 SPLASH    he barks, his own bone falls, and the picture in the water breaks: the other bone is gone as well
 *   8 REFLECTION  down it goes to the sand; the water grows calm, and there is nobody but himself
 *   9 SAD       with his head low he goes home, and the evening comes
 *  10 HAPPY WITH WHAT I HAVE   his own bowl, one roti; the kingfisher gets a piece of it, and he beats his tail
 *
 * After 2, 3, 7, 8 and 10 one small thing is asked (GAME below): three picture cards, and for each right one a
 * water lily opens beside the bridge and stays.
 *
 * The story is SPOKEN, in four languages, and every act lies on its spoken word: when each word
 * is said stands in tools/build/dog-times.json, and nowhere else.
 *
 * (An older play of this lesson, greedydog.js on the page naalapul.json, is still there; this
 * lesson no longer uses it.)
 *
 * What the voice says is written HERE, in English and Hindi; Marathi and Odia come from
 * raw/translations/ (keyed by the English). A clip is named after its step.
 */

import { musicOf } from '../lib/lesson-music.js';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'eng-lkg-story-greedy-dog';
const STAGE = 'puliya';
const LANGS = ['en', 'hi', 'mr', 'or'];

/** What is said, the act that plays it, the word that stands in the picture, and the least a step lasts (seconds). */
const STEPS = [
  { act: 'hello', least: 8.5, word: ['THE GREEDY DOG', 'लालची कुत्ता'], at: 'name', say: { en: 'Hello kids! Let us hear a story. It is called The Greedy Dog.', hi: 'नमस्ते बच्चो! आओ, एक कहानी सुनें। इसका नाम है लालची कुत्ता।' } },
  { act: 'hungry', least: 10.5, word: ['HUNGRY', 'भूखा'], at: 'hungry', say: { en: 'There was a dog. He was very hungry. He looked here and there for food.', hi: 'एक कुत्ता था। उसे बहुत भूख लगी थी। वह खाना ढूँढ़ते हुए इधर-उधर घूमा।' } },
  { act: 'bone', least: 10, word: ['BONE', 'हड्डी'], at: 'bone', say: { en: 'At last, he found a big bone! He picked it up in his mouth. He was very happy.', hi: 'आख़िर में उसे एक बड़ी हड्डी मिली! उसने उसे मुँह में उठा लिया। वह बहुत खुश हुआ।' } },
  { act: 'bridge', least: 13, word: ['BRIDGE', 'पुल'], at: 'bridge', say: { en: 'He wanted to eat it alone, at home. So he walked over a little bridge, across the stream.', hi: 'वह उसे अकेले, घर पर खाना चाहता था। इसलिए वह नदी के ऊपर एक छोटे पुल पर चल पड़ा।' } },
  { act: 'look', least: 10, word: ['LOOK!', 'देखो!'], at: 'other', say: { en: 'On the bridge, he looked down into the water. He saw another dog, with a bone in his mouth!', hi: 'पुल पर उसने नीचे पानी में देखा। उसे एक और कुत्ता दिखा, जिसके मुँह में भी हड्डी थी!' } },
  { act: 'greedy', least: 9.5, word: ['GREEDY', 'लालची'], at: 'greedy', say: { en: 'That bone looked bigger! The greedy dog thought, I want that bone too!', hi: 'वह हड्डी और बड़ी लग रही थी! लालची कुत्ते ने सोचा, मुझे वह हड्डी भी चाहिए!' } },
  { act: 'splash', least: 10, word: ['SPLASH!', 'छपाक!'], at: 'splash', say: { en: 'He opened his mouth to bark. Woof! Woof! Splash! His bone fell into the water!', hi: 'उसने भौंकने के लिए मुँह खोला। भौं! भौं! छपाक! उसकी हड्डी पानी में गिर गई!' } },
  { act: 'down', least: 12, word: ['REFLECTION', 'परछाईं'], at: 'reflection', say: { en: 'The bone went down, down, down. There was no other dog. It was only his own reflection in the water!', hi: 'हड्डी नीचे, नीचे, नीचे चली गई। वहाँ कोई और कुत्ता नहीं था। वह तो पानी में उसकी अपनी परछाईं थी!' } },
  { act: 'sad', least: 11, word: ['SAD', 'उदास'], at: 'sad', say: { en: 'Now he had no bone at all. The greedy dog was very sad. He walked home slowly.', hi: 'अब उसके पास कोई हड्डी नहीं बची। लालची कुत्ता बहुत उदास हो गया। वह धीरे-धीरे घर चला गया।' } },
  { act: 'moral', least: 9, word: ['HAPPY WITH WHAT I HAVE', 'जो है, उसी में खुश'], at: 'happy', say: { en: 'Do not be greedy. Be happy with what you have.', hi: 'लालच मत करो। जो तुम्हारे पास है, उसी में खुश रहो।' } },
];

/**
 * THE GAME ("Five water lilies", puliya-khel.js): after these steps three picture cards rise when all is said and done; the right one
 * opens one more lily beside the bridge, and it lights by itself if nobody touches it. Written, never spoken: en, hi, mr, or.
 * `after`: [a word of dog-times.json, how many seconds later it is the child's turn]; `cards`: which pictures of puliya_cards.webp; `right`: which of the three.
 */
const GAME = {
  wrong: ['Look again!', 'फिर से देखो!', 'पुन्हा बघ!', 'ପୁଣି ଦେଖ!'],
  2: { after: ['there', 2.9], cards: [1, 0, 2], right: 1, ask: ['How is the dog?', 'कुत्ता कैसा है?', 'कुत्रा कसा आहे?', 'କୁକୁରଟି କେମିତି ଅଛି?'], yes: ['Yes! He is hungry!', 'हाँ! वह भूखा है!', 'हो! तो भुकेला आहे!', 'ହଁ! ସେ ଭୋକିଲା!'], names: [['Sleepy', 'नींद में', 'झोपाळू', 'ନିଦୁଆ'], ['Hungry', 'भूखा', 'भुकेला', 'ଭୋକିଲା'], ['Angry', 'गुस्से में', 'रागावलेला', 'ରାଗିଲା']] },
  3: { after: ['happy', 3.3], cards: [3, 4, 5], right: 0, ask: ['What did he find?', 'उसे क्या मिला?', 'त्याला काय सापडलं?', 'ସେ କ\'ଣ ପାଇଲା?'], yes: ['Yes! A big bone!', 'हाँ! एक बड़ी हड्डी!', 'हो! एक मोठं हाड!', 'ହଁ! ଗୋଟିଏ ବଡ଼ ହାଡ଼!'], names: [['Bone', 'हड्डी', 'हाड', 'ହାଡ଼'], ['Ball', 'गेंद', 'चेंडू', 'ବଲ୍'], ['Shoe', 'जूता', 'बूट', 'ଜୋତା']] },
  7: { after: ['fell', 3.2], cards: [6, 7, 3], right: 2, ask: ['What fell into the water?', 'पानी में क्या गिरा?', 'पाण्यात काय पडलं?', 'ପାଣିରେ କ\'ଣ ପଡ଼ିଲା?'], yes: ['Yes! His bone!', 'हाँ! उसकी हड्डी!', 'हो! त्याचं हाड!', 'ହଁ! ତା ହାଡ଼!'], names: [['Dog', 'कुत्ता', 'कुत्रा', 'କୁକୁର'], ['Leaf', 'पत्ता', 'पान', 'ପତ୍ର'], ['Bone', 'हड्डी', 'हाड', 'ହାଡ଼']] },
  8: { after: ['reflection', 4.4], cards: [9, 8, 10], right: 1, ask: ['Who did he see in the water?', 'उसने पानी में किसे देखा?', 'त्याने पाण्यात कोणाला पाहिलं?', 'ସେ ପାଣିରେ କାହାକୁ ଦେଖିଲା?'], yes: ['Yes! He saw himself!', 'हाँ! खुद को देखा!', 'हो! स्वतःलाच पाहिलं!', 'ହଁ! ନିଜକୁ ଦେଖିଲା!'], names: [['A fish', 'मछली को', 'माशाला', 'ମାଛକୁ'], ['Himself', 'खुद को', 'स्वतःला', 'ନିଜକୁ'], ['A boat', 'नाव को', 'नावेला', 'ଡଙ୍ଗାକୁ']] },
  10: { after: ['have', 4.3], cards: [11, 13, 12], right: 0, ask: ['What makes us happy?', 'हमें खुशी किससे मिलती है?', 'आपल्याला आनंद कशाने मिळतो?', 'ଆମକୁ ଖୁସି କେଉଁଥିରୁ ମିଳେ?'], yes: ['Yes! Sharing!', 'हाँ! बाँटने से!', 'हो! वाटल्याने!', 'ହଁ! ବାଣ୍ଟିଲେ!'], names: [['Sharing', 'बाँटना', 'वाटणे', 'ବାଣ୍ଟିବା'], ['Grabbing', 'छीनना', 'हिसकावणे', 'ଛଡ଼ାଇବା'], ['Crying', 'रोना', 'रडणे', 'କାନ୍ଦିବା']] },
};
/** From the question to the end of the step: time to choose, the right card by itself 4.5 s before the end, and its lily. */
const ASKED = 10.4;

/** When each word is spoken, and how long each clip is. */
const TIMES = JSON.parse(await fs.readFile(path.join(ROOT, 'tools', 'build', 'dog-times.json'), 'utf8'));
const r2 = (n) => Math.round(n * 100) / 100, two = (n) => String(n).padStart(2, '0'), run = promisify(execFile);
const HEARD = await Promise.all(STEPS.map((_, i) => Promise.all(LANGS.map(async (lang) => Number((await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s${two(i + 1)}.mp3`)])).stdout)))));
/** A step lasts as long as it always did, and at least until its longest clip has been heard and a breath more. */
const lengthOf = (n) => r2(Math.max(STEPS[n - 1].least, Math.max(...HEARD[n - 1]) + 1.4, ...Object.values(yours(n) ?? {}).map((v) => v + ASKED)));
/** The second from which it is the child's turn in step `n`, for each language: never before the voice is done. */
function yours(n) { const g = GAME[n]; if (!g) return undefined; const [word, late] = g.after; return Object.fromEntries(LANGS.map((lang, l) => [lang, r2(Math.max(HEARD[n - 1][l] + 0.35, TIMES[`s${two(n)}`][word][lang] + late))])); }
const game = (n) => { const g = GAME[n]; return g && { right: g.right, cards: g.cards, ...Object.fromEntries(LANGS.map((lang, l) => [lang, { ask: g.ask[l], yes: g.yes[l], wrong: GAME.wrong[l], names: g.names.map((w) => w[l]) }])) }; };

const stage = {
  id: STAGE,
  _comment:
    'A clear stream with a small plank bridge in a hill village, late in the afternoon, for the story "The Greedy Dog". Banks, water, bridge, trees, house and sky are all the play\'s own ' +
    '(app/src/builders/puliya.js and its helpers), and so is how the evening comes. WRITTEN BY tools/build/storydog.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, _comment: 'Only for the shine in eyes, on a wet nose and on the bell: the sky that is seen is the play\'s.' },
  sun: { position: '-5.2 3.7 3.3', color: '#ffcf90', intensity: 3.35, _comment: 'A low, warm, late sun from the left and a little from before, so that every face is clear and has a shadow side.' },
  light: { sky: '#a9c4f0', ground: '#b98a4c', intensity: 0.66 },
  shadows: true,
  shadow: { extent: 3.4, mapSize: 2048, centre: '0 0.6 -2.2', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const { steps, add: step } = stepsFor(LESSON, await loadTables(), null);
const plan = { steps: STEPS.map(({ act, word, at }, i) => ({ number: i + 1, act, word, length: lengthOf(i + 1), at: { ...TIMES[`s${two(i + 1)}`] }, wordAt: TIMES[`s${two(i + 1)}`][at], yours: yours(i + 1), game: game(i + 1), clip: Object.fromEntries(LANGS.map((lang, l) => [lang, r2(HEARD[i][l])])) })) };
const play = { id: 'dogPlay', build: 'puliya', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
STEPS.forEach(({ say }, i) => step(say, Math.round(lengthOf(i + 1) * 1000), { show: [play.id] }));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('eng-lkg-story-greedy-dog'),
  notes:
    'The Greedy Dog, one beat of the story a step, as one small film at a clear stream in a hill village late in the afternoon (app/stages/puliya.json, app/src/builders/puliya.js). ' +
    'A young village dog greets from a small plank bridge; he is hungry, finds an empty pot and a leaf; he digs out a great white bone and dances with it; he carries it over the bridge, looks down, and another dog with a bone looks up. ' +
    'The other dog is his own mirror picture in the water: the same dog, upside down, at the same moment, so that a child understands it by itself. He wants that bone too, barks, and his own falls in; the rings break the picture, the water grows calm, and the other dog has no bone either. ' +
    'He walks home sad, and there he is happy with a small roti, which he shares. The lines say "bone" (the sheet says roti), so it is a bone. ' +
    'After steps 2, 3, 7, 8 and 10 one small thing is asked: three picture cards, and the right one opens a water lily beside the bridge; nobody has to play. ' +
    'Each act lies on its spoken word in every language (tools/build/dog-times.json). In every step the dog, the water, the kingfisher, the frog, the fish, the stones and the reeds answer when they are touched. ' +
    'Covers the sheet\'s English "Story: The Greedy Dog" and Hindi "कहानी: लालची कुत्ता". Words, layout and times come from tools/build/storydog.js: change them there.',
  objects: [play],
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
