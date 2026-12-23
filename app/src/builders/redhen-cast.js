/**
 * The players of The Little Red Hen: a hen, a duck, a cat and a dog, four soft
 * toys made by hand from simple shapes in one style (tools/build/storyhen.js).
 *
 * Their necks, legs, wings and tails are bent tubes (`Hose`) drawn afresh
 * every frame, so a wing or a paw is always where the part says and no joint
 * ever shows. A wing works like a hand: it holds, points, waves and kneads.
 *
 * Each player has `set(s)`: every joint and the whole face from one state `s`.
 * Nothing here remembers anything from frame to frame; what they do and when
 * is redhen-plan.js, and redhenplay.js puts the two together.
 *
 * (The tube and the eye were first made for The Lion and the Mouse; this is
 * the lesson's own copy, so that neither story can change the other.)
 *
 * Registers nothing; redhenplay.js imports it.
 */

import { mergeParts, place } from './terrain.js';

export const DEG = Math.PI / 180;
export const HALF = Math.PI / 2;
export const TURN = Math.PI * 2;
export const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
export const lerp = (a, b, k) => a + (b - a) * k;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const ball = (r = 1, across = 20, down = 14) => new THREE.SphereGeometry(r, across, down);
export const mix = (a, b, t) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;
/** One part of a merged mesh: an egg of three half-widths at a place, turned if asked. */
export const egg = (color, [x, y, z], [sx, sy, sz], turn = {}, fine = 1) => ({ geometry: ball(1, Math.max(5, Math.round(14.5 * fine)), Math.max(4, Math.round(9.5 * fine))), matrix: place(x, y, z, { sx, sy, sz, ...turn }), color });

const INK = '#3a2216';
const stuffs = new Map();
/** One soft material for each colour, kept for as long as the page is open. */
export function soft(color, roughness = 0.86) {
  const key = `${color} ${roughness}`;
  if (!stuffs.has(key)) stuffs.set(key, new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 }));
  return stuffs.get(key);
}
let painted = null;
/** What the parts merged with their own colours are made of. */
export const paint = () => (painted ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, metalness: 0 }));
let bright = null;
/** The same for wheat, grain and bread: their gold is not washed out by the picture's own toning. */
export const vivid = () => (bright ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, toneMapped: false }));
let glossy = null;
const gloss = () => (glossy ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0 }));

export const mesh = (geometry, material, parent) => { const m = new THREE.Mesh(geometry, material); parent?.add(m); return m; };
export const quiet = (m) => { m.castShadow = false; m.receiveShadow = false; m.userData.castShadow = false; m.userData.receiveShadow = false; return m; };
export const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent?.add(g); return g; };
/** A curved line of ink: a smile (`way` 1) or an arch (-1), `wide` from the middle to an end. */
const curve = (wide, thick, way) => {
  const g = new THREE.TorusGeometry(wide, thick, 5, 11, Math.PI * 0.84);
  g.rotateZ(Math.PI * 0.08);
  if (way > 0) g.rotateZ(Math.PI);
  return g;
};

/* ------------------------------------------------------------- the hose -- */

