/**
 * The Lion and the Mouse, acted on one plain page (tools/build/storylion.js).
 *
 *   sherstand   the place: one low round grassy stand close to the child, and
 *               one simple round tree on it
 *   sherchooha  the whole play: the lion, the mouse, the rope net and the few
 *               things that show what is felt or heard (z z z, a puff of
 *               breath, a roar in the air, a thought, a heart), with the pale
 *               round of light behind them
 *
 * The lion and the mouse are two soft toys made of simple shapes. Their legs
 * and tails are bent tubes (`hose`) drawn afresh every frame from the body to
 * the ground, so a paw is always where the part says and no joint ever shows.
 *
 * The play is ONE object that stays through all thirteen steps. What it does
 * in a step is a score (sherchooha-plan.js): so the lion who wakes is the
 * lion who slept, and nothing jumps when a step changes. The mouse can stand
 * on the lion's head or under his paw because both are drawn here.
 *
 * It follows the voice: the four languages say a line at different speeds, so
 * the score is written from the second a word is said in the language that is
 * being spoken (`MARKS`).
 *
 * Everything is a plain sum of the seconds into the step (lesson-seconds.js),
 * so every headset sees the same thing and Pause holds it. Nothing here
 * remembers anything from frame to frame, but that the roar has been called.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { LION_POSES, MARKS, MOUSE_POSES, NET, scoreOf } from './sherchooha-plan.js';
import { mergeParts, place } from './terrain.js';

const DEG = Math.PI / 180;
const HALF = Math.PI / 2;
const TURN = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ball = (r = 1, across = 22, down = 16) => new THREE.SphereGeometry(r, across, down);
const mix = (a, b, t) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;

/* ------------------------------------------------------------ the score -- */

/**
 * A part is a list of changes: [second it begins, what it becomes, seconds it
 * takes]. The value at `t`: every change so far, each melting into the next.
 */
function now(list, t, rest = 0) {
  if (!list || !list.length) return rest;
  let v = list[0][1];
  for (let i = 1; i < list.length; i += 1) {
    const [at, to, takes = 0.4] = list[i];
    if (t < at) break;
    const k = takes > 0 ? smooth((t - at) / takes) : 1;
    if (typeof to === 'number') v = lerp(v, to, k);
    else v = to.map((one, j) => lerp(v[j], one, k));
  }
  return v;
}

/** The same for a list of poses by name: every number of a pose melts. */
function poseNow(list, t, poses, out) {
  const copy = (from) => { for (const name of Object.keys(from)) { const a = from[name]; out[name] = (out[name] ?? []); for (let j = 0; j < a.length; j += 1) out[name][j] = a[j]; } };
  copy(poses[list[0][1]]);
  for (let i = 1; i < list.length; i += 1) {
    const [at, name, takes = 0.5] = list[i];
    if (t < at) break;
    blend(out, poses[name], takes > 0 ? smooth((t - at) / takes) : 1);
  }
  return out;
}

function blend(pose, to, k) {
  if (k <= 0) return;
  for (const name of Object.keys(to)) for (let j = 0; j < to[name].length; j += 1) pose[name][j] = lerp(pose[name][j], to[name][j], k);
}

/** The language being spoken: from the clip that plays (a headset is told only that), or from the page. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  const lang = /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
  return MARKS[lang] ? lang : 'en';
}

/* ------------------------------------------------------------- the hose -- */

/**
 * A soft bent tube with round ends, from `a` to `c` by way of `b`: a leg, a
 * tail, a body, a rope. Its shape is worked out again whenever it is set.
 */
class Hose {
  constructor(material, { r0, r1, rMid = null, rings = 8, sides = 14, caps = 4 }) {
    Object.assign(this, { r0, r1, rMid, sides });
    /** Each ring: how far along (0–1), how far past the end (in radii), and how wide (0–1). */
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
      const flat = Math.sqrt(Math.max(0, 1 - past * past)); // the normal of a round end
      for (let j = 0; j <= sides; j += 1) {
        const turn = (j / sides) * TURN, cos = Math.cos(turn), sin = Math.sin(turn);
        const nx = u.x * cos + w.x * sin, ny = u.y * cos + w.y * sin, nz = u.z * cos + w.z * sin;
        this.position[at] = p.x + nx * r * wide; this.position[at + 1] = p.y + ny * r * wide; this.position[at + 2] = p.z + nz * r * wide;
        this.normal[at] = nx * flat + d.x * past; this.normal[at + 1] = ny * flat + d.y * past; this.normal[at + 2] = nz * flat + d.z * past;
        at += 3;
      }
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.attributes.normal.needsUpdate = true;
  }
}

/* -------------------------------------------------------------- colours -- */

const INK = '#3a2216';
const LION = { coat: '#f3a93a', pale: '#fff0cf', mane: '#d9701f', mane2: '#bf5a18', mane3: '#a04a14', nose: '#8a4a35', brow: '#9a4d17', mouth: '#8c2f35', tongue: '#f58c97', ear: '#f3a06b' };
const MOUSE = { coat: '#a9b4cb', pale: '#f6f2ee', pink: '#f7a3b3', nose: '#ee6f8a', brow: '#5d6781', mouth: '#9c3a48', tongue: '#f58c97' };

const stuffs = new Map();
/** One soft material for each colour, kept for as long as the page is open. */
function soft(color, roughness = 0.86) {
  const key = `${color} ${roughness}`;
  if (!stuffs.has(key)) stuffs.set(key, new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 }));
  return stuffs.get(key);
}
let painted = null;
/** What the parts merged with their own colours are made of. */
const paint = () => (painted ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, metalness: 0 }));
let glossy = null;
const gloss = () => (glossy ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0 }));

const mesh = (geometry, material, parent) => { const m = new THREE.Mesh(geometry, material); parent.add(m); return m; };
const quiet = (m) => { m.castShadow = false; m.receiveShadow = false; m.userData.castShadow = false; m.userData.receiveShadow = false; return m; };
const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
/** A curved line of ink: a smile (`way` 1) or an arch (-1), `wide` from the middle to an end. */
const curve = (wide, thick, way) => {
  const g = new THREE.TorusGeometry(wide, thick, 8, 18, Math.PI * 0.84);
  g.rotateZ(Math.PI * 0.08);
  if (way > 0) g.rotateZ(Math.PI);
  return g;
};

/**
 * An eye: big, dark and wet with two sparks, a lid that comes down from
 * above, and two drawn eyes for when it is shut (asleep; laughing).
 */
function eyeRig(parent, at, turn, w, h, lidColor) {
  const g = group(parent, ...at);
  g.rotation.set(turn[0], turn[1], 0);
  const open = group(g);
  const white = mesh(mergeParts([{ geometry: ball(1, 22, 16), matrix: place(0, 0, 0, { sx: w * 1.22, sy: h * 1.16, sz: w * 0.62 }), color: '#fffdf8' }]), gloss(), open);
  const dark = mesh(mergeParts([
    { geometry: ball(1, 22, 16), matrix: place(0, 0, w * 0.2, { sx: w * 0.92, sy: h * 0.92, sz: w * 0.52 }), color: '#2a1810' },
    { geometry: ball(1, 12, 10), matrix: place(-w * 0.3, h * 0.36, w * 0.62, { sx: w * 0.28, sy: w * 0.28, sz: w * 0.14 }), color: '#ffffff' },
    { geometry: ball(1, 10, 8), matrix: place(w * 0.3, -h * 0.34, w * 0.64, { sx: w * 0.14, sy: w * 0.14, sz: w * 0.08 }), color: '#ffffff' },
  ]), gloss(), open);
  // The lid: the upper half of a ball a little bigger than the eye, that turns down over it.
  const lid = mesh(new THREE.SphereGeometry(1, 22, 10, 0, TURN, 0, HALF), soft(lidColor), group(g));
  lid.scale.set(w * 1.32, h * 1.24, w * 1.0);
  const sleep = mesh(curve(w * 0.92, w * 0.15, 1), soft(INK), g);
  sleep.position.set(0, h * 0.32, w * 0.55);
  const joy = mesh(curve(w * 0.92, w * 0.15, -1), soft(INK), g);
  joy.position.set(0, -h * 0.45, w * 0.55);
  return { g, open, white, dark, lid, sleep, joy, w, h };
}

