/**
 * "Monuments of India" as a little visit (tools/build/monuments.js).
 *
 *   smarakplay   one low round stand on a plain page, a pale round of light
 *                behind it, five toy monuments (smarak-models.js) that rise on it
 *                one at a time, and a child in a sun hat who visits each
 *                (smarak-folk.js)
 *
 * Every act goes by the moment its word is SAID, and the four languages say it at
 * different moments, so the builder hands over a table of times for each
 * language (`times`) and the play reads which language is on from the page.
 *
 * The names are written here, from the letter outlines letter3d uses and the
 * app's own Devanagari face, so that they too come at their word.
 *
 * Everything is a pure sum of the step's own clock (lesson-seconds.js): every
 * headset shows the same moment, and Pause holds it.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import { charminar, gatewayOfIndia, indiaGate, qutubMinar, tajMahal } from './smarak-models.js';
import { armTo, backpack, blink, breathe, cheer, faceTo, handAt, kneel, look, person, reachFor, rest, salute, show, stride, sunHat, wave } from './smarak-folk.js';
import { mergeParts, place } from './terrain.js';

const PI = Math.PI, TAU = PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
const ramp = (t, from, to) => smooth((t - from) / (to - from));
const during = (t, from, to, soft = 0.3) => Math.min(smooth((t - from) / soft), smooth((to - t) / soft));
const bell = (t, from, to) => (t <= from || t >= to ? 0 : Math.sin((PI * (t - from)) / (to - from)));
/** Something that comes up: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.45) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.16 * Math.sin(PI * u)); };
const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}
const once = (make) => { let made = null; return () => (made ??= make()); };
const quiet = (o) => { o.userData.castShadow = false; o.userData.receiveShadow = false; return o; };
const cloth = once(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide }));
function solid(parts, casts = true, takes = false) {
  const mesh = new THREE.Mesh(mergeParts(parts), cloth());
  mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes;
  mesh.castShadow = casts; mesh.receiveShadow = takes;
  return mesh;
}
const ball = (r, x, y, z, color, turn = {}) => ({ geometry: new THREE.SphereGeometry(r, 12, 8), matrix: place(x, y, z, turn), color, shade: [0.88, 1.05] });
const bar = (w, h, d, x, y, z, color, turn = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turn), color });

/* ------------------------------------------------- where everything is -- */

/**
 * In metres from the child's feet. The flat view: a thing `d` away and `x` to
 * the side is 437·x/d pixels off the middle; a height `y` is 437·(1.25 − y)/d
 * below it.
 */
const FLOOR = 0.38;
const STAND = { x: 0.33, z: -2.95, rx: 2.76, rz: 1.25 };
/** Where the child stands when somebody else is being looked at: under the name, beside the monument. */
const HOME = [-1.08, -2.3];
/** Each monument on its own step: its place, and metres high. */
const SPOT = {
  taj: { x: 0.86, z: -3.12, tall: 2.12 },
  qutub: { x: 0.72, z: -3.72, tall: 3.72 },
  gate: { x: 0.84, z: -3.0, tall: 2.36 },
  char: { x: 0.8, z: -3.2, tall: 2.36 },
  gateway: { x: 0.9, z: -3.2, tall: 2.2 },
};
/** All five in a row (the first step and the last). */
const ROW = {
  taj: { x: -0.46, z: -3.3, tall: 0.96 },
  qutub: { x: 0.36, z: -3.4, tall: 1.84 },
  gate: { x: 0.97, z: -3.3, tall: 1.02 },
  char: { x: 1.76, z: -3.35, tall: 1.12 },
  gateway: { x: 2.72, z: -3.25, tall: 0.74 },
};
const ORDER = ['taj', 'qutub', 'gate', 'char', 'gateway'];
/** Where the child stands when the five are in their row. */
const ASIDE = [-1.42, -2.3];
const NAME = { x: -1.36, z: -2.8, city: 1.79, card: 2.05, foot: 2.42, row: 0.345, cap: 0.235 };

/* ------------------------------------------------------------ pictures -- */

function paint(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.anisotropy = 4;
  return picture;
}
const haloPicture = once(() => paint(128, 128, (ctx, s) => {
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
}));
/** A sparkle: a bright dot with four rays. */
const glintPicture = once(() => paint(128, 128, (ctx, s) => {
  const m = s / 2;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) { const a = (i / 8) * TAU, r = i % 2 ? m * 0.13 : m * 0.95; ctx.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r); }
  ctx.fill();
}));
function sprite(map, color = '#ffffff') {
  const s = quiet(new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, fog: false, toneMapped: false })));
  s.visible = false;
  return s;
}
function shine(s, x, y, z, size, much) {
  s.visible = much > 0.01 && size > 0.001;
  s.position.set(x, y, z); s.scale.setScalar(size); s.material.opacity = Math.min(1, much);
}

/* --------------------------------------------------------------- words -- */

