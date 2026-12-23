/**
 * Action words as a little play, on one low round stand close to the child
 * (tools/build/actionwords.js). Every word is DONE, big and clear, by one
 * boy, one girl, a duck or a bird, at the moment the voice says it.
 *
 *   kriyanatak   the page (one warm colour all round), the stand with a pale
 *                round of light behind, the players, and the solid words
 *
 * The acts, in step order:
 *
 *   hello    the two run in and wave, then a hop, a clap and a twirl
 *   run      the boy runs across the stand and back, arms pumping
 *   jump     the girl crouches and jumps high, three times, plaits flying
 *   walk     the boy strolls across, much slower than he ran
 *   clap     both clap in time, a puff of sparks where the hands meet
 *   wave     the girl waves a big wave straight at the child
 *   swim     a duck paddles up and down a round pond set into the stand
 *   fly      a bird flaps up, flies two big loops and lands
 *   eat      the boy peels a banana and takes three bites; it gets shorter
 *   sleep    the boy lies on a mat, eyes shut, his chest rising; z z z
 *   read     the girl sits with a big picture book and turns its pages
 *   all      each word is done again as it is said, and joins a wall of words
 *
 * A word comes at the second it is spoken. The four languages' clips are of
 * different lengths, so `cues` has the seconds for each of them. A word also
 * does its own action as it lands: RUN slides in leaning, JUMP hops, CLAP
 * claps together out of two halves, SLEEP sinks slowly.
 *
 * Everything moves on the step's own clock (lesson-seconds.js): every headset
 * shows the same moment, and Pause holds it.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { mergeParts, place } from './terrain.js';

const clamp = (k, a = 0, b = 1) => Math.min(b, Math.max(a, k));
const smooth = (k) => { const c = clamp(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.25) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** Something that pops: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.35) => { const u = clamp((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.25 * Math.sin(Math.PI * u)); };

const PI = Math.PI, TAU = PI * 2;
const DOWN = new THREE.Vector3(0, -1, 0);
const vec = (x, y, z) => new THREE.Vector3(x, y, z);
const A = vec(), B = vec(), C = vec(), D = vec(), Q = new THREE.Quaternion(), R = new THREE.Quaternion();
const tint = new THREE.Color();

/**
 * The language the class is hearing: the folder of the clip the narrator is
 * playing (a headset is told the language only that way), or else the page's.
 */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}
function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

const ball = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b);
const capsule = (r, long, a = 12) => new THREE.CapsuleGeometry(r, long, 5, a);

/** What everything lit is made of. This play's own, so that it can be dimmed for sleep. */
let stuff = null;
const cloth = () => (stuff ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, side: THREE.DoubleSide }));

/** One lit mesh of plain colours. */
function solid(parts, { cast = true, take = false } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), cloth());
  mesh.userData.castShadow = cast;
  mesh.userData.receiveShadow = take;
  return mesh;
}
/** One mesh of one colour that the light does not change. */
function plain(geometry, color, more = {}) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false, side: THREE.DoubleSide, ...more }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}
const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent?.add(g); return g; };

let dotMap = null;
/** A soft round dot. */
function softDot() {
  if (dotMap) return dotMap;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.7)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  dotMap = new THREE.CanvasTexture(canvas);
  dotMap.colorSpace = THREE.SRGBColorSpace;
  return dotMap;
}
function puff(color) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  s.userData.castShadow = false;
  s.visible = false;
  return s;
}
function starShape(r, inner = 0.46) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const a = PI / 2 + (i / 10) * TAU, d = i % 2 ? r * inner : r;
    if (i) s.lineTo(Math.cos(a) * d, Math.sin(a) * d); else s.moveTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  return new THREE.ShapeGeometry(s);
}

/* ------------------------------------------------------------ the page -- */

/** The page: one warm colour all round, a touch deeper overhead. Its material's colour dims it. */
function pageDome(radius, top, low) {
  const geometry = new THREE.SphereGeometry(radius, 40, 28);
  const p = geometry.getAttribute('position');
  const colour = new Float32Array(p.count * 3);
  const a = new THREE.Color(low), b = new THREE.Color(top);
  for (let i = 0; i < p.count; i += 1) {
    tint.copy(a).lerp(b, smooth((Math.asin(clamp(p.getY(i) / radius, -1, 1)) * 57.3 + 6) / 46));
    colour.set([tint.r, tint.g, tint.b], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  const mesh = plain(geometry, '#ffffff', { vertexColors: true, side: THREE.BackSide, depthWrite: false });
  mesh.renderOrder = -9;
  mesh.frustumCulled = false;
  return mesh;
}

/* --------------------------------------------------------- the children -- */

const INK = '#3a2414';

/** A face's pieces, each its own mesh so it can be shown or hidden. `r` is the head's half-width. */
function face(r) {
  const f = {};
  const wide = r * 0.37, y = -r * 0.06, z = r * 0.88;
  const no = { cast: false };
  const arcs = (turn, lift) => solid([-1, 1].map((s) => ({
    geometry: new THREE.TorusGeometry(r * 0.13, r * 0.034, 6, 14, PI),
    matrix: place(s * wide, y + lift, z + r * 0.035, { rz: turn }), color: INK,
  })), no);
  f.open = group();
  f.open.add(solid([-1, 1].map((s) => ({ geometry: ball(r * 0.2), matrix: place(s * wide, y, z - r * 0.09, { sz: 0.55 }), color: '#ffffff' })), no));
  f.middles = solid([-1, 1].flatMap((s) => [
    { geometry: ball(r * 0.13, 14, 10), matrix: place(s * wide * 0.96, y - r * 0.015, z + r * 0.015, { sz: 0.55 }), color: '#22140e' },
    { geometry: ball(r * 0.045, 8, 6), matrix: place(s * wide * 0.96 + r * 0.045, y + r * 0.045, z + r * 0.075), color: '#ffffff' },
  ]), no);
  f.open.add(f.middles);
  f.reach = r * 0.065;
  f.happy = arcs(0, -r * 0.05);      // laughing eyes: two little hills
  f.asleep = arcs(PI, r * 0.03);     // sleeping eyes: two little bowls
  f.shut = solid([-1, 1].map((s) => ({ geometry: new THREE.BoxGeometry(r * 0.26, r * 0.045, r * 0.03), matrix: place(s * wide, y - r * 0.02, z + r * 0.035), color: INK })), no);
  f.smile = solid([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.036, 6, 20, PI), matrix: place(0, y - r * 0.3, z + r * 0.02, { rz: PI }), color: '#8a2a1c' }], no);
  f.laugh = solid([
    { geometry: new THREE.CircleGeometry(r * 0.26, 22, PI, PI), matrix: place(0, y - r * 0.3, z + r * 0.02), color: '#6a1814' },
    { geometry: new THREE.CircleGeometry(r * 0.14, 16, PI, PI), matrix: place(0, y - r * 0.45, z + r * 0.03, { sy: 0.55 }), color: '#f27a84' },
  ], no);
  f.oh = solid([{ geometry: new THREE.CircleGeometry(r * 0.16, 20), matrix: place(0, y - r * 0.4, z + r * 0.02, { sy: 1.1 }), color: '#6a1814' }], no);
  f.cheeks = solid([-1, 1].map((s) => ({ geometry: ball(r * 0.13, 12, 8), matrix: place(s * wide * 1.72, y - r * 0.28, z - r * 0.18, { sz: 0.4 }), color: '#f2907e' })), no);
  f.pieces = [f.open, f.happy, f.asleep, f.shut, f.smile, f.laugh, f.oh, f.cheeks];
  return f;
}

/** How a child is put together (before `size`): the hip's height, a thigh, a shin, from ankle to sole; an upper arm, a forearm. */
const HIP = 0.36, THIGH = 0.165, SHIN = 0.155, SOLE = 0.04, UPPER = 0.135, FORE = 0.15;
const SHOULDER = [0.125, 0.212];

/**
 * A child made like a soft toy, 1.04 tall before `size`: a big round head
 * with a kind face, and arms and legs that bend at elbow and knee. The place
 * of its group is the ground under its feet; it faces the child.
 */