/** `shut` 0–1 asleep, `joy` 0–1 laughing, `lid` 0–1 how far down the lid is (cross), `wide` how big. */
function setEye(eye, side, s) {
  const joy = s.joy > 0.5, shut = !joy && s.shut > 0.8;
  eye.joy.visible = joy;
  eye.sleep.visible = shut;
  eye.open.visible = !joy && !shut;
  const wide = 1 + 0.18 * s.wide;
  eye.open.scale.set(wide, wide * (s.blink ? 0.1 : 1), 1);
  eye.dark.position.set(s.gazeX * eye.w * 0.24, s.gazeY * eye.h * 0.22, 0);
  const down = Math.max(s.lid * 0.42, s.shut);
  eye.lid.visible = eye.open.visible && down > 0.02 && !s.blink;
  // At rest the lid is turned back into the head; down, its rim comes over the front.
  eye.lid.rotation.set(-0.5 + down * 1.35, 0, 0);
  eye.lid.parent.rotation.z = side * s.lid * 0.3 * s.brow;
}

/* -------------------------------------------------------------- the lion -- */

class Lion {
  constructor(size) {
    this.root = new THREE.Group();
    this.size = size;
    this.root.scale.setScalar(size);
    const coat = soft(LION.coat);
    const add = (hose) => { this.root.add(hose.mesh); return hose; };
    this.torso = add(new Hose(coat, { r0: 0.345, r1: 0.36, rMid: 0.35, rings: 8, sides: 28, caps: 7 }));
    this.bib = mesh(ball(1, 22, 16), soft(LION.pale), this.root);
    this.legs = [-1, 1].map(() => add(new Hose(coat, { r0: 0.145, r1: 0.115, sides: 16 })));
    this.hinds = [-1, 1].map(() => add(new Hose(coat, { r0: 0.17, r1: 0.115, sides: 16 })));
    this.thighs = [-1, 1].map(() => mesh(ball(1, 22, 16), coat, this.root));
    // A paw: big and round with three soft toes.
    const paw = (k) => mergeParts([
      { geometry: ball(1, 20, 14), matrix: place(0, 0.085, 0.03, { sx: 0.15 * k, sy: 0.1, sz: 0.17 * k }), color: LION.coat },
      ...[-1, 0, 1].map((i) => ({ geometry: ball(1, 16, 12), matrix: place(i * 0.088 * k, 0.068, 0.16 * k - Math.abs(i) * 0.025, { sx: 0.056 * k, sy: 0.066, sz: 0.075 * k }), color: LION.pale })),
    ]);
    this.paws = [-1, 1].map(() => mesh(paw(1.12), paint(), this.root));
    this.feet = [-1, 1].map(() => mesh(paw(1), paint(), this.root));
    this.tail = add(new Hose(coat, { r0: 0.055, r1: 0.04, rings: 14, sides: 10 }));
    const tuft = [];
    for (let i = 0; i < 6; i += 1) { const a = (i / 6) * TURN; tuft.push({ geometry: ball(1, 12, 10), matrix: place(Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0.07, { sx: 0.06, sy: 0.06, sz: 0.12 }), color: i % 2 ? LION.mane : LION.mane2 }); }
    tuft.push({ geometry: ball(1, 12, 10), matrix: place(0, 0, 0.13, { sx: 0.055, sy: 0.055, sz: 0.12 }), color: LION.mane2 });
    this.tuft = mesh(mergeParts(tuft), paint(), this.root);
    this.buildHead();
    this.p = Array.from({ length: 12 }, () => V());
    this.pose = {};
  }

  buildHead() {
    const head = group(this.root);
    head.rotation.order = 'YXZ';
    this.head = head;
    // The mane: three rings of soft locks, each pointing out from his face, darker towards the back.
    const mane = [];
    const ring = (n, r, z, long, wide, deep, color, turn = 0) => {
      for (let i = 0; i < n; i += 1) {
        const a = ((i + turn) / n) * TURN;
        const low = Math.max(0, -Math.sin(a)); // his beard: the locks under his chin are longer
        const L = long * (1 + 0.28 * low), R = r + 0.05 * low;
        mane.push({ geometry: ball(1, 14, 10), matrix: place(Math.cos(a) * R, Math.sin(a) * R, z, { rz: a, sx: L, sy: wide, sz: deep }), color: i % 2 ? color : mix(color, '#f09a3a', 0.16) });
      }
    };
    mane.push({ geometry: ball(1, 26, 18), matrix: place(0, 0, -0.2, { sx: 0.47, sy: 0.47, sz: 0.3 }), color: LION.mane3 });
    ring(15, 0.44, -0.21, 0.19, 0.115, 0.15, LION.mane3, 0.5);
    ring(15, 0.38, -0.1, 0.18, 0.105, 0.13, LION.mane2);
    ring(15, 0.31, 0.0, 0.14, 0.085, 0.1, LION.mane, 0.5);
    this.mane = mesh(mergeParts(mane), paint(), head);

    // His face: a round golden head, pale cheeks, a soft nose; a tuft on his brow.
    const face = [];
    face.push({ geometry: ball(1, 34, 26), matrix: place(0, 0, 0.02, { sx: 0.31, sy: 0.292, sz: 0.27 }), color: LION.coat });
    for (const s of [-1, 1]) {
      face.push({ geometry: ball(1, 24, 18), matrix: place(s * 0.07, -0.085, 0.262, { sx: 0.1, sy: 0.082, sz: 0.085 }), color: LION.pale });
      for (const [x, y] of [[0.075, -0.07], [0.105, -0.092], [0.075, -0.112]]) face.push({ geometry: ball(1, 8, 6), matrix: place(s * x, y, 0.338 - (x - 0.075) * 0.55, { sx: 0.0075, sy: 0.0075, sz: 0.0075 }), color: LION.brow });
    }
    face.push({ geometry: ball(1, 20, 14), matrix: place(0, -0.012, 0.262, { sx: 0.066, sy: 0.075, sz: 0.066 }), color: mix(LION.coat, LION.pale, 0.35) });
    face.push({ geometry: ball(1, 20, 14), matrix: place(0, -0.03, 0.332, { sx: 0.062, sy: 0.042, sz: 0.036 }), color: LION.nose });
    face.push({ geometry: ball(1, 8, 6), matrix: place(-0.018, -0.012, 0.362, { sx: 0.014, sy: 0.008, sz: 0.006 }), color: '#ffffff' });
    for (const [x, y, a] of [[0, 0.3, HALF], [-0.07, 0.285, HALF + 0.45], [0.07, 0.285, HALF - 0.45]]) face.push({ geometry: ball(1, 14, 10), matrix: place(x, y, 0.1, { rz: a, sx: 0.12, sy: 0.06, sz: 0.09 }), color: LION.mane });
    mesh(mergeParts(face), paint(), head);

    this.ears = [-1, 1].map((s) => {
      const ear = group(head, s * 0.255, 0.27, 0.02);
      mesh(mergeParts([
        { geometry: ball(1, 20, 14), matrix: place(0, 0.045, 0, { sx: 0.098, sy: 0.1, sz: 0.05 }), color: LION.coat },
        { geometry: ball(1, 16, 12), matrix: place(0, 0.04, 0.034, { sx: 0.062, sy: 0.066, sz: 0.026 }), color: LION.ear },
      ]), paint(), ear);
      return ear;
    });
    this.eyes = [-1, 1].map((s) => eyeRig(head, [s * 0.118, 0.062, 0.253], [-0.12, s * 0.34], 0.05, 0.064, LION.coat));
    this.brows = [-1, 1].map((s) => {
      const brow = group(head, s * 0.12, 0.172, 0.248);
      brow.rotation.order = 'ZYX';
      const g = new THREE.CapsuleGeometry(0.0165, 0.085, 5, 10);
      g.rotateZ(HALF);
      mesh(g, soft(LION.brow), brow);
      return brow;
    });
    // His mouth: a soft smile line each side of his nose, and a jaw that drops.
    this.smile = [-1, 1].map((s) => { const m = mesh(curve(0.042, 0.0088, 1), soft(INK), head); m.position.set(s * 0.042, -0.098, 0.343); m.rotation.set(0.2, s * 0.26, s * 0.14); return m; });
    this.cave = mesh(ball(1, 24, 16), soft(LION.mouth), head);
    this.tongue = mesh(ball(1, 20, 14), soft(LION.tongue), head);
    this.jaw = mesh(ball(1, 22, 16), soft(LION.pale), head);
  }

