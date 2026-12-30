#!/usr/bin/env node
/**
 * Lay the "taking away with frogs" lesson out: five frogs on a log over a
 * little pond, on a plain page.
 *
 *   node tools/build/takeaway.js     writes app/stages/frogpond.json
 *                                    and app/lessons/math-lkg-take-away-frogs.json
 *
 * The sheet's LKG Maths topic "Taking away with objects (up to 5)": "Five
 * frogs sit on a log; two jump into the pond and three are left." The same
 * three sums as the board lesson (math-ukg-sub-single, tools/build/
 * subsingle.js), said in the same words, but here the things are frogs and
 * the child SEES them go: a thing that is struck out on a board has to be
 * explained, a frog that jumps into the water has plainly gone.
 *
 * ## The place
 *
 * A plain cream page, and on it one small pond (app/src/builders/froglog.js):
 * clear turquoise water with a turf rim, a grassy mound with reeds at each
 * end, and a log lying across from mound to mound, straight across in front
 * of the child a little under their eyes. In front of the log, on the water,
 * five lily pads: one before each place on the log.
 *
 * It was a village pond with mango trees, hills and a hut, and the frogs were
 * five dark dots in the middle of it. Here there are the frogs, the log, the
 * water and the sum, and nothing else to look at. No other animal anywhere: a
 * child counting must find frogs and nothing else.
 *
 * ## What the child sees
 *
 *   "Hello kids! Today we will take away."   five frogs on the log, TAKE AWAY
 *                                            over them with its Hindi under it
 *   "Count these first — 5."     a blue count lands over each frog in turn, 1
 *                                to 5, each frog puffs its throat as it is
 *                                counted, and a big blue 5 stands over them
 *   "Take 2 away."               "− 2" is written beside the 5 in purple; the
 *                                last two frogs jump, one after the other,
 *                                off the log into the water in front of it
 *                                with a splash, and come up with their heads
 *                                out, each at its own lily pad; a purple
 *                                count stands over each: 1, 2
 *   "5 take away 2 leaves 3."    the two are in the water with their purple
 *                                counts; the three on the log are counted
 *                                again in green, "= 3" finishes the sum in
 *                                green, and the three give a jump for joy
 *
 * A frog that has jumped is still SEEN: it is in the water with its head
 * out, at its own lily pad, straight in front of the place it left and lower
 * than the log. What was taken and what is left are both in the picture, in
 * the colours of the sum, and nobody could take one for the other.
 *
 * Nothing pops between one sum and the next: at "Count these first — 4." one
 * frog hops back up out of the water to its place on the log and the other
 * hops away over the bank; before the last sum they hop back one at a time,
 * to make five again. Every frog looks at the child the whole time.
 *
 * The colours are the board lesson's: the first number blue, what is taken
 * purple, what is left green.
 *
 * ## The frogs
 *
 * A frog's part is a path in seconds of its step (app/src/behaviours/
 * perform.js), and a step starts its seconds at 0. So a frog that jumps is
 * one object for each step it jumps in, and one more that sits still for the
 * steps in which it only sits. They are drawn far over life size, like big
 * toy frogs: five frogs side by side fill all the child can see without
 * turning their head.
 *
 * ## The words
 *
 * The ten lines are the board lesson's own, word for word in every language,
 * so no line is new and every clip is that lesson's recording carried over
 * (`npm run content:carry -- --only math-lkg-take-away-frogs`). They are
 * written HERE in English and Hindi; Marathi and Odia come from
 * raw/translations/. A clip is named after its step.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { tidy } from '../lib/score.js';
import { at } from '../lib/shelf.js';
import { ANSWER, FIRST, SECOND } from '../lib/sums.js';

const LESSON = 'math-lkg-take-away-frogs';
const STAGE = 'frogpond';

const font = await loadFont();
const tables = await loadTables();

const round3 = (v) => Math.round(v * 1000) / 1000;
const RAD = Math.PI / 180;

/* ------------------------------------------------------------ the place -- */

/** The one colour of the page, all round. */
const PAGE = '#fff1d4';
/** How high the child's eyes are. */
const EYE = 1.25;

/**
 * The log: its middle, how long it is and how thick. It lies along x, across
 * the child's view, its ends on the two mounds.
 */
const LOG = { x: 0, y: 0.89, z: -2.75, long: 5.3, radius: 0.15 };

