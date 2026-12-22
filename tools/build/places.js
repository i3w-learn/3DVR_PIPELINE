#!/usr/bin/env node
/**
 * Lay the "places around us" lesson out as a walk down a town's main road.
 *
 *   node tools/build/places.js     rewrites app/stages/stationroad.json
 *                                  and app/lessons/gk-lkg-places-around-us.json
 *
 * The child walks Station Road, the main road of a small Indian town, from
 * one end to the railway station at the other, with a girl of the town who
 * walks it with them, and stops at one place at a time: "Hello kids!", then
 *   hospital  an ambulance comes down the road and stops at the door;
 *   police    the girl waves to the policeman at the gate;
 *   post      she puts a letter in the red post box;
 *   bank      a woman walks up the steps and in at the door;
 *   school    two children in uniform go in at the school gate;
 *   temple    the girl joins her hands at the temple steps;
 *   park      she has a swing in the park;
 *   station   a train comes in along the platform and stops;
 * and "These are the places around us!" at the end.
 *
 * The shops, houses and the places are the stage; the girl, the people who
 * move and the moving things (the ambulance, the letter, the swing, the
 * train, the platform) are app/src/builders/placeslife.js; where everything
 * stands is app/src/builders/places-plan.js. The sheet asked for LKG GK
 * "Places around us".
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/, as they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import {
  ACTS, FRONT, LINE, PARK, PLACES, PLACE_COLOURS, PLATFORM, POLICEMAN, POSTBOX, POSTMAN, ROAD, SCHOOLWALL, STOPS,
  facingOf, frontOf, middleOf, outFrom,
} from '../../app/src/builders/places-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'gk-lkg-places-around-us';
const STAGE = 'stationroad';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };
const deg = (radians) => n3((radians * 180) / Math.PI);

/* ------------------------------------------------------- the places -- */

/** A place's own building, turned towards the road and the child coming up it. */
function placeProp(name) {
  const p = PLACES[name];
  const [x, z] = middleOf(name);
  const rotation = `0 ${deg(facingOf(name))} 0`;
  if (p.kind === 'temple') return [{ build: 'worship', position: at(x, 0, z), rotation, params: { kind: 'temple', width: p.width }, contact: false }];
  if (p.kind === 'park') return [];
  const { width, depth, floors, windows, sign, wall, trim, roof } = p;
  return [{
    build: 'building', position: at(x, 0, z), rotation, contact: false,
    params: { floors, width, depth, floorHeight: 3.1, windows, veranda: true, sign, wall, trim, roof },
  }];
}

/**
 * How much of the road's side a place takes up: from where to where along
 * z. A turned building reaches further along the road than its width.
 */
function plotOf(name) {
  const p = PLACES[name];
  if (p.kind === 'park') return [PARK.from + 0.2, PARK.to - 0.2];
  const t = (Math.PI / 2) - Math.abs(facingOf(name));
  const long = p.width * Math.cos(t) + p.depth * Math.sin(t);
  return [p.z + long / 2 + 1.0, p.z - long / 2 - 1.0];
}

/* -------------------------------------------- the road's own buildings -- */

const wall = (x, z, turn, wide = 1) => ({ model: need('realyardwall'), position: at(x, 0, z), rotation: `0 ${turn} 0`, scale: `${n3(wide)} 1 1`, contact: false });
const house = (model, x, z, turn, s = 1) => ({ model: need(model), position: at(x, 0, z), rotation: `0 ${turn} 0`, ...(s !== 1 ? { scale: `${n3(s)} ${n3(s)} ${n3(s)}` } : {}), contact: false });

/** The shops and houses along the road, side-on to it, their fronts on the line of the shop fronts. */
const SHOPS = [
  'realshophouse', 'realbrickshop',
  { width: 7.4, depth: 7, floors: 2, wall: '#e9b96e', trim: '#7a3f22' },
  'realshophouse',
  { width: 6.6, depth: 7, floors: 3, wall: '#d98c8c', trim: '#6b2a2a' },
  'realbrickshop',
  { width: 8.0, depth: 7, floors: 2, wall: '#a9cbb0', trim: '#2f5d47' },
];
/** How long a shop is along the road, and how deep from its front. */
const lengthOf = (shop) => (typeof shop === 'string' ? library[shop].width : shop.width);
const depthOf = (shop) => (typeof shop === 'string' ? library[shop].depth : shop.depth);
/** A plain block of shops with flats over them, built from numbers (building.js), its front to the road. */
const block = (shop, x, z, turn) => ({
  build: 'building', position: at(x, 0, z), rotation: `0 ${turn} 0`, contact: false,
  params: { floors: shop.floors, width: shop.width, depth: shop.depth, floorHeight: 3.0, windows: 3, veranda: false, wall: shop.wall, trim: shop.trim, roof: '#cfc7b4' },
});

