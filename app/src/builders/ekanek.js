/**
 * "One and many" as a little play on one plain page (tools/build/onemany.js,
 * page app/stages/ekanekpage.json).
 *
 *   ekanek   a round of light, a wide low stand with the two words on its
 *            front, a boy, twelve flowers, twelve balls, one sun, many birds
 *
 * The boy says it with his hands: ONE is one finger, MANY is both arms thrown
 * wide. One flower grows and opens; then many spring up round it. One ball
 * bounces in; then many come bouncing after it. ONE stands always on the left
 * and MANY always on the right, so when both are shown the one thing stands
 * over its word and the crowd over the other.
 *
 * The things of one kind are one size: only how MANY there are is different.
 * While the first flower and the first ball are alone they are drawn bigger, as
 * if brought near; each eases to the common size before the others come, so
 * that nobody reads "big and small" for "one and many".
 *
 * When each word is said is in ekanek-plan.js. Everything here is a sum of the
 * step's own clock (lesson-seconds.js): every headset shows the same moment,
 * and Pause holds it. The flowers are drawn all together (InstancedMesh): the
 * whole garden is five draw calls.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import { mergeParts, place } from './terrain.js';
import { armTo, gaze, look, makeBoy, point, rest, shadeEyes, showOne, stride, throwWide, unmakeBoy, wave } from './ekanek-child.js';
import { ACTS, TIMES, WORDS } from './ekanek-plan.js';

/* ------------------------------------------------------------- the plan -- */

/** The stand's top and front, and the lines things stand on: the boy, the front row, the back row. */
const TOP = 0.69, FRONT = -2.15, BOY_Z = -2.36, ROW = -2.55, BACK = -3.05;
/** How far the back row's step comes up out of the stand, so that no flower hides another. */
const RISE = 0.46;
/** The two words on the front of the stand. */
const WORD = { one: -1.4, many: 0.78, y: 0.446, h: 0.17, hindi: 0.312 };
/** Metres to the side that are `px` from the middle of the flat view, `z` away. */
const side = (px, z) => (px * -z) / 437;

/** Where the boy stands on each step, in metres. */
const HOME = [0, 0.96, 0.7, -0.79, 0.92, 0, -0.77];
const BOY = 1.13;

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
const ramp = (t, from, to) => smooth((t - from) / (to - from));
const during = (t, from, to, soft = 0.25) => smooth(Math.min((t - from) / soft, (to - t) / soft));
const pop = (t, at, long = 0.4) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.28 * Math.sin(Math.PI * u)); };
const jump = (t, from, high, long = 0.42) => { const u = (t - from) / long; return u <= 0 || u >= 1 ? 0 : high * 4 * u * (1 - u); };

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}
/** The language the class hears: a headset is only told it by the clip that plays (see space-labels.js). */
function spokenLanguage() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang;
}

/* ---------------------------------------------------- shapes and colours -- */

const quiet = (mesh, casts = false, takes = false) => { mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes; return mesh; };
const paint = (rough = 0.62) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0, side: THREE.DoubleSide, toneMapped: false });
const blob = (x, y, z, sx, sy, sz, color, turn = {}, shade = [0.86, 1.05], fine = 16) => ({ geometry: new THREE.SphereGeometry(1, fine, Math.round(fine * 0.7)), matrix: place(x, y, z, { sx, sy, sz, ...turn }), color, shade });

/** A slab lying down with round corners, its top at 0. */
function slab(w, d, r, thick, bevel = 0.02) {
  const a = w / 2 - bevel - r, b = d / 2 - bevel - r, s = new THREE.Shape();
  s.absarc(a, b, r, 0, Math.PI / 2, false);
  s.absarc(-a, b, r, Math.PI / 2, Math.PI, false);
  s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5, false);
  s.absarc(a, -b, r, Math.PI * 1.5, TAU, false);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: thick - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 12 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -thick + bevel, 0);
  return g;
}

/* ---------------------------------------------------------- the flowers -- */

/** How much bigger the one flower is while it is alone, as if it were brought closer. */
const CLOSE = 1.17;
const POT = 0.25, STEM = 1.07, OUTER = 9, INNER = 7;
/** [petals, inner petals, middle]. The first is THE one flower. */
const BLOOMS = [
  ['#f5265f', '#ff6d92', '#ffc21a'], ['#ffd000', '#ffe566', '#a3501a'], ['#8a4be0', '#b58bf5', '#ffc21a'], ['#ff7a12', '#ffa54a', '#8f3f14'],
  ['#2f7df0', '#7fb4ff', '#ffc21a'], ['#ff6fae', '#ffa9d0', '#ffc21a'], ['#e5281e', '#ff6a55', '#ffc21a'], ['#ffd000', '#ffe566', '#a3501a'],
  ['#c02fc0', '#e67be6', '#ffc21a'], ['#ff7a12', '#ffa54a', '#8f3f14'], ['#2f7df0', '#7fb4ff', '#ffc21a'], ['#ff6fae', '#ffa9d0', '#ffc21a'],
];
/** Step 3, in pixels from the middle: the first is the one, in the middle; then the front row, then the back. */
const BED = [0, -300, -202, -102, 232, 326, -252, -154, -54, 50, 154, 262];
/** Step 4: the one alone on the left; the crowd on the right, each keeping its place in its row, so none passes through another. */
const PARTED = [-320, 10, 86, 161, 237, 312, -22, 44, 110, 176, 242, 306];
/** The order they spring up in: from the one outward. */
const TURN = [0, 9, 5, 1, 3, 10, 7, 4, 2, 0, 6, 8];
const isBack = (i) => i > 5;

