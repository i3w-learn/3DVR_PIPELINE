/**
 * The three small worlds of the "kinds of transport" lesson
 * (tools/build/transport.js), and the toys that go in them.
 *
 * The lesson is taught on a plain page. A thing that goes on the road needs a
 * road under it and nothing else: a lake, a hut and a lighthouse behind a
 * bicycle are four things to look at where there should be one. So each of
 * the three places is one long ribbon across the bottom of the picture, made
 * here by hand, in the colours of a picture book:
 *
 *   landslab    a slice of ground seen from the side: earth where it is cut,
 *               turf over it, and on top a road with white lines or a
 *               railway on sleepers
 *   waterslab   a slice of water seen from the side: blue, lighter towards
 *               the top, with waves that run along its top edge and fish in it
 *   cloudbank   a bank of white clouds, for what flies over them
 *   cloudpuff   one small cloud that drifts a little
 *
 * and the things that go:
 *
 *   toyride     a model from the library, painted in bright paint by the names
 *               of its materials, with what makes it alive put on it: a rotor
 *               that turns, steam that puffs, a flame that flickers, oars that
 *               row, and faces at the windows
 *   toyauto     an auto-rickshaw, green below and yellow above, with its
 *               driver and a passenger (no library has a clean one)
 *   toycoach    a railway coach to go behind the engine
 *
 * Everything faces +z, like every model; the lesson turns it side on.
 */

import { lessonSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';
import { direct, flatMaterial, mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2;
const HALF = Math.PI / 2;

function clear(el, names) {
  for (const name of names) {
    const one = el.getObject3D(name);
    if (!one) continue;
    one.traverse?.((part) => {
      part.geometry?.dispose();
      for (const m of [].concat(part.material ?? [])) if (m && m !== flatMaterial()) m.dispose?.();
    });
    el.removeObject3D(name);
  }
}

const ball = (detail = 2) => new THREE.IcosahedronGeometry(1, detail);

/* -------------------------------------------------------------------- land */

/**
 * How high things stand on a `landslab` of a given `height`: the top of the
 * road, and the top of the rails. The lesson's tool has the same sums
 * (tools/build/transport.js): change both together.
 */
const TURF = 0.07, ROAD_TOP = 0.088, RAIL_TOP = 0.19;

AFRAME.registerComponent('landslab', {
  schema: {
    length: { type: 'number', default: 16 },
    depth: { type: 'number', default: 1.5 },
    height: { type: 'number', default: 0.5 },
    /** What lies on top: road | rail | grass. */
    top: { type: 'string', default: 'road' },
    /** How wide the road is (front to back), and how far behind the slab's middle its own middle is. */
    wide: { type: 'number', default: 0.92 },
    back: { type: 'number', default: 0 },
    grass: { type: 'color', default: '#86cf5a' },
    earth: { type: 'color', default: '#d39f66' },
    seed: { type: 'int', default: 7 },
  },

  ...direct,

  parts() {
    const { length: L, depth: D, height: H, top, wide, back, grass, earth, seed } = this.data;
    const random = seeded(seed);
    const parts = [];
    const front = D / 2;
    const way = -back;

    // The earth, seen where it is cut: lighter under the turf, darker lower down, with stones in it.
    parts.push({ geometry: new THREE.BoxGeometry(L, H, D), matrix: place(0, H / 2, 0), color: earth, shade: [0.74, 1.06] });
    for (let i = 0; i < L * 2.4; i += 1) {
      const size = 0.022 + random() * 0.03;
      parts.push({
        geometry: ball(1), lumpy: 0.2,
        matrix: place((random() - 0.5) * (L - 0.2), 0.05 + random() * (H - 0.2), front + 0.004, { sx: size * 1.4, sy: size, sz: 0.02 }),
        color: ['#ecd6ad', '#e3c595', '#c9a174'][i % 3],
      });
    }

    // Turf over it, and a soft lip of grass hanging over the cut edge.
    parts.push({ geometry: new THREE.BoxGeometry(L, 0.08, D + 0.1), matrix: place(0, H + TURF - 0.04, 0), color: grass, shade: [0.9, 1.06] });
    for (let x = -L / 2 + 0.1; x < L / 2; x += 0.2) {
      const size = 0.085 + random() * 0.04;
      parts.push({ geometry: ball(1), matrix: place(x + (random() - 0.5) * 0.05, H - 0.005, front + 0.035, { sx: size * 1.25, sy: size * 0.8, sz: 0.045 }), color: grass, shade: [0.82, 1.02] });
    }

    const y = H + TURF;
    if (top === 'road') {
      parts.push({ geometry: new THREE.BoxGeometry(L, 0.02, wide), matrix: place(0, y + 0.008, way), color: '#a3aab6', shade: [1, 1] });
      for (const side of [-1, 1]) parts.push({ geometry: new THREE.BoxGeometry(L, 0.004, 0.035), matrix: place(0, y + 0.019, way + side * (wide / 2 - 0.06)), color: '#fbfbf6' });
      for (let x = -L / 2 + 0.4; x < L / 2 - 0.2; x += 0.95) parts.push({ geometry: new THREE.BoxGeometry(0.46, 0.004, 0.05), matrix: place(x, y + 0.019, way), color: '#fbfbf6' });
    } else if (top === 'rail') {
      // Gravel, sleepers across it, and two rails with the shine of wheels along their tops.
      parts.push({ geometry: new THREE.BoxGeometry(L, 0.05, wide), matrix: place(0, y + 0.02, way), color: '#cfc7ba', shade: [0.92, 1.04] });
      for (let x = -L / 2 + 0.15; x < L / 2; x += 0.34) parts.push({ geometry: new THREE.BoxGeometry(0.12, 0.04, wide * 0.8), matrix: place(x, y + 0.06, way), color: '#9c6b45', shade: [0.9, 1.06] });
      for (const side of [-1, 1]) {
        parts.push({ geometry: new THREE.BoxGeometry(L, 0.045, 0.04), matrix: place(0, y + 0.1, way + side * wide * 0.25), color: '#8a95a1', shade: [0.85, 1] });
        parts.push({ geometry: new THREE.BoxGeometry(L, 0.006, 0.026), matrix: place(0, y + 0.123, way + side * wide * 0.25), color: '#e4ebf1' });
      }
    }

    // Tufts of grass and small flowers on the strip in front of the road and behind it.
    const verge = top === 'grass' ? [[-front + 0.08, front - 0.06]] : [[way + wide / 2 + 0.07, front - 0.05], [-front + 0.06, way - wide / 2 - 0.07]];
    for (const [from, to] of verge) {
      if (to - from < 0.06) continue;
      for (let i = 0; i < L * 1.6; i += 1) {
        const x = (random() - 0.5) * (L - 0.3), z = from + random() * (to - from);
        if (i % 3 === 0) {
          // A flower: a short stem, a round head, a yellow middle.
          const tall = 0.07 + random() * 0.05;
          parts.push({ geometry: new THREE.CylinderGeometry(0.006, 0.006, tall, 5), matrix: place(x, y + tall / 2, z), color: '#4f9e3a' });
          parts.push({ geometry: ball(1), matrix: place(x, y + tall, z, { sx: 0.034, sy: 0.026, sz: 0.034 }), color: ['#ffffff', '#ffe066', '#ff9fbf', '#ffffff'][i % 4] });
          parts.push({ geometry: ball(0), matrix: place(x, y + tall + 0.018, z, { sx: 0.014, sy: 0.012, sz: 0.014 }), color: '#f5a524' });
        } else {
          for (let k = 0; k < 3; k += 1) {
            const tall = 0.06 + random() * 0.07;
            parts.push({ geometry: new THREE.ConeGeometry(0.014, tall, 4), matrix: place(x + (k - 1) * 0.022, y + tall / 2, z, { rz: (k - 1) * -0.3 }), color: k === 1 ? '#69b845' : '#93d968' });
          }
        }
      }
    }
    return parts;
  },
});

/* ------------------------------------------------------------------- water */

AFRAME.registerComponent('waterslab', {
  schema: {
    length: { type: 'number', default: 16 },
    depth: { type: 'number', default: 1.5 },
    /** From the floor to the top of the water when it is still. */
    height: { type: 'number', default: 0.5 },
    water: { type: 'color', default: '#2f9be3' },
    light: { type: 'color', default: '#86d3f8' },
    fish: { type: 'int', default: 4 },
    seed: { type: 'int', default: 3 },
  },

  init() {
    const { length: L, depth: D, height: H, water, light, fish, seed } = this.data;
    const random = seeded(seed);
    const front = D / 2;
    const paint = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, toneMapped: false });
    this.paint = paint;

    // The water itself, deeper blue below. Its top stops short: the waves are laid over it.
    const parts = [{ geometry: new THREE.BoxGeometry(L, H - 0.08, D), matrix: place(0, (H - 0.08) / 2, 0), color: water, shade: [0.72, 1.08] }];
    // Light caught in it: pale strokes lying level, and bubbles.
    for (let i = 0; i < L * 1.1; i += 1) {
      const long = 0.25 + random() * 0.4;
      parts.push({ geometry: new THREE.BoxGeometry(long, 0.014, 0.004), matrix: place((random() - 0.5) * (L - 0.6), 0.1 + random() * (H - 0.3), front + 0.003), color: light, shade: [1, 1] });
    }
    for (let i = 0; i < L * 0.9; i += 1) {
      const size = 0.012 + random() * 0.014;
      parts.push({ geometry: ball(1), matrix: place((random() - 0.5) * (L - 0.4), 0.08 + random() * (H - 0.24), front + 0.004, { sx: size, sy: size, sz: 0.004 }), color: '#e9f8ff' });
    }
    const body = new THREE.Mesh(mergeParts(parts), paint);
    body.userData.castShadow = false;
    this.el.setObject3D('mesh', body);

    // The waves: a band along the top of the cut face, white at its crest, and the top of the water running back from it.
    const n = Math.ceil(L / 0.1);
    this.columns = n + 1;
    const position = new Float32Array(this.columns * 6 * 3);
    const colour = new Float32Array(this.columns * 6 * 3);
    const top = new THREE.Color(light), deep = new THREE.Color(water).lerp(top, 0.45), foam = new THREE.Color('#ffffff'), lid = new THREE.Color(light).lerp(foam, 0.12), far = new THREE.Color(water).lerp(top, 0.55);
    const index = [];
    for (let i = 0; i <= n; i += 1) {
      const at = i * 6;
      const shades = [deep, top, foam, foam, lid, far];
      for (let k = 0; k < 6; k += 1) colour.set([shades[k].r, shades[k].g, shades[k].b], (at + k) * 3);
      if (i === n) continue;
      for (const k of [0, 2, 4]) index.push(at + k, at + k + 6, at + k + 1, at + k + 1, at + k + 6, at + k + 7);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
    geometry.setIndex(index);
    this.waves = new THREE.Mesh(geometry, paint);
    this.waves.frustumCulled = false;
    this.waves.userData.castShadow = false;
    this.waves.userData.receiveShadow = false;
    this.el.setObject3D('waves', this.waves);

    // Fish, swimming along just inside the cut face.
    this.shoal = new THREE.Group();
    this.swimmers = [];
    for (let i = 0; i < fish; i += 1) {
      const colour2 = ['#ff9a3c', '#ffd23f', '#ff7a59', '#ffb347'][i % 4];
      const one = new THREE.Mesh(mergeParts([
        { geometry: ball(1), matrix: place(0, 0, 0, { sx: 0.085, sy: 0.05, sz: 0.012 }), color: colour2, shade: [0.9, 1.08] },
        { geometry: new THREE.ConeGeometry(0.05, 0.08, 3), matrix: place(-0.105, 0, 0, { rz: -HALF, sz: 0.2 }), color: colour2, shade: [0.95, 1.05] },
        { geometry: ball(0), matrix: place(0.045, 0.012, 0.012, { sx: 0.009, sy: 0.009, sz: 0.004 }), color: '#1d2730' },
      ]), paint);
      one.userData.castShadow = false;
      this.shoal.add(one);
      const way = i % 2 ? -1 : 1;
      this.swimmers.push({ one, way, lane: 0.12 + (H - 0.3) * ((i * 0.37 + 0.2) % 1), pace: 0.16 + random() * 0.12, from: random() * 7 });
      one.scale.x = way;
    }
    this.el.setObject3D('fish', this.shoal);
    this.wave(0);
  },

  /** How high the water's top is at `x` at second `t`, over its still height. */
  rise(x, t) {
    return 0.03 * Math.sin(TAU * (x / 0.95 - t / 2.8)) + 0.012 * Math.sin(TAU * (x / 0.41 + t / 1.9));
  },

  wave(t) {
    const { length: L, depth: D, height: H } = this.data;
    const p = this.waves.geometry.getAttribute('position');
    const front = D / 2 + 0.006;
    for (let i = 0; i < this.columns; i += 1) {
      const x = -L / 2 + (L * i) / (this.columns - 1);
      const crest = H + this.rise(x, t);
      const at = i * 6;
      p.setXYZ(at, x, H - 0.1, front);
      p.setXYZ(at + 1, x, crest - 0.028, front);
      p.setXYZ(at + 2, x, crest - 0.028, front + 0.001);
      p.setXYZ(at + 3, x, crest, front + 0.001);
      p.setXYZ(at + 4, x, crest, front);
      p.setXYZ(at + 5, x, H - 0.015, -D / 2);
    }
    p.needsUpdate = true;
    // Fish keep to their own water: a short slice has short lanes.
    const reach = Math.max(0.2, Math.min(3.6, L / 2 - 0.25));
    for (const s of this.swimmers) {
      const gone = (s.from + t * s.pace) % (reach * 2);
      s.one.position.set(s.way * (gone - reach), s.lane + 0.012 * Math.sin(t * 2 + s.from), D / 2 + 0.012);
    }
  },

  tick() {
    if (!this.el.object3D.visible) return;
    this.wave(lessonSeconds());
  },

  remove() { clear(this.el, ['mesh', 'waves', 'fish']); },
});

/* ------------------------------------------------------------------ clouds */

/** A heap of round white puffs between x = `from` and `to`, standing on y = 0. */
function puffs(random, from, to, deep, high, detail) {
  const parts = [];
  for (const [row, z, lift, big] of [[0, -deep * 0.34, high * 0.32, 1.12], [1, 0, high * 0.12, 1], [2, deep * 0.34, 0, 0.86]]) {
    for (let x = from + (row % 2) * 0.2; x <= to; x += 0.36 + random() * 0.14) {
      const r = (0.3 + random() * 0.14) * big;
      parts.push({
        geometry: ball(row === 2 ? detail : 1),
        matrix: place(x, lift + high - r * 0.78 + (random() - 0.5) * 0.08, z + (random() - 0.5) * 0.1, { sx: r * 1.15, sy: r * 0.82, sz: r * 0.8 }),
        color: '#ffffff', shade: [0.86, 1],
      });
    }
  }
  return parts;
}

let steamPaint = null;
/** Steam: white, with no colours of its own to read (a cloud's are painted on its corners). */
function steamMaterial() {
  steamPaint ??= new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 0, emissive: '#9db9d6', emissiveIntensity: 0.42 });
  return steamPaint;
}

