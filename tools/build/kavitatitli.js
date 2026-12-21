#!/usr/bin/env node
/**
 * Lay out the Hindi poem "तितली रानी" in a valley of flowers in the hills,
 * and write its place.
 *
 *   node tools/build/kavitatitli.js
 *     writes app/stages/phoolghati.json and app/lessons/hin-nur-kavita-titli.json
 *
 * The rhyme pattern (tools/lib/rhyme.js), as in kavitahathi.js: greeting,
 * one line of the poem a step, the key word in solid letters (in English:
 * the 3D letters have no Hindi vowel signs), the line on a caption card, the
 * word in Hindi on a small card; then the whole poem together. Said in Hindi
 * in every language; the English, Marathi and Odia clips add the meaning.
 *
 * The words are the short folk version most often printed for small
 * children; books differ a little.
 *
 * The place (app/stages/phoolghati.json): a valley of flowers high in the
 * hills. A stony path of brown earth and fallen leaves runs past beds of
 * marigolds and daisies; in front of the child, a hibiscus bush, a tall
 * sunflower and a clump of marigolds; stones, a wooden fence and a bench;
 * brown hills and snow mountains all round. No lawn. A girl stands on the
 * path, watching the butterfly.
 *
 * What happens: Titli Rani (realbutterfly2) flutters in over the flowers and
 * circles in front of the child (BUTTERFLY); the girl reaches out for her and
 * she slips away up out of reach, the clever thing (CLEVER); she settles on
 * the marigold right in front and slowly opens and shuts her bright wings
 * (WINGS); the girl claps (PRETTY); she flies from flower to flower, hibiscus,
 * sunflower, marigold (FLOWER); and settles on the sunflower to sip its sweet
 * nectar (NECTAR).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { caption, hindiCard, keyWord, rhymeLength } from '../lib/rhyme.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'hin-nur-kavita-titli';
const STAGE = 'phoolghati';

const LINE = {
  one: { hi: 'तितली रानी, तितली रानी,', roman: 'Titli rani, titli rani,', means: 'Butterfly queen, butterfly queen,' },
  two: { hi: 'बड़ी सयानी, बड़ी सयानी।', roman: 'Badi sayaani, badi sayaani.', means: 'you are so clever, so clever.' },
  three: { hi: 'रंग-बिरंगे पंख तुम्हारे,', roman: 'Rang birange pankh tumhaare,', means: 'your wings are full of colours,' },
  four: { hi: 'लगते सबको प्यारे-प्यारे।', roman: 'Lagte sabko pyaare pyaare.', means: 'and everyone thinks they are lovely.' },
  five: { hi: 'फूल-फूल पर तुम मँडराती,', roman: 'Phool phool par tum mandraati,', means: 'you flutter from flower to flower,' },
  six: { hi: 'मीठा-मीठा रस पी जाती।', roman: 'Meetha meetha ras pee jaati.', means: 'and drink their sweet, sweet nectar.' },
};
const lineSay = (l) => ({ hi: l.hi, en: `${l.roman.replace(/[,.]$/, '')} — ${l.means}` });

/** The three flowers in front, and where the butterfly sits on each (its feet). */
const HIBISCUS = { x: -1.3, z: -2.6, top: [-1.25, 1.02, -2.55] };
const SUNFLOWER = { x: 1.2, z: -2.9, top: [1.16, 1.3, -2.68] };
const MARIGOLD = { x: 0.05, z: -2.1, top: [0.05, 0.79, -2.05] };
/** Where she shows her wings: close in front of the child, a little under their eyes. */
const WINGS_SHOW = [0.1, 1.0, -1.35];
/** The girl on the path, to the right. */
const GIRL = { x: 2.05, z: -2.35, facing: -110 };  // (a little in from the right: at x 2.3 her arm was cut off by the edge of the teacher's screen)
/** The words: high in the middle, over the flowers. */
const ROW = { x: 0, word: { y: 2.7, z: -4 }, caption: { y: 2.2, z: -3.9 }, hindi: { y: 1.84, z: -3.85 } };

/* ------------------------------------------------------ the butterfly -- */

const FLY = { model: 'realbutterfly2', size: 3.2 };
/**
 * Titli Rani doing one step's part. `path`: [t, [x, y, z], more]; `play`: [t, move].
 * `flap` is her wings going; `slow` is them opening and shutting slowly while she sits.
 */
