#!/usr/bin/env node
/**
 * Lay the "birds and their nests" lesson out as a walk along a rocky path.
 *
 *   node tools/build/birdnests.js     writes app/stages/chattanpath.json
 *                                     and app/lessons/gk-ukg-birds-nests.json
 *
 * Sheet topic UKG G.K. "Birds and their nests". The child walks a path of
 * dry earth and stones at the edge of a village, under a rocky hill, and
 * stops at one nest at a time, the bird at it doing what the voice says:
 *   hello       a nest on a stone post, a sparrow on its rim;
 *   nest        eggs appear in it, one, two, three: a nest is a bird's home;
 *   sparrow     a sparrow flies to the hole in a mud wall with a twig, and goes in;
 *   crow        a crow flies up to its nest of sticks in a neem tree, adds a stick, caws;
 *   weaver      the weaver bird clings to its long woven nest over the pond, weaving;
 *   woodpecker  the woodpecker knocks a hole in a dead tree; chips fly;
 *   tailorbird  the tailorbird sews two leaves into a cup, stitch by stitch;
 *   pigeon      a pigeon walks along an old wall's ledge to its nest, two eggs in it;
 *   eagle       the eagle comes down to its great nest on the cliff top; its chick stretches up;
 *   chicks      the mother sparrow lands at the nest on the boulder; three chicks gape;
 *   bye         never break a nest.
 *
 * The birds are real models with their parts to play (app/src/behaviours/perform.js);
 * the nests and things no model has (the post, the hole in the wall, the
 * weavers' branch and nests, the dead tree and its hole, the sewn leaves,
 * the ledge, the chicks) are app/src/builders/nestlife.js; where everything
 * stands is app/src/builders/nest-plan.js.
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come
 * from raw/translations/. A clip is named after its step, so adding or moving
 * a step means recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, BEATS, BOULDER, CLIFF, CROW_TREE, LEDGE, NEST_COLOURS, PECKS, POST, SPARROW_WALL, STOPS, TAILOR, TRUNK, WEAVER, alongBranch, holeAt, walkSeconds } from '../../app/src/builders/nest-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'gk-ukg-birds-nests';
const STAGE = 'chattanpath';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };
const round = (v) => Number(v.toFixed(3));
const r3 = (v) => v.map(round);
const DEG = Math.PI / 180;

/* ------------------------------------------------------------ the place -- */

const wall = (x, z, turn, wide = 1) => ({ model: need('realmudwall'), position: at(x, 0, z), rotation: `0 ${turn} 0`, scale: `${n3(wide)} 1 1`, contact: false });
const house = (model, x, z, turn, s = 1) => ({ model: need(model), position: at(x, 0, z), rotation: `0 ${turn} 0`, ...(s !== 1 ? { scale: at(s, s, s) } : {}), contact: false });
const rock = (model, x, z, turn, s, more = {}) => ({ model: need(model), position: at(x, more.y ?? 0, z), rotation: `0 ${turn} 0`, scale: at(s, s, s), contact: false, ...(more.shadow === false ? { castShadow: false } : {}) });
const tree = (model, x, z, tall, yaw = 0) => { const s = n3(tall / library[need(model)].height); return { model, position: at(x, 0, z), rotation: `0 ${yaw} 0`, scale: `${s} ${s} ${s}`, contact: false }; };

