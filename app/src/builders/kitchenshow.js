/**
 * The things in the kitchen, as a little play at one kitchen counter close to
 * the child (tools/build/kitchenthings.js). Nothing else is in the room.
 *
 *   kitchenshow   the counter, the tiled wall behind it with one shelf, the
 *                 fridge at its end, Mummy and her little girl behind the
 *                 counter, the eight things, and what everybody does on each
 *                 step
 *
 * Everything is drawn here, as in a picture book: one colour to a thing. The
 * things are much bigger than life (a pressure cooker half a metre tall), like
 * toys on a table, so that each is read from where the child stands; Mummy and
 * the girl are dolls with big kind faces, so the big things look right beside
 * them. Only their top halves are ever seen: the counter hides the rest, and
 * they glide along behind it.
 *
 * One thing is on the counter at a time, in the middle, and does its job at
 * the moment the voice says it: the stove lights blue under a pot whose lid
 * rattles; the cooker hisses and then whistles; the rolling pin rolls a ball of
 * dough into a round roti; the roti browns on the tawa and puffs up; the food
 * arrives in the thali; the matka is wet with cool drops; the matka's tap fills
 * the glass and the girl drinks from hers; the fridge opens and cold air rolls
 * out. At the end all eight stand in a row and each hops as it is named.
 *
 * Nothing points at anything: a round of light on the wall is behind the thing
 * of the moment, and a thing already taught that is needed again (the stove
 * under the cooker and the tawa, the matka over the glass) is washed pale.
 *
 * Everything moves on the step's own clock (lesson-seconds.js): every headset
 * shows the same moment, and Pause holds it.
 *
 * `whistle` makes a second, empty thing of this: a lesson object that only
 * calls for its own sound (the cooker's whistle) at that second of its step.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.3) => clamp01(Math.min((t - from) / soft, (to - t) / soft));
const lerp = (a, b, k) => a + (b - a) * k;
/** The size of something popping up from second `at`: a little over, then itself. */
const pop = (t, at = 0, long = 0.45) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : (0.2 + 0.8 * smooth(u)) * (1 + 0.16 * Math.sin(Math.PI * u)); };
/** One hop of `high` metres beginning at second `at`. */
const hop = (t, at, high = 0.08, long = 0.5) => { const u = (t - at) / long; return u <= 0 || u >= 1 ? 0 : high * Math.sin(Math.PI * u); };

/** The language the class is hearing: the folder of the clip the narrator is playing, or else the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/* -------------------------------------------------------------- places -- */

/** The top of the counter. */
const TOP = 0.72;
/** Where the thing of the moment stands on it. */
const HERO = { x: -0.22, z: -1.48 };
/** The things are drawn at a size that suits a doll's kitchen, and stood on the counter this much bigger. */
const BIG = 1.1;
/** Where the people stand, behind the counter, and where the tiled wall is. */
const BACK = -2.02, WALL = -2.3;
const COUNTER = { left: -1.34, right: 0.76, front: -1.16, back: -1.84 };
/** The fridge, on its wooden stand beside the wall; `z` is its middle, its door is at the wall's own depth. */
const FRIDGE = { x: 1.53, z: -2.6, wide: 0.7, high: 1.46, deep: 0.6, lift: 0.3 };
/** How high above its own foot the stove holds a pot. */
const ON = 0.27;
/** A burner is this far from the middle of the stove. */
const BURNER = 0.29;
/** The matka's stool. */
const STOOL = 0.3;
/** The stool of the matka when it is the thing taught: lower, so that its lid stays clear of its name. */
const STOOL_LOW = 0.2;
/** Which way the cooker's long handle points: to the child's left, and a little away. */
const COOKER_TURN = Math.PI - 0.45;

/** Where Mummy and the girl stand on each step, across the counter. */
const MUM_AT = { hello: -0.84, stove: -1.2, cooker: -1.3, rolling: HERO.x, tawa: -1.14, thali: HERO.x, matka: -1.04, glass: -1.26, fridge: -0.1, bye: -0.84 };
/** Where Mummy has got to by the end of a step on which she moves. */
const MUM_END = { stove: -1.46 };
const KID_AT = { hello: 0.3, stove: 0.58, cooker: 0.6, rolling: 0.54, tawa: 0.58, thali: 0.42, matka: 0.24, glass: 0.5, fridge: 0.72, bye: 0.42 };

/**
 * The row at the end stands in two tiers, like a class photograph: the front
 * tier on the counter, the back tier on a wooden step at the counter's back.
 */
const RISE = 0.2;
const TIER = [{ z: -1.34, up: 0 }, { z: -1.69, up: RISE }];
/** How much higher the girl's stool is on that step, so that she sees over the row. */
const STEP_UP = 0.26;
/** The row: each thing's place across the counter, its tier, and its size. */
const ROW = [
  ['stove', -1.12, 1, 0.5],
  ['cooker', -0.66, 0, 0.62],
  ['rolling', -0.54, 1, 0.56],
  ['tawa', -0.16, 0, 0.5],
  ['thali', 0.11, 1, 0.62],
  ['matka', 0.34, 0, 0.52],
  ['glass', 0.59, 0, 0.85],
  ['fridge'],
];

/* ------------------------------------------------------------- drawing -- */

const PAGE = new THREE.Color('#ffefd2');
const mixed = new THREE.Color();
/** How far towards the page's own colour everything now being drawn is washed. */
let wash = 0;
const C = (hex) => (wash ? `#${mixed.set(hex).lerp(PAGE, wash).getHexString()}` : hex);

const part = (geometry, x, y, z, color, turn, shade) => ({ geometry, matrix: place(x, y, z, turn ?? {}), color: C(color), shade });
const cyl = (rt, rb, h, x, y, z, color, turn, shade, sides = 28) => part(new THREE.CylinderGeometry(rt, rb, h, sides), x, y, z, color, turn, shade);
const tube = (r, h, x, y, z, color, turn, shade) => part(new THREE.CylinderGeometry(r, r, h, 40, 1, true), x, y, z, color, turn, shade);
const ball = (r, x, y, z, color, turn, shade) => part(new THREE.SphereGeometry(r, 22, 14), x, y, z, color, turn, shade);
const slab = (w, h, d, x, y, z, color, turn, shade) => part(new THREE.BoxGeometry(w, h, d), x, y, z, color, turn, shade);
const spun = (outline, x, y, z, color, turn, shade, sides = 44) => part(new THREE.LatheGeometry(outline.map(([r, h]) => new THREE.Vector2(r, h)), sides), x, y, z, color, turn, shade);
const ring = (R, r, x, y, z, color, turn, arc = TAU) => part(new THREE.TorusGeometry(R, r, 8, 30, arc), x, y, z, color, turn);

let steelStuff = null, litStuff = null;
/** Steel: it shines a little. */
const steel = () => (steelStuff ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.42, side: THREE.DoubleSide }));
/** Things that are lit from inside (the open fridge) and so are never in shade. */
const lit = () => (litStuff ??= new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false, side: THREE.DoubleSide }));

/** Parts as one thing. */
function made(parts, { material = flatMaterial(), cast = true, take = false } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.userData.castShadow = cast;
  mesh.userData.receiveShadow = take;
  return mesh;
}

function painted(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  paint(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** The same answer for the same number every time, from 0 to 1. */
const whim = (n) => { const s = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); };

let puffMap = null, starMap = null, glowMap = null, tileMap = null, spotMap = null;
const puffPicture = () => (puffMap ??= painted(96, 96, (c) => {
  const soft = c.createRadialGradient(48, 48, 0, 48, 48, 48);
  soft.addColorStop(0, 'rgba(255,255,255,0.95)'); soft.addColorStop(0.45, 'rgba(255,255,255,0.6)'); soft.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = soft; c.fillRect(0, 0, 96, 96);
}));
const starPicture = () => (starMap ??= painted(96, 96, (c) => {
  c.translate(48, 48);
  c.fillStyle = '#ffffff';
  c.beginPath();
  for (let k = 0; k < 8; k += 1) { const a = (k / 8) * TAU, far = k % 2 ? 9 : 44; c.lineTo(Math.cos(a) * far, Math.sin(a) * far); }
  c.fill();
}));
const glowPicture = () => (glowMap ??= painted(128, 128, (c) => {
  const soft = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  soft.addColorStop(0, 'rgba(255,255,255,1)'); soft.addColorStop(0.55, 'rgba(255,255,255,0.55)'); soft.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = soft; c.fillRect(0, 0, 128, 128);
}));
/** Four wall tiles, each a breath different from the next, with pale lines between. */
const tilePicture = () => (tileMap ??= painted(256, 256, (c) => {
  const tints = ['#bfe5df', '#b6e0d9', '#c6e9e3', '#bbe3dc'];
  for (let i = 0; i < 4; i += 1) { c.fillStyle = tints[i]; c.fillRect((i % 2) * 128, (i >> 1) * 128, 128, 128); }
  c.fillStyle = '#e4f5f1';
  for (const at of [0, 128]) { c.fillRect(at - 3, 0, 6, 256); c.fillRect(0, at - 3, 256, 6); }
  c.fillRect(253, 0, 3, 256); c.fillRect(0, 253, 256, 3);
}));
/** The brown spots a roti gets on the fire, to be laid round a ball. */
const spotPicture = () => (spotMap ??= painted(512, 256, (c) => {
  for (let i = 0; i < 46; i += 1) {
    const x = whim(i) * 512, y = whim(i + 60) * 200 + 10, r = 7 + whim(i + 120) * 13;
    c.fillStyle = whim(i + 9) > 0.6 ? 'rgba(122,70,26,0.9)' : 'rgba(170,108,46,0.85)';
    c.beginPath(); c.ellipse(x, y, r * 1.5, r * 0.7, whim(i + 33) * 3, 0, TAU); c.fill();
  }
}));

function sprite(map, color = '#ffffff', additive = false) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
  s.userData.castShadow = false; s.userData.receiveShadow = false;
  s.renderOrder = 6;
  s.visible = false;
  return s;
}

/* ------------------------------------------------------------ the room -- */

const WOOD = '#dba05c', TEAL = '#1f837d', TEAL_LIGHT = '#35a098', TEAL_DARK = '#17605b', CREAM = '#fff6e6', GOLD = '#f3bd3a', STEEL = '#d5dee3', IRON = '#24272c';

function counter() {
  const { left, right, front, back } = COUNTER;
  const wide = right - left, deep = front - back, cx = (left + right) / 2, cz = (front + back) / 2;
  const group = new THREE.Group();
  const parts = [
    slab(wide, 0.6, deep, cx, 0.38, cz, TEAL, {}, [0.84, 1.02]),
    slab(wide - 0.08, 0.08, deep - 0.06, cx, 0.04, cz, TEAL_DARK),
  ];
  const doors = 4, each = (wide - 0.12) / doors;
  for (let i = 0; i < doors; i += 1) {
    const x = left + 0.06 + each * (i + 0.5);
    parts.push(slab(each - 0.06, 0.46, 0.02, x, 0.39, front + 0.008, TEAL_LIGHT, {}, [0.9, 1.04]));
    parts.push(ball(0.024, x + (i % 2 ? -1 : 1) * (each / 2 - 0.1), 0.585, front + 0.03, CREAM));
  }
  group.add(made(parts));
  group.add(made([slab(wide + 0.1, 0.06, deep + 0.08, cx, TOP - 0.03, cz + 0.01, WOOD, {}, [0.86, 1.02])], { take: true }));
  return group;
}

