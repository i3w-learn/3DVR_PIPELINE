/**
 * The 3D shapes lesson as a little play (tools/build/solidshapes.js lays it
 * out; solidplay-plan.js holds its places, sizes and seconds). One plain page,
 * a low stand, a girl, and one solid at a time:
 *
 *   it floats in alone, big, and turns, so it is seen not to be flat;
 *   the real thing comes to stand beside it, just as big and the same way up,
 *   and a see-through copy of the solid glides over and fits round it;
 *   then what makes it that solid is shown on the solid itself (six faces
 *   light and count, a cube is pulled long, a ball rolls and bounces, a round
 *   top and a round bottom light, a base and a point), and the girl uses the
 *   thing.
 *
 * Every thing is built from its solid's own measures, so the copy fits it
 * exactly. Everything moves on the step's own clock (lesson-seconds.js), at
 * the seconds of the language being heard: every headset shows the same
 * moment, and Pause holds it.
 */

import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { ACTS, CUES, KINDS, SOLIDS, SPOT, STAND } from './solidplay-plan.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2, QUARTER = Math.PI / 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.3) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** Past the end and back: a thing that pops up and settles. */
const backOut = (k) => { const c = clamp01(k) - 1; return 1 + c * c * (2.7 * c + 1.7); };
const hump = (k) => (k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI));

const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
const V = new THREE.Vector3(), P = new THREE.Vector3();
const E = new THREE.Euler(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
const eulerQ = (x, y, z = 0, order = 'XYZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, order));

/** One mesh of plain colours. */
function solid(parts, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** One mesh whose whole colour can be changed: the parts are white, a little darker below, and `material.color` dyes them. */
function dyed(parts, material) {
  const mesh = new THREE.Mesh(mergeParts(parts.map((p) => ({ color: '#ffffff', shade: [0.8, 1.04], ...p }))), material);
  mesh.userData.castShadow = true;
  mesh.userData.receiveShadow = false;
  return mesh;
}
const dye = (color) => new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });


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

/** A round of soft light (on a dark page) or of soft colour (on a pale one). */
function glow(color, { add = true } = {}) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: softDot(), color, transparent: true, depthWrite: false, fog: false, toneMapped: false,
    blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
  }));
  s.userData.castShadow = false;
  s.visible = false;
  return s;
}
/** Show a glow at a place, this big and this strong. */
function shine(s, x, y, z, size, strength) {
  s.visible = strength > 0.002 && size > 0.002;
  s.position.set(x, y, z);
  s.scale.set(size, size, 1);
  s.material.opacity = clamp01(strength);
}


/* ----------------------------------------------------------- the child -- */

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
/** Where open eyes look: -1 is the picture's left, 1 its right; `up` likewise. */
function gaze(who, side = 0, up = 0) {
  const e = who.face.open;
  e.userData.middles.position.set(side * e.userData.reach, up * e.userData.reach * 0.8, 0);
}

/**
 * A child, made like a soft toy: a big round head with a kind face, a small
 * body in a frock, two arms that turn at the shoulder. About 1.05 m
 * tall before `size`. Its group's place is the ground under
 * its feet; it faces the child.
 */
function child({ girl, skin, hair, size, seed }) {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const cloth = dye('#ffffff'), trim = dye('#ffffff');

  // Legs and shoes.
  body.add(solid([-1, 1].flatMap((s) => [
    { geometry: new THREE.CapsuleGeometry(0.043, 0.13, 4, 10), matrix: place(s * 0.062, 0.145, 0), color: girl ? skin : '#fff6e6', shade: [0.86, 1.02] },
    { geometry: new THREE.SphereGeometry(0.062, 14, 10), matrix: place(s * 0.064, 0.04, 0.028, { sy: 0.62, sz: 1.45 }), color: girl ? '#d4335c' : '#8a5230' },
  ])));

  // Clothes: a frock, or a kurta.
  const top = girl ? [
    { geometry: new THREE.CylinderGeometry(0.092, 0.228, 0.31, 28), matrix: place(0, 0.365, 0) },
    { geometry: new THREE.CylinderGeometry(0.102, 0.092, 0.09, 22), matrix: place(0, 0.553, 0) },
    { geometry: new THREE.SphereGeometry(0.104, 18, 10), matrix: place(0, 0.588, 0, { sy: 0.42 }) },
  ] : [
    { geometry: new THREE.CylinderGeometry(0.098, 0.158, 0.37, 24), matrix: place(0, 0.405, 0) },
    { geometry: new THREE.SphereGeometry(0.1, 18, 10), matrix: place(0, 0.586, 0, { sy: 0.44 }) },
  ];
  body.add(dyed(top, cloth));
  const edge = girl ? [
    { geometry: new THREE.CylinderGeometry(0.222, 0.232, 0.045, 28, 1, true), matrix: place(0, 0.232, 0) },
    { geometry: new THREE.CylinderGeometry(0.097, 0.097, 0.03, 22, 1, true), matrix: place(0, 0.515, 0) },
  ] : [
    { geometry: new THREE.CylinderGeometry(0.155, 0.161, 0.04, 24, 1, true), matrix: place(0, 0.24, 0) },
    { geometry: new THREE.BoxGeometry(0.026, 0.17, 0.012), matrix: place(0, 0.5, 0.113, { rx: -0.16 }) },
    ...[0, 1, 2].map((i) => ({ geometry: new THREE.SphereGeometry(0.013, 8, 6), matrix: place(0, 0.45 + i * 0.05, 0.127 - i * 0.008) })),
  ];
  body.add(dyed(edge.map((p) => ({ shade: [0.95, 1.04], ...p })), trim));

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
  if (girl) {
    // A parting, two bunches high at the sides, a red ribbon on each.
    for (const s of [-1, 1]) {
      locks.push({ geometry: new THREE.SphereGeometry(0.075, 14, 10), matrix: place(s * 0.085, 0.115, 0.118, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }), color: hair, shade: [0.95, 1.5] });
      locks.push({ geometry: new THREE.SphereGeometry(0.082, 16, 12), matrix: place(s * 0.232, 0.085, -0.03, { sy: 1.25, rz: s * 0.42 }), color: hair, shade: [0.85, 1.5] });
      locks.push({ geometry: new THREE.SphereGeometry(0.036, 10, 8), matrix: place(s * 0.178, 0.132, -0.02, { sx: 0.7 }), color: '#ff3b5c' });
      locks.push({ geometry: new THREE.ConeGeometry(0.03, 0.07, 8), matrix: place(s * 0.17, 0.178, -0.02, { rz: s * 0.5 }), color: '#ff3b5c' });
      locks.push({ geometry: new THREE.ConeGeometry(0.03, 0.07, 8), matrix: place(s * 0.21, 0.165, -0.02, { rz: -s * 0.9 }), color: '#ff3b5c' });
    }
  } else {
    // Short hair, brushed to one side, a tuft at the crown.
    locks.push({ geometry: new THREE.SphereGeometry(0.1, 16, 10), matrix: place(-0.035, 0.125, 0.105, { sx: 1.5, sy: 0.55, sz: 0.55, rz: 0.22 }), color: hair, shade: [0.95, 1.5] });
    locks.push({ geometry: new THREE.ConeGeometry(0.035, 0.08, 8), matrix: place(0.03, 0.205, -0.02, { rz: -0.5 }), color: hair, shade: [1, 1.5] });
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

  const who = { group: g, body, head, face: f, arms, hands, cloth, trim, skull, size, seed, girl };
  look(who, 'open', 'smile');
  return who;
}

