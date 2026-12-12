#!/usr/bin/env node
/**
 * Lay the "parts of the body" lesson out on its yellow page.
 *
 *   node tools/build/bodyparts.js     rewrites app/lessons/evs-lkg-body-parts.json
 *
 * A boy stands on a page of plain bright yellow (app/stages/bodystudio.json)
 * and the lesson names the parts of his body, ONE at a time: "Hello kids!
 * This is our body…", then the head, the hair, the eyes, the ears, the nose,
 * the mouth, the hands, the tummy, the legs and the feet. The boy never
 * changes; what changes is where the dark arrow and ring point, and the name
 * in the air over his head.
 *
 * The yellow page was asked for by Manas on 12 December 2026, with a picture
 * of an anatomy page to go by: one figure on a plain ground, and nothing else
 * to look at. Before that the boy stood in the yard of a house, and the eye
 * went to the house.
 *
 * The parts of a face are small. So for the head and what is on it the boy
 * stands NEAR, a metre off; for the hands and the tummy he stands a little
 * further; and for the whole body, the legs and the feet he stands FAR,
 * where his feet are still in view. He is the same size in all three places.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`). Steps 2
 * to 12 say exactly what the lesson has always said, in the same order, so
 * the clips recorded for them (evs-lkg-body-parts-s02.mp3 …) still belong to
 * them. Step 1 is the old first line with "Hello kids!" before it, so it is
 * recorded again. Marathi and Odia come from raw/translations/, as they do
 * for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { homePlan } from '../../app/src/builders/home-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { arrow, ring, standers, towardsChild } from '../lib/homeyard.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { cap } from '../lib/shelf.js';

const LESSON = 'evs-lkg-body-parts';
/**
 * The page has no house on it, but a person stands where one stands in the
 * yard, so the yard's sums are used. Two things are this lesson's own. The
 * name hangs lower, because there is no roof to clear. And the boy's three
 * places are his own: a picture-book boy has a head a third of his height,
 * so he need not come as near as a real boy must for his nose to be seen.
 */
const yard = homePlan();
const plan = {
  ...yard,
  // Lower than over the roof of a house: just clear of his hair when he stands near.
  word: { ...yard.word, y: 3.45 },
  hindi: { ...yard.hindi, y: 2.78 },
  body: { far: -2.45, mid: -2.05, near: -1.5 },
};

/**
 * The child whose body it is: a picture-book boy in a red shirt, blue jeans
 * and red shoes, with a big head, big eyes and ears that stand out. Chosen
 * for three reasons: he is friendly to look at, every one of the ten parts
 * can be seen on him, and red and blue are strong against yellow (the boy
 * who stood in the yard wore a yellow kurta, which the page would swallow).
 * A good deal taller than life, so that his face is big when he stands near.
 */
const CHILD = { model: 'realkid', tall: 1.6 };

/**
 * A name is read against yellow, so it is dark and strong, and never orange
 * or yellow. No two that follow one another are alike.
 */
const COLOURS = {
  body: '#c2185b', head: '#1565c0', hair: '#5d3a1a', eyes: '#0b7a33', ears: '#7b2fb5', nose: '#d42a20',
  mouth: '#ad1457', hands: '#00756b', tummy: '#c2185b', legs: '#1565c0', feet: '#6a1b9a',
};

/**
 * The one colour of every arrow and ring: nearly black. The yard's are red,
 * and this boy's shirt and shoes are red. Black on yellow is the strongest
 * pair there is (it is why road signs use it), and it shows on his red
 * shirt, his blue jeans and his skin alike.
 */
const POINTER = '#16163a';

/** The card the Hindi name is written on: white, because the yard's pale yellow card is lost on a yellow page. */
const CARD = '#ffffff';

/**
 * Where his parts are, measured on the model: to the child's right of his
 * middle, up from the ground and out towards the child, each as a part of
 * his height. Found by measuring the model and then by looking at pictures.
 */
const PARTS = {
  head: [0, 0.84, 0.14],
  hair: [-0.02, 0.975, 0.11],
  eyes: [0, 0.792, 0.12],
  earLeft: [-0.128, 0.765, 0.03],
  earRight: [0.128, 0.765, 0.03],
  nose: [-0.002, 0.742, 0.13],
  mouth: [0.003, 0.714, 0.12],
  handLeft: [-0.245, 0.355, 0.02],
  handRight: [0.245, 0.355, 0.02],
  tummy: [0, 0.47, 0.07],
  legs: [0, 0.255, 0.05],
  feet: [0, 0.06, 0.08],
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, plan);
const person = standers(library, plan);
const ids = (list) => list.map((made) => made.id);

