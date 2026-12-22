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
 * The place (app/stages/phoolghati.json): a valley of flowers under snow
 * mountains (फूलों की घाटी). The child stands on an earth trail in a meadow
 * thick with real flowers: drifts of white daisies, purple flowers and
 * yellow marsh marigolds all round, and right in front a red hibiscus bush,
 * a tall sunflower and a big orange marigold, the three the butterfly
 * visits. A broad slow stream runs across behind them, with reeds, water
 * lilies and a long plank footbridge on the left; beyond it a row of
 * sunflowers and field after field of flowers in bloom, red, pink, orange,
 * purple and white, to the foot of the hills; more fields far to the left,
 * to the right and behind; three spring oaks, and five snow peaks all round
 * the sky. The ground is meadow gold, not green. Sun low on the left, so every
 * flower throws a dark shadow. A fence and a bench behind the child. A girl
 * stands on the trail, watching the butterfly.
 *
 * Near the child every flower is a real model, stood many times (`planted`,
 * one draw call a kind). The cushion beds of `flowerbed` look like coloured
 * pebbles close up, so they are only used ten metres off and further, where
 * they read as carpets of colour.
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
/** On a flower with her back to the child and her wings tipped up towards them, so their colours are seen whole and not edge on. */
const SHOWN = { stop: true, yaw: 0, pitch: 40 };
/** A little above a flower: where she comes in to it from. A stop, so she turns there and does not swing wide. */
const over = (flower, high) => [flower.top[0], flower.top[1] + high, flower.top[2]];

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
    // Hibiscus, sunflower, marigold: she comes down on each, her wings spread towards the child, and is off to the next.
    titli: titli('Flower', [
      [0, [1.2, 1.35, -1.9]], [1.6, over(HIBISCUS, 0.16)], [2.2, HIBISCUS.top, SHOWN], [3.2, HIBISCUS.top, SHOWN],
      [4.4, over(SUNFLOWER, 0.16)], [5.0, SUNFLOWER.top, SHOWN], [6.0, SUNFLOWER.top, SHOWN],
      [7.2, over(MARIGOLD, 0.16)], [7.8, MARIGOLD.top, SHOWN], [8.8, MARIGOLD.top, SHOWN],
      [10.2, [1.2, 1.35, -1.9], { stop: true }],
    ], [[0, 'flap']], { loop: [0, 10.2] }),
  },
  {
    key: 'Nectar', word: 'NECTAR', hindi: 'रस', ink: '#ffb347', side: '#b8661a', line: LINE.six, act: 'look', look: [SUNFLOWER.x, SUNFLOWER.z],
    // She settles on the sunflower, wings towards the child, and sips: her head dips into the flower again and again.
    titli: titli('Nectar', [[0, [1.2, 1.35, -1.9]], [1.8, over(SUNFLOWER, 0.2)], [2.6, SUNFLOWER.top, SHOWN],
      ...[0, 1, 2, 3, 4, 5, 6].map((i) => [3.2 + i * 0.7, SUNFLOWER.top, { stop: true, yaw: 0, pitch: i % 2 ? 54 : 38 }]), [12, SUNFLOWER.top, SHOWN]],
    [[0, 'flap'], [2.5, 'slow', 0.4]], { bob: { high: 0, every: 1 } }),
  },
  {
    key: 'Together', together: true, act: 'clap', look: [0, -2.6],
    say: {
      hi: 'अब सब मिलकर बोलो! तितली रानी, तितली रानी, बड़ी सयानी, बड़ी सयानी। रंग-बिरंगे पंख तुम्हारे, लगते सबको प्यारे-प्यारे। फूल-फूल पर तुम मँडराती, मीठा-मीठा रस पी जाती।',
      en: 'Now let\'s say it all together! Titli rani, titli rani, badi sayaani, badi sayaani. Rang birange pankh tumhaare, lagte sabko pyaare pyaare. Phool phool par tum mandraati, meetha meetha ras pee jaati.',
    },
    titli: titli('Together', [[0, SUNFLOWER.top, SHOWN], [1.6, [0.6, 1.2, -2.4]], ...circle(0, 1.12, -2.4, 0.7, 2.6, 8, 0.9)], [[0, 'flap']], { loop: [2.6, 9.8] }),
  },
  {
    key: 'Bye', word: 'BYE', hindi: 'टाटा', ink: '#ffd23f', side: '#b88a00', captionText: 'टाटा, तितली रानी!', act: 'wave', look: [-1.35, -2.5],
    say: { hi: 'शाबाश बच्चो! टाटा, तितली रानी!', en: 'Well done, kids! Bye-bye, butterfly queen!' },
    // She does not fly off and leave the valley empty while the voice is still speaking: she goes round over the hibiscus, close by, to the end.
    titli: titli('Bye', [[0, [0, 1.12, -2.4]], [2, [-0.9, 1.35, -2.3]], ...circle(-1.35, 1.45, -2.5, 0.45, 3, 8, 0.9)], [[0, 'flap']], { loop: [3, 10.2] }),
  },
];

