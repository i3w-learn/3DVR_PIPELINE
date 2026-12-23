#!/usr/bin/env node
/**
 * The figures of the "people who help us" lesson (tools/build/helpers.js),
 * made from figures the library already has.
 *
 *   node tools/build/helperfigures.js            every figure
 *   node tools/build/helperfigures.js realpolicestop   one of them
 *   npm run content:library                      afterwards: measures them into the library
 *
 * ## Why
 *
 * The lesson's people stood with their arms at their sides while the voice
 * said what they do: the officer watched a car stop by itself, the teacher
 * stood beside a blackboard that wrote on itself. And the doctor was a figure
 * in a surgeon's mask whose own skin came through the cloth of her trousers.
 *
 * A figure with a skeleton can be put into any attitude, and the lesson's
 * `perform` can play an attitude as it plays any other piece of a model's
 * animation. So this writes, for each of these people, a copy of the library's
 * own figure with a few short animations added to the file ("stop", "point",
 * "give", "wave"), each of them one attitude held or a small movement gone
 * through again and again. Nothing is taken out of the figure and nothing in
 * the library's own copy changes: other lessons use that.
 *
 * An attitude is written as where each bone of an arm POINTS, in the
 * figure's own space (x to the figure's left, y up, z to its front, metres),
 * not as angles: `{ RightArm: [0, -0.2, 1] }` is "the right upper arm points
 * forward and a little down". The turn that gets it there is worked out here
 * from where the bone points now.
 *
 * Three of them are dressed as well:
 *
 *   realdoctorcoat    the library's office woman (realteacher), her dress
 *                     dyed white as a doctor's coat, a stethoscope round her
 *                     neck. Her face is seen and she wears her own glasses.
 *   realpostmanbag    the postman, with a khaki cap and a brown letter bag
 *                     on a strap across his chest.
 *   realteachersaree  the library's woman in a saree (realwoman): a teacher
 *                     who can point at the board.
 *   realpolicestop    the police officer, who can hold up his hand.
 *
 * The cap, the bag and the stethoscope are plain solid shapes fixed to a bone
 * (the head, the chest), so they go where the figure goes.
 *
 * Each has a sidecar in raw/ naming the same maker and licence as the figure
 * it was made from (all four are CC-BY, which allows a changed copy with the
 * maker named).
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

import { getIO } from '../lib/gltf-io.js';
import { MODELS_DIR, RAW_DIR, relative } from '../lib/paths.js';

const require = createRequire(import.meta.url);
const sharp = require('sharp');

/* ------------------------------------------------------------- the sums -- */

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const times = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** Turns, written x y z w. `qmul(a, b)` is b first and then a. */
const qmul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const qinv = (q) => [-q[0], -q[1], -q[2], q[3]];
const qunit = (q) => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
const qabout = (axis, degrees) => { const h = (degrees * Math.PI) / 360, s = Math.sin(h), a = unit(axis); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(h)]; };
/** The smallest turn that takes the way `a` points to the way `b` points. */
function qbetween(a, b) {
  const d = dot(a, b);
  if (d > 0.999999) return [0, 0, 0, 1];
  if (d < -0.999999) return qabout(Math.abs(a[0]) < 0.9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0]), 180);
  const c = cross(a, b);
  return qunit([c[0], c[1], c[2], 1 + d]);
}
const qturn = (q, v) => { const p = qmul(qmul(q, [v[0], v[1], v[2], 0]), qinv(q)); return [p[0], p[1], p[2]]; };
/** A point moved by a 4×4 (stored by columns, as glTF stores it). */
const moved = (m, p) => [
  m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
  m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
  m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
];
/** The same for a direction: turned and scaled, not shifted. */
const turned = (m, p) => [
  m[0] * p[0] + m[4] * p[1] + m[8] * p[2],
  m[1] * p[0] + m[5] * p[1] + m[9] * p[2],
  m[2] * p[0] + m[6] * p[1] + m[10] * p[2],
];
/** The 4×4 that undoes `m`. */
function undo(m) {
  const inv = new Array(16);
  inv[0] = m[5] * m[10] * m[15] - m[5] * m[11] * m[14] - m[9] * m[6] * m[15] + m[9] * m[7] * m[14] + m[13] * m[6] * m[11] - m[13] * m[7] * m[10];
  inv[4] = -m[4] * m[10] * m[15] + m[4] * m[11] * m[14] + m[8] * m[6] * m[15] - m[8] * m[7] * m[14] - m[12] * m[6] * m[11] + m[12] * m[7] * m[10];
  inv[8] = m[4] * m[9] * m[15] - m[4] * m[11] * m[13] - m[8] * m[5] * m[15] + m[8] * m[7] * m[13] + m[12] * m[5] * m[11] - m[12] * m[7] * m[9];
  inv[12] = -m[4] * m[9] * m[14] + m[4] * m[10] * m[13] + m[8] * m[5] * m[14] - m[8] * m[6] * m[13] - m[12] * m[5] * m[10] + m[12] * m[6] * m[9];
  inv[1] = -m[1] * m[10] * m[15] + m[1] * m[11] * m[14] + m[9] * m[2] * m[15] - m[9] * m[3] * m[14] - m[13] * m[2] * m[11] + m[13] * m[3] * m[10];
  inv[5] = m[0] * m[10] * m[15] - m[0] * m[11] * m[14] - m[8] * m[2] * m[15] + m[8] * m[3] * m[14] + m[12] * m[2] * m[11] - m[12] * m[3] * m[10];
  inv[9] = -m[0] * m[9] * m[15] + m[0] * m[11] * m[13] + m[8] * m[1] * m[15] - m[8] * m[3] * m[13] - m[12] * m[1] * m[11] + m[12] * m[3] * m[9];
  inv[13] = m[0] * m[9] * m[14] - m[0] * m[10] * m[13] - m[8] * m[1] * m[14] + m[8] * m[2] * m[13] + m[12] * m[1] * m[10] - m[12] * m[2] * m[9];
  inv[2] = m[1] * m[6] * m[15] - m[1] * m[7] * m[14] - m[5] * m[2] * m[15] + m[5] * m[3] * m[14] + m[13] * m[2] * m[7] - m[13] * m[3] * m[6];
  inv[6] = -m[0] * m[6] * m[15] + m[0] * m[7] * m[14] + m[4] * m[2] * m[15] - m[4] * m[3] * m[14] - m[12] * m[2] * m[7] + m[12] * m[3] * m[6];
  inv[10] = m[0] * m[5] * m[15] - m[0] * m[7] * m[13] - m[4] * m[1] * m[15] + m[4] * m[3] * m[13] + m[12] * m[1] * m[7] - m[12] * m[3] * m[5];
  inv[14] = -m[0] * m[5] * m[14] + m[0] * m[6] * m[13] + m[4] * m[1] * m[14] - m[4] * m[2] * m[13] - m[12] * m[1] * m[6] + m[12] * m[2] * m[5];
  inv[3] = -m[1] * m[6] * m[11] + m[1] * m[7] * m[10] + m[5] * m[2] * m[11] - m[5] * m[3] * m[10] - m[9] * m[2] * m[7] + m[9] * m[3] * m[6];
  inv[7] = m[0] * m[6] * m[11] - m[0] * m[7] * m[10] - m[4] * m[2] * m[11] + m[4] * m[3] * m[10] + m[8] * m[2] * m[7] - m[8] * m[3] * m[6];
  inv[11] = -m[0] * m[5] * m[11] + m[0] * m[7] * m[9] + m[4] * m[1] * m[11] - m[4] * m[3] * m[9] - m[8] * m[1] * m[7] + m[8] * m[3] * m[5];
  inv[15] = m[0] * m[5] * m[10] - m[0] * m[6] * m[9] - m[4] * m[1] * m[10] + m[4] * m[2] * m[9] + m[8] * m[1] * m[6] - m[8] * m[2] * m[5];
  const det = m[0] * inv[0] + m[1] * inv[4] + m[2] * inv[8] + m[3] * inv[12];
  return inv.map((v) => v / det);
}