/** The boy in each of his three places: how far towards the child each is from where a person stands. */
const places = {
  far: plan.body.far - plan.stand.z,
  mid: plan.body.mid - plan.stand.z,
  near: plan.body.near - plan.stand.z,
};
// He rocks only a very little, so that an arrow at his nose stays at his nose.
const boy = {
  far: person('child', CHILD, 0, places.far, { rock: 4 }),
  mid: person('childMid', CHILD, 0, places.mid, { rock: 4 }),
  near: person('childNear', CHILD, 0, places.near, { rock: 4 }),
};

/**
 * Pointers at a part, for the boy standing `where`. A pointer hangs a few
 * centimetres nearer the child than the part, on the line from the child's
 * eyes to it, so it is never inside him. Sizes are parts of his height.
 */
const pointers = (where) => {
  const z = plan.stand.z + places[where];
  const out = where === 'near' ? 0.05 : 0.12;
  const spot = (part, right = 0, up = 0) => {
    const [x, y, front] = PARTS[part];
    return towardsChild([plan.stand.x + (x + right) * CHILD.tall, (y + up) * CHILD.tall, z + front * CHILD.tall], out);
  };
  return {
    /** An arrow with its tip `right` and `up` of the part, coming `from` a direction, `length` long. */
    arrow(id, part, [right, up], from, length) {
      const { place, keep } = spot(part, right, up);
      return arrow(id, place, from, length * CHILD.tall * keep);
    },
    /** A ring round the part, `wide` by `tall`. */
    ring(id, part, wide, tall) {
      const { place, keep } = spot(part);
      return ring(id, place, wide * CHILD.tall * keep, tall * CHILD.tall * keep, where === 'near' ? 0.009 : 0.02);
    },
  };
};
const near = pointers('near');
const mid = pointers('mid');
const far = pointers('far');

/** How long an arrow is, as a part of his height: short by his face, longer by his body. */
const SHORT = 0.13;
const LONG = 0.27;

/**
 * The steps, in the order the lesson has always had. `where` is where the
 * boy stands; `point` is what points at the part.
 */
const STEPS = [
  {
    id: 'body', where: 'far', word: 'MY BODY', hindi: 'मेरा शरीर', length: 8000,
    say: { en: 'Hello kids! This is our body. Let us learn the names of its parts.', hi: 'नमस्ते बच्चो! यह हमारा शरीर है। चलो इसके हिस्सों के नाम सीखें।' },
    point: [],
  },
  {
    id: 'head', where: 'near', word: 'HEAD', hindi: 'सिर', length: 7500,
    say: { en: 'This is the head.', hi: 'यह सिर है।' },
    point: [near.ring('headRing', 'head', 0.3, 0.35), near.arrow('headArrow', 'head', [-0.16, 0], 180, SHORT)],
  },
  {
    id: 'hair', where: 'near', word: 'HAIR', hindi: 'बाल', length: 7500,
    say: { en: 'This is the hair.', hi: 'ये बाल हैं।' },
    point: [near.arrow('hairArrow', 'hair', [-0.03, 0.005], 120, SHORT)],
  },
  {
    id: 'eyes', where: 'near', word: 'EYES', hindi: 'आँखें', length: 7500,
    say: { en: 'These are the eyes. We see with our eyes.', hi: 'ये आँखें हैं। आँखों से हम देखते हैं।' },
    point: [near.ring('eyesRing', 'eyes', 0.17, 0.062), near.arrow('eyesArrow', 'eyes', [-0.092, 0], 180, SHORT)],
  },
  {
    id: 'ears', where: 'near', word: 'EARS', hindi: 'कान', length: 7500,
    say: { en: 'These are the ears. We hear with our ears.', hi: 'ये कान हैं। कानों से हम सुनते हैं।' },
    point: [
      near.ring('earRingLeft', 'earLeft', 0.052, 0.078), near.arrow('earArrowLeft', 'earLeft', [-0.031, 0], 180, SHORT),
      near.ring('earRingRight', 'earRight', 0.052, 0.078), near.arrow('earArrowRight', 'earRight', [0.031, 0], 0, SHORT),
    ],
  },
  {
    id: 'nose', where: 'near', word: 'NOSE', hindi: 'नाक', length: 7500,
    say: { en: 'This is the nose. We smell with our nose.', hi: 'यह नाक है। नाक से हम सूँघते हैं।' },
    point: [near.ring('noseRing', 'nose', 0.05, 0.045), near.arrow('noseArrow', 'nose', [-0.026, -0.011], 205, SHORT)],
  },
  {
    id: 'mouth', where: 'near', word: 'MOUTH', hindi: 'मुँह', length: 7500,
    say: { en: 'This is the mouth. We eat and speak with our mouth.', hi: 'यह मुँह है। मुँह से हम खाते और बोलते हैं।' },
    point: [near.ring('mouthRing', 'mouth', 0.105, 0.046), near.arrow('mouthArrow', 'mouth', [-0.053, -0.013], 205, SHORT)],
  },
  {
    id: 'hands', where: 'mid', word: 'HANDS', hindi: 'हाथ', length: 7500,
    say: { en: 'These are the hands. We do our work with our hands.', hi: 'ये हाथ हैं। हाथों से हम काम करते हैं।' },
    point: [
      mid.ring('handRingLeft', 'handLeft', 0.1, 0.13), mid.arrow('handArrowLeft', 'handLeft', [-0.056, 0], 180, LONG),
      mid.ring('handRingRight', 'handRight', 0.1, 0.13), mid.arrow('handArrowRight', 'handRight', [0.056, 0], 0, LONG),
    ],
  },
  {
    id: 'tummy', where: 'mid', word: 'TUMMY', hindi: 'पेट', length: 7500,
    say: { en: 'This is the tummy.', hi: 'यह पेट है।' },
    point: [mid.ring('tummyRing', 'tummy', 0.19, 0.16), mid.arrow('tummyArrow', 'tummy', [-0.1, 0], 180, LONG)],
  },
  {
    id: 'legs', where: 'far', word: 'LEGS', hindi: 'पैर', length: 7500,
    say: { en: 'These are the legs. We walk with our legs.', hi: 'ये पैर हैं। पैरों से हम चलते हैं।' },
    point: [
      far.ring('legsRing', 'legs', 0.25, 0.3),
      far.arrow('legsArrowLeft', 'legs', [-0.132, 0], 180, LONG), far.arrow('legsArrowRight', 'legs', [0.132, 0], 0, LONG),
    ],
  },
  {
    id: 'feet', where: 'far', word: 'FEET', hindi: 'पंजे', length: 7500,
    say: { en: 'These are the feet.', hi: 'ये पंजे हैं।' },
    point: [
      far.ring('feetRing', 'feet', 0.34, 0.15),
      far.arrow('feetArrowLeft', 'feet', [-0.175, 0.01], 160, LONG), far.arrow('feetArrowRight', 'feet', [0.175, 0.01], 20, LONG),
    ],
  },
];

