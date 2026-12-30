/**
 * "Things that fly" as a little play in a plain sky
 * (tools/build/thingsthatfly.js).
 *
 *   udaan   the sky page and its three clouds; a thin ribbon of grass close
 *           to the child with a sister, her brother and three flowers on it;
 *           and everything the lesson names, made to order: a bird, a
 *           butterfly, a kite, an aeroplane, a helicopter, a hot air
 *           balloon, a rocket on its pad, and an elephant
 *
 * The lesson was first told on a sea front: a library eagle forty pixels
 * wide over a wall, a tower block and a sunflower. A child asked "what
 * flies?" must find the thing that flies first and everything else after.
 * So there is one page of light blue and nothing on it but what is named.
 *
 * Each thing comes in BIG, in the middle of the sky, and does what its line
 * says as the line says it:
 *
 *   bird        beats its wings slowly, big and side on, then flies off
 *   butterfly   goes from flower to flower to flower
 *   kite        the wind blows, the grass leans, the kite climbs and tugs
 *   aeroplane   faces at its windows; it flies slowly far, far away, in sight
 *   helicopter  hovers, its blades going round and round; the pilot waves
 *   balloon     its flame puffs and it goes up, up, up
 *   rocket      3, 2, 1 on its pad, whoosh, and the page turns to space
 *   elephant    flaps its ears, jumps a hand high, plops, shrugs, and walks
 *
 * and then stays, small and high, so the sky fills up as the lesson goes;
 * at the end the four that are named come down again one by one.
 *
 * Every frame asks only "it is second 2.1 of step 3" (lesson-seconds.js), so
 * it is the same on every headset and holds still when the teacher pauses.
 * What must fall on a word falls on it in each language: `CUES` has the
 * second each word is said in each of the four recordings.
 *
 * Everything is in the land's own metres: the child stands at 0 0 0, eyes
 * 1.25 m up, looking along -z.
 */

import { loadOutlines } from './letter3d.js';
import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2, HALF = Math.PI / 2;
const clamp = (k, low, high) => (k < low ? low : k > high ? high : k);
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.3) => clamp01(Math.min((t - from) / soft, (to - t) / soft));
/** Something that pops: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.35) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.25 * Math.sin(Math.PI * u)); };
/** A number between 0 and 1 that is always the same for the same `i`. */
const rnd = (i, salt = 0) => { const n = Math.sin(i * 127.1 + salt * 311.7 + 0.37) * 43758.5453; return n - Math.floor(n); };
/** The shortest way round from one facing to another. */
const shortTurn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/**
 * A place in the land that is at (`sx`, `sy`) of a teacher's flat picture
 * (1280 by 720, the child's eyes at its middle) when it is `d` metres away.
 * The play is laid out as a picture, so its places are given as one.
 */
const EYE = 1.25, FOCAL = 437;
const spot = (sx, sy, d) => [((sx - 640) / FOCAL) * d, EYE + ((360 - sy) / FOCAL) * d, -d];

/** A place that goes through `keys` ([second, [x, y, z]]), eased from one to the next. */
function along(out, t, keys) {
  if (t <= keys[0][0]) return out.fromArray(keys[0][1]);
  for (let i = 1; i < keys.length; i += 1) {
    if (t < keys[i][0]) {
      const k = smooth((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]));
      const a = keys[i - 1][1], b = keys[i][1];
      return out.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
    }
  }
  return out.fromArray(keys[keys.length - 1][1]);
}

const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
const V = new THREE.Vector3(), W = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3();
const M = new THREE.Matrix4(), S = new THREE.Vector3(), NOTURN = new THREE.Quaternion();

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/* ---------------------------------------------------------------- cues -- */

/**
 * The second of its step at which each word is said, in each recording
 * (read off the clips' loudness, to a tenth of a second). A word the four
 * say within a fifth of a second of each other has one number in the play
 * itself and is not here.
 */
const CUES = {
  kite: { wind: { en: 1.4, hi: 1.85, mr: 2.1, or: 1.25 } },
  plane: { far: { en: 3.2, hi: 3.45, mr: 2.8, or: 3.2 } },
  heli: { round: { en: 2.05, hi: 1.7, mr: 2.1, or: 1.8 } },
  balloon: { up1: { en: 2.8, hi: 2.9, mr: 2.6, or: 3.3 }, up2: { en: 3.35, hi: 3.65, mr: 3.3, or: 4.3 }, up3: { en: 3.85, hi: 4.25, mr: 4.0, or: 5.15 } },
  rocket: {
    three: { en: 1.7, hi: 2.15, mr: 2.0, or: 1.4 }, two: { en: 2.3, hi: 2.65, mr: 2.95, or: 2.15 }, one: { en: 2.8, hi: 3.15, mr: 3.9, or: 2.9 },
    go: { en: 3.25, hi: 3.55, mr: 4.7, or: 3.3 }, space: { en: 4.3, hi: 4.5, mr: 5.8, or: 4.3 },
  },
  no: { no: { en: 2.0, hi: 2.1, mr: 1.8, or: 2.15 }, walks: { en: 4.25, hi: 4.5, mr: 4.65, or: 4.7 } },
  last: {
    bird: { en: 0.45, hi: 0.3, mr: 0.3, or: 0.3 }, kite: { en: 1.15, hi: 0.95, mr: 1.05, or: 1.05 },
    plane: { en: 1.65, hi: 1.55, mr: 1.9, or: 1.75 }, balloon: { en: 2.4, hi: 2.7, mr: 2.7, or: 2.8 },
  },
};

/**
 * The language the class is hearing: the folder of the clip that is playing
 * (a headset is told the language with each step, and that is the only place
 * it shows), or else the one the page was opened in.
 */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}

/* ------------------------------------------------------------- drawing -- */

/** One mesh of plain colours. */
function solid(parts, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** One mesh whose whole colour is the material's: the parts are white, a little darker below. */
function dyed(parts, material) {
  const mesh = new THREE.Mesh(mergeParts(parts.map((p) => ({ color: '#ffffff', shade: [0.8, 1.04], ...p }))), material);
  mesh.userData.castShadow = true;
  mesh.userData.receiveShadow = false;
  return mesh;
}
const dye = (color) => new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });

/** One mesh that shines by itself: a flame, a cloud, a streak of wind. */
function bright(geometry, color, more = {}) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false, side: THREE.DoubleSide, ...more }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** The same parts, all moved by one matrix. */
const moved = (parts, matrix) => parts.map((p) => ({ ...p, matrix: matrix.clone().multiply(p.matrix ?? new THREE.Matrix4()) }));

/** A flat piece cut to a shape: `points` are its corners ([x, y]), `thick` how thick it is. It lies in its own x-y, its middle at z 0. */
function slab(points, thick) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
  geometry.translate(0, 0, -thick / 2);
  return geometry;
}

/** A round bar from one place to another, `r0` thick at the first end and `r1` at the other. */
function beam(from, to, r0, r1, color, sides = 12, shade) {
  A.fromArray(from); B.fromArray(to);
  const axis = B.clone().sub(A), long = axis.length();
  const matrix = new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, axis.normalize()), new THREE.Vector3(1, 1, 1));
  return { geometry: new THREE.CylinderGeometry(r1, r0, long, sides), matrix, color, ...(shade ? { shade } : {}) };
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

/** Many small soft dots drawn as one: the stars. `each(i)` gives a dot's colour. */
function dots(count, size, each) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const colour = new Float32Array(count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < count; i += 1) { c.set(each(i)); colour.set([c.r, c.g, c.b], i * 3); }
  geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({
    size, map: softDot(), vertexColors: true, transparent: true, depthWrite: false, fog: false, toneMapped: false, sizeAttenuation: true, blending: THREE.AdditiveBlending,
  }));
  points.frustumCulled = false;
  points.userData.castShadow = false;
  return points;
}

/* ------------------------------------------------------------ the page -- */

/** The page: a wall of colour all round the child, a little deeper overhead than at eye level. */
function pageDome(radius) {
  const geometry = new THREE.SphereGeometry(radius, 40, 28);
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geometry.getAttribute('position').count * 3), 3));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
  mesh.renderOrder = -9;
  mesh.frustumCulled = false;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}
const tint = new THREE.Color();
/** Paint the page: `low` at eye level and below, `top` from about 35 degrees up. */
function paintPage(mesh, top, low, radius) {
  const position = mesh.geometry.getAttribute('position'), colour = mesh.geometry.getAttribute('color');
  for (let i = 0; i < position.count; i += 1) {
    const up = Math.asin(clamp(position.getY(i) / radius, -1, 1)) * 57.3;
    tint.copy(low).lerp(top, smooth((up + 4) / 46));
    colour.setXYZ(i, tint.r, tint.g, tint.b);
  }
  colour.needsUpdate = true;
}
/** The sky by day, and the sky the rocket goes up into: the colour overhead, the colour at eye level. */
const DAY = ['#8fd0fb', '#d4eeff'], SPACE = ['#0b1146', '#27358e'];

/** A soft white cloud, `w` wide, its underside a little blue. */
function cloud(w) {
  const lumps = [[0, 0, 0.26], [-0.27, -0.03, 0.19], [0.28, -0.02, 0.21], [-0.12, 0.1, 0.2], [0.14, 0.11, 0.18], [-0.44, -0.07, 0.12], [0.46, -0.06, 0.13]];
  const parts = lumps.map(([x, y, r]) => ({ geometry: new THREE.SphereGeometry(r * w, 20, 14), matrix: place(x * w, y * w, 0, { sz: 0.4 }), color: '#ffffff', shade: [0.93, 1] }));
  // A flat foot, as fair-weather clouds have.
  parts.push({ geometry: new THREE.SphereGeometry(0.3 * w, 20, 10), matrix: place(0, -0.1 * w, 0, { sx: 1.75, sy: 0.3, sz: 0.4 }), color: '#f1f8ff', shade: [0.95, 1] });
  return bright(mergeParts(parts), '#ffffff', { vertexColors: true, transparent: true });
}

/* -------------------------------------------------------- the children -- */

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
 * body, two arms that turn at the shoulder. About 1.05 m tall before `size`.
 * Its group's place is the ground under its feet; it faces the child.
 */
function child({ girl, skin, hair, size, seed, cloth, trim }) {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const top = dye(cloth), edge = dye(trim);

  // Legs and shoes.
  body.add(solid([-1, 1].flatMap((s) => [
    { geometry: new THREE.CapsuleGeometry(0.043, 0.13, 4, 10), matrix: place(s * 0.062, 0.145, 0), color: girl ? skin : '#fff6e6', shade: [0.86, 1.02] },
    { geometry: new THREE.SphereGeometry(0.062, 14, 10), matrix: place(s * 0.064, 0.04, 0.028, { sy: 0.62, sz: 1.45 }), color: girl ? '#d4335c' : '#8a5230' },
  ])));

  // Clothes: a frock, or a kurta.
  body.add(dyed(girl ? [
    { geometry: new THREE.CylinderGeometry(0.092, 0.228, 0.31, 28), matrix: place(0, 0.365, 0) },
    { geometry: new THREE.CylinderGeometry(0.102, 0.092, 0.09, 22), matrix: place(0, 0.553, 0) },
    { geometry: new THREE.SphereGeometry(0.104, 18, 10), matrix: place(0, 0.588, 0, { sy: 0.42 }) },
  ] : [
    { geometry: new THREE.CylinderGeometry(0.098, 0.158, 0.37, 24), matrix: place(0, 0.405, 0) },
    { geometry: new THREE.SphereGeometry(0.1, 18, 10), matrix: place(0, 0.586, 0, { sy: 0.44 }) },
  ], top));
  body.add(dyed((girl ? [
    { geometry: new THREE.CylinderGeometry(0.222, 0.232, 0.045, 28, 1, true), matrix: place(0, 0.232, 0) },
    { geometry: new THREE.CylinderGeometry(0.097, 0.097, 0.03, 22, 1, true), matrix: place(0, 0.515, 0) },
  ] : [
    { geometry: new THREE.CylinderGeometry(0.155, 0.161, 0.04, 24, 1, true), matrix: place(0, 0.24, 0) },
    { geometry: new THREE.BoxGeometry(0.026, 0.17, 0.012), matrix: place(0, 0.5, 0.113, { rx: -0.16 }) },
    ...[0, 1, 2].map((i) => ({ geometry: new THREE.SphereGeometry(0.013, 8, 6), matrix: place(0, 0.45 + i * 0.05, 0.127 - i * 0.008) })),
  ]).map((p) => ({ shade: [0.95, 1.04], ...p })), edge));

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
  // The hair: a cap over the top and the back of the head, tipped back so the forehead shows.
  const locks = [
    { geometry: new THREE.SphereGeometry(R * 1.035, 30, 14, 0, TAU, 0, Math.PI * 0.53), matrix: place(0, 0, -0.004, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: hair, shade: [0.9, 1.55] },
  ];
  const cap = solid(locks);
  skull.add(cap);
  // What the wind moves: her two bunches with their ribbons, or his tuft.
  const loose = [];
  if (girl) {
    for (const s of [-1, 1]) {
      loose.push({ geometry: new THREE.SphereGeometry(0.075, 14, 10), matrix: place(s * 0.085, 0.115, 0.118, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }), color: hair, shade: [0.95, 1.5] });
      loose.push({ geometry: new THREE.SphereGeometry(0.082, 16, 12), matrix: place(s * 0.232, 0.085, -0.03, { sy: 1.25, rz: s * 0.42 }), color: hair, shade: [0.85, 1.5] });
      loose.push({ geometry: new THREE.SphereGeometry(0.036, 10, 8), matrix: place(s * 0.178, 0.132, -0.02, { sx: 0.7 }), color: '#ff3b5c' });
      loose.push({ geometry: new THREE.ConeGeometry(0.03, 0.07, 8), matrix: place(s * 0.17, 0.178, -0.02, { rz: s * 0.5 }), color: '#ff3b5c' });
      loose.push({ geometry: new THREE.ConeGeometry(0.03, 0.07, 8), matrix: place(s * 0.21, 0.165, -0.02, { rz: -s * 0.9 }), color: '#ff3b5c' });
    }
  } else {
    loose.push({ geometry: new THREE.SphereGeometry(0.1, 16, 10), matrix: place(-0.035, 0.125, 0.105, { sx: 1.5, sy: 0.55, sz: 0.55, rz: 0.22 }), color: hair, shade: [0.95, 1.5] });
    loose.push({ geometry: new THREE.ConeGeometry(0.035, 0.08, 8), matrix: place(0.03, 0.205, -0.02, { rz: -0.5 }), color: hair, shade: [1, 1.5] });
  }
  const tresses = solid(loose);
  skull.add(tresses);
  const f = face(R);
  Object.values(f).forEach((m) => skull.add(m));

  // Arms: a sleeve, a forearm and a hand, turning at the shoulder.
  const hands = [];
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.118, 0.558, 0);
    shoulder.add(dyed([{ geometry: new THREE.CapsuleGeometry(0.044, 0.07, 4, 10), matrix: place(0, -0.05, 0) }], top));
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

  const who = { group: g, body, head, face: f, arms, hands, tresses, size, seed, girl };
  look(who, 'open', 'smile');
  return who;
}

