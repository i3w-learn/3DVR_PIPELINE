/**
 * The homes of the "who lives where" lesson (tools/build/animalhomes.js),
 * each made to order so that its animal is SEEN to live in it.
 *
 * A home from the library is a thing to look at from outside: a kennel
 * whose door is a painted shadow, a barn whose doors are shut, a cave with a
 * mine's timber frame round its mouth. A child told "the cow lives in a
 * shed" must see the cow go in and stand there. So these are open, bright
 * and plain, in the colours of a picture book:
 *
 *   petkennel   a cream kennel with a red roof and an arched door a dog
 *               walks in at; hollow, dark inside so the dog shows in the door
 *   cowshed     an open-fronted shed: posts, a plank back wall, a thatched
 *               roof, straw underfoot and a manger
 *   rockden     a cave in sandy rocks with a dark mouth
 *   skephive    a round golden hive of straw rings with a dark round door
 *   buzzbee     a round yellow bee with brown stripes, big eyes and wings that beat
 *   leafclump   bunches of fresh leaves, for a bough that is alive
 *   pondslice   a pond cut through and seen from the side: clear turquoise
 *               water over sand between two grassy banks
 *   doorglow    a warm light that comes up in a doorway when the animal is home
 *
 * Every home is one mesh (the pond has its water besides); none has a
 * picture on it. Each stands on the entity's own place with its door
 * towards +z, so the lesson turns the entity to face the child.
 */

import { seeded } from './random.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const HALF = Math.PI / 2;

function clear(el, names) {
  for (const name of names) {
    const one = el.getObject3D(name);
    if (!one) continue;
    one.traverse?.((part) => { part.geometry?.dispose(); if (part.material && part.material !== flatMaterial()) part.material.dispose?.(); });
    el.removeObject3D(name);
  }
}

/** A flat piece cut to an outline of `points` ("x y" pairs), `thick` metres through, its back face on z = 0. */
function slab(points, thick) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
}

/* ------------------------------------------------------------------ kennel */

