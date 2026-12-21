#!/usr/bin/env node
/**
 * Lay out "Monuments of India" (UKG GK).
 *
 *   node tools/build/monuments.js     writes app/stages/smarakyatra.json and
 *                                     app/lessons/gk-ukg-monuments.json
 *
 * Five monuments, each where it stands. "Hello kids!" at the Taj Mahal, then
 * one monument a step, and between monuments the view goes dark and the child
 * is at the next one (the `stand` jump of the types-of-houses lesson): the
 * places lie 800 m apart along +x, far enough that the haze hides each from
 * the next.
 *
 *   TAJ MAHAL         Agra: at the head of the long water channel, paved
 *                     walks and rows of trees either side, visitors strolling
 *   QUTUB MINAR       Delhi: the tall tower over a ruined stone courtyard
 *   INDIA GATE        Delhi: the great arch at the end of a wide red avenue
 *   CHARMINAR         Hyderabad: four minarets over a busy bazaar crossing,
 *                     shops round it, autos
 *   GATEWAY OF INDIA  Mumbai: the arch on the sea front, boats on the water
 *
 * Visitors walk at every monument and pigeons wheel over it (monumentlife).
 * Only the Taj Mahal is the land itself (app/stages/smarakyatra.json); every
 * other place is a set of lesson things shown only on its own step, so one
 * step only ever draws one place.
 *
 * The Red Fort is not here: there is no free model of it, and a fort drawn in
 * code next to four real ones would look like a toy.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, STAGES_DIR, lessonFile } from '../lib/paths.js';
import { lessonText, tidy } from '../lib/score.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'gk-ukg-monuments';
const STAGE = 'smarakyatra';

/** How far apart the places are, in metres along +x. */
const S = 800;

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/** The name hangs high and close: above the monument further off, never over it. */
const PLAN = { word: { x: 0, y: 6.85, z: -8, most: 0.7, widest: 6.2 }, hindi: { y: 6.12, height: 0.52 } };

const COLOURS = { hello: '#b4531c', taj: '#1d4ed8', qutub: '#b91c1c', gate: '#7a3fb0', char: '#0f766e', gateway: '#c2410c' };

/* ----------------------------------------------------------- helpers -- */

/** A model `tall` metres high (or `long` metres along its longest side) at a place. */
function put(id, model, [x, y, z], { tall, long, yaw = 0, ...more } = {}) {
  const size = library[model];
  if (!size) throw new Error(`${model} is not in the library`);
  const k = long ? long / Math.max(size.width, size.depth, size.height) : (tall ?? size.height) / size.height;
  return { id, model, position: at(x, y, z), rotation: `0 ${yaw} 0`, scale: `${n3(k)} ${n3(k)} ${n3(k)}`, ...more };
}

/** A built thing (no model) at a place. */
const build = (id, kind, [x, y, z], params = {}, more = {}) => ({ id, build: kind, position: at(x, y, z), contact: false, castShadow: false, params, ...more });

/** Things far off: no shadow, no dark patch under them. */
const far = { contact: false, castShadow: false };

/** A point at place `i`, measured from where the child stands there. */
const P = (i) => (x, y, z) => [i * S + x, y, z];

/** The low rise of land all round a place, which hides the edge of the world. */
const rim = (id, p, params) => build(id, 'dunes', p(0, 0, 0), { radius: 340, repeat: 90, segments: 64, matte: true, ...params });

/** Visitors and pigeons at a place. */
const life = (id, p, walkers, flock, more = {}) =>
  build(id, 'monumentlife', p(0, 0, 0), { walkers: walkers.map((w) => w.join(' ')).join('; '), flock: flock.join(' '), ...more });

/* ------------------------------------------------- 0: the Taj Mahal -- */

const t = P(0);
/** Trees in a row down one side of the water: far, light, no shadows beyond the near ones. */
const row = (side) => [-20, -32, -44, -56].map((z, i) => ({
  model: 'realmangotreefar', position: at(side * 17, 0, z), rotation: `0 ${i * 67} 0`, scale: '0.95 1.05 0.95', ...(i > 1 ? far : { contact: false }),
}));
/** A second, taller row behind the first, and trees beyond the tomb: they close the sides, so the garden is not a bare plain to the horizon. */
const grove = (side) => [[36, -10], [40, -34], [37, -58], [44, -80], [58, -24], [60, -62], [72, -104], [78, -140], [44, 16]].map(([x, z], i) => ({
  model: 'realjungletreefar', position: at(side * x, 0, z), rotation: `0 ${i * 83 + (side > 0 ? 40 : 0)} 0`, scale: '1.05 1.1 1.05', ...far,
}));