/** A child at rest: standing, facing the child, arms down. Each act then moves what it needs. */
function rest(who) {
  who.group.rotation.set(0, 0, 0);
  who.group.scale.setScalar(who.size);
  who.group.visible = true;
  who.body.position.set(0, 0, 0);
  who.body.rotation.set(0, 0, 0);
  who.body.scale.set(1, 1, 1);
  who.head.rotation.set(0, 0, 0);
  who.arms.forEach((a, i) => { a.rotation.set(0, 0, (i ? 1 : -1) * 0.22); });
  gaze(who, 0, 0);
}
/** An arm lifted out to the side by `out` (0 down, 1.57 level, 3 up), the hand brought `forward` towards the child. */
function armPose(who, i, out, forward = 0) {
  V.set((i ? 1 : -1) * Math.sin(out), -Math.cos(out), forward).normalize();
  who.arms[i].quaternion.setFromUnitVectors(DOWN, V);
}
/** Point an arm at a place on the stand (the hand goes there if it is within reach). */
function armTo(who, i, x, y, z) {
  const arm = who.arms[i];
  V.set(x, y, z).sub(who.group.position).applyAxisAngle(UP, -who.group.rotation.y).divideScalar(who.size);
  V.sub(who.body.position).sub(arm.position).normalize();
  arm.quaternion.setFromUnitVectors(DOWN, V);
}

/* ---------------------------------------------------------- the solids -- */

const LIT = '#ffe45c';

/** Paint for a solid or a thing: smooth, a little shiny, coloured by its points. */
let paintStuff = null;
const paint = () => (paintStuff ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0, toneMapped: false }));
function painted(parts) {
  const mesh = new THREE.Mesh(mergeParts(parts), paint());
  mesh.userData.castShadow = true;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** A box with its edges softened by `r`, about its own middle. */
function softBox(w, h, d, r = 0.035, n = 5) {
  const geometry = new THREE.BoxGeometry(w, h, d, n * 2, n * 2, n * 2);
  const p = geometry.getAttribute('position'), normal = geometry.getAttribute('normal');
  const half = [w / 2, h / 2, d / 2];
  for (let i = 0; i < p.count; i += 1) {
    const at = [p.getX(i), p.getY(i), p.getZ(i)];
    // The rows of points are drawn towards the edges, where the rounding is.
    const grid = at.map((v, k) => {
      const u = Math.round((v / half[k]) * n);
      if (Math.abs(u) === n) return Math.sign(u) * half[k];
      return Math.sign(u) * (half[k] - r + (Math.abs(u) - 1) / (n - 1) * r) * (u ? 1 : 0);
    });
    const inner = grid.map((v, k) => Math.max(-half[k] + r, Math.min(half[k] - r, v)));
    V.set(grid[0] - inner[0], grid[1] - inner[1], grid[2] - inner[2]).normalize();
    p.setXYZ(i, inner[0] + V.x * r, inner[1] + V.y * r, inner[2] + V.z * r);
    normal.setXYZ(i, V.x, V.y, V.z);
  }
  return geometry;
}
/** A turned solid with softened rims, about its middle: a cylinder, or a cone if its top is a point. */
function turned(r, h, tip = false, soft = 0.025) {
  const y = h / 2;
  const pts = tip
    ? [[0, -y], [r - soft, -y], [r - soft * 0.2, -y + soft * 0.45], [r - soft * 0.35, -y + soft * 1.3], [0.018, y - 0.03], [0.009, y - 0.006], [0, y]]
    : [[0, -y], [r - soft, -y], [r - soft * 0.3, -y + soft * 0.3], [r, -y + soft], [r, y - soft], [r - soft * 0.3, y - soft * 0.3], [r - soft, y], [0, y]];
  // Each face is turned by itself, so a flat end stays flat and a side stays smooth.
  const geometries = [];
  for (let i = 0; i < pts.length - 1; i += 1) geometries.push(new THREE.LatheGeometry([pts[i], pts[i + 1]].map(([a, b]) => new THREE.Vector2(a, b)), 56));
  return geometries;
}
/** The bare outside of a solid as geometries, about its middle. */
function outside(kind) {
  const s = SOLIDS[kind];
  if (kind === 'cube' || kind === 'cuboid') return [softBox(s.w, s.h, s.d)];
  if (kind === 'sphere') return [new THREE.SphereGeometry(s.r, 48, 32)];
  return turned(s.r, s.h, kind === 'cone');
}

/** A flat sticker's place on each face of a cube of half-width `h`: face 1 in front, opposite faces adding up to seven, as on a dice. */
const FACES = [
  [0, 0, 0], [0, QUARTER, 0], [-QUARTER, 0, 0], [QUARTER, 0, 0], [0, -QUARTER, 0], [0, Math.PI, 0],
].map(([x, y, z]) => eulerQ(x, y, z));
/** The turn that brings each face to the front. */
const FRONT = FACES.map((q) => q.clone().invert());
const onFace = (i, h, x = 0, y = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, h).applyQuaternion(FACES[i]), FACES[i], new THREE.Vector3(1, 1, 1));

/** A square with a number on it, which lights a face of the cube. */
function numberPlate(n, size, ink) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = LIT;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 20;
  ctx.strokeRect(10, 10, 236, 236);
  ctx.fillStyle = ink;
  ctx.font = '800 190px "Trebuchet MS", Verdana, system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(n), 128, 138);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map, roughness: 0.6, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.18, toneMapped: false }));
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  return mesh;
}
/** A round of light that lies on a round end. */
function litDisc(r) {
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshStandardMaterial({ color: LIT, emissive: LIT, emissiveIntensity: 0.25, roughness: 0.6, toneMapped: false }));
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  return mesh;
}

