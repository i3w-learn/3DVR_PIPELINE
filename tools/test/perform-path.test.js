/**
 * The path maths of app/src/behaviours/perform.js.
 *
 * That file moves the animals of dozens of lessons, so a change to it is
 * checked two ways here:
 *
 *  1. Every path in every lesson is played by the maths as it stands and by a
 *     copy of the maths as it was before `exact` was added (kept below, never
 *     to be edited). Where it is, how it is turned and how big it is must be
 *     the same at every moment. A part that does not ask for `exact` has not
 *     moved by a hair.
 *  2. With `exact`, nothing goes past a place it is given: on the climbing
 *     mouse that tumbled onto its back, and on every path in every lesson.
 *
 * Run: node --test tools/test/*.test.js
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import { LESSONS_DIR } from '../lib/paths.js';

// perform.js is written for the page: it registers itself with A-Frame and listens to the stage as it loads.
globalThis.document ??= { querySelector: () => null };
globalThis.AFRAME ??= { registerComponent() {} };
const { readPath, placeAt } = await import('../../app/src/behaviours/perform.js');

const DEG = Math.PI / 180;
const CHANNELS = ['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'size'];

/* ---- The maths as it was (perform.js at commit 82e41eb9). A fixed copy to measure against: do not edit. ---- */

const REST = { pitch: 0, roll: 0, size: 1 };
const nearest = (from, to) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from));

function channelBefore(times, values, stops, loopAt) {
  const n = times.length;
  const slope = new Float64Array(n);
  for (let i = 0; i < n; i += 1) {
    if (stops[i] || i === 0 || i === n - 1) continue;
    const a = times[i] - times[i - 1], b = times[i + 1] - times[i];
    slope[i] = (((values[i] - values[i - 1]) / a) * b + ((values[i + 1] - values[i]) / b) * a) / (a + b);
  }
  if (n > 1) {
    if (!stops[0]) slope[0] = (values[1] - values[0]) / (times[1] - times[0]);
    if (!stops[n - 1]) slope[n - 1] = (values[n - 1] - values[n - 2]) / (times[n - 1] - times[n - 2]);
  }
  if (loopAt >= 0 && !stops[n - 1]) slope[n - 1] = slope[loopAt];
  return { values, slope };
}

function readPathBefore(score) {
  const way = score.path;
  const times = way.map((p) => p.t);
  const stops = way.map((p) => Boolean(p.stop));
  const loopAt = score.loop ? times.findIndex((t) => Math.abs(t - score.loop[0]) < 1e-6) : -1;
  const track = (values, still = stops) => channelBefore(times, values, still, loopAt);
  const out = { times, arcs: way.map((p) => p.arc ?? 0), loop: score.loop ?? null };
  ['x', 'y', 'z'].forEach((axis, k) => { out[axis] = track(way.map((p) => p.at[k])); });

  const nose = (score.nose ?? 0) * DEG;
  const yaw = [];
  way.forEach((p, i) => {
    let a;
    if (p.yaw !== undefined) a = p.yaw * DEG;
    else {
      let dx = out.x.slope[i], dz = out.z.slope[i];
      if (Math.hypot(dx, dz) < 1e-4) {
        const [from, to] = i > 0 ? [way[i - 1], p] : [p, way[i + 1] ?? p];
        dx = to.at[0] - from.at[0]; dz = to.at[2] - from.at[2];
      }
      a = Math.hypot(dx, dz) < 1e-4 ? (yaw[i - 1] ?? 0) : Math.atan2(dx, dz) + nose;
    }
    yaw.push(i ? nearest(yaw[i - 1], a) : a);
  });
  out.yaw = track(yaw);
  for (const [name, rest] of Object.entries(REST)) {
    const scale = name === 'size' ? 1 : DEG;
    let held = rest;
    out[name] = track(way.map((p) => { held = p[name] ?? (name === 'size' ? held : rest); return held * scale; }));
  }
  return out;
}

function piece(times, t) {
  const last = times.length - 1;
  if (last < 1 || t <= times[0]) return [0, 0, 0];
  if (t >= times[last]) return [last - 1, 1, times[last] - times[last - 1]];
  let i = 0;
  while (t >= times[i + 1]) i += 1;
  const long = times[i + 1] - times[i];
  return [i, (t - times[i]) / long, long];
}

function valueAt({ values, slope }, i, u, long) {
  if (!long) return values[i];
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * values[i] + (u3 - 2 * u2 + u) * long * slope[i]
    + (3 * u2 - 2 * u3) * values[i + 1] + (u3 - u2) * long * slope[i + 1];
}

function placeAtBefore(read, t, out) {
  const [i, u, long] = piece(read.times, t);
  out.x = valueAt(read.x, i, u, long);
  out.y = valueAt(read.y, i, u, long) + read.arcs[i] * 4 * u * (1 - u);
  out.z = valueAt(read.z, i, u, long);
  return out;
}

/* ---- End of the fixed copy. ---- */

/** How it is turned and how big it is at second `t`: what `tick` reads off the path. */
const turnedAt = (read, t) => {
  const [i, u, long] = piece(read.times, t);
  return ['yaw', 'pitch', 'roll', 'size'].map((name) => valueAt(read[name], i, u, long));
};

/** Every part in every lesson: { lesson, id, score }. */
function everyScore() {
  const found = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) { walk(file); continue; }
      if (!entry.name.endsWith('.json') || entry.name === 'index.json') continue;
      const lesson = JSON.parse(fs.readFileSync(file, 'utf8'));
      for (const object of lesson.objects ?? []) {
        if (object.perform?.path) found.push({ lesson: path.basename(entry.name, '.json'), id: object.id, score: object.perform });
      }
    }
  };
  walk(LESSONS_DIR);
  return found;
}

