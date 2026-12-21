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
 * And for the yard where the story begins, with the dog two steps from the
 * child:
 *
 * - `dogact`       what a dog does with his head and his tail, on top of his
 *                  walk (behaviours/perform.js moves him about; his one clip
 *                  is a walk). He puts his nose down and sniffs, looks round
 *                  at the child, cocks his head, wags his tail, at the
 *                  seconds the lesson gives. It finds the dog by name (`of`).
 * - `inmouth`      a thing that lies where the lesson put it until second
 *                  `from`, and from then on is in the dog's jaws, wherever
 *                  his head goes: the bone.
 * - `yardmark`     something flat on the yard's mud floor: the darker patch
 *                  washed with cow dung in front of the door, with its border
 *                  of white rice-flour dots, or the wet earth round the pump.
 * - `tulsi`        the tulsi plant of a village house, on its painted mud
 *                  stand, with a lamp in its niche.
 * - `washing`      a line between two bamboo poles with the day's washing on
 *                  it, stirring in the wind.
 * - `yardonly`     the small things of the yard (hens, pots, the pump) are
 *                  drawn only while the child stands in it: from the stream,
 *                  twenty metres off, they are specks that cost as much to
 *                  draw as the dog.
 *
 * Everything runs on the lesson's clock (lesson-seconds.js): every headset
 * sees the bone fall at the same moment, and Pause holds the splash in the
 * air. Nothing here remembers anything from frame to frame.
 */

