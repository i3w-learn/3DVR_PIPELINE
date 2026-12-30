/**
 * Pets and their care, as a little play on one low round stand close to the
 * child (tools/build/petscare.js). One girl and her five pets, at home.
 *
 *   petnatak   the page (one warm colour all round), the stand and its rug, a
 *              pale house of light behind, the girl, a dog, a cat, a rabbit,
 *              a parrot on its perch and a goldfish in its bowl, all made by
 *              hand from round shapes in one soft-toy style, and for each
 *              step what they do
 *
 * The acts, in step order:
 *
 *   hello    she waves; the five pets come to her one by one
 *   dog      the dog trots to the front, licks her hand, barks twice
 *   cat      the cat pads to the front, sits, says meow, rubs against her leg
 *   rabbit   the rabbit hops three hops to her carrot and nibbles it
 *   parrot   the parrot flies a round over its perch and back, then talks
 *   fish     the goldfish swims round its bowl, bubbles rising
 *   food     she pours food into the dog's bowl and it eats; then a pinch of
 *            fish food for the fish
 *   water    she fills the cat's dish from a jug and the cat laps
 *   clean    the fish bowl is cloudy and green; she wipes it and pours in
 *            fresh water, it is clear again and the fish looks out
 *   walk     outside: she walks the dog on its lead, flower beds going by
 *   gentle   she sits by the cat and strokes it slowly; its eyes close
 *   vet      the dog is poorly; the vet listens to its chest, reads the
 *            thermometer, puts a plaster on its paw, and its tail wags again
 *   love     she sits with all five round her and hugs the dog
 *
 * The met pets wait in a row at the back of the stand while a new one is met.
 * The names (DOG कुत्ता …) are the lesson's own objects, not drawn here.
 *
 * Everything moves on the step's own clock (lesson-seconds.js): every headset
 * shows the same moment, and Pause holds it.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const DEG = Math.PI / 180;
const TURN = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.3) => clamp01(Math.min((t - from) / soft, (to - t) / soft));
/** Something that pops: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.35) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.25 * Math.sin(Math.PI * u)); };
/** A value that goes through `keys` ([second, value] pairs), eased from one to the next. */
function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i += 1) {
    if (t < keys[i][0]) {
      const [t0, v0] = keys[i - 1], [t1, v1] = keys[i];
      return v0 + (v1 - v0) * smooth((t - t0) / (t1 - t0));
    }
  }
  return keys[keys.length - 1][1];
}
const ball = (r, across = 16, down = 12) => new THREE.SphereGeometry(r, across, down);
/** A number between 0 and 1 that is always the same for the same `i`. */
const rnd = (i, salt = 0) => { const n = Math.sin(i * 127.1 + salt * 311.7 + 0.37) * 43758.5453; return n - Math.floor(n); };

const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
const V = new THREE.Vector3(), W = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Vector3(), H = new THREE.Vector3();

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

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
/** One mesh that shines by itself: the house of light, water, a heart. */
function bright(geometry, color, opacity = 1) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false, side: THREE.DoubleSide, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}
/** Eyes are wet: a little shine. One material for every eye. */
let wet = null;
const eyeStuff = () => (wet ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0 }));
function shiny(parts) {
  const mesh = new THREE.Mesh(mergeParts(parts), eyeStuff());
  mesh.userData.castShadow = false;
  return mesh;
}

/** A round limb from one point to another, thicker at one end if asked: a tube with a ball at each end. */
function limb(from, to, r0, r1, color, shade) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const way = b.clone().sub(a);
  const long = way.length();
  const turn = new THREE.Quaternion().setFromUnitVectors(UP, way.normalize());
  const matrix = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), turn, new THREE.Vector3(1, 1, 1));
  return [
    { geometry: new THREE.CylinderGeometry(r1, r0, long, 12, 1, true), matrix, color, shade },
    { geometry: ball(r0, 12, 8), matrix: place(...from), color, shade },
    { geometry: ball(r1, 12, 8), matrix: place(...to), color, shade },
  ];
}

let dotMap = null;
/** A soft round dot, bright in the middle and gone at the rim. */
function softDot() {
  if (dotMap) return dotMap;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.8, 'rgba(255,255,255,0.4)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  dotMap = new THREE.CanvasTexture(canvas);
  dotMap.colorSpace = THREE.SRGBColorSpace;
  return dotMap;
}
/** Many small round dots drawn as one: food, bubbles, drops. `each(i)` gives a dot's colour. */
function dots(count, size, each) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const colour = new Float32Array(count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < count; i += 1) { c.set(each(i)); colour.set([c.r, c.g, c.b], i * 3); }
  geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({
    size, map: softDot(), vertexColors: true, transparent: true, depthWrite: false, fog: false, toneMapped: false, sizeAttenuation: true, alphaTest: 0.02,
  }));
  points.frustumCulled = false;
  points.userData.castShadow = false;
  points.userData.count = count;
  points.visible = false;
  return points;
}
/** Put every dot of a set away, then `each(i, set)` places the ones that show. */
function scatter(points, much, each) {
  points.visible = much > 0.01;
  if (!points.visible) return;
  points.material.opacity = clamp01(much);
  const p = points.geometry.getAttribute('position');
  for (let i = 0; i < points.userData.count; i += 1) {
    const at = each(i);
    if (at) p.setXYZ(i, at[0], at[1], at[2]); else p.setXYZ(i, 0, -50, 0);
  }
  p.needsUpdate = true;
}

/** A thin straight line of one colour, from one place to another: a lead, a stream of water. */
function cord(color, r = 0.006) {
  const geometry = new THREE.CylinderGeometry(r, r, 1, 6);
  geometry.translate(0, 0.5, 0);
  const mesh = bright(geometry, color);
  mesh.visible = false;
  return mesh;
}
function stretch(mesh, from, to) {
  mesh.visible = true;
  mesh.position.copy(from);
  W.copy(to).sub(from);
  const long = W.length();
  mesh.quaternion.setFromUnitVectors(UP, W.normalize());
  mesh.scale.set(1, long, 1);
}

/* ------------------------------------------------------------ the page -- */

/** The page: a wall of colour all round the child, a little deeper overhead than at eye level. */
function pageDome(radius, top, low) {
  const geometry = new THREE.SphereGeometry(radius, 40, 28);
  const position = geometry.getAttribute('position');
  const colour = new Float32Array(position.count * 3);
  const a = new THREE.Color(low), b = new THREE.Color(top), c = new THREE.Color();
  for (let i = 0; i < position.count; i += 1) {
    const up = Math.asin(Math.max(-1, Math.min(1, position.getY(i) / radius))) * 57.3;
    c.copy(a).lerp(b, smooth((up + 6) / 40));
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

/** The house of light behind the stand: walls, a roof with soft corners, a chimney. */
function houseCard() {
  const s = new THREE.Shape();
  s.moveTo(-2.0, -0.5); s.lineTo(2.0, -0.5); s.lineTo(2.0, 0.9);
  s.lineTo(2.22, 0.9); s.quadraticCurveTo(2.38, 0.9, 2.25, 0.99);
  s.lineTo(0.14, 1.56); s.quadraticCurveTo(0, 1.63, -0.14, 1.56);
  s.lineTo(-2.25, 0.99); s.quadraticCurveTo(-2.38, 0.9, -2.22, 0.9);
  s.lineTo(-2.0, 0.9); s.closePath();
  const c = new THREE.Shape();
  c.moveTo(1.2, 1.0); c.lineTo(1.5, 1.0); c.lineTo(1.5, 1.45); c.quadraticCurveTo(1.5, 1.5, 1.45, 1.5); c.lineTo(1.25, 1.5); c.quadraticCurveTo(1.2, 1.5, 1.2, 1.45); c.closePath();
  return new THREE.ShapeGeometry([s, c], 10);
}

/** A heart, `r` across or so, facing the child. */
function heartShape(r) {
  const s = new THREE.Shape();
  s.moveTo(0, -r);
  s.bezierCurveTo(-r * 1.6, -r * 0.05, -r * 0.95, r * 1.15, 0, r * 0.42);
  s.bezierCurveTo(r * 0.95, r * 1.15, r * 1.6, -r * 0.05, 0, -r);
  return new THREE.ShapeGeometry(s, 14);
}
/** A four-pointed twinkle. */
function twinkleShape(r) {
  const s = new THREE.Shape();
  for (let i = 0; i < 8; i += 1) {
    const a = Math.PI / 2 + (i / 8) * TURN, d = i % 2 ? r * 0.3 : r;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d);
  }
  s.closePath();
  return new THREE.ShapeGeometry(s);
}

/** What the parrot says: a white bubble with a word in it. */
function speech(text) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 320;
  const x = c.getContext('2d');
  const r = 78;
  x.fillStyle = '#ffffff'; x.strokeStyle = '#2f4a9c'; x.lineWidth = 12; x.lineJoin = 'round';
  x.beginPath();
  x.moveTo(30 + r, 18);
  x.arcTo(494, 18, 494, 238, r); x.arcTo(494, 238, 30, 238, r);
  x.lineTo(190, 238); x.lineTo(84, 306); x.lineTo(118, 238);
  x.arcTo(18, 238, 18, 18, r); x.arcTo(18, 18, 494, 18, r);
  x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#2f4a9c';
  x.font = 'bold 118px "Arial Rounded MT Bold", "Trebuchet MS", "Helvetica Neue", Arial, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 256, 134);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.35), new THREE.MeshBasicMaterial({ map, transparent: true, fog: false, toneMapped: false, depthWrite: false }));
  mesh.userData.castShadow = false;
  mesh.renderOrder = 6;
  mesh.visible = false;
  return mesh;
}

/* ---------------------------------------------------------- the people -- */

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
/** Where open eyes look: -1 is the person's own right, 1 their left; `up` likewise. */
function gaze(who, side = 0, up = 0) {
  const e = who.face.open;
  e.userData.middles.position.set(side * e.userData.reach, up * e.userData.reach * 0.8, 0);
}

/**
 * A person, made like a soft toy: a big round head with a kind face, a small
 * body, two arms that turn at the shoulder and two legs that turn at the hip.
 * `vet` makes a grown-up in a white coat with a stethoscope; otherwise it is
 * the girl in her frock, about 1 m tall before `size`. The group's place is
 * the ground under the feet; the person faces the child.
 */
function person({ vet = false, skin, hair, size, seed }) {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const cloth = dye(vet ? '#ffffff' : '#ee3d7f'), trim = dye(vet ? '#35b3a6' : '#ffd23c');
  const HIP = vet ? 0.44 : 0.27;

  // Legs and shoes: each turns at the hip.
  const legs = [-1, 1].map((s) => {
    const leg = new THREE.Group();
    leg.position.set(s * (vet ? 0.074 : 0.062), HIP, 0);
    leg.add(solid(vet ? [
      { geometry: new THREE.CapsuleGeometry(0.052, 0.3, 4, 10), matrix: place(0, -0.2, 0), color: '#4a7fb5', shade: [0.86, 1.02] },
      { geometry: new THREE.SphereGeometry(0.07, 14, 10), matrix: place(0, -0.4, 0.03, { sy: 0.6, sz: 1.45 }), color: '#fbfbf6' },
    ] : [
      { geometry: new THREE.CapsuleGeometry(0.043, 0.13, 4, 10), matrix: place(0, -0.125, 0), color: skin, shade: [0.86, 1.02] },
      { geometry: new THREE.SphereGeometry(0.062, 14, 10), matrix: place(0, -0.23, 0.028, { sy: 0.62, sz: 1.45 }), color: '#7a4bd0' },
    ]));
    body.add(leg);
    return leg;
  });

  // Clothes: a white coat, or a frock.
  const top = vet ? [
    { geometry: new THREE.CylinderGeometry(0.118, 0.186, 0.5, 26), matrix: place(0, 0.63, 0) },
    { geometry: new THREE.SphereGeometry(0.122, 18, 10), matrix: place(0, 0.872, 0, { sy: 0.45 }) },
  ] : [
    { geometry: new THREE.CylinderGeometry(0.092, 0.228, 0.31, 28), matrix: place(0, 0.365, 0) },
    { geometry: new THREE.CylinderGeometry(0.102, 0.092, 0.09, 22), matrix: place(0, 0.553, 0) },
    { geometry: new THREE.SphereGeometry(0.104, 18, 10), matrix: place(0, 0.588, 0, { sy: 0.42 }) },
  ];
  body.add(dyed(top, cloth));
  const edge = vet ? [
    // The shirt at the neck, the line where the coat closes, a pocket.
    { geometry: new THREE.SphereGeometry(0.075, 14, 8), matrix: place(0, 0.848, 0.07, { sy: 0.75, sz: 0.6 }) },
    { geometry: new THREE.BoxGeometry(0.012, 0.42, 0.012), matrix: place(0, 0.6, 0.158, { rx: -0.134 }) },
    { geometry: new THREE.BoxGeometry(0.075, 0.062, 0.01), matrix: place(-0.085, 0.57, 0.155, { rx: -0.134, ry: -0.5 }) },
  ] : [
    { geometry: new THREE.CylinderGeometry(0.222, 0.232, 0.045, 28, 1, true), matrix: place(0, 0.232, 0) },
    { geometry: new THREE.CylinderGeometry(0.097, 0.097, 0.03, 22, 1, true), matrix: place(0, 0.515, 0) },
  ];
  body.add(dyed(edge.map((p) => ({ shade: [0.95, 1.04], ...p })), trim));
  if (vet) {
    // A green plus on the coat: the mark of someone who makes animals well.
    const at = { rx: -0.134, ry: 0.62 };
    body.add(solid([
      { geometry: new THREE.BoxGeometry(0.078, 0.026, 0.008), matrix: place(0.088, 0.705, 0.119, at), color: '#129648' },
      { geometry: new THREE.BoxGeometry(0.026, 0.078, 0.008), matrix: place(0.088, 0.705, 0.119, at), color: '#129648' },
    ], false));
  }

  // The head: it turns and tips on the neck. A grown-up's is a little smaller for the body.
  const head = new THREE.Group();
  head.position.set(0, vet ? 0.9 : 0.6, 0);
  body.add(head);
  const R = 0.2, hy = 0.185;
  const skull = new THREE.Group();
  skull.position.y = hy * (vet ? 0.86 : 1);
  skull.scale.setScalar(vet ? 0.86 : 1);
  head.add(skull);
  skull.add(solid([
    { geometry: new THREE.SphereGeometry(R, 36, 26), matrix: place(0, 0, 0, { sy: 0.96, sz: 0.95 }), color: skin, shade: [0.86, 1.06] },
    ...[-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(0.042, 12, 8), matrix: place(s * 0.196, -0.015, 0, { sx: 0.6 }), color: skin })),
    { geometry: new THREE.CylinderGeometry(0.05, 0.055, 0.07, 12), matrix: place(0, -hy + 0.01, 0), color: skin, shade: [0.8, 0.9] },
  ]));
  const locks = [
    // The hair: a cap over the top and the back of the head, tipped back so the forehead shows.
    { geometry: new THREE.SphereGeometry(R * 1.035, 30, 14, 0, TURN, 0, Math.PI * 0.53), matrix: place(0, 0, -0.004, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: hair, shade: [0.9, 1.55] },
  ];
  if (vet) {
    // Hair brushed to the side and a bun at the back.
    locks.push({ geometry: new THREE.SphereGeometry(0.1, 16, 10), matrix: place(0.03, 0.128, 0.1, { sx: 1.55, sy: 0.55, sz: 0.55, rz: -0.2 }), color: hair, shade: [0.95, 1.5] });
    locks.push({ geometry: new THREE.SphereGeometry(0.082, 16, 12), matrix: place(0, 0.17, -0.13), color: hair, shade: [0.9, 1.5] });
  } else {
    // A parting, two bunches high at the sides, a yellow bobble on each.
    for (const s of [-1, 1]) {
      locks.push({ geometry: new THREE.SphereGeometry(0.075, 14, 10), matrix: place(s * 0.085, 0.115, 0.118, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }), color: hair, shade: [0.95, 1.5] });
      locks.push({ geometry: new THREE.SphereGeometry(0.082, 16, 12), matrix: place(s * 0.232, 0.085, -0.03, { sy: 1.25, rz: s * 0.42 }), color: hair, shade: [0.85, 1.5] });
      locks.push({ geometry: new THREE.SphereGeometry(0.038, 10, 8), matrix: place(s * 0.178, 0.132, -0.02, { sx: 0.7 }), color: '#ffc531' });
    }
  }
  skull.add(solid(locks));
  const f = face(R);
  Object.values(f).forEach((m) => skull.add(m));

  // Arms: a sleeve, a forearm and a hand, turning at the shoulder.
  const hands = [];
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * (vet ? 0.15 : 0.118), vet ? 0.845 : 0.558, 0);
    if (vet) {
      shoulder.add(dyed([{ geometry: new THREE.CapsuleGeometry(0.05, 0.2, 4, 10), matrix: place(0, -0.125, 0) }], cloth));
      shoulder.add(solid([
        { geometry: new THREE.CapsuleGeometry(0.036, 0.06, 4, 10), matrix: place(0, -0.3, 0), color: skin, shade: [0.9, 1.02] },
        { geometry: new THREE.SphereGeometry(0.05, 12, 10), matrix: place(0, -0.37, 0), color: skin },
      ]));
    } else {
      shoulder.add(dyed([{ geometry: new THREE.CapsuleGeometry(0.044, 0.07, 4, 10), matrix: place(0, -0.05, 0) }], cloth));
      shoulder.add(solid([
        { geometry: new THREE.CapsuleGeometry(0.034, 0.15, 4, 10), matrix: place(0, -0.175, 0), color: skin, shade: [0.9, 1.02] },
        { geometry: new THREE.SphereGeometry(0.047, 12, 10), matrix: place(0, -0.285, 0), color: skin },
      ]));
    }
    const hand = new THREE.Object3D();
    hand.position.set(0, vet ? -0.385 : -0.3, 0);
    shoulder.add(hand);
    hands.push(hand);
    body.add(shoulder);
    return shoulder;
  });

  const who = { group: g, body, head, face: f, arms, hands, legs, cloth, trim, size, seed, HIP, vet };
  if (vet) {
    // The stethoscope round the neck; its round end hangs on the chest until it is held.
    const grey = '#3d4654';
    body.add(solid([
      { geometry: new THREE.TorusGeometry(0.094, 0.012, 8, 26), matrix: place(0, 0.868, 0.012, { rx: Math.PI / 2 - 0.42 }), color: grey },
      ...limb([-0.066, 0.835, 0.09], [-0.02, 0.73, 0.142], 0.011, 0.011, grey),
      ...limb([0.066, 0.835, 0.09], [0.02, 0.73, 0.142], 0.011, 0.011, grey),
    ], false));
    who.piece = solid([
      ...limb([0, 0.73, 0.142], [0, 0.67, 0.152], 0.011, 0.011, grey),
      { geometry: new THREE.CylinderGeometry(0.034, 0.034, 0.016, 18), matrix: place(0, 0.655, 0.158, { rx: Math.PI / 2 - 0.13 }), color: '#d5dbe3' },
    ], false);
    body.add(who.piece);
  }
  look(who, 'open', 'smile');
  return who;
}

