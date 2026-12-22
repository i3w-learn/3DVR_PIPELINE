/**
 * The drawn parts of the housing-society yard (app/stages/societyyard.json,
 * laid out by tools/build/sunnyrainy.js), where the sunny-day and rainy-day
 * lesson is taught.
 *
 * The yard's walls, flats, tree, bench, washing and pots are real models.
 * What no model gives is the yard's own masonry and paint, and without it the
 * place was a flat sheet of cement with a wall round it:
 *
 *   yardworks   what is built of brick and iron and throws a shadow:
 *               the gate in the wall (two pillars with lamps, two barred
 *               leaves, one standing open), the round brick seat built round
 *               the foot of the tree, the door of the flats (two steps, a
 *               canopy on posts, an open door, letter boxes), the raised
 *               footpath along the flats, and the tap on its post with a
 *               cement basin under it.
 *   yardmarks   what is only drawn on the cement and throws none: the joints
 *               between the slabs, and a hopscotch chalked by the children.
 *               They go darker with the cement when the rain wets it.
 *
 * Every place is given in the land's own metres ("x z …"), so the entity
 * stands at 0 0 0.
 */

import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const numbers = (text) => String(text ?? '').trim().split(/\s+/).map(Number);
const given = (list) => list.length >= 2 && list.every(Number.isFinite);
const rad = (degrees) => (degrees * Math.PI) / 180;

const box = (w, h, d, x, y, z, color, shade = [0.88, 1.03], turn = 0) => ({
  geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, { ry: turn }), color, shade,
});
const drum = (r, h, x, y, z, color, shade = [0.85, 1.03], sides = 28) => ({
  geometry: new THREE.CylinderGeometry(r, r, h, sides), matrix: place(x, y, z), color, shade,
});

/** Parts made in a space of their own (x across, z towards the yard), stood at a place in the land and turned. */
const stood = (parts, x, z, degrees) => {
  const where = place(x, 0, z, { ry: rad(degrees) });
  for (const part of parts) part.matrix = where.clone().multiply(part.matrix ?? new THREE.Matrix4());
  return parts;
};

const CREAM = '#ecd9a0', OXIDE = '#b9452e', CEMENT = '#cfc6b6', IRON = '#243b36';

/* -------------------------------------------------------------- the gate */

/** One leaf of the gate, hinged at 0 and reaching `wide` along +x: a frame, upright bars, a row of spear heads. */
function leaf(wide, high) {
  const parts = [];
  const t = 0.05;
  parts.push(box(wide, t, t, wide / 2, 0.22, 0, IRON), box(wide, t, t, wide / 2, high - 0.28, 0, IRON), box(wide, t, t, wide / 2, high * 0.5, 0, IRON));
  for (const x of [t / 2, wide - t / 2]) parts.push(box(t, high, t, x, high / 2, 0, IRON));
  const bars = Math.max(3, Math.round(wide / 0.14));
  for (let i = 1; i < bars; i += 1) {
    const x = (wide * i) / bars;
    parts.push(rod([x, 0.1, 0], [x, high, 0], 0.013, IRON, 5));
    parts.push({ geometry: new THREE.ConeGeometry(0.03, 0.1, 5), matrix: place(x, high + 0.05, 0), color: '#c9a227' });
  }
  return parts;
}

