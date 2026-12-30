#!/usr/bin/env node
/**
 * Lay out the Hindi poem "बंदर मामा पहन पजामा" as a little comic play, and
 * write its place.
 *
 *   node tools/build/kavitabandar.js
 *     writes app/stages/dawatmanch.json and app/lessons/hin-nur-kavita-bandar.json
 *
 * The place (app/stages/dawatmanch.json): one plain page of soft rose, and in
 * front of the child one low stand with a small feast table on it. It was a
 * village ground with houses, a striped tent and hills
 * (app/stages/dawatshamiana.json, no longer used), where Uncle Monkey was a
 * small far-off figure who had all his clothes on from the first step, and
 * the key words stood in English over a Hindi poem.
 *
 * The play (`bandarnatak`, app/src/builders/bandarnatak.js, its players in
 * bandar-cast.js): Uncle Monkey, big and proud; a girl who serves; a rabbit
 * and a squirrel, his friends. A step is a line of the poem, ACTED at its word:
 *
 *   1 hello     the friends wave; at "बंदर मामा" he peeps up from behind the
 *               stand in just his fur, hops on and waves
 *   2 पजामा     one leg, the other leg, up, and the cord pulled tight
 *   3 दावत      he strides over rubbing his hands; the friends join their palms;
 *               he sniffs, and sees the rasgullas
 *   4 कुर्ता, टोपी, जूता   each comes through the air and lands at its word
 *   5 इतराए     he struts to and fro, twirls, tips his cap, looks at his shoes
 *   6 रसगुल्ला   the girl holds one out, steaming; he snatches it: in, whole
 *   7 उई-उई     up he jumps at each, fanning; his cap flies off; the small sore
 *               spot on his tongue at "छाला"; round the table; water, a fan,
 *               "aah", down with a bump, and he laughs at himself
 *   8           the whole poem again, each act at its own words, and a dance
 *   9 टाटा      he waves; and because the step is long, one thing more: he BLOWS
 *               on the next rasgulla, takes a small bite, shares, bows, and waves to the end
 *
 * The line being said stands in the air, whole, in Hindi, its key word in
 * colour (the writing is in bandarnatak.js).
 *
 * Said in Hindi in every language; the English, Marathi and Odia clips add
 * the meaning. Marathi and Odia come from raw/translations/ (keyed by the
 * English). Words and clips are as they were recorded.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'hin-nur-kavita-bandar';
const STAGE = 'dawatmanch';
/** The page: one soft festive rose. */
const PAGE = '#ffd3cc';

/** The poem: as it is printed, and as the English voice is to say it. */
const LINE = {
  one: { hi: 'बंदर मामा पहन पजामा,', roman: 'Bandar mama pahan pajama,', means: 'Uncle Monkey put on his pyjamas' },
  two: { hi: 'दावत खाने आए।', roman: 'Daawat khaane aaye.', means: 'and came to the feast.' },
  three: { hi: 'ढीला कुर्ता, टोपी, जूता,', roman: 'Dheela kurta, topi, joota,', means: 'a loose kurta, a cap and shoes,' },
  four: { hi: 'पहन बहुत इतराए।', roman: 'Pahan bahut itraaye.', means: 'he wore them and showed off.' },
  five: { hi: 'रसगुल्ले की कही जो उसने, मुँह में अपने डाला,', roman: 'Rasgulle ki kahi jo usne, munh mein apne daala,', means: 'he asked for a rasgulla and popped it in his mouth,' },
  six: { hi: 'उई-उई कर उछल पड़े, मुँह में पड़ गया छाला!', roman: 'Ui ui kar uchhal pade, munh mein pad gaya chhaala!', means: 'it was so hot, he jumped up going ooh, ooh!' },
};
const lineSay = (l) => ({ hi: l.hi, en: `${l.roman.replace(/[,.!]$/, '')} — ${l.means}` });

