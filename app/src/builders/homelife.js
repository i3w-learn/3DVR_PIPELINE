/**
 * The home of the "rooms of my home" lesson: what stands in each room, who is
 * in it and what they are doing there.
 *
 *   homelife   one set of the home. `set` says which:
 *
 *     house      the house with its front taken off, like a doll's house: the
 *                four rooms one over another, each in its own colour, and the
 *                girl who lives there beside it. On step 1 the lamps of the
 *                rooms come on one after another.
 *     kitchen    the counter and the gas stove; a pan on the lit burner and
 *                the mother stirring it
 *     bedroom    the bed, the girl in it under her blanket, the night lamp
 *     bathroom   the bath tub full of foam, the girl in it, her duck
 *     living     the window, the lamp and the picture round the sofa; on the
 *                `family` step the girl, her brother and their mother too
 *
 * The walls and floor of a room are `room` (room.js), with a light ceiling
 * laid under that one's here; the sofa, the rug and the people who cannot be
 * moved are models, stood by the lesson. Everything here is drawn: one
 * colour to a thing, as in a picture book.
 *
 * Each set is laid out in its own metres: across from the middle of the back
 * wall, up from the floor, and out from the face of the back wall towards
 * the child. Every room keeps its own soft wall colour, in the doll's house
 * and when the child is taken inside it, so the child knows the room again.
 *
 * Every frame asks only "it is second 2.1 of step 3" (lesson-seconds.js), so
 * it is the same on every headset and holds still when the teacher pauses.
 * A set the child is not in does nothing.
 *
 * Who the people are, and how a body stands or sits, are the school's
 * (schoollife.js, people-moves.js).
 */

import { block, box, drum, painted, pot } from './habithome.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { namaste, sit, stand, usher, wave } from './people-moves.js';
import { AT, strike } from './people-rig.js';
import { during, gazeAt, handOf, putOn, reachTo, smooth } from './roomfolk.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

/* ------------------------------------------------------------- colours -- */

/** The wall of each room: the same in the doll's house and inside the room (tools/build/myhome.js paints the rooms). */
export const WALLS = { kitchen: '#f7dc93', bedroom: '#9aa7e0', bathroom: '#a6ded6', living: '#f7c9a4' };
const WOOD = '#ddb681', WOOD_DARK = '#b98a55', CREAM = '#fff6e6', WHITE = '#ffffff', STEEL = '#cfd6da', IRON = '#30353a';
const CORAL = '#ea7658', MUSTARD = '#f6c443', LEAF = '#5fae58', TOMATO = '#e2452f';
/** The colour of a lamp's light. */
const WARM = '#ffc56a';
/** The girl's own clothes, wherever she is seen. */
const GIRL_WEARS = { top: '#f2a21c', bottom: '#1f7a6c' };

const a = new THREE.Vector3(), b = new THREE.Vector3(), eye = new THREE.Vector3(), here = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const one = new THREE.Object3D();
const tint = new THREE.Color();
const TAU = Math.PI * 2;

/* ------------------------------------------------------------- drawing -- */

const ball = (r, x, y, z, color, turn = {}, shade = [0.86, 1.05]) => ({ geometry: new THREE.SphereGeometry(r, 16, 10), matrix: place(x, y, z, turn), color, shade });

/** Parts as one thing of matte colour. */
function made(parts, { material = flatMaterial(), casts = true, takes = true } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = takes;
  return mesh;
}

/** Parts that give light and so are not shaded: a lamp's shade, a bulb. */
const shining = () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false });

let glowMap = null, zMap = null, dayMap = null, nightMap = null, hillMap = null, tileMap = null, lidMap = null;

/** A soft round light, bright in the middle and gone at the edge. */
const glowPicture = () => (glowMap ??= painted(128, 128, (c) => {
  const soft = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  soft.addColorStop(0, 'rgba(255,255,255,1)'); soft.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  soft.addColorStop(0.6, 'rgba(255,255,255,0.14)'); soft.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = soft; c.fillRect(0, 0, 128, 128);
}));

/**
 * The glow round a lamp: added to what is behind it, so it lights the wall
 * and never hides it. On a blue wall light that is added comes out white, so
 * there it is `laid` over the wall as its own warm colour.
 */
function glow(x, y, z, size, strength = 0.8, color = WARM, laid = false) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowPicture(), color, transparent: true, opacity: strength, depthWrite: false, fog: false, toneMapped: false, blending: laid ? THREE.NormalBlending : THREE.AdditiveBlending }));
  sprite.position.set(x, y, z);
  sprite.scale.setScalar(size);
  sprite.userData.castShadow = false;
  sprite.userData.strength = strength;
  sprite.renderOrder = 4;
  return sprite;
}

const cloud = (c, x, y, k) => {
  c.fillStyle = '#ffffff';
  for (const [dx, dy, r] of [[-24, 6, 16], [0, -4, 24], [26, 6, 17]]) { c.beginPath(); c.arc(x + dx * k, y + dy * k, r * k, 0, 7); c.fill(); }
  c.fillRect(x - 24 * k, y + 6 * k, 50 * k, 16 * k);
};

/** What is seen out of a window by day: sky, a cloud, a hill and one tree. */
const dayView = () => (dayMap ??= painted(256, 256, (c) => {
  const sky = c.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#8fcdf5'); sky.addColorStop(1, '#e6f6ff');
  c.fillStyle = sky; c.fillRect(0, 0, 256, 256);
  c.fillStyle = '#fff1b8'; c.beginPath(); c.arc(206, 50, 24, 0, 7); c.fill();
  cloud(c, 78, 66, 1);
  c.fillStyle = '#a5d982'; c.beginPath(); c.ellipse(120, 270, 210, 78, 0, 0, 7); c.fill();
  c.fillStyle = '#8a5a34'; c.fillRect(160, 150, 14, 62);
  c.fillStyle = '#4fae4a';
  for (const [x, y, r] of [[167, 128, 38], [140, 148, 26], [194, 148, 26]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  c.fillStyle = '#70c460'; c.beginPath(); c.arc(156, 116, 16, 0, 7); c.fill();
}));

/** And by night: the moon and a few stars. */
const nightView = () => (nightMap ??= painted(256, 256, (c) => {
  const sky = c.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#161f52'); sky.addColorStop(1, '#3a4a96');
  c.fillStyle = sky; c.fillRect(0, 0, 256, 256);
  const halo = c.createRadialGradient(168, 92, 20, 168, 92, 90);
  halo.addColorStop(0, 'rgba(255,240,190,0.4)'); halo.addColorStop(1, 'rgba(255,240,190,0)');
  c.fillStyle = halo; c.fillRect(0, 0, 256, 256);
  c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(168, 92, 40, 0, 7); c.fill();
  c.fillStyle = '#263270'; c.beginPath(); c.arc(188, 78, 36, 0, 7); c.fill();
  c.fillStyle = '#fff8dc';
  for (const [x, y, r] of [[50, 48, 5], [96, 104, 3.5], [44, 150, 4], [112, 36, 3], [214, 168, 4.5], [74, 196, 3]]) {
    c.beginPath();
    for (let k = 0; k < 8; k += 1) { const turn = (k / 8) * TAU, far = k % 2 ? r * 0.42 : r * 1.5; c.lineTo(x + Math.cos(turn) * far, y + Math.sin(turn) * far); }
    c.fill();
  }
  c.fillStyle = '#1b2456'; c.beginPath(); c.ellipse(120, 276, 210, 62, 0, 0, 7); c.fill();
}));

/** The picture on the sitting room wall: the sun over two hills. */
const hillView = () => (hillMap ??= painted(256, 192, (c) => {
  c.fillStyle = '#fff3d2'; c.fillRect(0, 0, 256, 192);
  c.fillStyle = '#f59a3c'; c.beginPath(); c.arc(128, 84, 36, 0, 7); c.fill();
  c.fillStyle = '#74b86a'; c.beginPath(); c.ellipse(70, 206, 130, 82, 0, 0, 7); c.fill();
  c.fillStyle = '#4f9f66'; c.beginPath(); c.ellipse(200, 214, 120, 78, 0, 0, 7); c.fill();
}));

/** White wall tiles, a hand's width each. */
const tiles = () => (tileMap ??= painted(64, 64, (c) => {
  c.fillStyle = '#d3e8e4'; c.fillRect(0, 0, 64, 64);
  c.fillStyle = '#fbfdfc'; c.fillRect(2, 2, 60, 60);
}));

/** A small soft "z", for somebody asleep. */
const zPicture = () => (zMap ??= painted(64, 64, (c) => {
  c.strokeStyle = '#fff7da'; c.lineWidth = 10; c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath(); c.moveTo(16, 16); c.lineTo(48, 16); c.lineTo(16, 48); c.lineTo(48, 48); c.stroke();
}));

/**
 * A shut eye, to lay over an open one: soft skin that fades out at its rim,
 * and a line of lashes. The girl is a model made from a real child, whose
 * eyes are open in her picture; this is how she is seen to fall asleep.
 */
const lidPicture = () => (lidMap ??= painted(128, 96, (c) => {
  const soft = c.createRadialGradient(64, 48, 0, 64, 48, 64);
  soft.addColorStop(0, LIDS.skin); soft.addColorStop(0.62, LIDS.skin); soft.addColorStop(1, `${LIDS.skin}00`);
  c.save(); c.translate(0, 12); c.scale(1, 0.75); c.fillStyle = soft; c.fillRect(0, 0, 128, 128); c.restore();
  c.strokeStyle = '#3a2218'; c.lineCap = 'round'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(26, 50); c.quadraticCurveTo(64, 76, 102, 50); c.stroke();
  c.lineWidth = 3;
  for (const [k, long] of [[0.25, 7], [0.5, 9], [0.75, 7]]) {
    const x = 26 + 76 * k, y = 50 + 52 * k * (1 - k);
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + (k - 0.5) * 8, y + long); c.stroke();
  }
}));

/** A flat picture that is not shaded: a view out of a window, a painting. */
function picture(map, w, h, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: false }));
  mesh.position.set(x, y, z);
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** A frame round a picture `w` by `h` whose middle is at `x y`, on the back wall. `bars` for a window's cross. */
function frame(x, y, w, h, color, bars = false, t = 0.055) {
  const parts = [
    box(w + 2 * t, t, 0.07, x, y + h / 2 + t / 2, 0.045, color), box(w + 2 * t, t, 0.07, x, y - h / 2 - t / 2, 0.045, color),
    box(t, h, 0.07, x - w / 2 - t / 2, y, 0.045, color), box(t, h, 0.07, x + w / 2 + t / 2, y, 0.045, color),
  ];
  if (bars) parts.push(box(0.035, h, 0.05, x, y, 0.04, color), box(w, 0.035, 0.05, x, y, 0.04, color), box(w + 0.26, 0.04, 0.13, x, y - h / 2 - t - 0.02, 0.07, color));
  return parts;
}