/** A person at rest: standing, facing the child, arms down. Each act then moves what it needs. */
function rest(who) {
  who.group.rotation.set(0, 0, 0);
  who.group.scale.setScalar(who.size);
  who.body.position.set(0, 0, 0);
  who.body.rotation.set(0, 0, 0);
  who.head.rotation.set(0, 0, 0);
  who.arms.forEach((a, i) => { a.rotation.set(0, 0, (i ? 1 : -1) * 0.22); });
  who.legs.forEach((l) => { l.rotation.set(0, 0, 0); });
  if (who.piece) who.piece.visible = true;
  gaze(who, 0, 0);
}
const AIM = new THREE.Quaternion();
/** An arm lifted out to the side by `out` (0 down, 1.57 level, 3 up), the hand brought `forward` towards the child. `k` is how far it has got there. */
function armPose(who, i, out, forward = 0, k = 1) {
  if (k <= 0.001) return;
  V.set((i ? 1 : -1) * Math.sin(out), -Math.cos(out), forward).normalize();
  who.arms[i].quaternion.slerp(AIM.setFromUnitVectors(DOWN, V), clamp01(k));
}
/** Point an arm at a place on the stand (the hand goes there if it is within reach). `k` is how far it has got there. */
function armTo(who, i, x, y, z, k = 1) {
  if (k <= 0.001) return;
  const arm = who.arms[i];
  V.set(x, y, z).sub(who.group.position).applyAxisAngle(UP, -who.group.rotation.y).divideScalar(who.size);
  V.sub(who.body.position).sub(arm.position).normalize();
  arm.quaternion.slerp(AIM.setFromUnitVectors(DOWN, V), clamp01(k));
}
/** Sitting on the floor, legs out in front: `k` 0 standing, 1 sitting. */
function sitDown(who, k) {
  who.body.position.y = -k * (who.HIP - 0.07);
  who.legs.forEach((l, i) => { l.rotation.x = -1.5 * k; l.rotation.z = (i ? 1 : -1) * 0.16 * k; });
}
/** Legs and arms going as she walks: `phase` goes round once in two steps. */
function stride(who, phase, much) {
  who.legs.forEach((l, i) => { l.rotation.x = (i ? 1 : -1) * 0.6 * much * Math.sin(phase); });
  who.arms.forEach((a, i) => { a.rotation.set((i ? 1 : -1) * 0.5 * much * Math.sin(phase), 0, (i ? 1 : -1) * 0.2); });
  who.body.position.y += 0.012 * much * Math.abs(Math.cos(phase));
}

/** A thermometer: a white stick with a red line and a blue end. */
function thermometer() {
  return solid([
    ...limb([-0.2, 0, 0], [0.2, 0, 0], 0.024, 0.024, '#f7fbff'),
    ...limb([-0.14, 0, 0.012], [0.13, 0, 0.012], 0.011, 0.011, '#ff4f4f'),
    { geometry: ball(0.042, 10, 8), matrix: place(0.23, 0, 0), color: '#4aa8ff' },
  ], false);
}

/* ------------------------------------------------------------- the dog -- */

/** How tall the dog stands, in his own units, to the top of his head. */
const DOG_TALL = 1.2;
const HIP = 0.46, FRONT_Z = 0.25, HIND_Z = -0.27;
const NECK = [0, 0.86, 0.4], RUMP = [0, 0.67, -0.43], EYE = [0.117, 0.16, 0.218], BROW = 0.238;

/**
 * The dog: a long barrel of a body, a round head with a pale muzzle, long soft
 * ears, a red collar, a joint wherever he bends. He faces the child (+z).
 */
function dogRig() {
  const coat = '#e8993c', cream = '#ffddb0', ear = '#8a5230', collar = '#e2463c';
  const lit = [0.8, 1.06];
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const joint = (parent, x, y, z) => { const group = new THREE.Group(); group.position.set(x, y, z); parent.add(group); return group; };

  body.add(solid([
    { geometry: ball(0.2, 22, 16), matrix: place(0, 0.56, -0.02, { sx: 0.96, sz: 1.86 }), color: coat, shade: lit },
    { geometry: ball(0.218, 22, 16), matrix: place(0, 0.578, 0.21), color: coat, shade: lit },
    { geometry: ball(0.205, 20, 14), matrix: place(0, 0.568, -0.26), color: coat, shade: lit },
    { geometry: ball(0.165, 18, 12), matrix: place(0, 0.535, 0.335, { sx: 0.86, sy: 1.12, sz: 0.62 }), color: cream, shade: [0.9, 1.04] },
    { geometry: ball(0.16, 18, 12), matrix: place(0, 0.435, 0.02, { sx: 0.78, sy: 0.5, sz: 1.9 }), color: cream, shade: [0.86, 1.0] },
    ...limb([0, 0.66, 0.29], [0, 0.875, 0.405], 0.135, 0.122, coat, lit),
    { geometry: new THREE.TorusGeometry(0.127, 0.03, 10, 28), matrix: place(0, 0.79, 0.36, { rx: -1.05 }), color: collar },
    { geometry: ball(0.036, 12, 8), matrix: place(0, 0.72, 0.475, { sz: 0.6 }), color: '#ffd23f' },
  ]));
  // Where a lead is clipped to his collar.
  const ring = joint(body, 0, 0.84, 0.3);

  // Legs: front left, front right, back left, back right. Each hangs from its top.
  const legShape = (thigh) => solid([
    { geometry: ball(thigh, 16, 12), matrix: place(0, -0.02, 0, { sx: 0.82, sy: 1.15 }), color: coat, shade: lit },
    { geometry: new THREE.CylinderGeometry(0.08, 0.068, 0.36, 14, 1, true), matrix: place(0, -0.2, 0), color: coat, shade: [0.84, 1.02] },
    { geometry: ball(0.088, 16, 10), matrix: place(0, -0.405, 0.035, { sy: 0.62, sz: 1.32 }), color: cream, shade: [0.88, 1.03] },
  ]);
  const legs = [[0.115, FRONT_Z, 0.098], [-0.115, FRONT_Z, 0.098], [0.122, HIND_Z, 0.128], [-0.122, HIND_Z, 0.128]].map(([x, z, thigh]) => {
    const leg = joint(body, x, HIP, z);
    leg.add(legShape(thigh));
    return leg;
  });
  // A plaster on his front paw, for the day he is poorly.
  const plaster = solid([
    { geometry: new THREE.CylinderGeometry(0.088, 0.084, 0.085, 16, 1, true), matrix: place(0, -0.25, 0), color: '#f6cfa4' },
    { geometry: new THREE.CylinderGeometry(0.09, 0.087, 0.05, 16, 1, true, -0.6, 1.2), matrix: place(0, -0.25, 0), color: '#fff6e8' },
  ], false);
  plaster.visible = false;
  legs[1].add(plaster);

  const tail = joint(body, ...RUMP);
  tail.rotation.order = 'YXZ';
  tail.add(solid(limb([0, 0, 0], [0, 0, -0.2], 0.052, 0.042, coat, lit)));
  const tail2 = joint(tail, 0, 0, -0.2);
  tail2.rotation.order = 'YXZ';
  tail2.add(solid([
    ...limb([0, 0, 0], [0, 0, -0.17], 0.042, 0.03, coat, lit),
    { geometry: ball(0.047, 12, 10), matrix: place(0, 0, -0.2, { sz: 1.3 }), color: cream, shade: [0.9, 1.04] },
  ]));

  const head = joint(body, ...NECK);
  head.rotation.order = 'YXZ';
  head.add(solid([
    { geometry: ball(0.215, 26, 18), matrix: place(0, 0.11, 0.05, { sy: 0.96 }), color: coat, shade: [0.86, 1.07] },
    { geometry: ball(0.13, 22, 16), matrix: place(0, 0.066, 0.25, { sx: 0.98, sy: 0.6, sz: 1.36 }), color: cream, shade: [0.9, 1.05] },
    { geometry: ball(0.052, 14, 10), matrix: place(0, 0.092, 0.42, { sx: 1.12, sy: 0.84, sz: 0.9 }), color: '#2b1d17' },
    { geometry: ball(0.013, 8, 6), matrix: place(0.016, 0.116, 0.452), color: '#ffffff' },
    { geometry: ball(0.088, 14, 10), matrix: place(0, 0.004, 0.2, { sx: 0.9, sy: 0.5, sz: 1.4 }), color: '#8a2a36' },
    // The patch over his right eye.
    { geometry: ball(0.098, 16, 12), matrix: place(-0.118, 0.175, 0.19, { sx: 0.42, sy: 1.08 }), color: ear, shade: [0.92, 1.05] },
  ]));
  const eyes = [1, -1].map((side) => {
    const eye = shiny([
      { geometry: ball(0.056, 18, 14), matrix: place(0, 0, 0), color: '#ffffff', shade: [0.93, 1.0] },
      { geometry: ball(0.036, 14, 10), matrix: place(side * 0.016, 0.004, 0.03), color: '#1b1612' },
      { geometry: ball(0.013, 8, 6), matrix: place(side * 0.03, 0.022, 0.056), color: '#ffffff' },
    ]);
    eye.position.set(side * EYE[0], EYE[1], EYE[2]);
    head.add(eye);
    return eye;
  });
  // Happy eyes: two little hills, shown instead of his eyes when he is hugged.
  const glad = solid([1, -1].map((side) => ({ geometry: new THREE.TorusGeometry(0.045, 0.013, 6, 12, Math.PI), matrix: place(side * EYE[0], EYE[1] - 0.012, EYE[2] + 0.045, { ry: side * 0.35 }), color: '#2b1d17' })), false);
  glad.visible = false;
  head.add(glad);
  const brows = [1, -1].map((side) => {
    const brow = solid(limb([-0.04, 0, 0], [0.04, 0, 0], 0.014, 0.014, '#6b3d22'), false);
    brow.position.set(side * 0.118, BROW, 0.172);
    brow.rotation.y = side * 0.5;
    head.add(brow);
    return brow;
  });
  const ears = [1, -1].map((side) => {
    const e = joint(head, side * 0.168, 0.265, 0.0);
    e.add(solid([{ geometry: ball(0.1, 16, 12), matrix: place(side * 0.03, -0.15, 0, { sx: 0.4, sy: 1.6, sz: 0.98 }), color: ear, shade: [0.8, 1.05] }]));
    return e;
  });
  const jaw = joint(head, 0, 0.0, 0.08);
  jaw.add(solid([
    { geometry: ball(0.1, 18, 12), matrix: place(0, -0.04, 0.16, { sx: 0.9, sy: 0.42, sz: 1.45 }), color: '#f4d3aa', shade: [0.88, 1.02] },
    { geometry: ball(0.062, 14, 10), matrix: place(0, -0.006, 0.19, { sx: 0.95, sy: 0.3, sz: 1.5 }), color: '#f58a9b' },
  ]));
  // A thermometer across his mouth, for the day he is poorly.
  const thermo = thermometer();
  thermo.position.set(0.1, 0.0, 0.36);
  thermo.rotation.set(0, 0.75, 0.12);
  thermo.visible = false;
  head.add(thermo);

  return { root, body, legs, tail, tail2, head, eyes, glad, brows, ears, jaw, ring, plaster, thermo, state: { swing: [0, 0, 0, 0], lift: [0, 0, 0, 0] } };
}

/** How the dog is standing at this moment: every joint's angle. */
function poseDog(rig, s) {
  const th = s.sit * 0.5;
  if (th > 0.001) {
    // Sitting: his rump goes down and his chest comes up; his front paws stay where they are.
    const c = Math.cos(th), sn = Math.sin(th);
    rig.body.rotation.x = -th;
    rig.body.position.set(0, HIP - (HIP * c + FRONT_Z * sn) + s.bob, FRONT_Z - (-HIP * sn + FRONT_Z * c));
    rig.legs.forEach((leg, i) => {
      leg.rotation.x = i < 2 ? th : th - 1.25 * s.sit;
      leg.scale.y = 1;
    });
  } else {
    // A bow: his chest goes down between his front legs, which shorten; his hips stay where they are.
    const bow = s.bow * 0.27;
    const drop = (FRONT_Z - HIND_Z) * Math.sin(bow);
    rig.body.rotation.x = bow;
    rig.body.position.set(0, HIP - (HIP * Math.cos(bow) - HIND_Z * Math.sin(bow)) + s.bob, HIND_Z - (HIP * Math.sin(bow) + HIND_Z * Math.cos(bow)));
    rig.legs.forEach((leg, i) => {
      const front = i < 2;
      leg.rotation.x = s.swing[i] - bow;
      leg.scale.y = (front ? 1 - drop / HIP : 1) * (1 - s.lift[i]) * (1 + s.bob / HIP);
    });
  }
  rig.head.rotation.set(s.nod * DEG + th * 0.8, s.look * DEG, s.tilt * DEG);
  rig.jaw.rotation.x = s.jaw * DEG;
  rig.glad.visible = s.glad;
  rig.eyes.forEach((eye) => { eye.visible = !s.glad; eye.scale.set(s.eyes, s.eyes * (s.shut ? 0.12 : s.lids), s.eyes); eye.rotation.x = s.gaze * DEG; });
  rig.brows.forEach((brow, i) => {
    const side = i ? -1 : 1;
    brow.rotation.z = -side * s.brow * 0.5;
    brow.position.y = BROW + Math.abs(s.brow) * 0.012 + (s.eyes - 1) * 0.05;
  });
  rig.ears.forEach((ear, i) => {
    const side = i ? -1 : 1;
    const up = Math.max(0, s.ears), down = Math.max(0, -s.ears);
    ear.rotation.z = side * (0.17 + 0.8 * up - 0.13 * down + s.flap);
    ear.rotation.x = -0.32 * down + 0.12 * up;
  });
  rig.tail.rotation.set(s.tail * DEG + th, s.wag * 0.55 * Math.sin(s.beat), 0);
  rig.tail2.rotation.set(s.tail * DEG * 0.4, s.wag * 0.45 * Math.sin(s.beat - 0.9), 0);
}