function child({ girl, skin, hair, top, trim, bottom, shoe, size, seed }) {
  const g = group();
  const body = group(g, 0, 0, 0);

  const legs = [-1, 1].map((s) => {
    const thigh = group(body, s * 0.068, HIP, 0);
    thigh.add(solid([
      { geometry: capsule(0.05, THIGH - 0.03), matrix: place(0, -THIGH / 2, 0), color: skin, shade: [0.92, 1.02] },
      ...(girl ? [] : [{ geometry: new THREE.CylinderGeometry(0.078, 0.082, 0.13, 18), matrix: place(0, -0.055, 0), color: bottom, shade: [0.86, 1.05] }]),
    ]));
    const shin = group(thigh, 0, -THIGH, 0);
    shin.add(solid([
      { geometry: capsule(0.045, SHIN - 0.03), matrix: place(0, -SHIN / 2, 0), color: skin, shade: [0.9, 1.02] },
      { geometry: new THREE.CylinderGeometry(0.049, 0.049, 0.05, 14), matrix: place(0, -SHIN + 0.03, 0), color: '#ffffff', shade: [0.9, 1.02] },
    ]));
    const foot = group(shin, 0, -SHIN, 0);
    foot.add(solid([
      { geometry: ball(0.062), matrix: place(0, -0.004, 0.03, { sy: 0.62, sz: 1.5 }), color: shoe, shade: [0.85, 1.12] },
      { geometry: ball(0.063), matrix: place(0, -0.026, 0.03, { sy: 0.24, sz: 1.52 }), color: '#ffffff' },
    ]));
    return { thigh, shin, foot, h: 0, k: 0 };
  });

  const torso = group(body, 0, HIP, 0);
  let skirt = null;
  if (girl) {
    torso.add(solid([
      { geometry: new THREE.CylinderGeometry(0.106, 0.112, 0.16, 26), matrix: place(0, 0.13, 0), color: top, shade: [0.9, 1.03] },
      { geometry: ball(0.112, 22, 12), matrix: place(0, 0.205, 0, { sy: 0.44 }), color: top, shade: [0.95, 1.06] },
      { geometry: new THREE.TorusGeometry(0.106, 0.013, 8, 28), matrix: place(0, 0.066, 0, { rx: PI / 2 }), color: trim },
      { geometry: ball(0.017, 10, 8), matrix: place(0, 0.17, 0.112), color: trim },
      { geometry: ball(0.017, 10, 8), matrix: place(0, 0.12, 0.114), color: trim },
    ]));
    skirt = group(torso, 0, 0.065, 0);
    skirt.add(solid([
      { geometry: new THREE.CylinderGeometry(0.108, 0.222, 0.2, 32), matrix: place(0, -0.1, 0), color: top, shade: [0.8, 1.04] },
      { geometry: new THREE.CylinderGeometry(0.219, 0.229, 0.036, 32, 1, true), matrix: place(0, -0.19, 0), color: trim },
    ]));
  } else {
    torso.add(solid([
      { geometry: new THREE.CylinderGeometry(0.108, 0.13, 0.235, 26), matrix: place(0, 0.095, 0), color: top, shade: [0.86, 1.04] },
      { geometry: ball(0.114, 22, 12), matrix: place(0, 0.205, 0, { sy: 0.44 }), color: top, shade: [0.96, 1.06] },
      { geometry: new THREE.CylinderGeometry(0.1165, 0.1255, 0.06, 26, 1, true), matrix: place(0, 0.115, 0), color: trim },
      { geometry: new THREE.CylinderGeometry(0.122, 0.12, 0.06, 22), matrix: place(0, -0.04, 0), color: bottom, shade: [0.9, 1] },
    ]));
  }

  const head = group(torso, 0, 0.232, 0);
  const RAD = 0.2, up = 0.185;
  const skull = group(head, 0, up, 0);
  skull.add(solid([
    { geometry: ball(RAD, 36, 26), matrix: place(0, 0, 0, { sy: 0.96, sz: 0.95 }), color: skin, shade: [0.88, 1.05] },
    ...[-1, 1].map((s) => ({ geometry: ball(0.042, 12, 8), matrix: place(s * 0.196, -0.015, 0, { sx: 0.6 }), color: skin })),
    { geometry: new THREE.CylinderGeometry(0.05, 0.055, 0.07, 12), matrix: place(0, -up + 0.01, 0), color: skin, shade: [0.8, 0.9] },
  ]));
  const locks = [{ geometry: new THREE.SphereGeometry(RAD * 1.04, 32, 16, 0, TAU, 0, PI * 0.53), matrix: place(0, 0, -0.004, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: hair, shade: [0.9, 1.6] }];
  const plaits = [];
  if (girl) {
    for (const s of [-1, 1]) {
      locks.push({ geometry: ball(0.076, 16, 10), matrix: place(s * 0.082, 0.115, 0.118, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }), color: hair, shade: [0.95, 1.55] });
      // A plait on each side, in two lengths that swing, with a bow at its top and at its end.
      const first = group(skull, s * 0.192, 0.045, -0.035);
      first.add(solid([
        { geometry: ball(0.05), matrix: place(0, 0, 0), color: hair, shade: [0.9, 1.5] },
        { geometry: ball(0.052), matrix: place(0, -0.06, 0), color: hair, shade: [0.85, 1.55] },
        { geometry: ball(0.05), matrix: place(0, -0.122, 0), color: hair, shade: [0.85, 1.55] },
        ...[-1, 1].map((k) => ({ geometry: ball(0.034, 12, 8), matrix: place(s * 0.022 + k * 0.03, 0.03, 0.036, { sy: 0.75, sz: 0.5, rz: k * 0.5 }), color: trim })),
        { geometry: ball(0.017, 8, 6), matrix: place(s * 0.022, 0.028, 0.05), color: '#ffffff' },
      ]));
      const second = group(first, 0, -0.17, 0);
      second.add(solid([
        { geometry: ball(0.046), matrix: place(0, -0.008, 0), color: hair, shade: [0.85, 1.55] },
        { geometry: ball(0.04), matrix: place(0, -0.062, 0), color: hair, shade: [0.85, 1.55] },
        ...[-1, 1].map((k) => ({ geometry: ball(0.03, 12, 8), matrix: place(k * 0.028, -0.1, 0.012, { sy: 0.75, sz: 0.55, rz: k * 0.5 }), color: trim })),
        { geometry: new THREE.ConeGeometry(0.034, 0.065, 12), matrix: place(0, -0.142, 0), color: hair, shade: [0.95, 1.5] },
      ]));
      plaits.push({ first, second, s });
    }
  } else {
    locks.push({ geometry: ball(0.1, 18, 10), matrix: place(-0.035, 0.125, 0.105, { sx: 1.5, sy: 0.55, sz: 0.55, rz: 0.22 }), color: hair, shade: [0.95, 1.55] });
    locks.push({ geometry: new THREE.ConeGeometry(0.038, 0.09, 10), matrix: place(0.03, 0.205, -0.02, { rz: -0.5 }), color: hair, shade: [1, 1.5] });
  }
  skull.add(solid(locks));
  const f = face(RAD);
  f.pieces.forEach((m) => skull.add(m));

  const arms = [-1, 1].map((s) => {
    const upper = group(torso, s * SHOULDER[0], SHOULDER[1], 0);
    upper.add(solid([
      { geometry: capsule(0.036, UPPER - 0.02), matrix: place(0, -UPPER / 2, 0), color: skin, shade: [0.94, 1.02] },
      { geometry: capsule(0.05, 0.05), matrix: place(0, -0.035, 0), color: top, shade: [0.9, 1.04] },
    ]));
    const fore = group(upper, 0, -UPPER, 0);
    fore.add(solid([
      { geometry: capsule(0.035, FORE - 0.04), matrix: place(0, -FORE / 2 + 0.01, 0), color: skin, shade: [0.92, 1.02] },
      { geometry: ball(0.049), matrix: place(0, -FORE, 0), color: skin },
      { geometry: ball(0.02, 8, 6), matrix: place(-s * 0.04, -FORE + 0.012, 0.018), color: skin },
    ]));
    return { upper, fore, s };
  });

  return { g, body, torso, skirt, head, face: f, plaits, arms, legs, size, seed, girl };
}

/** Show one face: which eyes, which mouth. */
function look(who, eyes, mouth) {
  const f = who.face;
  for (const e of ['open', 'happy', 'shut', 'asleep']) f[e].visible = e === eyes;
  for (const m of ['smile', 'laugh', 'oh']) f[m].visible = m === mouth;
}
/** Where open eyes look: -1 the picture's left, 1 its right; `up` likewise. */
const gaze = (who, side = 0, up = 0) => who.face.middles.position.set(side * who.face.reach, up * who.face.reach * 0.9, 0);

/** An arm by angles: swung `fwd` forward and `out` to the side from hanging, bent `bend` at the elbow. */
function swing(who, i, fwd, out, bend) {
  const { upper, fore, s } = who.arms[i];
  upper.rotation.set(-fwd, 0, s * out);
  fore.rotation.set(-bend, 0, 0);
}
/** Two bones by the ways they point (in the space they hang in). */
function aim(first, second, a, b) {
  Q.setFromUnitVectors(DOWN, a.normalize());
  R.setFromUnitVectors(DOWN, b.normalize());
  first.quaternion.copy(Q);
  second.quaternion.copy(Q.invert()).multiply(R);
}
/** Put a hand at a place in the torso's space (its foot is the hip), the elbow falling outward and down. */
function hand(who, i, x, y, z, k = 1) {
  const { upper, fore, s } = who.arms[i];
  A.set(x, y, z).sub(upper.position);
  const far = clamp(A.length(), 0.05, UPPER + FORE - 0.004);
  A.normalize();
  const along = (UPPER * UPPER - FORE * FORE + far * far) / (2 * far);
  const off = Math.sqrt(Math.max(0, UPPER * UPPER - along * along));
  C.set(s * 0.8, -0.75, -0.15);
  C.addScaledVector(A, -C.dot(A)).normalize();
  B.copy(A).multiplyScalar(along).addScaledVector(C, off);   // the elbow
  D.copy(A).multiplyScalar(far).sub(B);                      // from it to the hand
  const u0 = upper.quaternion.clone(), f0 = fore.quaternion.clone();
  aim(upper, fore, B, D);
  if (k < 1) { upper.quaternion.copy(u0.slerp(upper.quaternion, k)); fore.quaternion.copy(f0.slerp(fore.quaternion, k)); }
}
/** A leg: the thigh swung `h` forward, the knee bent `k`. */
function leg(who, i, h, k) {
  const l = who.legs[i];
  l.h = h; l.k = k;
  l.thigh.rotation.set(-h, 0, 0);
  l.shin.rotation.set(k, 0, 0);
  l.foot.rotation.set(clamp((h - k) * 0.75, -0.7, 0.5), 0, 0);
}
/** Set the lower foot on the ground, whatever the knees do, then lift the child by `air`. */
function ground(who, air = 0) {
  const low = Math.max(...who.legs.map((l) => THIGH * Math.cos(l.h) + SHIN * Math.cos(l.k - l.h)));
  who.body.position.y = low + SOLE - HIP + air / who.size;
}
/** The plaits: `out` swings them out to the sides and up, `back` behind her. */
function plaits(who, out, back = 0, more = out) {
  for (const p of who.plaits) {
    p.first.rotation.set(back, 0, p.s * (0.14 + out));
    p.second.rotation.set(back * 0.6, 0, p.s * more * 0.55);
  }
}

/** A child at rest: standing, facing the child, breathing. Each act then moves what it needs. */
function rest(who, x, z, T) {
  who.g.visible = true;
  who.g.position.set(x, 0, z);
  who.g.rotation.set(0, 0, 0);
  who.g.scale.setScalar(who.size);
  who.body.position.set(0, 0, 0);
  who.torso.rotation.set(0, 0, 0);
  who.torso.scale.set(1, 1, 1);
  if (who.skirt) who.skirt.scale.set(1, 1, 1);
  who.head.rotation.set(0, 0, 0.03 * Math.sin(T * 1.3 + who.seed));
  const breath = Math.sin(T * 2.1 + who.seed);
  who.arms.forEach((_, i) => swing(who, i, 0.05, 0.24 + 0.02 * breath, 0.25));
  who.legs.forEach((_, i) => leg(who, i, 0, 0));
  plaits(who, 0.02 * breath);
  gaze(who);
  blink(who, T);
}
function blink(who, T, mouth = 'smile') {
  look(who, (T + who.seed * 3) % 3.3 < 0.13 ? 'shut' : 'open', mouth);
}