/* ----------------------------------------------------------- the place -- */

/** A seeded dice, so the valley is the same every time it is written. */
function dice(seed) {
  let k = seed * 7919;
  return () => { k = (k * 16807) % 2147483647; return (k - 1) / 2147483646; };
}

/** Where nothing is planted: the trail the child stands on, the trail to the bridge, the stream, the girl, and the three big flowers. */
// The water is a broad, slow mountain stream, six metres across: as a brook of 2.6 m it was a thin line, and the
// ground on both sides of it a flat green lawn (Manas is tired of green lawn). Now the middle of the view is water.
const STREAM = { z: -9.0, width: 6.4 };
const BANK = { near: STREAM.z + STREAM.width / 2, far: STREAM.z - STREAM.width / 2 };
const TRAIL = { z: 0.25, wide: 1.5 };
const WALK = { x: -4.3, wide: 1.2 };
const bare = (x, z) =>
  Math.abs(z - TRAIL.z) < TRAIL.wide / 2 + 0.1 ||
  (Math.abs(x - WALK.x) < WALK.wide / 2 + 0.1 && z < TRAIL.z) ||
  Math.abs(z - STREAM.z) < STREAM.width / 2 + 0.35 ||
  Math.hypot(x - GIRL.x, z - GIRL.z) < 0.5 ||
  [HIBISCUS, SUNFLOWER, MARIGOLD].some((f) => Math.hypot(x - f.x, z - f.z) < 0.28);

/**
 * A drift of one flower: an oval patch about (`cx`, `cz`), `rx` by `rz` metres, a plant every `gap`, each a little
 * out of line, turned its own way and its own size. Thinner towards the edge, as a patch of wild flowers is.
 */
function drift(cx, cz, rx, rz, gap, size, seed) {
  const random = dice(seed);
  const spots = [];
  for (let z = cz - rz; z <= cz + rz; z += gap) for (let x = cx - rx; x <= cx + rx; x += gap) {
    const px = x + (random() - 0.5) * gap * 0.8, pz = z + (random() - 0.5) * gap * 0.8;
    const k = size * (0.8 + random() * 0.4), turn = Math.round(random() * 360), keep = random();
    const out = Math.hypot((px - cx) / rx, (pz - cz) / rz);
    if (out > 1 || (out > 0.75 && keep < (out - 0.75) * 3) || bare(px, pz)) continue;
    spots.push(`${px.toFixed(2)} ${pz.toFixed(2)} ${k.toFixed(2)} ${turn}`);
  }
  return spots;
}
/** One model stood in many places with one draw (`planted`, app/src/builders/cosyfarm.js). */
const planted = (model, spots, why) => ({ build: 'planted', position: '0 0 0', contact: false, castShadow: false, params: { model, spots: spots.flat().join(', ') }, _comment: why });
const spot = (x, z, size = 1, turn = 0, y = 0) => `${x} ${z} ${size} ${turn}${y ? ` ${y}` : ''}`;

/** A far bed of flowers in bloom: "x z width depth" from its corners, in the bed's own metres (the beds are drawn `big` times life size). */
const FAR = 2;
const bed = (x0, x1, z0, z1, big = FAR) => [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, Math.abs(z1 - z0)].map((n) => (n / big).toFixed(2)).join(' ');
const RED = '#e5383b', YELLOW = '#ffc300', PINK = '#ff6fa8', PURPLE = '#9457d6', WHITE = '#fbf7ee', ORANGE = '#ff8a1f';
const farBeds = (beds, bands, seed) => ({
  build: 'flowerbed', position: '0 0 0', scale: `${FAR} ${FAR} ${FAR}`, contact: false, castShadow: false,
  params: { beds, bands, thick: 14, soil: '#3f4a2a', kerb: '#3f4a2a', leaf: '#3c8a3a', mirror: true, seed },
});
/**
 * A field of flowers beyond the water: one wide bed, a block of each colour side by side, drawn `big` times life
 * size, so each mound of it is a flowering bush knee high or more and the field is a bank of colour with some
 * height to it. (Beds of life-size flowers 1.8 m deep, seen from 13 m off at a child's eye height, were thin flat
 * stripes on a lawn.) Three of them, one behind the other and out of step, fill the valley floor to the hills.
 */
