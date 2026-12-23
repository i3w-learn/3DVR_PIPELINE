/**
 * Odd and even, played by ten small toy children on a plain page
 * (tools/build/oddeven.js). "Jodi" is Hindi for a pair.
 *
 *   jodiplay   a low stand with one step behind it, a pale round of light, up
 *              to ten built children, a big solid number, and the word ODD or
 *              EVEN on a card beside it with its Hindi
 *
 * One story that grows. Each number begins exactly as the last one ended, the
 * same children in the same places, and ONE new child runs in:
 *
 *   an odd number    nobody is free to take the new child's hand. The child
 *                    looks to both sides, lifts both hands with a smile
 *                    ("nobody!"), and waves to us
 *   an even number   the new child runs to the one who was left over. They
 *                    join hands and lift them; then the pairs hop one after
 *                    another, two by two, each in a soft light
 *
 * The two of a pair wear one colour, so a pair is seen at a glance, and the
 * place beside a child with no partner is plainly empty.
 *
 * With few children they stand close and look big. As friends arrive the
 * others shuffle back to make room (`layout`): real distance, nobody shrinks.
 * A child with no partner always has the front right place, alone and whole.
 * The fourth and fifth pairs are made there too, in front, where everyone can
 * see it; then the two climb together onto the high step behind, and stand
 * above the front heads from the waist up, hands joined and lifted.
 *
 * The plan (`plan`, JSON) says the two words, their colours, and for each
 * step and language the second at which the number, the word, and the rest of
 * the line are said. The Hindi voice says only the number and the word, so
 * the rest of the act follows them by itself.
 *
 * Everything moves on the step's own clock (lesson-seconds.js): every headset
 * shows the same moment, and the teacher's Pause holds it.
 */

import { loadOutlines } from './letter3d.js';
import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.25) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** One hump: 0 at `at`, 1 half-way, 0 again `long` seconds later. */
const hump = (t, at, long) => { const u = (t - at) / long; return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u); };
/** Something that pops: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.35) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.22 * Math.sin(Math.PI * u)); };
const lerp = (a, b, k) => a + (b - a) * k;
const mix = (a, b, t) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;
const ball = (r, across = 14, down = 10) => new THREE.SphereGeometry(r, across, down);

const DOWN = new THREE.Vector3(0, -1, 0);
const V = new THREE.Vector3(), H = new THREE.Vector3();

/* ------------------------------------------------------------ the place -- */

/** The child's eye, above the floor. */
const EYE = 1.25;
/** The stand: how high, how wide, and where its front and back edges are. */
const STAND = { top: 0.5, half: 1.85, front: -1.28, back: -3.3, round: 0.7 };
/** The step behind it, for the fourth and fifth pairs. It rises out of the stand only when they need it. */
const RISER = { top: 1.1, half: 1.66, front: -2.53, back: -3.0, round: 0.2 };
/** The round of light behind everything. */
const ROUND = { r: 2.5, y: 1.5, z: -3.7 };
/** The number and the card beside it. The card is over the back pairs; the number, to the left of them, can hang lower. How high and how far off; where the number ENDS (so that 10 grows to the left), and the middle of the card. */
const SIGN = { z: -2.95, y: 2.63, low: 2.45, number: -0.4, card: 0.74, tall: 1.23, wide: 1.75, high: 1.0 };

/** How tall a child is, in metres. */
const TALL = 0.86;
/** From the middle of a pair to each of its two, and the distance a front pair is from the next. */
const HALF = 0.235, PITCH = 1.0;

/** Where the fourth and fifth pairs stand on the step (their middles), by pair, and how far off. */
const BACK = { 3: 0.08, 4: 1.15 }, BACK_Z = -2.77;
/** Where those two pairs are made, in front, before they climb: the middle of the pair. */
const MAKE = { x: 1.375, z: -2.0 };
/** How high a back pair holds its hands: up in view, over the front heads. */
const BACK_LIFT = 0.8;

/**
 * Where each of `n` children stands: [x, z, on the step?]. A pair is told by
 * its middle; a child with no partner by its own place.
 */
function layout(n) {
  const spots = [];
  const pair = (middle, z, up = 0) => spots.push([middle - HALF, z, up], [middle + HALF, z, up]);
  if (n === 1) spots.push([0, -1.55, 0]);
  else if (n === 2) pair(0, -1.55);
  else if (n === 3) { pair(-0.4, -1.57); spots.push([0.5, -1.57, 0]); }
  else if (n === 4) { pair(-0.5, -1.57); pair(0.5, -1.57); }
  else if (n === 5) { pair(-0.84, -1.8); pair(0.17, -1.8); spots.push([0.96, -1.8, 0]); }
  else if (n === 6) { pair(-PITCH, -1.95); pair(0, -1.95); pair(PITCH, -1.95); }
  else {
    pair(-1.255, -2.35); pair(-0.325, -2.35); pair(0.605, -2.35);
    // On the step behind: the fourth pair over the gap between two front pairs, the fifth to its right.
    if (n > 7) pair(BACK[3], BACK_Z, 1);
    if (n > 9) pair(BACK[4], BACK_Z, 1);
    // The one left over: in front, at the right end, a little nearer than the rest and well clear of them.
    if (n % 2) spots.push([1.22, -1.9, 0]);
  }
  return spots;
}
const LAYOUTS = Array.from({ length: 11 }, (_, n) => (n ? layout(n) : []));