  /** Every joint, from what the score says at this moment. `s` is the state (see `Play.lionState`). */
  set(s) {
    const q = this.pose = s.pose;
    const [hip, chest, neck, ctl, c2] = this.p;
    const breath = s.breath;
    hip.set(0, q.hip[0], q.hip[1]);
    chest.set(0, q.chest[0] + breath * 0.012, q.chest[1]);
    ctl.addVectors(hip, chest).multiplyScalar(0.5); ctl.y += (q.arch?.[0] ?? 0);
    this.torso.set(hip, ctl, chest, 1 + breath * 0.022);
    // His pale front, along the line of his body.
    c2.subVectors(chest, hip).normalize();
    this.bib.position.set(0, chest.y - 0.13 * c2.z, chest.z + 0.12 + 0.08 * c2.y);
    this.bib.scale.set(0.23, 0.27, 0.25);

    [-1, 1].forEach((side, i) => {
      const [a, b, c] = [this.p[5], this.p[6], this.p[7]];
      const paw = i ? q.pawL : q.pawR;
      a.set(side * 0.2, chest.y - 0.02, chest.z + 0.04);
      c.set(paw[0], paw[1] + 0.1, paw[2] - 0.03);
      const reach = s.reach[i];
      if (reach > 0) c.lerp(this.p[8].copy(s.reachAt), reach);
      b.addVectors(a, c).multiplyScalar(0.5); b.y += 0.05 + reach * 0.02; b.x += side * 0.04; b.z -= 0.04 * (1 - reach);
      this.legs[i].set(a, b, c);
      this.paws[i].position.set(c.x, c.y - 0.1, c.z + 0.03);
      this.paws[i].rotation.set(reach * s.pawTip, 0, 0);
      this.paws[i].scale.setScalar(1 + 0.75 * reach);

      const foot = i ? q.footL : q.footR;
      a.set(side * 0.17, hip.y - 0.02, hip.z + 0.02);
      c.set(foot[0], foot[1] + 0.1, foot[2] - 0.03);
      b.addVectors(a, c).multiplyScalar(0.5); b.z -= 0.06; b.x += side * 0.03;
      this.hinds[i].set(a, b, c);
      this.feet[i].position.set(foot[0], foot[1], foot[2]);
      // Folded under him (sitting, lying), his thigh is a big soft cushion at his side.
      const fold = q.fold[0];
      this.thighs[i].position.set(side * lerp(0.17, 0.26, fold), hip.y - 0.03 - 0.03 * fold, hip.z + 0.09 * fold);
      this.thighs[i].scale.set(0.19 - 0.02 * fold, lerp(0.25, 0.27, fold), lerp(0.23, 0.31, fold));
    });

    const [ta, tb, tc] = [this.p[9], this.p[10], this.p[11]];
    ta.set(0, hip.y + 0.12, hip.z - 0.28);
    tb.set(q.tailA[0] + s.tail * 0.12, q.tailA[1], q.tailA[2]);
    tc.set(q.tailB[0] + s.tail * 0.26, q.tailB[1] + Math.abs(s.tail) * 0.03, q.tailB[2]);
    this.tail.set(ta, tb, tc);
    this.tuft.position.copy(tc);
    this.tuft.lookAt(neck.copy(tc).multiplyScalar(2).sub(tb).applyMatrix4(this.root.matrixWorld));

    this.head.position.set(q.head[0], q.head[1] + breath * 0.016 + s.bob, q.head[2]);
    this.head.rotation.set((q.turn[0] + s.nod) * DEG, (q.turn[1] + s.look) * DEG, (q.turn[2] + s.tilt) * DEG);
    this.mane.scale.setScalar(1 + s.puff * 0.07 + breath * 0.008);
    this.ears.forEach((ear, i) => { const side = i ? 1 : -1; ear.rotation.z = -side * (0.42 + (s.ears < 0 ? -s.ears * 0.75 : -s.ears * 0.2)); });
    this.eyes.forEach((eye, i) => setEye(eye, i ? 1 : -1, s));
    this.brows.forEach((brow, i) => {
      const side = i ? 1 : -1;
      brow.position.y = 0.176 + s.wide * 0.02 + (s.brow < 0 ? 0.012 : -0.022 * s.brow) + s.joy * 0.03;
      brow.rotation.set(0, side * 0.42, side * s.brow * 0.42 - side * 0.03);
    });
    const jaw = s.jaw;
    this.smile.forEach((one) => { one.visible = s.jaw < 0.95; });
    this.cave.position.set(0, -0.125 - 0.055 * jaw, 0.236);
    this.cave.scale.set(0.055 + 0.05 * jaw, 0.012 + 0.098 * jaw, 0.092);
    this.cave.visible = jaw > 0.03;
    this.tongue.position.set(0, -0.155 - 0.105 * jaw, 0.262);
    this.tongue.scale.set(0.05 + 0.018 * jaw, 0.02 + 0.022 * jaw, 0.075);
    this.tongue.visible = jaw > 0.12;
    this.jaw.position.set(0, -0.158 - 0.13 * jaw, 0.225 + 0.0 * jaw);
    this.jaw.scale.set(0.078 + 0.035 * jaw, 0.05, 0.09);
  }
}

/* ------------------------------------------------------------- the mouse -- */

class Mouse {
  constructor(size) {
    this.root = new THREE.Group();
    this.size = size;
    this.root.scale.setScalar(size);
    const coat = soft(MOUSE.coat), pink = soft(MOUSE.pink, 0.75);
    const add = (hose) => { this.root.add(hose.mesh); return hose; };
    this.torso = add(new Hose(coat, { r0: 0.122, r1: 0.082, rMid: 0.112, rings: 6, sides: 22, caps: 6 }));
    this.bib = mesh(ball(1, 20, 14), soft(MOUSE.pale), this.root);
    this.arms = [-1, 1].map(() => add(new Hose(coat, { r0: 0.033, r1: 0.024, rings: 6, sides: 10 })));
    this.legs = [-1, 1].map(() => add(new Hose(coat, { r0: 0.05, r1: 0.03, rings: 5, sides: 10 })));
    this.hands = [-1, 1].map(() => mesh(ball(0.031, 14, 10), pink, this.root));
    this.feet = [-1, 1].map(() => { const g = ball(1, 16, 12); g.scale(0.037, 0.024, 0.062); return mesh(g, pink, this.root); });
    this.tail = add(new Hose(pink, { r0: 0.02, r1: 0.0095, rings: 16, sides: 8 }));

    const head = group(this.root);
    head.rotation.order = 'YXZ';
    this.head = head;
    mesh(mergeParts([
      { geometry: ball(1, 28, 20), matrix: place(0, 0, 0, { sx: 0.137, sy: 0.126, sz: 0.128 }), color: MOUSE.coat },
      { geometry: ball(1, 22, 16), matrix: place(0, -0.034, 0.098, { sx: 0.066, sy: 0.052, sz: 0.086 }), color: MOUSE.pale },
      { geometry: ball(1, 16, 12), matrix: place(0, -0.018, 0.184, { sx: 0.024, sy: 0.02, sz: 0.018 }), color: MOUSE.nose },
      ...[-1, 1].map((s) => ({ geometry: ball(1, 14, 10), matrix: place(s * 0.092, -0.038, 0.083, { sx: 0.03, sy: 0.021, sz: 0.016, ry: s * 0.8 }), color: mix(MOUSE.pink, MOUSE.coat, 0.25) })),
      // His whiskers, three a side.
      ...[-1, 1].flatMap((s) => [-1, 0, 1].map((k) => { const g = new THREE.CylinderGeometry(0.0022, 0.0022, 0.1, 5); return { geometry: g, matrix: place(s * 0.09, -0.032 + k * 0.012, 0.142, { ry: s * 0.35, rz: s * (HALF + k * 0.24) }), color: '#ffffff' }; })),
    ]), paint(), head);
    this.ears = [-1, 1].map((s) => {
      const ear = group(head, s * 0.092, 0.094, -0.02);
      mesh(mergeParts([
        { geometry: ball(1, 24, 16), matrix: place(s * 0.03, 0.055, 0, { sx: 0.09, sy: 0.092, sz: 0.022 }), color: MOUSE.coat },
        { geometry: ball(1, 20, 14), matrix: place(s * 0.03, 0.053, 0.014, { sx: 0.066, sy: 0.068, sz: 0.014 }), color: MOUSE.pink },
      ]), paint(), ear);
      return ear;
    });
    this.eyes = [-1, 1].map((s) => eyeRig(head, [s * 0.054, 0.02, 0.1], [-0.1, s * 0.4], 0.0265, 0.034, MOUSE.coat));
    this.brows = [-1, 1].map((s) => {
      const brow = group(head, s * 0.055, 0.072, 0.1);
      brow.rotation.order = 'ZYX';
      const g = new THREE.CapsuleGeometry(0.0058, 0.034, 4, 8);
      g.rotateZ(HALF);
      mesh(g, soft(MOUSE.brow), brow);
      return brow;
    });
    this.smile = mesh(curve(0.025, 0.0042, 1), soft(INK), head);
    this.smile.position.set(0, -0.05, 0.164);
    this.smile.rotation.x = 0.35;
    this.cave = mesh(ball(1, 18, 12), soft(MOUSE.mouth), head);
    // Two small round front teeth.
    this.teeth = mesh(mergeParts([-1, 1].map((s) => ({ geometry: new THREE.CapsuleGeometry(0.0085, 0.012, 4, 8), matrix: place(s * 0.0092, 0, 0, { sz: 0.55 }), color: '#ffffff' }))), paint(), head);
    this.jaw = mesh(ball(1, 18, 12), soft(MOUSE.pale), head);
    this.p = Array.from({ length: 9 }, () => V());
  }

