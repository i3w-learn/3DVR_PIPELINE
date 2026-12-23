#!/usr/bin/env node
/**
 * Count and match, as a little play on a plain page.
 *
 *   node tools/build/countmatch.js   writes app/stages/ginopage.json and
 *                                    app/lessons/math-nur-count-match.json
 *
 * The sheet asked for: Nursery Maths "One-to-one matching", LKG Maths "Count
 * and match". What is drawn and how it moves is app/src/builders/ginomilao.js;
 * the second each word is said, in each language, is ginomilao-plan.js.
 *
 * The spoken lines are what the lesson has always said, word for word, so the
 * recorded clips still belong to them. Marathi and Odia come from
 * raw/translations/, as they do for every lesson.
 *
 * (The lesson was first laid at a roadside tea stall. That stage, chaidhaba,
 * is left as it was; no lesson uses it now.)
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS } from '../../app/src/builders/ginomilao-plan.js';
import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-nur-count-match';
const STAGE = 'ginopage';
const PAGE = '#c4e8d8';

/** Each act of the play: how long it stays up in milliseconds (never shorter than it was), and what is said. */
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

const stage = {
  id: STAGE,
  _comment:
    'The page for "Count and match": one soft mint green all round and nothing in it. The round of light, the stand and everything on it are app/src/builders/ginomilao.js. ' +
    'WRITTEN BY tools/build/countmatch.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.4, _comment: 'Low: a bright sky washes the toy colours out.' },
  sun: { position: '-4 7.5 6', color: '#fff6e8', intensity: 1.3, _comment: 'In front, above and to the left: faces are in the light, and each thing throws a short shadow back and to the right.' },
  light: { sky: '#ffffff', ground: '#e6e2dc', intensity: 0.66 },
  shadows: true,
  shadow: { extent: 5, mapSize: 2048, centre: '0 0 -2.1', contact: 0.3, contactLift: 0.012 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    // The unseen floor is kept tiny: a full one would cut the round of light in a hard line.
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, strength: 0, floor: 0.1 } },
  ],
};

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add } = stepsFor(LESSON, tables, old);

const PLAY = 'ginoMilao';
for (const act of ACTS) add(SAY[act][1], SAY[act][0], { show: [PLAY] });

const objects = [
  { id: PLAY, build: 'ginomilao', contact: false, params: { lengths: steps.map((s) => s.duration / 1000).join(',') }, position: at(0, 0.45, -2) },
];

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Count and match, one for one, as a little play on a plain mint page (app/src/builders/ginomilao.js). The partner itself always goes to its partner, and the two of a pair wear one colour: ' +
    'three cups land on three saucers; a fourth cup comes and it has no saucer ("one more"): the 4 stands over the four cups, the 3 in front of the three saucers; three children sit down on three chairs; three birds settle in three nests; three dogs each take a bone. ' +
    'A small number stands over each pair as it is made. Then three apples and five samosas are counted, three number cards are shown, and the right one comes forward to stand beside them. ' +
    'At the end the child claps, the cups find their saucers once more, and two shoes go on two bare feet. ' +
    'Covers the sheet\'s Nursery Maths "One-to-one matching" and LKG Maths "Count and match". ' +
    'When each word is said, in each language, is in app/src/builders/ginomilao-plan.js; words and page come from tools/build/countmatch.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} object, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
