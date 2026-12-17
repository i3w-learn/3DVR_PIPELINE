/**
 * The home the good habits lesson is taught in: a washroom, and the room one
 * comes out of it to, with a table by the window and the door to the garden.
 *
 * A habit is not a thing, it is something somebody does every day in a place
 * they know. So the lesson is not a toothbrush on a stand. It is a morning
 * in a home, and each habit is done where it is done: teeth, hands, bath and
 * hair in the washroom, fruit and milk at the table, and the greeting at the
 * door. This file is the two places (`room`: `wash` or `home`). Who is in
 * them, and what she does, is habitlife.js. Where everything stands is
 * `washPlan` and `roomPlan` (habit-plan.js), which the lesson's own tool
 * reads too.
 *
 * ## The mirror is a hole
 *
 * A headset cannot afford a real mirror: that is the whole room drawn a
 * second time, every frame, for each eye. So the mirror here is a window.
 * The wall has a hole in it the shape of the glass, and behind the wall
 * stands the room a mirror would show: the washroom's own meshes hung up a
 * second time, the other way round, and (from habitlife.js) a second child
 * who does everything the first one does. Seen through the frame, that is a
 * reflection, and it costs a few more things to draw and nothing else. It is
 * also right in both eyes of a headset, because the second room really is
 * that far away.
 *
 * ## What it is made of
 *
 * The washroom's walls are one painted strip of glazed tiles, laid along
 * every wall by its length in metres, so a line of grout runs on round the
 * hole for the mirror and round the corners. The bowl and the toilet are
 * glazed and the taps are chrome, so each of those is its own small mesh that
 * can shine; everything else small is plain colour baked into one mesh. The
 * walls of the other room wear the plaster every built thing in the app wears.
 * The window, the door, the table and the rug are models, stood in the
 * place's own file.
 *
 * None of the rooms' walls throws a shadow. The sun is let in through the
 * roof, as a photographer's light is, so the child and the furniture throw
 * clear shadows across the floor and the room is not a dark box. The corners
 * are darkened by hand instead (`shade`), which is what makes it a room.
 */

import { textured } from './anganwadi.js';
import { roomPlan, washPlan } from './habit-plan.js';
import { builtMaterial } from './merge-boxes.js';
import { direct, mergeParts, place, rod } from './terrain.js';

const CEILING = '#f6f3ec', STONE = '#f1ede2', CUPBOARD = '#b77c46', PANEL = '#cf9560', SKIRT = '#7a4c2a';
const WHITE = '#fbfbf8', STEEL = '#ffffff';

export const box = (w, h, d, x, y, z, color, turn = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turn), color });
/** A box from its two opposite corners. */
export const block = (x0, x1, y0, y1, z0, z1, color) => box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, color);
/** A round thing standing on its end: its two radii, how tall, and its middle. */
export const drum = (top, foot, h, x, y, z, color, turn = {}, sides = 16) => ({ geometry: new THREE.CylinderGeometry(top, foot, h, sides), matrix: place(x, y, z, turn), color });
/** A thing turned like a pot, from its outline (`radius, height` from the bottom up). */
export const pot = (outline, x, y, z, color, turn = {}, sides = 32) => ({ geometry: new THREE.LatheGeometry(outline.map(([r, h]) => new THREE.Vector2(r, h)), sides), matrix: place(x, y, z, turn), color });

/* ---------------------------------------------------------------- paint -- */

/** The same answer for the same tile every time, from 0 to 1. */
const whim = (a, b) => {
  const n = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return n - Math.floor(n);
};

