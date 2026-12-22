#!/usr/bin/env node
/**
 * The Hare and the Tortoise (खरगोश और कछुआ), told in STORY MODE: a race along
 * a wide sandy path that winds through a storybook forest, with the child
 * taken from scene to scene of it, close beside the tortoise all the way.
 *
 *   node tools/build/storyharetortoise.js    rewrites app/stages/daudpath.json
 *                                            and app/lessons/eng-lkg-story-hare-tortoise.json
 *
 * Manas, 21 December 2026: "it should be in the story mode so student can see
 * that"; "it should be like student can able to see the tortoise", and "it
 * should be look like cool and story telling". And on 22 December, of the
 * race as it was then (a short path on a picture-book farm): "this should be
 * made some real and cool like this" (a story film: a lush forest, huge old
 * trees with thick roots, soft green light, a wide sandy path winding away,
 * flowers and butterflies along it, the rabbit asleep against the roots of a
 * big tree right beside the path and the tortoise walking past), "because
 * the path look so small and it not working as we wanted". So:
 *
 * THE FIRST RULE: the child sees the tortoise, whole and close, in every
 * step. He walks in the lane on the child's side of the path, about three
 * metres from them, near the middle of what they see; nothing stands
 * between him and the child (no fern, no flower, no root).
 *
 * THE PLACE (`daudpath`) is an old forest (app/src/builders/raceforest.js):
 * big trees close on both sides with their crowns overhead, leaf litter and
 * moss underfoot, ferns, flowers in drifts of every colour along the path,
 * toadstools, fallen trunks, beams of sunlight, and far trees paling into a
 * warm mist. The path is three metres wide, of pale sand, and at every place
 * the child stands it is seen winding away into the forest, ahead and behind:
 * each scene lies in a dell, level where the animals act and rising gently
 * all round, so the far path climbs into view instead of lying edge-on.
 *
 * THE STORY IS TOLD IN THREE SCENES, each its own dell a long way from the
 * others. The view cuts softly from one to the next (app/src/behaviours/
 * travel.js: a place more than fourteen metres off is a cut through dark,
 * not a walk), and a scene the child is not in is not drawn. In each the
 * child faces the same way, with the path crossing three and a half metres
 * ahead and the race going from their left to their right:
 *
 *   A  the START     steps 1 to 4: bunting between two trees, balloons, forest
 *                    animals watching. Hello; the hare's boast and his dash up
 *                    the path and back; "let us have a race"; go! and the hare
 *                    streaks off up the winding path and out of sight
 *   C  the OLD TREE  steps 5 and 6: the biggest tree in the forest, right by the
 *                    path. The hare looks back, yawns, curls up between its
 *                    roots and sleeps (eyes shut, Z z z); the tortoise plods
 *                    past him, right in front of the child
 *   D  the FINISH    steps 7 to 10: a chequered line, a red ribbon, bunting,
 *                    balloons, the animals of the forest. The tortoise walks
 *                    through the ribbon with the hare still asleep under his
 *                    tree a little way back up the path; the hare wakes, runs,
 *                    too late; the cheering; the moral
 *
 * The voice waits until the dark of a cut has lifted (lesson-sync.js), so
 * the acting of a step that opens with a cut begins that much later (`CUT`).
 * No step is shorter than it was.
 *
 * Told in the story pattern of tools/build/storycrow.js: the title and
 * "Hello kids!" first, then one beat of the story a step with its key word in
 * solid letters and its Hindi on a card, the animals acting the beat while
 * the voice tells it, and the moral last. The ten sentences are the lesson's
 * own, word for word, so every recorded clip still belongs to its step.
 *
 * Each animal's part is a score in seconds from the start of its step
 * (`perform`). If a recorded line runs longer, `npm run content:timing`
 * lengthens the step; move the beats, not the words.
 *
 * The sheet asked for: LKG English "Story: The Hare and the Tortoise", and
 * Hindi "कहानी: खरगोश और कछुआ".
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { heightAt, offLine, seeded, through } from '../../app/src/builders/raceforest-plan.js';
import { letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-lkg-story-hare-tortoise';
const STAGE = 'daudpath';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };
const round = (v) => Number(v.toFixed(3));
const r2 = (v) => Number(v.toFixed(2));
const TINY = 0.0001;
const DEG = Math.PI / 180;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);

/* ---------------------------------------------------- the three scenes -- */

/** The path is this wide, everywhere. */
const PATH_WIDE = 3;
/** In front of the child the middle of the path is this far ahead of where they stand. */
const PATH_Z = -3.5;
/** The two lanes: the tortoise's on the child's side of the path, the hare's on the far side (metres to the runner's right of the middle). */
const TLANE = 0.8;
const HLANE = -0.75;
/**
 * The dell each scene lies in, from where the child stands (raceforest-plan.js `heightAt`): level for eleven metres
 * round the story, and risen six and a half metres by sixty metres out. It is why the far path is seen.
 */
const DELL = [0, -2, 11, 60, 6.5];
const ground = (x, z) => heightAt(DELL, x, z);
/** Where the child's eyes are, from where they stand. */
const EYE = [0, 0.2];
const EYE_HIGH = 1.25;

/** How far a place is from the straight line between two others (x, z). */
function offSeg([px, pz], [ax, az], [bx, bz]) {
  const dx = bx - ax, dz = bz - az;
  const k = clamp01(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1));
  return Math.hypot(px - ax - dx * k, pz - az - dz * k);
}

/**
 * One scene: where in the land it is (`ox`: they are in a row, two hundred metres apart), the places its path goes
 * through (from where the child stands), and the place on the path that is counted from (`zero`).
 *
 * Places along the path are given as `s` metres from that zero, and `side` metres to the runner's RIGHT of the middle
 * of the path. Where the path crosses in front of the child, the runner's right is the child's side.
 */
function scene(key, ox, knots, zero) {
  const line = through(knots, 10);
  const track = line.map(([x, z]) => ({ x, z, s: 0 }));
  for (let i = 1; i < track.length; i += 1) track[i].s = track[i - 1].s + Math.hypot(track[i].x - track[i - 1].x, track[i].z - track[i - 1].z);
  const nearest = (x, z) => track.reduce((best, p) => (Math.hypot(p.x - x, p.z - z) < Math.hypot(best.x - x, best.z - z) ? p : best));
  const from = nearest(...zero).s;
  for (const p of track) p.s -= from;

  /** The middle of the path `s` metres along, from where the child stands. */
  const middle = (s) => {
    let i = track.findIndex((p) => p.s >= s);
    if (i < 0) i = track.length - 1;
    if (i === 0) i = 1;
    const a = track[i - 1], b = track[i];
    const k = clamp01((s - a.s) / (b.s - a.s));
    return [a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k];
  };
  /** The way the path is going there, as a unit step. */
  const going = (s) => {
    const [ax, az] = middle(s - 0.25), [bx, bz] = middle(s + 0.25);
    const long = Math.hypot(bx - ax, bz - az) || 1;
    return [(bx - ax) / long, (bz - az) / long];
  };
  /** A place by the path, from where the child stands: [x, z]. */
  const beside = (s, side = 0) => {
    const [x, z] = middle(s), [gx, gz] = going(s);
    return [x - gz * side, z + gx * side];
  };
  /** A place of this scene [x, z], as a place in the land [x, y, z], `lift` above the ground there. */
  const land = ([x, z], lift = 0) => [round(ox + x), round(ground(x, z) + lift), round(z)];
  return {
    key, ox, knots, line, track, middle, going, beside, land,
    /** A place on the path, in the land. */
    on: (s, side = 0, lift = 0) => land(beside(s, side), lift),
    /** Which way a runner faces there, in degrees (0 faces the child, 90 is to their right). */
    heading: (s) => { const [gx, gz] = going(s); return round(Math.atan2(gx, gz) / DEG); },
    sNear: (x, z) => nearest(x, z).s,
    off: (x, z) => offLine(line, x, z),
    stand: [ox, 0, 0],
    eyes: [ox, EYE_HIGH, 0.2],
  };
}

/** The START. The path comes in from behind the child's left shoulder, crosses in front of them, and winds away up through the forest, a little to the right of straight ahead. */
const A = scene('A', 0, [
  [-24, 18], [-18, 10], [-12.5, 3.5], [-8.5, -1.2], [-5, -3.2], [-1.5, PATH_Z], [2, PATH_Z], [5.2, -3.9], [7.6, -5.6], [8.6, -8.8],
  [7.6, -12.4], [5.2, -15.8], [3.4, -19.6], [3.8, -24], [6.4, -28], [9.6, -31.5], [11, -36], [9.6, -40.5], [6.2, -44], [3.4, -48], [3.6, -53.5], [7, -59], [12, -64],
], [0.3, PATH_Z]);

/** The OLD TREE. The path winds down out of the forest ahead and to the left, crosses in front of the child past the tree, and winds away to the right. */
const C = scene('C', 200, [
  [-13, -62], [-16, -54], [-15, -46], [-11, -40], [-9, -34], [-11, -28], [-13.5, -22], [-12.5, -16], [-10, -11], [-7.2, -6.8], [-4, -4.2],
  [-0.5, PATH_Z], [3, PATH_Z], [6.5, -3.8], [9.5, -5.2], [11.5, -8], [12, -12], [10.5, -16], [10, -21], [12, -26], [15.5, -30], [17, -35], [15, -41], [11, -46], [10, -52],
], [1.0, PATH_Z]);

/** The FINISH. The path comes down from the forest on the left, runs straight across in front of the child, past the old tree and over the line, and winds away to the right. */
const D = scene('D', 400, [
  [-25, -56], [-24, -46], [-21, -38], [-22, -30], [-20.5, -22], [-17.5, -14.5], [-14.5, -8.4], [-11, -4.8], [-7.5, -3.6], [-4, PATH_Z],
  [0, PATH_Z], [3.5, PATH_Z], [6.5, -3.9], [9, -5.6], [10, -8.8], [8.8, -12.4], [5.8, -15.4], [2.2, -18.4], [-0.4, -22.5], [0, -27.5], [3, -31.5], [5.6, -36], [5, -41], [1.6, -45], [-1.4, -49.5], [-1, -55], [2.5, -61],
], [0, PATH_Z]);

const towards = (from, to) => round(Math.atan2(to[0] - from[0], to[2] - from[2]) / DEG);
const spot = ([x, y, z]) => at(x, y, z);
const far = (p, q) => Math.hypot(p[0] - q[0], p[2] - q[2]);

/* ------------------------------------------------- the race's clock -- */

/** The tortoise never stops. He walks at one slow pace; by the old tree, where the story lingers, a little slower still. */
const PACE = 0.25;
const PACE_C = 0.15;
/** "Go!" is this many seconds into the race step. */
const GO = 2.1;
/** Where the two of them stand behind the start line (metres along the path; the line is 0). */
const HHOME = -1.4;
const THOME = -0.62;
/** From the middle of the tortoise to his nose. */
const NOSE = 0.52;

/** A cut to another scene: the voice, and the acting, begin this long after the step does (travel.js: the dark, twice over). */
const CUT = 0.64;

/** How long each step stays up, in seconds: what each had before this rebuild (the two that open with a move had the walk in them; a cut is shorter). */
const HAD = { hello: 9, fast: 11, slow: 10, race: 9.5, sleep: 16.628, steady: 11, finish: 12.41, wake: 10.5, win: 9, moral: 10 };
const LENGTH = Object.fromEntries(Object.entries(HAD).map(([name, had]) => [name, Math.round(had * 1000)]));

/* ------------------------------------------------------ the forest -- */

const random = seeded(20261222);
const between = (a, b) => a + random() * (b - a);

/**
 * The old tree and the hare's bed between its roots. The bed is at the far edge of the path, `s` along it; the tree
 * stands straight behind it as the child sees it, its two great roots held out to either side of him.
 */
function oldTree(sc, s) {
  // (A little way in from the edge of the path: the tree's roots come out into it, and the path goes round them.)
  const bed = sc.beside(s, -(PATH_WIDE / 2 - 0.3));
  const long = Math.hypot(bed[0] - EYE[0], bed[1] - EYE[1]);
  const ux = (bed[0] - EYE[0]) / long, uz = (bed[1] - EYE[1]) / long;
  const tree = [bed[0] + ux * 1.45, bed[1] + uz * 1.45];
  return {
    bed, tree,
    /** Lying side-on to the child, his head to their right. */
    yaw: round(Math.atan2(ux, uz) / DEG - 84),
    turn: round(Math.atan2(-ux, -uz) / DEG),
    /** A step to the child's right, as the child sees it from here: along the way he lies. */
    right: [-uz, ux],
  };
}
const NAP_C = oldTree(C, 0);
/** The same tree seen from the finish: a little way back up the path, to the child's left. */
const S_BED_D = -5.7;
const NAP_D = oldTree(D, S_BED_D);

/** The trees the bunting is strung between, at the start and at the finish: one beyond the path, one behind the child's left shoulder, so the flags cross the path over the line. */
const GATE = {
  A: { far: [3.0, -7.6], near: [-2.4, 3.6] },
  D: { far: [3.4, -7.6], near: [-2.6, 3.6] },
};

