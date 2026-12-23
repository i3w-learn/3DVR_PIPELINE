/**
 * The describing words lesson as a little play on one plain page
 * (tools/build/describingwords.js): a smiling girl on a low round stand, and
 * nine things that each SHOW a word. Big, small, tall, red, hot, cold, soft,
 * hard, happy: none is only named, each is seen or felt.
 *
 *   describeplay   the page (a wall of colour that warms for HOT and cools for
 *                  COLD), a pale round of light, the stand, the girl, the nine
 *                  things and the nine solid words with their Hindi cards
 *
 * The acts, in step order:
 *
 *   hello   she waves; the nine things peep up in small on two low steps
 *   big     the elephant walks in, growing as he comes; she looks up, arms wide
 *   small   a mouse by his foot, then on a stool close to the child; she pinches
 *   tall    the giraffe's neck goes up and up; on tiptoe she reaches its knee
 *   red     she rubs a big apple till it shines; the round of light turns red
 *   hot     she touches the tea, snatches her hand away and blows; it steams
 *   cold    an ice cream with frost and one slow drip; she hugs herself, shivers
 *   soft    she presses a pillow deep, it puffs back; she lays her cheek on it
 *   hard    she knocks on a stone; a ball bounces off it; it does not change
 *   happy   she jumps and twirls, hearts rise
 *   all     each of the nine does its showing as it is said, and its word lands
 *
 * Each word lands as the voice says it by itself ("Big!"). The four languages'
 * clips are not equally long, so those seconds are measured from each clip and
 * given in `words` (steps 2 to 10) and `roll` (the nine words of the last step,
 * then the sentence after them), as `en:1.9 2 …;hi:…`.
 *
 * The entity's place is the middle of the top of the stand's height: y = 0 is
 * the top of the stand, x and z are the room's own. Everything moves on the
 * step's clock (lesson-seconds.js), so every headset shows the same moment and
 * Pause holds it.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.3) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** Something that pops: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.35) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.3 * Math.sin(Math.PI * u)); };
/** A hop: up and down once. */
const hop = (t, at, high = 0.1, long = 0.45) => { const u = (t - at) / long; return u <= 0 || u >= 1 ? 0 : high * 4 * u * (1 - u); };
/** A number between 0 and 1 that is always the same for the same `i`. */
const rnd = (i, salt = 0) => { const n = Math.sin(i * 127.1 + salt * 311.7 + 0.37) * 43758.5453; return n - Math.floor(n); };

const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
const V = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), E1 = new THREE.Vector3(), H1 = new THREE.Vector3(), W1 = new THREE.Vector3();
const M = new THREE.Matrix4();
const C = new THREE.Color();

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}
/** The language the class is hearing: the folder of the clip being played, or else the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}
/** `en:1 2 3;hi:…` into { en: [1, 2, 3], … }. */
const table = (text) => Object.fromEntries(text.split(';').filter(Boolean).map((row) => {
  const [lang, list] = row.split(':');
  return [lang.trim(), list.trim().split(/\s+/).map(Number)];
}));

/* ------------------------------------------------------ simple shapes -- */

function meshOf(geometry, material, cast = true) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData.castShadow = cast;
  mesh.userData.receiveShadow = false;
  return mesh;
}
/** One mesh of plain colours. */
const solid = (parts, cast = true) => meshOf(mergeParts(parts), flatMaterial(), cast);
const ball = (r, x, y, z, color, turn, shade = [0.82, 1.05]) => ({ geometry: new THREE.SphereGeometry(r, 26, 18), matrix: place(x, y, z, turn), color, shade });
const cyl = (top, foot, h, x, y, z, color, turn, shade = [0.84, 1.04], open = false) => ({ geometry: new THREE.CylinderGeometry(top, foot, h, 26, 1, open), matrix: place(x, y, z, turn), color, shade });
const pill = (r, h, x, y, z, color, turn, shade = [0.86, 1.04]) => ({ geometry: new THREE.CapsuleGeometry(r, h, 6, 14), matrix: place(x, y, z, turn), color, shade });
const arc = (r, thick, x, y, z, color, turn, long = Math.PI) => ({ geometry: new THREE.TorusGeometry(r, thick, 8, long > 6 ? 72 : 20, long), matrix: place(x, y, z, turn), color });
const spun = (outline, sides = 48) => new THREE.LatheGeometry(new THREE.SplineCurve(outline.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(44).map((p) => { p.x = Math.max(0, p.x); return p; }), sides);
const glossy = (color, rough = 0.3, more = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.2, ...more });

function picture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  paint(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
let softMap = null, starMap = null;
/** A soft round of light, gone at its rim. */
const softRound = () => (softMap ??= picture(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.62)'); g.addColorStop(0.7, 'rgba(255,255,255,0.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
}));
let mistMap = null;
/** A breath of steam: soft all through, with no bright middle. */
const mist = () => (mistMap ??= picture(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,0.62)'); g.addColorStop(0.45, 'rgba(255,255,255,0.46)'); g.addColorStop(0.8, 'rgba(255,255,255,0.1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
}));
/** A four-pointed glint. */
const glint = () => (starMap ??= picture(96, 96, (c) => {
  c.translate(48, 48); c.fillStyle = '#ffffff'; c.beginPath();
  for (let k = 0; k < 8; k += 1) { const a = (k / 8) * TAU, far = k % 2 ? 9 : 45; c.lineTo(Math.cos(a) * far, Math.sin(a) * far); }
  c.fill();
}));
function sprite(map, color) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
  s.userData.castShadow = false;
  s.visible = false;
  return s;
}
function put(s, x, y, z, size, strength, turn = 0) {
  s.visible = strength > 0.004 && size > 0.002;
  s.position.set(x, y, z);
  s.scale.set(size, size, 1);
  s.material.opacity = clamp01(strength);
  s.material.rotation = turn;
}
const pool = (n, map, color) => Array.from({ length: n }, () => sprite(map(), color));

/** Put `thing` on the skin of a ball (its middle, its three half-widths), at an angle round and up, facing out. */
function onSkin(thing, [cx, cy, cz], [rx, ry, rz], round, up, out = 1) {
  const x = Math.sin(round) * Math.cos(up), y = Math.sin(up), z = Math.cos(round) * Math.cos(up);
  thing.position.set(cx + x * rx * out, cy + y * ry * out, cz + z * rz * out);
  thing.rotation.set(-up, round, 0, 'YXZ');
  return thing;
}
/** A kind dark eye with a white rim and a spark: `r` its half-height. It looks along +z. */
function animalEye(r) {
  const g = new THREE.Group();
  g.add(solid([
    ball(r * 1.24, 0, 0, -r * 0.35, '#ffffff', { sz: 0.6 }, [1, 1]),
    ball(r, 0, 0, 0, '#2a1a16', { sx: 0.86, sz: 0.55 }, [1, 1]),
    ball(r * 0.32, r * 0.26, r * 0.36, r * 0.46, '#ffffff', { sz: 0.6 }, [1, 1]),
    ball(r * 0.15, -r * 0.26, -r * 0.34, r * 0.47, '#ffffff', { sz: 0.6 }, [1, 1]),
  ], false));
  return g;
}

/* ------------------------------------------------------------ the page -- */

function pageDome(radius) {
  const geometry = new THREE.SphereGeometry(radius, 40, 28);
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geometry.getAttribute('position').count * 3), 3));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
  mesh.renderOrder = -9;
  mesh.frustumCulled = false;
  mesh.userData.castShadow = false;
  return mesh;
}
function paintPage(mesh, top, low, radius) {
  const position = mesh.geometry.getAttribute('position'), colour = mesh.geometry.getAttribute('color');
  for (let i = 0; i < position.count; i += 1) {
    const up = Math.asin(Math.max(-1, Math.min(1, position.getY(i) / radius))) * 57.3;
    C.copy(low).lerp(top, smooth((up + 6) / 40));
    colour.setXYZ(i, C.r, C.g, C.b);
  }
  colour.needsUpdate = true;
}
/** The page overhead, the page at eye level, and the round of light. HOT and COLD change the page, RED the round. */
const CALM = ['#d9d6f3', '#e8e6f9', '#fbfaff'];
const PAGES = {
  red: ['#eeecf4', '#f6f4f9', '#ff8b80'],
  hot: ['#ffae66', '#ffd3a2', '#ffd9ac'],
  cold: ['#a4d3f7', '#cbe7fc', '#e4f4ff'],
};

/* ------------------------------------------------------------ the girl -- */

const INK = '#3a2414', SKIN = '#dba274', HAIR = '#2a1710', FROCK = '#25b3a4';
const UPPER = 0.155, FORE = 0.165;

/** A face's pieces, each its own mesh so it can be shown or hidden. `r` is the head's half-width. */
function face(r) {
  const f = {};
  const wide = r * 0.37, y = -r * 0.06, z = r * 0.88;
  const curve = (s, turn, lift = 0) => arc(r * 0.125, r * 0.034, s * wide, y + lift, z + r * 0.035, INK, { rz: turn });
  f.open = new THREE.Group();
  f.open.add(solid([-1, 1].map((s) => ball(r * 0.21, s * wide, y, z - r * 0.09, '#ffffff', { sz: 0.55 }, [1, 1])), false));
  const middles = solid([-1, 1].flatMap((s) => [
    ball(r * 0.135, s * wide * 0.96, y - r * 0.01, z + r * 0.015, '#22140e', { sz: 0.55 }, [1, 1]),
    ball(r * 0.046, s * wide * 0.96 + r * 0.045, y + r * 0.045, z + r * 0.08, '#ffffff', {}, [1, 1]),
  ]), false);
  f.open.userData.middles = middles;
  f.open.add(middles);
  f.happy = solid([-1, 1].map((s) => curve(s, 0, -r * 0.05)), false);
  f.shut = solid([-1, 1].map((s) => ({ geometry: new THREE.BoxGeometry(r * 0.26, r * 0.045, r * 0.03), matrix: place(s * wide, y - r * 0.02, z + r * 0.035), color: INK })), false);
  // Eyes squeezed tight against the cold: > and <.
  f.tight = solid([-1, 1].flatMap((s) => [-1, 1].map((k) => pill(r * 0.03, r * 0.2, s * wide, y + k * r * 0.055, z + r * 0.05, INK, { rz: Math.PI / 2 - s * k * 0.5 }, [1, 1]))), false);
  f.brows = solid([-1, 1].map((s) => arc(r * 0.17, r * 0.026, s * wide, y + r * 0.2, z - r * 0.02, INK, { rz: 0.6, rx: -0.25 }, Math.PI - 1.2)), false);
  f.smile = solid([arc(r * 0.2, r * 0.036, 0, y - r * 0.3, z + r * 0.02, '#8a2a1c', { rz: Math.PI })], false);
  f.laugh = solid([
    { geometry: new THREE.CircleGeometry(r * 0.27, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.27, z + r * 0.02), color: '#6a1814' },
    { geometry: new THREE.CircleGeometry(r * 0.14, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.43, z + r * 0.03, { sy: 0.55 }), color: '#f27a84' },
  ], false);
  f.oh = solid([{ geometry: new THREE.SphereGeometry(r * 0.105, 18, 12), matrix: place(0, y - r * 0.4, z + r * 0.0, { sy: 1.1, sz: 0.5 }), color: '#7a2018' }], false);
  // Teeth that chatter: a small wide mouth with its teeth together.
  f.brr = solid([
    pill(r * 0.095, r * 0.2, 0, y - r * 0.4, z - r * 0.03, '#8a2a1c', { rz: Math.PI / 2, sz: 1 }, [1, 1]),
    pill(r * 0.068, r * 0.19, 0, y - r * 0.4, z + r * 0.015, '#ffffff', { rz: Math.PI / 2 }, [1, 1]),
    ...[-1, 0, 1].map((k) => ({ geometry: new THREE.BoxGeometry(r * 0.014, r * 0.12, r * 0.02), matrix: place(k * r * 0.085, y - r * 0.4, z + r * 0.082), color: '#c9a9a0' })),
    { geometry: new THREE.BoxGeometry(r * 0.3, r * 0.014, r * 0.02), matrix: place(0, y - r * 0.4, z + r * 0.082), color: '#c9a9a0' },
  ], false);
  f.cheeks = solid([-1, 1].map((s) => ball(r * 0.13, s * wide * 1.72, y - r * 0.27, z - r * 0.17, '#f2907e', { sz: 0.4 }, [1, 1])), false);
  return f;
}
const EYES = ['open', 'happy', 'shut', 'tight'], MOUTHS = ['smile', 'laugh', 'oh', 'brr'];

/**
 * The girl, made like a soft toy: a big round head with a kind face, a small
 * body in a frock, arms that bend at the elbow, legs that step. About a metre
 * tall before `size`. Her group's place is the ground under her feet; she
 * faces +z.
 */