/**
 * When the words are said, in seconds from the start of the step, in each
 * language's own clip. Read off the loudness of each clip; in the whole poem
 * the lines were found by matching each line's own clip against it. (The
 * English clip of the whole poem has a few garbled sounds from 11.5 to 13.7 s,
 * between "कही" and "मुँह"; he is still asking then.)
 */
const TIMES = {
  // बंदर
  hello: { hi: [3.73], en: [3.3], mr: [4.25], or: [5.03] },
  // बंदर, पहन, पजामा
  one: { hi: [0.3, 1.43, 1.93], en: [0.4, 1.27, 1.7], mr: [0.25, 1.0, 1.5], or: [0.33, 1.35, 1.75] },
  // दावत, खाने, आए
  two: { hi: [0.2, 0.68, 1.2], en: [0.42, 0.85, 1.35], mr: [0.25, 0.72, 1.1], or: [0.33, 0.78, 1.15] },
  // ढीला, कुर्ता, टोपी, जूता; and the three again, where the meaning names them (in Hindi there is no meaning: he shows them off in turn)
  three: { hi: [0.3, 0.75, 1.35, 1.93, 3.1, 4.5, 5.9], en: [0.4, 0.8, 1.32, 1.85, 2.9, 4.05, 5.2], mr: [0.2, 0.93, 1.4, 2.2, 3.4, 4.25, 5.75], or: [0.33, 0.82, 1.52, 2.2, 3.3, 4.12, 5.3] },
  // पहन, इतराए
  four: { hi: [0.3, 1.0], en: [0.47, 1.4], mr: [0.3, 1.07], or: [0.33, 1.0] },
  // रसगुल्ले, कही, मुँह, डाला
  five: { hi: [0.3, 0.95, 2.75, 3.5], en: [0.42, 1.3, 2.42, 3.25], mr: [0.2, 1.35, 3.05, 4.0], or: [0.3, 1.35, 3.12, 4.3] },
  // उई, उई, उछल, मुँह, छाला; round the table from, to; two more jumps where the meaning says "ooh, ooh"; the water comes
  six: {
    hi: [0.3, 0.72, 1.6, 2.95, 3.8, 5.3, 8.0, 0, 0, 8.6],
    en: [0.47, 0.98, 1.42, 2.7, 3.9, 5.1, 7.4, 7.55, 8.2, 9.2],
    mr: [0.2, 0.62, 1.43, 3.05, 4.1, 5.05, 7.05, 7.15, 7.95, 9.0],
    or: [0.33, 0.82, 1.75, 3.33, 4.7, 5.85, 8.3, 8.4, 9.05, 9.75],
  },
  // बंदर, पहन · दावत · ढीला, कुर्ता, टोपी, जूता · पहन · रसगुल्ले, कही, डाला · उई, उई, उछल, मुँह, छाला · the last word ends
  all: {
    hi: [1.93, 2.6, 4.03, 5.3, 5.65, 6.38, 7.08, 7.78, 9.5, 10.1, 12.0, 12.72, 13.1, 13.72, 14.78, 15.2, 15.9],
    en: [2.35, 3.05, 4.28, 5.72, 6.1, 6.72, 7.33, 7.83, 9.53, 10.2, 15.22, 16.05, 16.3, 16.6, 17.68, 18.5, 19.3],
    mr: [2.1, 2.98, 4.17, 5.53, 6.05, 6.83, 7.9, 8.8, 10.97, 11.9, 14.25, 15.15, 15.62, 16.12, 17.15, 18.05, 18.4],
    or: [2.48, 3.55, 5.22, 6.92, 7.4, 8.35, 9.05, 10.03, 12.7, 13.55, 16.4, 17.52, 18.27, 18.9, 19.75, 20.95, 22.1],
  },
  // शाबाश, टाटा; from when the last part is played
  bye: { hi: [0.28, 1.45, 4.7], en: [0.45, 3.5, 5.2], mr: [0.2, 2.33, 5.0], or: [0.33, 1.5, 4.7] },
};