/** One letter's outline as shapes, moved along by `pen` (as letter3d draws them), and how wide it is, in em. */
function shapesOf(font, char, pen) {
  const glyph = font.glyphs[char];
  if (!glyph) return [[], 0.27];
  const s = 1 / font.unitsPerEm, path = new THREE.ShapePath();
  const x = (v) => v * s + pen;
  for (const c of glyph.commands) {
    if (c[0] === 'M') path.moveTo(x(c[1]), -c[2] * s);
    else if (c[0] === 'L') path.lineTo(x(c[1]), -c[2] * s);
    else if (c[0] === 'Q') path.quadraticCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s);
    else if (c[0] === 'C') path.bezierCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s, x(c[5]), -c[6] * s);
    else if (c[0] === 'Z') path.currentPath?.closePath();
  }
  return [path.toShapes(false), glyph.advance * s + 0.045];
}
/** A solid word, its foot at y = 0 and its middle at x = 0. `cap` is how tall a capital is. */
function written(font, text, cap, ink, side, thick = 0.12) {
  const em = cap / 0.714, parts = [];
  let pen = 0;
  const found = [];
  for (const char of text) { const [shapes, wide] = shapesOf(font, char, pen); if (shapes.length) found.push(shapes); pen += wide; }
  for (const shapes of found) {
    parts.push({
      geometry: new THREE.ExtrudeGeometry(shapes, { depth: thick, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.016, bevelSegments: 1, curveSegments: 6 }),
      matrix: new THREE.Matrix4().makeScale(em, em, em).multiply(new THREE.Matrix4().makeTranslation(-(pen - 0.045) / 2, 0, 0)), color: ink,
    });
  }
  const geometry = mergeParts(parts), way = geometry.getAttribute('normal'), dye = geometry.getAttribute('color');
  const front = new THREE.Color(ink), edge = new THREE.Color(side);
  for (let i = 0; i < way.count; i += 1) { const c = way.getZ(i) > 0.5 ? front : edge; dye.setXYZ(i, c.r, c.g, c.b); }
  return quiet(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false })));
}
const hindiFace = once(() => {
  const face = new FontFace('SmarakDevanagari', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)');
  return face.load().then(() => { document.fonts.add(face); }).catch((error) => console.error('[smarakplay] the Hindi face did not load', error));
});
/** A Hindi word on a soft card, the card cut to the word as the browser really draws it, so no edge is ever lost. */
function hindiCard(text, high, ink, card) {
  const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, fog: false, toneMapped: false })));
  const group = new THREE.Group();
  group.add(mesh);
  hindiFace().then(() => {
    const H = 192, size = 104, font = `${size}px "SmarakDevanagari", sans-serif`;
    const probe = document.createElement('canvas').getContext('2d');
    probe.font = font;
    const m = probe.measureText(text), left = m.actualBoundingBoxLeft, right = m.actualBoundingBoxRight, up = m.actualBoundingBoxAscent, down = m.actualBoundingBoxDescent;
    const W = Math.ceil(left + right + 84);
    mesh.material.map = paint(W, H, (ctx) => {
      ctx.fillStyle = card;
      ctx.beginPath(); ctx.roundRect(2, 2, W - 4, H - 4, 44); ctx.fill();
      ctx.fillStyle = ink; ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.lineJoin = 'round';
      ctx.font = font;
      const x = 42 + left, y = H / 2 + (up - down) / 2;
      ctx.fillText(text, x, y); ctx.strokeText(text, x, y);
    });
    mesh.material.needsUpdate = true;
    mesh.scale.set((high * W) / H, high, 1);
  });
  return group;
}

/* -------------------------------------------------------------- people -- */

const KID = {
  leg: 0.36, torso: 0.3, head: 0.2, wide: 0.115, arm: 0.34, dress: 'tee', hair: 'plaits', skin: '#c98d62', locks: '#2a1a14', ribbon: '#e4574c',
  top: '#f26b4e', trim: '#ffe3a6', bottom: '#3a5aa8', shoe: '#ffffff', nose: '#b87a52', seed: 0,
};
/** Four who come to see it: each in their own clothes. */
const VISITORS = [
  { leg: 0.42, torso: 0.33, head: 0.185, wide: 0.12, arm: 0.36, dress: 'saree', hair: 'bun', skin: '#b87a50', locks: '#221611', top: '#d63a7a', blouse: '#f4b63c', trim: '#ffd36a', shoe: '#7a4a2a', bindi: '#c8203a', ribbon: '#ffffff', nose: '#a86c44', seed: 1 },
  { leg: 0.44, torso: 0.34, head: 0.185, wide: 0.125, arm: 0.37, dress: 'shirt', hair: 'short', skin: '#7d5238', locks: '#17110e', top: '#f4b63c', bottom: '#2f6b58', trim: '#fff2cf', shoe: '#4a2f20', nose: '#6e4630', seed: 2 },
  { leg: 0.36, torso: 0.3, head: 0.185, wide: 0.11, arm: 0.33, dress: 'frock', hair: 'plaits', skin: '#f3c9a8', locks: '#d89a3c', top: '#3fa56b', trim: '#ffffff', ribbon: '#ffffff', shoe: '#c94f4f', nose: '#e2ab88', seed: 3 },
  { leg: 0.43, torso: 0.33, head: 0.185, wide: 0.12, arm: 0.36, dress: 'kameez', hair: 'boy', skin: '#e6b48c', locks: '#1c1512', top: '#5a7fd6', bottom: '#f3ead8', trim: '#ffd36a', shoe: '#5a3a28', nose: '#d29d74', seed: 4 },
];
/** Where each comes from, by what way, where they stop (x, z), and which arm points. */
const WAYS = [
  { path: [[-1.5, -3.0], [-0.55, -2.55], [-0.22, -2.16]], face: 0.62, arm: 1 },
  { path: [[-1.7, -3.1], [-0.4, -2.65], [0.2, -2.02]], face: 0.4, arm: 1 },
  { path: [[2.5, -2.75], [2.0, -2.35], [1.36, -2.02]], face: -0.5, arm: 0 },
  { path: [[2.6, -2.9], [2.3, -2.5], [1.86, -2.16]], face: -0.72, arm: 0 },
];

/**
 * A walk: `legs` are [from, to, x, z] in seconds and metres, in order; the
 * figure starts at `start`. Where it is, how far it has gone, how much it is
 * walking and which way it is going.
 */
function walk(t, start, legs) {
  let [x, z] = start, gone = 0, much = 0, way = 0;
  for (const [from, to, tx, tz] of legs) {
    if (t <= from) break;
    const far = Math.hypot(tx - x, tz - z), k = clamp01((t - from) / (to - from));
    // Even in the middle, easy at both ends.
    const e = k < 0.15 ? (k * k) / 0.255 : k > 0.85 ? 1 - ((1 - k) * (1 - k)) / 0.255 : (k - 0.075) / 0.85;
    way = Math.atan2(tx - x, tz - z);
    much = Math.max(during(t, from, to, 0.2), 0);
    x = mix(x, tx, e); z = mix(z, tz, e); gone += far * e;
  }
  return { x, z, gone, much, way };
}

/* ------------------------------------------------------ small things -- */

const NIL = new THREE.Vector3(), H1 = new THREE.Vector3(), H2 = new THREE.Vector3();

