#!/usr/bin/env node
/**
 * Lay the count-and-match lesson out at a roadside chai dhaba.
 *
 *   node tools/build/countmatch.js   rewrites app/stages/chaidhaba.json
 *                                    and app/lessons/math-nur-count-match.json
 *
 * The child stands on the paved forecourt of a dhaba by the highway: the
 * low tiled dhaba ahead with its tea counter, rope cots and benches down the
 * sides, a hand pump, a lorry and an auto parked behind, and the town's shops
 * and houses all round. Things that belong together are matched one to one
 * while the voice counts:
 *
 *   cups      a cup drops onto each of three saucers on the table
 *   one more  a fourth cup comes, and there is no saucer for it
 *   chairs    three children stand; a chair is set down in front of each
 *   nests     three sparrows hop along a low wall, each into its own nest
 *   bones     three dogs walk up, each to its own bone
 *   apples    three apples, counted; the card with 3 comes down beside them
 *   samosas   five samosas, counted; the card with 5 comes down beside them
 *
 * The sheet asked for: Nursery Maths "One-to-one matching", LKG Maths "Count
 * and match".
 *
 * WHEN each thing arrives is written here, in seconds from the start of its
 * step (`beat`), and played by `perform` (app/src/behaviours/perform.js). The
 * voice is written to the same beat; if a recorded line runs slower or
 * faster, change the beat of that step, not the words.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/, as they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'math-nur-count-match';
const STAGE = 'chaidhaba';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };
const round = (v) => Number(v.toFixed(3));
const TINY = 0.0001;

/* ------------------------------------------------------- the place -- */

/**
 * The town round the dhaba: shops and houses in a ring 15 metres out, each
 * facing the middle, so wherever the child looks the ground ends at a wall
 * and not at a field. Straight ahead the dhaba itself stands nearer; the two
 * houses either side of it are low ones, so the names stand against the sky.
 */
const TOWN = [
  ['realmudhouse', 30], ['realoldhouse', 58], ['realverandahouse', 86], ['realbrickshop', 114, 16],
  ['realshophouse', 142], ['realoldhouse', 170], ['realverandahouse', 198], ['realbrickshop', 226, 16],
  ['realshophouse', 254], ['realoldhouse', 282], ['realverandahouse', 308], ['realmudhouse', 332],
];
function town() {
  return TOWN.map(([model, deg, far = 15]) => {
    const a = (deg * Math.PI) / 180;
    const x = far * Math.sin(a), z = -far * Math.cos(a);
    const yaw = (Math.atan2(-x, -z) * 180) / Math.PI;
    return { model: need(model), position: at(x, 0, z), rotation: `0 ${n3(yaw)} 0`, contact: false };
  });
}

const props = [
  // The dhaba: a low tiled house with a verandah straight ahead, its tea counter in front of it with the clay pots.
  // Low and well back on purpose: its roof stays under the names, so they stand against the sky and not across a wall of windows.
  { model: need('realverandahouse'), position: '0 0 -13', contact: false },
  { model: need('realwoodtable'), position: '-2.6 0 -6.4', scale: '1.3 1.05 0.9', contact: false },
  { model: need('realclaypot'), position: '-3.1 0.84 -6.4', scale: '1.2 1.2 1.2', contact: false },
  { model: need('realclaypot'), position: '-2.5 0.84 -6.5', rotation: '0 40 0', contact: false },
  // No mug and no bucket on the counter any more: the lesson's own cups are these blue mugs, and a spare one in the background is one cup too many in a counting lesson.
  // A cloth awning over the counter.
  { model: need('realclothstall'), position: '-2.6 0 -6.9', scale: '1.15 1.15 1.15', contact: false },

  // Down the left: two rope cots, where lorry drivers sit for their tea.
  { model: need('realcharpai'), position: '-4.3 0 -3.0', rotation: '0 84 0', scale: '1.25 1.25 1.25', contact: false },
  { model: need('realcharpai'), position: '-4.6 0 -0.2', rotation: '0 96 0', scale: '1.25 1.25 1.25', contact: false },

  // Down the right: a long wooden bench, and the hand pump with a bucket under it.
  { model: need('realwoodbench'), position: '4.4 0 -3.0', rotation: '0 -90 0', contact: false },
  { model: need('realhandpump'), position: '4.6 0 -6.2', rotation: '0 -60 0', contact: false },
  { model: need('realbucket'), position: '4.35 0 -5.85', contact: false },

  // Behind the child, the highway's edge: a lorry and an auto parked for tea, and the road lights.
  { model: need('truck'), position: '-6.2 0 5.6', rotation: '0 95 0', contact: false },
  { model: need('realauto'), position: '4.8 0 4.6', rotation: '0 -110 0', contact: false },
  { model: need('realroadlight'), position: '-7.5 0 -1.5', rotation: '0 90 0', contact: false },
  { model: need('realroadlight'), position: '7.5 0 -1.5', rotation: '0 -90 0', contact: false },

  // The town round about (`TOWN`, above), so the ground ends in walls, not in a field.
  ...town(),
];

