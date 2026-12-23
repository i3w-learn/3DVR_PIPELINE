/**
 * The school of the "my school" lesson: five small sets, one at a time, on
 * one low round stand in front of the child.
 *
 *   schoolsets   the stand, and on it whichever set the step is about:
 *
 *     front   the school from outside, like a toy school: cream walls, a
 *             red roof, a door, two windows, flowers, the flag, and its name
 *             on a board at the gate. On step 1 two friends wave and show it,
 *             and its windows and door light up in turn; on step 2 it grows
 *             and comes nearer, its door opens, and they run in and wave
 *             from its windows; on the last step the whole class and the
 *             teacher are in front of it, singing.
 *     yard    the playground: one swing with a child on it, and the two
 *             friends throwing a ball to each other
 *     door    the school's door, with the teacher in it: namaste, come in
 *     class   the classroom: the class sitting round the mat
 *     board   the blackboard with its letters and numbers, and the shelf of
 *             toys and books; the teacher shows each as it is named
 *
 * The lesson was a ride up a busy yard and into a room: trees, clouds, a
 * swing across the door, children seventy pixels high. Its sister, the
 * rooms of a home (homelife.js), is told as small sets on a plain page, and
 * this is the same: the child stays where they are, and each step puts one
 * set in front of them, close and big, on a stand that lifts it level with
 * their eyes.
 *
 * Every set is laid out in the stand's own metres: across from its middle,
 * up from its top, and out from the card at its back towards the child.
 * Each has a card behind it (the sky out of doors, a wall indoors) and its
 * name on a cream board (the letters are the lesson's: tools/build/myschool.js
 * says where each board is).
 *
 * The six people are made once and every set stands the ones it needs: two
 * friends, three more of the class, and the teacher. Every frame asks only
 * "it is second 2.1 of step 3" (lesson-seconds.js), so it is the same on
 * every headset and holds still when the teacher pauses.
 *
 * Who the people are, and how a body stands, sits or walks, are the old
 * school's (schoollife.js, people-moves.js).
 */

import { block, box, drum, painted } from './habithome.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { clap, gaitOf, hop, namaste, reach, ride, sit, stand, usher, walk, wave } from './people-moves.js';
import { AT, between, grasp, still, strike } from './people-rig.js';
import { during, gazeAt, putOn, reachTo, smooth } from './roomfolk.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
/** The same number for the same count every time, from 0 to 1. */
const whim = (i, k = 1) => { const n = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return n - Math.floor(n); };
/** The shortest way round from one facing to another. */
const shortTurn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/* -------------------------------------------------------------- colours -- */

const SIDE = '#e98c63', LIP = '#f7cfa6';
const GRASS = '#a6d989', GRASS_DEEP = '#8fcd73', PATH = '#f6e2b9', VERANDA = '#f1d3a6', FLOOR = '#ecc793';
const CREAM = '#ffe9c2', CREAM_CARD = '#fde3b3', WHITE = '#ffffff', ROOF = '#dc6443', ROOF_DEEP = '#c4533a', DADO = '#e9a680';
const TEAL = '#2f9a98', TEAL_DEEP = '#22807f', MUSTARD = '#f6c443', CORAL = '#ea7658', RED = '#d8402f', LEAF = '#5fae58', LEAF_DEEP = '#4a9a4c';
const WOOD = '#ddb681', WOOD_DARK = '#b98a55', POT = '#cf7448', IRON = '#30353a';
const WALL = '#f9de9d', WALL_DADO = '#f1c672';
/** The colour of a lamp's light. */
const WARM = '#ffc56a';

/* ------------------------------------------------------------- measures -- */

/** The stand: how far across and how deep its top is, and where its middle is out from the card. */
const STAND = { rx: 3.1, rz: 1.28, z: 1.07 };
/** The card at the back of every set: how wide and tall, how far below the stand's top it starts, how round its top corners are. */
const CARD = { w: 7.6, h: 4.0, low: -0.45, z: -0.03, round: 0.55 };

/**
 * The toy school: where its middle is on the stand, how wide, deep and high
 * its walls are and how thick, how high its roof and how long its ridge; and
 * for step 2, how much it grows and how far it comes towards the child.
 */
const SCHOOL = { x: 0.5, z: 0.3, half: 1.12, eave: 0.18, front: 0.3, back: -0.26, thick: 0.1, wall: 1.66, roof: 0.5, ridge: 1.05, grows: 1.08, nears: 0.3 };
const DOOR = { w: 0.7, h: 1.3, sill: 0.08 };
const WINDOW = { at: [-0.72, 0.72], w: 0.5, h: 0.56, y: 1.0 };
/**
 * The flag on the roof: how high its pole is over the ridge, and how big it
 * is. It is the flag of India, and is drawn as that flag is to be drawn:
 * three wide to two high, three equal bands (saffron above, white, green
 * below), and in the middle of the white a navy wheel of twenty-four spokes,
 * three quarters as high as the band. Nothing is put over it or near it.
 */
const FLAG = { pole: 0.47, w: 0.51, h: 0.34 };

/** The swing: where it stands and which way it faces, how high its bar is, how long its ropes, how far apart they hang, how far it swings and how long one swing takes. */
const SWING = { x: -1.12, z: 0.95, yaw: 1.2, high: 1.66, rope: 1.2, wide: 0.19, far: 0.46, every: 2.7 };
/** The two with the ball: where each stands and which way they face; how long a throw and a catch take, how long the ball is in the air, and how high it goes. */
const PLAYERS = [{ name: 'boy', x: 0.02, z: 1.5, facing: 1.05 }, { name: 'girl', x: 1.27, z: 1.5, facing: -1.05 }];
const CATCH = { every: 4.6, flight: 1.0, arc: 0.2, r: 0.13 };

/** The school's door, in its own set: its left and right edges and how high it is. */
const WAY = { x0: 0.0, x1: 1.1, h: 2.0 };

/** The class round the mat: where its middle is and how big it is, where each one sits, and the middle they face. */
const MAT = { z: 1.28, rx: 1.52, rz: 0.6, middle: [0, 1.3] };
/**
 * Six round the mat, and nobody behind anybody as the child sees them: three
 * at the back, one at each side, and one at the front with her back to us,
 * who sits in the gap between two of those at the back.
 */
const SEATS = { girl: [-0.88, 0.98], k3: [0.34, 0.9], boy: [0.84, 0.97], k2: [1.14, 1.46], k4: [-0.12, 1.68], k1: [-1.1, 1.46] };

/** The blackboard on its legs, and the shelf beside it. */
const SLATE = { x: -0.93, z: 0.9, w: 1.8, h: 1.14, foot: 0.16 };
const SHELF = { x: 1.24, z: 1.02, w: 1.0, d: 0.32, h: 0.8 };

const a = new THREE.Vector3(), b = new THREE.Vector3();
const one = new THREE.Object3D();
const spot = { x: 0, z: 0, facing: 0 };

/* -------------------------------------------------------------- drawing -- */

const ball = (r, x, y, z, color, turn = {}, shade = [0.86, 1.05]) => ({ geometry: new THREE.SphereGeometry(r, 16, 10), matrix: place(x, y, z, turn), color, shade });

/** Parts as one thing of matte colour. */
function made(parts, { casts = true, takes = true } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = takes;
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

/** A sheet on which only the shadows that fall on it are seen: laid over a floor or a wall that is not shaded. */
function shadows(geometry, strength = 0.26) {
  const mesh = new THREE.Mesh(geometry, new THREE.ShadowMaterial({ color: '#8a5a2a', opacity: strength, fog: false, depthWrite: false }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = true;
  return mesh;
}

/** A flat sheet of one colour that is not shaded: a window pane, the light inside a room. */
function sheet(w, h, color, x, y, z, clear = false) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false, transparent: clear }));
  mesh.position.set(x, y, z);
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/**
 * A picture with words in it. A headset has no Devanagari face of its own,
 * so the school's is fetched, and the picture is painted again when it has
 * come: until then the headset's own face stands in.
 */
const FACE = 'SchoolSetsDevanagari';
const WRITING = `"${FACE}", "Noto Sans Devanagari", sans-serif`;
let face = null;
function written(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const c = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  paint(c);
  face ??= new FontFace(FACE, 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((loaded) => { document.fonts.add(loaded); });
  face.then(() => { c.clearRect(0, 0, width, height); paint(c); texture.needsUpdate = true; })
    .catch((error) => console.error('[schoolsets] could not load the writing face', error));
  return texture;
}

let glowMap = null, dayMap = null, heartMap = null;

/** A soft round light, bright in the middle and gone at the edge. */
const glowPicture = () => (glowMap ??= painted(128, 128, (c) => {
  const soft = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  soft.addColorStop(0, 'rgba(255,255,255,1)'); soft.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  soft.addColorStop(0.6, 'rgba(255,255,255,0.14)'); soft.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = soft; c.fillRect(0, 0, 128, 128);
}));

/** The glow round a lit thing: laid over what is behind it as its own warm colour. */
function glow(x, y, z, size, strength = 0.8, color = WARM) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowPicture(), color, transparent: true, opacity: strength, depthWrite: false, fog: false, toneMapped: false }));
  sprite.position.set(x, y, z);
  sprite.scale.setScalar(size);
  sprite.userData.castShadow = false;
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

/** A heart, for what the class feels about its school. */
const heartPicture = () => (heartMap ??= painted(128, 128, (c) => {
  c.translate(64, 66); c.scale(0.84, 0.84); c.translate(-64, -66);
  c.fillStyle = '#ef4b5f';
  c.beginPath();
  c.moveTo(64, 112);
  c.bezierCurveTo(8, 72, 6, 30, 36, 20);
  c.bezierCurveTo(52, 15, 62, 26, 64, 38);
  c.bezierCurveTo(66, 26, 76, 15, 92, 20);
  c.bezierCurveTo(122, 30, 120, 72, 64, 112);
  c.closePath();
  // A white edge, like a sticker's: it is seen against the roof as well as against the sky.
  c.strokeStyle = '#ffffff'; c.lineWidth = 13; c.lineJoin = 'round'; c.stroke();
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.55)';
  c.beginPath(); c.ellipse(42, 42, 9, 13, -0.6, 0, 7); c.fill();
}));
function heart() {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartPicture(), transparent: true, depthWrite: false, fog: false, toneMapped: false, opacity: 0 }));
  sprite.userData.castShadow = false;
  sprite.renderOrder = 6;
  return sprite;
}

/** A flat picture that is not shaded: a view out of a window, a drawing on a wall. */
function picture(map, w, h, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: false }));
  mesh.position.set(x, y, z);
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** A frame round an opening `w` by `h` whose middle is at `x y`, on a wall whose face is `z` out. `bars` for a window's cross; a window has a sill. */
function frame(x, y, w, h, color, { bars = false, sill = true, t = 0.05, z = 0 } = {}) {
  const parts = [
    box(w + 2 * t, t, 0.07, x, y + h / 2 + t / 2, z + 0.02, color), box(w + 2 * t, t, 0.07, x, y - h / 2 - t / 2, z + 0.02, color),
    box(t, h, 0.07, x - w / 2 - t / 2, y, z + 0.02, color), box(t, h, 0.07, x + w / 2 + t / 2, y, z + 0.02, color),
  ];
  if (bars) parts.push(box(0.035, h, 0.05, x, y, z + 0.015, color), box(w, 0.035, 0.05, x, y, z + 0.015, color));
  if (sill) parts.push(box(w + 0.24, 0.04, 0.13, x, y - h / 2 - t - 0.02, z + 0.05, color));
  return parts;
}

/** The board a set's name is written on: cream, with a wooden edge. `x y z` is the middle of its foot; out of doors it stands on two posts. */
function nameBoard([x, y, z, w, h, posts]) {
  const parts = [box(w + 0.09, h + 0.09, 0.03, x, y + h / 2, z, '#c98f52'), box(w, h, 0.03, x, y + h / 2, z + 0.006, '#ffe9c4')];
  if (posts) for (const s of [-1, 1]) parts.push(box(0.075, y + h / 2, 0.05, x + s * (w / 2 - 0.2), (y + h / 2) / 2, z - 0.04, '#b9793f'));
  return made(parts);
}

