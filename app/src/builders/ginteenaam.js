/**
 * The names of the numbers, one to twenty, on a plain sky page
 * (tools/build/numbernames.js). Nothing else is in the room.
 *
 *   ginteenaam   a child on a low round stand at the side, holding the string
 *                of the balloon of the moment; the balloon, big, with its
 *                number on it; the number's name under it in solid letters;
 *                and the balloons already named, in four rows of five
 *
 * A number's step has three beats, and they follow the voice:
 *
 *   it is said         its balloon floats out of her hand, up to the middle
 *   it is spelled      each letter pops in with a hop as it is named
 *   it is said again   the letters close up into the word, word and balloon
 *                      bounce once, she cheers, the Hindi word comes; then
 *                      the balloon shrinks and joins the others in its place
 *
 * In the first step she floats in under a bunch of balloons, 1 gets its name,
 * and all twenty rise in two rows. In the last a wave runs through the twenty,
 * she jumps, and a few plain balloons drift up at the edges.
 *
 * The plan (`plan`, JSON) says the names, the colours and the second at which
 * each letter is said in each language. Everything moves on the step's own
 * clock (lesson-seconds.js): every headset shows the same moment, and Pause
 * holds it. The child is the soft toy of the festivals and sight words lessons.
 */

import { loadOutlines } from './letter3d.js';
import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.3) => clamp01(Math.min((t - from) / soft, (to - t) / soft));
/** One hump: 0 at `at`, 1 half-way, 0 again `long` seconds later. */
const hump = (t, at, long) => { const u = (t - at) / long; return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u); };
/** Something that pops: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.35) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.22 * Math.sin(Math.PI * u)); };
const lerp = (a, b, k) => a + (b - a) * k;
const ball = (r, across = 16, down = 12) => new THREE.SphereGeometry(r, across, down);

const DOWN = new THREE.Vector3(0, -1, 0);
const V = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Vector3();

/**
 * The language the class is hearing: the folder of the clip the narrator is
 * playing (a headset is told the language only that way), or else the page's
 * own. "Read the word" comes at a different second in each.
 */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

const quiet = (mesh, cast = false) => { mesh.userData.castShadow = cast; mesh.userData.receiveShadow = false; return mesh; };

/** One mesh of plain colours. */
function solid(parts, shadow = true) {
  return quiet(new THREE.Mesh(mergeParts(parts), flatMaterial()), shadow);
}

/** One mesh whose whole colour is its material's: the parts are white, a little darker below. */
function dyed(parts, material) {
  return quiet(new THREE.Mesh(mergeParts(parts.map((p) => ({ color: '#ffffff', shade: [0.8, 1.04], ...p }))), material), true);
}
const dye = (color) => new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });

/** One letter's outline as shapes, `shift` letter sizes along the line. (As letter3d.js turns them: a font's y points down.) */
function glyphShapes(glyph, unitsPerEm, shift) {
  const path = new THREE.ShapePath();
  const s = 1 / unitsPerEm;
  const x = (v) => v * s + shift;
  for (const c of glyph.commands) {
    switch (c[0]) {
      case 'M': path.moveTo(x(c[1]), -c[2] * s); break;
      case 'L': path.lineTo(x(c[1]), -c[2] * s); break;
      case 'Q': path.quadraticCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s); break;
      case 'C': path.bezierCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s, x(c[5]), -c[6] * s); break;
      case 'Z': path.currentPath?.closePath(); break;
      default: break;
    }
  }
  return path.toShapes(false);
}

/** The Devanagari face the cards use too (glyph.js): fetched once. */
let hindiFace = null;
function loadHindi() {
  hindiFace ??= new FontFace('GintiHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load()
    .then((f) => { document.fonts.add(f); })
    .catch(() => {});
  return hindiFace;
}

/** A Hindi word on a white card with round corners, `high` metres tall. The browser's own shaper sets it, so every sign sits where it should. */
function hindiCard(text, high, color) {
  const SIZE = 120, PAD = 56, TALL = 208;
  const canvas = document.createElement('canvas');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, fog: false, toneMapped: false })));
  mesh.visible = false;
  mesh.userData.ready = false;
  loadHindi().then(() => {
    const ctx = canvas.getContext('2d');
    const font = `${SIZE}px "GintiHindi", sans-serif`;
    ctx.font = font;
    canvas.width = Math.ceil(ctx.measureText(text).width + PAD * 2);
    canvas.height = TALL;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.roundRect(2, 2, canvas.width - 4, TALL - 4, 46); ctx.fill();
    ctx.font = font;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = `#${new THREE.Color(color).lerp(new THREE.Color('#1c2233'), 0.35).getHexString()}`;
    ctx.lineWidth = 4; ctx.strokeStyle = ctx.fillStyle; ctx.lineJoin = 'round';
    ctx.fillText(text, PAD, 142); ctx.strokeText(text, PAD, 142);
    texture.needsUpdate = true;
    mesh.userData.high = high;
    mesh.userData.wide = (canvas.width / TALL) * high;
    mesh.userData.ready = true;
  });
  return mesh;
}