/** The five places on the log, 1 to 5 from the child's left: how far apart, and where each is (x). */
const GAP = 0.9;
const PLACES = [0, 1, 2, 3, 4].map((i) => round3(LOG.x + (i - 2) * GAP));

/** How high the water stands over the floor. */
const WATER = 0.28;
/** The pond: its middle, half of how wide the water is and half of how far it goes back, and how round its corners. */
const POND = { x: 0, z: -2.8, wide: 2.5, deep: 0.86, corner: 0.6 };
/** The mound at each end, which the log's ends lie on: how far out, and how high. */
const MOUND = { x: 2.8, top: round3(LOG.y - LOG.radius + 0.07), wide: 0.5, deep: 0.46 };

/**
 * Where a frog that has jumped sits in the water: just in front of the log,
 * under its own place, so low that only its head is out. `in` draws the row
 * together a little, as it is nearer the child than the log is: each frog is
 * then nearly under its own place as the child sees it.
 */
const WET = { z: -2.45, in: 0.95, sunk: 0.24 };
/**
 * The lily pads: one in front of each place, on the line from that frog to
 * the child, so a frog in the water has its chin at its own pad.
 */
const PAD = { z: -2.23, radius: 0.27 };

/* ------------------------------------------------------------- the frogs -- */

/** The frog (`toyfrog`): how wide it is, sitting. It is 0.853 times as tall. */
const FROG = { size: 0.74 };
FROG.tall = round3(FROG.size * 0.853);
/** How high a frog sits on the log: a little into the bark, so its toes hold on. */
const SEAT = round3(LOG.y + LOG.radius - 0.025);
/** How high it is in the water: its feet are that far under, and its head is out. */
const AFLOAT = round3(WATER - WET.sunk);
/**
 * And when it is right under, out of sight: how high its feet are, and how small and flat it is drawn there.
 * The pond stands on the page and has no hole under it: a whole frog as deep as it is tall came out below the
 * front of the bank, feet first. So it is tucked up small between the water and the ground while nobody sees it.
 */
const UNDER = { y: -0.06, size: 0.8, squash: 0.62 };

/** How high a frog's jump off the log goes, and how long it is in the air, seconds. */
const JUMP = { high: 0.34, air: 0.62 };
/** The second of a "take away" step the first frog jumps, and the seconds from one frog to the next. */
const FIRST_OFF = 1.4;
const NEXT_OFF = 1.0;
/** Coming back: the second the first one hops, the seconds from one to the next, and how long a hop up takes. */
const FIRST_BACK = 0.35;
const NEXT_BACK = 0.72;
const BACK = { high: 0.5, air: 0.66 };

const HOLD = 40; // seconds a still part lasts: longer than any step

/** Which way the child is from a place, as a turn in degrees: every frog is turned to look at them. */
const toChild = (x, z) => Math.round(Math.atan2(-x, -z) / RAD);

const onLog = (place) => [PLACES[place - 1], SEAT, LOG.z];
const inWater = (place, y = AFLOAT) => [round3(PLACES[place - 1] * WET.in), y, WET.z];
const looksFromLog = (place) => toChild(PLACES[place - 1], LOG.z);
const looksFromWater = (place) => toChild(PLACES[place - 1] * WET.in, WET.z);
/** Where the lily pad of a place floats. */
const padAt = (place) => [round3((PLACES[place - 1] * WET.in * PAD.z) / WET.z), WATER, PAD.z];

/** The top of the right-hand mound, where a frog lands on its way out or in, and the place behind it where it is out of sight. */
const ON_MOUND = [MOUND.x - 0.08, round3(MOUND.top * 0.86), LOG.z + 0.25];
const AWAY = [MOUND.x + 0.8, 0.25, LOG.z - 0.9];

/** A frog as one object with its part. `puff`: the seconds of the step at which it is counted or croaks. */
function frog(id, steps, { puff = [], seed = 1, ...more } = {}) {
  return {
    id,
    build: 'toyfrog',
    params: { size: FROG.size, seed, ...(puff.length ? { puff: puff.map(round3).join(' ') } : {}) },
    position: at(...steps[0].at),
    rotation: `0 ${steps[0].yaw} 0`,
    contact: false,
    perform: tidy({ path: steps, ...more }),
  };
}

