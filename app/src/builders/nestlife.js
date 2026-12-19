/**
 * The nests on the rocky path that no model has, and what happens to them.
 *
 * Along the "birds and their nests" walk (tools/build/birdnests.js) the birds
 * are real models with their own parts to play; this draws what they build
 * and live in, and makes it change while the voice speaks:
 *   hello    the stone post at the start, the nest on it waiting;
 *   sparrow  a hole high in the mud wall, straw poking out of it;
 *   weaver   the thorny branch over the pond and the weavers' long woven
 *            nests hanging from it, swaying a little;
 *   woodpecker  a dead tree; as the woodpecker knocks, its hole grows and
 *            chips of wood fall from it;
 *   tailorbird  a bush with two big leaves sewn into a cup, the stitches
 *            going in one by one as the bird sews;
 *   pigeon   an old wall with a stone ledge, where the pigeons' nest is;
 *   eagle    an eaglet, white and fluffy, in the great nest on the cliff;
 *   chicks   three chicks in the nest on the boulder, who stretch up with
 *            their beaks wide open when their mother lands with food.
 *
 * What a step shows starts when the child has got there (the land has
 * stopped sliding), as the voice waits for that too (lesson-sync.js). Nothing
 * here remembers anything from frame to frame: every frame asks "second 3 at
 * the woodpecker: how big is the hole?", so a paused lesson holds still and
 * thirty headsets agree.
 *
 * Where everything stands is nest-plan.js; `acts` is the steps, in order.
 */

import { ACTS, BEATS, BOULDER, CLIFF, LEDGE, POST, SPARROW_WALL, TAILOR, TRUNK, WEAVER, alongBranch, holeAt } from './nest-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';
import { seeded } from './random.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.3) => clamp01(Math.min((t - from) / soft, (to - t) / soft));

/** A thing made of plain colours, as one mesh. */
function thing(parts, { shadow = true, visible = true } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  mesh.visible = visible;
  return mesh;
}

/* ------------------------------------------------------------ the things -- */

/** The stone post at the start, a nest's height off the ground: rough, grey, with a flat top. */
function post() {
  const { x, z, high, wide } = POST;
  return thing([
    { geometry: new THREE.BoxGeometry(wide, high, wide), matrix: place(x, high / 2, z, { ry: 0.3 }), color: '#8a8175', shade: [0.62, 1.05], lumpy: 0.05 },
    { geometry: new THREE.BoxGeometry(wide + 0.08, 0.08, wide + 0.08), matrix: place(x, high - 0.04, z, { ry: 0.3 }), color: '#958c80', shade: [0.85, 1.05] },
  ]);
}

/** A dark hole high in the mud wall's face, and straw and feathers poking out of it: a sparrow's nest. */
function sparrowHole() {
  const { face, hole } = SPARROW_WALL;
  const random = seeded(5);
  const parts = [
    // The hole: a dark round mouth, its rim a little broken.
    { geometry: new THREE.CircleGeometry(0.19, 18), matrix: place(hole.x, hole.y, face + 0.005), color: '#1d140d' },
    { geometry: new THREE.TorusGeometry(0.2, 0.035, 5, 18), matrix: place(hole.x, hole.y, face), color: '#8f6f4e', lumpy: 0.3 },
  ];
  for (let i = 0; i < 16; i += 1) {
    const turn = random() * Math.PI * 2, r = 0.08 + random() * 0.1;
    const sx = hole.x + Math.cos(turn) * r, sy = hole.y - 0.06 + Math.sin(turn) * r * 0.6;
    const out = 0.1 + random() * 0.22;
    parts.push(rod([sx, sy, face - 0.04], [sx + (random() - 0.5) * 0.2, sy - 0.04 - random() * 0.16, face + out], 0.006, random() < 0.6 ? '#d9b866' : '#b89650', 3));
  }
  return thing(parts, { shadow: false });
}

/**
 * The weavers' branch, thorny and bare at the tip where they like it, and
 * their nests: a ball of woven grass with a long tube under it for a door,
 * hanging from the branch by a twisted neck. Each nest is its own mesh so it
 * can sway.
 */