let cloudPaint = null;
/** Clouds are white whatever the sun's colour: a little of their own light, so the warm light of the page does not yellow them. */
function cloudMaterial() {
  cloudPaint ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, emissive: '#9db9d6', emissiveIntensity: 0.42 });
  return cloudPaint;
}

AFRAME.registerComponent('cloudbank', {
  schema: {
    length: { type: 'number', default: 16 },
    depth: { type: 'number', default: 1.4 },
    /** How high its tops come. */
    height: { type: 'number', default: 0.55 },
    seed: { type: 'int', default: 11 },
  },

  init() {
    const { length: L, depth: D, height: H, seed } = this.data;
    const mesh = new THREE.Mesh(mergeParts(puffs(seeded(seed), -L / 2, L / 2, D, H, 2)), cloudMaterial());
    mesh.userData.castShadow = false;
    this.el.setObject3D('mesh', mesh);
  },

  remove() { this.el.getObject3D('mesh')?.geometry.dispose(); this.el.removeObject3D('mesh'); },
});

AFRAME.registerComponent('cloudpuff', {
  schema: {
    /** How wide the cloud is. */
    size: { type: 'number', default: 1.2 },
    /** Metres it drifts each way, and the seconds there and back. */
    drift: { type: 'number', default: 0.25 },
    every: { type: 'number', default: 18 },
    seed: { type: 'int', default: 2 },
  },

  init() {
    const { size, seed } = this.data;
    const random = seeded(seed);
    const parts = [];
    const count = 5;
    for (let i = 0; i < count; i += 1) {
      const k = i / (count - 1) - 0.5;
      const r = size * (0.2 - Math.abs(k) * 0.14 + random() * 0.03);
      parts.push({ geometry: ball(2), matrix: place(k * size * 0.74, r * 0.7, (random() - 0.5) * 0.05, { sx: r * 1.2, sy: r * 0.95, sz: r * 0.6 }), color: '#ffffff', shade: [0.88, 1] });
    }
    // A flat foot, as a fair-weather cloud has.
    parts.push({ geometry: ball(1), matrix: place(0, size * 0.045, 0, { sx: size * 0.5, sy: size * 0.06, sz: size * 0.1 }), color: '#ffffff', shade: [0.86, 0.96] });
    const mesh = new THREE.Mesh(mergeParts(parts), cloudMaterial());
    mesh.userData.castShadow = false;
    mesh.userData.receiveShadow = false;
    this.el.setObject3D('mesh', mesh);
    this.phase = random() * TAU;
  },

  tick() {
    const mesh = this.el.getObject3D('mesh');
    if (!mesh || !this.el.object3D.visible) return;
    mesh.position.x = this.data.drift * Math.sin(this.phase + (lessonSeconds() * TAU) / this.data.every);
  },

  remove() { this.el.getObject3D('mesh')?.geometry.dispose(); this.el.removeObject3D('mesh'); },
});