/**
 * One side of the road from behind the child to the end: shops and houses
 * shoulder to shoulder, and where a place of the lesson stands, a low wall
 * along the line of the fronts with a gap before it, so nothing beyond is
 * seen but roofs and sky. `side` is -1 (left) or 1 (right).
 */
function row(side, offset, to) {
  const plots = Object.keys(PLACES).filter((n) => PLACES[n].side === side).map(plotOf).sort((a, b) => b[0] - a[0]);
  const out = [];
  let z = 14, i = offset;
  const fill = (from, until) => {
    let at2 = from;
    while (at2 - until > 0.5) {
      const shop = SHOPS[i % SHOPS.length];
      const long = lengthOf(shop), deep = depthOf(shop);
      if (at2 - long < until - 0.3) {
        // Not room for another: a length of wall to the next place.
        const gap = at2 - until;
        out.push(wall(side * (FRONT + 0.3), at2 - gap / 2, 90, (gap + 0.2) / library.realyardwall.width));
        break;
      }
      const turn = side < 0 ? 90 : -90;
      out.push(typeof shop === 'string' ? house(shop, side * (FRONT + deep / 2), at2 - long / 2, turn) : block(shop, side * (FRONT + deep / 2), at2 - long / 2, turn));
      at2 -= long + 0.15;
      i += 1;
    }
  };
  for (const [from, until] of plots) {
    fill(z, from);
    z = until;
  }
  fill(z, to);
  return out;
}

/** Tall blocks of flats in a row behind each side, so the sky over the roofs has a town under it, not hills. */
function skyline(side) {
  const out = [];
  const tall = ['realflatsfive', 'realflatsnine', 'realflatsfive'];
  let z = 8, i = side < 0 ? 0 : 1;
  while (z > -104) {
    const model = tall[i % tall.length];
    const long = model === 'realflatsfive' ? library[model].width : library[model].width;
    out.push(house(model, side * (FRONT + 22 + (i % 2) * 6), z - long / 2, side < 0 ? 90 : -90));
    z -= long + 6;
    i += 1;
  }
  return out;
}

/** A place on the ground before a place's front, or up on its plinth (0.4 m, building.js). */
const ground = (name, out, across) => { const [x, z] = outFrom(name, out, across); return at(x, 0, z); };
const onPlinth = (name, out, across) => { const [x, z] = outFrom(name, out, across); return at(x, out < 0.3 ? 0.4 : 0, z); };