/** The tiled wall behind the counter, with rounded corners, and its one shelf of jars. */
function wall() {
  const group = new THREE.Group();
  const x0 = COUNTER.left - 0.78, x1 = 0.94, y0 = 0.02, y1 = 1.7, r = 0.14;
  const shape = new THREE.Shape();
  shape.moveTo(x0 + r, y0); shape.lineTo(x1 - r, y0); shape.quadraticCurveTo(x1, y0, x1, y0 + r);
  shape.lineTo(x1, y1 - r); shape.quadraticCurveTo(x1, y1, x1 - r, y1); shape.lineTo(x0 + r, y1);
  shape.quadraticCurveTo(x0, y1, x0, y1 - r); shape.lineTo(x0, y0 + r); shape.quadraticCurveTo(x0, y0, x0 + r, y0);
  const tiles = tilePicture();
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
  tiles.repeat.set(1 / 0.46, 1 / 0.46);
  const panel = new THREE.Mesh(new THREE.ShapeGeometry(shape, 12), new THREE.MeshBasicMaterial({ map: tiles, fog: false, toneMapped: false }));
  panel.position.z = WALL;
  panel.userData.castShadow = false; panel.userData.receiveShadow = false;
  group.add(panel);
  // The shelf, over the girl's head, and three jars.
  const sx = 0.5, sy = 1.43, sz = WALL + 0.1;
  const parts = [
    slab(0.66, 0.035, 0.2, sx, sy, sz, '#e9b877', {}, [0.86, 1.04]),
    slab(0.03, 0.1, 0.16, sx - 0.25, sy - 0.065, sz, '#d39a57'),
    slab(0.03, 0.1, 0.16, sx + 0.25, sy - 0.065, sz, '#d39a57'),
  ];
  [['#f08a6c', -0.2], ['#f6c443', 0], ['#fff3d6', 0.2]].forEach(([colour, dx]) => {
    parts.push(cyl(0.062, 0.058, 0.13, sx + dx, sy + 0.083, sz, colour, {}, [0.88, 1.05]));
    parts.push(cyl(0.066, 0.066, 0.03, sx + dx, sy + 0.163, sz, '#c9824a'));
  });
  group.add(made(parts, { cast: false }));
  return group;
}

function fridge() {
  const { wide: W, high: H, deep: D, lift } = FRIDGE;
  const OUT = '#f6c3b0', MINT = '#f0a48c', MINT_DARK = '#dc8469', INSIDE = '#f6fcff', LEG = '#b9824a';
  const group = new THREE.Group();
  group.add(made([
    slab(W, H, 0.03, 0, H / 2, -D / 2 + 0.015, OUT),
    slab(0.035, H, D, -(W / 2 - 0.0175), H / 2, 0, OUT, {}, [0.9, 1.03]),
    slab(0.035, H, D, W / 2 - 0.0175, H / 2, 0, OUT, {}, [0.9, 1.03]),
    slab(W, 0.035, D, 0, H - 0.0175, 0, OUT),
    slab(W, 0.07, D, 0, 0.035, 0, MINT_DARK),
    // Its wooden stand.
    slab(W + 0.1, 0.05, D + 0.06, 0, -0.025, 0, '#cf9552', {}, [0.86, 1.03]),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => slab(0.06, lift - 0.05, 0.06, sx * (W / 2 - 0.01), -(lift + 0.05) / 2, sz * (D / 2 - 0.02), LEG)),
    slab(W - 0.04, 0.04, 0.04, 0, -lift * 0.62, D / 2 - 0.02, LEG),
  ]));

  // What is inside: shelves, milk, fruit and vegetables, all in the fridge's own light.
  const inside = new THREE.Group();
  const shelves = [0.4, 0.76, 1.1];
  const lining = [
    slab(W - 0.07, H - 0.1, 0.006, 0, H / 2 + 0.015, -D / 2 + 0.034, INSIDE),
    slab(0.006, H - 0.1, D - 0.07, -(W / 2 - 0.038), H / 2 + 0.015, 0, '#e6f4fb'),
    slab(0.006, H - 0.1, D - 0.07, W / 2 - 0.038, H / 2 + 0.015, 0, '#e6f4fb'),
    slab(W - 0.07, 0.006, D - 0.07, 0, 0.073, 0, '#dceff8'),
    ...shelves.map((y) => slab(W - 0.08, 0.016, D - 0.16, 0, y, -0.03, '#a9dbf0')),
  ];
  const food = [];
  const on = (i) => shelves[i] + 0.008;
  // Top shelf: two bottles of milk and a bowl of curd.
  for (const [x, z] of [[-0.2, -0.06], [-0.06, 0.0]]) {
    food.push(cyl(0.052, 0.055, 0.17, x, on(2) + 0.085, z, '#ffffff', {}, [0.9, 1.02]));
    food.push(cyl(0.03, 0.05, 0.05, x, on(2) + 0.195, z, '#ffffff'));
    food.push(cyl(0.034, 0.034, 0.03, x, on(2) + 0.235, z, '#2f7be0'));
  }
  food.push(spun([[0, 0], [0.06, 0], [0.095, 0.07], [0.09, 0.07], [0, 0.07]], 0.17, on(2), -0.02, '#d5dee3'));
  food.push(cyl(0.085, 0.085, 0.008, 0.17, on(2) + 0.068, -0.02, '#fffdf4'));
  // Middle shelf: fruit.
  food.push(ball(0.062, -0.24, on(1) + 0.06, 0.0, '#e2352b', {}, [0.85, 1.05]));
  food.push(slab(0.012, 0.03, 0.012, -0.24, on(1) + 0.13, 0.0, '#6a4526'));
  food.push(ball(0.06, -0.1, on(1) + 0.058, 0.02, '#f5921e', {}, [0.88, 1.05]));
  food.push(ball(0.062, 0.035, on(1) + 0.058, -0.02, '#f7c531', { sx: 1.25, sy: 0.92 }, [0.9, 1.04]));
  for (let k = 0; k < 3; k += 1) food.push(part(new THREE.TorusGeometry(0.085, 0.022, 8, 14, Math.PI * 0.8), 0.22, on(1) + 0.03 + k * 0.012, 0.02 - k * 0.03, '#ffd83a', { rz: Math.PI * 0.1, rx: -0.3 + k * 0.25 }));
  // Bottom shelf: vegetables.
  for (const [x, z] of [[-0.24, 0.02], [-0.17, -0.05]]) {
    food.push(part(new THREE.ConeGeometry(0.035, 0.2, 12), x, on(0) + 0.035, z, '#f07a1c', { rz: Math.PI / 2 }));
    food.push(ball(0.03, x + 0.11, on(0) + 0.035, z, '#4aa53c', { sx: 1.4 }));
  }
  food.push(ball(0.055, -0.02, on(0) + 0.052, 0.0, '#e03a2c', { sy: 0.9 }, [0.86, 1.05]));
  food.push(ball(0.012, -0.02, on(0) + 0.103, 0.0, '#3f9a3a'));
  food.push(ball(0.085, 0.14, on(0) + 0.08, -0.03, '#7ec850', {}, [0.8, 1.08]));
  food.push(ball(0.05, 0.27, on(0) + 0.05, 0.03, '#7a3fa8', { sy: 1.35, rz: 0.5 }, [0.86, 1.05]));
  // The floor of the fridge: a slice of watermelon.
  food.push(part(new THREE.SphereGeometry(0.13, 20, 12, 0, Math.PI), -0.12, 0.085, 0.0, '#2f8f3f', { rx: -Math.PI / 2, rz: 0.2 }));
  food.push(part(new THREE.CircleGeometry(0.118, 20), -0.12, 0.09, 0.0, '#f0445a', { rx: -Math.PI / 2 }));
  inside.add(made(lining, { material: lit(), cast: false }));
  const eats = made(food, { material: lit(), cast: false });
  eats.scale.x = 0.93;
  inside.add(eats);
  inside.visible = false;
  group.add(inside);

  // The door, hung on its right edge.
  const door = new THREE.Group();
  door.position.set(W / 2, 0, D / 2);
  door.add(made([
    slab(W, H - 0.02, 0.06, -W / 2, H / 2, 0.03, MINT, {}, [0.9, 1.04]),
    slab(W, 0.014, 0.064, -W / 2, 1.03, 0.03, MINT_DARK),
    slab(0.04, 0.44, 0.035, -W + 0.1, 0.78, 0.09, '#6f838d'),
    slab(0.04, 0.03, 0.04, -W + 0.1, 0.98, 0.07, '#8b9da6'),
    slab(0.04, 0.03, 0.04, -W + 0.1, 0.58, 0.07, '#8b9da6'),
    slab(0.04, 0.2, 0.035, -W + 0.1, 1.2, 0.09, '#6f838d'),
    cyl(0.03, 0.03, 0.012, -0.2, 1.28, 0.064, '#fff6e6', { rx: Math.PI / 2 }),
    cyl(0.026, 0.026, 0.012, -0.3, 1.2, 0.064, '#f6c443', { rx: Math.PI / 2 }),
  ]));
  // Its inner side: a pale lining and two racks of bottles.
  const racks = [slab(W - 0.08, H - 0.14, 0.02, -W / 2, H / 2, -0.012, INSIDE)];
  for (const y of [0.42, 0.92]) {
    racks.push(slab(W - 0.14, 0.09, 0.08, -W / 2, y, -0.06, '#cfeaf7'));
    [['#f5921e', -0.19], ['#4aa53c', -0.34], ['#f6c443', -0.49]].forEach(([colour, x]) => {
      racks.push(cyl(0.035, 0.038, 0.16, x, y + 0.1, -0.06, colour));
      racks.push(cyl(0.02, 0.03, 0.05, x, y + 0.2, -0.06, '#ffffff'));
    });
  }
  const within = made(racks, { material: lit(), cast: false });
  within.visible = false;
  door.add(within);
  group.add(door);

  group.position.set(FRIDGE.x, lift, FRIDGE.z);
  return { group, door, inside, within };
}

/* ----------------------------------------------------------- the things -- */

function stove(pale) {
  wash = pale ? 0.6 : 0;
  const W = 1.16, D = 0.5, parts = [];
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) parts.push(cyl(0.032, 0.04, 0.05, sx * (W / 2 - 0.1), 0.025, sz * (D / 2 - 0.08), IRON));
  parts.push(slab(W, 0.115, D, 0, 0.1075, 0, STEEL, {}, [0.82, 1.06]));
  parts.push(slab(W - 0.05, 0.012, D - 0.05, 0, 0.171, 0, '#b3bec5'));
  parts.push(slab(W - 0.14, 0.05, 0.012, 0, 0.105, D / 2 + 0.004, '#f3bd3a'));
  for (const s of [-1, 1]) {
    const x = s * BURNER;
    parts.push(cyl(0.16, 0.16, 0.014, x, 0.184, 0, '#3b3f45'));
    parts.push(cyl(0.06, 0.075, 0.04, x, 0.205, 0, '#c9a548'));
    for (let k = 0; k < 4; k += 1) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      parts.push(slab(0.1, ON - 0.184, 0.022, x + Math.cos(a) * 0.14, (ON + 0.184) / 2, Math.sin(a) * 0.14, IRON, { ry: -a }));
    }
    parts.push(cyl(0.05, 0.05, 0.04, x, 0.105, D / 2 + 0.03, IRON, { rx: Math.PI / 2 }));
    parts.push(slab(0.013, 0.05, 0.008, x, 0.115, D / 2 + 0.052, '#ffffff'));
  }
  wash = 0;
  const group = new THREE.Group();
  group.add(made(parts, { material: steel() }));
  return group;
}

