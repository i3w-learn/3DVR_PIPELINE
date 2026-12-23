#!/usr/bin/env node
/**
 * Is every lesson FINISHED? Open each one, walk it step by step, and measure.
 *
 * `content:browse` answers "did it load and did it speak". This answers what a
 * child sees and nobody wrote a check for: a pot hovering over the table, a
 * hen up to its knees in the yard, two things standing in each other, a path
 * that flickers against the grass, a name card across another name card, a
 * view with thirty things in it.
 *
 * What is measured, at every step, on the scene as it stands:
 *
 *   floating      a thing meant to stand on something (it has a dark patch
 *                 under it) whose lowest point is clear of every surface below
 *   sunken        … or is under the surface it stands on, part of it buried
 *   intersecting  two solid things standing in each other
 *   zfight        two large flat faces, one over the other, closer together
 *                 than the depth buffer can tell apart at that distance — they
 *                 flicker. `nearTenCm` says whether a 10 cm near plane cures it
 *   scale         things side by side shown at wildly different magnifications
 *   labels        a name or a word across another one, hidden behind a thing,
 *                 hiding a thing, or cut by the edge of the teacher's screen
 *   clutter       more things in the child's main view than a child can take in
 *
 * `scale` and `clutter` are NOTES: numbers for a person to judge, not faults.
 * The rest are meant to be trusted, and err on the side of saying nothing.
 *
 * Nothing is fixed here. It reports; a person or another tool mends.
 *
 * Usage:
 *   npm run serve                        (in another terminal)
 *   npm run content:tidy                 every lesson
 *   npm run content:tidy -- evs-lkg-market demo-india
 *   WORKERS=3 PATIENCE=60000 RESULTS=after.json npm run content:tidy
 *   SHOTS=1 npm run content:tidy -- demo-india     a picture of each step that found something
 *
 * About 20 minutes for 134 lessons with three workers. Results land in
 * `.work/tidy/`, which git ignores.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

import { chromium } from 'playwright-core';

import { ROOT } from '../../lib/paths.js';

const BASE = process.env.BASE ?? 'http://localhost:4500/app/';
const OUT = path.join(ROOT, '.work', 'tidy');
const SHOTS = path.join(OUT, 'shots');
const WORKERS = Number(process.env.WORKERS ?? 3);
/** How long to wait for a lesson's files before measuring anyway. */
const PATIENCE = Number(process.env.PATIENCE ?? 25000);
const WANT_SHOTS = Boolean(process.env.SHOTS);

/** Lessons other people are working on: audited, but summed apart. */
const OTHERS = new Set(['evs-ukg-river-crossing', 'evs-ukg-dinosaur-park', 'evs-nur-school-visit']);

const CATEGORIES = ['floating', 'sunken', 'intersecting', 'zfight', 'scale', 'labels', 'clutter'];
/** Numbers for a person to judge, not faults. */
const NOTES = new Set(['scale', 'clutter']);

/** Things that are words: never "standing", never "solid", always a label. */
const TEXT_BUILDS = ['glyph', 'cuecard', 'wordcard', 'numbertile', 'sumsign', 'gridsign', 'letter3d'];
/** Marks, light and weather: not things, and not in anything's way. */
const MARK_BUILDS = [
  'countlit', 'gridlit', 'pairlit', 'partarrow', 'partring', 'boldline', 'steam', 'rainfall', 'ripple', 'sunglow',
  'drips', 'rainbowband', 'stormcloud', 'overcast', 'sundisc', 'sun', 'footprints', 'ribbonbelow', 'fieldsbelow',
  'boxcover', 'balloonstrings', 'pennant', 'campfire', 'rootgrow', 'shootgrow', 'soiltop', 'watertop', 'path',
  'planet', 'orrery', 'waterbody', 'wheatfield', 'umbrella',
  // the land's own: grass, far trees, air
  'treeline', 'grassfield', 'planted', 'croprows', 'cropplant', 'flagline', 'bunting', 'balloons', 'balloon',
  'cloud', 'snowfall', 'mist', 'bubbles', 'starfield', 'rainbow', 'eruption', 'drifts', 'reef', 'seawater',
  'cosysky', 'paintsky', 'shapesky', 'landbelow', 'ridgebelow', 'grovebelow', 'streetlamp', 'fan', 'portal',
  'livetoy', 'kanat', 'wickerlining', 'chart', 'mathsign',
  // water, light and air round the living things of the bird lake, the sea bed and the water cycle
  'waterround', 'wake', 'splash', 'nightfall', 'fireflies', 'grain', 'icebergs', 'snowfloor', 'caustics', 'sunrays', 'shoal',
  'bubbletrail', 'bubblering', 'starline', 'oldbough', 'cloudpast', 'dusttrail',
  'tremor', 'lavashow', 'feathers', 'fossil', 'roperail', 'reptileglass', 'reptileboards',
  'snowsettle',
];
/**
 * A thing other things are put ON or IN, perch on, live in, or are held by:
 * two of these touching is the point, not a fault. Tested against the model's
 * name and the object's id, once the words in `NOT_HOLDS` are taken out
 * ("mango" is not a man, "tomato" is not a mat).
 */
const HOLDS = [
  // carries, contains, supports
  'basket|bowl|plate|thali|tray|dish|cart|thela|table|desk|stall|shelf|rack|crate|box|pot|bag|sack|mat|rug|carpet|nest|cage|coop',
  'tub|bucket|glass|jar|vase|bed|cot|charpai|chair|bench|stool|stand|counter|boat|pan|cup|tokri|sandpit|almirah|stove|basin|sink',
  'trough|tank|hook|rope|string|swing|slide|seesaw|plinth|pedestal|podium|platform|wagon|trolley|truck|tractor|trailer|hanger',
  'easel|frame|board|saddle|plough|yoke|umbrella|tent',
  // a home
  'house|home|hut|barn|shed|kennel|stable|hive|burrow|den|hole|web|pond|lake|river|sea|water',
  // a perch, or what a thing grows in
  'tree|branch|bush|grass|flower|plant|leaf|log|rock|stone|hay|straw|soil|mud',
  // somebody who holds things
  'person|farmer|man|woman|boy|girl|child|doctor|nurse|teacher|driver|rider|vendor|seller|helper|postman|police|fighter|tailor',
  'cook|barber|carpenter|potter|weaver|cobbler|washer|raju|kid|baby|mother|father|grand',
].join('|');
const NOT_HOLDS = 'mango|tomato|potato|panda|seal|rocket|coconut|human|cookie|whole|garden|golden|matra|seat|rockinghorse|pangolin|german';

/** A land where being in the water is the lesson. */
const WET_STAGES = ['sea', 'seabed', 'water', 'river', 'pondside', 'lakeroad', 'lakejetty', 'washroom', 'birdlake', 'birdtree'];

/** Words in a lesson's id that say it is ABOUT size: two sizes of one thing is then the lesson. */
const ABOUT_SIZE = new Set(['big', 'small', 'tall', 'short', 'long', 'size', 'sizes', 'thick', 'thin', 'wide', 'narrow', 'near', 'far', 'heavy', 'light', 'more', 'less', 'same', 'different', 'opposites', 'compare', 'half', 'whole', 'full', 'empty', 'one', 'many']);

const getJson = async (file) => {
  const response = await fetch(new URL(file, BASE));
  if (!response.ok) throw new Error(`${file}: ${response.status}`);
  return response.json();
};

const index = (await getJson('lessons/index.json')).lessons;
const library = await getJson('assets/library.json');
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(index).sort();
await fs.mkdir(SHOTS, { recursive: true });

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'],
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function quiet(pending, max = PATIENCE) {
  const start = Date.now();
  let calm = Date.now();
  while (Date.now() - start < max) {
    if (pending.size) calm = Date.now();
    if (Date.now() - calm > 1000) return true;
    await sleep(150);
  }
  return false;
}

/**
 * Everything below runs IN THE PAGE. It is handed over as text, so it can use
 * nothing from this file but what `cfg` carries.
 */
