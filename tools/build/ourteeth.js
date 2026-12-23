#!/usr/bin/env node
/**
 * Lay out the our-teeth lesson: a little play about teeth on one plain page.
 *
 *   node tools/build/ourteeth.js   writes app/stages/toothstudio.json
 *                                  and app/lessons/evs-ukg-our-teeth.json
 *
 * The lesson used to be taught in a drawn clinic: a room with a chair, a
 * lamp, cupboards, posters, toys and balloons, where the teeth were a small
 * thing on a counter. Now there is one fresh colour all round, one low stand
 * close to the child, and on it only what the voice is talking about, big:
 * a friendly tooth called Toothy, a large toy smile (gums and twenty teeth), a
 * little girl, and her dentist. Every line is acted as it is said.
 *
 * What is drawn and what happens, second by second in each language, is
 * app/src/builders/teethplay.js. This tool says the words, stands the play in
 * front of the child, and hangs the name of each step: solid letters and
 * their Hindi on a card, always in the same place (above Toothy, to the
 * right), always as tall. A name of two words stands in two rows. The one step
 * that names two groups (fruit, vegetables) has each name over its own group.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. A clip is named after its step
 * (evs-ukg-our-teeth-s04.mp3): adding or moving a step means recording again
 * from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-ukg-our-teeth';
const STAGE = 'toothstudio';

/** The stand: where its middle is, how high its top, how far it reaches to each side and to front and back. Its near edge shows just over the teacher's caption bar, even when that has two rows. */
const STAND = { x: 0, y: 0.45, z: -2.6, wide: 2.05, deep: 0.76 };

/** The name of a step: its middle, the foot of the Hindi card, how tall the card and the letters are, and the gaps. `hindi` is the size of the Hindi letters, one size for every word. The top of the upper row is 28 degrees above the child's eyes. */
const NAME = { x: 1.66, z: -2.9, foot: 1.86, card: 0.33, hindi: 0.23, gap: 0.05, letters: 0.23, row: 0.06, depth: 0.03, colour: '#e0301e', ink: '#5a2a22', paper: '#fffaf0' };

/**
 * The steps, in order. `act` is what teethplay.js does. `rows` is the name,
 * in one row or two. `length` is the least the step may last.
 */