/* ------------------------------------------------------------------- faces */

const SKIN = ['#d8a273', '#c98f5f', '#e0ad80'];

/**
 * A child's face looking out to the side (-x), as merge parts: a round head,
 * dark hair, two eyes, pink cheeks and a smile. `r` is the head's radius.
 * `hair`: pigtails (two bunches with red bows), short, or cap (a cap of
 * `cap` colour with a peak).
 */
function faceParts(x, y, z, r, { hair = 'short', skin = SKIN[0], cap = '#2e6fd0', look = -1 } = {}) {
  const parts = [];
  const f = look; // -1: the face is on the -x side
  const dark = '#2a1b14';
  parts.push({ geometry: ball(2), matrix: place(x, y, z, { sx: r * 0.62, sy: r, sz: r * 0.94 }), color: skin, shade: [0.92, 1.04] });
  // Hair: a bigger ball a little behind and above, so it shows as a rim round the top of the face.
  parts.push({ geometry: ball(2), matrix: place(x - f * r * 0.2, y + r * 0.2, z, { sx: r * 0.66, sy: r * 0.98, sz: r * 1.06 }), color: hair === 'cap' ? cap : dark, shade: [0.9, 1.1] });
  if (hair === 'pigtails') {
    for (const side of [-1, 1]) {
      parts.push({ geometry: ball(1), matrix: place(x - f * r * 0.05, y - r * 0.12, z + side * r * 1.12, { sx: r * 0.3, sy: r * 0.42, sz: r * 0.3 }), color: dark, shade: [0.9, 1.1] });
      parts.push({ geometry: ball(1), matrix: place(x + f * r * 0.22, y + r * 0.3, z + side * r * 0.98, { sx: r * 0.14, sy: r * 0.14, sz: r * 0.2 }), color: '#e53935' });
    }
  }
  if (hair === 'cap') parts.push({ geometry: new THREE.BoxGeometry(r * 0.5, r * 0.07, r * 1.2), matrix: place(x + f * r * 0.62, y + r * 0.42, z), color: cap, shade: [0.85, 1] });
  for (const side of [-1, 1]) {
    parts.push({ geometry: ball(1), matrix: place(x + f * r * 0.57, y + r * 0.1, z + side * r * 0.34, { sx: r * 0.05, sy: r * 0.11, sz: r * 0.09 }), color: '#1d1410' });
    parts.push({ geometry: ball(1), matrix: place(x + f * r * 0.5, y - r * 0.2, z + side * r * 0.52, { sx: r * 0.05, sy: r * 0.12, sz: r * 0.16 }), color: '#f08f86' });
  }
  // The smile: the lower half of a ring, turned to face out.
  parts.push({
    geometry: new THREE.TorusGeometry(r * 0.3, r * 0.05, 5, 12, Math.PI),
    matrix: new THREE.Matrix4().makeTranslation(x + f * r * 0.58, y - r * 0.2, z).multiply(new THREE.Matrix4().makeRotationY(HALF)).multiply(new THREE.Matrix4().makeRotationZ(Math.PI)),
    color: '#8c2b25',
  });
  return parts;
}