AFRAME.registerComponent('petkennel', {
  schema: {
    width: { type: 'number', default: 1.45 },
    depth: { type: 'number', default: 1.9 },
    /** How high the walls stand, and how much higher the ridge is. */
    wall: { type: 'number', default: 1.2 },
    rise: { type: 'number', default: 0.7 },
    /** The arched door: how wide, and how high at its top. */
    door: { type: 'number', default: 0.8 },
    doorHigh: { type: 'number', default: 1.05 },
    paint: { type: 'color', default: '#ffedbd' },
    roof: { type: 'color', default: '#dc3b30' },
    trim: { type: 'color', default: '#b3271f' },
    inside: { type: 'color', default: '#4a3428' },
  },

  init() {
    const { width: w, depth: d, wall, rise, door, doorHigh, paint, roof, trim, inside } = this.data;
    const t = 0.07;
    const r = door / 2, spring = doorHigh - r;
    const parts = [];

    // The front: one piece with the door cut out of it, up to the point of the gable.
    const front = new THREE.Shape();
    front.moveTo(-w / 2, 0);
    front.lineTo(-r, 0);
    front.lineTo(-r, spring);
    front.absarc(0, spring, r, Math.PI, 0, true);
    front.lineTo(r, 0);
    front.lineTo(w / 2, 0);
    front.lineTo(w / 2, wall);
    front.lineTo(0, wall + rise);
    front.lineTo(-w / 2, wall);
    front.closePath();
    parts.push({ geometry: new THREE.ExtrudeGeometry(front, { depth: t, bevelEnabled: false, curveSegments: 18 }), matrix: place(0, 0, d / 2 - t), color: paint, shade: [0.93, 1.02] });

    // A red band round the door.
    const band = 0.085;
    const arch = new THREE.Shape();
    arch.moveTo(-r - band, 0);
    arch.lineTo(-r - band, spring);
    arch.absarc(0, spring, r + band, Math.PI, 0, true);
    arch.lineTo(r + band, 0);
    arch.lineTo(r, 0);
    arch.lineTo(r, spring);
    arch.absarc(0, spring, r, 0, Math.PI, false);
    arch.lineTo(-r, 0);
    arch.closePath();
    parts.push({ geometry: new THREE.ExtrudeGeometry(arch, { depth: 0.03, bevelEnabled: false, curveSegments: 18 }), matrix: place(0, 0, d / 2), color: trim });

    // The back, the two sides and the floor.
    parts.push({ geometry: slab([[-w / 2, 0], [w / 2, 0], [w / 2, wall], [0, wall + rise], [-w / 2, wall]], t), matrix: place(0, 0, -d / 2), color: paint, shade: [0.93, 1.02] });
    for (const side of [-1, 1]) {
      parts.push({ geometry: new THREE.BoxGeometry(t, wall, d), matrix: place(side * (w / 2 - t / 2), wall / 2, 0), color: paint, shade: [0.93, 1.02] });
      // Dark within, so the dog in the doorway stands out against it.
      parts.push({ geometry: new THREE.BoxGeometry(0.012, wall, d - 2 * t), matrix: place(side * (w / 2 - t - 0.008), wall / 2, 0), color: inside });
    }
    parts.push({ geometry: slab([[-w / 2 + t, 0], [w / 2 - t, 0], [w / 2 - t, wall], [0, wall + rise - t], [-w / 2 + t, wall]], 0.012), matrix: place(0, 0, -d / 2 + t), color: inside });
    parts.push({ geometry: new THREE.BoxGeometry(w - 2 * t, 0.03, d - 2 * t), matrix: place(0, 0.015, 0), color: inside });
    // A wooden step it stands on.
    parts.push({ geometry: new THREE.BoxGeometry(w + 0.3, 0.07, d + 0.34), matrix: place(0, -0.02, 0), color: '#d8b98a', shade: [0.9, 1.03] });

    // The roof: two red boards meeting at the ridge, overhanging all round.
    const lean = Math.atan2(rise, w / 2);
    const long = Math.hypot(w / 2, rise) + 0.2;
    for (const side of [-1, 1]) {
      const x = side * Math.cos(lean) * (long / 2 - 0.02) + side * Math.sin(lean) * 0.045;
      const y = wall + rise - Math.sin(lean) * (long / 2 - 0.02) + Math.cos(lean) * 0.045;
      parts.push({ geometry: new THREE.BoxGeometry(long, 0.09, d + 0.32), matrix: place(x, y, 0, { rz: -side * lean }), color: roof, shade: [0.9, 1.05] });
    }
    parts.push({ geometry: new THREE.CylinderGeometry(0.065, 0.065, d + 0.36, 10), matrix: place(0, wall + rise + 0.06, 0, { rx: HALF }), color: trim });

    this.el.setObject3D('mesh', new THREE.Mesh(mergeParts(parts), flatMaterial()));
  },

  highlightAnchor() { return { radius: this.data.width * 0.9, thickness: 0.03 }; },

  remove() { clear(this.el, ['mesh']); },
});

/* -------------------------------------------------------------------- shed */

