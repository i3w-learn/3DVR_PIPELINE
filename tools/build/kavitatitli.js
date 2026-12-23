#!/usr/bin/env node
/**
 * Lay out the Hindi poem "तितली रानी" as a little play, and write its place.
 *
 *   node tools/build/kavitatitli.js
 *     writes app/stages/titlimanch.json and app/lessons/hin-nur-kavita-titli.json
 *
 * The poem, a line a step (tools/lib/rhyme.js): a greeting, its six lines,
 * the whole poem together, and goodbye. Said in Hindi in every language; the
 * English, Marathi and Odia clips add the meaning.
 *
 * ## One plain page, one stand, a queen
 *
 * The page is one soft spring green (`studio`), with nothing in it. In front
 * of the child stands one low oval stand, a pale round of light behind it,
 * and on it three toy flowers with faces and a girl. To them comes the
 * Butterfly Queen, crowned, with wings like stained glass. All of it is
 * drawn and acted by `titlinatak` (app/src/builders/titlinatak.js), so the
 * lesson has one object. Each line is done as it is said:
 *
 *   तितली रानी, तितली रानी,      she flutters in, her crown twinkling, and curtsies     तितली
 *   बड़ी सयानी, बड़ी सयानी।        a neat loop, down on the girl's finger, a wise nod     सयानी
 *   रंग-बिरंगे पंख तुम्हारे,       close to us, wings open: colour after colour lights    पंख
 *   लगते सबको प्यारे-प्यारे।       the flowers turn to her, the girl claps, hearts        प्यारे
 *   फूल-फूल पर तुम मँडराती,      flower after flower, and each hops as she lands        फूल
 *   मीठा-मीठा रस पी जाती।        her long tongue in the cup of nectar, three flowers   रस
 *
 * and at the end she flies round and round the girl, with three friends.
 * (Until December 2026 this was a real-looking valley of flowers under snow
 * peaks, app/stages/phoolghati.json: the butterfly in it was a small brown
 * thing seen edge on. That stage's file is kept; no lesson uses it.)
 *
 * What is said and its recordings are the lesson's own and are not changed
 * here. No step is shorter than it was. The words of the poem written over
 * the stand are the lesson's Hindi, checked below letter for letter.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { rhymeLength } from '../lib/rhyme.js';
import { ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'hin-nur-kavita-titli';
const STAGE = 'titlimanch';

/** The page: a soft spring green. Behind the stand a paler round. */
const PAGE = '#cdebd3';
const GLOW = '#f4fcf3';

/** The poem: what is said, its key word between stars, and that word's colour. */
const LINE = {
  titli: { hi: 'तितली रानी, तितली रानी,', shown: '*तितली* रानी, *तितली* रानी,', ink: '#e0245e', roman: 'Titli rani, titli rani,', means: 'Butterfly queen, butterfly queen,' },
  sayani: { hi: 'बड़ी सयानी, बड़ी सयानी।', shown: 'बड़ी *सयानी*, बड़ी *सयानी*।', ink: '#1f7ae0', roman: 'Badi sayaani, badi sayaani.', means: 'you are so clever, so clever.' },
  pankh: { hi: 'रंग-बिरंगे पंख तुम्हारे,', shown: 'रंग-बिरंगे *पंख* तुम्हारे,', ink: '#e0245e', roman: 'Rang birange pankh tumhaare,', means: 'your wings are full of colours,' },
  pyare: { hi: 'लगते सबको प्यारे-प्यारे।', shown: 'लगते सबको *प्यारे-प्यारे*।', ink: '#e0407f', roman: 'Lagte sabko pyaare pyaare.', means: 'and everyone thinks they are lovely.' },
  phool: { hi: 'फूल-फूल पर तुम मँडराती,', shown: '*फूल-फूल* पर तुम मँडराती,', ink: '#c2410c', roman: 'Phool phool par tum mandraati,', means: 'you flutter from flower to flower,' },
  ras: { hi: 'मीठा-मीठा रस पी जाती।', shown: 'मीठा-मीठा *रस* पी जाती।', ink: '#d07a00', roman: 'Meetha meetha ras pee jaati.', means: 'and drink their sweet, sweet nectar.' },
};
const TITLE = { hi: 'तितली रानी', shown: '*तितली* रानी', ink: '#e0245e' };
const BYE = { hi: 'टाटा, तितली रानी!', shown: '*टाटा*, तितली रानी!', ink: '#e0245e' };
const lineSay = (l) => ({ hi: l.hi, en: `${l.roman.replace(/[,.]$/, '')} — ${l.means}` });

/**
 * When the words are said, in seconds from the start of each step, read off
 * the four recordings (where each burst of sound starts in the clip; the
 * lines of step 8 were found in it by matching them with the clips of steps
 * 2 to 7). A step's list, in order:
 *
 *   1  "titli rani"
 *   2  titli rani, titli rani; again (the meaning, or in Hindi in the quiet after)
 *   3  badi sayaani, badi sayaani; again
 *   4  rang-birange, pankh
 *   5  sabko, pyaare
 *   6  phool-phool
 *   7  meetha-meetha, ras; "sweet" again
 *   8  titli, titli; sayaani, sayaani; rang-birange, pankh; lagte, pyaare; phool; meetha, ras; the end of the poem
 *   9  ta-ta
 */