/** A child at rest: standing where it stands, arms down. Each step then moves what it needs. */
function rest(who) {
  who.group.scale.setScalar(who.size);
  who.body.position.set(0, 0, 0);
  who.body.rotation.set(0, 0, 0);
  who.body.scale.set(1, 1, 1);
  who.head.rotation.set(0, 0, 0);
  who.tresses.rotation.set(0, 0, 0);
  who.arms.forEach((a, i) => { a.rotation.set(0, 0, (i ? 1 : -1) * 0.22); });
  gaze(who, 0, 0);
}
/** An arm lifted out to the side by `out` (0 down, 1.57 level, 3 up), the hand brought `forward` towards the child. */
function armPose(who, i, out, forward = 0) {
  V.set((i ? 1 : -1) * Math.sin(out), -Math.cos(out), forward).normalize();
  who.arms[i].quaternion.setFromUnitVectors(DOWN, V);
}
/** Point an arm at a place in the land (the hand goes there if it is within reach). */
function armTo(who, i, x, y, z) {
  const arm = who.arms[i];
  V.set(x, y, z).sub(who.group.position).applyAxisAngle(UP, -who.group.rotation.y).divideScalar(who.size);
  V.sub(who.body.position).sub(arm.position).normalize();
  arm.quaternion.setFromUnitVectors(DOWN, V);
}
/** Turn a child's head and eyes to a place in the land, as far as a neck goes. */
function watch(who, x, y, z, much = 1) {
  V.set(x, y, z).sub(who.group.position);
  V.y -= 0.8 * who.size;
  V.applyAxisAngle(UP, -who.group.rotation.y);
  const side = Math.atan2(V.x, Math.max(0.2, V.z + 1.2)), up = Math.atan2(V.y, Math.hypot(V.x, V.z));
  who.head.rotation.y = clamp(side, -0.75, 0.75) * 0.8 * much;
  who.head.rotation.x = -clamp(up, -0.3, 0.8) * 0.55 * much;
  gaze(who, clamp(side * 1.3, -1, 1) * much, clamp(up * 1.6, -0.6, 1) * much);
}

/** A small smiling head as parts, facing +z, its middle at 0 0 0: somebody at a window, or in a basket. */
function miniHead(r, { skin = '#dba274', hair = '#2a1710', girl = false, cap = null } = {}) {
  const parts = [
    { geometry: new THREE.SphereGeometry(r, 22, 16), matrix: place(0, 0, 0, { sy: 0.96, sz: 0.95 }), color: skin, shade: [0.88, 1.05] },
    { geometry: new THREE.SphereGeometry(r * 1.04, 22, 10, 0, TAU, 0, Math.PI * 0.53), matrix: place(0, 0, -r * 0.02, { rx: -0.42 }), color: cap ?? hair, shade: [0.9, cap ? 1.1 : 1.5] },
    { geometry: new THREE.TorusGeometry(r * 0.2, r * 0.04, 6, 14, Math.PI), matrix: place(0, -r * 0.34, r * 0.9, { rz: Math.PI }), color: '#8a2a1c' },
  ];
  for (const s of [-1, 1]) {
    parts.push({ geometry: new THREE.SphereGeometry(r * 0.2, 12, 8), matrix: place(s * r * 0.37, -r * 0.04, r * 0.79, { sz: 0.55 }), color: '#ffffff' });
    parts.push({ geometry: new THREE.SphereGeometry(r * 0.125, 10, 8), matrix: place(s * r * 0.355, -r * 0.055, r * 0.895, { sz: 0.55 }), color: '#22140e' });
    parts.push({ geometry: new THREE.SphereGeometry(r * 0.12, 8, 6), matrix: place(s * r * 0.64, -r * 0.31, r * 0.71, { sz: 0.4 }), color: '#f2907e' });
    if (girl) {
      parts.push({ geometry: new THREE.SphereGeometry(r * 0.4, 12, 8), matrix: place(s * r * 1.14, r * 0.42, -r * 0.1, { sy: 1.2 }), color: hair, shade: [0.85, 1.5] });
      parts.push({ geometry: new THREE.SphereGeometry(r * 0.17, 8, 6), matrix: place(s * r * 0.88, r * 0.66, -r * 0.08), color: '#ff3b5c' });
    }
  }
  if (cap) parts.push({ geometry: new THREE.BoxGeometry(r * 1.15, r * 0.08, r * 0.5), matrix: place(0, r * 0.36, r * 0.98, { rx: 0.18 }), color: cap, shade: [0.8, 0.95] });
  return parts;
}

/* ------------------------------------------------------------ the land -- */

/** The ribbon of grass: how high its top is, where its front and back edges are, and how far it runs to either side. */
const TOP = 0.45, FRONT = -2.15, BACK = -3.15, HALFWIDE = 5.6;
const GRASS = '#93d667', GRASS_DEEP = '#86cc5f', BLADE = '#6fbb52', SOIL = '#e3b27c', SOIL_DEEP = '#c98f5a';

/** The ribbon: a pale green top that takes the children's shadows, a rounded green lip, a warm side under it. */
function ribbon() {
  const mid = (FRONT + BACK) / 2, deep = FRONT - BACK;
  const parts = [
    { geometry: new THREE.BoxGeometry(HALFWIDE * 2, 0.06, deep), matrix: place(0, TOP - 0.03, mid), color: GRASS, shade: [1, 1] },
    { geometry: new THREE.CylinderGeometry(0.07, 0.07, HALFWIDE * 2, 14), matrix: place(0, TOP - 0.07, FRONT - 0.01, { rz: HALF }), color: GRASS_DEEP },
    { geometry: new THREE.BoxGeometry(HALFWIDE * 2, 0.34, deep - 0.06), matrix: place(0, TOP - 0.23, mid), color: SOIL, shade: [0.84, 1.02] },
  ];
  // Round ends, far out to either side.
  for (const s of [-1, 1]) {
    parts.push({ geometry: new THREE.CylinderGeometry(deep / 2, deep / 2, 0.06, 24), matrix: place(s * HALFWIDE, TOP - 0.03, mid), color: GRASS, shade: [1, 1] });
    parts.push({ geometry: new THREE.CylinderGeometry(deep / 2 - 0.03, deep / 2 - 0.03, 0.34, 24), matrix: place(s * HALFWIDE, TOP - 0.23, mid), color: SOIL, shade: [0.84, 1.02] });
  }
  // A few pebbles in the soil, and daisies in the grass.
  for (let i = 0; i < 12; i += 1) {
    parts.push({ geometry: new THREE.SphereGeometry(0.014 + rnd(i, 3) * 0.016, 8, 6), matrix: place((rnd(i, 1) - 0.5) * 9.6, TOP - 0.15 - rnd(i, 2) * 0.16, FRONT + 0.005, { sx: 1.4, sz: 0.3 }), color: SOIL_DEEP });
  }
  for (let i = 0; i < 14; i += 1) {
    const x = (rnd(i, 5) - 0.5) * 9.4, z = FRONT - 0.12 - rnd(i, 6) * (deep - 0.3);
    parts.push({ geometry: new THREE.SphereGeometry(0.028, 8, 6), matrix: place(x, TOP + 0.012, z, { sy: 0.4 }), color: i % 3 ? '#ffffff' : '#ffe27a' });
    parts.push({ geometry: new THREE.SphereGeometry(0.012, 6, 4), matrix: place(x, TOP + 0.024, z), color: '#ffc21f' });
  }
  const mesh = solid(parts, false);
  mesh.userData.receiveShadow = true;
  return mesh;
}

/** The grass along the ribbon's front and back edges: tufts of three blades, all one mesh so the wind can lean them together. */
function tufts() {
  const parts = [];
  const tuft = (x, z, h) => {
    for (const [dx, lean, k] of [[-0.035, 0.32, 0.8], [0, 0, 1], [0.035, -0.32, 0.75]]) {
      parts.push({ geometry: new THREE.ConeGeometry(0.022, h * k, 5), matrix: place(x + dx, TOP + (h * k) / 2 - 0.01, z, { rz: lean }), color: BLADE, shade: [0.92, 1.25] });
    }
  };
  for (let i = 0; i < 54; i += 1) tuft(-HALFWIDE + 0.2 + (i + rnd(i, 7) * 0.7) * 0.205, FRONT - 0.03 - rnd(i, 8) * 0.05, 0.09 + rnd(i, 9) * 0.07);
  for (let i = 0; i < 40; i += 1) tuft(-HALFWIDE + 0.2 + (i + rnd(i, 10) * 0.7) * 0.277, BACK + 0.05 + rnd(i, 11) * 0.05, 0.1 + rnd(i, 12) * 0.09);
  const mesh = solid(parts, false);
  mesh.matrixAutoUpdate = false;
  return mesh;
}
/** Lean the grass: its tips go `k` metres to the side for each metre they are tall. */
function leanGrass(mesh, k) {
  mesh.matrix.set(1, k, 0, -k * TOP, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  mesh.matrixWorldNeedsUpdate = true;
}

/** A storybook flower `h` tall: a stem, two leaves, and a round head of petals that faces the child. Its place is its foot. */
function flower(h, petal, heart) {
  const g = new THREE.Group();
  const parts = [
    beam([0, 0, 0], [0, h, 0], 0.022, 0.016, '#58a84c', 8),
    { geometry: new THREE.SphereGeometry(0.1, 12, 8), matrix: place(-0.085, h * 0.36, 0.01, { sx: 1, sy: 0.22, sz: 0.5, rz: 0.55 }), color: '#6cbf58', shade: [0.9, 1.15] },
    { geometry: new THREE.SphereGeometry(0.09, 12, 8), matrix: place(0.078, h * 0.54, 0.01, { sx: 1, sy: 0.22, sz: 0.5, rz: -0.6 }), color: '#6cbf58', shade: [0.9, 1.15] },
  ];
  const head = [];
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * TAU + 0.2;
    head.push({ geometry: new THREE.SphereGeometry(0.085, 14, 10), matrix: place(Math.cos(a) * 0.125, Math.sin(a) * 0.125, 0, { sx: 1.05, sy: 0.72, sz: 0.3, rz: a }), color: petal, shade: [0.92, 1.08] });
  }
  head.push({ geometry: new THREE.SphereGeometry(0.085, 16, 12), matrix: place(0, 0, 0.03, { sz: 0.55 }), color: heart, shade: [0.9, 1.1] });
  g.add(solid(parts));
  const top = solid(head);
  top.position.set(0, h, 0.02);
  top.scale.setScalar(0.82);
  top.rotation.x = -0.32;
  g.add(top);
  return { group: g, top, h };
}

/* ------------------------------------------------------------ the bird -- */

/** How big each thing is, against how it is drawn here. */
const SIZE = { bird: 0.8, fly: 0.72, kite: 1.0, plane: 1, heli: 1, balloon: 0.84, rocket: 1.08, jumbo: 0.78 };

/**
 * A bird: round and orange, a cream belly, red wings in two parts each so a
 * beat bends. Its beak is at +x. Its group's place is its middle.
 */