/**
 * THE FIRST RULE, for the ground: nothing grows between the child and the story. `looks` are the places the child
 * must see whole (the stretch of path the animals act on, and anything else named); a thing is in sight if it stands
 * within `clear` metres of the line from the child's eyes to any of them.
 */
function sight(sc, [s0, s1], more = [], away = null) {
  const looks = [...more];
  for (let s = s0; s <= s1; s += 0.5) looks.push(sc.beside(s, TLANE), sc.beside(s, 0), sc.beside(s, HLANE));
  // And the path winding away into the forest: a tree may stand beside it or beyond it, never in front of it.
  const beyond = [];
  if (away) for (let s = away[0]; s <= away[1]; s += 1.5) beyond.push(sc.beside(s, 0));
  const inSight = (x, z, clear = 0.55) => Math.hypot(x - EYE[0], z - EYE[1]) < 2.2 || looks.some((on) => offSeg([x, z], EYE, on) < clear);
  inSight.ofPath = (x, z, clear) => beyond.some((on) => offSeg([x, z], EYE, on) < clear);
  return inSight;
}

/** How thick each kind of tree is at the foot, with its ridges (raceforest.js `KINDS`): what must stay clear of the path. */
const FOOT = [1.3, 1.1, 0.5, 2.9, 1.4];
/** And how high the middle of its crown is, and how wide the crown: where its shadow falls, and how big. */
const CROWN_HIGH = [8.9, 9.4, 7, 9.3, 11.3];
const CROWN_WIDE = [4.8, 4.6, 2.7, 6.4, 5.2];

/**
 * The trees of one scene. `heroes` are stood by hand ([x, z, size, kind, turn]); the rest are scattered, thick near
 * the story and all round it, but: none on the path or close enough to root in it; none where its trunk would hide
 * the near path from the child; none in a place named `open`; and to the child's left and behind, where a big crown
 * would put the whole story in shade, only a few slim ones, for dappled light.
 */
function wood(sc, { heroes, open = [], lit = [], behindWord = null, seed, inSight }) {
  const chance = seeded(seed);
  const trees = heroes.map(([x, z, size, kind, turn = 0], n) => ({ x, z, size, kind, turn, seed: seed + n * 7 }));
  /** The sun is low on the child's left and a little behind them: a crown ten metres up throws its shade this far to the right and away. */
  const shades = (x, z) => {
    const sx = x + 9.4, sz = z - 5.6;
    const dx = Math.max(-4.5 - sx, 0, sx - 5), dz = Math.max(-6 - sz, 0, sz + 1.5);
    return Math.hypot(dx, dz) < 5.5;
  };
  /**
   * THE FIRST RULE again: the tortoise is in the sun. No scattered tree may throw its crown's shadow on the lane he
   * walks in (`lit`: the stretch of it, as [x from, x to]), nor on the hare's bed. The dappled shade is for the far
   * side of the path and for the path to either side.
   */
  const darkens = (x, z, kind, size) => {
    const high = CROWN_HIGH[kind] * size, r = CROWN_WIDE[kind] * size * 0.85;
    const sx = x - (SUN[0] / SUN[1]) * high, sz = z - (SUN[2] / SUN[1]) * high;
    return lit.some(([x0, x1, z0 = PATH_Z + TLANE - 1, z1 = PATH_Z + TLANE + 0.9]) => Math.hypot(Math.max(x0 - sx, 0, sx - x1), Math.max(z0 - sz, 0, sz - z1)) < r);
  };
  /** And none close behind where the words hang (`behindWord`: from how far left to how far right of straight ahead, in degrees): letters read against pale mist, not against bark. */
  const backdrop = (x, z) => {
    if (!behindWord || z > EYE[1]) return false;
    const angle = Math.atan2(x - EYE[0], EYE[1] - z) / DEG;
    return angle > behindWord[0] && angle < behindWord[1] && Math.hypot(x - EYE[0], z - EYE[1]) < 17;
  };
  const GRID = 5.2;
  for (let gx = -39; gx <= 39; gx += GRID) {
    for (let gz = -41; gz <= 36; gz += GRID) {
      const x = gx + (chance() - 0.5) * 3.8, z = gz + (chance() - 0.5) * 3.8;
      const d = Math.hypot(x, z);
      if (d < 6.5 || d > 31) continue;
      const off = sc.off(x, z);
      const shady = shades(x, z);
      let kind, size;
      if (shady) { kind = 2; size = 0.95 + chance() * 0.3; }
      else if (d < 19) { kind = off < PATH_WIDE / 2 + 4.5 ? 4 : 0; size = 0.9 + chance() * 0.35; }
      else { kind = chance() < 0.72 ? 1 : 2; size = 0.9 + chance() * 0.4; }
      if (shady && chance() < 0.55) continue;
      if (off < PATH_WIDE / 2 + FOOT[kind] * size + 0.25) continue;
      if (open.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r) || darkens(x, z, kind, size) || backdrop(x, z)) continue;
      if (trees.some((t) => Math.hypot(x - t.x, z - t.z) < (d < 19 ? 4.6 : 3.6))) continue;
      if (z < 2 && (inSight(x, z, 1.5) || inSight.ofPath(x, z, kind === 2 ? 1.2 : 1.9))) continue;
      trees.push({ x, z, size, kind, turn: 0, seed: 1 + Math.floor(chance() * 900) });
    }
  }
  return trees;
}

/** Bushes: along the outside of the path's bends and among the trees, never in sight of the story. */
function bushes(sc, trees, { seed, inSight, open = [], count = 44 }) {
  const chance = seeded(seed);
  const out = [];
  for (let tries = 0; out.length < count && tries < 4000; tries += 1) {
    const [px, pz] = sc.line[Math.floor(chance() * sc.line.length)];
    const a = chance() * Math.PI * 2, d = PATH_WIDE / 2 + 1.3 + chance() ** 1.3 * 13;
    const x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d;
    const from = Math.hypot(x, z);
    if (from < 8 || from > 40 || sc.off(x, z) < PATH_WIDE / 2 + 1.3) continue;
    if (inSight(x, z, 1.6) || inSight.ofPath(x, z, 1.5) || open.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + 0.6)) continue;
    if (trees.some((t) => Math.hypot(x - t.x, z - t.z) < 1.6) || out.some((b) => Math.hypot(x - b[0], z - b[1]) < 2.4)) continue;
    out.push([x, z, 0.85 + chance() * 0.7, 1 + Math.floor(chance() * 900)]);
  }
  return out;
}

/**
 * What grows low, drawn as cut-out pictures by the forest itself (kind 0 a fern, 1 a tuft of grass, 2 and 3 clumps of
 * flowers): ferns along the path and at the feet of the trees, grass everywhere near the path, and flowers in drifts
 * along both edges of the path further off than the real flowers reach.
 */
function lowThings(sc, trees, { seed, inSight, open = [] }) {
  const chance = seeded(seed);
  const out = [];
  const free = (x, z, clear) => !inSight(x, z, clear) && !inSight.ofPath(x, z, 0.9) && !open.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)
    && !trees.some((t) => Math.hypot(x - t.x, z - t.z) < FOOT[t.kind] * t.size * 0.7);
  const byPath = (reach, edge) => {
    const [px, pz] = sc.line[Math.floor(chance() * sc.line.length)];
    const a = chance() * Math.PI * 2, d = PATH_WIDE / 2 + edge + chance() ** 1.7 * reach;
    return [px + Math.cos(a) * d, pz + Math.sin(a) * d, d];
  };
  const some = (count, kind, reach, edge, high, clear, nearest = 0) => {
    for (let made = 0, tries = 0; made < count && tries < count * 60; tries += 1) {
      const [x, z] = byPath(reach, edge);
      const from = Math.hypot(x - EYE[0], z - EYE[1]);
      if (from > 50 || from < nearest || sc.off(x, z) < PATH_WIDE / 2 + edge || !free(x, z, clear)) continue;
      // Flowers in drifts: warm colours for a stretch of the path, then cool.
      const which = typeof kind === 'function' ? kind(x, z) : kind;
      out.push([x, z, high[0] + chance() * (high[1] - high[0]), which]);
      made += 1;
    }
  };
  some(150, 0, 16, 0.5, [0.7, 1.3], 0.85);
  some(260, 1, 7, 0.15, [0.25, 0.6], 0.6);
  some(170, (x, z) => 2 + (Math.floor((x + z * 0.6 + 200) / 7) % 2), 1.6, 0.12, [0.5, 0.85], 0.65, 5.5);
  // Ferns at the feet of the near trees.
  for (const t of trees) {
    if (Math.hypot(t.x, t.z) > 26 || t.kind === 3) continue;
    for (let n = 0; n < 2; n += 1) {
      const a = chance() * Math.PI * 2, d = FOOT[t.kind] * t.size * (0.8 + chance() * 0.5);
      const x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d;
      if (sc.off(x, z) > PATH_WIDE / 2 + 0.5 && !inSight(x, z, 0.85)) out.push([x, z, 0.7 + chance() * 0.5, 0]);
    }
  }
  return out;
}

/**
 * The real flowers (models, one drawn in many places: raceforest.js `forestbed`): drifts of daisies, purple flowers
 * and marigolds close along the far edge of the path where the story is told, and on both edges to either side of it.
 */
const FLOWERS = [['realdaisies', 1.6], ['realpurpleflower', 1.8], ['realmarigold', 1.15]];
function flowerBeds(sc, trees, { seed, inSight, open = [], count = 105 }) {
  const chance = seeded(seed);
  const beds = FLOWERS.map(() => []);
  for (let made = 0, tries = 0; made < count && tries < 9000; tries += 1) {
    const [px, pz] = sc.line[Math.floor(chance() * sc.line.length)];
    const a = chance() * Math.PI * 2, d = PATH_WIDE / 2 + 0.12 + chance() ** 1.6 * 1.9;
    const x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d;
    if (Math.hypot(x - EYE[0], z - EYE[1]) > 11.5 || sc.off(x, z) < PATH_WIDE / 2 + 0.12) continue;
    if (inSight(x, z, 0.7) || open.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)) continue;
    if (trees.some((t) => Math.hypot(x - t.x, z - t.z) < FOOT[t.kind] * t.size * 0.55)) continue;
    // In drifts: one kind for a metre or two, then another.
    // (Daisies are the lightest of the three to draw: there are most of those.)
    const which = [0, 1, 0, 0, 2, 0][Math.floor((x * 0.62 + z * 0.35 + 40) + (chance() < 0.18 ? 1 : 0)) % 6];
    beds[which].push(`${r2(x)} ${r2(z)} ${r2(FLOWERS[which][1] * between(0.85, 1.2))} ${Math.round(chance() * 360)} ${r2(ground(x, z))}`);
    made += 1;
  }
  return beds.map((spots, n) => ({
    build: 'forestbed', position: at(sc.ox, 0, 0), contact: false, castShadow: false,
    params: { model: need(FLOWERS[n][0]), spots: spots.join(', '), reach: 60 },
  }));
}

/** One model stood in a scene (seen only from that scene): [x, z, grown, turned, lifted]. */
const stood = (sc, model, spots, castShadow = true) => ({
  build: 'forestbed', position: at(sc.ox, 0, 0), contact: false, castShadow,
  params: { model: need(model), spots: spots.map(([x, z, grown = 1, turn = 0, lift = 0]) => `${r2(x)} ${r2(z)} ${r2(grown)} ${Math.round(turn)} ${r2(ground(x, z) + lift)}`).join(', '), reach: 60 },
});

const props = [];
props.push({
  build: 'forestsky', position: '0 0 0', contact: false, castShadow: false,
  params: { top: '#a9d99a', low: '#f1f5d2' },
  _comment: 'What is seen between the trunks and through the leaves: a warm pale mist low down, leaf green overhead.',
});

const SUN = [-11.8, 12.5, 7];

/** A scene's whole forest, as props of the place. `acting` is the stretch of path the story is played on; `watch` more places the child must see whole. */
function forest(sc, { heroes, acting, away, lit, behindWord, watch = [], open = [], logs = [], toadstools = [], shafts = [], seed, comment }) {
  const inSight = sight(sc, acting, watch, away);
  const trees = wood(sc, { heroes, open, lit, behindWord, seed, inSight });
  const shrubs = bushes(sc, trees, { seed: seed + 1, inSight, open });
  const low = lowThings(sc, trees, { seed: seed + 2, inSight, open });
  const list = (rowsOf) => rowsOf.map((row) => row.map(r2).join(' ')).join(', ');
  props.push({
    build: 'forestset', position: at(sc.ox, 0, 0), contact: false,
    params: {
      path: sc.knots.map(([x, z]) => `${x} ${z}`).join(', '), pathWide: PATH_WIDE,
      dell: DELL.join(' '),
      trees: list(trees.map((t) => [t.x, t.z, t.size, t.seed, t.kind, t.turn])),
      bushes: list(shrubs), low: list(low), logs: list(logs), toadstools: list(toadstools), shafts: list(shafts),
      sun: at(...SUN), seed,
    },
    _comment: comment,
  });
  props.push(...flowerBeds(sc, trees, { seed: seed + 3, inSight, open }));
  return { trees, inSight };
}