const STEPS = [
  {
    act: 'hello', rows: ['TEETH'], hindi: 'दाँत', length: 10500,
    say: { en: 'Hello kids! Welcome to the tooth clinic. Today we will learn about our teeth!', hi: 'नमस्ते बच्चो! दाँतों के क्लिनिक में आपका स्वागत है। आज हम अपने दाँतों के बारे में सीखेंगे!' },
  },
  {
    act: 'milk', rows: ['MILK', 'TEETH'], hindi: 'दूध के दाँत', length: 12000,
    say: { en: 'Little children have milk teeth. When we grow up, a milk tooth falls out, and a new, strong tooth grows in its place.', hi: 'छोटे बच्चों के दूध के दाँत होते हैं। जब हम बड़े होते हैं, तो दूध का दाँत गिर जाता है, और उसकी जगह नया, मज़बूत दाँत आता है।' },
  },
  {
    act: 'front', rows: ['FRONT', 'TEETH'], hindi: 'आगे के दाँत', length: 9500,
    say: { en: 'Our front teeth are sharp. They cut and bite our food, like this apple!', hi: 'हमारे आगे के दाँत तेज़ होते हैं। वे खाना काटते हैं, जैसे यह सेब!' },
  },
  {
    act: 'back', rows: ['BACK', 'TEETH'], hindi: 'दाढ़', length: 9000,
    say: { en: 'Our back teeth are big and flat. They chew and grind our food.', hi: 'हमारी दाढ़ें बड़ी और चपटी होती हैं। वे खाने को चबाती और पीसती हैं।' },
  },
  {
    act: 'brush', rows: ['BRUSH'], hindi: 'ब्रश', length: 9000,
    say: { en: 'We brush our teeth two times a day: in the morning, and at night before we sleep.', hi: 'हम दिन में दो बार ब्रश करते हैं: सुबह, और रात को सोने से पहले।' },
  },
  {
    act: 'updown', rows: ['UP AND', 'DOWN'], hindi: 'ऊपर-नीचे', length: 10000,
    say: { en: 'Brush gently, up and down, and round and round. Brush every tooth!', hi: 'धीरे-धीरे ब्रश करो, ऊपर-नीचे, और गोल-गोल। हर दाँत को ब्रश करो!' },
  },
  {
    act: 'rinse', rows: ['RINSE'], hindi: 'कुल्ला', length: 9500,
    say: { en: 'Then we rinse our mouth with clean water, and spit it out.', hi: 'फिर हम साफ़ पानी से कुल्ला करते हैं, और पानी बाहर थूक देते हैं।' },
  },
  {
    act: 'sweets', rows: ['SWEETS'], hindi: 'मिठाई', length: 9000,
    say: { en: 'Too many sweets and toffees hurt our teeth. Oh no, the tooth is sad!', hi: 'बहुत ज़्यादा मिठाई और टॉफ़ी हमारे दाँतों को खराब करती हैं। अरे, दाँत उदास हो गया!' },
  },
  {
    act: 'fruit', rows: ['FRUIT'], hindi: 'फल', x: -1.8, length: 9500,
    also: { act: 'veg', rows: ['VEGETABLES'], hindi: 'सब्ज़ियाँ', x: 1.84 },
    say: { en: 'Fruits and vegetables keep our teeth strong. Look, the tooth is happy again!', hi: 'फल और सब्ज़ियाँ हमारे दाँतों को मज़बूत रखते हैं। देखो, दाँत फिर से खुश है!' },
  },
  {
    act: 'dentist', rows: ['DENTIST'], hindi: 'दाँतों की डॉक्टर', length: 10000,
    say: { en: 'We visit the dentist to check our teeth. Open wide! Your teeth are healthy.', hi: 'हम दाँत दिखाने डॉक्टर के पास जाते हैं। मुँह खोलो! तुम्हारे दाँत स्वस्थ हैं।' },
  },
  {
    act: 'bye', rows: ['SMILE'], hindi: 'मुस्कान', length: 8000,
    say: { en: 'Brush every day, eat good food, and smile! Bye bye, kids!', hi: 'रोज़ ब्रश करो, अच्छा खाना खाओ, और मुस्कुराओ! बाय-बाय, बच्चो!' },
  },
];

const font = await loadFont();
const tables = await loadTables();
const r3 = (n) => Number(n.toFixed(3));
/** How wide a word is for each metre its letters are tall. */
const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);

/** The name of a step. teethplay.js brings each piece up as its word is said, by these ids. */
function named({ act, rows, hindi, x: middle = NAME.x }) {
  const made = [];
  const base = NAME.foot + NAME.card + NAME.gap;
  rows.forEach((row, r) => {
    const words = row.split(' '), GAP = 0.5;
    const all = words.reduce((sum, w) => sum + wide(w), 0) + GAP * (words.length - 1);
    let left = middle - (all * NAME.letters) / 2;
    for (const word of words) {
      const width = wide(word) * NAME.letters;
      made.push({
        id: `word${act}${'ABC'[made.length]}`, build: 'letter3d', contact: false, castShadow: false,
        params: { char: word, height: NAME.letters, depth: NAME.depth, drop: 0, color: NAME.colour, float: false, shadow: false, spacing: SPACING },
        position: at(r3(left + width / 2), r3(base + (rows.length - 1 - r) * (NAME.letters + NAME.row)), NAME.z),
      });
      left += width + GAP * NAME.letters;
    }
  });
  made.push({
    id: `hindi${act}`, build: 'teethcard', contact: false, castShadow: false,
    params: { char: hindi, letters: NAME.hindi, height: NAME.card, card: NAME.paper, ink: NAME.ink },
    position: at(middle, NAME.foot, NAME.z),
  });
  return made;
}