function titli(key, points, play = [[0, 'flap']], more = {}) {
  return {
    id: `titli${key}`, model: FLY.model, contact: false,
    position: at(...points[0][1]), scale: `${FLY.size} ${FLY.size} ${FLY.size}`,
    perform: {
      moves: { flap: { clip: 'metarig|2', speed: 1.4 }, slow: { clip: 'metarig|2', speed: 0.4 } },
      play: play.map(([t, move, fade]) => ({ t, move, fade: fade ?? 0.3 })),
      path: points.map(([t, p, m]) => ({ t, at: p, ...(m ?? {}) })),
      bob: { high: 0.03, every: 0.5 },
      ...more,
    },
  };
}
/** A loop of fluttering about a point, starting and ending there: for a step held longer than its part. */
const circle = (cx, cy, cz, r, t0, n = 6, every = 0.9) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (i / n) * Math.PI * 2;
  return [t0 + i * every, [cx + r * Math.sin(a), cy + 0.12 * Math.sin(a * 2), cz + r * 0.6 * (1 - Math.cos(a))]];
});
const sitOn = (p, t, yaw) => [t, p, { stop: true, yaw }];

const STEPS = [
  {
    key: 'Hello', title: true, act: 'hello', look: [0, -2.6],
    say: { hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: तितली रानी।', en: 'Hello kids! Let\'s say a Hindi poem: Titli rani — the butterfly queen!' },
    titli: titli('Hello', [[0, [-3, 1.6, -4.5]], [2, [-1.6, 1.4, -3.2]], [3.6, [-0.4, 1.25, -2.6]], ...circle(-0.4, 1.25, -2.6, 0.6, 4.6, 6, 1.0)], [[0, 'flap']], { loop: [4.6, 10.6] }),
  },
  {
    key: 'Butterfly', word: 'BUTTERFLY', hindi: 'तितली', ink: '#ff9f43', side: '#b3591a', line: LINE.one, act: 'look', look: [0, -1.6],
    // She comes right up to the child and circles in front of their face.
    // (Low, at the height of the child's chest: at eye height she flew across the cards.)
    titli: titli('Butterfly', [[0, [-0.4, 1.25, -2.6]], [2, [0, 0.92, -1.5]], ...circle(0, 0.92, -1.5, 0.35, 3, 6, 0.8)], [[0, 'flap']], { loop: [3, 7.8] }),
  },
  {
    key: 'Clever', word: 'CLEVER', hindi: 'सयानी', ink: '#7bd88f', side: '#2f7a45', line: LINE.two, act: 'reach', look: [1.2, -2.3],
    // She flies to the girl, who reaches for her; she slips up and away, out of reach.
    // (Up over the girl's head, to the right of the words, not in front of them.)
    titli: titli('Clever', [[0, [0, 0.92, -1.5]], [2, [1.2, 1.05, -2.3]], [2.8, [1.25, 1.0, -2.35]], [3.3, [1.3, 1.6, -2.5]], [4.3, [1.6, 1.95, -2.7]], ...circle(1.6, 1.95, -2.7, 0.3, 5.3, 6, 0.8)], [[0, 'flap']], { loop: [5.3, 10.1] }),
  },
  {
    key: 'Wings', word: 'WINGS', hindi: 'पंख', ink: '#ff6fb5', side: '#a3245f', line: LINE.three, act: 'look', look: [MARIGOLD.x, MARIGOLD.z],
    // She comes close and hangs in front of the child, her back to them, slowly opening and shutting her wings so their
    // colours are seen whole; then she settles on the marigold. (Sitting on the marigold for the whole step she was a
    // small orange thing on an orange flower, edge on: the wings the line is about could not be seen.)
    titli: titli('Wings', [
      [0, [1.6, 1.95, -2.7]], [1.8, WINGS_SHOW, { stop: true, yaw: 0, pitch: 50 }], [5.3, WINGS_SHOW, { stop: true, yaw: 0, pitch: 50 }],
      [6.5, MARIGOLD.top, { stop: true, yaw: 125 }], sitOn(MARIGOLD.top, 12, 125),
    ], [[0, 'flap'], [1.8, 'slow', 0.4], [5.3, 'flap', 0.2], [6.5, 'slow', 0.4]], { bob: { high: 0.02, every: 1 } }),
  },
  {
    key: 'Pretty', word: 'PRETTY', hindi: 'प्यारे', ink: '#c48bff', side: '#6b3fa0', line: LINE.four, act: 'clap', look: [MARIGOLD.x, MARIGOLD.z],
    titli: titli('Pretty', [sitOn(MARIGOLD.top, 0, 125), sitOn(MARIGOLD.top, 1.6, 125), [2.6, [0.5, 1.3, -2.2]], [3.6, [1.2, 1.35, -1.9]], ...circle(1.2, 1.35, -1.9, 0.3, 4.6, 6, 0.8)], [[0, 'slow'], [1.6, 'flap', 0.2]], { loop: [4.6, 9.4] }),
  },
  {
    key: 'Flower', word: 'FLOWER', hindi: 'फूल', ink: '#ffd23f', side: '#b88a00', line: LINE.five, act: 'point', look: [HIBISCUS.x, HIBISCUS.z],
    // Hibiscus, sunflower, marigold: a moment over each.
    titli: titli('Flower', [
      [0, [1.2, 1.35, -1.9]], [1.8, [HIBISCUS.top[0], HIBISCUS.top[1] + 0.15, HIBISCUS.top[2]]], [2.6, [HIBISCUS.top[0] + 0.1, HIBISCUS.top[1] + 0.1, HIBISCUS.top[2] + 0.1], { stop: true, yaw: 150 }],
      [4.2, [SUNFLOWER.top[0], SUNFLOWER.top[1] + 0.15, SUNFLOWER.top[2] + 0.1]], [5.0, [SUNFLOWER.top[0] + 0.1, SUNFLOWER.top[1] + 0.1, SUNFLOWER.top[2] + 0.1], { stop: true, yaw: 200 }],
      [6.4, [MARIGOLD.top[0], MARIGOLD.top[1] + 0.15, MARIGOLD.top[2]]], [7.2, [MARIGOLD.top[0], MARIGOLD.top[1] + 0.1, MARIGOLD.top[2]], { stop: true, yaw: 125 }],
      [8.6, [HIBISCUS.top[0], HIBISCUS.top[1] + 0.15, HIBISCUS.top[2]]], [9.4, [HIBISCUS.top[0] + 0.1, HIBISCUS.top[1] + 0.1, HIBISCUS.top[2] + 0.1], { stop: true, yaw: 150 }],
      [10.8, [1.2, 1.35, -1.9]],
    ], [[0, 'flap']], { loop: [0, 10.8] }),
  },
  {
    key: 'Nectar', word: 'NECTAR', hindi: 'रस', ink: '#ffb347', side: '#b8661a', line: LINE.six, act: 'look', look: [SUNFLOWER.x, SUNFLOWER.z],
    // She settles on the sunflower and sips, dipping her head again and again.
    titli: titli('Nectar', [[0, [1.2, 1.35, -1.9]], [1.8, [SUNFLOWER.top[0], SUNFLOWER.top[1] + 0.2, SUNFLOWER.top[2] + 0.1]], [2.6, SUNFLOWER.top, { stop: true, yaw: 200 }],
      ...[0, 1, 2, 3, 4, 5, 6].map((i) => [3.2 + i * 0.7, SUNFLOWER.top, { stop: true, yaw: 200, pitch: i % 2 ? 14 : 0 }]), sitOn(SUNFLOWER.top, 12, 200)],
    [[0, 'flap'], [2.5, 'slow', 0.4]], { bob: { high: 0, every: 1 } }),
  },
  {
    key: 'Together', together: true, act: 'clap', look: [0, -2.6],
    say: {
      hi: 'अब सब मिलकर बोलो! तितली रानी, तितली रानी, बड़ी सयानी, बड़ी सयानी। रंग-बिरंगे पंख तुम्हारे, लगते सबको प्यारे-प्यारे। फूल-फूल पर तुम मँडराती, मीठा-मीठा रस पी जाती।',
      en: 'Now let\'s say it all together! Titli rani, titli rani, badi sayaani, badi sayaani. Rang birange pankh tumhaare, lagte sabko pyaare pyaare. Phool phool par tum mandraati, meetha meetha ras pee jaati.',
    },
    titli: titli('Together', [[0, SUNFLOWER.top], [1.6, [0.6, 1.2, -2.4]], ...circle(0, 1.12, -2.4, 0.7, 2.6, 8, 0.9)], [[0, 'flap']], { loop: [2.6, 9.8] }),
  },
  {
    key: 'Bye', word: 'BYE', hindi: 'टाटा', ink: '#ffd23f', side: '#b88a00', captionText: 'टाटा, तितली रानी!', act: 'wave', look: [-1.35, -2.5],
    say: { hi: 'शाबाश बच्चो! टाटा, तितली रानी!', en: 'Well done, kids! Bye-bye, butterfly queen!' },
    // She does not fly off and leave the valley empty while the voice is still speaking: she goes round over the hibiscus, close by, to the end.
    titli: titli('Bye', [[0, [0, 1.12, -2.4]], [2, [-0.9, 1.35, -2.3]], ...circle(-1.35, 1.45, -2.5, 0.45, 3, 8, 0.9)], [[0, 'flap']], { loop: [3, 10.2] }),
  },
];