const field = (big, [x0, x1, z0, z1], bands, seed, thick = 0) => ({
  // Sunk by the depth of its bed of earth: at this size the bed and its kerb were a dark wall half a metre high round every field.
  build: 'flowerbed', position: `0 ${(-0.1 * big).toFixed(2)} 0`, scale: `${big} ${big} ${big}`, contact: false, castShadow: false,
  // `thick` is the single flowers standing over the mounds: none on the far fields, where at this size each would be a big flat petal in the air.
  // `leaf` is the colour of the one mound in four that is not in bloom: a pale blossom here, not green, or with so few mounds a field came out half green bushes.
  params: { beds: [bed(x0, x1, z0, z1, big)], bands, thick, soil: '#6b6a2c', kerb: '#6b6a2c', leaf: '#ffd9e6', mirror: false, seed },
});

const EARTH = 'earth';
const stage = {
  id: STAGE,
  _comment:
    'A valley of flowers under snow mountains (फूलों की घाटी), for the poem "तितली रानी". The child stands on an earth trail in a meadow thick with real flowers: drifts of daisies, purple flowers and marsh marigolds, ' +
    'and in front a hibiscus bush, a tall sunflower and a big marigold. A broad slow stream with reeds, water lilies and a long plank footbridge runs across behind them; beyond it sunflowers and field after field of flowers in bloom to the foot of the hills, with more fields to the left, the right and behind; spring oaks; five snow peaks round the sky. ' +
    'The ground is a meadow gold with small yellow flowers, not green. Sun low on the left for dark shadows. No lawn and no drawn hills. WRITTEN BY tools/build/kavitatitli.js: change the place there, not here.',
  sky: { hdri: 'beach.jpg', intensity: 0.5, turn: 30 },
  ground: { color: `${EARTH}_color.jpg`, normal: `${EARTH}_normal.jpg`, rough: `${EARTH}_rough.jpg`, ao: `${EARTH}_ao.jpg`, repeat: 34, patches: 0.5, dry: '#ffffff' },
  sun: { position: '-9 8.5 4.5', color: '#fff1d8', intensity: 2.5, _comment: 'On the child\'s left: dark shadows to the right.' },
  light: { sky: '#e4ecf4', ground: '#8a7050', intensity: 0.26 },
  fog: { color: '#dfe6ec', near: 90, far: 420 },
  shadows: true,
  shadow: { extent: 12, mapSize: 3072, centre: '0 0 -3.4', contactLift: 0.02 },
  start: { position: '0 1.1 0', facing: 0 },
  props: [
    // The ground of the valley: a meadow gold with small yellow flowers, as a mustard field or a field of buttercups is, level where the
    // flowers are and rising a little far off. NOT green: dyed meadow green it was one more green lawn, to the left, to the right and behind.
    { build: 'dunes', position: '0 0 0', contact: false, castShadow: false, params: { radius: 120, inner: 48, height: 3, texture: EARTH, repeat: 34, matte: true, tint: '#d9c23a', seed: 8, segments: 48 } },

    // The three flowers in front.
    { model: 'realhibiscus', position: at(HIBISCUS.x, 0, HIBISCUS.z), scale: '3.2 3.2 3.2', contact: false },
    { model: 'realsunflower', position: at(SUNFLOWER.x, 0, SUNFLOWER.z), rotation: '0 200 0', contact: false },
    { model: 'realgenda', position: at(MARIGOLD.x, 0, MARIGOLD.z), scale: '2 2 2', contact: false },

    // The trails.
    { build: 'path', position: at(0, 0, TRAIL.z), rotation: '0 90 0', contact: false, castShadow: false, params: { length: 34, width: TRAIL.wide, kerb: 0, surface: 'earth', repeat: 14, tint: '#b98f68' } },
    { build: 'path', position: at(WALK.x, 0, -6.6), contact: false, castShadow: false, params: { length: 13.6, width: WALK.wide, kerb: 0, surface: 'earth', repeat: 9, tint: '#b98f68' } },

    // Flowers: white daisies round the three big ones, yellow marigolds each side, a purple band behind, sunflowers behind that.
    planted('realdaisies', [drift(0.1, -2.4, 3.0, 1.5, 0.42, 1.45, 1), drift(-1.4, 1.8, 2.2, 0.55, 0.55, 1.4, 2), drift(5.6, -1.2, 1.6, 0.6, 0.55, 1.4, 3), drift(-7.2, -2.3, 2.0, 1.3, 0.62, 1.5, 15), drift(7.6, -3.0, 1.6, 1.4, 0.62, 1.5, 18), drift(6.4, 1.9, 1.8, 0.6, 0.6, 1.4, 16), drift(-6.6, 1.9, 1.6, 0.6, 0.6, 1.4, 17)]),
    planted('realmarigold', [drift(-2.95, -3.0, 0.7, 1.9, 0.8, 1.1, 4), drift(4.1, -3.1, 1.1, 1.6, 0.8, 1.1, 5)]),
    planted('realpurpleflower', [drift(0.3, -4.7, 3.3, 0.8, 0.44, 1.8, 9)]),
    planted('realsunflower', [drift(2.2, BANK.far - 1.0, 6, 0.6, 1.0, 1.3, 12), drift(-8.2, BANK.far - 1.1, 2.6, 0.6, 1.0, 1.3, 13), drift(0.6, 3.5, 8, 0.4, 2.3, 1.0, 14)]),
    { build: 'grassfield', position: '0 0 0', contact: false, castShadow: false, params: { count: 700, inner: 5, outer: 26, height: 0.4, seed: 5, avoid: [...Array.from({ length: 18 }, (_, i) => `${-17 + i * 2} ${TRAIL.z} 1.1`), ...Array.from({ length: 13 }, (_, i) => `${WALK.x} ${-1 - i * 1.6} 0.85`), ...Array.from({ length: 27 }, (_, i) => `${-26 + i * 2} ${STREAM.z} ${STREAM.width / 2 + 0.4}`)] } },

    // The stream, broad and slow, and the long footbridge over it; reeds on both banks, water lilies on it.
    { build: 'waterbody', castShadow: false, contact: false, position: at(0, 0, STREAM.z), params: { shape: 'river', length: 110, width: STREAM.width, color: '#2f7f96', flow: 0.12, mud: '#6a5338', rim: 0.5, trees: 2 } },
    { build: 'plankbridge', position: at(WALK.x, 0, STREAM.z), contact: false, params: { length: STREAM.width + 1.5, width: 1.3, height: 0.3, ramp: 0.5, seed: 3 } },
    planted('realcattail', [
      spot(2.9, BANK.far - 0.15, 0.8, 20), spot(-1.4, BANK.far - 0.2, 0.9, 80), spot(8.4, BANK.far - 0.2, 0.9, 140), spot(-9.2, BANK.far - 0.15, 0.85, 200),
      spot(6.6, BANK.near + 0.1, 0.8, 250), spot(-7.6, BANK.near + 0.15, 0.85, 300), spot(-2.2, BANK.near + 0.1, 0.75, 40), spot(10.4, BANK.near + 0.15, 0.85, 110),
    ]),
    planted('cosyflowerb', [
      spot(0.4, -7.0, 0.24, 30, 0.08), spot(1.5, -8.3, 0.2, 200, 0.08), spot(3.6, -7.4, 0.24, 100, 0.08), spot(-1.9, -7.8, 0.22, 300, 0.08), spot(5.6, -9.2, 0.26, 20, 0.08),
      spot(-0.6, -10.2, 0.26, 150, 0.08), spot(2.6, -10.8, 0.28, 260, 0.08), spot(-7.4, -8.6, 0.24, 70, 0.08), spot(8.2, -7.6, 0.22, 330, 0.08), spot(-9.6, -10.4, 0.28, 10, 0.08),
    ]),
    { model: 'realrocks', position: at(-2.6, 0, BANK.near + 0.35), rotation: '0 40 0', scale: '1.3 1.3 1.3', contact: false, castShadow: false },

    // Fields in bloom beyond the water, one behind the other to the foot of the hills: banks of colour, not lawn.
    field(3.5, [-21, 19, BANK.far - 2.4, BANK.far - 8.4], [RED, WHITE, PURPLE, ORANGE, PINK], 3, 4),
    field(6.5, [-30, 34, BANK.far - 9.6, BANK.far - 19], [PINK, RED, WHITE, PURPLE, ORANGE, PINK], 7),
    field(9, [-44, 40, BANK.far - 20.4, BANK.far - 33], [PURPLE, ORANGE, WHITE, PINK, RED, WHITE, PURPLE], 11),
    // And fields far to the left, far to the right and behind the fence, so the child who looks round sees flowers that way too.
    field(6, [-42, -18, 15, -4.5], [RED, WHITE, PURPLE, PINK], 13),
    field(6, [18, 42, 15, -4.5], [PINK, PURPLE, WHITE, ORANGE], 17),
    field(6, [-26, 30, 14, 27], [WHITE, PINK, RED, PURPLE, ORANGE], 19),
    // Beds away to the left and the right of the child.
    farBeds([bed(-15.5, -10.5, -5.2, -1.2), bed(10.5, 15.5, -5.2, -1.2), bed(-15.5, -10.5, 1.7, 5), bed(10.5, 15.5, 1.7, 5)], [YELLOW, PINK, WHITE, RED, PURPLE, ORANGE], 5),

    // Trees, a fence behind, a bench.
    { model: 'realoak', position: '-12.5 0 -13.6', rotation: '0 30 0', scale: '0.45 0.45 0.45', contact: false, castShadow: false },
    { model: 'realoak', position: '11.5 0 -13.8', rotation: '0 200 0', scale: '0.42 0.42 0.42', contact: false, castShadow: false },
    { model: 'realoak', position: '6.5 0 7.5', rotation: '0 120 0', scale: '0.4 0.4 0.4', contact: false, castShadow: false },
    ...[-7.3, -4.4, -1.5, 1.4, 4.3, 7.2].map((x) => ({ model: 'realfence', position: `${x} 0 4.1`, contact: false })),
    { model: 'realwoodbench', position: '3.2 0 1.75', rotation: '0 180 0', contact: false },

    // The snow mountains all round.
    ...[0, 1, 2, 3, 4].map((i) => {
      // Each turned to show the child the same good face, a little this way or that; its back is a sheer cut.
      const bearing = i * 72 + 20, a = (bearing * Math.PI) / 180;
      return { model: 'realpeak', position: `${Math.round(205 * Math.sin(a))} -3 ${Math.round(-205 * Math.cos(a))}`, rotation: `0 ${-bearing + [0, 22, -18, 12, -24][i]} 0`, scale: i % 2 ? '1.55 1.8 1.55' : '1.5 1.5 1.5', castShadow: false, contact: false };
    }),
  ],
};

