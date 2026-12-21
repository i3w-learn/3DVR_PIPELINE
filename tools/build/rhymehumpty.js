#!/usr/bin/env node
/**
 * Lay out the rhyme "Humpty Dumpty" in front of an old fort's wall.
 *
 *   node tools/build/rhymehumpty.js     writes app/stages/qila.json and
 *                                       app/lessons/eng-lkg-rhyme-humpty.json
 *
 * Follows the rhyme pattern of tools/build/rhymetwinkle.js (the rules are in
 * tools/lib/rhyme.js): "Hello kids!" under the title, then one line of the
 * rhyme a step with its key word in solid letters, the line on a caption card
 * and the word in Hindi; the scene acts the line; then the whole rhyme
 * together.
 *
 * Here: the child stands on the sandy ground before a red sandstone fort wall
 * (`fortwall`, drawn in app/src/builders/rhymeplay.js), with a gate tower on
 * the left and palms about. Humpty Dumpty (`humpty`, drawn there too) sits on
 * the wall in the gap of the battlements and waves (Hello), swings his legs
 * (WALL), wobbles and falls, landing sitting up on the sand with a crack and
 * an "oh!" (FALL). The king's two horses walk out of the gate (HORSES), the
 * king's men come after them (MEN), hold Humpty and try, and shake their
 * heads (TOGETHER). Then the kind ending, said fully in every language: his
 * friends hug him, a plaster goes over the crack and he smiles, hearts rising
 * (HUG). Nothing breaks open; the crack is a line.
 *
 * The key words stand to the right of Humpty, so the fall and the gate are
 * never behind a word.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { caption, hindiCard, keyWord, rhymeLength, rhymeSay } from '../lib/rhyme.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-lkg-rhyme-humpty';
const STAGE = 'qila';
const STAGE_FILE = path.join(ROOT, 'app', 'stages', `${STAGE}.json`);

const LINE = {
  one: 'Humpty Dumpty sat on a wall,',
  two: 'Humpty Dumpty had a great fall.',
  horses: "All the king's horses",
  men: "and all the king's men",
  four: "Couldn't put Humpty together again.",
  kind: 'But his friends gave him a big hug and a bandage, and Humpty smiled again!',
};

/* ------------------------------------------------------------ the place -- */

/** The wall: along x, its front face at z = −4.15, 2.2 m high. */
const WALL = { z: -4.6, height: 2.2, thick: 0.9, gate: -5.4 };
/** Humpty on the wall, and where he lands, sitting on the sand. */
const SEAT = [0, WALL.height, WALL.z + 0.4];
const LAND = { x: 0.25, y: -WALL.height, z: 1.35 };
const DOWN = [SEAT[0] + LAND.x, 0, SEAT[2] + LAND.z];

const palm = (x, z, turn, size) => ({ model: 'realpalm', position: at(x, 0, z), rotation: `0 ${turn} 0`, scale: at(size, size, size) });