/* ---- the places of things, scene by scene (from where the child stands) ---- */

/** A fallen trunk at the start, beyond the path, where the owl sits. */
const LOG_A = [-1.7, -6.5, 2.7, 0.3, 8];
/** And one at the finish. */
const LOG_D = [-2.3, -6.45, 2.4, 0.3, -6];

/**
 * The forest animals who watch: at the start, and at the finish. `at` is where each stands (beyond the far edge of
 * the path, none behind another as the child sees them), `k` how big, `hop` how high it springs when it cheers.
 * `idle` is its own standing clip, played all the time (the deer and the pigeon have none: a quiet stretch of
 * another clip of theirs, there and back).
 * `turn` is how far a model's own front is off; `hops` is a little bird that cannot keep still.
 */
const IDLE = {
  bear: { clip: 'Stand_Idle_01' },
  fox: { clip: 'A3_Stand_Idle_01' },
  deer: { clip: 'Stand_Eating_01', from: 8.7, to: 10.6, back: true, speed: 0.8 },
  pigeon: { clip: 'Animation', from: 4.7, to: 7, back: true },
};
const CROWD = {
  A: [
    { id: 'fox', model: 'realfox', at: [-3.3, -5.75], k: 2.0, hop: 0.26, idle: IDLE.fox },
    { id: 'deer', model: 'realdeer', at: [5.1, -6.3], k: 1.0, hop: 0.14, idle: IDLE.deer },
    { id: 'owl', model: 'realowl', at: [LOG_A[0] - 0.5, LOG_A[1]], k: 1.5, hop: 0.1, lift: 0.5, owl: true },
    { id: 'sparrow', model: 'realsparrow2', at: [LOG_A[0] + 0.7, LOG_A[1]], k: 2.5, hop: 0.2, lift: 0.5, turn: -90, hops: [0.34, 0] },
  ],
  D: [
    { id: 'bear', model: 'realbear', at: [0.1, -6.9], k: 1.05, hop: 0.1, idle: IDLE.bear },
    { id: 'fox', model: 'realfox', at: [1.8, -5.7], k: 2.0, hop: 0.28, idle: IDLE.fox },
    { id: 'deer', model: 'realdeer', at: [5.4, -6.1], k: 1.0, hop: 0.14, idle: IDLE.deer },
    { id: 'pigeon', model: 'realpigeon2', at: [LOG_D[0] - 0.5, LOG_D[1]], k: 1.6, hop: 0.14, lift: 0.5, idle: IDLE.pigeon },
    { id: 'sparrowA', model: 'realsparrow2', at: [LOG_D[0] + 0.7, LOG_D[1]], k: 2.5, hop: 0.2, lift: 0.5, turn: -90, hops: [0.34, 0] },
    { id: 'sparrowB', model: 'realsparrow2', at: [2.7, -4.3], k: 2.5, hop: 0.22, turn: -90, hops: [0.3, 0.16] },
  ],
};
const crowdOpen = (list) => list.map((one) => [one.at[0], one.at[1], 0.9]);

forest(A, {
  seed: 11,
  heroes: [
    [...GATE.A.far, 1.0, 4], [...GATE.A.near, 0.85, 4],
    [-8.6, -8.6, 1.2, 0], [-9.6, -4.6, 1.1, 0], [8.4, -1.6, 1.05, 4],
  ],
  acting: [-4.5, 12], away: [12, 70], lit: [[-3.2, 3.2]], behindWord: [-40, 12],
  watch: [[LOG_A[0], LOG_A[1]], ...CROWD.A.map((one) => one.at)],
  open: [[LOG_A[0], LOG_A[1], 1.7], ...crowdOpen(CROWD.A)],
  logs: [LOG_A, [-9.5, -9.5, 3.2, 0.34, 40, 3], [12.5, -12, 2.8, 0.3, -30, 5]],
  toadstools: [[LOG_A[0] + 1.6, LOG_A[1] + 0.5, 1.3, 3], [-4.6, -6.3, 1.2, 4], [6.6, -7.6, 1.2, 5], [-7.6, 0.6, 1.1, 6], [3.9, -6.2, 1.0, 7]],
  shafts: [[-3.2, -9.5, 2.2, 13], [6.5, -14, 2.6, 15], [-9, -15, 2.4, 14], [1.5, -19, 2.8, 16], [11, -22, 2.4, 15], [-14, -9, 2, 13]],
  comment: 'THE START (steps 1 to 4). The whole dell: the ground of leaf litter and moss, the sandy path winding through it and away, the trees (two of them hold the bunting), bushes, ferns, grass, far flowers, a fallen trunk for the owl, toadstools, beams of sunlight, and the far wood.',
});
forest(C, {
  seed: 23,
  heroes: [
    [...NAP_C.tree, 1.0, 3, NAP_C.turn],
    [7.6, -7.8, 1.1, 0], [-9.8, -5.2, 1.0, 4], [9.6, -0.8, 1.05, 4],
  ],
  acting: [-6, 5], away: [-62, -6], lit: [[-3.6, 3.4], [NAP_C.bed[0] - 1, NAP_C.bed[0] + 1, NAP_C.bed[1] - 0.6, NAP_C.bed[1] + 0.6]], behindWord: [-36, 2],
  watch: [NAP_C.bed, [NAP_C.bed[0] - 0.7, NAP_C.bed[1]], [NAP_C.bed[0] + 0.7, NAP_C.bed[1]]],
  open: [[NAP_C.bed[0], NAP_C.bed[1], 1.5], [NAP_C.tree[0], NAP_C.tree[1], 2.3]],
  logs: [[-3.6, -7.0, 2.6, 0.3, -14, 2], [13.5, -9, 3, 0.32, 50, 4]],
  toadstools: [[NAP_C.bed[0] - 1.9, NAP_C.bed[1] - 0.25, 1.3, 2], [NAP_C.bed[0] + 2.2, NAP_C.bed[1] - 0.5, 1.2, 3], [-2.6, -6.4, 1.2, 4], [5.6, -6, 1.1, 5]],
  shafts: [[NAP_C.bed[0] + 4.2, NAP_C.bed[1] - 1.4, 2.4, 13], [-6, -12, 2.4, 14], [8, -14, 2.6, 15], [-11, -20, 2.6, 15], [3, -20, 2.6, 16]],
  comment: 'THE OLD TREE (steps 5 and 6). The dell, the path winding down from the left and away to the right, and beside it the biggest tree in the forest, two of its roots held out round the place where the hare sleeps.',
});
forest(D, {
  seed: 37,
  heroes: [
    [...NAP_D.tree, 1.0, 3, NAP_D.turn],
    [...GATE.D.far, 1.0, 4], [...GATE.D.near, 0.85, 4],
    [8.4, -9.6, 1.1, 0], [-10.5, -8.6, 1.1, 0],
  ],
  acting: [-9, 5], away: [5, 70], lit: [[-2.8, 2.6], [NAP_D.bed[0] - 1, NAP_D.bed[0] + 1, NAP_D.bed[1] - 0.6, NAP_D.bed[1] + 0.6]], behindWord: [-33, 12],
  watch: [NAP_D.bed, [NAP_D.bed[0] - 0.7, NAP_D.bed[1]], [NAP_D.bed[0] + 0.7, NAP_D.bed[1]], [LOG_D[0], LOG_D[1]], ...CROWD.D.map((one) => one.at)],
  open: [[NAP_D.bed[0], NAP_D.bed[1], 1.5], [NAP_D.tree[0], NAP_D.tree[1], 2.3], [LOG_D[0], LOG_D[1], 1.7], ...crowdOpen(CROWD.D)],
  logs: [LOG_D, [12, -3, 2.8, 0.3, 70, 6]],
  toadstools: [[LOG_D[0] - 1.7, LOG_D[1] + 0.5, 1.3, 2], [NAP_D.bed[0] + 2.1, NAP_D.bed[1] - 0.5, 1.2, 3], [7.4, -6.4, 1.1, 5]],
  shafts: [[NAP_D.bed[0] + 4, NAP_D.bed[1] - 2.2, 2.2, 13], [2.5, -12, 2.6, 14], [10, -15, 2.6, 15], [-13, -18, 2.6, 15], [-3, -22, 2.8, 16]],
  comment: 'THE FINISH (steps 7 to 10). The dell, the path coming down from the left, past the old tree where the hare sleeps, straight across in front of the child and over the line, round to the right and away up the middle of the forest.',
});

// The lines painted across the path, and the flags over them, strung from tree to tree.
const FLAG_HIGH = 3.3;
{
  const across = (sc, kind) => {
    const [x, , z] = sc.on(0);
    return {
      build: 'raceline', contact: false, castShadow: false, position: at(x, 0.036, z), rotation: `0 ${sc.heading(0)} 0`,
      params: kind === 'finish' ? { kind, wide: PATH_WIDE, squares: 12 } : { kind, wide: PATH_WIDE, deep: 0.24 },
    };
  };
  const flags = (sc, gate) => ({
    build: 'flagline', position: at(sc.ox, 0, 0), contact: false,
    params: { lines: `${gate.far.join(' ')}, ${gate.near.join(' ')}`, poles: false, height: FLAG_HIGH, every: 0.4, size: 0.3, sag: 0.05 },
  });
  props.push(
    { ...across(A, 'start'), _comment: 'The start line.' },
    { ...flags(A, GATE.A), _comment: 'Bunting over the start: from the trunk of a tree beyond the path, over the path and over the child, to a tree behind them.' },
    { ...across(D, 'finish'), _comment: 'The finish line.' },
    { ...flags(D, GATE.D), _comment: 'Bunting over the finish, the same.' },
  );
}

// A bunch of balloons tied to the far tree of each gate, on the child's side of its trunk.
const TIED = 1.15;
const BALLOON_BIG = 2.2;
/** Each balloon: its colour, and where its knot floats from where the strings are tied (to the child's right, up, towards the child). */
const BUNCH = [['realredballoonlight', 0.55, 2.1, 0.1], ['realyellowballoonlight', 1.1, 1.75, -0.1], ['realblueballoonlight', 0.35, 2.65, 0.22]];
for (const [sc, gate] of [[A, GATE.A], [D, GATE.D]]) {
  const [x, z] = [gate.far[0] - 0.3, gate.far[1] + 0.85];
  for (const [model, dx, y, dz] of BUNCH) props.push(stood(sc, model, [[x + dx, z + dz, BALLOON_BIG, 0, y]]));
  props.push({
    build: 'balloonstrings', position: at(sc.ox + x, TIED, z), contact: false, castShadow: false,
    params: { ends: BUNCH.map(([, dx, y, dz]) => `${dx} ${round(y - TIED)} ${dz}`).join(', ') },
  });
}