/** A picture painted once, in the browser, to be laid on something. */
export function painted(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  paint(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/** The strip of wall tiles: this many along before it comes round again, and this many from the floor to the ceiling. */
const ALONG = 8, UP = 12;
/** Which row (counted up from the floor) is the band of fish. */
const FISH = 6;

/**
 * The washroom's wall: pale sea-green tiles to the height of a child's
 * chest, a band of little fish above them, and white from there up.
 */
function paintTiles(c) {
  const CELL = 96;
  for (let row = 0; row < UP; row += 1) {
    for (let col = 0; col < ALONG; col += 1) {
      const x = col * CELL, y = (UP - 1 - row) * CELL, odd = whim(row, col);
      c.fillStyle = row === FISH ? '#2aa5a8' : row < FISH ? (odd > 0.75 ? '#a5ddd8' : odd > 0.35 ? '#b7e5e0' : '#c3eae6') : odd > 0.8 ? '#eaf7f6' : '#f7fcfb';
      c.fillRect(x, y, CELL, CELL);
      if (row === FISH) {
        // A fish on every other tile, two bubbles on the one between.
        const cx = x + CELL / 2, cy = y + CELL / 2, way = (col >> 1) % 2 ? -1 : 1;
        if (col % 2 === 0) {
          c.fillStyle = (col >> 1) % 2 ? '#ffd23c' : '#ff8a3c';
          c.beginPath(); c.ellipse(cx + way * 5, cy, 25, 16, 0, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.moveTo(cx - way * 14, cy); c.lineTo(cx - way * 35, cy - 16); c.lineTo(cx - way * 35, cy + 16); c.fill();
          c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillRect(cx + way * 2 - 3, cy - 14, 6, 28);
          c.fillStyle = '#ffffff'; c.beginPath(); c.arc(cx + way * 18, cy - 4, 6, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#1d2b33'; c.beginPath(); c.arc(cx + way * 19, cy - 4, 3, 0, Math.PI * 2); c.fill();
        } else {
          c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 4;
          for (const [dx, dy, r] of [[-10, 12, 12], [13, -12, 8]]) { c.beginPath(); c.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); c.stroke(); }
        }
      }
      // The glaze: light at one corner of each tile, a little dull at the other.
      const glaze = c.createLinearGradient(x, y, x + CELL, y + CELL);
      glaze.addColorStop(0, 'rgba(255,255,255,0.42)'); glaze.addColorStop(0.42, 'rgba(255,255,255,0)'); glaze.addColorStop(1, 'rgba(0,50,60,0.1)');
      c.fillStyle = glaze; c.fillRect(x, y, CELL, CELL);
    }
  }
  // The grout, and a thread of light along the lower edge of it: the tiles stand a little proud.
  const lines = (color, wide, off) => {
    c.strokeStyle = color; c.lineWidth = wide;
    for (let i = 0; i <= ALONG; i += 1) { c.beginPath(); c.moveTo(i * CELL + off, 0); c.lineTo(i * CELL + off, UP * CELL); c.stroke(); }
    for (let i = 0; i <= UP; i += 1) { c.beginPath(); c.moveTo(0, i * CELL + off); c.lineTo(ALONG * CELL, i * CELL + off); c.stroke(); }
  };
  lines('#93b5b4', 4, 0);
  lines('rgba(255,255,255,0.85)', 2, 3);
}

/** The washroom's floor: small tiles, white and two blues, four by four before it comes round again. */
function paintWashFloor(c) {
  const CELL = 64;
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      c.fillStyle = (row + col) % 2 ? '#eef6f8' : whim(row + 7, col) > 0.5 ? '#6fb9d6' : '#86c8de';
      c.fillRect(col * CELL, row * CELL, CELL, CELL);
    }
  }
  c.strokeStyle = '#c6d6da'; c.lineWidth = 3;
  for (let i = 0; i <= 4; i += 1) {
    c.beginPath(); c.moveTo(i * CELL, 0); c.lineTo(i * CELL, 256); c.stroke();
    c.beginPath(); c.moveTo(0, i * CELL); c.lineTo(256, i * CELL); c.stroke();
  }
}

/** The other room's floor: big, pale and speckled, as the stone floor of a house is. */
function paintStoneFloor(c) {
  const size = 256, half = size / 2;
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 2; col += 1) {
      c.fillStyle = (row + col) % 2 ? '#e3d3b4' : '#dccaa8';
      c.fillRect(col * half, row * half, half, half);
    }
  }
  // The chips of stone in it.
  for (let i = 0; i < 520; i += 1) {
    const tone = whim(i, 3);
    c.fillStyle = tone > 0.66 ? 'rgba(255,255,255,0.3)' : tone > 0.33 ? 'rgba(120,96,70,0.2)' : 'rgba(170,120,90,0.2)';
    c.fillRect(whim(i, 1) * size, whim(i, 2) * size, 2 + tone * 3, 2 + whim(i, 4) * 3);
  }
  c.strokeStyle = '#b9a785'; c.lineWidth = 3;
  for (const at of [0, half, size]) {
    c.beginPath(); c.moveTo(at, 0); c.lineTo(at, size); c.stroke();
    c.beginPath(); c.moveTo(0, at); c.lineTo(size, at); c.stroke();
  }
}

/** A child's drawing in a frame: the sun, a house, a tree. */
function paintDrawing(c) {
  const x = 0, y = 0, w = 448, h = 336;
  c.fillStyle = '#7a4f2c'; c.fillRect(x, y, w, h);
  c.fillStyle = '#fffdf4'; c.fillRect(x + 22, y + 22, w - 44, h - 44);
  c.save(); c.beginPath(); c.rect(x + 22, y + 22, w - 44, h - 44); c.clip();
  c.fillStyle = '#bfe4f2'; c.fillRect(x, y, w, h * 0.68);
  c.fillStyle = '#7cc46a'; c.fillRect(x, y + h * 0.68, w, h);
  c.fillStyle = '#f5c93c'; c.beginPath(); c.arc(x + 96, y + 92, 34, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#f5b83c'; c.lineWidth = 6;
  for (let i = 0; i < 10; i += 1) {
    const a = (i * Math.PI) / 5;
    c.beginPath(); c.moveTo(x + 96 + Math.cos(a) * 44, y + 92 + Math.sin(a) * 44); c.lineTo(x + 96 + Math.cos(a) * 60, y + 92 + Math.sin(a) * 60); c.stroke();
  }
  c.fillStyle = '#f08a5c'; c.fillRect(x + 190, y + 150, 120, 90);
  c.fillStyle = '#c8323f'; c.beginPath(); c.moveTo(x + 174, y + 152); c.lineTo(x + 250, y + 92); c.lineTo(x + 326, y + 152); c.fill();
  c.fillStyle = '#6a4a2c'; c.fillRect(x + 236, y + 190, 30, 50);
  c.fillStyle = '#6a4a2c'; c.fillRect(x + 360, y + 170, 14, 70);
  c.fillStyle = '#3f9a4b'; c.beginPath(); c.arc(x + 367, y + 150, 38, 0, Math.PI * 2); c.fill();
  c.restore();
}

/** Every painted skin, made the first time it is wanted and then kept. */
const skins = {};
const skin = (name, width, height, paint, rest) => (skins[name] ??= new THREE.MeshStandardMaterial({ map: painted(width, height, paint), metalness: 0, ...rest }));
const tileMaterial = () => skin('tiles', 768, 1152, paintTiles, { roughness: 0.2, side: THREE.DoubleSide });
const washFloorMaterial = () => skin('washFloor', 256, 256, paintWashFloor, { roughness: 0.28 });
const stoneFloorMaterial = () => skin('stoneFloor', 256, 256, paintStoneFloor, { roughness: 0.55 });
const drawingMaterial = () => skin('drawing', 448, 336, paintDrawing, { roughness: 0.7 });

/**
 * Flat pieces, as one mesh. Each is `[a, b, low, high, face]`: it stands on
 * the line from `a` to `b` (`x z` on the floor), from `low` to `high`, facing
 * `face` (`x z`). The picture is laid by the metre: `wide` metres of it go
 * along the wall and `tall` up it, counted from `from` (the floor), so pieces
 * of one wall join.
 */
function pieces(list, material, wide, tall, from = 0) {
  const position = [], normal = [], uv = [];
  for (const [a, b, low, high, face] of list) {
    const along = (p) => (Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? p[0] : p[1]) / wide;
    const corners = [[a, low], [b, low], [b, high], [a, low], [b, high], [a, high]];
    // Wound so its front is the way it faces.
    const front = (b[0] - a[0]) * face[1] - (b[1] - a[1]) * face[0] > 0;
    for (const [p, y] of front ? corners : corners.reverse()) {
      position.push(p[0], y, p[1]);
      normal.push(face[0], 0, face[1]);
      uv.push(along(p), (y - from) / tall);
    }
  }
  return new THREE.Mesh(laid(position, normal, uv), material);
}

export function laid(position, normal, uv) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return geometry;
}

