#!/usr/bin/env node
/**
 * The Hare and the Tortoise (खरगोश और कछुआ), told in STORY MODE: a race along
 * a path that winds through a picture-book farm, with the child walked along
 * it from scene to scene, beside the tortoise all the way.
 *
 *   node tools/build/storyharetortoise.js    rewrites app/stages/daudpath.json
 *                                            and app/lessons/eng-lkg-story-hare-tortoise.json
 *
 * Manas, 21 December 2026: "it should be in the story mode so student can see
 * that", in "the soft picture-book look of the cosy farm walk, with the child
 * walking along the race"; and then: "it should be like student can able to
 * see the tortoise", and "it should be look like cool and story telling". So:
 *
 * THE FIRST RULE: the child sees the tortoise, whole and close, in every
 * step. He walks in the lane on the child's side of the path, about three
 * metres from them when he is in front of where they stand and never more
 * than five; nothing stands between him and the child (no grass, no fence, no
 * flowers); and the path is laid so that even while the story is about the
 * hare, the tortoise is in the picture. He walks slowly (a quarter of a metre
 * a second) and never stops, so the whole race is short enough to stay close to.
 *
 * The place (`daudpath`) is a farm in the look of the cosy farm
 * (tools/build/khet.js: the same drawn sky and ground, the same picture-book
 * models and light). The race path comes down from the barn, passes the START
 * line (bunting, balloons), swings away round a bend and back, passes a BALE
 * of hay, and runs straight on over the FINISH line (a chequered line, a red
 * ribbon, bunting, balloons), where the farm animals wait.
 *
 * The child always looks the same way (the land slides, it is never turned:
 * app/src/behaviours/travel.js). Three places to stand, each with the path
 * about three metres ahead and the race going from their left to their right:
 *
 *   A  the start line   steps 1 to 4: hello, the boast, "let us have a race", go!
 *   B  the bale         steps 5 and 6: the child WALKS here along the race while
 *                       the tortoise plods round the bend in front of them; the
 *                       hare hops up on a bale by the track, lies down and sleeps
 *                       (eyes shut, Z z z); the tortoise comes down to the child and past him
 *   C  the finish line  steps 7 to 10: the child walks on beside the tortoise; he
 *                       crosses the line with the hare still asleep in the same
 *                       picture; the hare wakes and runs, too late; the cheering;
 *                       the moral
 *
 * Both moves are walks (A to B about four and a half metres, B to C about four). The
 * voice waits until the child has arrived (lesson-sync.js), so a step that
 * opens with a walk is that much longer and its parts begin that much later.
 *
 * Told in the story pattern of tools/build/storycrow.js: the title and
 * "Hello kids!" first, then one beat of the story a step with its key word in
 * solid letters and its Hindi on a card, the animals acting the beat while
 * the voice tells it, and the moral last. The ten sentences are the lesson's
 * own, word for word, so every recorded clip still belongs to its step.
 *
 * Sizes: both are picture-book big, so they read from three metres on a
 * classroom screen as well as in a headset. Side by side the hare stands
 * three times as high as the tortoise and is a third longer, as a hare is.
 *
 * The touches that make it a told story: a title scene with the two of them
 * face to face; the hare's chest out and his hops of laughter; dust at his
 * heels when he dashes (builders/racefarm.js); the tortoise breaking the
 * ribbon; the farm animals hopping and paper flying when he wins.
 * Each animal's part is a score in seconds from the start of its
 * step (`perform`). If a recorded line runs longer, `npm run content:timing`
 * lengthens the step; move the beats, not the words.
 *
 * The sheet asked for: LKG English "Story: The Hare and the Tortoise", and
 * Hindi "कहानी: खरगोश और कछुआ".
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-lkg-story-hare-tortoise';
const STAGE = 'daudpath';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };
const round = (v) => Number(v.toFixed(3));
const TINY = 0.0001;
const DEG = Math.PI / 180;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);

/** The same farm every time: a stand-in for chance that always gives the same numbers. */
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const random = seeded(20261221);
const between = (a, b) => a + random() * (b - a);

/* ------------------------------------------------------- the track -- */

/**
 * The middle of the race path, as places it passes through (x, z), joined by
 * one smooth line. It comes down from the barn, runs left to right in front
 * of the child at the START, swings away round a bend and back towards the
 * child, then runs straight, left to right, past the hare's BALE and over the
 * FINISH line, and winds away between the fields.
 *
 * The bend is why the tortoise is never lost: after "go!" he walks away into
 * it still in front of the child at the start, and from the bale the child
 * looks straight at it and sees him coming all the way. It is kept shallow
 * (under three metres deep) so that he is never far.
 */
const KNOTS = [
  [-12.5, -15.5], [-8.5, -10.2], [-4.8, -5.6], [-1.8, -3.5],
  [1.0, -3.1], // in front of the start
  [2.6, -3.6], [3.2, -4.5], [3.6, -5.4],
  [4.4, -5.9], // the top of the bend
  [5.2, -5.4], [5.6, -4.8],
  [6.3, -4.4], // where the straight to the finish begins: the hare's bale is a little way along it
  [8.5, -4.4], [10.5, -4.4], [12.5, -4.5], // the finish is on this straight
  [14.2, -5.3], [15.6, -7.0], [16.6, -9.8], [17.4, -13], [17.9, -17.5], [19.8, -22.5], [24.5, -26.5], [31, -28.5],
];

