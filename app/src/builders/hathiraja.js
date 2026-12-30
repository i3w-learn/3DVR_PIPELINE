/**
 * The poem "हाथी राजा कहाँ चले" as a little play on one low round stand
 * (tools/build/kavitahathi.js).
 *
 *   hathiraja   the stand and the card behind it; the Elephant King, made to
 *               order; the girl who calls him; and one small thing for each
 *               line of the poem: her house, a plate of halwa and puris, a
 *               little chair
 *
 * The poem was first told in a town street, with the library's grey elephant
 * forty pixels high between a shop and a wall. A child saying a poem about
 * an elephant must find the elephant first and everything else after, so the
 * play is told as the school's and the home's lessons are: on a plain warm
 * page, on a stand that lifts it level with the eyes, close and big.
 *
 * The King is drawn here, not fetched: round and blue-grey, in a red cloth
 * and a little gold crown, with eyes that look at the child and blink, ears
 * that flap, legs that step, and a trunk that bends anywhere along its
 * length. So every line of the poem can be SEEN as it is said:
 *
 *   हाथी राजा कहाँ चले?       he walks across, swaying from side to side
 *   सूँड हिला कर कहाँ चले?    he stops and swings his trunk
 *   मेरे घर भी आओ ना,         the girl's house comes up; she calls; he comes
 *   हलवा-पूरी खाओ ना।         a plate comes up; he eats the puris with his trunk
 *   आओ बैठो कुर्सी पर,         a little chair comes up; he sits on it
 *   कुर्सी बोली चर-चर-चर!     it rocks three times, and gently gives way
 *
 * Everything is laid out in the stand's own metres: across from its middle,
 * up from its top, and out from the card at its back towards the child.
 * Every frame asks only "it is second 2.1 of step 3" (lesson-seconds.js), so
 * it is the same on every headset and holds still when the teacher pauses.
 */

import { block, box, drum, painted } from './habithome.js';
import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { clap, hop, stand, usher, wave } from './people-moves.js';
import { grasp, strike } from './people-rig.js';
import { gazeAt, putOn } from './roomfolk.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2, DEG = Math.PI / 180;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const clamp = (k, low, high) => (k < low ? low : k > high ? high : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.4) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** The shortest way round from one facing to another. */
const shortTurn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
/** Something coming up out of the stand like a page of a pop-up book: 0 until `t` is 0, then up with a little spring. */
const popUp = (t) => (t <= 0 ? 0 : smooth(t / 0.5) * (1 + 0.07 * Math.sin(clamp01(t / 0.8) * Math.PI)));

/* -------------------------------------------------------------- colours -- */

const SIDE = '#e98c63', LIP = '#f7cfa6';
const GRASS = '#b5dd8c', GRASS_DEEP = '#9fd077', PATH = '#f8e3b6';
const SKIN = '#8fb1e3', SKIN_DEEP = '#7397d0', SKIN_DARK = '#5877ad', EAR_IN = '#f7b9c8', NAIL = '#f6ecd8', TUSK = '#fff6e2';
const CLOTH = '#e2364c', CLOTH_DEEP = '#b9203c', GOLD = '#f8c63c', GOLD_DEEP = '#e2a52c';
const CREAM = '#fff0cf', ROOF = '#e2674a', ROOF_DEEP = '#c9543c', DADO = '#f0b48a', TEAL = '#2f9a98', TEAL_DEEP = '#22807f';
const WOOD = '#d9a866', WOOD_DARK = '#b98a55', POT = '#cf7448', LEAF = '#5fae58', MUSTARD = '#f6c443';
const PLATE = '#1f8fa6', PLATE_DEEP = '#166f86', BOWL = '#c92f52', BOWL_DEEP = '#a11f40', PURI = '#c98d45', PURI_TOAST = '#b06f2a', PURI_EDGE = '#a4662a', HALWA = '#e2600f';

/* ------------------------------------------------------------- measures -- */

/** The stand: how far across and how deep its top is, and where its middle is out from the card. */
const STAND = { rx: 3.0, rz: 1.3, z: 1.1 };
/** The card at the back: how wide and tall, how far below the stand's top it starts, how round its top corners are. */
const CARD = { w: 6.6, h: 3.85, low: -0.45, z: -0.03, round: 0.6 };

/** The girl: where she stands. */
const GIRL = { x: 1.45, z: 1.2 };
/** Her house: where its middle is and how it is turned; half its width, its walls' front and back, how high its walls and roof are. */
const HOUSE = { x: 2.02, z: 0.5, yaw: -0.2, half: 0.76, front: 0.26, back: -0.24, thick: 0.08, wall: 1.2, roof: 0.44, ridge: 0.55 };
const DOOR = { x: 0.14, w: 0.54, h: 0.98, sill: 0.06 };
const PANE = { x: -0.44, y: 0.78, w: 0.32, h: 0.36 };
/** The low table with the plate on it: where it stands, and how high its top is. */
const TABLE = { x: 0.95, z: 1.78, top: 0.36, r: 0.43 };
/** The puris on the plate, in the plate's own metres from its middle: the last is the first to be eaten. */
const PURIS = [[-0.24, 0.12, 0.03], [-0.07, 0.12, 0.21], [-0.04, 0.12, -0.13], [-0.14, 0.255, 0.07]];
/** A puri: how far across from its middle, and how puffed. */
const PUFF = { r: 0.155, up: 0.52 };
/** The little chair: how wide and deep its seat is (a little wider than he is, so that it is seen under him), how high, how thick, how high its back; and how far it gives way. */
const CHAIR = { w: 1.1, d: 0.76, seat: 0.46, slab: 0.09, back: 0.84, leg: 0.08, sag: 0.22 };

/* -------------------------------------------------------------- drawing -- */

const ball = (r, x, y, z, color, turn = {}, shade = [0.86, 1.05], across = 18, down = 12) =>
  ({ geometry: new THREE.SphereGeometry(r, across, down), matrix: place(x, y, z, turn), color, shade });

/** Parts as one thing of matte colour. `from` is the place its own middle is to be: a joint it turns about. */
function made(parts, { casts = true, from = null } = {}) {
  const geometry = mergeParts(parts);
  if (from) geometry.translate(-from[0], -from[1], -from[2]);
  const mesh = new THREE.Mesh(geometry, flatMaterial());
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** Parts as one thing that is not shaded: a floor or a mat, whose colours are to be exactly as they are given. */
let plain = null;
function laid(parts) {
  plain ??= new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false });
  const mesh = new THREE.Mesh(mergeParts(parts), plain);
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** A sheet on which only the shadows that fall on it are seen. */
function shadows(geometry, strength = 0.26) {
  const mesh = new THREE.Mesh(geometry, new THREE.ShadowMaterial({ color: '#8a5a2a', opacity: strength, fog: false, depthWrite: false }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = true;
  return mesh;
}

/** A flat sheet of one colour that is not shaded: the light inside a room. */
function sheet(w, h, color, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false }));
  mesh.position.set(x, y, z);
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** A roof of four slopes over a floor `w` by `d`, `h` high, with a ridge `ridge` long. Its eaves are at height 0. */
function hipRoof(w, d, h, ridge) {
  const A = [-w / 2, 0, -d / 2], B = [w / 2, 0, -d / 2], C = [w / 2, 0, d / 2], D = [-w / 2, 0, d / 2];
  const E = [-ridge / 2, h, 0], F = [ridge / 2, h, 0];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([D, C, F, D, F, E, B, A, E, B, E, F, C, B, F, A, D, E, A, B, C, A, C, D].flat(), 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** A clay pot of marigolds. */
function flowerPot(x, z, k = 1) {
  const parts = [
    drum(0.15 * k, 0.11 * k, 0.2 * k, x, 0.1 * k, z, POT, {}, 18), drum(0.165 * k, 0.165 * k, 0.035 * k, x, 0.2 * k, z, '#b9603a', {}, 18),
    ball(0.17 * k, x, 0.3 * k, z, LEAF, { sy: 0.7 }, [0.78, 1.06]),
  ];
  for (let i = 0; i < 6; i += 1) {
    const turn = (i / 6) * TAU + 0.4, far = i % 2 ? 0.1 : 0.05;
    parts.push(ball(0.052 * k, x + Math.cos(turn) * far * k, (0.38 + 0.03 * (i % 3)) * k, z + Math.sin(turn) * far * k, i % 2 ? '#f59b23' : '#ffc531', {}, [0.9, 1.05]));
  }
  return parts;
}

/* ----------------------------------------------------------------- card -- */

/** The card behind the play: a warm morning sky with a big soft sun, and two far hills. Its colours are as they are painted. */
function skyCard() {
  const W = 1536, k = W / CARD.w, H = Math.round(CARD.h * k);
  const X = (m) => (m + CARD.w / 2) * k, Y = (m) => H - (m - CARD.low) * k;
  const map = painted(W, H, (c) => {
    c.save();
    const r = CARD.round * k;
    c.beginPath();
    c.moveTo(0, H); c.lineTo(0, r); c.quadraticCurveTo(0, 0, r, 0); c.lineTo(W - r, 0); c.quadraticCurveTo(W, 0, W, r); c.lineTo(W, H); c.closePath();
    c.clip();
    const sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#ffd98c'); sky.addColorStop(0.7, '#ffedbd');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    // The sun: low and very big, behind where the King stands.
    const halo = c.createRadialGradient(X(-0.7), Y(1.25), 0, X(-0.7), Y(1.25), 2.3 * k);
    halo.addColorStop(0, 'rgba(255,248,214,0.95)'); halo.addColorStop(0.5, 'rgba(255,246,206,0.5)'); halo.addColorStop(1, 'rgba(255,246,206,0)');
    c.fillStyle = halo; c.fillRect(0, 0, W, H);
    c.fillStyle = '#fff6d2'; c.beginPath(); c.arc(X(-0.7), Y(1.25), 1.18 * k, 0, 7); c.fill();
    c.fillStyle = '#d3e79d'; c.beginPath(); c.ellipse(X(-1.9), Y(-0.75), 3.3 * k, 1.2 * k, 0, 0, 7); c.fill();
    c.fillStyle = '#c1df8d'; c.beginPath(); c.ellipse(X(2.3), Y(-0.85), 3.0 * k, 1.25 * k, 0, 0, 7); c.fill();
    c.restore();
  });
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(CARD.w, CARD.h), new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, toneMapped: false, fog: false }));
  mesh.position.set(0, CARD.low + CARD.h / 2, CARD.z);
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/* ---------------------------------------------------------------- words -- */

