/**
 * An old bare bough for birds to sit on.
 *
 *   oldbough   a dead tree leaning over the water: a trunk, a long level limb
 *              and a few broken twigs, in real bark
 *
 * A crow does not stand on a garden stump to be looked at. It comes down on a
 * dead branch by the water, and so do a parrot and an owl: the photograph
 * every one of us has of them is a bird on a bough against the sky. No tree in
 * the library has a limb where a lesson needs one, at the height of a seated
 * child's eyes, so this one is grown to order.
 *
 * Each limb is a line of points with a thickness at each, given by the land's
 * plan so that the bird's feet and the top of the bough agree. The bark is
 * painted here once: ridges running along the limb, dark in the cracks, and
 * its own relief map so the low sun catches them.
 *
 * One mesh, one drawing instruction, about 2,500 triangles.
 */

import { seeded } from './random.js';

const W = 256, H = 512;
let maps = null;

/** The bark: a picture of its colour and a map of its relief, both from one set of ridges. */
function bark() {
  if (maps) return maps;
  const random = seeded(33);
  // Ridges: lines that run up the limb and wander, each with its own depth. The sums wrap at every edge.
  const waves = [];
  for (let i = 0; i < 26; i += 1) {
    const across = 2 + Math.floor(random() * 15);
    waves.push({ u: across, v: Math.floor((random() - 0.5) * 5), a: 1 / across ** 0.55, p: random() * 6.283, bend: 0.25 + random() * 0.55, q: random() * 6.283, w: 1 + Math.floor(random() * 4) });
  }
  const high = new Float32Array(W * H);
  let least = Infinity, most = -Infinity;
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const u = (x / W) * 6.283185, v = (y / H) * 6.283185;
      let h = 0;
      for (const w of waves) h += w.a * (1 - Math.abs(Math.sin(u * w.u * 0.5 * 2 + v * w.v + w.p + w.bend * Math.sin(v * w.w + w.q) * 2)) * 1.7);
      // Plates: cracks across the ridges.
      h -= 0.9 * Math.max(0, Math.sin(v * 9 + 3 * Math.sin(u * 3 + 1)) - 0.82) * 4;
      high[y * W + x] = h;
      least = Math.min(least, h); most = Math.max(most, h);
    }
  }
  const colour = new Uint8Array(W * H * 4), relief = new Uint8Array(W * H * 4);
  const dark = [46, 36, 28], mid = [112, 94, 76], pale = [176, 160, 138];
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const o = (y * W + x) * 4;
      const h = (high[y * W + x] - least) / (most - least);
      const t = Math.min(1, Math.max(0, (h - 0.2) / 0.65));
      const from = t < 0.5 ? dark : mid, to = t < 0.5 ? mid : pale, k = t < 0.5 ? t * 2 : t * 2 - 1;
      const speck = 0.92 + random() * 0.16;
      for (let c = 0; c < 3; c += 1) colour[o + c] = Math.min(255, (from[c] + (to[c] - from[c]) * k) * speck);
      colour[o + 3] = 255;
      const dx = high[y * W + ((x + 1) % W)] - high[y * W + ((x + W - 1) % W)];
      const dy = high[((y + 1) % H) * W + x] - high[((y + H - 1) % H) * W + x];
      const nx = -dx * 1.5, ny = -dy * 1.5, len = Math.hypot(nx, ny, 1);
      relief[o] = 127.5 + (nx / len) * 127.5; relief[o + 1] = 127.5 + (ny / len) * 127.5; relief[o + 2] = 127.5 + 127.5 / len; relief[o + 3] = 255;
    }
  }
  const texture = (data, space) => {
    const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    if (space) t.colorSpace = space;
    t.needsUpdate = true;
    return t;
  };
  maps = { colour: texture(colour, THREE.SRGBColorSpace), relief: texture(relief) };
  return maps;
}

/**
 * One limb as a skin: rings of corners round a smooth line through its
 * points. Not round: a bough has knuckles and flats, the same on every
 * headset. Both ends are closed.
 */
