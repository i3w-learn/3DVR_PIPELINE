#!/usr/bin/env node
/**
 * Lay out the Hindi poem "बंदर मामा पहन पजामा" at a village feast, and
 * write its place.
 *
 *   node tools/build/kavitabandar.js
 *     writes app/stages/dawatshamiana.json and app/lessons/hin-nur-kavita-bandar.json
 *
 * The rhyme pattern (tools/lib/rhyme.js), as in kavitahathi.js: greeting,
 * one line of the poem a step, the key word in solid letters (in English:
 * the 3D letters have no Hindi vowel signs), the line on a caption card, the
 * word in Hindi on a small card; then the whole poem together. Said in Hindi
 * in every language; the English, Marathi and Odia clips add the meaning.
 *
 * The words of the poem are the folk version most often printed for small
 * children; books differ in the last two lines.
 *
 * The place (app/stages/dawatshamiana.json): a village feast (दावत) in the
 * open, on packed earth. A shamiana of red, yellow and green stripes stands in
 * front of the child, open towards them, a red dhurrie on its floor and a
 * long table of food under it; a girl of the house stands at the table.
 * Mud and thatch houses, a neem and haystacks round the ground, brown hills
 * behind. No grass. The sun is low on the child's left, so long dark shadows
 * fall to the right.
 *
 * What happens: Uncle Monkey (realbandar), in a cream kurta, striped pyjama,
 * a red cap and red juttis (`bandarkapde`, app/src/builders/kavitatwo.js),
 * walks in (PYJAMA), goes up to the feast (FEAST), turns round to show off
 * his clothes (CAP), struts, swaying, very pleased with himself (PROUD); the
 * girl gives him a rasgulla, which hops up into his mouth (RASGULLA); it is
 * hot, and he jumps up and down going "ooh, ooh" with steam puffing over his
 * head while the girl laughs (OUCH). Funny and gentle: nobody is hurt.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { caption, hindiCard, keyWord, rhymeLength } from '../lib/rhyme.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'hin-nur-kavita-bandar';
const STAGE = 'dawatshamiana';

const LINE = {
  one: { hi: 'बंदर मामा पहन पजामा,', roman: 'Bandar mama pahan pajama,', means: 'Uncle Monkey put on his pyjamas' },
  two: { hi: 'दावत खाने आए।', roman: 'Daawat khaane aaye.', means: 'and came to the feast.' },
  three: { hi: 'ढीला कुर्ता, टोपी, जूता,', roman: 'Dheela kurta, topi, joota,', means: 'a loose kurta, a cap and shoes,' },
  four: { hi: 'पहन बहुत इतराए।', roman: 'Pahan bahut itraaye.', means: 'he wore them and showed off.' },
  five: { hi: 'रसगुल्ले की कही जो उसने, मुँह में अपने डाला,', roman: 'Rasgulle ki kahi jo usne, munh mein apne daala,', means: 'he asked for a rasgulla and popped it in his mouth,' },
  six: { hi: 'उई-उई कर उछल पड़े, मुँह में पड़ गया छाला!', roman: 'Ui ui kar uchhal pade, munh mein pad gaya chhaala!', means: 'it was so hot, he jumped up going ooh, ooh!' },
};
const lineSay = (l) => ({ hi: l.hi, en: `${l.roman.replace(/[,.!]$/, '')} — ${l.means}` });

/** The shamiana, the table under it, and the girl behind the table. */
// Set back and kept low (3 m), so its striped roof ends below the key word: the solid letters stand against the sky, not against stripes.
const TENT = { x: 0.6, z: -9.9, width: 9, depth: 5.6, height: 3.0 };
const TABLE = { x: 2.4, z: -4.75 };
// The girl stands at the open end of the table, turned a little towards the monkey: behind the table only her skirt showed under it.
const GIRL = { x: 3.85, z: -4.45, facing: -25 };
const BOWL = { x: 1.85, y: 0.78, z: -4.6 };
/** The words: a little to the left, in front; the key word clear above the tent's roof. */
const ROW = { x: -1.2, word: { y: 2.9, z: -4.6 }, caption: { y: 2.36, z: -4.5 }, hindi: { y: 1.9, z: -4.45 } };