function weaverBranch() {
  const parts = [];
  const random = seeded(23);
  const N = 8;
  for (let i = 0; i < N; i += 1) {
    const a = alongBranch(i / N), b = alongBranch((i + 1) / N);
    parts.push({ ...rod(a, b, 0.07 * (1 - i / N) + 0.018, '#5b4634', 6), shade: [0.75, 1.05] });
  }
  // Little side twigs with thorns.
  for (let i = 0; i < 9; i += 1) {
    const k = 0.2 + random() * 0.78;
    const [x, y, z] = alongBranch(k);
    const end = [x + (random() - 0.5) * 0.5, y + 0.15 + random() * 0.35, z + (random() - 0.5) * 0.6];
    parts.push(rod([x, y, z], end, 0.012, '#5e4936', 4));
  }
  return thing(parts);
}

/** One weaver's nest, hanging from its top (0 0 0): neck, round chamber, and the long entrance tube. */
function weaverNest(drop) {
  const random = seeded(Math.round(drop * 100));
  const parts = [];
  const straw = ['#a8925a', '#b39c63', '#9a8450', '#bfa86e'];
  // The neck: twisted strands from the branch down to the chamber.
  for (let i = 0; i < 5; i += 1) parts.push(rod([(random() - 0.5) * 0.05, 0.02, (random() - 0.5) * 0.05], [(random() - 0.5) * 0.06, -drop, (random() - 0.5) * 0.06], 0.012, straw[i % 4], 4));
  // The chamber: a ball a little taller than wide, lumpy with grass.
  parts.push({ geometry: new THREE.SphereGeometry(0.2, 12, 9), matrix: place(0, -drop - 0.16, 0, { sy: 1.15 }), color: '#a48d55', shade: [0.62, 1.05], lumpy: 0.18 });
  // The entrance tube, going down from one side of the chamber.
  parts.push({ geometry: new THREE.CylinderGeometry(0.085, 0.07, 0.42, 9, 1, true), matrix: place(0.06, -drop - 0.5, 0.02, { rz: 0.12 }), color: '#9c8550', shade: [0.6, 1.0], lumpy: 0.2 });
  // Loose blades of grass sticking out all over.
  for (let i = 0; i < 18; i += 1) {
    const turn = random() * Math.PI * 2, y = -drop - 0.05 - random() * 0.3;
    const x = Math.cos(turn) * 0.19, z = Math.sin(turn) * 0.19;
    parts.push(rod([x, y, z], [x * 1.5 + (random() - 0.5) * 0.08, y - 0.06 + (random() - 0.5) * 0.1, z * 1.5], 0.004, straw[i % 4], 3));
  }
  return thing(parts);
}

/** A dead tree, bare and grey-brown, a broken top and two stubs of branches, its bark in long cracked ridges. */
function deadTree() {
  const { x, z, radius, tall } = TRUNK;
  const random = seeded(13);
  const parts = [
    { geometry: new THREE.CylinderGeometry(radius * 0.7, radius * 1.15, tall, 16, 14), matrix: place(x, tall / 2, z), color: '#6e6152', shade: [0.55, 1.0], lumpy: 0.07 },
    // The broken top, jagged.
    { geometry: new THREE.ConeGeometry(radius * 0.72, 0.55, 7, 2), matrix: place(x, tall + 0.22, z, { rz: 0.18 }), color: '#625647', lumpy: 0.5 },
  ];
  // Ridges of bark up the trunk, and dark cracks between them.
  for (let i = 0; i < 9; i += 1) {
    const turn = (i / 9) * Math.PI * 2 + random() * 0.5;
    const y0 = random() * 1.2, y1 = tall - 0.4 - random() * 1.6;
    const r0 = radius * (1.15 - 0.45 * (y0 / tall)) + 0.004, r1 = radius * (1.15 - 0.45 * (y1 / tall)) + 0.004;
    parts.push(rod([x + Math.sin(turn) * r0, y0, z + Math.cos(turn) * r0], [x + Math.sin(turn + 0.1) * r1, y1, z + Math.cos(turn + 0.1) * r1], 0.006 + random() * 0.006, i % 2 ? '#5a4e41' : '#75685a', 4));
  }
  // Two old branches, broken off short, and a knot.
  parts.push({ ...rod([x, 3.5, z], [x + 0.95, 4.35, z - 0.25], 0.075, '#66594a', 7), lumpy: 0.1 });
  parts.push({ ...rod([x, 1.35, z], [x + 0.6, 1.85, z + 0.28], 0.065, '#66594a', 7), lumpy: 0.1 });
  parts.push({ geometry: new THREE.SphereGeometry(0.07, 8, 6), matrix: place(x - radius * 0.9, 3.0, z + 0.05), color: '#584c3e', lumpy: 0.3 });
  // Roots spread at its foot.
  for (let i = 0; i < 6; i += 1) {
    const turn = (i / 6) * Math.PI * 2 + 0.4;
    parts.push({ ...rod([x, 0.3, z], [x + Math.cos(turn) * 0.75, -0.04, z + Math.sin(turn) * 0.75], 0.08, '#62564a', 6), lumpy: 0.15 });
  }
  return thing(parts);
}