const STAGE_FILE = {
  id: STAGE,
  _comment:
    'The Taj Mahal, Agra, for the monuments lesson (gk-ukg-monuments): the child stands at the head of the long water channel, paved red walks either side of it ' +
    'and rows of trees, the white tomb on its plinth at the far end with its four minarets. The other four monuments are NOT here: they are lesson things, ' +
    '800 m apart along +x, each shown only on its own step. WRITTEN BY tools/build/monuments.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.45, turn: -116 },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 160 },
  sun: { position: '-12 10 7', color: '#fff1dc', intensity: 2.4, _comment: 'Low on the child\'s left and a little behind, so the visitors and trees throw long shadows to the right and the white dome is lit.' },
  light: { sky: '#dde7ee', ground: '#9a8060', intensity: 0.22 },
  fog: { color: '#e2e6ea', near: 180, far: 560 },
  shadows: true,
  shadow: { extent: 46, mapSize: 3072, centre: '0 0 -24', contactLift: 0.03, _comment: 'The near walks, visitors and trees; the monuments far off are lit, not shadowed. It follows the child from place to place.' },
  start: { position: '0 1.25 0.2', facing: 0 },
  props: [
    { build: 'dunes', position: '0 0 0', castShadow: false, contact: false, params: { radius: 340, inner: 200, height: 6, texture: 'plaster', repeat: 90, tint: '#c9b291', segments: 64, seed: 3, matte: true } },
    // A pale stone forecourt; the water channel down the middle, with a stone edge, and the red walks either side.
    { build: 'path', position: '0 0.006 -60', castShadow: false, contact: false, params: { length: 120, width: 64, kerb: 0, surface: 'paving', repeat: 34, tint: '#efe6d8' } },
    { build: 'waterbody', position: '0 0.03 -37', rotation: '0 90 0', castShadow: false, contact: false, params: { shape: 'river', length: 52, width: 5, color: '#3d7383', flow: 0.01, mud: '#cfc6b8', trees: 0 } },
    { build: 'path', position: '-5.6 0.012 -37', castShadow: false, contact: false, params: { length: 52, width: 5.4, kerb: 0.14, surface: 'paving', repeat: 25, tint: '#c98a6c', kerbColor: '#ece6da' } },
    { build: 'path', position: '5.6 0.012 -37', castShadow: false, contact: false, params: { length: 52, width: 5.4, kerb: 0.14, surface: 'paving', repeat: 25, tint: '#c98a6c', kerbColor: '#ece6da' } },
    ...row(-1),
    ...row(1),
    ...grove(-1),
    ...grove(1),
    { model: 'realparkbench', position: '-9.2 0 -12', rotation: '0 90 0', scale: '1 1 1' },
    { model: 'realparkbench', position: '9.2 0 -16', rotation: '0 -90 0', scale: '1 1 1' },
  ],
};

const TAJ = put('taj', 'realtajmahalb', t(0, 0, -123), { tall: 73, ...far });
const TAJLIFE = life('tajLife', t, [[-4.5, -6, -5, -40, 'woman'], [5.2, -30, 5.5, -8, 'woman'], [-6.2, -14, -6.5, -46, 'girl'], [6.4, -9, 6.2, -36, 'boy']], [0, 30, -90], { wide: 30, size: 4 });

/** Tall trees standing well back all round a place (`[x, z]` each), so no side of it is a bare plain. */
const trees = (id, p, spots, tall = 14) => spots.map(([x, z], i) => put(`${id}Far${i + 1}`, 'realjungletreefar', p(x, 0, z), { tall: tall + (i % 3) * 1.5, yaw: i * 71, ...far }));

/* ------------------------------------------------- 1: Qutub Minar -- */