/** A solid alone, with the parts of it that can light. */
function makeSolid(kind) {
  const s = SOLIDS[kind], group = new THREE.Group();
  group.add(painted(outside(kind).map((geometry) => ({ geometry, color: s.color }))));
  const it = { group, kind };
  if (kind === 'cube') {
    it.plates = FACES.map((q, i) => {
      const m = numberPlate(i + 1, s.w * 0.86, s.color);
      m.position.set(0, 0, s.w / 2 + 0.004).applyQuaternion(q);
      m.quaternion.copy(q);
      group.add(m);
      return m;
    });
  }
  if (kind === 'cylinder' || kind === 'cone') {
    it.foot = litDisc(s.r * 0.88);
    it.foot.position.y = -s.h / 2 - 0.004; it.foot.rotation.x = QUARTER;
    group.add(it.foot);
  }
  if (kind === 'cylinder') {
    it.head = litDisc(s.r * 0.88);
    it.head.position.y = s.h / 2 + 0.004; it.head.rotation.x = -QUARTER;
    group.add(it.head);
  }
  if (kind === 'sphere') {
    // Two pale seams, so that it is seen to turn, and a slice of light that goes all the way round it.
    const seam = (rx, ry) => ({ geometry: new THREE.TorusGeometry(s.r, 0.007, 6, 72), matrix: place(0, 0, 0, { rx, ry }), color: '#ffc45a' });
    group.add(painted([seam(0, 0), seam(0, QUARTER), seam(QUARTER, 0)]));
    it.sweep = new THREE.Mesh(new THREE.SphereGeometry(s.r * 1.008, 16, 32, 0, 0.8), new THREE.MeshBasicMaterial({ color: '#fff6b8', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    it.sweep.userData.castShadow = false; it.sweep.userData.receiveShadow = false;
    group.add(it.sweep);
  }
  return it;
}

/** The see-through copy: a clear skin of the solid's colour with a bold edge all round it. */
function makeGhost(kind) {
  const s = SOLIDS[kind], group = new THREE.Group();
  const geometry = mergeParts(outside(kind).map((g) => ({ geometry: g, color: '#ffffff' })));
  const skin = (color, side, opacity, order) => {
    const m = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, side, transparent: true, opacity, depthWrite: false, toneMapped: false }));
    m.renderOrder = order;
    m.userData.castShadow = false; m.userData.receiveShadow = false;
    return m;
  };
  const rim = skin(s.color, THREE.BackSide, 1, 3), film = skin(s.color, THREE.FrontSide, 0.1, 6);
  rim.scale.setScalar(1.065); film.scale.setScalar(1.012);
  group.add(rim, film);
  return { group, /** `k` how much of it is seen; `on` 0 in the air, where it is clear right through, 1 round the thing, where its edge is bold. */
    show(k, on = 1) { group.visible = k > 0.01; rim.material.opacity = k * lerp(0.3, 1, on); film.material.opacity = k * lerp(0.28, 0.1, on); } };
}

/* ---------------------------------------------------------- the things -- */

