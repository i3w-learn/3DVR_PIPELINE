/**
 * A formal garden: clipped hedges, flowerbeds and lamp posts.
 *
 * A paved court in the middle of a mown field is a car park. What makes it a
 * place is what a gardener adds: hedges that give the lawn an edge, beds of
 * flowers in rows, and the lamp posts that say people walk here in the
 * evening. All three are arithmetic, and each kind is one mesh however many
 * of it a land has:
 *
 *   lawns       panels of mown grass inside a stone kerb
 *   hedges      runs of clipped hedge, from one point to another
 *   flowerbed   beds of earth with a kerb, planted in bands of colour
 *   lampposts   cast-iron posts with a lantern on top
 *
 * Everything is placed from a seed, so every headset has the same garden.
 */

import { finishGround, groundLook, groundMap, groundUniforms } from '../scene/ground-material.js';
import { seeded } from './random.js';
import { layStone, stoneMaterial } from './stone.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const numbers = (text) => String(text).trim().split(/\s+/).map(Number);

/* ---------------------------------------------------------------- lawns -- */

/**
 * Lawn laid on a paved floor: a few centimetres of turf inside a stone kerb.
 *
 * The grass is the same picture as the land's own ground, at the same size,
 * so the lawn and the field beyond it are one kind of grass. It is cut in
 * bands, light and dark by turns, as a mower leaves it; the bands run away
 * from the child, and so show how far the lawn goes.
 */