import { lessonSeconds, stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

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


/* ------------------------------------------- the dog's head and his tail -- */

const DEG = Math.PI / 180;

/** "second value, second value, …" as [[second, value], …], in order of time. */
function keys(text) {
  return String(text ?? '').split(',').map((one) => one.trim().split(/\s+/).map(Number))
    .filter((one) => one.length >= 2 && one.every(Number.isFinite)).sort((a, b) => a[0] - b[0]);
}

/** The value at second `t`: held before the first and after the last, eased between two. */
function valueAt(list, t) {
  if (!list.length) return 0;
  if (t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i += 1) {
    if (t < list[i][0]) {
      const [t0, a] = list[i - 1], [t1, b] = list[i];
      return a + (b - a) * smooth((t - t0) / (t1 - t0));
    }
  }
  return list[list.length - 1][1];
}

/**
 * A joint to turn a bone at, that the model's own movement knows nothing of:
 * an empty thing put between the bone and what it hangs from. The walk goes
 * on writing the bone; what is set here is added on top of it.
 */
function jointAbove(bone) {
  const joint = new THREE.Object3D();
  joint.name = `${bone.name}-turned`;
  bone.parent.add(joint);
  joint.add(bone);
  return { joint, bone };
}

const turned = new THREE.Quaternion();
const lever = new THREE.Vector3();
const euler = new THREE.Euler();

/** Turn the bone about its own root by these angles (radians, about the axes of what it hangs from). */
function turn({ joint, bone }, x, y, z) {
  turned.setFromEuler(euler.set(x, y, z, 'ZXY'));
  joint.quaternion.copy(turned);
  // About the bone's root, not about the root of what it hangs from.
  joint.position.copy(bone.position).sub(lever.copy(bone.position).applyQuaternion(turned));
}

/** The dog's bones, by the names its maker gave them (three.js drops the dots). */
const BONES = { neck: 'Neck1_14', head: 'Head_1', tail: 'Tail1_37', tailEnd: 'Tail3_35', chest: 'Torso_23', armL: 'FrontShoulderL_18', armR: 'FrontShoulderR_21' };

AFRAME.registerComponent('dogact', {
  schema: {
    /** The name of the dog it acts for. */
    of: { type: 'string', default: '' },
    /** Degrees his nose is down, as "second degrees, …" of the step. Up is negative. */
    nod: { type: 'string', default: '' },
    /** Degrees his head is turned to his own left (right is negative). */
    look: { type: 'string', default: '' },
    /** Degrees his head is cocked to one side. */
    cock: { type: 'string', default: '' },
    /** How hard his tail wags (0: still, 1: a happy dog), and how high he carries it in degrees. */
    wag: { type: 'string', default: '' },
    carry: { type: 'string', default: '' },
    /** How hard he is sniffing (0: not, 1: his nose going), as "second share, …". */
    sniff: { type: 'string', default: '' },
    /** Degrees his chest is let down between his front legs, to get his nose to the ground. */
    bow: { type: 'string', default: '' },
  },

  init() {
    const d = this.data;
    this.parts = Object.fromEntries(['nod', 'look', 'cock', 'wag', 'carry', 'sniff', 'bow'].map((name) => [name, keys(d[name])]));
    this.joints = null;
  },

  /** Find the dog and put a joint above each bone that is turned. Not until his model has come. */
  bind() {
    const dog = this.el.sceneEl.querySelector(`#${this.data.of}`);
    const model = dog?.getObject3D('mesh');
    if (!model) return false;
    const found = {};
    for (const [part, name] of Object.entries(BONES)) {
      const bone = model.getObjectByName(name);
      if (!bone) return false;
      found[part] = jointAbove(bone);
    }
    // How long his front leg is, and how far in front of the joint in his chest it hangs: what a bow is worked out from.
    // In the armature's own measure, at rest; only the one over the other matters.
    const where = (bone) => bone.getWorldPosition(new THREE.Vector3());
    dog.object3D.updateWorldMatrix(true, true);
    const shoulder = where(found.armL.bone), chest = where(found.chest.bone), ground = where(dog.object3D);
    this.leg = Math.max(0.01, shoulder.y - ground.y);
    this.span = Math.hypot(shoulder.x - chest.x, shoulder.z - chest.z);
    this.dog = dog;
    this.joints = found;
    return true;
  },

  tick() {
    if (!this.joints && !this.bind()) return;
    if (!this.dog.object3D.visible) return;
    const t = stepSeconds();
    const p = this.parts;
    const at = (name) => valueAt(p[name], t);
    const j = this.joints;

    // His chest down between his front legs: the legs reach forward as it sinks, so his paws stay on the ground.
    const bow = at('bow') * DEG;
    const reach = bow + Math.acos(Math.max(0.3, 1 - (this.span * Math.sin(bow)) / this.leg));
    turn(j.chest, bow, 0, 0);
    turn(j.armL, reach, 0, 0);
    turn(j.armR, reach, 0, 0);

    // His nose down: most of it in his neck, the rest in his head. Sniffing, his nose goes in quick little dips.
    const sniff = at('sniff');
    const nod = (at('nod') + sniff * (3.5 * Math.sin(t * 19) + 2.5 * Math.sin(t * 31 + 1))) * DEG;
    const look = at('look') * DEG;
    const cock = at('cock') * DEG;
    // The bones' own x lies across him, pointing to his right: a turn the other way about it puts his nose down.
    turn(j.neck, -nod * 0.62, 0, look * 0.55);
    turn(j.head, -nod * 0.38, cock, look * 0.45);

    // His tail: carried up or down, and wagging from its root, its end a little behind the root.
    const wag = at('wag');
    const carry = at('carry') * DEG;
    const beat = t * 15;
    turn(j.tail, carry, 0, wag * 0.6 * Math.sin(beat));
    turn(j.tailEnd, carry * 0.4, 0, wag * 0.5 * Math.sin(beat - 0.9));
  },

  remove() {
    // Put his bones back as they were, should he outlive this.
    for (const { joint, bone } of Object.values(this.joints ?? {})) {
      joint.parent?.add(bone);
      joint.removeFromParent();
    }
  },
});

/* ------------------------------------------------- the bone in his jaws -- */

const mouthAt = new THREE.Vector3();
const mouthTurn = new THREE.Quaternion();
const parentTurn = new THREE.Quaternion();
const headMatrix = new THREE.Matrix4();

AFRAME.registerComponent('inmouth', {
  schema: {
    model: { type: 'string', default: 'realbone' },
    /** The name of the dog that takes it. */
    of: { type: 'string', default: '' },
    /** The second of the step he takes it at; before that it lies where the lesson put it. */
    from: { type: 'number', default: 0 },
    /** Where his jaws are from the root of his head bone: forward along his muzzle and up, in metres at the dog's stored size. */
    forward: { type: 'number', default: 0.2 },
    up: { type: 'number', default: -0.085 },
    /** How much of its own red, green and blue it is drawn with. */
    tint: { type: 'vec3', default: { x: 1, y: 1, z: 1 } },
  },

  init() {
    this.loaded = this.loaded.bind(this);
    this.el.addEventListener('model-loaded', this.loaded);
    this.el.setAttribute('gltf-model', `assets/models/${this.data.model}.glb`);
    this.lying = null;
  },

  loaded() {
    const { tint } = this.data;
    const colour = new THREE.Color().setRGB(tint.x, tint.y, tint.z, THREE.LinearSRGBColorSpace);
    this.el.getObject3D('mesh')?.traverse((o) => {
      if (!o.isMesh) return;
      o.material = o.material.clone();
      o.material.color?.multiply(colour);
    });
  },

  tick() {
    const o = this.el.object3D;
    // Where the lesson laid it, kept from the first moment.
    if (!this.lying) this.lying = { at: o.position.clone(), turn: o.quaternion.clone() };
    if (!this.head) {
      const dog = this.el.sceneEl.querySelector(`#${this.data.of}`);
      this.head = dog?.getObject3D('mesh')?.getObjectByName(BONES.head) ?? null;
      this.dog = dog;
    }
    const t = stepSeconds();
    const held = this.head ? smooth((t - this.data.from) / 0.16) : 0;
    if (held <= 0 || !o.parent) {
      o.position.copy(this.lying.at);
      o.quaternion.copy(this.lying.turn);
      return;
    }
    // His head as it is now, in the land: the bones may be a frame behind his walk, which nobody can see.
    this.dog.object3D.updateWorldMatrix(true, false);
    this.head.updateWorldMatrix(true, false);
    headMatrix.copy(this.head.matrixWorld);
    // The head bone lies along his muzzle (its y), its z up out of his skull; its size is the armature's, so the metres are divided by it.
    const size = lever.setFromMatrixColumn(headMatrix, 1).length() / this.dog.object3D.scale.y;
    mouthAt.set(0, this.data.forward / size, this.data.up / size).applyMatrix4(headMatrix);
    mouthTurn.setFromRotationMatrix(headMatrix.extractRotation(headMatrix));
    // Out of the land's measure into this thing's own (the land slides under the child: travel.js).
    o.parent.updateWorldMatrix(true, false);
    o.parent.worldToLocal(mouthAt);
    mouthTurn.premultiply(o.parent.getWorldQuaternion(parentTurn).invert());
    o.position.lerpVectors(this.lying.at, mouthAt, held);
    o.quaternion.slerpQuaternions(this.lying.turn, mouthTurn, held);
  },

  remove() {
    this.el.removeEventListener('model-loaded', this.loaded);
  },
});


/* ------------------------------------------------- marks on the mud floor -- */

/** A closed line round a box, not quite straight: nothing swept or washed by hand has a ruled edge. */
function handDrawn(g, w, h, inset, random, wobble) {
  const corner = Math.min(w, h) * 0.16;
  const points = [];
  const side = (x0, y0, x1, y1) => { for (let k = 0; k < 8; k += 1) points.push([x0 + ((x1 - x0) * k) / 8, y0 + ((y1 - y0) * k) / 8]); };
  side(inset + corner, inset, w - inset - corner, inset);
  side(w - inset, inset + corner, w - inset, h - inset - corner);
  side(w - inset - corner, h - inset, inset + corner, h - inset);
  side(inset, h - inset - corner, inset, inset + corner);
  g.beginPath();
  points.forEach(([x, y], i) => {
    const px = x + (random() - 0.5) * wobble, py = y + (random() - 0.5) * wobble;
    if (i) g.lineTo(px, py); else g.moveTo(px, py);
  });
  g.closePath();
}

/** The patch in front of the door, washed with cow dung and water: darker and smoother than the swept yard, the hand's strokes still in it, white dots of rice flour round it. */
function lipaiPicture(w, h, seed) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d');
  const random = seeded(seed);
  g.lineJoin = 'round';
  g.shadowColor = 'rgba(84, 62, 36, 0.9)';
  g.shadowBlur = 10;
  g.fillStyle = 'rgba(88, 66, 38, 0.95)';
  handDrawn(g, w, h, 16, random, 9);
  g.fill();
  g.shadowBlur = 0;
  // The strokes of the hand that spread it: rows of half rounds, each row over the one before.
  g.save();
  handDrawn(g, w, h, 20, random, 6);
  g.clip();
  const R = w / 11;
  for (let row = 0; row * R * 0.62 < h + R; row += 1) {
    for (let k = -1; k * R * 1.7 < w + R; k += 1) {
      const x = k * R * 1.7 + (row % 2) * R * 0.85 + (random() - 0.5) * 8, y = row * R * 0.62 + (random() - 0.5) * 6;
      for (let ring = 0; ring < 4; ring += 1) {
        g.strokeStyle = ring % 2 ? `rgba(52, 38, 20, ${0.2 + random() * 0.12})` : `rgba(140, 110, 70, ${0.16 + random() * 0.1})`;
        g.lineWidth = 2 + random() * 2.5;
        g.beginPath();
        g.arc(x, y, R * (0.3 + ring * 0.2), Math.PI * 1.02, Math.PI * 1.98);
        g.stroke();
      }
    }
  }
  g.restore();
  // The border: a line of rice flour and a row of dots inside it.
  g.strokeStyle = 'rgba(246, 240, 224, 0.92)';
  g.lineWidth = 5;
  handDrawn(g, w, h, 34, random, 3);
  g.stroke();
  g.fillStyle = 'rgba(248, 243, 230, 0.95)';
  const dots = (x0, y0, x1, y1) => {
    const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 30);
    for (let k = 0; k <= n; k += 1) { g.beginPath(); g.arc(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, 4.5, 0, Math.PI * 2); g.fill(); }
  };
  const d = 56;
  dots(d + 20, d, w - d - 20, d); dots(d + 20, h - d, w - d - 20, h - d); dots(d, d + 20, d, h - d - 20); dots(w - d, d + 20, w - d, h - d - 20);
  return canvas;
}