const stage = {
  id: STAGE,
  _comment:
    'An old storybook forest with a wide sandy race path winding through it, for the story of the hare and the tortoise told in story mode (Manas, 22 December 2026: "real and cool" like a story film, with a path that is not small; and always: the tortoise in sight). ' +
    'It is three scenes, each its own dell two hundred metres from the next, and the view cuts from one to the other: the START (bunting between two trees, balloons), the OLD TREE where the hare sleeps between the roots, and the FINISH (a chequered line, bunting, balloons, the old tree a little way back up the path). ' +
    'In each the child faces the same way, the path (three metres wide) crosses three and a half metres ahead with the race going from left to right, and winds away into the forest ahead; the ground is level where the story is played and rises gently all round, so the far path is seen. ' +
    'Nothing grows between the child and the story. A scene the child is not in is not drawn. ' +
    'Everything of the forest but the flowers and balloons is grown in code by app/src/builders/raceforest.js (ground, path, trees, bushes, ferns, far wood, logs, toadstools, sunbeams, the misty sky); the lines on the path are drawn by app/src/builders/racefarm.js. ' +
    'WRITTEN BY tools/build/storyharetortoise.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.55, turn: -116 },
  sun: {
    position: at(...SUN), color: '#fff0d0', intensity: 2.3,
    _comment: "Low and to the child's left, a little behind them: the runners' near sides are in the light, each throws a clear dark shadow to the right and away, and the crowns of the trees throw theirs in patches over the path.",
  },
  light: { sky: '#f6ffe0', ground: '#8fb866', intensity: 0.5 },
  fog: { color: '#eaf2c8', near: 12, far: 74 },
  shadows: true,
  shadow: {
    extent: 22, mapSize: 3072, centre: '0 0 -5', contactLift: 0.02,
    _comment: 'The shadow picture lies over the twenty metres round the child, wherever they stand: the land slides, the light does not.',
  },
  start: { position: '0 1.25 0.2', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const BEATS = {
  hello: {
    key: 'Title', word: 'HARE AND TORTOISE', hindi: 'खरगोश और कछुआ', ink: '#d6332b', widest: 5.4,
    say: { en: 'Hello kids! Let us hear a story. It is called The Hare and the Tortoise.', hi: 'नमस्ते बच्चो! आओ, एक कहानी सुनें। इसका नाम है खरगोश और कछुआ।' },
  },
  fast: {
    key: 'Fast', word: 'FAST', hindi: 'तेज़', ink: '#d6332b',
    say: { en: 'Once there was a hare. He could run very fast. He laughed at the tortoise. You are so slow!', hi: 'एक खरगोश था। वह बहुत तेज़ दौड़ता था। वह कछुए पर हँसा। तुम कितने धीमे हो!' },
  },
  slow: {
    key: 'Slow', word: 'SLOW', hindi: 'धीमा', ink: '#1557b8',
    say: { en: 'The tortoise walked slowly, step by step. He said, let us have a race!', hi: 'कछुआ धीरे-धीरे, एक-एक कदम चलता था। उसने कहा, चलो, दौड़ लगाते हैं!' },
  },
  race: {
    key: 'Race', word: 'RACE', hindi: 'दौड़', ink: '#e65100',
    say: { en: 'Ready, steady, go! The race began. The hare ran far ahead.', hi: 'एक, दो, तीन, दौड़ो! दौड़ शुरू हुई। खरगोश बहुत आगे निकल गया।' },
  },
  sleep: {
    key: 'Sleep', word: 'SLEEP', hindi: 'सोना', ink: '#5b3fb0',
    say: { en: 'The tortoise was far behind. I have time for a nap, said the hare. He lay down by the track and fell asleep.', hi: 'कछुआ बहुत पीछे था। खरगोश ने सोचा, मैं थोड़ा सो लेता हूँ। वह रास्ते के किनारे लेटकर सो गया।' },
  },
  steady: {
    key: 'Steady', word: 'STEADY', hindi: 'लगातार', ink: '#0d47a1',
    say: { en: 'The tortoise did not stop. Slowly and steadily, he walked on, past the sleeping hare.', hi: 'कछुआ रुका नहीं। धीरे-धीरे, लगातार, वह सोते हुए खरगोश के पास से आगे निकल गया।' },
  },
  finish: {
    key: 'Finish', word: 'FINISH', hindi: 'मंज़िल', ink: '#c62828',
    say: { en: 'On and on he walked, and he reached the finish line!', hi: 'वह चलता रहा, चलता रहा, और मंज़िल तक पहुँच गया!' },
  },
  wake: {
    key: 'Wake', word: 'WAKE UP', hindi: 'जागना', ink: '#e65100',
    say: { en: 'The hare woke up. He ran as fast as he could. But it was too late!', hi: 'खरगोश की नींद खुली। वह पूरी तेज़ी से दौड़ा। पर अब बहुत देर हो चुकी थी!' },
  },
  win: {
    key: 'Win', word: 'WIN', hindi: 'जीत', ink: '#c2185b',
    say: { en: 'The tortoise won the race! All the animals cheered for him.', hi: 'कछुआ दौड़ जीत गया! सब जानवरों ने उसके लिए तालियाँ बजाईं।' },
  },
  moral: {
    key: 'Moral', word: 'SLOW AND STEADY', hindi: 'धीरे-धीरे, लगातार', ink: '#c2185b', widest: 5.4,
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

/** A beat's word hangs beyond the far side of the path, above the animals, this far from the child's eyes. */
const SIGN_FAR = 5.95;
const WORD = { most: 0.62, widest: 3.9 };
/** How wide a word's solid letters come out, in metres (the same sum tools/lib/nature.js does). */
const wordWide = (text, widest = WORD.widest) => {
  const parts = text.split(' ');
  const perMetre = parts.reduce((sum, part) => sum + 1 / letterHeight(font, part, Infinity, 1), 0) + 0.45 * (parts.length - 1);
  return perMetre * Math.min(WORD.most, Math.floor((widest / perMetre) * 100) / 100);
};
/**
 * In every scene a big trunk stands beyond the path a little to the right of the middle (the tree the bunting hangs
 * from, or the old tree). The word hangs to the LEFT of it, its last letter clear of the trunk as the child sees it,
 * against the pale mist between the trees: `trunk` is [x, z, half its width] (at a gate, room for the flags that come down to it as well).
 */
const SIGN_TRUNK = { A: [...GATE.A.far, 1.3], C: [...NAP_C.tree, 1.15], D: [...GATE.D.far, 1.3] };
const SCENES = { A, C, D };
const word = (beat, where) => {
  const sc = SCENES[where];
  const [tx, tz, half] = SIGN_TRUNK[where];
  // Where the trunk seems to be, at the distance of the word.
  const seen = (tx * SIGN_FAR) / (EYE[1] - tz);
  // (The two long titles are let run wider than a single word, or their letters would be small.)
  const x = Math.min(0.1, seen - half - 0.2 - wordWide(beat.word, beat.widest) / 2);
  const made = signs(font, {
    word: { x: round(sc.ox + x), y: 3.05, z: round(EYE[1] - SIGN_FAR), ...WORD },
    hindi: { y: 2.42, height: 0.44 },
  })(beat.key, beat.word, beat.hindi, beat.ink, beat.widest ? { widest: beat.widest } : {});
  objects.push(...made);
  return ids(made);
};

/* ------------------------------------------------------ the animals -- */

/*
 * HOW THEY MOVE (Manas, 22 December 2026: "you should be working on the motion part .. it should be smooth").
 * Nothing here turns on the spot like a statue, starts or stops at once, or begins again at a step's change:
 *
 *  - The tortoise's model has no walk of its own, and no bones. He is given legs that step by how far he has gone
 *    along his path (builders/racefarm.js `plodding`): his feet stay where they are put down, at any pace. Where the
 *    story has him look at something he turns his head, not his whole body; where he does turn, he steps round.
 *  - The hare runs with his run clip turned by the ground he covers (perform.js `stride`), on a line that bends
 *    wide and is slowed for its bends, gathering speed and losing it. He gets about by his own lolloping walk, one
 *    hop of the clip to one hop along the ground. Where he stands he hops with a squash and a stretch. And he is
 *    posed by his bones (racefarm.js `acting`): up on his hind legs to boast, crouched for the start, stretched out
 *    in a yawn, folded down on his belly to sleep, head hung at the end.
 *  - Each step has its own hare and tortoise (a part plays from the first second of its step), so each begins
 *    exactly as the one before ended: where it stood, the pose it was in, how far through its stride and its breath.
 *  - The animals who watch are alive all the time: each plays its own standing clip, begun at a different moment;
 *    the little birds hop about on the log; the owl turns its head; and when they cheer they spring and land softly.
 */

// perform.js' own sums, to measure the parts written here: how far a tortoise walks in a step, so that the next
// step's tortoise begins in stride. (It is written for the page: these two stand in for the page.)
globalThis.document ??= { querySelector: () => null };
globalThis.AFRAME ??= { registerComponent() {} };
const { readPath, readWalk, walkedAt } = await import('../../app/src/behaviours/perform.js');

/** The second of the lesson at which each step begins, were every step to run its time. */
const BEGINS = {};
Object.keys(HAD).reduce((sum, name) => { BEGINS[name] = round(sum); return sum + HAD[name]; }, 0);
const smoothed = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a.map((v, i) => round(v + (b[i] - v) * k));

/* ---- the tortoise ---- */

/** The tortoise: a little over a metre long and half a metre high: big enough to see every scale of from three metres. */
const TORT_BIG = 1.65;
/** One whole turn of his four legs carries him this far; and turning on the spot counts as this many metres a radian. */
const T_STRIDE = 0.26;
const T_PIVOT = 0.42;
/** How far he has walked in the scene so far, and where his head was turned when the last step ended: the next step's tortoise begins there. */
let tortGone = 0;
let tortLook = [0, 0];
/**
 * The tortoise of one step. `way` is where he is; `looks` where his head turns ([second, to his left, up, over how
 * many seconds]); `rise` how tall he stands ([second, share, over]). `fresh`: a new scene, nothing carried over.
 */
function tortoise(id, name, way, { looks = [], rise = [], nod = 0.5, fresh = false } = {}) {
  if (fresh) { tortGone = 0; tortLook = [0, 0]; }
  const part = { path: way.map((p) => ({ ...p, t: round(p.t) })), exact: true };
  const rowsOf = (list) => list.map((row) => row.map(round).join(' ')).join(', ');
  const body = { id, model: need('realtortoise'), position: at(...way[0].at), scale: at(TORT_BIG, TORT_BIG, TORT_BIG), contact: false, perform: part };
  const legs = {
    id: `${id}Walk`, build: 'plodding', contact: false, castShadow: false, position: at(...way[0].at),
    params: {
      of: id, stride: T_STRIDE, pivot: T_PIVOT, walked: round(tortGone), lead: BEGINS[name], nod,
      looks: rowsOf([[-1, ...tortLook, 0.01], ...looks]), ...(rise.length ? { rise: rowsOf(rise) } : {}),
    },
  };
  tortGone += walkedAt(readWalk(readPath(part), T_PIVOT), HAD[name]);
  if (looks.length) tortLook = looks[looks.length - 1].slice(1, 3);
  return [body, legs];
}

/* ---- the hare ---- */

/** The hare: about 1.35 m to the tips of his ears and 1.15 m long: a picture-book hare. */
const HARE_BIG = 3.4;
/**
 * How far his own clips carry him, at this size (measured off his feet, .work/motion): one turn of the run clip is
 * two bounds; one turn of the walk clip is one lolloping hop.
 */
const RUN_STRIDE = 5.93;
const HOP_LONG = 1.33;
/** One lolloping hop takes this long (his walk clip, a little under three times as fast as it was made). */
const BEAT = 0.68;
const HARE_MOVES = {
  idle: { clip: 'Armature|Idle  ' },
  run: { clip: 'Armature|run ', stride: RUN_STRIDE },
  lollop: { clip: 'Armature|walk', speed: round(1.9167 / BEAT) },
  nap: { clip: 'Armature|Idle  ', from: 0, to: 0 },
};
/** Where in the run clip a dash begins: his hind feet under him, about to push. */
const RUN_FROM = 0.27 * RUN_STRIDE;
/** How far into his sitting clip he was when the last step ended, and the pose and the look he was left in. */
let hareIdle = 0;
let harePose = { pose: 'sit' };
let hareLook = [0, 0];
/**
 * The hare of one step. `way` and `play` are his part (perform.js); `poses` and `looks` are his body's acting
 * (racefarm.js `acting`): { t, pose, over, head, ears } and { t, yaw, pitch, over }. `fresh`: a new scene.
 */
function hare(id, name, way, play, { poses = [], looks = [], fresh = false, more = {} } = {}) {
  if (fresh) { hareIdle = 0; harePose = { pose: 'sit' }; hareLook = [0, 0]; }
  const moves = Object.fromEntries(Object.entries(HARE_MOVES).filter(([move]) => play.some((p) => p.move === move)).map(([move, how]) => [move, { ...how }]));
  if (moves.idle) moves.idle.lead = round(hareIdle);
  const body = {
    id, model: need('realhare'), position: at(...way[0].at), scale: at(HARE_BIG, HARE_BIG, HARE_BIG), contact: false,
    perform: { moves, play: play.map((p) => ({ ...p, t: round(p.t) })), path: way.map((p) => ({ ...p, t: round(p.t) })), exact: true, stretch: 0.24, walked: round(RUN_FROM), ...more },
  };
  const score = {
    lead: BEGINS[name],
    poses: [{ t: -1, ...harePose, over: 0.01 }, ...poses.map((p) => ({ ...p, t: round(p.t) }))],
    looks: [{ t: -1, yaw: hareLook[0], pitch: hareLook[1], over: 0.01 }, ...looks.map((p) => ({ ...p, t: round(p.t) }))],
  };
  const act = { id: `${id}Act`, build: 'acting', contact: false, castShadow: false, position: at(...way[0].at), params: { of: id, score: JSON.stringify(score) } };
  // What the next step's hare begins from.
  const last = play[play.length - 1];
  hareIdle = last.move === 'idle' ? (hareIdle + HAD[name] - last.t) % 1.9583 : 0;
  if (poses.length) { const { pose, still } = poses[poses.length - 1]; harePose = { pose, ...(still ? { still } : {}) }; }
  if (looks.length) { const end = looks[looks.length - 1]; hareLook = [end.yaw ?? 0, end.pitch ?? 0]; }
  return [body, act];
}

/** Standing at a place, looking one way, at second `t`. */
const still = (t, where, yaw, more = {}) => ({ t, at: where, yaw, stop: true, ...more });

/**
 * A hop: he gathers himself (squashed down), springs, lands softly and comes up again. From `from` facing `yaw`, to
 * `to` facing `yawTo` (left out: where he stands): a turn is made in the air, never on the ground. It takes
 * `air` + 0.35 seconds; the last place it gives is him standing again.
 */
const HOP_TAKES = 0.35;
const hop = (t, from, yaw, { to = from, yawTo = yaw, high = 0.24, air = 0.36, more = {} } = {}) => [
  { t, at: from, yaw, stop: true, ...more },
  { t: t + 0.13, at: from, yaw, stop: true, squash: 0.86, arc: high, ...more },
  { t: t + 0.13 + air, at: to, yaw: yawTo, stop: true, squash: 0.85, ...more },
  { t: t + air + HOP_TAKES, at: to, yaw: yawTo, stop: true, ...more },
];
/** Several hops one after another (the place one ends at is the place the next begins: given once). */
const joined = (...parts) => parts.flat().filter((p, i, all) => !i || p.t > all[i - 1].t + 0.001);

/**
 * How far through one hop of his walk clip he has gone forward, at each share of the clip (read off his hind feet,
 * which are on the ground for most of it): he reaches out with his forepaws, his hind legs push him forward, he waits
 * while they are brought up under him, and settles. A path laid to these keeps his feet from sliding.
 */
const GAIT = [[0, 0], [0.146, 0.05], [0.29, 0.15], [0.375, 0.28], [0.46, 0.41], [0.52, 0.54], [0.56, 0.62], [0.605, 0.74], [0.81, 0.74], [0.9, 0.87], [1, 1]];
/**
 * Lolloping from one place to another in `n` hops from second `t`, turning from `yaw` to `yawTo` as he goes (left
 * out: looking the way he goes). Gives the places and the moves; `end` is the second he is sitting again.
 */
function lollop(t, from, to, { n = 1, yaw = towards(from, to), yawTo = yaw, more = {} } = {}) {
  // (A hop much longer or shorter than his own, and his feet slide.)
  if (Math.abs(far(from, to) / n / HOP_LONG - 1) > 0.1) console.warn(`a lollop of ${(far(from, to) / n).toFixed(2)} m a hop: his own is ${HOP_LONG} m`);
  const way = [];
  for (let h = 0; h < n; h += 1) {
    for (const [share, gone] of GAIT) {
      if (h && !share) continue;
      const k = (h + gone) / n;
      const ends = (h === 0 && share === 0) || (h === n - 1 && share === 1);
      way.push({ t: t + (h + share) * BEAT, at: mix(from, to, k), yaw: round(yaw + (yawTo - yaw) * smoothed(((h + share) / n - 0.12) / 0.76)), ...(ends ? { stop: true } : {}), ...more });
    }
  }
  const end = t + n * BEAT;
  return { way, end, play: [{ t, move: 'lollop', fade: 0.12 }, { t: end - 0.04, move: 'idle', fade: 0.22 }] };
}

/**
 * Running along a line of places ([x, z] in a scene) between seconds `t0` and `t1`: the line is rounded, he gathers
 * speed from rest and loses it to stop (`from`/`to`: false if he is already going, or does not stop), and he goes
 * slower round a bend the tighter it is. A place about every tenth of a second, looking the way he goes.
 */
function run(sc, places, t0, t1, { from = true, to = true, push = 34, grip = 15, first = {}, last = {} } = {}) {
  // The line, as places a quarter of a metre apart.
  const fine = through(places, 10);
  const line = [fine[0]];
  let carry = 0;
  for (let i = 1; i < fine.length; i += 1) {
    let [ax, az] = fine[i - 1];
    const [bx, bz] = fine[i];
    let long = Math.hypot(bx - ax, bz - az);
    while (carry + long >= 0.25) {
      const k = (0.25 - carry) / long;
      ax += (bx - ax) * k; az += (bz - az) * k;
      line.push([ax, az]);
      long = Math.hypot(bx - ax, bz - az);
      carry = 0;
    }
    carry += long;
  }
  line.push(fine[fine.length - 1]);
  const n = line.length;
  const gap = line.map((p, i) => (i ? Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0));
  // How sharply it bends at each place (radians a metre), evened out over a metre.
  const way = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)]; return Math.atan2(b[0] - a[0], b[1] - a[1]); });
  const bend = line.map((_, i) => {
    const a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2);
    let turn = 0, long = 0;
    for (let k = a + 1; k <= b; k += 1) { turn += Math.abs(Math.atan2(Math.sin(way[k] - way[k - 1]), Math.cos(way[k] - way[k - 1]))); long += gap[k]; }
    return long ? turn / long : 0;
  });
  // As fast as `top`, as the bends allow, and as he can gather and lose: and `top` is whatever makes the time come out.
  const timeAt = (top) => {
    const v = bend.map((b) => Math.min(top, Math.sqrt(grip / Math.max(b, 1e-6))));
    if (from) v[0] = 0;
    if (to) v[n - 1] = 0;
    for (let i = 1; i < n; i += 1) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * push * gap[i]));
    for (let i = n - 2; i >= 0; i -= 1) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * push * gap[i + 1]));
    const when = [0];
    for (let i = 1; i < n; i += 1) when.push(when[i - 1] + gap[i] / Math.max(0.05, (v[i] + v[i - 1]) / 2));
    return when;
  };
  let low = 0.5, high = 60;
  for (let k = 0; k < 40; k += 1) { const mid = (low + high) / 2; if (timeAt(mid)[n - 1] > t1 - t0) low = mid; else high = mid; }
  const when = timeAt(high);
  const fit = (t1 - t0) / when[n - 1];
  const out = [];
  for (let i = 0; i < n; i += 1) {
    const t = t0 + when[i] * fit;
    const ends = i === 0 || i === n - 1;
    if (!ends && (t - out[out.length - 1].t < 0.1 || t1 - t < 0.07)) continue;
    out.push({ t, at: sc.land(line[i]), ...(i === 0 ? { ...(from ? { stop: true } : {}), ...first } : {}), ...(i === n - 1 ? { ...(to ? { stop: true } : {}), ...last } : {}) });
  }
  return out;
}