/**
 * The board a line's word is on: cream with a wooden edge, the word in Hindi
 * written on it (the browser's own writing joins a matra to its letter; the
 * solid letters cannot). The lesson's solid letters, the word in English,
 * stand along its foot. Hindi in the headset's own face would be boxes on a
 * Quest, so the face is fetched, and the boards are drawn once it has come.
 */
const FACE = 'HathiRajaDevanagari';
const WRITING = `"${FACE}", "Noto Sans Devanagari", sans-serif`;
let face = null;
/** Pixels to a metre on a board. */
const INK = 300;

function rounded(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}

/** One board: `word` in Hindi, letters `size` metres high; `least` is how wide the English under it is; `high` how tall the board is. */
function wordBoard(word, size, least, high, ink) {
  const probe = document.createElement('canvas').getContext('2d');
  const font = `${Math.round(size * INK)}px ${WRITING}`;
  probe.font = font;
  const wide = Math.max(probe.measureText(word).width / INK, least) + 0.44;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(wide * INK); canvas.height = Math.round(high * INK);
  const c = canvas.getContext('2d');
  const edge = 0.035 * INK;
  c.fillStyle = '#c98f52'; rounded(c, 0, 0, canvas.width, canvas.height, 0.09 * INK); c.fill();
  c.fillStyle = '#fff3d8'; rounded(c, edge, edge, canvas.width - 2 * edge, canvas.height - 2 * edge, 0.065 * INK); c.fill();
  c.font = font; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = ink; c.strokeStyle = ink; c.lineWidth = size * INK * 0.035; c.lineJoin = 'round';
  // The line the letters hang from is a little above the middle of what is left over the English.
  const baseline = canvas.height - (0.265 + size * 0.35) * INK;
  c.strokeText(word, canvas.width / 2, baseline);
  c.fillText(word, canvas.width / 2, baseline);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, toneMapped: false, fog: false }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/* ---------------------------------------------------------------- stand -- */

/** The low round stand, with its grass and the path that crosses it to the girl's door. */
function standGroup() {
  const { rx, rz, z } = STAND;
  const group = new THREE.Group();
  group.add(made([
    { ...drum(1, 1, 0.4, 0, -0.25, z, SIDE, { sx: rx, sz: rz }, 64), shade: [0.86, 1] },
    drum(1, 1, 0.05, 0, -0.025, z, LIP, { sx: rx + 0.045, sz: rz + 0.045 }, 64),
  ]));
  const flat = [drum(1, 1, 0.012, 0, 0.001, z, GRASS, { sx: rx - 0.03, sz: rz - 0.03 }, 64)];
  // The path: a band across the stand, a little bent, that the King walks along.
  for (let i = 0; i < 26; i += 1) {
    const k = i / 25, x = -2.7 + 5.0 * k;
    flat.push(drum(1, 1, 0.006, x, 0.011, 0.86 + 0.08 * Math.sin(k * 3.4), PATH, { sx: 0.34, sz: 0.3 }, 20));
  }
  for (const [gx, gz, r] of [[-1.9, 1.9, 0.45], [0.2, 2.05, 0.4], [-0.9, 0.2, 0.36], [1.3, 0.15, 0.3], [2.3, 1.5, 0.3]]) flat.push(drum(1, 1, 0.006, gx, 0.009, gz, GRASS_DEEP, { sx: r, sz: r * 0.5 }, 20));
  const shade = shadows(new THREE.CircleGeometry(1, 64));
  shade.rotation.x = -Math.PI / 2;
  shade.scale.set(rx - 0.03, rz - 0.03, 1);
  shade.position.set(0, 0.038, z);
  group.add(laid(flat), shade);
  // A few flowers in the grass at the front, small and low.
  const flowers = [];
  for (const [fx, fz, c] of [[-2.2, 1.7, '#ff7d6b'], [-1.5, 2.1, '#ffd23f'], [0.5, 2.25, '#ff7d6b'], [2.2, 1.9, '#ffd23f'], [-2.5, 0.35, '#ffffff'], [2.75, 0.9, '#ff7d6b']]) {
    flowers.push(rod([fx, 0.02, fz], [fx, 0.1, fz], 0.008, LEAF, 5), ball(0.035, fx, 0.11, fz, c, { sy: 0.7 }, [0.9, 1.05], 10, 8), ball(0.014, fx, 0.125, fz, '#fff6c9', {}, [1, 1], 8, 6));
  }
  group.add(made(flowers, { casts: false }));
  return group;
}

/* ---------------------------------------------------------------- house -- */

/** The girl's house, like a toy house: cream walls, a red roof, a teal door that opens, one window with a lamp in it. */
function houseGroup() {
  const { half, front: F, back: B, thick: T, wall, roof, ridge } = HOUSE;
  const group = new THREE.Group();
  const dw = DOOR.w / 2, dx = DOOR.x, dt = DOOR.sill + DOOR.h, mid = (F + B) / 2;
  const px0 = PANE.x - PANE.w / 2, px1 = PANE.x + PANE.w / 2, py0 = PANE.y - PANE.h / 2, py1 = PANE.y + PANE.h / 2;
  const parts = [];
  parts.push(block(-half - 0.08, half + 0.08, 0, 0.06, B - 0.04, F + 0.1, '#ead2ac'), block(dx - 0.36, dx + 0.36, 0, 0.035, F + 0.1, F + 0.3, '#dcbd92'));
  // The front wall, with a way through it for the door and the window.
  for (const [x0, x1] of [[-half, px0], [px1, dx - dw], [dx + dw, half]]) parts.push(block(x0, x1, 0.06, wall, F - T, F, CREAM));
  parts.push(block(dx - dw, dx + dw, dt, wall, F - T, F, CREAM), block(px0, px1, 0.06, py0, F - T, F, CREAM), block(px0, px1, py1, wall, F - T, F, CREAM));
  parts.push(block(-half, -half + T, 0.06, wall, B, F - T, CREAM), block(half - T, half, 0.06, wall, B, F - T, CREAM), block(-half, half, 0.06, wall, B, B + T, CREAM));
  // A band of colour along the foot of the front wall.
  for (const [x0, x1] of [[-half - 0.004, dx - dw - 0.06], [dx + dw + 0.06, half + 0.004]]) parts.push(block(x0, x1, 0.06, 0.3, F, F + 0.012, DADO));
  // The roof.
  const rw = 2 * (half + 0.18), rd = F - B + 0.36, ry = wall + 0.03;
  parts.push(block(-half - 0.18, half + 0.18, wall - 0.03, ry, mid - rd / 2, mid + rd / 2, ROOF_DEEP));
  parts.push({ geometry: hipRoof(rw, rd, roof, ridge), matrix: place(0, ry, mid), color: ROOF, flat: true, shade: [0.9, 1.06] });
  parts.push(rod([-ridge / 2 - 0.03, ry + roof, mid], [ridge / 2 + 0.03, ry + roof, mid], 0.03, ROOF_DEEP, 8));
  // The door's frame, and the window's.
  parts.push(block(dx - dw - 0.06, dx - dw, DOOR.sill, dt + 0.06, F - 0.01, F + 0.045, WOOD_DARK), block(dx + dw, dx + dw + 0.06, DOOR.sill, dt + 0.06, F - 0.01, F + 0.045, WOOD_DARK), block(dx - dw - 0.06, dx + dw + 0.06, dt, dt + 0.06, F - 0.01, F + 0.045, WOOD_DARK));
  for (const [x0, x1, y0, y1] of [[px0 - 0.045, px1 + 0.045, py1, py1 + 0.045], [px0 - 0.045, px1 + 0.045, py0 - 0.045, py0], [px0 - 0.045, px0, py0, py1], [px1, px1 + 0.045, py0, py1]]) parts.push(block(x0, x1, y0, y1, F - 0.01, F + 0.045, '#ffffff'));
  parts.push(block(PANE.x - 0.016, PANE.x + 0.016, py0, py1, F - 0.005, F + 0.035, '#ffffff'), block(px0 - 0.1, px1 + 0.1, py0 - 0.09, py0 - 0.045, F, F + 0.1, POT));
  parts.push(...flowerPot(half - 0.12, F + 0.26, 0.9), ...flowerPot(-half + 0.08, F + 0.24, 0.75));
  group.add(made(parts));
  // Inside it is warm and lit.
  group.add(sheet(2 * half - 2 * T, wall - 0.06, '#ffd98a', 0, (wall + 0.06) / 2, B + T + 0.004));
  const floor = sheet(2 * half - 2 * T, F - B - 2 * T, '#e9bd7c', 0, 0.064, mid);
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);
  // The door on its hinge: it opens inwards.
  const hinge = new THREE.Group();
  hinge.position.set(dx - dw, DOOR.sill, F - T + 0.01);
  hinge.add(made([
    block(0, DOOR.w, 0, DOOR.h, 0, 0.04, TEAL), block(0.08, DOOR.w - 0.08, 0.1, 0.42, 0.04, 0.05, TEAL_DEEP), block(0.08, DOOR.w - 0.08, 0.54, DOOR.h - 0.1, 0.04, 0.05, TEAL_DEEP),
    ball(0.03, DOOR.w - 0.09, 0.5, 0.07, MUSTARD),
  ]));
  group.add(hinge);
  group.position.set(HOUSE.x, 0, HOUSE.z);
  group.rotation.y = HOUSE.yaw;
  return { group, hinge };
}