/** The smooth line through those places (the same kind the ground's path is drawn with), as many short pieces. */
function through(points, per = 14) {
  const mirror = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]];
  const P = [mirror(points[0], points[1]), ...points, mirror(points[points.length - 1], points[points.length - 2])];
  const gap = (a, b) => Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1]));
  const out = [];
  for (let i = 1; i < P.length - 2; i += 1) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    const t0 = 0, t1 = t0 + gap(p0, p1), t2 = t1 + gap(p1, p2), t3 = t2 + gap(p2, p3);
    for (let k = 0; k < per; k += 1) {
      const t = t1 + ((t2 - t1) * k) / per;
      const mix = (a, b, ta, tb) => [a[0] + ((b[0] - a[0]) * (t - ta)) / (tb - ta), a[1] + ((b[1] - a[1]) * (t - ta)) / (tb - ta)];
      const a1 = mix(p0, p1, t0, t1), a2 = mix(p1, p2, t1, t2), a3 = mix(p2, p3, t2, t3);
      out.push(mix(mix(a1, a2, t0, t2), mix(a2, a3, t1, t3), t1, t2));
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** Every short piece of the path: where it is, and how many metres along the path from the start line (`s`). */
const TRACK = through(KNOTS).map(([x, z]) => ({ x, z, s: 0 }));
for (let i = 1; i < TRACK.length; i += 1) TRACK[i].s = TRACK[i - 1].s + Math.hypot(TRACK[i].x - TRACK[i - 1].x, TRACK[i].z - TRACK[i - 1].z);
const nearest = (x, z) => TRACK.reduce((best, p) => (Math.hypot(p.x - x, p.z - z) < Math.hypot(best.x - x, best.z - z) ? p : best));
{
  // The start line is a little way past the place in front of the start, where the path has begun to turn away:
  // the flags over it are then seen from the side, not end on.
  const zero = nearest(1.0, -3.1).s + 1.0;
  for (const p of TRACK) p.s -= zero;
}
const sNear = (x, z) => nearest(x, z).s;
/** How far a place is from the middle of the path. */
const offTrack = (x, z) => { const p = nearest(x, z); return Math.hypot(p.x - x, p.z - z); };

/** The middle of the path `s` metres along it. */
function middle(s) {
  let i = TRACK.findIndex((p) => p.s >= s);
  if (i < 0) i = TRACK.length - 1;
  if (i === 0) i = 1;
  const a = TRACK[i - 1], b = TRACK[i];
  const k = clamp01((s - a.s) / (b.s - a.s));
  return [a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k];
}
/** The way the path is going there, as a unit step (x, z). */
function going(s) {
  const [ax, az] = middle(s - 0.25);
  const [bx, bz] = middle(s + 0.25);
  const long = Math.hypot(bx - ax, bz - az) || 1;
  return [(bx - ax) / long, (bz - az) / long];
}
/**
 * A place `s` metres along the path from the start line and `side` metres to
 * the runner's RIGHT of its middle. Where the path runs left to right in
 * front of the child, the runner's right is the child's side.
 */
function onTrack(s, side = 0, y = 0) {
  const [x, z] = middle(s);
  const [gx, gz] = going(s);
  return [round(x - gz * side), y, round(z + gx * side)];
}
/** Which way a runner faces there, in degrees (0 faces the child, 90 is to their right). */
const heading = (s) => { const [gx, gz] = going(s); return round(Math.atan2(gx, gz) / DEG); };
/** The way from one place to another, as a yaw. */
const towards = (from, to) => round(Math.atan2(to[0] - from[0], to[2] - from[2]) / DEG);
const spot = ([x, y, z]) => at(x, y, z);
const far = (p, q) => Math.hypot(p[0] - q[0], p[2] - q[2]);

/** The two lanes: the tortoise's on the child's side of the path, the hare's on the far side. */
const TLANE = 0.45;
const HLANE = -0.55;

/** The child's eyes are this far from the middle of the path at each place they stand (and 0.2 m in front of the stand itself). */
const EYE = 3.55;
/** The place to stand to have the path at `s` straight ahead. */
const standBy = (s) => { const [x, z] = middle(s); return [round(x), 0, round(z + EYE - 0.2)]; };
/** Where the child's eyes are at a stand. */
const eyes = (stand) => [stand[0], 1.25, stand[2] + 0.2];

/**
 * The tortoise never stops. From "go!" he walks at one slow pace, and where
 * he is at any moment of the race is a plain sum; the haystack and the finish
 * line are put where that sum has him at the right moment of the telling.
 */
const PACE = 0.25;

/* ------------------------------------------------- the race's clock -- */

/** "Go!" is this many seconds into the race step. */
const GO = 2.1;
/** Where the two of them stand behind the start line (metres along the path; the line is 0). */
const HHOME = -0.95;
const THOME = -0.5;

/** How long a walk of the child's takes (travel.js: 1.7 m a second, 0.7 s to get going and to stop). */
const walkLong = (from, to) => round(far(from, to) / 1.7 + 0.7 + 0.25);

/** How long each step stays up before its walk is added, in seconds: what each had before this rebuild. */
const HAD = { hello: 9, fast: 11, slow: 10, race: 9.5, sleep: 13, steady: 11, finish: 9, wake: 10.5, win: 9, moral: 10 };

/** Where the tortoise is (metres along the path) that many seconds after "go!". */
const plodded = (since) => THOME + PACE * since;
/** Seconds since "go!" at the start of the sleep, the steady and the finish steps. */
const SINCE = { sleep: HAD.race - GO };

/** The first of the three places the child stands: the start line. */
const A = standBy(-0.25);

/**
 * The hare's bed is a bale at the far edge of the path, at the place the
 * tortoise is level with 5 seconds into the step that says he walked on
 * "past the sleeping hare". The child stands a metre short of it. That step
 * comes after the walk there, whose length depends on where it is: worked
 * out by going round a few times.
 */
const PASS_AFTER = 5;
let S_BED = 7;
let B = standBy(S_BED - 0.7);
let WALK = walkLong(A, B);
for (let k = 0; k < 6; k += 1) {
  SINCE.steady = SINCE.sleep + HAD.sleep + WALK;
  S_BED = round(plodded(SINCE.steady + PASS_AFTER));
  B = standBy(S_BED - 0.7);
  WALK = walkLong(A, B);
}
SINCE.steady = SINCE.sleep + HAD.sleep + WALK;
SINCE.finish = SINCE.steady + HAD.steady;
/** The place in front of the second stand. */
const S_HAY = S_BED - 0.7;

/**
 * The finish line is where the tortoise's nose is 3.9 seconds after the voice
 * of the finish step begins ("…and he reached the finish line!"). That step
 * opens with the walk to the finish: worked out the same way.
 */
const NOSE = 0.47;
const OVER_AFTER = 3.9;
let S_FINISH = S_BED + 3.5;
let C = standBy(S_FINISH - 0.3);
let WALK2 = walkLong(B, C);
for (let k = 0; k < 6; k += 1) {
  S_FINISH = round(plodded(SINCE.finish + WALK2 + OVER_AFTER) + NOSE);
  C = standBy(S_FINISH - 0.3);
  WALK2 = walkLong(B, C);
}
if (far(A, B) > 13.5 || far(B, C) > 13.5) throw new Error('too far to walk: travel.js cuts over 14 m');

/** How long each step stays up, in ms. `content:timing` lengthens any its clip outlasts. */
const LENGTH = Object.fromEntries(Object.entries(HAD).map(([name, had]) => [name, Math.round((had + (name === 'sleep' ? WALK : name === 'finish' ? WALK2 : 0)) * 1000)]));

/* -------------------------------------------------------- the farm -- */

const props = [];

/** One model as a prop of the farm. */
const prop = (model, x, z, more = {}) => {
  const p = { model: need(model), position: at(x, 0, z) };
  if (more.turn) p.rotation = `0 ${round(more.turn)} 0`;
  if (more.grown) p.scale = at(more.grown, more.grown, more.grown);
  if (more.castShadow === false) p.castShadow = false;
  return p;
};

/** One model stood in many places with one draw (builders/cosyfarm.js): `spots` is a list of [x, z, grown, turned]. */
const planted = (model, spots, castShadow = true) => ({
  build: 'planted', position: '0 0 0', contact: false, castShadow,
  params: { model: need(model), spots: spots.map(([x, z, grown = 1, turn = 0]) => `${round(x)} ${round(z)} ${round(grown)} ${Math.round(turn)}`).join(', ') },
});

/** A field of one crop: rows between `x0` and `x1`, from `z0` back to `z1`. */
function field(model, x0, x1, z0, z1, gapX, gapZ, grown) {
  const spots = [];
  for (let x = x0 + 0.5; x <= x1 - 0.5 + 1e-6; x += gapX) {
    for (let z = z0 - 0.5; z >= z1 + 0.5 - 1e-6; z -= gapZ) {
      spots.push([x + between(-0.12, 0.12), z + between(-0.15, 0.15), grown * between(0.88, 1.12), between(0, 360)]);
    }
  }
  return { model, spots, soil: [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z0 - z1], box: [x0, x1, z1, z0] };
}

/** The fields the path goes by: pumpkins behind the start, corn behind the bend, wheat behind the pond, tomatoes beyond the finish. */
const FIELDS = [
  field('cosypumpkin', -2.8, 1.6, -7.6, -11.6, 1.9, 1.9, 1.5),
  field('cosycorn', 2.8, 8.6, -8.8, -14.6, 1.5, 1.35, 1.25),
  field('cosywheat', 9.8, 15.6, -14.6, -20, 0.8, 0.75, 1.35),
  field('cosytomato', 20.6, 26, -7.6, -13.4, 1.6, 1.5, 1.2),
];

/** The duck pond, behind the finish. */
const POND = { x: 12.9, z: -10.6, radius: 1.9, stretch: 1.3 };

/** The barn the path comes down from. */
const BARN = { x: -14, z: -21.5, grown: 1.4, turn: 28 };

const inBox = (x, z, [x0, x1, z0, z1], margin = 0) => x > x0 - margin && x < x1 + margin && z > z0 - margin && z < z1 + margin;
const inPond = (x, z, margin = 0) => ((x - POND.x) / (POND.radius * POND.stretch + margin)) ** 2 + ((z - POND.z) / (POND.radius + margin)) ** 2 < 1;
const taken = (x, z, margin = 0) => FIELDS.some((f) => inBox(x, z, f.box, margin)) || inPond(x, z, margin + 0.4)
  || Math.hypot(x - BARN.x, z - BARN.z) < 8 + margin;

/** The bale the hare naps on, at the far edge of the path; and the haystack behind it, a little back down the path so that the sleeper has green fields behind him, not hay. */
const BALE = onTrack(S_BED, -1.85);
const BALE_HIGH = 0.7;
const HAY = onTrack(S_BED - 3.6, -3.3);

/** How near a place is to the line from `a` to `b` (x, z). */
function offLine([px, pz], [ax, az], [bx, bz]) {
  const dx = bx - ax, dz = bz - az;
  const k = clamp01(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1));
  return Math.hypot(px - ax - dx * k, pz - az - dz * k);
}
/**
 * THE FIRST RULE, for the ground: nothing grows between the child and the
 * race. A tuft of grass or a flower is as tall as the tortoise, so none may
 * stand on any line from where the child's eyes are (at a stand, or on a
 * walk between two) to any part of the path the story is played on.
 */
const LOOKS_FROM = [];
{
  const stands = [eyes(A), eyes(B), eyes(C)];
  for (let i = 0; i + 1 < stands.length; i += 1) {
    for (let k = 0; k < 4; k += 1) LOOKS_FROM.push([stands[i][0] + ((stands[i + 1][0] - stands[i][0]) * k) / 4, stands[i][2] + ((stands[i + 1][2] - stands[i][2]) * k) / 4]);
  }
  LOOKS_FROM.push([stands[2][0], stands[2][2]]);
}
const PLAYED = [];
for (let s = -3; s <= S_FINISH + 5; s += 0.5) PLAYED.push(middle(s));
const inSight = (x, z, clear = 0.55) => LOOKS_FROM.some((eye) => Math.hypot(eye[0] - x, eye[1] - z) < 2 || PLAYED.some((on) => offLine([x, z], eye, on) < clear));

// The sky and the ground, drawn (builders/cosyfarm.js); the path is the race path.
props.push(
  { build: 'cosysky', position: '0 0 0', contact: false, castShadow: false, params: {} },
  {
    build: 'cosyground', position: '0 0 0', contact: false, castShadow: false,
    params: {
      path: TRACK.filter((_, i) => i % 3 === 0 || i === TRACK.length - 1).map((p) => `${round(p.x)} ${round(p.z)}`).join(', '), pathWide: 2,
      pathColor: '#e9c98e', pathEdge: '#cfa868',
      plots: FIELDS.map(({ soil }) => soil.map(round).join(' ')).join(', '),
      middle: -14,
    },
    _comment: 'The grass, the race path (from the barn, past the start, round the bend, past the bale, over the finish and on), the dug earth of the fields, and the hills.',
  },
);

