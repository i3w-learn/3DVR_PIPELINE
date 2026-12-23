/**
 * Sports and games as a little play, on one strip of soft green close to the
 * child (tools/build/sports.js). Two children, a girl in red and a boy in
 * blue, meet six things and play six games with them. Each thing is first
 * alone and big ("This is a bat."); a child runs up, is delighted and takes
 * it; then the two play the game with it, side to side across the picture,
 * each thing coming into play at the moment its word is spoken.
 *
 *   khelnatak   the page (one soft blue all round), the green strip with a pale
 *               round of light behind, the two players, the things, and the words
 *
 * The acts, in step order:
 *
 *   hello       they run in and wave, two star jumps, and the six things peep up
 *   thing       one thing alone, big, turning a little; a child takes it
 *   cricket     the ball is bowled, bounces, is hit and flies away
 *   football    she kicks, he dives, the net bulges
 *   badminton   a shuttlecock goes to and fro over the net in high arcs
 *   hockey      she dribbles and scores; then sticks held high and a golden cup
 *   basketball  two bounces, a jump, a throw, down through the hoop
 *   tennis      a ball over a low net, one bounce on each side
 *
 * The four languages' clips are of different lengths, so `cues` has the seconds
 * for each of them. Everything moves on the step's own clock
 * (lesson-seconds.js): every headset shows the same moment, and Pause holds it.
 *
 * The children are made and moved as in the action words play.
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

/** What everything lit is made of. */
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
      { geometry: new THREE.CylinderGeometry(0.078, 0.084, 0.13, 18), matrix: place(0, -0.055, 0), color: bottom, shade: [0.86, 1.05] },
      { geometry: new THREE.CylinderGeometry(0.085, 0.086, 0.02, 18), matrix: place(0, -0.114, 0), color: trim },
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
  torso.add(solid([
    { geometry: new THREE.CylinderGeometry(0.108, 0.13, 0.235, 26), matrix: place(0, 0.095, 0), color: top, shade: [0.86, 1.04] },
    { geometry: ball(0.114, 22, 12), matrix: place(0, 0.205, 0, { sy: 0.44 }), color: top, shade: [0.96, 1.06] },
    { geometry: new THREE.CylinderGeometry(0.1165, 0.1255, 0.06, 26, 1, true), matrix: place(0, 0.115, 0), color: trim },
    { geometry: new THREE.CylinderGeometry(0.122, 0.12, 0.06, 22), matrix: place(0, -0.04, 0), color: bottom, shade: [0.9, 1] },
  ]));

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

  return { g, body, torso, head, face: f, plaits, arms, legs, size, seed, girl };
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
/** A leg: the thigh swung `h` forward, the knee bent `k`, swung `apart` to the side. */
function leg(who, i, h, k, apart = 0) {
  const l = who.legs[i];
  l.h = h; l.k = k;
  l.thigh.rotation.set(-h, 0, (i ? 1 : -1) * apart);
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
  who.legs.forEach((_, i) => leg(who, i, crouch * 1.0 + tuck * (i ? 0.75 : 0.35), crouch * 1.85 + tuck * (i ? 1.5 : 1.25)));
  who.torso.rotation.x = crouch * 0.36;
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
/** A star jump: arms and legs go out and in, `n` times from `at`, each `every` seconds. */
function starJumps(who, t, at, every, n) {
  const u = (t - at) / every;
  if (u < 0 || u > n) return;
  const p = u % 1, out = smooth(Math.sin(p * PI) * 1.25);
  const bend = 0.35 * Math.pow(1 - Math.sin(p * PI), 4);
  who.legs.forEach((_, i) => leg(who, i, bend, bend * 2, 0.5 * out));
  ground(who, 0.2 * Math.sin(p * PI));
  who.arms.forEach((_, i) => swing(who, i, 0.05, mix(0.3, 2.45, out), 0.15));
  plaits(who, 1.0 * out);
  look(who, 'happy', 'laugh');
}

/** A value that goes from one moment's to the next's, eased. */
function key(t, frames) {
  if (t <= frames[0][0]) return frames[0][1];
  for (let i = 1; i < frames.length; i += 1) {
    const [t1, v1] = frames[i], [t0, v0] = frames[i - 1];
    if (t < t1) return mix(v0, v1, smooth((t - t0) / (t1 - t0)));
  }
  return frames[frames.length - 1][1];
}
/** Between two places by way of a height: `k` 0 to 1, `high` above the straight line. */
const arc = (out, a, b, high, k) => { out.lerpVectors(a, b, k); out.y += 4 * high * k * (1 - k); return out; };

/* ----------------------------------------------------------- the things -- */

/** A picture wrapped round a ball: `paint(x, y, z)` gives the colour of each direction. */
function ballPicture(wide, paint) {
  const canvas = document.createElement('canvas');
  const high = wide / 2;
  canvas.width = wide; canvas.height = high;
  const ctx = canvas.getContext('2d'), image = ctx.createImageData(wide, high);
  for (let j = 0; j < high; j += 1) {
    const v = ((j + 0.5) / high) * PI, y = Math.cos(v), s = Math.sin(v);
    for (let i = 0; i < wide; i += 1) {
      const u = ((i + 0.5) / wide) * TAU;
      image.data.set(paint(-Math.cos(u) * s, y, Math.sin(u) * s), (j * wide + i) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
const blend = (a, b, k) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * k).concat(255);

/** A football: twelve black five-sided patches and twenty white six-sided ones, as a real one is sewn. */
function footballPaint() {
  const f = (1 + Math.sqrt(5)) / 2, five = [], six = [];
  const add = (list, x, y, z) => { const d = Math.hypot(x, y, z); list.push([x / d, y / d, z / d]); };
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    add(five, 0, a, b * f); add(five, a, b * f, 0); add(five, b * f, 0, a);
    add(six, 0, b * f, a / f); add(six, b * f, a / f, 0); add(six, a / f, 0, b * f);
    for (const c of [-1, 1]) add(six, a, b, c);
  }
  return (x, y, z) => {
    let p = 0, h = 0, h2 = 0;
    for (const n of five) p = Math.max(p, n[0] * x + n[1] * y + n[2] * z);
    for (const n of six) { const d = n[0] * x + n[1] * y + n[2] * z; if (d > h) { h2 = h; h = d; } else if (d > h2) h2 = d; }
    p /= 2.32744; h /= 2.26728; h2 /= 2.26728;
    const seam = smooth((h - h2) / 0.012 - 0.35);
    return blend(blend([120, 128, 140], [255, 255, 255], seam), [24, 26, 32], smooth((p - h) / 0.004 + 0.5));
  };
}
/** A basketball: orange, one line round it each way and a curve on either side. */
function basketballPaint(x, y, z) {
  const d = Math.min(Math.abs(x), Math.abs(y), Math.abs(Math.abs(x) - 0.62 - 0.1 * y * y) * 1.15);
  return blend([38, 22, 16], [245, 104, 12], smooth((d - 0.016) / 0.012));
}
function tennisPaint() {
  const seam = Array.from({ length: 220 }, (_, i) => {
    const a = (i / 220) * TAU, p = [3 * Math.cos(a) + Math.cos(3 * a), 3 * Math.sin(a) - Math.sin(3 * a), 2 * Math.sqrt(3) * Math.sin(2 * a)];
    const d = Math.hypot(...p);
    return p.map((v) => v / d);
  });
  return (x, y, z) => {
    let near = -1;
    for (const p of seam) near = Math.max(near, p[0] * x + p[1] * y + p[2] * z);
    return blend([255, 255, 255], [205, 238, 40], smooth((Math.acos(clamp(near, -1, 1)) - 0.07) / 0.05));
  };
}
/** A ball of radius 1 with its picture on it. */
function pictureBall(map) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshStandardMaterial({ map, roughness: 0.75, metalness: 0, toneMapped: false }));
  m.userData.castShadow = true;
  const g = group();
  g.add(m);
  return g;
}

let meshMap = null;
/** A net's squares: lines with nothing between them. One picture is four squares by four. */
function netMap() {
  if (meshMap) return meshMap;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 9;
  for (let i = 0; i <= 4; i += 1) {
    ctx.beginPath(); ctx.moveTo(i * 64, 0); ctx.lineTo(i * 64, 256); ctx.moveTo(0, i * 64); ctx.lineTo(256, i * 64); ctx.stroke();
  }
  meshMap = new THREE.CanvasTexture(canvas);
  meshMap.wrapS = meshMap.wrapT = THREE.RepeatWrapping;
  meshMap.colorSpace = THREE.SRGBColorSpace;
  meshMap.anisotropy = 8;
  return meshMap;
}
/** Netting on a shape: `square` is how big one square of it is; `w` and `h` how big the shape is. */
function netting(geometry, w, h, square, color = '#ffffff', veil = 0.16) {
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, (uv.getX(i) * w) / (square * 4), (uv.getY(i) * h) / (square * 4));
  const m = plain(geometry, color, { map: netMap(), transparent: true, depthWrite: false });
  m.renderOrder = 3;
  const g = group();
  if (veil) {
    const back = plain(geometry, '#ffffff', { transparent: true, opacity: veil, depthWrite: false });
    back.renderOrder = 2;
    g.add(back);
  }
  g.add(m);
  return g;
}

/**
 * The things that are held. Each is one long from end to end, its hand-hold at
 * its place, its business end up (+y), its flat face towards the child (+z).
 */