const stamp = (puff) => (puff.length ? `c${puff.map((t) => Math.round(t * 100)).join('c')}` : '');

/**
 * Sitting on the log at `place`, looking at the child, and breathing: it
 * sinks a little and swells, and comes up again, each frog in its own time
 * and by the clock of the whole lesson, so that it does not start its breath
 * again when a step begins. A frog that never moves at all is a toy frog.
 */
function sits(place, puff = [], more = {}) {
  const breath = round3(2.3 + ((place * 7) % 5) * 0.22);
  const here = { at: onLog(place), yaw: looksFromLog(place), stop: true };
  return frog(`frog${place}${more.name ?? ''}${stamp(puff)}`, [
    { t: 0, ...here, squash: 1 },
    { t: round3(breath * 0.45), ...here, squash: 0.955 },
    { t: breath, ...here, squash: 1 },
  ], { clock: 'lesson', loop: [0, breath], puff, seed: place, ...(more.calls ? { calls: more.calls } : {}) });
}

/**
 * One of those that are left, once the sum is done: it sits, and at second
 * `hop` gives a little jump for joy where it sits. `croaks`: the second it
 * croaks, if it is the one that does.
 */
function cheers(place, puff, hop, croaks = null) {
  const here = { at: onLog(place), yaw: looksFromLog(place), stop: true };
  const one = frog(`frog${place}Glad${Math.round(hop * 100)}${stamp(puff)}`, [
    { t: 0, ...here, squash: 1 },
    { t: hop - 0.22, ...here, squash: 1 },
    { t: hop, ...here, squash: 0.82, arc: 0.07 },
    { t: hop + 0.3, ...here, squash: 0.88 },
    { t: hop + 0.46, ...here, squash: 1.03 },
    { t: hop + 0.6, ...here, squash: 1 },
    { t: HOLD, ...here, squash: 1 },
  ], { stretch: 0.06, puff: croaks === null ? puff : [...puff, croaks], seed: place, ...(croaks === null ? {} : { calls: croaks }) });
  return croaks === null ? one : { ...one, sound: 'frog.mp3' };
}

/** In the water with its head out, at its pad, riding up and down a little. */
function floats(place, puff = []) {
  const ride = round3(2.7 + ((place * 3) % 5) * 0.2);
  const here = { yaw: looksFromWater(place), stop: true, squash: 1 };
  return frog(`frog${place}Wet${stamp(puff)}`, [
    { t: 0, at: inWater(place), ...here },
    { t: round3(ride / 2), at: inWater(place, AFLOAT - 0.018), ...here },
    { t: ride, at: inWater(place), ...here },
  ], { clock: 'lesson', loop: [0, ride], puff, seed: place + 5 });
}

/**
 * It jumps at second `when`: gathers itself, goes up and out towards the
 * child in an arc, goes into the water in front of its place JUMP.air seconds
 * later, is right under for a moment, and comes up with its head out at its
 * lily pad.
 */
const jumps = (place, id, when) => {
  const up = { at: onLog(place), yaw: looksFromLog(place), stop: true };
  const down = { yaw: looksFromWater(place), stop: true };
  const land = when + JUMP.air;
  return frog(id, [
    { t: 0, ...up, squash: 1 },
    { t: when - 0.32, ...up, squash: 1 },
    { t: when, ...up, squash: 0.78, arc: JUMP.high },
    { t: land, at: inWater(place, UNDER.y), ...down, squash: UNDER.squash, size: UNDER.size },
    { t: land + 0.16, at: inWater(place, UNDER.y), ...down, squash: UNDER.squash, size: UNDER.size },
    { t: land + 0.42, at: inWater(place, AFLOAT + 0.08), ...down, squash: 1.08, size: 1 },
    { t: land + 0.64, at: inWater(place), ...down, squash: 1 },
    { t: HOLD, at: inWater(place), ...down, squash: 1 },
  ], { stretch: 0.3, seed: place, puff: [land + 0.8] });
};
/** When a frog that jumps at `when` has its head out of the water again. */
const landed = (when) => when + JUMP.air + 0.5;

/**
 * It comes back at second `when`: one hop up out of the water onto its place
 * on the log, looking at the child all the way.
 */
