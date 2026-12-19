/**
 * `classthings`: the village school room of "Things in my classroom", and
 * everything in it that moves.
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
 * The room itself is drawn here too: lime-washed walls with a blue band
 * below, a red floor, a tin roof on steel trusses, barred windows on the
 * left, a door on the right. The walls and roof throw no shadow, so the sun
 * from behind the child lights the room and every desk, child and the
 * teacher throws a dark shadow on the floor.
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
const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();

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

/** The shell: floor, walls (lime-wash above, blue below), windows, door, charts. Throws no shadow. */
function shell(plan) {
  const { room, windows, door } = plan;
  const L = room.left, R = room.right, B = room.back, F = room.front, H = room.wall;
  const wide = R - L, deep = F - B, midZ = (B + F) / 2;
  const lime = '#f1ecdc', band = '#5d8fc2', skirting = '#41678f';
  const parts = [];
  // The floor: red oxide, polished, with a darker border.
  parts.push(box(wide, 0.02, deep, 0, 0.01, midZ, '#9c3b2b'));
  parts.push(box(wide - 0.4, 0.004, deep - 0.4, 0, 0.022, midZ, '#a8452f'));
  // The back wall.
  const dado = 1.0;
  parts.push(box(wide, H - dado, 0.12, 0, dado + (H - dado) / 2, B - 0.06, lime));
  parts.push(box(wide, dado, 0.12, 0, dado / 2, B - 0.06, band));
  // The gable over it, up to the ridge.
  const gable = new THREE.Shape([new THREE.Vector2(L, H), new THREE.Vector2(R, H), new THREE.Vector2(0, room.ridge)]);
  for (const z of [B - 0.12, F]) parts.push({ geometry: new THREE.ExtrudeGeometry(gable, { depth: 0.12, bevelEnabled: false }), matrix: place(0, 0, z), color: lime });
  // The side walls, with holes for the windows on the left and the door on the right: built as pieces round them.
  const side = (x, s, holes) => {
    let z = B;
    const cuts = [...holes].sort((p, q) => p.from - q.from);
    for (const cut of cuts) {
      if (cut.from > z) {
        parts.push(box(0.12, dado, cut.from - z, x, dado / 2, (z + cut.from) / 2, band));
        parts.push(box(0.12, H - dado, cut.from - z, x, dado + (H - dado) / 2, (z + cut.from) / 2, lime));
      }
      // Under the hole, and over it.
      if (cut.low > 0) {
        parts.push(box(0.12, Math.min(dado, cut.low), cut.to - cut.from, x, Math.min(dado, cut.low) / 2, (cut.from + cut.to) / 2, band));
        if (cut.low > dado) parts.push(box(0.12, cut.low - dado, cut.to - cut.from, x, (dado + cut.low) / 2, (cut.from + cut.to) / 2, lime));
      }
      parts.push(box(0.12, H - cut.high, cut.to - cut.from, x, (cut.high + H) / 2, (cut.from + cut.to) / 2, lime));
      z = cut.to;
    }
    parts.push(box(0.12, dado, F - z, x, dado / 2, (z + F) / 2, band));
    parts.push(box(0.12, H - dado, F - z, x, dado + (H - dado) / 2, (z + F) / 2, lime));
    // A dark line along the top of the band.
    parts.push(box(0.125, 0.04, deep, x, dado, midZ, skirting));
    void s;
  };
  side(L - 0.06, -1, windows.spans.map(([from, to]) => ({ from, to, low: windows.low, high: windows.high })));
  side(R + 0.06, 1, [{ from: door.from, to: door.to, low: 0, high: door.high }, { from: -4.3, to: -3.2, low: windows.low, high: windows.high }]);
  // The front wall behind the child, with a wide doorway in the middle.
  for (const s of [-1, 1]) {
    const x0 = s * 0.75, x1 = s * R;
    parts.push(box(Math.abs(x1 - x0), dado, 0.12, (x0 + x1) / 2, dado / 2, F + 0.06, band));
    parts.push(box(Math.abs(x1 - x0), H - dado, 0.12, (x0 + x1) / 2, dado + (H - dado) / 2, F + 0.06, lime));
  }
  parts.push(box(1.5, H - 2.2, 0.12, 0, 2.2 + (H - 2.2) / 2, F + 0.06, lime));
  // The windows: a green frame, iron bars, and blue wooden shutters folded back against the wall.
  for (const [from, to] of windows.spans) {
    const zm = (from + to) / 2, ym = (windows.low + windows.high) / 2, h = windows.high - windows.low, w = to - from;
    for (const [z, y, bw, bh] of [[zm, windows.low, w + 0.12, 0.06], [zm, windows.high, w + 0.12, 0.06], [from, ym, 0.06, h], [to, ym, 0.06, h]]) parts.push(box(0.16, bh, bw, L + 0.01, y, z, '#2f7d4f'));
    for (let i = 1; i < 6; i += 1) parts.push(cyl(0.012, 0.012, h, L, ym, from + (w * i) / 6, '#3a3a3a', 6));
    for (const [s, z] of [[-1, from], [1, to]]) parts.push(box(0.03, h - 0.04, w / 2, L + 0.04 + 0.01, ym, z + s * (w / 4 + 0.04), '#3d7fb8', { ry: 0 }));
  }
  // The right wall's window, the same.
  {
    const from = -4.3, to = -3.2, zm = (from + to) / 2, ym = (windows.low + windows.high) / 2, h = windows.high - windows.low, w = to - from;
    for (const [z, y, bw, bh] of [[zm, windows.low, w + 0.12, 0.06], [zm, windows.high, w + 0.12, 0.06], [from, ym, 0.06, h], [to, ym, 0.06, h]]) parts.push(box(0.16, bh, bw, R - 0.01, y, z, '#2f7d4f'));
    for (let i = 1; i < 6; i += 1) parts.push(cyl(0.012, 0.012, h, R, ym, from + (w * i) / 6, '#3a3a3a', 6));
  }
  // The door on the right: two wooden leaves, shut, in a frame.
  const dz = (door.from + door.to) / 2, dw = door.to - door.from;
  parts.push(box(0.06, door.high, dw, R - 0.02, door.high / 2, dz, '#7a4a28'));
  for (const s of [-1, 1]) for (const y of [0.45, 1.05, 1.65]) parts.push(box(0.02, 0.42, dw / 2 - 0.1, R - 0.06, y, dz + s * dw / 4, '#8d5a34'));
  parts.push(box(0.1, 0.08, dw + 0.16, R - 0.03, door.high + 0.04, dz, '#5a3418'));
  // The ceiling: steel trusses under the tin, a ridge beam, rafters.
  const steel = '#4a4f55';
  for (const z of [-4.6, -2.6, -0.6]) {
    parts.push(box(wide, 0.06, 0.06, 0, H - 0.03, z, steel));
    parts.push(rod([L, H, z], [0, room.ridge - 0.04, z], 0.03, steel, 6));
    parts.push(rod([R, H, z], [0, room.ridge - 0.04, z], 0.03, steel, 6));
    parts.push(rod([0, H, z], [0, room.ridge - 0.04, z], 0.025, steel, 6));
    for (const s of [-1, 1]) parts.push(rod([s * 1.85, H, z], [0, room.ridge - 0.04, z], 0.02, steel, 6));
  }
  parts.push(box(0.08, 0.08, deep, 0, room.ridge - 0.06, midZ, steel));
  for (const s of [-1, 1]) for (const k of [0.33, 0.66]) parts.push(box(0.05, 0.05, deep, s * R * k, room.roofAt(R * k) - 0.06, midZ, steel));
  return thing(parts, false);
}

