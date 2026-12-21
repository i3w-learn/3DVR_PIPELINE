#!/usr/bin/env node
/**
 * Lay out the Hindi poem "चंदा मामा दूर के" in a village courtyard on a full
 * moon night, and write its place.
 *
 *   node tools/build/kavitachanda.js
 *     writes app/stages/chandniangan.json and app/lessons/hin-nur-kavita-chanda.json
 *
 * The rhyme pattern (tools/lib/rhyme.js): greeting, one line of the poem a
 * step, the key word in solid letters (in English: the 3D letters have no
 * Hindi vowel signs, so a Hindi word cannot be built in them; every Hindi
 * lesson names its things this way), the line on a caption card, the word in
 * Hindi on a small card; then the whole poem together. Said in Hindi in every
 * language; the English, Marathi and Odia clips add the meaning.
 *
 * The place (app/stages/chandniangan.json): the mud-plastered courtyard of a
 * village house at night, its veranda behind, mud walls round it, a neem over
 * the wall, a rope cot, water pots and a lantern. A mother and little Munna
 * sit on a mat in front of the child (`chandalife`, app/src/builders/kavita.js)
 * and a big, kind full moon (`mamamoon`) hangs over the roof, where the sky's
 * own moon is. What happens: the moon rises; Munna reaches up to it; a plate
 * of warm puas appears; a plate of them floats up to the moon and Uncle Moon
 * eats them, one by one; a little clay cup comes down to Munna; it falls and
 * breaks; Munna turns away, cross; his mother brings new cups; they clap;
 * Munna is happy again; they drink milk; good night.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { caption, hindiCard, keyWord, rhymeLength } from '../lib/rhyme.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'hin-nur-kavita-chanda';
const STAGE = 'chandniangan';

/** The poem, half a line a step: as printed, as the English voice says it, and what it means. */
const LINE = {
  one: { hi: 'चंदा मामा दूर के,', roman: 'Chanda mama door ke', means: 'Uncle Moon, so far away,' },
  two: { hi: 'पुए पकाएँ बूर के।', roman: 'Pue pakaayen boor ke', means: 'makes sweet puas with sugar.' },
  three: { hi: 'आप खाएँ थाली में,', roman: 'Aap khaayen thaali mein', means: 'he eats them from a big plate,' },
  four: { hi: 'मुन्ने को दें प्याली में।', roman: 'Munne ko den pyaali mein', means: 'and gives Munna some in a little cup.' },
  five: { hi: 'प्याली गई टूट,', roman: 'Pyaali gayi toot', means: 'the little cup broke,' },
  six: { hi: 'मुन्ना गया रूठ।', roman: 'Munna gaya rooth', means: 'and Munna got upset.' },
  seven: { hi: 'लाएँगे नई प्यालियाँ,', roman: 'Laayenge nayi pyaaliyaan', means: 'we will bring new cups,' },
  eight: { hi: 'बजा-बजा के तालियाँ,', roman: 'Baja baja ke taaliyaan', means: 'clapping our hands,' },
  nine: { hi: 'मुन्ने को मनाएँगे,', roman: 'Munne ko manaayenge', means: 'we will cheer Munna up,' },
  ten: { hi: 'हम दूध-मलाई खाएँगे।', roman: 'Hum doodh malaai khaayenge', means: 'and we will eat milk and cream!' },
};
const lineSay = (l) => ({ hi: l.hi, en: `${l.roman} — ${l.means}` });

/** The moon: where the sky's own moon hangs (30° up, 16° to the right), but nearer and bigger. */
const MOON = { x: 10.7, y: 23.75, z: -37.4, size: 10 };
/** The mother and Munna's mat, and the low table in front of them. */
const MAT = { x: 0, z: -3.3 };
const TABLE = { x: 0, y: 0.45, z: -2.55 };
/** Munna's side of the table: where his cup stands. */
const CUP = { x: 0.36, y: TABLE.y, z: -2.5 };
/** Where the words hang: above the two of them, below the moon. */
const ROW = { word: { y: 2.72, z: -4.9 }, caption: { y: 2.16, z: -4.8 }, hindi: { y: 1.72, z: -4.75 } };
/** The house stands this far back, so that its roof ends below the key word: the solid letters are read against the night sky, under the moon. */
const HOUSE = -14.6;

