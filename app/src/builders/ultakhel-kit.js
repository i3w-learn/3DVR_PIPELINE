/**
 * What the "opposites" play (ultakhel.js) is made with: the small sums that
 * time it, the simple shapes, and the one child who acts every word.
 *
 * She is a toy girl in a pink frock. Each hand can be a fist, a flat hand
 * ("all the way up") or a finger and thumb with a tiny gap between them
 * ("small"); her mouth can smile, laugh, or blow.
 *
 * Registers nothing; ultakhel.js uses it.
 */

import { flatMaterial, mergeParts, place } from './terrain.js';

/* --------------------------------------------------------------- sums -- */

export const TAU = Math.PI * 2, HALF = Math.PI / 2;
export const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
export const lerp = (a, b, k) => a + (b - a) * k;
export const ramp = (t, from, to) => smooth((t - from) / Math.max(1e-4, to - from));
export const during = (t, from, to, soft = 0.3) => smooth(Math.min((t - from) / soft, (to - t) / soft));
export const pop = (t, at = 0, long = 0.4) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : (0.2 + 0.8 * smooth(u)) * (1 + 0.16 * Math.sin(Math.PI * u)); };
export const hop = (t, at, high = 0.08, long = 0.5) => { const u = (t - at) / long; return u <= 0 || u >= 1 ? 0 : high * Math.sin(Math.PI * u); };

/* -------------------------------------------------------------- shapes -- */

export const part = (geometry, x, y, z, color, turn, shade) => ({ geometry, matrix: place(x, y, z, turn ?? {}), color, shade });
export const cyl = (rt, rb, h, x, y, z, color, turn, shade, sides = 22) => part(new THREE.CylinderGeometry(rt, rb, h, sides), x, y, z, color, turn, shade);
export const ball = (r, x, y, z, color, turn, shade) => part(new THREE.SphereGeometry(r, 20, 13), x, y, z, color, turn, shade);
export const slab = (w, h, d, x, y, z, color, turn, shade) => part(new THREE.BoxGeometry(w, h, d), x, y, z, color, turn, shade);
export const spun = (outline, x, y, z, color, turn, shade, sides = 32) => part(new THREE.LatheGeometry(outline.map(([r, h]) => new THREE.Vector2(r, h)), sides), x, y, z, color, turn, shade);
export const ring = (R, r, x, y, z, color, turn) => part(new THREE.TorusGeometry(R, r, 7, 28), x, y, z, color, turn);
/** A straight stick between two places. */
export function stick(a, b, r, color, sides = 8) {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), d = to.clone().sub(from);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
  return { geometry: new THREE.CapsuleGeometry(r, d.length(), 3, sides), matrix: new THREE.Matrix4().compose(from.add(to).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)), color };
}
/** A flat board with round corners, `d` thick, its middle at 0. */
export function rounded(w, h, r, d = 0) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -HALF, 0);
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, HALF);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, HALF, Math.PI);
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  if (!d) return new THREE.ShapeGeometry(s, 8);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -d / 2);
  return g;
}

