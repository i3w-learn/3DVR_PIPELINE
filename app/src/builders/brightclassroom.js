/**
 * A bright classroom: the room, and what hangs and stands in it.
 *
 * The lesson held here is five sentences about one room: the class on its
 * mats, the teacher by the board, the board, the windows and the light. So
 * the room is made of those, large and plain to see, and round them what a
 * class has put up for itself: letters and numbers on the walls, its own
 * drawings on a string, and a row of painted hands, one colour for each
 * child, where other rooms have a painted line.
 *
 * The teacher, the class, what is written on the board and the light that
 * falls in at the windows are classlife.js. Where everything stands is
 * `classPlan` in rooms-plan.js. As in the family's home, the walls throw no
 * shadow: the sun is the light in the room.
 *
 * (The stage `classroom` is another room, the school tour's own, and is left
 * as it is.)
 */

import { textured } from './anganwadi.js';
import { fromSheet, sideCurtain } from './familyhome.js';
import { block, box, ceilingMaterial, chromeMaterial, corners, drum, floorOf, laid, painted, pot, shade } from './habithome.js';
import { builtMaterial } from './merge-boxes.js';
import { classPlan } from './rooms-plan.js';
import { direct, mergeParts, place, rod } from './terrain.js';

const UPPER = '#fff7e4', LOWER = '#5fb2d8', CEILING = '#fbf8f0', WOOD = '#9a6638', PALE = '#d9a765', STEEL = '#ffffff';
const FACE = 'SchoolDevanagari';
const DEVA = `"${FACE}", "Noto Sans Devanagari", "Kohinoor Devanagari", sans-serif`;
const ROUND = '"Comic Sans MS", "Chalkboard SE", "Trebuchet MS", sans-serif';

const whim = (a, b) => { const n = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return n - Math.floor(n); };

/* ---------------------------------------------------------------- paint -- */

/** Pale stone tiles with a thin joint. */
function paintFloor(c) {
  const size = 512, half = size / 2;
  for (let i = 0; i < 4; i += 1) { c.fillStyle = ['#e9dfc9', '#e4d9c1', '#ece3cf', '#e2d6bd'][i]; c.fillRect((i % 2) * half, Math.floor(i / 2) * half, half, half); }
  for (let i = 0; i < 1100; i += 1) { c.fillStyle = ['rgba(255,255,255,0.28)', 'rgba(130,104,72,0.15)', 'rgba(170,132,96,0.15)'][i % 3]; c.fillRect(whim(i, 1) * size, whim(i, 2) * size, 2 + whim(i, 3) * 5, 2 + whim(i, 4) * 4); }
  c.strokeStyle = '#b8a888'; c.lineWidth = 4;
  for (const at of [0, half, size]) { c.beginPath(); c.moveTo(at, 0); c.lineTo(at, size); c.moveTo(0, at); c.lineTo(size, at); c.stroke(); }
}

/** The class's hands, in paint, all along the wall. */
function paintHands(c) {
  const w = 1024, h = 128, paints = ['#e8473f', '#f59f00', '#2f9e44', '#1c7ed6', '#9c36b5', '#e64980', '#0c8599'];
  c.fillStyle = UPPER; c.fillRect(0, 0, w, h);
  c.fillStyle = '#1c7ed6'; c.fillRect(0, h - 8, w, 8); c.fillRect(0, 0, w, 6);
  for (let i = 0; i < 14; i += 1) {
    const s = i % 2 ? -1 : 1;
    c.save(); c.translate(36 + i * 73, 78); c.rotate((whim(i, 1) - 0.5) * 0.5); c.scale(s, 1); c.fillStyle = paints[i % paints.length];
    c.beginPath(); c.ellipse(0, 8, 17, 19, 0, 0, Math.PI * 2); c.fill();
    c.lineCap = 'round'; c.strokeStyle = c.fillStyle; c.lineWidth = 8.5;
    for (const [x0, x1, y1] of [[-11, -17, -27], [-4, -6, -36], [4, 5, -36], [11, 15, -28]]) { c.beginPath(); c.moveTo(x0, 0); c.lineTo(x1, y1); c.stroke(); }
    c.beginPath(); c.moveTo(13, 14); c.lineTo(29, 2); c.stroke();
    c.restore();
  }
}

