/**
 * The birds' tree: one tree on a plain page, for the birds lesson.
 *
 *   birdtree    a warm brown trunk and its boughs, grown to order
 *   birdleaves  round soft bunches of leaves
 *   birdbank    a strip of earth with turf on it, cut open towards the child,
 *               and a small pond cut into it
 *   pondrings   rings on that pond, round whatever is swimming in it
 *
 * The lesson is names: "This is a crow." A child learns a name from one bird,
 * big and near, on a plain page, with nothing else to look at. So the place is
 * a single tree (app/stages/birdtree.json): its trunk at one side, a sturdy
 * bough that comes across in front of the child at the height of their eyes,
 * and a strip of ground with a little water for the birds that walk and swim.
 * Each bird comes to the end of that bough to be named, and afterwards has a
 * place of its own further back in the tree, so the tree fills with birds.
 *
 * Nothing here is a photograph. The bark is one brown, lighter on top of a
 * limb than under it; the leaves are a few greens; the earth is one earth.
 * Where every limb and bunch goes is written by tools/build/birds.js, so the
 * bough and the feet of the bird that stands on it agree.
 */

import { seeded } from './random.js';
import { stepSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const HALF = Math.PI / 2;

/* ---------------------------------------------------------------- the tree */

/**
 * One limb as a skin: rings of corners round a smooth line through its points
 * ("x y z thickness"). Not quite round: a bough has knuckles. Lighter above
 * and darker below, with a few long streaks, painted into its corners.
 */
function limb(points, seed, bark, shade) {
  const random = seeded(seed);
  const line = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'centripetal');
  const long = line.getLength();
  const thickest = Math.max(...points.map((p) => p[3]));
  const RINGS = Math.max(8, Math.round(long / 0.09)), ROUND = thickest > 0.1 ? 18 : 12;
  const frames = line.computeFrenetFrames(RINGS, false);
  const lumps = Array.from({ length: 4 }, () => ({ a: 1 + Math.floor(random() * 3), s: 1.2 + random() * 3, p: random() * 6.28, h: 0.015 + random() * 0.03 }));
  const streaks = Array.from({ length: 5 }, () => ({ a: 2 + Math.floor(random() * 5), s: 0.4 + random() * 1.2, p: random() * 6.28 }));
  const position = [], colour = [], index = [];
  const at = new THREE.Vector3(), out = new THREE.Vector3();
  const light = new THREE.Color(bark), dark = new THREE.Color(shade), paint = new THREE.Color();
  const thick = (u) => {
    const k = u * (points.length - 1), i = Math.min(points.length - 2, Math.floor(k));
    return points[i][3] + (points[i + 1][3] - points[i][3]) * (k - i);
  };
  for (let r = 0; r <= RINGS; r += 1) {
    const u = r / RINGS;
    line.getPoint(u, at);
    const R = thick(u);
    const N = frames.normals[r], B = frames.binormals[r];
    for (let k = 0; k <= ROUND; k += 1) {
      const a = (k / ROUND) * Math.PI * 2;
      let wide = 1;
      for (const l of lumps) wide += l.h * Math.sin(a * l.a + u * long * l.s + l.p);
      const c = Math.cos(a), s = Math.sin(a);
      out.set(N.x * c + B.x * s, N.y * c + B.y * s, N.z * c + B.z * s);
      position.push(at.x + out.x * R * wide, at.y + out.y * R * wide, at.z + out.z * R * wide);
      // The top of a limb is in the light and its underside in its own shade; long soft streaks run along it.
      let grain = 0;
      for (const g of streaks) grain += Math.sin(a * g.a + u * long * g.s + g.p);
      const up = 0.5 + 0.5 * out.y;
      paint.copy(dark).lerp(light, Math.min(1, Math.max(0, 0.18 + up * 0.82 + grain * 0.035)));
      colour.push(paint.r, paint.g, paint.b);
    }
  }
  const row = ROUND + 1;
  for (let r = 0; r < RINGS; r += 1) for (let k = 0; k < ROUND; k += 1) {
    const a = r * row + k, b = a + row;
    index.push(a, a + 1, b, b, a + 1, b + 1);
  }
  // Both ends closed.
  for (const [r, flip] of [[0, false], [RINGS, true]]) {
    const middle = position.length / 3;
    line.getPoint(r / RINGS, at);
    position.push(at.x, at.y, at.z);
    paint.copy(dark).lerp(light, 0.6);
    colour.push(paint.r, paint.g, paint.b);
    for (let k = 0; k < ROUND; k += 1) {
      const a = r * row + k;
      index.push(...(flip ? [middle, a, a + 1] : [middle, a + 1, a]));
    }
  }
  return { position, colour, index };
}

