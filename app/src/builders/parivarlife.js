/**
 * Meena's family, coming out into the courtyard one at a time.
 *
 * The "my family" lesson names a mother, a father, a grandmother, a
 * grandfather, a brother, a big sister and a baby. A row of people standing
 * still under a row of words teaches the words and not who they belong to.
 * So here each of them is met as one is met at a home: the door opens, the
 * one the voice names comes out of it and walks right up to the child, half
 * as tall as the picture; their name comes up beside their head; and they
 * do the one thing with Meena that a child knows them by. Her mother has a
 * plate of laddoos and a hug; her father lifts her high; her grandmother
 * pats her head and gives her a sweet; her grandfather comes with his stick
 * and reads her a story; Raju runs out bouncing a ball and throws it to
 * her; Rani comes from school with her bag and ruffles her hair. Then each
 * goes to stand in a row at the left, smaller and a little paler, and the
 * next one comes. The baby is carried out by his mother; his father brings
 * his little sofa, and she sits him on it and he claps. At the end they all
 * come together round him, a frame closes round them and a camera flashes:
 * the family photograph.
 *
 * Drawn here: the courtyard (a round tiled floor raised like a low stage, a
 * low strip of the house wall with its door, a tulsi in its pedestal), the
 * things in people's hands, the frame and the heart. The family themselves
 * are built by parivar-folk.js, all eight by one hand. The names are the
 * lesson's own objects, hung by tools/build/myfamily.js. Where everything
 * stands, who the family are and the seconds things happen at are
 * parivar-plan.js, which that tool reads too.
 *
 * Nothing here remembers anything: each frame everybody is asked "it is
 * second 3 of the step called `father`, where are you and what are you
 * doing?", and the answer is a sum. So a paused lesson holds still, a step
 * gone back to starts again, and thirty headsets agree.
 */

import { ACTS, FOLK, NAMED, PARIVAR_COLOURS as INK, parivarPlan } from './parivar-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import {
  armTo, blink, breathe, cheer, clap, faceTo, handAt, kneel, look, namaste, pale, person, reachFor, rest, satchel, sit, stride, unmake, wave,
} from './parivar-folk.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** Part of the way from one way of facing to another, by the shorter way round. */
const veer = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
/** 0 before `from` and after `to`, 1 between them, eased over `fade` seconds at each end. */
const during = (t, from, to, fade = 0.3) => smooth((t - from) / fade) * (1 - smooth((t - (to - fade)) / fade));
/** 0 until `from`, and 1 from `over` seconds after it. */
const after = (t, from, over = 0.3) => smooth((t - from) / over);

/* ------------------------------------------------------------- drawing -- */

const box = (w, h, d, x, y, z, color, turn = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turn), color });
const drum = (top, foot, h, x, y, z, color, turn = {}, sides = 20) => ({ geometry: new THREE.CylinderGeometry(top, foot, h, sides), matrix: place(x, y, z, turn), color });
const ball = (r, x, y, z, color, turn = {}, more = {}) => ({ geometry: new THREE.SphereGeometry(r, 16, 12), matrix: place(x, y, z, turn), color, shade: [0.86, 1.06], ...more });

/** Parts as one thing of matte colour. */
function made(parts, { casts = true, takes = true } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = takes;
  return mesh;
}

/** A picture painted once, in the browser, to be laid on something. */
function painted(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  paint(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/**
 * The courtyard floor: square clay tiles of two near colours with pale
 * joints, and a band of pale stone round the edge. Quiet on purpose: it is
 * what people stand on, not what is looked at.
 */
function floorPicture({ rx, rz, tile, edge }) {
  const W = 1536, H = Math.round((W * rz) / rx), perMetre = W / (rx * 2);
  return painted(W, H, (c) => {
    c.fillStyle = INK.grout; c.fillRect(0, 0, W, H);
    const size = tile * perMetre, gap = Math.max(2, size * 0.045);
    const across = Math.ceil(W / size / 2) + 1, down = Math.ceil(H / size / 2) + 1;
    for (let i = -across; i < across; i += 1) {
      for (let j = -down; j < down; j += 1) {
        c.fillStyle = (i + j) % 2 === 0 ? INK.tile : INK.tileOther;
        c.fillRect(W / 2 + i * size + gap / 2, H / 2 + j * size + gap / 2, size - gap, size - gap);
      }
    }
    // The stone edge, and a thin clay line inside it.
    const band = edge * perMetre;
    c.strokeStyle = INK.stone; c.lineWidth = band * 2;
    c.beginPath(); c.ellipse(W / 2, H / 2, W / 2, H / 2, 0, 0, TAU); c.stroke();
    c.strokeStyle = INK.clay; c.lineWidth = Math.max(3, band * 0.13);
    c.beginPath(); c.ellipse(W / 2, H / 2, W / 2 - band * 1.12, H / 2 - band * 1.12, 0, 0, TAU); c.stroke();
  });
}

function courtyard(plan) {
  const { court, floor } = plan;
  const group = new THREE.Group();
  const top = new THREE.Mesh(
    new THREE.CircleGeometry(1, 96),
    new THREE.MeshStandardMaterial({ map: floorPicture(court), roughness: 0.94, metalness: 0 }),
  );
  top.rotation.x = -Math.PI / 2;
  top.scale.set(court.rx, court.rz, 1);
  top.position.set(court.x, floor, court.z);
  top.userData.castShadow = false;
  top.userData.receiveShadow = true;
  const side = made([
    { geometry: new THREE.CylinderGeometry(1, 1, floor, 96, 1, true), matrix: place(court.x, floor / 2, court.z, { sx: court.rx, sz: court.rz }), color: INK.clay, shade: [0.8, 1.02] },
    // What it stands on: a step of pale stone, a little wider.
    { geometry: new THREE.CylinderGeometry(1, 1, 0.06, 96), matrix: place(court.x, 0.03, court.z, { sx: court.rx + 0.14, sz: court.rz + 0.14 }), color: INK.stone },
  ]);
  group.add(top, side);
  return group;
}

/** The outline of the doorway: straight sides and a round top. `half` is half its width. */
function archway(half, straight) {
  const shape = new THREE.Shape();
  shape.moveTo(-half, 0);
  shape.lineTo(half, 0);
  shape.lineTo(half, straight);
  shape.absarc(0, straight, half, 0, Math.PI, false);
  shape.lineTo(-half, 0);
  return shape;
}

/** The strip of house wall, and the frame of the door in the middle of it. */
function houseWall(plan) {
  const { wall, door, floor } = plan;
  const half = door.wide / 2, outer = half + door.frame;
  const parts = [];
  const length = wall.wide / 2 - outer;
  for (const s of [-1, 1]) {
    const x = s * (outer + length / 2);
    parts.push(box(length, wall.high, wall.thick, x, floor + wall.high / 2, wall.z, INK.wall));
    // A clay band along the foot of the wall, and a coping of round clay tiles along the top.
    parts.push(box(length, 0.2, wall.thick + 0.03, x, floor + 0.1, wall.z, INK.band));
    parts.push(box(length + 0.05, 0.05, wall.thick + 0.1, x + s * 0.025, floor + wall.high + 0.025, wall.z, INK.clay));
    const tiles = Math.round(length / 0.13);
    for (let i = 0; i < tiles; i += 1) {
      const tx = s * (outer + (i + 0.5) * (length / tiles));
      parts.push(drum(0.058, 0.058, wall.thick + 0.12, tx, floor + wall.high + 0.06, wall.z, i % 2 ? INK.clay : INK.clayDark, { rx: Math.PI / 2 }, 10));
    }
  }

  // The frame: one band of clay up one side, over the top and down the other.
  const band = new THREE.Shape();
  band.moveTo(-outer, 0);
  band.lineTo(-outer, door.straight);
  band.absarc(0, door.straight, outer, Math.PI, 0, true);
  band.lineTo(outer, 0);
  band.lineTo(half, 0);
  band.lineTo(half, door.straight);
  band.absarc(0, door.straight, half, 0, Math.PI, false);
  band.lineTo(-half, 0);
  band.lineTo(-outer, 0);
  parts.push({
    geometry: new THREE.ExtrudeGeometry(band, { depth: door.deep, bevelEnabled: false, curveSegments: 28 }),
    matrix: place(0, floor, wall.z - door.deep / 2), color: INK.clay,
  });
  // The stone step in front of the door.
  parts.push(box(outer * 2 + 0.16, 0.05, 0.34, 0, floor + 0.025, wall.z + door.deep / 2 + 0.17, INK.stone));
  // A string of marigolds across the top of the doorway: this is a house where somebody is welcome.
  const flowers = 13;
  for (let i = 0; i < flowers; i += 1) {
    const k = i / (flowers - 1), x = (k - 0.5) * 2 * (half - 0.03);
    const y = door.straight + Math.sqrt(Math.max(0, (half - 0.02) ** 2 - x * x)) - 0.075 - 0.1 * Math.sin(Math.PI * k);
    parts.push(ball(0.036, x, floor + y, wall.z + door.deep / 2 + 0.03, i % 2 ? '#f7c531' : '#f28a1e'));
  }
  const group = new THREE.Group();
  group.add(made(parts));

  // Indoors: dark and warm, just behind the frame. Whoever goes in is gone behind it.
  const dark = new THREE.Mesh(
    new THREE.ShapeGeometry(archway(half + door.frame * 0.45, door.straight), 28),
    new THREE.MeshBasicMaterial({ color: INK.indoors, fog: false }),
  );
  dark.position.set(0, floor, wall.z - door.deep / 2 + 0.012);
  dark.userData.castShadow = false;
  dark.userData.receiveShadow = false;
  group.add(dark);
  return group;
}

/**
 * One leaf of the door, hung by its outer edge: `s` is -1 for the one on the
 * child's left. It opens outwards and lies back against the wall, so the
 * open door is two teal wings either side of the doorway.
 */
function doorLeaf(plan, s) {
  const { door, wall, floor } = plan;
  const half = door.wide / 2;
  const shape = new THREE.Shape();
  // Drawn from its hinge towards the middle of the doorway.
  shape.moveTo(0, 0);
  if (s < 0) {
    shape.lineTo(half, 0);
    shape.lineTo(half, door.straight + half);
    shape.absarc(half, door.straight, half, Math.PI / 2, Math.PI, false);
    shape.lineTo(0, 0);
  } else {
    shape.lineTo(0, door.straight);
    shape.absarc(-half, door.straight, half, 0, Math.PI / 2, false);
    shape.lineTo(-half, 0);
    shape.lineTo(0, 0);
  }
  const mid = -s * half * 0.52;
  const leaf = made([
    { geometry: new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false, curveSegments: 20 }), matrix: place(0, 0, -0.02), color: INK.door },
    // Two sunk panels on each face, and a brass knob by the edge where the leaves meet.
    ...[-1, 1].flatMap((face) => [
      box(half * 0.62, door.straight * 0.4, 0.012, mid, door.straight * 0.27, face * 0.022, INK.doorLight),
      box(half * 0.62, door.straight * 0.36, 0.012, mid, door.straight * 0.72, face * 0.022, INK.doorLight),
      ball(0.028, -s * half * 0.88, door.straight * 0.52, face * 0.04, INK.brass),
    ]),
  ]);
  const hinge = new THREE.Group();
  hinge.position.set(s * half, floor, wall.z + door.deep / 2 + 0.03);
  hinge.add(leaf);
  return hinge;
}