const q = P(1);
const QUTUBPLACE = [
  rim('qutubGround', q, { inner: 130, height: 7, texture: 'plaster', tint: '#c7b08e', seed: 9 }),
  build('qutubCourt', 'path', q(0, 0.012, -50), { length: 110, width: 60, kerb: 0.2, surface: 'paving', repeat: 30, tint: '#d9b49a', kerbColor: '#b2644a' }),
  ...[[-26, -40], [24, -46], [-30, -78], [30, -84], [-16, -110], [18, -112]].map(([x, z], i) =>
    put(`qutubTree${i + 1}`, 'realmangotreefar', q(x, 0, z), { tall: 9, yaw: i * 61, ...(i > 1 ? far : { contact: false }) })),
  ...trees('qutub', q, [[-44, -20], [-52, -56], [-46, -96], [-30, -130], [44, -24], [54, -60], [46, -100], [28, -134], [-40, 12], [42, 16]]),
  put('qutubBench1', 'realparkbench', q(-4, 0, -10), { yaw: 90 }),
  put('qutubBench2', 'realparkbench', q(4.2, 0, -13), { yaw: -90 }),
  life('qutubLife', q, [[-3, -7, -6, -40, 'woman'], [4, -32, 3, -9, 'boy'], [-8, -20, 6, -24, 'woman']], [0, 48, -90], { wide: 18, size: 4 }),
];
const QUTUB = put('qutub', 'realqutubminar', q(0, 0, -88), { tall: 73, ...far });

/* --------------------------------------------------- 2: India Gate -- */

const g = P(2);
const GATEPLACE = [
  rim('gateGround', g, { inner: 150, height: 3, texture: 'plaster', tint: '#bfae95', seed: 13 }),
  build('gateAvenue', 'path', g(0, 0.012, -45), { length: 100, width: 22, kerb: 0.12, surface: 'paving', repeat: 34, tint: '#c47a5a', kerbColor: '#e6dfd2' }),
  ...[-12, -26, -40].flatMap((z, i) => [
    put(`gateLampL${i}`, 'realroadlight', g(-12.5, 0, z), { yaw: 90, ...(i ? far : {}) }),
    put(`gateLampR${i}`, 'realroadlight', g(12.5, 0, z), { yaw: -90, ...(i ? far : {}) }),
  ]),
  ...[[-24, -22], [24, -26], [-28, -48], [28, -52], [-32, -80], [32, -84]].map(([x, z], i) =>
    put(`gateTree${i + 1}`, 'realmangotreefar', g(x, 0, z), { tall: 9, yaw: i * 53, ...far })),
  ...trees('gate', g, [[-46, -10], [-52, -40], [-50, -74], [-40, -110], [46, -14], [54, -44], [50, -78], [38, -112], [-36, 14], [38, 16]]),
  put('gateCart', 'realfruitcart', g(-7.5, 0, -14), { yaw: 60 }),
  life('gateLife', g, [[-4, -8, -6, -40, 'woman'], [5, -38, 4, -10, 'girl'], [-2, -26, 8, -22, 'boy'], [7, -12, 7, -42, 'woman']], [0, 30, -52], { wide: 20, size: 4 }),
];
const GATE = put('indiagate', 'realindiagate', g(0, 0, -77), { tall: 42, ...far });

/* ---------------------------------------------------- 3: Charminar -- */

const c = P(3);
const CHARPLACE = [
  rim('charGround', c, { inner: 150, height: 4, texture: 'plaster', tint: '#bcb2a2', seed: 17 }),
  build('charRoad', 'path', c(0, 0.012, -50), { length: 110, width: 14, kerb: 0.14, surface: 'asphalt', repeat: 36, kerbColor: '#cfc8ba' }),
  // Shops and old houses shoulder to shoulder down both sides of the road to it.
  ...[-14, -26, -38, -50, -62].flatMap((z, i) => [
    put(`charShopL${i}`, i % 2 ? 'realbrickshop' : 'realshophouse', c(-12.5, 0, z), { yaw: 90, ...(i > 0 ? far : {}) }),
    put(`charShopR${i}`, i % 2 ? 'realshophouse' : 'realbrickshop', c(12.5, 0, z - 4), { yaw: -90, ...(i > 0 ? far : {}) }),
  ]),
  put('charFlatsL', 'realflatsfive', c(-34, 0, -40), { yaw: 90, ...far }),
  put('charFlatsR', 'realflatsfive', c(36, 0, -48), { yaw: -90, ...far }),
  put('charAuto1', 'realauto', c(-3.2, 0, -16), { yaw: 10 }),
  put('charCart', 'realfruitcart', c(5.6, 0, -11), { yaw: -70 }),
  life('charLife', c, [[-5.5, -6, -5.5, -42, 'woman'], [5.8, -38, 5.8, -16, 'woman'], [-4.8, -22, -5.4, -8, 'girl'], [6, -20, 5.6, -46, 'boy']], [0, 40, -80], { birds: 18, wide: 22, size: 4 }),
];
const CHAR = put('charminar', 'realcharminar', c(0, 0, -99), { tall: 56, ...far });

