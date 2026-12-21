/**
 * Two small things for the race through the cosy farm (the story of the hare
 * and the tortoise, tools/build/storyharetortoise.js).
 *
 *   raceline   the line painted across the path at the start (a white band)
 *              or at the finish (black and white squares)
 *   confetti   scraps of coloured paper thrown up over the winner, turning as
 *              they fall, for as long as the animals cheer
 *
 * Both are drawn here, in the plain bright colours of the farm they lie in
 * (builders/cosyfarm.js), and download nothing.
 */

import { solid } from './drawn.js';
import { stepSeconds } from './lesson-seconds.js';

/** The same scraps every time. */
function seeded(seed) {
  let s = Math.floor(seed) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/* ------------------------------------------------------------- raceline -- */

AFRAME.registerComponent('raceline', {
  schema: {
    /** `start`: a white band. `finish`: squares, black and white. */
    kind: { type: 'string', default: 'start' },
    /** Metres from one edge of the path to the other, and metres along the path. */
    wide: { type: 'number', default: 2 },
    deep: { type: 'number', default: 0.22 },
    /** For the finish: how many squares across. */
    squares: { type: 'int', default: 10 },
  },

  init() {
    const { kind, wide, deep, squares } = this.data;
    const parts = [];
    if (kind === 'finish') {
      // Two rows of squares, laid along the entity's own X: across the path.
      const side = wide / squares;
      for (let row = 0; row < 2; row += 1) {
        for (let k = 0; k < squares; k += 1) {
          parts.push({ w: side, h: 0.012, d: side, x: -wide / 2 + side * (k + 0.5), y: 0, z: (row - 0.5) * side, color: (k + row) % 2 ? '#fbfaf2' : '#2a2a30' });
        }
      }
    } else {
      parts.push({ w: wide, h: 0.012, d: deep, x: 0, y: 0, z: 0, color: '#fffdf2' });
    }
    const mesh = new THREE.Mesh(solid(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }));
    mesh.userData.castShadow = false;
    this.el.setObject3D('mesh', mesh);
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------- confetti -- */

const COLOURS = ['#e8413a', '#f6b21b', '#2a86e0', '#35b25b', '#f2742b', '#e0489b', '#8a55d6', '#fff6d6'];

/**
 * Scraps of paper thrown up from the ground round the entity, again and again.
 *
 * Where a scrap is, is a plain sum of how many seconds into the step the
 * class is (lesson-seconds.js): every headset sees the same paper in the same
 * place, and the teacher's Pause holds it in the air.
 */
AFRAME.registerComponent('confetti', {
  schema: {
    /** The second of the step at which the first handful goes up. */
    from: { type: 'number', default: 0 },
    count: { type: 'int', default: 110 },
    /** Metres either side of the entity the scraps are thrown from, across and deep. */
    wide: { type: 'number', default: 2.4 },
    deep: { type: 'number', default: 1.2 },
    /** How high a scrap is thrown, in metres, and how long it is in the air, in seconds. */
    high: { type: 'number', default: 2.3 },
    air: { type: 'number', default: 2.8 },
    size: { type: 'number', default: 0.075 },
    seed: { type: 'int', default: 5 },
  },

  init() {
    const { count, wide, deep, high, air, size, seed } = this.data;
    const random = seeded(seed);
    const scrap = new THREE.PlaneGeometry(size, size * 1.5);
    const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false, fog: false });
    this.mesh = new THREE.InstancedMesh(scrap, material, count);
    this.mesh.frustumCulled = false;
    this.mesh.userData.castShadow = false;
    this.mesh.userData.receiveShadow = false;
    const colour = new THREE.Color();
    this.scraps = [];
    for (let i = 0; i < count; i += 1) {
      this.mesh.setColorAt(i, colour.set(COLOURS[i % COLOURS.length]));
      this.scraps.push({
        x: (random() * 2 - 1) * wide, z: (random() * 2 - 1) * deep,
        // Thrown a little outwards, and each a little later than the last: a shower, not a blink.
        dx: (random() * 2 - 1) * 0.5, dz: (random() * 2 - 1) * 0.4,
        top: high * (0.6 + random() * 0.4),
        late: random() * air,
        spin: 2 + random() * 5, tumble: 3 + random() * 6, turn: random() * 6.28,
        sway: 0.08 + random() * 0.14,
      });
    }
    this.mesh.instanceColor.needsUpdate = true;
    this.placeAt = new THREE.Matrix4();
    this.where = new THREE.Vector3();
    this.turned = new THREE.Quaternion();
    this.lean = new THREE.Euler();
    this.big = new THREE.Vector3();
    this.el.setObject3D('mesh', this.mesh);
  },

  tick() {
    if (!this.mesh || !showing(this.el)) return;
    const { from, air } = this.data;
    const t = stepSeconds() - from;
    this.scraps.forEach((scrap, i) => {
      const since = t - scrap.late;
      // Not thrown yet: no size at all.
      const k = since < 0 ? -1 : (since % air) / air;
      if (k < 0) {
        this.placeAt.makeScale(0, 0, 0);
      } else {
        // Up quickly, and a slow flutter down: three tenths of the time rising, the rest falling.
        const up = k < 0.3 ? Math.sin((k / 0.3) * Math.PI / 2) : 1 - ((k - 0.3) / 0.7) ** 1.6;
        const sway = Math.sin(since * 3.1 + scrap.turn) * scrap.sway * Math.min(1, k * 3);
        this.where.set(scrap.x + scrap.dx * k + sway, 0.05 + scrap.top * up, scrap.z + scrap.dz * k);
        this.lean.set(since * scrap.tumble, scrap.turn + since * scrap.spin, 0);
        // Small as it leaves the ground and as it lands, so none blinks in or out.
        const grown = Math.min(1, k * 12, (1 - k) * 8);
        this.placeAt.compose(this.where, this.turned.setFromEuler(this.lean), this.big.setScalar(grown));
      }
      this.mesh.setMatrixAt(i, this.placeAt);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  },

  remove() {
    this.mesh?.geometry.dispose();
    this.mesh?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ----------------------------------------------------------- dustpuffs -- */

/**
 * Puffs of dust kicked up off the path by a runner: where he starts, and
 * where he pulls up.
 *
 *   puffs   "t x z, t x z, …": the second of the step each puff is kicked
 *           up, and where, in the land's own metres
 *   size    how big a puff grows, in metres across
 *   life    how many seconds a puff lasts
 *
 * A puff is three pale lumps that swell, drift up and are gone: drawn solid,
 * like the clouds of this farm, not as smoke. When each is, is a plain sum
 * of the step's seconds, as everything here is.
 */
AFRAME.registerComponent('dustpuffs', {
  schema: {
    puffs: { type: 'string', default: '' },
    size: { type: 'number', default: 0.34 },
    life: { type: 'number', default: 0.9 },
    color: { type: 'color', default: '#f4e7c6' },
  },

  init() {
    this.puffs = this.data.puffs
      .split(',')
      .map((one) => one.trim().split(/\s+/).map(Number))
      .filter((one) => one.length === 3 && one.every(Number.isFinite));
    if (!this.puffs.length) return;
    const random = seeded(17);
    this.lumps = [];
    for (const [t, x, z] of this.puffs) {
      for (let k = 0; k < 3; k += 1) {
        this.lumps.push({ t: t + k * 0.05, x: x + (random() - 0.5) * 0.3, z: z + (random() - 0.5) * 0.3, big: 0.6 + random() * 0.5, up: 0.25 + random() * 0.35, turn: random() * 6 });
      }
    }
    const material = new THREE.MeshStandardMaterial({ color: this.data.color, flatShading: true, roughness: 1, metalness: 0, emissive: new THREE.Color('#b9a982'), emissiveIntensity: 0.35 });
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 0), material, this.lumps.length);
    this.mesh.frustumCulled = false;
    this.mesh.userData.castShadow = false;
    this.mesh.userData.receiveShadow = false;
    this.placeAt = new THREE.Matrix4();
    this.where = new THREE.Vector3();
    this.turned = new THREE.Quaternion();
    this.lean = new THREE.Euler();
    this.big = new THREE.Vector3();
    this.el.setObject3D('mesh', this.mesh);
  },

  tick() {
    if (!this.mesh || !showing(this.el)) return;
    const { size, life } = this.data;
    const now = stepSeconds();
    this.lumps.forEach((lump, i) => {
      const k = (now - lump.t) / life;
      if (k <= 0 || k >= 1) {
        this.placeAt.makeScale(0, 0, 0);
      } else {
        // Out quickly, then thinning away to nothing.
        const grown = size * lump.big * Math.sin(Math.PI * Math.sqrt(k));
        this.where.set(lump.x, 0.08 + grown * 0.35 + lump.up * k, lump.z);
        this.lean.set(0, lump.turn + k, 0);
        this.placeAt.compose(this.where, this.turned.setFromEuler(this.lean), this.big.setScalar(Math.max(grown, 0.0001)));
      }
      this.mesh.setMatrixAt(i, this.placeAt);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  },

  remove() {
    this.mesh?.geometry.dispose();
    this.mesh?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ---------------------------------------------------------- finishtape -- */

/**
 * The ribbon across the finish: a red tape between two low stakes, which the
 * winner walks through.
 *
 *   wide   metres from stake to stake, across the path (the entity's own X)
 *   high   how high the tape is
 *   cut    the second of the step at which the winner breaks it: its two
 *          halves swing down from their stakes and hang. Left out, it is
 *          whole; a second before the step began (-1), it is already down
 */
AFRAME.registerComponent('finishtape', {
  schema: {
    wide: { type: 'number', default: 2.3 },
    high: { type: 'number', default: 0.34 },
    cut: { type: 'number', default: 100000 },
    color: { type: 'color', default: '#e02b2b' },
    stake: { type: 'color', default: '#b98a4f' },
  },

  init() {
    const { wide, high, color, stake } = this.data;
    const group = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: stake, roughness: 1, metalness: 0 });
    const cloth = new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, side: THREE.DoubleSide });
    this.halves = [-1, 1].map((side) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, high + 0.14, 6), wood);
      post.position.set((side * wide) / 2, (high + 0.14) / 2, 0);
      // Half the tape, hung from its stake: it turns about the stake when the tape is broken.
      const hinge = new THREE.Group();
      hinge.position.set((side * wide) / 2, high, 0);
      const half = new THREE.Mesh(new THREE.BoxGeometry(wide / 2, 0.09, 0.012), cloth);
      half.position.set((-side * wide) / 4, 0, 0);
      hinge.add(half);
      group.add(post, hinge);
      return { hinge, side };
    });
    this.el.setObject3D('mesh', group);
  },

  tick() {
    if (!this.halves || !showing(this.el)) return;
    const since = stepSeconds() - this.data.cut;
    const k = since <= 0 ? 0 : Math.min(1, since / 0.55);
    const fallen = k * k * (3 - 2 * k);
    // Carried forward by the one who broke it, then swinging to rest.
    const swing = since <= 0 ? 0 : Math.sin(Math.min(since, 2.4) * 5) * 0.35 * Math.max(0, 1 - since / 2.4);
    for (const { hinge, side } of this.halves) {
      hinge.rotation.set(0, side * (fallen * 0.5 + swing * fallen), side * fallen * 1.35);
    }
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});