/** How high the ground is under a child at `x`: the floor, then the stand, then the step, with a hop up to each. */
function ground(x, z, up) {
  const far = Math.abs(x);
  const k = clamp01((z - STAND.back) / 0.3) * 0.12;
  const edge = STAND.half - 0.16 + k * 0.5;
  const first = clamp01((edge + 0.42 - far) / 0.36);
  let y = STAND.top * smooth(first) + 0.13 * Math.sin(Math.PI * first);
  if (up) {
    const next = clamp01((RISER.half + 0.34 - far) / 0.32);
    y += (RISER.top - STAND.top) * smooth(next) + 0.1 * Math.sin(Math.PI * next);
  }
  return y;
}

/**
 * The language the class is hearing: the folder of the clip the narrator is
 * playing (a headset is told the language only that way), or else the page's
 * own. The words come at a different second in each.
 */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

const quiet = (mesh, cast = false, take = false) => { mesh.userData.castShadow = cast; mesh.userData.receiveShadow = take; mesh.castShadow = cast; mesh.receiveShadow = take; return mesh; };
/** One mesh of plain colours. */
const solid = (parts, cast = true) => quiet(new THREE.Mesh(mergeParts(parts), flatMaterial()), cast);

/* ---------------------------------------------------------- the children -- */

const INK = '#3a2414';
/** Half the width of a head. */
const R = 0.2;

/**
 * The faces, made once and shared by all ten: eyes that are open, laughing or
 * shut, a smile and a laugh. Each is one shape.
 */
let faceShapes = null;
function faces() {
  if (faceShapes) return faceShapes;
  const wide = R * 0.38, y = -R * 0.08, z = R * 0.88;
  faceShapes = {
    whites: mergeParts([-1, 1].map((s) => ({ geometry: ball(R * 0.21, 14, 10), matrix: place(s * wide, y, z - R * 0.09, { sz: 0.55, sy: 1.08 }), color: '#ffffff' }))),
    middles: mergeParts([-1, 1].flatMap((s) => [
      { geometry: ball(R * 0.14, 12, 10), matrix: place(s * wide * 0.96, y - R * 0.01, z + R * 0.012, { sz: 0.55 }), color: '#22140e' },
      { geometry: ball(R * 0.048, 8, 6), matrix: place(s * wide * 0.96 + R * 0.05, y + R * 0.05, z + R * 0.08), color: '#ffffff' },
    ])),
    happy: mergeParts([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(R * 0.14, R * 0.036, 6, 14, Math.PI), matrix: place(s * wide, y - R * 0.06, z + R * 0.035), color: INK }))),
    shut: mergeParts([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(R * 0.14, R * 0.03, 6, 14, Math.PI), matrix: place(s * wide, y, z + R * 0.035, { rz: Math.PI, sy: 0.5 }), color: INK }))),
    smile: mergeParts([{ geometry: new THREE.TorusGeometry(R * 0.21, R * 0.038, 6, 20, Math.PI), matrix: place(0, y - R * 0.29, z + R * 0.02, { rz: Math.PI }), color: '#8a2a1c' }]),
    laugh: mergeParts([
      { geometry: new THREE.CircleGeometry(R * 0.27, 22, Math.PI, Math.PI), matrix: place(0, y - R * 0.28, z + R * 0.025), color: '#6a1814' },
      { geometry: new THREE.CircleGeometry(R * 0.14, 16, Math.PI, Math.PI), matrix: place(0, y - R * 0.43, z + R * 0.035, { sy: 0.55 }), color: '#f27a84' },
    ]),
  };
  return faceShapes;
}