/* ---------------------------------------------------------------- plate -- */

/** The food's own colours, as strong as they are given: lit, but not washed out on the pale page. */
let tasty = null;
function food(parts) {
  tasty ??= new THREE.MeshLambertMaterial({ vertexColors: true, toneMapped: false, fog: false });
  const mesh = new THREE.Mesh(mergeParts(parts), tasty);
  mesh.userData.castShadow = true;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** The low table, the blue plate on it with a big bowl of halwa, and the puris, each its own so that it can be eaten. */
function plateGroup() {
  const group = new THREE.Group();
  const top = TABLE.top, r = TABLE.r;
  const parts = [drum(r, r, 0.04, 0, top - 0.02, 0, WOOD, {}, 32), drum(r + 0.012, r + 0.012, 0.016, 0, top - 0.046, 0, WOOD_DARK, {}, 32)];
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * TAU + 0.5;
    parts.push(rod([Math.cos(a) * r * 0.62, top - 0.04, Math.sin(a) * r * 0.62], [Math.cos(a) * r * 0.8, 0, Math.sin(a) * r * 0.8], 0.032, WOOD_DARK, 8));
  }
  group.add(made(parts));
  // The plate, and the bowl of halwa on it, heaped, with nuts on top.
  const bx = 0.215, bz = 0.07;
  const dish = [drum(0.41, 0.34, 0.035, 0, top + 0.018, 0, PLATE_DEEP, {}, 32), drum(0.385, 0.385, 0.006, 0, top + 0.037, 0, PLATE, {}, 32)];
  dish.push(drum(0.17, 0.11, 0.13, bx, top + 0.1, bz, BOWL, {}, 24), drum(0.178, 0.178, 0.018, bx, top + 0.165, bz, BOWL_DEEP, {}, 24));
  dish.push(ball(0.158, bx, top + 0.175, bz, HALWA, { sy: 0.72 }, [0.84, 1.08]));
  for (const [nx, ny, nz] of [[-0.06, 0.09, 0.06], [0.05, 0.095, 0.05], [0, 0.112, -0.01], [0.0, 0.06, 0.115]]) dish.push(ball(0.021, bx + nx, top + 0.175 + ny, bz + nz, '#fff1cf', { sy: 0.7 }, [1, 1], 8, 6));
  group.add(food(dish));
  const puris = PURIS.map(([x, y, z], i) => {
    const mesh = puriMesh();
    mesh.position.set(x, top + y, z);
    mesh.rotation.set(0.42 + 0.06 * (i % 2 ? 1 : -1), 0, 0.12 * (i % 2 ? 1 : -1)); // tipped, so the child sees its round top
    group.add(mesh);
    return mesh;
  });
  group.position.set(TABLE.x, 0, TABLE.z);
  return { group, puris };
}

/** One puri: round, puffed, golden. */
function puriMesh() {
  return food([
    ball(PUFF.r, 0, 0, 0, PURI, { sy: PUFF.up }, [0.8, 1.06], 20, 12),
    // Where the hot oil has browned it.
    ...[[0.3, 0.5, 0.2], [2.2, 0.6, 0.15], [3.9, 0.45, 0.22], [5.2, 0.72, 0.13], [1.4, 0.2, 0.13]].map(([way, out, wide]) => (
      ball(PUFF.r * wide, Math.cos(way) * PUFF.r * out, PUFF.r * PUFF.up * Math.sqrt(1 - out * out) - 0.001, Math.sin(way) * PUFF.r * out, PURI_TOAST, { rx: Math.sin(way) * out * 0.6, rz: -Math.cos(way) * out * 0.6, sy: 0.14 }, [1, 1], 10, 6))),
    // The crisp edge where its two halves meet.
    { geometry: new THREE.TorusGeometry(PUFF.r * 0.985, 0.009, 6, 24), matrix: place(0, 0, 0, { rx: Math.PI / 2 }), color: PURI_EDGE },
  ]);
}

/* ---------------------------------------------------------------- chair -- */

/** The little chair. It faces +z. Its four legs are each their own, so that they can splay when it gives way. */
function chairGroup() {
  const { w, d, seat, slab, back, leg } = CHAIR;
  const group = new THREE.Group();
  const top = new THREE.Group();
  const parts = [
    box(w, slab, d, 0, -slab / 2, 0, TEAL), box(w - 0.06, 0.035, d - 0.1, 0, 0.012, 0.01, MUSTARD),
    box(leg, back, leg, -w / 2 + leg / 2, back / 2, -d / 2 + leg / 2, TEAL), box(leg, back, leg, w / 2 - leg / 2, back / 2, -d / 2 + leg / 2, TEAL),
    box(w, 0.14, 0.045, 0, back - 0.09, -d / 2 + leg / 2, TEAL), box(w - 0.06, 0.12, 0.04, 0, back - 0.36, -d / 2 + leg / 2, TEAL_DEEP),
    ball(0.052, -w / 2 + leg / 2, back + 0.02, -d / 2 + leg / 2, MUSTARD, {}, [0.9, 1.05], 10, 8), ball(0.052, w / 2 - leg / 2, back + 0.02, -d / 2 + leg / 2, MUSTARD, {}, [0.9, 1.05], 10, 8),
  ];
  top.add(made(parts));
  top.position.y = seat;
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => {
    const one = made([box(leg, seat - slab, leg, 0, -(seat - slab) / 2, 0, TEAL_DEEP)]);
    one.position.set(sx * (w / 2 - leg / 2), -slab, sz * (d / 2 - leg / 2));
    one.userData.side = [sx, sz];
    top.add(one);
    return one;
  });
  group.add(top);
  return { group, top, legs };
}

/* ----------------------------------------------------------- the King -- */

/**
 * The Elephant King, in his own metres: he stands on his own place and
 * faces +z, and to the top of his head he is 1.7 high (his crown is more).
 */
const HIP = [0, 0.62, -0.4], NECK = [0, 1.14, 0.5], NOSE = [0, 1.11, 1.08], MOUTH = [0, 0.95, 1.03];
const BODY = { y: 0.93, rx: 0.5, ry: 0.47, rz: 0.66 };
/** His legs: front left and right, hind left and right; and when in the walk each steps. */
const LEGS = [[0.27, 0.36, 0.25], [-0.27, 0.36, 0.75], [0.27, -0.4, 0], [-0.27, -0.4, 0.5]];
const EYE_Y = 1.345;
/** How far back he leans sitting, and how far behind his own place the middle of what he sits on is. */
const SIT = 68 * DEG, SEAT = 0.68;
/** The lowest of him, sitting, over the ground he stood on: his seat is put there. */
const RUMP = HIP[1] + (BODY.y - HIP[1]) * Math.cos(SIT) - HIP[2] * Math.sin(SIT) - Math.hypot(BODY.ry * Math.cos(SIT), BODY.rz * Math.sin(SIT));

/** The trunk: how long, how many rings along it and how many sides round it. */
const TRUNK = { long: 0.96, rings: 24, sides: 14, thick: 0.158, thin: 0.066 };
const LINKS = TRUNK.rings - 1, LINK = TRUNK.long / LINKS;
/** How much of a curl of its end each link takes: most of it at the end. */
const CURL = (() => {
  const w = [0];
  let sum = 0;
  for (let i = 1; i <= LINKS; i += 1) { w.push((i / LINKS) ** 3); sum += w[i]; }
  return w.map((k) => k / sum);
})();
/** How the trunk is held: the way it leaves the face (down from straight ahead), how much it bends along its length, how much its end curls. */
const HANG = [64 * DEG, 30 * DEG, -78 * DEG];
const SHOWN = [48 * DEG, 26 * DEG, -58 * DEG];
const RAISED = [58 * DEG, -228 * DEG, 106 * DEG];