/** One petal: from its root at 0 up along +y, a little cupped, pale at the tip. */
function petalGeometry() {
  const g = new THREE.SphereGeometry(1, 10, 10);
  const p = g.getAttribute('position'), colour = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i), v = (p.getY(i) + 1) / 2, z = p.getZ(i);
    const narrow = 0.42 + 0.58 * smooth(v * 1.5);
    p.setXYZ(i, x * 0.076 * narrow, v * 0.225, z * 0.013 + 0.3 * (x * 0.076) ** 2 / 0.076 + 0.02 * Math.sin(v * Math.PI));
    colour.fill(0.72 + 0.34 * smooth(v * 1.1), i * 3, i * 3 + 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  g.computeVertexNormals();
  return g;
}
const leafParts = [-1, 1].map((s) => {
  const g = new THREE.SphereGeometry(1, 12, 8);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i += 1) {
    const u = (p.getX(i) + 1) / 2, y = p.getY(i), z = p.getZ(i), w = Math.sin(Math.PI * u ** 0.8) ** 0.8;
    p.setXYZ(i, s * u * 0.23, 0.1 * u - 0.09 * u * u + z * 0.055 * w * 0.75 + y * 0.008, z * 0.055 * w);
  }
  g.computeVertexNormals();
  return { geometry: g, matrix: place(0, s < 0 ? 0.36 : 0.5, 0, { rz: s * 0.35 }), color: '#35a83c', shade: [0.85, 1.15] };
});

function garden(root) {
  const n = BLOOMS.length, tint = (rough) => paint(rough);
  const many = (geometry, count, rough) => {
    const m = new THREE.InstancedMesh(geometry, tint(rough), count);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < count; i += 1) m.setColorAt(i, new THREE.Color('#ffffff'));
    m.frustumCulled = false;
    root.add(quiet(m, true));
    return m;
  };
  const g = {
    pots: many(mergeParts([
      { geometry: new THREE.CylinderGeometry(0.115, 0.085, 0.2, 20), matrix: place(0, 0.1, 0), color: '#e2703a', shade: [0.86, 1.04] },
      { geometry: new THREE.CylinderGeometry(0.13, 0.13, 0.055, 20), matrix: place(0, 0.215, 0), color: '#f08a50', shade: [0.96, 1.03] },
      { geometry: new THREE.CylinderGeometry(0.112, 0.112, 0.01, 18), matrix: place(0, 0.24, 0), color: '#6d4025' },
    ]), n, 0.8),
    stems: many(mergeParts([{ geometry: new THREE.CylinderGeometry(0.0165, 0.021, 1, 9), matrix: place(0, 0.5, 0), color: '#3fae3f', shade: [0.85, 1.1] }]), n, 0.7),
    leaves: many(mergeParts(leafParts), n, 0.65),
    petals: many(petalGeometry(), n * (OUTER + INNER), 0.6),
    hearts: many(mergeParts([
      blob(0, 0, 0, 0.088, 0.088, 0.05, '#ffffff', {}, [0.9, 1.05], 20),
      ...Array.from({ length: 26 }, (_, k) => { const r = 0.074 * Math.sqrt((k + 0.5) / 26), a = k * 2.39996; return blob(r * Math.cos(a), r * Math.sin(a), 0.05 * Math.sqrt(1 - (r / 0.088) ** 2), 0.0085, 0.0085, 0.0075, '#ffffff', {}, [1.18, 1.18], 6); }),
    ]), n, 0.7),
    n,
  };
  g.colours = BLOOMS.map((b) => b.map((c) => new THREE.Color(c)));
  return g;
}

const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4(), S = new THREE.Vector3(), O = new THREE.Vector3(), EUL = new THREE.Euler(), QU = new THREE.Quaternion(), C = new THREE.Color();
const NONE = new THREE.Matrix4().makeScale(0, 0, 0);
const trs = (out, x, y, z, rx, ry, rz, s, sy = s, sz = s) => out.compose(O.set(x, y, z), QU.setFromEuler(EUL.set(rx, ry, rz)), S.set(s, sy, sz));