  set(s) {
    const q = s.pose;
    const [hip, chest, ctl, dir, a, b, c] = this.p;
    const run = s.run, beat = s.stride;
    // Running, he bounds: his two front feet together, then his two back feet.
    const hop = run * 0.035 * Math.max(0, Math.sin(beat));
    hip.set(0, q.hip[0] + hop + run * 0.012 * Math.sin(beat + 1), q.hip[1]);
    chest.set(0, q.chest[0] + hop, q.chest[1]);
    dir.subVectors(chest, hip).normalize();
    ctl.addVectors(hip, chest).multiplyScalar(0.5); ctl.y += 0.03 * run * (0.5 - 0.5 * Math.sin(beat)); ctl.z -= 0.012 * dir.y;
    this.torso.set(hip, ctl, chest, 1 + s.breath * 0.02);
    this.bib.position.set(0, lerp(hip.y, chest.y, 0.45) - 0.05 * dir.z, lerp(hip.z, chest.z, 0.45) + 0.05 * dir.y);
    this.bib.scale.set(0.083, 0.06 + 0.05 * dir.y, 0.06 + 0.05 * dir.z + 0.012 * dir.y);
    [-1, 1].forEach((side, i) => {
      const hand = i ? q.handL : q.handR, foot = i ? q.footL : q.footR;
      const swing = Math.sin(beat + side * 0.35), back = Math.sin(beat + 2.4 + side * 0.35);
      a.set(side * 0.06, chest.y - 0.01, chest.z + 0.02);
      c.set(hand[0] + side * s.cheer * 0.06, hand[1] + run * 0.045 * Math.max(0, Math.cos(beat)) + s.cheer * 0.2, hand[2] + run * 0.085 * swing);
      if (s.rub) c.x += s.rub * 0.012 * Math.sin(s.t * 9);
      b.addVectors(a, c).multiplyScalar(0.5); b.y -= 0.03 * (1 - run); b.x += side * 0.035 * (1 - run); b.z -= 0.01;
      this.arms[i].set(a, b, c);
      this.hands[i].position.copy(c);
      a.set(side * 0.065, hip.y - 0.01, hip.z);
      c.set(foot[0], foot[1] + 0.022 + run * 0.045 * Math.max(0, Math.cos(beat + 2.4)), foot[2] + run * 0.1 * back);
      b.addVectors(a, c).multiplyScalar(0.5); b.x += side * 0.03; b.z += 0.02 * (1 - run);
      this.legs[i].set(a, b, c);
      this.feet[i].position.set(c.x, c.y, c.z + 0.018);
    });
    a.set(0, hip.y - 0.03, hip.z - 0.1);
    b.set(s.tail * 0.12, q.tailA[0] + hop, hip.z + q.tailA[1]);
    c.set(s.tail * 0.2 + q.tailB[2], q.tailB[0] + hop + 0.05 * run * Math.sin(beat - 1), hip.z + q.tailB[1]);
    this.tail.set(a, b, c);

    this.head.position.set(q.head[0] + s.shake * 0.006 * Math.sin(s.t * 47), q.head[1] + hop + s.bob, q.head[2]);
    this.head.rotation.set((q.turn[0] + s.nod) * DEG, (q.turn[1] + s.look) * DEG, (q.turn[2] + s.tilt) * DEG);
    this.ears.forEach((ear, i) => {
      const side = i ? 1 : -1;
      ear.rotation.set(-0.1 - run * 0.35 - Math.max(0, -s.ears) * 0.5, 0, -side * (0.08 + Math.max(0, -s.ears) * 0.85) + side * 0.16 * Math.max(0, s.ears));
      ear.scale.setScalar(1 + 0.12 * Math.max(0, s.ears));
    });
    this.eyes.forEach((eye, i) => setEye(eye, i ? 1 : -1, s));
    this.brows.forEach((brow, i) => { const side = i ? 1 : -1; brow.position.y = 0.074 + s.wide * 0.008 + s.joy * 0.006; brow.rotation.set(0, side * 0.5, side * s.brow * 0.45 - side * 0.02); });
    const jaw = s.jaw;
    this.smile.visible = jaw < 0.25;
    this.cave.position.set(0, -0.072 - 0.013 * jaw, 0.128);
    this.cave.scale.set(0.024 + 0.012 * jaw, 0.006 + 0.028 * jaw, 0.044);
    this.cave.visible = jaw > 0.05;
    this.teeth.position.set(0, -0.071 - 0.002 * jaw, 0.168);
    this.jaw.position.set(0, -0.078 - 0.032 * jaw, 0.112);
    this.jaw.scale.set(0.032 + 0.008 * jaw, 0.018, 0.042);
  }
}

/* --------------------------------------------------------------- the net -- */

const AROUND = 18;
const UP = 9;

class Net {
  /** `solids`: the balls the net lies over: [x, y, z, r] of the lion as he crouches in it. */
  constructor(solids, centre) {
    this.root = new THREE.Group();
    this.centre = centre;
    this.solids = solids;
    this.knots = [];
    for (let j = 0; j <= UP; j += 1) {
      for (let i = 0; i < AROUND; i += 1) {
        const a = ((i + (j % 2) / 2) / AROUND) * TURN;
        const wander = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453, loose = wander - Math.floor(wander) - 0.5;
        // The two lowest rows lie on the grass: a loose skirt, no two knots alike.
        const p = j === 0 ? this.lie(a, 1.32 + 0.22 * loose) : j === 1 ? this.lie(a, 1.06 + 0.06 * loose) : this.over(a + loose * 0.05, ((j - 1) / (UP - 1)) * HALF);
        this.knots.push({ p, now: V(), up: j < 2 ? 0 : (j - 1) / (UP - 1) });
      }
    }
    // Where the hole will be, and the three ropes across it, all on the net itself.
    const { round: ra, lift: rl } = NET.hole;
    this.hole = this.over(ra * DEG, rl * DEG);
    this.ropes = NET.ropes.map((ra1) => { const at = (l) => this.over(ra1 * DEG, l * DEG, 0.025); const top = at(44), mid = at(22), low = at(3); low.y = 0.03; mid.multiplyScalar(2).sub(V().addVectors(top, low).multiplyScalar(0.5)); return [top, mid, low]; });
    this.face = V(...NET.face);
    this.ties = [];
    const k = (i, j) => j * AROUND + ((i % AROUND) + AROUND) % AROUND;
    for (let j = 0; j < UP; j += 1) {
      for (let i = 0; i < AROUND; i += 1) {
        const odd = j % 2;
        this.ties.push([k(i, j), k(i + odd, j + 1)], [k(i, j), k(i + odd - 1, j + 1)]);
      }
    }
    for (let i = 0; i < AROUND; i += 1) this.ties.push([k(i, 0), k(i + 1, 0)]);
    const rope = this.rope = new THREE.MeshStandardMaterial({ color: '#a87a45', roughness: 0.95 });
    const tube = new THREE.CylinderGeometry(1, 1, 1, 7, 1, true);
    tube.translate(0, 0.5, 0);
    this.lines = mesh(new THREE.BufferGeometry(), rope, this.root);
    this.root.remove(this.lines);
    this.lines = new THREE.InstancedMesh(tube, rope, this.ties.length);
    this.balls = new THREE.InstancedMesh(ball(1, 10, 8), rope, this.knots.length);
    for (const one of [this.lines, this.balls]) { one.frustumCulled = false; this.root.add(one); }
    // The three ropes he bites, across the place where the hole will be: thicker, so the child sees each one go.
    const thick = soft('#a5642e', 0.9);
    this.bitten = NET.ropes.map(() => [0, 1].map(() => { const hose = new Hose(thick, { r0: 0.024, r1: 0.024, rings: 8, sides: 8, caps: 2 }); this.root.add(hose.mesh); return hose; }));
    // A few threads that fly when a rope snaps.
    this.threads = Array.from({ length: 5 }, () => quiet(mesh(new THREE.CapsuleGeometry(0.012, 0.07, 3, 6), thick, this.root)));
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.s = V(); this.d = V(); this.up = V(0, 1, 0);
    this.a = V(); this.b = V(); this.c = V();
  }