function makeBird() {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const COAT = '#ff8f3d', BELLY = '#fff1c9', WING = '#ef5640', TIP = '#c53a39', BEAK = '#ffc928';
  const parts = [
    { geometry: new THREE.SphereGeometry(0.15, 24, 18), matrix: place(0, 0, 0, { sx: 1.28, sy: 0.96, sz: 0.94 }), color: COAT, shade: [0.84, 1.06] },
    { geometry: new THREE.SphereGeometry(0.13, 20, 14), matrix: place(0.03, -0.035, 0, { sx: 1.15, sy: 0.84, sz: 0.86 }), color: BELLY, shade: [0.9, 1.04] },
    { geometry: new THREE.SphereGeometry(0.108, 22, 16), matrix: place(0.19, 0.095, 0), color: COAT, shade: [0.88, 1.06] },
    { geometry: new THREE.ConeGeometry(0.042, 0.11, 12), matrix: place(0.325, 0.08, 0, { rz: -HALF }), color: BEAK, shade: [0.9, 1.05] },
    // A little crest, and a tail of three feathers.
    { geometry: new THREE.ConeGeometry(0.03, 0.09, 8), matrix: place(0.15, 0.2, 0, { rz: 0.6 }), color: WING },
    { geometry: new THREE.SphereGeometry(0.08, 12, 8), matrix: place(-0.27, 0.03, 0, { sx: 1.7, sy: 0.16, sz: 0.5 }), color: WING, shade: [0.9, 1.05] },
    { geometry: new THREE.SphereGeometry(0.08, 12, 8), matrix: place(-0.25, 0.025, 0.05, { sx: 1.5, sy: 0.16, sz: 0.45, ry: -0.35 }), color: TIP, shade: [0.9, 1.05] },
    { geometry: new THREE.SphereGeometry(0.08, 12, 8), matrix: place(-0.25, 0.025, -0.05, { sx: 1.5, sy: 0.16, sz: 0.45, ry: 0.35 }), color: TIP, shade: [0.9, 1.05] },
  ];
  for (const s of [-1, 1]) {
    parts.push({ geometry: new THREE.SphereGeometry(0.034, 12, 10), matrix: place(0.235, 0.118, s * 0.076, { sz: 0.5 }), color: '#ffffff' });
    parts.push({ geometry: new THREE.SphereGeometry(0.02, 10, 8), matrix: place(0.243, 0.116, s * 0.089, { sz: 0.5 }), color: '#22140e' });
    parts.push({ geometry: new THREE.SphereGeometry(0.026, 8, 6), matrix: place(0.215, 0.062, s * 0.086, { sz: 0.4 }), color: '#ff9a8a' });
    // Feet, tucked under.
    parts.push({ geometry: new THREE.SphereGeometry(0.028, 8, 6), matrix: place(0.03, -0.15, s * 0.045, { sx: 1.5, sy: 0.6 }), color: BEAK });
  }
  body.add(solid(parts, false));
  // A wing is two flat pieces with feathered back edges: the near one red with a pale band, the far one dark.
  const NEAR = [[0.13, 0], [0.15, 0.34], [-0.2, 0.34], [-0.25, 0.25], [-0.19, 0.22], [-0.25, 0.12], [-0.18, 0.09], [-0.2, 0]];
  const BAND = [[0.11, 0.03], [0.13, 0.33], [0.02, 0.33], [0.0, 0.03]];
  const FAR = [[0.15, 0], [0.09, 0.26], [-0.02, 0.44], [-0.1, 0.38], [-0.08, 0.3], [-0.18, 0.27], [-0.14, 0.17], [-0.23, 0.13], [-0.2, 0]];
  const wings = [-1, 1].map((s) => {
    const flat = (points, y, color) => ({ geometry: slab(points, 0.022), matrix: place(0, y, 0, { rx: s * HALF }), color, shade: [1, 1] });
    const shoulder = new THREE.Group();
    shoulder.position.set(0.02, 0.06, s * 0.08);
    shoulder.add(solid([flat(NEAR, 0, WING), flat(BAND, 0.014, '#ffcf6b'), flat(BAND, -0.014, '#ffcf6b')], false));
    const elbow = new THREE.Group();
    elbow.position.set(0, 0, s * 0.34);
    elbow.add(solid([flat(FAR, 0, TIP)], false));
    shoulder.add(elbow);
    body.add(shoulder);
    return { shoulder, elbow, s };
  });
  return { group: g, body, wings };
}
/** Hold a bird's wings where a beat has them (`phase`, in radians) or, as `fold` goes to 1, shut back along its sides. */
function beat(bird, phase, much, fold = 0) {
  for (const w of bird.wings) {
    w.shoulder.rotation.x = -w.s * lerp(much * Math.sin(phase), -0.5, fold);
    w.shoulder.rotation.y = -w.s * 1.25 * fold;
    w.shoulder.scale.set(1, 1, lerp(1, 0.6, fold));
    w.elbow.rotation.x = -w.s * lerp(much * 0.6 * Math.sin(phase - 1.0), -0.1, fold);
    w.elbow.rotation.y = -w.s * 0.25 * fold;
  }
  bird.body.position.y = -0.035 * Math.sin(phase) * much * (1 - fold);
}

/* ------------------------------------------------------- the butterfly -- */

/** A butterfly: violet upper wings and pink lower ones, a yellow spot on each. Its head is at +x; its wings open flat to either side. */
function makeButterfly() {
  const g = new THREE.Group();
  const VIOLET = '#b877ff', PINK = '#ff7fc0', RIM = '#5b2f96', SPOT = '#ffe14a', BODY = '#4a2a3a';
  const parts = [
    { geometry: new THREE.SphereGeometry(0.045, 14, 10), matrix: place(-0.02, 0, 0, { sx: 3.2 }), color: BODY, shade: [0.9, 1.2] },
    { geometry: new THREE.SphereGeometry(0.055, 14, 10), matrix: place(0.16, 0.012, 0), color: BODY, shade: [0.9, 1.25] },
  ];
  for (const s of [-1, 1]) {
    parts.push({ geometry: new THREE.SphereGeometry(0.02, 8, 6), matrix: place(0.195, 0.03, s * 0.03), color: '#ffffff' });
    parts.push(rod([0.19, 0.04, s * 0.02], [0.31, 0.15, s * 0.08], 0.006, BODY, 5));
    parts.push({ geometry: new THREE.SphereGeometry(0.016, 8, 6), matrix: place(0.31, 0.15, s * 0.08), color: SPOT });
  }
  g.add(solid(parts, false));
  // A wing is flat: a dark rim, its colour a hair above and below it, its spots a hair beyond that, so it reads the same from both sides.
  const disc = (r, x, z, sx, sz, color, lift) => [1, -1].filter((side) => lift || side > 0).map((side) => (
    { geometry: new THREE.CircleGeometry(r, 30), matrix: place(x, side * lift, z, { rx: -HALF, sx, sy: sz }), color, shade: [1, 1] }
  ));
  const sides = [-1, 1].map((s) => {
    const wing = solid([
      ...disc(0.236, 0.08, s * 0.215, 1, 1.12, RIM, 0),
      ...disc(0.215, 0.08, s * 0.215, 1, 1.12, VIOLET, 0.004),
      ...disc(0.08, 0.1, s * 0.27, 1, 1, SPOT, 0.008),
      ...disc(0.03, -0.02, s * 0.36, 1, 1, '#ffffff', 0.008),
      ...disc(0.03, 0.2, s * 0.33, 1, 1, '#ffffff', 0.008),
      ...disc(0.171, -0.15, s * 0.165, 1, 1.05, RIM, 0.001),
      ...disc(0.15, -0.15, s * 0.165, 1, 1.05, PINK, 0.005),
      ...disc(0.055, -0.17, s * 0.19, 1, 1, SPOT, 0.009),
    ], false);
    g.add(wing);
    return { wing, s };
  });
  return { group: g, sides };
}
/** Open a butterfly's wings: 0 is flat out to the sides, 1 is shut up over its back. */
function flutter(fly, shut) {
  for (const { wing, s } of fly.sides) wing.rotation.x = -s * lerp(0.12, 1.36, shut);
}

/* ------------------------------------------------------------ the kite -- */

/** A diamond kite in two colours, `h` tall, with a ribbon of a tail that the wind moves. Its place is its middle; it faces the child. */
function makeKite(h, a, b, ribbon) {
  const group = new THREE.Group();
  const w = h * 0.8, cy = h * 0.1;
  const tri = (p, q, s, color, shade) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([...p, 0, ...q, 0, ...s, 0], 3));
    geometry.computeVertexNormals();
    return { geometry, color, shade };
  };
  const top = [0, h / 2], foot = [0, -h / 2], left = [-w / 2, cy], right = [w / 2, cy], mid = [0, cy];
  group.add(solid([
    tri(mid, right, top, a, [0.96, 1.06]), tri(mid, top, left, b, [0.96, 1.06]),
    tri(mid, left, foot, a, [0.86, 1]), tri(mid, foot, right, b, [0.86, 1]),
    // The two sticks, and a round mark as kites have.
    { geometry: new THREE.BoxGeometry(h * 0.014, h, h * 0.008), matrix: place(0, 0, 0.004), color: '#7a4a20' },
    { geometry: new THREE.BoxGeometry(w, h * 0.014, h * 0.008), matrix: place(0, cy, 0.004), color: '#7a4a20' },
    { geometry: new THREE.CircleGeometry(h * 0.075, 20), matrix: place(0, cy + h * 0.17, 0.006), color: '#ffffff' },
  ], false));
  // The tail: a ribbon whose points are moved every frame, with three bows on it.
  const N = 16;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 2 * 3), 3));
  const index = [];
  for (let j = 0; j < N; j += 1) index.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2);
  geometry.setIndex(index);
  const tail = bright(geometry, ribbon);
  tail.frustumCulled = false;
  group.add(tail);
  const bows = [0, 1, 2].map((i) => {
    const bow = bright(new THREE.CircleGeometry(h * 0.05, 3), i % 2 ? a : b);
    const pair = new THREE.Group();
    const other = bow.clone();
    other.rotation.z = Math.PI;
    bow.position.x = -h * 0.04; other.position.x = h * 0.04;
    pair.add(bow, other);
    group.add(pair);
    return pair;
  });
  return { group, tail, bows, N, h };
}
/** Move a kite's tail: it hangs from the foot and waves, trailing to the side the kite leans from. */
function wag(k, T, phase, long = 1) {
  const p = k.tail.geometry.getAttribute('position');
  const lean = -k.group.rotation.z;
  for (let j = 0; j <= k.N; j += 1) {
    const s = j / k.N;
    const y = -k.h / 2 - s * k.h * 0.95 * long;
    const x = Math.sin(lean) * s * k.h * 0.9 * long + 0.1 * k.h * s * Math.sin(T * 4.2 - s * 5.5 + phase);
    const half = k.h * 0.028 * (1 - 0.5 * s);
    p.setXYZ(j * 2, x - half, y, 0);
    p.setXYZ(j * 2 + 1, x + half, y, 0);
    const bow = [5, 9, 13].indexOf(j);
    if (bow >= 0) k.bows[bow].position.set(x, y, 0.004);
  }
  p.needsUpdate = true;
}

/** A thin straight cord from one place to another: the kite's string. */
function cord(color, r = 0.006) {
  const geometry = new THREE.CylinderGeometry(r, r, 1, 5);
  geometry.translate(0, 0.5, 0);
  return bright(geometry, color);
}
function stretch(mesh, from, to) {
  mesh.position.copy(from);
  W.copy(to).sub(from);
  const long = W.length();
  mesh.quaternion.setFromUnitVectors(UP, W.normalize());
  mesh.scale.set(1, long, 1);
}

/** A streak of wind: a white ribbon with a curl in it, drawn afresh every frame. */
function makeSwoosh() {
  const N = 36;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 2 * 3), 3));
  const index = [];
  for (let j = 0; j < N; j += 1) index.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2);
  geometry.setIndex(index);
  const mesh = bright(geometry, '#ffffff', { transparent: true, opacity: 0.92, depthWrite: false });
  mesh.frustumCulled = false;
  mesh.visible = false;
  return { mesh, N };
}
/** Where a streak's middle line is, `u` of the way along it (0 to 1): it runs `long` to the left, rising and falling, with one curl. */
function streak(out, u, long) {
  const a = clamp01((u - 0.52) / 0.3) * TAU, r = long * 0.045;
  return out.set(-long * u + r * Math.sin(a), long * 0.05 * Math.sin(u * 5) + r * (1 - Math.cos(a)), 0);
}
/** Draw the piece of a streak that has been blown as far as `head` (0 to about 1.5), `long` long, from a place. */
function blow(s, x, y, z, long, head, wide) {
  const p = s.mesh.geometry.getAttribute('position');
  s.mesh.visible = head > 0.02 && head < 1.48;
  if (!s.mesh.visible) return;
  s.mesh.position.set(x, y, z);
  for (let j = 0; j <= s.N; j += 1) {
    const k = j / s.N;
    const u = clamp01(head - 0.5 * (1 - k));
    streak(P, u, long); streak(Q, Math.min(1, u + 0.01), long);
    Q.sub(P);
    const n = Q.length() || 1;
    const half = wide * Math.sin(Math.PI * k) ** 0.8 * (u <= 0 || u >= 1 ? 0 : 1);
    p.setXYZ(j * 2, P.x - (Q.y / n) * half, P.y + (Q.x / n) * half, 0);
    p.setXYZ(j * 2 + 1, P.x + (Q.y / n) * half, P.y - (Q.x / n) * half, 0);
  }
  p.needsUpdate = true;
}

/* ------------------------------------------------------- the aeroplane -- */

const GLASS = '#c4e8ff', FRAME = '#2f6fb5', SKINS = ['#dba274', '#cf9566', '#e3b083', '#c88a5c'];

/** A round window in a side, `r` across, with somebody smiling out of it. `s` is the side (+1 is +z). */
function porthole(x, y, z, r, s, who) {
  const turn = s > 0 ? 0 : Math.PI;
  return [
    { geometry: new THREE.CircleGeometry(r, 26), matrix: place(x, y, z + s * 0.03, { ry: turn }), color: GLASS, shade: [0.92, 1.02] },
    { geometry: new THREE.TorusGeometry(r, r * 0.13, 8, 26), matrix: place(x, y, z + s * 0.034, { ry: turn }), color: FRAME },
    ...moved(miniHead(r * 0.74, who), place(x, y - r * 0.06, z - s * r * 0.1, { ry: turn })),
  ];
}

/**
 * A toy aeroplane, fat and white with a red tail, and a smiling face at
 * every window. Its nose is at +x; it is 2.6 m long. Its place is its middle.
 */