/** Wet earth: where the water from the pump falls and runs, dark, darkest in the middle. */
function wetPicture(w, h, seed) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d');
  const random = seeded(seed);
  for (let i = 0; i < 26; i += 1) {
    const far = i < 8 ? 0.12 : 0.3;
    const x = w * (0.5 + (random() - 0.5) * far * 2), y = h * (0.5 + (random() - 0.5) * far * 2);
    const r = Math.min(w, h) * (0.1 + random() * 0.16);
    const blot = g.createRadialGradient(x, y, 0, x, y, r);
    blot.addColorStop(0, 'rgba(66, 44, 28, 0.42)');
    blot.addColorStop(0.6, 'rgba(74, 50, 32, 0.24)');
    blot.addColorStop(1, 'rgba(80, 56, 36, 0)');
    g.fillStyle = blot;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return canvas;
}

/**
 * What a morning's sweeping leaves on a mud floor: long curved strokes of the broom, each a hair lighter or darker than
 * the floor, and the floor itself patchy, darker where water was thrown and paler where feet have worn it. Faint, and
 * nothing at its edge, so it lies over the floor without a border.
 */
function sweptPicture(w, h, seed) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d');
  const random = seeded(seed);
  // Patches.
  for (let i = 0; i < 46; i += 1) {
    const x = w * (0.08 + random() * 0.84), y = h * (0.08 + random() * 0.84);
    const r = Math.min(w, h) * (0.06 + random() * 0.12);
    const dark = random() < 0.62;
    const blot = g.createRadialGradient(x, y, 0, x, y, r);
    blot.addColorStop(0, dark ? `rgba(104, 62, 34, ${0.14 + random() * 0.14})` : `rgba(240, 210, 164, ${0.07 + random() * 0.09})`);
    blot.addColorStop(1, dark ? 'rgba(112, 70, 40, 0)' : 'rgba(240, 214, 170, 0)');
    g.fillStyle = blot;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // The broom: bundles of fine strokes, a little curved, each bundle swept one way.
  g.lineCap = 'round';
  for (let fan = 0; fan < 90; fan += 1) {
    const x = w * (0.1 + random() * 0.8), y = h * (0.12 + random() * 0.76);
    const way = (random() - 0.5) * 1.2, long = w * (0.035 + random() * 0.05);
    for (let k = 0; k < 8; k += 1) {
      const a = way + (k - 4) * 0.05, off = (k - 4) * 3.2;
      const x0 = x - Math.sin(way) * off, y0 = y + Math.cos(way) * off;
      g.strokeStyle = k % 2 ? `rgba(98, 60, 34, ${0.05 + random() * 0.06})` : `rgba(246, 222, 184, ${0.04 + random() * 0.06})`;
      g.lineWidth = 1 + random() * 1.4;
      g.beginPath();
      g.moveTo(x0, y0);
      g.quadraticCurveTo(x0 + Math.cos(a) * long * 0.5, y0 + Math.sin(a) * long * 0.5 - 6, x0 + Math.cos(a) * long, y0 + Math.sin(a) * long);
      g.stroke();
    }
  }
  // Small stones and bits of straw.
  for (let i = 0; i < 420; i += 1) {
    const x = w * (0.06 + random() * 0.88), y = h * (0.06 + random() * 0.88);
    g.fillStyle = random() < 0.5 ? `rgba(86, 58, 36, ${0.25 + random() * 0.25})` : `rgba(236, 214, 160, ${0.3 + random() * 0.3})`;
    g.fillRect(x, y, 1 + random() * 2.4, 1 + random() * 1.4);
  }
  return canvas;
}

