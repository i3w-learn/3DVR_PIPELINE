/**
 * Things that are not things: steam over a hot cup, the cold mist that rolls
 * off an ice cream, water dripping from a wet cloth, and the top of the water
 * in a tub.
 *
 * "Hot", "cold" and "wet" are not shapes. A model of a cup of tea is the same
 * model hot or cold, and a model of a cloth is the same wet or dry. What a
 * child sees is what the heat, the cold and the water DO: steam goes up, cold
 * mist rolls down, drops fall and leave a dark patch on the floor. So those
 * are drawn here, moving, and stood beside the real models.
 *
 * - `steam`     soft puffs that rise and thin out; with `sink` they roll down
 *   and spread instead, which is the mist off something frozen.
 * - `drips`     drops falling from a line (the hem of a cloth) to the floor,
 *   and the wet patch they leave there.
 * - `watertop`  the surface of still water: a disc that shines, with a slow
 *   ring moving out across it so it is seen to be water and not paint.
 *
 * None of them throws a shadow: all of it is vapour or water.
 */

import { seeded } from './random.js';

/** One soft round puff, painted once: white in the middle, nothing at the edge. */
let puffPicture = null;
function puffTexture() {
  if (puffPicture) return puffPicture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  const pen = canvas.getContext('2d');
  const glow = pen.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(0.45, 'rgba(255,255,255,0.55)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  pen.fillStyle = glow;
  pen.fillRect(0, 0, size, size);
  puffPicture = new THREE.CanvasTexture(canvas);
  return puffPicture;
}

function noShadow(mesh) {
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

/* -------------------------------------------------------------------- steam */

AFRAME.registerComponent('steam', {
  schema: {
    /** Metres across the place the puffs start from: the mouth of the cup. */
    width: { type: 'number', default: 0.4 },
    /** Metres a puff travels before it is gone. */
    height: { type: 'number', default: 1.2 },
    /** Metres across a puff when it starts; it grows as it goes. */
    size: { type: 'number', default: 0.35 },
    puffs: { type: 'int', default: 9 },
    /** Seconds a puff lives. */
    life: { type: 'number', default: 3.2 },
    color: { type: 'color', default: '#ffffff' },
    opacity: { type: 'number', default: 0.6 },
    /** Cold mist: it rolls DOWN from where it starts and spreads, instead of rising. */
    sink: { type: 'boolean', default: false },
    seed: { type: 'int', default: 1 },
  },

  init() {
    const { puffs, color, seed } = this.data;
    const random = seeded(seed);
    this.group = new THREE.Group();
    this.puffs = [];
    for (let i = 0; i < puffs; i += 1) {
      const material = new THREE.SpriteMaterial({ map: puffTexture(), color, transparent: true, opacity: 0, depthWrite: false, fog: false });
      const sprite = noShadow(new THREE.Sprite(material));
      sprite.renderOrder = 6;
      this.group.add(sprite);
      this.puffs.push({ sprite, from: i / puffs, x: random() - 0.5, z: random() - 0.5, sway: random() * Math.PI * 2, grow: 0.8 + random() * 0.6 });
    }
    this.el.setObject3D('vapour', this.group);
  },

  tick(time) {
    const { width, height, size, life, opacity, sink } = this.data;
    const now = time / 1000 / life;
    for (const puff of this.puffs) {
      // 0 when the puff leaves the cup, 1 when it is gone.
      const t = (now + puff.from) % 1;
      const drift = Math.sin(now * Math.PI * 2 + puff.sway) * width * 0.25 * t;
      const out = sink ? 1 + t * 2.2 : 1 + t * 0.8;
      puff.sprite.position.set(
        (puff.x * width * out) / 2 + drift,
        sink ? -height * t * t : height * t,
        (puff.z * width * out) / 2,
      );
      const across = size * (1 + t * 1.6 * puff.grow);
      puff.sprite.scale.set(across, across, 1);
      // In quickly, out slowly.
      puff.sprite.material.opacity = opacity * Math.min(1, t * 6) * (1 - t) ** 1.3;
    }
  },

  remove() {
    for (const puff of this.puffs) puff.sprite.material.dispose();
    this.el.removeObject3D('vapour');
  },
});

/* -------------------------------------------------------------------- drips */

AFRAME.registerComponent('drips', {
  schema: {
    /** Metres along the hem the drops fall from. The entity stands at the middle of the hem. */
    width: { type: 'number', default: 1 },
    /** Metres from the hem down to the floor. */
    drop: { type: 'number', default: 1 },
    drops: { type: 'int', default: 7 },
    /** Metres across one drop. */
    size: { type: 'number', default: 0.05 },
    /** Metres across the wet patch on the floor, along the hem; 0 for none. */
    puddle: { type: 'number', default: 1.2 },
    color: { type: 'color', default: '#8fd0f5' },
    wet: { type: 'color', default: '#5b6b78' },
    seed: { type: 'int', default: 1 },
  },

  init() {
    const { width, drop, drops, size, puddle, color, wet, seed } = this.data;
    const random = seeded(seed);
    this.group = new THREE.Group();

    const water = new THREE.MeshStandardMaterial({ color, roughness: 0.15, metalness: 0.1, emissive: color, emissiveIntensity: 0.25 });
    const shape = new THREE.SphereGeometry(size / 2, 10, 8);
    this.fall = [];
    for (let i = 0; i < drops; i += 1) {
      const mesh = noShadow(new THREE.Mesh(shape, water));
      mesh.scale.set(1, 1.7, 1);
      this.group.add(mesh);
      // Spread along the hem, each on its own beat so they never fall as a row.
      this.fall.push({ mesh, x: ((i + 0.5) / drops - 0.5) * width + (random() - 0.5) * width * 0.08, from: random(), every: 0.9 + random() * 0.7 });
    }
    this.shape = shape;
    this.water = water;

    if (puddle > 0) {
      // The wet patch: darker than the dry floor and a little shiny, lying just above it.
      const patch = new THREE.Mesh(
        new THREE.CircleGeometry(0.5, 28).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: wet, transparent: true, opacity: 0.55, roughness: 0.2, metalness: 0.15, depthWrite: false }),
      );
      patch.scale.set(puddle, 1, puddle * 0.55);
      patch.position.y = -drop + 0.025;
      patch.renderOrder = 2;
      patch.userData.castShadow = false;
      patch.castShadow = false;
      this.patch = patch;
      this.group.add(patch);
    }
    this.el.setObject3D('drips', this.group);
  },

  tick(time) {
    const { drop } = this.data;
    const now = time / 1000;
    for (const one of this.fall) {
      // A drop hangs for the first third of its beat, growing, and then falls faster and faster.
      const t = (now / one.every + one.from) % 1;
      const hang = 0.35;
      if (t < hang) {
        const grown = 0.4 + (t / hang) * 0.6;
        one.mesh.position.set(one.x, 0, 0);
        one.mesh.scale.set(grown, grown * 1.7, grown);
      } else {
        const f = (t - hang) / (1 - hang);
        one.mesh.position.set(one.x, -drop * f * f, 0);
        one.mesh.scale.set(1, 2.2, 1);
      }
    }
  },

  remove() {
    this.shape.dispose();
    this.water.dispose();
    if (this.patch) { this.patch.geometry.dispose(); this.patch.material.dispose(); }
    this.el.removeObject3D('drips');
  },
});