function install(cfg) {
  const T = window.THREE;
  const sceneEl = document.querySelector('a-scene');
  const stage = document.querySelector('#stage');
  const groundEl = document.querySelector('#ground');

  const TEXT = new Set(cfg.textBuilds);
  const MARK = new Set(cfg.markBuilds);
  const HOLDS = new RegExp(cfg.holds, 'i');
  const NOT_HOLDS = new RegExp(cfg.notHolds, 'gi');
  const EYE = new T.Vector3(0, 1.2, 0); // the child never moves; the land does

  /** With DEBUG=1: what was looked at and let go, for whoever is tuning this. */
  const notes = [];
  const note = (text) => { if (cfg.debug && notes.length < 400) notes.push(text); };

  const v = new T.Vector3();
  const m4 = new T.Matrix4();
  const cm = (metres) => Math.round(metres * 1000) / 10;
  const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

  // ── what is there ─────────────────────────────────────────────────────────

  const materials = (mesh) => [].concat(mesh.material).filter(Boolean);
  const unseen = (mesh) => materials(mesh).every((m) => m.visible === false || (m.transparent && m.opacity === 0));
  /** Solid to the eye and to the depth buffer: not glass, not a leaf card, not a decal. */
  const opaque = (mesh) => materials(mesh).some((m) => m.visible !== false && !m.transparent && !(m.alphaTest > 0) && m.depthWrite !== false);
  const matKey = (matrix) => { let s = ''; for (const e of matrix.elements) s += `${Math.round(e * 1e4)},`; return s; };

  /** The marks hung on a thing after it was made: never part of it. */
  const marksOf = (el) => [
    el.components?.['contact-shadow']?.patch,
    el.components?.highlight?.ring?.object3D,
    el.components?.['tap-target']?.box?.object3D,
  ].filter(Boolean);

  function meshesOf(el) {
    const marks = marksOf(el);
    const out = [];
    const walk = (object) => {
      if (!object.visible || marks.includes(object)) return;
      if (object.el && object.el !== el && object.el.classList?.contains('name-label')) return;
      if ((object.isMesh || object.isInstancedMesh) && object.geometry && !unseen(object)) out.push(object);
      for (const child of object.children) walk(child);
    };
    walk(el.object3D);
    return out;
  }

  const shown = (object) => { for (let at = object; at; at = at.parent) if (!at.visible) return false; return true; };

  /**
   * One mesh, measured: its box in the world, a sample of its points, the
   * lowest of them, and (asked for separately) its triangles.
   *
   * A skinned mesh is asked where its vertices ARE (`getVertexPosition`), not
   * where the file put them. A still mesh is measured once and remembered.
   */
  const still = new Map();
  let thisStep = new Map();

  function measured(mesh) {
    const moving = Boolean(mesh.isSkinnedMesh || mesh.morphTargetInfluences?.length);
    const key = moving ? null : matKey(mesh.matrixWorld) + (mesh.isInstancedMesh ? mesh.count : '');
    const kept = moving ? thisStep.get(mesh.uuid) : still.get(mesh.uuid);
    if (kept && kept.key === key) return kept;

    const geometry = mesh.geometry;
    const position = geometry.getAttribute('position');
    const out = { key, mesh, moving, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], points: null, low: [], world: null, tris: undefined };
    if (!position) return out;
    const grow = (x, y, z) => {
      if (x < out.min[0]) out.min[0] = x; if (x > out.max[0]) out.max[0] = x;
      if (y < out.min[1]) out.min[1] = y; if (y > out.max[1]) out.max[1] = y;
      if (z < out.min[2]) out.min[2] = z; if (z > out.max[2]) out.max[2] = z;
    };

    if (mesh.isInstancedMesh) {
      // Many copies of one thing: the box of each, not every vertex of each.
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      const box = geometry.boundingBox;
      for (let i = 0; i < mesh.count; i += 1) {
        mesh.getMatrixAt(i, m4);
        m4.premultiply(mesh.matrixWorld);
        for (let c = 0; c < 8; c += 1) {
          v.set(c & 1 ? box.max.x : box.min.x, c & 2 ? box.max.y : box.min.y, c & 4 ? box.max.z : box.min.z).applyMatrix4(m4);
          grow(v.x, v.y, v.z);
        }
      }
      out.instanced = true;
    } else {
      const count = position.count;
      const flat = position.itemSize < 3; // drawn text is laid out in two dimensions
      const stride = moving ? Math.max(1, Math.ceil(count / 4000)) : 1;
      const world = new Float32Array(Math.ceil(count / stride) * 3);
      let n = 0;
      for (let i = 0; i < count; i += stride) {
        if (moving) mesh.getVertexPosition(i, v);
        else v.set(position.getX(i), position.getY(i), flat ? 0 : position.getZ(i));
        v.applyMatrix4(mesh.matrixWorld);
        if (!Number.isFinite(v.x + v.y + v.z)) continue;
        world[n] = v.x; world[n + 1] = v.y; world[n + 2] = v.z; n += 3;
        grow(v.x, v.y, v.z);
      }
      out.world = moving ? null : world;   // every vertex, for the triangles
      out.every = stride === 1;
      // A sample of a few hundred, for "is this point of it inside that".
      const step = Math.max(1, Math.floor(n / 3 / 400));
      const points = [];
      for (let i = 0; i < n; i += 3 * step) points.push(world[i], world[i + 1], world[i + 2]);
      out.points = points;
      // Heights, for "how much of it is under this level".
      const ys = [];
      const ystep = Math.max(1, Math.floor(n / 3 / 1500));
      for (let i = 0; i < n; i += 3 * ystep) ys.push(world[i + 1]);
      out.ys = ys;
      // The underside: what is within five centimetres of the lowest point, lowest first.
      let lowest = 0;
      for (let i = 0; i < n; i += 3) if (world[i + 1] < world[lowest + 1]) lowest = i;
      if (n) out.low.push(world[lowest], world[lowest + 1], world[lowest + 2]);
      let band = 0;
      for (let i = 0; i < n; i += 3) if (world[i + 1] < out.min[1] + 0.05) band += 1;
      const thin = Math.max(1, Math.floor(band / 1500));
      for (let i = 0, k = 0; i < n; i += 3) {
        if (world[i + 1] >= out.min[1] + 0.05) continue;
        if (k++ % thin === 0) out.low.push(world[i], world[i + 1], world[i + 2]);
      }
    }

    (moving ? thisStep : still).set(mesh.uuid, out);
    return out;
  }

  /** The triangles of a mesh, in the world. Built only when something asks. */
  const MAX_TRIS = 120000;
  function trianglesOf(mesh) {
    const info = measured(mesh);
    if (info.tris !== undefined) return info.tris;
    info.tris = null;
    if (info.instanced || mesh.isPoints || mesh.isLine) return null;
    const geometry = mesh.geometry;
    const position = geometry.getAttribute('position');
    if (!position) return null;
    const indexAttr = geometry.index;
    const count = Math.floor((indexAttr ? indexAttr.count : position.count) / 3);
    if (!count || count > MAX_TRIS) return null;

    let world = info.world;
    if (!world || !info.every) {
      world = new Float32Array(position.count * 3);
      const flat = position.itemSize < 3;
      for (let i = 0; i < position.count; i += 1) {
        if (info.moving) mesh.getVertexPosition(i, v);
        else v.set(position.getX(i), position.getY(i), flat ? 0 : position.getZ(i));
        v.applyMatrix4(mesh.matrixWorld);
        world[i * 3] = v.x; world[i * 3 + 1] = v.y; world[i * 3 + 2] = v.z;
      }
    }
    const tri = new Float32Array(count * 9);
    for (let t = 0; t < count * 3; t += 1) {
      const from = (indexAttr ? indexAttr.getX(t) : t) * 3;
      tri[t * 3] = world[from]; tri[t * 3 + 1] = world[from + 1]; tri[t * 3 + 2] = world[from + 2];
    }
    info.tris = { tri, count, min: info.min, max: info.max };
    return info.tris;
  }

  /** Every place a ray meets a mesh's triangles: `hit(distance, triangle, facing)`. Both faces count. */
  function castAt(tris, ox, oy, oz, dx, dy, dz, far, hit) {
    // Miss the box, miss the mesh.
    let t0 = 0, t1 = far;
    const o = [ox, oy, oz], d = [dx, dy, dz];
    for (let a = 0; a < 3; a += 1) {
      if (Math.abs(d[a]) < 1e-9) { if (o[a] < tris.min[a] - 1e-4 || o[a] > tris.max[a] + 1e-4) return; continue; }
      let n = (tris.min[a] - 1e-4 - o[a]) / d[a], f = (tris.max[a] + 1e-4 - o[a]) / d[a];
      if (n > f) [n, f] = [f, n];
      if (n > t0) t0 = n; if (f < t1) t1 = f;
      if (t0 > t1) return;
    }
    const { tri, count } = tris;
    for (let i = 0; i < count; i += 1) {
      const p = i * 9;
      const e1x = tri[p + 3] - tri[p], e1y = tri[p + 4] - tri[p + 1], e1z = tri[p + 5] - tri[p + 2];
      const e2x = tri[p + 6] - tri[p], e2y = tri[p + 7] - tri[p + 1], e2z = tri[p + 8] - tri[p + 2];
      const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x;
      const det = e1x * px + e1y * py + e1z * pz;
      if (det > -1e-12 && det < 1e-12) continue;
      const inv = 1 / det;
      const sx = ox - tri[p], sy = oy - tri[p + 1], sz = oz - tri[p + 2];
      const u = (sx * px + sy * py + sz * pz) * inv;
      if (u < 0 || u > 1) continue;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
      const w = (dx * qx + dy * qy + dz * qz) * inv;
      if (w < 0 || u + w > 1) continue;
      const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
      if (t > 1e-6 && t < far) hit(t, i, det > 0 ? 1 : -1);
    }
  }

  /** Is this point inside the solid these meshes enclose? Crossings counted two ways; both must say yes. */
  function inside(solid, x, y, z) {
    let up = 0, across = 0;
    for (const tris of solid) castAt(tris, x, y, z, 0.0131, 0.9998, 0.0077, 1e4, () => { up += 1; });
    if (up % 2 === 0) return false;
    for (const tris of solid) castAt(tris, x, y, z, 0.9998, 0.0093, 0.0171, 1e4, () => { across += 1; });
    return across % 2 === 1;
  }

  /** Everything on the stage this step, measured. */
  function census() {
    const things = [];
    const props = [...stage.children].filter((el) => el.classList.contains('prop') && !el.classList.contains('name-label'));

    for (const el of stage.children) {
      if (!el.object3D || el.classList.contains('name-label')) continue;

      const isProp = el.classList.contains('prop');
      const at = isProp ? props.indexOf(el) : -1;
      const model = (el.getAttribute('gltf-model') || '').match(/models\/(.+)\.glb/)?.[1] ?? null;
      let meta = isProp ? cfg.props[at] : cfg.objects[el.id];
      // The kit's props come first and in the kit's order; anything else with
      // the class (a line drawn between a pair) is not one of them.
      if (isProp && meta && !(meta.model ? meta.model === model : el.hasAttribute(meta.build))) meta = null;
      meta ??= {};
      const build = meta.build ?? null;
      const name = model ?? build ?? 'thing';
      const id = isProp ? `prop[${at}] ${name} @ ${String(meta.position ?? '?')}` : `${el.id} (${name})`;

      const visible = shown(el.object3D) && Math.abs(el.object3D.scale.x) > 1e-3;
      const thing = { el, id, short: isProp ? `prop:${name}` : el.id, isProp, model, build, name, meta, visible, meshes: [], min: null, max: null };
      things.push(thing);
      if (!visible) continue;

      thing.meshes = meshesOf(el);
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (const mesh of thing.meshes) {
        const info = measured(mesh);
        for (let a = 0; a < 3; a += 1) { if (info.min[a] < min[a]) min[a] = info.min[a]; if (info.max[a] > max[a]) max[a] = info.max[a]; }
        if (info.moving) thing.moving = true;
      }
      if (min[0] <= max[0]) { thing.min = min; thing.max = max; }

      const arrive = el.components?.arrive;
      thing.arriving = Boolean(arrive?.arriving?.());
      thing.leaps = Boolean(arrive?.again);
      thing.text = TEXT.has(build) || el.hasAttribute('glyph') || el.hasAttribute('letter3d');
      thing.mark = MARK.has(build);
      thing.walks = el.hasAttribute('wander') || el.hasAttribute('orbit') || el.hasAttribute('aboard');
      thing.solid = Boolean(thing.min) && !thing.text && !thing.mark;
    }
    return things;
  }

  // ── floating and sunken ───────────────────────────────────────────────────

  /**
   * The surfaces a thing could be standing on: every face on the stage, and
   * the ground. `solid` ones can also bury a thing; a hay bale drawn with
   * cut-out straw holds up the bale on top of it but buries nothing.
   */
  function surfaces(things) {
    const list = [];
    if (groundEl?.object3D?.visible && groundEl.getObject3D('mesh')) {
      const mesh = groundEl.getObject3D('mesh');
      list.push({ owner: null, label: 'the ground', info: measured(mesh), mesh, solid: true });
    }
    for (const thing of things) {
      if (!thing.visible || thing.text) continue;
      for (const mesh of thing.meshes) {
        const info = measured(mesh);
        // An animal, or a batch of many copies, is not measured face by face:
        // its box stands in for it, and it holds up whatever is on top of it.
        if (info.instanced || info.moving) { list.push({ owner: thing, label: thing.id, info, mesh, box: true }); continue; }
        list.push({ owner: thing, label: thing.id, info, mesh, solid: opaque(mesh) });
      }
    }
    return list;
  }

  /** A few points of a thing's underside, spread out: its feet. Each is [x, y, z]; the lowest comes first. */
  function feetOf(thing) {
    const low = [];
    const bottom = thing.min[1];
    for (const mesh of thing.meshes) {
      const info = measured(mesh);
      for (let i = 0; i < info.low.length; i += 3) if (info.low[i + 1] < bottom + 0.05) low.push([info.low[i], info.low[i + 1], info.low[i + 2]]);
    }
    if (!low.length) return [];
    low.sort((a, b) => a[1] - b[1]);
    // Furthest-point picking: the lowest, then whichever is furthest from those taken.
    const feet = [low[0]];
    while (feet.length < 9 && feet.length < low.length) {
      let best = null, far = 0;
      for (const p of low) {
        let near = Infinity;
        for (const f of feet) near = Math.min(near, (p[0] - f[0]) ** 2 + (p[2] - f[2]) ** 2);
        if (near > far) { far = near; best = p; }
      }
      if (!best || far < 1e-4) break;
      feet.push(best);
    }
    return feet;
  }

  function standing(things, found) {
    const floors = surfaces(things);
    const wet = things.filter((t) => t.visible && t.min && /water|sea|pond|river|lake|tub|tank|ripple|shore/i.test(`${t.build ?? ''} ${t.model ?? ''}`));

    for (const thing of things) {
      if (!thing.visible || !thing.min || thing.text || thing.mark) continue;
      if (!thing.el.hasAttribute('contact-shadow')) continue;          // it stands on nothing, and says so
      if (thing.arriving || thing.leaps || thing.el.hasAttribute('orbit') || thing.el.hasAttribute('aboard') || thing.el.hasAttribute('turn')) continue;
      if (/^(fly|float|sink|launch|leap)$/.test(thing.meta.arrive ?? '')) continue;
      if (thing.meshes.every((mesh) => measured(mesh).instanced)) continue;

      const bottom = thing.min[1];
      const height = thing.max[1] - bottom;
      if (height < 0.005) continue;                                   // a flat thing lying on the floor
      const feet = feetOf(thing);
      if (!feet.length) continue;

      // In or over water: a duck sits in the pond, and that is not "sunken".
      const cx = (thing.min[0] + thing.max[0]) / 2, cz = (thing.min[2] + thing.max[2]) / 2;
      if (cfg.wet || wet.some((w) => w !== thing && cx > w.min[0] && cx < w.max[0] && cz > w.min[2] && cz < w.max[2])) continue;

      const reach = Math.min(Math.max(height * 0.5, 0.06), 1.2);
      let gap = Infinity, under = null, buried = 0, deepest = Infinity, into = null, asked = 0;
      for (const [x, foot, z] of feet) {
        let below = -Infinity, belowBy = null, above = -Infinity, aboveBy = null;
        const top = foot + reach;
        for (const floor of floors) {
          if (floor.owner === thing) continue;
          const { min, max } = floor.info;
          if (x < min[0] || x > max[0] || z < min[2] || z > max[2] || min[1] > top) continue;
          if (floor.box) { if (foot > min[1] - 0.02 && foot < max[1] + 0.1) { below = Math.max(below, foot); belowBy = floor; } continue; }
          const tris = trianglesOf(floor.mesh);
          if (!tris) continue;
          castAt(tris, x, top, z, 0, -1, 0, top + 60, (t, _i, facing) => {
            if (facing < 0) return;                                   // the underside of something
            const y = top - t;
            if (y <= foot + 0.005) { if (y > below) { below = y; belowBy = floor; } }
            else if (floor.solid && y > above) { above = y; aboveBy = floor; }
          });
        }
        asked += 1;
        // Buried: a surface passes over this foot. How deep is told from the thing's lowest point.
        if (above > -Infinity) { buried += 1; if (above - bottom < deepest) { deepest = above - bottom; into = aboveBy; } }
        if (below > -Infinity && foot - below < gap) { gap = foot - below; under = belowBy; }
      }

      const who = thing.id;
      const loose = thing.moving ? 0.035 : 0.02;                      // a hoof mid-stride is not a floating cow

      if (buried / asked >= 0.6) {
        // How much of it is under that surface?
        const level = bottom + deepest;
        let all = 0, down = 0;
        for (const mesh of thing.meshes) for (const y of measured(mesh).ys ?? []) { all += 1; if (y < level - 0.005) down += 1; }
        const share = all ? down / all : 0;
        const enough = thing.isProp ? deepest > 0.1 && share > 0.15 : deepest > 0.03 && share > 0.05;
        if (enough) {
          found.sunken.push({
            key: who, who, depth_cm: cm(deepest), buried_pct: Math.round(share * 100), height_cm: cm(height),
            into: into?.label ?? '?', score: deepest, ...(thing.moving ? { animated: true } : {}),
          });
        }
        continue;
      }
      if (buried || gap === Infinity || gap <= loose) continue;
      found.floating.push({ key: who, who, gap_cm: cm(gap), bottom_y: round(bottom, 3), over: under?.label ?? '?', height_cm: cm(height), score: gap, ...(thing.moving ? { animated: true } : {}) });
    }
  }

  // ── standing in each other ────────────────────────────────────────────────

  const pairKept = new Map();

  function crossing(things, found) {
    const solid = things.filter((t) => t.visible && t.solid && !t.arriving && !t.leaps && !t.walks && !t.meshes.every((mesh) => measured(mesh).instanced));
    const objects = solid.filter((t) => !t.isProp);
    const volume = (t) => Math.max(1e-9, (t.max[0] - t.min[0]) * (t.max[1] - t.min[1]) * (t.max[2] - t.min[2]));
    const holds = (t) => HOLDS.test(`${t.name} ${t.isProp ? '' : t.el.id}`.replace(NOT_HOLDS, ''));
    // A floor is the business of `sunken`, not of this.
    const floorLike = (t) => t.max[1] - t.min[1] < 0.3 && (t.max[0] - t.min[0]) * (t.max[2] - t.min[2]) > 1;
    const solidOf = (t) => t.meshes.filter((mesh) => opaque(mesh) || measured(mesh).moving).map(trianglesOf).filter(Boolean);

    /** What share of `a`'s points lie inside `b`. */
    const share = (a, b) => {
      const mesh = solidOf(b);
      if (!mesh.length) return null;
      let all = 0, within = 0;
      for (const part of a.meshes) {
        const points = measured(part).points ?? [];
        const skip = 3 * Math.max(1, Math.ceil(points.length / 3 / (b.isProp ? 70 : 140)));
        for (let i = 0; i < points.length; i += skip) {
          all += 1;
          const x = points[i], y = points[i + 1], z = points[i + 2];
          if (x < b.min[0] || x > b.max[0] || y < b.min[1] || y > b.max[1] || z < b.min[2] || z > b.max[2]) continue;
          if (inside(mesh, x, y, z)) within += 1;
        }
      }
      return all ? { share: within / all, points: within } : null;
    };

    for (const a of objects) {
      for (const b of solid) {
        if (a === b || (!b.isProp && b.el.id <= a.el.id)) continue;  // each pair once
        let overlap = 1;
        for (let k = 0; k < 3; k += 1) overlap *= Math.max(0, Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]));
        if (overlap <= 0) continue;
        if (holds(a) || holds(b) || floorLike(a) || floorLike(b)) continue;
        const boxes = overlap / Math.min(volume(a), volume(b));
        if (boxes < 0.04) continue;

        const still = !a.moving && !b.moving;
        const key = `${a.id} × ${b.id}`;
        const stamp = still ? a.meshes.concat(b.meshes).map((mesh) => measured(mesh).key).join('|') : null;
        let verdict = stamp ? pairKept.get(key) : null;
        if (!verdict || verdict.stamp !== stamp) {
          const ab = share(a, b), ba = share(b, a);
          const worst = Math.max(ab?.share ?? 0, ba?.share ?? 0);
          const points = Math.max(ab?.points ?? 0, ba?.points ?? 0);
          verdict = { stamp, worst, points, counted: Boolean(ab || ba) };
          if (stamp) pairKept.set(key, verdict);
        }
        if (verdict.counted ? verdict.worst >= 0.12 && verdict.points >= 6 : boxes >= 0.45) {
          found.intersecting.push({
            key, a: a.id, b: b.id, inside_pct: Math.round(verdict.worst * 100), boxes_pct: Math.round(boxes * 100),
            how: verdict.counted ? 'points of one inside the other' : 'boxes only', score: verdict.counted ? verdict.worst : boxes * 0.5,
          });
        }
      }
    }
  }

  // ── faces that flicker ────────────────────────────────────────────────────

  /**
   * The large flat faces of a mesh: level ones and upright ones.
   *
   * Triangles are sorted by which way they face and how far along that
   * direction they lie, to the millimetre; a pile of more than a fifth of a
   * square metre is a face.
   */
  function facesOf(mesh) {
    const info = measured(mesh);
    if (info.faces !== undefined) return info.faces;
    info.faces = [];
    const tris = trianglesOf(mesh);
    if (!tris || tris.count > 60000) return info.faces;
    const piles = new Map();
    const { tri, count } = tris;
    for (let i = 0; i < count; i += 1) {
      const p = i * 9;
      const e1x = tri[p + 3] - tri[p], e1y = tri[p + 4] - tri[p + 1], e1z = tri[p + 5] - tri[p + 2];
      const e2x = tri[p + 6] - tri[p], e2y = tri[p + 7] - tri[p + 1], e2z = tri[p + 8] - tri[p + 2];
      let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
      const twice = Math.hypot(nx, ny, nz);
      if (twice < 0.0008) continue;                                   // under 4 cm²
      nx /= twice; ny /= twice; nz /= twice;
      let dir;
      if (Math.abs(ny) > 0.9995) dir = ny > 0 ? 'up' : 'down';
      else if (Math.abs(ny) < 0.02) dir = `side${Math.round((Math.atan2(nx, nz) * 180) / Math.PI / 2) * 2}`;
      else continue;                                                  // a slope
      const along = nx * tri[p] + ny * tri[p + 1] + nz * tri[p + 2];
      const key = `${dir}:${Math.round(along * 1000)}`;
      let pile = piles.get(key);
      if (!pile) piles.set(key, pile = { dir, n: [nx, ny, nz], along: 0, weight: 0, area: 0, list: [] });
      pile.area += twice / 2; pile.along += along * twice; pile.weight += twice;
      pile.list.push(i);
    }
    for (const pile of piles.values()) {
      if (pile.area < 0.2) continue;
      pile.along /= pile.weight;
      // Two directions that lie in the face, to measure across it.
      const [nx, ny, nz] = pile.n;
      const u = Math.abs(ny) > 0.9 ? [1, 0, 0] : [nz / Math.hypot(nx, nz), 0, -nx / Math.hypot(nx, nz)];
      const w = [ny * u[2] - nz * u[1], nz * u[0] - nx * u[2], nx * u[1] - ny * u[0]];
      const flat = new Float32Array(pile.list.length * 6);
      const box = [Infinity, Infinity, -Infinity, -Infinity];
      pile.list.forEach((t, j) => {
        for (let c = 0; c < 3; c += 1) {
          const x = tri[t * 9 + c * 3], y = tri[t * 9 + c * 3 + 1], z = tri[t * 9 + c * 3 + 2];
          const a = x * u[0] + y * u[1] + z * u[2], b = x * w[0] + y * w[1] + z * w[2];
          flat[j * 6 + c * 2] = a; flat[j * 6 + c * 2 + 1] = b;
          if (a < box[0]) box[0] = a; if (b < box[1]) box[1] = b; if (a > box[2]) box[2] = a; if (b > box[3]) box[3] = b;
        }
      });
      info.faces.push({ dir: pile.dir, n: pile.n, u, w, along: pile.along, area: pile.area, flat, box, mesh });
    }
    return info.faces;
  }

  const onFace = (face, a, b) => {
    const { flat } = face;
    for (let i = 0; i < flat.length; i += 6) {
      const x1 = flat[i], y1 = flat[i + 1], x2 = flat[i + 2], y2 = flat[i + 3], x3 = flat[i + 4], y3 = flat[i + 5];
      const d1 = (a - x2) * (y1 - y2) - (x1 - x2) * (b - y2);
      const d2 = (a - x3) * (y2 - y3) - (x2 - x3) * (b - y3);
      const d3 = (a - x1) * (y3 - y1) - (x3 - x1) * (b - y1);
      if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return true;
    }
    return false;
  };

  const flickerKept = new Map();

  function flicker(things, found) {
    const camera = sceneEl.camera;
    const gl = sceneEl.renderer.getContext();
    const bits = gl.getParameter(gl.DEPTH_BITS) || 24;
    const near = camera?.near ?? 0.005;
    /** The smallest gap the depth buffer can tell apart, this far off. */
    const needed = (distance, from = near) => (distance * distance) / (from * 2 ** bits);
    const farthest = cfg.fogFar ?? 150;

    const faces = [];
    const take = (owner, label, mesh) => {
      if (!opaque(mesh) || measured(mesh).moving || materials(mesh).some((m) => m.polygonOffset || m.depthTest === false)) return;
      const twoSided = materials(mesh).some((m) => m.side === T.DoubleSide);
      for (const face of facesOf(mesh)) faces.push({ ...face, owner, label, twoSided });
    };
    if (groundEl?.object3D?.visible && groundEl.getObject3D('mesh')) take(null, 'the ground', groundEl.getObject3D('mesh'));
    for (const thing of things) if (thing.visible && !thing.text) for (const mesh of thing.meshes) take(thing, thing.id, mesh);

    // The scene's faces do not change from step to step unless what is shown does.
    const stamp = faces.map((f) => `${f.mesh.uuid}${measured(f.mesh).key}`).join('|');
    if (flickerKept.get('stamp') === stamp) { for (const f of flickerKept.get('found')) found.zfight.push(f); return; }

    // What can stand between the child's eye and a spot on a face.
    const walls = [];
    if (groundEl?.object3D?.visible && groundEl.getObject3D('mesh')) walls.push(groundEl.getObject3D('mesh'));
    for (const thing of things) if (thing.visible && !thing.text) for (const mesh of thing.meshes) if (opaque(mesh) && !measured(mesh).moving && !measured(mesh).instanced) walls.push(mesh);
    const inSight = (x, y, z) => {
      const dx = x - EYE.x, dy = y - EYE.y, dz = z - EYE.z;
      const far = Math.hypot(dx, dy, dz);
      let blocked = false;
      for (const mesh of walls) {
        const tris = trianglesOf(mesh);
        if (!tris) continue;
        castAt(tris, EYE.x, EYE.y, EYE.z, dx / far, dy / far, dz / far, far - 0.001, () => { blocked = true; });
        if (blocked) return false;
      }
      return true;
    };

    const mine = [];
    const worstOf = new Map();
    for (let i = 0; i < faces.length; i += 1) {
      const a = faces[i];
      for (let j = i + 1; j < faces.length; j += 1) {
        const b = faces[j];
        if (a.mesh === b.mesh) continue;
        const facing = a.n[0] * b.n[0] + a.n[1] * b.n[1] + a.n[2] * b.n[2];
        // Back to back, only one of them is drawn — unless one is drawn from both sides.
        if (!(facing > 0.999 || (facing < -0.999 && (a.twoSided || b.twoSided)))) continue;
        if (Math.abs(a.along - (facing > 0 ? b.along : -b.along)) > 0.6) continue;
        // Where b lies, measured across a.
        const into = (p, q) => {
          // b's own two directions back to the world, then on to a's.
          const x = p * b.u[0] + q * b.w[0], y = p * b.u[1] + q * b.w[1], z = p * b.u[2] + q * b.w[2];
          return [x * a.u[0] + y * a.u[1] + z * a.u[2], x * a.w[0] + y * a.w[1] + z * a.w[2]];
        };
        const corners = [into(b.box[0], b.box[1]), into(b.box[2], b.box[1]), into(b.box[0], b.box[3]), into(b.box[2], b.box[3])];
        const bb = [Math.min(...corners.map((c) => c[0])), Math.min(...corners.map((c) => c[1])), Math.max(...corners.map((c) => c[0])), Math.max(...corners.map((c) => c[1]))];
        const lo = [Math.max(a.box[0], bb[0]), Math.max(a.box[1], bb[1])], hi = [Math.min(a.box[2], bb[2]), Math.min(a.box[3], bb[3])];
        if (hi[0] - lo[0] < 0.05 || hi[1] - lo[1] < 0.05) continue;

        // Look at a grid of spots in the shared rectangle: on both faces?
        const GRID = 9;
        let shared = 0, worst = null;
        const short = [];
        for (let gx = 0; gx < GRID; gx += 1) {
          for (let gy = 0; gy < GRID; gy += 1) {
            const p = lo[0] + ((gx + 0.5) / GRID) * (hi[0] - lo[0]), q = lo[1] + ((gy + 0.5) / GRID) * (hi[1] - lo[1]);
            if (!onFace(a, p, q)) continue;
            // The same spot, measured across b.
            const x = p * a.u[0] + q * a.w[0], y = p * a.u[1] + q * a.w[1], z = p * a.u[2] + q * a.w[2];
            if (!onFace(b, x * b.u[0] + y * b.u[1] + z * b.u[2], x * b.w[0] + y * b.w[1] + z * b.w[2])) continue;
            const wx = x + a.n[0] * a.along, wy = y + a.n[1] * a.along, wz = z + a.n[2] * a.along;
            // How far apart the two faces are just here (they need not be quite parallel).
            const gap = Math.abs(wx * b.n[0] + wy * b.n[1] + wz * b.n[2] - b.along);
            if (gap > 0.13) continue;
            // Seen at all? A face is drawn from its front; the underside of a
            // slab lying on the ground is never looked at.
            const front = (EYE.x - wx) * a.n[0] + (EYE.y - wy) * a.n[1] + (EYE.z - wz) * a.n[2];
            if (!((front > 0 || a.twoSided) && (front * facing > 0 || b.twoSided))) continue;
            shared += 1;
            const distance = Math.hypot(wx - EYE.x, wy - EYE.y, wz - EYE.z);
            if (distance > farthest) continue;
            if (gap >= needed(distance)) continue;
            // Where to look: a hair in front of both faces, on the child's side,
            // so that neither face hides the spot from itself.
            const lift = (gap + 0.006) * (front > 0 ? 1 : -1);
            short.push({ distance, gap, by: needed(distance) / Math.max(gap, 1e-5), at: [wx + a.n[0] * lift, wy + a.n[1] * lift, wz + a.n[2] * lift] });
          }
        }
        if (!short.length) continue;
        // Of the spots too close to tell apart, which can the child see? A
        // floor inside four walls flickers where nobody is looking. Looked at
        // for two dozen of them at most, spread evenly.
        const every = Math.max(1, Math.ceil(short.length / 24));
        let seen = 0, looked = 0;
        for (let k = 0; k < short.length; k += every) {
          looked += 1;
          const spot = short[k];
          if (!inSight(spot.at[0], spot.at[1], spot.at[2])) continue;
          seen += 1;
          if (!worst || spot.by > worst.by) worst = spot;
        }
        note(`flicker ${a.label} × ${b.label} (${a.dir}): ${short.length} spots too close, looked at ${looked}, child sees ${seen}`);
        if (!worst || seen < 2) continue;
        const area = (shared / (GRID * GRID)) * (hi[0] - lo[0]) * (hi[1] - lo[1]) * (short.length / shared) * (seen / looked);
        if (area < 0.1) continue;
        const { gap } = worst;

        const within = a.owner === b.owner;
        // Two faces of ONE model in one plane is how a modeller lays a sign on
        // a wall; nothing here can tell whether that one flickers. Let it go.
        if (within && gap < 0.0005) { note(`flicker let go, one model: ${a.label} (${a.dir})`); continue; }
        const key = `${a.label} × ${b.label}`;
        const finding = {
          key, a: a.label, b: b.label, faces: a.dir.startsWith('side') ? 'upright' : `level (${a.dir === 'up' ? 'top' : 'underside'}), y=${round(a.n[1] * a.along, 3)}`,
          gap_mm: round(gap * 1000, 1), at_m: round(worst.distance, 1), needs_mm: round(needed(worst.distance) * 1000, 1),
          flickers_m2: round(area, 2), within_one_thing: within,
          nearTenCm: gap < 0.0005 ? 'no: the faces are one plane' : gap >= needed(worst.distance, 0.1) ? 'cured' : `no: still needs ${round(needed(worst.distance, 0.1) * 1000, 1)} mm`,
          score: gap < 0.0005 ? 1000 + area : needed(worst.distance) / Math.max(gap, 1e-4),
        };
        const before = worstOf.get(key);
        if (!before || finding.score > before.score) worstOf.set(key, finding);
      }
    }
    for (const finding of worstOf.values()) mine.push(finding);
    flickerKept.set('stamp', stamp); flickerKept.set('found', mine);
    for (const f of mine) found.zfight.push(f);
  }

  // ── sizes ─────────────────────────────────────────────────────────────────

  function sizes(things, found) {
    const models = things.filter((t) => t.visible && !t.isProp && t.model && t.min && !t.arriving);
    const grown = (t) => Math.abs(t.el.object3D.getWorldScale(v).y);

    // One model, two sizes, side by side. (A lesson ABOUT size does this on purpose.)
    if (!cfg.aboutSize) {
      const byModel = new Map();
      for (const t of models) byModel.set(t.model, (byModel.get(t.model) ?? []).concat(t));
      for (const [model, group] of byModel) {
        if (group.length < 2) continue;
        const scales = group.map(grown);
        const big = Math.max(...scales), small = Math.min(...scales);
        if (big / small > 3) {
          found.scale.push({
            key: `same model ${model}`, what: 'one model at two sizes', model, times: round(big / small, 1),
            smallest: `${group[scales.indexOf(small)].el.id} ×${round(small, 2)}`, biggest: `${group[scales.indexOf(big)].el.id} ×${round(big, 2)}`, score: big / small,
          });
        }
      }
    }

    // Neighbours shown at very different magnifications of life: a mango the
    // size of the goat beside it.
    for (let i = 0; i < models.length; i += 1) {
      for (let j = i + 1; j < models.length; j += 1) {
        const a = models[i], b = models[j];
        if (a.model === b.model) continue;
        const apart = Math.hypot((a.min[0] + a.max[0] - b.min[0] - b.max[0]) / 2, (a.min[2] + a.max[2] - b.min[2] - b.max[2]) / 2);
        const reach = Math.max(a.max[0] - a.min[0], b.max[0] - b.min[0], 1) * 1.2;
        if (apart > reach) continue;
        const ga = grown(a), gb = grown(b);
        const times = Math.max(ga, gb) / Math.min(ga, gb);
        if (times < 6) continue;
        const tall = (t) => `${t.el.id} (${t.model}, life ${cfg.heights[t.model] ?? '?'} m, shown ${round(t.max[1] - t.min[1], 2)} m, ×${round(grown(t), 2)})`;
        found.scale.push({ key: `neighbours ${[a.el.id, b.el.id].sort().join(' / ')}`, what: 'neighbours at different magnifications', a: tall(a), b: tall(b), times: round(times, 1), score: times });
      }
    }
  }

  // ── words ─────────────────────────────────────────────────────────────────

  function words(things, found, step) {
    const camera = sceneEl.camera;
    if (!camera) return;
    camera.updateMatrixWorld(true);
    const width = sceneEl.canvas.clientWidth, height = sceneEl.canvas.clientHeight;
    const eye = camera.getWorldPosition(new T.Vector3());

    /** Where a set of meshes falls on the teacher's screen. */
    const onScreen = (meshes) => {
      const rect = [Infinity, Infinity, -Infinity, -Infinity];
      let behind = 0, all = 0, cx = 0, cy = 0, cz = 0;
      for (const mesh of meshes) {
        const info = measured(mesh);
        const points = info.points ?? [];
        const corners = points.length ? null : [info.min, info.max];
        const each = (x, y, z) => {
          all += 1; cx += x; cy += y; cz += z;
          v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
          if (v.z > -camera.near) { behind += 1; return; }
          v.applyMatrix4(camera.projectionMatrix);
          const px = (v.x * 0.5 + 0.5) * width, py = (-v.y * 0.5 + 0.5) * height;
          if (px < rect[0]) rect[0] = px; if (py < rect[1]) rect[1] = py; if (px > rect[2]) rect[2] = px; if (py > rect[3]) rect[3] = py;
        };
        if (corners) { if (info.min[0] <= info.max[0]) for (let c = 0; c < 8; c += 1) each(corners[c & 1][0], corners[(c >> 1) & 1][1], corners[(c >> 2) & 1][2]); }
        else for (let i = 0; i < points.length; i += 3) each(points[i], points[i + 1], points[i + 2]);
      }
      if (!all || behind > 0 || rect[0] > rect[2]) return null;
      const area = Math.max(0, rect[2] - rect[0]) * Math.max(0, rect[3] - rect[1]);
      const seen = Math.max(0, Math.min(rect[2], width) - Math.max(rect[0], 0)) * Math.max(0, Math.min(rect[3], height) - Math.max(rect[1], 0));
      const centre = [cx / all, cy / all, cz / all];
      return { rect, area, seen: area ? seen / area : 0, centre, away: Math.hypot(centre[0] - eye.x, centre[1] - eye.y, centre[2] - eye.z) };
    };

    const labels = [];
    // The name over the thing being pointed at: its lines are one label.
    const cards = [...stage.querySelectorAll(':scope > .name-label')].filter((card) => shown(card.object3D));
    const blocks = new Map();
    for (const card of cards) {
      const p = card.object3D.position;
      const key = `${Math.round(p.x * 50)},${Math.round(p.z * 50)}`;
      blocks.set(key, (blocks.get(key) ?? []).concat(card));
    }
    const named = [...stage.children].find((el) => el.hasAttribute?.('highlight') && el.dataset.name && !el.classList.contains('prop'));
    // The words and their card, not the glow hung behind a big letter.
    const ink = (meshes) => { const solid = meshes.filter((mesh) => opaque(mesh) || mesh.geometry?.getAttribute('position')?.itemSize < 3); return solid.length ? solid : meshes; };
    for (const group of blocks.values()) {
      const meshes = group.flatMap((card) => meshesOf(card));
      const says = group.map((card) => card.getAttribute('glyph')?.char).filter(Boolean).reverse().join(' / ');
      labels.push({ id: `name "${says}"`, meshes, name: true, of: blocks.size === 1 ? named : null });
    }
    for (const thing of things) {
      if (!thing.visible || !thing.text || !thing.min || thing.arriving) continue;
      const says = thing.meta.says ?? '';
      labels.push({ id: `${thing.id}${says ? ` "${says}"` : ''}`, meshes: ink(thing.meshes), thing });
    }
    for (const label of labels) label.screen = onScreen(label.meshes);
    const live = labels.filter((l) => l.screen && l.screen.area > 4);

    // 1. Cut by the edge of the screen — asked only of the name of the thing being taught.
    for (const label of live) {
      if (!label.name) continue;
      if (label.screen.seen > 0.05 && label.screen.seen < 0.6) {
        found.labels.push({ key: `cut off: ${label.id}`, what: 'the name runs off the screen', label: label.id, on_screen_pct: Math.round(label.screen.seen * 100), score: 1 - label.screen.seen });
      }
    }

    // 2. One across another. Boxes first; then, where the boxes cross, the
    //    outlines themselves: lines of sight through the smaller one, and how
    //    many of those that meet it also meet the other.
    const inView = live.filter((l) => l.screen.seen > 0.3);
    const outline = (label) => { label.tris ??= label.meshes.map(trianglesOf).filter(Boolean); return label.tris; };
    const meets = (label, dx, dy, dz) => { let met = false; for (const tris of outline(label)) { if (met) break; castAt(tris, eye.x, eye.y, eye.z, dx, dy, dz, 1e4, () => { met = true; }); } return met; };
    for (let i = 0; i < inView.length; i += 1) {
      for (let j = i + 1; j < inView.length; j += 1) {
        const a = inView[i].screen, b = inView[j].screen;
        const w = Math.min(a.rect[2], b.rect[2]) - Math.max(a.rect[0], b.rect[0]);
        const h = Math.min(a.rect[3], b.rect[3]) - Math.max(a.rect[1], b.rect[1]);
        if (w <= 0 || h <= 0 || (w * h) / Math.min(a.area, b.area) <= 0.15) continue;
        const [small, other] = a.area <= b.area ? [inView[i], inView[j]] : [inView[j], inView[i]];
        const r = small.screen.rect;
        let on = 0, both = 0;
        const N = 12;
        for (let gx = 0; gx < N; gx += 1) {
          for (let gy = 0; gy < N; gy += 1) {
            const px = r[0] + ((gx + 0.5) / N) * (r[2] - r[0]), py = r[1] + ((gy + 0.5) / N) * (r[3] - r[1]);
            v.set((px / width) * 2 - 1, 1 - (py / height) * 2, 0.5).unproject(camera).sub(eye).normalize();
            const dx = v.x, dy = v.y, dz = v.z;
            if (!meets(small, dx, dy, dz)) continue;
            on += 1;
            if (meets(other, dx, dy, dz)) both += 1;
          }
        }
        const over = on ? both / on : 0;
        note(`labels ${small.id} × ${other.id}: boxes cross ${Math.round(((w * h) / Math.min(a.area, b.area)) * 100)}%, outlines ${Math.round(over * 100)}% (${both} of ${on} lines)`);
        // Letters of one word stand shoulder to shoulder; only a real pile-up counts.
        const letters = small.thing?.build === 'letter3d' && other.thing?.build === 'letter3d';
        if (over <= (letters ? 0.3 : 0.15)) continue;
        const pair = [inView[i].id, inView[j].id].sort();
        found.labels.push({ key: `overlap: ${pair.join(' × ')}`, what: 'two labels across each other', a: pair[0], b: pair[1], overlap_pct: Math.round(over * 100), score: over });
      }
    }

    // 3. A label behind a thing, or a thing behind a label: by looking along
    //    five lines from the teacher's eye and seeing what each meets first.
    const blockers = things.filter((t) => t.visible && t.solid && !t.arriving).map((t) => ({
      t,
      get tris() {
        this.kept ??= t.meshes.filter((mesh) => opaque(mesh) || measured(mesh).moving).map(trianglesOf).filter(Boolean);
        return this.kept;
      },
    }));
    /** Could a line from the eye towards (dx dy dz), `far` long, pass through this box? */
    const mayMeet = (min, max, dx, dy, dz, far) => {
      let t0 = 0, t1 = far;
      const o = [eye.x, eye.y, eye.z], d = [dx, dy, dz];
      for (let a = 0; a < 3; a += 1) {
        if (Math.abs(d[a]) < 1e-9) { if (o[a] < min[a] || o[a] > max[a]) return false; continue; }
        let n = (min[a] - o[a]) / d[a], f = (max[a] - o[a]) / d[a];
        if (n > f) [n, f] = [f, n];
        if (n > t0) t0 = n; if (f < t1) t1 = f;
        if (t0 > t1) return false;
      }
      return true;
    };
    const five = (min, max) => {
      const c = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
      const out = [c];
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) out.push([c[0] + sx * (max[0] - min[0]) * 0.25, c[1] + sy * (max[1] - min[1]) * 0.25, c[2] + sx * (max[2] - min[2]) * 0.25]);
      return out;
    };
    const boxOf = (meshes) => {
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (const mesh of meshes) { const info = measured(mesh); for (let a = 0; a < 3; a += 1) { if (info.min[a] < min[a]) min[a] = info.min[a]; if (info.max[a] > max[a]) max[a] = info.max[a]; } }
      return { min, max };
    };
    for (const label of inView) {
      const box = boxOf(label.meshes);
      const hits = new Map();
      for (const [x, y, z] of five(box.min, box.max)) {
        const dx = x - eye.x, dy = y - eye.y, dz = z - eye.z;
        const far = Math.hypot(dx, dy, dz);
        for (const blocker of blockers) {
          if (blocker.t === label.thing || blocker.t.el === label.of) continue;
          if (!mayMeet(blocker.t.min, blocker.t.max, dx / far, dy / far, dz / far, far - 0.05)) continue;
          let met = false;
          for (const tris of blocker.tris) { if (met) break; castAt(tris, eye.x, eye.y, eye.z, dx / far, dy / far, dz / far, far - 0.05, () => { met = true; }); }
          if (met) hits.set(blocker.t, (hits.get(blocker.t) ?? 0) + 1);
        }
      }
      for (const [thing, count] of hits) {
        if (count < 3) continue;
        found.labels.push({ key: `hidden: ${label.id} behind ${thing.id}`, what: 'a label hidden behind a thing', label: label.id, behind: thing.id, lines_blocked: `${count} of 5`, score: count / 5 });
      }
    }
    const labelTris = inView.map((label) => ({ label, tris: label.meshes.map(trianglesOf).filter(Boolean) })).filter((l) => l.tris.length);
    for (const thing of things) {
      // Only what the lesson names or points at: scenery behind a word is scenery.
      if (!thing.visible || !thing.solid || thing.isProp || thing.arriving) continue;
      if (!(thing.el.dataset.name || thing.meta.ring || thing.el.hasAttribute('highlight') || thing.el.hasAttribute('tap-target'))) continue;
      const hits = new Map();
      for (const [x, y, z] of five(thing.min, thing.max)) {
        const dx = x - eye.x, dy = y - eye.y, dz = z - eye.z;
        const far = Math.hypot(dx, dy, dz);
        for (const { label, tris } of labelTris) {
          if (label.thing === thing || label.of === thing.el) continue;
          let met = false;
          for (const t of tris) { if (met) break; castAt(t, eye.x, eye.y, eye.z, dx / far, dy / far, dz / far, far - 0.05, () => { met = true; }); }
          if (met) hits.set(label, (hits.get(label) ?? 0) + 1);
        }
      }
      for (const [label, count] of hits) {
        if (count < 3) continue;
        found.labels.push({ key: `covers: ${label.id} over ${thing.id}`, what: 'a label in front of a thing', label: label.id, over: thing.id, lines_blocked: `${count} of 5`, score: count / 5 });
      }
    }
    void step;
  }

  // ── too much at once ──────────────────────────────────────────────────────

  function crowd(things, found) {
    // The child's own view: from the seat, straight ahead, 35 degrees to either side.
    const ahead = [];
    for (const thing of things) {
      if (!thing.visible || !thing.solid || thing.isProp || thing.arriving) continue;
      const cx = (thing.min[0] + thing.max[0]) / 2, cy = (thing.min[1] + thing.max[1]) / 2, cz = (thing.min[2] + thing.max[2]) / 2;
      if (cz > -0.2) continue;
      const side = Math.atan2(cx, -cz) * 180 / Math.PI;
      if (Math.abs(side) > 35) continue;
      // Its outline as the child sees it, in degrees across and up.
      const rect = [Infinity, Infinity, -Infinity, -Infinity];
      for (let c = 0; c < 8; c += 1) {
        const x = c & 1 ? thing.max[0] : thing.min[0], y = c & 2 ? thing.max[1] : thing.min[1], z = Math.min(-0.1, c & 4 ? thing.max[2] : thing.min[2]);
        const a = Math.atan2(x, -z) * 180 / Math.PI, e = Math.atan2(y - EYE.y, Math.hypot(x, z)) * 180 / Math.PI;
        if (a < rect[0]) rect[0] = a; if (e < rect[1]) rect[1] = e; if (a > rect[2]) rect[2] = a; if (e > rect[3]) rect[3] = e;
      }
      ahead.push({ thing, rect, away: Math.hypot(cx, cy - EYE.y, cz), area: (rect[2] - rect[0]) * (rect[3] - rect[1]) });
    }
    const texts = things.filter((t) => t.visible && t.text && t.min && (t.min[2] + t.max[2]) / 2 < -0.2 && Math.abs(Math.atan2((t.min[0] + t.max[0]) / 2, -(t.min[2] + t.max[2]) / 2)) * 180 / Math.PI <= 35).length;

    if (ahead.length > 14) {
      found.clutter.push({ key: 'many', what: 'many things in the main view', things: ahead.length, words: texts, score: ahead.length });
    }
    // Things mostly behind a nearer thing.
    const hidden = [];
    for (const a of ahead) {
      if (a.area <= 0) continue;
      for (const b of ahead) {
        if (a === b || b.away >= a.away) continue;
        const w = Math.min(a.rect[2], b.rect[2]) - Math.max(a.rect[0], b.rect[0]);
        const h = Math.min(a.rect[3], b.rect[3]) - Math.max(a.rect[1], b.rect[1]);
        if (w > 0 && h > 0 && (w * h) / a.area > 0.6) { hidden.push(`${a.thing.el.id} behind ${b.thing.el.id}`); break; }
      }
    }
    if (hidden.length >= 3) {
      found.clutter.push({ key: 'covered', what: 'things mostly behind nearer things', count: hidden.length, which: hidden.slice(0, 6), score: hidden.length });
    }
  }

  // ── one step ──────────────────────────────────────────────────────────────

  window.__tidy = {
    /** With DEBUG=1, the workings, for whoever is tuning this from the console. */
    inner: cfg.debug ? { measured, trianglesOf, castAt, census, meshesOf, opaque } : null,

    /** Is anything still on its way in? */
    busy() {
      for (const el of stage.children) {
        const arrive = el.components?.arrive;
        if (arrive && !arrive.again && el.object3D.visible && arrive.arriving()) return true;
      }
      return false;
    },

    /** Feet only, again: an animal is asked three times before it is called floating. */
    standAgain() {
      sceneEl.object3D.updateMatrixWorld(true);
      thisStep = new Map();
      const found = { floating: [], sunken: [] };
      try { standing(census(), found); } catch { /* the first look already said why */ }
      return found;
    },

    measure(step) {
      sceneEl.object3D.updateMatrixWorld(true);
      thisStep = new Map();
      const found = { floating: [], sunken: [], intersecting: [], zfight: [], scale: [], labels: [], clutter: [] };
      const failed = [];
      const things = census();
      const run = (name, fn) => { try { fn(); } catch (error) { failed.push(`${name}: ${String(error?.message ?? error).slice(0, 160)}`); } };
      run('standing', () => standing(things, found));
      run('crossing', () => crossing(things, found));
      run('flicker', () => flicker(things, found));
      run('sizes', () => sizes(things, found));
      run('words', () => words(things, found, step));
      run('crowd', () => crowd(things, found));
      const camera = sceneEl.camera;
      return {
        found, failed, notes: notes.splice(0),
        seen: things.filter((t) => t.visible && !t.isProp).length,
        camera: { near: camera?.near, far: camera?.far, depthBits: sceneEl.renderer.getContext().getParameter(sceneEl.renderer.getContext().DEPTH_BITS) },
      };
    },
  };
}