/** The tin roof: two slopes of grey corrugated sheet, seen from inside. */
function roof(plan) {
  const { room } = plan;
  const { c, texture } = canvasOf(16, 64);
  const shine = c.createLinearGradient(0, 0, 0, 64);
  for (let i = 0; i <= 8; i += 1) shine.addColorStop(i / 8, i % 2 ? '#8e959a' : '#c3c8cc');
  c.fillStyle = shine; c.fillRect(0, 0, 16, 64);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  const deep = room.front - room.back + 0.5, over = room.right + 0.2;
  const run = Math.hypot(over, room.ridge - room.wall), tilt = Math.atan2(room.ridge - room.wall, over);
  texture.repeat.set(1, deep / 0.45);
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.55, metalness: 0.3, side: THREE.DoubleSide });
  const group = new THREE.Group();
  for (const s of [-1, 1]) {
    // Across the room from the ridge down to the wall on side s, along the room from end to end.
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(run, deep).rotateX(-Math.PI / 2), material);
    sheet.rotation.z = -s * tilt;
    sheet.position.set((s * over) / 2, (room.ridge + room.wall) / 2 + 0.02, (room.back + room.front) / 2);
    sheet.userData.castShadow = false;
    group.add(sheet);
  }
  return group;
}

/** The desks and benches, the teacher's table, the board's frame and ledge, the charts' frames. */
function furniture(plan) {
  const { desk, rows, columns, table, board, ledge, room } = plan;
  const wood = '#8a5a33', top = '#a06a3a', dark = '#5e3a1e';
  const parts = [];
  for (const row of rows) for (const x of columns) {
    // The desk: a sloping-looking top, a board in front, a shelf under, four legs.
    parts.push(box(desk.wide, 0.035, desk.deep, x, desk.high - 0.018, row.desk, top));
    parts.push(box(desk.wide, 0.24, 0.02, x, desk.high - 0.16, row.desk - desk.deep / 2 + 0.01, wood));
    parts.push(box(desk.wide - 0.06, 0.02, desk.deep - 0.08, x, desk.high - 0.17, row.desk, wood));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(box(0.045, desk.high, 0.045, x + sx * (desk.wide / 2 - 0.04), desk.high / 2, row.desk + sz * (desk.deep / 2 - 0.03), dark));
    // The bench behind it.
    parts.push(box(desk.wide, 0.04, desk.benchDeep, x, desk.bench - 0.02, row.bench, top));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(box(0.04, desk.bench - 0.04, 0.04, x + sx * (desk.wide / 2 - 0.06), (desk.bench - 0.04) / 2, row.bench + sz * (desk.benchDeep / 2 - 0.03), dark));
    parts.push(box(desk.wide - 0.1, 0.03, 0.03, x, 0.1, row.bench, dark));
  }
  // The teacher's table, with a register and a box of chalk on it.
  const { x: tx, z: tz } = table;
  parts.push(box(table.wide, 0.04, table.deep, tx, table.high - 0.02, tz, top));
  parts.push(box(table.wide - 0.08, 0.16, 0.02, tx, table.high - 0.12, tz - table.deep / 2 + 0.03, wood));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(box(0.05, table.high - 0.04, 0.05, tx + sx * (table.wide / 2 - 0.05), (table.high - 0.04) / 2, tz + sz * (table.deep / 2 - 0.05), dark));
  parts.push(box(0.22, 0.03, 0.3, tx - 0.22, table.high + 0.015, tz, '#7b1f2b'));
  parts.push(box(0.12, 0.06, 0.08, tx + 0.2, table.high + 0.03, tz - 0.08, '#f2f2ea'));
  for (let i = 0; i < 4; i += 1) parts.push(cyl(0.008, 0.008, 0.07, tx + 0.165 + i * 0.022, table.high + 0.07, tz - 0.08, ['#ffffff', '#ffd8e8', '#fff3a8', '#cfe9ff'][i], 6));
  // The board's wooden frame, and the ledge along its foot.
  const bw = board.right - board.left, bh = board.high - board.low, bx = (board.left + board.right) / 2, by = (board.low + board.high) / 2;
  for (const [w, h, x, y] of [[bw + 0.16, 0.08, bx, board.high + 0.04], [bw + 0.16, 0.08, bx, board.low - 0.04], [0.08, bh, board.left - 0.04, by], [0.08, bh, board.right + 0.04, by]]) parts.push(box(w, h, 0.05, x, y, board.z - 0.005, '#6b4423'));
  parts.push(box(bw + 0.1, 0.03, 0.1, bx, ledge.y - 0.035, board.z + 0.04, '#6b4423'));
  // Frames round the two charts.
  parts.push(box(1.0, 1.2, 0.02, -2.65, 1.7, room.back + 0.01, '#6b4423'));
  parts.push(box(0.9, 0.62, 0.02, 2.55, 1.35, room.back + 0.01, '#6b4423'));
  return thing(parts);
}