function makeGirl(size) {
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const cloth = new THREE.MeshStandardMaterial({ color: FROCK, vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  const dyed = (parts) => meshOf(mergeParts(parts.map((p) => ({ ...p, color: '#ffffff' }))), cloth);

  const legs = [-1, 1].map((s) => {
    const leg = new THREE.Group();
    leg.position.set(s * 0.064, 0.26, 0);
    leg.add(solid([pill(0.043, 0.16, 0, -0.125, 0, SKIN), cyl(0.047, 0.047, 0.05, 0, -0.17, 0, '#ffffff')]));
    const shoe = new THREE.Group();
    shoe.position.set(0, -0.225, 0.06);
    shoe.add(solid([ball(0.062, 0, 0.005, -0.035, '#f0a92a', { sy: 0.62, sz: 1.45 }, [0.75, 1.05])]));
    leg.add(shoe);
    leg.userData.shoe = shoe;
    body.add(leg);
    return leg;
  });

  body.add(dyed([
    cyl(0.092, 0.228, 0.31, 0, 0.365, 0, '#fff', {}, [0.78, 1.02]),
    cyl(0.102, 0.092, 0.09, 0, 0.553, 0, '#fff'),
    ball(0.104, 0, 0.588, 0, '#fff', { sy: 0.42 }),
  ]));
  body.add(solid([
    cyl(0.222, 0.233, 0.042, 0, 0.232, 0, '#fff6dd', {}, [0.95, 1.03], true),
    cyl(0.098, 0.098, 0.03, 0, 0.515, 0, '#fff6dd', {}, [0.95, 1.03], true),
    ...[-1, 1].map((s) => ball(0.05, s * 0.042, 0.592, 0.072, '#fff6dd', { sy: 0.4, sz: 0.7, rx: 0.5, rz: -s * 0.35 })),
    // White dots on the skirt.
    ...Array.from({ length: 9 }, (_, i) => { const a = ((i + 0.5) / 9) * TAU, low = i % 2; return ball(0.017, Math.sin(a) * (low ? 0.196 : 0.158), low ? 0.3 : 0.385, Math.cos(a) * (low ? 0.196 : 0.158), '#fff6dd', {}, [1, 1]); }),
  ]));

  const head = new THREE.Group();
  head.position.set(0, 0.6, 0);
  body.add(head);
  const R = 0.2, hy = 0.185;
  const skull = new THREE.Group();
  skull.position.y = hy;
  head.add(skull);
  skull.add(solid([
    { geometry: new THREE.SphereGeometry(R, 36, 26), matrix: place(0, 0, 0, { sy: 0.96, sz: 0.95 }), color: SKIN, shade: [0.86, 1.06] },
    ...[-1, 1].map((s) => ball(0.042, s * 0.196, -0.015, 0, SKIN, { sx: 0.6 })),
    cyl(0.05, 0.055, 0.07, 0, -hy + 0.01, 0, SKIN, {}, [0.8, 0.9]),
  ]));
  const hair = [{ geometry: new THREE.SphereGeometry(R * 1.035, 30, 14, 0, TAU, 0, Math.PI * 0.53), matrix: place(0, 0, -0.004, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: HAIR, shade: [0.9, 1.55] }];
  for (const s of [-1, 1]) {
    hair.push(ball(0.075, s * 0.085, 0.115, 0.118, HAIR, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }, [0.95, 1.5]));
    hair.push(ball(0.082, s * 0.232, 0.085, -0.03, HAIR, { sy: 1.25, rz: s * 0.42 }, [0.85, 1.5]));
    hair.push(ball(0.036, s * 0.178, 0.132, -0.02, '#ffc63a', { sx: 0.7 }));
    hair.push({ geometry: new THREE.ConeGeometry(0.032, 0.075, 10), matrix: place(s * 0.17, 0.178, -0.02, { rz: s * 0.5 }), color: '#ffc63a' });
    hair.push({ geometry: new THREE.ConeGeometry(0.032, 0.075, 10), matrix: place(s * 0.21, 0.165, -0.02, { rz: -s * 0.9 }), color: '#ffc63a' });
  }
  skull.add(solid(hair));
  const f = face(R);
  Object.values(f).forEach((m) => skull.add(m));

  const shoulders = [-1, 1].map((s) => new THREE.Vector3(s * 0.112, 0.556, 0));
  const arms = [-1, 1].map((s, i) => {
    const up = new THREE.Group(), fore = new THREE.Group();
    up.position.copy(shoulders[i]);
    up.add(dyed([ball(0.056, 0, -0.03, 0, '#fff', { sy: 1.2 })]));
    up.add(solid([pill(0.036, UPPER - 0.02, 0, -UPPER / 2, 0, SKIN)]));
    fore.add(solid([
      pill(0.034, FORE - 0.03, 0, -FORE / 2, 0, SKIN),
      ball(0.05, 0, -FORE, 0, SKIN),
      pill(0.017, 0.03, -s * 0.042, -FORE - 0.012, 0.018, SKIN, { rz: -s * 0.8 }),
    ]));
    // A finger and thumb held a little apart: "this small".
    const pinch = solid([{ geometry: new THREE.TorusGeometry(0.05, 0.021, 10, 30, TAU - 0.95), matrix: place(0, -FORE - 0.082, 0, { rz: -Math.PI / 2 + 0.475, sx: 0.9, sy: 1.1 }), color: SKIN }]);
    pinch.visible = false;
    fore.add(pinch);
    body.add(up, fore);
    return { up, fore, pinch };
  });
  return { group, body, head, face: f, arms, shoulders, legs, cloth, size };
}

/** Put a hand at a place measured from her own feet, the way she faces; the elbow finds its own place, down and out. */
function hand(g, i, x, y, z) {
  const S = g.shoulders[i], side = i ? 1 : -1;
  V.set(x, y, z).sub(S);
  let far = V.length();
  const most = (UPPER + FORE) * 0.998;
  if (far > most) { V.multiplyScalar(most / far); far = most; }
  if (far < 0.06) { V.set(0, -0.06, 0.02); far = V.length(); }
  D.copy(V).normalize();
  P.set(side * 0.8, -1, -0.35).addScaledVector(D, -(side * 0.8 * D.x - D.y - 0.35 * D.z));
  if (P.lengthSq() < 1e-6) P.set(side, 0, 0);
  P.normalize();
  const along = (UPPER * UPPER - FORE * FORE + far * far) / (2 * far);
  const bow = Math.sqrt(Math.max(0, UPPER * UPPER - along * along));
  E1.copy(S).addScaledVector(D, along).addScaledVector(P, bow);
  H1.copy(S).add(V);
  g.arms[i].up.quaternion.setFromUnitVectors(DOWN, W1.subVectors(E1, S).normalize());
  g.arms[i].fore.position.copy(E1);
  g.arms[i].fore.quaternion.setFromUnitVectors(DOWN, W1.subVectors(H1, E1).normalize());
}
/** Put a hand at a place on the stand. */
function handAt(g, i, x, y, z) {
  g.group.updateMatrix(); g.body.updateMatrix();
  M.multiplyMatrices(g.group.matrix, g.body.matrix).invert();
  const p = new THREE.Vector3(x, y, z).applyMatrix4(M);
  hand(g, i, p.x, p.y, p.z);
}
/** A hand from one place to another, both measured from her feet. */
const handMix = (g, i, a, b, k) => hand(g, i, mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k));
const DOWNHAND = (i) => [(i ? 1 : -1) * 0.2, 0.27, 0.05];

function look(g, eyes, mouth, brows = 0) {
  for (const e of EYES) g.face[e].visible = e === eyes;
  for (const m of MOUTHS) g.face[m].visible = m === mouth;
  g.face.brows.position.y = brows * 0.022;
}
/** Where open eyes look: -1 the picture's left, 1 its right; `up` likewise. */
function gaze(g, side, up = 0) { g.face.open.userData.middles.position.set(side * 0.0135, up * 0.011, 0); }

function restGirl(g) {
  g.group.rotation.set(0, 0, 0);
  g.group.scale.setScalar(g.size);
  g.group.visible = true;
  g.body.position.set(0, 0, 0); g.body.rotation.set(0, 0, 0); g.body.scale.set(1, 1, 1);
  g.head.rotation.set(0, 0, 0);
  g.legs.forEach((l) => { l.rotation.set(0, 0, 0); l.userData.shoe.rotation.set(0, 0, 0); });
  g.arms.forEach((a, i) => { a.pinch.visible = false; hand(g, i, ...DOWNHAND(i)); });
  gaze(g, 0, 0);
}

/* --------------------------------------------------------- the animals -- */

const GREY = '#a9b4cf', GREY_LOW = '#97a3c2', PINK = '#f6b3c0';

/** The kind elephant, 2.5 m to the top of his head, facing +z. */
function makeElephant() {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  body.add(solid([
    ball(0.8, 0, 1.4, -0.3, GREY, { sx: 0.98, sy: 0.92, sz: 1.2 }, [0.76, 1.08]),
    ball(0.66, 0, 1.48, 0.32, GREY, { sy: 1.0 }, [0.8, 1.06]),
  ]));
  const tail = new THREE.Group();
  tail.position.set(0, 1.65, -1.2);
  tail.add(solid([pill(0.04, 0.5, 0, -0.27, -0.1, GREY_LOW, { rx: 0.35 }), ball(0.085, 0, -0.55, -0.2, '#6d7894', { sy: 1.5 })]));
  body.add(tail);
  const legs = [[-0.4, 0.42], [0.4, 0.42], [-0.42, -0.82], [0.42, -0.82]].map(([x, z]) => {
    const leg = new THREE.Group();
    leg.position.set(x, 1.05, z);
    leg.add(solid([
      cyl(0.27, 0.29, 0.98, 0, -0.52, 0, GREY, {}, [0.8, 1.0]),
      ball(0.27, 0, -0.05, 0, GREY, {}, [0.9, 1.02]),
      cyl(0.3, 0.31, 0.1, 0, -1.0, 0, GREY_LOW),
      ...[-0.55, 0, 0.55].map((a) => ball(0.08, Math.sin(a) * 0.265, -0.975, Math.cos(a) * 0.265, '#fdf3e6', { sy: 0.95, sz: 0.55, ry: a }, [0.95, 1.02])),
    ]));
    g.add(leg);
    return leg;
  });

  const head = new THREE.Group();
  head.position.set(0, 1.72, 0.72);
  g.add(head);
  const HR = [0.6, 0.6, 0.55], HC = [0, 0.16, 0.18];
  head.add(solid([
    ball(1, ...HC, GREY, { sx: HR[0], sy: HR[1], sz: HR[2] }, [0.82, 1.08]),
    // The brow, the two round cheeks, and a smile under the trunk.
    ball(0.32, 0, 0.5, 0.36, GREY, { sx: 1.35, sy: 0.8 }, [0.98, 1.08]),
    ...[-1, 1].map((s) => ball(0.25, s * 0.29, -0.08, 0.5, GREY, {}, [0.9, 1.04])),
    // An open smile: flat along the top, round below, a pink tongue in it.
    { geometry: new THREE.SphereGeometry(0.3, 30, 14, 0, TAU, Math.PI / 2, Math.PI / 2), matrix: place(0, -0.1, 0.5, { sx: 1.02, sy: 0.95, sz: 0.92, rx: -0.12 }), color: '#8e2f3e' },
    { geometry: new THREE.CircleGeometry(0.3, 30), matrix: place(0, -0.1, 0.5, { sx: 1.02, sy: 0.92, rx: -Math.PI / 2 - 0.12 }), color: '#8e2f3e' },
    ball(0.17, 0, -0.29, 0.58, '#f58b98', { sx: 1.05, sy: 0.55, sz: 0.95 }, [1, 1]),
    ...[-1, 1].map((s) => pill(0.05, 0.15, s * 0.27, -0.26, 0.74, '#fffaf0', { rx: 1.25, rz: s * 0.15 })),
    ...[-0.12, 0, 0.12].map((x) => pill(0.018, 0.12, x, 0.8, 0.12, '#7d89a8', { rz: -x * 2.4, rx: -0.2 })),
  ]));
  for (const s of [-1, 1]) {
    head.add(onSkin(solid([ball(0.11, 0, 0, 0, '#f7a9b4', { sz: 0.25 }, [1, 1])], false), [s * 0.29, -0.08, 0.5], [0.25, 0.25, 0.25], s * 0.75, 0.05, 0.97));
  }
  const eyes = [-1, 1].map((s) => { const e = onSkin(animalEye(0.105), HC, HR, s * 0.56, 0.24, 0.99); head.add(e); return e; });
  for (const s of [-1, 1]) head.add(onSkin(solid([arc(0.11, 0.017, 0, -0.06, 0, '#6d7894', { rz: 0.5 }, Math.PI - 1)], false), HC, HR, s * 0.54, 0.58, 1.0));
  const ears = [-1, 1].map((s) => {
    const ear = new THREE.Group();
    ear.position.set(s * 0.44, 0.26, 0.05);
    ear.add(solid([
      ball(0.52, s * 0.4, -0.02, 0, GREY, { sx: 0.95, sy: 1.12, sz: 0.17 }, [0.82, 1.06]),
      ball(0.42, s * 0.42, -0.03, 0.04, PINK, { sx: 0.92, sy: 1.1, sz: 0.17 }, [0.88, 1.06]),
    ]));
    head.add(ear);
    return ear;
  });
  // The trunk: a chain of joints, each a little thinner than the last.
  const joints = [];
  let on = head;
  const N = 15, L = 0.1;
  for (let i = 0; i < N; i += 1) {
    const j = new THREE.Group();
    j.position.set(0, i ? -L : 0.06, i ? 0 : 0.58);
    const r = mix(0.215, 0.085, i / (N - 1));
    j.add(solid([ball(r, 0, 0, 0, GREY, {}, [0.93, 1.02]), cyl(r, r * 0.97, L, 0, -L / 2, 0, GREY, {}, [0.97, 1])]));
    if (i === N - 1) j.add(solid([ball(0.086, 0, -L, 0, GREY), ball(0.055, 0, -L - 0.045, 0, PINK, { sy: 0.5 }, [1, 1])]));
    on.add(j); joints.push(j); on = j;
  }
  return { g, body, legs, head, eyes, ears, joints, tail };
}
const TRUNK = {
  rest: [-0.62, 0.12, 0.12, 0.12, 0.1, 0.08, 0.06, 0.02, -0.04, -0.1, -0.18, -0.26, -0.32, -0.36, -0.36],
  high: [-1.3, -0.22, -0.22, -0.22, -0.22, -0.22, -0.24, -0.26, -0.28, -0.3, -0.32, -0.34, -0.34, -0.34, -0.34],
};
function poseElephant(e, { T = 0, walk = 0, raise = 0, down = 0, turn = 0, flap = 0.5 }) {
  e.joints.forEach((j, i) => { j.rotation.x = mix(TRUNK.rest[i], TRUNK.high[i], raise) + 0.02 * Math.sin(T * 1.7 - i * 0.4); j.rotation.z = 0.018 * Math.sin(T * 1.2 - i * 0.3); });
  e.head.rotation.set(down - 0.16 * raise + 0.015 * Math.sin(T * 1.3), turn, 0);
  e.ears.forEach((ear, i) => { const s = i ? 1 : -1; ear.rotation.y = -s * (0.32 + flap * (0.16 + 0.16 * Math.sin(T * 3.1))); });
  e.legs.forEach((l, i) => { l.rotation.x = 0.36 * walk * Math.sin(T * 7 + (i === 0 || i === 3 ? 0 : Math.PI)); });
  e.body.position.y = 0.03 * walk * Math.abs(Math.sin(T * 7)) + 0.008 * Math.sin(T * 1.9);
  e.tail.rotation.z = 0.25 * Math.sin(T * 2.3);
  const shut = T % 3.7 < 0.14;
  e.eyes.forEach((x) => { x.scale.y = shut ? 0.12 : 1; });
}

/** The tiny mouse, one unit tall to the tips of his ears, sitting up, facing +z. */
function makeMouse() {
  const FUR = '#c98d63', PALE = '#ffeeda', ROSE = '#ff9fb0';
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  body.add(solid([
    ball(0.26, 0, 0.25, -0.02, FUR, { sy: 1.02 }), ball(0.2, 0, 0.24, 0.085, PALE, { sy: 1.05 }, [0.9, 1.03]),
    ...[-1, 1].flatMap((s) => [ball(0.075, s * 0.14, 0.04, 0.17, ROSE, { sy: 0.55, sz: 1.5 }), ball(0.13, s * 0.17, 0.13, 0.02, FUR)]),
    { geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.08, -0.22], [-0.22, 0.05, -0.27], [-0.42, 0.1, -0.12], [-0.52, 0.26, 0.0], [-0.46, 0.42, 0.04], [-0.55, 0.52, 0.06]].map((p) => new THREE.Vector3(...p))), 40, 0.022, 10), color: ROSE },
  ]));
  const paws = [-1, 1].map((s) => {
    const p = new THREE.Group();
    p.position.set(s * 0.16, 0.36, 0.12);
    p.add(solid([pill(0.042, 0.09, -s * 0.03, -0.03, 0.06, FUR, { rx: -1.0, rz: s * 0.5 }), ball(0.045, -s * 0.06, -0.015, 0.13, ROSE)]));
    body.add(p); return p;
  });
  const head = new THREE.Group();
  head.position.set(0, 0.46, 0.02);
  body.add(head);
  const HC = [0, 0.14, 0.03], HR = [0.27, 0.24, 0.25];
  head.add(solid([
    ball(1, ...HC, FUR, { sx: HR[0], sy: HR[1], sz: HR[2] }), ball(0.12, 0, 0.085, 0.23, PALE, { sx: 1.15, sy: 0.85 }, [0.92, 1.03]),
    ball(0.042, 0, 0.135, 0.35, '#ff6f8b', {}, [1, 1.05]),
    ...[-1, 1].map((s) => arc(0.036, 0.0085, s * 0.036, 0.075, 0.341, '#5a2a20', { rz: Math.PI })),
    ...[-1, 1].flatMap((s) => [-1, 0, 1].map((k) => cyl(0.004, 0.003, 0.2, s * 0.2, 0.1 + k * 0.025, 0.27, '#fff8ee', { rz: Math.PI / 2 + s * k * 0.2, ry: s * 0.25 }))),
    ...[-1, 1].map((s) => ball(0.045, s * 0.175, 0.07, 0.2, '#ff9fb0', { sz: 0.45, ry: s * 0.6 }, [1, 1])),
  ]));
  const eyes = [-1, 1].map((s) => { const e = onSkin(animalEye(0.056), HC, HR, s * 0.42, 0.2, 0.99); head.add(e); return e; });
  const ears = [-1, 1].map((s) => {
    const ear = new THREE.Group();
    ear.position.set(s * 0.17, 0.3, -0.01);
    ear.add(solid([ball(0.17, s * 0.06, 0.1, 0, FUR, { sz: 0.24 }), ball(0.125, s * 0.062, 0.1, 0.028, ROSE, { sz: 0.2 }, [0.92, 1.04])]));
    head.add(ear); return ear;
  });
  return { g, body, head, eyes, ears, paws };
}
function poseMouse(m, { T = 0, busy = 0, tip = 0 }) {
  m.head.rotation.set(0.03 * Math.sin(T * 9) * (1 - busy), 0.12 * Math.sin(T * 1.4), tip + 0.08 * Math.sin(T * 1.9));
  m.ears.forEach((e, i) => { const u = (T + i * 0.7) % 1.9; e.rotation.z = (i ? -1 : 1) * (u < 0.3 ? 0.3 * Math.sin((u / 0.3) * Math.PI) : 0); });
  m.paws.forEach((p, i) => { p.rotation.x = -busy * (0.9 + 0.5 * Math.sin(T * 11 + i * Math.PI)); });
  m.eyes.forEach((x) => { x.scale.y = (T + 1.1) % 3.1 < 0.13 ? 0.12 : 1; });
}

