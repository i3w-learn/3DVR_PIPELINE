/**
 * Sight words on a plain page (tools/build/sightwords.js). Nothing else is in
 * the room.
 *
 *   sightplay   a low round stand close to the child, two children, and for
 *               each of the ten words: its sentence written over the stand,
 *               a small picture of the sentence acted on the stand, the word
 *               itself lifted out of the sentence and grown big, and a place
 *               for it on the word wall at the sides
 *
 * A word's step has two beats, and they follow the voice:
 *
 *   the sentence   "The ball is red." is written in one line, dark, with the
 *                  step's word in its own bright colour, and the picture is
 *                  acted under it (a red ball bounces in)
 *   the word       at "Read the word:" the coloured word lifts out of the
 *                  line with a few sparks, comes to the front and grows big,
 *                  a pale round of light behind it; the line and the picture
 *                  go pale. It hops once as the voice says it. Then it
 *                  shrinks to a tag and takes its place on the wall.
 *
 * The first step lets ten little tags out like fireflies (they come, go, and
 * come again) and settles them in a row. The last sets the ten tags out in
 * two rows of five, and each lights and hops as it is read.
 *
 * Every letter is the app's own solid letter outline (lib/fonts/letters-3d.json):
 * flat in the sentence, solid in the big word and on the tags, so the word a
 * child reads in the line is the very shape that comes out of it. The Hindi
 * meaning under the line is drawn by the browser's text shaper (the solid
 * letters have no Hindi vowel signs).
 *
 * The plan (`plan`, JSON) says the words, their colours and sentences, and
 * for each language the second of each step at which "Read the word" starts
 * and the word itself is said.
 *
 * Everything moves on the step's own clock (lesson-seconds.js): every headset
 * shows the same moment, and Pause holds it. Nothing here remembers anything
 * from frame to frame.
 */

import { loadOutlines } from './letter3d.js';
import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const DEG = Math.PI / 180;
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
/** A number between 0 and 1 that is always the same for the same `i`. */
const rnd = (i, salt = 0) => { const n = Math.sin(i * 127.1 + salt * 311.7 + 0.37) * 43758.5453; return n - Math.floor(n); };
const lerp = (a, b, k) => a + (b - a) * k;
const ball = (r, across = 16, down = 12) => new THREE.SphereGeometry(r, across, down);
const mix = (a, b, t) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;

const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
const V = new THREE.Vector3(), W = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Vector3();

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

let plainStuff = null;
/** One mesh of plain colours that no light changes: a tag's white plate stays white whichever way it is turned. */
function plain(parts) {
  plainStuff ??= new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, side: THREE.DoubleSide });
  return quiet(new THREE.Mesh(mergeParts(parts), plainStuff));
}

/** One mesh of one flat colour that no light changes: ink, a ribbon, a string. */
function bright(geometry, color, more = {}) {
  return quiet(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false, side: THREE.DoubleSide, ...more })));
}

/** A round limb from one point to another: a tube with a ball at each end. */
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

/* ------------------------------------------------------- soft pictures -- */

function drawn(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

let dotMap = null;
/** A soft round dot, full in the middle and gone at the rim. */
const softDot = () => (dotMap ??= drawn(128, (ctx, s) => {
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.6)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.16)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
}));

let roundMap = null;
/** The round of light: whole out to two thirds, then gone softly. */
const softRound = () => (roundMap ??= drawn(256, (ctx, s) => {
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.66, 'rgba(255,255,255,1)');
  g.addColorStop(0.86, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
}));

let sparkMap = null;
/** A little four-pointed spark. */
const sparkDot = () => (sparkMap ??= drawn(96, (ctx, s) => {
  ctx.translate(s / 2, s / 2);
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2, d = i % 2 ? s * 0.085 : s * 0.47;
    ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
}));

function sprite(map, color) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  quiet(s);
  s.visible = false;
  return s;
}

/* ------------------------------------------------------------ letters -- */

/** Room between words and between letters, as parts of the letter size. */
const SPACE = 0.34, TRACK = 0.03;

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

/**
 * Set a line: its words, each with its outlines and where it starts and ends,
 * in letter sizes from the start of the line. The font has no full stop: it
 * is a round dot on the line.
 */
function setLine(font, text) {
  const { unitsPerEm, glyphs } = font;
  const words = [];
  let pen = 0, word = null;
  for (const char of [...text]) {
    if (char === ' ') { word = null; pen += SPACE; continue; }
    if (!word) { word = { text: '', from: pen, to: pen, shapes: [] }; words.push(word); }
    if (char === '.') {
      const dot = new THREE.Shape();
      dot.absarc(pen + 0.085, 0.068, 0.068, 0, Math.PI * 2, false);
      word.shapes.push(dot);
      pen += 0.19 + TRACK;
    } else {
      const glyph = glyphs[char];
      if (!glyph) { console.warn(`[sightplay] no outline for "${char}"`); continue; }
      word.shapes.push(...glyphShapes(glyph, unitsPerEm, pen));
      pen += glyph.advance / unitsPerEm + TRACK;
    }
    word.text += char;
    word.to = pen - TRACK;
  }
  return { words, wide: pen - TRACK };
}

/**
 * Flat letters, in letter sizes, with x = 0 at `middle`. The outlines are a
 * book's thin ones; a child across a room needs them a little heavier, so
 * each is drawn with a sloped edge `heavy` wide all round it. In one flat
 * colour the edge cannot be told from the letter, and the letter is bolder.
 */
function flatLetters(shapes, middle, heavy = 0.013) {
  const geometry = new THREE.ExtrudeGeometry(shapes, { depth: 0.002, bevelEnabled: true, bevelThickness: 0.002, bevelSize: heavy, bevelSegments: 1, curveSegments: 8 });
  geometry.translate(-middle, 0, 0);
  return geometry;
}

/**
 * A word in solid letters, in letter sizes, its middle at the middle of the
 * mesh. `userData` says how wide and high it is and how far its middle is
 * above the line the letters stand on.
 */
function solidWord(font, text, { depth = 0.2, curve = 10, round = 3 } = {}) {
  const { words } = setLine(font, text);
  const geometry = new THREE.ExtrudeGeometry(words[0].shapes, {
    depth, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: round, curveSegments: curve,
  });
  geometry.computeBoundingBox();
  const b = geometry.boundingBox;
  const mid = (b.min.y + b.max.y) / 2;
  geometry.translate(-(b.min.x + b.max.x) / 2, -mid, -(b.min.z + b.max.z) / 2);
  geometry.userData = { wide: b.max.x - b.min.x, high: b.max.y - b.min.y, mid };
  return geometry;
}

function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}

/** The Devanagari face the cards use too (glyph.js): fetched once. */
let hindiFace = null;
function loadHindi() {
  hindiFace ??= new FontFace('SightHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load()
    .then((f) => { document.fonts.add(f); })
    .catch(() => {});
  return hindiFace;
}

/**
 * One small line of Hindi, standing up and facing the child: `tall` is the
 * height of a letter's body in metres. The browser's own shaper sets it, so
 * every vowel sign sits where it should.
 */
function hindiLine(text, tall, color) {
  const SIZE = 120, PAD = 30;
  const canvas = document.createElement('canvas');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, fog: false, toneMapped: false })));
  mesh.visible = false;
  mesh.userData.ready = false;
  loadHindi().then(() => {
    const ctx = canvas.getContext('2d');
    const font = `${SIZE}px "SightHindi", sans-serif`;
    ctx.font = font;
    canvas.width = Math.ceil(ctx.measureText(text).width + PAD * 2);
    canvas.height = Math.ceil(SIZE * 1.8);
    ctx.font = font;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = color;
    ctx.fillText(text, PAD, SIZE * 1.22);
    texture.needsUpdate = true;
    // A letter's body (the part under the top line) is about 0.62 of the font size.
    const metre = tall / (SIZE * 0.62);
    mesh.userData.wide = canvas.width * metre;
    mesh.userData.high = canvas.height * metre;
    mesh.scale.set(mesh.userData.wide, mesh.userData.high, 1);
    mesh.userData.ready = true;
  });
  return mesh;
}

/* ---------------------------------------------------------- the children -- */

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
 * round head with a kind face, a small body, two arms that turn at the
 * shoulder, and a school bag for the back. About 1.05 m tall before `size`.
 * Its group's place is the ground under its feet; it faces the child.
 */
