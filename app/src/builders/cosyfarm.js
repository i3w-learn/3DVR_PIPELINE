/**
 * The sky and the ground of the cosy farm (app/stages/cosyfarm.json).
 *
 *   cosysky      a clear blue sky, pale at the edge, with fat white clouds
 *   cosyground   a wide green field with a footpath through it and soft
 *                hills all round
 *
 * The farm is a picture-book farm: a red barn, a well, round trees, beds of
 * vegetables beside a path (Manas asked for it on 12 December 2026, with a
 * picture of a garden game to go by). A photographed sky and photographed
 * grass under picture-book trees look like two worlds stuck together, so the
 * sky and the ground here are drawn in the same plain, bright colours as the
 * things that stand on them.
 *
 * The child WALKS through this farm (see behaviours/travel.js): the land
 * slides past them. The ground, the path and the hills slide with it. The
 * sky does not: a sky that came nearer as you walked would be a painted
 * ceiling, so it keeps itself over the child's head wherever they are.
 */

import { skyDome, solid } from './drawn.js';

/** A cheap, repeatable stand-in for chance: the same farm every time it is built. */
function seeded(seed) {
  let s = Math.floor(seed) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Soft, slow unevenness across a field: a few waves laid over one another. */
const patch = (x, z) =>
  0.5 +
  0.22 * Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.09 - 0.4) +
  0.16 * Math.sin(x * 0.31 - z * 0.23 + 2.1) +
  0.12 * Math.cos(x * 0.57 + z * 0.49);

/* ------------------------------------------------------------------ sky -- */

AFRAME.registerComponent('cosysky', {
  schema: {
    top: { type: 'color', default: '#3b8be6' },
    low: { type: 'color', default: '#d6edff' },
    radius: { type: 'number', default: 260 },
    clouds: { type: 'int', default: 13 },
    seed: { type: 'int', default: 7 },
  },

  init() {
    const { top, low, radius } = this.data;
    this.group = new THREE.Group();
    this.dome = skyDome({ top, low, radius, reach: 1.25 });
    this.cloudBank = this.makeClouds();
    this.group.add(this.dome, this.cloudBank);
    this.el.setObject3D('cosysky', this.group);
  },

  /**
   * Every cloud in one geometry: a cloud is a handful of round lumps set
   * side by side, the middle ones bigger, on a flat foot.
   */
  makeClouds() {
    const random = seeded(this.data.seed);
    const lump = new THREE.IcosahedronGeometry(1, 1);
    const parts = [];

    for (let i = 0; i < this.data.clouds; i += 1) {
      // Spread round the whole sky, a little unevenly, none of them overhead.
      const round = ((i + random() * 0.7) / this.data.clouds) * Math.PI * 2;
      const far = this.data.radius * (0.5 + random() * 0.22);
      const high = this.data.radius * (0.14 + random() * 0.2);
      const size = 7 + random() * 7;
      const cx = Math.sin(round) * far;
      const cz = Math.cos(round) * far;
      const lumps = 5 + Math.floor(random() * 3);

      for (let k = 0; k < lumps; k += 1) {
        const across = (k - (lumps - 1) / 2) / ((lumps - 1) / 2); // -1 … 1 along the cloud
        const r = size * (0.5 + 0.5 * (1 - across * across)) * (0.85 + random() * 0.3);
        const geometry = lump.clone();
        // Fat, and flat underneath.
        geometry.scale(r * 1.15, r * 0.8, r);
        // Lined up across the child's view, so the cloud is seen side on.
        const along = across * size * 1.7;
        parts.push({
          geometry,
          x: cx + Math.cos(round) * along,
          y: high + r * 0.25 + random() * size * 0.15,
          z: cz - Math.sin(round) * along,
          ry: random() * Math.PI,
          color: '#ffffff',
        });
      }
    }
    lump.dispose();

    const clouds = new THREE.Mesh(
      solid(parts),
      // Lit by the sun on top, and never dark underneath: a cloud's shadow
      // side is a pale lilac, not grey.
      new THREE.MeshStandardMaterial({
        vertexColors: true, flatShading: true, roughness: 1, metalness: 0,
        emissive: new THREE.Color('#b9c6f2'), emissiveIntensity: 0.55, fog: false,
      }),
    );
    clouds.userData.castShadow = false;
    clouds.userData.receiveShadow = false;
    clouds.frustumCulled = false;
    return clouds;
  },

  tick(_, delta) {
    if (!this.group) return;
    // The land may be sliding past the child (see travel.js). The sky stays
    // over their head: it undoes whatever the land has moved by.
    const land = this.el.parentNode?.object3D;
    if (land) this.el.object3D.position.copy(land.position).negate();
    // The clouds drift, a full turn of the sky in a little under an hour.
    this.cloudBank.rotation.y += (delta / 1000) * 0.002;
    // "Eyes on me" blacks the sky out; this sky has to go dark with it.
    this.group.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
  },

  remove() {
    this.el.removeObject3D('cosysky');
  },
});