/** The ring of blue flame on one burner. Its foot is the burner's top. */
function flame() {
  const parts = [];
  for (let k = 0; k < 12; k += 1) {
    const a = (k / 12) * TAU, lean = { rz: -Math.cos(a) * 0.62, rx: Math.sin(a) * 0.62 };
    parts.push(part(new THREE.ConeGeometry(0.036, 0.15, 8), Math.cos(a) * 0.115, 0.07, Math.sin(a) * 0.115, '#2f7bff', lean));
    parts.push(part(new THREE.ConeGeometry(0.018, 0.085, 6), Math.cos(a) * 0.105, 0.045, Math.sin(a) * 0.105, '#bfe2ff', lean));
  }
  const mesh = new THREE.Mesh(mergeParts(parts), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false, transparent: true, opacity: 0.94 }));
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  mesh.visible = false;
  return mesh;
}

function pot() {
  const group = new THREE.Group();
  group.add(made([
    spun([[0, 0], [0.15, 0], [0.19, 0.04], [0.205, 0.12], [0.2, 0.19], [0.175, 0.235], [0.19, 0.25]], 0, 0, 0, '#dfe7eb', {}, [0.78, 1.06]),
    ring(0.038, 0.01, -0.222, 0.2, 0, '#c2ccd2'), ring(0.038, 0.01, 0.222, 0.2, 0, '#c2ccd2'),
  ], { material: steel() }));
  const lid = made([
    spun([[0.196, 0], [0.19, 0.012], [0.12, 0.04], [0.04, 0.052], [0, 0.052]], 0, 0, 0, '#cfd9de', {}, [0.86, 1.06]),
    ball(0.032, 0, 0.08, 0, IRON),
  ], { material: steel() });
  lid.position.y = 0.25;
  group.add(lid);
  return { group, lid };
}

function cooker() {
  const group = new THREE.Group(), body = new THREE.Group();
  body.add(made([
    spun([[0, 0], [0.2, 0], [0.218, 0.02], [0.218, 0.29], [0.23, 0.3], [0.23, 0.325], [0.215, 0.345], [0.15, 0.38], [0.05, 0.395], [0, 0.395]], 0, 0, 0, '#dfe7eb', {}, [0.78, 1.06]),
    tube(0.2195, 0.022, 0, 0.21, 0, '#f8fbfc'),
    slab(0.34, 0.042, 0.064, 0.385, 0.297, 0, IRON),
    slab(0.34, 0.036, 0.058, 0.385, 0.34, 0, '#34383e'),
    slab(0.09, 0.042, 0.064, -0.262, 0.297, 0, IRON),
    cyl(0.021, 0.021, 0.022, -0.1, 0.378, 0.06, '#e23b2e'),
    cyl(0.018, 0.022, 0.04, 0, 0.41, 0, '#b9c3c9'),
  ], { material: steel() }));
  const weight = made([
    cyl(0.042, 0.035, 0.05, 0, 0.028, 0, IRON), cyl(0.03, 0.042, 0.02, 0, 0.063, 0, IRON), ball(0.021, 0, 0.082, 0, IRON),
    slab(0.1, 0.014, 0.014, 0, 0.04, 0, '#b9c3c9'),
  ], { material: steel() });
  weight.position.y = 0.425;
  body.add(weight);
  body.rotation.y = COOKER_TURN;
  group.add(body);
  return { group, body, weight };
}

/** The board, the rolling pin and the dough, on a board tipped a little towards the child. */
function rolling() {
  const group = new THREE.Group(), board = new THREE.Group();
  board.add(made([
    cyl(0.34, 0.34, 0.045, 0, 0.0825, 0, '#b9733c', {}, [0.86, 1.04], 44),
    cyl(0.345, 0.345, 0.014, 0, 0.064, 0, '#8f5a2e', {}, undefined, 44),
    ...[0, 1, 2].map((k) => cyl(0.045, 0.05, 0.06, Math.cos(k * TAU / 3 + 0.5) * 0.24, 0.03, Math.sin(k * TAU / 3 + 0.5) * 0.24, '#8f5a2e')),
  ], { take: true }));
  const dough = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16), new THREE.MeshStandardMaterial({ color: '#fbe9c2', roughness: 0.95 }));
  dough.userData.receiveShadow = false;
  board.add(dough);
  const pin = made([
    spun([[0, -0.47], [0.02, -0.47], [0.027, -0.45], [0.021, -0.42], [0.02, -0.33], [0.034, -0.31], [0.046, -0.2], [0.05, 0], [0.046, 0.2], [0.034, 0.31], [0.02, 0.33], [0.021, 0.42], [0.027, 0.45], [0.02, 0.47], [0, 0.47]], 0, 0, 0, '#f2b566', { rz: Math.PI / 2 }, [0.86, 1.05], 20),
    cyl(0.047, 0.047, 0.016, -0.22, 0, 0, '#c2512c', { rz: Math.PI / 2 }), cyl(0.047, 0.047, 0.016, 0.22, 0, 0, '#c2512c', { rz: Math.PI / 2 }),
  ]);
  board.add(pin);
  board.rotation.x = 0.3;
  group.add(board);
  return { group, board, dough, pin, top: 0.105 };
}

function tawa() {
  const group = new THREE.Group(), pan = new THREE.Group();
  pan.add(made([
    spun([[0, 0.014], [0.2, 0.002], [0.3, 0.014], [0.34, 0.04], [0.346, 0.046], [0.34, 0.054], [0.3, 0.03], [0.2, 0.018], [0, 0.026]], 0, 0, 0, '#2b2d33', {}, [0.85, 1.15]),
    cyl(0.016, 0.018, 0.34, 0.5, 0.062, 0, '#1c1e22', { rz: -(Math.PI / 2 - 0.12) }),
    cyl(0.027, 0.027, 0.16, 0.63, 0.078, 0, '#9a6230', { rz: -(Math.PI / 2 - 0.12) }),
  ]));
  pan.rotation.y = -2.5;
  group.add(pan);
  // The roti: a ball pressed flat, with its brown spots laid round it.
  const roti = new THREE.Group();
  const bread = new THREE.Mesh(new THREE.SphereGeometry(0.22, 30, 18), new THREE.MeshStandardMaterial({ color: '#f1dcae', roughness: 0.95 }));
  const spots = new THREE.Mesh(new THREE.SphereGeometry(0.2215, 30, 18), new THREE.MeshStandardMaterial({ map: spotPicture(), transparent: true, opacity: 0, roughness: 0.95, depthWrite: false }));
  spots.userData.castShadow = false; spots.userData.receiveShadow = false;
  bread.userData.receiveShadow = false;
  roti.add(bread, spots);
  return { group, pan, roti, spots, top: 0.026 };
}

function thali() {
  const group = new THREE.Group();
  group.add(made([
    spun([[0, 0.008], [0.29, 0.008], [0.33, 0.02], [0.36, 0.05], [0.366, 0.053], [0.36, 0.06], [0.325, 0.03], [0.29, 0.018], [0, 0.018]], 0, 0, 0, '#e3eaee', {}, [0.86, 1.06]),
  ], { material: steel() }));
  const bowl = (x, z, colour, bits) => {
    const g = new THREE.Group();
    g.add(made([spun([[0, 0.004], [0.062, 0.004], [0.088, 0.05], [0.093, 0.068], [0.088, 0.068], [0.08, 0.05], [0.056, 0.012], [0, 0.012]], 0, 0, 0, '#d2dbe0', {}, [0.84, 1.06], 28)], { material: steel() }));
    g.add(made([
      cyl(0.08, 0.08, 0.008, 0, 0.055, 0, colour),
      ...bits.map(([bx, bz, bc]) => ball(0.014, bx, 0.06, bz, bc, { sy: 0.6 })),
    ], { cast: false }));
    g.position.set(x, 0.018, z);
    return g;
  };
  const dal = bowl(-0.18, -0.16, '#f1b62e', [[-0.03, 0.01, '#4aa53c'], [0.02, -0.03, '#d4402c'], [0.03, 0.03, '#4aa53c']]);
  const sabzi = bowl(0.0, -0.23, '#5aa646', [[-0.03, 0.0, '#f58a2a'], [0.03, 0.02, '#f58a2a'], [0.0, -0.035, '#f7d04a'], [0.035, -0.03, '#f58a2a']]);
  const kheer = bowl(0.18, -0.16, '#fff3dc', [[-0.02, 0.02, '#c98a4b'], [0.03, -0.01, '#3f9a3a'], [0.0, -0.03, '#c98a4b']]);
  const rice = new THREE.Group();
  rice.add(made([part(new THREE.SphereGeometry(0.105, 20, 12, 0, TAU, 0, Math.PI / 2), 0, 0, 0, '#fffdf5', { sy: 0.62 }, [0.88, 1.03]), ball(0.014, 0.02, 0.064, 0.01, '#3f9a3a', { sy: 0.5 })]));
  rice.position.set(0.15, 0.018, 0.07);
  const roti = new THREE.Group();
  const fold = (x, z, turn, lift) => [
    part(new THREE.CylinderGeometry(0.135, 0.135, 0.014, 24, 1, false, 0, Math.PI), x, 0.012 + lift, z, '#f0d9a8', { ry: turn }),
    ...[[0.05, 0.03], [0.09, -0.02], [0.03, -0.06], [0.07, 0.07]].map(([a, b]) => cyl(0.014, 0.014, 0.004, x + a, 0.021 + lift, z + b, '#a9713a')),
  ];
  roti.add(made([...fold(-0.2, 0.08, 0.2, 0), ...fold(-0.17, 0.1, -0.25, 0.012)], { cast: false }));
  roti.position.y = 0.018;
  const salad = new THREE.Group();
  salad.add(made([
    cyl(0.04, 0.04, 0.012, -0.05, 0.012, 0.0, '#e2402c'), cyl(0.024, 0.024, 0.014, -0.05, 0.013, 0.0, '#f47a5c'),
    cyl(0.034, 0.034, 0.012, 0.03, 0.012, 0.02, '#58a646'), cyl(0.024, 0.024, 0.014, 0.03, 0.013, 0.02, '#cfe9a8'),
    part(new THREE.SphereGeometry(0.036, 12, 8, 0, Math.PI), 0.0, 0.012, -0.06, '#f7d53a', { rx: -Math.PI / 2, rz: 0.4 }),
  ], { cast: false }));
  salad.position.set(0.02, 0.018, 0.23);
  const foods = [roti, rice, dal, sabzi, kheer, salad];
  group.add(...foods);
  return { group, foods };
}