/** Running on the spot: `c` counts the strides. */
function runPose(who, c, k = 1) {
  const p = c * TAU;
  who.legs.forEach((_, i) => {
    const q = p + i * PI;
    leg(who, i, (0.32 + 0.95 * Math.sin(q)) * k, (0.35 + 1.4 * Math.max(0, Math.cos(q + 0.35))) * k);
    swing(who, i, -1.05 * Math.sin(q) * k, 0.16, mix(0.25, 1.55, k));
  });
  who.torso.rotation.set(0.27 * k, 0.12 * Math.sin(p) * k, 0);
  who.head.rotation.x = -0.18 * k;
  ground(who, 0.09 * Math.abs(Math.sin(p)) * k);
  plaits(who, 0.12 * k, 0.75 * k + 0.25 * Math.sin(p * 2) * k);
}
/** Walking on the spot: `c` counts the strides. */
function walkPose(who, c, k = 1) {
  const p = c * TAU;
  who.legs.forEach((_, i) => {
    const q = p + i * PI;
    leg(who, i, (0.06 + 0.52 * Math.sin(q)) * k, (0.08 + 0.55 * Math.max(0, Math.cos(q + 0.2))) * k);
    swing(who, i, -0.5 * Math.sin(q) * k, 0.14, 0.22);
  });
  who.torso.rotation.set(0.02, 0.07 * Math.sin(p), 0.025 * Math.sin(p));
  ground(who);
}
/** One jump off the ground at `at`: crouch, up, down, land. Gives back how high (0 to 1). */
const AIR = 0.68;
function jumpPose(who, t, at, high) {
  const u = (t - at) / AIR;
  const crouch = u < 0 ? ramp(t, at - 0.42, at - 0.12) * (1 - ramp(t, at - 0.12, at)) : (1 - ramp(t, at + AIR + 0.06, at + AIR + 0.3)) * ramp(t, at + AIR - 0.06, at + AIR + 0.06) * 0.75;
  const air = u > 0 && u < 1 ? 4 * u * (1 - u) : 0;
  if (crouch < 0.001 && !air) return 0;
  const tuck = air ? Math.sin(clamp(u) * PI) : 0;
  // Her frock spreads over her bent knees.
  if (who.skirt) who.skirt.scale.set(1 + 0.2 * crouch, 1 - 0.22 * crouch, 1 + 0.42 * crouch + 0.2 * tuck);
  who.legs.forEach((_, i) => leg(who, i, crouch * 1.0 + tuck * (i ? 0.75 : 0.35), crouch * 1.85 + tuck * (i ? 1.5 : 1.25)));
  who.torso.rotation.x = crouch * (who.girl ? 0.2 : 0.42);
  who.head.rotation.x = -crouch * 0.25 - tuck * 0.12;
  ground(who, 0);
  if (air) who.body.position.y = Math.max(0, who.body.position.y * 0.2) + (air * high) / who.size;
  const up = u > 0 ? smooth(u / 0.18) * (1 - smooth((u - 0.8) / 0.35)) : 0;
  who.arms.forEach((_, i) => {
    const s = i ? 1 : -1;
    swing(who, i, mix(0.05, -0.95, crouch), 0.25, 0.3);
    if (up > 0.001) { A.set(s * 0.62, 0.8, 0.05); B.set(s * 0.42, 1, 0.05); const { upper, fore } = who.arms[i]; const a = upper.quaternion.clone(), b = fore.quaternion.clone(); aim(upper, fore, A, B); upper.quaternion.copy(a.slerp(upper.quaternion, up)); fore.quaternion.copy(b.slerp(fore.quaternion, up)); }
  });
  // Plaits are left behind: down as she goes up, up as she comes down.
  const fly = u > 0 ? clamp((u - 0.12) * 3) * (1 - smooth((u - 1) / 0.3)) : 0;
  plaits(who, fly * 1.55, 0, fly * 1.2);
  if (air) look(who, 'happy', 'laugh');
  return air;
}
/** Hands together in front of the chest, once every `every` seconds. Gives back how shut they are. */
function clapPose(who, t, every, k = 1, high = 0.13) {
  const u = (((t / every) % 1) + 1) % 1;
  const open = Math.pow(Math.abs(Math.sin(u * PI)), 0.8);
  who.arms.forEach((_, i) => hand(who, i, (i ? 1 : -1) * (0.04 + 0.17 * open), high + 0.02 * open, 0.22 - 0.03 * open, k));
  const b = 0.1 * (1 - open) * k;
  who.legs.forEach((_, i) => leg(who, i, b * 1.6, b * 3));
  ground(who);
  return 1 - open;
}
/** An arm up, waving from side to side. */
function wavePose(who, i, t, k = 1, wide = 0.58) {
  const { upper, fore, s } = who.arms[i];
  const w = Math.sin(t * 7.2);
  A.set(s * 0.95, 0.46 + 0.12 * w, 0.16);
  B.set(s * (0.62 + wide * w), 1, 0.16);
  const a = upper.quaternion.clone(), b = fore.quaternion.clone();
  aim(upper, fore, A, B);
  upper.quaternion.copy(a.slerp(upper.quaternion, k));
  fore.quaternion.copy(b.slerp(fore.quaternion, k));
}
/** Asleep on his feet, for the wall of words: both hands under a cheek. */
function dozePose(who, k, T) {
  hand(who, 0, 0.1, 0.27, 0.17, k); hand(who, 1, 0.15, 0.24, 0.15, k);
  who.head.rotation.z = -0.42 * k;
  who.torso.rotation.z = -0.08 * k + 0.02 * Math.sin(T * 2);
  if (k > 0.4) look(who, 'asleep', 'smile');
}
/** Where someone going to and fro is: `x`, which way they face (1 right, -1 left, between while turning), how far they have gone. */
function toAndFro(t, half, speed, turn) {
  const across = (half * 2) / speed, lap = across + turn;
  const n = Math.floor(t / lap), u = t - n * lap;
  const way = n % 2 ? -1 : 1;
  const x = way * (-half + Math.min(u, across) * speed);
  const face = u < across ? way : way * (1 - 2 * smooth((u - across) / turn));
  return { x, face, turning: u >= across };
}

/* ---------------------------------------------------- the duck, the bird -- */

/** A round yellow duck, one unit tall, floating: the water's top is at its group's place. It faces the child. */
function duckMade() {
  const g = group();
  const body = group(g);
  const Y = '#ffc61f';
  body.add(solid([
    { geometry: ball(1, 32, 22), matrix: place(0, 0.17, -0.06, { sx: 0.33, sy: 0.27, sz: 0.46 }), color: Y, shade: [0.72, 1.08] },
    { geometry: ball(1, 18, 12), matrix: place(0, 0.34, -0.46, { sx: 0.13, sy: 0.1, sz: 0.2, rx: 0.75 }), color: Y, shade: [0.85, 1.1] },
    { geometry: ball(1, 20, 14), matrix: place(0, 0.36, 0.2, { sx: 0.17, sy: 0.24, sz: 0.17, rx: 0.1 }), color: Y, shade: [0.92, 1.05] },
  ]));
  const wings = [-1, 1].map((s) => {
    const w = group(body, s * 0.3, 0.27, 0.08);
    w.add(solid([
      { geometry: ball(1, 20, 14), matrix: place(s * 0.015, -0.06, -0.17, { sx: 0.05, sy: 0.14, sz: 0.25, rx: 0.2 }), color: '#ffa90a', shade: [0.86, 1.12] },
      { geometry: ball(1, 14, 10), matrix: place(s * 0.012, -0.01, -0.4, { sx: 0.035, sy: 0.07, sz: 0.12, rx: 0.4 }), color: '#ffa90a', shade: [0.9, 1.1] },
    ]));
    return { w, s };
  });
  const head = group(body, 0, 0.56, 0.24);
  head.add(solid([
    { geometry: ball(0.235, 32, 24), matrix: place(0, 0.13, 0.02), color: Y, shade: [0.86, 1.06] },
    { geometry: ball(0.05, 12, 8), matrix: place(0.02, 0.37, -0.02, { sy: 1.5, rz: -0.5, sx: 0.6 }), color: Y },
    { geometry: ball(0.045, 12, 8), matrix: place(-0.03, 0.36, -0.03, { sy: 1.4, rz: 0.4, sx: 0.6 }), color: Y },
    ...[-1, 1].map((s) => ({ geometry: ball(0.04, 12, 8), matrix: place(s * 0.165, 0.06, 0.16, { sz: 0.5 }), color: '#ff9a7a' })),
  ]));
  // The bill: a wide top and a jaw a little open, so that it smiles.
  const jaw = group(head, 0, 0.065, 0.2);
  jaw.add(solid([{ geometry: ball(1, 18, 10), matrix: place(0, 0, 0.08, { sx: 0.09, sy: 0.022, sz: 0.11 }), color: '#e0590c' }]));
  head.add(solid([{ geometry: ball(1, 22, 12), matrix: place(0, 0.095, 0.29, { sx: 0.12, sy: 0.034, sz: 0.14, rx: -0.12 }), color: '#ff7a1a', shade: [0.88, 1.1] }]));
  const eyes = solid([-1, 1].flatMap((s) => [
    { geometry: ball(0.052), matrix: place(s * 0.115, 0, 0, { sz: 0.6 }), color: '#22140e' },
    { geometry: ball(0.018, 8, 6), matrix: place(s * 0.115 + 0.012, 0.02, 0.028), color: '#ffffff' },
  ]), { cast: false });
  eyes.position.set(0, 0.185, 0.21);
  head.add(eyes);
  return { g, body, wings, head, jaw, eyes };
}