/** The hole the woodpecker is making: a dark round mouth on the trunk's skin, its edge the pale new wood. Made full size; its scale is how far along it is. */
function woodHole() {
  const { at, out } = holeAt();
  const group = new THREE.Group();
  group.position.set(at[0] + out[0] * 0.03, at[1], at[2] + out[1] * 0.03);
  group.rotation.y = Math.atan2(out[0], out[1]);
  const mesh = thing([
    { geometry: new THREE.CircleGeometry(0.1, 16), matrix: place(0, 0, 0.004), color: '#140d08' },
    { geometry: new THREE.RingGeometry(0.1, 0.14, 16), matrix: place(0, 0, 0.002), color: '#d8c08c' },
  ], { shadow: false });
  group.add(mesh);
  return group;
}

/** A bush with broad leaves, and the tailorbird's nest: two big leaves drawn together into a cup and sewn up the front. */
function tailorBush() {
  const { x, z, nest } = TAILOR;
  const random = seeded(31);
  const parts = [];
  // Woody stems, bending out as they go up.
  for (let i = 0; i < 7; i += 1) {
    const turn = (i / 7) * Math.PI * 2;
    let px = x, py = 0, pz = z;
    for (let k = 1; k <= 3; k += 1) {
      const out = 0.12 * k + random() * 0.05;
      const nx = x + Math.cos(turn) * out, ny = (k / 3) * (1.5 + random() * 0.4), nz = z + Math.sin(turn) * out;
      parts.push(rod([px, py, pz], [nx, ny, nz], 0.022 - k * 0.004, '#5e4a33', 5));
      px = nx; py = ny; pz = nz;
    }
  }
  // Broad, glossy leaves all round, hanging this way and that.
  const leaf = (lx, ly, lz, ry, rx, size, color) => parts.push({ geometry: new THREE.SphereGeometry(0.5, 12, 4), matrix: place(lx, ly, lz, { ry, rx, sx: size * 0.46, sy: 0.02, sz: size }), color, shade: [0.72, 1.08] });
  const greens = ['#2f6b22', '#3a7a2a', '#28601e', '#447f2e'];
  for (let i = 0; i < 90; i += 1) {
    const turn = random() * Math.PI * 2, r = 0.15 + random() * 0.5, y = 0.35 + random() * 1.55;
    const lx = x + Math.cos(turn) * r * (0.6 + y * 0.25), lz = z + Math.sin(turn) * r * (0.6 + y * 0.25) - 0.1;
    // Leave the front of the nest clear, so the child can see the stitches.
    if (Math.hypot(lx - nest[0], y - nest[1], lz - (nest[2] + 0.25)) < 0.38) continue;
    leaf(lx, y, lz, turn + (random() - 0.5), 0.4 + random() * 0.6, 0.24 + random() * 0.14, greens[i % 4]);
  }
  // The nest: two big leaves rolled round into a deep cup, open at the top, its foot in a point.
  const [nx, ny, nz] = nest;
  parts.push({ geometry: new THREE.CylinderGeometry(0.21, 0.05, 0.56, 14, 2, true), matrix: place(nx, ny, nz), color: '#5f9c3c', shade: [0.7, 1.1] });
  parts.push({ geometry: new THREE.ConeGeometry(0.05, 0.12, 8), matrix: place(nx, ny - 0.33, nz, { rx: Math.PI }), color: '#5a9638' });
  parts.push({ geometry: new THREE.CylinderGeometry(0.19, 0.19, 0.04, 14), matrix: place(nx, ny + 0.2, nz), color: '#b5a07a' }); // the soft lining showing at the top
  // The midrib of each leaf, down the side of the cup.
  parts.push(rod([nx - 0.2, ny + 0.27, nz + 0.03], [nx - 0.05, ny - 0.27, nz + 0.01], 0.006, '#9bc46e', 4));
  parts.push(rod([nx + 0.2, ny + 0.27, nz + 0.03], [nx + 0.05, ny - 0.27, nz + 0.01], 0.006, '#9bc46e', 4));
  // The two leaves' tips, standing up above the cup either side.
  parts.push({ geometry: new THREE.SphereGeometry(0.5, 10, 5), matrix: place(nx - 0.16, ny + 0.45, nz, { rz: 0.35, sx: 0.17, sy: 0.5, sz: 0.025 }), color: '#5f9c3c' });
  parts.push({ geometry: new THREE.SphereGeometry(0.5, 10, 5), matrix: place(nx + 0.16, ny + 0.43, nz, { rz: -0.35, sx: 0.17, sy: 0.48, sz: 0.025 }), color: '#5f9c3c' });
  return thing(parts);
}