/** The alphabet chart, left of the board. */
function alphabetChart(plan) {
  const mesh = picture(400, 480, 0.92, 1.12, (c, w, h) => {
    c.fillStyle = '#fff8e1'; c.fillRect(0, 0, w, h);
    const colours = ['#d6336c', '#1c7ed6', '#2b8a3e', '#e8590c', '#7048e8', '#0c8599'];
    c.font = 'bold 54px "Comic Sans MS", "Chalkboard SE", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach((letter, i) => {
      c.fillStyle = colours[i % colours.length];
      c.fillText(letter, 50 + (i % 5) * 75, 48 + Math.floor(i / 5) * 78);
    });
  });
  mesh.position.set(-2.65, 1.7, plan.room.back + 0.025);
  return mesh;
}

/** The number chart, under the clock. */
function numberChart(plan) {
  const mesh = picture(420, 280, 0.82, 0.55, (c, w, h) => {
    c.fillStyle = '#e7f5ff'; c.fillRect(0, 0, w, h);
    c.font = 'bold 72px "Comic Sans MS", "Chalkboard SE", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const colours = ['#d6336c', '#1c7ed6', '#2b8a3e', '#e8590c', '#7048e8'];
    for (let i = 0; i < 10; i += 1) { c.fillStyle = colours[i % 5]; c.fillText(String(i + 1), 44 + (i % 5) * 83, 76 + Math.floor(i / 5) * 128); }
  });
  mesh.position.set(2.55, 1.35, plan.room.back + 0.025);
  return mesh;
}

