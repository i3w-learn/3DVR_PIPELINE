#!/usr/bin/env node
/**
 * Lay the "my family" lesson out in the family's sitting room.
 *
 *   node tools/build/myfamily.js     rewrites app/stages/familyroom.json
 *                                    and app/lessons/evs-nur-my-family.json
 *
 * Meena (the girl of the "myself" lesson) shows the class her family, at
 * home in their sitting room: "Hello kids! I am Meena. Come, meet my
 * family.", then ONE person at a time, each standing in their own place in
 * the room with who they are in solid letters over the sofa and in Hindi on
 * a card: her mother, her father, her grandmother, her grandfather, her
 * brother Raju, her big sister Rani, and the baby sitting on the sofa. Then
 * all of them together, where each has stood, as a family stands for a
 * photograph: the grown-ups at the back, the children and the baby in front.
 *
 * Each person is named in the place they stand in the family picture, so
 * the last step is the people the child has just met, in the same places,
 * all at once; and nothing moves between steps.
 *
 * The room is a real one (raw/realsittingroom, "Simple Modern Living Room"
 * by dylanheyes): its curved white sofa and its white rug are taken out and
 * its walls are a warm cream, and it is furnished here with a brown classic
 * sofa and two armchairs, a Persian rug, a clock and a plant. Its fourth
 * wall, behind the child, is open.
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come
 * from raw/translations/, as for every lesson. Steps 2, 3 and 6 say exactly
 * what the "myself" lesson says, so they are the same sentence in every
 * language.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { letterHeight, loadFont, loadTables, SPACING, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'evs-nur-my-family';
const STAGE = 'familyroom';

/* ------------------------------------------------------------- the room -- */

/**
 * All in the lesson's metres. The room (5.1 m across, 6.8 m deep, 2.9 m to
 * the ceiling) is moved so its floor is the ground, its side walls are
 * 2.55 m either side of the child and the inside of its front wall is
 * 2.28 m in front of the middle (`shift`); its open side is behind the
 * child, who sits 4 m from the front wall and looks at it, where the sofa is.
 */
const ROOM = { front: -2.28, shift: { x: 0.55, y: -0.135, z: 0.9 } };
// A little further back than it was first (1.7): the children stand in front, and from there their feet were under the teacher's bar on a flat screen.
const CHILD = { z: 2.1, eye: 1.25 };

/** Where the sofa stands (its middle), against the front wall, and the height of its seat. */
const SOFA_Z = ROOM.front + 0.462 + 0.05;
const SEAT = 0.44;

/**
 * Where the name hangs: in the air over the family, under the ceiling and
 * in front of the low lip of it that runs along the front wall (which hides
 * anything hung against that wall), high enough that nobody's head is in
 * front of its letters from where the child sits (the father's head, the
 * tallest, is 10° over the child's eyes; the bottom of the Hindi card 11°).
 */
const WORD = { y: 2.42, z: -1.5, most: 0.3, widest: 2.4 };
const HINDI = { y: 2.04, z: -1.5, height: 0.32 };

/** Each name's colour: strong, none alike, none yellow (the Hindi card is yellow). */
const COLOURS = {
  family: '#7b2fb5',
  meena: '#e8590c',
  mother: '#c2185b',
  father: '#1565c0',
  grandmother: '#00857a',
  grandfather: '#9c4a12',
  brother: '#12863a',
  sister: '#d42a20',
  baby: '#5c6bc0',
};

/**
 * The family, life size (the room is small, and in it they look the size
 * people are). Where each stands is their place in the family picture:
 * `x` right of the middle, `z` in the room. The baby sits in the middle of
 * the sofa; the grown-ups stand in front of the sofa, two at each end of
 * it, and the children in front of them, the same way, so that nobody
 * stands between the child and the baby.
 *
 * The mother and father breathe and shift their weight, with the movement
 * their models came with; the others cannot move of themselves, so each
 * rocks a very little from side to side, as someone standing and looking
 * about does.
 */