/* ----------------------------------------------------------- the place -- */

/** Spots for a bed of one flower: rows `x0..x1` at `z`, every `gap`, a little scatter. */
function bed(x0, x1, z0, z1, gap, size, seed) {
  let k = seed * 7919;
  const random = () => { k = (k * 16807) % 2147483647; return (k - 1) / 2147483646; };
  const spots = [];
  for (let z = z0; z <= z1 + 1e-6; z += gap) for (let x = x0; x <= x1 + 1e-6; x += gap) {
    spots.push(`${(x + (random() - 0.5) * gap * 0.5).toFixed(2)} ${(z + (random() - 0.5) * gap * 0.5).toFixed(2)} ${(size * (0.85 + random() * 0.3)).toFixed(2)} ${Math.round(random() * 360)}`);
  }
  return spots.join(', ');
}

const stage = {
  id: STAGE,
  _comment:
    'A valley of flowers high in the hills (फूलों की घाटी), for the poem "तितली रानी". A stony path of brown earth and fallen leaves; beds of marigolds and daisies on both sides; in front of the child a hibiscus bush, a tall sunflower and a clump of marigolds for the butterfly; ' +
    'stones, a wooden fence and a bench; brown hills, pines and snow mountains all round. No lawn. The sun is high on the child\'s left, so the flowers throw short dark shadows to the right. ' +
    'WRITTEN BY tools/build/kavitatitli.js: change the place there, not here.',
  sky: { hdri: 'beach.jpg', intensity: 0.5, turn: 30 },
  ground: { color: 'dryleaves_color.jpg', normal: 'dryleaves_normal.jpg', rough: 'dryleaves_rough.jpg', ao: 'dryleaves_ao.jpg', repeat: 30 },
  sun: { position: '-9 12 4', color: '#fff4e0', intensity: 2.5, _comment: 'High on the child\'s left: short dark shadows to the right.' },
  light: { sky: '#e4ecf4', ground: '#8a7050', intensity: 0.26 },
  fog: { color: '#dfe6ec', near: 70, far: 320 },  // thin haze: thicker, it washed the brown hills out to grey paper
  shadows: true,
  shadow: { extent: 10, mapSize: 3072, centre: '0 0 -2.6', contactLift: 0.02 },
  start: { position: '0 1.1 0', facing: 0 },
  props: [
    // The three flowers in front.
    { model: 'realhibiscus', position: at(HIBISCUS.x, 0, HIBISCUS.z), scale: '3.2 3.2 3.2', contact: false },
    { model: 'realsunflower', position: at(SUNFLOWER.x, 0, SUNFLOWER.z), rotation: '0 200 0', contact: false },
    { model: 'realgenda', position: at(MARIGOLD.x, 0, MARIGOLD.z), scale: '2 2 2', contact: false },
    // The beds round about.
    { build: 'planted', position: '0 0 0', contact: false, castShadow: false, params: { model: 'realmarigold', spots: `${bed(-6, -2.7, -7.4, -3.6, 1.05, 2, 1)}, ${bed(2.9, 6.5, -7.4, -4, 1.05, 2, 2)}` } },
    { build: 'planted', position: '0 0 0', contact: false, castShadow: false, params: { model: 'realdaisies', spots: `${bed(-5.5, -2.5, -2.7, 1.5, 0.7, 2, 3)}, ${bed(3.2, 6, -3, 1.5, 0.7, 2, 4)}` } },
    // A wide bed of purple flowers straight ahead, behind the three big ones: the middle of the view was bare ground.
    { build: 'planted', position: '0 0 0', contact: false, castShadow: false, params: { model: 'realpurpleflower', spots: bed(-2.1, 2.3, -8.6, -4.6, 0.95, 2.5, 5) } },
    { build: 'planted', position: '0 0 0', contact: false, castShadow: false, params: { model: 'realsunflower', spots: '-3.6 -7.8 0.9 30, -2.4 -8.4 1 80, 3.4 -8.2 0.95 140, 4.8 -7.6 1 10' } },
    { model: 'realfence', position: '-4 0 -9.5', rotation: '0 0 0', contact: false },
    { model: 'realfence', position: '-1.1 0 -9.5', rotation: '0 0 0', contact: false },
    { model: 'realfence', position: '1.8 0 -9.5', rotation: '0 0 0', contact: false },
    { model: 'realfence', position: '4.7 0 -9.5', rotation: '0 0 0', contact: false },
    { model: 'realwoodbench', position: '-3.6 0 2.4', rotation: '0 120 0', contact: false },
    { model: 'realrocks', position: '1.4 0 1.8', scale: '1.6 1.6 1.6', contact: false },
    { model: 'realrocks', position: '-2.3 0 -1.5', rotation: '0 60 0', scale: '1.8 1.8 1.8', contact: false },
    // The hills, pines and the snow mountains.
    { build: 'treeline', position: '0 0 0', contact: false, castShadow: false, params: { model: 'realfirfar', count: 10, inner: 22, outer: 50, arc: 360, facing: 0, height: 9, seed: 17 } },
    { build: 'hills', params: { radius: 90, count: 14, height: 18, width: 40, color: '#7a5f3e', haze: '#b9a98f', seed: 41 }, position: '0 0 0', castShadow: false, contact: false },
    { model: 'realpeak', position: '-30 0 -150', rotation: '0 10 0', castShadow: false, contact: false },
  ],
};

