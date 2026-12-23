/**
 * Counting up to ten, back to zero, and what zero is, on a plain page
 * (tools/build/countdown.js): one lesson, one thing, `countdownplay`.
 *
 *   the line     on a low stand close to the child: ten big numbers in one
 *                row, a place left at the front for zero, and along the front
 *                of the stand one long arrow. Counting up it is green and
 *                grows from left to right; counting back it is orange and
 *                grows from right to left. Its tip is always under the number
 *                that is being said
 *   the number   up on the left: the one being said, very big, with its Hindi
 *                name under it. Counting back, the same number hops in the
 *                row as it is said, and leaves the row only when the next one is
 *   the rocket   on the right: a small hand-made toy with a child at its
 *                window, its pad and its tower. It flies at zero
 *   the basket   three mangoes, then none; and the nest: two birds, then none
 *
 * Every place is written in the points of the flat teacher picture (1280 by
 * 720; see `at`), because that is where the lesson is judged.
 *
 * Everything moves on the step's own clock (lesson-seconds.js) and is a pure
 * sum of it: every headset shows the same moment, Pause holds it, and Back
 * and Next can go anywhere. The plan (`plan`, JSON) says what each step is
 * and, for each language's clip, the seconds at which its words are said.
 */

import { loadOutlines, shapesFor } from './letter3d.js';
import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** One hump: 0 at `from`, 1 half-way, 0 again `long` seconds later. */
const hump = (t, from, long) => { const u = (t - from) / long; return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u); };
/** Something that pops: 0, a little over 1, then 1. */
const pop = (t, from, long = 0.3) => { const u = clamp01((t - from) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.22 * Math.sin(Math.PI * u)); };
/** A number between 0 and 1 that is always the same for the same `i`. */
const rnd = (i, salt = 0) => { const n = Math.sin(i * 127.1 + salt * 311.7 + 0.37) * 43758.5453; return n - Math.floor(n); };
const lerp = (a, b, k) => a + (b - a) * k;
const ball = (r, across = 14, down = 10) => new THREE.SphereGeometry(r, across, down);

/** The language the class is hearing: the folder of the clip being played, or else the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}
function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}
const quiet = (mesh, cast = false) => { mesh.userData.castShadow = cast; mesh.userData.receiveShadow = false; return mesh; };
/** One mesh of many plain colours. */
const solid = (parts, shadow = true) => quiet(new THREE.Mesh(mergeParts(parts), flatMaterial()), shadow);
/** The same, in bright colours the picture's tone does not wash out. */
let brightStuff = null;
function bright(parts, shadow = true) {
  brightStuff ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0, side: THREE.DoubleSide, toneMapped: false });
  return quiet(new THREE.Mesh(mergeParts(parts), brightStuff), shadow);
}

/* ------------------------------------------------- the picture's points -- */

const F = 437, MID = 640, LEVEL = 360, EYE = 1.25;
/** The place in the room that is seen at point (x, y) of the picture, `d` metres off. */
const at = (x, y, d) => new THREE.Vector3(((x - MID) / F) * d, EYE - ((y - LEVEL) / F) * d, -d);
/** The turn that makes a thing at `x` of the picture face the child. */
const facing = (x) => -Math.atan2(x - MID, F);
/** How long `n` points of the picture are, `d` metres off. */
const len = (n, d) => (n / F) * d;

/** The stand: a front step for the line, a back step for the rocket. */
const FRONT = { top: 0.62, from: 1.66, to: 2.5, half: 2.25 };
const BACK = { top: 0.915, from: 2.5, to: 3.15, half: 2.6 };
/** The row: where each number's middle is, how tall it is, and how far off. */
const ROW = { d: 1.9, base: 504, high: 90 };
const rowX = (n) => (n === 10 ? 1053 : 160 + 87 * n);
/** The arrow, on the front of the stand. */
const ARROW = { y: 551, d: FRONT.from - 0.012, thick: 26, head: 53, long: 48 };
const UP_TAIL = rowX(1) - 40, BACK_TAIL = rowX(10) + 62;
const upTip = (n) => rowX(n) + (n === 10 ? 66 : 46);
/** Counting back, the tip stands under the number itself. */
const backTip = (n) => rowX(n) - (n === 10 ? 34 : 14);
/** The number being said, and its Hindi name (the line its letters hang on and stand on). */
const HERO = { x: 440, base: 292, high: 236, d: 2.45 };
const HINDI = { x: 440, base: 391, tall: 52, d: 2.45 };
const PAD = { x: 868, y: 411, d: 2.8, tall: 306, high: 18 };

/** Each number has one colour, wherever it stands. */
const INKS = ['#e5352b', '#2c9a3c', '#1b66d2', '#f07810', '#7d36c0', '#0a9088', '#dc2f78', '#1b66d2', '#2c9a3c', '#7d36c0', '#e5352b'];
const NAMES = ['शून्य', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ', 'दस'];
const GREEN = '#25a35a', ORANGE = '#ff7a12', TITLE = '#1b66d2';

/* ------------------------------------------------------------- writing -- */

/**
 * A word or number in solid letters, one unit tall, standing on y = 0 with its
 * middle at x = 0. Each letter is set by its own edges, `gap` apart, so the 1
 * and the 0 of ten stand together as one number.
 */
function solidText(font, text, { gap = 0.075, depth = 0.07 } = {}) {
  const shapes = [];
  let pen = 0;
  for (const char of [...text]) {
    const made = shapesFor(font.glyphs[char], font.unitsPerEm);
    const xs = made.flatMap((s) => s.getPoints(8).map((p) => p.x));
    const left = Math.min(...xs), right = Math.max(...xs);
    shapes.push(...shapesFor(font.glyphs[char], font.unitsPerEm, (pen - left) * font.unitsPerEm));
    pen += right - left + gap;
  }
  const g = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.016, bevelSegments: 2, curveSegments: 6 });
  g.computeBoundingBox();
  const b = g.boundingBox, k = 1 / (b.max.y - b.min.y);
  g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  g.scale(k, k, k);
  return g;
}