/** The hair of a head, by its kind. Ribbons and bands are the colour of the clothes. */
function hairOf(kind, hair, cloth) {
  const lit = [0.9, 1.5];
  const parts = [
    // A cap over the top and the back of the head, tipped back so the forehead shows.
    { geometry: new THREE.SphereGeometry(R * 1.045, 24, 11, 0, Math.PI * 2, 0, Math.PI * 0.53), matrix: place(0, 0, -0.004, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: hair, shade: lit },
  ];
  const fringe = (s, r = 0.075) => parts.push({ geometry: ball(r), matrix: place(s * 0.082, 0.115, 0.118, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }), color: hair, shade: lit });
  switch (kind) {
    case 'bunches':
      for (const s of [-1, 1]) {
        fringe(s);
        parts.push({ geometry: ball(0.074), matrix: place(s * 0.222, 0.1, -0.03, { sy: 1.2, rz: s * 0.42 }), color: hair, shade: lit });
        parts.push({ geometry: ball(0.034, 10, 8), matrix: place(s * 0.176, 0.142, -0.015), color: cloth });
      }
      break;
    case 'plaits':
      for (const s of [-1, 1]) {
        fringe(s);
        for (let i = 0; i < 3; i += 1) parts.push({ geometry: ball(0.042 - i * 0.004, 10, 8), matrix: place(s * (0.198 + i * 0.006), -0.05 - i * 0.056, 0.005), color: hair, shade: lit });
        parts.push({ geometry: ball(0.032, 10, 8), matrix: place(s * 0.214, -0.215, 0.005), color: cloth });
      }
      break;
    case 'bun':
      fringe(-1); fringe(1);
      parts.push({ geometry: ball(0.082), matrix: place(0, 0.232, -0.03, { sy: 0.9 }), color: hair, shade: lit });
      parts.push({ geometry: new THREE.TorusGeometry(0.058, 0.02, 6, 18), matrix: place(0, 0.186, -0.026, { rx: Math.PI / 2 }), color: cloth });
      break;
    case 'bob':
      fringe(-1, 0.08); fringe(1, 0.08);
      for (const s of [-1, 1]) parts.push({ geometry: ball(0.085), matrix: place(s * 0.168, -0.055, -0.035, { sx: 0.62, sy: 1.45 }), color: hair, shade: lit });
      // A band over the head from ear to ear.
      parts.push({ geometry: new THREE.TorusGeometry(R * 1.055, 0.017, 6, 26, Math.PI), matrix: place(0, 0.0, 0.004, { rx: -0.16 }), color: cloth });
      break;
    case 'curls':
      for (let i = 0; i < 7; i += 1) {
        const a = Math.PI * (0.1 + 0.8 * (i / 6));
        parts.push({ geometry: ball(0.052, 10, 8), matrix: place(Math.cos(a) * 0.168, 0.05 + Math.sin(a) * 0.125, 0.075 + 0.03 * Math.sin(a)), color: hair, shade: lit });
      }
      break;
    default:
      // Short, brushed to one side, with a tuft at the crown.
      parts.push({ geometry: ball(0.1), matrix: place(-0.035, 0.125, 0.105, { sx: 1.5, sy: 0.55, sz: 0.55, rz: 0.22 }), color: hair, shade: lit });
      parts.push({ geometry: new THREE.ConeGeometry(0.035, 0.08, 8), matrix: place(0.03, 0.205, -0.02, { rz: -0.5 }), color: hair, shade: lit });
  }
  return parts;
}

/** From the shoulder to the middle of the hand. */
const ARM = 0.235;
const SHOULDER = { x: 0.108, y: 0.488 };

/**
 * A toy child, one unit tall: a round-bottomed peg of one colour, a big head
 * with a kind face, two arms and two short legs. Its place is the ground
 * under it, and it faces the child.
 */
function child({ frock, skin, hair, kind, cloth }) {
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const deep = mix(cloth, '#000000', 0.32), pale = mix(cloth, '#ffffff', 0.72);
  const profile = (frock
    ? [[0, 0.15], [0.178, 0.15], [0.186, 0.172], [0.165, 0.27], [0.128, 0.39], [0.104, 0.48], [0.075, 0.545], [0, 0.57]]
    : [[0, 0.13], [0.132, 0.13], [0.15, 0.165], [0.15, 0.28], [0.135, 0.4], [0.114, 0.48], [0.078, 0.545], [0, 0.57]]
  ).map(([x, y]) => new THREE.Vector2(x, y));
  body.add(solid([
    { geometry: new THREE.LatheGeometry(profile, 22), color: cloth, shade: [0.84, 1.06] },
    // A pale hem, a pale collar, two buttons.
    { geometry: new THREE.CylinderGeometry(frock ? 0.184 : 0.153, frock ? 0.189 : 0.152, 0.026, 22, 1, true), matrix: place(0, frock ? 0.178 : 0.175, 0), color: pale },
    { geometry: new THREE.TorusGeometry(0.076, 0.02, 7, 20), matrix: place(0, 0.54, 0.004, { rx: Math.PI / 2 }), color: pale },
    ...[0, 1].map((i) => ({ geometry: ball(0.013, 8, 6), matrix: place(0, 0.44 - i * 0.065, 0.12 + i * 0.016), color: pale })),
  ]));

  const legs = [-1, 1].map((s) => {
    const hip = new THREE.Group();
    hip.position.set(s * 0.064, 0.19, 0);
    hip.add(solid([
      { geometry: new THREE.CylinderGeometry(0.036, 0.034, 0.15, 10), matrix: place(0, -0.085, 0), color: frock ? skin : deep },
      { geometry: ball(0.056, 12, 8), matrix: place(0, -0.155, 0.022, { sy: 0.64, sz: 1.4 }), color: deep },
    ], false));
    body.add(hip);
    return hip;
  });

  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * SHOULDER.x, SHOULDER.y, 0.01);
    shoulder.add(solid([
      { geometry: new THREE.CapsuleGeometry(0.041, 0.07, 4, 10), matrix: place(0, -0.045, 0), color: cloth },
      { geometry: new THREE.CapsuleGeometry(0.029, 0.11, 4, 10), matrix: place(0, -0.145, 0), color: skin },
      { geometry: ball(0.043, 12, 9), matrix: place(0, -ARM, 0), color: skin },
    ]));
    body.add(shoulder);
    return shoulder;
  });

  const head = new THREE.Group();
  head.position.set(0, 0.555, 0);
  body.add(head);
  const skull = new THREE.Group();
  skull.position.y = 0.205;
  head.add(skull);
  skull.add(solid([
    { geometry: ball(R, 26, 18), matrix: place(0, 0, 0, { sy: 0.96, sz: 0.95 }), color: skin, shade: [0.88, 1.06] },
    ...[-1, 1].map((s) => ({ geometry: ball(0.04, 10, 8), matrix: place(s * 0.196, -0.02, 0, { sx: 0.6 }), color: skin })),
    ...[-1, 1].map((s) => ({ geometry: ball(R * 0.13, 10, 8), matrix: place(s * R * 0.66, -R * 0.35, R * 0.7, { sz: 0.45 }), color: mix(skin, '#f0563e', 0.42) })),
    ...hairOf(kind, hair, cloth),
  ]));
  const face = {};
  for (const [name, geometry] of Object.entries(faces())) {
    face[name] = quiet(new THREE.Mesh(geometry, flatMaterial()));
    skull.add(face[name]);
  }
  return { group, body, head, face, arms, legs };
}