/** A cotton floor mat: broad stripes, woven. */
function paintDari(c) {
  const w = 512, h = 128, bands = [['#c2255c', 34], ['#fff3dc', 14], ['#1c7ed6', 44], ['#fff3dc', 10], ['#f59f00', 30], ['#fff3dc', 14], ['#2f9e44', 40], ['#fff3dc', 10]];
  let x = 0, i = 0;
  while (x < w) { const [color, wide] = bands[i % bands.length]; c.fillStyle = color; c.fillRect(x, 0, wide, h); x += wide; i += 1; }
  for (let y = 0; y < h; y += 4) { c.fillStyle = (y / 4) % 2 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.1)'; c.fillRect(0, y, w, 2); }
  c.fillStyle = 'rgba(90,20,30,0.55)'; c.fillRect(0, 0, w, 5); c.fillRect(0, h - 5, w, 5);
}

/** Everything that hangs on the walls, on one sheet. */
const SHEET = { abc: [0, 0, 400, 500], deva: [400, 0, 400, 500], count: [800, 0, 224, 500], house: [0, 512, 250, 200], fish: [256, 512, 250, 200], flower: [512, 512, 250, 200], rainbow: [768, 512, 250, 200], board: [0, 720, 1024, 300] };
function paintSheet(c) {
  const card = ([x, y, w, h], title, color, font) => {
    c.fillStyle = '#fffdf6'; c.fillRect(x, y, w, h); c.strokeStyle = color; c.lineWidth = 10; c.strokeRect(x + 5, y + 5, w - 10, h - 10);
    c.fillStyle = color; c.fillRect(x + 5, y + 5, w - 10, 62); c.fillStyle = '#ffffff'; c.font = `bold 40px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(title, x + w / 2, y + 38);
  };
  const paints = ['#e8473f', '#1c7ed6', '#2f9e44', '#f08c00', '#9c36b5', '#0c8599'];
  const grid = ([x, y, w, h], list, across, font, size) => list.forEach((text, i) => {
    const cw = (w - 30) / across, rows = Math.ceil(list.length / across), ch = (h - 90) / rows;
    const gx = x + 15 + (i % across) * cw, gy = y + 74 + Math.floor(i / across) * ch;
    c.fillStyle = ['#fff0d6', '#e2f3ff', '#e6f7e6', '#ffe9ee'][(i + Math.floor(i / across)) % 4]; c.fillRect(gx + 3, gy + 3, cw - 6, ch - 6);
    c.fillStyle = paints[i % paints.length]; c.font = `bold ${size}px ${font}`; c.fillText(text, gx + cw / 2, gy + ch / 2 + 2);
  });
  card(SHEET.abc, 'A B C', '#1c7ed6', ROUND); grid(SHEET.abc, [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], 5, ROUND, 46);
  card(SHEET.deva, 'स्वर', '#c2255c', DEVA); grid(SHEET.deva, ['अ', 'आ', 'इ', 'ई', 'उ', 'ऊ', 'ए', 'ऐ', 'ओ', 'औ', 'अं', 'अः'], 3, DEVA, 62);
  card(SHEET.count, '1 2 3', '#2f9e44', ROUND);
  for (let n = 1; n <= 5; n += 1) {
    const [x, y] = SHEET.count, gy = y + 110 + (n - 1) * 82;
    c.fillStyle = paints[n % paints.length]; c.font = `bold 52px ${ROUND}`; c.fillText(String(n), x + 42, gy);
    for (let k = 0; k < n; k += 1) { c.fillStyle = '#e8473f'; c.beginPath(); c.arc(x + 92 + (k % 3) * 42, gy - 14 + Math.floor(k / 3) * 34, 14, 0, 7); c.fill(); c.fillStyle = '#2f9e44'; c.fillRect(x + 91 + (k % 3) * 42, gy - 34 + Math.floor(k / 3) * 34, 4, 9); }
  }
  const page = (name, sky, draw) => { const [x, y, w, h] = SHEET[name]; c.save(); c.fillStyle = '#ffffff'; c.fillRect(x, y, w, h); c.beginPath(); c.rect(x + 10, y + 10, w - 20, h - 20); c.clip(); c.fillStyle = sky; c.fillRect(x, y, w, h); c.translate(x, y); draw(); c.restore(); };
  const disc = (x, y, r, color) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  page('house', '#cdeefa', () => { c.fillStyle = '#7cc46a'; c.fillRect(0, 140, 250, 60); disc(200, 46, 24, '#f5c93c'); c.fillStyle = '#f2b632'; c.fillRect(60, 90, 96, 70); c.fillStyle = '#e8473f'; c.beginPath(); c.moveTo(44, 94); c.lineTo(108, 44); c.lineTo(172, 94); c.fill(); c.fillStyle = '#7a4a28'; c.fillRect(94, 118, 28, 42); });
  page('fish', '#a9dcf5', () => { c.fillStyle = '#f08c00'; c.beginPath(); c.ellipse(112, 100, 62, 38, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(168, 100); c.lineTo(214, 66); c.lineTo(214, 134); c.fill(); disc(80, 90, 8, '#ffffff'); disc(78, 90, 4, '#222222'); for (const [x, y, r] of [[40, 50, 8], [30, 78, 6], [52, 30, 5]]) { c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); } });
  page('flower', '#fff3c9', () => { c.strokeStyle = '#2f9e44'; c.lineWidth = 9; c.beginPath(); c.moveTo(125, 190); c.lineTo(125, 96); c.stroke(); for (let i = 0; i < 7; i += 1) disc(125 + Math.cos(i * 0.9) * 32, 76 + Math.sin(i * 0.9) * 32, 20, '#e64980'); disc(125, 76, 20, '#f5c93c'); c.fillStyle = '#2f9e44'; c.beginPath(); c.ellipse(154, 144, 28, 11, -0.5, 0, 7); c.fill(); });
  page('rainbow', '#e3f5ff', () => { ['#e8473f', '#f59f00', '#ffd43b', '#2f9e44', '#1c7ed6', '#9c36b5'].forEach((color, i) => { c.strokeStyle = color; c.lineWidth = 12; c.beginPath(); c.arc(125, 168, 112 - i * 12, Math.PI, 0); c.stroke(); }); c.fillStyle = '#7cc46a'; c.fillRect(0, 164, 250, 40); });
  // The teacher's timetable cloth, along the foot of the sheet: bright pockets with a letter in each.
  const [bx, by, bw, bh] = SHEET.board;
  c.fillStyle = '#2b4c8c'; c.fillRect(bx, by, bw, bh);
  for (let i = 0; i < 14; i += 1) { const x = bx + 22 + (i % 7) * 142, y = by + 20 + Math.floor(i / 7) * 136; c.fillStyle = paints[i % paints.length]; c.fillRect(x, y, 124, 118); c.fillStyle = '#fffdf6'; c.fillRect(x + 12, y + 12, 100, 84); c.fillStyle = paints[(i + 2) % paints.length]; c.font = `bold 58px ${i % 2 ? DEVA : ROUND}`; c.fillText(i % 2 ? ['क', 'ख', 'ग', 'घ', 'च', 'छ', 'ज'][(i - 1) / 2] : 'abcdefg'[i / 2], x + 62, y + 56); }
}

const skins = {};
const skin = (name, width, height, paint, rest) => (skins[name] ??= new THREE.MeshStandardMaterial({ map: painted(width, height, paint), metalness: 0, ...rest }));
const floorSkin = () => skin('floor', 512, 512, paintFloor, { roughness: 0.5 });
const handsSkin = () => skin('hands', 1024, 128, paintHands, { roughness: 0.9 });
const dariSkin = () => skin('dari', 512, 128, paintDari, { roughness: 0.95 });
function sheetSkin() {
  if (skins.sheet) return skins.sheet;
  const material = skin('sheet', 1024, 1024, paintSheet, { roughness: 0.75 });
  // Painted again once the school's own Devanagari letters have come.
  const face = new FontFace(FACE, 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)');
  face.load().then(
    () => { document.fonts.add(face); paintSheet(material.map.image.getContext('2d')); material.map.needsUpdate = true; },
    (error) => console.warn('[brightclassroom] could not load the writing face', error)
  );
  return material;
}

/** A long mat laid on the floor from `a` to `b` (its middle line), `wide` metres across; the picture goes round once every metre and a half. */
function runner([a, b], wide, y, out) {
  const dx = b[0] - a[0], dz = b[1] - a[1], long = Math.hypot(dx, dz), nx = (-dz / long) * (wide / 2), nz = (dx / long) * (wide / 2);
  const p = [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], u = long / 1.5;
  const uv = [[0, 0], [u, 0], [u, 1], [0, 1]];
  // Wound to face up whichever way the mat runs.
  const up = (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]) - (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) > 0;
  for (const i of up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { out.position.push(p[i][0], y, p[i][1]); out.normal.push(0, 1, 0); out.uv.push(...uv[i]); }
}

/* ----------------------------------------------------------------- room -- */

const NO_SHADOW = new Set(['walls', 'ceiling', 'floor', 'hands', 'pictures', 'shade', 'mats']);

AFRAME.registerComponent('brightclassroom', {
  ...direct,

  rebuild() {
    this.clear();
    this.meshes = {};
    direct.rebuild.call(this);
    for (const [name, mesh] of Object.entries(this.meshes)) {
      if (NO_SHADOW.has(name)) mesh.userData.castShadow = false;
      if (name === 'ceiling' || name === 'shade') mesh.userData.receiveShadow = false;
      this.el.setObject3D(name, mesh);
    }
  },

  parts() {
    const { room, dado, windows, board, mats, yours, seats } = classPlan();
    const { left: L, right: R, back: B, front: F, high: H, floor } = room;
    const T = 0.2, parts = [], plaster = [], chrome = [];
    const add = (...a) => parts.push(block(...a));
    const wall = (x0, x1, y0, y1, z0, z1) => {
      if (y0 < dado) plaster.push(block(x0, x1, y0, Math.min(dado, y1), z0, z1, LOWER));
      if (y1 > dado) plaster.push(block(x0, x1, Math.max(dado, y0), y1, z0, z1, UPPER));
    };

    /* The walls: the left one has the two windows in it. */
    wall(L - T, R + T, 0, H, B - T, B); wall(R, R + T, 0, H, B, F); wall(L - T, R + T, 0, H, F, F + T);
    let from = B;
    for (const [z0, z1] of windows.spans) { wall(L - T, L, 0, H, from, z0); wall(L - T, L, 0, windows.low, z0, z1); wall(L - T, L, windows.high, H, z0, z1); from = z1; }
    wall(L - T, L, 0, H, from, F);
    for (const [z0, z1] of windows.spans) {
      add(L - T, L + 0.09, windows.low - 0.05, windows.low, z0 - 0.05, z1 + 0.05, '#ffffff');
      for (const [a, b] of [[z0 - 0.05, z0], [z1, z1 + 0.05]]) add(L - 0.02, L + 0.02, windows.low, windows.high + 0.05, a, b, '#ffffff');
      add(L - 0.02, L + 0.02, windows.high, windows.high + 0.05, z0 - 0.05, z1 + 0.05, '#ffffff');
      const rail = windows.high + 0.16;
      chrome.push(rod([L + 0.08, rail, z0 - 0.24], [L + 0.08, rail, z1 + 0.24], 0.011, STEEL, 8));
      for (const [a, b] of [[z0 - 0.2, z0 + 0.1], [z1 - 0.1, z1 + 0.2]]) parts.push(sideCurtain(L + 0.08, a, b, rail, windows.low - 0.16, '#ffa94d', 6));
      // A pot of flowers on the sill of the far one.
      if (z0 < -5) { parts.push(drum(0.055, 0.042, 0.09, L + 0.02, windows.low + 0.045, z0 + 0.18, '#c2543a', {}, 16)); for (let i = 0; i < 9; i += 1) { const a = i * 2.4, r = 0.05 * Math.sqrt(i / 9); parts.push(rod([L + 0.02, windows.low + 0.08, z0 + 0.18], [L + 0.02 + Math.cos(a) * r, windows.low + 0.2 + 0.02 * (i % 3), z0 + 0.18 + Math.sin(a) * r], 0.004, '#2f9e44', 4)); parts.push({ geometry: new THREE.IcosahedronGeometry(0.02, 1), matrix: place(L + 0.02 + Math.cos(a) * r, windows.low + 0.215 + 0.02 * (i % 3), z0 + 0.18 + Math.sin(a) * r), color: ['#e64980', '#ffd43b', '#ffffff'][i % 3] }); } }
    }

    /* The painted hands, along the line where the two colours meet. */
    const ribbon = { position: [], normal: [], uv: [] }, low = dado - 0.02, high = dado + 0.2;
    for (const [a, b, face] of [[[L, B + 0.008], [R, B + 0.008], [0, 1]], [[R - 0.008, B], [R - 0.008, F], [-1, 0]], [[L + 0.008, F], [L + 0.008, B], [1, 0]]]) {
      const u = Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.76;
      for (const [p, y, s, v] of [[a, low, 0, 0], [b, low, u, 0], [b, high, u, 1], [a, low, 0, 0], [b, high, u, 1], [a, high, 0, 1]]) { ribbon.position.push(p[0], y, p[1]); ribbon.normal.push(face[0], 0, face[1]); ribbon.uv.push(s, v); }
    }
    this.meshes.hands = new THREE.Mesh(laid(ribbon.position, ribbon.normal, ribbon.uv), handsSkin());

    /* The board's frame, its ledge with chalk on it and the duster. What is on the board is drawn by classlife.js. */
    const rim = 0.07, bz = B + 0.005;
    add(board.left - rim, board.right + rim, board.high, board.high + rim, bz, board.z + 0.025, WOOD); add(board.left - rim, board.right + rim, board.low - rim, board.low, bz, board.z + 0.025, WOOD);
    add(board.left - rim, board.left, board.low, board.high, bz, board.z + 0.025, WOOD); add(board.right, board.right + rim, board.low, board.high, bz, board.z + 0.025, WOOD);
    add(board.left - rim, board.right + rim, board.low - rim - 0.025, board.low - rim, bz, board.z + 0.12, WOOD);
    ['#ffffff', '#ffd43b', '#ff8787', '#74c0fc'].forEach((color, i) => parts.push({ geometry: new THREE.CylinderGeometry(0.008, 0.008, 0.07, 7), matrix: place(board.left + 0.3 + i * 0.11, board.low - rim + 0.008, board.z + 0.07, { rz: Math.PI / 2, ry: 0.2 * i }), color }));
    parts.push(box(0.15, 0.045, 0.06, board.right - 0.35, board.low - rim + 0.022, board.z + 0.07, '#7a4a28'), box(0.15, 0.015, 0.062, board.right - 0.35, board.low - rim + 0.007, board.z + 0.07, '#f4f1e6'));
    // The low step the teacher stands on to reach it.
    add(board.left - 0.1, board.right + 0.15, floor, floor + 0.1, B, B + 0.92, PALE); add(board.left - 0.1, board.right + 0.15, floor + 0.1, floor + 0.112, B, B + 0.935, '#c68d48');

    /* The mats, the child's own among them, and in front of everybody a slate or an open book. */
    const cloth = { position: [], normal: [], uv: [] };
    runner(mats.left, mats.wide, floor + 0.012, cloth); runner(mats.right, mats.wide, floor + 0.012, cloth);
    runner([[yours.x - yours.wide / 2, yours.z], [yours.x + yours.wide / 2, yours.z]], yours.deep, floor + 0.012, cloth);
    this.meshes.mats = new THREE.Mesh(laid(cloth.position, cloth.normal, cloth.uv), dariSkin());
    const onMat = floor + 0.014;
    const slate = (x, z, ry) => parts.push(box(0.24, 0.012, 0.17, x, onMat + 0.008, z, PALE, { ry }), box(0.205, 0.0135, 0.135, x, onMat + 0.0085, z, '#2c3b36', { ry }), box(0.05, 0.006, 0.008, x + 0.15, onMat + 0.005, z + 0.05, '#ffffff', { ry: ry + 0.5 }));
    const book = (x, z, ry, color) => { for (const s of [-1, 1]) { const dx = Math.cos(ry) * s * 0.068, dz = -Math.sin(ry) * s * 0.068; parts.push(box(0.136, 0.01, 0.18, x + dx, onMat + 0.006, z + dz, color, { ry }), box(0.128, 0.014, 0.17, x + dx, onMat + 0.013, z + dz, '#fffdf4', { ry, rz: s * 0.06 }), box(0.07, 0.002, 0.05, x + dx, onMat + 0.023, z + dz - 0.03, s > 0 ? '#f59f00' : '#1c7ed6', { ry, rz: s * 0.06 })); } };
    seats.forEach(({ x, z }, i) => { const inward = -Math.sign(x), px = x + inward * 0.46; if (i % 2) book(px, z + 0.04, inward * 1.45, ['#e8473f', '#2f9e44', '#9c36b5'][i % 3]); else slate(px, z + 0.04, inward * 1.45); });
    slate(yours.x, yours.z - 0.02, 0.12);

    /* Along the right wall: a low bookcase full of books and toys. */
    const sx = R - 0.34, shelfTop = 0.74;
    for (const z of [-3.9, -3.05, -2.2]) add(sx, R, floor, shelfTop, z - 0.015, z + 0.015, PALE);
    for (const y of [floor + 0.04, 0.38, shelfTop]) add(sx, R, y - 0.02, y, -3.9, -2.2, PALE);
    add(R - 0.02, R, floor, shelfTop, -3.9, -2.2, '#c68d48');
    const spines = ['#e8473f', '#1c7ed6', '#ffd43b', '#2f9e44', '#9c36b5', '#f08c00', '#0c8599', '#e64980'];
    for (let i = 0; i < 17; i += 1) { const tall = 0.2 + 0.07 * whim(i, 2), wide = 0.03 + 0.018 * whim(i, 5); parts.push(box(0.18, tall, wide, sx + 0.13, 0.38 + tall / 2, -3.84 + i * 0.046, spines[i % 8], { rx: i === 16 ? 0.2 : 0 })); }
    const tub = (z, color) => parts.push(pot([[0.0005, 0], [0.12, 0], [0.145, 0.16], [0.137, 0.16], [0.11, 0.012], [0.0005, 0.012]], sx + 0.17, 0.38, z, color, {}, 20));
    tub(-2.84, '#1c7ed6'); tub(-2.45, '#f59f00');
    for (let i = 0; i < 14; i += 1) parts.push(box(0.055, 0.055, 0.055, sx + 0.17 + (whim(i, 1) - 0.5) * 0.15, 0.5 + 0.05 * whim(i, 4), (i % 2 ? -2.84 : -2.45) + (whim(i, 2) - 0.5) * 0.16, spines[i % 8], { ry: i, rx: i * 0.7 }));
    for (const [z, r, color] of [[-3.62, 0.1, '#e8473f'], [-3.3, 0.085, '#ffd43b'], [-2.6, 0.11, '#2f9e44']]) { parts.push({ geometry: new THREE.SphereGeometry(r, 18, 14), matrix: place(sx + 0.16, floor + 0.04 + r, z), color }, { geometry: new THREE.TorusGeometry(r * 0.985, r * 0.1, 8, 26), matrix: place(sx + 0.16, floor + 0.04 + r, z, { ry: 1.2, rx: 0.5 }), color: '#ffffff' }); }
    // Rings on a post, and a globe, on the top of it.
    spines.slice(0, 6).forEach((color, i) => parts.push({ geometry: new THREE.TorusGeometry(0.075 - i * 0.008, 0.02, 8, 22), matrix: place(sx + 0.17, shelfTop + 0.02 + i * 0.034, -2.42, { rx: Math.PI / 2 }), color }));
    parts.push(drum(0.07, 0.08, 0.02, sx + 0.17, shelfTop + 0.01, -3.62, WOOD, {}, 20), rod([sx + 0.17, shelfTop, -3.62], [sx + 0.17, shelfTop + 0.06, -3.62], 0.012, WOOD, 8), { geometry: new THREE.SphereGeometry(0.12, 24, 18), matrix: place(sx + 0.17, shelfTop + 0.17, -3.62), color: '#2f8fd0' });
    [[0.5, 0.35, 0.06], [2.0, 0.1, 0.075], [3.4, 0.45, 0.06], [4.4, -0.3, 0.055], [5.5, 0.15, 0.065], [2.6, -0.5, 0.045]].forEach(([turn, up, r]) => parts.push({ geometry: new THREE.SphereGeometry(r, 10, 8), matrix: place(sx + 0.17 + Math.cos(turn) * Math.cos(up) * 0.073, shelfTop + 0.17 + Math.sin(up) * 0.073, -3.62 + Math.sin(turn) * Math.cos(up) * 0.073), color: '#5fae4c' }));

    /* The teacher's corner: a table with her books and a jar of flowers; the water pot on its stand. */
    const tx = 2.55, tz = B + 0.62;
    for (const x of [-0.5, 0.5]) for (const z of [-0.24, 0.24]) add(tx + x - 0.025, tx + x + 0.025, floor, 0.7, tz + z - 0.025, tz + z + 0.025, WOOD);
    add(tx - 0.56, tx + 0.56, 0.7, 0.735, tz - 0.3, tz + 0.3, PALE);
    ['#e8473f', '#1c7ed6', '#ffd43b'].forEach((color, i) => parts.push(box(0.25, 0.035, 0.18, tx - 0.28, 0.755 + i * 0.037, tz, color, { ry: 0.12 * (i - 1) })));
    parts.push({ geometry: new THREE.SphereGeometry(0.042, 14, 10), matrix: place(tx - 0.02, 0.775, tz + 0.12), color: '#d42a20' }, rod([tx - 0.02, 0.81, tz + 0.12], [tx - 0.005, 0.84, tz + 0.12], 0.004, '#5a3a1c', 5));
    parts.push(pot([[0.0005, 0], [0.04, 0], [0.055, 0.07], [0.032, 0.14], [0.04, 0.16]], tx + 0.3, 0.735, tz, '#ffffff', {}, 20));
    for (let i = 0; i < 11; i += 1) { const a = i * 2.4, r = 0.11 * Math.sqrt((i + 0.5) / 11), y = 1.04 - r * 0.5; parts.push(rod([tx + 0.3, 0.88, tz], [tx + 0.3 + Math.cos(a) * r, y, tz + Math.sin(a) * r], 0.004, '#2f9e44', 4), { geometry: new THREE.IcosahedronGeometry(0.03, 1), matrix: place(tx + 0.3 + Math.cos(a) * r, y + 0.015, tz + Math.sin(a) * r), color: i % 2 ? '#f59f00' : '#f76707' }); }

    /* The class's own drawings on a string over the bookcase, with pegs. */
    const P = (name, a, b, y0, y1, face) => [SHEET[name], a, b, y0, y1, face];
    chrome.push(rod([R - 0.03, 2.0, -4.6], [R - 0.03, 2.0, -1.5], 0.005, STEEL, 5));
    const pictures = [
      P('abc', [-2.85, B + 0.014], [-2.2, B + 0.014], 1.18, 1.99, [0, 1]),
      P('deva', [1.78, B + 0.014], [2.43, B + 0.014], 1.18, 1.99, [0, 1]), P('count', [2.55, B + 0.014], [2.92, B + 0.014], 1.18, 1.99, [0, 1]),
      P('board', [R - 0.014, -4.95], [R - 0.014, -4.1], 1.24, 1.49, [-1, 0]),
    ];
    ['house', 'fish', 'flower', 'rainbow'].forEach((name, i) => { const z = -4.35 + i * 0.68; pictures.push(P(name, [R - 0.04, z], [R - 0.04, z + 0.5], 1.56, 1.96, [-1, 0])); for (const s of [0.08, 0.42]) parts.push(box(0.02, 0.06, 0.022, R - 0.035, 1.97, z + s, '#f59f00')); });
    this.meshes.pictures = new THREE.Mesh(fromSheet(pictures, 1024), sheetSkin());

    this.meshes.walls = new THREE.Mesh(textured(plaster, 2.6), builtMaterial());
    this.meshes.ceiling = new THREE.Mesh(mergeParts([block(L - T, R + T, H, H + 0.1, B - T, F + T, CEILING)]), ceilingMaterial());
    this.meshes.floor = floorOf(L, R, B, F, floor, 1.4, floorSkin());
    this.meshes.chrome = new THREE.Mesh(mergeParts(chrome), chromeMaterial());
    const bands = corners(room);
    bands.push([[sx, floor + 0.004, -3.9], [sx, floor + 0.004, -2.2], [-1, 0, 0], 0.35, 0.34]);
    this.meshes.shade = shade(bands);
    return parts;
  },

  clear() {
    for (const name of Object.keys(this.meshes ?? {})) { this.el.getObject3D(name)?.geometry.dispose(); this.el.removeObject3D(name); }
  },

  remove() {
    direct.remove.call(this);
    this.clear();
  },
});
