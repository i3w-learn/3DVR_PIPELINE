/**
 * What grows and lives round a pond: reeds, a fringe of grass, lily pads, and
 * a few dragonflies over the water.
 *
 * A pond is not a hole in a lawn. Its edge is the busiest place in a field:
 * rushes stand in the shallows, the grass grows long where nobody mows, and
 * the still water near the bank is covered in pads. Without that, the best
 * water in the world still reads as a blue plate on a carpet.
 *
 * Put `pondlife` at the same place as its `waterbody`, with the same `radius`
 * and `stretch`, and it finds the shore for itself (see `pondEdge`).
 *
 * ## What it costs
 *
 * Four things to draw, a few hundred triangles in all. Every reed clump is
 * three painted cards, every tuft two, every pad one; each kind is handed to
 * the graphics chip once with a list of places. The pictures are painted
 * here from a fixed seed, so every headset grows the same reeds.
 */

import { seeded } from './random.js';
import { pondEdge } from './realwater.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2;

/**
 * One picture holding all three: reeds down the left half, a lily pad top
 * right, a tuft of grass bottom right. Painted once and shared.
 */
let painted = null;

function picture() {
  if (painted) return painted;

  const SIZE = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const random = seeded(23);

  // A blade: a long thin leaf from a root to a tip, leaning as it goes.
  const blade = (x, root, tip, lean, wide, colour) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(x - wide / 2, root);
    ctx.quadraticCurveTo(x - wide / 2 + lean * 0.35, (root + tip) / 2, x + lean, tip);
    ctx.quadraticCurveTo(x + wide / 2 + lean * 0.35, (root + tip) / 2, x + wide / 2, root);
    ctx.fill();
  };
  const GREENS = ['#4f7f34', '#5f8f3c', '#6a973f', '#74a047', '#47742f', '#557f36'];
  const green = () => GREENS[Math.floor(random() * GREENS.length)];

  // Reeds: tall blades, and three seed heads on their own stalks.
  for (let i = 0; i < 16; i += 1) {
    const x = 60 + random() * 136;
    blade(x, SIZE, 60 + random() * 190, (random() - 0.5) * 90, 9 + random() * 7, green());
  }
  for (const [x, top] of [[98, 78], [150, 40], [176, 120]]) {
    ctx.strokeStyle = '#6f8f45';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, SIZE); ctx.lineTo(x, top - 26); ctx.stroke();
    ctx.fillStyle = '#5a3d24';
    ctx.beginPath(); ctx.roundRect(x - 8, top, 16, 74, 8); ctx.fill();
    ctx.fillStyle = '#6d4c2e';
    ctx.beginPath(); ctx.roundRect(x - 3, top + 6, 5, 60, 3); ctx.fill();
  }

  // A tuft of long grass, fanning from one root.
  for (let i = 0; i < 22; i += 1) {
    const lean = (random() - 0.5) * 190;
    blade(384 + (random() - 0.5) * 60, SIZE, 290 + random() * 150 + Math.abs(lean) * 0.35, lean, 7 + random() * 6, green());
  }

  // A lily pad: a round leaf with a slit to its middle, and its veins.
  const cx = 384, cy = 128, r = 116;
  const leaf = ctx.createRadialGradient(cx, cy, 8, cx, cy, r);
  leaf.addColorStop(0, '#6da24a');
  leaf.addColorStop(0.8, '#4b8a3e');
  leaf.addColorStop(1, '#3a7436');
  ctx.fillStyle = leaf;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, 0.22, TAU - 0.22); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(160, 205, 120, 0.55)';
  ctx.lineWidth = 2.5;
  for (let i = 1; i < 12; i += 1) {
    const a = 0.22 + ((TAU - 0.44) * i) / 12;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92); ctx.stroke();
  }

  // Where nothing is painted the picture is see-through, and it must be
  // see-through GREEN: left black, every blade would wear a dark outline
  // where the chip blends a painted dot with its empty neighbour.
  const image = ctx.getImageData(0, 0, SIZE, SIZE).data;
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const from = (y * SIZE + x) * 4;
      // The picture's top row is the top of the reeds; the chip counts rows from the bottom.
      const to = ((SIZE - 1 - y) * SIZE + x) * 4;
      const there = image[from + 3];
      const solid = there > 10;
      data[to] = solid ? image[from] : 84;
      data[to + 1] = solid ? image[from + 1] : 128;
      data[to + 2] = solid ? image[from + 2] : 54;
      data[to + 3] = there;
    }
  }

  painted = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat);
  painted.colorSpace = THREE.SRGBColorSpace;
  painted.magFilter = THREE.LinearFilter;
  painted.minFilter = THREE.LinearMipmapLinearFilter;
  painted.generateMipmaps = true;
  painted.anisotropy = 4;
  painted.needsUpdate = true;
  return painted;
}

/**
 * Cards standing in a star, all showing one part of the picture.
 *
 * Their normals point straight up, so the sun lights a reed the way it lights
 * the grass it stands in. Lit as the upright cards they are, the half of
 * every clump that faces away from the sun would be black.
 */