const SCORES = everyScore();
/** The parts as their lessons have them, less any that ask for `exact`: those are not played the old way. */
const AS_BEFORE = SCORES.filter(({ score }) => !score.exact);

/** The furthest any number of a piece goes outside its two ends, over the whole path. In the channel's own units. */
function furthestPast(read, name) {
  let worst = 0;
  for (let i = 0; i + 1 < read.times.length; i += 1) {
    const long = read.times[i + 1] - read.times[i];
    if (!long) continue;
    const low = Math.min(read[name].values[i], read[name].values[i + 1]);
    const high = Math.max(read[name].values[i], read[name].values[i + 1]);
    for (let k = 0; k <= 50; k += 1) {
      const v = valueAt(read[name], i, k / 50, long);
      worst = Math.max(worst, low - v, v - high);
    }
  }
  return worst;
}

test('there are paths to test', () => {
  const lessons = new Set(AS_BEFORE.map((one) => one.lesson));
  console.log(`      ${AS_BEFORE.length} paths in ${lessons.size} lessons`);
  // Fewer than there were: a lesson rebuilt as a play of its own (app/src/builders/) has no `perform` paths.
  // 87 paths in 7 lessons belong to lessons that are not being rebuilt (dinosaurs, birds, water animals ...): never fewer than those.
  assert.ok(AS_BEFORE.length >= 87 && lessons.size >= 7);
});

test('a path that does not ask for `exact` is read exactly as before', () => {
  for (const { lesson, id, score } of AS_BEFORE) {
    const now = readPath(score), was = readPathBefore(score);
    assert.deepEqual(now.times, was.times, `${lesson} ${id}: times`);
    assert.deepEqual(now.arcs, was.arcs, `${lesson} ${id}: arcs`);
    for (const name of CHANNELS) {
      assert.deepEqual([...now[name].values], [...was[name].values], `${lesson} ${id}: ${name} values`);
      assert.deepEqual([...now[name].slope], [...was[name].slope], `${lesson} ${id}: ${name} slopes`);
    }
  }
});

test('and is in the same place, turned the same way, at every twentieth of a second', () => {
  let moments = 0;
  const now = { x: 0, y: 0, z: 0 }, was = { x: 0, y: 0, z: 0 };
  for (const { lesson, id, score } of AS_BEFORE) {
    const readNow = readPath(score), readWas = readPathBefore(score);
    const end = readWas.times[readWas.times.length - 1];
    for (let t = 0; t <= end + 0.05; t += 0.05) {
      placeAt(readNow, t, now);
      placeAtBefore(readWas, t, was);
      assert.deepEqual(now, was, `${lesson} ${id}: where it is at second ${t.toFixed(2)}`);
      assert.deepEqual(turnedAt(readNow, t), turnedAt(readWas, t), `${lesson} ${id}: how it is turned at second ${t.toFixed(2)}`);
      moments += 1;
    }
  }
  console.log(`      ${moments} moments compared, none different`);
});

/**
 * The mouse of Hickory Dickory Dock going up the clock, written the plain
 * way: it runs to the corner and climbs without stopping at the foot or at
 * the top of the climb. (Its lesson makes both of those a `stop` instead.)
 */
const CLIMB = {
  path: [
    { t: 0, at: [0.4, 0, -3.04], yaw: 100, stop: true },
    { t: 0.5, at: [0.4, 0, -3.04], yaw: 90, stop: true },
    { t: 1, at: [0.569, 0.45, -3.14], yaw: 180, pitch: -85 },
    { t: 3.2, at: [0.569, 2.292, -3.14], yaw: 180, pitch: -85 },
    { t: 3.8, at: [0.69, 2.807, -3.273], yaw: 78, stop: true },
    { t: 4.4, at: [0.69, 2.807, -3.273], yaw: 78, stop: true },
  ],
};

test('the fault: without `exact` the climbing mouse turns on past nose-up, onto its back', () => {
  const read = readPath(CLIMB);
  const past = furthestPast(read, 'pitch') / DEG;
  assert.ok(past > 30, `it goes ${past.toFixed(1)} degrees past the 85 it was given`);
  // And it drifts off the corner of the clock while it climbs.
  assert.ok(furthestPast(read, 'x') > 0.03);
});

test('with `exact` the mouse keeps nose-up and keeps to the corner, all the way up', () => {
  const read = readPath({ ...CLIMB, exact: true });
  for (const name of CHANNELS) assert.ok(furthestPast(read, name) < 1e-9, `${name} goes past a place it was given`);
  for (let t = 1; t <= 3.2; t += 0.05) {
    const [, pitch] = turnedAt(read, t);
    assert.ok(Math.abs(pitch / DEG + 85) < 1e-9, `nose-up at second ${t.toFixed(2)}`);
    const at = placeAt(read, t, {});
    assert.ok(Math.abs(at.x - 0.569) < 1e-9 && Math.abs(at.z + 3.14) < 1e-9, `on the corner at second ${t.toFixed(2)}`);
  }
  // It still climbs without a stop: it is moving up as it passes the foot of the climb.
  assert.ok(read.y.slope[2] > 0.5);
});

test('with `exact`, no path of any lesson goes past a place it is given', () => {
  for (const { lesson, id, score } of SCORES) {
    const read = readPath({ ...score, exact: true });
    for (const name of CHANNELS) {
      const past = furthestPast(read, name);
      assert.ok(past < 1e-9, `${lesson} ${id}: ${name} goes ${past} past`);
    }
  }
});
