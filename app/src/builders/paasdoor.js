/**
 * "This and That" as a little play at the sea (tools/build/thisthat.js):
 * पास (near) and दूर (far), on one plain page of sky and one flat calm sea.
 *
 *   paasdoor   the sky, the sea out to a straight horizon, a low sandbank
 *              close to the child with one girl on it, and for each step the
 *              near thing she touches or the far thing she points at
 *
 * The acts, in step order (their places and times are in paasdoor-plan.js):
 *
 *   hello        she waves; lays a hand on a beach ball beside her (near),
 *                then points at a kite far away in the sky (far)
 *   thisboat     a toy sailing boat drawn up on the sand; she pats its bow
 *   thatboat     the same boat far out on the sea; she shades her eyes and
 *                points
 *   thiscrab     a red crab scuttles sideways to her feet and snaps its claws;
 *                she bends and touches a claw
 *   thatlight    a red and white lighthouse far away on its rock, its lamp
 *                turning
 *   theseshells  five bright shells pop up in a row at her feet; she holds up
 *                a sixth
 *   thoseships   four ships far off in a line on the horizon, puffing
 *   bye          near her the crab and the shells; far off the lighthouse,
 *                the boat and the ships; she waves
 *
 * A far thing is really far (36 to 60 metres) and made big enough to be
 * clear; the girl is the measure. Nothing points but her arm.
 *
 * The words (THIS, THAT, THESE, THOSE) are the lesson's own objects, not
 * drawn here; but it is the play that brings each one out and makes it hop
 * as its word is spoken (SIGNS and WHEN in paasdoor-plan.js), because the
 * four voices say a line at four speeds. Everything moves on the step's own
 * clock (lesson-seconds.js): every headset shows the same moment, and Pause
 * holds it.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';
import { BANK, FAR, NEAR, SIGNS, STAND, VOICES, WHEN, long, xAt, yAt } from './paasdoor-plan.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, eased in and out over `soft` seconds. */
const during = (t, from, to, soft = 0.4) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** Something that pops: 0, a little over 1, then 1. */
const pop = (t, at, time = 0.4) => { const u = clamp01((t - at) / time); return u <= 0 ? 0 : smooth(u) * (1 + 0.28 * Math.sin(Math.PI * u)); };
/** One hop: 0, up to 1, back to 0, in `time` seconds from `at`. */
const hop = (t, at, time = 0.45) => { const u = (t - at) / time; return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u); };
/**
 * The voice that is speaking: the folder its clip is played from. (A teacher's
 * tablet has the language in its address; a headset is told it only with each
 * clip, so the clip is what is read.) The four voices say a line at four
 * speeds, and the play keeps time with the one that is heard.
 */
function voice(el) {
  const clip = el?.components?.sound?.data?.src ?? '';
  const lang = /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
  return VOICES.includes(lang) ? lang : 'en';
}
const rad = (degrees) => (degrees * Math.PI) / 180;
const rnd = (i, salt = 0) => { const n = Math.sin(i * 127.1 + salt * 311.7 + 0.37) * 43758.5453; return n - Math.floor(n); };

const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0), ACROSS = new THREE.Vector3(1, 0, 0);
const EYE = new THREE.Vector3(0, 1.25, 0);
const V = new THREE.Vector3(), W = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Vector3(), H = new THREE.Vector3();
const QA = new THREE.Quaternion(), QB = new THREE.Quaternion();

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/** One mesh of plain colours, lit by the sun. */
function solid(parts, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** One mesh whose whole colour can be changed. */
function dyed(parts, material) {
  const mesh = new THREE.Mesh(mergeParts(parts.map((p) => ({ color: '#ffffff', shade: [0.8, 1.04], ...p }))), material);
  mesh.userData.castShadow = true;
  mesh.userData.receiveShadow = false;
  return mesh;
}
const dye = (color) => new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });

/** One mesh of plain colours that the sun does not change: the sea, foam, cloud, a lamp. */
function flat(parts, { opacity = 1 } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), new THREE.MeshBasicMaterial({
    vertexColors: true, fog: false, toneMapped: false, side: THREE.DoubleSide, transparent: opacity < 1, opacity, depthWrite: opacity >= 1,
  }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** A flat three-cornered piece standing in the picture's plane: a sail, a flag, half a kite. */
function tri(a, b, c) {
  const s = new THREE.Shape();
  s.moveTo(a[0], a[1]); s.lineTo(b[0], b[1]); s.lineTo(c[0], c[1]); s.closePath();
  return new THREE.ShapeGeometry(s);
}

let dotMap = null;
/** A soft round dot, bright in the middle and gone at the rim. */
function softDot() {
  if (dotMap) return dotMap;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(255,255,255,0.62)');
  g.addColorStop(0.65, 'rgba(255,255,255,0.18)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  dotMap = new THREE.CanvasTexture(canvas);
  dotMap.colorSpace = THREE.SRGBColorSpace;
  return dotMap;
}
/** A round of soft light. */
function glow(color) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  s.userData.castShadow = false;
  return s;
}

/* ------------------------------------------------------ sky and sea -- */

/** The page: one sky all round the child, palest at the horizon. */
function skyPage(radius, top, low) {
  const geometry = new THREE.SphereGeometry(radius, 48, 32);
  const position = geometry.getAttribute('position');
  const colour = new Float32Array(position.count * 3);
  const a = new THREE.Color(low), b = new THREE.Color(top), c = new THREE.Color();
  for (let i = 0; i < position.count; i += 1) {
    const up = Math.asin(Math.max(-1, Math.min(1, position.getY(i) / radius))) * 57.3;
    c.copy(a).lerp(b, smooth((up - 1) / 46));
    colour.set([c.r, c.g, c.b], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
  mesh.renderOrder = -9;
  mesh.frustumCulled = false;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** The sea: flat and calm, bright blue near the child and paler towards a soft straight horizon. */
function sea(near, far) {
  const radii = [0, 1.5, 2.5, 3.5, 5, 7, 10, 14, 20, 30, 45, 70, 110, 170, 290];
  const N = 72;
  const position = [], colour = [], index = [];
  const a = new THREE.Color(near), b = new THREE.Color(far), c = new THREE.Color();
  radii.forEach((r) => {
    c.copy(a).lerp(b, smooth(Math.log(Math.max(r, 2.5) / 2.5) / Math.log(60)));
    for (let i = 0; i < N; i += 1) {
      const turn = (i / N) * Math.PI * 2;
      position.push(Math.cos(turn) * r, 0, Math.sin(turn) * r);
      colour.push(c.r, c.g, c.b);
    }
  });
  for (let j = 0; j < radii.length - 1; j += 1) {
    for (let i = 0; i < N; i += 1) {
      const p = j * N + i, q = j * N + ((i + 1) % N), r = (j + 1) * N + i, s = (j + 1) * N + ((i + 1) % N);
      index.push(p, q, r, q, s, r);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, side: THREE.DoubleSide }));
  mesh.renderOrder = -8;
  mesh.frustumCulled = false;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** Little white lines of light on the water, as one mesh: `count` of them between 4 and 17 metres out. */
function ripples(count, salt) {
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const d = 4.2 + rnd(i, salt) * 13, turn = rad(-58 + rnd(i, salt + 1) * 116);
    const x = Math.sin(turn) * d, z = -Math.cos(turn) * d;
    // Not on the sandbank, and not just behind it where the girl's feet are.
    if (Math.abs(x) < BANK.wide + 0.5 && z > BANK.z - BANK.deep - 1.1) continue;
    parts.push({ geometry: new THREE.CircleGeometry(1, 14), matrix: place(x, 0.012, z, { rx: -Math.PI / 2, sx: 0.085 * d, sy: 0.0045 * d * d }), color: '#ffffff' });
  }
  return flat(parts, { opacity: 0.6 });
}

/** A soft cloud, far off and high: a few flattened balls. */
function cloud() {
  return flat([
    [0, 0, 1, 0.34], [-0.62, -0.05, 0.62, 0.26], [0.66, -0.04, 0.7, 0.28], [-0.2, 0.14, 0.6, 0.3], [0.3, 0.12, 0.52, 0.27],
  ].map(([x, y, w, h]) => ({ geometry: new THREE.SphereGeometry(1, 20, 12), matrix: place(x, y, 0, { sx: w, sy: h, sz: 0.2 }), color: '#ffffff', shade: [0.955, 1] })), { opacity: 0.92 });
}

/* ---------------------------------------------------------- the girl -- */

const INK = '#3a2414';

/** A face's pieces, each its own mesh so it can be shown or hidden. `r` is the head's half-width. */
function face(r) {
  const f = {};
  const wide = r * 0.37, y = -r * 0.06, z = r * 0.88;
  const arc = (s, turn, lift = 0) => ({
    geometry: new THREE.TorusGeometry(r * 0.125, r * 0.032, 6, 14, Math.PI),
    matrix: place(s * wide, y + lift, z + r * 0.035, { rz: turn }),
    color: INK,
  });
  f.open = new THREE.Group();
  f.open.add(solid([-1, 1].map((s) => (
    { geometry: new THREE.SphereGeometry(r * 0.2, 16, 12), matrix: place(s * wide, y, z - r * 0.09, { sz: 0.55 }), color: '#ffffff' }
  )), false));
  f.open.userData.middles = solid([-1, 1].flatMap((s) => [
    { geometry: new THREE.SphereGeometry(r * 0.125, 14, 10), matrix: place(s * wide * 0.96, y - r * 0.015, z + r * 0.015, { sz: 0.55 }), color: '#22140e' },
    { geometry: new THREE.SphereGeometry(r * 0.042, 8, 6), matrix: place(s * wide * 0.96 + r * 0.045, y + r * 0.04, z + r * 0.075), color: '#ffffff' },
  ]), false);
  f.open.add(f.open.userData.middles);
  f.open.userData.reach = r * 0.065;
  // Laughing eyes: two arcs, like little hills. A blink: two short lines.
  f.happy = solid([-1, 1].map((s) => arc(s, 0, -r * 0.05)), false);
  f.shut = solid([-1, 1].map((s) => ({ geometry: new THREE.BoxGeometry(r * 0.26, r * 0.045, r * 0.03), matrix: place(s * wide, y - r * 0.02, z + r * 0.035), color: INK })), false);
  f.smile = solid([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.034, 6, 20, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.02, { rz: Math.PI }), color: '#8a2a1c' }], false);
  f.laugh = solid([
    { geometry: new THREE.CircleGeometry(r * 0.25, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.02), color: '#6a1814' },
    { geometry: new THREE.CircleGeometry(r * 0.13, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.45, z + r * 0.03, { sy: 0.55 }), color: '#f27a84' },
  ], false);
  f.oh = solid([{ geometry: new THREE.CircleGeometry(r * 0.11, 18), matrix: place(0, y - r * 0.42, z + r * 0.02, { sy: 1.15 }), color: '#6a1814' }], false);
  f.cheeks = solid([-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 0.12, 12, 8), matrix: place(s * wide * 1.72, y - r * 0.27, z - r * 0.17, { sz: 0.4 }), color: '#f2907e' })), false);
  return f;
}

