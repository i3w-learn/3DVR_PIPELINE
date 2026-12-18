/**
 * An Indian home kitchen (रसोई), and what happens in it while the "things in
 * the kitchen" lesson goes on.
 *
 *   homekitchen   the room, the platform and what is built into it, and the
 *                 things the lesson makes happen in it
 *
 * The room: pale painted walls; white glazed tiles behind a black granite
 * platform that runs along the back wall over wooden cupboards; a steel sink
 * under a barred window; a two-burner steel gas stove with the red gas
 * cylinder in the open bay under it; a steel rack of plates, glasses and tins
 * high on the wall; a tube light on the ceiling. The fridge, the matka, the
 * tap and the door are downloaded models, placed by the stage.
 *
 * What happens is `acts`, one word per step of the lesson, in order (see
 * ACTS in kitchen-plan.js): the burners light blue and flicker; a roti is
 * rolled out round on the chakla and puffs up on the tawa; the matka's tap
 * runs and a glass fills. Everything is a plain sum of the step number and
 * how many seconds into the step the class is (lesson-seconds.js), so every
 * headset shows the same, the teacher's Pause holds it, and a step opened
 * while paused shows its own first moment.
 *
 * The walls and the ceiling throw no shadow, so the sun comes in through them
 * and every pot on the platform throws a clear one onto the granite and the
 * tiles.
 *
 * Params:
 *   acts   what happens on each step, in step order, space between
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { CHAKLA, COUNTER, FRIDGE, GLASS, MATKA, ON_BURNER, ROOM, ROTI, SINK, SPOUT, STOVE, WINDOW } from './kitchen-plan.js';
import { mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const ease = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };

/* ------------------------------------------------------------ pictures -- */

/** A canvas painted once and kept: tiles, granite, floor, wood. */
const painted = new Map();
function picture(name, size, paint, repeat = true) {
  if (painted.has(name)) return painted.get(name);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  paint(canvas.getContext('2d'), size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  painted.set(name, texture);
  return texture;
}

/** A number that is the same every time for the same seed, 0…1. */
const noise = (n) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };

/** White glazed wall tiles, four by four, grey grout: one picture is 0.8 m of wall. */
const TILE_SPAN = 0.8;
const tiles = () => picture('tiles', 512, (pen, S) => {
  pen.fillStyle = '#bdb8ad';
  pen.fillRect(0, 0, S, S);
  const cell = S / 4, grout = 5;
  for (let i = 0; i < 4; i += 1) for (let j = 0; j < 4; j += 1) {
    const tone = 244 - Math.round(noise(i * 7 + j * 13) * 9);
    const glaze = pen.createLinearGradient(i * cell, j * cell, (i + 1) * cell, (j + 1) * cell);
    glaze.addColorStop(0, `rgb(${tone + 6},${tone + 6},${tone + 2})`);
    glaze.addColorStop(1, `rgb(${tone - 6},${tone - 6},${tone - 10})`);
    pen.fillStyle = glaze;
    pen.fillRect(i * cell + grout / 2, j * cell + grout / 2, cell - grout, cell - grout);
  }
  // A band of blue tiles with a small pattern, a hand above the platform, as kitchens have.
  pen.fillStyle = '#2f6fa8';
  pen.fillRect(0, S - cell + grout / 2, S, cell - grout);
  pen.fillStyle = '#e9eef3';
  for (let i = 0; i < 4; i += 1) {
    const cx = i * cell + cell / 2, cy = S - cell / 2;
    pen.beginPath();
    for (let k = 0; k < 8; k += 1) {
      const a = (k / 8) * TAU, r = k % 2 ? cell * 0.12 : cell * 0.3;
      pen.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    pen.closePath(); pen.fill();
  }
  pen.fillStyle = '#bdb8ad';
  for (let i = 0; i <= 4; i += 1) pen.fillRect(i * cell - grout / 2, S - cell, grout, cell);
});

/** Black granite with grey and gold specks: one picture is 0.6 m. */
const GRANITE_SPAN = 0.6;
const granite = () => picture('granite', 512, (pen, S) => {
  pen.fillStyle = '#16161a';
  pen.fillRect(0, 0, S, S);
  for (let i = 0; i < 2600; i += 1) {
    const x = noise(i * 3.1) * S, y = noise(i * 5.7 + 1) * S, r = 0.6 + noise(i * 9.3) * 2.2;
    const kind = noise(i * 1.7);
    pen.fillStyle = kind < 0.55 ? 'rgba(95,95,100,0.8)' : kind < 0.85 ? 'rgba(160,160,165,0.7)' : 'rgba(170,130,70,0.75)';
    pen.beginPath(); pen.arc(x, y, r, 0, TAU); pen.fill();
  }
});

/** Pale vitrified floor tiles, 0.6 m, with a soft vein: one picture is 1.2 m. */
const FLOOR_SPAN = 1.2;
const floor = () => picture('kitchenfloor', 512, (pen, S) => {
  pen.fillStyle = '#9d9284';
  pen.fillRect(0, 0, S, S);
  const cell = S / 2, grout = 3;
  for (let i = 0; i < 2; i += 1) for (let j = 0; j < 2; j += 1) {
    const x = i * cell + grout / 2, y = j * cell + grout / 2, w = cell - grout;
    pen.fillStyle = noise(i + j * 3) < 0.5 ? '#e3d8c4' : '#ddd1bb';
    pen.fillRect(x, y, w, w);
    pen.strokeStyle = 'rgba(160,140,115,0.22)';
    pen.lineWidth = 2;
    for (let v = 0; v < 3; v += 1) {
      pen.beginPath();
      let px = x + noise(i * 11 + j * 5 + v) * w, py = y;
      pen.moveTo(px, py);
      for (let k = 1; k <= 8; k += 1) { px += (noise(k * 2.3 + v + i) - 0.5) * 50; py += w / 8; pen.lineTo(px, py); }
      pen.stroke();
    }
  }
});

/** Wood laminate for the cupboard doors: one picture is 0.5 m. */
const WOOD_SPAN = 0.5;
const wood = () => picture('kitchenwood', 256, (pen, S) => {
  pen.fillStyle = '#9b6a3f';
  pen.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i += 1) {
    pen.strokeStyle = `rgba(${noise(i) < 0.5 ? '70,40,20' : '190,140,90'},${0.12 + noise(i * 3) * 0.18})`;
    pen.lineWidth = 1 + noise(i * 7) * 3;
    const x = noise(i * 5.3) * S;
    pen.beginPath(); pen.moveTo(x, 0);
    pen.bezierCurveTo(x + 6, S * 0.3, x - 6, S * 0.7, x + 3, S);
    pen.stroke();
  }
});