const stage = {
  id: STAGE,
  _comment:
    'A chai dhaba by the highway, on a paved forecourt. Straight ahead is the low tiled dhaba with its tea counter (clay pots); down the left two rope cots, down the right a bench and a hand pump; ' +
    'behind the child a lorry and an auto parked for tea, and road lights. A ring of town shops and houses closes every side, so there is no green field and no hill (Manas, 16 December 2026). ' +
    'Made for the count-and-match lesson, which matches things one to one in the open space in front of the child. WRITTEN BY tools/build/countmatch.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.34, turn: 70, _comment: 'Dimmed so the sun, not the sky, lights the forecourt: that is what makes a shadow dark.' },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 48, matte: true, _comment: 'Pale paving stones: no grass anywhere. (It was black tar, which made the whole place dark and hid every shadow.)' },
  sun: {
    position: '-10 11 7', color: '#fff2dc', intensity: 2.4,
    _comment: 'To the child\'s left and a little behind: every cup, chair, dog and child throws a clear dark shadow to the right and away.',
  },
  light: { sky: '#e1e8ee', ground: '#a59d90', intensity: 0.2 },
  fog: { color: '#d9dee2', near: 36, far: 120 },
  shadows: true,
  shadow: { extent: 14, mapSize: 3072, centre: '0 0 -2.6', contactLift: 0.015, _comment: 'A small box round the space in front of the child, so the shadows there are sharp.' },
  start: { position: '0 1.25 0.2', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

/** Where a name hangs: over the things being matched, in front of the dhaba. */
const WHERE = {
  word: { x: 0, y: 2.72, z: -3.6, most: 0.5, widest: 3.6 },
  hindi: { y: 2.2, height: 0.36 },
};

/** Ink for the names. None is yellow: the card under them is. */
const INK = { title: '#7b2fb5', cups: '#1c5fc0', more: '#c2185b', chairs: '#d6332b', nests: '#8a4b16', bones: '#00756b', apples: '#c62828', samosas: '#b4531c' };

/** The low table the small things stand on, in front of the child: knee high, so the child looks down on the saucers and sees the shadows on the top. A lesson object: it is put away when the matching happens on the ground. */
const TABLE = { z: -2.3, scale: [1.9, 0.62, 0.78] };
const TOP = round(library.realwoodtable.height * TABLE.scale[1]);
const ROW_Z = round(TABLE.z + 0.05);

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 7500, match: 11000, bye: 9000 };

/** A model made `size` metres along its longest side. */
const scaleFor = (model, size) => { const b = library[need(model)]; return round(size / Math.max(b.width, b.height, b.depth)); };

/** A path that keeps a thing too small to see until second `t`, then drops it from `high` metres over `home` onto it. */
function drop(home, t, { yaw = 0, high = 0.5, time = 0.45 } = {}) {
  const over = [home[0], round(home[1] + high), home[2]];
  const p = (s, where, size) => ({ t: round(s), at: where, size, yaw, stop: true });
  return { path: [p(0, over, TINY), p(t, over, TINY), p(t + time, home, 1)] };
}

const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, WHERE);
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const ids = (list) => list.map((one) => one.id);

const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

const table = {
  id: 'table', model: need('realwoodtable'), contact: false,
  position: at(0, 0, TABLE.z), scale: TABLE.scale.map(n3).join(' '),
};
objects.push(table);