/** The stitches up the front of the tailorbird's cup: one small white knot each, shown one by one. */
function stitches() {
  const [nx, ny, nz] = TAILOR.nest;
  return Array.from({ length: 7 }, (_, i) => {
    const k = i / 6;
    const r = 0.05 + (0.21 - 0.05) * (0.12 + k * 0.88);
    const mesh = thing([
      { geometry: new THREE.SphereGeometry(0.022, 6, 4), matrix: place(0, 0, 0), color: '#f4f1e8' },
      { geometry: new THREE.CylinderGeometry(0.007, 0.007, 0.08, 4), matrix: place(0, 0, 0, { rz: Math.PI / 2 }), color: '#ece6d6' },
    ], { shadow: false, visible: false });
    mesh.position.set(nx, ny - 0.22 + k * 0.44, nz + r + 0.01);
    return mesh;
  });
}

/** The old wall with the stone ledge the pigeons nest on. */
function ledgeWall() {
  const { x, z, high, out, wide } = LEDGE;
  const random = seeded(41);
  const parts = [
    { geometry: new THREE.BoxGeometry(wide + 1.2, 3.6, 0.6), matrix: place(x, 1.8, z - 0.3), color: '#b49c7c', shade: [0.74, 1.04], lumpy: 0.01 },
    // The ledge, of stone slabs, standing out from the wall.
    { geometry: new THREE.BoxGeometry(wide, 0.12, out + 0.05), matrix: place(x, high - 0.06, z + out / 2), color: '#9a8f80', shade: [0.8, 1.05] },
    // An arch of a window under it, filled in long ago.
    { geometry: new THREE.BoxGeometry(0.9, 1.2, 0.04), matrix: place(x - 0.4, 0.85, z + 0.01), color: '#8e7a60' },
    { geometry: new THREE.CylinderGeometry(0.45, 0.45, 0.04, 14, 1, false, 0, Math.PI), matrix: place(x - 0.4, 1.45, z + 0.01, { rx: Math.PI / 2, rz: Math.PI / 2 }), color: '#8e7a60' },
    // A coping along the top.
    { geometry: new THREE.BoxGeometry(wide + 1.4, 0.14, 0.72), matrix: place(x, 3.67, z - 0.3), color: '#a08a6c' },
  ];
  // Patches where the plaster has fallen, showing the bricks.
  for (let i = 0; i < 6; i += 1) parts.push({ geometry: new THREE.BoxGeometry(0.3 + random() * 0.4, 0.15 + random() * 0.2, 0.02), matrix: place(x - 1.6 + random() * 3.4, 0.3 + random() * 3, z + 0.005), color: '#9b5a3c' });
  // Pigeon droppings on the ledge's edge: they nest here every year.
  for (let i = 0; i < 8; i += 1) parts.push({ geometry: new THREE.SphereGeometry(0.02, 5, 3), matrix: place(x - 1.1 + random() * 2.2, high + 0.005, z + out - 0.03, { sy: 0.4 }), color: '#ece8de' });
  return thing(parts);
}

