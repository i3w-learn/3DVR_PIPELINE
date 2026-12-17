#!/usr/bin/env node
/**
 * Lay the "parts of the body" lesson out on its yellow page.
 *
 *   node tools/build/bodyparts.js     rewrites app/lessons/evs-lkg-body-parts.json
 *
 * A boy stands on a page of plain bright yellow (app/stages/bodystudio.json)
 * and shows the parts of his body, ONE at a time: "Hello kids! This is our
 * body…", then the head, the hair, the eyes, the ears, the nose, the mouth,
 * the hands, the tummy, the legs and the feet. A dark arrow and a ring point
 * at the part, its name hangs in the air over him, and he shows it himself: he
 * pats his head, listens with his hands behind his ears, sniffs, rubs his
 * tummy, marches. At the end he touches his nose and his ears as the children
 * are asked to touch theirs.
 *
 * The yellow page was asked for by Manas on 12 December 2026, with a picture
 * of an anatomy page to go by: one figure on a plain ground, and nothing else
 * to look at. The figure was a picture-book boy who stood still; on 17
 * December he asked for what was "still drawn" to be done properly, and the
 * boy became a real one who moves. The boy, what he does, and the arrows and
 * rings that are fixed to him are app/src/builders/bodychild.js.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`). They say
 * exactly what the lesson has always said, in the same order, so their clips
 * (evs-lkg-body-parts-s02.mp3 …) still belong to them. Marathi and Odia come
 * from raw/translations/, as they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { cap } from '../lib/shelf.js';

const LESSON = 'evs-lkg-body-parts';

/**
 * A name is read against yellow, so it is dark and strong, and never orange
 * or yellow. No two that follow one another are alike.
 */
const COLOURS = {
  body: '#c2185b', head: '#1565c0', hair: '#5d3a1a', eyes: '#0b7a33', ears: '#7b2fb5', nose: '#d42a20',
  mouth: '#ad1457', hands: '#00756b', tummy: '#c2185b', legs: '#1565c0', feet: '#6a1b9a',
};

/** Where a name hangs: over his head when he stands close, and clear of it. */
const WHERE = {
  word: { x: 0, y: 2.66, z: -3.7, most: 0.62, widest: 3.6 },
  hindi: { y: 2.08, height: 0.44 },
};
/** The card the Hindi name is written on: white, because a pale yellow card is lost on a yellow page. */
const CARD = '#ffffff';

/** The steps, in the order the lesson has always had. `id` is also what the boy does (`acts` in bodychild.js). */
const STEPS = [
  { id: 'body', word: 'MY BODY', hindi: 'मेरा शरीर', length: 9000, say: { en: 'Hello kids! This is our body. Let us learn the names of its parts.', hi: 'नमस्ते बच्चो! यह हमारा शरीर है। चलो इसके हिस्सों के नाम सीखें।' } },
  { id: 'head', word: 'HEAD', hindi: 'सिर', say: { en: 'This is the head.', hi: 'यह सिर है।' } },
  { id: 'hair', word: 'HAIR', hindi: 'बाल', say: { en: 'This is the hair.', hi: 'ये बाल हैं।' } },
  { id: 'eyes', word: 'EYES', hindi: 'आँखें', say: { en: 'These are the eyes. We see with our eyes.', hi: 'ये आँखें हैं। आँखों से हम देखते हैं।' } },
  { id: 'ears', word: 'EARS', hindi: 'कान', say: { en: 'These are the ears. We hear with our ears.', hi: 'ये कान हैं। कानों से हम सुनते हैं।' } },
  { id: 'nose', word: 'NOSE', hindi: 'नाक', say: { en: 'This is the nose. We smell with our nose.', hi: 'यह नाक है। नाक से हम सूँघते हैं।' } },
  { id: 'mouth', word: 'MOUTH', hindi: 'मुँह', say: { en: 'This is the mouth. We eat and speak with our mouth.', hi: 'यह मुँह है। मुँह से हम खाते और बोलते हैं।' } },
  { id: 'hands', word: 'HANDS', hindi: 'हाथ', say: { en: 'These are the hands. We do our work with our hands.', hi: 'ये हाथ हैं। हाथों से हम काम करते हैं।' } },
  { id: 'tummy', word: 'TUMMY', hindi: 'पेट', say: { en: 'This is the tummy.', hi: 'यह पेट है।' } },
  { id: 'legs', word: 'LEGS', hindi: 'पैर', say: { en: 'These are the legs. We walk with our legs.', hi: 'ये पैर हैं। पैरों से हम चलते हैं।' } },
  { id: 'feet', word: 'FEET', hindi: 'पंजे', say: { en: 'These are the feet.', hi: 'ये पंजे हैं।' } },
];

/** The last step: he touches his nose and then his ears, for the children to touch their own. */
const TOUCH = { id: 'touch', length: 10000, say: { en: 'Now touch your own nose! Now touch your ears!', hi: 'अब अपनी नाक छुओ! अब अपने कान छुओ!' } };
/** How long a step stays up, in milliseconds, if it does not say. */
const LENGTH = 7500;

const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, WHERE);
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

const child = {
  id: 'child', build: 'bodychild', position: '0 0 0', contact: false,
  params: { acts: [...STEPS, TOUCH].map((step) => step.id).join(' '), height: 1.4 },
};
const objects = [child];
const { steps, add: step } = stepsFor(LESSON, tables, old);

const names = {};
for (const each of STEPS) {
  names[each.id] = sign(cap(each.id), each.word, each.hindi, COLOURS[each.id]);
  for (const one of names[each.id]) if (one.build === 'glyph') one.params.card = CARD;
  objects.push(...names[each.id]);
  step(each.say, each.length ?? LENGTH, { show: [...names[each.id].map((one) => one.id), child.id] });
}
step(TOUCH.say, TOUCH.length, { show: [...names.body.map((one) => one.id), child.id] });

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'bodystudio',
  notes:
    'The parts of the body, shown by a real boy on a page of plain bright yellow with nothing else on it (Manas asked for the yellow page on 12 December 2026, and on 17 December for the drawn figure to be done properly). ' +
    'One part at a time: a dark arrow and a ring point at it, its name hangs in the air over him in solid letters and in Hindi, and he shows it himself. He pats his head, runs his fingers through his hair, looks about under his hand, listens, sniffs, eats and talks, claps, rubs his tummy, marches, taps his toes. ' +
    'On the last step he touches his nose and then his ears with the children. He steps up close for the parts of the face and back for his legs and feet; he is 1.4 m tall, so that up close his eyes are level with theirs. ' +
    'What he does, and the arrows and rings fixed to him, are app/src/builders/bodychild.js. The words are the ones the lesson has always had, so their clips are the old ones. ' +
    'Words and layout both come from tools/build/bodyparts.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