/* ------------------------------------------------------------- the cat -- */

const CAT = { hip: 0.26, fz: 0.13, hz: -0.25, py: 0.2, pz: -0.3 };

/**
 * The cat: round and soft, with a big head, big green eyes, pointed ears with
 * pink insides, a white bib and paws, and a tail that stands up. About 1 tall
 * to the tips of its ears, standing, in its own units. It faces the child.
 */
function catRig() {
  const coat = '#a3a9bf', stripe = '#727a96', white = '#ffffff', pink = '#f58fa5';
  const lit = [0.82, 1.06];
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const joint = (parent, x, y, z) => { const group = new THREE.Group(); group.position.set(x, y, z); parent.add(group); return group; };

  const torso = [
    { geometry: ball(0.2, 22, 16), matrix: place(0, 0.38, -0.06, { sx: 0.95, sy: 0.92, sz: 1.5 }), color: coat, shade: lit },
    { geometry: ball(0.15, 18, 12), matrix: place(0, 0.35, 0.17, { sx: 0.82, sy: 0.95, sz: 0.7 }), color: white, shade: [0.9, 1.03] },
  ];
  // Three stripes over its back.
  for (const z of [-0.22, -0.1, 0.02]) {
    const k = Math.sqrt(Math.max(0.05, 1 - ((z + 0.06) / 0.3) ** 2));
    torso.push({ geometry: new THREE.TorusGeometry(0.186 * k, 0.017, 6, 16, Math.PI * 0.8), matrix: place(0, 0.38, z, { rz: Math.PI * 0.1 }), color: stripe });
  }
  const stand = new THREE.Group();
  body.add(stand);
  stand.add(solid(torso));
  const legs = [[0.1, CAT.fz], [-0.1, CAT.fz], [0.11, CAT.hz], [-0.11, CAT.hz]].map(([x, z]) => {
    const leg = joint(stand, x, CAT.hip, z);
    leg.add(solid([
      { geometry: new THREE.CapsuleGeometry(0.062, 0.12, 4, 10), matrix: place(0, -0.11, 0), color: coat, shade: lit },
      { geometry: ball(0.07, 14, 10), matrix: place(0, -0.215, 0.02, { sy: 0.65, sz: 1.25 }), color: white },
    ]));
    return leg;
  });
  // Sitting, it is another shape altogether: round as a pear, its front paws together, its back paws peeping out.
  const seat = new THREE.Group();
  body.add(seat);
  seat.add(solid([
    { geometry: ball(0.2, 22, 16), matrix: place(0, 0.27, -0.03, { sy: 1.3, sz: 0.98 }), color: coat, shade: lit },
    ...[-1, 1].map((s) => ({ geometry: ball(0.13, 16, 12), matrix: place(s * 0.13, 0.13, -0.02, { sx: 0.82, sz: 1.15 }), color: coat, shade: lit })),
    { geometry: ball(0.14, 18, 12), matrix: place(0, 0.31, 0.1, { sx: 0.84, sy: 1.12, sz: 0.62 }), color: white, shade: [0.9, 1.03] },
    ...[-1, 1].map((s) => ({ geometry: new THREE.CapsuleGeometry(0.055, 0.15, 4, 10), matrix: place(s * 0.075, 0.15, 0.15), color: coat, shade: lit })),
    ...[-1, 1].map((s) => ({ geometry: ball(0.065, 14, 10), matrix: place(s * 0.078, 0.038, 0.185, { sy: 0.6, sz: 1.25 }), color: white })),
    ...[-1, 1].map((s) => ({ geometry: ball(0.06, 14, 10), matrix: place(s * 0.175, 0.032, 0.1, { sy: 0.55, sz: 1.5 }), color: white })),
  ]));
  seat.visible = false;

  // The tail stands up: two pieces, a ring on each, a white tip.
  const tail = joint(body, 0, 0.44, -0.33);
  tail.add(solid([
    ...limb([0, 0, 0], [0, 0.2, 0], 0.05, 0.056, coat, lit),
    { geometry: new THREE.TorusGeometry(0.054, 0.012, 6, 14), matrix: place(0, 0.12, 0, { rx: Math.PI / 2 }), color: stripe },
  ]));
  const tail2 = joint(tail, 0, 0.2, 0);
  tail2.add(solid([
    ...limb([0, 0, 0], [0, 0.17, 0], 0.056, 0.052, coat, lit),
    { geometry: new THREE.TorusGeometry(0.056, 0.012, 6, 14), matrix: place(0, 0.07, 0, { rx: Math.PI / 2 }), color: stripe },
    { geometry: ball(0.062, 12, 10), matrix: place(0, 0.2, 0, { sy: 1.2 }), color: white },
  ]));

  const head = joint(body, 0, 0.52, 0.2);
  head.rotation.order = 'YXZ';
  const skull = [
    { geometry: ball(0.235, 28, 20), matrix: place(0, 0.14, 0.03, { sx: 1.1, sy: 0.92 }), color: coat, shade: [0.86, 1.07] },
    // Soft cheeks.
    ...[-1, 1].map((s) => ({ geometry: new THREE.ConeGeometry(0.075, 0.13, 10), matrix: place(s * 0.245, 0.075, 0.05, { rz: -s * (Math.PI / 2 + 0.3), sz: 0.55 }), color: coat, shade: lit })),
    // The muzzle: two white pads, a pink nose, and the inside of its mouth under them.
    ...[-1, 1].map((s) => ({ geometry: ball(0.068, 14, 10), matrix: place(s * 0.047, 0.068, 0.238, { sy: 0.8, sz: 0.7 }), color: white })),
    { geometry: ball(0.026, 10, 8), matrix: place(0, 0.103, 0.283, { sx: 1.3, sy: 0.75 }), color: pink },
    { geometry: ball(0.04, 10, 8), matrix: place(0, 0.03, 0.215, { sy: 0.7 }), color: '#8a2a36' },
  ];
  // Three stripes on its forehead.
  for (const x of [-0.07, 0, 0.07]) skull.push({ geometry: ball(0.03, 8, 6), matrix: place(x, 0.33 - Math.abs(x) * 0.25, 0.145 - Math.abs(x) * 0.1, { sx: 0.5, sy: 0.35, sz: 1.5, rx: 0.52 }), color: stripe });
  // Whiskers.
  for (const s of [-1, 1]) for (const up of [-1, 1]) skull.push(...limb([s * 0.1, 0.07 + up * 0.012, 0.25], [s * 0.3, 0.075 + up * 0.045, 0.2], 0.0045, 0.003, '#59607a'));
  head.add(solid(skull));
  const ears = [1, -1].map((side) => {
    const e = joint(head, side * 0.15, 0.27, 0.0);
    e.add(solid([
      { geometry: new THREE.ConeGeometry(0.1, 0.2, 14), matrix: place(0, 0.085, 0, { sz: 0.6 }), color: coat, shade: [0.9, 1.08] },
      { geometry: new THREE.ConeGeometry(0.06, 0.13, 12), matrix: place(0, 0.07, 0.034, { sz: 0.4 }), color: pink },
    ]));
    return e;
  });
  const eyes = [1, -1].map((side) => {
    const eye = shiny([
      { geometry: ball(0.064, 18, 14), matrix: place(0, 0, 0, { sz: 0.55 }), color: white, shade: [0.93, 1.0] },
      { geometry: ball(0.05, 16, 12), matrix: place(0, -0.002, 0.014, { sz: 0.5 }), color: '#6fbf4a' },
      { geometry: ball(0.033, 14, 10), matrix: place(0, -0.002, 0.026, { sz: 0.5 }), color: '#1d1712' },
      { geometry: ball(0.014, 8, 6), matrix: place(0.016, 0.02, 0.042), color: white },
    ]);
    eye.position.set(side * 0.108, 0.168, 0.232);
    eye.rotation.y = side * 0.22;
    head.add(eye);
    return eye;
  });
  // Eyes shut and smiling: two little hills.
  const glad = solid([1, -1].map((side) => ({ geometry: new THREE.TorusGeometry(0.048, 0.013, 6, 12, Math.PI), matrix: place(side * 0.108, 0.15, 0.258, { ry: side * 0.22 }), color: '#3b3f55' })), false);
  glad.visible = false;
  head.add(glad);
  const jaw = joint(head, 0, 0.05, 0.16);
  jaw.add(solid([{ geometry: ball(0.05, 12, 8), matrix: place(0, -0.012, 0.062, { sy: 0.55, sz: 0.9 }), color: white, shade: [0.9, 1.02] }]));
  const tongue = solid([{ geometry: ball(0.03, 10, 8), matrix: place(0, 0, 0.03, { sy: 0.3, sz: 1.3 }), color: '#f27a8f' }], false);
  tongue.position.set(0, 0.012, 0.05);
  jaw.add(tongue);

  return { root, body, stand, seat, legs, tail, tail2, head, ears, eyes, glad, jaw, tongue, state: { swing: [0, 0, 0, 0] } };
}

/** How the cat is at this moment. `sit` 0 standing, 1 sitting up; `crouch` 1 lying low on folded legs. */
function poseCat(rig, s) {
  const up = s.sit > 0.5;
  rig.stand.visible = !up;
  rig.seat.visible = up;
  // A little dip as it sits down or gets up.
  const dip = 1 - 0.1 * Math.sin(Math.PI * clamp01(1 - Math.abs(s.sit - 0.5) * 2));
  rig.body.rotation.set(0, 0, s.lean);
  rig.body.scale.set(1, dip, 1);
  if (up) {
    rig.body.position.set(0, s.bob, 0);
    rig.head.position.set(0, 0.5, 0.06);
    rig.tail.position.set(0.13, 0.05, -0.14);
    rig.tail.rotation.set(0.15, 0, -1.25 + 0.12 * s.sway);
    rig.tail2.rotation.set(0, 0, 0.95 + 0.7 * s.sway);
  } else {
    // Lying low: the body comes down on legs folded short under it.
    const low = 0.1 * s.crouch;
    rig.body.position.set(0, s.bob - low, 0);
    rig.legs.forEach((leg, i) => { leg.rotation.x = s.swing[i]; leg.scale.y = 1 - low / CAT.hip; });
    rig.head.position.set(0, 0.52, 0.2);
    rig.tail.position.set(0, 0.44, -0.33);
    rig.tail.rotation.set(s.tail, 0, s.sway);
    rig.tail2.rotation.set(s.curl, 0, s.sway * 0.9);
  }
  rig.head.rotation.set(s.nod, s.look, s.tilt);
  rig.jaw.rotation.x = s.jaw;
  rig.tongue.scale.set(1, 1, Math.max(0.01, s.tongue));
  rig.tongue.visible = s.tongue > 0.05;
  rig.glad.visible = s.glad;
  rig.eyes.forEach((eye) => { eye.visible = !s.glad; eye.scale.y = s.shut ? 0.12 : 1; });
  rig.ears.forEach((e, i) => { const side = i ? -1 : 1; e.rotation.set(0, 0, -side * (0.3 + 0.25 * s.ears)); });
}

/* ---------------------------------------------------------- the rabbit -- */

/**
 * The rabbit, sitting up as rabbits do: a round body, big back feet, a white
 * tail like a ball of cotton, long ears with pink insides and two front teeth.
 * A little over 1 tall to the tips of its ears, in its own units.
 */
function rabbitRig() {
  const coat = '#d9cfe8', white = '#ffffff', pink = '#f7a8bb';
  const lit = [0.84, 1.05];
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const joint = (parent, x, y, z) => { const group = new THREE.Group(); group.position.set(x, y, z); parent.add(group); return group; };

  body.add(solid([
    { geometry: ball(0.2, 22, 16), matrix: place(0, 0.25, -0.02, { sx: 0.95, sy: 1.12, sz: 1.05 }), color: coat, shade: lit },
    { geometry: ball(0.15, 18, 12), matrix: place(0, 0.24, 0.1, { sx: 0.8, sy: 1.0, sz: 0.62 }), color: white, shade: [0.9, 1.03] },
    ...[-1, 1].map((s) => ({ geometry: ball(0.125, 16, 12), matrix: place(s * 0.14, 0.13, -0.04, { sx: 0.7, sz: 1.2 }), color: coat, shade: lit })),
    ...[-1, 1].map((s) => ({ geometry: ball(0.06, 14, 10), matrix: place(s * 0.13, 0.04, 0.12, { sx: 0.85, sy: 0.62, sz: 2.0 }), color: white, shade: [0.9, 1.02] })),
    { geometry: ball(0.078, 14, 10), matrix: place(0, 0.14, -0.23), color: white, lumpy: 0.12 },
  ]));
  const arms = [1, -1].map((side) => {
    const a = joint(body, side * 0.1, 0.33, 0.12);
    a.add(solid([
      { geometry: new THREE.CapsuleGeometry(0.04, 0.07, 4, 8), matrix: place(0, -0.06, 0), color: coat, shade: lit },
      { geometry: ball(0.043, 10, 8), matrix: place(0, -0.12, 0.005), color: white },
    ]));
    return a;
  });

  const head = joint(body, 0, 0.43, 0.03);
  head.rotation.order = 'YXZ';
  head.add(solid([
    { geometry: ball(0.19, 26, 18), matrix: place(0, 0.13, 0.04, { sx: 1.06, sy: 0.95 }), color: coat, shade: [0.88, 1.06] },
    ...[-1, 1].map((s) => ({ geometry: ball(0.085, 14, 10), matrix: place(s * 0.06, 0.07, 0.19, { sy: 0.8, sz: 0.75 }), color: white })),
    { geometry: ball(0.024, 10, 8), matrix: place(0, 0.108, 0.262, { sx: 1.25, sy: 0.8 }), color: '#f27f96' },
    // Two front teeth.
    ...[-1, 1].map((s) => ({ geometry: new THREE.BoxGeometry(0.022, 0.045, 0.012), matrix: place(s * 0.0125, 0.012, 0.236), color: white })),
  ]));
  const jaw = joint(head, 0, 0.03, 0.14);
  jaw.add(solid([{ geometry: ball(0.046, 12, 8), matrix: place(0, -0.02, 0.055, { sy: 0.6 }), color: white, shade: [0.9, 1.02] }]));
  const eyes = [1, -1].map((side) => {
    const eye = shiny([
      { geometry: ball(0.052, 16, 12), matrix: place(0, 0, 0, { sz: 0.55 }), color: white },
      { geometry: ball(0.042, 14, 10), matrix: place(0, 0, 0.012, { sz: 0.55 }), color: '#2a1a16' },
      { geometry: ball(0.014, 8, 6), matrix: place(0.014, 0.016, 0.034), color: white },
    ]);
    eye.position.set(side * 0.105, 0.17, 0.182);
    eye.rotation.y = side * 0.3;
    head.add(eye);
    return eye;
  });
  const glad = solid([1, -1].map((side) => ({ geometry: new THREE.TorusGeometry(0.04, 0.012, 6, 12, Math.PI), matrix: place(side * 0.105, 0.155, 0.204, { ry: side * 0.3 }), color: '#3a2a3a' })), false);
  glad.visible = false;
  head.add(glad);
  const ears = [1, -1].map((side) => {
    const e = joint(head, side * 0.075, 0.28, -0.01);
    e.add(solid([
      { geometry: ball(0.06, 14, 12), matrix: place(0, 0.19, 0, { sy: 3.1, sz: 0.45 }), color: coat, shade: [0.9, 1.06] },
      { geometry: ball(0.038, 12, 10), matrix: place(0, 0.19, 0.02, { sy: 3.6, sz: 0.3 }), color: pink },
    ]));
    return e;
  });
  return { root, body, arms, head, jaw, eyes, glad, ears };
}