async function audit(context, id) {
  const lesson = await getJson(`lessons/${index[id]}`);
  const result = {
    id, owner: OTHERS.has(id) ? 'other' : 'ours', stage: lesson.stage, template: lesson.template, steps: lesson.steps.length,
    findings: Object.fromEntries(CATEGORIES.map((c) => [c, []])), problems: [],
  };

  let kit;
  try { kit = await getJson(`stages/${lesson.stage}.json`); } catch { result.problems.push(`no kit for stage "${lesson.stage}"`); return result; }
  const stageData = { ...kit, ...(lesson.stageOverride ?? {}), props: kit.props ?? [] };

  const says = (o) => o.params?.char ?? o.params?.word ?? o.params?.text ?? o.params?.value ?? '';
  const cfg = {
    textBuilds: TEXT_BUILDS,
    markBuilds: MARK_BUILDS,
    debug: Boolean(process.env.DEBUG),
    holds: HOLDS,
    notHolds: NOT_HOLDS,
    wet: WET_STAGES.includes(lesson.stage),
    fogFar: stageData.fog?.far ?? null,
    aboutSize: lesson.stage === 'sizepark' || id.split('-').some((word) => ABOUT_SIZE.has(word)),
    objects: Object.fromEntries(lesson.objects.map((o) => [o.id, {
      model: o.model ?? null, build: o.build ?? null, position: o.position, ring: o.ring ?? null,
      arrive: typeof o.arrive === 'string' ? o.arrive : o.arrive?.how ?? null, says: String(says(o)).slice(0, 24),
    }])),
    props: stageData.props.map((p) => ({ model: p.model ?? null, build: p.build ?? null, position: p.position })),
    heights: Object.fromEntries(lesson.objects.filter((o) => o.model).map((o) => [o.model, library.models[o.model]?.height ?? null])),
  };

  const page = await context.newPage();
  const pending = new Set();
  page.on('pageerror', (e) => result.problems.push(`page error: ${String(e.message).slice(0, 200)}`));
  page.on('request', (r) => pending.add(r));
  page.on('requestfinished', (r) => pending.delete(r));
  page.on('requestfailed', (r) => pending.delete(r));

  const keep = (category, step, finding) => {
    const list = result.findings[category];
    const before = list.find((f) => f.key === finding.key);
    if (!before) { list.push({ ...finding, step: step + 1, steps: 1 }); return true; }
    before.steps += 1;
    if (finding.score > before.score) Object.assign(before, finding, { step: before.step, steps: before.steps, worst_at_step: step + 1 });
    return false;
  };

  try {
    await page.goto(`${BASE}?role=teacher&lesson=${id}&review=1`, { waitUntil: 'load', timeout: Math.max(45000, PATIENCE) });
    await page.waitForFunction(() => document.querySelector('#position')?.textContent || document.querySelector('#error')?.textContent, null, { timeout: Math.max(45000, PATIENCE) });
    const error = await page.evaluate(() => document.querySelector('#error')?.textContent ?? '');
    if (error) result.problems.push(`error on screen: ${error.slice(0, 200)}`);

    await page.click('[data-action="pause"]').catch(() => {});
    if (!(await quiet(pending))) result.problems.push(`still loading after ${PATIENCE / 1000} s`);
    // Every model the lesson will ever show is placed at the start; wait for them all.
    await page.waitForFunction(() => [...document.querySelectorAll('#stage [gltf-model]')].every((el) => el.getObject3D('mesh')), null, { timeout: PATIENCE }).catch(() => result.problems.push('some models never arrived'));
    await sleep(1200);
    await page.evaluate(install, cfg);

    let shots = 0;
    for (let i = 0; i < lesson.steps.length; i += 1) {
      if (i > 0) { await page.click('[data-action="next"]'); await sleep(200); }
      // Let what is walking, falling or flying in get there first.
      const start = Date.now();
      while (Date.now() - start < 7000 && (await page.evaluate(() => window.__tidy.busy()))) await sleep(200);
      await sleep(350);

      const { found, failed, camera, notes } = await page.evaluate((step) => window.__tidy.measure(step), i);
      result.camera = camera;
      if (notes.length) result.debug = [...new Set((result.debug ?? []).concat(notes.map((n) => `step ${i + 1}: ${n}`)))];
      for (const f of failed) result.problems.push(`step ${i + 1}: could not measure ${f}`);

      // A thing with a skeleton is somewhere else a moment later: mid-hop it is
      // off the ground and mid-step a hoof is under it. Look twice more, keep
      // only what all three looks agree on, at its mildest.
      if (found.floating.concat(found.sunken).some((f) => f.animated)) {
        for (let again = 0; again < 2; again += 1) {
          await sleep(380);
          const next = await page.evaluate(() => window.__tidy.standAgain());
          for (const category of ['floating', 'sunken']) {
            found[category] = found[category].filter((f) => {
              if (!f.animated) return true;
              const same = next[category].find((n) => n.key === f.key);
              if (!same) return false;
              if (same.score < f.score) Object.assign(f, same);
              return true;
            });
          }
        }
      }
      let fresh = false;
      for (const category of CATEGORIES) for (const finding of found[category]) if (keep(category, i, finding) && !NOTES.has(category)) fresh = true;
      if (WANT_SHOTS && fresh && shots < 4) {
        shots += 1;
        await page.screenshot({ path: path.join(SHOTS, `${id}--step${String(i + 1).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 70 });
      }
    }
    // Clutter is one line a lesson: its worst step, not every step.
    for (const finding of result.findings.clutter) { finding.step = finding.worst_at_step ?? finding.step; delete finding.worst_at_step; }
  } catch (e) {
    result.problems.push(`audit could not finish: ${String(e.message).split('\n')[0].slice(0, 200)}`);
  }

  await page.close();
  for (const category of CATEGORIES) for (const finding of result.findings[category]) { delete finding.score; }
  result.problems = [...new Set(result.problems)];
  return result;
}

const started = Date.now();
const results = [];
const queue = [...ids];
await Promise.all(Array.from({ length: WORKERS }, async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  while (queue.length) {
    const id = queue.shift();
    const r = await audit(context, id);
    results.push(r);
    const counts = CATEGORIES.map((c) => (r.findings[c].length ? `${c} ${r.findings[c].length}` : '')).filter(Boolean).join(', ');
    const faults = CATEGORIES.filter((c) => !NOTES.has(c)).reduce((sum, c) => sum + r.findings[c].length, 0);
    console.log(`${r.problems.length ? '!' : faults ? '✗' : '✓'} ${id}  (${r.steps} steps)${counts ? `  ${counts}` : ''}${r.problems.length ? `\n    ${r.problems.join('\n    ')}` : ''}`);
  }
  await context.close();
}));

await browser.close();
results.sort((a, b) => a.id.localeCompare(b.id));
const file = path.join(OUT, process.env.RESULTS ?? 'results.json');

const tally = (owner) => Object.fromEntries(CATEGORIES.map((c) => {
  const mine = results.filter((r) => r.owner === owner);
  return [c, { findings: mine.reduce((sum, r) => sum + r.findings[c].length, 0), lessons: mine.filter((r) => r.findings[c].length).length }];
}));
const summary = { base: BASE, lessons: results.length, minutes: Math.round((Date.now() - started) / 6000) / 10, ours: tally('ours'), other: tally('other'), couldNotFinish: results.filter((r) => r.problems.length).map((r) => r.id) };
await fs.writeFile(file, JSON.stringify({ summary, results }, null, 1));

const pad = (text, n) => String(text).padEnd(n);
console.log(`\n${pad('', 14)}${pad('findings', 10)}${pad('lessons', 9)}│ other people's lessons`);
for (const c of CATEGORIES) {
  console.log(`${pad(c + (NOTES.has(c) ? ' (note)' : ''), 14)}${pad(summary.ours[c].findings, 10)}${pad(summary.ours[c].lessons, 9)}│ ${summary.other[c].findings} in ${summary.other[c].lessons}`);
}
console.log(`\n${results.length} lessons measured in ${summary.minutes} min${summary.couldNotFinish.length ? `; ${summary.couldNotFinish.length} with trouble measuring` : ''}. → ${file}`);