/* ------------------------------------------------------- solid shapes -- */

/** A shape under construction: corners, the way each faces, and the triangles between them. */
const shape = () => ({ at: [], faces: [], corners: [] });
function joined(...shapes) {
  const all = shape();
  for (const one of shapes) {
    const first = all.at.length / 3;
    all.at.push(...one.at);
    all.faces.push(...one.faces);
    all.corners.push(...one.corners.map((i) => i + first));
  }
  return all;
}

/** A round pipe through `points`, `thick` metres through. */
function pipe(points, thick, round = 8) {
  const out = shape();
  const n = points.length;
  let side = null;
  for (let i = 0; i < n; i += 1) {
    const along = unit(sub(points[Math.min(i + 1, n - 1)], points[Math.max(i - 1, 0)]));
    // A side-ways direction carried along the pipe, so that it does not twist.
    side = side ? unit(sub(side, times(along, dot(side, along)))) : unit(cross(along, Math.abs(along[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const other = cross(along, side);
    for (let k = 0; k < round; k += 1) {
      const a = (k / round) * Math.PI * 2;
      const face = add(times(side, Math.cos(a)), times(other, Math.sin(a)));
      out.at.push(...add(points[i], times(face, thick / 2)));
      out.faces.push(...face);
    }
  }
  for (let i = 0; i < n - 1; i += 1) {
    for (let k = 0; k < round; k += 1) {
      const a = i * round + k, b = i * round + ((k + 1) % round), c = a + round, d = b + round;
      out.corners.push(a, b, c, b, d, c);
    }
  }
  return out;
}

/** A smooth line through a few points (the curve a cord takes), as many points as `steps`. */
function curve(through, steps = 24) {
  const p = (i) => through[Math.max(0, Math.min(through.length - 1, i))];
  const out = [];
  for (let s = 0; s <= steps; s += 1) {
    const u = (s / steps) * (through.length - 1);
    const i = Math.min(Math.floor(u), through.length - 2), t = u - i;
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    out.push([0, 1, 2].map((k) => 0.5 * ((2 * b[k]) + (-a[k] + c[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t * t * t)));
  }
  return out;
}

/**
 * A drum or a dome standing on `foot`, its axis along `up`: rings of `radii`
 * at `heights` (metres along the axis), closed at both ends. `squash` makes
 * it that much deeper front to back than it is wide (`front` is its front).
 */
function turnedShape(foot, up, radii, heights, { round = 20, front = [0, 0, 1], squash = 1 } = {}) {
  const out = shape();
  const axis = unit(up);
  const fore = unit(sub(front, times(axis, dot(front, axis))));
  const across = cross(axis, fore);
  const rings = radii.length;
  for (let r = 0; r < rings; r += 1) {
    for (let k = 0; k < round; k += 1) {
      const a = (k / round) * Math.PI * 2;
      const way = add(times(across, Math.cos(a)), times(fore, Math.sin(a) * squash));
      out.at.push(...add(add(foot, times(axis, heights[r])), times(way, radii[r])));
      // Which way a corner faces: out from the axis, tipped by how the side slopes there.
      const before = Math.max(r - 1, 0), after = Math.min(r + 1, rings - 1);
      const slope = (radii[after] - radii[before]) / ((heights[after] - heights[before]) || 1e-6);
      out.faces.push(...unit(sub(unit(way), times(axis, slope))));
    }
  }
  for (let r = 0; r < rings - 1; r += 1) {
    for (let k = 0; k < round; k += 1) {
      const a = r * round + k, b = r * round + ((k + 1) % round), c = a + round, d = b + round;
      out.corners.push(a, c, b, b, c, d);
    }
  }
  // The two ends.
  for (const [ring, facing, flip] of [[0, times(axis, -1), false], [rings - 1, axis, true]]) {
    const middle = out.at.length / 3;
    out.at.push(...add(foot, times(axis, heights[ring])));
    out.faces.push(...facing);
    const first = out.at.length / 3;
    for (let k = 0; k < round; k += 1) {
      out.at.push(...out.at.slice((ring * round + k) * 3, (ring * round + k) * 3 + 3));
      out.faces.push(...facing);
    }
    for (let k = 0; k < round; k += 1) {
      const a = first + k, b = first + ((k + 1) % round);
      out.corners.push(...(flip ? [middle, a, b] : [middle, b, a]));
    }
  }
  return out;
}

/** A box: its middle, and half its size along three directions at right angles (`right`, `up`, `fore`). */
function box(middle, right, up, fore) {
  const out = shape();
  const sides = [[right, up, fore], [times(right, -1), fore, up], [up, fore, right], [times(up, -1), right, fore], [fore, right, up], [times(fore, -1), up, right]];
  for (const [n, a, b] of sides) {
    const first = out.at.length / 3;
    const face = unit(n);
    // Corners in the order that turns the face outwards.
    const flip = dot(cross(a, b), n) < 0;
    const [u, v] = flip ? [b, a] : [a, b];
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      out.at.push(...add(add(add(middle, n), times(u, su)), times(v, sv)));
      out.faces.push(...face);
    }
    out.corners.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  return out;
}

/* ------------------------------------------------------------ a figure -- */

/** A bone's plain name: `mixamorig:RightArm_033` is `RightArm`. */
const plain = (name) => name.replace(/^mixamorig:/, '').replace(/(_\d+)+$/, '');

async function make(id, spec) {
  const io = await getIO();
  const document = await io.read(path.join(MODELS_DIR, `${spec.from}.glb`));
  const root = document.getRoot();
  const buffer = root.listBuffers()[0];
  const bones = new Map();
  for (const skin of root.listSkins()) for (const joint of skin.listJoints()) if (!bones.has(plain(joint.getName()))) bones.set(plain(joint.getName()), joint);
  const bone = (name) => { const found = bones.get(name); if (!found) throw new Error(`${spec.from} has no bone called ${name}`); return found; };

  // The figure's own animation, if it is to stand as it stands at one moment of it.
  const own = root.listAnimations().find((one) => one.getName() === spec.base?.clip) ?? null;
  const stored = new Map(root.listNodes().map((node) => [node, { t: node.getTranslation(), r: node.getRotation(), s: node.getScale() }]));

  /** Every bone as the file has it, or as its own animation has it at second `t`. */
  function stand() {
    for (const [node, was] of stored) node.setTranslation(was.t).setRotation(was.r).setScale(was.s);
    if (!own) return;
    for (const channel of own.listChannels()) {
      const sampler = channel.getSampler();
      const at = sampler.getInput().getArray(), values = sampler.getOutput().getArray();
      const size = values.length / at.length;
      let i = 0;
      while (i < at.length - 2 && at[i + 1] <= spec.base.at) i += 1;
      const k = at.length < 2 ? 0 : Math.max(0, Math.min(1, (spec.base.at - at[i]) / ((at[i + 1] - at[i]) || 1)));
      const a = Array.from(values.slice(i * size, i * size + size));
      const b = at.length < 2 ? a : Array.from(values.slice((i + 1) * size, (i + 1) * size + size));
      const way = channel.getTargetPath();
      if (way === 'rotation') {
        const sign = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1;
        channel.getTargetNode().setRotation(qunit(a.map((v, n) => v + (b[n] * sign - v) * k)));
      } else if (way === 'translation') channel.getTargetNode().setTranslation(a.map((v, n) => v + (b[n] - v) * k));
      else if (way === 'scale') channel.getTargetNode().setScale(a.map((v, n) => v + (b[n] - v) * k));
    }
  }

  /** Point the bone `name` the way `to` points (towards its next joint `next`), then roll it `roll` degrees about itself. */
  function point(name, to, roll = 0) {
    const node = bone(name);
    const next = BEYOND[name.replace(/^(Left|Right)/, '')];
    const side = name.startsWith('Left') ? 'Left' : name.startsWith('Right') ? 'Right' : '';
    const child = bone(`${side}${next}`);
    const from = unit(sub(child.getWorldTranslation(), node.getWorldTranslation()));
    const goal = unit(to);
    let turn = qbetween(from, goal);
    if (roll) turn = qmul(qabout(goal, roll), turn);
    const parent = node.getParentNode() ? node.getParentNode().getWorldRotation() : [0, 0, 0, 1];
    node.setRotation(qunit(qmul(qinv(parent), qmul(turn, node.getWorldRotation()))));
  }
  /** Turn the bone `name` by `degrees` about a direction of the figure's own space (its head, to look aside). */
  function swing(name, about, degrees) {
    const node = bone(name);
    const parent = node.getParentNode() ? node.getParentNode().getWorldRotation() : [0, 0, 0, 1];
    node.setRotation(qunit(qmul(qinv(parent), qmul(qabout(about, degrees), node.getWorldRotation()))));
  }

  /** Put the figure into the attitude `name` (and whatever every attitude of it shares). */
  function pose(name) {
    stand();
    const all = { ...(spec.always ?? {}), ...(spec.attitudes?.[name] ?? {}) };
    // From the shoulder outwards: a bone is pointed once the one before it is where it will be.
    const order = ['Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'RightShoulder', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftHand', 'RightHand'];
    for (const key of order) {
      const how = all[key];
      if (!how) continue;
      if (how.about) swing(key, how.about, how.degrees);
      else if (Array.isArray(how)) point(key, how);
      else point(key, how.to, how.roll ?? 0);
    }
  }

  /* ---- clothes ---- */

  for (const [material, dye] of Object.entries(spec.dye ?? {})) {
    const paint = root.listMaterials().find((one) => one.getName() === material);
    if (!paint) throw new Error(`${spec.from} has no material called ${material}`);
    const texture = paint.getBaseColorTexture();
    const { data, info } = await sharp(Buffer.from(texture.getImage())).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    dye(data, info.width, info.height);
    texture.setImage(new Uint8Array(await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).removeAlpha().webp({ quality: 88 }).toBuffer())).setMimeType('image/webp');
  }

  // Parts of the figure that are left out (a mask over the face), by their own name or the name of their paint.
  for (const mesh of root.listMeshes()) {
    for (const primitive of mesh.listPrimitives()) {
      if ((spec.without ?? []).includes(primitive.getMaterial()?.getName()) || (spec.without ?? []).includes(mesh.getName())) primitive.dispose();
    }
  }

  /* ---- things worn: fixed to a bone, where they are in the attitude named ---- */

  for (const worn of spec.worn ?? []) {
    pose(worn.in ?? 'stand');
    const where = Object.fromEntries([...bones].map(([name, node]) => [name, node.getWorldTranslation()]));
    const holder = bone(worn.on);
    const back = undo(holder.getWorldMatrix());
    const mesh = document.createMesh(worn.id);
    for (const part of worn.parts(where)) {
      const at = [], faces = [];
      for (let i = 0; i < part.shape.at.length; i += 3) {
        at.push(...moved(back, part.shape.at.slice(i, i + 3)));
        faces.push(...unit(turned(back, part.shape.faces.slice(i, i + 3))));
      }
      const [r, g, b] = part.color.match(/[0-9a-f]{2}/gi).map((h) => (parseInt(h, 16) / 255) ** 2.2);
      const paint = document.createMaterial(`${worn.id}-${part.color}`).setBaseColorFactor([r, g, b, 1]).setRoughnessFactor(part.rough ?? 0.75).setMetallicFactor(part.metal ?? 0);
      mesh.addPrimitive(
        document.createPrimitive()
          .setAttribute('POSITION', document.createAccessor().setType('VEC3').setArray(new Float32Array(at)).setBuffer(buffer))
          .setAttribute('NORMAL', document.createAccessor().setType('VEC3').setArray(new Float32Array(faces)).setBuffer(buffer))
          .setIndices(document.createAccessor().setType('SCALAR').setArray(new Uint16Array(part.shape.corners)).setBuffer(buffer))
          .setMaterial(paint),
      );
    }
    holder.addChild(document.createNode(worn.id).setMesh(mesh));
  }

  /* ---- the animations ---- */

  // Every bone the figure's own animation moves is written into each new one, so that nothing is left over from the one before.
  const moves = new Set();
  const shifts = new Set();
  if (own) for (const channel of own.listChannels()) (channel.getTargetPath() === 'rotation' ? moves : channel.getTargetPath() === 'translation' ? shifts : new Set()).add(channel.getTargetNode());
  for (const attitude of [spec.always ?? {}, ...Object.values(spec.attitudes ?? {})]) for (const name of Object.keys(attitude)) moves.add(bone(name));

  for (const [clip, keys] of Object.entries(spec.clips ?? {})) {
    const turns = new Map([...moves].map((node) => [node, []]));
    const places = new Map([...shifts].map((node) => [node, []]));
    for (const [, attitude] of keys) {
      pose(attitude);
      for (const [node, list] of turns) {
        let q = node.getRotation();
        // The short way round from the key before.
        const last = list.length ? list.slice(-4) : null;
        if (last && q[0] * last[0] + q[1] * last[1] + q[2] * last[2] + q[3] * last[3] < 0) q = q.map((v) => -v);
        list.push(...q);
      }
      for (const [node, list] of places) list.push(...node.getTranslation());
    }
    const when = document.createAccessor().setType('SCALAR').setArray(new Float32Array(keys.map(([t]) => t))).setBuffer(buffer);
    const animation = document.createAnimation(clip);
    const track = (node, way, type, values) => {
      const sampler = document.createAnimationSampler().setInput(when).setOutput(document.createAccessor().setType(type).setArray(new Float32Array(values)).setBuffer(buffer)).setInterpolation('LINEAR');
      animation.addSampler(sampler).addChannel(document.createAnimationChannel().setTargetNode(node).setTargetPath(way).setSampler(sampler));
    };
    for (const [node, list] of turns) track(node, 'rotation', 'VEC4', list);
    for (const [node, list] of places) track(node, 'translation', 'VEC3', list);
  }

  // Where each hand is in each attitude (the figure's own metres: x to its left, y up, z to its front), for the lesson to put a thing into it.
  const hands = {};
  /** And where the end of a thing it holds is (the tip of a pointer). */
  const ends = {};
  for (const name of Object.keys(spec.attitudes ?? {})) {
    pose(name);
    const where = Object.fromEntries([...bones].map(([bone, node]) => [bone, node.getWorldTranslation()]));
    for (const worn of spec.worn ?? []) {
      if (worn.end) (ends[worn.id] ??= {})[name] = worn.end(where).map((v) => Number(v.toFixed(3)));
    }
    hands[name] = {};
    for (const side of ['Left', 'Right']) {
      const wrist = bone(`${side}Hand`).getWorldTranslation();
      const knuckle = bones.get(`${side}HandMiddle1`)?.getWorldTranslation() ?? wrist;
      hands[name][side.toLowerCase()] = [0, 1, 2].map((k) => Number(((wrist[k] + knuckle[k]) / 2).toFixed(3)));
    }
  }

  // The bones go back to where the file had them: the figure is stored as it came.
  for (const [node, was] of stored) node.setTranslation(was.t).setRotation(was.r).setScale(was.s);
  if (spec.drop) for (const animation of root.listAnimations()) if (spec.drop.includes(animation.getName())) animation.dispose();

  const file = path.join(MODELS_DIR, `${id}.glb`);
  await io.write(file, document);

  const sidecar = JSON.parse(await fs.readFile(path.join(RAW_DIR, `${spec.from}.meta.json`), 'utf8'));
  const { _comment, note, ...facts } = sidecar;
  await fs.writeFile(path.join(RAW_DIR, `${id}.meta.json`), `${JSON.stringify({ ...facts, id, from: spec.from, note: spec.note, hands, ...(Object.keys(ends).length ? { ends } : {}) }, null, 2)}\n`);
  const { size } = await fs.stat(file);
  console.log(`${relative(file)}: ${Math.round(size / 1024)} KB, ${root.listAnimations().map((one) => one.getName()).join(', ')}`);
}

/** The joint a bone points at. */
const BEYOND = { Shoulder: 'Arm', Arm: 'ForeArm', ForeArm: 'Hand', Hand: 'HandMiddle1', Neck: 'Head', Head: 'HeadTop_End', Spine: 'Spine1', Spine1: 'Spine2', Spine2: 'Neck' };

/* ----------------------------------------------------------- the people -- */

/** Arms hanging easily at the sides, hands a little forward of the hips. */
const ARMS_DOWN = {
  LeftArm: [0.2, -1, 0.02], LeftForeArm: [0.1, -1, 0.22],
  RightArm: [-0.2, -1, 0.02], RightForeArm: [-0.1, -1, 0.22],
};
/**
 * A wave with the right hand: the upper arm lifted to the front, the forearm
 * straight up and going from side to side. The arm comes up in front of the
 * figure, not out to its side: six of them stand shoulder to shoulder, and an
 * arm swung up sideways goes through the next one's face.
 */
const WAVE = {
  waveOut: { RightArm: [-0.5, 0.25, 0.8], RightForeArm: [-0.5, 1, 0.15], RightHand: [-0.4, 1, 0.05] },
  waveIn: { RightArm: [-0.5, 0.25, 0.8], RightForeArm: [0.15, 1, 0.15], RightHand: [0.25, 1, 0.05] },
};
/** The same with the left hand, for someone whose right hand is full. */
const WAVE_LEFT = {
  waveOut: { LeftArm: [0.5, 0.25, 0.8], LeftForeArm: [0.5, 1, 0.15], LeftHand: [0.4, 1, 0.05] },
  waveIn: { LeftArm: [0.5, 0.25, 0.8], LeftForeArm: [-0.15, 1, 0.15], LeftHand: [-0.25, 1, 0.05] },
};
const held = (name) => [[0, name], [1, name]];
const WAVES = [[0, 'waveOut'], [0.45, 'waveIn'], [0.9, 'waveOut']];

const STEEL = '#c9d2da', TUBE = '#1c2129';
const KHAKI = '#a58a52', KHAKI_DARK = '#6f5a31', LEATHER = '#8a5a2b', LEATHER_DARK = '#5e3b1a', WOOD = '#b98445';

const FIGURES = {
  /* The doctor: a white coat, a stethoscope, and her face seen. */
  realdoctorcoat: {
    from: 'realteacher',
    note:
      'The doctor of the people-who-help-us lesson, made by tools/build/helperfigures.js from the office woman (realteacher): her dress dyed white as a doctor\'s coat, a stethoscope round her neck, ' +
      'and the attitudes "rest", "care" (her left hand on the forehead of an ill child beside her, her head turned to him) and "wave". The library\'s own doctor wears a surgeon\'s mask over her face, and her skin comes through her trousers.',
    drop: ['mixamo.com'],
    always: ARMS_DOWN,
    dye: {
      outfit(data, width, height) {
        // The left half of the picture is the dress and the right half the shoes. Navy becomes white, and keeps its folds as soft blue-grey.
        for (let y = 0; y < height; y += 1) {
          for (let x = 0; x < width / 2; x += 1) {
            const i = (y * width + x) * 4;
            const light = (0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]) / 255;
            const v = Math.max(0.74, Math.min(0.95, 0.84 + (light - 0.14) * 1.1));
            data[i] = Math.round(255 * v * 0.975);
            data[i + 1] = Math.round(255 * v * 0.985);
            data[i + 2] = Math.round(255 * v);
          }
        }
      },
    },
    worn: [{
      id: 'stethoscope', on: 'Spine2', in: 'rest',
      parts(where) {
        const n = where.Neck;
        const p = (x, y, z) => [n[0] + x, n[1] + y, n[2] + z];
        // It lies on her shoulders and hangs down in front of her, clear of her chest.
        const tube = curve([
          p(0.05, -0.37, 0.2), p(0.056, -0.25, 0.205), p(0.064, -0.15, 0.19), p(0.07, -0.06, 0.125), p(0.066, 0.02, 0.03), p(0, 0.04, -0.07),
          p(-0.066, 0.02, 0.03), p(-0.07, -0.06, 0.125), p(-0.064, -0.15, 0.19), p(-0.058, -0.22, 0.205),
        ], 44);
        return [
          { shape: pipe(tube, 0.016), color: TUBE, rough: 0.5 },
          // The two ear pieces, of bright metal, and the flat round piece that is put to the chest.
          { shape: joined(pipe([p(-0.058, -0.22, 0.205), p(-0.084, -0.34, 0.2)], 0.011), pipe([p(-0.058, -0.22, 0.205), p(-0.034, -0.34, 0.2)], 0.011)), color: STEEL, rough: 0.3, metal: 0.6 },
          { shape: turnedShape(p(0.05, -0.39, 0.193), [0, 0, 1], [0.038, 0.038], [0, 0.018]), color: STEEL, rough: 0.3, metal: 0.6 },
        ];
      },
    }],
    attitudes: {
      rest: {},
      // Her left hand out and down to a child lying beside her, and her head turned to look at him: her face stays towards us.
      care: {
        LeftArm: [0.6, -0.78, 0.2], LeftForeArm: [0.8, -0.58, 0.25], LeftHand: [0.85, -0.45, 0.25],
        Neck: { about: [0, 1, 0], degrees: 26 }, Head: { about: [1, 0, 0], degrees: 13 },
      },
      ...WAVE,
    },
    clips: { rest: held('rest'), care: held('care'), wave: WAVES },
  },

  /* The teacher: a pointer in her hand, to show each letter on the board. */
  realteachersaree: {
    from: 'realwoman',
    note:
      'The teacher of the people-who-help-us lesson, made by tools/build/helperfigures.js from the woman in a saree (realwoman): a wooden pointer in her left hand, ' +
      'and the attitudes "rest", "pointa", "pointb", "pointc" (the pointer held out to her left, at the top, middle and bottom letter of three on a board) and "wave".',
    drop: ['mixamo.com'],
    always: ARMS_DOWN,
    worn: [{
      id: 'pointer', on: 'LeftHand', in: 'pointa',
      parts(where) {
        const along = unit(sub(where.LeftHand, where.LeftForeArm));
        const from = add(where.LeftHand, times(along, 0.03));
        return [{ shape: pipe([from, add(from, times(along, 0.75))], 0.018), color: WOOD, rough: 0.6 }];
      },
      /** Where its tip is. */
      end(where) {
        return add(where.LeftHand, times(unit(sub(where.LeftHand, where.LeftForeArm)), 0.78));
      },
    }],
    attitudes: {
      rest: {},
      // Straight out to her left: up a little for the top letter of three written one under another, level for the middle one, down for the bottom one.
      pointa: { LeftArm: [0.954, 0.3, 0.02], LeftForeArm: [0.954, 0.3, 0.02], LeftHand: [0.954, 0.3, 0.02] },
      pointb: { LeftArm: [1, -0.02, 0.02], LeftForeArm: [1, -0.02, 0.02], LeftHand: [1, -0.02, 0.02] },
      pointc: { LeftArm: [0.946, -0.326, 0.02], LeftForeArm: [0.946, -0.326, 0.02], LeftHand: [0.946, -0.326, 0.02] },
      ...WAVE,
    },
    clips: { rest: held('rest'), pointa: held('pointa'), pointb: held('pointb'), pointc: held('pointc'), wave: WAVES },
  },

  /* The police officer: his hand held up flat to a car. */
  realpolicestop: {
    from: 'realpolice',
    note: 'The police officer of the people-who-help-us lesson, with attitudes added by tools/build/helperfigures.js: "rest", "stop" (his hand held up flat to a car) and "wave".',
    attitudes: {
      rest: {},
      // His left hand up and flat towards what is coming from in front and to his left, the other arm at his side.
      stop: { LeftArm: [0.62, 0.02, 0.78], LeftForeArm: [0.3, 0.86, 0.42], LeftHand: [0.05, 1, 0.1] },
      ...WAVE,
    },
    clips: { rest: held('rest'), stop: held('stop'), wave: WAVES },
  },

  /* The firefighter: his face seen under his helmet, and both hands on a hose. */
  realfirehose: {
    from: 'realfirefighter',
    note:
      'The firefighter of the people-who-help-us lesson, made by tools/build/helperfigures.js: the breathing mask and the axe left off, so that his eyes are seen under his helmet and his hands are free, ' +
      'and the attitudes "rest", "hold" (both hands out in front of him on a hose) and "wave".',
    without: ['material', 'Object_12', 'Object_13', 'mesh_8', 'Object_0', 'Object_1', 'Opacity_shlem'],
    drop: ['Take 001'],
    dye: {
      Fireman_head(data, width, height) {
        // The hood under his helmet was black, and with it he was a man with no face. It is the cream of a real fire hood now, which shows his eyes.
        for (let y = 0; y < height * 0.795; y += 1) {
          for (let x = Math.round(width * 0.066); x < width * 0.648; x += 1) {
            const i = (y * width + x) * 4;
            if (data[i] > data[i + 2] + 12) continue;
            const light = (0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]) / 255;
            const v = Math.max(0.6, Math.min(0.93, 0.8 + (light - 0.13) * 2.2));
            data[i] = Math.round(255 * v);
            data[i + 1] = Math.round(255 * v * 0.95);
            data[i + 2] = Math.round(255 * v * 0.82);
          }
        }
      },
    },
    attitudes: {
      rest: {},
      // The hose runs past his right hip: his right hand at the hip, his left hand further along it in front of him.
      hold: {
        RightArm: [-0.12, -1, -0.12], RightForeArm: [0.3, -0.35, 1], RightHand: [0.3, -0.2, 1],
        LeftArm: [0.1, -0.75, 0.62], LeftForeArm: [-0.62, -0.12, 0.8], LeftHand: [-0.6, -0.05, 0.8],
      },
      ...WAVE,
    },
    clips: { rest: held('rest'), hold: held('hold'), wave: WAVES },
  },

  /* The postman: a khaki cap, a brown letter bag, and a hand that gives a letter. */
  realpostmanbag: {
    from: 'realpostman',
    note:
      'The postman of the people-who-help-us lesson, made by tools/build/helperfigures.js from the library\'s postman: a khaki cap, a brown letter bag on a strap across his chest, ' +
      'and the attitudes "rest", "give" (his right hand held out with a letter) and "wave" (with his left hand).',
    drop: ['mixamo.com'],
    always: ARMS_DOWN,
    worn: [
      {
        id: 'cap', on: 'Head', in: 'rest',
        parts(where) {
          const top = where.HeadTop_End;
          const foot = [top[0], top[1] - 0.055, top[2] + 0.022];
          return [
            { shape: turnedShape(foot, [0, 1, 0], [0.1, 0.104, 0.108, 0.1, 0.07], [0, 0.03, 0.062, 0.085, 0.095], { squash: 1.14 }), color: KHAKI, rough: 0.85 },
            { shape: turnedShape([foot[0], foot[1] - 0.004, foot[2]], [0, 1, 0], [0.103, 0.103], [0, 0.03], { squash: 1.14 }), color: KHAKI_DARK, rough: 0.8 },
            // The peak, out over his eyes.
            { shape: turnedShape([foot[0], foot[1] - 0.002, foot[2] + 0.105], [0, 1, -0.16], [0.082, 0.082], [0, 0.012], { squash: 0.8 }), color: KHAKI_DARK, rough: 0.7 },
          ];
        },
      },
      {
        id: 'bag', on: 'Spine2', in: 'rest',
        parts(where) {
          const hip = where.Hips;
          const bag = [hip[0] + 0.17, hip[1] + 0.02, hip[2] + 0.155];
          const strap = curve([
            [bag[0] + 0.07, bag[1] + 0.1, bag[2]], [hip[0] + 0.1, hip[1] + 0.3, hip[2] + 0.155], [hip[0] - 0.06, hip[1] + 0.47, hip[2] + 0.115],
            [hip[0] - 0.115, hip[1] + 0.545, hip[2] + 0.015], [hip[0] - 0.07, hip[1] + 0.45, hip[2] - 0.1], [hip[0] + 0.1, hip[1] + 0.25, hip[2] - 0.115], [bag[0] + 0.1, bag[1] + 0.1, bag[2] - 0.06],
          ], 30);
          return [
            { shape: box(bag, [0.14, 0, 0], [0, 0.105, 0], [0, 0, 0.04]), color: LEATHER, rough: 0.8 },
            // Its flap, and the buckle on the flap.
            { shape: box([bag[0], bag[1] + 0.045, bag[2] + 0.045], [0.146, 0, 0], [0, 0.062, 0], [0, 0, 0.008]), color: LEATHER_DARK, rough: 0.8 },
            { shape: box([bag[0], bag[1] - 0.012, bag[2] + 0.056], [0.022, 0, 0], [0, 0.016, 0], [0, 0, 0.005]), color: '#d9b25a', rough: 0.4, metal: 0.5 },
            { shape: pipe(strap, 0.024, 6), color: LEATHER_DARK, rough: 0.8 },
          ];
        },
      },
    ],
    attitudes: {
      rest: {},
      // Held out low: it is a child he gives the letter to.
      give: { RightArm: [-0.1, -0.85, 0.5], RightForeArm: [0.05, -0.45, 0.9], RightHand: [0.05, -0.3, 0.95] },
      ...WAVE_LEFT,
    },
    clips: { rest: held('rest'), give: held('give'), wave: WAVES },
  },
};

const only = process.argv.slice(2);
for (const [id, spec] of Object.entries(FIGURES)) {
  if (only.length && !only.includes(id)) continue;
  await make(id, spec);
}
