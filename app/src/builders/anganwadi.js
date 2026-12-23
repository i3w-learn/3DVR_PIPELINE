/**
 * An anganwadi: the one-room village school a three-year-old goes to.
 *
 * The `building` builder makes a block of flats with a sign on it, and a
 * child from a village has never been to school in one. Theirs is a single
 * room under a tiled roof with a veranda in front, cream walls with a dark
 * band along the foot of them, a board on the porch with the name in their
 * own script, pictures painted on the front wall, and everybody's chappals
 * in a row by the door. So this is that, and it has an inside: the lesson
 * carries the child in through the door, and a door that opens on nothing
 * is a painted door.
 *
 * ## Four meshes
 *
 * The walls, floors and woodwork are plastered: the same plaster picture
 * every built thing in the app wears (merge-boxes.js), tinted cream or
 * red or brown, so a wall has the grain of a wall and is not a sheet of
 * coloured card. The roof is rows of clay tiles, painted here once. The
 * small things in the room (toys, books, the water pot, the paper flags)
 * are plain coloured shapes, baked into one mesh. And everything with a
 * picture or writing on it (the name board, the wall painting, the charts,
 * the mat, the rangoli) is a flat card, and all the cards share ONE picture
 * that is painted here, in the headset, when the school is built: nothing is
 * downloaded, and the writing is real Devanagari from the face the app
 * already carries. The blackboard is its own builder (`schoolboard`) so a
 * lesson can ring it and name it; it is one more card from the same picture.
 *
 * The builder's own middle is the doorstep, and +z is out into the yard.
 */

import { lessonSeconds } from './lesson-seconds.js';
import { builtMaterial } from './merge-boxes.js';
import { beat, CIRCLE, DOOR_Z, ROOM } from './school-plan.js';
import { direct, mergeParts, place, rod } from './terrain.js';

const CREAM = '#f6e7b6', BAND = '#b9573f', WOOD = '#7a5236', BLUE = '#2f7d8f', TILE = '#b4553a';
// The floor of the room is a light terracotta and the veranda a warm stone:
// a dark red floor under seated children swallowed them, and grey cement was
// the one cold thing in a warm picture.
const FLOOR = '#e3a781', CEMENT = '#e6d6b8', WHITE = '#f7f4ea', CEILING = '#fff1cf';

const box = (w, h, d, x, y, z, color, turn = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turn), color });

/** The toy and book shelf: where its middle is along the back wall, and how long it is. */
const SHELF = { x: -2.95, long: 2.3 };

/* ---------------------------------------------------------------- paint -- */

const SIZE = 1024;

/** Where each card's picture is on the shared sheet: x, y, width, height, from the top left. */
const SHEET = {
  sign: [0, 0, 768, 112],
  mural: [0, 112, 768, 400],
  board: [0, 512, 640, 352],
  vowels: [768, 0, 256, 336],
  numbers: [768, 336, 256, 336],
  shapes: [656, 680, 256, 336],
  rangoli: [0, 864, 160, 160],
  mat: [160, 864, 160, 160],
  welcome: [320, 880, 320, 96],
};

const FACE = 'SchoolDevanagari';
const WRITING = `"${FACE}", "Noto Sans Devanagari", sans-serif`;
let sheet = null;