/** Show one face: which eyes, which mouth. */
function look(who, eyes, mouth) {
  const f = who.face;
  for (const e of ['open', 'happy', 'shut']) f[e].visible = e === eyes;
  for (const m of ['smile', 'laugh', 'oh']) f[m].visible = m === mouth;
}
/** Where open eyes look: -1 is her own right, 1 her own left; `up` likewise. */
function gaze(who, side = 0, up = 0) {
  const e = who.face.open;
  e.userData.middles.position.set(side * e.userData.reach, up * e.userData.reach * 0.8, 0);
}

/**
 * A girl, made like a soft toy (the children of the festivals lesson are made
 * the same way): a big round head with a kind face, two bunches of hair with
 * ribbons, a frock, two arms that turn at the shoulder. About 1 m tall before
 * `size`. Her group's place is the ground under her feet; she faces the child.
 */
function girl({ skin, hair, size, seed, frock, trim }) {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const cloth = dye(frock), edgeDye = dye(trim);

  // Legs and shoes.
  body.add(solid([-1, 1].flatMap((s) => [
    { geometry: new THREE.CapsuleGeometry(0.043, 0.13, 4, 10), matrix: place(s * 0.062, 0.145, 0), color: skin, shade: [0.86, 1.02] },
    { geometry: new THREE.SphereGeometry(0.062, 14, 10), matrix: place(s * 0.064, 0.04, 0.028, { sy: 0.62, sz: 1.45 }), color: '#2f6fd0' },
  ])));

  // The frock.
  body.add(dyed([
    { geometry: new THREE.CylinderGeometry(0.092, 0.228, 0.31, 28), matrix: place(0, 0.365, 0) },
    { geometry: new THREE.CylinderGeometry(0.102, 0.092, 0.09, 22), matrix: place(0, 0.553, 0) },
    { geometry: new THREE.SphereGeometry(0.104, 18, 10), matrix: place(0, 0.588, 0, { sy: 0.42 }) },
  ], cloth));
  body.add(dyed([
    { geometry: new THREE.CylinderGeometry(0.222, 0.232, 0.045, 28, 1, true), matrix: place(0, 0.232, 0) },
    { geometry: new THREE.CylinderGeometry(0.097, 0.097, 0.03, 22, 1, true), matrix: place(0, 0.515, 0) },
  ].map((p) => ({ shade: [0.95, 1.04], ...p })), edgeDye));

  // The head: it turns and tips on the neck.
  const head = new THREE.Group();
  head.position.set(0, 0.6, 0);
  body.add(head);
  const R = 0.2, hy = 0.185;
  const skull = new THREE.Group();
  skull.position.y = hy;
  head.add(skull);
  skull.add(solid([
    { geometry: new THREE.SphereGeometry(R, 36, 26), matrix: place(0, 0, 0, { sy: 0.96, sz: 0.95 }), color: skin, shade: [0.86, 1.06] },
    ...[-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(0.042, 12, 8), matrix: place(s * 0.196, -0.015, 0, { sx: 0.6 }), color: skin })),
    { geometry: new THREE.CylinderGeometry(0.05, 0.055, 0.07, 12), matrix: place(0, -hy + 0.01, 0), color: skin, shade: [0.8, 0.9] },
  ]));
  const locks = [
    // The hair: a cap over the top and the back of the head, tipped back so the forehead shows.
    { geometry: new THREE.SphereGeometry(R * 1.035, 30, 14, 0, Math.PI * 2, 0, Math.PI * 0.53), matrix: place(0, 0, -0.004, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: hair, shade: [0.9, 1.55] },
  ];
  // A parting, two bunches high at the sides, a ribbon on each.
  for (const s of [-1, 1]) {
    locks.push({ geometry: new THREE.SphereGeometry(0.075, 14, 10), matrix: place(s * 0.085, 0.115, 0.118, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }), color: hair, shade: [0.95, 1.5] });
    locks.push({ geometry: new THREE.SphereGeometry(0.082, 16, 12), matrix: place(s * 0.232, 0.085, -0.03, { sy: 1.25, rz: s * 0.42 }), color: hair, shade: [0.85, 1.5] });
    locks.push({ geometry: new THREE.SphereGeometry(0.036, 10, 8), matrix: place(s * 0.178, 0.132, -0.02, { sx: 0.7 }), color: '#ffd23c' });
    locks.push({ geometry: new THREE.ConeGeometry(0.03, 0.07, 8), matrix: place(s * 0.17, 0.178, -0.02, { rz: s * 0.5 }), color: '#ffd23c' });
    locks.push({ geometry: new THREE.ConeGeometry(0.03, 0.07, 8), matrix: place(s * 0.21, 0.165, -0.02, { rz: -s * 0.9 }), color: '#ffd23c' });
  }
  skull.add(solid(locks));
  const f = face(R);
  Object.values(f).forEach((m) => skull.add(m));

  // Arms: a sleeve, a forearm and a hand, turning at the shoulder.
  const hands = [];
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.118, 0.558, 0);
    shoulder.add(dyed([{ geometry: new THREE.CapsuleGeometry(0.044, 0.07, 4, 10), matrix: place(0, -0.05, 0) }], cloth));
    shoulder.add(solid([
      { geometry: new THREE.CapsuleGeometry(0.034, 0.15, 4, 10), matrix: place(0, -0.175, 0), color: skin, shade: [0.9, 1.02] },
      { geometry: new THREE.SphereGeometry(0.047, 12, 10), matrix: place(0, -0.285, 0), color: skin },
    ]));
    const hand = new THREE.Object3D();
    hand.position.set(0, -0.3, 0);
    shoulder.add(hand);
    hands.push(hand);
    body.add(shoulder);
    return shoulder;
  });

  const who = { group: g, body, head, face: f, arms, hands, size, seed };
  look(who, 'open', 'smile');
  return who;
}