/** The size of each room, as tools/build/myhome.js builds its shell. */
const ROOM = { width: 6, depth: 5, height: 2.9 };

/** A room's ceiling: one light warm colour that is not shaded, a hair under the shell's own, which comes out grey. */
function ceiling() {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.width - 0.16, ROOM.depth - 0.16), new THREE.MeshBasicMaterial({ color: '#fff0da', toneMapped: false, fog: false }));
  mesh.rotation.x = Math.PI / 2;
  mesh.position.set(0, ROOM.height - 0.004, (ROOM.depth - 0.16) / 2);
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** The board a room's name is written on: cream, with a wooden edge. `x y z` is the middle of its foot. */
function nameBoard([x, y, z, w, h], posts) {
  const parts = [box(w + 0.09, h + 0.09, 0.03, x, y + h / 2, z, '#c98f52'), box(w, h, 0.03, x, y + h / 2, z + 0.006, '#ffe9c4')];
  if (posts) for (const s of [-1, 1]) parts.push(box(0.07, y + h / 2, 0.05, x + s * (w / 2 - 0.16), (y + h / 2) / 2, z - 0.04, '#b9793f'));
  return made(parts);
}

/* --------------------------------------------------------------- house -- */

/** The doll's house: how wide and high one room of it is, how deep, and how thick a wall. */
const CELL = { w: 1.95, h: 1.7, deep: 1.5, t: 0.1 };
/** Its four rooms, in the order their lamps come on, which is the order the child is taken through them. */
const CELLS = [
  { room: 'kitchen', column: -1, floor: 0.12, at: 1.2 },
  { room: 'bedroom', column: -1, floor: 1.94, at: 2.4 },
  { room: 'bathroom', column: 1, floor: 1.94, at: 3.6 },
  { room: 'living', column: 1, floor: 0.12, at: 4.8 },
];
/** How much smaller than that the house is stood. */
const HOUSE = 0.84;
/** Where the girl stands beside her house, and how tall: big enough to be seen as the one who speaks, her feet above the caption. */
const BESIDE = { x: 1.9, z: 1.78, facing: -0.3, tall: 1.52 };

/** A roof with two slopes: a prism lying along the house, its ridge `rise` over the eaves. */
const gable = (half, rise, from, to, y, color) => ({
  geometry: new THREE.CylinderGeometry(1, 1, 1, 3),
  matrix: place(0, y + rise / 3, (from + to) / 2, { rx: -Math.PI / 2, sx: half / 0.866, sy: to - from, sz: rise / 1.5 }),
  color, flat: true,
});