/** A clay pot of marigolds: where it stands and how big it is. */
function flowerPot(x, z, k = 1, y = 0) {
  const parts = [
    drum(0.15 * k, 0.11 * k, 0.2 * k, x, y + 0.1 * k, z, POT, {}, 18), drum(0.165 * k, 0.165 * k, 0.035 * k, x, y + 0.2 * k, z, '#b9603a', {}, 18),
    ball(0.17 * k, x, y + 0.3 * k, z, LEAF, { sy: 0.7 }, [0.78, 1.06]),
  ];
  for (let i = 0; i < 6; i += 1) {
    const turn = (i / 6) * TAU + 0.4, far = i % 2 ? 0.1 : 0.05;
    parts.push(ball(0.052 * k, x + Math.cos(turn) * far * k, y + (0.38 + 0.03 * (i % 3)) * k, z + Math.sin(turn) * far * k, i % 2 ? '#f59b23' : '#ffc531', {}, [0.9, 1.05]));
  }
  return parts;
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

/* ---------------------------------------------------------------- cards -- */

/** The card at the back of a set: `paint` draws it in metres (across from its middle, up from the stand's top). Its colours are as they are painted: it is not shaded. */
function card(paint, wall) {
  const W = 2048, k = W / CARD.w, H = Math.round(CARD.h * k);
  const X = (m) => (m + CARD.w / 2) * k, Y = (m) => H - (m - CARD.low) * k;
  const map = written(W, H, (c) => {
    c.save();
    // Round at its top corners, like a card cut for a toy theatre.
    const r = CARD.round * k;
    c.beginPath();
    c.moveTo(0, H); c.lineTo(0, r); c.quadraticCurveTo(0, 0, r, 0); c.lineTo(W - r, 0); c.quadraticCurveTo(W, 0, W, r); c.lineTo(W, H); c.closePath();
    c.clip();
    paint(c, X, Y, k, W, H);
    c.restore();
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(CARD.w, CARD.h), new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, toneMapped: false, fog: false }));
  mesh.position.set(0, CARD.low + CARD.h / 2, CARD.z);
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  if (!wall) return mesh;
  // A wall takes the shadows of what hangs on it and stands by it: the sky does not.
  const group = new THREE.Group();
  const high = CARD.low + CARD.h - CARD.round;
  const shade = shadows(new THREE.PlaneGeometry(CARD.w - 0.06, high));
  shade.position.set(0, high / 2, CARD.z + 0.008);
  group.add(mesh, shade);
  return group;
}

/** Out of doors: a pale sky, the sun, two clouds kept high and clear of the roof and the name board, and two far hills. */
const skyCard = () => card((c, X, Y, k, W, H) => {
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#a8d9f6'); sky.addColorStop(0.75, '#e2f4fd');
  c.fillStyle = sky; c.fillRect(0, 0, W, H);
  const halo = c.createRadialGradient(X(-2.35), Y(2.85), 0, X(-2.35), Y(2.85), 0.75 * k);
  halo.addColorStop(0, 'rgba(255,244,190,0.9)'); halo.addColorStop(1, 'rgba(255,244,190,0)');
  c.fillStyle = halo; c.fillRect(0, 0, W, H);
  c.fillStyle = '#ffe58f'; c.beginPath(); c.arc(X(-2.35), Y(2.85), 0.24 * k, 0, 7); c.fill();
  cloud(c, X(-1.2), Y(2.5), k / 250); cloud(c, X(2.5), Y(3.12), k / 180);
  c.fillStyle = '#c7e8ae'; c.beginPath(); c.ellipse(X(-1.6), Y(-0.6), 3.4 * k, 1.15 * k, 0, 0, 7); c.fill();
  c.fillStyle = '#b4df98'; c.beginPath(); c.ellipse(X(2.2), Y(-0.75), 3.0 * k, 1.2 * k, 0, 0, 7); c.fill();
}, false);

/** A wall of the classroom: one warm colour, a deeper band to a child's shoulder, and a line between. */
const roomCard = () => card((c, X, Y, k, W, H) => {
  c.fillStyle = WALL; c.fillRect(0, 0, W, H);
  c.fillStyle = WALL_DADO; c.fillRect(0, Y(0.62), W, H - Y(0.62));
  c.fillStyle = '#e2a94f'; c.fillRect(0, Y(0.655), W, 0.035 * k);
}, true);