/* --------------------------------------------- 4: Gateway of India -- */

const w = P(4);
const GATEWAYPLACE = [
  rim('gatewayGround', w, { inner: 160, height: 2, texture: 'plaster', tint: '#bdb5a8', seed: 23, arc: 200, facing: 180 }),
  // The sea: beyond the arch and off to both sides.
  build('gatewaySea', 'waterbody', w(0, 0.02, -188), { shape: 'river', length: 520, width: 280, color: '#2f6676', flow: 0.04, mud: '#6b6a5c', swell: 0.08, trees: 0 }),
  build('gatewayFront', 'path', w(0, 0.012, -24), { length: 50, width: 70, kerb: 0.2, surface: 'paving', repeat: 20, tint: '#d8c7a8', kerbColor: '#d9d2c4' }),
  ...[-12, -24].flatMap((z, i) => [
    put(`gatewayLampL${i}`, 'realroadlight', w(-26, 0, z), { yaw: 90, ...(i ? far : {}) }),
    put(`gatewayLampR${i}`, 'realroadlight', w(26, 0, z), { yaw: -90, ...(i ? far : {}) }),
  ]),
  put('gatewayPalm1', 'realpalm', w(-30, 0, -8), { tall: 9 }),
  put('gatewayPalm3', 'realpalm', w(-33, 0, -30), { tall: 10, yaw: 60 }),
  put('gatewayPalm4', 'realpalm', w(34, 0, -32), { tall: 9, yaw: 200 }),
  put('gatewayPalm2', 'realpalm', w(31, 0, -12), { tall: 10, yaw: 120 }),
  // Boats at anchor in the harbour, and one going out.
  put('gatewayBoat1', 'realship', w(-46, 0, -84), { long: 16, yaw: 70, ...far }),
  put('gatewayBoat2', 'realship', w(44, 0, -96), { long: 18, yaw: -60, ...far }),
  {
    ...put('gatewayBoat3', 'realsailboat', w(-70, 0, -70), { tall: 9, yaw: 90, ...far }),
    perform: tidy({ loop: [0, 60], path: [{ t: 0, at: w(-70, 0, -70), yaw: 90 }, { t: 60, at: w(80, 0, -70), yaw: 90 }] }),
  },
  put('gatewayBench', 'realparkbench', w(-4.2, 0, -9), { yaw: 90 }),
  life('gatewayLife', w, [[-4, -7, -6, -24, 'woman'], [5, -22, 4, -8, 'boy'], [-9, -18, 9, -16, 'woman'], [7, -10, 8, -25, 'girl']], [0, 18, -36], { birds: 20, wide: 18, size: 3 }),
];
const GATEWAY = put('gatewayindia', 'realgatewayindia', w(0, 0, -47), { tall: 26, ...far });

/* ------------------------------------------------------------ the steps -- */

const sign = signs(font, PLAN);

