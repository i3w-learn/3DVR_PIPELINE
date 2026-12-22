/**
 * `classthings`: the school room of "Things in my classroom", and everything
 * in it that moves.
 *
 *   hello       the class waves; the teacher folds her hands
 *   blackboard  the teacher runs her hand along the board
 *   chalk       she writes A, B, C on it in chalk, a line at a time
 *   duster      she wipes it all off with the duster, row by row
 *   desk        the boy pats his desk with both hands
 *   bench       he sits down on his bench
 *   bag         the flap of his bag opens; he takes his book out and lays it on the desk
 *   book        the girl's book opens, and she turns a page
 *   pencil      she writes a b c in it with her pencil
 *   eraser      she rubs it out with her eraser
 *   clock       the teacher points at the clock; its hands go round, a tick a second
 *   dustbin     the girl screws up a paper and throws it in the dustbin
 *   fan         the two ceiling fans start and spin round
 *   bye         everybody waves
 *
 * The room itself is a model of a real school room (`realplayroom`, placed
 * by tools/build/classthings.js), and so are the wooden desks and benches,
 * the teacher's table and the toy shelves. What is drawn here is what the
 * lesson works with: our slate in its wooden frame over the room's
 * blackboard, the alphabet and number charts, the children's paintings, the
 * clock, the fans, the dustbin, the bags and books, and a big chalk, duster,
 * pencil and eraser shown in the air by the name on their steps, since the
 * real ones in a hand are too small to see.
 *
 * Each desk, its bench, its child and their things stand together in a "pod":
 * a group that keeps the plan's own places (desk facing the board) and is
 * turned as a whole, so the four desks make a horseshoe and the child sees
 * the faces and the desk tops. The child is walked to each thing (`stand` in
 * the lesson); what happens on a step waits for the walk, as the voice does.
 *
 * Everything is worked out from the lesson's own clock (`stepNumber`,
 * `stepSeconds`, `lessonSeconds`): nothing is remembered from one frame to
 * the next, so a step sent back to starts again, and thirty headsets agree.
 * Between two steps the view blinks (`turned`), so anyone who moves between
 * two steps does so unseen. Where everything stands is `classPlanOf` in
 * classthings-plan.js.
 */

import { ACTS, classPlanOf } from './classthings-plan.js';
import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { gaitOf, namaste, ride, stand, walk, wave } from './people-moves.js';
import { between, strike } from './people-rig.js';
import { gazeAt, handOf, reachTo } from './roomfolk.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.35) => smooth(Math.min((t - from) / soft, (to - t) / soft));
const lerp = (a, b, k) => a + (b - a) * k;
/** How long the dark of a turned page lasts, in milliseconds. */
const PAGE = 230;
/** Dots of canvas to a metre of the board. */
const DOTS = 300;

const UP = new THREE.Vector3(0, 1, 0);
const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), e = new THREE.Vector3(), f = new THREE.Vector3();

const box = (w, h, dd, x, y, z, color, more = {}) => ({ geometry: new THREE.BoxGeometry(w, h, dd), matrix: place(x, y, z, more), color });
const cyl = (r1, r2, h, x, y, z, color, seg = 16, more = {}) => ({ geometry: new THREE.CylinderGeometry(r1, r2, h, seg), matrix: place(x, y, z, more), color });

/** One mesh of merged parts, in the shared flat material. */
function thing(parts, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = !shadow;
  return mesh;
}

/** A canvas, and a texture that shows it. */
function canvasOf(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { canvas, texture, c: canvas.getContext('2d') };
}

/** A flat picture, drawn once. */
function picture(w, h, wide, high, draw) {
  const { c, texture } = canvasOf(w, h);
  draw(c, w, h);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9 }));
  mesh.userData.castShadow = false;
  return mesh;
}

/* ----------------------------------------------------------- the writing -- */

/** The letters as a hand writes them: each a list of strokes, each stroke points across and up from 0 to 1. A B C. */
const bow = (x, y, rx, ry, from, to, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const q = from + ((to - from) * i) / n; return [x + Math.cos(q) * rx, y + Math.sin(q) * ry]; });
const LETTERS = [
  [[[0.5, 1], [0, 0]], [[0.5, 1], [1, 0]], [[0.2, 0.36], [0.8, 0.36]]],
  [[[0.08, 1], [0.08, 0]], [[0.08, 1], [0.4, 1], ...bow(0.42, 0.76, 0.4, 0.24, Math.PI / 2, -Math.PI / 2), [0.08, 0.52]], [[0.08, 0.52], [0.45, 0.52], ...bow(0.47, 0.26, 0.47, 0.26, Math.PI / 2, -Math.PI / 2), [0.08, 0]]],
  [bow(0.56, 0.5, 0.52, 0.5, 0.85, Math.PI * 2 - 0.85, 22)],
];
/** The small letters a b c, as the girl writes them in her book. */
const SMALL = [
  [bow(0.42, 0.32, 0.36, 0.32, 0.4, TAU - 0.4, 16), [[0.8, 0.66], [0.8, 0]]],
  [[[0.12, 1], [0.12, 0]], bow(0.44, 0.32, 0.34, 0.32, Math.PI, -Math.PI, 18)],
  [bow(0.5, 0.32, 0.38, 0.32, 0.7, TAU - 0.7, 16)],
];

/** Every stroke of some letters, placed by `where` (u, v from 0 to 1 within letter n → x, y), with when it is drawn. */
function strokesOf(shapes, where, from, to) {
  const strokes = [];
  shapes.forEach((shape, n) => shape.forEach((points) => {
    const line = points.map(([u, v]) => where(n, u, v));
    let long = 0;
    const far = line.map((p, i) => (i ? (long += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1])) : 0));
    strokes.push({ letter: n, line, far, long });
  }));
  // One pace, and a moment to lift the hand from the end of a stroke to the start of the next.
  const all = strokes.reduce((sum, one) => sum + one.long, 0);
  const LIFT = 0.15, moving = to - from - LIFT * (strokes.length - 1);
  let at = from;
  for (const one of strokes) { one.from = at; one.to = at + (moving * one.long) / all; at = one.to + LIFT; }
  return strokes;
}

/** The place `metres` along a stroke. */
function onStroke({ line, far, long }, metres, out) {
  const s = Math.max(0, Math.min(long, metres));
  let i = 1;
  while (i < far.length - 1 && far[i] < s) i += 1;
  const k = (s - far[i - 1]) / Math.max(1e-6, far[i] - far[i - 1]);
  out[0] = line[i - 1][0] + (line[i][0] - line[i - 1][0]) * k;
  out[1] = line[i - 1][1] + (line[i][1] - line[i - 1][1]) * k;
  return out;
}

/** Where the hand is at second `t` of some writing: on a stroke, or lifted between two. `lift` is how far it is off the paper, 0 to 1. */
function penAt(strokes, t, out) {
  let n = 0;
  while (n < strokes.length - 1 && t >= strokes[n + 1].from) n += 1;
  const now = strokes[n], next = strokes[n + 1];
  onStroke(now, (now.long * (t - now.from)) / (now.to - now.from), out);
  out[2] = 0;
  if (t > now.to && next) {
    const k = smooth((t - now.to) / (next.from - now.to)), to = onStroke(next, 0, [0, 0]);
    out[0] += (to[0] - out[0]) * k; out[1] += (to[1] - out[1]) * k; out[2] = Math.sin(k * Math.PI);
  }
  return out;
}

/** Draw the strokes as far as second `t`, through `map` (x, y → canvas dots). */
function drawStrokes(c, strokes, t, map, colours, widths) {
  c.lineCap = c.lineJoin = 'round';
  for (const one of strokes) {
    if (t <= one.from) break;
    const gone = one.long * Math.min(1, (t - one.from) / (one.to - one.from)), tip = onStroke(one, gone, [0, 0]);
    const path = [...one.line.filter((_, i) => one.far[i] < gone), tip];
    for (const [width, alpha] of widths) {
      c.globalAlpha = alpha; c.strokeStyle = colours[one.letter % colours.length]; c.lineWidth = width;
      c.beginPath();
      path.forEach(([x, y], i) => { const [px, py] = map(x, y); c[i ? 'lineTo' : 'moveTo'](px, py); });
      c.stroke();
    }
  }
  c.globalAlpha = 1;
}

/** A zigzag path, row by row, and the place `k` of the way along it. */
function zigzag(rows, from, to) {
  const line = [];
  rows.forEach((y, i) => { const [x0, x1] = i % 2 ? [to, from] : [from, to]; line.push([x0, y], [x1, y]); });
  let long = 0;
  const far = line.map((p, i) => (i ? (long += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1])) : 0));
  return { line, far, long };
}

/* -------------------------------------------------------------- the room -- */