/** The small furniture of each room of the doll's house. `x0` is the room's left wall and `f` its floor. */
const SMALL = {
  kitchen: (x0, f) => [
    block(x0 + 0.25, x0 + 1.3, f, f + 0.5, 0.35, 0.82, WOOD), block(x0 + 0.22, x0 + 1.33, f + 0.5, f + 0.545, 0.32, 0.85, CREAM),
    block(x0 + 0.5, x0 + 1.02, f + 0.545, f + 0.6, 0.42, 0.74, STEEL),
    drum(0.11, 0.075, 0.075, x0 + 0.64, f + 0.645, 0.58, IRON), drum(0.095, 0.095, 0.01, x0 + 0.64, f + 0.675, 0.58, '#f0b32e'),
    drum(0.1, 0.1, 0.34, x0 + 1.6, f + 0.17, 0.6, '#d63a2f'), ball(0.1, x0 + 1.6, f + 0.34, 0.6, '#d63a2f', { sy: 0.6 }), drum(0.04, 0.04, 0.08, x0 + 1.6, f + 0.43, 0.6, IRON),
    block(x0 + 0.3, x0 + 1.05, f + 1.02, f + 1.05, 0.08, 0.27, WOOD_DARK),
    ...[['#e8793a', 0.42], [MUSTARD, 0.62], ['#7fb77e', 0.82]].map(([color, x]) => drum(0.055, 0.055, 0.15, x0 + x, f + 1.125, 0.17, color)),
    ...frame(x0 + 1.5, f + 1.08, 0.36, 0.36, WHITE, false, 0.04), block(x0 + 1.32, x0 + 1.68, f + 0.9, f + 1.26, 0.08, 0.1, '#bfe3f7'),
  ],
  bedroom: (x0, f) => [
    block(x0 + 0.3, x0 + 1.4, f + 0.1, f + 0.26, 0.3, 0.95, WOOD), block(x0 + 0.32, x0 + 1.38, f + 0.26, f + 0.38, 0.32, 0.93, CREAM),
    block(x0 + 0.24, x0 + 0.31, f, f + 0.74, 0.3, 0.95, WOOD_DARK), block(x0 + 1.39, x0 + 1.45, f, f + 0.46, 0.3, 0.95, WOOD_DARK),
    ball(1, x0 + 0.52, f + 0.42, 0.62, WHITE, { sx: 0.16, sy: 0.06, sz: 0.26 }),
    block(x0 + 0.72, x0 + 1.385, f + 0.38, f + 0.45, 0.31, 0.94, CORAL), block(x0 + 0.72, x0 + 1.385, f + 0.2, f + 0.45, 0.93, 0.955, CORAL),
    block(x0 + 0.68, x0 + 0.76, f + 0.38, f + 0.46, 0.31, 0.955, CREAM),
    ...frame(x0 + 1.45, f + 1.08, 0.4, 0.4, WHITE, false, 0.04), block(x0 + 1.25, x0 + 1.65, f + 0.88, f + 1.28, 0.08, 0.1, '#27336b'),
    ball(0.09, x0 + 1.5, f + 1.12, 0.1, '#fff3c4', { sz: 0.2 }, [1, 1]),
  ],
  bathroom: (x0, f) => [
    block(x0, x0 + CELL.w, f, f + 0.62, 0.08, 0.095, '#f6faf8'), block(x0, x0 + CELL.w, f + 0.62, f + 0.66, 0.08, 0.1, '#5fb7b0'),
    drum(0.3, 0.26, 0.33, x0 + 0.9, f + 0.205, 0.72, '#5fb3c4', { sx: 1.8 }, 24), drum(0.315, 0.3, 0.035, x0 + 0.9, f + 0.385, 0.72, WHITE, { sx: 1.8 }, 24), ...[-0.3, 0.3].flatMap((x) => [0.58, 0.86].map((z) => ball(0.04, x0 + 0.9 + x, f + 0.03, z, MUSTARD))),
    ...[[-0.3, 0.07], [-0.1, 0.1], [0.12, 0.08], [0.32, 0.07], [0, 0.07], [-0.2, 0.06]].map(([x, r], i) => ball(r, x0 + 0.9 + x, f + 0.41, 0.72 + (i % 2 ? 0.06 : -0.05), WHITE, {}, [0.95, 1.04])),
    ball(0.05, x0 + 1.24, f + 0.44, 0.78, '#ffd23a'), ball(0.032, x0 + 1.24, f + 0.5, 0.81, '#ffd23a'),
    block(x0 + 1.42, x0 + 1.72, f + 0.78, f + 1.2, 0.08, 0.115, MUSTARD),
    ...frame(x0 + 0.42, f + 1.14, 0.36, 0.32, WHITE, false, 0.04), block(x0 + 0.24, x0 + 0.6, f + 0.98, f + 1.3, 0.08, 0.1, '#bfe3f7'),
  ],
  living: (x0, f) => [
    block(x0 + 0.32, x0 + 1.72, f, f + 0.014, 0.82, 1.4, '#c9483a'), block(x0 + 0.42, x0 + 1.62, f + 0.014, f + 0.02, 0.9, 1.32, '#f3d9b0'),
    block(x0 + 0.5, x0 + 1.5, f + 0.06, f + 0.32, 0.3, 0.8, '#8a4f32'), block(x0 + 0.5, x0 + 1.5, f + 0.32, f + 0.72, 0.3, 0.46, '#7a4429'),
    block(x0 + 0.4, x0 + 0.54, f + 0.04, f + 0.5, 0.3, 0.8, '#7a4429'), block(x0 + 1.46, x0 + 1.6, f + 0.04, f + 0.5, 0.3, 0.8, '#7a4429'),
    ball(0.1, x0 + 0.7, f + 0.42, 0.56, MUSTARD, { sz: 0.6 }), ball(0.1, x0 + 1.3, f + 0.42, 0.56, '#5fb7b0', { sz: 0.6 }),
    drum(0.1, 0.08, 0.16, x0 + 0.2, f + 0.08, 0.4, '#c9684a'), ball(0.17, x0 + 0.2, f + 0.36, 0.4, LEAF, {}, [0.8, 1.08]),
    ...frame(x0 + 1.0, f + 1.16, 0.44, 0.3, WOOD_DARK, false, 0.04), block(x0 + 0.78, x0 + 1.22, f + 1.01, f + 1.31, 0.08, 0.1, '#fff3d2'),
    ball(0.07, x0 + 1.0, f + 1.17, 0.1, '#f59a3c', { sz: 0.2 }, [1, 1]),
  ],
};

function house(self) {
  const { w, h, deep, t } = CELL;
  const out = w + t / 2 + t, top = 0.12 + 2 * h + 0.12;
  const parts = [];
  const SHELL = '#fff3dc', EDGE = '#f3dcb6';
  // The house is a little smaller than its rooms were drawn, so that it, its name and the girl are all in front of the child.
  const body = new THREE.Group();
  body.scale.setScalar(HOUSE);
  self.root.add(body);

  // The ground it stands on, the two floors and the lid; the two side walls and the one in the middle.
  parts.push(block(-out - 0.12, out + 0.12, 0, 0.12, -0.05, deep + 0.16, '#e6c9a0'));
  parts.push(block(-out, out, 0.12 + h, 0.24 + h, 0, deep, EDGE), block(-out, out, top, top + 0.1, 0, deep, EDGE));
  parts.push(block(-out, -out + t, 0.12, top, 0, deep, SHELL), block(out - t, out, 0.12, top, 0, deep, SHELL), block(-t / 2, t / 2, 0.12, top, 0, deep, SHELL));
  parts.push(block(-out, out, 0.12, top, -0.06, 0, SHELL));
  // The roof and its chimney.
  const eaves = top + 0.1, rise = 1.12;
  parts.push(gable(out + 0.3, rise, -0.12, deep + 0.22, eaves, '#e0694a'));
  // Near the front of the roof: further back the roof itself hides it from a child on the ground.
  parts.push(block(1.0, 1.36, eaves + 0.3, eaves + 1.08, 1.2, 1.56, '#d9825c'), block(0.95, 1.41, eaves + 1.08, eaves + 1.16, 1.15, 1.61, CREAM));
  // A round window under the ridge.
  parts.push({ geometry: new THREE.CylinderGeometry(0.2, 0.2, 0.03, 24), matrix: place(0, eaves + 0.42, deep + 0.225, { rx: Math.PI / 2 }), color: CREAM });
  parts.push({ geometry: new THREE.CylinderGeometry(0.15, 0.15, 0.04, 24), matrix: place(0, eaves + 0.42, deep + 0.228, { rx: Math.PI / 2 }), color: '#bfe3f7' });

  self.cells = CELLS.map((cell) => {
    const x0 = cell.column < 0 ? -w - t / 2 : t / 2, f = cell.floor;
    const wall = new THREE.Color(WALLS[cell.room]);
    const hex = (k) => `#${wall.clone().multiplyScalar(k).getHexString()}`;
    // The back wall in the room's own colour, its floor, and the two sides a little deeper.
    parts.push(block(x0, x0 + w, f, f + h, 0, 0.08, WALLS[cell.room]));
    parts.push(block(x0, x0 + w, f, f + 0.02, 0.08, deep, cell.room === 'bathroom' ? '#e3ece9' : '#dcbd92'));
    parts.push(block(x0, x0 + 0.012, f, f + h, 0.08, deep, hex(0.93)), block(x0 + w - 0.012, x0 + w, f, f + h, 0.08, deep, hex(0.93)));
    parts.push(...SMALL[cell.room](x0, f + 0.02));

    // Its lamp: a cord, a shade and a bulb, with the glow that comes on.
    const lx = x0 + w / 2, ly = f + h - 0.36, lz = 0.78;
    parts.push(rod([lx, f + h, lz], [lx, ly + 0.1, lz], 0.008, IRON), drum(0.04, 0.15, 0.12, lx, ly + 0.06, lz, '#e9743a', {}, 20));
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), new THREE.MeshBasicMaterial({ color: '#b9b3a6', toneMapped: false, fog: false }));
    bulb.position.set(lx, ly - 0.02, lz);
    bulb.userData.castShadow = false;
    const light = glow(lx, ly - 0.06, lz + 0.1, 1.1, 0.5);
    // Until the lamp is on the room is in the dusk: a dark sheet across its open front.
    const veil = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#2b2350', transparent: true, opacity: 0.5, depthWrite: false, fog: false }));
    veil.position.set(x0 + w / 2, f + h / 2, deep + 0.012);
    veil.userData.castShadow = false;
    veil.renderOrder = 3;
    body.add(bulb, light, veil);
    return { ...cell, bulb, light, veil };
  });

  // It throws a shadow on the ground and takes none: its own roof would put every room in the dark.
  body.add(made(parts, { takes: false }));

  self.people(['girl'], (models) => {
    self.girl = person(models, { kind: 'girl', height: BESIDE.tall, tone: 0, own: GIRL_WEARS, wear: { frock: GIRL_WEARS.top } }, true);
    return [self.girl];
  });

  const OFF = new THREE.Color('#b9b3a6'), ON = new THREE.Color('#fff4c8');
  self.act = (t, step) => {
    for (const [i, cell] of self.cells.entries()) {
      const on = step === 1 ? smooth((t - cell.at) / 0.55) : 1;
      cell.veil.visible = on < 0.995;
      cell.veil.material.opacity = 0.5 * (1 - on);
      cell.bulb.material.color.copy(OFF).lerp(ON, on);
      cell.light.material.opacity = on * (0.5 + 0.04 * Math.sin(t * 2.1 + i * 1.7));
      cell.light.scale.setScalar(0.4 + 0.75 * on);
    }
    const g = self.girl;
    if (!g) return;
    // A wave to the child, and then an open hand to the house: "this is my home".
    putOn(g, BESIDE, 0);
    stand(g, g.pose, t, 1.3);
    const waves = during(t, 0.2, 3.3), shows = during(t, 3.7, 9.2, 0.5);
    if (shows > 0) usher(g, g.pose, shows, -1);
    if (waves > 0) wave(g, g.pose, t, waves, 1);
    gazeAt(g, self.eye.x, self.eye.y, self.eye.z);
    const toHouse = during(t, 4.2, 6.4, 0.5);
    if (toHouse > 0) gazeAt(g, 0.5, 1.9, 1.3, toHouse * 0.8);
    strike(g);
  };
}