/* "Hello kids!" — three cups already sit on three saucers: the first picture is a finished match. */
/** A bare blue cup (`realmug`): the tea-set cup comes with a saucer of its own, which made "one cup has no saucer" untrue; and blue shows on the white saucers. */
const CUP = { model: 'realmug', size: 0.3, yaw: -30 };
const SAUCER = 0.46;
const CUP_X = [-0.75, 0, 0.75];
const saucer = (id, x, perform) => ({
  id, build: 'saucer', contact: false, params: { size: SAUCER, rim: '#2a5db0' },
  position: at(x, TOP, ROW_Z), ...(perform ? { perform } : {}),
});
const cup = (id, x, y, perform) => {
  const s = scaleFor(CUP.model, CUP.size);
  return { id, model: need(CUP.model), contact: false, position: at(x, y, ROW_Z), rotation: `0 ${CUP.yaw} 0`, scale: at(s, s, s), ...(perform ? { perform } : {}) };
};
const ON_SAUCER = round(TOP + SAUCER * 0.025);

const HELLO = {
  key: 'Title', word: 'COUNT AND MATCH', hindi: 'गिनो और मिलाओ', ink: INK.title,
  say: { en: 'Hello kids! Today we will count and match. Every thing finds its own partner.', hi: 'नमस्ते बच्चो! आज हम गिनेंगे और मिलाएँगे। हर चीज़ को उसका अपना साथी मिलेगा।' },
};
{
  const title = sign(HELLO.key, HELLO.word, HELLO.hindi, HELLO.ink, { most: 0.42 });
  const plates = CUP_X.map((x, i) => saucer(`helloSaucer${i + 1}`, x));
  const cups = CUP_X.map((x, i) => cup(`helloCup${i + 1}`, x, ON_SAUCER));
  objects.push(...title, ...plates, ...cups);
  step(HELLO.say, LENGTH.hello, { show: [...ids(title), table.id, ...ids(plates), ...ids(cups)] });
}

/* Cups and saucers: three saucers wait on the table; a cup drops onto each as it is counted. */
{
  const beat = [0.3, 2.3, 4.3]; // "one cup", "two cups", "three cups" in the English voice
  const label = sign('Cups', 'CUP SAUCER', 'कप और प्लेट', INK.cups);
  const plates = CUP_X.map((x, i) => saucer(`saucer${i + 1}`, x));
  const cups = CUP_X.map((x, i) => cup(`cup${i + 1}`, x, ON_SAUCER, drop([x, ON_SAUCER, ROW_Z], beat[i], { yaw: CUP.yaw })));
  objects.push(...label, ...plates, ...cups);
  step(
    { en: 'One cup, one saucer. Two cups, two saucers. Three cups, three saucers. Every cup has its own saucer!', hi: 'एक कप, एक प्लेट। दो कप, दो प्लेट। तीन कप, तीन प्लेट। हर कप की अपनी प्लेट है!' },
    LENGTH.match, { show: [...ids(label), table.id, ...ids(plates), ...ids(cups)] },
  );
}

/* One more: four cups but three saucers. The fourth comes down on the bare table, and rocks a little, alone. */
{
  const X4 = [-1.05, -0.35, 0.35, 1.05];
  const label = sign('More', 'ONE MORE', 'एक ज़्यादा', INK.more);
  const plates = X4.slice(0, 3).map((x, i) => saucer(`moreSaucer${i + 1}`, x));
  const cups = X4.slice(0, 3).map((x, i) => cup(`moreCup${i + 1}`, x, ON_SAUCER));
  const lone = cup('moreCup4', X4[3], TOP, undefined);
  const home = [X4[3], TOP, ROW_Z];
  const over = [X4[3], round(TOP + 0.5), ROW_Z];
  const p = (s, where, size, yaw = CUP.yaw, roll = 0) => ({ t: round(s), at: where, size, yaw, roll, stop: true });
  lone.perform = {
    path: [
      p(0, over, TINY), p(1.6, over, TINY), p(2.05, home, 1),
      // It rocks from side to side while the voice says it has no saucer.
      p(3.6, home, 1), p(3.85, home, 1, CUP.yaw, 7), p(4.1, home, 1, CUP.yaw, -7), p(4.35, home, 1, CUP.yaw, 5), p(4.6, home, 1, CUP.yaw, -4), p(4.85, home, 1),
    ],
  };
  const ask = {
    id: 'askMore', build: 'glyph', contact: false, castShadow: false,
    params: { char: '?', height: 0.42, card: '#fff3b0' },
    position: at(X4[3], round(TOP + 0.6), ROW_Z),
    perform: { path: [{ t: 0, at: [X4[3], round(TOP + 0.6), ROW_Z], size: TINY, yaw: 0, stop: true }, { t: 3.4, at: [X4[3], round(TOP + 0.6), ROW_Z], size: TINY, yaw: 0, stop: true }, { t: 3.7, at: [X4[3], round(TOP + 0.6), ROW_Z], size: 1, yaw: 0, stop: true }] },
  };
  objects.push(...label, ...plates, ...cups, lone, ask);
  step(
    { en: 'Now there are four cups, but only three saucers. Oh no! One cup has no saucer. There is one more cup.', hi: 'अब चार कप हैं, पर प्लेट सिर्फ़ तीन। अरे! एक कप की प्लेट नहीं है। एक कप ज़्यादा है।' },
    LENGTH.match, { show: [...ids(label), table.id, ...ids(plates), ...ids(cups), lone.id, ask.id] },
  );
}