// The lines painted across the path, and the flags over them.
const NEAR_POLE = 6.4;
const FAR_POLE = -1.7;
const POLE_HIGH = 2.9;
{
  const across = (s, kind) => {
    const [x, , z] = onTrack(s);
    return {
      build: 'raceline', contact: false, castShadow: false, position: at(x, 0.034, z), rotation: `0 ${heading(s)} 0`,
      params: kind === 'finish' ? { kind, wide: 2, squares: 8 } : { kind, wide: 2, deep: 0.2 },
    };
  };
  const flat = ([x, , z]) => `${x} ${z}`;
  props.push(
    { ...across(0, 'start'), _comment: 'The start line.' },
    { ...across(S_FINISH, 'finish'), _comment: 'The finish line.' },
    {
      build: 'flagline', position: '0 0 0', contact: false,
      params: {
        // Over each line, from a pole on the far side of the path to one well behind where the child stands and walks:
        // the flags go over the child's head, and no pole stands between the child and the race.
        lines: [
          `${flat(onTrack(0, NEAR_POLE))}, ${flat(onTrack(0, FAR_POLE))}`,
          `${flat(onTrack(S_FINISH, NEAR_POLE))}, ${flat(onTrack(S_FINISH, FAR_POLE))}`,
        ].join('; '),
        height: POLE_HIGH, every: 0.36, size: 0.27, sag: 0.065,
      },
      _comment: 'Bunting over the start and over the finish: each string runs from a pole on the far side of the path, over the path and over the child, to a pole behind them.',
    },
  );
}

// A bunch of balloons tied to the far pole at the finish. (The bunch at the start is the lesson's, not the farm's:
// it is let go when the race moves on. See `the balloons at the start`, below.)
const TIED = 1.2;
const BALLOON_BIG = 2.2;
/** Each balloon: its colour, and where its knot floats from the pole (to the child's right, up, towards the child). */
const BUNCH = [['realredballoonlight', 0.6, 2.1, 0.1], ['realyellowballoonlight', 1.15, 1.75, -0.12], ['realblueballoonlight', 0.4, 2.65, 0.24]];
{
  const [x, , z] = onTrack(S_FINISH, FAR_POLE);
  for (const [model, dx, y, dz] of BUNCH) {
    props.push({
      build: 'planted', position: '0 0 0', contact: false,
      params: { model: need(model), spots: `${round(x + dx)} ${round(z + dz)} ${BALLOON_BIG} 0 ${y}` },
    });
  }
  props.push({
    build: 'balloonstrings', position: at(x, TIED, z), contact: false, castShadow: false,
    params: { ends: BUNCH.map(([, dx, y, dz]) => `${dx} ${round(y - TIED)} ${dz}`).join(', ') },
  });
}

// The fields, and the pond.
for (const { model, spots } of FIELDS) props.push(planted(model, spots));
props.push({
  build: 'pond', position: at(POND.x, 0, POND.z), contact: false, castShadow: false,
  params: { radius: POND.radius, stretch: POND.stretch, water: '#4aa8dc', deep: '#3b8fc8', bank: '#c9a878', pads: 6, lotus: 2, seed: 12 },
  _comment: 'The duck pond, behind the finish.',
});

// The yard the race sets out from, the bale the hare naps on, and a few things about the finish.
props.push(
  { ...prop('cosybarn', BARN.x, BARN.z, { grown: BARN.grown, turn: BARN.turn }), _comment: 'The barn: the path comes down from its door to the start line.' },
  prop('cosywell', -5.2, -10.6, { turn: -20, grown: 1.15 }),
  prop('cosywagon', -6.6, -15.6, { turn: 40 }),
  prop('cosybarrels', -9.4, -18.4, { turn: -20 }),
  prop('cosyhay', -3.4, -14.6, { turn: 30 }),
  prop('cosycrate', -3.2, -6.3, { turn: 25, grown: 1.3 }),
  { ...prop('cosyhaystack', HAY[0], HAY[2], { turn: 15, grown: 1.1 }), _comment: 'The haystack by the track.' },
  { ...prop('cosyhay', BALE[0], BALE[2], { turn: round(heading(S_BED) - 90) }), _comment: 'One bale at the edge of the path: the hare hops up on it, lies down and sleeps.' },
  prop('cosyhay', 0.4, -14.2, { turn: 70 }),
  prop('cosybarrels', 18.2, -5.2, { turn: 30 }),
  prop('cosyhay', 18.6, -7.6, { turn: 15 }),
  prop('cosycrate', 16.4, -14.4, { turn: 15, grown: 1.3 }),
  prop('cosyhaystack', 21.5, -17.2, { turn: 40, grown: 1.2 }),
);

// Fences: far behind the corn and the wheat, and along the side of the farm behind the child.
{
  const LONG = 2.05;
  const run = [];
  for (let x = 1.2; x <= 16.8; x += LONG) run.push([x, -22.6, 1, 0]);
  for (let x = -13; x <= 26; x += LONG) run.push([x, 5.4, 1, 0]);
  props.push(planted('cosyfence', run));
}

// Trees, in three kinds. None in the wide middle of the view from the three stands: there the child sees over the
// fields to the hills and the sky, and the words hang against the sky. They stand to the left and right, far off, and behind.
{
  const kinds = { kitoak: [], kittree: [], kitpine: [] };
  const names = Object.keys(kinds);
  const tree = (x, z, grown = between(0.9, 1.45)) => kinds[names[Math.floor(random() * names.length)]].push([x, z, grown, between(0, 360)]);
  for (let x = -44; x <= 60; x += 6.5) {
    for (let z = 28; z >= -70; z -= 6.5) {
      const tx = x + between(-2.2, 2.2);
      const tz = z + between(-2.2, 2.2);
      if (tx > -8 && tx < 19 && tz > -44 && tz < 8) continue;
      if (offTrack(tx, tz) < 7 || taken(tx, tz, 2.5)) continue;
      // Thick near the farm, thinner further off.
      if (random() > (Math.hypot(tx - 6, tz + 8) < 34 ? 0.72 : 0.4)) continue;
      tree(tx, tz);
    }
  }
  for (const [model, spots] of Object.entries(kinds)) props.push(planted(model, spots));

  const bushes = [];
  const big = [];
  for (const [x, z] of [[1.6, -18.6], [9.0, -18.2], [16.6, -20.4], [-6.6, -12.4], [20.2, -15.2], [-11, -8.4], [19.6, -4.6]]) {
    (random() < 0.5 ? bushes : big).push([x, z, between(0.9, 1.3), between(0, 360)]);
  }
  for (let x = -12; x <= 26; x += 5.2) (random() < 0.5 ? bushes : big).push([x + between(-1, 1), 6.4, between(0.9, 1.4), between(0, 360)]);
  props.push(planted('kitbush', bushes), planted('kitbushlarge', big));
}

// Flowers and tufts of grass on the green, and a few rocks: none on the path, none in a field, and none in sight of the race (see `inSight`).
{
  const kinds = { kitflowerred: [], kitfloweryellow: [], kitflowerpurple: [] };
  const names = Object.keys(kinds);
  let tries = 0;
  for (let clumps = 0; clumps < 46 && tries < 4000; tries += 1) {
    const x = between(-12, 24);
    const z = between(-16, 4.6);
    const off = offTrack(x, z);
    if (off < 1.9 || off > 5.5 || taken(x, z, 0.4) || inSight(x, z, 1.0) || Math.hypot(x - HAY[0], z - HAY[2]) < 2.3) continue;
    clumps += 1;
    for (let k = 0; k < 4; k += 1) {
      const fx = x + between(-0.7, 0.7);
      const fz = z + between(-0.7, 0.7);
      if (offTrack(fx, fz) < 1.6 || inSight(fx, fz) || taken(fx, fz)) continue;
      kinds[names[Math.floor(random() * names.length)]].push([fx, fz, between(0.6, 1), between(0, 360)]);
    }
  }
  for (const [model, spots] of Object.entries(kinds)) props.push(planted(model, spots, false));

  const rocks = [[-6.4, -7.2], [0.4, -6.6], [9.9, -9.9], [19.3, -10.4], [-2.4, 3.6], [14.5, 2.4]].map(([x, z]) => [x, z, between(0.4, 0.7), between(0, 360)]);
  props.push(planted('kitrock', rocks));

  const tufts = [];
  for (let k = 0; k < 2600 && tufts.length < 380; k += 1) {
    const x = between(-15, 28);
    const z = between(-24, 8);
    if (offTrack(x, z) < 2.1 || taken(x, z, 0.3) || inSight(x, z, 0.7) || Math.hypot(x - HAY[0], z - HAY[2]) < 2) continue;
    tufts.push([x, z, between(0.8, 1.6), between(0, 360)]);
  }
  props.push(planted('cosygrass', tufts, false));
}