/** The school's own wall, with its door standing open on the room inside. */
const doorCard = () => card((c, X, Y, k, W, H) => {
  c.fillStyle = CREAM_CARD; c.fillRect(0, 0, W, H);
  c.fillStyle = DADO; c.fillRect(0, Y(0.55), W, H - Y(0.55));
  c.fillStyle = '#d98c66'; c.fillRect(0, Y(0.585), W, 0.035 * k);
  // Through the door: the classroom's wall, its floor, a corner of the blackboard and a line of flags.
  const x0 = X(WAY.x0), x1 = X(WAY.x1), top = Y(WAY.h), foot = Y(0);
  c.fillStyle = '#f6d58c'; c.fillRect(x0, top, x1 - x0, foot - top);
  c.fillStyle = '#eec06a'; c.fillRect(x0, Y(0.62), x1 - x0, foot - Y(0.62));
  c.fillStyle = '#d7ad79'; c.fillRect(x0, Y(0.14), x1 - x0, foot - Y(0.14));
  c.fillStyle = '#9a6a3c'; c.fillRect(X(0.42), Y(1.5), 0.66 * k, 0.6 * k);
  c.fillStyle = '#2f5f4d'; c.fillRect(X(0.46), Y(1.46), 0.58 * k, 0.52 * k);
  c.fillStyle = '#fbfbf2'; c.font = `${Math.round(0.2 * k)}px ${WRITING}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('अ आ', X(0.75), Y(1.2));
  const flags = ['#e8473f', '#f6c443', '#2f9a98', '#ea7658', '#5fae58'];
  for (let i = 0; i < 5; i += 1) {
    const fx = x0 + ((i + 0.5) / 5) * (x1 - x0), fy = Y(1.9) + Math.sin(((i + 0.5) / 5) * Math.PI) * 0.06 * k;
    c.fillStyle = flags[i]; c.beginPath(); c.moveTo(fx - 0.08 * k, fy); c.lineTo(fx + 0.08 * k, fy); c.lineTo(fx, fy + 0.17 * k); c.closePath(); c.fill();
  }
  // The light of the room, falling out of the door.
  const light = c.createLinearGradient(0, top, 0, foot);
  light.addColorStop(0, 'rgba(255,236,170,0.45)'); light.addColorStop(1, 'rgba(255,236,170,0)');
  c.fillStyle = light; c.fillRect(x0, top, x1 - x0, foot - top);
}, true);

/* ---------------------------------------------------------------- stand -- */

/** The low round stand every set is put on. */
function standParts() {
  const { rx, rz, z } = STAND;
  return [
    { ...drum(1, 1, 0.4, 0, -0.25, z, SIDE, { sx: rx, sz: rz }, 64), shade: [0.86, 1] },
    drum(1, 1, 0.05, 0, -0.025, z, LIP, { sx: rx + 0.045, sz: rz + 0.045 }, 64),
  ];
}
/**
 * The top of the stand, in a set's own colour (grass, a stone floor, a wooden
 * one), and what is laid flat on it: `parts`, none of them thicker than a
 * mat. None of it is shaded, so the colours are as they are given; the
 * shadows of what stands on it are laid over it.
 */
function floorOf(color, parts = []) {
  const group = new THREE.Group();
  const shade = shadows(new THREE.CircleGeometry(1, 64));
  shade.rotation.x = -Math.PI / 2;
  shade.scale.set(STAND.rx - 0.03, STAND.rz - 0.03, 1);
  shade.position.set(0, 0.038, STAND.z);
  group.add(laid([drum(1, 1, 0.012, 0, 0.001, STAND.z, color, { sx: STAND.rx - 0.03, sz: STAND.rz - 0.03 }, 64), ...parts]), shade);
  return group;
}

/* --------------------------------------------------------------- people -- */

/** Show these of the cast and nobody else. */
function only(cast, names) {
  for (const [name, who] of Object.entries(cast)) who.mesh.visible = names.includes(name);
}

/**
 * Sitting on the heels with the knees together and forwards, as a girl in a
 * frock sits on a mat, a hand on each thigh. (Cross-legged, a frock is one
 * round cushion with no legs in it.)
 */
function kneel(who, p, t, seed) {
  still(p);
  const { h, hipY, hipWide, thigh } = who.size;
  const rock = Math.sin(t * 0.8 + seed * 2.9), breath = Math.sin(t * 1.9 + seed * 3.1);
  p[AT.y] = h * 0.128 - hipY;
  p[AT.lean] = 0.05;
  p[AT.tilt] = 0.015 * rock;
  p[AT.chest] = 0.03 + 0.012 * breath;
  p[AT.chest + 2] = -0.02 * rock;
  p[AT.head + 1] = 0.16 * Math.sin(t * 0.37 + seed * 5.3);
  for (let s = 1; s >= -1; s -= 2) {
    const l = s > 0 ? AT.legR : AT.legL;
    p[l] = 1.47; p[l + 1] = 0.09; p[l + 2] = 0; p[l + 3] = 2.5; p[l + 4] = 0.9;
    grasp(who, p, s, s * hipWide * 1.15, h * 0.075 - who.chestUp, thigh * 0.62, 1, 0.5);
  }
  return p;
}

/** An open hand held out low to one side, the palm no higher than the waist: "this way", or "look, here". `far` and `low` are parts of the height. */
function openHand(who, p, much, s, far = 0.27, low = 0.2, ahead = 0.14) {
  const { h, shoulderY } = who.size;
  grasp(who, p, s, s * h * far, shoulderY - h * low - who.rest[1] - who.chestUp, h * ahead, much, 0.3);
  return p;
}

/**
 * Somebody going from one spot to another: they turn to the way, walk it
 * and turn to face `after`. They leave at second `leaves` and take `takes`.
 * Returns how far along they are, 0 to 1.
 */
function goes(who, from, to, leaves, takes, t, gait, before, after) {
  const k = clamp01((t - leaves) / takes), e = smooth(k);
  const heading = Math.atan2(to[0] - from[0], to[1] - from[1]);
  const begins = smooth((t - leaves + 0.45) / 0.45), ends = smooth((t - leaves - takes) / 0.6);
  const facing = k < 1 ? before + shortTurn(before, heading) * begins : heading + shortTurn(heading, after) * ends;
  putOn(who, { x: from[0] + (to[0] - from[0]) * e, z: from[1] + (to[1] - from[1]) * e, facing }, 0);
  const p = who.pose;
  walk(who, p, Math.hypot(to[0] - from[0], to[1] - from[1]) * e, gait, t, who.seed);
  const moving = during(t, leaves, leaves + takes, 0.3);
  if (moving < 1) between(p, stand(who, who.spare[0], t, who.seed), p, moving);
  return k;
}

/** Where somebody is who has gone `gone` metres along a path of spots, and which way they face: into `spot`. */
function along(path, gone, first) {
  let left = Math.max(0, gone), was = first;
  for (let i = 0; i + 1 < path.length; i += 1) {
    const [x0, z0] = path[i], [x1, z1] = path[i + 1];
    const length = Math.hypot(x1 - x0, z1 - z0), heading = Math.atan2(x1 - x0, z1 - z0);
    if (left <= length || i + 2 === path.length) {
      const k = Math.min(1, left / length);
      spot.x = x0 + (x1 - x0) * k; spot.z = z0 + (z1 - z0) * k;
      // Into a new stretch they turn over their first steps of it.
      spot.facing = was + shortTurn(was, heading) * smooth(left / 0.3);
      return spot;
    }
    left -= length; was = heading;
  }
  return spot;
}
const lengthOf = (path) => path.slice(1).reduce((sum, [x, z], i) => sum + Math.hypot(x - path[i][0], z - path[i][1]), 0);

/* ---------------------------------------------------------------- front -- */

/**
 * The picture of the flag (see FLAG): saffron, white and green in three
 * equal bands, and the navy wheel in the middle of the white, three quarters
 * of the band high: a rim, a hub and twenty-four spokes.
 */
let flagMap = null;
const flagPicture = () => {
  if (flagMap) return flagMap;
  flagMap = painted(768, 512, (c) => {
    const W = 768, H = 512, band = H / 3;
    c.fillStyle = '#ff9933'; c.fillRect(0, 0, W, band + 1);
    c.fillStyle = '#ffffff'; c.fillRect(0, band, W, band);
    c.fillStyle = '#138808'; c.fillRect(0, 2 * band - 1, W, band + 1);
    const cx = W / 2, cy = H / 2, r = (band * 0.75) / 2;
    c.fillStyle = c.strokeStyle = '#000080';
    c.lineWidth = r * 0.13;
    c.beginPath(); c.arc(cx, cy, r - c.lineWidth / 2, 0, TAU); c.stroke();
    c.beginPath(); c.arc(cx, cy, r * 0.18, 0, TAU); c.fill();
    for (let i = 0; i < 24; i += 1) {
      const turn = (i / 24) * TAU, ax = Math.cos(turn), ay = Math.sin(turn);
      // A spoke: a point at the hub and at the rim, and widest a third of the way out.
      const wide = r * 0.042;
      c.beginPath();
      c.moveTo(cx + ax * r * 0.12, cy + ay * r * 0.12);
      c.lineTo(cx + ax * r * 0.42 - ay * wide, cy + ay * r * 0.42 + ax * wide);
      c.lineTo(cx + ax * r * 0.9, cy + ay * r * 0.9);
      c.lineTo(cx + ax * r * 0.42 + ay * wide, cy + ay * r * 0.42 - ax * wide);
      c.closePath(); c.fill();
      // And a dot inside the rim between each two.
      const between = turn + TAU / 48;
      c.beginPath(); c.arc(cx + Math.cos(between) * r * 0.82, cy + Math.sin(between) * r * 0.82, r * 0.035, 0, TAU); c.fill();
    }
  });
  flagMap.wrapS = flagMap.wrapT = THREE.ClampToEdgeWrapping;
  return flagMap;
};

/** The flag, in many strips so that it can wave. It flies to the right of its pole, and its picture is the same from behind. */
function flagMesh() {
  const geometry = new THREE.PlaneGeometry(FLAG.w, FLAG.h, 16, 4);
  geometry.translate(FLAG.w / 2, FLAG.h / 2, 0);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: flagPicture(), side: THREE.DoubleSide, toneMapped: false, fog: false }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.userData.rest = Float32Array.from(geometry.getAttribute('position').array);
  mesh.frustumCulled = false;
  return mesh;
}
function wavesFlag(mesh, t, much = 1) {
  const p = mesh.geometry.getAttribute('position'), rest = mesh.userData.rest;
  for (let i = 0; i < p.count; i += 1) {
    const x = rest[i * 3], far = x / FLAG.w;
    p.setZ(i, 0.045 * much * far * Math.sin(x * 9 - t * 5.2));
    p.setY(i, rest[i * 3 + 1] - 0.012 * far * far + 0.006 * much * far * Math.sin(x * 8 - t * 4.1));
  }
  p.needsUpdate = true;
}

/** Notes of music: two kinds, a few of each, each in its own colour. */
const NOTES = 4;
const PAINTS = ['#e8473f', '#f59b23', '#2f8fd6', '#3fa35a', '#d9487a', '#7b5cc4'].map((c) => new THREE.Color(c));
function noteMaterial(pair) {
  const map = painted(128, 128, (c) => {
    c.fillStyle = c.strokeStyle = '#ffffff';
    c.lineWidth = 9; c.lineCap = 'round';
    const head = (x, y) => { c.beginPath(); c.ellipse(x, y, 17, 12.5, -0.4, 0, TAU); c.fill(); };
    const stem = (x, y, to) => { c.beginPath(); c.moveTo(x + 14, y - 3); c.lineTo(x + 14, to); c.stroke(); };
    if (pair) {
      head(30, 98); stem(30, 98, 28); head(84, 88); stem(84, 88, 18);
      c.lineWidth = 15; c.lineCap = 'butt';
      c.beginPath(); c.moveTo(40, 30); c.lineTo(102, 20); c.stroke();
    } else {
      head(48, 98); stem(48, 98, 20);
      c.lineWidth = 11;
      c.beginPath(); c.moveTo(62, 22); c.quadraticCurveTo(98, 34, 88, 66); c.stroke();
    }
  });
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  return new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, toneMapped: false, fog: false });
}
function noteMeshes() {
  return [false, true].map((pair, k) => {
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.3, 0.3), noteMaterial(pair), NOTES);
    for (let i = 0; i < NOTES; i += 1) mesh.setColorAt(i, PAINTS[(i * 2 + k * 3) % PAINTS.length]);
    mesh.frustumCulled = false;
    mesh.userData.castShadow = false;
    mesh.userData.receiveShadow = false;
    mesh.visible = false;
    return mesh;
  });
}
/** Where the notes go up, across the stand: from where, and how wide. */
const SONG = { left: [-1.35, 1.05], right: [1.35, 0.3] };
/** Notes going up from head height: `into` seconds of song (none before 0), `z` out from the card. */
function sings(meshes, into, z) {
  const on = into > 0;
  for (const mesh of meshes) mesh.visible = on;
  if (!on) return;
  for (let n = 0; n < NOTES * 2; n += 1) {
    const turn = into / 3.8 - n / (NOTES * 2);
    const k = turn - Math.floor(turn), life = turn < 0 ? 0 : Math.sin(k * Math.PI) ** 0.5;
    const round = Math.floor(Math.max(0, turn)) * 7 + n;
    // Three in four go up on the left of the school, and the fourth at its right-hand end: none in front of the flag.
    const [from, wide] = n % 4 === 3 ? SONG.right : SONG.left;
    one.position.set(from + whim(round, 3) * wide + 0.05 * Math.sin(into * 1.7 + n), 1.3 + (n % 4 === 3 ? 0.5 : 0.95) * k, z + (whim(round, 5) - 0.5) * 0.3);
    one.rotation.set(0, 0, 0.3 * Math.sin(into * 1.5 + n * 1.3));
    one.scale.setScalar(Math.max(0.0001, life));
    one.updateMatrix();
    meshes[n % 2].setMatrixAt(n >> 1, one.matrix);
  }
  for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
}

function front(self) {
  const set = { things: new THREE.Group(), still: new THREE.Group() };
  const { x: sx, half, eave, front: F, back: B, thick: T, wall, roof, ridge } = SCHOOL;
  const dw = DOOR.w / 2, dt = DOOR.sill + DOOR.h;
  const mid = (F + B) / 2;

  set.things.add(skyCard());
  // The grass, and the path from the school's door to the front of the stand.
  const ground = [block(sx - 0.34, sx + 0.34, 0.006, 0.016, SCHOOL.z + F + 0.3, STAND.z + STAND.rz - 0.1, PATH)];
  for (const [gx, gz, r] of [[-1.75, 1.45, 0.45], [2.0, 1.15, 0.42], [-0.85, 2.0, 0.34], [1.75, 1.8, 0.3]]) ground.push(drum(1, 1, 0.006, gx, 0.011, gz, GRASS_DEEP, { sx: r, sz: r * 0.5 }, 20));
  set.things.add(floorOf(GRASS, ground));

  // The school: everything of it is in one group, so that it can grow.
  const school = new THREE.Group();
  school.position.set(sx, 0, SCHOOL.z);
  const parts = [];
  parts.push(block(-half - 0.1, half + 0.1, 0, 0.08, B - 0.04, F + 0.12, '#ead2ac'), block(-0.5, 0.5, 0, 0.045, F + 0.12, F + 0.36, '#dcbd92'));
  // The front wall, with a way through it for the door and for each window: a child can be seen at them.
  const [w0, w1] = WINDOW.at, ww = WINDOW.w / 2, wy0 = WINDOW.y - WINDOW.h / 2, wy1 = WINDOW.y + WINDOW.h / 2;
  for (const [x0, x1] of [[-half, w0 - ww], [w0 + ww, -dw], [dw, w1 - ww], [w1 + ww, half]]) parts.push(block(x0, x1, 0.08, wall, F - T, F, CREAM));
  for (const wx of WINDOW.at) parts.push(block(wx - ww, wx + ww, 0.08, wy0, F - T, F, CREAM), block(wx - ww, wx + ww, wy1, wall, F - T, F, CREAM));
  parts.push(block(-dw, dw, dt, wall, F - T, F, CREAM));
  // The other three walls.
  parts.push(block(-half, -half + T, 0.08, wall, B, F - T, CREAM), block(half - T, half, 0.08, wall, B, F - T, CREAM), block(-half, half, 0.08, wall, B, B + T, CREAM));
  // The band of colour along the foot of the front wall.
  for (const [x0, x1] of [[-half - 0.004, -dw - 0.07], [dw + 0.07, half + 0.004]]) parts.push(block(x0, x1, 0.08, 0.4, F, F + 0.012, DADO), block(x0, x1, 0.4, 0.43, F, F + 0.016, '#d98c66'));
  // The roof: four slopes, lines of tiles along the front one, a ridge, and the eaves.
  const rw = 2 * (half + eave), rd = F - B + 0.4, ry = wall + 0.04;
  parts.push(block(-half - eave, half + eave, wall - 0.03, ry, mid - rd / 2, mid + rd / 2, ROOF_DEEP));
  parts.push({ geometry: hipRoof(rw, rd, roof, ridge), matrix: place(0, ry, mid), color: ROOF, flat: true, shade: [0.9, 1.06] });
  for (const f of [0.3, 0.62]) {
    const len = rw / 2 - (rw / 2 - ridge / 2) * f;
    parts.push(rod([-len, ry + roof * f + 0.008, mid + (rd / 2) * (1 - f) + 0.008], [len, ry + roof * f + 0.008, mid + (rd / 2) * (1 - f) + 0.008], 0.013, ROOF_DEEP, 6));
  }
  parts.push(rod([-ridge / 2 - 0.03, ry + roof, mid], [ridge / 2 + 0.03, ry + roof, mid], 0.032, ROOF_DEEP, 8));
  // The door's frame, and the half sun over it.
  parts.push(block(-dw - 0.07, -dw, DOOR.sill, dt + 0.07, F - 0.01, F + 0.05, WOOD_DARK), block(dw, dw + 0.07, DOOR.sill, dt + 0.07, F - 0.01, F + 0.05, WOOD_DARK), block(-dw - 0.07, dw + 0.07, dt, dt + 0.07, F - 0.01, F + 0.05, WOOD_DARK));
  parts.push({ geometry: new THREE.CylinderGeometry(0.17, 0.17, 0.03, 24, 1, false, -Math.PI / 2, Math.PI), matrix: place(0, dt + 0.07, F + 0.014, { rx: -Math.PI / 2 }), color: MUSTARD });
  // Two windows, each with a box of flowers under it.
  for (const wx of WINDOW.at) {
    parts.push(...frame(wx, WINDOW.y, WINDOW.w, WINDOW.h, WHITE, { z: F - 0.02 }));
    parts.push(block(wx - 0.31, wx + 0.31, wy0 - 0.22, wy0 - 0.11, F, F + 0.14, POT));
    for (let i = 0; i < 5; i += 1) {
      const fx = wx - 0.24 + i * 0.12;
      parts.push(ball(0.058, fx, wy0 - 0.09, F + 0.08, LEAF, { sy: 0.7 }), ball(0.044, fx, wy0 - 0.03 + 0.02 * (i % 2), F + 0.09, i % 2 ? '#ffc531' : RED, {}, [0.9, 1.05]));
    }
  }
  // A pot of marigolds each side of the door, and a bush at each end of the wall.
  parts.push(...flowerPot(-0.58, F + 0.28, 0.9), ...flowerPot(0.58, F + 0.28, 0.9));
  for (const s of [-1, 1]) parts.push(ball(0.27, s * (half - 0.08), 0.18, F + 0.2, LEAF_DEEP, { sy: 0.75 }, [0.78, 1.06]), ball(0.19, s * (half - 0.4), 0.14, F + 0.27, LEAF, { sy: 0.75 }, [0.78, 1.06]));
  // The flag's pole, on the ridge.
  const peak = ry + roof;
  parts.push(rod([0, peak, mid], [0, peak + FLAG.pole, mid], 0.015, '#f1efe8', 8), ball(0.03, 0, peak + FLAG.pole + 0.016, mid, MUSTARD));
  school.add(made(parts));
  set.flag = flagMesh();
  // High on its pole: well clear of the ridge.
  set.flag.position.set(0.015, peak + FLAG.pole - FLAG.h - 0.015, mid);
  school.add(set.flag);
  set.things.add(school);
  set.school = school;

  // Inside it is warm and lit: seen through the door, and through the windows once their lamps are on.
  school.add(sheet(2 * half - 2 * T, wall - 0.08, '#ffdc8f', 0, (wall + 0.08) / 2, B + T + 0.004));
  const floor = sheet(2 * half - 2 * T, F - B - 2 * T, '#e9bd7c', 0, 0.084, mid);
  floor.rotation.x = -Math.PI / 2;
  school.add(floor);
  // And on its far wall, seen through the open door, a little blackboard.
  school.add(sheet(0.5, 0.36, '#a8703f', 0, 0.98, B + T + 0.008), sheet(0.44, 0.3, '#2f6a55', 0, 0.98, B + T + 0.012));
  // The door on its hinge: it opens inwards.
  set.hinge = new THREE.Group();
  set.hinge.position.set(-dw, DOOR.sill, F - T + 0.01);
  set.hinge.add(made([
    block(0, DOOR.w, 0, DOOR.h, 0, 0.04, TEAL), block(0.09, DOOR.w - 0.09, 0.12, 0.58, 0.04, 0.05, TEAL_DEEP), block(0.09, DOOR.w - 0.09, 0.72, DOOR.h - 0.12, 0.04, 0.05, TEAL_DEEP),
    ball(0.034, DOOR.w - 0.1, 0.65, 0.07, MUSTARD),
  ]));
  school.add(set.hinge);
  set.doorLight = glow(0, DOOR.sill + DOOR.h * 0.55, F + 0.1, 1.5, 0);
  school.add(set.doorLight);
  // The panes of the windows: the sky is in them until the lamp inside comes on.
  set.panes = WINDOW.at.map((wx) => {
    const pane = sheet(WINDOW.w, WINDOW.h, '#bfe3f7', wx, WINDOW.y, F - T / 2, true);
    const light = glow(wx, WINDOW.y, F + 0.1, 1.15, 0);
    school.add(pane, light);
    return { pane, light };
  });
  // The light that shines for the flag is behind it: nothing is laid over the flag itself.
  set.flagLight = glow(FLAG.w / 2, peak + FLAG.pole - FLAG.h / 2, mid - 0.12, 1.5, 0, '#fff3c4');
  school.add(set.flagLight);

  // The song of the last step: notes going up from the class, a heart over the school, and small ones round it.
  set.notes = noteMeshes();
  set.heart = heart();
  set.small = [0, 1, 2, 3].map(heart);
  set.still.add(...set.notes, set.heart, ...set.small);

  /** Where the small hearts go up: three to the left of the flag, and one well to its right, which does not go high. */
  const HEARTS = [-1.3, -0.85, -0.4, 1.55];
  /** Where the two friends stand on step 1, either side of the school. */
  const SPOTS = { girl: [-0.48, 1.5], boy: [1.32, 1.5] };
  /** A place of the school once it has grown and come nearer, on the stand: across from its middle and out from its walls' middle. */
  const grown = (x, z) => [sx + x * SCHOOL.grows, SCHOOL.z + SCHOOL.nears + z * SCHOOL.grows];
  /** The way each goes on step 2: to the door, in at it, and along to a window. */
  const WAYS = {
    girl: [SPOTS.girl, grown(-0.08, F + 0.5), grown(0, 0.02), grown(w0, 0.0)],
    boy: [SPOTS.boy, grown(0.08, F + 0.5), grown(0, 0.02), grown(w1, 0.0)],
  };
  /**
   * Where everybody is to sing, as a class has its picture taken: the teacher
   * in the middle of a row with two of the class each side of her and room
   * left round her, and two more kneeling in front of those at the ends.
   * Nobody is in front of her, and nobody's hand is near her face.
   */
  const CHOIR = { k1: [-0.5, 1.2], girl: [-0.1, 1.24], didi: [0.42, 1.16], boy: [0.94, 1.24], k2: [1.34, 1.2], k4: [-0.3, 1.56], k3: [1.06, 1.56] };
  const KNEELS = ['k4', 'k3'];
  const CHOIR_NAMES = Object.keys(CHOIR), CHOIR_SPOTS = Object.entries(CHOIR), FRIENDS = ['girl', 'boy'];
  const eye = self.eye;

  set.act = (t, step, cast) => {
    const first = step === 1, last = step === self.steps.length, second = !first && !last;
    // Step 1: the windows and then the door light up, one after another, and the flag shines. After that the lamps stay on.
    const lit = (at) => (first ? smooth((t - at) / 0.6) : 1);
    set.panes.forEach(({ pane, light }, i) => {
      const on = lit(4.6 + i * 1.3);
      pane.material.opacity = 1 - on;
      pane.visible = on < 0.99;
      light.material.opacity = on * (0.42 + 0.04 * Math.sin(t * 2.3 + i * 1.9)) * (second ? 1 - 0.85 * smooth((t - 7.5) / 2) : 1);
    });
    const flies = first ? during(t, 8.6, 10.4, 0.5) : 0;
    set.flagLight.material.opacity = 0.9 * flies;
    wavesFlag(set.flag, t, 1 + 0.8 * flies);
    // The door: shut on step 1, with a light on it in its turn; on step 2 it opens; after that it stands open.
    const open = first ? 0 : second ? smooth((t - 3.3) / 1.3) : 1;
    set.hinge.rotation.y = 1.72 * open;
    set.doorLight.material.opacity = (first ? during(t, 7.2, 9.0, 0.5) * 0.7 : 0.2 + 0.25 * open) * (1 + 0.06 * Math.sin(t * 1.7));
    // Step 2: "the big school building" grows, and comes towards the child.
    const big = first ? 0 : second ? smooth((t - 0.5) / 2.4) : 1;
    set.school.scale.setScalar(1 + (SCHOOL.grows - 1) * big);
    set.school.position.z = SCHOOL.z + SCHOOL.nears * big;

    // The song, to look at. All of it is kept to the left of the school and low on its right: nothing goes near the flag.
    sings(set.notes, last ? t - 0.9 : -1, 1.35);
    const beats = last ? smooth((t - 4.8) / 1.2) : 0;
    set.heart.material.opacity = beats;
    set.heart.position.set(-0.78, 1.4 + 0.5 * beats, 1.4);
    set.heart.scale.setScalar(Math.max(0.001, beats * (0.46 + 0.04 * Math.sin(t * 6.3))));
    set.small.forEach((sprite, i) => {
      const on = last && t > 6;
      const life = on ? ((t - 6) * 0.33 + i / 4) % 1 : 0;
      sprite.material.opacity = on ? 0.95 * smooth(life / 0.15) * (1 - smooth((life - 0.6) / 0.4)) : 0;
      sprite.position.set(HEARTS[i] + 0.06 * Math.sin(life * 9 + i), 1.3 + (i === 3 ? 0.45 : 0.75) * life, 1.45);
      sprite.scale.setScalar(0.12 + 0.1 * life);
    });

    if (!cast) return;
    if (last) {
      // Everybody in front of their school: a bounce in time, a clap, and now and then both arms up.
      only(cast, CHOIR_NAMES);
      for (const [name, [x, z]] of CHOIR_SPOTS) {
        const who = cast[name], seed = who.seed;
        putOn(who, { x, z, facing: Math.atan2(eye.x - x, eye.z - z) * 0.6 }, 0);
        if (KNEELS.includes(name)) {
          // The two in front kneel, and clap; now and then one hand goes up.
          const p = kneel(who, who.pose, t, seed);
          const cheer = smooth(1.5 * Math.sin(t * 0.8 + seed * 2.1) - 0.45);
          clap(who, p, t + seed * 0.013, during(t, 0.6, 600, 0.5) * (1 - cheer), 2.2);
          if (cheer > 0) reach(who, p, t + seed, cheer, x > 0.25 ? 1 : -1);
          gazeAt(who, eye.x, eye.y, eye.z, 0.9);
          strike(who);
          continue;
        }
        const p = stand(who, who.pose, t, seed);
        if (name === 'didi') {
          clap(who, p, t, during(t, 0.8, 600, 0.5), 2.2);
          p[5] += 0.04 * Math.sin(t * 2.2 * Math.PI);
        } else {
          const up = smooth((t - 0.6 - (seed % 1.1)) / 0.9);
          const cheer = up * smooth(1.5 * Math.sin(t * 0.85 + seed * 2.1) - 0.2);
          if (up > 0) between(p, p, hop(who, who.spare[0], (t * 0.92 + seed * 0.31) % 1, t, seed), up);
          clap(who, p, t + seed * 0.013, during(t, 0.6, 600, 0.5) * (1 - cheer), 2.2);
          // Both arms up; but of the two beside the teacher only the arm away from her, so no hand is near her face.
          if (cheer > 0) for (let s = 1; s >= -1; s -= 2) if (!(name === 'girl' && s > 0) && !(name === 'boy' && s < 0)) reach(who, p, t + seed + s, cheer, s);
        }
        gazeAt(who, eye.x, eye.y, eye.z, 0.9);
        strike(who);
      }
      return;
    }

    only(cast, FRIENDS);
    for (const name of FRIENDS) {
      const who = cast[name], [x, z] = SPOTS[name], s = name === 'girl' ? 1 : -1, seed = who.seed;
      const home = s * 0.14;
      if (first) {
        // A wave to the child, then an open hand to the school while its lamps come on, then a jump for joy.
        putOn(who, { x, z, facing: home }, 0);
        const p = stand(who, who.pose, t, seed);
        const joy = during(t, 10.4 + (s > 0 ? 0 : 0.35), 12.7 + (s > 0 ? 0 : 0.35), 0.3);
        if (joy > 0) between(p, p, hop(who, who.spare[0], (t * 1.05 + seed) % 1, t, seed), joy);
        const waves = Math.max(during(t, 0.6 + (s > 0 ? 0 : 0.4), 3.4), during(t, 12.8, 600));
        const shows = during(t, 3.9, 10.0, 0.5);
        if (shows > 0) usher(who, p, shows, s);
        // Both wave with the hand on the child's right: the girl's other hand is by the name board.
        if (waves > 0) wave(who, p, t + seed, waves, 1);
        gazeAt(who, eye.x, eye.y, eye.z);
        const toSchool = during(t, 4.4, 9.4, 0.5);
        if (toSchool > 0) gazeAt(who, sx, 1.3, 0.6, toSchool * 0.85);
      } else {
        // They look up at it as it grows, run in at the open door, and wave from its windows.
        const path = WAYS[name], far = lengthOf(path);
        const leaves = 4.9 + (s > 0 ? 0 : 0.9), takes = far / 1.05;
        const k = clamp01((t - leaves) / takes), e = k * k * (3 - 2 * k);
        const at = along(path, far * e, home);
        const there = smooth((t - leaves - takes) / 0.6);
        putOn(who, { x: at.x, z: at.z, facing: at.facing + shortTurn(at.facing, 0) * there }, 0);
        const p = who.pose;
        walk(who, p, far * e, who.run, t, seed);
        const moving = during(t, leaves, leaves + takes, 0.3);
        if (moving < 1) between(p, stand(who, who.spare[0], t, seed), p, moving);
        const wonder = during(t, 1.0, leaves - 0.5, 0.5);
        if (wonder > 0) { reach(who, p, t + seed, wonder * during(t, 1.6, 3.6, 0.5), 1); gazeAt(who, sx, 1.9, 0.9, wonder); }
        const calls = during(t, leaves + takes + 0.5, 600, 0.5);
        if (calls > 0) { wave(who, p, t + seed, calls, -s); gazeAt(who, eye.x, eye.y, eye.z, calls); }
      }
      strike(who);
    }
  };
  return set;
}

/* ----------------------------------------------------------------- yard -- */

/** A ball in four colours, so that it can be seen to turn. */
function ballMesh(r) {
  const geometry = new THREE.IcosahedronGeometry(r, 2).toNonIndexed();
  const at = geometry.getAttribute('position');
  const colour = new Float32Array(at.count * 3);
  const paints = ['#e8473f', '#f5d43c', '#3f8fd6', '#ffffff'].map((c) => new THREE.Color(c));
  for (let i = 0; i < at.count; i += 3) {
    const x = at.getX(i) + at.getX(i + 1) + at.getX(i + 2), z = at.getZ(i) + at.getZ(i + 1) + at.getZ(i + 2);
    const paint = paints[Math.floor(((Math.atan2(z, x) + Math.PI) / TAU) * 8) % 4];
    for (let k = 0; k < 3; k += 1) colour.set([paint.r, paint.g, paint.b], (i + k) * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, flatMaterial());
  mesh.userData.receiveShadow = false;
  return mesh;
}

function yard(self) {
  const set = { things: new THREE.Group(), still: new THREE.Group() };
  set.things.add(skyCard());
  const ground = [];
  for (const [gx, gz, r] of [[SWING.x, SWING.z, 0.95], [0.65, 1.5, 1.1], [2.0, 0.75, 0.4]]) ground.push(drum(1, 1, 0.006, gx, 0.011, gz, GRASS_DEEP, { sx: r, sz: r * 0.5 }, 24));
  set.things.add(floorOf(GRASS, ground));
  // Two bushes at the back, and flowers in the grass.
  const green = [ball(0.3, -2.4, 0.2, 0.3, LEAF_DEEP, { sy: 0.75 }, [0.78, 1.06]), ball(0.22, -2.05, 0.15, 0.36, LEAF, { sy: 0.75 }, [0.78, 1.06]), ball(0.3, 2.4, 0.2, 0.3, LEAF_DEEP, { sy: 0.75 }, [0.78, 1.06]), ball(0.2, 2.05, 0.14, 0.38, LEAF, { sy: 0.75 }, [0.78, 1.06])];
  for (const [fx, fz, color] of [[-2.3, 1.4, RED], [-2.1, 1.52, '#ffc531'], [2.1, 1.45, '#ffc531'], [2.3, 1.3, RED], [-0.3, 0.3, '#ffffff'], [-0.1, 0.25, '#ffc531'], [1.6, 0.3, RED], [1.8, 0.36, '#ffffff']]) {
    green.push(rod([fx, 0, fz], [fx, 0.12, fz], 0.008, LEAF_DEEP, 5), ball(0.04, fx, 0.14, fz, color, {}, [0.92, 1.05]), ball(0.016, fx, 0.15, fz + 0.03, MUSTARD, {}, [1, 1]));
  }
  set.things.add(made(green));

  // The swing: a frame that stays, and a seat that goes, with a child on it.
  const { high, rope, wide } = SWING;
  const frameGroup = new THREE.Group();
  frameGroup.position.set(SWING.x, 0, SWING.z);
  frameGroup.rotation.y = SWING.yaw;
  const pipe = (from, to, color = TEAL) => ({ ...rod(from, to, 0.034, color, 10), shade: [0.88, 1.05] });
  const pipes = [pipe([-0.52, high, 0], [0.52, high, 0], MUSTARD)];
  for (const s of [-1, 1]) {
    for (const w of [-1, 1]) pipes.push(pipe([s * 0.5, high, 0], [s * 0.57, 0, w * 0.52]));
    pipes.push(ball(0.05, s * 0.52, high, 0, MUSTARD));
  }
  frameGroup.add(made(pipes));
  set.seat = new THREE.Group();
  set.seat.position.y = high;
  const hung = [box(wide * 2 + 0.12, 0.035, 0.2, 0, -rope, 0, RED)];
  for (const s of [-1, 1]) hung.push(rod([s * wide, 0, 0], [s * wide, -rope, 0], 0.011, '#f1e3c4', 6));
  set.seat.add(made(hung));
  frameGroup.add(set.seat);
  set.things.add(frameGroup);

  set.ball = ballMesh(CATCH.r);
  set.ball.visible = false;
  set.still.add(set.ball);

  /** The one on the swing sits in its seat: when the yard is left she is given back. */
  set.leave = (cast) => {
    const rider = cast?.k1;
    if (rider && rider.mesh.parent === set.seat) { self.root.add(rider.mesh); rider.mesh.position.set(0, 0, 0); rider.mesh.rotation.set(0, 0, 0); }
  };

  /** How far below the board the swing's rider is put, as a part of her height. */
  const SIT_LOW = 0.07;
  const { every, flight, arc } = CATCH, half = every / 2, holds = half - flight;
  const IN_YARD = ['girl', 'boy', 'k1'];
  /** Where a player has the ball in their two hands: `lift` from the chest (0) up to where it is let go (1). */
  const held = (i, lift, out) => {
    const { x, z, facing } = PLAYERS[i], r = 0.25 + 0.1 * lift;
    return out.set(x + Math.sin(facing) * r, 0.7 + 0.27 * lift, z + Math.cos(facing) * r);
  };

  set.act = (t, step, cast) => {
    const turn = (t / SWING.every) * TAU;
    set.seat.rotation.x = -SWING.far * Math.sin(turn);
    if (!cast) return;
    only(cast, IN_YARD);

    // The one on the swing, pumping her legs.
    const rider = cast.k1;
    if (rider.mesh.parent !== set.seat) set.seat.add(rider.mesh);
    // She sits ON the board: the pose has her seat a hand above the spot she is put on (her frock rides up with her legs), so the spot is that far below the board.
    rider.mesh.position.set(0, -rope + 0.02 - SIT_LOW * rider.size.h, -0.02);
    rider.mesh.rotation.set(0, 0, 0);
    ride(rider, rider.pose, Math.cos(turn), wide, t, 3.3);
    // A hand on each rope, at the height of her shoulder, all the way through the swing.
    for (let s = 1; s >= -1; s -= 2) reachTo(rider, s, s * wide, -rope + 0.02 + 0.37 * rider.size.h, 0.0, 1);
    strike(rider);

    // The ball: in one pair of hands, over, into the other, and back.
    const u = (t + 0.35) % every, from = u < half ? 0 : 1, v = u - from * half;
    const flying = v >= holds, part = flying ? (v - holds) / flight : 0;
    // Just caught, it is brought down to the chest; then drawn back a little, and pushed up and away.
    const rise = smooth((v - (holds - 0.28)) / 0.28);
    const lift = flying ? 1 : (0.5 * (1 - smooth(v / 0.4)) - 0.3 * during(v, holds - 0.8, holds - 0.25, 0.22)) * (1 - rise) + rise;
    held(from, lift, a);
    held(1 - from, 0.5, b);
    if (flying) {
      set.ball.position.lerpVectors(a, b, part);
      set.ball.position.y += arc * 4 * part * (1 - part);
    } else {
      set.ball.position.copy(a);
    }
    set.ball.visible = true;
    set.ball.rotation.set(t * 1.3, 0, (from ? 1 : -1) * t * 2.6);

    PLAYERS.forEach(({ name, x, z, facing }, i) => {
      const who = cast[name];
      putOn(who, { x, z, facing }, 0);
      const p = stand(who, who.pose, t, who.seed);
      const mine = from === i;
      // Holding it; or, once it has gone, the hands stay up a moment; or, as it comes, they go out to meet it.
      const much = mine ? (flying ? 1 - smooth(part / 0.45) : 1) : flying ? smooth((part - 0.3) / 0.45) : 0;
      if (much > 0) {
        const to = mine ? (flying ? a : set.ball.position) : b;
        for (let s = 1; s >= -1; s -= 2) reachTo(who, s, to.x + s * 0.11 * Math.cos(facing), to.y - 0.01, to.z - s * 0.11 * Math.sin(facing), much);
      }
      // A little dip of the knees to throw, and a little jump for a good catch.
      if (mine && !flying) p[1] += -0.03 * during(v, holds - 0.8, holds - 0.2, 0.22) + 0.03 * Math.sin(clamp01(v / 0.5) * Math.PI);
      gazeAt(who, set.ball.position.x, set.ball.position.y, set.ball.position.z);
      strike(who);
    });
  };
  return set;
}

/* ----------------------------------------------------------------- door -- */

function door(self) {
  const set = { things: new THREE.Group(), still: new THREE.Group() };
  set.things.add(doorCard());
  const { x0, x1, h } = WAY, mid = (x0 + x1) / 2;
  // The mat at the door.
  set.things.add(floorOf(VERANDA, [block(mid - 0.62, mid + 0.62, 0.008, 0.022, 0.14, 0.76, CORAL), block(mid - 0.52, mid + 0.52, 0.022, 0.026, 0.22, 0.68, '#f4a48c')]));
  const parts = [];
  // The frame of the door.
  parts.push(block(x0 - 0.1, x0, 0, h + 0.1, 0, 0.09, TEAL), block(x1, x1 + 0.1, 0, h + 0.1, 0, 0.09, TEAL), block(x0 - 0.13, x1 + 0.13, h, h + 0.1, 0, 0.1, TEAL));
  // A pot of marigolds each side.
  parts.push(...flowerPot(x0 - 0.5, 0.36, 1.45), ...flowerPot(x1 + 1.05, 0.36, 1.45));
  set.things.add(made(parts));

  // The welcome over the door.
  const welcome = written(512, 128, (c) => {
    c.fillStyle = '#fff6e0'; c.fillRect(0, 0, 512, 128);
    c.strokeStyle = '#c98f52'; c.lineWidth = 12; c.strokeRect(6, 6, 500, 116);
    c.fillStyle = '#c8323f'; c.font = `76px ${WRITING}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('सुस्वागतम्', 256, 68);
  });
  set.things.add(picture(welcome, 1.24, 0.31, mid, h + 0.36, 0.03));
  // The light of the room in the doorway.
  set.light = glow(mid, 1.15, 0.12, 2.2, 0.28);
  set.still.add(set.light);

  /** The teacher: in the door, and then a step to its side to let the two in. */
  const DIDI = { from: [mid - 0.05, 1.28], to: [mid + 0.66, 1.2] };
  /** The two friends: where each stands to greet her, and where they end up in the door: well to the left of her open hand. */
  const KIDS = { girl: { from: [-0.62, 1.6], to: [mid - 0.06, 0.66], faces: 0.85, leaves: 9.6 }, boy: { from: [-1.3, 1.5], to: [mid - 0.36, 0.98], faces: 0.7, leaves: 10.3 } };
  const AT_DOOR = ['girl', 'boy', 'didi'], FRIENDS = ['girl', 'boy'];
  const eye = self.eye;

  set.act = (t, step, cast) => {
    set.light.material.opacity = 0.28 + 0.04 * Math.sin(t * 1.6);
    if (!cast) return;
    only(cast, AT_DOOR);

    // The teacher greets the child from the door: namaste. Then she steps to one side and shows the way in.
    const didi = cast.didi;
    {
      const [fx, fz] = DIDI.from, [tx, tz] = DIDI.to;
      const e = smooth((t - 8.0) / 1.3), stepping = Math.sin(e * Math.PI);
      putOn(didi, { x: fx + (tx - fx) * e, z: fz + (tz - fz) * e, facing: -0.28 * e }, 0);
      const p = stand(didi, didi.pose, t, didi.seed);
      p[1] += -0.025 * stepping;
      p[5] += -0.05 * stepping;
      namaste(didi, p, during(t, 1.5, 7.6, 0.6));
      // An open hand to the door, low and short: it is nowhere near the two who go in past it.
      const asks = during(t, 9.2, 600, 0.6);
      if (asks > 0) openHand(didi, p, asks, -1, 0.3, 0.14, 0.1);
      gazeAt(didi, eye.x, eye.y, eye.z);
      const toKids = during(t, 9.8, 13.6, 0.5);
      if (toKids > 0) gazeAt(didi, cast.girl.mesh.position.x, 1.0, cast.girl.mesh.position.z, toKids * 0.85);
    }

    // The two friends greet her back, and then go in at the door, and call the child from there.
    for (const name of FRIENDS) {
      const who = cast[name], { from, to, faces, leaves } = KIDS[name], takes = 3.0;
      const k = goes(who, from, to, leaves, takes, t, who.gait, faces, name === 'girl' ? -0.2 : 0.15);
      const p = who.pose;
      namaste(who, p, during(t, 3.0 + (name === 'boy' ? 0.6 : 0), 7.9, 0.5));
      const calls = during(t, leaves + takes + 0.7, 600, 0.5);
      if (calls > 0) wave(who, p, t + who.seed, calls, name === 'girl' ? -1 : 1);
      if (k <= 0) gazeAt(who, DIDI.from[0], 1.35, DIDI.from[1]);
      if (calls > 0) gazeAt(who, eye.x, eye.y, eye.z, calls);
      strike(who);
    }
    strike(didi);
  };
  return set;
}