/**
 * Going along a scene's path from `s0` to `s1` between seconds `t0` and `t1`, in a lane, at one pace: a place every
 * so often, the walker looking the way it goes. The first and the last are places it stops at (it gathers its pace
 * and loses it), unless told it is passing through.
 */
function along(sc, s0, s1, t0, t1, side, { every = 1, stopFirst = true, stopLast = true } = {}) {
  const n = Math.max(2, Math.ceil(Math.abs(s1 - s0) / every));
  const out = [];
  for (let i = 0; i <= n; i += 1) {
    const k = i / n;
    const s = s0 + (s1 - s0) * k;
    const stop = (i === 0 && stopFirst) || (i === n && stopLast);
    out.push({ t: t0 + (t1 - t0) * k, at: sc.on(s, side), ...(stop ? { yaw: sc.heading(s) + (s1 < s0 ? 180 : 0), stop: true } : {}) });
  }
  return out;
}

/**
 * The tortoise plodding through a whole step of `long` seconds, from `s0` along a scene's path: he comes in walking
 * and goes out walking. Should the step be held past its time he walks on a few metres more, and only then stands.
 */
const ON = 6;
const plod = (id, name, sc, s0, pace, { was, ...how } = {}) => tortoise(id, name, [
  ...(was ? cutTo(was, sc, s0, pace) : []),
  ...along(sc, s0, s0 + pace * (HAD[name] + ON), 0, HAD[name] + ON, TLANE, { every: 0.45, stopFirst: false }).slice(was ? 1 : 0),
], how);

/**
 * A cut from one scene to the next goes dark over the first third of a second of the new step, and the child is moved
 * at the darkest moment. But a step's things are shown from its first moment: the last step's tortoise would be gone
 * while the picture was still fading. So the new step's tortoise begins where the last one was, still walking, and
 * is in his new place by the time it is dark. `was` is [where he was at a second after the step's change, and the way
 * he was heading]; then he is on scene `sc`'s path from `s0` at `pace`.
 */
const DARK = CUT / 2;
const cutTo = ([whereAt, heading], sc, s0, pace) => [
  { t: 0, at: whereAt(0), yaw: heading },
  { t: DARK - 0.03, at: whereAt(DARK - 0.03), yaw: heading },
  { t: DARK - 0.02, at: whereAt(DARK - 0.02), yaw: heading, stop: true },
  { t: DARK + 0.01, at: sc.on(s0 + pace * (DARK + 0.01), TLANE), yaw: sc.heading(s0), stop: true },
  { t: DARK + 0.03, at: sc.on(s0 + pace * (DARK + 0.03), TLANE), yaw: sc.heading(s0) },
];

/** Dust kicked up along a dash from `from` (the first `n` strides of it, from second `t`), and where he pulls up, if he does. */
const dust = (id, sc, runs) => ({
  id, build: 'dustpuffs', contact: false, castShadow: false, position: '0 0 0',
  params: { size: 0.66, life: 1.1, puffs: runs.flatMap(({ from, t, n = 5, gap = 0.6, side = HLANE, back = false, every = 0.07 }) => Array.from({ length: n }, (_, i) => {
    const [x, , z] = sc.on(from + (back ? -1 : 1) * i * gap, side);
    return `${round(t + i * every)} ${x} ${z}`;
  })).join(', ') },
});

/**
 * A butterfly (as in tools/build/kavitatitli.js): fluttering round and round a place, by the lesson's clock, so that
 * it does not jump back to where it began when a step changes. Its wings beat a whole number of times to a round,
 * so they do not catch at the end of one.
 */
const flutter = (id, sc, [cx, cy, cz], r, every = 1.0, turnFrom = 0) => {
  const way = [];
  const n = 8, round1 = n * every;
  for (let i = 0; i <= n; i += 1) {
    const a = turnFrom + (i / n) * Math.PI * 2;
    way.push({ t: round(i * every), at: [round(sc.ox + cx + r * Math.sin(a)), round(cy + 0.16 * Math.sin(a * 2)), round(cz + r * 0.6 * Math.cos(a))] });
  }
  const beats = Math.round((round1 * 1.4) / 2.4583);
  return {
    id, model: need('realbutterfly2'), contact: false, castShadow: false, position: at(...way[0].at), scale: '3.2 3.2 3.2',
    perform: { clock: 'lesson', moves: { flap: { clip: 'metarig|2', speed: round((beats * 2.4583) / round1) } }, play: [{ t: 0, move: 'flap' }], path: way, loop: [0, round(round1)], bob: { high: 0.03, every: 0.5 } },
  };
};

/* ---- the animals who watch ---- */

/**
 * The owl has no bones: its head is turned by bending its skin (behaviours/flex.js, as in tools/build/birds.js). That
 * keeps time by the step, so its head is back to the front before the shortest step it is in is over.
 */
const OWL_LOOKS = '0 0, 1.3 38, 3.5 -32, 5.6 24, 7.6 0';

/**
 * A little bird cannot keep still: a hop out along the log (or the ground), a look round, a hop back, every FIDGET
 * seconds of the lesson. (No hop is in the air at a step's change: see where the steps begin.)
 */
const FIDGET = 6.5;
const FIDGET_HOP = { high: 0.09, air: 0.24 };
function fidget(sc, one, face) {
  const turn = one.turn ?? 0;
  const home = sc.land(one.at, one.lift ?? 0);
  const out = sc.land([one.at[0] + one.hops[0], one.at[1] + one.hops[1]], one.lift ?? 0);
  // [second of the round, from, to, looking, then looking]
  const hops = [[0.75, home, out, face - 14, face + 22], [2.75, out, out, face + 22, face - 30], [4.3, out, home, face - 30, face + 10], [5.75, home, home, face + 10, face - 14]]
    .map(([t, a, b, y0, y1]) => ({ t, from: a, to: b, yaw: y0 + turn, yawTo: y1 + turn }));
  /** One round's places, begun at second `t0`. */
  const lap = (t0) => hops.flatMap((h) => hop(t0 + h.t, h.from, h.yaw, { to: h.to, yawTo: h.yawTo, ...FIDGET_HOP }));
  /** Where it is standing at a second of the lesson (between hops). */
  const restAt = (second) => {
    const t = ((second % FIDGET) + FIDGET) % FIDGET;
    const done = hops.filter((h) => h.t <= t).pop();
    return done ? { at: done.to, yaw: done.yawTo } : { at: home, yaw: hops[0].yaw };
  };
  return { lap, restAt };
}

/**
 * One of the crowd. Left without a step's `name` it stands and watches, by the lesson's clock: its own standing clip
 * going round, a little bird hopping to and fro; it is shown through several steps and does not begin again at any.
 * With a step's name it is that step's: `cheer` is the second it starts springing, `on` keeps it springing until just
 * before the step's end. It begins where the watching one had got to, and ends where the next will be.
 */
