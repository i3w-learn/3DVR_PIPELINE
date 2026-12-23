#!/usr/bin/env node
/**
 * Lay out the Hindi poem "मछली जल की रानी है" as a little play in clear water,
 * and write its place.
 *
 *   node tools/build/kavitamachhli.js
 *     writes app/stages/talab.json and app/lessons/hin-nur-kavita-machhli.json
 *
 * The place (app/stages/talab.json): one pale cream page, and in front of the
 * child clear blue water seen from the side, as through the glass of a big
 * tank. It was the muddy floor of a village pond, green and full of weeds,
 * with a goldfish a tenth of the picture high and OUT, HAND and QUEEN in
 * English over a Hindi poem.
 *
 * The play (`machhlirani`, app/src/builders/machhlirani.js): the fish queen,
 * golden and big, with a small crown; three tiny fish; a child kneeling on a
 * little jetty over the water. A step is a line of the poem, ACTED at its word:
 *
 *   1 hello   the child waves; the queen peeps from behind the plant, waves a fin
 *   2 रानी     she swims in big; her crown shines; the tiny fish bow
 *   3 पानी     she loops through the water, bubbles rise, the water glows
 *   4 डर      a finger touches her side; she darts behind the plant and peeps
 *   5 बाहर     two cupped hands lift her just over the surface; she gasps, goes
 *             pale, and looks down at the water. She is never shown dead.
 *   6 घर      she is put back at once, bright again; the tiny fish swim round
 *   7         the four lines again, each at its words; she ends safe in the water
 *   8 टाटा     a wave, a heart of bubbles, and off with her friends
 *
 * The line being said is written in the air over the water, whole, in Hindi,
 * its key word in colour (the writing is in machhlirani.js).
 *
 * Said in Hindi in every language; the English, Marathi and Odia clips add
 * the meaning. Marathi and Odia come from raw/translations/ (keyed by the
 * English). Words and clips are as they were recorded.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { rhymeLength } from '../lib/rhyme.js';
import { ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'hin-nur-kavita-machhli';
const STAGE = 'talab';
/** The air: a pale warm cream, which the blue water, the gold fish and the dark writing all stand clear of. */
const AIR = '#fff4dc';

/** The poem: as it is printed, and as the English voice is to say it. */
const LINE = {
  one: { hi: 'मछली जल की रानी है,', roman: 'Machhli jal ki rani hai,', means: 'the fish is the queen of the water.' },
  two: { hi: 'जीवन उसका पानी है।', roman: 'Jeevan uska paani hai.', means: 'water is her life.' },
  three: { hi: 'हाथ लगाओ डर जाएगी,', roman: 'Haath lagaao, dar jaayegi,', means: 'touch her, and she gets scared.' },
  four: { hi: 'बाहर निकालो मर जाएगी।', roman: 'Baahar nikaalo, mar jaayegi.', means: 'take her out, and she cannot live.' },
};
const lineSay = (l) => ({ hi: l.hi, en: `${l.roman.replace(/[,.]$/, '')} — ${l.means}` });

/**
 * When the words are said, in seconds from the start of the step, in each
 * language's own clip. Read off the loudness of each clip; in the whole poem
 * the four lines were found by matching each line's own clip against it.
 */
const TIMES = {
  // मछली
  hello: { hi: [4.65], en: [3.3], mr: [5.25], or: [4.55] },
  // मछली, रानी
  one: { hi: [0.3, 0.97], en: [0.4, 1.45], mr: [0.3, 1.25], or: [0.3, 1.65] },
  // पानी, and where the meaning says "water" (in Hindi there is no meaning: she goes round again)
  two: { hi: [1.02, 3.4], en: [1.15, 2.6], mr: [1.24, 2.6], or: [1.3, 2.9] },
  // हाथ, the finger on her, डर
  three: { hi: [0.2, 1.3, 1.85], en: [0.45, 1.2, 1.65], mr: [0.25, 0.95, 1.35], or: [0.3, 0.95, 1.3] },
  // बाहर, out of the water, मर
  four: { hi: [0.3, 1.1, 1.35], en: [0.4, 1.4, 1.6], mr: [0.25, 1.2, 1.45], or: [0.3, 1.25, 1.5] },
  // "in the water", "water is her", "home"
  five: { hi: [1.7, 3.55, 4.5], en: [1.3, 3.1, 3.8], mr: [1.2, 3.15, 4.2], or: [1.4, 3.25, 4.0] },
  // line one, रानी · line two, पानी · line three, डर · line four, मर · back in the water (the Odia voice says line four twice)
  six: {
    hi: [2.15, 2.75, 4.1, 4.75, 5.85, 6.45, 7.35, 8.15, 9.1],
    en: [2.85, 3.55, 4.55, 5.6, 6.7, 7.5, 8.35, 9.5, 10.6],
    mr: [2.1, 3.2, 4.6, 5.6, 6.8, 7.5, 8.4, 9.2, 10.5],
    or: [2.25, 3.25, 4.5, 5.6, 6.55, 7.2, 8.5, 9.4, 12.5],
  },
  // टाटा, मछली रानी
  bye: { hi: [1.6, 2.3], en: [1.8, 2.8], mr: [1.95, 2.9], or: [1.8, 2.6] },
};