/** The giraffe, 3.25 m to the top of its horns with its neck up, facing +z. */
const NECK = 1.12;
function makeGiraffe() {
  const COAT = '#ffcf5c', SPOT = '#c97a2e', PALE = '#fff0cf';
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const BC = [0, 1.62, -0.05], BR = [0.34, 0.37, 0.6];
  body.add(solid([ball(1, ...BC, COAT, { sx: BR[0], sy: BR[1], sz: BR[2] }), ball(0.27, 0, 1.74, 0.34, COAT, { sy: 1.15 })]));
  [[0.9, 0.3], [1.5, -0.1], [2.1, 0.35], [1.2, 0.75], [1.9, 0.8], [0.6, -0.15], [2.6, 0.1]].forEach(([round, up], i) => {
    for (const s of [-1, 1]) body.add(onSkin(solid([ball(0.095 + 0.025 * (i % 3), 0, 0, 0, SPOT, { sx: 1.15, sz: 0.16, rz: i }, [0.95, 1.02])], false), BC, BR, s * round, up, 0.985));
  });
  const tail = new THREE.Group();
  tail.position.set(0, 1.72, -0.62);
  tail.add(solid([pill(0.022, 0.4, 0, -0.2, -0.05, COAT, { rx: 0.25 }), ball(0.055, 0, -0.44, -0.11, '#7a4522', { sy: 1.6 })]));
  body.add(tail);
  for (const [x, z] of [[-0.19, 0.34], [0.19, 0.34], [-0.2, -0.42], [0.2, -0.42]]) {
    g.add(solid([
      cyl(0.1, 0.072, 0.62, x, 1.22, z, COAT, {}, [0.96, 1.02]), cyl(0.068, 0.066, 0.85, x, 0.49, z, COAT, {}, [0.9, 0.98]),
      ball(0.105, x, 1.05, z, '#f0b445', { sy: 1.05 }), cyl(0.082, 0.1, 0.13, x, 0.065, z, '#8a5630'),
    ]));
  }
  // The neck turns where it leaves the body, and is drawn longer as it goes up.
  const neck = new THREE.Group();
  neck.position.set(0, 1.78, 0.4);
  g.add(neck);
  const column = new THREE.Group();
  neck.add(column);
  column.add(solid([
    cyl(0.115, 0.215, NECK, 0, NECK / 2, 0, COAT, {}, [0.96, 1.04]), ball(0.215, 0, 0, 0, COAT, {}, [0.96, 1]),
    ...Array.from({ length: 9 }, (_, i) => ball(0.05, 0, 0.12 + i * 0.12, -mix(0.2, 0.125, i / 8), '#a85f26', { sx: 0.6, sy: 1.5 })),
    ...Array.from({ length: 12 }, (_, i) => {
      const y = 0.16 + (i % 6) * 0.165, a = (i < 6 ? 1 : -1) * (0.55 + (i % 2) * 0.75), r = mix(0.215, 0.115, y / NECK);
      return ball(0.072 - 0.004 * (i % 6), Math.sin(a) * r * 0.95, y, Math.cos(a) * r * 0.95, SPOT, { sy: 1.15, sz: 0.25, ry: a }, [0.95, 1.02]);
    }),
  ]));
  const head = new THREE.Group();
  neck.add(head);
  const HC = [0, 0.1, 0.1], HR = [0.2, 0.2, 0.25];
  head.add(solid([
    ball(1, ...HC, COAT, { sx: HR[0], sy: HR[1], sz: HR[2] }), ball(0.155, 0, 0.02, 0.33, PALE, { sx: 1.02, sy: 0.82, sz: 1.0 }, [0.9, 1.03]),
    ...[-1, 1].flatMap((s) => [
      ball(0.017, s * 0.05, 0.075, 0.462, '#9a6a3c', {}, [1, 1]),
      cyl(0.024, 0.03, 0.17, s * 0.075, 0.34, 0.03, COAT, { rz: -s * 0.14 }), ball(0.045, s * 0.088, 0.43, 0.03, '#8a5630'),
      ball(0.105, s * 0.26, 0.2, 0.0, COAT, { sx: 1.25, sy: 0.6, sz: 0.4, rz: s * 0.35 }), ball(0.07, s * 0.265, 0.2, 0.025, PINK, { sx: 1.25, sy: 0.6, sz: 0.4, rz: s * 0.35 }),
      ball(0.05, s * 0.135, -0.0, 0.29, '#ffab8f', { sz: 0.6, ry: s * 0.8 }, [1, 1]),
    ]),
    arc(0.085, 0.0125, 0, 0.0, 0.475, '#7a3b22', { rz: Math.PI + 0.35, rx: 0.12 }, Math.PI - 0.7),
  ]));
  const eyes = [-1, 1].map((s) => { const e = onSkin(animalEye(0.056), HC, HR, s * 0.62, 0.28, 1.0); head.add(e); return e; });
  return { g, body, neck, column, head, eyes, tail };
}
/** `up` 0: its head down by the girl's; 1: its neck all the way up. */
function poseGiraffe(a, { T = 0, up = 1, look: down = 0.2, turn = 0 }) {
  const lean = mix(1.95, 0.13, up) + 0.012 * Math.sin(T * 1.3), long = mix(0.72, 1, up);
  a.neck.rotation.x = lean;
  a.column.scale.set(1, long, 1);
  a.head.position.y = NECK * long;
  a.head.rotation.set(-lean + down + 0.03 * Math.sin(T * 1.6), turn, 0, 'XYZ');
  a.tail.rotation.z = 0.3 * Math.sin(T * 2.1);
  a.eyes.forEach((x) => { x.scale.y = (T + 0.6) % 3.4 < 0.14 ? 0.12 : 1; });
}

/* ---------------------------------------------------------- the things -- */