/** A soft bent tube with round ends, from `a` to `c` by way of `b`: a leg, a wing, a neck, a tail. */
export class Hose {
  constructor(material, { r0, r1, rMid = null, rings = 7, sides = 12, caps = 4 }) {
    Object.assign(this, { r0, r1, rMid, sides });
    this.rings = [];
    for (let i = 0; i < caps; i += 1) { const a = (i / caps) * HALF; this.rings.push([0, -Math.cos(a), Math.sin(a)]); }
    for (let i = 0; i <= rings; i += 1) this.rings.push([i / rings, 0, 1]);
    for (let i = caps - 1; i >= 0; i -= 1) { const a = (i / caps) * HALF; this.rings.push([1, Math.cos(a), Math.sin(a)]); }
    const n = this.rings.length;
    const geometry = new THREE.BufferGeometry();
    this.position = new Float32Array(n * (sides + 1) * 3);
    this.normal = new Float32Array(n * (sides + 1) * 3);
    const index = [];
    for (let i = 0; i + 1 < n; i += 1) {
      for (let j = 0; j < sides; j += 1) {
        const a = i * (sides + 1) + j, b = a + 1, c = a + sides + 1, d = c + 1;
        index.push(a, b, c, b, d, c);
      }
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(this.position, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(this.normal, 3));
    geometry.setIndex(index);
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.p = V(); this.d = V(); this.u = V(); this.w = V();
  }

  set(a, b, c, k = 1) {
    const { p, d, u, w, sides } = this;
    let at = 0;
    for (const [s, past, wide] of this.rings) {
      const q = 1 - s;
      p.set(0, 0, 0).addScaledVector(a, q * q).addScaledVector(b, 2 * q * s).addScaledVector(c, s * s);
      d.set(0, 0, 0).addScaledVector(a, -q).addScaledVector(b, q - s).addScaledVector(c, s);
      if (d.lengthSq() < 1e-9) d.subVectors(c, a);
      if (d.lengthSq() < 1e-9) d.set(0, 1, 0);
      d.normalize();
      u.set(Math.abs(d.x) < 0.8 ? 1 : 0, 0, Math.abs(d.x) < 0.8 ? 0 : 1);
      w.crossVectors(d, u).normalize();
      u.crossVectors(w, d);
      let r = lerp(this.r0, this.r1, s);
      if (this.rMid !== null) r += (this.rMid - (this.r0 + this.r1) / 2) * 4 * s * q;
      r *= k;
      p.addScaledVector(d, past * r);
      const flat = Math.sqrt(Math.max(0, 1 - past * past));
      for (let j = 0; j <= sides; j += 1) {
        const turn = (j / sides) * TURN, cos = Math.cos(turn), sin = Math.sin(turn);
        const nx = u.x * cos + w.x * sin, ny = u.y * cos + w.y * sin, nz = u.z * cos + w.z * sin;
        this.position[at] = p.x + nx * r * wide; this.position[at + 1] = p.y + ny * r * wide; this.position[at + 2] = p.z + nz * r * wide;
        this.normal[at] = nx * flat + d.x * past; this.normal[at + 1] = ny * flat + d.y * past; this.normal[at + 2] = nz * flat + d.z * past;
        at += 3;
      }
    }
    // Alone, its own mesh is written afresh; in a troupe, the mesh they all share is.
    const { position, normal } = (this.shared ?? this.mesh.geometry).attributes;
    position.needsUpdate = true; normal.needsUpdate = true;
  }
}

/* ----------------------------------------------------------- the troupe -- */

/** So small that nobody would see its shadow: eyes, brows, whiskers. */
export function tiny(o) {
  o.geometry.computeBoundingSphere();
  let r = o.geometry.boundingSphere.radius;
  for (let p = o; p; p = p.parent) r *= Math.max(p.scale.x, p.scale.y, p.scale.z);
  return r < 0.13;
}

/**
 * All the players in ONE mesh with one stuff, so that they cost one draw (and
 * one more for their shadow) and not one for every eye and paw. Each player is
 * built of parts first; here every part becomes a joint that carries its own
 * piece of the one mesh, and each bent tube writes its rings straight into it.
 * A part that is hidden is a joint of no size. `players` are Birds and Beasts.
 */
export function troupe(players, stuff) {
  const hoses = [], solid = [];
  for (const one of players) {
    const own = Object.values(one).flat().filter((x) => x instanceof Hose);
    hoses.push(...own);
    const tubes = new Set(own.map((h) => h.mesh));
    one.root.updateMatrixWorld(true);
    one.root.traverse((o) => { if (o.isMesh && !tubes.has(o)) solid.push(o); });
  }
  const joints = [...hoses.map((h) => h.mesh), ...solid];
  const ink = (o) => (o.material.vertexColors ? new THREE.Color('#ffffff') : o.material.color);
  const place3 = [], normal3 = [], colour3 = [], joint = [], casts = [], plain = [];
  const slices = [];
  hoses.forEach((h, j) => {
    const from = joint.length, n = h.position.length / 3, c = ink(h.mesh);
    for (let i = 0; i < n; i += 1) { place3.push(0, 0, 0); normal3.push(0, 1, 0); colour3.push(c.r, c.g, c.b); joint.push(j); }
    for (const i of h.mesh.geometry.index.array) casts.push(from + i);
    slices.push(from);
  });
  const bent = joint.length;
  solid.forEach((o, k) => {
    // Corners that are the same are kept once.
    const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, v = g.attributes.color, c = ink(o), seen = new Map();
    const into = o.userData.castShadow === false || tiny(o) ? plain : casts;
    const count = g.index ? g.index.count : p.count;
    for (let i = 0; i < count; i += 1) {
      const a = g.index ? g.index.getX(i) : i;
      const all = [p.getX(a), p.getY(a), p.getZ(a), n.getX(a), n.getY(a), n.getZ(a), c.r * (v ? v.getX(a) : 1), c.g * (v ? v.getY(a) : 1), c.b * (v ? v.getZ(a) : 1)];
      const key = all.map((x) => Math.round(x * 2e4)).join();
      if (!seen.has(key)) { seen.set(key, joint.length); place3.push(all[0], all[1], all[2]); normal3.push(all[3], all[4], all[5]); colour3.push(all[6], all[7], all[8]); joint.push(hoses.length + k); }
      into.push(seen.get(key));
    }
  });

  const n = joint.length, geometry = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(new Float32Array(place3), 3), normal = new THREE.BufferAttribute(new Float32Array(normal3), 3);
  // Only the tubes change from frame to frame, and only they are sent again.
  for (const one of [position, normal]) one.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', position); geometry.setAttribute('normal', normal);
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colour3), 3));
  const who = new Uint16Array(n * 4), much = new Float32Array(n * 4);
  for (let i = 0; i < n; i += 1) { who[i * 4] = joint[i]; much[i * 4] = 1; }
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(who, 4)); geometry.setAttribute('skinWeight', new THREE.BufferAttribute(much, 4));
  geometry.setIndex([...casts, ...plain]);
  hoses.forEach((h, i) => {
    const from = slices[i] * 3, long = h.position.length;
    h.position = position.array.subarray(from, from + long); h.normal = normal.array.subarray(from, from + long);
    h.shared = geometry;
  });

  // The parts themselves are drawn no more: they only say where, how big and whether.
  const nothing = new THREE.BufferGeometry();
  for (const o of joints) { o.geometry.dispose(); o.geometry = nothing; o.layers.mask = 0; quiet(o); o.raycast = () => {}; }

  const skeleton = new THREE.Skeleton(joints, joints.map(() => new THREE.Matrix4()));
  const seen = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const update = skeleton.update;
  skeleton.update = function troupeUpdate() {
    update.call(this);
    for (let j = 0; j < joints.length; j += 1) if (!seen(joints[j])) this.boneMatrices.fill(0, j * 16, j * 16 + 16);
  };
  const all = new THREE.SkinnedMesh(geometry, stuff);
  all.bind(skeleton, new THREE.Matrix4());
  all.frustumCulled = false; all.raycast = () => {};
  // The shadow is drawn from the bodies alone.
  all.onBeforeShadow = () => geometry.setDrawRange(0, casts.length);
  all.onAfterShadow = () => geometry.setDrawRange(0, Infinity);
  all.userData.sends = () => { for (const one of [position, normal]) { one.clearUpdateRanges(); one.addUpdateRange(0, bent * 3); } };
  return all;
}

/* -------------------------------------------------------------- the eye -- */