const STEPS = [
  { act: 'hello', say: { hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: मछली जल की रानी है।', en: 'Hello kids! Let\'s say a Hindi poem: Machhli jal ki rani hai — the fish is the queen of the water.' } },
  { act: 'one', line: LINE.one },
  { act: 'two', line: LINE.two },
  { act: 'three', line: LINE.three, hand: true },
  { act: 'four', line: LINE.four, hand: true },
  { act: 'five', say: { hi: 'इसलिए मछली को पानी में ही रहने दो। पानी ही उसका घर है।', en: 'So let the fish stay in the water. Water is her home.' } },
  {
    act: 'six', together: true,
    say: {
      hi: `अब सब मिलकर बोलो! ${LINE.one.hi} ${LINE.two.hi} ${LINE.three.hi} ${LINE.four.hi}`,
      en: 'Now let\'s say it all together! Machhli jal ki rani hai, jeevan uska paani hai. Haath lagaao, dar jaayegi, baahar nikaalo, mar jaayegi.',
    },
  },
  { act: 'bye', say: { hi: 'शाबाश बच्चो! टाटा, मछली रानी!', en: 'Well done, kids! Bye-bye, fish queen!' } },
];

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the poem "मछली जल की रानी है" is played on: one pale cream all round, overhead and underfoot, and nothing in it. The lesson puts the clear blue water in front of the child, seen from the side as through the glass of a big tank, ' +
    'with the fish queen in it and a child on a jetty over it (app/src/builders/machhlirani.js). Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/kavitamachhli.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.3, _comment: 'Low: it is kept for a little shine on the round bodies; a bright sky washes their colours out.' },
  sun: { position: '-2.5 7.5 5.5', color: '#fff6e6', intensity: 0.95, _comment: 'In front and above, a little to the left: every face is in the light, and the fish throws a soft shadow on the sand.' },
  light: { sky: '#ffffff', ground: '#cfe6ee', intensity: 0.5 },
  shadows: true,
  shadow: { extent: 5, mapSize: 2048, centre: '0 0.8 -2.7', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: AIR, shade: '#7a5a3a', strength: 0, floor: 0.1 } },
  ],
};

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const play = {
  id: 'machhliPlay', build: 'machhlirani', contact: false,
  params: { acts: STEPS.map((s) => s.act).join(' '), times: JSON.stringify(TIMES) },
  position: '0 0 0',
};
for (const s of STEPS) {
  const say = s.say ?? lineSay(s.line);
  step(say, rhymeLength(say.hi, s.together ? 3000 : s.hand ? 2500 : 1500), { show: [play.id] });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Hindi poem "मछली जल की रानी है", a line a step, as a little play in clear blue water on a plain cream page (app/src/builders/machhlirani.js). The fish queen, big and golden with a small crown, swims in and her crown shines while the tiny fish bow; ' +
    'loops through the glowing water; is touched by one finger and darts behind a plant; is lifted just over the surface by two cupped hands, gasps and goes pale; is put straight back, bright again, with her friends round her; then the whole poem again, and bye with a heart of bubbles. ' +
    'She is never shown dead. The line being said is written over the water in Hindi with its key word in colour. Said in Hindi in every language, with the meaning after it in English, Marathi and Odia. ' +
    'Words, layout and times come from tools/build/kavitamachhli.js: change them there.',
  objects: [play],
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: 1 object, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
