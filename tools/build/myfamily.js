#!/usr/bin/env node
/**
 * Lay the "my family" lesson out in Meena's courtyard.
 *
 *   node tools/build/myfamily.js     rewrites app/stages/parivarangan.json
 *                                    and app/lessons/evs-nur-my-family.json
 *
 * Meena shows the class her family, in the courtyard of her home (घर का
 * आँगन): "Hello kids! I am Meena. Come, meet my family." She waves, the name
 * of the lesson comes up over the door, the door opens and she steps aside.
 * Then ONE person at a time, as the voice names them, comes out of the door
 * and walks right up to the child, half as tall as the picture; their name
 * comes up beside their head, in English and under it in Hindi; and each
 * does one thing with Meena. Her mother has a plate of laddoos and a hug;
 * her father lifts her high; her grandmother pats her head and gives her a
 * sweet; her grandfather comes with his stick and reads her a story; her
 * brother Raju runs out bouncing a ball and throws it to her; her big sister
 * Rani comes from school with her bag and ruffles her hair. Each then goes
 * to stand in a row at the left, smaller and a little paler, so the next
 * has the front alone. The baby is carried out by his mother; his father
 * brings his little sofa, and she sits him on it ("He is sitting on the
 * sofa") and he claps. Then they all come together round him, the grown-ups
 * behind and the children in front, a frame closes round them and a camera
 * flashes: the family photograph. On "I love my family" a heart comes up
 * beside the name of the lesson, and Meena steps out of the picture and
 * holds her hand out to the child: "Who is in your family?"
 *
 * The place is one plain warm page (app/src/builders/studio.js) with one
 * small set on it, close to the child: a round floor of clay tiles raised
 * like a low stage, a low strip of the house wall with a teal door under a
 * round arch, and a tulsi in its pedestal. The set and what the family do
 * are app/src/builders/parivarlife.js; the family themselves, all eight
 * built by one hand, are parivar-folk.js; where everything stands, who they
 * are and the second each thing happens at are parivar-plan.js, which this
 * tool reads too, so a name is always beside the head it belongs to.
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come
 * from raw/translations/, as for every lesson. Steps 2, 3 and 6 say exactly
 * what the "myself" lesson says, so they are the same sentence in every
 * language. The voice was recorded once: what is said, and how long a step
 * lasts, are as they were.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, FOLK, NAMED, PARIVAR_COLOURS as INK, headOf, headSat, parivarPlan } from '../../app/src/builders/parivar-plan.js';
import { letterHeight, loadFont, loadTables, SPACING, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-nur-my-family';
const STAGE = 'parivarangan';

const plan = parivarPlan();
const { eye, floor, spots, times, sofa } = plan;
const r3 = (v) => Number(v.toFixed(3));

/* ------------------------------------------------------------ the words -- */

/** Each name's colour: strong, and none like the one before or after it. The Hindi on its card is in the same colour as the English over it. */
const COLOURS = {
  family: '#7b2fb5',
  mother: '#c2185b',
  father: '#1565c0',
  grandmother: '#00857a',
  grandfather: '#9c4a12',
  brother: '#12863a',
  sister: '#d42a20',
  baby: '#5c5fc4',
};

const TITLE = { word: 'MY FAMILY', hindi: 'मेरा परिवार' };