/** The tulsi: a square painted pedestal with a lamp in a niche, and the plant growing out of the top of it. */
function tulsiPlant() {
  const parts = [
    box(0.58, 0.07, 0.58, 0, 0.035, 0, INK.clayDark),
    box(0.42, 0.46, 0.42, 0, 0.3, 0, INK.wall),
    box(0.45, 0.05, 0.45, 0, 0.13, 0, INK.clay),
    box(0.52, 0.06, 0.52, 0, 0.56, 0, INK.clay),
    box(0.36, 0.17, 0.36, 0, 0.675, 0, INK.wall),
    box(0.42, 0.04, 0.42, 0, 0.78, 0, INK.clay),
    box(0.32, 0.02, 0.32, 0, 0.805, 0, '#6b4a32'),
    // The niche in the front, and the lamp in it.
    box(0.15, 0.19, 0.012, 0, 0.34, 0.211, INK.clayDark),
    drum(0.034, 0.02, 0.022, 0, 0.262, 0.235, INK.brass, {}, 12),
    { geometry: new THREE.ConeGeometry(0.014, 0.05, 8), matrix: place(0, 0.3, 0.235), color: '#ffb02e' },
  ];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(ball(0.036, sx * 0.19, 0.825, sz * 0.19, INK.clay));
  // The plant: thin stems, each with small bunches of leaves up it and a spike of flowers at its tip.
  const stems = [[0, 0, 0.5], [0.09, 0.03, 0.42], [-0.1, 0.02, 0.44], [0.03, -0.09, 0.38], [-0.04, 0.1, 0.36], [0.13, -0.06, 0.3], [-0.13, -0.07, 0.31]];
  stems.forEach(([x, z, high], i) => {
    const foot = [x * 0.35, 0.81, z * 0.35], tip = [x * 1.25, 0.81 + high, z * 1.25];
    parts.push(rod(foot, tip, 0.008, INK.stem, 5));
    const bunches = 3 + (i % 2);
    for (let b = 0; b < bunches; b += 1) {
      const k = 0.32 + (0.68 * b) / (bunches - 1), turn = i * 2.4 + b * 1.9;
      const r = 0.05 + 0.022 * ((i + b) % 3);
      parts.push(ball(r, mix(foot[0], tip[0], k) + 0.035 * Math.cos(turn), mix(foot[1], tip[1], k), mix(foot[2], tip[2], k) + 0.035 * Math.sin(turn),
        (i + b) % 2 ? INK.leaf : INK.leafDark, { sy: 0.72 }, { lumpy: 0.2, shade: [0.8, 1.08] }));
    }
    parts.push({ geometry: new THREE.ConeGeometry(0.014, 0.085, 6), matrix: place(tip[0], tip[1] + 0.045, tip[2]), color: '#8d5c94' });
  });
  return made(parts);
}

/** The baby's sofa: small, round-armed and mustard yellow, with a coral cushion. Its middle on the ground at the origin, its front to +z. */
function littleSofa({ wide: W, deep: D, seat, back }) {
  const arm = seat + 0.14;
  const parts = [
    box(W, seat - 0.05, D, 0, 0.03 + (seat - 0.05) / 2, 0, INK.sofaDark),
    box(W - 0.2, 0.05, D - 0.12, 0, seat - 0.025, 0.05, INK.sofa),
    box(W, back - 0.1, 0.13, 0, 0.03 + (back - 0.1) / 2, -D / 2 + 0.065, INK.sofa),
    drum(0.065, 0.065, W, 0, back - 0.065, -D / 2 + 0.065, INK.sofa, { rz: Math.PI / 2 }, 16),
    ball(0.085, -W / 2 + 0.2, seat + 0.085, -D / 2 + 0.17, INK.cushion, { sz: 0.6 }),
  ];
  for (const s of [-1, 1]) {
    parts.push(box(0.11, arm - 0.085, D, s * (W / 2 - 0.055), 0.03 + (arm - 0.085) / 2, 0, INK.sofa));
    parts.push(drum(0.062, 0.062, D, s * (W / 2 - 0.055), arm - 0.062, 0, INK.sofa, { rx: Math.PI / 2 }, 16));
    for (const f of [-1, 1]) parts.push(drum(0.022, 0.018, 0.03, s * (W / 2 - 0.07), 0.015, f * (D / 2 - 0.06), '#8a5a36', {}, 8));
  }
  return made(parts);
}

/** A heart, 1 across, its middle at the origin. */
function heartMesh() {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.42);
  shape.bezierCurveTo(-0.14, -0.3, -0.52, -0.06, -0.52, 0.2);
  shape.bezierCurveTo(-0.52, 0.4, -0.38, 0.5, -0.25, 0.5);
  shape.bezierCurveTo(-0.13, 0.5, -0.04, 0.43, 0, 0.32);
  shape.bezierCurveTo(0.04, 0.43, 0.13, 0.5, 0.25, 0.5);
  shape.bezierCurveTo(0.38, 0.5, 0.52, 0.4, 0.52, 0.2);
  shape.bezierCurveTo(0.52, -0.06, 0.14, -0.3, 0, -0.42);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 4, curveSegments: 20 });
  geometry.translate(0, 0, -0.08);
  const mesh = made([{ geometry, color: INK.heart }], { casts: false, takes: false });
  return mesh;
}


