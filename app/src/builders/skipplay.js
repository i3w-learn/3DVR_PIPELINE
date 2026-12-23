/**
 * Skip counting on a plain page (tools/build/skipcount.js): one lesson, one
 * thing, `skipplay`. Nothing else is in the room.
 *
 *   the stage    a low wide stand of two steps close to the child
 *   the track    on the front step: ten big number blocks to land on, and the
 *                numbers that are skipped, small and pale, between them. A
 *                frog leaps from block to block, over the small ones, and
 *                leaves the line of its leap behind it
 *   the board    on the back step, in the middle: the group that is added.
 *                Pairs of chappals (twos), painted hands (fives), ten-rupee
 *                notes (tens), one for each number, in two rows of five
 *   the child    on the left: throws each group to the board, and cheers
 *   the number   on the right: how many there are now, one big solid numeral
 *
 * In a number's step the group flies from the child's hand, stands big before
 * the board, and lands in its place in the very moment the frog lands on its
 * block and the numeral changes: the moment the voice says the number.
 *
 * Every place is written in the points of the flat teacher picture (1280 by
 * 720; see `at`), because that is where the lesson is judged: what is at
 * point (617, 187) in this file is at that point in the picture.
 *
 * Everything moves on the step's own clock (lesson-seconds.js) and is a pure
 * sum of it: every headset shows the same moment, Pause holds it, and Back
 * and Next can go anywhere. The plan (`plan`, JSON) says what each step is
 * and, for each language's clip, the seconds at which its words are said.
 *
 * The child, the letters and the frog are the ones made for the sight words
 * and the frogs-on-a-log lessons, copied here so that neither depends on the
 * other. The note is the library's `realnote10`.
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
/** One mesh of plain colours that no light changes. */
function plain(parts) {
  plainStuff ??= new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, side: THREE.DoubleSide });
  return quiet(new THREE.Mesh(mergeParts(parts), plainStuff));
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
function setLine(font, text, more = 0) {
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
      if (!glyph) { console.warn(`[skipplay] no outline for "${char}"`); continue; }
      word.shapes.push(...glyphShapes(glyph, unitsPerEm, pen));
      pen += glyph.advance / unitsPerEm + TRACK + more;
    }
    word.text += char;
    word.to = pen - TRACK - more;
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
function solidWord(font, text, { depth = 0.2, curve = 10, round = 3, track = 0 } = {}) {
  const { words } = setLine(font, text, track);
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
  hindiFace ??= new FontFace('SkipHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load()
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
    const font = `${SIZE}px "SkipHindi", sans-serif`;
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
    { geometry: ball(R, 28, 20), matrix: place(0, 0, 0, { sy: 0.96, sz: 0.95 }), color: skin, shade: [0.86, 1.06] },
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
/* --------------------------------------------------------------- the frog -- */

/** A frog's balls are small in the picture: fewer sides than the big frogs of the log have. */
const ballf = (r, across = 16, down = 12) => ball(r, Math.max(6, Math.round(across * 0.75)), Math.max(4, Math.round(down * 0.75)));

/** How wide the frog is in its own units, toe to toe: `size` is this in metres. */
const FROG_WIDE = 0.92;
/** How high its eyes are, in the same units: they are drawn flat about this height to blink. */
const EYE_Y = 0.668;

/**
 * The frog's shapes: its body with everything on it that does not move, its
 * eyes, and its throat. Every frog of the same colours is the same shape, so
 * each is made once and all of them wear it: a lesson has a frog for every
 * part a frog plays, and forty frogs' worth of triangles would be forty times
 * what five frogs need.
 */
const frogs = new Map();
function frogShapes(green, belly, toes) {
  const key = `${green} ${belly} ${toes}`;
  if (frogs.has(key)) return frogs.get(key);
  const dark = mix(green, '#1f5a1c', 0.45);
  const parts = [];

  // The body, and the pale belly that shows in front.
  parts.push({ geometry: ballf(0.31, 22, 16), matrix: place(0, 0.27, -0.02, { sy: 0.86, sz: 0.95 }), color: green, shade: [0.74, 1.05] });
  parts.push({ geometry: ballf(0.25, 20, 14), matrix: place(0, 0.225, 0.115, { sx: 0.9, sy: 0.86, sz: 0.64 }), color: belly, shade: [0.88, 1.03] });
  // The head: wide and low, green on top with a pale chin.
  parts.push({ geometry: ballf(0.29, 26, 18), matrix: place(0, 0.47, 0.03, { sx: 1.12, sy: 0.7, sz: 0.98 }), color: green, shade: [0.88, 1.08] });
  parts.push({ geometry: ballf(0.262, 22, 14), matrix: place(0, 0.41, 0.07, { sx: 1.0, sy: 0.46, sz: 0.9 }), color: belly, shade: [0.92, 1.04] });
  // Its smile: a curve that lies on the face and turns up into the cheeks.
  {
    const R = 0.26, lean = 0.77, span = 1.9;
    parts.push({
      geometry: new THREE.TorusGeometry(R, 0.0115, 6, 22, span),
      matrix: place(0, 0.432 + R * Math.cos(lean), 0.316 - R * Math.sin(lean), { rx: -lean, rz: -Math.PI / 2 - span / 2 }),
      color: '#2c5a22',
    });
  }
  for (const side of [-1, 1]) {
    // A bump for each eye, on top of the head.
    parts.push({ geometry: ballf(0.128, 16, 12), matrix: place(side * 0.168, 0.652, 0.055), color: green, shade: [0.9, 1.08] });
    // A rosy cheek and a nostril.
    parts.push({ geometry: ballf(0.05, 12, 8), matrix: place(side * 0.262, 0.44, 0.196, { ry: side * 0.75, sy: 0.62, sz: 0.3 }), color: '#ff9aa6' });
    parts.push({ geometry: ballf(0.011, 8, 6), matrix: place(side * 0.045, 0.548, 0.293), color: dark });
    // An arm down to a hand with three round fingers.
    parts.push({ geometry: ballf(0.068, 12, 10), matrix: place(side * 0.215, 0.15, 0.2, { rz: side * 0.16, sy: 2.1 }), color: green, shade: [0.8, 1.04] });
    parts.push({ geometry: ballf(0.082, 12, 8), matrix: place(side * 0.232, 0.03, 0.285, { sx: 1.1, sy: 0.36, sz: 1.15 }), color: green, shade: [0.86, 1.02] });
    for (const [dx, dz] of [[-0.06, 0.06], [0, 0.092], [0.06, 0.06]]) {
      parts.push({ geometry: ballf(0.034, 8, 6), matrix: place(side * 0.232 + dx, 0.032, 0.285 + dz, { sy: 0.8 }), color: toes, shade: [0.9, 1.04] });
    }
    // A folded back leg, and its long foot turned out.
    parts.push({ geometry: ballf(0.17, 16, 12), matrix: place(side * 0.33, 0.165, -0.06, { sx: 0.62, sy: 0.78, sz: 1.05 }), color: green, shade: [0.7, 1.0] });
    parts.push({ geometry: ballf(0.1, 12, 8), matrix: place(side * 0.365, 0.03, 0.11, { ry: side * 0.3, sx: 0.72, sy: 0.3, sz: 1.45 }), color: green, shade: [0.84, 1.0] });
    for (const [dx, dz] of [[-0.045, 0.125], [0.008, 0.155], [0.058, 0.12]]) {
      parts.push({ geometry: ballf(0.034, 8, 6), matrix: place(side * (0.385 + dx), 0.032, 0.12 + dz, { sy: 0.8 }), color: toes, shade: [0.9, 1.04] });
    }
  }
  // Darker spots on its back, for whoever looks from above or behind.
  for (const [x, y, z, r] of [[0.1, 0.5, -0.2, 0.06], [-0.13, 0.46, -0.22, 0.05], [0.0, 0.36, -0.3, 0.055], [-0.08, 0.61, -0.14, 0.04], [0.16, 0.34, -0.25, 0.04]]) {
    parts.push({ geometry: ballf(r, 8, 6), matrix: place(x, y, z, { sz: 0.45 }), color: dark });
  }

  // The eyes: white, with a big dark middle that looks at the child and a spark of light in it.
  const eyes = [];
  for (const side of [-1, 1]) {
    eyes.push({ geometry: ballf(0.103, 18, 14), matrix: place(side * 0.168, 0, 0.115), color: '#ffffff', shade: [0.93, 1.0] });
    eyes.push({ geometry: ballf(0.06, 14, 10), matrix: place(side * 0.158, 0.002, 0.178, { sz: 0.82 }), color: '#1b1612' });
    eyes.push({ geometry: ballf(0.021, 8, 6), matrix: place(side * 0.158 + 0.026, 0.03, 0.224), color: '#ffffff' });
    eyes.push({ geometry: ballf(0.01, 6, 4), matrix: place(side * 0.158 - 0.02, -0.018, 0.226), color: '#ffffff' });
  }

  const made = {
    body: mergeParts(parts),
    eyes: mergeParts(eyes),
    throat: mergeParts([{ geometry: ballf(0.088, 16, 12), matrix: place(0, 0, 0), color: belly, shade: [0.92, 1.05] }]),
  };
  frogs.set(key, made);
  return made;
}

/* -------------------------------------------------------- the picture -- */

/** The flat teacher picture: its focal length and its middle, in its own points; the eye is 1.25 m up. */
const F = 437, MID = 640, LEVEL = 360, EYE = 1.25;
/** The place that is seen at point (`x`, `y`) of the picture, `d` metres in front of the child. */
const at = (x, y, d) => new THREE.Vector3(((x - MID) / F) * d, EYE - ((y - LEVEL) / F) * d, -d);
/** How many metres `n` points are, `d` metres off. */
const len = (n, d) => (n / F) * d;

/** The two steps of the stand: how high, and where each begins and ends in front of the child. */
const FRONT = { top: 0.55, from: 1.58, to: 2.34, half: 2.12 };
const BACK = { top: 0.95, from: 2.3, to: 3.05, half: 2.42 };

/** Where the child stands, how far off, and how much bigger than a 1.05 m doll. */
const KID = { x: 256, d: 2.5, size: 1.26 };

/** The board, and the two rows of five on it. */
const BOARD = { left: 354, right: 880, top: 98, bottom: 412, d: 2.74 };
const ROWS = [177, 327];
/** The middle of the board, where a group stands big. */
const HERO = { x: 617, y: 250, d: 2.05 };

/** Where the numeral stands, how tall and how wide it may be. */
const NUM = { x: 1014, y: 210, high: 168, wide: 184, d: 2.5 };
const HINDI = { x: 1014, y: 338, tall: 34 };

/** The track: where the frog starts, where its first block is, how far to the next. */
const ROAD = { pad: 190, first: 276, pitch: 82, d: 1.76, wide: 52, high: 56, small: 28, deep: 0.07 };
const blockX = (i) => (i < 0 ? ROAD.pad : ROAD.first + ROAD.pitch * i);
const GROUND = LEVEL + (F * (EYE - FRONT.top)) / ROAD.d;
/** How high (in the picture) the frog's feet are on block `i`; -1 is the pad it starts from. */
const topY = (i) => GROUND - (i < 0 ? 10 : ROAD.high);

/** The last page: the three finished sets, and a block under each. */
const SETS = [466, 714, 962];

/* ---------------------------------------------------- the three groups -- */

/** A stuff of its own for one group: `userData.pale` (0 to 1) washes it out towards white. */
function washable(make) {
  const m = make;
  m.userData.pale = { value: 0 };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uPale = m.userData.pale;
    shader.fragmentShader = `uniform float uPale;\n${shader.fragmentShader}`.replace('#include <dithering_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), uPale);\n#include <dithering_fragment>');
  };
  m.customProgramCacheKey = () => 'skipplay-wash';
  return m;
}

/** Ten pairs, each its own two colours: the sole and the straps. */
const CHAPPALS = [
  ['#e8372c', '#ffd23f'], ['#1f7fe0', '#ffffff'], ['#23a455', '#ffd23f'], ['#f08a12', '#7a3fd0'], ['#d9358f', '#ffffff'],
  ['#7a4fd6', '#ffd23f'], ['#12a3b0', '#ff5a4a'], ['#e0b000', '#1f6fd0'], ['#c2362c', '#8fe0d0'], ['#2b4fb5', '#ff9ac0'],
];
/** A left chappal seen from above, one unit from heel to toe, its big toe to the right; `side` -1 turns it into a right one. */
function chappalParts([sole, strap], side, x) {
  const outline = (k) => {
    const pts = [[0.02, 0.5], [0.13, 0.44], [0.175, 0.28], [0.15, 0.08], [0.105, -0.12], [0.125, -0.32], [0.08, -0.46], [-0.01, -0.5], [-0.1, -0.45], [-0.135, -0.3], [-0.125, -0.1], [-0.165, 0.1], [-0.175, 0.28], [-0.11, 0.43]];
    const curve = new THREE.CatmullRomCurve3(pts.map(([a, b]) => new THREE.Vector3(a * k * side, b * (1 - (1 - k) * 0.4), 0)), true);
    return new THREE.Shape(curve.getPoints(48).map((p) => new THREE.Vector2(p.x, p.y)));
  };
  const strapTo = (sx, sy) => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0.015 * side, 0.3, 0.07), new THREE.Vector3(sx * 0.62 * side, 0.19, 0.2), new THREE.Vector3(sx * side, sy, 0.05),
  ), 7, 0.026, 6);
  return [
    { geometry: new THREE.ExtrudeGeometry(outline(1), { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }), matrix: place(x, 0, 0), color: sole, shade: [0.9, 1.04] },
    { geometry: new THREE.ShapeGeometry(outline(0.76)), matrix: place(x, 0, 0.0635), color: mix(sole, '#fff3dc', 0.5) },
    { geometry: strapTo(0.16, 0.0), matrix: place(x, 0, 0), color: strap },
    { geometry: strapTo(-0.16, 0.02), matrix: place(x, 0, 0), color: strap },
    { geometry: ball(0.04, 8, 6), matrix: place(x + 0.015 * side, 0.3, 0.085), color: strap },
  ];
}
function pair(colours) {
  const root = new THREE.Group();
  const stuff = washable(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, toneMapped: false }));
  const parts = [[1, -0.205], [-1, 0.205]].map(([side, x]) => quiet(new THREE.Mesh(mergeParts(chappalParts(colours, side, x)), stuff)));
  root.add(...parts);
  return { root, parts, stuff };
}

