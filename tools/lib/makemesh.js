/**
 * Make a model out of plain shapes, for the things no free model shows
 * right: the Indian coins and notes, and a kirana shop with no brand on it
 * (tools/build/rupees.js, tools/build/kiranashop.js).
 *
 * A `Part` gathers boxes, discs and tubes that share one material; `write`
 * puts the parts into one .glb, each with its material and, if it has one,
 * its picture (drawn from SVG by sharp). Every model is built with its front
 * facing +z, its base on y = 0, in metres.
 */

import fs from 'node:fs/promises';

import { Document, NodeIO } from '@gltf-transform/core';
import sharp from 'sharp';

/** The shapes of one material. */
export class Part {
  constructor(material) {
    this.material = material;
    this.pos = []; this.nor = []; this.uv = []; this.idx = [];
  }

  vertex(p, n, uv) {
    this.pos.push(...p); this.nor.push(...n); this.uv.push(...uv);
    return this.pos.length / 3 - 1;
  }

  /** A four-cornered face: corners in order round it, seen from the side it faces. `uv` is [u0, v0, u1, v1] over it. */
  quad(a, b, c, d, n, uv = [0, 0, 1, 1]) {
    const [u0, v0, u1, v1] = uv;
    const i = this.vertex(a, n, [u0, v1]);
    this.vertex(b, n, [u1, v1]);
    this.vertex(c, n, [u1, v0]);
    this.vertex(d, n, [u0, v0]);
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    return this;
  }