/** A round blue bird, one unit from its feet to its crown. It faces the child. */
function birdMade() {
  const g = group();
  const body = group(g, 0, 0.45, 0);
  const BLUE = '#1e9bf0', DEEP = '#0b6fd0', SUN = '#ffcf33';
  body.add(solid([
    { geometry: ball(1, 30, 22), matrix: place(0, 0, -0.03, { sx: 0.27, sy: 0.27, sz: 0.36, rx: -0.35 }), color: BLUE, shade: [0.8, 1.08] },
    { geometry: ball(1, 26, 18), matrix: place(0, -0.035, 0.05, { sx: 0.225, sy: 0.225, sz: 0.3, rx: -0.45 }), color: SUN, shade: [0.86, 1.05] },
    ...[-0.32, 0, 0.32].map((a) => ({ geometry: ball(1, 14, 10), matrix: place(Math.sin(a) * 0.13, -0.1 , -0.5, { sx: 0.075, sy: 0.026, sz: 0.24, ry: -a, rx: -0.2 }), color: a ? DEEP : '#ff6a3c', shade: [0.9, 1.1] })),
  ]));
  const feet = solid([-1, 1].flatMap((s) => [
    { geometry: new THREE.CylinderGeometry(0.02, 0.02, 0.2, 8), matrix: place(s * 0.09, -0.34, 0.03), color: '#f07a1a' },
    ...[-0.5, 0, 0.5].map((a) => ({ geometry: capsule(0.018, 0.09, 6), matrix: place(s * 0.09 + Math.sin(a) * 0.05, -0.43, 0.03 + Math.cos(a) * 0.05, { rx: PI / 2, rz: -a }), color: '#f07a1a' })),
  ]));
  body.add(feet);
  const head = group(body, 0, 0.2, 0.15);
  head.add(solid([
    { geometry: ball(0.215, 30, 22), matrix: place(0, 0.12, 0.02), color: BLUE, shade: [0.88, 1.06] },
    ...[-1, 1].map((s) => ({ geometry: ball(0.1, 16, 12), matrix: place(s * 0.09, 0.11, 0.135, { sz: 0.6 }), color: '#fff6e0' })),
    ...[0, 1, 2].map((i) => ({ geometry: ball(1, 10, 8), matrix: place(0, 0.34 - i * 0.012, 0.03 - i * 0.055, { sx: 0.024, sy: 0.075 - i * 0.01, sz: 0.032, rx: -0.3 - i * 0.4 }), color: '#ff6a3c' })),
    { geometry: new THREE.ConeGeometry(0.06, 0.15, 16), matrix: place(0, 0.085, 0.265, { rx: PI / 2 + 0.1, sz: 0.8 }), color: '#ff8a1a' },
    ...[-1, 1].map((s) => ({ geometry: ball(0.036, 12, 8), matrix: place(s * 0.15, 0.035, 0.145, { sz: 0.5 }), color: '#ff9a8a' })),
  ]));
  const jaw = solid([{ geometry: new THREE.ConeGeometry(0.042, 0.1, 12), matrix: place(0, -0.012, 0.05, { rx: PI / 2 + 0.1, sz: 0.5 }), color: '#d9600c' }], { cast: false });
  jaw.position.set(0, 0.058, 0.2);
  head.add(jaw);
  const eyes = solid([-1, 1].flatMap((s) => [
    { geometry: ball(0.052), matrix: place(s * 0.095, 0, 0, { sz: 0.6 }), color: '#22140e' },
    { geometry: ball(0.018, 8, 6), matrix: place(s * 0.095 + 0.012, 0.02, 0.028), color: '#ffffff' },
  ]), { cast: false });
  eyes.position.set(0, 0.125, 0.185);
  head.add(eyes);
  // Wings laid along the body, for standing; and wings spread, for flying.
  const folded = [-1, 1].map((s) => {
    const m = solid([
      { geometry: ball(1, 18, 14), matrix: place(0, -0.03, -0.12, { sx: 0.05, sy: 0.15, sz: 0.26, rx: -0.35 }), color: DEEP, shade: [0.85, 1.15] },
      { geometry: ball(1, 14, 10), matrix: place(0, -0.12, -0.3, { sx: 0.035, sy: 0.055, sz: 0.17, rx: -0.4 }), color: '#ffcf33' },
    ]);
    m.position.set(s * 0.25, 0.03, 0.02);
    body.add(m);
    return m;
  });
  const spread = [-1, 1].map((s) => {
    const inner = group(body, s * 0.17, 0.1, 0.02);
    inner.add(solid([
      { geometry: ball(1, 20, 12), matrix: place(s * 0.2, 0, -0.03, { sx: 0.25, sy: 0.034, sz: 0.19 }), color: DEEP, shade: [0.95, 1.1] },
      { geometry: ball(1, 14, 8), matrix: place(s * 0.2, -0.006, -0.17, { sx: 0.2, sy: 0.02, sz: 0.1 }), color: '#ffcf33' },
    ]));
    const outer = group(inner, s * 0.36, 0, 0);
    outer.add(solid([
      { geometry: ball(1, 18, 10), matrix: place(s * 0.13, 0, -0.04, { sx: 0.21, sy: 0.028, sz: 0.15, ry: s * 0.2 }), color: DEEP, shade: [0.95, 1.1] },
      ...[0, 1, 2].map((i) => ({ geometry: ball(1, 12, 8), matrix: place(s * (0.29 - i * 0.09), -0.004, -0.13 - i * 0.03, { sx: 0.13, sy: 0.018, sz: 0.045, ry: s * (0.55 + i * 0.35) }), color: i % 2 ? DEEP : BLUE })),
    ]));
    return { inner, outer, s };
  });
  return { g, body, feet, head, jaw, eyes, folded, spread };
}
/** Beat the bird's wings: `k` how far they are spread, `c` counts the beats. */
function flap(b, k, c, deep = 1) {
  b.folded.forEach((m) => { m.visible = k < 0.5; });
  const w = Math.sin(c * TAU);
  for (const { inner, outer, s } of b.spread) {
    inner.visible = k >= 0.5;
    inner.rotation.set(0, 0, s * (0.22 + 0.72 * w * deep));
    outer.rotation.set(0, 0, s * (0.1 + 0.55 * Math.sin(c * TAU - 0.9) * deep));
    inner.scale.setScalar(clamp(k * 1.05, 0.2, 1));
  }
  b.feet.scale.y = k > 0.5 ? 0.45 : 1;
  b.feet.position.y = k > 0.5 ? -0.12 : 0;
}

/* ------------------------------------------------ the banana, the book -- */

/** A banana to peel: its foot is where the hand holds it, it points up. The flesh is in three bites. */
function bananaMade() {
  const g = group();
  const r = 0.043, BITE = 0.06;
  g.add(solid([
    { geometry: new THREE.CylinderGeometry(r * 1.02, r * 0.75, 0.1, 16), matrix: place(0, 0.0, 0), color: '#ffcb1f', shade: [0.86, 1.04] },
    { geometry: new THREE.CylinderGeometry(r * 0.75, r * 0.32, 0.05, 14), matrix: place(0, -0.072, 0), color: '#f0b414' },
    { geometry: new THREE.CylinderGeometry(r * 0.34, r * 0.4, 0.03, 10), matrix: place(0, -0.108, 0), color: '#7a5a20' },
  ]));
  const bites = [0, 1, 2].map((i) => {
    const m = solid([
      { geometry: new THREE.CylinderGeometry(r * (0.88 - i * 0.05), r * (0.92 - i * 0.05), BITE, 18), matrix: place(0, 0.05 + BITE * (i + 0.5), 0), color: '#fff3cf', shade: [0.95, 1.03] },
      { geometry: ball(r * (0.88 - i * 0.05), 16, 10), matrix: place(0, 0.05 + BITE * (i + 1), 0, { sy: i === 2 ? 0.9 : 0.35 }), color: '#fff0c2', shade: [0.98, 1.04] },
    ]);
    g.add(m);
    return m;
  });
  const peels = [0, 1, 2, 3].map((i) => {
    const turn = group(g);
    turn.rotation.y = PI / 4 + (i * PI) / 2;
    const strip = group(turn, 0, 0.045, r * 0.8);
    // Yellow outside, cream inside.
    strip.add(solid([
      { geometry: ball(1, 14, 12), matrix: place(0, 0.105, 0, { sx: r * 1.02, sy: 0.12, sz: 0.013 }), color: '#ffcb1f', shade: [0.92, 1.04] },
      { geometry: ball(1, 12, 10), matrix: place(0, 0.1, -0.008, { sx: r * 0.7, sy: 0.104, sz: 0.009 }), color: '#fff0c2' },
    ]));
    return strip;
  });
  return { g, bites, peels, BITE };
}

/** A big picture book, open, lying in the x-z plane with its near edge towards the child; its spine is its middle. */
function bookMade() {
  const g = group();
  const W = 0.27, H = 0.34, T = 0.014;
  const cover = '#e23b3b';
  g.add(solid([
    { geometry: new THREE.BoxGeometry(0.03, 0.012, H + 0.03), matrix: place(0, -0.02, 0), color: cover },
  ]));
  const flat = (geometry, x, z, y, color, turn = 0) => ({ geometry, matrix: place(x, y, z, { rx: -PI / 2, rz: turn }), color });
  const disc = (r) => new THREE.CircleGeometry(r, 28);
  const box = (w, h) => new THREE.PlaneGeometry(w, h);
  const tri = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); return new THREE.ShapeGeometry(s); };
  // Pictures as a child would paint them, their tops away from the child looking on. `y` is which side they are on.
  const art = {
    sun: (x, y) => [
      flat(box(W * 0.86, H * 0.86), x, 0, y, '#bfe6ff'),
      ...Array.from({ length: 10 }, (_, i) => flat(tri(0.026, 0.034), x + Math.sin((i / 10) * TAU) * 0.066, -0.02 - Math.cos((i / 10) * TAU) * 0.066, y * 1.4, '#ff9a1f', (-i / 10) * TAU)),
      flat(disc(0.062), x, -0.02, y * 1.8, '#ffc91f'), flat(box(W * 0.86, H * 0.2), x, H * 0.33, y * 1.4, '#6cc24a'),
    ],
    tree: (x, y) => [
      flat(box(W * 0.86, H * 0.86), x, 0, y, '#fff0b8'), flat(box(W * 0.86, H * 0.16), x, H * 0.35, y * 1.3, '#8fd36a'),
      flat(box(0.028, 0.12), x, 0.055, y * 1.6, '#9a5f2c'), flat(disc(0.07), x, -0.045, y * 1.9, '#37a84a'), flat(disc(0.05), x - 0.05, -0.012, y * 1.8, '#37a84a'), flat(disc(0.05), x + 0.05, -0.012, y * 1.8, '#37a84a'),
      ...[[-0.03, -0.05], [0.03, -0.075], [0.045, -0.01], [-0.045, -0.005]].map(([a, b]) => flat(disc(0.012), x + a, b, y * 2.3, '#ff3b3b')),
    ],
    fish: (x, y) => [
      flat(box(W * 0.86, H * 0.86), x, 0, y, '#4fb8f0'), flat(disc(0.062), x - 0.01, 0, y * 1.6, '#ff8a1f'), flat(tri(0.08, 0.07), x + 0.095, 0, y * 1.5, '#ff6a1f', PI / 2),
      flat(disc(0.013), x - 0.035, -0.015, y * 2, '#ffffff'), flat(disc(0.007), x - 0.037, -0.015, y * 2.3, '#22140e'), flat(disc(0.012), x - 0.09, -0.07, y * 1.6, '#d6f2ff'), flat(disc(0.008), x - 0.075, -0.1, y * 1.6, '#d6f2ff'),
    ],
    flower: (x, y) => [
      flat(box(W * 0.86, H * 0.86), x, 0, y, '#ffe0ec'), flat(box(0.014, 0.13), x, 0.065, y * 1.4, '#3aa84a'), flat(disc(0.022), x + 0.024, 0.07, y * 1.5, '#3aa84a'),
      ...Array.from({ length: 6 }, (_, i) => flat(disc(0.03), x + Math.sin((i / 6) * TAU) * 0.042, -0.04 - Math.cos((i / 6) * TAU) * 0.042, y * 1.6, '#ff4f8a')), flat(disc(0.024), x, -0.04, y * 2, '#ffd21f'),
    ],
    ball: (x, y) => [
      flat(box(W * 0.86, H * 0.86), x, 0, y, '#d8f3c8'), flat(disc(0.085), x, 0, y * 1.5, '#8a4fe0'), flat(box(0.17, 0.03), x, 0, y * 1.9, '#ffd21f'), flat(disc(0.028), x, 0, y * 2.2, '#ff5a3c'),
    ],
    boat: (x, y) => [
      flat(box(W * 0.86, H * 0.86), x, 0, y, '#cdeaff'), flat(box(W * 0.86, H * 0.26), x, H * 0.3, y * 1.4, '#3f9be0'), flat(tri(0.11, 0.12), x + 0.005, 0.02, y * 1.7, '#ff5a5a'), flat(box(0.15, 0.034), x, 0.045, y * 1.8, '#b0662c'),
    ],
  };
  const half = (s, pictures) => {
    const h = group(g);
    h.add(solid([
      { geometry: new THREE.BoxGeometry(W + 0.02, 0.01, H + 0.03), matrix: place(s * (W / 2 + 0.008), -T - 0.004, 0), color: cover },
      { geometry: new THREE.BoxGeometry(W, T, H), matrix: place((s * W) / 2, -T / 2, 0), color: '#fffaf0', shade: [0.86, 1.02] },
    ]));
    h.add(solid(pictures((s * W) / 2, 0.0016), { cast: false }));
    h.rotation.z = s * 0.13;
    return h;
  };
  half(-1, art.sun);
  half(1, art.boat);
  // Two leaves that turn, right to left. A leaf turned over shows its other side, so that is painted underneath.
  const leaves = [[art.flower, art.fish], [art.ball, art.tree]].map(([front, back], i) => {
    const leaf = group(g, 0, 0.004 + (1 - i) * 0.003, 0);
    leaf.add(solid([{ geometry: new THREE.BoxGeometry(W, 0.002, H), matrix: place(W / 2, 0, 0), color: '#fffaf0' }]));
    leaf.add(solid(front(W / 2, 0.0025), { cast: false }));
    const under = solid(back(-W / 2, 0.0025), { cast: false });
    under.rotation.z = PI;
    leaf.add(under);
    return leaf;
  });
  return { g, leaves, W, H };
}