/* ------------------------------------------------------------- kitchen -- */

const COUNTER = { x0: -1.2, x1: 1.2, z0: 1.05, z1: 1.67, top: 0.86 };
const STOVE = { x: -0.2, z: 1.3, top: COUNTER.top + 0.085, pan: -0.38, other: -0.02 };
const COOK = { x: -0.34, z: 0.8, facing: 0 };
const FLAMES = 14, PUFFS = 9;

function kitchen(self) {
  const { x0, x1, z0, z1, top } = COUNTER;
  const parts = [];

  // The counter: a wooden body with four doors, on a plinth, under a pale top.
  parts.push(block(x0 + 0.06, x1 - 0.06, 0, 0.08, z0 + 0.06, z1 - 0.06, WOOD_DARK), block(x0 + 0.03, x1 - 0.03, 0.08, top - 0.04, z0 + 0.03, z1 - 0.03, WOOD));
  parts.push(block(x0, x1, top - 0.04, top, z0, z1, '#f3e3c6'));
  for (let i = 0; i < 4; i += 1) {
    const x = x0 + 0.33 + i * 0.58;
    parts.push(box(0.52, 0.62, 0.02, x, 0.45, z1 - 0.025, '#e9c796'), ball(0.022, x + (i % 2 ? -0.2 : 0.2), 0.62, z1 - 0.005, WOOD_DARK));
  }

  // The gas stove: steel, with a dark glass top, two burners and a knob for each.
  const { x: sx, z: sz } = STOVE;
  parts.push(box(0.7, 0.06, 0.4, sx, top + 0.04, sz, STEEL), box(0.66, 0.014, 0.36, sx, top + 0.077, sz, IRON));
  for (const [i, bx] of [STOVE.pan, STOVE.other].entries()) {
    parts.push(drum(0.07, 0.078, 0.02, bx, top + 0.094, sz, '#15181b', {}, 20), drum(0.035, 0.035, 0.03, bx, top + 0.1, sz, '#6b7278', {}, 14));
    // The four arms a pan stands on.
    for (let k = 0; k < 4; k += 1) {
      const turn = (k / 4) * TAU + Math.PI / 4;
      parts.push(box(0.085, 0.022, 0.014, bx + Math.cos(turn) * 0.105, top + 0.111, sz + Math.sin(turn) * 0.105, '#15181b', { ry: -turn }));
    }
    parts.push({ geometry: new THREE.CylinderGeometry(0.026, 0.026, 0.03, 14), matrix: place(bx, top + 0.04, sz + 0.21, { rx: Math.PI / 2 }), color: i ? IRON : '#e8541c' });
  }
  // The gas cylinder beside the counter, and the pipe from it.
  parts.push(drum(0.15, 0.15, 0.44, 1.52, 0.26, 0.86, '#d63a2f', {}, 22), ball(0.15, 1.52, 0.48, 0.86, '#d63a2f', { sy: 0.62 }), drum(0.16, 0.16, 0.04, 1.52, 0.03, 0.86, '#a82a22', {}, 22));
  parts.push(drum(0.05, 0.05, 0.1, 1.52, 0.6, 0.86, IRON, {}, 12), rod([1.52, 0.66, 0.86], [1.3, 0.8, 1.0], 0.012, '#e8793a'), rod([1.3, 0.8, 1.0], [1.18, 0.8, 1.2], 0.012, '#e8793a'));

  // A board with what is to be cooked: three tomatoes, a carrot and a green chilli.
  parts.push(box(0.4, 0.022, 0.26, 0.62, top + 0.011, 1.36, '#c9925a'));
  for (const [x, z] of [[0.5, 1.33], [0.6, 1.4], [0.61, 1.3]]) parts.push(ball(0.042, x, top + 0.062, z, TOMATO, { sy: 0.88 }), ball(0.012, x, top + 0.1, z, LEAF));
  parts.push({ geometry: new THREE.ConeGeometry(0.022, 0.16, 10), matrix: place(0.74, top + 0.043, 1.36, { rz: Math.PI / 2, ry: 0.5 }), color: '#f08a24' });
  parts.push(rod([0.7, top + 0.03, 1.44], [0.8, top + 0.03, 1.47], 0.009, LEAF, 6));

  // A steel plate of rotis, made already.
  parts.push(drum(0.15, 0.13, 0.014, -0.86, top + 0.007, 1.38, STEEL, {}, 28));
  for (const [i, [x, z]] of [[-0.87, 1.385], [-0.85, 1.37], [-0.865, 1.38]].entries()) {
    parts.push(drum(0.108, 0.108, 0.008, x, top + 0.02 + i * 0.009, z, i === 2 ? '#edcf98' : '#e3c084', {}, 24));
  }
  for (const [x, z] of [[-0.9, 1.4], [-0.83, 1.35], [-0.86, 1.43], [-0.8, 1.41]]) parts.push(drum(0.012, 0.012, 0.002, x, top + 0.043, z, '#b9803a', {}, 8));

  // On the wall: a shelf of jars.
  parts.push(box(1.05, 0.035, 0.2, 1.75, 1.42, 0.1, WOOD_DARK), box(0.04, 0.12, 0.16, 1.32, 1.35, 0.08, WOOD_DARK), box(0.04, 0.12, 0.16, 2.18, 1.35, 0.08, WOOD_DARK));
  for (const [i, color] of ['#e8793a', MUSTARD, '#7fb77e', '#e06a7a'].entries()) {
    const x = 1.4 + i * 0.23;
    parts.push(drum(0.07, 0.07, 0.19, x, 1.535, 0.1, color, {}, 18), drum(0.074, 0.074, 0.03, x, 1.645, 0.1, CREAM, {}, 18));
  }
  parts.push(...frame(-1.8, 1.62, 0.95, 0.95, WHITE, true));

  // The pan: an iron kadhai with two ears, and the dal in it.
  const px = STOVE.pan, py = top + 0.122;
  parts.push(pot([[0.0005, 0], [0.06, 0], [0.11, 0.028], [0.145, 0.075], [0.156, 0.08], [0.15, 0.088], [0.108, 0.042], [0.058, 0.016], [0.0005, 0.016]], px, py, sz, IRON, {}, 28));
  for (const s of [-1, 1]) parts.push(box(0.05, 0.012, 0.07, px + s * 0.175, py + 0.08, sz, IRON));
  parts.push(drum(0.128, 0.128, 0.004, px, py + 0.066, sz, '#f0b32e', {}, 24));
  for (const [x, z, color] of [[0.05, 0.02, LEAF], [-0.04, 0.05, TOMATO], [0.01, -0.06, LEAF], [-0.06, -0.03, TOMATO], [0.07, -0.04, '#fff3c4']]) parts.push(ball(0.012, px + x, py + 0.069, sz + z, color));
  self.root.add(made(parts));
  self.root.add(picture(dayView(), 0.95, 0.95, -1.8, 1.62, 0.02));

  // The lamp that hangs over the shelf, from an arm on the wall.
  const lamp = { x: 1.75, y: 2.12, z: 0.32, arm: 2.56 };
  self.root.add(made([
    rod([lamp.x, lamp.arm, 0], [lamp.x, lamp.arm, lamp.z + 0.02], 0.012, IRON), drum(0.05, 0.05, 0.02, lamp.x, lamp.arm, 0.012, IRON, { rx: Math.PI / 2 }, 14),
    rod([lamp.x, lamp.arm, lamp.z], [lamp.x, lamp.y + 0.16, lamp.z], 0.008, IRON), drum(0.05, 0.21, 0.17, lamp.x, lamp.y + 0.085, lamp.z, '#e9743a', {}, 24),
  ]));
  self.root.add(made([ball(0.055, lamp.x, lamp.y - 0.01, lamp.z, '#fff4c8', {}, [1, 1])], { material: shining(), casts: false }));
  self.lamp = glow(lamp.x, lamp.y - 0.12, lamp.z, 1.7, 0.7);
  self.root.add(self.lamp);

  // The ladle in her hand.
  self.ladle = made([rod([0, -0.02, 0], [0, 0.25, 0], 0.008, STEEL, 7), { geometry: new THREE.SphereGeometry(0.036, 14, 8, 0, TAU, Math.PI / 2, Math.PI / 2), matrix: place(0, 0.0, 0.02), color: STEEL }]);
  self.root.add(self.ladle);

  // The flames under the pan: a ring of blue ones, one batch.
  const flame = new THREE.ConeGeometry(0.014, 0.06, 6).translate(0, 0.03, 0);
  self.flames = new THREE.InstancedMesh(flame, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false, fog: false }), FLAMES);
  self.flames.userData.castShadow = false;
  self.flames.frustumCulled = false;
  self.root.add(self.flames);
  self.fire = glow(px, top + 0.13, sz + 0.05, 0.5, 0.5, '#6bb6ff');
  self.root.add(self.fire);

  // Steam off the pan.
  self.puffs = Array.from({ length: PUFFS }, () => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowPicture(), transparent: true, depthWrite: false, fog: false, opacity: 0 }));
    sprite.userData.castShadow = false;
    sprite.renderOrder = 5;
    self.root.add(sprite);
    return sprite;
  });

  self.people(['woman'], (models) => {
    self.mother = person(models, { kind: 'woman', height: 1.56, own: {}, wear: { top: '#e2567c', bottom: '#6a3fa0' }, skin: '#a87048' }, true);
    return [self.mother];
  });

  const GOLD = new THREE.Color('#ffb02e');
  self.act = (t) => {
    for (let i = 0; i < FLAMES; i += 1) {
      const round = (i / FLAMES) * TAU;
      const lick = 0.8 + 0.25 * Math.sin(t * 17 + i * 2.1) + 0.15 * Math.sin(t * 29 + i * 5.3);
      one.position.set(px + Math.cos(round) * 0.082, top + 0.098, sz + Math.sin(round) * 0.082);
      one.rotation.set(Math.sin(round) * 0.55, 0, -Math.cos(round) * 0.55);
      one.scale.set(1.25, lick * 1.25, 1.25);
      one.updateMatrix();
      self.flames.setMatrixAt(i, one.matrix);
      self.flames.setColorAt(i, tint.set('#3f9dff').lerp(GOLD, 0.12 + 0.3 * ((i * 0.618) % 1) * (lick - 0.6)));
    }
    self.flames.instanceMatrix.needsUpdate = true;
    self.flames.instanceColor.needsUpdate = true;
    self.fire.material.opacity = 0.42 + 0.08 * Math.sin(t * 13);
    self.lamp.material.opacity = 0.68 + 0.04 * Math.sin(t * 1.9);

    self.puffs.forEach((sprite, i) => {
      const life = (t * 0.4 + i * 0.3819) % 1, sway = Math.sin(t * 1.3 + i * 2.4);
      sprite.position.set(px + 0.04 * sway * (0.3 + life) + 0.04 * Math.sin(i * 7), py + 0.1 + life * 0.5, sz + 0.05 * Math.cos(i * 5));
      sprite.scale.setScalar(0.12 + 0.3 * life);
      sprite.material.opacity = 0.5 * smooth(life / 0.15) * (1 - life) ** 1.4;
    });

    const m = self.mother;
    if (!m) { self.ladle.visible = false; return; }
    // She stirs the pan slowly round, and looks up at the child now and then.
    const p = m.pose;
    putOn(m, COOK, 0);
    stand(m, p, t, 2.2);
    p[AT.lean] += 0.1;
    p[AT.chest] += 0.08;
    const round = t * 2.5;
    a.set(px + 0.09 + 0.045 * Math.cos(round), py + 0.21, sz - 0.17 + 0.045 * Math.sin(round));
    reachTo(m, 1, a.x, a.y, a.z);
    reachTo(m, -1, COOK.x - 0.3, top + 0.05, z0 + 0.07);
    const up = Math.max(during(t, 1.3, 3.5, 0.5), during(t, 6.6, 8.6, 0.5));
    gazeAt(m, px, py, sz);
    if (up > 0) gazeAt(m, self.eye.x, self.eye.y, self.eye.z, up);
    strike(m);

    self.ladle.visible = true;
    handOf(m, 1, a);
    b.set(px + 0.045 * Math.cos(round + 0.5), py + 0.045, sz + 0.045 * Math.sin(round + 0.5));
    self.ladle.position.copy(b);
    self.ladle.quaternion.setFromUnitVectors(UP, a.sub(b).normalize());
  };
}