/* ------------------------------------------------- things in their hands -- */

/** A steel plate of laddoos. Its middle on the origin. */
function thali() {
  const parts = [
    drum(0.17, 0.15, 0.022, 0, 0.011, 0, '#c9d1d9', {}, 24),
    { geometry: new THREE.TorusGeometry(0.168, 0.012, 6, 28), matrix: place(0, 0.024, 0, { rx: Math.PI / 2 }), color: '#e4e9ee' },
  ];
  const ring = 6;
  for (let i = 0; i < ring; i += 1) {
    const a = (i * TAU) / ring;
    parts.push(ball(0.047, 0.088 * Math.cos(a), 0.064, 0.088 * Math.sin(a), i % 2 ? '#f2a31b' : '#f6b930'));
  }
  parts.push(ball(0.047, 0, 0.064, 0, '#f6b930'), ball(0.047, 0, 0.135, 0, '#f2a31b'));
  return made(parts, { takes: false });
}

/** One sweet. */
function laddoo() {
  return made([ball(0.046, 0, 0, 0, '#f6b930')], { takes: false });
}

/** A walking stick with a crook: its tip on the origin, standing up. */
function walkingStick(long) {
  return made([
    drum(0.016, 0.014, long, 0, long / 2, 0, '#8a5a36', {}, 8),
    { geometry: new THREE.TorusGeometry(0.05, 0.016, 6, 12, Math.PI), matrix: place(0, long, -0.05, { ry: Math.PI / 2 }), color: '#8a5a36' },
    drum(0.019, 0.019, 0.03, 0, 0.015, 0, '#3a2a20', {}, 8),
  ], { takes: false });
}

/** A story book, held open: seen from behind it is two red covers, with its pages to whoever reads it. */
function storyBook() {
  const book = new THREE.Group();
  for (const s of [-1, 1]) {
    const half = made([
      box(0.15, 0.2, 0.012, s * 0.075, 0, 0, '#d8402f'),
      box(0.138, 0.184, 0.014, s * 0.073, 0, -0.012, '#fff8e8'),
      { geometry: new THREE.CircleGeometry(0.034, 5), matrix: place(s * 0.078, 0.012, 0.0075, { rz: Math.PI / 2 }), color: '#f7c531' },
    ], { takes: false });
    half.rotation.y = s * 0.42;
    book.add(half);
  }
  return book;
}

/** Raju's ball: red and cream in stripes. */
function toyBall(r) {
  const parts = [];
  for (let i = 0; i < 6; i += 1) {
    parts.push({ geometry: new THREE.SphereGeometry(r, 6, 12, (i * TAU) / 6, TAU / 6), matrix: place(0, 0, 0, { rz: 0.5 }), color: i % 2 ? '#fff6e0' : '#e8453a', shade: [0.9, 1.05] });
  }
  return made(parts, { takes: false });
}

/** The frame of the family picture: four bars and a stud at each corner. Its middle on the origin. */
function photoFrame({ left, right, foot, top, bar }) {
  const w = right - left, h = top - foot, deep = 0.04;
  const parts = [
    box(w + bar * 2, bar, deep, 0, h / 2 + bar / 2, 0, INK.frame),
    box(w + bar * 2, bar, deep, 0, -h / 2 - bar / 2, 0, INK.frame),
    box(bar, h, deep, -w / 2 - bar / 2, 0, 0, INK.frame),
    box(bar, h, deep, w / 2 + bar / 2, 0, 0, INK.frame),
  ];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) parts.push(ball(bar * 0.5, sx * (w / 2 + bar / 2), sy * (h / 2 + bar / 2), deep / 2, INK.frameDark, { sz: 0.6 }));
  return made(parts, { casts: false, takes: false });
}

/** The flash of the camera: a sheet of white light between the child and the family, there for a moment. */
function flashOfLight() {
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 6),
    new THREE.MeshBasicMaterial({ color: '#fffdf4', transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, toneMapped: false }),
  );
  sheet.renderOrder = 999;
  sheet.userData.castShadow = false;
  sheet.userData.receiveShadow = false;
  return sheet;
}

/* ------------------------------------------------------------- the play -- */