const props = [
  // The road: asphalt between kerbs, with the paved footpaths on the ground either side of it.
  { build: 'path', contact: false, castShadow: false, position: '0 0 -46', params: { length: 124, width: ROAD * 2, kerb: 0.15, surface: 'asphalt', repeat: 34, kerbColor: '#bdb8ac' } },
  // The places of the lesson.
  ...Object.keys(PLACES).flatMap(placeProp),
  // The shops and houses down both sides, and the town's tall blocks behind them.
  ...row(-1, 0, -101.5), ...row(1, 3, -101.5),
  ...skyline(-1), ...skyline(1),
  // Behind the child: where the road comes from, closed by a row of shops across it.
  house('realshophouse', -8.6, 17.6, 180), block(SHOPS[2], -1.6, 17.6, 180), house('realbrickshop', 6.6, 17.4, 180), block(SHOPS[4], 13.4, 17.6, 180),
  // Street lights down the road, on the footpaths, by turns.
  // Every twelve metres near the start, then every twenty-four: the whole road is in view from the start, and eight lights cost 24,000 triangles.
  ...[-4, -16, -28, -40, -64, -88].map((z, k) => house('realroadlight', (k % 2 ? 1 : -1) * (ROAD + 0.6), z, k % 2 ? -90 : 90)),
  // The hospital's forecourt: a bench for those who wait. The doctor at the door.
  house('realwoodbench', ...outFrom('hospital', 1.6, 4.6), deg(facingOf('hospital'))),
  { model: need('realdoctormid'), position: onPlinth('hospital', 1.0, -2.4), rotation: `0 ${deg(facingOf('hospital'))} 0`, contact: false },
  // The policeman at the police station's gate, and the flag over its yard.
  { model: need('realpolicemid'), position: at(POLICEMAN.x, 0, POLICEMAN.z), rotation: `0 ${deg(POLICEMAN.turn)} 0`, contact: false },
  { build: 'flagpole', position: ground('police', 1.6, -4.6), params: { height: 6.2, flagWidth: 1.4 }, contact: false },
  // The red post box on the footpath, and the postman by the post office door.
  { model: need('realpostbox'), position: at(POSTBOX.x, 0, POSTBOX.z), rotation: `0 ${deg(POSTBOX.turn)} 0`, contact: false },
  { model: need('realpostmanmid'), position: onPlinth('post', POSTMAN.out, POSTMAN.across), rotation: `0 ${deg(facingOf('post') - 0.4)} 0`, contact: false },
  // Potted plants either side of the bank's steps.
  house('realpottedplant', ...outFrom('bank', 0.8, -2.2), 0), house('realpottedplant', ...outFrom('bank', 0.8, 2.2), 0),
  // The school: its front wall along the road with the gate in it, and the flag in its yard.
  wall(SCHOOLWALL.x, (SCHOOLWALL.from + SCHOOLWALL.gate[0]) / 2, 90, (SCHOOLWALL.from - SCHOOLWALL.gate[0]) / library.realyardwall.width),
  wall(SCHOOLWALL.x, (SCHOOLWALL.gate[1] + SCHOOLWALL.to) / 2, 90, (SCHOOLWALL.gate[1] - SCHOOLWALL.to) / library.realyardwall.width),
  { build: 'flagpole', position: at(-FRONT - 2.4, 0, -66.0), params: { height: 6.5, flagWidth: 1.5 }, contact: false },
  // The temple's yard: a big tree by it, and flowers at the steps.
  house('realneem', ...outFrom('temple', -1.0, -7.2), 30, 0.95),
  // The park: a railing along the road with its gate, trees, benches and a slide.
  ...[[PARK.from, PARK.gate[0]], [PARK.gate[1], PARK.to]].map(([a, b]) => ({ model: need('realfence'), position: at(PARK.rail, 0, (a + b) / 2), rotation: '0 90 0', scale: `${n3((a - b) / library.realfence.width)} 0.95 1`, contact: false })),
  // The light copy of the mango tree: even at the park the child stands twenty metres from these.
  house('realmangotreefar', -17.0, -86.6, 40, 1.0), house('realmangotreefar', -20.4, -96.6, 120, 0.9), house('realmangotreefar', -13.4, -99.6, 200, 0.8),
  house('realparkbench', -9.9, -85.6, 90), house('realparkbench', -20.6, -90.6, 90),
  { build: 'slide', position: at(PARK.slide.x, 0, PARK.slide.z), rotation: '0 60 0', params: { height: 1.7, length: 3.0 }, contact: false },
  // The ground of the park: trodden earth, not grass, with the road's paving round it.
  { build: 'path', contact: false, castShadow: false, position: at(-15.4, 0.004, -92.3), params: { length: 16.6, width: 14, kerb: 0.12, surface: 'earth', repeat: 5, kerbColor: '#b5aa96', tint: '#c9a982' } },
  // The far side of the railway line: a boundary wall, trees and the town's blocks, so the end of the road is closed.
  ...[-42, -29.5, -17, 17, 29.5, 42].map((x) => wall(x, LINE.z - 4.2, 0, 2.0)),
  house('realmangotreefar', -30, LINE.z - 9, 0, 1.1), house('realmangotreefar', 22, LINE.z - 9.5, 140, 1.05),
  house('realflatsfive', -22, LINE.z - 26, 0), house('realflatsnine', 14, LINE.z - 30, 0), house('realflatsfive', 44, LINE.z - 24, 0),
  // The platform's shelters, in a row along it.
  ...[-21, -8.5, 8.5, 21].map((x) => ({ model: need('realplatformshed'), position: at(x, PLATFORM.high, (PLATFORM.front + PLATFORM.back) / 2), rotation: '0 90 0', contact: false })),
  // The railway line along the back of the platform.
  { build: 'railway', position: at(0, 0, LINE.z), rotation: '0 90 0', params: { length: 200 }, contact: false, castShadow: false },
  // The girl, the ambulance, the letter, the people who go in, the swing, the platform, the train, the red cross and the station board (placeslife.js).
  { build: 'placeslife', position: '0 0 0', params: { acts: ACTS.join(' ') }, contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'Station Road, the main road of a small Indian town, for the "places around us" lesson, walked from one end to the other: an asphalt road with paved footpaths, shops and old houses shoulder to shoulder down both sides and tall blocks of flats behind them, a row of shops across the road behind the child and the railway station at the far end. ' +
    'No grass and no hills (Manas, 16 December 2026: too many lessons look out on the same green): the only earth is the trodden ground of the park. Along the road, left and right by turns and each turned part of the way towards the child coming up it, stand the places the lesson names: hospital, police station, post office, bank, school, temple, park and the railway station with its platform and line. ' +
    'WRITTEN BY tools/build/places.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, turn: -116, _comment: 'Dimmed so the sun, not the sky, lights the road: that is what makes a shadow dark.' },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 70 },
  sun: {
    position: '-11 12 6', color: '#fff3e0', intensity: 2.3,
    _comment: 'Low and to the child\'s left, a little behind: the buildings on the right are lit on their fronts, and everything throws its shadow to the right and away across the road.',
  },
  light: { sky: '#dde7ee', ground: '#a89a86', intensity: 0.3 },
  fog: { color: '#d8dfe4', near: 45, far: 150 },
  shadows: true,
  shadow: { extent: 26, mapSize: 3072, centre: '0 0 -8', contactLift: 0.02 },
  start: { position: '0 1.25 0.2', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const round = (v) => Number(v.toFixed(3));

/** A name hangs in the air in front of the child at each stop, a little up and to the side of the place. */
const WHERE = { word: { x: 0, y: 2.6, z: -3.4, most: 0.5, widest: 3.0 }, hindi: { y: 2.08, height: 0.4 } };
const sign = signs(font, WHERE);
const nameAt = (act, key, word, hindi, color) => {
  const [x, z] = STOPS[act].stand;
  return sign(key, word, hindi, color, { x: x + (STOPS[act].nameAside ?? 0), z });
};

const STEPS = [
  { act: 'hello', key: 'Title', word: 'PLACES', hindi: 'हमारे आसपास की जगहें', length: 8500, say: { en: 'Hello kids! Let us walk down the road and see the places around us.', hi: 'नमस्ते बच्चो! चलो सड़क पर चलें और अपने आसपास की जगहें देखें।' } },
  { act: 'hospital', key: 'Hospital', word: 'HOSPITAL', hindi: 'अस्पताल', length: 10000, say: { en: 'This is a hospital. Doctors make sick people well here. Here comes an ambulance!', hi: 'यह अस्पताल है। यहाँ डॉक्टर बीमार लोगों को ठीक करते हैं। देखो, एम्बुलेंस आ रही है!' } },
  { act: 'police', key: 'Police', word: 'POLICE STATION', hindi: 'पुलिस थाना', say: { en: 'This is a police station. The police keep us safe.', hi: 'यह पुलिस थाना है। पुलिस हमारी रक्षा करती है।' } },
  { act: 'post', key: 'Post', word: 'POST OFFICE', hindi: 'डाकघर', say: { en: 'This is a post office. We post our letters here.', hi: 'यह डाकघर है। हम यहाँ अपनी चिट्ठियाँ डालते हैं।' } },
  { act: 'bank', key: 'Bank', word: 'BANK', hindi: 'बैंक', say: { en: 'This is a bank. We keep our money safe in a bank.', hi: 'यह बैंक है। हम अपने पैसे बैंक में सुरक्षित रखते हैं।' } },
  { act: 'school', key: 'School', word: 'SCHOOL', hindi: 'स्कूल', say: { en: 'This is a school. Children go to school to learn and play.', hi: 'यह स्कूल है। बच्चे स्कूल में पढ़ने और खेलने जाते हैं।' } },
  { act: 'temple', key: 'Temple', word: 'TEMPLE', hindi: 'मंदिर', say: { en: 'This is a temple. People go to a temple to pray.', hi: 'यह मंदिर है। लोग मंदिर में पूजा करने जाते हैं।' } },
  { act: 'park', key: 'Park', word: 'PARK', hindi: 'पार्क', say: { en: 'This is a park. We play on the swing and the slide in the park.', hi: 'यह पार्क है। हम पार्क में झूला झूलते हैं और फिसलपट्टी पर खेलते हैं।' } },
  { act: 'station', key: 'Station', word: 'RAILWAY STATION', hindi: 'रेलवे स्टेशन', length: 11000, say: { en: 'This is a railway station. We get on a train here. Here comes the train!', hi: 'यह रेलवे स्टेशन है। हम यहाँ से रेलगाड़ी में बैठते हैं। देखो, रेलगाड़ी आ गई!' } },
  { act: 'bye', key: 'Bye', word: 'PLACES', hindi: 'हमारे आसपास की जगहें', length: 9500, say: { en: 'Hospital, police station, post office, bank, school, temple, park and railway station. These are the places around us!', hi: 'अस्पताल, पुलिस थाना, डाकघर, बैंक, स्कूल, मंदिर, पार्क और रेलवे स्टेशन। ये हैं हमारे आसपास की जगहें!' } },
];
for (const step of STEPS) step.color = PLACE_COLOURS[step.act] ?? PLACE_COLOURS.title;
STEPS[0].color = PLACE_COLOURS.title;

/** How long a step stays up, in milliseconds, not counting the walk to it; `content:timing` lengthens any its clip outlasts. */
const LENGTH = 8500;

const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);
const ids = (list) => list.map((one) => one.id);
const WALK_TO = (act) => {
  const i = ACTS.indexOf(act);
  if (i <= 0) return 0;
  const [x0, z0] = STOPS[ACTS[i - 1]].stand, [x1, z1] = STOPS[act].stand;
  const long = Math.hypot(x1 - x0, z1 - z0);
  return long < 0.01 ? 0 : long / 1.7 + Math.min(0.7, long / 1.7);
};

for (const s of STEPS) {
  const name = nameAt(s.act, s.key, s.word, s.hindi, s.color);
  objects.push(...name);
  const [x, z] = STOPS[s.act].stand;
  const length = (s.length ?? LENGTH) + Math.round(WALK_TO(s.act) * 1000);
  step(s.say, length, { show: ids(name), stand: `${round(x)} 0 ${round(z)}` });
}

const BUDGET = {
  triangles: 330000,
  drawCalls: 210,
  distinctProps: 30,
  why:
    'A town road is known by its buildings and what stands in front of them: eight places of the lesson, each with its own people and things (a doctor, a policeman, a postman, a post box, a flag, benches, a slide, a temple), six kinds of shop and house down both sides, blocks of flats behind, street lights, and at the far end a platform with its shelters, a railway line and a train of an engine and two coaches (45,000 of the total, shown only in the last two steps). ' +
    'From any one stop only a few places are near; the checker adds every one, and twice over for the sun shadows. The road is long (110 m) and closed on every side, so there are many cheap houses (a few hundred to two thousand triangles each) and so many draw calls.',
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Places around us, as a walk down Station Road, the main road of a small town, one place at a time: "Hello kids!" at one end under PLACES, then HOSPITAL, POLICE STATION, POST OFFICE, BANK, SCHOOL, TEMPLE, PARK and RAILWAY STATION, and the places named again at the end. ' +
    'At each stop the child stands on the other half of the road from the place, so it is seen from the front, its name in solid letters in the air with its Hindi on a card, and something happens there as the voice says what the place is for (placeslife.js): an ambulance comes, a girl waves to the policeman, posts a letter, a woman goes into the bank, children go in at the school gate, the girl joins her hands at the temple and swings in the park, and a train comes in. ' +
    'Covers the sheet\'s LKG GK "Places around us". Words, layout and the place all come from tools/build/places.js; where everything stands is app/src/builders/places-plan.js.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