/* ------------------------------------------------------- the page -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the our-teeth lesson is played on: one fresh mint colour all round, overhead and underfoot, and nothing in it. The lesson stands one low stand in front of the child; ' +
    'on the brushing step the page itself turns to a sunny morning and then to a deep blue night. ' +
    'Drawn by app/src/builders/studio.js; the play is app/src/builders/teethplay.js. WRITTEN BY tools/build/ourteeth.js: change the page there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.34, _comment: 'Low: it is kept for a little shine on the teeth; a bright sky makes white teeth flat.' },
  sun: { position: '-4 7.5 6.5', color: '#fff6ea', intensity: 1.45, _comment: 'To the child\'s left, in front and above: faces and teeth are in the light, and the right side of each white tooth is a little darker, so its round shape is seen.' },
  light: { sky: '#ffffff', ground: '#cfeee8', intensity: 0.45 },
  shadows: true,
  shadow: { extent: 5, mapSize: 3072, centre: '0 0 -2.5', contact: 0.3, contactLift: 0.012, _comment: 'Everything is on the stand, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: '#a5e3d8', shade: '#3a8a80', strength: 0 } },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const play = {
  id: 'teethPlay', build: 'teethplay', contact: false,
  params: { acts: STEPS.map((one) => one.act).join(' '), stand: STAND.y, wide: STAND.wide, deep: STAND.deep },
  position: at(STAND.x, STAND.y, STAND.z),
};
/** "Two times a day": a big 2 standing beside the girl. */
const two = {
  id: 'numTwo', build: 'letter3d', contact: false, castShadow: false,
  params: { char: '2', height: 0.56, depth: 0.09, drop: 0, color: '#ff5a34', float: false, shadow: false },
  position: at(0.56, STAND.y + 0.02, STAND.z + 0.12),
};
const objects = [play, two];
for (const each of STEPS) {
  const name = [...named(each), ...(each.also ? named(each.also) : [])];
  objects.push(...name);
  step(each.say, each.length, { show: [play.id, ...name.map((one) => one.id), ...(each.act === 'brush' ? [two.id] : [])] });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Our teeth, as a little play on one plain page (app/src/builders/teethplay.js): Toothy, a big friendly tooth; a large toy smile with gums and twenty teeth; a little girl; and her dentist. ' +
    'TEETH: Toothy runs in and waves, the smile hops in, its teeth twinkle one after another. MILK TEETH: small milk teeth glow, one wiggles twice and pops out into Toothy\'s hands, and a bigger, brighter tooth rises slowly into the gap. ' +
    'FRONT TEETH: they light up and close on Toothy\'s apple, which comes away with a clean bite out of it. BACK TEETH: the smile turns, the back teeth light up and grind a piece of apple to crumbs. ' +
    'BRUSH: the girl brushes, a big 2, a sunny morning, then a moonlit night in her night clothes, and a yawn. UP AND DOWN: Toothy brushes the smile up and down, round and round, then every tooth, each turning bright. ' +
    'RINSE: a glass of water, full cheeks left and right, and out into the basin, then once more, slowly. SWEETS: they rain down and lie in heaps on both sides of Toothy, a small dark hole comes, he is sad and holds his cheek. FRUIT: apple and banana dance in on the left under FRUIT and light up, carrot and cucumber on the right under VEGETABLES, the sweets are pushed off, the spot goes, he flexes his arms and jumps. ' +
    'DENTIST: the girl opens wide, the dentist looks with a little round mirror: thumbs up. SMILE: brush, food, smile, and everybody waves. ' +
    'What happens goes by the seconds each word is said in each of the four languages (`WHEN` in teethplay.js, read off the clips). The words are what the lesson has always said, so the clips are the old ones. ' +
    'Words and layout come from tools/build/ourteeth.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps (${steps.map((one) => one.duration).join(' ')}); ${path.relative(ROOT, stageFile(STAGE))}`);