/** How far a point is along a line of places, and the place `metres` down it into `out`. */
function lineOf(points) {
  const far = [0];
  for (let i = 1; i < points.length; i += 1) far.push(far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return { points, far, length: far[far.length - 1] };
}
function pointOn(line, metres, out) {
  const s = Math.max(0, Math.min(line.length, metres));
  let i = 1;
  while (i < line.far.length - 1 && line.far[i] < s) i += 1;
  const k = (s - line.far[i - 1]) / (line.far[i] - line.far[i - 1] || 1);
  out[0] = mix(line.points[i - 1][0], line.points[i][0], k);
  out[1] = mix(line.points[i - 1][1], line.points[i][1], k);
  return out;
}

const same = (a, b) => a[0] === b[0] && a[1] === b[1];

/**
 * Everybody's part, step by step: where each begins the step and the walks
 * they make in it. A walk is { t: [from, to] seconds, to: [places], run: at
 * a run, side: a step or two that turns nobody away from the child }.
 * Somebody with no part on a step is indoors. (The baby has no part: he is
 * carried.)
 */
function parts(plan) {
  const { spots: S, times: T } = plan;
  const play = {};
  ACTS.forEach((act, i) => {
    const step = i + 1, page = {};
    for (const [who, named] of Object.entries(NAMED)) {
      if (who === 'baby' || step < named) continue;
      if (step === named) page[who] = { start: S.inside, moves: [{ t: T.comes[who] ?? T.comes.all, to: [S.front[who]], run: who === 'brother' }] };
      else if (step === named + 1) page[who] = { start: S.front[who], moves: [{ t: T.goes[who] ?? T.goes.all, to: [S.row[who]] }] };
      else page[who] = { start: S.row[who], moves: [] };
    }
    // Meena: back to her own place as the step begins, and then to whoever has come.
    const from = S.with[ACTS[i - 1]] ?? S.host;
    const moves = [];
    if (!same(from, S.host)) moves.push({ t: T.back, to: [S.host], side: true });
    if (T[act]?.meets) moves.push({ t: T[act].meets, to: [S.with[act]], side: true, run: act === 'father' });
    page.meena = { start: from, moves };
    play[act] = page;
  });

  play.hello.meena = { start: S.hello, moves: [{ t: T.hello.aside, to: [S.host], side: true }] };

  // The parents go in for the baby while the big sister is still being met.
  const F = T.sister.fetch;
  play.sister.father.moves.push({ t: F.father, to: [[-0.3, -3.5], S.door, S.inside] });
  play.sister.mother.moves.push({ t: F.mother, to: [[-0.45, -3.45], S.door, S.inside] });

  // The father comes first with the sofa and stops behind where he puts it; the mother comes with the baby and stands beside it.
  play.baby.father = { start: S.inside, moves: [{ t: T.baby.father, to: [S.behind] }] };
  play.baby.mother = { start: S.inside, moves: [{ t: T.baby.mother, to: [[-0.22, -3.3], S.beside] }] };
  play.baby.meena = { start: S.with.sister, moves: [{ t: T.back, to: [S.with.baby] }] };

  // The picture: everybody to their place in it.
  const G = T.family.gather;
  play.family = {
    father: { start: S.behind, moves: [{ t: [G[0], G[1] - 0.5], to: [S.photo.father], side: true }] },
    mother: { start: S.beside, moves: [{ t: [G[0] + 0.4, G[1]], to: [[-0.25, -2.75], S.photo.mother], side: true }] },
    grandmother: { start: S.row.grandmother, moves: [{ t: G, to: [S.photo.grandmother] }] },
    grandfather: { start: S.row.grandfather, moves: [{ t: G, to: [S.photo.grandfather] }] },
    sister: { start: S.row.sister, moves: [{ t: [G[0], G[1] - 0.4], to: [[-0.82, -3.05], [-0.3, -2.72], S.photo.sister] }] },
    brother: { start: S.row.brother, moves: [{ t: G, to: [S.photo.brother] }] },
    meena: { start: S.with.baby, moves: [{ t: [G[0], G[1] - 0.3], to: [[-0.4, -1.62], [0.3, -1.62], S.photo.meena], side: true }] },
  };
  play.love = {};
  for (const who of Object.keys(S.photo)) play.love[who] = { start: S.photo[who], moves: [] };
  play.love.meena.moves.push({ t: T.love.asks, to: [S.ask], side: true });

  for (const page of Object.values(play)) {
    for (const part of Object.values(page)) {
      let from = part.start;
      for (const move of part.moves) {
        move.line = lineOf([from, ...move.to]);
        from = move.to[move.to.length - 1];
      }
    }
  }
  return play;
}

const spot = [0, 0];
const ahead = [0, 0];

/**
 * Where somebody is at second `t` of a part: into `out` their place (x, z),
 * the way they face, how far they have walked, how much of a walk is in
 * them (0 standing, 1 in full stride), whether it is a run, and whether
 * they are on their way.
 */
function whereabouts(part, t, eye, out) {
  let x = part.start[0], z = part.start[1];
  out.gone = 0;
  out.stride = 0;
  out.run = 0;
  out.moving = false;
  const home = (px, pz) => Math.atan2(eye.x - px, eye.z - pz);
  out.facing = home(x, z);
  for (const move of part.moves) {
    const [t0, t1] = move.t, { line } = move;
    if (t <= t0) break;
    const end = line.points[line.points.length - 1];
    if (t >= t1 || line.length < 0.001) {
      x = end[0]; z = end[1];
      out.gone += line.length;
      out.facing = home(x, z);
      continue;
    }
    const s = line.length * smooth((t - t0) / (t1 - t0));
    pointOn(line, s, spot);
    // The way it is going, taken a little ahead and a little behind, so a body turns through a corner.
    pointOn(line, s + 0.2, ahead);
    const fx = ahead[0], fz = ahead[1];
    pointOn(line, s - 0.2, ahead);
    const heading = Math.atan2(fx - ahead[0], fz - ahead[1]);
    const turn = Math.min(0.4, (t1 - t0) / 3);
    const going = move.side ? home(spot[0], spot[1]) : heading;
    out.facing = veer(home(end[0], end[1]), veer(home(x, z), going, smooth((t - t0) / turn)), smooth((t1 - t) / turn));
    out.gone += s;
    out.stride = clamp01(Math.min(s, line.length - s) / 0.14);
    out.run = move.run ? 1 : 0;
    out.moving = true;
    x = spot[0]; z = spot[1];
    break;
  }
  out.x = x; out.z = z;
  return out;
}

/** How far behind the wall somebody is wholly behind the dark of the doorway, and is not drawn. */
const INDOORS = 0.45;
const PAGE = new THREE.Color(INK.page);
const NAMES = Object.keys(FOLK);
/** How long the grandfather's stick is, and how big Raju's ball. */
const STICK = 0.8;
const BALL = 0.085;
const UP = new THREE.Vector3(0, 1, 0);
const A0 = new THREE.Vector3(), A1 = new THREE.Vector3(), A2 = new THREE.Vector3(), A3 = new THREE.Vector3();
const PL = new THREE.Vector3(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3();

AFRAME.registerComponent('parivarlife', {
  schema: {
    /** What happens on each step, in step order (see ACTS in parivar-plan.js). */
    acts: { type: 'string', default: ACTS.join(' ') },
    /** Where the heart of the last step hangs, and how wide it is. */
    heart: { type: 'vec3', default: { x: 1.4, y: 2.85, z: -3.9 } },
    heartSize: { type: 'number', default: 0.6 },
  },

  init() {
    const plan = parivarPlan();
    this.plan = plan;
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    this.script = parts(plan);

    const root = new THREE.Group();
    this.root = root;
    root.add(courtyard(plan), houseWall(plan));
    this.leaves = [doorLeaf(plan, -1), doorLeaf(plan, 1)];
    root.add(...this.leaves);
    const tulsi = tulsiPlant();
    tulsi.position.set(plan.tulsi.x, plan.floor, plan.tulsi.z);
    tulsi.scale.setScalar(plan.tulsi.size);
    root.add(tulsi);

    this.people = {};
    this.at = {};
    for (const name of NAMES) {
      const who = person(FOLK[name]);
      who.group.visible = false;
      this.people[name] = who;
      this.at[name] = { x: 0, z: 0, facing: 0, gone: 0, stride: 0, run: 0, moving: false, waits: 0 };
      root.add(who.group);
    }
    this.bag = satchel(this.people.sister);
    this.stick = walkingStick(STICK);
    this.people.grandfather.group.add(this.stick);

    this.sofa = littleSofa(plan.sofa);
    this.plate = thali();
    this.sweet = laddoo();
    this.book = storyBook();
    this.ball = toyBall(BALL);
    this.frame = photoFrame(plan.frame);
    this.frame.position.set((plan.frame.left + plan.frame.right) / 2, (plan.frame.foot + plan.frame.top) / 2, plan.frame.z);
    this.flash = flashOfLight();
    this.flash.position.set(0, 1.3, -1.25);
    this.heart = heartMesh();
    this.props = [this.sofa, this.plate, this.sweet, this.book, this.ball, this.frame, this.flash, this.heart];
    for (const prop of this.props) prop.visible = false;
    root.add(...this.props);
    this.el.setObject3D('life', root);
  },

  remove() {
    for (const who of Object.values(this.people)) unmake(who);
    const shared = flatMaterial();
    this.root.traverse((object) => {
      if (!object.isMesh) return;
      object.geometry.dispose();
      if (object.material !== shared) { object.material.map?.dispose?.(); object.material.dispose(); }
    });
    this.el.removeObject3D('life');
  },

  tick() {
    const act = this.acts[Math.min(stepNumber(), this.acts.length) - 1];
    if (!act || !this[act]) return;
    const t = stepSeconds();
    const { plan, people } = this;
    const { floor, eye, times: T } = plan;
    const step = ACTS.indexOf(act) + 1;
    /** A clock that never starts a step where it started the last: for blinking and breathing. */
    const clock = step * 7.3 + t;

    // The door: shut until Meena asks the child in, and open from then on.
    const open = act === 'hello' ? smooth((t - T.hello.opens[0]) / (T.hello.opens[1] - T.hello.opens[0])) : 1;
    const swing = (plan.door.opens * Math.PI) / 180;
    this.leaves[0].rotation.y = -swing * open;
    this.leaves[1].rotation.y = swing * open;

    // Everybody: where they are, walking or standing, alive.
    const page = this.script[act];
    for (const name of NAMES) {
      const who = people[name], part = page[name], at = this.at[name];
      rest(who);
      at.waits = 0;
      if (!part) { who.group.visible = false; continue; }
      whereabouts(part, t, eye, at);
      who.group.visible = at.z > plan.wall.z - INDOORS;
      who.group.position.set(at.x, floor, at.z);
      who.group.rotation.set(0, at.facing, 0);
      stride(who, at.gone, at.stride, at.run);
      if (at.stride < 1) breathe(who, clock);
      blink(who, clock);
      // Those who have been named wait in the row, a little paler.
      if (NAMED[name] && step > NAMED[name] && step <= NAMED.baby) {
        at.waits = step === NAMED[name] + 1 ? smooth((t - 0.5) / 1.2) : 1;
        const fetch = act === 'sister' && T.sister.fetch[name];
        if (fetch) at.waits = 1 - smooth((t - fetch[0] + 0.3) / 0.6);
        if (act === 'baby' && (name === 'mother' || name === 'father')) at.waits = 0;
      }
      pale(who, Math.round(at.waits * 8) / 8, PAGE);
    }

    for (const prop of this.props) prop.visible = false;
    this.bag.visible = act === 'sister';
    this.stickInHand();
    if (step > NAMED.brother) this.ballOnHip();
    this[act](t);

    // Those who wait watch the one at the front.
    const named = Object.keys(NAMED).find((who) => NAMED[who] === step);
    if (named) {
      const seen = people[named], high = named === 'baby' ? 0.3 : seen.eyesHigh;
      for (const name of NAMES) {
        const at = this.at[name];
        if (at.waits > 0.5 && !at.moving) faceTo(people[name], seen.group.position.x, seen.group.position.y + high, seen.group.position.z, 0.5, 1);
      }
    }
  },

  /* ---- small things the steps are made of ---- */

  /** A place in the room: `front` metres in front of somebody, `side` to their own +x side, `high` over their feet. */
  by(who, front, side, high, out) {
    const f = who.group.rotation.y, p = who.group.position;
    return out.set(p.x + Math.sin(f) * front + Math.cos(f) * side, p.y + high, p.z + Math.cos(f) * front - Math.sin(f) * side);
  },

  /** Turn somebody towards a place on the floor: `much` of the way. */
  turn(who, x, z, much) {
    const p = who.group.position;
    who.group.rotation.y = veer(who.group.rotation.y, Math.atan2(x - p.x, z - p.z), much);
  },

  /** Both of somebody's hands on a thing at `at`, one each side of it across their own body, `wide` apart. */
  hold(who, at, wide, much = 1, drop = 0) {
    if (much <= 0) return;
    const f = who.group.rotation.y, cx = Math.cos(f) * wide * 0.5, cz = -Math.sin(f) * wide * 0.5;
    reachFor(who, 0, at.x - cx, at.y - drop, at.z - cz, much);
    reachFor(who, 1, at.x + cx, at.y - drop, at.z + cz, much);
  },

  /** The grandfather's stick: its tip on the floor beside him, going forward and back as he steps, and his hand on its crook. */
  stickInHand() {
    const d = this.people.grandfather, at = this.at.grandfather;
    if (!d.group.visible) return;
    const phase = (Math.PI * at.gone) / (d.leg * 1.15 + 0.12), goes = Math.sin(phase) * at.stride;
    A0.set(d.wide + 0.19, 0.035 * Math.max(0, Math.cos(phase)) * at.stride, 0.2 + 0.17 * goes);
    A1.set(d.wide + 0.14, STICK * 0.98, 0.1 + 0.05 * goes).sub(A0).normalize();
    this.stick.position.copy(A0);
    this.stick.quaternion.setFromUnitVectors(UP, A1);
    A0.addScaledVector(A1, STICK);
    d.group.updateWorldMatrix(true, false);
    d.group.localToWorld(A0);
    reachFor(d, 1, A0.x, A0.y, A0.z);
  },

  /** Raju's ball, when the game is over: on his hip, under one arm. */
  ballOnHip() {
    const r = this.people.brother;
    if (!r.group.visible) return;
    this.by(r, 0.07, r.wide + 0.1, r.leg + r.torso * 0.3, PL);
    this.ball.visible = true;
    this.ball.position.copy(PL);
    this.ball.rotation.set(0, 0, 0);
    reachFor(r, 1, PL.x, PL.y - BALL * 0.6, PL.z + BALL * 0.55);
  },

  /** The baby on his sofa in the middle, pleased with himself: `glad` is how much he claps and bounces. */
  babyOnSofa(t, glad) {
    const { floor, sofa: SO, spots: S } = this.plan;
    const b = this.people.baby;
    this.sofa.visible = true;
    this.sofa.position.set(S.sofa[0], floor, S.sofa[1]);
    this.sofa.rotation.set(0, 0, 0);
    b.group.visible = true;
    b.group.position.set(S.sofa[0], floor + SO.seat + 0.018 * Math.abs(Math.sin(t * 5.4)) * glad, S.sofa[1] + 0.04);
    b.group.rotation.set(0, 0, 0.05 * Math.sin(t * 2.1));
    sit(b, 1);
    clap(b, t, glad, 2.6);
    if (glad > 0.4) look(b, 'happy', 'laugh');
  },

  /* ---- the steps ---- */

  /** "Hello kids! I am Meena. Come, meet my family." */
  hello(t) {
    const k = this.people.meena, H = this.plan.times.hello;
    const waves = during(t, H.waves[0], H.waves[1], 0.3);
    wave(k, 1, t, waves);
    if (waves > 0.5) look(k, 'open', 'laugh');
    // "Come, meet my family": she half turns and holds an open hand out to the door behind her, her face still to the child.
    const shows = during(t, H.title - 0.2, H.aside[0] + 0.25, 0.45);
    if (shows > 0) {
      const arm = k.arms[1].shoulder.position;
      k.group.rotation.y += 0.62 * shows;
      armTo(k, 1, arm.x + k.reach * 0.8, arm.y + k.reach * (0.12 + 0.07 * Math.sin(t * 6)), -k.reach * 0.12, shows);
      k.head.rotation.y -= 0.5 * shows;
    }
    // At her place she bobs on her toes: somebody is coming.
    const waits = after(t, H.aside[1] + 0.1, 0.4);
    k.hips.position.y += 0.03 * Math.abs(Math.sin(t * 4.6)) * waits;
    clap(k, t, waits * 0.9, 1.6);
  },

  /** "This is my mother." A plate of laddoos: Meena takes one and eats it, and hugs her. */
  mother(t) {
    const { mother: m, meena: k } = this.people, { floor, times: { mother: M } } = this.plan;
    const offer = during(t, M.offers[0], M.offers[1], 0.5), hug = after(t, M.hugs, 0.6);
    const to = Math.max(offer, hug);
    const kp = k.group.position, mp = m.group.position;
    m.group.rotation.y -= 0.3 * to;
    m.body.rotation.x += 0.13 * offer * (1 - hug);
    // The plate: carried before her, held down to Meena, and then out of the way of the hug on one hand.
    this.by(m, m.front + 0.2, 0, m.leg + m.torso * 0.5, A0);
    A1.set(kp.x + 0.17, floor + k.leg + k.torso * 0.8, kp.z + 0.2);
    this.by(m, m.front + 0.1, m.wide + 0.22, m.leg + m.torso * 0.45, A2);
    PL.copy(A0).lerp(A1, offer * (1 - hug)).lerp(A2, hug);
    this.plate.visible = m.group.visible;
    this.plate.position.copy(PL);
    this.plate.rotation.set(0, m.group.rotation.y, 0);
    this.hold(m, PL, 0.26 * (1 - hug), 1, 0.012);
    // Her free hand on Meena's head.
    reachFor(m, 0, kp.x + 0.04, floor + k.tall - 0.02, kp.z + 0.05, hug);
    faceTo(m, kp.x, floor + k.eyesHigh, kp.z, to * 0.45, to);
    if (hug > 0.5) look(m, 'happy', 'smile');

    // Meena: a hand to the plate, the laddoo to her mouth.
    const takes = during(t, M.takes[0], M.takes[1], 0.3), eats = during(t, M.takes[1] - 0.15, M.hugs + 0.1, 0.35);
    faceTo(k, PL.x, PL.y, PL.z, takes);
    reachFor(k, 1, PL.x - 0.03, PL.y + 0.11, PL.z + 0.02, takes);
    armTo(k, 1, 0.035, k.torso + 0.02 + k.R * 0.5, k.R * 1.18, eats);
    const has = t > M.takes[1] - 0.25 && t < M.eaten;
    if (has) {
      handAt(k, 1, V1);
      this.sweet.visible = true;
      this.sweet.position.set(V1.x, V1.y + 0.03, V1.z + 0.03);
    }
    if (takes > 0.3 && !has) look(k, 'open', 'oh');
    else if (has || (t >= M.eaten && t < M.hugs + 0.3)) look(k, 'happy', Math.floor(t * 6) % 2 ? 'oh' : 'smile');
    // The hug: she turns to her mother, leans on her and puts her arms round her.
    if (hug > 0) {
      kp.x += 0.06 * hug;
      this.turn(k, mp.x, mp.z + 0.3, hug);
      k.body.rotation.x += 0.1 * hug;
      k.head.rotation.y -= 0.7 * hug;
      k.head.rotation.z -= 0.08 * hug;
      const high = floor + k.leg + k.torso * 0.85;
      reachFor(k, 0, mp.x - 0.06, high, mp.z + m.front + 0.03, hug);
      reachFor(k, 1, mp.x - 0.1, high, mp.z - 0.15, hug);
      if (hug > 0.5) look(k, 'happy', 'smile');
    }
  },

  /** "This is my father." Meena runs to him and jumps, and he lifts her high. */
  father(t) {
    const { father: f, meena: k } = this.people, { floor, times: { father: F } } = this.plan;
    namaste(f, during(t, F.greets[0], F.greets[1], 0.35));
    // How high Meena is off the floor: her own jump, then his lift, then down and a small drop.
    let h = 0;
    if (t > F.hop && t < F.land) {
      if (t < F.up[0]) h = 0.2 * Math.sin(((Math.PI / 2) * (t - F.hop)) / (F.up[0] - F.hop));
      else if (t < F.down[0]) h = 0.2 + 0.8 * smooth((t - F.up[0]) / (F.up[1] - F.up[0]));
      else if (t < F.down[1]) h = 1 - 0.8 * smooth((t - F.down[0]) / (F.down[1] - F.down[0]));
      else h = 0.2 * Math.cos(((Math.PI / 2) * (t - F.down[1])) / (F.land - F.down[1]));
    }
    const up = clamp01((h - 0.2) / 0.8);
    const held = during(t, F.up[0] - 0.15, F.down[1] + 0.2, 0.15);
    const kp = k.group.position;
    if (h > 0) {
      kp.set(kp.x - 0.2 * up, floor + (h + up * 0.045 * Math.sin((t - F.up[1]) * 5.4)) * F.high, kp.z - 0.04 * up);
      k.group.rotation.y = mix(k.group.rotation.y, 0.2, up);
    }
    // He turns to her, stoops to take her and to set her down, and looks up at her.
    const near = after(t, F.hop - 0.3, 0.4), done = after(t, F.land + 0.1, 0.5);
    f.group.rotation.y -= 0.3 * near * (1 - 0.6 * done);
    f.body.rotation.x += 0.4 * during(t, F.hop - 0.1, F.up[0] + 0.45, 0.3) + 0.26 * during(t, F.down[1] - 0.35, F.land + 0.12, 0.3);
    if (held > 0) {
      const a = k.group.rotation.y, cx = Math.cos(a) * (k.wide + 0.04), cz = -Math.sin(a) * (k.wide + 0.04), high = kp.y + k.leg + k.torso * 0.5;
      reachFor(f, 0, kp.x - cx, high, kp.z - cz + 0.02, held);
      reachFor(f, 1, kp.x + cx, high, kp.z + cz + 0.02, held);
    }
    // Afterwards, his hand on her head.
    reachFor(f, 0, kp.x + 0.03, floor + k.tall - 0.01, kp.z + 0.05, done);
    faceTo(f, kp.x, kp.y + k.eyesHigh, kp.z, near * (1 - 0.75 * done) * 0.5, near * (1 - 0.75 * done));
    if (up > 0.4) look(f, 'open', 'laugh');

    // She runs up with her arms held up to him; in the air she flies.
    const fp = f.group.position;
    faceTo(k, fp.x, floor + f.eyesHigh, fp.z, during(t, F.meets[0], F.up[0] + 0.3, 0.3));
    cheer(k, t, during(t, F.meets[1] - 0.3, F.up[0] + 0.15, 0.2));
    if (up > 0) {
      for (let i = 0; i < 2; i += 1) {
        const arm = k.arms[i];
        armTo(k, i, arm.shoulder.position.x + arm.s * k.reach * 0.86, arm.shoulder.position.y + k.reach * 0.3, k.reach * 0.08, up);
      }
      k.legs[0].rotation.x = 0.5 * Math.sin(t * 7.5) * up;
      k.legs[1].rotation.x = -0.5 * Math.sin(t * 7.5) * up;
      k.body.rotation.z += 0.09 * Math.sin(t * 2.7) * up;
    }
    if (h > 0.05) look(k, 'happy', 'laugh');
    else if (done > 0.3) look(k, 'happy', 'smile');
  },

  /** "This is my grandmother." She pats Meena's head and gives her a sweet. */
  grandmother(t) {
    const { grandmother: g, meena: k } = this.people, { floor, times: { grandmother: G } } = this.plan;
    namaste(g, during(t, G.greets[0], G.greets[1], 0.35));
    const kp = k.group.position, gp = g.group.position;
    const near = after(t, G.pats[0] - 0.45, 0.45);
    g.group.rotation.y -= 0.25 * near;
    g.body.rotation.x += 0.1 * near;
    // Her hand: on Meena's head, three pats; into the fold of her saree; out with a sweet; and then on Meena's shoulder.
    const pats = during(t, G.pats[0], G.pats[1], 0.3), beat = Math.abs(Math.sin((t - G.pats[0]) * Math.PI * 2));
    const fold = during(t, G.pats[1] - 0.15, G.gives + 0.3, 0.3);
    const gives = during(t, G.gives + 0.15, G.takes + 0.45, 0.4);
    const rests = after(t, G.takes + 0.35, 0.45);
    const high = floor + k.leg + k.torso;
    reachFor(g, 0, kp.x + 0.03, floor + k.tall + 0.015 + 0.07 * beat, kp.z + 0.05, pats);
    armTo(g, 0, -g.wide * 0.25, g.torso * 0.3, g.front + 0.04, fold);
    reachFor(g, 0, kp.x + 0.2, high, kp.z + 0.2, gives);
    reachFor(g, 0, kp.x + 0.1, floor + k.shoulderHigh + 0.04, kp.z + 0.03, rests);
    faceTo(g, kp.x, floor + k.eyesHigh, kp.z, near * 0.45, near);
    if (pats > 0.3 || rests > 0.5) look(g, 'happy', 'smile');

    // Meena under the pats; then she takes the sweet and holds it up.
    const got = t >= G.takes, shows = after(t, G.takes + 0.15, 0.45);
    faceTo(k, gp.x, floor + g.eyesHigh, gp.z, near * (1 - shows) * 0.5, near * (1 - shows));
    k.head.rotation.x += 0.1 * (1 - beat) * pats;
    k.body.scale.y *= 1 - 0.025 * (1 - beat) * pats;
    reachFor(k, 1, kp.x + 0.2, high + 0.04, kp.z + 0.2, during(t, G.takes - 0.35, G.takes + 0.3, 0.3));
    armTo(k, 1, k.arms[1].shoulder.position.x + 0.03, k.arms[1].shoulder.position.y + k.reach * 0.9, k.reach * 0.25, shows);
    if (t > G.gives + 0.2) {
      handAt(got ? k : g, got ? 1 : 0, V1);
      this.sweet.visible = true;
      this.sweet.position.set(V1.x, V1.y + 0.04, V1.z + 0.02);
    }
    if (got) look(k, 'happy', 'laugh');
    else if (t > G.gives + 0.3) look(k, 'open', 'oh');
    else if (pats > 0.3) look(k, 'happy', 'smile');
  },

  /** "This is my grandfather." He comes with his stick and a story book, and Meena sits down to listen. */
  grandfather(t) {
    const { grandfather: d, meena: k } = this.people, { floor, times: { grandfather: D } } = this.plan;
    const reads = after(t, D.reads, 0.6);
    const kp = k.group.position, dp = d.group.position;
    d.group.rotation.y -= 0.26 * reads;
    // The book, open in his hand.
    armTo(d, 0, -d.wide * 0.3, d.torso * mix(0.4, 0.58, reads), d.front + mix(0.1, 0.2, reads));
    handAt(d, 0, V1);
    this.book.visible = d.group.visible;
    this.book.position.set(V1.x, V1.y + 0.1, V1.z);
    this.book.rotation.set(0.4, d.group.rotation.y, 0, 'YXZ');
    // He reads, and looks up from it at her now and then; his mouth goes as he tells it.
    const toHer = reads * smooth(Math.sin(t * 1.9 - 1.2) * 2);
    d.head.rotation.x += 0.2 * reads * (1 - toHer);
    faceTo(d, kp.x, kp.y + 0.55, kp.z, toHer * 0.4, toHer);
    if (reads > 0.7) look(d, 'open', Math.floor(t * 5) % 2 ? 'oh' : 'smile');

    // Meena sits down at his feet, her face turned up to him: all eyes, and then she claps.
    const sat = after(t, D.sits, 0.7);
    sit(k, sat);
    this.turn(k, dp.x - 0.05, dp.z + 1.2, sat);
    faceTo(k, dp.x, floor + d.eyesHigh, dp.z, sat * 0.65, sat);
    const wonder = during(t, D.wonder[0], D.wonder[1], 0.3), claps = during(t, D.claps[0], D.claps[1], 0.3);
    for (let i = 0; i < 2; i += 1) armTo(k, i, (i ? 1 : -1) * k.R * 0.8, k.torso + 0.02 + k.R * 0.45, k.R * 0.75, wonder);
    clap(k, t, claps, 2.6);
    if (wonder > 0.4) look(k, 'open', 'oh');
    else if (claps > 0.3) look(k, 'happy', 'laugh');
  },

  /** "This is my brother, Raju." He runs out bouncing his ball, and throws it to Meena. */
  brother(t) {
    const { brother: r, meena: k } = this.people, { floor, times: T } = this.plan;
    const B = T.brother, here = T.comes.brother[1], at = this.at.brother;
    const rp = r.group.position, kp = k.group.position;
    wave(r, 0, t, during(t, B.waves[0], B.waves[1], 0.3));
    // They turn to each other to throw.
    const plays = during(t, B.toss[0] - 0.55, B.again[1] + 0.4, 0.4);
    this.turn(r, kp.x, rp.z + 1.0, plays);
    this.turn(k, rp.x, kp.z + 1.0, plays);
    this.by(r, 0.07, r.wide + 0.1, r.leg + r.torso * 0.3, A0);
    this.by(r, r.front + 0.14, 0, r.leg + r.torso * 0.55, A1);
    this.by(k, k.front + 0.14, 0, k.leg + k.torso * 0.55, A2);
    this.by(r, 0.04, 0, r.tall + 0.17, A3);

    // Where the ball is, and whose hands are on it: under his one arm, in his two hands, in hers.
    let one = 0, mine = 0, hers = 0, spins = 0;
    const flight = (from, to, span) => {
      const u = clamp01((t - span[0]) / (span[1] - span[0]));
      PL.copy(from).lerp(to, u);
      PL.y += 0.3 * Math.sin(Math.PI * u);
      spins = 1;
      return u;
    };
    if (t < here + 0.3) {
      // Running: it bounces beside him, once to every 0.8 m, and his hand pats it down. Then it comes up under his arm.
      this.by(r, 0.26, r.wide + 0.15, 0, PL);
      PL.y = floor + BALL + 0.42 * Math.abs(Math.sin((Math.PI * at.gone) / 0.8));
      one = smooth((t - here) / 0.3);
      if (one <= 0) reachFor(r, 1, PL.x, Math.max(PL.y + BALL + 0.02, floor + r.leg + r.torso * 0.15), PL.z);
      PL.lerp(A0, one);
      spins = 1 - one;
    } else if (t < B.toss[0] - 0.45) {
      PL.copy(A0); one = 1;
    } else if (t < B.toss[0]) {
      mine = smooth((t - B.toss[0] + 0.45) / 0.45); one = 1 - mine;
      PL.copy(A0).lerp(A1, mine);
    } else if (t < B.toss[1]) {
      const u = flight(A1, A2, B.toss);
      mine = 1 - smooth(u / 0.3); hers = smooth((u - 0.55) / 0.45);
    } else if (t < B.again[0]) {
      PL.copy(A2); hers = 1;
    } else if (t < B.again[1]) {
      const u = flight(A2, A1, B.again);
      hers = 1 - smooth(u / 0.3); mine = smooth((u - 0.55) / 0.45);
    } else {
      PL.copy(A1).lerp(A3, after(t, B.up, 0.45)); mine = 1;
    }
    this.ball.visible = r.group.visible;
    this.ball.position.copy(PL);
    this.ball.rotation.set(spins * t * 5, 0, spins * t * 3);

    // Hands held ready for it, and on it.
    for (let i = 0; i < 2; i += 1) {
      const s = i ? 1 : -1;
      armTo(r, i, s * 0.08, r.torso * 0.55, r.front + r.reach * 0.5, plays * (1 - one));
      armTo(k, i, s * 0.09, k.torso * 0.55, k.front + k.reach * 0.5, plays);
    }
    if (one > 0) reachFor(r, 1, PL.x, PL.y - BALL * 0.6, PL.z + BALL * 0.55, one);
    this.hold(r, PL, BALL * 1.8, mine);
    this.hold(k, PL, BALL * 1.8, hers);

    const won = after(t, B.up, 0.45);
    r.hips.position.y += 0.05 * Math.abs(Math.sin(t * 6)) * won;
    faceTo(r, PL.x, PL.y, PL.z, plays * (1 - mine) * 0.35, plays * (1 - mine));
    faceTo(k, PL.x, PL.y, PL.z, Math.max(plays * (1 - hers), won) * 0.4, Math.max(plays * (1 - hers), won));
    if (t < here || won > 0.4 || mine * plays > 0.6) look(r, 'happy', 'laugh');
    if (hers > 0.5 || won > 0.5) look(k, 'happy', 'laugh');
    clap(k, t, won, 2.4);
  },

  /** "This is my big sister, Rani." She comes from school with her bag, and ruffles Meena's hair. */
  sister(t) {
    const { sister: s, meena: k } = this.people, { floor, times: { sister: R } } = this.plan;
    wave(s, 1, t, during(t, R.waves[0], R.waves[1], 0.3));
    const kp = k.group.position;
    const near = after(t, R.ruffles[0] - 0.45, 0.45);
    const ruff = during(t, R.ruffles[0], R.ruffles[1], 0.3), shake = Math.sin((t - R.ruffles[0]) * 16);
    const round = after(t, R.ruffles[1] + 0.05, 0.5);
    s.group.rotation.y -= 0.25 * near;
    s.body.rotation.x += 0.1 * ruff;
    // Her hand in Meena's hair, quick from side to side; and then her arm round her.
    reachFor(s, 0, kp.x + 0.03 + 0.07 * shake, floor + k.tall + 0.005, kp.z + 0.06, ruff);
    reachFor(s, 0, kp.x + 0.11, floor + k.shoulderHigh + 0.04, kp.z + 0.02, round);
    faceTo(s, kp.x, floor + k.eyesHigh, kp.z, near * (1 - 0.6 * round) * 0.4, near * (1 - 0.6 * round));
    if (ruff > 0.3) look(s, 'happy', 'laugh');

    // Meena squirms and laughs under it, her hands up to her head.
    k.head.rotation.z += 0.12 * shake * ruff;
    k.head.rotation.x += 0.1 * ruff;
    k.body.rotation.z += 0.03 * shake * ruff - 0.07 * round;
    for (let i = 0; i < 2; i += 1) armTo(k, i, (i ? 1 : -1) * k.R * 0.95, k.torso + 0.02 + k.R * 1.15, k.R * 0.35, ruff * 0.9);
    if (ruff > 0.3) look(k, 'shut', 'laugh');
    else if (round > 0.5) look(k, 'happy', 'smile');
  },

  /** "This is our baby. He is sitting on the sofa." */
  baby(t) {
    const { father: f, mother: m, baby: b, meena: k } = this.people;
    const { floor, sofa: SO, spots: S, times: { baby: B } } = this.plan;
    const { sofa } = this;

    // The father with the sofa in his arms: he walks it out, stoops, and sets it down.
    const down = smooth((t - B.puts[0]) / (B.puts[1] - B.puts[0]));
    const carried = t < B.puts[1] + 0.12;
    f.body.rotation.x += 0.55 * down * (1 - after(t, B.puts[1] + 0.1, 0.4));
    if (carried) {
      const drop = clamp01((t - B.puts[1]) / 0.12);
      this.by(f, 0.55, 0, mix(0.5, 0.2, down) * (1 - drop * drop), PL);
      sofa.position.copy(PL);
      sofa.rotation.set(0, f.group.rotation.y, 0);
      // Not before the one who carries it: a sofa does not come out of a door by itself.
      sofa.visible = f.group.visible;
      PL.y += SO.seat + 0.13;
      this.hold(f, PL, SO.wide - 0.06, 1 - after(t, B.puts[1], 0.12));
    } else {
      sofa.visible = true;
      sofa.position.set(S.sofa[0], floor, S.sofa[1]);
      sofa.rotation.set(0, 0, 0);
    }

    // The mother with the baby in her hands: she brings him to the sofa, turns to it and sits him down.
    const sits = smooth((t - B.sits[0]) / (B.sits[1] - B.sits[0]));
    this.turn(m, S.sofa[0], S.sofa[1] + 0.25, after(t, B.sits[0] - 0.4, 0.4) * 0.85);
    m.body.rotation.x += 0.42 * sits * (1 - after(t, B.sits[1] + 0.05, 0.35));
    this.by(m, m.front + 0.09, -0.06, m.leg + m.torso * 0.4, A0);
    A1.set(S.sofa[0], floor + SO.seat, S.sofa[1] + 0.04);
    PL.copy(A0).lerp(A1, sits);
    PL.y += 0.1 * Math.sin(Math.PI * sits);
    const claps = after(t, B.claps, 0.35);
    b.group.visible = m.group.visible;
    b.group.position.set(PL.x, PL.y + 0.018 * Math.abs(Math.sin(t * 5.4)) * claps, PL.z);
    b.group.rotation.set(0, veer(m.group.rotation.y, 0, smooth(sits * 1.3)), 0.05 * Math.sin(t * 2.1) * claps);
    sit(b, 1);
    wave(b, 1, t, 0.9 * (1 - smooth(sits * 2)));
    clap(b, t, claps, 2.6);
    if (claps > 0.4) look(b, 'happy', 'laugh');
    PL.y += b.torso * 0.75;
    this.hold(m, PL, b.wide * 2 + 0.07, 1 - after(t, B.sits[1], 0.3));

    // She kneels down beside him, a hand on the arm of his sofa; his father stands behind. All three are glad.
    const knelt = after(t, B.kneels, 0.6);
    kneel(m, knelt);
    reachFor(m, 1, S.sofa[0] - SO.wide / 2 + 0.05, floor + SO.seat + 0.17, S.sofa[1] + 0.06, knelt);
    // Her other hand rests on her lap.
    armTo(m, 0, -m.wide * 0.5, m.torso * 0.2, m.front + 0.13, knelt);
    const bp = b.group.position;
    const fond = after(t, B.sits[0] - 0.3, 0.3) * (1 - 0.7 * after(t, B.kneels + 1.2, 0.6));
    faceTo(m, bp.x, bp.y + 0.3, bp.z, fond * 0.5, fond);
    faceTo(f, bp.x, bp.y + 0.3, bp.z, after(t, B.puts[1] + 0.2, 0.4) * (1 - 0.7 * after(t, B.kneels + 1.6, 0.6)));
    clap(f, t, during(t, B.claps + 0.2, B.claps + 2.6, 0.35), 2.2);
    if (knelt > 0.5) { look(m, 'happy', 'smile'); look(f, 'happy', 'smile'); }

    // Meena sits down on the floor to be as small as he is, and claps for him.
    const low = after(t, 1.0, 0.6);
    sit(k, low);
    this.turn(k, bp.x - 0.3, bp.z + 1.3, low);
    faceTo(k, bp.x, bp.y + 0.3, bp.z, after(t, 0.9, 0.4) * 0.45, after(t, 0.9, 0.4));
    clap(k, t, claps, 2.4);
    if (claps > 0.5) look(k, 'happy', 'laugh');
  },

  /**
   * How they are for the picture: `posed` is how much they have settled
   * into it, `cheers` how much the children wave and shout, `up` how far
   * Meena has got up again. The grown-ups stand behind; the two small ones
   * sit on the floor in front, either side of the baby's sofa, so nobody
   * is in front of anybody's face.
   */
  picture(t, posed, cheers, up = 0) {
    const P = this.people, { floor, sofa: SO, spots: S } = this.plan;
    // The mothers fold their hands; the fathers lift a hand, each on the outside of the row.
    namaste(P.grandmother, posed);
    namaste(P.mother, posed);
    const d = P.grandfather, lifted = d.arms[0].shoulder.position;
    armTo(d, 0, lifted.x - d.reach * 0.2, lifted.y + d.reach * 0.22, d.reach * 0.45, posed);
    const f = P.father, raised = f.arms[1].shoulder.position;
    armTo(f, 1, raised.x + f.reach * (0.04 + 0.05 * Math.sin(t * 8) * cheers), raised.y + f.reach * 0.3, f.reach * 0.42, posed);
    // Rani behind the sofa, her hands on the two ends of its back, well clear of the baby's head.
    for (let i = 0; i < 2; i += 1) reachFor(P.sister, i, S.sofa[0] + (i ? 0.27 : -0.27), floor + SO.back + 0.03, S.sofa[1] - SO.deep / 2 + 0.07, posed);
    // Meena and Raju sit down either side of the baby.
    sit(P.brother, posed);
    sit(P.meena, posed * (1 - up));
    cheer(P.meena, t, cheers);
    wave(P.brother, 0, t + 0.4, cheers);
    P.meena.hips.position.y += 0.035 * Math.abs(Math.sin(t * 5.2)) * cheers;
    if (cheers > 0.3) { look(P.meena, 'happy', 'laugh'); look(P.brother, 'happy', 'laugh'); look(P.sister, 'happy', 'smile'); }
  },

  /** "This is my family. We all live together." They come together; the frame closes round them; the camera flashes. */
  family(t) {
    const P = this.people, { times: { family: G } } = this.plan;
    const posed = after(t, G.poses, 0.45), cheers = during(t, G.cheer[0], G.cheer[1], 0.4);
    this.babyOnSofa(t, Math.max(0.35 * posed, cheers));
    // The mother gets up from beside the sofa.
    kneel(P.mother, 1 - after(t, 0.05, 0.4));
    this.picture(t, posed, cheers);

    const closes = smooth((t - G.frame[0]) / (G.frame[1] - G.frame[0]));
    this.frame.visible = t > G.frame[0];
    this.frame.scale.setScalar(mix(2.7, 1, closes) * (1 + 0.035 * Math.sin(Math.PI * clamp01((t - G.frame[1]) / 0.22))));

    // The flash: up in a twentieth of a second, and gone in half a second.
    const since = t - G.flash;
    const light = since < 0 ? 0 : since < 0.05 ? since / 0.05 : Math.exp(-(since - 0.05) / 0.13);
    this.flash.visible = light > 0.01;
    this.flash.material.opacity = 0.62 * light;
    // Everybody smiles for it.
    if (since > 0 && since < 1.4) for (const name of NAMES) look(P[name], 'happy', name === 'meena' || name === 'brother' || name === 'baby' ? 'laugh' : 'smile');
  },

  /** "I love my family. Who is in your family?" The heart; and Meena steps out of the picture to ask. */
  love(t) {
    const k = this.people.meena, { times: { love: L } } = this.plan;
    const cheers = during(t, L.cheer[0], L.cheer[1], 0.4), asks = after(t, L.asks[1] - 0.25, 0.5);
    this.babyOnSofa(t, Math.max(0.35, cheers));
    this.picture(t, 1, cheers * (1 - asks), after(t, L.asks[0] - 0.4, 0.45));
    this.frame.visible = true;
    this.frame.scale.setScalar(1);

    const loves = clamp01((t - L.heart) / 0.4);
    this.heart.visible = loves > 0;
    if (loves > 0) {
      const beat = 1 + 0.07 * Math.max(0, Math.sin(t * 5.2)) ** 2;
      this.heart.scale.setScalar(this.data.heartSize * beat * (loves < 1 ? smooth(loves) * (1 + 0.3 * Math.sin(loves * Math.PI)) : 1));
      this.heart.position.copy(this.data.heart);
    }

    // "Who is in your family?": her open hand held out to the child, her head a little to one side.
    armTo(k, 0, -0.02, k.torso * 0.62, k.front + k.reach * 0.75, asks);
    k.head.rotation.z += 0.1 * asks;
    if (asks > 0.5) look(k, 'open', 'smile');
  },
});
