#!/usr/bin/env node
/**
 * Open the gate and the door: make an OPEN copy of each downloaded model.
 *
 *   node tools/build/swingopen.js     writes raw/realwoodgateopen.glb and raw/realdooropen.glb
 *   npm run content:std realwoodgateopen realdooropen && npm run content:library
 *
 * The "open and closed" lesson (tools/build/openclose.js) shows a gate shut
 * and the same gate open, then a door shut and the same door open. A
 * downloaded model is one thing in one pose, so the open ones are made here
 * from the closed ones:
 *
 * - The gate (raw/realwoodgate, "Wooden gate" by adam127, CC-BY) is one mesh
 *   of twenty-four loose pieces: two posts, a little roof, two leaves, their
 *   hinges and a bar across both. Each leaf, with its hinges and its bracket,
 *   is turned about its own post; the bar that holds the two shut is taken
 *   away, as it is when a gate is opened.
 * - The door (raw/realdoor, "Wooden door" by HASSAN, CC-BY) is a leaf in a
 *   frame, the two as separate parts. The leaf, with its handles and hinges,
 *   is turned about its hinge edge; the frame is left alone.
 *
 * Both are written as plain models. The records beside them credit the same
 * makers: these are their models, opened.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

import { RAW_DIR, ROOT } from '../lib/paths.js';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const radians = (degrees) => (degrees * Math.PI) / 180;

/** A point (or, with `w` 0, a direction) taken through a node's own place in the model. */
const through = (m, [x, y, z], w = 1) => [
  m[0] * x + m[4] * y + m[8] * z + m[12] * w,
  m[1] * x + m[5] * y + m[9] * z + m[13] * w,
  m[2] * x + m[6] * y + m[10] * z + m[14] * w,
];

/**
 * Take a mesh node out of whatever it hangs from and write its corners where
 * they really are, so that they can be moved by plain sums. Gives back the
 * corners, which piece each belongs to, and a way to write them home.
 */