const PAINTS = ['#e5352b', '#1d86e0', '#f29a0c', '#1fa556', '#c936a0', '#0fa5b5', '#ef5a28', '#7a4fd6', '#d9a900', '#e23d74'];
/** A finger: a rounded stick `long` and `w` wide, from its base at (x, y), leaning `deg` degrees to the left. */
function finger(x, y, long, w, deg) {
  const s = new THREE.Shape();
  s.absarc(0, w / 2, w * 0.47, Math.PI, Math.PI * 2, false);
  s.absarc(0, long - w / 2, w / 2, 0, Math.PI, false);
  s.closePath();
  return { geometry: new THREE.ShapeGeometry(s, 8), x, y, deg };
}
/** A painted hand, one unit from the heel of the palm to the longest fingertip: a palm and five fingers clear of it. */
function hand(colour, side) {
  const root = new THREE.Group();
  const stuff = washable(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, side: THREE.DoubleSide }));
  const palmPts = [[-0.2, -0.02], [-0.06, 0.055], [0.09, 0.05], [0.215, -0.03], [0.235, -0.2], [0.19, -0.4], [0.07, -0.495], [-0.08, -0.49], [-0.2, -0.38], [-0.25, -0.2]];
  const palm = new THREE.Shape(new THREE.CatmullRomCurve3(palmPts.map(([a, b]) => new THREE.Vector3(a, b, 0)), true).getPoints(36).map((p) => new THREE.Vector2(p.x, p.y)));
  const pale = mix(colour, '#ffffff', 0.4);
  const crease = (r, x, y, from, span) => ({ geometry: new THREE.RingGeometry(r - 0.007, r + 0.007, 14, 1, from, span), matrix: place(x, y, 0.004), color: pale });
  const parts = [quiet(new THREE.Mesh(mergeParts([
    { geometry: new THREE.ShapeGeometry(palm), matrix: place(0, 0, 0), color: colour },
    crease(0.2, -0.24, -0.34, 0.15, 1.15), crease(0.2, 0.06, 0.09, 3.7, 1.5),
  ]), stuff))];
  for (const f of [finger(-0.255, -0.15, 0.32, 0.125, 48), finger(-0.165, 0.055, 0.35, 0.112, 10), finger(-0.045, 0.1, 0.4, 0.115, 2), finger(0.078, 0.092, 0.36, 0.112, -6), finger(0.19, 0.02, 0.29, 0.1, -17)]) {
    const m = quiet(new THREE.Mesh(mergeParts([{ geometry: f.geometry, matrix: place(0, 0, 0), color: colour }]), stuff));
    m.position.set(f.x, f.y, 0.002);
    m.rotation.z = f.deg * DEG;
    parts.push(m);
  }
  const turn = new THREE.Group();
  turn.scale.x = side;
  turn.add(...parts);
  root.add(turn);
  return { root, parts, stuff };
}