function batMade() {
  const g = group();
  const blade = new THREE.Shape();
  const w = 0.088, low = 0.17, top = 0.85, r = 0.05;
  blade.moveTo(-0.03, low - 0.045); blade.lineTo(0.03, low - 0.045);
  blade.quadraticCurveTo(w, low - 0.03, w, low + 0.06);
  blade.lineTo(w, top - r); blade.quadraticCurveTo(w, top, w - r, top + 0.006);
  blade.lineTo(-w + r, top + 0.006); blade.quadraticCurveTo(-w, top, -w, top - r);
  blade.lineTo(-w, low + 0.06); blade.quadraticCurveTo(-w, low - 0.03, -0.03, low - 0.045);
  const wood = new THREE.ExtrudeGeometry(blade, { depth: 0.04, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 6 });
  const wedge = new THREE.Shape();
  wedge.moveTo(-0.03, low - 0.04); wedge.lineTo(0.03, low - 0.04); wedge.lineTo(0, low + 0.13);
  const grain = [-0.055, -0.02, 0.018, 0.052].map((x, i) => ({ geometry: new THREE.BoxGeometry(0.004, 0.5 - (i % 2) * 0.07, 0.002), matrix: place(x, 0.6, 0.0335), color: '#dcae6c' }));
  g.add(solid([
    { geometry: wood, matrix: place(0, 0, -0.02), color: '#f0c988', shade: [0.96, 1.04] },
    ...[1, -1].map((s) => ({ geometry: new THREE.ShapeGeometry(wedge), matrix: place(0, 0, s * 0.0335), color: '#c98d4c' })),
    ...grain,
    { geometry: new THREE.CylinderGeometry(0.03, 0.03, 0.27, 18), matrix: place(0, 0, 0), color: '#e2342e' },
    ...Array.from({ length: 9 }, (_, i) => ({ geometry: new THREE.TorusGeometry(0.0295, 0.0065, 6, 18), matrix: place(0, -0.11 + i * 0.028, 0, { rx: PI / 2 + 0.16 }), color: '#ff7a68' })),
    { geometry: ball(0.034, 14, 8), matrix: place(0, -0.137, 0, { sy: 0.45 }), color: '#b3201d' },
  ]));
  return g;
}
/** A racket: an oval head of strings `rx` by `ry` on a shaft. */
function racketMade({ rx, ry, thick, grip, long, shaft, throat, frame, wrap, wind, string = '#ffffff', square }) {
  const g = group();
  const base = grip * 0.6, mid = 0.96 - ry - 0.14 + 0.04;
  const oval = (rr, tube) => {
    const curve = new THREE.EllipseCurve(0, 0, rx * rr, ry * rr, 0, TAU);
    const path = new THREE.CatmullRomCurve3(curve.getPoints(40).slice(0, 40).map((p) => vec(p.x, p.y, 0)), true);
    return new THREE.TubeGeometry(path, 56, tube, 8, true);
  };
  const rod = (a, b, r) => {
    const d = b.clone().sub(a), m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(vec(0, 1, 0), d.clone().normalize()), vec(1, 1, 1));
    return { geometry: new THREE.CylinderGeometry(r, r, d.length(), 10), matrix: m, color: frame };
  };
  const neck = mid - ry;
  g.add(solid([
    { geometry: oval(1, thick), matrix: place(0, mid, 0), color: frame },
    ...(throat ? [-1, 1].map((s) => rod(vec(s * 0.012, base - 0.02, 0), vec(s * rx * 0.62, mid - ry * 0.78, 0), thick * 0.9)) : [rod(vec(0, base - 0.02, 0), vec(0, neck, 0), shaft), { geometry: ball(thick * 1.7, 12, 8), matrix: place(0, neck, 0), color: frame }]),
    { geometry: new THREE.CylinderGeometry(long, long * 1.06, grip, 14), matrix: place(0, base - grip / 2, 0), color: wrap },
    ...Array.from({ length: 6 }, (_, i) => ({ geometry: new THREE.TorusGeometry(long * 1.0, long * 0.14, 5, 16), matrix: place(0, base - grip * (0.1 + i * 0.16), 0, { rx: PI / 2 + 0.2 }), color: wind })),
    { geometry: new THREE.CylinderGeometry(long * 1.28, long * 1.28, 0.018, 14), matrix: place(0, base - grip, 0), color: frame },
  ]));
  const sheet = new THREE.Shape();
  sheet.absellipse(0, 0, rx, ry, 0, TAU);
  const geometry = new THREE.ShapeGeometry(sheet, 40), p = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
  for (let i = 0; i < p.count; i += 1) uv.setXY(i, p.getX(i), p.getY(i));
  const strings = netting(geometry, 1, 1, square, string, 0.3);
  strings.position.set(0, mid, 0);
  g.add(strings);
  g.userData.mid = mid;
  return g;
}
const badmintonRacket = (pale = false) => racketMade({
  rx: 0.148, ry: 0.185, thick: 0.011, grip: 0.2, long: 0.021, shaft: 0.0095, square: 0.026,
  ...(pale ? { frame: '#d9ecf8', wrap: '#e6f2fa', wind: '#d3e8f6' } : { frame: '#8a2be0', wrap: '#ffb800', wind: '#ffd75a' }),
});
const tennisRacket = () => racketMade({ rx: 0.215, ry: 0.265, thick: 0.021, grip: 0.24, long: 0.036, throat: true, square: 0.043, frame: '#e8541a', wrap: '#22407a', wind: '#4a72bd' });
function stickMade() {
  const g = group();
  const path = new THREE.CatmullRomCurve3([
    vec(0, -0.14, 0), vec(0, 0.1, 0), vec(0, 0.4, 0), vec(0, 0.66, 0), vec(0.006, 0.74, 0), vec(0.03, 0.8, 0), vec(0.076, 0.826, 0), vec(0.124, 0.808, 0), vec(0.15, 0.758, 0),
  ]);
  const tube = new THREE.TubeGeometry(path, 60, 0.027, 12, false);
  g.add(solid([
    { geometry: tube, matrix: place(0, 0, 0, { sz: 0.8 }), color: '#e9b061' },
    { geometry: ball(0.0275, 12, 8), matrix: place(0.15, 0.758, 0, { sz: 0.8 }), color: '#e9b061' },
    { geometry: new THREE.CylinderGeometry(0.031, 0.031, 0.27, 14), matrix: place(0, -0.005, 0), color: '#0c9a84' },
    ...Array.from({ length: 9 }, (_, i) => ({ geometry: new THREE.TorusGeometry(0.0305, 0.006, 6, 16), matrix: place(0, -0.12 + i * 0.029, 0, { rx: PI / 2 + 0.16 }), color: '#5ed6c0' })),
    { geometry: ball(0.034, 14, 8), matrix: place(0, -0.142, 0, { sy: 0.45 }), color: '#087263' },
    { geometry: new THREE.CylinderGeometry(0.0285, 0.0285, 0.05, 14), matrix: place(0, 0.56, 0, { sz: 0.85 }), color: '#0c9a84' },
  ]));
  return g;
}
/** A shuttlecock one long, its round cork nose down at its place's foot, its feathers up. */
function shuttleMade() {
  const g = group();
  const feathers = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * TAU, s = new THREE.Shape();
    s.moveTo(-0.045, 0); s.lineTo(0.045, 0); s.lineTo(0.1, 0.55); s.quadraticCurveTo(0, 0.72, -0.1, 0.55);
    const m = new THREE.Matrix4().makeRotationY(a).multiply(place(0, 0.3, 0.17, { rx: 0.36 }));
    return { geometry: new THREE.ShapeGeometry(s, 6), matrix: m, color: i % 2 ? '#ffffff' : '#dfe9f4' };
  });
  g.add(solid([
    ...feathers,
    { geometry: ball(0.19, 20, 14), matrix: place(0, 0.17, 0), color: '#e79a4c', shade: [0.88, 1.06] },
    { geometry: new THREE.CylinderGeometry(0.2, 0.19, 0.1, 20), matrix: place(0, 0.27, 0), color: '#e5383b' },
    { geometry: new THREE.TorusGeometry(0.272, 0.014, 6, 28), matrix: place(0, 0.56, 0, { rx: PI / 2 }), color: '#e5383b' },
  ]));
  return g;
}
/** A golden cup with two handles, a ball on its lid, one tall. */
function cupMade() {
  const g = group();
  const gold = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.25, side: THREE.DoubleSide, toneMapped: false });
  const line = [[0.001, 0.2], [0.05, 0.205], [0.045, 0.3], [0.1, 0.34], [0.2, 0.44], [0.245, 0.58], [0.255, 0.7], [0.275, 0.72]].map(([x, y]) => new THREE.Vector2(x, y));
  const mesh = new THREE.Mesh(mergeParts([
    { geometry: new THREE.LatheGeometry(line, 36), color: '#ffbf1a', shade: [0.86, 1.05] },
    { geometry: new THREE.SphereGeometry(0.255, 30, 10, 0, TAU, 0, PI / 2), matrix: place(0, 0.72, 0, { sy: 0.42 }), color: '#ffcf3d', shade: [0.9, 1.06] },
    { geometry: ball(0.085, 20, 14), matrix: place(0, 0.905, 0), color: '#ffffff' },
    ...[-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(0.12, 0.024, 8, 20, PI * 1.12), matrix: place(s * 0.235, 0.575, 0, { rz: s > 0 ? -PI * 0.56 : PI * 0.44 }), color: '#ffb300' })),
    { geometry: new THREE.CylinderGeometry(0.12, 0.15, 0.05, 28), matrix: place(0, 0.185, 0), color: '#ffbf1a' },
    { geometry: new THREE.CylinderGeometry(0.17, 0.2, 0.16, 28), matrix: place(0, 0.08, 0), color: '#8a4a22', shade: [0.85, 1.1] },
  ]), gold);
  mesh.userData.castShadow = true;
  g.add(mesh);
  return g;
}