/** The girl at rest: standing, arms down. Each act then moves what it needs. */
function rest(who) {
  who.group.rotation.set(0, 0, 0);
  who.group.scale.setScalar(who.size);
  who.body.position.set(0, 0, 0);
  who.body.rotation.set(0, 0, 0);
  who.head.rotation.set(0, 0, 0);
  who.arms.forEach((a, i) => { a.rotation.set(0, 0, (i ? 1 : -1) * 0.22); a.scale.set(1, 1, 1); });
  gaze(who, 0, 0);
}
/** An arm lifted out to the side by `out` (0 down, 1.57 level, 3 up), the hand brought `forward`. */
function armPose(who, i, out, forward = 0) {
  V.set((i ? 1 : -1) * Math.sin(out), -Math.cos(out), forward).normalize();
  who.arms[i].quaternion.setFromUnitVectors(DOWN, V);
}
/** Turn a direction of the play into one of her own body. */
function own(who, v) {
  v.applyAxisAngle(UP, -who.group.rotation.y);
  if (who.body.rotation.x) v.applyAxisAngle(ACROSS, -who.body.rotation.x);
  return v;
}
/** Point an arm at a place of the play (the hand goes there if it is within reach). */
function armTo(who, i, x, y, z) {
  const arm = who.arms[i];
  V.set(x, y, z).sub(who.group.position).applyAxisAngle(UP, -who.group.rotation.y).divideScalar(who.size).sub(who.body.position);
  if (who.body.rotation.x) V.applyAxisAngle(ACROSS, -who.body.rotation.x);
  V.sub(arm.position).normalize();
  arm.quaternion.setFromUnitVectors(DOWN, V);
}
/**
 * Point an arm at a thing far away. Straight at it, the arm would point into
 * the picture and be seen end-on; so it is swung out to the side (`out`) in
 * the plane of the child's eye, her shoulder and the thing: from where the
 * child stands the arm still lies along the line to the thing.
 */
function armFar(who, i, target, out = 1.1) {
  who.group.updateMatrixWorld(true);
  who.arms[i].getWorldPosition(P);
  Q.copy(target).sub(P).normalize();
  W.copy(P).sub(EYE).normalize();
  H.copy(Q).addScaledVector(W, -Q.dot(W)).normalize();
  Q.addScaledVector(H, out).normalize();
  who.arms[i].quaternion.setFromUnitVectors(DOWN, own(who, Q));
}
/**
 * A hand up beside the brow, to look far away (worked out in her body's own
 * space, so it goes with her head as it turns). Her arms are short and her
 * head is big: the arm is made as much longer as the reach needs.
 */
function shade(who, i, k) {
  if (k <= 0.001) return;
  const arm = who.arms[i];
  P.set((i ? 1 : -1) * 0.15, 0.06, 0.16).applyAxisAngle(UP, who.head.rotation.y);
  P.y += 0.785;
  P.sub(arm.position);
  const reach = P.length();
  QA.copy(arm.quaternion);
  QB.setFromUnitVectors(DOWN, P.normalize());
  arm.quaternion.copy(QA).slerp(QB, clamp01(k));
  arm.scale.set(1, 1 + (reach / 0.285 - 1) * clamp01(k), 1);
}
/** Do `set` to an arm only `k` of the way from where it is. */
function partly(arm, k, set) {
  QA.copy(arm.quaternion);
  set();
  if (k < 1) { QB.copy(arm.quaternion); arm.quaternion.copy(QA).slerp(QB, clamp01(k)); }
}

/* ----------------------------------------------------------- the things -- */

/**
 * A toy sailing boat: a round red hull with a white band, a mast, a cream
 * mainsail, an orange jib and a red pennant. 1.5 long, 1.9 tall; its bow is
 * to the picture's left. Its group's place is under the middle of its keel.
 */
function boat() {
  const g = new THREE.Group(), tilt = new THREE.Group();
  g.add(tilt);
  tilt.add(solid([
    { geometry: new THREE.SphereGeometry(1, 30, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), matrix: place(0, 0.42, 0, { sx: 0.75, sy: 0.42, sz: 0.3 }), color: '#ea3b2e', shade: [0.78, 1.06] },
    { geometry: new THREE.CylinderGeometry(1.012, 1.004, 0.075, 30, 1, true), matrix: place(0, 0.385, 0, { sx: 0.75, sz: 0.3 }), color: '#ffffff' },
    { geometry: new THREE.CylinderGeometry(1, 1, 0.02, 30), matrix: place(0, 0.42, 0, { sx: 0.745, sz: 0.295 }), color: '#f0c283' },
    // The mast, the boom and a little bowsprit.
    { geometry: new THREE.CylinderGeometry(0.02, 0.028, 1.37, 8), matrix: place(0, 0.42 + 0.685, 0), color: '#8a5a34' },
    { geometry: new THREE.CylinderGeometry(0.014, 0.014, 0.7, 6), matrix: place(0.35, 0.565, 0, { rz: Math.PI / 2 }), color: '#8a5a34' },
    { geometry: new THREE.CylinderGeometry(0.014, 0.018, 0.3, 6), matrix: place(-0.8, 0.47, 0, { rz: Math.PI / 2 - 0.25 }), color: '#8a5a34' },
    // Two round windows on the side we see.
    ...[-0.3, 0.3].flatMap((x) => [
      { geometry: new THREE.CircleGeometry(0.068, 20), matrix: place(x, 0.235, 0.252, { rx: 0.42 }), color: '#ffffff' },
      { geometry: new THREE.CircleGeometry(0.046, 20), matrix: place(x, 0.236, 0.256, { rx: 0.42 }), color: '#2a5fae' },
    ]),
  ]));
  const main = solid([
    { geometry: tri([0.04, 0.59], [0.04, 1.72], [0.68, 0.59]), color: '#fffaf0', shade: [0.93, 1.02] },
    { geometry: tri([0.04, 0.8], [0.04, 0.98], [0.56, 0.8]), matrix: place(0, 0, 0.004), color: '#ff7a59' },
  ], false);
  const jib = solid([{ geometry: tri([-0.04, 0.62], [-0.04, 1.56], [-0.62, 0.62]), color: '#ff9a2e', shade: [0.92, 1.03] }], false);
  const pennant = solid([{ geometry: tri([0, -0.055], [0, 0.055], [0.22, 0]), color: '#e8332c' }], false);
  pennant.position.set(0, 1.83, 0);
  tilt.add(main, jib, pennant);
  // Where it meets the water: a thin white line, seen only when it is afloat.
  const wash = flat([{ geometry: new THREE.CircleGeometry(1, 28), matrix: place(0, 0, 0, { rx: -Math.PI / 2, sx: 0.98, sy: 0.5 }), color: '#ffffff' }], { opacity: 0.85 });
  g.add(wash);
  return { group: g, tilt, main, jib, pennant, wash };
}
/** Wind in a boat's sails and its pennant. */
function sail(b, T, phase = 0) {
  b.main.rotation.y = 0.1 * Math.sin(T * 1.1 + phase);
  b.jib.rotation.y = -0.12 * Math.sin(T * 1.3 + phase + 1);
  b.pennant.rotation.y = 0.5 * Math.sin(T * 5 + phase);
  b.pennant.scale.y = 1 + 0.25 * Math.sin(T * 7 + phase);
}

/**
 * A friendly red crab, facing the child: a round shell, two eyes on stalks,
 * a smile, six legs and two big claws that lift and snap. 0.95 across its
 * legs, 0.57 tall. Its group's place is the sand under it.
 */