const BUDGET = {
  distinctProps: 14,
  triangles: 210000,
  drawCalls: 140,
  why:
    'A valley of flowers is beds of marigolds, daisies and sunflowers, each drawn once and copied (one draw call a bed), three big flowers in front (the hibiscus is 10,800 triangles), stones, a fence, a bench, pines and a snow peak. ' +
    'The butterfly is 3,900 triangles; only one is shown a step, but the checker adds all nine at once; the girl is one real child. Measured in the browser (19 December 2026), shadows included, the busiest step draws about 144,000 triangles.',
};

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const objects = [];
const ids = (things) => things.map((thing) => thing.id);

const girl = {
  id: 'girlInValley', build: 'kavitakid', contact: false,
  params: { acts: STEPS.map((s) => s.act).join(' '), looks: STEPS.map((s) => s.look.join(' ')).join('; '), facing: GIRL.facing, top: '#ffd23f', bottom: '#2f8f6a', seed: 5 },
  position: at(GIRL.x, 0, GIRL.z),
};
objects.push(girl);

const title = [
  ...keyWord(font, 'wordTitle', 'BUTTERFLY', '#ff9f43', { x: ROW.x, y: ROW.word.y, z: ROW.word.z, side: '#b3591a', widest: 3.2 }),
  caption('captionTitle', 'तितली रानी', ROW.x, ROW.caption.y, ROW.caption.z, 0.3),
  hindiCard('hindiTitle', 'तितली', ROW.x, ROW.hindi.y, ROW.hindi.z),
];
objects.push(...title);