AFRAME.registerComponent('lawns', {
  schema: {
    /** Each panel is "x z width depth": its middle, how far it runs across (x) and away (z). */
    panels: { type: 'array', default: [] },
    /** How far the turf stands above the floor it is laid on. */
    rise: { type: 'number', default: 0.07 },
    /** The width of one mown band. */
    band: { type: 'number', default: 0.85 },
    texture: { type: 'string', default: 'grass' },
    /** Metres of lawn one copy of the picture covers: 2, as on the land's own ground. */
    tile: { type: 'number', default: 2 },
    kerb: { type: 'color', default: '#cfc4ac' },
  },

  init() {
    const { panels, rise, band, texture, tile, kerb } = this.data;
    const position = [], normal = [], uv = [], colour = [], index = [];
    const stones = [];

    for (const panel of panels) {
      const [x, z, w, d] = numbers(panel);
      if (![x, z, w, d].every(Number.isFinite)) continue;

      const bands = Math.max(1, Math.round(w / band));
      for (let i = 0; i < bands; i += 1) {
        const x0 = x - w / 2 + (w * i) / bands, x1 = x - w / 2 + (w * (i + 1)) / bands;
        const shade = i % 2 ? 0.86 : 1;
        const first = position.length / 3;
        for (const [px, pz] of [[x0, z + d / 2], [x1, z + d / 2], [x1, z - d / 2], [x0, z - d / 2]]) {
          position.push(px, rise, pz);
          normal.push(0, 1, 0);
          uv.push(px / tile, -pz / tile);
          colour.push(shade, shade, shade);
        }
        index.push(first, first + 1, first + 2, first, first + 2, first + 3);
      }

      const K = 0.11, tall = rise + 0.025;
      for (const side of [-1, 1]) {
        stones.push({ geometry: new THREE.BoxGeometry(K, tall, d + K * 2), matrix: place(x + side * (w / 2 + K / 2), tall / 2, z), color: kerb });
        stones.push({ geometry: new THREE.BoxGeometry(w, tall, K), matrix: place(x, tall / 2, z + side * (d / 2 + K / 2)), color: kerb });
      }
    }
    if (!index.length) return;

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
    geometry.setIndex(index);

    const look = groundLook(`${texture}_color.jpg`);
    this.maps = [groundMap(`${texture}_color.jpg`, 1, THREE.SRGBColorSpace), groundMap(`${texture}_normal.jpg`, 1)];
    this.material = new THREE.MeshStandardMaterial({
      map: this.maps[0], normalMap: this.maps[1],
      normalScale: new THREE.Vector2(look.bump, look.bump),
      vertexColors: true, roughness: 1, metalness: 0,
    });
    const uniforms = groundUniforms();
    uniforms.uSoften.value = look.soften;
    uniforms.uPatches.value = look.patches;
    uniforms.uDry.value.set(look.dry);
    finishGround(this.material, uniforms);

    const turf = new THREE.Mesh(geometry, this.material);
    turf.userData.castShadow = false;
    const kerbs = new THREE.Mesh(layStone(mergeParts(stones)), stoneMaterial('flags'));
    kerbs.userData.castShadow = false;

    const group = new THREE.Group();
    group.add(turf, kerbs);
    this.el.setObject3D('mesh', group);
  },

  remove() {
    this.el.getObject3D('mesh')?.traverse((part) => { if (part.isMesh) part.geometry.dispose(); });
    this.material?.dispose();
    for (const map of this.maps ?? []) map.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* --------------------------------------------------------------- hedges -- */

/**
 * Small leaves, close together: the face of a clipped hedge. Painted once.
 * Every leaf that crosses an edge is painted again on the opposite one, so
 * the picture can be repeated along a hedge with no seam.
 */
let leaves = null;

function leafPicture() {
  if (leaves) return leaves;

  const SIZE = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const random = seeded(47);

  ctx.fillStyle = '#b4b9a4';
  ctx.fillRect(0, 0, SIZE, SIZE);
  // Light on grey: the hedge's own green is its vertex colour, and this only shades it.
  const TONES = ['#8d937e', '#c9cdb9', '#e3e6d6', '#a5ab95', '#f2f4e8', '#797f6c'];
  for (let i = 0; i < 2400; i += 1) {
    const x = random() * SIZE, y = random() * SIZE;
    const long = 4 + random() * 5, turn = random() * Math.PI;
    ctx.fillStyle = TONES[Math.floor(random() * TONES.length)];
    for (const dx of [-SIZE, 0, SIZE]) {
      for (const dy of [-SIZE, 0, SIZE]) {
        if (x + dx < -12 || x + dx > SIZE + 12 || y + dy < -12 || y + dy > SIZE + 12) continue;
        ctx.beginPath();
        ctx.ellipse(x + dx, y + dy, long, long * 0.45, turn, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  leaves = new THREE.CanvasTexture(canvas);
  leaves.colorSpace = THREE.SRGBColorSpace;
  leaves.wrapS = leaves.wrapT = THREE.RepeatWrapping;
  // `layStone` lays a picture every 3.6 m; a hedge's leaves repeat every 0.9 m.
  leaves.repeat.set(4, 4);
  leaves.anisotropy = 4;
  return leaves;
}

let hedgeLook = null;

function hedgeMaterial() {
  hedgeLook ??= new THREE.MeshStandardMaterial({ map: leafPicture(), vertexColors: true, roughness: 1, metalness: 0 });
  return hedgeLook;
}

AFRAME.registerComponent('hedges', {
  schema: {
    /** Each run is "x z x z": where it starts and where it ends. */
    runs: { type: 'array', default: [] },
    height: { type: 'number', default: 0.75 },
    thick: { type: 'number', default: 0.6 },
    color: { type: 'color', default: '#3d7a34' },
    /** The clipped top, a little paler: it is the new growth, and it faces the sky. */
    top: { type: 'color', default: '#4f9140' },
  },

  init() {
    const { runs, height, thick, color, top } = this.data;
    const parts = [];

    for (const run of runs) {
      const [x1, z1, x2, z2] = numbers(run);
      if (![x1, z1, x2, z2].every(Number.isFinite)) continue;
      const long = Math.hypot(x2 - x1, z2 - z1);
      const ry = Math.atan2(-(z2 - z1), x2 - x1);
      const along = Math.max(2, Math.round(long / 0.5));
      const at = (y) => place((x1 + x2) / 2, y, (z1 + z2) / 2, { ry });
      // The body, a little wider at the foot, and a narrower top course so
      // the shoulder is rounded off the way shears leave it.
      parts.push({ geometry: new THREE.BoxGeometry(long, height * 0.82, thick, along, 2, 2), matrix: at(height * 0.41), color, shade: [0.62, 1], lumpy: 0.07 });
      parts.push({ geometry: new THREE.BoxGeometry(long - 0.06, height * 0.2, thick * 0.78, along, 1, 2), matrix: at(height * 0.9), color: top, lumpy: 0.07 });
    }
    if (!parts.length) return;

    const mesh = new THREE.Mesh(layStone(mergeParts(parts)), hedgeMaterial());
    this.el.setObject3D('mesh', mesh);
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------ flowerbed -- */

AFRAME.registerComponent('flowerbed', {
  schema: {
    /** Each bed is "x z width depth": its middle, how far it runs across (x) and away (z). */
    beds: { type: 'array', default: [] },
    /**
     * The bands of colour, side by side across each bed. A band whose colour
     * is `leaf` is foliage with no flowers: that is the green of the flag.
     */
    bands: { type: 'array', default: ['#ff8a1f', '#fbfaf2', 'leaf'] },
    /** Flowers to a square metre. */
    thick: { type: 'number', default: 16 },
    soil: { type: 'color', default: '#4b3828' },
    kerb: { type: 'color', default: '#d9cfba' },
    leaf: { type: 'color', default: '#2f7d32' },
    /** Turn the bands end for end in every other bed, so a pair of beds mirror each other. */
    mirror: { type: 'boolean', default: true },
    seed: { type: 'number', default: 9 },
  },

  init() {
    const { beds, bands, thick, soil, kerb, leaf, mirror, seed } = this.data;
    const random = seeded(seed);
    const group = new THREE.Group();
    const frame = [];
    const cushions = [], flowers = [];

    beds.forEach((bed, n) => {
      const [x, z, w, d] = numbers(bed);
      if (![x, z, w, d].every(Number.isFinite)) return;

      // The earth, heaped a little, inside a low stone kerb.
      const K = 0.09;
      frame.push({ geometry: new THREE.BoxGeometry(w, 0.1, d), matrix: place(x, 0.05, z), color: soil });
      for (const side of [-1, 1]) {
        frame.push({ geometry: new THREE.BoxGeometry(K, 0.14, d + K * 2), matrix: place(x + side * (w / 2 + K / 2), 0.07, z), color: kerb });
        frame.push({ geometry: new THREE.BoxGeometry(w, 0.14, K), matrix: place(x, 0.07, z + side * (d / 2 + K / 2)), color: kerb });
      }

      const across = mirror && n % 2 ? [...bands].reverse() : bands;
      const wide = w / across.length;
      across.forEach((band, i) => {
        const x0 = x - w / 2 + i * wide;
        const area = wide * d;
        // Mounds first, close enough together to hide the earth. In a band
        // of flowers three in four are the flowers' own colour: a bed in
        // bloom is a carpet of colour with a little green showing through,
        // not a green bed with dots on it.
        for (let k = 0; k < Math.round(area * 9); k += 1) {
          const bloom = band !== 'leaf' && random() < 0.75;
          cushions.push([
            x0 + 0.1 + random() * (wide - 0.2), z - d / 2 + 0.1 + random() * (d - 0.2),
            0.12 + random() * 0.08, band === 'leaf' ? 1.15 : 0.85, bloom ? band : null,
          ]);
        }
        if (band === 'leaf') return;
        for (let k = 0; k < Math.round(area * thick); k += 1) {
          flowers.push([x0 + 0.08 + random() * (wide - 0.16), z - d / 2 + 0.08 + random() * (d - 0.16), band]);
        }
      });
    });
    if (!frame.length) return;

    const bedMesh = new THREE.Mesh(mergeParts(frame), flatMaterial());
    bedMesh.userData.castShadow = false;
    group.add(bedMesh);

    const matrix = new THREE.Matrix4(), at = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3();
    const lean = new THREE.Euler(), colour = new THREE.Color(), green = new THREE.Color(leaf);
    const plain = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });

    // A mound: a squashed ball, rounded by its shading and not by its number of faces.
    const mounds = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), plain, cushions.length);
    cushions.forEach(([x, z, r, tall, bloom], i) => {
      lean.set(0, random() * 6.28, 0);
      matrix.compose(at.set(x, 0.1 + r * 0.25 * tall, z), turn.setFromEuler(lean), size.set(r, r * 0.62 * tall, r));
      mounds.setMatrixAt(i, matrix);
      if (bloom) mounds.setColorAt(i, colour.set(bloom).multiplyScalar(0.6 + random() * 0.3));
      else mounds.setColorAt(i, colour.copy(green).multiplyScalar(0.72 + random() * 0.5));
    });
    mounds.instanceMatrix.needsUpdate = true;
    mounds.userData.castShadow = false;
    group.add(mounds);

    // A flower: a small cup of five petals, open to the sky, tipped a little
    // towards wherever it happens to lean.
    if (flowers.length) {
      const cup = new THREE.ConeGeometry(1, 0.7, 5, 1, true).rotateX(Math.PI);
      const petals = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, side: THREE.DoubleSide, flatShading: true });
      const heads = new THREE.InstancedMesh(cup, petals, flowers.length);
      flowers.forEach(([x, z, band], i) => {
        const r = 0.05 + random() * 0.03;
        lean.set((random() - 0.5) * 0.9, random() * 6.28, (random() - 0.5) * 0.9);
        matrix.compose(at.set(x, 0.24 + random() * 0.09, z), turn.setFromEuler(lean), size.set(r, r, r));
        heads.setMatrixAt(i, matrix);
        heads.setColorAt(i, colour.set(band).multiplyScalar(0.86 + random() * 0.14));
      });
      heads.instanceMatrix.needsUpdate = true;
      heads.userData.castShadow = false;
      group.add(heads);
    }

    this.el.setObject3D('mesh', group);
  },

  remove() {
    this.el.getObject3D('mesh')?.traverse((part) => {
      if (!part.isMesh) return;
      part.geometry.dispose();
      if (part.material !== flatMaterial()) part.material.dispose();
    });
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------ lampposts -- */

AFRAME.registerComponent('lampposts', {
  schema: {
    /** Where each stands: "x z". */
    spots: { type: 'array', default: [] },
    height: { type: 'number', default: 3.3 },
    iron: { type: 'color', default: '#22302b' },
    glass: { type: 'color', default: '#f4ecd0' },
  },

  init() {
    const { spots, height: h, iron, glass } = this.data;
    const parts = [];

    // The post, turned on a lathe: a wide foot, a swelling above it, a long
    // slender shaft, and a collar under the lantern. Radius, then height.
    const profile = [
      [0.17, 0], [0.17, 0.1], [0.12, 0.16], [0.105, 0.5], [0.075, 0.62], [0.06, 0.7],
      [0.045, h - 0.75], [0.06, h - 0.7], [0.075, h - 0.66], [0.04, h - 0.6], [0.04, h - 0.5],
    ].map(([r, y]) => new THREE.Vector2(r, y));

    for (const spot of spots) {
      const [x, z] = numbers(spot);
      if (![x, z].every(Number.isFinite)) continue;
      parts.push({ geometry: new THREE.LatheGeometry(profile, 8), matrix: place(x, 0, z), color: iron });
      // The lantern: a tray, four panes of pale glass wider at the top, a roof and a knob.
      parts.push({ geometry: new THREE.CylinderGeometry(0.15, 0.11, 0.05, 4), matrix: place(x, h - 0.48, z, { ry: Math.PI / 4 }), color: iron });
      parts.push({ geometry: new THREE.CylinderGeometry(0.2, 0.13, 0.36, 4), matrix: place(x, h - 0.27, z, { ry: Math.PI / 4 }), color: glass, flat: true });
      parts.push({ geometry: new THREE.ConeGeometry(0.27, 0.18, 4), matrix: place(x, h, z, { ry: Math.PI / 4 }), color: iron, flat: true });
      parts.push({ geometry: new THREE.IcosahedronGeometry(0.04, 0), matrix: place(x, h + 0.12, z), color: iron });
    }
    if (!parts.length) return;

    this.el.setObject3D('mesh', new THREE.Mesh(mergeParts(parts), flatMaterial()));
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});