/* ---------------------------------------------------------------- class -- */

/** A line of little flags from one point of the wall to another, hanging a little in the middle. */
function bunting(from, to, sag, count) {
  const parts = [];
  const flags = [RED, MUSTARD, TEAL, CORAL, LEAF, '#7b5cc4'];
  const at = (k) => [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k - sag * Math.sin(k * Math.PI), 0.035];
  for (let i = 0; i < count; i += 1) {
    const p0 = at(i / count), p1 = at((i + 1) / count), mid = at((i + 0.5) / count);
    parts.push(rod(p0, p1, 0.006, '#a8703f', 4));
    parts.push({ geometry: new THREE.CircleGeometry(0.105, 3), matrix: place(mid[0], mid[1] - 0.07, 0.04, { rz: -Math.PI / 2 + Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), sx: 1.15 }), color: flags[i % flags.length] });
  }
  return parts;
}

/** A child's chart of shapes, for the wall. */
const shapesChart = () => written(256, 300, (c) => {
  c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 256, 300);
  c.strokeStyle = '#c98f52'; c.lineWidth = 10; c.strokeRect(5, 5, 246, 290);
  c.fillStyle = '#e8473f'; c.beginPath(); c.arc(74, 86, 42, 0, 7); c.fill();
  c.fillStyle = '#3f8fd6'; c.fillRect(140, 46, 80, 80);
  c.fillStyle = '#3fa35a'; c.beginPath(); c.moveTo(74, 170); c.lineTo(120, 250); c.lineTo(28, 250); c.closePath(); c.fill();
  c.fillStyle = '#f6c443'; c.beginPath();
  for (let k = 0; k < 10; k += 1) { const turn = (k / 10) * TAU - Math.PI / 2, far = k % 2 ? 20 : 46; c.lineTo(180 + Math.cos(turn) * far, 212 + Math.sin(turn) * far); }
  c.closePath(); c.fill();
});