/* --------------------------------------------------------- the monkey -- */

const SIZE = 1.5;
/** The moment of his clip (a happy dance) he stands in: one hand up, as if saying hello; and the one where he crouches with his mouth wide open. */
const STAND = 0.5;
/** Where he stands to show himself off, and to eat. */
const FRONT = { x: 0.2, z: -3.2 };
const EAT = { x: 1.15, z: -3.95, yaw: 40 };
/** His mouth when he stands at EAT (on the land), for the rasgulla to fly to. */
const MOUTH = { x: 1.42, y: 1.0, z: -3.55 };

/** Uncle Monkey doing one step's part. `path`: [t, x, z, more]; `play`: [t, move]. */
function bandar(key, pathPoints, play = [[0, 'walk']], more = {}) {
  const [, x, z] = pathPoints[0];
  return {
    id: `bandar${key}`, model: 'realbandar', contact: false,
    position: at(x, 0, z), scale: `${SIZE} ${SIZE} ${SIZE}`,
    perform: {
      moves: { walk: { clip: 'Take 001', speed: 1 }, stand: { clip: 'Take 001', from: STAND, to: STAND }, ooh: { clip: 'Take 001', from: 1, to: 1 } },
      play: play.map(([t, move, fade]) => ({ t, move, fade: fade ?? 0.4 })),
      nose: 0,
      path: pathPoints.map(([t, px, pz, m]) => {
        const { y, ...rest } = m ?? {};
        return { t, at: [px, y ?? 0, pz], ...rest };
      }),
      ...more,
    },
  };
}
const kapde = (key) => ({ id: `kapde${key}`, build: 'bandarkapde', contact: false, position: '0 0 0', params: { on: `bandar${key}` } });