/** Head and shoulders of somebody sitting: the face, and a body in a coloured top under it. */
function bustParts(x, y, z, r, options = {}) {
  const top = options.top ?? '#e53935';
  return [
    { geometry: new THREE.CylinderGeometry(r * 0.62, r * 0.95, r * 1.5, 14), matrix: place(x, y - r * 1.62, z), color: top, shade: [0.85, 1.05] },
    { geometry: ball(1), matrix: place(x, y - r * 0.95, z, { sx: r * 0.66, sy: r * 0.34, sz: r * 0.66 }), color: top, shade: [0.95, 1.05] },
    ...faceParts(x, y, z, r, options),
  ];
}

/* -------------------------------------------------------------------- toys */

const pairs = (text) => text.split(';').map((one) => one.trim()).filter(Boolean).map((one) => one.split('=').map((s) => s.trim()));

AFRAME.registerComponent('toyride', {
  schema: {
    /** The model, by its id in the library. */
    model: { type: 'string' },
    /** New paint by material name: "Body=#e53935;Windows=#bfe6f7". */
    paint: { type: 'string', default: '' },
    /** Materials (or meshes) of the model that are not drawn: "a;b". */
    hide: { type: 'string', default: '' },
    /** What is put on it, as JSON: a list of { kind, at: [x, y, z], … } in the model's own metres. */
    extras: { type: 'string', default: '[]' },
    /** How shiny its paint is: 0 a mirror, 1 chalk. */
    rough: { type: 'number', default: 0.8 },
    /** Degrees the model is turned inside itself, for one that was not drawn square to its own axes. */
    turn: { type: 'number', default: 0 },
  },

  init() {
    this.live = [];
    this.toy = document.createElement('a-entity');
    this.toy.setAttribute('gltf-model', `assets/models/${this.data.model}.glb`);
    if (this.data.turn) this.toy.setAttribute('rotation', `0 ${this.data.turn} 0`);
    this.dress = this.dress.bind(this);
    this.toy.addEventListener('model-loaded', this.dress);
    this.el.appendChild(this.toy);
    this.extras();
  },

  /** Paint the model and take away what the lesson replaces. */
  dress() {
    const model = this.toy.getObject3D('mesh');
    if (!model) return;
    const paint = new Map(pairs(this.data.paint));
    const hide = new Set(this.data.hide.split(';').map((s) => s.trim()).filter(Boolean));
    model.traverse((part) => {
      if (!part.isMesh) return;
      const one = Array.isArray(part.material) ? part.material[0] : part.material;
      if (hide.has(one?.name) || hide.has(part.name) || hide.has(part.parent?.name)) { part.visible = false; return; }
      if (!one) return;
      const mine = one.clone();
      if (paint.has(one.name)) mine.color.set(paint.get(one.name));
      if ('roughness' in mine && !mine.map) { mine.roughness = this.data.rough; mine.metalness = 0; }
      part.material = mine;
    });
    // A part that flickers (a rocket's flame) is the model's own: found by name once it is here.
    for (const live of this.live) {
      if (!live.node) continue;
      live.target = model.getObjectByName(live.node) ?? null;
      live.whole = live.target?.scale.clone();
    }
  },

  /** Build what is put on it. Everything static is one mesh; what moves is its own. */
  extras() {
    const list = JSON.parse(this.data.extras || '[]');
    const group = new THREE.Group();
    const still = [];
    for (const extra of list) {
      const [x, y, z] = extra.at ?? [0, 0, 0];
      if (extra.kind === 'face') still.push(...faceParts(x, y, z, extra.r ?? 0.2, extra));
      else if (extra.kind === 'bust') still.push(...bustParts(x, y, z, extra.r ?? 0.2, extra));
      else if (extra.kind === 'box') still.push({ geometry: new THREE.BoxGeometry(...extra.size), matrix: place(x, y, z, { ry: ((extra.yaw ?? 0) * Math.PI) / 180, rx: ((extra.tilt ?? 0) * Math.PI) / 180 }), color: extra.color ?? '#ffffff', shade: extra.shade ?? [0.9, 1.04] });
      else if (extra.kind === 'ball') still.push({ geometry: ball(2), matrix: place(x, y, z, { sx: extra.size[0], sy: extra.size[1], sz: extra.size[2] }), color: extra.color ?? '#ffffff', shade: extra.shade ?? [0.9, 1.04] });
      else if (extra.kind === 'rotor') {
        // Two blades and the pale disc they blur into, turning on a mast.
        const r = extra.r ?? 3, turn = new THREE.Group();
        const blades = new THREE.Mesh(mergeParts([
          { geometry: new THREE.BoxGeometry(r * 2, r * 0.012, r * 0.085), matrix: place(0, 0, 0), color: '#3d444d' },
          { geometry: new THREE.BoxGeometry(r * 0.085, r * 0.012, r * 2), matrix: place(0, 0, 0), color: '#3d444d' },
          { geometry: new THREE.CylinderGeometry(r * 0.05, r * 0.05, r * 0.07, 10), matrix: place(0, 0, 0), color: '#5b6470' },
        ]), flatMaterial());
        const blur = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-HALF), new THREE.MeshBasicMaterial({ color: extra.color ?? '#9fb4c8', transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, fog: false }));
        blur.userData.castShadow = false; blur.userData.receiveShadow = false; blur.renderOrder = 4;
        turn.add(blades, blur);
        turn.position.set(x, y, z);
        if (extra.side) turn.rotation.z = HALF;
        group.add(turn);
        this.live.push({ kind: 'rotor', turn, side: Boolean(extra.side), speed: extra.speed ?? 2.3 });
      } else if (extra.kind === 'steam') {
        // Puffs that leave a funnel one after another, grow, drift back and are gone.
        const count = extra.count ?? 4, r = extra.r ?? 0.4;
        const balls = [];
        for (let i = 0; i < count; i += 1) {
          const one = new THREE.Mesh(ball(2), steamMaterial());
          one.userData.castShadow = false; one.userData.receiveShadow = false;
          group.add(one); balls.push(one);
        }
        this.live.push({ kind: 'steam', balls, at: [x, y, z], r, rise: extra.rise ?? r * 5, back: extra.back ?? r * 2.4, every: extra.every ?? 3.2 });
      } else if (extra.kind === 'flame') {
        this.live.push({ kind: 'flame', node: extra.node, target: null });
      } else if (extra.kind === 'jet') {
        // The fire under a rocket: an orange tongue pointing down, that flickers.
        const long = extra.long ?? 0.5, r = extra.r ?? 0.12, fire = new THREE.Group();
        const tongue = (len, rad, color) => {
          const one = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 14).rotateX(Math.PI).translate(0, -len / 2, 0), new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false }));
          one.userData.castShadow = false; one.userData.receiveShadow = false;
          return one;
        };
        fire.add(tongue(long, r, extra.color ?? '#ff8a1f'));
        fire.position.set(x, y, z);
        group.add(fire);
        this.live.push({ kind: 'jet', fire });
      } else if (extra.kind === 'oar') {
        // An oar on a pin at the boat's side: the loom comes inboard to the rower's hands, the blade is out in the water.
        const long = extra.long ?? 2.2, swing = new THREE.Group();
        const oar = new THREE.Mesh(mergeParts([
          rod([0, 0, 0], [long * 0.28, long * 0.1, 0], long * 0.018, '#c99a5b', 6),
          rod([0, 0, 0], [-long * 0.6, -long * 0.22, 0], long * 0.018, '#c99a5b', 6),
          { geometry: new THREE.BoxGeometry(long * 0.2, long * 0.075, long * 0.012), matrix: place(-long * 0.68, -long * 0.25, 0, { rz: 0.35 }), color: '#e8573f', shade: [0.9, 1.05] },
        ]), flatMaterial());
        swing.add(oar);
        swing.position.set(x, y, z);
        group.add(swing);
        this.live.push({ kind: 'oar', swing, far: Boolean(extra.far), every: extra.every ?? 2.6, lead: extra.lead ?? 0 });
      }
    }
    if (still.length) group.add(new THREE.Mesh(mergeParts(still), flatMaterial()));
    this.el.setObject3D('mesh', group);
  },

  tick() {
    if (!this.live.length || !this.el.object3D.visible) return;
    const t = lessonSeconds();
    for (const live of this.live) {
      if (live.kind === 'rotor') {
        if (live.side) live.turn.rotation.x = t * TAU * live.speed;
        else live.turn.rotation.y = t * TAU * live.speed;
      } else if (live.kind === 'steam') {
        live.balls.forEach((one, i) => {
          const p = (((t / live.every + i / live.balls.length) % 1) + 1) % 1;
          const size = live.r * (0.45 + p * 0.9) * Math.sin(Math.PI * Math.min(1, p * 1.15)) ** 0.5;
          one.position.set(live.at[0], live.at[1] + p * live.rise, live.at[2] - p * p * live.back);
          one.scale.setScalar(Math.max(0.0001, size));
        });
      } else if (live.kind === 'flame' && live.target) {
        const k = 1 + 0.14 * Math.sin(t * 31) + 0.08 * Math.sin(t * 47 + 1);
        live.target.scale.copy(live.whole).multiplyScalar(k);
      } else if (live.kind === 'jet') {
        const k = 1 + 0.2 * Math.sin(t * 29) + 0.12 * Math.sin(t * 43 + 1);
        live.fire.scale.set(1 + (k - 1) * 0.3, k, 1 + (k - 1) * 0.3);
      } else if (live.kind === 'oar') {
        const a = ((t + live.lead) * TAU) / live.every;
        // Back through the air, forward through the water: the blade dips on the pull.
        const sweep = -0.45 + 0.4 * Math.sin(a);
        // The oar on the far side is the same oar turned right round, sweeping the other way about.
        live.swing.rotation.set(0, live.far ? Math.PI - sweep : sweep, 0.1 * Math.cos(a) - 0.04, 'YXZ');
      }
    }
  },

  remove() {
    this.toy.removeEventListener('model-loaded', this.dress);
    clear(this.el, ['mesh']);
  },
});