  /** A place on the net: `a` round it from the front, `lift` up it. It lies on him as cloth would, bridging the hollows. */
  over(a, lift, out = 0) {
    const { centre } = this;
    const dir = V();
    let sum = 0, n = 0;
    for (const [da, dl] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.26], [0, -0.26], [0.2, 0.18], [-0.2, 0.18], [0.2, -0.18], [-0.2, -0.18]]) {
      const l = Math.max(0, lift + dl), c = Math.cos(l);
      dir.set(Math.sin(a + da) * c, Math.sin(l), Math.cos(a + da) * c);
      let far = 0.42;
      for (const [x, y, z, r] of this.solids) {
        const sx = x - centre.x, sy = y - centre.y, sz = z - centre.z;
        const along = sx * dir.x + sy * dir.y + sz * dir.z, off = sx * sx + sy * sy + sz * sz - along * along;
        if (off < r * r) far = Math.max(far, along + Math.sqrt(r * r - off));
      }
      const w = n ? 1 : 2; sum += far * w; n += w;
    }
    const c = Math.cos(lift), far = sum / n + 0.05 + out;
    return V(Math.sin(a) * c, Math.sin(lift), Math.cos(a) * c).multiplyScalar(far).add(centre);
  }

  /** A place on the grass round him. */
  lie(a, k) { const p = this.over(a, 0.1); p.set(this.centre.x + (p.x - this.centre.x) * k, 0.02, this.centre.z + (p.z - this.centre.z) * k); return p; }

  /** s: { fall 0–1, hole 0–1, snaps:[seconds since each bite], push:Vector3, slump 0–1, t } */
  set(s) {
    const { centre, d, m, q, hole } = this;
    const wide = NET.hole.r, R = wide * s.hole;
    for (const knot of this.knots) {
      const p = knot.now.copy(knot.p);
      // He pushes: the net goes with his head, less lower down.
      p.addScaledVector(s.push, knot.up * knot.up);
      // The hole: every knot near it is drawn back, all round.
      if (R > 0) {
        d.subVectors(p, hole);
        const far = d.length() || 0.001;
        p.addScaledVector(d, (R * Math.exp(-far / (wide * 1.1))) / far);
        if (p.y < 0.02) p.y = 0.02;
      }
      // In front of his face the net hangs a little open, so the child always sees how he feels.
      d.subVectors(p, this.face);
      const near = d.length() || 0.001;
      p.addScaledVector(d, ((0.2 + 0.1 * Math.min(1, s.hole)) * Math.exp(-((near / 0.32) ** 2))) / near);
      // Falling out of the tree: a bunch at first, opening as it comes down.
      if (s.fall < 1) {
        const open = (0.28 + 0.72 * smooth(s.fall * 1.25)) * (knot.up ? 1 : 0.72 + 0.28 * s.fall);
        if (!knot.up) p.y -= 0.16 * (1 - s.fall);
        p.x = lerp(NET.from[0], p.x, open); p.z = lerp(NET.from[2], p.z, open);
        p.y = p.y * (0.45 + 0.55 * s.fall) + (1 - s.fall * s.fall) * NET.from[1];
      }
      // Empty, it sinks into a soft heap where it stood.
      if (s.slump > 0) {
        p.y = lerp(p.y, 0.03 + 0.16 * knot.up + 0.05 * Math.sin(p.x * 9 + p.z * 7), s.slump);
        p.x = lerp(p.x, NET.heap[0] + (p.x - centre.x) * 0.72, s.slump); p.z = lerp(p.z, NET.heap[1] + (p.z - centre.z) * 0.5, s.slump);
      }
    }
    this.ties.forEach(([i, j], n) => {
      const a = this.knots[i].now, b = this.knots[j].now;
      d.subVectors(b, a);
      const long = d.length();
      const across = R > 0.06 && s.slump < 0.5 && this.b.addVectors(a, b).multiplyScalar(0.5).distanceTo(hole) < R * 0.86;
      q.setFromUnitVectors(this.up, d.multiplyScalar(1 / (long || 1)));
      m.compose(a, q, across ? this.s.set(0, 0, 0) : this.s.set(0.0098, long, 0.0098));
      this.lines.setMatrixAt(n, m);
    });
    this.lines.instanceMatrix.needsUpdate = true;
    q.identity();
    this.knots.forEach((knot, n) => this.balls.setMatrixAt(n, m.compose(knot.now, q, this.s.setScalar(0.019))));
    this.balls.instanceMatrix.needsUpdate = true;

    this.ropes.forEach(([top, bend, low], n) => {
      const since = s.snaps[n];
      const show = s.fall >= 1 && s.slump < 0.02;
      const [e, f, g] = [this.a, this.b, this.c];
      this.bitten[n].forEach((hose, half) => {
        hose.mesh.visible = show;
        if (!show) return;
        const end = half ? low : top;
        // Half of the rope: from its end to the middle, where he bites.
        e.copy(end).addScaledVector(s.push, half ? 0 : 0.7);
        // Its end is tied to the net, and goes back with the rim of the hole.
        if (R > 0) { d.subVectors(e, hole); const far = d.length(); e.addScaledVector(d, (R * Math.exp(-far / (wide * 1.1))) / far); e.y = Math.max(0.03, e.y); }
        f.addVectors(end, bend).multiplyScalar(0.5);
        g.copy(top).addScaledVector(bend, 2).add(low).multiplyScalar(0.25);
        if (since < 0) { const pull = s.gnaw[n]; g.x += pull * (0.035 + 0.018 * Math.sin(s.t * 30)); g.z += pull * 0.03; f.lerp(g, pull * 0.12); hose.set(e, f, g); return; }
        // Snap: the two halves fly apart, swing and hang; as the hole opens they draw back to its rim.
        const k = 1 - Math.exp(-since * 9), swing = Math.exp(-since * 2.4) * Math.sin(since * 16) * 0.13;
        const short = 1 - 0.62 * smooth(s.hole);
        if (half) { g.set(lerp(g.x, low.x + 0.16, k) + swing * 0.4, lerp(g.y, 0.09, k), lerp(g.z, low.z + 0.12, k)); f.set(lerp(f.x, low.x + 0.03, k), lerp(f.y, 0.17, k), lerp(f.z, low.z + 0.05, k)); }
        else { g.set(lerp(g.x, e.x + 0.03, k) + swing, lerp(g.y, e.y - 0.36 * short, k), lerp(g.z, e.z + 0.12 * short, k)); f.set(lerp(f.x, e.x + 0.02, k), lerp(f.y, e.y - 0.12 * short, k), lerp(f.z, e.z + 0.14 * short, k)); }
        hose.set(e, f, g);
      });
    });
    let last = -1, which = 0;
    s.snaps.forEach((since, n) => { if (since >= 0 && since < 0.6) { last = since; which = n; } });
    this.threads.forEach((one, i) => {
      one.visible = last >= 0;
      if (last < 0) return;
      const [top, bend, low] = this.ropes[which];
      const mid = this.c.copy(top).addScaledVector(bend, 2).add(low).multiplyScalar(0.25);
      const a = (i / 5) * TURN + which;
      one.position.set(mid.x + Math.cos(a) * last * 0.55, mid.y + Math.sin(a) * last * 0.5 + last * 0.35 - last * last * 1.8, mid.z + 0.06 + last * 0.25);
      one.rotation.set(0, 0, a + last * 9);
      one.scale.setScalar(1.3 - last);
    });
  }
}

/* ------------------------------------------------------------ small things -- */

function heartShape() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.42);
  s.bezierCurveTo(-0.16, -0.26, -0.5, -0.02, -0.5, 0.22);
  s.bezierCurveTo(-0.5, 0.42, -0.36, 0.5, -0.24, 0.5);
  s.bezierCurveTo(-0.12, 0.5, -0.03, 0.43, 0, 0.32);
  s.bezierCurveTo(0.03, 0.43, 0.12, 0.5, 0.24, 0.5);
  s.bezierCurveTo(0.36, 0.5, 0.5, 0.42, 0.5, 0.22);
  s.bezierCurveTo(0.5, -0.02, 0.16, -0.26, 0, -0.42);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 4, curveSegments: 12 });
  g.translate(0, 0, -0.06);
  return g;
}

/** A letter z, one unit tall, for his sleep. */
function zedShape() {
  const s = new THREE.Shape();
  [[-0.4, 0.5], [0.4, 0.5], [0.4, 0.3], [-0.1, -0.3], [0.4, -0.3], [0.4, -0.5], [-0.4, -0.5], [-0.4, -0.3], [0.1, 0.3], [-0.4, 0.3]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
}

const clearStuff = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false, toneMapped: false });