function gateParts(text, open) {
  const [x0, x1, z] = numbers(text);
  if (![x0, x1, z].every(Number.isFinite)) return [];
  const parts = [];
  const P = 0.62, HIGH = 2.75;
  for (const x of [x0, x1]) {
    parts.push(box(P, HIGH, P, x, HIGH / 2, z, CREAM, [0.9, 1.02]));
    parts.push(box(P + 0.04, 0.5, P + 0.04, x, 0.25, z, OXIDE, [0.9, 1]));
    parts.push(box(P + 0.14, 0.12, P + 0.14, x, HIGH + 0.06, z, OXIDE, [0.95, 1]));
    // A round lamp on each pillar.
    parts.push(drum(0.05, 0.16, x, HIGH + 0.2, z, IRON, [1, 1], 8));
    parts.push({ geometry: new THREE.SphereGeometry(0.19, 14, 10), matrix: place(x, HIGH + 0.44, z), color: '#fbf6e2', shade: [0.92, 1.05] });
  }
  // The leaves: the left one shut across its half of the way in, the right one swung in towards the yard.
  const wide = (x1 - x0 - P) / 2;
  parts.push(...leaf(wide, 1.95).map((part) => ({ ...part, matrix: place(x0 + P / 2, 0, z).multiply(part.matrix) })));
  parts.push(...leaf(wide, 1.95).map((part) => ({ ...part, matrix: place(x1 - P / 2, 0, z, { ry: Math.PI + rad(open) }).multiply(part.matrix) })));
  return parts;
}

/* --------------------------------------------------- the seat round the tree */

function seatParts(text) {
  const [x, z, r = 1.5, h = 0.42] = numbers(text);
  if (![x, z].every(Number.isFinite)) return [];
  const parts = [drum(r, h, x, h / 2, z, '#a9553c', [0.82, 1.02], 32)];
  // Courses of brick: a thin dark joint every eleven centimetres, and the upright joints of each course.
  const courses = Math.max(2, Math.round(h / 0.11));
  for (let i = 1; i < courses; i += 1) parts.push(drum(r + 0.004, 0.012, x, (h * i) / courses, z, '#6e3a2a', [1, 1], 32));
  for (let i = 0; i < courses; i += 1) {
    const count = Math.round((2 * Math.PI * r) / 0.24);
    for (let k = 0; k < count; k += 1) {
      const a = ((k + (i % 2) / 2) / count) * Math.PI * 2;
      parts.push({ geometry: new THREE.BoxGeometry(0.012, h / courses, 0.012), matrix: place(x + Math.sin(a) * (r + 0.002), (h * (i + 0.5)) / courses, z + Math.cos(a) * (r + 0.002), { ry: a }), color: '#6e3a2a' });
    }
  }
  // A plastered top to sit on, and the earth the tree stands in.
  parts.push(drum(r + 0.06, 0.07, x, h + 0.035, z, '#d9d0c0', [0.94, 1.02], 32));
  parts.push(drum(r - 0.42, 0.02, x, h + 0.075, z, '#6b5240', [1, 1], 24));
  return parts;
}

/* ------------------------------------------------------ the door of the flats */