const STEPS = [
  { act: 'hello', ms: 11300, say: { hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: बंदर मामा पहन पजामा।', en: 'Hello kids! Let\'s say a Hindi poem: Bandar mama pahan pajama — Uncle Monkey in his pyjamas!' } },
  { act: 'one', ms: 7580, line: LINE.one },
  { act: 'two', ms: 6960, line: LINE.two },
  { act: 'three', ms: 8000, line: LINE.three },
  { act: 'four', ms: 6960, line: LINE.four },
  { act: 'five', ms: 10680, line: LINE.five },
  { act: 'six', ms: 13000, line: LINE.six },
  {
    act: 'all', ms: 28420,
    say: {
      hi: 'अब सब मिलकर बोलो! बंदर मामा पहन पजामा, दावत खाने आए। ढीला कुर्ता, टोपी, जूता, पहन बहुत इतराए। रसगुल्ले की कही जो उसने, मुँह में अपने डाला, उई-उई कर उछल पड़े, मुँह में पड़ गया छाला!',
      en: 'Now let\'s say it all together! Bandar mama pahan pajama, daawat khaane aaye. Dheela kurta, topi, joota, pahan bahut itraaye. Rasgulle ki kahi jo usne, munh mein apne daala, ui ui kar uchhal pade, munh mein pad gaya chhaala!',
    },
  },
  { act: 'bye', ms: 17000, say: { hi: 'शाबाश बच्चो! टाटा, बंदर मामा!', en: 'Well done, kids! Bye-bye, Uncle Monkey!' } },
];

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the poem "बंदर मामा पहन पजामा" is played on: one soft rose all round, overhead and underfoot, and nothing in it. The lesson puts one low stand in front of the child, with a small feast table on it, Uncle Monkey and his friends ' +
    '(app/src/builders/bandarnatak.js). Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/kavitabandar.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.26, _comment: 'Low: it is kept for a little shine on the round bodies; a bright sky washes their colours out.' },
  sun: { position: '-2.5 7.5 5.5', color: '#fff6e6', intensity: 0.86, _comment: 'In front and above, a little to the left: every face is in the light. The lesson\'s own paints are not toned down by the camera, so a stronger sun burns the white rasgullas out.' },
  light: { sky: '#ffffff', ground: '#f3cfc6', intensity: 0.42 },
  shadows: true,
  shadow: { extent: 5, mapSize: 2048, centre: '0 0.8 -2.7', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#7a4a3a', strength: 0, floor: 0.1 } },
  ],
};

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const STAND = 0.42;
const play = {
  id: 'bandarPlay', build: 'bandarnatak', contact: false,
  params: { acts: STEPS.map((s) => s.act).join(' '), times: JSON.stringify(TIMES), stand: STAND },
  position: `0 ${STAND} 0`,
};
for (const s of STEPS) step(s.say ?? lineSay(s.line), s.ms, { show: [play.id] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Hindi poem "बंदर मामा पहन पजामा", a line a step, as a little comic play on one low stand on a plain rose page (app/src/builders/bandarnatak.js). Uncle Monkey, big and brown, hops into his striped pajama; strides to the feast; his loose kurta, cap and curly shoes come to him one by one at their words; ' +
    'he shows off; he snatches a steaming rasgulla and pops it in whole; it is hot, and he jumps at each "उई" while his friends gasp, bring him water and fan him, and he laughs at himself; then the whole poem again and a dance; and at the end he blows on the next one, takes a small bite, shares, bows, and waves goodbye to the end. ' +
    'The line being said stands in the air in Hindi with its key word in colour. Said in Hindi in every language, with the meaning after it in English, Marathi and Odia. ' +
    'Words, layout and times come from tools/build/kavitabandar.js: change them there.',
  objects: [play],
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: 1 object, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