function classroom(self) {
  const set = { things: new THREE.Group(), still: new THREE.Group() };
  set.things.add(roomCard());
  const { z: mz, rx, rz } = MAT;
  // The mat: round, with a border and a flower in the middle.
  const mat = [drum(1, 1, 0.014, 0, 0.012, mz, CORAL, { sx: rx, sz: rz }, 56), drum(1, 1, 0.014, 0, 0.016, mz, MUSTARD, { sx: rx - 0.13, sz: rz - 0.065 }, 56), drum(1, 1, 0.014, 0, 0.02, mz, '#fdf0d2', { sx: rx - 0.24, sz: rz - 0.12 }, 56)];
  for (let i = 0; i < 8; i += 1) { const turn = (i / 8) * TAU; mat.push(drum(1, 1, 0.006, Math.cos(turn) * 0.3, 0.029, mz + Math.sin(turn) * 0.15, i % 2 ? TEAL : CORAL, { sx: 0.16, sz: 0.08 }, 16)); }
  mat.push(drum(1, 1, 0.006, 0, 0.032, mz, MUSTARD, { sx: 0.17, sz: 0.085 }, 16));
  set.things.add(floorOf(FLOOR, mat));
  const parts = [];
  // The window, and lines of flags along the top of the wall.
  parts.push(...frame(-2.3, 1.42, 0.9, 0.95, WHITE, { bars: true }));
  parts.push(...bunting([-3.66, 3.0], [-1.22, 3.0], 0.22, 8), ...bunting([-1.22, 3.0], [1.22, 3.0], 0.22, 8), ...bunting([1.22, 3.0], [3.66, 3.0], 0.22, 8));
  // A plant in the corner.
  parts.push(...flowerPot(-2.5, 0.34, 1.5));
  set.things.add(made(parts));
  set.things.add(picture(dayView(), 0.9, 0.95, -2.3, 1.42, 0.02));
  set.things.add(picture(shapesChart(), 0.82, 0.96, 2.3, 1.45, 0.02));
  const SEATED = Object.keys(SEATS), SEAT_SPOTS = Object.entries(SEATS), TURNS = ['k3', 'girl', 'boy', 'k1', 'k2', 'k4'];
  const eye = self.eye;

  set.act = (t, step, cast) => {
    if (!cast) return;
    only(cast, SEATED);
    for (const [name, [x, z]] of SEAT_SPOTS) {
      const who = cast[name], seed = who.seed;
      putOn(who, { x, z, facing: Math.atan2(MAT.middle[0] - x, MAT.middle[1] - z) }, 0.02);
      // A girl in her frock sits on her heels; a boy sits cross-legged.
      const p = who.kind === 'girl' ? kneel(who, who.pose, t, seed) : sit(who, who.pose, t, seed);
      const atBack = z < 1.2, atFront = z > 1.6;
      // A look at who has come in, and a wave from the three at the back; then back to their own talk. (The one at the front has her back to us: she looks round over her shoulder.)
      const sees = during(t, 1.2 + (seed % 1.4), 6.4 + (seed % 1.2), 0.6);
      if (atBack) wave(who, p, t + seed, during(t, 2.0 + (seed % 1.5), 5.4 + (seed % 1.2), 0.4), x > 0 ? -1 : 1);
      // "Me, me!": one hand up, one child after another.
      const turnOf = TURNS.indexOf(name);
      reach(who, p, t + seed, during(t, 7.4 + turnOf * 1.0, 9.1 + turnOf * 1.0, 0.4), x > 0 ? 1 : -1);
      gazeAt(who, MAT.middle[0], 0.45, MAT.middle[1], 0.5);
      if (sees > 0) gazeAt(who, eye.x, eye.y, eye.z, atFront ? sees * 0.75 : sees);
      strike(who);
    }
  };
  return set;
}