AFRAME.registerComponent('cowshed', {
  schema: {
    width: { type: 'number', default: 4.2 },
    depth: { type: 'number', default: 2.7 },
    /** How high the roof is at its front edge and at its ridge. */
    eave: { type: 'number', default: 1.95 },
    ridge: { type: 'number', default: 2.95 },
    post: { type: 'color', default: '#8a5a34' },
    plank: { type: 'color', default: '#d6a56c' },
    thatch: { type: 'color', default: '#e8b648' },
    straw: { type: 'color', default: '#f6dc7c' },
    seed: { type: 'int', default: 3 },
  },

  init() {
    const { width: w, depth: d, eave, ridge, post, plank, thatch, straw, seed } = this.data;
    const random = seeded(seed);
    const parts = [];
    const dark = '#c9922e';

    // Posts at the four corners and one in the middle of the back.
    for (const [x, z] of [[-w / 2, d / 2], [w / 2, d / 2], [-w / 2, -d / 2], [w / 2, -d / 2], [0, -d / 2]]) {
      parts.push({ geometry: new THREE.CylinderGeometry(0.1, 0.12, eave, 10), matrix: place(x, eave / 2, z), color: post, shade: [0.85, 1.05] });
    }
    // The back wall, of boards; low walls at the sides, so the cow is seen through the open front and over them.
    const boards = 6;
    for (let i = 0; i < boards; i += 1) {
      const high = (eave * 0.96) / boards;
      parts.push({ geometry: new THREE.BoxGeometry(w, high - 0.025, 0.07), matrix: place(0, high * (i + 0.5), -d / 2), color: i % 2 ? plank : '#c9965d', shade: [0.92, 1.03] });
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 2; i += 1) {
        parts.push({ geometry: new THREE.BoxGeometry(0.07, 0.3, d), matrix: place(side * w / 2, 0.19 + i * 0.34, 0), color: i % 2 ? '#c9965d' : plank, shade: [0.92, 1.03] });
      }
    }
    // A beam across the front, under the roof.
    parts.push({ geometry: new THREE.BoxGeometry(w + 0.2, 0.13, 0.13), matrix: place(0, eave - 0.03, d / 2), color: post, shade: [0.9, 1.05] });

    // The roof: thatch in two slopes, steep enough for the front one to be seen from the ground.
    const out = 0.5;
    const run = d / 2 + out;
    const lean = Math.atan2(ridge - eave, run);
    const long = Math.hypot(run, ridge - eave);
    const wide = w + 0.8;
    for (const side of [-1, 1]) {
      const z = side * Math.cos(lean) * (long / 2);
      const y = ridge - Math.sin(lean) * (long / 2) + 0.1;
      parts.push({ geometry: new THREE.BoxGeometry(wide, 0.2, long), matrix: place(0, y, z, { rx: side * lean }), color: thatch, shade: [0.9, 1.06] });
      // Courses of thatch: darker lines lying along the slope.
      for (let i = 1; i <= 4; i += 1) {
        const along = (long * i) / 5;
        parts.push({
          geometry: new THREE.BoxGeometry(wide + 0.04, 0.05, 0.07),
          matrix: place(0, ridge - Math.sin(lean) * along + 0.21, side * Math.cos(lean) * along, { rx: side * lean }),
          color: dark,
        });
      }
    }
    // The cut ends of the straw, hanging in a ragged fringe along the front edge.
    const ends = 34;
    for (let i = 0; i < ends; i += 1) {
      const high = 0.14 + random() * 0.14;
      parts.push({
        geometry: new THREE.BoxGeometry(wide / ends + 0.004, high, 0.07),
        matrix: place(-wide / 2 + (wide * (i + 0.5)) / ends, eave + 0.1 - high / 2 + 0.06, run + 0.01),
        color: i % 2 ? dark : thatch, shade: [0.85, 1.05],
      });
    }
    parts.push({ geometry: new THREE.CylinderGeometry(0.15, 0.15, wide + 0.08, 12), matrix: place(0, ridge + 0.17, 0, { rz: HALF }), color: dark, shade: [0.9, 1.08] });

    // Straw underfoot, heaped a little at the back and the sides.
    parts.push({ geometry: new THREE.BoxGeometry(w - 0.1, 0.07, d - 0.05), matrix: place(0, 0.035, 0), color: straw, shade: [0.95, 1.03] });
    for (let i = 0; i < 8; i += 1) {
      const x = (random() - 0.5) * (w - 0.9), back = random() < 0.7;
      const z = back ? -d / 2 + 0.3 + random() * 0.35 : (random() - 0.5) * (d - 1);
      const size = 0.3 + random() * 0.26;
      parts.push({ geometry: new THREE.IcosahedronGeometry(1, 2), lumpy: 0.25, matrix: place(back ? x : (x < 0 ? -1 : 1) * (w / 2 - 0.4), 0.05, z, { sx: size * 1.5, sy: size * 0.55, sz: size }), color: i % 2 ? '#eccb62' : straw, shade: [0.9, 1.05] });
    }
    // A manger with green fodder in it, at the back on the left.
    const mx = -w / 2 + 0.95, mz = -d / 2 + 0.45;
    parts.push({ geometry: new THREE.BoxGeometry(1.4, 0.5, 0.5), matrix: place(mx, 0.32, mz), color: '#a8743f', shade: [0.85, 1.05] });
    parts.push({ geometry: new THREE.IcosahedronGeometry(1, 2), lumpy: 0.3, matrix: place(mx, 0.6, mz, { sx: 0.64, sy: 0.2, sz: 0.22 }), color: '#6fbf4a', shade: [0.85, 1.08] });

    this.el.setObject3D('mesh', new THREE.Mesh(mergeParts(parts), flatMaterial()));
  },

  highlightAnchor() { return { radius: this.data.width * 0.62, thickness: 0.05 }; },

  remove() { clear(this.el, ['mesh']); },
});

/* --------------------------------------------------------------------- den */