function makePlane() {
  const g = new THREE.Group();
  const WHITE = '#ffffff', RED = '#f0483e', WING = '#e4ecf5', DARK = '#56606c';
  const LONG = 1.3, FAT = 0.47;
  /** How far out the side of the body is at `x` along it, at height `y`. */
  const side = (x, y) => Math.sqrt(Math.max(0, (FAT * FAT) * (1 - (x / LONG) ** 2) - y * y)) * 0.97;
  const wing = [[0.42, 0], [-0.3, 0], [-0.62, 1.45], [-0.22, 1.45]];
  const tailplane = [[-0.86, 0], [-1.2, 0], [-1.36, 0.6], [-1.12, 0.6]];
  const parts = [
    { geometry: new THREE.SphereGeometry(FAT, 34, 22), matrix: place(0, 0, 0, { sx: LONG / FAT, sz: 0.97 }), color: WHITE, shade: [0.8, 1.04] },
    // A red nose, and the glass of the cabin over it.
    { geometry: new THREE.SphereGeometry(0.2, 18, 12), matrix: place(1.14, -0.02, 0, { sx: 1.0, sy: 0.92 }), color: RED, shade: [0.86, 1.05] },
    { geometry: new THREE.SphereGeometry(0.26, 20, 12), matrix: place(0.88, 0.16, 0, { sx: 1.05, sy: 0.72, sz: 1.08 }), color: '#3d7fc4', shade: [0.85, 1.3] },
    // The tail fin and the two small wings by it.
    { geometry: slab([[-0.78, 0.22], [-1.24, 0.12], [-1.46, 0.98], [-1.16, 0.98]], 0.07), matrix: place(0, 0, 0), color: RED, shade: [0.9, 1.06] },
    { geometry: slab(tailplane, 0.05), matrix: place(0, 0.12, 0.1, { rx: HALF }), color: RED, shade: [1, 1] },
    { geometry: slab(tailplane, 0.05), matrix: place(0, 0.12, -0.1, { rx: -HALF }), color: RED, shade: [1, 1] },
    // The wings, and a red tip on each.
    { geometry: slab(wing, 0.08), matrix: place(0, -0.2, 0.3, { rx: HALF - 0.08 }), color: WING, shade: [1, 1] },
    { geometry: slab(wing, 0.08), matrix: place(0, -0.2, -0.3, { rx: -HALF + 0.08 }), color: WING, shade: [1, 1] },
  ];
  for (const s of [-1, 1]) {
    parts.push({ geometry: new THREE.SphereGeometry(0.1, 10, 8), matrix: place(-0.42, -0.08, s * 1.74, { sx: 2.3, sy: 0.5, sz: 0.5 }), color: RED });
    // An engine under each wing.
    parts.push({ geometry: new THREE.CylinderGeometry(0.15, 0.13, 0.5, 18), matrix: place(0.12, -0.36, s * 0.95, { rz: HALF }), color: RED, shade: [1, 1] });
    parts.push({ geometry: new THREE.CylinderGeometry(0.155, 0.155, 0.07, 18), matrix: place(0.36, -0.36, s * 0.95, { rz: HALF }), color: WING, shade: [1, 1] });
    parts.push({ geometry: new THREE.CircleGeometry(0.115, 16), matrix: place(0.397, -0.36, s * 0.95, { ry: HALF }), color: DARK });
    // Four windows, and who is at each.
    [0.48, 0.1, -0.28, -0.66].forEach((x, i) => {
      const n = (i + (s > 0 ? 0 : 2)) % 4;
      parts.push(...porthole(x, 0.08, s * side(x, 0.08), 0.165, s, { skin: SKINS[n], girl: n % 2 === 0, hair: n === 3 ? '#3a2416' : '#2a1710' }));
    });
  }
  g.add(solid(parts, false));
  return { group: g };
}

/* ------------------------------------------------------ the helicopter -- */

/**
 * A toy helicopter: a round yellow cabin with a glass nose, a tail, two
 * skids, and a rotor of four blades (two with red tips, so the eye can
 * follow them round) in a pale disc. Its nose is at +x. Its place is the
 * middle of its cabin.
 */
function makeHeli() {
  const g = new THREE.Group();
  const YELLOW = '#ffc928', TEAL = '#16a394', DARK = '#434c58', RED = '#f0483e';
  const parts = [
    { geometry: new THREE.SphereGeometry(0.5, 30, 20), matrix: place(0, 0, 0, { sx: 1.22, sy: 0.96, sz: 0.9 }), color: YELLOW, shade: [0.82, 1.05] },
    { geometry: new THREE.SphereGeometry(0.4, 24, 16), matrix: place(0.3, 0.05, 0, { sx: 0.98, sy: 0.9, sz: 1.0 }), color: '#8fcdf5', shade: [0.86, 1.2] },
    beam([-0.45, 0.14, 0], [-1.72, 0.3, 0], 0.17, 0.07, YELLOW, 14, [0.86, 1.04]),
    { geometry: slab([[-1.5, 0.26], [-1.78, 0.2], [-1.98, 0.78], [-1.76, 0.78]], 0.06), matrix: place(0, 0, 0), color: TEAL, shade: [0.9, 1.06] },
    { geometry: new THREE.SphereGeometry(0.5, 24, 10), matrix: place(-0.02, -0.3, 0, { sx: 1.1, sy: 0.42, sz: 0.93 }), color: TEAL, shade: [0.85, 1.02] },
    // The mast the rotor turns on.
    { geometry: new THREE.CylinderGeometry(0.05, 0.07, 0.24, 10), matrix: place(-0.02, 0.58, 0), color: DARK },
  ];
  for (const s of [-1, 1]) {
    // A skid, turned up at the front, on two legs.
    parts.push(rod([-0.55, -0.68, s * 0.34], [0.5, -0.68, s * 0.34], 0.03, DARK, 8));
    parts.push(rod([0.5, -0.68, s * 0.34], [0.68, -0.58, s * 0.34], 0.03, DARK, 8));
    parts.push(rod([-0.28, -0.4, s * 0.26], [-0.3, -0.68, s * 0.34], 0.024, DARK, 6));
    parts.push(rod([0.26, -0.4, s * 0.26], [0.28, -0.68, s * 0.34], 0.024, DARK, 6));
    // A window in each side: the pilot in a blue cap at one, a friend at the other.
    parts.push(...porthole(-0.2, 0.1, s * 0.42, 0.2, s, s < 0 ? { skin: SKINS[1], cap: '#2e6fd0' } : { skin: SKINS[0], girl: true }));
  }
  g.add(solid(parts, false));

  // The rotor: it turns on the mast.
  const rotor = new THREE.Group();
  rotor.position.set(-0.02, 0.72, 0);
  const R = 1.34;
  const blades = [{ geometry: new THREE.CylinderGeometry(0.09, 0.09, 0.07, 14), matrix: place(0, 0, 0), color: DARK }];
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * TAU;
    blades.push({ geometry: new THREE.BoxGeometry(R - 0.26, 0.022, 0.14), matrix: place(Math.cos(a) * (R - 0.26) / 2, 0, -Math.sin(a) * (R - 0.26) / 2, { ry: a }), color: DARK, shade: [1, 1] });
    blades.push({ geometry: new THREE.BoxGeometry(0.26, 0.024, 0.145), matrix: place(Math.cos(a) * (R - 0.13), 0, -Math.sin(a) * (R - 0.13), { ry: a }), color: i % 2 ? '#f6f8fa' : RED, shade: [1, 1] });
  }
  rotor.add(solid(blades, false));
  const disc = bright(new THREE.CircleGeometry(R, 48).rotateX(-HALF), '#ffffff', { transparent: true, opacity: 0.3, depthWrite: false });
  disc.renderOrder = 4;
  g.add(rotor, disc);
  disc.position.copy(rotor.position);

  // The small rotor at the tail, turning on its side.
  const tail = new THREE.Group();
  tail.position.set(-1.84, 0.5, 0.06);
  tail.add(solid([0, 1].map((i) => ({ geometry: new THREE.BoxGeometry(0.5, 0.07, 0.016), matrix: place(0, 0, 0, { rz: i * HALF }), color: DARK, shade: [1, 1] })), false));
  g.add(tail);

  // An arm at each window, to wave with: it turns at the sill.
  const arms = [-1, 1].map((s) => {
    const arm = new THREE.Group();
    arm.position.set(-0.02, -0.06, s * 0.46);
    arm.add(solid([
      { geometry: new THREE.CapsuleGeometry(0.035, 0.16, 4, 8), matrix: place(0, 0.1, 0), color: s < 0 ? '#2e6fd0' : '#e8347a', shade: [0.9, 1.05] },
      { geometry: new THREE.SphereGeometry(0.05, 10, 8), matrix: place(0, 0.23, 0), color: SKINS[s < 0 ? 1 : 0] },
    ], false));
    g.add(arm);
    return { arm, s };
  });
  return { group: g, rotor, tail, arms };
}

/* --------------------------------------------------------- the balloon -- */

/**
 * A hot air balloon in twelve stripes of red, yellow and cream, with a
 * wicker basket, two children in it who wave, and a flame under its mouth.
 * Its place is the middle of the balloon itself; the basket's floor is 1.72 m
 * under it.
 */
function makeBalloon() {
  const g = new THREE.Group();
  const STRIPES = ['#f24a3d', '#ffd23c', '#fff6df'], WICKER = '#cf9150', WICKER_DEEP = '#a86c36', ROPE = '#8a5a30';
  const shape = [[0.001, 1.0], [0.3, 0.965], [0.56, 0.82], [0.76, 0.58], [0.86, 0.27], [0.85, 0.0], [0.76, -0.28], [0.58, -0.56], [0.38, -0.8], [0.25, -0.95], [0.22, -1.0]].map(([x, y]) => new THREE.Vector2(x, y));
  const parts = [];
  for (let i = 0; i < 12; i += 1) {
    parts.push({ geometry: new THREE.LatheGeometry(shape, 3, (i / 12) * TAU, TAU / 12), matrix: place(0, 0, 0), color: STRIPES[i % 3], shade: [0.8, 1.06] });
  }
  parts.push({ geometry: new THREE.CylinderGeometry(0.225, 0.2, 0.1, 20, 1, true), matrix: place(0, -1.05, 0), color: '#c7352f', shade: [0.9, 1.05] });
  for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) parts.push(rod([x * 0.15, -1.1, z * 0.15], [x * 0.2, -1.42, z * 0.2], 0.008, ROPE, 5));
  parts.push(
    { geometry: new THREE.CylinderGeometry(0.29, 0.25, 0.3, 20), matrix: place(0, -1.57, 0), color: WICKER, shade: [0.8, 1.05] },
    { geometry: new THREE.TorusGeometry(0.29, 0.026, 8, 24), matrix: place(0, -1.42, 0, { rx: HALF }), color: WICKER_DEEP },
    { geometry: new THREE.TorusGeometry(0.276, 0.012, 6, 24), matrix: place(0, -1.53, 0, { rx: HALF }), color: WICKER_DEEP },
    { geometry: new THREE.TorusGeometry(0.262, 0.012, 6, 24), matrix: place(0, -1.63, 0, { rx: HALF }), color: WICKER_DEEP },
    { geometry: new THREE.CylinderGeometry(0.05, 0.06, 0.07, 10), matrix: place(0, -1.2, 0), color: '#56606c' },
    // The two in the basket: their shoulders, and their heads over the rim.
    { geometry: new THREE.SphereGeometry(0.11, 14, 10), matrix: place(-0.13, -1.41, 0.05, { sy: 0.8 }), color: '#e8347a', shade: [0.85, 1.05] },
    { geometry: new THREE.SphereGeometry(0.11, 14, 10), matrix: place(0.13, -1.41, 0.05, { sy: 0.8 }), color: '#2fae6a', shade: [0.85, 1.05] },
    ...moved(miniHead(0.135, { skin: SKINS[0], girl: true }), place(-0.135, -1.23, 0.07)),
    ...moved(miniHead(0.135, { skin: SKINS[1] }), place(0.135, -1.23, 0.07)),
  );
  g.add(solid(parts, false));
  // The flame: it stands in the mouth, and grows when the burner roars.
  const flame = new THREE.Group();
  flame.position.set(0, -1.17, 0);
  flame.add(bright(new THREE.ConeGeometry(0.1, 0.42, 14).translate(0, 0.21, 0), '#ff8a1f'), bright(new THREE.ConeGeometry(0.055, 0.28, 12).translate(0, 0.14, 0), '#ffe45a'));
  g.add(flame);
  // An arm each, to wave with.
  const arms = [-1, 1].map((s) => {
    const arm = new THREE.Group();
    arm.position.set(s * 0.25, -1.4, 0.07);
    arm.add(solid([
      { geometry: new THREE.CapsuleGeometry(0.028, 0.14, 4, 8), matrix: place(0, 0.09, 0), color: SKINS[s < 0 ? 0 : 1], shade: [0.9, 1.05] },
      { geometry: new THREE.SphereGeometry(0.04, 10, 8), matrix: place(0, 0.2, 0), color: SKINS[s < 0 ? 0 : 1] },
    ], false));
    g.add(arm);
    return { arm, s };
  });
  return { group: g, flame, arms };
}

/* ---------------------------------------------------------- the rocket -- */

/** A toy rocket, white with a red nose and four red fins and one round window. It stands on its tail: its place is its foot. */
function makeRocket() {
  const g = new THREE.Group();
  const WHITE = '#ffffff', RED = '#f0483e', DARK = '#56606c';
  const nose = [[0.21, 0], [0.2, 0.12], [0.165, 0.27], [0.1, 0.4], [0.04, 0.47], [0.001, 0.49]].map(([x, y]) => new THREE.Vector2(x, y));
  const fin = [[0.19, 0.52], [0.19, 0.1], [0.4, -0.02], [0.4, 0.16]];
  const parts = [
    { geometry: new THREE.CylinderGeometry(0.11, 0.16, 0.12, 18), matrix: place(0, 0.06, 0), color: DARK, shade: [0.9, 1.05] },
    { geometry: new THREE.CylinderGeometry(0.21, 0.21, 0.95, 30), matrix: place(0, 0.595, 0), color: WHITE, shade: [0.84, 1.03] },
    { geometry: new THREE.LatheGeometry(nose, 30), matrix: place(0, 1.07, 0), color: RED, shade: [0.88, 1.08] },
    { geometry: new THREE.CylinderGeometry(0.214, 0.214, 0.075, 30, 1, true), matrix: place(0, 0.24, 0), color: RED, shade: [1, 1] },
    { geometry: new THREE.CircleGeometry(0.092, 24), matrix: place(0, 0.76, 0.2), color: GLASS, shade: [0.92, 1.02] },
    { geometry: new THREE.TorusGeometry(0.092, 0.022, 8, 24), matrix: place(0, 0.76, 0.203), color: FRAME },
    ...[0, 1, 2, 3].map((i) => ({ geometry: slab(fin, 0.04), matrix: place(0, 0, 0, { ry: i * HALF + 0.5 }), color: RED, shade: [0.86, 1.05] })),
  ];
  g.add(solid(parts));
  const flame = new THREE.Group();
  flame.position.set(0, 0.03, 0);
  flame.add(bright(new THREE.ConeGeometry(0.14, 0.62, 14).rotateX(Math.PI).translate(0, -0.31, 0), '#ff8a1f'), bright(new THREE.ConeGeometry(0.075, 0.4, 12).rotateX(Math.PI).translate(0, -0.2, 0), '#ffe45a'));
  g.add(flame);
  return { group: g, flame };
}