/** A roti: wheat-coloured, with the brown spots of the tawa. */
const rotiPicture = () => picture('roti', 256, (pen, S) => {
  const g = pen.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, '#efd29b');
  g.addColorStop(1, '#d9b06a');
  pen.fillStyle = g;
  pen.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i += 1) {
    const x = noise(i * 4.1) * S, y = noise(i * 6.7 + 2) * S, r = 3 + noise(i * 2.9) * 9;
    pen.fillStyle = `rgba(120,70,25,${0.25 + noise(i * 8.1) * 0.45})`;
    pen.beginPath(); pen.ellipse(x, y, r, r * 0.7, noise(i) * 3, 0, TAU); pen.fill();
  }
}, false);

/* --------------------------------------------------------------- parts -- */

/**
 * A plane facing +z (or turned by `ry`), with its picture repeated once per
 * `span` metres, so a tile is the same size on every piece of wall.
 */
function sheet(w, h, x, y, z, span, ry = 0) {
  const geometry = new THREE.PlaneGeometry(w, h);
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, (uv.getX(i) * w) / span + x / span, (uv.getY(i) * h) / span + y / span);
  geometry.applyMatrix4(place(x, y, z, { ry }));
  return geometry;
}

/** A box with its picture repeated once per `span` metres on every face. */
function slab(w, h, d, x, y, z, span) {
  const geometry = new THREE.BoxGeometry(w, h, d);
  const uv = geometry.getAttribute('uv');
  // Faces in order +x, −x, +y, −y, +z, −z; four corners each.
  const faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f += 1) for (let k = 0; k < 4; k += 1) {
    const i = f * 4 + k;
    uv.setXY(i, (uv.getX(i) * faces[f][0]) / span, (uv.getY(i) * faces[f][1]) / span);
  }
  geometry.translate(x, y, z);
  return geometry;
}

/** Many geometries of one material into one, so a wall of pieces is one draw. */
function joined(list) {
  const parts = list.map((g) => (g.index ? g.toNonIndexed() : g));
  const names = ['position', 'normal', 'uv'];
  const total = parts.reduce((sum, g) => sum + g.getAttribute('position').count, 0);
  const out = new THREE.BufferGeometry();
  for (const name of names) {
    const size = name === 'uv' ? 2 : 3;
    const array = new Float32Array(total * size);
    let at = 0;
    for (const g of parts) { array.set(g.getAttribute(name).array, at); at += g.getAttribute(name).count * size; }
    out.setAttribute(name, new THREE.BufferAttribute(array, size));
  }
  out.computeBoundingSphere();
  return out;
}

/** A mesh that throws no shadow: a wall, the ceiling, a floor. */
function still(mesh, { receive = true } = {}) {
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = receive;
  return mesh;
}

const box = (w, h, d, x, y, z, color, more = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, more), color });
const cylinder = (rt, rb, h, x, y, z, color, sides = 20, more = {}) => ({ geometry: new THREE.CylinderGeometry(rt, rb, h, sides), matrix: place(x, y, z, more), color });

/* ------------------------------------------------------------ the room -- */