/** Wood: a brown with the grain of a plank drawn along it. One texture, tinted by each material that uses it. */
let grain = null;
function woodMaterial(tint = '#ffffff', rough = 0.7) {
  if (!grain) {
    const { c, texture } = canvasOf(256, 256);
    c.fillStyle = '#9a6a3c'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i += 1) {
      const y = (i * 97) % 256, dark = i % 3 === 0;
      c.strokeStyle = dark ? 'rgba(70,40,15,0.35)' : 'rgba(225,180,125,0.22)';
      c.lineWidth = 1 + (i % 4);
      c.beginPath(); c.moveTo(0, y);
      for (let x = 0; x <= 256; x += 32) c.lineTo(x, y + 5 * Math.sin((x + i * 31) / 41));
      c.stroke();
    }
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    grain = texture;
  }
  return new THREE.MeshStandardMaterial({ map: grain, color: tint, roughness: rough });
}

/** A box of wood. */
function plank(w, h, dd, x, y, z, tint, shadow = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), woodMaterial(tint));
  mesh.position.set(x, y, z);
  mesh.userData.castShadow = shadow;
  return mesh;
}

/**
 * What the room's model does not have: the wooden frame of our slate and the
 * ledge along its foot, a register and a box of chalk on the teacher's table,
 * and the frames of the charts.
 */
function fittings(plan) {
  const { table, board, ledge, numbers, alphabet } = plan;
  const group = new THREE.Group();
  // The board's wooden frame (it hides the model's own board behind it), and the ledge along its foot.
  const bw = board.right - board.left, bh = board.high - board.low, bx = (board.left + board.right) / 2, by = (board.low + board.high) / 2;
  const frame = '#b98a5a';
  for (const [w, h, x, y] of [[bw + 0.24, 0.12, bx, board.high + 0.06], [bw + 0.24, 0.12, bx, board.low - 0.06], [0.12, bh, board.left - 0.06, by], [0.12, bh, board.right + 0.06, by]]) group.add(plank(w, h, 0.07, x, y, board.z - 0.012, frame, false));
  group.add(plank(bw + 0.2, 0.035, 0.13, bx, ledge.y - 0.02, board.z + 0.06, frame, false));
  // Frames round the two charts.
  group.add(plank(alphabet.wide + 0.09, alphabet.high + 0.09, 0.03, alphabet.x, alphabet.y, alphabet.z - 0.018, '#c79a68', false));
  group.add(plank(numbers.wide + 0.09, numbers.high + 0.09, 0.03, numbers.x, numbers.y, numbers.z - 0.018, '#c79a68', false));
  // On the teacher's table: a register, a box of coloured chalk, and a little brass bell.
  const on = new THREE.Group();
  on.position.set(table.x, table.high, table.z);
  on.rotation.y = (table.yaw * Math.PI) / 180;
  const parts = [
    box(0.24, 0.035, 0.32, -0.28, 0.018, 0.02, '#7b1f2b', { ry: 0.2 }),
    box(0.22, 0.012, 0.3, -0.28, 0.04, 0.02, '#f6f1e2', { ry: 0.2 }),
    box(0.16, 0.07, 0.1, 0.22, 0.035, -0.1, '#f7f4ea'),
    cyl(0.05, 0.065, 0.06, 0.02, 0.03, 0.14, '#d9a520', 16),
    cyl(0.012, 0.012, 0.05, 0.02, 0.08, 0.14, '#5a3a1c', 8),
  ];
  for (let i = 0; i < 5; i += 1) parts.push(cyl(0.011, 0.011, 0.09, 0.165 + i * 0.027, 0.075, -0.1, ['#ffffff', '#ffd8e8', '#fff3a8', '#cfe9ff', '#d3f9d8'][i], 8));
  on.add(thing(parts));
  group.add(on);
  return group;
}

/**
 * What the class has painted, pinned in a row along the right wall: a sun, a
 * flower, a house, a fish, a tree. Each a sheet of paper on a coloured mount.
 */
function paintings(plan) {
  const { room } = plan;
  const group = new THREE.Group();
  const draw = [
    (c) => { c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(128, 128, 54, 0, TAU); c.fill(); c.strokeStyle = '#ff922b'; c.lineWidth = 12; c.lineCap = 'round'; for (let i = 0; i < 10; i += 1) { const q = (i * TAU) / 10; c.beginPath(); c.moveTo(128 + Math.cos(q) * 72, 128 + Math.sin(q) * 72); c.lineTo(128 + Math.cos(q) * 104, 128 + Math.sin(q) * 104); c.stroke(); } },
    (c) => { c.strokeStyle = '#2f9e44'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(128, 232); c.lineTo(128, 130); c.stroke(); c.fillStyle = '#2f9e44'; c.beginPath(); c.ellipse(162, 190, 34, 14, -0.5, 0, TAU); c.fill(); c.fillStyle = '#f06595'; for (let i = 0; i < 6; i += 1) { const q = (i * TAU) / 6; c.beginPath(); c.arc(128 + Math.cos(q) * 40, 100 + Math.sin(q) * 40, 27, 0, TAU); c.fill(); } c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(128, 100, 24, 0, TAU); c.fill(); },
    (c) => { c.fillStyle = '#74c0fc'; c.fillRect(58, 120, 140, 104); c.fillStyle = '#e03131'; c.beginPath(); c.moveTo(40, 124); c.lineTo(128, 44); c.lineTo(216, 124); c.fill(); c.fillStyle = '#8d5a34'; c.fillRect(108, 160, 40, 64); c.fillStyle = '#fff3bf'; c.fillRect(160, 140, 28, 28); c.fillStyle = '#40c057'; c.fillRect(20, 224, 216, 14); },
    (c) => { c.fillStyle = '#ff922b'; c.beginPath(); c.ellipse(118, 128, 70, 44, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(178, 128); c.lineTo(232, 84); c.lineTo(232, 172); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(82, 116, 13, 0, TAU); c.fill(); c.fillStyle = '#22303c'; c.beginPath(); c.arc(80, 116, 6, 0, TAU); c.fill(); c.fillStyle = '#4dabf7'; for (const [x, y, r] of [[40, 60, 9], [58, 34, 6], [204, 46, 7]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } },
    (c) => { c.fillStyle = '#8d5a34'; c.fillRect(112, 140, 32, 92); c.fillStyle = '#37b24d'; for (const [x, y, r] of [[128, 96, 56], [84, 124, 38], [172, 124, 38]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } c.fillStyle = '#e03131'; for (const [x, y] of [[104, 84], [150, 70], [160, 118], [96, 126]]) { c.beginPath(); c.arc(x, y, 8, 0, TAU); c.fill(); } },
  ];
  const mounts = ['#4dabf7', '#ffd43b', '#f783ac', '#69db7c', '#b197fc'];
  draw.forEach((paint, i) => {
    const z = 0.55 + i * 0.78, tilt = [0.04, -0.05, 0.03, -0.03, 0.05][i];
    const mount = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), tinted(mounts[i], 0.9));
    const sheet = picture(256, 256, 0.5, 0.5, (c, w, h) => { c.fillStyle = '#fffdf5'; c.fillRect(0, 0, w, h); paint(c); });
    for (const [mesh, off] of [[mount, 0.012], [sheet, 0.02]]) {
      mesh.position.set(room.right - 0.06 - off, 1.78, z);
      mesh.rotation.set(0, -Math.PI / 2, tilt);
      mesh.userData.castShadow = false;
      group.add(mesh);
    }
  });
  return group;
}

/** The alphabet chart, left of the board. */
function alphabetChart(plan) {
  const { alphabet } = plan;
  const mesh = picture(420, 510, alphabet.wide, alphabet.high, (c, w, h) => {
    c.fillStyle = '#fff8e1'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#1c7ed6'; c.fillRect(0, 0, w, 54);
    c.fillStyle = '#ffffff'; c.font = 'bold 34px "Comic Sans MS", "Chalkboard SE", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('A B C', w / 2, 29);
    const colours = ['#d6336c', '#1c7ed6', '#2b8a3e', '#e8590c', '#7048e8', '#0c8599'];
    c.font = 'bold 52px "Comic Sans MS", "Chalkboard SE", sans-serif';
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach((letter, i) => {
      c.fillStyle = colours[i % colours.length];
      c.fillText(letter, 52 + (i % 5) * 79, 100 + Math.floor(i / 5) * 74);
    });
  });
  mesh.position.set(alphabet.x, alphabet.y, alphabet.z);
  return mesh;
}

/** The number chart, over the clock. */
function numberChart(plan) {
  const { numbers } = plan;
  const mesh = picture(450, 300, numbers.wide, numbers.high, (c, w, h) => {
    c.fillStyle = '#e7f5ff'; c.fillRect(0, 0, w, h);
    c.font = 'bold 78px "Comic Sans MS", "Chalkboard SE", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const colours = ['#d6336c', '#1c7ed6', '#2b8a3e', '#e8590c', '#7048e8'];
    for (let i = 0; i < 10; i += 1) { c.fillStyle = colours[i % 5]; c.fillText(String(i + 1), 50 + (i % 5) * 88, 84 + Math.floor(i / 5) * 134); }
  });
  mesh.position.set(numbers.x, numbers.y, numbers.z);
  return mesh;
}

/* -------------------------------------------------- the small things, big -- */

const tinted = (color, rough = 0.6, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
/** A round rod along x, from `from` to `to`. */
function along(r1, r2, from, to, material, seg = 20) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, to - from, seg).rotateZ(-Math.PI / 2), material);
  mesh.position.x = (from + to) / 2;
  return mesh;
}
/** A box with its edges rounded off, `w` along x. */
function soft(w, h, dd, r, material) {
  const shape = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
  shape.absarc(x, y, r, 0, Math.PI / 2); shape.absarc(-x, y, r, Math.PI / 2, Math.PI);
  shape.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); shape.absarc(x, -y, r, Math.PI * 1.5, TAU);
  const bevel = Math.min(r, dd / 4);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: dd - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 5 });
  geometry.translate(0, 0, -(dd - 2 * bevel) / 2);
  return new THREE.Mesh(geometry, material);
}