function star(cards, width, height, [u0, v0, u1, v1]) {
  const position = [], normal = [], uv = [], index = [];
  for (let k = 0; k < cards; k += 1) {
    const angle = (k / cards) * Math.PI;
    const dx = (Math.cos(angle) * width) / 2, dz = (Math.sin(angle) * width) / 2;
    const first = position.length / 3;
    position.push(-dx, 0, -dz, dx, 0, dz, dx, height, dz, -dx, height, -dz);
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    for (let n = 0; n < 4; n += 1) normal.push(0, 1, 0);
    // Both faces, each with the normal pointing up. One face drawn from both
    // sides has its normal turned over for the back, and the back goes black.
    index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    index.push(first, first + 2, first + 1, first, first + 3, first + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}

/** One card lying flat, a metre across. */
function lying([u0, v0, u1, v1]) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, -0.5], 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v1], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  return geometry;
}

/** A dragonfly, a hand long: a thin body and two pairs of pale wings held out flat. */
function dragonfly(body) {
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const wing = () => new THREE.PlaneGeometry(0.19, 0.045).rotateX(-Math.PI / 2);
  return mergeParts([
    { geometry: box(0.022, 0.022, 0.2), matrix: place(0, 0, 0.03), color: body },
    { geometry: box(0.04, 0.035, 0.06), matrix: place(0, 0.004, -0.09), color: '#2b3a2e' },
    { geometry: wing(), matrix: place(0.105, 0.016, -0.055, { ry: 0.22 }), color: '#e9f3f4' },
    { geometry: wing(), matrix: place(-0.105, 0.016, -0.055, { ry: -0.22 }), color: '#e9f3f4' },
    { geometry: wing(), matrix: place(0.1, 0.016, -0.005, { ry: -0.16 }), color: '#dcebee' },
    { geometry: wing(), matrix: place(-0.1, 0.016, -0.005, { ry: 0.16 }), color: '#dcebee' },
  ]);
}

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