const comesBack = (place, id, when, puff = []) => {
  const down = { at: inWater(place), yaw: looksFromWater(place), stop: true };
  const up = { at: onLog(place), yaw: looksFromLog(place), stop: true };
  return frog(id, [
    { t: 0, ...down, squash: 1 },
    { t: Math.max(0.02, when - 0.25), ...down, squash: 1 },
    { t: when, ...down, squash: 0.76, arc: BACK.high },
    { t: when + BACK.air, ...up, squash: 0.82 },
    { t: when + BACK.air + 0.2, ...up, squash: 1.05 },
    { t: when + BACK.air + 0.36, ...up, squash: 1 },
    { t: HOLD, ...up, squash: 1 },
  ], { stretch: 0.16, seed: place, puff });
};
/** How long coming back takes, from the hop to sitting still. */
const BACK_TAKES = BACK.air + 0.36;

/**
 * It is not wanted for this sum, and goes at second `when`: a hop out of the
 * water onto the mound at the end of the log, a look at the child, and a hop
 * away behind the mound.
 */
const goesAway = (place, id, when) => {
  const down = { at: inWater(place), yaw: looksFromWater(place), stop: true };
  const mound = { at: ON_MOUND, yaw: toChild(ON_MOUND[0], ON_MOUND[2]), stop: true };
  return frog(id, [
    { t: 0, ...down, squash: 1 },
    { t: Math.max(0.02, when - 0.22), ...down, squash: 1 },
    { t: when, ...down, squash: 0.78, arc: 0.5 },
    { t: when + 0.62, ...mound, squash: 0.82 },
    { t: when + 0.8, ...mound, squash: 1 },
    { t: when + 1.05, ...mound, squash: 0.8, arc: 0.36 },
    { t: when + 1.55, at: AWAY, yaw: mound.yaw, stop: true, size: 0.0001 },
    { t: HOLD, at: AWAY, yaw: mound.yaw, stop: true, size: 0.0001 },
  ], { stretch: 0.16, seed: place, puff: [when + 0.84] });
};

/** And it comes home at second `when`: up onto the mound from behind it, and one hop along onto its place on the log. */
const comesHome = (place, id, when, puff = []) => {
  const mound = { at: ON_MOUND, yaw: toChild(ON_MOUND[0], ON_MOUND[2]), stop: true };
  const up = { at: onLog(place), yaw: looksFromLog(place), stop: true };
  return frog(id, [
    { t: 0, at: AWAY, yaw: mound.yaw, stop: true, size: 0.0001 },
    { t: Math.max(0.02, when), at: AWAY, yaw: mound.yaw, stop: true, size: 0.0001, arc: 0.4 },
    { t: when + 0.5, ...mound, squash: 0.82, size: 1 },
    { t: when + 0.68, ...mound, squash: 1 },
    { t: when + 0.86, ...mound, squash: 0.8, arc: 0.42 },
    { t: when + 0.86 + BACK.air, ...up, squash: 0.82 },
    { t: when + 1.06 + BACK.air, ...up, squash: 1.05 },
    { t: when + 1.22 + BACK.air, ...up, squash: 1 },
    { t: HOLD, ...up, squash: 1 },
  ], { stretch: 0.16, seed: place, puff });
};
const HOME_TAKES = 1.22 + BACK.air;

/** The splash where a frog goes into the water, at second `when`: a ring of drops, and rings on the water. */
const splash = (id, place, when, big = 1) => ({
  id, build: 'splash', contact: false, castShadow: false,
  params: { during: `${round3(when)} ${round3(when)}`, drops: Math.round(30 * big), size: 0.05, high: round3(0.4 * big), wide: round3(0.46 * big), rings: 3, across: round3(0.85 * big), color: '#f4fffd', seed: place },
  position: at(inWater(place)[0], WATER + 0.03, WET.z + 0.08),
});

/* ----------------------------------------------------------- the numbers -- */

/**
 * The counts: a white number on a round disc shaped like a lily pad
 * (`padcount`), of the colour it counts in (blue, purple, green). One stands
 * over each frog on the log; a taken frog has its own over it in the water.
 */
const COUNT = {
  log: { radius: 0.13, y: round3(SEAT + FROG.tall + 0.05 + 0.13), z: LOG.z },
  water: { radius: 0.12, y: round3(AFLOAT + FROG.tall + 0.05 + 0.12), z: WET.z + 0.04 },
};

