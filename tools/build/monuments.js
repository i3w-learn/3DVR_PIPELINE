#!/usr/bin/env node
/**
 * Lay out "Monuments of India" (UKG GK) as a little visit on a plain page.
 *
 *   node tools/build/monuments.js     writes app/stages/smarakyatra.json and
 *                                     app/lessons/gk-ukg-monuments.json
 *
 * It was five far-off places, each with trees, shops, lamps and strollers: the
 * monument was one thing among many, and nothing that the voice said was seen
 * to happen. Now there is one soft blue page, one low round stand, and one
 * monument on it at a time, big and close, built by hand
 * (app/src/builders/smarak-models.js). A child in a sun hat visits each
 * (app/src/builders/smarakplay.js):
 *
 *   1  waves; five small monuments rise in a row; MONUMENTS; sets off past them
 *   2  TAJ MAHAL, Agra: a light runs over the white marble; visitors come and point
 *   3  QUTUB MINAR, Delhi: tiny at its foot; light climbs it in three lifts
 *   4  INDIA GATE, Delhi: goes in under the arch; lays a wreath; salutes
 *   5  CHARMINAR, Hyderabad: a big 4; the minarets hop and are numbered 1 to 4
 *   6  GATEWAY OF INDIA, Mumbai: the sea comes; two boats sail past
 *   7  all five shine; a wrapper goes in the bin; a crayon goes back in the bag
 *
 * WHEN each word is said is in TIMES below, for each language, read off the
 * clips. The clips are the lesson's old ones, and no step is shorter.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, STAGES_DIR, lessonFile } from '../lib/paths.js';
import { lessonText } from '../lib/score.js';

const LESSON = 'gk-ukg-monuments';
const STAGE = 'smarakyatra';
/** The page: a soft blue that white marble, red sandstone and yellow stone all stand clear of; and the paler round behind. */
const PAGE = '#8cc6e8', LIGHT = '#b9dff3', INK = '#1d3f86';

/**
 * The moments each step's acts go by, in seconds from its start:
 *   1 [beautiful old buildings, monuments, let us go]
 *   2 [Taj Mahal, Agra, white marble, people]
 *   3 [Qutub Minar, Delhi, very very tall, up, up, up]
 *   4 [India Gate, Delhi, a big arch, it helps us remember, brave soldiers]
 *   5 [Charminar, Hyderabad, means four, one, two, three, four]
 *   6 [Gateway of India, Mumbai, by the sea, boats]
 *   7 [monuments, treasure, keep them clean, never write, bye bye]
 */
const TIMES = {
  en: [[2.4, 4.6, 6.0], [0.8, 2.1, 3.85, 5.15], [1.0, 2.05, 3.3, 4.9, 5.5, 6.25], [1.0, 1.85, 3.1, 4.5, 5.4], [0.8, 2.15, 3.95, 6.35, 6.85, 7.35, 7.75], [0.95, 2.4, 3.9, 5.1], [0.4, 1.6, 2.75, 3.85, 5.3]],
  hi: [[2.5, 5.05, 6.35], [0.55, 1.65, 3.05, 5.75], [0.9, 2.15, 3.5, 5.7, 6.3, 6.9], [0.5, 1.85, 3.4, 5.6, 6.6], [0.6, 1.7, 3.2, 6.7, 7.15, 7.9, 8.35], [0.6, 2.35, 3.9, 5.95], [0.3, 1.1, 2.5, 4.3, 7.2]],
  mr: [[3.0, 5.85, 7.4], [0.6, 1.7, 2.95, 6.0], [0.6, 2.05, 3.6, 7.0, 7.45, 7.85], [0.5, 2.05, 3.5, 5.6, 6.7], [0.5, 1.6, 3.2, 6.9, 7.7, 8.2, 8.55], [0.65, 2.75, 4.1, 6.75], [0.3, 1.3, 3.1, 5.4, 7.2]],
  or: [[3.6, 7.05, 9.2], [0.75, 1.95, 3.4, 5.7], [0.8, 1.9, 3.3, 5.95, 7.35, 8.25], [0.7, 2.25, 4.0, 5.65, 7.1], [0.75, 1.7, 3.1, 7.0, 7.5, 7.95, 8.55], [0.8, 2.25, 3.95, 6.6], [0.3, 1.25, 2.4, 4.4, 6.75]],
};