const plate = (id, more = {}, position = at(-0.12, TABLE.y, TABLE.z - 0.02), perform) => {
  const o = { id, build: 'snackplate', contact: false, position, params: { kind: 'pua', ...more } };
  if (perform) o.perform = perform;
  return o;
};
const cup = (id, x, z, more = {}, y = TABLE.y, perform) => {
  const o = { id, build: 'pyali', contact: false, position: at(x, y, z), params: { ...more } };
  if (perform) o.perform = perform;
  return o;
};

const STEPS = [
  {
    key: 'Hello', act: 'hello', title: true, rise: 3.2,
    say: { hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: चंदा मामा दूर के।', en: 'Hello kids! Let\'s say a Hindi poem: Chanda mama door ke — Uncle Moon, far away.' },
  },
  { key: 'Moon', act: 'moon', word: 'MOON', hindi: 'चंदा मामा', ink: '#fff1b8', side: '#c9a640', line: LINE.one, moonBig: true },
  {
    key: 'Pua', act: 'pua', word: 'PUA', hindi: 'पुए', ink: '#ffb347', side: '#b8661a', line: LINE.two,
    things: [plate('platePua')],
  },
  {
    key: 'Plate', act: 'thali', word: 'PLATE', hindi: 'थाली', ink: '#dfe6ee', side: '#7f8a96', line: LINE.three,
    // A plate of puas floats up to the moon, and Uncle Moon eats them one by one.
    things: [plate('plateMoon', { eatFrom: 3.6, eatEvery: 0.9 }, at(-0.12, TABLE.y, TABLE.z), {
      path: [
        { t: 0, at: [-0.12, TABLE.y, TABLE.z], stop: true }, { t: 0.6, at: [-0.12, TABLE.y, TABLE.z], stop: true },
        { t: 3.4, at: [2.6, 6.4, -10.5], size: 3.2, stop: true }, { t: 9, at: [2.6, 6.5, -10.5], size: 3.2, stop: true },
      ],
    })],
  },
  {
    key: 'Cup', act: 'cup', word: 'CUP', hindi: 'प्याली', ink: '#e8916a', side: '#9a4a2a', line: LINE.four,
    // A little clay cup with a pua in it comes down from the moon to Munna's side of the table.
    things: [cup('cupDown', CUP.x, CUP.z, { milk: true }, CUP.y, {
      path: [{ t: 0, at: [2.6, 6.4, -10.5], size: 3, stop: true }, { t: 0.4, at: [2.6, 6.4, -10.5], size: 3, stop: true }, { t: 3.6, at: [CUP.x, CUP.y, CUP.z], stop: true }],
    })],
  },
  {
    key: 'Broke', act: 'break', word: 'BROKE', hindi: 'टूट', ink: '#ff8a7a', side: '#b23a2a', line: LINE.five,
    // Munna claps for joy, knocks the cup, and it falls off the table and breaks.
    things: [cup('cupBreak', CUP.x + 0.06, CUP.z + 0.13, { breakAt: 1.1, drop: 0.44, milk: true })],
  },
  {
    key: 'Upset', act: 'sulk', word: 'UPSET', hindi: 'रूठ', ink: '#9fb4ff', side: '#4a5ab8', line: LINE.six,
    things: [cup('cupBroken', CUP.x + 0.06, CUP.z + 0.13, { breakAt: 0, drop: 0.44 })],
  },
  {
    key: 'NewCups', act: 'newcups', word: 'NEW CUPS', hindi: 'नई प्यालियाँ', ink: '#ffcf7a', side: '#a86a1a', line: LINE.seven,
    // Three new cups, one after another, set down on the table by his mother.
    things: [0, 1, 2].map((i) => cup(`cupNew${i + 1}`, -0.15 + i * 0.15, TABLE.z + 0.06, {}, TABLE.y, {
      path: [{ t: 0, at: [-0.4, TABLE.y + 0.3, TABLE.z - 0.3], size: 0.01, stop: true }, { t: 0.5 + i * 0.6, at: [-0.4, TABLE.y + 0.3, TABLE.z - 0.3], size: 0.01, stop: true },
        { t: 0.6 + i * 0.6, at: [-0.4, TABLE.y + 0.3, TABLE.z - 0.3], size: 1, stop: true }, { t: 1.3 + i * 0.6, at: [-0.15 + i * 0.15, TABLE.y, TABLE.z + 0.06], stop: true }],
    })),
  },
  {
    key: 'Clap', act: 'clap', word: 'CLAP', hindi: 'तालियाँ', ink: '#ffd23f', side: '#b88a00', line: LINE.eight,
    things: [0, 1, 2].map((i) => cup(`cupClap${i + 1}`, -0.15 + i * 0.15, TABLE.z + 0.06)),
  },
  {
    key: 'Happy', act: 'happy', word: 'HAPPY', hindi: 'मनाएँगे', ink: '#8fe39a', side: '#2f8f3c', line: LINE.nine,
    things: [0, 1, 2].map((i) => cup(`cupHappy${i + 1}`, -0.15 + i * 0.15, TABLE.z + 0.06)),
  },
  {
    key: 'Milk', act: 'milk', word: 'MILK', hindi: 'दूध-मलाई', ink: '#ffffff', side: '#9aa6b2', line: LINE.ten,
    things: [cup('cupMilk1', -0.2, TABLE.z + 0.06, { milk: true }), cup('cupMilk2', 0.2, TABLE.z + 0.06, { milk: true }), plate('plateMilk', { steam: false }, at(0, TABLE.y, TABLE.z - 0.12))],
  },
  {
    key: 'Together', act: 'together', together: true,
    say: {
      hi: 'अब सब मिलकर बोलो! चंदा मामा दूर के, पुए पकाएँ बूर के। आप खाएँ थाली में, मुन्ने को दें प्याली में। प्याली गई टूट, मुन्ना गया रूठ। लाएँगे नई प्यालियाँ, बजा-बजा के तालियाँ, मुन्ने को मनाएँगे, हम दूध-मलाई खाएँगे।',
      en: 'Now let\'s say it all together! Chanda mama door ke, pue pakaayen boor ke. Aap khaayen thaali mein, munne ko den pyaali mein. Pyaali gayi toot, Munna gaya rooth. Laayenge nayi pyaaliyaan, baja baja ke taaliyaan, munne ko manaayenge, hum doodh malaai khaayenge.',
    },
    things: [plate('plateTogether')],
  },
  {
    key: 'Bye', act: 'bye', word: 'GOOD NIGHT', hindi: 'शुभ रात्रि', ink: '#c9b8ff', side: '#6a5ab8', captionText: 'शुभ रात्रि, चंदा मामा!',
    say: { hi: 'शाबाश बच्चो! शुभ रात्रि, चंदा मामा!', en: 'Well done, kids! Good night, Uncle Moon!' },
  },
];

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The courtyard (आँगन) of a village house on a full moon night, for the poem "चंदा मामा दूर के". A floor of mud plaster, the house with its veranda behind, ' +
    'mud walls on both sides, a neem leaning over the wall, a rope cot, clay water pots, and a lantern glowing on the veranda. The night, the stars and the big kind moon ' +
    '(over the roof in front, a little to the right) are the lesson\'s (skytime and mamamoon); on its own the stage is the same courtyard by day. The moonlight comes from ' +
    'the moon, so every pot and the cot throw long soft shadows towards the child. No grass. WRITTEN BY tools/build/kavitachanda.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.34, turn: 5 },
  ground: { color: 'earth_color.jpg', normal: 'earth_normal.jpg', rough: 'earth_rough.jpg', ao: 'earth_ao.jpg', repeat: 40 },
  sun: { position: '-9 12 6', color: '#fff3e0', intensity: 2.2, _comment: 'By day. At night the lesson\'s sky puts this light at the moon, pale blue.' },
  light: { sky: '#dde7ee', ground: '#a8926e', intensity: 0.28 },
  fog: { color: '#d6dfe4', near: 40, far: 160 },
  shadows: true,
  shadow: { extent: 14, mapSize: 3072, centre: '0 0 -3', contactLift: 0.02 },
  start: { position: '0 1.25 0.2', facing: 0 },
  props: [
    { build: 'path', contact: false, castShadow: false, position: '0 0 -4.2', params: { length: 16.4, width: 12, kerb: 0, surface: 'plaster', tint: '#c99c70', repeat: 12 }, _comment: 'The courtyard floor: mud plaster, swept.' },
    { model: 'realverandahouse', position: `0 0 ${HOUSE}`, rotation: '0 0 0', _comment: 'The house, its veranda facing the courtyard.' },
    { model: 'realmudwall', position: '-6.2 0 -11.4', rotation: '0 90 0', scale: '1 0.75 1' },
    { model: 'realmudwall', position: '6.2 0 -11.4', rotation: '0 -90 0', scale: '1 0.75 1' },
    { model: 'realmudwall', position: '-6.2 0 -6', rotation: '0 90 0', scale: '1 0.75 1' },
    { model: 'realmudwall', position: '-6.2 0 0.2', rotation: '0 90 0', scale: '1 0.75 1' },
    { model: 'realmudwall', position: '6.2 0 -6', rotation: '0 -90 0', scale: '1 0.75 1' },
    { model: 'realmudwall', position: '6.2 0 0.2', rotation: '0 -90 0', scale: '1 0.75 1' },
    { model: 'realmudwall', position: '-3.1 0 3.6', rotation: '0 180 0', scale: '1 0.75 1' },
    { model: 'realmudwall', position: '3.1 0 3.6', rotation: '0 180 0', scale: '1 0.75 1' },
    { model: 'realmudwall', position: `-5.2 0 ${HOUSE + 1.6}`, rotation: '0 0 0', scale: '0.75 0.75 1', _comment: 'The walls either side of the house, so the courtyard is closed.' },
    { model: 'realmudwall', position: `5.2 0 ${HOUSE + 1.6}`, rotation: '0 0 0', scale: '0.75 0.75 1' },
    { model: 'realneem', position: '-9 0 -9.5', rotation: '0 40 0', scale: '0.9 0.9 0.9', castShadow: false },
    { model: 'realcharpai', position: '3.9 0 -2.6', rotation: '0 75 0', scale: '1.3 1.3 1.3' },
    { model: 'realmatka', position: '-4.6 0 -5.2', rotation: '0 20 0' },
    { model: 'realmatka', position: '-4.0 0 -5.5', rotation: '0 70 0', scale: '0.85 0.85 0.85' },
    { model: 'realmatka', position: '-5.0 0 -4.6', rotation: '0 140 0', scale: '0.75 0.75 0.75' },
    { model: 'reallantern', position: `-2.6 0 ${HOUSE + 3.8}`, rotation: '0 0 0', scale: '1.1 1.1 1.1' },
    { build: 'cardlamp', contact: false, castShadow: false, position: `-2.6 0.6 ${HOUSE + 4.1}`, params: { intensity: 4, reach: 4 } },
    { model: 'realrug', position: `${MAT.x} 0.01 ${MAT.z}`, rotation: '0 90 0', scale: '1.2 1 1.2', castShadow: false, _comment: 'The mat the mother and Munna sit on.' },
    { model: 'realchowki', position: `${TABLE.x} 0 ${TABLE.z}`, rotation: '0 0 0', _comment: 'The low wooden table in front of them, where the food and the cups go.' },
    { build: 'cardlamp', contact: false, castShadow: false, position: '0 1.2 -1.8', params: { intensity: 3, reach: 2.6 }, _comment: 'A warm light on the two of them, as from the lantern.' },
    { model: 'realthatchhouse', position: '-15 -1.2 -24', rotation: '0 20 0', castShadow: false },
    { model: 'realmudhouse', position: '16 -1.2 -22', rotation: '0 -20 0', castShadow: false },
    { model: 'realpalm', position: '12 0 -16', rotation: '0 60 0', castShadow: false },
  ],
};

