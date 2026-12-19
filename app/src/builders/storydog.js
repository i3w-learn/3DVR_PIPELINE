/**
 * The greedy dog's bridge, the dog he sees in the water, and the splash.
 *
 * The story (tools/build/storydog.js) turns on one thing a child must SEE:
 * the dog on the bridge looks down and there, in the water, is another dog
 * with a bone. So that other dog is really there, upside down in the stream,
 * dim and blue and shivering with the ripples, and when the real bone drops
 * the bone in the water comes up to meet it, they meet at the surface with a
 * splash, and both are gone.
 *
 * - `plankbridge`  a village footbridge of rough planks on two log beams,
 *                  standing on posts in the water, with a short ramp of earth
 *                  at each end. It runs along z from its origin: `length` is
 *                  the flat deck, `height` its top above the ground, `ramp`
 *                  how long each end slopes. Its origin is the middle of the
 *                  deck at ground level.
 * - `inwater`      a model seen IN the water rather than above it: the dog's
 *                  reflection, his bone's reflection, and the real bone as it
 *                  sinks. Drawn after the water, through it, dimmed and tinted
 *                  the colour of the stream, never casting a shadow. It fades
 *                  in from second `appear` and out from second `vanish` of
 *                  the step, and shivers sideways with the ripples, harder
 *                  for a while after second `stir` (the splash). Its place
 *                  is moved by `perform`, as any animal's is; the lesson
 *                  mirrors the real dog's path in the water's surface.
 * - `bonesplash`   at each second in `at`, drops jump up and rings run out
 *                  across the water from the object's origin (on the surface).
 *
 * Everything runs on the lesson's clock (lesson-seconds.js): every headset
 * sees the bone fall at the same moment, and Pause holds the splash in the
 * air. Nothing here remembers anything from frame to frame.
 */

import { stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';

const list = (text) => String(text ?? '').split(',').map((s) => s.trim()).filter(Boolean).map(Number).filter(Number.isFinite);
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };

function dispose(object) {
  object?.traverse((node) => {
    if (!node.isMesh) return;
    node.geometry.dispose();
    node.material.map?.dispose();
    node.material.dispose();
  });
}

/* ------------------------------------------------------------ the bridge -- */