function crab() {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const RED = '#f2552f', DEEP = '#cf3d22';
  body.add(solid([
    { geometry: new THREE.SphereGeometry(1, 30, 20), matrix: place(0, 0.21, 0, { sx: 0.3, sy: 0.17, sz: 0.22 }), color: RED, shade: [0.8, 1.1] },
    { geometry: new THREE.SphereGeometry(1, 20, 12), matrix: place(0, 0.3, -0.02, { sx: 0.2, sy: 0.08, sz: 0.15 }), color: '#ff7a4f', shade: [0.95, 1.08] },
    { geometry: new THREE.TorusGeometry(0.075, 0.013, 6, 18, Math.PI), matrix: place(0, 0.2, 0.213, { rz: Math.PI }), color: '#7a1a12' },
    ...[-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(0.035, 10, 8), matrix: place(s * 0.15, 0.19, 0.175, { sz: 0.4 }), color: '#ffb08a' })),
  ]));
  // Eyes on stalks: each nods a little by itself.
  const eyes = [-1, 1].map((s) => {
    const e = new THREE.Group();
    e.position.set(s * 0.1, 0.34, 0.07);
    e.add(solid([
      { geometry: new THREE.CylinderGeometry(0.018, 0.022, 0.13, 8), matrix: place(0, 0.065, 0), color: DEEP },
      { geometry: new THREE.SphereGeometry(0.072, 18, 14), matrix: place(0, 0.17, 0), color: '#ffffff' },
      { geometry: new THREE.SphereGeometry(0.04, 14, 10), matrix: place(s * -0.008, 0.172, 0.048, { sz: 0.6 }), color: '#22140e' },
      { geometry: new THREE.SphereGeometry(0.014, 8, 6), matrix: place(0.012, 0.19, 0.072), color: '#ffffff' },
    ], false));
    body.add(e);
    return e;
  });
  // Six legs, each bent at a knee.
  const legs = [-1, 1].flatMap((s) => [0.1, 0, -0.1].map((z, j) => {
    const leg = new THREE.Group();
    leg.position.set(s * 0.24, 0.2, z);
    leg.add(solid([
      rod([0, 0, 0], [s * 0.13, 0.07, z * 0.6], 0.03, RED, 7),
      rod([s * 0.13, 0.07, z * 0.6], [s * 0.21, -0.19, z * 1.2], 0.025, DEEP, 7),
      { geometry: new THREE.SphereGeometry(0.034, 8, 6), matrix: place(s * 0.13, 0.07, z * 0.6), color: RED },
    ]));
    leg.userData = { side: s, phase: j * 2.1 + (s > 0 ? 1 : 0) };
    body.add(leg);
    return leg;
  }));
  // Two claws: an arm, a fat hand, and a thumb that shuts on it.
  const claws = [-1, 1].map((s) => {
    const arm = new THREE.Group();
    arm.position.set(s * 0.25, 0.24, 0.11);
    arm.add(solid([
      rod([0, 0, 0], [s * 0.15, 0.03, 0.04], 0.03, RED, 8),
      { geometry: new THREE.SphereGeometry(0.036, 10, 8), matrix: place(s * 0.15, 0.03, 0.04), color: RED },
    ]));
    const hand = new THREE.Group();
    hand.position.set(s * 0.15, 0.03, 0.04);
    hand.add(solid([
      { geometry: new THREE.SphereGeometry(1, 18, 12), matrix: place(s * 0.02, 0.085, 0, { sx: 0.075, sy: 0.095, sz: 0.055 }), color: RED, shade: [0.85, 1.1] },
      { geometry: new THREE.SphereGeometry(1, 14, 10), matrix: place(s * 0.055, 0.19, 0, { sx: 0.036, sy: 0.075, sz: 0.036, rz: -s * 0.25 }), color: '#ff7a4f' },
    ]));
    const thumb = new THREE.Group();
    thumb.position.set(s * -0.03, 0.13, 0);
    thumb.add(solid([{ geometry: new THREE.SphereGeometry(1, 14, 10), matrix: place(0, 0.06, 0, { sx: 0.03, sy: 0.07, sz: 0.032 }), color: '#ff7a4f' }]));
    hand.add(thumb);
    const tip = new THREE.Object3D();
    tip.position.set(s * 0.02, 0.24, 0.02);
    hand.add(tip);
    arm.add(hand);
    body.add(arm);
    return { arm, hand, thumb, tip, side: s };
  });
  return { group: g, body, eyes, legs, claws };
}
/**
 * Move a crab: `walk` (0 to 1) hurries its legs, `lift` raises its claws (0
 * down, 1 high), `snap` shuts them (0 open, 1 shut).
 */
function crabMoves(c, T, { walk = 0, lift = [0.5, 0.5], snap = [0, 0] } = {}) {
  c.body.position.y = 0.012 * Math.abs(Math.sin(T * 14)) * walk + 0.008 * Math.sin(T * 2.2);
  c.body.rotation.z = 0.05 * Math.sin(T * 14) * walk + 0.025 * Math.sin(T * 1.7);
  c.legs.forEach((leg) => { leg.rotation.z = leg.userData.side * (0.1 * Math.sin(T * 3 + leg.userData.phase) + 0.32 * walk * Math.sin(T * 22 + leg.userData.phase)); });
  c.eyes.forEach((e, i) => { e.rotation.z = (i ? -1 : 1) * 0.08 + 0.07 * Math.sin(T * 2.3 + i * 1.7); e.rotation.x = 0.06 * Math.sin(T * 1.9 + i); });
  c.claws.forEach((k, i) => {
    k.arm.rotation.z = k.side * (-0.25 + 0.85 * lift[i]);
    k.hand.rotation.z = k.side * (0.15 - 0.35 * lift[i]);
    k.thumb.rotation.z = k.side * (0.75 - 0.72 * snap[i]);
  });
}

/** A beach ball in six colours. Its group's place is its middle. */
function ball(r) {
  const colours = ['#ff4b4b', '#ffd21f', '#2f8fe8', '#ffffff', '#ff8a3d', '#3ecf6a'];
  const g = new THREE.Group();
  g.add(solid([
    ...colours.map((color, i) => ({ geometry: new THREE.SphereGeometry(r, 10, 20, (i / 6) * Math.PI * 2, Math.PI / 3), color, shade: [0.84, 1.06] })),
    ...[1, -1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 0.16, 12, 8), matrix: place(0, s * r * 0.975, 0, { sy: 0.3 }), color: '#ff8a3d' })),
  ]));
  return g;
}

/** A scallop shell standing up like a fan, `h` tall: a fan with a wavy edge, grooves from its hinge. Its group's place is the sand under it. */
function scallop(h, color, pale, line) {
  const g = new THREE.Group();
  const R = h * 0.88, half = 0.8, N = 7, CUT = 8, foot = h * 0.1;
  const fan = new THREE.Shape();
  fan.moveTo(-h * 0.16, h * 0.02);
  for (let i = 0; i < N; i += 1) {
    for (let j = 0; j <= CUT; j += 1) {
      const turn = Math.PI / 2 + half - ((i + j / CUT) / N) * 2 * half;
      const r = R * (0.93 + 0.07 * Math.sin((Math.PI * j) / CUT));
      fan.lineTo(Math.cos(turn) * r, foot + Math.sin(turn) * r);
    }
  }
  fan.lineTo(h * 0.16, h * 0.02);
  fan.closePath();
  const thick = h * 0.05;
  const body = new THREE.ExtrudeGeometry(fan, { depth: thick, bevelEnabled: true, bevelThickness: h * 0.022, bevelSize: h * 0.018, bevelSegments: 2, curveSegments: 4 });
  body.translate(0, 0, -thick / 2);
  const parts = [{ geometry: body, color, shade: [0.86, 1.08] }];
  // The grooves, and a paler stripe down the middle of each fold.
  for (let i = 0; i <= N; i += 1) {
    const turn = Math.PI / 2 + half - (i / N) * 2 * half;
    if (i > 0 && i < N) parts.push(rod([0, foot + h * 0.04, thick * 0.5 + h * 0.022], [Math.cos(turn) * R * 0.9, foot + Math.sin(turn) * R * 0.9, thick * 0.5 + h * 0.022], h * 0.011, line, 6));
    if (i < N) {
      const mid = turn - half / N;
      parts.push(rod([Math.cos(mid) * R * 0.3, foot + Math.sin(mid) * R * 0.3, thick * 0.5 + h * 0.02], [Math.cos(mid) * R * 0.86, foot + Math.sin(mid) * R * 0.86, thick * 0.5 + h * 0.02], h * 0.02, pale, 6));
    }
  }
  // The hinge.
  parts.push({ geometry: new THREE.BoxGeometry(h * 0.44, h * 0.1, h * 0.1), matrix: place(0, h * 0.05, 0), color: pale, shade: [0.9, 1.04] });
  const mesh = solid(parts);
  mesh.rotation.x = -0.14;
  g.add(mesh);
  return g;
}
/** A spiral shell, `h` tall: balls that get smaller as they wind up to a point. */
function spiral(h, color, pale) {
  const g = new THREE.Group();
  const parts = [];
  const rings = [[0.36, 0.3, 0], [0.29, 0.55, 0.05], [0.22, 0.74, 0.02], [0.155, 0.88, 0.05], [0.095, 0.975, 0.03]];
  rings.forEach(([r, y, x], i) => {
    parts.push({ geometry: new THREE.SphereGeometry(h * r, 20, 14), matrix: place(h * x, h * y, 0, { sy: 0.8 }), color: i % 2 ? pale : color, shade: [0.84, 1.08] });
  });
  // The opening.
  parts.push({ geometry: new THREE.SphereGeometry(h * 0.17, 16, 10), matrix: place(-h * 0.12, h * 0.24, h * 0.3, { sx: 0.8, sz: 0.3 }), color: '#ffe3d6' });
  parts.push({ geometry: new THREE.SphereGeometry(h * 0.1, 12, 8), matrix: place(-h * 0.12, h * 0.23, h * 0.34, { sx: 0.8, sz: 0.3 }), color: '#e07a8f' });
  const mesh = solid(parts);
  mesh.rotation.z = -0.12;
  g.add(mesh);
  return g;
}

