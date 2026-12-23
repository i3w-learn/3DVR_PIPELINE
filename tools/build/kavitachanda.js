#!/usr/bin/env node
/**
 * Lay out the Hindi poem "चंदा मामा दूर के" as a little play, and write its place.
 *
 *   node tools/build/kavitachanda.js
 *     writes app/stages/chandniangan.json and app/lessons/hin-nur-kavita-chanda.json
 *
 * The poem, half a line a step (tools/lib/rhyme.js): a greeting, its ten
 * half-lines, the whole poem together, and good night. Said in Hindi in every
 * language; the English, Marathi and Odia clips add the meaning.
 *
 * ## One plain night page, one stand, and Uncle Moon
 *
 * The page is one deep soft blue (`studio`) with a dozen small stars. In front
 * of the child stands one low warm stand with little Munna on it, and over it
 * floats Uncle Moon, big and round, with a grandfather's face and two mitten
 * hands. All of it is drawn and acted by `chandamama`
 * (app/src/builders/chandamama.js), so the lesson has one object. Each line is
 * done as it is said:
 *
 *   चंदा मामा दूर के,        Munna points up; stars light all the way to the Moon     चंदा मामा
 *   पुए पकाएँ बूर के।         three puas flip in the pan; sugar sparkles down          पुए
 *   आप खाएँ थाली में,         a BIG plate, and he eats, his cheeks full                थाली
 *   मुन्ने को दें प्याली में।     his hand comes down with a LITTLE cup for Munna          प्याली
 *   प्याली गई टूट,           it slips and breaks in four clean pieces                 टूट
 *   मुन्ना गया रूठ।           arms folded, cheeks round, lip out; the Moon is sorry    रूठ
 *   लाएँगे नई प्यालियाँ,      two friends bring three new cups                         नई प्यालियाँ
 *   बजा-बजा के तालियाँ,      they clap on the beat; stars pop                         तालियाँ
 *   मुन्ने को मनाएँगे,         a tickle, a cup, a funny face, a pat: he laughs          मनाएँगे
 *   हम दूध-मलाई खाएँगे।      milk and cream for all                                   दूध-मलाई
 *
 * (Until December 2026 this was a real-looking village courtyard: the Moon was
 * small and had no hands, and Munna a few dozen pixels tall.)
 *
 * What is said and its recordings are the lesson's own and are not changed
 * here. No step is shorter than it was. Steps 7, 8 and 10 are much longer than
 * their clips (about 5 seconds of voice, no music): the quiet is filled with
 * gentle acting. The words written over Munna are the lesson's own Hindi,
 * checked below letter for letter.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { rhymeLength } from '../lib/rhyme.js';
import { ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'hin-nur-kavita-chanda';
const STAGE = 'chandniangan';

/** The page: a deep soft night blue. */
const PAGE = '#25348c';

/** The poem, half a line a step: what is said; how it is written (two rows, the key word between stars); how the English voice says it, and what it means. */
const LINE = {
  door: { hi: 'चंदा मामा दूर के,', shown: '*चंदा मामा*|दूर के,', roman: 'Chanda mama door ke', means: 'Uncle Moon, so far away,' },
  pue: { hi: 'पुए पकाएँ बूर के।', shown: '*पुए* पकाएँ|बूर के।', roman: 'Pue pakaayen boor ke', means: 'makes sweet puas with sugar.' },
  aap: { hi: 'आप खाएँ थाली में,', shown: 'आप खाएँ|*थाली* में,', roman: 'Aap khaayen thaali mein', means: 'he eats them from a big plate,' },
  den: { hi: 'मुन्ने को दें प्याली में।', shown: 'मुन्ने को दें|*प्याली* में।', roman: 'Munne ko den pyaali mein', means: 'and gives Munna some in a little cup.' },
  toot: { hi: 'प्याली गई टूट,', shown: 'प्याली गई|*टूट*,', roman: 'Pyaali gayi toot', means: 'the little cup broke,' },
  rooth: { hi: 'मुन्ना गया रूठ।', shown: 'मुन्ना गया|*रूठ*।', roman: 'Munna gaya rooth', means: 'and Munna got upset.' },
  naye: { hi: 'लाएँगे नई प्यालियाँ,', shown: 'लाएँगे *नई|प्यालियाँ*,', roman: 'Laayenge nayi pyaaliyaan', means: 'we will bring new cups,' },
  taali: { hi: 'बजा-बजा के तालियाँ,', shown: 'बजा-बजा के|*तालियाँ*,', roman: 'Baja baja ke taaliyaan', means: 'clapping our hands,' },
  manaye: { hi: 'मुन्ने को मनाएँगे,', shown: 'मुन्ने को|*मनाएँगे*,', roman: 'Munne ko manaayenge', means: 'we will cheer Munna up,' },
  doodh: { hi: 'हम दूध-मलाई खाएँगे।', shown: 'हम *दूध-मलाई*|खाएँगे।', roman: 'Hum doodh malaai khaayenge', means: 'and we will eat milk and cream!' },
};
const TITLE = { hi: 'चंदा मामा दूर के', shown: '*चंदा मामा*|दूर के' };
const BYE = { hi: 'शुभ रात्रि, चंदा मामा!', shown: '*शुभ रात्रि*,|चंदा मामा!' };
const lineSay = (l) => ({ hi: l.hi, en: `${l.roman} — ${l.means}` });