function watcher(sc, one, tag, n, lookAt, { name = null, cheer = null, on = false } = {}) {
  const home = sc.land(one.at, one.lift ?? 0);
  const turn = one.turn ?? 0;
  const face = towards(home, lookAt);
  const bird = one.hops ? fidget(sc, one, face) : null;
  // Each animal's standing clip is begun at its own moment.
  const moves = one.idle ? { idle: { ...one.idle, lead: round(n * 1.37 + (name ? BEGINS[name] : 0)) } } : null;
  const made = (path, more) => ({
    id: `${one.id}${tag}`, model: need(one.model), position: at(...home), rotation: `0 ${round(face + turn)} 0`, scale: at(one.k, one.k, one.k), contact: false,
    // A bird on a log throws no shadow worth drawing twice for.
    ...(one.lift ? { castShadow: false } : {}),
    ...(one.owl ? { flex: { kind: 'head', from: 0.28, to: 0.35, at: '-0.052 0.067', looks: OWL_LOOKS, every: 0 } } : {}),
    perform: { ...more, ...(moves ? { moves, play: [{ t: 0, move: 'idle' }] } : {}), path: path.map((p) => ({ ...p, t: round(p.t), yaw: round(p.yaw) })), exact: true, stretch: 0.2 },
  });
  const stands = { at: home, yaw: face + turn };
  if (!name) {
    if (!bird) return made([still(0, home, face + turn), still(1, home, face + turn)], { clock: 'lesson' });
    const begins = bird.restAt(0);
    return made(joined([still(0, begins.at, begins.yaw)], bird.lap(0), [still(FIDGET, begins.at, begins.yaw)]), { clock: 'lesson', loop: [0, FIDGET] });
  }
  const from = BEGINS[name], long = HAD[name];
  const first = cheer + (n % 4) * 0.16;
  const beat = 0.62;
  const hops = on ? Math.floor((long - 1.1 - first) / beat) : 5;
  const way = [];
  // Until the cheering: as the watching one was. (A bird's hops, those that are over before it.)
  const begun = bird ? bird.restAt(from) : stands;
  way.push(still(0, begun.at, begun.yaw));
  if (bird) {
    const lapFrom = Math.floor(from / FIDGET) * FIDGET - from;
    const early = [...bird.lap(lapFrom), ...bird.lap(lapFrom + FIDGET)];
    for (let i = 0; i + 3 < early.length; i += 4) if (early[i].t > 0 && early[i + 3].t < first - 0.15) way.push(...early.slice(i, i + 4));
  }
  const spot = way[way.length - 1];
  let yaw = spot.yaw;
  let t = first;
  for (let i = 0; i < hops; i += 1) {
    const to = spot.yaw + (i % 2 ? 7 : -7);
    way.push(...hop(t, spot.at, yaw, { yawTo: to, high: one.hop, air: beat - HOP_TAKES - 0.02 }));
    yaw = to; t += beat;
  }
  // And a last small hop to where the watching one of the next step stands.
  const ends = bird ? bird.restAt(from + long) : stands;
  way.push(...hop(t + 0.06, spot.at, yaw, { to: ends.at, yawTo: ends.yaw, high: one.hop * 0.6, air: 0.26 }));
  way.push(still(Math.max(long, t + 1.2), ends.at, ends.yaw));
  return made(joined(way), {});
}
const crowd = (sc, list, tag, lookAt, how) => list.map((one, n) => watcher(sc, one, tag, n, lookAt, how));

/** Put a step's things among the lesson's objects (each once) and give back their ids. */
const cast = (...things) => { const list = things.flat(); for (const one of list) if (!objects.includes(one)) objects.push(one); return ids(list); };

/* ---- scene A: the start line ---- */

/** Where the two of them meet before the race, face to face with the child between them: the tortoise a little back from the line, to the child's left; the hare past it, to the child's right. */
const H_PRE_S = 1.15;
const T_PRE_S = -1.7;
const H_PRE = A.on(H_PRE_S, 0.15);
const T_PRE = A.on(T_PRE_S, TLANE);
/** And at the line itself, side by side. */
const H_AT = A.on(HHOME, HLANE);
const T_AT = A.on(THOME, TLANE);
/** Half turned to the child: the tortoise from the way the race goes, the hare from the way back, so each is turned to the other as well. */
const HFACE = A.heading(H_PRE_S) - 128;
const TFACE = A.heading(T_PRE_S) - 55;
/** The animals at the start look at the two on the line. */
const LOOK_A = A.on(0, 0.3);
/** The butterflies of the start, and of the old tree and the finish: [id, the middle of its ring, how wide, seconds an eighth of a round, where it begins]. */
const FLIES_A = [['titliA1', [-3.9, 1.0, -6.4], 0.9, 1.1, 0], ['titliA2', [5.4, 1.3, -7.4], 1.1, 1.3, 2]];
const fliesA = FLIES_A.map(([id, ...how]) => flutter(id, A, ...how));
/** They stand and watch through the first three steps (one set, by the lesson's clock), and spring at "go". */
const watchingA = [...crowd(A, CROWD.A, 'Start', LOOK_A), ...fliesA];
const goA = [...crowd(A, CROWD.A, 'Go', LOOK_A, { name: 'race', cheer: GO + 0.2 }), ...fliesA];

/*
 * 1. Hello, and the title: the two of them by the start line under the bunting, the path winding away into the forest
 * behind them. The hare gives a hop of hello, then sits up tall on his hind legs, pleased with himself; the tortoise
 * looks up at him, and at the child.
 */
const hare1 = hare('hare1', 'hello', joined(
  [still(0, H_PRE, HFACE)], hop(0.6, H_PRE, HFACE, { high: 0.26 }), [still(HAD.hello, H_PRE, HFACE)],
), [{ t: 0, move: 'idle' }], {
  fresh: true,
  poses: [{ t: 3.2, pose: 'tall', over: 0.7, ears: 0.15 }, { t: 6.1, pose: 'sit', over: 0.8, head: 0.1 }],
  looks: [{ t: 1.6, yaw: -22, pitch: 4, over: 0.6 }, { t: 3.4, yaw: 8, pitch: 10, over: 0.6 }, { t: 6.4, yaw: -15, pitch: 0, over: 0.8 }],
});
const tort1 = tortoise('tort1', 'hello', [still(0, T_PRE, TFACE), still(HAD.hello, T_PRE, TFACE)], {
  fresh: true, looks: [[0.4, 42, 12, 1.1], [3.6, -24, 6, 1.3], [6.3, 40, 12, 1.3]],
});
step(BEATS.hello.say, LENGTH.hello, { show: [...word(BEATS.hello, 'A'), ...cast(hare1, tort1, watchingA)], stand: spot(A.stand) });

/*
 * 2. Fast. "Once there was a hare": he sits up tall, chest out. "He could run very fast": he hops round to face up
 * the path, crouches, and is off in a puff of dust: up the path, round in a wide turn where it bends, and back.
 * "He laughed at the tortoise. You are so slow!": he pulls up in front of the tortoise, sits up tall with his nose in
 * the air, and hops with laughing. The tortoise stays where he is, in front of the child, and his head follows the
 * hare away and back.
 */
const DASH = 2.3;
const BACK = 5.62;
const LAUGH_AT = H_PRE;
const LAUGH_YAW = towards(LAUGH_AT, T_PRE) + 30;
/** How far up the path he turns, and how wide. */
const TURN_S = 7.4;
const TURN_WIDE = 0.9;
const lap = [
  A.beside(H_PRE_S, 0.15), A.beside(H_PRE_S + 1.5, -0.45), A.beside(H_PRE_S + 3.4, -TURN_WIDE), A.beside(TURN_S - 1.2, -TURN_WIDE),
  ...[0, 30, 60, 90, 120, 150, 180].map((a) => A.beside(TURN_S + TURN_WIDE * Math.sin(a * DEG), -TURN_WIDE * Math.cos(a * DEG))),
  A.beside(TURN_S - 1.2, TURN_WIDE), A.beside(H_PRE_S + 3.2, 0.75), A.beside(H_PRE_S + 1.4, 0.35), A.beside(H_PRE_S, 0.15),
];
const laughs = [6.05, 6.67, 7.29];
const hare2 = hare('hare2', 'fast', joined(
  [still(0, H_PRE, HFACE)],
  // Round to face up the path, in one hop.
  hop(1.2, H_PRE, HFACE, { yawTo: A.heading(H_PRE_S), high: 0.3, air: 0.4 }),
  run(A, lap, DASH, BACK, { last: { yaw: LAUGH_YAW } }),
  ...laughs.map((t, i) => hop(t, LAUGH_AT, LAUGH_YAW, { high: i === 2 ? 0.18 : 0.26, air: 0.27 })),
  [still(HAD.fast, LAUGH_AT, LAUGH_YAW)],
), [{ t: 0, move: 'idle' }, { t: DASH - 0.05, move: 'run', fade: 0.14 }, { t: BACK - 0.12, move: 'idle', fade: 0.3 }], {
  poses: [
    { t: 0.1, pose: 'tall', over: 0.6, ears: 0.1 }, { t: 1.05, pose: 'sit', over: 0.3 }, { t: 1.8, pose: 'crouch', over: 0.4 }, { t: DASH - 0.05, pose: 'sit', over: 0.2 },
    { t: BACK + 0.1, pose: 'tall', over: 0.4, ears: 0.1 }, { t: 8.3, pose: 'sit', over: 0.9, head: 0.1 },
  ],
  looks: [{ t: 0.2, yaw: 5, pitch: 12, over: 0.5 }, { t: 1.1, yaw: 0, pitch: 0, over: 0.3 }, { t: BACK + 0.2, yaw: 10, pitch: 14, over: 0.4 }, { t: 8.4, yaw: 14, pitch: -4, over: 0.9 }],
  more: { bank: 0.14 },
});
const tort2 = tortoise('tort2', 'fast', [still(0, T_PRE, TFACE), still(HAD.fast, T_PRE, TFACE)], {
  looks: [[DASH + 0.1, 62, 8, 0.8], [3.9, 70, 6, 0.6], [4.9, 55, 8, 0.6], [BACK, 40, 14, 0.6], [8.6, 30, -6, 1.4]],
});
const dust2 = dust('dust2', A, [{ from: H_PRE_S, t: DASH + 0.05, side: -0.1, n: 5, gap: 0.5, every: 0.09 }, { from: H_PRE_S + 1.3, t: BACK - 0.45, n: 4, gap: 0.3, side: 0.3, back: true, every: 0.1 }]);
step(BEATS.fast.say, LENGTH.fast, { show: [...word(BEATS.fast, 'A'), ...cast(hare2, tort2, dust2, watchingA)], stand: spot(A.stand) });

/*
 * 3. Slow. "The tortoise walked slowly, step by step": he plods up to the start line, right in front of the child; the
 * hare sits and watches him come, and cannot keep still. "He said, let us have a race!": he stops at the line and looks
 * up at the hare, who hops with the fun of it, lollops back behind the line beside him, and hops round; the two of
 * them face down the path, ready.
 */
const T_WALKS = 0.5;
const T_THERE = T_WALKS + (THOME - T_PRE_S) / PACE + 0.5;
const tort3 = tortoise('tort3', 'slow', [
  // (He turns to the path as he sets off, and comes to rest at the line: a walk gathers its pace and loses it.)
  ...along(A, T_PRE_S, THOME, T_WALKS, T_THERE, TLANE, { every: 0.45 }).map((p, i) => (i ? p : { ...p, t: 0, yaw: TFACE })),
  still(HAD.slow, T_AT, A.heading(THOME)),
], { looks: [[0.3, 10, 2, 0.9], [T_THERE - 0.3, 40, 14, 0.9], [7.7, 16, 6, 1.0]] });
/** Back behind the line: two of his hops from where he sat (it is just that far), a little short of his place, and round. */
const BACK_AT = A.on(HHOME + 0.05, HLANE);
const BACK_WAY = towards(LAUGH_AT, BACK_AT);
/** Facing down the path at the line: written the same way round as he turns to it. */
const H_YAW4 = A.heading(HHOME) - 360;
const HALF_WAY = (BACK_WAY + H_YAW4) / 2;
const toLine = lollop(6.15, LAUGH_AT, BACK_AT, { n: 2, yaw: BACK_WAY });
const hare3 = hare('hare3', 'slow', joined(
  [still(0, LAUGH_AT, LAUGH_YAW)],
  // A hop on the spot: come on, come on.
  hop(2.9, LAUGH_AT, LAUGH_YAW, { high: 0.2, air: 0.3 }),
  // A race! He springs round to the line.
  hop(5.15, LAUGH_AT, LAUGH_YAW, { yawTo: BACK_WAY, high: 0.28 }),
  toLine.way,
  // Round to face down the path, in two hops.
  hop(toLine.end + 0.06, BACK_AT, BACK_WAY, { yawTo: HALF_WAY, high: 0.24, air: 0.36 }),
  hop(toLine.end + 0.06 + 0.36 + HOP_TAKES, BACK_AT, HALF_WAY, { to: H_AT, yawTo: H_YAW4, high: 0.24, air: 0.36 }),
  [still(HAD.slow, H_AT, H_YAW4)],
), [{ t: 0, move: 'idle' }, ...toLine.play], {
  // His head follows the tortoise up to the line.
  looks: [{ t: 0.6, yaw: -30, pitch: -6, over: 0.8 }, { t: 3.6, yaw: -12, pitch: -8, over: 1.2 }, { t: 5.1, yaw: 0, pitch: 0, over: 0.3 }, { t: 8.6, yaw: 22, pitch: -4, over: 0.7 }],
});
step(BEATS.slow.say, LENGTH.slow, { show: [...word(BEATS.slow, 'A'), ...cast(tort3, hare3, watchingA)], stand: spot(A.stand) });

/*
 * 4. Race. "Ready, steady": side by side at the line, the hare crouched. "Go!": the hare is off in a cloud of dust, up
 * the path, round the bends and away through the forest, smaller and smaller, and out of sight. The tortoise sets off
 * over the line, step by step, right in front of the child. The animals spring as they go.
 */