/* ---------------------------------------------------------------- board -- */

/**
 * A picture book that can open: two covers on a spine, a page on each, and
 * on the pages a sun over a hill and some lines of writing. Its leaves turn
 * on the spine: `opens(k)`, from shut (0) to open (1).
 */
function pictureBook(cover) {
  const group = new THREE.Group();
  const W = 0.19, H = 0.26;
  const half = (r, x, y, color) => ({ geometry: new THREE.CylinderGeometry(r, r, 0.004, 20, 1, false, -Math.PI / 2, Math.PI), matrix: place(x, y, 0.0125, { rx: -Math.PI / 2 }), color });
  const leaves = [-1, 1].map((s) => {
    const parts = [box(W, H, 0.012, (s * W) / 2, 0, -0.003, cover), box(W - 0.014, H - 0.02, 0.008, s * (W / 2 - 0.004), 0, 0.006, '#fffaf0')];
    if (s < 0) {
      parts.push(drum(0.036, 0.036, 0.004, -W * 0.5, 0.05, 0.0125, '#f6b21f', { rx: Math.PI / 2 }, 20), half(0.068, -W * 0.5, -0.09, '#5fae58'));
    } else {
      for (let i = 0; i < 4; i += 1) parts.push(box(i === 3 ? 0.07 : 0.115, 0.013, 0.003, W * 0.5 - (i === 3 ? 0.022 : 0), 0.07 - i * 0.045, 0.0115, i === 0 ? '#e8473f' : '#7a5a3c'));
    }
    const leaf = made(parts, { casts: false, takes: false });
    group.add(leaf);
    return leaf;
  });
  const opens = (k) => { for (const [i, leaf] of leaves.entries()) leaf.rotation.y = (i ? -1 : 1) * (1.5 - 1.33 * k); };
  opens(0);
  return { group, opens };
}