/** Where the end of a trunk held so is: ahead of where it leaves the face, and below. */
function reachOf(a0, bend, curl, out) {
  let angle = a0, f = 0, d = 0;
  for (let i = 1; i <= LINKS; i += 1) {
    angle += bend / LINKS + curl * CURL[i];
    f += LINK * Math.cos(angle);
    d += LINK * Math.sin(angle);
  }
  out[0] = f; out[1] = d;
  return out;
}
const r0 = [0, 0], r1 = [0, 0], r2 = [0, 0];
/** How to hold the trunk so that its end is `f` ahead and `d` below, its end curled `curl`: begun from `guess`. */
function holdFor(f, d, curl, guess, out) {
  let a0 = guess[0], bend = guess[1];
  const h = 0.01;
  for (let i = 0; i < 12; i += 1) {
    reachOf(a0, bend, curl, r0);
    const ex = f - r0[0], ey = d - r0[1];
    if (ex * ex + ey * ey < 1e-7) break;
    reachOf(a0 + h, bend, curl, r1); reachOf(a0, bend + h, curl, r2);
    const j00 = (r1[0] - r0[0]) / h, j01 = (r2[0] - r0[0]) / h, j10 = (r1[1] - r0[1]) / h, j11 = (r2[1] - r0[1]) / h;
    const det = j00 * j11 - j01 * j10;
    if (Math.abs(det) < 1e-7) break;
    a0 += clamp((ex * j11 - ey * j01) / det, -0.4, 0.4);
    bend += clamp((j00 * ey - j10 * ex) / det, -0.6, 0.6);
  }
  out[0] = a0; out[1] = bend; out[2] = curl;
  return out;
}
/** The trunk curled under, its end at his mouth: found once. */
const FED = (() => {
  const f = MOUTH[2] - NOSE[2], d = NOSE[1] - MOUTH[1], curl = 150 * DEG;
  let best = null, least = Infinity;
  for (let a0 = 0.5; a0 < 2.0; a0 += 0.1) for (let bend = 1.0; bend < 5.0; bend += 0.2) {
    const got = reachOf(a0, bend, curl, r0), miss = Math.hypot(got[0] - f, got[1] - d);
    if (miss < least) { least = miss; best = [a0, bend]; }
  }
  return holdFor(f, d, curl, best, [0, 0, 0]);
})();

let wet = null;
const eyeStuff = () => (wet ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0 }));

/** A place on his body's skin, a little proud of it: `theta` from his nose end round to his tail, `phi` round his middle (π is his left side level, 3π/2 the top of his back). */
function onBack(theta, phi, k) {
  return [-BODY.rx * k * Math.cos(phi) * Math.sin(theta), BODY.y - BODY.ry * k * Math.sin(phi) * Math.sin(theta), BODY.rz * k * Math.cos(theta)];
}
/** A piece of a shell over his body: his cloth, and its gold edges. */
const shell = (th0, th1, ph0, ph1, k, color) => ({
  geometry: new THREE.SphereGeometry(1, 30, 8, ph0, ph1 - ph0, th0, th1 - th0),
  matrix: place(0, BODY.y, 0, { rx: Math.PI / 2, sx: BODY.rx * k, sy: BODY.rz * k, sz: BODY.ry * k }), color,
});

function makeKing() {
  const king = {};
  king.root = new THREE.Group();
  // What he sits on rocks about its own feet, and he with it.
  king.rock = new THREE.Group();
  king.rock.position.z = -SEAT;
  king.lean = new THREE.Group();
  king.lean.position.z = SEAT;
  king.body = new THREE.Group();
  king.body.position.set(...HIP);
  king.head = new THREE.Group();
  king.head.position.set(NECK[0] - HIP[0], NECK[1] - HIP[1], NECK[2] - HIP[2]);
  king.head.rotation.order = 'YXZ';
  king.root.add(king.rock); king.rock.add(king.lean); king.lean.add(king.body); king.body.add(king.head);

  // His body, and his cloth: red, edged with gold, a gold sun on each side.
  const A = 0.9, LOW = 0.5;
  const torso = [
    ball(1, 0, BODY.y, 0, SKIN, { sx: BODY.rx, sy: BODY.ry, sz: BODY.rz }, [0.76, 1.05], 30, 20),
    shell(A, Math.PI - A, Math.PI - LOW, TAU + LOW, 1.04, CLOTH),
    shell(A - 0.02, A + 0.075, Math.PI - LOW - 0.01, TAU + LOW + 0.01, 1.052, GOLD), shell(Math.PI - A - 0.075, Math.PI - A + 0.02, Math.PI - LOW - 0.01, TAU + LOW + 0.01, 1.052, GOLD),
    shell(A, Math.PI - A, Math.PI - LOW - 0.02, Math.PI - LOW + 0.1, 1.052, GOLD), shell(A, Math.PI - A, TAU + LOW - 0.1, TAU + LOW + 0.02, 1.052, GOLD),
  ];
  for (const side of [1, -1]) {
    const phi = side > 0 ? Math.PI + 0.3 : TAU - 0.3;
    const [sx, sy, sz] = onBack(Math.PI / 2, phi, 1.05);
    torso.push(ball(0.135, sx, sy, sz, GOLD, { rz: side * 0.3, sx: 0.16 }, [0.94, 1.05], 20, 12), ball(0.075, sx + side * 0.016, sy + 0.005, sz, CLOTH_DEEP, { rz: side * 0.3, sx: 0.2 }, [1, 1], 16, 10));
    for (const along of [-0.36, -0.24, 0.24, 0.36]) torso.push(ball(0.03, ...onBack(Math.PI / 2 + along, phi, 1.05), GOLD, {}, [1, 1], 8, 6));
    // Little gold bells along the hem.
    const hem = side > 0 ? Math.PI - LOW - 0.03 : TAU + LOW + 0.03;
    for (let i = 0; i < 5; i += 1) torso.push(ball(0.032, ...onBack(A + 0.1 + ((Math.PI - 2 * A - 0.2) * i) / 4, hem, 1.06), GOLD_DEEP, {}, [0.9, 1.06], 8, 6));
  }
  king.body.add(made(torso, { from: HIP }));

  // His tail.
  king.tail = new THREE.Group();
  king.tail.position.set(0, 1.08 - HIP[1], -0.63 - HIP[2]);
  king.tail.add(made([rod([0, 0, 0], [0, -0.36, -0.06], 0.026, SKIN_DEEP, 8), ball(0.05, 0, -0.39, -0.065, SKIN_DARK, { sy: 1.4 }, [0.9, 1.05], 10, 8)]));
  king.body.add(king.tail);

  // His legs: short and round, with three pale nails each.
  const legParts = [
    ball(0.172, 0, 0, 0, SKIN, {}, [0.86, 1.0], 16, 10),
    { geometry: new THREE.CylinderGeometry(0.16, 0.18, 0.6, 22), matrix: place(0, -0.3, 0), color: SKIN, shade: [0.74, 1.02] },
    { geometry: new THREE.CylinderGeometry(0.186, 0.19, 0.045, 22), matrix: place(0, -0.5975, 0), color: SKIN_DEEP },
  ];
  for (const a of [-0.62, 0, 0.62]) legParts.push(ball(0.05, Math.sin(a) * 0.168, -0.578, Math.cos(a) * 0.168, NAIL, { ry: a, sy: 0.72, sz: 0.5 }, [0.94, 1.04], 10, 8));
  const legShape = mergeParts(legParts);
  king.legs = LEGS.map(([x, z, when], i) => {
    const mesh = new THREE.Mesh(legShape, flatMaterial());
    mesh.userData.receiveShadow = false;
    mesh.rotation.order = 'YXZ';
    const front = i < 2;
    mesh.userData.home = front ? [x - HIP[0], 0, z - HIP[2]] : [x, HIP[1], z];
    mesh.position.set(...mesh.userData.home);
    mesh.userData.when = when;
    (front ? king.body : king.lean).add(mesh);
    return mesh;
  });

  // His head: big and round, two soft domes on top, rosy cheeks, a smile, two small tusks, and the crown.
  const skull = [
    ball(0.42, 0, 1.24, 0.76, SKIN, { sx: 1.02, sz: 0.96 }, [0.84, 1.06], 30, 22),
    ball(0.2, 0.15, 1.55, 0.72, SKIN, { sy: 0.82 }, [0.95, 1.06], 18, 12), ball(0.2, -0.15, 1.55, 0.72, SKIN, { sy: 0.82 }, [0.95, 1.06], 18, 12),
    // His lower lip, and the inside of his smile over it.
    ball(0.17, 0, 0.93, 0.9, SKIN, { sy: 0.66, sz: 1.05 }, [0.9, 1.04], 18, 12),
    { geometry: new THREE.TorusGeometry(0.27, 0.02, 8, 22, 1.9), matrix: place(0, 1.245, 1.068, { rz: -Math.PI / 2 - 0.95 }), color: '#b53a57' },
  ];
  for (const side of [1, -1]) {
    skull.push(ball(0.075, side * 0.305, 1.12, 1.015, '#f8a9bb', { ry: side * 0.85, sy: 0.72, sz: 0.3 }, [1, 1], 14, 10));
    skull.push({ geometry: new THREE.ConeGeometry(0.052, 0.26, 14), matrix: place(side * 0.2, 0.99, 1.13, { rx: 1.95, rz: -side * 0.22 }), color: TUSK, shade: [0.95, 1.04] });
  }
  // The crown: a gold band with five points, a ball on each, a red cap inside, a red stone in front.
  const cy = 1.69, cz = 0.72;
  skull.push({ geometry: new THREE.CylinderGeometry(0.185, 0.16, 0.1, 24, 1, true), matrix: place(0, cy + 0.05, cz), color: GOLD, shade: [0.9, 1.06] });
  skull.push({ geometry: new THREE.TorusGeometry(0.162, 0.018, 8, 24), matrix: place(0, cy + 0.005, cz, { rx: Math.PI / 2 }), color: GOLD_DEEP });
  skull.push(ball(0.165, 0, cy + 0.07, cz, CLOTH, { sy: 0.62 }, [0.9, 1.05], 16, 10));
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU, px = Math.sin(a) * 0.168, pz = Math.cos(a) * 0.168;
    skull.push({ geometry: new THREE.ConeGeometry(0.052, 0.13, 10), matrix: place(px, cy + 0.155, cz + pz), color: GOLD, shade: [0.92, 1.08] });
    skull.push(ball(0.026, px, cy + 0.228, cz + pz, i % 2 ? '#fff3c4' : GOLD, {}, [1, 1], 8, 6));
  }
  skull.push(ball(0.036, 0, cy + 0.052, cz + 0.172, '#ff5a6e', { sz: 0.6 }, [1, 1], 10, 8));
  king.head.add(made(skull, { from: NECK }));

  // His eyes: big, white, with a dark middle and a spark in it. Drawn flat for a moment to blink.
  const eyes = [];
  for (const side of [1, -1]) {
    eyes.push(ball(0.1, side * 0.205, EYE_Y, 1.07, '#ffffff', { ry: side * 0.42, sz: 0.5 }, [0.95, 1.0], 20, 14));
    eyes.push(ball(0.066, side * 0.212, EYE_Y - 0.004, 1.106, '#2b1d1a', { ry: side * 0.42, sz: 0.5 }, [1, 1], 16, 12));
    eyes.push(ball(0.024, side * 0.212 + 0.026, EYE_Y + 0.028, 1.136, '#ffffff', {}, [1, 1], 8, 6), ball(0.011, side * 0.212 - 0.022, EYE_Y - 0.022, 1.138, '#ffffff', {}, [1, 1], 6, 4));
  }
  const eyeShape = mergeParts(eyes);
  eyeShape.translate(-NECK[0], -EYE_Y, -NECK[2]);
  king.eyes = new THREE.Mesh(eyeShape, eyeStuff());
  king.eyes.userData.castShadow = false;
  king.eyes.userData.receiveShadow = false;
  king.eyes.position.set(0, EYE_Y - NECK[1], 0);
  king.head.add(king.eyes);
  // His eyes shut: two glad arcs, for a blink, a chew and a laugh.
  king.lids = made([1, -1].map((side) => (
    { geometry: new THREE.TorusGeometry(0.068, 0.015, 6, 14, 2.3), matrix: place(side * 0.208, EYE_Y - 0.035, 1.105, { ry: side * 0.42, rz: (Math.PI - 2.3) / 2 }), color: '#2b1d1a' }
  )), { casts: false, from: NECK });
  king.lids.visible = false;
  king.head.add(king.lids);
  // His brows: they go up when he is surprised.
  king.brows = made([
    { geometry: new THREE.TorusGeometry(0.115, 0.013, 6, 14, 1.4), matrix: place(0.21, EYE_Y + 0.045, 1.045, { rx: -0.32, ry: 0.42, rz: (Math.PI - 1.4) / 2 }), color: SKIN_DARK },
    { geometry: new THREE.TorusGeometry(0.115, 0.013, 6, 14, 1.4), matrix: place(-0.21, EYE_Y + 0.045, 1.045, { rx: -0.32, ry: -0.42, rz: (Math.PI - 1.4) / 2 }), color: SKIN_DARK },
  ], { casts: false, from: NECK });
  king.head.add(king.brows);

  // His ears: wide and round, pink inside. Each turns on the side of his head to flap.
  king.ears = [1, -1].map((side) => {
    const ear = new THREE.Group();
    const at = [side * 0.33, 1.36, 0.66];
    ear.position.set(at[0] - NECK[0], at[1] - NECK[1], at[2] - NECK[2]);
    ear.add(made([
      ball(0.33, side * 0.27, -0.1, -0.02, SKIN_DEEP, { sx: 0.95, sy: 1.12, sz: 0.13 }, [0.8, 1.04], 22, 14),
      ball(0.33, side * 0.28, -0.1, 0.026, EAR_IN, { sx: 0.7, sy: 0.86, sz: 0.06 }, [0.9, 1.04], 20, 12),
    ]));
    ear.userData.side = side;
    king.head.add(ear);
    return ear;
  });

  // His trunk: a tube whose every ring is put where the bend of the moment has it.
  const { rings, sides } = TRUNK;
  const count = rings * sides + 1;
  const shape = new THREE.BufferGeometry();
  const position = new Float32Array(count * 3), normal = new Float32Array(count * 3), colour = new Float32Array(count * 3);
  const skin = new THREE.Color(SKIN), tip = new THREE.Color('#f3b3c4'), mixed = new THREE.Color();
  king.radius = [];
  for (let i = 0; i < rings; i += 1) {
    const u = i / LINKS;
    const round = i === LINKS ? 0.62 : i === LINKS - 1 ? 0.92 : 1;
    king.radius.push(lerp(TRUNK.thick, TRUNK.thin, u ** 0.85) * round);
    // Soft rings along it, as a trunk has, and a pink end.
    mixed.copy(skin).multiplyScalar(i % 2 ? 0.955 : 1.02).lerp(tip, smooth((u - 0.9) / 0.1) * 0.8);
    for (let j = 0; j < sides; j += 1) mixed.toArray(colour, (i * sides + j) * 3);
  }
  tip.toArray(colour, (count - 1) * 3);
  const index = [];
  for (let i = 0; i < LINKS; i += 1) for (let j = 0; j < sides; j += 1) {
    const a = i * sides + j, b = i * sides + ((j + 1) % sides), c = a + sides, d = b + sides;
    index.push(a, b, c, b, d, c);
  }
  for (let j = 0; j < sides; j += 1) index.push(LINKS * sides + j, LINKS * sides + ((j + 1) % sides), count - 1);
  shape.setAttribute('position', new THREE.BufferAttribute(position, 3));
  shape.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  shape.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  shape.setIndex(index);
  king.trunk = new THREE.Mesh(shape, flatMaterial());
  king.trunk.frustumCulled = false;
  king.trunk.userData.receiveShadow = false;
  king.head.add(king.trunk);
  king.tip = new THREE.Vector3();
  king.hold = [...HANG, 0];

  // The puri in his trunk.
  king.puri = puriMesh();
  king.puri.visible = false;
  king.head.add(king.puri);
  return king;
}