const S_GONE = 47;
const AWAY = 4.7;
const away4 = run(A, Array.from({ length: 26 }, (_, i) => A.beside(HHOME + ((S_GONE - HHOME) * i) / 25, HLANE)), GO, GO + AWAY, { to: false, first: { yaw: H_YAW4 } });
const hare4 = hare('hare4', 'race', [
  still(0, H_AT, H_YAW4),
  // Far up the path he is lost among the trees: he dwindles over his last moments in sight, and is gone.
  ...away4.map((p) => ({ ...p, size: round(1 - 0.98 * smoothed((p.t - (GO + AWAY - 0.7)) / 0.7)) })),
], [{ t: 0, move: 'idle' }, { t: GO - 0.04, move: 'run', fade: 0.14 }], {
  poses: [{ t: 0.5, pose: 'crouch', over: 0.7, ears: 0.1 }, { t: GO - 0.05, pose: 'sit', over: 0.25 }],
  looks: [{ t: 0.4, yaw: 0, pitch: 2, over: 0.5 }],
});
const tort4 = tortoise('tort4', 'race', [
  still(0, T_AT, A.heading(THOME)),
  ...along(A, THOME, THOME + PACE * (HAD.race - GO + ON), GO, HAD.race + ON, TLANE, { every: 0.45, stopLast: false }),
], { looks: [[0.5, 0, 3, 0.8], [GO + 0.5, 6, 0, 1.2]] });
const dust4 = dust('dust4', A, [{ from: HHOME, t: GO + 0.05, n: 9, gap: 0.8, every: 0.06 }]);
step(BEATS.race.say, LENGTH.race, { show: [...word(BEATS.race, 'A'), ...cast(hare4, tort4, dust4, goA)], stand: spot(A.stand) });

/* ---- scene C: the old tree ---- */

/** Where the hare lies: between the two great roots of the old tree at the far edge of the path, along it, side-on to the child. */
const bedOf = (sc, nap) => ({
  feet: sc.land(nap.bed, 0),
  yaw: nap.yaw,
  /** Over his head as he sleeps. */
  zzz: sc.land([nap.bed[0] + nap.right[0] * 0.6, nap.bed[1] + nap.right[1] * 0.6], 0.7),
});
const BED_C = bedOf(C, NAP_C);
const BED_D = bedOf(D, NAP_D);
/** Asleep he leans a little against the root behind him; and, flat on the ground five metres off, he is drawn a little bigger, so that the child still sees him well. */
const LIE = { roll: -6, size: 1.15 };
/**
 * The hare asleep (builders/racefarm.js `napping`): the eyes of `sleeper` shut, his chest rising and falling, and
 * "Z z z" floating up from his head, from second `from` of the step (left out: from its start) to second `to` (left
 * out: to its end). `lean` is how far the letters drift to the child's right as they rise.
 */
const nap = (id, sleeper, where, { from, to, lean, lead = 0, letters = false }) => ({
  id, build: 'napping', contact: false, castShadow: false,
  // `lead`: how long he had slept when the step began (his breath and the letters go on from there). `letters`: the letters only.
  params: { of: sleeper, ...(from === undefined ? {} : { from: round(from) }), ...(to === undefined ? {} : { to: round(to) }), size: 0.9, rise: 1.35, lean, every: 3.4, ...(lead ? { lead: round(lead) } : {}), ...(letters ? { letters: true } : {}) },
  position: at(...where.zzz),
});
/** Asleep for a whole step: lying as he lay down, quite still but for his breath. */
const asleep = (id, name, where, { was, ...how } = {}) => hare(id, name, [
  // (After a cut he is where he lay in the scene before until it is dark: see `cutTo`.)
  ...(was ? [still(0, was.feet, was.yaw, LIE), still(DARK - 0.02, was.feet, was.yaw, LIE), still(DARK + 0.01, where.feet, where.yaw, LIE)] : [still(0, where.feet, where.yaw, LIE)]),
  still(HAD[name], where.feet, where.yaw, LIE),
], [{ t: 0, move: 'nap' }], { poses: [{ t: -1, pose: 'lie', over: 0.01, still: true }], ...how });

/**
 * The tortoise by the old tree: level with the sleeping hare five seconds into the step that says he walked on
 * "past the sleeping hare", and all through both steps close in front of the child.
 */
const PASS_AFTER = 5;
const S6 = -PACE_C * PASS_AFTER;
const S5 = S6 - PACE_C * HAD.sleep;

/*
 * 5. Sleep. The view cuts to the old tree. The hare is there already, on the path in front of it; the tortoise is
 * plodding in from the left. "The tortoise was far behind": the hare looks back at him, up on his hind legs, and hops
 * with laughing. "I have time for a nap, said the hare": he hops round to the child, and stretches out in a long yawn.
 * "He lay down by the track and fell asleep": he lollops in between the roots and settles: his chest goes down, his
 * forelegs fold out in front of him, his head sinks onto them, his ears go back, his eyes shut, and Z z z rises.
 * The tortoise keeps coming.
 */
/** He waits one of his own hops short of his bed, along the path from it: so that one hop takes him in. */
const BED_WAY = 88;
const H_WAIT = C.land([NAP_C.bed[0] - HOP_LONG * Math.sin(BED_WAY * DEG), NAP_C.bed[1] - HOP_LONG * Math.cos(BED_WAY * DEG)], 0);
const T5_SEEN = C.on(S5 + PACE_C * 1.5, TLANE);
const BACK_YAW = towards(H_WAIT, T5_SEEN);
/** For his yawn he is side-on, his head to the child's right: the way he will hop to his bed, and lie. */
const YAWN_YAW = BED_WAY - 6;
const HALF_YAW = BACK_YAW + (((YAWN_YAW - BACK_YAW + 540) % 360) - 180) / 2;
const toBed = lollop(CUT + 4.45, H_WAIT, BED_C.feet, { yaw: YAWN_YAW, yawTo: BED_C.yaw });
const DOWN = toBed.end + 0.25;
const SETTLE = 1.5;
const hare5 = hare('hare5', 'sleep', joined(
  [still(0, H_WAIT, BACK_YAW)],
  hop(CUT + 0.85, H_WAIT, BACK_YAW, { high: 0.24 }),
  // Round to the child, in two hops.
  hop(CUT + 1.75, H_WAIT, BACK_YAW, { yawTo: HALF_YAW, high: 0.24 }), hop(CUT + 2.5, H_WAIT, HALF_YAW, { yawTo: YAWN_YAW, high: 0.24 }),
  toBed.way,
  [still(DOWN + 0.5, BED_C.feet, BED_C.yaw), still(DOWN + SETTLE + 0.4, BED_C.feet, BED_C.yaw, LIE), still(HAD.sleep, BED_C.feet, BED_C.yaw, LIE)],
), [{ t: 0, move: 'idle' }, ...toBed.play.slice(0, 1), { t: toBed.end - 0.04, move: 'idle', fade: 0.22 }, { t: DOWN + 0.6, move: 'nap', fade: 0.9 }], {
  fresh: true,
  poses: [
    { t: 0.1, pose: 'tall', over: 0.5, ears: 0.1 }, { t: CUT + 1.6, pose: 'sit', over: 0.3 },
    { t: CUT + 3.25, pose: 'stretch', over: 0.5, head: 0.1 }, { t: CUT + 4.08, pose: 'sit', over: 0.38 },
    // Down: his body first, his head a moment after, and his ears last.
    { t: DOWN, pose: 'lie', over: SETTLE, head: 0.45, ears: 0.8, still: true },
  ],
  looks: [{ t: 0.1, yaw: 0, pitch: 10, over: 0.4 }, { t: CUT + 1.6, yaw: 0, pitch: 0, over: 0.3 }, { t: DOWN + 0.3, yaw: -8, pitch: -6, over: 1.2 }],
});
// His eyes shut as his head comes to rest; the letters begin a moment after.
const z5 = nap('sleepZ5', 'hare5', BED_C, { from: DOWN + SETTLE + 0.25, lean: 1.15 });
// (Through the cut he is still at the start, walking on from where step 4 left him.)
const tort5 = plod('tort5', 'sleep', C, S5, PACE_C, {
  was: [(t) => A.on(THOME + PACE * (HAD.race - GO + t), TLANE), A.heading(THOME + PACE * (HAD.race - GO))],
  looks: [[CUT + 0.6, 18, 6, 1.2], [9, 4, 2, 1.5]],
});
const FLIES_C = [['titliC1', [NAP_C.bed[0] + 1.5, 0.95, NAP_C.bed[1] + 0.2], 0.55, 1.2, 0], ['titliC2', [-3.4, 1.2, -6.6], 1.0, 1.2, 3]];
const fliesC = FLIES_C.map(([id, ...how]) => flutter(id, C, ...how));
// (The animals of the start are still there while that scene fades.)
step(BEATS.sleep.say, LENGTH.sleep, { show: [...word(BEATS.sleep, 'C'), ...cast(hare5, tort5, z5, fliesC, watchingA)], stand: spot(C.stand) });

/* 6. Steady: the hare asleep between the roots; the tortoise walks on, right in front of the child, past him, with a look at him as he goes by. */
const hare6 = asleep('hare6', 'steady', BED_C);
const z6 = nap('sleepZ6', 'hare6', BED_C, { lean: 1.15, lead: HAD.sleep });
const tort6 = plod('tort6', 'steady', C, S6, PACE_C, { looks: [[3.6, 48, 4, 1.3], [6.6, 0, 2, 1.6]] });
// Butterflies by the old tree: one keeps coming back to the sleeper's nose.
step(BEATS.steady.say, LENGTH.steady, { show: [...word(BEATS.steady, 'C'), ...cast(hare6, z6, tort6, fliesC)], stand: spot(C.stand) });

/* ---- scene D: the finish line ---- */

/** Where the tortoise ends, just over the line and turned to the child; and where the hare pulls up, too late, short of it. */
const T_END_S = 0.95;
const T_END = D.on(T_END_S, TLANE);
const T_END_YAW = towards(T_END, D.eyes) + 30;
const H_END_S = -1.7;
const H_END = D.on(H_END_S, HLANE);
const H_END_YAW = towards(H_END, D.eyes) + 35;
const LOOK_D = [D.eyes[0] + 0.9, 0, D.eyes[2] - 1.6];

/** Paper thrown up over the winner from second `from` of a step: the last of it is thrown in time to have come down when the step ends. */
const PAPER_AIR = 2.8;
const paper = (id, from, name) => {
  const [x, , z] = D.on(0.7, 0);
  return { id, build: 'confetti', contact: false, castShadow: false, position: at(x, 0, z), params: { from: round(from), to: round(HAD[name] - PAPER_AIR - 0.25), air: PAPER_AIR, count: 240, wide: 3.6, deep: 2.0, high: 2.8, size: 0.09 } };
};

/**
 * The ribbon across the finish. `cut` is the second of a step at which the winner walks through it (none: it is whole;
 * before the step: it hangs broken). Its far stake is at the far edge of the path; its near stake is well out on the
 * child's side, so close to the child and so low that they look over it at the tortoise: it is never in front of him.
 */
const TAPE = { far: -1.6, near: 2.35 };
const tape = (id, cut) => {
  const [x, , z] = D.on(0, (TAPE.far + TAPE.near) / 2);
  return { id, build: 'finishtape', contact: false, position: at(x, 0, z), rotation: `0 ${D.heading(0)} 0`, params: { wide: TAPE.near - TAPE.far, high: 0.36, ...(cut === undefined ? {} : { cut: round(cut) }) } };
};
const tapeDown = tape('tapeDown', -5);
const FLY_D = ['titliD1', [3.4, 1.25, -6.6], 1.0, 1.2, 1];
const flyD = flutter(FLY_D[0], D, ...FLY_D.slice(1));
/** One set of watchers stands through step 8 and again through step 10 (their clips, and the birds' hopping, come round whole in between). */
const watchingD = crowd(D, CROWD.D, 'Watch', LOOK_D);

/*
 * 7. Finish. The view cuts to the finish line; the hare is still asleep under the old tree, a little way back up the
 * path, in the same picture. "On and on he walked": the tortoise comes on, right in front of the child. "And he reached
 * the finish line!": he walks through the ribbon; the animals spring and cheer, and paper flies. He slows, stops just
 * over the line, and steps round to the child.
 */