/** The pad the rocket stands on: a low grey drum with a yellow edge, and a little red tower beside it. Its place is its foot; its top is 0.1 m up. */
function makePad() {
  const RED = '#e5533d', GREY = '#cfd6de';
  const parts = [
    { geometry: new THREE.CylinderGeometry(0.42, 0.47, 0.1, 30), matrix: place(0, 0.05, 0), color: GREY, shade: [0.82, 1.02] },
    { geometry: new THREE.CylinderGeometry(0.425, 0.435, 0.03, 30, 1, true), matrix: place(0, 0.085, 0), color: '#ffcf33', shade: [1, 1] },
    { geometry: new THREE.CylinderGeometry(0.28, 0.28, 0.012, 24), matrix: place(0, 0.104, 0), color: '#aab4bf', shade: [1, 1] },
    rod([-0.38, 0.1, -0.16], [-0.38, 1.02, -0.16], 0.018, RED, 6), rod([-0.38, 0.1, 0.02], [-0.38, 1.02, 0.02], 0.018, RED, 6),
    ...[0.28, 0.5, 0.72, 0.94].map((y) => rod([-0.38, y, -0.16], [-0.38, y, 0.02], 0.012, RED, 5)),
    rod([-0.38, 0.94, -0.07], [-0.22, 0.94, -0.07], 0.014, RED, 5),
  ];
  return solid(parts);
}

/** A solid number, `high` tall, in the colour of a word and standing as the words do. Its place is the middle of its foot. */
function numeral(char, outlines, high, color) {
  const { unitsPerEm, glyphs } = outlines;
  const glyph = glyphs[char];
  const path = new THREE.ShapePath(), s = 1 / unitsPerEm;
  for (const c of glyph.commands) {
    if (c[0] === 'M') path.moveTo(c[1] * s, -c[2] * s);
    else if (c[0] === 'L') path.lineTo(c[1] * s, -c[2] * s);
    else if (c[0] === 'Q') path.quadraticCurveTo(c[1] * s, -c[2] * s, c[3] * s, -c[4] * s);
    else if (c[0] === 'C') path.bezierCurveTo(c[1] * s, -c[2] * s, c[3] * s, -c[4] * s, c[5] * s, -c[6] * s);
    else if (c[0] === 'Z') path.currentPath?.closePath();
  }
  const em = high / 0.714;
  const geometry = new THREE.ExtrudeGeometry(path.toShapes(false), { depth: 0.16, bevelEnabled: true, bevelThickness: 0.028, bevelSize: 0.022, bevelSegments: 3, curveSegments: 12 });
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  geometry.translate(-(box.min.x + box.max.x) / 2, -(box.min.y + box.max.y) / 2, -(box.min.z + box.max.z) / 2);
  geometry.scale(em, em, em);
  const front = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0 });
  const edge = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.62), roughness: 0.5, metalness: 0 });
  const mesh = new THREE.Mesh(geometry, [front, edge]);
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.visible = false;
  return mesh;
}

/** Many soft round puffs drawn as one: the rocket's smoke, the dust under the elephant. Each frame says where each is. */
function makePuffs(count) {
  const geometry = mergeParts([{ geometry: new THREE.SphereGeometry(1, 16, 12), matrix: place(0, 0, 0), color: '#ffffff', shade: [0.8, 1] }]);
  const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false }), count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  const white = new THREE.Color('#ffffff');
  for (let i = 0; i < count; i += 1) mesh.setColorAt(i, white);
  return { mesh, count, used: 0, colour: new THREE.Color() };
}
/** One puff, this frame: where, how big, what colour. */
function puff(p, x, y, z, r, color = '#ffffff') {
  if (p.used >= p.count || r <= 0.001) return;
  S.set(r, r, r);
  p.mesh.setMatrixAt(p.used, M.compose(P.set(x, y, z), NOTURN, S));
  p.mesh.setColorAt(p.used, p.colour.set(color));
  p.used += 1;
}
/** Put away the puffs this frame did not use. */
function settle(p) {
  for (let i = p.used; i < p.count; i += 1) p.mesh.setMatrixAt(i, M.makeScale(0, 0, 0));
  p.mesh.instanceMatrix.needsUpdate = true;
  if (p.mesh.instanceColor) p.mesh.instanceColor.needsUpdate = true;
  p.mesh.visible = p.used > 0;
  p.used = 0;
}

/* -------------------------------------------------------- the elephant -- */

/**
 * A young elephant, round and blue-grey, with big pink-lined ears that
 * flap, four legs that step, a trunk that bends all along its length, and a
 * kind face. Its head is at +x. Its group's place is the ground under it.
 */
function makeElephant() {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const SKIN = '#93b3e6', DEEP = '#7397d0', DARK = '#5877ad', EAR = '#f9bccb', NAIL = '#f6ecd8', TUSK = '#fff6e2';
  body.add(solid([
    { geometry: new THREE.SphereGeometry(0.5, 30, 22), matrix: place(-0.06, 0.86, 0, { sx: 1.28, sy: 1.0, sz: 0.96 }), color: SKIN, shade: [0.8, 1.06] },
    rod([-0.68, 0.98, 0], [-0.8, 0.62, 0], 0.024, DEEP, 6),
    { geometry: new THREE.SphereGeometry(0.05, 8, 6), matrix: place(-0.805, 0.59, 0, { sy: 1.4 }), color: DARK },
  ]));
  // Legs: each turns at the hip.
  const legs = [[0.34, 0.27], [0.34, -0.27], [-0.44, 0.27], [-0.44, -0.27]].map(([x, z]) => {
    const hip = new THREE.Group();
    hip.position.set(x, 0.56, z);
    hip.add(solid([
      { geometry: new THREE.CylinderGeometry(0.165, 0.175, 0.54, 18), matrix: place(0, -0.29, 0), color: SKIN, shade: [0.78, 1.0] },
      { geometry: new THREE.SphereGeometry(0.17, 14, 10), matrix: place(0, -0.02, 0), color: SKIN, shade: [0.95, 1.02] },
      ...[-1, 0, 1].map((k) => ({ geometry: new THREE.SphereGeometry(0.042, 8, 6), matrix: place(0.15 - Math.abs(k) * 0.02, -0.51, k * 0.085, { sx: 0.6 }), color: NAIL })),
    ]));
    body.add(hip);
    return hip;
  });

  // The head: it nods and tips on the neck.
  const head = new THREE.Group();
  head.position.set(0.56, 1.1, 0);
  body.add(head);
  const skull = [
    { geometry: new THREE.SphereGeometry(0.4, 30, 22), matrix: place(0, 0, 0, { sx: 0.96, sz: 0.98 }), color: SKIN, shade: [0.84, 1.07] },
    { geometry: new THREE.SphereGeometry(0.2, 16, 12), matrix: place(0.02, 0.27, 0.13), color: SKIN, shade: [0.96, 1.07] },
    { geometry: new THREE.SphereGeometry(0.2, 16, 12), matrix: place(0.02, 0.27, -0.13), color: SKIN, shade: [0.96, 1.07] },
  ];
  for (const s of [-1, 1]) {
    skull.push({ geometry: new THREE.ConeGeometry(0.04, 0.2, 10), matrix: place(0.34, -0.26, s * 0.17, { rz: -HALF - 0.5 }), color: TUSK });
    skull.push({ geometry: new THREE.SphereGeometry(0.075, 10, 8), matrix: place(0.27, -0.11, s * 0.25, { sx: 0.4, ry: -s * 0.75 }), color: '#f7a9b9' });
  }
  head.add(solid(skull));
  // Two faces: eyes open and a smile; eyes laughing.
  const eye = (s, parts) => parts.map(([r, out, up, color]) => ({
    geometry: new THREE.SphereGeometry(r, 14, 10),
    matrix: place(0.322 + out * 0.82, 0.07 + up, s * (0.218 + out * 0.57), { ry: -s * 0.6, sx: 0.5 }),
    color,
  }));
  const open = solid([-1, 1].flatMap((s) => eye(s, [[0.075, 0, 0, '#ffffff'], [0.046, 0.028, -0.005, '#22140e'], [0.016, 0.05, 0.02, '#ffffff']])), false);
  const happy = solid([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(0.055, 0.016, 6, 14, Math.PI), matrix: place(0.335, 0.06, s * 0.225, { ry: HALF - s * 0.6 }), color: '#22140e' })), false);
  // The smile is one line laid on the round of the face, so it shows either side of the trunk.
  const line = [];
  for (let k = -8; k <= 8; k += 1) {
    const round = k * 0.085, low = -0.66 + 0.22 * (k / 8) ** 2;
    line.push(new THREE.Vector3(0.395 * Math.cos(low) * Math.cos(round), 0.405 * Math.sin(low), 0.4 * Math.cos(low) * Math.sin(round)));
  }
  const smile = solid([{ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 26, 0.017, 6), matrix: place(0, 0, 0), color: '#4d5f8f', shade: [1, 1] }], false);
  head.add(open, happy, smile);
  // Ears: each turns where it joins the head, like a door.
  const ears = [-1, 1].map((s) => {
    const ear = new THREE.Group();
    ear.position.set(-0.06, 0.1, s * 0.27);
    ear.add(solid([
      { geometry: new THREE.SphereGeometry(0.3, 22, 16), matrix: place(-0.012, -0.03, s * 0.25, { sx: 0.13, sy: 1.12, sz: 0.98 }), color: SKIN, shade: [0.84, 1.05] },
      { geometry: new THREE.SphereGeometry(0.245, 20, 14), matrix: place(0.022, -0.03, s * 0.25, { sx: 0.1, sy: 1.1, sz: 0.96 }), color: EAR, shade: [0.92, 1.04] },
    ]));
    head.add(ear);
    return { ear, s };
  });
  // The trunk: nine pieces, each turning on the one before.
  const trunk = [];
  let last = head;
  for (let i = 0; i < 9; i += 1) {
    const joint = new THREE.Group();
    const r = lerp(0.135, 0.066, i / 8), long = 0.084;
    joint.position.set(i ? 0 : 0.3, i ? -long : -0.08, 0);
    joint.add(solid([{ geometry: new THREE.SphereGeometry(r, 14, 10), matrix: place(0, -long / 2, 0, { sy: 1.2 }), color: i === 8 ? DEEP : SKIN, shade: [0.86, 1.04] }]));
    last.add(joint);
    last = joint;
    trunk.push(joint);
  }
  return { group: g, body, legs, head, ears, trunk, open, happy, smile };
}
/** Bend an elephant's trunk: how far forward it leaves the face, how much each piece curls on, and how much more the tip does. */
function bendTrunk(e, root, curl, tip, sway = 0) {
  e.trunk.forEach((joint, i) => {
    joint.rotation.z = i === 0 ? root : curl + (i > 5 ? tip : 0);
    joint.rotation.x = i === 0 ? 0 : sway * 0.12;
  });
}

/* ------------------------------------------------------------ the play -- */

const QT = new THREE.Quaternion();
/** Turn an arm to point along (x, y, z) of the child's own body, `much` of the way from where it is. */
function aim(who, i, x, y, z, much = 1) {
  V.set(x, y, z).normalize();
  who.arms[i].quaternion.slerp(QT.setFromUnitVectors(DOWN, V), clamp01(much));
}
/** An arm lifted out to the side by `out` (0 down, 1.57 level, 3 up), the hand brought `forward` towards the child. */
function lift(who, i, out, forward = 0, much = 1) {
  aim(who, i, (i ? 1 : -1) * Math.sin(out), -Math.cos(out), forward, much);
}
/** Point an arm at a place in the land. */
function reach(who, i, x, y, z, much = 1) {
  const arm = who.arms[i];
  V.set(x, y, z).sub(who.group.position).applyAxisAngle(UP, -who.group.rotation.y).divideScalar(who.size);
  V.sub(who.body.position).sub(arm.position).normalize();
  arm.quaternion.slerp(QT.setFromUnitVectors(DOWN, V), clamp01(much));
}

/** Put a flier at a place, its nose turned `heading` round (0 is to the right, a quarter turn is away from the child), tipped `pitch` nose-up, and leaned `lean` towards the child. */
function pose(group, p, heading, pitch = 0, lean = 0, size = 1) {
  group.visible = true;
  group.position.copy(p);
  group.rotation.set(lean, heading, pitch);
  group.scale.setScalar(size);
}
/** Which way something is going, from where it is now and where it will be a moment on; `else_` if it is hardly moving. */
function going(from, to, else_) {
  const dx = to.x - from.x, dz = to.z - from.z;
  return Math.hypot(dx, dz) < 0.004 ? else_ : Math.atan2(-dz, dx);
}
const SOON = 0.06;
/** How much bigger the bird is when it is named, and when it waits in the sky; and the butterfly on its flowers. */
const BIRD_NAMED = 1.5, BIRD_WAITS = 1.25, FLY_ON_FLOWER = 1.45;