/**
 * The count `n` over the frog of `place`, on the log or in the water (`where`),
 * in `colour`. It lands at second `when` (0: it is there from the start) and,
 * if `gone` is given, is taken down again then.
 */
function count(where, place, n, colour, name, when = 0, gone = null) {
  const { radius, y, z } = COUNT[where];
  const spot = [where === 'log' ? PLACES[place - 1] : inWater(place)[0], y, z];
  const still = { at: spot, yaw: 0, stop: true };
  const steps = [];
  if (when > 0) {
    steps.push({ t: 0, ...still, size: 0.0001 }, { t: when, ...still, size: 0.0001 }, { t: when + 0.16, ...still, size: 1.18 }, { t: when + 0.3, ...still, size: 1 });
  } else {
    steps.push({ t: 0, ...still, size: 1 });
  }
  if (gone !== null) steps.push({ t: gone, ...still, size: 1 }, { t: gone + 0.15, ...still, size: 0.0001 });
  steps.push({ t: HOLD, ...still, size: gone !== null ? 0.0001 : 1 });
  return {
    id: `count${name}${where === 'water' ? 'Wet' : ''}${place}n${n}${when ? `at${Math.round(when * 100)}` : ''}${gone !== null ? `to${Math.round(gone * 100)}` : ''}`,
    build: 'padcount', contact: false, castShadow: false,
    params: { char: String(n), radius, color: colour },
    position: at(...spot),
    perform: tidy({ path: steps }),
  };
}

/**
 * The written sum, in one line over the frogs: "5 − 2 = 3". It is always in
 * the middle: as a new part is written, the parts already there move along to
 * make room. `parts` is how many parts the line has; `k` which of them this is.
 */
const SUM = { y: 2.2, z: -3.1, tall: 0.46, apart: 0.58, deep: 0.12 };
const sumX = (k, parts) => round3(LOG.x + (k - (parts - 1) / 2) * SUM.apart);

/**
 * One part of the sum: a number, or a sign. `from` and `to`: how many parts
 * the line has as the step begins and once it has moved along (the same: it
 * stays where it is). `pops`: the second it is first written (0: it is there
 * already).
 */
function part(id, what, colour, k, { from, to = from, pops = 0, slides = 0.2 }) {
  const lift = what.sign ? SUM.tall / 2 : 0;
  const a = [sumX(k, from), SUM.y + lift, SUM.z];
  const b = [sumX(k, to), SUM.y + lift, SUM.z];
  const steps = [];
  if (pops > 0) {
    steps.push({ t: 0, at: b, stop: true, size: 0.0001 }, { t: pops, at: b, stop: true, size: 0.0001 }, { t: pops + 0.18, at: b, stop: true, size: 1.14 }, { t: pops + 0.32, at: b, stop: true, size: 1 });
  } else if (to !== from) {
    steps.push({ t: 0, at: a, stop: true, size: 1 }, { t: slides, at: a, stop: true, size: 1 }, { t: slides + 0.5, at: b, stop: true, size: 1 });
  } else {
    steps.push({ t: 0, at: b, stop: true, size: 1 });
  }
  steps.push({ t: HOLD, at: b, stop: true, size: 1 });
  return {
    id, contact: false, castShadow: false,
    ...(what.sign
      ? { build: 'sumsign', params: { sign: what.sign, size: 0.34, weight: 0.27, color: colour, depth: 0.1 } }
      : { build: 'letter3d', params: { char: String(what.digit), height: SUM.tall, depth: SUM.deep, drop: 0, color: colour, float: false, shadow: false } }),
    position: at(...(pops > 0 ? b : a)),
    perform: tidy({ path: steps.map((s) => ({ yaw: 0, ...s })) }),
  };
}

/** The lesson's name, where the sum will be written, with its Hindi under it. */
const named = signs(font, { word: { x: LOG.x, y: 2.32, z: SUM.z, most: 0.4, widest: 3.4 }, hindi: { y: 1.56, height: 0.68 } });
/**
 * The name stands still, square to the child, in shallow letters, as the sum does that is written in its place;
 * and its Hindi is written straight on the page in the same blue: a card of any pale colour is grey on cream.
 */
const sign = (...told) => named(...told).map((one) => (one.build === 'glyph'
  ? { ...one, params: { ...one.params, bare: true, ink: FIRST } }
  : { ...one, params: { ...one.params, float: false, depth: SUM.deep } }));