function poseRabbit(rig, s) {
  const wide = 1 / Math.sqrt(s.squash);
  rig.body.position.y = s.y;
  rig.body.rotation.x = s.pitch;
  rig.body.scale.set(wide, s.squash, wide);
  rig.head.rotation.set(s.nod, s.look, s.tilt);
  rig.jaw.rotation.x = s.jaw;
  rig.glad.visible = s.glad;
  rig.eyes.forEach((eye) => { eye.visible = !s.glad; eye.scale.y = s.shut ? 0.12 : 1; });
  rig.ears.forEach((e, i) => { const side = i ? -1 : 1; e.rotation.set(s.earsBack + (i ? s.flop : 0), 0, -side * (0.12 + s.earsOut)); });
  rig.arms.forEach((a) => { a.rotation.x = -0.7 - 0.9 * s.hold; });
}

/* ---------------------------------------------------------- the parrot -- */

/**
 * The parrot: green, with a red hooked beak, a rose ring round its neck, wings
 * that open and a long tail. 1 tall from its feet to the top of its head, in
 * its own units; the tail hangs below its feet. Its place is its feet.
 */
function parrotRig() {
  const green = '#35b04a', pale = '#8fd95a', dark = '#27933f', red = '#e8362f';
  const root = new THREE.Group(), body = new THREE.Group(), inner = new THREE.Group();
  // It tips forward to fly about the middle of its body.
  body.position.set(0, 0.42, 0);
  inner.position.set(0, -0.42, 0);
  root.add(body);
  body.add(inner);
  const joint = (parent, x, y, z) => { const group = new THREE.Group(); group.position.set(x, y, z); parent.add(group); return group; };

  inner.add(solid([
    { geometry: ball(0.2, 22, 16), matrix: place(0, 0.42, -0.01, { sx: 0.9, sy: 1.38, sz: 0.95, rx: 0.1 }), color: green, shade: [0.8, 1.08] },
    { geometry: ball(0.16, 18, 12), matrix: place(0, 0.4, 0.075, { sx: 0.8, sy: 1.3, sz: 0.7, rx: 0.1 }), color: pale, shade: [0.88, 1.05] },
    ...[-1, 1].map((s) => ({ geometry: ball(0.042, 10, 8), matrix: place(s * 0.065, 0.025, 0.03, { sy: 0.7, sz: 1.5 }), color: '#f0a43c' })),
  ]));
  // The tail: three long feathers.
  const tail = joint(inner, 0, 0.24, -0.1);
  tail.add(solid([
    { geometry: ball(0.05, 12, 10), matrix: place(0, -0.25, 0, { sy: 5.2, sz: 0.3 }), color: '#1f9a8a', shade: [0.85, 1.1] },
    ...[-1, 1].map((s) => ({ geometry: ball(0.045, 12, 10), matrix: place(s * 0.045, -0.2, 0.004, { sy: 4.3, sz: 0.3, rz: s * 0.12 }), color: dark, shade: [0.85, 1.1] })),
  ]));
  const wings = [1, -1].map((side) => {
    const w = joint(inner, side * 0.165, 0.6, -0.02);
    w.add(solid([
      { geometry: ball(0.16, 16, 12), matrix: place(side * 0.02, -0.2, -0.02, { sx: 0.3, sy: 1.45, sz: 0.85 }), color: dark, shade: [0.82, 1.1] },
      { geometry: ball(0.09, 12, 10), matrix: place(side * 0.025, -0.37, -0.05, { sx: 0.3, sy: 1.5, sz: 0.7 }), color: '#2f7fd6', shade: [0.85, 1.1] },
      { geometry: ball(0.07, 12, 10), matrix: place(side * 0.03, -0.08, 0.0, { sx: 0.3, sy: 1.0, sz: 0.9 }), color: pale },
    ]));
    return w;
  });

  const head = joint(inner, 0, 0.68, 0.02);
  head.rotation.order = 'YXZ';
  head.add(solid([
    { geometry: ball(0.19, 26, 18), matrix: place(0, 0.1, 0.03), color: '#45bf58', shade: [0.86, 1.08] },
    { geometry: new THREE.TorusGeometry(0.158, 0.016, 8, 26), matrix: place(0, -0.02, 0.015, { rx: Math.PI / 2 + 0.18 }), color: '#f0527a' },
    // The top of the beak, and its hook.
    { geometry: ball(0.085, 16, 12), matrix: place(0, 0.085, 0.2, { sx: 0.78, sy: 0.95 }), color: red, shade: [0.85, 1.1] },
    { geometry: new THREE.ConeGeometry(0.056, 0.14, 14), matrix: place(0, 0.01, 0.262, { rx: Math.PI - 0.3 }), color: red, shade: [1.0, 0.86] },
  ]));
  const beak = joint(head, 0, 0.03, 0.16);
  beak.add(solid([{ geometry: ball(0.05, 12, 8), matrix: place(0, -0.022, 0.05, { sx: 0.8, sy: 0.7 }), color: '#b3261f' }]));
  const eyes = [1, -1].map((side) => {
    const eye = shiny([
      { geometry: ball(0.052, 16, 12), matrix: place(0, 0, 0, { sz: 0.5 }), color: '#ffffff' },
      { geometry: ball(0.033, 14, 10), matrix: place(0, 0, 0.014, { sz: 0.5 }), color: '#1d1712' },
      { geometry: ball(0.012, 8, 6), matrix: place(0.012, 0.014, 0.03), color: '#ffffff' },
    ]);
    eye.position.set(side * 0.105, 0.15, 0.172);
    eye.rotation.y = side * 0.5;
    head.add(eye);
    return eye;
  });
  return { root, body, tail, wings, head, beak, eyes };
}

function poseParrot(rig, s) {
  rig.body.rotation.set(s.pitch, 0, s.bank);
  rig.body.position.y = 0.42 + s.bob;
  rig.head.rotation.set(s.nod - s.pitch * 0.75, s.look, s.tilt);
  rig.beak.rotation.x = s.beak;
  rig.wings.forEach((w, i) => { const side = i ? -1 : 1; w.rotation.set(0, 0, side * s.wings); });
  rig.tail.rotation.x = 0.3 + s.tail;
  rig.eyes.forEach((eye) => { eye.scale.y = s.shut ? 0.12 : 1; });
}

/** A perch: a round foot, a pole and a bar with a knob at each end. The bar's height is set by `perchTall`. */
function perchSet() {
  const group = new THREE.Group();
  group.add(solid([{ geometry: new THREE.CylinderGeometry(0.15, 0.17, 0.035, 26), matrix: place(0, 0.0175, 0), color: '#c98a4a', shade: [0.9, 1.08] }]));
  const pole = solid([{ geometry: new THREE.CylinderGeometry(0.02, 0.024, 1, 12), matrix: place(0, 0.5, 0), color: '#d9a05c', shade: [0.85, 1.05] }]);
  group.add(pole);
  const bar = new THREE.Group();
  bar.add(solid([
    { geometry: new THREE.CylinderGeometry(0.02, 0.02, 0.44, 12), matrix: place(0, 0, 0, { rz: Math.PI / 2 }), color: '#b9773c' },
    ...[-1, 1].map((s) => ({ geometry: ball(0.032, 12, 10), matrix: place(s * 0.22, 0, 0), color: '#e2463c' })),
  ]));
  group.add(bar);
  return { group, pole, bar };
}
function perchTall(perch, h) {
  perch.pole.scale.y = h;
  perch.bar.position.y = h;
}

/* --------------------------------------------- the fish and its bowl -- */

/** The goldfish: its nose is +z. About 0.25 long in metres, at the bowl's own size. */
function fishRig() {
  const orange = '#ff7a12';
  const root = new THREE.Group();
  // Its own stuff, drawn after the water and before the glass, so the water's blue does not grey it.
  const stuff = flatMaterial().clone();
  stuff.transparent = true;
  const mine = (mesh) => { mesh.material = stuff; mesh.renderOrder = 3.5; return mesh; };
  root.add(mine(solid([
    { geometry: ball(0.06, 20, 14), matrix: place(0, 0, 0, { sx: 0.62, sy: 0.9, sz: 1.45 }), color: orange, shade: [0.86, 1.1] },
    { geometry: ball(0.05, 16, 12), matrix: place(0, -0.014, 0.008, { sx: 0.6, sy: 0.7, sz: 1.3 }), color: '#ffc45a' },
    { geometry: ball(0.035, 12, 10), matrix: place(0, 0.052, -0.012, { sx: 0.12, sy: 0.9, sz: 1.3 }), color: '#ff6a1a' },
    { geometry: new THREE.TorusGeometry(0.012, 0.004, 6, 10, Math.PI), matrix: place(0, -0.012, 0.083, { rz: Math.PI, rx: -0.3 }), color: '#8a2a1c' },
  ], false)));
  const tail = new THREE.Group();
  tail.position.set(0, 0, -0.078);
  tail.add(mine(solid([-1, 1].map((s) => ({ geometry: ball(0.045, 12, 10), matrix: place(0, s * 0.028, -0.04, { sx: 0.12, sy: 0.72, sz: 1.2, rx: s * 0.55 }), color: '#ffab3a', shade: [0.9, 1.1] })), false)));
  root.add(tail);
  const fins = [1, -1].map((side) => {
    const f = new THREE.Group();
    f.position.set(side * 0.034, -0.014, 0.02);
    f.add(mine(solid([{ geometry: ball(0.026, 10, 8), matrix: place(side * 0.02, -0.004, -0.012, { sy: 0.16, sz: 1.0 }), color: '#ffab3a' }], false)));
    root.add(f);
    return f;
  });
  const eyes = shiny([1, -1].flatMap((side) => [
    { geometry: ball(0.021, 12, 10), matrix: place(side * 0.03, 0.014, 0.052), color: '#ffffff' },
    { geometry: ball(0.013, 10, 8), matrix: place(side * 0.041, 0.014, 0.06), color: '#1d1712' },
    { geometry: ball(0.005, 6, 4), matrix: place(side * 0.047, 0.02, 0.066), color: '#ffffff' },
  ]));
  eyes.material = eyes.material.clone();
  eyes.material.transparent = true;
  eyes.renderOrder = 3.6;
  root.add(eyes);
  return { root, tail, fins, stuff, eyes, pale: new THREE.Color('#aab46a'), white: new THREE.Color('#ffffff') };
}

/** How big the bowl is: its half-width, where it is cut flat for its mouth and its foot, and how high the water stands. */
const BOWL = { r: 0.25, mouth: 0.62, foot: 0.42, level: 0.1 };

/**
 * A round glass bowl of water on a small round table. The bowl's own group
 * has its middle at its place; `tableTall` sets how high the table is.
 */
function tankSet() {
  const group = new THREE.Group();
  const leg = solid([{ geometry: new THREE.CylinderGeometry(0.03, 0.04, 1, 12), matrix: place(0, 0.5, 0), color: '#d9a05c', shade: [0.85, 1.05] }]);
  group.add(leg);
  const tabletop = solid([{ geometry: new THREE.CylinderGeometry(0.22, 0.2, 0.035, 30), matrix: place(0, -0.0175, 0), color: '#f2b872', shade: [0.88, 1.06] }]);
  group.add(tabletop);
  const base = solid([{ geometry: new THREE.CylinderGeometry(0.14, 0.16, 0.03, 26), matrix: place(0, 0.015, 0), color: '#c98a4a', shade: [0.9, 1.06] }]);
  group.add(base);

  const bowl = new THREE.Group();
  group.add(bowl);
  const { r, mouth, foot: cut, level } = BOWL;
  const yTop = r * Math.cos(mouth), rTop = r * Math.sin(mouth), yFoot = -r * Math.cos(cut), rFoot = r * Math.sin(cut);

  // What lies on the bottom: pebbles, and a little green plant.
  const PEBBLES = ['#f2c14e', '#ff8fa3', '#8ecae6', '#ffffff', '#b8e986', '#ffb86b', '#c9b6ff'];
  const floor = [];
  for (let i = 0; i < 11; i += 1) {
    const a = rnd(i, 1) * TURN, d = 0.02 + rnd(i, 2) * 0.115;
    floor.push({ geometry: ball(0.02 + rnd(i, 3) * 0.012, 8, 6), matrix: place(Math.cos(a) * d, yFoot + 0.02 + (0.125 - d) * 0.12, Math.sin(a) * d, { sy: 0.6 }), color: PEBBLES[i % 7] });
  }
  for (let i = 0; i < 3; i += 1) {
    floor.push({ geometry: new THREE.ConeGeometry(0.014, 0.13 + i * 0.03, 6), matrix: place(-0.09 + i * 0.022, yFoot + 0.085 + i * 0.015, -0.06 + i * 0.012, { rz: 0.25 - i * 0.22, sz: 0.4 }), color: i % 2 ? '#3fae4a' : '#59c25e' });
  }
  bowl.add(solid(floor, false));

  // The water: its colour and how clear it is can be changed.
  const wr = r - 0.012, wTop = Math.acos(level / wr);
  const water = new THREE.Mesh(
    new THREE.SphereGeometry(wr, 36, 18, 0, TURN, wTop, Math.PI - wTop - cut - 0.02),
    new THREE.MeshBasicMaterial({ color: '#6ecbf5', transparent: true, opacity: 0.32, depthWrite: false, fog: false, toneMapped: false }),
  );
  water.renderOrder = 2;
  const surface = new THREE.Mesh(
    new THREE.CircleGeometry(wr * Math.sin(wTop), 40),
    new THREE.MeshBasicMaterial({ color: '#c9efff', transparent: true, opacity: 0.6, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide }),
  );
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = level;
  surface.renderOrder = 3;
  // The glass, its rim and a streak of light on it.
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(r, 40, 22, 0, TURN, mouth, Math.PI - mouth - cut),
    new THREE.MeshBasicMaterial({ color: '#f3fbff', transparent: true, opacity: 0.14, depthWrite: false, fog: false, toneMapped: false }),
  );
  glass.renderOrder = 4;
  // The neck: the glass above the water, tinted enough to be seen on the pale page, so the rim sits on it.
  const neck = new THREE.Mesh(
    new THREE.SphereGeometry(r, 40, 8, 0, TURN, mouth, Math.acos(level / r) - mouth),
    new THREE.MeshBasicMaterial({ color: '#a9dcf2', transparent: true, opacity: 0.32, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide }),
  );
  neck.renderOrder = 4;
  const rim = bright(new THREE.TorusGeometry(rTop, 0.011, 8, 40), '#bfe6f7');
  rim.rotation.x = Math.PI / 2;
  rim.position.y = yTop;
  const footRing = bright(new THREE.CylinderGeometry(rFoot, rFoot, 0.006, 30), '#cfeaf5', 0.7);
  footRing.position.y = yFoot;
  const streak = bright(new THREE.SphereGeometry(r + 0.002, 10, 8, Math.PI * 0.62, 0.2, 0.95, 0.75), '#ffffff', 0.7);
  streak.renderOrder = 5;
  const streak2 = bright(new THREE.SphereGeometry(r + 0.002, 6, 6, Math.PI * 0.72, 0.07, 1.05, 0.4), '#ffffff', 0.6);
  streak2.renderOrder = 5;
  for (const m of [water, surface, glass, neck]) { m.userData.castShadow = false; m.userData.receiveShadow = false; }
  bowl.add(water, surface, glass, neck, rim, footRing, streak, streak2);

  const fish = fishRig();
  fish.root.scale.setScalar(1.22);
  bowl.add(fish.root);
  const bubbles = dots(8, 0.03, () => '#ffffff');
  const murk = dots(26, 0.034, (i) => (i % 3 ? '#6f8f2e' : '#8a7a3a'));
  const drops = dots(10, 0.03, () => '#dff4ff');
  bowl.add(bubbles, murk, drops);
  return { group, leg, tabletop, bowl, water, surface, glass, fish, bubbles, murk, drops, yTop, rTop, yFoot, clear: new THREE.Color('#6ecbf5'), dirty: new THREE.Color('#93a84a'), top: new THREE.Color('#c9efff'), scum: new THREE.Color('#aab85e') };
}
/** Set the table's height: the bowl stands on it. */
function tableTall(tank, h) {
  tank.leg.scale.y = Math.max(0.02, h - 0.03);
  tank.tabletop.position.y = h;
  tank.bowl.position.y = h - tank.yFoot;
}

/* ----------------------------------------------------------- the props -- */