const props = [
  // The path: trodden earth, paler and stonier than the ground either side.
  { build: 'path', contact: false, castShadow: false, position: '0 0 -34', params: { length: 84, width: 7.5, kerb: 0, surface: 'drymud', repeat: 56, tint: '#a89682' } },
  // The sparrow's wall, and a mud house behind it.
  house('realmudhouse', SPARROW_WALL.x, SPARROW_WALL.z, 0),
  // The crows' neem.
  tree('realneem', CROW_TREE.x, CROW_TREE.z, 8.2, 30),
  // The weavers' tree by the pond, the pond under the branch.
  tree('realmangotree', WEAVER.tree.x, WEAVER.tree.z, 7.4, 60),
  { build: 'waterbody', position: at(WEAVER.pond.x, 0, WEAVER.pond.z), contact: false, castShadow: false, params: { shape: 'pond', radius: WEAVER.pond.radius, stretch: WEAVER.pond.stretch, color: '#2f5a52', mud: '#6b5236', rim: 0.6, trees: 0 } },
  // Rocks along the path, and boulders at the foot of the hill.
  rock('realboulder', -3.6, -5.5, 30, 1.6), rock('realboulder', 5.6, -31.5, 200, 1.4), rock('realboulder', -5.2, -56, 10, 2.4),
  rock('realrocks', 1.6, -22, 40, 1.4, { shadow: false }), rock('realrocks', -1.4, -38.5, 160, 1.2, { shadow: false }), rock('realrocks', 1.2, -58, 90, 1.3, { shadow: false }),
  // The old house whose ledge the pigeons nest on.
  house('realoldhouse', LEDGE.house.x, LEDGE.house.z, 0),
  // The chicks' boulder.
  rock('realboulder', BOULDER.x, BOULDER.z, 40, BOULDER.scale),
  // The cliff at the end, the eagle's nest on its top, and the hill going on either side.
  rock('realcliff', CLIFF.x, CLIFF.z, 0, CLIFF.scale),
  rock('realcliff', 15, -82, 140, 1.9, { shadow: false }), rock('realcliff', -16, -66, 60, 2.0, { shadow: false }),
  rock('realboulder', 11.5, -71, 30, 2.6),
  // The village behind the child, and houses along the right of the path.
  house('realthatchhouse', -5.5, 9.5, 180), house('realmudhouse', 5.5, 10, 200),
  wall(-8.5, 4, 90), wall(8.5, 4, 90),
  house('realthatchhouse', 9.6, -22, -90), house('realoldhouse', 11.0, -36, -90),
  // Further off: more of the rocky hill, closing the left.
  rock('realcliff', -19, -24, 80, 2.0, { shadow: false }), rock('realcliff', -19, -44, 200, 2.2, { shadow: false }),
  tree('realneem', -12, -8, 7.5, 120), tree('realmangotreefar', 14, -55, 7, 0), tree('realmangotreefar', 15, -8, 6.5, 40),
  // The nests and the things only this lesson has (nestlife.js).
  { build: 'nestlife', position: '0 0 0', params: { acts: ACTS.join(' ') }, contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'A path of dry, trodden earth along the foot of a rocky hill at the edge of a village, for the "birds and their nests" lesson, walked from one end to the other: ' +
    'a stone post with a nest on it at the start, a mud wall with a sparrow\'s hole in it, a neem with a crow\'s nest, a pond with weavers\' nests hanging over it from a branch, a dead tree for the woodpecker, a bush where a tailorbird has sewn its nest, an old wall with a pigeons\' ledge, and at the end a cliff with an eagle\'s nest on top and a boulder with chicks in a nest. ' +
    'No grass and no green hills (Manas, 16 December 2026): earth, stone and rock. The sun is low on the child\'s left and a little behind, so each bird throws a clear shadow. ' +
    'WRITTEN BY tools/build/birdnests.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, turn: -116, _comment: 'Dimmed so the sun, not the sky, lights the path: that is what makes a shadow dark.' },
  ground: { color: 'drymud_color.jpg', normal: 'drymud_normal.jpg', rough: 'drymud_rough.jpg', ao: 'drymud_ao.jpg', repeat: 150 },
  sun: { position: '-11 12 6', color: '#fff3e0', intensity: 2.3, _comment: 'Low and to the child\'s left, a little behind.' },
  light: { sky: '#dde7ee', ground: '#a8926e', intensity: 0.28 },
  fog: { color: '#d9dcd8', near: 40, far: 130 },
  shadows: true,
  shadow: { extent: 24, mapSize: 3072, centre: '0 0 -10', contactLift: 0.02 },
  start: { position: '0 1.25 0.2', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------------ the birds -- */

/** How many times life size the birds are shown: near enough, all about two and a half times, so a sparrow is still little and an eagle still big. */
const BIG = 2.6;

/** The pieces of each model's own animation, by what the bird is doing in them. */
const MOVES = {
  sparrow: {
    hop: { clip: 'SKM_Sparrow|SKM_Sparrow|SKM_Sparrow|Sparrow_Jump', speed: 1.1 },
    look: { clip: 'SKM_Sparrow|SKM_Sparrow|SKM_Sparrow|Sparrow_Look', speed: 0.9 },
    bite: { clip: 'SKM_Sparrow|SKM_Sparrow|SKM_Sparrow|Sparrow_Bite', speed: 1.2 },
  },
  crow: {
    fly: { clip: 'root|TakeOff', from: 7.44, to: 8.31, speed: 1.7 },
    flare: { clip: 'root|TakeOff', from: 10.05, to: 10.4, speed: 0.8, once: true },
    look: { clip: 'root|TakeOff', from: 0.2, to: 4.2, speed: 0.9 },
    caw: { clip: 'root|TakeOff', from: 4.55, to: 6.1, speed: 0.95, once: true },
  },
  pigeon: {
    walk: { clip: 'Animation', speed: 1.1 },
    look: { clip: 'Animation', from: 0, to: 0 },
  },
  eagle: {
    fly: { clip: 'motion4', from: 0, to: 3.25, speed: 2.9 },
    soar: { clip: 'motion4', from: 2.15, to: 2.4, speed: 0.12, back: true },
  },
  tailor: { look: { clip: 'Head Turn', speed: 0.8 } },
};

/** Models whose own front is not +z: degrees to add to every way they are turned (found by looking). */
const FLIP = { realsparrow: 180, realsparrow2: -90, realwoodpecker: -90 };

/** A bird or a thing of the lesson, from a model, `s` times its own size, with a part to play. Every `yaw` is the way the bird faces. */
const one = (id, model, s, perform, more = {}) => {
  const flip = FLIP[model] ?? 0;
  const turned = flip ? { ...perform, nose: flip, path: perform.path.map((p) => (p.yaw === undefined ? p : { ...p, yaw: round(p.yaw + flip) })) } : perform;
  return { id, model: need(model), position: at(...perform.path[0].at), scale: at(s, s, s), contact: false, perform: turned, ...more };
};
/** Standing still somewhere, facing a way, doing one move. */
const sitting = (where, yaw, move, more = {}) => ({ play: [{ t: 0, move }], path: [{ t: 0, at: r3(where), yaw, stop: true, ...more }, { t: 1, at: r3(where), yaw, stop: true, ...more }] });

/** Where something held in the beak is, for a bird at `where` turned `yaw` and tipped `pitch` degrees, its beak `fwd` ahead of and `up` above its feet. */
function beakAt(where, yaw, pitch, fwd, up) {
  const p = pitch * DEG, y = yaw * DEG;
  const f = fwd * Math.cos(p) - up * Math.sin(p), u = up * Math.cos(p) + fwd * Math.sin(p);
  return r3([where[0] + Math.sin(y) * f, where[1] + u, where[2] + Math.cos(y) * f]);
}

/** The way from one place to another, in degrees (0 is +z). */
const facing = (from, to) => round(Math.atan2(to[0] - from[0], to[2] - from[2]) / DEG);

const objects = [];
const things = Object.fromEntries(ACTS.map((act) => [act, []]));
const show = (acts, ...list) => {
  for (const o of list) if (!objects.includes(o)) objects.push(o);
  for (const act of acts) things[act].push(...list);
};
const w = (act) => round(walkSeconds(act));

/* 1 and 2. The nest on the post at the start, and the eggs that appear in it. */
const NEST_TOP = POST.high;
const postNest = { id: 'postNest', model: need('realnest'), position: at(POST.x, NEST_TOP, POST.z), rotation: '0 20 0', scale: '2.3 2.3 2.3', contact: false };
const helloSparrow = one('helloSparrow', 'realsparrow2', BIG, { path: sitting([POST.x - 0.32, NEST_TOP + 0.3, POST.z + 0.1], 30).path, calls: 5.6 }, { sound: 'sparrow.mp3' });
const EGG_TALL = 0.12;
const eggScale = n3(EGG_TALL / library[need('realegg')].height);
const egg = (id, dx, dz, t, turn) => ({
  id, model: need('realegg'), position: at(POST.x + dx, NEST_TOP + 0.22, POST.z + dz), scale: `${eggScale} ${eggScale} ${eggScale}`, contact: false,
  perform: { path: [{ t: 0, at: r3([POST.x + dx, NEST_TOP + 0.22, POST.z + dz]), pitch: 80, yaw: turn, size: 0.01, stop: true }, { t, at: r3([POST.x + dx, NEST_TOP + 0.22, POST.z + dz]), pitch: 80, yaw: turn, size: 0.01, stop: true }, { t: t + 0.35, at: r3([POST.x + dx, NEST_TOP + 0.22, POST.z + dz]), pitch: 80, yaw: turn, size: 1, stop: true }] },
});
show(['hello', 'nest'], postNest, helloSparrow);
show(['nest'], egg('egg1', -0.1, 0.05, 2.2, 20), egg('egg2', 0.06, 0.1, 3.0, 70), egg('egg3', 0.02, -0.08, 3.8, 130));

/* 3. The sparrow flies to the hole in the wall with a twig, and goes in. */
{
  const T = w('sparrow');
  const { hole, face } = SPARROW_WALL;
  const lip = [hole.x, hole.y - 0.2, face + 0.16];
  const inside = [hole.x, hole.y - 0.12, face - 0.3];
  const from = [1.8, 3.4, -10.5];
  const into = facing(from, lip);
  const path = [
    { t: 0, at: from, yaw: into },
    { t: round(T * 0.6), at: [0.9, 3.0, -11.6], yaw: into },
    { t: round(T + 1.0), at: [-0.6, 2.3, -12.8], yaw: into },
    { t: round(T + 2.4), at: lip, yaw: 180, stop: true },
    { t: round(T + 4.4), at: lip, yaw: 180, stop: true },
    { t: round(T + 5.2), at: inside, yaw: 180, stop: true, size: 1 },
    { t: round(T + 5.3), at: inside, yaw: 180, stop: true, size: 0.01 },
    { t: round(T + 30), at: inside, yaw: 180, stop: true, size: 0.01 },
  ].map((p) => ({ ...p, at: r3(p.at) }));
  const bird = one('sparrowBird', 'realsparrow', BIG, {
    moves: MOVES.sparrow,
    play: [{ t: 0, move: 'hop' }, { t: round(T + 2.4), move: 'look', fade: 0.3 }, { t: round(T + 4.4), move: 'hop', fade: 0.2 }],
    path, calls: round(T + 3.2),
  }, { sound: 'sparrow.mp3' });
  // The twig, in its beak all the way and in with it.
  const twig = { id: 'sparrowTwig', model: need('cosystick'), position: at(...path[0].at), scale: '0.35 0.35 0.35', contact: false, castShadow: false,
    perform: { path: path.map((p) => ({ t: p.t, at: beakAt(p.at, p.yaw, 0, 0.3, 0.2), yaw: p.yaw + 90, roll: 90, stop: p.stop, ...(p.size !== undefined ? { size: p.size } : {}) })) } };
  show(['sparrow'], bird, twig);
}

/* 4. The crow flies up to its nest of sticks in the neem, puts a stick in it, and caws. */
{
  const T = w('crow');
  const nest = CROW_TREE.nest;
  const crowNest = { id: 'crowNest', model: need('realnest'), position: at(nest[0], nest[1], nest[2]), rotation: '0 70 0', scale: '3.2 2.4 3.2', contact: false };
  const rim = [nest[0] + 0.25, nest[1] + 0.33, nest[2] + 0.32];
  const from = [-3.5, 4.8, -14.5];
  const into = facing(from, rim);
  const path = [
    { t: 0, at: from, yaw: into },
    { t: round(T * 0.7), at: [-1.0, 4.6, -17.8], yaw: into },
    { t: round(T + 1.6), at: [1.9, 4.2, -21.4], yaw: into },
    { t: round(T + 2.8), at: rim, yaw: -40, pitch: -10, stop: true },
    { t: round(T + 3.4), at: rim, yaw: -40, stop: true },
    { t: round(T + 4.0), at: rim, yaw: -150, pitch: -25, stop: true },
    { t: round(T + 4.8), at: rim, yaw: -150, stop: true },
    { t: round(T + 5.6), at: rim, yaw: -20, stop: true },
    { t: round(T + 30), at: rim, yaw: -20, stop: true },
  ].map((p) => ({ ...p, at: r3(p.at) }));
  const crow = one('crowBird', 'realcrow', 2.9, {
    moves: MOVES.crow,
    play: [{ t: 0, move: 'fly' }, { t: round(T + 2.4), move: 'flare', fade: 0.2 }, { t: round(T + 2.9), move: 'look', fade: 0.35 }, { t: round(T + 6.0), move: 'caw' }],
    path, calls: round(T + 6.1),
  }, { sound: 'crow.mp3' });
  // The stick: in its beak on the way, then laid on the nest, where it stays.
  const laid = r3([nest[0] + 0.05, nest[1] + 0.3, nest[2] + 0.15]);
  const stickPath = path.slice(0, 5).map((p) => ({ t: p.t, at: beakAt(p.at, p.yaw, p.pitch ?? 0, 0.42, 0.3), yaw: p.yaw + 90, roll: 90, stop: p.stop }));
  stickPath.push({ t: round(T + 4.0), at: laid, yaw: 30, roll: 90, stop: true }, { t: round(T + 30), at: laid, yaw: 30, roll: 90, stop: true });
  const stick = { id: 'crowStick', model: need('cosystick'), position: at(...stickPath[0].at), scale: '0.7 0.7 0.7', contact: false, castShadow: false, perform: { path: stickPath } };
  show(['crow'], crowNest, crow, stick);
}

/* 5. The weaver bird flies in and clings to its long nest over the pond, weaving. */
{
  const T = w('weaver');
  const k = WEAVER.nests[2];
  const top = alongBranch(k.along);
  const cling = [top[0] + 0.05, top[1] - k.drop - 0.25, top[2] + 0.24];
  const from = [2.6, 3.4, -28.5];
  const into = facing(from, cling);
  const path = [
    { t: 0, at: from, yaw: into },
    { t: round(T * 0.7), at: [1.4, 3.6, -29.8], yaw: into },
    { t: round(T + 1.4), at: [0.4, 3.0, -31.1], yaw: into },
    { t: round(T + 2.4), at: cling, yaw: 180, pitch: 50, stop: true },
    { t: round(T + 30), at: cling, yaw: 180, pitch: 50, stop: true },
  ].map((p) => ({ ...p, at: r3(p.at) }));
  const weaver = one('weaverBird', 'realsparrow', BIG, {
    moves: MOVES.sparrow,
    play: [{ t: 0, move: 'hop' }, { t: round(T + 2.4), move: 'bite', fade: 0.3 }],
    path, tint: [1.45, 1.25, 0.45], calls: round(T + 6.4),
  }, { sound: 'sparrow.mp3' });
  show(['weaver'], weaver);
}

/* 6. The woodpecker hops up the dead tree to its hole and knocks, knock-knock-knock. */
{
  const T = w('woodpecker');
  const { at: hole, out } = holeAt();
  const ox = out[0], oz = out[1];
  const yaw = round(Math.atan2(-ox, -oz) / DEG); // facing into the tree
  // Beside the hole, a little to the child's side of it, so the hole shows; its beak reaches the hole's edge.
  const side = 0.1;
  const cling = (y, back = 0.13) => [hole[0] + ox * back + oz * side, y, hole[2] + oz * back - ox * side];
  const path = [
    { t: 0, at: cling(1.2), yaw, pitch: 0, stop: true },
    { t: round(T + 0.2), at: cling(1.2), yaw, pitch: 0, stop: true },
    { t: round(T + 0.5), at: cling(1.55), yaw, pitch: 0, stop: true },
    { t: round(T + 0.8), at: cling(1.9), yaw, pitch: 0, stop: true },
    { t: round(T + 1.1), at: cling(hole[1] - 0.42), yaw, pitch: 0, stop: true },
  ];
  // Each knock: the head and body go in and the nose down, and back.
  for (const [from, to] of BEATS.peck) {
    for (let s = from; s < to - 0.001; s += 1 / PECKS) {
      path.push({ t: round(T + s), at: cling(hole[1] - 0.42, 0.13), yaw, pitch: 0, stop: true });
      path.push({ t: round(T + s + 0.5 / PECKS), at: cling(hole[1] - 0.42, 0.07), yaw, pitch: -16, stop: true });
    }
    path.push({ t: round(T + to), at: cling(hole[1] - 0.42), yaw, pitch: 0, stop: true });
  }
  path.push({ t: round(T + 9), at: cling(hole[1] - 0.42), yaw: yaw + 25, pitch: 0, stop: true });
  path.push({ t: round(T + 30), at: cling(hole[1] - 0.42), yaw: yaw + 25, pitch: 0, stop: true });
  const bird = one('woodpecker', 'realwoodpecker', BIG * 1.25, { path: path.map((p) => ({ ...p, at: r3(p.at) })) });
  show(['woodpecker'], bird);
}

/* 7. The tailorbird on the rim of its sewn cup, pushing the stitches through with its beak. */
{
  const T = w('tailorbird');
  const [nx, ny, nz] = TAILOR.nest;
  const rim = [nx + 0.14, ny + 0.27, nz + 0.12];
  const from = [nx + 0.75, ny + 0.75, nz + 0.45];
  const path = [
    { t: 0, at: from, yaw: -120, stop: true },
    { t: round(T + 0.4), at: from, yaw: -120, stop: true },
    { t: round(T + 1.2), at: rim, yaw: -150, arc: 0.25, stop: true },
  ];
  const [s0, s1] = BEATS.stitch;
  const each = (s1 - s0) / 7;
  for (let i = 0; i < 7; i += 1) {
    const t = s0 + each * i;
    path.push({ t: round(T + t), at: rim, yaw: -150, pitch: 0, stop: true });
    path.push({ t: round(T + t + each * 0.5), at: rim, yaw: -170, pitch: -45, stop: true });
  }
  path.push({ t: round(T + s1 + 0.3), at: rim, yaw: -150, stop: true }, { t: round(T + 30), at: rim, yaw: -150, stop: true });
  const bird = one('tailorBird', 'realtailorbird', BIG * 1.3, { moves: MOVES.tailor, play: [{ t: 0, move: 'look' }], path: path.map((p) => ({ ...p, at: r3(p.at) })), tint: [0.9, 1.15, 0.7] });
  show(['tailorbird'], bird);
}

/* 8. A pigeon walks along the old wall's ledge to its nest with two eggs in it, and sits on them. */
{
  const T = w('pigeon');
  const { x, z, high, out } = LEDGE;
  const nestAt = [x + 0.55, high, z + out / 2];
  const pigeonNest = { id: 'pigeonNest', model: need('realnest'), position: at(...nestAt), rotation: '0 10 0', scale: '1.9 1.0 1.9', contact: false };
  const eggs = [[-0.06, 0.03], [0.07, -0.02]].map(([dx, dz], i) => ({ id: `pigeonEgg${i + 1}`, model: need('realegg'), position: at(nestAt[0] + dx, high + 0.1, nestAt[2] + dz), rotation: `80 ${40 + i * 60} 0`, scale: `${eggScale} ${eggScale} ${eggScale}`, contact: false }));
  const walkFrom = [x - 1.15, high, z + out / 2 + 0.02];
  const sit = [nestAt[0], high + 0.06, nestAt[2] + 0.02];
  const path = [
    { t: 0, at: walkFrom, yaw: 90, stop: true },
    { t: round(T + 0.5), at: walkFrom, yaw: 90, stop: true },
    { t: round(T + 3.4), at: [nestAt[0] - 0.05, high, nestAt[2] + 0.02], yaw: 90, stop: true },
    { t: round(T + 4.2), at: sit, yaw: 20, stop: true },
    { t: round(T + 30), at: sit, yaw: 20, stop: true },
  ].map((p) => ({ ...p, at: r3(p.at) }));
  const bird = one('pigeonBird', 'realpigeon2', 2.3, {
    moves: MOVES.pigeon, play: [{ t: 0, move: 'look' }, { t: round(T + 0.5), move: 'walk', fade: 0.2 }, { t: round(T + 3.6), move: 'look', fade: 0.4 }], path, calls: round(T + 6.5),
  }, { sound: 'pigeon.mp3' });
  // Its mate, sitting at the other end of the ledge.
  const mate = one('pigeonMate', 'realpigeon2', 2.3, { moves: MOVES.pigeon, ...sitting([x + 1.15, high, z + out / 2], -60, 'look') });
  show(['pigeon'], pigeonNest, ...eggs, bird, mate);
}

/* 9. The eagle comes down out of the sky to its great nest on the cliff top. */
{
  const T = w('eagle');
  const nest = CLIFF.nest;
  const eagleNest = { id: 'eagleNest', model: need('realnest'), position: at(...nest), rotation: '0 0 0', scale: '6 3.6 6', contact: false };
  const lands = BEATS.eagle.lands;
  const perch = [nest[0] - 0.55, nest[1] + 0.45, nest[2] + 0.3];
  const path = [
    { t: 0, at: [12, 13, -60] },
    { t: round(T * 0.5), at: [8, 12, -64] },
    { t: round(T + 1.0), at: [3, 10.5, -70] },
    { t: round(T + 2.6), at: [-4, 8.5, -71] },
    { t: round(T + lands - 0.6), at: [perch[0] + 1.2, perch[1] + 1.0, perch[2] + 1.4] },
    { t: round(T + lands), at: perch, yaw: 40, stop: true },
    { t: round(T + 30), at: perch, yaw: 40, stop: true },
  ].map((p) => ({ ...p, at: r3(p.at) }));
  const eagle = one('eagleBird', 'realeagle', 2, { moves: MOVES.eagle, play: [{ t: 0, move: 'soar' }, { t: round(T + lands - 1.6), move: 'fly', fade: 0.3 }, { t: round(T + lands + 0.4), move: 'soar', fade: 0.5 }], path, bank: 0.5 });
  show(['eagle'], eagleNest, eagle);
  // On the last two steps it circles high over the cliff.
  const ring = [];
  for (let i = 0; i <= 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    ring.push({ t: round(i * 1.5), at: r3([CLIFF.x + 2 + Math.sin(a) * 7, 12 + Math.sin(a * 2) * 0.6, CLIFF.z + 5 + Math.cos(a) * 6]) });
  }
  const high = one('eagleHigh', 'realeagle', 2, { moves: MOVES.eagle, play: [{ t: 0, move: 'soar' }], path: ring, loop: [0, 18], bank: 0.6 });
  show(['chicks', 'bye'], eagleNest, high);
}

/* 10 and 11. The mother sparrow comes to the nest on the boulder, and her chicks gape for food. */
{
  const T = w('chicks');
  const nest = BOULDER.nest;
  const chickNest = { id: 'chickNest', model: need('realnest'), position: at(...nest), rotation: '0 50 0', scale: '2.3 2.3 2.3', contact: false };
  const rim = [nest[0] - 0.38, nest[1] + 0.3, nest[2] + 0.15];
  const { lands } = BEATS.feed;
  const from = [nest[0] - 2.6, nest[1] + 2.2, nest[2] + 1.2];
  const into = facing(from, rim);
  const path = [
    { t: 0, at: from, yaw: into, stop: true },
    { t: round(T + 1.0), at: from, yaw: into, stop: true },
    { t: round(T + lands), at: rim, yaw: 100, arc: 0.6, stop: true },
    { t: round(T + lands + 0.6), at: rim, yaw: 100, stop: true },
    { t: round(T + lands + 1.4), at: rim, yaw: 100, pitch: -30, stop: true },
    { t: round(T + lands + 2.2), at: rim, yaw: 100, stop: true },
    { t: round(T + lands + 3.0), at: rim, yaw: 120, pitch: -30, stop: true },
    { t: round(T + lands + 3.8), at: rim, yaw: 100, stop: true },
    { t: round(T + 30), at: rim, yaw: 100, stop: true },
  ].map((p) => ({ ...p, at: r3(p.at) }));
  // She flies in as the model with its wings out, and as she lands she is the one with them folded:
  // the two are one bird, each shown only for its half (a size of nothing hides the other).
  const landed = round(T + lands);
  const flying = path.map((p) => (p.t < landed ? p : { ...p, size: 0.01 }));
  flying.splice(flying.findIndex((p) => p.t >= landed), 0, { t: round(landed - 0.02), at: rim, yaw: 100, stop: true, size: 1 });
  const flyer = one('motherFlying', 'realsparrow', BIG, {
    moves: MOVES.sparrow, play: [{ t: 0, move: 'look' }, { t: round(T + 1.0), move: 'hop', fade: 0.2 }], path: flying,
  });
  const sat = path.map((p) => (p.t < landed ? { ...p, at: rim, size: 0.01 } : { ...p, size: 1 }));
  sat.splice(sat.findIndex((p) => p.t >= landed), 0, { t: round(landed - 0.02), at: rim, yaw: 100, stop: true, size: 0.01 });
  const mother = one('motherSparrow', 'realsparrow2', BIG, { path: sat, calls: round(T + lands + 4) }, { sound: 'sparrow.mp3' });
  const resting = one('byeSparrow', 'realsparrow2', BIG, { path: sitting(rim, 100).path, calls: 5 }, { sound: 'sparrow.mp3' });
  show(['chicks'], chickNest, flyer, mother);
  show(['bye'], chickNest, resting);
}

/* ------------------------------------------------------------ the steps -- */

const STEPS = [
  { act: 'hello', key: 'Title', word: 'NESTS', hindi: 'घोंसले', length: 8000, say: { en: 'Hello kids! Let us walk along the path and see where birds make their homes.', hi: 'नमस्ते बच्चो! चलो रास्ते पर चलें और देखें कि पक्षी अपना घर कहाँ बनाते हैं।' } },
  { act: 'nest', key: 'Nest', word: 'NEST', hindi: 'घोंसला', length: 9000, say: { en: 'This is a nest. A nest is a bird\'s home. Birds lay their eggs in it.', hi: 'यह घोंसला है। घोंसला पक्षी का घर है। पक्षी इसमें अंडे देते हैं।' } },
  { act: 'sparrow', key: 'Sparrow', word: 'SPARROW', hindi: 'गौरैया', length: 8500, say: { en: 'The sparrow makes its nest in a hole in the wall. It brings twigs and straw.', hi: 'गौरैया दीवार के छेद में घोंसला बनाती है। वह तिनके लाती है।' } },
  { act: 'crow', key: 'Crow', word: 'CROW', hindi: 'कौआ', length: 9000, say: { en: 'The crow makes its nest of sticks, high up in a tree.', hi: 'कौआ पेड़ पर ऊँचाई पर लकड़ियों से घोंसला बनाता है।' } },
  { act: 'weaver', key: 'Weaver', word: 'WEAVER BIRD', hindi: 'बया', length: 9000, say: { en: 'The weaver bird weaves a long nest of grass. It hangs from a branch.', hi: 'बया घास से लंबा घोंसला बुनती है। यह डाल से लटकता है।' } },
  { act: 'woodpecker', key: 'Woodpecker', word: 'WOODPECKER', hindi: 'कठफोड़वा', length: 9000, say: { en: 'The woodpecker pecks a hole in a tree. Tap, tap, tap! The hole is its nest.', hi: 'कठफोड़वा पेड़ में छेद करता है। ठक, ठक, ठक! यह छेद उसका घोंसला है।' } },
  { act: 'tailorbird', key: 'Tailor', word: 'TAILORBIRD', hindi: 'दर्जिन चिड़िया', length: 9000, say: { en: 'The tailorbird sews leaves together with its beak, to make its nest.', hi: 'दर्जिन चिड़िया अपनी चोंच से पत्तों को सिलकर घोंसला बनाती है।' } },
  { act: 'pigeon', key: 'Pigeon', word: 'PIGEON', hindi: 'कबूतर', length: 9000, say: { en: 'The pigeon makes its nest on a ledge of an old building.', hi: 'कबूतर पुरानी इमारत की मुँडेर पर घोंसला बनाता है।' } },
  { act: 'eagle', key: 'Eagle', word: 'EAGLE', hindi: 'चील', length: 9500, say: { en: 'The eagle makes a very big nest, high up on a cliff.', hi: 'चील ऊँची चट्टान पर बहुत बड़ा घोंसला बनाती है।' } },
  { act: 'chicks', key: 'Chicks', word: 'CHICKS', hindi: 'चूज़े', length: 10000, say: { en: 'Baby birds come out of the eggs. The mother bird brings them food.', hi: 'अंडों से छोटे बच्चे निकलते हैं। माँ चिड़िया उनके लिए खाना लाती है।' } },
  { act: 'bye', key: 'Bye', word: 'NESTS', hindi: 'घोंसले', length: 9000, say: { en: 'Birds work hard to make their nests. Never break a bird\'s nest!', hi: 'पक्षी मेहनत से घोंसला बनाते हैं। कभी किसी का घोंसला मत तोड़ना!' } },
];
if (STEPS.map((s) => s.act).join(' ') !== ACTS.join(' ')) throw new Error('The steps here and ACTS in nest-plan.js are not in the same order.');

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);

/** A name hangs in the air ahead of the child at each stop, over what they are looking at. */
// Further off and smaller than it first was (3.3 m away and 3.2 m wide, it filled half the view and hid the tree or the wall it named).
const WHERE = { word: { x: 0, y: 3.2, z: -4.8, most: 0.4, widest: 2.3 }, hindi: { y: 2.76, height: 0.3 } };
/** How much further to the side a name hangs than nest-plan.js says, now that it hangs further off. */
const ASIDE = 1.45;
/** At the boulder the plan hangs the name to the left, and now that names hang further off that put it behind the cliff: only its last letters showed. Here it hangs over the nest, in the open sky. */
const OWN_ASIDE = { chicks: 0.5, bye: 0.5 };
const sign = signs(font, WHERE);
const { steps, add: step } = stepsFor(LESSON, tables, old);
for (const s of STEPS) {
  const [x, z] = STOPS[s.act].stand;
  const name = sign(s.key, s.word, s.hindi, NEST_COLOURS[s.act === 'bye' || s.act === 'hello' ? 'title' : s.act], { x: x + (OWN_ASIDE[s.act] ?? (STOPS[s.act].nameAside ?? 0) * ASIDE), z });
  // Thin letters: a name a few steps away with letters as deep as they are tall reads as a row of blocks.
  for (const o of name) if (o.build === 'letter3d') o.params.depth = 0.1;
  for (const o of name) if (!objects.some((have) => have.id === o.id)) objects.push(o);
  const length = s.length + Math.round(w(s.act) * 1000);
  step(s.say, length, { show: [...name.map((o) => o.id), ...things[s.act].map((o) => o.id)], stand: `${round(x)} 0 ${round(z)}` });
}

const BUDGET = {
  triangles: 380000,
  drawCalls: 190,
  distinctProps: 16,
  why:
    'A rocky path at a village\'s edge is known by its rocks, its trees and its houses: a neem and a mango for the nests, a cliff and its rocks, boulders, mud walls, mud, thatched and old houses, and the pond. ' +
    'Each stop shows one or two birds and one nest; the checker adds every bird and nest of every stop at once and doubles them for shadows. Measured in the browser, the most any step draws is about 141,000 triangles (the start, shadows included). ' +
    'Not in the sum, because built and not placed: the post, the hole in the wall, the weavers\' branch and four nests, the dead tree, the sewn leaves, the ledge wall and the chicks (nestlife.js, about 12,000 triangles).',
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Birds and their nests, as a walk along a rocky path at the edge of a village. "Hello kids!" at a nest on a stone post (NESTS); then NEST (eggs appear in it), SPARROW (to a hole in a mud wall with a twig), CROW (a nest of sticks in a neem), WEAVER BIRD (long woven nests hanging over a pond), ' +
    'WOODPECKER (knocks a hole in a dead tree), TAILORBIRD (sews leaves into a cup), PIGEON (a nest on an old wall\'s ledge), EAGLE (a great nest on the cliff top), CHICKS (the mother brings food, the chicks gape) and NESTS (never break a nest). ' +
    'Sheet topic UKG G.K. "Birds and their nests". At each stop the bird does what the voice says; the nests and the things no model has are nestlife.js. ' +
    'Words, layout and the place come from tools/build/birdnests.js; where everything stands is app/src/builders/nest-plan.js.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