/* --------------------------------------------------------------- steps -- */

/** The three sums: how many sit on the log, and how many jump off. */
const SUMS = [{ a: 5, b: 2 }, { a: 4, b: 3 }, { a: 5, b: 1 }];

const HELLO = { en: 'Hello kids! Today we will take away.', hi: 'नमस्ते बच्चो! आज हम घटाना सीखेंगे।' };
/** The board lesson's own lines (tools/build/subsingle.js), as it has always said them. */
const SAY = {
  first: (a) => ({ en: `Count these first — ${a}.`, hi: `पहले गिनो — ${a}।` }),
  take: (b) => ({ en: `Take ${b} away.`, hi: `${b} हटा दो।` }),
  leaves: (a, b) => ({ en: `${a} take away ${b} leaves ${a - b}.`, hi: `${a} में से ${b} गए, बचे ${a - b}।` }),
};

const objects = new Map();
/** One of each: the frog sitting at place 1 is the same object in every step it only sits in. */
const put = (object) => { if (!objects.has(object.id)) objects.set(object.id, object); return object.id; };
const STEPS = [];

/** How long one count takes to follow the one before. */
const BEAT = 0.4;

// "Hello kids!": five frogs on the log, and the lesson's name over them. They say hello one after another, each
// with a puff of its throat, and once the voice has finished the one in the middle croaks.
{
  const hello = [1, 2, 3, 4, 5].map((place) => {
    const wave = 1.3 + (place - 1) * 0.3;
    return place === 3
      ? { ...sits(place, [wave, 5.7], { name: 'Hello', calls: 5.7 }), sound: 'frog.mp3' }
      : sits(place, [wave], { name: 'Hello' });
  });
  STEPS.push({
    say: HELLO, length: 7500,
    show: [...hello.map(put), ...sign('Title', 'TAKE AWAY', 'घटाना', FIRST).map(put)],
  });
}

/** Where each frog is as a sum begins: 'log', 'water' (it jumped in the last sum) or 'away' (it hopped off over the bank). */
const whereIs = { 1: 'log', 2: 'log', 3: 'log', 4: 'log', 5: 'log' };

