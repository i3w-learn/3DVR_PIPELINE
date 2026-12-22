/**
 * The thirsty crow's pot, its water and its pebbles.
 *
 * The story (tools/build/storycrow.js) turns on one thing a child must SEE:
 * the water in the pot is low, a pebble goes in, and the water comes up. So
 * the pot is turned here as a potter turns it, low and wide-mouthed, so that
 * from the child's seat a step away they look down into it and see the water
 * at the bottom; and the water is a sum of the step's clock, so it rises a
 * little at the very moment each pebble lands.
 *
 * - `crowpot`    the clay pot, the water in it and the pebbles under the water.
 *                `low` is how far below the rim the water is at the start of
 *                the step; at each second in `plops` a pebble lands, the water
 *                jumps up by `rise`, rings run out across it and drops fly up.
 *                At each second in `sips` the crow's beak touches the water:
 *                a small ring. `had` is how many pebbles lie in it already.
 *                Its origin is the middle of its foot, on the ground.
 * - `pebbleheap` the little heap of pebbles beside the pot. `count` lie in it;
 *                at each second in `gone` the top one is picked up (the crow
 *                takes it), so it is no longer there.
 * - `pebble`     one pebble, for the crow to carry in its beak (the lesson moves
 *                it with `perform`, on the same beat as the crow).
 *
 * Everything runs on the lesson's clock (lesson-seconds.js): every headset
 * sees the same pebble land at the same moment, and Pause holds the splash in
 * the air. Nothing here remembers anything from frame to frame.
 */

import { stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';

const list = (text) => String(text ?? '').split(',').map((s) => s.trim()).filter(Boolean).map(Number).filter(Number.isFinite);
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const ease = (k) => { const c = clamp01(k); return 1 - (1 - c) * (1 - c); };

/** The pot's outside, from the foot up: [height, radius] in metres. Low and round-bellied, wide at the mouth. */
const OUTSIDE = [
  [0, 0], [0, 0.12], [0.02, 0.17], [0.07, 0.25], [0.14, 0.3], [0.22, 0.31], [0.3, 0.29],
  [0.37, 0.25], [0.41, 0.225], [0.43, 0.222], [0.45, 0.236], [0.46, 0.238],
];
const TOP = 0.46;
const WALL = 0.018;
const FLOOR = 0.03;

/** How wide the inside is at height `y`. */
function insideAt(y) {
  for (let i = 1; i < OUTSIDE.length; i += 1) {
    const [y0, r0] = OUTSIDE[i - 1], [y1, r1] = OUTSIDE[i];
    if (y <= y1 && y1 > y0) return Math.max(0.02, r0 + ((y - y0) / (y1 - y0)) * (r1 - r0) - WALL);
  }
  return OUTSIDE[OUTSIDE.length - 1][1] - WALL;
}

/** A terracotta skin: the warm red of fired clay, never quite even, and a pale band round the shoulder. */
function clayTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 256;
  const g = canvas.getContext('2d');
  g.fillStyle = '#a4532c';
  g.fillRect(0, 0, 256, 256);
  const random = seeded(11);
  for (let i = 0; i < 900; i += 1) {
    const shade = 120 + Math.floor(random() * 60);
    g.fillStyle = `rgba(${shade + 40}, ${shade - 40}, ${shade - 80}, ${0.08 + random() * 0.12})`;
    g.fillRect(random() * 256, random() * 256, 2 + random() * 6, 1 + random() * 3);
  }
  // Rings the potter's fingers left as the wheel turned.
  for (let y = 0; y < 256; y += 9 + Math.floor(random() * 6)) {
    g.fillStyle = 'rgba(60, 25, 10, 0.10)';
    g.fillRect(0, y, 256, 2);
  }
  // The painted bands: a pale line round the shoulder and a dark one under it, as a village pot has.
  g.fillStyle = 'rgba(244, 232, 210, 0.85)';
  g.fillRect(0, 54, 256, 7);
  g.fillStyle = 'rgba(58, 26, 12, 0.7)';
  g.fillRect(0, 66, 256, 3);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

/** A pebble: a squashed lumpy ball, its own shade of grey or brown. */
function pebbleGeometry(size, random) {
  const geometry = new THREE.IcosahedronGeometry(size, 1);
  const p = geometry.attributes.position;
  const squash = 0.55 + random() * 0.2;
  const long = 1 + random() * 0.35;
  for (let i = 0; i < p.count; i += 1) {
    const lump = 1 + (random() - 0.5) * 0.18;
    p.setXYZ(i, p.getX(i) * long * lump, p.getY(i) * squash * lump, p.getZ(i) * lump);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Dark river stones: they must stand out on pale dry mud. */
const STONES = ['#5e5a55', '#6b645b', '#4f4b47', '#7a6d5c', '#57524c', '#685d50'];

function pebbleMesh(size, random) {
  const mesh = new THREE.Mesh(
    pebbleGeometry(size, random),
    new THREE.MeshStandardMaterial({ color: STONES[Math.floor(random() * STONES.length)], roughness: 0.85 }),
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.rotation.y = random() * Math.PI * 2;
  return mesh;
}

function dispose(object) {
  object?.traverse((node) => {
    if (!node.isMesh) return;
    node.geometry.dispose();
    node.material.map?.dispose();
    node.material.dispose();
  });
}

/* ------------------------------------------------------------- the pot -- */

AFRAME.registerComponent('crowpot', {
  schema: {
    /** How far below the rim the water is when the step begins, in metres. */
    low: { type: 'number', default: 0.32 },
    /** How much each pebble lifts the water. */
    rise: { type: 'number', default: 0.045 },
    /** Seconds of the step at which a pebble lands in the water. */
    plops: { type: 'string', default: '' },
    /** Seconds of the step at which the crow's beak touches the water. */
    sips: { type: 'string', default: '' },
    /** How many pebbles are in the pot already. */
    had: { type: 'int', default: 0 },
    /** How big the pebbles are, across. */
    stone: { type: 'number', default: 0.05 },
  },

  init() {
    const d = this.data;
    this.plops = list(d.plops);
    this.sips = list(d.sips);
    const group = new THREE.Group();

    // The outside, the lip, the inside and the floor of the pot: one turned skin, inside and out.
    const outer = OUTSIDE.map(([y, r]) => new THREE.Vector2(r, y));
    const inner = [...OUTSIDE].reverse().filter(([y]) => y >= FLOOR).map(([y, r]) => new THREE.Vector2(Math.max(0.001, r - WALL), y));
    inner.push(new THREE.Vector2(insideAt(FLOOR), FLOOR), new THREE.Vector2(0, FLOOR));
    const clay = new THREE.MeshStandardMaterial({ map: clayTexture(), roughness: 0.93, metalness: 0 });
    const body = new THREE.Mesh(new THREE.LatheGeometry([...outer, ...inner], 56), clay);
    body.geometry.computeVertexNormals();
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);
    // The inside is in its own shade: wet clay, darker.
    const wet = new THREE.Mesh(
      new THREE.LatheGeometry(inner, 56),
      new THREE.MeshStandardMaterial({ color: '#6e3519', roughness: 0.75, side: THREE.BackSide }),
    );
    wet.receiveShadow = true;
    group.add(wet);

    // The pebbles on the floor, under the water: those it had, and those that will land this step.
    const random = seeded(23);
    this.stones = [];
    const total = d.had + this.plops.length;
    for (let i = 0; i < total; i += 1) {
      const stone = pebbleMesh(d.stone / 2, random);
      const a = random() * Math.PI * 2;
      const r = random() * (insideAt(FLOOR + 0.02) - d.stone * 0.6);
      stone.position.set(Math.cos(a) * r, FLOOR + d.stone * 0.25 + Math.floor(i / 7) * d.stone * 0.4, Math.sin(a) * r);
      stone.visible = i < d.had;
      group.add(stone);
      this.stones.push(stone);
    }

    // The water: a disc as wide as the inside at its height, clear enough to see the pebbles under it.
    this.water = new THREE.Mesh(
      new THREE.CircleGeometry(1, 48),
      new THREE.MeshStandardMaterial({ color: '#3f6f7d', roughness: 0.06, metalness: 0.25, transparent: true, opacity: 0.8, depthWrite: false }),
    );
    this.water.rotation.x = -Math.PI / 2;
    this.water.renderOrder = 2;
    group.add(this.water);

    // Rings on the water, one for each pebble and each sip, and the drops a pebble throws up.
    const ringMaterial = () => new THREE.MeshBasicMaterial({ color: '#e9f6ff', transparent: true, opacity: 0, depthWrite: false });
    this.rings = [...this.plops.map((t) => ({ t, big: 1 })), ...this.sips.map((t) => ({ t, big: 0.55 }))].map((ring) => {
      const mesh = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40), ringMaterial());
      mesh.rotation.x = -Math.PI / 2;
      mesh.renderOrder = 3;
      group.add(mesh);
      return { ...ring, mesh };
    });
    const dropGeometry = new THREE.SphereGeometry(0.007, 6, 4);
    const dropMaterial = new THREE.MeshStandardMaterial({ color: '#dff2ff', roughness: 0.1, transparent: true, opacity: 0.9 });
    this.drops = [];
    this.plops.forEach((t, n) => {
      for (let i = 0; i < 12; i += 1) {
        const mesh = new THREE.Mesh(dropGeometry, dropMaterial);
        const a = (i / 12) * Math.PI * 2 + n;
        const out = 0.25 + random() * 0.35;
        this.drops.push({ t, mesh, dx: Math.cos(a) * out, dz: Math.sin(a) * out, up: 0.9 + random() * 0.7 });
        group.add(mesh);
      }
    });
    this.dropMaterial = dropMaterial;
    this.dropGeometry = dropGeometry;

    this.el.setObject3D('mesh', group);
    this.tick();
  },

  tick() {
    if (!this.water) return;
    const d = this.data;
    const t = stepSeconds();
    // How many pebbles have landed, and the water a little over its new height for a moment as each lands.
    let landed = 0;
    let surge = 0;
    for (const at of this.plops) {
      if (t >= at) landed += ease((t - at) / 0.5);
      const since = t - at;
      if (since > 0 && since < 0.6) surge += Math.sin((since / 0.6) * Math.PI) * 0.008;
    }
    const level = TOP - d.low + landed * d.rise + surge;
    const wide = insideAt(level);
    this.water.position.y = level;
    this.water.scale.set(wide, wide, 1);
    this.stones.forEach((stone, i) => { stone.visible = i < d.had + this.plops.filter((at) => t >= at + 0.15).length; });

    for (const ring of this.rings) {
      const since = t - ring.t;
      const k = since / 1.3;
      const on = since > 0 && k < 1;
      ring.mesh.visible = on;
      if (!on) continue;
      const r = Math.max(0.01, (0.03 + k * 0.9) * wide * ring.big);
      ring.mesh.scale.set(r, r, 1);
      ring.mesh.position.y = level + 0.002;
      ring.mesh.material.opacity = 0.75 * (1 - k) * ring.big;
    }
    for (const drop of this.drops) {
      const since = t - drop.t;
      const on = since > 0 && since < 0.55;
      drop.mesh.visible = on;
      if (!on) continue;
      const k = since / 0.55;
      drop.mesh.position.set(drop.dx * wide * k, level + drop.up * 0.22 * k - 0.6 * k * k * 0.5, drop.dz * wide * k);
    }
  },

  remove() {
    dispose(this.el.getObject3D('mesh'));
    this.dropGeometry?.dispose();
    this.dropMaterial?.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------ the pebble heap -- */

AFRAME.registerComponent('pebbleheap', {
  schema: {
    /** How many pebbles lie in the heap when the step begins. */
    count: { type: 'int', default: 6 },
    /** Seconds of the step at which the top pebble is picked up. */
    gone: { type: 'string', default: '' },
    /** How big a pebble is, across. */
    stone: { type: 'number', default: 0.05 },
    seed: { type: 'int', default: 3 },
  },

  init() {
    const d = this.data;
    this.gone = list(d.gone);
    const random = seeded(d.seed);
    const group = new THREE.Group();
    this.stones = [];
    // A low heap: a ring on the ground, a few on top. The ones on top are taken first.
    const spots = [];
    for (let i = 0; i < 14; i += 1) {
      const ring = i < 8 ? 1 : i < 12 ? 0.5 : 0;
      const a = (i / (i < 8 ? 8 : 4)) * Math.PI * 2 + random() * 0.4;
      spots.push([Math.cos(a) * ring * d.stone * 1.5, (i < 8 ? 0.3 : i < 12 ? 0.85 : 1.35) * d.stone * 0.6, Math.sin(a) * ring * d.stone * 1.5]);
    }
    for (let i = 0; i < d.count; i += 1) {
      const stone = pebbleMesh(d.stone / 2, random);
      stone.position.set(...spots[i % spots.length]);
      group.add(stone);
      this.stones.push(stone);
    }
    // A pinch of grit round the heap so it sits in the dust and does not float on it.
    for (let i = 0; i < 18; i += 1) {
      const grit = pebbleMesh(d.stone * (0.12 + random() * 0.12), random);
      const a = random() * Math.PI * 2, r = d.stone * (1.8 + random() * 2.2);
      grit.position.set(Math.cos(a) * r, d.stone * 0.04, Math.sin(a) * r);
      group.add(grit);
    }
    this.el.setObject3D('mesh', group);
    this.tick();
  },

  tick() {
    if (!this.stones) return;
    const t = stepSeconds();
    const taken = this.gone.filter((at) => t >= at).length;
    // The last ones made lie on top: they go first.
    this.stones.forEach((stone, i) => { stone.visible = i < this.stones.length - taken; });
  },

  remove() {
    dispose(this.el.getObject3D('mesh'));
    this.el.removeObject3D('mesh');
  },
});

/* ----------------------------------------------------------- one pebble -- */

AFRAME.registerComponent('pebble', {
  schema: {
    stone: { type: 'number', default: 0.05 },
    seed: { type: 'int', default: 7 },
  },

  init() {
    const mesh = pebbleMesh(this.data.stone / 2, seeded(this.data.seed));
    mesh.rotation.set(0, 0, 0);
    this.el.setObject3D('mesh', mesh);
  },

  remove() {
    dispose(this.el.getObject3D('mesh'));
    this.el.removeObject3D('mesh');
  },
});