/** A chick, sitting in the nest facing `yaw`: a fluffy body, a head on a neck that can stretch up, a beak that opens wide and yellow. */
function chick(color, size) {
  const group = new THREE.Group();
  const body = thing([{ geometry: new THREE.SphereGeometry(0.06, 10, 7), matrix: place(0, 0.05, 0, { sy: 0.9 }), color, shade: [0.75, 1.05], lumpy: 0.15 }]);
  const head = new THREE.Group();
  head.add(thing([{ geometry: new THREE.SphereGeometry(0.038, 10, 7), matrix: place(0, 0, 0), color, lumpy: 0.12 }, { geometry: new THREE.SphereGeometry(0.007, 5, 4), matrix: place(0.024, 0.012, 0.025), color: '#111111' }, { geometry: new THREE.SphereGeometry(0.007, 5, 4), matrix: place(-0.024, 0.012, 0.025), color: '#111111' }]));
  const upper = new THREE.Group(), lower = new THREE.Group();
  upper.add(thing([{ geometry: new THREE.ConeGeometry(0.022, 0.05, 6), matrix: place(0, 0, 0.025, { rx: Math.PI / 2, sy: 1, sx: 1.3 }), color: '#f2c21b' }]));
  lower.add(thing([{ geometry: new THREE.ConeGeometry(0.02, 0.045, 6), matrix: place(0, 0, 0.022, { rx: Math.PI / 2, sx: 1.3 }), color: '#f5d23a' }, { geometry: new THREE.CircleGeometry(0.018, 8), matrix: place(0, 0.004, 0.012, { rx: -Math.PI / 2 }), color: '#d7392b' }]));
  upper.position.set(0, 0.004, 0.026);
  lower.position.set(0, -0.006, 0.026);
  head.add(upper, lower);
  head.position.set(0, 0.11, 0.015);
  group.add(body, head);
  group.scale.setScalar(size);
  group.userData = { head, upper, lower };
  return group;
}

/** A chick's pose at `open` (0 sitting still, 1 stretched up with its beak wide), and a little wobble of its own. */
function gape(one, open, t, phase) {
  const { head, upper, lower } = one.userData;
  const wobble = open * Math.sin(t * 9 + phase) * 0.15;
  head.position.y = 0.11 + open * 0.06;
  head.rotation.x = -open * 0.75 + wobble;
  head.rotation.z = open * Math.sin(t * 5 + phase) * 0.15;
  upper.rotation.x = -open * 0.55;
  lower.rotation.x = open * 0.45;
}

/** A small chip of pale wood, falling from the hole. */
function chipMesh() {
  return thing([{ geometry: new THREE.BoxGeometry(0.03, 0.008, 0.018), matrix: place(0, 0, 0), color: '#e0c896' }], { shadow: false, visible: false });
}

/* ------------------------------------------------------------ the land -- */