const TIMES = {
  en: { 1: [3.25], 2: [0.45, 1.35, 2.2, 3.35], 3: [0.4, 1.5, 3.7], 4: [0.45, 1.4], 5: [0.75, 1.7], 6: [0.45], 7: [0.45, 1.85, 3.95], 8: [3.1, 4.2, 4.95, 5.95, 8.45, 9.25, 10.2, 10.9, 13.45, 15.35, 16.4, 17.5], 9: [2.25] },
  hi: { 1: [3.6], 2: [0.3, 1.65, 3.8, 5.2], 3: [0.3, 1.35, 4], 4: [0.3, 1.4], 5: [0.6, 1.25], 6: [0.3], 7: [0.3, 1.4, 4.4], 8: [2.3, 3.45, 4.15, 5.2, 7.5, 8.65, 9.7, 10.6, 12.45, 14.6, 15.5, 16], 9: [2.1] },
  mr: { 1: [4.4], 2: [0.3, 1.35, 3.75, 5.25], 3: [0.2, 1.5, 3.2], 4: [0.25, 1.45], 5: [0.5, 1.1], 6: [0.3], 7: [0.2, 1.4, 3.2], 8: [2.4, 3.6, 4.8, 5.85, 8.85, 10.1, 11.3, 12.4, 13.95, 16.7, 17.95, 18.5], 9: [2.15] },
  or: { 1: [5.85], 2: [0.3, 1.6, 4.1, 5.6], 3: [0.3, 1.4, 4.15], 4: [0.3, 1.8], 5: [0.75, 1.5], 6: [0.4], 7: [0.3, 1.4, 2.75], 8: [2.6, 4, 5.35, 6.65, 8.05, 9.15, 10.55, 11.5, 13.55, 16.5, 17.65, 18.2], 9: [1.95] },
};

const STEPS = [
  { say: { hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: तितली रानी।', en: 'Hello kids! Let\'s say a Hindi poem: Titli rani — the butterfly queen!' } },
  ...Object.values(LINE).map((line) => ({ say: lineSay(line) })),
  {
    together: true,
    say: {
      hi: 'अब सब मिलकर बोलो! तितली रानी, तितली रानी, बड़ी सयानी, बड़ी सयानी। रंग-बिरंगे पंख तुम्हारे, लगते सबको प्यारे-प्यारे। फूल-फूल पर तुम मँडराती, मीठा-मीठा रस पी जाती।',
      en: 'Now let\'s say it all together! Titli rani, titli rani, badi sayaani, badi sayaani. Rang birange pankh tumhaare, lagte sabko pyaare pyaare. Phool phool par tum mandraati, meetha meetha ras pee jaati.',
    },
  },
  { say: { hi: 'शाबाश बच्चो! टाटा, तितली रानी!', en: 'Well done, kids! Bye-bye, butterfly queen!' } },
];

const written = { title: TITLE, ...LINE, bye: BYE };
for (const [key, l] of Object.entries(written)) if (l.shown.replaceAll('*', '') !== l.hi) throw new Error(`the written line "${key}" is not the line that is said`);

const stage = {
  id: STAGE,
  _comment:
    'The page the poem "तितली रानी" is played on: one soft spring green all round, overhead and underfoot, and nothing in it. The stand, the pale round behind it, the three flowers, the girl and the Butterfly Queen are the lesson\'s own (app/src/builders/titlinatak.js). ' +
    'WRITTEN BY tools/build/kavitatitli.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.28, _comment: 'Low: a bright sky washes the colours of her wings out.' },
  sun: { position: '-3.5 7.5 6', color: '#fff4e2', intensity: 1.05, _comment: 'In front of the stand, above and to the left: every face is in the light.' },
  light: { sky: '#fffdf6', ground: '#e8dcc0', intensity: 0.42 },
  shadows: true,
  shadow: { extent: 4, mapSize: 2048, centre: '0 0 -2.3', contact: 0.3, contactLift: 0.012 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [{ build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#5a8a6a', strength: 0 } }],
};

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const play = {
  id: 'titliPlay', build: 'titlinatak', contact: false,
  params: { lines: JSON.stringify(Object.fromEntries(Object.entries(written).map(([key, l]) => [key, [l.shown, l.ink]]))), times: JSON.stringify(TIMES), glow: GLOW },
  position: '0 0 0',
};
for (const s of STEPS) step(s.say, rhymeLength(s.say.hi, s.together ? 3500 : 2500), { show: [play.id] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Hindi poem "तितली रानी" as a little play on a plain spring-green page: one low stand close to the child, three toy flowers with faces, a girl, and the Butterfly Queen with her crown and stained-glass wings (app/src/builders/titlinatak.js). ' +
    'She peeps from behind a flower; flutters in and curtsies; loops and lands on the girl\'s finger; opens her wings, colour after colour; everyone loves them; she goes from flower to flower; she sips nectar from all three; the whole poem again; then she and three friends fly round the girl, and away. ' +
    'The line being said is written over them in Hindi with its key word in colour. Said in Hindi in every language, with the meaning in English, Marathi and Odia. ' +
    'Words, timing and layout come from tools/build/kavitatitli.js: change them there.',
  objects: [play],
  steps,
};

for (const [i, s] of steps.entries()) {
  const before = old?.steps?.[i];
  if (before && (JSON.stringify(before.script) !== JSON.stringify(s.script) || before.audio !== s.audio || s.duration < before.duration)) throw new Error(`step ${i + 1} would change what is said, or be shorter`);
}
await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