/** An eye: big, dark and wet with two sparks, a lid that comes down, and two drawn eyes for when it is shut (asleep; laughing). */
function eyeRig(parent, at, turn, w, h, lidColor) {
  const g = group(parent, ...at);
  g.rotation.set(turn[0], turn[1], 0);
  const open = group(g);
  mesh(mergeParts([egg('#fffdf8', [0, 0, 0], [w * 1.22, h * 1.16, w * 0.62])]), gloss(), open);
  const dark = mesh(mergeParts([
    egg('#2a1810', [0, 0, w * 0.2], [w * 0.92, h * 0.92, w * 0.52]),
    egg('#ffffff', [-w * 0.3, h * 0.36, w * 0.62], [w * 0.28, w * 0.28, w * 0.14], {}, 0.6),
    egg('#ffffff', [w * 0.3, -h * 0.34, w * 0.64], [w * 0.14, w * 0.14, w * 0.08], {}, 0.5),
  ]), gloss(), open);
  const lid = mesh(new THREE.SphereGeometry(1, 14, 6, 0, TURN, 0, HALF), soft(lidColor), group(g));
  lid.scale.set(w * 1.32, h * 1.24, w * 1.0);
  const sleep = mesh(curve(w * 0.92, w * 0.15, 1), soft(INK), g);
  sleep.position.set(0, h * 0.32, w * 0.55);
  const joy = mesh(curve(w * 0.92, w * 0.15, -1), soft(INK), g);
  joy.position.set(0, -h * 0.45, w * 0.55);
  g.traverse((o) => { if (o.isMesh) quiet(o); });
  return { g, open, dark, lid, sleep, joy, w, h, side: Math.sign(at[0]) };
}

/** `shut` 0–1 how far down the lid is (1 asleep), `joy` 0–1 laughing, `wide` how big. */
function setEye(eye, s) {
  const joy = s.joy > 0.5, shut = !joy && (s.shut > 0.86 || s.blink);
  eye.joy.visible = joy;
  eye.sleep.visible = shut;
  eye.open.visible = !joy && !shut;
  const wide = 1 + 0.16 * s.wide;
  eye.open.scale.set(wide, wide, 1);
  eye.dark.position.set(s.gazeX * eye.w * 0.26, s.gazeY * eye.h * 0.24, 0);
  eye.lid.visible = eye.open.visible && s.shut > 0.03;
  eye.lid.rotation.set(-0.5 + s.shut * 1.35, 0, 0);
  eye.lid.parent.rotation.z = -eye.side * 0.24; // the outer corner lower: sleepy, never cross
}

/** Two brows, each a short round bar: `sad` lifts their inner ends (sorry), never a frown. */
function browPair(head, [x, y, z], long, thick, color, turn) {
  return [-1, 1].map((s) => {
    const brow = group(head, s * x, y, z);
    brow.rotation.order = 'ZYX';
    const g = new THREE.CapsuleGeometry(thick, long, 2, 6);
    g.rotateZ(HALF);
    quiet(mesh(g, soft(color), brow));
    brow.userData = { ...brow.userData, y, side: s, turn };
    return brow;
  });
}
function setBrows(brows, s, lift) {
  for (const brow of brows) {
    const { y, side, turn } = brow.userData;
    brow.position.y = y + lift * (s.wide + 0.6 * s.joy) + lift * 0.4 * s.sad;
    brow.rotation.set(0, side * turn, -side * (0.07 + 0.42 * s.sad));
  }
}

/* ---------------------------------------------------------- the two birds -- */

const HEN = {
  coat: '#d8442a', dark: '#b5301f', pale: '#f39a63', tail: '#8d2a1f', tail2: '#a93822', comb: '#f01d3a', beak: '#ffb52e', beak2: '#f39a1c', leg: '#f59a23', cheek: '#ff8f7a', brow: '#8d2a1f', wing: '#c33a24',
};
const DUCK = {
  coat: '#c79a6b', dark: '#a87a4d', pale: '#efd9b6', tail: '#6d4b34', tail2: '#8a6244', beak: '#ffb52e', beak2: '#f39a1c', leg: '#f58a1f', cheek: '#7fcfa0', brow: '#0f5c41', wing: '#a97c50', head: '#2f9a6c',
};

/**
 * Her apron: a rounded cloth that lies on the front of her body, with a blue
 * hem, a pocket and a band all round her. Each point is found by going out
 * from her middle to her skin, and a little further.
 */
function apron() {
  const middle = V(0, 0.15, 0), eggs = [[V(0, 0.13, -0.03), V(0.275, 0.265, 0.31)], [V(0, 0.21, 0.08), V(0.235, 0.24, 0.22)]];
  const skin = (d) => Math.max(...eggs.map(([c, r]) => {
    const o = middle.clone().sub(c).divide(r), k = d.clone().divide(r), a = k.lengthSq(), b = o.dot(k), e = o.lengthSq() - 1;
    return (-b + Math.sqrt(Math.max(0, b * b - a * e))) / a;
  }));
  const position = [], colour = [], index = [];
  const cream = new THREE.Color('#fffaf0'), blue = new THREE.Color('#3f86c4'), gold = new THREE.Color('#ffb81f');
  const sheet = (n, m, where, ink, out) => {
    const from = position.length / 3;
    for (let i = 0; i <= n; i += 1) for (let j = 0; j <= m; j += 1) {
      const [turn, up] = where((i / n) * 2 - 1, (j / m) * 2 - 1);
      const d = V(Math.sin(turn) * Math.cos(up), Math.sin(up), Math.cos(turn) * Math.cos(up)), far = skin(d) + out;
      position.push(middle.x + d.x * far, middle.y + d.y * far, middle.z + d.z * far);
      const c = ink((i / n) * 2 - 1, (j / m) * 2 - 1); colour.push(c.r, c.g, c.b);
      if (i < n && j < m) { const p = from + i * (m + 1) + j; index.push(p, p + m + 1, p + 1, p + 1, p + m + 1, p + m + 2); }
    }
  };
  // The square of the sheet bent into a rounded bib: wide below, narrower above.
  const bib = (u, v) => { const k = Math.max(Math.abs(u), Math.abs(v)) / (Math.hypot(u ** 3, v ** 3) ** (1 / 3) || 1), x = u * k ** 0.9, y = v * k ** 0.9; return [x * (0.72 - 0.16 * y), -0.1 + y * 0.66]; };
  sheet(20, 20, bib, (u, v) => (Math.max(Math.abs(u), Math.abs(v)) > 0.87 ? blue : cream), 0.012);
  sheet(8, 6, (u, v) => { const [a, b] = bib(u, v); return [a * 0.34, -0.3 + (b + 0.1) * 0.3]; }, (u, v) => (v > 0.7 ? gold : blue), 0.02);
  sheet(30, 1, (u, v) => [u * Math.PI, 0.04 + v * 0.05], () => blue, 0.009);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3)); g.setIndex(index); g.computeVertexNormals();
  return g;
}