/** A kite: a diamond in two colours, 1 tall, with a tail of bows. Its group's place is the middle of the diamond. */
function kite() {
  const g = new THREE.Group();
  const top = [0, 0.5], left = [-0.38, 0.12], right = [0.38, 0.12], foot = [0, -0.5], mid = [0, 0.12];
  g.add(flat([
    { geometry: tri(top, left, mid), color: '#ff4040' },
    { geometry: tri(top, mid, right), color: '#ffc62e' },
    { geometry: tri(left, foot, mid), color: '#ffc62e' },
    { geometry: tri(mid, foot, right), color: '#ff4040' },
    { geometry: new THREE.BoxGeometry(0.022, 1, 0.01), matrix: place(0, 0, 0.004), color: '#7a4a2a' },
    { geometry: new THREE.BoxGeometry(0.76, 0.022, 0.01), matrix: place(0, 0.12, 0.004), color: '#7a4a2a' },
  ]));
  // The tail: four links, each hung from the one above, so it can wave.
  const links = [];
  let hung = g;
  ['#2f8fe8', '#ff4040', '#3ecf6a', '#ffc62e'].forEach((color, i) => {
    const link = new THREE.Group();
    link.position.set(0, i ? -0.22 : -0.5, 0);
    link.add(flat([
      { geometry: new THREE.BoxGeometry(0.012, 0.22, 0.006), matrix: place(0, -0.11, 0), color: '#ffffff' },
      { geometry: tri([0, -0.22], [-0.09, -0.17], [-0.09, -0.27]), color },
      { geometry: tri([0, -0.22], [0.09, -0.17], [0.09, -0.27]), color },
    ]));
    hung.add(link);
    hung = link;
    links.push(link);
  });
  return { group: g, links };
}

/**
 * A lighthouse on its rock: red and white bands, a lamp room, a red cap.
 * 1.4 tall. Its group's place is the water under the middle of the rock.
 */
function lighthouse() {
  const g = new THREE.Group();
  const parts = [
    { geometry: new THREE.SphereGeometry(1, 16, 10), matrix: place(0, 0.02, 0, { sx: 0.36, sy: 0.14, sz: 0.26 }), color: '#8b97a6', shade: [0.8, 1.08], lumpy: 0.16 },
    { geometry: new THREE.SphereGeometry(1, 12, 8), matrix: place(-0.2, 0, 0.04, { sx: 0.16, sy: 0.08, sz: 0.14 }), color: '#7c8898', shade: [0.8, 1.08], lumpy: 0.2 },
    { geometry: new THREE.SphereGeometry(1, 12, 8), matrix: place(0.21, 0, 0.02, { sx: 0.14, sy: 0.07, sz: 0.13 }), color: '#7c8898', shade: [0.8, 1.08], lumpy: 0.2 },
  ];
  // The tower: five bands, narrower as they go up.
  const foot = 0.12, tall = 0.93, low = 0.175, high = 0.115;
  for (let i = 0; i < 5; i += 1) {
    const a = low + (high - low) * (i / 5), b = low + (high - low) * ((i + 1) / 5);
    parts.push({ geometry: new THREE.CylinderGeometry(b, a, tall / 5, 24), matrix: place(0, foot + (tall / 5) * (i + 0.5), 0), color: i % 2 ? '#ffffff' : '#e8332c', shade: [0.94, 1.04] });
  }
  parts.push({ geometry: new THREE.CircleGeometry(0.035, 12, 0, Math.PI), matrix: place(0, foot + 0.07, low * 0.97 + 0.002), color: '#3b2a22' });
  parts.push({ geometry: new THREE.BoxGeometry(0.07, 0.07, 0.004), matrix: place(0, foot + 0.035, low * 0.99 + 0.002), color: '#3b2a22' });
  // The gallery, the lamp room and the cap.
  const top = foot + tall;
  parts.push({ geometry: new THREE.CylinderGeometry(0.16, 0.15, 0.035, 24), matrix: place(0, top + 0.017, 0), color: '#34414f' });
  parts.push({ geometry: new THREE.CylinderGeometry(0.03, 0.135, 0.12, 20), matrix: place(0, top + 0.22, 0), color: '#e8332c', shade: [0.9, 1.06] });
  parts.push({ geometry: new THREE.SphereGeometry(0.028, 10, 8), matrix: place(0, top + 0.295, 0), color: '#e8332c' });
  g.add(solid(parts, false));
  const lamp = flat([{ geometry: new THREE.CylinderGeometry(0.095, 0.095, 0.125, 18), matrix: place(0, top + 0.097, 0), color: '#ffe95c' }]);
  g.add(lamp);
  // The beam: two long thin wedges of light that go round.
  const beam = new THREE.Group();
  beam.position.set(0, top + 0.09, 0);
  const wedge = new THREE.Mesh(
    mergeParts([1, -1].map((s) => ({ geometry: tri([0, 0], [s * 1.15, 0.17], [s * 1.15, -0.17]), color: '#ffe86a' }))),
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide }),
  );
  wedge.userData.castShadow = false;
  beam.add(wedge);
  g.add(beam);
  const shine = glow('#fff3a0');
  shine.position.set(0, top + 0.09, 0);
  g.add(shine);
  const wash = flat([{ geometry: new THREE.CircleGeometry(1, 24), matrix: place(0, 0.002, 0, { rx: -Math.PI / 2, sx: 0.5, sy: 0.36 }), color: '#ffffff' }], { opacity: 0.85 });
  g.add(wash);
  return { group: g, beam, wedge, shine, tall: 1.4 };
}

/**
 * A ship: a coloured hull, a white house, a funnel that puffs. 1 long, 0.5
 * tall; its bow is to the picture's right. Its place is the water under it.
 */
function ship(hull, funnel) {
  const g = new THREE.Group(), tilt = new THREE.Group();
  g.add(tilt);
  const side = new THREE.Shape();
  side.moveTo(-0.5, 0.17); side.lineTo(-0.45, -0.04); side.lineTo(0.36, -0.04); side.lineTo(0.5, 0.18); side.closePath();
  const hullShape = new THREE.ExtrudeGeometry(side, { depth: 0.2, bevelEnabled: false });
  hullShape.translate(0, 0, -0.1);
  tilt.add(solid([
    { geometry: hullShape, color: hull, shade: [0.82, 1.05] },
    { geometry: new THREE.BoxGeometry(0.97, 0.03, 0.21), matrix: place(0, 0.165, 0), color: '#ffffff' },
    { geometry: new THREE.BoxGeometry(0.46, 0.11, 0.16), matrix: place(-0.1, 0.235, 0), color: '#ffffff', shade: [0.92, 1.02] },
    { geometry: new THREE.BoxGeometry(0.24, 0.08, 0.13), matrix: place(-0.14, 0.33, 0), color: '#ffffff', shade: [0.92, 1.02] },
    ...[-0.25, -0.14, -0.03, 0.08].map((x) => ({ geometry: new THREE.BoxGeometry(0.055, 0.045, 0.004), matrix: place(x, 0.24, 0.082), color: '#2a5fae' })),
    { geometry: new THREE.CylinderGeometry(0.045, 0.05, 0.15, 14), matrix: place(-0.17, 0.44, 0), color: funnel, shade: [0.9, 1.04] },
    { geometry: new THREE.CylinderGeometry(0.047, 0.047, 0.035, 14), matrix: place(-0.17, 0.505, 0), color: '#2b3340' },
    { geometry: new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), matrix: place(0.28, 0.26, 0), color: '#8a5a34' },
  ], false));
  // Three puffs of smoke, one after another.
  const puffs = [0, 1, 2].map(() => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false, fog: false, toneMapped: false }));
    p.userData.castShadow = false;
    g.add(p);
    return p;
  });
  const wash = flat([{ geometry: new THREE.CircleGeometry(1, 24), matrix: place(0, 0.002, 0, { rx: -Math.PI / 2, sx: 0.62, sy: 0.3 }), color: '#ffffff' }], { opacity: 0.85 });
  g.add(wash);
  return { group: g, tilt, puffs };
}
/** A ship's smoke at this moment. */
function smoke(s, T, phase) {
  s.puffs.forEach((p, j) => {
    const u = (T * 0.33 + j / 3 + phase) % 1;
    p.position.set(-0.17 - 0.2 * u, 0.56 + 0.34 * u, 0);
    p.scale.setScalar(0.035 + 0.075 * u);
    p.material.opacity = 0.95 * (1 - u) * smooth(u * 8);
  });
}

/* -------------------------------------------------------- the play -- */