/** The matka on its wooden stool, its lid on, a tap low on its side. `pale`: washed, for the step that is the glass's. */
function matka(pale, stool = STOOL) {
  wash = pale ? 0.56 : 0;
  const k = 0.85, CLAY = '#c4552d', group = new THREE.Group();
  const legs = [];
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * TAU + Math.PI / 4;
    legs.push(cyl(0.022, 0.026, stool + 0.01, Math.cos(a) * 0.21, stool / 2, Math.sin(a) * 0.21, '#b9824a', { rz: Math.cos(a) * 0.16, rx: -Math.sin(a) * 0.16 }));
  }
  const tapAt = 0.3 * k, reach = 0.298 * k, turn = 0.5;
  const out = (far, y, colour, r, long, lean) => cyl(r, r, long, Math.cos(turn) * far, stool - 0.03 + y, Math.sin(turn) * far, colour, lean);
  group.add(made([
    ...legs,
    ring(0.175, 0.026, 0, stool, 0, '#c8935a', { rx: Math.PI / 2 }),
    ring(0.215, 0.016, 0, stool * 0.45, 0, '#b9824a', { rx: Math.PI / 2 }),
    spun([[0, 0], [0.09, 0], [0.13, 0.015], [0.22, 0.08], [0.285, 0.2], [0.3, 0.3], [0.28, 0.4], [0.21, 0.49], [0.14, 0.54], [0.125, 0.57], [0.13, 0.6], [0.165, 0.625], [0.17, 0.635], [0.155, 0.64], [0.12, 0.61]].map(([r, y]) => [r * k, y * k]), 0, stool - 0.03, 0, CLAY, {}, [0.74, 1.1]),
    ...Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * TAU; return ball(0.015, Math.cos(a) * 0.288 * k, stool - 0.03 + 0.4 * k, Math.sin(a) * 0.288 * k, '#fff3dc', { sy: 0.9 }); }),
    ...Array.from({ length: 18 }, (_, i) => { const a = ((i + 0.5) / 18) * TAU; return ball(0.01, Math.cos(a) * 0.26 * k, stool - 0.03 + 0.45 * k, Math.sin(a) * 0.26 * k, '#f6c443'); }),
    // The tap: out from the side, a spout down, a red lever up.
    part(new THREE.CylinderGeometry(0.02, 0.022, 0.13, 14), Math.cos(turn) * (reach + 0.05), stool - 0.03 + tapAt, Math.sin(turn) * (reach + 0.05), '#c7d1d6', { rz: Math.PI / 2, ry: -turn }),
    out(reach + 0.105, tapAt - 0.03, '#c7d1d6', 0.017, 0.06),
    out(reach + 0.07, tapAt + 0.035, '#e23b2e', 0.012, 0.05),
    part(new THREE.SphereGeometry(0.018, 10, 8), Math.cos(turn) * (reach + 0.07), stool - 0.03 + tapAt + 0.065, Math.sin(turn) * (reach + 0.07), '#e23b2e'),
  ]));
  const lid = made([
    spun([[0.17 * k, 0], [0.15 * k, 0.015], [0.06 * k, 0.04], [0, 0.045]], 0, 0, 0, '#b34a26', {}, [0.85, 1.08]),
    ball(0.03, 0, 0.062, 0, '#b34a26'),
  ]);
  lid.position.y = stool - 0.03 + 0.632 * k;
  group.add(lid);
  wash = 0;
  /** Where the water leaves the tap, from the matka's own foot. */
  const spout = { x: Math.cos(turn) * (reach + 0.105), y: stool - 0.03 + tapAt - 0.06, z: Math.sin(turn) * (reach + 0.105) };
  /** The middle of the belly, and how wide it is there. */
  const belly = { y: stool - 0.03 + 0.3 * k, r: 0.3 * k };
  return { group, lid, spout, belly };
}

/** The cool drops on the matka's belly: one mesh, which fades in. */
function dew(belly) {
  const parts = [];
  for (let i = 0; i < 34; i += 1) {
    const a = (whim(i) - 0.5) * 2.3 + Math.PI / 2, up = (whim(i + 40) - 0.45) * 0.26;
    const r = Math.sqrt(Math.max(0.01, belly.r * belly.r - up * up * 1.3)) + 0.003;
    parts.push(ball(0.006 + whim(i + 80) * 0.007, Math.cos(a) * r, belly.y + up, Math.sin(a) * r, '#8fd0ff', { sy: 1.6 }));
  }
  const mesh = new THREE.Mesh(mergeParts(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0, emissive: '#3fa9ff', emissiveIntensity: 0.3 }));
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  return mesh;
}

const WATER = '#3fa9ff';
/** A clear glass and the water in it. `size`: the girl's own glass is the same, small. */
function glass(size = 1) {
  const group = new THREE.Group(), H = 0.34, rt = 0.125, rb = 0.1;
  const clear = (opacity) => new THREE.MeshStandardMaterial({ color: '#e6f7ff', transparent: true, opacity, roughness: 0.08, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, H, 36, 1, true), clear(0.3));
  wall.position.y = H / 2;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(rb, rb * 0.97, 0.035, 36), clear(0.62));
  foot.position.y = 0.0175;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(rt, 0.007, 8, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, toneMapped: false }));
  lip.rotation.x = Math.PI / 2; lip.position.y = H;
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.094, 1, 30), new THREE.MeshStandardMaterial({ color: WATER, roughness: 0.2, transparent: true, opacity: 0.9, emissive: '#1f6fd0', emissiveIntensity: 0.25 }));
  water.geometry.translate(0, 0.5, 0);
  water.position.y = 0.036;
  for (const m of [wall, foot, lip, water]) { m.userData.castShadow = false; m.userData.receiveShadow = false; }
  water.renderOrder = 2; foot.renderOrder = 3; wall.renderOrder = 3; lip.renderOrder = 4;
  group.add(water, foot, wall, lip);
  group.scale.setScalar(size);
  /** Fill it: 0 empty, 1 full. */
  const fill = (k) => { water.visible = k > 0.01; water.scale.y = Math.max(0.01, k * (H - 0.07)); };
  fill(0);
  return { group, fill, high: H * size, size };
}

/* ----------------------------------------------------------- the people -- */

const INK = '#2a1a14';

/**
 * A face on a round head of radius `R` whose middle is `hu` above the neck:
 * every piece its own mesh, so one pair of eyes and one mouth is shown at a
 * time.
 */
function face(head, R, hu, { bindi = false } = {}) {
  const f = {};
  const zAt = (x, y) => Math.sqrt(Math.max(0.0001, R * R - x * x - y * y));
  const piece = (parts) => { const m = made(parts, { cast: false }); head.add(m); return m; };
  const ex = 0.35 * R, ey = 0.06 * R, ez = zAt(ex, ey);
  f.open = new THREE.Group();
  f.open.add(made([-1, 1].map((s) => ball(0.19 * R, s * ex, hu + ey, ez - 0.07 * R, '#ffffff', { sz: 0.55 })), { cast: false }));
  f.middles = made([-1, 1].flatMap((s) => [
    ball(0.118 * R, s * ex * 0.97, hu + ey - 0.01 * R, ez + 0.022 * R, '#1c1410', { sz: 0.55 }),
    ball(0.04 * R, s * ex * 0.97 + 0.04 * R, hu + ey + 0.04 * R, ez + 0.075 * R, '#ffffff'),
  ]), { cast: false });
  f.open.add(f.middles);
  f.open.add(made([-1, 1].map((s) => slab(0.27 * R, 0.036 * R, 0.02 * R, s * ex, hu + ey + 0.3 * R, zAt(ex, ey + 0.3 * R) + 0.004, INK, { rz: s * 0.1 })), { cast: false }));
  head.add(f.open);
  const arc = (s, turn, lift) => ({ geometry: new THREE.TorusGeometry(0.13 * R, 0.032 * R, 6, 16, Math.PI), matrix: place(s * ex, hu + ey + lift, ez + 0.02 * R, { rz: turn }), color: INK });
  f.shut = piece([-1, 1].map((s) => arc(s, Math.PI, 0.04 * R)));
  f.happy = piece([-1, 1].map((s) => arc(s, 0, -0.05 * R)));
  const my = -0.34 * R, mz = zAt(0, my) + 0.012 * R;
  f.smile = piece([{ geometry: new THREE.TorusGeometry(0.2 * R, 0.034 * R, 6, 20, Math.PI), matrix: place(0, hu + my + 0.06 * R, mz - 0.01 * R, { rz: Math.PI }), color: '#8a2a1e' }]);
  f.laugh = piece([
    { geometry: new THREE.CircleGeometry(0.25 * R, 22, Math.PI, Math.PI), matrix: place(0, hu + my + 0.07 * R, mz), color: '#5a1612' },
    { geometry: new THREE.CircleGeometry(0.13 * R, 16, Math.PI, Math.PI), matrix: place(0, hu + my - 0.09 * R, mz + 0.004, { sy: 0.55 }), color: '#f0707c' },
  ]);
  f.oh = piece([{ geometry: new THREE.CircleGeometry(0.11 * R, 18), matrix: place(0, hu + my - 0.06 * R, mz - 0.01 * R, { sy: 1.15 }), color: '#5a1612' }]);
  const cx = 0.6 * R, cy = -0.24 * R;
  piece([-1, 1].map((s) => ball(0.11 * R, s * cx, hu + cy, zAt(cx, cy) - 0.055 * R, '#f08a78', { sz: 0.4 })));
  if (bindi) piece([ball(0.05 * R, 0, hu + 0.44 * R, zAt(0, 0.44 * R) - 0.012 * R, '#d0102a', { sz: 0.5 })]);
  f.reach = 0.07 * R;
  return f;
}

/** Show one face: which eyes (`open`, `shut`, `happy`), which mouth (`smile`, `laugh`, `oh`). */
function look(who, eyes, mouth) {
  const f = who.face;
  f.open.visible = eyes === 'open'; f.shut.visible = eyes === 'shut'; f.happy.visible = eyes === 'happy';
  f.smile.visible = mouth === 'smile'; f.laugh.visible = mouth === 'laugh'; f.oh.visible = mouth === 'oh';
}

/** Where open eyes look: -1 is the child's left, 1 the child's right; `up` likewise. */
function gaze(who, side = 0, up = 0) {
  who.face.middles.position.set(side * who.face.reach, up * who.face.reach * 0.7, 0);
}

/**
 * A doll: Mummy in her sari, or (`kid`) her little girl in a frock, standing
 * on a stool nobody sees. Heights are from the floor.
 */