/**
 * The hen (`duck` false) or the duck. A plump body on two short legs, that
 * leans from the hips (`pitch`), a neck that stretches, two wings that are hands.
 * About 1.07 m tall before `size`, standing on her own origin, facing +z.
 */
export class Bird {
  constructor(size, duck = false) {
    const C = duck ? DUCK : HEN;
    this.duck = duck; this.size = size;
    this.root = new THREE.Group();
    this.root.scale.setScalar(size);
    this.root.rotation.order = 'YXZ';
    this.hip = duck ? 0.2 : 0.3;
    this.neckTop = duck ? V(0, 0.53, 0.14) : V(0, 0.52, 0.1);
    const core = this.core = group(this.root, 0, this.hip, 0);
    const coat = soft(C.coat);

    const parts = duck ? [
      egg(C.coat, [0, 0.12, -0.03], [0.24, 0.2, 0.33], {}, 1.4),
      egg(C.pale, [0, 0.14, 0.13], [0.2, 0.19, 0.2], {}, 1.2),
      egg(C.dark, [0, 0.21, -0.16], [0.19, 0.13, 0.22]),
    ] : [
      egg(C.coat, [0, 0.13, -0.03], [0.275, 0.265, 0.31], {}, 1.5),
      egg(C.coat, [0, 0.21, 0.08], [0.235, 0.24, 0.22], {}, 1.4),
    ];
    mesh(mergeParts(parts), paint(), core);

    // Her apron: a cream bib with a blue hem and a band round her; and a yellow scarf at her neck.
    if (!duck) {
      const knot = [-1, 1].map((s) => egg('#ffb81f', [s * 0.05, 0.315, 0.285], [0.055, 0.032, 0.026], { rz: s * -0.5 }));
      mesh(mergeParts([...knot]), paint(), core);
      mesh(apron(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), core);
      const ringG = new THREE.TorusGeometry(0.172, 0.036, 7, 24); ringG.rotateX(HALF);
      this.scarf = mesh(ringG, soft('#ffb81f'), core);
      this.scarf.position.set(0, 0.335, 0.085); this.scarf.rotation.x = 0.18;
    } else {
      const ringG = new THREE.TorusGeometry(0.105, 0.03, 7, 20); ringG.rotateX(HALF);
      this.scarf = mesh(ringG, soft('#fffdf5'), core);
      this.scarf.position.set(0, 0.335, 0.125);
    }

    // The tail: a fan of soft feathers (hen), two short curls (duck).
    this.tail = group(core, 0, duck ? 0.18 : 0.26, duck ? -0.3 : -0.22);
    const fan = duck
      ? [[0, 0.5, 0.15], [-0.35, 0.35, 0.12], [0.35, 0.35, 0.12]]
      : [[0, 0.95, 0.25], [-0.34, 0.8, 0.23], [0.34, 0.8, 0.23], [-0.66, 0.6, 0.19], [0.66, 0.6, 0.19]];
    mesh(mergeParts(fan.map(([side, up, long], i) => {
      const way = V(Math.sin(side), Math.sin(up), -Math.cos(up)).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), way);
      const m = new THREE.Matrix4().compose(way.clone().multiplyScalar(long * 0.75), q, V(0.066, long, 0.05));
      return { geometry: ball(1, 10, 8), matrix: m, color: i % 2 ? C.tail2 : C.tail };
    })), paint(), this.tail);

    this.neck = new Hose(duck ? soft(C.head) : coat, duck ? { r0: 0.1, r1: 0.105, rings: 5, sides: 16, caps: 3 } : { r0: 0.185, r1: 0.142, rings: 5, sides: 18, caps: 3 });
    core.add(this.neck.mesh);

    // The wings: a soft arm with three feather fingers.
    this.wings = [-1, 1].map(() => { const h = new Hose(soft(C.wing), { r0: duck ? 0.08 : 0.1, r1: 0.062, rMid: duck ? 0.085 : 0.098, rings: 6, sides: 12, caps: 3 }); this.root.add(h.mesh); return h; });
    this.hands = [-1, 1].map((s) => {
      const g = group(this.root);
      mesh(mergeParts([[-0.5, 0.9], [0, 1.08], [0.5, 0.9]].map(([a, l], i) => egg(i === 1 ? C.wing : C.dark, [Math.sin(a) * 0.055, Math.cos(a) * 0.05 * l, 0], [0.034, 0.078 * l, 0.03], { rz: -a }, 0.8))), paint(), g);
      g.userData.side = s;
      return g;
    });

    this.legs = [-1, 1].map(() => { const h = new Hose(soft(C.leg), { r0: 0.034, r1: 0.026, rings: 4, sides: 9, caps: 2 }); this.root.add(h.mesh); return h; });
    this.feet = [-1, 1].map(() => mesh(mergeParts(duck
      ? [egg(C.leg, [0, 0.018, 0.05], [0.085, 0.018, 0.1])]
      : [[-0.5, 0.1], [0, 0.115], [0.5, 0.1], [Math.PI, 0.06]].map(([a, l]) => egg(C.leg, [Math.sin(a) * l * 0.7, 0.02, Math.cos(a) * l * 0.7], [0.022, 0.02, l * 0.62], { ry: a }, 0.7))), paint(), this.root));

    this.buildHead(C);
    this.p = Array.from({ length: 6 }, () => V());
    this.m = new THREE.Matrix4();
    this.handAt = [V(), V()];
  }

  buildHead(C) {
    const { duck } = this;
    const head = this.head = group(this.core);
    head.rotation.order = 'YXZ';
    const hue = duck ? C.head : C.coat;
    const parts = [egg(hue, [0, 0, 0], duck ? [0.15, 0.148, 0.15] : [0.162, 0.16, 0.156], {}, 1.6)];
    for (const s of [-1, 1]) parts.push(egg(C.cheek, [s * 0.107, -0.042, 0.092], [0.032, 0.023, 0.018], { ry: s * 0.85 }));
    if (duck) {
      parts.push(egg(C.beak, [0, -0.032, 0.185], [0.074, 0.026, 0.092], { rx: 0.06 }, 1.2), egg(C.beak, [0, -0.012, 0.14], [0.058, 0.036, 0.05]));
      for (const s of [-1, 1]) parts.push(egg('#b8721a', [s * 0.022, -0.002, 0.187], [0.007, 0.004, 0.009], {}, 0.5));
    } else {
      // The comb: three round points, tallest in the middle; the wattles under her beak.
      for (const [y, z, r] of [[0.155, 0.065, 0.05], [0.185, 0.0, 0.062], [0.158, -0.068, 0.052]]) parts.push(egg(C.comb, [0, y, z], [0.032, r, r * 0.9]));
      for (const s of [-1, 1]) parts.push(egg(C.comb, [s * 0.027, -0.118, 0.142], [0.026, 0.047, 0.024], { rz: s * 0.12 }));
      const cone = new THREE.ConeGeometry(0.046, 0.112, 18); cone.rotateX(HALF);
      parts.push({ geometry: cone, matrix: place(0, -0.022, 0.193, { rx: 0.1, sy: 0.82 }), color: C.beak }, egg(C.beak, [0, -0.02, 0.146], [0.048, 0.038, 0.03]));
    }
    mesh(mergeParts(parts), paint(), head);
    this.jaw = group(head, 0, duck ? -0.05 : -0.045, 0.13);
    if (duck) mesh(mergeParts([egg(C.beak2, [0, -0.004, 0.05], [0.06, 0.016, 0.075])]), paint(), this.jaw);
    else { const low = new THREE.ConeGeometry(0.036, 0.082, 14); low.rotateX(HALF); mesh(mergeParts([{ geometry: low, matrix: place(0, 0, 0.045, { sy: 0.5 }), color: C.beak2 }]), paint(), this.jaw); }
    this.eyes = [-1, 1].map((s) => eyeRig(head, [s * 0.072, duck ? 0.045 : 0.04, duck ? 0.118 : 0.126], [-0.1, s * 0.42], 0.034, 0.044, hue));
    this.brows = browPair(head, [0.075, duck ? 0.112 : 0.108, 0.122], 0.03, 0.0075, C.brow, 0.45);
    // A little flour on her beak (shown when she has ground it).
    if (!duck) { this.flour = quiet(mesh(mergeParts([egg('#ffffff', [0, 0.012, 0.2], [0.036, 0.022, 0.034]), egg('#ffffff', [-0.05, -0.03, 0.148], [0.03, 0.02, 0.012]), egg('#ffffff', [0.09, 0.0, 0.128], [0.022, 0.016, 0.01])]), soft('#ffffff'), head)); }
  }

  /** `s.hand` two places in the body's own space; `s.grab` how far each wing goes instead to `s.hold`, a place in the room. */
  set(s) {
    const { core, p } = this;
    core.position.set(0, this.hip - s.crouch + s.breath * 0.004, 0);
    core.rotation.set(s.pitch * DEG, 0, s.sway * DEG);
    this.head.position.set(0, this.neckTop.y + s.neck + s.breath * 0.006, this.neckTop.z + s.poke);
    this.head.rotation.set((s.nod - s.pitch * 0.35) * DEG, s.look * DEG, s.tilt * DEG);
    p[0].set(0, this.duck ? 0.2 : 0.24, this.duck ? 0.13 : 0.06);
    p[2].copy(this.head.position); p[2].y -= 0.03; p[2].z -= 0.01;
    p[1].addVectors(p[0], p[2]).multiplyScalar(0.5); p[1].z += this.duck ? 0.015 : -0.01;
    this.neck.set(p[0], p[1], p[2]);
    this.tail.rotation.set(s.tail * 0.12, s.tail * 0.3, 0);

    core.updateMatrix();
    this.root.updateMatrix();
    const inv = this.m.copy(this.root.matrix).invert();
    [-1, 1].forEach((side, i) => {
      const a = p[3].set(side * (this.duck ? 0.19 : 0.215), 0.235, 0.0).applyMatrix4(core.matrix);
      const c = p[4].fromArray(s.hand[i]).applyMatrix4(core.matrix);
      if (s.grab[i] > 0) c.lerp(p[5].fromArray(s.hold[i]).applyMatrix4(inv), s.grab[i]);
      const b = p[5].addVectors(a, c).multiplyScalar(0.5); b.x += side * 0.07; b.y -= 0.03;
      this.wings[i].set(a, b, c);
      const hand = this.hands[i];
      hand.position.copy(c);
      const way = a.subVectors(c, b).normalize();
      hand.quaternion.setFromUnitVectors(b.set(0, 1, 0), way);
      this.handAt[i].copy(c).addScaledVector(way, 0.05).applyMatrix4(this.root.matrix);
    });

    [-1, 1].forEach((side, i) => {
      const lift = Math.max(0, Math.sin(s.stride + i * Math.PI)) * s.walk * 0.09, on = Math.cos(s.stride + i * Math.PI) * s.walk * 0.1;
      const scratch = i ? 0 : s.scratch;
      const foot = this.feet[i];
      foot.position.set(side * 0.1, lift + Math.abs(scratch) * 0.05, 0.02 + on + scratch * 0.16);
      foot.rotation.x = -lift * 2.4 + scratch * 0.5;
      const a = p[3].set(side * 0.09, 0.0, 0).applyMatrix4(core.matrix);
      const c = p[4].copy(foot.position); c.y += 0.03;
      const b = p[5].addVectors(a, c).multiplyScalar(0.5); b.z += 0.015;
      this.legs[i].set(a, b, c);
    });

    this.jaw.rotation.x = s.jaw * 0.6;
    for (const eye of this.eyes) setEye(eye, s);
    setBrows(this.brows, s, 0.014);
    if (this.flour) this.flour.visible = s.flour > 0.5;
  }
}