/** Stand flower `i`: `pot`, `grow` and `open` each 0 to 1; `bow` forward and `lean` to the side in radians; `lit` 0 to 1. */
function plant(g, i, { x, y, z, pot = 1, grow = 1, open = 1, bow = 0, lean = 0, lit = 0, size = 1 }) {
  const { pots, stems, leaves, petals, hearts, colours } = g, all = OUTER + INNER;
  const bright = 1 + 0.45 * lit;
  if (pot < 0.01) {
    for (const m of [pots, stems, leaves, hearts]) m.setMatrixAt(i, NONE);
    for (let k = 0; k < all; k += 1) petals.setMatrixAt(i * all + k, NONE);
    return;
  }
  trs(M, x, y, z, 0, Math.atan2(-x, -z), 0, pot * size);
  pots.setMatrixAt(i, M);
  // The stem leans from its foot, and the head nods a little more than the stem.
  M.multiply(trs(M2, 0, POT - 0.015, 0, bow * 0.45, 0, lean, 1));
  const up = Math.max(0.001, grow);
  stems.setMatrixAt(i, M3.copy(M).multiply(trs(M2, 0, 0, 0, 0, 0, 0, grow > 0.01 ? 1 : 0, STEM * up)));
  const leaf = smooth((grow - 0.35) / 0.6);
  leaves.setMatrixAt(i, M3.copy(M).multiply(trs(M2, 0, 0, 0, 0, 0, 0, leaf, Math.max(leaf, 0.001) * Math.min(1, up))));
  const head = smooth((grow - 0.2) / 0.5);
  M.multiply(trs(M2, 0, STEM * up, 0.03, 0.1 + bow * 0.8, 0, 0, Math.max(0.0001, head)));
  const flat = smooth(open);
  hearts.setMatrixAt(i, M3.copy(M).multiply(trs(M2, 0, 0, 0.022, 0, 0, 0, mix(0.45, 1, flat))));
  hearts.setColorAt(i, C.copy(colours[i][2]).multiplyScalar(bright));
  for (let k = 0; k < all; k += 1) {
    const outer = k < OUTER, a = outer ? (k / OUTER) * TAU : ((k - OUTER + 0.5) / INNER) * TAU;
    // Shut, a petal points at the child; open, it lies out flat.
    const fold = mix(1.35, outer ? 0.12 : 0.42, clamp01(open * 1.25 - (outer ? 0 : 0.2)));
    trs(M2, 0, 0, 0, 0, 0, a, 1);
    M3.copy(M).multiply(M2).multiply(trs(M2, 0, 0.055 * flat, outer ? 0 : 0.012, fold, 0, 0, outer ? 1.03 : 0.76, (outer ? 1.03 : 0.76) * mix(0.75, 1, flat)));
    petals.setMatrixAt(i * all + k, M3);
    petals.setColorAt(i * all + k, C.copy(colours[i][outer ? 0 : 1]).multiplyScalar(bright));
  }
}
function planted(g) {
  for (const m of [g.pots, g.stems, g.leaves, g.petals, g.hearts]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}

/* ------------------------------------------------------------ the balls -- */

/** The first ball while it is alone, and every ball when they are seen together. */
const BIG = 0.58, SMALL = 0.29;
const STRIPES = [
  ['#f0322a', '#ffffff', '#ffc414', '#ffffff', '#2478e8', '#ffffff'],
  ...['#ff8a14', '#2478e8', '#e8327a', '#2fae4a', '#8a4be0', '#ffc414', '#f0322a', '#12a5b8', '#ff6fae', '#7cc41e', '#2b3fa8'].map((c) => [c, '#ffffff', c, '#ffffff', c, '#ffffff']),
];
function stripedBall(colours, r) {
  const gores = colours.length, parts = colours.map((color, k) => ({ geometry: new THREE.SphereGeometry(r, 5, 18, (k / gores) * TAU, TAU / gores), matrix: place(0, 0, 0), color, shade: [1, 1] }));
  const caps = [1, -1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 1.004, 18, 4, 0, TAU, 0, 0.27), matrix: place(0, 0, 0, { rx: s > 0 ? 0 : Math.PI }), color: colours[0], shade: [1, 1] }));
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, clearcoat: 0.45, clearcoatRoughness: 0.3, toneMapped: false });
  const mesh = quiet(new THREE.Mesh(mergeParts(parts.concat(caps)), mat), true);
  // Tipped, so that the stripes and the round cap are both seen, and it rolls about the line of sight.
  mesh.rotation.set(0.75, 0.35, 0.25);
  const group = new THREE.Group();
  group.add(mesh);
  group.visible = false;
  return { group, mesh, mat, r };
}
/** The line every ball of the front row stands on, the ONE ball too: clear of the step behind. */
const BALL_Z = -2.5;
/** Step 6: where the first ball stands among the others, in pixels from the middle. */
const FIRST = -108;
/** Step 6: where each of the eleven comes to rest: [px, row]. Those marked `true` never quite stop bouncing. */
const SPREAD = [
  [-320, 'front'], [-214, 'front'], [108, 'front'], [214, 'front'], [320, 'front'],
  [-262, 'back'], [-170, 'back', true], [-90, 'back'], [90, 'back', true], [170, 'back'], [262, 'back', true],
];
const landing = ([px, row]) => {
  const z = row === 'front' ? BALL_Z : BACK;
  return { x: side(px, z), y: TOP + (row === 'front' ? 0 : RISE) + SMALL, z };
};
/** Step 7: the ONE ball, and the heap: four on the stand, four on the step behind them, and three lying on those. */
const ALONE = { x: side(-312, BALL_Z), y: TOP + SMALL, z: BALL_Z };
const HEAP = [[4, BALL_Z, 0], [4, BACK, RISE], [3, BACK, RISE + SMALL * Math.sqrt(3)]].flatMap(([n, z, up]) => (
  Array.from({ length: n }, (_, k) => ({ x: side(178, BALL_Z) + (k - (n - 1) / 2) * SMALL * 2, y: TOP + SMALL + up, z }))));
/** Which place in the heap each ball of step 6 goes to, so that few cross. */
const INTO = [8, 0, 1, 2, 3, 4, 9, 5, 6, 7, 10];

/** A ball that comes in along x from `x0` to `x1`, touching down at `first` and then twice more, lower each time. */
function bounceIn(t, first, x0, x1, floor, highs, longs) {
  let from = first - longs[0], begin = from;
  const end = first + longs.slice(1).reduce((a, b) => a + b, 0);
  const x = mix(x0, x1, 1 - (1 - clamp01((t - begin) / (end + 0.25 - begin))) ** 1.7);
  if (t < from) return { x: x0, y: floor + 9, squash: 0, gone: true };
  // It comes in already falling.
  if (t < first) { const u = (t - from) / longs[0]; return { x, y: floor + highs[0] * (1 - u * u), squash: 0 }; }
  from = first;
  for (let k = 1; k < longs.length; k += 1) {
    if (t < from + longs[k]) { const u = (t - from) / longs[k]; return { x, y: floor + highs[k] * 4 * u * (1 - u), squash: 0.16 * Math.exp(-14 * u * longs[k]) }; }
    from += longs[k];
  }
  return { x, y: floor, squash: 0.08 * Math.exp(-8 * (t - from)) };
}

/* ------------------------------------------------------ one sun, many birds -- */