/** A big red apple, one unit tall with its stalk. */
function makeApple() {
  const g = new THREE.Group();
  const skin = glossy('#e0101c', 0.24, { emissive: '#c00010', emissiveIntensity: 0.12, clearcoat: 1, clearcoatRoughness: 0.08 });
  g.add(meshOf(spun([[0, 0.09], [0.1, 0.05], [0.2, 0.0], [0.33, 0.045], [0.45, 0.2], [0.505, 0.42], [0.48, 0.61], [0.37, 0.765], [0.22, 0.8], [0.09, 0.745], [0, 0.67]], 56), skin));
  g.add(solid([
    { geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.66, 0], [0.01, 0.8, 0], [0.05, 0.95, 0]].map((p) => new THREE.Vector3(...p))), 12, 0.024, 10), color: '#7a4a26' },
    ball(0.13, 0.19, 0.9, 0.02, '#57b648', { sx: 1.35, sy: 0.22, sz: 0.68, rz: 0.42, rx: 0.35 }),
  ]));
  // The shine: a soft white window of light on the shoulder.
  const shine = meshOf(new THREE.SphereGeometry(0.1, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, toneMapped: false, fog: false, depthWrite: false }), false);
  shine.position.set(-0.22, 0.6, 0.365); shine.scale.set(0.62, 1.05, 0.12); shine.rotation.set(-0.4, -0.5, 0.5);
  g.add(shine);
  return { g, skin, shine };
}

/** A glass cup of tea on a saucer, about 0.85 of a unit tall: through the glass the tea itself is seen. */
function makeTea() {
  const g = new THREE.Group();
  g.add(solid([{ geometry: spun([[0, 0.045], [0.3, 0.045], [0.45, 0.06], [0.64, 0.125], [0.66, 0.115], [0.5, 0.035], [0.34, 0.0], [0, 0.0]]), color: '#ffffff', shade: [0.86, 1.02] }, arc(0.648, 0.012, 0, 0.122, 0, '#f2912e', { rx: Math.PI / 2 }, TAU)]));
  const tea = meshOf(spun([[0, 0.1], [0.2, 0.1], [0.315, 0.16], [0.395, 0.32], [0.43, 0.55], [0.44, 0.7], [0.43, 0.705], [0, 0.705]]), glossy('#c9762c', 0.35, { emissive: '#b85a14', emissiveIntensity: 0.22 }));
  g.add(tea);
  const glass = meshOf(spun([[0, 0.06], [0.22, 0.06], [0.35, 0.13], [0.435, 0.31], [0.475, 0.56], [0.49, 0.85], [0.47, 0.85], [0.45, 0.57]]), new THREE.MeshPhysicalMaterial({ color: '#f4fbff', transparent: true, opacity: 0.3, roughness: 0.08, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }), false);
  glass.renderOrder = 3;
  g.add(glass);
  g.add(solid([
    arc(0.48, 0.017, 0, 0.85, 0, '#ffffff', { rx: Math.PI / 2 }, TAU),
    { geometry: new THREE.TorusGeometry(0.19, 0.042, 12, 30, Math.PI * 1.16), matrix: place(-0.49, 0.5, 0, { rz: Math.PI / 2 - 0.25 }), color: '#ffffff', shade: [0.86, 1.02] },
    // A gleam down the glass.
    pill(0.022, 0.3, -0.27, 0.55, 0.405, '#ffffff', { rz: 0.1, rx: 0.08, sz: 0.4 }, [1, 1]),
  ], false));
  return { g, tea };
}

/** An ice cream in a cone, held up in a little wooden stand: 1.55 of a unit tall. */
function makeIce() {
  const g = new THREE.Group();
  const waffle = picture(256, 256, (c) => {
    c.fillStyle = '#eeb065'; c.fillRect(0, 0, 256, 256);
    c.strokeStyle = '#c67f38'; c.lineWidth = 9;
    for (let i = -4; i < 9; i += 1) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64 + 256, 256); c.moveTo(i * 64, 256); c.lineTo(i * 64 + 256, 0); c.stroke(); }
  });
  waffle.wrapS = waffle.wrapT = THREE.RepeatWrapping; waffle.repeat.set(2, 1);
  const cone = meshOf(new THREE.CylinderGeometry(0.3, 0.035, 0.78, 40), new THREE.MeshStandardMaterial({ map: waffle, roughness: 0.85 }));
  cone.position.y = 0.46;
  g.add(cone);
  const CREAM = '#fffaf0', BERRY = '#ffb9cf';
  g.add(solid([
    cyl(0.3, 0.33, 0.07, 0, 0.035, 0, '#c98f58'), cyl(0.165, 0.17, 0.05, 0, 0.36, 0, '#c98f58'),
    ...[0, 1, 2].map((i) => cyl(0.02, 0.02, 0.3, Math.sin(i * 2.1 + 1.1) * 0.165, 0.2, Math.cos(i * 2.1 + 1.1) * 0.165, '#b67d48')),
  ]));
  g.add(meshOf(mergeParts([
    ball(0.345, 0, 1.0, 0, CREAM, { sy: 0.92 }, [0.86, 1.03]), ball(0.29, 0, 1.34, 0, BERRY, { sy: 0.95 }, [0.86, 1.06]),
    ...Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * TAU; return ball(0.082 + 0.02 * rnd(i, 3), Math.sin(a) * 0.29, 0.865 - 0.03 * rnd(i, 4), Math.cos(a) * 0.29, CREAM, { sy: 1.15 }, [0.92, 1.02]); }),
    ...Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * TAU + 0.2; return ball(0.072 + 0.018 * rnd(i, 5), Math.sin(a) * 0.25, 1.215 - 0.03 * rnd(i, 6), Math.cos(a) * 0.25, BERRY, { sy: 1.1 }, [0.92, 1.02]); }),
  ]), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35 })));
  const drip = meshOf(mergeParts([ball(0.045, 0, 0, 0, CREAM, { sy: 1.25 }, [1, 1])]), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.2, clearcoat: 1 }), false);
  const trail = meshOf(mergeParts([pill(0.026, 1, 0, 0.5, 0, CREAM, {}, [1, 1])]), drip.material, false);
  g.add(drip, trail);
  return { g, drip, trail };
}
/** The drip: `k` from 0 (just leaving the cream) to 1 (low on the cone). */
function poseDrip(ice, k) {
  const y = mix(0.83, 0.43, k), a = 0.42;
  const r = (h) => 0.035 + 0.265 * ((h - 0.07) / 0.78) + 0.012;
  ice.drip.visible = ice.trail.visible = k > 0.001;
  ice.drip.position.set(Math.sin(a) * r(y), y, Math.cos(a) * r(y));
  ice.trail.position.copy(ice.drip.position);
  V.set(Math.sin(a) * r(0.85), 0.85, Math.cos(a) * r(0.85)).sub(ice.drip.position);
  ice.trail.scale.set(1, V.length() / 1.05, 1);
  ice.trail.quaternion.setFromUnitVectors(UP, V.normalize());
}

/** A fat pillow standing up, whose shape is worked out anew as it is pressed. Half-width, half-height, half-thickness: */
const PW = 0.74, PH = 0.6, PT = 0.34, PU = 44, PV = 34;
function makePillow() {
  const count = (PU + 1) * (PV + 1);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 2 * 3), 3));
  const uv = new Float32Array(count * 2 * 2), index = [];
  for (let side = 0; side < 2; side += 1) {
    for (let j = 0; j <= PV; j += 1) for (let i = 0; i <= PU; i += 1) uv.set([(i / PU) * 4, (j / PV) * 3.3], (side * count + j * (PU + 1) + i) * 2);
    for (let j = 0; j < PV; j += 1) for (let i = 0; i < PU; i += 1) {
      const a = side * count + j * (PU + 1) + i, b = a + 1, c = a + PU + 1, d = c + 1;
      if (side) index.push(a, c, b, b, c, d); else index.push(a, b, c, b, d, c);
    }
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.setIndex(index);
  const dotted = picture(128, 128, (c) => {
    c.fillStyle = '#ff9dbf'; c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#fff2f6'; for (const [x, y] of [[32, 32], [96, 96]]) { c.beginPath(); c.arc(x, y, 13, 0, TAU); c.fill(); }
  });
  dotted.wrapS = dotted.wrapT = THREE.RepeatWrapping;
  const mesh = meshOf(geometry, new THREE.MeshStandardMaterial({ map: dotted, roughness: 0.95 }));
  mesh.frustumCulled = false;
  const g = new THREE.Group();
  g.add(mesh);
  const pillow = { g, mesh, last: null };
  posePillow(pillow, 0, 0);
  return pillow;
}
/** `press` 0 to 1: pushed in from its right side. `lie` 0 to 1: a cheek laid on its right shoulder. */
function posePillow(p, press, lie) {
  const key = `${press.toFixed(3)} ${lie.toFixed(3)}`;
  if (p.last === key) return;
  p.last = key;
  const position = p.mesh.geometry.getAttribute('position');
  let n = 0;
  for (let side = 0; side < 2; side += 1) {
    for (let j = 0; j <= PV; j += 1) for (let i = 0; i <= PU; i += 1) {
      const u = -Math.cos((i / PU) * Math.PI), v = -Math.cos((j / PV) * Math.PI);
      let x = PW * u * (1 - 0.1 * (1 - v * v)) * (1 + 0.04 * press), y = PH * v * (1 - 0.1 * (1 - u * u)) * (1 + 0.05 * press);
      let z = (side ? -1 : 1) * PT * Math.sqrt(Math.max(0, (1 - u ** 4) * (1 - v ** 4))) * (1 + 0.16 * press);
      const near = Math.exp(-((y - 0.03) ** 2) / 0.075) * smooth((x + 0.25) / (PW + 0.2));
      x -= 0.6 * press * near;
      z *= 1 - 0.3 * press * near;
      const shoulder = Math.exp(-((x - 0.5) ** 2) / 0.06) * smooth((y + 0.1) / PH);
      y -= 0.3 * lie * shoulder;
      position.setXYZ(n, x, y + PH * 0.96, z);
      n += 1;
    }
  }
  position.needsUpdate = true;
  p.mesh.geometry.computeVertexNormals();
}

/** A grey stone with chipped flat sides, about 1.05 m tall, and a small ball. */
function makeStone() {
  const g = new THREE.Group();
  const geometry = new THREE.IcosahedronGeometry(1, 5);
  const position = geometry.getAttribute('position');
  const flats = Array.from({ length: 22 }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / 22, a = i * 2.39996 + rnd(i, 2) * 0.5, r = Math.sqrt(1 - y * y);
    return { n: new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), d: 0.8 + 0.11 * rnd(i, 9) };
  });
  const colour = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i += 1) {
    V.fromBufferAttribute(position, i);
    let side = 30;
    flats.forEach(({ n, d }, f) => { const far = V.dot(n) - d; if (far > 0) { V.addScaledVector(n, -far); side = f; } });
    V.set(V.x * 0.78, V.y * 0.68 + 0.5, V.z * 0.6);
    if (V.y < 0) V.y = -0.02;
    position.setXYZ(i, V.x, V.y, V.z);
    C.set('#7f8793').multiplyScalar(0.72 + 0.26 * V.y + 0.2 * rnd(side, 21) + 0.05 * Math.sin(V.x * 31 + V.y * 17) * Math.sin(V.z * 29 + V.y * 23));
    colour.set([C.r, C.g, C.b], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  geometry.computeVertexNormals();
  g.add(meshOf(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })));
  // The little ball stands beside the stone, not on it: it is moved on its own.
  const toy = new THREE.Group();
  toy.add(meshOf(new THREE.SphereGeometry(0.13, 26, 18), glossy('#ff7a3c', 0.4)));
  toy.add(solid([{ geometry: new THREE.TorusGeometry(0.127, 0.014, 8, 34), matrix: place(0, 0, 0), color: '#fff6dd' }, { geometry: new THREE.TorusGeometry(0.127, 0.014, 8, 34), matrix: place(0, 0, 0, { ry: Math.PI / 2 }), color: '#fff6dd' }], false));
  return { g, toy };
}

/** A small plump heart, one unit wide. */
function heartShape() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.42);
  s.bezierCurveTo(-0.16, -0.26, -0.5, -0.02, -0.5, 0.22); s.bezierCurveTo(-0.5, 0.42, -0.36, 0.5, -0.24, 0.5);
  s.bezierCurveTo(-0.12, 0.5, -0.03, 0.43, 0, 0.32); s.bezierCurveTo(0.03, 0.43, 0.12, 0.5, 0.24, 0.5);
  s.bezierCurveTo(0.36, 0.5, 0.5, 0.42, 0.5, 0.22); s.bezierCurveTo(0.5, -0.02, 0.16, -0.26, 0, -0.42);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 4, curveSegments: 12 });
  g.translate(0, 0, -0.06);
  return g;
}

/* ----------------------------------------------------------- the words -- */