function doorParts(text) {
  const [x, z, turn = 0] = numbers(text);
  if (![x, z].every(Number.isFinite)) return [];
  const parts = [];
  // Two steps up to a landing.
  parts.push(box(3.3, 0.15, 2.0, 0, 0.075, 1.0, '#c4bbab', [0.9, 1.02]));
  parts.push(box(2.7, 0.15, 1.6, 0, 0.225, 0.8, '#d2c9b9', [0.9, 1.02]));
  const floor = 0.3;
  // The doorway: a painted surround, the dark of the stair hall inside it, and a door standing open.
  const wide = 1.3, high = 2.15, f = 0.14;
  parts.push(box(wide, high, 0.06, 0, floor + high / 2, 0.035, '#2b2622', [0.8, 1]));
  for (const s of [-1, 1]) parts.push(box(f, high + f, 0.16, s * (wide / 2 + f / 2), floor + (high + f) / 2, 0.08, '#1f7a7a'));
  parts.push(box(wide + f * 2, f, 0.16, 0, floor + high + f / 2, 0.08, '#1f7a7a'));
  parts.push({ geometry: new THREE.BoxGeometry(wide * 0.5, high - 0.04, 0.05), matrix: place(-wide / 2 + 0.03, floor + high / 2, 0.08 + wide * 0.25, { ry: Math.PI / 2 - 0.25 }), color: '#8a5a33', shade: [0.85, 1.05] });
  // A fanlight over the door, with bars.
  parts.push(box(wide, 0.34, 0.05, 0, floor + high + f + 0.19, 0.05, '#3b4a52', [0.9, 1.1]));
  for (let i = 1; i < 5; i += 1) parts.push(box(0.03, 0.34, 0.07, -wide / 2 + (wide * i) / 5, floor + high + f + 0.19, 0.05, '#e7dfcf'));
  // The canopy over the landing, on two posts, with a fascia painted the colour of the wall's band.
  const top = floor + 2.75;
  parts.push(box(3.1, 0.14, 1.9, 0, top, 0.95, '#e4d7b6', [0.92, 1.02]));
  parts.push(box(3.14, 0.26, 0.06, 0, top - 0.02, 1.92, OXIDE, [0.92, 1.02]));
  for (const s of [-1, 1]) {
    parts.push(box(0.06, 0.26, 1.9, s * 1.56, top - 0.02, 0.95, OXIDE, [0.92, 1.02]));
    parts.push(box(0.13, top - floor, 0.13, s * 1.25, floor + (top - floor) / 2, 1.42, '#f1e7cf', [0.9, 1.02]));
  }
  // Letter boxes beside the door, a number plate over it, and a mat.
  for (let i = 0; i < 4; i += 1) {
    parts.push(box(0.24, 0.3, 0.1, wide / 2 + 0.42 + (i % 2) * 0.3, floor + 1.25 + Math.floor(i / 2) * 0.36, 0.06, '#c23b2e', [0.9, 1.05]));
    parts.push(box(0.16, 0.025, 0.11, wide / 2 + 0.42 + (i % 2) * 0.3, floor + 1.32 + Math.floor(i / 2) * 0.36, 0.062, '#2b2622'));
  }
  parts.push(box(0.9, 0.025, 0.55, 0, floor + 0.013, 0.5, '#8b5e3c', [1, 1]));
  return stood(parts, x, z, turn);
}

/* ----------------------------------------------------------- the footpath */

function pathParts(text) {
  const [x0, z0, x1, z1, h = 0.1] = numbers(text);
  if (![x0, z0, x1, z1].every(Number.isFinite)) return [];
  const w = Math.abs(x1 - x0), d = Math.abs(z1 - z0);
  const parts = [box(w, h, d, (x0 + x1) / 2, h / 2, (z0 + z1) / 2, '#cbc2b2', [0.9, 1.0])];
  // A kerb stone edge, painted in turns as kerbs are.
  const along = d >= w;
  const long = along ? d : w;
  const count = Math.round(long / 0.6);
  for (let i = 0; i < count; i += 1) {
    const k = (i + 0.5) / count - 0.5;
    const tone = i % 2 ? '#f2e9d2' : '#3a3a3a';
    if (along) parts.push(box(0.14, h + 0.02, long / count - 0.01, Math.min(x0, x1) + 0.07, (h + 0.02) / 2, (z0 + z1) / 2 + k * long, tone, [0.95, 1.02]));
    else parts.push(box(long / count - 0.01, h + 0.02, 0.14, (x0 + x1) / 2 + k * long, (h + 0.02) / 2, Math.max(z0, z1) - 0.07, tone, [0.95, 1.02]));
  }
  return parts;
}

/* ----------------------------------------------------------------- the tap */