/**
 * The four things too small to see across a room, each made big, `long`
 * metres from end to end and lying along x: a group that the builder shows
 * on its own step, beside its name.
 */
function heroOf(kind, L) {
  const inner = new THREE.Group();
  if (kind === 'chalk') {
    // Three sticks of chalk, white, yellow and pink, lying across one another.
    [['#ffffff', 0, 0.12, 0.42], ['#ffd43b', 0.2 * L, -0.02, -0.32], ['#ff8fb5', -0.2 * L, -0.12, -0.05]].forEach(([colour, y, zed, tilt]) => {
      const stick = along(0.075 * L, 0.085 * L, -L * 0.45, L * 0.45, tinted(colour, 1));
      stick.rotation.z = tilt;
      stick.position.set(0, y, zed * L);
      inner.add(stick);
    });
  } else if (kind === 'duster') {
    // A board duster: a wooden back you hold, and thick grey felt under it.
    const back = soft(L, 0.2 * L, 0.34 * L, 0.06 * L, woodMaterial('#ffd9a8', 0.6));
    back.position.y = 0.12 * L;
    const felt = soft(L * 0.97, 0.2 * L, 0.38 * L, 0.03 * L, tinted('#4a5560', 1));
    felt.position.y = -0.08 * L;
    const dust = soft(L * 0.9, 0.025 * L, 0.34 * L, 0.01 * L, tinted('#f1f3f5', 1));
    dust.position.y = -0.185 * L;
    inner.add(back, felt, dust);
    inner.rotation.set(0.3, 0, 0.22);
  } else if (kind === 'pencil') {
    // A pencil: six-sided and yellow, a sharpened wooden end with a black point, a brass band and a pink rubber.
    const r = 0.05 * L;
    inner.add(along(r, r, -0.3 * L, 0.34 * L, tinted('#ffc233', 0.45), 6));
    inner.add(along(r * 0.2, r * 0.98, -0.445 * L, -0.3 * L, tinted('#e8c39e', 0.8), 6));
    inner.add(along(0.001, r * 0.3, -0.5 * L, -0.43 * L, tinted('#2b2b33', 0.5), 10));
    inner.add(along(r * 1.06, r * 1.06, 0.34 * L, 0.41 * L, tinted('#c9a227', 0.3, 0.7), 16));
    inner.add(along(r, r * 0.96, 0.41 * L, 0.5 * L, tinted('#f783ac', 0.9), 16));
    inner.rotation.z = 0.5;
  } else {
    // An eraser: pink at one end, blue at the other, in a white paper band.
    const pink = soft(0.5 * L, 0.3 * L, 0.5 * L, 0.05 * L, tinted('#f783ac', 0.9));
    pink.position.x = -0.25 * L;
    const blue = soft(0.5 * L, 0.3 * L, 0.5 * L, 0.05 * L, tinted('#4dabf7', 0.9));
    blue.position.x = 0.25 * L;
    const band = soft(0.42 * L, 0.315 * L, 0.52 * L, 0.03 * L, tinted('#fbfaf5', 0.8));
    inner.add(pink, blue, band);
    inner.rotation.set(0.45, 0, 0.18);
  }
  const group = new THREE.Group();
  group.add(inner);
  return group;
}

/* ------------------------------------------------------------ the things -- */

/** A ceiling fan: a rod down from the ceiling, the motor, and three blades that turn. */
function fanOf(plan, x, z) {
  const { fans, room } = plan;
  const stays = thing([
    cyl(0.07, 0.05, 0.06, x, room.ceiling - 0.03, z, '#6b4a2e', 14),
    rod([x, room.ceiling - 0.03, z], [x, fans.y + 0.13, z], 0.016, '#8a8f96', 8),
    cyl(0.1, 0.13, 0.1, x, fans.y + 0.08, z, '#f3efe4', 24),
    cyl(0.135, 0.135, 0.02, x, fans.y + 0.02, z, '#c9a227', 24),
  ], false);
  const spins = new THREE.Group();
  spins.position.set(x, fans.y, z);
  const blades = [cyl(0.08, 0.06, 0.05, 0, -0.015, 0, '#e9e4d6', 18)];
  for (let i = 0; i < 3; i += 1) {
    const q = (i * TAU) / 3, mid = fans.blade / 2 + 0.07;
    blades.push(box(0.16, 0.014, 0.05, Math.cos(q) * 0.13, -0.012, -Math.sin(q) * 0.13, '#c9a227', { ry: q }));
    blades.push(box(fans.blade, 0.012, 0.15, Math.cos(q) * mid, -0.012, -Math.sin(q) * mid, '#f6f2e6', { ry: q, rx: 0.1 }));
  }
  spins.add(thing(blades));
  return { stays, spins };
}

/** The clock: a white face with its twelve numbers in a red rim, and three hands. */
function clockOf(plan) {
  const { clock } = plan;
  const group = new THREE.Group();
  group.position.set(clock.x, clock.y, clock.z);
  const r = clock.r;
  group.add(thing([
    { geometry: new THREE.CylinderGeometry(r * 1.08, r * 1.08, 0.05, 48), matrix: place(0, 0, 0.025, { rx: Math.PI / 2 }), color: '#d6332b' },
    { geometry: new THREE.TorusGeometry(r * 1.04, 0.022, 10, 48), matrix: place(0, 0, 0.05), color: '#b02a22' },
    cyl(0.022, 0.022, 0.03, 0, 0, 0.075, '#2b2b33', 14, { rx: Math.PI / 2 }),
  ], false));
  const face = picture(512, 512, r * 2, r * 2, (c, w) => {
    const m = w / 2;
    c.fillStyle = '#d6332b'; c.fillRect(0, 0, w, w);
    c.fillStyle = '#fffdf6'; c.beginPath(); c.arc(m, m, m - 4, 0, TAU); c.fill();
    c.fillStyle = '#22303c'; c.font = 'bold 62px "Comic Sans MS", "Chalkboard SE", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 1; i <= 12; i += 1) { const q = (i * TAU) / 12; c.fillText(String(i), m + Math.sin(q) * m * 0.77, m - Math.cos(q) * m * 0.77 + 4); }
    c.strokeStyle = '#22303c'; c.lineCap = 'round';
    for (let i = 0; i < 60; i += 1) {
      const q = (i * TAU) / 60, from = m * (i % 5 ? 0.95 : 0.92);
      c.lineWidth = i % 5 ? 2 : 5;
      c.beginPath(); c.moveTo(m + Math.sin(q) * from, m - Math.cos(q) * from); c.lineTo(m + Math.sin(q) * m * 0.975, m - Math.cos(q) * m * 0.975); c.stroke();
    }
  });
  face.geometry.dispose();
  face.geometry = new THREE.CircleGeometry(r, 48);
  face.position.z = 0.052;
  group.add(face);
  const hand = (long, wide, color, z) => {
    const pivot = new THREE.Group();
    pivot.position.z = z;
    pivot.add(thing([box(wide, long, 0.008, 0, long / 2 - 0.03, 0, color)], false));
    group.add(pivot);
    return pivot;
  };
  return { group, hours: hand(r * 0.5, 0.034, '#22303c', 0.06), minutes: hand(r * 0.74, 0.024, '#22303c', 0.066), seconds: hand(r * 0.8, 0.009, '#d9362b', 0.072) };
}