/** Show one face: which eyes, which mouth. */
function look(who, eyes, mouth) {
  const f = who.face;
  f.whites.visible = f.middles.visible = eyes === 'open';
  f.happy.visible = eyes === 'happy';
  f.shut.visible = eyes === 'shut';
  f.smile.visible = mouth === 'smile';
  f.laugh.visible = mouth === 'laugh';
}
/** Turn the head and the eyes: -1 is the picture's left, 1 its right. */
function glance(who, side, up = 0) {
  who.head.rotation.y = 0.55 * side;
  who.head.rotation.x = -0.2 * up;
  who.face.middles.position.set(side * R * 0.07, up * R * 0.05, 0);
}
/** An arm lifted out to the side by `out` (0 down, 1.57 level, 3 up), the hand brought `forward` towards the child. */
function armPose(who, i, out, forward = 0) {
  V.set((i ? 1 : -1) * Math.sin(out), -Math.cos(out), forward).normalize();
  who.arms[i].quaternion.setFromUnitVectors(DOWN, V);
  who.arms[i].scale.y = 1;
}

/* --------------------------------------------------------- soft pictures -- */

let dotMap = null;
/** A soft round dot, full in the middle and gone at the rim. */
function softDot() {
  if (dotMap) return dotMap;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.72)');
  g.addColorStop(0.75, 'rgba(255,255,255,0.2)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  dotMap = new THREE.CanvasTexture(canvas);
  dotMap.colorSpace = THREE.SRGBColorSpace;
  return dotMap;
}

/* ------------------------------------------------- the number, the words -- */

/** Text in solid letters, its middle at the middle, `tall` metres from the foot of its letters to their head. */
function solidText(font, text, tall, depth, track = 0.03) {
  const { unitsPerEm, glyphs } = font;
  const shapes = [];
  let pen = 0;
  for (const char of text) {
    const glyph = glyphs[char];
    if (!glyph) continue;
    const path = new THREE.ShapePath();
    const s = 1 / unitsPerEm, x = (v) => v * s + pen;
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
    shapes.push(...path.toShapes(false));
    pen += glyph.advance / unitsPerEm + track;
  }
  const geometry = new THREE.ExtrudeGeometry(shapes, { depth: depth / tall * 0.7, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 9 });
  geometry.computeBoundingBox();
  const b = geometry.boundingBox;
  geometry.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -b.min.z);
  const size = tall / (b.max.y - b.min.y);
  geometry.scale(size, size, size);
  geometry.userData.wide = (b.max.x - b.min.x) * size;
  return geometry;
}

function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** The Devanagari face the cards use too (glyph.js): fetched once. */
let hindiFace = null;
function loadHindi() {
  hindiFace ??= new FontFace('JodiHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load()
    .then((f) => { document.fonts.add(f); })
    .catch(() => {});
  return hindiFace;
}

/**
 * A Hindi word, flat, facing the child: `tall` is the height of a letter's
 * body in metres. The browser's own shaper sets it, so every vowel sign sits
 * where it should; a thin line of its own colour round it makes it bolder.
 */
function hindiWord(text, tall, color) {
  const SIZE = 150, PAD = 50;
  const canvas = document.createElement('canvas');
  const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false })));
  mesh.visible = false;
  loadHindi().then(() => {
    const ctx = canvas.getContext('2d');
    const font = `${SIZE}px "JodiHindi", sans-serif`;
    ctx.font = font;
    canvas.width = Math.ceil(ctx.measureText(text).width + PAD * 2);
    canvas.height = Math.ceil(SIZE * 1.8);
    ctx.font = font;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = ctx.strokeStyle = color;
    ctx.lineWidth = SIZE * 0.045;
    ctx.lineJoin = 'round';
    ctx.strokeText(text, PAD, SIZE * 1.22);
    ctx.fillText(text, PAD, SIZE * 1.22);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    mesh.material.map = texture;
    mesh.material.needsUpdate = true;
    // A letter's body (the part under the top line) is about 0.62 of the font size.
    const metre = tall / (SIZE * 0.62);
    mesh.scale.set(canvas.width * metre, canvas.height * metre, 1);
    mesh.visible = true;
  });
  return mesh;
}

/** A flat-topped block with round corners: a level of the stand. */
function level({ half, front, back, round, high, top, side }) {
  const wide = half * 2, deep = front - back;
  const block = new THREE.ExtrudeGeometry(roundedRect(wide - 0.05, deep - 0.05, round), { depth: high - 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 14 });
  block.rotateX(-Math.PI / 2);
  block.translate(0, 0.025, (front + back) / 2);
  const lid = new THREE.ShapeGeometry(roundedRect(wide - 0.05, deep - 0.05, round), 14);
  lid.rotateX(-Math.PI / 2);
  lid.translate(0, high + 0.0015, (front + back) / 2);
  return [{ geometry: block, color: side, shade: [0.92, 1.02] }, { geometry: lid, color: top }];
}