function tapParts(text) {
  const [x, z, turn = 0] = numbers(text);
  if (![x, z].every(Number.isFinite)) return [];
  const parts = [];
  // A cement post against the wall, the pipe coming up its face.
  parts.push(box(0.3, 1.05, 0.26, 0, 0.525, 0, CEMENT, [0.86, 1.02]));
  parts.push(box(0.36, 0.06, 0.32, 0, 1.08, 0, '#bdb4a4'));
  parts.push(rod([0, 0.1, 0.15], [0, 0.82, 0.15], 0.022, '#8d8f92', 8));
  // The tap: a brass body, a spout turned down, a cross handle on top.
  const brass = '#c9982f';
  parts.push(rod([0, 0.82, 0.13], [0, 0.82, 0.34], 0.028, brass, 8));
  parts.push(rod([0, 0.84, 0.32], [0, 0.72, 0.36], 0.024, brass, 8));
  parts.push(rod([0, 0.82, 0.22], [0, 0.93, 0.22], 0.016, brass, 6));
  parts.push(box(0.14, 0.022, 0.03, 0, 0.94, 0.22, '#d23b2e'));
  parts.push(box(0.03, 0.022, 0.14, 0, 0.94, 0.22, '#d23b2e'));
  // The basin under it: a low kerb on three sides, a floor that slopes to an iron grating.
  parts.push(box(1.1, 0.05, 1.0, 0, 0.025, 0.62, '#b9b1a3', [1, 1]));
  for (const s of [-1, 1]) parts.push(box(0.1, 0.16, 1.0, s * 0.55, 0.08, 0.62, CEMENT));
  parts.push(box(1.2, 0.16, 0.1, 0, 0.08, 1.14, CEMENT));
  parts.push(box(0.26, 0.012, 0.26, 0.28, 0.056, 0.86, '#3a3d3f'));
  for (let i = 0; i < 4; i += 1) parts.push(box(0.22, 0.014, 0.018, 0.28, 0.06, 0.78 + i * 0.055, '#6e7275'));
  return stood(parts, x, z, turn);
}