/* -------------------------------------------------------------- the play -- */

/** The ten words in order, and who does each on the wall of words. */
const WORDS = ['run', 'jump', 'walk', 'clap', 'wave', 'swim', 'fly', 'eat', 'sleep', 'read'];

AFRAME.registerComponent('kriyanatak', {
  schema: {
    acts: { type: 'string', default: '' },
    /** The words and how wide each is for every metre it is tall: "RUN 2.3|CL/AP 1.4/1.4|…"; a slash is where a word parts. */
    words: { type: 'string', default: '' },
    /** The title, the same way: its words apart. */
    title: { type: 'string', default: '' },
    /** What goes on the card under each word, the title's first. */
    hindi: { type: 'string', default: '' },
    /** The words' colours, the title's first. */
    inks: { type: 'string', default: '' },
    /** The second each step's word is said, steps 2 to 11, by language: "en:1.8 1.7 …;hi:…". */
    cues: { type: 'string', default: '' },
    /** The second each word is said on the last step, and then the closing line, by language. */
    roll: { type: 'string', default: '' },
    /** How tall the stand is: its top is the entity's place. */
    stand: { type: 'number', default: 0.36 },
    wide: { type: 'number', default: 1.72 },
    deep: { type: 'number', default: 0.78 },
  },

  init() {
    const d = this.data;
    this.acts = d.acts.split(/\s+/).filter(Boolean);
    const seconds = (text) => Object.fromEntries(text.split(';').filter(Boolean).map((one) => {
      const [lang, times] = one.split(':');
      return [lang.trim(), times.trim().split(/\s+/).map(Number)];
    }));
    this.cues = seconds(d.cues);
    this.roll = seconds(d.roll);

    const root = this.root = group();
    this.el.setObject3D('mesh', root);
    const { stand: H, wide: WIDE, deep: DEEP } = d;

    this.page = pageDome(46, '#ffecd0', '#ffecd0');
    root.add(this.page);
    this.round = plain(new THREE.CircleGeometry(1.62, 90), '#fffaf0');
    this.round.position.set(0, 0.95, -1.35);
    root.add(this.round);
    root.add(solid([
      { geometry: new THREE.CylinderGeometry(1, 1, 0.07, 80), matrix: place(0, -0.035, 0, { sx: WIDE, sz: DEEP }), color: '#ffc684' },
      { geometry: new THREE.CylinderGeometry(0.985, 0.97, H - 0.07, 80, 1, true), matrix: place(0, -0.07 - (H - 0.07) / 2, 0, { sx: WIDE, sz: DEEP }), color: '#ee8a4e', shade: [0.8, 1.02] },
    ], { cast: false, take: true }));

    this.boy = child({ girl: false, skin: '#cf9566', hair: '#22130c', top: '#1a6fe6', trim: '#ffffff', bottom: '#f2742a', shoe: '#e8382f', size: 1.45, seed: 1.9 });
    this.girl = child({ girl: true, skin: '#dba274', hair: '#2a1710', top: '#ea2a7c', trim: '#ffd23c', shoe: '#7a4fe0', size: 1.45, seed: 0.4 });
    root.add(this.boy.g, this.girl.g);

    /* the pond, set into the stand, and the duck on it */
    this.pond = group(root);
    this.pond.add(solid([{ geometry: new THREE.CircleGeometry(1, 80), matrix: place(0, 0.004, 0, { rx: -PI / 2, sx: 1.05, sy: 1.1 }), color: '#fff3d8' }], { cast: false, take: true }));
    const water = plain(new THREE.CircleGeometry(1, 80), '#4cc3f2');
    water.rotation.x = -PI / 2; water.position.y = 0.008;
    const deep = plain(new THREE.CircleGeometry(0.84, 64), '#38b2ea');
    deep.rotation.x = -PI / 2; deep.position.y = 0.0095;
    this.pond.add(water, deep);
    this.ripples = [0, 1, 2, 3, 4].map(() => {
      const m = plain(new THREE.RingGeometry(0.92, 1, 40, 1, PI * 0.14, PI * 0.72), '#e8faff', { transparent: true, depthWrite: false });
      m.rotation.order = 'YXZ';
      m.renderOrder = 2;
      root.add(m);
      return m;
    });
    this.duck = duckMade();
    root.add(this.duck.g);
    this.bird = birdMade();
    root.add(this.bird.g);

    /* the mat and the pillow */
    this.bed = group(root);
    this.bed.add(solid([
      { geometry: new THREE.CapsuleGeometry(0.5, 1.0, 10, 40), matrix: place(0, 0.08, 0, { rz: PI / 2, sx: 0.16, sz: 0.72 }), color: '#5fc3b0', shade: [0.85, 1.08] },
      { geometry: new THREE.CapsuleGeometry(0.43, 0.98, 10, 40), matrix: place(0, 0.096, 0, { rz: PI / 2, sx: 0.16, sz: 0.72 }), color: '#a6e6d8', shade: [0.9, 1.04] },
    ], { take: true }));
    this.bed.add(solid([{ geometry: ball(1, 30, 18), matrix: place(0.43, 0.17, -0.02, { sx: 0.34, sy: 0.12, sz: 0.36 }), color: '#ffffff', shade: [0.84, 1.03] }], { take: true }));
    this.zs = [0, 1, 2].map(() => {
      const bar = (y, w, rz = 0) => ({ geometry: new THREE.BoxGeometry(w, 0.036, 0.04), matrix: place(0, y, 0, { rz }), color: '#ffffff' });
      const m = plain(mergeParts([bar(0.08, 0.17), bar(-0.08, 0.17), bar(0, 0.215, 0.82)]), '#4a55c0', { transparent: true });
      root.add(m);
      return m;
    });

    this.cushion = solid([
      { geometry: ball(1, 34, 16), matrix: place(0, 0.3, 0, { sx: 0.47, sy: 0.07, sz: 0.38 }), color: '#9a76f0', shade: [0.86, 1.08] },
      { geometry: new THREE.CylinderGeometry(1, 0.96, 0.28, 48), matrix: place(0, 0.15, 0, { sx: 0.47, sz: 0.38 }), color: '#7a4fe0', shade: [0.8, 1.05] },
    ], { take: true });
    root.add(this.cushion);
    this.banana = bananaMade();
    root.add(this.banana.g);
    this.book = bookMade();
    root.add(this.book.g);

    this.sparks = Array.from({ length: 12 }, (_, i) => { const m = plain(starShape(0.045), ['#ffb800', '#ff5a8a', '#2fb5f0'][i % 3]); root.add(m); return m; });
    this.dust = Array.from({ length: 5 }, () => { const s = puff('#d9ab78'); root.add(s); return s; });

    this.makeWords();
    this.tick();
  },

  /** The words: the solid letters and the card under them are lesson parts of their own (letter3d, glyph), hung here so that they can act. */
  makeWords() {
    const d = this.data;
    const inks = d.inks.split(/\s+/), hindi = d.hindi.split('|');
    const HIGH = this.HIGH = 0.36;
    const card = (text, height, color) => {
      const el = document.createElement('a-entity');
      el.setAttribute('glyph', { char: text, height, bare: true, ink: '#3a2414' });
      this.el.appendChild(el);
      // Its card: white with round corners and a rim of the word's own colour, always as bright as the page.
      const marks = [...text].filter((c) => !/[\u0901\u093a-\u094f\u093c]/.test(c)).length;
      const w = height * (0.5 * marks + 0.36);
      const plate = (more, color, z) => {
        const a = w / 2 + more, b = height * 0.43 + more, r = Math.min(b, height * 0.3 + more), s = new THREE.Shape();
        s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, PI / 2);
        s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, PI / 2, PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, PI, PI * 1.5);
        const m = plain(new THREE.ShapeGeometry(s), color);
        m.position.set(0, height * 0.575, z);   // the letters stand a little above the middle of their own box
        el.object3D.add(m);
      };
      plate(0.012, color, -0.014); plate(0, '#ffffff', -0.008);
      return el;
    };
    const make = (text, k, color, height, gap = 0) => {
      const [letters, widths] = text.split(' ');
      const pieces = letters.split('/'), wides = widths.split('/').map(Number);
      const all = wides.reduce((a, b) => a + b, 0) + gap * (pieces.length - 1);
      let left = -all / 2;
      const parts = pieces.map((char, i) => {
        const el = document.createElement('a-entity');
        el.setAttribute('letter3d', { char, height, depth: height * 0.2, drop: 0, color, float: false, shadow: false, spacing: 0.07 });
        this.el.appendChild(el);
        const x = (left + wides[i] / 2) * height;
        left += wides[i] + gap;
        return { el, x };
      });
      return { parts, wide: all * height, card: card(hindi[k], height === HIGH ? 0.29 : 0.27, color) };
    };
    this.words = d.words.split('|').map((text, i) => make(text, i + 1, inks[i + 1], HIGH));
    this.title = make(d.title, 0, inks[0], 0.3, 0.55);
    // The wall: two rows of five, spread evenly, their feet at two heights.
    this.WALL = [];
    const SMALL = this.SMALL = 0.68, AIR_GAP = 0.28;
    for (const [row, y] of [[0, 2.48], [1, 2.03]]) {
      const five = this.words.slice(row * 5, row * 5 + 5);
      let x = -(five.reduce((a, w) => a + w.wide * SMALL, 0) + AIR_GAP * 4) / 2;
      for (const w of five) { this.WALL.push([x + (w.wide * SMALL) / 2, y, -0.75]); x += w.wide * SMALL + AIR_GAP; }
    }
  },

  /** Put a word somewhere: its middle, its size, its lean, and for one in two halves how far they are apart. */
  put(word, x, y, z, size, { lean = 0, turn = 0, apart = 0, squash = 1 } = {}) {
    const on = size > 0.01;
    const c = Math.cos(lean), s = Math.sin(lean);
    word.parts.forEach(({ el, x: dx }, i) => {
      const o = el.object3D;
      o.visible = on;
      if (!on) return;
      const half = word.parts.length > 1 ? (i ? 1 : -1) * apart : 0;
      const off = dx * size * Math.cos(turn) + half;
      o.position.set(x + off * c, y + off * s, z - dx * size * Math.sin(turn));
      o.rotation.set(0, turn, lean + (i ? -1 : 1) * apart * 0.35);
      o.scale.set(size * (2 - squash), size * squash, size);
    });
  },
  /** A word comes in at second 0 of `u`, doing what it says. `k` is its size, 1 on its own step. */
  land(i, u, x, y, z, k, T) {
    const word = this.words[i];
    if (u < 0) { this.put(word, 0, 0, 0, 0); return; }
    const size = k * clamp(pop(u, 0, 0.3), 0, 1.3), o = {};
    const near = k < 0.95 ? 0.35 : 1;   // on the wall a word has neighbours: it comes in from close by
    const calm = 1 - smooth((u - 1.6) / 1.2);
    switch (WORDS[i]) {
      case 'run': { const g = 1 - smooth(u / 0.42); x -= 1.7 * k * g; o.lean = -0.2 * (1 - smooth((u - 0.42) / 0.3)); x += 0.09 * k * Math.sin(clamp((u - 0.36) / 0.4) * PI); break; }
      case 'jump': { const v = u / 0.42; y += v < 3 ? 0.2 * k * [1, 0.55, 0.25][Math.floor(v)] * Math.sin((v % 1) * PI) : 0; o.squash = v < 3 ? 1 - 0.16 * Math.max(0, 1 - Math.min(v % 1, 1 - (v % 1)) * 6) : 1; break; }
      case 'walk': { const g = 1 - clamp(u / 1.2); x -= 0.5 * k * near * g; o.lean = 0.12 * Math.sin(u * 10.5) * (g > 0 ? 1 : 0) * Math.min(1, g * 3); y += 0.03 * k * Math.abs(Math.sin(u * 10.5)) * Math.min(1, g * 3); break; }
      case 'clap': { const v = u / 0.36; o.apart = v < 3 ? 0.24 * k * (v < 0.5 ? 1 - smooth(v * 2) : [0.8, 0.8, 0.5][Math.floor(v)] * Math.pow(Math.sin(((v + 0.5) % 1) * PI), 2) * (v < 2.5 ? 1 : 0)) : 0; break; }
      case 'wave': o.lean = 0.17 * Math.sin(u * 8) * calm; break;
      case 'swim': { const g = 1 - smooth(u / 0.9); x -= 0.6 * k * near * g; y += 0.035 * k * Math.sin(T * 3); o.lean = 0.07 * Math.sin(T * 3 + 0.9); break; }
      case 'fly': { const g = 1 - smooth(u / 0.8); x -= 0.5 * k * near * g; y += 0.14 * k * g + 0.03 * k * Math.sin(T * 2.6); o.lean = -0.3 * g + 0.03 * Math.sin(T * 2.6 + 1); break; }
      case 'eat': { let b = 0; for (const at of [0.35, 0.7, 1.05]) b = Math.max(b, during(u, at, at + 0.2, 0.1)); o.squash = 1 - 0.2 * b; break; }
      case 'sleep': { const g = 1 - smooth(u / 1.1); y += 0.17 * k * g; o.lean = -0.07 * smooth((u - 0.5) / 1); o.squash = 1 + 0.035 * Math.sin(T * 1.9); break; }
      case 'read': o.turn = -1.1 * Math.min(1, k * k * 1.3) * (1 - smooth(u / 0.6)); break;
      default:
    }
    this.put(word, x, y, z, size, o);
  },

  /** A burst of little stars from a place, `u` seconds after it began; `from` is which of the pool. */
  burst(x, y, z, u, from, n = 6, wide = 0.2) {
    for (let j = 0; j < n; j += 1) {
      const m = this.sparks[(from + j) % this.sparks.length];
      const k = u / 0.42;
      m.visible = k > 0 && k < 1;
      if (!m.visible) continue;
      const a = (j / n) * TAU + 0.4, far = (0.07 + wide * (1 - (1 - k) * (1 - k)));
      m.position.set(x + Math.cos(a) * far, y + Math.sin(a) * far * 0.6, z);
      m.scale.setScalar(1.7 * Math.sin(Math.min(1, k * 1.4 + 0.25) * PI * 0.5) * (1 - smooth((k - 0.5) / 0.5)));
      m.rotation.z = k * 1.5 + j;
    }
  },
  /** Where the middle between a child's hands is, in the play's own space. */
  handsOf(who) {
    const p = vec();
    for (const { fore } of who.arms) p.add(fore.localToWorld(A.set(0, -FORE, 0)));
    return this.root.worldToLocal(p.multiplyScalar(0.5));
  },

  /** The bird at rest on its feet, or anywhere. */
  birdAt(x, y, z, size, yaw, T) {
    const b = this.bird;
    b.g.visible = true;
    b.g.position.set(x, y, z);
    b.g.scale.setScalar(size);
    b.g.rotation.set(0, yaw, 0);
    b.body.rotation.set(0, 0, 0);
    b.head.rotation.set(0, 0, 0);
    b.eyes.scale.y = (T + 1) % 2.9 < 0.12 ? 0.12 : 1;
    b.jaw.rotation.x = 0.12;
  },
  duckAt(x, z, size, yaw, T, paddling = 1) {
    const u = this.duck;
    u.g.visible = true;
    u.g.position.set(x, 0.008 + 0.018 * size * Math.sin(T * 4.4) * paddling, z);
    u.g.scale.setScalar(size);
    u.g.rotation.set(0, yaw, 0);
    u.body.rotation.set(0.05 * Math.sin(T * 4.4 + 0.8) * paddling, 0, 0.07 * Math.sin(T * 5.2) * paddling);
    u.head.rotation.set(0.09 * Math.sin(T * 5.2) * paddling, 0, 0);
    u.head.position.z = 0.24 + 0.03 * Math.sin(T * 5.2) * paddling;
    u.wings.forEach(({ w, s }) => { w.rotation.set(0, s * 0.12, s * (0.1 + 0.16 * Math.max(0, Math.sin(T * 5.2)) * paddling)); });
    u.eyes.scale.y = T % 3.1 < 0.12 ? 0.12 : 1;
    u.jaw.rotation.x = 0.22 + 0.12 * Math.sin(T * 5.2);
  },
  /** The banana upright before the boy; `bitten` bites gone, peeled by `peel`. */
  bananaIn(who, hx, hy, hz, tip, peel, bitten) {
    const b = this.banana;
    b.g.visible = true;
    who.torso.updateWorldMatrix(true, false);
    who.torso.matrixWorld.decompose(A, Q, B);
    this.root.getWorldQuaternion(R).invert();
    A.set(hx, hy, hz);
    who.torso.localToWorld(A);
    this.root.worldToLocal(A);
    b.g.position.copy(A);
    b.g.quaternion.copy(R.multiply(Q)).multiply(Q.setFromEuler(new THREE.Euler(tip[0], 0, tip[1])));
    b.g.scale.setScalar(who.size);
    b.bites.forEach((m, i) => { m.visible = i < 3 - bitten; });
    b.peels.forEach((m, i) => { m.rotation.x = 2.72 * smooth(peel * 1.9 - (i % 4) * 0.3) - 0.08; });
  },

  tick() {
    if (!this.root || !showing(this.el)) return;
    const n = clamp(stepNumber(), 1, this.acts.length);
    const act = this.acts[n - 1];
    const t = stepSeconds(), T = lessonSeconds();
    const lang = spoken();
    const { boy, girl } = this;

    const black = Boolean(this.el.sceneEl.getAttribute('sky-environment')?.blackout);
    this.page.visible = !black;
    this.round.visible = !black;
    boy.g.visible = girl.g.visible = false;
    for (const o of [this.pond, this.duck.g, this.bird.g, this.bed, this.cushion, this.banana.g, this.book.g, ...this.ripples, ...this.zs, ...this.sparks, ...this.dust]) o.visible = false;

    // Sleep dims the page a little; everything else is at full light.
    const dim = act === 'sleep' ? ramp(t, 0.3, 1.8) : 0;
    this.page.material.color.set('#ffffff').lerp(tint.set('#8f9cf2'), dim * 0.55);
    this.round.material.color.set('#fffaf0').lerp(tint.set('#dfe0fa'), dim * 0.9);
    cloth().color.set('#ffffff').lerp(tint.set('#b8b4dc'), dim * 0.42);

    // The words. On its own step a word stands above on the left, always in the same place, its card under it.
    const all = act === 'all';
    const roll = this.roll[lang] ?? this.roll.en ?? [];
    const own = WORDS.indexOf(act);
    const W = (this.cues[lang] ?? this.cues.en ?? [])[own] ?? 1.8;
    const X = -0.62, Y = 2.0, Z = -0.3;
    this.words.forEach((word, i) => {
      word.card.object3D.visible = false;
      if (all) {
        const [x, y, z] = this.WALL[i];
        const u = t - roll[i], end = t - roll[10] - 0.35;
        // "These are action words!": the ten bounce once together. Afterwards a small wave runs along the wall.
        const hop = end > 0 && end < 0.7 ? 0.14 * Math.sin((end / 0.7) * PI) : 0;
        const later = end > 2 ? 0.035 * Math.pow(Math.max(0, Math.sin(end * 2.4 - (i % 5) * 0.7 - (i > 4 ? 0.4 : 0))), 4) : 0;
        this.land(i, u, x, y + hop + later, z, this.SMALL * (1 + hop * 0.9), T);
      } else if (i === own) {
        this.land(i, t - W, X, Y, Z, 1, T);
        const k = pop(t, W + 0.3, 0.3), c = word.card.object3D;
        c.visible = k > 0.01;
        c.position.set(X, Y - 0.34, Z);
        c.scale.setScalar(Math.max(0.01, k));
      } else this.put(word, 0, 0, 0, 0);
    });
    {
      const k = act === 'hello' ? pop(t, 0.9, 0.4) : 0, c = this.title.card.object3D;
      this.put(this.title, 0, 2.06, -0.3, k);
      c.visible = k > 0.01;
      c.position.set(0, 2.06 - 0.32, -0.3);
      c.scale.setScalar(Math.max(0.01, act === 'hello' ? pop(t, 1.15, 0.3) : 0.01));
    }

    switch (act) {
      case 'run': {
        const { x, face, turning } = toAndFro(t + 0.12, 1.12, 1.75, 0.34);
        rest(boy, x, 0.12, T);
        boy.g.rotation.y = face * 1.2;
        runPose(boy, t * 2.05, turning ? 0.75 : 1);
        boy.head.rotation.y = -face * 0.72;
        look(boy, 'open', 'laugh');
        gaze(boy, face * 0.5, 0);
        // A little dust behind his heels.
        this.dust.forEach((s, i) => {
          const c = (t * 2.05 * 2 + i / 2.5) % 2, k = c / 2;
          const was = toAndFro(Math.max(0, t + 0.12 - c / 4.1), 1.12, 1.75, 0.34);
          s.visible = i < 4 && t > 0.3;
          s.position.set(was.x - was.face * (0.18 + k * 0.1), 0.04 + k * 0.08, 0.1);
          s.scale.setScalar(0.1 + k * 0.16);
          s.material.opacity = 0.5 * (1 - k);
        });
        break;
      }

      case 'jump': {
        const at = [0.72, Math.max(W + 0.02, 1.68), W + 1.75];
        rest(girl, 0.84, 0.1, T);
        blink(girl, T, 'laugh');
        let air = 0;
        for (const one of at) if (t > one - 0.45 && t < one + AIR + 0.32) { air = jumpPose(girl, t, one, 0.44); break; }
        for (const one of at) {
          const u = t - one - AIR;
          if (u > 0 && u < 0.5) this.dust.forEach((s, i) => {
            s.visible = true;
            const k = u / 0.5, side = (i - 2) / 2;
            s.position.set(0.84 + side * (0.2 + 0.25 * k), 0.05 + 0.05 * k, 0.14);
            s.scale.setScalar(0.12 + 0.12 * k);
            s.material.opacity = 0.5 * (1 - k);
          });
        }
        if (!air && t > at[2] + AIR + 0.32) {
          // Afterwards she is pleased with herself: hands up, small bounces on her toes.
          const k = ramp(t, at[2] + AIR + 0.32, at[2] + AIR + 0.7), b = Math.abs(Math.sin((t - at[2]) * 5));
          leg(girl, 0, 0.16 * (1 - b) * k, 0.3 * (1 - b) * k); leg(girl, 1, 0.16 * (1 - b) * k, 0.3 * (1 - b) * k);
          ground(girl, 0.05 * b * k);
          girl.arms.forEach((_, i) => hand(girl, i, (i ? 1 : -1) * 0.27, 0.32 + 0.03 * b, 0.1, k));
          plaits(girl, 0.25 * b * k);
          look(girl, 'happy', 'laugh');
        }
        break;
      }

      case 'walk': {
        const { x, face, turning } = toAndFro(t, 1.0, 0.56, 0.7);
        rest(boy, x, 0.12, T);
        boy.g.rotation.y = face * 1.12;
        walkPose(boy, t * 0.82, turning ? 0.6 : 1);
        boy.head.rotation.y = -face * 0.72;
        boy.head.rotation.z = 0.05 * Math.sin(t * TAU * 0.82);
        blink(boy, T, 'smile');
        break;
      }

      case 'clap': {
        const EVERY = 0.52;
        rest(boy, -0.5, 0.1, T); rest(girl, 0.5, 0.1, T);
        const k = ramp(t, 0.1, 0.4);
        [boy, girl].forEach((who, j) => {
          clapPose(who, t, EVERY, k);
          who.head.rotation.z = (j ? 1 : -1) * 0.09 * Math.sin((t / EVERY) * PI);
          blink(who, T, 'laugh');
          who.g.rotation.y = (j ? -1 : 1) * 0.18;
          who.g.updateWorldMatrix(true, true);
          const p = this.handsOf(who), u = ((t / EVERY) % 1) * EVERY;
          if (t > 0.45) this.burst(p.x, p.y + 0.02, p.z + 0.16, u + 0.03, j * 6, 6, 0.17);
        });
        plaits(girl, 0.08 + 0.1 * Math.abs(Math.sin((t / EVERY) * PI)));
        break;
      }

      case 'wave': {
        rest(girl, 0.6, 0.14, T);
        const k = ramp(t, 0.15, 0.5);
        wavePose(girl, 1, t, k);
        const w = Math.sin(t * 7.2);
        girl.torso.rotation.z = -0.07 * w * k;
        girl.head.rotation.z = 0.1 * w * k;
        girl.g.rotation.y = -0.12;
        plaits(girl, 0.12 + 0.1 * w * k);
        hand(girl, 0, -0.17, 0.05, 0.08, k);
        look(girl, (t % 2.6) > 1.7 ? 'happy' : 'open', 'laugh');
        break;
      }

      case 'swim': {
        const { x, face } = toAndFro(t + 0.35, 0.56, 0.42, 0.75);
        this.pond.visible = true;
        this.pond.position.set(0.05, 0, -0.08);
        this.pond.scale.set(1.45, 1, 0.52);
        this.duckAt(x + 0.12, -0.02, 1.12, face * 1.0, T);
        this.wake(x + 0.12, -0.02, face, t, 1);
        break;
      }

      case 'fly': this.fly(t, T); break;

      case 'eat': {
        const at = [W + 0.05, W + 1.95, W + 3.85];
        rest(boy, 0.55, 0.14, T);
        // 0.2 to 1.5: he peels it. Then three bites: up to the mouth, a bite, and chewing.
        const peel = ramp(t, 0.35, Math.min(1.6, W - 0.35));
        let bitten = 0, near = 0, chew = 0;
        for (const b of at) {
          if (t >= b) bitten += 1;
          near = Math.max(near, during(t, b - 0.55, b + 0.4, 0.38));
          chew = Math.max(chew, during(t, b + 0.25, b + 1.35, 0.12));
        }
        const left = 0.05 + this.banana.BITE * (3 - Math.min(2, bitten - (t < (at[bitten - 1] ?? 9e9) + 0.02 ? 1 : 0)));
        // At his mouth the tip of what is left meets his lips, so the hand rises as the banana gets shorter.
        const hx = mix(0.17, left * 0.48 + 0.015, near), hy = mix(0.03, 0.3 - left * 0.88, near), hz = mix(0.22, 0.235, near);
        const tip = [mix(-0.02, -0.12, near), mix(-0.12, 0.5, near)];
        hand(boy, 1, hx, hy - 0.02, hz);
        if (peel > 0.001 && peel < 1) { const p = peel; hand(boy, 0, mix(0.14, -0.1, p), mix(0.19, 0.03, p), 0.24, ramp(t, 0.1, 0.35) * (1 - ramp(p, 0.9, 1))); }
        else if (t < 0.35) hand(boy, 0, 0.14, 0.19, 0.24, ramp(t, 0.05, 0.3));
        boy.head.rotation.x = 0.06 * near;
        boy.head.rotation.y = 0.14 * near;
        const bite = at.some((b) => t > b - 0.4 && t < b + 0.02);
        if (bite) look(boy, 'open', 'oh');
        else if (chew > 0.1) {
          look(boy, 'happy', Math.sin(t * 15) > 0 ? 'smile' : 'oh');
          boy.head.rotation.z = 0.05 * Math.sin(t * 7.5) * chew;
          boy.face.oh.scale.set(0.7, 0.5, 1); boy.face.oh.position.y = -0.03;
        } else blink(boy, T, bitten ? 'laugh' : 'smile');
        if (bite) { boy.face.oh.scale.set(1.25, 1.2, 1); boy.face.oh.position.y = 0.012; }
        gaze(boy, 0.7, near > 0.5 ? -0.8 : -0.5);
        if (bitten === 3 && t > at[2] + 1.3) {
          // All gone: he rubs his tummy.
          const k = ramp(t, at[2] + 1.3, at[2] + 1.7);
          hand(boy, 0, -0.02 + 0.05 * Math.cos(t * 6), 0.07 + 0.035 * Math.sin(t * 6), 0.17, k);
          look(boy, 'happy', 'laugh'); gaze(boy);
        }
        this.bananaIn(boy, hx, hy + 0.02, hz + 0.01, tip, peel, bitten);
        break;
      }

      case 'sleep': {
        this.bed.visible = true;
        this.bed.position.set(0.12, 0, -0.1);
        this.bed.rotation.x = 0.13;
        rest(boy, 0, 0, T);
        // On his side, his face to the child, his head on the pillow at the right.
        const breath = Math.sin(t * 1.9);
        boy.g.rotation.set(0, 0, -PI / 2);
        boy.g.position.set(-0.62, 0.44, -0.07);
        boy.legs.forEach((_, i) => leg(boy, i, i ? 0.42 : 0.62, i ? 0.7 : 1.0));
        boy.torso.scale.set(1 + 0.05 * breath, 1, 1 + 0.07 * breath);
        hand(boy, 1, 0.17, 0.3, 0.15); hand(boy, 0, 0.1, 0.24, 0.17);
        boy.head.rotation.set(0.03 * breath, 0, 0.06);
        // His eyes close as he is said to sleep.
        look(boy, t < 0.45 ? 'open' : t < 0.7 ? 'shut' : 'asleep', 'smile');
        this.zs.forEach((m, i) => {
          const c = (t - 1.1 - i * 0.95) / 2.85, k = c - Math.floor(c);
          m.visible = c > 0;
          m.position.set(0.84 + k * 0.5 + 0.05 * Math.sin(k * 7), 0.78 + k * 0.95, -0.1);
          m.scale.setScalar(0.65 + k * 0.95);
          m.rotation.z = 0.2 * Math.sin(k * 6 + i);
          m.material.opacity = Math.min(1, k * 7) * (1 - smooth((k - 0.72) / 0.28));
        });
        break;
      }

      case 'read': {
        this.cushion.visible = true;
        this.cushion.position.set(0.55, 0, 0.0);
        rest(girl, 0.55, 0, T);
        this.sit(girl, 0.35);
        const first = W + 0.1, second = W + 3.1;
        const a = ramp(t, first, first + 1.1), b = ramp(t, second, second + 1.1);
        this.bookAt(girl, 0, 0.075, 0.33, 0.78, a, b, 0.96);
        const turning = a > 0 && a < 1 ? a : b > 0 && b < 1 ? b : 0;
        hand(girl, 0, -0.25, 0.08, 0.24);
        hand(girl, 1, 0.25, 0.08, 0.24);
        // Her hand goes over with the page.
        const lead = Math.max(during(t, first - 0.3, first + 1.35, 0.3), during(t, second - 0.3, second + 1.35, 0.3));
        if (lead > 0) hand(girl, 1, 0.23 * Math.cos(turning * PI * 0.72), 0.1 + 0.15 * Math.sin(turning * PI), 0.22, lead);
        const across = Math.sin(t * 1.5);
        girl.head.rotation.set(0.3, 0.13 * across, 0);
        gaze(girl, 0.5 * across, -1);
        look(girl, (T % 3.4) < 0.12 ? 'shut' : 'open', a > 0.9 && t < first + 2.4 ? 'laugh' : 'smile');
        break;
      }

      case 'all': this.wall(t, T, roll); break;

      case 'hello':
      default: {
        // In they run, from both sides; a wave; then a hop, a clap and a twirl.
        const run = 1 - smooth((t + 0.15) / 1.15);
        [boy, girl].forEach((who, j) => {
          const s = j ? 1 : -1;
          rest(who, s * (0.62 + 0.9 * run), 0.1, T);
          if (t < 0.95) {
            runPose(who, t * 2.1, clamp(run * 4));
            who.g.rotation.y = -s * 1.15 * clamp(run * 3);
            look(who, 'open', 'laugh');
            return;
          }
          blink(who, T, 'laugh');
          const hi = during(t, 0.95, 2.75, 0.25) + ramp(t, 6.6, 6.9);
          if (hi > 0) { wavePose(who, j, t, clamp(hi)); who.head.rotation.z = -s * 0.09; }
          if (t > 2.6 && t < 4.0) jumpPose(who, t, 3.05, 0.17);
          const clapping = during(t, 4.0, 5.55, 0.2);
          if (clapping > 0) {
            clapPose(who, t - 4.0, 0.4, clapping);
            who.g.updateWorldMatrix(true, true);
            const p = this.handsOf(who);
            if (t > 4.35 && t < 5.5) this.burst(p.x, p.y, p.z + 0.16, ((t - 4) % 0.4) + 0.03, j * 6, 6, 0.15);
          }
          const spin = smooth((t - 5.6) / 0.95);
          if (spin > 0 && spin < 1) {
            who.g.rotation.y = s * TAU * spin;
            const out = Math.sin(spin * PI);
            who.arms.forEach((_, i) => swing(who, i, 0, 0.24 + 1.15 * out, 0.15));
            plaits(who, 0.9 * out);
            look(who, 'happy', 'laugh');
          }
        });
      }
    }
  },

  /** Ripples left behind a swimmer going `face` (1 right, -1 left). */
  wake(x, z, face, t, size) {
    this.ripples.forEach((m, i) => {
      const c = t * 0.75 + i / this.ripples.length, k = c - Math.floor(c);
      const way = Math.sign(face) || 1;
      m.visible = Math.abs(face) > 0.6;
      m.position.set(x - way * (0.28 + 0.36 * k) * size, 0.014 + i * 0.0006, z + 0.02);
      m.rotation.set(-PI / 2, 0, way > 0 ? PI / 2 : -PI / 2);
      m.scale.set((0.2 + 0.2 * k) * size, (0.2 + 0.36 * k) * size, 1);
      m.material.opacity = 0.85 * (1 - k) * Math.min(1, k * 6);
    });
  },

  /** Cross-legged on something `high` off the ground, her frock spread over her knees. */
  sit(who, high) {
    who.body.position.y = high / who.size + 0.055 - HIP + 0.02;
    who.legs.forEach((l, i) => {
      const s = i ? 1 : -1;
      A.set(s * 0.82, -0.12, 0.6); B.set(-s * 0.93, -0.16, 0.42);
      aim(l.thigh, l.shin, A, B);
      l.foot.rotation.set(0.3, 0, s * 0.3);
    });
    if (who.skirt) who.skirt.scale.set(1.18, 0.42, 1.2);
  },
  /** The open book in front of someone, its near edge tipped down to the child looking on; `a` and `b`: how far each leaf has turned. */
  bookAt(who, x, y, z, tip, a, b, size = 1) {
    const g = this.book.g;
    g.visible = true;
    who.torso.updateWorldMatrix(true, false);
    A.set(x, y, z);
    who.torso.localToWorld(A);
    this.root.worldToLocal(A);
    g.position.copy(A);
    g.rotation.set(tip, who.g.rotation.y, 0);
    g.scale.setScalar(who.size * size);
    this.book.leaves.forEach((leaf, i) => { leaf.rotation.z = mix(0.15 - i * 0.01, PI - 0.15 + i * 0.01, i ? b : a); });
  },

  /** The bird: a flutter on the ground, up, two big loops, down again on the same spot. */
  fly(t, T) {
    const UP = 0.75, LAP = 3.3, HOME = UP + 2 * LAP + 0.55, DOWN_AT = HOME + 0.95;
    const HX = 0.62, HZ = 0.1, CX = 1.0, CY = 0.87, RX = 0.62, RY = 0.42;
    // Round it goes: right along the bottom and near, left along the top and farther off.
    const spot = (c, out) => { const a = -PI / 2 + c * TAU; out.set(CX + RX * Math.cos(a), CY + RY * Math.sin(a), HZ - 0.12 - 0.3 * Math.sin(a)); };
    const at = (s, out) => {
      const c = (s - UP) / LAP;
      spot(c, out);
      const up = 1 - ramp(s, UP, UP + 0.75), down = ramp(s, HOME - 0.35, DOWN_AT), k = Math.max(up, down);
      out.lerp(B.set(HX, 0, HZ), k);
    };
    const p = vec(), q = vec();
    at(t, p); at(t + 0.06, q);
    q.sub(p);
    const air = Math.min(ramp(t, UP - 0.1, UP + 0.25), 1 - ramp(t, DOWN_AT - 0.2, DOWN_AT));
    // It faces the way it goes, but always leaves its face a little to the child.
    const sway = clamp(q.x / 0.06, -1, 1);
    this.birdAt(p.x, p.y, p.z, 0.98, sway * 1.05 * air + 0.35 * (1 - air) * Math.sin(T * 1.2), T);
    const flutter = during(t, 0.25, UP + 0.1, 0.12);
    const land = during(t, DOWN_AT - 0.1, DOWN_AT + 0.6, 0.15);
    flap(this.bird, t > 0.25 && t < DOWN_AT + 0.45 ? 1 : 0, t * 3.1, air > 0.3 ? 1 : 0.8);
    const b = this.bird;
    b.body.rotation.x = air * (0.42 - clamp(q.y / 0.05, -1, 1) * 0.45);
    b.body.rotation.z = -sway * 0.12 * air;
    b.head.rotation.x = -b.body.rotation.x * 0.7;
    b.body.position.y = 0.45 + (flutter + land) * 0.03 * Math.sin(t * 19) + air * 0.04 * -Math.sin(t * 3.1 * TAU);
    b.jaw.rotation.x = 0.15 + 0.35 * during(t, DOWN_AT + 0.7, DOWN_AT + 1.4, 0.15) * Math.abs(Math.sin(t * 9));
    if (t > DOWN_AT + 0.6) b.g.position.y += 0.05 * Math.abs(Math.sin((t - DOWN_AT) * 5));
  },

  /** The last step: whoever's word it is does it, as it is said. Then a jump together, and clapping. */
  wall(t, T, roll) {
    const { boy, girl } = this;
    let i = -1;
    for (let j = 0; j < 11; j += 1) if (t >= roll[j] - 0.1) i = j;
    const from = (roll[i] ?? 0) - 0.1, to = (roll[i + 1] ?? 99) - 0.1;
    const word = WORDS[i];
    // Some words have a silence after them: an action lasts as long as it needs, no longer than to the next word.
    const u = t - from, k = clamp(during(t, from, Math.min(to, from + 1.5), 0.12) * 1.2);
    const close = roll[10] ?? 99, end = t - close;

    const BX = -1.0, GX = 1.0;
    rest(boy, BX, 0.05, T); rest(girl, GX, 0.05, T);

    this.pond.visible = true;
    this.pond.position.set(0, 0, 0.12);
    this.pond.scale.set(0.5, 1, 0.3);
    const swum = t >= roll[5] - 0.1, flown = t - (roll[6] - 0.1);
    const swims = word === 'swim' ? k : swum && end > 0 ? 0.6 : 0;
    const sx = swims ? 0.13 * Math.sin(T * 2.6) : 0;
    this.duckAt(sx, 0.12, 0.56, swims ? 0.95 * Math.cos(T * 2.6) : 0.25, T, swims ? 1.2 : 0.35);
    if (swims) this.wake(sx, 0.12, Math.cos(T * 2.6), t, 0.42);

    if (flown > 0) {
      // Down it comes from behind on the right, and stays in the air over the duck, its wings beating.
      const g = 1 - smooth(flown / 0.42);
      this.birdAt(0.12 * g + 0.05 * Math.sin(T * 1.9), 0.86 - 0.3 * g + 0.04 * Math.sin(T * 3.1), -0.25 - 0.3 * g, 0.58 * Math.min(1, 0.4 + flown * 3), 0.3 * Math.sin(T * 1.1), T);
      flap(this.bird, 1, T * 2.9, 1);
      this.bird.body.rotation.x = 0.2 - 0.3 * g;
    }

    const watch = (who, x) => gaze(who, x, 0);
    if (word === 'jump' || word === 'wave' || word === 'read') watch(boy, 0.9);
    if (word === 'run' || word === 'walk' || word === 'eat' || word === 'sleep') watch(girl, -0.9);
    if (word === 'swim') { watch(boy, 0.9); watch(girl, -0.9); }
    if (word === 'fly') { gaze(boy, 0.8, 0.8); gaze(girl, -0.8, 0.8); }

    if (word === 'run') { runPose(boy, u * 2.6, k); boy.g.rotation.y = 1.15 * k; boy.head.rotation.y = -0.5 * k; look(boy, 'open', 'laugh'); }
    if (word === 'jump') jumpPose(girl, t, from + 0.12, 0.24);
    if (word === 'walk') { walkPose(boy, u * 1.35, k); boy.g.rotation.y = 1.05 * k; boy.head.rotation.y = -0.5 * k; }
    if (word === 'clap') for (const [j, who] of [boy, girl].entries()) {
      clapPose(who, u + 0.12, 0.27, k); look(who, 'happy', 'laugh');
      who.g.updateWorldMatrix(true, true);
      const p = this.handsOf(who);
      this.burst(p.x, p.y, p.z + 0.16, ((u + 0.12) % 0.27) + 0.03, j * 6, 6, 0.14);
    }
    if (word === 'wave') { wavePose(girl, 1, t * 1.5, k); girl.head.rotation.z = 0.1 * Math.sin(t * 10); look(girl, 'open', 'laugh'); }
    if (word === 'eat') {
      const bite = u > 0.28;
      hand(boy, 1, bite ? 0.097 : 0.125, bite ? 0.13 : 0.08, 0.235, k); boy.head.rotation.y = 0.14 * k;
      look(boy, bite ? 'happy' : 'open', bite ? 'smile' : 'oh'); boy.face.oh.scale.set(1.2, 1.2, 1); boy.face.oh.position.y = 0.012;
      if (k > 0.5) this.bananaIn(boy, bite ? 0.097 : 0.125, bite ? 0.17 : 0.12, 0.245, [-0.12, 0.5], 1, bite ? 1 : 0);
    }
    if (word === 'sleep') {
      dozePose(boy, k, T);
      this.zs.forEach((m, j) => { const z = clamp(u * 2.2 - j * 0.3); m.visible = z > 0 && k > 0.3; m.position.set(BX - 0.38 - j * 0.1, 1.02 + j * 0.14 + 0.04 * u, 0.1); m.scale.setScalar(z * (0.5 + j * 0.18)); m.rotation.z = 0.15 * j; m.material.opacity = k; });
    }
    if (word === 'read') {
      this.bookAt(girl, 0, 0.045, 0.28, 0.85, smooth((u - 0.15) / 0.4), 0, 0.82 * Math.max(0.05, pop(u, 0, 0.16)) * (k > 0.05 ? 1 : 0.01));
      hand(girl, 0, -0.2, 0.04, 0.2, k); hand(girl, 1, 0.2, 0.04, 0.2, k);
      girl.head.rotation.x = 0.25 * k; gaze(girl, 0, -1);
    }

    if (end > -0.1) {
      for (const [j, who] of [boy, girl].entries()) {
        blink(who, T, 'laugh');
        if (end < 1.45) { jumpPose(who, t, close + 0.35, 0.22); who.plaits.forEach((p) => { p.first.rotation.z *= 0.5; }); }   // room for the bird
        else {
          // Hands in the air, then clapping with the class to the end.
          clapPose(who, end - 1.45, 0.5, ramp(end, 1.45, 1.7));
          who.head.rotation.z = (j ? 1 : -1) * 0.09 * Math.sin(end * TAU);
          if (end > 1.75) { who.g.updateWorldMatrix(true, true); const p = this.handsOf(who); this.burst(p.x, p.y, p.z + 0.16, ((end - 1.45) % 0.5) + 0.03, j * 6, 6, 0.16); }
        }
      }
    }
  },

  remove() {
    this.el.removeObject3D('mesh');
    this.words?.concat(this.title).forEach((w) => { w.parts.forEach(({ el }) => el.remove()); w.card.remove(); });
  },
});