/** The last step: the boy near again, with his nose and his ears pointed at, for the child to touch their own. */
const TOUCH = {
  length: 9000,
  say: { en: 'Now touch your own nose! Now touch your ears!', hi: 'अब अपनी नाक छुओ! अब अपने कान छुओ!' },
  // The nose's own arrow would lie across the left ear's: the three rings and the two ear arrows are enough.
  show: ['noseRing', 'earRingLeft', 'earArrowLeft', 'earRingRight', 'earArrowRight'],
};

/**
 * The checker adds up every model the lesson places, and twice over because
 * the page has sun shadows. The boy is placed three times (far, nearer, near)
 * but a step shows one of him.
 */
const BUDGET = {
  triangles: 150000,
  drawCalls: 120,
  why:
    'The boy is placed three times (far for his whole body, legs and feet, nearer for his hands and tummy, and near for the parts of his face), but a step shows one of him; the checker counts all three, and twice over because the page has sun shadows. Nothing else stands on the page.',
};

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const objects = [boy.far, boy.mid, boy.near];
const { steps, add: step } = stepsFor(LESSON, tables, old);

/** The yard's arrows, rings and name cards, in this page's colours. */
const onYellow = (made) => {
  for (const one of made) {
    if (one.build === 'partarrow' || one.build === 'partring') one.params.color = POINTER;
    if (one.build === 'glyph') one.params.card = CARD;
  }
  return made;
};

const names = {};
for (const each of STEPS) {
  names[each.id] = onYellow(sign(cap(each.id), each.word, each.hindi, COLOURS[each.id]));
  onYellow(each.point);
  objects.push(...names[each.id], ...each.point);
  step(each.say, each.length, { show: [...ids(names[each.id]), boy[each.where].id, ...ids(each.point)] });
}
step(TOUCH.say, TOUCH.length, { show: [...ids(names.body), boy.near.id, ...TOUCH.show] });

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'bodystudio',
  notes:
    'The parts of the body, taught on a picture-book boy standing on a page of plain bright yellow, with nothing else on it (Manas asked for the yellow page on 12 December 2026). "Hello kids! This is our body…" first, the whole of him under MY BODY. ' +
    'Then one part at a time: a dark arrow and a ring point at the head, the hair, the eyes, the ears, the nose, the mouth, the hands, the tummy, the legs and the feet, and the part\'s name hangs in the air over his head in solid letters and in Hindi. ' +
    'For the head and what is on it he stands near, because the parts of a face are small; for the hands and the tummy a little further; for the whole body, the legs and the feet he stands far, where his feet can be seen. He is the same size in all three places, 1.6 m, taller than life. ' +
    'The last step shows him near again with rings round his nose and his ears, for the children to touch their own. ' +
    'Steps 2 to 12 say what the lesson has always said, so their clips are the old ones; step 1 is the old line with "Hello kids!". ' +
    'Words and layout both come from tools/build/bodyparts.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