const BUDGET = {
  distinctProps: 14,
  triangles: 265000,
  drawCalls: 140,
  why:
    'A valley of flowers has to be full of flowers. Near the child they are real models stood many times, one draw call a kind: 116 daisies (288 triangles each), 32 purple flowers, 22 sunflowers, 10 marsh marigolds, ' +
    'and they throw shadows, so they are drawn twice; in front, three big flowers the butterfly lands on (the marigold is 16,400 triangles, the hibiscus 10,800); far fields of colour, a broad stream, a footbridge, three oaks, a fence, a bench and five snow peaks. ' +
    'The butterfly is 3,900 triangles; only one is shown a step, but the checker adds all nine at once (about 258,000). ' +
    'Measured in the browser (renderer.info, 21 December 2026), shadows included, a step draws 185,000 to 204,000 triangles in 74 to 91 draws. It was 144,000 on the plain tan valley this replaces. ' +
    'With the far fields of flowers (built, about 600 mounds in six draws) it is about 217,000 looking ahead, in 97 draws.',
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
    'The Hindi poem "तितली रानी", a line a step, in a valley of flowers under snow mountains: drifts of real flowers round the child, a stream with a footbridge, beds of colour beyond. Titli Rani circles in front of the child (BUTTERFLY), slips out of the girl\'s reach (CLEVER), sits on the marigold opening and shutting her wings (WINGS), ' +
    'flies to the clapping girl (PRETTY), lands on the hibiscus, the sunflower and the marigold in turn, wings open to the child (FLOWER), and sips nectar on the sunflower (NECTAR); together; bye. ' +
    'Key words are in English in the solid letters (the 3D letters have no Hindi vowel signs), in Hindi on the cards. Said in Hindi in every language, with the meaning in English, Marathi and Odia. ' +
    'Words and layout come from tools/build/kavitatitli.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps; app/stages/${STAGE}.json`);