function wreath() {
  const parts = [];
  for (let i = 0; i < 18; i += 1) { const a = (i / 18) * TAU; parts.push(ball(0.034, Math.cos(a) * 0.125, Math.sin(a) * 0.125, 0, i % 3 ? '#f57f17' : '#ffb21f', { sz: 0.8 })); }
  for (let i = 0; i < 12; i += 1) { const a = ((i + 0.5) / 12) * TAU; parts.push(ball(0.036, Math.cos(a) * 0.168, Math.sin(a) * 0.168, -0.018, '#3f9a4d', { rz: a, sy: 0.5, sz: 0.4 })); }
  return solid(parts);
}
function boat(sail, stripe, hull) {
  const g = new THREE.Group();
  // The hull: a half round drawn out to a point at each end.
  const h = new THREE.SphereGeometry(1, 20, 8, 0, TAU, PI / 2, PI / 2), at = h.getAttribute('position');
  for (let i = 0; i < at.count; i += 1) { const x = at.getX(i); at.setY(i, at.getY(i) * 0.12 + 0.05 * x * x * (at.getY(i) > -0.3 ? 1 : 0)); at.setX(i, x * 0.27); at.setZ(i, at.getZ(i) * 0.095 * (1 - 0.35 * x * x)); }
  h.computeVertexNormals();
  const deck = new THREE.CircleGeometry(1, 20), d = deck.getAttribute('position');
  for (let i = 0; i < d.count; i += 1) { const x = d.getX(i), y = d.getY(i); d.setXYZ(i, x * 0.262, 0.05 * x * x - 0.004, y * 0.09 * (1 - 0.35 * x * x)); }
  const cloth3 = (points, color) => ({ geometry: new THREE.ShapeGeometry(new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b)))), color });
  g.add(solid([
    { geometry: h, matrix: place(0, 0.1, 0), color: hull, shade: [0.75, 1.05] }, { geometry: deck, matrix: place(0, 0.1, 0), color: '#e8c58c' },
    { geometry: new THREE.CylinderGeometry(0.008, 0.01, 0.46, 8), matrix: place(-0.01, 0.31, 0), color: '#7a4f2c' },
    cloth3([[0.012, 0.16], [0.215, 0.18], [0.012, 0.52]], sail), cloth3([[-0.03, 0.17], [-0.19, 0.19], [-0.03, 0.46]], '#fffaf0'),
    { ...cloth3([[0.012, 0.25], [0.166, 0.262], [0.115, 0.35], [0.012, 0.35]], stripe), matrix: place(0, 0, 0.004) },
  ]));
  return g;
}
function bin() {
  const parts = [
    { geometry: new THREE.CylinderGeometry(0.135, 0.105, 0.3, 20, 1, true), matrix: place(0, 0.15, 0), color: '#35a06a', shade: [0.86, 1.04] },
    { geometry: new THREE.CylinderGeometry(0.128, 0.1, 0.28, 20, 1, true), matrix: place(0, 0.155, 0), color: '#1f6d47' },
    { geometry: new THREE.CircleGeometry(0.115, 20), matrix: place(0, 0.05, 0, { rx: -PI / 2 }), color: '#1a5b3b' },
    { geometry: new THREE.TorusGeometry(0.135, 0.014, 8, 24), matrix: place(0, 0.3, 0, { rx: PI / 2 }), color: '#5cc48c' },
  ];
  return solid(parts);
}
/** A crumpled sweet wrapper: a bright twist with two fans. */
function wrapper() {
  const fan = (s) => ({ geometry: new THREE.ConeGeometry(0.04, 0.055, 7, 1, true), matrix: place(s * 0.062, 0, 0, { rz: s * PI / 2 }), color: '#ffd23f', flat: true });
  return solid([{ geometry: new THREE.IcosahedronGeometry(0.043, 0), matrix: place(0, 0, 0, { sx: 1.15 }), color: '#e63f8b', flat: true }, bar(0.02, 0.09, 0.09, 0, 0, 0, '#ffffff'), fan(-1), fan(1)]);
}
const crayon = () => solid([
  { geometry: new THREE.CylinderGeometry(0.017, 0.017, 0.12, 10), matrix: place(0, 0, 0), color: '#e23b3b' },
  { geometry: new THREE.ConeGeometry(0.016, 0.034, 10), matrix: place(0, 0.077, 0), color: '#e23b3b' },
  { geometry: new THREE.CylinderGeometry(0.0178, 0.0178, 0.05, 10), matrix: place(0, -0.012, 0), color: '#ffe9c9' },
]);
/** The sea in front of the gateway: the near side of the stand turned to water, with a soft shore. */
const shoreAt = (x, T) => mix(-2.12, -2.5, smooth((x + 0.95) / 0.6)) + 0.02 * Math.sin(x * 5 + T * 1.3);
const SEA = { nx: 44, nz: 10, x0: -2.32, x1: 3.0 };
function sea() {
  const g = new THREE.PlaneGeometry(1, 1, SEA.nx, SEA.nz);
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 3), 3));
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, flatShading: false }));
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = true; mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}
const DEEPSEA = new THREE.Color('#2f8fd0'), PALESEA = new THREE.Color('#6cc3ea'), FOAM = new THREE.Color('#ffffff'), INK3 = new THREE.Color();
function stir(mesh, T, much) {
  const at = mesh.geometry.getAttribute('position'), dye = mesh.geometry.getAttribute('color');
  let i = 0;
  for (let r = 0; r <= SEA.nz; r += 1) for (let c = 0; c <= SEA.nx; c += 1, i += 1) {
    const u = c / SEA.nx, v = r / SEA.nz;
    let x = mix(SEA.x0, SEA.x1, u);
    const k = (x - STAND.x) / (STAND.rx - 0.05);
    const front = STAND.z + (STAND.rz - 0.03) * Math.sqrt(Math.max(0, 1 - k * k));
    const back = Math.min(front, shoreAt(x, T));
    // It comes in from the front edge.
    const z = mix(mix(front, back, much), front, v);
    const deep = smooth((front - back - 0.02) / 0.25);
    const wave = 0.016 * Math.sin(x * 9 - T * 2.2 + v * 5) + 0.01 * Math.sin(x * 4 + T * 1.6 - v * 7);
    at.setXYZ(i, x, FLOOR - 0.03 + deep * (0.044 + (0.016 + wave) * smooth(v * 5)), z);
    INK3.copy(PALESEA).lerp(DEEPSEA, smooth(v * 1.6)).lerp(FOAM, 0.22 * smooth((wave - 0.01) / 0.014));
    if (r <= 1 && front - back > 0.03) INK3.lerp(FOAM, r === 0 ? 0.95 : 0.5 + 0.3 * Math.sin(x * 7 + T * 2));
    dye.setXYZ(i, INK3.r, INK3.g, INK3.b);
  }
  at.needsUpdate = dye.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
}