/** A petal-and-dot flower, for the wall and the rangoli. */
function flower(c, x, y, r, petal, heart) {
  c.fillStyle = petal;
  for (let i = 0; i < 6; i += 1) {
    c.beginPath();
    c.arc(x + Math.cos((i * Math.PI) / 3) * r, y + Math.sin((i * Math.PI) / 3) * r, r * 0.62, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = heart;
  c.beginPath(); c.arc(x, y, r * 0.55, 0, Math.PI * 2); c.fill();
}

/** A chart: a title band and a grid of big characters, each in its own coloured square. */
function chart(c, [x, y, w, h], title, cells, across, colours) {
  c.fillStyle = '#fffdf2'; c.fillRect(x, y, w, h);
  c.fillStyle = '#c8323f'; c.fillRect(x, y, w, 44);
  c.fillStyle = '#ffffff'; c.font = `30px ${WRITING}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(title, x + w / 2, y + 24);
  const down = Math.ceil(cells.length / across);
  const cw = (w - 12) / across, ch = (h - 56) / down;
  cells.forEach((cell, i) => {
    const cx = x + 6 + (i % across) * cw, cy = y + 50 + Math.floor(i / across) * ch;
    c.fillStyle = colours[i % colours.length];
    c.fillRect(cx + 3, cy + 3, cw - 6, ch - 6);
    c.fillStyle = '#2a2320'; c.font = `${Math.floor(Math.min(cw, ch) * 0.62)}px ${WRITING}`;
    c.fillText(cell, cx + cw / 2, cy + ch / 2 + 2);
  });
}

function paintSheet(c) {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, SIZE, SIZE);
  c.textAlign = 'center'; c.textBaseline = 'middle';

  // The name board: white letters on maroon, a yellow line round it.
  let [x, y, w, h] = SHEET.sign;
  c.fillStyle = '#7c1f2e'; c.fillRect(x, y, w, h);
  c.strokeStyle = '#f2c230'; c.lineWidth = 6; c.strokeRect(x + 8, y + 8, w - 16, h - 16);
  c.fillStyle = '#fff8e6'; c.font = `66px ${WRITING}`;
  c.fillText('अंगणवाडी केंद्र', x + w / 2, y + h / 2 + 4);

  // The painting on the front wall: sky, a hill, the sun, a rainbow, flowers.
  [x, y, w, h] = SHEET.mural;
  c.fillStyle = '#bfe4f2'; c.fillRect(x, y, w, h);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  ['#e8473f', '#f28c28', '#f5d43c', '#59b55a', '#3f8fd6', '#7b5cc4'].forEach((colour, i) => {
    c.strokeStyle = colour; c.lineWidth = 15;
    c.beginPath(); c.arc(x + w * 0.6, y + h * 0.98, 300 - i * 15, Math.PI, 0); c.stroke();
  });
  c.fillStyle = '#f5d43c'; c.beginPath(); c.arc(x + 96, y + 92, 50, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#f5b83c'; c.lineWidth = 8;
  for (let i = 0; i < 12; i += 1) {
    const a = (i * Math.PI) / 6;
    c.beginPath(); c.moveTo(x + 96 + Math.cos(a) * 62, y + 92 + Math.sin(a) * 62); c.lineTo(x + 96 + Math.cos(a) * 84, y + 92 + Math.sin(a) * 84); c.stroke();
  }
  c.fillStyle = '#7cc46a'; c.beginPath(); c.ellipse(x + w * 0.3, y + h * 1.12, w * 0.75, h * 0.42, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#5fae58'; c.beginPath(); c.ellipse(x + w * 0.85, y + h * 1.15, w * 0.5, h * 0.4, 0, 0, Math.PI * 2); c.fill();
  [[70, '#e8473f'], [170, '#f28c28'], [300, '#d9487a'], [455, '#f5d43c'], [575, '#e8473f'], [690, '#7b5cc4']].forEach(([fx, colour], i) => {
    const fy = y + h - 62 - (i % 2) * 16;
    c.strokeStyle = '#3f8a45'; c.lineWidth = 6; c.beginPath(); c.moveTo(x + fx, fy); c.lineTo(x + fx, y + h); c.stroke();
    flower(c, x + fx, fy, 15, colour, '#fff3b0');
  });
  c.restore();
  c.fillStyle = '#7c1f2e'; c.font = `60px ${WRITING}`;
  c.fillText('हसत खेळत शिकूया', x + w * 0.56, y + 150);

  // The blackboard: the first letters, the first numbers, and a chalk sun.
  [x, y, w, h] = SHEET.board;
  c.fillStyle = '#1f3d33'; c.fillRect(x, y, w, h);
  c.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 26; i += 1) c.fillRect(x + ((i * 97) % w), y + ((i * 53) % h), 120, 9);
  c.fillStyle = '#fbfbf2'; c.font = `112px ${WRITING}`;
  c.fillText('अ  आ  इ  ई', x + w * 0.44, y + 106);
  c.fillStyle = '#f7e27a'; c.font = `100px ${WRITING}`;
  c.fillText('१  २  ३  ४  ५', x + w * 0.44, y + 262);
  c.strokeStyle = '#f7e27a'; c.lineWidth = 5;
  c.beginPath(); c.arc(x + w - 62, y + 62, 28, 0, Math.PI * 2); c.stroke();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    c.beginPath(); c.moveTo(x + w - 62 + Math.cos(a) * 36, y + 62 + Math.sin(a) * 36); c.lineTo(x + w - 62 + Math.cos(a) * 50, y + 62 + Math.sin(a) * 50); c.stroke();
  }
  flower(c, x + w - 62, y + h - 70, 14, '#f3a6c0', '#fbfbf2');

  const tints = ['#ffd9d2', '#ffe9b8', '#d9f0c8', '#cfe8f7', '#e6dafa', '#ffdcee'];
  chart(c, SHEET.vowels, 'स्वर', ['अ', 'आ', 'इ', 'ई', 'उ', 'ऊ', 'ए', 'ऐ', 'ओ', 'औ', 'अं', 'अः'], 3, tints);
  chart(c, SHEET.numbers, 'अंक', ['१', '२', '३', '४', '५', '६', '७', '८', '९', '१०'], 2, tints);

  // Shapes and colours: a round one, a square one, one with three corners, a star.
  [x, y, w, h] = SHEET.shapes;
  c.fillStyle = '#fffdf2'; c.fillRect(x, y, w, h);
  c.fillStyle = '#2f7d8f'; c.fillRect(x, y, w, 44);
  c.fillStyle = '#ffffff'; c.font = `30px ${WRITING}`; c.fillText('आकार', x + w / 2, y + 24);
  c.fillStyle = '#e8473f'; c.beginPath(); c.arc(x + 68, y + 122, 46, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#3f8fd6'; c.fillRect(x + 142, y + 76, 92, 92);
  c.fillStyle = '#59b55a'; c.beginPath(); c.moveTo(x + 68, y + 198); c.lineTo(x + 118, y + 292); c.lineTo(x + 18, y + 292); c.fill();
  c.fillStyle = '#f5b83c'; c.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 22 : 52;
    c.lineTo(x + 188 + Math.cos(a) * r, y + 246 + Math.sin(a) * r);
  }
  c.fill();

  // A rangoli for the doorstep: dots and petals in white, red and yellow.
  [x, y, w, h] = SHEET.rangoli;
  c.fillStyle = '#b9b2a4'; c.fillRect(x, y, w, h);
  for (let ring = 0; ring < 3; ring += 1) {
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4 + ring * 0.39, r = 26 + ring * 20;
      flower(c, x + 80 + Math.cos(a) * r, y + 80 + Math.sin(a) * r, 5 + ring, ['#ffffff', '#e8473f', '#f5d43c'][ring], '#ffffff');
    }
  }
  flower(c, x + 80, y + 80, 12, '#e8473f', '#f5d43c');

  // The mat the class sits on: a striped cotton durrie.
  [x, y, w, h] = SHEET.mat;
  ['#c8323f', '#f2c230', '#2f7d8f', '#f7f0dc', '#e8642c', '#3f9e5c', '#f7f0dc', '#7b5cc4'].forEach((colour, i, all) => {
    c.fillStyle = colour; c.fillRect(x, y + (i * h) / all.length, w, h / all.length + 1);
  });
  c.strokeStyle = '#7c1f2e'; c.lineWidth = 6; c.strokeRect(x + 3, y + 3, w - 6, h - 6);

  // "Welcome", over the door.
  [x, y, w, h] = SHEET.welcome;
  c.fillStyle = '#fff3c4'; c.fillRect(x, y, w, h);
  c.strokeStyle = '#e8642c'; c.lineWidth = 5; c.strokeRect(x + 5, y + 5, w - 10, h - 10);
  c.fillStyle = '#c8323f'; c.font = `58px ${WRITING}`; c.fillText('सुस्वागतम्', x + w / 2, y + h / 2 + 4);
}

/**
 * The one picture every card is cut from, and the material that shows it.
 * Painted once, and again when the Devanagari face has arrived: until then
 * the headset's own face stands in, so the board is never blank.
 */
function paint() {
  if (sheet) return sheet;

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  paintSheet(context);

  const face = new FontFace(FACE, 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)');
  face.load().then(() => {
    document.fonts.add(face);
    paintSheet(context);
    texture.needsUpdate = true;
  }).catch((error) => console.error(`[anganwadi] could not load the writing face`, error));

  sheet = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.92, metalness: 0 });
  return sheet;
}

/**
 * Cards, as one mesh. Each is `[name on the sheet, width, height, matrix]`:
 * a card stands upright facing +z until its matrix says otherwise.
 */
function cards(list) {
  const position = [], normal = [], uv = [];
  const corner = new THREE.Vector3(), facing = new THREE.Vector3();

  for (const [name, w, h, matrix] of list) {
    const [sx, sy, sw, sh] = SHEET[name];
    // A hair inside the edge of its picture, so the one beside it never shows.
    const u0 = (sx + 1) / SIZE, u1 = (sx + sw - 1) / SIZE, v0 = 1 - (sy + sh - 1) / SIZE, v1 = 1 - (sy + 1) / SIZE;
    const at = [[-w / 2, -h / 2, u0, v0], [w / 2, -h / 2, u1, v0], [w / 2, h / 2, u1, v1], [-w / 2, h / 2, u0, v1]];
    facing.set(0, 0, 1).transformDirection(matrix);
    for (const i of [0, 1, 2, 0, 2, 3]) {
      corner.set(at[i][0], at[i][1], 0).applyMatrix4(matrix);
      position.push(corner.x, corner.y, corner.z);
      normal.push(facing.x, facing.y, facing.z);
      uv.push(at[i][2], at[i][3]);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(geometry, paint());
  mesh.receiveShadow = true;
  // A card casts nothing: it lies on the wall it is painted on.
  mesh.userData.castShadow = false;
  return mesh;
}

/* ------------------------------------------------------------- building -- */

/**
 * Parts baked into one mesh that a picture can be laid on: each face is
 * given its place on the picture from where it is in the world, `tile`
 * metres to one whole picture, so the grain runs on across every block of a
 * wall and is the same size on all of them.
 */
export function textured(parts, tile) {
  const geometry = mergeParts(parts);
  const at = geometry.getAttribute('position'), facing = geometry.getAttribute('normal');
  const uv = new Float32Array(at.count * 2);
  for (let i = 0; i < at.count; i += 1) {
    const ax = Math.abs(facing.getX(i)), ay = Math.abs(facing.getY(i)), az = Math.abs(facing.getZ(i));
    // Looked at from above, from the side, or from the front.
    const [u, v] = ay >= ax && ay >= az ? [at.getX(i), at.getZ(i)] : ax >= az ? [at.getZ(i), at.getY(i)] : [at.getX(i), at.getY(i)];
    uv[i * 2] = u / tile;
    uv[i * 2 + 1] = v / tile;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

/**
 * Clay roof tiles, the half-round kind laid in rows: painted once, four
 * tiles across and four rows down, and repeated over the whole roof. Each
 * tile is lighter along its back and dark in the gutter beside it, and no
 * two are quite the same red, as on a roof that has seen a few monsoons.
 */
let roofing = null;
function tiled() {
  if (roofing) return roofing;
  const size = 256, n = 4, cell = size / n;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  for (let row = 0; row < n; row += 1) {
    for (let col = 0; col < n; col += 1) {
      const x = col * cell, y = row * cell;
      const whim = Math.sin((row * 7 + col * 13 + 1) * 12.9898) * 43758.5453;
      const tint = 0.88 + (whim - Math.floor(whim)) * 0.24;
      const round = c.createLinearGradient(x, 0, x + cell, 0);
      const red = (k) => `rgb(${Math.round(255 * k * tint)}, ${Math.round(255 * k * tint)}, ${Math.round(255 * k * tint)})`;
      round.addColorStop(0, red(0.5)); round.addColorStop(0.16, red(0.82)); round.addColorStop(0.5, red(1)); round.addColorStop(0.84, red(0.8)); round.addColorStop(1, red(0.46));
      c.fillStyle = round; c.fillRect(x, y, cell, cell);
      // The lip of the row above, and its shadow on this one.
      const lip = c.createLinearGradient(0, y, 0, y + cell);
      lip.addColorStop(0, 'rgba(0,0,0,0.5)'); lip.addColorStop(0.14, 'rgba(0,0,0,0.08)'); lip.addColorStop(0.9, 'rgba(255,255,255,0.06)'); lip.addColorStop(1, 'rgba(255,255,255,0.16)');
      c.fillStyle = lip; c.fillRect(x, y, cell, cell);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  // The same picture, read as height: the backs of the tiles stand up a little.
  roofing = new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, vertexColors: true, roughness: 0.88, metalness: 0 });
  return roofing;
}

/** A flat wall in the shape of a gable end: the corners are [z, y] pairs. */
function gable(x, corners, color) {
  const position = [], normal = [];
  for (let i = 1; i < corners.length - 1; i += 1) {
    // Each piece twice, once facing each way: it is seen from the yard and
    // (through the gap under the tiles) from the veranda.
    for (const order of [[0, i, i + 1], [0, i + 1, i]]) {
      for (const c of order) {
        position.push(x, corners[c][1], corners[c][0]);
        normal.push(Math.sign(x), 0, 0);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  return { geometry, color };
}

AFRAME.registerComponent('anganwadi', {
  schema: {
    wall: { type: 'color', default: CREAM },
    band: { type: 'color', default: BAND },
    roof: { type: 'color', default: TILE },
    /** The painted name board on the front of the roof. A lesson that hangs the school's name there in letters of its own says false. */
    board: { type: 'boolean', default: true },
  },

  ...direct,

  rebuild() {
    direct.rebuild.call(this);
    for (const name of ['paint', 'walls', 'roof', 'ceiling', 'soffit']) this.el.getObject3D(name)?.geometry.dispose();
    this.el.setObject3D('paint', cards(this.cards()));
    // The ceiling is its own mesh, and gives a little light of its own: it
    // faces the floor, so the sky never reaches it, and a cream ceiling lit
    // by nothing is a grey lid on the room.
    const ceiling = new THREE.Mesh(
      new THREE.BoxGeometry(ROOM.wide, 0.08, ROOM.deep),
      new THREE.MeshStandardMaterial({ color: CEILING, emissive: CEILING, emissiveIntensity: 0.5, roughness: 1, metalness: 0 })
    );
    ceiling.position.set(0, ROOM.high + 0.04, -ROOM.deep / 2);
    ceiling.userData.castShadow = false;
    this.el.setObject3D('ceiling', ceiling);
    // The same over the veranda, under the tiles: from the door the underside
    // of a tiled roof was a dark lid across the top of the picture.
    const soffit = new THREE.Mesh(new THREE.BoxGeometry(ROOM.wide + 0.5, 0.05, ROOM.veranda + 0.2), ceiling.material);
    soffit.position.set(0, ROOM.high - 0.14, (ROOM.veranda + 0.2) / 2);
    soffit.userData.castShadow = false;
    this.el.setObject3D('soffit', soffit);
    this.el.setObject3D('walls', new THREE.Mesh(textured(this.skins.plaster, 2.6), builtMaterial()));
    this.el.setObject3D('roof', new THREE.Mesh(textured(this.skins.tiles, 1.2), tiled()));

    // What the ring goes round when a lesson names the school: the doorstep.
    if (!this.step) {
      this.step = new THREE.Object3D();
      this.step.position.set(0, 0, ROOM.veranda * 0.55);
      this.el.object3D.add(this.step);
    }
  },

  remove() {
    direct.remove.call(this);
    for (const name of ['paint', 'walls', 'roof', 'ceiling', 'soffit']) {
      this.el.getObject3D(name)?.geometry.dispose();
      this.el.removeObject3D(name);
    }
  },

  highlightAnchor() {
    return { object3D: this.step, radius: 1.25, thickness: 0.035 };
  },

  parts() {
    const { wall, band, roof } = this.data;
    const { wide, deep, high, door, doorHigh, veranda, floor } = ROOM;
    const half = wide / 2, t = 0.2, dado = 0.72;
    const parts = [];
    const add = (...a) => parts.push(box(...a));
    // What is plastered, and what is tiled: each its own mesh (see `rebuild`).
    const plaster = [], tiles = [];
    const build = (...a) => plaster.push(box(...a));
    this.skins = { plaster, tiles };

    // A stretch of wall along x (the front and the back) or along z (the
    // sides), from height `y0` to `y1`: the dark band at its foot, cream above.
    const run = (alongX, from, to, at, y0 = 0, y1 = high) => {
      const length = Math.abs(to - from), mid = (from + to) / 2;
      const piece = (lo, hi, color) => {
        if (hi - lo < 0.01) return;
        if (alongX) build(length, hi - lo, t, mid, (lo + hi) / 2, at, color);
        else build(t, hi - lo, length, at, (lo + hi) / 2, mid, color);
      };
      piece(y0, Math.min(y1, dado), band);
      piece(Math.max(y0, dado), y1, wall);
    };

    // A window: the frame, the bars, and two shutters folded back on the wall.
    const sill = 1.0, head = 2.2;
    const window_ = (alongX, mid, at, out) => {
      const w = 1.6;
      const bar = (offset) => (alongX ? add(0.035, head - sill, 0.035, mid + offset, (sill + head) / 2, at, '#3b3f45') : add(0.035, head - sill, 0.035, at, (sill + head) / 2, mid + offset, '#3b3f45'));
      for (const offset of [-0.48, -0.16, 0.16, 0.48]) bar(offset);
      for (const [y, tall] of [[sill - 0.04, 0.08], [head + 0.04, 0.08]]) {
        if (alongX) build(w + 0.16, tall, t + 0.08, mid, y, at, WOOD);
        else build(t + 0.08, tall, w + 0.16, at, y, mid, WOOD);
      }
      for (const s of [-1, 1]) {
        if (alongX) build(w / 2, head - sill, 0.04, mid + s * (w * 0.75 + 0.03), (sill + head) / 2, at + out * (t / 2 + 0.03), BLUE);
        else build(0.04, head - sill, w / 2, at + out * (t / 2 + 0.03), (sill + head) / 2, mid + s * (w * 0.75 + 0.03), BLUE);
      }
    };

    // The front: a window on the left, the door, and a clear wall for the painting.
    const front = -t / 2, wl = -4.3, wr = -2.7;
    run(true, -half, wl, front);
    run(true, wl, wr, front, 0, sill);
    run(true, wl, wr, front, head, high);
    run(true, wr, -door / 2, front);
    run(true, -door / 2, door / 2, front, doorHigh, high);
    run(true, door / 2, half, front);
    window_(true, (wl + wr) / 2, front, 1);

    // The sides, each with a window, and the back.
    for (const s of [-1, 1]) {
      const at = s * (half - t / 2), a = -2.6, b = -4.2;
      run(false, 0, a, at);
      run(false, a, b, at, 0, sill);
      run(false, a, b, at, head, high);
      run(false, b, -deep, at);
      window_(false, (a + b) / 2, at, s);
      plaster.push(gable(s * (half - 0.02), [[veranda * 0.35, high + 0.08], [-deep / 2, high + 1.32], [-deep - 0.15, high + 0.22], [-deep - 0.15, high + 0.08]], wall));
    }
    run(true, -half, half, -deep + t / 2);

    // The door: a wooden frame, and two blue leaves open against the wall inside.
    for (const s of [-1, 1]) {
      build(0.1, doorHigh, t + 0.06, s * (door / 2 + 0.02), doorHigh / 2, front, WOOD);
      build(door / 2 - 0.06, doorHigh - 0.1, 0.05, s * (door / 2 + (door / 2 - 0.06) / 2 + 0.1), doorHigh / 2 + 0.02, -t - 0.05, BLUE);
      add(0.04, 0.16, 0.03, s * (door / 2 + 0.3), 1.1, -t - 0.09, '#d7c7a0');
    }
    build(door + 0.24, 0.1, t + 0.06, 0, doorHigh + 0.05, front, WOOD);

    // Floors: red oxide in the room, cement on the veranda, one low step up.
    build(wide + 0.5, floor, veranda + 0.2, 0, floor / 2, veranda / 2 + 0.1, CEMENT);
    build(wide - t, floor + 0.012, deep - t, 0, (floor + 0.012) / 2, -deep / 2, FLOOR);
    build(wide + 0.9, floor * 0.5, 0.5, 0, floor * 0.25, veranda + 0.4, '#d9c6a4');

    // Over the ceiling (see `rebuild`) a tiled roof that comes down low over the veranda.
    const pitch = 0.262, ridgeZ = -deep / 2, ridgeY = high + 1.4;
    const slope = (toZ) => {
      const flat = Math.abs(toZ - ridgeZ), length = flat / Math.cos(pitch);
      const midZ = (toZ + ridgeZ) / 2, midY = ridgeY - (Math.tan(pitch) * flat) / 2;
      tiles.push(box(wide + 0.9, 0.09, length, 0, midY, midZ, roof, { rx: Math.sign(toZ - ridgeZ) * pitch }));
    };
    slope(veranda + 0.3);
    slope(-deep - 0.5);
    tiles.push(box(wide + 1.0, 0.12, 0.2, 0, ridgeY + 0.02, ridgeZ, '#8f4330'));

    // Posts along the edge of the veranda, white with a painted foot. The two
    // by the way in stand clear of it: the teacher greets beside the door,
    // and a post nearer in stood between her name and the child.
    for (const x of [-half + 0.25, -2.2, 2.2, half - 0.25]) {
      build(0.15, high - 0.26, 0.15, x, (high - 0.26) / 2 + floor, veranda - 0.1, WHITE);
      build(0.2, 0.5, 0.2, x, 0.25 + floor, veranda - 0.1, band);
    }
    // Rafters under the veranda's ceiling, and the beam the posts hold up.
    for (let x = -half; x <= half + 0.01; x += 1.1) build(0.08, 0.1, veranda + 0.1, x, high - 0.215, (veranda + 0.1) / 2, WOOD);
    build(wide + 0.5, 0.13, 0.13, 0, high - 0.2, veranda - 0.1, WOOD);

    // Marigolds in clay pots: on the grass before the veranda (well out to
    // the sides: from the door stop a pot by the step was a blur in the
    // corner of the picture), by the door, and at the two ends of the veranda. Each is a pot with a rim, a mound of
    // pointed leaves, and a few round flowers in orange and yellow.
    const greens = ['#3f8a3c', '#4f9a4a', '#2f7a36', '#5aa84f'], blooms = ['#f59b23', '#ffb81f', '#f2762b', '#ffc93a'];
    const turn = new THREE.Euler(), turned = new THREE.Quaternion();
    const marigolds = (x, y, z, s, seed) => {
      parts.push({ geometry: new THREE.CylinderGeometry(0.2 * s, 0.135 * s, 0.3 * s, 12), matrix: place(x, y + 0.15 * s, z), color: '#bf6a40', shade: [0.8, 1.05] });
      parts.push({ geometry: new THREE.CylinderGeometry(0.228 * s, 0.215 * s, 0.055 * s, 12), matrix: place(x, y + 0.3 * s, z), color: '#d07c4e' });
      for (let i = 0; i < 18; i += 1) {
        // How far each leaf leans out from straight up, and which way round.
        const lean = 0.3 + 1.0 * ((i * 0.618 + seed) % 1), round = i * 2.399 + seed;
        const long = (0.2 + 0.09 * ((i * 0.37) % 1)) * s;
        const leaf = new THREE.SphereGeometry(0.5, 5, 3);
        leaf.translate(0, 0.5, 0);
        turned.setFromEuler(turn.set(lean, round, 0, 'YXZ'));
        parts.push({ geometry: leaf, matrix: new THREE.Matrix4().compose(new THREE.Vector3(x, y + 0.31 * s, z), turned, new THREE.Vector3(0.15 * s, long, 0.05 * s)), color: greens[i % greens.length], shade: [0.72, 1.12] });
      }
      for (let i = 0; i < 7; i += 1) {
        const lean = i ? 0.35 + 0.7 * ((i * 0.618) % 1) : 0, round = i * 2.399 + seed * 1.7, r = (0.25 + 0.04 * (i % 3)) * s;
        parts.push({
          geometry: new THREE.DodecahedronGeometry(0.066 * s, 0),
          matrix: place(x + Math.sin(lean) * Math.sin(round) * r, y + 0.33 * s + Math.cos(lean) * r, z + Math.sin(lean) * Math.cos(round) * r, { sy: 0.74 }),
          color: blooms[i % blooms.length], shade: [0.86, 1.1],
        });
      }
    };
    marigolds(-3.2, 0, veranda + 0.85, 1.5, 0.2);
    marigolds(3.2, 0, veranda + 0.85, 1.5, 0.6);
    marigolds(-1.75, floor, 0.42, 1.2, 0.4);
    marigolds(2.7, floor, 0.42, 1.2, 0.8);
    marigolds(-4.6, floor, veranda - 0.5, 1.35, 0.1);
    marigolds(4.6, floor, veranda - 0.5, 1.35, 0.5);

    // The board the name is on, standing on the front of the roof.
    if (this.data.board) add(3.7, 0.62, 0.06, 0, high + 0.02, veranda + 0.2, '#5a1622');

    // Chappals, left at the door: everybody's, in pairs, not quite in a row.
    [['#d9487a', -2.0, 0.9, 0.2], ['#2f6fb0', -2.45, 1.05, -0.15], ['#3f9e5c', -2.9, 0.86, 0.1], ['#f2c230', -3.35, 1.0, -0.3], ['#e8642c', -2.2, 1.4, 0.4], ['#5a4636', -3.0, 1.38, 0.05]].forEach(([color, x, z, ry]) => {
      for (const s of [-1, 1]) add(0.07, 0.022, 0.17, x + s * 0.055, floor + 0.011, z, color, { ry });
    });
    // The toy and book shelf, against the back wall beside the blackboard:
    // "there are toys and books too" is said with the child looking at the
    // board, and along the side wall the shelf was out at the edge of what
    // they could see, end on. Everything on it is big and plain enough to
    // name from the door: books in two rows, bricks, balls, a stack of rings.
    const cx = SHELF.x, sz = -deep + t + 0.2, long = SHELF.long;
    for (const s of [-1, 1]) add(0.05, 1.1, 0.38, cx + s * long / 2, 0.55 + floor, sz, WOOD);
    add(long, 1.1, 0.04, cx, 0.55 + floor, sz - 0.18, '#8d6442');
    for (const y of [0.05, 0.4, 0.75, 1.1]) add(long + 0.05, 0.04, 0.38, cx, y + floor, sz, WOOD);
    const spines = ['#c8323f', '#2f6fb0', '#f2c230', '#3f9e5c', '#7b5cc4', '#e8642c', '#2f7d8f'];
    // Books standing in a row: along the top shelf, and again at the foot.
    const books = (from, count, y) => {
      for (let i = 0; i < count; i += 1) {
        const tall = 0.28 - (i % 3) * 0.035;
        add(0.07, tall, 0.22, cx + from + i * 0.085, y + floor + tall / 2, sz + 0.02, spines[(i * 3) % spines.length]);
      }
    };
    books(-long / 2 + 0.12, 13, 0.77);
    books(0.12, 11, 0.07);
    // Bricks in a row on two of the shelves, balls in a row, and a stack of rings.
    const bricks = ['#e8473f', '#f5d43c', '#3f8fd6', '#59b55a', '#f28c28'];
    const row = (from, count, y) => {
      for (let i = 0; i < count; i += 1) add(0.19, 0.19, 0.19, cx + from + i * 0.21, y + 0.095 + floor, sz + 0.02, bricks[(i + (y > 0.2 ? 2 : 0)) % bricks.length]);
    };
    row(-long / 2 + 0.2, 4, 0.07);
    row(0.25, 4, 0.42);
    [['#e8473f', 0], ['#3f8fd6', 0.32], ['#f5d43c', 0.64]].forEach(([color, dx]) => parts.push({ geometry: new THREE.IcosahedronGeometry(0.13, 1), matrix: place(cx - long / 2 + 0.25 + dx, 0.55 + floor, sz + 0.02), color }));
    ['#7b5cc4', '#3f8fd6', '#59b55a', '#f5d43c', '#e8473f'].forEach((color, i) => parts.push({ geometry: new THREE.TorusGeometry(0.135 - i * 0.02, 0.03, 5, 12), matrix: place(cx + 0.6, 0.8 + floor + i * 0.055, sz + 0.02, { rx: Math.PI / 2 }), color }));

    // Drinking water: a clay pot on a stool in the corner, a steel glass on its lid.
    const px = half - 0.75, pz = -deep + 0.75;
    add(0.42, 0.4, 0.42, px, 0.2 + floor, pz, WOOD);
    parts.push({ geometry: new THREE.IcosahedronGeometry(0.26, 2), matrix: place(px, 0.62 + floor, pz, { sy: 0.92 }), color: '#b5653e', shade: [0.8, 1.08] });
    parts.push({ geometry: new THREE.CylinderGeometry(0.12, 0.12, 0.03, 12), matrix: place(px, 0.87 + floor, pz), color: '#9c5534' });
    parts.push({ geometry: new THREE.CylinderGeometry(0.045, 0.035, 0.1, 10), matrix: place(px, 0.93 + floor, pz), color: '#c9ced4' });

    // Paper flags on two strings across the room, sagging low in the middle:
    // each string is drawn, from wall to wall, and the flags hang from it.
    const flags = ['#e8473f', '#f5d43c', '#59b55a', '#3f8fd6', '#f28c28', '#d9487a'];
    for (const [x0, z0, x1, z1] of [[-half + t, -0.5, half - t, -deep + 0.7], [half - t, -0.5, -half + t, -deep + 0.7]]) {
      const hung = (k) => [x0 + (x1 - x0) * k, high - 0.22 - Math.sin(k * Math.PI) * 0.62, z0 + (z1 - z0) * k];
      const count = 17;
      for (let i = 0; i < count; i += 1) parts.push(rod(hung(i / count), hung((i + 1) / count), 0.008, '#fbf3df', 4));
      // No flags on the stretch by the door: seen from just inside it, that
      // stretch goes up out of the top of what the child sees, and a flag
      // there is half a flag.
      for (let i = 7; i < count; i += 1) {
        const [x, y, z] = hung(i / count);
        parts.push({
          geometry: new THREE.ConeGeometry(0.15, 0.3, 3),
          matrix: place(x, y - 0.15, z, { rz: Math.PI, ry: Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2, sz: 0.08 }),
          color: flags[i % flags.length],
        });
      }
    }

    return parts;
  },

  cards() {
    const { wide, deep, high, veranda, floor } = ROOM;
    const half = wide / 2;
    return [
      ...(this.data.board ? [['sign', 3.56, 0.52, place(0, high + 0.02, veranda + 0.235)]] : []),
      // The painting keeps to the far end of the front wall, past the post:
      // the teacher greets beside the door, and her name wants a plain wall
      // behind it, not the painting's own writing; and from the way up the
      // yard no post stands across the painting.
      ['mural', 2.0, 1.04, place(4.42, 1.78, 0.012)],
      ['welcome', 1.5, 0.45, place(0, 2.68, 0.012)],
      ['rangoli', 1.5, 1.5, place(0, 0.012, veranda + 1.45, { rx: -Math.PI / 2 })],
      // The mat lies under the horseshoe the class sits in (school-plan.js).
      ['mat', 4.3, 3.5, place(CIRCLE.x, floor + 0.024, CIRCLE.z - DOOR_Z - 0.3, { rx: -Math.PI / 2 })],
      // The shapes and the letters hang side by side over the shelf, on the
      // wall the class faces: on a side wall a chart is seen from its edge.
      ['shapes', 0.86, 1.13, place(SHELF.x - 0.5, 1.86, -deep + 0.212)],
      ['vowels', 0.86, 1.13, place(SHELF.x + 0.5, 1.86, -deep + 0.212)],
      ['numbers', 0.86, 1.13, place(4.7, 1.5, -deep + 0.212)],
    ];
  },
});

/**
 * The blackboard, as its own thing so a lesson can name it: a wooden frame,
 * a ledge for the chalk, and the day's writing.
 *
 * It is pointed at with light, not with a hoop: for as long as step `glows`
 * of the lesson lasts (counted from 1; 0 is never) a soft warm light stands
 * round the frame and breathes. A ring in front of a board cut its corners
 * off and lay across the writing.
 */
let halo = null;
function haloMaterial() {
  if (!halo) {
    const size = 256, canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const c = canvas.getContext('2d');
    // A blurred block of light: what shows round the board is its soft edge.
    c.shadowColor = '#ffffff';
    c.shadowBlur = 34;
    c.fillStyle = '#ffffff';
    for (let pass = 0; pass < 3; pass += 1) c.fillRect(52, 52, size - 104, size - 104);
    halo = new THREE.CanvasTexture(canvas);
    halo.colorSpace = THREE.SRGBColorSpace;
  }
  return new THREE.MeshBasicMaterial({ map: halo, color: '#ffd45e', transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
}

AFRAME.registerComponent('schoolboard', {
  schema: {
    width: { type: 'number', default: 2.6 },
    /** How high the foot of the board is. Low: the class is three years old. */
    sill: { type: 'number', default: 0.62 },
    /** The step of the lesson (from 1) during which a soft light stands round the board. */
    glows: { type: 'int', default: 0 },
  },

  ...direct,

  rebuild() {
    direct.rebuild.call(this);
    const { width, sill } = this.data, tall = width * 0.55;
    this.el.getObject3D('paint')?.geometry.dispose();
    this.el.setObject3D('paint', cards([['board', width, tall, place(0, sill + tall / 2, 0.05)]]));

    // What the ring goes round when a lesson names the board: the board
    // itself, on the wall. A ring on the floor under it lay across the mat
    // and through the children sitting there.
    if (!this.middle) {
      this.middle = new THREE.Object3D();
      this.el.object3D.add(this.middle);
    }
    this.middle.position.set(0, sill + tall / 2, 0.12);

    if (this.data.glows > 0 && !this.glow) {
      this.glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), haloMaterial());
      this.glow.userData.castShadow = false;
      this.glow.userData.receiveShadow = false;
      this.glow.visible = false;
      this.el.setObject3D('glow', this.glow);
    }
    // The picture's bright block is 0.59 of its width: so the block is a little bigger than the frame.
    this.glow?.scale.set((width + 0.3) / 0.59, (tall + 0.3) / 0.59, 1);
    this.glow?.position.set(0, sill + tall / 2, 0.006);
  },

  remove() {
    direct.remove.call(this);
    this.el.getObject3D('paint')?.geometry.dispose();
    this.el.removeObject3D('paint');
    if (this.glow) {
      this.glow.geometry.dispose();
      this.glow.material.dispose();
      this.el.removeObject3D('glow');
      this.glow = null;
    }
  },

  tick() {
    if (!this.glow) return;
    const t = lessonSeconds(), from = beat(this.data.glows - 1), to = beat(this.data.glows);
    const lit = Math.max(0, Math.min(1, (t - from - 0.4) / 0.9, (to - 0.15 - t) / 0.6));
    this.glow.visible = lit > 0;
    this.glow.material.opacity = lit * (0.78 + 0.16 * Math.sin(t * 2.1));
  },

  highlightAnchor() {
    return { object3D: this.middle, radius: this.data.width * 0.5, thickness: 0.016, billboard: true };
  },

  parts() {
    const { width, sill } = this.data, tall = width * 0.55, y = sill + tall / 2;
    return [
      box(width + 0.16, tall + 0.16, 0.04, 0, y, 0.02, WOOD),
      box(width + 0.16, 0.035, 0.1, 0, sill - 0.08, 0.07, WOOD),
      box(0.09, 0.022, 0.022, -0.5, sill - 0.05, 0.08, '#ffffff'),
      box(0.07, 0.022, 0.022, -0.3, sill - 0.05, 0.09, '#f5d43c'),
      box(0.16, 0.05, 0.07, 0.6, sill - 0.04, 0.08, '#6b6f78'),
    ];
  },
});