/**
 * When the words are said, in seconds from the start of each step, read off
 * the four recordings (where each burst of sound starts in the clip; the lines
 * of step 12 were found in it by matching them with the clips of steps 2 to
 * 11). A step's list, in order:
 *
 *    1  "Chanda mama"
 *    2  the line; its meaning (in Hindi, which has none, a moment in the quiet after)
 *    3  "pakaayen" less a breath (pue is said first), "pakaayen", "boor"; the meaning
 *    4  "khaayen"; the meaning
 *    5  "pyaali"      6  "toot"      7  "rooth"      8  "nayi"
 *    9  each beat of the words: ba-ja, ba-ja, taa-li-yaan, and of the meaning
 *   10  "manaayenge"
 *   11  "doodh", "malaai"
 *   12  where each of the ten lines begins
 *   13  "good night"
 *
 * `again`: for the ten lines of step 12, the same words counted from the start of their line.
 */
const TIMES = {
  en: {
    1: [3.08], 2: [0.44, 2.16], 3: [0.44, 0.92, 1.44, 2.56], 4: [0.95, 2.6], 5: [1.6], 6: [1.18], 7: [1.12], 8: [1.05],
    9: [0.42, 0.84, 1.32, 1.72, 2.34, 2.78, 3.26], 10: [1.05], 11: [1.16, 1.6], 12: [2.36, 4.28, 8.16, 9.96, 11.72, 13.2, 14.88, 19.2, 20.96, 23.0], 13: [1.76],
    again: [[0, 1.4], [0, 0.45, 1.84, 9], [0.5, 9], [0.75], [0.72], [0.62], [0.6], [0.02, 0.42, 0.92, 1.3], [0.5], [0.55, 0.95]],
  },
  hi: {
    1: [3.56], 2: [0.28, 3.3], 3: [0.28, 0.6, 1.24, 2.7], 4: [0.52, 2.9], 5: [1.24], 6: [0.86], 7: [0.86], 8: [0.75],
    9: [0.3, 0.66, 1.04, 1.42], 10: [0.76], 11: [0.55, 0.85], 12: [1.88, 3.48, 4.84, 6.48, 8.68, 10.08, 11.0, 13.52, 15.88, 18.36], 13: [1.72],
    again: [[0, 1.2], [0, 0.3, 0.84, 9], [0.28, 9], [0.7], [0.56], [0.42], [0.55], [0.02, 0.38, 0.8, 1.32], [0.45], [0.4, 0.65]],
  },
  mr: {
    1: [4.52], 2: [0.32, 2.56], 3: [0.32, 0.8, 1.36, 2.48], 4: [0.7, 2.24], 5: [1.1], 6: [0.78], 7: [0.95], 8: [0.9],
    9: [0.24, 0.62, 1.12, 1.52, 2.3, 3.04, 3.42], 10: [0.75], 11: [1.16, 1.5], 12: [2.08, 4.2, 6.28, 7.96, 9.88, 11.28, 12.8, 14.52, 16.28, 17.84], 13: [1.6],
    again: [[0, 1.4], [0, 0.45, 0.95, 9], [0.4, 9], [0.8], [0.68], [0.68], [0.55], [0.02, 0.4, 0.9, 1.25], [0.5], [0.4, 0.65]],
  },
  or: {
    1: [5.48], 2: [0.32, 2.0], 3: [0.32, 0.8, 1.28, 1.96], 4: [0.6, 1.68], 5: [1.04], 6: [1.12], 7: [1.12], 8: [0.95],
    9: [0.34, 0.74, 1.28, 1.64, 2.5, 3.1, 4.18, 4.9, 5.94, 6.66, 7.5, 8.2], 10: [0.84], 11: [1.04, 1.4], 12: [2.12, 3.68, 5.64, 8.96, 11.8, 13.56, 15.2, 17.52, 19.36, 21.32], 13: [1.84],
    again: [[0, 1.3], [0, 0.4, 0.92, 9], [0.8, 9], [1.05], [0.95], [0.8], [0.62], [0.02, 0.42, 0.88, 1.3], [0.55], [0.55, 0.9]],
  },
};