/* ------------------------------------------------------ the cat and the dog -- */

const CAT = { coat: '#99a3bd', dark: '#6e7894', pale: '#fbf6ee', ear: '#f7a9b6', nose: '#ee7f93', brow: '#58617c', mouth: '#a03f4c', tongue: '#f58c97', cheek: '#f3b0b6' };
const DOG = { coat: '#efb457', dark: '#a8662f', pale: '#fff2d8', ear: '#a8662f', nose: '#3d2a24', brow: '#8a4f22', mouth: '#93353c', tongue: '#f58c97', cheek: '#f39c6b' };

/** How a cat or a dog can be, each joint's place in its own space (facing +z). `melt` in redhenplay.js goes from one to another. */
export const POSES = {
  // Flat out, chin on the paws.
  lie: { hip: [0.16, -0.24], chest: [0.2, 0.08], head: [0, 0.345, 0.28], turn: [4, 0, 0], paw0: [-0.15, 0, 0.42], paw1: [0.15, 0, 0.42], foot0: [-0.25, 0, -0.16], foot1: [0.25, 0, -0.16], fold: [1], tailA: [0.22, 0.09, -0.5], tailB: [0.42, 0.06, -0.26] },
  // The same, but head and shoulders lifted.
  lift: { hip: [0.16, -0.24], chest: [0.24, 0.06], head: [0, 0.5, 0.2], turn: [-4, 0, 0], paw0: [-0.15, 0, 0.36], paw1: [0.15, 0, 0.36], foot0: [-0.25, 0, -0.16], foot1: [0.25, 0, -0.16], fold: [1], tailA: [0.22, 0.09, -0.5], tailB: [0.45, 0.12, -0.3] },
  // One paw in a sleepy wave.
  wave: { hip: [0.16, -0.24], chest: [0.24, 0.06], head: [0, 0.49, 0.2], turn: [0, 0, 8], paw0: [-0.36, 0.42, 0.24], paw1: [0.15, 0, 0.36], foot0: [-0.25, 0, -0.16], foot1: [0.25, 0, -0.16], fold: [1], tailA: [0.22, 0.09, -0.5], tailB: [0.45, 0.12, -0.3] },
  // A long yawning stretch: the arms go far out and up.
  stretch: { hip: [0.2, -0.26], chest: [0.24, 0.05], head: [0, 0.5, 0.18], turn: [-20, 0, 0], paw0: [-0.4, 0.34, 0.3], paw1: [0.4, 0.34, 0.3], foot0: [-0.25, 0, -0.16], foot1: [0.25, 0, -0.16], fold: [1], tailA: [0.2, 0.2, -0.5], tailB: [0.3, 0.45, -0.45] },
  // On all fours, to run.
  run: { hip: [0.34, -0.24], chest: [0.36, 0.14], head: [0, 0.6, 0.3], turn: [-4, 0, 0], paw0: [-0.12, 0, 0.18], paw1: [0.12, 0, 0.18], foot0: [-0.13, 0, -0.22], foot1: [0.13, 0, -0.22], fold: [0], tailA: [0, 0.5, -0.5], tailB: [0, 0.74, -0.56] },
  // Up on the hind legs, arms at the sides.
  up: { hip: [0.23, -0.04], chest: [0.44, 0.0], head: [0, 0.72, 0.06], turn: [0, 0, 0], paw0: [-0.24, 0.26, 0.14], paw1: [0.24, 0.26, 0.14], foot0: [-0.13, 0, 0.07], foot1: [0.13, 0, 0.07], fold: [0.3], tailA: [0.2, 0.12, -0.3], tailB: [0.42, 0.3, -0.24] },
  // One arm high.
  cheer: { hip: [0.23, -0.04], chest: [0.45, 0.0], head: [0, 0.73, 0.06], turn: [-6, 0, -5], paw0: [-0.36, 0.86, 0.12], paw1: [0.26, 0.3, 0.16], foot0: [-0.13, 0, 0.07], foot1: [0.13, 0, 0.07], fold: [0.3], tailA: [0.2, 0.12, -0.3], tailB: [0.44, 0.4, -0.24] },
  // Both arms before the chest, holding.
  hold: { hip: [0.23, -0.04], chest: [0.44, 0.0], head: [0, 0.72, 0.06], turn: [2, 0, 0], paw0: [-0.11, 0.4, 0.27], paw1: [0.11, 0.4, 0.27], foot0: [-0.13, 0, 0.07], foot1: [0.13, 0, 0.07], fold: [0.3], tailA: [0.2, 0.12, -0.3], tailB: [0.42, 0.3, -0.24] },
  // Sorry: head low, arms hanging together.
  sorry: { hip: [0.22, -0.04], chest: [0.4, 0.02], head: [0, 0.645, 0.11], turn: [24, 0, 0], paw0: [-0.08, 0.2, 0.2], paw1: [0.08, 0.2, 0.2], foot0: [-0.11, 0, 0.09], foot1: [0.11, 0, 0.09], fold: [0.3], tailA: [0.16, 0.06, -0.26], tailB: [0.3, 0.03, -0.2] },
  // Sitting, with something to eat in both paws.
  sit: { hip: [0.16, -0.08], chest: [0.36, 0.0], head: [0, 0.63, 0.07], turn: [2, 0, 0], paw0: [-0.1, 0.33, 0.25], paw1: [0.1, 0.33, 0.25], foot0: [-0.2, 0, 0.2], foot1: [0.2, 0, 0.2], fold: [1], tailA: [0.24, 0.05, -0.3], tailB: [0.42, 0.12, -0.16] },
};