const turn = new THREE.Quaternion(), link = new THREE.Quaternion(), level = new THREE.Quaternion(), euler = new THREE.Euler(), spoke = new THREE.Vector3(), at = new THREE.Vector3();
/** Bend the trunk: held `[a0, bend, curl]`, turned `yaw` to a side where it leaves the face, and swinging `swing` from side to side. */
function bendTrunk(king, a0, bend, curl, yaw, swing, beat) {
  const { rings, sides } = TRUNK;
  const position = king.trunk.geometry.getAttribute('position'), normal = king.trunk.geometry.getAttribute('normal');
  const p = position.array, n = normal.array;
  turn.setFromEuler(euler.set(a0, yaw, 0, 'YXZ'));
  at.set(NOSE[0] - NECK[0], NOSE[1] - NECK[1], NOSE[2] - NECK[2]);
  for (let i = 0; i < rings; i += 1) {
    if (i > 0) {
      const u = i / LINKS;
      turn.multiply(link.setFromEuler(euler.set(bend / LINKS + curl * CURL[i], (swing * Math.sin(beat - u * 1.9) * 2 * u) / LINKS, 0, 'YXZ')));
      at.add(spoke.set(0, 0, LINK).applyQuaternion(turn));
    }
    const r = king.radius[i];
    for (let j = 0; j < sides; j += 1) {
      const a = (j / sides) * TAU, k = (i * sides + j) * 3;
      spoke.set(Math.cos(a), Math.sin(a), 0).applyQuaternion(turn);
      n[k] = spoke.x; n[k + 1] = spoke.y; n[k + 2] = spoke.z;
      p[k] = at.x + spoke.x * r; p[k + 1] = at.y + spoke.y * r; p[k + 2] = at.z + spoke.z * r;
    }
  }
  spoke.set(0, 0, 1).applyQuaternion(turn);
  king.tip.copy(at).addScaledVector(spoke, 0.05);
  const k = rings * sides * 3;
  n[k] = spoke.x; n[k + 1] = spoke.y; n[k + 2] = spoke.z;
  p[k] = at.x + spoke.x * 0.03; p[k + 1] = at.y + spoke.y * 0.03; p[k + 2] = at.z + spoke.z * 0.03;
  position.needsUpdate = true;
  normal.needsUpdate = true;
}

/* ------------------------------------------------------------ the play -- */

/** Where the King is at each turn of the play: across and out on the stand; and which way he faces (0 is at the child, 90° to the child's right). */
const HELLO = [-0.8, 0.9], LEFT = [-2.7, 0.86], SHOW = [-1.15, 0.86], EATS = [-0.6, 0.86], SITS = [-0.85, 0.95];
const SIDEWAYS = 90 * DEG, SHOWING = 52 * DEG, EATING = 58 * DEG, SITTING = 76 * DEG;
/** The furthest he turns his face from the child while he looks at the girl or the plate: any further and his far eye is a lump on the edge of his forehead. */
const FACED = 32 * DEG;