let hindiFace = null;
function loadHindi() {
  hindiFace ??= new FontFace('CountHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch(() => {});
  return hindiFace;
}
/** A line of Hindi set by the browser itself. `tall` is a letter's body in metres; the mesh's own point is the middle of the line it stands on. */
function hindiLine(text, tall, color) {
  const SIZE = 130, PADDING = 40, HIGH = 250, FOOT = 170;
  const canvas = document.createElement('canvas');
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false })));
  mesh.visible = false;
  mesh.renderOrder = 3;
  loadHindi().then(() => {
    const ctx = canvas.getContext('2d'), font = `${SIZE}px "CountHindi", sans-serif`;
    ctx.font = font;
    canvas.width = Math.ceil(ctx.measureText(text).width + PADDING * 2);
    canvas.height = HIGH;
    ctx.font = font;
    ctx.fillStyle = ctx.strokeStyle = color;
    ctx.lineWidth = 3; ctx.lineJoin = 'round';
    ctx.fillText(text, PADDING, FOOT);
    ctx.strokeText(text, PADDING, FOOT);
    map.needsUpdate = true;
    const metre = tall / (SIZE * 0.62);
    mesh.geometry.translate(0, FOOT / HIGH - 0.5, 0);
    mesh.userData.size = [canvas.width * metre, HIGH * metre];
  });
  return mesh;
}

/* --------------------------------------------------------- soft pictures -- */

let dotMap = null;
function softDot() {
  if (dotMap) return dotMap;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d'), g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,0.85)'); g.addColorStop(0.8, 'rgba(255,255,255,0.3)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  dotMap = new THREE.CanvasTexture(canvas);
  return dotMap;
}
/** A round spot with a clean edge. */
let spotMap = null;
function spot() {
  if (spotMap) return spotMap;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(32, 32, 29, 0, Math.PI * 2); ctx.fill();
  spotMap = new THREE.CanvasTexture(canvas);
  return spotMap;
}
function sprite(color, map = softDot()) {
  const s = quiet(new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, fog: false, toneMapped: false })));
  s.visible = false;
  return s;
}

/* ------------------------------------------------------------ the things -- */

function roundedRect(w, h, r) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}

/** The rocket, one unit tall, standing on its fins at y = 0, its window to the front. */
function rocket() {
  const V = (r, y) => new THREE.Vector2(r, y);
  const lathe = (list) => new THREE.LatheGeometry(list.map(([r, y]) => V(r, y)), 24);
  const O = place(0, 0, 0), parts = [
    { geometry: lathe([[0.001, 0.1], [0.115, 0.1], [0.15, 0.16], [0.182, 0.27], [0.195, 0.42], [0.19, 0.56], [0.17, 0.7]]), matrix: O, color: '#f4f1ea' },
    { geometry: lathe([[0.171, 0.695], [0.14, 0.81], [0.09, 0.91], [0.035, 0.975], [0.001, 0.985]]), matrix: O, color: '#e5352b' },
    { geometry: ball(0.026, 10, 8), matrix: place(0, 0.985, 0), color: '#ffc52e' },
    { geometry: lathe([[0.186, 0.255], [0.19, 0.26], [0.197, 0.31], [0.192, 0.315]]), matrix: O, color: '#ffc52e' },
    { geometry: lathe([[0.075, 0.105], [0.11, 0.035], [0.095, 0.035]]), matrix: O, color: '#5b6470' },
  ];
  const fin = new THREE.Shape();
  fin.moveTo(0.13, 0.35); fin.bezierCurveTo(0.24, 0.31, 0.32, 0.2, 0.315, 0.012); fin.quadraticCurveTo(0.31, -0.004, 0.285, 0.008); fin.quadraticCurveTo(0.21, 0.09, 0.12, 0.12); fin.closePath();
  for (const ry of [0, Math.PI, -Math.PI / 2, Math.PI / 2]) {
    const g = new THREE.ExtrudeGeometry(fin, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 1, curveSegments: 6 });
    g.translate(0, 0, -0.015);
    parts.push({ geometry: g, matrix: place(0, 0, 0, { ry }), color: '#e5352b' });
  }
  // The window and the smiling child who looks out of it.
  const y = 0.53, z = 0.196, disc = (r, x, dy, dz, color, sy = 1, rx = 0) => ({ geometry: new THREE.CylinderGeometry(r, r, 0.006, 20), matrix: new THREE.Matrix4().multiplyMatrices(place(x, y + dy, z + dz, { sy, rz: rx }), place(0, 0, 0, { rx: Math.PI / 2 })), color });
  parts.push({ geometry: new THREE.TorusGeometry(0.114, 0.02, 8, 26), matrix: place(0, y, z), color: '#1b66d2' }, disc(0.112, 0, 0, -0.002, '#bfe6ff'));
  parts.push(
    disc(0.082, 0, 0.004, 0.003, '#2a1710'), disc(0.074, 0, -0.012, 0.007, '#d99c6c', 1.02), disc(0.052, 0, 0.055, 0.0105, '#2a1710', 0.42),
    disc(0.011, -0.029, -0.004, 0.012, '#2b1a10', 1.3), disc(0.011, 0.029, -0.004, 0.012, '#2b1a10', 1.3),
    disc(0.004, -0.026, 0.001, 0.0165, '#ffffff'), disc(0.004, 0.032, 0.001, 0.0165, '#ffffff'),
    disc(0.012, -0.05, -0.03, 0.012, '#ee9a86'), disc(0.012, 0.05, -0.03, 0.012, '#ee9a86'),
    { geometry: new THREE.TorusGeometry(0.026, 0.0055, 5, 14, Math.PI), matrix: place(0, y - 0.028, z + 0.015, { rz: Math.PI }), color: '#8c2f22' },
  );
  const root = new THREE.Group();
  // Flattened front to back: whole on its narrow step, and the same from the seat.
  root.add(bright(parts));
  // The fire under it: two cones and nothing until "Blast off!".
  const cone = (r, h) => { const g = new THREE.SphereGeometry(1, 14, 10); const p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const v = p.getY(i); const s = v < 0 ? 1 + v * 0.75 : 1; p.setXYZ(i, p.getX(i) * r * s, v * (v < 0 ? h : h * 0.12), p.getZ(i) * r * s); } return g; };
  const fire = new THREE.Group();
  for (const [r, h, c] of [[0.1, 0.36, '#ff7a12'], [0.066, 0.25, '#ffc21a'], [0.036, 0.14, '#fff3c0']]) {
    const m = quiet(new THREE.Mesh(cone(r, h), new THREE.MeshBasicMaterial({ color: c, fog: false, toneMapped: false })));
    m.position.z = r === 0.1 ? 0 : r === 0.066 ? 0.05 : 0.09;
    fire.add(m);
  }
  fire.position.y = 0.05;
  root.add(fire);
  return { root, fire };
}