function room() {
  const { left, right, back, front, ceiling } = ROOM;
  const T = 0.12; // wall thickness, outwards
  const walls = [];
  const wide = right - left;
  // Back wall, round the window's hole.
  const wl = WINDOW.x - WINDOW.wide / 2, wr = WINDOW.x + WINDOW.wide / 2;
  walls.push(slab(wl - left + T, ceiling, T, (left - T + wl) / 2, ceiling / 2, back - T / 2, 2));
  walls.push(slab(right + T - wr, ceiling, T, (wr + right + T) / 2, ceiling / 2, back - T / 2, 2));
  walls.push(slab(WINDOW.wide, WINDOW.low, T, WINDOW.x, WINDOW.low / 2, back - T / 2, 2));
  walls.push(slab(WINDOW.wide, ceiling - WINDOW.high, T, WINDOW.x, (WINDOW.high + ceiling) / 2, back - T / 2, 2));
  // Side walls and the wall behind the child.
  walls.push(slab(T, ceiling, front - back + 2 * T, left - T / 2, ceiling / 2, (front + back) / 2, 2));
  walls.push(slab(T, ceiling, front - back + 2 * T, right + T / 2, ceiling / 2, (front + back) / 2, 2));
  walls.push(slab(wide + 2 * T, ceiling, T, 0, ceiling / 2, front + T / 2, 2));
  const plaster = new THREE.TextureLoader().load('assets/textures/plaster_color.jpg');
  plaster.wrapS = plaster.wrapT = THREE.RepeatWrapping;
  plaster.colorSpace = THREE.SRGBColorSpace;
  const wallMesh = still(new THREE.Mesh(joined(walls), new THREE.MeshStandardMaterial({ color: '#f6e7c1', map: plaster, roughness: 0.92 })));

  // The tiles: behind the platform, from its top to a hand under the rack, round the window.
  const top = COUNTER.top, high = 1.6, z = back + 0.004;
  const tileList = [
    sheet(wl - COUNTER.from, high - top, (COUNTER.from + wl) / 2, (top + high) / 2, z, TILE_SPAN),
    sheet(COUNTER.to - wr, high - top, (wr + COUNTER.to) / 2, (top + high) / 2, z, TILE_SPAN),
    sheet(WINDOW.wide, WINDOW.low - top, WINDOW.x, (top + WINDOW.low) / 2, z, TILE_SPAN),
    // Down the left wall beside the sink, a little way.
    sheet(0.62, high - top, left + 0.004, (top + high) / 2, back + 0.31, TILE_SPAN, Math.PI / 2),
  ];
  const tileMesh = still(new THREE.Mesh(joined(tileList), new THREE.MeshStandardMaterial({ map: tiles(), roughness: 0.22, metalness: 0.02 })));

  const floorGeometry = sheet(wide, front - back, 0, 0, 0, FLOOR_SPAN, 0);
  floorGeometry.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2));
  floorGeometry.translate(0, 0.002, (front + back) / 2);
  const floorMesh = still(new THREE.Mesh(floorGeometry, new THREE.MeshStandardMaterial({ map: floor(), roughness: 0.35 })));

  const ceilingGeometry = new THREE.PlaneGeometry(wide, front - back);
  ceilingGeometry.applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI / 2));
  ceilingGeometry.translate(0, ceiling, (front + back) / 2);
  const ceilingMesh = still(new THREE.Mesh(ceilingGeometry, new THREE.MeshStandardMaterial({ color: '#f7f4ec', roughness: 0.95 })), { receive: false });

  return [wallMesh, tileMesh, floorMesh, ceilingMesh];
}

/* -------------------------------------------------------- the platform -- */

/** The granite top and the wooden cupboards under it, with an open bay under the stove for the gas cylinder. */
function platform() {
  const { from, to, front, top, slab: thick } = COUNTER;
  const back = ROOM.back;
  const depth = front - back + 0.02;
  const stone = still(new THREE.Mesh(
    slab(to - from, thick, depth, (from + to) / 2, top - thick / 2, back + depth / 2, GRANITE_SPAN),
    new THREE.MeshStandardMaterial({ map: granite(), roughness: 0.18, metalness: 0.05 }),
  ), { receive: true });
  stone.userData.castShadow = true;

  // The doors: a row of panels, 3 mm apart, on the front of the cupboards.
  const bay = { from: STOVE.x - 0.42, to: STOVE.x + 0.42 };
  const doors = [];
  const doorTop = top - thick - 0.03, doorLow = 0.12, doorZ = front - 0.035;
  const runs = [[from, bay.from], [bay.from, bay.to], [bay.to, to]];
  for (const [a, b] of runs) {
    if (a === bay.from) continue; // the open bay
    const n = Math.max(1, Math.round((b - a) / 0.55));
    const w = (b - a) / n;
    for (let i = 0; i < n; i += 1) doors.push(slab(w - 0.006, doorTop - doorLow, 0.02, a + w * (i + 0.5), (doorTop + doorLow) / 2, doorZ, WOOD_SPAN));
  }
  const doorMesh = new THREE.Mesh(joined(doors), new THREE.MeshStandardMaterial({ map: wood(), roughness: 0.55 }));
  doorMesh.userData.castShadow = false;

  // Plain-coloured parts: the carcass behind the doors, the kick board, the open bay, handles, the sink, the stove, the rack.
  const parts = [];
  const carcass = '#6f4a2a';
  parts.push(box(to - from, top - thick, depth - 0.06, (from + to) / 2, (top - thick) / 2, back + (depth - 0.06) / 2, carcass));
  parts.push(box(to - from, doorLow, 0.02, (from + to) / 2, doorLow / 2, front - 0.06, '#3b2a1c'));
  // Inside the open bay: dark, so it reads as a hole with the cylinder in it.
  parts.push(box(bay.to - bay.from - 0.04, top - thick - 0.04, 0.02, STOVE.x, (top - thick) / 2, front - 0.04, '#2a1d12'));
  // Handles: a steel bar on each door, near the top.
  for (const [a, b] of runs) {
    if (a === bay.from) continue;
    const n = Math.max(1, Math.round((b - a) / 0.55));
    const w = (b - a) / n;
    for (let i = 0; i < n; i += 1) parts.push(box(0.12, 0.014, 0.02, a + w * (i + 0.5), doorTop - 0.07, doorZ + 0.022, '#c9ccd0'));
  }
  return { stone, doorMesh, parts, bay };
}