AFRAME.registerComponent('rockden', {
  schema: {
    rock: { type: 'color', default: '#b59f7d' },
    dark: { type: 'color', default: '#241813' },
  },

  init() {
    const { rock, dark } = this.data;
    const base = new THREE.Color(rock);
    const tone = (k) => `#${base.clone().multiplyScalar(k).getHexString()}`;
    const stone = (x, y, z, sx, sy, sz, k, turn = 0) => ({
      geometry: new THREE.IcosahedronGeometry(1, 2), lumpy: 0.24, flat: true,
      matrix: place(x, y, z, { sx, sy, sz, ry: turn }), color: tone(k), shade: [0.72, 1.08],
    });
    const parts = [
      // The hill the cave is in.
      stone(0, 0.9, -1.5, 2.7, 2.1, 1.7, 0.9, 0.4),
      stone(-2.1, 0.5, -0.8, 1.35, 1.1, 1.2, 0.84, 1.1),
      stone(2.2, 0.45, -0.9, 1.4, 1.0, 1.2, 0.98, 2.2),
      // The dark of the cave.
      { geometry: new THREE.SphereGeometry(1, 28, 18), matrix: place(0, 0.85, -0.3, { sx: 1.1, sy: 1.3, sz: 0.75 }), color: dark, shade: [0.75, 1] },
      // Its mouth: a rock each side and one across the top.
      stone(-1.36, 0.8, 0.15, 0.66, 1.4, 0.8, 1.06, 0.7),
      stone(1.38, 0.75, 0.1, 0.7, 1.35, 0.8, 0.94, 1.9),
      stone(0, 2.2, 0.1, 1.9, 0.56, 0.9, 1.1, 0.2),
      stone(-0.4, 2.66, -0.5, 1.25, 0.5, 0.95, 0.96, 2.8),
      // Stones lying about on the left.
      stone(-2.3, 0.14, 0.95, 0.4, 0.26, 0.34, 1.08, 0.5),
      stone(-2.95, 0.1, 0.55, 0.24, 0.17, 0.22, 0.92, 1.4),
    ];
    this.el.setObject3D('mesh', new THREE.Mesh(mergeParts(parts), flatMaterial()));
  },

  highlightAnchor() { return { radius: 3, thickness: 0.05 }; },

  remove() { clear(this.el, ['mesh']); },
});

/* -------------------------------------------------------------------- hive */

AFRAME.registerComponent('skephive', {
  schema: {
    /** How tall the hive is, and how far the stalk it hangs by goes on above it. */
    tall: { type: 'number', default: 0.9 },
    stalk: { type: 'number', default: 0.12 },
    straw: { type: 'color', default: '#f6b92f' },
    band: { type: 'color', default: '#e39c16' },
    door: { type: 'color', default: '#3b2412' },
  },

  init() {
    const { tall, stalk, straw, band, door } = this.data;
    const wide = [0.7, 0.93, 1, 0.96, 0.84, 0.64, 0.36];
    const rings = wide.length;
    const tube = tall / (rings * 1.72 + 0.28);
    const most = tall * 0.44;
    const parts = [];
    let doorAt = null;
    for (let i = 0; i < rings; i += 1) {
      const y = tube + i * tube * 1.72;
      const r = most * wide[i];
      parts.push({ geometry: new THREE.TorusGeometry(r - tube * 0.35, tube, 12, 36), matrix: place(0, y, 0, { rx: HALF }), color: i % 2 ? band : straw, shade: [0.88, 1.06] });
      if (i === 2) doorAt = { y: y - tube * 0.86, z: r };
    }
    // Filled inside, so no sky shows between the rings; and a knob on top.
    parts.push({ geometry: new THREE.SphereGeometry(1, 20, 14), matrix: place(0, tall * 0.47, 0, { sx: most * 0.86, sy: tall * 0.47, sz: most * 0.86 }), color: band, shade: [0.85, 1] });
    parts.push({ geometry: new THREE.CylinderGeometry(0.022, 0.03, stalk + tube, 8), matrix: place(0, tall + stalk / 2 - tube / 2, 0), color: '#7a5230' });
    // The door: a dark round hole with a rim, and a little ledge to land on.
    parts.push({ geometry: new THREE.CylinderGeometry(tall * 0.135, tall * 0.135, 0.08, 28), matrix: place(0, doorAt.y, doorAt.z - 0.005, { rx: HALF }), color: door });
    parts.push({ geometry: new THREE.TorusGeometry(tall * 0.15, tall * 0.03, 10, 28), matrix: place(0, doorAt.y, doorAt.z + 0.03), color: band, shade: [0.9, 1.05] });
    parts.push({ geometry: new THREE.BoxGeometry(tall * 0.36, 0.025, 0.12), matrix: place(0, doorAt.y - tall * 0.17, doorAt.z + 0.04), color: '#c9892a' });
    this.el.setObject3D('mesh', new THREE.Mesh(mergeParts(parts), flatMaterial()));
  },

  highlightAnchor() { return { radius: this.data.tall * 0.6, thickness: 0.02 }; },

  remove() { clear(this.el, ['mesh']); },
});

