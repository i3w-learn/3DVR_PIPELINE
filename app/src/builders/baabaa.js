/**
 * The sheep pen in a hill village, for the rhyme "Baa Baa Black Sheep"
 * (tools/build/rhymebaabaa.js), and what happens in it line by line.
 *
 *   drystone     a dry-stone wall: flat field stones stacked without mortar,
 *                each a shade off its neighbours, as hill villages pen their
 *                sheep. One mesh, worked out from a seed.
 *   baabaalife   the three bags of wool and the little boy down the lane:
 *                hello     the boy waves from his door down the lane;
 *                sheep     (the black sheep walks up: its own part, in the lesson);
 *                three     "three bags full!": three bags of wool pop up beside
 *                          the sheep, one, two, three;
 *                master    the first bag is lifted over the wall to the master;
 *                dame      the second to the dame;
 *                little    the third goes all the way down the lane to the
 *                          little boy, who holds out his hands for it and waves;
 *                together, bye   everything where it ended; the boy waves.
 *
 * As in treelife.js nothing here remembers anything: every frame asks "second
 * 3 of the step called `dame`: where is each bag?", so a paused lesson holds
 * still and thirty headsets agree.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { gaitOf, lookAt, stand, wave } from './people-moves.js';
import { graspAt, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place } from './terrain.js';
import { seeded } from './random.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const during = (t, from, to, soft = 0.35) => clamp01(Math.min((t - from) / soft, (to - t) / soft));

/* --------------------------------------------------------------- the wall */

