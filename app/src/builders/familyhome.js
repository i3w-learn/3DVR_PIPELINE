/**
 * A family's home: one room, with everything in it.
 *
 * "The stove, the cupboard, the mats, all in one room" is how most of the
 * children in this class live, so the room is that one, and it is a good one:
 * red floor, cream walls with a painted border of dancing people along them
 * (the white figures of a Warli wall), steel shining on the shelf, the
 * window open over the stove and the door open on the yard.
 *
 * This file is the room and what stands still in it. The family, and the
 * things that move because of them (the cupboard's doors, the flames, the
 * mat that unrolls), are familylife.js. Where everything stands is
 * `familyPlan` in rooms-plan.js.
 *
 * As in the good habits home, the walls throw no shadow: the sun is let in
 * through the roof, so the people and the furniture throw clear shadows over
 * the floor and the room is not a dark box.
 */

import { textured } from './anganwadi.js';
import { block, box, ceilingMaterial, chromeMaterial, corners, drum, floorOf, laid, painted, pot, shade } from './habithome.js';
import { builtMaterial } from './merge-boxes.js';
import { familyPlan } from './rooms-plan.js';
import { direct, mergeParts, place, rod } from './terrain.js';

const CREAM = '#fdeccb', LOWER = '#d8714f', CEILING = '#fbf5ea', STONE = '#4a4f55', WOOD = '#8a5a34', PALE = '#c98f55', STEEL = '#ffffff';
export const CUPBOARD_COLOUR = '#2f8f9d';

/** The same answer for the same thing every time, from 0 to 1. */
const whim = (a, b) => { const n = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return n - Math.floor(n); };

/* ---------------------------------------------------------------- paint -- */

/** A red floor of big square slabs with a pale joint, worn a little paler where people walk. */
function paintFloor(c) {
  const size = 512, half = size / 2;
  for (let i = 0; i < 4; i += 1) {
    const x = (i % 2) * half, y = Math.floor(i / 2) * half;
    c.fillStyle = ['#b4573f', '#ad5039', '#b85c43', '#a94d37'][i];
    c.fillRect(x, y, half, half);
    const worn = c.createRadialGradient(x + half / 2, y + half / 2, 10, x + half / 2, y + half / 2, half * 0.7);
    worn.addColorStop(0, 'rgba(255,214,180,0.14)'); worn.addColorStop(1, 'rgba(60,10,0,0.1)');
    c.fillStyle = worn; c.fillRect(x, y, half, half);
  }
  for (let i = 0; i < 900; i += 1) {
    c.fillStyle = whim(i, 3) > 0.5 ? 'rgba(255,220,190,0.09)' : 'rgba(70,16,4,0.1)';
    c.fillRect(whim(i, 1) * size, whim(i, 2) * size, 2 + whim(i, 4) * 5, 2 + whim(i, 5) * 3);
  }
  c.strokeStyle = '#7d3524'; c.lineWidth = 6;
  for (const at of [0, half, size]) { c.beginPath(); c.moveTo(at, 0); c.lineTo(at, size); c.moveTo(0, at); c.lineTo(size, at); c.stroke(); }
}

/** The border: a row of dancers hand in hand in white on red earth, a tree, the sun, and a line of triangles above and below. */
function paintBorder(c) {
  const w = 1024, h = 128;
  c.fillStyle = '#9c3b26'; c.fillRect(0, 0, w, h);
  c.fillStyle = c.strokeStyle = '#fff6e4';
  c.lineWidth = 3;
  for (let x = 0; x < w; x += 16) {
    c.beginPath(); c.moveTo(x, 4); c.lineTo(x + 8, 16); c.lineTo(x + 16, 4); c.fill();
    c.beginPath(); c.moveTo(x, h - 4); c.lineTo(x + 8, h - 16); c.lineTo(x + 16, h - 4); c.fill();
  }
  const dancer = (x, lean) => {
    const foot = 100, hip = 74, neck = 46;
    c.beginPath(); c.arc(x + lean, neck - 8, 6, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(x + lean - 10, neck); c.lineTo(x + lean + 10, neck); c.lineTo(x, hip - 13); c.fill();
    c.beginPath(); c.moveTo(x - 9, hip); c.lineTo(x + 9, hip); c.lineTo(x, hip - 14); c.fill();
    c.beginPath(); c.moveTo(x - 5, hip); c.lineTo(x - 9, (hip + foot) / 2); c.lineTo(x - 4 - lean, foot); c.moveTo(x + 5, hip); c.lineTo(x + 11, (hip + foot) / 2); c.lineTo(x + 6 - lean, foot); c.stroke();
    c.beginPath(); c.moveTo(x + lean - 10, neck); c.lineTo(x - 22, 60); c.moveTo(x + lean + 10, neck); c.lineTo(x + 22, 60); c.stroke();
  };
  for (let i = 0; i < 16; i += 1) if (i !== 7 && i !== 8) dancer(32 + i * 64 - (i % 2) * 18, i % 2 ? 3 : -3);
  c.beginPath(); c.moveTo(512, 100); c.lineTo(512, 50); c.stroke();
  for (let i = 0; i < 5; i += 1) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(512, 84 - i * 10); c.lineTo(512 + s * (30 - i * 4), 66 - i * 9); c.stroke(); c.beginPath(); c.arc(512 + s * (30 - i * 4), 66 - i * 9, 4, 0, Math.PI * 2); c.fill(); }
}