/** Everything about one moment of the play. Written afresh for every frame, by the turn the step is. */
function fresh(s) {
  s.x = HELLO[0]; s.z = HELLO[1]; s.heading = 0;
  s.gone = 0; s.stride = 0.62; s.steps = 0; s.sway = 0;
  s.sit = 0; s.sag = 0; s.rock = 0; s.jump = 0; s.kick = 0;
  s.look = 'eye'; s.much = 0.75; s.nod = 0; s.tilt = 0; s.away = 9;
  s.hold[0] = HANG[0]; s.hold[1] = HANG[1]; s.hold[2] = HANG[2];
  s.swing = 0.1; s.beat = 0; s.aside = 0; s.reach = 0; s.fed = 0; s.carry = false;
  s.ears = 0.12; s.wide = 0; s.shut = 0; s.grow = 1;
  s.house = 0; s.door = 0; s.plate = 0; s.puris = 4; s.chair = 0;
  s.girl = 'stand'; s.gt = 0; s.facing = -0.55; s.sees = 'king';
  s.calls = -1;
  return s;
}
/** Hold the trunk more as `pose`, `k` of the way. */
function holds(s, pose, k) {
  for (let i = 0; i < 3; i += 1) s.hold[i] = lerp(s.hold[i], pose[i], k);
}
/** Walk from one place to another, from second `t0`, taking `takes`. */
function walks(s, from, to, t, t0, takes, stride = 0.62) {
  const k = smooth((t - t0) / takes);
  s.x = lerp(from[0], to[0], k); s.z = lerp(from[1], to[1], k);
  s.stride = stride;
  s.gone = Math.hypot(to[0] - from[0], to[1] - from[1]) * k;
  s.steps = during(t, t0, t0 + takes, 0.3);
}
/** `count` little jumps for joy, from second `t0`. */
const jumps = (t, t0, count, each = 0.42) => (t > t0 && t < t0 + count * each ? Math.abs(Math.sin(((t - t0) / each) * Math.PI)) : 0);

const TURNS = {
  /** The King, in the middle of the picture: he lifts his trunk to the class, and the girl waves and shows him. */
  hello(s, t) {
    s.x = HELLO[0]; s.z = HELLO[1]; s.heading = 30 * DEG;
    const salute = Math.max(during(t, 1.0, 4.6, 0.6), during(t, 8.6, 11.4, 0.6));
    holds(s, RAISED, salute); s.aside = -0.95 * Math.min(1, salute * 2.2);
    s.swing = 0.1 + 0.3 * salute; s.beat = t * (1.6 + 5 * salute);
    s.ears = 0.15 + 0.7 * salute;
    s.jump = 0.05 * jumps(t, 6.2, 2);
    s.tilt = 0.06 * Math.sin(t * 1.3);
    s.girl = 'hello'; s.gt = t; s.facing = -0.3;
  },

  /** हाथी राजा कहाँ चले? He walks in from the left, swaying from side to side; then lifts his trunk and trumpets. */
  walk(s, t, takes = 5.0, calls = 5.5) {
    walks(s, LEFT, SHOW, t, 0.25, takes);
    s.heading = SIDEWAYS;
    s.sway = s.steps; s.much = 0.55;
    s.swing = 0.12 + 0.3 * s.steps; s.beat = (s.gone / s.stride) * TAU + 0.6;
    s.ears = 0.15 + 0.35 * s.steps;
    s.grow = 0.82 + 0.18 * smooth(t / 0.4);
    const salute = calls < 0 ? 0 : during(t, calls - 0.2, calls + 1.9, 0.45);
    holds(s, RAISED, salute);
    s.ears += 0.6 * salute;
    s.calls = calls;
    s.girl = 'ask'; s.gt = t;
  },

  /** सूँड हिला कर कहाँ चले? He turns to the class and swings his trunk, wide, from side to side. */
  trunk(s, t, takes = 7.2) {
    s.x = SHOW[0]; s.z = SHOW[1];
    const turned = smooth(t / 0.9);
    s.heading = lerp(SIDEWAYS, SHOWING, turned);
    s.gone = 0.22 * turned; s.stride = 0.4; s.steps = during(t, 0, 0.9, 0.25) * 0.7;
    const swings = during(t, 0.8, takes, 0.6);
    holds(s, SHOWN, swings);
    s.swing = 0.1 + 1.3 * swings; s.beat = t * 4.4;
    s.tilt = 0.09 * swings * Math.sin(t * 4.4 - 0.5);
    s.ears = 0.15 + 0.4 * swings;
    s.girl = 'clap'; s.gt = t;
  },

  /** मेरे घर भी आओ ना, Her house comes up, its door opens, she calls him; and he comes, glad. */
  home(s, t, quick = 1) {
    const q = (at) => at * quick;
    s.x = SHOW[0]; s.z = SHOW[1]; s.heading = SHOWING;
    s.house = popUp(t - q(0.25)); s.door = smooth((t - q(1.2)) / (1.0 * quick));
    s.look = t < q(2.3) ? 'house' : 'girl'; s.much = 0.9; s.away = FACED;
    s.jump = 0.06 * jumps(t, q(1.5), 1, 0.45);
    s.ears = 0.15 + 0.7 * during(t, q(1.2), q(2.6), 0.3);
    walks(s, SHOW, EATS, t, q(2.4), q(2.6), 0.4);
    s.heading = lerp(SHOWING, EATING, smooth((t - q(2.4)) / q(2.6)));
    const glad = during(t, q(5.3), q(7.4), 0.5);
    holds(s, RAISED, glad * 0.4);
    s.ears += 0.5 * glad; s.nod = 0.08 * glad * Math.sin(t * 5);
    s.girl = 'beckon'; s.gt = t;
  },

  /** हलवा-पूरी खाओ ना। A plate comes up on a low table; he takes the puris one by one with his trunk, and eats them. */
  eat(s, t, bites = 2, first = 0.7) {
    s.x = EATS[0]; s.z = EATS[1]; s.heading = EATING;
    s.house = 1; s.door = 1;
    s.plate = popUp(t - 0.15);
    s.look = 'plate'; s.much = 0.55; s.away = FACED;
    // Between bites his trunk is tucked up, clear of the table.
    holds(s, FED, 0.35 * smooth(t / 0.4));
    for (let n = 0; n < bites; n += 1) {
      const u = t - first - n * 2.9;
      if (u < 0) break;
      if (u > 0.8) s.puris = 3 - n;
      if (u >= 2.9 && n < bites - 1) continue;
      // Down to the plate, a puri taken, up to his mouth, and a happy chew.
      s.reach = during(u, 0, 1.6, 0.5);
      s.fed = during(u, 1.0, 2.3, 0.5);
      s.carry = u > 0.8 && u < 1.7;
      const chews = during(u, 1.6, 2.8, 0.2);
      s.shut = chews; s.nod = 0.07 * chews * Math.sin(u * 15) + 0.2 * s.reach * (1 - s.fed);
      s.ears = 0.15 + 0.5 * chews;
    }
    if (t > first + bites * 2.9) { s.look = 'eye'; s.much = 0.6; s.ears = 0.5; }
    s.girl = 'offer'; s.gt = t;
  },

  /** आओ बैठो कुर्सी पर, A little chair comes up behind him; he backs up to it and sits down. */
  sit(s, t, quick = 1) {
    const q = (at) => at * quick;
    s.house = 1; s.door = 1; s.plate = 1; s.puris = 2;
    s.chair = popUp(t - q(0.2));
    walks(s, EATS, SITS, t, q(1.1), q(1.5), 0.36);
    s.gone = -s.gone;
    s.heading = lerp(EATING, SITTING, smooth((t - q(1.1)) / q(1.5)));
    s.look = t < q(1.2) ? 'chair' : 'eye'; s.much = 0.8;
    const down = smooth((t - q(2.7)) / q(1.0));
    // He stops just before the seat, and goes back onto it as he sits down.
    const before = 0.26 * smooth((t - q(1.1)) / q(1.5)) * (1 - down);
    s.x += Math.sin(SITTING) * before; s.z += Math.cos(SITTING) * before;
    s.sit = down + 0.05 * Math.sin(clamp01((t - q(3.7)) / 0.5) * Math.PI) * (down >= 1 ? 1 : 0);
    const glad = during(t, q(4.3), 99, 0.5);
    s.kick = glad; s.ears = 0.15 + 0.45 * glad;
    // Glad to be sitting: his trunk swings a little, and his feet kick.
    holds(s, SHOWN, glad * 0.6);
    s.swing = 0.1 + 0.55 * glad; s.beat = t * 4.2;
    s.girl = 'chair'; s.gt = t;
  },

  /** कुर्सी बोली चर-चर-चर! The chair rocks three times, creaking, and gently gives way under him; and they laugh. */
  creak(s, t, from = 1.0, each = 0.78) {
    s.house = 1; s.door = 1; s.plate = 1; s.puris = 2; s.chair = 1;
    s.x = SITS[0]; s.z = SITS[1]; s.heading = SITTING; s.sit = 1;
    const gives = from + 3 * each + 0.15;
    const rocks = during(t, from, gives, 0.15);
    s.rock = 0.085 * rocks * Math.sin(((t - from) / each) * TAU);
    s.sag = clamp01((t - gives) / 0.28);
    s.sag = s.sag >= 1 ? 1 + 0.12 * Math.exp(-(t - gives - 0.28) * 5) * Math.sin((t - gives - 0.28) * 16) : s.sag * s.sag;
    s.wide = during(t, from - 0.1, gives + 1.0, 0.2);
    holds(s, SHOWN, rocks * 0.6);
    // Oh! Up goes his trunk as the chair gives way.
    const jolt = during(t, gives - 0.05, gives + 0.9, 0.2);
    holds(s, RAISED, jolt); s.aside = -0.9 * Math.min(1, jolt * 2.2);
    s.ears = 0.15 + 0.5 * rocks + 0.9 * during(t, gives, gives + 0.8, 0.15);
    // And he laughs: his shoulders shake, his eyes shut, his ears flap.
    const laughs = during(t, gives + 1.3, 99, 0.4);
    s.shut = laughs * (Math.sin((t - gives) * 1.9) > -0.55 ? 1 : 0);
    s.nod = 0.05 * laughs * Math.sin(t * 13);
    s.ears += 0.45 * laughs; s.kick = laughs;
    s.look = 'eye'; s.much = 0.85;
    s.girl = t < gives + 0.5 ? 'gasp' : 'laugh'; s.gt = t < gives + 0.5 ? t - from + 0.4 : t - gives - 0.5;
    s.sees = t < gives + 0.5 ? 'chair' : 'king';
  },

  /** टाटा, हाथी राजा! He waves his trunk, turns, and walks on his way; and trumpets once more as he goes. */
  bye(s, t, calls = 8.0) {
    s.house = 1; s.door = 1;
    const waves = during(t, 0.4, 3.6, 0.5);
    holds(s, RAISED, waves); s.aside = -0.95 * Math.min(1, waves * 2.2);
    const going = smooth((t - 3.7) / 1.3);
    s.heading = lerp(30 * DEG, -SIDEWAYS, going);
    walks(s, HELLO, [-2.35, 0.86], t, 4.4, 5.4);
    if (t < 4.4) { s.gone = 0.3 * going; s.stride = 0.4; s.steps = during(t, 3.7, 5.0, 0.25) * 0.7; }
    s.sway = during(t, 4.6, 9.8, 0.4);
    s.swing = 0.12 + 0.3 * waves + 0.25 * s.sway; s.beat = t < 4 ? t * 6.5 : (s.gone / s.stride) * TAU;
    const salute = during(t, calls - 0.2, calls + 1.9, 0.45);
    holds(s, RAISED, salute);
    s.ears = 0.15 + 0.6 * waves + 0.35 * s.sway + 0.5 * salute;
    s.calls = calls;
    s.girl = 'bye'; s.gt = t; s.facing = t < 6.2 ? -0.75 : lerp(-0.75, -0.25, smooth((t - 6.2) / 0.8));
    s.sees = t < 6.4 ? 'king' : 'eye';
  },

  /** The whole poem once more, a line after a line, for the class to say with it. */
  together(s, t) {
    if (t < 3.8) { TURNS.walk(s, t, 3.2, -1); return; }
    if (t < 6.0) { TURNS.trunk(s, t - 3.8, 2.0); return; }
    if (t < 8.2) { TURNS.home(s, t - 6.0, 0.3); return; }
    if (t < 11.1) { TURNS.eat(s, t - 8.2, 1, 0.3); return; }
    if (t < 13.3) { TURNS.sit(s, t - 11.1, 0.44); s.puris = 3; return; }
    TURNS.creak(s, t - 13.3, 0.3, 0.6);
    s.puris = 3;
    // And at the end both turn to the class: he lifts his trunk and trumpets, she waves.
    const ends = during(t, 18.4, 99, 0.5);
    const cheer = during(t, 18.4, 20.8, 0.5);
    holds(s, RAISED, cheer); s.aside = -0.9 * Math.min(1, cheer * 2.2);
    if (ends > 0.5) s.shut = 0;
    s.calls = 18.6;
    if (t > 20.2) { s.girl = 'hello'; s.gt = t - 20.2 + 0.4; s.sees = 'eye'; s.facing = -0.3; }
  },
};