const STEPS = [
  {
    key: 'Hello', title: true, act: 'hello', look: [-3, -5],
    say: { hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: बंदर मामा पहन पजामा।', en: 'Hello kids! Let\'s say a Hindi poem: Bandar mama pahan pajama — Uncle Monkey in his pyjamas!' },
    bandar: bandar('Hello', [[0, -5.6, -4.6], [6.5, -2.4, -4.3, { yaw: 90, stop: true }], [7.3, -2.4, -4.3, { yaw: 20, stop: true }], [14, -2.4, -4.3, { yaw: 20, stop: true }]], [[0, 'walk'], [6.3, 'stand']]),
  },
  {
    key: 'Pyjama', word: 'PYJAMA', hindi: 'पजामा', ink: '#7fb2ff', side: '#2f5fa8', line: LINE.one, act: 'look', look: [FRONT.x, FRONT.z],
    bandar: bandar('Pyjama', [[0, -2.4, -4.3, { yaw: 90 }], [4.5, FRONT.x, FRONT.z, { yaw: 0, stop: true }], [12, FRONT.x, FRONT.z, { yaw: 0, stop: true }]], [[0, 'walk'], [4.3, 'stand']]),
  },
  {
    key: 'Feast', word: 'FEAST', hindi: 'दावत', ink: '#ffb347', side: '#b8661a', line: LINE.two, act: 'namaste', look: [EAT.x, EAT.z],
    bandar: bandar('Feast', [[0, FRONT.x, FRONT.z, { yaw: 0, stop: true }], [0.6, FRONT.x, FRONT.z, { yaw: 30, stop: true }], [3.6, EAT.x, EAT.z, { yaw: EAT.yaw, stop: true }], [12, EAT.x, EAT.z, { yaw: EAT.yaw, stop: true }]], [[0, 'stand'], [0.5, 'walk'], [3.5, 'stand']]),
  },
  {
    key: 'Cap', word: 'CAP', hindi: 'टोपी', ink: '#ff6b6b', side: '#a3242f', line: LINE.three, act: 'point', look: [FRONT.x, FRONT.z],
    // Back to the front, and round once on the spot so every piece is seen.
    bandar: bandar('Cap', [[0, EAT.x, EAT.z, { yaw: EAT.yaw, stop: true }], [2.4, FRONT.x, FRONT.z, { yaw: 0, stop: true }], [3.6, FRONT.x, FRONT.z, { yaw: 90, stop: true }], [4.8, FRONT.x, FRONT.z, { yaw: 180 }], [6, FRONT.x, FRONT.z, { yaw: 270 }], [7.2, FRONT.x, FRONT.z, { yaw: 360, stop: true }], [12, FRONT.x, FRONT.z, { yaw: 360, stop: true }]],
      [[0, 'walk'], [2.3, 'stand']]),
  },
  {
    key: 'Proud', word: 'PROUD', hindi: 'इतराए', ink: '#c48bff', side: '#6b3fa0', line: LINE.four, act: 'clap', look: [FRONT.x, FRONT.z],
    // He struts left and right, chest out, swaying, with a little hop at each turn.
    bandar: bandar('Proud', [
      [0, FRONT.x, FRONT.z, { yaw: 0, stop: true }],
      [1.6, FRONT.x - 0.9, FRONT.z, { yaw: -90, roll: 8, pitch: -6 }], [2.2, FRONT.x - 0.9, FRONT.z, { yaw: 0, stop: true, arc: 0.18 }],
      [3.8, FRONT.x + 0.9, FRONT.z, { yaw: 90, roll: -8, pitch: -6 }], [4.4, FRONT.x + 0.9, FRONT.z, { yaw: 0, stop: true, arc: 0.18 }],
      [6, FRONT.x, FRONT.z, { yaw: 0, stop: true, pitch: -8 }], [12, FRONT.x, FRONT.z, { yaw: 0, stop: true, pitch: -8 }],
    ], [[0, 'walk'], [5.8, 'stand']]),
  },
  {
    key: 'Rasgulla', word: 'RASGULLA', hindi: 'रसगुल्ला', ink: '#fff1c9', side: '#b8964a', line: LINE.five, act: 'offer', look: [EAT.x, EAT.z],
    fly: 4.2,
    bandar: bandar('Rasgulla', [[0, FRONT.x, FRONT.z, { yaw: 0, stop: true }], [0.4, FRONT.x, FRONT.z, { yaw: 30, stop: true }], [3.2, EAT.x, EAT.z, { yaw: EAT.yaw, stop: true }],
      [4.9, EAT.x, EAT.z, { yaw: EAT.yaw, stop: true }], [5.3, EAT.x, EAT.z, { yaw: EAT.yaw, pitch: -10, stop: true }], [12, EAT.x, EAT.z, { yaw: EAT.yaw, stop: true }]],
    [[0, 'stand'], [0.3, 'walk'], [3.1, 'stand'], [4.0, 'ooh', 0.2], [5.4, 'stand']]),
  },
  {
    key: 'Ouch', word: 'OUCH', hindi: 'उई उई', ink: '#ff8a5c', side: '#b23a1a', line: LINE.six, act: 'laugh', look: [EAT.x, EAT.z + 0.6],
    eaten: true, puffs: [0.3, 7.5],
    // He jumps up and down on the spot, then hops out from the table, fanning himself.
    bandar: bandar('Ouch', [
      [0, EAT.x, EAT.z, { yaw: EAT.yaw, stop: true, arc: 0.35 }], [0.6, EAT.x, EAT.z, { yaw: 20, stop: true, arc: 0.35 }],
      [1.2, EAT.x, EAT.z + 0.3, { yaw: -20, stop: true, arc: 0.35 }], [1.8, EAT.x - 0.3, EAT.z + 0.5, { yaw: 20, stop: true, arc: 0.35 }],
      [2.4, EAT.x - 0.5, EAT.z + 0.7, { yaw: -10, stop: true, arc: 0.35 }], [3.0, EAT.x - 0.6, EAT.z + 0.8, { yaw: 10, stop: true, arc: 0.3 }],
      [3.6, EAT.x - 0.6, EAT.z + 0.8, { yaw: 0, stop: true }], [12, EAT.x - 0.6, EAT.z + 0.8, { yaw: 0, stop: true }],
    ], [[0, 'ooh', 0.1], [3.6, 'walk']]),
  },
  {
    key: 'Together', together: true, act: 'clap', look: [EAT.x - 0.6, EAT.z + 0.8],
    say: {
      hi: 'अब सब मिलकर बोलो! बंदर मामा पहन पजामा, दावत खाने आए। ढीला कुर्ता, टोपी, जूता, पहन बहुत इतराए। रसगुल्ले की कही जो उसने, मुँह में अपने डाला, उई-उई कर उछल पड़े, मुँह में पड़ गया छाला!',
      en: 'Now let\'s say it all together! Bandar mama pahan pajama, daawat khaane aaye. Dheela kurta, topi, joota, pahan bahut itraaye. Rasgulle ki kahi jo usne, munh mein apne daala, ui ui kar uchhal pade, munh mein pad gaya chhaala!',
    },
    bandar: bandar('Together', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((i) => [i * 1.3, EAT.x - 0.6, EAT.z + 0.8, { yaw: i % 2 ? 14 : -14, roll: i % 2 ? 4 : -4, stop: true }]), [[0, 'stand']]),
  },
  {
    key: 'Bye', word: 'BYE', hindi: 'टाटा', ink: '#ffd23f', side: '#b88a00', captionText: 'टाटा, बंदर मामा!', act: 'wave', look: [-3, -4.5],
    say: { hi: 'शाबाश बच्चो! टाटा, बंदर मामा!', en: 'Well done, kids! Bye-bye, Uncle Monkey!' },
    bandar: // He stays and hops while the voice says goodbye, and only then walks off, slowly: the place is not left empty half-way through.
    bandar('Bye', [[0, EAT.x - 0.6, EAT.z + 0.8, { yaw: 0, stop: true }], [1.2, EAT.x - 0.6, EAT.z + 0.8, { yaw: 0, stop: true, arc: 0.25 }], [3.2, EAT.x - 0.6, EAT.z + 0.8, { yaw: 0, stop: true, arc: 0.25 }],
      [6.5, EAT.x - 0.6, EAT.z + 0.8, { yaw: 0, stop: true }], [7.5, EAT.x - 1.2, EAT.z + 0.9, { yaw: -90 }], [17, -5.2, -4.5, { yaw: -90 }]], [[0, 'stand'], [7.2, 'walk']]),
  },
];

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'A village feast (दावत) in the open, for the poem "बंदर मामा पहन पजामा". Packed earth underfoot; a shamiana of red, yellow and green stripes in front of the child, open towards them, a red dhurrie on its floor and a long table of food under it; ' +
    'mud and thatch houses, a neem, haystacks and a charpai round the ground; brown hills behind. No grass. The sun is low on the child\'s left, so long dark shadows fall to the right. ' +
    'WRITTEN BY tools/build/kavitabandar.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.36, turn: 40 },
  ground: { color: 'drymud_color.jpg', normal: 'drymud_normal.jpg', rough: 'drymud_rough.jpg', ao: 'drymud_ao.jpg', repeat: 30 },
  sun: { position: '-12 10 5', color: '#fff0d8', intensity: 2.4, _comment: 'Low on the child\'s left: long dark shadows to the right.' },
  light: { sky: '#e6ecf0', ground: '#a88c6c', intensity: 0.24 },
  fog: { color: '#e4d9c6', near: 36, far: 130 },
  shadows: true,
  shadow: { extent: 14, mapSize: 3072, centre: '0.5 0 -5', contactLift: 0.02 },
  start: { position: '0 1.1 0', facing: 0 },
  props: [
    { build: 'shamiana', position: at(TENT.x, 0, TENT.z), contact: false, params: { width: TENT.width, depth: TENT.depth, height: TENT.height } },
    { model: 'realwoodtable', position: at(TABLE.x, 0, TABLE.z), rotation: '0 0 0', contact: false },
    { model: 'realmatka', position: at(TABLE.x - 1.3, 0, TABLE.z - 0.9), contact: false },
    { model: 'realplasticchair', position: at(-1.4, 0, TENT.z + 0.8), rotation: '0 20 0', contact: false },
    { model: 'realplasticchair', position: at(-0.6, 0, TENT.z + 0.4), rotation: '0 -10 0', contact: false },
    { model: 'realplasticchair', position: at(2.2, 0, TENT.z + 0.6), rotation: '0 -25 0', contact: false },
    { model: 'realgarland', position: at(TENT.x, TENT.height - 0.4, TENT.z + TENT.depth / 2 + 0.02), contact: false, castShadow: false },
    { build: 'flagline', position: '0 0 0', contact: false, castShadow: false, params: { poles: false, height: TENT.height - 0.05, size: 0.26, every: 0.4, sag: 0.12, lines: `${TENT.x - TENT.width / 2} ${TENT.z + TENT.depth / 2}, ${TENT.x + TENT.width / 2} ${TENT.z + TENT.depth / 2}` } },
    // The village round the ground.
    { model: 'realmudhouse', position: '-9 0 -9', rotation: '0 50 0', contact: false },
    { model: 'realthatchhouse', position: '9.5 0 -10', rotation: '0 -40 0', contact: false },
    { model: 'realmudhouse', position: '-11 0 2', rotation: '0 100 0', contact: false },
    { model: 'realthatchhouse', position: '11 0 1', rotation: '0 -100 0', contact: false },
    { model: 'realneem', position: '-6.5 0 -13', rotation: '0 30 0', scale: '0.9 0.9 0.9', contact: false },
    { model: 'realhaybale', position: '6.5 0 -4', rotation: '0 30 0', contact: false },
    { model: 'realhaybale', position: '7.2 0 -2.6', rotation: '0 70 0', contact: false },
    { model: 'realcharpai', position: '-5.5 0 -3', rotation: '0 70 0', contact: false },
    { model: 'realmudhouse', position: '0 0 12', rotation: '0 180 0', contact: false },
    { build: 'hills', params: { radius: 95, count: 14, height: 14, width: 40, color: '#8f7350', haze: '#e4d9c6', seed: 23 }, position: '0 0 0', castShadow: false, contact: false },
    { build: 'treeline', position: '0 0 0', contact: false, castShadow: false, params: { model: 'realmangotreefar', count: 22, inner: 30, outer: 60, arc: 360, facing: 0, height: 8.5, seed: 9 } },
  ],
};