export class Beast {
  constructor(size, dog = false) {
    const C = this.C = dog ? DOG : CAT;
    this.dog = dog; this.size = size;
    this.root = new THREE.Group();
    this.root.scale.setScalar(size);
    this.root.rotation.order = 'YXZ';
    const coat = soft(C.coat);
    const add = (hose) => { this.root.add(hose.mesh); return hose; };
    this.torso = add(new Hose(coat, { r0: 0.17, r1: 0.15, rMid: 0.168, rings: 6, sides: 18, caps: 5 }));
    this.bib = mesh(ball(1, 14, 10), soft(C.pale), this.root);
    this.arms = [-1, 1].map(() => add(new Hose(coat, { r0: 0.066, r1: 0.05, rings: 5, sides: 10, caps: 3 })));
    this.legs = [-1, 1].map(() => add(new Hose(coat, { r0: 0.075, r1: 0.055, rings: 4, sides: 10, caps: 3 })));
    this.thighs = [-1, 1].map(() => mesh(ball(1, 14, 10), coat, this.root));
    const paw = () => mergeParts([egg(C.pale, [0, 0, 0], [0.062, 0.05, 0.066]), ...[-1, 0, 1].map((i) => egg(C.pale, [i * 0.032, -0.006, 0.048], [0.022, 0.028, 0.028], {}, 0.6))]);
    this.paws = [-1, 1].map(() => mesh(paw(), paint(), this.root));
    this.feet = [-1, 1].map(() => { const g = paw(); g.scale(1.15, 1, 1.3); return mesh(g, paint(), this.root); });
    this.tail = add(new Hose(dog ? coat : soft(C.dark), { r0: 0.045, r1: dog ? 0.03 : 0.04, rings: 8, sides: 8, caps: 3 }));
    if (dog) {
      const collar = new THREE.TorusGeometry(0.125, 0.024, 6, 20); collar.rotateX(HALF);
      this.collar = mesh(collar, soft('#3f8fd0'), this.root);
    } else {
      const collar = new THREE.TorusGeometry(0.12, 0.02, 6, 20); collar.rotateX(HALF);
      this.collar = mesh(collar, soft('#ff8fa6'), this.root);
    }
    this.buildHead();
    this.p = Array.from({ length: 8 }, () => V());
    this.m = new THREE.Matrix4();
    this.handAt = [V(), V()];
  }