/* ------------------------------------------------------------ strings -- */

/** A string of `n` pieces: a ribbon that always faces the front, its points set each frame. */
function strand(n) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * 2 * 3), 3));
  const index = [];
  for (let j = 0; j < n; j += 1) index.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2);
  geometry.setIndex(index);
  const mesh = quiet(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: '#6d7f96', fog: false, toneMapped: false, side: THREE.DoubleSide })));
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.userData.n = n;
  return mesh;
}
/** Hang a string between two places: `low` is how far its middle hangs down. */
function sag(mesh, from, to, low, T) {
  const n = mesh.userData.n, p = mesh.geometry.getAttribute('position'), half = 0.0045;
  const dx = to.x - from.x, dy = to.y - from.y, long = Math.hypot(dx, dy) || 1;
  const nx = (-dy / long) * half, ny = (dx / long) * half;
  for (let j = 0; j <= n; j += 1) {
    const u = j / n, belly = 4 * u * (1 - u);
    const x = from.x + dx * u + 0.012 * belly * Math.sin(T * 2 + u * 6);
    const y = from.y + dy * u - low * belly;
    const z = from.z + (to.z - from.z) * u;
    p.setXYZ(j * 2, x - nx, y - ny, z);
    p.setXYZ(j * 2 + 1, x + nx, y + ny, z);
  }
  p.needsUpdate = true;
  mesh.visible = true;
}

/* ---------------------------------------------------------- the child -- */

const FACE_INK = '#3a2414';

/** A face's pieces, each its own mesh so it can be shown or hidden. `r` is the head's half-width. */
function face(r) {
  const f = {};
  const wide = r * 0.37, y = -r * 0.06, z = r * 0.88;
  const arc = (s, turn, lift = 0) => ({
    geometry: new THREE.TorusGeometry(r * 0.125, r * 0.032, 6, 14, Math.PI),
    matrix: place(s * wide, y + lift, z + r * 0.035, { rz: turn }),
    color: FACE_INK,
  });
  f.open = new THREE.Group();
  f.open.add(solid([-1, 1].map((s) => (
    { geometry: ball(r * 0.2, 16, 12), matrix: place(s * wide, y, z - r * 0.09, { sz: 0.55 }), color: '#ffffff' }
  )), false));
  f.open.userData.middles = solid([-1, 1].flatMap((s) => [
    { geometry: ball(r * 0.125, 14, 10), matrix: place(s * wide * 0.96, y - r * 0.015, z + r * 0.015, { sz: 0.55 }), color: '#22140e' },
    { geometry: ball(r * 0.042, 8, 6), matrix: place(s * wide * 0.96 + r * 0.045, y + r * 0.04, z + r * 0.075), color: '#ffffff' },
  ]), false);
  f.open.add(f.open.userData.middles);
  f.open.userData.reach = r * 0.065;
  // Laughing eyes: two arcs, like little hills. A blink: two short lines.
  f.happy = solid([-1, 1].map((s) => arc(s, 0, -r * 0.05)), false);
  f.shut = solid([-1, 1].map((s) => ({ geometry: new THREE.BoxGeometry(r * 0.26, r * 0.045, r * 0.03), matrix: place(s * wide, y - r * 0.02, z + r * 0.035), color: FACE_INK })), false);
  f.smile = solid([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.034, 6, 20, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.02, { rz: Math.PI }), color: '#8a2a1c' }], false);
  f.laugh = solid([
    { geometry: new THREE.CircleGeometry(r * 0.25, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.02), color: '#6a1814' },
    { geometry: new THREE.CircleGeometry(r * 0.13, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.45, z + r * 0.03, { sy: 0.55 }), color: '#f27a84' },
  ], false);
  f.oh = solid([{ geometry: new THREE.CircleGeometry(r * 0.11, 18), matrix: place(0, y - r * 0.42, z + r * 0.02, { sy: 1.15 }), color: '#6a1814' }], false);
  f.cheeks = solid([-1, 1].map((s) => ({ geometry: ball(r * 0.12, 12, 8), matrix: place(s * wide * 1.72, y - r * 0.27, z - r * 0.17, { sz: 0.4 }), color: '#f2907e' })), false);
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
 * A child, made like a soft toy (the two of the festivals lesson): a big
 * round head with a kind face, a small body and two arms that turn at the
 * shoulder. About 1.05 m tall before `size`.
 * Its group's place is the ground under its feet; it faces the child.
 */