/** A glyph's outline as shapes, in em (the font has y down; the room has it up). */
function shapesOf(glyph, em, shift) {
  const path = new THREE.ShapePath();
  const x = (v) => (v + shift) / em, y = (v) => -v / em;
  for (const c of glyph.commands) {
    if (c[0] === 'M') path.moveTo(x(c[1]), y(c[2]));
    else if (c[0] === 'L') path.lineTo(x(c[1]), y(c[2]));
    else if (c[0] === 'Q') path.quadraticCurveTo(x(c[1]), y(c[2]), x(c[3]), y(c[4]));
    else if (c[0] === 'C') path.bezierCurveTo(x(c[1]), y(c[2]), x(c[3]), y(c[4]), x(c[5]), y(c[6]));
    else if (c[0] === 'Z') path.currentPath?.closePath();
  }
  return path.toShapes(false);
}
const CAP = 0.714; // the font's capital height, in em
/** A word in solid letters, one unit tall, standing on its own foot, its middle at 0. */
function wordGeometry({ unitsPerEm, glyphs }, text) {
  const shapes = [];
  let pen = 0;
  for (const char of text) {
    if (char === ' ') { pen += 0.42 * unitsPerEm; continue; }
    const glyph = glyphs[char];
    if (!glyph) throw new Error(`describeplay: no outline for "${char}"`);
    shapes.push(...shapesOf(glyph, unitsPerEm, pen));
    pen += glyph.advance + 0.075 * unitsPerEm;
  }
  const geometry = new THREE.ExtrudeGeometry(shapes, { depth: 0.13, bevelEnabled: true, bevelThickness: 0.026, bevelSize: 0.024, bevelSegments: 4, curveSegments: 12 });
  geometry.computeBoundingBox();
  const b = geometry.boundingBox;
  geometry.translate(-(b.min.x + b.max.x) / 2, 0.024, -(b.min.z + b.max.z) / 2);
  geometry.scale(1 / CAP, 1 / (CAP + 0.048), 1 / CAP);
  geometry.computeBoundingBox();
  return geometry;
}
function wordMesh(geometry, color) {
  const side = new THREE.Color(color).multiplyScalar(0.66);
  const mesh = new THREE.Mesh(geometry, [glossy(color, 0.38, { emissive: color, emissiveIntensity: 0.12 }), new THREE.MeshStandardMaterial({ color: side, roughness: 0.5 })]);
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  const g = new THREE.Group();
  g.add(mesh);
  g.visible = false;
  return g;
}
/** A Hindi word on a small white card with round corners. Its size is measured from the ink, so no mark is ever cut. Its place is the middle of its foot. */
function hindiCard(text, high) {
  const size = 150;
  const g = new THREE.Group();
  g.visible = false;
  const draw = (family) => {
    const c = document.createElement('canvas').getContext('2d');
    const font = `600 ${size}px ${family}`;
    c.font = font;
    const m = c.measureText(text);
    const left = m.actualBoundingBoxLeft ?? 0, right = m.actualBoundingBoxRight ?? m.width;
    const wide = Math.ceil(left + right + size * 0.7), tall = Math.round(size * 1.62);
    const map = picture(wide, tall, (k) => {
      k.fillStyle = '#fff0b8'; k.beginPath(); k.roundRect(2, 2, wide - 4, tall - 4, size * 0.3); k.fill();
      k.font = font; k.fillStyle = '#2b2440';
      k.fillText(text, size * 0.35 + left, tall / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    });
    const mesh = meshOf(new THREE.PlaneGeometry((high * wide) / tall, high), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, fog: false, alphaTest: 0.02 }), false);
    mesh.position.y = high / 2;
    g.clear(); g.add(mesh);
  };
  const face = new FontFace('DescribeDevanagari', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)');
  face.load().then((f) => { document.fonts.add(f); draw('DescribeDevanagari'); }, () => draw('sans-serif'));
  return g;
}

/** The nine: word, Hindi, colour; its size when it is taught (tall, and how much narrower than drawn); its size in the last step. */
const NINE = [
  { key: 'big', word: 'BIG', hindi: 'बड़ा', color: '#6a45c9', tall: 0.7, thin: 1, wall: 0.27 },
  { key: 'small', word: 'SMALL', hindi: 'छोटा', color: '#0d97a5', tall: 0.2, thin: 1, wall: 0.13 },
  { key: 'tall', word: 'TALL', hindi: 'लंबा', color: '#2f9e44', tall: 0.78, thin: 0.56, wall: 0.31 },
  { key: 'red', word: 'RED', hindi: 'लाल', color: '#e0101c', tall: 0.44, thin: 1, wall: 0.21 },
  { key: 'hot', word: 'HOT', hindi: 'गरम', color: '#ea4a00', tall: 0.44, thin: 1, wall: 0.16 },
  { key: 'cold', word: 'COLD', hindi: 'ठंडा', color: '#2f9be8', tall: 0.44, thin: 1, wall: 0.16 },
  { key: 'soft', word: 'SOFT', hindi: 'नरम', color: '#f0689f', tall: 0.44, thin: 1, wall: 0.16 },
  { key: 'hard', word: 'HARD', hindi: 'कठोर', color: '#6f7783', tall: 0.44, thin: 1, wall: 0.16 },
  { key: 'happy', word: 'HAPPY', hindi: 'खुश', color: '#f9a800', tall: 0.42, thin: 1, wall: 0.2 },
];
/** Where a taught word stands: always here, up on the right, over the girl. */
const WORD = { x: 1.2, y: 1.36, z: -2.7, card: 0.34, gap: 0.06 };
/** The girl's own place, under the words. */
const HER = { x: 1.2, z: -2.2 };
/** Where the elephant stands when he has come, how far he is turned to the girl, and his size: twice as high as she is. */
const HIM = { x: -1.12, z: -3.1, turn: 0.7, size: 0.86 };
/** Where the giraffe stands. */
const IT = { x: -0.62, z: -3.05, turn: 0.8, size: 0.84 };
/** The two steps at the back of the last scene, and what stands where: the size of each thing there, and how high its word is over its foot. */
const TIER = { high: 1.02, front: -2.78, back: -3.45, wide: 2.5 };
const CELLS = [
  { x: -2.02, y: TIER.high, z: -3.1, size: 0.3, word: 0.93, turn: 0.6 },
  { x: -1.02, y: TIER.high, z: -3.1, size: 0.36, word: 0.46, turn: 0.2 },
  { x: 1.02, y: TIER.high, z: -3.1, size: 0.3, word: 1.15, turn: 0.75 },
  { x: 2.02, y: TIER.high, z: -3.1, size: 0.68, word: 0.76, turn: 0 },
  { x: -1.62, y: 0, z: -2.2, size: 0.52, word: 0.69, turn: 0 },
  { x: -0.86, y: 0, z: -2.2, size: 0.41, word: 0.69, turn: 0 },
  { x: 0.88, y: 0, z: -2.2, size: 0.46, word: 0.69, turn: 0 },
  { x: 1.65, y: 0, z: -2.2, size: 0.5, word: 0.69, turn: 0 },
  { x: 0, y: 1.8, z: -2.9, size: 1, word: 0, turn: 0 },
];

/* ------------------------------------------------------------ the play -- */