/* ------------------------------------------------------------ the things -- */

/** A ceiling fan: a rod down from the roof, the motor, and three blades that turn. */
function fanOf(plan, x, z) {
  const { fans, room } = plan;
  const top = room.roofAt(x);
  const stays = thing([
    rod([x, top, z], [x, fans.y + 0.12, z], 0.018, '#e9e6dc', 8),
    cyl(0.09, 0.11, 0.1, x, fans.y + 0.07, z, '#ece8de', 20),
  ], false);
  const spins = new THREE.Group();
  spins.position.set(x, fans.y, z);
  const blades = [cyl(0.07, 0.07, 0.04, 0, 0, 0, '#d9d4c6', 18)];
  for (let i = 0; i < 3; i += 1) {
    const q = (i * TAU) / 3;
    blades.push(box(fans.blade, 0.012, 0.11, Math.cos(q) * (fans.blade / 2 + 0.06), -0.01, -Math.sin(q) * (fans.blade / 2 + 0.06), '#e8e3d6', { ry: q, rx: 0.08 }));
  }
  spins.add(thing(blades));
  return { stays, spins };
}

/** The clock: a white face in a dark rim, twelve marks, and three hands. */
function clockOf(plan) {
  const { clock } = plan;
  const group = new THREE.Group();
  group.position.set(clock.x, clock.y, clock.z);
  const parts = [
    { geometry: new THREE.CylinderGeometry(clock.r, clock.r, 0.03, 40), matrix: place(0, 0, 0.015, { rx: Math.PI / 2 }), color: '#fbfaf5' },
    { geometry: new THREE.TorusGeometry(clock.r, 0.025, 8, 40), matrix: place(0, 0, 0.03), color: '#2b2b33' },
  ];
  for (let i = 0; i < 12; i += 1) {
    const q = (i * TAU) / 12, long = i % 3 ? 0.03 : 0.055;
    parts.push(box(0.014, long, 0.006, Math.sin(q) * (clock.r - 0.03 - long / 2), Math.cos(q) * (clock.r - 0.03 - long / 2), 0.034, '#2b2b33', { rz: -q }));
  }
  parts.push(cyl(0.018, 0.018, 0.02, 0, 0, 0.05, '#2b2b33', 12, { rx: Math.PI / 2 }));
  group.add(thing(parts, false));
  const hand = (long, wide, color, z) => {
    const pivot = new THREE.Group();
    pivot.position.z = z;
    pivot.add(thing([box(wide, long, 0.006, 0, long / 2 - 0.02, 0, color)], false));
    group.add(pivot);
    return pivot;
  };
  return { group, hours: hand(clock.r * 0.55, 0.022, '#2b2b33', 0.04), minutes: hand(clock.r * 0.8, 0.016, '#2b2b33', 0.046), seconds: hand(clock.r * 0.86, 0.006, '#d9362b', 0.052) };
}