const FAMILY = {
  grandfather: { model: 'realturbanman', tall: 1.66, x: -1.6, z: -1.05 },
  grandmother: { model: 'realgrandma', tall: 1.55, x: -0.82, z: -1.12 },
  mother: { model: 'realwoman', tall: 1.6, x: 0.82, z: -1.12, clip: 'mixamo.com', clipSpeed: 0.8 },
  father: { model: 'realman', tall: 1.72, x: 1.62, z: -1.05, clip: 'mixamo.com', clipSpeed: 0.8 },
  sister: { model: 'realbigsister', tall: 1.25, x: -1.22, z: -0.5 },
  brother: { model: 'realboy', tall: 1.12, x: -0.55, z: -0.42, face: 8 },
  baby: { model: 'realsittingbaby', tall: 0.44, x: 0, y: SEAT, z: SOFA_Z + 0.08, still: true },
  meena: { model: 'realgirlmid', tall: 1.02, x: 0.75, z: -0.45, face: -8 },
};


/* ------------------------------------------------------------ the words -- */

const TITLE = { word: 'MY FAMILY', hindi: 'मेरा परिवार' };

/** The steps: who is shown, the name over the sofa, what is said. */
const STEPS = [
  {
    who: ['meena'], key: 'Family', word: TITLE.word, hindi: TITLE.hindi, colour: COLOURS.family, length: 9000,
    say: { en: 'Hello kids! I am Meena. Come, meet my family.', hi: 'नमस्ते बच्चो! मैं मीना हूँ। आओ, मेरे परिवार से मिलो।' },
  },
  { who: ['mother'], key: 'Mother', word: 'MOTHER', hindi: 'माँ', length: 7000, say: { en: 'This is my mother.', hi: 'यह मेरी माँ हैं।' } },
  { who: ['father'], key: 'Father', word: 'FATHER', hindi: 'पिता', length: 7000, say: { en: 'This is my father.', hi: 'यह मेरे पिता हैं।' } },
  { who: ['grandmother'], key: 'Grandmother', word: 'GRANDMOTHER', hindi: 'दादी', length: 7000, say: { en: 'This is my grandmother.', hi: 'यह मेरी दादी हैं।' } },
  { who: ['grandfather'], key: 'Grandfather', word: 'GRANDFATHER', hindi: 'दादा', length: 7000, say: { en: 'This is my grandfather.', hi: 'यह मेरे दादा हैं।' } },
  { who: ['brother'], key: 'Brother', word: 'BROTHER', hindi: 'भाई', length: 7500, say: { en: 'This is my brother, Raju.', hi: 'यह मेरा भाई राजू है।' } },
  { who: ['sister'], key: 'Sister', word: 'SISTER', hindi: 'बहन', length: 8000, say: { en: 'This is my big sister, Rani.', hi: 'यह मेरी बड़ी बहन रानी है।' } },
  {
    who: ['baby'], key: 'Baby', word: 'BABY', hindi: 'मुन्ना', length: 9000,
    say: { en: 'This is our baby. He is sitting on the sofa.', hi: 'यह हमारा मुन्ना है। वह सोफ़े पर बैठा है।' },
  },
  {
    who: 'all', key: 'Family', length: 9000,
    say: { en: 'This is my family. We all live together.', hi: 'यह मेरा परिवार है। हम सब साथ रहते हैं।' },
  },
  {
    who: 'all', key: 'Family', length: 10000,
    say: { en: 'I love my family. Who is in your family?', hi: 'मुझे अपने परिवार से बहुत प्यार है। तुम्हारे परिवार में कौन-कौन है?' },
  },
];

/* ------------------------------------------------------------ the place -- */

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return library[id]; };