function child({ girl, skin, hair, size, cloth: clothColour, trim: trimColour }) {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const cloth = dye(clothColour), trim = dye(trimColour);

  // Legs and shoes.
  body.add(solid([-1, 1].flatMap((s) => [
    { geometry: new THREE.CapsuleGeometry(0.043, 0.13, 4, 10), matrix: place(s * 0.062, 0.145, 0), color: girl ? skin : '#fff6e6', shade: [0.86, 1.02] },
    { geometry: ball(0.062, 14, 10), matrix: place(s * 0.064, 0.04, 0.028, { sy: 0.62, sz: 1.45 }), color: girl ? '#d4335c' : '#8a5230' },
  ])));

  // Clothes: a frock, or a kurta.
  const top = girl ? [
    { geometry: new THREE.CylinderGeometry(0.092, 0.228, 0.31, 28), matrix: place(0, 0.365, 0) },
    { geometry: new THREE.CylinderGeometry(0.102, 0.092, 0.09, 22), matrix: place(0, 0.553, 0) },
    { geometry: ball(0.104, 18, 10), matrix: place(0, 0.588, 0, { sy: 0.42 }) },
  ] : [
    { geometry: new THREE.CylinderGeometry(0.098, 0.158, 0.37, 24), matrix: place(0, 0.405, 0) },
    { geometry: ball(0.1, 18, 10), matrix: place(0, 0.586, 0, { sy: 0.44 }) },
  ];
  body.add(dyed(top, cloth));
  const edge = girl ? [
    { geometry: new THREE.CylinderGeometry(0.222, 0.232, 0.045, 28, 1, true), matrix: place(0, 0.232, 0) },
    { geometry: new THREE.CylinderGeometry(0.097, 0.097, 0.03, 22, 1, true), matrix: place(0, 0.515, 0) },
  ] : [
    { geometry: new THREE.CylinderGeometry(0.155, 0.161, 0.04, 24, 1, true), matrix: place(0, 0.24, 0) },
    { geometry: new THREE.BoxGeometry(0.026, 0.17, 0.012), matrix: place(0, 0.5, 0.113, { rx: -0.16 }) },
    ...[0, 1, 2].map((i) => ({ geometry: ball(0.013, 8, 6), matrix: place(0, 0.45 + i * 0.05, 0.127 - i * 0.008) })),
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
    { geometry: ball(R, 36, 26), matrix: place(0, 0, 0, { sy: 0.96, sz: 0.95 }), color: skin, shade: [0.86, 1.06] },
    ...[-1, 1].map((s) => ({ geometry: ball(0.042, 12, 8), matrix: place(s * 0.196, -0.015, 0, { sx: 0.6 }), color: skin })),
    { geometry: new THREE.CylinderGeometry(0.05, 0.055, 0.07, 12), matrix: place(0, -hy + 0.01, 0), color: skin, shade: [0.8, 0.9] },
  ]));
  const locks = [
    // The hair: a cap over the top and the back of the head, tipped back so the forehead shows.
    { geometry: new THREE.SphereGeometry(R * 1.035, 30, 14, 0, Math.PI * 2, 0, Math.PI * 0.53), matrix: place(0, 0, -0.004, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: hair, shade: [0.9, 1.55] },
  ];
  if (girl) {
    // A parting, two bunches high at the sides, a red ribbon on each.
    for (const s of [-1, 1]) {
      locks.push({ geometry: ball(0.075, 14, 10), matrix: place(s * 0.085, 0.115, 0.118, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }), color: hair, shade: [0.95, 1.5] });
      locks.push({ geometry: ball(0.082, 16, 12), matrix: place(s * 0.232, 0.085, -0.03, { sy: 1.25, rz: s * 0.42 }), color: hair, shade: [0.85, 1.5] });
      locks.push({ geometry: ball(0.036, 10, 8), matrix: place(s * 0.178, 0.132, -0.02, { sx: 0.7 }), color: '#ff3b5c' });
      locks.push({ geometry: new THREE.ConeGeometry(0.03, 0.07, 8), matrix: place(s * 0.17, 0.178, -0.02, { rz: s * 0.5 }), color: '#ff3b5c' });
      locks.push({ geometry: new THREE.ConeGeometry(0.03, 0.07, 8), matrix: place(s * 0.21, 0.165, -0.02, { rz: -s * 0.9 }), color: '#ff3b5c' });
    }
  } else {
    // Short hair, brushed to one side, a tuft at the crown.
    locks.push({ geometry: ball(0.1, 16, 10), matrix: place(-0.035, 0.125, 0.105, { sx: 1.5, sy: 0.55, sz: 0.55, rz: 0.22 }), color: hair, shade: [0.95, 1.5] });
    locks.push({ geometry: new THREE.ConeGeometry(0.035, 0.08, 8), matrix: place(0.03, 0.205, -0.02, { rz: -0.5 }), color: hair, shade: [1, 1.5] });
  }
  skull.add(solid(locks));
  const f = face(R);
  Object.values(f).forEach((m) => skull.add(m));

  // Arms: a sleeve, a forearm and a hand, turning at the shoulder.
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.118, 0.558, 0);
    shoulder.add(dyed([{ geometry: new THREE.CapsuleGeometry(0.044, 0.07, 4, 10), matrix: place(0, -0.05, 0) }], cloth));
    shoulder.add(solid([
      { geometry: new THREE.CapsuleGeometry(0.034, 0.15, 4, 10), matrix: place(0, -0.175, 0), color: skin, shade: [0.9, 1.02] },
      { geometry: ball(0.047, 12, 10), matrix: place(0, -0.285, 0), color: skin },
    ]));
    body.add(shoulder);
    return shoulder;
  });

  const who = { group: g, body, head, face: f, arms, size };
  look(who, 'open', 'smile');
  return who;
}