const stage = {
  id: STAGE,
  _comment:
    'A race path through a picture-book farm, for the story of the hare and the tortoise told in story mode (Manas, 21 December 2026: the look of the cosy farm walk, with the child walking along the race, and the tortoise always in sight). ' +
    'The path comes down from a red barn to the START line (a white band, bunting over it; its balloons are the lesson\'s own, let go when the race moves on); swings away round a bend in front of a field of corn and back to a bale of hay, where the hare naps; ' +
    'then runs on over the FINISH line (black and white squares, a red ribbon, bunting, balloons), where the farm animals wait in front of a duck pond and a wheat field. Round trees to the left and right and behind; ahead the child sees over the fields to soft hills. ' +
    'The child stands at three places beside it, always facing the same way, with the path three metres ahead and the race going from left to right. Nothing grows between the child and the race. ' +
    'The sky and the ground are the cosy farm\'s (app/src/builders/cosyfarm.js); the lines on the path are drawn by app/src/builders/racefarm.js. ' +
    'WRITTEN BY tools/build/storyharetortoise.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.5, turn: -116 },
  sun: {
    position: '-11.8 12.5 7', color: '#fff1d8', intensity: 2.1,
    _comment: "Low and to the child's left, a little behind them, as on the cosy farm: the runners' near sides are in the light, and each throws a clear dark shadow to the right and away.",
  },
  light: { sky: '#e4f0ff', ground: '#a6d488', intensity: 0.32 },
  fog: { color: '#d6edff', near: 60, far: 210 },
  shadows: true,
  shadow: {
    extent: 20, mapSize: 3072, centre: '0 0 -5', contactLift: 0.02,
    _comment: 'The shadow picture lies over the twenty metres round the child, wherever they stand: the land slides, the light does not.',
  },
  start: { position: '0 1.25 0.2', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const BEATS = {
  hello: {
    key: 'Title', word: 'HARE AND TORTOISE', hindi: 'खरगोश और कछुआ', ink: '#d6332b',
    say: { en: 'Hello kids! Let us hear a story. It is called The Hare and the Tortoise.', hi: 'नमस्ते बच्चो! आओ, एक कहानी सुनें। इसका नाम है खरगोश और कछुआ।' },
  },
  fast: {
    key: 'Fast', word: 'FAST', hindi: 'तेज़', ink: '#d6332b',
    say: { en: 'Once there was a hare. He could run very fast. He laughed at the tortoise. You are so slow!', hi: 'एक खरगोश था। वह बहुत तेज़ दौड़ता था। वह कछुए पर हँसा। तुम कितने धीमे हो!' },
  },
  slow: {
    key: 'Slow', word: 'SLOW', hindi: 'धीमा', ink: '#00756b',
    say: { en: 'The tortoise walked slowly, step by step. He said, let us have a race!', hi: 'कछुआ धीरे-धीरे, एक-एक कदम चलता था। उसने कहा, चलो, दौड़ लगाते हैं!' },
  },
  race: {
    key: 'Race', word: 'RACE', hindi: 'दौड़', ink: '#1c5fc0',
    say: { en: 'Ready, steady, go! The race began. The hare ran far ahead.', hi: 'एक, दो, तीन, दौड़ो! दौड़ शुरू हुई। खरगोश बहुत आगे निकल गया।' },
  },
  sleep: {
    key: 'Sleep', word: 'SLEEP', hindi: 'सोना', ink: '#5b3fb0',
    say: { en: 'The tortoise was far behind. I have time for a nap, said the hare. He lay down by the track and fell asleep.', hi: 'कछुआ बहुत पीछे था। खरगोश ने सोचा, मैं थोड़ा सो लेता हूँ। वह रास्ते के किनारे लेटकर सो गया।' },
  },
  steady: {
    key: 'Steady', word: 'STEADY', hindi: 'लगातार', ink: '#2f8f3a',
    say: { en: 'The tortoise did not stop. Slowly and steadily, he walked on, past the sleeping hare.', hi: 'कछुआ रुका नहीं। धीरे-धीरे, लगातार, वह सोते हुए खरगोश के पास से आगे निकल गया।' },
  },
  finish: {
    key: 'Finish', word: 'FINISH', hindi: 'मंज़िल', ink: '#b4531c',
    say: { en: 'On and on he walked, and he reached the finish line!', hi: 'वह चलता रहा, चलता रहा, और मंज़िल तक पहुँच गया!' },
  },
  wake: {
    key: 'Wake', word: 'WAKE UP', hindi: 'जागना', ink: '#a0461f',
    say: { en: 'The hare woke up. He ran as fast as he could. But it was too late!', hi: 'खरगोश की नींद खुली। वह पूरी तेज़ी से दौड़ा। पर अब बहुत देर हो चुकी थी!' },
  },
  win: {
    key: 'Win', word: 'WIN', hindi: 'जीत', ink: '#c2185b',
    say: { en: 'The tortoise won the race! All the animals cheered for him.', hi: 'कछुआ दौड़ जीत गया! सब जानवरों ने उसके लिए तालियाँ बजाईं।' },
  },
  moral: {
    key: 'Moral', word: 'SLOW AND STEADY', hindi: 'धीरे-धीरे, लगातार', ink: '#c2185b',
    say: { en: 'Slow and steady wins the race. Do not show off, and never stop trying!', hi: 'धीरे-धीरे और लगातार चलने वाला ही जीतता है। घमंड मत करो, और कोशिश मत छोड़ो!' },
  },
};


const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const ids = (list) => list.map((one) => one.id);
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

/** A beat's word hangs over the far side of the path in front of where the child stands for it, in the sky above the animals. */
const SIGN_FAR = EYE + 2.4;
const WORD = { most: 0.62, widest: 3.9 };
/** How wide a word's solid letters come out, in metres (the same sum tools/lib/nature.js does). */
const wordWide = (text) => {
  const parts = text.split(' ');
  const perMetre = parts.reduce((sum, part) => sum + 1 / letterHeight(font, part, Infinity, 1), 0) + 0.45 * (parts.length - 1);
  return perMetre * Math.min(WORD.most, Math.floor((WORD.widest / perMetre) * 100) / 100);
};
/**
 * At the start and at the finish a pole of the bunting stands on the far side of the path, a little to the right of
 * the child, with balloons on it: there the word hangs to the LEFT of that pole, its last letter clear of it as the
 * child sees it. At the bale there is no pole, and the word hangs over the middle.
 */
const SIGN_STAND = { A, B, C };
const SIGN_POLE = { A: 0, C: S_FINISH };
const word = (beat, where) => {
  const stand = SIGN_STAND[where];
  let x = stand[0] + 0.1;
  if (where in SIGN_POLE) {
    const pole = onTrack(SIGN_POLE[where], FAR_POLE);
    const [ex, , ez] = eyes(stand);
    // Where the pole seems to be, at the distance of the word.
    const seen = ex + ((pole[0] - ex) * SIGN_FAR) / (ez - pole[2]);
    x = Math.min(x, seen - 0.45 - wordWide(beat.word) / 2);
  }
  const made = signs(font, {
    word: { x: round(x), y: 3.05, z: round(stand[2] + 0.2 - SIGN_FAR), ...WORD },
    hindi: { y: 2.42, height: 0.44 },
  })(beat.key, beat.word, beat.hindi, beat.ink);
  objects.push(...made);
  return ids(made);
};

/* ------------------------------------------------------ the animals -- */

/** How the hare lies asleep: stretched out long (the furthest stretch of his run, held), sunk until his side is on the grass, rolled half over, his chin down and his ears laid back. */
const LIE_Y = -0.42;
const LIE_ROLL = -40;
const LIE_PITCH = 12;
const LIE_FRAME = 0;

/** The hare: about 1.35 m to the tips of his ears and 1.15 m long: a picture-book hare, a good head taller and a third longer than the tortoise. */
const HARE = {
  k: 3.4,
  moves: {
    idle: { clip: 'Armature|Idle  ' },
    run: { clip: 'Armature|run ', speed: 1.7 },
    walk: { clip: 'Armature|walk', speed: 1.1 },
    nap: { clip: 'Armature|run ', from: LIE_FRAME, to: LIE_FRAME },
  },
};

/** The tortoise: 0.88 m long and 0.42 m high: lower and shorter than the hare beside him, and big enough to see every scale of. His walk is the model's own (`Object_0`). */
const TORT = {
  k: 1.4,
  moves: {
    walk: { clip: 'Object_0', speed: 1.5 },
    still: { clip: 'Object_0', from: 0.05, to: 0.05 },
  },
};

function animal(kind, model, id, way, play, more = {}) {
  const k = kind.k;
  const used = Object.fromEntries(Object.entries(kind.moves).filter(([name]) => play.some((p) => p.move === name)));
  return {
    id, model, position: at(...way[0].at), scale: at(k, k, k), contact: false,
    perform: { moves: used, play, path: way.map((p) => ({ ...p, t: round(p.t) })), ...more },
  };
}
const hare = (id, way, play, more) => animal(HARE, need('realhare'), id, way, play, more);
const tortoise = (id, way, play, more) => animal(TORT, need('realtortoise'), id, way, play, more);

/** Standing at a place, looking one way, at second `t`. */
const still = (t, where, yaw, more = {}) => ({ t, at: where, yaw, stop: true, ...more });

/**
 * Going along the path from `s0` to `s1` between seconds `t0` and `t1`, in a
 * lane: a place every metre or so, the runner looking the way it goes. The
 * first and the last are places it stops at, unless told it is passing through.
 */
function along(s0, s1, t0, t1, side, { every = 1, stopFirst = true, stopLast = true, ease = 0 } = {}) {
  const n = Math.max(2, Math.ceil(Math.abs(s1 - s0) / every));
  const out = [];
  for (let i = 0; i <= n; i += 1) {
    const k = i / n;
    // `ease` holds it back at the start: a runner takes a moment to get going.
    const when = ease ? k ** (1 / (1 + ease)) : k;
    const s = s0 + (s1 - s0) * k;
    const stop = (i === 0 && stopFirst) || (i === n && stopLast);
    out.push({ t: t0 + (t1 - t0) * when, at: onTrack(s, side), ...(stop ? { yaw: heading(s) + (s1 < s0 ? 180 : 0), stop: true } : {}) });
  }
  return out;
}

/**
 * The tortoise plodding through a whole step that begins `since` seconds
 * after "go!" and is `long` seconds: he comes in walking and goes out
 * walking. Should the step be held past its time he walks on a few metres
 * more, and only then stands.
 */
const ON = 6;
const plod = (id, since, long) => tortoise(id, [
  ...along(plodded(since), plodded(since + long + ON), 0, long + ON, TLANE, { every: 0.45, stopFirst: false }),
], [{ t: 0, move: 'walk' }, { t: long + ON, move: 'still', fade: 0.5 }]);

/* ---- scene A: the start line ---- */

/** Where the two of them meet before the race, face to face with the child between them: the tortoise a little back from the line, to the child's left; the hare on the line, to the child's right. */
const H_PRE_S = 0.6;
const T_PRE_S = THOME - 0.6;
const H_PRE = onTrack(H_PRE_S, 0.1);
const T_PRE = onTrack(T_PRE_S, TLANE);
/** And at the line itself, side by side. */
const H_AT = onTrack(HHOME, HLANE);
const T_AT = onTrack(THOME, TLANE);
/** Half turned to the child: the tortoise from the way the race goes, the hare from the way back, so each is turned to the other as well. */
const HFACE = heading(H_PRE_S) - 128;
const TFACE = heading(T_PRE_S) - 55;
/** The hare with his chest out and his nose in the air. */
const PROUD = { pitch: 13 };

/** Dust kicked up along a dash from `s0` (the first `n` strides of it, from second `t0`), and where he pulls up, if he does. */
const dust = (id, runs) => ({
  id, build: 'dustpuffs', contact: false, castShadow: false, position: '0 0 0',
  params: { size: 0.62, life: 1.1, puffs: runs.flatMap(({ from, t, n = 5, gap = 0.55, side = HLANE, back = false }) => Array.from({ length: n }, (_, i) => {
    const [x, , z] = onTrack(from + (back ? -1 : 1) * i * gap, side);
    return `${round(t + i * 0.07)} ${x} ${z}`;
  })).join(', ') },
});

/*
 * 1. Hello, and the title: the two of them by the start line under the bunting, the barn behind. The hare stands tall
 * and gives a hop of hello; the tortoise looks up at him, and at the child.
 */
const hare1 = hare('hare1', [
  still(0, H_PRE, HFACE), still(0.7, H_PRE, HFACE, { arc: 0.24 }), still(1.15, H_PRE, HFACE),
  still(3.2, H_PRE, HFACE), still(4.0, H_PRE, HFACE, PROUD), still(6.0, H_PRE, HFACE, PROUD), still(7.0, H_PRE, HFACE),
], [{ t: 0, move: 'idle' }]);
const tort1 = tortoise('tort1', [still(0, T_PRE, TFACE), still(3, T_PRE, TFACE + 24), still(6, T_PRE, TFACE)], [{ t: 0, move: 'still' }], { loop: [0, 6] });
objects.push(hare1, tort1);
step(BEATS.hello.say, LENGTH.hello, { show: [...word(BEATS.hello, 'A'), hare1.id, tort1.id], stand: spot(A) });

/*
 * 2. Fast. "Once there was a hare": he stands tall, chest out. "He could run very fast": he is off in a puff of dust,
 * over the line, up the path to the top of the bend and back. "He laughed at the tortoise. You are
 * so slow!": he stops in front of the tortoise, nose in the air, and hops with laughing. The tortoise stays where he
 * is, in front of the child, and turns his head to watch him go and come.
 */
const OUT = 3.5;
const LAUGH_S = H_PRE_S;
const LAUGH_AT = H_PRE;
const LAUGH_YAW = towards(LAUGH_AT, T_PRE) + 30;
const DASH = 2.3;
const hare2 = hare('hare2', [
  still(0, H_PRE, HFACE, PROUD), still(0.6, H_PRE, HFACE, { ...PROUD, arc: 0.22 }), still(1.05, H_PRE, HFACE, PROUD),
  still(1.9, H_PRE, heading(H_PRE_S), { pitch: -8 }),
  ...along(H_PRE_S, OUT, DASH, 3.6, HLANE, { ease: 0.5, stopFirst: false, stopLast: false }).slice(1),
  // Round on the far side of the path, and back the way he came.
  { t: 3.85, at: onTrack(OUT + 0.8, HLANE - 1.0) },
  { t: 4.05, at: onTrack(OUT, HLANE - 1.7) },
  ...along(OUT - 1.0, LAUGH_S + 1.5, 4.3, 5.25, HLANE - 0.5, { stopFirst: false, stopLast: false }),
  still(5.65, LAUGH_AT, LAUGH_YAW, { pitch: 10 }),
  still(5.95, LAUGH_AT, LAUGH_YAW, { ...PROUD, arc: 0.28 }), still(6.35, LAUGH_AT, LAUGH_YAW, { ...PROUD, arc: 0.28 }),
  still(6.75, LAUGH_AT, LAUGH_YAW, { ...PROUD, arc: 0.28 }), still(7.15, LAUGH_AT, LAUGH_YAW, { ...PROUD, arc: 0.22 }), still(7.55, LAUGH_AT, LAUGH_YAW, PROUD),
], [{ t: 0, move: 'idle' }, { t: DASH - 0.1, move: 'run', fade: 0.15 }, { t: 5.5, move: 'idle', fade: 0.25 }], { bank: 0.12 });
const tort2 = tortoise('tort2', [
  still(0, T_PRE, TFACE), still(DASH, T_PRE, TFACE), still(DASH + 0.9, T_PRE, heading(T_PRE_S) - 25), still(4.4, T_PRE, heading(T_PRE_S) - 25),
  still(5.6, T_PRE, TFACE + 24), still(8.2, T_PRE, TFACE + 24), still(9.4, T_PRE, TFACE),
], [{ t: 0, move: 'still' }]);
const dust2 = dust('dust2', [{ from: H_PRE_S, t: DASH, side: 0.1 }, { from: LAUGH_S + 0.3, t: 5.35, n: 3, gap: 0.3, side: -0.1 }]);
objects.push(hare2, tort2, dust2);
step(BEATS.fast.say, LENGTH.fast, { show: [...word(BEATS.fast, 'A'), hare2.id, tort2.id, dust2.id], stand: spot(A) });

/*
 * 3. Slow. "The tortoise walked slowly, step by step": he plods up to the start line, right in front of the child; the
 * hare hops out of his way and watches. "He said, let us have a race!": he stops at the line and looks up at the hare,
 * who hops with the fun of it, and round behind the line beside him; the two of them face down the path, ready.
 */
const WATCH3_S = 0.95;
const WATCH3 = onTrack(WATCH3_S, HLANE);
const tort3 = tortoise('tort3', [
  still(0, T_PRE, TFACE),
  still(0.6, T_PRE, heading(T_PRE_S)),
  ...along(T_PRE_S, THOME, 0.7, 3.5, TLANE, { every: 0.45, stopFirst: false }).slice(1),
  still(4.3, T_AT, towards(T_AT, WATCH3) + 28),
  still(6.3, T_AT, towards(T_AT, WATCH3) + 28),
  still(7.4, T_AT, heading(THOME)),
], [{ t: 0, move: 'still' }, { t: 0.6, move: 'walk', fade: 0.3 }, { t: 3.5, move: 'still', fade: 0.4 }]);
const hare3 = hare('hare3', [
  // Out of the tortoise's way, in two hops, to the far side of the path just past the line: and watches him come.
  still(0, LAUGH_AT, LAUGH_YAW, PROUD), still(0.5, LAUGH_AT, LAUGH_YAW, { arc: 0.3 }),
  still(1.0, WATCH3, towards(WATCH3, T_PRE) + 25),
  still(3.6, WATCH3, towards(WATCH3, T_AT) + 25),
  still(4.9, WATCH3, towards(WATCH3, T_AT) + 25, { arc: 0.24 }), still(5.3, WATCH3, towards(WATCH3, T_AT) + 25),
  // "A race!": round and back behind the line, beside him.
  still(5.9, WATCH3, towards(WATCH3, H_AT), { arc: 0.32 }),
  { t: 6.4, at: onTrack((WATCH3_S + HHOME) / 2, HLANE - 0.2), arc: 0.3 },
  still(6.9, H_AT, heading(HHOME) - 170),
  still(7.5, H_AT, heading(HHOME)),
], [{ t: 0, move: 'idle' }]);
objects.push(tort3, hare3);
step(BEATS.slow.say, LENGTH.slow, { show: [...word(BEATS.slow, 'A'), tort3.id, hare3.id], stand: spot(A) });

/*
 * 4. Race. "Ready, steady": side by side at the line, the hare crouched. "Go!": the hare is off in a cloud of dust, up
 * the path and round the bend in moments, far ahead, where he stops and looks back. The tortoise sets off over the
 * line, step by step, right in front of the child.
 */
const S_AHEAD = S_BED - 2.2;
const WAIT_AT = onTrack(S_AHEAD, HLANE);
const hare4 = hare('hare4', [
  still(0, H_AT, heading(HHOME)), still(1.1, H_AT, heading(HHOME), { pitch: -10 }), still(GO, H_AT, heading(HHOME), { pitch: -10 }),
  ...along(HHOME, S_AHEAD, GO, GO + 2.8, HLANE, { ease: 0.45, stopFirst: false }).slice(1),
  still(GO + 3.8, WAIT_AT, towards(WAIT_AT, T_AT)),
  still(GO + 4.6, WAIT_AT, towards(WAIT_AT, T_AT), { ...PROUD, arc: 0.22 }), still(GO + 5.05, WAIT_AT, towards(WAIT_AT, T_AT), PROUD),
], [{ t: 0, move: 'idle' }, { t: GO - 0.1, move: 'run', fade: 0.1 }, { t: GO + 2.7, move: 'idle', fade: 0.3 }]);
const tort4 = tortoise('tort4', [
  still(0, T_AT, heading(THOME)),
  ...along(THOME, plodded(HAD.race - GO + ON), GO, HAD.race + ON, TLANE, { every: 0.45 }),
], [{ t: 0, move: 'still' }, { t: GO, move: 'walk', fade: 0.3 }, { t: HAD.race + ON, move: 'still', fade: 0.5 }]);
const dust4 = dust('dust4', [{ from: HHOME, t: GO, n: 7 }]);
objects.push(hare4, tort4, dust4);
step(BEATS.race.say, LENGTH.race, { show: [...word(BEATS.race, 'A'), hare4.id, tort4.id, dust4.id], stand: spot(A) });

/* ---- scene B: the bale ---- */

/** Where the hare lies: on top of the bale at the far edge of the path, stretched along it, side-on to the child. `BED_FEET` is standing on the bale, `BED` lying on it. */
const BED_FEET = [BALE[0], BALE_HIGH - 0.04, BALE[2]];
const BED = [BALE[0], round(BALE_HIGH + LIE_Y + 0.02), BALE[2]];
const BED_YAW = heading(S_BED) - 6;
const LIE = { roll: LIE_ROLL, pitch: LIE_PITCH };
/** Where he stands on the path in front of the child before he lies down. */
const H_NAP_S = S_BED - 0.5;
const H_NAP = onTrack(H_NAP_S, HLANE);
/** Over his head as he sleeps. */
const Z_AT = (([x, , z]) => [x, round(BALE_HIGH + 0.6), z])(onTrack(S_BED + 0.6, -1.9));
/**
 * The hare asleep (builders/racefarm.js `napping`): the eyes of `sleeper` shut, his chest rising and falling, and
 * "Z z z" floating up from his head, from second `from` of the step (left out: from its start) to second `to` (left
 * out: to its end). `lean` is how far the letters drift to the child's right as they rise: away from the word in the sky.
 */
const nap = (id, sleeper, { from, to, lean }) => ({
  id, build: 'napping', contact: false, castShadow: false,
  params: { of: sleeper, ...(from === undefined ? {} : { from: round(from) }), ...(to === undefined ? {} : { to: round(to) }), size: 0.9, rise: 1.35, lean, every: 3.4 },
  position: at(...Z_AT),
});

/*
 * 5. Sleep. The child walks along the race from the start line to the bale; the tortoise is plodding into the bend
 * in front of them all the way. The hare is waiting on the path beyond it, looking back. Then the voice: "The tortoise
 * was far behind" (the hare looks back at him: there he is, coming round the bend). "I have time for a nap, said the
 * hare": he trots down to the child and stretches. "He lay down by the track and fell asleep": he hops up on the bale
 * at the edge of the path, flops down along it, and Z z z rises. The tortoise keeps coming, round the bend.
 */
const DOWN = WALK + 5.5;
const tortSeen = onTrack(plodded(SINCE.sleep + WALK + 1), TLANE);
const hare5 = hare('hare5', [
  still(0, WAIT_AT, towards(WAIT_AT, T_AT)), still(2.4, WAIT_AT, towards(WAIT_AT, T_AT), { arc: 0.2 }), still(2.85, WAIT_AT, towards(WAIT_AT, T_AT)),
  still(WALK + 0.2, WAIT_AT, towards(WAIT_AT, tortSeen)),
  still(WALK + 1.9, WAIT_AT, towards(WAIT_AT, tortSeen)),
  ...along(S_AHEAD, H_NAP_S, WALK + 2.1, WALK + 2.9, HLANE, { every: 0.8 }).slice(1, -1),
  still(WALK + 2.9, H_NAP, towards(H_NAP, eyes(B)) + 30),
  still(WALK + 3.5, H_NAP, towards(H_NAP, eyes(B)) + 30, { pitch: 16 }),
  still(WALK + 4.4, H_NAP, towards(H_NAP, eyes(B)) + 30),
  still(WALK + 4.6, H_NAP, towards(H_NAP, BED_FEET), { arc: 0.75 }),
  still(WALK + 5.1, BED_FEET, BED_YAW),
  still(DOWN, BED_FEET, BED_YAW),
  still(DOWN + 0.8, BED, BED_YAW, LIE),
], [{ t: 0, move: 'idle' }, { t: WALK + 2.05, move: 'run', fade: 0.1 }, { t: WALK + 2.8, move: 'idle', fade: 0.2 }, { t: DOWN + 0.2, move: 'nap', fade: 0.6 }]);
// His eyes shut as his head goes down; the letters begin a moment after.
const z5 = nap('sleepZ5', 'hare5', { from: DOWN + 0.65, lean: 1.15 });
const tort5 = plod('tort5', SINCE.sleep, HAD.sleep + WALK);
objects.push(hare5, tort5, z5);
step(BEATS.sleep.say, LENGTH.sleep, { show: [...word(BEATS.sleep, 'B'), hare5.id, tort5.id, z5.id], stand: spot(B) });

/* 6. Steady: the hare asleep against the hay; the tortoise comes down from the bend to the child, and on, right in front of them, past him. */
const asleep = (id) => hare(id, [
  still(0, BED, BED_YAW, { ...LIE, size: 1 }), still(1.7, BED, BED_YAW, { ...LIE, size: 1.035 }), still(3.4, BED, BED_YAW, { ...LIE, size: 1 }),
], [{ t: 0, move: 'nap' }], { loop: [0, 3.4] });
const hare6 = asleep('hare6');
const z6 = nap('sleepZ6', 'hare6', { lean: 1.15 });
const tort6 = plod('tort6', SINCE.steady, HAD.steady);
objects.push(hare6, z6, tort6);
step(BEATS.steady.say, LENGTH.steady, { show: [...word(BEATS.steady, 'B'), hare6.id, z6.id, tort6.id], stand: spot(B) });

/* ---- scene C: the finish line ---- */

/** Where the tortoise ends, just over the line and turned to the child; and where the hare pulls up, too late, short of it. */
const T_END_S = S_FINISH + 0.75;
const T_END = onTrack(T_END_S, TLANE);
const T_END_YAW = towards(T_END, eyes(C)) + 30;
const H_END_S = S_FINISH - 1.25;
const H_END = onTrack(H_END_S, HLANE);
const H_END_YAW = towards(H_END, eyes(C)) + 35;

/**
 * The farm animals waiting at the finish. The four big ones stand on the grass on the far side of the path, in two
 * rows so that none is behind another as the child sees them; the hens and ducks are out on the path beyond the line.
 * `on` is how far past the line (measured straight on, the way the path is going at the line), `back` how far beyond
 * the middle of the path from the child; then how big, and how high it hops.
 */
const CROWD = [
  { id: 'pig', model: 'pig', on: 0.9, back: 2.1, k: 1.35, hop: 0.24, idle: 'Armature|Idle' },
  { id: 'cow', model: 'cow', on: 2.35, back: 4.0, k: 1.1, hop: 0.14, idle: 'Armature|Idle' },
  { id: 'goat', model: 'goat', on: 2.4, back: 2.2, k: 1.4, hop: 0.34 },
  { id: 'sheep', model: 'sheep', on: 3.65, back: 2.5, k: 1.4, hop: 0.3, idle: 'Armature|Idle' },
  { id: 'henA', model: 'hen', on: 2.5, back: 1.1, k: 1.45, hop: 0.28 },
  { id: 'henB', model: 'hen', on: 3.0, back: -0.4, k: 1.45, hop: 0.28 },
  { id: 'duckA', model: 'duck', on: 3.2, back: 0.5, k: 1.4, hop: 0.24 },
  { id: 'duckB', model: 'duck', on: 3.7, back: 1.3, k: 1.4, hop: 0.24 },
];
const pastLine = (on, back) => {
  const [x, z] = middle(S_FINISH);
  const [gx, gz] = going(S_FINISH);
  return [round(x + gx * on + gz * back), 0, round(z + gz * on - gx * back)];
};
const LOOK_AT = [eyes(C)[0] + 0.6, 0, eyes(C)[2] - 1.2];
/** One of the crowd. `cheer` is the second it starts hopping (null: it stands and watches); `on` keeps it hopping to the end of the step. */
function watcher(one, tag, n, cheer = null, on = false) {
  const where = pastLine(one.on, one.back);
  const yaw = towards(where, LOOK_AT);
  const way = [still(0, where, yaw)];
  const more = {};
  if (cheer !== null) {
    const first = round(cheer + (n % 4) * 0.16);
    const beat = 0.58;
    const hops = on ? 4 : 5;
    for (let i = 0; i < hops; i += 1) way.push(still(first + i * beat, where, yaw + (i % 2 ? 8 : -8), { arc: one.hop }));
    way.push(still(first + hops * beat, where, yaw - 8));
    if (on) more.loop = [first, round(first + hops * beat)];
    else way.push(still(first + hops * beat + 0.6, where, yaw));
  }
  return {
    id: `${one.id}${tag}`, model: need(one.model), position: at(...where), rotation: `0 ${yaw} 0`, scale: at(one.k, one.k, one.k), contact: false,
    perform: {
      ...(one.idle ? { moves: { idle: { clip: one.idle } }, play: [{ t: 0, move: 'idle' }] } : {}),
      path: way.map((p) => ({ ...p, t: round(p.t) })), ...more,
    },
  };
}
const crowd = (tag, cheer, on) => CROWD.map((one, n) => watcher(one, tag, n, cheer, on));
/** Paper thrown up over the winner from second `from` of a step. */
const paper = (id, from) => {
  const [x, , z] = onTrack(S_FINISH + 0.6, 0);
  return { id, build: 'confetti', contact: false, castShadow: false, position: at(x, 0, z), params: { from: round(from), count: 220, wide: 3.0, deep: 1.6, high: 2.7, size: 0.085 } };
};

/**
 * The ribbon across the finish. `cut` is the second of a step at which the winner walks through it (none: it is whole;
 * before the step: it hangs broken). Its far stake is at the far edge of the path; its near stake is well out on the
 * child's side, so close to the child and so low that they look over it at the tortoise: it is never in front of him.
 */
const TAPE = { far: -1.15, near: 1.95 };
const tape = (id, cut) => {
  const [x, , z] = onTrack(S_FINISH, (TAPE.far + TAPE.near) / 2);
  return { id, build: 'finishtape', contact: false, position: at(x, 0, z), rotation: `0 ${heading(S_FINISH)} 0`, params: { wide: TAPE.near - TAPE.far, high: 0.36, ...(cut === undefined ? {} : { cut: round(cut) }) } };
};

const watching = crowd('Watch', null);
const tapeWhole = tape('tapeWhole');
const tapeDown = tape('tapeDown', -5);
objects.push(...watching, tapeWhole, tapeDown);
const WATCH = ids(watching);
// The crowd stands at the finish from the first step, and the ribbon is across it: seen from the start and the bale.
for (const s of steps) s.show.push(...WATCH, tapeWhole.id);

/*
 * 7. Finish. The child walks on beside the tortoise to the finish line; the hare is still asleep against the hay, in
 * the same picture, to the left. "On and on he walked": the tortoise comes on, right in front of the child. "And he
 * reached the finish line!": he is over it; the farm animals hop and cheer, and paper flies. He turns to the child.
 */
const OVER = WALK2 + OVER_AFTER;
const T_STOPS = round((T_END_S - plodded(SINCE.finish)) / PACE);
const hare7 = asleep('hare7');
// From the finish the word hangs to the right of him: the letters drift left.
const z7 = nap('sleepZ7', 'hare7', { lean: -1 });
const tort7 = tortoise('tort7', [
  ...along(plodded(SINCE.finish), T_END_S, 0, T_STOPS, TLANE, { every: 0.45, stopFirst: false }),
  still(T_STOPS + 1.1, T_END, T_END_YAW),
], [{ t: 0, move: 'walk' }, { t: T_STOPS - 0.2, move: 'still', fade: 0.5 }]);
const cheer7 = crowd('Cheer7', OVER - 0.1, false);
const paper7 = paper('paper7', OVER);
const tape7 = tape('tape7', OVER);
objects.push(hare7, z7, tort7, ...cheer7, paper7, tape7);
step(BEATS.finish.say, LENGTH.finish, { show: [...word(BEATS.finish, 'C'), hare7.id, z7.id, tort7.id, ...ids(cheer7), paper7.id, tape7.id], stand: spot(C) });

/*
 * 8. Wake up. Still at the finish: the tortoise stands over the line, turned to the child. "The hare woke up": the
 * Z z z stop, he rolls up and jumps to his feet, and looks back down the path for the tortoise. "He ran as fast as he
 * could": he sees him at the finish, and is off. "But it was too late!": he pulls up short of the line, and his head goes down.
 */
const UP = 0.45;
const RUN = 2.25;
const hare8 = hare('hare8', [
  still(0, BED, BED_YAW, LIE), still(UP, BED, BED_YAW, LIE),
  still(UP + 0.45, BED_FEET, BED_YAW, { arc: 0.3 }),
  still(UP + 0.85, BED_FEET, BED_YAW - 150),
  still(UP + 1.35, BED_FEET, BED_YAW - 150),
  still(UP + 1.6, BED_FEET, BED_YAW, { arc: 0.25 }),
  still(RUN - 0.25, BED_FEET, BED_YAW, { arc: 0.45 }),
  { t: RUN + 0.2, at: onTrack(S_BED + 0.9, HLANE) },
  ...along(S_BED + 0.9, H_END_S, RUN + 0.2, RUN + 1.55, HLANE, { every: 0.9, stopFirst: false }).slice(1),
  still(RUN + 1.85, H_END, heading(H_END_S), { pitch: 9 }),
  still(RUN + 2.9, H_END, heading(H_END_S) - 20, { pitch: -14 }),
], [{ t: 0, move: 'nap' }, { t: UP + 0.2, move: 'idle', fade: 0.2 }, { t: RUN - 0.05, move: 'run', fade: 0.1 }, { t: RUN + 1.5, move: 'idle', fade: 0.3 }]);
// His eyes open a moment before he is up.
const z8 = nap('sleepZ8', 'hare8', { to: UP - 0.1, lean: -1 });
const tort8 = tortoise('tort8', [
  still(0, T_END, T_END_YAW), still(RUN + 0.6, T_END, T_END_YAW), still(RUN + 1.8, T_END, towards(T_END, H_END) + 35), still(RUN + 5, T_END, T_END_YAW),
], [{ t: 0, move: 'still' }]);
const dust8 = dust('dust8', [{ from: S_BED + 0.6, t: RUN + 0.1, n: 4 }, { from: H_END_S - 0.2, t: RUN + 1.5, n: 4, gap: 0.3, back: true }]);
objects.push(hare8, tort8, z8, dust8);
step(BEATS.wake.say, LENGTH.wake, { show: [...word(BEATS.wake, 'C'), hare8.id, tort8.id, z8.id, dust8.id, ...WATCH, tapeDown.id], stand: spot(C) });

/*
 * 9. Win. "The tortoise won the race!": he is over the line, turned to the child, and bobs with joy. The hare stands
 * short of it, his head down. "All the animals cheered for him": they hop and hop, and paper flies.
 */
const CHEER = 2.0;
const tort9 = tortoise('tort9', [
  still(0, T_END, T_END_YAW), still(0.4, T_END, T_END_YAW, { arc: 0.08 }), still(0.9, T_END, T_END_YAW - 20, { arc: 0.08 }),
  still(1.4, T_END, T_END_YAW), still(4.4, T_END, T_END_YAW - 24), still(7.4, T_END, T_END_YAW),
], [{ t: 0, move: 'still' }], { loop: [1.4, 7.4] });
const hare9 = hare('hare9', [
  still(0, H_END, heading(H_END_S) - 20, { pitch: -14 }), still(1.6, H_END, heading(H_END_S) - 20, { pitch: -14 }),
  still(2.8, H_END, H_END_YAW, { pitch: -16 }),
], [{ t: 0, move: 'idle' }]);
const cheer9 = crowd('Cheer9', CHEER, true);
const paper9 = paper('paper9', CHEER);
objects.push(tort9, hare9, ...cheer9, paper9);
step(BEATS.win.say, LENGTH.win, { show: [...word(BEATS.win, 'C'), tort9.id, hare9.id, ...ids(cheer9), paper9.id, tapeDown.id], stand: spot(C) });

/* 10. The moral: the two of them at the finish, turned to the child. "Do not show off": the hare hangs his head, and lifts it again. */
const tort10 = tortoise('tort10', [still(0, T_END, T_END_YAW), still(3, T_END, T_END_YAW - 20), still(6, T_END, T_END_YAW)], [{ t: 0, move: 'still' }], { loop: [0, 6] });
const hare10 = hare('hare10', [
  still(0, H_END, H_END_YAW), still(2.6, H_END, H_END_YAW), still(3.4, H_END, H_END_YAW, { pitch: -18 }),
  still(4.6, H_END, H_END_YAW, { pitch: -18 }), still(5.6, H_END, H_END_YAW),
], [{ t: 0, move: 'idle' }]);
objects.push(tort10, hare10);
step(BEATS.moral.say, LENGTH.moral, { show: [...word(BEATS.moral, 'C'), tort10.id, hare10.id, ...WATCH, tapeDown.id], stand: spot(C) });

/* ---- the balloons at the start ---- */
/*
 * A bunch tied to the far pole of the start line, as at the finish, for the four steps played there. From the bale
 * that pole is at the left edge of the picture with the barn behind it, and the bunch, seen so far to one side,
 * was drawn very large across the barn. So when the child walks on (step 5) the bunch is let go: the three float up
 * and away over the farm, one after another, trailing their strings, and are gone before the child arrives. From
 * the bale and from the finish the picture is the barn, the pole and its flags.
 */
{
  const [px, , pz] = onTrack(0, FAR_POLE);
  const tied = BUNCH.map(([model, dx, y, dz], n) => ({
    id: `startBalloon${n + 1}`, build: 'planted', position: '0 0 0', contact: false,
    params: { model: need(model), spots: `${round(px + dx)} ${round(pz + dz)} ${BALLOON_BIG} 0 ${y}` },
  }));
  tied.push({
    id: 'startStrings', build: 'balloonstrings', position: at(px, TIED, pz), contact: false, castShadow: false,
    params: { ends: BUNCH.map(([, dx, y, dz]) => `${dx} ${round(y - TIED)} ${dz}`).join(', ') },
  });
  /** One balloon let go at second `t0`: slowly at first, then up and away to the child's left, smaller as it goes. */
  const loose = BUNCH.flatMap(([model, dx, y, dz], n) => {
    const from = [round(px + dx), y, round(pz + dz)];
    const t0 = n * 0.3;
    const way = [
      { t: 0, at: from, size: 1, stop: true },
      ...(t0 ? [{ t: t0, at: from, size: 1, stop: true }] : []),
      { t: t0 + 1.1, at: [round(from[0] - 0.15), round(y + 1.3), from[2]], size: 1 },
      { t: t0 + 2.6, at: [round(from[0] - 0.9 - n * 0.3), round(y + 5.2), round(from[2] - 0.6)], size: 1 },
      { t: t0 + 5.5, at: [round(from[0] - 3.4 - n * 0.8), round(y + 13.5), round(from[2] - 2.5)], size: 0.6 },
      { t: t0 + 7.5, at: [round(from[0] - 5 - n), round(y + 19), round(from[2] - 4)], size: TINY, stop: true },
    ];
    const perform = { path: way.map((p) => ({ ...p, t: round(p.t) })) };
    return [
      { id: `looseBalloon${n + 1}`, build: 'planted', position: at(...from), contact: false, castShadow: false, params: { model: need(model), spots: `0 0 ${BALLOON_BIG} 0 0` }, perform },
      { id: `looseString${n + 1}`, build: 'balloonstrings', position: at(...from), contact: false, castShadow: false, params: { ends: `${round(0.06 - n * 0.05)} -1.05 0.03`, bow: 0.08 }, perform },
    ];
  });
  objects.push(...tied, ...loose);
  steps.slice(0, 4).forEach((s) => s.show.push(...ids(tied)));
  steps[4].show.push(...ids(loose));
}

/* ---- the ducks on the pond: there in every step ---- */
{
  const swim = (id, cx, cz, r, long, from) => {
    const way = [];
    for (let i = 0; i <= 8; i += 1) {
      const a = from + (i / 8) * Math.PI * 2;
      way.push({ t: round((i / 8) * long), at: [round(POND.x + cx + Math.cos(a) * r * 1.3), 0.03, round(POND.z + cz + Math.sin(a) * r)] });
    }
    return {
      id, model: need('duck'), position: at(...way[0].at), scale: '1.3 1.3 1.3', contact: false,
      perform: { path: way, loop: [0, long], bob: { high: 0.012, every: 2.2 } },
    };
  };
  const ducks = [swim('pondDuckA', -0.7, 0.2, 0.7, 26, 0), swim('pondDuckB', 0.8, -0.2, 0.55, 21, 2.4)];
  objects.push(...ducks);
  for (const s of steps) s.show.push(...ids(ducks));
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Hare and the Tortoise in STORY MODE (Manas, 21 December 2026): a race along a path through a picture-book farm in the look of the cosy farm walk, the child walked along it from scene to scene, and the tortoise in sight, whole and close, in every step. ' +
    'Told in the story pattern (see tools/build/storycrow.js): "Hello kids!" under the title, then one beat of the story a step, each with its key word in solid letters and Hindi on a card, the animals acting it, and the moral last. ' +
    'Steps 1 to 4 at the START line (`stand`): the hare shows off, dashing up the path and back and laughing at the tortoise; the tortoise plods up and says let us race; go, and the hare is off in a cloud of dust and round the bend in moments while the tortoise sets off in front of the child. ' +
    'Step 5 WALKS the child along the race to a bale of hay, the tortoise plodding into the bend in front of them (the balloons at the start are let go as they leave, and float away: from the bale they would be very large across the barn); the hare looks back at him, hops up on the bale by the track, lies down and sleeps: his eyes shut, his chest rises and falls, and Z z z floats up (builders/racefarm.js `napping`). Step 6: the tortoise comes round the bend, down to the child and past the sleeping hare. ' +
    'Step 7 walks the child on beside the tortoise to the FINISH line: he walks through the ribbon with the hare still asleep in the same picture; the farm animals hop and paper flies. Step 8, from the same place: the hare wakes (his eyes open), jumps up, sees, runs, and pulls up too late. ' +
    'Steps 9 and 10: the tortoise has won, the animals cheer, the hare hangs his head; the moral. A step that opens with a walk is longer by that time, and its parts begin that much later. The tortoise walks at one pace from "go!" to the line, and the line is where that puts him as the voice says so. ' +
    'Covers the sheet\'s LKG English "Story: The Hare and the Tortoise" and Hindi "कहानी: खरगोश और कछुआ" (the Hindi narration tells it in Hindi). The place (app/stages/daudpath.json) and this lesson are both written by tools/build/storyharetortoise.js: change them there.',
  budget: {
    triangles: 660000,
    drawCalls: 150,
    distinctProps: 8,
    why:
      'The checker adds up every object the lesson names, but the lesson never shows them all at once. One hare and one tortoise are on screen at a time; each step has its own copy of each (a part replays from its first second, so every step that moves them differently needs its own), which is ten of each in the sum, counted twice over for the sun shadow: that alone is about 425,000 of the triangles and 20 of the draws. ' +
      'The eight farm animals at the finish are likewise three sets (watching, cheering once, cheering on) of which one is shown; with them, the word and Hindi card of each step, the dust, ribbon and paper of single steps, and the balloons at the start (one bunch tied for steps 1 to 4, one let go in step 5), a step shows about 19 of the lesson\'s 93 objects. ' +
      'The whole farm stands at once, because the story is a walk through it; its fields, trees, fences, flowers and balloons are each ONE small model drawn in many places with one instruction (the `planted` builder), and the sky, the ground, the path, the pond, the flags, the lines, the ribbon, the dust and the paper are drawn by builders and download nothing.',
  },
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
console.log(`stands  A ${spot(A)}  B ${spot(B)}  C ${spot(C)}   A→B ${far(A, B).toFixed(1)} m (walk ${WALK}s)  B→C ${far(B, C).toFixed(1)} m (walk ${WALK2}s)`);
console.log(`along the path: second stand ${S_HAY.toFixed(1)}  bale ${S_BED.toFixed(1)}  finish ${S_FINISH.toFixed(1)}   tortoise at the start of: sleep ${plodded(SINCE.sleep).toFixed(1)}  steady ${plodded(SINCE.steady).toFixed(1)}  finish ${plodded(SINCE.finish).toFixed(1)}`);