/** The dog's red bowl; `food` is the heap in it. */
function dogBowl() {
  const group = new THREE.Group();
  const outline = [[0, 0], [0.13, 0], [0.165, 0.025], [0.15, 0.1], [0.135, 0.1], [0.128, 0.04], [0, 0.03]].map(([x, y]) => new THREE.Vector2(x, y));
  group.add(solid([
    { geometry: new THREE.LatheGeometry(outline, 30), matrix: place(0, 0, 0), color: '#e2463c', shade: [0.82, 1.1] },
    { geometry: new THREE.TorusGeometry(0.143, 0.011, 8, 30), matrix: place(0, 0.1, 0, { rx: Math.PI / 2 }), color: '#ff7a6a' },
  ]));
  const food = solid([{ geometry: ball(0.125, 16, 10), matrix: place(0, 0, 0, { sy: 0.5 }), color: '#9a5f2c', lumpy: 0.25, shade: [0.8, 1.2] }], false);
  group.add(food);
  group.visible = false;
  return { group, food };
}
/** How full the bowl is, 0 to 1. */
function heap(bowl, k) {
  bowl.food.visible = k > 0.03;
  bowl.food.position.y = 0.035 + 0.045 * k;
  bowl.food.scale.set(0.75 + 0.25 * k, Math.max(0.05, k), 0.75 + 0.25 * k);
}

/** A bag of dog food, held by its middle. Its mouth is its top. */
function foodBag() {
  const mesh = solid([
    { geometry: new THREE.BoxGeometry(0.15, 0.19, 0.085), matrix: place(0, 0, 0), color: '#ffb81f', shade: [0.86, 1.05] },
    { geometry: new THREE.BoxGeometry(0.156, 0.035, 0.09), matrix: place(0, 0.1, 0), color: '#e8532a' },
    { geometry: new THREE.CylinderGeometry(0.046, 0.046, 0.004, 22), matrix: place(0, -0.01, 0.044, { rx: Math.PI / 2 }), color: '#fff6e6' },
    ...limb([-0.02, -0.01, 0.048], [0.02, -0.01, 0.048], 0.009, 0.009, '#b9773c'),
  ]);
  mesh.visible = false;
  return mesh;
}

/** The cat's blue dish; `water` is what is in it. */
function catDish() {
  const group = new THREE.Group();
  const outline = [[0, 0], [0.11, 0], [0.15, 0.02], [0.14, 0.062], [0.128, 0.062], [0.12, 0.03], [0, 0.022]].map(([x, y]) => new THREE.Vector2(x, y));
  group.add(solid([{ geometry: new THREE.LatheGeometry(outline, 30), matrix: place(0, 0, 0), color: '#4a8fe8', shade: [0.82, 1.1] }]));
  const water = bright(new THREE.CircleGeometry(0.124, 30), '#9adfff');
  water.rotation.x = -Math.PI / 2;
  group.add(water);
  const ring = bright(new THREE.RingGeometry(0.03, 0.04, 24), '#ffffff', 0.8);
  ring.rotation.x = -Math.PI / 2;
  group.add(ring);
  group.visible = false;
  return { group, water, ring };
}

/** A jug of water: its foot is its place, its lip is at +x. `LIP` is where the water leaves it. */
const LIP = [0.088, 0.168, 0];
function waterJug() {
  const outline = [[0, 0], [0.062, 0], [0.074, 0.03], [0.07, 0.11], [0.058, 0.16], [0.064, 0.175], [0.052, 0.17], [0.048, 0.12], [0, 0.12]].map(([x, y]) => new THREE.Vector2(x, y));
  const mesh = solid([
    { geometry: new THREE.LatheGeometry(outline, 26), matrix: place(0, 0, 0), color: '#58b6f0', shade: [0.85, 1.1] },
    { geometry: new THREE.ConeGeometry(0.022, 0.05, 10), matrix: place(0.07, 0.165, 0, { rz: -1.15 }), color: '#58b6f0' },
    { geometry: new THREE.TorusGeometry(0.045, 0.012, 8, 18, Math.PI), matrix: place(-0.068, 0.09, 0, { rz: Math.PI / 2 }), color: '#2f8fd0' },
    { geometry: new THREE.TorusGeometry(0.071, 0.008, 6, 24), matrix: place(0, 0.06, 0, { rx: Math.PI / 2 }), color: '#ffffff' },
  ]);
  mesh.visible = false;
  return mesh;
}

/** A carrot: its leaves are its place, its point is down. */
function carrotToy() {
  const mesh = solid([
    { geometry: new THREE.ConeGeometry(0.04, 0.21, 14), matrix: place(0, -0.105, 0, { rx: Math.PI }), color: '#ff8a1f', shade: [1.08, 0.86] },
    ...[-0.35, 0, 0.35].map((a) => ({ geometry: new THREE.ConeGeometry(0.016, 0.1, 6), matrix: place(Math.sin(a) * 0.03, 0.04, 0, { rz: -a }), color: '#4fb84a' })),
  ]);
  mesh.visible = false;
  return mesh;
}

/** The vet's table: a low mint table with a white mat. Its top is `VET_TABLE` high. */
const VET_TABLE = 0.3;
function vetTable() {
  const w = 0.92, d = 0.52;
  const mesh = solid([
    { geometry: new THREE.BoxGeometry(w, 0.05, d), matrix: place(0, VET_TABLE - 0.025, 0), color: '#8fd6c6', shade: [0.85, 1.05] },
    { geometry: new THREE.BoxGeometry(w - 0.08, 0.012, d - 0.08), matrix: place(0, VET_TABLE + 0.004, 0), color: '#ffffff' },
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ({ geometry: new THREE.CylinderGeometry(0.026, 0.022, VET_TABLE - 0.05, 10), matrix: place(a * (w / 2 - 0.06), (VET_TABLE - 0.05) / 2, b * (d / 2 - 0.06)), color: '#5fb3a3' })),
  ]);
  mesh.userData.receiveShadow = true;
  mesh.visible = false;
  return mesh;
}

/** The sign of an animal doctor: a white paw on a round blue board. */
function pawSign(r) {
  const group = new THREE.Group();
  group.add(bright(new THREE.CircleGeometry(r * 1.09, 48), '#ffffff'));
  const blue = bright(new THREE.CircleGeometry(r, 48), '#2f86d8');
  blue.position.z = 0.002;
  group.add(blue);
  const pads = [[0, -0.2, 0.36, 1.2, 0.9], [-0.47, 0.16, 0.17, 1, 1.15], [-0.17, 0.44, 0.17, 1, 1.15], [0.17, 0.44, 0.17, 1, 1.15], [0.47, 0.16, 0.17, 1, 1.15]];
  for (const [x, y, s, sx, sy] of pads) {
    const pad = bright(new THREE.CircleGeometry(r * s, 28), '#ffffff');
    pad.position.set(x * r, y * r, 0.004);
    pad.scale.set(sx, sy, 1);
    group.add(pad);
  }
  group.visible = false;
  return group;
}

/** A flower bed for the walk: a round bush with flowers in it, grass round it. */
function flowerBed() {
  const parts = [
    { geometry: ball(0.25, 20, 14), matrix: place(0, 0.14, 0, { sy: 0.78 }), color: '#6fc35f', lumpy: 0.16, shade: [0.78, 1.12] },
    { geometry: ball(0.17, 16, 12), matrix: place(0.19, 0.1, 0.06, { sy: 0.8 }), color: '#82cf6a', lumpy: 0.16, shade: [0.8, 1.1] },
    { geometry: ball(0.16, 16, 12), matrix: place(-0.2, 0.09, 0.04, { sy: 0.8 }), color: '#7cc866', lumpy: 0.16, shade: [0.8, 1.1] },
  ];
  const FLOWERS = ['#ff5f8f', '#ffd23c', '#ffffff', '#ff8a3c', '#c58cff'];
  [[-0.14, 0.3, 0.12], [0.06, 0.36, 0.1], [0.22, 0.24, 0.16], [-0.26, 0.2, 0.12], [0.0, 0.26, 0.22], [0.14, 0.3, -0.08], [-0.1, 0.34, -0.06]].forEach(([x, y, z], i) => {
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * TURN;
      parts.push({ geometry: ball(0.026, 8, 6), matrix: place(x + Math.cos(a) * 0.034, y + Math.sin(a) * 0.034, z + 0.004, { sz: 0.5 }), color: FLOWERS[i % 5] });
    }
    parts.push({ geometry: ball(0.022, 8, 6), matrix: place(x, y, z + 0.016, { sz: 0.6 }), color: i % 5 === 1 ? '#ff8a3c' : '#ffd23c' });
  });
  // Tufts of grass round the bed.
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * TURN + 0.3, d = 0.36 + rnd(i, 9) * 0.06;
    for (const lean of [-0.3, 0, 0.3]) parts.push({ geometry: new THREE.ConeGeometry(0.014, 0.09 + rnd(i, 8) * 0.04, 5), matrix: place(Math.sin(a) * d * 1.25 + lean * 0.05, 0.045, Math.cos(a) * d * 0.8, { rz: -lean }), color: '#7cc866' });
  }
  const mesh = solid(parts);
  mesh.visible = false;
  return mesh;
}

/* ------------------------------------------------------------ the play -- */

/** Where the met pets wait, at the back of the stand: x, z, and how they are turned. */
const ROW = { dog: [0.55, -0.4, -0.3], cat: [0.87, -0.4, -0.3], rabbit: [1.1, -0.34, -0.4], parrot: [1.27, -0.36, -0.35] };
/** Who has been met before each act begins. */
const MET = { cat: ['dog'], rabbit: ['dog', 'cat'], parrot: ['dog', 'cat', 'rabbit'], fish: ['dog', 'cat', 'rabbit', 'parrot'] };