/** A child at rest: standing, facing the child, arms down. Each act then moves what it needs. */
function rest(who) {
  who.group.rotation.set(0, 0, 0);
  who.group.scale.setScalar(who.size);
  who.group.visible = false;
  who.body.position.set(0, 0, 0);
  who.body.rotation.set(0, 0, 0);
  who.body.scale.set(1, 1, 1);
  who.head.rotation.set(0, 0, 0);
  who.arms.forEach((a, i) => { a.rotation.set(0, 0, (i ? 1 : -1) * 0.22); });
  gaze(who, 0, 0);
  look(who, 'open', 'smile');
}
/** An arm lifted out to the side by `out` (0 down, 1.57 level, 3 up), the hand brought `forward` towards the child. */
function armPose(who, i, out, forward = 0) {
  V.set((i ? 1 : -1) * Math.sin(out), -Math.cos(out), forward).normalize();
  who.arms[i].quaternion.setFromUnitVectors(DOWN, V);
}

/* ---------------------------------------------------------- the balloons -- */

const DARK = new THREE.Color('#1c2233');

/** A balloon 1 tall, its middle at the middle: round above, drawn in to the knot below. A little flat from front to back, so a number sits close on it. */
function balloonShape(across = 32, down = 22) {
  const geometry = new THREE.SphereGeometry(0.5, across, down);
  const p = geometry.getAttribute('position');
  for (let i = 0; i < p.count; i += 1) {
    const y = p.getY(i) * 2;
    const low = Math.max(0, -y);
    const wide = 0.86 * (1 - 0.2 * low * low) ;
    p.setXYZ(i, p.getX(i) * wide, p.getY(i) * (y < 0 ? 1.02 : 0.96), p.getZ(i) * wide * 0.62);
  }
  geometry.computeVertexNormals();
  return geometry;
}
/** How far the front of a balloon 1 tall is from its middle. */
const FRONT = 0.5 * 0.86 * 0.62;

/** A number in solid white figures on a dark side, 1 = the height of a figure, its middle at the middle, its back at z = 0. One mesh, one material. */
function figures(font, text) {
  const { unitsPerEm, glyphs } = font;
  const shapes = [];
  let pen = 0;
  for (const char of text) {
    const glyph = glyphs[char];
    shapes.push(...glyphShapes(glyph, unitsPerEm, pen));
    pen += glyph.advance / unitsPerEm + 0.02;
  }
  const geometry = new THREE.ExtrudeGeometry(shapes, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.03, bevelSegments: 2, curveSegments: 8 });
  geometry.computeBoundingBox();
  const b = geometry.boundingBox, tall = b.max.y - b.min.y;
  geometry.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -b.min.z);
  geometry.scale(1 / tall, 1 / tall, 1 / tall);
  return { geometry, wide: (b.max.x - b.min.x) / tall };
}

/** One letter of a name, in letter sizes: its middle at x = 0, standing on y = 0, its back at z = 0. */
function letterShape(font, char) {
  const geometry = new THREE.ExtrudeGeometry(glyphShapes(font.glyphs[char], font.unitsPerEm, 0), {
    depth: 0.07, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 3, curveSegments: 10,
  });
  geometry.computeBoundingBox();
  const b = geometry.boundingBox;
  geometry.translate(-(b.min.x + b.max.x) / 2, 0, -b.min.z);
  geometry.userData = { wide: b.max.x - b.min.x };
  return geometry;
}

/* ---------------------------------------------------------- where things are -- */

/**
 * Places are written as they are seen: across and down a picture 1280 by 720
 * whose middle is the child's eye level, and how far off they are. `far` is
 * metres; the eye is 1.25 m up, and a metre one metre off is 437 across.
 */
const FOCAL = 437, EYE = 1.25;
const spot = (px, py, far) => ({ x: ((px - 640) / FOCAL) * far, y: EYE - ((py - 360) / FOCAL) * far, z: -far });
const metres = (px, far) => (px / FOCAL) * far;