function person({ kid = false, skin = '#e3a878', hair = '#2b1a14', dress, sleeve, sash }) {
  const m = kid
    ? { hip: 0.62, shoulder: 0.9, sx: 0.155, neck: 0.975, R: 0.175, L: 0.235, arm: 0.04, hand: 0.054 }
    : { hip: 0.8, shoulder: 1.17, sx: 0.2, neck: 1.262, R: 0.2, L: 0.33, arm: 0.046, hand: 0.064 };
  const group = new THREE.Group(), torso = new THREE.Group();
  torso.position.y = m.hip;
  group.add(torso);
  const Y = (y) => y - m.hip;
  const outline = kid
    ? [[0.22, 0], [0.21, 0.4], [0.165, 0.7], [0.15, 0.8], [0.155, 0.86], [0.13, 0.92], [0.08, 0.955], [0.06, 0.97]]
    : [[0.26, 0], [0.25, 0.45], [0.2, 0.86], [0.185, 0.96], [0.2, 1.06], [0.2, 1.13], [0.17, 1.19], [0.1, 1.235], [0.07, 1.25]];
  const body = [
    spun(outline.map(([r, y]) => [r, Y(y)]), 0, 0, 0, dress, {}, [0.9, 1.04], 32),
    cyl(m.R * 0.3, m.R * 0.34, 0.07, 0, Y(m.neck), 0, skin),
  ];
  if (kid) {
    body.push(ring(0.082, 0.022, 0, Y(0.95), 0, '#ffffff', { rx: Math.PI / 2 }));
    for (const y of [0.84, 0.78]) body.push(ball(0.016, 0, Y(y), 0.153 + (0.84 - y) * 0.08, '#ffffff'));
  } else {
    const rz = 0.6, cy = Y(1.03);
    body.push(tube(0.212, 0.11, 0, cy, 0, sash, { rz }));
    for (const s of [-1, 1]) body.push(tube(0.2135, 0.016, -Math.sin(rz) * 0.055 * s, cy + Math.cos(rz) * 0.055 * s, 0, GOLD, { rz }));
    body.push(ring(0.09, 0.011, 0, Y(1.23), 0.012, GOLD, { rx: Math.PI / 2 }));
  }
  torso.add(made(body));

  const head = new THREE.Group();
  head.position.y = Y(m.neck);
  const R = m.R, hu = R * 0.93;
  const top = [
    ball(R, 0, hu, 0, skin, {}, [0.9, 1.04]),
    ball(R * 1.045, 0, hu + R * 0.1, -R * 0.17, hair),
    ball(R * 0.07, 0, hu - R * 0.1, R * 0.99, '#cf9264'),
  ];
  if (kid) {
    for (const s of [-1, 1]) {
      top.push(ball(R * 0.4, s * R * 1.2, hu + R * 0.5, -R * 0.1, hair));
      top.push(ball(R * 0.15, s * R * 0.95, hu + R * 0.62, -R * 0.02, '#e2352b'));
    }
    top.push(ball(R * 0.52, 0, hu + R * 0.66, R * 0.56, hair, { sx: 1.35, sy: 0.42, sz: 0.62 }));
  } else {
    top.push(ball(R * 0.46, 0, hu + R * 0.25, -R * 1.08, hair));
    for (const s of [-1, 1]) top.push(ball(R * 0.075, s * R * 1.03, hu - R * 0.3, R * 0.12, GOLD));
  }
  head.add(made(top));
  torso.add(head);
  const f = face(head, R, hu, { bindi: !kid });

  const arms = [-1, 1].map(() => {
    const up = made([
      ball(m.arm * 1.4, 0, 0, 0, sleeve),
      cyl(m.arm * 1.14, m.arm * 1.34, m.L * 0.5, 0, m.L * 0.25, 0, sleeve, {}, undefined, 14),
      cyl(m.arm, m.arm * 1.04, m.L * 0.5, 0, m.L * 0.75, 0, skin, {}, undefined, 14),
      ball(m.arm * 1.02, 0, m.L, 0, skin),
    ]);
    const lower = [cyl(m.arm * 0.84, m.arm, m.L, 0, m.L / 2, 0, skin, {}, undefined, 14), ball(m.hand, 0, m.L + m.hand * 0.5, 0, skin)];
    if (!kid) for (const [at, colour] of [[0.76, GOLD], [0.84, '#e2352b'], [0.92, GOLD]]) lower.push(ring(m.arm * 0.98, 0.009, 0, m.L * at, 0, colour, { rx: Math.PI / 2 }));
    const fore = made(lower);
    torso.add(up, fore);
    return { up, fore };
  });
  const S = [-1, 1].map((s) => new THREE.Vector3(s * m.sx, Y(m.shoulder), 0));
  return { group, torso, head, face: f, arms, S, m, hands: [new THREE.Vector3(), new THREE.Vector3()], kid };
}

const UP = new THREE.Vector3(0, 1, 0);
const _d = new THREE.Vector3(), _v = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Vector3(), _h = new THREE.Vector3(), _w = new THREE.Vector3();
const _m = new THREE.Matrix4();

function aim(mesh, from, to) {
  mesh.position.copy(from);
  _d.subVectors(to, from);
  if (_d.lengthSq() < 1e-8) return;
  mesh.quaternion.setFromUnitVectors(UP, _d.normalize());
}

/**
 * Put hand `i` (0: the one on the child's left, 1: on the child's right) at a
 * place measured from the doll's own feet, facing the way it faces; the elbow
 * finds its own place, down and out. Out of reach, the hand goes as far as it
 * can.
 */
function arm(who, i, x, y, z) {
  const S = who.S[i], L = who.m.L, side = i ? 1 : -1;
  _v.set(x - S.x, y - who.m.hip - S.y, z - S.z);
  let far = _v.length();
  const most = 2 * L * 0.998;
  if (far > most) { _v.multiplyScalar(most / far); far = most; }
  if (far < 0.03) { _v.set(0, -0.03, 0); far = 0.03; }
  _p.set(side * 0.75, -1, -0.5);
  _d.copy(_v).normalize();
  _p.addScaledVector(_d, -_p.dot(_d));
  if (_p.lengthSq() < 1e-6) _p.set(side, 0, 0);
  _p.normalize();
  const bow = Math.sqrt(Math.max(0, L * L - (far * far) / 4));
  _e.copy(S).addScaledVector(_v, 0.5).addScaledVector(_p, bow);
  _h.copy(S).add(_v);
  who.hands[i].copy(_h);
  aim(who.arms[i].up, S, _e);
  aim(who.arms[i].fore, _e, _h);
}

/** Put hand `i` at a place in the room. */
function reach(who, i, x, y, z) {
  who.group.updateMatrix(); who.torso.updateMatrix();
  _m.multiplyMatrices(who.group.matrix, who.torso.matrix).invert();
  _w.set(x, y, z).applyMatrix4(_m);
  arm(who, i, _w.x, _w.y + who.m.hip, _w.z);
}

/** Where hand `i` is in the room, after it has been put somewhere this frame. */
function handOf(who, i, out) {
  who.group.updateMatrix(); who.torso.updateMatrix();
  _m.multiplyMatrices(who.group.matrix, who.torso.matrix);
  return out.copy(who.hands[i]).applyMatrix4(_m);
}

/* -------------------------------------------------------------- the play -- */