/** The steps: what happens (ACTS, in parivar-plan.js), the name that is hung, what is said. */
const STEPS = [
  {
    key: 'Family', word: TITLE.word, hindi: TITLE.hindi, length: 9000,
    say: { en: 'Hello kids! I am Meena. Come, meet my family.', hi: 'नमस्ते बच्चो! मैं मीना हूँ। आओ, मेरे परिवार से मिलो।' },
  },
  { key: 'Mother', word: 'MOTHER', hindi: 'माँ', length: 7000, say: { en: 'This is my mother.', hi: 'यह मेरी माँ हैं।' } },
  { key: 'Father', word: 'FATHER', hindi: 'पिता', length: 7000, say: { en: 'This is my father.', hi: 'यह मेरे पिता हैं।' } },
  { key: 'Grandmother', word: 'GRANDMOTHER', hindi: 'दादी', length: 7000, say: { en: 'This is my grandmother.', hi: 'यह मेरी दादी हैं।' } },
  { key: 'Grandfather', word: 'GRANDFATHER', hindi: 'दादा', length: 7000, say: { en: 'This is my grandfather.', hi: 'यह मेरे दादा हैं।' } },
  { key: 'Brother', word: 'BROTHER', hindi: 'भाई', length: 7500, say: { en: 'This is my brother, Raju.', hi: 'यह मेरा भाई राजू है।' } },
  { key: 'Sister', word: 'SISTER', hindi: 'बहन', length: 8000, say: { en: 'This is my big sister, Rani.', hi: 'यह मेरी बड़ी बहन रानी है।' } },
  {
    key: 'Baby', word: 'BABY', hindi: 'मुन्ना', length: 9000,
    say: { en: 'This is our baby. He is sitting on the sofa.', hi: 'यह हमारा मुन्ना है। वह सोफ़े पर बैठा है।' },
  },
  {
    key: 'FamilyAll', length: 9000,
    say: { en: 'This is my family. We all live together.', hi: 'यह मेरा परिवार है। हम सब साथ रहते हैं।' },
  },
  {
    key: 'FamilyAll', length: 10000,
    say: { en: 'I love my family. Who is in your family?', hi: 'मुझे अपने परिवार से बहुत प्यार है। तुम्हारे परिवार में कौन-कौन है?' },
  },
];
if (STEPS.length !== ACTS.length) throw new Error('A step for every act in parivar-plan.js, and an act for every step.');

/* ------------------------------------------------------------ the place -- */

const font = await loadFont();
const tables = await loadTables();

/** How wide a word is, in metres, in letters `tall` metres high. */
const wide = (text, tall) => (tall * 100) / letterHeight(font, text, Infinity, 100);
/** How wide a Hindi word is (as app/src/builders/glyph.js makes it), in a box `tall` high. */
const hindiWide = (text, tall) => {
  const glyphs = [...text].filter((c) => !/[ँऺ-ॏॕ-ॗॢॣ़]/.test(c)).length || 1;
  return glyphs === 1 ? tall : tall * (0.54 * glyphs + 0.4);
};
/** The space between two English words on a card, in letter heights. */
const SPACE = 0.5;
const across = (word, tall) => word.split(' ').reduce((sum, text) => sum + wide(text, tall), 0) + SPACE * tall * (word.split(' ').length - 1);

/**
 * ONE card for all eight names, the name of the lesson among them. Its
 * sizes here are for a card 2.25 m away, where a grown-up being named
 * stands; a card nearer or further is made smaller or bigger by as much, so
 * that all eight look the same size to the child. The English letters are
 * as tall as the Hindi under them (`letter`); only the two longest words,
 * GRANDMOTHER and GRANDFATHER, are made smaller, as tall as fits the card.
 * The card is no wider than keeps its far end inside what a headset shows.
 */
const AT = 2.25;
const CARD = { letter: 0.138, hindi: 0.33, pad: 0.042, edge: 0.055, rim: 0.02, wide: 1.2 };
/** How tall a word's letters are on the card. */
const lettersOf = (word) => Math.min(CARD.letter, (CARD.wide - CARD.edge * 2) / across(word, 1));
CARD.tall = r3(CARD.pad * 2 + CARD.hindi * 0.84 + CARD.letter);
/** How far the near edge of a card is from the middle of the head it is beside: clear of the head, and of the doorway behind it. */
CARD.gap = 0.36;

/**
 * The name of the lesson: over the door, on the plain page above the arch,
 * so it is in the same place when Meena is alone under it on the first step
 * and when the family stand under it for their picture on the last two.
 * Its foot is just over the top of the picture's frame.
 */
const TITLE_AT = { z: -3.9, foot: 2.5 };
TITLE_AT.k = -TITLE_AT.z / AT;
/** The heart of the last step: beside the card, level with it. */
const HEART = { size: 0.6, x: r3((CARD.wide / 2) * TITLE_AT.k + 0.46), y: r3(TITLE_AT.foot + (CARD.tall / 2) * TITLE_AT.k), z: TITLE_AT.z };