function child({ girl, skin, hair, size, cloth: clothColour, trim: trimColour, bag }) {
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

  // The school bag on the back: shown only on the way to school.
  const pack = solid([
    { geometry: new THREE.BoxGeometry(0.2, 0.22, 0.1), matrix: place(0, 0.45, -0.15), color: bag, shade: [0.82, 1.05] },
    { geometry: ball(0.1, 14, 8), matrix: place(0, 0.555, -0.15, { sy: 0.34, sz: 0.5 }), color: bag, shade: [0.9, 1.08] },
    { geometry: new THREE.BoxGeometry(0.13, 0.085, 0.03), matrix: place(0, 0.4, -0.205), color: mix(bag, '#ffffff', 0.35) },
    ...[-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(0.075, 0.014, 6, 16, Math.PI), matrix: place(s * 0.075, 0.5, -0.02, { ry: Math.PI / 2, rz: -0.25 }), color: mix(bag, '#000000', 0.25) })),
  ]);
  pack.visible = false;
  body.add(pack);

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

  const who = { group: g, body, head, face: f, arms, pack, size, girl };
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
  who.pack.visible = false;
  gaze(who, 0, 0);
  look(who, 'open', 'smile');
}
/** An arm lifted out to the side by `out` (0 down, 1.57 level, 3 up), the hand brought `forward` towards the child. */
function armPose(who, i, out, forward = 0) {
  V.set((i ? 1 : -1) * Math.sin(out), -Math.cos(out), forward).normalize();
  who.arms[i].quaternion.setFromUnitVectors(DOWN, V);
}
/** Point an arm at a place on the stand. */
function armTo(who, i, x, y, z) {
  const arm = who.arms[i];
  V.set(x, y, z).sub(who.group.position).applyAxisAngle(UP, -who.group.rotation.y).divideScalar(who.size);
  V.sub(who.body.position).sub(arm.position).normalize();
  arm.quaternion.setFromUnitVectors(DOWN, V);
}

/* ------------------------------------------------------------ the things -- */

/** A red ball with one white patch, so that it is seen to roll. Its place is its middle. */
function redBall(r) {
  const g = new THREE.Group();
  g.add(solid([
    { geometry: ball(r, 32, 22), matrix: place(0, 0, 0), color: '#ea3324', shade: [0.82, 1.08] },
    { geometry: ball(r * 0.42, 16, 10), matrix: place(0, r * 0.52, r * 0.52, { sz: 0.75, sy: 0.75 }), color: '#ffffff' },
    { geometry: new THREE.TorusGeometry(r * 0.985, r * 0.045, 6, 40), matrix: place(0, 0, 0, { ry: Math.PI / 2 }), color: '#b81e16' },
  ]));
  return g;
}

/** A woven mat lying on the stand, `w` by `d`. */
function mat(w, d) {
  const parts = [
    { geometry: new THREE.BoxGeometry(w, 0.016, d), matrix: place(0, 0.008, 0), color: '#e2553a' },
    { geometry: new THREE.BoxGeometry(w * 0.86, 0.02, d * 0.78), matrix: place(0, 0.01, 0), color: '#ffcf4a' },
    { geometry: new THREE.BoxGeometry(w * 0.7, 0.024, d * 0.1), matrix: place(0, 0.012, d * 0.2), color: '#2f9d8a' },
    { geometry: new THREE.BoxGeometry(w * 0.7, 0.024, d * 0.1), matrix: place(0, 0.012, -d * 0.2), color: '#2f9d8a' },
  ];
  // A fringe at each end.
  for (const s of [-1, 1]) for (let i = 0; i < 9; i += 1) {
    parts.push({ geometry: new THREE.BoxGeometry(0.035, 0.008, 0.012), matrix: place(s * (w / 2 + 0.014), 0.006, (i - 4) * (d / 9.6)), color: '#fff3d0' });
  }
  const m = solid(parts, false);
  m.userData.receiveShadow = true;
  return m;
}

/** A sitting cat, about 0.62 tall, facing the child. Its place is the ground under it. */
function cat() {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const coat = '#f6a43a', cream = '#fff4dc', dark = '#d9791c', lit = [0.82, 1.06];
  body.add(solid([
    { geometry: ball(0.17, 26, 18), matrix: place(0, 0.2, 0, { sy: 1.22, sz: 0.95 }), color: coat, shade: lit },
    { geometry: ball(0.115, 18, 12), matrix: place(0, 0.2, 0.082, { sx: 0.9, sy: 1.3, sz: 0.62 }), color: cream, shade: [0.9, 1.04] },
    ...[-1, 1].map((s) => ({ geometry: ball(0.1, 16, 12), matrix: place(s * 0.125, 0.095, -0.01, { sz: 1.2 }), color: coat, shade: lit })),
    ...[-1, 1].flatMap((s) => [
      { geometry: new THREE.CapsuleGeometry(0.036, 0.15, 4, 10), matrix: place(s * 0.062, 0.125, 0.128), color: coat, shade: lit },
      { geometry: ball(0.05, 12, 10), matrix: place(s * 0.062, 0.032, 0.155, { sy: 0.65, sz: 1.25 }), color: cream },
      { geometry: ball(0.052, 12, 10), matrix: place(s * 0.155, 0.032, 0.1, { sy: 0.6, sz: 1.4 }), color: cream },
    ]),
    // Stripes over the back.
    ...[0, 1, 2].map((i) => ({ geometry: new THREE.TorusGeometry(0.158 - i * 0.012, 0.014, 6, 20, Math.PI), matrix: place(0, 0.2 + i * 0.065, -0.03 - i * 0.01, { rx: -0.2 }), color: dark })),
  ]));
  const head = new THREE.Group();
  head.position.set(0, 0.47, 0.035);
  body.add(head);
  head.add(solid([
    { geometry: ball(0.152, 30, 22), matrix: place(0, 0, 0, { sx: 1.1, sy: 0.92 }), color: coat, shade: [0.86, 1.06] },
    ...[-1, 1].flatMap((s) => [
      { geometry: new THREE.ConeGeometry(0.062, 0.12, 14), matrix: place(s * 0.1, 0.132, -0.005, { rz: -s * 0.3 }), color: coat, shade: [0.9, 1.05] },
      { geometry: new THREE.ConeGeometry(0.036, 0.075, 12), matrix: place(s * 0.098, 0.122, 0.018, { rz: -s * 0.3 }), color: '#f7a8a0' },
      // The muzzle, and whiskers.
      { geometry: ball(0.048, 14, 10), matrix: place(s * 0.034, -0.05, 0.12, { sz: 0.7 }), color: cream },
      { geometry: new THREE.BoxGeometry(0.12, 0.007, 0.007), matrix: place(s * 0.125, -0.036, 0.115, { rz: s * 0.12, ry: -s * 0.3 }), color: '#fffaf0' },
      { geometry: new THREE.BoxGeometry(0.12, 0.007, 0.007), matrix: place(s * 0.125, -0.062, 0.115, { rz: -s * 0.1, ry: -s * 0.3 }), color: '#fffaf0' },
      // A smile under the nose, in two little curves.
      { geometry: new THREE.TorusGeometry(0.022, 0.007, 5, 12, Math.PI), matrix: place(s * 0.022, -0.052, 0.158, { rz: Math.PI }), color: FACE_INK },
    ]),
    { geometry: ball(0.02, 10, 8), matrix: place(0, -0.028, 0.158, { sx: 1.2, sy: 0.8 }), color: '#ee6f7c' },
    // Stripes on the brow.
    ...[-1, 0, 1].map((i) => ({ geometry: ball(0.03, 8, 6), matrix: place(i * 0.036, 0.105 - Math.abs(i) * 0.008, 0.094, { sx: 0.3, sy: 1.15, sz: 0.5 }), color: dark })),
  ]));
  // Eyes: big, dark, with a spark; shut in a blink.
  const eyes = solid([-1, 1].flatMap((s) => [
    { geometry: ball(0.03, 14, 10), matrix: place(s * 0.064, 0.016, 0.128, { sy: 1.2, sz: 0.5 }), color: '#22140e' },
    { geometry: ball(0.01, 8, 6), matrix: place(s * 0.064 + 0.01, 0.03, 0.143), color: '#ffffff' },
  ]), false);
  const shut = solid([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(0.026, 0.007, 5, 12, Math.PI), matrix: place(s * 0.064, 0.006, 0.136), color: FACE_INK })), false);
  head.add(eyes, shut);
  // The tail, curling out to one side.
  const tail = new THREE.Group();
  tail.position.set(0.08, 0.06, -0.12);
  tail.add(solid([
    ...limb([0, 0, 0], [0.15, 0.0, -0.01], 0.034, 0.032, coat, lit),
    ...limb([0.15, 0, -0.01], [0.25, 0.07, 0.03], 0.032, 0.03, coat, lit),
    ...limb([0.25, 0.07, 0.03], [0.28, 0.19, 0.06], 0.03, 0.026, coat, lit),
    { geometry: ball(0.032, 10, 8), matrix: place(0.283, 0.2, 0.062), color: cream },
  ]));
  body.add(tail);
  return { group: g, body, head, eyes, shut, tail };
}

/** How tall the dog stands, in his own units, to the top of his head. */
const DOG_TALL = 1.2;
const HIP = 0.46, FRONT_Z = 0.25, HIND_Z = -0.27;