/** The dustbin: a green bin, open at the top, with a rim. */
function dustbinOf(plan) {
  const { dustbin } = plan;
  return thing([
    { geometry: new THREE.CylinderGeometry(dustbin.r, dustbin.r * 0.82, dustbin.high, 24, 1, true), matrix: place(dustbin.x, dustbin.high / 2, dustbin.z), color: '#2f9e44' },
    cyl(dustbin.r * 0.82, dustbin.r * 0.82, 0.02, dustbin.x, 0.01, dustbin.z, '#277a37', 24),
    { geometry: new THREE.TorusGeometry(dustbin.r, 0.014, 6, 24), matrix: place(dustbin.x, dustbin.high, dustbin.z, { rx: Math.PI / 2 }), color: '#1f6b2e' },
    // Paper already in it.
    { geometry: new THREE.IcosahedronGeometry(0.05, 0), matrix: place(dustbin.x + 0.04, dustbin.high - 0.12, dustbin.z - 0.03), color: '#f4f1e8' },
  ]);
}

/** A school bag standing on the desk, its front to the boy (+z): the body, and a flap on a hinge at the top of the front. */
function bagOf(plan) {
  const { bag, desk } = plan;
  const group = new THREE.Group();
  group.position.set(bag.x, desk.high, bag.z);
  const W = 0.34, H = 0.36, D = 0.15;
  group.add(thing([
    box(W, H, D, 0, H / 2, 0, '#c92a2a'),
    box(W - 0.06, 0.1, 0.03, 0, 0.1, D / 2 + 0.012, '#a51d1d'),
    // The strap to carry it by, over the top.
    rod([-0.08, H, 0], [0, H + 0.06, 0], 0.012, '#2b2b2b', 6),
    rod([0, H + 0.06, 0], [0.08, H, 0], 0.012, '#2b2b2b', 6),
  ]));
  // Inside it, at the top: the edge of a book, seen when it is open.
  const hinge = new THREE.Group();
  hinge.position.set(0, H, D / 2);
  hinge.add(thing([box(W + 0.01, 0.02, D + 0.01, 0, 0.012, -D / 2, '#1d3a73'), box(W + 0.01, 0.2, 0.02, 0, -0.09, 0.006, '#1d3a73'), box(0.06, 0.035, 0.03, 0, -0.17, 0.016, '#f2c230')]));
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
    const { board, letters, writing, wiping, ledge, desk } = plan;
    const root = new THREE.Group();
    this.root = root;

    root.add(shell(plan), roof(plan), furniture(plan), alphabetChart(plan), numberChart(plan), dustbinOf(plan));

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
    this.chalk = thing([{ geometry: new THREE.CylinderGeometry(0.008, 0.008, 0.07, 8).translate(0, 0.035, 0), matrix: place(0, 0, 0), color: '#ffffff' }], false);
    root.add(this.chalk);
    // The duster: a wooden back and a grey felt face.
    this.duster = thing([box(0.15, 0.04, 0.06, 0, 0.03, 0, '#9c6a3c'), box(0.15, 0.022, 0.06, 0, 0, 0, '#6f7378')]);
    root.add(this.duster);

    // The clock, the fans, the bin is in the room already.
    this.clock = clockOf(plan);
    root.add(this.clock.group);
    this.fans = plan.fans.at.map(([x, z]) => { const fan = fanOf(plan, x, z); root.add(fan.stays, fan.spins); return fan; });

    // The bag, and the book he takes out of it.
    this.bag = bagOf(plan);
    root.add(this.bag.group);
    this.boyBook = thing([box(0.17, 0.025, 0.23, 0, 0.0125, 0, '#1c5fb8'), box(0.16, 0.026, 0.22, 0.004, 0.0125, 0, '#f6f2e6'), box(0.012, 0.024, 0.2, -0.084, 0.013, 0, '#f2c230')]);
    root.add(this.boyBook);

    // The girl's book, and the page she writes on.
    const { book } = plan;
    this.book = bookOf(book.wide, book.long, '#e8590c');
    this.book.group.position.set(book.x, desk.high, book.z);
    root.add(this.book.group);
    this.page = canvasOf(192, 270);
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
    this.small = strokesOf(SMALL, (n, u, v) => [-0.05 + n * 0.05 + (u - 0.5) * 0.038, 0.045 + v * 0.045], 1.5, 6.4);
    this.toPage = (x, y) => [(x / PW + 0.5) * 192, (0.5 - y / PL) * 270];
    this.rub = zigzag([0.084, 0.064, 0.048], -0.075, 0.05);

    // The pencil, its point at its own 0 0 0 and its end up +y; the eraser.
    this.pencil = thing([
      { geometry: new THREE.ConeGeometry(0.0045, 0.018, 6).rotateX(Math.PI).translate(0, 0.009, 0), matrix: place(0, 0, 0), color: '#e8c39e' },
      { geometry: new THREE.CylinderGeometry(0.0045, 0.0045, 0.13, 6).translate(0, 0.083, 0), matrix: place(0, 0, 0), color: '#f2c230' },
      { geometry: new THREE.CylinderGeometry(0.0047, 0.0047, 0.012, 6).translate(0, 0.154, 0), matrix: place(0, 0, 0), color: '#f06595' },
    ]);
    root.add(this.pencil);
    this.eraser = thing([box(0.045, 0.014, 0.026, 0, 0.007, 0, '#f783ac'), box(0.046, 0.0145, 0.01, 0, 0.007, -0.008, '#4dabf7')]);
    root.add(this.eraser);
    // The paper she throws away.
    this.ball = thing([{ geometry: new THREE.IcosahedronGeometry(0.035, 0), matrix: place(0, 0, 0), color: '#f4f1e8' }]);
    root.add(this.ball);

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
      for (const made of Object.values(this.people)) root.add(made.mesh);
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
      if (object.material && object.material !== flatMaterial()) { object.material.map?.dispose(); object.material.dispose?.(); }
    });
    this.el.removeObject3D('life');
  },

  /* -------------------------------------------------------------- helpers -- */

  /** Stand somebody at a place on the floor, facing a way (radians: 0 looks at +z). */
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
    if (!rig) return d.set(0, 1.15, 0);
    rig.getWorldPosition(d);
    d.y = 1.15;
    return d.applyMatrix4(this.undo);
  },

  lookAtChild(made, much = 1) { const k = this.child(); gazeAt(made, k.x, k.y, k.z, much); },

  /** Where a hand is, in the room. */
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
      for (let y = 40; y < h; y += 30) { c.beginPath(); c.moveTo(10, y); c.lineTo(w - 10, y); c.stroke(); }
      c.strokeStyle = '#f08c8c'; c.beginPath(); c.moveTo(26, 0); c.lineTo(26, h); c.stroke();
    };
    blank();
    const pencil = ['#2f2f3a'], widths = [[7, 1]];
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
          c.rect(x - 16, y - 14, 32, 28);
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
    const t = into;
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
    if (!this.people) return;

    this.teacherAt(t, clock);
    this.boyAt(t, clock);
    this.girlAt(t, clock);
    this.othersAt(t, clock);
  },

  /** Where the duster, the pencil and the eraser lie when nobody is using them. */
  restThings() {
    const { ledge, board, pencil, eraser, desk } = this.plan;
    this.duster.position.set(ledge.duster, ledge.y + 0.011, board.z + 0.05);
    this.duster.rotation.set(0, 0, 0);
    this.pencil.position.set(pencil.x, desk.high + 0.005, pencil.z);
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
    const home = teacher.home, toChild = this.facing(home.x, home.z, 0, 0);
    const facingBoard = Math.PI + 0.42;

    if (this.on('blackboard')) {
      // Along the board, her hand on it: "this is the blackboard".
      const k = smooth((t - 0.6) / 4.2);
      const x = lerp(board.left - 0.35, board.right - 0.6, k);
      const turnBack = smooth((t - 5.2) / 0.6);
      this.put(made, x, teacher.writes + 0.05, lerp(Math.PI / 2 + 0.25, this.facing(x, teacher.writes, 0, 0), turnBack));
      if (k > 0 && k < 1) walk(made, p, (board.right - 0.6 - board.left + 0.35) * k, this.gaits.teacher, t, seed);
      else stand(made, p, t, seed);
      const s = this.sideOf(made, x, board.z - 0.5);
      reachTo(made, s, x - 0.05, 1.55, board.z + 0.05, during(t, 0.5, 5.2, 0.4));
      gazeAt(made, x - 0.3, 1.5, board.z, 1 - turnBack);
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
      this.put(made, x, teacher.writes + 0.25 * done, lerp(facingBoard, this.facing(x, teacher.writes, 0, 0), done));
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
      this.duster.position.set(held[0], held[1] - 0.03, board.z + 0.045);
      this.duster.rotation.set(Math.PI / 2, 0, 0);
      if (back >= 1) this.duster.rotation.set(0, 0, 0);
      return;
    }

    if (this.on('clock')) {
      // Over to the clock, and up at it with a pointing hand.
      const x = wall.x - 0.55, z = teacher.writes + 0.2;
      this.put(made, x, z, lerp(facingBoard - 0.6, this.facing(x, z, 0, 0), smooth((t - 6.3) / 0.6)));
      stand(made, p, t, seed);
      const s = this.sideOf(made, wall.x, wall.z);
      reachTo(made, s, wall.x - 0.18, wall.y - 0.05, wall.z + 0.35, during(t, 0.8, 6.2, 0.5));
      gazeAt(made, wall.x, wall.y, wall.z, during(t, 0.6, 6.3, 0.4));
      if (t > 6.3) this.lookAtChild(made, smooth((t - 6.3) / 0.5));
      strike(made);
      return;
    }

    // At her place by her table, watching what happens.
    this.put(made, home.x, home.z, toChild + 0.15);
    stand(made, p, t, seed);
    if (this.on('hello')) namaste(made, p, during(t, 0.4, 5.5, 0.5));
    if (this.on('bye')) wave(made, p, t, during(t, 0.6, 99), -1);
    const watching = {
      desk: this.people.boy.mesh.position, bench: this.people.boy.mesh.position, bag: this.people.boy.mesh.position,
      book: this.people.girl.mesh.position, pencil: this.people.girl.mesh.position, eraser: this.people.girl.mesh.position,
      dustbin: { x: this.plan.dustbin.x, z: this.plan.dustbin.z },
    }[this.act];
    if (watching) gazeAt(made, watching.x, 0.6, watching.z, 0.8);
    else if (this.on('fan')) gazeAt(made, -1.3, 2.8, -3.1, during(t, 0.8, 6, 0.6));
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
      const facing = this.on('desk') ? -Math.PI / 2 - 0.15 : this.on('hello') || this.on('bye') ? this.facing(w.x, w.z, 0, 0) : Math.PI - 0.2;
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
      } else gazeAt(made, 0, 1.4, this.plan.board.z, 0.6);
      strike(made);
      return;
    }

    if (this.on('bench')) {
      // Round the end of the bench, then down onto it.
      const w = boy.waits;
      const go = smooth((t - 0.8) / 1.6), sit = smooth((t - 2.6) / 0.9);
      const x = lerp(w.x, boy.x, go), z = lerp(w.z, boy.z + 0.02, go) + Math.sin(go * Math.PI) * 0.35;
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
      a.applyMatrix4(this.undo);
      const hold = during(t, 0.6, 7.2, 0.5);
      reachTo(made, pageSide, a.x + 0.02, a.y + 0.07, a.z + 0.05, hold);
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
      a.applyMatrix4(this.undo);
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
    if (this.on('blackboard', 'chalk', 'duster')) gazeAt(made, 0, 1.5, board.z, 0.8);
    else if (this.on('clock')) gazeAt(made, clock.x, clock.y, clock.z, 0.8);
    else if (this.on('fan')) gazeAt(made, fans.at[made === P.girl ? 1 : 0][0], fans.y, fans.at[0][1], during(t, 1.0, 7, 0.6));
    else if (this.on('dustbin')) gazeAt(made, dustbin.x, 0.4, dustbin.z, 0.7);
    else if (this.on('desk', 'bench', 'bag') && made !== P.boy) gazeAt(made, P.boy.mesh.position.x, 0.7, P.boy.mesh.position.z, 0.7);
    else if (this.on('book', 'pencil', 'eraser') && made !== P.girl) gazeAt(made, P.girl.mesh.position.x, 0.6, P.girl.mesh.position.z, 0.7);
    else gazeAt(made, P.teacher.mesh.position.x, 1.3, P.teacher.mesh.position.z, 0.6);
  },
});