const BUDGET = {
  distinctProps: 12,
  triangles: 200000,
  drawCalls: 140,
  why:
    'A courtyard is made of many small things (the house, mud walls, a neem, a cot, pots, a lantern, a mat, a low table, two village houses and a palm over the wall), ' +
    'and the mother and Munna are two real people (about 14,000 triangles together). The plates and cups are drawn in code and only a few are shown at a time; ' +
    'the checker adds every step\'s cups at once.',
};

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const objects = [];
const ids = (things) => things.map((thing) => thing.id);

const lamps = [-1.3, 1.3].map((x, i) => ({
  id: `cardLamp${i + 1}`, build: 'cardlamp', contact: false, castShadow: false,
  params: { intensity: 4.4, reach: 2.4 },
  position: at(x, 2.25, -4.1),
}));
objects.push(...lamps);

const people = {
  id: 'motherMunna', build: 'chandalife', contact: false,
  params: { acts: STEPS.map((s) => s.act).join(' '), moon: `${MOON.x} ${MOON.y} ${MOON.z}` },
  position: at(MAT.x, 0, MAT.z),
};
objects.push(people);

const title = [
  ...keyWord(font, 'wordTitle', 'MOON', '#fff1b8', { y: ROW.word.y, z: ROW.word.z, side: '#c9a640' }),
  caption('captionTitle', 'चंदा मामा दूर के', 0, ROW.caption.y, ROW.caption.z, 0.34),
  hindiCard('hindiTitle', 'चंदा मामा', 0, ROW.hindi.y, ROW.hindi.z),
];
objects.push(...title);