/* ------------------------------------------------------------- bedroom -- */

/** How far the bed and its table stand from where they are drawn: towards the child, with her head near the middle of the view. */
const BEDSIDE = { x: 0.2, z: 0.25 };
const BED = { x0: -0.45, x1: 1.08, z0: 0.07, z1: 0.97, top: 0.52 };
/**
 * The girl in the bed: how tall she is, where the top of her head is, how
 * high her head lies, and how much lower her feet are than her head. She is
 * laid sloping down into the mattress, so that under the blanket there is
 * only as much of her as a blanket would show.
 */
const SLEEPER = { tall: 1.38, crown: -0.31, head: 0.68, slope: 0.36, z: 0.68 };

/**
 * Her shut eyes, on her head, as shares of her height: the middle between
 * her eyes and each eye from it, how far up from her neck and out from it,
 * how wide and tall a lid is, how far each is turned round her face.
 */
const LIDS = { middle: 0.005, apart: 0.0244, up: 0.116, out: 0.097, wide: 0.04, tall: 0.03, turn: 0.32, skin: '#e8bd9b' };

/** Where the turned-down top of the blanket is, along the bed: at her chest, so that her face and shoulders are clear of it. */
const QUILT = 0.08;

function bedroom(self) {
  const { x0, x1, z0, z1, top } = BED;
  const zm = (z0 + z1) / 2;
  const parts = [];
  const bed = new THREE.Group();
  bed.position.set(BEDSIDE.x, 0, BEDSIDE.z);
  self.root.add(bed);

  // The bed: four legs, the frame, a headboard and a low footboard, and the mattress.
  for (const x of [x0 + 0.05, x1 - 0.05]) for (const z of [z0 + 0.05, z1 - 0.05]) parts.push(box(0.07, 0.24, 0.07, x, 0.12, z, WOOD_DARK));
  parts.push(block(x0, x1, 0.22, 0.37, z0, z1, WOOD), block(x0 + 0.04, x1 - 0.04, 0.37, top, z0 + 0.02, z1 - 0.02, CREAM));
  parts.push(block(x0 - 0.07, x0, 0.08, 0.88, z0 - 0.01, z1 + 0.01, WOOD), block(x0 - 0.08, x0 + 0.01, 0.88, 0.93, z0 - 0.02, z1 + 0.02, WOOD_DARK));
  parts.push(block(x1, x1 + 0.06, 0.08, 0.7, z0 - 0.01, z1 + 0.01, WOOD));
  // The pillow, towards the wall, so that her face is in front of it and not behind it.
  parts.push(ball(1, SLEEPER.crown + 0.13, 0.535, 0.54, WHITE, { sx: 0.27, sy: 0.05, sz: 0.3 }, [0.9, 1.04]));
  // The blanket lying on the mattress, and its hem hanging a hand's width down the side of the bed.
  parts.push(block(QUILT, x1 - 0.04, top, top + 0.03, z0 + 0.02, z1 + 0.012, CORAL), block(QUILT, x1 - 0.04, top - 0.11, top + 0.03, z1 - 0.019, z1 + 0.014, CORAL));
  parts.push(block(QUILT, x1 - 0.04, top - 0.11, top - 0.075, z1 - 0.018, z1 + 0.018, CREAM));
  // The sheet turned down over the blanket's top edge.
  parts.push(block(QUILT - 0.06, QUILT + 0.01, top, top + 0.034, z0 + 0.02, z1 + 0.016, CREAM), block(QUILT - 0.06, QUILT + 0.01, top - 0.11, top + 0.034, z1 - 0.019, z1 + 0.018, CREAM));

  // The table by the bed, and the night lamp on it.
  const tx = -0.97, tz = 0.45;
  parts.push(block(tx - 0.22, tx + 0.22, 0.06, 0.5, 0.2, 0.68, WOOD), block(tx - 0.24, tx + 0.24, 0.5, 0.535, 0.18, 0.7, WOOD_DARK));
  for (const x of [tx - 0.19, tx + 0.19]) for (const z of [0.24, 0.64]) parts.push(box(0.045, 0.06, 0.045, x, 0.03, z, WOOD_DARK));
  parts.push(box(0.36, 0.16, 0.012, tx, 0.36, 0.686, '#e9c796'), ball(0.02, tx, 0.36, 0.7, WOOD_DARK));
  parts.push(drum(0.055, 0.075, 0.035, tx, 0.553, tz, '#e9743a', {}, 18), rod([tx, 0.57, tz], [tx, 0.74, tz], 0.012, '#e9743a', 8));
  bed.add(made(parts));
  self.root.add(made(frame(-1.42, 1.72, 0.85, 0.85, WHITE, true)));
  self.root.add(picture(nightView(), 0.85, 0.85, -1.42, 1.72, 0.02));

  // The lamp's shade is lit from inside.
  bed.add(made([drum(0.085, 0.15, 0.2, tx, 0.83, tz, '#ffdf9c', {}, 24)], { material: shining(), casts: false }));
  self.lamp = glow(tx, 0.86, tz + 0.1, 1.25, 0.7, '#ffc768', true);
  self.pool = glow(tx + 0.05, 0.98, 0.04, 2.5, 0.55, '#ffd49a', true);
  bed.add(self.lamp);
  self.root.add(self.pool);

  // The blanket over her, to her chest: high over her shoulder and low over her feet. It rises and falls as she breathes,
  // so it is a thing of its own, hung from the top of the mattress.
  const SHOULDER = [0.29, 0, 0.11, 0.24, 0.21, 0.32], HIP = [0.46, 0, 0.11, 0.34, 0.17, 0.32], LEGS = [0.64, 0, 0.08, 0.38, 0.11, 0.32];
  const heap = ([x, y, z, sx, sy, sz], color, shade = [0.8, 1.04]) => ball(1, x, y, z, color, { sx, sy, sz }, shade);
  self.blanket = made([
    heap(SHOULDER, CORAL), heap(HIP, CORAL), heap(LEGS, CORAL),
  ]);
  self.blanket.position.set(0, top, zm);
  bed.add(self.blanket);

  // The z's of somebody asleep, going up between the window and the name.
  self.zs = [0, 1, 2].map(() => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: zPicture(), transparent: true, depthWrite: false, fog: false, toneMapped: false, opacity: 0 }));
    sprite.userData.castShadow = false;
    sprite.renderOrder = 5;
    self.root.add(sprite);
    return sprite;
  });

  self.people(['girl'], (models) => {
    self.girl = person(models, { kind: 'girl', height: SLEEPER.tall, tone: 0, own: GIRL_WEARS, wear: { frock: GIRL_WEARS.top } }, true);
    // "She feels sleepy": a soft lid over each open eye, which comes as she falls asleep.
    const head = self.girl.drawn ? null : self.girl.bones?.head;
    if (head) {
      const h = self.girl.size.h;
      const material = new THREE.MeshBasicMaterial({ map: lidPicture(), transparent: true, depthWrite: false, toneMapped: false, fog: false, opacity: 0 });
      self.lids = [-1, 1].map((s) => {
        const lid = new THREE.Mesh(new THREE.PlaneGeometry(LIDS.wide * h, LIDS.tall * h), material);
        lid.position.set((LIDS.middle + s * LIDS.apart) * h, LIDS.up * h, LIDS.out * h);
        lid.rotation.y = s * LIDS.turn;
        lid.renderOrder = 6;
        lid.userData.castShadow = false;
        lid.userData.receiveShadow = false;
        head.add(lid);
        return lid;
      });
    }
    return [self.girl];
  });

  const along = Math.cos(SLEEPER.slope) * SLEEPER.tall, down = Math.sin(SLEEPER.slope) * SLEEPER.tall * 0.93;
  self.act = (t) => {
    const breath = Math.sin(t * 1.5);
    self.blanket.scale.set(1, 1 + 0.03 * breath, 1 + 0.01 * breath);
    self.lamp.material.opacity = 0.68 + 0.04 * Math.sin(t * 1.3);
    self.zs.forEach((sprite, i) => {
      const life = (t * 0.27 + i / 3) % 1;
      sprite.position.set(-0.42 - 0.3 * life + 0.02 * Math.sin(life * 9 + i * 2), 0.97 + 0.6 * life, 0.3);
      sprite.scale.setScalar(0.08 + 0.08 * life);
      sprite.material.opacity = 0.95 * smooth(life / 0.14) * (1 - smooth((life - 0.62) / 0.38));
    });
    const g = self.girl;
    if (!g) return;
    // Her eyes are open for a moment, then shut.
    if (self.lids) self.lids[0].material.opacity = smooth((t - 1.0) / 1.2);
    // Lying on her side with her face to the child and her head on the pillow.
    putOn(g, { x: BEDSIDE.x + SLEEPER.crown + along, z: BEDSIDE.z + SLEEPER.z, facing: 0 }, SLEEPER.head - down);
    g.mesh.rotation.z = Math.PI / 2 - SLEEPER.slope;
    stand(g, g.pose, t * 0.5, 1);
    g.pose[AT.x] = 0;
    g.pose[AT.armR + 1] = 0;
    g.pose[AT.armL + 1] = 0;
    // Her head is level on the pillow, though the rest of her slopes.
    g.pose[AT.head + 2] = -SLEEPER.slope * 0.8;
    g.pose[AT.head] = 0.1;
    strike(g);
  };
}