const props = [
  {
    model: 'realsittingroom', position: at(ROOM.shift.x, ROOM.shift.y, ROOM.shift.z), contact: false, castShadow: false,
    _comment: 'The room: cream walls, a pale wooden floor, a wide window with wooden bars on the child\'s left, a door on the right, a recess with a picture of mountains in the front wall, a plant in a pot. Open behind the child. It throws no shadow of its own, so the sun comes in as if through the window wall and every person has a clear shadow on the floor.',
  },
  {
    model: 'realrug', position: at(0, 0.006, -1.15), rotation: '0 90 0', scale: '1.55 1 1.7', contact: false, castShadow: false,
    _comment: 'A Persian rug under the whole family.',
  },
  {
    model: 'realsofa', position: at(0, 0, SOFA_Z), contact: false,
    _comment: 'The brown sofa against the front wall, behind the grown-ups; the baby sits in the middle of it.',
  },
  {
    model: 'realarmchair', position: at(-1.95, 0, -1.95), rotation: '0 38 0', contact: false,
    _comment: 'One armchair, at the window end of the sofa; at the other end is the room\'s own plant.',
  },
  { model: 'realclock', position: at(-1.9, 1.95, ROOM.front + 0.03), contact: false, castShadow: false },
  // The town outside: blocks of flats (no shop: shop fronts carry names) seen through the window on the left and past the open side behind the child.
  { model: 'realflatsfive', position: at(-17, 0, -1), rotation: '0 90 0', contact: false, castShadow: false },
  { model: 'realflatsnine', position: at(-14, 0, 12), rotation: '0 90 0', contact: false, castShadow: false },
  { model: 'realflatsnine', position: at(-19, 0, -14), rotation: '0 90 0', contact: false, castShadow: false },
  { model: 'realflatsfive', position: at(2, 0, 21), rotation: '0 180 0', contact: false, castShadow: false },
];
for (const prop of props) need(prop.model);