/** The tower beside it: a red lattice and two arms that swing away. One unit tall. */
function tower() {
  const parts = [], w = 0.085, red = '#d8483c';
  for (const x of [-w, w]) for (const z of [-w, w]) parts.push(rod([x, 0, z], [x, 0.98, z], 0.011, red, 6));
  for (let i = 0; i <= 7; i += 1) {
    const y = 0.02 + (i / 7) * 0.96, up = y + 0.96 / 7;
    parts.push(rod([-w, y, w], [w, y, w], 0.008, red, 5));
    if (i < 7) parts.push(rod([i % 2 ? w : -w, y, w], [i % 2 ? -w : w, up, w], 0.007, red, 5));
  }
  parts.push({ geometry: new THREE.BoxGeometry(0.22, 0.03, 0.2), matrix: place(0, 0.99, 0), color: '#f4f1ea' }, { geometry: ball(0.026, 10, 8), matrix: place(0, 1.03, 0), color: '#ffc52e' });
  const root = new THREE.Group();
  root.add(bright(parts));
  const arms = [0.45, 0.68].map((y) => {
    const arm = bright([{ geometry: new THREE.BoxGeometry(0.2, 0.034, 0.05), matrix: place(-0.1, 0, 0), color: '#ffc52e' }, { geometry: ball(0.03, 10, 8), matrix: place(-0.2, 0, 0), color: '#e5352b' }], false);
    arm.position.set(-w, y, 0.02);
    root.add(arm);
    return arm;
  });
  return { root, arms };
}

/** One mango, one unit tall. */
function mangoShape() {
  const g = ball(0.5, 20, 16), p = g.getAttribute('position'), colour = new Float32Array(p.count * 3);
  const c = new THREE.Color(), low = new THREE.Color('#f5a405'), high = new THREE.Color('#d8361c');
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), fat = 0.86 - 0.16 * y;
    c.copy(low).lerp(high, clamp01(0.12 + y * 0.95 + x * 1.1));
    p.setXYZ(i, x * fat - 0.22 * (y - 0.1) * (y - 0.1) + 0.04, y, z * fat * 0.86);
    c.toArray(colour, i * 3);
  }
  g.computeVertexNormals();
  g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  return g;
}
const stalk = () => {
  const leaf = new THREE.Shape();
  leaf.moveTo(0, 0); leaf.quadraticCurveTo(0.12, 0.11, 0.3, 0.02); leaf.quadraticCurveTo(0.14, -0.07, 0, 0);
  return [rod([0, 0.47, 0], [0.02, 0.58, 0], 0.018, '#7a5526', 6), { geometry: new THREE.ExtrudeGeometry(leaf, { depth: 0.012, bevelEnabled: false, curveSegments: 6 }), matrix: place(0.015, 0.55, 0, { rz: 0.35 }), color: '#3fa044' }];
};