/** Where each thing waits, small and high, once its own step is over. */
const HOME = { bird: spot(314, 196, 4.2), kite: spot(426, 172, 4.7), plane: spot(494, 60, 9), heli: spot(858, 84, 11), balloon: spot(1000, 185, 12) };
/** Where the balloon stops at the top of its climb; it drifts off to its waiting place as the next step begins. */
const BALLOON_TOP = spot(708, 146, 5.4);
/** It stays about one place there, side on, so that its wings are always seen. */
function birdHome(out, T) {
  return out.set(HOME.bird[0] + 0.14 * Math.sin(T * 0.7), HOME.bird[1] + 0.08 * Math.sin(T * 1.6), HOME.bird[2]);
}
/** Which way the bird faces as it waits: to the right, over the grass, and a little to the child. */
const BIRD_FACES = -0.4, BIRD_LEANS = 0.7;
/** The bird of the first step: in from the left, across the sky, and round again to the place its own step begins from. */
const BIRD_FIRST = [[2.8, spot(-60, 190, 5.2)], [5.6, spot(800, 172, 3.7)], [6.2, spot(800, 172, 3.7)], [8.0, spot(735, 184, 3.4)]];
/** `aside` goes from 0 to 1 as it moves over to the left, clear of the helicopter's blades. */
function planeHome(out, T, aside = 1) {
  const a = (T * TAU) / 24;
  return out.set(HOME.plane[0] + 1.6 * (1 - aside) + Math.cos(a) * 0.25, HOME.plane[1] + 0.06 * Math.sin(a * 5), HOME.plane[2]);
}
/** Which way the aeroplane faces up there: to the left, its windows to the child. */
const PLANE_FACES = Math.PI + 0.08;
function kiteHome(out, T) {
  return out.set(HOME.kite[0] + 0.14 * Math.sin(T * 1.3), HOME.kite[1] + 0.1 * Math.sin(T * 2.1), HOME.kite[2]);
}
function kiteHigh(out, T) {
  return out.set(KITE_HIGH[0] + 0.12 * Math.sin(T * 1.3), KITE_HIGH[1] + 0.07 * Math.sin(T * 2.1), KITE_HIGH[2]);
}
function heliHome(out, T) {
  return out.set(HOME.heli[0] + 0.12 * Math.sin(T * 1.1), HOME.heli[1] + 0.14 * Math.sin(T * 1.7), HOME.heli[2]);
}
function balloonHome(out, T) {
  return out.set(HOME.balloon[0] + 0.15 * Math.sin(T * 0.5), HOME.balloon[1] + 0.2 * Math.sin(T * 0.8), HOME.balloon[2]);
}

/** The middle of the sky, where a thing is when it is named. */
const HERO = { bird: spot(640, 190, 2.45), fly: spot(640, 244, 1.5), kite: spot(645, 206, 2.3), plane: spot(700, 252, 3.5), heli: spot(694, 242, 3.5), balloon: spot(708, 184, 3.9) };
/** How high the wind takes the kite in its own step; it drifts to its waiting place as the next step begins. */
const KITE_HIGH = spot(560, 142, 3.3);
/** Where the rocket's pad and the elephant stand, and where the three flowers are (across, out, how tall, petals, heart). */
const PAD = { x: 1.25, z: -2.6 }, JUMBO = { x: 1.0, z: -2.72 };
const FLOWERS = [[1.42, -3.08, 0.64, '#ff6fa3', '#ffd23c'], [1.81, -3.05, 0.84, '#ffa726', '#8a4a1c'], [2.2, -3.08, 0.7, '#ffffff', '#ffc21f']];