const stage = {
  id: STAGE,
  _comment:
    'The family\'s sitting room in a town house, for the "my family" lesson: cream walls, a pale wooden floor, a wide window on the child\'s left with the sun coming in, a door on the right, a recess with a picture of mountains in the front wall; a brown classic sofa against that wall with an armchair at each end, a Persian rug, a clock and a plant. The child sits near the open fourth wall and looks at the sofa. ' +
    'Laid out by tools/build/myfamily.js (node tools/build/myfamily.js): change it there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.34, turn: 5, _comment: 'Dimmed so the sun, not the sky, lights the room: that is what makes a shadow dark.' },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 40 },
  sun: {
    position: '-11.8 11.7 7', color: '#fff3e0', intensity: 2.2,
    _comment: 'From the window side, the child\'s left, and a little behind them: each person throws a clear dark shadow to the right and away, and the side of them the child sees is lit.',
  },
  light: { sky: '#f2ebe2', ground: '#c9a27f', intensity: 0.3, _comment: 'A little more soft light than outdoors: cream walls and a pale floor throw light back.' },
  fog: { color: '#e2dccf', near: 60, far: 200 },
  shadows: true,
  shadow: { extent: 6, mapSize: 3072, centre: '0 0 -1', contactLift: 0.02, _comment: 'The box is the room and no more, so a shadow is drawn sharp.' },
  start: { position: at(0, CHILD.eye, CHILD.z), facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ----------------------------------------------------------- the lesson -- */

const font = await loadFont();
const tables = await loadTables();

/**
 * A name in solid letters over the sofa, and its Hindi on a card under it.
 * The letters draw no space, so a name of two words ("MY FAMILY") is two
 * rows of letters side by side, half a letter's height apart.
 */
const GAP = 0.5;
function sign(key, word, hindi, color) {
  const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
  const words = word.split(' ');
  const perMetre = words.reduce((sum, text) => sum + wide(text), 0) + GAP * (words.length - 1);
  const height = Math.min(WORD.most, Math.floor((WORD.widest / perMetre) * 100) / 100);
  let left = -(perMetre * height) / 2;
  const letters = words.map((text, i) => {
    const width = wide(text) * height;
    const middle = left + width / 2;
    left += width + GAP * height;
    return {
      id: `word${key}${i === words.length - 1 ? '' : `Part${i + 1}`}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height, depth: 0.12, drop: 2, color, float: true, shadow: false, spacing: SPACING },
      position: at(middle, WORD.y, WORD.z),
    };
  });
  return [
    ...letters,
    {
      id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: HINDI.height, card: '#fff3b0' },
      position: at(0, HINDI.y, HINDI.z),
      arrive: 'pop',
    },
  ];
}

/** One person, standing (or sitting) in their place, life size, facing the child. */
function person(id) {
  const who = FAMILY[id];
  const size = need(who.model);
  const grown = Number(n3(who.tall / size.height));
  // Turned to face the child where they sit, and then by the person's own `face`.
  const towards = Math.round((Math.atan2(-who.x, CHILD.z - who.z) * 180) / Math.PI) + (who.face ?? 0);
  const object = {
    id, model: who.model,
    position: at(who.x, who.y ?? 0.012, who.z),
    scale: at(grown, grown, grown),
    arrive: 'pop',
  };
  if (towards) object.rotation = `0 ${towards} 0`;
  if (who.clip) {
    object.clip = who.clip;
    if (who.clipSpeed) object.clipSpeed = who.clipSpeed;
  } else if (!who.still) {
    object.turn = { period: 11, swing: 10 };
  }
  return object;
}

const objects = [];
const signs = {};
for (const each of STEPS) {
  if (!each.word || signs[each.key]) continue;
  signs[each.key] = sign(each.key, each.word, each.hindi, each.colour ?? COLOURS[each.key.toLowerCase()]);
  objects.push(...signs[each.key]);
}
for (const id of Object.keys(FAMILY)) objects.push(person(id));

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const everyone = Object.keys(FAMILY);
for (const each of STEPS) {
  const who = each.who === 'all' ? everyone : each.who;
  step(each.say, each.length, { show: [...signs[each.key].map((made) => made.id), ...who] });
}

/**
 * Eight people and a room. Each person is placed once, so the checker counts
 * no one twice; but a room is its furniture, and it holds seven models where
 * a place is allowed four.
 */
const BUDGET = {
  triangles: 330000,
  drawCalls: 120,
  distinctProps: 7,
  why:
    'Eight people (two of them with a moving skeleton) and a furnished room: the room itself, a sofa, an armchair, a rug and a clock, and two plain blocks of flats seen through the window and past the open side, so the room is in a town and not on an empty plain. ' +
    'Each person is placed once and kept in their place for the family picture of the last steps, so nobody is counted twice; ' +
    'the checker counts every one of them at once and twice over for the sun\'s shadows, but a step before the last two shows one person. ' +
    'A sitting room with a sofa, chairs and a rug is what makes it a home and not a box.',
};

// Thin letters: the shared helper's depth was made for big names twenty steps off; on a name this
// small and this near, letters as deep as they are tall read as a row of slabs seen from below.
for (const o of objects) if (o.build === 'letter3d') o.params.depth = Math.min(o.params.depth, Math.max(0.04, Math.round(o.params.height * 28) / 100));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Meena (the girl of the "myself" lesson) shows the class her family in their sitting room. "Hello kids! I am Meena. Come, meet my family." first, Meena alone under MY FAMILY. ' +
    'Then one person at a time, each in their own place in the room, with who they are over the sofa in solid letters and in Hindi on a card: mother, father, grandmother (दादी), grandfather (दादा), brother Raju, big sister Rani, and the baby sitting in the middle of the sofa. ' +
    'Then everyone together where each stood, as a family stands for a photograph, for the last two steps. Everyone is life size. ' +
    'The grandmother is a scan whose arms were brought down (tools/build/grandma.js); the baby was sat down (tools/build/sittingbaby.js). ' +
    'Steps 2, 3 and 6 are the same sentences as in eng-lkg-myself. Words and layout both come from tools/build/myfamily.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