/* ------------------------------------------------------------ bathroom -- */

const TUB = { x: 0, z: 0.98, long: 1.9, rim: 0.56, water: 0.46 };
const BATHER = { x: -0.24, z: 0.98, facing: 0.22, y: 0.2 };
const DUCK = { x: 0.4, z: 1.1 };
/** Where her towel hangs, along the wall: close beside the board with the room's name. */
const TOWEL = 1.42;
const BUBBLES = 9;

/** The same number for the same count every time, from 0 to 1. */
const whim = (i, k = 1) => { const n = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return n - Math.floor(n); };

function bathroom(self) {
  const { x, z, long, rim, water } = TUB;
  const parts = [];

  // The tub: blue outside and white inside, long and round at its ends, on four brass feet.
  parts.push(pot([[0.0005, 0.07], [0.35, 0.07], [0.385, 0.11], [0.405, 0.5], [0.425, 0.535]], x, 0, z, '#5fb3c4', { sx: long }, 40));
  parts.push(pot([[0.425, 0.535], [0.44, 0.548], [0.44, rim], [0.41, rim], [0.385, 0.5], [0.37, 0.15], [0.34, 0.11], [0.0005, 0.11]], x, 0, z, WHITE, { sx: long }, 40));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(ball(0.05, x + sx * 0.5, 0.045, z + sz * 0.26, '#e0b04a'));
  parts.push({ ...drum(0.39, 0.39, 0.006, x, water, z, '#bfe8f5', { sx: long }, 40), shade: [1, 1] });

  // The foam: heaped round her, and thinner towards the ends.
  for (let i = 0; i < 46; i += 1) {
    const turn = whim(i) * TAU, far = Math.sqrt(whim(i, 2));
    const fx = x + Math.cos(turn) * far * 0.68, fz = z + Math.sin(turn) * far * 0.33;
    const near = Math.max(0, 1 - Math.hypot((fx - BATHER.x) / 0.42, (fz - BATHER.z) / 0.36));
    const r = 0.05 + 0.05 * whim(i, 3) + 0.03 * near;
    // Nothing where her head and shoulders come up through it.
    if (Math.hypot(fx - BATHER.x, fz - BATHER.z + 0.03) < 0.15) continue;
    parts.push(ball(r, fx, water + 0.01 + 0.07 * near + 0.02 * whim(i, 4), fz, WHITE, { sy: 0.8 }, [0.93, 1.04]));
  }
  // A little of it over the rim.
  parts.push(ball(0.07, x - 0.52, rim + 0.01, z + 0.34, WHITE, { sy: 0.7 }, [0.93, 1.04]), ball(0.05, x - 0.43, rim - 0.02, z + 0.38, WHITE, { sy: 0.8 }, [0.93, 1.04]));

  // On the wall: the rail and her towel, a shelf with the soap and the shampoo, and the band over the tiles.
  parts.push(box(5.84, 0.05, 0.012, 0, 1.03, 0.016, '#5fb7b0'));
  parts.push(rod([TOWEL - 0.3, 1.38, 0.09], [TOWEL + 0.3, 1.38, 0.09], 0.014, STEEL, 8), box(0.03, 0.05, 0.09, TOWEL - 0.28, 1.38, 0.045, STEEL), box(0.03, 0.05, 0.09, TOWEL + 0.28, 1.38, 0.045, STEEL));
  parts.push(box(0.5, 0.66, 0.03, TOWEL, 1.05, 0.108, MUSTARD), box(0.5, 0.05, 0.06, TOWEL, 1.385, 0.09, MUSTARD), box(0.5, 0.3, 0.03, TOWEL, 1.24, 0.072, '#e9b22e'));
  for (const y of [0.8, 0.87]) parts.push(box(0.504, 0.035, 0.032, TOWEL, y, 0.108, CREAM));
  parts.push(box(0.6, 0.03, 0.16, -1.85, 1.2, 0.09, WHITE), drum(0.04, 0.045, 0.17, -2.01, 1.3, 0.09, CORAL, {}, 14), drum(0.02, 0.02, 0.04, -2.01, 1.4, 0.09, CREAM, {}, 10));
  parts.push(drum(0.038, 0.038, 0.13, -1.87, 1.28, 0.09, '#7fb7e0', {}, 14), box(0.11, 0.035, 0.07, -1.69, 1.232, 0.09, '#f6b9c9'));
  parts.push(...frame(-1.85, 1.9, 0.8, 0.66, WHITE, true));
  // The wall lamp: a round glass on a short arm.
  parts.push(rod([1.72, 2.02, 0], [1.72, 2.02, 0.1], 0.016, STEEL, 8), drum(0.06, 0.06, 0.02, 1.72, 2.02, 0.012, STEEL, { rx: Math.PI / 2 }, 16));
  self.root.add(made(parts));
  self.root.add(picture(dayView(), 0.8, 0.66, -1.85, 1.9, 0.02));
  self.root.add(made([ball(0.1, 1.72, 2.02, 0.17, '#ffe9b0', {}, [1, 1])], { material: shining(), casts: false }));
  self.lamp = glow(1.72, 2.02, 0.2, 1.05, 0.5);
  self.root.add(self.lamp);

  // The tiles on the lower wall behind the tub.
  const tile = tiles().clone();
  tile.needsUpdate = true;
  tile.repeat.set(29, 5);
  const tiled = new THREE.Mesh(new THREE.PlaneGeometry(5.82, 1.0), new THREE.MeshStandardMaterial({ map: tile, roughness: 0.4, metalness: 0 }));
  tiled.position.set(0, 0.505, 0.0125);
  tiled.userData.castShadow = false;
  self.root.add(tiled);

  // Her duck: yellow, with an orange beak.
  self.duck = made([
    ball(1, 0, 0.045, 0, '#ffd23a', { sx: 0.062, sy: 0.05, sz: 0.08 }), ball(0.042, 0, 0.115, 0.05, '#ffd23a'),
    { geometry: new THREE.ConeGeometry(0.02, 0.045, 8), matrix: place(0, 0.108, 0.1, { rx: Math.PI / 2, sx: 1.25, sz: 0.6 }), color: '#f08a24' },
    { geometry: new THREE.ConeGeometry(0.028, 0.05, 8), matrix: place(0, 0.07, -0.075, { rx: -0.9 }), color: '#ffd23a' },
    ball(0.008, 0.024, 0.13, 0.08, '#1b1b1b', {}, [1, 1]), ball(0.008, -0.024, 0.13, 0.08, '#1b1b1b', {}, [1, 1]),
  ]);
  self.duck.scale.setScalar(1.25);
  self.root.add(self.duck);

  // Bubbles going up from the foam.
  self.bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.026, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, fog: false }), BUBBLES);
  self.bubbles.userData.castShadow = false;
  self.bubbles.frustumCulled = false;
  self.root.add(self.bubbles);

  self.people(['girl'], (models) => {
    // In the bath she wears nothing: what the model has on is drawn in the colour of her skin.
    self.girl = person(models, { kind: 'girl', height: 1.1, tone: 0, own: { top: self.data.skin, bottom: self.data.skin }, wear: { frock: self.data.skin } }, true);
    // Her legs are under the water, where nobody sees them; folded, they are longer than the tub is wide and came out through its
    // side. So they are drawn in to her hips.
    for (const side of ['R', 'L']) self.girl.bones[`thigh${side}`].scale.setScalar(0.01);
    return [self.girl];
  });

  self.act = (t) => {
    self.duck.position.set(DUCK.x + 0.03 * Math.sin(t * 0.7), water + 0.012 * Math.sin(t * 2.1), DUCK.z + 0.02 * Math.cos(t * 0.9));
    self.duck.rotation.set(0.07 * Math.sin(t * 1.7), -0.75 + 0.3 * Math.sin(t * 0.6), 0.08 * Math.sin(t * 2.3));
    self.lamp.material.opacity = 0.48 + 0.03 * Math.sin(t * 1.7);
    for (let i = 0; i < BUBBLES; i += 1) {
      const life = (t * 0.2 + whim(i, 5)) % 1;
      // Not so high as the name on the wall: they are gone below it.
      one.position.set(BATHER.x + (whim(i, 6) - 0.4) * 0.9 + 0.03 * Math.sin(life * 9 + i), rim + 0.03 + 0.36 * life, z + (whim(i, 7) - 0.5) * 0.4);
      one.rotation.set(0, 0, 0);
      one.scale.setScalar((0.55 + 0.6 * whim(i, 8)) * smooth(life / 0.12) * Math.max(0.0001, 1 - smooth((life - 0.8) / 0.2)));
      one.updateMatrix();
      self.bubbles.setMatrixAt(i, one.matrix);
    }
    self.bubbles.instanceMatrix.needsUpdate = true;

    const g = self.girl;
    if (!g) return;
    // Sitting in the foam to her shoulders: she looks at her duck, and waves to the child.
    putOn(g, BATHER, BATHER.y);
    sit(g, g.pose, t, 2);
    const waves = Math.max(during(t, 0.7, 3.3), during(t, 6.4, 8.4));
    if (waves > 0) wave(g, g.pose, t, waves, 1);
    gazeAt(g, DUCK.x, water + 0.1, DUCK.z);
    const up = Math.max(waves, during(t, 3.3, 4.6, 0.4));
    if (up > 0) gazeAt(g, self.eye.x, self.eye.y, self.eye.z, up);
    strike(g);
  };
}