const BUDGET = {
  distinctProps: 14,
  triangles: 240000,
  drawCalls: 170,
  why:
    'A village ground is a few houses, a neem, haystacks, a charpai, a table, chairs, a matka and a garland; the tent, the bowl and the clothes are drawn in code. The monkey is 5,700 triangles and only one is shown a step, ' +
    'but each step has its own and the checker adds all nine at once and doubles them for shadows; the girl is one real child. Measured in the browser (19 December 2026), shadows included, the busiest step draws about 149,000 triangles.',
};

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const objects = [];
const ids = (things) => things.map((thing) => thing.id);

const girl = {
  id: 'girlAtFeast', build: 'kavitakid', contact: false,
  params: { acts: STEPS.map((s) => s.act).join(' '), looks: STEPS.map((s) => s.look.join(' ')).join('; '), facing: GIRL.facing, top: '#f2c230', bottom: '#c2264b' },
  position: at(GIRL.x, 0, GIRL.z),
};
objects.push(girl);

const title = [
  ...keyWord(font, 'wordTitle', 'MONKEY', '#c98a4a', { x: ROW.x, y: ROW.word.y, z: ROW.word.z, side: '#6f4520', widest: 3 }),
  caption('captionTitle', 'बंदर मामा पहन पजामा', ROW.x, ROW.caption.y, ROW.caption.z, 0.34),
  hindiCard('hindiTitle', 'बंदर', ROW.x, ROW.hindi.y, ROW.hindi.z),
];
objects.push(...title);