const stage = {
  id: STAGE,
  _comment:
    'Before an old fort: sandy ground, a long wall of red sandstone with battlements, a gate tower with an arch and a domed kiosk on the left, a round bastion at each end, ' +
    'palms along the foot of the wall and in the open. The sun is high and to the right so the wall, the palms and Humpty throw clear shadows on the sand. ' +
    'The wall, Humpty and the king\'s men are drawn or posed in code (app/src/builders/rhymeplay.js). Made for "Humpty Dumpty".',
  sky: { hdri: 'cloudy.jpg', intensity: 0.8, turn: 40 },
  ground: { color: 'sand_color.jpg', normal: 'sand_normal.jpg', rough: 'sand_rough.jpg', ao: 'sand_ao.jpg', repeat: 60 },
  sun: { position: '6 9 5', color: '#fff1d6', intensity: 2.6 },
  light: { sky: '#dfe9f5', ground: '#c9a678', intensity: 0.55 },
  fog: { color: '#e9dcc4', near: 35, far: 120 },
  shadows: true,
  shadow: { extent: 11, mapSize: 2048, centre: '0 0 -3.5', contactLift: 0.02 },
  start: { position: '0 1.25 0.8', facing: 0, _comment: 'Where the teacher\'s laptop looks from: a step back, so Humpty on the sand and the men\'s feet are clear of the bar at the foot of the screen. The child in the headset stands where they always do.' },
  props: [
    {
      build: 'fortwall', contact: false, position: at(0, 0, WALL.z),
      _comment: 'The fort wall, 18 m long, with a gap in the battlements over the middle where Humpty sits.',
      params: { length: 18, height: WALL.height, thick: WALL.thick, gate: WALL.gate, seat: 0.62 },
    },
    palm(-8.5, -2.6, 20, 1.1), palm(7.2, -2.9, 140, 1.25), palm(4.8, -3.4, 75, 0.9),
    palm(-9.5, 3.5, 300, 1.2), palm(8.5, 2.8, 30, 1.05), palm(10, -0.5, 250, 1.15),
    {
      build: 'fortwall', contact: false, castShadow: false, position: at(0, 0, 16), rotation: '0 180 0',
      _comment: 'The far side of the fort courtyard, behind the child: another stretch of wall, so the fort is all round.',
      params: { length: 34, height: 3, thick: 1.2, gate: 7, seat: 0 },
    },
    palm(-5, 9, 60, 1.2), palm(3.5, 10.5, 190, 1.0), palm(-12, -1, 100, 1.1), palm(12.5, 5.5, 330, 1.2),
    { _comment: 'Rocks at the foot of the wall.', model: 'realrocks', position: at(3.4, 0, -3.95), rotation: '0 30 0', scale: '0.7 0.6 0.7' },
    { model: 'realrocks', position: at(-7.2, 0, -3.8), rotation: '0 200 0', scale: '0.8 0.6 0.8' },
  ],
};

/* ----------------------------------------------------------- the lesson -- */

/** The words stand right of Humpty, in front of the wall. */
const TEXT = { x: 2.35, word: 2.66, caption: 1.98, hindi: 1.55, z: -3.4 };

const humpty = (id, act, where, more = {}) => ({
  id, build: 'humpty', contact: false,
  params: { act, size: 0.9, land: `${LAND.x} ${LAND.y} ${LAND.z}`, ...more },
  position: at(...where),
});

/** The king's two horses: from behind the wall, out through the gate, to stand left of Humpty looking at him. */
const GATE_IN = [WALL.gate, 0, WALL.z - 2.2];
const GATE_OUT = [WALL.gate, 0, WALL.z + 1.4];
const HORSE_AT = [[-1.9, 0, -2.6], [-3.1, 0, -3.55]];
const HORSE_YAW = [95, 85];
const horseMoves = { walk: { clip: 'Skeleton|Walk', speed: 0.9 }, stand: { clip: 'Skeleton|1 Ilde', speed: 1 } };
const horse = (id, i, arriving) => {
  const end = HORSE_AT[i];
  const set = 0.4 + i * 1.3;
  const path = arriving
    ? [
      { t: 0, at: GATE_IN, yaw: 0, stop: true },
      { t: set, at: GATE_IN, yaw: 0 },
      { t: set + 2.2, at: GATE_OUT, yaw: 0 },
      { t: set + 4.6, at: end, yaw: HORSE_YAW[i], stop: true },
      { t: set + 30, at: end, yaw: HORSE_YAW[i], stop: true },
    ]
    : [{ t: 0, at: end, yaw: HORSE_YAW[i], stop: true }, { t: 60, at: end, yaw: HORSE_YAW[i], stop: true }];
  const play = arriving ? [{ t: 0, move: 'stand' }, { t: set, move: 'walk' }, { t: set + 4.6, move: 'stand', fade: 0.4 }] : [{ t: 0, move: 'stand' }];
  return {
    id, model: 'realhorse', contact: false, scale: '1 1 1',
    position: at(...(arriving ? GATE_IN : end)),
    perform: { moves: horseMoves, path, play, ...(arriving && i === 0 ? { calls: set + 4.8 } : {}) },
    ...(arriving && i === 0 ? { sound: 'horse.mp3' } : {}),
  };
};