/* -------------------------------------------------------------- living -- */

/** The sofa is a model, stood by the lesson: where its middle is, and how high its seat. */
const SOFA = { z: 1.15, seat: 0.44 };
/** Where the girl sits on it, near its front edge, and how thick her skirt lies over her knees (1 as the model has it, which is a bell). */
const SISTER = { z: 1.42, skirt: 0.78 };

function living(self) {
  const parts = [];
  // The floor lamp behind the arm of the sofa.
  const lx = 1.5, lz = 0.55;
  parts.push(drum(0.15, 0.17, 0.035, lx, 0.018, lz, WOOD_DARK, {}, 20), rod([lx, 0.03, lz], [lx, 1.46, lz], 0.016, WOOD_DARK, 8));
  parts.push(...frame(-2.0, 1.62, 0.95, 1.1, WHITE, true), ...frame(2.48, 1.6, 0.5, 0.38, WOOD_DARK));
  self.root.add(made(parts));
  self.root.add(picture(dayView(), 0.95, 1.1, -2.0, 1.62, 0.02), picture(hillView(), 0.5, 0.38, 2.48, 1.6, 0.02));
  self.root.add(made([drum(0.13, 0.22, 0.3, lx, 1.6, lz, '#ffe2a6', {}, 24)], { material: shining(), casts: false }));
  self.lamp = glow(lx, 1.58, lz + 0.12, 2.2, 0.8);
  self.pool = glow(lx - 0.1, 1.7, 0.04, 3.4, 0.22);
  self.root.add(self.lamp, self.pool);

  self.people(['girl', 'boy', 'woman'], (models) => {
    self.sister = person(models, { kind: 'girl', height: 1.1, tone: 0, own: GIRL_WEARS, wear: { frock: GIRL_WEARS.top } }, true);
    self.brother = person(models, { kind: 'boy', height: 0.98, tone: 0, own: {}, wear: { shirt: '#f2c14e', shorts: '#3f5f8a' } }, true);
    self.mother = person(models, { kind: 'woman', height: 1.56, own: {}, wear: { top: '#e2567c', bottom: '#6a3fa0' }, skin: '#a87048' }, true);
    for (const side of ['R', 'L']) self.sister.bones[`thigh${side}`].scale.z = SISTER.skirt;
    return [self.sister, self.brother, self.mother];
  });

  self.act = (t, step) => {
    self.lamp.material.opacity = 0.78 + 0.04 * Math.sin(t * 1.4);
    if (!self.sister) return;
    // The children and their mother are here only when the whole family is.
    const all = step === self.data.family;
    for (const one of [self.sister, self.brother, self.mother]) one.mesh.visible = all;
    if (!all) return;

    const s = self.sister, r = self.brother, m = self.mother;
    // On the sofa with the baby between them. She sits at its edge with her legs down, so her skirt lies over her knees: with
    // them crossed it is pulled out into a ball.
    putOn(s, { x: -0.5, z: SISTER.z, facing: 0.08 }, SOFA.seat);
    sit(s, s.pose, t, 1.1);
    for (const l of [AT.legR, AT.legL]) s.pose.set([1.4, 0.04, 0, 1.35, 0], l);
    // Her hands in her lap, on top of the skirt.
    for (const side of [1, -1]) reachTo(s, side, -0.5 + side * 0.06, SOFA.seat + 0.185, SISTER.z + 0.2);
    const sWaves = during(t, 0.7, 3.6);
    if (sWaves > 0) wave(s, s.pose, t, sWaves, -1);
    gazeAt(s, self.eye.x, self.eye.y, self.eye.z);
    strike(s);

    putOn(r, { x: 0.5, z: SOFA.z + 0.08, facing: -0.08 }, SOFA.seat);
    sit(r, r.pose, t, 2.3);
    for (const side of [1, -1]) reachTo(r, side, 0.5 + side * 0.035, SOFA.seat + 0.12, SOFA.z + 0.27);
    const rWaves = during(t, 1.3, 4.2);
    if (rWaves > 0) wave(r, r.pose, t + 0.6, rWaves, 1);
    gazeAt(r, self.eye.x, self.eye.y, self.eye.z);
    strike(r);

    // Their mother stands behind the sofa with the grown-ups, her hands together.
    putOn(m, { x: self.data.mother, z: 0.36, facing: 0 }, 0);
    stand(m, m.pose, t, 3.1);
    namaste(m, m.pose, during(t, 0.9, 4.8, 0.5));
    gazeAt(m, self.eye.x, self.eye.y, self.eye.z);
    strike(m);
  };
}