const verse = [[LINE.one, LINE.two], [LINE.three, LINE.four], [LINE.five], [LINE.six]].map((lines, i) =>
  caption(`captionVerse${i + 1}`, lines.map((l) => l.hi).join(' '), ROW.x, 3.0 - i * 0.37, -4.5, 0.25));
objects.push(...verse);

for (const s of STEPS) {
  const shown = [girl, s.bandar, kapde(s.key)];
  objects.push(s.bandar, shown[2]);

  // The katori of rasgullas on the table: one hops into his mouth on RASGULLA, and is gone after.
  const eaten = STEPS.indexOf(s) > STEPS.findIndex((x) => x.fly);
  const bowl = {
    id: `bowl${s.key}`, build: 'rasgullabowl', contact: false,
    position: at(BOWL.x, BOWL.y, BOWL.z),
    params: { flyAt: s.fly ?? -1, to: `${MOUTH.x} ${MOUTH.y} ${MOUTH.z}`, eaten },
  };
  const plate = { id: `plate${s.key}`, build: 'snackplate', contact: false, position: at(BOWL.x + 0.6, BOWL.y, BOWL.z - 0.1), params: { kind: 'halwapuri', steam: true } };
  objects.push(bowl, plate);
  shown.push(bowl, plate);

  if (s.puffs) {
    const puffs = { id: `puffs${s.key}`, build: 'ouchpuffs', contact: false, position: '0 0 0', params: { on: `bandar${s.key}`, from: s.puffs[0], to: s.puffs[1] } };
    objects.push(puffs);
    shown.push(puffs);
  }

  if (s.title) shown.push(...title);
  if (s.together) shown.push(...verse);
  if (s.word) {
    const named = [
      ...keyWord(font, `word${s.key}`, s.word, s.ink, { x: ROW.x, y: ROW.word.y, z: ROW.word.z, side: s.side, widest: 3 }),
      caption(`caption${s.key}`, s.captionText ?? s.line.hi, ROW.x, ROW.caption.y, ROW.caption.z, s.line?.hi.length > 30 ? 0.24 : 0.32),
      hindiCard(`hindi${s.key}`, s.hindi, ROW.x, ROW.hindi.y, ROW.hindi.z),
    ];
    objects.push(...named);
    shown.push(...named);
  }

  const say = s.say ?? lineSay(s.line);
  step(say, rhymeLength(say.hi, s.together ? 3500 : 2500), { show: ids(shown) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Hindi poem "बंदर मामा पहन पजामा", a line a step, at a village feast under a striped shamiana. Uncle Monkey in kurta, pyjama, cap and juttis walks in (PYJAMA), goes up to the food (FEAST), ' +
    'turns round to show his clothes (CAP), struts and sways (PROUD), gets a rasgulla that hops into his mouth (RASGULLA), and jumps about going ooh-ooh with steam over his head (OUCH); together; bye. ' +
    'Key words are in English in the solid letters (the 3D letters have no Hindi vowel signs), in Hindi on the cards. Said in Hindi in every language, with the meaning in English, Marathi and Odia. ' +
    'Words and layout come from tools/build/kavitabandar.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps; app/stages/${STAGE}.json`);