const OVER_AFTER = 3.9;
const OVER = CUT + OVER_AFTER;
const S7 = -NOSE - PACE * OVER;
/** He goes on at his pace until he is a step past the line, and loses it over the last half metre. */
const T_SLOWS = (T_END_S - 0.5 - S7) / PACE;
const T_STOPS = T_SLOWS + (0.5 / PACE) * 1.2;
const hare7 = asleep('hare7', 'finish', BED_D, { was: BED_C });
// From the finish the word hangs to the right of him: the letters drift left.
const z7 = nap('sleepZ7', 'hare7', BED_D, { lean: -0.9, lead: HAD.sleep + HAD.steady });
// (And the letters over where he lay by the first tree, until that scene has faded.)
const z7was = nap('sleepZ7was', 'hare7', BED_C, { lean: 1.15, lead: HAD.sleep + HAD.steady, to: DARK, letters: true });
const tort7 = tortoise('tort7', 'finish', [
  // (Through the cut he is still by the old tree of the scene before, walking on.)
  ...cutTo([(t) => C.on(S6 + PACE_C * (HAD.steady + t), TLANE), C.heading(S6 + PACE_C * HAD.steady)], D, S7, PACE),
  ...along(D, S7, T_END_S - 0.5, 0, T_SLOWS, TLANE, { every: 0.45, stopFirst: false, stopLast: false }).slice(1),
  // (Turning to the child as he slows, and stepping round the rest of the way.)
  { t: T_STOPS, at: T_END, yaw: D.heading(T_END_S) - 30, stop: true },
  still(HAD.finish - 0.05, T_END, T_END_YAW),
], { looks: [[CUT + 0.4, 8, 4, 1.2], [OVER + 0.6, -20, 10, 1.0], [T_STOPS, 0, 8, 1.2]] });
const cheer7 = crowd(D, CROWD.D, 'Cheer7', LOOK_D, { name: 'finish', cheer: OVER - 0.1 });
const paper7 = paper('paper7', OVER, 'finish');
const tape7 = tape('tape7', OVER);
step(BEATS.finish.say, LENGTH.finish, { show: [...word(BEATS.finish, 'D'), ...cast(hare7, z7, z7was, tort7, cheer7, paper7, tape7, flyD, fliesC)], stand: spot(D.stand) });

/*
 * 8. Wake up. Still at the finish: the tortoise stands over the line, turned to the child. "The hare woke up": the
 * Z z z stop, his eyes open, an ear comes up, then his head; he sits up, and looks back up the path for the tortoise,
 * and then the other way: there he is, at the finish! He starts up on his hind legs. "He ran as fast as he could":
 * he crouches and is off down the path. "But it was too late!": he pulls up short of the line, and his head goes down.
 */
const UP = 0.45;
const RUN = 2.3;
const ARRIVES = RUN + 1.35;
/** The way he runs off, written the same way round as he lay: his start of fright is a hop in the air that turns him to it. */
const RUN_WAY = towards(BED_D.feet, D.land(D.beside(S_BED_D + 1.1, -1.0), 0));
const RUN_YAW = RUN_WAY + 360 * Math.round((BED_D.yaw - RUN_WAY) / 360);
const dash8 = run(D, [NAP_D.bed, D.beside(S_BED_D + 1.1, -1.0), D.beside(S_BED_D + 2.4, HLANE), D.beside(H_END_S, HLANE)], RUN, ARRIVES, { first: { yaw: RUN_YAW }, last: { yaw: D.heading(H_END_S) - 12 + RUN_YAW - RUN_WAY } });
const hare8 = hare('hare8', 'wake', [
  // (His own size again as he gets up: a size, once given, is kept by the places after it.)
  still(0, BED_D.feet, BED_D.yaw, LIE), still(UP, BED_D.feet, BED_D.yaw, LIE), still(UP + 0.7, BED_D.feet, BED_D.yaw, { size: 1 }),
  ...hop(1.42, BED_D.feet, BED_D.yaw, { yawTo: RUN_YAW, high: 0.22, air: 0.3 }),
  ...dash8,
  still(HAD.wake, H_END, D.heading(H_END_S) - 12 + RUN_YAW - RUN_WAY),
], [{ t: 0, move: 'nap' }, { t: UP, move: 'idle', fade: 0.5 }, { t: RUN - 0.04, move: 'run', fade: 0.14 }, { t: ARRIVES - 0.12, move: 'idle', fade: 0.3 }], {
  // His ears are up before his body is.
  poses: [
    { t: UP, pose: 'sit', over: 0.6, head: -0.05, ears: -0.25 },
    { t: 1.4, pose: 'tall', over: 0.22 }, { t: 1.92, pose: 'crouch', over: 0.3 }, { t: RUN - 0.05, pose: 'sit', over: 0.2 },
    { t: ARRIVES + 0.35, pose: 'droop', over: 1.1, ears: 0.25 },
  ],
  looks: [{ t: UP + 0.4, yaw: 46, pitch: 6, over: 0.3 }, { t: 1.02, yaw: -58, pitch: 6, over: 0.28 }, { t: 1.95, yaw: -25, pitch: 2, over: 0.25 }, { t: RUN - 0.05, yaw: 0, pitch: 0, over: 0.3 }, { t: ARRIVES + 0.4, yaw: 0, pitch: -6, over: 1.0 }],
});
// His eyes open a moment before he stirs.
const z8 = nap('sleepZ8', 'hare8', BED_D, { to: UP - 0.1, lean: -0.9, lead: HAD.sleep + HAD.steady + HAD.finish });
const tort8 = tortoise('tort8', 'wake', [still(0, T_END, T_END_YAW), still(HAD.wake, T_END, T_END_YAW)], {
  looks: [[0.3, 0, 8, 0.8], [RUN + 0.5, -62, 4, 0.9], [RUN + 4, 0, 8, 1.4]],
});
const dust8 = dust('dust8', D, [{ from: S_BED_D + 0.5, t: RUN + 0.08, n: 4, gap: 0.5, side: -1.0, every: 0.09 }, { from: H_END_S - 0.3, t: ARRIVES - 0.4, n: 4, gap: 0.3, back: true, every: 0.09 }]);
step(BEATS.wake.say, LENGTH.wake, { show: [...word(BEATS.wake, 'D'), ...cast(hare8, tort8, z8, dust8, watchingD, tapeDown, flyD)], stand: spot(D.stand) });

/*
 * 9. Win. "The tortoise won the race!": he is over the line, turned to the child, and pushes up tall on his legs
 * with joy, twice, his head high. The hare stands short of it, his head hung; he lollops round to the child.
 * "All the animals cheered for him": they spring and spring, and paper flies.
 */
const CHEER = 2.0;
const tort9 = tortoise('tort9', 'win', [still(0, T_END, T_END_YAW), still(HAD.win, T_END, T_END_YAW)], {
  rise: [[0.25, 1, 0.4], [0.8, 0.2, 0.35], [1.25, 1, 0.35], [1.8, 0, 0.6], [CHEER + 1.2, 0.8, 0.5], [CHEER + 2.0, 0, 0.7], [6.2, 0.7, 0.5], [7.0, 0, 0.8]],
  looks: [[0.2, 0, 16, 0.5], [CHEER + 0.4, 46, 12, 0.9], [CHEER + 2.6, -30, 10, 1.1], [6.4, 0, 12, 1.0]],
});
/** He shuffles round to the child in one small, low hop: there is no spring in him. */
const H_LAST = D.on(H_END_S + 0.12, HLANE + 0.1);
const H_CAME = D.heading(H_END_S) - 12;
const hare9 = hare('hare9', 'win', joined(
  [still(0, H_END, H_CAME)],
  hop(2.2, H_END, H_CAME, { to: H_LAST, yawTo: H_END_YAW, high: 0.1, air: 0.3 }),
  [still(HAD.win, H_LAST, H_END_YAW)],
), [{ t: 0, move: 'idle' }], { looks: [{ t: 3.6, yaw: -18, pitch: -8, over: 1.2 }] });
const cheer9 = crowd(D, CROWD.D, 'Cheer9', LOOK_D, { name: 'win', cheer: CHEER, on: true });
const paper9 = paper('paper9', CHEER, 'win');
step(BEATS.win.say, LENGTH.win, { show: [...word(BEATS.win, 'D'), ...cast(tort9, hare9, cheer9, paper9, tapeDown, flyD)], stand: spot(D.stand) });

/* 10. The moral: the two of them at the finish, turned to the child. "Do not show off": the hare's head is hung; "and never stop trying": he lifts it again, and his ears come up. */
const tort10 = tortoise('tort10', 'moral', [still(0, T_END, T_END_YAW), still(HAD.moral, T_END, T_END_YAW)], {
  looks: [[0.4, 0, 10, 0.9], [3.2, -40, 6, 1.2], [5.6, 0, 10, 1.2], [8.2, 10, 12, 1.2]],
});
const hare10 = hare('hare10', 'moral', [still(0, H_LAST, H_END_YAW), still(HAD.moral, H_LAST, H_END_YAW)], [{ t: 0, move: 'idle' }], {
  poses: [{ t: 5.0, pose: 'sit', over: 1.1, head: 0.1, ears: 0.35 }],
  looks: [{ t: 5.2, yaw: 30, pitch: 4, over: 1.0 }, { t: 7.4, yaw: 0, pitch: 4, over: 1.0 }],
});
step(BEATS.moral.say, LENGTH.moral, { show: [...word(BEATS.moral, 'D'), ...cast(tort10, hare10, watchingD, tapeDown, flyD)], stand: spot(D.stand) });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Hare and the Tortoise in STORY MODE, in a storybook forest (Manas, 22 December 2026: "real and cool" like a story film; the path was too small): a race along a wide sandy path that winds away through big old trees, and the tortoise in sight, whole and close, in every step. ' +
    'Told in the story pattern (see tools/build/storycrow.js): "Hello kids!" under the title, then one beat of the story a step, each with its key word in solid letters and Hindi on a card, the animals acting it, and the moral last. ' +
    'Three scenes, each its own dell of the forest far from the others (`stand`); the view cuts softly from one to the next. ' +
    'Steps 1 to 4 at the START (bunting between two trees, forest animals watching): the hare shows off, dashing up the path and back and laughing at the tortoise; the tortoise plods up and says let us race; go, and the hare streaks away up the winding path and out of sight while the tortoise sets off in front of the child. ' +
    'Steps 5 and 6 at the OLD TREE: the hare looks back, yawns, hops in between its great roots, lies down and sleeps: his eyes shut, his chest rises and falls, and Z z z floats up (builders/racefarm.js `napping`); the tortoise plods past him, right in front of the child. ' +
    'Steps 7 to 10 at the FINISH: the tortoise walks through the ribbon with the hare still asleep under his tree a little way back up the path; the animals hop and paper flies. The hare wakes (his eyes open), jumps up, sees, runs down the path, and pulls up too late; the cheering; he hangs his head; the moral. ' +
    'A step that opens with a cut begins its acting when the dark has lifted, as the voice does. No step is shorter than it was. The finish line is where the tortoise\'s nose is as the voice says he reached it. ' +
    'Covers the sheet\'s LKG English "Story: The Hare and the Tortoise" and Hindi "कहानी: खरगोश और कछुआ" (the Hindi narration tells it in Hindi). The place (app/stages/daudpath.json) and this lesson are both written by tools/build/storyharetortoise.js: change them there.',
  budget: {
    triangles: 760000,
    drawCalls: 150,
    distinctProps: 8,
    why:
      'The checker adds up every object the lesson names, but the lesson never shows them all at once. One hare and one tortoise are on screen at a time; each step has its own copy of each (a part replays from its first second, so every step that moves them differently needs its own), which is ten of each in the sum, counted twice over for the sun shadow: that alone is about 425,000 of the triangles and 20 of the draws. ' +
      'The forest animals are likewise several sets (watching, hopping at "go", cheering once, cheering on) of which one is shown. ' +
      'The little birds among them are models with their wings folded (a perched bird with its wings held out looked frozen): finer models, about 96,000 more in this sum over all the sets, ' +
      'and about 27,000 more truly on screen at the finish, where the most is drawn at once: about 122,000 for all the animals and their shadows. And the forest is three scenes of which one is drawn: each hides itself, and its flowers, when the child is not in it (app/src/builders/raceforest.js). ' +
      'A scene\'s trees, bushes, ferns, far wood, ground and path are grown in code and are a dozen draws in all; its flowers are three small models each drawn in many places with one instruction.',
  },
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
{
  // THE FIRST RULE, checked: how far the tortoise is from the child's eyes through each step, and how far off the middle of their view.
  const parts = [tort1, tort2, tort3, tort4, tort5, tort6, tort7, tort8, tort9, tort10].map(([body]) => body);
  const scenes = [A, A, A, A, C, C, D, D, D, D];
  const said = parts.map((part, n) => {
    const long = steps[n].duration / 1000;
    const seen = part.perform.path.filter((p) => p.t <= long + 0.01 && (p.t > CUT / 2 || Math.abs(p.at[0] - scenes[n].eyes[0]) < 50)).map((p) => {
      const dx = p.at[0] - scenes[n].eyes[0], dz = p.at[2] - scenes[n].eyes[2];
      return [Math.hypot(dx, dz), Math.atan2(dx, -dz) / DEG];
    });
    const d = seen.map((one) => one[0]), a = seen.map((one) => one[1]);
    return `${n + 1}: ${Math.min(...d).toFixed(1)}-${Math.max(...d).toFixed(1)} m, ${Math.min(...a).toFixed(0)}..${Math.max(...a).toFixed(0)} deg`;
  });
  console.log(`tortoise from the eyes  ${said.join('  |  ')}`);
  console.log(`old tree  C bed ${NAP_C.bed.map(r2)} tree ${NAP_C.tree.map(r2)}   D bed ${NAP_D.bed.map(r2)} tree ${NAP_D.tree.map(r2)} (${far([0, 0, 0.2], [NAP_D.bed[0], 0, NAP_D.bed[1]]).toFixed(1)} m from the eyes)`);
}
