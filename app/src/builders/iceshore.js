/**
 * Ice for a penguin to live on.
 *
 *   icebergs   broken sea ice: blocks on the shore, flat floes on the water
 *              and tall bergs far out, all one batch of ice
 *
 * A penguin on a tree stump in a garden is a toy somebody put down. It lives
 * where the land is white and the sea is at its feet, and "the penguin cannot
 * fly" only means something when the child then sees what it does instead.
 *
 * A block of ice is a lump with flat faces where it has broken. So each is
 * worked out as that: what a handful of planes leave between them, white where it faces
 * the sky and blue-green down its broken sides, the way light comes through
 * old ice. The sun and the snow it stands on are the land's.
 */

import { seeded } from './random.js';

/** The part of a flat many-sided face that lies behind a plane (`n` · p <= far): the face cut along it. */
function cutFace(face, n, far) {
  const out = [];
  face.forEach((p, i) => {
    const q = face[(i + 1) % face.length];
    const a = p.dot(n) - far, b = q.dot(n) - far;
    if (a <= 1e-9) out.push(p);
    if ((a < -1e-9 && b > 1e-9) || (a > 1e-9 && b < -1e-9)) out.push(p.clone().lerp(q, a / (a - b)));
  });
  return out;
}

/**
 * One piece of ice, `wide`, `tall` and `deep` metres, as triangles with its
 * foot under the ground. It is what is left inside a handful of planes: each
 * plane starts as a great flat sheet and is cut down by all the others, so
 * every face is truly flat and every edge is a clean break.
 */
function lump(random, { wide, tall, deep, flat }) {
  const planes = [
    [new THREE.Vector3(0, -1, 0), 0.12],
    // The top: level on a floe; on a berg a broken slope, sometimes two that meet in a ridge.
    [new THREE.Vector3(flat ? 0 : (random() - 0.5) * 0.9, 1, flat ? 0 : (random() - 0.3) * 0.6).normalize(), flat ? 1 : 0.8 + random() * 0.14],
  ];
  if (!flat) planes.push([new THREE.Vector3((random() - 0.5) * 2.2, 1, 0.5 * random()).normalize(), 0.62 + random() * 0.22]);
  const cuts = flat ? 8 : 7;
  for (let i = 0; i < cuts; i += 1) {
    const around = ((i + random() * 0.85) / cuts) * Math.PI * 2;
    const tip = flat ? 0.1 : -0.1 + random() * 0.55;
    planes.push([new THREE.Vector3(Math.cos(around), tip, Math.sin(around)).normalize(), (flat ? 0.84 : 0.66) + random() * 0.28]);
  }
  const position = [];
  const u = new THREE.Vector3(), v = new THREE.Vector3();
  planes.forEach(([n, far], i) => {
    u.set(Math.abs(n.y) < 0.9 ? 0 : 1, Math.abs(n.y) < 0.9 ? 1 : 0, 0).cross(n).normalize();
    v.crossVectors(n, u);
    const middle = n.clone().multiplyScalar(far);
    let face = [[-9, -9], [9, -9], [9, 9], [-9, 9]].map(([a, b]) => middle.clone().addScaledVector(u, a).addScaledVector(v, b));
    planes.forEach(([m, other], k) => { if (k !== i && face.length) face = cutFace(face, m, other); });
    for (let k = 1; k + 1 < face.length; k += 1) for (const p of [face[0], face[k], face[k + 1]]) position.push(p.x * wide, p.y * tall, p.z * deep);
  });
  return position;
}

AFRAME.registerComponent('icebergs', {
  schema: {
    /** The pieces, each "x y z wide tall deep turn kind": metres and degrees, kind `b` a block or a berg, `f` a flat floe. Parted by commas. */
    pieces: { type: 'string' },
    seed: { type: 'int', default: 2 },
  },

  init() {
    const random = seeded(this.data.seed);
    const position = [], colour = [];
    const v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
    const snow = new THREE.Color('#fbfdff'), side = new THREE.Color('#bfe3ef'), deep = new THREE.Color('#62b7d2'), mixed = new THREE.Color();
    this.data.pieces.split(',').forEach((text) => {
      const [x, y, z, wide, tall, deepness, turn, kind] = text.trim().split(/\s+/);
      const own = lump(random, { wide: wide / 2, tall: Number(tall), deep: deepness / 2, flat: kind === 'f' });
      const spin = THREE.MathUtils.degToRad(Number(turn));
      for (let i = 0; i < own.length; i += 9) {
        a.fromArray(own, i); b.fromArray(own, i + 3); c.fromArray(own, i + 6);
        n.subVectors(b, a).cross(v.subVectors(c, a)).normalize();
        for (const corner of [a, b, c]) {
          // White on top; on the broken sides blue, and bluer towards the foot.
          const h = Math.min(1, Math.max(0, corner.y / Number(tall)));
          mixed.copy(deep).lerp(side, h ** 0.8).lerp(snow, THREE.MathUtils.smoothstep(n.y, 0.35, 0.8));
          colour.push(mixed.r, mixed.g, mixed.b);
          v.copy(corner).applyAxisAngle(up, spin);
          position.push(v.x + Number(x), v.y + Number(y), v.z + Number(z));
        }
      }
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
    geometry.computeVertexNormals();
    this.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0, emissive: '#6fc3dc', emissiveIntensity: 0.1 });
    this.el.setObject3D('mesh', new THREE.Mesh(geometry, this.material));
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.material?.dispose();
    this.el.removeObject3D('mesh');
  },
});