/** Old grey-brown wood, its grain running along the plank. */
function woodTexture(seed, base) {
  const canvas = document.createElement('canvas');
  canvas.width = 128; canvas.height = 256;
  const g = canvas.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 128, 256);
  const random = seeded(seed);
  for (let i = 0; i < 70; i += 1) {
    const x = random() * 128;
    g.fillStyle = `rgba(${40 + random() * 30}, ${28 + random() * 20}, ${18 + random() * 12}, ${0.12 + random() * 0.2})`;
    g.fillRect(x, 0, 1 + random() * 2.5, 256);
  }
  for (let i = 0; i < 6; i += 1) {
    g.fillStyle = 'rgba(35, 24, 14, 0.35)';
    g.beginPath();
    g.ellipse(random() * 128, random() * 256, 2 + random() * 3, 5 + random() * 6, 0, 0, Math.PI * 2);
    g.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

AFRAME.registerComponent('plankbridge', {
  schema: {
    length: { type: 'number', default: 4.8 },
    width: { type: 'number', default: 0.95 },
    height: { type: 'number', default: 0.3 },
    ramp: { type: 'number', default: 0.55 },
    seed: { type: 'int', default: 5 },
  },

  init() {
    const { length, width, height, ramp, seed } = this.data;
    const random = seeded(seed);
    const group = new THREE.Group();
    const plankWood = new THREE.MeshStandardMaterial({ map: woodTexture(seed, '#8a7358'), roughness: 0.92 });
    const logWood = new THREE.MeshStandardMaterial({ map: woodTexture(seed + 1, '#5c4a37'), roughness: 0.95 });
    const earth = new THREE.MeshStandardMaterial({ color: '#7d6448', roughness: 1 });
    const add = (geometry, material, x, y, z, rx = 0, ry = 0, rz = 0) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, rz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    };

    // Two log beams along the length, the planks across them.
    const beam = 0.085;
    const under = height - 0.05 - beam;
    const logs = new THREE.CylinderGeometry(beam, beam * 1.1, length + ramp * 0.6, 8, 1);
    for (const side of [-1, 1]) add(logs, logWood, side * (width / 2 - 0.12), under, 0, Math.PI / 2, 0, 0);

    // Planks: rough, not quite even, a finger's gap between.
    const PLANK = 0.2;
    const count = Math.floor(length / PLANK);
    // One batch for all the planks and one for all the posts: a few draws for the whole bridge, not one a plank.
    const placed = new THREE.Object3D();
    const batch = (geometry, material, n, set) => {
      const many = new THREE.InstancedMesh(geometry, material, n);
      for (let i = 0; i < n; i += 1) {
        placed.position.set(0, 0, 0); placed.rotation.set(0, 0, 0); placed.scale.set(1, 1, 1);
        set(i, placed);
        placed.updateMatrix();
        many.setMatrixAt(i, placed.matrix);
      }
      many.castShadow = true;
      many.receiveShadow = true;
      group.add(many);
    };
    batch(new THREE.BoxGeometry(1, 1, 1), plankWood, count, (i, o) => {
      o.position.set((random() - 0.5) * 0.05, height - 0.025, -length / 2 + PLANK * (i + 0.5));
      o.rotation.set(0, (random() - 0.5) * 0.06, (random() - 0.5) * 0.03);
      o.scale.set(width * (0.94 + random() * 0.1), 0.045 + random() * 0.01, PLANK - 0.025);
    });

    // Posts down into the stream, in pairs: at the ends and every metre and a half.
    const pairs = Math.max(2, Math.round(length / 1.5) + 1);
    const tall = under + 0.25;
    batch(new THREE.CylinderGeometry(0.06, 0.07, 1, 7), logWood, pairs * 2, (i, o) => {
      const z = -length / 2 + (length * Math.floor(i / 2)) / (pairs - 1);
      const side = i % 2 ? 1 : -1;
      o.position.set(side * (width / 2 - 0.1), tall / 2 - 0.25, z);
      o.rotation.set((random() - 0.5) * 0.08, 0, (random() - 0.5) * 0.08);
      o.scale.set(1, tall, 1);
    });

    // A low hand-rope on one side: two posts at each end and a sagging rope between, on the left.
    // The child must see straight down past the right-hand edge into the water, so that side is open.
    const rope = new THREE.MeshStandardMaterial({ color: '#b59b6e', roughness: 1 });
    const left = -width / 2 + 0.05;
    const railZ = [-length / 2 + 0.1, 0, length / 2 - 0.1];
    batch(new THREE.CylinderGeometry(0.035, 0.04, 0.75, 6), logWood, railZ.length, (i, o) => o.position.set(left, height + 0.35, railZ[i]));
    const points = [];
    for (let i = 0; i <= 24; i += 1) {
      const k = i / 24;
      const z = -length / 2 + 0.1 + k * (length - 0.2);
      const between = (k * 2) % 1;
      points.push(new THREE.Vector3(left, height + 0.68 - Math.sin(between * Math.PI) * 0.09, z));
    }
    const ropeLine = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 48, 0.012, 5, false), rope, 0, 0, 0);
    ropeLine.castShadow = false;

    // A ramp of beaten earth at each end, from the ground up to the planks.
    for (const end of [-1, 1]) {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.lineTo(ramp, 0);
      shape.lineTo(0, height - 0.02);
      shape.lineTo(0, 0);
      const wedge = new THREE.ExtrudeGeometry(shape, { depth: width + 0.2, bevelEnabled: false });
      wedge.translate(0, 0, -(width + 0.2) / 2);
      // The wedge is drawn in x/y; turned so its slope runs along z, away from the deck.
      const mesh = add(wedge, earth, 0, 0, end * (length / 2), 0, end > 0 ? -Math.PI / 2 : Math.PI / 2, 0);
      mesh.castShadow = false;
    }

    this.el.setObject3D('mesh', group);
  },

  remove() {
    dispose(this.el.getObject3D('mesh'));
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------- a thing in the water -- */

/**
 * Teach a material to be hidden as if each of its points lay where the eye's
 * line to it crosses the water's surface (height `surface`): what a
 * reflection is, to the eye. Only the depth changes; it is drawn where it is.
 */
function onSurface(material, surface) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSurface = { value: surface };
    shader.vertexShader = `uniform float uSurface;\n${shader.vertexShader}`.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      {
        vec4 seen = modelMatrix * vec4(transformed, 1.0);
        float k = (cameraPosition.y - uSurface) / max(cameraPosition.y - seen.y, 0.0001);
        vec3 met = cameraPosition + (seen.xyz - cameraPosition) * clamp(k, 0.0, 1.0);
        vec4 there = projectionMatrix * viewMatrix * vec4(met, 1.0);
        gl_Position.z = there.z / there.w * gl_Position.w;
      }`,
    );
  };
  material.customProgramCacheKey = () => 'inwater-surface';
}

AFRAME.registerComponent('inwater', {
  schema: {
    model: { type: 'string', default: '' },
    /** How strongly it shows through the water, at most (0–1). */
    opacity: { type: 'number', default: 0.55 },
    /** The colour the water gives it: its own colours are multiplied by this. */
    tint: { type: 'color', default: '#8fa7a8' },
    /** Seconds of the step it fades in from (over 0.8 s) and out from (over 1.2 s; -1: never). */
    appear: { type: 'number', default: 0 },
    vanish: { type: 'number', default: -1 },
    /** How far it shivers from side to side in still water, as a share of its size. */
    wobble: { type: 'number', default: 0.025 },
    /** The second of the step the water is stirred (the splash): it shivers hard, then calms. -1: never. */
    stir: { type: 'number', default: -1 },
    /**
     * The height of the water's surface in the land, in metres. Each point of
     * it is then hidden or not as if it lay ON the surface, where the eye
     * meets the water: the planks of the bridge hide the part of the dog in
     * the water that is under them, and the stream bed (the ground, which is
     * flat under the water too) never hides any of it. Out of the water
     * (`none`) it is drawn over everything.
     */
    surface: { type: 'number', default: -999 },
  },

  init() {
    this.materials = [];
    this.loaded = this.loaded.bind(this);
    this.el.addEventListener('model-loaded', this.loaded);
    this.el.setAttribute('gltf-model', `assets/models/${this.data.model}.glb`);
  },

  /** Every part of it seen in the water: after the water is drawn, over it, never hidden by the stream bed. */
  loaded() {
    const model = this.el.getObject3D('mesh');
    if (!model) return;
    this.model = model;
    this.base = { scale: model.scale.clone(), x: model.position.x };
    const tint = new THREE.Color(this.data.tint);
    const { surface } = this.data;
    model.traverse((o) => {
      if (!o.isMesh) return;
      const material = o.material.clone();
      material.color?.multiply(tint);
      if (material.emissive) material.emissive.setRGB(0, 0, 0);
      material.transparent = true;
      material.depthWrite = false;
      material.opacity = 0;
      if (surface > -999) onSurface(material, surface);
      else material.depthTest = false;
      o.material = material;
      o.renderOrder = 4;
      o.castShadow = false;
      o.receiveShadow = false;
      o.userData.castShadow = false;
      o.userData.receiveShadow = false;
      o.frustumCulled = false;
      this.materials.push(material);
    });
    this.tick();
  },

  tick() {
    if (!this.model) return;
    const { opacity, appear, vanish, wobble, stir } = this.data;
    const t = stepSeconds();
    let show = smooth((t - appear) / 0.8);
    if (vanish >= 0) show *= 1 - smooth((t - vanish) / 1.2);
    let shiver = wobble;
    if (stir >= 0 && t >= stir) shiver += 0.14 * Math.exp(-(t - stir) / 1.6);
    const wave = Math.sin(t * 6.3) * 0.6 + Math.sin(t * 9.7 + 1.3) * 0.4;
    const { scale, x } = this.base;
    this.model.scale.set(scale.x * (1 + shiver * wave), scale.y * (1 - shiver * 0.5 * wave), scale.z);
    this.model.position.x = x + shiver * 0.6 * Math.sin(t * 4.1);
    // A stirred surface breaks the picture up: it dims while the rings run.
    const broken = stir >= 0 && t >= stir ? 1 - 0.55 * Math.exp(-(t - stir) / 1.4) : 1;
    for (const material of this.materials) material.opacity = opacity * show * broken;
  },

  remove() {
    this.el.removeEventListener('model-loaded', this.loaded);
    for (const material of this.materials) material.dispose();
  },
});

/* ------------------------------------------------------------ the splash -- */

const DROPS = 14;
const RINGS = 3;

AFRAME.registerComponent('bonesplash', {
  schema: {
    at: { type: 'string', default: '' },
    size: { type: 'number', default: 1 },
    seed: { type: 'int', default: 3 },
  },

  init() {
    const { size, seed } = this.data;
    const random = seeded(seed);
    this.times = list(this.data.at);
    const group = new THREE.Group();

    const ringMaterial = new THREE.MeshBasicMaterial({ color: '#e8f2f2', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    this.rings = [];
    for (let i = 0; i < RINGS; i += 1) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40), ringMaterial.clone());
      ring.rotation.x = -Math.PI / 2;
      ring.renderOrder = 5;
      group.add(ring);
      this.rings.push(ring);
    }

    const dropMaterial = new THREE.MeshBasicMaterial({ color: '#f2f8f8', transparent: true, opacity: 0.9, depthWrite: false });
    const drop = new THREE.SphereGeometry(0.022 * size, 6, 4);
    this.drops = [];
    for (let i = 0; i < DROPS; i += 1) {
      const angle = (i / DROPS) * Math.PI * 2 + random() * 0.4;
      const out = (0.45 + random() * 0.6) * size;
      const up = (1.6 + random() * 1.4) * size;
      const mesh = new THREE.Mesh(drop, dropMaterial);
      mesh.renderOrder = 5;
      mesh.visible = false;
      group.add(mesh);
      this.drops.push({ mesh, vx: Math.cos(angle) * out, vz: Math.sin(angle) * out, vy: up });
    }
    this.size = size;
    this.el.setObject3D('mesh', group);
    this.tick();
  },

  tick() {
    if (!this.rings) return;
    const t = stepSeconds();
    // The latest splash that has happened.
    let since = -1;
    for (const at of this.times) if (t >= at) since = t - at;
    const live = since >= 0;
    this.rings.forEach((ring, i) => {
      const age = since - i * 0.35;
      const on = live && age >= 0 && age < 2.4;
      ring.visible = on;
      if (!on) return;
      const r = (0.08 + age * 0.55) * this.size;
      ring.scale.set(r, r, 1);
      ring.material.opacity = 0.75 * (1 - age / 2.4);
    });
    const G = 9.8;
    for (const d of this.drops) {
      const y = live ? d.vy * since - (G / 2) * since * since : -1;
      d.mesh.visible = live && y > 0;
      if (d.mesh.visible) d.mesh.position.set(d.vx * since, y, d.vz * since);
    }
  },

  remove() {
    dispose(this.el.getObject3D('mesh'));
    this.el.removeObject3D('mesh');
  },
});