/** Four pictures on one sheet: the family, the two grandparents, a peacock a child drew, and a page of a calendar. */
const FRAMES = { family: [0, 0, 300, 230], elders: [300, 0, 212, 230], peacock: [0, 230, 256, 282], calendar: [256, 230, 256, 282] };
function paintPictures(c) {
  const person = (x, y, k, skin, cloth, hair, bun) => {
    c.fillStyle = cloth; c.beginPath(); c.ellipse(x, y + 74 * k, 46 * k, 44 * k, 0, Math.PI, 0); c.fill();
    c.fillStyle = skin; c.fillRect(x - 8 * k, y + 14 * k, 16 * k, 20 * k);
    c.fillStyle = hair; c.beginPath(); c.arc(x, y - 4 * k, 27 * k, 0, Math.PI * 2); c.fill();
    if (bun) { c.beginPath(); c.arc(x + 20 * k, y + 16 * k, 12 * k, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = skin; c.beginPath(); c.ellipse(x, y + 3 * k, 21 * k, 24 * k, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#2a1a14'; for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * 8 * k, y, 2.6 * k, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = '#8c3a2c'; c.lineWidth = 2.4 * k; c.beginPath(); c.arc(x, y + 7 * k, 8 * k, 0.25, Math.PI - 0.25); c.stroke();
  };
  const frame = ([x, y, w, h], edge, ground) => { c.fillStyle = edge; c.fillRect(x, y, w, h); c.fillStyle = '#fff8ea'; c.fillRect(x + 12, y + 12, w - 24, h - 24); c.fillStyle = ground; c.fillRect(x + 22, y + 22, w - 44, h - 44); };
  const within = ([x, y, w, h], draw) => { c.save(); c.beginPath(); c.rect(x + 22, y + 22, w - 44, h - 44); c.clip(); draw(x, y, w, h); c.restore(); };

  frame(FRAMES.family, '#7a4a28', '#bfe0e6');
  within(FRAMES.family, (x, y) => {
    person(x + 92, y + 88, 1.15, '#a9714a', '#f4f1e6', '#1d1512'); person(x + 196, y + 92, 1.1, '#b9825a', '#d6336c', '#1d1512', true);
    person(x + 118, y + 156, 0.8, '#b07a52', '#f2b632', '#1d1512'); person(x + 178, y + 160, 0.76, '#b9825a', '#2f9a7a', '#1d1512', true);
    c.fillStyle = '#d42a20'; c.beginPath(); c.arc(x + 196, y + 78, 3.4, 0, Math.PI * 2); c.fill();
  });
  frame(FRAMES.elders, '#5c3a20', '#e8d3ac');
  within(FRAMES.elders, (x, y) => { person(x + 74, y + 98, 1, '#9a6642', '#f6f3ea', '#d9d5cc'); person(x + 142, y + 102, 0.96, '#a87048', '#7a3fb0', '#cfcac0', true); });
  frame(FRAMES.peacock, '#c98f55', '#fffdf4');
  within(FRAMES.peacock, (x, y, w, h) => {
    const bx = x + w / 2, by = y + h * 0.66;
    for (let i = 0; i < 11; i += 1) {
      const a = Math.PI * (1.08 + (i / 10) * 0.84), r = 108;
      c.strokeStyle = '#1f9d6b'; c.lineWidth = 9; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + Math.cos(a) * r, by + Math.sin(a) * r); c.stroke();
      for (const [q, col] of [[14, '#2fb37a'], [9, '#f2b632'], [5, '#1456b8']]) { c.fillStyle = col; c.beginPath(); c.arc(bx + Math.cos(a) * r, by + Math.sin(a) * r, q, 0, Math.PI * 2); c.fill(); }
    }
    c.fillStyle = '#1456b8'; c.beginPath(); c.ellipse(bx, by + 8, 26, 36, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(bx, by - 40, 10, 32, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(bx, by - 68, 14, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#f2a21c'; c.beginPath(); c.moveTo(bx - 12, by - 70); c.lineTo(bx - 28, by - 64); c.lineTo(bx - 12, by - 60); c.fill();
    c.fillStyle = '#5fae4c'; c.fillRect(x, by + 40, w, 60);
  });
  const [x, y, w, h] = FRAMES.calendar;
  c.fillStyle = '#fffdf6'; c.fillRect(x, y, w, h); c.fillStyle = '#d42a20'; c.fillRect(x, y, w, 16);
  c.fillStyle = '#8fd0ea'; c.fillRect(x + 14, y + 28, w - 28, 108); c.fillStyle = '#f5b52c'; c.beginPath(); c.arc(x + 78, y + 72, 22, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#3f9a4b'; c.beginPath(); c.moveTo(x + 14, y + 136); c.lineTo(x + 100, y + 84); c.lineTo(x + 160, y + 136); c.fill(); c.fillStyle = '#57b05f'; c.beginPath(); c.moveTo(x + 90, y + 136); c.lineTo(x + 180, y + 70); c.lineTo(x + 242, y + 136); c.fill();
  c.fillStyle = '#2a2f36'; c.font = 'bold 17px sans-serif'; c.textAlign = 'center';
  for (let i = 0; i < 31; i += 1) { c.fillStyle = i % 7 === 6 ? '#d42a20' : '#2a2f36'; c.fillText(String(i + 1), x + 32 + (i % 7) * 32, y + 166 + Math.floor(i / 7) * 25); }
}

/** A mat of split palm leaf: plaited, with bands of red and green across it. */
export function paintMat(c) {
  const w = 512, h = 256;
  c.fillStyle = '#e9cf92'; c.fillRect(0, 0, w, h);
  const band = (x, wide, color) => { c.fillStyle = color; c.fillRect(x, 0, wide, h); };
  band(0, 22, '#b3261e'); band(w - 22, 22, '#b3261e'); band(34, 10, '#1f7a4a'); band(w - 44, 10, '#1f7a4a');
  for (const x of [150, 340]) { band(x, 26, '#b3261e'); band(x - 14, 7, '#1f7a4a'); band(x + 33, 7, '#1f7a4a'); }
  c.strokeStyle = '#1f7a4a'; c.lineWidth = 6;
  for (let y = 0; y < h; y += 32) { c.strokeRect(237, y + 5, 38, 22); }
  for (let y = 0; y < h; y += 8) {
    for (let x = 0; x < w; x += 8) {
      const over = ((x + y) / 8) % 2;
      c.fillStyle = over ? 'rgba(255,255,255,0.13)' : 'rgba(70,40,0,0.15)';
      c.fillRect(x, y, 8, over ? 4 : 8);
    }
  }
}

const skins = {};
const skin = (name, width, height, paint, rest) => (skins[name] ??= new THREE.MeshStandardMaterial({ map: painted(width, height, paint), metalness: 0, ...rest }));
const redFloor = () => skin('floor', 512, 512, paintFloor, { roughness: 0.5 });
const borderSkin = () => skin('border', 1024, 128, paintBorder, { roughness: 0.9 });
const pictureSkin = () => skin('pictures', 512, 512, paintPictures, { roughness: 0.6 });
export const matSkin = () => skin('mat', 512, 256, paintMat, { roughness: 0.92, side: THREE.DoubleSide });

/** A picture from a sheet, hung flat on a wall: the rectangle `[x, y, w, h]` of a `size` sheet on the piece `[a, b, low, high, face]`. */
export function fromSheet(list, size) {
  const position = [], normal = [], uv = [];
  for (const [[x, y, w, h], a, b, low, high, face] of list) {
    const u0 = x / size, u1 = (x + w) / size, v0 = 1 - (y + h) / size, v1 = 1 - y / size;
    for (const [p, q, u, v] of [[a, low, u0, v0], [b, low, u1, v0], [b, high, u1, v1], [a, low, u0, v0], [b, high, u1, v1], [a, high, u0, v1]]) {
      position.push(p[0], q, p[1]); normal.push(face[0], 0, face[1]); uv.push(u, v);
    }
  }
  return laid(position, normal, uv);
}

/** A curtain hanging along the left or the right wall: cloth in folds, from `z0` to `z1`. */
export function sideCurtain(x, z0, z1, top, foot, color, folds = 7) {
  const wide = Math.abs(z1 - z0), tall = top - foot;
  const geometry = new THREE.PlaneGeometry(wide, tall, 14, 1);
  const at = geometry.getAttribute('position');
  for (let i = 0; i < at.count; i += 1) at.setZ(i, 0.022 * Math.sin((at.getX(i) / wide) * Math.PI * folds));
  geometry.computeVertexNormals();
  return { geometry, matrix: place(x, (top + foot) / 2, (z0 + z1) / 2, { ry: Math.PI / 2 }), color, shade: [0.84, 1] };
}

/* ----------------------------------------------------------------- room -- */

const NO_SHADOW = new Set(['walls', 'ceiling', 'floor', 'border', 'pictures', 'shade', 'mat']);

AFRAME.registerComponent('familyhome', {
  ...direct,

  rebuild() {
    this.clear();
    this.meshes = {};
    // Makes `mesh`, the plain-coloured things, from `parts` below.
    direct.rebuild.call(this);
    for (const [name, mesh] of Object.entries(this.meshes)) {
      if (NO_SHADOW.has(name)) mesh.userData.castShadow = false;
      if (name === 'ceiling' || name === 'shade') mesh.userData.receiveShadow = false;
      this.el.setObject3D(name, mesh);
    }
  },

  parts() {
    const { room, border, counter, stove, window, cupboard, door, bed, mat } = familyPlan();
    const { left: L, right: R, back: B, front: F, high: H, floor } = room;
    const T = 0.2, parts = [], plaster = [], chrome = [];
    const add = (...a) => parts.push(block(...a));
    const middle = (border.low + border.high) / 2;
    const wall = (x0, x1, y0, y1, z0, z1) => {
      if (y0 < middle) plaster.push(block(x0, x1, y0, Math.min(middle, y1), z0, z1, LOWER));
      if (y1 > middle) plaster.push(block(x0, x1, Math.max(middle, y0), y1, z0, z1, CREAM));
    };

    /* The back wall has the door in it, the left one the window. */
    wall(L - T, door.from, 0, H, B - T, B);
    wall(door.from, door.to, door.high, H, B - T, B);
    wall(door.to, R + T, 0, H, B - T, B);
    wall(L - T, L, 0, H, B, window.from);
    wall(L - T, L, 0, window.low, window.from, window.to);
    wall(L - T, L, window.high, H, window.from, window.to);
    wall(L - T, L, 0, H, window.to, F);
    wall(R, R + T, 0, H, B, F);
    wall(L - T, R + T, 0, H, F, F + T);

    /* The painted border, all the way round but for the door. */
    const ribbon = [];
    const run = (a, b, face) => ribbon.push([a, b, border.low, border.high, face]);
    run([L, B + 0.008], [door.from, B + 0.008], [0, 1]);
    run([door.to, B + 0.008], [R, B + 0.008], [0, 1]);
    run([L + 0.008, F], [L + 0.008, B], [1, 0]);
    run([R - 0.008, B], [R - 0.008, F], [-1, 0]);
    this.meshes.border = new THREE.Mesh(this.strip(ribbon, 1.6), borderSkin());

    /* The door: a frame, the leaf standing open into the yard, and a string of mango leaves and marigolds over it. */
    for (const x of [door.from - 0.05, door.to]) add(x, x + 0.05, floor, door.high + 0.05, B - T - 0.01, B + 0.03, WOOD);
    add(door.from - 0.05, door.to + 0.05, door.high, door.high + 0.06, B - T - 0.01, B + 0.03, WOOD);
    add(door.from, door.to, 0, floor, B - T - 0.5, B, '#cfc8ba');
    parts.push(box(0.95, door.high - 0.03, 0.045, door.to + 0.06, floor + door.high / 2, B - T - 0.47, '#3f7f8c', { ry: Math.PI / 2 - 0.12 }));
    for (let i = 0; i < 17; i += 1) {
      const x = door.from + 0.03 + (i / 16) * (door.to - door.from - 0.06), y = door.high - 0.02 - 0.05 * Math.sin(((i % 8) / 8) * Math.PI);
      if (i % 2) parts.push({ geometry: new THREE.ConeGeometry(0.026, 0.15, 5), matrix: place(x, y - 0.085, B + 0.04, { rx: Math.PI, sz: 0.3 }), color: i % 4 === 1 ? '#3f8f3a' : '#5aa84a' });
      else parts.push({ geometry: new THREE.IcosahedronGeometry(0.032, 1), matrix: place(x, y - 0.03, B + 0.045), color: i % 4 ? '#f59f00' : '#f76707' });
    }

    /* The window over the stove: a sill and a curtain drawn back to each side. */
    add(L - 0.03, L + 0.06, window.low - 0.045, window.low, window.from - 0.04, window.to + 0.04, '#fffaf0');
    const hung = window.high + 0.12;
    chrome.push(rod([L + 0.09, hung, window.from - 0.26], [L + 0.09, hung, window.to + 0.26], 0.011, STEEL, 8));
    parts.push(sideCurtain(L + 0.09, window.from - 0.22, window.from + 0.06, hung, window.low - 0.02, '#f2b01e'));
    parts.push(sideCurtain(L + 0.09, window.to - 0.06, window.to + 0.22, hung, window.low - 0.02, '#f2b01e'));

    /* The counter: a dark stone top on white-washed brick, with shelves of steel and grain under it. */
    const out = L + counter.deep, top = counter.top;
    add(L, out + 0.03, top - 0.05, top, counter.from, counter.to + 0.03, STONE);
    for (const z of [counter.from + 0.04, -3.45, -2.72, counter.to - 0.05]) add(L, out, floor, top - 0.05, z - 0.04, z + 0.04, '#f4e7d2');
    add(L, out - 0.01, floor + 0.3, floor + 0.33, counter.from, counter.to, PALE);
    add(L, L + 0.02, floor, top - 0.05, counter.from, counter.to, '#e7d3b4');
    const tin = (x, y, z, r, h, color = STEEL, into = chrome) => into.push(pot([[0.0005, 0], [r, 0], [r, h], [r + 0.004, h], [r + 0.004, h + 0.02], [r * 0.5, h + 0.032], [0.013, h + 0.034], [0.013, h + 0.05], [0.0005, h + 0.052]], x, y, z, color, {}, 20));
    for (const [z, r, h] of [[-2.2, 0.07, 0.15], [-2.38, 0.06, 0.12], [-2.55, 0.075, 0.17]]) tin(out - 0.16, floor + 0.33, z, r, h);
    parts.push(pot([[0.0005, 0], [0.13, 0], [0.16, 0.08], [0.17, 0.2], [0.14, 0.23], [0.0005, 0.25]], out - 0.2, floor, -2.36, '#d9b878', {}, 18));
    parts.push(pot([[0.0005, 0], [0.12, 0], [0.16, 0.06], [0.165, 0.2], [0.15, 0.2], [0.14, 0.07], [0.0005, 0.06]], out - 0.2, floor + 0.33, -3.1, '#e8762c', {}, 18));
    for (const [z, x, color] of [[-3.05, 0, '#d42a20'], [-3.16, 0.03, '#d42a20'], [-3.1, -0.08, '#8a5fb0'], [-3.0, -0.07, '#5aa84a']]) parts.push({ geometry: new THREE.SphereGeometry(0.05, 12, 9), matrix: place(out - 0.2 + x, floor + 0.33 + 0.19, z), color });

    /* The stove's body: a steel box with two rings and two knobs. The flames and what is cooking are the family's (familylife.js). */
    chrome.push(block(stove.x - 0.17, stove.x + 0.17, top + 0.02, top + 0.09, stove.z - 0.36, stove.z + 0.34, STEEL));
    for (const z of [stove.pot.z, stove.pan.z]) {
      parts.push(drum(0.055, 0.06, 0.024, stove.pot.x, top + 0.1, z, '#22262a', {}, 18));
      for (let i = 0; i < 4; i += 1) parts.push(box(0.17, 0.012, 0.012, stove.pot.x, stove.top, z, '#22262a', { ry: (i * Math.PI) / 4 }));
      parts.push(drum(0.02, 0.02, 0.03, stove.x + 0.185, top + 0.055, z, '#22262a', { rz: Math.PI / 2 }, 12));
    }

    /* On the counter: the water pot under its steel lid with a tumbler on it, a rolling pin and board, and salt and spice in jars. */
    parts.push(pot([[0.0005, 0], [0.07, 0], [0.15, 0.08], [0.165, 0.16], [0.13, 0.25], [0.075, 0.29], [0.07, 0.31], [0.09, 0.335], [0.07, 0.335]], L + 0.24, top, B + 0.26, '#b9572f', {}, 26));
    chrome.push(drum(0.1, 0.1, 0.012, L + 0.24, top + 0.34, B + 0.26, STEEL, {}, 22), pot([[0.0005, 0], [0.032, 0], [0.041, 0.095], [0.037, 0.095]], L + 0.24, top + 0.346, B + 0.26, STEEL, {}, 18));
    parts.push(drum(0.13, 0.13, 0.025, L + 0.32, top + 0.014, -2.36, PALE, {}, 26));
    parts.push({ geometry: new THREE.CylinderGeometry(0.018, 0.018, 0.24, 12), matrix: place(L + 0.34, top + 0.045, -2.36, { rx: Math.PI / 2, rz: 0.5 }), color: WOOD });
    parts.push({ geometry: new THREE.CylinderGeometry(0.075, 0.075, 0.006, 22), matrix: place(L + 0.3, top + 0.03, -2.36), color: '#f3dfb4' });
    ['#e8b02c', '#c8341f', '#7a4a26', '#f4f1e6'].forEach((color, i) => { parts.push(drum(0.034, 0.034, 0.075, L + 0.1, top + 0.038, -3.95 + i * 0.1, color, {}, 14)); chrome.push(drum(0.036, 0.036, 0.018, L + 0.1, top + 0.085, -3.95 + i * 0.1, STEEL, {}, 14)); });

    /* The plate rack on the back wall: thalis standing on their edges, tumblers along the top, ladles hanging. */
    const rx0 = L + 0.22, rx1 = L + 1.3, ry = 1.42;
    for (const y of [ry, ry + 0.3]) { chrome.push(rod([rx0, y, B + 0.13], [rx1, y, B + 0.13], 0.008, STEEL, 6), rod([rx0, y, B + 0.02], [rx1, y, B + 0.02], 0.008, STEEL, 6)); }
    for (const x of [rx0, (rx0 + rx1) / 2, rx1]) chrome.push(rod([x, ry, B + 0.13], [x, ry + 0.34, B + 0.13], 0.008, STEEL, 6), rod([x, ry, B + 0.02], [x, ry, B + 0.13], 0.008, STEEL, 6), rod([x, ry + 0.3, B + 0.02], [x, ry + 0.3, B + 0.13], 0.008, STEEL, 6));
    for (let i = 0; i < 8; i += 1) chrome.push({ geometry: new THREE.CylinderGeometry(0.118, 0.1, 0.016, 26), matrix: place(rx0 + 0.09 + i * 0.128, ry + 0.125, B + 0.075, { rx: Math.PI / 2 - 0.2, rz: 0 }), color: STEEL });
    for (let i = 0; i < 7; i += 1) chrome.push(pot([[0.0005, 0], [0.03, 0], [0.04, 0.09], [0.036, 0.09]], rx0 + 0.1 + i * 0.148, ry + 0.31, B + 0.075, STEEL, {}, 16));
    for (let i = 0; i < 4; i += 1) { const x = rx0 + 0.2 + i * 0.22; chrome.push(rod([x, ry - 0.01, B + 0.13], [x, ry - 0.2, B + 0.11], 0.006, STEEL, 6), { geometry: new THREE.SphereGeometry(0.036, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), matrix: place(x, ry - 0.2, B + 0.11, { rx: Math.PI / 2 }), color: STEEL }); }

    /* The cupboard without its doors: the family's clothes and best things on its shelves. */
    const { from: c0, to: c1, front: cz, high: ch, shelves } = cupboard, wall2 = 0.03;
    add(c0, c0 + wall2, floor + 0.08, ch, B, cz, CUPBOARD_COLOUR); add(c1 - wall2, c1, floor + 0.08, ch, B, cz, CUPBOARD_COLOUR);
    add(c0, c1, ch - wall2, ch, B, cz, CUPBOARD_COLOUR); add(c0 + wall2, c1 - wall2, floor + 0.08, ch, B, B + 0.02, '#e9d8b8');
    for (const x of [c0 + 0.03, c1 - 0.07]) for (const z of [B + 0.03, cz - 0.07]) add(x, x + 0.04, floor, floor + 0.09, z, z + 0.04, '#1f5f69');
    for (const y of shelves) add(c0 + wall2, c1 - wall2, floor + y - 0.02, floor + y, B + 0.02, cz - 0.03, '#f4e7cc');
    const cloths = ['#e8476a', '#f2b632', '#2f9a7a', '#6a4fc0', '#e8762c', '#2f7fc9', '#f4f1e6', '#c2255c', '#5aa84a'];
    let n = 0;
    for (const [shelf, stacks] of [[1, 3], [2, 2], [3, 3]]) {
      for (let s = 0; s < stacks; s += 1) {
        const x = c0 + 0.17 + s * ((c1 - c0 - 0.34) / Math.max(1, stacks - 1 + (shelf === 2 ? 1 : 0)));
        const tall = shelf === 3 ? 3 : 5;
        for (let i = 0; i < tall; i += 1) { parts.push(box(0.22 - 0.01 * whim(n, 2), 0.046, 0.26, x, floor + shelves[shelf] + 0.025 + i * 0.048, (B + cz) / 2, cloths[n % cloths.length], { ry: (whim(n, 1) - 0.5) * 0.1 })); n += 1; }
      }
    }
    parts.push(box(0.17, 0.2, 0.2, c1 - 0.2, floor + shelves[2] + 0.1, (B + cz) / 2, '#b3261e'), box(0.174, 0.02, 0.204, c1 - 0.2, floor + shelves[2] + 0.14, (B + cz) / 2, '#f2c94c'));
    for (const [x, w] of [[c0 + 0.24, 0.34], [c1 - 0.22, 0.28]]) { parts.push(box(w, 0.28, 0.3, x, floor + shelves[0] + 0.15, (B + cz) / 2, w > 0.3 ? '#7a4a28' : '#4a6fa5')); chrome.push(box(0.05, 0.04, 0.01, x, floor + shelves[0] + 0.2, (B + cz) / 2 + 0.155, STEEL)); }
    // On top of it: a suitcase and a rolled quilt.
    parts.push(box(0.5, 0.17, 0.32, c0 + 0.3, ch + 0.085, B + 0.22, '#8a3b2a'), box(0.1, 0.025, 0.03, c0 + 0.3, ch + 0.15, B + 0.395, '#e8d3ac'));
    parts.push({ geometry: new THREE.CylinderGeometry(0.1, 0.1, 0.32, 18), matrix: place(c1 - 0.19, ch + 0.1, B + 0.22, { rz: Math.PI / 2 }), color: '#f2678a' });

    /* On the rope bed: a folded quilt, a pillow and a bright sheet over the ropes. */
    const wide = 0.753 * bed.scale, long = 1.571 * bed.scale;
    add(bed.x - wide / 2 + 0.07, bed.x + wide / 2 - 0.07, bed.ropes, bed.ropes + 0.028, bed.z - long / 2 + 0.1, bed.z + long / 2 - 0.12, '#f4c430');
    for (let i = 0; i < 6; i += 1) add(bed.x - wide / 2 + 0.068, bed.x + wide / 2 - 0.068, bed.ropes + 0.001, bed.ropes + 0.0295, bed.z - long / 2 + 0.24 + i * 0.25, bed.z - long / 2 + 0.3 + i * 0.25, i % 2 ? '#c2255c' : '#1f8a70');
    parts.push({ geometry: new THREE.SphereGeometry(0.2, 18, 12), matrix: place(bed.x, bed.ropes + 0.075, bed.z - long / 2 + 0.28, { sx: 1.35, sy: 0.36, sz: 0.72 }), color: '#fff6ea' });
    ['#2f7fc9', '#f4f1e6', '#e8476a'].forEach((color, i) => add(bed.x - 0.27, bed.x + 0.27, bed.ropes + 0.03 + i * 0.055, bed.ropes + 0.08 + i * 0.055, bed.z + long / 2 - 0.5, bed.z + long / 2 - 0.16, color));

    /* Hooks on the right wall with a shirt and a school bag, and slippers by the door. */
    add(R - 0.03, R, 1.5, 1.56, -3.95, -3.15, WOOD);
    parts.push(box(0.1, 0.34, 0.27, R - 0.09, 1.28, -3.72, '#2f62a0'), box(0.03, 0.15, 0.2, R - 0.155, 1.2, -3.72, '#f2b632'));
    parts.push(box(0.04, 0.44, 0.34, R - 0.06, 1.24, -3.3, '#f4f1e6'), box(0.045, 0.06, 0.14, R - 0.06, 1.45, -3.3, '#d9d2c0'));
    for (const [x, z, color] of [[1.42, -4.14, '#2f7de0'], [1.32, -4.13, '#2f7de0'], [2.66, -4.12, '#c2255c'], [2.76, -4.14, '#c2255c']]) parts.push(box(0.07, 0.02, 0.18, x, floor + 0.01, z, color, { ry: 0.1 }));

    /* The yard outside: swept earth, a low wall, washing on a line. */
    add(-1.5, 6.5, -0.02, 0.015, B - 5.2, B - T, '#d8b98c');
    add(-1.5, 6.5, 0, 0.95, B - 5.4, B - 5.2, '#f0dcb4'); add(-1.55, 6.55, 0.95, 1.02, B - 5.45, B - 5.15, '#c86a48');
    parts.push(rod([0.4, 1.75, B - 4.1], [4.6, 1.75, B - 4.1], 0.008, '#e8e2d2', 5), rod([0.4, 0, B - 4.1], [0.4, 1.8, B - 4.1], 0.03, WOOD, 7), rod([4.6, 0, B - 4.1], [4.6, 1.8, B - 4.1], 0.03, WOOD, 7));
    [[1.35, 0.62, 0.8, '#e8476a'], [2.15, 0.5, 0.55, '#2f9a7a'], [2.85, 0.6, 0.9, '#f2b632'], [3.6, 0.5, 0.6, '#2f7fc9']].forEach(([x, w, h, color]) => add(x - w / 2, x + w / 2, 1.75 - h, 1.75, B - 4.11, B - 4.095, color));

    /* Pictures and the mat. */
    const P = (frame, x0, x1, low, high) => [FRAMES[frame], [x0, B + 0.014], [x1, B + 0.014], low, high, [0, 1]];
    const side = (frame, z0, z1, low, high) => [FRAMES[frame], [R - 0.014, z0], [R - 0.014, z1], low, high, [-1, 0]];
    this.meshes.pictures = new THREE.Mesh(fromSheet([
      P('elders', -1.12, -0.76, 1.5, 1.89), P('family', -0.66, -0.12, 1.47, 1.885), P('calendar', 1.08, 1.37, 1.36, 1.68),
      side('peacock', -2.75, -2.25, 1.35, 1.9),
    ], 512), pictureSkin());
    const m = mat;
    const flat = laid([[m.from, m.z + m.deep / 2], [m.to, m.z + m.deep / 2], [m.to, m.z - m.deep / 2], [m.from, m.z + m.deep / 2], [m.to, m.z - m.deep / 2], [m.from, m.z - m.deep / 2]].flatMap(([x, z]) => [x, floor + 0.012, z]), Array.from({ length: 6 }, () => [0, 1, 0]).flat(), [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]);
    this.meshes.mat = new THREE.Mesh(flat, matSkin());

    this.meshes.walls = new THREE.Mesh(textured(plaster, 2.6), builtMaterial());
    this.meshes.ceiling = new THREE.Mesh(mergeParts([block(L - T, R + T, H, H + 0.1, B - T, F + T, CEILING)]), ceilingMaterial());
    this.meshes.floor = floorOf(L, R, B - T, F, floor, 1.3, redFloor());
    this.meshes.chrome = new THREE.Mesh(mergeParts(chrome), chromeMaterial());
    const bands = corners(room);
    bands.push([[out, floor + 0.004, counter.from], [out, floor + 0.004, counter.to], [1, 0, 0], 0.4, 0.36]);
    bands.push([[c0 - 0.05, floor + 0.004, cz], [c1 + 0.05, floor + 0.004, cz], [0, 0, 1], 0.3, 0.34]);
    this.meshes.shade = shade(bands);
    return parts;
  },

  /** The border laid along the walls: one picture every `wide` metres. */
  strip(list, wide) {
    const position = [], normal = [], uv = [];
    for (const [a, b, low, high, face] of list) {
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]) / wide;
      for (const [p, y, u, v] of [[a, low, 0, 0], [b, low, long, 0], [b, high, long, 1], [a, low, 0, 0], [b, high, long, 1], [a, high, 0, 1]]) { position.push(p[0], y, p[1]); normal.push(face[0], 0, face[1]); uv.push(u, v); }
    }
    return laid(position, normal, uv);
  },

  clear() {
    for (const name of Object.keys(this.meshes ?? {})) {
      this.el.getObject3D(name)?.geometry.dispose();
      this.el.removeObject3D(name);
    }
  },

  remove() {
    direct.remove.call(this);
    this.clear();
  },
});