/* -------------------------------------------------------------------- auto */

AFRAME.registerComponent('toyauto', {
  schema: {
    length: { type: 'number', default: 2.6 },
    body: { type: 'color', default: '#2fa15a' },
    hood: { type: 'color', default: '#ffd23f' },
  },

  ...direct,

  parts() {
    const { length: L, body, hood } = this.data;
    const parts = [];
    const w = L * 0.46, floor = L * 0.1, rw = L * 0.095;
    const box = (bw, bh, bd, x, y, z, color, o = {}, shade = [0.84, 1.05]) => parts.push({ geometry: new THREE.BoxGeometry(bw, bh, bd), matrix: place(x, y, z, o), color, shade });
    const wheel = (x, z) => {
      parts.push({ geometry: new THREE.CylinderGeometry(rw, rw, L * 0.07, 20), matrix: place(x, rw, z, { rz: HALF }), color: '#23262b', shade: [0.9, 1.1] });
      for (const side of [-1, 1]) parts.push({ geometry: new THREE.CylinderGeometry(rw * 0.45, rw * 0.45, L * 0.012, 14), matrix: place(x + side * L * 0.036, rw, z, { rz: HALF }), color: '#f3e7c2' });
    };

    // The tub the passengers sit in, and the nose in front of the driver.
    box(w, L * 0.2, L * 0.6, 0, floor + L * 0.1, -L * 0.13, body);
    box(w * 0.7, L * 0.17, L * 0.2, 0, floor + L * 0.085, L * 0.25, body);
    parts.push({ geometry: ball(2), matrix: place(0, floor + L * 0.09, L * 0.34, { sx: w * 0.35, sy: L * 0.09, sz: L * 0.1 }), color: body, shade: [0.84, 1.05] });
    // A yellow band along the tub, the way every city paints them.
    box(w * 1.012, L * 0.035, L * 0.604, 0, floor + L * 0.165, -L * 0.13, hood, {}, [1, 1]);
    // A mudguard over the front wheel.
    parts.push({ geometry: new THREE.CylinderGeometry(rw * 1.25, rw * 1.25, L * 0.09, 16, 1, false, 0, Math.PI), matrix: place(0, rw * 1.02, L * 0.37, { rz: HALF, rx: -HALF }), color: body, shade: [0.9, 1.05] });

    // The hood: a yellow roof, rounded at the front, on posts, with a back to it.
    const roof = floor + L * 0.6;
    box(w * 1.04, L * 0.04, L * 0.7, 0, roof, -L * 0.09, hood, {}, [0.92, 1.04]);
    parts.push({ geometry: new THREE.CylinderGeometry(L * 0.02, L * 0.02, w * 1.04, 10), matrix: place(0, roof, L * 0.26, { rz: HALF }), color: hood });
    box(w * 1.02, L * 0.4, L * 0.03, 0, floor + L * 0.4, -L * 0.435, hood, {}, [0.86, 1.04]);
    box(w * 0.6, L * 0.13, L * 0.034, 0, floor + L * 0.46, -L * 0.436, '#cdeefc', {}, [1, 1]);
    for (const side of [-1, 1]) {
      parts.push(rod([side * w * 0.33, floor + L * 0.17, L * 0.33], [side * w * 0.48, roof, L * 0.24], L * 0.011, '#3a3f47', 6));
      parts.push(rod([side * w * 0.49, floor + L * 0.2, -L * 0.02], [side * w * 0.49, roof, -L * 0.02], L * 0.011, '#3a3f47', 6));
    }
    // The windscreen, leaning back, and the one headlight under it.
    box(w * 0.8, L * 0.34, L * 0.012, 0, floor + L * 0.4, L * 0.285, '#cdeefc', { rx: -0.16 }, [1, 1]);
    parts.push({ geometry: new THREE.CylinderGeometry(L * 0.04, L * 0.04, L * 0.03, 14), matrix: place(0, floor + L * 0.13, L * 0.435, { rx: HALF }), color: '#fff6c9' });
    // The driver's seat back, between him and the passenger.
    box(w * 0.9, L * 0.2, L * 0.03, 0, floor + L * 0.31, L * 0.02, '#3a3f47');
    // Handlebar.
    parts.push(rod([0, floor + L * 0.2, L * 0.27], [0, floor + L * 0.36, L * 0.2], L * 0.01, '#3a3f47', 6));
    parts.push(rod([-w * 0.25, floor + L * 0.36, L * 0.2], [w * 0.25, floor + L * 0.36, L * 0.2], L * 0.01, '#3a3f47', 6));

    wheel(0, L * 0.37); wheel(-w * 0.52, -L * 0.3); wheel(w * 0.52, -L * 0.3);

    // The driver in his khaki shirt, and the girl who rides everything, both looking out at the child.
    const r = L * 0.075;
    parts.push(...bustParts(-w * 0.1, floor + L * 0.47, L * 0.12, r, { top: '#c9a66b', hair: 'short', skin: SKIN[1] }));
    parts.push(...bustParts(-w * 0.1, floor + L * 0.45, -L * 0.2, r, { top: '#e53935', hair: 'pigtails' }));
    return parts;
  },
});