function unpacked(doc, node) {
  const world = node.getWorldMatrix();
  const prim = node.getMesh().listPrimitives()[0];
  const position = prim.getAttribute('POSITION');
  const normal = prim.getAttribute('NORMAL');
  const count = position.getCount();
  const points = [], normals = [];
  for (let i = 0; i < count; i += 1) {
    points.push(through(world, position.getElement(i, [])));
    if (normal) {
      const n = through(world, normal.getElement(i, []), 0);
      const long = Math.hypot(...n) || 1;
      normals.push(n.map((v) => v / long));
    }
  }

  // Which loose piece each corner is in: corners in the same place are one corner, and a triangle joins its three.
  const first = new Map();
  const same = points.map((p, i) => {
    const key = p.map((v) => v.toFixed(4)).join(',');
    if (!first.has(key)) first.set(key, i);
    return first.get(key);
  });
  const parent = points.map((_, i) => i);
  const find = (a) => (parent[a] === a ? a : (parent[a] = find(parent[a])));
  const join = (a, b) => { parent[find(a)] = find(b); };
  same.forEach((to, i) => join(i, to));
  const index = prim.getIndices().getArray();
  for (let t = 0; t < index.length; t += 3) { join(index[t], index[t + 1]); join(index[t], index[t + 2]); }

  const pieces = new Map();
  points.forEach((p, i) => {
    const key = find(i);
    if (!pieces.has(key)) pieces.set(key, { corners: [], min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
    const piece = pieces.get(key);
    piece.corners.push(i);
    for (let k = 0; k < 3; k += 1) { piece.min[k] = Math.min(piece.min[k], p[k]); piece.max[k] = Math.max(piece.max[k], p[k]); }
  });

  const home = () => {
    points.forEach((p, i) => {
      position.setElement(i, p);
      if (normal) normal.setElement(i, normals[i]);
    });
    // The corners are now where they stand in the model, so the node hangs from the scene itself and moves nothing.
    const scene = doc.getRoot().listScenes()[0];
    scene.addChild(node);
    node.setMatrix(IDENTITY);
  };

  return { prim, points, normals, pieces: [...pieces.values()], home };
}

/** Turn the corners of `piece` by `degrees` about the upright line through `x`, `z`. */
function swing({ points, normals }, piece, x, z, degrees) {
  const [cos, sin] = [Math.cos(radians(degrees)), Math.sin(radians(degrees))];
  for (const i of piece.corners) {
    const [px, py, pz] = points[i];
    points[i] = [x + (px - x) * cos + (pz - z) * sin, py, z - (px - x) * sin + (pz - z) * cos];
    if (normals.length) {
      const [nx, ny, nz] = normals[i];
      normals[i] = [nx * cos + nz * sin, ny, -nx * sin + nz * cos];
    }
  }
}

/** Take a piece out of the model: its triangles are no longer drawn. */
function without(prim, piece) {
  const gone = new Set(piece.corners);
  const index = prim.getIndices();
  const kept = [];
  const all = index.getArray();
  for (let t = 0; t < all.length; t += 3) if (!gone.has(all[t])) kept.push(all[t], all[t + 1], all[t + 2]);
  index.setArray(new all.constructor(kept));
}

async function record(id, from, note) {
  const source = JSON.parse(await fs.readFile(path.join(RAW_DIR, `${from}.meta.json`), 'utf8'));
  const made = { ...source, id, madeFrom: from, note };
  await fs.writeFile(path.join(RAW_DIR, `${id}.meta.json`), `${JSON.stringify(made, null, 2)}\n`);
}

/* ---------------------------------------------------------------- the gate */
{
  /** How far each leaf is swung back, in degrees: wide enough to walk through, and not so far that a leaf is seen edge on. */
  const OPEN = 72;

  const doc = await io.read(path.join(RAW_DIR, 'realwoodgate', 'scene.gltf'));
  const node = doc.getRoot().listNodes().find((one) => one.getMesh());
  const gate = unpacked(doc, node);

  // In the model as it stands: y is up, z runs across the gate, and the side with the bar is +x.
  const posts = gate.pieces.filter((p) => p.max[1] - p.min[1] > 0.7 && p.max[2] - p.min[2] < 0.1);
  if (posts.length !== 2) throw new Error(`expected the gate's two posts, found ${posts.length}`);
  const roofFoot = Math.max(...posts.map((p) => p.max[1])) - 0.05;
  // Everything between the posts and under the roof moves: leaves, hinges, brackets, and the bar.
  const moving = gate.pieces.filter((p) => !posts.includes(p) && p.max[1] < roofFoot);
  const bar = moving.filter((p) => p.min[2] < -0.1 && p.max[2] > 0.1);
  if (bar.length !== 1) throw new Error(`expected one bar across the two leaves, found ${bar.length}`);
  const leaves = moving.filter((p) => !bar.includes(p));
  if (leaves.length !== 8) throw new Error(`expected two leaves with two hinges and a bracket each, found ${leaves.length} pieces`);

  for (const side of [-1, 1]) {
    const mine = leaves.filter((p) => Math.sign((p.min[2] + p.max[2]) / 2) === side);
    const leaf = mine.reduce((a, b) => (b.corners.length > a.corners.length ? b : a));
    // The hinge line: the leaf's outer edge, in the middle of its thickness.
    const z = side < 0 ? leaf.min[2] : leaf.max[2];
    const x = (leaf.min[0] + leaf.max[0]) / 2;
    // Both leaves swing the same way, away from the side the bar is on.
    for (const piece of mine) swing(gate, piece, x, z, side * OPEN);
  }
  without(gate.prim, bar[0]);
  gate.home();

  await io.write(path.join(RAW_DIR, 'realwoodgateopen.glb'), doc);
  await record('realwoodgateopen', 'realwoodgate', `The same gate with its two leaves swung ${OPEN} degrees open and the bar taken off, by tools/build/swingopen.js.`);
  console.log(`${path.relative(ROOT, path.join(RAW_DIR, 'realwoodgateopen.glb'))}: both leaves open ${OPEN}°`);
}

/* ---------------------------------------------------------------- the door */
{
  /** How far the leaf is swung, in degrees. */
  const OPEN = 70;

  const doc = await io.read(path.join(RAW_DIR, 'realdoor', 'scene.gltf'));
  const nodes = doc.getRoot().listNodes().filter((one) => one.getMesh());
  // The leaf is the part with handles and hinges on it: seven loose pieces. The frame is one.
  const parts = nodes.map((node) => ({ node, ...unpacked(doc, node) }));
  const leaf = parts.find((part) => part.pieces.length > 1);
  if (!leaf || parts.length !== 2) throw new Error('expected the door to be a leaf and a frame');

  // In the model as it stands: y is up, x runs across the door, and the hinges are at the +x edge on the +z face.
  const panel = leaf.pieces.reduce((a, b) => (b.corners.length > a.corners.length && b.max[1] - b.min[1] > 3 ? b : a), leaf.pieces.find((p) => p.max[1] - p.min[1] > 3));
  const hinges = leaf.pieces.filter((p) => p !== panel && p.min[0] > panel.max[0] - 0.2);
  if (hinges.length !== 2) throw new Error(`expected two hinges at the door's edge, found ${hinges.length}`);
  const x = (Math.min(...hinges.map((h) => h.min[0])) + Math.max(...hinges.map((h) => h.max[0]))) / 2;
  const z = panel.max[2];
  for (const piece of leaf.pieces) swing(leaf, piece, x, z, OPEN);
  leaf.home();

  await io.write(path.join(RAW_DIR, 'realdooropen.glb'), doc);
  await record('realdooropen', 'realdoor', `The same door with its leaf swung ${OPEN} degrees open in its frame, by tools/build/swingopen.js.`);
  console.log(`${path.relative(ROOT, path.join(RAW_DIR, 'realdooropen.glb'))}: leaf open ${OPEN}°`);
}