/* ----------------------------------------------------------------- watertop */

AFRAME.registerComponent('watertop', {
  schema: {
    /** Metres from the middle to the edge. */
    radius: { type: 'number', default: 0.5 },
    color: { type: 'color', default: '#2f8fd0' },
    opacity: { type: 'number', default: 0.9 },
  },

  init() {
    const { radius, color, opacity } = this.data;
    this.group = new THREE.Group();
    const top = noShadow(new THREE.Mesh(
      new THREE.CircleGeometry(radius, 40).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color, transparent: opacity < 1, opacity, roughness: 0.06, metalness: 0.25 }),
    ));
    top.receiveShadow = true;
    top.userData.receiveShadow = true;
    this.group.add(top);

    // Two pale rings that widen and fade: the water is moving a little.
    this.rings = [0, 0.5].map((from) => {
      const ring = noShadow(new THREE.Mesh(
        new THREE.RingGeometry(0.92, 1, 40).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: '#e6f6ff', transparent: true, opacity: 0, depthWrite: false, fog: false }),
      ));
      ring.position.y = 0.004;
      this.group.add(ring);
      return { ring, from };
    });
    this.el.setObject3D('water', this.group);
  },

  tick(time) {
    const { radius } = this.data;
    for (const { ring, from } of this.rings) {
      const t = (time / 5200 + from) % 1;
      const across = radius * (0.15 + t * 0.8);
      ring.scale.set(across, 1, across);
      ring.material.opacity = 0.5 * Math.sin(Math.PI * t);
    }
  },

  remove() {
    this.group.traverse((one) => { one.geometry?.dispose(); one.material?.dispose(); });
    this.el.removeObject3D('water');
  },
});
