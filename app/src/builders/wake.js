/**
 * What water does when something is in it.
 *
 *   wake    the rings a swimmer leaves behind it: one off its breast every
 *           half second, each widening and thinning where it was made, which
 *           together are the arrowhead of ripples behind a duck
 *   splash  drops thrown up, falling back, and the rings where they land: a
 *           penguin going in, or a sparrow shaking itself in a bird bath
 *
 *   dusttrail   the dust an animal's feet lift from a dry path, hanging a
 *           moment behind it
 *
 * Without them a duck on a pond slides over glass. The ripples are what says
 * the water is wet and the duck is in it.
 *
 * Both are worked out from the lesson's clock and nothing else
 * (lesson-seconds.js): a ring made at second 3 by a duck that was *there* at
 * second 3 can be drawn at any later moment without anybody having watched the
 * duck. So every headset has the same ripples, and they hold still with
 * everything else when the teacher pauses.
 *
 * Each is one batch, one drawing instruction, however many rings or drops.
 */

import { partSecond, placeAt, readPath } from '../behaviours/perform.js';
import { stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);

/** A ripple seen from above: a bright crest, the dark trough inside it, and a fainter crest inside that. Painted once. */
let painted = null;
function ripplePicture() {
  if (painted) return painted;
  const SIZE = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const mid = SIZE / 2;
  const round = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
  round.addColorStop(0, 'rgba(255,255,255,0)');
  round.addColorStop(0.44, 'rgba(255,255,255,0)');
  round.addColorStop(0.53, 'rgba(255,255,255,0.4)');
  round.addColorStop(0.62, 'rgba(120,150,160,0.05)');
  round.addColorStop(0.72, 'rgba(22,52,60,0.42)');
  round.addColorStop(0.82, 'rgba(255,255,255,0.95)');
  round.addColorStop(0.9, 'rgba(255,255,255,0.35)');
  round.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = round;
  ctx.fillRect(0, 0, SIZE, SIZE);
  painted = new THREE.CanvasTexture(canvas);
  painted.colorSpace = THREE.SRGBColorSpace;
  return painted;
}

/** Many copies of one shape, each with its own place and its own share of being there (0 to 1). */
function batch(geometry, material, count) {
  const there = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
  there.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('aThere', there);
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aThere;\nvarying float vThere;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvThere = aThere;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vThere;')
      .replace('#include <opaque_fragment>', 'diffuseColor.a *= vThere;\n#include <opaque_fragment>');
  };
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.there = there;
  return mesh;
}

function ripples(count, color, opacity) {
  return batch(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: ripplePicture(), color, transparent: true, opacity, depthWrite: false, toneMapped: false }),
    count,
  );
}

const matrix = new THREE.Matrix4();
const where = new THREE.Vector3();
const flat = new THREE.Quaternion();
const size = new THREE.Vector3();

function put(mesh, i, x, y, z, wide, there, tall = 1) {
  mesh.setMatrixAt(i, matrix.compose(where.set(x, y, z), flat, size.set(wide, tall, wide)));
  mesh.there.setX(i, there);
}

/** A ring or a drop that is not there just now waits, too small to see and quite clear, where it belongs. */
const rest = (mesh, i, x, y, z) => put(mesh, i, x, y, z, 0.001, 0, 1);

/* --------------------------------------------------------------------- wake */