/* --------------------------------------------------------------- ground -- */

AFRAME.registerComponent('cosyground', {
  schema: {
    /** How wide the field is, in metres, and where its middle is along the path. */
    size: { type: 'number', default: 300 },
    middle: { type: 'number', default: -28 },
    grass: { type: 'color', default: '#7cc75a' },
    shade: { type: 'color', default: '#5fb04a' },
    /** The footpath: "x z, x z, …" in the land's own space, and how wide it is. */
    path: { type: 'string', default: '' },
    pathWide: { type: 'number', default: 1.9 },
    pathColor: { type: 'color', default: '#ecd3a0' },
    pathEdge: { type: 'color', default: '#d3b47c' },
    /** The dug earth under each field: "x z wide long, …", the middle of each and its size. */
    plots: { type: 'string', default: '' },
    soil: { type: 'color', default: '#8a5a34' },
    furrow: { type: 'color', default: '#74482a' },
    /** The hills round the edge: how many, and how far off the nearest is. */
    hills: { type: 'int', default: 16 },
    hillsFrom: { type: 'number', default: 78 },
    seed: { type: 'int', default: 11 },
  },

  init() {
    const group = new THREE.Group();
    group.add(this.field(), this.pathAndHills());
    this.el.setObject3D('cosyground', group);
  },

  /** The grass: one flat sheet, lighter and darker in soft patches. */
  field() {
    const { size, middle } = this.data;
    const geometry = new THREE.PlaneGeometry(size, size, 56, 56);
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, 0, middle);
    const position = geometry.getAttribute('position');
    const light = new THREE.Color(this.data.grass);
    const dark = new THREE.Color(this.data.shade);
    const tint = new THREE.Color();
    const colours = [];
    for (let i = 0; i < position.count; i += 1) {
      const by = THREE.MathUtils.clamp(patch(position.getX(i), position.getZ(i)), 0, 1);
      tint.copy(dark).lerp(light, by);
      colours.push(tint.r, tint.g, tint.b);
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    const field = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }));
    field.userData.castShadow = false;
    return field;
  },

  /** The footpath and the hills, in one geometry. */
  pathAndHills() {
    const { size, middle, hills, hillsFrom } = this.data;
    const random = seeded(this.data.seed);
    const parts = [];

    const points = this.data.path
      .split(',')
      .map((pair) => pair.trim().split(/\s+/).map(Number))
      .filter((pair) => pair.length === 2 && pair.every(Number.isFinite))
      .map(([x, z]) => new THREE.Vector3(x, 0, z));
    if (points.length >= 2) {
      const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
      // The edge first and a little lower, so the path has a darker border.
      parts.push({ geometry: ribbon(curve, this.data.pathWide + 0.36), y: 0.012, color: this.data.pathEdge });
      parts.push({ geometry: ribbon(curve, this.data.pathWide), y: 0.024, color: this.data.pathColor });
    }

    // The dug earth of the fields: a low brown slab each, with darker furrows along it.
    for (const plot of this.data.plots.split(',')) {
      const [x, z, wide, long] = plot.trim().split(/\s+/).map(Number);
      if (![x, z, wide, long].every(Number.isFinite)) continue;
      parts.push({ w: wide, h: 0.12, d: long, x, y: 0, z, color: this.data.soil });
      for (let fx = x - wide / 2 + 0.6; fx < x + wide / 2 - 0.3; fx += 1.2) {
        parts.push({ w: 0.34, h: 0.02, d: long - 0.5, x: fx, y: 0.062, z, color: this.data.furrow });
      }
    }

    // Hills: wide, low domes in a ring, the far ones bluer, as far things are.
    const near = new THREE.Color('#6dbb52');
    const far = new THREE.Color('#8fc7a2');
    const tint = new THREE.Color();
    for (let i = 0; i < hills; i += 1) {
      const round = ((i + random() * 0.6) / hills) * Math.PI * 2;
      const out = hillsFrom + random() * (size * 0.42 - hillsFrom);
      const wide = 22 + random() * 26;
      const high = 7 + random() * 13;
      const dome = new THREE.SphereGeometry(1, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2);
      dome.scale(wide, high, wide * (0.7 + random() * 0.5));
      tint.copy(near).lerp(far, (out - hillsFrom) / (size * 0.42 - hillsFrom));
      parts.push({
        geometry: dome,
        x: Math.sin(round) * out,
        y: -0.6,
        z: middle + Math.cos(round) * out,
        ry: random() * Math.PI,
        color: `#${tint.getHexString()}`,
      });
    }

    const mesh = new THREE.Mesh(
      solid(parts),
      new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, metalness: 0 }),
    );
    mesh.userData.castShadow = false;
    return mesh;
  },

  remove() {
    this.el.removeObject3D('cosyground');
  },
});