/** The dark of the open bay is drawn in front of the carcass: its back and sides, set in. */
function bayHole(bay) {
  const top = COUNTER.top - COUNTER.slab;
  const front = COUNTER.front - 0.03;
  return [
    box(bay.to - bay.from, top, 0.02, STOVE.x, top / 2, ROOM.back + 0.05, '#24180f'),
    box(0.02, top, front - ROOM.back, bay.from, top / 2, (front + ROOM.back) / 2, '#2e2015'),
    box(0.02, top, front - ROOM.back, bay.to, top / 2, (front + ROOM.back) / 2, '#2e2015'),
    box(bay.to - bay.from, 0.02, front - ROOM.back, STOVE.x, 0.01, (front + ROOM.back) / 2, '#2a1d12'),
  ];
}

/* --------------------------------------------------- the steel things -- */

/** Steel: shiny, so a kitchen glints. */
const steelMaterial = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.85 });

/** The sink, the stove's body and grates, the gas cylinder, the rack of plates and glasses: all steel or enamel. */
function steelParts() {
  const parts = [];
  const top = COUNTER.top;
  // The sink: a rim at the top, and the basin set in, darker.
  parts.push(box(SINK.wide, 0.008, SINK.deep, SINK.x, top + 0.002, SINK.z, '#c7cbd0'));
  parts.push(box(SINK.wide - 0.07, 0.006, SINK.deep - 0.07, SINK.x, top + 0.005, SINK.z, '#6c7176'));
  parts.push(cylinder(0.025, 0.025, 0.004, SINK.x + 0.12, top + 0.009, SINK.z + 0.04, '#3a3d40', 16));

  // The stove: a steel body, a black glass top, two brass burners with black caps, two pan supports, two knobs.
  const sx = STOVE.x, sz = STOVE.z, body = STOVE.tall;
  parts.push(box(STOVE.wide, body - 0.012, STOVE.deep, sx, top + (body - 0.012) / 2 + 0.012, sz, '#b8bcc1'));
  for (const fx of [-1, 1]) for (const fz of [-1, 1]) parts.push(cylinder(0.018, 0.02, 0.012, sx + fx * (STOVE.wide / 2 - 0.05), top + 0.006, sz + fz * (STOVE.deep / 2 - 0.05), '#202020', 10));
  parts.push(box(STOVE.wide - 0.03, 0.008, STOVE.deep - 0.03, sx, top + body + 0.003, sz, '#0f0f12'));
  for (const bx of STOVE.burners) {
    const x = sx + bx;
    parts.push(cylinder(0.058, 0.062, 0.018, x, top + body + 0.012, sz, '#a8823b', 28));
    parts.push(cylinder(0.04, 0.044, 0.012, x, top + body + 0.026, sz, '#1b1b1b', 24));
    // The pan support: a ring and four arms, black enamel.
    const ring = { geometry: new THREE.TorusGeometry(0.11, 0.006, 6, 36), matrix: place(x, ON_BURNER - 0.006, sz, { rx: Math.PI / 2 }), color: '#1a1a1a' };
    parts.push(ring);
    for (let k = 0; k < 4; k += 1) {
      const a = (k / 4) * TAU + Math.PI / 4;
      const r0 = 0.05, r1 = 0.125;
      parts.push(box(r1 - r0, 0.01, 0.012, x + Math.cos(a) * (r0 + r1) / 2, ON_BURNER - 0.005, sz + Math.sin(a) * (r0 + r1) / 2, '#1a1a1a', { ry: -a }));
      parts.push(box(0.012, STOVE.grate, 0.012, x + Math.cos(a) * r1, top + body + STOVE.grate / 2, sz + Math.sin(a) * r1, '#1a1a1a'));
    }
    // Its knob, on the front.
    parts.push(cylinder(0.022, 0.024, 0.02, x, top + body / 2 + 0.005, sz + STOVE.deep / 2 + 0.01, '#151515', 18, { rx: Math.PI / 2 }));
    parts.push(box(0.006, 0.03, 0.006, x, top + body / 2 + 0.005, sz + STOVE.deep / 2 + 0.022, '#d0d0d0'));
  }
  // The gas cylinder in the bay under the stove: red, with its steel collar and the orange pipe up to the stove.
  const cyl = { x: sx, z: sz - 0.02 };
  parts.push(cylinder(0.155, 0.155, 0.52, cyl.x, 0.32, cyl.z, '#c3221b', 28));
  parts.push({ geometry: new THREE.SphereGeometry(0.155, 28, 10, 0, TAU, 0, Math.PI / 2), matrix: place(cyl.x, 0.58, cyl.z, { sy: 0.45 }), color: '#c3221b' });
  parts.push(cylinder(0.15, 0.15, 0.06, cyl.x, 0.03, cyl.z, '#9a1913', 28));
  parts.push(cylinder(0.05, 0.06, 0.07, cyl.x, 0.68, cyl.z, '#b9bdc2', 16));
  parts.push(cylinder(0.025, 0.025, 0.05, cyl.x, 0.73, cyl.z, '#2b2b2b', 12));

  // The steel rack high on the wall: two shelves, plates standing up, glasses and tins in a row.
  const rack = { from: -1.55, to: 0.55, z: ROOM.back + 0.14, shelves: [2.3, 2.58] };
  for (const y of rack.shelves) {
    parts.push(box(rack.to - rack.from, 0.012, 0.26, (rack.from + rack.to) / 2, y, rack.z, '#c3c7cc'));
    parts.push(box(rack.to - rack.from, 0.05, 0.008, (rack.from + rack.to) / 2, y + 0.03, rack.z + 0.13, '#c3c7cc'));
  }
  for (const x of [rack.from, rack.to]) parts.push(box(0.012, 0.5, 0.26, x, 2.5, rack.z, '#c3c7cc'));
  // Lower shelf: plates standing in a row, leaning back.
  for (let i = 0; i < 9; i += 1) {
    parts.push({ geometry: new THREE.CylinderGeometry(0.13, 0.13, 0.008, 28), matrix: place(rack.from + 0.18 + i * 0.05, 2.3 + 0.135, rack.z - 0.03, { rx: Math.PI / 2 - 0.18 }), color: '#d6dadf' });
  }
  // Glasses, upside down, and steel tins (dabbas) with lids.
  for (let i = 0; i < 6; i += 1) parts.push(cylinder(0.034, 0.03, 0.11, 0.0 + i * 0.085, 2.3 + 0.061, rack.z, '#cfd3d8', 16));
  for (let i = 0; i < 6; i += 1) {
    const r = 0.06 + (i % 2) * 0.015, h = 0.12 + (i % 3) * 0.025;
    const x = rack.from + 0.12 + i * 0.165;
    parts.push(cylinder(r, r, h, x, 2.58 + h / 2 + 0.006, rack.z, '#cdd1d6', 20));
    parts.push(cylinder(r * 0.96, r, 0.012, x, 2.58 + h + 0.012, rack.z, '#b9bdc2', 20));
  }
  // Ladles on a bar on the left wall, over the end of the platform by the sink.
  const lx = ROOM.left + 0.05;
  parts.push(cylinder(0.006, 0.006, 0.5, lx, 1.95, -1.2, '#c3c7cc', 8, { rx: Math.PI / 2 }));
  for (let i = 0; i < 4; i += 1) {
    const z = -1.38 + i * 0.12;
    parts.push(box(0.004, 0.26, 0.012, lx, 1.82, z, '#c9cdd2'));
    parts.push({ geometry: new THREE.SphereGeometry(0.035, 16, 8, 0, TAU, Math.PI / 2, Math.PI / 2), matrix: place(lx + 0.02, 1.69, z), color: '#c9cdd2' });
  }

  // The matka's brass ring, and its little steel tap.
  parts.push({ geometry: new THREE.TorusGeometry(0.11, 0.018, 8, 36), matrix: place(MATKA.x, COUNTER.top + 0.02, MATKA.z, { rx: Math.PI / 2 }), color: '#b58a35' });
  for (let k = 0; k < 3; k += 1) {
    const a = (k / 3) * TAU;
    parts.push(cylinder(0.012, 0.012, MATKA.ring, MATKA.x + Math.cos(a) * 0.1, COUNTER.top + MATKA.ring / 2, MATKA.z + Math.sin(a) * 0.1, '#b58a35', 8));
  }
  parts.push({ geometry: new THREE.TorusGeometry(0.11, 0.012, 8, 36), matrix: place(MATKA.x, COUNTER.top + MATKA.ring, MATKA.z, { rx: Math.PI / 2 }), color: '#b58a35' });
  const tapBack = MATKA.z + 0.14;
  parts.push(cylinder(0.011, 0.011, SPOUT.z - tapBack + 0.01, SPOUT.x, SPOUT.y + 0.02, (tapBack + SPOUT.z) / 2, '#c9cdd2', 10, { rx: Math.PI / 2 }));
  parts.push(cylinder(0.009, 0.011, 0.03, SPOUT.x, SPOUT.y + 0.008, SPOUT.z, '#c9cdd2', 10));
  parts.push(box(0.04, 0.01, 0.012, SPOUT.x, SPOUT.y + 0.04, SPOUT.z - 0.012, '#c9cdd2'));

  return parts;
}