AFRAME.registerComponent('kitchenshow', {
  schema: {
    /** What happens on each step, in step order. */
    acts: { type: 'string', default: '' },
    /** On the last step, when each of the eight things is named, for each language: `hi:0.3 1.1 …;en:…`. */
    named: { type: 'string', default: '' },
    /** Not the kitchen at all: an empty thing that calls for its own sound at this second of its step. */
    whistle: { type: 'number', default: -1 },
    /** On the cooker's step, the second at which its whistle is called for (the clip hisses for 1.65 s first). */
    whistleAt: { type: 'number', default: 5.3 },
  },

  init() {
    const root = new THREE.Group();
    this.el.setObject3D('mesh', root);
    if (this.data.whistle >= 0) return;
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    this.named = Object.fromEntries(this.data.named.split(';').filter(Boolean).map((v) => {
      const [lang, times] = v.split(':');
      return [lang.trim(), times.trim().split(/\s+/).map(Number)];
    }));

    root.add(wall(), counter());
    this.fridge = fridge();
    root.add(this.fridge.group);

    // The round of light on the wall behind the thing of the moment.
    this.light = sprite(glowPicture(), '#fff6d8');
    this.light.renderOrder = 1;
    root.add(this.light);

    // The things.
    this.stove = stove(false); this.stovePale = stove(true);
    this.fire = [flame(), flame()];
    this.pot = pot();
    this.cooker = cooker();
    this.rolling = rolling();
    this.tawa = tawa();
    this.thali = thali();
    this.matka = matka(false, STOOL_LOW); this.matkaPale = matka(true);
    this.dew = dew(this.matka.belly);
    this.matka.group.add(this.dew);
    this.glass = glass(1);
    this.cup = glass(0.36);
    this.stream = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.016, 1, 12), new THREE.MeshBasicMaterial({ color: '#6cc6ff', transparent: true, opacity: 0.92, toneMapped: false }));
    this.stream.geometry.translate(0, -0.5, 0);
    this.stream.userData.castShadow = false;
    // For the row at the end: the step at the back of the counter, and the girl's higher stool.
    const wide = COUNTER.right - COUNTER.left, mid = (COUNTER.left + COUNTER.right) / 2;
    this.riser = made([
      slab(wide - 0.04, RISE, 0.3, mid, RISE / 2, -1.69, '#cf9552', {}, [0.84, 1.02]),
      slab(wide, 0.024, 0.33, mid, RISE - 0.012, -1.69, '#e6b574'),
    ], { take: true });
    this.riser.position.y = TOP;
    this.footstool = made([
      slab(0.36, 0.03, 0.3, 0, STEP_UP - 0.015, 0, '#cf9552'),
      ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => slab(0.04, STEP_UP - 0.03, 0.04, sx * 0.15, (STEP_UP - 0.03) / 2, sz * 0.12, '#b9824a')),
    ]);
    // The bit of roti the girl eats.
    this.bite = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 8), new THREE.MeshStandardMaterial({ color: '#f0d9a8', roughness: 0.95 }));
    this.bite.userData.castShadow = false;
    this.things = [this.riser, this.footstool, this.bite, this.stove, this.stovePale, this.pot.group, this.cooker.group, this.rolling.group, this.tawa.group, this.tawa.roti, this.thali.group, this.matka.group, this.matkaPale.group, this.glass.group, this.cup.group, this.stream, ...this.fire];
    root.add(...this.things);

    // The people.
    this.mum = person({ dress: '#e8487e', sleeve: '#b82c62', sash: '#f4688f' });
    this.kid = person({ kid: true, dress: '#ffc93a', sleeve: '#ffc93a' });
    this.mum.group.position.z = BACK; this.kid.group.position.z = BACK;
    root.add(this.mum.group, this.kid.group);

    // Steam, cold air, sparkles and drops.
    this.puffs = Array.from({ length: 26 }, () => sprite(puffPicture()));
    this.stars = Array.from({ length: 9 }, () => sprite(starPicture(), '#ffffff'));
    this.drops = Array.from({ length: 6 }, () => {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), new THREE.MeshStandardMaterial({ color: '#8fd4ff', roughness: 0.1, emissive: '#3fa9ff', emissiveIntensity: 0.4 }));
      d.userData.castShadow = false; d.visible = false;
      return d;
    });
    root.add(...this.puffs, ...this.stars, ...this.drops);
  },

  /** The whistle's own caller: once, at its second, and not for somebody who comes to the step late. */
  call() {
    if (!showing(this.el)) { this.called = false; return; }
    const late = stepSeconds() - this.data.whistle;
    if (late < 0) { this.called = false; return; }
    if (this.called) return;
    this.called = true;
    if (late < 0.4) this.el.emit('performer-calls', { id: this.el.id });
  },

  /**
   * Steam: `count` puffs rising from a place, each living `life` seconds and
   * then beginning again, from second `since` until second `until`. `fall`:
   * cold air, which sinks. `out`: how far it drifts towards the child.
   */
  steam(t, count, x, y, z, { rise = 0.5, wide = 0.08, size = 0.16, life = 1.8, strength = 0.7, color = '#ffffff', since = 0, until = Infinity, fall = false, out = 0, across = 0, burst = 0 } = {}) {
    for (let i = 0; i < count; i += 1) {
      const s = this.puffs[this.used];
      if (!s) return;
      const born = since + (i / count) * life;
      if (t < born) continue;
      const n = Math.floor((t - born) / life), start = born + n * life;
      if (start > until) continue;
      this.used += 1;
      const u = (t - start) / life, seed = i * 7.13 + n * 3.7;
      const drift = 0.25 + u;
      const far = burst * (1 - (1 - u) * (1 - u));
      s.position.set(
        x + Math.sin(seed) * wide * drift + across * u + Math.cos(seed * 2.3) * far,
        y + (fall ? -rise * u * u : rise * (1 - (1 - u) * (1 - u))) + Math.abs(Math.sin(seed * 2.3)) * far * 0.06,
        z + Math.cos(seed * 1.7) * wide * 0.5 * drift + out * u + Math.sin(seed * 2.3) * far * 0.35,
      );
      const k = size * (0.45 + 0.95 * u);
      s.scale.set(k, k, 1);
      s.material.color.set(color);
      s.material.opacity = strength * (u < 0.18 ? u / 0.18 : 1 - (u - 0.18) / 0.82);
      s.visible = true;
    }
  },

  /** Sparkles round a place: `count` little stars that twinkle one after another. */
  sparkle(t, count, x, y, z, { wide = 0.4, high = 0.4, size = 0.09, color = '#ffffff', since = 0, strength = 1 } = {}) {
    for (let i = 0; i < count; i += 1) {
      const s = this.stars[this.starred];
      if (!s || t < since) return;
      this.starred += 1;
      const life = 1.1, born = since + i * 0.27, n = Math.max(0, Math.floor((t - born) / life)), u = (t - born - n * life) / life;
      if (u < 0) continue;
      const seed = i * 5.3 + n * 2.9;
      s.position.set(x + (whim(seed) - 0.5) * 2 * wide, y + (whim(seed + 7) - 0.5) * 2 * high, z);
      const k = size * Math.sin(Math.PI * u) * (0.7 + 0.5 * whim(seed + 3));
      s.scale.set(k, k, 1);
      s.material.color.set(color);
      s.material.opacity = strength * Math.sin(Math.PI * u);
      s.material.rotation = u * 1.2;
      s.visible = true;
    }
  },

  tick() {
    if (this.data.whistle >= 0) { this.call(); return; }
    if (!showing(this.el)) return;
    const index = Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1));
    const act = this.acts[index] ?? 'hello', before = this.acts[Math.max(0, index - 1)] ?? act;
    const t = stepSeconds(), T = lessonSeconds();
    const { mum, kid, fridge: fr } = this;
    const hx = HERO.x, hz = HERO.z, B = BIG;
    /** How high the hands of Mummy and of the girl lie when at rest on the counter's edge. */
    const MR = 0.82, KR = 0.8;

    /* Everything put away; each act then brings out what it needs. */
    for (const g of this.things) { g.visible = false; g.scale.setScalar(1); g.rotation.set(0, 0, 0); }
    this.cup.group.scale.setScalar(this.cup.size);
    for (const s of [...this.puffs, ...this.stars, ...this.drops]) s.visible = false;
    this.used = 0; this.starred = 0;
    this.light.visible = false;
    this.dew.material.opacity = 0;
    fr.door.rotation.y = 0; fr.inside.visible = false; fr.within.visible = false;
    fr.group.scale.setScalar(1);
    fr.group.position.y = FRIDGE.lift;
    this.pot.lid.position.set(0, 0.25, 0); this.pot.lid.rotation.set(0, 0, 0);
    this.cooker.body.rotation.set(0, COOKER_TURN, 0); this.cooker.weight.position.y = 0.425; this.cooker.weight.rotation.y = 0;
    this.matka.lid.rotation.set(0, 0, 0);

    /* The people: where they stand (gliding there from where the last step left them), at rest. */
    const glide = smooth(t / 0.7);
    for (const [who, at] of [[mum, MUM_AT], [kid, KID_AT]]) {
      const from = (who.kid ? undefined : MUM_END[before]) ?? at[before] ?? at[act];
      who.group.position.set(lerp(from, at[act], glide), 0.008 * Math.sin(T * 1.7 + (who.kid ? 1 : 0)), BACK);
      who.group.rotation.set(0, 0, 0);
      who.torso.rotation.set(0, 0, 0);
      who.head.rotation.set(0, 0, 0);
      gaze(who, 0, 0);
      look(who, 'open', 'smile');
    }
    /** Hands at rest: together on the edge of the counter. */
    const rest = (who) => { const y = who.kid ? KR : MR, z = who.kid ? 0.19 : 0.2; arm(who, 0, -0.05, y, z); arm(who, 1, 0.05, y, z); };
    rest(mum); rest(kid);
    /** Clapping. */
    const clap = (who, k) => {
      if (k <= 0) return;
      const y = (who.kid ? 0.98 : 1.12), wide = 0.03 + 0.07 * (0.5 + 0.5 * Math.sin(t * 22));
      arm(who, 0, -wide * k - 0.02, lerp(who.kid ? KR : MR, y, k), 0.24);
      arm(who, 1, wide * k + 0.02, lerp(who.kid ? KR : MR, y, k), 0.24);
    };
    /** Waving with one hand, high. */
    const wave = (who, i, k) => {
      if (k <= 0) return;
      const s = i ? 1 : -1, y = who.m.shoulder + who.m.L * 1.25, sway = 0.08 * Math.sin(t * 7);
      arm(who, i, lerp(s * 0.05, s * (who.m.sx + 0.16) + sway, k), lerp(who.kid ? KR : MR, y, k), lerp(0.2, 0.12, k));
    };
    /** Eyes on a place in the room. */
    const watch = (who, x, y = 1.1) => {
      const dx = x - who.group.position.x, dy = y - (who.m.neck + who.m.R);
      gaze(who, Math.max(-1, Math.min(1, dx * 2.2)), Math.max(-1, Math.min(1, dy * 2.5)));
      who.head.rotation.y = Math.max(-0.45, Math.min(0.45, dx * 0.5));
    };
    /** A blink now and then, when the eyes are open. */
    const blink = (who, offset) => { if (who.face.open.visible && (T + offset) % 3.7 < 0.13) look(who, 'shut', who.face.laugh.visible ? 'laugh' : who.face.oh.visible ? 'oh' : 'smile'); };

    /** Stand a thing on the counter, popping up as the step begins. `k`: its size, 1 being the size it is taught at. */
    const stand = (g, x, z, y = TOP, k = pop(t)) => { g.visible = k > 0; g.position.set(x, y, z); g.scale.setScalar(Math.max(0.001, k * B)); };
    /** The round of light on the wall, behind a place. */
    const shine = (x, y = 1.22, size = 1.9, k = ramp(t, 0, 0.6)) => {
      this.light.visible = true;
      this.light.position.set(x, y, WALL + 0.03);
      this.light.scale.set(size, size, 1);
      this.light.material.opacity = 0.8 * k;
    };
    /** One burner alight from second `since`. `sx`, `sz`: the stove's own place; `side`: which burner. */
    const burn = (f, sx, sz, side, since, wide = 1, tall = 1, k = 1) => {
      const lit = pop(t, since, 0.35);
      if (lit <= 0) return;
      f.visible = true;
      f.position.set(sx + side * BURNER * B * k, TOP + 0.2 * B * k, sz);
      f.scale.set(lit * B * k * wide, lit * B * k * tall * (1 + 0.13 * Math.sin(T * 31) + 0.07 * Math.sin(T * 47)), lit * B * k * wide);
      f.rotation.y = T * 2.2;
    };

    if (act === 'hello') {
      // Namaste, then a wave.
      const join = during(t, 0.3, 2.7, 0.4);
      for (const who of [mum, kid]) {
        const y = who.kid ? 0.93 : 1.08;
        if (join > 0) {
          arm(who, 0, lerp(-0.05, -0.022, join), lerp(who.kid ? KR : MR, y, join), 0.2);
          arm(who, 1, lerp(0.05, 0.022, join), lerp(who.kid ? KR : MR, y, join), 0.2);
          who.head.rotation.x = 0.22 * during(t, 0.8, 2.0, 0.4);
        }
      }
      wave(mum, 0, during(t, 3.1, 7.8, 0.45)); wave(kid, 1, during(t, 3.4, 8.1, 0.45));
      if (t > 3.2) look(kid, 'happy', 'laugh');
      // A twinkle runs along the empty counter: here is where the things will stand.
      this.sparkle(t, 8, hx, TOP + 0.2, hz + 0.1, { wide: 0.9, high: 0.16, size: 0.11, color: '#fff3b0', since: 2.6 });
    }

    if (act === 'bye') {
      /* The row, in two tiers: all eight, and each hops and grows as it is named. */
      const times = this.named[spoken()] ?? this.named.en ?? [];
      const k = pop(t, 0, 0.5);
      this.riser.visible = true;
      this.riser.scale.set(1, Math.max(0.001, Math.min(1, k)), 1);
      // The girl is up on a higher stool, to see them all.
      kid.group.position.y += STEP_UP * glide;
      this.footstool.visible = true;
      this.footstool.position.set(kid.group.position.x, 0, BACK);
      this.footstool.scale.set(1, Math.max(0.001, glide), 1);
      let now = -1, last = 0;
      ROW.forEach(([name, x, tier, size], i) => {
        const at = times[i] ?? 0.6 + i * 0.75;
        const named = during(t, at, at + 0.85, 0.16), lift = hop(t, at, 0.1, 0.5) + hop(t, 10.4 + i * 0.16, 0.06, 0.45);
        if (named > 0) now = i;
        if (t >= at) last = i;
        if (name === 'fridge') {
          fr.group.position.y = FRIDGE.lift + lift * 0.4;
          fr.door.rotation.y = 0.6 * named;
          fr.inside.visible = fr.within.visible = named > 0.02;
          return;
        }
        const { z, up } = TIER[tier], y = TOP + up + lift, big = size * (1 + 0.18 * named) * k, s = big / B;
        if (name === 'stove') {
          stand(this.stove, x, z, y, s);
          this.fire.forEach((f, n) => {
            f.visible = k > 0.6;
            f.position.set(x + (n ? 1 : -1) * BURNER * big, y + 0.2 * big, z);
            f.scale.set(big, big * (1 + 0.13 * Math.sin(T * 31 + n)), big);
            f.rotation.y = T * 2.2;
          });
        }
        if (name === 'cooker') { stand(this.cooker.group, x, z, y, s); this.cooker.body.rotation.y = -1.0; }
        if (name === 'rolling') {
          const r = this.rolling;
          // Tipped up, as on a rack, so that the round roti on the board is seen.
          stand(r.group, x, z, y + 0.27 * big, s);
          r.group.rotation.x = 0.7;
          r.dough.scale.set(0.25, 0.012, 0.25); r.dough.position.set(0, r.top + 0.012, -0.05);
          r.pin.position.set(0, r.top + 0.055, 0.24); r.pin.rotation.set(0, 0.08, 0);
        }
        if (name === 'tawa') {
          const w = this.tawa, tip = 0.42;
          stand(w.group, x, z, y + 0.12 * big, s);
          w.group.rotation.x = tip;
          w.roti.visible = k > 0.6;
          w.roti.scale.set(big * 0.92, big * 0.055, big * 0.92);
          w.roti.position.set(x, y + 0.12 * big + Math.cos(tip) * 0.05 * big, z + Math.sin(tip) * 0.05 * big);
          w.roti.rotation.set(tip, 0, 0);
          w.spots.material.opacity = 1;
        }
        if (name === 'thali') {
          const p = this.thali;
          stand(p.group, x, z, y + 0.3 * big, s);
          p.group.rotation.x = 0.95;
          for (const f of p.foods) { f.visible = true; f.scale.setScalar(1); f.position.y = 0.018; }
        }
        if (name === 'matka') { stand(this.matka.group, x, z, y, s); this.dew.material.opacity = 0.9; }
        if (name === 'glass') { stand(this.glass.group, x, z, y, s); this.glass.fill(0.82); }
      });
      if (now >= 0 && now < 7) { const [, x, tier] = ROW[now]; shine((x * WALL) / TIER[tier].z, 1.16, 1.2, 1); }
      wave(mum, 0, during(t, 8.8, 14.2, 0.5)); wave(kid, 1, during(t, 9.1, 14.3, 0.5));
      if (t > 8.8) look(kid, 'happy', 'laugh');
      else {
        const x = last < 7 ? ROW[last][1] : FRIDGE.x;
        watch(mum, x, 0.95); watch(kid, x, 0.95 + STEP_UP);
      }
    }

    if (act === 'stove') {
      stand(this.stove, hx, hz);
      shine(hx, 1.2);
      const bx = hx - BURNER * B, onY = TOP + ON * B;
      // Mummy sets the pot on the burner, and then steps aside so that everybody sees it.
      mum.group.position.x = lerp(mum.group.position.x, MUM_END.stove, ramp(t, 2.4, 3.4));
      const carry = ramp(t, 0.9, 1.8), up = Math.sin(Math.PI * carry) * 0.14;
      const px = lerp(mum.group.position.x + 0.5, bx, carry), py = lerp(TOP + 0.2, onY, carry) + up, pz = lerp(BACK + 0.34, hz, carry);
      if (t > 0.7) {
        stand(this.pot.group, px, pz, py, pop(t, 0.7, 0.3));
        if (t < 2.5) {
          mum.torso.rotation.x = 0.22 * during(t, 0.7, 2.5, 0.4);
          const let_go = ramp(t, 1.9, 2.4);
          reach(mum, 1, lerp(px - 0.12 * B, mum.group.position.x + 0.05, let_go), lerp(py + 0.3 * B, MR, let_go), lerp(pz - 0.14 * B, BACK + 0.2, let_go));
        }
      }
      burn(this.fire[0], hx, hz, -1, 2.1);
      // The lid rattles as the pot comes to the boil, and steam rises.
      const boil = ramp(t, 3.1, 3.8);
      if (boil > 0) {
        this.pot.lid.rotation.z = 0.08 * Math.sin(t * 37) * boil;
        this.pot.lid.position.y = 0.25 + 0.018 * Math.abs(Math.sin(t * 18.5)) * boil;
      }
      this.steam(t, 9, bx, onY + 0.3 * B, hz, { rise: 0.26, wide: 0.1, size: 0.18, life: 1.5, strength: 0.85, since: 2.9, across: -0.1 });
      watch(mum, bx, 1.2); watch(kid, bx, 1.2);
      if (t > 4.3) { look(kid, 'happy', 'laugh'); kid.head.rotation.x = -0.12 * during(t, 4.3, 5.6, 0.4); }
      clap(kid, during(t, 5.6, 7.6, 0.3));
      if (t > 4.0) look(mum, 'happy', 'smile');
    }

    if (act === 'cooker') {
      // The stove under it is the pale one, and smaller: this step is the cooker's.
      const SK = 0.8, sx = hx + BURNER * B * SK, onY = TOP + ON * B * SK;
      stand(this.stovePale, sx, hz, TOP, SK);
      stand(this.cooker.group, hx, hz, onY);
      shine(hx, 1.3);
      burn(this.fire[0], sx, hz, -1, 0.9, 1, 1, SK);
      const calls = this.data.whistleAt, from = calls + 1.65, to = calls + 3.45;
      const press = ramp(t, 3.4, from), blow = during(t, from, to, 0.12);
      this.cooker.body.rotation.z = 0.007 * Math.sin(t * 43) * press + 0.014 * Math.sin(t * 61) * blow;
      this.cooker.weight.position.y = 0.425 + 0.008 * Math.abs(Math.sin(t * 23)) * press + 0.032 * blow;
      this.cooker.weight.rotation.y = blow > 0 ? t * 26 : Math.sin(t * 9) * 0.5 * press;
      const topY = onY + 0.5 * B;
      // A wisp while it cooks, then the whistle: steam bursts out all round from under the weight.
      this.steam(t, 4, hx, topY - 0.02, hz, { rise: 0.07, wide: 0.04, size: 0.075, life: 1.1, strength: 0.6 * (1 - blow), since: 1.9 });
      this.steam(t, 16, hx, topY - 0.06, hz + 0.05, { rise: 0.02, wide: 0.02, size: 0.17, life: 0.7, strength: 0.95, since: from, until: to - 0.45, burst: 0.42 });
      // Mummy shows it, then listens; the girl covers her ears and laughs after.
      const show = during(t, 0.9, 3.2, 0.4);
      if (show > 0) reach(mum, 1, lerp(mum.group.position.x + 0.05, hx - 0.5, show), lerp(MR, 1.2, show), lerp(BACK + 0.2, hz - 0.2, show));
      const listen = during(t, 4.0, from + 0.2, 0.35);
      if (listen > 0) { arm(mum, 0, lerp(-0.05, -(mum.m.R + 0.08), listen), lerp(MR, mum.m.neck + mum.m.R * 0.9, listen), lerp(0.2, 0.1, listen)); mum.head.rotation.z = 0.14 * listen; }
      watch(mum, hx, 1.4); watch(kid, hx, 1.4);
      const cover = during(t, calls + 0.6, to + 0.2, 0.3);
      if (cover > 0) {
        const y = kid.m.neck + kid.m.R * 0.9;
        arm(kid, 0, lerp(-0.05, -(kid.m.R + 0.02), cover), lerp(KR, y, cover), lerp(0.19, 0.03, cover));
        arm(kid, 1, lerp(0.05, kid.m.R + 0.02, cover), lerp(KR, y, cover), lerp(0.19, 0.03, cover));
        if (blow > 0) { look(kid, 'shut', 'oh'); kid.torso.rotation.z = 0.03 * Math.sin(t * 40); }
      }
      if (blow > 0) look(mum, 'happy', 'laugh');
      if (t > to + 0.2) { look(kid, 'happy', 'laugh'); clap(kid, during(t, to + 0.4, 9.4, 0.25)); }
    }

    if (act === 'rolling') {
      const r = this.rolling;
      stand(r.group, hx, hz);
      shine(hx, 1.2);
      // The strokes: forward and back, and with each the ball is a little flatter and wider.
      const from = 1.3, until = 6.5, every = 0.95;
      const going = clamp01((t - from) / 0.3) * (1 - ramp(t, until, until + 0.4));
      const stroke = Math.sin(((t - from) / every) * TAU) * going;
      const done = smooth((t - from) / (until - from - 0.3));
      const wide = lerp(0.105, 0.27, done), thick = lerp(0.085, 0.011, done);
      r.dough.scale.set(wide, thick, wide * (1 + 0.04 * stroke * (1 - done)));
      r.dough.position.set(0, r.top + thick, 0);
      const lifted = ramp(t, until + 0.2, until + 0.9) * 0.16;
      const pz = stroke * Math.min(0.2, wide * 0.72), py = r.top + thick * 2 + 0.052 + lifted;
      r.pin.position.set(0, py, pz - lifted * 0.9);
      r.pin.rotation.set(pz / 0.05, 0, 0);
      // Mummy's hands are on its two ends, and she leans into each stroke.
      mum.torso.rotation.x = 0.26 + 0.05 * stroke;
      r.group.updateMatrix(); r.board.updateMatrix();
      for (const i of [0, 1]) {
        _w.set((i ? 1 : -1) * 0.41, py + 0.035, pz - lifted * 0.9 - 0.02).applyMatrix4(r.board.matrix).applyMatrix4(r.group.matrix);
        const hold = ramp(t, 0.6, 1.2);
        reach(mum, i, lerp(mum.group.position.x + (i ? 0.05 : -0.05), _w.x, hold), lerp(MR, _w.y, hold), lerp(BACK + 0.2, _w.z, hold));
      }
      gaze(mum, 0, -0.9); mum.head.rotation.x = 0.2 * (1 - ramp(t, until + 0.2, until + 0.8));
      if (t > until + 0.3) look(mum, 'happy', 'smile');
      watch(kid, hx, 0.9);
      if (t > until) look(kid, 'happy', 'laugh');
      clap(kid, during(t, until + 0.2, 8.4, 0.25));
      // A little flour in the air.
      this.steam(t, 3, hx, TOP + 0.22, hz + 0.12, { rise: 0.16, wide: 0.22, size: 0.1, life: 1.1, strength: 0.4, color: '#fff7e0', since: from + 0.3, until });
    }

    if (act === 'tawa') {
      const SK = 0.8, sx = hx + BURNER * B * SK, onY = TOP + ON * B * SK, w = this.tawa;
      stand(this.stovePale, sx, hz, TOP, SK);
      stand(w.group, hx, hz, onY);
      w.group.rotation.x = 0.07;
      shine(hx, 1.2);
      burn(this.fire[0], sx, hz, -1, 0.7, 2.35, 0.55, SK);
      // The roti comes from Mummy's hand, lands, browns, and puffs up.
      const land = ramp(t, 1.2, 2.0), puff = t < 3.9 ? 0 : clamp01((t - 3.9) / 0.9);
      const big = puff <= 0 ? 0 : smooth(puff) * (1 + 0.16 * Math.sin(Math.PI * puff)) + 0.03 * Math.sin((t - 4.8) * 3) * (puff >= 1 ? 1 : 0);
      const squash = lerp(0.055, 0.62, big), across = lerp(1, 0.9, big), born = pop(t, 0.75, 0.3);
      const fromX = mum.group.position.x + 0.34, restY = onY + (w.top + 0.012 + 0.22 * squash) * B;
      w.roti.visible = born > 0;
      w.roti.scale.set(Math.max(0.001, across * born * B), squash * B, Math.max(0.001, across * born * B));
      w.roti.position.set(lerp(fromX, hx, land), lerp(TOP + 0.48, restY, land) + Math.sin(Math.PI * land) * 0.2, lerp(BACK + 0.34, hz + 0.015, land));
      w.roti.rotation.set(0.12 * land, t < 3.9 ? 0 : 0.25 * Math.sin((t - 3.9) * 2.2) * (1 - big * 0.6), 0);
      w.spots.material.opacity = ramp(t, 2.3, 3.8);
      if (t < 2.7) {
        mum.torso.rotation.x = 0.22 * during(t, 0.7, 2.6, 0.4);
        const back = ramp(t, 2.0, 2.6);
        reach(mum, 1, lerp(lerp(fromX, hx - 0.2, land), mum.group.position.x + 0.05, back), lerp(lerp(TOP + 0.45, restY + 0.1, land) + Math.sin(Math.PI * land) * 0.18, MR, back), lerp(lerp(BACK + 0.32, hz - 0.2, land), BACK + 0.2, back));
      }
      this.steam(t, 5, hx, restY + 0.08, hz, { rise: 0.2, wide: 0.12, size: 0.11, life: 1.5, strength: 0.55, since: 2.6 });
      watch(mum, hx, 1.1); watch(kid, hx, 1.1);
      if (puff > 0 && puff < 1) look(kid, 'open', 'oh');
      if (puff >= 1) { look(kid, 'happy', 'laugh'); look(mum, 'happy', 'smile'); }
      clap(kid, during(t, 5.1, 7.6, 0.25));
    }

    if (act === 'thali') {
      const p = this.thali;
      // Mummy holds it out, tipped towards the child, and the food arrives in it.
      const offer = ramp(t, 4.0, 4.9);
      const tip = 0.5 + 0.08 * offer, y = TOP + (0.16 + 0.03 * offer) * B;
      stand(p.group, hx + 0.07 * offer, hz + 0.02 + 0.05 * offer, y);
      p.group.rotation.x = tip;
      shine(hx, 1.2);
      [0.9, 1.35, 1.8, 2.25, 2.7, 3.15].forEach((at, i) => {
        const k = pop(t, at, 0.4);
        p.foods[i].visible = k > 0;
        p.foods[i].scale.setScalar(Math.max(0.001, k));
        p.foods[i].position.y = 0.018 + hop(t, at, 0.07, 0.4);
      });
      mum.torso.rotation.x = 0.16;
      p.group.updateMatrix();
      for (const i of [0, 1]) {
        _w.set((i ? 1 : -1) * 0.36, 0.05, -0.1).applyMatrix4(p.group.matrix);
        reach(mum, i, _w.x, _w.y, _w.z);
      }
      gaze(mum, 0, -0.6);
      if (t > 3.9) { gaze(mum, 0, 0); look(mum, 'happy', 'smile'); }
      watch(kid, hx, 1.0);
      if (t > 3.6) look(kid, 'happy', 'smile');
      // The girl takes a bit of roti from it, and eats. Yum!
      const take = ramp(t, 4.2, 4.8), eat = ramp(t, 5.0, 5.6), away = 1 - ramp(t, 6.2, 6.7);
      if (take > 0 && away > 0) {
        const kx = kid.group.position.x, mouthY = kid.m.neck + kid.m.R * 0.5, mouthZ = BACK + kid.m.R + 0.04;
        _w.set(0.3, 0.05, -0.04).applyMatrix4(p.group.matrix);
        kid.torso.rotation.x = 0.3 * take * (1 - eat);
        const x = lerp(lerp(kx - 0.05, _w.x, take), kx - 0.01, eat), yy = lerp(lerp(KR, _w.y, take), mouthY, eat), z = lerp(lerp(BACK + 0.19, _w.z, take), mouthZ, eat);
        reach(kid, 0, lerp(kx - 0.05, x, away), lerp(KR, yy, away), lerp(BACK + 0.19, z, away));
        if (t > 4.7 && t < 5.7) {
          handOf(kid, 0, _v);
          this.bite.visible = true;
          this.bite.scale.set(1, 0.4, 0.8);
          this.bite.position.set(_v.x, _v.y + 0.055, _v.z + 0.03);
        }
      }
      if (t > 5.6 && t < 6.6) { look(kid, 'happy', Math.sin(t * 15) > 0 ? 'smile' : 'oh'); kid.head.rotation.x = 0.06 * Math.sin(t * 15); }
      if (t >= 6.6) look(kid, 'happy', 'laugh');
      const cheer = during(t, 6.7, 7.45, 0.25);
      if (cheer > 0) for (const i of [0, 1]) arm(kid, i, (i ? 1 : -1) * lerp(0.05, 0.3, cheer), lerp(KR, 1.32 + 0.03 * Math.sin(t * 9 + i), cheer), 0.12);
      this.steam(t, 4, hx + 0.02, y + 0.14, hz - 0.1, { rise: 0.24, wide: 0.14, size: 0.12, life: 1.5, strength: 0.4, since: 2.2 });
    }

    if (act === 'matka') {
      const m = this.matka, mx = hx, mz = hz, mid = TOP + m.belly.y * B, round = m.belly.r * B;
      stand(m.group, mx, mz);
      shine(hx, 1.25);
      // Cool drops come out on it and run down, and it twinkles blue.
      this.dew.material.opacity = 0.95 * ramp(t, 1.2, 2.6);
      this.drops.forEach((d, i) => {
        const born = 2.0 + i * 0.5, life = 1.5;
        if (t < born) return;
        const u = ((t - born) % life) / life, a = Math.PI / 2 + (whim(i + 3) - 0.5) * 1.6;
        const up = (0.08 - u * 0.24) * B, r = Math.sqrt(Math.max(0.004, round * round - up * up * 1.35)) + 0.006;
        d.visible = true;
        d.position.set(mx + Math.cos(a) * r, mid + up, mz + Math.sin(a) * r);
        d.scale.set(1.2, 1.9, 1.2);
      });
      this.sparkle(t, 7, mx, mid - 0.06, mz + 0.2, { wide: 0.46, high: 0.2, size: 0.12, color: '#bfe8ff', since: 1.6 });
      // Mummy pats it; the girl touches it, and shivers: it is cold!
      const pat = during(t, 1.4, 4.4, 0.4);
      if (pat > 0) {
        mum.torso.rotation.x = 0.14 * pat;
        reach(mum, 1, lerp(mum.group.position.x + 0.05, mx - round * 0.82, pat), lerp(MR, mid + 0.06 + 0.03 * Math.sin(t * 6), pat), lerp(BACK + 0.2, mz - round * 0.55, pat));
      }
      const touch = during(t, 2.4, 5.6, 0.4);
      if (touch > 0) {
        kid.torso.rotation.x = 0.24 * touch;
        reach(kid, 0, lerp(kid.group.position.x - 0.05, mx + round * 0.7, touch), lerp(KR, mid - 0.2, touch), lerp(BACK + 0.19, mz - round * 0.5, touch));
      }
      watch(mum, mx, 1.3); watch(kid, mx, 1.15);
      const brr = during(t, 3.2, 4.6, 0.2);
      if (brr > 0) { kid.torso.rotation.z = 0.05 * Math.sin(t * 34) * brr; look(kid, 'shut', 'oh'); }
      if (t > 4.6) look(kid, 'happy', 'laugh');
      if (t > 3.4) look(mum, 'happy', 'smile');
    }

    if (act === 'glass') {
      // The matka again, washed pale; its tap runs, and the glass under it fills.
      const m = this.matkaPale, mx = hx - 0.2 * B, mz = hz - 0.1 * B, g = this.glass, G = 1.35;
      stand(m.group, mx, mz, TOP, 1);
      const gx = mx + m.spout.x * B, gz = mz + m.spout.z * B;
      stand(g.group, gx, gz, TOP, pop(t) * G * (1 + 0.06 * during(t, 3.8, 4.6, 0.3)));
      shine(gx, 1.05, 1.5);
      const run = during(t, 1.0, 3.8, 0.15), full = ramp(t, 1.15, 3.8) * 0.84;
      g.fill(full);
      if (run > 0) {
        const from = TOP + m.spout.y * B, to = TOP + (0.036 + full * (g.high - 0.07)) * B * G;
        this.stream.visible = true;
        this.stream.position.set(gx, from, gz);
        this.stream.scale.set(run * 1.3, Math.max(0.01, from - to), run * 1.3);
        this.steam(t, 3, gx, to + 0.02, gz, { rise: 0.07, wide: 0.07, size: 0.08, life: 0.4, strength: 0.75, color: '#c8ecff', since: 1.1, until: 3.7 });
      }
      this.sparkle(t, 5, gx, TOP + 0.26, gz + 0.2, { wide: 0.22, high: 0.2, size: 0.09, color: '#dff4ff', since: 3.7 });
      // The girl drinks from her own little glass. Aah!
      const c = this.cup;
      const lift = ramp(t, 4.3, 4.9) * (1 - ramp(t, 6.2, 6.8));
      const kx = kid.group.position.x, mouthY = kid.m.neck + kid.m.R * 0.55;
      if (t > 3.9) {
        const cx = kx + lerp(0.14, 0.0, lift), cy = lerp(TOP + 0.005, mouthY - 0.04, lift), cz = BACK + lerp(0.3, 0.21, lift);
        c.group.visible = true;
        c.group.scale.setScalar(c.size * pop(t, 3.9, 0.3));
        c.group.position.set(cx, cy, cz);
        c.group.rotation.x = -1.0 * during(t, 4.9, 6.2, 0.25);
        c.fill(0.85 * (1 - 0.75 * ramp(t, 5.0, 6.1)));
        reach(kid, 1, cx + 0.055, cy + 0.06, cz - 0.02);
        kid.head.rotation.x = -0.2 * during(t, 4.9, 6.2, 0.25);
      }
      watch(mum, gx, 1.0);
      if (t < 3.9) watch(kid, gx, 1.0);
      if (t > 6.3) { look(kid, 'happy', 'laugh'); this.sparkle(t, 3, kx, kid.m.neck + kid.m.R * 2.25, BACK + 0.25, { wide: 0.22, high: 0.06, size: 0.08, color: '#9fdcff', since: 6.3 }); }
      if (t > 4.4) look(mum, 'happy', 'smile');
    }

    if (act === 'fridge') {
      const open = ramp(t, 1.5, 2.7);
      fr.door.rotation.y = open * 1.35;
      fr.inside.visible = fr.within.visible = open > 0.02;
      fr.group.scale.setScalar(1 + 0.03 * ramp(t, 0, 0.6));
      const fx = FRIDGE.x, front = FRIDGE.z + FRIDGE.deep / 2;
      // The girl pulls the door open, and shivers in the cold air that rolls out.
      fr.group.updateMatrix(); fr.door.updateMatrix();
      _w.set(-FRIDGE.wide + 0.1, 0.6, 0.13).applyMatrix4(fr.door.matrix).applyMatrix4(fr.group.matrix);
      const grip = during(t, 0.8, 2.05, 0.35);
      if (grip > 0) {
        kid.torso.rotation.x = 0.1 * grip;
        reach(kid, 1, lerp(kid.group.position.x + 0.05, _w.x, grip), lerp(KR, _w.y, grip), lerp(BACK + 0.19, _w.z, grip));
      }
      const mouthX = fx - 0.08, mouthZ = front + 0.08;
      this.steam(t, 12, mouthX, FRIDGE.lift + 0.9, mouthZ, { rise: 0.62, wide: 0.2, size: 0.4, life: 2.6, strength: 0.95, color: '#a9dcff', since: 2.2, fall: true, out: 0.45, across: -0.42 });
      this.sparkle(t, 8, mouthX - 0.2, FRIDGE.lift + 0.62, mouthZ + 0.12, { wide: 0.3, high: 0.42, size: 0.1, color: '#7cc8ff', since: 2.9 });
      const brr = during(t, 3.0, 4.6, 0.25);
      if (brr > 0) {
        kid.torso.rotation.z = 0.05 * Math.sin(t * 34) * brr;
        arm(kid, 0, lerp(-0.05, 0.07, brr), lerp(KR, 0.86, brr), 0.17); arm(kid, 1, lerp(0.05, -0.07, brr), lerp(KR, 0.84, brr), 0.18);
        look(kid, 'shut', 'oh');
      }
      if (t > 4.6) { look(kid, 'happy', 'laugh'); clap(kid, during(t, 5.0, 7.6, 0.25)); }
      watch(kid, fx - 0.3, 1.0);
      // Mummy shows it with an open hand.
      const show = during(t, 2.4, 6.8, 0.45);
      if (show > 0) arm(mum, 1, lerp(0.05, 0.44, show), lerp(MR, 1.12, show), lerp(0.2, 0.22, show));
      watch(mum, fx - 0.3, 1.1);
      if (t > 3) look(mum, 'happy', 'smile');
    }

    blink(mum, 0); blink(kid, 1.3);
  },
});