/* Children and chairs: three children stand in a row; a chair is set down in front of each as they are counted. */
{
  const beat = [1.0, 2.9, 4.8];
  const KIDS = [['realboyfar', -1.35], ['realgirlfar', 0], ['realboy', 1.35]];
  const KID_Z = -3.5, CHAIR_Z = -2.35;
  const label = sign('Chairs', 'CHILD CHAIR', 'बच्चा और कुर्सी', INK.chairs);
  const kids = KIDS.map(([model, x], i) => ({
    id: `child${i + 1}`, model: need(model), contact: false,
    position: at(x, 0, KID_Z), rotation: `0 ${n3(-x * 6)} 0`,
  }));
  const chairs = KIDS.map(([, x], i) => ({
    id: `chair${i + 1}`, model: need('realplasticchair'), contact: false,
    position: at(x, 0, CHAIR_Z),
    perform: drop([x, 0, CHAIR_Z], beat[i], { yaw: 180, high: 0.6, time: 0.5 }),
  }));
  objects.push(...label, ...kids, ...chairs);
  step(
    { en: 'One child, one chair. Two children, two chairs. Three children, three chairs. Every child has a chair!', hi: 'एक बच्चा, एक कुर्सी। दो बच्चे, दो कुर्सियाँ। तीन बच्चे, तीन कुर्सियाँ। हर बच्चे की अपनी कुर्सी है!' },
    LENGTH.match, { show: [...ids(label), ...ids(kids), ...ids(chairs)] },
  );
}

/* Birds and nests: three nests along a low wall; three sparrows wait at its right end and hop along, one into each nest. */
{
  const WALL = { z: -3.0, high: 1.05, wide: 4.2 };
  const wall = {
    id: 'nestWall', model: need('realyardwall'), contact: false,
    position: at(0, 0, WALL.z),
    scale: at(round(WALL.wide / library.realyardwall.width), round(WALL.high / library.realyardwall.height), 0.7),
  };
  const NEST_X = [-1.3, 0, 1.3];
  const nestS = scaleFor('realnest', 0.6);
  const nests = NEST_X.map((x, i) => ({
    id: `nest${i + 1}`, model: need('realnest'), contact: false,
    position: at(x, WALL.high, WALL.z), scale: at(nestS, nestS, nestS),
  }));
  const birdS = 2.8;
  const inNest = round(WALL.high + 0.05);
  // Each bird starts at the wall's right end, hops along the top and lands in its nest, then faces the child.
  const WAIT = [[1.85, -0.18], [2.05, 0.02], [1.95, 0.2]];
  const LEAVE = [1.0, 2.9, 4.8];
  const birds = WAIT.map(([wx, dz], i) => {
    const start = [wx, WALL.high, round(WALL.z + dz)];
    const nest = [NEST_X[i], inNest, WALL.z];
    const t = LEAVE[i];
    const hops = [];
    const steps2 = 3;
    for (let k = 1; k <= steps2; k += 1) {
      const f = k / steps2;
      const x = round(start[0] + (nest[0] - start[0]) * f);
      const z = round(start[2] + (nest[2] - start[2]) * f);
      hops.push({ t: round(t + 0.35 * k), at: [x, k === steps2 ? inNest : WALL.high, z], yaw: 180, stop: true });
    }
    const path = [
      { t: 0, at: start, yaw: 200, stop: true },
      { t, at: start, yaw: 180, stop: true, arc: 0.22 },
      ...hops.map((h, k) => (k < hops.length - 1 ? { ...h, arc: 0.22 } : h)),
      { t: round(t + 0.35 * steps2 + 0.5), at: nest, yaw: 90, stop: true },
    ];
    return {
      id: `bird${i + 1}`, model: need('realsparrow2'), contact: false,
      position: at(...start), scale: at(birdS, birdS, birdS),
      perform: { path },
    };
  });
  const label = sign('Nests', 'BIRD NEST', 'चिड़िया और घोंसला', INK.nests);
  objects.push(...label, wall, ...nests, ...birds);
  step(
    { en: 'One bird, one nest. Two birds, two nests. Three birds, three nests. Every bird has its own nest!', hi: 'एक चिड़िया, एक घोंसला। दो चिड़िया, दो घोंसले। तीन चिड़िया, तीन घोंसले। हर चिड़िया का अपना घोंसला है!' },
    LENGTH.match, { show: [...ids(label), wall.id, ...ids(nests), ...ids(birds)] },
  );
}