AFRAME.registerComponent('wake', {
  schema: {
    /** The id of the swimmer: a lesson object with a `perform`. */
    of: { type: 'string' },
    /** The height of the water's top, in the land's metres. */
    level: { type: 'number', default: 0.08 },
    /** Seconds between one ring and the next, and how long each lasts. */
    every: { type: 'number', default: 0.45 },
    life: { type: 'number', default: 3 },
    /** Metres across a ring when it is made and when it is gone. */
    from: { type: 'number', default: 0.35 },
    to: { type: 'number', default: 2.3 },
    /** Seconds of the part it is in the water, as "from to" (all of it if left out). */
    during: { type: 'string', default: '' },
    color: { type: 'color', default: '#ffffff' },
    opacity: { type: 'number', default: 0.75 },
  },

  init() {
    const { life, every, color, opacity } = this.data;
    this.count = Math.ceil(life / every) + 1;
    this.mesh = ripples(this.count, color, opacity);
    this.mesh.renderOrder = 1;
    this.el.setObject3D('mesh', this.mesh);
    const [from = 0, to = Infinity] = this.data.during.trim() ? this.data.during.trim().split(/\s+/).map(Number) : [];
    this.wet = [from, to];
    this.at = { x: 0, y: 0, z: 0 };
  },

  /** The swimmer's path, read from its own score once. */
  path() {
    if (!this.read) {
      const score = document.getElementById(this.data.of)?.getAttribute('perform');
      if (score) this.read = readPath(JSON.parse(score));
    }
    return this.read;
  },

  tick() {
    if (!this.el.object3D.visible) return;
    const read = this.path();
    if (!read) return;
    const { every, life, from, to, level } = this.data;
    const now = stepSeconds();
    // Second 0 of a step is a moment, not a beginning: the duck was swimming before it, so it has a wake already.
    const latest = Math.floor(now / every);
    for (let k = 0; k < this.count; k += 1) {
      const made = (latest - k) * every;
      const age = now - made;
      const part = made >= 0 ? partSecond(read.loop, made) : 0;
      if (age > life || part < this.wet[0] || part > this.wet[1]) { rest(this.mesh, k, read.x.values[0], level, read.z.values[0]); continue; }
      placeAt(read, part, this.at);
      // Before the step began: straight back along the way it is heading at second 0.
      if (made < 0) {
        this.ahead ??= placeAt(read, 0.1, { x: 0, y: 0, z: 0 });
        this.at.x += ((this.ahead.x - this.at.x) / 0.1) * made;
        this.at.z += ((this.ahead.z - this.at.z) / 0.1) * made;
      }
      const u = age / life;
      put(this.mesh, k, this.at.x, level + 0.004 + k * 0.0004, this.at.z, from + (to - from) * Math.sqrt(u), clamp01(u * 8) * (1 - u) ** 1.4);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.there.needsUpdate = true;
  },

  remove() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------------- splash */

const GRAVITY = 9.8;

AFRAME.registerComponent('splash', {
  schema: {
    /**
     * Seconds of the step it happens in, as "from to": the same twice for one
     * great splash, apart for a spray that goes on as long as that.
     */
    during: { type: 'string', default: '0 0' },
    /** The loop of the part it belongs to, as "from to", so it comes round with it. */
    loop: { type: 'string', default: '' },
    drops: { type: 'int', default: 48 },
    /** Metres across a drop. */
    size: { type: 'number', default: 0.035 },
    /** Metres the highest drop goes up, and how far out the widest lands. */
    high: { type: 'number', default: 0.8 },
    wide: { type: 'number', default: 0.8 },
    /** How far below where they start the drops land: the bird bath is a metre up, the sea is not. */
    fall: { type: 'number', default: 0 },
    /** Metres the drops are carried to one side and away as they fall, "x z": a spray blown out of a trunk, not a splash. */
    aim: { type: 'vec2', default: { x: 0, y: 0 } },
    /** Rings on the water where it happened; 0 for none. */
    rings: { type: 'int', default: 4 },
    across: { type: 'number', default: 2.4 },
    color: { type: 'color', default: '#eaf7ff' },
    seed: { type: 'int', default: 1 },
  },

  init() {
    const { drops, size: across, color, rings, seed, high, wide, fall, during, loop, aim } = this.data;
    const random = seeded(seed);
    [this.from = 0, this.to = this.from] = during.trim().split(/\s+/).map(Number);
    this.loop = loop.trim() ? loop.trim().split(/\s+/).map(Number) : null;

    const shape = new THREE.IcosahedronGeometry(across / 2, 1);
    this.mesh = batch(shape, new THREE.MeshStandardMaterial({
      color, transparent: true, opacity: 0.9, roughness: 0.05, metalness: 0.1, emissive: color, emissiveIntensity: 0.22, depthWrite: false,
    }), drops);
    this.mesh.renderOrder = 3;

    // Each drop's throw: which way, how far up, how far out, and when in a spray it goes.
    this.thrown = Array.from({ length: drops }, () => {
      const angle = random() * Math.PI * 2;
      const up = high * (0.25 + 0.75 * random());
      const rise = Math.sqrt(2 * GRAVITY * up);
      // How long it is in the air: up, and down to where it lands.
      const air = (rise + Math.sqrt(rise * rise + 2 * GRAVITY * fall)) / GRAVITY;
      const out = (wide * (0.2 + 0.8 * Math.sqrt(random()))) / air;
      const push = 0.75 + random() * 0.5;
      return { vx: Math.cos(angle) * out + (aim.x * push) / air, vz: Math.sin(angle) * out + (aim.y * push) / air, rise, air, late: random(), big: 0.5 + random() * 0.8 };
    });

    const group = new THREE.Group();
    group.add(this.mesh);
    if (rings > 0) {
      this.rings = ripples(rings, '#ffffff', 0.85);
      this.rings.renderOrder = 1;
      group.add(this.rings);
    }
    this.el.setObject3D('mesh', group);
  },

  tick() {
    if (!this.el.object3D.visible) return;
    const t = partSecond(this.loop, stepSeconds());
    const { from, to } = this;
    const spray = to > from;

    this.thrown.forEach((drop, i) => {
      // In a spray a drop is thrown again and again until the spray is over.
      let age = t - from - drop.late * (spray ? drop.air + 0.15 : 0.06);
      if (spray && age > 0) {
        const again = drop.air + 0.15;
        const n = Math.floor(age / again);
        if (from + n * again + drop.late * again > to) age = -1; else age -= n * again;
      }
      if (age < 0 || age > drop.air) { rest(this.mesh, i, 0, 0, 0); return; }
      const y = drop.rise * age - (GRAVITY * age * age) / 2;
      const speed = Math.abs(drop.rise - GRAVITY * age);
      // A drop is drawn out by its own speed, and round at the top of its throw.
      put(this.mesh, i, drop.vx * age, y, drop.vz * age, drop.big, 1, drop.big * (1 + speed * 0.28));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.there.needsUpdate = true;

    if (!this.rings) return;
    const { across, rings } = this.data;
    for (let k = 0; k < rings; k += 1) {
      const LIFE = 2.6;
      let age = t - from - k * 0.28;
      if (spray && age > 0 && t < to + LIFE) age %= Math.max(LIFE, rings * 0.28);
      const u = age / LIFE;
      if (u <= 0 || u >= 1) { rest(this.rings, k, 0, 0, 0); continue; }
      put(this.rings, k, 0, 0.004 + k * 0.0006, 0, 0.2 + across * Math.sqrt(u), clamp01(u * 10) * (1 - u) ** 1.3);
    }
    this.rings.instanceMatrix.needsUpdate = true;
    this.rings.there.needsUpdate = true;
  },

  remove() {
    this.el.getObject3D('mesh').traverse((one) => { one.geometry?.dispose(); one.material?.dispose(); });
    this.el.removeObject3D('mesh');
  },
});

/* ---------------------------------------------------------------- dusttrail */

let dustPicture = null;
function softDot() {
  if (dustPicture) return dustPicture;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const soft = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  soft.addColorStop(0, 'rgba(255,255,255,0.8)'); soft.addColorStop(0.45, 'rgba(255,255,255,0.35)'); soft.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = soft; ctx.fillRect(0, 0, 64, 64);
  dustPicture = new THREE.CanvasTexture(canvas);
  return dustPicture;
}

AFRAME.registerComponent('dusttrail', {
  schema: {
    /** The id of the walker: a lesson object with a `perform`. Dust rises only while it is going somewhere. */
    of: { type: 'string' },
    count: { type: 'int', default: 36 },
    life: { type: 'number', default: 1.9 },
    /** Metres across a puff when it is lifted and when it is gone, and how wide the walker's feet are apart. */
    from: { type: 'number', default: 0.25 },
    to: { type: 'number', default: 1 },
    wide: { type: 'number', default: 0.5 },
    long: { type: 'number', default: 1.2 },
    color: { type: 'color', default: '#e2c79a' },
    opacity: { type: 'number', default: 0.34 },
    seed: { type: 'int', default: 4 },
  },

  init() {
    const { count, color, opacity, seed } = this.data;
    const random = seeded(seed);
    // Puffs that lie up against the eye: flat cards would be seen edge-on from a child's height.
    this.mesh = batch(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: softDot(), color, transparent: true, opacity, depthWrite: false }), count);
    this.mesh.renderOrder = 3;
    this.each = Array.from({ length: count }, () => ({ x: random() - 0.5, z: random() - 0.5, up: 0.2 + random() * 0.6 }));
    this.at = { x: 0, y: 0, z: 0 };
    this.next = { x: 0, y: 0, z: 0 };
    this.el.setObject3D('mesh', this.mesh);
  },

  tick() {
    if (!this.el.object3D.visible) return;
    if (!this.read) {
      const score = document.getElementById(this.data.of)?.getAttribute('perform');
      if (!score) return;
      this.read = readPath(JSON.parse(score));
    }
    const { count, life, from, to, wide, long } = this.data;
    const every = life / count, now = stepSeconds(), latest = Math.floor(now / every);
    this.el.sceneEl.camera.getWorldQuaternion(flat);
    for (let k = 0; k < count; k += 1) {
      const n = latest - k, made = n * every, one = this.each[((n % count) + count) % count];
      const part = partSecond(this.read.loop, Math.max(0, made));
      placeAt(this.read, part, this.at);
      placeAt(this.read, part + 0.1, this.next);
      const pace = Math.hypot(this.next.x - this.at.x, this.next.z - this.at.z) / 0.1;
      const u = (now - made) / life;
      if (pace < 0.15 || u >= 1) { rest(this.mesh, k, this.at.x, 0.1, this.at.z); continue; }
      put(this.mesh, k, this.at.x + one.x * wide + one.z * long * 0.3, 0.08 + one.up * u * 0.7, this.at.z + one.z * long, from + (to - from) * Math.sqrt(u), clamp01(u * 7) * (1 - u) ** 1.2 * Math.min(1, pace), 0.7 * (from + (to - from) * Math.sqrt(u)));
    }
    flat.identity();
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.there.needsUpdate = true;
  },

  remove() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.el.removeObject3D('mesh');
  },
});