/** A woven picture for the basket and the nest. */
function weave(a, b, line, rough) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = a; ctx.fillRect(0, 0, 512, 128);
  if (rough) {
    for (let i = 0; i < 420; i += 1) {
      const x = rnd(i, 1) * 512, y = rnd(i, 2) * 128;
      ctx.strokeStyle = [b, line, a, '#c39a66'][i % 4]; ctx.lineWidth = 2 + rnd(i, 3) * 3;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 40 + rnd(i, 4) * 50, y + (rnd(i, 5) - 0.5) * 34); ctx.stroke();
    }
  } else {
    for (let r = 0; r < 6; r += 1) for (let i = 0; i < 24; i += 1) {
      const x = i * 21.333 + (r % 2 ? 10.67 : 0), y = r * 21.333;
      ctx.fillStyle = b; ctx.beginPath(); ctx.ellipse(x, y + 10.6, 10, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = line; ctx.lineWidth = 1.6; ctx.stroke();
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping; map.repeat.set(2, 1);
  map.anisotropy = 4;
  return map;
}
/** An open bowl, one unit wide across its rim, its foot at y = 0. */
function bowl(map, high, rim, inside) {
  const list = [[0.0, 0.01], [0.25, 0.0], [0.32, 0.03], [0.42, high * 0.45], [0.49, high]].map(([r, y]) => new THREE.Vector2(r, y));
  const root = new THREE.Group();
  const out = quiet(new THREE.Mesh(new THREE.LatheGeometry(list, 36), new THREE.MeshStandardMaterial({ map, roughness: 0.9, side: THREE.FrontSide })), true);
  const inn = quiet(new THREE.Mesh(new THREE.LatheGeometry(list.map((v) => new THREE.Vector2(v.x * 0.965, v.y + 0.012)), 36), new THREE.MeshStandardMaterial({ map, color: inside, roughness: 0.95, side: THREE.BackSide })));
  const edge = solid([{ geometry: new THREE.TorusGeometry(0.485, 0.026, 8, 36), matrix: place(0, high, 0, { rx: Math.PI / 2 }), color: rim }]);
  root.add(out, inn, edge);
  return root;
}

/** A bird sitting and facing the child, one unit tall. */
function bird() {
  const red = '#f0503c', deep = '#c9331f', parts = [
    { geometry: ball(0.3, 18, 14), matrix: place(0, 0.32, 0, { sy: 1.05, sz: 0.95 }), color: red },
    { geometry: ball(0.215, 20, 16), matrix: place(0, 0.31, 0.15, { sy: 1.05, sz: 0.85 }), color: '#ffe2b0' },
    { geometry: ball(0.25, 18, 14), matrix: place(0, 0.72, 0.03), color: red },
    { geometry: new THREE.ConeGeometry(0.065, 0.14, 10), matrix: place(0, 0.68, 0.32, { rx: Math.PI / 2 }), color: '#ffb21a' },
    { geometry: new THREE.ConeGeometry(0.035, 0.16, 6), matrix: place(-0.03, 1.0, 0.0, { rz: 0.35 }), color: deep },
    { geometry: new THREE.ConeGeometry(0.035, 0.18, 6), matrix: place(0.03, 1.01, 0.0, { rz: -0.25 }), color: deep },
    { geometry: ball(0.16, 10, 8), matrix: place(0, 0.24, -0.32, { sx: 0.7, sy: 0.35, sz: 1.5, rx: 0.4 }), color: deep },
  ];
  for (const s of [-1, 1]) {
    parts.push(
      { geometry: ball(0.068, 12, 10), matrix: place(s * 0.105, 0.77, 0.225, { sz: 0.5 }), color: '#ffffff' },
      { geometry: ball(0.044, 10, 8), matrix: place(s * 0.1, 0.768, 0.252, { sz: 0.5 }), color: '#2b1a10' },
      { geometry: ball(0.014, 6, 5), matrix: place(s * 0.1 + 0.014, 0.785, 0.275), color: '#ffffff' },
      { geometry: ball(0.04, 8, 6), matrix: place(s * 0.18, 0.68, 0.18, { sz: 0.4 }), color: '#ff9c86' },
    );
  }
  const root = new THREE.Group();
  root.add(bright(parts));
  const wings = [-1, 1].map((s) => {
    const w = bright([
      { geometry: ball(0.2, 12, 8), matrix: place(s * 0.07, -0.15, 0, { sx: 0.42, sy: 1.05, sz: 0.75 }), color: deep },
      { geometry: ball(0.12, 10, 6), matrix: place(s * 0.09, -0.29, -0.02, { sx: 0.35, sy: 1.0, sz: 0.65 }), color: '#8f2417' },
    ]);
    w.position.set(s * 0.25, 0.5, 0);
    root.add(w);
    return w;
  });
  return { root, wings };
}

/* --------------------------------------------------------------- the play -- */

AFRAME.registerComponent('countdownplay', {
  schema: {
    /** JSON: each step's act, its numbers and its seconds (tools/build/countdown.js). */
    plan: { type: 'string', default: '{}' },
  },

  init() {
    this.plan = JSON.parse(this.data.plan || '{}');
    const root = this.root = new THREE.Group();
    this.el.setObject3D('mesh', root);
    // Everything here is told in places of the room, not from where the entity stands.
    root.position.copy(this.el.object3D.position).multiplyScalar(-1);

    // The stand: two long low steps, and the groove the arrow runs in.
    const slab = ({ top, from, to, half }) => {
      const cut = (grow, high) => { const g = new THREE.ExtrudeGeometry(roundedRect(half * 2 + grow, to - from + grow, 0.12), { depth: high, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-Math.PI / 2); return g; };
      const z = -(from + to) / 2;
      return [{ geometry: cut(0, top - 0.035), matrix: place(0, 0, z), color: '#efae72' }, { geometry: cut(0.02, 0.035), matrix: place(0, top - 0.035, z), color: '#fff3e0' }];
    };
    const stand = solid([...slab(FRONT), ...slab(BACK)], false);
    stand.userData.receiveShadow = true;
    root.add(stand);

    // The groove, the arrow and its head.
    const d = ARROW.d, px = (n) => len(n, d);
    this.groove = solid([{ geometry: new THREE.ExtrudeGeometry(roundedRect(px(rowX(10) - rowX(0) + 150), px(34), px(17)), { depth: 0.002, bevelEnabled: false, curveSegments: 6 }), matrix: place(at((rowX(0) + rowX(10)) / 2 + 5, 0, d).x, at(0, ARROW.y, d).y, -d), color: '#fff3e0' }], false);
    this.inkArrow = new THREE.MeshBasicMaterial({ color: GREEN, fog: false, toneMapped: false });
    this.shaft = quiet(new THREE.Mesh(new THREE.BoxGeometry(1, px(ARROW.thick), 0.02), this.inkArrow));
    const tip = new THREE.Shape();
    tip.moveTo(0, 0); tip.lineTo(-px(ARROW.long), px(ARROW.head / 2)); tip.lineTo(-px(ARROW.long), -px(ARROW.head / 2)); tip.closePath();
    const hg = new THREE.ExtrudeGeometry(tip, { depth: 0.02, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.004, bevelSegments: 1 });
    hg.translate(0, 0, -0.01);
    this.inkArrow.side = THREE.DoubleSide;
    this.head = quiet(new THREE.Mesh(hg, this.inkArrow));
    root.add(this.groove, this.shaft, this.head);

    // The rocket, its pad and its tower.
    this.unit = len(PAD.tall, PAD.d);
    this.rocket = rocket();
    
    this.tower = tower();
    this.tower.root.scale.set(this.unit * 1.02, this.unit * 1.02, this.unit * 0.6);
    this.tower.root.rotation.y = facing(1014) * 0.5;
    this.tower.root.position.copy(at(1014, PAD.y, PAD.d + 0.05));
    this.pad = bright([
      { geometry: new THREE.CylinderGeometry(0.7, 0.74, 0.11, 36), matrix: place(0, 0.055, 0, { sz: 0.4 }), color: '#8ba2b8' },
      { geometry: new THREE.CylinderGeometry(0.705, 0.705, 0.03, 36), matrix: place(0, 0.105, 0, { sz: 0.4 }), color: '#ffc52e' },
      { geometry: new THREE.CylinderGeometry(0.66, 0.66, 0.012, 36), matrix: place(0, 0.118, 0, { sz: 0.38 }), color: '#a9bccd' },
    ]);
    this.pad.userData.receiveShadow = true;
    this.pad.position.copy(at(PAD.x, PAD.y, PAD.d));
    root.add(this.rocket.root, this.tower.root, this.pad);

    // The basket and its mangoes; the nest and its birds.
    this.basket = bowl(weave('#b9772f', '#e2aa58', '#8c5a20', false), 0.27, '#c98a3c', '#b98a55');
    const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, toneMapped: false });
    const shape = mangoShape(), leaf = mergeParts(stalk());
    this.mangoes = [0, 1, 2].map(() => { const g = new THREE.Group(); g.add(quiet(new THREE.Mesh(shape, skin), true), quiet(new THREE.Mesh(leaf, flatMaterial()))); root.add(g); return g; });
    this.nest = bowl(weave('#7a5327', '#96683a', '#523515', true), 0.25, '#7a5327', '#8d6a44');
    this.branch = solid([
      { geometry: new THREE.CylinderGeometry(0.17, 0.24, 0.2, 18), matrix: place(0, 0.1, 0), color: '#8a5f38', shade: [0.8, 1.05] },
      { geometry: new THREE.CylinderGeometry(0.155, 0.155, 0.012, 18), matrix: place(0, 0.202, 0), color: '#e0b980' },
    ]);
    this.birds = [bird(), bird()];
    root.add(this.basket, this.nest, this.branch, ...this.birds.map((b) => b.root));

    // Smoke, and the bright dots of a cheer.
    this.smoke = Array.from({ length: 26 }, () => sprite('#ffffff'));
    this.dots = Array.from({ length: 22 }, (_, i) => sprite(INKS[i % 7], spot()));
    root.add(...this.smoke, ...this.dots);

    this.words = NAMES.map((text, n) => hindiLine(text, len(HINDI.tall, HINDI.d), INKS[n]));
    this.titleHindi = hindiLine('उल्टी गिनती', len(HINDI.tall, HINDI.d), TITLE);
    root.add(...this.words, this.titleHindi);

    this.ready = false;
    loadOutlines().then((font) => {
      if (this.left) return;
      const stuff = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, emissive: c, emissiveIntensity: 0.12, toneMapped: false });
      this.row = []; this.big = [];
      for (let n = 0; n <= 10; n += 1) {
        const g = solidText(font, String(n)), m = stuff(INKS[n]);
        // Far to the side the 1 of ten shows its thick edge: in the row its figures stand a little further apart.
        this.row.push(quiet(new THREE.Mesh(n === 10 ? solidText(font, '10', { gap: 0.17, depth: 0.04 }) : g, m), true));
        this.big.push(quiet(new THREE.Mesh(n === 10 ? solidText(font, '10', { gap: 0.115 }) : g, m)));
      }
      this.title = quiet(new THREE.Mesh(solidText(font, 'COUNTDOWN', { gap: 0.17, depth: 0.04 }), stuff(TITLE)));
      root.add(...this.row, ...this.big, this.title);
      this.ready = true;
    }).catch((e) => console.warn('[countdownplay]', e));
  },

  tick() {
    if (!this.ready || !showing(this.el)) return;
    const steps = this.plan.steps ?? [];
    const step = steps[Math.max(0, Math.min(steps.length - 1, stepNumber() - 1))] ?? { act: 'hello' };
    // Everything put away; the act then brings out what it needs.
    for (const m of [...this.row, ...this.big, ...this.words, ...this.smoke, ...this.dots, ...this.mangoes, this.title, this.titleHindi, this.shaft, this.head, this.groove, this.basket, this.nest, this.branch, this.pad, this.tower.root, this.rocket.root, this.rocket.fire, ...this.birds.map((b) => b.root)]) m.visible = false;
    this[step.act](stepSeconds(), step.at?.[spoken()] ?? step.at?.en ?? [], step);
  },

  /* ---------------------------------------------------- the pieces of an act -- */

  /** Stand a number (or the title) with its foot's middle at a point of the picture, `high` points tall. */
  stand(m, x, base, high, d) {
    if (high < 1) return;
    m.visible = true;
    m.position.copy(at(x, base, d));
    m.scale.setScalar(len(high, d));
  },
  /** A number in its place in the row: `k` its size, `up` how high it hops, in points. */
  inRow(n, k = 1, up = 0) { this.stand(this.row[n], rowX(n), ROW.base - up, ROW.high * k, ROW.d); },
  /** The number that is being said, big, and its Hindi name. */
  hero(n, k = 1, hop = 0, name = k) {
    this.stand(this.big[n], HERO.x, HERO.base - 16 * hop, HERO.high * k * (1 + 0.05 * hop), HERO.d);
    this.write(this.words[n], HINDI.x, HINDI.base, name);
  },
  write(m, x, y, k) {
    if (!m.userData.size || k < 0.02) return;
    m.visible = true;
    m.position.copy(at(x, y, HINDI.d));
    m.scale.set(m.userData.size[0] * k, m.userData.size[1] * k, 1);
  },
  /** The arrow along the line, from its tail to its tip, in points of the picture. */
  arrow(tail, tip, color) {
    this.groove.visible = true;
    const way = Math.sign(tip - tail), far = Math.abs(tip - tail);
    if (far < 4) return;
    const d = ARROW.d, k = Math.min(1, far / (ARROW.long + 14));
    this.inkArrow.color.set(color);
    this.head.visible = this.shaft.visible = true;
    this.head.position.copy(at(tip, ARROW.y, d));
    this.head.scale.set(way * k, k, 1);
    const end = tip - way * (ARROW.long - 3) * k;
    this.shaft.position.copy(at((tail + end) / 2, ARROW.y, d));
    this.shaft.scale.set(Math.max(0.001, len(Math.abs(end - tail), d)), k, 1);
  },
  /** The rocket's place. `shake` in points; `away` how the arms of the tower have swung. */
  site({ rocket: here = true, bump = 0, shake = 0, away = 0, fire = 0, t = 0 } = {}) {
    this.pad.visible = this.tower.root.visible = true;
    this.pad.scale.set(1 + 0.07 * bump, 1 + 0.5 * bump, 1);
    this.tower.arms.forEach((arm) => { arm.rotation.y = -1.35 * away; });
    if (!here) return;
    const r = this.rocket.root;
    r.visible = true;
    r.position.copy(at(PAD.x + shake * Math.sin(t * 47), PAD.y - PAD.high, PAD.d));
    r.rotation.set(0, facing(PAD.x) * 0.5, 0);
    this.size(this.unit);
    this.burn(fire, t);
  },
  /** The rocket and its fire, flat front to back so that it stands whole on its step. */
  size(k) { this.rocket.root.scale.set(k, k, k * 0.55); },
  burn(k, t) {
    const f = this.rocket.fire;
    f.visible = k > 0.02;
    if (f.visible) f.scale.set(0.8 + 0.2 * k + 0.05 * Math.sin(t * 31), k * (1 + 0.12 * Math.sin(t * 43)), 0.9);
  },
  /** The rocket in the air, `s` seconds after it left: up slowly at first, then away and smaller, until it is out over the top. */
  fly(s, t, long = 7.4) {
    const u = clamp01(s / long), r = this.rocket.root;
    if (u >= 1) return;
    const climb = u * u * (1.5 - 0.5 * u), far = ramp(u, 0.08, 0.72);
    const d = lerp(PAD.d, 7.5, far), tall = lerp(PAD.tall, 118, far);
    r.visible = true;
    r.position.copy(at(PAD.x + 14 * Math.sin(u * 5), PAD.y - PAD.high - climb * (PAD.y + 130), d));
    this.size(len(tall, d));
    r.rotation.set(0, facing(PAD.x) * 0.5, -0.05 * Math.sin(u * 5));
    this.burn(1, t);
  },
  /** Smoke rolling out over the pad from second `from`; it has gone by `to`. */
  puff(t, from, to) {
    this.smoke.forEach((s, i) => {
      const born = from + (i / this.smoke.length) * 2.4, age = t - born;
      if (age < 0) return;
      const u = clamp01(age / (to - born)), side = (i % 2 ? 1 : -1) * (0.05 + 0.95 * rnd(i, 2)), out = 1 - (1 - u) ** 3;
      const size = 40 + 95 * out * (0.6 + 0.4 * rnd(i, 3));
      s.visible = u < 1;
      s.position.copy(at(PAD.x + side * 165 * out, PAD.y - 18 - 26 * rnd(i, 4) * (1 + out), PAD.d - 0.25 - 0.1 * rnd(i, 5)));
      s.scale.setScalar(len(size, PAD.d));
      s.material.opacity = Math.min(1, age * 5) * 0.92 * (1 - u ** 2);
    });
  },
  /** Bright dots that rain down over the whole picture. */
  cheer(t, from) {
    this.dots.forEach((s, i) => {
      const u = (t - from - rnd(i, 7) * 1.4) / 2.4;
      if (u <= 0 || u >= 1) return;
      s.visible = true;
      s.position.copy(at(120 + 1040 * ((i * 0.618) % 1) + 20 * Math.sin(u * 9 + i), 20 + 370 * u, 8));
      s.scale.setScalar(len(15 + 8 * rnd(i, 8), 8));
      s.material.opacity = Math.min(1, 4 * (1 - u), 6 * u);
    });
  },
  /** Which of these seconds has come last (-1: none yet). */
  last(t, when) { let i = -1; when.forEach((s, j) => { if (t >= s) i = j; }); return i; },

  /* ---------------------------------------------------------------- the acts -- */

  /** The title, the rocket getting ready, and the ten numbers peeping in. */
  hello(t, [rocketSaid = 1.6, ready = 2.3]) {
    const k = pop(t, 0.1, 0.4);
    this.stand(this.title, 452, 236, 66 * k, HERO.d);
    this.write(this.titleHindi, 452, 336, k);
    this.groove.visible = true;
    const gone = ramp(t, 5.3, 5.8);
    for (let n = 1; n <= 10; n += 1) this.inRow(n, pop(t, 0.2 + n * 0.09, 0.35) * (1 - gone), 14 * hump(t, ready + 0.4 + n * 0.12, 0.45));
    this.site({ away: ramp(t, ready, ready + 0.7), shake: 2.2 * hump(t, ready, 1.6), t });
    const r = this.rocket.root;
    r.position.y += len(16, PAD.d) * (hump(t, rocketSaid, 0.4) + 0.7 * hump(t, rocketSaid + 0.42, 0.35));
  },

  /** One, two … ten: each comes up big, and stands in the row; the green arrow grows to it from left to right. */
  up(t, when) {
    const i = this.last(t, when), n = i + 1;
    for (let k = 1; k <= n; k += 1) this.inRow(k, pop(t, when[k - 1], 0.28), 12 * hump(t, when[9] + 0.9 + k * 0.1, 0.45));
    if (n) this.hero(n, 0.75 + 0.25 * pop(t, when[i], 0.2), hump(t, when[9] + 0.05, 0.5), 1);
    const from = n < 2 ? UP_TAIL : upTip(n - 1);
    this.arrow(UP_TAIL, n ? lerp(from, upTip(n), ramp(t, when[i], when[i] + 0.2)) : UP_TAIL, GREEN);
    this.site({ away: 1, t });
  },

  /** "Let us count back from ten!": the arrow turns round; it runs once from ten to the empty place of zero, then waits under ten. */
  back(t, [turn = 0.5, ten = 1.2]) {
    const run = ten + 0.55, end = run + 1.7, home = 4.5;
    for (let n = 1; n <= 10; n += 1) {
      const pass = run + (1.7 * (10 - n)) / 10;
      this.inRow(n, 1, n === 10 ? 24 * (hump(t, ten, 0.42) + hump(t, ten + 0.42, 0.4)) : 16 * hump(t, pass, 0.4));
    }
    this.hero(10, 1 - ramp(t, 4.9, 5.2), hump(t, ten, 0.42) + hump(t, ten + 0.42, 0.4));
    if (t < turn + 0.25) this.arrow(UP_TAIL + (upTip(10) - UP_TAIL - 4) * ramp(t, turn - 0.2, turn + 0.25), upTip(10), GREEN);
    else {
      const out = lerp(backTip(10), backTip(0), clamp01((t - run) / (end - run)));
      this.arrow(BACK_TAIL, t < turn + 0.5 ? lerp(BACK_TAIL, backTip(10), ramp(t, turn + 0.25, turn + 0.5)) : lerp(out, backTip(10), ramp(t, home, home + 0.5)), ORANGE);
    }
    this.site({ away: 1, t });
  },

  /**
   * Counting back, a number of the row: it hops as it is said (`said`) and
   * leaves when the next one is (`next`; not at all in this step if there is none).
   */
  counted(n, t, said, next = 1e9) {
    const k = ramp(t, next, next + 0.22);
    if (k < 1) this.inRow(n, 1 - k, 13 * hump(t, said - 0.05, 0.42) + 8 * k);
  },

  /** Ten, nine, eight …: the number hops in the row and stands big; the orange arrow comes to it from right to left; the one before it leaves. */
  count(t, when, { numbers }) {
    const first = numbers[0], least = numbers[numbers.length - 1], i = this.last(t, when);
    for (let n = 1; n < least; n += 1) this.inRow(n);
    // The number the step before ended on is still there until this step's first is said.
    if (first < 10) this.counted(first + 1, t, -9, when[0]);
    numbers.forEach((n, j) => this.counted(n, t, when[j], when[j + 1]));
    if (i >= 0) this.hero(numbers[i], 0.75 + 0.25 * pop(t, when[i], 0.2), 0, 1);
    else if (first < 10) this.hero(first + 1);
    const was = backTip(i > 0 ? numbers[i - 1] : Math.min(10, first + 1));
    this.arrow(BACK_TAIL, i < 0 ? was : lerp(was, backTip(numbers[i]), ramp(t, when[i], when[i] + 0.2)), ORANGE);
    this.site({ away: 1, t });
  },

  /** Zero! The arrow comes to the end, a nought stands there, fire, smoke, and up it goes. */
  blast(t, [zero = 0.4, fire = 1.2, up = 2.4]) {
    this.hero(1, 1 - ramp(t, zero - 0.16, zero));
    this.hero(0, pop(t, zero - 0.05, 0.28), hump(t, zero + 0.3, 0.4));
    this.counted(1, t, -9, zero);
    this.inRow(0, pop(t, zero, 0.3));
    this.arrow(BACK_TAIL, lerp(backTip(1), backTip(0), ramp(t, zero, zero + 0.25)), ORANGE);
    const gone = t > up;
    this.site({ rocket: !gone, away: 1, shake: 3 * ramp(t, fire, fire + 0.3), fire: ramp(t, fire, fire + 0.35), t });
    if (gone) this.fly(t - up, t);
    this.puff(t, fire, up + 5.2);
  },

  /** Where is it? A small rocket goes by, high up; the pad is empty; the nought hops as it is said. */
  gone(t, [sky = 1.75, now = 3.5, zero = 3.95, means = 5.5]) {
    this.inRow(0, 1, 18 * (hump(t, zero, 0.45) + hump(t, means, 0.45)));
    this.hero(0, 1, hump(t, zero, 0.5) + hump(t, means, 0.5) + 0.6 * hump(t, means + 1.6, 0.5));
    this.arrow(BACK_TAIL, backTip(0), ORANGE);
    // The empty pad swells as it is said that nothing stands on it.
    this.site({ rocket: false, away: 1, bump: hump(t, zero, 0.6) + 0.8 * hump(t, zero + 0.7, 0.5) + 0.8 * hump(t, means + 0.3, 0.6) });
    const u = (t - sky + 0.25) / (now - sky + 0.35);
    if (u > 0 && u < 1) {
      const r = this.rocket.root, d = 6;
      r.visible = true;
      r.position.copy(at(lerp(690, 1010, u), lerp(190, -110, u * u * 0.4 + u * 0.6), d));
      this.size(len(104, d));
      r.rotation.set(0, facing(900), -0.72);
      this.burn(1, t);
    }
  },

  /* The basket stands on the front step, tipped a little to show its inside. */
  tray(thing, wide, tip, k, x = 850, y = 497, d = 2.1) {
    if (k < 0.02) return;
    thing.visible = true;
    thing.position.copy(at(x, y - 190 * Math.max(0, tip - 0.4), d));
    thing.scale.set(len(wide, d) * k, len(wide, d) * k, len(wide, d) * 0.62 * k);
    thing.rotation.set(tip, 0, 0);
  },
  mango(i, x, y, tall = 158, spin = 0, d = 2.1) {
    const m = this.mangoes[i];
    m.visible = true;
    m.position.copy(at(x, y, d));
    m.scale.setScalar(len(tall, d));
    m.rotation.set(0, 0, [0.22, -0.04, -0.2][i] + spin);
  },

  /** Three mangoes; each leaps up as it is counted. */
  mangoes3(t, [look = 0.7, one = 3.1, two = 3.7, three = 4.1]) {
    const when = [one, two, three], i = this.last(t, when), k = pop(t, 0.05, 0.4);
    this.hero(0, 1 - ramp(t, 0, 0.2));
    this.tray(this.basket, 430, 0.4, k * (1 + 0.04 * hump(t, look, 0.4)));
    when.forEach((s, j) => { if (k > 0.3) this.mango(j, 850 + (j - 1) * 134, 360 - 74 * hump(t, s - 0.1, 0.5) - 26 * hump(t, three + 1.2 + j * 0.22, 0.45), 158 * Math.min(1, k)); });
    if (i >= 0) this.hero(i + 1, 0.75 + 0.25 * pop(t, when[i], 0.2), hump(t, three + 1.2, 0.5), 1);
  },

  /** Out they go, one by one, right out of the picture: two are left, one, none. */
  takeout(t, [two = 2.1, one = 2.4, zero = 3.1, empty = 4.4]) {
    const when = [two, one, zero], i = this.last(t, when);
    this.tray(this.basket, 430, 0.4 + 0.34 * ramp(t, empty - 0.2, empty + 0.3), 1 + 0.05 * hump(t, empty + 0.6, 0.45));
    when.forEach((s, j) => {
      const m = 2 - j, x0 = 850 + (m - 1) * 134, u = (t - (s - 0.34)) / 1.15;
      if (u >= 1) return;
      const k = clamp01(u);
      this.mango(m, lerp(x0, 1400, k), 360 - 250 * 4 * k * (1 - k) * 0.62 + 40 * k, 158, -3.2 * k, lerp(2.1, 1.95, k));
    });
    this.hero(3 - (i + 1), i < 0 ? 1 : 0.75 + 0.25 * pop(t, when[i], 0.2), hump(t, zero + 0.3, 0.45) + hump(t, empty + 0.1, 0.5), 1);
  },

  /** Two birds in a nest; one flies away; the other flies away; none. */
  nest2(t, [two = 0.6, fly1 = 2.6, fly2 = 3.9, zero = 5.1, empty = 6.4]) {
    this.basket.visible = false;
    this.branch.visible = true;
    this.branch.position.copy(at(850, 500, 2.12));
    this.branch.scale.setScalar(1.3);
    this.tray(this.nest, 400, 0.34 + 0.36 * ramp(t, empty - 0.2, empty + 0.3), 1 + 0.05 * hump(t, empty + 0.5, 0.45), 850, 452);
    [fly1, fly2].forEach((go, j) => {
      const b = this.birds[j], side = j ? 1 : -1, s = t - go, u = clamp01(s / 1.7);
      if (u >= 1) return;
      const e = u * u * (3 - 2 * u), x = 850 + side * 99, d = 2.12, flying = s > -0.25;
      const hop = 14 * (hump(t, two + j * 0.25, 0.4)) + 3 * Math.abs(Math.sin(t * 2.2 + j * 1.3));
      b.root.visible = true;
      b.root.position.copy(at(lerp(x, j ? 1420 : 760, e), 404 - hop - 560 * (u * 0.35 + 0.65 * u * u), lerp(d, 2.5, e)));
      b.root.scale.setScalar(len(186, d));
      b.root.rotation.set(0, facing(x) * 0.9 * (1 - u) + side * 0.7 * ramp(u, 0, 0.35), side * -0.18 * ramp(u, 0, 0.4));
      const flap = flying ? 1.35 + 0.85 * Math.sin(t * 26) : 0.12 + 0.18 * hump(t, two + j * 0.25, 0.4);
      b.wings[0].rotation.z = -flap; b.wings[1].rotation.z = flap;
    });
    const left = t < fly1 + 0.5 ? 2 : t < fly2 + 0.55 ? 1 : 0, since = left === 2 ? two : left === 1 ? fly1 + 0.5 : fly2 + 0.55;
    if (left === 2) this.hero(0, 1 - ramp(t, 0, 0.2));
    this.hero(left, left === 2 ? pop(t, Math.max(0.2, two - 0.05), 0.3) : 0.75 + 0.25 * pop(t, since, 0.2), left ? 0 : hump(t, zero, 0.5) + hump(t, empty, 0.5), left === 2 ? undefined : 1);
  },

  /** All of it once more: ten to one go out one by one along the arrow, then zero, and the rocket flies. */
  bye(t, [start = 1.9, zero = 5.5]) {
    const gap = (zero - start) / 10, i = Math.min(10, Math.floor((t - start) / gap));
    for (let n = 1; n <= 10; n += 1) {
      const said = start + (10 - n) * gap;
      if (t < said - 0.05) this.inRow(n, pop(t, 0.05 + n * 0.05, 0.3), 14 * hump(t, 0.7 + n * 0.07, 0.4));
      else this.counted(n, t, said, said + gap);
    }
    if (i < 0) this.hero(0, 1 - ramp(t, 0, 0.2));
    else {
      const n = 10 - i, since = start + i * gap;
      this.hero(n, 0.8 + 0.2 * pop(t, since, 0.18), n ? 0 : hump(t, zero + 0.1, 0.5) + hump(t, zero + 1.3, 0.5) + 0.7 * hump(t, zero + 2.8, 0.5), 1);
    }
    this.inRow(0, pop(t, zero, 0.3), 16 * hump(t, zero + 1.3, 0.45));
    const tip = i < 0 ? BACK_TAIL : lerp(i ? backTip(11 - i) : BACK_TAIL, backTip(10 - i), ramp(t, start + i * gap, start + i * gap + 0.2));
    this.arrow(BACK_TAIL, tip, ORANGE);
    const up = zero + 0.5, flown = t > up;
    this.site({ rocket: !flown, away: 1, shake: 3 * ramp(t, zero, zero + 0.3), fire: ramp(t, zero, zero + 0.3), t });
    if (flown) this.fly(t - up, t, 5.2);
    this.puff(t, zero, up + 4);
    this.cheer(t, zero + 0.4);
  },

  remove() {
    this.left = true;
    this.root?.traverse((o) => { if (o.isMesh) o.geometry?.dispose?.(); });
    this.el.removeObject3D('mesh');
  },
});