/** The king's men: "model from-x from-z to-x to-z", from the gate to round Humpty. */
const MEN_AT = [[DOWN[0] - 0.62, DOWN[2] + 0.05], [DOWN[0] + 0.62, DOWN[2] + 0.05], [DOWN[0] - 0.15, DOWN[2] - 0.65]];
const HUG_AT = [[DOWN[0] - 0.45, DOWN[2] + 0.1], [DOWN[0] + 0.45, DOWN[2] + 0.1], [DOWN[0] - 0.05, DOWN[2] - 0.5]];
// The only men's models with bones to move are the school's; grown up and in red coats they are the king's men.
const MODELS = ['realschoolboy', 'realschoolboy', 'realschoolboy'];
const men = (id, act, { arriving = false, spots = MEN_AT } = {}) => ({
  id, build: 'kingsmen', contact: false,
  params: {
    men: spots.map(([x, z], i) => {
      const from = arriving ? [GATE_OUT[0] + i * 0.5, GATE_OUT[2] - 0.6 - i * 0.5] : [x, z];
      return `${MODELS[i]} ${from[0]} ${from[1]} ${x} ${z}`;
    }).join(' | '),
    walk: arriving ? 0.6 : -30,
    act,
    to: `${DOWN[0]} ${DOWN[2]}`,
    pace: 1.15,
  },
  position: '0 0 0',
});

const say = (line, meaning) => rhymeSay(line, meaning);
// "king's" would be read as "king" and a letter S: the Hindi line is written without the apostrophe.
const sayKings = (line, meaning) => ({ en: line, hi: `${line.replace(/'/g, '').replace("Couldnt", 'Could not')} — ${meaning}` });