/** Where a path is at second `t`: [[second, [x, y, z], on], …]. `spot` turns a place on the lion into a place on the stand. */
function along(path, t, spot, out) {
  const n = path.length;
  if (n === 1 || t <= path[0][0]) return out.copy(spot(path[0]));
  if (t >= path[n - 1][0]) return out.copy(spot(path[n - 1]));
  let i = 0;
  while (t >= path[i + 1][0]) i += 1;
  const long = path[i + 1][0] - path[i][0];
  const u = (t - path[i][0]) / long;
  const a = spot(path[i]).clone(), b = spot(path[i + 1]).clone();
  const slope = (k) => {
    // At rest where it waits, and where it is told to stop.
    if (k <= 0 || k >= n - 1 || path[k][3]) return V();
    const before = spot(path[k - 1]).clone(), here = spot(path[k]).clone(), after = spot(path[k + 1]).clone();
    if (before.distanceTo(here) < 1e-4 || after.distanceTo(here) < 1e-4) return V();
    return after.sub(before).multiplyScalar(1 / (path[k + 1][0] - path[k - 1][0]));
  };
  const ma = slope(i), mb = slope(i + 1);
  const u2 = u * u, u3 = u2 * u;
  out.set(0, 0, 0).addScaledVector(a, 2 * u3 - 3 * u2 + 1).addScaledVector(ma, (u3 - 2 * u2 + u) * long).addScaledVector(b, 3 * u2 - 2 * u3).addScaledVector(mb, (u3 - u2) * long);
  const hop = path[i + 1][2] === 'hop' || path[i + 1][4] ? (path[i + 1][4] ?? 0.12) : 0;
  out.y += hop * 4 * u * (1 - u);
  return out;
}

/* -------------------------------------------------------------- the play -- */