const THINGS = {
  cube(group, s) {
    const parts = [{ geometry: softBox(s.w, s.h, s.d, 0.07), color: '#fbfbff' }];
    const q = s.w * 0.25;
    const DOTS = { 1: [[0, 0]], 2: [[-1, 1], [1, -1]], 3: [[-1, 1], [0, 0], [1, -1]], 4: [[-1, 1], [1, 1], [-1, -1], [1, -1]], 5: [[-1, 1], [1, 1], [-1, -1], [1, -1], [0, 0]], 6: [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]] };
    for (let n = 1; n <= 6; n += 1) for (const [x, y] of DOTS[n]) {
      parts.push({ geometry: new THREE.CircleGeometry(s.w * (n === 1 ? 0.13 : 0.092), 26), matrix: onFace(n - 1, s.w / 2 + 0.003, x * q, y * q), color: n === 1 ? '#d92b2b' : '#23202b' });
    }
    group.add(painted(parts));
  },
  cuboid(group, s) {
    const PAPER = '#ff7fae', RIBBON = '#ffd02e', lidH = 0.17;
    const wrap = (h, y, w = s.w) => [
      { geometry: softBox(w, h, s.d, 0.02), matrix: place(0, y, 0), color: PAPER },
      { geometry: softBox(0.13, h + 0.006, s.d + 0.012, 0.01), matrix: place(0, y, 0), color: RIBBON },
      { geometry: softBox(w + 0.012, h + 0.006, 0.11, 0.01), matrix: place(0, y, 0), color: RIBBON },
    ];
    const bodyH = s.h - lidH, parts = wrap(bodyH, -lidH / 2);
    for (const x of [-0.42, -0.2, 0.2, 0.42]) for (const y of [-0.13, 0.09]) {
      const cy = y - lidH / 2 + 0.02;
      parts.push({ geometry: new THREE.CircleGeometry(0.035, 18), matrix: place(x + (y > 0 ? 0.06 : -0.03) * Math.sign(-x), cy, s.d / 2 + 0.003), color: '#ffffff' });
    }
    group.add(painted(parts));
    // What is under the lid: the inside, full of light.
    const inside = litDisc(1);
    inside.geometry.dispose(); inside.geometry = new THREE.PlaneGeometry(s.w - 0.1, s.d - 0.1);
    inside.rotation.x = -QUARTER; inside.position.y = s.h / 2 - lidH + 0.006;
    group.add(inside);
    const lid = new THREE.Group();
    const top = s.h / 2;
    lid.add(painted([
      ...wrap(lidH, top - lidH / 2),
      { geometry: new THREE.BoxGeometry(s.w - 0.02, 0.014, s.d + 0.008), matrix: place(0, top - lidH + 0.006, 0), color: '#e55b90' },
      ...[-1, 1].flatMap((k) => [
        { geometry: new THREE.TorusGeometry(0.085, 0.03, 10, 24), matrix: place(k * 0.105, top + 0.075, 0, { rz: k * 0.5, sx: 1.25, sz: 1.7 }), color: RIBBON, shade: [0.86, 1.08] },
        { geometry: softBox(0.17, 0.02, 0.075, 0.008), matrix: place(k * 0.13, top + 0.02, 0.1, { ry: -k * 0.7 }), color: '#f5bb12' },
      ]),
      { geometry: new THREE.SphereGeometry(0.05, 16, 12), matrix: place(0, top + 0.05, 0), color: '#f5bb12' },
    ]));
    group.add(lid);
    return { lid };
  },
  sphere(group, s) {
    const COLOURS = ['#e5383b', '#ffffff', '#1f8fe0', '#ffffff', '#2bb673', '#ffffff'];
    const parts = COLOURS.map((color, i) => ({ geometry: new THREE.SphereGeometry(s.r, 10, 32, i / 6 * TAU, TAU / 6), color }));
    for (const k of [-1, 1]) parts.push({ geometry: new THREE.SphereGeometry(s.r * 1.004, 32, 6, 0, TAU, 0, 0.26), matrix: place(0, 0, 0, { rx: k < 0 ? Math.PI : 0 }), color: '#ffd02e' });
    group.add(painted(parts));
  },
  cylinder(group, s) {
    const y = s.h / 2, parts = [
      { geometry: new THREE.CylinderGeometry(s.r * 0.975, s.r * 0.975, s.h - 0.02, 48, 1, true), color: '#e5383b', shade: [0.9, 1.05] },
    ];
    for (const k of [-1, 1]) {
      parts.push({ geometry: new THREE.CylinderGeometry(s.r, s.r, 0.12, 48, 1, true), matrix: place(0, k * (y - 0.06), 0), color: '#2456c9' });
      parts.push({ geometry: new THREE.RingGeometry(s.r * 0.9, s.r, 48), matrix: place(0, k * y, 0, { rx: -k * QUARTER }), color: '#2456c9' });
      parts.push({ geometry: new THREE.RingGeometry(s.r * 0.97, s.r, 48), matrix: place(0, k * (y - 0.12), 0, { rx: k * QUARTER }), color: '#2456c9' });
      parts.push({ geometry: new THREE.CircleGeometry(s.r * 0.905, 48), matrix: place(0, k * (y - 0.002), 0, { rx: -k * QUARTER }), color: '#fff4dc' });
    }
    // The cords that go up and down between the hoops.
    const N = 9, r = s.r * 0.995;
    for (let i = 0; i < N; i += 1) for (const half of [0, 1]) {
      const a = (i + half * 0.5) / N * TAU, b = (i + 0.5 + half * 0.5) / N * TAU, m = (a + b) / 2;
      const at = (angle, high, out = r) => [Math.sin(angle) * out, high, Math.cos(angle) * out];
      const up = y - 0.12, from = half ? up : -up;
      parts.push(rod(at(a, from), at(m, 0), 0.012, '#ffd02e', 6), rod(at(m, 0), at(b, -from), 0.012, '#ffd02e', 6));
    }
    group.add(painted(parts));
  },
  cone(group, s) {
    const at = (y0, y1, color, grow = 1) => {
      const r = (y) => s.r * (s.h / 2 - y) / s.h * grow;
      return { geometry: new THREE.CylinderGeometry(r(y1), r(y0), y1 - y0, 48, 1, true), matrix: place(0, (y0 + y1) / 2, 0), color };
    };
    const y = s.h / 2, parts = [];
    const bands = ['#ff4f93', '#ffd02e', '#22b8d8', '#ff4f93', '#ffd02e', '#22b8d8', '#ff4f93'];
    bands.forEach((color, i) => parts.push(at(-y + i / bands.length * s.h, -y + (i + 1) / bands.length * s.h - (i === bands.length - 1 ? 0.004 : 0), color)));
    // White dots round the wide bands.
    for (const [band, n] of [[0, 14], [1, 12], [2, 10], [3, 8]]) {
      const yy = -y + (band + 0.5) / bands.length * s.h, rr = s.r * (y - yy) / s.h + 0.003, lean = Math.atan(s.r / s.h);
      for (let i = 0; i < n; i += 1) {
        const a = (i + (band % 2) / 2) / n * TAU;
        const m = new THREE.Matrix4().makeRotationY(a).multiply(place(0, yy, rr, { rx: -lean }));
        parts.push({ geometry: new THREE.CircleGeometry(0.032, 16), matrix: m, color: '#ffffff' });
      }
    }
    parts.push({ geometry: new THREE.CircleGeometry(s.r * 0.99, 48), matrix: place(0, -y + 0.004, 0, { rx: QUARTER }), color: '#ffc9dd' });
    parts.push({ geometry: new THREE.SphereGeometry(0.07, 20, 14), matrix: place(0, y - 0.01, 0), color: '#ffffff', shade: [0.88, 1.05] });
    for (let i = 0; i < 26; i += 1) {
      const v = 1 - 2 * (i + 0.5) / 26, a = i * 2.4, w = Math.sqrt(1 - v * v);
      parts.push({ geometry: new THREE.SphereGeometry(0.026, 8, 6), matrix: place(Math.cos(a) * w * 0.062, y - 0.01 + v * 0.062, Math.sin(a) * w * 0.062), color: i % 3 ? '#ffffff' : '#fff0a8' });
    }
    group.add(painted(parts));
  },
};
function makeThing(kind) {
  const group = new THREE.Group();
  return { group, kind, ...(THINGS[kind](group, SOLIDS[kind]) ?? {}) };
}

/* ------------------------------------------------------------ the play -- */

/** How each solid is held for the child to see that it is not flat: tipped forward, turned a little. */
const HELD = { cube: [0.36, 0.36], cuboid: [0.36, 0.26], sphere: [0.3, 0.3], cylinder: [0.42, 0], cone: [0.16, 0] };

/** How much bigger each is while it has the stand to itself: all come out about a third of the picture tall. */
const ALONE = { cube: 1.07, cuboid: 1.27, sphere: 1.24, cylinder: 1.08, cone: 1.2 };

/** How far the solid's lowest point is under its middle when it is held so. */
const SINK = Object.fromEntries(KINDS.map((kind) => {
  const s = SOLIDS[kind], [p, y] = HELD[kind];
  if (s.w) return [kind, (s.h * Math.cos(p) + (s.d * Math.cos(y) + s.w * Math.sin(y)) * Math.sin(p)) / 2];
  if (kind === 'sphere') return [kind, s.r];
  return [kind, s.h / 2 * Math.cos(p) + s.r * Math.sin(p)];
}));