AFRAME.registerComponent('nestlife', {
  schema: {
    /** What happens on each step, in step order (the methods of that name below). */
    acts: { type: 'string', default: ACTS.join(' ') },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter((act) => typeof this[act] === 'function');
    this.step = -1;
    this.arrived = null;

    const root = new THREE.Group();
    this.root = root;
    root.add(post(), sparrowHole(), weaverBranch(), deadTree(), tailorBush());

    this.weavers = WEAVER.nests.map(({ along, drop }) => {
      const nest = weaverNest(drop);
      const holder = new THREE.Group();
      holder.position.set(...alongBranch(along));
      holder.add(nest);
      root.add(holder);
      return holder;
    });

    this.hole = woodHole();
    root.add(this.hole);
    this.chips = Array.from({ length: 10 }, () => { const c = chipMesh(); root.add(c); return c; });

    this.stitches = stitches();
    root.add(...this.stitches);

    // Three chicks in the nest on the boulder, a little apart, facing out to the child's side.
    const [bx, by, bz] = BOULDER.nest;
    this.young = [[-0.11, 0.02, 0.25], [0.02, -0.04, -0.05], [0.13, 0.03, -0.35]].map(([dx, dz, yaw], i) => {
      const one = chick(i === 1 ? '#8f8478' : '#a39888', 2.0);
      one.position.set(bx + dx * 1.3, by + 0.1, bz + dz * 1.3);
      one.rotation.y = yaw;
      root.add(one);
      return one;
    });
    // The eaglet in the great nest: white down, big.
    const [ex, ey, ez] = CLIFF.nest;
    this.eaglet = chick('#efeae0', 4.2);
    this.eaglet.position.set(ex + 0.25, ey + 0.02, ez + 0.15);
    this.eaglet.rotation.y = 0.3;
    root.add(this.eaglet);

    this.el.setObject3D('life', root);
  },

  remove() { this.el.removeObject3D('life'); },

  /* ---------------------------------------------------- the steps -- */

  hello(t) { this.still(t); },
  nest(t) { this.still(t); },
  sparrow(t) { this.still(t); },
  crow(t) { this.still(t); },
  weaver(t) { this.still(t); },

  /** It knocks in bursts; with every knock the hole gets bigger and a chip may fly. */
  woodpecker(t) {
    this.still(t);
    let knocked = 0, total = 0;
    for (const [from, to] of BEATS.peck) {
      total += to - from;
      knocked += clamp01((t - from) / (to - from)) * (to - from);
    }
    this.hole.scale.setScalar(0.25 + 0.75 * (knocked / total));
    // Chips: each burst lets a few fall, from the hole to the ground, spinning.
    const { at, out } = holeAt();
    let n = 0;
    for (const [from, to] of BEATS.peck) {
      for (let k = 0; k < 3; k += 1) {
        const chip = this.chips[n++];
        if (!chip) break;
        const go = from + ((to - from) * (k + 0.5)) / 3;
        const s = t - go, fall = Math.sqrt((2 * at[1]) / 9.8);
        if (s < 0 || s > fall + 0.6) continue;
        const u = Math.min(s, fall);
        chip.visible = true;
        const side = (k - 1) * 0.25;
        chip.position.set(at[0] + out[0] * (0.05 + u * 0.35) + side * out[1] * u, Math.max(0.01, at[1] - 0.5 * 9.8 * u * u), at[2] + out[1] * (0.05 + u * 0.35) - side * out[0] * u);
        chip.rotation.set(u * 14, u * 9, u * 5);
      }
    }
  },

  /** She sews: each stitch shows when her beak has pushed it through. */
  tailorbird(t) {
    this.still(t, { hole: 1 });
    const [from, to] = BEATS.stitch;
    const shown = Math.floor(clamp01((t - from) / (to - from)) * this.stitches.length + 0.001);
    this.stitches.forEach((s, i) => { s.visible = i < shown; });
  },

  pigeon(t) { this.still(t, { hole: 1, sewn: true }); },

  /** The eaglet stretches up as its mother lands. */
  eagle(t) {
    this.still(t, { hole: 1, sewn: true });
    const open = during(t, BEATS.eagle.lands - 0.4, BEATS.eagle.lands + 3.5, 0.5);
    gape(this.eaglet, open, t, 0.6);
  },

  /** The mother lands, and all three chicks stretch up, beaks wide, cheeping. */
  chicks(t) {
    this.still(t, { hole: 1, sewn: true });
    const { lands, till } = BEATS.feed;
    this.young.forEach((one, i) => gape(one, during(t, lands - 0.6 + i * 0.15, till, 0.4), t, i * 2.1));
  },

  bye(t) {
    this.still(t, { hole: 1, sewn: true });
    // Now and then one chick or another stretches up and cheeps.
    this.young.forEach((one, i) => gape(one, 0.6 * smooth(Math.sin(t * 1.3 + i * 2.2) * 2 - 1), t, i * 2.1));
  },

  /** Everything at rest: the nests swaying a little in the air, the hole as far as it has got, the stitches done or not, the chicks still. */
  still(t, { hole = 0.25, sewn = false } = {}) {
    this.weavers.forEach((holder, i) => {
      holder.rotation.z = Math.sin(t * 1.1 + i * 1.7) * 0.05;
      holder.rotation.x = Math.sin(t * 0.8 + i * 2.3) * 0.035;
    });
    this.hole.scale.setScalar(hole);
    for (const chip of this.chips) chip.visible = false;
    this.stitches.forEach((s) => { s.visible = sewn; });
    for (const one of this.young) gape(one, 0, t, 0);
    gape(this.eaglet, 0, t, 0);
  },

  /* --------------------------------------------------------- frames -- */

  tick() {
    const into = stepSeconds();
    const index = Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1));
    const act = this.acts[index] ?? 'hello';
    if (index !== this.step || into < (this.since ?? 0)) { this.step = index; this.arrived = null; }
    this.since = into;
    // The step's own time starts when the child has got there (the land has stopped sliding).
    const travel = this.el.sceneEl.querySelector('[travel]')?.components?.travel;
    const walking = Boolean(travel?.way) || Boolean(travel?.dark);
    if (!walking && this.arrived === null) this.arrived = into;
    if (this.arrived === null) {
      // On the way there: as the step before left it.
      const before = ACTS.indexOf(act) > ACTS.indexOf('woodpecker') ? { hole: 1, sewn: ACTS.indexOf(act) > ACTS.indexOf('tailorbird') } : {};
      this.still(into, before);
      return;
    }
    this[act](into - this.arrived);
  },
});