/* Dogs and bones: three bones lie on the ground; three dogs wait to the right and walk up, one to each bone. */
{
  const BONE_X = [-1.4, 0, 1.4];
  const BONE_Z = -2.5;
  const boneS = scaleFor('realbone', 0.42);
  const bones = BONE_X.map((x, i) => ({
    id: `bone${i + 1}`, model: need('realbone'), contact: false,
    position: at(x, 0, BONE_Z), rotation: `0 ${15 - i * 20} 0`, scale: at(boneS, boneS, boneS),
  }));
  const dogS = 1.05;
  const WAIT = [[3.2, -3.5], [3.9, -2.6], [4.5, -3.6]];
  const LEAVE = [1.0, 3.0, 5.0];
  const WALK = 1.7;
  const dogs = WAIT.map(([wx, wz], i) => {
    // It stops just behind its bone, nose over it, side-on to the child.
    const home = [round(BONE_X[i] + 0.45), 0, round(BONE_Z - 0.15)];
    const t = LEAVE[i];
    return {
      id: `dog${i + 1}`, model: need('realdog'), contact: false,
      position: at(wx, 0, wz), scale: at(dogS, dogS, dogS),
      perform: {
        moves: { walk: { clip: 'Animation', speed: 1.2 }, stand: { clip: 'Animation', from: 0, to: 0 } },
        play: [{ t: 0, move: 'stand' }, { t, move: 'walk', fade: 0.2 }, { t: round(t + WALK), move: 'stand', fade: 0.3 }],
        path: [
          { t: 0, at: [wx, 0, wz], yaw: -90, stop: true },
          { t, at: [wx, 0, wz], yaw: -90, stop: true },
          { t: round(t + WALK), at: home, yaw: -90, stop: true },
        ],
      },
    };
  });
  const label = sign('Bones', 'DOG BONE', 'कुत्ता और हड्डी', INK.bones);
  objects.push(...label, ...bones, ...dogs);
  step(
    { en: 'One dog, one bone. Two dogs, two bones. Three dogs, three bones. Every dog has its own bone!', hi: 'एक कुत्ता, एक हड्डी। दो कुत्ते, दो हड्डियाँ। तीन कुत्ते, तीन हड्डियाँ। हर कुत्ते की अपनी हड्डी है!' },
    LENGTH.match, { show: [...ids(label), ...ids(bones), ...ids(dogs)] },
  );
}

/**
 * Count, then find the number: the things drop onto the table one by one as
 * they are counted; three number cards hang over the table, and the right one
 * comes down to stand beside the group.
 */