/** The window: its bars, its sill, and what is outside it. */
function windowParts() {
  const parts = [];
  const z = ROOM.back - 0.06;
  for (let i = 1; i < 6; i += 1) {
    const x = WINDOW.x - WINDOW.wide / 2 + (WINDOW.wide * i) / 6;
    parts.push(cylinder(0.008, 0.008, WINDOW.high - WINDOW.low, x, (WINDOW.low + WINDOW.high) / 2, z, '#3b4a52', 8));
  }
  parts.push(box(WINDOW.wide + 0.1, 0.04, 0.16, WINDOW.x, WINDOW.low - 0.02, ROOM.back + 0.02, '#e5dccb'));
  return parts;
}

/* -------------------------------------------- what the lesson does -- */

/** A burner's flame: a ring of blue tongues leaning out from the burner, a paler ring inside, and a soft blue glow under them. */
function flame() {
  const group = new THREE.Group();
  const outer = new THREE.MeshBasicMaterial({ color: '#3d78ff', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const inner = new THREE.MeshBasicMaterial({ color: '#b5dcff', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  const tongues = [];
  for (let k = 0; k < 18; k += 1) {
    const a = (k / 18) * TAU;
    const tongue = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.065, 7), outer);
    tongue.geometry.translate(0, 0.0325, 0); // grows from its foot
    tongue.position.set(Math.cos(a) * 0.052, 0, Math.sin(a) * 0.052);
    tongue.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
    tongue.userData.phase = noise(k * 3.7) * TAU;
    group.add(tongue);
    tongues.push(tongue);
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.028, 5), inner);
    core.geometry.translate(0, 0.014, 0);
    core.position.set(Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05);
    core.rotation.copy(tongue.rotation);
    group.add(core);
  }
  const glow = new THREE.Mesh(
    new THREE.RingGeometry(0.03, 0.1, 32),
    new THREE.MeshBasicMaterial({ color: '#2a5cff', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.004;
  group.add(glow);
  group.traverse((m) => { m.userData.castShadow = false; m.userData.receiveShadow = false; });
  group.userData.tongues = tongues;
  return group;
}

/**
 * The fridge: a white steel box on the floor, a small freezer door over the
 * big one, a steel handle on each. Its big door is hung on its left side and
 * swings open towards the platform; inside, the light is on, there are glass
 * shelves, and bottles stand in the door. What is on the shelves is the
 * lesson's (milk, fruit), shown only while it is open.
 */
function fridge() {
  const { x, z, wide, deep, tall, split } = FRIDGE;
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const enamel = new THREE.MeshStandardMaterial({ color: '#f3f3f1', roughness: 0.25, metalness: 0.15 });
  const inside = new THREE.MeshStandardMaterial({ color: '#f4f8fa', roughness: 0.4, emissive: '#eaf4ff', emissiveIntensity: 0.0 });
  const steel = new THREE.MeshStandardMaterial({ color: '#c9cdd2', roughness: 0.25, metalness: 0.85 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2b2b2b', roughness: 0.7 });
  const add = (geometry, material, px, py, pz, parent = group) => { const m = new THREE.Mesh(geometry, material); m.position.set(px, py, pz); parent.add(m); return m; };
  const wall = 0.04, front = deep / 2;
  // The shell, open at the front: back, sides, top, floor; and the feet.
  add(new THREE.BoxGeometry(wide, tall - 0.06, wall), enamel, 0, 0.06 + (tall - 0.06) / 2, -front + wall / 2);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(wall, tall - 0.06, deep - 0.04), enamel, s * (wide / 2 - wall / 2), 0.06 + (tall - 0.06) / 2, -0.02);
  add(new THREE.BoxGeometry(wide, wall, deep - 0.04), enamel, 0, tall - wall / 2, -0.02);
  add(new THREE.BoxGeometry(wide, 0.06, deep - 0.04), dark, 0, 0.03, -0.02);
  // The divide between freezer and the rest, and the inside's lining (it glows when the door is open).
  add(new THREE.BoxGeometry(wide - 2 * wall, wall, deep - 0.06), enamel, 0, split, -0.03);
  const lining = add(new THREE.BoxGeometry(wide - 2 * wall - 0.01, split - 0.1, 0.01), inside, 0, 0.06 + (split - 0.06) / 2, -front + wall + 0.006);
  // Glass shelves.
  const glass = new THREE.MeshStandardMaterial({ color: '#dff1f8', transparent: true, opacity: 0.45, roughness: 0.05 });
  for (const y of FRIDGE.shelves) add(new THREE.BoxGeometry(wide - 2 * wall - 0.01, 0.008, deep - 0.12), glass, 0, y, -0.06);
  // The freezer door, shut, with its handle.
  add(new THREE.BoxGeometry(wide, tall - split - 0.01, 0.05), enamel, 0, split + (tall - split) / 2, front + 0.005);
  add(new THREE.BoxGeometry(0.025, 0.16, 0.03), steel, wide / 2 - 0.07, split + 0.12, front + 0.05);
  // The big door, hung from its left edge.
  const hinge = new THREE.Group();
  hinge.position.set(-wide / 2, 0, front - 0.02);
  group.add(hinge);
  const doorHigh = split - 0.075;
  add(new THREE.BoxGeometry(wide, doorHigh, 0.05), enamel, wide / 2, 0.065 + doorHigh / 2, 0.025, hinge);
  add(new THREE.BoxGeometry(0.025, 0.42, 0.03), steel, wide - 0.07, split - 0.32, 0.065, hinge);
  // On the inside of the door: two shelves, with bottles and a tin.
  for (const y of [0.35, 0.75]) {
    add(new THREE.BoxGeometry(wide - 0.1, 0.012, 0.09), inside, wide / 2, y, -0.045, hinge);
    add(new THREE.BoxGeometry(wide - 0.1, 0.06, 0.008), glass, wide / 2, y + 0.03, -0.09, hinge);
  }
  const bottle = new THREE.MeshStandardMaterial({ color: '#4caf6a', roughness: 0.2, transparent: true, opacity: 0.85 });
  for (const [px, py] of [[0.16, 0.356], [0.26, 0.356], [0.5, 0.756]]) {
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 14), bottle, px, py + 0.11, -0.045, hinge);
    add(new THREE.CylinderGeometry(0.012, 0.022, 0.05, 10), bottle, px, py + 0.245, -0.045, hinge);
  }
  add(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 16), steel, 0.38, 0.756 + 0.06, -0.045, hinge);
  // A light inside, on while it is open.
  const lamp = new THREE.PointLight('#eaf4ff', 0, 1.6, 2);
  lamp.position.set(0, split - 0.12, -0.1);
  group.add(lamp);
  group.traverse((m) => { if (m.isMesh && m.material === glass) m.userData.castShadow = false; });
  return { group, hinge, lining, lamp };
}

/** The tawa: a black iron disc, very slightly dished, on a flat iron handle with a wooden grip. */
function tawa() {
  const group = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: '#202022', roughness: 0.55, metalness: 0.6 });
  const profile = [new THREE.Vector2(0, 0.0), new THREE.Vector2(0.12, 0.003), new THREE.Vector2(0.15, 0.012), new THREE.Vector2(0.152, 0.018), new THREE.Vector2(0.148, 0.018), new THREE.Vector2(0.118, 0.008), new THREE.Vector2(0, 0.006)];
  const disc = new THREE.Mesh(new THREE.LatheGeometry(profile, 40), iron);
  group.add(disc);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.006, 0.022), iron);
  bar.position.set(0.21, 0.02, 0);
  bar.rotation.z = 0.12;
  group.add(bar);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.11, 12), new THREE.MeshStandardMaterial({ color: '#5b3a1e', roughness: 0.7 }));
  grip.rotation.z = Math.PI / 2 - 0.12;
  grip.position.set(0.32, 0.034, 0);
  group.add(grip);
  return group;
}