/* ------------------------------------------------------------- the play -- */

AFRAME.registerComponent('smarakplay', {
  schema: {
    /** {language: [the moments of step 1, of step 2, …]}: see tools/build/monuments.js for what each moment is. */
    times: { type: 'string', default: '{}' },
    /** How long each step is, in seconds. */
    lengths: { type: 'string', default: '[]' },
    /** [{rows: [...], hindi, city}] for each step. */
    names: { type: 'string', default: '[]' },
    light: { type: 'color', default: '#cfe8f7' },
    ink: { type: 'color', default: '#1d3f86' },
  },

  init() {
    this.times = JSON.parse(this.data.times);
    this.lengths = JSON.parse(this.data.lengths);
    this.names = JSON.parse(this.data.names);
    const root = this.root = new THREE.Group();
    this.el.setObject3D('mesh', root);

    // The round of light behind, and the stand.
    this.sun = quiet(new THREE.Mesh(new THREE.CircleGeometry(2.36, 72), new THREE.MeshBasicMaterial({ color: this.data.light, fog: false, toneMapped: false })));
    this.sun.position.set(1.92, 1.98, -4.9);
    this.plainLight = new THREE.Color(this.data.light); this.warmLight = new THREE.Color('#ffe9cf');
    root.add(this.sun);
    const stand = new THREE.Group();
    stand.position.set(STAND.x, 0, STAND.z);
    stand.scale.set(STAND.rx, 1, STAND.rz);
    stand.add(solid([
      { geometry: new THREE.CylinderGeometry(1, 1, 0.09, 72), matrix: place(0, FLOOR - 0.045, 0), color: '#f6dfb4' },
      { geometry: new THREE.CylinderGeometry(0.985, 0.94, 0.3, 72), matrix: place(0, FLOOR - 0.23, 0), color: '#dcb97c', shade: [0.8, 1] },
    ], false, true));
    root.add(stand);

    this.monuments = { taj: tajMahal(), qutub: qutubMinar(), gate: indiaGate(), char: charminar(), gateway: gatewayOfIndia() };
    for (const key of ORDER) root.add(this.monuments[key].group);
    this.climber = sprite(haloPicture(), '#ffd27a');
    root.add(this.climber);

    this.kid = person(KID);
    sunHat(this.kid); backpack(this.kid);
    root.add(this.kid.group);
    this.visitors = VISITORS.map((spec) => { const who = person(spec); root.add(who.group); return who; });

    this.wreath = wreath(); this.bin = bin(); this.wrapper = wrapper(); this.crayon = crayon();
    this.sea = sea();
    this.boats = [boat('#ff8a3c', '#ffd257', '#b5532f'), boat('#e2486d', '#ffffff', '#2c7a78')];
    root.add(this.wreath, this.bin, this.wrapper, this.crayon, this.sea, ...this.boats);
    this.glints = Array.from({ length: 12 }, () => { const s = sprite(glintPicture(), '#fffbe8'); root.add(s); return s; });

    // The names, and the numbers.
    this.plates = this.names.map(({ hindi }) => {
      const group = new THREE.Group(), card = hindiCard(hindi, 0.3, this.data.ink, '#fff8e6');
      card.position.set(0, NAME.card + 0.15, 0);
      group.add(card);
      group.position.set(NAME.x, 0, NAME.z);
      root.add(group);
      return { group, card, rows: [], city: null };
    });
    this.numbers = [];
    loadOutlines().then((font) => {
      const { ink } = this.data, side = '#122a5e';
      this.names.forEach(({ rows, city }, i) => {
        const plate = this.plates[i];
        rows.forEach((text, n) => {
          const word = written(font, text, NAME.cap, ink, side);
          word.userData.y = NAME.foot + (rows.length - 1 - n) * NAME.row;
          plate.group.add(word); plate.rows.push(word);
        });
        if (city) { plate.city = written(font, city, 0.15, '#b5472a', '#7c2c18'); plate.city.userData.y = NAME.city; plate.group.add(plate.city); }
      });
      this.numbers = ['1', '2', '3', '4'].map((d) => { const n = written(font, d, 0.27, '#e2572f', '#9c3415'); root.add(n); return n; });
      this.four = written(font, '4', 0.95, '#e2572f', '#9c3415', 0.045); root.add(this.four);
    }).catch((error) => console.error('[smarakplay] the letters did not load', error));
  },

  /** Which language is being spoken: from the clip that is on, or the page. */
  words(step) {
    const lang = /audio\/(\w+)\//.exec(document.querySelector('#voice')?.getAttribute('src') ?? '')?.[1] ?? document.body.dataset.lang ?? 'en';
    return (this.times[lang] ?? this.times.en)[step - 1];
  },

  /** Stand a monument up: `much` 0 (not there) to 1; it grows out of the ground. */
  raise(key, spot, much, hop = 0) {
    const m = this.monuments[key], g = m.group;
    g.visible = much > 0.004;
    const k = spot.tall / m.tall;
    g.scale.set(k * (0.75 + 0.25 * Math.min(1, much)), k * Math.max(0.004, much), k * (0.75 + 0.25 * Math.min(1, much)));
    g.position.set(spot.x, FLOOR + 0.09 * hop, spot.z);
    g.rotation.y = m.turn ?? 0;
  },

  tick() {
    if (!showing(this.el)) return;
    const step = Math.min(7, Math.max(1, stepNumber())), t = stepSeconds(), T = lessonSeconds(), w = this.words(step), end = this.lengths[step - 1];
    const kid = this.kid;

    /* As everything is before the step says otherwise. */
    for (const key of ORDER) {
      this.monuments[key].group.visible = false;
      for (const lamp of this.monuments[key].lamps) { lamp.glow.value = 0; lamp.sweep.value = -1; lamp.climb.value = -1; lamp.edge.value = 0; }
    }
    this.monuments.char.parts.forEach((part, i) => { if (i) part.position.y = 0.3; });
    for (const o of [this.climber, this.wreath, this.bin, this.wrapper, this.crayon, this.sea, ...this.boats, ...this.glints, ...this.numbers, ...(this.four ? [this.four] : [])]) o.visible = false;
    for (const v of this.visitors) v.group.visible = false;
    this.sun.material.color.copy(this.plainLight);
    this.glinting = 0;
    rest(kid);
    kid.group.scale.setScalar(1);
    blink(kid, T);

    this[`act${step}`](t, T, w, end);
    this.writeName(step, t, w);
  },

  /** What stood here on the step before sinks away as this one begins. */
  leave(t, from) {
    const k = 1 - ramp(t, 0, 0.4);
    if (k <= 0) return;
    if (from === 'row') for (const key of ORDER) this.raise(key, ROW[key], k);
    else this.raise(from, SPOT[from], k);
  },

  /** The child on a walk, facing as `faces` ([[from second, yaw], …]) says when standing. */
  stroll(t, T, start, legs, faces, size = 1) {
    const kid = this.kid, p = walk(t, start, legs);
    let yaw = faces[0][1];
    for (const [at, to] of faces) yaw = turnTo(yaw, to, ramp(t, at, at + 0.35));
    // While walking the front is kept a little to us, so the face is seen.
    yaw = turnTo(yaw, p.way, 0.86 * p.much);
    kid.group.position.set(p.x, FLOOR, p.z);
    kid.group.rotation.set(0, yaw, 0);
    kid.group.scale.setScalar(size);
    if (p.much > 0) stride(kid, p.gone, p.much, 0.12);
    breathe(kid, T);
    return p;
  },
  hop(who, u) { who.group.position.y = FLOOR + 0.09 * u; },

  /** Sparkles round a place: `spots` are offsets from it, each twinkling in turn. */
  sparkle(T, x, y, z, spots, much, size = 0.2) {
    for (const [dx, dy] of spots) {
      const s = this.glints[this.glinting];
      if (!s) return;
      const beat = Math.max(0, Math.sin(T * 3.2 + this.glinting * 2.3)) ** 2;
      shine(s, x + dx, y + dy, z, size * (0.35 + 0.65 * beat), much * beat);
      this.glinting += 1;
    }
  },

  /** The name comes at its word: its rows, its Hindi, then the city when the city is said. */
  writeName(step, t, w) {
    this.plates.forEach((plate, i) => {
      const on = i === step - 1;
      plate.group.visible = on;
      if (!on) return;
      const at = [w[1], w[0], w[0], w[0], w[0], w[0], w[0]][i];
      plate.rows.forEach((word, n) => { const k = pop(t, at + n * 0.14); word.visible = k > 0.01; word.scale.setScalar(Math.max(0.001, k)); word.position.set(0, word.userData.y + (1 - Math.min(1, k)) * 0.1, 0); });
      const k = pop(t, at + 0.28);
      plate.card.visible = k > 0.01; plate.card.scale.setScalar(Math.max(0.001, k));
      if (plate.city) { const c = pop(t, w[1]); plate.city.visible = c > 0.01; plate.city.scale.setScalar(Math.max(0.001, c)); plate.city.position.set(0, plate.city.userData.y, 0); }
    });
  },

  /* 1: [buildings, monuments, let us go] */
  act1(t, T, w, end) {
    const kid = this.kid, [build, , go] = w;
    const back = Math.max(end - 0.9, go + 3.4), far = go + (back - go) * 0.52;
    const p = this.stroll(t, T, [-1.98, -2.6], [[0, 1.0, ...ASIDE], [go, far, 1.72, -2.14], [far + 0.25, back, ...ASIDE]], [[0, 0.1], [build, 0.7], [w[1] - 0.2, 0.25], [far, 0.1], [back, 0.15]]);
    kid.group.scale.setScalar(pop(t, -0.35, 0.4));
    const hello = during(t, 0.35, build - 0.1, 0.25);
    if (hello) { wave(kid, 1, t, hello); look(kid, 'open', 'laugh'); }
    const see = during(t, build, w[1] - 0.05, 0.3);
    show(kid, 1, see, 0.35); faceTo(kid, 0.9, 0.9, -3.3, 0.7 * see);
    const joy = during(t, w[1], go - 0.1, 0.25);
    if (joy) { cheer(kid, t, joy); look(kid, 'happy', 'laugh'); }
    if (t > back) { wave(kid, 1, t, during(t, back, 99)); look(kid, 'open', 'laugh'); }
    if (t > go && t < back) look(kid, 'open', 'laugh');
    ORDER.forEach((key, i) => {
      const spot = ROW[key];
      // Each gives a small hop as the child goes by.
      const near = p.much > 0.3 && t > go ? smooth(1 - Math.abs(p.x - (spot.x * 2.14) / 3.3) / 0.34) : 0;
      this.raise(key, spot, pop(t, build + i * 0.2, 0.55), near);
      this.glow(key, 0.12 * near);
    });
  },

  glow(key, much) { for (const lamp of this.monuments[key].lamps) lamp.glow.value = Math.max(lamp.glow.value, much); },

  /* 2: [Taj Mahal, Agra, white marble, people] */
  act2(t, T, w, end) {
    const kid = this.kid, S = SPOT.taj, [said, , marble, people] = w;
    this.leave(t, 'row');
    if (t > 0.4) this.raise('taj', S, pop(t, said - 0.15, 0.8));
    this.stroll(t, T, HOME, [], [[0, 0.15], [said, 0.62]]);
    const top = FLOOR + S.tall * 0.78;
    show(kid, 1, during(t, said, marble + 0.2), 0.4);
    faceTo(kid, S.x, top, S.z, 0.75 * during(t, said, 99));
    show(kid, 1, during(t, people, 99), 0.4);
    if (t > marble) { cheer(kid, t, during(t, marble + 0.1, people - 0.1)); look(kid, 'open', 'laugh'); }
    // The light goes over the marble, and it stays bright after.
    const lamps = this.monuments.taj.lamps;
    const u = (t - marble) / 1.5, again = (t - marble - 5) / 1.8;
    for (const lamp of lamps) { lamp.sweep.value = u > 0 && u < 1 ? u : again > 0 && again < 1 ? again : -1; lamp.glow.value = 0.1 * ramp(t, marble, marble + 0.8); }
    this.sparkle(T, S.x, FLOOR + S.tall * 0.74, S.z + 0.62, [[-0.34, 0.16], [0.36, 0.1], [0.14, 0.42], [-0.2, -0.1], [0.42, -0.26], [-0.62, -0.38], [0.02, 0.2]], during(t, marble + 0.2, 99, 0.5), 0.44);
    this.visitors.forEach((who, i) => {
      const way = WAYS[i], from = people + i * 0.12;
      if (t < from) return;
      rest(who);
      const [a, b, c] = way.path, half = from + 0.75, there = from + 1.45;
      const p = walk(t, a, [[from, half, ...b], [half, there, ...c]]);
      who.group.scale.setScalar(0.66 * pop(t, from, 0.25));
      who.group.position.set(p.x, FLOOR, p.z);
      who.group.rotation.y = turnTo(way.face, p.way, 0.9 * p.much * (t < there ? 1 : 0));
      stride(who, p.gone / 0.66, t < there ? Math.max(p.much, during(t, from, there, 0.15)) : 0, 0.2);
      breathe(who, T);
      const up = ramp(t, there - 0.1, there + 0.35);
      faceTo(who, S.x, top, S.z, up * 0.42, up * 0.8);
      reachFor(who, way.arm, S.x, top, S.z, up);
      if (t > there) { look(who, 'open', 'laugh'); who.group.position.y += 0.05 * Math.abs(Math.sin((t - there) * 4.2 + i)) * during(t, there + 0.3 * i, there + 1.5 + 0.3 * i); }
      else blink(who, T);
    });
  },

  /* 3: [Qutub Minar, Delhi, very very tall, up, up, up] */
  act3(t, T, w, end) {
    const kid = this.kid, S = SPOT.qutub, m = this.monuments.qutub, [said, , tall, ...ups] = w;
    this.leave(t, 'taj');
    this.raise('qutub', S, t > 0.4 ? pop(t, said - 0.15, 0.9) : 0);
    const foot = [0.12, -3.36], home = Math.max(ups[2] + 1.9, end - 2.4);
    const near = ramp(t, tall - 0.9, tall + 0.4) * (1 - ramp(t, home, home + 1.5));
    this.stroll(t, T, HOME, [[tall - 0.9, tall + 0.45, ...foot], [home, home + 1.5, ...HOME]], [[0, 0.62], [tall, 0.72], [home, 0.3]], 1 - 0.2 * near);
    const there = during(t, tall + 0.3, home);
    show(kid, 1, during(t, said, tall - 0.9), 0.4);
    faceTo(kid, S.x, FLOOR + 2, S.z, 0.6 * during(t, said, tall - 0.7));
    // Three lifts of light, and the head goes back a little more at each.
    const levels = [m.tops[0], m.tops[2], m.tall + 0.6];
    let level = 0, tip = 0.12 * there, warm = 0;
    ups.forEach((at, i) => { const k = ramp(t, at, at + 0.42); level = mix(level, levels[i], k); tip += 0.2 * k * there; warm = Math.max(warm, k); });
    kid.head.rotation.x -= tip;
    kid.body.rotation.x -= tip * 0.18;
    if (there && t > ups[0] - 0.3) {
      const hold = during(t, ups[0] - 0.3, home), R = kid.R;
      // One hand holds the hat on, wherever the head has tipped to.
      kid.group.updateWorldMatrix(true, true);
      H1.set(-R * 1.0, R * 0.62, R * 0.55); kid.skull.localToWorld(H1);
      reachFor(kid, 0, H1.x, H1.y, H1.z, hold);
      const arm = kid.arms[1];
      armTo(kid, 1, arm.shoulder.position.x + 0.1, arm.shoulder.position.y + kid.reach * (0.3 + 0.6 * tip), kid.reach * 0.5, hold);
      look(kid, 'open', t > ups[2] ? 'laugh' : 'oh');
    }
    const last = 1 - ramp(t, end - 1.2, end - 0.3) * 0.5;
    for (const lamp of m.lamps) { lamp.climb.value = level > 0.01 ? level : -1; lamp.edge.value = warm * (1 - ramp(t, ups[2] + 0.9, ups[2] + 1.6)); lamp.glow.value = 0.05 * warm * last; }
    const y = FLOOR + (Math.min(level, m.tall) / m.tall) * S.tall;
    shine(this.climber, S.x, y, S.z - 0.45, 1.5, 0.75 * warm);
    this.sparkle(T, S.x, FLOOR + S.tall * 0.96, S.z + 0.3, [[-0.28, 0.02], [0.3, -0.12], [-0.2, -0.36], [0.26, -0.5]], ramp(t, ups[2] + 0.3, ups[2] + 0.6), 0.3);
  },

  /* 4: [India Gate, Delhi, a big arch, remember, soldiers] */
  act4(t, T, w, end) {
    const kid = this.kid, S = SPOT.gate, [said, , arch, remember, soldiers] = w;
    this.leave(t, 'qutub');
    this.raise('gate', S, t > 0.4 ? pop(t, said - 0.15, 0.8) : 0);
    const under = [S.x, -2.98], front = [S.x - 0.12, -2.2], out = remember - 0.35, lay = [-0.02, -2.3], back = [-0.34, -2.2], laid = Math.max(soldiers + 0.1, out + 1.75);
    const legs = [[arch - 1.45, arch - 0.35, ...front], [arch - 0.35, arch + 0.35, ...under], [out, out + 0.5, S.x - 0.1, -2.3], [out + 0.5, out + 1.15, ...lay], [laid + 0.45, laid + 0.85, ...back]];
    this.stroll(t, T, HOME, legs, [[0, 0.62], [arch + 0.3, 0.1], [out + 1.0, 1.35], [laid + 0.75, 0.62]]);
    show(kid, 1, during(t, said, arch - 1.4), 0.4);
    faceTo(kid, S.x, FLOOR + 1.7, S.z, 0.7 * during(t, said, arch - 1.2));
    // Under the arch: turn round, both arms up, and look up at its curve.
    const see = during(t, arch + 0.3, out, 0.25);
    if (see) { cheer(kid, t, see); kid.head.rotation.x -= 0.42 * see; kid.group.rotation.y += 0.2 * Math.sin((t - arch) * 2.2) * see; look(kid, 'open', 'laugh'); }
    // The wreath: carried in both hands, laid at the foot of the arch.
    const rests = [S.x - 0.56, FLOOR + 0.185, S.z + 0.5];
    const down = ramp(t, laid - 0.55, laid), held = during(t, out, laid + 0.12, 0.2);
    const bow = during(t, laid - 0.6, laid + 0.5, 0.4);
    if (bow) { kneel(kid, bow * 0.9); kid.body.rotation.x += 0.22 * bow; }
    if (t > out) {
      const k = pop(t, out + 0.05, 0.3);
      if (t < laid) {
        const y = kid.torso * 0.52;
        kid.group.updateWorldMatrix(true, true);
        H1.set(0, y, kid.front + 0.16); kid.body.localToWorld(H1);
        this.wreath.position.set(mix(H1.x, rests[0], down), mix(H1.y, rests[1], down), mix(H1.z, rests[2], down));
        this.wreath.rotation.set(-0.2 * down, mix(kid.group.rotation.y, 0, down), 0);
      } else { this.wreath.position.set(...rests); this.wreath.rotation.set(-0.2, 0, 0); }
      this.wreath.visible = true; this.wreath.scale.setScalar(Math.max(0.001, k));
      if (held) {
        const at = this.wreath.position, c = Math.cos(this.wreath.rotation.y), s = Math.sin(this.wreath.rotation.y);
        reachFor(kid, 0, at.x - 0.13 * c, at.y, at.z + 0.13 * s, held); reachFor(kid, 1, at.x + 0.13 * c, at.y, at.z - 0.13 * s, held);
      }
      if (t < laid + 0.5) look(kid, 'open', 'smile');
    }
    // Then stands straight and salutes.
    const sal = ramp(t, laid + 0.85, laid + 1.2);
    if (sal) { kid.body.rotation.set(0, 0, 0); kid.head.rotation.set(-0.05, 0, 0); kid.arms[1].shoulder.rotation.set(0, 0, 0.07); kid.arms[1].elbow.rotation.set(0, 0, 0); salute(kid, sal); }
    // The light is quiet and warm.
    const warm = ramp(t, remember, soldiers + 0.8);
    this.sun.material.color.copy(this.plainLight).lerp(this.warmLight, warm * 0.6);
    this.glow('gate', 0.13 * warm);
    if (t > laid) shine(this.climber, rests[0], rests[1], rests[2] - 0.08, 0.75, 0.55 * ramp(t, laid, laid + 0.7));
  },

  /* 5: [Charminar, Hyderabad, four, one, two, three, four] */
  act5(t, T, w, end) {
    const kid = this.kid, S = SPOT.char, m = this.monuments.char, [said, , four, ...counts] = w;
    this.leave(t, 'gate');
    this.raise('char', S, t > 0.4 ? pop(t, said - 0.15, 0.8) : 0);
    this.stroll(t, T, [-0.34, -2.2], [[0.05, 0.6, ...HOME]], [[0, 0.62]]);
    show(kid, 1, during(t, said, four - 0.1), 0.4);
    const top = FLOOR + S.tall * 0.8;
    faceTo(kid, S.x, top, S.z, 0.7 * during(t, said, four - 0.1));
    if (this.four) {
      const leave = counts[0] - 0.45, k = Math.min(pop(t, four), 1 - ramp(t, leave - 0.25, leave));
      this.four.visible = k > 0.01; this.four.scale.setScalar(Math.max(0.001, k)); this.four.position.set(1.98, 1.3, -2.8);
      const f = during(t, four, leave, 0.25);
      if (f) { cheer(kid, t, f); look(kid, 'happy', 'laugh'); }
    }
    let now = -1;
    counts.forEach((at, i) => {
      if (t < at) return;
      now = i;
      const part = m.parts[i + 1], u = t - at, hop = bell(u, 0, 0.42);
      part.position.y = 0.3 + 0.75 * hop;
      // Lit as it is counted; then they stay softly lit.
      m.lamps[i + 1].glow.value = 0.17 + 0.3 * (1 - ramp(u, 0.1, 0.9));
      const all = bell(t, counts[3] + 1.3, counts[3] + 1.75);
      part.position.y += 0.4 * all;
      const n = this.numbers[i];
      if (!n) return;
      H1.set(part.position.x, m.tall + 0.1, part.position.z); m.group.updateWorldMatrix(true, false); m.group.localToWorld(H1);
      // Each number stands just over its own minaret, on the line from the eye to its own minaret.
      const z = S.z + 0.8, x = (H1.x * z) / H1.z, k = pop(u, 0, 0.35);
      n.visible = true; n.scale.setScalar(Math.max(0.001, k)); n.position.set(x, 1.25 + (H1.y - 1.25) * (z / H1.z) + 0.05 + 0.06 * hop, z);
    });
    if (t > counts[0] - 0.4) {
      const target = m.parts[Math.max(1, now + 1)];
      H2.set(target.position.x, m.tall * 0.8, target.position.z); m.group.updateWorldMatrix(true, false); m.group.localToWorld(H2);
      const last = counts[3] + 1.1, on = during(t, counts[0] - 0.4, last);
      faceTo(kid, H2.x, H2.y, H2.z, 0.8 * on);
      reachFor(kid, 1, H2.x, H2.y, H2.z, on);
      look(kid, 'open', 'laugh');
      if (now >= 0) this.hop(kid, 0.5 * bell(t - counts[now], 0, 0.4));
      if (t > last) { cheer(kid, t, during(t, last, 99)); look(kid, (t - last) % 2.6 < 1.6 ? 'happy' : 'open', 'laugh'); }
    }
  },

  /* 6: [Gateway of India, Mumbai, the sea, boats] */
  act6(t, T, w, end) {
    const kid = this.kid, S = SPOT.gateway, [said, , water, sail] = w;
    this.leave(t, 'char');
    this.raise('gateway', S, t > 0.4 ? pop(t, said - 0.15, 0.8) : 0);
    this.stroll(t, T, HOME, [[water - 0.5, water - 0.05, -1.12, -2.5]], [[0, 0.62], [sail, 0.75]]);
    show(kid, 1, during(t, said, sail - 0.1), 0.4);
    faceTo(kid, S.x, FLOOR + 1.6, S.z, 0.7 * during(t, said, water));
    const much = ramp(t, water - 0.1, water + 0.8);
    if (much > 0) {
      this.sea.visible = true; stir(this.sea, T, much);
      faceTo(kid, 0.4, 0.4, -2.0, 0.6 * during(t, water, sail));
      look(kid, 'open', 'laugh');
    }
    const long = Math.min(4.6, end - sail - 1.4);
    this.boats.forEach((b, i) => {
      const from = sail - 0.1 + i * 1.25, u = clamp01((t - from) / long);
      if (t < from) return;
      const x = mix(-0.72, [1.62, 0.72][i], u < 0.9 ? u * 1.05 : 0.945 + 0.055 * smooth((u - 0.9) / 0.1));
      b.visible = true;
      b.scale.setScalar(1.08 * pop(t, from, 0.35));
      b.position.set(x, FLOOR + 0.0 + 0.012 * Math.sin(T * 2.4 + i * 2), [-2.0, -1.93][i]);
      b.rotation.set(0.02 * Math.sin(T * 1.9 + i), 0.0, 0.05 * Math.sin(T * 2.1 + i * 1.5));
      if (i === 0) { faceTo(kid, x, 0.6, -2.0, 0.75 * during(t, from, 99)); }
    });
    if (t > sail) wave(kid, 1, t, during(t, sail + 0.2, 99));
  },

  /* 7: [Monuments, treasure, keep clean, never write, bye] */
  act7(t, T, w, end) {
    const kid = this.kid, [, treasure, clean, write, bye] = w;
    this.leave(t, 'gateway');
    if (t > 0.35) ORDER.forEach((key, i) => {
      const spot = ROW[key], from = treasure + i * 0.13;
      this.raise(key, spot, pop(t, 0.35 + i * 0.09, 0.5), 0.8 * bell(t, from, from + 0.4));
      const lit = during(t, from, clean + 0.4, 0.35) * 0.2 + 0.05 * ramp(t, treasure, treasure + 1);
      for (const lamp of this.monuments[key].lamps) lamp.glow.value = lit;
    });
    this.sparkle(T, 0, 0, -2.95, [[-0.5, 1.15], [-0.2, 1.2], [0.28, 1.9], [0.46, 1.6], [0.75, 1.25], [1.15, 1.25], [1.45, 1.4], [1.8, 1.4], [2.15, 1.05], [2.5, 0.98]], during(t, treasure + 0.1, clean + 0.5) + 0.6 * during(t, bye, 99, 0.5), 0.26);

    // Clean: down for the wrapper, across to the bin, and in it goes.
    const lie = [-1.0, FLOOR + 0.05, -2.12], can = [-1.88, -2.4], down = clean - 0.45, got = clean + 0.12, over = clean + 0.8, done = over + 0.32;
    const taken = write - 0.05, away = Math.max(bye - 0.25, write + 1.2);
    this.stroll(t, T, [-1.12, -2.5], [[0.1, 0.6, ...ASIDE], [got + 0.12, over - 0.12, -1.52, -2.36], [done + 0.05, done + 0.4, ...ASIDE]], [[0, 0.45], [down - 0.1, 0.75], [got + 0.1, -0.95], [done - 0.02, 0.62], [bye - 0.25, 0.08]]);
    const joy = during(t, treasure - 0.1, down, 0.25);
    if (joy) { show(kid, 1, joy, 0.4); show(kid, 0, joy, 0.4); faceTo(kid, 0.6, 1, -3.3, 0.5 * joy); look(kid, 'happy', 'laugh'); }
    const bow = during(t, down, got + 0.4, 0.4);
    if (bow) { kneel(kid, bow * 0.75); kid.body.rotation.x += 0.45 * bow; }
    // The bin and the wrapper come just before they are needed.
    const b = pop(t, treasure + 0.45, 0.35);
    this.bin.visible = b > 0.01; this.bin.scale.setScalar(Math.max(0.001, b * 1.1)); this.bin.position.set(can[0], FLOOR, can[1]);
    const come = ramp(t, treasure + 0.2, treasure + 0.7);
    if (come > 0 && t < done + 0.3) {
      this.wrapper.visible = true;
      this.wrapper.scale.setScalar(1.25);
      if (t < got) { this.wrapper.position.set(lie[0] + 0.5 * (1 - come), lie[1] + 0.12 * Math.abs(Math.sin(come * 7)) * (1 - come), lie[2]); this.wrapper.rotation.set(0, 0.4 + 3 * (1 - come), 0.2); reachFor(kid, 1, ...lie, during(t, down, got + 0.05, 0.3)); }
      else {
        const lift = ramp(t, got, over), at = NIL.set(mix(lie[0], can[0] + 0.02, lift), mix(lie[1], FLOOR + 0.52, smooth(lift * 1.6)), mix(lie[2], can[1] + 0.05, lift));
        if (t < over) { reachFor(kid, 1, at.x, at.y, at.z, 1); handAt(kid, 1, H2); this.wrapper.position.copy(H2); this.wrapper.position.y -= 0.03; }
        else { const f = (t - over) / 0.3; reachFor(kid, 1, can[0] + 0.02, FLOOR + 0.52, can[1] + 0.05, 1 - ramp(t, over + 0.1, done + 0.15)); this.wrapper.position.set(can[0], FLOOR + 0.5 - 0.42 * f * f, can[1]); if (f > 1) this.wrapper.visible = false; }
      }
    }
    // A crayon comes out of the bag; the child looks at the white wall, shakes the head, and puts it back.
    const near = during(t, taken, away + 0.3, 0.22);
    if (near) {
      const out = during(t, taken + 0.22, away - 0.02, 0.22), arm = kid.arms[1], sx = arm.shoulder.position.x, sy = arm.shoulder.position.y;
      const no = during(t, taken + 0.45, away - 0.02, 0.15);
      armTo(kid, 1, mix(sx + 0.05, sx + 0.12, out), mix(sy + 0.1, sy - 0.03, out), mix(-0.1, 0.24, out), near);
      handAt(kid, 1, H2);
      this.crayon.visible = out > 0.05; this.crayon.position.copy(H2); this.crayon.position.y += 0.07; this.crayon.rotation.set(0.1, 0, -0.25); this.crayon.scale.setScalar(1.6 * Math.max(0.05, out));
      if (t < taken + 0.6) faceTo(kid, ROW.taj.x, 0.8, ROW.taj.z, 0.8 * near);
      kid.head.rotation.y += (0.42 * Math.sin((t - taken - 0.45) * 9.5) + 0.05) * no;
      look(kid, no > 0.5 ? 'happy' : 'open', 'smile');
    }
    if (t > bye - 0.1) { wave(kid, 0, t, ramp(t, bye - 0.1, bye + 0.2)); if (t > away + 0.3) wave(kid, 1, t + 0.2, ramp(t, away + 0.3, away + 0.6)); look(kid, (t - bye) % 3.1 > 2.2 ? 'happy' : 'open', 'laugh'); }
  },

  remove() {
    this.root.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    this.el.removeObject3D('mesh');
  },
});