const SETS = { house, kitchen, bedroom, bathroom, living };

AFRAME.registerComponent('homelife', {
  schema: {
    set: { type: 'string', default: 'living', oneOf: Object.keys(SETS) },
    /** Where the child's eyes are when they are taken to this set, in the set's own metres: the people look there. */
    eye: { type: 'vec3', default: { x: 0, y: 1.1, z: 3 } },
    /** The board the set's name is written on: the middle of its foot (x y z), how wide and how tall. */
    board: { type: 'array', default: [] },
    /** The board stands on two posts in the ground: out of doors, where there is no wall to hang it on. */
    posts: { type: 'boolean', default: false },
    /** `living`: the step on which the children and their mother are there too, and how far along the sofa's back she stands. */
    family: { type: 'int', default: 0 },
    mother: { type: 'number', default: 0.32 },
    /** `bathroom`: the colour of the girl's skin, for what she wears in the bath. */
    skin: { type: 'color', default: '#c8946c' },
  },

  init() {
    this.root = new THREE.Group();
    this.eye = this.data.eye;
    this.figures = [];
    this.act = null;
    SETS[this.data.set](this);
    if (this.data.set !== 'house') this.root.add(ceiling());
    if (this.data.board.length === 5) this.root.add(nameBoard(this.data.board.map(Number), this.data.posts));
    this.el.setObject3D('life', this.root);
  },

  /** Fetch the models of these kinds of people and put those `make` returns in the set. */
  people(kinds, make) {
    fetchModels(this.el.sceneEl, kinds).then((models) => {
      if (this.left) return;
      this.figures = make(models);
      for (const figure of this.figures) this.root.add(figure.mesh);
      // Said again, so the shadows are set on those who have just arrived.
      this.el.setObject3D('life', this.root);
    });
  },

  /** Whether the child is in this set: the others are hundreds of metres off and need do nothing. */
  near() {
    const camera = this.el.sceneEl.camera;
    if (!camera) return false;
    camera.getWorldPosition(eye);
    this.el.object3D.getWorldPosition(here);
    return eye.distanceTo(here) < 30;
  },

  tick() {
    if (!this.act || !this.near()) return;
    this.act(stepSeconds(), stepNumber());
  },

  remove() {
    this.left = true;
    for (const lid of this.lids ?? []) { lid.removeFromParent(); lid.geometry.dispose(); lid.material.map?.dispose?.(); lid.material.dispose(); }
    for (const figure of this.figures) figure.free?.();
    const shared = flatMaterial();
    this.root.traverse((object) => {
      if (object.isSkinnedMesh) return;
      if (object.isSprite) { object.material.dispose(); return; }
      if (!object.isMesh) return;
      object.geometry.dispose();
      if (object.material !== shared) { object.material.map?.dispose?.(); object.material.dispose(); }
    });
    glowMap = zMap = dayMap = nightMap = hillMap = tileMap = lidMap = null;
    this.el.removeObject3D('life');
  },
});