/* -------------------------------------------------------------- the play -- */

AFRAME.registerComponent('jodiplay', {
  schema: { plan: { type: 'string', default: '{}' } },

  init() {
    let plan = {};
    try { plan = JSON.parse(this.data.plan); } catch { console.warn('[jodiplay] the plan cannot be read'); }
    this.plan = plan;
    const root = new THREE.Group();
    this.root = root;
    // Everything here is told from the floor under the child's own feet, wherever the lesson puts it.
    const here = this.el.object3D.position;
    root.position.set(-here.x, -here.y, -here.z);
    this.el.setObject3D('mesh', root);

    const { stand = '#fffaf0', rim = '#f6cfa8', step = '#fff3df', glow = '#ffffff' } = plan.place ?? {};
    const base = solid([
      ...level({ ...STAND, high: STAND.top, top: stand, side: rim }),
    ], false);
    // Its top is at its own height: `rise` lets it down into the stand.
    this.riser = solid(level({ ...RISER, high: RISER.top, top: stand, side: step }), false);
    quiet(base, false, true); quiet(this.riser, false, true);
    root.add(base, this.riser);

    this.round = quiet(new THREE.Mesh(new THREE.CircleGeometry(ROUND.r, 72), new THREE.MeshBasicMaterial({ color: glow, fog: false, toneMapped: false })));
    this.round.position.set(0, ROUND.y, ROUND.z);
    root.add(this.round);

    this.kids = (plan.children ?? []).map((c) => { const who = child(c); root.add(who.group); return who; });
    this.lights = Array.from({ length: 5 }, () => {
      const light = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: '#ffe680', transparent: true, depthWrite: false, fog: false, toneMapped: false }));
      quiet(light); light.visible = false;
      root.add(light);
      return light;
    });

    this.ready = false;
    loadOutlines().then((font) => { this.write(font); this.ready = true; }).catch((e) => console.warn('[jodiplay]', e));
  },

  /** The ten numbers, and the two words on their cards. */
  write(font) {
    const { root, plan } = this;
    // The front of a letter is its word's exact colour, whatever the light does; its sides are darker.
    const face = (color) => new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false });
    this.words = {};
    for (const key of ['odd', 'even']) {
      const w = plan[key];
      const stuff = [face(w.color), new THREE.MeshStandardMaterial({ color: mix(w.color, '#000000', 0.32), roughness: 0.6, metalness: 0 })];
      const group = new THREE.Group();
      group.add(quiet(new THREE.Mesh(mergeParts([
        { geometry: new THREE.ShapeGeometry(roundedRect(SIGN.wide, SIGN.high, 0.2), 8), matrix: place(0, 0, -0.012), color: w.color },
        { geometry: new THREE.ShapeGeometry(roundedRect(SIGN.wide - 0.075, SIGN.high - 0.075, 0.165), 8), color: '#ffffff' },
      ]), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false }))));
      const word = quiet(new THREE.Mesh(solidText(font, w.word, 0.37, 0.04, 0.05), stuff));
      word.position.set(0, 0.195, 0.004);
      const hindi = hindiWord(w.hindi, 0.255, w.color);
      hindi.position.set(0, -0.275, 0.012);
      group.add(word, hindi);
      group.visible = false;
      root.add(group);
      this.words[key] = { group, stuff };
    }
    this.numbers = Array.from({ length: 10 }, (_, i) => {
      const n = i + 1;
      const mesh = quiet(new THREE.Mesh(solidText(font, String(n), SIGN.tall, 0.1, -0.02), this.words[n % 2 ? 'odd' : 'even'].stuff));
      mesh.visible = false;
      mesh.userData.half = mesh.geometry.userData.wide / 2;
      root.add(mesh);
      return mesh;
    });
  },

  /** The step behind: `k` 0 is down in the stand, 1 up. */
  rise(k) {
    this.riser.visible = k > 0.01;
    this.riser.position.y = (k - 1) * (RISER.top - STAND.top + 0.01);
  },

  /** A new pair, hand in hand, from the front onto the step behind: one big hop up, then along it to its place. */
  climb(p, since, long) {
    const up = clamp01(since / 0.6), along = clamp01((since - 0.5) / Math.max(0.2, long - 0.5));
    const middle = lerp(lerp(MAKE.x, 1.28, smooth(up)), BACK[p], smooth(along));
    const z = lerp(MAKE.z, BACK_Z, smooth(up));
    const y = lerp(STAND.top, RISER.top, smooth(up * 1.35)) + 0.07 * Math.sin(Math.PI * up);
    const walk = 4 * along * (1 - along);
    [p * 2, p * 2 + 1].forEach((k, i) => {
      const who = this.kids[k];
      who.group.position.set(middle + (i ? HALF : -HALF), y, z);
      who.group.rotation.y = -Math.atan2(middle, -z) * 0.5 - 0.5 * walk;
      const swing = up < 1 ? 0.5 * Math.sin(Math.PI * up) : 0.5 * walk * Math.sin(since * 17 + i);
      who.legs[0].rotation.x = -swing; who.legs[1].rotation.x = swing;
      who.body.position.y += 0.025 * walk * Math.abs(Math.sin(since * 17));
      look(who, 'open', 'laugh');
    });
  },

  /** The number and the card: each at its own place, `size` 0 for away. */
  number(n, size) {
    const m = this.numbers[n - 1];
    if (!m || size < 0.01) return;
    m.visible = true;
    m.position.set(SIGN.number - m.userData.half, SIGN.low, SIGN.z);
    m.scale.setScalar(size);
  },
  card(key, size, x = SIGN.card) {
    if (size < 0.01) return;
    const { group } = this.words[key];
    group.visible = true;
    group.position.set(x, SIGN.y, SIGN.z);
    group.scale.setScalar(size);
  },

  /** Stand a child at a place, facing the child who watches; `turn` is added to that. */
  stand(k, x, z, up, turn = 0) {
    const who = this.kids[k];
    who.group.visible = true;
    who.group.position.set(x, ground(x, z, up), z);
    who.group.rotation.y = -Math.atan2(x, -z) * 0.5 + turn;
    return who;
  },

  /** Running: `go` is how far it has run (its steps follow it), `much` how hard. */
  run(who, go, much) {
    if (much <= 0.01) return;
    const beat = go * 11;
    who.legs[0].rotation.x = 0.85 * much * Math.sin(beat);
    who.legs[1].rotation.x = -0.85 * much * Math.sin(beat);
    who.body.position.y += 0.05 * much * Math.abs(Math.cos(beat));
    who.body.rotation.z = 0.07 * much * Math.sin(beat);
    who.body.rotation.x = 0.1 * much;
    armPose(who, 0, 0.35, 0.7 * much * Math.sin(beat));
    armPose(who, 1, 0.35, -0.7 * much * Math.sin(beat));
  },

  /** Where child `k` is while it runs in (`u` from 0, out of the picture, to 1, its place). */
  enter(k, spot, side, u) {
    const [x1, z, up] = spot;
    const x0 = side * (1.48 * -z + 0.3);
    const e = 1 - (1 - u) ** 1.55;
    const x = lerp(x0, x1, e);
    const running = clamp01((1 - u) * 5);
    const who = this.stand(k, x, z, up, -side * 1.15 * running);
    who.group.scale.setScalar(TALL * clamp01(u * 12 + 0.05));
    this.run(who, Math.abs(x0 - x), running);
    return who;
  },

  /**
   * The hands of a pair: brought together by `join` (0 apart, 1 joined) and
   * lifted by `lift`. Each arm is aimed at the one place between the two.
   */
  hold(p, join, lift) {
    if (join <= 0.01) return;
    const a = this.kids[p * 2], b = this.kids[p * 2 + 1];
    const [left, right] = a.group.position.x < b.group.position.x ? [a, b] : [b, a];
    H.copy(left.group.position).add(right.group.position).multiplyScalar(0.5);
    H.y += TALL * lerp(0.31, 0.56, lift) + (left.body.position.y + right.body.position.y) * 0.5 * TALL;
    H.z += TALL * lerp(0.05, 0.19, lift);
    for (const [who, i] of [[left, 1], [right, 0]]) {
      const arm = who.arms[i];
      V.copy(H).sub(who.group.position).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -who.group.rotation.y).divideScalar(who.group.scale.x);
      V.sub(who.body.position).sub(arm.position);
      const long = V.length();
      V.normalize();
      const want = this.aim.setFromUnitVectors(DOWN, V);
      arm.quaternion.slerp(want, join);
      arm.scale.y = lerp(1, Math.min(1.35, Math.max(0.75, long / ARM)), join);
    }
  },

  tick() {
    const dark = Boolean(this.el.sceneEl.getAttribute('sky-environment')?.blackout);
    this.round.visible = !dark;
    if (!this.ready || !showing(this.el)) return;
    const { plan, kids } = this;
    this.aim ??= new THREE.Quaternion();
    const steps = plan.steps ?? [];
    const step = steps[Math.max(0, Math.min(steps.length - 1, stepNumber() - 1))] ?? { act: 'hello' };
    const t = stepSeconds(), T = lessonSeconds();
    const lang = spoken();
    const at = step.at?.[lang] ?? step.at?.en ?? [];

    /* Everything at rest and out of sight; the step then shows and moves what it needs. */
    kids.forEach((who, k) => {
      who.group.visible = false;
      who.group.scale.setScalar(TALL);
      who.body.position.set(0, 0, 0);
      who.body.rotation.set(0, 0, 0);
      who.body.scale.set(1, 1 + 0.008 * Math.sin(T * 2.2 + k), 1);
      who.head.rotation.set(0, 0, 0);
      who.legs[0].rotation.x = who.legs[1].rotation.x = 0;
      glance(who, 0);
      armPose(who, 0, 0.42); armPose(who, 1, 0.42);
      look(who, (T + k * 1.37) % 4.3 < 0.13 ? 'shut' : 'open', 'smile');
    });
    for (const l of this.lights) l.visible = false;
    for (const m of this.numbers) m.visible = false;
    for (const w of Object.values(this.words)) w.group.visible = false;

    if (step.act === 'hello') this.hello(t, T, at, step.long ?? 8.5);
    else this.count(step.n ?? 1, t, T, at, step.long ?? 5.5);
  },

  /** A wave with arm `i`. */
  wave(who, i, much, T) {
    if (much > 0.02) armPose(who, i, 0.42 + much * (1.68 + 0.27 * Math.sin(T * 9)), 0.15 * much);
  },

  /** Hello: all ten run in and wave; the two words show as they are said; at "Let us see" they run off. */
  hello(t, T, at, long) {
    const [odd = 2.7, even = 3.8, see = 4.5] = at;
    const spots = LAYOUTS[10];
    const leave = see + 0.1;
    // They have until just before the step ends to be gone, each voice having its own time to say it.
    const time = long - 0.95 - leave, each = Math.min(1.5, time * 0.68), wait = Math.min(1.1, time - each);
    this.rise(1 - ramp(t, leave + wait + each, leave + wait + each + 0.6));
    spots.forEach((spot, k) => {
      const side = Math.sign(spot[0]);
      // Those in the middle come first and go last, so nobody runs through anybody.
      const outer = Math.abs(spot[0]) / 1.4;
      const u = clamp01((t - 0.05 - outer * 0.35) / 0.95);
      const v = clamp01((t - leave - (1 - outer) * wait) / each);
      if (u <= 0 || v >= 1) return;
      if (v > 0) {
        // Off they go: a wave of the hand first is in the turn; they look where they run.
        const [x1, z, up] = spot;
        const x0 = side * (1.48 * -z + 0.3);
        const x = lerp(x1, x0, v ** 1.6);
        const turn = ramp(v, 0, 0.2);
        const who = this.stand(k, x, z, up, side * 1.15 * turn);
        this.run(who, Math.abs(x - x1), turn);
        look(who, 'happy', 'laugh');
        return;
      }
      const who = this.enter(k, spot, side, u);
      if (u < 1) { look(who, 'open', 'laugh'); return; }
      const hi = during(t, 0.9 + outer * 0.35, odd - 0.1, 0.3);
      this.wave(who, k % 2, hi, T + k * 0.3);
      who.body.position.y += 0.05 * hi * Math.abs(Math.sin(T * 5 + k * 0.7));
      // They look up at each word as it comes.
      const up = during(t, odd, leave, 0.25);
      const way = t < even ? -1 : 1;
      if (hi > 0.4) look(who, 'open', 'laugh');
      if (up > 0) glance(who, way * 0.45 * up, 1.2 * up);
    });
    const away = 1 - ramp(t, long - 1.0, long - 0.6);
    this.card('odd', pop(t, odd - 0.1) * away * (1 + 0.1 * hump(t, odd + 0.35, 0.5)), -0.95);
    this.card('even', pop(t, even - 0.1) * away * (1 + 0.1 * hump(t, even + 0.35, 0.5)), 0.95);
  },

  /** A number: one new child comes, and is left over, or makes a pair. */
  count(n, t, T, at, long) {
    const { kids } = this;
    const odd = n % 2 === 1;
    const [said = 0.45, word = 1.0, rest = 1.5] = at;
    const climbs = n === 8 || n === 10;
    const from = LAYOUTS[n - 1];
    // A pair that will climb is first made in front.
    const to = climbs ? [...LAYOUTS[n].slice(0, n - 2), [MAKE.x - HALF, MAKE.z, 0], [MAKE.x + HALF, MAKE.z, 0]] : LAYOUTS[n];
    const fresh = n - 1, pairs = Math.floor(n / 2);
    const there = 1.05;
    const climbAt = Math.max(rest, there + 0.3) + 0.55, climbed = climbAt + (n === 8 ? 1.4 : 0.7);
    // Everything is back at rest before the step ends, so the next begins as this one ended.
    const calm = 1 - ramp(t, long - 0.45, long - 0.1);

    /* The number and its word: the last ones stay until the new number is said. */
    const out = Math.max(0, said - 0.32), come = out + 0.16;
    const off = 1 - ramp(t, out, come);
    if (n > 1) { this.number(n - 1, off); this.card(odd ? 'even' : 'odd', off); }
    this.number(n, pop(t, come, 0.26) * (1 + 0.05 * hump(t, word, 0.4)));
    this.card(odd ? 'odd' : 'even', pop(t, word - 0.12, 0.28));

    this.rise(n > 8 ? 1 : n === 8 ? ramp(t, 0.9, 1.7) : 0);

    /* Those who are here shuffle back to make room. */
    const k0 = ramp(t, 0.05, 0.95);
    for (let k = 0; k < fresh; k += 1) {
      const [xa, za, up] = from[k], [xb, zb] = to[k];
      const far = Math.hypot(xb - xa, zb - za);
      const who = this.stand(k, lerp(xa, xb, k0), lerp(za, zb, k0), up);
      const moving = far > 0.02 ? 4 * k0 * (1 - k0) : 0;
      if (moving > 0.01) {
        who.legs[0].rotation.x = 0.5 * moving * Math.sin(t * 17 + k);
        who.legs[1].rotation.x = -who.legs[0].rotation.x;
        who.body.position.y += 0.025 * moving * Math.abs(Math.sin(t * 17 + k));
      }
    }

    /* The new child runs in. */
    const side = 1;
    const u = clamp01(t / there);
    const who = this.enter(fresh, to[fresh], side, u);
    if (u < 1) look(who, 'open', 'laugh');
    // Those who are here look at who comes.
    const seen = during(t, 0.1, there + (odd ? 1.0 : 0.1), 0.3);
    for (let k = 0; k < fresh; k += 1) {
      const way = clamp01(Math.abs(who.group.position.x - kids[k].group.position.x)) * Math.sign(who.group.position.x - kids[k].group.position.x);
      glance(kids[k], 0.8 * seen * way);
    }

    if (odd) {
      /* Nobody is free: a look to each side, both hands up with a smile, then a wave to us. */
      const shrug = Math.max(rest, there + 0.55), hello = shrug + 0.85;
      if (t > there) {
        const s = t < shrug ? Math.sin(((t - there) / (shrug - there)) * Math.PI * 2) : 0;
        if (t < shrug) glance(who, -side * s);
        const up = during(t, shrug, hello + 0.1, 0.22) * calm;
        if (up > 0) {
          armPose(who, 0, 0.42 + 0.75 * up, 0.55 * up); armPose(who, 1, 0.42 + 0.75 * up, 0.55 * up);
          who.head.rotation.z = -0.2 * side * up;
          who.body.position.y += 0.02 * up;
        }
        const hi = during(t, hello, long - 0.15, 0.25);
        if (hi > 0) {
          this.wave(who, side > 0 ? 1 : 0, hi, T);
          who.body.position.y += 0.05 * hi * Math.abs(Math.sin((t - hello) * 5));
          who.body.rotation.z = 0.05 * hi * Math.sin(T * 4.5);
          if (hi > 0.5) look(who, (T % 3.1) < 0.12 ? 'shut' : 'open', 'laugh');
        }
      }
    } else if (t > there) {
      /* A partner: they turn to each other as they join hands. */
      const other = kids[fresh - 1];
      const turn = during(t, there - 0.05, there + 0.75, 0.2);
      const way = Math.sign(who.group.position.x - other.group.position.x);
      glance(other, 0.8 * way * turn); glance(who, -0.8 * way * turn);
      if (turn > 0.4) { look(who, 'happy', 'laugh'); look(other, 'happy', 'laugh'); }
    }

    if (climbs && t > climbAt) this.climb(pairs - 1, t - climbAt, climbed - climbAt);

    /* The pairs hop one after another, two by two; and again, if there is time. */
    const start = climbs ? climbed + 0.1 : Math.max(rest, there + 0.62), gap = 0.52, last = n === 10;
    const turnLong = pairs * gap + 0.7;
    const party = last ? start + pairs * gap + 0.15 : 1e9;
    for (let p = 0; p < pairs; p += 1) {
      const mine = !odd && p === pairs - 1;
      const join = mine ? ramp(t, there - 0.05, there + 0.28) : 1;
      let hop = 0;
      if (!odd) {
        for (let r = 0; r < 4; r += 1) {
          const from0 = start + r * turnLong;
          if (r && (last || from0 + pairs * gap > long - 0.3)) break;
          hop = Math.max(hop, hump(t, from0 + p * gap, 0.5));
        }
      }
      const first = mine ? during(t, there + 0.15, start + 0.1, 0.25) : 0;
      const cheer = last ? ramp(t, party, party + 0.25) : 0;
      const jump = Math.max(hop, cheer * Math.abs(Math.sin((t - party) * 5.2)));
      for (const k of [p * 2, p * 2 + 1]) {
        const one = kids[k];
        // Lower when some stand behind: a hop in front must not cover a face at the back.
        one.body.position.y += (n < 7 ? 0.13 : p > 2 ? 0.06 : 0.07) * jump;
        if (hop > 0.05 || cheer > 0.3) look(one, 'happy', 'laugh');
        if (jump > 0) { one.legs[0].rotation.x = -0.25 * jump; one.legs[1].rotation.x = 0.25 * jump; }
        // The free arm: up in a hop, waved high in the cheer.
        const free = (one.group.position.x < kids[k % 2 ? k - 1 : k + 1].group.position.x) ? 0 : 1;
        const out = Math.max(0.55 * hop, cheer);
        if (out > 0.02) armPose(one, free, 0.42 + out * (1.86 + 0.1 * cheer * Math.sin(T * 8 + k)), 0.1);
      }
      const kept = p > 2 ? BACK_LIFT * (mine ? ramp(t, there + 0.1, there + 0.4) : 1) : 0;
      this.hold(p, join, Math.max(first, hop, cheer, kept));
      // A new pair that is about to climb has its light in front, as the line is said, and again on the step.
      const made = mine && climbs ? during(t, there + 0.2, climbAt + 0.1, 0.25) : 0;
      const shine = Math.max(hop, 0.75 * cheer, made);
      if (shine > 0.02) {
        const l = this.lights[p], a = kids[p * 2].group.position, b = kids[p * 2 + 1].group.position;
        l.visible = true;
        l.position.set((a.x + b.x) / 2, (a.y + b.y) / 2 + TALL * 0.6, a.z - 0.17);
        l.scale.set(1.3, 1.15, 1);
        l.material.opacity = 0.85 * shine;
      }
    }
  },

  remove() { this.el.removeObject3D('mesh'); },
});