AFRAME.registerComponent('describeplay', {
  schema: {
    acts: { type: 'string', default: '' },
    /** How far the top of the stand is above the ground: the entity's own height. */
    stand: { type: 'number', default: 0.5 },
    /** When the single word is said, steps 2 to 10, for each language. */
    words: { type: 'string', default: '' },
    /** On the first step: when "describing words" is said, and "let's look!". */
    hello: { type: 'string', default: '' },
    /** On the last step: when each of the nine is said, then the sentence. */
    roll: { type: 'string', default: '' },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    this.at = { words: table(this.data.words), hello: table(this.data.hello), roll: table(this.data.roll) };
    const root = new THREE.Group();
    this.root = root;
    this.el.setObject3D('mesh', root);
    const H = this.data.stand;
    const add = (o) => { root.add(o); return o; };

    // The page, and the round of light on it.
    this.RADIUS = 46;
    this.page = add(pageDome(this.RADIUS));
    this.now = CALM.map((c) => new THREE.Color(c));
    this.want = CALM.map((c) => new THREE.Color(c));
    paintPage(this.page, this.now[0], this.now[1], this.RADIUS);
    this.round = add(meshOf(new THREE.CircleGeometry(2.8, 96), new THREE.MeshBasicMaterial({ color: CALM[2], fog: false, toneMapped: false }), false));
    this.round.position.set(0, 1.72, -5);

    // The stand: a low oval, cream on top, with a soft shoulder.
    const wide = 2.55, deep = 1.35;
    const oval = new THREE.LatheGeometry([[1, -H], [1, -0.09], [0.996, -0.05], [0.985, -0.02], [0.97, -0.004], [0.95, 0], [0, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 96);
    const stand = solid([{ geometry: oval, matrix: place(0, 0, 0, { sx: wide, sz: deep }), color: '#ffebc6', shade: [0.8, 1] }], false);
    stand.position.set(0, 0, -2.75);
    stand.userData.receiveShadow = true;
    add(stand);

    // The step at the back for the first and the last scene.
    const box = new THREE.Shape();
    const w = TIER.wide, h = TIER.high, r = 0.12;
    box.moveTo(-w, -0.1); box.lineTo(w, -0.1); box.lineTo(w, h - r); box.quadraticCurveTo(w, h, w - r, h); box.lineTo(-w + r, h); box.quadraticCurveTo(-w, h, -w, h - r); box.lineTo(-w, -0.1);
    const step = new THREE.ExtrudeGeometry(box, { depth: TIER.front - TIER.back - 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 4, curveSegments: 10 });
    this.tier = add(solid([{ geometry: step, color: '#ffe7bf', shade: [0.9, 1.02] }], false));
    this.tier.position.set(0, -0.03, TIER.back + 0.03);
    this.tier.userData.receiveShadow = true;

    // The little stool the mouse hops onto, close to the child.
    this.stool = add(new THREE.Group());
    this.stool.add(solid([
      cyl(0.25, 0.25, 0.06, 0, -0.03, 0, '#ffd98a'), cyl(0.235, 0.21, 0.05, 0, -0.085, 0, '#e9a94c'),
      ...[0.8, 2.36, 3.9, 5.5].map((a) => cyl(0.03, 0.035, 0.85, Math.sin(a) * 0.17, -0.5, Math.cos(a) * 0.17, '#e9a94c')),
    ]));

    this.girl = makeGirl(1.15);
    add(this.girl.group);
    this.toys = {
      big: makeElephant(), small: makeMouse(), tall: makeGiraffe(), red: makeApple(), hot: makeTea(), cold: makeIce(), soft: makePillow(), hard: makeStone(),
    };
    for (const toy of Object.values(this.toys)) add(toy.g);
    add(this.toys.hard.toy);

    // Light and air.
    this.halos = NINE.map((n) => add(sprite(softRound(), '#ffe27a')));
    this.puffs = pool(24, mist, '#ffffff').map(add);
    this.breath = pool(9, mist, '#ffffff').map(add);
    this.stars = pool(16, glint, '#ffffff').map(add);
    const heart = heartShape();
    this.hearts = Array.from({ length: 9 }, (_, i) => {
      const m = add(meshOf(heart, new THREE.MeshStandardMaterial({ color: ['#ff6f91', '#ffb400', '#ff8fb0'][i % 3], roughness: 0.5, emissive: ['#ff6f91', '#ffb400', '#ff8fb0'][i % 3], emissiveIntensity: 0.25 }), false));
      m.visible = false;
      return m;
    });

    // The words: as they are taught, and again (smaller) for the last scene.
    this.cards = NINE.map((n) => add(hindiCard(n.hindi, WORD.card)));
    this.titleCard = add(hindiCard('विशेषण', 0.29));
    this.words = []; this.wall = [];
    loadOutlines().then((font) => {
      if (!this.root) return;
      NINE.forEach((n) => {
        const geometry = wordGeometry(font, n.word);
        this.words.push(add(wordMesh(geometry, n.color)));
        this.wall.push(add(wordMesh(geometry, n.color)));
      });
      this.title = add(wordMesh(wordGeometry(font, 'DESCRIBING WORDS'), '#6a45c9'));
    }).catch((error) => console.warn(String(error)));
  },

  /** Go over to this act's page in about half a second. */
  paint(act, delta) {
    const want = PAGES[act] ?? CALM;
    let far = 0;
    this.want.forEach((c, i) => {
      c.set(want[i]);
      far += Math.abs(c.r - this.now[i].r) + Math.abs(c.g - this.now[i].g) + Math.abs(c.b - this.now[i].b);
    });
    if (far === 0) return;
    const k = far < 0.01 ? 1 : Math.min(1, (delta || 16) / 280);
    this.now.forEach((c, i) => c.lerp(this.want[i], k));
    paintPage(this.page, this.now[0], this.now[1], this.RADIUS);
    this.round.material.color.copy(this.now[2]);
  },

  /** Stand a thing in its place in the first and the last scene. */
  inCell(i, k, lift = 0) {
    const toy = this.toys[NINE[i].key], c = CELLS[i];
    if (!toy) return;
    toy.g.visible = k > 0.01;
    toy.g.position.set(c.x, c.y + lift, c.z);
    toy.g.rotation.set(0, c.turn, 0);
    toy.g.scale.setScalar(Math.max(0.001, c.size * k));
  },

  tick(time, delta) {
    if (!showing(this.el)) return;
    const number = Math.max(1, stepNumber());
    const act = this.acts[number - 1] ?? 'hello', last = this.acts[number - 2] ?? '';
    const t = stepSeconds(), T = lessonSeconds();
    const { girl, toys } = this;
    const lang = spoken();
    const of = (kind) => this.at[kind][lang] ?? this.at[kind].en;
    const nth = NINE.findIndex((n) => n.key === act);
    const W = nth >= 0 ? of('words')[nth] : 0;

    this.page.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    this.round.visible = this.page.visible;
    // RED: the round of light turns at the word itself.
    this.paint(act === 'red' && t < W - 0.1 ? 'calm' : act, delta);

    /* Everything put away; the act brings out what it needs. */
    restGirl(girl);
    for (const toy of Object.values(toys)) toy.g.visible = false;
    toys.hard.toy.visible = false; this.stool.visible = false; this.tier.visible = false;
    for (const list of [this.halos, this.puffs, this.breath, this.stars, this.hearts, this.words, this.wall, this.cards]) for (const o of list) o.visible = false;
    this.stars.forEach((s) => s.material.color.set(act === 'hard' ? '#ff9d2e' : '#ffffff'));
    this.titleCard.visible = false;
    if (this.title) this.title.visible = false;
    girl.cloth.color.set(FROCK);

    /* The moves the acts share. */
    const blink = (mouth, brows = 0) => look(girl, (T + 0.8) % 3.6 < 0.13 ? 'shut' : 'open', mouth, brows);
    const stand = (x, z, turn = 0) => { girl.group.position.set(x, 0, z); girl.group.rotation.y = turn; };
    /** From one place to another on her own feet, over a stretch of the step; then she turns to `turn`. */
    const walk = (a, b, from, to, turn = 0) => {
      const k = ramp(t, from, to), mid = Math.sin(Math.PI * clamp01((t - from) / (to - from)));
      const way = Math.atan2(b[0] - a[0], b[1] - a[1]);
      stand(mix(a[0], b[0], k), mix(a[1], b[1], k), mix(way * 0.7, turn, ramp(t, to - 0.25, to + 0.15)));
      if (mid > 0.01) {
        girl.legs.forEach((l, i) => { l.rotation.x = 0.7 * mid * Math.sin(t * 15 + i * Math.PI); });
        girl.body.position.y = 0.03 * mid * Math.abs(Math.sin(t * 15));
        [0, 1].forEach((i) => hand(girl, i, (i ? 1 : -1) * 0.2, 0.29, 0.05 + 0.12 * mid * Math.sin(t * 15 + i * Math.PI)));
      }
    };
    /** Both arms up and shaking. */
    const cheer = (much) => [0, 1].forEach((i) => handMix(girl, i, DOWNHAND(i), [(i ? 1 : -1) * (0.3 + 0.03 * Math.sin(T * 9 + i)), 0.8, 0.05], much));
    /** A glint of light at a place. */
    const spark = (i, x, y, z, size, much) => put(this.stars[i], x, y, z, size * (0.6 + 0.4 * Math.abs(Math.sin(T * 5 + i))), much, 0.3 * Math.sin(T * 2 + i));
    /** The taught word: it lands in its place at `W`, and its Hindi card comes after it. */
    const teach = (i, at, leave = 0) => {
      const n = NINE[i], g = this.words[i], card = this.cards[i];
      if (!g) return;
      const u = t - at + 0.14;
      const k = leave ? 1 - ramp(t, 0, 0.22) : pop(u, 0, 0.3);
      g.visible = k > 0.01;
      const fall = leave ? 0 : 0.5 * (1 - clamp01(u / 0.22)) ** 2;
      const thud = leave ? 0 : Math.exp(-Math.max(0, u - 0.22) * 7) * Math.sin(Math.max(0, u - 0.22) * 22) * (n.key === 'hard' ? 0 : 0.2);
      const grow = n.key === 'tall' && !leave ? 0.35 + 0.65 * ramp(u, 0.2, 0.9) : 1;
      g.position.set(WORD.x, WORD.y + WORD.card + WORD.gap + fall, WORD.z);
      g.scale.set(n.tall * n.thin * k * (1 + thud * 0.6), n.tall * k * grow * (1 - thud), Math.min(0.5, n.tall) * k);
      const c = leave ? k : pop(u, 0.5, 0.3);
      card.visible = c > 0.01;
      card.position.set(WORD.x, WORD.y, WORD.z);
      card.scale.setScalar(Math.max(0.001, c));
    };
    /** A thing in its teaching place: it pops up as the step begins, and on the next step it is gone in a blink. */
    const stage = (key, x, z, size, turn = 0) => {
      const { g } = toys[key];
      const k = act === key ? pop(t, 0.02, 0.4) : 1 - ramp(t, 0, 0.25);
      g.visible = k > 0.01;
      g.position.set(x, 0, z); g.rotation.set(0, turn, 0); g.scale.setScalar(Math.max(0.001, size * k));
      return g;
    };
    /** Steam that goes up from a place: `much` of it. */
    const steam = (x, y, z, wide, high, size, much, n = 14) => {
      for (let i = 0; i < n; i += 1) {
        // Evenly spaced as they rise, swaying from side to side, so it reads as steam and not as smoke rings.
        const k = (T * 0.34 + i / n) % 1, side = (i % 3) - 1;
        put(this.puffs[i], x + side * wide * 0.36 + wide * 0.3 * Math.sin(k * 6.5 + side * 1.7 + T * 0.5) * (0.3 + k), y + k * high, z + 0.015 * (i % 5), size * (0.55 + 0.85 * k), much * Math.min(1, k * 7) * (1 - k) ** 0.75);
      }
    };
    const heartsUp = (x, y, z, wide, high, much, big = 0.15) => this.hearts.forEach((m, i) => {
      const k = (T * 0.34 * (0.8 + 0.4 * rnd(i, 15)) + i / 9) % 1;
      const size = much * big * (0.7 + 0.5 * rnd(i, 16)) * Math.min(1, k * 6) * (1 - ramp(k, 0.75, 1));
      m.visible = size > 0.004;
      // To either side of her, never across her face.
      const side = i % 2 ? 1 : -1;
      m.position.set(x + side * (0.42 + rnd(i, 17) * wide) + 0.04 * Math.sin(T * 2 + i), y + k * high, z);
      m.scale.setScalar(Math.max(0.001, size)); m.rotation.set(0, 0.3 * Math.sin(T * 1.5 + i), 0.2 * Math.sin(T * 2.2 + i * 2));
    });

    // What the last step taught leaves as this one begins.
    const before = NINE.findIndex((n) => n.key === last);
    if (before >= 0 && t < 0.3 && act !== 'all') teach(before, 0, 1);
    if (t < 0.3 && act !== 'all') {
      if (last === 'tall') { stage('tall', IT.x, IT.z, IT.size, IT.turn); poseGiraffe(toys.tall, { T }); }
      if (last === 'red') stage('red', -0.55, -2.05, 1.12);
      if (last === 'hot') stage('hot', -0.55, -1.95, 1);
      if (last === 'cold') stage('cold', -0.5, -2.1, 1);
      if (last === 'soft') { stage('soft', -0.45, -2.1, 1); posePillow(toys.soft, 0, 0); }
      if (last === 'hard') stage('hard', -0.55, -2.1, 1);
    }

    const A = [HER.x, HER.z];
    switch (act) {
      case 'big': {
        // He walks in from the back, growing as he comes, and stops with a stamp at the word.
        const come = clamp01(t / Math.max(1, W - 0.1)), k = 1 - (1 - come) ** 1.6;
        const e = toys.big;
        e.g.visible = true;
        e.g.position.set(mix(-1.8, HIM.x, k), hop(t, W - 0.1, 0.07, 0.25), mix(-3.45, HIM.z, k));
        e.g.rotation.y = HIM.turn;
        e.g.scale.setScalar(mix(0.3, HIM.size, k));
        const raise = during(t, W + 1.3, W + 4.3, 0.7) + during(t, W + 5.8, 99, 0.7);
        poseElephant(e, { T, walk: 1 - ramp(t, W - 0.35, W), raise, flap: 0.4 + raise });
        this.tier.visible = t < 0.3; this.tier.position.y = -0.03 - 1.1 * ramp(t, 0, 0.28);
        // She looks up and up at him, and opens her arms: this big!
        walk([0, -2.0], A, 0, 0.8, -0.5);
        const up = ramp(t, 0.6, W);
        girl.head.rotation.set(-0.34 * up, -0.12, 0.05 * up);
        gaze(girl, -0.9, 0.9 * up);
        blink(t < W ? 'oh' : 'laugh', up);
        if (t > 0.9) {
          const open = ramp(t, W - 0.15, W + 0.45) * (0.86 + 0.14 * Math.cos((t - W) * 2.6));
          [0, 1].forEach((i) => handMix(girl, i, DOWNHAND(i), [(i ? 1 : -1) * 0.46, 0.72 + 0.03 * Math.sin(T * 3), 0.08], open));
          girl.body.position.y = hop(t, W, 0.07) + 0.02 * open * Math.abs(Math.sin(T * 3));
        }
        break;
      }

      case 'small': {
        // The elephant steps back to the left and looks down; by his great foot there is a mouse.
        const e = toys.big, back = ramp(t, 0, 0.8);
        e.g.visible = true;
        e.g.position.set(HIM.x - 0.3 * back, 0, HIM.z);
        e.g.rotation.y = HIM.turn;
        e.g.scale.setScalar(HIM.size);
        poseElephant(e, { T, walk: during(t, 0, 0.8, 0.2), down: 0.2 * back, flap: 0.2 });
        const m = toys.small, foot = [-0.24, 0, -2.0], seat = [0.22, 0.31, -1.22];
        const run = ramp(t, 0.05, 0.75), GO = Math.max(3.2, W + 1.1);
        const half = [-0.12, 0, -1.7];
        const j1 = clamp01((t - GO) / 0.4), j2 = clamp01((t - GO - 0.5) / 0.5);
        const from = j2 > 0 ? half : foot, to = j2 > 0 ? seat : half, j = j2 > 0 ? j2 : j1;
        m.g.visible = t > 0.04;
        m.g.position.set(j ? mix(from[0], to[0], j) : mix(-0.85, foot[0], run), mix(from[1], to[1], j) + (j2 > 0 ? 0.24 : 0.14) * 4 * j * (1 - j) + 0.02 * Math.abs(Math.sin(t * 22)) * (1 - run), j ? mix(from[2], to[2], j) : foot[2]);
        m.g.rotation.y = mix(1.3, 0.28, ramp(t, 0.65, 0.9));
        m.g.scale.setScalar(0.42);
        const sat = t > GO + 1;
        poseMouse(m, { T, busy: sat ? during(t, GO + 1.6, GO + 3, 0.2) : 0 });
        m.body.scale.y = 1 - 0.12 * (during(t, GO + 0.36, GO + 0.52, 0.06) + during(t, GO + 0.97, GO + 1.15, 0.07));
        const rise = ramp(t, GO - 0.7, GO - 0.2);
        this.stool.visible = rise > 0.01;
        this.stool.position.set(seat[0], seat[1] - 0.75 * (1 - rise), seat[2]);
        // She bends to see, finger and thumb nearly together: this small.
        stand(...A, -0.45);
        const bend = ramp(t, 0.2, 0.9);
        girl.body.rotation.x = 0.1 * bend;
        girl.head.rotation.set(0.14 * bend, -0.12, -0.08 * bend);
        gaze(girl, -0.8, -0.8);
        blink(t > W ? 'laugh' : 'smile', 0.6);
        const show = ramp(t, Math.min(W - 0.3, 1.2), W + 0.1);
        handMix(girl, 0, DOWNHAND(0), [-0.3, 0.6 + 0.01 * Math.sin(T * 4), 0.17], show);
        // Her forearm straight up beside her face, the finger and thumb flat to the child: seen from the side it is only a finger pointing.
        if (show > 0.02) {
          const arm = girl.arms[0], S = girl.shoulders[0];
          const elbow = new THREE.Vector3(-0.255, 0.475, 0.05);
          arm.fore.position.lerp(elbow, show);
          arm.fore.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.45, Math.PI + 0.3, 'YXZ')), show);
          arm.up.quaternion.setFromUnitVectors(DOWN, W1.subVectors(arm.fore.position, S).normalize());
          arm.pinch.visible = show > 0.5;
          arm.pinch.scale.setScalar(1.2);
          arm.pinch.position.y = 0.068; // made bigger, it is drawn back down onto the hand
        }
        handMix(girl, 1, DOWNHAND(1), [0.15, 0.36, 0.16], bend);
        break;
      }

      case 'tall': {
        if (t < 0.3) { const e = toys.big; e.g.visible = true; e.g.position.set(HIM.x - 0.3, 0, HIM.z); e.g.rotation.y = HIM.turn; e.g.scale.setScalar(Math.max(0.001, HIM.size * (1 - ramp(t, 0, 0.25)))); toys.small.g.visible = true; toys.small.g.position.set(0.22, 0.31, -1.22); toys.small.g.scale.setScalar(Math.max(0.001, 0.42 * (1 - ramp(t, 0, 0.2)))); this.stool.visible = true; this.stool.position.set(0.22, 0.31 - 1.2 * ramp(t, 0.05, 0.28), -1.22); }
        // Its head begins down by hers, and goes up, and up, past the word.
        stage('tall', IT.x, IT.z, IT.size, IT.turn);
        const up = ramp(t, 0.7, W + 0.5);
        poseGiraffe(toys.tall, { T, up, look: 0.16 + 0.2 * ramp(t, W + 1.4, W + 2.2), turn: -0.25 * up });
        const to = [0.2, -2.72];
        walk(A, to, 0.1, 1.0, -0.6);
        // On tiptoe, one arm as high as it will go: only to its knee.
        const tip = ramp(t, W + 0.1, W + 0.7) * (0.75 + 0.25 * Math.sin((t - W) * 4));
        girl.head.rotation.set(-0.42 * ramp(t, 0.9, W), 0, 0);
        gaze(girl, -0.6, 1);
        blink(t < W + 0.2 ? 'oh' : 'laugh', 1);
        if (t > 1.05) {
          girl.body.position.y += 0.055 * tip;
          girl.legs.forEach((l) => { l.userData.shoe.rotation.x = 0.6 * tip; });
          const reach = ramp(t, W, W + 0.6);
          // The nearer front leg's knee, where it stands.
          const c = Math.cos(IT.turn), n = Math.sin(IT.turn);
          if (reach > 0.02) { handAt(girl, 0, mix(0.1, IT.x + (0.19 * c + 0.34 * n) * IT.size + 0.09, reach), mix(0.4, 1.05 * IT.size + 0.04, reach), mix(-2.4, IT.z + (-0.19 * n + 0.34 * c) * IT.size + 0.06, reach)); }
          handMix(girl, 1, DOWNHAND(1), [0.28, 0.42, 0.05], reach);
        }
        break;
      }

      case 'red': {
        stage('red', -0.55, -2.05, 1.12, 0.12 * Math.sin(T * 1.1));
        const lit = ramp(t, W - 0.1, W + 0.4);
        toys.red.skin.emissiveIntensity = 0.1 + 0.22 * lit;
        toys.red.shine.material.opacity = 0.35 + 0.4 * lit;
        toys.red.g.position.y = hop(t, W, 0.09);
        // Everything else goes pale.
        girl.cloth.color.set(FROCK).lerp(C.set('#e4f1f0'), 0.8 * lit);
        // She rubs it till it shines, then claps her hands to her cheeks.
        const near = during(t, 0.2, W + 0.2, 0.4) + during(t, W + 3.2, 99, 0.5);
        const x = mix(HER.x, 0.42, near);
        stand(x, mix(HER.z, -2.05, near), -0.75);
        girl.legs.forEach((l, i) => { l.rotation.x = 0.4 * Math.sin(t * 14 + i * Math.PI) * 4 * near * (1 - near); });
        const rub = near > 0.8;
        if (rub) {
          handAt(girl, 0, -0.55 + 0.6, 0.62 + 0.13 * Math.sin(t * 9), -1.88 + 0.05 * Math.cos(t * 9));
          hand(girl, 1, 0.17, 0.36, 0.12);
        } else { const k = ramp(t, W + 0.1, W + 0.5) * (1 - near); handMix(girl, 0, DOWNHAND(0), [-0.19, 0.7, 0.14], k); handMix(girl, 1, DOWNHAND(1), [0.19, 0.7, 0.14], k); }
        gaze(girl, -0.9, 0);
        blink(t > W ? 'laugh' : 'smile', lit);
        girl.body.position.y = 0.03 * lit * (1 - near) * Math.abs(Math.sin(T * 5));
        [[-0.83, 0.84, 0.3], [-0.2, 0.72, 0.2], [-0.95, 0.4, 0.16]].forEach(([sx, sy, s], i) => spark(i, sx, sy, -1.4, s, (rub ? 0.5 : 0) + lit * (0.6 + 0.4 * Math.sin(T * 4 + i * 2))));
        break;
      }

      case 'hot': {
        stage('hot', -0.55, -1.95, 1);
        const more = 0.7 + 0.3 * ramp(t, W - 0.1, W + 0.5);
        steam(-0.55, 0.86, -1.9, 0.66, 1.2, 0.44, ramp(t, 0.3, 0.9) * more, 24);
        // One finger to the glass; ouch! it is snatched away and shaken; then she blows: foo, foo.
        const OUCH = Math.min(W - 0.35, 1.45);
        const near = 1 - 0.55 * ramp(t, OUCH, OUCH + 0.3);
        stand(mix(1.1, 0.36, near * ramp(t, 0.1, 0.6)), -1.98, -0.85);
        const touch = during(t, OUCH - 0.55, OUCH + 0.04, 0.2), shake = during(t, OUCH + 0.02, OUCH + 1.3, 0.12);
        if (touch > 0.02) handMix(girl, 0, DOWNHAND(0), [-0.05, 0.42, 0.34], touch);
        if (shake > 0.02) handMix(girl, 0, DOWNHAND(0), [-0.2 + 0.07 * Math.sin(t * 28), 0.72, 0.2], shake);
        const B = W + 1.1;
        const foo = Math.max(during(t, B, B + 1.2, 0.2), during(t, B + 1.9, B + 3.1, 0.2));
        const lean = during(t, B - 0.3, B + 3.4, 0.3);
        girl.body.rotation.x = 0.13 * lean - 0.12 * shake;
        girl.head.rotation.set(0.1 * lean - 0.1 * shake, 0, 0.06 * shake);
        gaze(girl, -0.5, -0.5);
        if (shake > 0.4) look(girl, 'tight', 'oh', 1); else if (foo > 0.3) look(girl, 'open', 'oh', 0.4); else blink('smile');
        [0, 1].forEach((i) => { if (lean > 0.02) handMix(girl, i, DOWNHAND(i), [(i ? 1 : -1) * 0.13, 0.46, 0.2], lean); });
        // Her breath goes across to the cup.
        const gx = girl.group.position.x;
        this.breath.forEach((s, i) => { const k = (T * 1.5 + i / 9) % 1; put(s, mix(gx - 0.24, -0.22, k), mix(0.83, 0.92, k) + 0.02 * Math.sin(i * 2), -1.72, 0.13 + 0.3 * k, foo * Math.sin(Math.PI * k)); });
        break;
      }

      case 'cold': {
        stage('cold', -0.5, -2.1, 1);
        poseDrip(toys.cold, ramp(t, 1.6, 7.6));
        // Frost glints round it, and a cold mist slides down off it.
        for (let i = 0; i < 12; i += 1) {
          const a = i * 2.4, r = 0.42 + 0.22 * rnd(i, 8);
          this.stars[i].material.color.set(i % 2 ? '#ffffff' : '#6fc3ff');
          put(this.stars[i], -0.5 + Math.sin(a) * r, 0.75 + 0.95 * rnd(i, 9), -1.72 + 0.2 * Math.cos(a), 0.17 * (0.5 + 0.7 * rnd(i, 10)), ramp(t, 0.4, 1.2) * clamp01(0.35 + 0.75 * Math.sin(T * 2.6 + i * 1.9)), T * 0.4 + i);
        }
        for (let i = 0; i < 12; i += 1) {
          const k = (T * 0.22 + rnd(i, 18)) % 1, side = i % 2 ? 1 : -1;
          put(this.puffs[i], -0.5 + side * (0.24 + 0.34 * k) + 0.05 * Math.sin(T + i), 1.15 - 1.05 * k, -1.86, 0.26 + 0.34 * k, 0.7 * ramp(t, 0.3, 1.2) * Math.sin(Math.PI * k));
        }
        // Brr! She hugs herself and shivers.
        const hug = ramp(t, 0.7, 1.4), shiver = hug * (0.6 + 0.4 * ramp(t, W, W + 0.3)) * (1 - 0.7 * during(t, W + 2.8, W + 3.8, 0.3));
        stand(mix(1.05, 0.62, ramp(t, 0.1, 0.8)) + 0.009 * shiver * Math.sin(T * 46), -2.1, -0.38);
        girl.body.rotation.z = 0.02 * shiver * Math.sin(T * 39);
        girl.head.rotation.set(0.08 * hug, -0.1, 0.03 * shiver * Math.sin(T * 41));
        girl.body.scale.set(1 - 0.03 * hug, 1 - 0.03 * hug, 1);
        handMix(girl, 0, DOWNHAND(0), [0.115, 0.485, 0.125], hug);
        handMix(girl, 1, DOWNHAND(1), [-0.115, 0.44, 0.15], hug);
        gaze(girl, -0.9, 0.2);
        if (t > W - 0.3 && (t - W) % 3 < 1.5) look(girl, 'tight', 'brr', 1); else if (hug > 0.5) look(girl, 'open', 'brr', 1); else blink('smile');
        break;
      }

      case 'soft': {
        stage('soft', -0.42, -2.1, 1);
        // Pressed deep, held, and let go at the word: it puffs back with a wobble. Then once more, and then her cheek on it.
        const again = W + 1.2;
        const push = Math.max(during(t, 0.7, W - 0.02, 0.4), during(t, again, again + 1.3, 0.45));
        const wobble = (at) => (t > at ? 0.24 * Math.exp(-(t - at) * 4.5) * Math.sin((t - at) * 17) : 0);
        const LIE = again + 2.0, lie = ramp(t, LIE, LIE + 0.6);
        posePillow(toys.soft, Math.max(-0.12, push - wobble(W) - wobble(again + 1.3)), lie);
        const edge = -0.42 + PW * 0.92 - 0.55 * push;
        const k = ramp(t, 0.05, 0.55);
        stand(mix(1.15, edge + 0.45, k) - 0.14 * lie, mix(-2.2, -2.02, k) + 0.1 * lie, mix(-0.85, -0.2, lie));
        if (k > 0.8 && lie < 0.5) [0, 1].forEach((i) => handAt(girl, i, edge + 0.0, 0.58 + (i ? 0.1 : -0.06), -2.02 + (i ? -0.12 : 0.14)));
        girl.body.rotation.x = 0.16 * push * (1 - lie);
        if (lie > 0) {
          // Her cheek goes down on the pillow's shoulder, her arm over it.
          girl.body.rotation.z = 0.3 * lie;
          girl.head.rotation.set(0, 0, 0.42 * lie);
          if (lie >= 0.5) { handAt(girl, 0, 0.0, 0.68, -1.72); hand(girl, 1, -0.02, 0.5, 0.22); }
          look(girl, 'happy', 'smile', 0);
          girl.body.position.y = 0.008 * Math.sin(T * 2.2);
        } else {
          gaze(girl, -0.9, -0.1);
          if (t > W && t < again) look(girl, 'happy', 'laugh', 0.6); else blink(push > 0.6 ? 'laugh' : 'smile');
        }
        break;
      }

      case 'hard': {
        stage('hard', -0.55, -2.1, 1);
        const k = ramp(t, 0.05, 0.55);
        stand(mix(1.15, 0.54, k), -1.98, -0.8);
        // Knock, knock, knock: the stone does not move at all.
        const KNOCKS = [0.75, 1.05, 1.35, 4.9, 5.2, 5.5].map((a) => (a < 2 ? a * Math.min(1, W / 1.6) : a + W - 2));
        let hit = 0, away = 1;
        for (const a of KNOCKS) { hit = Math.max(hit, during(t, a - 0.02, a + 0.16, 0.05)); away = Math.min(away, Math.abs(t - a) / 0.15); }
        const busy = Math.max(during(t, 0.5, KNOCKS[2] + 0.3, 0.15), during(t, KNOCKS[3] - 0.3, KNOCKS[5] + 0.3, 0.2));
        const touchX = 0.13, back = 0.2 * smooth(away);
        if (busy > 0.05) { const p = [touchX + back, 0.56 + back * 0.5, -1.86]; handAt(girl, 0, mix(0.35, p[0], busy), mix(0.4, p[1], busy), p[2]); }
        const LAST = KNOCKS.filter((a) => a <= t).pop();
        if (LAST !== undefined) for (let i = 0; i < 5; i += 1) { const u = (t - LAST) / 0.34, a = -0.9 + i * 0.6; put(this.stars[i], touchX - 0.03 + Math.sin(a) * 0.3 * u, 0.62 + Math.cos(a) * 0.3 * u, -1.62, 0.13, u < 1 ? 1 - u : 0, a); }
        // A little ball drops on it and bounces off; the stone is just the same.
        const DROP = W + 0.8, HIT = DROP + 0.42, FLOOR = HIT + 0.85;
        const toy = toys.hard.toy;
        toy.visible = t > DROP; toy.scale.setScalar(1);
        const topY = 1.17;
        if (t < HIT) { const u = clamp01((t - DROP) / 0.42); toy.position.set(-0.5, mix(2.6, topY, u * u), -1.98); } else if (t < FLOOR) {
          const u = (t - HIT) / 0.85; toy.position.set(mix(-0.5, -1.24, u), topY + (0.13 - topY) * u + 4 * 0.62 * u * (1 - u), mix(-1.98, -1.8, u));
        } else { const u = clamp01((t - FLOOR) / 1.1), x = u * 3; toy.position.set(mix(-1.24, -1.42, u), 0.13 + 0.3 * Math.abs(Math.sin(x * Math.PI / 1)) * (1 - u) ** 2, -1.8); }
        toy.rotation.set(0, 0, 3 * Math.min(2.2, Math.max(0, t - HIT)));
        if (t > HIT && t < HIT + 0.4) for (let i = 5; i < 9; i += 1) { const u = (t - HIT) / 0.4, a = -1.2 + (i - 5) * 0.8; put(this.stars[i], -0.5 + Math.sin(a) * 0.35 * u, 1.08 + Math.cos(a) * 0.2 * u, -1.75, 0.14, 1 - u, a); }
        const watch = during(t, DROP, FLOOR + 0.6, 0.3);
        if (watch > 0.02) { girl.head.rotation.set(-0.2 * watch, 0, 0); [0, 1].forEach((i) => handMix(girl, i, DOWNHAND(i), [(i ? 1 : -1) * 0.2, 0.62, 0.18], watch)); }
        gaze(girl, -0.9, watch > 0.5 ? 0.7 : 0);
        blink(t > HIT || hit > 0.5 ? 'laugh' : 'smile', watch);
        if (t > KNOCKS[5] + 0.4) { hand(girl, 0, -0.22, 0.4, 0.12); hand(girl, 1, 0.22, 0.4, 0.12); }
        break;
      }

      case 'happy': {
        toys.hard.toy.scale.setScalar(1);
        toys.hard.toy.visible = t < 0.2 && last === 'hard';
        toys.hard.toy.position.set(-1.42, 0.13, -1.8);
        // The girl herself: she comes close, jumps at the word, twirls, and jumps for joy.
        const to = [-0.42, -1.78];
        walk([0.45, -1.98], to, 0.05, 0.85, 0);
        const spin = ramp(t, W + 1.5, W + 2.7);
        const jumping = t > W - 0.1 && (spin <= 0 || spin >= 1);
        if (t > 0.9) {
          girl.group.rotation.y = TAU * spin + 0.12 * Math.sin(T * 2);
          const beat = (t - W + 0.05) % 0.62 / 0.62;
          const high = jumping ? 0.2 * 4 * beat * (1 - beat) : 0.04;
          girl.body.position.y = high;
          girl.body.scale.set(1, 1 + 0.05 * (jumping ? Math.cos(beat * TAU) * -1 : 0), 1);
          girl.legs.forEach((l, i) => { l.rotation.z = (i ? 1 : -1) * high * 1.6; l.rotation.x = high * 1.2; });
          if (spin > 0 && spin < 1) [0, 1].forEach((i) => hand(girl, i, (i ? 1 : -1) * 0.44, 0.62, 0));
          else cheer(ramp(t, W - 0.25, W + 0.05));
        }
        look(girl, t > W - 0.2 && (t < W + 1.4 || t > W + 2.8) ? 'happy' : 'open', 'laugh', 1);
        put(this.halos[8], to[0], 0.75, -2.35, 2.5, 0.75 * ramp(t, W - 0.1, W + 0.5));
        heartsUp(to[0], 0.25, -1.85, 0.3, 1.2, ramp(t, W, W + 0.5), 0.17);
        break;
      }

      case 'all': {
        // Every thing in its place; each is lit, does its showing, and gets its word, exactly as it is said.
        const roll = of('roll'), SAY = roll[9];
        this.tier.visible = true;
        this.tier.position.y = -0.03 - 1.1 * (1 - ramp(t, 0, 0.22));
        NINE.forEach((n, i) => {
          const at = roll[i], u = t - at, on = during(t, at - 0.06, at + 0.62, 0.12), c = CELLS[i];
          const bounce = hop(t, SAY + 0.25, 0.13, 0.5);
          this.inCell(i, pop(t, 0.02 + i * 0.012, 0.22) * (1 + 0.12 * on), hop(t, at, 0.06, 0.34));
          put(this.halos[i], i === 8 ? 0 : c.x, i === 8 ? 0.6 : c.y + 0.36, i === 8 ? -2.45 : c.z - 0.25, i === 8 ? 2.0 : 1.35, 0.95 * on);
          const g = this.wall[i];
          if (g) {
            const k = pop(u, -0.08, 0.26);
            g.visible = k > 0.01;
            g.position.set(c.x, c.y + c.word + bounce + 0.2 * (1 - clamp01((u + 0.08) / 0.2)) ** 2, c.z + 0.1);
            g.scale.set(n.wall * n.thin * (n.key === 'tall' ? 1.12 : 1) * k, n.wall * k, Math.min(0.2, n.wall) * k);
          }
        });
        const said = (i, long = 0.7) => during(t, roll[i] - 0.05, roll[i] + long, 0.14);
        const all = ramp(t, SAY, SAY + 0.4);
        poseElephant(toys.big, { T, raise: Math.max(said(0), all), flap: 0.3 + all });
        poseMouse(toys.small, { T, busy: Math.max(said(1), all * during(t, SAY, SAY + 2, 0.3)) });
        poseGiraffe(toys.tall, { T, up: 0.35 + 0.65 * ramp(t, roll[2] - 0.1, roll[2] + 0.35), turn: -0.4 });
        toys.red.skin.emissiveIntensity = 0.12 + 0.3 * said(3);
        poseDrip(toys.cold, 0.35);
        const wob = t > roll[6] + 0.3 ? 0.25 * Math.exp(-(t - roll[6] - 0.3) * 5) * Math.sin((t - roll[6] - 0.3) * 18) : 0;
        posePillow(toys.soft, Math.max(-0.12, during(t, roll[6] - 0.02, roll[6] + 0.32, 0.14) - wob), 0);
        steam(CELLS[4].x, 0.5, -2.1, 0.26, 0.24 + 0.1 * said(4), 0.17, (0.5 + 0.5 * said(4)) * ramp(t, 0.3, 0.7), 8);
        toys.cold.g.rotation.z = 0.05 * said(5) * Math.sin(T * 40);
        for (let i = 0; i < 6; i += 1) put(this.stars[i], CELLS[5].x + Math.sin(i * 1.05) * 0.24, 0.42 + 0.1 * (i % 3), -1.95, 0.13, said(5) * (0.5 + 0.5 * Math.sin(T * 9 + i * 2)), i);
        // The stone: the little ball bounces off its top.
        // (It comes from the side, so that it never crosses the word.)
        { const u = (t - roll[7]) / 0.5, toy = toys.hard.toy, x = CELLS[7].x; toy.visible = u > -0.5 && u < 1.6; toy.scale.setScalar(0.7); if (u < 0) toy.position.set(x + 0.36 - 0.7 * u, 0.42 - 0.35 * u, -2.0); else toy.position.set(x + 0.36 + 0.26 * Math.min(1, u), Math.max(0.09, 0.42 + 0.9 * u - 1.4 * u * u), -2.0); }

        // The girl turns to each as it is named, and is herself the last: happy.
        const joy = Math.max(said(8, 0.8), all);
        walk([-0.42, -1.78], [0, -1.95], 0, 0.35, 0);
        let i = roll.findIndex((at, n) => n < 8 && t > at - 0.15 && t < (roll[n + 1] ?? 99) - 0.15);
        if (i > 7) i = -1;
        if (joy > 0.05) {
          const beat = ((t - roll[8]) % 0.6) / 0.6, high = 0.12 * joy * 4 * beat * (1 - beat) * (t > SAY + 3.2 ? 0.4 : 1);
          girl.body.position.y = high;
          girl.legs.forEach((l, n) => { l.rotation.z = (n ? 1 : -1) * high * 1.6; });
          cheer(joy);
          look(girl, 'happy', 'laugh', 1);
          heartsUp(0, 0.9, -2.4, 0.16, 0.7, joy, 0.1);
        } else if (i >= 0 && t > 0.4) {
          const c = CELLS[i], s = c.x < 0 ? 0 : 1, sx = Math.sign(c.x);
          girl.head.rotation.set(c.y ? -0.15 : 0.06, sx * 0.42, 0);
          gaze(girl, sx, c.y ? 0.8 : -0.3);
          const far = Math.abs(c.x) > 1.2 ? 1 : 0.8;
          hand(girl, s, sx * 0.4 * far, c.y ? 0.74 : 0.52, 0.08);
          blink('laugh', 0.5);
        } else blink('smile');
        break;
      }

      case 'hello':
      default: {
        const [NAME, LOOK] = of('hello');
        this.tier.visible = true;
        this.tier.position.y = -0.03;
        // The nine things peep up, one after another.
        for (let i = 0; i < 8; i += 1) {
          const at = NAME + 0.35 + i * 0.34;
          const k = pop(t, at, 0.4);
          this.inCell(i, k * (1 + 0.05 * during(t, LOOK + i * 0.12, LOOK + 0.35 + i * 0.12, 0.12)), hop(t, LOOK + i * 0.12, 0.09, 0.4));
        }
        poseElephant(toys.big, { T, raise: during(t, LOOK, LOOK + 3, 0.5) });
        poseMouse(toys.small, { T, busy: during(t, LOOK, LOOK + 2, 0.3) });
        poseGiraffe(toys.tall, { T, up: ramp(t, NAME + 1.1, NAME + 1.8), turn: -0.4 });
        poseDrip(toys.cold, 0.35); posePillow(toys.soft, 0, 0);
        toys.red.skin.emissiveIntensity = 0.12;
        steam(CELLS[4].x, 0.5, -2.1, 0.24, 0.3, 0.17, 0.8 * ramp(t, NAME + 1.9, NAME + 2.4), 8);
        if (this.title) {
          const k = pop(t, NAME - 0.1, 0.4);
          this.title.visible = k > 0.01;
          this.title.position.set(0, 2.36, -3.0); this.title.scale.setScalar(0.215 * Math.max(0.001, k));
          const c = pop(t, NAME + 0.3, 0.35);
          this.titleCard.visible = c > 0.01;
          this.titleCard.position.set(0, 2.0, -3.0); this.titleCard.scale.setScalar(Math.max(0.001, c));
        }
        stand(0, -1.98, 0);
        const hi = during(t, 0.15, NAME + 0.4, 0.3), open = during(t, LOOK - 0.1, 99, 0.35);
        const tell = during(t, NAME + 0.5, LOOK, 0.4);
        if (hi > 0.01) handMix(girl, 1, DOWNHAND(1), [0.29 + 0.07 * Math.sin(T * 9), 0.83, 0.08], hi);
        // "How something looks or feels": her eyes go to the things on this side and on that.
        const side = Math.sin((t - NAME) * 1.7);
        girl.head.rotation.y = 0.35 * tell * side; gaze(girl, tell * side, 0.3 * tell);
        if (tell > 0.02) { handMix(girl, side > 0 ? 1 : 0, DOWNHAND(side > 0 ? 1 : 0), [(side > 0 ? 1 : -1) * 0.38, 0.6, 0.1], tell * Math.min(1, Math.abs(side) * 2)); }
        if (open > 0.02) [0, 1].forEach((i) => handMix(girl, i, DOWNHAND(i), [(i ? 1 : -1) * 0.42, 0.66 + 0.03 * Math.sin(T * 4), 0.1], open));
        girl.body.position.y = 0.035 * Math.max(hi, open) * Math.abs(Math.sin(T * 4.2));
        girl.head.rotation.z = 0.05 * Math.sin(T * 2.1);
        blink('laugh', 0.4);
        break;
      }
    }
    if (nth >= 0) teach(nth, W);
  },

  remove() {
    this.root?.traverse((o) => {
      if (!o.isSprite) o.geometry?.dispose(); // sprites all share one
      for (const m of [o.material].flat()) if (m && m !== flatMaterial()) m.dispose();
    });
    this.root = null;
    this.el.removeObject3D('mesh');
  },
});