  buildHead() {
    const { C, dog } = this;
    const head = this.head = group(this.root);
    head.rotation.order = 'YXZ';
    const parts = [];
    this.ears = [];
    if (dog) {
      parts.push(
        egg(C.coat, [0, 0, 0], [0.19, 0.178, 0.172], {}, 1.6),
        egg(C.pale, [0, 0.07, 0.112], [0.036, 0.115, 0.07]),
        egg(C.pale, [0, -0.062, 0.15], [0.105, 0.078, 0.112], {}, 1.2),
        egg(C.nose, [0, -0.012, 0.252], [0.042, 0.031, 0.028]),
        egg('#ffffff', [-0.014, 0.004, 0.274], [0.01, 0.006, 0.005], {}, 0.5),
        egg(C.dark, [0.078, 0.055, 0.108], [0.075, 0.08, 0.058]),
      );
      for (const s of [-1, 1]) {
        const ear = group(head, s * 0.145, 0.12, 0.0);
        mesh(mergeParts([egg(C.ear, [s * 0.05, -0.1, 0.01], [0.064, 0.135, 0.045], { rz: s * 0.22 }, 1.1)]), paint(), ear);
        this.ears.push(ear);
      }
    } else {
      parts.push(
        egg(C.coat, [0, 0, 0], [0.2, 0.17, 0.165], {}, 1.6),
        egg(C.pale, [-0.04, -0.055, 0.137], [0.058, 0.046, 0.046]), egg(C.pale, [0.04, -0.055, 0.137], [0.058, 0.046, 0.046]),
        egg(C.nose, [0, -0.026, 0.182], [0.022, 0.015, 0.013]),
        ...[-1, 0, 1].map((i) => egg(C.dark, [i * 0.045, 0.135 - Math.abs(i) * 0.012, 0.092], [0.013, 0.042, 0.018], { rx: -0.62, rz: -i * 0.2 }, 0.8)),
      );
      for (const s of [-1, 1]) {
        for (const k of [-1, 0, 1]) parts.push({ geometry: new THREE.CylinderGeometry(0.0028, 0.0028, 0.13, 5), matrix: place(s * 0.155, -0.045 + k * 0.022, 0.13, { ry: s * 0.4, rz: s * (HALF + k * 0.2) }), color: '#ffffff' });
        for (const y of [-0.02, 0.03]) parts.push(egg(C.dark, [s * 0.185, y, 0.025], [0.014, 0.011, 0.045], { ry: s * 0.25 }, 0.7));
        const ear = group(head, s * 0.115, 0.115, 0);
        const cone = new THREE.ConeGeometry(0.075, 0.15, 18), inner = new THREE.ConeGeometry(0.048, 0.105, 14);
        mesh(mergeParts([
          { geometry: cone, matrix: place(s * 0.022, 0.05, 0, { rz: -s * 0.3, sz: 0.55 }), color: C.coat },
          { geometry: inner, matrix: place(s * 0.022, 0.042, 0.021, { rz: -s * 0.3, sz: 0.5 }), color: C.ear },
        ]), paint(), ear);
        this.ears.push(ear);
      }
    }
    for (const s of [-1, 1]) parts.push(egg(C.cheek, dog ? [s * 0.13, -0.045, 0.115] : [s * 0.125, -0.05, 0.118], [0.026, 0.019, 0.013], { ry: s * 0.8 }));
    mesh(mergeParts(parts), paint(), head);

    this.eyes = [-1, 1].map((s) => eyeRig(head, dog ? [s * 0.08, 0.045, 0.148] : [s * 0.082, 0.028, 0.14], [-0.1, s * 0.36], 0.036, 0.046, dog && s > 0 ? C.dark : C.coat));
    this.brows = browPair(head, dog ? [0.082, 0.118, 0.14] : [0.084, 0.098, 0.142], 0.034, 0.0085, C.brow, 0.42);
    const M = this.M = dog ? { y: -0.075, z: 0.252, w: 0.036, in: 0.17 } : { y: -0.066, z: 0.194, w: 0.03, in: 0.105 };
    this.smile = [-1, 1].map((s) => { const m = quiet(mesh(curve(M.w, 0.0068, 1), soft(INK), head)); m.position.set(s * M.w, M.y + (dog ? 0.018 : 0.012), M.z - (dog ? 0.004 : 0.002)); m.rotation.set(0.25, s * 0.34, s * 0.14); return m; });
    this.cave = quiet(mesh(ball(1, 12, 8), soft(C.mouth), head));
    this.tongue = quiet(mesh(ball(1, 10, 7), soft(C.tongue), head));
    this.chin = mesh(ball(1, 12, 8), soft(C.pale), head);
  }