const pairs = [[LINE.one, LINE.two], [LINE.three, LINE.four], [LINE.five, LINE.six], [LINE.seven, LINE.eight], [LINE.nine, LINE.ten]];
const verse = pairs.map(([a, b], i) => caption(`captionVerse${i + 1}`, `${a.hi} ${b.hi}`, 0, 3.1 - i * 0.37, -4.8, 0.27));
objects.push(...verse);

for (const s of STEPS) {
  const sky = {
    id: `sky${s.key}`, build: 'skytime', contact: false, castShadow: false,
    params: { from: 21.5, to: 21.5, over: 1, wait: 0, stars: 0.35 },
    position: '0 0 0',
  };
  const moon = {
    id: `moon${s.key}`, build: 'mamamoon', contact: false, castShadow: false,
    params: { size: s.moonBig ? MOON.size * 1.12 : MOON.size, rise: s.rise ?? 0, pulse: s.moonBig ? 0.06 : 0.03 },
    position: at(MOON.x, MOON.y, MOON.z),
  };
  objects.push(sky, moon);
  const shown = [sky, moon, people, ...lamps];

  if (s.title) shown.push(...title);
  if (s.together) shown.push(...verse);
  if (s.word) {
    const named = [
      ...keyWord(font, `word${s.key}`, s.word, s.ink, { y: ROW.word.y, z: ROW.word.z, side: s.side, widest: 3.6 }),
      caption(`caption${s.key}`, s.captionText ?? s.line.hi, 0, ROW.caption.y, ROW.caption.z, 0.32),
      hindiCard(`hindi${s.key}`, s.hindi, 0, ROW.hindi.y, ROW.hindi.z),
    ];
    objects.push(...named);
    shown.push(...named);
  }
  for (const thing of s.things ?? []) { objects.push(thing); shown.push(thing); }

  const say = s.say ?? lineSay(s.line);
  step(say, rhymeLength(say.hi, s.together ? 4000 : 2000), { show: ids(shown) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Hindi poem "चंदा मामा दूर के", half a line a step, in a village courtyard on a full moon night. A mother and little Munna sit on a mat under a big kind moon. ' +
    'The moon rises; Munna reaches up to it (MOON); warm puas on a plate (PUA); a plate floats up and Uncle Moon eats them one by one (PLATE); a clay cup comes down to Munna (CUP); ' +
    'it falls and breaks (BROKE); Munna turns away, cross (UPSET); new cups (NEW CUPS); clapping (CLAP); Munna is happy again (HAPPY); milk and cream (MILK); together; good night. ' +
    'Key words are in English in the solid letters (the 3D letters have no Hindi vowel signs), in Hindi on the cards. Said in Hindi in every language, with the meaning in English, Marathi and Odia. ' +
    'Words and layout come from tools/build/kavitachanda.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps; app/stages/${STAGE}.json`);