/** A toy dog with a joint wherever he bends (the dog of the greedy dog story, without his bone). He faces +z. */
function dog(size) {
  const coat = '#c98848', cream = '#fff0d8', ear = '#7a4a2a', collar = '#e2463c', lit = [0.8, 1.06];
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  root.scale.setScalar(size / DOG_TALL);
  const joint = (parent, x, y, z) => { const j = new THREE.Group(); j.position.set(x, y, z); parent.add(j); return j; };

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
  const leg = (thigh) => solid([
    { geometry: ball(thigh, 16, 12), matrix: place(0, -0.02, 0, { sx: 0.82, sy: 1.15 }), color: coat, shade: lit },
    { geometry: new THREE.CylinderGeometry(0.08, 0.068, 0.36, 14, 1, true), matrix: place(0, -0.2, 0), color: coat, shade: [0.84, 1.02] },
    { geometry: ball(0.088, 16, 10), matrix: place(0, -0.405, 0.035, { sy: 0.62, sz: 1.32 }), color: cream, shade: [0.88, 1.03] },
  ]);
  // Legs: front left, front right, back left, back right.
  const legs = [[0.115, FRONT_Z, 0.098], [-0.115, FRONT_Z, 0.098], [0.122, HIND_Z, 0.128], [-0.122, HIND_Z, 0.128]].map(([x, z, thigh]) => {
    const j = joint(body, x, HIP, z);
    j.add(leg(thigh));
    return j;
  });
  const tail = joint(body, 0, 0.67, -0.43);
  tail.add(solid(limb([0, 0, 0], [0, 0, -0.2], 0.052, 0.042, coat, lit)));
  const tail2 = joint(tail, 0, 0, -0.2);
  tail2.add(solid([
    ...limb([0, 0, 0], [0, 0, -0.17], 0.042, 0.03, coat, lit),
    { geometry: ball(0.047, 12, 10), matrix: place(0, 0, -0.2, { sz: 1.3 }), color: cream, shade: [0.9, 1.04] },
  ]));

  const head = joint(body, 0, 0.86, 0.4);
  head.add(solid([
    { geometry: ball(0.215, 26, 18), matrix: place(0, 0.11, 0.05, { sy: 0.96 }), color: coat, shade: [0.86, 1.07] },
    { geometry: ball(0.13, 22, 16), matrix: place(0, 0.066, 0.25, { sx: 0.98, sy: 0.6, sz: 1.36 }), color: cream, shade: [0.9, 1.05] },
    { geometry: ball(0.052, 14, 10), matrix: place(0, 0.092, 0.42, { sx: 1.12, sy: 0.84, sz: 0.9 }), color: '#2b1d17' },
    { geometry: ball(0.013, 8, 6), matrix: place(0.016, 0.116, 0.452), color: '#ffffff' },
    { geometry: ball(0.088, 14, 10), matrix: place(0, 0.004, 0.2, { sx: 0.9, sy: 0.5, sz: 1.4 }), color: '#8a2a36' },
    // The patch over one eye.
    { geometry: ball(0.098, 16, 12), matrix: place(-0.118, 0.175, 0.19, { sx: 0.42, sy: 1.08 }), color: ear, shade: [0.92, 1.05] },
    // Eyes: white, a big dark middle, a spark of light.
    ...[1, -1].flatMap((s) => [
      { geometry: ball(0.056, 18, 14), matrix: place(s * 0.117, 0.16, 0.218), color: '#ffffff', shade: [0.93, 1.0] },
      { geometry: ball(0.036, 14, 10), matrix: place(s * 0.117 + s * 0.016, 0.164, 0.248), color: '#1b1612' },
      { geometry: ball(0.013, 8, 6), matrix: place(s * 0.117 + s * 0.03, 0.182, 0.274), color: '#ffffff' },
    ]),
  ]));
  const ears = [1, -1].map((s) => {
    const j = joint(head, s * 0.168, 0.265, 0);
    j.add(solid([{ geometry: ball(0.1, 16, 12), matrix: place(s * 0.03, -0.15, 0, { sx: 0.4, sy: 1.6, sz: 0.98 }), color: ear, shade: [0.8, 1.05] }]));
    return j;
  });
  const jaw = joint(head, 0, 0, 0.08);
  jaw.add(solid([
    { geometry: ball(0.1, 18, 12), matrix: place(0, -0.04, 0.16, { sx: 0.9, sy: 0.42, sz: 1.45 }), color: mix(cream, '#e9c9a4', 0.5), shade: [0.88, 1.02] },
    { geometry: ball(0.062, 14, 10), matrix: place(0, -0.006, 0.19, { sx: 0.95, sy: 0.3, sz: 1.5 }), color: '#f58a9b' },
  ]));
  return { group: root, body, legs, tail, tail2, head, ears, jaw };
}

/** The dog running: his legs go two at a time, corner to corner; ears, tail and tongue fly. */
function runDog(d, phase, T) {
  [0, Math.PI, Math.PI, 0].forEach((off, i) => {
    d.legs[i].rotation.x = 0.72 * Math.sin(phase + off);
    d.legs[i].scale.y = 1 - 0.13 * Math.max(0, Math.cos(phase + off));
  });
  d.body.position.y = 0.035 * Math.abs(Math.sin(phase));
  d.body.rotation.x = 0.05 * Math.sin(phase * 2);
  d.head.rotation.set(-0.1 + 0.05 * Math.sin(phase * 2), 0, 0);
  d.jaw.rotation.x = (15 + 5 * Math.sin(T * 9)) * DEG;
  d.ears.forEach((e, i) => { const s = i ? -1 : 1; e.rotation.z = s * (0.55 + 0.25 * Math.sin(phase * 2)); e.rotation.x = 0.1; });
  d.tail.rotation.set(42 * DEG, 0.5 * Math.sin(T * 14), 0);
  d.tail2.rotation.set(16 * DEG, 0.4 * Math.sin(T * 14 - 0.9), 0);
}

/** A diamond kite in two colours, `h` tall, with a ribbon of a tail that the wind moves. Its place is its middle. */
function kite(h, a, b, ribbon) {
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
    { geometry: new THREE.BoxGeometry(h * 0.016, h, h * 0.008), matrix: place(0, 0, 0.004), color: '#7a4a20' },
    { geometry: new THREE.BoxGeometry(w, h * 0.016, h * 0.008), matrix: place(0, cy, 0.004), color: '#7a4a20' },
  ], false));
  // The tail: a ribbon whose points are moved every frame.
  const N = 14;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 2 * 3), 3));
  const index = [];
  for (let j = 0; j < N; j += 1) index.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2);
  geometry.setIndex(index);
  const tail = bright(geometry, ribbon);
  tail.frustumCulled = false;
  group.add(tail);
  return { group, tail, N, h };
}
/** Move a kite's tail: it hangs from the foot and waves. */
function wag(k, T) {
  const p = k.tail.geometry.getAttribute('position');
  const lean = -k.group.rotation.z;
  for (let j = 0; j <= k.N; j += 1) {
    const s = j / k.N;
    const y = -k.h / 2 - s * k.h * 0.8;
    const x = Math.sin(lean) * s * k.h * 0.8 + 0.1 * k.h * s * Math.sin(T * 4.2 - s * 5.5);
    const half = k.h * 0.034 * (1 - 0.5 * s);
    p.setXYZ(j * 2, x - half, y, 0);
    p.setXYZ(j * 2 + 1, x + half, y, 0);
  }
  p.needsUpdate = true;
}