  /**
   * A box from its middle and its size. `faces` gives a picture rectangle
   * for a face by name (front, back, left, right, top, bottom); a face not
   * named takes the whole picture, and `skip` leaves faces out.
   */
  box([x, y, z], [w, h, d], faces = {}, skip = []) {
    const [a, b, c] = [w / 2, h / 2, d / 2];
    const P = (sx, sy, sz) => [x + sx * a, y + sy * b, z + sz * c];
    const all = {
      front: [P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), [0, 0, 1]],
      back: [P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), [0, 0, -1]],
      right: [P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), [1, 0, 0]],
      left: [P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), [-1, 0, 0]],
      top: [P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), [0, 1, 0]],
      bottom: [P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), [0, -1, 0]],
    };
    for (const [name, [p, q, r, s, n]] of Object.entries(all)) {
      if (skip.includes(name)) continue;
      this.quad(p, q, r, s, n, faces[name] ?? faces.all ?? [0, 0, 1, 1]);
    }
    return this;
  }

  /**
   * A tube along an axis ('x', 'y' or 'z'), from its middle, with its two
   * ends shut by discs. The ends take the picture as a round label (the
   * picture's middle at the disc's middle); the side wraps `side` round once.
   */
  tube(axis, [x, y, z], radius, length, { segments = 40, side = [0, 0, 1, 1], ends = true, end = [0, 0, 1, 1], mirrorBack = true } = {}) {
    // Local frame: `along` is the axis; `u`, `v` span the end disc, chosen so an end facing +z reads upright.
    const frames = {
      z: { along: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
      y: { along: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
      x: { along: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
    };
    const { along, u, v } = frames[axis];
    const at = (k, cu, cv) => [0, 1, 2].map((i) => [x, y, z][i] + along[i] * k + u[i] * cu + v[i] * cv);
    const half = length / 2;
    const [s0, t0, s1, t1] = side;
    for (let i = 0; i < segments; i += 1) {
      const a0 = (i / segments) * Math.PI * 2, a1 = ((i + 1) / segments) * Math.PI * 2;
      const c0 = Math.cos(a0), n0 = Math.sin(a0), c1 = Math.cos(a1), n1 = Math.sin(a1);
      const base = this.pos.length / 3;
      const nA = [0, 1, 2].map((k) => u[k] * c0 + v[k] * n0), nB = [0, 1, 2].map((k) => u[k] * c1 + v[k] * n1);
      const ua = s0 + (s1 - s0) * (i / segments), ub = s0 + (s1 - s0) * ((i + 1) / segments);
      this.vertex(at(-half, radius * c0, radius * n0), nA, [ua, t1]);
      this.vertex(at(-half, radius * c1, radius * n1), nB, [ub, t1]);
      this.vertex(at(half, radius * c1, radius * n1), nB, [ub, t0]);
      this.vertex(at(half, radius * c0, radius * n0), nA, [ua, t0]);
      // Wound so the outside faces out.
      this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    if (!ends) return this;
    const [e0, f0, e1, f1] = end;
    const disc = (k, sign) => {
      const n = along.map((c) => c * sign);
      const mid = this.vertex(at(k, 0, 0), n, [(e0 + e1) / 2, (f0 + f1) / 2]);
      for (let i = 0; i <= segments; i += 1) {
        const a = (i / segments) * Math.PI * 2;
        const cu = Math.cos(a), cv = Math.sin(a);
        // The back end is seen from behind: mirror it so its picture still reads.
        const uu = sign > 0 || !mirrorBack ? cu : -cu;
        this.vertex(at(k, radius * cu, radius * cv), n, [e0 + (e1 - e0) * (0.5 + uu / 2), f0 + (f1 - f0) * (0.5 - cv / 2)]);
      }
      for (let i = 0; i < segments; i += 1) {
        if (sign > 0) this.idx.push(mid, mid + 1 + i, mid + 2 + i);
        else this.idx.push(mid, mid + 2 + i, mid + 1 + i);
      }
    };
    disc(half, 1);
    disc(-half, -1);
    return this;
  }
}

/** A picture from SVG text, as PNG bytes. */
export async function picture(svg) {
  return sharp(Buffer.from(svg)).png().toBuffer();
}

/**
 * A height picture (white is high) turned into a normal map, so drawn
 * lettering stands up off a coin in the sun. `strength` is how steep.
 */
export async function bumps(svg, strength = 4) {
  const { data, info } = await sharp(Buffer.from(svg)).greyscale().blur(1.2).raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const out = Buffer.alloc(width * height * 3);
  const h = (x, y) => data[Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))] / 255;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const dx = (h(x + 1, y) - h(x - 1, y)) * strength;
      const dy = (h(x, y + 1) - h(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * width + x) * 3;
      out[i] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      out[i + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      out[i + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
    }
  }
  return sharp(out, { raw: { width, height, channels: 3 } }).png().toBuffer();
}

/**
 * Write the parts as one .glb. A material is
 * { name, color: [r, g, b, a] (linear), metal, rough, map, normal, transparent, both }.
 */
export async function write(file, parts) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene();
  const node = doc.createNode('model');
  scene.addChild(node);
  const mesh = doc.createMesh('model');
  node.setMesh(mesh);
  const textures = new Map();
  const texture = (bytes, name) => {
    if (!textures.has(bytes)) textures.set(bytes, doc.createTexture(name).setImage(bytes).setMimeType('image/png'));
    return textures.get(bytes);
  };
  for (const part of parts) {
    if (!part.idx.length) continue;
    const m = part.material;
    const material = doc.createMaterial(m.name)
      .setBaseColorFactor(m.color ?? [1, 1, 1, 1])
      .setMetallicFactor(m.metal ?? 0)
      .setRoughnessFactor(m.rough ?? 0.8)
      .setDoubleSided(Boolean(m.both));
    if (m.map) material.setBaseColorTexture(texture(m.map, `${m.name}-colour`));
    if (m.normal) material.setNormalTexture(texture(m.normal, `${m.name}-bumps`));
    if (m.transparent) material.setAlphaMode('BLEND');
    const acc = (array, type) => doc.createAccessor().setArray(array).setType(type).setBuffer(buffer);
    const prim = doc.createPrimitive()
      .setAttribute('POSITION', acc(new Float32Array(part.pos), 'VEC3'))
      .setAttribute('NORMAL', acc(new Float32Array(part.nor), 'VEC3'))
      .setAttribute('TEXCOORD_0', acc(new Float32Array(part.uv), 'VEC2'))
      .setIndices(acc(new Uint32Array(part.idx), 'SCALAR'))
      .setMaterial(material);
    mesh.addPrimitive(prim);
  }
  await new NodeIO().write(file, doc);
  return (await fs.stat(file)).size;
}

/** sRGB hex to the linear colour a model file keeps. */
export function linear(hex, alpha = 1) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return [...c, alpha];
}