AFRAME.registerComponent('yardworks', {
  schema: {
    /** The gate in the wall ahead: "x0 x1 z", the middles of its two pillars and the line of the wall. */
    gate: { type: 'string', default: '' },
    /** How far the right-hand leaf stands open, in degrees. */
    open: { type: 'number', default: 68 },
    /** The round brick seat built round the tree: "x z radius height". */
    seat: { type: 'string', default: '' },
    /** The door of the flats: "x z turn", the middle of its foot on the wall and the way it faces, in degrees. */
    door: { type: 'string', default: '' },
    /** The raised footpath along the flats: "x0 z0 x1 z1 height". */
    footpath: { type: 'string', default: '' },
    /** The tap on its post: "x z turn". */
    tap: { type: 'string', default: '' },
  },

  init() {
    const { gate, open, seat, door, footpath, tap } = this.data;
    const parts = [...gateParts(gate, open), ...seatParts(seat), ...doorParts(door), ...pathParts(footpath), ...tapParts(tap)];
    if (!parts.length) return;
    const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.castShadow = true;
    mesh.userData.receiveShadow = true;
    this.el.setObject3D('mesh', mesh);
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------- yardmarks -- */

/** The hopscotch, as the children chalked it: one, two, three and four side by side, five, six and seven, eight, and "home" at the top. */
function hopscotchPicture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  // 150 dots to the metre of a 3.4 m by 1.7 m court (the picture is stretched to fit it).
  const X = canvas.width / 1.7, Y = canvas.height / 3.4;
  const cell = 0.5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const rows = [[1], [2], [3, 4], [5], [6, 7], [8]];
  const inks = ['#ffffff', '#ffe04d', '#ff8fb8', '#8fd3ff', '#b6f58a', '#ffb347', '#ffffff', '#ffe04d'];
  const chalk = (draw) => {
    ctx.strokeStyle = '#fdfdf6';
    ctx.lineWidth = 0.05 * X;
    draw();
  };
  rows.forEach((row, r) => {
    const top = canvas.height - (0.15 + (r + 1) * cell) * Y;
    row.forEach((n, i) => {
      const left = (0.85 + (i - row.length / 2) * cell) * X;
      chalk(() => ctx.strokeRect(left, top, cell * X, cell * Y));
      ctx.save();
      ctx.translate(left + (cell * X) / 2, top + (cell * Y) / 2);
      // The picture is stretched more one way than the other: draw the figure so that it comes out upright and even.
      ctx.scale(1, Y / X);
      ctx.fillStyle = inks[n - 1];
      ctx.font = `bold ${Math.round(0.34 * X)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(n), 0, 0.01 * X);
      ctx.restore();
    });
  });
  // Home: half a ring at the far end.
  chalk(() => {
    ctx.beginPath();
    ctx.ellipse(0.85 * X, canvas.height - (0.15 + rows.length * cell) * Y, (cell * X) / 1.0, 0.42 * Y, 0, Math.PI, 0);
    ctx.stroke();
  });
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.anisotropy = 8;
  return picture;
}

AFRAME.registerComponent('yardmarks', {
  schema: {
    /** The cement the joints are cut in: "x0 z0 x1 z1", and how big a slab is, in metres. */
    slabs: { type: 'string', default: '' },
    every: { type: 'number', default: 1.5 },
    joint: { type: 'color', default: '#8f8779' },
    /** The hopscotch: "x z turn", its near end's middle and the way it runs, in degrees (0: straight away from the child). */
    hopscotch: { type: 'string', default: '' },
  },

  init() {
    const { slabs, every, joint, hopscotch } = this.data;
    this.group = new THREE.Group();
    this.looks = [];

    const [x0, z0, x1, z1] = numbers(slabs);
    if ([x0, z0, x1, z1].every(Number.isFinite)) {
      const parts = [];
      // (A `path` lies 15 mm over the ground, and each later one 5 mm over the one before: the joints are cut in the first.)
      const wide = 0.045, lift = 0.0185;
      for (let x = Math.min(x0, x1) + every; x < Math.max(x0, x1) - 0.2; x += every) parts.push({ geometry: new THREE.BoxGeometry(wide, 0.004, Math.abs(z1 - z0)), matrix: place(x, lift, (z0 + z1) / 2), color: joint });
      for (let z = Math.min(z0, z1) + every; z < Math.max(z0, z1) - 0.2; z += every) parts.push({ geometry: new THREE.BoxGeometry(Math.abs(x1 - x0), 0.004, wide), matrix: place((x0 + x1) / 2, lift, z), color: joint });
      const look = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      const mesh = new THREE.Mesh(mergeParts(parts), look);
      this.looks.push(look);
      this.group.add(mesh);
    }

    const [hx, hz, turn = 0] = numbers(hopscotch);
    if ([hx, hz].every(Number.isFinite)) {
      const court = new THREE.PlaneGeometry(1.7, 3.4);
      court.rotateX(-Math.PI / 2);
      court.translate(0, 0, -1.7);
      const look = new THREE.MeshStandardMaterial({ map: hopscotchPicture(), alphaTest: 0.4, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const mesh = new THREE.Mesh(court, look);
      mesh.position.set(hx, 0.021, hz);
      mesh.rotation.y = rad(turn);
      this.looks.push(look);
      this.group.add(mesh);
    }

    // They take the shadows that fall on the cement and throw none: `shadowed` reads this.
    this.group.traverse((mesh) => {
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.userData.castShadow = false;
      mesh.userData.receiveShadow = true;
    });
    this.el.setObject3D('mesh', this.group);
    this.since = 1;
    this.wet = 0;
  },

  /** As dark as the wet cement they are drawn on (rainfall.js darkens that by the same rule). */
  tick(time, delta) {
    this.since += delta / 1000;
    if (this.since > 0.5) {
      this.since = 0;
      this.rain = [...this.el.sceneEl.querySelectorAll('[rainfall]')].map((el) => el.components.rainfall).filter(Boolean);
    }
    const wet = Math.max(0, ...(this.rain ?? []).map((rain) => rain.wet ?? 0));
    if (wet === this.wet) return;
    this.wet = wet;
    const dark = 1 - 0.3 * wet * (2 - wet);
    for (const look of this.looks) look.color.setScalar(dark);
  },

  remove() {
    this.group?.traverse((mesh) => {
      if (!mesh.isMesh) return;
      mesh.geometry.dispose();
      mesh.material.map?.dispose();
      mesh.material.dispose();
    });
    this.el.removeObject3D('mesh');
  },
});