/** The language the class is hearing: the narrator's clip says so, on a headset too. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}

AFRAME.registerComponent('solidplay', {
  schema: {
    /** The things' names in solid letters: "kind,TEXT,x,height; …". */
    labels: { type: 'string', default: '' },
  },

  init() {
    const root = this.root = new THREE.Group();
    this.el.setObject3D('mesh', root);

    // The stand: a low oval, pale as paper.
    const lip = [[0, 0], [0.985, 0], [0.985, STAND.top - 0.09], [1, STAND.top - 0.075], [1, STAND.top - 0.018], [0.992, STAND.top - 0.004], [0.98, STAND.top], [0, STAND.top]];
    const stand = new THREE.Mesh(mergeParts(lip.slice(1).map((b, i) => ({
      geometry: new THREE.LatheGeometry([lip[i], b].map(([x, y]) => new THREE.Vector2(x, y)), 72),
      matrix: place(0, 0, STAND.z, { sx: STAND.wide, sz: STAND.deep }), color: i < 2 ? '#dcbf90' : '#eedfc2',
    }))), paint());
    stand.userData.castShadow = false; stand.userData.receiveShadow = true;
    root.add(stand);

    // The pale round of light behind.
    for (const [r, color, z] of [[2.55, '#e6f3fb', -3.75], [2.3, '#fffbef', -3.72]]) {
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 72), new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false }));
      m.position.set(0, 1.32, z);
      m.userData.castShadow = false; m.userData.receiveShadow = false;
      root.add(m);
    }

    this.solids = {}; this.ghosts = {}; this.things = {};
    for (const kind of KINDS) {
      root.add((this.solids[kind] = makeSolid(kind)).group);
      root.add((this.things[kind] = makeThing(kind)).group);
      root.add((this.ghosts[kind] = makeGhost(kind)).group);
    }

    const girl = this.girl = child({ girl: true, skin: '#d99a6c', hair: '#2b1a14', size: 1.27, seed: 1 });
    girl.cloth.color.set('#12b3ae'); girl.trim.color.set('#fff3d0');
    root.add(girl.group);
    this.sticks = girl.hands.map((hand) => {
      const m = painted([
        rod([0, 0.05, 0], [0, -0.26, 0], 0.013, '#c98a45', 10),
        { geometry: new THREE.SphereGeometry(0.03, 14, 10), matrix: place(0, -0.27, 0), color: '#fff4dc' },
      ]);
      hand.add(m);
      return m;
    });

    this.light = glow('#ffe566', { add: false });
    this.spark = glow('#fff0a0', { add: false });
    this.light.renderOrder = -2;
    root.add(this.light, this.spark);
    // A star with four points, for the tip of the cone.
    const star = new THREE.Shape();
    for (let i = 0; i < 8; i += 1) { const a = i / 8 * TAU, r = i % 2 ? 0.032 : 0.15; star[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
    this.star = new THREE.Mesh(new THREE.ShapeGeometry(star), new THREE.MeshBasicMaterial({ color: '#ffc400', toneMapped: false, side: THREE.DoubleSide }));
    this.star.userData.castShadow = false;
    root.add(this.star);

    // The things' names, standing on the front of the stand.
    this.labels = Object.fromEntries(KINDS.map((k) => [k, []]));
    for (const one of this.data.labels.split(';').map((x) => x.trim()).filter(Boolean)) {
      const [kind, char, x, height] = one.split(',');
      const holder = document.createElement('a-entity');
      holder.setAttribute('position', `${x} ${STAND.top} -1.78`);
      holder.setAttribute('letter3d', { char, height: Number(height), depth: 0.025, drop: 0, color: '#3a3350', float: false, shadow: false, spacing: 0.07 });
      holder.object3D.visible = false;
      this.el.appendChild(holder);
      this.labels[kind].push(holder);
    }
  },

  tick() {
    for (let o = this.el.object3D; o; o = o.parent) if (!o.visible) return;
    const act = ACTS[Math.max(0, Math.min(ACTS.length - 1, stepNumber() - 1))];
    const cue = CUES[act][spoken()] ?? CUES[act].en;
    this.pose(act, cue, stepSeconds(), lessonSeconds());
  },

  /** Everything where it is `t` seconds into an act. */
  pose(act, cue, t, T) {
    const { girl } = this;
    for (const kind of KINDS) {
      this.solids[kind].group.visible = false;
      this.things[kind].group.visible = false;
      this.ghosts[kind].show(0);
      this.label(kind, 0);
    }
    this.light.visible = false; this.spark.visible = false; this.star.visible = false;
    this.sticks.forEach((m) => { m.visible = false; });
    this.unlight();
    rest(girl);
    look(girl, (T + 2.1) % 3.7 < 0.13 ? 'shut' : 'open', 'smile');
    if (act === 'hello') this.hello(cue, t, T);
    else if (act === 'bye') this.bye(cue, t, T);
    else this.teach(act, cue, t, T);
  },

  unlight() {
    const { cube, sphere, cylinder, cone } = this.solids;
    cube.plates.forEach((m) => { m.visible = false; });
    sphere.sweep.material.opacity = 0; sphere.sweep.visible = false;
    cylinder.head.visible = false; cylinder.foot.visible = false; cone.foot.visible = false;
    this.things.cuboid.lid.position.y = 0;
  },

  label(kind, k) {
    for (const el of this.labels[kind]) { el.object3D.visible = k > 0.01; el.object3D.scale.setScalar(Math.max(0.001, k)); }
  },

  /** Put a solid or a thing somewhere, this big, turned so. */
  put(it, x, y, z, size, q) {
    it.group.visible = size > 0.002;
    it.group.position.set(x, y, z);
    it.group.scale.setScalar(Math.max(0.001, size));
    it.group.quaternion.copy(q);
  },

  wave(i, much, T) { armPose(this.girl, i, 0.22 + much * (2.0 + 0.28 * Math.sin(T * 7)), 0.3 * much); },
  cheer(much, T) { this.girl.arms.forEach((a, i) => armPose(this.girl, i, 0.22 + much * (2.1 + 0.2 * Math.sin(T * 8 + i * 2)), 0.25 * much)); this.girl.body.position.y = 0.05 * much * Math.abs(Math.sin(T * 4.2)); },

  /** The five float in; the girl takes the cube in her hands and turns it. */
  hello(cue, t, T) {
    const { girl } = this;
    const z = -2.2;
    girl.group.position.set(0, STAND.top, z);
    const PLACE = { cuboid: [-1.48, 1.0], sphere: [-0.88, 1.44], cube: [-0.62, 0.78], cylinder: [0.74, 0.96], cone: [1.44, 1.36] };
    const hold = ramp(t, cue.hold - 0.55, cue.hold + 0.35);
    ['cuboid', 'sphere', 'cube', 'cylinder', 'cone'].forEach((kind, i) => {
      const k = backOut((t - 0.25 - i * 0.24) / 0.6);
      const [x, y] = PLACE[kind];
      const bob = 0.03 * Math.sin(T * 1.5 + i * 1.3);
      const [pitch] = HELD[kind];
      const spin = T * 0.7 + i;
      const q = kind === 'cube' || kind === 'cuboid' || kind === 'sphere' ? eulerQ(pitch, spin) : eulerQ(pitch + 0.4 * Math.sin(spin * 1.3), 0, 0.3 * Math.sin(spin));
      if (kind !== 'cube') { this.put(this.solids[kind], x, y + bob, z + 0.05, 0.52 * k, q); return; }
      // Into her hands: it turns over and over between them.
      const hands = [0, STAND.top + 0.385 * girl.size, z + 0.34];
      const turn = eulerQ((t - cue.hold) * 1.5, 0, 0);
      q.slerp(turn, hold);
      this.put(this.solids.cube, lerp(x, hands[0], hold), lerp(y + bob, hands[1], hold), lerp(z + 0.25, hands[2], hold), lerp(0.5, 0.41, hold) * k, q);
      const half = 0.18;
      const reach = ramp(t, cue.hold - 0.9, cue.hold - 0.3);
      const c = this.solids.cube.group.position;
      if (reach > 0) for (const a of [0, 1]) {
        const s = a ? 1 : -1;
        V.copy(DOWN).applyQuaternion(girl.arms[a].quaternion);
        const from = girl.arms[a].quaternion.clone();
        armTo(girl, a, c.x * 0.6 + s * (half + 0.03), c.y - 0.02, c.z - 0.03);
        girl.arms[a].quaternion.copy(from.slerp(girl.arms[a].quaternion.clone(), reach));
      }
      gaze(girl, -0.6 * reach * (1 - hold), -0.8 * reach);
      girl.head.rotation.x = 0.16 * hold;
      girl.head.rotation.y = -0.25 * reach * (1 - hold);
    });
    const hi = during(t, 0.3, cue.hold - 1.1, 0.4);
    if (hi > 0) { this.wave(1, hi, T); look(girl, 'open', 'laugh'); }
    if (t > cue.hold + 0.3) look(girl, (T + 2.1) % 3.7 < 0.13 ? 'shut' : 'open', 'laugh');
    girl.body.position.y = 0.02 * Math.abs(Math.sin(T * 3)) * hi;
  },

  /** One solid, its thing, and what makes it that solid. */
  teach(kind, cue, t, T) {
    const { girl } = this;
    const solid = this.solids[kind], thing = this.things[kind], ghost = this.ghosts[kind];
    const third = cue.three ?? cue.top ?? cue.base;
    const [pitch, yaw] = HELD[kind];
    const z = SPOT.z, bob = 0.014 * Math.sin(T * 1.7);
    const floor = STAND.top + 0.09;
    const comes = cue.two - 0.1, leaves = cue.two + 0.45, lands = Math.min(cue.two + 1.15, third - 0.25);

    /* The solid: alone and big in the middle, turning; then to the left, still. */
    const aside = ramp(t, cue.two - 0.55, cue.two + 0.1);
    const S = { x: lerp(SPOT.alone, SPOT.solid, aside), size: lerp(ALONE[kind], 1, aside) * backOut((t - 0.05) / 0.6), pitch, yaw, roll: 0, turn: null };
    const left = Math.max(0, leaves - t), going = left * left / (left + 0.4);
    if (kind === 'cube' || kind === 'cuboid' || kind === 'sphere') S.yaw = yaw - 1.0 * going;
    else { S.pitch = pitch - (kind === 'cone' ? 0.7 : 0.75) * Math.sin(Math.min(1, going / 1.5) * Math.PI) * smooth(going * 2); S.roll = 0.3 * Math.sin(going * 2.4) * smooth(going * 2); }
    S.y = floor + SINK[kind] * lerp(ALONE[kind], 1, aside) + bob;

    /* The thing: it drops in beside the solid, just as big and the same way up. */
    const inn = (t - comes) / 0.6;
    const B = { x: SPOT.thing, y: floor + SINK[kind] + bob + 0.3 * (1 - smooth(inn)), z, size: backOut(inn) * (inn > 0 ? 1 : 0), pitch, yaw, roll: 0, turn: null };

    girl.group.position.set(SPOT.child, STAND.top, z - 0.02);
    girl.group.rotation.y = -0.3;
    girl.head.rotation.y = -0.15;
    gaze(girl, -0.7, 0.1);
    // She shows the solid with an open hand while it is named, then claps her eyes on the thing.
    const shows = during(t, 0.35, cue.two - 0.1, 0.35);
    if (shows > 0) armPose(girl, 0, 0.22 + 1.2 * shows, 0.5 * shows);

    let named = ramp(t, cue.two + 0.1, cue.two + 0.4);
    let fades = 1 - ramp(t, third - 0.05, third + 0.4);
    this[kind](cue, t, T, S, B, { solid, thing, girl });
    named *= S.gone ?? 1;

    const q = S.turn ?? eulerQ(S.pitch, S.yaw, S.roll);
    this.put(solid, S.x, S.y, S.z ?? z, S.size, q);
    if (S.stretch) solid.group.scale.x *= S.stretch;
    const q2 = B.turn ?? eulerQ(B.pitch, B.yaw, B.roll);
    this.put(thing, B.x, B.y, B.z, B.size, q2);
    this.label(kind, named);

    /* The copy: off the solid, through the air, round the thing. */
    const fly = ramp(t, leaves, lands);
    const seen = ramp(t, leaves - 0.05, leaves + 0.12) * fades;
    if (seen > 0.01) {
      ghost.show(seen, ramp(t, lands - 0.3, lands));
      const pop = 1 + 0.05 * hump((t - lands) / 0.45);
      ghost.group.position.set(lerp(S.x, B.x, fly), lerp(S.y, B.y, fly) + 0.1 * hump(fly), z + 0.3 * hump(fly));
      ghost.group.quaternion.copy(q2);
      ghost.group.scale.setScalar(pop);
      shine(this.light, B.x, B.y, z - 0.6, 2.1, 0.95 * ramp(t, lands - 0.1, lands + 0.25) * fades);
    }
    if (t > lands - 0.1 && t < third) look(girl, 'happy', 'laugh');
  },

  /** Six faces light one after another, counted; the dice turns the same number to the front. */
  cube(cue, t, T, S, B, { solid }) {
    const first = cue.three + 0.35, each = 0.82;
    const at = (t - first) / each;
    const n = Math.max(0, Math.min(5, Math.floor(at + 0.35)));
    if (at < -0.35) return;
    const tip = eulerQ(S.pitch, S.yaw);
    // From the face before to this one, in the first part of its time.
    const k = n === 0 ? 1 : smooth((at + 0.35 - n) / 0.5);
    Q.copy(FRONT[Math.max(0, n - 1)]);
    // Two square turns by way of the first face, never cornerwise: a cube turning on its corner would knock the dice.
    if (n === 2 || n === 3 || n === 4) { if (k < 0.5) Q.slerp(FRONT[0], k * 2); else Q.copy(FRONT[0]).slerp(FRONT[n], k * 2 - 1); }
    else Q.slerp(FRONT[n], k);
    const turn = tip.multiply(Q);
    S.turn = turn; B.turn = turn;
    solid.plates.forEach((m, i) => {
      const lit = (at - i + 0.05) / 0.3;
      m.visible = lit > 0;
      m.scale.setScalar(Math.max(0.001, backOut(lit)));
    });
    const { girl } = this;
    const beat = hump(((at + 0.35) % 1));
    if (at < 6) { armPose(girl, 0, 1.25 + 0.3 * beat, 0.6); look(girl, 'open', 'laugh'); } else { this.cheer(ramp(at, 6, 6.4), T); look(girl, 'happy', 'laugh'); }
  },

  /** A cube is pulled long and is the cuboid again; then the lid of the box goes up and comes down. */
  cuboid(cue, t, T, S, B, { thing, girl }) {
    const a = cue.three, s = SOLIDS.cuboid;
    const short = ramp(t, a - 0.3, a + 0.25) * (1 - ramp(t, a + 0.6, a + 1.5));
    S.stretch = lerp(1, s.h / s.w, short) * (1 + 0.07 * hump((t - a - 1.4) / 0.4));
    if (t > a - 0.3 && t < a + 1.9) {
      const wide = ramp(t, a + 0.6, a + 1.5);
      girl.arms.forEach((arm, i) => armPose(girl, i, 0.12 + 1.25 * wide, 1.1 - 0.7 * wide));
      look(girl, 'open', 'laugh');
    }
    const open = ramp(t, a + 1.9, a + 2.5) * (1 - ramp(t, a + 3.2, a + 3.8));
    thing.lid.position.y = 0.27 * open;
    if (open > 0.01) {
      shine(this.light, B.x, B.y + 0.25, SPOT.z - 0.6, 1.9, 0.9 * open);
      look(girl, 'open', 'oh');
    }
    if (t > a + 1.7 && t < a + 4) armTo(girl, 0, B.x + 0.4, B.y + 0.35 + 0.3 * open, SPOT.z + 0.15);
    if (t > a + 3.9) look(girl, 'happy', 'laugh');
  },

  /** Light goes all round the sphere; the girl rolls the ball away, and it bounces back to her three times. */
  sphere(cue, t, T, S, B, { solid, girl }) {
    const a = cue.three;
    const round = (t - a) / 1.3;
    if (round > 0 && round < 1) { solid.sweep.visible = true; solid.sweep.material.opacity = 0.8 * during(round, 0, 1, 0.15); solid.sweep.rotation.y = -2.4 + round * TAU * 1.05; }
    const ready = ramp(t, cue.roll - 0.6, cue.roll - 0.05);
    // The solid makes room; the ball comes down on to the stand by her hand.
    S.x = lerp(S.x, -1.3, ready); S.size = lerp(S.size, 0.62, ready); S.y = lerp(S.y, STAND.top + 0.05 + 0.31, ready);
    const r = SOLIDS.sphere.r * 0.74, HOME = 0.52, FAR = -0.5;
    if (ready <= 0) return;
    B.size = lerp(1, 0.74, ready);
    B.x = lerp(SPOT.thing, HOME, ready); B.y = lerp(B.y, STAND.top + r, ready);
    const roll = clamp01((t - cue.roll) / (cue.bounce - cue.roll));
    if (roll > 0) B.x = lerp(HOME, FAR, 1 - (1 - roll) ** 1.6);
    const HOPS = [[0.6, 0.46], [0.54, 0.36], [0.48, 0.25]];
    let from = cue.bounce, x = FAR;
    const long = HOPS.reduce((sum, h) => sum + h[0], 0);
    for (const [lasts, high] of HOPS) {
      const k = (t - from) / lasts, next = x + (HOME - FAR) * lasts / long;
      if (k > 0) { B.x = lerp(x, next, clamp01(k)); B.y = STAND.top + r + high * 4 * clamp01(k) * (1 - clamp01(k)); }
      from += lasts; x = next;
    }
    B.turn = eulerQ(B.pitch, B.yaw);
    Q.setFromAxisAngle(V.set(0, 0, 1), (HOME - B.x) / r * ready);
    B.turn.premultiply(Q);
    S.gone = 1 - ramp(t, cue.roll - 0.5, cue.roll - 0.1);
    // Her hand pushes it, and waits for it to come back.
    const push = during(t, cue.roll - 0.5, cue.roll + 0.35, 0.2), back = ramp(t, from - 0.45, from - 0.05);
    girl.body.rotation.z = 0.14 * push;
    if (push > 0.05) armTo(girl, 0, lerp(SPOT.child - 0.2, Math.max(B.x + r, 0.86), push), STAND.top + 0.5, SPOT.z + 0.15);
    if (back > 0.05) { armTo(girl, 0, B.x + r + 0.02, B.y + 0.1, SPOT.z + 0.12); }
    if (push < 0.05 && back < 0.05 && t > cue.roll) girl.arms.forEach((arm, i) => armPose(girl, i, 0.9 + 0.12 * Math.sin(T * 8 + i), 0.7));
    look(girl, t > from ? 'happy' : 'open', 'laugh');
    if (t > from) girl.body.position.y = 0.04 * Math.abs(Math.sin((t - from) * 4));
    gaze(girl, -0.8, -0.3);
  },

  /** The round top lights, then the round bottom; then she beats the drum twice. */
  cylinder(cue, t, T, S, B, { solid, girl }) {
    const { top, bottom } = cue;
    S.pitch += 0.5 * ramp(t, top - 0.45, top) * (1 - ramp(t, bottom - 0.6, bottom)) - 1.25 * ramp(t, bottom - 0.6, bottom) * (1 - ramp(t, bottom + 1.0, bottom + 1.6));
    const head = backOut((t - top) / 0.4), foot = backOut((t - bottom) / 0.4);
    solid.head.visible = t > top; solid.head.scale.setScalar(Math.max(0.001, head));
    solid.foot.visible = t > bottom; solid.foot.scale.setScalar(Math.max(0.001, foot));
    const lit = during(t, top, top + 1, 0.3) + during(t, bottom, bottom + 1.1, 0.3);
    if (lit > 0) shine(this.light, S.x, S.y, SPOT.z - 0.7, 1.9, 0.9 * lit);
    if (t < cue.two) return;
    // The drum leans to her for the beating. Till then she holds the sticks up before her; to beat, one is in line with her arm.
    const lean = ramp(t, bottom + 0.9, bottom + 1.5);
    this.sticks.forEach((m, i) => { m.visible = true; m.rotation.x = -2.2 * (i ? 1 : 1 - lean); });
    B.size = Math.min(B.size, lerp(1, 0.8, lean)); B.roll = -0.36 * lean; B.x += 0.03 * lean; B.y -= 0.1 * lean;
    const BEATS = [bottom + 1.95, bottom + 2.6];
    let hit = 0, lift = 0.25 * (1 - ramp(t, BEATS[1], BEATS[1] + 0.1));
    BEATS.forEach((b, i) => { hit = Math.max(hit, hump((t - b) / 0.22)); if (t > b - 0.42 && t < b + 0.12) lift = t < b ? smooth((t - b + 0.42) / 0.26) * (1 - smooth((t - b + 0.12) / 0.12)) : 0; });
    B.y -= 0.035 * hit;
    if (lean > 0.05) {
      V.set(0, SOLIDS.cylinder.h / 2 * B.size, 0).applyEuler(E.set(B.pitch, B.yaw, B.roll));
      const x = B.x + V.x, y = B.y + V.y, zz = SPOT.z + V.z;
      // Her near hand beats, up and away from her face; the other waits at her side.
      armTo(girl, 0, x + 0.12 - 0.04 * lift, y + 0.05 + 0.5 * lift, zz);
      armPose(girl, 1, 0.45, 0.7);
      // No arms up here: a stick would cross her face. She hops for joy.
      if (t > BEATS[1] + 0.35) girl.body.position.y = 0.05 * Math.abs(Math.sin((t - BEATS[1] - 0.35) * 4.2));
      look(girl, t > BEATS[0] ? 'happy' : 'open', 'laugh');
    } else girl.arms.forEach((arm, i) => armPose(girl, i, 0.45, 0.7));
  },

  /** The round base lights, then the point twinkles; and the hat goes on her head. */
  cone(cue, t, T, S, B, { solid, girl }) {
    const { base, tip } = cue;
    S.pitch -= 1.2 * ramp(t, base - 0.6, base) * (1 - ramp(t, tip - 0.55, tip - 0.05));
    solid.foot.visible = t > base; solid.foot.scale.setScalar(Math.max(0.001, backOut((t - base) / 0.4)));
    shine(this.light, S.x, S.y, SPOT.z - 0.7, 1.9, 0.9 * during(t, base, tip - 0.4, 0.3));
    const twinkle = during(t, tip, tip + 1.9, 0.25);
    if (twinkle > 0) {
      V.set(0, SOLIDS.cone.h / 2, 0).applyEuler(E.set(S.pitch, S.yaw, S.roll));
      const k = twinkle * (1 + 0.22 * Math.sin(t * 9));
      this.star.visible = true;
      this.star.position.set(S.x + V.x, S.y + V.y, SPOT.z + V.z + 0.05);
      this.star.scale.setScalar(k); this.star.rotation.z = 0.25 * Math.sin(t * 3);
      shine(this.spark, S.x + V.x, S.y + V.y, SPOT.z + V.z - 0.02, 0.75 * k, 0.9 * twinkle);
    }
    const off = tip + 1.1, fly = ramp(t, off, off + 1.0);
    if (fly <= 0) return;
    S.gone = 1 - ramp(t, off, off + 0.3);
    if (fly >= 1) { this.cheer(ramp(t, off + 1.05, off + 1.5), T); }
    look(girl, fly < 1 ? 'open' : 'happy', 'laugh');
    gaze(girl, -0.5 * (1 - fly), 0.9);
    // On to the top of her head, a little back, following her as she hops.
    girl.group.updateMatrixWorld(true);
    girl.skull.updateWorldMatrix(true, false);
    const size = 0.42;
    P.set(0, 0.125 + SOLIDS.cone.h / 2 * size / girl.size, -0.015);
    girl.skull.localToWorld(P); this.root.worldToLocal(P);
    B.x = lerp(B.x, P.x, fly); B.y = lerp(B.y, P.y, fly) + 0.4 * hump(fly); B.z = lerp(SPOT.z, P.z, fly);
    B.size = lerp(1, size, fly); B.pitch = lerp(B.pitch, 0, fly); B.yaw = fly * TAU;
    S.x = lerp(S.x, -0.35, ramp(t, off + 0.2, off + 1.1));
  },

  /** All five in a row with their things under them; each lights and hops as it is named, then all turn together. */
  bye(cue, t, T) {
    const { girl } = this;
    let now = -1;
    cue.names.forEach((at, i) => { if (t >= at - 0.05) now = i; });
    const all = t - cue.all, turn = ramp(all, 0, 1.5) * TAU;
    KINDS.forEach((kind, i) => {
      const x = -1.65 + i * 0.65, z = SPOT.z + 0.15;
      const said = t - cue.names[i] + 0.05;
      const on = i === now && all < 0 ? smooth(said / 0.15) : smooth(1 - (t - (cue.names[i + 1] ?? cue.all) + 0.05) / 0.25) * (said > 0 && all < 0.3 ? 1 : 0);
      const hop = 0.13 * hump(said / 0.5) + 0.1 * hump(all / 0.8);
      const [pitch, yaw] = HELD[kind];
      const q = eulerQ(pitch, (kind === 'cylinder' || kind === 'cone' ? 0 : yaw) + turn);
      if (kind === 'cylinder' || kind === 'cone') q.multiply(eulerQ(0.7 * Math.sin(turn), 0, 0));
      this.put(this.solids[kind], x, 1.36 + hop + 0.012 * Math.sin(T * 1.6 + i), z, 0.43 * (1 + 0.28 * on), q);
      const size = 0.38;
      this.put(this.things[kind], x, STAND.top + 0.02 + SINK[kind] * size, z + 0.05, size * (1 + 0.1 * on), eulerQ(pitch, yaw + turn));
      if (on > 0.02) shine(this.light, x, 1.36 + hop, z - 0.45, 1.25, on);
    });
    girl.group.position.set(1.72, STAND.top, SPOT.z - 0.05);
    girl.group.rotation.y = -0.25;
    if (all < 0) {
      const x = Math.max(0, now) * 0.63;
      girl.arms.forEach((arm, i) => armPose(girl, i, 0.3, 0.8 + 0.25 * Math.sin(T * 9)));
      gaze(girl, -0.8, 0.3);
      girl.head.rotation.y = -0.3 + 0.12 * x / 2.5;
      look(girl, 'open', 'laugh');
    } else {
      // Both arms straight up, so that neither goes behind the cone.
      const up = ramp(all, 0, 0.35);
      girl.arms.forEach((arm, i) => armPose(girl, i, 0.22 + up * (2.5 + 0.1 * Math.sin(T * 8 + i * 2)), 0.3 * up));
      girl.body.position.y = 0.05 * up * Math.abs(Math.sin(T * 4.2));
      look(girl, 'happy', 'laugh');
    }
  },

  remove() {
    this.root.traverse((o) => {
      if (!o.isMesh && !o.isSprite) return;
      o.geometry?.dispose();
      if (o.material !== paintStuff && o.material !== flatMaterial()) { if (o.material.map !== dotMap) o.material.map?.dispose(); o.material.dispose(); }
    });
    this.el.removeObject3D('mesh');
  },
});