AFRAME.registerComponent('sherchooha', {
  schema: {
    /** How big the lion and the mouse are drawn (1: a sitting lion 1.9 m, a standing mouse 0.6 m). */
    lion: { type: 'number', default: 1 },
    mouse: { type: 'number', default: 1 },
    /** The round of light behind: how wide from its middle, where, and its colours by day and at the end. */
    glow: { type: 'number', default: 2.1 },
    glowAt: { type: 'vec3', default: { x: 0, y: 0.9, z: -1.9 } },
    day: { type: 'color', default: '#cfeaf0' },
    evening: { type: 'color', default: '#ffdf9c' },
  },

  init() {
    const d = this.data;
    const root = this.root = new THREE.Group();
    this.lion = new Lion(d.lion);
    this.mouse = new Mouse(d.mouse);
    root.add(this.lion.root, this.mouse.root);
    this.lionState = { pose: {}, reach: [0, 0], reachAt: V() };
    this.mouseState = { pose: {} };

    // The net is cut to fit the lion as he crouches in it.
    const q = LION_POSES.caught, k = d.lion, yaw = NET.lion.yaw * DEG;
    const out = (x, y, z, r) => [NET.lion.at[0] + (x * Math.cos(yaw) + z * Math.sin(yaw)) * k, y * k, NET.lion.at[2] + (-x * Math.sin(yaw) + z * Math.cos(yaw)) * k, r * k];
    const solids = [out(0, q.hip[0], q.hip[1], 0.43), out(0, q.chest[0], q.chest[1], 0.44), out(0, q.head[1] - 0.02, q.head[2] - 0.05, 0.64), out(0, q.head[1] - 0.05, q.head[2] + 0.2, 0.42), out(0, 0.12, q.pawL[2], 0.42)];
    const centre = out(0, 0.3, 0.02, 0);
    this.net = new Net(solids, V(centre[0], centre[1], centre[2]));
    root.add(this.net.root);

    // The light behind.
    this.glow = quiet(mesh(new THREE.CircleGeometry(d.glow, 96), new THREE.MeshBasicMaterial({ color: d.day, fog: false, toneMapped: false }), root));
    this.dayInk = new THREE.Color(d.day); this.eveningInk = new THREE.Color(d.evening);

    // z z z.
    const zed = zedShape();
    this.zeds = [0, 1, 2].map(() => quiet(mesh(zed, clearStuff('#5b7fa6'), root)));
    // A puff of cross breath from each side of his nose.
    this.puffs = Array.from({ length: 8 }, () => quiet(mesh(ball(1, 14, 10), clearStuff('#ffffff'), root)));
    // The roar in the air: three soft bows that open out from his mouth.
    this.waves = [0, 1, 2].map(() => { const g = new THREE.TorusGeometry(1, 0.055, 10, 40, 1.7); g.rotateZ(-0.85); return quiet(mesh(g, clearStuff('#f29a4a'), root)); });
    // Hearts.
    const heart = heartShape();
    this.hearts = [0, 1, 2].map(() => quiet(mesh(heart, new THREE.MeshStandardMaterial({ color: '#ff7d9a', roughness: 0.5, emissive: '#ff7d9a', emissiveIntensity: 0.3, transparent: true }), root)));
    this.buildThought(root);

    this.el.setObject3D('mesh', root);
    this.scores = new Map();
    this.v = Array.from({ length: 8 }, () => V());
    this.euler = new THREE.Euler(0, 0, 0, 'YXZ');
    this.called = -1;
    this.tick();
  },

  /** What the mouse promises: a white cloud, and in it a tiny mouse who pulls a rope off a tiny lion. */
  buildThought(root) {
    const cloud = this.thought = group(root);
    const puffs = [[-0.36, -0.03, 0.2], [-0.17, 0.13, 0.22], [0.1, 0.15, 0.23], [0.34, 0.04, 0.21], [0.2, -0.13, 0.2], [-0.08, -0.15, 0.2], [-0.26, -0.13, 0.17], [0, 0, 0.26], [0.36, -0.08, 0.16]];
    const disc = (x, y, z, r, color) => ({ geometry: new THREE.CircleGeometry(r, 36), matrix: place(x, y, z), color });
    const flat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false });
    quiet(mesh(mergeParts([...puffs.map(([x, y, r]) => disc(x, y, 0, r + 0.014, '#9fc1d6')), ...puffs.map(([x, y, r]) => disc(x, y, 0.006, r, '#ffffff'))]), flat, cloud));
    this.dots = [[0.05, 0.03], [0.4, 0.045], [0.75, 0.06]].map(([k, r]) => { const one = quiet(mesh(mergeParts([disc(0, 0, 0, r + 0.012, '#9fc1d6'), disc(0, 0, 0.005, r, '#ffffff')]), flat, root)); one.userData.k = k; return one; });
    const inside = group(cloud, 0, -0.155, 0.05);
    inside.scale.set(1, 1, 0.25);
    this.tinyLion = new Lion(0.235);
    this.tinyLion.root.position.set(-0.1, 0, 0);
    this.tinyLion.root.rotation.y = 40 * DEG;
    this.tinyMouse = new Mouse(0.36);
    this.tinyMouse.root.position.set(0.29, 0, 0.1);
    this.tinyMouse.root.rotation.y = -62 * DEG;
    inside.add(this.tinyLion.root, this.tinyMouse.root);
    this.tinyRope = new Hose(soft('#b98044'), { r0: 0.0085, r1: 0.0085, rings: 14, sides: 6, caps: 1 });
    this.tinyRopes = [this.tinyRope, new Hose(soft('#b98044'), { r0: 0.0085, r1: 0.0085, rings: 14, sides: 6, caps: 1 })];
    for (const rope of this.tinyRopes) inside.add(rope.mesh);
    cloud.traverse((o) => { if (o.isMesh) quiet(o); });
  },

  /** The step's score in the language being spoken, worked out once. */
  score(step) {
    const key = `${step} ${spoken()}`;
    if (!this.scores.has(key)) this.scores.set(key, scoreOf(step, spoken()));
    return this.scores.get(key);
  },

  tick() {
    if (!this.root || !this.el.object3D.visible) return;
    const step = stepNumber();
    const t = stepSeconds();
    const score = this.score(step);
    if (!score) return;
    this.playLion(score.lion, t, step);
    this.playMouse(score.mouse, t, step);
    this.playNet(score.net, t);
    this.playThings(score, t);
    if (score.calls !== undefined) {
      if (t < score.calls) this.called = -1;
      else if (this.called !== step) { this.called = step; if (t - score.calls < 0.4) this.el.emit('performer-calls', { id: this.el.id }); }
    } else this.called = -1;
  },

  playLion(p, t, step) {
    const lion = this.lion, s = this.lionState;
    const at = now(p.at, t), yaw = now(p.yaw, t);
    lion.root.position.set(at[0], at[1], at[2]);
    lion.root.rotation.set(0, yaw * DEG, 0);
    poseNow(p.pose, t, LION_POSES, s.pose);
    // Walking: his paws take turns.
    const walk = now(p.walk, t, 0);
    if (walk > 0) {
      const beat = t * 6.4;
      ['pawR', 'footL', 'pawL', 'footR'].forEach((name, i) => {
        const turn = beat + (i > 1 ? Math.PI : 0);
        s.pose[name][1] += walk * 0.1 * Math.max(0, Math.sin(turn));
        s.pose[name][2] += walk * 0.13 * Math.cos(turn);
      });
      s.pose.chest[0] += walk * 0.018 * Math.sin(beat * 2); s.pose.head[1] += walk * 0.022 * Math.sin(beat * 2 + 0.6);
    }
    const laugh = now(p.laugh, t, 0);
    const ha = Math.sin(t * 15);
    const deep = now(p.sleep, t, 0);
    s.breath = lerp(0.5 * Math.sin(t * 2), 2.6 * Math.sin((t * TURN) / 3.1), deep) + laugh * ha * 0.9;
    s.bob = laugh * 0.02 * ha + 0.0;
    s.pose.hip[0] += laugh * 0.012 * ha; s.pose.chest[0] += laugh * 0.022 * ha;
    s.nod = now(p.nod, t, 0) + laugh * (4 * ha);
    s.look = now(p.look, t, 0) + now(p.strain, t, 0) * 7 * Math.sin(t * 7);
    s.tilt = now(p.tilt, t, 0) + laugh * 5 * Math.sin(t * 3.4);
    s.tail = now(p.wag, t, 0) * Math.sin(t * 5.2) + 0.12 * Math.sin(t * 1.3) * (1 - deep);
    s.brow = now(p.brow, t, 0); s.lid = now(p.lid, t, 0); s.wide = now(p.wide, t, 0);
    s.joy = Math.max(now(p.joy, t, 0), laugh); s.shut = Math.max(deep, now(p.shut, t, 0));
    s.ears = now(p.ears, t, 0); s.puff = now(p.puff, t, 0);
    s.jaw = Math.max(now(p.jaw, t, 0), laugh * (0.62 + 0.2 * ha), talking(p.talk, t) * 0.42);
    const gaze = now(p.gaze, t, [0, 0]);
    s.gazeX = gaze[0]; s.gazeY = gaze[1];
    s.blink = (t + step * 1.7) % 3.9 > 3.77;
    // A paw that goes where it is told: over the mouse. (R is the one on the child's side.)
    s.reach[0] = now(p.reach, t, 0); s.reach[1] = 0;
    s.pawTip = now(p.pawTip, t, 0);
    if (s.reach[0] > 0) {
      lion.root.updateMatrix();
      s.reachAt.fromArray(now(p.reachAt, t, [0, 0, 0])).applyMatrix4(new THREE.Matrix4().copy(lion.root.matrix).invert());
      s.reachAt.y += 0.1;
    }
    lion.root.updateWorldMatrix(true, false);
    lion.set(s);
    lion.head.updateMatrix();
    lion.root.updateMatrix();
    (this.headAt ??= new THREE.Matrix4()).multiplyMatrices(lion.root.matrix, lion.head.matrix);
  },

  playMouse(p, t, step) {
    const mouse = this.mouse, s = this.mouseState;
    const [here, next, prev, flat] = this.v;
    const spot = (one) => (one[2] === 'head' ? flat.fromArray(one[1]).applyMatrix4(this.headAt) : flat.fromArray(one[1]));
    along(p.path, t, spot, here);
    along(p.path, t + 0.04, spot, next);
    along(p.path, t - 0.04, spot, prev);
    const vx = (next.x - prev.x) / 0.08, vy = (next.y - prev.y) / 0.08, vz = (next.z - prev.z) / 0.08;
    const level = Math.hypot(vx, vz), speed = Math.hypot(level, vy);
    const run = smooth((speed - 0.12) / 0.5) * (1 - now(p.jump, t, 0));
    poseNow(p.pose, t, MOUSE_POSES, s.pose);
    blend(s.pose, MOUSE_POSES.run, run);
    s.run = run;
    s.t = t;
    s.stride = t * 17;
    let yaw = now(p.face, t, 0) * DEG;
    if (level > 0.03) { const way = Math.atan2(vx, vz); yaw += Math.atan2(Math.sin(way - yaw), Math.cos(way - yaw)) * run; }
    const climb = run > 0 ? -Math.atan2(vy, level + 0.12) * run * 0.85 : 0;
    mouse.root.visible = here.y > -0.55;
    mouse.root.position.copy(here);
    // Below the back of the stand nobody sees him: he is gone before his tail can show.
    mouse.root.scale.setScalar(mouse.size * (0.05 + 0.95 * smooth((here.y + 0.55) / 0.35)));
    mouse.root.position.x += now(p.shake, t, 0) * 0.006 * Math.sin(t * 43);
    mouse.root.rotation.copy(this.euler.set(climb, yaw, now(p.lean, t, 0) * DEG, 'YXZ'));
    s.shake = now(p.shake, t, 0);
    s.rub = now(p.rub, t, 0);
    s.cheer = now(p.cheer, t, 0);
    const hop = now(p.hop, t, 0) * Math.abs(Math.sin(t * 7.5)) * 0.085;
    mouse.root.position.y += hop;
    s.breath = Math.sin(t * 3.2);
    s.bob = 0.004 * Math.sin(t * 3.2);
    s.nod = now(p.nod, t, 0) * (1 - run); s.look = now(p.look, t, 0) * (1 - run * 0.4); s.tilt = now(p.tilt, t, 0);
    s.brow = now(p.brow, t, 0); s.lid = 0; s.wide = now(p.wide, t, 0); s.joy = now(p.joy, t, 0); s.shut = 0;
    s.ears = now(p.ears, t, 0);
    s.tail = Math.sin(t * 2.6) * 0.8;
    s.jaw = Math.max(now(p.jaw, t, 0), talking(p.talk, t) * 0.9);
    const bite = p.bites?.reduce((most, b) => Math.max(most, 1 - Math.abs(t - b) / 0.13), 0) ?? 0;
    if (p.gnaw) s.jaw = Math.max(s.jaw, now(p.gnaw, t, 0) * (0.45 + 0.45 * Math.sin(t * 26)));
    if (bite > 0) { s.nod += bite * 9; s.jaw = Math.max(s.jaw * (1 - bite), 0); }
    const gaze = now(p.gaze, t, [0, 0]);
    s.gazeX = gaze[0]; s.gazeY = gaze[1];
    s.blink = (t + step * 2.3) % 3.3 > 3.18 && s.joy < 0.5;
    mouse.set(s);
    this.mouseAt = here;
  },

  playNet(p, t) {
    this.net.root.visible = Boolean(p) && t >= (p.from ?? -1);
    if (!this.net.root.visible) return;
    const strain = now(p.strain, t, 0);
    const heave = this.v[4].set(0.05 * Math.sin(t * 7), 0.05 * Math.sin(t * 9 + 1), 0.05 * Math.cos(t * 7)).multiplyScalar(strain);
    const fall = p.falls === undefined ? 1 : clamp01((t - p.falls) / 0.62);
    if (p.falls !== undefined) { const b = t - p.falls - 0.62; if (b > 0) heave.y += 0.09 * Math.sin(b * 13) * Math.exp(-b * 5); }
    this.net.set({
      t, fall, push: heave, slump: now(p.slump, t, 0), hole: now(p.hole, t, 0),
      snaps: (p.snaps ?? [99, 99, 99]).map((b) => (b === 99 ? (p.cut ? 50 : -1) : t - b)),
      gnaw: (p.snaps ?? []).map((b, i) => (t < b && t > (i ? p.snaps[i - 1] + 0.12 : b - 1.7) ? 1 : 0)).concat([0, 0, 0]),
    });
  },

  playThings(score, t) {
    const [head, spot, a, b] = this.v.slice(4);
    const place3 = (x, y, z) => spot.set(x, y, z).applyMatrix4(this.headAt);

    // The light behind: for "some days later" it goes down like the sun, and comes up again.
    const down = now(score.sun, t, 0);
    const { glowAt } = this.data;
    this.glow.position.set(glowAt.x, glowAt.y - down * 2.6, glowAt.z);
    this.glow.material.color.copy(this.dayInk).lerp(this.eveningInk, clamp01(Math.max(now(score.gold, t, 0), down)));

    const zzz = now(score.zzz, t, 0);
    head.copy(place3(0.12, 0.52, 0.1));
    this.zeds.forEach((zed, i) => {
      const u = ((t / 3.1 + i / 3) % 1);
      zed.visible = zzz > 0.05;
      zed.position.set(head.x + 0.12 + u * 0.5 + 0.05 * Math.sin(u * 7), head.y + 0.02 + u * 0.62, head.z);
      zed.scale.setScalar(0.09 + 0.12 * u);
      zed.rotation.z = -0.12 + 0.14 * Math.sin(u * 6);
      zed.material.opacity = zzz * Math.min(smooth(u / 0.15), 1 - smooth((u - 0.75) / 0.25));
    });

    this.puffs.forEach((puff, i) => {
      const side = i % 2 ? 1 : -1, late = Math.floor(i / 2) * 0.07;
      const u = score.breaths ? Math.max(...score.breaths.map((x) => { const k = (t - x - late) / 0.75; return k > 0 && k < 1 ? k : -1; })) : -1;
      puff.visible = u > 0;
      if (u <= 0) return;
      puff.position.copy(place3(side * (0.17 + u * 0.24), -0.1 - 0.1 * u + late * 0.3, 0.4 + u * 0.2));
      puff.scale.setScalar(0.03 + 0.055 * smooth(u * 1.6) - late * 0.05);
      puff.material.opacity = 0.95 * (1 - smooth((u - 0.45) / 0.55));
    });

    const roars = score.roars ?? [];
    a.copy(place3(0, -0.16, 0.42));
    this.waves.forEach((wave, i) => {
      let u = -1;
      for (const r of roars) { const k = (t - r - i * 0.2) / 0.95; if (k > 0 && k < 1) u = k; }
      wave.visible = u > 0;
      if (u <= 0) return;
      wave.position.copy(a);
      wave.rotation.set(0, 0, score.roarWay ?? 0.7);
      wave.scale.setScalar(0.3 + u * 0.95);
      wave.material.opacity = 0.72 * Math.min(smooth(u / 0.12), 1 - smooth((u - 0.4) / 0.6));
    });

    const thought = now(score.thought, t, 0);
    this.thought.visible = thought > 0.02;
    if (this.thought.visible) {
      const at = score.thoughtAt;
      this.thought.position.set(at[0], at[1], at[2]);
      this.thought.scale.setScalar(Math.max(0.01, thought) * (score.thoughtWide ?? 1));
      const ls = { ...this.lionState, pose: poseNow([[0, 'caught']], t, LION_POSES, {}), reach: [0, 0], breath: Math.sin(t * 3), bob: 0, nod: 0, look: 0, tilt: 4, tail: Math.sin(t * 4) * 0.4, brow: -0.2, lid: 0, wide: 0, joy: t % 3 > 1.4 ? 1 : 0, shut: 0, ears: 0, puff: 0, jaw: 0, gazeX: 0.6, gazeY: -0.3, blink: false };
      this.tinyLion.set(ls);
      const pull = 0.5 + 0.5 * Math.sin(t * 3.4);
      const ms = { ...this.mouseState, pose: poseNow([[0, 'bite']], t, MOUSE_POSES, {}), run: 0, t, stride: 0, shake: 0, rub: 0, cheer: 0, breath: 0, bob: 0, nod: 0, look: 30, tilt: 0, brow: 0, wide: 0, joy: 0, ears: 0.4, jaw: 0, gazeX: 0, gazeY: 0, blink: false };
      this.tinyMouse.root.rotation.x = -0.12 * pull;
      this.tinyMouse.set(ms);
      this.tinyRopes[0].set(this.v[0].set(-0.32, 0.02, 0.4), this.v[1].set(-0.1, 0.62, 0.7), this.v[2].set(0.235 + 0.02 * pull, 0.1, 0.35));
      this.tinyRopes[1].set(this.v[0].set(-0.26, 0.02, 0.4), this.v[1].set(-0.22, 0.42, 0.7), this.v[2].set(0.06, 0.02, 0.35));
    }
    this.dots.forEach((dot) => {
      const k = dot.userData.k, on = clamp01(thought * 1.6 - k * 0.6);
      dot.visible = thought > 0.02 && on > 0.02;
      if (!dot.visible) return;
      const from = score.thoughtFrom, to = score.thoughtTo;
      dot.position.set(lerp(from[0], to[0], k), lerp(from[1], to[1], k), lerp(from[2], to[2], k));
      dot.scale.setScalar(on);
    });

    this.hearts.forEach((heart, i) => {
      const from = score.hearts?.[i];
      const u = from === undefined ? -1 : (t - from) / 2.6;
      heart.visible = u > 0 && u < 1;
      if (!heart.visible) return;
      b.fromArray(score.heartAt);
      heart.position.set(b.x + [0, -0.12, 0.12][i] * (0.5 + u) + 0.02 * Math.sin(u * 7), b.y + 0.42 * (1 - (1 - u) * (1 - u)), b.z);
      heart.scale.setScalar(0.19 * (0.3 + 0.7 * smooth(u / 0.2)) * (1 - i * 0.2));
      heart.rotation.z = 0.15 * Math.sin(u * 7 + i);
      heart.material.opacity = Math.min(smooth(u / 0.1), 1 - smooth((u - 0.7) / 0.3));
    });
  },

  highlightAnchor() { return { radius: 1, thickness: 0.02, opacity: 0 }; },

  remove() { this.el.removeObject3D('mesh'); },
});