/** A goal: its mouth faces +z, its foot is the ground under the middle of the mouth. The back of the net can bulge. */
function goalMade(w, h, d, r, square) {
  const g = group();
  const pole = (long, x, y, z, turn = {}) => ({ geometry: new THREE.CylinderGeometry(r, r, long, 14), matrix: place(x, y, z, turn), color: '#ff5a36', shade: [0.92, 1.06] });
  const back = d * 0.55;
  const slant = Math.hypot(h, d - back);
  g.add(solid([
    ...[-1, 1].flatMap((s) => [
      pole(h, s * w / 2, h / 2, 0),
      { geometry: ball(r, 14, 10), matrix: place(s * w / 2, h, 0), color: '#ff5a36' },
      { ...pole(d, s * w / 2, r * 0.6, -d / 2, { rx: PI / 2 }), geometry: new THREE.CylinderGeometry(r * 0.6, r * 0.6, d, 10) },
    ]),
    pole(w, 0, h, 0, { rz: PI / 2 }),
    { ...pole(w, 0, r * 0.6, -d, { rz: PI / 2 }), geometry: new THREE.CylinderGeometry(r * 0.6, r * 0.6, w, 10) },
  ]));
  const top = netting(new THREE.PlaneGeometry(w, d - back), w, d - back, square);
  top.position.set(0, h, -(d - back) / 2); top.rotation.x = -PI / 2;
  g.add(top);
  for (const s of [-1, 1]) {
    const side = new THREE.Shape();
    side.moveTo(0, 0); side.lineTo(0, h); side.lineTo(d - back, h); side.lineTo(d, 0);
    const m = netting(new THREE.ShapeGeometry(side), 1, 1, square);
    m.position.set(s * w / 2, 0, 0); m.rotation.y = PI / 2;
    g.add(m);
  }
  const sheet = new THREE.PlaneGeometry(w, 1, 16, 10), flat = sheet.getAttribute('position').clone();
  const rear = netting(sheet, w, slant, square);
  g.add(rear);
  const p = sheet.getAttribute('position');
  /** Push the back of the net out by `k` round a place on it (across, and up from 0 to 1). */
  g.userData.bulge = (k, across = 0, up = 0.5) => {
    for (let i = 0; i < p.count; i += 1) {
      const x = flat.getX(i), v = flat.getY(i) + 0.5;
      const near = Math.exp(-((x - across) ** 2 + ((v - up) * h) ** 2) / 0.07);
      p.setXYZ(i, x, v * h, mix(-d, -(d - back), v) - k * near);
    }
    p.needsUpdate = true;
  };
  g.userData.bulge(0);
  return g;
}
/** A net to play over: two posts and a net between them, along x. */
function courtNet(w, h, low, square, color) {
  const g = group();
  g.add(solid([
    ...[-1, 1].flatMap((s) => [
      { geometry: new THREE.CylinderGeometry(0.028, 0.032, h + 0.04, 14), matrix: place(s * w / 2, (h + 0.04) / 2, 0), color, shade: [0.9, 1.06] },
      { geometry: ball(0.042, 14, 10), matrix: place(s * w / 2, h + 0.05, 0), color },
      { geometry: new THREE.CylinderGeometry(0.1, 0.12, 0.04, 20), matrix: place(s * w / 2, 0.02, 0), color },
    ]),
    { geometry: new THREE.BoxGeometry(w, 0.055, 0.014), matrix: place(0, h - 0.02, 0), color: '#ffffff' },
  ]));
  const m = netting(new THREE.PlaneGeometry(w, h - low), w, h - low, square, '#ffffff', 0.22);
  m.position.set(0, (h + low) / 2 - 0.03, 0);
  g.add(m);
  return g;
}
function stumpsMade() {
  const g = group();
  g.add(solid([
    ...[-1, 0, 1].flatMap((i) => [
      { geometry: new THREE.CylinderGeometry(0.022, 0.022, 0.62, 12), matrix: place(i * 0.085, 0.31, 0), color: '#f3cf94', shade: [0.88, 1.06] },
      { geometry: ball(0.022, 10, 8), matrix: place(i * 0.085, 0.62, 0), color: '#f3cf94' },
    ]),
    ...[-1, 1].map((i) => ({ geometry: capsule(0.014, 0.06, 8), matrix: place(i * 0.043, 0.648, 0, { rz: PI / 2 }), color: '#e2342e' })),
  ]));
  return g;
}
/** A basketball post: the board faces +z, the hoop is `RIM` high and in front of it. */
const RIM = { y: 1.5, z: 0.3, r: 0.2 };
function hoopMade() {
  const g = group();
  const bar = (w, h, x, y) => ({ geometry: new THREE.BoxGeometry(w, h, 0.012), matrix: place(x, y, 0.024), color: '#e5383b' });
  g.add(solid([
    { geometry: new THREE.CylinderGeometry(0.045, 0.05, 1.62, 18), matrix: place(0, 0.81, -0.14), color: '#2a63d6', shade: [0.86, 1.08] },
    { geometry: new THREE.CylinderGeometry(0.2, 0.23, 0.07, 28), matrix: place(0, 0.035, -0.14), color: '#2a63d6' },
    { geometry: new THREE.BoxGeometry(0.07, 0.07, 0.14), matrix: place(0, 1.6, -0.07), color: '#2a63d6' },
    { geometry: new THREE.BoxGeometry(0.76, 0.52, 0.035), matrix: place(0, 1.68, 0), color: '#ffffff' },
    bar(0.76, 0.03, 0, 1.925), bar(0.76, 0.03, 0, 1.435), bar(0.03, 0.52, -0.365, 1.68), bar(0.03, 0.52, 0.365, 1.68),
    bar(0.3, 0.024, 0, 1.77), bar(0.3, 0.024, 0, 1.58), bar(0.024, 0.2, -0.14, 1.675), bar(0.024, 0.2, 0.14, 1.675),
    { geometry: new THREE.TorusGeometry(RIM.r, 0.018, 10, 36), matrix: place(0, RIM.y, RIM.z, { rx: PI / 2 }), color: '#f2470f' },
    { geometry: new THREE.BoxGeometry(0.1, 0.03, 0.12), matrix: place(0, RIM.y, 0.06), color: '#f2470f' },
  ]));
  const net = group(g, 0, RIM.y, RIM.z);
  const cone = new THREE.CylinderGeometry(RIM.r * 0.98, RIM.r * 0.68, 0.32, 24, 4, true);
  const sheet = netting(cone, 1.1, 0.32, 0.068, '#ffffff', 0.25);
  sheet.position.y = -0.16;
  net.add(sheet);
  g.userData.net = net;
  return g;
}

/* -------------------------------------------------------------- the play -- */

/** The six things in the order the lesson meets them. */
const THINGS = ['bat', 'football', 'racket', 'stick', 'basketball', 'tennis'];
/** How big each is: `held` in a child's hands, `big` alone, `small` in the first row (a ball by its radius). `tilt` is how it leans when it is shown alone. */
const SIZE = {
  bat: { held: 0.74, big: 2.05, small: 0.56, tilt: 206, foot: 0.86 },
  football: { held: 0.17, big: 0.9, small: 0.17 },
  racket: { held: 0.76, big: 2.05, small: 0.58, tilt: 24, foot: 0.09 },
  stick: { held: 0.84, big: 2.1, small: 0.56, tilt: 208, foot: 0.84 },
  basketball: { held: 0.15, big: 0.9, small: 0.17 },
  tennis: { held: 0.72, big: 1.98, small: 0.58, tilt: 22, foot: 0.11 },
};
/** Where the two stand when a step begins or ends: the girl in red on the left, the boy in blue on the right. */
const HOME = 1.3, OFF = 4.1;
const RIGHT = 0.85;