SUMS.forEach(({ a, b }, s) => {
  const left = a - b;
  const all = Array.from({ length: a }, (_, i) => i + 1);
  const kept = all.slice(0, left);
  const taken = all.slice(left);
  const n = s + 1;

  // "Count these first — 5." Those the sum needs hop back up onto the log, one at a time; one it does not need
  // hops away. Then each frog on the log is counted, and the number is written over them.
  {
    const frogs = [];
    const comers = [1, 2, 3, 4, 5].filter((place) => place <= a && whereIs[place] !== 'log');
    const goers = [1, 2, 3, 4, 5].filter((place) => place > a && whereIs[place] === 'water');
    // When each comer is sitting on the log and looking at the child.
    let ready = 0;
    const hop = new Map();
    let when = FIRST_BACK + (goers.length ? 0.55 : 0);
    for (const place of comers) {
      // One that went away comes home over the bank while the others are hopping up out of the water.
      if (whereIs[place] === 'away') {
        hop.set(place, FIRST_BACK + 0.55);
        ready = Math.max(ready, FIRST_BACK + 0.55 + HOME_TAKES);
        continue;
      }
      hop.set(place, when);
      ready = Math.max(ready, when + BACK_TAKES);
      when += NEXT_BACK;
    }
    const from = comers.length ? round3(ready + 0.35) : 0.9;
    const counted = (place) => round3(from + (place - 1) * BEAT);
    for (const place of [1, 2, 3, 4, 5]) {
      if (place <= a) {
        const puff = [counted(place) + 0.05];
        if (whereIs[place] === 'log') frogs.push(put(sits(place, puff)));
        else if (whereIs[place] === 'water') frogs.push(put(comesBack(place, `frog${place}Back${n}`, hop.get(place), puff)));
        else frogs.push(put(comesHome(place, `frog${place}Home${n}`, hop.get(place), puff)));
        whereIs[place] = 'log';
      } else if (whereIs[place] === 'water') {
        frogs.push(put(goesAway(place, `frog${place}Away${n}`, FIRST_BACK)));
        whereIs[place] = 'away';
      }
    }
    const counts = all.map((place) => put(count('log', place, place, FIRST, 'First', counted(place))));
    const total = round3(from + a * BEAT + 0.15);
    STEPS.push({
      say: SAY.first(a), length: Math.max(6500, Math.ceil((total + 2.2) * 2) * 500),
      show: [...frogs, ...counts, put(part(`sum${n}First`, { digit: a }, FIRST, 0, { from: 1, pops: total }))],
    });
  }

  // "Take 2 away." The last ones jump off the log into the water, one after another, and come up at their pads; a purple count stands over each.
  {
    const frogs = [];
    const marks = [];
    all.forEach((place) => {
      const k = taken.indexOf(place);
      if (k < 0) {
        frogs.push(put(sits(place)));
        marks.push(put(count('log', place, place, FIRST, 'First')));
        return;
      }
      const when = round3(FIRST_OFF + k * NEXT_OFF);
      frogs.push(put(jumps(place, `frog${place}Off${n}`, when)));
      marks.push(
        put(count('log', place, place, FIRST, 'First', 0, round3(when - 0.3))),
        put(count('water', place, k + 1, SECOND, 'Taken', round3(landed(when) + 0.05))),
        put(splash(`splashOff${n}p${place}`, place, round3(when + JUMP.air))),
      );
      whereIs[place] = 'water';
    });
    const done = landed(FIRST_OFF + (b - 1) * NEXT_OFF);
    STEPS.push({
      say: SAY.take(b), length: Math.max(7000, Math.ceil((done + 2.4) * 2) * 500),
      show: [
        ...frogs, ...marks,
        put(part(`sum${n}FirstAside`, { digit: a }, FIRST, 0, { from: 1, to: 3 })),
        put(part(`sum${n}Minus`, { sign: 'minus' }, SECOND, 1, { from: 3, pops: 0.5 })),
        put(part(`sum${n}Second`, { digit: b }, SECOND, 2, { from: 3, pops: 0.66 })),
      ],
    });
  }

  // "5 take away 2 leaves 3." The ones taken are in the water; the ones left on the log are counted again, in green.
  {
    const counted = (i) => round3(0.9 + i * BEAT);
    const answer = round3(0.9 + left * BEAT + 0.2);
    STEPS.push({
      say: SAY.leaves(a, b), length: 7500,
      show: [
        // Once the answer is written, the ones that are left jump for joy, one after another; and when the voice has done, the first of them croaks.
        ...kept.map((place, i) => put(cheers(place, [counted(i) + 0.05], round3(answer + 0.85 + i * 0.16), i === 0 ? 5.7 : null))),
        ...taken.map((place) => put(floats(place))),
        ...kept.map((place, i) => put(count('log', place, place, ANSWER, 'Answer', counted(i)))),
        ...taken.map((place, k) => put(count('water', place, k + 1, SECOND, 'Taken'))),
        put(part(`sum${n}FirstAlong`, { digit: a }, FIRST, 0, { from: 3, to: 5 })),
        put(part(`sum${n}MinusAlong`, { sign: 'minus' }, SECOND, 1, { from: 3, to: 5 })),
        put(part(`sum${n}SecondAlong`, { digit: b }, SECOND, 2, { from: 3, to: 5 })),
        put(part(`sum${n}Equals`, { sign: 'equals' }, ANSWER, 3, { from: 5, pops: answer })),
        put(part(`sum${n}Answer`, { digit: left }, ANSWER, 4, { from: 5, pops: round3(answer + 0.16) })),
      ],
    });
  }
});

/* --------------------------------------------------------------- stage -- */

const props = [];
const prop = (p) => props.push(p);