/** A roti that can lie flat or puff up: a low dome with its picture on top. */
function roti() {
  const geometry = new THREE.SphereGeometry(1, 36, 10, 0, TAU, 0, Math.PI / 2);
  // Lay the picture on it from above, so the spots are spread over the top.
  const p = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
  for (let i = 0; i < p.count; i += 1) uv.setXY(i, 0.5 + p.getX(i) * 0.5, 0.5 - p.getZ(i) * 0.5);
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: rotiPicture(), roughness: 0.85 }));
}

/** The chakla: a round wooden board on three short feet. */
function chakla() {
  const group = new THREE.Group();
  const timber = new THREE.MeshStandardMaterial({ color: '#d7ac72', roughness: 0.6 });
  const board = new THREE.Mesh(new THREE.CylinderGeometry(CHAKLA.radius, CHAKLA.radius * 0.97, 0.028, 40), timber);
  board.position.y = CHAKLA.tall - 0.014;
  group.add(board);
  for (let k = 0; k < 3; k += 1) {
    const a = (k / 3) * TAU + 0.5;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, CHAKLA.tall - 0.028, 10), timber);
    foot.position.set(Math.cos(a) * 0.09, (CHAKLA.tall - 0.028) / 2, Math.sin(a) * 0.09);
    group.add(foot);
  }
  return group;
}