/** One flat floor from corner to corner; its picture is `wide` metres across. */
export function floorOf(x0, x1, z0, z1, y, wide, material) {
  const at = [[x0, z1], [x1, z1], [x1, z0], [x0, z1], [x1, z0], [x0, z0]];
  return new THREE.Mesh(laid(at.flatMap(([x, z]) => [x, y, z]), at.flatMap(() => [0, 1, 0]), at.flatMap(([x, z]) => [x / wide, -z / wide])), material);
}

/**
 * The ceiling. The sun never reaches it and the light off the floor is not
 * worked out, so left to itself it is a grey lid on the room. It is given a
 * little light of its own instead, as a white ceiling has in a bright room.
 */
let overhead = null;
export const ceilingMaterial = () => (overhead ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, emissive: '#f6f3ec', emissiveIntensity: 0.5 }));

/** Glazed white, for the bowl and the toilet; and chrome, for the taps. Each made once. */
let glazed = null, chromed = null;
const glazeMaterial = () => (glazed ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.14, metalness: 0, side: THREE.DoubleSide }));
export const chromeMaterial = () => (chromed ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 1 }));

/* ---------------------------------------------------------------- shade -- */

/**
 * The dark a real room has where two of its faces meet: along the foot of
 * every wall, up each corner and under the ceiling. One see-through mesh of
 * black that is strong at the edge and nothing a pace away from it.
 */
let shading = null;
export function shade(bands) {
  const position = [], colour = [], index = [];
  for (const [a, b, into, wide, strong] of bands) {
    const first = position.length / 3;
    // Three lines along the edge: at it, a third of the way out, and where the dark ends.
    for (const [far, much] of [[0, strong], [0.34, strong * 0.36], [1, 0]]) {
      for (const p of [a, b]) {
        position.push(p[0] + into[0] * wide * far, p[1] + into[1] * wide * far, p[2] + into[2] * wide * far);
        colour.push(0, 0, 0, much);
      }
    }
    index.push(first, first + 1, first + 3, first, first + 3, first + 2, first + 2, first + 3, first + 5, first + 2, first + 5, first + 4);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 4));
  geometry.setIndex(index);
  shading ??= new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const mesh = new THREE.Mesh(geometry, shading);
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.renderOrder = 1;
  return mesh;
}

/* ---------------------------------------------------------------- rooms -- */

/** A curtain: cloth hanging in folds from `top` to `foot`. */
function curtain(x0, x1, top, foot, z, color) {
  const wide = x1 - x0, tall = top - foot;
  const geometry = new THREE.PlaneGeometry(wide, tall, 14, 1);
  const at = geometry.getAttribute('position');
  for (let i = 0; i < at.count; i += 1) at.setZ(i, 0.022 * Math.sin((at.getX(i) / wide) * Math.PI * 7));
  geometry.computeVertexNormals();
  return { geometry, matrix: place((x0 + x1) / 2, (top + foot) / 2, z), color, shade: [0.86, 1] };
}

/** The dark along the foot and the top of a room's walls and up its corners. */
export function corners({ left: L, right: R, back: B, front: F, high: H, floor }, sides = [[L, 1], [R, -1]]) {
  const y = floor + 0.004, off = 0.011, bands = [];
  bands.push([[L, y, B], [R, y, B], [0, 0, 1], 0.6, 0.34], [[L, y, F], [R, y, F], [0, 0, -1], 0.6, 0.3]);
  bands.push([[L, H, B + off], [R, H, B + off], [0, -1, 0], 0.4, 0.16], [[L, H, F - off], [R, H, F - off], [0, -1, 0], 0.4, 0.16]);
  for (const [x, into] of sides) {
    bands.push([[x, y, B], [x, y, F], [into, 0, 0], 0.6, 0.34]);
    bands.push([[x + into * 0.001, floor, B + off], [x + into * 0.001, H, B + off], [into, 0, 0], 0.55, 0.22]);
    bands.push([[x + into * off, floor, B], [x + into * off, H, B], [0, 0, 1], 0.55, 0.22]);
    bands.push([[x + into * off, floor, F], [x + into * off, H, F], [0, 0, -1], 0.55, 0.2]);
    bands.push([[x + into * off, H, B], [x + into * off, H, F], [0, -1, 0], 0.4, 0.16]);
  }
  return bands;
}