AFRAME.registerComponent('pondlife', {
  schema: {
    /** The pond's own size: the same numbers its `waterbody` has. */
    radius: { type: 'number', default: 7.5 },
    stretch: { type: 'number', default: 1.7 },
    /** Clumps of reeds, tufts of long grass, lily pads and dragonflies, for a pond 7 m across; a smaller pond gets fewer. */
    reeds: { type: 'number', default: 22 },
    tufts: { type: 'number', default: 70 },
    pads: { type: 'number', default: 26 },
    flies: { type: 'number', default: 3 },
    /**
     * Degrees of the shore, on the side the child looks from, where no tall
     * reeds stand: they would be a fence between the child and the water.
     */
    clear: { type: 'number', default: 130 },
    /** Which side that is: 90 is towards +z, where the child sits in every land. */
    toward: { type: 'number', default: 90 },
    seed: { type: 'number', default: 5 },
  },

  init() {
    const { radius, stretch, clear, toward, seed } = this.data;
    const random = seeded(seed);
    const half = [radius * stretch, radius];
    const share = clamp(radius / 7.5, 0.2, 2.2);
    const group = new THREE.Group();

    // A place on the shore, or `out` of the pond's size beyond it (less than nothing is in the water).
    const shore = (angle, out) => {
      const r = pondEdge(angle) + out;
      return [Math.cos(angle) * r * half[0], Math.sin(angle) * r * half[1]];
    };
    // Is this angle on the side the child looks from?
    const open = (angle) => {
      const off = Math.abs(((angle - THREE.MathUtils.degToRad(toward)) % TAU + TAU + Math.PI) % TAU - Math.PI);
      return off < THREE.MathUtils.degToRad(clear) / 2;
    };

    const material = new THREE.MeshStandardMaterial({
      // Dyed a little darker: painted greens under a strong sun come out paler than the meadow they stand in.
      map: picture(), color: '#a3ad8c', alphaTest: 0.45, roughness: 1, metalness: 0,
    });
    const matrix = new THREE.Matrix4(), at = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3();
    const lean = new THREE.Euler();
    const many = (geometry, spots, shadow) => {
      const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
      spots.forEach(([x, y, z, grown, tall, tip], i) => {
        lean.set((random() - 0.5) * tip, random() * TAU, (random() - 0.5) * tip);
        matrix.compose(at.set(x, y, z), turn.setFromEuler(lean), size.set(grown, tall, grown));
        mesh.setMatrixAt(i, matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.userData.castShadow = shadow;
      group.add(mesh);
    };

    // Reeds: in the shallows and on the wet bank, thick at the back and sides.
    const reeds = [];
    const wanted = Math.round(this.data.reeds * share);
    for (let tries = 0; reeds.length < wanted && tries < wanted * 12; tries += 1) {
      const angle = random() * TAU;
      if (open(angle)) continue;
      const [x, z] = shore(angle, -0.05 + random() * 0.09);
      const grown = clamp(0.75 + random() * 0.6, 0, radius * 0.5);
      reeds.push([x, 0.02, z, grown, grown * (0.85 + random() * 0.4), 0.16]);
    }
    if (reeds.length) many(star(3, 1.0, 1.7, [0, 0, 0.5, 1]), reeds, true);

    // Long grass all the way round, where the bank meets the lawn. Short, so
    // it hides the edge of the wet earth without hiding the water.
    const tufts = [];
    const fringe = Math.round(this.data.tufts * share);
    for (let i = 0; i < fringe; i += 1) {
      const angle = random() * TAU;
      const near = open(angle);
      const [x, z] = shore(angle, 0.015 + random() * (0.5 / Math.max(radius, 0.5)));
      const grown = (near ? 0.3 : 0.42) + random() * 0.3;
      tufts.push([x, 0.01, z, grown, grown * (0.8 + random() * 0.4), 0.2]);
    }
    if (tufts.length) many(star(2, 1.0, 1.0, [0.5, 0, 1, 0.5]), tufts, false);

    // Lily pads, in rafts near the bank: still water is where they grow.
    const pads = [];
    const rafts = Math.max(1, Math.round((this.data.pads * share) / 5));
    for (let raft = 0; raft < rafts && radius >= 1.2; raft += 1) {
      const angle = random() * TAU;
      const [cx, cz] = shore(angle, -(0.16 + random() * 0.3));
      const reach = clamp(radius * 0.16, 0.25, 1.1);
      for (let i = 0; i < 5; i += 1) {
        const a = random() * TAU, d = Math.sqrt(random()) * reach;
        const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
        const wide = clamp(0.3 + random() * 0.32, 0.1, radius * 0.22);
        // Still in the water, and not lying on another pad.
        if (Math.hypot(x / half[0], z / half[1]) > 0.9) continue;
        if (pads.some(([px, , pz, other]) => Math.hypot(px - x, pz - z) < (wide + other) * 0.42)) continue;
        pads.push([x, 0.079 + pads.length * 0.0006, z, wide, 1, 0]);
      }
    }
    if (pads.length) many(lying([0.5, 0.5, 1, 1]), pads, false);
    this.pads = pads;

    // Dragonflies: each hangs in the air, darts to another place, and hangs again.
    const flies = radius >= 1.5 ? Math.round(this.data.flies) : 0;
    if (flies > 0) {
      // One batch for all of them: they are moved one by one, but drawn together.
      this.swarm = new THREE.InstancedMesh(dragonfly('#c0392b'), flatMaterial(), flies);
      this.swarm.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.swarm.frustumCulled = false;
      this.swarm.userData.castShadow = false;
      this.flies = [];
      for (let i = 0; i < flies; i += 1) {
        // Five places over the water it goes round, and how long it stays at each.
        const stops = Array.from({ length: 5 }, () => {
          const angle = random() * TAU, out = 0.2 + random() * 0.7;
          return [Math.cos(angle) * out * half[0], 0.45 + random() * 0.75, Math.sin(angle) * out * half[1]];
        });
        this.flies.push({ stops, hang: 1.3 + random() * 1.2, phase: random() * 10 });
      }
      this.moved = new THREE.Matrix4();
      this.where = new THREE.Vector3();
      this.heading = new THREE.Quaternion();
      this.up = new THREE.Vector3(0, 1, 0);
      this.whole = new THREE.Vector3(1, 1, 1);
      group.add(this.swarm);
    }

    this.material = material;
    this.clock = 0;
    this.el.setObject3D('mesh', group);
  },

  tick(_, delta) {
    if (!this.flies) return;
    this.clock += Math.min(delta, 100) / 1000;

    const DART = 0.55;
    for (let i = 0; i < this.flies.length; i += 1) {
      const fly = this.flies[i];
      const leg = fly.hang + DART;
      const t = this.clock + fly.phase;
      const n = Math.floor(t / leg);
      const from = fly.stops[n % fly.stops.length], to = fly.stops[(n + 1) % fly.stops.length];
      // Still for most of each leg, then across in half a second.
      const went = clamp((t - n * leg - fly.hang) / DART, 0, 1);
      const eased = went * went * (3 - 2 * went);
      const bob = Math.sin(t * 9 + fly.phase) * 0.012;
      this.where.set(
        from[0] + (to[0] - from[0]) * eased,
        from[1] + (to[1] - from[1]) * eased + bob,
        from[2] + (to[2] - from[2]) * eased
      );
      // Head first, the way it is going next.
      this.heading.setFromAxisAngle(this.up, Math.atan2(-(to[0] - from[0]), -(to[2] - from[2])));
      this.swarm.setMatrixAt(i, this.moved.compose(this.where, this.heading, this.whole));
    }
    this.swarm.instanceMatrix.needsUpdate = true;
  },

  remove() {
    const group = this.el.getObject3D('mesh');
    group?.traverse((part) => { if (part.isMesh) part.geometry.dispose(); });
    this.material?.dispose();
    this.el.removeObject3D('mesh');
  },
});