const verse = [[LINE.one, LINE.two], [LINE.three, LINE.four], [LINE.five, LINE.six]].map(([a, b], i) =>
  caption(`captionVerse${i + 1}`, `${a.hi} ${b.hi}`, ROW.x, 2.7 - i * 0.36, -3.9, 0.24));
objects.push(...verse);

for (const s of STEPS) {
  const shown = [girl, s.titli];
  objects.push(s.titli);
  if (s.title) shown.push(...title);
  if (s.together) shown.push(...verse);
  if (s.word) {
    const named = [
      ...keyWord(font, `word${s.key}`, s.word, s.ink, { x: ROW.x, y: ROW.word.y, z: ROW.word.z, side: s.side, widest: 3.2 }),
      caption(`caption${s.key}`, s.captionText ?? s.line.hi, ROW.x, ROW.caption.y, ROW.caption.z),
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
    'The Hindi poem "तितली रानी", a line a step, in a valley of flowers in the hills. Titli Rani circles in front of the child (BUTTERFLY), slips out of the girl\'s reach (CLEVER), sits on the marigold opening and shutting her wings (WINGS), ' +
    'flies to the clapping girl (PRETTY), visits hibiscus, sunflower and marigold in turn (FLOWER), and sips nectar on the sunflower (NECTAR); together; bye. ' +
    'Key words are in English in the solid letters (the 3D letters have no Hindi vowel signs), in Hindi on the cards. Said in Hindi in every language, with the meaning in English, Marathi and Odia. ' +
    'Words and layout come from tools/build/kavitatitli.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps; app/stages/${STAGE}.json`);