/** A clear glass, its water, and the stream from the matka's tap. */
function glassAndWater() {
  const group = new THREE.Group();
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(GLASS.radius, GLASS.radius * 0.85, GLASS.tall, 28, 1, true),
    new THREE.MeshStandardMaterial({ color: '#eef7ff', transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
  );
  glass.position.y = GLASS.tall / 2;
  glass.renderOrder = 3;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(GLASS.radius * 0.85, GLASS.radius * 0.85, 0.008, 28), new THREE.MeshStandardMaterial({ color: '#e3eef7', transparent: true, opacity: 0.6, roughness: 0.1 }));
  foot.position.y = 0.004;
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(GLASS.radius * 0.93, GLASS.radius * 0.8, 1, 28),
    new THREE.MeshStandardMaterial({ color: '#86c9f0', transparent: true, opacity: 0.6, roughness: 0.08, depthWrite: false }),
  );
  water.renderOrder = 2;
  const stream = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0045, 0.0055, 1, 10),
    new THREE.MeshStandardMaterial({ color: '#a9dcf7', transparent: true, opacity: 0.75, roughness: 0.05 }),
  );
  for (const m of [glass, foot, water, stream]) { m.userData.castShadow = false; group.add(m); }
  glass.userData.castShadow = false;
  return { group, water, stream };
}

/* ---------------------------------------------------------- component -- */