function countAndFind({ key, word, hindi, ink, model, size, count, cards, beat, find, say, yaw = 0, sink = 0 }) {
  const s = scaleFor(model, size);
  const gap = Math.min(0.42, 2.0 / count);
  const left = -0.35 - ((count - 1) * gap) / 2;
  const things = Array.from({ length: count }, (_, i) => {
    const x = round(left + i * gap);
    return {
      id: `${key}${i + 1}`, model: need(model), contact: false,
      position: at(x, round(TOP - sink), ROW_Z), scale: at(s, s, s),
      perform: drop([x, round(TOP - sink), ROW_Z], beat[i], { yaw: yaw + i * 23 }),
    };
  });
  // The three cards hang just behind the row, at the child's eye height: well under the Hindi name card, so they do not read as one line with it.
  const CARD_Y = 1.3, CARD_Z = -2.75;
  // It comes to stand at the end of the row, beside the last thing counted.
  const answerHome = [round(left + count * gap + 0.12), round(TOP + 0.22), ROW_Z];
  const numbers = cards.map((n, i) => {
    const up = [round(-0.55 + i * 0.55), CARD_Y, CARD_Z];
    const made = {
      id: `${key}Card${n}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: String(n), height: 0.34, card: '#ffffff' },
      position: at(...up),
    };
    if (n === count) {
      made.perform = {
        path: [
          { t: 0, at: up, size: 1, yaw: 0, stop: true },
          { t: find, at: up, size: 1, yaw: 0, stop: true },
          { t: round(find + 0.35), at: [up[0], round(CARD_Y + 0.12), up[2]], size: 1.25, yaw: 0, stop: true },
          { t: round(find + 1.4), at: answerHome, size: 1.15, yaw: 0, stop: true },
        ],
      };
    }
    return made;
  });
  const label = sign(key, word, hindi, ink);
  objects.push(...label, ...things, ...numbers);
  step(say, LENGTH.match, { show: [...ids(label), table.id, ...ids(things), ...ids(numbers)] });
}

countAndFind({
  key: 'Apples', word: 'APPLES', hindi: 'सेब', ink: INK.apples,
  model: 'realapple', size: 0.26, count: 3, cards: [2, 3, 4],
  beat: [0.9, 1.9, 2.9], find: 5.4,
  say: { en: 'Let us count the apples. One, two, three. Three apples! Which number is three? Here it is, number three!', hi: 'चलो सेब गिनें। एक, दो, तीन। तीन सेब! तीन कौन-सा अंक है? यह रहा, अंक तीन!' },
});

countAndFind({
  key: 'Samosas', word: 'SAMOSAS', hindi: 'समोसे', ink: INK.samosas,
  model: 'realsamosa', size: 0.26, count: 5, cards: [4, 5, 6],
  beat: [0.9, 1.6, 2.3, 3.0, 3.7], find: 6.2, yaw: 10, sink: 0.02,
  say: { en: 'Now count the samosas. One, two, three, four, five. Five samosas! Which number is five? Here it is, number five!', hi: 'अब समोसे गिनो। एक, दो, तीन, चार, पाँच। पाँच समोसे! पाँच कौन-सा अंक है? यह रहा, अंक पाँच!' },
});

/* Goodbye: the three cups on their saucers again, under the title. */
{
  const title = objects.filter((o) => o.id === 'wordTitle1' || o.id.startsWith('wordTitle') || o.id === 'hindiTitle');
  step(
    { en: 'Well done, kids! Count them, then match them, one for one. Can you match your shoes, one for each foot?', hi: 'शाबाश बच्चो! पहले गिनो, फिर एक-एक करके मिलाओ। क्या तुम अपने जूते मिला सकते हो, हर पैर के लिए एक?' },
    LENGTH.bye, { show: [...ids(title), table.id, ...CUP_X.map((_, i) => `helloSaucer${i + 1}`), ...CUP_X.map((_, i) => `helloCup${i + 1}`)] },
  );
}

/** The checker allows a place four different models; this dhaba has many more, and the lesson its own things. */
const BUDGET = {
  triangles: 360000,
  drawCalls: 150,
  distinctProps: 16,
  why:
    'A dhaba by the road is known by what stands round it: the tiled dhaba and its counter with clay pots, rope cots, a bench, a hand pump, a parked lorry and auto, road lights, ' +
    'and town shops and houses closing every side so there is no green field. The lesson places every step\'s things at once (the checker counts them all, twice over because of the sun shadows), ' +
    'but a step shows one match: the heaviest are the three children (about 23,000 triangles together) and the three dogs (about 19,000).',
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Count and match, one to one, at a roadside chai dhaba. "Hello kids!" first, under COUNT AND MATCH, over three cups already on their saucers. ' +
    'Then things that belong together are matched one by one as the voice counts: a cup drops onto each of three saucers; a fourth cup comes and has no saucer ("one more"); ' +
    'a chair is set down in front of each of three children; three sparrows hop along a low wall, each into its own nest; three dogs walk up, each to its own bone. ' +
    'Then count and find the number: three apples drop onto the table one by one and the card with 3 comes down beside them; then five samosas and the card with 5. ' +
    'Covers the sheet\'s Nursery Maths "One-to-one matching" and LKG Maths "Count and match". ' +
    'When each thing arrives is written in tools/build/countmatch.js (`beat`), to the pace of the voice: change it there. Words, layout and the place all come from that tool.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