function makeSun() {
  const group = new THREE.Group(), rays = new THREE.Group(), skin = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false });
  rays.add(quiet(new THREE.Mesh(mergeParts(Array.from({ length: 12 }, (_, k) => {
    const a = (k / 12) * TAU, long = k % 2 ? 0.085 : 0.13;
    return { geometry: new THREE.CapsuleGeometry(0.024, long, 4, 8), matrix: place(-Math.sin(a) * (0.29 + long / 2), Math.cos(a) * (0.29 + long / 2), 0, { rz: a }), color: '#ffab1a', shade: [1, 1] };
  })), skin)));
  const eye = (s) => ({ geometry: new THREE.CircleGeometry(0.027, 18), matrix: place(s * 0.082, 0.045, 0.03, { sy: 1.3 }), color: '#5a2c10', shade: [1, 1] });
  group.add(rays, quiet(new THREE.Mesh(mergeParts([
    { geometry: new THREE.CircleGeometry(0.235, 44), matrix: place(0, 0, 0.01), color: '#ffcf24', shade: [0.94, 1.04] },
    eye(-1), eye(1),
    ...[-1, 1].map((s) => ({ geometry: new THREE.CircleGeometry(0.036, 18), matrix: place(s * 0.145, -0.03, 0.03), color: '#ff9a4a', shade: [1, 1] })),
    { geometry: new THREE.TorusGeometry(0.085, 0.013, 6, 24, Math.PI), matrix: place(0, -0.025, 0.03, { rz: Math.PI }), color: '#5a2c10', shade: [1, 1] },
  ]), skin)));
  group.visible = false;
  return { group, rays };
}

/** The flock: [across, up, away] from its middle, in metres. */
const FLOCK = [[-0.92, 0.02, 0], [-0.62, 0.27, 0.1], [-0.55, -0.12, 0.05], [-0.26, 0.1, 0], [-0.1, 0.38, 0.1], [0.06, -0.16, 0], [0.26, 0.18, 0.05], [0.56, -0.05, 0.1], [0.62, 0.34, 0], [0.92, 0.12, 0.05]];
const BIRDS = ['#2478e8', '#f0322a', '#ff8a14', '#2fae4a', '#e8327a', '#2478e8', '#8a4be0', '#ff8a14', '#12a5b8', '#f0322a'];
function makeFlock(root) {
  const mat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });
  const many = (parts) => {
    const m = new THREE.InstancedMesh(mergeParts(parts), mat(), FLOCK.length);
    BIRDS.forEach((c, i) => m.setColorAt(i, new THREE.Color(c)));
    m.frustumCulled = false;
    root.add(quiet(m));
    return m;
  };
  const plain = (parts) => { const m = many(parts); FLOCK.forEach((_, i) => m.setColorAt(i, new THREE.Color('#ffffff'))); return m; };
  const wing = (s) => ({ geometry: new THREE.SphereGeometry(1, 12, 8), matrix: place(-0.01, 0.075, s * 0.01, { sx: 0.05, sy: 0.085, sz: 0.012 }), color: '#ffffff', shade: [0.8, 1.15] });
  // Each looks along +x, side on to the child.
  return {
    body: many([
      blob(0, 0, 0, 0.1, 0.066, 0.06, '#ffffff'), blob(0.085, 0.045, 0, 0.055, 0.053, 0.05, '#ffffff'),
      blob(-0.125, 0.012, 0, 0.06, 0.014, 0.034, '#ffffff', { rz: -0.2 }),
    ]),
    trim: plain([
      { geometry: new THREE.ConeGeometry(0.019, 0.05, 10), matrix: place(0.155, 0.038, 0, { rz: -Math.PI / 2 }), color: '#ffb01a' },
      blob(0.1, 0.058, -0.044, 0.0135, 0.0145, 0.008, '#24140f', {}, [1, 1], 8), blob(0.015, -0.022, -0.03, 0.062, 0.042, 0.034, '#fff3df', {}, [1, 1], 12),
    ]),
    near: many([wing(1)]), far: many([wing(-1)]),
  };
}

/* ------------------------------------------------------------ the words -- */

/** The outline of one letter as shapes, in em (see letter3d.js: y comes pointing down). */
function shapesFor(glyph, unitsPerEm) {
  const path = new THREE.ShapePath(), s = 1 / unitsPerEm;
  for (const c of glyph.commands) {
    if (c[0] === 'M') path.moveTo(c[1] * s, -c[2] * s);
    else if (c[0] === 'L') path.lineTo(c[1] * s, -c[2] * s);
    else if (c[0] === 'Q') path.quadraticCurveTo(c[1] * s, -c[2] * s, c[3] * s, -c[4] * s);
    else if (c[0] === 'C') path.bezierCurveTo(c[1] * s, -c[2] * s, c[3] * s, -c[4] * s, c[5] * s, -c[6] * s);
    else if (c[0] === 'Z') path.currentPath?.closePath();
  }
  return path.toShapes(false);
}
function solidText(text, h, color, font) {
  const em = h / 0.714, depth = 0.1, gap = 0.11, group = new THREE.Group();
  const materials = [
    new THREE.MeshStandardMaterial({ color, roughness: 0.45, emissive: new THREE.Color(color), emissiveIntensity: 0.15 }),
    new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.6), roughness: 0.5 }),
  ];
  let pen = 0;
  const made = [...text].map((char) => {
    const g = new THREE.ExtrudeGeometry(shapesFor(font.glyphs[char], font.unitsPerEm), { depth, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.02, bevelSegments: 3, curveSegments: 10 });
    g.computeBoundingBox();
    const low = g.boundingBox.min.x, wide = g.boundingBox.max.x - low;
    g.translate(pen - low, 0, 0);
    pen += wide + gap;
    return g;
  });
  for (const g of made) { g.translate(-(pen - gap) / 2, 0, 0); g.scale(em, em, em); group.add(quiet(new THREE.Mesh(g, materials))); }
  return { group, face: materials[0] };
}
let hindiFace = null;
const loadHindi = () => { hindiFace ??= new FontFace('EkanekHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((face) => { document.fonts.add(face); }).catch((error) => console.error('[ekanek] could not load the Hindi letters', error)); return hindiFace; };
/** A Hindi word, drawn by the browser, which joins the letters; a little bolder than the font is. */
function hindiWord(text, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 768; canvas.height = 384;
  const ctx = canvas.getContext('2d');
  ctx.font = '200px EkanekHindi, sans-serif';
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.fillStyle = ctx.strokeStyle = color;
  ctx.lineWidth = 9;
  ctx.fillText(text, 384, 235); ctx.strokeText(text, 384, 235);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return quiet(new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.35), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false, fog: false })));
}