/** A thin straight cord from one place to another: the kite's string. */
function cord(color, r = 0.004) {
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

/** The front of a little school: a wall, a red roof, a blue door, two windows and a board for its name. Its place is the ground under its middle. */
function school() {
  const g = new THREE.Group();
  const roof = new THREE.Shape();
  roof.moveTo(-0.44, 0); roof.lineTo(0.44, 0); roof.lineTo(0, 0.27); roof.closePath();
  g.add(solid([
    { geometry: new THREE.BoxGeometry(0.76, 0.6, 0.16), matrix: place(0, 0.3, 0), color: '#fff0c8', shade: [0.9, 1.04] },
    { geometry: new THREE.ExtrudeGeometry(roof, { depth: 0.2, bevelEnabled: false }), matrix: place(0, 0.6, -0.1), color: '#e2483a', shade: [0.86, 1.08] },
    { geometry: new THREE.BoxGeometry(0.8, 0.045, 0.2), matrix: place(0, 0.022, 0), color: '#e9a15c' },
    // The door, with its step.
    { geometry: new THREE.BoxGeometry(0.2, 0.34, 0.03), matrix: place(0, 0.215, 0.082), color: '#2f7fe0', shade: [0.86, 1.06] },
    { geometry: ball(0.016, 8, 6), matrix: place(0.06, 0.2, 0.1), color: '#ffd23f' },
    { geometry: new THREE.BoxGeometry(0.3, 0.04, 0.1), matrix: place(0, 0.02, 0.13), color: '#d98a4a' },
    // Windows: a white frame, a pane of sky.
    ...[-1, 1].flatMap((s) => [
      { geometry: new THREE.BoxGeometry(0.17, 0.17, 0.02), matrix: place(s * 0.25, 0.3, 0.082), color: '#ffffff' },
      { geometry: new THREE.BoxGeometry(0.13, 0.13, 0.024), matrix: place(s * 0.25, 0.3, 0.084), color: '#8fd3f4' },
      { geometry: new THREE.BoxGeometry(0.014, 0.13, 0.028), matrix: place(s * 0.25, 0.3, 0.085), color: '#ffffff' },
    ]),
    // The board for the name.
    { geometry: new THREE.BoxGeometry(0.46, 0.1, 0.02), matrix: place(0, 0.5, 0.085), color: '#ffffff' },
    // A round window under the roof.
    { geometry: new THREE.CylinderGeometry(0.05, 0.05, 0.02, 20), matrix: place(0, 0.7, 0.1, { rx: Math.PI / 2 }), color: '#ffd23f' },
  ]));
  return g;
}

/** A wooden bench, 0.74 long. Its seat is 0.27 up. Its place is the ground under its middle. */
function bench() {
  const wood = '#d6944e', leg = '#8a5a30';
  const parts = [
    ...[-1, 0, 1].map((i) => ({ geometry: new THREE.BoxGeometry(0.74, 0.03, 0.075), matrix: place(0, 0.27, i * 0.085), color: wood, shade: [0.9, 1.06] })),
    ...[0, 1].map((i) => ({ geometry: new THREE.BoxGeometry(0.74, 0.07, 0.026), matrix: place(0, 0.42 + i * 0.1, -0.142 - i * 0.02, { rx: -0.15 }), color: wood, shade: [0.9, 1.06] })),
  ];
  for (const s of [-1, 1]) {
    parts.push({ geometry: new THREE.BoxGeometry(0.045, 0.27, 0.045), matrix: place(s * 0.31, 0.135, 0.09), color: leg });
    parts.push({ geometry: new THREE.BoxGeometry(0.045, 0.58, 0.045), matrix: place(s * 0.31, 0.29, -0.13, { rx: -0.08 }), color: leg });
    parts.push({ geometry: new THREE.BoxGeometry(0.04, 0.035, 0.26), matrix: place(s * 0.31, 0.235, -0.02), color: leg });
  }
  return solid(parts);
}

/** A school bag, 0.3 tall. Its place is the ground (or the seat) under it. */
function bag(color) {
  const g = new THREE.Group();
  g.add(solid([
    { geometry: new THREE.BoxGeometry(0.27, 0.25, 0.14), matrix: place(0, 0.125, 0), color, shade: [0.82, 1.05] },
    { geometry: ball(0.135, 18, 10), matrix: place(0, 0.25, 0, { sy: 0.36, sz: 0.52 }), color, shade: [0.9, 1.08] },
    // The flap, its buckle, the pocket.
    { geometry: new THREE.BoxGeometry(0.275, 0.11, 0.02), matrix: place(0, 0.2, 0.068), color: mix(color, '#000000', 0.22) },
    { geometry: new THREE.BoxGeometry(0.05, 0.05, 0.02), matrix: place(0, 0.15, 0.076), color: '#ffd23f' },
    { geometry: new THREE.BoxGeometry(0.17, 0.085, 0.03), matrix: place(0, 0.065, 0.075), color: mix(color, '#ffffff', 0.35) },
    // The handle.
    { geometry: new THREE.TorusGeometry(0.05, 0.012, 6, 16, Math.PI), matrix: place(0, 0.295, 0), color: mix(color, '#000000', 0.3) },
  ]));
  return g;
}

/** A little bright bird, 0.3 long, with wings that beat. It faces +z; its place is its middle. */
function bird() {
  const g = new THREE.Group();
  const blue = '#2f9be8', deep = '#1c63c4';
  g.add(solid([
    { geometry: ball(0.1, 22, 16), matrix: place(0, 0, 0, { sx: 0.88, sy: 0.92, sz: 1.3 }), color: blue, shade: [0.84, 1.08] },
    { geometry: ball(0.08, 18, 12), matrix: place(0, -0.028, 0.03, { sx: 0.8, sy: 0.8, sz: 1.15 }), color: '#ffe066', shade: [0.9, 1.04] },
    { geometry: ball(0.078, 22, 16), matrix: place(0, 0.075, 0.105), color: blue, shade: [0.88, 1.08] },
    { geometry: new THREE.ConeGeometry(0.028, 0.075, 12), matrix: place(0, 0.062, 0.2, { rx: Math.PI / 2 }), color: '#f58a1f' },
    ...[-1, 1].flatMap((s) => [
      { geometry: ball(0.021, 12, 8), matrix: place(s * 0.046, 0.094, 0.158), color: '#ffffff' },
      { geometry: ball(0.013, 10, 8), matrix: place(s * 0.052, 0.096, 0.171), color: '#1b1612' },
    ]),
    // The tail: three feathers.
    ...[-1, 0, 1].map((i) => ({ geometry: ball(0.06, 10, 8), matrix: place(i * 0.03, 0.02, -0.17, { sx: 0.38, sy: 0.16, sz: 1.5, ry: i * 0.28 }), color: deep, shade: [0.9, 1.1] })),
  ]));
  const wings = [-1, 1].map((s) => {
    const j = new THREE.Group();
    j.position.set(s * 0.06, 0.035, 0);
    j.add(solid([
      { geometry: ball(0.1, 16, 10), matrix: place(s * 0.1, 0, -0.01, { sx: 1.25, sy: 0.12, sz: 0.72 }), color: deep, shade: [0.9, 1.12] },
      { geometry: ball(0.06, 12, 8), matrix: place(s * 0.19, 0, -0.03, { sx: 1.1, sy: 0.1, sz: 0.7 }), color: blue, shade: [0.9, 1.12] },
    ]));
    g.add(j);
    return j;
  });
  return { group: g, wings };
}

/* ---------------------------------------------------------- where things are -- */

/** The sentence: the size of its letters, and where its line stands (metres from the middle of the stand's top). */
const EM = 0.34;
const LINE = { y: 1.8, z: -0.45, most: 3.56 };
/** The Hindi meaning, under the line. */
const HINDI = { y: 1.545, tall: 0.085 };
/** The big word: its middle, and the box it must fit in. */
const FRONT = { x: 0, y: 0.8, z: 0.8, wide: 1.56, high: 0.74, em: 1.12 };
/** The round of light behind the big word. */
const ROUND = { z: 0.64, r: 1.15 };
/** A tag: its plate, and the size of its letters. */
const TAG = { wide: 0.58, high: 0.27, em: 0.25 };
/** The word wall: five tags down each side, turned to face the child. */
const WALL = { x: 1.8, z: 0.25, top: 1.24, pitch: 0.305, turn: 0.42 };
const slot = (j) => {
  const side = j < 5 ? -1 : 1;
  return { x: side * WALL.x, y: WALL.top - (j % 5) * WALL.pitch, z: WALL.z, turn: -side * WALL.turn, size: 1 };
};
/** The last step: two rows of five. */
const GRID = { z: -0.45, top: 1.82, drop: 0.46, pitch: 0.8, size: 1.17 };
const cell = (j) => ({ x: ((j % 5) - 2) * GRID.pitch, y: GRID.top - Math.floor(j / 5) * GRID.drop, z: GRID.z, turn: 0, size: GRID.size });
/** The first step: one row of ten little ones. */
const ROW = { y: 1.17, z: -0.15, pitch: 0.33, size: 0.48 };
const INK = '#2a2848';

AFRAME.registerComponent('sightplay', {
  schema: {
    /** JSON: the words, their colours and sentences, and each step's act and seconds (tools/build/sightwords.js). */
    plan: { type: 'string', default: '{}' },
    /** How tall the stand is: its top is the entity's place. */
    stand: { type: 'number', default: 0.45 },
    /** The stand's half-width and half-depth. */
    wide: { type: 'number', default: 1.3 },
    deep: { type: 'number', default: 0.6 },
  },

  init() {
    this.plan = JSON.parse(this.data.plan || '{}');
    const plan = this.plan;
    const page = plan.page ?? '#e6f6ec';
    const root = new THREE.Group();
    this.root = root;
    this.el.setObject3D('mesh', root);
    const { stand: H, wide: WIDE, deep: DEEP } = this.data;

    // The stand: a low oval table, a pale top, a warm side.
    const table = solid([
      { geometry: new THREE.CylinderGeometry(1, 1, 0.06, 72), matrix: place(0, -0.03, 0, { sx: WIDE, sz: DEEP }), color: '#fffaf0' },
      { geometry: new THREE.CylinderGeometry(0.985, 0.965, H - 0.06, 72, 1, true), matrix: place(0, -0.06 - (H - 0.06) / 2, 0, { sx: WIDE, sz: DEEP }), color: '#f7a98a', shade: [0.82, 1.02] },
    ], false);
    table.userData.receiveShadow = true;
    root.add(table);

    // The two children.
    this.girl = child({ girl: true, skin: '#dba274', hair: '#2a1710', size: 0.95, cloth: '#ee4a80', trim: '#ffd23c', bag: '#7a4fd0' });
    this.boy = child({ girl: false, skin: '#cf9566', hair: '#22130c', size: 0.9, cloth: '#ffbf2e', trim: '#f0672a', bag: '#2f9d57' });
    root.add(this.girl.group, this.boy.group);

    // The things of the ten pictures. Each is shown only on its own step.
    this.ball = redBall(0.2);
    this.mat = mat(0.9, 0.5);
    this.cat = cat();
    this.dog = dog(0.8);
    this.kite = kite(0.5, '#ff5a3c', '#ffd23f', '#2f7fe0');
    this.string = cord('#8a8a9a');
    this.school = school();
    this.bench = bench();
    this.bag = bag('#2f7fe0');
    this.bird = bird();
    this.things = [this.ball, this.mat, this.cat.group, this.dog.group, this.kite.group, this.string, this.school, this.bench, this.bag, this.bird.group];
    root.add(...this.things);

    // The round of light behind the big word, and the soft colour round it.
    this.round = quiet(new THREE.Mesh(
      new THREE.CircleGeometry(ROUND.r, 64),
      new THREE.MeshBasicMaterial({ map: softRound(), color: plan.glow ?? '#fbfffa', transparent: true, depthWrite: false, fog: false, toneMapped: false }),
    ));
    this.round.position.set(FRONT.x, FRONT.y, ROUND.z);
    this.round.visible = false;
    this.halo = sprite(softDot(), '#ffffff');
    this.sparks = Array.from({ length: 22 }, () => sprite(sparkDot(), '#ffc21a'));
    root.add(this.round, this.halo, ...this.sparks);

    // The writing waits for the letter outlines.
    this.pageColour = page;
    this.ready = false;
    loadOutlines().then((font) => { this.write(font); this.ready = true; }).catch((e) => console.warn('[sightplay]', e));
  },

  /** Make everything that is written: the ten lines, the big words, the tags and their places. */
  write(font) {
    const { plan, root, pageColour: page } = this;
    const words = plan.words ?? [];

    // One ink for whichever line is up.
    this.ink = new THREE.MeshBasicMaterial({ color: INK, fog: false, toneMapped: false, side: THREE.DoubleSide });
    this.inkDark = new THREE.Color(INK);
    this.inkPale = new THREE.Color(mix(INK, page, 0.74));
    this.tint = new THREE.Color();

    const line = (text, key) => {
      const set = setLine(font, text);
      const group = new THREE.Group();
      group.position.set(0, LINE.y, LINE.z);
      group.visible = false;
      const mine = key ? set.words.find((w) => w.text.replace(/\W/g, '').toLowerCase() === key.toLowerCase()) : null;
      const rest = set.words.filter((w) => w !== mine).flatMap((w) => w.shapes);
      group.add(quiet(new THREE.Mesh(flatLetters(rest, set.wide / 2), this.ink)));
      root.add(group);
      // A long line is written a little smaller, never on two lines.
      return { group, set, mine, wide: set.wide, em: Math.min(EM, LINE.most / set.wide) };
    };

    // The lines, each with its own word in colour.
    this.lines = words.map((w) => {
      const l = line(w.line, w.word);
      l.full = new THREE.Color(w.color);
      l.pale = new THREE.Color(mix(w.color, page, 0.55));
      if (l.mine) {
        const middle = (l.mine.from + l.mine.to) / 2;
        // Its own letters only (a full stop after it stays dark with the line).
        const own = setLine(font, l.mine.text.replace(/\./g, ''));
        const geometry = flatLetters(own.words[0].shapes, own.wide / 2);
        const stop = l.mine.text.endsWith('.');
        const at = stop ? l.mine.from + own.wide / 2 : middle;
        l.word = bright(geometry, w.color);
        l.word.position.set(at - l.wide / 2, 0, 0.012);
        l.group.add(l.word);
        if (stop) {
          const dot = new THREE.Shape();
          dot.absarc(l.mine.to - 0.068 - l.wide / 2, 0.068, 0.068, 0, Math.PI * 2, false);
          l.group.add(quiet(new THREE.Mesh(flatLetters([dot], 0), this.ink)));
        }
        // Where the word is, from the middle of the stand: the big one lifts out of here.
        l.at = new THREE.Vector3((at - l.wide / 2) * l.em, LINE.y + 0.27 * l.em, LINE.z + 0.02);
      }
      l.hindi = hindiLine(w.hindi, HINDI.tall, mix(INK, page, 0.25));
      l.hindi.position.set(0, HINDI.y, LINE.z);
      root.add(l.hindi);
      return l;
    });
    this.title = line(plan.title?.line ?? 'Sight words');
    this.title.hindi = hindiLine(plan.title?.hindi ?? '', HINDI.tall * 1.15, mix(INK, page, 0.25));
    this.title.hindi.position.set(0, HINDI.y - 0.01, LINE.z);
    root.add(this.title.hindi);

    // The name on the school's board.
    const name = setLine(font, 'SCHOOL');
    const board = bright(flatLetters(name.words[0].shapes, name.wide / 2), '#d8362c');
    board.scale.setScalar(0.085);
    board.position.set(0, 0.47, 0.097);
    this.school.add(board);

    // Each word: its two colours, the big solid word, and its tag.
    this.faces = []; this.sides = []; this.big = []; this.tags = [];
    words.forEach((w, j) => {
      const face = new THREE.MeshPhysicalMaterial({
        color: w.color, roughness: 0.34, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.3,
        emissive: new THREE.Color(w.color), emissiveIntensity: 0,
      });
      const side = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(w.color).multiplyScalar(0.6), roughness: 0.45, metalness: 0 });
      this.faces.push(face); this.sides.push(side);

      const big = quiet(new THREE.Mesh(solidWord(font, w.word, { depth: 0.16, curve: 12, round: 3 }), [face, side]));
      const { wide, high } = big.geometry.userData;
      big.userData.em = Math.min(FRONT.wide / wide, FRONT.high / high, FRONT.em);
      big.visible = false;
      root.add(big);
      this.big.push(big);

      // The tag: a white plate with an edge of the word's colour, the word on it, a soft light of its colour behind.
      const group = new THREE.Group();
      group.add(plain([
        { geometry: new THREE.ShapeGeometry(roundedRect(TAG.wide + 0.055, TAG.high + 0.055, 0.105), 6), matrix: place(0, 0, -0.008), color: w.color },
        { geometry: new THREE.ShapeGeometry(roundedRect(TAG.wide, TAG.high, 0.08), 6), matrix: place(0, 0, 0), color: '#ffffff' },
      ]));
      const small = quiet(new THREE.Mesh(solidWord(font, w.word, { depth: 0.14, curve: 5, round: 1 }), [face, side]));
      small.scale.setScalar(TAG.em);
      // Every tag's letters stand on the same line.
      small.position.set(0, (small.geometry.userData.mid - 0.27) * TAG.em, 0.02);
      group.add(small);
      // The light is not on the tag but behind it, as the child sees it: a tag turned to one side would cut through it.
      const glow = sprite(softDot(), w.color);
      group.visible = false;
      root.add(group, glow);
      this.tags.push({ group, glow, small });
    });
  },

  /** Put a tag at a place, turned and sized; `glow` is how strong the light behind it is. */
  tag(j, x, y, z, turn, size, glow = 0) {
    const t = this.tags[j];
    t.group.visible = size > 0.01;
    t.group.position.set(x, y, z);
    t.group.rotation.set(0, turn, 0);
    t.group.scale.setScalar(Math.max(0.001, size));
    t.glow.visible = glow > 0.01 && size > 0.01;
    if (!t.glow.visible) return;
    const here = this.el.object3D.position;
    V.set(x + here.x, y + here.y - 1.25, z + here.z).normalize();
    t.glow.position.set(x, y, z).addScaledVector(V, 0.34 * size);
    t.glow.scale.set(TAG.wide * 2.3 * size, TAG.high * 3.3 * size, 1);
    t.glow.material.opacity = clamp01(glow);
  },

  /** A burst of sparks round a place: `u` goes from 0 to 1 over its life. Uses the sparks from `first` on. */
  burst(first, count, x, y, z, reach, u, color) {
    if (u <= 0 || u >= 1) return;
    const out = 1 - (1 - u) * (1 - u);
    for (let i = 0; i < count; i += 1) {
      const s = this.sparks[first + i];
      const a = (i / count) * Math.PI * 2 + rnd(i, first) * 0.9;
      const far = reach * (0.55 + 0.6 * rnd(i, first + 3)) * (0.25 + 0.75 * out);
      s.visible = true;
      s.position.set(x + Math.cos(a) * far * 1.25, y + Math.sin(a) * far * 0.8 + 0.06 * out, z + 0.02);
      const size = (0.05 + 0.07 * rnd(i, first + 7)) * Math.sin(Math.PI * Math.min(1, u * 1.15));
      s.scale.set(size, size, 1);
      s.material.rotation = a + u * 2.5;
      s.material.color.set(i % 3 === 0 ? '#ffc21a' : i % 3 === 1 ? color : '#ffffff');
      s.material.opacity = Math.min(1, 2.2 * (1 - u));
    }
  },

  tick() {
    if (!this.ready || !showing(this.el)) return;
    const plan = this.plan;
    const n = Math.max(0, Math.min((plan.steps?.length ?? 1) - 1, stepNumber() - 1));
    const step = plan.steps?.[n] ?? { act: 'hello' };
    const t = stepSeconds(), T = lessonSeconds();
    const lang = spoken();
    const at = step.at?.[lang] ?? step.at?.en ?? [];
    const { girl, boy } = this;

    /* Everything at rest and out of sight; the step then shows and moves what it needs. */
    rest(girl); rest(boy);
    for (const thing of this.things) thing.visible = false;
    for (const l of this.lines) { l.group.visible = false; l.hindi.visible = false; }
    this.title.group.visible = false; this.title.hindi.visible = false;
    for (const b of this.big) b.visible = false;
    for (const tg of this.tags) { tg.group.visible = false; tg.glow.visible = false; }
    for (const s of this.sparks) s.visible = false;
    for (const f of this.faces) f.emissiveIntensity = 0;
    this.round.visible = false; this.halo.visible = false;
    this.ink.color.copy(this.inkDark);

    /* The moves the acts share. */
    const blink = (who, mouth = 'smile') => look(who, (T + who.size * 7) % 3.4 < 0.13 ? 'shut' : 'open', mouth);
    const stand = (who, x, z = 0, turn = 0) => { who.group.visible = true; who.group.position.set(x, 0, z); who.group.rotation.y = turn; };
    const bounce = (who, high = 0.05, phase = 0, speed = 5) => { who.group.position.y += high * Math.abs(Math.sin(T * speed + phase)); };
    const wave = (who, i, much) => { if (much > 0.02) armPose(who, i, 0.22 + much * (2.25 + 0.32 * Math.sin(T * 8)), 0.12 * much); };
    /** Hands together and apart, `beat` claps a second, from second `from`. */
    const clap = (who, from, beat = 3) => {
      const k = during(t, from, 1e9, 0.25);
      if (k <= 0) return;
      const open = 0.5 + 0.5 * Math.cos((t - from) * beat * Math.PI * 2);
      who.arms.forEach((a, i) => {
        const s = i ? 1 : -1;
        V.set(s * lerp(0.22, lerp(-0.4, 0.2, open), k), lerp(-1, -0.28, k), lerp(0, 0.9, k)).normalize();
        a.quaternion.setFromUnitVectors(DOWN, V);
      });
    };
    /** Write a line (and its meaning under it): it pops up at `since`. */
    const show = (l, since, pale = 0) => {
      const k = pop(t, since, 0.4);
      if (k <= 0) return;
      l.group.visible = true;
      l.group.scale.setScalar(l.em * k);
      if (l.hindi.userData.ready) {
        l.hindi.visible = true;
        l.hindi.scale.set(l.hindi.userData.wide * k, l.hindi.userData.high * k, 1);
        l.hindi.material.opacity = Math.min(1, k) * (1 - pale);
      }
    };

    switch (step.act) {
      case 'hello': this.hello(t, T, at, { blink, stand, bounce, wave, clap, show }); break;
      case 'bye': this.bye(t, T, at, { blink, stand, bounce, wave, clap }, step.long ?? 12); break;
      default: this.word(step, t, T, at, { blink, stand, bounce, wave, clap, show }); break;
    }
  },

  /** The first step: hello; ten little tags come out like fireflies, go, and come again; they settle in a row. */
  hello(t, T, at, { blink, stand, bounce, wave, clap, show }) {
    const { girl, boy } = this;
    const [out = 1.2, row = 3.8] = at;
    show(this.title, 0.25);
    stand(girl, -0.36, 0.06, 0.12); stand(boy, 0.36, 0.06, -0.12);

    const hi = during(t, 0.2, out + 0.2, 0.3);
    const wonder = during(t, out + 0.1, row + 1.2, 0.3);
    const glad = during(t, row + 1.1, 1e9, 0.3);
    for (const [who, i, side] of [[girl, 0, -1], [boy, 1, 1]]) {
      if (glad > 0.5) { look(who, 'happy', 'laugh'); clap(who, row + 1.1, 2.6); bounce(who, 0.05, side, 5.2); who.head.rotation.x = -0.12; }
      else if (wonder > 0.5) {
        // They look up and about at the little lights.
        const turn = Math.sin(T * 1.6 + side);
        look(who, 'open', 'oh'); gaze(who, turn, 0.9);
        who.head.rotation.set(-0.22, 0.3 * turn, 0);
        armPose(who, 0, 0.9 + 0.1 * Math.sin(T * 3), 0.2); armPose(who, 1, 0.9 + 0.1 * Math.sin(T * 3 + 1), 0.2);
      } else { blink(who, 'laugh'); wave(who, i, hi); bounce(who, 0.05 * hi, side, 4.4); }
    }

    // The tags. Twice each one comes at a place of its own and goes; then all fly to the row.
    const span = Math.max(0.8, row - out);
    this.tags.forEach((_, j) => {
      const spot = (salt) => {
        // Each keeps to a strip of its own from side to side, so no two ever sit on each other; it
        // comes again in the same strip, higher or lower. Never over a face, never over the title.
        const strip = (j * 7 + 3) % 10;
        const x = -1.48 + 0.33 * strip + 0.04 * (rnd(j, 5) - 0.5);
        const y = Math.abs(x) < 0.9 ? 1.04 + 0.1 * rnd(j, salt + 2) : 0.42 + 0.62 * rnd(j, salt + 1);
        return [x + 0.05 * Math.sin(T * 2.1), y + 0.035 * Math.sin(T * 2.9 + j * 2), 0.05];
      };
      const p = 1.3 * (t - out) / span - 0.3 * rnd(j, 9);
      const home = [(j - 4.5) * ROW.pitch, ROW.y + 0.018 * Math.sin(T * 3 - j * 0.6), ROW.z];
      const go = row + j * 0.045;
      if (t >= go) {
        const k = smooth((t - go) / 0.85);
        const from = spot(31);
        const lift = 0.16 * Math.sin(Math.PI * k);
        const shine = 0.55 + 0.25 * Math.sin(T * 2.6 - j * 0.6);
        this.tag(j, lerp(from[0], home[0], k), lerp(from[1], home[1], k) + lift, lerp(from[2], home[2], k), 0, lerp(0.44, ROW.size, k), shine);
      } else if (p > 0) {
        const first = p < 0.5;
        const [x, y, z] = spot(first ? 11 : 31);
        const life = first ? during(p, 0, 0.44, 0.09) : during(p, 0.5, 9, 0.09);
        this.tag(j, x, y, z, 0.25 * Math.sin(T * 2 + j), 0.44 * life * (1 + 0.1 * Math.sin(T * 6 + j)), 0.75 * life);
      }
    });
  },

  /** A word's step: the sentence and its picture, then the word big, then the word on the wall. */
  word(step, t, T, at, moves) {
    const j = step.word ?? 0;
    const l = this.lines[j], big = this.big[j], w = this.plan.words[j];
    const long = step.long ?? 8.5;
    const [lift = 2, hit = 3] = at;
    const fly = Math.max(0.5, Math.min(0.85, hit - lift - 0.08));
    const stick = Math.min(long - 1.15, Math.max(hit + 1.6, long - 2.7));
    const home = slot(j);

    // How far the big word is out (0 in the line, 1 at the front), and how far gone to the wall.
    const out = smooth((t - lift) / fly);
    const gone = smooth((t - stick) / 0.9);
    const veil = ramp(t, lift, lift + 0.55) * (1 - ramp(t, stick, stick + 0.7));

    // The wall: the words read so far, and a place kept for each of the rest.
    for (let k = 0; k < j; k += 1) { const s = slot(k); this.tag(k, s.x, s.y, s.z, s.turn, 1); }

    // The line, and its picture under it.
    moves.show(l, 0.12, veil);
    this.ink.color.copy(this.inkDark).lerp(this.inkPale, veil);
    if (l.word) {
      l.word.material.color.copy(l.full).lerp(l.pale, veil);
      // The word in the line breathes a little while the sentence is read.
      l.word.scale.setScalar(1 + 0.05 * (1 - veil) * (0.5 + 0.5 * Math.sin(T * 5)) * during(t, 0.5, lift, 0.3));
    }
    this.picture(step.act, t, T, moves);

    // The round of light, and the soft colour round the word.
    if (veil > 0.003) {
      this.round.visible = true;
      this.round.material.opacity = 0.84 * veil;
      this.halo.visible = true;
      this.halo.material.color.set(w.color);
      const beat = hump(t, hit, 0.6);
      this.halo.material.opacity = veil * (0.2 + 0.05 * Math.sin(T * 2.4) + 0.3 * beat);
      const wide = big.geometry.userData.wide * big.userData.em;
      this.halo.position.set(FRONT.x, FRONT.y, ROUND.z + 0.04);
      this.halo.scale.set((wide + 1.0) * (1 + 0.12 * beat), 1.5 * (1 + 0.12 * beat), 1);
    }

    // The word itself.
    if (t >= lift && gone < 1 && l.at) {
      const from = l.at;
      const hop = hump(t, hit, 0.5);
      big.visible = true;
      if (gone <= 0) {
        // Out of the line, up a little, and forward to the front, growing all the way.
        const rise = 0.12 * Math.sin(Math.PI * out);
        big.position.set(lerp(from.x, FRONT.x, out), lerp(from.y, FRONT.y, out) + rise + 0.075 * hop + (out >= 1 ? 0.012 * Math.sin(T * 1.7) : 0), lerp(from.z, FRONT.z, out));
        const size = l.em * Math.pow(big.userData.em / l.em, out) * (1 + 0.1 * hop);
        big.scale.set(size, size, size * lerp(0.12, 1, out));
        big.rotation.set(0, 0.5 * Math.sin(Math.PI * out) + (out >= 1 ? 0.07 * Math.sin(T * 0.9) : 0), 0);
      } else {
        // To its place on the wall. It is down to a tag's letters and at its own height well before
        // it gets there, so it slides in from the middle and never passes over the words already up.
        const early = smooth(Math.min(1, ((t - stick) / 0.9) * 1.6));
        const y = home.y + (big.geometry.userData.mid - 0.27) * TAG.em;
        big.position.set(lerp(FRONT.x, home.x, gone), lerp(FRONT.y, y, early) + 0.06 * Math.sin(Math.PI * early), lerp(FRONT.z, home.z + 0.02, gone));
        const size = big.userData.em * Math.pow(TAG.em / big.userData.em, early);
        big.scale.set(size, size, size * lerp(1, 0.875, early));
        big.rotation.set(0, home.turn * gone, 0);
      }
      this.faces[j].emissiveIntensity = 0.1 + 0.05 * Math.sin(T * 2.4) + 0.5 * hop;
      // Sparks: as it leaves the line, as it is said, and as it lands.
      this.burst(0, 8, lerp(from.x, big.position.x, 0.35), lerp(from.y, big.position.y, 0.35), from.z + 0.1, 0.4, (t - lift) / 0.9, w.color);
      const wide = big.geometry.userData.wide * big.userData.em;
      this.burst(9, 10, FRONT.x, FRONT.y, FRONT.z + 0.1, wide * 0.5 + 0.16, (t - hit) / 0.8, w.color);
    }
    if (gone >= 1) {
      const land = (t - stick - 0.9);
      this.tag(j, home.x, home.y, home.z, home.turn, 1 + 0.16 * hump(t, stick + 0.9, 0.35), 0.8 * (1 - clamp01(land / 1.2)));
      this.burst(0, 7, home.x, home.y, home.z + 0.1, 0.34, land / 0.7, w.color);
    }
  },

  /** The picture of a sentence, acted on the stand. */
  picture(act, t, T, { blink, stand, bounce, wave, clap }) {
    const { girl, boy } = this;
    switch (act) {
      case 'the': {
        // The ball is red: a red ball bounces in and rolls to him.
        const r = 0.2, u = clamp01((t - 0.2) / 1.9), e = 1 - (1 - u) * (1 - u);
        const x = lerp(1.5, 0.34, e);
        const again = t > 3.0 ? 0.2 * Math.abs(Math.sin((t - 3.0) * 2.6)) * during((t - 3.0) % 3.6, 0, 1.2, 0.2) : 0;
        this.ball.visible = true;
        this.ball.position.set(x, r + 0.7 * (1 - u) * (1 - u) * Math.abs(Math.sin(u * Math.PI * 3.5)) + again, 0.14);
        this.ball.rotation.z = (1.5 - x) / r;
        this.ball.scale.setScalar(pop(t, 0.15, 0.3));
        stand(boy, -0.6, 0.02, 0.5);
        // He sees it come, points to it, and cheers with the other hand.
        const seen = ramp(t, 0.4, 0.9);
        look(boy, 'open', seen < 0.6 ? 'oh' : 'laugh'); if (u >= 1) blink(boy, 'laugh');
        gaze(boy, 1, -0.3 * seen);
        boy.head.rotation.set(0.1 * seen, 0.25 * seen, 0);
        if (seen > 0) armTo(boy, 1, lerp(boy.group.position.x + 0.2, this.ball.position.x, seen), lerp(0.2, this.ball.position.y, seen), this.ball.position.z);
        armPose(boy, 0, 0.22 + seen * (2.1 + 0.25 * Math.sin(T * 7)), 0.1);
        bounce(boy, 0.04 * seen, 0, 5);
        break;
      }
      case 'is': {
        // The cat is on the mat: the cat hops on, sits, and looks about.
        const c = this.cat;
        this.mat.visible = true; this.mat.position.set(0.46, 0, 0.08); this.mat.rotation.y = -0.08;
        const u = clamp01((t - 0.25) / 0.95), hop = Math.abs(Math.sin(u * Math.PI * 2));
        c.group.visible = true;
        c.group.position.set(lerp(1.3, 0.46, smooth(u)), 0.02 + 0.22 * hop * (u < 1 ? 1 : 0), 0.06);
        c.group.rotation.y = lerp(-0.9, -0.22, smooth(u));
        c.group.scale.setScalar(1.06 * pop(t, 0.2, 0.3));
        const purr = Math.sin(T * 2.2);
        c.body.scale.set(1, 1 + 0.03 * purr, 1);
        c.head.rotation.set(0, 0.25 * Math.sin(T * 0.9), 0.12 * Math.sin(T * 1.3));
        c.tail.rotation.set(0, 0.25 * Math.sin(T * 2.4), 0.2 * Math.sin(T * 1.8));
        const shut = (T + 1.1) % 3.1 < 0.14;
        c.eyes.visible = !shut; c.shut.visible = shut;
        stand(girl, -0.6, 0.06, 0.45);
        const seen = ramp(t, 0.9, 1.4);
        blink(girl, seen > 0.5 ? 'laugh' : 'smile'); gaze(girl, 1, -0.4);
        girl.head.rotation.set(0.12, 0.2, 0);
        if (seen > 0) armTo(girl, 1, lerp(girl.group.position.x + 0.2, 0.4, seen), lerp(0.2, 0.4, seen), 0.1);
        bounce(girl, 0.035 * seen, 0, 4.6);
        break;
      }
      case 'a': {
        // A dog runs: round and round the boy.
        const d = this.dog;
        const a = ((t - 0.15) / 2.7) * Math.PI * 2;
        const x = 0.5 - 0.58 * Math.cos(a), z = 0.36 * Math.sin(a) + 0.04;
        d.group.visible = true;
        d.group.position.set(x, 0, z);
        d.group.rotation.y = Math.atan2(0.58 * Math.sin(a), 0.36 * Math.cos(a));
        runDog(d, a * 4.2, T);
        stand(boy, -0.98, 0.02, 0.45);
        look(boy, 'happy', 'laugh');
        gaze(boy, 0.9, -0.3);
        boy.head.rotation.set(0.08, 0.2 + 0.12 * Math.sin(a), 0);
        armPose(boy, 0, 2.55 + 0.25 * Math.sin(T * 6), 0.1); armPose(boy, 1, 2.55 + 0.25 * Math.sin(T * 6 + 1.5), 0.1);
        bounce(boy, 0.05, 0, 5.5);
        break;
      }
      case 'i': {
        // I can jump: she jumps, again and again.
        stand(girl, 0, 0.06, 0);
        const v = t < 0.5 ? -1 : ((t - 0.5) % 1.45) / 1.45;
        const down = v < 0 ? 0 : during(v, 0, 0.2, 0.09) + during(v, 0.6, 0.74, 0.06);
        const up = v < 0 ? 0 : clamp01((v - 0.17) / 0.44);
        const air = up > 0 && up < 1 ? Math.sin(Math.PI * up) : 0;
        girl.body.scale.set(1 + 0.08 * down, 1 - 0.13 * down, 1 + 0.08 * down);
        girl.group.position.y = 0.42 * air;
        const reach = v < 0 ? 0 : during(v, 0.12, 0.7, 0.12);
        armPose(girl, 0, 0.3 + 2.5 * reach, 0.1); armPose(girl, 1, 0.3 + 2.5 * reach, 0.1);
        look(girl, air > 0.3 ? 'happy' : 'open', air > 0.1 ? 'laugh' : 'smile');
        if (air <= 0.3) blink(girl, air > 0.1 ? 'laugh' : 'smile');
        break;
      }
      case 'see': {
        // I see the kite: she flies it, he sees it and points up at it.
        const k = this.kite;
        const up = ramp(t, 0.15, 1.0);
        k.group.visible = true;
        k.group.position.set(0.14 + 0.07 * Math.sin(T * 1.3), lerp(0.7, 1.1, up) + 0.03 * Math.sin(T * 2.1), -0.12);
        k.group.rotation.z = 0.3 + 0.12 * Math.sin(T * 1.7);
        k.group.scale.setScalar(pop(t, 0.1, 0.35));
        wag(k, T);
        stand(girl, 0.92, 0.02, -0.4);
        blink(girl, 'laugh'); gaze(girl, -0.8, 0.8);
        girl.head.rotation.set(-0.2, 0, 0);
        armTo(girl, 0, 0.58, 0.95 + 0.03 * Math.sin(T * 2.1), 0.05); armPose(girl, 1, 0.5, 0.3);
        girl.group.updateMatrixWorld(true);
        girl.arms[0].localToWorld(P.set(0, -0.3, 0)); this.root.worldToLocal(P);
        Q.set(0, -k.h / 2, 0).applyAxisAngle(V.set(0, 0, 1), k.group.rotation.z).add(k.group.position);
        this.string.visible = up > 0.05;
        stretch(this.string, P, Q);
        stand(boy, -0.7, 0.04, 0.3);
        const seen = ramp(t, 0.5, 1.0);
        look(boy, 'open', seen > 0.6 ? 'laugh' : 'oh'); gaze(boy, 0.9, 0.9);
        boy.head.rotation.set(-0.3 * seen, 0.2 * seen, 0);
        if (seen > 0) armTo(boy, 1, lerp(boy.group.position.x + 0.2, k.group.position.x, seen), lerp(0.3, k.group.position.y, seen), 0);
        bounce(boy, 0.035 * seen, 0, 4.8);
        break;
      }
      case 'can': {
        // We can clap: the two of them clap.
        stand(girl, -0.36, 0.06, 0.14); stand(boy, 0.36, 0.06, -0.14);
        for (const [who, s] of [[girl, 0], [boy, 1.3]]) {
          look(who, 'happy', 'laugh');
          clap(who, 0.25, 2.6);
          bounce(who, 0.045, s, 2.6 * Math.PI);
          who.body.rotation.z = 0.05 * Math.sin(T * 2.6 * Math.PI + s);
        }
        break;
      }
      case 'go': {
        // We go to school: bags on their backs, they walk to the school door.
        this.school.visible = true;
        this.school.position.set(0.8, 0, -0.2);
        this.school.rotation.y = -0.16;
        this.school.scale.setScalar(pop(t, 0.1, 0.35));
        const u = clamp01((t - 0.2) / 2.5), e = smooth(u);
        const there = ramp(t, 2.7, 3.2);
        [[girl, -1.15, -0.46, 0.2, 0], [boy, -0.72, -0.02, 0.26, 1.6]].forEach(([who, x0, x1, z, ph]) => {
          stand(who, lerp(x0, x1, e), z, lerp(1.25, 0.25, there));
          who.pack.visible = true;
          const walk = u < 1 ? 1 : 0, step = (t * 7.2 + ph);
          who.group.position.y = 0.03 * walk * Math.abs(Math.sin(step));
          who.body.rotation.z = 0.07 * walk * Math.sin(step);
          armPose(who, 0, 0.18, 0.55 * walk * Math.sin(step)); armPose(who, 1, 0.18, -0.55 * walk * Math.sin(step));
          blink(who, there > 0.5 ? 'laugh' : 'smile');
          if (there > 0.5) { wave(who, who.girl ? 0 : 1, there); bounce(who, 0.03, ph, 4.5); }
        });
        break;
      }
      case 'my': {
        // My bag is on the bench: there it is, and she shows it.
        this.bench.visible = true;
        this.bench.position.set(0.42, 0, -0.06);
        this.bench.rotation.y = -0.14;
        const drop = clamp01((t - 0.3) / 0.55);
        const fall = 1 - (1 - drop) * (1 - drop);
        const hop = t > 2.6 ? 0.07 * Math.abs(Math.sin((t - 2.6) * 3)) * during((t - 2.6) % 3.2, 0, 1.05, 0.2) : 0;
        this.bag.visible = t > 0.25;
        this.bag.position.set(0.36, 0.285 + 0.6 * (1 - fall) + 0.05 * hump(t, 0.85, 0.3) + hop, -0.03);
        this.bag.rotation.set(0, -0.14, 0.08 * hump(t, 0.85, 0.3));
        stand(girl, -0.56, 0.08, 0.42);
        const mine = ramp(t, 0.6, 1.1);
        blink(girl, mine > 0.5 ? 'laugh' : 'smile'); gaze(girl, 0.5, -0.2);
        girl.head.rotation.set(0.05, 0.18, 0.06 * Math.sin(T * 2));
        // One hand on her heart, the other to the bag.
        V.set(lerp(0.2, 0.5, mine), lerp(-1, -0.62, mine), lerp(0, 0.45, mine)).normalize(); girl.arms[0].quaternion.setFromUnitVectors(DOWN, V);
        if (mine > 0) armTo(girl, 1, lerp(girl.group.position.x + 0.2, 0.3, mine), lerp(0.2, 0.42, mine), 0.02);
        bounce(girl, 0.035 * mine, 0, 4.6);
        break;
      }
      case 'we': {
        // We wave to you: both wave, straight at the child.
        stand(girl, -0.38, 0.1, 0.06); stand(boy, 0.38, 0.1, -0.06);
        const k = during(t, 0.2, 1e9, 0.3);
        for (const [who, i, s] of [[girl, 0, 0], [boy, 1, 1.2]]) {
          look(who, 'happy', 'laugh');
          wave(who, i, k);
          armPose(who, 1 - i, 0.5, 0.2);
          who.body.rotation.z = 0.07 * Math.sin(T * 4 + s);
          bounce(who, 0.04, s, 4);
        }
        break;
      }
      case 'it':
      default: {
        // It can fly: the little bird hops, takes off, and flies round and round between the two of them.
        const b = this.bird;
        const off = 0.85;
        const a = ((t - off - 0.3) / 2.9) * Math.PI * 2;
        const fx = 0.3 * Math.sin(a), fz = 0.06 + 0.28 * Math.cos(a), fy = 0.76 + 0.08 * Math.sin(a * 2);
        const up = ramp(t, off, off + 0.5), k = ramp(t, off + 0.25, off + 0.8);
        const hop = t < off ? 0.07 * Math.abs(Math.sin(t * 9)) : 0;
        b.group.visible = true;
        b.group.position.set(lerp(0, fx, k), lerp(0.13 + hop, fy, up), lerp(0.36, fz, k));
        b.group.rotation.set(-0.5 * up * (1 - k), lerp(0.3 * Math.sin(t * 4) * (1 - up), Math.atan2(0.3 * Math.cos(a), -0.28 * Math.sin(a)), k), -0.2 * k);
        b.group.scale.setScalar(1.4 * pop(t, 0.1, 0.3));
        const beat = t < off ? 0.12 * Math.sin(T * 9) : 0.15 + 0.95 * Math.sin(T * 22);
        b.wings.forEach((wing, i) => { wing.rotation.z = (i ? 1 : -1) * beat; });
        const { x, y, z } = b.group.position;
        stand(boy, -1.04, 0.04, 0.55); stand(girl, 1.04, 0.04, -0.55);
        look(boy, 'open', up > 0.3 ? 'laugh' : 'smile'); look(girl, 'open', up > 0.3 ? 'laugh' : 'oh');
        gaze(boy, 0.9, y > 0.5 ? 0.2 : -0.6); gaze(girl, -0.9, y > 0.5 ? 0.2 : -0.6);
        boy.head.rotation.set(lerp(0.18, 0, up), 0.15, 0); girl.head.rotation.set(lerp(0.18, 0, up), -0.15, 0);
        // He points at it wherever it goes; she throws her hands up.
        armTo(boy, 1, x, y, z);
        armPose(girl, 0, 0.5 + 1.9 * up, 0.15); armPose(girl, 1, 0.5 + 1.9 * up, 0.15);
        bounce(girl, 0.04 * up, 1, 5);
        break;
      }
    }
  },

  /** The last step: the ten tags in two rows of five; each lights and hops as it is read. */
  bye(t, T, at, { blink, stand, bounce, wave, clap }, long = 12) {
    const { girl, boy } = this;
    const said = at.slice(0, 10);
    const now = at[10] ?? (said[9] ?? 5) + 0.6;
    stand(girl, -0.36, 0.06, 0.12); stand(boy, 0.36, 0.06, -0.12);

    // When each word is up: as the voice reads it, and once more, slowly, for the class to read along.
    const again = now + 2.6;
    const gap = Math.max(0.12, Math.min(0.62, (long - 0.9 - again) / 9));
    const turnOf = (j) => {
      const first = said[j] ?? 0.5 + j * 0.45;
      const next = j < 9 ? said[j + 1] ?? first + 0.45 : now;
      const up = Math.max(0.3, Math.min(0.55, next - first + 0.08));
      return Math.max(hump(t, first, up), hump(t, again + j * gap, Math.max(0.26, Math.min(0.55, gap + 0.08))));
    };

    const flown = smooth(t / 0.4);
    const cheer = during(t, now, now + 2.4, 0.25);
    let lit = -1, most = 0;
    this.tags.forEach((_, j) => {
      const a = slot(j), b = cell(j);
      const k = turnOf(j);
      if (k > most) { most = k; lit = j; }
      const dance = 0.045 * cheer * Math.sin(T * 7 - (j % 5) * 0.9);
      // The top row's words hop up, the bottom row's down: neither covers the other row.
      this.tag(j, lerp(a.x, b.x, flown), lerp(a.y, b.y, flown) + (j < 5 ? 0.05 : -0.05) * k + dance, lerp(a.z, b.z, flown) + 0.25 * k, a.turn * (1 - flown), lerp(1, GRID.size, flown) * (1 + 0.25 * k), 0.95 * k + 0.35 * cheer);
      this.faces[j].emissiveIntensity = 0.45 * k + 0.15 * cheer;
    });

    // The children look up at the word being read, and clap at the end.
    const up = lit >= 0 ? cell(lit) : null;
    for (const [who, i, s] of [[girl, 0, 0], [boy, 1, 1.3]]) {
      if (cheer > 0.3) { look(who, 'happy', 'laugh'); clap(who, now, 2.8); bounce(who, 0.05, s, 2.8 * Math.PI); who.head.rotation.x = -0.1; }
      else if (t < now) {
        blink(who, 'laugh');
        const side = up ? clamp01(Math.abs(up.x - who.group.position.x) / 1.2) * Math.sign(up.x - who.group.position.x) : 0;
        gaze(who, side, 1);
        who.head.rotation.set(-0.3, 0.3 * side, 0);
        if (up && who === (up.x < 0 ? girl : boy)) armTo(who, up.x < 0 ? 0 : 1, up.x, up.y - 0.2, up.z);
      } else {
        blink(who, 'laugh');
        wave(who, i, during(t, now + 2.4, 1e9, 0.3));
        gaze(who, 0, t > again ? 0.8 : 0);
        who.head.rotation.x = t > again ? -0.2 : 0;
        bounce(who, 0.035, s, 4);
      }
    }
    if (cheer > 0) this.burst(0, 16, 0, GRID.top - GRID.drop / 2, GRID.z + 0.3, 1.7, ((t - now) % 1.2) / 1.2, '#ff5a8a');
  },

  remove() { this.el.removeObject3D('mesh'); },
});