/* --------------------------------------------------------------------- bee */

AFRAME.registerComponent('buzzbee', {
  schema: {
    /** How long the bee is, nose to sting, in metres. It looks along +z. */
    size: { type: 'number', default: 0.4 },
    yellow: { type: 'color', default: '#ffc91f' },
    brown: { type: 'color', default: '#4a2c14' },
  },

  init() {
    const { size, yellow, brown } = this.data;
    const k = size / 1.04;
    const parts = [];
    // The body: a fat egg, striped in rings from front to back.
    const bands = [0, 0.24, 0.39, 0.56, 0.71, 0.87, 1];
    bands.slice(0, -1).forEach((from, i) => {
      const ring = new THREE.SphereGeometry(1, 28, 6, 0, Math.PI * 2, from * Math.PI, (bands[i + 1] - from) * Math.PI);
      ring.rotateX(HALF);
      ring.scale(0.3, 0.3, 0.42);
      parts.push({ geometry: ring, matrix: place(0, 0, -0.1), color: i % 2 ? brown : yellow });
    });
    // The head, with big eyes: it is the face the child looks at.
    parts.push({ geometry: new THREE.SphereGeometry(0.215, 24, 16), matrix: place(0, 0.03, 0.31), color: yellow, shade: [0.94, 1.04] });
    for (const side of [-1, 1]) {
      parts.push({ geometry: new THREE.SphereGeometry(0.082, 16, 12), matrix: place(side * 0.1, 0.085, 0.47), color: '#ffffff' });
      parts.push({ geometry: new THREE.SphereGeometry(0.046, 14, 10), matrix: place(side * 0.105, 0.08, 0.525), color: '#1d1410' });
      // A feeler, with a knob on its end.
      parts.push({ geometry: new THREE.CylinderGeometry(0.012, 0.012, 0.2, 6), matrix: place(side * 0.09, 0.3, 0.38, { rx: 0.5, rz: -side * 0.3 }), color: brown });
      parts.push({ geometry: new THREE.SphereGeometry(0.032, 10, 8), matrix: place(side * 0.12, 0.385, 0.43), color: brown });
    }
    // Its smile, and the sting behind.
    parts.push({ geometry: new THREE.TorusGeometry(0.06, 0.012, 6, 14, Math.PI), matrix: place(0, 0, 0.508, { rz: Math.PI, rx: -0.25 }), color: brown });
    parts.push({ geometry: new THREE.ConeGeometry(0.05, 0.14, 10), matrix: place(0, 0, -0.56, { rx: -HALF }), color: brown });

    const body = new THREE.Mesh(mergeParts(parts), flatMaterial());
    const group = new THREE.Group();
    group.add(body);

    // Two wings, clear and pale, each on a hinge at its root.
    this.wingStuff = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#bfe6ff', emissiveIntensity: 0.35, transparent: true, opacity: 0.82, roughness: 0.4, side: THREE.DoubleSide, depthWrite: false });
    const blade = new THREE.SphereGeometry(1, 16, 10);
    blade.scale(0.24, 0.022, 0.15);
    blade.translate(0.24, 0, 0);
    this.blade = blade;
    this.wings = [-1, 1].map((side) => {
      const hinge = new THREE.Group();
      hinge.position.set(side * 0.08, 0.25, -0.08);
      const wing = new THREE.Mesh(blade, this.wingStuff);
      wing.rotation.y = side < 0 ? Math.PI - 0.5 : 0.5;
      wing.renderOrder = 3;
      wing.castShadow = false;
      wing.userData.castShadow = false;
      hinge.add(wing);
      group.add(hinge);
      return { hinge, side };
    });
    group.scale.setScalar(k);
    this.el.setObject3D('mesh', group);
    this.age = 0;
  },

  tick(_, dt) {
    this.age += dt / 1000;
    // The wings beat fast, up and down about their hinges.
    const lift = 0.55 + 0.4 * Math.sin(this.age * 46);
    for (const { hinge, side } of this.wings) hinge.rotation.z = side * lift;
  },

  highlightAnchor() { return { radius: this.data.size * 0.7, thickness: 0.02 }; },

  remove() {
    const group = this.el.getObject3D('mesh');
    group?.traverse((part) => { if (part.isMesh && part.geometry !== this.blade) part.geometry.dispose(); });
    this.blade?.dispose();
    this.wingStuff?.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------------ leaves */

AFRAME.registerComponent('leafclump', {
  schema: {
    /** Each bunch as "x y z radius" in metres from the entity; bunches parted by commas. */
    clumps: { type: 'string' },
    /** Leaves in a bunch one metre across; a bigger bunch has more. */
    count: { type: 'int', default: 150 },
    /** How long a leaf is. */
    size: { type: 'number', default: 0.17 },
    colors: { type: 'string', default: '#5fb23a,#79c94a,#4c9a2f,#8fd65c,#6cbf3f' },
    /** The green of the heart of a bunch, which the leaves stand out from. */
    heart: { type: 'color', default: '#3f8f2c' },
    seed: { type: 'int', default: 7 },
  },

  init() {
    const { clumps, count, size, colors, heart, seed } = this.data;
    const random = seeded(seed);
    const bunches = clumps.split(',').map((one) => one.trim().split(/\s+/).map(Number)).filter((one) => one.length === 4);
    const greens = colors.split(',').map((c) => new THREE.Color(c.trim()));

    // The heart of each bunch: a lumpy green ball, so the bunch is a full round thing and no sky shows through it.
    const hearts = bunches.map(([x, y, z, r], i) => ({
      geometry: new THREE.IcosahedronGeometry(1, 2), lumpy: 0.3,
      matrix: place(x, y, z, { sx: r * 0.8, sy: r * 0.68, sz: r * 0.8, ry: i * 1.3 }), color: heart, shade: [0.7, 1.15],
    }));
    const core = new THREE.Mesh(mergeParts(hearts), flatMaterial());

    // A leaf: pointed at both ends, lying in its own flat, its stalk at the origin.
    const outline = new THREE.Shape();
    outline.moveTo(0, 0);
    outline.quadraticCurveTo(0.42, 0.45, 0, 1);
    outline.quadraticCurveTo(-0.42, 0.45, 0, 0);
    const leaf = new THREE.ShapeGeometry(outline, 5);
    leaf.scale(size, size, size);

    const each = bunches.map(([, , , r]) => Math.max(12, Math.round(count * (r / 0.5) ** 2)));
    const total = each.reduce((sum, n) => sum + n, 0);
    this.material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.78, metalness: 0, side: THREE.DoubleSide });
    const mesh = new THREE.InstancedMesh(leaf, this.material, total);
    const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), spin = new THREE.Quaternion(), s = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0), way = new THREE.Vector3();
    let n = 0;
    bunches.forEach(([x, y, z, r], b) => {
      for (let i = 0; i < each[b]; i += 1) {
        // A leaf grows out of the heart of its bunch, and hangs a little.
        const a = random() * Math.PI * 2, c = random() * 2 - 1, flat = Math.sqrt(1 - c * c);
        way.set(Math.cos(a) * flat, c, Math.sin(a) * flat);
        const far = r * (0.62 + 0.2 * random());
        p.set(x + way.x * far, y + way.y * far * 0.85, z + way.z * far);
        way.y -= 0.2; way.x += (random() - 0.5) * 0.7; way.z += (random() - 0.5) * 0.7; way.normalize();
        q.setFromUnitVectors(up, way);
        spin.setFromAxisAngle(up, random() * Math.PI * 2);
        q.multiply(spin);
        const k = 0.75 + random() * 0.5;
        s.set(k, k, k);
        mesh.setMatrixAt(n, m.compose(p, q, s));
        mesh.setColorAt(n, greens[Math.floor(random() * greens.length)]);
        n += 1;
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.frustumCulled = false;
    const group = new THREE.Group();
    group.add(core, mesh);
    this.leaf = leaf;
    this.el.setObject3D('mesh', group);
  },

  remove() {
    const group = this.el.getObject3D('mesh');
    group?.traverse((part) => { if (part.isMesh) part.geometry.dispose(); });
    this.material?.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* -------------------------------------------------------------------- pond */

AFRAME.registerComponent('pondslice', {
  schema: {
    width: { type: 'number', default: 3.8 },
    /** From the ground to the top of the water. */
    height: { type: 'number', default: 1.75 },
    depth: { type: 'number', default: 1 },
    /** How thick the sand at the bottom is. */
    bed: { type: 'number', default: 0.22 },
    /** How wide the flat top of each bank is, and how far its grass slope runs out to the ground. */
    bank: { type: 'number', default: 0.4 },
    slope: { type: 'number', default: 1.25 },
    water: { type: 'color', default: '#7fe0da' },
    sand: { type: 'color', default: '#f3dfa6' },
    grass: { type: 'color', default: '#6dbb45' },
    earth: { type: 'color', default: '#b98048' },
    seed: { type: 'int', default: 4 },
  },

  init() {
    const { width: w, height: h, depth: d, bed, bank, slope, water, sand, grass, earth, seed } = this.data;
    const random = seeded(seed);
    const parts = [];
    const top = h + 0.1, turf = 0.13;

    // The sand at the bottom, heaped a little here and there, with round stones on it.
    parts.push({ geometry: new THREE.BoxGeometry(w, bed, d), matrix: place(0, bed / 2, 0), color: sand, shade: [0.9, 1.04] });
    for (let i = 0; i < 6; i += 1) {
      parts.push({
        geometry: new THREE.IcosahedronGeometry(1, 2), lumpy: 0.1,
        matrix: place(-w / 2 + (w * (i + 0.5)) / 6 + (random() - 0.5) * 0.2, bed - 0.02, -d * 0.12 + (random() - 0.5) * 0.3, { sx: 0.36 + random() * 0.14, sy: 0.07 + random() * 0.05, sz: d * 0.3 }),
        color: sand, shade: [0.94, 1.06],
      });
    }
    for (let i = 0; i < 8; i += 1) {
      const size = 0.06 + random() * 0.07;
      parts.push({
        geometry: new THREE.IcosahedronGeometry(1, 2), lumpy: 0.15,
        matrix: place((random() - 0.5) * (w - 0.6), bed + size * 0.4, d / 2 - 0.12 - random() * 0.3, { sx: size * 1.3, sy: size * 0.7, sz: size }),
        color: ['#cfc8ba', '#ece7db', '#b9ae9a'][i % 3], shade: [0.85, 1.05],
      });
    }
    // Behind the water, a wall of its own colour, deeper below and paler above: the fish are seen against it.
    parts.push({ geometry: new THREE.BoxGeometry(w, h - bed, 0.05), matrix: place(0, bed + (h - bed) / 2, -d / 2), color: water, shade: [0.8, 1.14] });
    // Water weed, growing up from the sand at the back.
    for (let i = 0; i < 14; i += 1) {
      const x = -w / 2 + 0.25 + random() * (w - 0.5), tall = 0.45 + random() * 0.6;
      parts.push({
        geometry: new THREE.ConeGeometry(0.05, tall, 5),
        matrix: place(x, bed + tall / 2, -d / 2 + 0.12 + random() * 0.16, { rz: (random() - 0.5) * 0.3, sz: 0.4 }),
        color: i % 2 ? '#35a565' : '#55c27c', shade: [0.75, 1.12],
      });
    }
    // Bubbles, going up.
    for (let i = 0; i < 7; i += 1) {
      const size = 0.022 + random() * 0.022;
      parts.push({ geometry: new THREE.SphereGeometry(size, 10, 8), matrix: place(-w * 0.32 + (random() - 0.5) * 0.14 + (i % 2) * w * 0.6, bed + 0.3 + i * 0.16, -d / 2 + 0.2), color: '#f4fffd' });
    }
    // A bank at each end: the earth is seen where it is cut, with turf over it, and the grass slopes away to the ground.
    for (const side of [-1, 1]) {
      const from = w / 2, to = w / 2 + bank, end = to + slope;
      const cut = slab([[from, 0], [end, 0], [to, top], [from, top]].map(([x, y]) => [side * x, y]), d);
      parts.push({ geometry: cut, matrix: place(0, 0, -d / 2), color: earth, shade: [0.82, 1.06] });
      // Deeper down the earth is darker, and there are stones in it.
      const low = top * 0.36, at = (y) => end - ((end - to) * y) / top;
      parts.push({ geometry: slab([[from, 0], [end, 0], [at(low), low], [from, low]].map(([x, y]) => [side * x, y]), 0.012), matrix: place(0, 0, d / 2), color: '#a36c3c', shade: [0.9, 1.04] });
      for (let i = 0; i < 5; i += 1) {
        const y = 0.12 + random() * top * 0.7, size = 0.035 + random() * 0.04;
        const x = from + 0.12 + random() * Math.max(0.1, at(y) - from - 0.35);
        parts.push({ geometry: new THREE.IcosahedronGeometry(1, 1), lumpy: 0.2, matrix: place(side * x, y, d / 2, { sx: size * 1.3, sy: size, sz: 0.03 }), color: i % 2 ? '#cfa877' : '#c49a66' });
      }
      // The turf: flat on top, then down the slope.
      parts.push({ geometry: new THREE.BoxGeometry(bank + 0.06, turf, d + 0.06), matrix: place(side * (from + bank / 2 + 0.02), top + turf / 2 - 0.01, 0), color: grass, shade: [0.9, 1.08] });
      const lean = Math.atan2(top, slope), long = Math.hypot(top, slope);
      parts.push({
        geometry: new THREE.BoxGeometry(long + 0.1, turf, d + 0.06),
        matrix: place(side * (to + slope / 2) + side * Math.sin(lean) * turf * 0.45, top / 2 + Math.cos(lean) * turf * 0.45, 0, { rz: -side * lean }),
        color: grass, shade: [0.9, 1.08],
      });
      // Reeds standing on the bank.
      for (let i = 0; i < 5; i += 1) {
        const tall = 0.45 + random() * 0.4;
        parts.push({
          geometry: new THREE.ConeGeometry(0.03, tall, 5),
          matrix: place(side * (from + 0.1 + random() * (bank - 0.15)), top + turf + tall / 2 - 0.02, -d * 0.2 + random() * d * 0.55, { rz: (random() - 0.5) * 0.3 }),
          color: i % 2 ? '#4fae3a' : '#7ccf52', shade: [0.8, 1.1],
        });
      }
    }
    // The top of the water, a bright line where it is cut.
    parts.push({ geometry: new THREE.BoxGeometry(w, 0.024, 0.03), matrix: place(0, h, d / 2 + 0.005), color: '#effffc' });
    this.el.setObject3D('mesh', new THREE.Mesh(mergeParts(parts), flatMaterial()));

    // The water's own top: pale and half clear, seen from a little above or below.
    const lid = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d).rotateX(-HALF),
      new THREE.MeshBasicMaterial({ color: '#d9fffa', transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, fog: false }),
    );
    lid.position.set(0, h - 0.005, 0);
    lid.renderOrder = 5;
    lid.castShadow = false; lid.receiveShadow = false; lid.userData.castShadow = false;
    this.el.setObject3D('water', lid);
  },

  highlightAnchor() { return { radius: this.data.width * 0.6, thickness: 0.04 }; },

  remove() { clear(this.el, ['mesh', 'water']); },
});

/* -------------------------------------------------------------------- glow */

let halo = null;
/** A round patch of light, bright in the middle and gone at the rim. */
function haloMap() {
  if (halo) return halo;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext('2d');
  const fade = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, 'rgba(255,255,255,1)');
  fade.addColorStop(0.45, 'rgba(255,255,255,0.55)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 128, 128);
  halo = new THREE.CanvasTexture(canvas);
  return halo;
}

AFRAME.registerComponent('doorglow', {
  schema: {
    width: { type: 'number', default: 1 },
    height: { type: 'number', default: 1 },
    color: { type: 'color', default: '#ffc95e' },
    /** Seconds after it is shown before the light begins to come up, and how long it takes. */
    wait: { type: 'number', default: 0 },
    rise: { type: 'number', default: 1.2 },
    /** How bright it is when fully up, 0 to 1. */
    most: { type: 'number', default: 0.7 },
  },

  init() {
    const { width, height, color } = this.data;
    this.material = new THREE.MeshBasicMaterial({ map: haloMap(), color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), this.material);
    mesh.position.y = height / 2;
    mesh.renderOrder = 6;
    mesh.castShadow = false; mesh.receiveShadow = false;
    mesh.userData.castShadow = false;
    this.el.setObject3D('glow', mesh);
    this.age = 0;
    this.onShown = () => { this.age = 0; };
    this.el.addEventListener('shown', this.onShown);
  },

  tick(_, dt) {
    const { wait, rise, most } = this.data;
    this.age += dt / 1000;
    const up = Math.min(1, Math.max(0, (this.age - wait) / rise));
    // It breathes a little once it is up: a lamp, not a sticker.
    this.material.opacity = most * up * (0.9 + 0.1 * Math.sin(this.age * 2.2));
  },

  remove() {
    this.el.removeEventListener('shown', this.onShown);
    this.el.getObject3D('glow')?.geometry.dispose();
    this.material?.dispose();
    this.el.removeObject3D('glow');
  },
});