/* -------------------------------------------------------------- the play -- */

AFRAME.registerComponent('ekanek', {
  init() {
    const root = new THREE.Group();
    this.root = root;
    this.el.setObject3D('mesh', root);

    this.moon = quiet(new THREE.Mesh(new THREE.CircleGeometry(3.05, 80), new THREE.MeshBasicMaterial({ color: '#f1fbfb', fog: false, toneMapped: false })));
    this.moon.position.set(0, 1.35, -4.1);
    root.add(this.moon);

    root.add(quiet(new THREE.Mesh(mergeParts([
      { geometry: slab(4.7, 1.45, 0.3, 0.075), matrix: place(0, TOP, FRONT - 0.7), color: '#f0be82' },
      { geometry: slab(4.58, 1.36, 0.26, 0.62), matrix: place(0, TOP - 0.07, FRONT - 0.7), color: '#efe2ca' },
    ]), paint(0.9)), false, true));
    this.riser = quiet(new THREE.Mesh(mergeParts([
      { geometry: slab(4.6, 0.46, 0.12, 0.06), matrix: place(0, 0, 0), color: '#f0be82' },
      { geometry: slab(4.52, 0.4, 0.1, 0.46), matrix: place(0, -0.055, 0), color: '#efd9b4' },
    ]), paint(0.9)), false, true);
    this.riser.position.set(0, TOP - 0.02, BACK);
    root.add(this.riser);

    this.garden = garden(root);
    this.balls = STRIPES.map((s, i) => { const b = stripedBall(s, i ? SMALL : BIG); root.add(b.group); return b; });
    this.sun = makeSun();
    root.add(this.sun.group);
    this.flock = makeFlock(root);
    this.boy = makeBoy();
    this.boy.group.scale.setScalar(BOY);
    root.add(this.boy.group);
    this.write();
  },

  async write() {
    const [font] = await Promise.all([loadOutlines(), loadHindi()]);
    if (!this.el.parentNode) return;
    this.words = Object.fromEntries(Object.entries(WORDS).map(([key, w]) => {
      const group = new THREE.Group(), solid = solidText(w.en, WORD.h, w.color, font), hindi = hindiWord(w.hi, w.color);
      hindi.position.set(0, WORD.hindi - WORD.y, 0.012);
      group.add(solid.group, hindi);
      group.visible = false;
      this.root.add(group);
      return [key, { group, face: solid.face }];
    }));
    this.el.emit('object3dset', { type: 'mesh' });
  },

  tick() {
    if (!showing(this.el)) return;
    this.moon.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    const step = Math.max(1, Math.min(ACTS.length, stepNumber()));
    const at = (TIMES[spokenLanguage()] ?? TIMES.en)[step - 1];
    const t = stepSeconds(), T = lessonSeconds();

    for (let i = 0; i < this.garden.n; i += 1) plant(this.garden, i, { x: 0, y: 0, z: 0, pot: 0 });
    for (const b of this.balls) { b.group.visible = false; }
    if (this.words) for (const w of Object.values(this.words)) { w.group.visible = false; w.face.emissiveIntensity = 0.15; }
    this.sun.group.visible = false;
    this.birds(-1, T);
    this.rise(0);
    rest(this.boy, T);
    this.boy.group.position.set(HOME[step - 1], TOP, BOY_Z);
    this.boy.group.rotation.set(0, 0, 0);
    const blink = (T % 4.1) > 3.98;
    look(this.boy, blink ? 'shut' : 'open', 'smile');

    this[ACTS[step - 1]](t, T, at);
    planted(this.garden);
  },

  /** The step of the back row: `k` 0 (level with the stand) to 1. */
  rise(k) { this.riser.position.y = TOP - 0.005 + RISE * k; this.riser.visible = k > 0.005; },
  /** A word on the front of the stand, popping up at `when` and lighting again at `again`. */
  word(key, t, when, again = -9) {
    const w = this.words?.[key], size = pop(t, when - 0.14, 0.32);
    if (!w || size <= 0.01) return;
    const lit = Math.max(during(t, when, when + 0.9, 0.2), during(t, again, again + 0.8, 0.2));
    w.group.visible = true;
    w.group.position.set(WORD[key], WORD.y, FRONT + 0.03);
    w.group.scale.setScalar(size * (1 + 0.07 * lit));
    w.face.emissiveIntensity = 0.15 + 0.35 * lit;
  },
  /** He walks from where the last step left him; returns how much he is walking. */
  walk(t, step, from, to) {
    const a = HOME[step - 2], b = HOME[step - 1], k = ramp(t, from, to), going = during(t, from, to, 0.12) * Math.min(1, Math.abs(b - a) * 3);
    this.boy.group.position.x = mix(a, b, k);
    this.boy.group.rotation.y = Math.sign(b - a) * 0.7 * going;
    stride(this.boy, Math.abs(b - a) * k, going);
    return going;
  },
  hop(t, when, high = 0.09, long = 0.4) { this.boy.group.position.y += jump(t, when, high, long); },
  /** Turning from side to side, arms wide. */
  delight(t, T, from, to = 99, up = 0.42) {
    const k = ramp(t, from, from + 0.28) * (1 - ramp(t, to, to + 0.3));
    throwWide(this.boy, k, up + 0.1 * Math.sin(T * 5));
    if (k > 0.3) look(this.boy, 'happy', 'laugh');
    const turn = k * Math.sin((t - from) * 2.1);
    this.boy.group.rotation.y += 0.34 * turn;
    this.boy.head.rotation.y = 0.35 * turn;
  },
  one(t, i, from, to = 99) {
    const k = ramp(t, from - 0.18, from + 0.12) * (1 - ramp(t, to, to + 0.25));
    showOne(this.boy, i, k, 0.02 * Math.sin(Math.max(0, t - from) * 5) * during(t, from, from + 1.4));
    return k;
  },

  /** 1. He hops up on the stand, walks in and waves. One finger; both arms wide. */
  hello(t, T, at) {
    const { boy } = this, up = clamp01(t / 0.45), k = ramp(t, 0.35, 1.35);
    boy.group.position.set(up < 1 ? mix(-3.2, -1.75, up) : mix(-1.75, HOME[0], k), TOP + (up < 1 ? 0.42 * Math.sin(Math.PI * up) - 2 * (1 - up) ** 4 : 0), BOY_Z);
    const going = during(t, 0.35, 1.35, 0.15);
    boy.group.rotation.y = 0.75 * Math.max(going, up < 1 ? 1 : 0);
    stride(boy, 1.75 * k, going);
    boy.head.rotation.y = -0.4 * going;
    const hi = during(t, 0.4, at.one - 0.3, 0.2);
    wave(boy, 0, T, hi);
    if (hi > 0.3) look(boy, 'open', 'laugh');
    this.one(t, 0, at.one, at.many - 0.2);
    this.delight(t, T, at.many - 0.1);
    this.hop(t, at.many, 0.1);
    this.word('one', t, at.one);
    this.word('many', t, at.many);
  },

  bloom(i, t, from, quick, spot, more = {}) {
    plant(this.garden, i, {
      ...spot,
      pot: pop(t, from, 0.3 * quick), grow: Math.min(1.06, pop(t, from + 0.12 * quick, 0.75 * quick) ** 0.9), open: clamp01((t - from - 0.55 * quick) / (0.6 * quick)),
      ...more,
    });
  },
  sway: (i, T) => 0.022 * Math.sin(T * 1.6 + i * 1.7),

  /** 2. One flower grows out of its pot and opens; he points at it, then says "one" with a finger. */
  oneFlower(t, T, at) {
    this.walk(t, 2, 0, 0.5);
    const lit = during(t, at.one + 0.75, at.one + 1.7, 0.25) + during(t, 3.3, 4.2, 0.25);
    this.bloom(0, t, Math.max(0, at.one - 0.45), 1, { x: 0, y: TOP, z: ROW }, { lean: this.sway(0, T), lit: 0.6 * lit, size: CLOSE });
    const show = ramp(t, at.one - 0.12, at.one + 0.2) * (1 - ramp(t, 2.9, 3.15));
    point(this.boy, 0, 0.3, show, 0.05);
    this.boy.group.rotation.y += -0.3 * show;
    this.boy.head.rotation.y = -0.4 * show;
    gaze(this.boy, -show, show);
    this.one(t, 0, 3.3);
    if (t > at.one + 0.5) look(this.boy, t > 3.2 ? 'happy' : 'open', 'laugh');
    this.word('one', t, at.one, 3.3);
  },

  /** 3. The one stays, and many more spring up all round it. */
  manyFlowers(t, T, at) {
    this.walk(t, 3, 0, 0.45);
    plant(this.garden, 0, { x: 0, y: TOP, z: ROW, lean: this.sway(0, T), size: mix(CLOSE, 1, ramp(t, 0, at.many)) });
    this.rise(ramp(t, at.many - 0.4, at.many + 0.1));
    for (let i = 1; i < 12; i += 1) {
      const z = isBack(i) ? BACK : ROW;
      this.bloom(i, t, at.many - 0.05 + TURN[i] * 0.16, 0.62, { x: side(BED[i], z), y: TOP + (isBack(i) ? RISE : 0), z }, { lean: this.sway(i, T), lit: 0.5 * during(t, 3.6 + TURN[i] * 0.06, 4.2 + TURN[i] * 0.06, 0.2) });
    }
    this.delight(t, T, at.many - 0.05);
    this.hop(t, at.many, 0.1);
    this.hop(t, 3.6, 0.1);
    this.word('many', t, at.many, 3.6);
  },

  /** 4. The one alone, and the crowd. Each lights at its word. */
  bothFlowers(t, T, at) {
    this.rise(1);
    const k = ramp(t, 0, 0.48), tidy = Math.max(3.9, at.many + 2.1);
    for (let i = 0; i < 12; i += 1) {
      const z = isBack(i) ? BACK : ROW, wave1 = at.many + (i % 6) * 0.1 + (isBack(i) ? 0.05 : 0);
      const lit = i ? during(t, wave1, wave1 + 0.75, 0.2) + during(t, tidy + 0.7 + (i % 6) * 0.08, tidy + 1.3 + (i % 6) * 0.08, 0.2) : during(t, at.one, at.one + 0.95, 0.18) + during(t, tidy, tidy + 0.7, 0.2);
      const nod = i ? 0.3 * Math.sin(clamp01((t - wave1) / 0.7) * Math.PI) : 0.62 * Math.sin(clamp01((t - at.one - 0.12) / 0.95) * Math.PI) + 0.5 * Math.sin(clamp01((t - tidy) / 0.8) * Math.PI);
      plant(this.garden, i, {
        x: side(mix(BED[i], PARTED[i], k), z), y: TOP + (isBack(i) ? RISE : 0) + (i ? 0.05 : 0.14) * Math.abs(Math.sin(k * Math.PI * 2)), z: z + (i ? 0 : 0.3 * Math.sin(k * Math.PI)),
        lean: this.sway(i, T), bow: nod, lit,
      });
    }
    this.walk(t, 4, 0, 0.5);
    const left = ramp(t, at.one - 0.1, at.one + 0.2) * (1 - ramp(t, at.many - 0.3, at.many - 0.05));
    point(this.boy, 0, 0.98, left, 0.05);
    this.boy.head.rotation.y = -0.5 * left;
    gaze(this.boy, -left);
    // Then once more without words: one finger, and both arms.
    this.one(t, 0, tidy, tidy + 0.5);
    for (const [a, b] of [[at.many - 0.05, tidy - 0.4], [tidy + 0.75, 99]]) {
      const w = ramp(t, a, a + 0.25) * (1 - ramp(t, b, b + 0.25));
      throwWide(this.boy, w, 1.06 + 0.05 * Math.sin(T * 5));
      if (w > 0.3) { look(this.boy, 'happy', 'laugh'); this.boy.head.rotation.y = 0.35 * w; }
    }
    this.word('one', t, at.one, tidy);
    this.word('many', t, at.many, tidy + 0.7);
  },

  /** Stand ball `i` with its middle at a place. It turns as far as it has rolled. */
  put(i, { x, y, z }, { squash = 0, lit = 0, r = this.balls[i].r } = {}) {
    const b = this.balls[i];
    b.group.visible = true;
    b.group.position.set(x, y - r * squash, z);
    b.group.scale.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5).multiplyScalar((r / b.r) * (1 + 0.05 * lit));
    // The squash is upright and the turning is inside it.
    b.mesh.rotation.set(0.75, 0.35, 0.25);
    b.mesh.rotateOnWorldAxis(THREE.Object3D.DEFAULT_UP.clone().set(0, 0, 1), -x / b.r);
    b.mat.color.setScalar(1 + 0.45 * lit);
  },
  /** The big ball: lying in the middle (0) to held up beside him (1). */
  bigBall(k, x0, x1) {
    return { x: mix(x0, x1, k), y: TOP + BIG + 0.42 * k + 0.1 * Math.sin(Math.PI * k), z: mix(-2.66, -2.5, k) };
  },

  /** 5. The flowers have gone. One ball bounces in; he catches it and holds it up. */
  oneBall(t, T, at) {
    if (t < 0.55) for (let i = 0; i < 12; i += 1) {
      const z = isBack(i) ? BACK : ROW, k = 1 - ramp(t, (i % 6) * 0.03, 0.28 + (i % 6) * 0.03);
      plant(this.garden, i, { x: side(PARTED[i], z), y: TOP + (isBack(i) ? RISE : 0), z, pot: k, grow: k, open: k });
    }
    this.rise(1 - ramp(t, 0.2, 0.6));
    this.walk(t, 5, 0, 0.7);
    const fall = bounceIn(t, at.one, -2.7, -0.14, TOP + BIG, [2.7, 0.8, 0.42, 0.16], [0.5, 0.6, 0.46, 0.3]);
    const rest0 = at.one + 1.36, reach = ramp(t, rest0 + 0.1, rest0 + 0.4), lift = ramp(t, rest0 + 0.45, rest0 + 1.05);
    const lit = during(t, at.one, at.one + 0.5, 0.15) + during(t, rest0 + 1.05, rest0 + 2, 0.25);
    if (!fall.gone) {
      const held = this.bigBall(lift, -0.14, -0.07);
      this.put(0, lift > 0 ? { ...held, y: held.y + 0.02 * lift * Math.sin(T * 3) } : { x: fall.x, y: fall.y, z: -2.66 }, { squash: fall.squash, lit: 0.7 * lit });
    }
    const boy = this.boy;
    boy.group.position.x -= 0.16 * reach;
    boy.group.rotation.y += -0.5 * Math.max(reach * (1 - 0.6 * lift), during(t, 0.6, rest0, 0.3));
    boy.head.rotation.y = -0.45 * (1 - lift) * ramp(t, 0.4, 0.8);
    gaze(boy, -1 + lift);
    this.hold(reach, lift);
    boy.body.rotation.z += 0.05 * lift;
    if (t > at.one) look(boy, lift > 0.5 ? 'happy' : 'open', 'laugh');
    this.word('one', t, at.one, rest0 + 1.05);
  },
  /** His two hands on the big ball. */
  hold(much, lift) {
    armTo(this.boy, 0, -0.38, mix(0.12, 0.2, lift), 0.2, much);
    armTo(this.boy, 1, -0.22, mix(0.3, 0.42, lift), 0.26, much);
  },

  /** 6. Many balls come bouncing in from both sides. */
  manyBalls(t, T, at) {
    this.rise(ramp(t, 0.1, at.many - 0.1));
    const down = ramp(t, 0.05, 0.6), boy = this.boy;
    this.walk(t, 6, 0.4, 0.85);
    if (t < 0.5) boy.group.position.x -= 0.16 * (1 - down);
    // The first ball is set down as one of them: it eases to the common size before the others come.
    const held = this.bigBall(1, 0, -0.07);
    this.put(0, {
      x: mix(held.x, side(FIRST, BALL_Z), down), y: mix(held.y, TOP + SMALL, down) + jump(t, 3.9, 0.14, 0.36), z: mix(held.z, BALL_Z, down),
    }, { r: mix(BIG, SMALL, down) });
    this.hold(1 - ramp(t, 0.3, 0.6), 1 - down);
    SPREAD.forEach((s, i) => {
      const to = landing(s), first = at.many + 0.12 + [0, 5, 1, 4, 7, 3, 6, 8, 2, 5.5, 3.5][i] * 0.17, from = s[0] < 0 ? -2.9 : 2.9;
      const b = bounceIn(t, first, from, to.x, to.y, [2.6, 0.7, 0.34, 0.12], [0.5, 0.5, 0.36, 0.22]);
      if (b.gone) return;
      const air = s[2] ? ramp(t, first + 1.05, first + 1.3) * Math.abs(Math.sin((t - first) * 3.3 + i)) * 0.36 : jump(t, 3.9 + i * 0.09, 0.14, 0.36) + jump(t, 5.2 - i * 0.07, 0.1, 0.32);
      this.put(i + 1, { x: b.x, y: b.y + air, z: to.z }, { squash: b.squash });
    });
    this.delight(t, T, at.many - 0.02, 99, 0.85);
    this.hop(t, at.many + 0.05, 0.12);
    this.hop(t, 3.9, 0.12);
    this.word('many', t, at.many, 3.9);
  },

  /** The flock comes in from the right, `t` seconds ago, crosses the top and stays fluttering there, clear of the one sun. */
  birds(t, T) {
    const { body, trim, near, far } = this.flock, on = t > 0;
    for (const m of [body, trim, near, far]) m.visible = on;
    if (!on) return;
    FLOCK.forEach(([dx, dy, dz], i) => {
      const k = 1 - (1 - clamp01((t - i * 0.03) / 1.9)) ** 2.2, z = -2.95 - dz;
      const x = mix(4.8, 0.82, k) + dx * 1.22 + 0.06 * Math.sin(T * 1.3 + i * 2), y = 2.6 + dy * 0.72 + 0.05 * Math.sin(T * 2.3 + i * 1.9) + 0.25 * Math.sin(k * Math.PI);
      trs(M, x, y, z, 0, Math.PI - 0.12, 0.16 * (1 - k) + 0.06 * Math.sin(T * 2 + i), 1.4);
      body.setMatrixAt(i, M); trim.setMatrixAt(i, M);
      const beat = 0.15 + 0.95 * Math.sin(T * 13 + i * 1.1);
      near.setMatrixAt(i, M3.copy(M).multiply(trs(M2, 0, 0.02, 0.045, beat + 0.45, 0, 0.35, 1)));
      far.setMatrixAt(i, M3.copy(M).multiply(trs(M2, 0, 0.02, -0.045, -beat - 0.45, 0, 0.35, 1)));
    });
    for (const m of [body, trim, near, far]) m.instanceMatrix.needsUpdate = true;
  },

  /** 7. One ball, a heap of many. He looks round him: one sun, many birds. */
  ask(t, T, at) {
    const boy = this.boy;
    this.rise(1);
    const one = during(t, at.one, at.one + 0.85, 0.18), k0 = ramp(t, 0, 0.45);
    this.put(0, { ...ALONE, x: mix(side(FIRST, BALL_Z), ALONE.x, k0), y: ALONE.y + jump(t, at.one + 0.2, 0.12) }, { lit: one, r: SMALL });
    SPREAD.forEach((s, i) => {
      const from = landing(s), to = HEAP[INTO[i]], order = INTO[i], k = ramp(t, order * 0.03, 0.55 + order * 0.035);
      const lit = during(t, at.many + order * 0.05, at.many + 0.7 + order * 0.05, 0.2), over = Math.sin(Math.PI * k);
      // The two from the front on the left go over behind the boy, not through him.
      this.put(i + 1, { x: mix(from.x, to.x, k), y: mix(from.y, to.y, k) + (i < 2 ? 0.75 : 0.35) * over, z: mix(from.z, to.z, k) - (i < 2 ? 0.75 : 0) * over }, { lit });
    });
    const going = this.walk(t, 7, 0, 0.6);
    if (going < 0.5) boy.group.rotation.y *= 0.5;
    this.one(t, 0, at.one + 0.05, at.many - 0.2);
    const wide = (a, b) => {
      const w = ramp(t, a, a + 0.22) * (1 - ramp(t, b, b + 0.25));
      throwWide(boy, w, 0.85 + 0.06 * Math.sin(T * 5));
      if (w > 0.3) look(boy, 'happy', 'laugh');
      return w;
    };
    wide(at.many - 0.05, at.look - 0.25);
    // "Look around you": a hand over the brows, slowly left and then right.
    const far = ramp(t, at.look - 0.12, at.look + 0.15) * (1 - ramp(t, at.who - 0.4, at.who - 0.18));
    shadeEyes(boy, 1, far);
    const long = at.who - 0.3 - at.look, turn = -far * Math.sin(clamp01((t - at.look) / long) * TAU);
    boy.group.rotation.y += 0.75 * turn;
    boy.head.rotation.y = 0.14 * turn;
    gaze(boy, turn * 1.4);
    // "What is one?" One sun.
    const up = this.one(t, 0, at.who, at.all - 0.15);
    boy.head.rotation.x = -0.1 * up;
    const s = pop(t, at.who, 0.5);
    if (s > 0.01) {
      this.sun.group.visible = true;
      this.sun.group.position.set(side(-290, -2.95), 2.68 + 0.02 * Math.sin(T * 1.5), -2.95);
      this.sun.group.scale.setScalar(s * (1 + 0.08 * during(t, at.who, at.who + 0.9)));
      this.sun.rays.rotation.z = T * 0.25;
    }
    // "What are many?" Many birds.
    const w = wide(at.all - 0.05, 99);
    boy.head.rotation.y += 0.35 * w;
    this.hop(t, at.all, 0.1);
    this.hop(t, at.all + 1.9, 0.1);
    this.birds(t - at.all + 0.35, T);
    this.word('one', t, at.one, at.who);
    this.word('many', t, at.many, at.all);
  },

  remove() {
    unmakeBoy(this.boy);
    this.root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
    this.el.removeObject3D('mesh');
  },
});