const stage = {
  id: STAGE,
  _comment:
    'Meena\'s courtyard (घर का आँगन), for the "my family" lesson: one plain warm page with one small set on it, close to the child. A round floor of clay tiles raised like a low stage, a low strip of the house wall along the back of it with a teal door under a round clay arch, and a tulsi in its pedestal at the right end. ' +
    'The set, the family (built figures: app/src/builders/parivar-folk.js) and what they do on each step are `parivarlife` (app/src/builders/parivarlife.js); `acts` is what happens, in step order. Where everything stands is `parivarPlan` in app/src/builders/parivar-plan.js. ' +
    'WRITTEN BY tools/build/myfamily.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.75, _comment: 'Kept only for its light: the page hides it.' },
  sun: {
    position: '-5 9 8', color: '#fff4e2', intensity: 2.1,
    _comment: 'To the left of the child and behind them: the front of everyone is in the light, and their shadows fall back and to the right.',
  },
  light: { sky: '#fff7ec', ground: '#ffd2a6', intensity: 0.35 },
  shadows: true,
  shadow: { extent: 9, mapSize: 3072, centre: '0 0 -3.1', contact: 0.3, _comment: 'The box is the courtyard and no more, so a shadow is drawn sharp.' },
  start: { position: at(eye.x, eye.y, eye.z), facing: 0 },
  props: [
    {
      build: 'studio', position: '0 0 0', contact: false, castShadow: false,
      params: { color: INK.page, shade: '#8a4a1c', strength: 0.42 },
      _comment: 'The page: one warm colour all round, overhead and underfoot.',
    },
    {
      build: 'parivarlife', position: '0 0 0', contact: false,
      params: { acts: ACTS.join(' '), heart: at(HEART.x, HEART.y, HEART.z), heartSize: HEART.size },
      _comment: 'The courtyard, the family and what they do on each step.',
    },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ----------------------------------------------------------- the lesson -- */

/** As good as not there: a thing that has not come yet. */
const TINY = 0.001;
/** Long after any step has ended. */
const ALWAYS = 120;

/**
 * Not there until second `t` of each step that shows it; then it grows, a
 * little too big, and settles.
 */
function later(object, t) {
  const here = object.position.split(' ').map(Number);
  const place = (when, size) => ({ t: r3(when), at: here, yaw: 0, size, stop: true });
  const from = Math.max(0.05, t);
  return { ...object, perform: { exact: true, path: [place(0, TINY), place(from, TINY), place(from + 0.24, 1.12), place(from + 0.4, 1), place(ALWAYS, 1)] } };
}

/**
 * A name: one white card with the English on it in solid letters and the
 * Hindi under it, bigger, both in one colour, as the names of every other
 * lesson are (English over Hindi). The middle of the card is at `x`,
 * `middle` high, `z`; `k` is how much bigger than the card of 2.25 m it is
 * made, for being further away. A card of its own, so a name reads the same
 * over the plain page or the wall; behind it, showing all round it, an edge
 * of the name's own colour. The letters draw no space, so a name of
 * two words ("MY FAMILY") is two rows of letters side by side.
 */
function sign(key, word, hindi, color, [x, z], middle, k) {
  const words = word.split(' ');
  const height = r3(lettersOf(word) * k), box = r3(CARD.hindi * k), pad = CARD.pad * k;
  const foot = r3(middle - (CARD.tall * k) / 2);
  // The Hindi's ink is from about 0.2 of its box (a matra hung under a letter) to 0.96 of it (one over the line):
  // it sits down into the air under it, and the English stands a clear gap over the top of it.
  const hindiFoot = r3(foot + pad - box * 0.22);
  // A long word's smaller letters stand in the middle of the room there is for the tall ones.
  const lettersFoot = r3(hindiFoot + box * 1.06 + (CARD.letter * k - height) / 2);
  let left = x - across(word, height) / 2;
  const letters = words.map((text, i) => {
    const width = wide(text, height);
    const middleX = left + width / 2;
    left += width + SPACE * height;
    return {
      id: `word${key}${i === words.length - 1 ? '' : `Part${i + 1}`}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height, depth: r3(Math.max(0.016, height * 0.2)), drop: 0, color, float: false, shadow: false, spacing: SPACING },
      position: at(r3(middleX), lettersFoot, r3(z + 0.012 * k)),
    };
  });
  const rim = CARD.rim * k;
  return [
    // Behind the card and a little bigger all round: an edge of the name's own colour, which is the colour its owner wears.
    { id: `edge${key}`, build: 'glyph', contact: false, castShadow: false, params: { char: ' ', height: r3(CARD.tall * k + rim * 2), width: r3(CARD.wide * k + rim * 2), card: color }, position: at(r3(x), r3(foot - rim), r3(z - 0.008 * k)) },
    { id: `card${key}`, build: 'glyph', contact: false, castShadow: false, params: { char: ' ', height: r3(CARD.tall * k), width: r3(CARD.wide * k), card: INK.card }, position: at(r3(x), foot, r3(z)) },
    { id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false, params: { char: hindi, height: box, ink: color, bare: true }, position: at(r3(x), hindiFoot, r3(z + 0.014 * k)) },
    ...letters,
  ];
}

/**
 * The name of the one at the front: BESIDE their head, on the child's right
 * of it, level with it, and a little behind it. That side of the picture
 * is kept for it: nobody waits there, and the doorway is not behind it.
 */
function nameBeside(key, word, hindi, color, [x, z], head) {
  const k = Math.hypot(x - eye.x, z - eye.z) / AT;
  return sign(key, word, hindi, color, [x + (CARD.gap + CARD.wide / 2) * k, z - 0.05], head, k);
}

/** A name comes up card first, then the English on it, then the Hindi: three beats, however many words the English is. */
const rises = (one) => (/^(card|edge)/.test(one.id) ? 0 : /^word/.test(one.id) ? 0.12 : 0.24);

const objects = [];
const shown = [];
STEPS.forEach((each, i) => {
  const act = ACTS[i];
  const who = Object.keys(NAMED).find((name) => NAMED[name] === i + 1);
  const title = () => sign(each.key, TITLE.word, TITLE.hindi, COLOURS.family, [0, TITLE_AT.z], TITLE_AT.foot + (CARD.tall / 2) * TITLE_AT.k, TITLE_AT.k);
  let made;
  if (act === 'hello') {
    made = title().map((one) => later(one, times.hello.title + rises(one)));
  } else if (act === 'family') {
    // The same name, there from the first moment: the family comes together under it.
    made = title();
  } else if (act === 'love') {
    made = null;
  } else if (who === 'baby') {
    made = nameBeside(each.key, each.word, each.hindi, COLOURS.baby, [spots.sofa[0], spots.sofa[1] + 0.04], floor + sofa.seat + headSat(FOLK.baby)).map((one) => later(one, times.named.baby + rises(one)));
  } else {
    made = nameBeside(each.key, each.word, each.hindi, COLOURS[who], spots.front[who], floor + headOf(FOLK[who])).map((one) => later(one, times.named[who] + rises(one)));
  }
  if (made) objects.push(...made);
  shown.push((made ?? objects.filter((one) => /FamilyAll/.test(one.id))).map((one) => one.id));
});

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
STEPS.forEach((each, i) => step(each.say, each.length, { show: shown[i] }));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Meena shows the class her family in the courtyard of her home, on one plain warm page: a round floor of clay tiles raised like a low stage, a low strip of the house wall with a teal door, a tulsi in its pedestal. ' +
    '"Hello kids! I am Meena. Come, meet my family.": she waves, MY FAMILY (मेरा परिवार) comes up over the door, the door opens and she steps aside. Then one person at a time comes out of the door as the voice names them and walks right up to the child; their name comes up beside their head on one white card, in English and under it, bigger, in Hindi; and each does one thing with Meena: ' +
    'mother (माँ) has a plate of laddoos and a hug, father (पिता) lifts her high, grandmother (दादी) pats her head and gives her a sweet, grandfather (दादा) comes with his stick and reads her a story, brother Raju (भाई) runs out bouncing a ball and throws it to her, big sister Rani (बहन) comes with her school bag and ruffles her hair; each then goes to a row at the left, a little paler. The baby (मुन्ना) is carried out by his mother, his father brings his little sofa, she sits him on it and he claps. ' +
    'On the last two steps they all come together round him, the grown-ups behind and the children in front, a frame closes round them and a camera flashes; a heart comes up on "I love my family", and Meena steps out of the picture and holds her hand out to the child. ' +
    'The courtyard and what the family do are `parivarlife` in the place (app/src/builders/parivarlife.js, with parivar-plan.js); the family are eight built figures in one style (parivar-folk.js); the lesson\'s own objects are only the names, all one size. ' +
    'Steps 2, 3 and 6 are the same sentences as in eng-lkg-myself. Words and layout both come from tools/build/myfamily.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