  set(s) {
    const q = s.pose, { p, root } = this;
    const [hip, chest, mid, tmp] = p;
    const breath = s.breath;
    hip.set(0, q.hip[0], q.hip[1]);
    chest.set(0, q.chest[0] + breath * 0.008, q.chest[1]);
    mid.addVectors(hip, chest).multiplyScalar(0.5);
    this.torso.set(hip, mid, chest, 1 + breath * 0.02);
    tmp.subVectors(chest, hip).normalize();
    this.bib.position.set(0, lerp(chest.y, hip.y, 0.3 * tmp.y) - 0.045 * tmp.z, lerp(chest.z, hip.z, 0.3) + 0.055 + 0.03 * tmp.z);
    this.bib.scale.set(0.115, 0.1 + 0.06 * tmp.y, 0.115);

    this.head.position.set(q.head[0], q.head[1] + breath * 0.008 + s.bob, q.head[2]);
    this.head.rotation.set((q.turn[0] + s.nod) * DEG, (q.turn[1] + s.look) * DEG, (q.turn[2] + s.tilt) * DEG);
    this.collar.position.lerpVectors(chest, this.head.position, 0.42);
    tmp.subVectors(this.head.position, chest).normalize();
    this.collar.quaternion.setFromUnitVectors(mid.set(0, 1, 0), tmp);

    root.updateMatrix();
    const inv = this.m.copy(root.matrix).invert();
    [-1, 1].forEach((side, i) => {
      const [a, b, c] = [p[4], p[5], p[6]];
      const paw = i ? q.paw1 : q.paw0;
      const run = Math.sin(s.stride + i * 0.7) * s.run, runB = Math.sin(s.stride + Math.PI + i * 0.7) * s.run;
      a.set(side * 0.125, chest.y - 0.005, chest.z + 0.03);
      c.set(paw[0], paw[1] + 0.05 + Math.max(0, Math.cos(s.stride + i * 0.7)) * s.run * 0.1, paw[2] + run * 0.2);
      if (s.grab[i] > 0) c.lerp(p[7].fromArray(s.hold[i]).applyMatrix4(inv), s.grab[i]);
      b.addVectors(a, c).multiplyScalar(0.5); b.x += side * 0.045; b.y -= paw[1] > 0.1 ? 0.02 : -0.03;
      this.arms[i].set(a, b, c);
      this.paws[i].position.copy(c);
      this.paws[i].rotation.set(paw[1] > 0.12 ? -HALF * 0.8 : 0, 0, 0);
      this.handAt[i].copy(c).applyMatrix4(root.matrix);

      const foot = i ? q.foot1 : q.foot0;
      const walk = Math.sin(s.stride + i * Math.PI) * s.walk;
      a.set(side * 0.09, hip.y - 0.01, hip.z);
      c.set(foot[0], foot[1] + 0.05 + Math.max(0, Math.cos(s.stride + Math.PI + i * 0.7)) * s.run * 0.1 + Math.max(0, Math.cos(s.stride + i * Math.PI)) * s.walk * 0.07, foot[2] + runB * 0.2 + walk * 0.1);
      b.addVectors(a, c).multiplyScalar(0.5); b.z += 0.02; b.x += side * 0.02;
      this.legs[i].set(a, b, c);
      this.feet[i].position.set(c.x, c.y - 0.004, c.z + 0.03);
      const fold = q.fold[0];
      this.thighs[i].position.set(side * lerp(0.09, 0.15, fold), hip.y - 0.02 * fold, hip.z + 0.06 * fold);
      this.thighs[i].scale.set(0.095, lerp(0.115, 0.135, fold), lerp(0.11, 0.17, fold));
    });

    const [ta, tb, tc] = [p[4], p[5], p[6]];
    ta.set(0, hip.y + 0.03, hip.z - 0.13);
    tb.set(q.tailA[0] * 0.8 + s.wag * 0.12, q.tailA[1], q.tailA[2]);
    tc.set(q.tailB[0] + s.wag * 0.24, q.tailB[1] + Math.abs(s.wag) * 0.03, q.tailB[2]);
    this.tail.set(ta, tb, tc);

    this.ears.forEach((ear, i) => {
      const side = i ? 1 : -1;
      const lift = Math.max(s.ears, i ? 0 : s.ear);
      if (this.dog) ear.rotation.set(0, 0, side * (0.15 + 1.75 * lift + (s.ears < 0 ? 0.25 * s.ears : 0) + 0.06 * s.flap));
      else ear.rotation.set(0.25 * Math.min(0, s.ears) - 0.0, 0, side * (-0.62 * Math.min(0, s.ears) - 0.1 * lift));
    });
    for (const eye of this.eyes) setEye(eye, s);
    setBrows(this.brows, s, 0.018);
    const { M } = this, jaw = s.jaw;
    for (const one of this.smile) one.visible = jaw < 0.9;
    this.cave.visible = jaw > 0.04;
    this.cave.position.set(0, M.y - 0.012 - 0.034 * jaw, M.z - 0.052);
    this.cave.scale.set(0.034 + 0.026 * jaw, 0.008 + 0.054 * jaw, 0.056);
    this.tongue.visible = jaw > 0.12;
    this.tongue.position.set(0, M.y - 0.028 - 0.056 * jaw, M.z - 0.036);
    this.tongue.scale.set(0.028 + 0.012 * jaw, 0.012 + 0.012 * jaw, 0.045);
    this.chin.position.set(0, M.y - 0.032 - 0.078 * jaw, M.in);
    this.chin.scale.set(0.05 + 0.018 * jaw, 0.028, 0.058);
  }
}