/** What each room is made of: `parts` is the plain-coloured things, and the rest are meshes of their own. */
const ROOMS = {
  /* -------------------------------------------------------- the washroom -- */
  wash() {
    const { room, tile, counter, bowl, tap, mirror, things, shower, toilet, mat, shelf, bucket } = washPlan();
    const { left: L, right: R, back: B, front: F, high: H, floor } = room;
    const parts = [], glaze = [], chrome = [];
    const add = (...a) => parts.push(block(...a));
    const thin = 0.03;

    /* The walls: tiles and nothing else. The left one has the hole for the mirror in it, and is on its own because the mirror does not show it. */
    const left = (z0, z1, y0, y1) => [[L, z1], [L, z0], y0, y1, [1, 0]];
    const own = [
      left(B, mirror.from, floor, H), left(mirror.to, F, floor, H),
      left(mirror.from, mirror.to, floor, mirror.low), left(mirror.from, mirror.to, mirror.high, H),
    ];
    const { from: wallFrom, z: wallZ, thick, high: wallHigh } = shower.wall;
    const front = wallZ + thick / 2, behind = wallZ - thick / 2, capped = floor + wallHigh;
    const walls = [
      [[L, B], [R, B], floor, H, [0, 1]],
      [[R, B], [R, F], floor, H, [-1, 0]],
      [[L, F], [R, F], floor, H, [0, -1]],
      // The low wall of the shower, both its faces and its end.
      [[wallFrom, front], [R, front], floor, capped, [0, 1]],
      [[wallFrom, behind], [R, behind], floor, capped, [0, -1]],
      [[wallFrom, behind], [wallFrom, front], floor, capped, [-1, 0]],
    ];
    add(wallFrom - 0.015, R, capped, capped + 0.03, behind - 0.015, front + 0.015, STONE);

    /* The wash counter: a stone top with a hole for the bowl, on a wooden cupboard. */
    const out = L + counter.deep, top = counter.top, under = top - 0.05, gap = 0.1;
    add(L, out + 0.015, under, top, counter.from, bowl.z - gap, STONE);
    add(L, out + 0.015, under, top, bowl.z + gap, counter.to, STONE);
    add(L, bowl.x - gap, under, top, bowl.z - gap, bowl.z + gap, STONE);
    add(bowl.x + gap, out + 0.015, under, top, bowl.z - gap, bowl.z + gap, STONE);
    add(L, out - 0.03, floor + 0.08, under, counter.from + 0.015, counter.to - 0.015, CUPBOARD);
    add(L, out - 0.08, floor, floor + 0.08, counter.from + 0.03, counter.to - 0.03, '#4a3524');
    const doors = 4, each = (counter.to - counter.from - 0.06) / doors;
    for (let i = 0; i < doors; i += 1) {
      const z0 = counter.from + 0.03 + i * each;
      add(out - 0.03, out - 0.016, floor + 0.11, under - 0.03, z0 + 0.012, z0 + each - 0.012, PANEL);
      chrome.push({ geometry: new THREE.SphereGeometry(0.014, 10, 8), matrix: place(out - 0.008, under - 0.1, i % 2 ? z0 + 0.05 : z0 + each - 0.05), color: STEEL });
    }

    // The bowl: its floor, its side, its rim, and down to the stone.
    glaze.push(pot([[0.0005, bowl.floor], [0.05, bowl.floor + 0.003], [0.105, bowl.floor + 0.022], [0.14, bowl.rim - 0.03], [0.152, bowl.rim - 0.005], [0.158, bowl.rim], [bowl.r, bowl.rim - 0.002], [bowl.r + 0.003, bowl.rim - 0.02], [bowl.r + 0.001, top]], bowl.x, 0, bowl.z, WHITE));
    chrome.push(drum(0.016, 0.016, 0.004, bowl.x, bowl.floor + 0.004, bowl.z, STEEL, {}, 12));

    // The tap: a tall neck that bends over the bowl, so the water has a long way to fall and is seen falling.
    const [mx, my, mz] = tap.mouth;
    const v = (x, y, z) => new THREE.Vector3(x, y, z);
    const pipe = (points, r, steps = 28) => ({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), steps, r, 10), color: STEEL });
    chrome.push(pipe([
      v(tap.x, top + 0.02, tap.z), v(tap.x, tap.high - 0.1, tap.z), v(tap.x + 0.025, tap.high - 0.025, tap.z),
      v((tap.x + mx) / 2 + 0.01, tap.high, tap.z), v(mx - 0.012, tap.high - 0.03, tap.z), v(mx, my, mz),
    ], 0.014));
    chrome.push(drum(0.026, 0.03, 0.034, tap.x, top + 0.017, tap.z, STEEL, {}, 14), drum(0.018, 0.018, 0.02, mx, my + 0.008, mz, STEEL, {}, 12));
    chrome.push(rod([tap.x, top + 0.045, tap.z + 0.02], [tap.x + 0.015, top + 0.08, tap.z + 0.09], 0.009, STEEL, 8));
    parts.push({ geometry: new THREE.SphereGeometry(0.014, 10, 8), matrix: place(tap.x + 0.016, top + 0.083, tap.z + 0.095), color: '#2f7de0' });

    // What stands on the counter: a cup with a toothbrush, the paste beside it, and the soap dish.
    const [cupX, cupZ] = things.cup, [dishX, dishZ] = things.dish;
    parts.push(drum(0.036, 0.03, 0.085, cupX, top + 0.0425, cupZ, '#ff7a59', {}, 14));
    parts.push(rod([cupX - 0.008, top + 0.02, cupZ - 0.012], [cupX - 0.03, top + 0.165, cupZ - 0.04], 0.006, '#2f7de0', 6));
    parts.push(box(0.012, 0.02, 0.026, cupX - 0.032, top + 0.172, cupZ - 0.043, '#ffffff'));
    parts.push(box(0.04, 0.03, 0.13, cupX + 0.07, top + 0.015, cupZ - 0.04, '#f4f4f0', { ry: 0.35 }));
    parts.push(box(0.03, 0.03, 0.022, cupX + 0.094, top + 0.015, cupZ + 0.024, '#d42a20', { ry: 0.35 }));
    parts.push(box(0.085, 0.012, 0.12, dishX, top + 0.006, dishZ, '#f7fbfb'));

    /* The mirror's frame, round the hole in the wall. */
    const lip = 0.012, rim = 0.04, WOOD = '#8a5a34';
    add(L - thin, L + 0.02, mirror.high - lip, mirror.high + rim, mirror.from - rim, mirror.to + rim, WOOD);
    add(L - thin, L + 0.02, mirror.low - rim, mirror.low + lip, mirror.from - rim, mirror.to + rim, WOOD);
    add(L - thin, L + 0.02, mirror.low, mirror.high, mirror.from - rim, mirror.from + lip, WOOD);
    add(L - thin, L + 0.02, mirror.low, mirror.high, mirror.to - lip, mirror.to + rim, WOOD);

    /* The shower: a pipe up the back wall, an arm out over her, a wide rose, two taps, and a drain in the floor. */
    const { x: sx, z: sz, head } = shower;
    chrome.push(pipe([v(sx, 1, B + 0.03), v(sx, 1.6, B + 0.03), v(sx, head + 0.06, B + 0.03), v(sx, head + 0.12, B + 0.1), v(sx, head + 0.11, sz - 0.08), v(sx, head + 0.03, sz)], 0.013, 36));
    chrome.push(drum(0.04, 0.115, 0.045, sx, head + 0.012, sz, STEEL, {}, 24));
    parts.push(drum(0.108, 0.108, 0.006, sx, head - 0.013, sz, '#5d6a72', {}, 24));
    for (const [side, color] of [[-1, '#e0453a'], [1, '#2f7de0']]) {
      chrome.push(drum(0.03, 0.034, 0.05, sx + side * 0.14, 1.02, B + 0.028, STEEL, { rx: Math.PI / 2 }));
      parts.push(drum(0.014, 0.014, 0.008, sx + side * 0.14, 1.02, B + 0.057, color, { rx: Math.PI / 2 }, 12));
    }
    chrome.push(rod([sx - 0.14, 1.02, B + 0.02], [sx + 0.14, 1.02, B + 0.02], 0.012, STEEL, 8));
    chrome.push(drum(0.05, 0.05, 0.004, sx, floor + 0.004, sz, '#c9d2d6'));

    /* The toilet, its back to the right-hand wall: foot, bowl, seat, lid standing open, and the tank with its button. */
    const tx = toilet.x - 0.42, tz = toilet.z;
    glaze.push(pot([[0.12, 0], [0.125, 0.02], [0.1, 0.1], [0.11, 0.2], [0.165, 0.32], [0.18, 0.37], [0.17, 0.385], [0.135, 0.375], [0.11, 0.3], [0.04, 0.22], [0.0005, 0.21]], tx, floor, tz, WHITE, { sx: 1.28 }));
    glaze.push({ geometry: new THREE.TorusGeometry(0.15, 0.028, 10, 32), matrix: place(tx, floor + 0.393, tz, { rx: Math.PI / 2, sx: 1.28, sz: 0.5 }), color: WHITE });
    glaze.push({ geometry: new THREE.CylinderGeometry(0.175, 0.175, 0.018, 28), matrix: place(toilet.x - 0.215, floor + 0.6, tz, { rz: Math.PI / 2 - 0.12, sx: 1.2 }), color: WHITE });
    glaze.push(block(toilet.x - 0.19, toilet.x - 0.01, floor + 0.36, floor + 0.74, tz - 0.2, tz + 0.2, WHITE));
    glaze.push(block(toilet.x - 0.2, toilet.x, floor + 0.74, floor + 0.765, tz - 0.21, tz + 0.21, '#ffffff'));
    glaze.push(block(toilet.x - 0.3, toilet.x - 0.12, floor, floor + 0.37, tz - 0.09, tz + 0.09, WHITE));
    chrome.push(drum(0.026, 0.026, 0.012, toilet.x - 0.1, floor + 0.77, tz, STEEL));
    // The roll of paper beside it.
    parts.push(drum(0.042, 0.042, 0.1, R - 0.07, 0.72, tz + 0.42, '#ffffff', { rx: Math.PI / 2 }));
    chrome.push(rod([R - 0.07, 0.72, tz + 0.35], [R - 0.07, 0.72, tz + 0.49], 0.008, STEEL, 8), rod([R - 0.07, 0.72, tz + 0.35], [R, 0.72, tz + 0.35], 0.008, STEEL, 8));

    /* Under the name: a shelf with rolled towels and bottles on it. */
    const sh = shelf.wide / 2, back = B + 0.01, edge = back + shelf.deep;
    for (const s of [-1, 1]) add(shelf.x + s * sh - 0.012, shelf.x + s * sh + 0.012, floor, floor + shelf.high, back, edge, PANEL);
    for (const y of [0.1, 0.43, shelf.high]) add(shelf.x - sh, shelf.x + sh, floor + y - 0.02, floor + y, back, edge, PANEL);
    const roll = (x, y, color) => {
      parts.push({ geometry: new THREE.CylinderGeometry(0.062, 0.062, shelf.deep * 0.92, 18), matrix: place(x, y, (back + edge) / 2 + 0.01, { rx: Math.PI / 2 }), color });
      parts.push({ geometry: new THREE.TorusGeometry(0.034, 0.006, 6, 18), matrix: place(x, y, edge + 0.002), color: '#ffffff' });
    };
    const low = floor + 0.43 + 0.062;
    roll(shelf.x - 0.2, low, '#ff8f70'); roll(shelf.x - 0.066, low, '#ffd166'); roll(shelf.x + 0.068, low, '#5fbf8f'); roll(shelf.x + 0.202, low, '#6fa8e8');
    roll(shelf.x - 0.134, low + 0.107, '#5fbf8f'); roll(shelf.x + 0.135, low + 0.107, '#ff8f70');
    const bottle = (x, y, r, h, color, cap) => {
      parts.push(drum(r * 0.86, r, h, x, y + h / 2, (back + edge) / 2, color, {}, 16), drum(r * 0.4, r * 0.4, h * 0.2, x, y + h * 1.1, (back + edge) / 2, cap, {}, 12));
    };
    const shelfTop = floor + shelf.high;
    bottle(shelf.x - 0.2, shelfTop, 0.035, 0.15, '#f2678a', '#ffffff');
    bottle(shelf.x - 0.1, shelfTop, 0.03, 0.18, '#3f9ad6', '#ffd166');
    bottle(shelf.x + 0.18, floor + 0.1, 0.045, 0.16, '#7ccf6a', '#ffffff');
    bottle(shelf.x - 0.17, floor + 0.1, 0.05, 0.14, '#ffb03a', '#ffffff');
    // A plant that likes the damp.
    parts.push(drum(0.055, 0.042, 0.08, shelf.x + 0.18, shelfTop + 0.04, (back + edge) / 2, '#ffffff', {}, 16));
    for (let i = 0; i < 9; i += 1) {
      const a = i * 2.4, lean = 0.35 + 0.4 * whim(i, 5);
      parts.push({ geometry: new THREE.ConeGeometry(0.016, 0.2 + 0.07 * whim(i, 8), 5), matrix: place(shelf.x + 0.18 + Math.cos(a) * 0.04, shelfTop + 0.16, (back + edge) / 2 + Math.sin(a) * 0.04, { rz: -Math.cos(a) * lean, rx: Math.sin(a) * lean }), color: i % 2 ? '#3f9a4b' : '#63b65a', shade: [0.75, 1.1] });
    }

    /* The bath bucket, with its mug hooked on the rim. */
    const { x: bx, z: bz } = bucket;
    parts.push(pot([[0.0005, 0.01], [0.1, 0.01], [0.105, 0], [0.145, 0.26], [0.155, 0.262], [0.155, 0.28], [0.138, 0.28], [0.1, 0.03]], bx, floor, bz, '#2f86dc', {}, 24));
    parts.push(drum(0.136, 0.136, 0.004, bx, floor + 0.235, bz, '#a9dcf5', {}, 24));
    parts.push(pot([[0.0005, 0], [0.045, 0], [0.056, 0.1], [0.05, 0.1], [0.04, 0.008]], bx + 0.1, floor + 0.245, bz + 0.1, '#f4557a', { rz: -0.3, rx: 0.25 }, 18));
    parts.push({ geometry: new THREE.TorusGeometry(0.032, 0.007, 6, 14, Math.PI), matrix: place(bx + 0.17, floor + 0.28, bz + 0.12, { rz: -Math.PI / 2 - 0.3 }), color: '#f4557a' });

    /* The bath mat: thick cotton with two pale stripes. */
    const { x: mx0, z: mz0, wide, deep, thick: pile } = mat;
    add(mx0 - wide / 2, mx0 + wide / 2, floor, floor + pile * 0.8, mz0 - deep / 2, mz0 + deep / 2, '#ff7f6b');
    for (const s of [-1, 1]) add(mx0 + s * wide * 0.36 - 0.03, mx0 + s * wide * 0.36 + 0.03, floor, floor + pile, mz0 - deep / 2 + 0.002, mz0 + deep / 2 - 0.002, '#ffe3da');

    const bands = corners(room);
    bands.push([[out - 0.03, floor + 0.004, counter.from], [out - 0.03, floor + 0.004, counter.to], [1, 0, 0], 0.4, 0.38]);
    bands.push([[wallFrom, floor + 0.004, front], [R, floor + 0.004, front], [0, 0, 1], 0.4, 0.34]);

    return {
      parts,
      meshes: {
        walls: pieces(walls, tileMaterial(), ALONG * tile, UP * tile, floor),
        mirrorwall: pieces(own, tileMaterial(), ALONG * tile, UP * tile, floor),
        floor: floorOf(L, R, B, F, floor, 0.6, washFloorMaterial()),
        ceiling: new THREE.Mesh(mergeParts([block(L, R, H, H + 0.1, B, F, CEILING)]), ceilingMaterial()),
        glaze: new THREE.Mesh(mergeParts(glaze), glazeMaterial()),
        chrome: new THREE.Mesh(mergeParts(chrome), chromeMaterial()),
        shade: shade(bands),
      },
      mirror,
      about: L,
    };
  },

  /* ------------------------------------------------------ the other room -- */
  home(data) {
    const { room, dado, window, door, table, rack } = roomPlan();
    const { left: L, right: R, back: B, front: F, high: H, floor } = room;
    const T = 0.2, parts = [], plaster = [], chrome = [];
    const add = (...a) => parts.push(block(...a));
    /** A piece of wall, in the two colours of the room: `data.dado` up to the line, `data.wall` above it. */
    const wall = (x0, x1, y0, y1, z0, z1) => {
      if (y0 < dado) plaster.push(block(x0, x1, y0, Math.min(dado, y1), z0, z1, data.dado));
      if (y1 > dado) plaster.push(block(x0, x1, Math.max(dado, y0), y1, z0, z1, data.wall));
    };

    /* The back wall has the door and the window in it. */
    wall(L - T, door.from, 0, H, B - T, B);
    wall(door.from, door.to, door.high, H, B - T, B);
    wall(door.to, window.from, 0, H, B - T, B);
    wall(window.from, window.to, 0, window.low, B - T, B);
    wall(window.from, window.to, window.high, H, B - T, B);
    wall(window.to, R + T, 0, H, B - T, B);
    wall(L - T, L, 0, H, B, F);
    wall(R, R + T, 0, H, B, F);
    wall(L - T, R + T, 0, H, F, F + T);

    // The line between the two colours, and the board along the foot of each wall.
    const round = (y0, y1, out, color) => {
      add(L, door.from, y0, y1, B, B + out, color);
      add(door.to, R, y0, y1, B, B + out, color);
      add(R - out, R, y0, y1, B, F, color);
      add(L, L + out, y0, y1, B, F, color);
      add(L, R, y0, y1, F - out, F, color);
    };
    round(floor, floor + 0.08, 0.014, SKIRT);
    round(dado - 0.02, dado + 0.02, 0.012, '#fffaf0');
    add(door.from - 0.15, door.to + 0.15, 0, floor, B - T - 0.6, B - T, '#cfc8ba');

    /* The window: a sill, a rail, and a curtain drawn back to each side. */
    add(window.from, window.to, window.low - 0.045, window.low, B - 0.02, B + 0.05, '#fffaf0');
    const hung = window.high + 0.14;
    chrome.push(rod([window.from - 0.28, hung, B + 0.08], [window.to + 0.28, hung, B + 0.08], 0.012, STEEL, 8));
    parts.push(curtain(window.from - 0.24, window.from + 0.08, hung, window.low - 0.3, B + 0.08, data.curtain));
    parts.push(curtain(window.to - 0.08, window.to + 0.24, hung, window.low - 0.3, B + 0.08, data.curtain));

    /* The seat behind the table: a small chair with a round back, and a cushion to bring her up to the table. */
    const { x, z, top } = table.seat, half = 0.17, WOOD = '#c98a4b';
    add(x - half, x + half, top - 0.07, top - 0.04, z - half, z + half, WOOD);
    add(x - half + 0.02, x + half - 0.02, top - 0.04, top, z - half + 0.02, z + half - 0.02, '#e8476a');
    for (const s of [-1, 1]) {
      parts.push(rod([x + s * (half - 0.02), floor, z + half - 0.02], [x + s * (half - 0.02), top - 0.06, z + half - 0.02], 0.015, WOOD, 8));
      parts.push(rod([x + s * (half - 0.02), floor, z - half + 0.02], [x + s * (half - 0.02), top + 0.34, z - half - 0.02], 0.015, WOOD, 8));
    }
    for (const y of [0.14, 0.25, 0.34]) add(x - half + 0.01, x + half - 0.01, top + y - 0.025, top + y + 0.025, z - half - 0.03, z - half - 0.012, WOOD);

    /* What is kept on the open shelf, from the bottom board up: a water pot and a basket; steel tins; books; brass and a plant; a ball and blocks. */
    const onto = (n, along) => [rack.x, rack.boards[n], rack.z + along];
    const BRASS = '#e2a93a', CLAY = '#b9572f';
    const jar = (n, along, outline, color, into = parts) => { const [jx, jy, jz] = onto(n, along); into.push(pot(outline, jx, jy, jz, color, {}, 22)); };
    jar(0, 0.17, [[0.0005, 0], [0.05, 0], [0.1, 0.06], [0.108, 0.11], [0.07, 0.17], [0.05, 0.185], [0.066, 0.21], [0.05, 0.21]], CLAY);
    parts.push(box(0.2, 0.15, 0.3, ...onto(0, -0.15).map((v, i) => (i === 1 ? v + 0.075 : v)), '#d9a75f'), box(0.212, 0.022, 0.312, ...onto(0, -0.15).map((v, i) => (i === 1 ? v + 0.15 : v)), '#b9813f'));
    for (const [along, r, tall] of [[-0.25, 0.062, 0.17], [-0.1, 0.056, 0.14], [0.04, 0.05, 0.11], [0.2, 0.07, 0.15]]) {
      jar(1, along, [[0.0005, 0], [r, 0], [r, tall], [r + 0.004, tall], [r + 0.004, tall + 0.022], [r * 0.5, tall + 0.03], [0.014, tall + 0.032], [0.014, tall + 0.048], [0.0005, tall + 0.05]], STEEL, chrome);
    }
    const spines = ['#d9483b', '#2f7fc9', '#f2b632', '#3f9a5b', '#8a4fb0', '#e8762c', '#2aa5a8', '#d4477c', '#4a66c8'];
    spines.forEach((color, i) => {
      const tall = 0.17 + 0.045 * whim(i, 2), wide = 0.026 + 0.014 * whim(i, 6);
      const [bx, by, bz] = onto(2, -0.28 + i * 0.044);
      parts.push(box(0.15, tall, wide, bx, by + tall / 2, bz, color), box(0.152, 0.012, wide + 0.001, bx + 0.0005, by + tall * 0.78, bz, '#fff3d0'));
    });
    const [gx, gy, gz] = onto(2, 0.2);
    parts.push({ geometry: new THREE.SphereGeometry(0.07, 18, 14), matrix: place(gx, gy + 0.07, gz), color: '#e8473f' }, { geometry: new THREE.TorusGeometry(0.069, 0.007, 8, 28), matrix: place(gx, gy + 0.07, gz, { rx: 0.5, ry: 0.6 }), color: '#ffffff' });
    jar(3, -0.2, [[0.0005, 0], [0.035, 0], [0.065, 0.045], [0.066, 0.075], [0.036, 0.12], [0.034, 0.13], [0.052, 0.15], [0.04, 0.148]], BRASS, chrome);
    jar(3, -0.02, [[0.0005, 0], [0.03, 0], [0.04, 0.1], [0.037, 0.1]], STEEL, chrome);
    jar(3, 0.09, [[0.0005, 0], [0.03, 0], [0.04, 0.1], [0.037, 0.1]], STEEL, chrome);
    jar(3, 0.25, [[0.0005, 0], [0.03, 0], [0.05, 0.03], [0.018, 0.06], [0.012, 0.14], [0.05, 0.17], [0.045, 0.175]], BRASS, chrome);
    for (const [along, up, color, ry] of [[-0.24, 0, '#f2b632', 0.2], [-0.14, 0, '#2f7fc9', -0.15], [-0.19, 0.085, '#d9483b', 0.4]]) {
      const [cx, cy, cz] = onto(4, along);
      parts.push(box(0.085, 0.085, 0.085, cx, cy + 0.0425 + up, cz, color, { ry }));
    }
    const [px, py, pz] = onto(4, 0.16);
    parts.push(drum(0.075, 0.055, 0.12, px, py + 0.06, pz, '#ffffff', {}, 18));
    for (let i = 0; i < 12; i += 1) {
      const turn = i * 2.4, lean = 0.45 + 0.75 * whim(i, 5);
      parts.push({ geometry: new THREE.ConeGeometry(0.022, 0.26 + 0.1 * whim(i, 8), 5), matrix: place(px + Math.cos(turn) * 0.07, py + 0.21, pz + Math.sin(turn) * 0.07, { rz: -Math.cos(turn) * lean, rx: Math.sin(turn) * lean }), color: i % 2 ? '#3f9a4b' : '#63b65a', shade: [0.7, 1.1] });
    }

    const drawings = [
      [[L + 0.012, -1.15], [L + 0.012, -1.87], 1.28, 1.82, [1, 0]],
      [[R - 0.012, -2.55], [R - 0.012, -1.83], 1.28, 1.82, [-1, 0]],
    ];
    return {
      parts,
      meshes: {
        walls: new THREE.Mesh(textured(plaster, 2.6), builtMaterial()),
        ceiling: new THREE.Mesh(mergeParts([block(L - T, R + T, H, H + 0.1, B - T, F + T, CEILING)]), ceilingMaterial()),
        floor: floorOf(L, R, B - T, F, floor, 0.9, stoneFloorMaterial()),
        chrome: new THREE.Mesh(mergeParts(chrome), chromeMaterial()),
        pictures: new THREE.Mesh(hungUp(drawings), drawingMaterial()),
        shade: shade(corners(room)),
      },
    };
  },
};