/* ------------------------------------------------------------------- coach */

AFRAME.registerComponent('toycoach', {
  schema: {
    length: { type: 'number', default: 2 },
    body: { type: 'color', default: '#2f6fd0' },
    band: { type: 'color', default: '#fff1cf' },
    roof: { type: 'color', default: '#d9463a' },
    /** Which children look out, by the kind of hair, in order from the front. Empty: none. */
    riders: { type: 'string', default: 'pigtails,short,cap' },
  },

  ...direct,

  parts() {
    const { length: L, body, band, roof, riders } = this.data;
    const parts = [];
    const w = L * 0.36, rw = L * 0.085, floor = rw * 1.25, tall = L * 0.34;
    const box = (bw, bh, bd, x, y, z, color, o = {}, shade = [0.84, 1.05]) => parts.push({ geometry: new THREE.BoxGeometry(bw, bh, bd), matrix: place(x, y, z, o), color, shade });

    // Underframe, body, a pale band the windows sit in, and a roof that curves over.
    box(w * 0.9, L * 0.04, L * 0.96, 0, floor - L * 0.02, 0, '#3a3f47');
    box(w, tall, L * 0.94, 0, floor + tall / 2, 0, body);
    box(w * 1.012, tall * 0.42, L * 0.9, 0, floor + tall * 0.62, 0, band, {}, [1, 1]);
    // (A round bar lying along the coach, squashed flat: its upper half is the roof, its lower half is inside the body.)
    parts.push({ geometry: new THREE.CylinderGeometry(1, 1, 1, 20), matrix: place(0, floor + tall, 0, { rx: HALF, sx: w * 0.56, sy: L * 0.98, sz: tall * 0.2 }), color: roof, shade: [0.86, 1.06] });
    // Four windows a side; behind the near ones, the children.
    const kinds = riders.split(',').map((s) => s.trim()).filter(Boolean);
    for (let i = 0; i < 4; i += 1) {
      const z = L * (0.33 - i * 0.22);
      for (const side of [-1, 1]) box(L * 0.012, tall * 0.3, L * 0.15, side * (w * 0.512), floor + tall * 0.62, z, '#cdeefc', {}, [1, 1]);
      const kind = kinds[i];
      if (kind && kind !== 'none') parts.push(...faceParts(-w * 0.53, floor + tall * 0.6, z, tall * 0.125, { hair: kind, skin: SKIN[i % 3], cap: '#f08c00' }));
    }
    // Buffers and the coupling at each end.
    for (const end of [-1, 1]) box(L * 0.05, L * 0.03, L * 0.08, 0, floor + L * 0.01, end * L * 0.5, '#3a3f47');
    // Two wheels a side at each end.
    for (const z of [-0.34, -0.2, 0.2, 0.34]) {
      for (const side of [-1, 1]) {
        parts.push({ geometry: new THREE.CylinderGeometry(rw, rw, L * 0.03, 18), matrix: place(side * w * 0.33, rw, z * L, { rz: HALF }), color: '#23262b', shade: [0.9, 1.1] });
        parts.push({ geometry: new THREE.CylinderGeometry(rw * 0.45, rw * 0.45, L * 0.034, 12), matrix: place(side * w * 0.34, rw, z * L, { rz: HALF }), color: '#d7dde3' });
      }
    }
    return parts;
  },
});