/** A ten-rupee note, one unit wide: the library's own note, washed out when it waits. Its picture arrives a moment later (`dress`). */
const NOTE_HIGH = 63 / 123;
let noteSheet = null;
function note() {
  const root = new THREE.Group();
  const edge = washable(new THREE.MeshBasicMaterial({ color: '#7a4a28', fog: false, toneMapped: false }));
  const back = quiet(new THREE.Mesh(noteSheet ??= new THREE.PlaneGeometry(1, NOTE_HIGH), edge));
  back.scale.set(1.018, 1.034, 1);
  back.position.z = -0.006;
  root.add(back);
  return { root, parts: [], stuff: edge, more: null };
}

/* ------------------------------------------------------------ the parts -- */

const PARTS = {
  twos: { by: 2, ink: '#d9401f', pale: '#ffe3d2' },
  fives: { by: 5, ink: '#c2267c', pale: '#fbdcec' },
  tens: { by: 10, ink: '#12805a', pale: '#d3efe0' },
};
const KEYS = Object.keys(PARTS);

/** Place `i` (0 to 9) of a part's two rows: the middle of the group in the picture, its size in points, how far off. */
function slot(key, i) {
  const c = i % 5, r = i < 5 ? 0 : 1;
  if (key === 'tens') return { x: 463 + 77 * c, y: ROWS[r], s: 186, d: 2.66 - 0.014 * i };
  return { x: 617 + (c - 2) * 101, y: ROWS[r], s: 118, d: 2.66 };
}
/** How big a group stands before the board, and beside the numeral. */
const BIG = { twos: 284, fives: 292, tens: 452 };