prop({ build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#8a6a3a', strength: 0.32 } });
prop({
  build: 'frogpool', position: at(POND.x, 0, POND.z), contact: false,
  _comment: 'The pond: turquoise water with a turf rim, and a grassy mound with reeds and bulrushes at each end for the log to lie on. Nothing tall stands behind the frogs.',
  params: {
    wide: POND.wide, deep: POND.deep, corner: POND.corner, height: WATER,
    mound: MOUND.x, moundZ: round3(LOG.z - POND.z), moundWide: MOUND.wide, moundDeep: MOUND.deep, moundTop: MOUND.top,
  },
});
prop({
  build: 'poollog', position: at(LOG.x, LOG.y, LOG.z), contact: false,
  _comment: 'The log the frogs sit on: from mound to mound, straight across in front of the child, a little under their eyes.',
  params: { long: LOG.long, radius: LOG.radius },
});
[1, 2, 3, 4, 5].forEach((place) => {
  prop({
    build: 'lilypad', position: at(...padAt(place)), contact: false, castShadow: false,
    _comment: place === 1 ? 'A lily pad in front of each place on the log: the frog of that place jumps down into the water and comes up with its chin at it.' : undefined,
    params: { radius: PAD.radius, turn: 215 + place * 23 },
  });
});
// Lotus at the two far corners of the water, behind the log's ends, and a few small pads beside them: none behind a frog.
for (const [x, z, r, turn, flower] of [
  [-2.12, -0.5, 0.2, 40, true], [2.1, -0.52, 0.21, 150, true],
  [-1.6, -0.62, 0.12, 300, false], [1.5, -0.6, 0.13, 20, false], [-2.2, 0.28, 0.13, 100, false], [2.22, 0.3, 0.12, 250, false],
]) {
  prop({ build: 'lilypad', position: at(POND.x + x, WATER, POND.z + z), contact: false, castShadow: false, params: { radius: r, turn, ...(flower ? { flower: true } : {}) } });
}

const stage = {
  id: STAGE,
  _comment:
    'The place of the frogs lesson (taking away): a plain cream page, and on it one small pond with a log across it. ' +
    'The pond is turquoise water with a turf rim; a grassy mound with reeds stands at each end and the log lies from one to the other, straight across in front of the child, a little under their eyes. ' +
    'Five lily pads float in front of the log, one before each place on it, and a lotus at each far corner. Five frogs sit on the log; a frog that is taken away jumps down into the water and comes up at its pad. ' +
    'It was a village pond with trees, hills and a hut, and the frogs were five dark dots in it. No animal lives here but the lesson\'s frogs: a child counting must find only them. ' +
    'Drawn by app/src/builders/studio.js and froglog.js. The child sits at 0 0 0 and looks along -z. WRITTEN BY tools/build/takeaway.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.46 },
  sun: { position: '-1.2 9 4', color: '#fff6e6', intensity: 0.9, _comment: 'High, and a little in front of the frogs: it lights the face of every frog, and each frog\'s shadow falls on the log under it and not down the front of the log.' },
  light: { sky: '#ffffff', ground: '#f6e6c2', intensity: 0.56, _comment: 'Plenty of soft light from all round, and warm from below: a frog\'s chin and belly are never dark.' },
  shadows: true,
  shadow: { extent: 8, mapSize: 3072, centre: at(0, 0, LOG.z), contact: 0.3, contactLift: 0.012, _comment: 'Everything stands within a few metres of the child, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: at(0, EYE, 0), facing: 0 },
  props: props.map((p) => JSON.parse(JSON.stringify(p))),
};

/* -------------------------------------------------------------- lesson -- */

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add } = stepsFor(LESSON, tables, old);
for (const s of STEPS) add(s.say, s.length, { show: s.show });

const placed = [...objects.values()];

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Taking away, with frogs on a log over a little pond on a plain page: the sheet\'s LKG Maths "Taking away with objects (up to 5)". "Hello kids!" first, with five frogs sitting on the log and TAKE AWAY over them. ' +
    'Then three sums of three steps each (5 - 2, 4 - 3, 5 - 1), in the words of the board lesson math-ukg-sub-single. ' +
    '"Count these first — 5." lands a blue count over each frog in turn (each puffs its throat as it is counted) and writes a big blue 5 over them. ' +
    '"Take 2 away." writes "- 2" beside it in purple; the last two frogs jump off the log into the water, one after the other, each with a splash, and come up with their heads out at their lily pads, a purple count over each. ' +
    '"5 take away 2 leaves 3." shows the two in the water and the three left on the log, counted again in green, and finishes the sum with "= 3" in green; the three then give a jump for joy. ' +
    'Before the next sum the frogs it needs hop back up onto the log one at a time, and one it does not need hops away over the bank, so nothing appears from nowhere. ' +
    'Words, place and parts all come from tools/build/takeaway.js: change them there.',
  objects: placed,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${placed.length} objects, ${steps.length} steps: ${steps.map((s) => s.duration).join(' ')}`);