const STEPS = [
  { rows: ['MONUMENTS'], hindi: 'स्मारक', say: { en: 'Hello kids! India has many beautiful old buildings. We call them monuments. Let us go and see them!', hi: 'नमस्ते बच्चो! भारत में बहुत सी सुंदर पुरानी इमारतें हैं। इन्हें स्मारक कहते हैं। चलो, इन्हें देखने चलें!' } },
  { rows: ['TAJ', 'MAHAL'], city: 'AGRA', hindi: 'ताजमहल', say: { en: 'This is the Taj Mahal, in Agra. It is made of white marble. People come from all over the world to see it.', hi: 'यह ताजमहल है, आगरा में। यह सफ़ेद संगमरमर से बना है। इसे देखने दुनिया भर से लोग आते हैं।' } },
  { rows: ['QUTUB', 'MINAR'], city: 'DELHI', hindi: 'क़ुतुब मीनार', say: { en: 'This is the Qutub Minar, in Delhi. It is a very, very tall tower. Look up, up, up!', hi: 'यह क़ुतुब मीनार है, दिल्ली में। यह बहुत, बहुत ऊँची मीनार है। ऊपर देखो, ऊपर, ऊपर!' } },
  { rows: ['INDIA', 'GATE'], city: 'DELHI', hindi: 'इंडिया गेट', say: { en: 'This is India Gate, in Delhi. It is a big arch. It helps us remember our brave soldiers.', hi: 'यह इंडिया गेट है, दिल्ली में। यह एक बड़ा दरवाज़ा है। यह हमें हमारे बहादुर सैनिकों की याद दिलाता है।' } },
  { rows: ['CHARMINAR'], city: 'HYDERABAD', hindi: 'चारमीनार', say: { en: 'This is the Charminar, in Hyderabad. Char means four. Count its four minarets: one, two, three, four!', hi: 'यह चारमीनार है, हैदराबाद में। चार यानी चार। इसकी चार मीनारें गिनो: एक, दो, तीन, चार!' } },
  { rows: ['GATEWAY', 'OF INDIA'], city: 'MUMBAI', hindi: 'गेटवे ऑफ़ इंडिया', say: { en: 'This is the Gateway of India, in Mumbai. It stands by the sea, and boats sail past it.', hi: 'यह गेटवे ऑफ़ इंडिया है, मुंबई में। यह समुद्र के किनारे खड़ा है, और इसके पास से नावें जाती हैं।' } },
  { rows: ['MONUMENTS'], hindi: 'स्मारक', say: { en: 'Monuments are our treasure. We keep them clean, and we never write on them. Bye bye, kids!', hi: 'स्मारक हमारा ख़ज़ाना हैं। हम इन्हें साफ़ रखते हैं, और इन पर कभी कुछ नहीं लिखते। बाय बाय, बच्चो!' } },
];

const stage = {
  id: STAGE,
  _comment:
    'The page the monuments lesson (gk-ukg-monuments) is played on: one soft blue all round, overhead and underfoot, and nothing in it. The lesson stands a low round stand on it, and one toy monument at a time ' +
    '(app/src/builders/smarakplay.js). Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/monuments.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.32 },
  sun: { position: '-3 6 5', color: '#fff1da', intensity: 1.3, _comment: 'From the front, above and to the left: every arch has a shadow in it and every face is lit.' },
  light: { sky: '#eef6ff', ground: '#e3cfa6', intensity: 0.42 },
  shadows: true,
  shadow: { extent: 4.2, mapSize: 2048, centre: '0.3 0.8 -2.9', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, strength: 0, floor: 0.1 } },
  ],
};

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8').catch(() => 'null'));
const { steps, add: step } = stepsFor(LESSON, await loadTables(), old);
/** The least a step may last, in milliseconds (the lesson file keeps the lengths that were set to the clips). */
const LENGTHS = [13500, 10500, 11000, 12500, 11500, 11500, 10500];
STEPS.forEach((one, i) => step(one.say, LENGTHS[i], { show: ['smarakPlay'] }));

const objects = [{
  id: 'smarakPlay', build: 'smarakplay', contact: false, position: '0 0 0',
  params: {
    times: JSON.stringify(TIMES),
    lengths: JSON.stringify(steps.map((s) => s.duration / 1000)),
    names: JSON.stringify(STEPS.map(({ rows, hindi, city }) => ({ rows, hindi, city }))),
    light: LIGHT, ink: INK,
  },
}];

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Monuments of India as a little visit on a plain blue page (app/stages/smarakyatra.json, app/src/builders/smarakplay.js). A child in a sun hat waves, five small monuments rise in a row, and the child sets off. Then one big toy monument at a time on a low stand: ' +
    'the TAJ MAHAL, AGRA (a light runs over the white marble; four visitors come and point), the QUTUB MINAR, DELHI (light climbs it in three lifts, "up, up, up"), INDIA GATE, DELHI (in under the arch; a marigold wreath and a salute), ' +
    'the CHARMINAR, HYDERABAD (a big 4; its minarets hop and are numbered 1 to 4) and the GATEWAY OF INDIA, MUMBAI (the sea comes in and two boats sail past). ' +
    'Last, all five shine together, the child drops a wrapper in a bin, puts a crayon back in the bag, and waves. ' +
    'Every act goes by the moment its word is said in each language (TIMES). Words, times and the stage all come from tools/build/monuments.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(path.join(STAGES_DIR, `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, lessonText(lesson));
console.log(`app/stages/${STAGE}.json, ${path.relative(ROOT, file)}: ${objects.length} object, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