const STEPS = [
  { say: { hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: चंदा मामा दूर के।', en: 'Hello kids! Let\'s say a Hindi poem: Chanda mama door ke — Uncle Moon, far away.' } },
  ...Object.values(LINE).map((line) => ({ say: lineSay(line) })),
  {
    together: true,
    say: {
      hi: 'अब सब मिलकर बोलो! चंदा मामा दूर के, पुए पकाएँ बूर के। आप खाएँ थाली में, मुन्ने को दें प्याली में। प्याली गई टूट, मुन्ना गया रूठ। लाएँगे नई प्यालियाँ, बजा-बजा के तालियाँ, मुन्ने को मनाएँगे, हम दूध-मलाई खाएँगे।',
      en: 'Now let\'s say it all together! Chanda mama door ke, pue pakaayen boor ke. Aap khaayen thaali mein, munne ko den pyaali mein. Pyaali gayi toot, Munna gaya rooth. Laayenge nayi pyaaliyaan, baja baja ke taaliyaan, munne ko manaayenge, hum doodh malaai khaayenge.',
    },
  },
  { say: { hi: 'शाबाश बच्चो! शुभ रात्रि, चंदा मामा!', en: 'Well done, kids! Good night, Uncle Moon!' } },
];

const written = { title: TITLE, ...LINE, ratri: BYE };
for (const [key, l] of Object.entries(written)) if (l.shown.replaceAll('*', '').replace('|', ' ') !== l.hi) throw new Error(`the written line "${key}" is not the line that is said`);

const stage = {
  id: STAGE,
  _comment:
    'The page the poem "चंदा मामा दूर के" is played on: one deep soft night blue all round, overhead and underfoot, and nothing in it. The stand, the stars, Uncle Moon, Munna and his friends are the lesson\'s own (app/src/builders/chandamama.js). ' +
    'WRITTEN BY tools/build/kavitachanda.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.3, _comment: 'Low: it is kept for a little shine on the cups and the plate.' },
  sun: { position: '-2.5 6 7', color: '#fff0dc', intensity: 1.15, _comment: 'Soft and warm, from in front and above, a little to the left: a dark page, but every face is in the light.' },
  light: { sky: '#eef0ff', ground: '#b7a6c8', intensity: 0.55 },
  shadows: true,
  shadow: { extent: 4, mapSize: 2048, centre: '0 0.6 -2.3', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [{ build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#0c1440', strength: 0, floor: 0.1 } }],
};

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const play = { id: 'chandaPlay', build: 'chandamama', contact: false, params: {}, position: '0 0 0' };
for (const s of STEPS) step(s.say, rhymeLength(s.say.hi, s.together ? 4000 : 2000), { show: [play.id] });
play.params = {
  lines: JSON.stringify(Object.fromEntries(Object.entries(written).map(([key, l]) => [key, l.shown]))),
  times: JSON.stringify(TIMES),
  lengths: JSON.stringify(steps.map((s) => s.duration / 1000)),
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Hindi poem "चंदा मामा दूर के" as a little play on a plain night-blue page: one low warm stand close to the child, little Munna in his kurta, two friends, and Uncle Moon, big and round, with a grandfather\'s face and two mitten hands (app/src/builders/chandamama.js). ' +
    'The Moon rises; Munna points up at him; three puas flip in a pan and sugar falls; the Moon eats from a big plate; Munna is given a little cup; it breaks; Munna sulks; friends bring new cups, clap, and cheer him up; milk and cream for all; the whole poem again; good night, with a nightcap. ' +
    'The line being said is written over Munna in Hindi with its key word in colour. Said in Hindi in every language, with the meaning in English, Marathi and Odia. ' +
    'Words, timing and layout come from tools/build/kavitachanda.js: change them there.',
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