AFRAME.registerComponent('paasdoor', {
  schema: {
    acts: { type: 'string', default: '' },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    const root = new THREE.Group();
    this.root = root;
    this.el.setObject3D('mesh', root);

    /* The page: the sky, two soft clouds, the sea, light on the water. */
    this.page = skyPage(300, '#a9d7f6', '#eaf6fe');
    root.add(this.page);
    this.clouds = [[-47, 17, 46, 0.9], [48, 20, 40, 1.6]].map(([turn, up, wide, phase]) => {
      const c = cloud(), d = 210;
      c.position.set(Math.sin(rad(turn)) * d, 1.25 + Math.tan(rad(up)) * d, -Math.cos(rad(turn)) * d);
      c.scale.setScalar(wide / 2.3);
      c.lookAt(0, 1.25, 0);
      c.userData.phase = phase;
      c.userData.x = c.position.x;
      root.add(c);
      return c;
    });
    root.add(sea('#2a9de6', '#97d5f5'));
    this.ripples = [0, 1, 2].map((i) => { const r = ripples(13, i * 7 + 1); root.add(r); return r; });

    /* The sand under the child's own feet, and the sandbank in front: pale sand, a wet edge, a line of foam. */
    const sand = solid([
      { geometry: new THREE.CylinderGeometry(1.32, 1.4, 0.03, 48), matrix: place(0, 0.015, 0), color: '#f6d998' },
      { geometry: new THREE.CylinderGeometry(1, 1, 0.06, 72), matrix: place(BANK.x, BANK.top - 0.03, BANK.z, { sx: BANK.wide, sz: BANK.deep }), color: '#f6d998' },
      { geometry: new THREE.CylinderGeometry(0.992, 1.1, BANK.top - 0.06, 72, 1, true), matrix: place(BANK.x, (BANK.top - 0.06) / 2, BANK.z, { sx: BANK.wide, sz: BANK.deep }), color: '#e3bd78', shade: [0.84, 1.03] },
    ], false);
    sand.userData.receiveShadow = true;
    root.add(sand);
    this.foam = [
      flat([{ geometry: new THREE.RingGeometry(1.08, 1.17, 72), matrix: place(BANK.x, 0.014, BANK.z, { rx: -Math.PI / 2, sx: BANK.wide, sy: BANK.deep }), color: '#ffffff' }], { opacity: 0.9 }),
      flat([{ geometry: new THREE.RingGeometry(1.39, 1.5, 48), matrix: place(0, 0.014, 0, { rx: -Math.PI / 2 }), color: '#ffffff' }], { opacity: 0.9 }),
    ];
    this.foam.forEach((f) => root.add(f));

    /* The girl. */
    this.kid = girl({ skin: '#dba274', hair: '#2a1710', size: 1.1, seed: 0.4, frock: '#f0437f', trim: '#ffd23c' });
    root.add(this.kid.group);

    /* The near things. */
    this.ball = ball(NEAR.ball.r);
    this.nearBoat = boat();
    this.nearBoat.wash.visible = false;
    this.crab = crab();
    const shellMakes = [
      () => scallop(NEAR.shells.tall, '#ff5fa2', '#ffa9cd', '#d93a80'),
      () => spiral(NEAR.shells.tall * 0.9, '#ffc21a', '#fff3cf'),
      () => scallop(NEAR.shells.tall, '#ff8a2a', '#ffc07f', '#d9661a'),
      () => spiral(NEAR.shells.tall * 0.9, '#1fc4b8', '#d9faf6'),
      () => scallop(NEAR.shells.tall, '#9b6cf0', '#cdb4fa', '#7447c9'),
    ];
    this.shells = shellMakes.map((make) => make());
    this.held = scallop(0.24, '#ffd21f', '#fff0a8', '#d9a400');
    root.add(this.ball, this.nearBoat.group, this.crab.group, ...this.shells, this.held);

    /* The far things. */
    this.kite = kite();
    this.farBoat = boat();
    this.light = lighthouse();
    const SHIPS = [['#e8452c', '#ffc62e'], ['#2f7fd6', '#ff7a3d'], ['#f08a24', '#2f7fd6'], ['#2fa56a', '#ffc62e']];
    this.ships = SHIPS.map(([hull, funnel]) => ship(hull, funnel));
    root.add(this.kite.group, this.farBoat.group, this.light.group, ...this.ships.map((s) => s.group));
    this.target = new THREE.Vector3();
    this.signEls = {};
  },

  /** A hand's place in the play. */
  hand(i, out) {
    this.kid.group.updateMatrixWorld(true);
    this.kid.hands[i].getWorldPosition(out);
    return this.root.worldToLocal(out);
  },

  /** Stand a far thing `long` pixels big where the picture has `px`, `depth` metres out, on the sea. */
  far(group, px, depth, pixels, size, lift = 0) {
    const k = long(pixels, depth) / size;
    group.position.set(xAt(px, depth), lift * k, -depth);
    group.scale.setScalar(k);
    return k;
  },

  /** A step's signs (the lesson's own objects), once they are in the scene. */
  signsOf(act) {
    if (this.signEls[act]) return this.signEls[act];
    const found = [];
    for (const { key, comes } of SIGNS[act] ?? []) {
      const words = ((comes?.length ?? 1) > 1 ? ['A', 'B'] : ['']).map((tail) => document.getElementById(`word${key}${tail}`));
      const help = document.getElementById(`help${key}`), hindi = document.getElementById(`hindi${key}`);
      // Not in the scene yet: look again at the next frame.
      if (words.some((w) => !w) || !help || !hindi) return null;
      found.push({ words, help, hindi, comes });
    }
    this.signEls[act] = found;
    return found;
  },

  /**
   * Bring this step's signs out: a word as it is spoken (`times` names the
   * moments, for a step whose words come in the middle of its line), the
   * helper and the Hindi card just after; all of them hop by `pulse`. The
   * signs of the other steps are kept small, so none shows for a moment as
   * its step begins.
   */
  signs(act, t, times, pulse) {
    const size = (el, k) => el.object3D.scale.setScalar(Math.max(0.001, k));
    for (const name of new Set(this.acts)) {
      const mine = name === act;
      for (const sign of this.signsOf(name) ?? []) {
        if (!mine) { for (const el of [...sign.words, sign.help, sign.hindi]) size(el, 0); continue; }
        const at = sign.comes ? sign.comes.map((word) => times[word]) : [WHEN.word];
        const last = Math.max(...at);
        sign.words.forEach((el, i) => size(el, pop(t, at[i]) * pulse));
        size(sign.help, pop(t, last + 0.3) * pulse);
        size(sign.hindi, pop(t, last + 0.5));
      }
    }
  },

  tick() {
    if (!showing(this.el)) return;
    const n = Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1));
    const act = this.acts[n] ?? 'hello', before = this.acts[n - 1] ?? act;
    const t = stepSeconds(), T = lessonSeconds();
    const { kid } = this;
    const top = BANK.top;
    this.voiceEl ??= document.querySelector('#voice');
    const lang = voice(this.voiceEl);
    /** "This!" at the end of the line: the thing, the girl and the word hop, and once more, smaller. */
    const cheer = WHEN.cheer[act]?.[lang] ?? 99;
    const hops = hop(t, cheer) + 0.55 * hop(t, cheer + 0.55, 0.4);
    this.signs(act, t, WHEN[act]?.[lang], 1 + 0.17 * hop(t, cheer));

    /* The page. */
    this.page.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    this.clouds.forEach((c) => { c.position.x = c.userData.x + 5 * Math.sin(T * 0.05 + c.userData.phase); });
    this.ripples.forEach((r, i) => { r.material.opacity = 0.2 + 0.38 * (0.5 + 0.5 * Math.sin(T * 0.8 + i * 2.1)); r.position.x = 0.5 * Math.sin(T * 0.21 + i * 2.1); });
    this.foam.forEach((f, i) => { f.material.opacity = 0.62 + 0.3 * Math.sin(T * 1.2 + i * 1.9); });

    /* Everything put away; the act then brings out what it needs. */
    rest(kid);
    for (const thing of [this.ball, this.nearBoat.group, this.crab.group, ...this.shells, this.held, this.kite.group, this.farBoat.group, this.light.group, ...this.ships.map((s) => s.group)]) thing.visible = false;

    /* Where she stands: she walks over from where the step before left her. */
    const a = STAND[before] ?? STAND[act], b = STAND[act];
    const go = ramp(t, 0.05, 0.8);
    kid.group.position.set(a.x + (b.x - a.x) * go, top, a.z + (b.z - a.z) * go);
    let yaw = a.yaw + (b.yaw - a.yaw) * go;
    if (go > 0.01 && go < 0.99 && Math.abs(a.x - b.x) + Math.abs(a.z - b.z) > 0.05) {
      kid.body.position.y = 0.035 * Math.abs(Math.sin(t * 13));
      kid.body.rotation.z = 0.05 * Math.sin(t * 13);
    }
    const turn = () => { kid.group.rotation.y = rad(yaw); };
    turn();

    /* The moves the acts share. */
    const blink = (mouth = 'smile') => look(kid, (T + kid.seed * 2.1) % 3.6 < 0.13 ? 'shut' : 'open', mouth);
    const bounce = (k) => { kid.body.position.y += 0.07 * k; };
    const wave = (i, k = 1) => partly(kid.arms[i], k, () => armPose(kid, i, 2.55 + 0.32 * Math.sin(T * 9), 0.12));
    /**
     * Look far away and point, from `from` seconds: a hand up to her brow, her
     * eyes on the far thing; at `back` she turns to the child again, laughing,
     * and from `again` looks out once more. Her arm stays out all the while.
     */
    const pointFar = (from, target, { shading = true, back = from + 2.6, again = 99 } = {}) => {
      const k = ramp(t, from, from + 0.5);
      const away = during(t, from, back, 0.4) + (t > again ? ramp(t, again, again + 0.5) : 0);
      kid.head.rotation.y = 0.36 * away;
      kid.head.rotation.x = -0.05 * away;
      partly(kid.arms[1], k, () => armFar(kid, 1, target));
      // An arm stretched out to point is a little longer.
      kid.arms[1].scale.set(1, 1 + 0.3 * k, 1);
      if (shading) shade(kid, 0, away);
      if (away > 0.5) { look(kid, 'open', 'smile'); gaze(kid, 1, 0.25); } else if (t > back && t < again) look(kid, 'happy', 'laugh'); else blink();
    };

    if (act === 'hello') {
      const at = WHEN.hello[lang];
      const { near, far, wave: bye } = at;
      /* The ball beside her: it drops in and bounces, and lies still under her hand. */
      const B = NEAR.ball;
      this.ball.visible = true;
      const drop = pop(t, 0.15);
      const jump = (t < near ? 0.16 * Math.abs(Math.cos((t - 0.2) * 5.2)) * Math.exp(-Math.max(0, t - 0.2) * 1.7) : 0)
        + (t > bye ? 0.14 * Math.abs(Math.sin((t - bye) * 3.2)) : 0) + 0.05 * hop(t, at.this, 0.4);
      this.ball.position.set(B.x, top + B.r + jump, B.z);
      this.ball.scale.setScalar(Math.max(0.001, drop));
      this.ball.rotation.set(0.95, 0.25 * Math.sin(T * 0.9), 0.5 + (t < near ? t * 1.2 : near * 1.2));
      /* The kite far away in the sky. */
      const K = FAR.kite;
      this.kite.group.visible = true;
      const k = long(K.tall, K.depth);
      const sway = Math.sin(T * 0.7), bob = Math.sin(T * 1.1 + 1);
      this.target.set(xAt(K.px + 9 * sway, K.depth), yAt(K.py + 6 * bob, K.depth), -K.depth);
      this.kite.group.position.copy(this.target);
      this.kite.group.scale.setScalar(k * Math.max(0.001, pop(t, 0.1, 0.6)));
      this.kite.group.rotation.z = -0.32 + 0.12 * sway + (t > bye ? 0.25 * Math.sin((t - bye) * 2.4) : 0);
      this.kite.links.forEach((link, i) => { link.rotation.z = 0.3 * Math.sin(T * 3.1 - i * 0.9) + (i ? 0 : 0.2); });

      /* She waves; then a hand on the ball; then she points at the kite; then waves again. */
      const kNear = during(t, near, far - 0.3, 0.45), kFar = during(t, far, bye - 0.3, 0.45);
      yaw += -24 * kNear + 40 * kFar;
      turn();
      if (t < near) {
        wave(1, ramp(t, 0.15, 0.5) * (1 - ramp(t, near - 0.3, near)));
        look(kid, 'happy', 'laugh');
        bounce(0.5 * Math.abs(Math.sin(t * 5.5)) * (1 - ramp(t, near - 0.4, near)));
      } else if (t < far - 0.3 + 0.45) {
        partly(kid.arms[0], kNear, () => armTo(kid, 0, B.x + 0.13, top + B.r * 2 + 0.03 + 0.025 * Math.abs(Math.sin(t * 7)), B.z + 0.03));
        kid.head.rotation.y = -0.55 * during(t, near, near + 1.1, 0.4);
        kid.head.rotation.x = 0.22 * during(t, near, near + 1.1, 0.4);
        if (t < near + 1.2) blink(); else look(kid, 'happy', 'laugh');
        bounce(0.5 * hop(t, at.this, 0.4));
      } else if (t < bye) {
        const back = Math.min(far + 2.4, bye - 0.25);
        pointFar(far, this.target, { shading: false, back });
        kid.head.rotation.x += -0.2 * during(t, far, back, 0.4);
        bounce(0.5 * hop(t, at.that, 0.4));
      } else {
        const k2 = ramp(t, bye, bye + 0.4);
        wave(0, k2); wave(1, k2);
        look(kid, 'happy', 'laugh');
        bounce(0.9 * Math.abs(Math.sin((t - bye) * 4.2)) * k2);
      }
    }

    if (act === 'thisboat') {
      const B = NEAR.boat, b2 = this.nearBoat;
      b2.group.visible = true;
      b2.group.position.set(B.x, top, B.z);
      b2.group.scale.setScalar(B.size * Math.max(0.001, pop(t, 0.1, 0.5)));
      const patted = during(t, 1.2, cheer - 0.15, 0.3);
      b2.tilt.rotation.z = 0.045 + 0.028 * Math.sin(t * 6.5) * patted + 0.06 * hops;
      b2.tilt.position.y = 0.05 * hops;
      sail(b2, T);
      /* She pats its bow, and leans her head to it. */
      const reach = ramp(t, 0.9, 1.35);
      const bowX = B.x - 0.72 * B.size, bowY = top + (0.44 + 0.05 * hops) * B.size;
      partly(kid.arms[1], reach, () => armTo(kid, 1, bowX, bowY + 0.035 + 0.035 * Math.abs(Math.sin(t * 6.5)) * patted, B.z + 0.06));
      const looks = during(t, 0.5, 2.4, 0.4);
      kid.head.rotation.y = 0.5 * looks;
      kid.head.rotation.x = 0.16 * looks;
      if (looks > 0.5) blink(); else look(kid, t > 2.4 ? 'happy' : 'open', t > 2.4 ? 'laugh' : 'smile');
      bounce(0.7 * hops);
      if (t > cheer + 1.3) wave(0, ramp(t, cheer + 1.3, cheer + 1.7));
    }

    if (act === 'thatboat') {
      const F = FAR.boat, b2 = this.farBoat;
      b2.group.visible = true;
      const px = F.px[0] + (F.px[1] - F.px[0]) * Math.min(1, t / 9);
      const k = this.far(b2.group, px, F.depth, F.tall, 1.9, -0.1);
      b2.group.scale.setScalar(k * Math.max(0.001, pop(t, 0.05, 0.5)));
      b2.group.position.y += k * (0.03 * Math.sin(T * 1.6) + 0.06 * hops);
      b2.tilt.rotation.z = 0.05 * Math.sin(T * 1.3);
      sail(b2, T, 2);
      this.target.set(b2.group.position.x, k * 1.0, -F.depth);
      pointFar(0.6, this.target, { back: cheer - 0.4, again: cheer + 1.5 });
      bounce(0.7 * hops);
    }

    if (act === 'thiscrab') {
      const C = NEAR.crab, c = this.crab;
      c.group.visible = true;
      // It pops up at the end of the sand, then scuttles sideways to her feet.
      const come = ramp(t, 0.5, 1.4);
      const x = C.from + (C.x - C.from) * come;
      c.group.position.set(x, top + 0.03 * hops, C.z);
      c.group.scale.setScalar(C.size * Math.max(0.001, pop(t, 0.1, 0.4)));
      const walk = come > 0.001 && come < 0.999 ? 1 : 0;
      // Snap, snap: twice when it stops, and again at each "This!".
      const snaps = hop(t, 1.55, 0.3) + hop(t, 1.95, 0.3) + hop(t, cheer, 0.3) + hop(t, cheer + 0.34, 0.3) + hop(t, cheer + 0.68, 0.3);
      const touch = during(t, 2.3, 8.6, 0.4);
      crabMoves(c, T, {
        walk,
        lift: [0.55 + 0.45 * Math.max(touch, clamp01(snaps)), 0.6 + 0.4 * clamp01(snaps) + 0.12 * Math.sin(T * 2.6)],
        snap: [clamp01(snaps) * (1 - touch), clamp01(snaps)],
      });
      /* She watches it come, then bends and touches its claw. */
      const watch = during(t, 0.2, 2.2, 0.35);
      kid.head.rotation.y = 0.6 * watch + 0.3 * touch * during(t, 2.3, cheer - 0.1, 0.4);
      kid.head.rotation.x = 0.2 * watch + 0.12 * touch;
      kid.body.rotation.x = 0.16 * touch;
      if (touch > 0.02) {
        c.group.updateMatrixWorld(true);
        c.claws[0].tip.getWorldPosition(P);
        this.root.worldToLocal(P);
        partly(kid.arms[1], touch, () => armTo(kid, 1, P.x - 0.03, P.y + 0.04, P.z));
      }
      if (t < 1.5) look(kid, 'open', 'oh'); else if (t < cheer - 0.1) blink(); else look(kid, 'happy', 'laugh');
      if (t < 2.2) gaze(kid, 0.7, -0.3);
      bounce(0.5 * hops);
    }

    if (act === 'thatlight') {
      const F = FAR.light, L = this.light;
      L.group.visible = true;
      const k = this.far(L.group, F.px, F.depth, F.tall, L.tall);
      L.group.scale.y = k * (0.02 + 0.98 * Math.min(1.06, pop(t, 0.05, 0.6)));
      // A short beam: it turns clear of the word beside it.
      L.beam.scale.setScalar(0.78);
      L.beam.rotation.y = T * 1.5;
      const facing = Math.abs(Math.cos(T * 1.5));
      L.wedge.material.opacity = 0.28 + 0.3 * (1 - facing);
      L.shine.scale.setScalar(0.34 + 0.5 * facing * facing + 0.3 * hops);
      L.shine.material.opacity = 0.55 + 0.45 * facing;
      this.target.set(L.group.position.x, k * 1.15, -F.depth);
      pointFar(0.6, this.target, { back: cheer - 0.4, again: cheer + 1.5 });
      bounce(0.7 * hops);
    }

    if (act === 'theseshells') {
      const S = NEAR.shells;
      this.shells.forEach((s, i) => {
        s.visible = true;
        const comes = 0.25 + 0.22 * i;
        const jump = hop(t, 1.35 + 0.36 * i, 0.38) + hops;
        s.position.set(S.xs[i], top + 0.11 * jump, S.z);
        s.scale.setScalar(Math.max(0.001, pop(t, comes)));
        s.rotation.z = 0.1 * Math.sin(t * 9) * clamp01(jump);
      });
      /* She shows them with one hand, and holds another shell up in the other. */
      const show = ramp(t, 0.7, 1.2);
      partly(kid.arms[1], show, () => armTo(kid, 1, S.xs[0] + 0.25 + 0.12 * Math.sin(t * 2.2), top + 0.55, S.z + 0.05));
      const lift = ramp(t, 1.5, 2.0);
      partly(kid.arms[0], lift, () => armPose(kid, 0, 2.0 + 0.1 * Math.sin(T * 3), 0.25));
      this.held.visible = lift > 0.02;
      this.hand(0, P);
      this.held.position.set(P.x, P.y + 0.02, P.z + 0.03);
      this.held.scale.setScalar(Math.max(0.001, lift));
      this.held.rotation.set(0, rad(yaw) * 0.3, 0.15 * Math.sin(T * 3));
      const looks = during(t, 0.4, 1.9, 0.4);
      kid.head.rotation.y = 0.5 * looks;
      kid.head.rotation.x = 0.2 * looks;
      if (looks > 0.5) blink(); else look(kid, t > 1.9 ? 'happy' : 'open', t > 1.9 ? 'laugh' : 'smile');
      bounce(0.6 * hops);
    }

    if (act === 'thoseships') {
      const F = FAR.ships;
      let mid = 0;
      this.ships.forEach((s, i) => {
        s.group.visible = true;
        const px = F.px[i] + F.drift * Math.min(1, t / 9.5);
        const k = this.far(s.group, px, F.depth, F.long, 1);
        s.group.scale.setScalar(k * Math.max(0.001, pop(t, 0.05 + 0.12 * i, 0.5)));
        // Each one bobs in its turn ("many things"), and all of them at "Those!".
        s.group.position.y = k * (0.012 * Math.sin(T * 1.5 + i * 1.3) + 0.07 * (hop(t, 1.2 + 0.4 * i, 0.42) + hops));
        s.tilt.rotation.z = 0.03 * Math.sin(T * 1.2 + i * 1.7);
        smoke(s, T, i * 0.21);
        mid += s.group.position.x / this.ships.length;
      });
      // Her arm goes slowly along the line of them.
      this.target.set(mid + long(120, F.depth) * Math.sin((t - 1.1) * 1.5) * during(t, 1.1, cheer - 0.3, 0.5), 3.4, -F.depth);
      pointFar(0.6, this.target, { back: cheer - 0.4, again: cheer + 1.5 });
      bounce(0.7 * hops);
    }

    if (act === 'bye') {
      const at = WHEN.bye[lang];
      const { far, wave: bye } = at;
      const joy = t > bye ? Math.abs(Math.sin((t - bye) * 3.6)) * ramp(t, bye, bye + 0.3) : 0;
      /* Near her: the crab ("this") and three shells ("these"). */
      const C = NEAR.bye.crab, c = this.crab;
      c.group.visible = true;
      c.group.position.set(C.x, top + 0.06 * hop(t, at.this + 0.1, 0.4) + 0.04 * joy, C.z);
      c.group.scale.setScalar(C.size * Math.max(0.001, pop(t, 0.15)));
      const snaps = hop(t, at.this + 0.1, 0.3) + hop(t, at.this + 0.45, 0.3) + (t > bye ? Math.max(0, Math.sin((t - bye) * 7.2)) : 0);
      crabMoves(c, T, { lift: [0.7 + 0.3 * clamp01(snaps), 0.75 + 0.25 * clamp01(snaps)], snap: [clamp01(snaps), clamp01(snaps)] });
      NEAR.bye.shells.xs.forEach((x, i) => {
        const s = this.shells[i];
        s.visible = true;
        s.position.set(x, top + 0.1 * (hop(t, at.these + 0.1 + 0.14 * i, 0.4) + (t > bye ? Math.max(0, Math.sin((t - bye) * 3.6 - i * 0.9)) : 0)), NEAR.bye.shells.z);
        s.scale.setScalar(Math.max(0.001, pop(t, 0.2 + 0.1 * i)));
        s.rotation.z = 0;
      });
      /* Far off: the lighthouse and the boat ("that"), then two ships ("those"), come up on the horizon. */
      const FL = FAR.bye.light, L = this.light;
      const single = at.that - 0.15, many = at.those - 0.15;
      L.group.visible = t > single;
      const k1 = this.far(L.group, FL.px, FL.depth, FL.tall, L.tall);
      L.group.scale.y = k1 * (0.02 + 0.98 * Math.min(1.06, pop(t, single, 0.6)));
      // A shorter beam here, so it does not sweep over the boat beside it.
      L.beam.scale.setScalar(0.62);
      L.beam.rotation.y = T * 1.5;
      const facing = Math.abs(Math.cos(T * 1.5));
      L.wedge.material.opacity = 0.28 + 0.3 * (1 - facing);
      L.shine.scale.setScalar(0.34 + 0.5 * facing * facing);
      L.shine.material.opacity = 0.55 + 0.45 * facing;
      const FB = FAR.bye.boat, b2 = this.farBoat;
      b2.group.visible = t > single + 0.15;
      const k2 = this.far(b2.group, FB.px + 4 * Math.sin(T * 0.4), FB.depth, FB.tall, 1.9, -0.1);
      b2.group.scale.setScalar(k2 * Math.max(0.001, pop(t, single + 0.15, 0.5)));
      b2.group.position.y += k2 * (0.03 * Math.sin(T * 1.6) + 0.07 * joy);
      b2.tilt.rotation.z = 0.05 * Math.sin(T * 1.3);
      sail(b2, T, 2);
      const FS = FAR.bye.ships;
      FS.px.forEach((px, i) => {
        const s = this.ships[i ? 3 : 1];
        s.group.visible = t > many + 0.15 * i;
        const k = this.far(s.group, px + 4 * Math.min(1, t / 11), FS.depth, FS.long, 1);
        s.group.scale.setScalar(k * Math.max(0.001, pop(t, many + 0.15 * i, 0.5)));
        s.group.position.y = k * (0.012 * Math.sin(T * 1.5 + i * 1.3) + 0.06 * joy);
        s.tilt.rotation.z = 0.03 * Math.sin(T * 1.2 + i * 1.7);
        smoke(s, T, i * 0.3);
      });

      /* She shows the near things, points at the far ones, then waves. */
      const kNear = during(t, 0.3, far - 0.2, 0.4), kFar = during(t, far, bye - 0.2, 0.45);
      yaw += 36 * kFar;
      turn();
      if (t < far) {
        const shells = at.these + 0.1;
        c.group.updateMatrixWorld(true);
        c.claws[1].tip.getWorldPosition(P);
        this.root.worldToLocal(P);
        partly(kid.arms[0], during(t, 0.2, far - 0.2, 0.35), () => armTo(kid, 0, P.x, P.y, P.z));
        partly(kid.arms[1], during(t, shells - 0.2, far - 0.2, 0.35), () => armTo(kid, 1, NEAR.bye.shells.xs[0] - 0.1 + 0.1 * Math.sin(t * 2.4), top + 0.5, NEAR.bye.shells.z));
        kid.head.rotation.y = -0.5 * during(t, 0.15, shells - 0.1, 0.3) + 0.5 * during(t, shells, far - 0.3, 0.3);
        kid.head.rotation.x = 0.16 * kNear;
        blink(t > 0.8 ? 'laugh' : 'smile');
      } else if (t < bye) {
        this.target.set(xAt(800, 58), 4.5, -58);
        pointFar(far, this.target, { shading: false, back: Math.min(far + 2.2, bye - 0.25) });
      } else {
        const k = ramp(t, bye, bye + 0.4);
        wave(0, k); wave(1, k);
        look(kid, 'happy', 'laugh');
        bounce(0.9 * joy);
      }
    }
  },
});