function slate(self) {
  const set = { things: new THREE.Group(), still: new THREE.Group() };
  set.things.add(roomCard());
  set.things.add(floorOf(FLOOR));
  const parts = [...bunting([0.9, 3.0], [3.66, 3.0], 0.26, 9)];

  // The blackboard on its two legs: a wooden frame, a ledge for the chalk, and the duster.
  const { x: bx, z: bz, w, h, foot } = SLATE;
  for (const s of [-1, 1]) {
    parts.push(box(0.07, foot + h + 0.1, 0.06, bx + s * (w / 2 - 0.14), (foot + h + 0.1) / 2, bz - 0.05, WOOD_DARK));
    parts.push(box(0.09, 0.05, 0.5, bx + s * (w / 2 - 0.14), 0.025, bz - 0.02, WOOD_DARK));
  }
  parts.push(box(w + 0.14, h + 0.14, 0.04, bx, foot + h / 2, bz - 0.006, WOOD));
  parts.push(box(w + 0.1, 0.035, 0.1, bx, foot - 0.07, bz + 0.05, WOOD_DARK));
  parts.push(box(0.16, 0.05, 0.07, bx + 0.6, foot - 0.03, bz + 0.05, '#7a8a99'), box(0.16, 0.02, 0.07, bx + 0.6, foot - 0.005, bz + 0.05, '#f3efe6'));
  for (const [i, color] of ['#ffffff', '#f7e27a', '#f6a6b8'].entries()) parts.push(rod([bx - 0.7 + i * 0.13, foot - 0.04, bz + 0.05], [bx - 0.62 + i * 0.13, foot - 0.04, bz + 0.06], 0.012, color, 6));

  // The shelf: two sides, three boards and a back.
  const { x: hx, z: hz, w: hw, d: hd, h: hh } = SHELF;
  parts.push(block(hx - hw / 2, hx - hw / 2 + 0.04, 0, hh, hz - hd / 2, hz + hd / 2, WOOD), block(hx + hw / 2 - 0.04, hx + hw / 2, 0, hh, hz - hd / 2, hz + hd / 2, WOOD));
  for (const y of [0.05, 0.42]) parts.push(block(hx - hw / 2, hx + hw / 2, y - 0.035, y, hz - hd / 2, hz + hd / 2, WOOD));
  parts.push(block(hx - hw / 2 - 0.03, hx + hw / 2 + 0.03, hh - 0.035, hh, hz - hd / 2 - 0.02, hz + hd / 2 + 0.02, WOOD_DARK));
  parts.push(block(hx - hw / 2, hx + hw / 2, 0, hh, hz - hd / 2 - 0.012, hz - hd / 2, '#cfa26c'));
  set.things.add(made(parts));

  // The face of the board, and what is written on it: the letters and the numbers are each a sheet of their own, so that each can be shown.
  const slateFace = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#2f6a55', toneMapped: false, fog: false }));
  slateFace.position.set(bx, foot + h / 2, bz + 0.016);
  slateFace.userData.castShadow = false;
  slateFace.userData.receiveShadow = false;
  set.things.add(slateFace);
  const line = (text, ink, size) => {
    const map = written(1024, 256, (c) => {
      c.fillStyle = ink; c.font = `${size}px ${WRITING}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(text, 512, 136);
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.94, (w * 0.94) / 4), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
    mesh.userData.castShadow = false;
    mesh.userData.receiveShadow = false;
    mesh.renderOrder = 3;
    return mesh;
  };
  set.letters = line('अ  आ  इ  ई', '#fbfbf2', 178);
  set.letters.position.set(bx, foot + h * 0.72, bz + 0.022);
  set.numbers = line('1  2  3  4  5', '#f7e27a', 170);
  set.numbers.position.set(bx, foot + h * 0.27, bz + 0.022);
  set.halo = glow(bx, foot + h / 2, bz - 0.06, 3.4, 0);
  set.things.add(set.halo, set.letters, set.numbers);

  // On the shelf: toys on top, books in the middle, and a basket of bricks and a ball at the bottom.
  const toys = [];
  const ty = hh;
  toys.push(ball(0.105, -0.34, ty + 0.105, 0, RED, {}, [0.85, 1.06]), { geometry: new THREE.TorusGeometry(0.105, 0.018, 8, 24), matrix: place(-0.34, ty + 0.105, 0, { rx: Math.PI / 2 }), color: '#fff3dc' });
  for (const [i, color] of [TEAL, MUSTARD, CORAL, '#7b5cc4'].entries()) toys.push({ geometry: new THREE.TorusGeometry(0.085 - i * 0.015, 0.03, 10, 24), matrix: place(-0.07, ty + 0.035 + i * 0.058, 0, { rx: Math.PI / 2 }), color });
  toys.push(drum(0.012, 0.012, 0.28, -0.07, ty + 0.14, 0, WOOD_DARK, {}, 8), ball(0.028, -0.07, ty + 0.29, 0, RED));
  toys.push(box(0.2, 0.09, 0.11, 0.22, ty + 0.085, 0, '#3f8fd6'), box(0.09, 0.09, 0.1, 0.29, ty + 0.17, 0, RED), drum(0.022, 0.03, 0.07, 0.16, ty + 0.165, 0, IRON, {}, 10));
  for (const wx of [0.15, 0.29]) toys.push(drum(0.04, 0.04, 0.13, wx, ty + 0.04, 0, IRON, { rx: Math.PI / 2 }, 14));
  toys.push(box(0.1, 0.1, 0.1, 0.42, ty + 0.05, 0.02, MUSTARD, { ry: 0.3 }));
  set.toys = made(toys);
  set.toys.position.set(hx, 0, hz);
  const books = [];
  const spines = [['#e8473f', 0.27], ['#3f8fd6', 0.3], [MUSTARD, 0.24], ['#3fa35a', 0.29], ['#7b5cc4', 0.26], [CORAL, 0.3], [TEAL, 0.25]];
  let at = -0.42;
  for (const [i, [color, tall]] of spines.entries()) {
    const thick = 0.05 + 0.012 * (i % 2);
    books.push(box(thick, tall, 0.2, at + thick / 2, 0.42 + tall / 2, 0, color), box(thick + 0.002, 0.03, 0.202, at + thick / 2, 0.42 + tall * 0.78, 0, '#fff6e0'));
    at += thick + 0.008;
  }
  // The last of them leans, and two lie on their sides.
  books.push(box(0.05, 0.28, 0.2, at + 0.08, 0.42 + 0.135, 0, '#d9487a', { rz: 0.36 }));
  books.push(box(0.26, 0.045, 0.21, 0.31, 0.42 + 0.0225, 0, '#3f8fd6'), box(0.24, 0.04, 0.2, 0.31, 0.42 + 0.066, 0, MUSTARD, { ry: 0.2 }));
  set.books = made(books);
  set.books.position.set(hx, 0, hz);
  const bricks = [drum(0.2, 0.16, 0.2, -0.2, 0.05 + 0.1, 0, '#c9925a', {}, 18)];
  for (const [i, color] of [RED, TEAL, MUSTARD, '#3f8fd6'].entries()) bricks.push(box(0.085, 0.085, 0.085, -0.28 + i * 0.06, 0.05 + 0.23 + 0.02 * (i % 2), 0.02 - 0.04 * (i % 2), color, { ry: i * 0.7, rz: 0.2 * i }));
  bricks.push(ball(0.12, 0.26, 0.05 + 0.12, 0, '#f6a6b8', {}, [0.85, 1.05]));
  const basket = made(bricks);
  basket.position.set(hx, 0, hz);
  set.things.add(basket);
  set.toyLight = glow(hx, hh + 0.16, hz - 0.1, 1.5, 0);
  set.bookLight = glow(hx, 0.56, hz - 0.1, 1.4, 0);
  set.things.add(set.toyLight, set.bookLight, set.toys, set.books);
  // And one book, which comes out of the row and opens.
  set.book = pictureBook('#e8473f');
  set.book.group.visible = false;
  set.still.add(set.book.group);

  /** When each thing is shown, in the seconds of the step: the board, its letters, its numbers, the toys, the books. */
  const WHEN = { board: [0.9, 3.3], letters: [3.7, 5.8], numbers: [6.0, 8.0], toys: [8.0, 9.4], books: [9.1, 600] };
  const DIM = new THREE.Color('#d9d6c8'), FULL = new THREE.Color('#ffffff');
  /** The teacher stands in the gap between the board and the shelf, and is in front of neither. */
  const TEACHER = { x: 0.3, z: 1.3 };
  const ALONE = ['didi'];
  const eye = self.eye;

  set.act = (t, step, cast) => {
    const on = (name, soft = 0.35) => during(t, WHEN[name][0], WHEN[name][1], soft);
    const boardOn = on('board', 0.5), lettersOn = on('letters'), numbersOn = on('numbers'), toysOn = on('toys'), booksOn = on('books');
    set.halo.material.opacity = 0.55 * Math.max(boardOn, 0.45 * lettersOn, 0.45 * numbersOn);
    for (let i = 0; i < 2; i += 1) {
      const mesh = i ? set.numbers : set.letters, k = i ? numbersOn : lettersOn;
      mesh.material.color.copy(DIM).lerp(FULL, Math.max(k, boardOn * 0.6));
      mesh.scale.setScalar(1 + 0.08 * k + 0.012 * k * Math.sin(t * 7 + i));
    }
    // The toys jump a little when they are named, and the books lean out.
    // The toys hop when they are named: three hops, each a hand high.
    set.toys.position.y = 0.11 * toysOn * Math.abs(Math.sin((t - WHEN.toys[0]) * 6.3));
    set.toys.scale.setScalar(1 + 0.12 * toysOn);
    set.toyLight.material.opacity = 0.75 * toysOn;
    // The books lean out; and one of them comes out to the child, and opens.
    const leans = during(t, WHEN.books[0], WHEN.books[0] + 1.3, 0.35);
    set.books.scale.setScalar(1 + 0.1 * leans);
    set.books.position.set(SHELF.x, -0.42 * 0.1 * leans, SHELF.z + 0.05 * leans);
    set.bookLight.material.opacity = 0.75 * Math.max(leans, 0.6 * booksOn);
    const out = smooth((t - WHEN.books[0] - 0.2) / 0.75), open = smooth((t - WHEN.books[0] - 0.8) / 0.7);
    set.book.group.visible = out > 0;
    // It goes up over the toys, to where there is only wall behind it, and is in front of nothing.
    set.book.group.position.set(SHELF.x + 0.3 - 0.25 * out, 0.57 + 0.85 * out, SHELF.z + 0.02 + 0.1 * out + 0.2 * Math.sin(Math.PI * out));
    set.book.group.rotation.set(-0.1 * out, 0, 0.02 * Math.sin(t * 2.1) * open);
    set.book.group.scale.setScalar(0.9 + 0.7 * out);
    set.book.opens(open);

    if (!cast) return;
    only(cast, ALONE);
    // The teacher stands between the two and shows each: a hand to the board, and then to the shelf.
    const didi = cast.didi;
    const toShelf = smooth((t - 7.9) / 0.8);
    putOn(didi, { x: TEACHER.x, z: TEACHER.z, facing: -0.3 + 0.5 * toShelf }, 0);
    const p = stand(didi, didi.pose, t, didi.seed);
    const toSlate = during(t, 1.0, 7.7, 0.6), showsShelf = during(t, 8.0, 600, 0.6);
    if (toSlate > 0) {
      const row = SLATE.foot + SLATE.h * (0.72 - 0.4 * smooth((t - 5.8) / 0.6));
      reachTo(didi, -1, SLATE.x + SLATE.w / 2 + 0.04, row, SLATE.z + 0.12, toSlate);
    }
    // An open hand to the shelf, which stops short of it: her arm is not across the toys.
    if (showsShelf > 0) openHand(didi, p, showsShelf, 1, 0.155, 0.16, 0.12);
    gazeAt(didi, eye.x, eye.y, eye.z);
    const toBoard = Math.min(1, during(t, 1.4, 3.4, 0.5) + during(t, 6.0, 7.2, 0.4));
    if (toBoard > 0) gazeAt(didi, SLATE.x, 0.9, SLATE.z, toBoard * 0.8);
    const toToys = during(t, 8.6, 9.8, 0.4);
    if (toToys > 0) gazeAt(didi, SHELF.x, 0.8, SHELF.z, toToys * 0.8);
    strike(didi);
  };
  return set;
}

const SETS = { front, yard, door, class: classroom, board: slate };

/* ---------------------------------------------------------------- faces -- */

/**
 * A glad face for everybody.
 *
 * The three models were made from photographs of people who were not
 * smiling: the children's brows are drawn up in the middle, as a worried
 * child's are, their mouths are shut and turned down, and the teacher's is
 * set. A school a child is to love is full of glad faces, so each model is
 * given one, in two ways.
 *
 * Its own picture is pulled, a little: the inner ends of the brows down and
 * the outer ends up (so they are level and at rest, or arched), and the skin
 * at the corners of the mouth up and in. A point of skin knows where it is
 * on the figure at rest, and is drawn with the colour that is a few
 * millimetres from it, so the face is still the photograph, and only its
 * look has changed.
 *
 * And a smile is drawn over the mouth: lips with their corners lifted, a
 * row of teeth between them, and a warm colour on each cheek. That is what
 * can be seen from across a room.
 *
 * Both are done where the picture is put on the skin, as the clothes are
 * (people-model.js). So they turn and nod with the head, cost no drawing
 * instruction, and are only on the people of this school: the models and
 * their pictures are as they came.
 *
 * For each model, in parts of its height: `mid`, the middle of the face,
 * across; `lip`, how high the line between the lips is; `wide`, half the
 * width of the smile; `cheek`, where a cheek's colour is (across from the
 * middle, up, how big) and how strong; `front`, how far forward skin must be
 * to be the face (so nothing is drawn on the back of the head); `lips`,
 * their colour; `pulls`, each of them where (across from the middle, up),
 * how far round, and which way (outwards, up).
 */
const FACES = {
  realschoolgirl: {
    mid: -0.001, lip: 0.8645, wide: 0.0222, cheek: [0.036, 0.8785, 0.021, 0.42], front: 0.045, lips: '#b4525c',
    pulls: [[0.012, 0.9255, 0.011, 0, -0.0035], [0.03, 0.921, 0.012, 0, 0.0022], [0.019, 0.858, 0.012, -0.003, 0.005], [0, 0, 1, 0, 0]],
  },
  realschoolboy: {
    mid: -0.004, lip: 0.8372, wide: 0.0236, cheek: [0.038, 0.853, 0.02, 0.32], front: 0.05, lips: '#a9575a',
    pulls: [[0.012, 0.899, 0.011, 0, -0.003], [0.03, 0.895, 0.012, 0, 0.0022], [0.02, 0.834, 0.012, -0.003, 0.005], [0, 0, 1, 0, 0]],
  },
  realdidi: {
    mid: 0.0005, lip: 0.8958, wide: 0.0226, cheek: [0.027, 0.911, 0.014, 0.28], front: 0.012, lips: '#a04648',
    pulls: [[0.009, 0.943, 0.011, 0, 0.002], [0.026, 0.943, 0.014, 0, 0.0035], [0.02, 0.892, 0.011, -0.003, 0.004], [0, 0, 1, 0, 0]],
  },
};

function smiles(figure) {
  const face = FACES[figure.template?.id];
  if (!face || figure.drawn) return;
  const material = figure.mesh.material, h = figure.template.size.h;
  const worn = material.onBeforeCompile;
  const to = {
    smileLip: { value: new THREE.Vector4(face.mid * h, face.lip * h, face.wide * h, face.front * h) },
    smileCheek: { value: new THREE.Vector4(face.cheek[0] * h, face.cheek[1] * h, face.cheek[2] * h, face.cheek[3]) },
    smileLips: { value: new THREE.Color(face.lips) },
    smileAt: { value: face.pulls.map(([x, y, r]) => new THREE.Vector3(x * h, y * h, r * h)) },
    smileBy: { value: face.pulls.map(([, , , out, up]) => new THREE.Vector2(out * h, up * h)) },
  };
  material.onBeforeCompile = (shader, renderer) => {
    worn?.call(material, shader, renderer);
    Object.assign(shader.uniforms, to);
    shader.vertexShader = `varying vec3 vSmileAt;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vSmileAt = position;'
    );
    shader.fragmentShader = `
      uniform vec4 smileLip;
      uniform vec4 smileCheek;
      uniform vec3 smileLips;
      uniform vec3 smileAt[4];
      uniform vec2 smileBy[4];
      varying vec3 vSmileAt;
      // 1 between two heights, 0 outside them, soft at both.
      float smileBand(float low, float high, float y, float soft) {
        return smoothstep(low - soft, low + soft, y) * (1.0 - smoothstep(high - soft, high + soft, y));
      }
      ${shader.fragmentShader}`
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
        vec2 smileUv = vMapUv;
        #if __VERSION__ >= 300
        {
          // Which way each pull moves this point of skin, on the figure at rest: mirrored on the two halves of the face.
          vec2 here = vec2(abs(vSmileAt.x - smileLip.x), vSmileAt.y), by = vec2(0.0);
          for (int i = 0; i < 4; i += 1) {
            vec2 off = (here - smileAt[i].xy) / smileAt[i].z;
            float near = 1.0 - min(dot(off, off), 1.0);
            by += smileBy[i] * near * near;
          }
          by.x *= vSmileAt.x < smileLip.x ? -1.0 : 1.0;
          // The picture is looked up where the point came from. How the picture lies on the skin just here is in how both change across the screen.
          vec2 px = dFdx(vSmileAt.xy), py = dFdy(vSmileAt.xy);
          float det = px.x * py.y - py.x * px.y;
          if (vSmileAt.z >= smileLip.w && abs(det) > 1e-10) {
            vec2 from = -by / det;
            smileUv += clamp((py.y * from.x - py.x * from.y) * dFdx(vMapUv) + (px.x * from.y - px.y * from.x) * dFdy(vMapUv), -0.03, 0.03);
          }
        }
        #endif
        #define vMapUv smileUv
      #endif
      #include <map_fragment>
      #ifdef USE_MAP
        #undef vMapUv
      #endif`
      )
      .replace(
        '#include <color_fragment>',
        `{
        float face = step(smileLip.w, vSmileAt.z);
        vec2 m = (vSmileAt.xy - smileLip.xy) / smileLip.z;
        #if __VERSION__ >= 300
          float soft = clamp(fwidth(m.y) * 0.7, 0.04, 0.3);
        #else
          float soft = 0.08;
        #endif
        // A warm cheek each side.
        vec2 c = vec2(abs(vSmileAt.x - smileLip.x) - smileCheek.x, vSmileAt.y - smileCheek.y) / smileCheek.z;
        float blush = (1.0 - smoothstep(0.2, 1.0, length(c))) * smileCheek.w * face;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.12, 0.62, 0.6) + vec3(0.05, 0.0, 0.0), blush);
        // The lips: a line that is lifted at its corners, a thin lip over it, and a full one under it that is deep in the middle. Between them the teeth, and a little dark under those.
        float x2 = min(m.x * m.x, 1.0), deep = pow(1.0 - x2, 0.7), top = 0.26 * x2;
        float ends = 1.0 - smoothstep(1.0 - soft, 1.0, abs(m.x));
        float lips = smileBand(0.26 - 0.94 * deep, top + 0.2 * sqrt(1.0 - x2), m.y, soft) * ends;
        float mouth = smileBand(0.26 - 0.66 * deep, top, m.y, soft * 0.6) * ends;
        // Teeth are not white paint: a warm white, no lighter than the lightest skin, with a faint line between one and the next.
        float between = abs(fract(m.x * 3.5 + 0.5) - 0.5) / 3.5;
        vec3 teeth = vec3(0.5, 0.48, 0.43) * (1.0 - 0.16 * (1.0 - smoothstep(0.0, 0.02 + soft * 0.4, between)));
        vec3 inside = mix(vec3(0.15, 0.025, 0.03), teeth, smoothstep(top - 0.3 - soft * 0.6, top - 0.3 + soft * 0.6, m.y));
        // The lower lip catches a little light in its middle.
        vec3 lip = smileLips * (1.0 + 0.3 * (1.0 - smoothstep(0.0, 0.5, length(vec2(m.x, (m.y + 0.52) * 3.0)))));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(lip, inside, mouth), lips * face);
      }
      #include <color_fragment>`
      );
  };
  material.customProgramCacheKey = () => 'worn-smile';
  material.needsUpdate = true;
}