/** The dustbin: a green bin, open at the top, with a rim and two bands, and paper in it. */
function dustbinOf(plan) {
  const { dustbin } = plan;
  const { x, z, r, high } = dustbin;
  return thing([
    { geometry: new THREE.CylinderGeometry(r, r * 0.8, high, 28, 1, true), matrix: place(x, high / 2, z), color: '#2f9e44' },
    { geometry: new THREE.CylinderGeometry(r * 0.97, r * 0.78, high - 0.02, 28, 1, true), matrix: place(x, high / 2, z), color: '#1b5e2a' },
    cyl(r * 0.8, r * 0.8, 0.02, x, 0.012, z, '#1b5e2a', 28),
    { geometry: new THREE.TorusGeometry(r, 0.018, 8, 28), matrix: place(x, high, z, { rx: Math.PI / 2 }), color: '#237a35' },
    { geometry: new THREE.TorusGeometry(r * 0.935, 0.009, 6, 28), matrix: place(x, high * 0.66, z, { rx: Math.PI / 2 }), color: '#237a35' },
    { geometry: new THREE.TorusGeometry(r * 0.87, 0.009, 6, 28), matrix: place(x, high * 0.33, z, { rx: Math.PI / 2 }), color: '#237a35' },
    // Paper already in it.
    { geometry: new THREE.IcosahedronGeometry(0.06, 0), matrix: place(x + 0.05, high - 0.12, z - 0.03), color: '#f4f1e8' },
    { geometry: new THREE.IcosahedronGeometry(0.05, 0), matrix: place(x - 0.06, high - 0.15, z + 0.04), color: '#e9e4d2' },
  ]);
}

/** A school bag standing on the desk, its front to the boy (+z): the body with a pocket and straps, and a flap on a hinge at the top of the front. */
function bagOf(plan) {
  const { bag, desk } = plan;
  const group = new THREE.Group();
  group.position.set(bag.x, desk.high, bag.z);
  const W = 0.36, H = 0.4, D = 0.17;
  const body = soft(W, H, D, 0.05, tinted('#d6336c', 0.85));
  body.position.y = H / 2;
  const pocket = soft(W - 0.1, 0.17, 0.05, 0.03, tinted('#f06595', 0.85));
  pocket.position.set(0, 0.12, D / 2 + 0.01);
  group.add(body, pocket);
  group.add(thing([
    box(W - 0.14, 0.012, 0.012, 0, 0.19, D / 2 + 0.036, '#ffd43b'),
    // The handle to carry it by, over the top, and two straps down its back.
    rod([-0.07, H - 0.01, -0.02], [0, H + 0.06, -0.02], 0.013, '#3b3b48', 6),
    rod([0, H + 0.06, -0.02], [0.07, H - 0.01, -0.02], 0.013, '#3b3b48', 6),
    box(0.05, H - 0.08, 0.02, -0.1, H / 2, -D / 2 - 0.01, '#3b3b48'),
    box(0.05, H - 0.08, 0.02, 0.1, H / 2, -D / 2 - 0.01, '#3b3b48'),
  ]));
  // The flap, over the top and a little way down the front, with a yellow buckle.
  const hinge = new THREE.Group();
  hinge.position.set(0, H, D / 2);
  hinge.add(thing([box(W + 0.012, 0.022, D + 0.012, 0, 0.012, -D / 2, '#1c5fb8'), box(W + 0.012, 0.2, 0.022, 0, -0.09, 0.008, '#1c5fb8'), box(0.07, 0.045, 0.03, 0, -0.165, 0.02, '#ffd43b')]));
  group.add(hinge);
  return { group, hinge };
}

/** A book that opens: a cover that stays, a cover that turns on the spine, and pages. Lying with its spine along z. */
function bookOf(W, L, cover, pages = '#fbf8ef') {
  const group = new THREE.Group();
  const T = 0.008, P = 0.02;
  group.add(thing([box(W, T, L, -W / 2, T / 2, 0, cover), box(W - 0.01, P, L - 0.012, -W / 2 + 0.003, T + P / 2, 0, pages)]));
  const hinge = new THREE.Group();
  hinge.position.y = T + P;
  hinge.add(thing([box(W - 0.01, P, L - 0.012, W / 2 - 0.003, -P / 2, 0, pages), box(W, T, L, W / 2, -P - T / 2, 0, cover)]));
  group.add(hinge);
  return { group, hinge, W, L, top: T + P };
}

/* ---------------------------------------------------------- the builder -- */