AFRAME.registerComponent('petnatak', {
  schema: {
    acts: { type: 'string', default: '' },
    /** How tall the stand is: its top is the entity's place. */
    stand: { type: 'number', default: 0.5 },
    /** The stand's half-width and half-depth. */
    wide: { type: 'number', default: 1.6 },
    deep: { type: 'number', default: 1.0 },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    const root = new THREE.Group();
    this.root = root;
    this.el.setObject3D('mesh', root);
    const { stand: TALL, wide: WIDE, deep: DEEP } = this.data;

    this.page = pageDome(46, '#ffd79a', '#ffe9c2');
    root.add(this.page);

    // The stand: a low round table, a pale top, a warm side.
    const table = solid([
      { geometry: new THREE.CylinderGeometry(1, 1, 0.07, 72), matrix: place(0, -0.035, 0, { sx: WIDE, sz: DEEP }), color: '#ffe3b4' },
      { geometry: new THREE.CylinderGeometry(0.985, 0.97, TALL - 0.07, 72, 1, true), matrix: place(0, -0.07 - (TALL - 0.07) / 2, 0, { sx: WIDE, sz: DEEP }), color: '#ee9d60', shade: [0.8, 1.02] },
    ], false);
    table.userData.receiveShadow = true;
    root.add(table);
    // What lies on it: a rug at home, grass outside, a pale floor at the vet's.
    const mat = (color, edge) => {
      const m = solid([
        { geometry: new THREE.CylinderGeometry(1, 1, 0.006, 72), matrix: place(0, 0.003, 0, { sx: WIDE * 0.9, sz: DEEP * 0.9 }), color: edge },
        { geometry: new THREE.CylinderGeometry(1, 1, 0.006, 72), matrix: place(0, 0.006, 0, { sx: WIDE * 0.9 - 0.07, sz: DEEP * 0.9 - 0.07 }), color },
      ], false);
      m.userData.receiveShadow = true;
      m.visible = false;
      root.add(m);
      return m;
    };
    this.rug = mat('#8fd2c6', '#fff6df');
    this.grass = mat('#bfe39a', '#a6d67e');
    this.floor = mat('#d6ecfa', '#ffffff');

    // Behind the stand: a house of light at home, a sun and a hill outside, a pale wall at the vet's.
    this.house = bright(houseCard(), '#fff8e6');
    this.house.position.set(0, 0, -1.25);
    this.sun = new THREE.Group();
    const disc = bright(new THREE.CircleGeometry(1.2, 72), '#fff8e6');
    disc.position.set(0, 0.85, 0);
    const hill = bright(new THREE.CircleGeometry(1, 64), '#dff0b8');
    hill.scale.set(2.5, 0.78, 1);
    hill.position.set(0, -0.12, 0.02);
    this.sun.add(disc, hill);
    this.sun.position.set(0, 0, -1.25);
    this.clinic = new THREE.Group();
    const wall = new THREE.Shape();
    {
      const w = 2.1, lo = -0.5, hi = 1.5, r = 0.22;
      wall.moveTo(-w, lo); wall.lineTo(w, lo); wall.lineTo(w, hi - r); wall.quadraticCurveTo(w, hi, w - r, hi);
      wall.lineTo(-w + r, hi); wall.quadraticCurveTo(-w, hi, -w, hi - r); wall.closePath();
    }
    this.clinic.add(bright(new THREE.ShapeGeometry(wall, 10), '#f4fbff'));
    this.clinic.position.set(0.15, 0, -1.25);
    root.add(this.house, this.sun, this.clinic);
    // The vet's sign: a round board on a white pole, at the side of the stand.
    this.sign = new THREE.Group();
    const board = pawSign(0.3);
    board.visible = true;
    board.position.set(0, 1.42, 0.03);
    board.rotation.y = 0.3;
    this.sign.add(board, solid([
      { geometry: new THREE.CylinderGeometry(0.022, 0.026, 1.14, 10), matrix: place(0, 0.57, 0), color: '#ffffff', shade: [0.85, 1.02] },
      { geometry: new THREE.CylinderGeometry(0.11, 0.13, 0.03, 20), matrix: place(0, 0.015, 0), color: '#8fd6c6' },
    ]));
    this.sign.position.set(-1.42, 0, -0.2);
    root.add(this.sign);
    // What goes by behind them on the walk: flower beds and a round bush, all low.
    const shrub = solid([
      { geometry: ball(0.2, 20, 14), matrix: place(0, 0.17, 0, { sy: 0.9 }), color: '#6fc35f', lumpy: 0.14, shade: [0.78, 1.12] },
      { geometry: ball(0.14, 16, 12), matrix: place(0.17, 0.12, 0.03), color: '#82cf6a', lumpy: 0.14, shade: [0.8, 1.1] },
      { geometry: ball(0.13, 16, 12), matrix: place(-0.17, 0.11, 0.02), color: '#7cc866', lumpy: 0.14, shade: [0.8, 1.1] },
      ...[[-0.08, 0.22, 0.17], [0.1, 0.16, 0.16], [0.02, 0.3, 0.12], [-0.2, 0.14, 0.12], [0.22, 0.17, 0.1]].map(([x, y, z]) => ({ geometry: ball(0.03, 10, 8), matrix: place(x, y, z), color: '#ff5a4a' })),
    ]);
    this.bed = flowerBed();
    const bush = flowerBed();
    bush.rotation.y = Math.PI;
    this.passing = [shrub, this.bed, bush];
    root.add(shrub, bush);

    // The girl, and the vet.
    this.kid = person({ skin: '#dba274', hair: '#2a1710', size: 1.08, seed: 0.4 });
    this.vet = person({ vet: true, skin: '#c98f62', hair: '#2a1710', size: 0.95, seed: 1.7 });
    root.add(this.kid.group, this.vet.group);

    // Her five pets: `k` is what turns each one's own units into metres.
    this.dog = { rig: dogRig(), k: 0.75 / DOG_TALL };
    this.cat = { rig: catRig(), k: 0.55 / 1.03 };
    this.rabbit = { rig: rabbitRig(), k: 0.56 / 1.08 };
    this.rabbit.rig.state = {};
    this.parrot = { rig: parrotRig(), k: 0.45 };
    this.parrot.rig.state = {};
    this.perch = perchSet();
    this.tank = tankSet();
    this.tank.fish.root.rotation.order = 'YXZ';
    root.add(this.dog.rig.root, this.cat.rig.root, this.rabbit.rig.root, this.parrot.rig.root, this.perch.group, this.tank.group);

    // The things she cares for them with.
    this.bowl = dogBowl();
    this.bag = foodBag();
    this.dish = catDish();
    this.jug = waterJug();
    this.carrot = carrotToy();
    this.cloth = solid([{ geometry: ball(0.07, 12, 10), matrix: place(0, 0, 0, { sz: 0.4 }), color: '#ffd23c', lumpy: 0.3, shade: [0.85, 1.1] }], false);
    this.tin = solid([
      { geometry: new THREE.CylinderGeometry(0.03, 0.03, 0.06, 14), matrix: place(0, 0, 0), color: '#ff8a3c' },
      { geometry: new THREE.CylinderGeometry(0.032, 0.032, 0.012, 14), matrix: place(0, 0.034, 0), color: '#fff6e6' },
    ], false);
    this.vetTable = vetTable();
    this.piece = solid([{ geometry: new THREE.CylinderGeometry(0.036, 0.036, 0.018, 18), matrix: place(0, 0, 0, { rx: Math.PI / 2 }), color: '#d5dbe3' }], false);
    this.tube = [cord('#56627a', 0.009), cord('#56627a', 0.009)];
    this.taken = thermometer();
    this.taken.visible = false;
    this.lead = [cord('#e2463c', 0.007), cord('#e2463c', 0.007)];
    this.stream = cord('#8fdcff', 0.012);
    this.kibble = dots(14, 0.045, (i) => (i % 2 ? '#9a5f2c' : '#b9773c'));
    this.flakes = dots(9, 0.024, (i) => (i % 2 ? '#e8532a' : '#ffb81f'));
    this.splash = dots(8, 0.03, () => '#bfeaff');
    this.said = speech('Hello!');
    this.hearts = [0, 1, 2, 3, 4].map(() => { const h = bright(heartShape(0.075), '#ff6f91', 0.99); h.visible = false; h.renderOrder = 6; return h; });
    this.twinkles = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const m = bright(twinkleShape(0.075), i % 2 ? '#ffc531' : '#ffffff'); m.visible = false; m.renderOrder = 7; return m; });
    root.add(this.bowl.group, this.bag, this.dish.group, this.jug, this.carrot, this.cloth, this.tin, this.vetTable, this.bed, this.piece, ...this.tube, this.taken, ...this.lead, this.stream, this.kibble, this.flakes, this.splash, this.said, ...this.hearts, ...this.twinkles);
    for (const m of [this.cloth, this.tin, this.piece]) m.visible = false;

    this.A = new THREE.Vector3(); this.B = new THREE.Vector3(); this.C = new THREE.Vector3(); this.D = new THREE.Vector3();
    this.loose = [this.bowl.group, this.bag, this.dish.group, this.jug, this.carrot, this.cloth, this.tin, this.vetTable, this.bed, this.piece, ...this.tube, this.taken, ...this.lead, this.stream, this.kibble, this.flakes, this.splash, this.said, ...this.hearts, ...this.twinkles,
      this.rug, this.grass, this.floor, this.house, this.sun, this.clinic, this.sign, ...this.passing, this.perch.group, this.tank.group, this.vet.group,
      this.dog.rig.root, this.cat.rig.root, this.rabbit.rig.root, this.parrot.rig.root, this.dog.rig.plaster, this.dog.rig.thermo];
  },

  tick() {
    if (!showing(this.el)) return;
    const act = this.acts[Math.max(0, stepNumber() - 1)] ?? 'hello';
    const t = stepSeconds(), T = lessonSeconds();
    const { root, kid, vet, dog, cat, rabbit, parrot, perch, tank, A, B, C, D } = this;
    this.page.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;

    /* Everything at rest and put away; the act then brings out what it needs. */
    for (const o of this.loose) o.visible = false;
    rest(kid); rest(vet);
    kid.group.visible = true;
    tank.drops.visible = false;

    /* The moves the acts share. */
    const blinkOf = (seed, every = 3.6) => (T + seed * 2.1) % every < 0.13;
    const blink = (who, mouth = 'smile') => look(who, blinkOf(who.seed) ? 'shut' : 'open', mouth);
    const bounce = (who, high = 0.04, speed = 4) => { who.body.position.y += high * Math.abs(Math.sin(T * speed + who.seed)); };
    const K = (x, z, turn = 0) => { kid.group.position.set(x, 0, z); kid.group.rotation.y = turn; };
    const home = () => { this.rug.visible = true; this.house.visible = true; this.house.scale.setScalar(1); };
    /** A pet at a place: turned by `yaw`, `s` times its own size, its feet `y` up. */
    const put = (pet, x, z, yaw = 0, s = 1, y = 0) => {
      const o = pet.rig.root;
      o.visible = s > 0.02;
      o.position.set(x, y, z);
      o.rotation.set(0, yaw, 0);
      o.scale.setScalar(pet.k * Math.max(0.001, s));
    };
    /** A point of something (in its own measure), as a place on the stand. */
    const spot = (obj, x, y, z, out) => { out.set(x, y, z); obj.updateWorldMatrix(true, false); obj.localToWorld(out); return root.worldToLocal(out); };
    const hand = (who, i, out) => spot(who.hands[i], 0, 0, 0, out);

    const dogDo = (o = {}) => {
      const s = dog.rig.state;
      s.swing.fill(0); s.lift.fill(0);
      Object.assign(s, { bob: 0.004 * Math.sin(T * 2.3), flap: 0, bow: 0, sit: 0, nod: 1.2 * Math.sin(T * 1.9), look: 0, tilt: 0, jaw: 4, ears: 0, tail: 24, wag: 0.3, beat: T * 13, brow: 0.2, eyes: 1, lids: 1, gaze: 0, glad: false, shut: blinkOf(0.7, 3.9) });
      for (const key of Object.keys(o)) {
        if (key === 'walk') {
          const [phase, much] = o.walk;
          [0, Math.PI, Math.PI, 0].forEach((off, i) => { s.swing[i] = 0.5 * much * Math.sin(phase + off); s.lift[i] = 0.1 * much * Math.max(0, Math.cos(phase + off)); });
          s.bob += 0.014 * much * Math.abs(Math.sin(phase));
          s.flap = 0.07 * much * Math.sin(phase * 2);
          s.nod += 3 * much * Math.sin(phase * 2);
        } else if (key === 'nod' || key === 'bob') s[key] += o[key];
        else s[key] = o[key];
      }
      poseDog(dog.rig, s);
    };
    const catDo = (o = {}) => {
      const s = cat.rig.state;
      s.swing.fill(0);
      Object.assign(s, { sit: 0, crouch: 0, lean: 0, bob: 0, nod: 0.02 * Math.sin(T * 1.7), look: 0, tilt: 0, jaw: 0, tongue: 0, glad: false, shut: blinkOf(1.6, 4.3), ears: 0, tail: -0.45, sway: 0.25 * Math.sin(T * 1.6), curl: 0.5 + 0.15 * Math.sin(T * 1.6 + 1) });
      for (const key of Object.keys(o)) {
        if (key === 'walk') {
          const [phase, much] = o.walk;
          [0, Math.PI, Math.PI, 0].forEach((off, i) => { s.swing[i] = 0.45 * much * Math.sin(phase + off); });
          s.bob += 0.012 * much * Math.abs(Math.sin(phase));
        } else if (key === 'nod' || key === 'bob') s[key] += o[key];
        else s[key] = o[key];
      }
      poseCat(cat.rig, s);
    };
    const rabbitDo = (o = {}) => {
      const sniff = Math.sin(T * 0.9 + 1) > 0.2 ? 0.14 * Math.max(0, Math.sin(T * 11)) : 0;
      poseRabbit(rabbit.rig, Object.assign(rabbit.rig.state, { y: 0, pitch: 0, squash: 1 + 0.015 * Math.sin(T * 3.1), nod: 0, look: 0, tilt: 0, jaw: sniff, glad: false, shut: blinkOf(2.7, 4.7), earsBack: -0.08 + 0.04 * Math.sin(T * 1.3), flop: 0.06 * Math.max(0, Math.sin(T * 0.8)), earsOut: 0.03 * Math.sin(T * 2.1), hold: 0 }, o));
    };
    const parrotDo = (o = {}) => {
      poseParrot(parrot.rig, Object.assign(parrot.rig.state, { pitch: 0, bank: 0, bob: 0.008 * Math.sin(T * 2.6), nod: 0.06 * Math.sin(T * 2.6), look: 0.25 * Math.sin(T * 0.7), tilt: 0.12 * Math.sin(T * 1.1), beak: 0, wings: 0.06, tail: 0.05 * Math.sin(T * 1.9), shut: blinkOf(3.3, 4.1) }, o));
    };
    /** The perch at a place, `s` times its size, its bar `bar` up; and the parrot on it, unless it is flying. */
    const putPerch = (x, z, s, bar, yaw = 0, sitting = true) => {
      perch.group.visible = s > 0.02;
      perch.group.position.set(x, 0, z);
      perch.group.scale.setScalar(Math.max(0.001, s));
      perchTall(perch, bar);
      if (sitting) put(parrot, x, z, yaw, s, (bar + 0.018) * s);
    };
    /** The bowl on its table at a place, `s` times its size, the table `h` high. */
    const putTank = (x, z, s, h) => {
      tank.group.visible = s > 0.02;
      tank.group.position.set(x, 0, z);
      tank.group.scale.setScalar(Math.max(0.001, s));
      tableTall(tank, h);
    };
    /**
     * The fish in its bowl. `murky` 0 clear water, 1 cloudy and green; `front`
     * it comes to the glass to look out; `rise` it comes up to the top;
     * `leap` 0 to 1 through one jump out of the water and back, turning over.
     */
    const fishDo = ({ murky = 0, front = 0, rise = 0, leap = -1, high = 0.3, speed = 1.15 } = {}) => {
      const f = tank.fish, slow = 1 - 0.65 * murky;
      const a = T * speed * slow, r = 0.07;
      let x = Math.cos(a) * r, z = Math.sin(a) * r, y = -0.03 + 0.012 * Math.sin(T * 1.3) - 0.05 * murky, yaw = -a, pitch = 0.3 * murky;
      if (front > 0) {
        x *= 1 - front; z += (0.1 - z) * front; y += 0.02 * front;
        yaw = (1 - front) * (((yaw + Math.PI) % TURN + TURN) % TURN - Math.PI) + front * 0.3 * Math.sin(T * 3);
      }
      if (rise > 0) { y += (BOWL.level - 0.055 - y) * rise; pitch -= 0.5 * rise; }
      const out = leap >= 0 && leap <= 1;
      if (out) {
        x = -0.075 + 0.15 * leap; z = 0.02; y = BOWL.level - 0.06 + high * Math.sin(Math.PI * leap);
        yaw = Math.PI / 2; pitch = -1.3 - leap * (TURN - 2.6);
      }
      f.root.position.set(x, y, z);
      f.root.rotation.set(pitch, yaw, 0);
      f.tail.rotation.y = 0.6 * Math.sin(T * 10 * slow);
      f.fins.forEach((fin, i) => { fin.rotation.z = (i ? -1 : 1) * (0.3 + 0.35 * Math.sin(T * 7 * slow + i)); });
      // In cloudy water it is a dim green shape; in clean water, bright orange.
      f.stuff.color.copy(f.white).lerp(f.pale, murky);
      f.stuff.opacity = 1 - 0.62 * murky;
      f.eyes.material.opacity = 1 - 0.7 * murky;
      tank.water.material.color.copy(tank.clear).lerp(tank.dirty, murky);
      tank.water.material.opacity = 0.32 + 0.54 * murky;
      tank.surface.material.color.copy(tank.top).lerp(tank.scum, murky);
      tank.surface.material.opacity = 0.6 + 0.3 * murky;
      scatter(tank.bubbles, 1 - murky, (i) => {
        const u = (T * 0.42 + i / 8) % 1;
        return [0.07 * Math.cos(i * 2.4) + 0.008 * Math.sin(T * 3 + i), tank.yFoot + 0.05 + u * (BOWL.level - tank.yFoot - 0.07), 0.07 * Math.sin(i * 2.4) + 0.03];
      });
      scatter(tank.murk, murky, (i) => {
        const a2 = rnd(i, 1) * TURN + T * 0.15, d = 0.04 + rnd(i, 2) * 0.15, h = tank.yFoot + 0.05 + rnd(i, 3) * 0.24;
        return [Math.cos(a2) * d, h + 0.01 * Math.sin(T + i), Math.sin(a2) * d];
      });
      // Drops fly where it leaves the water and where it comes back.
      const wet = out ? Math.max(during(leap, 0.02, 0.3, 0.06), during(leap, 0.78, 1.0, 0.06)) : 0;
      scatter(tank.drops, wet, (i) => {
        const u = ((leap < 0.5 ? leap : leap - 0.76) / 0.26 + i * 0.07) % 1, a2 = (i / 10) * TURN;
        return [(leap < 0.5 ? -0.06 : 0.07) + Math.cos(a2) * 0.07 * u, BOWL.level + 0.16 * Math.sin(Math.PI * u), 0.02 + Math.sin(a2) * 0.07 * u];
      });
    };
    /** The met pets, waiting in their row at the back. */
    const friends = (list = []) => {
      for (const name of list) {
        const [x, z, yaw] = ROW[name];
        if (name === 'dog') { put(dog, x, z, yaw); dogDo({ sit: 1, wag: 0.45, tail: 8, look: -12, jaw: 6 }); }
        if (name === 'cat') { put(cat, x, z, yaw); catDo({ sit: 1, look: -0.2 }); }
        if (name === 'rabbit') { put(rabbit, x, z, yaw); rabbitDo({ look: -0.25 }); }
        if (name === 'parrot') { putPerch(x, z, 1, 0.9, yaw); parrotDo(); }
      }
    };
    /** Hearts that rise from a place and fade, one after another from second `from`. */
    const hearts = (x, y, z, from, n = 4, gap = 0.85, rise = 0.5) => {
      this.hearts.forEach((h, i) => {
        const u = (t - from - i * gap) / 2.3;
        h.visible = i < n && u > 0 && u < 1;
        if (!h.visible) return;
        h.position.set(x + 0.1 * Math.sin(i * 2.3 + u * 3.2), y + rise * u, z);
        h.scale.setScalar((0.65 + 0.4 * rnd(i, 4)) * smooth(Math.min(1, u * 4)));
        h.material.opacity = 1 - smooth((u - 0.6) / 0.4);
      });
    };
    /** Twinkles round a place, `much` 0 to 1. */
    const twinkle = (cx, cy, cz, rx, ry, much, n = 6) => {
      this.twinkles.forEach((m, i) => {
        const k = much * Math.max(0, Math.sin(T * 3.2 + i * 1.9));
        m.visible = i < n && k > 0.06;
        const a = (i / n) * TURN + 0.5;
        m.position.set(cx + Math.cos(a) * rx * (0.9 + 0.25 * rnd(i, 5)), cy + Math.sin(a) * ry * (0.9 + 0.25 * rnd(i, 6)), cz);
        m.scale.setScalar(k * (0.6 + 0.6 * rnd(i, 7)));
        m.rotation.z = 0.4 * Math.sin(T + i);
      });
    };
    /** Water from the jug's lip down to a place. */
    const pour = (to, much) => {
      if (much < 0.04) return;
      spot(this.jug, ...LIP, A);
      stretch(this.stream, A, to);
      this.stream.scale.x = this.stream.scale.z = 0.5 + 0.5 * much;
      scatter(this.splash, much, (i) => { const u = (T * 2.2 + i / 8) % 1, a = (i / 8) * TURN; return [to.x + Math.cos(a) * 0.07 * u, to.y + 0.07 * Math.sin(Math.PI * u), to.z + Math.sin(a) * 0.07 * u]; });
    };
    /** Something held in a hand. */
    const hold = (thing, who, i, dx = 0, dy = 0, dz = 0) => { hand(who, i, A); thing.visible = true; thing.position.set(A.x + dx, A.y + dy, A.z + dz); thing.rotation.set(0, 0, 0); };

    switch (act) {
      case 'dog': {
        home();
        // He trots to the front; licks her hand at "a good friend"; barks twice at "woof, woof", and once more by himself.
        const come = ramp(t, 0, 1.0);
        const lick = during(t, 1.55, 3.2, 0.3);
        const woof = Math.max(during(t, 3.5, 3.9, 0.09), during(t, 4.05, 4.5, 0.09), during(t, 5.3, 5.58, 0.08), during(t, 5.75, 6.05, 0.08));
        const pat = during(t, 6.2, 99, 0.4);
        put(dog, 0.25 - 0.25 * come, -0.3 + 0.72 * come, -0.55 - 0.55 * ramp(t, 0.6, 1.1) - 0.08 * lick, 1 + 0.16 * come);
        dogDo({
          walk: [(0.76 * come / 0.42) * TURN, 1 - ramp(t, 0.8, 1.05)], look: -14 * lick + 16 * (1 - lick) * ramp(t, 1.0, 1.4), nod: 7 * lick + 4 * lick * Math.sin(T * 11) - 13 * woof,
          jaw: 5 + lick * (6 + 6 * Math.sin(T * 11)) + 24 * woof, wag: 0.95, tail: 42, ears: 0.25 + 0.5 * woof, brow: 0.7, bob: 0.03 * woof, glad: pat > 0.6,
        });
        K(-0.92, 0.45, 0.6);
        spot(dog.rig.head, 0, 0.05, 0.5, B);
        spot(dog.rig.head, 0, 0.34, 0.06, C);
        const show = during(t, 0.15, 1.35, 0.25);
        armTo(kid, 1, B.x, B.y, B.z, 0.7 * show);
        armTo(kid, 1, B.x - 0.03, B.y - 0.02, B.z, lick);
        armTo(kid, 1, C.x, C.y + 0.03 + 0.02 * Math.sin(T * 5), C.z, pat);
        kid.head.rotation.set(0.12 * Math.max(lick, pat), 0.4 * Math.max(lick, pat, show * 0.6), 0);
        gaze(kid, 0.7, -0.3);
        if (lick > 0.3 || woof > 0.3) look(kid, 'happy', 'laugh'); else blink(kid, pat > 0.3 ? 'laugh' : 'smile');
        if (woof > 0.2) bounce(kid, 0.025, 6);
        break;
      }

      case 'cat': {
        home();
        friends(MET.cat);
        // It pads to the front and sits; says meow; then rubs against her leg.
        const come = ramp(t, 0, 0.95), rub = ramp(t, 4.3, 5.1);
        const sit = ramp(t, 0.9, 1.25) * (1 - ramp(t, 3.95, 4.3));
        const walk = Math.max(1 - ramp(t, 0.8, 1.0), during(t, 4.25, 5.1, 0.12));
        const meow = Math.max(during(t, 2.3, 2.95, 0.12), during(t, 3.4, 4.0, 0.12));
        const rubbing = during(t, 5.0, 99, 0.3), sway = Math.sin(T * 2.4);
        const yaw = track(t, [[0, -0.9], [0.8, -0.9], [1.3, -0.28], [3.95, -0.28], [4.35, -1.0], [9, -1.0]]);
        put(cat, 0.35 - 0.6 * come - 0.13 * rub - 0.035 * rubbing * sway, 0.1 + 0.26 * come + 0.09 * rub, yaw, 1 + 0.42 * come - 0.12 * rub);
        catDo({
          walk: [((0.66 * come + 0.16 * rub) / 0.3) * TURN, walk], sit, nod: -0.3 * meow, tilt: 0.15 * meow + 0.2 * rubbing * (0.5 + 0.5 * sway),
          jaw: 0.6 * meow, lean: 0.1 * rubbing * (0.6 + 0.4 * sway), glad: rubbing > 0.5, tail: -0.3 + 0.15 * rubbing, look: 0.62 * rubbing,
        });
        K(-1.02, 0.42, 0.42);
        spot(cat.rig.head, 0, 0.36, -0.06, C);
        const show = during(t, 0.15, 1.5, 0.25);
        armTo(kid, 1, C.x, C.y, C.z, 0.6 * show);
        armTo(kid, 1, C.x, C.y + 0.03 + 0.02 * Math.sin(T * 4), C.z, rubbing);
        kid.head.rotation.set(0.2 * rubbing, 0.4 * Math.max(show * 0.6, rubbing), 0);
        gaze(kid, 0.7, -0.4);
        if (rubbing > 0.4) look(kid, 'happy', 'laugh'); else blink(kid, meow > 0.3 ? 'laugh' : 'smile');
        break;
      }

      case 'rabbit': {
        home();
        friends(MET.rabbit);
        // It hops three hops to her carrot, and nibbles it.
        const HOPS = [1.7, 2.13, 2.56], LONG = 0.4;
        let gone = 0, up = 0, air = 0;
        for (const h of HOPS) { const u = (t - h) / LONG; gone += smooth(u); if (u > 0 && u < 1) { up = Math.sin(Math.PI * u); air = u; } }
        const first = t > 0.3 && t < 0.68 ? Math.sin(Math.PI * (t - 0.3) / 0.38) : 0;
        const side = ramp(t, 1.45, 1.7) * (1 - ramp(t, 3.0, 3.3)), nib = ramp(t, 3.2, 3.5);
        const eaten = ramp(t, 3.6, 7.8);
        put(rabbit, 0.0 - 0.15 * gone, 0.5, -0.2 - 1.15 * side - 0.6 * nib, 1.4);
        rabbitDo({
          y: 0.3 * up + 0.16 * first, pitch: up > 0 ? 0.32 * Math.cos(Math.PI * air) : 0, squash: 1 + 0.08 * up - 0.06 * during(t, 2.96, 3.1, 0.05),
          earsBack: -0.08 - 0.55 * up - 0.3 * first, jaw: nib * 0.32 * Math.abs(Math.sin(T * 15)), hold: nib, nod: 0.2 * nib, glad: eaten > 0.75,
          flop: nib * 0.25 * Math.max(0, Math.sin(T * 2.2)),
        });
        K(-1.2, 0.42, 0.5);
        // The carrot: held up at first, then held out high over the rabbit's nose, its point at its mouth, which eats it shorter.
        const offer = ramp(t, 2.5, 3.1);
        spot(rabbit.rig.head, 0, 0.04, 0.3, B);
        armPose(kid, 1, 0.55, 0.75, 1 - offer);
        armTo(kid, 1, B.x, B.y + 0.3 - 0.2 * eaten, B.z + 0.06, offer);
        hand(kid, 1, A);
        this.carrot.visible = true;
        this.carrot.position.copy(A);
        V.copy(B).sub(A);
        if (offer < 0.5) V.set(0.15, -1, 0.1);
        this.carrot.quaternion.setFromUnitVectors(DOWN, V.normalize());
        this.carrot.scale.set(1.7, 1.7 * (1 - 0.3 * eaten), 1.7);
        kid.head.rotation.set(0.15 * offer, 0.35, 0);
        gaze(kid, 0.6, -0.5);
        blink(kid, nib > 0.5 ? 'laugh' : 'smile');
        break;
      }

      case 'parrot': {
        home();
        friends(MET.parrot);
        // On its perch; flies a loop round and back at "can fly"; then its beak goes and it says hello.
        const S = 1.3, px = -0.3, pz = 0.46, by = (0.36 + 0.018) * S;
        const u = (t - 1.75) / 1.7, flying = u > 0 && u < 1;
        const talk = Math.max(during(t, 3.55, 4.6, 0.1), during(t, 5.0, 5.9, 0.1));
        putPerch(px, pz, S, 0.36, -0.2, !flying);
        if (flying) {
          const a = u * TURN, e = smooth(Math.min(1, u * 6)) * smooth(Math.min(1, (1 - u) * 6));
          const heading = Math.atan2(-0.19 * Math.cos(a) + 0.03 * Math.sin(a), -0.12 * Math.sin(a));
          put(parrot, px - 0.19 * Math.sin(a) + 0.03 * (1 - Math.cos(a)), pz - 0.12 * (1 - Math.cos(a)), -0.2 + (heading + 0.2) * e, S, by + 0.07 * smooth(Math.min(1, u * 4)) * smooth(Math.min(1, (1 - u) * 4)));
          parrotDo({ pitch: 0.95 * e, wings: 1.45 + 0.8 * Math.sin(T * 24), bank: -0.3 * e, tail: -0.25 * e, look: 0, tilt: 0, nod: 0 });
        } else {
          parrotDo({ beak: talk * 0.55 * (0.5 + 0.5 * Math.sin(T * 17)), nod: 0.06 * Math.sin(T * 2.6) + talk * 0.1 * Math.sin(T * 8.5), wings: 0.06 + 0.9 * during(t, 0.45, 1.25, 0.25), look: talk > 0.1 ? 0 : 0.25 * Math.sin(T * 0.7) });
        }
        const says = pop(t, 3.7, 0.35);
        this.said.visible = says > 0.02;
        this.said.position.set(px + 0.6, by + 0.4, pz + 0.02);
        this.said.scale.setScalar(Math.max(0.001, says) * (1 + 0.03 * Math.sin(T * 4)));
        K(-1.1, 0.4, 0.55);
        spot(parrot.rig.head, 0, 0.1, 0, C);
        const show = during(t, 0.15, 1.5, 0.25);
        armTo(kid, 1, C.x, C.y, C.z, 0.75 * show);
        kid.head.rotation.set(-0.15, 0.45 + (flying ? 0.35 * Math.sin(u * TURN - 1.2) : 0), 0);
        gaze(kid, 0.6, 0.5);
        if (t > 3.9) {
          // She claps.
          const clap = 0.5 + 0.5 * Math.sin(T * 12);
          kid.arms.forEach((arm, i) => armPose(kid, i, 0.42 + 0.1 * clap, 0.95, during(t, 3.9, 99, 0.3)));
          look(kid, 'happy', 'laugh');
          bounce(kid, 0.03, 5);
        } else blink(kid, flying ? 'oh' : 'smile');
        break;
      }

      case 'fish': {
        home();
        friends(MET.fish);
        // Round and round its bowl; a little jump at "water"; then to the glass to look out.
        const S = 1.6, tx = -0.25, tz = 0.46;
        putTank(tx, tz, S, 0.22);
        const hop = (t - 2.0) / 0.75;
        fishDo({ front: ramp(t, 4.3, 5.0), leap: hop > 0 && hop < 1 ? hop : -1, high: 0.17 });
        const cy = (0.22 - tank.yFoot) * S;
        twinkle(tx, cy, tz + 0.25, 0.47, 0.42, during(t, 2.9, 4.6, 0.3), 6);
        K(-1.22, 0.36, 0.6);
        const show = during(t, 0.15, 1.5, 0.25), hi = during(t, 4.9, 99, 0.3);
        armTo(kid, 1, tx - 0.25, cy, tz + 0.2, 0.8 * show);
        armPose(kid, 1, 0.9 + 0.25 * Math.sin(T * 7), 0.5, hi);
        kid.head.rotation.set(0.05, 0.55, 0);
        gaze(kid, 0.7, 0);
        blink(kid, hi > 0.3 || (hop > 0 && hop < 1.6) ? 'laugh' : 'smile');
        break;
      }

      case 'food': {
        home();
        // He sits by his empty bowl; she pours his food; he eats. Then a pinch for the fish.
        const bx = -0.57, bz = 0.52;
        const pouring = during(t, 1.75, 3.55, 0.3);
        const full = ramp(t, 2.0, 3.6) * (1 - 0.6 * ramp(t, 4.3, 8.8));
        const eat = during(t, 3.9, 9.0, 0.4) * (1 - 0.8 * during(t, 6.9, 7.7, 0.25));
        put(dog, -0.05, 0.4, -1.2, 1.12);
        dogDo({
          sit: 1 - ramp(t, 1.5, 2.2), bow: 0.8 * eat, nod: 34 * eat - 10 * (1 - eat) * ramp(t, 0, 0.4), look: -8 * (1 - eat),
          jaw: 4 + eat * 13 * Math.abs(Math.sin(T * 8)) + 8 * during(t, 0.5, 1.4, 0.2) * Math.abs(Math.sin(T * 6)), wag: 0.6 + 0.4 * eat, tail: 36, ears: 0.35 * (1 - eat), brow: 0.7,
        });
        this.bowl.group.visible = true;
        this.bowl.group.position.set(bx, 0, bz);
        this.bowl.group.scale.setScalar(1.1);
        heap(this.bowl, full);
        // The fish in its bowl at the back, for its pinch of food.
        const fx = 1.2, fz = -0.1;
        putTank(fx, fz, 1.1, 0.22);
        const feed = during(t, 7.7, 9.6, 0.25);
        fishDo({ rise: ramp(t, 8.0, 8.6) });
        const top = (0.22 - tank.yFoot + tank.yTop) * 1.1;
        // She pours, puts the bag down, and walks round behind him to the fish.
        const go = ramp(t, 5.6, 7.5);
        const kx = -1.07 + 1.79 * go, kz = track(t, [[5.6, 0.42], [6.5, -0.1], [7.5, -0.12]]);
        K(kx, kz, track(t, [[5.6, 0.6], [6.0, 1.45], [7.2, 1.45], [7.6, 0.85]]));
        const walking = during(t, 5.6, 7.5, 0.15);
        if (walking > 0.01) stride(kid, go * 1.9 / 0.34 * Math.PI, walking);
        const down = ramp(t, 4.0, 4.5);
        if (down < 1) {
          armTo(kid, 1, bx - 0.16 + 0.05 * pouring, 0.36 + 0.14 * pouring, bz - 0.02, 1 - down);
          hold(this.bag, kid, 1, 0, -0.02, 0.03);
          this.bag.rotation.z = -0.25 - 1.75 * pouring;
          spot(this.bag, 0, 0.11, 0, B);
          scatter(this.kibble, pouring, (i) => { const u2 = (T * 1.7 + i / 14) % 1; return [B.x + (bx - B.x) * u2 + 0.02 * Math.sin(i * 3), B.y + (0.08 - B.y) * u2 * u2, B.z + (bz - B.z) * u2 + 0.02 * Math.cos(i * 5)]; });
        } else {
          this.bag.visible = true;
          this.bag.position.set(-1.34, 0.098, 0.3);
          this.bag.rotation.set(0, 0.4, 0);
        }
        armTo(kid, 1, fx - 0.07, top + 0.14, fz + 0.02, feed);
        if (feed > 0.4) {
          hold(this.tin, kid, 1, 0, 0, 0);
          this.tin.rotation.z = -1.9;
        }
        scatter(this.flakes, during(t, 7.95, 9.4, 0.2), (i) => { const u2 = (T * 0.8 + i / 9) % 1; return [fx - 0.02 + 0.06 * Math.sin(i * 2.3), top + 0.1 - 0.19 * u2, fz + 0.02 + 0.05 * Math.cos(i * 3.1)]; });
        kid.head.rotation.set(0.18 * (1 - go), 0.3 * (1 - go) + 0.25 * feed, 0);
        gaze(kid, 0.5, -0.5 * (1 - go));
        blink(kid, eat > 0.4 || feed > 0.4 ? 'laugh' : 'smile');
        break;
      }

      case 'water': {
        home();
        // The cat waits by its empty dish; she fills it from the jug; the cat laps.
        const dx = -0.02, dz = 0.5;
        const pouring = during(t, 0.85, 2.9, 0.3), full = ramp(t, 1.1, 2.9);
        const lap = during(t, 3.4, 99, 0.4) * (1 - during(t, 6.7, 7.7, 0.3));
        put(cat, 0.32, 0.4, -1.25, 1.3);
        catDo({
          sit: 1 - ramp(t, 2.9, 3.3), crouch: lap, nod: 0.8 * lap - 0.2 * (1 - lap) * during(t, 0, 3.0, 0.3), tongue: lap * (0.55 + 0.45 * Math.sin(T * 13)), jaw: 0.3 * lap + 0.5 * during(t, 0.15, 0.7, 0.12),
          tail: -0.35, glad: during(t, 6.9, 7.6, 0.1) > 0.5, look: -0.35 * (1 - lap) * (1 - ramp(t, 2.9, 3.35)) + 0.5 * during(t, 6.8, 7.7, 0.25),
        });
        this.dish.group.visible = true;
        this.dish.group.position.set(dx, 0, dz);
        this.dish.group.scale.setScalar(1.15);
        this.dish.water.visible = full > 0.02;
        this.dish.water.position.y = 0.024 + 0.03 * full;
        this.dish.water.scale.setScalar(0.86 + 0.14 * full);
        const ripple = lap > 0.3 ? (T * 1.6) % 1 : -1;
        this.dish.ring.visible = ripple >= 0;
        this.dish.ring.position.set(0.03, 0.056, -0.02);
        this.dish.ring.scale.setScalar(0.6 + 2.2 * Math.max(0, ripple));
        this.dish.ring.material.opacity = 0.8 * (1 - Math.max(0, ripple));
        K(-0.6, 0.42, 0.55);
        const away = ramp(t, 3.0, 3.5);
        armTo(kid, 1, dx - 0.3, 0.44 + 0.1 * pouring, dz - 0.02, 1 - 0.55 * away);
        hold(this.jug, kid, 1, 0.0, -0.1, 0.02);
        this.jug.rotation.z = -1.25 * pouring;
        C.set(dx, 0.05, dz);
        pour(C, pouring);
        twinkle(dx, 0.2, dz + 0.1, 0.24, 0.12, during(t, 1.3, 3.4, 0.3), 4);
        kid.head.rotation.set(0.2, 0.3, 0);
        gaze(kid, 0.5, -0.6);
        blink(kid, lap > 0.4 ? 'laugh' : 'smile');
        break;
      }

      case 'clean': {
        home();
        // The bowl, taken down to be cleaned: cloudy and green. She wipes it, pours in fresh water, and it is clear.
        const S = 1.55, tx = 0.15, tz = 0.4, h = 0.06;
        putTank(tx, tz, S, h);
        const cy = (h - tank.yFoot) * S;
        const wipe = during(t, 1.3, 3.7, 0.3), pouring = during(t, 4.0, 5.5, 0.3);
        const murky = 1 - 0.62 * ramp(t, 1.7, 3.6) - 0.38 * ramp(t, 4.2, 5.4);
        // Clean again: the fish comes to the clear glass to look out, then swims round and round. It stays in its water.
        fishDo({ murky, front: smooth(during(t, 5.5, 7.0, 0.5)) });
        twinkle(tx, cy + 0.02, tz + 0.3, 0.52, 0.44, ramp(t, 5.3, 5.9), 8);
        K(-0.5, 0.4, 0.6);
        // The cloth goes round and round on the glass.
        const R = BOWL.r * S + 0.02, wa = T * 6.5;
        V.set(-0.72 + 0.2 * Math.cos(wa), 0.12 + 0.3 * Math.sin(wa), 0.62).normalize();
        B.set(tx + V.x * R, cy + V.y * R, tz + V.z * R);
        armTo(kid, 1, B.x, B.y, B.z, wipe);
        if (wipe > 0.05) { hold(this.cloth, kid, 1, 0.03, -0.01, 0.04); this.cloth.rotation.y = -0.7; this.cloth.scale.setScalar(1.3); }
        // Then the jug, above the bowl's mouth.
        const lift = during(t, 3.8, 5.8, 0.35);
        armTo(kid, 1, tx - 0.33, cy + tank.yTop * S + 0.2, tz + 0.06, lift);
        if (lift > 0.05 && wipe < 0.05) {
          hold(this.jug, kid, 1, 0.0, -0.08, 0.0);
          this.jug.rotation.z = -1.25 * pouring;
          C.set(tx - 0.02, cy + BOWL.level * S, tz);
          pour(C, pouring);
        }
        const cheer = during(t, 5.9, 99, 0.35);
        kid.arms.forEach((arm, i) => armPose(kid, i, 2.2 + 0.2 * Math.sin(T * 8 + i * 2), 0.25, cheer));
        kid.head.rotation.set(0.12 * (1 - cheer), 0.35, 0);
        gaze(kid, 0.5, -0.3);
        if (t < 1.3) { look(kid, 'open', 'oh'); armPose(kid, 0, 0.5, 0.9, during(t, 0.2, 1.3, 0.2)); } else if (cheer > 0.3) { look(kid, 'happy', 'laugh'); bounce(kid, 0.04, 5); } else blink(kid, 'smile');
        break;
      }

      case 'walk': {
        // Outside: the dog ahead on his lead, his tail high. They walk, and the garden goes by behind them.
        this.grass.visible = true; this.sun.visible = true;
        const far = 0.42 * t;
        this.passing.forEach((thing, i) => {
          const x = 1.75 - (((far + i * 1.3) % 3.9) + 3.9) % 3.9, edge = smooth((1.42 - Math.abs(x)) / 0.3);
          thing.visible = edge > 0.02;
          thing.position.set(x, 0, -0.5 - 0.06 * (i % 2));
          thing.scale.setScalar(Math.max(0.001, edge));
        });
        K(-0.42, 0.36, 1.05);
        stride(kid, (far / 0.36) * Math.PI, 1);
        put(dog, 0.34, 0.45, 1.2, 1.08);
        dogDo({ walk: [(far / 0.42) * TURN, 1], tail: 62, wag: 0.55, ears: 0.2, jaw: 9, brow: 0.6, look: -22 + 6 * Math.sin(T * 0.9) });
        // The lead, from her hand to his collar, hanging a little.
        spot(dog.rig.ring, 0, 0, 0, B);
        armTo(kid, 0, B.x - 0.1, 0.4, B.z, 1);
        hand(kid, 0, A);
        D.copy(A).add(B).multiplyScalar(0.5); D.y -= 0.06;
        stretch(this.lead[0], A, D);
        stretch(this.lead[1], D, B);
        kid.head.rotation.set(0.04, -0.45 + 0.1 * Math.sin(T * 0.8), 0);
        blink(kid, 'laugh');
        break;
      }

      case 'gentle': {
        home();
        // The cat lies by her; she strokes it slowly from its head down its back; its eyes close.
        put(cat, 0.14, 0.52, -0.5, 1.5);
        const calm = ramp(t, 2.2, 2.9);
        const u = ((t - 1.4) / 1.75) % 1, stroking = during(t, 1.3, 99, 0.4);
        const along = u < 0.7 ? smooth(u / 0.7) : 1 - smooth((u - 0.7) / 0.3), lifted = u < 0.7 ? 0 : Math.sin(Math.PI * (u - 0.7) / 0.3);
        catDo({ crouch: 1, tilt: 0.1 * calm * Math.sin(T * 1.1), nod: -0.12 * calm * (1 - along), glad: calm > 0.5, sway: 0.3 * Math.sin(T * 1.2), curl: 0.6, tail: -0.5, lean: 0.05 * calm });
        K(-0.42, 0.38, 0.55);
        sitDown(kid, 1);
        spot(cat.rig.body, 0, 0.74 - 0.2 * along, 0.24 - 0.5 * along, B);
        armTo(kid, 1, B.x, B.y + 0.03 + 0.07 * lifted, B.z, stroking);
        armPose(kid, 0, 0.35, 0.3, 1);
        kid.head.rotation.set(0.12, 0.5, 0.08 * Math.sin(T * 1.1));
        gaze(kid, 0.6, -0.5);
        look(kid, calm > 0.5 ? 'happy' : blinkOf(kid.seed) ? 'shut' : 'open', 'smile');
        spot(cat.rig.head, 0, 0.5, 0, C);
        hearts(C.x + 0.14, C.y - 0.04, C.z, 3.4, 4, 1.05, 0.3);
        break;
      }

      case 'vet': {
        // The dog is poorly. The vet listens to his chest, takes the thermometer, puts a plaster on his paw; he wags again.
        this.floor.visible = true; this.clinic.visible = true;
        this.sign.visible = true;
        this.sign.scale.setScalar(Math.max(0.001, pop(t, 1.9, 0.4)));
        this.vetTable.visible = true;
        this.vetTable.position.set(0.2, 0, 0.44);
        const well = ramp(t, 7.2, 8.0);
        put(dog, 0.18 - 0.06 * ramp(t, 7.3, 8.1), 0.44, 0.95 - 0.6 * ramp(t, 7.3, 8.1), 1, VET_TABLE + 0.01);
        dog.rig.thermo.visible = t < 5.25;
        dog.rig.plaster.visible = t > 6.45;
        dog.rig.plaster.scale.setScalar(Math.max(0.001, pop(t, 6.45, 0.3)));
        dogDo({
          sit: 1 - ramp(t, 7.4, 8.1), ears: -1 + 1.5 * well, tail: -30 + 72 * well, wag: 0.04 + 0.96 * well, brow: -0.9 + 1.7 * well, nod: 17 * (1 - well) - 3 * well, lids: 0.55 + 0.45 * well,
          jaw: 1 + 8 * well, tilt: 7 * (1 - well), look: -36 * (1 - well) - 8 * well, bob: 0.02 * well * Math.abs(Math.sin(T * 5)),
        });
        // The vet comes in at "to the vet", to where her hand reaches his chest.
        spot(dog.rig.body, 0.04, 0.52, 0.44, B);
        const come = ramp(t, 1.7, 2.8);
        if (t < 7 || !this.vetAt) this.vetAt = { x: B.x + 0.37, z: B.z - 0.1 };
        const vx = this.vetAt.x + 0.22 * ramp(t, 7.1, 7.8), vz = this.vetAt.z;
        vet.group.visible = t > 1.55;
        vet.group.scale.setScalar(vet.size * Math.max(0.001, pop(t, 1.55, 0.3)));
        vet.group.position.set(vx + 0.4 * (1 - come), 0, vz - 0.55 * (1 - come));
        vet.group.rotation.y = -0.85;
        if (come < 1) stride(vet, come * 0.68 / 0.4 * Math.PI, during(t, 1.7, 2.8, 0.15));
        const listen = during(t, 3.0, 4.95, 0.35), take = during(t, 4.95, 5.5, 0.2), read = during(t, 5.3, 6.15, 0.25), stick = during(t, 6.05, 7.0, 0.3), bye = during(t, 7.6, 99, 0.4);
        armTo(vet, 0, B.x, B.y, B.z, listen);
        spot(dog.rig.head, 0.2, 0, 0.3, C);
        armTo(vet, 0, C.x, C.y, C.z, take);
        armPose(vet, 0, 1.25, 0.55, read);
        spot(dog.rig.legs[1], 0, -0.25, 0.06, D);
        armTo(vet, 0, D.x, D.y, D.z, stick);
        armPose(vet, 1, 2.45 + 0.3 * Math.sin(T * 7), 0.3, bye);
        vet.body.rotation.x = 0.1 * stick;
        vet.body.rotation.z = -0.03 * listen;
        vet.head.rotation.set(0.15 * Math.max(listen, stick) - 0.1 * read, 0.25 + 0.2 * read, -0.07 * listen + 0.08 * during(t, 4.3, 4.9, 0.15) * Math.sin(T * 9));
        gaze(vet, 0.5, -0.4 * Math.max(listen, stick));
        blink(vet, well > 0.5 || read > 0.5 ? 'laugh' : 'smile');
        if (t > 5.25 && read > 0.05) {
          // She holds the thermometer up and reads it: all is well.
          hold(this.taken, vet, 0, 0, 0.02, 0.02);
          this.taken.rotation.set(0, 0.3, 1.2);
          this.taken.scale.setScalar(0.62);
        }
        if (listen > 0.3) {
          // The round end of the stethoscope is on his chest, under her hand; its tube hangs from her neck.
          vet.piece.visible = false;
          this.piece.visible = true;
          this.piece.position.copy(B);
          this.piece.rotation.set(0, 0.95 + Math.PI, 0);
          spot(vet.body, 0, 0.73, 0.142, D);
          A.copy(D).add(B).multiplyScalar(0.5); A.y -= 0.07;
          stretch(this.tube[0], D, A);
          stretch(this.tube[1], A, B);
        }
        // She stands by him, a hand on his back; worried, then glad.
        K(-0.32, 0.34, 0.6);
        spot(dog.rig.body, 0, 0.74, -0.16, B);
        armTo(kid, 1, B.x, B.y, B.z, 1 - well);
        kid.arms.forEach((arm, i) => armPose(kid, i, 2.2 + 0.2 * Math.sin(T * 8 + i * 2), 0.25, during(t, 8.0, 99, 0.4)));
        kid.head.rotation.set(0.1, 0.4, 0);
        gaze(kid, 0.7, -0.2);
        if (well > 0.5) { look(kid, 'happy', 'laugh'); bounce(kid, 0.04, 5); } else look(kid, blinkOf(kid.seed) ? 'shut' : 'open', t < 2.9 ? 'oh' : 'smile');
        break;
      }

      case 'love': {
        home();
        // She sits with all five round her, and hugs the dog.
        const hug = ramp(t, 0.5, 1.4), bye = during(t, 5.2, 99, 0.4);
        K(0.0, 0.32, 0.38 * hug);
        sitDown(kid, 1);
        put(dog, 0.47, 0.36, -0.3, 1);
        dogDo({ sit: 1, wag: 0.9, tail: 20, look: 6 * hug, tilt: 9 * hug, glad: hug > 0.6, jaw: 7, ears: 0.2 });
        spot(dog.rig.body, 0, 0.8, 0.36, B);
        armTo(kid, 1, B.x + 0.05, B.y + 0.02, B.z + 0.1, hug);
        armTo(kid, 0, B.x - 0.02, B.y - 0.04, B.z + 0.16, hug * (1 - bye));
        armPose(kid, 0, 2.3 + 0.3 * Math.sin(T * 7), 0.3, bye);
        kid.body.rotation.z = -0.1 * hug;
        kid.head.rotation.set(0, 0.15 * hug, -0.22 * hug);
        look(kid, hug > 0.5 ? 'happy' : 'open', hug > 0.5 && bye < 0.5 ? 'smile' : 'laugh');
        put(cat, -0.4, 0.44, 0.3, 1.1);
        catDo({ sit: 1, glad: true, lean: -0.1, tilt: -0.12 + 0.05 * Math.sin(T * 1.4), sway: 0.35 * Math.sin(T * 1.5) });
        put(rabbit, -0.82, 0.5, 0.45, 1.1);
        rabbitDo({ y: 0.16 * Math.max(0, Math.sin(T * 3.1)) * during(t, 2.2, 4.2, 0.3), glad: true, flop: 0.3 * Math.max(0, Math.sin(T * 2.2)) });
        putPerch(-1.4, -0.02, 1.1, 0.74, 0.35);
        parrotDo({ wings: 0.06 + 0.8 * Math.max(0, Math.sin(T * 9)) * during(t, 2.6, 4.4, 0.3), beak: 0.3 * Math.max(0, Math.sin(T * 12)) * during(t, 2.6, 4.4, 0.3) });
        putTank(1.22, 0.02, 1.1, 0.3);
        const L = (t - 3.2) / 0.95, L2 = (t - 6.3) / 0.95;
        fishDo({ leap: L > 0 && L < 1 ? L : L2 > 0 && L2 < 1 ? L2 : -1, high: 0.26 });
        hearts(0.62, 0.98, 0.3, 1.5, 5, 0.9, 0.42);
        break;
      }

      case 'hello':
      default: {
        home();
        // She waves; her pets come to her one by one at "meet some pets".
        K(-0.12, 0.22);
        const hi = during(t, 0.15, 3.3, 0.35), open = during(t, 3.6, 99, 0.5);
        armPose(kid, 1, 2.15 + 0.3 * Math.sin(T * 7), 0.3, hi);
        kid.arms.forEach((arm, i) => armPose(kid, i, 0.85 + 0.06 * Math.sin(T * 2 + i), 0.45, open));
        blink(kid, 'laugh');
        bounce(kid, 0.035, 3.4);
        kid.head.rotation.z = 0.06 * Math.sin(T * 2.2);
        const come = (at) => pop(t, at, 0.4);
        this.house.scale.setScalar(1 + 0.035 * during(t, 5.3, 6.7, 0.4));
        put(dog, -0.74, 0.4, 0.3, come(1.45));
        dogDo({ sit: 1, wag: 0.9, tail: 16, jaw: 8, ears: 0.2 });
        put(cat, 0.3, 0.45, -0.2, 1.1 * come(1.75));
        catDo({ sit: 1 });
        put(rabbit, 0.68, 0.5, -0.3, 1.1 * come(2.05));
        rabbitDo({ y: 0.14 * Math.max(0, Math.sin(T * 3)) * during(t, 6.4, 8.2, 0.3) });
        putPerch(-1.42, 0.0, 1.1 * come(2.35), 0.7, 0.35);
        parrotDo({ wings: 0.06 + 0.7 * during(t, 2.6, 3.4, 0.25) });
        putTank(1.3, 0.1, come(2.65), 0.3);
        fishDo({});
        break;
      }
    }
  },

  remove() { this.el.removeObject3D('mesh'); },
});