const STEPS = [
  {
    key: 'Hello', title: true,
    say: { en: 'Hello kids! Let\'s say a rhyme: Humpty Dumpty.', hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: Humpty Dumpty.' },
    humpty: ['wave', SEAT],
  },
  {
    key: 'Wall', word: 'WALL', hindi: 'दीवार', ink: '#1557d6', side: '#0b2f7a', line: LINE.one,
    say: say(LINE.one, 'हम्प्टी डम्प्टी दीवार पर बैठा,'),
    humpty: ['sit', SEAT],
  },
  {
    key: 'Fall', word: 'FALL', hindi: 'गिरना', ink: '#cf1414', side: '#7a0c0c', line: LINE.two,
    say: say(LINE.two, 'हम्प्टी डम्प्टी धड़ाम से गिरा।'),
    humpty: ['fall', SEAT, { wait: 1.2 }],
  },
  {
    key: 'Horses', word: 'HORSES', hindi: 'घोड़े', ink: '#7b2fbe', side: '#451a6e', line: LINE.horses,
    say: sayKings(LINE.horses, 'राजा के सारे घोड़े'),
    humpty: ['down', DOWN], horses: 'arrive', extra: 2600,
  },
  {
    key: 'Men', word: 'MEN', hindi: 'सिपाही', ink: '#0f8a32', side: '#07501c', line: LINE.men,
    say: sayKings(LINE.men, 'और राजा के सारे सिपाही'),
    humpty: ['down', DOWN], horses: 'stand', men: ['stand', true], extra: 2600,
  },
  {
    key: 'Together', word: 'TOGETHER', hindi: 'जोड़ना', ink: '#d6156f', side: '#7d0c41', line: LINE.four,
    say: sayKings(LINE.four, 'हम्प्टी को फिर से जोड़ न पाए।'),
    humpty: ['try', DOWN], horses: 'stand', men: ['try'], extra: 2400,
  },
  {
    key: 'Hug', word: 'HUG', hindi: 'गले लगाना', ink: '#00838a', side: '#004f53', line: 'Friends gave him a hug!',
    say: { en: LINE.kind, hi: 'पर उसके दोस्तों ने उसे प्यार से गले लगाया, पट्टी बाँधी, और हम्प्टी फिर मुस्कुराया!' },
    humpty: ['mended', DOWN, { wait: 1.5 }], horses: 'stand', men: ['hug', false, HUG_AT], extra: 1500,
  },
  {
    key: 'Together2', together: true,
    say: {
      en: "Now let's say it all together! Humpty Dumpty sat on a wall, Humpty Dumpty had a great fall. All the king's horses and all the king's men couldn't put Humpty together again.",
      hi: 'अब सब मिलकर बोलो! Humpty Dumpty sat on a wall, Humpty Dumpty had a great fall. All the kings horses and all the kings men could not put Humpty together again.',
    },
    humpty: ['mended', DOWN, { wait: 0.5 }], horses: 'stand', men: ['stand'],
  },
  {
    key: 'Bye', bye: true,
    say: { en: 'Well done, kids! Bye bye, Humpty!', hi: 'शाबाश बच्चो! टाटा, हम्प्टी!' },
    humpty: ['happy', DOWN, { wait: 0.3 }], horses: 'stand', men: ['stand'],
  },
];

const BUDGET = {
  distinctProps: 6,
  triangles: 120000,
  why:
    'A fort is known by its wall, its gate and its palms: the wall, the gate tower and the bastions are drawn in code; seven palms and two rock heaps are light models. ' +
    'From the fourth line the king\'s two horses (7,000 triangles each) and three of his men (the school boy\'s model, grown up) stand round Humpty, who is drawn.',
};

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const objects = [];
const ids = (things) => things.map((thing) => thing.id);

const title = [
  ...keyWord(font, 'wordTitle', 'HUMPTY DUMPTY', '#1557d6', { x: TEXT.x, y: TEXT.word, z: TEXT.z, most: 0.4, widest: 2.9, side: '#0b2f7a' }),
  caption('captionTitle', 'Humpty Dumpty', TEXT.x, TEXT.caption, TEXT.z, 0.24),
  hindiCard('hindiTitle', 'हम्प्टी डम्प्टी', TEXT.x, TEXT.hindi, TEXT.z),
];
objects.push(...title);

const verse = [LINE.one, LINE.two, `${LINE.horses}`, `${LINE.men},`, LINE.four].map((text, i) => caption(`captionVerse${i + 1}`, text, TEXT.x + 0.3, 2.75 - i * 0.34, TEXT.z, 0.22));
objects.push(...verse);

const bye = [
  ...keyWord(font, 'wordBye', 'BYE BYE', '#1557d6', { x: TEXT.x, y: TEXT.word, z: TEXT.z, most: 0.45, widest: 2.6, side: '#0b2f7a' }),
  hindiCard('hindiBye', 'टाटा', TEXT.x, TEXT.caption, TEXT.z),
];
objects.push(...bye);

const standingHorses = [horse('horse1', 0, false), horse('horse2', 1, false)];
const arrivingHorses = [horse('horse1In', 0, true), horse('horse2In', 1, true)];
objects.push(...standingHorses, ...arrivingHorses);

for (const s of STEPS) {
  const shown = [];
  const [act, where, more] = s.humpty;
  const theHumpty = humpty(`humpty${s.key}`, act, where, more);
  objects.push(theHumpty);
  shown.push(theHumpty);

  if (s.horses === 'arrive') shown.push(...arrivingHorses);
  if (s.horses === 'stand') shown.push(...standingHorses);
  if (s.men) {
    const [manAct, arriving, spots] = s.men;
    const theMen = men(`men${s.key}`, manAct, { arriving, spots });
    objects.push(theMen);
    shown.push(theMen);
  }

  if (s.title) shown.push(...title);
  if (s.together) shown.push(...verse);
  if (s.bye) shown.push(...bye);
  if (s.word) {
    const named = [
      ...keyWord(font, `word${s.key}`, s.word, s.ink, { x: TEXT.x, y: TEXT.word, z: TEXT.z, side: s.side, widest: 2.6 }),
      caption(`caption${s.key}`, s.line, TEXT.x, TEXT.caption, TEXT.z, 0.22),
      hindiCard(`hindi${s.key}`, s.hindi, TEXT.x, TEXT.hindi, TEXT.z),
    ];
    objects.push(...named);
    shown.push(...named);
  }
  step(s.say, rhymeLength(s.say.en, s.together ? 2500 : s.extra ?? 1200), { show: ids(shown) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The rhyme "Humpty Dumpty", a line a step, before an old red sandstone fort. Humpty (drawn, app/src/builders/rhymeplay.js) sits on the wall and waves (Hello), swings his legs (WALL), ' +
    'wobbles and falls onto the sand, cracked but sitting up (FALL); the king\'s horses walk out of the gate (HORSES) and his men after them (MEN); they hold him and try, and shake their heads (TOGETHER). ' +
    'A kind ending in every language: his friends hug him, a plaster goes on the crack and he smiles (HUG). Then the whole rhyme together. ' +
    'Each line: key word in solid letters, the line on a caption card, the word in Hindi. The rhyme is said in English in every language, with its meaning after it in Hindi, Marathi and Odia. ' +
    'Words, layout and the place come from tools/build/rhymehumpty.js (the rhyme pattern is in tools/lib/rhyme.js): change them there.',
  budget: BUDGET,
  objects,
  steps,
};

await fs.writeFile(STAGE_FILE, `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, STAGE_FILE)}; ${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