/** Framed drawings on a wall: each shows the whole picture, corner to corner. */
function hungUp(list) {
  const position = [], normal = [], uv = [];
  for (const [a, b, low, high, face] of list) {
    for (const [p, y, u, v] of [[a, low, 0, 0], [b, low, 1, 0], [b, high, 1, 1], [a, low, 0, 0], [b, high, 1, 1], [a, high, 0, 1]]) {
      position.push(p[0], y, p[1]); normal.push(face[0], 0, face[1]); uv.push(u, v);
    }
  }
  return laid(position, normal, uv);
}

/** The meshes that take no shadow, because nothing that throws one is ever near them. */
const UNSHADED = new Set(['ceiling', 'shade', 'glass']);
/** The meshes that throw one. Not the walls: the sun is let in through them. */
const THROWS = new Set(['glaze', 'chrome']);

AFRAME.registerComponent('habithome', {
  schema: {
    /** Which of the two rooms: `wash` or `home`. */
    room: { type: 'string', default: 'home', oneOf: ['wash', 'home'] },
    /** The other room's walls, above the line and below it, and its curtains. */
    wall: { type: 'color', default: '#fbe3a6' },
    dado: { type: 'color', default: '#5fb0a4' },
    curtain: { type: 'color', default: '#f08a35' },
  },

  ...direct,

  rebuild() {
    this.clear();
    this.made = ROOMS[this.data.room](this.data);
    // Makes `mesh`, the plain-coloured things, from `parts` below.
    direct.rebuild.call(this);

    const { meshes, mirror, about } = this.made;
    for (const [name, mesh] of Object.entries(meshes)) {
      if (!THROWS.has(name)) mesh.userData.castShadow = false;
      if (UNSHADED.has(name)) mesh.userData.receiveShadow = false;
      this.el.setObject3D(name, mesh);
    }
    if (!mirror) return;

    // The glass of the mirror: a breath of pale blue over the hole, so it is a mirror and not a window.
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(mirror.to - mirror.from, mirror.high - mirror.low),
      new THREE.MeshBasicMaterial({ color: '#d5ecf7', transparent: true, opacity: 0.12, depthWrite: false })
    );
    glass.position.set(about - 0.008, (mirror.low + mirror.high) / 2, (mirror.from + mirror.to) / 2);
    glass.rotation.y = Math.PI / 2;
    glass.renderOrder = 2;
    glass.userData.castShadow = false;
    glass.userData.receiveShadow = false;
    this.el.setObject3D('glass', glass);

    // The room in the mirror: every mesh of this one but the wall the mirror hangs on, the other way round.
    const beyond = new THREE.Group();
    beyond.position.x = 2 * about;
    beyond.scale.x = -1;
    for (const mesh of [this.el.getObject3D('mesh'), ...Object.entries(meshes).filter(([name]) => name !== 'mirrorwall' && name !== 'shade').map(([, mesh]) => mesh)]) {
      const twin = new THREE.Mesh(mesh.geometry, mesh.material);
      twin.userData.castShadow = false;
      twin.userData.receiveShadow = false;
      beyond.add(twin);
    }
    this.el.setObject3D('beyond', beyond);
  },

  parts() { return this.made.parts; },

  clear() {
    for (const name of [...Object.keys(this.made?.meshes ?? {}), 'glass', 'beyond']) {
      const mesh = this.el.getObject3D(name);
      if (!mesh) continue;
      // What is in the mirror is the room's own; it is freed once, with the room.
      if (name !== 'beyond') mesh.geometry.dispose();
      if (name === 'glass') mesh.material.dispose();
      this.el.removeObject3D(name);
    }
  },

  remove() {
    direct.remove.call(this);
    this.clear();
  },
});