/** Who is in the school: the two friends, four more of the class, and the teacher. */
const CAST = {
  girl: { kind: 'girl', height: 1.14, tone: 0, own: {}, wear: { pinafore: null, frock: '#d6557f', trim: '#f6efe2', hair: 'bunches', ribbon: '#3f7fc0' }, seed: 1.3 },
  boy: { kind: 'boy', height: 1.17, tone: 2, own: {}, wear: { shirt: '#f2c14e', shorts: '#3f5f8a' }, seed: 4.1 },
  k1: { kind: 'girl', height: 1.1, tone: 3, own: { top: '#3aa99f', bottom: '#2c8794' }, wear: { pinafore: null, frock: '#2f9c95', hair: 'plaits' }, seed: 7.7 },
  k2: { kind: 'boy', height: 1.12, tone: 1, own: { top: '#ef7f55', bottom: '#5f76b0' }, wear: { shirt: '#e8684a', shorts: '#27335c' }, seed: 2.6 },
  k3: { kind: 'girl', height: 1.08, tone: 4, own: { top: '#a78be0', bottom: '#7d69c6' }, wear: { pinafore: null, frock: '#8f77d4' }, seed: 5.9 },
  k4: { kind: 'girl', height: 1.09, tone: 2, own: { top: '#f29a3f', bottom: '#e07a2c' }, wear: { pinafore: null, frock: '#ee8a34', hair: 'plaits' }, seed: 3.4 },
  didi: { kind: 'woman', height: 1.55, own: {}, skin: '#a87048', seed: 2.2 },
};

AFRAME.registerComponent('schoolsets', {
  schema: {
    /** Which set each step is told on, in the order of the steps. */
    steps: { type: 'array', default: ['front', 'front', 'yard', 'door', 'class', 'board', 'front'] },
    /** Where the child's eyes are, in the stand's own metres: the people look there. */
    eye: { type: 'vec3', default: { x: 0, y: 0.8, z: 3.9 } },
    /** The board each set's name is written on: the set, then the middle of its foot (x y z), how wide and how tall, and 1 if it stands on posts. Seven to a board. */
    boards: { type: 'array', default: [] },
  },

  init() {
    this.root = new THREE.Group();
    this.eye = this.data.eye;
    this.steps = this.data.steps;
    this.cast = null;
    this.figures = [];
    this.shown = null;

    this.root.add(made(standParts()));
    this.sets = {};
    for (const name of new Set(this.steps)) {
      const set = SETS[name]?.(this);
      if (!set) continue;
      set.group = new THREE.Group();
      set.group.add(set.things, set.still);
      set.group.visible = false;
      this.root.add(set.group);
      this.sets[name] = set;
    }
    const boards = this.data.boards;
    // A name's board is there from the first: its letters are the lesson's, and are not to hang in the air while the set comes up.
    for (let i = 0; i + 6 < boards.length; i += 7) this.sets[boards[i]]?.still.add(nameBoard(boards.slice(i + 1, i + 7).map(Number)));
    this.el.setObject3D('life', this.root);

    fetchModels(this.el.sceneEl, ['girl', 'boy', 'woman']).then((models) => {
      if (this.left) return;
      this.cast = {};
      this.figures = [];
      for (const [name, who] of Object.entries(CAST)) {
        const figure = person(models, who, true);
        smiles(figure);
        figure.seed = who.seed;
        figure.kind = who.kind;
        figure.gait = gaitOf(figure, { bounce: who.kind === 'woman' ? 0.3 : 0.6 });
        figure.run = gaitOf(figure, { stride: figure.size.hipY * 1.25, bounce: 0.9 });
        figure.mesh.visible = false;
        this.root.add(figure.mesh);
        this.cast[name] = figure;
        this.figures.push(figure);
      }
      // Said again, so the shadows are set on those who have just arrived.
      this.el.setObject3D('life', this.root);
    });
  },

  tick() {
    const step = stepNumber(), t = stepSeconds();
    const name = this.steps[Math.min(this.steps.length, Math.max(1, step)) - 1];
    if (name !== this.shown) {
      this.sets[this.shown]?.leave?.(this.cast);
      for (const key of Object.keys(this.sets)) this.sets[key].group.visible = key === name;
      this.shown = name;
    }
    const set = this.sets[name];
    if (!set) return;
    // A set comes up out of the stand as a page of a pop-up book opens: unless the step before was told on it too.
    const fresh = step < 2 || this.steps[step - 2] !== name;
    set.things.scale.y = fresh ? Math.max(0.02, smooth(t / 0.55) * (1 + 0.06 * Math.sin(clamp01(t / 0.75) * Math.PI))) : 1;
    set.act(t, step, this.cast);
    // And whoever is in it comes up with it.
    const up = fresh ? Math.max(0.02, smooth((t - 0.12) / 0.5)) : 1;
    for (const figure of this.figures) figure.mesh.scale.setScalar(up);
  },

  remove() {
    this.left = true;
    for (const figure of this.figures) figure.free?.();
    const shared = flatMaterial();
    this.root.traverse((object) => {
      if (object.isSkinnedMesh) return;
      if (object.isSprite) { object.material.dispose(); return; }
      if (!object.isMesh) return;
      object.geometry.dispose();
      if (object.material !== shared && object.material !== plain) { object.material.map?.dispose?.(); object.material.dispose(); }
    });
    glowMap = dayMap = heartMap = flagMap = null;
    plain = null;
    this.el.removeObject3D('life');
  },
});