AFRAME.registerComponent('skipplay', {
  schema: {
    /** JSON: the pages' colours, and each step's act, part, number and seconds (tools/build/skipcount.js). */
    plan: { type: 'string', default: '{}' },
  },

  init() {
    this.plan = JSON.parse(this.data.plan || '{}');
    const root = new THREE.Group();
    this.root = root;
    this.el.setObject3D('mesh', root);
    // Everything below is told in places of the room: the entity itself stands where the stand is.
    root.position.copy(this.el.object3D.position).multiplyScalar(-1);

    // The page: one colour all round.
    this.page = new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
    quiet(this.page);
    this.page.renderOrder = -9;
    this.page.frustumCulled = false;
    root.add(this.page);
    this.pageOf = Object.fromEntries(Object.entries(this.plan.pages ?? {}).map(([k, v]) => [k, new THREE.Color(v)]));

    // The stand: two long low steps.
    const slab = ({ top, from, to, half }, low) => {
      const g = new THREE.ExtrudeGeometry(roundedRect(half * 2, to - from, 0.16), { depth: top - low - 0.05, bevelEnabled: false, curveSegments: 8 });
      g.rotateX(-Math.PI / 2);
      const lid = new THREE.ExtrudeGeometry(roundedRect(half * 2 + 0.05, to - from + 0.05, 0.18), { depth: 0.05, bevelEnabled: false, curveSegments: 8 });
      lid.rotateX(-Math.PI / 2);
      const z = -(from + to) / 2;
      return [{ geometry: g, matrix: place(0, low, z), color: '#f6bf97', shade: [0.86, 1.02] }, { geometry: lid, matrix: place(0, top - 0.05, z), color: '#fff8ec' }];
    };
    const stand = solid([...slab(FRONT, 0), ...slab(BACK, 0)], false);
    stand.userData.receiveShadow = true;
    root.add(stand);

    // The board.
    this.board = new THREE.Group();
    {
      const w = len(BOARD.right - BOARD.left, BOARD.d), h = len(BOARD.bottom - BOARD.top, BOARD.d);
      const foot = at((BOARD.left + BOARD.right) / 2, BOARD.bottom, BOARD.d);
      this.board.position.copy(foot);
      const panel = (grow, z, color, deep) => ({ geometry: new THREE.ExtrudeGeometry(roundedRect(w + grow, h + grow, 0.12), { depth: deep, bevelEnabled: false, curveSegments: 6 }), matrix: place(0, h / 2, z), color });
      this.board.add(plain([panel(0.07, -0.05, '#eab07f', 0.04), panel(0, -0.01, '#fffdf8', 0.01)]));
      const shelf = len(1, BOARD.d);
      this.ledges = solid([ROWS[0] + 66, ROWS[1] + 66].map((y) => ({ geometry: new THREE.BoxGeometry(w * 0.95, shelf * 6, 0.09), matrix: place(0, shelf * (BOARD.bottom - y), 0.045), color: '#eab07f' })), false);
      this.board.add(this.ledges);
    }
    root.add(this.board);

    // The child, and the paint on both palms.
    this.kid = child({ girl: true, skin: '#dba274', hair: '#2a1710', size: KID.size, cloth: '#17a6a8', trim: '#ffd23c', bag: '#7a4fd0' });
    this.kidAt = at(KID.x, LEVEL + (F * (EYE - BACK.top)) / KID.d, KID.d);
    this.paint = new THREE.MeshBasicMaterial({ color: PAINTS[0], fog: false, toneMapped: false });
    this.palms = this.kid.arms.map((arm) => { const m = quiet(new THREE.Mesh(ball(0.053, 10, 8), this.paint)); m.position.set(0, -0.293, 0); arm.add(m); return m; });
    root.add(this.kid.group);

    // The frog.
    const made = frogShapes('#58bf35', '#f7f3a6', '#b5e56a');
    this.frog = new THREE.Group();
    this.frogBody = new THREE.Group();
    this.frogEyes = quiet(new THREE.Mesh(made.eyes, flatMaterial()));
    this.frogEyes.position.y = EYE_Y;
    this.frogThroat = quiet(new THREE.Mesh(made.throat, flatMaterial()));
    this.frogThroat.position.set(0, 0.345, 0.172);
    this.frogBody.add(quiet(new THREE.Mesh(made.body, flatMaterial()), true), this.frogEyes, this.frogThroat);
    this.frog.add(this.frogBody);
    root.add(this.frog);

    // The groups: ten of each, and one more of each to stand under the numeral.
    this.groups = {
      twos: [...CHAPPALS, CHAPPALS[0]].map(pair),
      fives: [...PAINTS, PAINTS[0]].map((c, i) => hand(c, 1)),
      tens: Array.from({ length: 11 }, note),
    };
    for (const key of KEYS) root.add(...this.groups[key].map((g) => g.root));
    this.fetchNote();

    this.glow = sprite(softDot(), '#ffc94a');
    this.numGlow = sprite(softDot(), '#ffffff');
    this.dots = Array.from({ length: 18 }, () => sprite(softDot(), '#ffffff'));
    root.add(this.glow, this.numGlow, ...this.dots);

    // The line of each leap: one arch, used ten times, and one that is drawn as the frog goes.
    const w = len(ROAD.pitch, ROAD.d), h = len(46, ROAD.d);
    const arch = () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => new THREE.Vector3((i / 12) * w, h * (1 - ((i / 12) * 2 - 1) ** 2), 0))), 24, len(2.6, ROAD.d), 5);
    this.archStuff = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, toneMapped: false });
    const one = arch();
    // The first leap goes up, from the pad to the first block: a line of its own.
    const up = [at(blockX(-1), topY(-1), ROAD.d), at(blockX(0), topY(0), ROAD.d)], peak = at(0, topY(0) - 46, ROAD.d).y;
    const first = new THREE.TubeGeometry(new THREE.CubicBezierCurve3(
      new THREE.Vector3(0, 0, 0), new THREE.Vector3((up[1].x - up[0].x) * 0.15, (peak - up[0].y) * 1.15, 0),
      new THREE.Vector3((up[1].x - up[0].x) * 0.8, (peak - up[0].y) * 1.15, 0), new THREE.Vector3(up[1].x - up[0].x, up[1].y - up[0].y, 0),
    ), 24, len(2.6, ROAD.d), 5);
    this.arches = Array.from({ length: 10 }, (_, i) => {
      const m = quiet(new THREE.Mesh(i ? one : first, this.archStuff));
      const from = at(blockX(i - 1), topY(i - 1), ROAD.d);
      m.position.set(from.x, from.y, -ROAD.d - 0.07);
      m.visible = false;
      return m;
    });
    root.add(...this.arches);

    this.ready = false;
    this.hindi = new Map();
    loadOutlines().then((font) => { if (!this.left) { this.write(font); this.ready = true; } }).catch((e) => console.warn('[skipplay]', e));
  },

  /** The library's ten-rupee note: its picture is put on every note here. */
  fetchNote() {
    const loader = new THREE.GLTFLoader();
    const draco = this.el.sceneEl.systems['gltf-model']?.getDRACOLoader?.();
    if (draco) loader.setDRACOLoader(draco);
    loader.load('assets/models/realnote10.glb', ({ scene }) => {
      if (this.left) return;
      const box = new THREE.Box3().setFromObject(scene), dims = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
      for (const n of this.groups.tens) {
        const copy = scene.clone(true);
        const holder = new THREE.Group();
        n.more = [];
        copy.position.sub(mid);
        copy.traverse((o) => {
          if (!o.isMesh) return;
          quiet(o);
          if (o.material.map) o.material.map.anisotropy = 8;
          o.material = washable(new THREE.MeshBasicMaterial({ map: o.material.map ?? null, color: o.material.map ? '#ffffff' : o.material.color, fog: false, toneMapped: false }));
          o.material.userData.pale = n.stuff.userData.pale;
        });
        holder.add(copy);
        holder.scale.setScalar(1 / dims.x);
        n.root.add(holder);
      }
    }, undefined, (e) => console.warn(`[skipplay] no note: ${e?.message ?? e}`));
  },

  /** Everything that is written: the numerals, the title, and the numbers on the track. */
  write(font) {
    const { root } = this;
    const tone = Object.fromEntries(KEYS.map((k) => [k, new THREE.MeshStandardMaterial({ color: PARTS[k].ink, roughness: 0.5, emissive: PARTS[k].ink, emissiveIntensity: 0.12, toneMapped: false })]));
    this.tone = tone;

    this.shapes = new Map();
    const solidMesh = (text, material) => {
      if (!this.shapes.has(text)) this.shapes.set(text, solidWord(font, text, { depth: 0.08, curve: 7, round: 2, track: /^\d/.test(text) ? 0.02 : 0 }));
      const m = quiet(new THREE.Mesh(this.shapes.get(text), material), true);
      m.visible = false;
      root.add(m);
      return m;
    };
    this.numerals = {};
    for (const key of KEYS) for (let i = 1; i <= 10; i += 1) this.numerals[`${key}${i}`] = solidMesh(String(PARTS[key].by * i), tone[key]);
    this.title = ['SKIP', 'COUNTING'].map((w) => solidMesh(w, tone.twos));

    // The track of each part. A block is pale until the frog lands on it.
    const { d, wide, high, small, deep } = ROAD;
    const slabOf = (w, h, r) => {
      const g = new THREE.ExtrudeGeometry(roundedRect(len(w, d) - 0.012, len(h, d) - 0.012, len(r, d)), { depth: deep, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1, curveSegments: 4 });
      g.translate(0, len(h, d) / 2, -deep);
      return g;
    };
    const big = mergeParts([{ geometry: slabOf(wide, high, 9), matrix: place(0, 0, 0), color: '#ffffff', shade: [0.9, 1.02] }]);
    /** A number, flat, its middle at 0 and `cap` points tall, or smaller to go into `most`. */
    const digits = (text, cap, most) => {
      const set = setLine(font, text);
      const em = Math.min(len(cap, d) / 0.714, len(most, d) / set.wide);
      const g = flatLetters(set.words.flatMap((w) => w.shapes), set.wide / 2, 0.03);
      g.translate(0, -0.357, 0);
      g.scale(em, em, em);
      return g;
    };
    this.white = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, toneMapped: false });
    this.tracks = {};
    for (const key of KEYS) {
      const { by, ink, pale } = PARTS[key];
      const g = new THREE.Group();
      const stuff = (color) => new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.85, toneMapped: false });
      const track = { group: g, blocks: [], pale: stuff(pale), full: stuff(ink), ink: new THREE.MeshBasicMaterial({ color: ink, fog: false, toneMapped: false }) };
      const between = [], figures = [];
      const X = (px) => ((px - MID) / F) * d;
      for (let i = 0; i < 10; i += 1) {
        const block = new THREE.Group();
        block.position.set(X(blockX(i)), 0, 0);
        const body = quiet(new THREE.Mesh(big, track.pale), true);
        const n = quiet(new THREE.Mesh(digits(String(by * (i + 1)), 31, wide - 5), track.ink));
        n.position.set(0, len(high / 2, d), 0.009);
        block.add(body, n);
        g.add(block);
        track.blocks.push({ block, body, n });
        // What is jumped over: the numbers between, small and pale.
        const middle = blockX(i) - ROAD.pitch / 2 - (i ? 0 : 0);
        const room = ROAD.pitch - wide - 3;
        if (by === 2) {
          between.push({ geometry: slabOf(small, small, 6), matrix: place(X(middle), 0, 0), color: '#e6ddd0', shade: [0.92, 1.03] });
          const f = digits(String(2 * i + 1), 15, small - 6);
          f.translate(X(middle), len(small / 2, d), 0.009);
          figures.push({ geometry: f, matrix: place(0, 0, 0), color: '#8d8274' });
        } else {
          for (let k = 1; k < by; k += 1) {
            const step = room / (by - 1);
            between.push({ geometry: new THREE.CylinderGeometry(len(step * 0.34, d), len(step * 0.34, d), len(17, d), 7), matrix: place(X(middle - room / 2 + step * (k - 0.5)), len(8.5, d), -0.03), color: '#b8a48a' });
          }
        }
      }
      g.add(solid(between, false));
      if (figures.length) g.add(plain(figures));
      g.position.set(0, FRONT.top, -d + deep / 2);
      g.visible = false;
      root.add(g);
      this.tracks[key] = track;
    }
    // The pad the frog starts from, and the three blocks of the last page.
    this.pad = solid([{ geometry: new THREE.CylinderGeometry(len(33, d), len(35, d), len(10, d), 20), matrix: place(0, len(5, d), 0, { sz: 0.6 }), color: '#8fcf5a' }], true);
    this.pad.position.set(((ROAD.pad - MID) / F) * d, FRONT.top, -d);
    this.ends = SETS.map((x, i) => {
      const m = quiet(new THREE.Mesh(big, new THREE.MeshStandardMaterial({ color: PARTS[KEYS[i]].ink, vertexColors: true, roughness: 0.85, toneMapped: false })), true);
      m.position.set(((x - MID) / F) * d, FRONT.top, -d + deep / 2);
      m.scale.set(1.9, 0.72, 1);
      return m;
    });
    root.add(this.pad, ...this.ends);
  },

  /** A small line of Hindi, made the first time it is wanted. */
  hindiOf(text, color) {
    const key = `${text} ${color}`;
    if (!this.hindi.has(key)) {
      const m = hindiLine(text, len(HINDI.tall, NUM.d), color);
      this.hindi.set(key, m);
      this.root.add(m);
    }
    return this.hindi.get(key);
  },
  showHindi(text, color, x, y, k) {
    const m = this.hindiOf(text, color);
    if (!m.userData.ready || k < 0.01) return;
    m.visible = true;
    m.position.copy(at(x, y, NUM.d));
    m.scale.set(m.userData.wide * k, m.userData.high * k, 1);
  },

  /** Stand a group at a point of the picture: `s` is its size in points (a pair's and a hand's height, a note's width). */
  put(key, i, { x, y, s, d, turn = 0, spin = 0, pale = 0 }) {
    const g = this.groups[key][i];
    if (s < 0.5) return g;
    g.root.visible = true;
    g.root.position.copy(at(x, y, d));
    g.root.rotation.set(0, spin, turn);
    g.root.scale.setScalar(len(s, d));
    g.stuff.userData.pale.value = pale;
    return g;
  },

  /** The numeral of a part's `i`-th landing, at its own place; `k` is its size, `hop` how far up it is. */
  number(key, i, k = 1, hop = 0, where = NUM) {
    const m = this.numerals[`${key}${i}`];
    if (!m || k < 0.01) return;
    const { wide, high } = m.geometry.userData;
    const em = Math.min(len(where.high, where.d) / high, len(where.wide, where.d) / wide) * k * (1 + 0.1 * hop);
    m.visible = true;
    m.position.copy(at(where.x, where.y - 14 * hop, where.d));
    m.scale.setScalar(em);
    // Turned a little to the child: from the seat its face is seen and not its side.
    m.rotation.y = -0.22 * Math.atan2(where.x - MID, F);
  },

  /** A burst of dots, of paint or of joy, round a point of the picture. */
  burst(list, x, y, d, reach, u, colours) {
    if (u <= 0 || u >= 1) return;
    const out = 1 - (1 - u) * (1 - u);
    list.forEach((s, i) => {
      const a = (i / list.length) * Math.PI * 2 + rnd(i, 3) * 0.6;
      const far = reach * (0.75 + 0.45 * rnd(i, 5)) * (0.45 + 0.55 * out);
      s.visible = true;
      s.position.copy(at(x + Math.cos(a) * far, y - Math.sin(a) * far, d - 0.08));
      const size = len((10 + 14 * rnd(i, 7)) * Math.sin(Math.PI * Math.min(1, 0.25 + u * 0.75)), d);
      s.scale.set(size, size, 1);
      s.material.color.set(colours[i % colours.length]);
      s.material.opacity = Math.min(1, 2.4 * (1 - u));
    });
  },

  /** Sit the frog on a block, or have it part way (`k`, 0 to 1) through a leap from block `a` to block `b`. */
  sit(a, b = a, k = 0, t = 99) {
    const X = (i) => (i >= 100 ? SETS[i - 100] : blockX(i)), Y = (i) => (i >= 100 ? GROUND - ROAD.high * 0.72 : topY(i));
    const flying = k > 0 && k < 1;
    const far = Math.abs(X(b) - X(a));
    const e = flying ? k + 0.06 * Math.sin(k * Math.PI * 2) * -1 : k;
    const lift = Math.min(100, 27 + far * 0.13) * 4 * k * (1 - k) * (flying ? 1 : 0);
    const x = lerp(X(a), X(b), k >= 1 ? 1 : k <= 0 ? 0 : e), y = lerp(Y(a), Y(b), k >= 1 ? 1 : k);
    this.frog.position.copy(at(x, y - lift, ROAD.d));
    this.frog.position.z -= 0.0;
    const s = len(84, ROAD.d) / FROG_WIDE;
    // It squashes as it lands and stretches as it flies; it breathes when it sits.
    const land = hump(t, 0, 0.32), T = lessonSeconds();
    const tall = flying ? 1 + 0.16 * Math.sin(Math.PI * k) : 1 - 0.22 * land + 0.012 * Math.sin(T * 3);
    this.frog.scale.set((s * (1.5 - tall / 2)), s * tall, s * 0.8);
    const way = Math.sign(X(b) - X(a));
    this.frog.rotation.set(0, flying ? way * 0.75 * Math.min(1, 5 * k * (1 - k)) : 0, flying ? way * 0.34 * (0.5 - k) : 0);
    this.frogEyes.scale.y = !flying && (T + 1) % 3.7 < 0.13 ? 0.1 : 1;
    const puff = 1 + 0.05 * Math.sin(T * 4) + 0.9 * hump(t, 0.35, 0.5);
    this.frogThroat.scale.set(puff, puff, puff);
  },

  /** The track of a part: `done` blocks landed on (the last of them `since` seconds ago), the line of leap `leap` drawn to `k`. */
  track(key, done, since = 99, k = 1, sunk = 0) {
    const tr = this.tracks[key];
    tr.group.visible = sunk < 0.99;
    tr.group.position.y = FRONT.top - sunk * (len(ROAD.high, ROAD.d) + 0.02);
    tr.blocks.forEach(({ block, body, n }, i) => {
      const lit = i < done;
      body.material = lit ? tr.full : tr.pale;
      n.material = lit ? this.white : tr.ink;
      block.position.y = i === done - 1 ? -0.022 * hump(since, 0, 0.3) : 0;
      const big = i === done - 1 && lit ? 1 + 0.12 * hump(since, 0, 0.45) : 1;
      block.scale.set(big, big, 1);
    });
    this.archStuff.color.set(PARTS[key].ink).lerp(TINT.set('#ffffff'), 0.35);
    this.arches.forEach((m, i) => { m.visible = sunk < 0.01 && i < done; });
  },

  tick() {
    const dark = Boolean(this.el.sceneEl.getAttribute('sky-environment')?.blackout);
    this.page.visible = !dark;
    if (!this.ready || !showing(this.el)) return;
    const steps = this.plan.steps ?? [];
    const n = Math.max(0, Math.min(steps.length - 1, stepNumber() - 1));
    const step = steps[n] ?? { act: 'hello' };
    const t = stepSeconds(), T = lessonSeconds();
    const lang = spoken();
    const when = step.at?.[lang] ?? step.at?.en ?? [];
    const { kid } = this;

    /* Everything put away; the act then brings out what it needs. */
    rest(kid);
    kid.group.visible = true;
    kid.group.position.copy(this.kidAt);
    for (const p of this.palms) p.visible = false;
    for (const key of KEYS) { for (const g of this.groups[key]) g.root.visible = false; this.tracks[key].group.visible = false; }
    for (const g of [this.groups.twos[0], this.groups.fives[0]]) g.parts.forEach((p) => { p.position.z = p === g.parts[0] ? 0 : 0.002; p.scale.set(1, 1, 1); });
    this.groups.twos[0].parts.forEach((p) => { p.position.set(0, 0, 0); });
    for (const m of Object.values(this.numerals)) m.visible = false;
    for (const m of this.title) m.visible = false;
    for (const m of this.hindi.values()) m.visible = false;
    for (const m of this.arches) m.visible = false;
    for (const m of this.ends) m.visible = false;
    for (const m of [this.glow, this.numGlow, ...this.dots]) m.visible = false;
    this.pad.visible = true;
    this.board.visible = false;

    /* The page's colour: a new part's comes up as the part begins. */
    const mine = this.pageOf[step.page] ?? this.pageOf.twos, last = this.pageOf[steps[n - 1]?.page] ?? mine;
    if (mine) this.page.material.color.copy(last).lerp(mine, ramp(t, 0, 0.7));

    this[step.act](step, t, T, when, steps[n - 1]);
  },

  /* ------------------------------------------------- what the child does -- */

  blink(mouth = 'smile') { look(this.kid, this.kid && (lessonSeconds() + 2) % 3.6 < 0.13 ? 'shut' : 'open', mouth); },
  /** Both arms up, hopping: `k` is how much. */
  cheer(k) {
    const { kid } = this, T = lessonSeconds();
    if (k <= 0.02) return;
    for (const i of [0, 1]) armPose(kid, i, 0.22 + k * (2.2 + 0.25 * Math.sin(T * 9 + i)), 0.1);
    kid.group.position.y += 0.07 * k * Math.abs(Math.sin(T * 5.4));
    if (k > 0.5) look(kid, 'happy', 'laugh');
  },
  /** The near arm swings and points across to the board, or down to the track. */
  point(k, up = 1.75, forward = 0.35) { if (k > 0.02) armPose(this.kid, 1, 0.22 + k * (up - 0.22), forward * k); },
  /** Look towards the board (`side` 1) or at us (0). */
  face(side, up = 0) { this.kid.head.rotation.set(-0.12 * up, 0.42 * side, 0); gaze(this.kid, side, up); },
  /** Paint on the palms, for the hands. */
  painted(colour) { this.paint.color.set(colour); for (const p of this.palms) p.visible = true; },

  /** The board, standing `k` high, with its two ledges if the part wants them. */
  wall(key, k = 1) {
    this.board.visible = k > 0.01;
    this.board.scale.set(1, Math.max(0.001, k), 1);
    this.ledges.visible = key === 'twos';
  },

  /** The groups already in their places. `lift(i)` is how far each is up, `pale(i)` how washed out. */
  rows(key, count, lift = () => 0, pale = () => 0, size = 1) {
    for (let i = 0; i < count; i += 1) {
      const p = slot(key, i), h = lift(i);
      this.put(key, i, { ...p, y: p.y - 12 * h, s: p.s * size * (1 + 0.1 * h), turn: this.lean(key, i), d: p.d - (key === 'tens' ? 0.36 * Math.max(0, h - 1) : 0.1 * h), pale: pale(i) });
    }
  },
  /** No two are put down quite alike. */
  lean(key, i) { return key === 'twos' ? 0 : ((((i * 7) % 5) - 2) * (key === 'fives' ? 3 : 0.7)) * DEG; },

  /* -------------------------------------------------------- the acts -- */

  /** Step 1: hello; the frog leaps over numbers; two chappals, a hand, a note come as "twos, fives, tens" are said. */
  hello(step, t, T, [today = 1.5, jump = 3.3, two = 5.5, five = 5.96, ten = 6.7]) {
    // The frog goes from two to two, a leap every half second, from "we jump" on.
    const gap = Math.max(0.42, (two - jump) / 5);
    const leaps = 8;
    const k = Math.max(0, Math.min(leaps, Math.floor((t - jump) / gap)));
    const into = (t - jump) / gap - k;
    const going = t > jump && k < leaps;
    const since = t - (jump + k * gap);
    this.track('twos', k, k ? since : 99);
    const u = clamp01((into * gap) / 0.34);
    if (going) this.sit(k - 1, k, u >= 1 ? 1 : Math.max(0.001, u), u >= 1 ? into * gap - 0.34 : 99); else this.sit(k - 1, k - 1, 0, k ? since : 99);
    if (going && u >= 1) this.track('twos', k + 1, into * gap - 0.34);

    // The title.
    const up = pop(t, today, 0.45) * (1 - ramp(t, two - 0.4, two - 0.1));
    if (up > 0.01) {
      const d = 2.6, em = len(40, d) / 0.714;
      const [a, b] = this.title.map((m) => m.geometry.userData.wide * em);
      const space = em * 0.34, all = a + b + space, mid = at(700, 122, d);
      this.title.forEach((m, i) => {
        m.visible = true;
        m.position.set(mid.x + (i ? all / 2 - b / 2 : a / 2 - all / 2), mid.y, mid.z);
        m.scale.setScalar(em * up);
      });
      this.showHindi(this.plan.title, PARTS.twos.ink, 700, 176, 0.82 * up);
    }
    // The three previews.
    [two, five, ten].forEach((s, i) => {
      const key = KEYS[i], k2 = pop(t, s - 0.05, 0.4);
      if (k2 <= 0) return;
      const hop = hump(t, ten + 0.9 + i * 0.35, 0.5) + hump(t, ten + 2.2 + i * 0.35, 0.5);
      const x = SETS[i] + 0;
      this.put(key, 0, { x, y: 214 - 10 * hop, s: (key === 'tens' ? 246 : 190) * k2, d: 2.5, turn: 0 });
      this.number(key, 1, k2, hop, { x, y: 362, high: 82, wide: 150, d: 2.5 });
    });

    // The child waves, then points at the frog, then claps her hands over the three.
    this.blink('laugh');
    const hi = during(t, 0.1, today + 0.3, 0.3);
    if (hi > 0.02) armPose(this.kid, 1, 0.22 + hi * (2.25 + 0.3 * Math.sin(T * 8)), 0.12);
    const show = during(t, jump - 0.2, ten + 0.7, 0.3);
    this.point(show, 1.2, 0.5);
    if (show > 0.5) this.face(0.8, -0.5);
    this.cheer(during(t, ten + 0.8, 1e9, 0.3));
  },

  /** A part begins: the last part's things go, the board (or its new page) comes, one group stands big and is shown for what it is. */
  intro(step, t, T, [look1 = 0.9, one = 1.9, many = 2.9, count = 4.1], before) {
    const key = step.part, old = before?.part;
    const { kid } = this;
    // What was there goes down; what is new comes up.
    const gone = ramp(t, 0, 0.35), come = ramp(t, 0.35, 0.75);
    if (old && gone < 1) { this.track(old, 0, 99, 1, gone); this.rows(old, 10, () => 0, () => 0, 1 - gone); }
    else this.track(key, 0, 99, 1, old || before?.act !== 'hello' ? 1 - come : 0);
    this.wall(key, before?.act === 'hello' ? pop(t, 0, 0.45) : 1);
    if (old && gone < 0.5) this.ledges.visible = old === 'twos';
    // The frog goes back to where it starts.
    const from = before?.act === 'hello' ? 7 : 9;
    this.sit(from, -1, clamp01(t / 0.6), t - 0.6);

    // The group: from her hand to the middle of the board.
    const f = smooth((t - (look1 - 0.45)) / 0.55);
    const size = BIG[key];
    const breath = 1 + 0.012 * Math.sin(T * 2.2);
    if (t > look1 - 0.45) {
      const all = key === 'tens' ? hump(t, one, 0.6) + 0.7 * hump(t, many, 0.6) : 0.5 * hump(t, one, 0.6);
      const g = this.put(key, 0, {
        x: lerp(335, HERO.x, f), y: lerp(330, HERO.y, f) - 70 * Math.sin(Math.PI * f) - 12 * all, d: lerp(2.3, HERO.d, f),
        s: lerp(40, size, f) * (f >= 1 ? breath + 0.06 * all : 1), turn: (1 - f) * -0.8, spin: key === 'tens' ? (1 - f) * 1.2 : 0,
      });
      if (key === 'twos') g.parts.forEach((p, i) => { const h = hump(t, many + i * 0.45, 0.42) + hump(t, count + 0.6 + i * 0.45, 0.42); p.position.y = 0.1 * h; p.position.z = 0.1 * h; });
      if (key === 'fives') g.parts.slice(1).forEach((p, i) => { const h = hump(t, many - 0.1 + i * 0.24, 0.4) + hump(t, count + 0.5 + i * 0.24, 0.4); const s = 1 + 0.22 * h; p.scale.set(s, s, 1); p.position.z = 0.002 + 0.02 * h; });
    }
    if (key === 'fives') { this.burst(this.dots, HERO.x, HERO.y, HERO.d, 170, (t - look1 - 0.1) / 0.6, [PAINTS[0]]); this.painted(PAINTS[0]); }

    // How many it is.
    const num = pop(t, many, 0.4);
    this.number(key, 1, num, hump(t, count + 0.3, 0.5));
    this.showHindi(this.plan.words[key][0], PARTS[key].ink, HINDI.x, HINDI.y, num);
    // "Let us count": the blocks hop, one after another, the way the frog will go.
    if (t > count) this.tracks[key].blocks.forEach(({ block }, i) => { const h = hump(t, count + 0.15 + i * 0.13, 0.4); block.position.y = 0.05 * h; });

    // The child: throws, shows, then points down at the track.
    this.blink('laugh');
    if (key === 'fives') {
      // She shows us her painted palms, then pushes one at the wall.
      const show = during(t, 0, look1 - 0.35, 0.15);
      for (const i of [0, 1]) armPose(kid, i, 0.22 + show * 1.9, 0.5 * show);
    }
    this.point(during(t, look1 - 0.5, count + 0.1, 0.2), 1.75, 0.35);
    if (t > look1 - 0.3 && t < count) this.face(0.9, 0.4);
    const down = during(t, count + 0.2, 1e9, 0.3);
    this.point(down, 1.05, 0.55);
    if (down > 0.5) this.face(0.7, -0.6);
  },

  /** A number: the group flies, stands big, lands; the frog leaps and lands; the numeral changes; all in one moment, `land`. */
  count(step, t, T, [land = 1.2]) {
    const { part: key, i } = step;
    const { kid } = this;
    const far = 99;
    const since = t >= land ? t - land : far;
    // Long steps are not left still: everything counted so far hops along once more, and again.
    const wave = (j) => [2.1, 5.0].reduce((sum, w) => sum + hump(t, land + w + j * 0.12, 0.42), 0);
    this.wall(key);
    this.rows(key, i, wave);

    const p = slot(key, i), size = BIG[key];
    const a = smooth((t - 0.08) / Math.max(0.2, land * 0.36)), b = smooth((t - land * 0.66) / (land * 0.34));
    const starts = i === 0 ? 1 : a;
    // It stays a little bigger than the rest while it is the one just added.
    const now = p.s * (key === 'tens' ? 1.12 : 1.16);
    const settle = 1 + 0.14 * hump(t, land, 0.35) + 0.08 * wave(i);
    const flat = lerp(size * (i === 0 ? 1 : key === 'tens' ? 0.74 : 0.86), now, b);
    const x0 = lerp(335, HERO.x, starts), y0 = lerp(330, HERO.y, starts) - 60 * Math.sin(Math.PI * starts), d0 = lerp(2.3, HERO.d, starts);
    if (t > 0.05 || i === 0) {
      this.put(key, i, {
        x: lerp(x0, p.x, b), y: lerp(y0, p.y, b) - 10 * wave(i), d: lerp(d0, p.d - (key === 'tens' ? 0.05 : 0.14), b),
        s: (starts < 1 ? lerp(40, flat, starts) : flat) * settle, turn: lerp((1 - starts) * -0.8, this.lean(key, i), b), spin: key === 'tens' ? (1 - starts) * 1.1 : 0,
      });
    }
    // Light behind the one just added.
    if (t > land) {
      this.glow.visible = true;
      this.glow.position.copy(at(p.x, p.y, p.d + 0.03));
      const w = len((key === 'tens' ? 330 : 210), p.d);
      this.glow.scale.set(w, key === 'tens' ? w * 0.7 : w, 1);
      this.glow.material.opacity = 0.5 * ramp(t, land, land + 0.2) + 0.3 * hump(t, land, 0.6);
    }
    if (key === 'fives') this.burst(this.dots, p.x, p.y, p.d - 0.2, 78, (t - land) / 0.55, [PAINTS[i]]);

    // The frog.
    const dur = Math.min(0.5, land * 0.5), k = clamp01((t - (land - dur)) / dur);
    this.sit(i - 1, i, k, k >= 1 ? since : far);
    this.track(key, t >= land ? i + 1 : i, since);
    // The line of the leap that is being made shows as soon as it is half made.
    this.arches[i].visible = k > 0.55;

    // The numeral, and its Hindi name.
    if (t >= land - 0.04) {
      this.number(key, i + 1, 0.7 + 0.3 * pop(t, land - 0.04, 0.22), hump(t, land + 0.05, 0.4) + 0.7 * hump(t, land + 2.1 + i * 0.12, 0.45) + 0.7 * hump(t, land + 5 + i * 0.12, 0.45));
      this.showHindi(this.plan.words[key][i], PARTS[key].ink, HINDI.x, HINDI.y, 0.7 + 0.3 * pop(t, land - 0.04, 0.22));
      const wide = len(330, NUM.d);
      this.numGlow.visible = true;
      this.numGlow.position.copy(at(NUM.x, NUM.y, NUM.d + 0.2));
      this.numGlow.scale.set(wide, wide, 1);
      this.numGlow.material.opacity = 0.75;
    } else {
      // The last number stands until the new one takes its place (the first was already up as the part began).
      const was = Math.max(1, i);
      this.number(key, was);
      this.showHindi(this.plan.words[key][was - 1], PARTS[key].ink, HINDI.x, HINDI.y, 1);
    }

    // The child throws it, and is glad when it lands.
    this.blink('smile');
    if (key === 'fives') this.painted(PAINTS[i]);
    const back = during(t, 0, 0.18, 0.1);
    this.point(Math.max(during(t, 0.08, land + 0.5, 0.14), 0.4 * back), 1.75, 0.35);
    const looking = during(t, 0.1, land + 0.7, 0.15);
    if (looking > 0.3) this.face(0.9 * looking, i < 5 ? 0.5 : 0.1);
    if (t > land + 0.05 && t < land + 1.4) look(kid, 'happy', 'laugh');
    kid.group.position.y += 0.05 * hump(t, land + 0.5, 0.35) + 0.05 * hump(t, land + 0.9, 0.35);
    if (i === 9) this.cheer(during(t, land + 0.6, 1e9, 0.25));
  },

  /** The whole run again: all ten wait pale; each lights, and the frog lands, as its number is said; then the total. */
  recap(step, t, T, when) {
    const key = step.part, said = when.slice(0, 10), total = when[10] ?? 8;
    let i = -1;
    said.forEach((s, j) => { if (t >= s) i = j; });
    const since = i >= 0 ? t - said[i] : 99;
    const wait = ramp(t, 0, 0.2);
    const party = during(t, total, 1e9, 0.2);
    this.wall(key);
    this.rows(key, 10,
      (j) => 1.5 * hump(t, said[j] - 0.06, 0.42) + (t > total ? 0.9 * hump((t - total) % 1.6, 0.1 * j, 0.45) : 0),
      (j) => 0.74 * wait * (1 - ramp(t, said[j] - 0.08, said[j] + 0.04)));
    if (i >= 0 && t < total) {
      const p = slot(key, i);
      this.glow.visible = true;
      this.glow.position.copy(at(p.x, p.y, p.d + 0.03));
      const w = len(key === 'tens' ? 330 : 230, p.d);
      this.glow.scale.set(w, key === 'tens' ? w * 0.7 : w, 1);
      this.glow.material.opacity = 0.75;
    }

    // The frog: back to the start at once, then a leap for every number.
    const home = Math.min(0.26, said[0] * 0.6);
    this.track(key, i + 1, since);
    if (t < home) this.sit(9, -1, Math.max(0.001, t / home));
    else if (i >= 9) this.sit(9, 9, 0, t < total ? since : (t - total) % 0.8);
    else {
      const next = said[i + 1], start = Math.max(i >= 0 ? said[i] + 0.03 : home, next - 0.34);
      const k = clamp01((t - start) / (next - start));
      this.sit(i, i + 1, k, k > 0 ? 99 : since);
      this.arches[i + 1].visible = k > 0.55;
    }

    // The numeral; at the end the total, with a picture of what was counted.
    if (i >= 0) {
      const beat = hump(t, said[i], 0.3) + (t > total ? hump((t - total) % 1.3, 0, 0.5) : 0);
      this.number(key, i + 1, 1 + 0.1 * party, beat);
      if (party < 0.05) this.showHindi(this.plan.words[key][i], PARTS[key].ink, HINDI.x, HINDI.y, 1);
      const wide = len(330 + 90 * party, NUM.d);
      this.numGlow.visible = true;
      this.numGlow.position.copy(at(NUM.x, NUM.y, NUM.d + 0.2));
      this.numGlow.scale.set(wide, wide, 1);
      this.numGlow.material.opacity = 0.75;
    }
    if (party > 0) this.put(key, 10, { x: HINDI.x, y: 354, s: (key === 'tens' ? 150 : 88) * pop(t, total + 0.45, 0.35), d: 2.45 });
    this.burst(this.dots, 760, 250, 2.3, 330, (t - total - 0.1) / 1.3, ['#ffc21a', PARTS[key].ink, '#ffffff']);

    this.blink('laugh');
    if (key === 'fives') this.painted(PAINTS[Math.max(0, i)]);
    if (t < total) {
      // She counts along: her pointing hand beats time.
      this.point(during(t, 0.1, total, 0.2), 1.35 + 0.25 * hump(since, 0, 0.3), 0.45);
      this.face(0.8, i < 5 ? 0.3 : 0);
      this.kid.group.position.y += 0.03 * hump(since, 0, 0.3);
    }
    this.cheer(party);
  },

  /** The last step: the three finished sets, each lit as it is named, the frog leaping from one to the next; then everyone cheers. */
  bye(step, t, T, [two = 3.15, five = 3.95, ten = 4.8, end = 5.6], before) {
    const said = [two, five, ten];
    const gone = ramp(t, 0, 0.35), come = ramp(t, 0.35, 0.75);
    if (gone < 1 && before?.part) { this.track(before.part, 0, 99, 1, gone); this.wall(before.part, 1 - gone); }
    const cheer = during(t, end, 1e9, 0.3);
    KEYS.forEach((key, i) => {
      const x = SETS[i], lit = ramp(t, said[i] - 0.1, said[i] + 0.1);
      const hop = hump(t, said[i], 0.55) + (cheer > 0 ? hump((t - end) % 1.5, i * 0.25, 0.5) : 0);
      const k = pop(t, 0.35 + i * 0.12, 0.45);
      if (k <= 0) return;
      for (let j = 0; j < 10; j += 1) {
        const c = (j % 5) - 2, y = j < 5 ? 280 : 356;
        const [s, pitch] = key === 'tens' ? [88, 32] : [key === 'twos' ? 57 : 59, 43];
        this.put(key, j, { x: x + c * pitch * k * (1 + 0.05 * hop), y: y - 12 * hop, s: s * k * (1 + 0.08 * hop), d: 2.6 - 0.012 * j, pale: 0.62 * (1 - lit) });
      }
      this.number(key, 1, k * (0.86 + 0.14 * lit), hop, { x, y: 178, high: 100, wide: 160, d: 2.5 });
      const block = this.ends[i];
      block.visible = true;
      block.position.y = FRONT.top - (1 - come) * 0.3 - 0.02 * hump(t, said[i], 0.3);
    });
    let i = -1;
    said.forEach((s, j) => { if (t >= s) i = j; });
    if (t < 0.6 && before?.part) this.sit(9, -1, clamp01(t / 0.6), t - 0.6);
    else if (i >= 2) this.sit(102, 102, 0, t < end ? t - ten : (t - end) % 0.8);
    else {
      const next = said[i + 1], k = clamp01((t - (next - 0.45)) / 0.45);
      this.sit(i < 0 ? -1 : 100 + i, 101 + i, k, i >= 0 && k <= 0 ? t - said[i] : 99);
    }
    this.burst(this.dots, 700, 260, 2.3, 380, t > end ? ((t - end) % 1.5) / 1.5 : 0, ['#ffc21a', '#e23d74', '#1d86e0', '#ffffff']);

    this.blink('laugh');
    this.cheer(Math.max(during(t, 0.1, 1.7, 0.25), cheer));
    const show = during(t, two - 0.5, end - 0.1, 0.25);
    if (cheer <= 0) { this.point(show, 1.7, 0.4); if (show > 0.4) this.face(0.6 + 0.2 * Math.max(0, i), 0.3); }
  },

  remove() {
    this.left = true;
    this.root?.traverse((o) => { if (o.isMesh && o.geometry && o.geometry !== noteSheet) o.geometry.dispose?.(); });
    frogs.clear();
    noteSheet = null;
    this.el.removeObject3D('mesh');
  },
});
const TINT = new THREE.Color();