const FAR = 2.4;
/** The balloon of the moment: its middle and its height. */
const BIG = { ...spot(600, 232, FAR + 0.1), tall: metres(246, FAR + 0.1) };
/** The name: its middle, the line it stands on, the height of its letters. Every name has the same letters. */
const NAME = { ...spot(600, 482, FAR), em: metres(64, FAR) / 0.714, close: 0.12, wide: 0.34, most: 6.15 };
/** The Hindi word: the middle of its card. */
const CARD = { ...spot(600, 533, FAR), high: metres(62, FAR) };
/** The balloons already named: four rows of five at the side, 1 to 20 as we read. */
const wall = (j) => ({ ...spot(782 + (j % 5) * 64, 136 + Math.floor(j / 5) * 74, FAR), tall: metres(62, FAR) });
/** All twenty at once: two rows of ten. */
const rows = (j) => ({ ...spot(392 + (j % 10) * 74, 232 + Math.floor(j / 10) * 128, FAR), tall: metres(76, FAR) });
/** The child on the stand. */
const STAND = { r: 0.37, deep: 0.5, high: 0.42 };
const KID = { ...spot(214, 516, 2.15), size: 1.13, turn: 0.42 };

AFRAME.registerComponent('ginteenaam', {
  schema: {
    /** JSON: the twenty numbers, their names and colours, and when each thing is said (tools/build/numbernames.js). */
    plan: { type: 'string', default: '{}' },
  },

  init() {
    this.plan = JSON.parse(this.data.plan || '{}');
    const root = new THREE.Group();
    this.root = root;
    this.el.setObject3D('mesh', root);

    // The stand: low and round, a pale top, a warm side.
    const table = solid([
      { geometry: new THREE.CylinderGeometry(STAND.r, STAND.r, 0.05, 48), matrix: place(0, -0.025, 0), color: '#fffaf0' },
      { geometry: new THREE.CylinderGeometry(STAND.r * 0.98, STAND.r * 0.95, STAND.high, 48, 1, true), matrix: place(0, -0.05 - STAND.high / 2, 0), color: '#f7a98a', shade: [0.82, 1.02] },
    ], false);
    table.userData.receiveShadow = true;
    // Shallow from front to back: a deep round this far to the side looks tipped over.
    table.scale.z = STAND.deep;
    table.position.set(KID.x, KID.y, KID.z);
    root.add(table);

    this.girl = child({ girl: true, skin: '#dba274', hair: '#2a1710', size: KID.size, cloth: '#ffc52e', trim: '#f0562a' });
    root.add(this.girl.group);

    // The strings: one to the balloon of the moment, six for the bunch.
    this.string = strand(28);
    this.strings = Array.from({ length: 6 }, () => strand(12));
    root.add(this.string, ...this.strings);

    this.ready = false;
    loadOutlines().then((font) => { this.make(font); this.ready = true; }).catch((e) => console.warn('[ginteenaam]', e));
  },

  /** The balloons, the letters and the cards: they wait for the outlines. */
  make(font) {
    const { plan, root } = this;
    const shape = balloonShape();
    const knot = new THREE.ConeGeometry(0.042, 0.06, 14);
    knot.translate(0, -0.525, 0);
    const gleam = new THREE.CircleGeometry(1, 24);
    this.gleam = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.42, depthWrite: false, fog: false, toneMapped: false });
    const white = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.28, roughness: 0.5 });

    const balloon = (color, number) => {
      const group = new THREE.Group();
      const skin = new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.25, emissive: new THREE.Color(color), emissiveIntensity: 0.16 });
      group.add(quiet(new THREE.Mesh(shape, skin)), quiet(new THREE.Mesh(knot, skin)));
      // A soft window of light, high on the left shoulder.
      const g = quiet(new THREE.Mesh(gleam, this.gleam));
      g.position.set(-0.2, 0.25, 0.195);
      g.rotation.set(-0.45, -0.4, -0.55);
      g.scale.set(0.036, 0.066, 1);
      group.add(g);
      let label = null;
      if (number) {
        const f = figures(font, String(number));
        const side = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).lerp(DARK, 0.55), roughness: 0.6 });
        label = quiet(new THREE.Mesh(f.geometry, [white, side]));
        // One figure is half the balloon tall; two are as big as its width lets them be.
        label.userData.size = Math.min(0.5, 0.56 / f.wide);
        label.userData.most = Math.min(0.54, 0.64 / f.wide);
        group.add(label);
      }
      group.visible = false;
      root.add(group);
      return { group, label, color };
    };
    this.balloons = plan.numbers.map((n, i) => balloon(n.color, i + 1));
    const c = plan.numbers.map((n) => n.color);
    this.bunch = [c[1], c[3], c[5], c[2], c[4], c[0]].map((k) => balloon(k));

    // The letters: one shape for each letter there is, nine places to put them.
    this.shapes = {};
    for (const n of plan.numbers) for (const char of n.name) this.shapes[char] ??= letterShape(font, char);
    this.face = new THREE.MeshPhysicalMaterial({ roughness: 0.36, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.3 });
    this.side = new THREE.MeshStandardMaterial({ roughness: 0.55 });
    this.letters = Array.from({ length: 9 }, () => {
      const m = quiet(new THREE.Mesh(this.shapes.E, [this.face, this.side]));
      m.visible = false;
      root.add(m);
      return m;
    });
    this.names = plan.numbers.map((n) => {
      const chars = [...n.name], w = chars.map((ch) => this.shapes[ch].userData.wide);
      const bare = w.reduce((a, b) => a + b, 0);
      const set = (gap) => {
        let pen = -(bare + gap * (w.length - 1)) / 2;
        return w.map((v) => { const x = pen + v / 2; pen += v + gap; return x; });
      };
      const gap = NAME.close;
      return { chars, shut: set(gap), open: set(Math.max(gap, Math.min(NAME.wide, (NAME.most - bare) / (w.length - 1)))) };
    });
    this.cards = plan.numbers.map((n) => {
      const m = hindiCard(n.hindi, CARD.high, n.color);
      m.position.set(CARD.x, CARD.y, CARD.z);
      root.add(m);
      return m;
    });
  },

  /** Put a balloon somewhere: `tall` is its height in metres, `lean` a tilt. Its number is a little bigger on a small balloon. */
  put(b, x, y, z, tall, lean = 0, puff = 0) {
    b.group.visible = tall > 0.012;
    b.group.position.set(x, y, z);
    b.group.rotation.set(0, 0, lean);
    b.group.scale.set(tall * (1 + puff), tall * (1 - puff * 0.6), tall);
    if (b.label) {
      const small = clamp01((BIG.tall - tall) / (BIG.tall * 0.6));
      const s = lerp(b.label.userData.size, b.label.userData.most, small);
      b.label.scale.setScalar(s);
      // It stands a little in front of the balloon, so it is set on the line from the eye to the
      // balloon's middle: from where the child sits it is in the middle of every balloon, near or at the side.
      const front = FRONT - 0.03, mid = front + 0.05;
      b.label.position.set((x / z) * mid, ((y - EYE) / z) * mid + 0.025, front);
    }
  },

  /** Write number `j`'s name: `when` is the second each letter is said, `shut` when they close up. */
  write(j, t, when, shut, hop = 0, leave = 0) {
    const n = this.names[j], color = this.plan.numbers[j].color;
    this.face.color.set(color).lerp(DARK, 0.24);
    this.side.color.set(color).lerp(DARK, 0.5);
    const k = smooth((t - shut) / 0.32);
    n.chars.forEach((char, i) => {
      const m = this.letters[i];
      const at = when[i] - 0.07;
      const s = pop(t, at, 0.26) * (1 - leave);
      m.visible = s > 0.01;
      if (!m.visible) return;
      m.geometry = this.shapes[char];
      const jump = 0.085 * hump(t, at + 0.05, 0.36);
      m.position.set(NAME.x + lerp(n.open[i], n.shut[i], k) * NAME.em, NAME.y + jump + 0.07 * hop, NAME.z + 0.05 * hop);
      m.scale.setScalar(NAME.em * s * (1 + 0.05 * hop));
    });
  },

  tick() {
    if (!this.ready || !showing(this.el)) return;
    const n = Math.max(0, Math.min(21, stepNumber() - 1));
    const t = stepSeconds(), T = lessonSeconds();
    const lang = spoken();
    const at = this.plan.when[n][lang] ?? this.plan.when[n].en;
    const long = this.plan.long[n];

    rest(this.girl);
    const g = this.girl.group;
    g.visible = true;
    g.position.set(KID.x, KID.y, KID.z);
    g.rotation.y = KID.turn;
    for (const b of [...this.balloons, ...this.bunch]) b.group.visible = false;
    for (const m of [...this.letters, ...this.cards, this.string, ...this.strings]) m.visible = false;

    if (n === 0) this.hello(t, T, at, long);
    else if (n === 21) this.bye(t, T, at, long);
    else this.number(n - 1, t, T, at, long);
  },

  /** Where her hand `i` is now, in the scene. */
  hand(i, to) {
    this.root.updateMatrixWorld(true);
    this.girl.arms[i].localToWorld(to.set(0, -0.3, 0));
    return this.root.worldToLocal(to);
  },
  blink(T, mouth = 'smile') { look(this.girl, (T + 1.3) % 3.6 < 0.13 ? 'shut' : 'open', mouth); },

  /** One number: it is said, it is spelled, it is said again; then its balloon goes to the others. */
  number(j, t, T, at, long) {
    const girl = this.girl;
    const letters = at.slice(1, 1 + this.names[j].chars.length);
    const again = at[1 + letters.length], last = at[2 + letters.length];
    const cheer = again + 0.12;
    // The balloon stays till the last word is said, and is in its place before the step ends.
    const go = Math.min(long - 1.3, Math.max(long - 1.75, (last ?? again) + 0.6)), land = Math.min(go + 1, long - 0.45);

    for (let i = 0; i < j; i += 1) this.rest(i, wall(i), T);

    // The balloon: out of her hand, up to the middle, growing all the way.
    const b = this.balloons[j];
    const up = 1 - (1 - clamp01(t / 0.75)) ** 3;
    const gone = smooth((t - go) / (land - go));
    const hop = hump(t, cheer, 0.55), said = hump(t, at[0] + 0.3, 0.45);
    const home = wall(j);

    // She holds the string, looks up at the number, watches each letter, and cheers.
    const free = ramp(t, go - 0.05, go + 0.25);
    const glad = during(t, cheer, go + 1.4, 0.2);
    armPose(girl, 1, 2.0 + 0.05 * Math.sin(T * 2) + 0.5 * free, 0.3);
    const spell = during(t, letters[0] - 0.1, again, 0.2);
    armPose(girl, 0, 0.35 + glad * (2.2 + 0.3 * Math.sin(T * 9)), 0.12);
    girl.head.rotation.set(lerp(-0.12, 0.06, spell) - 0.06 * glad, 0.32, 0.05 * Math.sin(T * 1.7));
    gaze(girl, 0.9, lerp(0.7, -0.4, spell));
    if (glad > 0.5) { look(girl, 'happy', 'laugh'); girl.group.position.y += 0.07 * Math.abs(Math.sin((t - cheer) * 5.4)); } else {
      const talking = letters.some((s) => t > s - 0.03 && t < s + 0.17) || said > 0.15;
      this.blink(T, talking ? 'laugh' : 'smile');
    }

    const hand = this.hand(1, P);
    const sway = 0.02 * Math.sin(T * 1.5);
    const x = lerp(lerp(hand.x, BIG.x, up), home.x, gone) + sway * (1 - gone);
    const y = lerp(lerp(hand.y + 0.1, BIG.y, up), home.y, gone) + 0.1 * Math.sin(Math.PI * gone) + 0.1 * hop + 0.015 * Math.sin(T * 2.1) * (1 - gone);
    const z = lerp(lerp(hand.z, BIG.z, up), home.z + 0.1 * (1 - gone), gone);
    const tall = lerp(lerp(0.12, BIG.tall, up) * (1 + 0.05 * hop + 0.05 * said), home.tall, gone) * (1 + 0.18 * hump(t, land, 0.35));
    this.put(b, x, y, z, tall, -0.8 * sway - 0.1 * (1 - up), 0.05 * Math.sin((t - cheer) * 14) * hop);

    // Its string: to her hand; let go, it is drawn up after the balloon.
    if (free < 1) {
      Q.set(x, y - tall * 0.545, z);
      V.copy(hand).lerp(Q, free);
      sag(this.string, V, Q, 0.035 * up * (1 - free), T);
    }

    this.write(j, t, letters, again - 0.2, hop);

    const c = this.cards[j];
    const k = pop(t, last ?? again + 0.55, 0.3);
    if (k > 0.01 && c.userData.ready) { c.visible = true; c.scale.set(c.userData.wide * k, c.userData.high * k, 1); }
  },

  /** A balloon at rest in its place, breathing a little. `lift` raises it, `more` makes it bigger. */
  rest(i, p, T, lift = 0, more = 0) {
    this.put(this.balloons[i], p.x, p.y + 0.008 * Math.sin(T * 1.8 + i * 0.7) + lift, p.z + 0.12 * more, p.tall * (1 + more), 0.04 * Math.sin(T * 1.3 + i));
  },

  /** The bunch in her hand: `k` how big it is. */
  hold(T, k, i = 1) {
    const hand = this.hand(i, P).clone();
    [[-0.2, 0.62], [0.2, 0.66], [0, 0.8], [-0.12, 0.42], [0.14, 0.44], [0.02, 0.58]].forEach(([dx, dy], q) => {
      const x = hand.x + dx + 0.015 * Math.sin(T * 1.7 + q), y = hand.y + dy + 0.012 * Math.sin(T * 2.3 + q * 2), z = hand.z - 0.1 + q * 0.03;
      this.put(this.bunch[q], x, y, z, 0.3 * k, -dx * 0.6);
      if (k > 0.05) sag(this.strings[q], hand, Q.set(x, y - 0.16 * k, z), 0, T);
    });
  },

  /** The first step: she floats in under a bunch of balloons; 1 and its name; then all twenty rise. */
  hello(t, T, at, long) {
    const girl = this.girl;
    const [every, name, from, to] = at;
    const down = 1 - (1 - clamp01(t / 1.15)) ** 2;
    const g = girl.group;
    g.position.y += 0.75 * (1 - down);
    g.position.x -= 0.35 * (1 - down);
    g.rotation.z = 0.12 * Math.sin(t * 4) * (1 - down);
    const wave = during(t, 0.5, every + 0.3, 0.25);
    const rise = during(t, from, long + 9, 0.3);
    armPose(girl, 0, 2.55 + 0.04 * Math.sin(T * 2), 0.15);
    armPose(girl, 1, 0.4 + wave * (2 + 0.35 * Math.sin(T * 9)) + (1 - wave) * during(t, every, 99, 0.3) * lerp(1.35, 0.6, rise), 0.3);
    girl.head.rotation.set(-0.1, lerp(0, 0.32, during(t, every, 99, 0.3)), 0.05 * Math.sin(T * 1.7));
    gaze(girl, during(t, every, 99, 0.3) * 0.9, 0.4);
    if (rise > 0.5 && t < to + 1.6) { look(girl, 'happy', 'laugh'); g.position.y += 0.06 * Math.abs(Math.sin(T * 5)); } else this.blink(T, 'laugh');
    this.hold(T, 1, 0);

    // One balloon goes to the middle with 1 on it, and gets its name.
    const up = 1 - (1 - clamp01((t - every) / 0.7)) ** 3;
    const start = this.hand(0, P);
    const back = smooth((t - from + 0.55) / 0.6);
    const h = rows(0);
    if (up > 0) {
      const hop = hump(t, name, 0.5);
      this.put(this.balloons[0],
        lerp(lerp(start.x + 0.1, BIG.x, up), h.x, back), lerp(lerp(start.y + 0.5, BIG.y, up), h.y, back) + 0.08 * hop + this.ripple(0, t, to + 1, long),
        lerp(BIG.z, h.z, back), lerp(lerp(0.2, BIG.tall, up), h.tall, back) * (1 + 0.05 * hop));
      if (back < 1) this.write(0, t, [name - 0.05, name + 0.03, name + 0.11], name - 1, hop, back);
    }
    // From one to twenty: they come up from below, one after another, into two rows.
    const gap = Math.max(0.07, (to + 0.35 - from) / 19);
    for (let i = 1; i < 20; i += 1) {
      const u = 1 - (1 - clamp01((t - from - i * gap) / 0.6)) ** 3;
      if (u <= 0) continue;
      const p = rows(i);
      this.rest(i, { ...p, y: p.y - 0.75 * (1 - u), tall: p.tall * u }, T, this.ripple(i, t, to + 1.3, long));
    }
  },

  /** A wave that runs through the twenty, over and over, from second `since`. */
  ripple(i, t, since, until) {
    if (t < since || until - t < 0) return 0;
    const u = (t - since) % 3.2;
    return 0.09 * hump(u, i * 0.11, 0.5);
  },

  /** The last step: all twenty, a wave from 1 to 20, she jumps, a few balloons drift up. */
  bye(t, T, at, long) {
    const girl = this.girl;
    const [from, to] = at;
    const k = smooth(t / 0.7);
    const span = Math.max(1.5, to - from + 0.5);
    for (let i = 0; i < 20; i += 1) {
      const a = wall(i), b = rows(i);
      const first = hump(t, from + (i / 19) * span, 0.5);
      const more = Math.max(first, t > from + span + 1 ? hump((t - from - span - 1) % 3, i * 0.1, 0.45) : 0);
      this.rest(i, { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: b.z, tall: lerp(a.tall, b.tall, k) }, T, 0.1 * more, 0.12 * more);
    }
    // She jumps for joy.
    const v = (t % 0.95) / 0.95, air = Math.sin(Math.PI * clamp01((v - 0.15) / 0.7));
    girl.body.scale.y = 1 - 0.09 * during(v, -0.1, 0.17, 0.1);
    girl.group.position.y += 0.24 * Math.max(0, air);
    armPose(girl, 0, 2.5 + 0.25 * Math.sin(T * 8), 0.12);
    armPose(girl, 1, 2.5 + 0.25 * Math.sin(T * 8 + 1), 0.12);
    girl.head.rotation.set(-0.08, 0.15, 0);
    look(girl, 'happy', 'laugh');
    // Plain balloons drift up at the edges, behind everything.
    this.bunch.forEach((b, q) => {
      const u = (t - 0.5 - q * 0.75) / 4.2;
      if (u <= 0 || u >= 1) return;
      const p = spot([1165, 62, 1225, 1195, 40, 1150][q] + 14 * Math.sin(T * 1.4 + q), lerp(600, -80, u), 2.9);
      this.put(b, p.x, p.y, p.z, 0.42, 0.06 * Math.sin(T * 1.4 + q));
    });
  },

  remove() { this.el.removeObject3D('mesh'); },
});
