/**
 * The hunters' net in the story of the lion and the mouse.
 *
 * The story (tools/build/storylion.js) turns on two things a child must SEE:
 * the net comes down on the lion and holds him, and the little mouse's bites
 * open a hole in it. So the net is a dome of knotted rope over the lion, its
 * hem weighted with stones, its rope going up into the tree; each bite takes
 * a few more strands away at the very second the mouse's teeth close; and at
 * the end it falls slack and slides off him.
 *
 * - `lionnet`  `long`, `wide` and `high` are the dome's half-length (along the
 *              lion), half-width and height, in metres; its origin is the
 *              middle of its hem, on the ground, and the entity's own turn
 *              lines it up with the lion.
 *              `drop`  second of the step it falls from the tree (-1: already down).
 *              `bites` seconds the mouse's teeth cut strands; `had` bites done before.
 *              `hole`  where on the hem the hole is: degrees round from the front
 *                      (the lion's nose end, +z), and how high up, 0 to 1.
 *              `slack` second it falls slack and slides off (-1: never).
 *              `heave` seconds the lion struggles: the net jerks with him.
 *
 * Runs on the lesson's clock (lesson-seconds.js), so every headset sees the
 * same strand part at the same moment and Pause holds it. Nothing here
 * remembers anything from frame to frame.
 */

import { stepSeconds } from './lesson-seconds.js';

const list = (text) => String(text ?? '').split(',').map((s) => s.trim()).filter(Boolean).map(Number).filter(Number.isFinite);
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };

/** Knots round the dome, and rows of knots up it. */
const ROUND = 30;
const UP = 8;
/** How thick the rope is. */
const ROPE = 0.008;
/** How many strands each bite cuts. */
const PER_BITE = 6;

/** A point on the dome: `a` round from the front (radians), `u` from the hem (0) to the top (1). */
function domePoint(a, u, d) {
  // Rounder in the shoulder than a ball: rope lies over a body and falls straight at the sides.
  const lift = Math.sin(u * Math.PI / 2);
  const out = Math.cos(u * Math.PI / 2) ** 0.6;
  return new THREE.Vector3(Math.sin(a) * d.wide * out, d.high * lift, Math.cos(a) * d.long * out);
}