AFRAME.registerComponent('khelnatak', {
  schema: {
    /** What each step does: "hello thing:bat:red cricket thing:football:red …". */
    acts: { type: 'string', default: '' },
    /** Each step's word and how wide its pieces are for every metre they are tall: "GAMES 3.1|HOCKEY/STICK 4.1/3.2|…". */
    words: { type: 'string', default: '' },
    hindi: { type: 'string', default: '' },
    inks: { type: 'string', default: '' },
    /** The seconds each step's words are said, by language: "en:1.8 2.4|0.8|0.45 1.6 2.5|…;hi:…". */
    cues: { type: 'string', default: '' },
    /** How tall the strip of green is: its top is the entity's place. */
    stand: { type: 'number', default: 0.28 },
    wide: { type: 'number', default: 4.4 },
    deep: { type: 'number', default: 0.72 },
    page: { type: 'color', default: '#a9d8f5' },
    glow: { type: 'color', default: '#d6eefc' },
    /** The words: the foot of the letters, how tall they are, and the middle of the card. */
    word: { type: 'string', default: '2.44 0.32 2.27' },
  },

  init() {
    const d = this.data;
    this.acts = d.acts.split(/\s+/).filter(Boolean).map((one) => { const [act, thing, who] = one.split(':'); return { act, thing, who }; });
    this.cues = Object.fromEntries(d.cues.split(';').filter(Boolean).map((one) => {
      const [lang, steps] = one.split(':');
      return [lang.trim(), steps.split('|').map((s) => s.trim().split(/\s+/).map(Number))];
    }));
    const root = this.root = group();
    this.el.setObject3D('mesh', root);

    this.page = pageDome(46, d.page, d.page);
    this.round = plain(new THREE.CircleGeometry(1.7, 90), d.glow);
    this.round.position.set(0, 1.0, -1.6);
    root.add(this.page, this.round);
    this.makeGreen();

    this.red = child({ girl: true, skin: '#d99e6e', hair: '#2a1710', top: '#e8262d', trim: '#ffffff', bottom: '#22397a', shoe: '#e8262d', size: 1.42, seed: 0.4 });
    this.blue = child({ girl: false, skin: '#cb9062', hair: '#22130c', top: '#1d5fe0', trim: '#ffffff', bottom: '#22397a', shoe: '#ff8a1f', size: 1.42, seed: 1.9 });
    root.add(this.red.g, this.blue.g);

    this.things = {
      bat: batMade(), football: pictureBall(ballPicture(768, footballPaint())), racket: badmintonRacket(),
      stick: stickMade(), basketball: pictureBall(ballPicture(512, basketballPaint)), tennis: tennisRacket(),
    };
    // The second one of each thing both children hold, and the pale racket that says "not this one now".
    this.second = { racket: badmintonRacket(), stick: stickMade(), tennis: tennisRacket() };
    this.ghost = badmintonRacket(true);
    this.cricketBall = group();
    this.cricketBall.add(solid([
      { geometry: ball(1, 24, 16), color: '#d3202a', shade: [0.82, 1.1] },
      ...[-0.09, 0, 0.09].map((y) => ({ geometry: new THREE.TorusGeometry(1.0, 0.026, 5, 36), matrix: place(0, y, 0, { rx: PI / 2 }), color: '#ffffff' })),
    ]));
    this.hockeyBall = group();
    this.hockeyBall.add(solid([{ geometry: ball(1, 24, 16), color: '#ffffff', shade: [0.84, 1.04] }]));
    this.tennisBall = pictureBall(ballPicture(256, tennisPaint()));
    this.shuttle = shuttleMade();
    this.cup = cupMade();
    this.shine = puff('#ffe46b');
    this.shine.material.depthTest = true;
    this.set = {
      cricket: stumpsMade(), football: goalMade(1.3, 1.12, 0.62, 0.035, 0.085), badminton: courtNet(1.25, 1.0, 0.45, 0.058, '#8a2be0'),
      hockey: goalMade(0.95, 0.56, 0.42, 0.028, 0.06), basketball: hoopMade(), tennis: courtNet(1.1, 0.56, 0.06, 0.058, '#e8541a'),
    };
    const at = (o, x, z, yaw = 0) => { o.position.set(x, 0, z); o.rotation.y = yaw; };
    at(this.set.cricket, -1.78, -0.12, 0.35);
    at(this.set.football, 1.36, -0.12, -0.86);
    at(this.set.badminton, 0, -0.08, -0.8);
    at(this.set.hockey, 1.5, -0.05, -0.82);
    at(this.set.basketball, 1.52, -0.3, -0.75);
    at(this.set.tennis, 0, -0.08, -0.8);
    this.loose = [...Object.values(this.things), ...Object.values(this.second), this.ghost, this.cricketBall, this.hockeyBall, this.tennisBall, this.shuttle, this.cup, this.shine];
    root.add(...this.loose, ...Object.values(this.set));

    this.sparks = Array.from({ length: 16 }, (_, i) => { const m = plain(starShape(0.045), ['#ffc400', '#ffffff', '#ff6a8a', '#ffe27a'][i % 4]); root.add(m); return m; });
    this.makeWords();
    this.tick();
  },

  /** The strip of green: a long low field with soft round ends, mown in two greens. */
  makeGreen() {
    const { stand: H, wide: W, deep: D } = this.data;
    const outline = (more = 0) => {
      const s = new THREE.Shape(), a = W + more, b = D + more, r = b * 0.98;
      s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, 0, b, -PI / 2, PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, 0, b, PI / 2, PI * 1.5);
      return s;
    };
    const parts = [
      { geometry: new THREE.ShapeGeometry(outline(), 24), matrix: place(0, 0, 0, { rx: -PI / 2 }), color: '#57b83f' },
      { geometry: new THREE.ExtrudeGeometry(outline(-0.01), { depth: H, bevelEnabled: false, curveSegments: 24 }), matrix: place(0, -0.004, 0, { rx: PI / 2 }), color: '#3f9a2f' },
    ];
    for (let i = -4; i <= 4; i += 2) parts.push({ geometry: new THREE.PlaneGeometry(0.8, D * 2 - 0.02), matrix: place(i * 0.8, 0.003, 0, { rx: -PI / 2 }), color: '#66c64c' });
    this.root.add(solid(parts, { cast: false, take: true }));
  },

  /** The words: solid letters and a Hindi card are lesson parts of their own (letter3d, glyph), hung here so that they come at their moment. */
  makeWords() {
    const d = this.data;
    const inks = d.inks.split(/\s+/), hindi = d.hindi.split('|');
    const [foot, HIGH, middle] = d.word.split(/\s+/).map(Number);
    const CARD = 0.27, GAP = 0.42;
    this.words = d.words.split('|').map((text, k) => {
      const [letters, widths] = text.split(' ');
      const pieces = letters.split('/'), wides = widths.split('/').map(Number);
      const all = wides.reduce((a, b) => a + b, 0) + GAP * (pieces.length - 1);
      const word = document.createElement('a-entity');
      this.el.appendChild(word);
      let left = -all / 2;
      pieces.forEach((char, i) => {
        const el = document.createElement('a-entity');
        el.setAttribute('letter3d', { char, height: HIGH, depth: 0.05, drop: 0, color: inks[k], float: false, shadow: false, spacing: 0.07 });
        el.object3D.position.set((left + wides[i] / 2) * HIGH, 0, 0);
        left += wides[i] + GAP;
        word.appendChild(el);
      });
      const card = document.createElement('a-entity');
      card.setAttribute('glyph', { char: hindi[k], height: CARD, bare: true, ink: '#2b2320' });
      this.el.appendChild(card);
      const marks = [...hindi[k]].filter((c) => !/[\u0901\u0902\u093a-\u094f\u093c]/.test(c)).length;
      const w = CARD * (0.5 * marks + 0.4);
      const plate = (more, color, z) => {
        const a = w / 2 + more, b = CARD * 0.43 + more, r = Math.min(b, CARD * 0.3 + more), s = new THREE.Shape();
        s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, PI / 2);
        s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, PI / 2, PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, PI, PI * 1.5);
        const m = plain(new THREE.ShapeGeometry(s), color);
        m.position.set(0, CARD * 0.65, z);
        card.object3D.add(m);
      };
      plate(0.011, inks[k], -0.014); plate(0, '#ffffff', -0.008);
      return { word, card, text, y: foot, cardY: middle - CARD * 0.65 };
    });
  },
  /** Show step `n`'s word from its moment on; if the step before had the same word it just stays. */
  sayWord(n, t, at) {
    const same = n > 1 && this.words[n - 1].text === this.words[n - 2].text;
    this.words.forEach((w, i) => {
      const own = i === n - 1;
      const k = own ? (same ? 1 : pop(t, at, 0.32)) : 0, c = own ? (same ? 1 : pop(t, at + 0.15, 0.3)) : 0;
      const o = w.word.object3D, p = w.card.object3D;
      o.visible = k > 0.01; p.visible = c > 0.01;
      o.position.set(0, w.y, 0); p.position.set(0, w.cardY, 0);
      o.scale.setScalar(Math.max(0.01, k)); p.scale.setScalar(Math.max(0.01, c));
      // The letters' own soft white patch behind them is a smudge on this blue page.
      if (own) o.traverse((m) => { if (m.isSprite) m.visible = false; });
    });
  },

  /** A burst of little stars from a place, `u` seconds after it began. */
  burst(x, y, z, u, from = 0, n = 8, wide = 0.3) {
    const k = u / 0.55;
    if (k <= 0 || k >= 1) return;
    for (let j = 0; j < n; j += 1) {
      const m = this.sparks[(from + j) % this.sparks.length];
      const a = (j / n) * TAU + 0.4, far = 0.08 + wide * (1 - (1 - k) * (1 - k));
      m.visible = true;
      m.position.set(x + Math.cos(a) * far, y + Math.sin(a) * far, z);
      m.scale.setScalar(1.9 * Math.sin(Math.min(1, k * 1.4 + 0.25) * PI * 0.5) * (1 - smooth((k - 0.5) / 0.5)));
      m.rotation.z = k * 1.5 + j;
    }
  },

  /** A place in the play, as this child's body sees it. */
  inTorso(who, p) {
    who.g.updateWorldMatrix(true, true);
    this.root.localToWorld(p);
    return who.torso.worldToLocal(p);
  },
  /** Where a hand is, in the play. */
  handAt(who, i, out = vec()) {
    who.g.updateWorldMatrix(true, true);
    out.set(0, -FORE, 0.02);
    who.arms[i].fore.localToWorld(out);
    return this.root.worldToLocal(out);
  },
  reach(who, i, x, y, z, k = 1) {
    const p = this.inTorso(who, vec(x, y, z));
    hand(who, i, p.x, p.y, p.z, k);
  },
  /**
   * A long thing in a hand: the hand goes to (x, y, z) from the child's own
   * foot, the thing points `deg` round from straight up (90 is the picture's
   * right), turned `yaw` about its own length and leaning `lean` to the child
   * watching. With `both`, the other hand holds it too, a little lower down.
   */
  hold(who, i, item, size, x, y, z, deg, { yaw = 0, lean = 0, both = false, up = 0 } = {}) {
    const g = who.g.position;
    this.reach(who, i, g.x + x, g.y + y, g.z + z);
    const p = this.handAt(who, i);
    item.visible = true;
    item.position.copy(p);
    item.quaternion.setFromEuler(new THREE.Euler(lean, 0, (-deg * PI) / 180, 'XYZ')).multiply(Q.setFromAxisAngle(vec(0, 1, 0), yaw));
    item.scale.setScalar(size);
    if (both) {
      const d = vec(0, up || 0.12, 0).multiplyScalar(size).applyQuaternion(item.quaternion).add(p);
      this.reach(who, 1 - i, d.x, d.y, d.z);
    }
    return p;
  },
  /** A ball in both hands before the chest. */
  carry(who, item, r, fwd = 0.31, high = 0.66) {
    const yaw = who.g.rotation.y, g = who.g.position;
    const cx = g.x + Math.sin(yaw) * fwd, cz = g.z + Math.cos(yaw) * fwd, y = g.y + who.body.position.y * who.size + high;
    const sx = Math.cos(yaw), sz = -Math.sin(yaw);
    for (const i of [0, 1]) { const s = (i ? 1 : -1) * r * 0.92; this.reach(who, i, cx + sx * s, y, cz + sz * s); }
    item.visible = true;
    item.position.set(cx, y, cz);
    item.scale.setScalar(r);
    return item.position;
  },
  /** Someone running along from one place to another; true while they run. */
  run(who, t, x0, x1, from, to, z, T) {
    const k = clamp((t - from) / (to - from)), way = Math.sign(x1 - x0), going = k > 0 && k < 1;
    // Steady, with a soft stop.
    const e = k < 0.75 ? k * (1 / 0.875) : 1 - ((1 - k) ** 2) / 0.4375;
    rest(who, mix(x0, x1, e), z, T);
    if (going) {
      const on = Math.min(1, (1 - k) * 5);
      who.g.rotation.y = way * 1.2 * on;
      runPose(who, (e * Math.abs(x1 - x0)) / 1.05, on);
      who.head.rotation.y = -way * 0.6 * on;
      look(who, 'open', 'laugh');
    }
    who.g.visible = Math.abs(who.g.position.x) < OFF - 0.05;
    return going;
  },
  face(who, turn, head = -turn * 0.5) { who.g.rotation.y = turn; who.head.rotation.y = head; },

  /** What the step before left standing goes: the set sinks, the players run off with what they hold. */
  clear(act, t, T) {
    const k = 1 - smooth(t / 0.3);
    const o = this.set[act];
    if (o && k > 0.01) { o.visible = true; o.scale.setScalar(Math.max(0.01, k)); }
  },

  /** Things in the hand while standing at ease or running. */
  atEase(who, item, name, i) {
    const s = i ? 1 : -1, b = who.body.position.y * who.size;
    if (name === 'bat' || name === 'stick') this.hold(who, i, item, SIZE[name].held, s * 0.33, 0.62 + b, 0.2, s * 128, { yaw: 0.2 });
    else this.hold(who, i, item, SIZE[name].held, s * 0.34, 0.74 + b, 0.24, s * 22, { yaw: 0.15 });
  },

  tick() {
    if (!this.root || !showing(this.el)) return;
    const n = clamp(stepNumber(), 1, this.acts.length);
    const { act, thing, who } = this.acts[n - 1];
    const t = stepSeconds(), T = lessonSeconds();
    const cue = (this.cues[spoken()] ?? this.cues.en)[n - 1];
    const black = Boolean(this.el.sceneEl.getAttribute('sky-environment')?.blackout);
    this.page.visible = this.round.visible = !black;
    for (const o of this.loose) o.visible = false;
    for (const o of this.sparks) o.visible = false;
    for (const o of Object.values(this.set)) o.visible = false;
    this.red.g.visible = this.blue.g.visible = false;
    this.sayWord(n, t, cue[0]);

    if (this.set[act]) { const o = this.set[act]; o.visible = true; o.scale.setScalar(Math.max(0.01, pop(t, 0.02, 0.4))); }
    if (act === 'thing') this.showThing(n, thing, this[who], t, T);
    else this[act](t, T, cue);
  },

  /* ---------------------------------------------------- step by step -- */

  hello(t, T, [, fit, own]) {
    const { red, blue } = this;
    const row = own - 0.45;
    for (const [w, s] of [[red, -1], [blue, 1]]) {
      const going = this.run(w, t, s * 3.6, s * 0.52, 0, 0.95, 0, T);
      if (!going && t > 0.9) {
        // Wave, two star jumps, then a step out to the side: room for the six things.
        const out = ramp(t, row - 0.1, row + 0.45);
        w.g.position.x = mix(s * 0.52, s * 1.7, out);
        if (out > 0 && out < 1) { walkPose(w, out * 1.1); w.g.rotation.y = s * 0.7 * during(t, row - 0.1, row + 0.45, 0.12); }
        const wave = during(t, 0.85, fit - 0.1, 0.2);
        if (wave > 0) { wavePose(w, s > 0 ? 1 : 0, t, wave); look(w, 'open', 'laugh'); }
        starJumps(w, t, fit, Math.min(0.8, (row - 0.1 - fit) / 2), 2);
        if (out >= 1) {
          this.face(w, -s * 0.35, -s * 0.35);
          this.reach(w, s > 0 ? 0 : 1, w.g.position.x - s * 0.42, 0.82, 0.3, ramp(t, row + 0.4, row + 0.8));
          look(w, 'open', 'laugh'); gaze(w, -s * 0.7, -0.3);
          jumpPose(w, t, own + 2.0 + (s > 0 ? 0.12 : 0), 0.2);
        }
      }
    }
    THINGS.forEach((name, i) => {
      const k = pop(t, row + 0.25 + i * 0.13, 0.4);
      if (k < 0.01) return;
      const wag = 0.05 * Math.sin(T * 2 + i), hop = 0.07 * Math.pow(Math.max(0, Math.sin((t - own - 1.4) * 3 - i * 0.5)), 3) * during(t, own + 1.4, own + 5, 0.2);
      this.stood(name, this.things[name], (i - 2.5) * 0.41, 0.1, SIZE[name].small * Math.min(1.08, k), wag, 0, hop, 0.3);
    });
  },

  /** One thing standing on the green by itself, `size` long. `lie` is how much of its lean it has. */
  stood(name, item, x, z, size, yaw, roll, hop = 0, lie = 1) {
    const s = SIZE[name];
    item.visible = true;
    item.scale.setScalar(size);
    if (!s.tilt) {
      item.position.set(x, size + hop, z);
      item.rotation.set(0.12, yaw, roll);
      return;
    }
    const down = s.tilt > 90;
    const lean = (down ? 180 + (s.tilt - 180) * lie : s.tilt * lie) * (PI / 180);
    // Its lowest end on the ground, its middle over `x`.
    const c = Math.cos(lean), si = Math.sin(lean);
    const y = down ? -c * s.foot * size + 0.05 * size * Math.abs(si) + 0.02 : (s.foot + 0.03) * c * size + 0.02;
    item.position.set(x - si * 0.36 * size, y + hop, z);
    item.quaternion.setFromEuler(new THREE.Euler(0, 0, -lean)).multiply(Q.setFromAxisAngle(vec(0, 1, 0), yaw + (down ? 0 : 0)));
  },

  /** "This is a bat.": the thing alone and big; then a child runs up, is delighted, and takes it. */
  showThing(n, name, who, t, T) {
    const s = who === this.red ? -1 : 1, mine = who === this.red ? 0 : 1;
    const item = this.things[name], size = SIZE[name];
    this.clear(this.acts[n - 2]?.act, t, T);

    // Everyone from the step before runs off.
    const before = this.acts[n - 2]?.act;
    if (t < 0.8) {
      const from = before === 'hello' ? 1.7 : HOME;
      for (const [w, side] of [[this.red, -1], [this.blue, 1]]) this.run(w, t + 0.12, side * from, side * OFF, 0, 0.85, 0, T);
      if (before === 'badminton' || before === 'hockey') {
        const what = before === 'badminton' ? 'racket' : 'stick';
        const swap = what === 'racket';
        for (const [w, i, it] of swap ? [[this.red, 0, this.second[what]], [this.blue, 1, this.things[what]]] : [[this.red, 0, this.things[what]], [this.blue, 1, this.second[what]]]) if (w.g.visible) this.atEase(w, it, what, i);
      }
    }
    // The pale little racket of before, beside the big one: not the same.
    if (name === 'tennis') {
      const go = ramp(t, 1.9, 2.5), k = pop(t, 0.15, 0.4) * (1 - ramp(t, 2.3, 2.6));
      if (k > 0.01) this.stood('racket', this.ghost, -1.12 - go * 1.6, 0.1, 1.28 * k, 0, 0);
    }

    const TAKE = 3.2, IN = 0.55;
    const come = 1.85, there = 2.65;
    if (t > come) {
      const going = this.run(who, t, s * 3.7, s * HOME, come, there, 0.02, T);
      if (!going) {
        this.face(who, -s * 0.75, -s * 0.1);
        look(who, 'open', 'laugh'); gaze(who, -s * 0.8, 0.3);
        const wow = during(t, there, TAKE + 0.1, 0.2);
        for (const i of [0, 1]) this.reach(who, i, who.g.position.x - s * 0.3 + (i ? 0.13 : -0.13), 0.86 + 0.03 * Math.sin(t * 9), 0.32, wow);
      }
    }
    const g = ramp(t, TAKE, TAKE + IN);
    const enter = pop(t, 0.12, 0.42), drop = 0.35 * (1 - ramp(t, 0.12, 0.42));
    const turn = 0.42 * Math.sin((t - 0.6) * 1.35) * ramp(t, 0.6, 1.4);
    const isBall = !size.tilt;
    const joy = t > TAKE + IN + 0.05 ? jumpPose(who, t, TAKE + IN + 0.34, 0.2) : 0;
    if (g > 0) {
      if (joy && isBall) look(who, 'happy', 'laugh');
      if (isBall) this.carry(who, item, size.held);
      else if (name === 'racket' || name === 'tennis') this.hold(who, 1 - mine, item, size.held, -s * 0.42, 0.92 + who.body.position.y * who.size, 0.06, -s * 10);
      else this.hold(who, mine, item, size.held, s * 0.3, 0.98 + who.body.position.y * who.size, 0.24, s * 8);
      if (g >= 1) { if (isBall) item.rotation.set(0.12, 0.3, 0); return; }
    }
    const to = { p: item.position.clone(), q: item.quaternion.clone(), s: item.scale.x };
    if (isBall) this.stood(name, item, 0, -0.1, size.big * enter, turn * 1.3 + 0.25, 0, drop);
    else this.stood(name, item, 0, 0.05, size.big * enter, turn, 0, drop + 0.03 * Math.sin(t * 2));
    if (g > 0) {
      item.quaternion.slerp(to.q, g);
      item.position.lerp(to.p, g);
      item.position.y += 0.25 * Math.sin(g * PI);
      item.scale.setScalar(mix(item.scale.x, to.s, smooth(g * 1.9)));   // small first, so that it never hides her face
      this.burst(0, 0.8, 0.4, t - TAKE, 0, 10, 0.5);
    }
  },

  cricket(t, T, [, batAt, ballAt]) {
    const { red, blue } = this, { bat } = this.things, B = this.cricketBall;
    const FLY = 0.8, HIT = ballAt + FLY, GONE = HIT + 1.35;
    const R0 = 0.075;
    // She stands side-on, bat ready before the stumps.
    const settle = ramp(t, 0.1, Math.min(0.8, batAt - 0.1));
    rest(red, mix(-HOME, -1.22, settle), 0, T);
    this.face(red, 0.35, 0.45);
    gaze(red, 0.7, 0);
    const bend = 0.3 * settle * (1 - ramp(t, HIT + 0.3, HIT + 0.8));
    red.legs.forEach((_, i) => leg(red, i, bend, bend * 1.7, 0.16 * settle));
    ground(red);
    const up = red.body.position.y * red.size;
    const tap = settle * 6 * Math.sin(t * 6) * during(t, batAt, ballAt, 0.2);
    const deg = key(t, [
      [0.1, 352], [Math.max(0.7, batAt - 0.15), 150], [batAt + 0.15, 150], [HIT - 0.55, 160], [HIT - 0.24, 262], [HIT, 122], [HIT + 0.2, 68], [HIT + 0.7, 64], [HIT + 0.95, 180], [HIT + 1.25, 352],
    ]) + tap;
    const hx = key(t, [[0.1, -0.3], [Math.max(0.7, batAt - 0.15), 0.1], [HIT - 0.55, 0.1], [HIT - 0.24, -0.16], [HIT, 0.24], [HIT + 0.2, 0.26], [HIT + 0.7, 0.26], [HIT + 0.95, 0], [HIT + 1.25, -0.3]]);
    const hy = key(t, [[0.1, 0.98], [Math.max(0.7, batAt - 0.15), 0.66], [HIT - 0.55, 0.66], [HIT - 0.24, 0.8], [HIT, 0.66], [HIT + 0.2, 0.72], [HIT + 0.7, 0.72], [HIT + 0.95, 0.68], [HIT + 1.25, 0.98]]);
    const cheer = HIT + 1.5;
    const won = t > HIT + 0.3;
    if (won) { look(red, 'happy', 'laugh'); }
    if (t > cheer - 0.5) { jumpPose(red, t, cheer, 0.24); jumpPose(red, t, cheer + 1.15, 0.24); }
    this.hold(red, 0, bat, SIZE.bat.held, hx, hy + (t > cheer - 0.5 ? red.body.position.y * red.size : up), 0.34, deg, { yaw: 0.5 * during(t, batAt - 0.2, HIT + 0.6, 0.3), both: t > 0.4 && t < HIT + 0.8 });

    // He runs in with the ball, his arm goes over, and it leaves his hand on its word.
    const inBy = ballAt - 0.3;
    const going = this.run(blue, t, 3.6, 1.35, 0, inBy, 0, T);
    if (!going) { this.face(blue, -0.7, 0.3); gaze(blue, -0.7, 0); }
    // Overarm, beside his head and never across his face: up, over and away, down.
    const bowl = during(t, ballAt - 0.55, ballAt + 0.75, 0.15);
    if (bowl > 0) {
      const at = [ballAt - 0.55, ballAt - 0.2, ballAt, ballAt + 0.3];
      this.reach(blue, 0, blue.g.position.x + key(t, at.map((a, i) => [a, [-0.32, -0.42, -0.52, -0.4][i]])), key(t, at.map((a, i) => [a, [0.5, 1.14, 1.02, 0.5][i]])), 0.02, bowl);
      look(blue, 'open', 'laugh');
    }
    if (won) { look(blue, 'happy', 'laugh'); gaze(blue, 0, 1); jumpPose(blue, t, cheer + 0.12, 0.24); if (t > cheer + 0.95) clapPose(blue, t, 0.42, ramp(t, cheer + 0.95, cheer + 1.15) * (1 - ramp(t, 7, 7.4))); }

    B.scale.setScalar(R0);
    B.rotation.set(0.5, 0, -t * 9);
    const hitAt = vec(-0.6, 0.42, 0.36);
    if (t < ballAt) { if (blue.g.visible) { B.visible = true; this.handAt(blue, 0, B.position); B.position.z += 0.05; B.position.y += 0.04; } }
    else if (t < HIT) {
      B.visible = true;
      const k = (t - ballAt) / FLY, from = vec(0.92, 1.02, 0.1), spot = vec(-0.12, R0, 0.34);
      if (k < 0.66) arc(B.position, from, spot, 0.12, k / 0.66); else arc(B.position, spot, hitAt, 0.03, (k - 0.66) / 0.34);
    } else if (t < GONE) {
      B.visible = true;
      const k = (t - HIT) / (GONE - HIT);
      arc(B.position, hitAt, vec(2.2, 2.6, -0.4), 0.3, k);
      B.scale.setScalar(R0 * (1.25 - 1.25 * smooth((k - 0.86) / 0.14)));
    }
    this.burst(hitAt.x, hitAt.y, hitAt.z + 0.12, t - HIT, 0, 9, 0.24);
  },

  football(t, T, [, kick, goalAt]) {
    const { red, blue } = this, { football } = this.things, goal = this.set.football;
    const r = SIZE.football.held, IN = goalAt + 0.12;
    const spot = vec(-0.42, r, 0.16);
    // She puts the ball down, steps back, runs up and kicks.
    const down = ramp(t, 0.02, Math.min(0.5, kick - 1.0));
    const go = kick - 0.75;
    const x = t < go ? -HOME : mix(-HOME, -0.72, clamp((t - go) / 0.72));
    const step = ramp(t, kick + 0.45, kick + 1.0);
    rest(red, mix(x, -1.18, step), 0, T);
    if (step > 0 && step < 1) walkPose(red, -step);
    this.face(red, RIGHT, -0.35); gaze(red, 0.7, -0.2);
    const running = t > go && t < kick - 0.1;
    if (running) { runPose(red, (t - go) * 1.9, Math.min(1, (kick - 0.1 - t) * 6)); this.face(red, 1.1, -0.5); look(red, 'open', 'laugh'); }
    // The kick: back, through, and down again.
    const swingLeg = key(t, [[kick - 0.3, 0], [kick - 0.12, -0.85], [kick + 0.06, 1.25], [kick + 0.3, 1.0], [kick + 0.6, 0]]);
    if (t > kick - 0.3 && t < kick + 0.6) {
      const near = 0;
      leg(red, near, swingLeg, swingLeg < 0 ? 1.1 : 0.12); leg(red, 1 - near, 0.05, 0.15);
      swing(red, 0, -swingLeg * 0.7, 0.4, 0.5); swing(red, 1, swingLeg * 0.7, 0.4, 0.5);
      red.torso.rotation.x = -0.12 * swingLeg;
      ground(red);
      this.face(red, 1.1, -0.5); look(red, 'open', 'laugh');
    }
    const net = vec(0.16, 0.62, -0.5);
    goal.updateMatrix(); net.applyMatrix4(goal.matrix);
    const w = t - IN;
    goal.userData.bulge(w > -0.02 ? 0.26 * Math.exp(-w * 2.2) * Math.cos(w * 7) * smooth((w + 0.02) / 0.1) : 0, 0.16, 0.5);
    // The keeper: on his toes, then a dive the wrong way, smiling, and up again to clap.
    const dive = ramp(t, kick + 0.12, IN + 0.02), upAgain = ramp(t, IN + 0.75, IN + 1.25);
    const kx = 0.98, kz = -0.22;
    const inGoal = Math.min(0.9, kick - 0.7);
    const going = this.run(blue, t, 3.4, kx, 0, inGoal, mix(0.6, kz, ramp(t, inGoal * 0.5, inGoal)), T);   // round the front of the goal
    if (!going) {
      this.face(blue, -0.55, 0.15); gaze(blue, -0.7, -0.2);
      const ready = ramp(t, inGoal, inGoal + 0.2) * (1 - upAgain);
      blue.legs.forEach((_, i) => leg(blue, i, 0.4 * ready, 0.8 * ready, 0.22 * ready));
      ground(blue, 0.03 * Math.abs(Math.sin(t * 8)) * ready * (1 - dive));
      blue.arms.forEach((_, i) => swing(blue, i, mix(0.1, 0.55, ready), mix(0.24, 1.0, ready), 0.5));
      const lie = dive * (1 - upAgain);
      if (lie > 0.001) {
        blue.g.rotation.set(0, mix(-0.55, 0, lie), 1.16 * lie);
        blue.g.position.set(kx + 0.12 * lie, 0.16 * lie + 0.3 * Math.sin(dive * PI) * (1 - upAgain), kz - 0.1 * lie);
        for (const i of [0, 1]) { A.set(i ? 0.25 : -0.45, 1, 0.12); B.set(i ? 0.05 : -0.3, 1, 0.1); aim(blue.arms[i].upper, blue.arms[i].fore, A, B); }
        blue.legs.forEach((_, i) => leg(blue, i, i ? 0.5 : -0.1, i ? 0.9 : 0.25, 0.12));
        look(blue, 'open', 'laugh');
      }
    }
    const cheer = IN + 0.55;
    if (t > IN) {
      look(red, 'happy', 'laugh'); this.face(red, 0.3, 0);
      jumpPose(red, t, cheer, 0.28); jumpPose(red, t, cheer + 1.05, 0.28);
      if (upAgain > 0.98) { look(blue, 'happy', 'laugh'); this.face(blue, -0.3, 0); clapPose(blue, t, 0.42, 1 - ramp(t, 7, 7.4)); }
    }
    football.visible = true;
    football.scale.setScalar(r);
    if (down < 1) {
      this.carry(red, football, r);
      football.position.lerp(spot, down);
      football.rotation.set(0.12, 0.3, 0);
    } else if (t < kick) { football.position.copy(spot); football.rotation.set(0.12, 0.3, 0); }
    else if (t < IN) {
      const k = (t - kick) / (IN - kick);
      arc(football.position, spot, net, 0.26, k);
      football.rotation.set(0.12, 0.3, -k * 8);
    } else {
      // Down the net to the grass.
      const f = clamp(w / 0.5), b = clamp((w - 0.5) / 0.4);
      football.position.set(net.x - 0.05 * f, mix(net.y, r, f * f) + 0.1 * Math.sin(b * PI), net.z + 0.03 * f);
      football.rotation.set(0.12, 0.3, -8 + f * 0.8);
    }
    this.burst(net.x, net.y, net.z + 0.5, w, 0, 9, 0.4);
    if (t > kick) this.burst(spot.x, 0.2, 0.4, t - kick, 9, 5, 0.18);
  },

  /** Two players with a racket each, hitting at the seconds in `hits` (hers, his, hers …). */
  players(t, T, name, show, hits, last) {
    const pair = [[this.red, -1, 1, this.second[name]], [this.blue, 1, 0, this.things[name]]];
    // The one who took the racket the step before has it; the other runs in with hers.
    for (const [who, s, i, item] of pair) {
      const x = s * 1.55;
      const going = who === this.red && this.run(who, t, -3.5, x, 0, Math.min(0.9, show - 0.05), 0, T);
      if (!going) {
        if (who === this.blue) rest(who, mix(HOME, 1.55, ramp(t, 0, 0.4)), 0, T);
        this.face(who, -s * 0.72, s * 0.25); gaze(who, -s * 0.6, 0.2);
      }
      if (!who.g.visible) continue;
      const lifted = during(t, show - 0.12, Math.max(show + 0.45, hits[0] - 0.4), 0.2);
      let deg = -s * 12, hx = -s * 0.42, hy = 0.84, bend = 0.12;
      hy = mix(hy, 1.0 + 0.04 * Math.sin((t - show) * 14), lifted); hx = mix(hx, -s * 0.5, lifted); deg = mix(deg, -s * 16, lifted);
      hits.forEach((h, k) => {
        if ((k % 2 ? 1 : -1) !== s || t < h - 0.45 || t > h + 0.7) return;
        const low = name === 'tennis';
        // Always from below and in front, so that a racket never crosses a face.
        deg = -s * key(t, [[h - 0.5, 12], [h - 0.18, low ? 142 : 134], [h, low ? 82 : 62], [h + 0.2, 4], [h + 0.75, 12]]);
        hy = key(t, [[h - 0.5, 0.84], [h - 0.18, 0.7], [h, low ? 0.72 : 0.9], [h + 0.2, 0.98], [h + 0.75, 0.84]]);
        bend = 0.12 + 0.25 * during(t, h - 0.4, h + 0.1, 0.2);
        look(who, 'open', 'laugh');
      });
      if (!going) {
        who.legs.forEach((_, j) => leg(who, j, bend, bend * 1.9, 0.12));
        ground(who, 0.09 * Math.sin(clamp((t - show) / 0.35) * PI));
      }
      if (t > last) {
        look(who, 'happy', 'laugh'); this.face(who, -s * 0.3, 0);
        jumpPose(who, t, last + 0.38 + (s > 0 ? 0.08 : 0), 0.22);
        hy = mix(hy, 1.06, ramp(t, last, last + 0.3)); deg = mix(deg, -s * 6, ramp(t, last, last + 0.3));
      }
      // Her free hand has the shuttlecock or the ball before the first hit, and catches it at the end.
      if (who === this.red) this.reach(who, 0, x + mix(0.3, -0.36, ramp(t, last - 0.35, last)), mix(0.74, 0.56, ramp(t, last - 0.35, last)) + who.body.position.y * who.size, 0.36, during(t, hits[0] - 0.6, hits[0] + 0.1, 0.2) + ramp(t, last - 0.35, last));
      this.hold(who, i, item, SIZE[name].held, hx, hy + who.body.position.y * who.size, 0.1, deg, { yaw: s * 0.35 * (1 - lifted) });
    }
  },

  badminton(t, T, [, show, cock]) {
    const LEG = 0.95, hits = [0, 1, 2, 3].map((k) => cock + k * LEG), last = cock + 4 * LEG;
    this.players(t, T, 'racket', show, hits, last);
    const o = this.shuttle, L = 0.28;
    const at = (s) => vec(s * 0.67, 1.14, 0.16);
    const k = Math.floor((t - cock) / LEG), u = (t - cock) / LEG - k;
    o.scale.setScalar(L);
    let way = 1;
    if (t < cock - 0.55) return;
    o.visible = true;
    if (t < cock) {                        // tossed up from her free hand
      const free = this.handAt(this.red, 0).add(vec(0, 0.1, 0.05));
      o.scale.setScalar(L * Math.max(0.01, pop(t, cock - 0.55, 0.2)));
      arc(o.position, free, at(-1), 0.12, clamp((t - cock + 0.25) / 0.25));
      A.set(0, 1, 0);
    } else if (k < 4) {
      way = k % 2 ? -1 : 1;
      arc(o.position, at(-way), at(way), 0.56, u);
      A.set(way * 1.34, 4 * 0.56 * (1 - 2 * u), 0);
    } else {                               // the last one floats down into her hand
      const hand1 = this.handAt(this.red, 0);
      const v = ramp(t, last, last + 0.3);
      o.position.lerpVectors(at(-1), hand1.add(vec(0, -0.05, 0.05)), v);
      o.position.y -= 0.3 * Math.sin(v * PI);
      A.set(-(1 - v) * 0.6, -1, 0);
    }
    // Its cork nose goes first.
    o.quaternion.setFromUnitVectors(DOWN, A.normalize());
    o.position.addScaledVector(A, -L * 0.4);
    hits.forEach((h, j) => { if (t > h && t < h + 0.55) { const p = at(j % 2 ? 1 : -1); this.burst(p.x, p.y, 0.3, t - h, (j % 2) * 8, 6, 0.18); } });
  },

  tennis(t, T, [, show, ballAt]) {
    const LEG = 0.95, hits = [0, 1, 2, 3].map((k) => ballAt + k * LEG), last = ballAt + 4 * LEG;
    this.players(t, T, 'tennis', show, hits, last);
    const o = this.tennisBall, r = 0.085;
    const at = (s) => vec(s * 0.72, 0.8, 0.18);
    o.scale.setScalar(r);
    if (t < ballAt - 0.55) return;
    o.visible = true;
    const k = Math.floor((t - ballAt) / LEG), u = (t - ballAt) / LEG - k;
    const pat = 0.62;                      // how much of its way is before the bounce
    if (t < ballAt) {
      o.scale.setScalar(r * Math.max(0.01, pop(t, ballAt - 0.55, 0.2)));
      arc(o.position, this.handAt(this.red, 0).add(vec(0, 0.1, 0.05)), at(-1), 0.16, clamp((t - ballAt + 0.25) / 0.25));
    }
    else {
      const way = k % 2 ? -1 : 1;
      const spot = vec(way * 0.58, r, 0.3);
      if (k < 4) { if (u < pat) arc(o.position, at(-way), spot, 0.42, u / pat); else arc(o.position, spot, at(way), 0.14, (u - pat) / (1 - pat)); }
      else { const hand1 = this.handAt(this.red, 0); o.position.lerpVectors(at(-1), hand1.add(vec(-0.03, 0.06, 0.08)), ramp(t, last, last + 0.25)); o.position.y -= 0.12 * Math.sin(ramp(t, last, last + 0.25) * PI); }
    }
    o.rotation.set(0.3, 0, -t * 6);
    hits.forEach((h, j) => { if (t > h && t < h + 0.55) { const p = at(j % 2 ? 1 : -1); this.burst(p.x, p.y, 0.32, t - h, (j % 2) * 8, 6, 0.18); } });
  },

  hockey(t, T, [, stickAt, ballAt, nation, shineAt]) {
    const { red, blue } = this, { stick } = this.things, stick2 = this.second.stick, b = this.hockeyBall, goal = this.set.hockey;
    const HELD = SIZE.stick.held, r = 0.075;
    const go = ballAt - 0.2, shot = nation - 0.25, IN = shot + 0.38;
    const x0 = -HOME, x1 = -0.02;
    const back0 = IN - 0.04, back1 = Math.max(back0 + 0.55, shineAt - 0.15);
    const together = ramp(t, back0, back1), glory = Math.max(shineAt, back1 + 0.25);
    const goalIn = vec(0, 0.12, -0.25);
    goal.updateMatrix(); goalIn.applyMatrix4(goal.matrix);
    // He is by the far side of the green with his own stick, watching her come.
    const bx = 1.0;
    let going = this.run(blue, t, 3.4, bx, 0, 0.95, -0.48, T);
    if (!going) {
      blue.g.position.set(mix(bx, 0.66, together), 0, mix(-0.48, 0.02, together));
      this.face(blue, mix(-0.5, -0.12, together), 0); gaze(blue, -0.6 * (1 - together), 0);
      if (together > 0 && together < 1) walkPose(blue, together * 1.0);
      look(blue, 'open', 'laugh');
    }
    if (blue.g.visible && together < 0.35) this.hold(blue, 1, stick2, HELD, 0.3, 0.98 + blue.body.position.y * blue.size, 0.22, 6);

    const u = clamp((t - go) / (shot - go));
    const wag = Math.sin(u * PI * 6);
    if (t < back0) {
      rest(red, mix(x0, x1, u), 0, T);
      this.face(red, RIGHT, -0.45); gaze(red, 0.7, -0.3);
      const bent = ramp(t, stickAt + 0.3, go + 0.1);
      if (u > 0 && u < 1) runPose(red, u * 2.4, 0.72);
      red.torso.rotation.x = 0.26 * bent;
      red.head.rotation.x = -0.2 * bent;
      look(red, 'open', 'laugh');
      const show = during(t, stickAt - 0.15, stickAt + 0.45, 0.18);
      const hit = key(t, [[shot - 0.3, 0], [shot - 0.12, 26], [shot + 0.05, -22], [shot + 0.35, 0]]);
      const deg = mix(mix(-6, 0, show), 146 + 9 * wag * (u > 0 && u < 1 ? 1 : 0) + hit, ramp(t, Math.max(0.05, Math.min(stickAt + 0.25, go - 0.3)), go + 0.05));
      const low = ramp(t, Math.max(0.05, Math.min(stickAt + 0.25, go - 0.3)), go + 0.05);
      this.hold(red, 0, stick, HELD, mix(-0.28, 0.2, low), mix(mix(0.98, 1.08, show), 0.74, low) + red.body.position.y * red.size, mix(0.24, 0.36, low), deg, { both: low > 0.5, yaw: PI * smooth((low - 0.2) / 0.6) });
      if (show > 0.3) this.burst(red.g.position.x - 0.28, 1.6, 0.4, t - stickAt, 0, 7, 0.36);
    } else {
      this.run(red, t, x1, -0.66, back0, back1, 0.02, T);
      if (t < back1) this.atEase(red, stick, 'stick', 0);
    }
    // "Hockey is our national game": side by side, sticks high, and the cup comes up between them.
    if (together >= 0.35) {
      const high = ramp(t, back1 - 0.3, back1 + 0.25);
      if (together >= 1) for (const [w, s] of [[red, -1], [blue, 1]]) { this.face(w, -s * 0.16, 0); look(w, 'happy', 'laugh'); jumpPose(w, t, glory + 1.2, 0.2); }
      if (t >= back1) this.hold(red, 0, stick, HELD, -0.3, mix(0.95, 1.12, high) + red.body.position.y * red.size, 0.22, -7, { yaw: PI });
      this.hold(blue, 1, stick2, HELD, 0.3, mix(0.95, 1.12, high) + blue.body.position.y * blue.size, 0.22, 7);
      const rise = pop(t, back1 - 0.22, 0.5);
      if (rise > 0.01) {
        const c = this.cup;
        c.visible = true;
        c.scale.setScalar(1.02 * rise);
        c.position.set(0, 0.03 * Math.sin(T * 2.2) * (rise >= 1 ? 1 : 0) + 0.04, 0.12);
        c.rotation.y = 0.35 * Math.sin((t - back1) * 1.4);
        const glow = ramp(t, glory, glory + 0.4);
        this.shine.visible = glow > 0.01;
        this.shine.position.set(0, 0.62, -0.25);
        this.shine.scale.setScalar(1.5 * glow * (1 + 0.05 * Math.sin(T * 4)));
        this.shine.material.opacity = 0.95 * glow;
        for (const [m, k] of [[0, 0], [1, 0.9], [2, 1.8]]) this.burst(m === 1 ? -0.22 : m ? 0.22 : 0, 0.82 + (m % 2) * 0.1, 0.42, t - glory - k, m * 5, 5, 0.3);
      }
    }
    // The ball: before the stick all the way, then along the grass into the goal.
    b.scale.setScalar(r * pop(t, ballAt - 0.3, 0.3));
    b.rotation.set(0.3, 0, -t * 8);
    if (t > ballAt - 0.3 && t < back1) {
      b.visible = true;
      const lead = vec(mix(x0, x1, u) + 0.66 + 0.05 * Math.abs(wag), r, 0.34 + 0.09 * wag);
      if (t < shot) b.position.copy(lead); else { b.position.lerpVectors(vec(x1 + 0.66, r, 0.34), goalIn.setY(r), 1 - (1 - clamp((t - shot) / 0.42)) ** 1.6); }
      if (t > back1 - 0.25) b.scale.multiplyScalar(Math.max(0.01, (back1 - t) / 0.25));
    }
    const w = t - IN;
    goal.userData.bulge(w > 0 ? 0.12 * Math.exp(-w * 2.5) * Math.cos(w * 8) : 0, 0, 0.25);
    this.burst(goalIn.x, 0.3, goalIn.z + 0.5, w, 8, 7, 0.28);
    // The goal has done its work: it goes, and only the two and the cup are left.
    goal.scale.setScalar(Math.max(0.01, Math.min(pop(t, 0.02, 0.4), 1 - ramp(t, back1 - 0.3, back1))));
    goal.visible = t < back1;
  },

  basketball(t, T, [, throwAt, hoopAt]) {
    const { red, blue } = this, { basketball: b } = this.things, hoop = this.set.basketball;
    const r = SIZE.basketball.held;
    const GO = throwAt, IN = hoopAt + 0.12, JUMP = GO - 0.2;
    rest(red, -HOME, 0, T);
    this.face(red, 0.8, -0.35); gaze(red, 0.7, 0.4);
    look(red, 'open', 'laugh');
    hoop.updateMatrix();
    const rim = vec(0, RIM.y, RIM.z).applyMatrix4(hoop.matrix);

    this.run(blue, t, -3.8, 0.3, 0, 1.05, -0.42, T);
    if (t > 1.05) { this.face(blue, t < GO ? -0.6 : 0.35, 0); gaze(blue, t < GO + 0.4 ? -0.6 : 0.6, 0.7); look(blue, 'open', t < IN ? 'smile' : 'laugh'); }

    // Two bounces, up, and away.
    const b0 = 0.12, b1 = JUMP - 0.32, each = (b1 - b0) / 2;
    const side = vec(red.g.position.x + 0.42, 0, 0.3);
    const u = (t - b0) / each;
    b.scale.setScalar(r);
    b.visible = true;
    const air = jumpPose(red, t, JUMP, 0.3);
    const lift = red.body.position.y * red.size;
    if (air) look(red, 'open', 'laugh');
    if (t < b0) { this.carry(red, b, r); }
    else if (t < b1) {
      const p = u % 1, y = mix(0.66, r, 1 - Math.abs(1 - 2 * p) ** 1.4);
      b.position.set(side.x, y, side.z);
      const k = Math.min(1, (t - b0) / 0.1);
      this.reach(red, 0, side.x - 0.03, Math.max(0.68, Math.min(0.8, y + r + 0.02)), side.z, k);
      const dip = 0.2 * Math.sin(p * PI);
      red.legs.forEach((_, i) => leg(red, i, dip, dip * 1.8, 0.1)); ground(red);
    } else {
      // Both hands take it up beside her head, she jumps, and it goes at the top.
      const g = ramp(t, b1, JUMP + 0.05), hands = 1 - ramp(t, GO + 0.35, GO + 0.7);
      const hx = red.g.position.x + mix(0.4, 0.42, g), hy = mix(0.66, 0.98, g) + lift;
      for (const i of [0, 1]) this.reach(red, i, hx - 0.03, hy - r * 0.5, i ? 0.02 : 0.32, hands);
      if (t < GO) b.position.set(hx + 0.05, hy + 0.08, 0.22);
      else if (t < IN) {
        const from = vec(red.g.position.x + 0.47, 1.33, 0.22), k = (t - GO) / (IN - GO), to = rim.clone().setY(RIM.y + 0.1);
        arc(b.position, from, to, 0.37, k);
      } else {
        const d = t - IN, fall = RIM.y + 0.1 - 1.1 * d - 3.2 * d * d;
        const land = 0.56;
        const h = d - land;
        b.position.set(rim.x + (h > 0 ? 0.1 * h : 0), h < 0 ? Math.max(r, fall) : r + Math.max(0, h < 0.5 ? 0.3 * Math.sin((h / 0.5) * PI) : h < 0.85 ? 0.12 * Math.sin(((h - 0.5) / 0.35) * PI) : 0), rim.z + 0.06 * Math.max(0, Math.min(1, h)));
      }
    }
    b.rotation.set(0.12, 0.4, -t * 3 * (t > b1 && t < GO ? 0 : 1));
    // The net gives, swings and hangs still again.
    const w = t - IN - 0.06, net = hoop.userData.net;
    const s = w > 0 ? Math.exp(-w * 2.1) : 0;
    net.rotation.set(0.32 * s * Math.sin(w * 9), 0, 0.38 * s * Math.sin(w * 9 + 0.4));
    net.scale.set(1 + 0.12 * s * Math.cos(w * 12), 1 + 0.35 * s * Math.cos(w * 9), 1 + 0.12 * s * Math.cos(w * 12));
    this.burst(rim.x, rim.y - 0.1, rim.z + 0.3, t - IN, 0, 10, 0.42);
    if (t > IN + 0.1) {
      const c = IN + 0.7;
      look(red, 'happy', 'laugh'); look(blue, 'happy', 'laugh');
      this.face(red, 0.3, 0); this.face(blue, -0.05, 0);
      jumpPose(red, t, c, 0.26); jumpPose(red, t, c + 1.1, 0.26);
      if (t < c + 0.9) jumpPose(blue, t, c + 0.12, 0.22); else clapPose(blue, t, 0.42, 1 - ramp(t, 7, 7.4));
    }
  },

  remove() {
    this.el.removeObject3D('mesh');
    this.words?.forEach((w) => { w.word.remove(); w.card.remove(); });
  },
});