AFRAME.registerComponent('drystone', {
  schema: {
    /** Metres along the entity's x, centred on it; how high; how thick at the foot. */
    length: { type: 'number', default: 6 },
    height: { type: 'number', default: 1 },
    thick: { type: 'number', default: 0.55 },
    /** The stone's colour, and a cap of flat stones laid on top (0: none). */
    color: { type: 'color', default: '#8d8576' },
    cap: { type: 'number', default: 1 },
    seed: { type: 'int', default: 1 },
  },

  init() {
    const { length, height, thick, color, cap, seed } = this.data;
    const random = seeded(seed);
    const base = new THREE.Color(color);
    const parts = [];
    // Flat field stones in low courses, as a dry-stone wall is laid: each
    // a slab, set a little crooked, its face a shade off its neighbours'.
    const courseHigh = 0.13;
    const courses = Math.max(1, Math.round(height / courseHigh));
    const slab = new THREE.BoxGeometry(1, 1, 1);
    for (let c = 0; c < courses; c += 1) {
      const y = c * (height / courses);
      // The wall leans in a little as it rises (it is thicker at the foot).
      const wide = thick * (1 - 0.3 * (c / courses));
      let x = -length / 2 + (c % 2 ? 0.14 : 0);
      while (x < length / 2) {
        const long = 0.22 + random() * 0.3;
        const high = (height / courses) * (0.85 + random() * 0.3);
        const shade = 0.68 + random() * 0.45;
        const tone = base.clone().multiplyScalar(shade);
        // A little warmer or cooler stone, here and there.
        tone.r *= 0.95 + random() * 0.12;
        tone.b *= 0.93 + random() * 0.1;
        const mid = Math.min(x + long / 2, length / 2 - long / 2 + 0.02);
        // Two faces of the wall: a stone showing on each side, a little uneven.
        for (const side of [-1, 1]) {
          parts.push({
            geometry: slab,
            matrix: place(mid, y + high / 2, side * (wide / 2 - 0.1) + (random() - 0.5) * 0.05, {
              ry: (random() - 0.5) * 0.14, rz: (random() - 0.5) * 0.16, sx: long * 0.96, sy: high, sz: 0.22 + random() * 0.06,
            }),
            color: `#${tone.getHexString()}`,
            shade: [0.7, 1.05],
          });
        }
        x += long;
      }
      // The rubble packed in the middle, so no daylight shows through the joints.
      parts.push({ geometry: slab, matrix: place(0, y + (height / courses) / 2, 0, { sx: length - 0.04, sy: height / courses, sz: Math.max(0.05, wide - 0.3) }), color: `#${base.clone().multiplyScalar(0.45).getHexString()}` });
    }
    if (cap) {
      // Flat capping stones laid across the top.
      let x = -length / 2;
      while (x < length / 2) {
        const long = 0.28 + random() * 0.22;
        const tone = base.clone().multiplyScalar(0.82 + random() * 0.35);
        parts.push({
          geometry: new THREE.BoxGeometry(1, 1, 1),
          matrix: place(Math.min(x + long / 2, length / 2 - 0.1), height + 0.04, (random() - 0.5) * 0.06, { ry: (random() - 0.5) * 0.2, rz: (random() - 0.5) * 0.12, sx: long * 0.95, sy: 0.09, sz: thick * 0.75 }),
          color: `#${tone.getHexString()}`,
          shade: [0.85, 1.05],
        });
        x += long;
      }
    }
    const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
    mesh.userData.castShadow = true;
    mesh.userData.receiveShadow = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.el.setObject3D('mesh', mesh);
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------ wool bags */

/**
 * A bag of wool: a jute sack, tied at the neck, with the white fleece
 * bulging out of its mouth. About 0.55 m tall: bigger than a real one would
 * be on a little sheep's back, so it can be counted from the wall.
 */
function woolBag(random) {
  const parts = [];
  const jute = '#b08a55', dark = '#8e6c3f';
  // The body: a fat round sack, sitting on the ground.
  parts.push({ geometry: new THREE.SphereGeometry(0.24, 14, 10), matrix: place(0, 0.22, 0, { sx: 1, sy: 1.05, sz: 0.9 }), color: jute, shade: [0.72, 1.05] });
  // Its neck, gathered and tied with string.
  parts.push({ geometry: new THREE.CylinderGeometry(0.1, 0.18, 0.14, 12), matrix: place(0, 0.46, 0), color: jute, shade: [0.8, 1.05] });
  parts.push({ geometry: new THREE.TorusGeometry(0.105, 0.018, 6, 16), matrix: place(0, 0.5, 0, { rx: Math.PI / 2 }), color: dark });
  // The fleece out of its mouth: soft lumpy white puffs.
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    const r = i === 0 ? 0 : 0.07;
    parts.push({
      geometry: new THREE.IcosahedronGeometry(0.085 + random() * 0.03, 1),
      matrix: place(Math.cos(a) * r, 0.58 + random() * 0.05 + (i === 0 ? 0.04 : 0), Math.sin(a) * r),
      color: '#f6f1e6', shade: [0.85, 1.05], lumpy: 0.25,
    });
  }
  // A seam down the front.
  parts.push({ geometry: new THREE.BoxGeometry(0.012, 0.34, 0.01), matrix: place(0, 0.24, 0.215), color: dark });
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = true;
  mesh.userData.receiveShadow = false;
  mesh.castShadow = true;
  mesh.visible = false;
  return mesh;
}

/** "x z" or "x z facing": a place on the ground (facing in degrees). */
const spot = (text) => { const [x, z, f = 0] = text.trim().split(/\s+/).map(Number); return { x, z, facing: (f * Math.PI) / 180 }; };

/** Where a thing lifted from `a` to `b` is, `k` of the way (0 to 1): a smooth arc `high` metres over the straight line. */
function arc(a, b, k, high) {
  const s = smooth(k);
  return { x: a.x + (b.x - a.x) * s, y: high * 4 * s * (1 - s), z: a.z + (b.z - a.z) * s };
}

AFRAME.registerComponent('baabaalife', {
  schema: {
    /** What happens on each step, in step order (methods of this name below). */
    acts: { type: 'string', default: 'hello sheep three master dame little together bye' },
    /** Where the three bags pop up (beside where the black sheep stops), "x z" each, with commas between. */
    bags: { type: 'string', default: '-0.9 -3.4, -0.35 -3.0, 0.75 -3.25' },
    /** Where each bag is set down: by the master's feet, the dame's, the little boy's. */
    master: { type: 'string', default: '-2.2 -1.5' },
    dame: { type: 'string', default: '2.2 -1.6' },
    lad: { type: 'string', default: '4.2 -9.2' },
    /** Where the little boy stands, and which way he faces (degrees, 0 is towards the child). */
    boy: { type: 'string', default: '4.6 -9.7 -20' },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter((act) => typeof this[act] === 'function');
    const random = seeded(11);
    const root = new THREE.Group();
    this.root = root;
    this.bagsAt = this.data.bags.split(',').map(spot);
    this.drops = [spot(this.data.master), spot(this.data.dame), spot(this.data.lad)];
    this.boyAt = spot(this.data.boy);
    this.sacks = [0, 1, 2].map(() => { const bag = woolBag(random); root.add(bag); return bag; });
    this.el.setObject3D('life', root);

    fetchModels(this.el.sceneEl, ['boy']).then((models) => {
      if (this.left) return;
      this.boy = person(models, { kind: 'boy', height: 1.12, tone: 2, own: { top: '#c43c2c', bottom: '#3d4a5c' }, wear: { shirt: '#c43c2c', shorts: '#3d4a5c' } }, true);
      this.gait = gaitOf(this.boy, { bounce: 0.4 });
      root.add(this.boy.mesh);
      this.el.setObject3D('life', root);
    });
  },

  remove() {
    this.left = true;
    this.boy?.free();
    for (const bag of this.sacks) bag.geometry.dispose();
    this.el.removeObject3D('life');
  },

  /* ------------------------------------------------------------ helpers -- */

  /** A bag at a place on the ground, `grow` of its full size, turned a little. */
  bag(i, x, y, z, grow = 1) {
    const bag = this.sacks[i];
    bag.visible = grow > 0.01;
    bag.position.set(x, y, z);
    bag.scale.setScalar(Math.max(0.01, grow));
    bag.rotation.set(0, 0.3 * (i - 1), 0);
  },

  /** Bag `i` beside the sheep, popped up `t` seconds after `at` (a little overshoot as it lands). */
  popped(i, t, at) {
    const k = clamp01((t - at) / 0.45);
    const grow = k < 1 ? smooth(k) * (1 + 0.25 * Math.sin(k * Math.PI)) : 1;
    const { x, z } = this.bagsAt[i];
    this.bag(i, x, 0.02 + 0.12 * Math.sin(Math.PI * k) * (k < 1 ? 1 : 0), z, grow);
  },

  /** Bag `i` lifted from beside the sheep to where it goes, `t` seconds after `at`, over `over` seconds. */
  carried(i, t, at, over, high) {
    const from = this.bagsAt[i], to = this.drops[i];
    const k = clamp01((t - at) / over);
    const p = arc(from, to, k, high);
    this.bag(i, p.x, 0.02 + p.y, p.z, 1);
    this.sacks[i].rotation.y += k * Math.PI * 2 * (i === 2 ? 1 : 0.5);
  },

  /** Bag `i` already where it went. */
  given(i) { const { x, z } = this.drops[i]; this.bag(i, x, 0.02, z, 1); },

  /** The little boy at his door, at ease, looking at the child. */
  lad(t) {
    if (!this.boy) return;
    const { x, z, facing } = this.boyAt;
    const made = this.boy;
    made.mesh.visible = true;
    made.mesh.position.set(x, 0.02, z);
    made.mesh.rotation.y = facing;
    stand(made, made.pose, t, 1.7);
    // Look back up the lane at the child.
    const dx = -x, dz = -z;
    lookAt(made.pose, dx * Math.cos(facing) - dz * Math.sin(facing), dx * Math.sin(facing) + dz * Math.cos(facing), 0, 0.8);
  },

  waving(t, from = 0.3) { if (this.boy) wave(this.boy, this.boy.pose, t, during(t, from, 99), 1); },

  pose() { if (this.boy) { strike(this.boy); this.boy.mesh.updateWorldMatrix(true, true); } },

  /* ------------------------------------------------------- the lines -- */

  hello(t) { this.lad(t); this.waving(t, 1.2); this.pose(); },

  sheep(t) { this.lad(t); this.pose(); },

  /** "Yes sir, yes sir, three bags full!": one, two, three. */
  three(t) {
    [1.9, 2.6, 3.3].forEach((at, i) => this.popped(i, t, at));
    this.lad(t);
    this.pose();
  },

  master(t) {
    this.carried(0, t, 1.0, 1.5, 1.6);
    [1, 2].forEach((i) => this.popped(i, 9, 0));
    this.lad(t);
    this.pose();
  },

  dame(t) {
    this.given(0);
    this.carried(1, t, 1.0, 1.5, 1.6);
    this.popped(2, 9, 0);
    this.lad(t);
    this.pose();
  },

  /** "…and one for the little boy who lives down the lane": all the way down the lane, and he takes it. */
  little(t) {
    this.given(0); this.given(1);
    const at = 1.2, over = 2.6;
    this.carried(2, t, at, over, 2.6);
    this.lad(t);
    if (this.boy) {
      // Hands out to catch it as it comes, then a happy wave.
      const catching = during(t, at + 0.6, at + over + 0.6, 0.5);
      const { x, z, facing } = this.boyAt;
      const to = this.drops[2];
      const dx = to.x - x, dz = to.z - z;
      const lx = dx * Math.cos(facing) - dz * Math.sin(facing), lz = dx * Math.sin(facing) + dz * Math.cos(facing);
      for (const s of [1, -1]) graspAt(this.boy, this.boy.pose, s, lx * 0.5 + s * 0.12, 0.75, lz * 0.5, catching);
      this.waving(t, at + over + 0.9);
    }
    this.pose();
  },

  together(t) { [0, 1, 2].forEach((i) => this.given(i)); this.lad(t); this.pose(); },

  bye(t) { [0, 1, 2].forEach((i) => this.given(i)); this.lad(t); this.waving(t, 0.3); this.pose(); },

  /* ------------------------------------------------------------ frames -- */

  tick() {
    const into = stepSeconds();
    const index = Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1));
    const act = this.acts[index] ?? 'hello';
    for (const bag of this.sacks) bag.visible = false;
    if (this.boy) this.boy.mesh.visible = false;
    this[act](into);
  },
});