const TAJTHINGS = [TAJ, TAJLIFE];
const STEPS = [
  {
    key: 'Hello', word: 'MONUMENTS', hindi: 'स्मारक', color: COLOURS.hello, place: 0, things: TAJTHINGS,
    say: { en: 'Hello kids! India has many beautiful old buildings. We call them monuments. Let us go and see them!', hi: 'नमस्ते बच्चो! भारत में बहुत सी सुंदर पुरानी इमारतें हैं। इन्हें स्मारक कहते हैं। चलो, इन्हें देखने चलें!' },
  },
  {
    key: 'Taj', word: 'TAJ MAHAL', hindi: 'ताजमहल', color: COLOURS.taj, place: 0, things: TAJTHINGS,
    say: { en: 'This is the Taj Mahal, in Agra. It is made of white marble. People come from all over the world to see it.', hi: 'यह ताजमहल है, आगरा में। यह सफ़ेद संगमरमर से बना है। इसे देखने दुनिया भर से लोग आते हैं।' },
  },
  {
    key: 'Qutub', word: 'QUTUB MINAR', hindi: 'क़ुतुब मीनार', color: COLOURS.qutub, place: 1, things: [...QUTUBPLACE, QUTUB],
    sign: { x: -4.8 },
    say: { en: 'This is the Qutub Minar, in Delhi. It is a very, very tall tower. Look up, up, up!', hi: 'यह क़ुतुब मीनार है, दिल्ली में। यह बहुत, बहुत ऊँची मीनार है। ऊपर देखो, ऊपर, ऊपर!' },
  },
  {
    key: 'Gate', word: 'INDIA GATE', hindi: 'इंडिया गेट', color: COLOURS.gate, place: 2, things: [...GATEPLACE, GATE],
    say: { en: 'This is India Gate, in Delhi. It is a big arch. It helps us remember our brave soldiers.', hi: 'यह इंडिया गेट है, दिल्ली में। यह एक बड़ा दरवाज़ा है। यह हमें हमारे बहादुर सैनिकों की याद दिलाता है।' },
  },
  {
    key: 'Char', word: 'CHARMINAR', hindi: 'चारमीनार', color: COLOURS.char, place: 3, things: [...CHARPLACE, CHAR],
    say: { en: 'This is the Charminar, in Hyderabad. Char means four. Count its four minarets: one, two, three, four!', hi: 'यह चारमीनार है, हैदराबाद में। चार यानी चार। इसकी चार मीनारें गिनो: एक, दो, तीन, चार!' },
  },
  {
    key: 'Gateway', word: 'GATEWAY OF INDIA', hindi: 'गेटवे ऑफ़ इंडिया', color: COLOURS.gateway, place: 4, things: [...GATEWAYPLACE, GATEWAY],
    say: { en: 'This is the Gateway of India, in Mumbai. It stands by the sea, and boats sail past it.', hi: 'यह गेटवे ऑफ़ इंडिया है, मुंबई में। यह समुद्र के किनारे खड़ा है, और इसके पास से नावें जाती हैं।' },
  },
  {
    key: 'Bye', word: 'MONUMENTS', hindi: 'स्मारक', color: COLOURS.hello, place: 4, things: [...GATEWAYPLACE, GATEWAY],
    say: { en: 'Monuments are our treasure. We keep them clean, and we never write on them. Bye bye, kids!', hi: 'स्मारक हमारा ख़ज़ाना हैं। हम इन्हें साफ़ रखते हैं, और इन पर कभी कुछ नहीं लिखते। बाय बाय, बच्चो!' },
  },
];

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 9000, place: 10000 };

const BUDGET = {
  triangles: 900000,
  drawCalls: 420,
  distinctProps: 22,
  why:
    'Five monuments in one lesson, 800 m apart, one place to a step: the Taj Mahal (the land), the Qutub Minar, India Gate, the Charminar and the Gateway of India. ' +
    'The checker adds every place together, and twice over for the sun shadows; a step shows one place. ' +
    'The heaviest place is the Charminar (the monument, 113,000 triangles thinned to what it is, with its bazaar of shops and autos), drawn without shadows from the monument.',
};

/* ---------------------------------------------------------------- write -- */

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8').catch(() => 'null'));
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

STEPS.forEach((one, i) => {
  const more = one.sign ?? {};
  const name = sign(one.key, one.word, one.hindi, one.color, { x: one.place * S + (more.x ?? 0), y: more.y ?? 0, z: more.z ?? 0 });
  for (const thing of [...name, ...one.things]) if (!objects.includes(thing)) objects.push(thing);
  step(one.say, i === 0 ? LENGTH.hello : LENGTH.place, {
    stand: at(one.place * S, 0, 0),
    show: [...name, ...one.things].map((thing) => thing.id),
  });
});

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Monuments of India, each where it stands. "Hello kids!" at the Taj Mahal under MONUMENTS; then one monument a step, and between them the view goes dark and the child is at the next: ' +
    'the TAJ MAHAL in Agra at the head of its water channel, the QUTUB MINAR in Delhi over a stone courtyard, INDIA GATE in Delhi at the end of its red avenue, ' +
    'the CHARMINAR in Hyderabad over a bazaar road with shops and autos, and the GATEWAY OF INDIA in Mumbai by the sea with ships and a sailing boat. ' +
    'Visitors stroll and pigeons wheel at every monument (monumentlife). The last step asks the child to keep monuments clean. ' +
    'Each place but the Taj is a set of lesson things 800 m off along +x, shown only on its own step. Words, layout and the stage all come from tools/build/monuments.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};

await fs.writeFile(path.join(STAGES_DIR, `${STAGE}.json`), `${JSON.stringify(STAGE_FILE, null, 2)}\n`);
await fs.writeFile(file, lessonText(lesson));
console.log(`app/stages/${STAGE}.json, ${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