function limb(points, seed) {
  const random = seeded(seed);
  const line = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'centripetal');
  const long = line.getLength();
  const thickest = Math.max(...points.map((p) => p[3]));
  const RINGS = Math.max(6, Math.round(long / 0.13)), ROUND = thickest > 0.06 ? 12 : 7;
  const frames = line.computeFrenetFrames(RINGS, false);
  const lumps = Array.from({ length: 5 }, () => ({ a: 1 + Math.floor(random() * 3), s: 1.5 + random() * 4, p: random() * 6.28, h: 0.03 + random() * 0.05 }));
  const position = [], uv = [], index = [];
  const at = new THREE.Vector3();
  const thick = (u) => {
    const k = u * (points.length - 1), i = Math.min(points.length - 2, Math.floor(k));
    return points[i][3] + (points[i + 1][3] - points[i][3]) * (k - i);
  };
  for (let r = 0; r <= RINGS; r += 1) {
    const u = r / RINGS;
    line.getPoint(u, at);
    const R = thick(u);
    const N = frames.normals[r], B = frames.binormals[r];
    for (let k = 0; k <= ROUND; k += 1) {
      const a = (k / ROUND) * Math.PI * 2;
      let wide = 1;
      for (const l of lumps) wide += l.h * Math.sin(a * l.a + u * long * l.s + l.p);
      const c = Math.cos(a) * R * wide, s = Math.sin(a) * R * wide;
      position.push(at.x + N.x * c + B.x * s, at.y + N.y * c + B.y * s, at.z + N.z * c + B.z * s);
      uv.push((k / ROUND) * Math.max(1, Math.round(thickest / 0.09)), (u * long) / 0.75);
    }
  }
  const row = ROUND + 1;
  for (let r = 0; r < RINGS; r += 1) for (let k = 0; k < ROUND; k += 1) {
    const a = r * row + k, b = a + row;
    index.push(a, b, a + 1, b, b + 1, a + 1);
  }
  // The broken ends.
  for (const [r, flip] of [[0, true], [RINGS, false]]) {
    const middle = position.length / 3;
    line.getPoint(r / RINGS, at);
    position.push(at.x, at.y, at.z); uv.push(0.5, 0.5);
    for (let k = 0; k < ROUND; k += 1) {
      const a = r * row + k;
      index.push(...(flip ? [middle, a, a + 1] : [middle, a + 1, a]));
    }
  }
  return { position, uv, index };
}

AFRAME.registerComponent('oldbough', {
  schema: {
    /** The limbs, each a line of "x y z thickness" in metres from the entity, points parted by commas and limbs by bars. */
    limbs: { type: 'string' },
    tint: { type: 'color', default: '#ffffff' },
    /** A colour the bark is warmed with, as if lit from within: a living brown tree and not a dead black one. Black (the default) leaves it as it is. */
    warm: { type: 'color', default: '#000000' },
    seed: { type: 'int', default: 5 },
  },

  init() {
    const position = [], uv = [], index = [];
    this.data.limbs.split('|').forEach((text, n) => {
      const points = text.split(',').map((p) => p.trim().split(/\s+/).map(Number));
      const one = limb(points, this.data.seed + n * 7);
      const first = position.length / 3;
      position.push(...one.position); uv.push(...one.uv); index.push(...one.index.map((i) => i + first));
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    const { colour, relief } = bark();
    this.material = new THREE.MeshStandardMaterial({ map: colour, normalMap: relief, normalScale: new THREE.Vector2(0.9, 0.9), color: this.data.tint, emissive: this.data.warm, roughness: 0.95, metalness: 0 });
    this.el.setObject3D('mesh', new THREE.Mesh(geometry, this.material));
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.material?.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* --------------------------------------------------------------------- grain */

/**
 * Grain thrown down for the pigeons: seeds lying about on the ground, thick in
 * the middle and thin at the edges. Pigeons that peck at bare earth are only
 * nodding. One batch.
 */
AFRAME.registerComponent('grain', {
  schema: {
    count: { type: 'int', default: 80 },
    width: { type: 'number', default: 2.5 },
    depth: { type: 'number', default: 1 },
    color: { type: 'color', default: '#e9c46a' },
    seed: { type: 'int', default: 1 },
  },

  init() {
    const { count, width, depth, color, seed } = this.data;
    const random = seeded(seed);
    const mesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.016, 6, 5).scale(1.35, 0.62, 0.85),
      new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0 }),
      count,
    );
    const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), tint = new THREE.Color();
    for (let i = 0; i < count; i += 1) {
      const a = random() * Math.PI * 2, r = random() ** 0.8;
      p.set((Math.cos(a) * r * width) / 2, 0, (Math.sin(a) * r * depth) / 2);
      mesh.setMatrixAt(i, m.compose(p, q.setFromAxisAngle(up, random() * 6.28), s.setScalar(0.8 + random() * 0.6)));
      mesh.setColorAt(i, tint.setScalar(0.75 + random() * 0.3));
    }
    mesh.userData.castShadow = false;
    this.el.setObject3D('mesh', mesh);
  },

  remove() {
    const mesh = this.el.getObject3D('mesh');
    mesh?.geometry.dispose();
    mesh?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});