AFRAME.registerComponent('homekitchen', {
  schema: {
    acts: { type: 'string', default: '' },
  },

  update() {
    this.build();
  },

  remove() {
    for (const name of ['room', 'stone', 'doors', 'mesh', 'steel', 'life']) this.el.removeObject3D(name);
  },

  build() {
    this.remove();
    this.acts = this.data.acts.trim().split(/\s+/);
    const group = new THREE.Group();
    for (const mesh of room()) group.add(mesh);
    this.el.setObject3D('room', group);

    const { stone, doorMesh, parts, bay } = platform();
    this.el.setObject3D('stone', stone);
    this.el.setObject3D('doors', doorMesh);
    const plain = new THREE.Mesh(mergeParts([...parts, ...bayHole(bay), ...windowParts(),
      // The tube light on the ceiling: its holder; the light itself glows (below).
      box(1.25, 0.03, 0.08, 0, ROOM.ceiling - 0.03, 0.4, '#f2f2f2')]),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }));
    this.el.setObject3D('mesh', plain);
    this.el.setObject3D('steel', new THREE.Mesh(mergeParts(steelParts()), steelMaterial()));

    // What moves.
    const life = new THREE.Group();
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.2, 12), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    tube.rotation.z = Math.PI / 2;
    tube.position.set(0, ROOM.ceiling - 0.065, 0.4);
    tube.userData.castShadow = false;
    life.add(tube);

    this.flames = STOVE.burners.map((bx) => {
      const f = flame();
      f.position.set(STOVE.x + bx, COUNTER.top + STOVE.tall + 0.02, STOVE.z);
      life.add(f);
      return f;
    });

    this.tawa = tawa();
    this.tawa.position.set(STOVE.x + STOVE.burners[1], ON_BURNER, STOVE.z);
    this.tawa.rotation.y = -0.5; // handle out to the right and a little forward
    life.add(this.tawa);
    this.tawaRoti = roti();
    this.tawaRoti.position.set(STOVE.x + STOVE.burners[1], ON_BURNER + 0.012, STOVE.z);
    life.add(this.tawaRoti);

    this.chakla = chakla();
    this.chakla.position.set(CHAKLA.x, COUNTER.top, CHAKLA.z);
    life.add(this.chakla);
    this.boardRoti = roti();
    this.boardRoti.position.set(CHAKLA.x, COUNTER.top + CHAKLA.tall, CHAKLA.z);
    life.add(this.boardRoti);

    const { group: glass, water, stream } = glassAndWater();
    glass.position.set(GLASS.x, COUNTER.top, GLASS.z);
    life.add(glass);
    this.glass = glass;
    this.water = water;
    this.stream = stream;

    const cold = fridge();
    life.add(cold.group);
    this.fridge = cold;

    this.el.setObject3D('life', life);
    this.made = true;
    this.tick();
  },

  tick() {
    if (!this.made) return;
    const acts = this.acts;
    const act = acts[Math.min(Math.max(stepNumber(), 1), acts.length) - 1] ?? 'hello';
    const t = stepSeconds();

    // The burners: both on to show the stove; one under the cooker; one under the tawa.
    const lit = { stove: [true, true], cooker: [true, false], tawa: [false, true] }[act] ?? [false, false];
    this.flames.forEach((f, i) => {
      // They catch a moment after the voice begins, as a stove does when the knob turns.
      const on = lit[i] && t > (act === 'stove' ? 1.2 : 0);
      f.visible = on;
      if (!on) return;
      const catching = act === 'stove' ? ease((t - 1.2) / 0.5) : 1;
      for (const tongue of f.userData.tongues) {
        const flick = 0.8 + 0.25 * Math.sin(t * 17 + tongue.userData.phase) + 0.1 * Math.sin(t * 31 + tongue.userData.phase * 2);
        tongue.scale.set(1, flick * catching, 1);
      }
    });

    // The tawa and its roti: on the stove for the tawa step and at the end.
    const tawaShown = act === 'tawa' || act === 'bye';
    this.tawa.visible = tawaShown;
    this.tawaRoti.visible = tawaShown;
    if (tawaShown) {
      // It lies flat, then puffs up round as it cooks, and stays puffed.
      const puff = act === 'tawa' ? ease((t - 3) / 1.6) : 1;
      const r = ROTI.big * 0.95;
      this.tawaRoti.scale.set(r, 0.004 + puff * 0.05 + 0.006 * puff * Math.sin(t * 3), r);
    }

    // The chakla and its roti: rolled out from a ball to a round as the rolling pin goes.
    const boardShown = act === 'rolling' || act === 'bye';
    this.chakla.visible = boardShown;
    this.boardRoti.visible = boardShown;
    if (boardShown) {
      const k = act === 'rolling' ? ease((t - 0.8) / 6) : 1;
      const r = ROTI.small + (ROTI.big - ROTI.small) * k;
      // A ball of dough first (as high as it is wide), pressed flat as it grows.
      this.boardRoti.scale.set(r, Math.max(0.0035, ROTI.small * 0.75 * (1 - k) ** 2), r);
    }

    // The fridge's door opens on its own step, and its light comes on.
    const open = act === 'fridge' ? ease((t - 0.8) / 1.4) : 0;
    this.fridge.hinge.rotation.y = -open * 1.85;
    this.fridge.lining.material.emissiveIntensity = open * 0.5;
    this.fridge.lamp.intensity = open * 1.2;

    // The glass under the matka's tap: it fills while the tap runs.
    const glassShown = act === 'glass' || act === 'bye';
    this.glass.visible = glassShown;
    if (glassShown) {
      const fill = act === 'glass' ? ease((t - 1.6) / 4.2) : 0.82;
      const level = 0.006 + fill * (GLASS.tall * 0.8);
      this.water.scale.set(1, level, 1);
      this.water.position.y = 0.008 + level / 2;
      const running = act === 'glass' && t > 1.2 && t < 6.0;
      this.stream.visible = running;
      if (running) {
        const fromY = SPOUT.y - COUNTER.top - 0.006;
        const toY = 0.008 + level;
        const length = Math.max(0.005, fromY - toY);
        this.stream.scale.set(1 + 0.15 * Math.sin(t * 40), length, 1 + 0.15 * Math.sin(t * 40));
        this.stream.position.set(SPOUT.x - GLASS.x, toY + length / 2, SPOUT.z - GLASS.z);
      }
    }
  },
});