AFRAME.registerComponent('lionnet', {
  schema: {
    long: { type: 'number', default: 1.4 },
    wide: { type: 'number', default: 0.75 },
    high: { type: 'number', default: 0.85 },
    drop: { type: 'number', default: -1 },
    bites: { type: 'string', default: '' },
    had: { type: 'int', default: 0 },
    hole: { type: 'string', default: '50 0.3' },
    slack: { type: 'number', default: -1 },
    heave: { type: 'string', default: '' },
    rope: { type: 'number', default: 7 },
  },

  init() {
    const d = this.data;
    this.bites = list(d.bites);
    this.heaves = list(d.heave);
    const [holeA, holeU] = String(d.hole).split(/\s+/).map(Number);
    const holeAt = domePoint((holeA * Math.PI) / 180, holeU, d);

    // Every strand: the mesh of a real net is diamonds, each knot tied to the two
    // knots above it on either side; and a hem rope round the bottom.
    const strands = [];
    const knot = (i, j) => domePoint((i / ROUND) * Math.PI * 2, j / UP, d);
    for (let i = 0; i < ROUND; i += 1) {
      for (let j = 0; j < UP; j += 1) {
        strands.push([knot(i, j), knot(i + 1, j + 1)]);
        strands.push([knot(i, j), knot(i - 1, j + 1)]);
      }
      strands.push([knot(i, 0), knot(i + 1, 0)]); // the hem
    }
    // Which strands the bites cut: the nearest to the hole first.
    const order = strands.map((s, k) => [k, s[0].clone().add(s[1]).multiplyScalar(0.5).distanceTo(holeAt)]).sort((x, y) => x[1] - y[1]).map(([k]) => k);
    this.cutOrder = order;

    const rope = new THREE.MeshStandardMaterial({ color: '#9c8460', roughness: 0.95 });
    const unit = new THREE.CylinderGeometry(ROPE, ROPE, 1, 5, 1, true);
    unit.translate(0, 0.5, 0);
    const mesh = new THREE.InstancedMesh(unit, rope, strands.length);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.strands = strands;
    this.mesh = mesh;

    // The stones on the hem that hold it down, and the rope up into the tree.
    const group = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({ color: '#6a6258', roughness: 0.9 });
    const stoneGeo = new THREE.IcosahedronGeometry(0.045, 0);
    for (let i = 0; i < ROUND; i += 2) {
      const s = new THREE.Mesh(stoneGeo, stone);
      s.position.copy(domePoint((i / ROUND) * Math.PI * 2, 0, d));
      s.position.y = 0.03;
      s.castShadow = true;
      group.add(s);
    }
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, d.rope, 5, 1, true), rope);
    line.position.y = d.high + d.rope / 2;
    line.castShadow = true;
    this.line = line;
    group.add(line);

    this.inner = new THREE.Group();
    this.inner.add(mesh, group);
    const outer = new THREE.Group();
    outer.add(this.inner);
    this.el.setObject3D('mesh', outer);
    this.matrix = new THREE.Matrix4();
    this.up = new THREE.Vector3(0, 1, 0);
    this.lastCut = -1;
    this.place(0);
    this.tick();
  },

  /** Lay the strands, with the first `cut` of them gone. */
  place(cut) {
    const gone = new Set(this.cutOrder.slice(0, cut));
    const q = new THREE.Quaternion();
    const dir = new THREE.Vector3();
    const s = new THREE.Vector3();
    this.strands.forEach(([a, b], k) => {
      dir.subVectors(b, a);
      const length = dir.length();
      q.setFromUnitVectors(this.up, dir.normalize());
      s.set(1, gone.has(k) ? 0 : length, 1);
      if (gone.has(k)) s.set(0, 0, 0);
      this.matrix.compose(a, q, s);
      this.mesh.setMatrixAt(k, this.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  },

  tick() {
    const d = this.data;
    const t = stepSeconds();

    // Bites: each cuts a few more strands at its second, with a little twitch of the net.
    const done = this.bites.filter((b) => t >= b).length;
    const cut = (d.had + done) * PER_BITE;
    if (cut !== this.lastCut) { this.place(cut); this.lastCut = cut; }
    const lastBite = this.bites.filter((b) => t >= b).pop();
    const twitch = lastBite !== undefined && t - lastBite < 0.25 ? Math.sin((t - lastBite) * 60) * 0.006 : 0;

    // The drop: gathered up in the tree, then down over him in under a second, with a small bounce.
    let y = 0, gather = 1;
    if (d.drop >= 0) {
      const k = (t - d.drop) / 0.7;
      if (k < 0) { y = 4.2; gather = 0.25; }
      else if (k < 1) { const e = k * k; y = 4.2 * (1 - e); gather = 0.25 + 0.75 * smooth(k * 1.4); }
      else { const b = t - d.drop - 0.7; y = Math.max(0, Math.sin(b * 12) * 0.05 * Math.exp(-b * 6)); }
    }

    // The lion heaves against it: it lifts and settles with him.
    let heave = 0;
    for (const h of this.heaves) { const k = t - h; if (k >= 0 && k < 0.9) heave = Math.max(heave, Math.sin((k / 0.9) * Math.PI) * 0.09); }

    // Slack: it sags flat and slides off to his side.
    let flat = 1, slide = 0;
    if (d.slack >= 0) { const k = smooth((t - d.slack) / 1.2); flat = 1 - 0.85 * k; slide = -0.9 * k; } // away from the child, off his far side

    this.inner.position.set(slide, y + heave + twitch, 0);
    this.inner.scale.set(gather, flat * (gather < 1 ? 1.6 - 0.6 * gather : 1), gather);
    // The rope it hung by: seen only while it hangs and falls; once down, it lies cut loose on him.
    this.line.visible = d.drop >= 0 && t < d.drop + 0.7;
  },

  remove() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.el.removeObject3D('mesh');
  },
});