const STEPS = ['hello', 'walk', 'trunk', 'home', 'eat', 'sit', 'creak', 'together', 'bye'];

/* ------------------------------------------------------------ the part -- */

const moment = fresh({ hold: [0, 0, 0] });
const held = [0, 0, 0], seen = new THREE.Vector3(), plateAt = new THREE.Vector3();

AFRAME.registerComponent('hathiraja', {
  schema: {
    /** Where the child's eyes are, in the stand's own metres: the King and the girl look there. */
    eye: { type: 'vec3', default: { x: 0, y: 0.8, z: 3.9 } },
    /** How big the King is: 1 is 1.7 m to the top of his head. */
    size: { type: 'number', default: 1 },
    /** Each step's word in Hindi, in the order of the steps; and how wide its English is under it, in metres. */
    words: { type: 'array', default: [] },
    wide: { type: 'array', default: [] },
    /** The middle of the foot of the board the word is on (across, up, out), how tall it is, and how tall the Hindi letters are. */
    board: { type: 'vec3', default: { x: 1.9, y: 2.0, z: 0.02 } },
    high: { type: 'number', default: 0.72 },
    letters: { type: 'number', default: 0.3 },
    ink: { type: 'color', default: '#c62b3c' },
    /** The lesson object whose `sound` is his trumpet. */
    voice: { type: 'string', default: '' },
  },

  init() {
    this.root = new THREE.Group();
    this.eye = this.data.eye;
    this.K = this.data.size;

    this.root.add(standGroup(), skyCard());

    this.house = houseGroup();
    this.plate = plateGroup();
    this.chair = chairGroup();
    this.king = makeKing();
    this.king.root.scale.setScalar(this.K);
    this.root.add(this.house.group, this.plate.group, this.chair.group, this.king.root);

    // The boards: one for each step's word, drawn once the writing has come.
    this.boards = [];
    face ??= new FontFace(FACE, 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((loaded) => { document.fonts.add(loaded); });
    face.catch((error) => console.error('[hathiraja] could not load the writing face', error)).then(() => {
      if (this.left) return;
      const { words, wide, board, high, letters, ink } = this.data;
      const drawn = new Map();
      this.boards = words.map((word, i) => {
        if (!drawn.has(word)) {
          const mesh = wordBoard(word, letters, Number(wide[i]) || 0, high, ink);
          mesh.position.set(board.x, board.y + high / 2, board.z);
          mesh.visible = false;
          this.root.add(mesh);
          drawn.set(word, mesh);
        }
        return drawn.get(word);
      });
    });

    this.el.setObject3D('life', this.root);

    fetchModels(this.el.sceneEl, ['girl']).then((models) => {
      if (this.left) return;
      const girl = person(models, { kind: 'girl', height: 1.1, tone: 0, own: {}, wear: { pinafore: null, frock: '#d6557f', trim: '#f6efe2', hair: 'bunches', ribbon: '#3f7fc0' } }, true);
      girl.seed = 1.3;
      this.root.add(girl.mesh);
      this.girl = girl;
      // Said again, so the shadows are set on her who has just arrived.
      this.el.setObject3D('life', this.root);
    });
  },

  tick() {
    const count = STEPS.length;
    const step = Math.min(count, Math.max(1, stepNumber())), t = stepSeconds(), now = lessonSeconds();
    const s = fresh(moment);
    TURNS[STEPS[step - 1]](s, t);
    this.boards.forEach((mesh) => { mesh.visible = false; });
    if (this.boards[step - 1]) this.boards[step - 1].visible = true;

    this.things(s);
    this.poseKing(s, t, now);
    this.poseGirl(s, now);
    this.call(step, t, s.calls);
  },

  /** The house, the plate and the chair: each up or not, and the chair standing or given way. */
  things(s) {
    const { house, plate, chair, K } = this;
    house.group.visible = s.house > 0.01;
    house.group.scale.set(1, Math.max(0.02, s.house), 1);
    house.hinge.rotation.y = 1.7 * s.door;

    plate.group.visible = s.plate > 0.01;
    plate.group.scale.setScalar(Math.max(0.02, s.plate));
    plate.puris.forEach((puri, i) => { puri.visible = i < s.puris; });

    chair.group.visible = s.chair > 0.01;
    // It stands behind where he sits, facing as he does.
    const cx = SITS[0] - Math.sin(SITTING) * SEAT * K, cz = SITS[1] - Math.cos(SITTING) * SEAT * K;
    chair.group.position.set(cx, 0, cz);
    chair.group.rotation.set(0, SITTING, 0);
    chair.group.scale.setScalar(Math.max(0.02, s.chair));
    chair.top.position.y = CHAIR.seat - CHAIR.sag * s.sag;
    chair.top.rotation.x = s.rock * (1 - clamp01(s.sag)) - 0.16 * clamp01(s.sag);
    // Its legs splay as it gives way: the front two forwards, the back two backwards, all a little outwards.
    for (const leg of chair.legs) {
      const [sx, sz] = leg.userData.side;
      const give = clamp01(s.sag);
      leg.rotation.x = -sz * 0.75 * give;
      leg.rotation.z = sx * 0.8 * give;
    }
  },

  /** Stand the King as the moment has him. */
  poseKing(s, t, now) {
    const { king, K } = this;
    const { root, rock, lean, body, head } = king;
    root.position.set(s.x, s.jump, s.z);
    root.rotation.y = s.heading;
    root.scale.setScalar(K * s.grow);

    // Walking: each leg in its turn, and the whole of him swaying from side to side.
    const beat = (s.gone / s.stride) * TAU;
    const sits = clamp01(s.sit);
    rock.rotation.x = s.rock * (1 - 0.6 * clamp01(s.sag));
    lean.rotation.z = (0.11 * s.sway + 0.03 * s.steps * (1 - s.sway)) * Math.sin(beat - 0.5);
    lean.position.x = 0.04 * s.sway * Math.sin(beat - 0.5);
    // Sitting: he is let down until the lowest of him is on the seat, and it goes down with the chair.
    const seat = CHAIR.seat - CHAIR.sag * s.sag;
    lean.position.y = -(RUMP - seat / K) * s.sit + 0.016 * s.steps * Math.abs(Math.sin(beat)) + 0.006 * Math.sin(now * 1.7);
    body.rotation.x = -SIT * s.sit + 0.012 * Math.sin(now * 1.7);
    king.legs.forEach((leg, i) => {
      const [hx, hy, hz] = leg.userData.home;
      const phase = beat + leg.userData.when * TAU, front = i < 2, side = Math.sign(hx);
      const lift = 0.07 * s.steps * Math.max(0, Math.cos(phase));
      leg.position.set(hx, hy + lift, hz);
      const swing = -0.27 * s.steps * Math.sin(phase);
      if (front) {
        // His front legs hang before him, and a little apart.
        leg.rotation.set(swing + sits * (SIT - 0.3), 0, side * 0.12 * sits);
      } else {
        // His hind legs stick out in front, and kick a little when he is glad.
        const kicks = s.kick * sits * 0.16 * Math.sin(now * 6 + (side > 0 ? 0 : Math.PI));
        leg.rotation.set(swing - sits * (1.36 + kicks), side * 0.34 * sits, 0);
      }
    });
    king.tail.rotation.set(0.35 + 0.1 * Math.sin(now * 2.3), 0, 0.45 * Math.sin(now * 3.1) * (1 - sits));

    // His head: turned to what he looks at, as far as a neck goes.
    const fx = Math.sin(s.heading), fz = Math.cos(s.heading);
    const hx = s.x + fx * 0.8 * K, hz = s.z + fz * 0.8 * K;
    const to = this.place(s.look, s);
    const child = shortTurn(s.heading, Math.atan2(this.eye.x - hx, this.eye.z - hz));
    const want = Math.min(clamp(shortTurn(s.heading, Math.atan2(to[0] - hx, to[2] - hz)), -1.05, 1.05) * s.much, child + s.away);
    // It is held level however far back his body leans, and turns about what is up for the land, not for his back.
    level.setFromEuler(euler.set(s.nod - 0.05 * s.much + 0.02 * Math.sin(now * 1.1) - 0.1 * sits, want, s.tilt + lean.rotation.z * -0.5, 'YXZ'));
    head.quaternion.setFromEuler(euler.set(body.rotation.x, 0, 0, 'XYZ')).invert().multiply(level);
    root.updateWorldMatrix(true, false);
    rock.updateWorldMatrix(false, false); lean.updateWorldMatrix(false, false); body.updateWorldMatrix(false, false); head.updateWorldMatrix(false, false);

    // His ears flap: slowly when he is at ease, fast when he is glad.
    const flap = 0.5 + 0.2 * s.ears + (0.1 + 0.42 * s.ears) * Math.sin(now * (2.2 + 7 * s.ears));
    for (const ear of king.ears) ear.rotation.y = ear.userData.side * flap;

    // His eyes: a blink in his own time; shut when he chews or laughs; wide when the chair creaks.
    const shut = s.shut > 0.5 || (now + 1.3) % 3.7 < 0.13;
    const open = 1 + 0.16 * s.wide;
    king.eyes.visible = !shut;
    king.lids.visible = shut;
    king.eyes.scale.set(open, open, 1);
    king.brows.position.y = 0.05 * s.wide + (s.shut > 0.5 ? 0.012 : 0);

    // His trunk: as it is held, or reaching for the plate, or curled to his mouth.
    held[0] = s.hold[0]; held[1] = s.hold[1]; held[2] = s.hold[2];
    let yaw = s.aside;
    if (s.reach > 0.001) {
      // The puri that is next, as his head sees it.
      const next = PURIS[clamp(s.puris - (s.carry ? 0 : 1), 0, PURIS.length - 1)];
      plateAt.set(TABLE.x + next[0], TABLE.top + next[1] + PUFF.r * PUFF.up + 0.03, TABLE.z + next[2]);
      this.root.localToWorld(plateAt);
      head.worldToLocal(plateAt);
      const dx = plateAt.x - (NOSE[0] - NECK[0]), dy = plateAt.y - (NOSE[1] - NECK[1]), dz = plateAt.z - (NOSE[2] - NECK[2]);
      yaw += clamp(Math.atan2(dx, dz), -0.9, 0.9) * s.reach * (1 - s.fed);
      const far = Math.min(Math.hypot(dx, dz), TRUNK.long * 0.96);
      holdFor(far, -dy, 0.25, king.hold, king.hold);
      for (let i = 0; i < 3; i += 1) held[i] = lerp(held[i], king.hold[i], s.reach);
    } else {
      king.hold[0] = 0.7; king.hold[1] = 0.3;
    }
    if (s.fed > 0.001) for (let i = 0; i < 3; i += 1) held[i] = lerp(held[i], FED[i], s.fed);
    bendTrunk(king, held[0], held[1], held[2], yaw, s.swing, s.beat);
    king.puri.visible = s.carry;
    if (s.carry) {
      king.puri.position.copy(king.tip);
      king.puri.scale.setScalar(s.fed > 0.97 ? Math.max(0.05, 1 - (s.fed - 0.97) * 33) : 1);
    }
  },

  /** A place of the play that somebody looks at, by its name. */
  place(name, s) {
    const K = this.K;
    if (name === 'house') return [HOUSE.x, 1.0, HOUSE.z];
    if (name === 'girl') return [GIRL.x, 1.0, GIRL.z];
    if (name === 'plate') return [TABLE.x, TABLE.top, TABLE.z];
    if (name === 'chair') return [SITS[0] - Math.sin(SITTING) * SEAT * K, 0.5, SITS[1] - Math.cos(SITTING) * SEAT * K];
    if (name === 'king') return [s.x + Math.sin(s.heading) * 0.8 * K, (1.3 - 0.15 * s.sit) * K, s.z + Math.cos(s.heading) * 0.8 * K];
    return [this.eye.x, this.eye.y, this.eye.z];
  },

  /** The girl: where she stands, what she does with her hands, and where she looks. */
  poseGirl(s, now) {
    const g = this.girl;
    if (!g) return;
    const p = g.pose, { h } = g.size, t = s.gt;
    putOn(g, { x: GIRL.x, z: GIRL.z, facing: s.facing }, 0);
    if (s.girl === 'laugh') hop(g, p, (t % 1.5) < 0.75 && t < 3.2 ? (t % 1.5) / 0.75 : 0, now, g.seed);
    else stand(g, p, now, g.seed);
    switch (s.girl) {
      case 'hello':
        wave(g, p, now, during(t, 0.6, 5.4));
        usher(g, p, during(t, 6.0, 99) * 0.9, -1);
        break;
      case 'ask':
        // Both hands out and open: "where to?" Then a wave to him.
        for (const side of [1, -1]) grasp(g, p, side, side * h * 0.2, -h * 0.13, h * 0.2, during(t, 0.4, 3.0), 0.45);
        wave(g, p, now, during(t, 3.3, 99), -1);
        break;
      case 'clap': clap(g, p, now, during(t, 0.7, 99)); break;
      case 'beckon':
        wave(g, p, now, during(t, 0.3, 99), -1);
        usher(g, p, during(t, 0.9, 99), 1);
        break;
      case 'offer':
        for (const side of [1, -1]) grasp(g, p, side, side * h * 0.09, -h * 0.17, h * 0.27, during(t, 0.3, 99), 0.5);
        break;
      case 'chair':
        usher(g, p, during(t, 0.3, 4.2), -1);
        clap(g, p, now, during(t, 4.5, 99));
        break;
      case 'gasp':
        for (const side of [1, -1]) grasp(g, p, side, side * h * 0.07, h * 0.18, h * 0.1, during(t, 0.3, 99, 0.25), 0.9);
        break;
      case 'laugh': clap(g, p, now, during(t, 0.1, 99, 0.2), 3); break;
      case 'bye': wave(g, p, now, during(t, 0.3, 99), s.sees === 'eye' ? 1 : -1); break;
      default: break;
    }
    const to = this.place(s.sees, s);
    gazeAt(g, to[0], to[1], to[2], 1);
    strike(g, p);
  },

  /** His trumpet, at its own second of the step. Somebody who joins the step late has missed it: it is not made then, out of time. */
  call(step, t, when) {
    if (step !== this.calledOn) { this.calledOn = step; this.called = false; }
    if (when < 0 || !this.data.voice) return;
    const late = t - when;
    if (late < 0) { this.called = false; return; }
    if (this.called) return;
    this.called = true;
    if (late < 0.4) this.el.emit('performer-calls', { id: this.data.voice });
  },

  remove() {
    this.left = true;
    this.girl?.free?.();
    const shared = flatMaterial();
    this.root.traverse((object) => {
      if (object.isSkinnedMesh || !object.isMesh) return;
      object.geometry.dispose();
      if (object.material !== shared && object.material !== plain && object.material !== wet && object.material !== tasty) { object.material.map?.dispose?.(); object.material.dispose(); }
    });
    plain = null;
    this.el.removeObject3D('life');
  },
});