AFRAME.registerComponent('birdtree', {
  schema: {
    /** The limbs, each a line of "x y z thickness" in metres from the entity, points parted by commas and limbs by bars. */
    limbs: { type: 'string' },
    bark: { type: 'color', default: '#b47442' },
    shade: { type: 'color', default: '#7c4a29' },
    /** A hollow in the trunk, as "x y z wide tall turn": where its middle is on the bark, its size, and which way it faces (degrees). */
    hollow: { type: 'string', default: '' },
    seed: { type: 'int', default: 5 },
  },

  init() {
    const position = [], colour = [], index = [];
    this.data.limbs.split('|').forEach((text, n) => {
      const points = text.split(',').map((p) => p.trim().split(/\s+/).map(Number));
      const one = limb(points, this.data.seed + n * 7, this.data.bark, this.data.shade);
      const first = position.length / 3;
      position.push(...one.position); colour.push(...one.colour); index.push(...one.index.map((i) => i + first));
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    this.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 });
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geometry, this.material));
    // The hollow: a dark doorway in the bark with a paler lip round it, where an owl sits by day.
    const hole = this.data.hollow.trim().split(/\s+/).map(Number);
    if (hole.length === 6) {
      const [x, y, z, wide, tall, turn] = hole;
      const parts = [
        { geometry: new THREE.SphereGeometry(1, 24, 16), matrix: place(0, 0, -0.012, { sx: wide / 2 + 0.035, sy: tall / 2 + 0.035, sz: 0.05 }), color: this.data.shade, shade: [0.9, 1.1] },
        { geometry: new THREE.SphereGeometry(1, 24, 16), matrix: place(0, 0, 0, { sx: wide / 2, sy: tall / 2, sz: 0.058 }), color: '#3a2112', shade: [0.75, 1.0] },
      ];
      const door = new THREE.Mesh(mergeParts(parts), flatMaterial());
      door.position.set(x, y, z);
      door.rotation.y = (turn * Math.PI) / 180;
      door.userData.castShadow = false;
      group.add(door);
    }
    this.el.setObject3D('mesh', group);
  },

  remove() {
    this.el.getObject3D('mesh')?.traverse((part) => { if (part.isMesh) part.geometry.dispose(); });
    this.material?.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* -------------------------------------------------------------- the leaves */

AFRAME.registerComponent('birdleaves', {
  schema: {
    /** Each bunch as "x y z radius" in metres from the entity; bunches parted by commas. */
    clumps: { type: 'string' },
    /** Leaves in a bunch one metre across; a bigger bunch has more. */
    count: { type: 'int', default: 130 },
    /** How long a leaf is. */
    size: { type: 'number', default: 0.17 },
    colors: { type: 'string', default: '#66b93c,#7fcb4c,#559f33,#96d862,#72c244' },
    /** The green of the heart of a bunch, which the leaves stand out from. */
    heart: { type: 'color', default: '#4a9a31' },
    seed: { type: 'int', default: 7 },
  },

  init() {
    const { clumps, count, size, colors, heart, seed } = this.data;
    const random = seeded(seed);
    const bunches = clumps.split(',').map((one) => one.trim().split(/\s+/).map(Number)).filter((one) => one.length === 4);
    const greens = colors.split(',').map((c) => new THREE.Color(c.trim()));

    // The heart of each bunch: a lumpy green ball, so the bunch is a full round thing and no sky shows through it.
    const SPRIG = 0.22;
    const hearts = bunches.filter((one) => one[3] >= SPRIG).map(([x, y, z, r], i) => ({
      geometry: new THREE.IcosahedronGeometry(1, 2), lumpy: 0.26,
      matrix: place(x, y, z, { sx: r * 0.82, sy: r * 0.7, sz: r * 0.82, ry: i * 1.3 }), color: heart, shade: [0.74, 1.16],
    }));
    const core = new THREE.Mesh(mergeParts(hearts), flatMaterial());

    // A leaf: pointed at both ends, lying in its own flat, its stalk at the origin.
    const outline = new THREE.Shape();
    outline.moveTo(0, 0);
    outline.quadraticCurveTo(0.5, 0.42, 0, 1);
    outline.quadraticCurveTo(-0.5, 0.42, 0, 0);
    const leaf = new THREE.ShapeGeometry(outline, 6);
    leaf.scale(size, size, size);

    const each = bunches.map(([, , , r]) => (r < SPRIG ? 9 : Math.max(10, Math.round(count * (r / 0.5) ** 2))));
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
        const sprig = r < SPRIG;
        if (sprig) {
          // A sprig: its leaves all grow from the twig's end, fanned out and up, flat to the child.
          const fan = ((i + 0.5) / each[b] - 0.5) * 2.6;
          way.set(Math.sin(fan) * 0.9 + 0.25, Math.cos(fan) * 0.75 + 0.2, (random() - 0.5) * 0.5).normalize();
          p.set(x, y, z);
        } else {
          const far = r * (0.62 + 0.2 * random());
          p.set(x + way.x * far, y + way.y * far * 0.85, z + way.z * far);
          way.y -= 0.2; way.x += (random() - 0.5) * 0.7; way.z += (random() - 0.5) * 0.7; way.normalize();
        }
        q.setFromUnitVectors(up, way);
        spin.setFromAxisAngle(up, sprig ? (random() - 0.5) * 0.9 : random() * Math.PI * 2);
        q.multiply(spin);
        const k = sprig ? (r / 0.17) * (0.8 + random() * 0.35) : 0.75 + random() * 0.5;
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
    this.el.setObject3D('mesh', group);
  },

  remove() {
    const group = this.el.getObject3D('mesh');
    group?.traverse((part) => { if (part.isMesh) part.geometry.dispose(); });
    this.material?.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ---------------------------------------------------------------- the bank */

/** A flat piece cut to an outline of `points` ("x y" pairs), `thick` metres through, its back face on z = 0. */
function slab(points, thick) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
}

AFRAME.registerComponent('birdbank', {
  schema: {
    /** The strip of ground: from where to where across, in metres from the entity. */
    from: { type: 'number', default: -3 },
    to: { type: 'number', default: 2 },
    /** Its cut face, towards the child, and its back. */
    front: { type: 'number', default: -2 },
    back: { type: 'number', default: -3.3 },
    /** From the floor to the top of the turf, where a bird stands. */
    height: { type: 'number', default: 0.42 },
    /** The pond cut into it: from where to where across, and how far back from the cut face it goes. */
    pondFrom: { type: 'number', default: 0.5 },
    pondTo: { type: 'number', default: 1.8 },
    pondBack: { type: 'number', default: 0.9 },
    /** How far under the turf the top of the water is. */
    under: { type: 'number', default: 0.07 },
    /** At the pond's near side the turf goes down into the water as a slope of grass this wide (0: a cut bank). */
    beach: { type: 'number', default: 0 },
    /** Lily pads on the water, each "x z radius", parted by commas. */
    pads: { type: 'string', default: '' },
    water: { type: 'color', default: '#35a9dc' },
    sand: { type: 'color', default: '#f3e2ad' },
    grass: { type: 'color', default: '#63b548' },
    earth: { type: 'color', default: '#b5773f' },
    deep: { type: 'color', default: '#99622f' },
    seed: { type: 'int', default: 4 },
  },

  init() {
    const { from, to, front, back, height: h, pondFrom: p0, pondTo: p1, pondBack, under, beach, water, sand, grass, earth, deep, seed } = this.data;
    const random = seeded(seed);
    const parts = [];
    const turf = 0.085, soil = h - turf, shore = front - pondBack, level = h - under, bed = 0.09;
    /** A box from corner to corner. */
    const box = (x0, x1, y0, y1, z0, z1, color, shade) => parts.push({
      geometry: new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)),
      matrix: place((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), color, shade,
    });

    // The earth: on each side of the pond and behind it, and the sand under the water.
    const blocks = [[from, p0, front], [p1, to, front], [p0, p1, shore]];
    for (const [x0, x1, face] of blocks) {
      box(x0, x1, 0, soil, face, back, earth, [0.86, 1.05]);
      // The turf on top, a finger's width proud of the cut face.
      box(x0 - 0.02, x1 + 0.02, soil, h, face + (face === front ? 0.035 : 0), back - 0.03, grass, [0.9, 1.06]);
    }
    box(p0, p1, 0, bed, front, shore, sand, [0.92, 1.04]);
    // A bank of grass going down into the water, where a cut bank would be a wall with a hard shadow under it.
    if (beach > 0) parts.push({ geometry: slab([[0, bed], [beach, bed], [0, h - 0.004]], front - shore), matrix: place(p0, 0, shore), color: grass, shade: [0.8, 0.9] });
    // The cut face: deeper earth lower down, and a few round stones in it.
    for (const [x0, x1] of [[from, p0], [p1, to]]) {
      box(x0, x1, 0, soil * 0.42, front + 0.006, front, deep, [0.92, 1.04]);
      const stones = Math.max(1, Math.round((x1 - x0) * 0.9));
      for (let i = 0; i < stones; i += 1) {
        const size = 0.03 + random() * 0.035;
        parts.push({
          geometry: new THREE.IcosahedronGeometry(1, 1), lumpy: 0.2,
          matrix: place(x0 + 0.12 + random() * Math.max(0.05, x1 - x0 - 0.24), 0.07 + random() * (soil - 0.14), front + 0.004, { sx: size * 1.35, sy: size, sz: 0.022 }),
          color: i % 2 ? '#c99a66' : '#c2915c',
        });
      }
    }
    // The lip of the turf over the cut: a row of soft scallops, as grass hangs over an edge.
    for (const [x0, x1] of [[from, p0], [p1, to]]) {
      const n = Math.max(2, Math.round((x1 - x0) / 0.11));
      for (let i = 0; i < n; i += 1) {
        const r = 0.05 + random() * 0.022;
        parts.push({
          geometry: new THREE.SphereGeometry(1, 10, 8),
          matrix: place(x0 + ((i + 0.5) * (x1 - x0)) / n, soil + 0.012, front + 0.03, { sx: r * 1.25, sy: r, sz: 0.035 }),
          color: grass, shade: [0.72, 0.95],
        });
      }
    }
    // Each end slopes away to the floor, turf over earth.
    for (const [end, side] of [[from, -1], [to, 1]]) {
      const run = 0.6;
      parts.push({ geometry: slab([[0, 0], [side * run, 0], [0, soil]], front - back), matrix: place(end, 0, back), color: earth, shade: [0.86, 1.05] });
      const lean = Math.atan2(h, run), long = Math.hypot(h, run);
      parts.push({
        geometry: new THREE.BoxGeometry(long + 0.06, turf, front - back + 0.065),
        matrix: place(end + side * (run / 2) + side * Math.sin(lean) * turf * 0.2, h / 2 + Math.cos(lean) * turf * 0.2, (front + back) / 2 + 0.002, { rz: -side * lean }),
        color: grass, shade: [0.9, 1.06],
      });
    }

    // The water: one clear blue, paler on top, with a bright line where it is cut.
    box(p0, p1, bed, level, front, shore, water, [0.78, 1.1]);
    box(p0, p1, level - 0.012, level + 0.004, front + 0.012, front, '#f2fffd');
    // Lily pads, lying flat on it.
    this.data.pads.split(',').map((one) => one.trim().split(/\s+/).map(Number)).filter((one) => one.length === 3).forEach(([x, z, r], i) => {
      parts.push({ geometry: new THREE.CylinderGeometry(r, r, 0.012, 22, 1, false, 0.5 + i, Math.PI * 1.82), matrix: place(x, level + 0.008, z), color: i % 2 ? '#4fa646' : '#5db751', shade: [0.95, 1.05] });
    });
    // Reeds at its far corners: it is a pond, not a tank.
    for (const [x0, n] of [[p0 - 0.04, 4], [p1 + 0.04, 4]]) {
      for (let i = 0; i < n; i += 1) {
        const tall = 0.22 + random() * 0.26;
        parts.push({
          geometry: new THREE.ConeGeometry(0.02, tall, 5),
          matrix: place(x0 + (random() - 0.5) * 0.14, h + tall / 2 - 0.02, shore - 0.1 - random() * 0.2, { rz: (random() - 0.5) * 0.34 }),
          color: i % 2 ? '#4f9f38' : '#6fc04c', shade: [0.8, 1.1],
        });
      }
    }
    // Tufts along the back of the turf, where no bird stands.
    const tufts = Math.round((to - from) * 2.4);
    for (let i = 0; i < tufts; i += 1) {
      const x = from + 0.2 + random() * (to - from - 0.4), tall = 0.1 + random() * 0.12;
      if (x > p0 - 0.25 && x < p1 + 0.3) continue;
      for (let k = 0; k < 3; k += 1) {
        parts.push({
          geometry: new THREE.ConeGeometry(0.02, tall, 4),
          matrix: place(x + (k - 1) * 0.03, h + tall / 2 - 0.01, back + 0.1 + random() * 0.14, { rz: (k - 1) * 0.3 }),
          color: k === 1 ? '#74c552' : '#4f9f38', shade: [0.82, 1.08],
        });
      }
    }
    this.el.setObject3D('mesh', new THREE.Mesh(mergeParts(parts), flatMaterial()));
  },

  highlightAnchor() { return { radius: (this.data.to - this.data.from) * 0.5, thickness: 0.04 }; },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* --------------------------------------------------------------- the rings */

let ringMap = null;
/** One ring on the water: a soft pale line, clear inside and out. */
function ringPicture() {
  if (ringMap) return ringMap;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext('2d');
  const fade = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, 'rgba(255,255,255,0)');
  fade.addColorStop(0.7, 'rgba(255,255,255,0)');
  fade.addColorStop(0.86, 'rgba(255,255,255,1)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 128, 128);
  ringMap = new THREE.CanvasTexture(canvas);
  return ringMap;
}

/**
 * Rings on a small pond, round a swimmer. Each ring is born where the swimmer
 * is and grows as it fades, and is never drawn outside the water (`within`).
 * A plain sum of the lesson's seconds, so every headset draws the same rings
 * and the teacher's Pause holds them.
 */
AFRAME.registerComponent('pondrings', {
  schema: {
    /** The id of the swimmer. */
    of: { type: 'string' },
    /** The height of the water. */
    level: { type: 'number', default: 0.35 },
    /** The water, as "x0 x1 z0 z1": no ring shows past it. */
    within: { type: 'string', default: '0 1 -3 -2' },
    count: { type: 'int', default: 4 },
    /** Seconds a ring lives, and how wide it is when born and when it goes. */
    life: { type: 'number', default: 2.4 },
    small: { type: 'number', default: 0.3 },
    large: { type: 'number', default: 0.95 },
    color: { type: 'color', default: '#f4fffd' },
  },

  init() {
    const { count, color } = this.data;
    const [x0, x1, z0, z1] = this.data.within.split(/\s+/).map(Number);
    // Each ring is cut to the water's edge by four planes.
    this.planes = [
      new THREE.Plane(new THREE.Vector3(1, 0, 0), -Math.min(x0, x1)), new THREE.Plane(new THREE.Vector3(-1, 0, 0), Math.max(x0, x1)),
      new THREE.Plane(new THREE.Vector3(0, 0, 1), -Math.min(z0, z1)), new THREE.Plane(new THREE.Vector3(0, 0, -1), Math.max(z0, z1)),
    ];
    this.el.sceneEl.renderer.localClippingEnabled = true;
    this.group = new THREE.Group();
    this.rings = [];
    const flat = new THREE.PlaneGeometry(1, 1).rotateX(-HALF);
    for (let i = 0; i < count; i += 1) {
      const material = new THREE.MeshBasicMaterial({ map: ringPicture(), color, transparent: true, opacity: 0, depthWrite: false, fog: false, clippingPlanes: this.planes });
      const ring = new THREE.Mesh(flat, material);
      ring.renderOrder = 4;
      ring.castShadow = false; ring.receiveShadow = false; ring.userData.castShadow = false;
      ring.userData.born = -1;
      this.group.add(ring);
      this.rings.push(ring);
    }
    this.group.userData.castShadow = false;
    // Its own, and not the swimmer's: a ring stays where it was born while the swimmer goes on.
    this.el.setObject3D('rings', this.group);
    this.swimmer = null;
    this.at = new THREE.Vector3();
  },

  tick() {
    if (!this.el.object3D.visible) return;
    this.swimmer ??= document.getElementById(this.data.of);
    if (!this.swimmer) return;
    const { life, small, large, level, count } = this.data;
    const t = stepSeconds(), every = life / count;
    const at = this.el.object3D.worldToLocal(this.swimmer.object3D.getWorldPosition(this.at));
    this.rings.forEach((ring, i) => {
      // Ring i is born every `life` seconds, its turn coming `every` after the one before.
      const age = (((t - i * every) % life) + life) % life;
      const turn = Math.floor((t - i * every) / life);
      if (ring.userData.born !== turn) { ring.userData.born = turn; ring.position.set(at.x, level + 0.006 + i * 0.0006, at.z); }
      const k = age / life, wide = small + (large - small) * k;
      ring.scale.set(wide, 1, wide);
      ring.material.opacity = t < i * every ? 0 : 0.85 * (1 - k) ** 1.4;
    });
  },

  remove() {
    this.el.removeObject3D('rings');
    this.rings.forEach((ring) => ring.material.dispose());
    this.rings[0]?.geometry.dispose();
  },
});

/* ---------------------------------------------------------------- the eggs */

/**
 * Three eggs lying together in a nest: smooth, white and big enough to be
 * seen from a child's seat. One mesh.
 */
AFRAME.registerComponent('birdeggs', {
  schema: {
    /** How long an egg is, in metres. */
    size: { type: 'number', default: 0.12 },
    color: { type: 'color', default: '#fffaf0' },
    /** How much they show of their own white where no light reaches, down in the nest (0: none). */
    glow: { type: 'number', default: 0 },
  },

  init() {
    const { size, color } = this.data;
    const r = size / 2;
    const parts = [[-0.62, 0, 0.3, 0.5, 0.25], [0.62, 0.02, 0.2, -0.6, -0.3], [0.02, 0.08, -0.62, 1.4, 0.2]].map(([x, y, z, turn, tip]) => ({
      geometry: new THREE.SphereGeometry(1, 20, 14),
      matrix: place(x * size, r * 0.78 + y * size, z * size, { ry: turn, rz: HALF + tip, sx: r * 0.78, sy: r, sz: r * 0.78 }),
      color, shade: [0.9, 1.04],
    }));
    this.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, emissive: color, emissiveIntensity: this.data.glow });
    this.el.setObject3D('mesh', new THREE.Mesh(mergeParts(parts), this.material));
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.material?.dispose();
    this.el.removeObject3D('mesh');
  },
});