export function made(parts, { material = flatMaterial(), cast = true, take = false } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.userData.castShadow = cast;
  mesh.userData.receiveShadow = take;
  return mesh;
}
/** A flat thing of one colour that no light changes. */
export function flat(geometry, color, opacity = 1) {
  const m = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, toneMapped: false, fog: false, side: THREE.DoubleSide }));
  m.userData.castShadow = false; m.userData.receiveShadow = false;
  return m;
}
export function painted(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  paint(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
let glowMap = null;
/** A soft round light. Unseen until the play turns it on. */
export function glow(color, additive = false) {
  glowMap ??= painted(128, 128, (c) => {
    const soft = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    soft.addColorStop(0, 'rgba(255,255,255,1)'); soft.addColorStop(0.5, 'rgba(255,255,255,0.5)'); soft.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = soft; c.fillRect(0, 0, 128, 128);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
  s.userData.castShadow = false;
  s.visible = false;
  return s;
}


/* ---------------------------------------------------------- the child -- */

const INK = '#2a1a14', SKIN = '#e3a878';
const UP = new THREE.Vector3(0, 1, 0);

function face(head, R, hu) {
  const f = {}, zAt = (x, y) => Math.sqrt(Math.max(0.0001, R * R - x * x - y * y));
  const piece = (parts) => { const m = made(parts, { cast: false }); head.add(m); return m; };
  const ex = 0.35 * R, ey = 0.06 * R, ez = zAt(ex, ey);
  f.open = new THREE.Group();
  f.open.add(made([-1, 1].map((s) => ball(0.19 * R, s * ex, hu + ey, ez - 0.07 * R, '#ffffff', { sz: 0.55 })), { cast: false }));
  f.middles = made([-1, 1].flatMap((s) => [
    ball(0.118 * R, s * ex * 0.97, hu + ey - 0.01 * R, ez + 0.022 * R, '#1c1410', { sz: 0.55 }),
    ball(0.04 * R, s * ex * 0.97 + 0.04 * R, hu + ey + 0.04 * R, ez + 0.075 * R, '#ffffff'),
  ]), { cast: false });
  f.open.add(f.middles);
  f.open.add(made([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(0.17 * R, 0.02 * R, 5, 12, Math.PI * 0.56), matrix: place(s * ex, hu + ey + 0.15 * R, zAt(ex, ey + 0.3 * R) + 0.004, { rz: Math.PI * 0.22 }), color: INK })), { cast: false }));
  head.add(f.open);
  const arc = (s, turn, lift) => ({ geometry: new THREE.TorusGeometry(0.13 * R, 0.032 * R, 6, 16, Math.PI), matrix: place(s * ex, hu + ey + lift, ez + 0.02 * R, { rz: turn }), color: INK });
  f.shut = piece([-1, 1].map((s) => arc(s, Math.PI, 0.04 * R)));
  f.happy = piece([-1, 1].map((s) => arc(s, 0, -0.05 * R)));
  const my = -0.34 * R, mz = zAt(0, my) + 0.012 * R;
  f.smile = piece([{ geometry: new THREE.TorusGeometry(0.2 * R, 0.034 * R, 6, 20, Math.PI), matrix: place(0, hu + my + 0.06 * R, mz - 0.01 * R, { rz: Math.PI }), color: '#8a2a1e' }]);
  f.laugh = piece([
    { geometry: new THREE.CircleGeometry(0.25 * R, 22, Math.PI, Math.PI), matrix: place(0, hu + my + 0.07 * R, mz), color: '#5a1612' },
    { geometry: new THREE.CircleGeometry(0.13 * R, 16, Math.PI, Math.PI), matrix: place(0, hu + my - 0.09 * R, mz + 0.004, { sy: 0.55 }), color: '#f0707c' },
  ]);
  const cx = 0.6 * R, cy = -0.24 * R;
  piece([-1, 1].map((s) => ball(0.11 * R, s * cx, hu + cy, zAt(cx, cy) - 0.055 * R, '#f08a78', { sz: 0.4 })));
  // Lips round a breath, for blowing on hot fingers.
  f.oh = piece([
    { geometry: new THREE.TorusGeometry(0.085 * R, 0.04 * R, 8, 18), matrix: place(0, hu + my, mz + 0.01), color: '#c85a50' },
    { geometry: new THREE.CircleGeometry(0.08 * R, 16), matrix: place(0, hu + my, mz + 0.012), color: '#6a1814' },
  ]);
  f.reach = 0.07 * R;
  return f;
}
/** Show one face: eyes `open`, `shut` or `happy`; mouth `smile`, `laugh` or `oh`. */
export function look(who, eyes, mouth) {
  const f = who.face;
  f.open.visible = eyes === 'open'; f.shut.visible = eyes === 'shut'; f.happy.visible = eyes === 'happy';
  f.smile.visible = mouth === 'smile'; f.laugh.visible = mouth === 'laugh'; f.oh.visible = mouth === 'oh';
}


/** A flat hand, its fingers together, reaching along +x from the wrist, palm down. */
function flatHand() {
  const parts = [ball(0.066, 0.045, 0, 0, SKIN, { sx: 1.1, sy: 0.5, sz: 1.05 })];
  for (let i = 0; i < 4; i += 1) parts.push(stick([0.07, 0, (i - 1.5) * 0.034], [0.175 - Math.abs(i - 1.3) * 0.012, 0, (i - 1.5) * 0.033], 0.0175, SKIN, 8));
  parts.push(stick([0.03, 0.004, 0.055], [0.09, 0.012, 0.105], 0.0185, SKIN, 8));
  return made(parts);
}
/** Finger and thumb held up with a tiny gap between their tips; the other fingers are folded. Its place is the wrist. */
function pinchHand() {
  const parts = [ball(0.07, 0, 0.055, 0, SKIN, { sz: 0.8 })];
  for (let i = 0; i < 3; i += 1) parts.push(ball(0.03, -0.045 + i * 0.012, 0.04 + i * 0.034, 0.045, SKIN));
  parts.push(stick([0.02, 0.105, 0.01], [0.06, 0.178, 0.02], 0.0215, SKIN, 10), stick([0.06, 0.178, 0.02], [0.128, 0.172, 0.03], 0.02, SKIN, 10));
  parts.push(stick([0.045, 0.04, 0.02], [0.1, 0.058, 0.03], 0.024, SKIN, 10), stick([0.1, 0.058, 0.03], [0.132, 0.088, 0.032], 0.022, SKIN, 10));
  return made(parts);
}

/** The girl. Heights are from her own feet; she faces +z. Arm and leg 0 are on the picture's left. */
export function makeChild({ dress = '#ee4f8b', trim = '#fff4d8', shoe = '#2f9c95' } = {}) {
  const hair = '#2b1a14', skin = SKIN;
  const m = { hip: 0.42, shoulder: 0.9, sx: 0.15, neck: 0.975, R: 0.185, L: 0.25, arm: 0.041, hand: 0.056 };
  const group = new THREE.Group(), torso = new THREE.Group();
  torso.position.y = m.hip;
  group.add(torso);
  const Y = (y) => y - m.hip;
  const outline = [[0, 0.36], [0.24, 0.36], [0.245, 0.38], [0.175, 0.68], [0.15, 0.78], [0.155, 0.86], [0.13, 0.92], [0.08, 0.955], [0.06, 0.97]];
  torso.add(made([
    spun(outline.map(([r, y]) => [r, Y(y)]), 0, 0, 0, dress, {}, [0.88, 1.05]), cyl(m.R * 0.3, m.R * 0.34, 0.07, 0, Y(m.neck), 0, skin),
    ring(0.082, 0.022, 0, Y(0.95), 0, trim, { rx: HALF }), ring(0.241, 0.013, 0, Y(0.385), 0, trim, { rx: HALF }), ring(0.157, 0.015, 0, Y(0.735), 0, trim, { rx: HALF }),
  ]));

  const head = new THREE.Group();
  head.position.y = Y(m.neck);
  const R = m.R, hu = R * 0.93;
  const top = [ball(R, 0, hu, 0, skin, {}, [0.9, 1.04]), ball(R * 1.045, 0, hu + R * 0.1, -R * 0.17, hair), ball(R * 0.07, 0, hu - R * 0.1, R * 0.99, '#cf9264')];
  for (const s of [-1, 1]) top.push(ball(R * 0.4, s * R * 1.2, hu + R * 0.5, -R * 0.1, hair), ball(R * 0.15, s * R * 0.95, hu + R * 0.62, -R * 0.02, '#ffc93a'));
  top.push(ball(R * 0.52, 0, hu + R * 0.66, R * 0.56, hair, { sx: 1.35, sy: 0.42, sz: 0.62 }));
  head.add(made(top));
  torso.add(head);

  const arms = [-1, 1].map((s) => {
    const up = made([
      ball(m.arm * 1.4, 0, 0, 0, dress), cyl(m.arm * 1.14, m.arm * 1.34, m.L * 0.5, 0, m.L * 0.25, 0, dress, {}, undefined, 12),
      cyl(m.arm, m.arm * 1.04, m.L * 0.5, 0, m.L * 0.75, 0, skin, {}, undefined, 12), ball(m.arm * 1.02, 0, m.L, 0, skin),
    ]);
    const fore = made([cyl(m.arm * 0.84, m.arm, m.L, 0, m.L / 2, 0, skin, {}, undefined, 12)]);
    const fist = new THREE.Group(), round = made([ball(m.hand, 0, 0, 0, skin)]), level = flatHand(), pinch = pinchHand();
    level.scale.x = pinch.scale.x = s;
    fist.add(round, level, pinch);
    torso.add(up, fore, fist);
    return { up, fore, fist, round, level, pinch };
  });
  const legs = [-1, 1].map((s) => {
    const leg = made([cyl(0.04, 0.046, 1, 0, -0.5, 0, skin, {}, undefined, 12)]);
    const half = 0.15;
    const boot = made([
      ball(1, 0, 0.042, 0, shoe, { sx: 0.062, sy: 0.05, sz: half }),
      ball(1, 0, 0.018, 0, '#ffffff', { sx: 0.064, sy: 0.022, sz: half }),
      cyl(0.047, 0.05, 0.05, 0, 0.09, -half * 0.45, '#ffffff', {}, undefined, 12),
    ]);
    group.add(leg, boot);
    return { leg, shoe: boot, s, back: half * 0.45 };
  });
  return { group, torso, head, face: face(head, R, hu), arms, legs, S: [-1, 1].map((s) => new THREE.Vector3(s * m.sx, Y(m.shoulder), 0)), m, rest: [0.27, 0.56, 0.08] };
}
/** Which hand arm `i` has: `round` (a fist), `level` (flat) or `pinch`. */
export function hand(who, i, kind = 'round', turn = 0) {
  const a = who.arms[i];
  for (const k of ['round', 'level', 'pinch']) a[k].visible = k === kind;
  a.fist.rotation.set(0, 0, turn);
}

const _d = new THREE.Vector3(), _v = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Vector3(), _h = new THREE.Vector3(), _w = new THREE.Vector3();
const _m = new THREE.Matrix4();
function aim(mesh, from, to, long) {
  mesh.position.copy(from);
  _d.subVectors(to, from);
  const l = _d.length();
  if (l < 1e-4) return;
  mesh.scale.set(1, l / long, 1);
  mesh.quaternion.setFromUnitVectors(UP, _d.normalize());
}
/** Put hand `i` (0: the picture's left, 1: its right) at a place measured from her own feet; the elbow finds its own. A far place stretches the arm a little. */
export function arm(who, i, x, y, z) {
  const S = who.S[i], side = i ? 1 : -1;
  _v.set(x - S.x, y - who.m.hip - S.y, z - S.z);
  let far = _v.length();
  const L = Math.min(who.m.L * 1.45, Math.max(who.m.L, far / 1.99)), most = L * 1.995;
  if (far > most) { _v.multiplyScalar(most / far); far = most; }
  if (far < 0.03) { _v.set(0, -0.03, 0); far = 0.03; }
  _p.set(side * 0.8, -1, -0.5);
  _d.copy(_v).normalize();
  _p.addScaledVector(_d, -_p.dot(_d));
  if (_p.lengthSq() < 1e-6) _p.set(side, 0, 0);
  _p.normalize();
  _e.copy(S).addScaledVector(_v, 0.5).addScaledVector(_p, Math.sqrt(Math.max(0, L * L - (far * far) / 4)));
  _h.copy(S).add(_v);
  aim(who.arms[i].up, S, _e, who.m.L);
  aim(who.arms[i].fore, _e, _h, who.m.L);
  who.arms[i].fist.position.copy(_h);
}
/** Put hand `i` at a place on the stage. `k`: how far it has got there from where it is at rest. */
export function reach(who, i, x, y, z, k = 1) {
  who.group.updateMatrix(); who.torso.updateMatrix();
  _m.multiplyMatrices(who.group.matrix, who.torso.matrix).invert();
  _w.set(x, y, z).applyMatrix4(_m);
  const s = i ? 1 : -1;
  arm(who, i, lerp(s * who.rest[0], _w.x, k), lerp(who.rest[1], _w.y + who.m.hip, k), lerp(who.rest[2], _w.z, k));
}
/** Put a shoe down: how far ahead of her it is, how high, and its leg from hip to ankle. `ahead` is along the way she faces. */
export function foot(who, i, ahead = 0, high = 0, apart = 0.075) {
  const l = who.legs[i];
  l.shoe.position.set(l.s * apart, high, ahead + 0.03);
  _e.set(l.s * Math.max(0.05, apart), who.torso.position.y - 0.02, 0);
  _h.set(l.s * apart, high + 0.07, ahead + 0.03 - l.back);
  l.leg.position.copy(_e);
  _d.subVectors(_e, _h);
  l.leg.scale.set(1, _d.length(), 1);
  l.leg.quaternion.setFromUnitVectors(UP, _d.normalize());
}


/** Little steps while she goes from one place to another, turned the way she goes (`way` -1 to the picture's left, 1 to its right). */
export function walk(who, t, k, way) {
  if (k <= 0) return;
  who.group.rotation.y = way * 0.95 * k;
  const p = t * 13;
  foot(who, 0, 0.13 * Math.sin(p) * k, Math.max(0, 0.06 * Math.cos(p)) * k);
  foot(who, 1, -0.13 * Math.sin(p) * k, Math.max(0, -0.06 * Math.cos(p)) * k);
}