/** A mouth that talks: 0–1, while the voice says what he says ([[from, to], …]). */
function talking(list, t) {
  if (!list) return 0;
  for (const [from, to] of list) if (t > from && t < to) return Math.min(1, (t - from) * 8, (to - t) * 8) * (0.35 + 0.65 * Math.abs(Math.sin(t * 9.5) * Math.sin(t * 5.3 + 1)));
  return 0;
}

/* ------------------------------------------------------------- the place -- */

AFRAME.registerComponent('sherstand', {
  schema: {
    /** Half its width and half its depth, and how high its top is, in metres. */
    wide: { type: 'number', default: 2.4 },
    deep: { type: 'number', default: 1.15 },
    high: { type: 'number', default: 0.55 },
    grass: { type: 'color', default: '#a6d67a' },
    side: { type: 'color', default: '#93c76c' },
    foot: { type: 'color', default: '#7fb65c' },
    /** The tree: where its foot is from the middle of the stand, and the green of its crown. */
    tree: { type: 'vec3', default: { x: -1.5, y: 0, z: -0.6 } },
    leaf: { type: 'color', default: '#7cc06a' },
    bark: { type: 'color', default: '#a9764b' },
  },

  init() {
    const d = this.data;
    const root = new THREE.Group();
    const lip = 0.05;
    const profile = [
      [0, d.high], [1 - lip * 1.4, d.high], [1 - lip * 0.6, d.high - 0.008], [1 - lip * 0.15, d.high - 0.03], [1, d.high - 0.07], [1.006, d.high * 0.45], [1.012, 0],
    ].map(([r, y]) => new THREE.Vector2(r, Math.max(0, y))).reverse();
    const shape = new THREE.LatheGeometry(profile, 96);
    const top = new THREE.Color(d.grass), side = new THREE.Color(d.side), foot = new THREE.Color(d.foot), c = new THREE.Color();
    const spot = shape.attributes.position, ink = new Float32Array(spot.count * 3);
    for (let i = 0; i < spot.count; i += 1) {
      const y = spot.getY(i);
      if (y >= d.high - 0.009) c.copy(top); else c.copy(foot).lerp(side, clamp01(y / (d.high - 0.07)));
      ink.set([c.r, c.g, c.b], i * 3);
    }
    shape.setAttribute('color', new THREE.BufferAttribute(ink, 3));
    shape.scale(d.wide, 1, d.deep);
    shape.computeVertexNormals();
    root.add(new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 })));

    // One tree: a plump trunk with two short boughs, and a crown of a few big soft balls.
    const tree = group(root, d.tree.x, d.high, d.tree.z);
    const bark = soft(d.bark, 0.95);
    const trunk = new Hose(bark, { r0: 0.2, r1: 0.12, rMid: 0.125, rings: 10, sides: 20 });
    trunk.set(V(0, -0.05, 0), V(-0.05, 0.8, 0), V(0.06, 1.65, 0));
    const bough = new Hose(bark, { r0: 0.085, r1: 0.06, rings: 6, sides: 12 });
    bough.set(V(0.02, 1.15, 0), V(0.2, 1.4, 0.02), V(0.5, 1.7, 0.05));
    tree.add(trunk.mesh, bough.mesh);
    const crown = [[-0.42, 1.95, 0, 0.46], [0.08, 2.3, -0.1, 0.56], [0.55, 2.02, 0.02, 0.5], [0.95, 1.92, 0.05, 0.36], [0.08, 1.92, 0.18, 0.5], [0.62, 2.3, -0.1, 0.4], [-0.3, 2.32, -0.05, 0.38]];
    tree.add(new THREE.Mesh(mergeParts(crown.map(([x, y, z, r]) => ({ geometry: ball(r, 30, 22), matrix: place(x, y, z), color: d.leaf, shade: [0.94, 1.03] }))), paint()));
    this.el.setObject3D('mesh', root);
  },

  highlightAnchor() { return { radius: this.data.wide, thickness: 0.02, opacity: 0 }; },
  remove() { this.el.removeObject3D('mesh'); },
});