AFRAME.registerComponent('udaan', {
  schema: {
    /** What each step plays, in order: hello, bird, butterfly, kite, plane, heli, balloon, rocket, no, last. */
    acts: { type: 'string', default: '' },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    const root = new THREE.Group();
    this.root = root;
    this.el.setObject3D('mesh', root);
    const add = (thing) => { root.add(thing); return thing; };

    // The page, its clouds, and what is in it when it is space.
    this.RADIUS = 46;
    this.page = add(pageDome(this.RADIUS));
    this.day = DAY.map((c) => new THREE.Color(c));
    this.space = SPACE.map((c) => new THREE.Color(c));
    this.top = this.day[0].clone(); this.low = this.day[1].clone();
    paintPage(this.page, this.top, this.low, this.RADIUS);
    this.painted = 0;
    this.clouds = [[250, 152, 20, 7], [1040, 226, 20, 6], [806, 50, 23, 4.6]].map(([sx, sy, d, w]) => {
      const c = add(cloud(w));
      c.userData.home = spot(sx, sy, d);
      c.position.fromArray(c.userData.home);
      c.rotation.y = Math.atan2(-c.position.x, d);
      return c;
    });
    this.stars = add(dots(80, 0.6, (i) => (i % 4 ? '#ffffff' : '#ffe9a8')));
    {
      const p = this.stars.geometry.getAttribute('position');
      for (let i = 0; i < 80; i += 1) {
        const round = (rnd(i, 1) - 0.5) * 2.5, up = -0.02 + rnd(i, 2) * 1.05;
        p.setXYZ(i, 34 * Math.cos(up) * Math.sin(round), EYE + 34 * Math.sin(up), -34 * Math.cos(up) * Math.cos(round));
      }
      p.needsUpdate = true;
    }
    this.stars.visible = false;
    this.planet = add(solid([
      { geometry: new THREE.SphereGeometry(1.5, 24, 18), matrix: place(0, 0, 0), color: '#ffb85c', shade: [0.78, 1.08] },
      { geometry: new THREE.SphereGeometry(1.52, 24, 6, 0, TAU, 1.2, 0.35), matrix: place(0, 0, 0), color: '#f59a45', shade: [1, 1] },
      { geometry: new THREE.TorusGeometry(2.3, 0.14, 6, 40), matrix: place(0, 0, 0, { rx: HALF - 0.3, sy: 1 }), color: '#ffe7a8', shade: [1, 1] },
    ], false));
    this.planet.position.fromArray(spot(318, 132, 30));
    this.planet.rotation.z = 0.35;
    this.planet.visible = false;

    // The ribbon of grass and its three flowers.
    add(ribbon());
    this.grass = add(tufts());
    leanGrass(this.grass, 0);
    this.flowers = FLOWERS.map(([x, z, h, petal, heart]) => {
      const f = flower(h, petal, heart);
      f.group.position.set(x, TOP, z);
      f.x = x; f.z = z;
      add(f.group);
      return f;
    });

    // A sister and her little brother, on the left.
    this.didi = child({ girl: true, skin: '#dba274', hair: '#2a1710', size: 0.98, seed: 0.4, cloth: '#e8347a', trim: '#ffd23c' });
    this.bhai = child({ girl: false, skin: '#cf9566', hair: '#22130c', size: 0.9, seed: 1.9, cloth: '#ffb81f', trim: '#e8532a' });
    this.didi.group.position.set(-1.42, TOP, -2.6); this.didi.group.rotation.y = 0.28;
    this.bhai.group.position.set(-2.25, TOP, -2.8); this.bhai.group.rotation.y = 0.42;
    add(this.didi.group); add(this.bhai.group);

    // Everything that is named.
    this.bird = makeBird(); add(this.bird.group);
    this.fly = makeButterfly(); add(this.fly.group);
    this.kite = makeKite(1.0, '#ff4b3a', '#ffd23c', '#ff8a1f'); add(this.kite.group);
    this.string = add(cord('#8d6b4b'));
    this.wind = [0, 1, 2].map(() => { const s = makeSwoosh(); add(s.mesh); return s; });
    this.plane = makePlane(); add(this.plane.group);
    this.heli = makeHeli(); add(this.heli.group);
    this.balloon = makeBalloon(); add(this.balloon.group);
    this.rocket = makeRocket(); add(this.rocket.group);
    this.pad = add(makePad());
    this.jumbo = makeElephant(); add(this.jumbo.group);
    this.puffs = makePuffs(48); add(this.puffs.mesh);
    this.digits = [];
    loadOutlines().then((outlines) => { this.digits = ['3', '2', '1'].map((c) => add(numeral(c, outlines, 0.82, '#ff5a36'))); }).catch(() => {});
    for (const one of [this.bird, this.fly, this.kite, this.plane, this.heli, this.balloon, this.rocket, this.jumbo]) one.group.visible = false;
    this.string.visible = false; this.pad.visible = false;

    /** What the children are watching, and where the girl's hands are. */
    this.seen = new THREE.Vector3(0, 3, -4);
    this.hand = new THREE.Vector3();
    this.at = new THREE.Vector3(); this.next = new THREE.Vector3();
  },

  tick() {
    if (!showing(this.el)) return;
    const n = Math.max(1, stepNumber());
    const act = this.acts[n - 1] ?? 'hello';
    const t = stepSeconds(), T = lessonSeconds();
    const lang = spoken();
    const cue = (name) => { const c = CUES[act]?.[name]; return c ? (c[lang] ?? c.en) : 0; };
    /** Whether a thing's own step is over, so that it is up in the sky. */
    const done = (name) => { const i = this.acts.indexOf(name); return i >= 0 && n - 1 > i; };
    const { didi, bhai, seen, at, next } = this;
    const last = act === 'last';

    /* The page: day, or the space the rocket goes up into. */
    const dark = act === 'rocket' ? ramp(t, cue('space') - 0.25, cue('space') + 1.2) : 0;
    const daylight = dark < 0.5;
    this.page.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    const shade = Math.round(dark * 80);
    if (shade !== this.painted) {
      this.top.copy(this.day[0]).lerp(this.space[0], dark);
      this.low.copy(this.day[1]).lerp(this.space[1], dark);
      paintPage(this.page, this.top, this.low, this.RADIUS);
      this.painted = shade;
    }
    this.clouds.forEach((c, i) => {
      c.position.x = c.userData.home[0] + 0.5 * Math.sin(T * 0.11 + i * 2.1);
      c.material.opacity = clamp01(1 - dark * 1.6);
      c.visible = c.material.opacity > 0.01;
    });
    this.stars.visible = dark > 0.02;
    this.stars.material.opacity = dark * (0.82 + 0.18 * Math.sin(T * 3.1));
    this.planet.visible = dark > 0.3;
    this.planet.scale.setScalar(Math.max(0.001, pop(dark, 0.3, 0.7)));

    /* The children at rest; each step then moves what it needs. */
    rest(didi); rest(bhai);
    const blink = (who, mouth = 'smile') => look(who, (T + who.seed * 2.1) % 3.6 < 0.13 ? 'shut' : 'open', mouth);
    const glad = (who) => look(who, 'happy', 'laugh');
    const bounce = (who, high = 0.05, speed = 4, phase = 0) => { who.body.position.y = high * Math.abs(Math.sin(T * speed + phase + who.seed)); };
    const wave = (who, i, much = 1) => lift(who, i, 2.5 + 0.34 * Math.sin(T * 9 + who.seed * 3), 0.25, much);
    const clap = (who, much = 1) => { for (const i of [0, 1]) aim(who, i, (i ? 1 : -1) * (0.08 + 0.16 * (0.5 + 0.5 * Math.sin(T * 15))), -0.3, 0.95, much); };
    blink(didi); blink(bhai);
    let watching = 1;
    // The kite, once it is up, is on a string in the hand nearer the middle, clear of her head and of the boy: she waves with the other.
    const holds = done('kite') && daylight;
    const free = done('kite') ? 0 : 1;

    /* The wind, which the kite's step blows. */
    let wind = 0;
    if (act === 'kite') wind = during(t, cue('wind'), cue('wind') + 4.6, 0.5);

    /* What the children do, by step. */
    if (act === 'hello') {
      const hi = during(t, 0.3, 2.9, 0.35);
      wave(didi, 1, hi); wave(bhai, 0, during(t, 0.6, 2.9, 0.35));
      bounce(didi, 0.03 * hi, 5);
      const up = ramp(t, 3.0, 3.8);
      along(seen, t, BIRD_FIRST);
      watching = up;
      reach(didi, 1, seen.x, seen.y, seen.z, during(t, 3.6, 7.2, 0.5));
      if (t > 5.4) { bounce(bhai, 0.05, 6); clap(bhai, during(t, 5.4, 7.6, 0.3)); }
    } else if (act === 'bird') {
      // She points to it.
      reach(didi, 1, seen.x, seen.y, seen.z, during(t, 1.6, 5.0, 0.5));
      if (t > 5.0 && t < 6.9) { glad(didi); glad(bhai); clap(bhai, during(t, 5.0, 6.9, 0.25)); bounce(bhai, 0.04, 7); }
      else if (t > 6.9) wave(bhai, 0, during(t, 6.9, 8.4, 0.3));
    } else if (act === 'butterfly') {
      reach(bhai, 1, seen.x, seen.y, seen.z, during(t, 2.4, 6.2, 0.4));
      if (t > 5.4) { clap(didi, during(t, 5.4, 7.4, 0.3)); bounce(didi, 0.03, 6); }
    } else if (act === 'kite') {
      // Both her hands are on the string, and she leans back against the pull.
      // At the end one hand lets go, and the other holds the string up, as it will from now on.
      const frees = ramp(t, 7.0, 8.1);
      aim(didi, 0, 0.1, -0.5, 0.85, 1 - frees); aim(didi, 1, 0.25, -0.38, 0.9);
      lift(didi, 1, 1.95, 0.3, frees);
      didi.body.rotation.x = -0.1 * wind - 0.05;
      didi.body.rotation.z = -0.05 * wind * Math.sin(T * 2.6);
      if (wind > 0.3) { look(didi, 'open', 'oh'); glad(bhai); bounce(bhai, 0.05, 7); lift(bhai, 0, 2.6, 0.2, wind); lift(bhai, 1, 2.6, 0.2, wind); }
    } else if (act === 'plane') {
      const bye = during(t, cue('far') - 0.2, cue('far') + 4.5, 0.4);
      wave(didi, free, Math.max(bye, during(t, 0.9, 2.4, 0.3))); wave(bhai, 0, bye); wave(bhai, 1, bye * 0.9);
      if (bye > 0.5) bounce(bhai, 0.04, 6);
    } else if (act === 'heli') {
      const back = during(t, 4.8, 7.8, 0.35);
      wave(didi, free, back); wave(bhai, 1, back);
      if (t > cue('round') && t < cue('round') + 2.2) { look(bhai, 'open', 'oh'); }
    } else if (act === 'balloon') {
      // A little jump with each "up".
      let hop = 0;
      for (const name of ['up1', 'up2', 'up3']) hop = Math.max(hop, during(t, cue(name), cue(name) + 0.42, 0.18));
      didi.body.position.y = 0.07 * hop; bhai.body.position.y = 0.09 * hop;
      lift(bhai, 0, 2.7, 0.2, hop); lift(bhai, 1, 2.7, 0.2, hop);
      wave(didi, free, during(t, cue('up3') + 0.5, 8.4, 0.4));
      if (hop > 0.2) { glad(bhai); }
    } else if (act === 'rocket') {
      const go = cue('go');
      // He covers his ears; she counts with a bounce on each number.
      const ears = during(t, cue('three') - 0.3, go + 1.1, 0.3);
      aim(bhai, 0, -0.12, 0.92, 0.3, ears); aim(bhai, 1, 0.12, 0.92, 0.3, ears);
      let count = 0;
      for (const name of ['three', 'two', 'one']) count = Math.max(count, during(t, cue(name), cue(name) + 0.32, 0.12));
      didi.body.position.y = 0.05 * count;
      if (t > go && t < go + 1.6) { look(didi, 'open', 'oh'); look(bhai, 'open', 'oh'); }
      const far = during(t, cue('space') + 1.4, 12, 0.5);
      wave(didi, free, far); wave(bhai, 0, far * (1 - ears));
    } else if (act === 'no') {
      const no = cue('no'), walks = cue('walks');
      if (t > no + 0.15 && t < walks + 1.2) { glad(didi); glad(bhai); bounce(didi, 0.04, 8); bounce(bhai, 0.05, 8, 1); clap(bhai, during(t, no + 0.15, walks + 1.2, 0.25)); }
      const bye = during(t, walks + 1.0, 9.4, 0.4);
      wave(didi, free, bye); wave(bhai, 1, bye);
    } else if (last) {
      const all = ramp(t, 3.0, 3.8);
      seen.set(0.2, 3.2, -4.5);
      watching = 0.7;
      wave(didi, free, all); wave(bhai, 0, all); wave(bhai, 1, all * 0.9);
      if (all > 0.5) { glad(bhai); bounce(bhai, 0.06, 6); bounce(didi, 0.03, 6, 1); }
    }
    if (holds) lift(didi, 1, 1.95, 0.3);
    watch(didi, seen.x, seen.y, seen.z, watching); watch(bhai, seen.x, seen.y, seen.z, watching);
    didi.tresses.rotation.z = 0.32 * wind * (1 + 0.25 * Math.sin(T * 9));
    bhai.tresses.rotation.z = 0.25 * wind * (1 + 0.25 * Math.sin(T * 9 + 1));
    didi.group.updateWorldMatrix(true, true);

    /* The grass and the flowers: they lean when the wind blows. Two flowers go down out of the way of the pad and of the elephant. */
    leanGrass(this.grass, -0.75 * wind * (1 + 0.22 * Math.sin(T * 8)));
    const cleared = act === 'rocket' || act === 'no';
    this.flowers.forEach((f, i) => {
      f.group.rotation.z = 0.16 * wind * (1 + 0.3 * Math.sin(T * 7 + i)) + 0.02 * Math.sin(T * 1.3 + i * 2);
      const tall = i < 2 && cleared ? 1 - smooth(t / 0.35) : (i < 2 && last ? pop(t, 0.1 + i * 0.15, 0.4) : 1);
      f.group.scale.setScalar(Math.max(0.001, tall));
      f.group.visible = tall > 0.002;
      f.top.rotation.x = -0.32;
    });

    /* ---------------------------------------------------------- bird -- */
    const bird = this.bird;
    bird.group.visible = false;
    if (act === 'hello' && t > 2.8) {
      // A promise of the lesson: one bird crosses the sky, turns round, and is still there when its own step begins.
      along(at, t, BIRD_FIRST);
      at.y += 0.05 * Math.sin(t * 2.3) * ramp(t, 5.0, 6.0) * (1 - ramp(t, 7.3, 8.0));
      beat(bird, T * TAU * 1.7, 0.8);
      pose(bird.group, at, -Math.PI * ramp(t, 5.5, 6.4), 0.12, 0.45, SIZE.bird * BIRD_NAMED);
    } else if (act === 'bird') {
      // It comes close, side on, and beats its wings in the middle of the sky while it is spoken of; then it flies off to wait.
      along(at, t, [[0, BIRD_FIRST[3][1]], [0.9, HERO.bird]]);
      const there = ramp(t, 0.7, 1.6), leaves = ramp(t, 5.2, 7.3);
      at.x += 0.08 * Math.sin(t * 1.6) * there; at.y += 0.04 * Math.sin(t * 2.3) * there;
      at.lerp(birdHome(Q, T), leaves);
      at.y += 0.25 * Math.sin(Math.PI * leaves);
      // Slow, big beats while it is named; quicker ones to get away.
      beat(bird, TAU * (1.45 * Math.min(t, 5.2) + 2.1 * Math.max(0, t - 5.2)), 0.8);
      const heading = -Math.PI + 0.45 * during(t, 0.4, 5.6, 0.6);
      pose(bird.group, at, lerp(heading, BIRD_FACES, ramp(t, 6.7, 7.7)), 0.12 * (1 - leaves), lerp(0.45, BIRD_LEANS, leaves), SIZE.bird * lerp(BIRD_NAMED, BIRD_WAITS, leaves));
      seen.copy(at);
    } else if (done('bird') && daylight) {
      const b = cue('bird');
      const where = (out, dt) => {
        birdHome(out, T + dt);
        if (last) {
          // It comes down and flies a wide round in the middle of the sky.
          const a = -(t + dt - b) * 1.2 + 2.7;
          Q.fromArray(spot(312, 212, 3.6));
          Q.x += Math.cos(a) * 0.34; Q.y += 0.1 * Math.sin(a * 2); Q.z += Math.sin(a) * 0.3;
          out.lerp(Q, ramp(t + dt, b - 0.15, b + 1.0));
        }
        return out;
      };
      where(at, 0); where(next, SOON);
      beat(bird, T * TAU * 1.9, 0.7);
      const round = last ? ramp(t, b - 0.15, b + 0.6) : 0;
      pose(bird.group, at, BIRD_FACES + shortTurn(BIRD_FACES, going(at, next, 0)) * round, 0, lerp(BIRD_LEANS, 0.25, round), SIZE.bird * lerp(BIRD_WAITS, 1.15, round));
    }

    /* ----------------------------------------------------- butterfly -- */
    const fly = this.fly;
    fly.group.visible = false;
    const seat = (i, out, size = 1) => out.set(this.flowers[i].x, TOP + this.flowers[i].h + 0.09 * size, this.flowers[i].z + 0.08);
    if (act === 'butterfly') {
      // It is named in the middle, close; then flower, flower, flower.
      const LEGS = [[2.3, 3.1, -1, 0], [3.8, 4.4, 0, 1], [5.2, 5.8, 1, 2]];
      const where = (out, dt) => {
        const s = t + dt;
        along(out, s, [[0, spot(1020, 110, 3.2)], [0.9, HERO.fly]]);
        out.x += 0.07 * Math.sin(s * 5.1); out.y += 0.05 * Math.sin(s * 7.3);
        for (const [from, to, a, b] of LEGS) {
          if (s < from) break;
          const k = smooth((s - from) / (to - from));
          if (a < 0) Q.copy(out); else seat(a, Q, 2);
          out.copy(Q).lerp(seat(b, P, 2), k);
          out.y += 0.24 * Math.sin(Math.PI * k);
        }
        return out;
      };
      where(at, 0); where(next, SOON);
      // On a flower its wings open and shut slowly; in the air they flutter.
      const sat = LEGS.reduce((most, [, to], i) => Math.max(most, during(t, to - 0.08, (LEGS[i + 1]?.[0] ?? 99) + 0.1, 0.22)), 0);
      // While it is named it holds its wings open to the child, as it does on a flower.
      const shown = Math.max(sat, during(t, 0.4, 2.45, 0.35));
      flutter(fly, lerp(0.5 + 0.5 * Math.sin(t * TAU * 3.3), 0.26 + 0.26 * Math.sin(T * (sat > 0.5 ? 2.6 : 9)), shown));
      const heading = going(at, next, 0);
      pose(fly.group, at, heading + shortTurn(heading, HALF) * shown, lerp(0.15, 0.95, shown), lerp(0.85, 0, shown), SIZE.fly * lerp(1.6, FLY_ON_FLOWER, ramp(t, 2.3, 3.1)));
      // A flower nods when it is landed on.
      LEGS.forEach(([, to, , b]) => { if (t > to) this.flowers[b].top.rotation.x = -0.32 + 0.3 * Math.exp(-(t - to) * 3.2) * Math.sin((t - to) * 13); });
      seen.copy(at);
    } else if (done('butterfly')) {
      // It stays on the last flower, opening and shutting its wings.
      // While the elephant is on the grass it flutters above it, out of its way, and then comes back.
      const small = act === 'kite' ? ramp(t, 0, 1.2) : 1;
      seat(2, at, lerp(2, 1, small));
      const aloft = act === 'no' ? ramp(t, 0, 0.8) : last ? 1 - ramp(t, 0.1, 1.2) : 0;
      Q.fromArray(spot(868, 212, 3.0));
      Q.x += 0.05 * Math.sin(T * 2.1); Q.y += 0.04 * Math.sin(T * 3.3);
      at.lerp(Q, aloft);
      flutter(fly, 0.3 + 0.28 * Math.sin(T * lerp(2.2, 7, act === 'no' ? 1 : 0)));
      pose(fly.group, at, HALF, 0.95, 0, SIZE.fly * lerp(FLY_ON_FLOWER, 1, small));
    }

    /* ---------------------------------------------------------- kite -- */
    const kite = this.kite;
    kite.group.visible = false; this.string.visible = false;
    for (const s of this.wind) s.mesh.visible = false;
    if (act === 'kite') {
      const blows = cue('wind');
      didi.hands[0].getWorldPosition(this.hand).add(didi.hands[1].getWorldPosition(Q)).multiplyScalar(0.5);
      this.hand.lerp(didi.hands[1].getWorldPosition(Q), ramp(t, 7.0, 8.1));
      // Up out of her hands into the middle of the sky; then the wind takes it high.
      const climb = ramp(t, blows + 0.6, blows + 3.4);
      at.copy(this.hand); at.x += 0.25; at.y += 0.4; at.z += 0.1;
      at.lerp(Q.fromArray(HERO.kite), ramp(t, 0.05, 0.75));
      at.lerp(kiteHigh(Q, T), climb);
      at.x += 0.06 * Math.sin(T * 2.2) * (1 - climb);
      pose(kite.group, at, 0, 0, 0, SIZE.kite);
      // The wind comes from the right: the kite's head tips into it, and its tail trails away from it.
      kite.group.rotation.set(-0.22, 0, 0.08 * Math.sin(T * 2.3) - wind * (0.2 + 0.12 * Math.sin(T * 3.1)));
      // Its tail is short while it hangs over its name, and streams out as it climbs.
      wag(kite, T, 0, lerp(0.3, 1, climb));
      this.string.visible = true;
      stretch(this.string, this.hand, at);
      // Three white streaks of wind, one after another, as long as it blows.
      this.wind.forEach((s, j) => {
        const since = t - (blows + j * 0.42);
        const round = Math.floor(since / 1.5);
        if (since < 0 || blows + j * 0.42 + round * 1.5 > blows + 3.7) return;
        blow(s, 2.5 - j * 0.3 + rnd(round, j) * 0.4, [3.05, 2.3, 1.62][j] + rnd(round, j + 5) * 0.2, -3.5, 4.5, ((since % 1.5) / 1.15) * 1.48, 0.075);
      });
      seen.copy(at);
    } else if (holds) {
      const k = cue('kite');
      didi.hands[1].getWorldPosition(this.hand);
      kiteHome(at, T);
      if (act === 'plane') at.lerp(kiteHigh(Q, T), 1 - ramp(t, 0, 1.3));
      if (last) {
        // It dips down to dance where it can be seen.
        Q.fromArray(spot(485, 150, 4.2));
        Q.x += 0.18 * Math.sin(T * 1.5); Q.y += 0.12 * Math.sin(T * 2.3);
        at.lerp(Q, ramp(t, k - 0.15, k + 0.9));
      }
      pose(kite.group, at, 0, 0, 0, SIZE.kite);
      kite.group.rotation.set(-0.22, 0, 0.16 * Math.sin(T * 1.7) + 0.08);
      wag(kite, T, 0, 1);
      this.string.visible = true;
      stretch(this.string, this.hand, at);
    }

    /* ----------------------------------------------------- aeroplane -- */
    const plane = this.plane;
    plane.group.visible = false;
    if (act === 'plane') {
      const far = cue('far');
      const where = (out, dt) => {
        const s = t + dt;
        along(out, s, [[0, spot(1580, 190, 4.6)], [1.7, HERO.plane], [far, spot(652, 254, 3.5)]]);
        out.y += 0.05 * Math.sin((T + dt) * 2) * (1 - ramp(s, far, far + 1));
        // Far, far away: one slow straight flight, in full view all the way. It is measured
        // by how big it looks (1 / distance), so it does not shrink all at once.
        const k = ramp(s, far, 9.6), near = 3.5 / -HOME.plane[2];
        out.lerp(planeHome(Q, T + dt, 0), (k * near) / (1 - k * (1 - near)));
        return out;
      };
      where(at, 0); where(next, SOON);
      let heading = going(at, next, Math.PI);
      // Once it is here it keeps its windows to the child, its nose a little away as it leaves.
      heading += shortTurn(heading, PLANE_FACES - 0.12 * during(t, far, 9.6, 1.2)) * ramp(t, 1.2, 1.7);
      const climbs = 0.12 * during(t, far, 9.4, 1.0);
      pose(plane.group, at, heading, climbs, 0.2, SIZE.plane);
      seen.copy(at);
    } else if (done('plane') && daylight) {
      const p = cue('plane');
      const where = (out, dt) => {
        planeHome(out, T + dt, act === 'heli' ? ramp(t + dt, 0, 1.5) : 1);
        if (last) {
          // It comes down to the top of the gathering, and flies on the spot there.
          Q.fromArray(spot(655, 100, 7.5));
          Q.x += 0.25 * Math.sin((T + dt) * 0.8); Q.y += 0.08 * Math.sin((T + dt) * 1.7);
          out.lerp(Q, ramp(t + dt, p - 0.2, p + 1.5));
        }
        return out;
      };
      where(at, 0);
      pose(plane.group, at, PLANE_FACES, 0, 0.2, SIZE.plane);
    }

    /* ---------------------------------------------------- helicopter -- */
    const heli = this.heli;
    heli.group.visible = false;
    if (act === 'heli') {
      const round = cue('round');
      along(at, t, [[0, spot(1340, -50, 6)], [1.7, HERO.heli], [7.6, HERO.heli], [10.4, HOME.heli]]);
      const there = during(t, 1.4, 7.8, 0.5);
      at.y += 0.06 * Math.sin(T * 1.9) * there; at.x += 0.05 * Math.sin(T * 1.1) * there;
      // It tips its rotor to the child as the blades are spoken of.
      pose(heli.group, at, Math.PI + 0.5, -0.1 * (1 - ramp(t, 0.6, 1.8)), 0.4 + 0.16 * during(t, round - 0.2, round + 2.6, 0.5), SIZE.heli);
      const hello = during(t, 4.6, 7.4, 0.3);
      heli.arms.forEach(({ arm, s }) => { arm.scale.setScalar(Math.max(0.001, hello)); arm.rotation.set(s * 0.6, 0, 0.55 * Math.sin(T * 9)); });
      seen.copy(at);
    } else if (done('heli') && daylight) {
      pose(heli.group, heliHome(at, T), Math.PI + 0.5, 0, 0.34, SIZE.heli);
      heli.arms.forEach(({ arm }) => arm.scale.setScalar(0.001));
    }
    heli.rotor.rotation.y = T * TAU * 1.15;
    heli.tail.rotation.z = T * TAU * 2.6;

    /* ------------------------------------------------------- balloon -- */
    const balloon = this.balloon;
    balloon.group.visible = false;
    let roar = 0;
    if (act === 'balloon') {
      const ups = [cue('up1'), cue('up2'), cue('up3')];
      // In from the right to be named; then up, up, up, each a step higher and further, and there it stays.
      along(at, t, [[0, spot(1290, 290, 5.2)], [1.8, HERO.balloon]]);
      [spot(708, 170, 4.4), spot(708, 157, 4.9), BALLOON_TOP].forEach((step, i) => at.lerp(Q.fromArray(step), ramp(t, ups[i], ups[i] + 0.5)));
      at.x += 0.05 * Math.sin(T * 0.9);
      for (const u of ups) roar = Math.max(roar, during(t, u - 0.06, u + 0.42, 0.1));
      pose(balloon.group, at, 0, 0, 0, SIZE.balloon);
      balloon.group.rotation.z = 0.03 * Math.sin(T * 1.1);
      seen.copy(at);
    } else if (done('balloon') && daylight) {
      const b = cue('balloon');
      balloonHome(at, T);
      if (act === 'rocket') at.lerp(Q.fromArray(BALLOON_TOP).setX(BALLOON_TOP[0] + 0.05 * Math.sin(T * 0.9)), 1 - ramp(t, 0, 1.6));
      if (last) at.lerp(Q.fromArray(spot(912, 208, 5.8)), ramp(t, b - 0.2, b + 1.4));
      pose(balloon.group, at, 0, 0, 0, SIZE.balloon);
      balloon.group.rotation.z = 0.03 * Math.sin(T * 1.1);
      if (last) roar = during(t, b, b + 0.9, 0.15) * 0.8;
    }
    balloon.flame.scale.set(1 + 0.3 * roar, (0.28 + 1.25 * roar) * (1 + 0.14 * Math.sin(T * 41)), 1 + 0.3 * roar);
    balloon.arms.forEach(({ arm, s }) => { arm.rotation.z = -s * 0.5 + 0.42 * Math.sin(T * 8.5 + s); });

    /* -------------------------------------------------------- rocket -- */
    const rocket = this.rocket;
    rocket.group.visible = false; this.pad.visible = false;
    for (const d of this.digits) d.visible = false;
    if (act === 'rocket') {
      const counts = [cue('three'), cue('two'), cue('one')], go = cue('go'), space = cue('space');
      const since = t - go;
      // The pad comes up out of the grass with the rocket on it, and goes down again when the rocket has gone.
      const up = smooth(t / 0.55) * (1 + 0.08 * Math.sin(clamp01(t / 0.8) * Math.PI)) * (1 - ramp(t, go + 3.6, go + 4.3));
      this.pad.visible = up > 0.002;
      this.pad.position.set(PAD.x, TOP, PAD.z);
      this.pad.scale.setScalar(Math.max(0.001, up));
      const rise = since > 0.08 ? 5.4 * (since - 0.08) ** 2 : 0;
      const shake = during(t, counts[2], go + 0.2, 0.15) * 0.012 * Math.sin(T * 70);
      let fire = t < counts[0] ? 0 : lerp(0.22, 0.4, ramp(t, counts[0], go)) * (1 + 0.25 * Math.sin(T * 37));
      if (since > 0) fire = 1.25 * (1 + 0.14 * Math.sin(T * 43));
      if (rise < 16) {
        at.set(PAD.x + shake, TOP + 0.1 * up + rise, PAD.z);
        pose(rocket.group, at, 0, 0, 0, SIZE.rocket * Math.max(0.001, since > 0 ? 1 : up));
        seen.copy(at); seen.y += 0.9;
      } else if (dark > 0.5) {
        // Far off in space: small, and still climbing.
        const from = spot(742, 306, 5.6), to = spot(816, 160, 5.6), k = clamp01((t - (space + 0.7)) / (12.4 - space - 0.7));
        at.set(lerp(from[0], to[0], k), lerp(from[1], to[1], k), from[2]);
        pose(rocket.group, at, 0, 0, 0, SIZE.rocket);
        rocket.group.rotation.z = -Math.atan2(to[0] - from[0], to[1] - from[1]);
        seen.copy(at);
      } else seen.set(PAD.x, 7, PAD.z);
      rocket.flame.visible = fire > 0.01;
      rocket.flame.scale.set(0.7 + 0.3 * fire, fire, 0.7 + 0.3 * fire);
      // 3, 2, 1: each number in the middle of the sky as it is said.
      this.digits.forEach((d, i) => {
        const from = counts[i], to = i < 2 ? counts[i + 1] : go + 0.12;
        d.visible = t >= from && t < to;
        if (!d.visible) return;
        d.position.fromArray(spot(640, 232, 3.2));
        d.scale.setScalar(Math.max(0.001, pop(t, from, 0.28)));
        d.rotation.z = 0.06 * Math.sin((t - from) * 9);
      });
      // Steam while it waits; a cloud round the pad and a column behind the rocket when it goes.
      if (t > counts[0] && since < 0) {
        for (let i = 0; i < 3; i += 1) {
          const k = ((t * 1.6 + i / 3) % 1);
          puff(this.puffs, PAD.x + (i - 1) * 0.2 + 0.1 * k * (i - 1), TOP + 0.16 + 0.06 * k, PAD.z + 0.12, (0.05 + 0.07 * k) * Math.sin(Math.PI * k));
        }
      }
      if (since > 0) {
        // A low cloud round the pad, warm at first where the fire is; and the column of puffs the rocket leaves behind it.
        const fade = 1 - ramp(since, 1.6, 3.3);
        for (let i = 0; i < 9; i += 1) {
          const round = (i / 9) * TAU + 0.3, out = 0.15 + (0.2 + 0.1 * rnd(i, 1)) * smooth(since / 1.0);
          const r = (0.12 + 0.08 * rnd(i, 2)) * smooth(since / 0.4) * fade;
          puff(this.puffs, PAD.x + Math.cos(round) * out, TOP + 0.1 + r * 0.75 + 0.22 * rnd(i, 3) * smooth(since / 2.5), PAD.z + 0.1 + Math.sin(round) * out * 0.4, r, since < 0.55 && i % 3 === 0 ? '#ffd29a' : '#ffffff');
        }
        for (let k = 0; k < 9; k += 1) {
          const high = 0.3 + k * 0.36, passed = 0.08 + Math.sqrt(high / 5.4);
          const age = since - passed;
          if (age <= 0) continue;
          const r = lerp(0.17, 0.09, k / 8) * smooth(age / 0.2) * (1 - ramp(age, 0.5, 1.3));
          puff(this.puffs, PAD.x + 0.07 * Math.sin(k * 2.4) + 0.12 * age * (rnd(k, 6) - 0.5), TOP + 0.1 + high + 0.1 * age, PAD.z, r);
        }
      }
    }

    /* ------------------------------------------------------ elephant -- */
    const jumbo = this.jumbo;
    jumbo.group.visible = false;
    if (act === 'no') {
      const no = cue('no'), walks = cue('walks');
      const off = no - 0.46, turns = walks + 0.1, sets = walks + 0.6;
      // In from the right; a try at flying; a walk away.
      const gone = Math.max(0, t - sets) * 0.12;
      const x = lerp(2.3, JUMBO.x, smooth(t / 0.9)) + gone;
      let heading = Math.PI + shortTurn(Math.PI, -HALF - 0.35) * ramp(t, 0.55, 1.0);
      heading += shortTurn(heading, -0.42) * ramp(t, turns, sets + 0.1);
      const flap = during(t, 0.9, no - 0.03, 0.12);
      const air = t > off && t < no ? Math.sin(Math.PI * (t - off) / (no - off)) : 0;
      const crouch = during(t, off - 0.3, off, 0.14);
      const landed = t - no;
      const squash = landed > 0 ? 0.22 * Math.exp(-landed * 6.5) * Math.cos(landed * 15) : -0.0;
      const shrug = during(t, no + 0.55, walks - 0.1, 0.3);
      const stride = Math.min(t, 0.9) * 10 + Math.max(0, t - sets) * 3.2;
      const steps = t < 0.9 ? 1 - ramp(t, 0.7, 0.9) : ramp(t, sets - 0.1, sets + 0.3);
      jumbo.group.visible = true;
      jumbo.group.position.set(x, TOP, JUMBO.z);
      jumbo.group.rotation.set(0, heading, 0);
      jumbo.group.scale.setScalar(SIZE.jumbo);
      jumbo.body.position.y = 0.17 * air / SIZE.jumbo - 0.06 * crouch + 0.022 * Math.abs(Math.sin(stride)) * steps;
      jumbo.body.scale.set(1 + squash * 0.5 + 0.04 * crouch, 1 - squash - 0.07 * crouch + 0.03 * shrug * Math.sin(T * 5), 1 + squash * 0.5 + 0.04 * crouch);
      jumbo.legs.forEach((leg, i) => { leg.rotation.z = (i === 0 || i === 3 ? 1 : -1) * 0.42 * Math.sin(stride) * steps + (i < 2 ? 1 : -1) * 0.35 * air; });
      // Ears like wings; then down, in a shrug.
      jumbo.ears.forEach(({ ear, s }) => { ear.rotation.y = s * (-0.2 + flap * 0.8 * Math.sin(T * TAU * 3.4) - 0.45 * shrug + 0.12 * Math.sin(T * 2.3) * steps); });
      jumbo.head.rotation.set(0.2 * shrug * Math.sin(T * 1.4 + 1), 0, 0.3 * flap - 0.08 * shrug + 0.05 * Math.sin(stride * 2) * steps);
      bendTrunk(jumbo, lerp(lerp(0.5, 1.45, flap), 0.62, shrug), lerp(lerp(-0.09, 0.2, flap), -0.02, shrug), lerp(0.3, 0.42, shrug), Math.sin(stride) * steps);
      const laughs = t > no + 0.9 && t < sets;
      jumbo.open.visible = !laughs; jumbo.happy.visible = laughs;
      // Dust under it where it comes down.
      if (landed > 0 && landed < 1.0) {
        for (let i = 0; i < 8; i += 1) {
          const round = (i / 8) * TAU + 0.4, out = 0.4 + 0.5 * smooth(landed / 0.6);
          puff(this.puffs, x + Math.cos(round) * out, TOP + 0.07 + 0.1 * landed, JUMBO.z + 0.25 + Math.sin(round) * out * 0.4, (0.09 + 0.05 * rnd(i, 7)) * Math.sin(Math.PI * clamp01(landed / 0.98)), '#efe2c6');
        }
      }
      jumbo.head.getWorldPosition(seen);
    }

    settle(this.puffs);
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});

/**
 * A name's Hindi, under its solid English letters and in their colour: big,
 * straight on the sky, with no card. The browser's own text shaper writes the
 * word, so every matra and conjunct is where it belongs, and a thin line round
 * it gives the letters the weight of a bold face. All names are written at one
 * size; the entity's place is the middle of the word's headline.
 */
let hindiFace = null;
AFRAME.registerComponent('udaan-hindi', {
  schema: {
    text: { type: 'string', default: '' },
    /** The size of the type in metres (a letter's body is about 0.63 of it). */
    size: { type: 'number', default: 0.27 },
    color: { type: 'color', default: '#22303c' },
  },

  init() {
    const { text, size, color } = this.data;
    const family = 'UdaanDevanagari', PX = 160, PAD = 0.2 * PX;
    hindiFace ??= new FontFace(family, 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load()
      .then((face) => { document.fonts.add(face); })
      .catch((error) => { console.error('[udaan-hindi] could not load its letters', error); });
    hindiFace.then(() => {
      if (this.gone) return;
      const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
      const font = `${PX}px "${family}", sans-serif`;
      ctx.font = font;
      canvas.width = Math.ceil(ctx.measureText(text).width + PAD * 2);
      canvas.height = Math.ceil(PX * 1.7);
      ctx.font = font;
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = ctx.strokeStyle = color;
      ctx.lineWidth = PX * 0.028; ctx.lineJoin = 'round';
      const base = PX * 1.15;
      ctx.strokeText(text, canvas.width / 2, base);
      ctx.fillText(text, canvas.width / 2, base);
      const map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      const m = size / PX, geometry = new THREE.PlaneGeometry(canvas.width * m, canvas.height * m);
      // The headline is about 0.63 of the size above the foot of the letters.
      geometry.translate(0, (base - PX * 0.63 - canvas.height / 2) * m, 0);
      const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
      mesh.renderOrder = 2;
      mesh.userData.castShadow = false;
      mesh.userData.receiveShadow = false;
      this.el.setObject3D('mesh', mesh);
    });
  },

  remove() {
    this.gone = true;
    const mesh = this.el.getObject3D('mesh');
    if (!mesh) return;
    mesh.geometry.dispose(); mesh.material.map.dispose(); mesh.material.dispose();
    this.el.removeObject3D('mesh');
  },
});