/** A flat strip `wide` metres across, laid along a line on the ground. */
function ribbon(curve, wide) {
  const steps = Math.max(24, Math.round(curve.getLength() * 1.5));
  const position = [];
  const normal = [];
  const uv = [];
  const index = [];
  const at = new THREE.Vector3();
  const going = new THREE.Vector3();
  for (let i = 0; i <= steps; i += 1) {
    const u = i / steps;
    curve.getPointAt(u, at);
    curve.getTangentAt(u, going);
    // Square to the way the path runs, lying on the ground.
    const sx = going.z;
    const sz = -going.x;
    const len = Math.hypot(sx, sz) || 1;
    for (const side of [-1, 1]) {
      position.push(at.x + (sx / len) * (wide / 2) * side, 0, at.z + (sz / len) * (wide / 2) * side);
      normal.push(0, 1, 0);
      uv.push(side < 0 ? 0 : 1, u);
    }
    if (i < steps) {
      const a = i * 2;
      // Wound so the strip faces up.
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}

/* -------------------------------------------------------------- planted -- */

/**
 * One model, stood in many places: a field of corn, a row of trees, a run of
 * fence.
 *
 *   planted   `model` is a model's id; `spots` is "x z size turn, x z size
 *             turn, …": where each stands, how much it is grown and how far
 *             it is turned, in degrees. A fifth number is how high off the
 *             ground it stands, for a thing on a shelf ("x z size turn y")
 *
 * A farm is mostly the same few things over and over, and forty corn plants
 * placed one by one are forty downloads of the same picture and forty
 * instructions to the graphics chip every frame, which a headset cannot
 * spare. Here the model is fetched once and drawn in all its places with one
 * instruction.
 */
AFRAME.registerComponent('planted', {
  schema: {
    model: { type: 'string' },
    spots: { type: 'string', default: '' },
  },

  init() {
    const spots = this.data.spots
      .split(',')
      .map((spot) => spot.trim().split(/\s+/).map(Number))
      .filter((spot) => spot.length >= 2 && spot.every(Number.isFinite));
    if (!this.data.model || !spots.length) return;

    // The model is loaded the way every model is, on an entity nobody sees,
    // and its meshes are then copied out to all the places.
    const source = document.createElement('a-entity');
    source.setAttribute('visible', false);
    source.addEventListener('model-loaded', () => {
      const root = source.getObject3D('mesh');
      if (!root) return;
      root.updateMatrixWorld(true);
      const undo = new THREE.Matrix4().copy(root.matrixWorld).invert();
      const group = new THREE.Group();
      const spotAt = new THREE.Matrix4();
      const whole = new THREE.Matrix4();
      const turn = new THREE.Quaternion();
      const up = new THREE.Vector3(0, 1, 0);

      root.traverse((mesh) => {
        if (!mesh.isMesh) return;
        // Where this piece sits inside the model.
        const within = new THREE.Matrix4().multiplyMatrices(undo, mesh.matrixWorld);
        const many = new THREE.InstancedMesh(mesh.geometry, mesh.material, spots.length);
        spots.forEach(([x, z, size = 1, degrees = 0, y = 0], i) => {
          turn.setFromAxisAngle(up, THREE.MathUtils.degToRad(degrees));
          spotAt.compose(new THREE.Vector3(x, y, z), turn, new THREE.Vector3(size, size, size));
          many.setMatrixAt(i, whole.multiplyMatrices(spotAt, within));
        });
        many.instanceMatrix.needsUpdate = true;
        // Spread over the whole farm: never dropped for being "out of view"
        // on the strength of where the first one stands.
        many.frustumCulled = false;
        group.add(many);
      });

      this.el.setObject3D('planted', group);
      source.removeObject3D('mesh');
      source.remove();
    }, { once: true });
    source.setAttribute('gltf-model', `assets/models/${this.data.model}.glb`);
    this.el.appendChild(source);
  },

  remove() {
    this.el.removeObject3D('planted');
  },
});