AFRAME.registerComponent('classthings', {
  schema: {
    /** What happens on each step, in step order. */
    acts: { type: 'string', default: ACTS.join(' ') },
  },

  init() {
    this.plan = classPlanOf();
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    this.shown = null;
    this.turning = null;
    this.reached = 0;
    this.since = 0;
    this.undo = new THREE.Matrix4();
    const plan = this.plan;
    const { board, letters, writing, wiping, desk } = plan;
    const root = new THREE.Group();
    this.root = root;

    root.add(fittings(plan), alphabetChart(plan), numberChart(plan), paintings(plan));

    // The pods: each a desk's own space, turned and put in its place in the room (see classthings-plan.js).
    this.pods = {};
    for (const [name, pod] of Object.entries(plan.pods)) {
      const outer = new THREE.Group(), inner = new THREE.Group();
      outer.position.set(pod.at[0], 0, pod.at[1]);
      outer.rotation.y = (pod.yaw * Math.PI) / 180;
      inner.position.set(-pod.pivot[0], 0, -pod.pivot[1]);
      outer.add(inner);
      root.add(outer);
      outer.updateMatrix(); inner.updateMatrix();
      inner.userData.toRoom = new THREE.Matrix4().multiplyMatrices(outer.matrix, inner.matrix);
      inner.userData.fromRoom = inner.userData.toRoom.clone().invert();
      this.pods[name] = inner;
    }
    this.pods.girl.add(dustbinOf(plan));

    // The board's face, which is written on and wiped.
    const bw = board.right - board.left, bh = board.high - board.low;
    this.slate = canvasOf(Math.round(bw * DOTS), Math.round(bh * DOTS));
    this.clean = document.createElement('canvas');
    this.clean.width = this.slate.canvas.width; this.clean.height = this.slate.canvas.height;
    this.paintSlate();
    this.chalked = null;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshStandardMaterial({ map: this.slate.texture, roughness: 0.9 }));
    face.position.set((board.left + board.right) / 2, (board.low + board.high) / 2, board.z);
    face.userData.castShadow = false;
    root.add(face);
    this.big = strokesOf(LETTERS, (n, u, v) => [letters.at[n] + (u - 0.5) * letters.wide, letters.y + v * letters.tall], writing.from, writing.to);
    this.wipe = zigzag(wiping.rows, wiping.from_x, wiping.to_x);
    this.toBoard = (x, y) => [(x - board.left) * DOTS, (board.high - y) * DOTS];

    // The chalk in her hand, and the stick that lies on the ledge.
    this.chalk = thing([{ geometry: new THREE.CylinderGeometry(0.012, 0.012, 0.09, 8).translate(0, 0.045, 0), matrix: place(0, 0, 0), color: '#ffffff' }], false);
    root.add(this.chalk);
    // The duster: a wooden back and a grey felt face.
    this.duster = thing([box(0.2, 0.05, 0.08, 0, 0.038, 0, '#c08a52'), box(0.2, 0.03, 0.085, 0, 0, 0, '#6f7378')]);
    root.add(this.duster);

    // The clock and the fans.
    this.clock = clockOf(plan);
    root.add(this.clock.group);
    this.fans = plan.fans.at.map(([x, z]) => { const fan = fanOf(plan, x, z); root.add(fan.stays, fan.spins); return fan; });

    // The bag, and the book he takes out of it.
    this.bag = bagOf(plan);
    this.pods.boy.add(this.bag.group);
    this.boyBook = thing([box(0.2, 0.03, 0.27, 0, 0.015, 0, '#1c5fb8'), box(0.19, 0.031, 0.26, 0.004, 0.015, 0, '#f6f2e6'), box(0.014, 0.029, 0.24, -0.098, 0.0155, 0, '#f2c230')]);
    this.pods.boy.add(this.boyBook);

    // The girl's book, and the page she writes on.
    const { book } = plan;
    this.book = bookOf(book.wide, book.long, '#e8590c');
    this.book.group.position.set(book.x, desk.high, book.z);
    this.pods.girl.add(this.book.group);
    this.page = canvasOf(256, 340);
    this.paper = new THREE.Mesh(new THREE.PlaneGeometry(book.wide - 0.016, book.long - 0.02), new THREE.MeshStandardMaterial({ map: this.page.texture, roughness: 0.95 }));
    this.paper.rotation.x = -Math.PI / 2;
    this.paper.position.set(book.wide / 2, 0.0008, 0);
    this.paper.userData.castShadow = false;
    this.book.hinge.add(this.paper);
    this.leaf = new THREE.Group();
    this.leaf.position.y = this.book.top + 0.001;
    const leaf = new THREE.Mesh(new THREE.PlaneGeometry(book.wide - 0.014, book.long - 0.016).rotateX(-Math.PI / 2).translate(book.wide / 2 - 0.007, 0, 0), new THREE.MeshStandardMaterial({ color: '#f7f3e6', side: THREE.DoubleSide, roughness: 0.95 }));
    leaf.userData.castShadow = false;
    this.leaf.add(leaf);
    this.book.group.add(this.leaf);
    this.written = null;
    // On the page, in page metres from its middle: three small letters along the top line.
    const PW = book.wide - 0.016, PL = book.long - 0.02;
    this.small = strokesOf(SMALL, (n, u, v) => [-0.068 + n * 0.068 + (u - 0.5) * 0.052, 0.05 + v * 0.065], 1.5, 6.4);
    this.toPage = (x, y) => [(x / PW + 0.5) * 256, (0.5 - y / PL) * 340];
    this.rub = zigzag([0.108, 0.082, 0.058], -0.1, 0.085);

    // The pencil, its point at its own 0 0 0 and its end up +y; the eraser.
    this.pencil = thing([
      { geometry: new THREE.ConeGeometry(0.006, 0.024, 6).rotateX(Math.PI).translate(0, 0.012, 0), matrix: place(0, 0, 0), color: '#e8c39e' },
      { geometry: new THREE.CylinderGeometry(0.006, 0.006, 0.15, 6).translate(0, 0.099, 0), matrix: place(0, 0, 0), color: '#f2c230' },
      { geometry: new THREE.CylinderGeometry(0.0063, 0.0063, 0.016, 6).translate(0, 0.182, 0), matrix: place(0, 0, 0), color: '#f06595' },
    ]);
    this.pods.girl.add(this.pencil);
    this.eraser = thing([box(0.06, 0.018, 0.034, 0, 0.009, 0, '#f783ac'), box(0.061, 0.0185, 0.013, 0, 0.009, -0.0105, '#4dabf7')]);
    this.pods.girl.add(this.eraser);
    // The paper she throws away.
    this.ball = thing([{ geometry: new THREE.IcosahedronGeometry(0.045, 0), matrix: place(0, 0, 0), color: '#f4f1e8' }]);
    this.pods.girl.add(this.ball);

    // The chalk, the duster, the pencil and the eraser again, big, each for its own step.
    this.heroes = Object.fromEntries(Object.entries(plan.heroes).map(([act, at]) => {
      const hero = heroOf(act, at.long);
      hero.position.set(at.x, at.y, at.z);
      hero.visible = false;
      root.add(hero);
      return [act, hero];
    }));

    this.el.setObject3D('life', root);

    fetchModels(this.el.sceneEl, ['boy', 'girl', 'woman']).then((models) => {
      if (this.left) return;
      const kid = (kind, height, tone) => person(models, { kind, height, tone, own: { top: '#a5d0f5', bottom: '#2c3e70' }, wear: { top: '#a5d0f5', bottom: '#2c3e70', hair: 'plaits', ribbon: '#ffffff' } }, true);
      this.people = {
        teacher: person(models, { kind: 'woman', height: plan.teacher.height, tone: 2, own: { top: '#f3e3a2', bottom: '#2b8a3e' }, wear: { blouse: '#f3e3a2', saree: '#2b8a3e', border: '#e8b830' } }, true),
        girl: kid('girl', plan.girl.height, 1),
        boy: kid('boy', plan.boy.height, 3),
        ...Object.fromEntries(plan.others.map((one, i) => [`other${i}`, kid(one.kind, one.height, i * 2)])),
      };
      // Each child goes into their own pod; the teacher is in the room itself.
      const home = { teacher: root, girl: this.pods.girl, boy: this.pods.boy, ...Object.fromEntries(plan.others.map((one, i) => [`other${i}`, this.pods[one.pod]])) };
      for (const [name, made] of Object.entries(this.people)) {
        home[name].add(made.mesh);
        made.toRoom = home[name].userData.toRoom ?? null;
        made.fromRoom = home[name].userData.fromRoom ?? null;
      }
      this.gaits = { teacher: gaitOf(this.people.teacher, { bounce: 0.1 }), boy: gaitOf(this.people.boy) };
      // Said again, so the shadows are set on those who have just arrived.
      this.el.setObject3D('life', root);
    });
  },

  remove() {
    this.left = true;
    for (const made of Object.values(this.people ?? {})) made.free();
    this.root.traverse((object) => {
      if (!object.geometry || object.isSkinnedMesh) return;
      object.geometry.dispose();
      if (object.material && object.material !== flatMaterial()) { if (object.material.map !== grain) object.material.map?.dispose(); object.material.dispose?.(); }
    });
    this.el.removeObject3D('life');
  },

  /* -------------------------------------------------------------- helpers -- */

  /** Stand somebody at a place on the floor, facing a way (radians: 0 looks at +z). In their own space: their pod's, or the room's. */
  put(made, x, z, facing, y = 0.024) {
    made.mesh.visible = true;
    made.mesh.position.set(x, y, z);
    made.mesh.rotation.set(0, facing, 0);
  },

  /** The way to face from (x, z) to look at (tx, tz). */
  facing(x, z, tx, tz) { return Math.atan2(tx - x, tz - z); },

  /** Which hand (1 or -1) of somebody is on the side of a place. */
  sideOf(made, x, z) {
    const at = made.mesh.position, turn = made.mesh.rotation.y;
    return (x - at.x) * Math.cos(turn) - (z - at.z) * Math.sin(turn) >= 0 ? 1 : -1;
  },

  /** Where the child's eyes are now, in the room. */
  child() {
    const rig = document.querySelector('#rig')?.object3D;
    if (!rig) return d.set(0, this.plan.eye, 0);
    rig.getWorldPosition(d);
    d.y = this.plan.eye;
    return d.applyMatrix4(this.undo);
  },

  /** A place in the room, as it is in the space somebody is in (their pod's). */
  own(made, x, y, z) {
    e.set(x, y, z);
    return made.fromRoom ? e.applyMatrix4(made.fromRoom) : e;
  },

  /** Where somebody is, in the room. */
  placeOf(made) {
    f.copy(made.mesh.position);
    return made.toRoom ? f.applyMatrix4(made.toRoom) : f;
  },

  /** Turn somebody's head to a place in the room. */
  gazeRoom(made, x, y, z, much = 1) { const k = this.own(made, x, y, z); gazeAt(made, k.x, k.y, k.z, much); },

  lookAtChild(made, much = 1) { const k = this.child(); this.gazeRoom(made, k.x, k.y, k.z, much); },

  /** The way somebody at (x, z) of their own space faces to look at a place in the room. */
  facingRoom(made, x, z, rx, rz) { const k = this.own(made, rx, 0, rz); return this.facing(x, z, k.x, k.z); },

  /** Where a hand is, in the space its owner is in. */
  hand(made, s, out) {
    made.mesh.updateWorldMatrix(true, true);
    return handOf(made, s, out);
  },

  /** The act a step is, and how far through the lesson it comes. */
  past(name) { return ACTS.indexOf(this.act) > ACTS.indexOf(name); },
  on(...names) { return names.includes(this.act); },

  /* ------------------------------------------------------------ the board -- */

  /** The board before anything is written: green slate with old chalk dust on it, and the day's date in a corner. */
  paintSlate() {
    const c = this.clean.getContext('2d'), w = this.clean.width, h = this.clean.height;
    c.fillStyle = '#263f35'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 22; i += 1) {
      const x = ((i * 0.618) % 1) * w, y = ((i * 0.381) % 1) * h, dust = c.createLinearGradient(x - 110, y, x + 110, y + 40);
      dust.addColorStop(0, 'rgba(255,255,255,0)'); dust.addColorStop(0.5, 'rgba(255,255,255,0.05)'); dust.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = dust; c.fillRect(x - 120, y - 20, 240, 50);
    }
    c.fillStyle = '#eef2ee'; c.font = 'bold 30px "Comic Sans MS", "Chalkboard SE", sans-serif'; c.textAlign = 'right'; c.textBaseline = 'top';
    c.fillText('Monday', w - 24, 18);
  },

  /** The board at second `t` of the step: clean, being written, or being wiped. Redrawn twenty times a second at most. */
  boardAt(t) {
    const { wiping } = this.plan;
    const state = this.on('chalk') ? `w${Math.round(t * 20)}` : this.on('duster') ? `e${Math.round(t * 20)}` : 'clean';
    if (state === this.chalked) return;
    this.chalked = state;
    const c = this.slate.c;
    c.drawImage(this.clean, 0, 0);
    const colours = ['#fff3bf', '#ffc9de', '#c5f0ff'], widths = [[0.07 * DOTS, 0.28], [0.045 * DOTS, 1]];
    if (this.on('chalk')) drawStrokes(c, this.big, Math.round(t * 20) / 20, this.toBoard, colours, widths);
    if (this.on('duster')) {
      drawStrokes(c, this.big, 99, this.toBoard, colours, widths);
      // Wiped clean wherever the duster has been.
      const gone = this.wipe.long * clamp01((t - wiping.from) / (wiping.to - wiping.from));
      if (gone > 0) {
        c.save();
        c.beginPath();
        const p = [0, 0];
        for (let s = 0; s <= gone; s += 0.03) {
          onStroke(this.wipe, s, p);
          const [x, y] = this.toBoard(p[0], p[1]);
          c.rect(x - 0.1 * DOTS, y - wiping.wide * 0.75 * DOTS, 0.2 * DOTS, wiping.wide * 1.5 * DOTS);
        }
        c.clip();
        c.drawImage(this.clean, 0, 0);
        c.restore();
      }
    }
    this.slate.texture.needsUpdate = true;
  },

  /** The page of the girl's book: ruled lines, and what she has written, or what is left after the eraser. */
  pageAt(t) {
    const state = this.on('pencil') ? `p${Math.round(t * 20)}` : this.on('eraser') ? `r${Math.round(t * 20)}` : 'clean';
    if (state === this.written) return;
    this.written = state;
    const { c, canvas } = this.page, w = canvas.width, h = canvas.height;
    const blank = () => {
      c.fillStyle = '#fbf8ef'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#9cc3e6'; c.lineWidth = 2;
      for (let y = 48; y < h; y += 36) { c.beginPath(); c.moveTo(10, y); c.lineTo(w - 10, y); c.stroke(); }
      c.strokeStyle = '#f08c8c'; c.beginPath(); c.moveTo(30, 0); c.lineTo(30, h); c.stroke();
    };
    blank();
    const pencil = ['#2f2f3a'], widths = [[9, 1]];
    if (this.on('pencil')) drawStrokes(c, this.small, Math.round(t * 20) / 20, this.toPage, pencil, widths);
    if (this.on('eraser')) {
      drawStrokes(c, this.small, 99, this.toPage, pencil, widths);
      const gone = this.rub.long * clamp01((t - 1.5) / 4.0);
      if (gone > 0) {
        c.save();
        c.beginPath();
        const p = [0, 0];
        for (let s = 0; s <= gone; s += 0.004) {
          onStroke(this.rub, s, p);
          const [x, y] = this.toPage(p[0], p[1]);
          c.rect(x - 22, y - 22, 44, 44);
        }
        c.clip();
        blank();
        c.restore();
      }
    }
    this.page.texture.needsUpdate = true;
  },

  /* ----------------------------------------------------------- each frame -- */

  turned(act) {
    const fade = document.querySelector('[view-fade]')?.components?.['view-fade'];
    if (!this.shown || act === this.shown) {
      if (this.turning !== null) { this.turning = null; fade?.to(0); }
      return true;
    }
    if (!fade) return true;
    this.turning ??= performance.now();
    if (performance.now() - this.turning < PAGE) { fade.to(1); return false; }
    this.turning = null;
    fade.to(0);
    return true;
  },

  tick() {
    let into = stepSeconds();
    let act = this.acts[Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1))] ?? this.acts[0];
    if (!this.turned(act)) {
      act = this.shown;
      into = this.reached + (performance.now() - this.since) / 1000;
    } else if (act !== this.shown || into < this.reached) {
      this.shown = act;
    }
    this.reached = into;
    this.since = performance.now();
    this.act = act;
    // The voice waits until the child has been walked to this step's place; so does everything here.
    const t = Math.max(0, into - (this.plan.walks[act] ?? 0));
    const clock = lessonSeconds();

    this.root.updateWorldMatrix(true, false);
    this.undo.copy(this.root.matrixWorld).invert();

    this.boardAt(t);
    this.pageAt(t);
    this.clockHands(clock);
    this.spinFans(t, clock);
    this.bagAndBook(t);
    this.girlsBook(t);
    this.chalk.visible = false;
    this.ball.visible = false;
    this.restThings();
    this.heroesAt(t);
    if (!this.people) return;

    this.teacherAt(t, clock);
    this.boyAt(t, clock);
    this.girlAt(t, clock);
    this.othersAt(t, clock);
  },

  /** The big chalk, duster, pencil and eraser: each pops up beside its name on its own step, and sways. */
  heroesAt(t) {
    for (const [act, hero] of Object.entries(this.heroes)) {
      const on = this.on(act) && t > 0.2;
      hero.visible = on;
      if (!on) continue;
      const k = clamp01((t - 0.2) / 0.5);
      hero.scale.setScalar(Math.max(0.001, k < 1 ? smooth(k) * (1 + 0.3 * Math.sin(k * Math.PI)) : 1));
      hero.rotation.y = 0.55 * Math.sin(t * 0.8);
      hero.position.y = this.plan.heroes[act].y + 0.025 * Math.sin(t * 1.7);
    }
  },

  /** Where the duster, the pencil and the eraser lie when nobody is using them. */
  restThings() {
    const { ledge, board, pencil, eraser, desk } = this.plan;
    this.duster.position.set(ledge.duster, ledge.y + 0.014, board.z + 0.06);
    this.duster.rotation.set(0, 0, 0);
    this.pencil.position.set(pencil.x, desk.high + 0.007, pencil.z);
    this.pencil.rotation.set(0, 0.3, -Math.PI / 2);
    this.eraser.position.set(eraser.x, desk.high, eraser.z);
    this.eraser.rotation.set(0, 0.4, 0);
  },

  /* ------------------------------------------------------- clock and fans -- */

  clockHands(clock) {
    // Nine o'clock in the morning when the lesson begins, and on from there; the second hand jumps once a second.
    const seconds = Math.floor(clock), minutes = 9 * 60 + clock / 60;
    this.clock.seconds.rotation.z = -(seconds / 60) * TAU;
    this.clock.minutes.rotation.z = -((minutes % 60) / 60) * TAU;
    this.clock.hours.rotation.z = -((minutes / 60) % 12 / 12) * TAU;
  },

  spinFans(t, clock) {
    // Off until the fan step; then they start and spin; and still spin to the end.
    const speed = this.on('fan') ? 11 * smooth((t - 1.0) / 2.4) : this.on('bye') ? 11 : 0;
    const turned = this.on('fan') ? 11 * Math.max(0, t - 1.0 - 1.2) + 11 * 1.2 * smooth((t - 1.0) / 2.4) * smooth((t - 1.0) / 2.4) : 11 * clock;
    this.fans.forEach((fan, i) => { fan.spins.rotation.y = speed > 0 ? turned + i * 0.7 : i * 0.7; });
  },

  /* ----------------------------------------------------------- the things -- */

  /** The flap of the bag, and the boy's book: inside the bag, in his hand, or on his desk. */
  bagAndBook(t) {
    const { boyBook, desk, bag } = this.plan;
    const open = this.on('bag') ? smooth((t - 1.2) / 0.8) * (1 - smooth((t - 6.2) / 0.8)) : 0;
    this.bag.hinge.rotation.x = -2.3 * open;
    this.boyBook.visible = true;
    this.boyBook.rotation.set(0, 0, 0);
    if (this.past('bag')) {
      this.boyBook.position.set(boyBook.x, desk.high + 0.001, boyBook.z);
    } else if (this.on('bag') && t > 2.6 && this.people) {
      // Out of the bag in his hand, then down on the desk in front of him.
      const down = smooth((t - 4.4) / 0.9);
      this.hand(this.people.boy, this.handFor ?? 1, a);
      b.set(boyBook.x, desk.high + 0.001, boyBook.z);
      if (down >= 1) this.boyBook.position.copy(b);
      else this.boyBook.position.set(a.x, a.y - 0.1 * (1 - down), a.z).lerp(b, down);
      this.boyBook.rotation.set((1 - down) * -1.2, 0, 0);
    } else {
      this.boyBook.visible = false;
      this.boyBook.position.set(bag.x, desk.high + 0.1, bag.z);
    }
  },

  /** The girl's book: shut until the book step, opened in it, with one page turned over. */
  girlsBook(t) {
    const open = this.on('book') ? smooth((t - 1.2) / 1.3) : this.past('book') ? 1 : 0;
    this.book.hinge.rotation.z = Math.PI * (1 - open);
    // The page she turns: from the right over to the left.
    const turning = this.on('book') ? smooth((t - 3.6) / 1.4) : 0;
    this.leaf.visible = this.on('book') && t > 3.5 && t < 5.1;
    this.leaf.rotation.z = Math.PI * turning;
  },

  /* ------------------------------------------------------------ the people -- */

  teacherAt(t, clock) {
    const { teacher, board, letters, writing, wiping, ledge, clock: wall } = this.plan;
    const made = this.people.teacher, p = made.pose, seed = 2.2;
    const kid = this.child(), kx = kid.x, kz = kid.z;
    const home = teacher.home, toChild = this.facing(home.x, home.z, kx, kz);
    const facingBoard = Math.PI + 0.42;

    if (this.on('blackboard')) {
      // Along the board, her hand on it: "this is the blackboard".
      const k = smooth((t - 0.6) / 4.2);
      const x = lerp(board.left - 0.35, board.right - 0.6, k);
      const turnBack = smooth((t - 5.2) / 0.6);
      this.put(made, x, teacher.writes + 0.05, lerp(Math.PI / 2 + 0.25, this.facing(x, teacher.writes, kx, kz), turnBack));
      if (k > 0 && k < 1) walk(made, p, (board.right - 0.6 - board.left + 0.35) * k, this.gaits.teacher, t, seed);
      else stand(made, p, t, seed);
      const s = this.sideOf(made, x, board.z - 0.5);
      reachTo(made, s, x - 0.05, 1.6, board.z + 0.05, during(t, 0.5, 5.2, 0.4));
      gazeAt(made, x - 0.3, 1.6, board.z, 1 - turnBack);
      if (turnBack > 0) this.lookAtChild(made, turnBack);
      strike(made);
      return;
    }

    if (this.on('chalk')) {
      const tip = penAt(this.big, clamp01((t - writing.from) / (writing.to - writing.from)) * (writing.to - writing.from) + writing.from, [0, 0, 0]);
      // Along with the letters, a little step at a time.
      const n = this.big.findLast((one) => one.from <= Math.max(t, writing.from))?.letter ?? 0;
      const done = smooth((t - writing.to - 0.1) / 0.6);
      const x = letters.at[n] + 0.5 + 0.4 * done;
      this.put(made, x, teacher.writes + 0.25 * done, lerp(facingBoard, this.facing(x, teacher.writes, kx, kz), done));
      stand(made, p, t, seed);
      const s = 1;
      if (done < 1) {
        const write = during(t, writing.from - 0.5, writing.to + 0.2, 0.4);
        reachTo(made, s, tip[0] + 0.02, tip[1] - 0.03, board.z + 0.06 + 0.04 * tip[2], write);
        gazeAt(made, tip[0], tip[1], board.z, 1 - done);
      }
      if (done > 0) this.lookAtChild(made, done);
      strike(made);
      if (t > writing.from - 0.4 && done < 0.5) {
        this.hand(made, s, a);
        this.chalk.visible = true;
        this.chalk.position.set((a.x + tip[0]) / 2, (a.y + tip[1]) / 2, board.z + 0.04 + 0.04 * tip[2]);
        this.chalk.rotation.set(-Math.PI / 2, 0, 0);
      }
      return;
    }

    if (this.on('duster')) {
      const k = clamp01((t - wiping.from) / (wiping.to - wiping.from)), on = [0, 0];
      onStroke(this.wipe, this.wipe.long * k, on);
      // Picks the duster off the ledge first, and puts it back after.
      const pick = smooth((t - 0.5) / 0.9), back = smooth((t - wiping.to - 0.1) / 0.8);
      const held = [lerp(ledge.duster, on[0], pick), lerp(ledge.y + 0.06, on[1], pick)];
      if (back > 0) { held[0] = lerp(on[0], ledge.duster, back); held[1] = lerp(on[1], ledge.y + 0.06, back); }
      const x = held[0] + 0.55;
      this.put(made, x, teacher.writes, facingBoard);
      stand(made, p, t, seed);
      const s = 1;
      reachTo(made, s, held[0] + 0.03, held[1] - 0.02, board.z + 0.1, 1);
      gazeAt(made, held[0], held[1], board.z, 0.9);
      strike(made);
      this.duster.position.set(held[0], held[1] - 0.03, board.z + 0.05);
      this.duster.rotation.set(Math.PI / 2, 0, 0);
      if (back >= 1) this.duster.rotation.set(0, 0, 0);
      return;
    }

    if (this.on('clock')) {
      // Over to the clock, and up at it with a pointing hand.
      const x = wall.x - 0.55, z = teacher.writes + 0.2;
      this.put(made, x, z, lerp(facingBoard - 0.6, this.facing(x, z, kx, kz), smooth((t - 6.3) / 0.6)));
      stand(made, p, t, seed);
      const s = this.sideOf(made, wall.x, wall.z);
      reachTo(made, s, wall.x - 0.18, wall.y - 0.05, wall.z + 0.35, during(t, 0.8, 6.2, 0.5));
      gazeAt(made, wall.x, wall.y, wall.z, during(t, 0.6, 6.3, 0.4));
      if (t > 6.3) this.lookAtChild(made, smooth((t - 6.3) / 0.5));
      strike(made);
      return;
    }

    // At her place by her table, watching what happens.
    this.put(made, home.x, home.z, toChild);
    stand(made, p, t, seed);
    if (this.on('hello')) namaste(made, p, during(t, 0.4, 5.5, 0.5));
    if (this.on('bye')) wave(made, p, t, during(t, 0.6, 99), -1);
    const watching = this.on('desk', 'bench', 'bag') ? this.placeOf(this.people.boy)
      : this.on('book', 'pencil', 'eraser') ? this.placeOf(this.people.girl)
        : this.on('dustbin') ? this.plan.dustbin.room : null;
    if (watching) gazeAt(made, watching.x, 0.6, watching.z, 0.8);
    else if (this.on('fan')) gazeAt(made, this.plan.fans.at[0][0], this.plan.fans.y, this.plan.fans.at[0][1], during(t, 0.8, 6, 0.6));
    else this.lookAtChild(made, 0.8);
    strike(made);
    void clock;
  },

  /** The boy: standing by his desk, then sitting on his bench; his bag. */
  boyAt(t, clock) {
    const { boy, desk, columns, rows, bag, boyBook } = this.plan;
    const made = this.people.boy, p = made.pose, seed = 4.1;
    const deskX = columns[0], deskZ = rows[0].desk, seatY = desk.bench + 0.005;
    const seated = this.past('bench');
    const sitTo = (k) => { stand(made, made.spare[0], t, seed); ride(made, p, 0.25, 0.2, t, seed); between(p, made.spare[0], p, k); };

    if (!seated && !this.on('bench')) {
      const w = boy.waits;
      const kid = this.child();
      const facing = this.on('desk') ? -Math.PI / 2 - 0.15 : this.on('hello') || this.on('bye') ? this.facingRoom(made, w.x, w.z, kid.x, kid.z) : this.facingRoom(made, w.x, w.z, 0, this.plan.board.z);
      this.put(made, w.x, w.z, facing);
      stand(made, p, t, seed);
      if (this.on('hello')) { wave(made, p, t, during(t, 0.5, 5.5), 1); this.lookAtChild(made, 0.8); }
      else if (this.on('desk')) {
        // Both hands on the desk, patting it.
        const pat = during(t, 1.0, 6.5, 0.4), edge = deskX + desk.wide / 2 - 0.1;
        for (const [n, dz] of [[0, 0.13], [1, -0.13]]) {
          const s = this.sideOf(made, edge, deskZ + dz), up = 0.07 * Math.max(0, Math.sin((t - 1.0) * 7 + n * Math.PI));
          reachTo(made, s, edge, desk.high + 0.04 + up, deskZ + dz, pat);
        }
        gazeAt(made, deskX, desk.high, deskZ, 0.8);
      } else this.gazeRoom(made, 0, 1.5, this.plan.board.z, 0.6);
      strike(made);
      return;
    }

    if (this.on('bench')) {
      // Round the end of the bench, then down onto it.
      const w = boy.waits;
      const go = smooth((t - 0.8) / 1.6), sit = smooth((t - 2.6) / 0.9);
      const x = lerp(w.x, boy.x, go), z = lerp(w.z, boy.z + 0.02, go) + Math.sin(go * Math.PI) * 0.3;
      this.put(made, x, z, lerp(this.facing(w.x, w.z, boy.x, boy.z + 0.4), Math.PI, smooth((t - 2.0) / 0.8)), lerp(0.024, seatY, sit));
      if (go > 0 && go < 1) walk(made, p, 1.0 * go, this.gaits.boy, t, seed);
      else if (sit > 0) sitTo(sit);
      else stand(made, p, t, seed);
      if (sit > 0) for (const side of [1, -1]) reachTo(made, side, boy.x + side * 0.16 * (this.sideOf(made, boy.x + 1, boy.z) > 0 ? 1 : -1), desk.high + 0.03, rows[0].desk + 0.12, sit * 0.9);
      if (t > 4.2) { this.lookAtChild(made, smooth((t - 4.2) / 0.6) * 0.7); }
      strike(made);
      return;
    }

    // On his bench, at his desk.
    this.put(made, boy.x, boy.z, Math.PI, seatY);
    ride(made, p, 0.25, 0.2, t, seed);
    const s = this.sideOf(made, bag.x, bag.z);
    this.handFor = s;
    if (this.on('bag')) {
      reachTo(made, -s, boy.x - s * 0.1 * (this.sideOf(made, boy.x + 1, boy.z) > 0 ? 1 : -1), desk.high + 0.03, rows[0].desk + 0.12, 0.9);
      // Into the open bag, out with the book, and down on the desk.
      const into = during(t, 2.0, 4.4, 0.5);
      if (t < 3.0) reachTo(made, s, bag.x, desk.high + 0.36, bag.z + 0.05, into);
      else {
        const k = smooth((t - 3.0) / 1.4);
        reachTo(made, s, lerp(bag.x, boyBook.x - 0.05, k), desk.high + lerp(0.38, 0.06, smooth((t - 4.2) / 0.8)) + 0.12 * Math.sin(k * Math.PI), lerp(bag.z + 0.05, boyBook.z + 0.05, k), during(t, 2.0, 5.6, 0.4));
      }
      gazeAt(made, bag.x, desk.high + 0.2, bag.z, during(t, 1.0, 4.2) * 0.9);
    } else {
      // Hands on the desk; the book before him once he has it out.
      for (const side of [1, -1]) reachTo(made, side, boy.x + side * 0.16 * (this.sideOf(made, boy.x + 1, boy.z) > 0 ? 1 : -1), desk.high + 0.03, rows[0].desk + 0.12, 0.9);
      if (this.on('bye')) wave(made, p, t, during(t, 0.6, 99), -s);
      if (this.on('bye') || this.on('hello')) this.lookAtChild(made, 0.7);
      else this.watch(made, t);
    }
    strike(made);
    void clock;
  },

  /** The girl, on her bench: her book, her pencil, her eraser, and a paper for the bin. */
  girlAt(t, clock) {
    const { girl, desk, rows, book, dustbin, toss } = this.plan;
    const made = this.people.girl, p = made.pose, seed = 1.4;
    const seatY = desk.bench + 0.005;
    this.put(made, girl.x, girl.z, Math.PI + (this.on('dustbin') ? 0.35 * during(t, 0.4, 4.6, 0.6) : 0), seatY);
    ride(made, p, 0.25, 0.2, t, seed);
    const pageSide = this.sideOf(made, book.x + 0.1, book.z), other = -pageSide;
    // Her other hand rests on the desk, by the book.
    reachTo(made, other, book.x - 0.2 * pageSide, desk.high + 0.03, book.z + 0.1, 0.9);

    if (this.on('hello') || this.on('bye')) {
      reachTo(made, pageSide, book.x + 0.06, desk.high + 0.03, book.z + 0.12, 0.9);
      wave(made, p, t, during(t, 0.5, this.on('bye') ? 99 : 5.5), pageSide);
      this.lookAtChild(made, 0.8);
    } else if (this.on('book')) {
      // Lifts the cover over, then turns a page: her hand on the edge of each as it goes.
      const cover = during(t, 0.9, 2.7, 0.3), leaf = during(t, 3.3, 5.2, 0.3);
      const W = this.book.W, top = desk.high + this.book.top;
      const q = Math.PI * (1 - smooth((t - 1.2) / 1.3)), lq = Math.PI * smooth((t - 3.6) / 1.4);
      if (cover > 0) reachTo(made, pageSide, book.x + W * Math.cos(q), top + W * Math.sin(q) + 0.02, book.z + 0.05, cover);
      if (leaf > 0) reachTo(made, pageSide, book.x + W * Math.cos(lq), top + W * Math.sin(lq) + 0.02, book.z + 0.05, leaf);
      gazeAt(made, book.x, desk.high, book.z, 0.9);
    } else if (this.on('pencil')) {
      const tip = penAt(this.small, Math.min(6.4, Math.max(1.5, t)), [0, 0, 0]);
      this.paper.localToWorld(a.set(tip[0], tip[1], 0.004 + 0.012 * tip[2]));
      a.applyMatrix4(this.undo).applyMatrix4(made.fromRoom);
      const hold = during(t, 0.6, 7.2, 0.5);
      reachTo(made, pageSide, a.x + 0.02, a.y + 0.09, a.z + 0.06, hold);
      gazeAt(made, a.x, a.y, a.z, 0.9);
      strike(made);
      if (hold > 0.05) {
        // The pencil: its point on the page, its end in her hand.
        this.hand(made, pageSide, b);
        this.pencil.position.set(this.plan.pencil.x, desk.high + 0.005, this.plan.pencil.z).lerp(a, hold);
        this.pencil.quaternion.setFromUnitVectors(UP, b.sub(this.pencil.position).normalize());
      }
      return;
    } else if (this.on('eraser')) {
      const k = clamp01((t - 1.5) / 4.0), on = [0, 0];
      onStroke(this.rub, this.rub.long * k, on);
      const wobble = t > 1.5 && t < 5.5 ? 0.008 * Math.sin(t * 22) : 0;
      this.paper.localToWorld(a.set(on[0] + wobble, on[1], 0.006));
      a.applyMatrix4(this.undo).applyMatrix4(made.fromRoom);
      const hold = during(t, 0.6, 6.6, 0.5);
      b.set(this.plan.eraser.x, desk.high, this.plan.eraser.z).lerp(a, hold);
      this.eraser.position.copy(b);
      this.eraser.rotation.set(0, 0, 0);
      reachTo(made, pageSide, b.x, b.y + 0.04, b.z + 0.02, hold);
      gazeAt(made, a.x, a.y, a.z, 0.9);
    } else if (this.on('dustbin')) {
      // Screws up a paper, and throws it in the bin.
      const hand = this.sideOf(made, dustbin.x, dustbin.z);
      const ready = during(t, toss.crumple, toss.from + 0.1, 0.4), fling = during(t, toss.from - 0.3, toss.from + 0.5, 0.25);
      const toward = Math.atan2(dustbin.x - girl.x, dustbin.z - girl.z);
      reachTo(made, hand, girl.x + 0.32 * Math.sin(toward), desk.high + 0.1 + 0.35 * fling, girl.z + 0.32 * Math.cos(toward) - 0.1, Math.max(ready, fling));
      gazeAt(made, dustbin.x, 0.4, dustbin.z, during(t, 1.8, 5.0) * 0.9);
      strike(made);
      if (t < toss.from) {
        if (t > toss.crumple) { this.hand(made, hand, a); this.ball.visible = true; this.ball.position.copy(a); }
      } else if (t < toss.to) {
        const k = (t - toss.from) / (toss.to - toss.from);
        this.hand(made, hand, a);
        if (!this.thrownFrom || t - toss.from < 0.05) this.thrownFrom = a.clone();
        b.set(dustbin.x, dustbin.high - 0.05, dustbin.z);
        this.ball.visible = true;
        this.ball.position.copy(this.thrownFrom).lerp(b, k);
        this.ball.position.y += Math.sin(k * Math.PI) * 0.45;
        this.ball.rotation.set(k * 9, k * 5, 0);
      }
      return;
    } else {
      // Hands on the desk, watching.
      reachTo(made, pageSide, book.x + 0.12 * pageSide, desk.high + 0.03, book.z + 0.12, 0.9);
      this.watch(made, t);
    }
    strike(made);
    void rows; void clock;
  },

  /** The two on the far row: sitting, waving at hello and bye, watching the rest. */
  othersAt(t) {
    const { others, desk, rows } = this.plan;
    others.forEach((one, i) => {
      const made = this.people[`other${i}`], p = made.pose;
      this.put(made, one.x, one.z, Math.PI, desk.bench + 0.005);
      ride(made, p, 0.25, 0.2, t, 3 + i);
      for (const s of [1, -1]) reachTo(made, s, one.x + s * 0.18 * (i ? -1 : 1) * -1, desk.high + 0.03, rows[1].desk + 0.12, 0.9);
      if (this.on('hello', 'bye')) {
        wave(made, p, t + i, during(t, 0.7 + i * 0.3, this.on('bye') ? 99 : 5.5), i ? 1 : -1);
        this.lookAtChild(made, 0.7);
      } else this.watch(made, t);
      strike(made);
    });
  },

  /** Where somebody in the class looks: at whatever the step is about. */
  watch(made, t) {
    const { board, clock, fans, dustbin } = this.plan;
    const P = this.people;
    const see = (at, y, much) => this.gazeRoom(made, at.x, y, at.z, much);
    if (this.on('blackboard', 'chalk', 'duster')) this.gazeRoom(made, 0, 1.5, board.z, 0.8);
    else if (this.on('clock')) this.gazeRoom(made, clock.x, clock.y, clock.z, 0.8);
    else if (this.on('fan')) this.gazeRoom(made, fans.at[made === P.girl ? 1 : 0][0], fans.y, fans.at[0][1], during(t, 1.0, 7, 0.6));
    else if (this.on('dustbin')) see(dustbin.room, 0.4, 0.7);
    else if (this.on('desk', 'bench', 'bag') && made !== P.boy) see(this.placeOf(P.boy), 0.7, 0.7);
    else if (this.on('book', 'pencil', 'eraser') && made !== P.girl) see(this.placeOf(P.girl), 0.6, 0.7);
    else see(P.teacher.mesh.position, 1.3, 0.6);
  },
});