AFRAME.registerComponent('yardmark', {
  schema: {
    kind: { type: 'string', default: 'lipai' },
    width: { type: 'number', default: 3 },
    depth: { type: 'number', default: 2 },
    seed: { type: 'int', default: 7 },
  },

  init() {
    const { kind, width, depth, seed } = this.data;
    const w = kind === 'swept' ? 1024 : 512, h = Math.max(64, Math.round((w * depth) / width));
    const picture = { wet: wetPicture, swept: sweptPicture }[kind] ?? lipaiPicture;
    const map = new THREE.CanvasTexture(picture(w, h, seed));
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const material = new THREE.MeshStandardMaterial({
      map, transparent: true, depthWrite: false, roughness: kind === 'wet' ? 0.7 : 1, metalness: 0,
    });
    const geometry = new THREE.PlaneGeometry(width, depth);
    geometry.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.renderOrder = 1;
    // Flat on the floor: it takes the dog's shadow and throws none.
    mesh.userData.castShadow = false;
    this.el.setObject3D('mesh', mesh);
  },

  remove() {
    dispose(this.el.getObject3D('mesh'));
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------- the tulsi -- */

AFRAME.registerComponent('tulsi', {
  schema: {
    /** The whole height, stand and plant, in metres. */
    height: { type: 'number', default: 1.45 },
    wall: { type: 'color', default: '#c9713f' },
    band: { type: 'color', default: '#f3ead8' },
    seed: { type: 'int', default: 11 },
  },

  init() {
    const { height, wall, band, seed } = this.data;
    const random = seeded(seed);
    const k = height / 1.45;
    const box = (w, h, d, y, color, shade = [0.8, 1.04]) => ({ geometry: new THREE.BoxGeometry(w * k, h * k, d * k), matrix: place(0, (y + h / 2) * k, 0), color, shade, flat: true });
    const parts = [
      // The stand of painted mud: a wide foot, the square body with white bands, a lip, and the tub the plant grows in.
      box(0.78, 0.1, 0.78, 0, band),
      box(0.66, 0.08, 0.66, 0.1, wall),
      box(0.5, 0.5, 0.5, 0.18, wall, [0.74, 1.04]),
      box(0.52, 0.05, 0.52, 0.24, band),
      box(0.52, 0.05, 0.52, 0.58, band),
      box(0.64, 0.07, 0.64, 0.68, wall),
      box(0.56, 0.06, 0.56, 0.75, band),
      box(0.46, 0.16, 0.46, 0.81, wall, [0.8, 1.05]),
      box(0.4, 0.02, 0.4, 0.96, '#4a3524'),
      // The niche for the evening lamp, on the side the child sees.
      { geometry: new THREE.BoxGeometry(0.17 * k, 0.2 * k, 0.03 * k), matrix: place(0, 0.42 * k, 0.25 * k), color: '#3a2417', flat: true },
      { geometry: new THREE.CylinderGeometry(0.085 * k, 0.085 * k, 0.03 * k, 12, 1, false, 0, Math.PI), matrix: place(0, 0.52 * k, 0.25 * k, { rx: Math.PI / 2, rz: Math.PI / 2 }), color: '#3a2417', flat: true },
      { geometry: new THREE.SphereGeometry(0.035 * k, 8, 6), matrix: place(0, 0.36 * k, 0.27 * k, { sy: 0.6 }), color: '#a65a34' },
    ];
    // The plant: a few woody stems, a round bush of small leaves, and the flower spikes standing out of it.
    const top = 0.97 * k;
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 + random();
      const out = (0.05 + random() * 0.09) * k;
      parts.push(rod([0, top, 0], [Math.cos(a) * out, top + (0.2 + random() * 0.1) * k, Math.sin(a) * out], 0.012 * k, '#5d4a2e', 5));
    }
    for (let i = 0; i < 16; i += 1) {
      const a = random() * Math.PI * 2, up = random();
      const out = (0.05 + random() * 0.19) * Math.sin(Math.PI * (0.25 + up * 0.7)) * k;
      const r = (0.085 + random() * 0.06) * k;
      parts.push({
        geometry: new THREE.IcosahedronGeometry(1, 1), lumpy: 0.5,
        matrix: place(Math.cos(a) * out, top + (0.18 + up * 0.32) * k, Math.sin(a) * out, { sx: r, sy: r * 0.8, sz: r, ry: random() * 3 }),
        color: ['#3f7032', '#4c8239', '#35622c', '#5a8f3f'][i % 4], shade: [0.62, 1.12],
      });
    }
    for (let i = 0; i < 7; i += 1) {
      const a = random() * Math.PI * 2, out = random() * 0.13 * k;
      parts.push({
        geometry: new THREE.ConeGeometry(0.014 * k, 0.11 * k, 5),
        matrix: place(Math.cos(a) * out, top + (0.56 + random() * 0.05) * k, Math.sin(a) * out, { rx: (random() - 0.5) * 0.5, rz: (random() - 0.5) * 0.5 }),
        color: '#7a4f6a', shade: [0.85, 1.1],
      });
    }
    this.el.setObject3D('mesh', new THREE.Mesh(mergeParts(parts), flatMaterial()));

    // The lamp's flame: it is the light, so the sun does not shade it.
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.02 * k, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffc23d' }));
    flame.scale.set(0.8, 1.8, 0.8);
    flame.position.set(0, 0.405 * k, 0.272 * k);
    flame.userData.castShadow = false;
    this.el.setObject3D('flame', flame);
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
    dispose(this.el.getObject3D('flame'));
    this.el.removeObject3D('flame');
  },
});

/* ----------------------------------------------------------- the washing -- */

/** A cloth's picture: its colour, a woven border along its hem, and stripes or checks if it has them. */
function clothPicture({ color, border, stripes, checks }) {
  const canvas = document.createElement('canvas');
  canvas.width = 128; canvas.height = 128;
  const g = canvas.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0, 0, 128, 128);
  if (checks) {
    g.fillStyle = checks;
    for (let i = 0; i < 128; i += 16) { g.fillRect(i, 0, 5, 128); g.fillRect(0, i, 128, 5); }
  }
  if (stripes) {
    g.fillStyle = stripes;
    for (let i = 10; i < 128; i += 24) g.fillRect(0, i, 128, 6);
  }
  if (border) {
    g.fillStyle = border;
    g.fillRect(0, 106, 128, 16);
    g.fillRect(0, 98, 128, 3);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** The washing on the line, from one pole to the other: how far along (0–1), how wide and how long it hangs, and what it looks like. */
const WASHING = [
  { along: 0.24, wide: 1.5, drop: 1.12, color: '#c2264f', border: '#f0c341' },                 // a sari, folded over the line
  { along: 0.52, wide: 0.72, drop: 0.86, color: '#f4f1e8', stripes: 'rgba(60, 90, 160, 0.0)' }, // a white kurta
  { along: 0.69, wide: 0.5, drop: 0.52, color: '#f2b632', border: '#d4552a' },                  // a child's frock
  { along: 0.86, wide: 0.62, drop: 0.95, color: '#f1ede2', checks: '#3d6fb5' },                 // a checked towel
];

AFRAME.registerComponent('washing', {
  schema: {
    length: { type: 'number', default: 5 },
    height: { type: 'number', default: 2.05 },
    seed: { type: 'int', default: 4 },
  },

  init() {
    const { length, height, seed } = this.data;
    const random = seeded(seed);
    const group = new THREE.Group();
    const half = length / 2;
    const sag = 0.1;
    const lineAt = (k) => height - 0.06 - Math.sin(k * Math.PI) * sag;

    // Two bamboo poles, each leaning a little, and the line between their tops.
    const parts = [];
    for (const side of [-1, 1]) {
      parts.push(rod([side * (half + 0.06), 0, 0], [side * half, height, 0], 0.035, '#b99a5b', 7));
      for (const ring of [0.5, 1.05, 1.6]) parts.push(rod([side * (half + 0.06 - 0.03 * ring), ring - 0.012, 0], [side * (half + 0.06 - 0.03 * ring), ring + 0.012, 0], 0.04, '#8f7440', 7));
    }
    const points = [];
    for (let i = 0; i <= 16; i += 1) points.push(new THREE.Vector3(-half + (length * i) / 16, lineAt(i / 16), 0));
    parts.push({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, 0.008, 4, false), color: '#d9cdb0' });
    group.add(new THREE.Mesh(mergeParts(parts), flatMaterial()));

    // Each thing hangs from the line by its top edge and swings about it; its folds are in its shape.
    this.cloths = WASHING.map((look, n) => {
      const geometry = new THREE.PlaneGeometry(look.wide, look.drop, 8, 6);
      geometry.translate(0, -look.drop / 2, 0);
      const p = geometry.getAttribute('position');
      const lean = random() * 6;
      for (let i = 0; i < p.count; i += 1) {
        const down = -p.getY(i) / look.drop;
        p.setZ(i, Math.sin((p.getX(i) / look.wide) * 9 + lean) * 0.035 * (0.3 + down));
      }
      geometry.computeVertexNormals();
      const material = new THREE.MeshStandardMaterial({ map: clothPicture(look), roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(-half + length * look.along, lineAt(look.along) + 0.005, 0);
      group.add(mesh);
      return { mesh, phase: n * 1.7 + random() * 2, far: 0.05 + random() * 0.04 };
    });
    this.el.setObject3D('mesh', group);
    this.tick();
  },

  /** A light wind: each cloth swings a little about the line, in its own time. */
  tick() {
    if (!this.cloths) return;
    // On the lesson's clock, not the step's: the wind does not start again with each sentence.
    const t = lessonSeconds();
    for (const { mesh, phase, far } of this.cloths) mesh.rotation.x = far * (Math.sin(t * 1.3 + phase) + 0.5 * Math.sin(t * 2.1 + phase * 2));
  },

  remove() {
    // The poles are drawn in the paint every built thing shares (flatMaterial): only their shape is this thing's own.
    this.el.getObject3D('mesh')?.children[0]?.geometry.dispose();
    for (const { mesh } of this.cloths ?? []) { mesh.geometry.dispose(); mesh.material.map.dispose(); mesh.material.dispose(); }
    this.el.removeObject3D('mesh');
  },
});


/* ------------------------------------- small things, only from close by -- */

const eye = new THREE.Vector3();
const here = new THREE.Vector3();

AFRAME.registerComponent('yardonly', {
  schema: {
    /** The names of the things, with commas between. */
    ids: { type: 'string', default: '' },
    /** They are drawn while the child is within this many metres of where this is put. */
    within: { type: 'number', default: 12 },
  },

  init() {
    this.names = this.data.ids.split(',').map((name) => name.trim()).filter(Boolean);
  },

  tick() {
    const camera = this.el.sceneEl.camera;
    if (!camera) return;
    camera.getWorldPosition(eye);
    this.el.object3D.getWorldPosition(here);
    const near = Math.hypot(eye.x - here.x, eye.z - here.z) < this.data.within;
    if (near === this.near) return;
    // Not every thing may have come yet: try again next time until all are found.
    let all = true;
    for (const name of this.names) {
      const thing = this.el.sceneEl.querySelector(`#${name}`);
      if (thing) thing.object3D.visible = near; else all = false;
    }
    if (all) this.near = near;
  },

  remove() {
    for (const name of this.names) {
      const thing = this.el.sceneEl?.querySelector(`#${name}`);
      if (thing) thing.object3D.visible = true;
    }
  },
});
