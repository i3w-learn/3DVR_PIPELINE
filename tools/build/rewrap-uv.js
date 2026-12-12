#!/usr/bin/env node
/**
 * Bring a downloaded model's picture mapping back near zero.
 *
 *   node tools/build/rewrap-uv.js <copy of the download>/scene.gltf raw/<id>/scene.gltf
 *   npm run -s content:std <id>
 *
 * Every corner of a model says which point of its picture it shows, as two
 * numbers. A wall that repeats a brick picture ten times has numbers from 0
 * to 10, which is fine. But some downloads carry a few faces mapped hundreds
 * of repeats away (the five-floor block of flats, realflatsfive, had three
 * such faces at -790 and +466). The converter squeezes those numbers on to a
 * grid to make the file small, and the grid is laid over the whole range: with
 * a range of 1,250 its steps are a third of a picture wide, and every wall of
 * the building came out with its windows smeared sideways.
 *
 * So, one triangle at a time: a triangle a whole number of repeats away from
 * zero is moved back by that whole number (it shows exactly the same piece of
 * picture), and a triangle stretched over more than four repeats, which was
 * never showing anything sensible, is given one point of the picture. The
 * second and third mappings, which nothing here draws with, are dropped.
 *
 * Read from a COPY of the download and write into raw/<id>/: the pictures are
 * written again beside the new file, and reading and writing the same folder
 * would overwrite what is being read.
 */

import { NodeIO } from '@gltf-transform/core';
import { unweld } from '@gltf-transform/functions';

const [from, to] = process.argv.slice(2);
if (!from || !to) {
  console.error('usage: node tools/build/rewrap-uv.js <copy>/scene.gltf raw/<id>/scene.gltf');
  process.exit(1);
}

const io = new NodeIO();
const document = await io.read(from);
// Corners are shared between triangles; each triangle needs its own to be moved on its own.
await document.transform(unweld());

let moved = 0;
let flattened = 0;
for (const mesh of document.getRoot().listMeshes()) {
  for (const primitive of mesh.listPrimitives()) {
    for (const spare of ['TEXCOORD_1', 'TEXCOORD_2']) {
      if (primitive.getAttribute(spare)) primitive.setAttribute(spare, null);
    }
    const uv = primitive.getAttribute('TEXCOORD_0');
    if (!uv) continue;

    const array = uv.getArray().slice();
    const index = primitive.getIndices()?.getArray();
    const corners = index ? index.length : uv.getCount();
    const corner = (k) => (index ? index[k] : k);

    for (let t = 0; t < corners; t += 3) {
      const three = [corner(t), corner(t + 1), corner(t + 2)];
      const us = three.map((i) => array[i * 2]);
      const vs = three.map((i) => array[i * 2 + 1]);
      const span = Math.max(Math.max(...us) - Math.min(...us), Math.max(...vs) - Math.min(...vs));

      if (span > 4) {
        const u = us[0] - Math.floor(us[0]);
        const v = vs[0] - Math.floor(vs[0]);
        for (const i of three) { array[i * 2] = u; array[i * 2 + 1] = v; }
        flattened += 1;
      } else {
        const du = Math.floor(Math.min(...us));
        const dv = Math.floor(Math.min(...vs));
        if (du || dv) moved += 1;
        for (const i of three) { array[i * 2] -= du; array[i * 2 + 1] -= dv; }
      }
    }
    uv.setArray(array);
  }
}

await io.write(to, document);
console.log(`${to}: ${moved} triangles moved back, ${flattened} flattened`);
