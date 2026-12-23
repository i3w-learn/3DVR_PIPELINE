/**
 * The water cycle lesson's own play (tools/build/watercycle.js writes the
 * lesson and its place, app/stages/jalchakra.json).
 *
 *   jalchakra   one plain page whose colour is the weather; on it one low
 *               green stand with one round pond, and one child beside it. The
 *               water is followed with the eyes all the way round.
 *
 * The lesson is six sentences, and each is seen as it is said:
 *
 *   1  where rain comes from   the child waves; a small cloud drifts over and
 *                              one drop falls into the child's open hand
 *   2  the sun warms           the sun comes in big, its warm light reaches the
 *                              pond, the water glitters and stands a little lower
 *   3  vapour rises            pale wisps lift off the water and climb the whole
 *                              height of the picture; the pond sinks to its lowest
 *   4  becomes a cloud         high up the page turns cold; the wisps curl
 *                              together, and with each one that joins a cloud grows
 *   5  heavy, grey, rain       the same cloud swells, greys, sags and puffs its
 *                              cheeks, and lets go; the umbrella pops open
 *   6  begins once more        the pond fills to its pebbles with the boat riding
 *                              up on it; the rain stops, the sun peeps out, and
 *                              the first new wisps rise
 *
 * How full the pond is can be read three ways: the pebbles stand at the full
 * line, so sand shows between them and the water when it is low; a stone in
 * the water has a white band at the full line; and a paper boat rides on it.
 *
 * Everything is a sum of "second t of step n" (lesson-seconds.js): a paused
 * lesson holds still, and every headset draws the same thing. The figures
 * began as those of the rainbow lesson's play.
 */

import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const DEG = Math.PI / 180;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;
const frac = (k) => k - Math.floor(k);
/** 1 between two seconds, 0 outside them, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.4) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** Grown from nothing with a little bounce: 0 before `from`, 1 after `from + over`. */
const popped = (t, from, over = 0.5) => {
  const k = clamp01((t - from) / over);
  return k <= 0 ? 0 : 1 + 0.2 * Math.sin(k * Math.PI) * (1 - k) - (1 - k) ** 3;
};
const bump = (t, from, over) => { const k = (t - from) / over; return k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI) ** 2; };
const jumps = (t, from, count, each = 0.46) => (t > from && t < from + count * each ? Math.abs(Math.sin(((t - from) / each) * Math.PI)) : 0);

/* ----------------------------------------------------------- the picture -- */

/** In the teacher's flat view (1280 by 720, horizon at 360) a thing a metre tall a metre off is this many pixels. */
const FOCAL = 437;

/** The page at each step: its colour low down, and its colour high up. And when in the step it turns to it. */
const PAGE = [
  ['#bfe3fa', '#a9d8f7'],
  ['#c9e8fb', '#b4def8'],
  ['#a9d7f5', '#8fc8f0'],
  ['#b3d3ee', '#7ba6d8'],
  ['#c3cfe0', '#a9b8d0'],
  ['#bfe3fa', '#a2d3f5'],
];
const TURNS = [[0, 0.01], [0, 1.2], [0.2, 1.8], [0.3, 1.7], [0.3, 1.8], [2.3, 1.8]];

const STAND = { rx: 2.5, rz: 1.18, high: 0.45 };
const GRASS = '#a8dd80', GRASS_DEEP = '#93d16c', SIDE = '#77bd5e', LIP = '#c6eca4', LEAF = '#4fa348';

/**
 * The pond: a shallow bowl of sand. `slope` is how far down the bank goes
 * while it draws in to `floor` of its width; the water stands `full` or `low`
 * metres under the grass.
 */
const POND = { x: 0.4, z: -0.02, rx: 1.6, rz: 0.86, slope: 0.165, floor: 0.5, full: 0.014, low: 0.15 };
/** How wide the water is, as a share of the pond, when it stands `down` metres under the grass. */
const reach = (down) => 1 - (down / POND.slope) * (1 - POND.floor);
/** Things in the pond, as shares of its half width and depth. */
const STONE = { x: 0.4, z: -0.3 }, BOAT = { x: -0.04, z: 0.02, size: 0.6 };

const CHILD = { x: -1.37, z: 0.45, tall: 1.16, turn: 0.3 };
const UMBRELLA = { long: 0.655, wide: 0.46, dome: 0.25, x: -1.98, z: 0.12 };
const COAT = '#ffb520', TRIM = '#e8463a', TRIM_DEEP = '#c5332a', CREAM = '#fff4ea';

/** The cloud and the sun, as they are seen: across, down, how far off; `unit` is pixels to one of the drawing's own. */
const CLOUD = { x: 690, y: 172, away: 3.2, unit: 98 };
const SUN = { x: 1012, y: 146, away: 4.2, disc: 44, near: [868, 186], big: 94 };

const RAIN = { drops: 430, speed: 2.5, half: 245, slant: -0.12, back: -0.95, front: 0.98 };
const WISPS = 28;

/* -------------------------------------------------------------- drawing -- */

const ball = (r, x, y, z, color, turn = {}, shade = [0.86, 1.05], across = 18, down = 12) =>
  ({ geometry: new THREE.SphereGeometry(r, across, down), matrix: place(x, y, z, turn), color, shade });
const drum = (top, foot, h, x, y, z, color, turn = {}, sides = 16) =>
  ({ geometry: new THREE.CylinderGeometry(top, foot, h, sides), matrix: place(x, y, z, turn), color });
const disc = (r, x, y, z, color, turn = {}) => ({ geometry: new THREE.CircleGeometry(r, 40), matrix: place(x, y, z, turn), color, shade: [1, 1] });

/** Parts as one thing of matte colour, in the land's light. */
function made(parts, casts = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** Parts as one thing that is not lit: its colours are exactly as they are given. */
let plain = null;
function laid(parts, material) {
  plain ??= new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(mergeParts(parts), material ?? plain);
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** One flat colour that can be changed. */
function flat(geometry, color, more = {}) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false, side: THREE.DoubleSide, ...more }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.frustumCulled = false;
  return mesh;
}

function shadows(geometry, strength = 0.24) {
  const mesh = new THREE.Mesh(geometry, new THREE.ShadowMaterial({ color: '#3f6a3a', opacity: strength, fog: false, depthWrite: false }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = true;
  return mesh;
}

/** A soft pointed shape, its foot `wide` either side of the middle and its tip `long` up: a ray of the sun's crown. */
function petal(long, wide) {
  const s = new THREE.Shape();
  s.moveTo(-wide, 0);
  s.quadraticCurveTo(-wide * 0.95, long * 0.62, 0, long);
  s.quadraticCurveTo(wide * 0.95, long * 0.62, wide, 0);
  s.closePath();
  return new THREE.ShapeGeometry(s, 8);
}

/** A star of four points, one across: a sparkle. */
function sparkGeometry() {
  const s = new THREE.Shape();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4, r = i % 2 ? 0.14 : 0.5;
    s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
  }
  s.closePath();
  return new THREE.ShapeGeometry(s, 1);
}

/** A number scrambled the same way every time: 0 to 1. */
function chance(seed) {
  let k = seed;
  return () => { k = (k * 16807) % 2147483647; return (k - 1) / 2147483646; };
}

/* ------------------------------------------------------- stand and pond -- */

/** The low round stand, with the hole the pond is in. Its place is the middle of its top. */
function standGroup() {
  const { rx, rz, high } = STAND;
  const group = new THREE.Group();
  const open = (geometry, y, sx, sz, color, shade) => ({ geometry, matrix: place(0, y, 0, { sx, sz }), color, shade });
  group.add(made([
    open(new THREE.CylinderGeometry(1, 1.02, high, 72, 1, true), -high / 2 - 0.03, rx, rz, SIDE, [0.8, 1]),
    open(new THREE.CylinderGeometry(1, 1, 0.055, 72, 1, true), -0.025, rx + 0.045, rz + 0.045, LIP),
  ]));
  /** A flat ellipse with the pond cut out of it. */
  const lawn = (ax, az, y, color) => {
    const s = new THREE.Shape();
    s.absellipse(0, 0, ax, az, 0, Math.PI * 2);
    const hole = new THREE.Path();
    hole.absellipse(POND.x, -POND.z, POND.rx, POND.rz, 0, Math.PI * 2, true);
    s.holes.push(hole);
    return { geometry: new THREE.ShapeGeometry(s, 72), matrix: place(0, y, 0, { rx: -Math.PI / 2 }), color, shade: [1, 1] };
  };
  const top = [lawn(rx + 0.045, rz + 0.045, 0.002, LIP), lawn(rx - 0.03, rz - 0.03, 0.005, GRASS)];
  for (const [gx, gz, r] of [[-1.9, 0.05, 0.3], [-1.6, -0.42, 0.26]]) {
    top.push(drum(1, 1, 0.004, gx, 0.008, gz, GRASS_DEEP, { sx: r, sz: r * 0.42 }, 22));
  }
  group.add(laid(top));
  const shade = shadows(lawn(rx - 0.03, rz - 0.03, 0, GRASS).geometry);
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = 0.02;
  group.add(shade);
  const tufts = [];
  for (const [tx, tz] of [[-2.05, -0.28], [-1.62, -0.6], [2.26, -0.12], [2.16, 0.38], [-2.1, 0.5]]) {
    for (const [dx, lean] of [[-0.035, 0.3], [0, 0], [0.035, -0.3]]) tufts.push(rod([tx + dx, 0.01, tz], [tx + dx * 2.2 - lean * 0.02, 0.1 + (dx ? 0 : 0.035), tz], 0.011, LEAF, 5));
  }
  group.add(made(tufts, false));
  return group;
}

/** A soft round light: full in the middle, nothing at its edge. */
function glowMap() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.72)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

/** The pond: its sandy bowl, the pebbles at its full line, the stone with a white band, the water, and the paper boat. */
function pondGroup() {
  const group = new THREE.Group();
  group.position.set(POND.x, 0, POND.z);
  const { rx, rz, slope, floor } = POND;
  const sand = (r0, y0, r1, y1, color, shade = [0.94, 1.02]) => ({
    geometry: new THREE.CylinderGeometry(r0, r1, y0 - y1, 72, 1, true), matrix: place(0, (y0 + y1) / 2, 0, { sx: rx, sz: rz }), color, shade,
  });
  const down = (k) => 1 - k * (1 - floor);
  group.add(laid([
    sand(1, 0.004, down(0.12), -slope * 0.12, '#f4e2b4'),
    sand(down(0.12), -slope * 0.12, down(0.55), -slope * 0.55, '#ecd49c'),
    sand(down(0.55), -slope * 0.55, floor, -slope, '#dfc083'),
    drum(1, 1, 0.004, 0, -slope, 0, '#d3b074', { sx: rx * floor, sz: rz * floor }, 60),
  ]));
  // White pebbles all along the full line.
  const random = chance(11);
  const pebbles = [];
  for (let i = 0; i < 34; i += 1) {
    const a = (i / 34) * Math.PI * 2 + (random() - 0.5) * 0.07, r = 0.047 + random() * 0.022;
    pebbles.push(ball(r, Math.cos(a) * rx * 1.012, 0.012, Math.sin(a) * rz * 1.018, ['#ffffff', '#f3efe6', '#e4e9ee'][i % 3], { sx: 1.35, sy: 0.72, ry: -a + Math.PI / 2 }, [0.86, 1.03], 12, 8));
  }
  group.add(made(pebbles, false));
  // The stone: dry and pale above its white band, wet and dark below it.
  group.add(laid([
    ball(0.15, STONE.x * rx, -0.02, STONE.z * rz, '#a3acb8', { sy: 1.5, sz: 0.8 }, [0.72, 1.1], 24, 18),
    { geometry: new THREE.CylinderGeometry(0.151, 0.1535, 0.032, 28, 1, true), matrix: place(STONE.x * rx, 0.012, STONE.z * rz, { sz: 0.82 }), color: '#ffffff', shade: [1, 1] },
  ]));

  // The water, one across: a deeper edge, a clear middle, and a bright line where it meets the sand.
  const water = new THREE.Group();
  const flatDisc = (r, y, color, x = 0, z = 0, sx = 1, sz = 1) => ({ geometry: new THREE.CircleGeometry(r, 64), matrix: place(x, y, z, { rx: -Math.PI / 2, sx, sy: sz }), color, shade: [1, 1] });
  water.add(laid([
    flatDisc(1.0, 0, '#d9f0ff'), flatDisc(0.975, 0.002, '#2f93e0'), flatDisc(0.86, 0.004, '#46a6ec'), flatDisc(0.62, 0.006, '#5cb5f2', -0.05, -0.06),
  ]));
  const warm = flat(new THREE.CircleGeometry(0.97, 48), '#ffe48f', { map: glowMap(), transparent: true, opacity: 0, depthWrite: false });
  warm.rotation.x = -Math.PI / 2; warm.position.y = 0.009;
  water.add(warm);
  // Slow bright strokes on it.
  const strokes = [[-0.5, 0.3, 0.2], [0.18, 0.55, 0.26], [0.62, 0.12, 0.15], [-0.28, -0.42, 0.18], [0.12, -0.66, 0.16]].map(([x, z, w]) => {
    const mesh = flat(new THREE.CircleGeometry(1, 20), '#a9dbfb');
    mesh.rotation.x = -Math.PI / 2; mesh.scale.set(w, 0.022, 1); mesh.position.set(x, 0.011, z);
    mesh.userData.x = x;
    water.add(mesh);
    return mesh;
  });
  group.add(water);

  // The paper boat: folded white paper.
  const boat = new THREE.Group();
  const paper = (points, color) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
    g.computeVertexNormals();
    return { geometry: g, matrix: place(0, 0, 0), color, shade: [1, 1] };
  };
  const L = [-0.27, -0.03, 0], R = [0.27, -0.03, 0], TL = [-0.52, 0.25, 0], TR = [0.52, 0.25, 0], MF = [0, 0.17, 0.15], MB = [0, 0.19, -0.15];
  boat.add(laid([
    paper([L, MB, TL, L, R, MB, R, TR, MB], '#c9d6e6'),
    paper([[-0.25, 0.1, 0], [0, 0.1, 0.02], [0, 0.56, 0]], '#f2f6fb'), paper([[0, 0.1, 0.02], [0.25, 0.1, 0], [0, 0.56, 0]], '#d8e2ee'),
    paper([L, MF, TL], '#ffffff'), paper([L, R, MF], '#f4f7fb'), paper([R, TR, MF], '#dfe8f2'),
  ]));
  boat.scale.setScalar(BOAT.size);
  boat.rotation.y = 0.2;
  group.add(boat);
  return { group, water, warm, strokes, boat };
}

/* ---------------------------------------------------------------- child -- */

const INK = '#3a2414';

/**
 * A face's pieces, each its own mesh so it can be shown or hidden: open eyes
 * whose dark middles look where the play says, eyes shut in a laugh, and
 * three mouths. `r` is the head's radius; the pieces sit on its front.
 */
function face(r) {
  const f = {};
  const wide = r * 0.34, y = -r * 0.04;
  const on = (x, h) => Math.sqrt(Math.max(0.01, 1 - (x / r) ** 2 - (h / r) ** 2)) * r;
  const z = on(wide, y);
  const arc = (s) => ({ geometry: new THREE.TorusGeometry(r * 0.13, r * 0.036, 6, 16, Math.PI), matrix: place(s * wide, y - r * 0.05, z + r * 0.03), color: INK });
  f.open = new THREE.Group();
  f.open.add(made([-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 0.2, 16, 12), matrix: place(s * wide, y, z - r * 0.07, { sz: 0.6 }), color: '#ffffff', shade: [1, 1] })), false));
  f.middles = made([-1, 1].flatMap((s) => [
    { geometry: new THREE.SphereGeometry(r * 0.125, 14, 10), matrix: place(s * wide * 0.97, y - r * 0.015, z + r * 0.03, { sz: 0.6 }), color: '#1c1410', shade: [1, 1] },
    { geometry: new THREE.SphereGeometry(r * 0.044, 8, 6), matrix: place(s * wide * 0.97 + r * 0.045, y + r * 0.045, z + r * 0.09), color: '#ffffff', shade: [1, 1] },
  ]), false);
  f.open.add(f.middles);
  f.reach = r * 0.075;
  f.happy = made([-1, 1].map((s) => arc(s)), false);
  const m = on(0, y - r * 0.4) + r * 0.03;
  f.smile = made([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.036, 6, 20, Math.PI), matrix: place(0, y - r * 0.34, m, { rz: Math.PI }), color: '#8a2a1e' }], false);
  f.laugh = made([
    { geometry: new THREE.CircleGeometry(r * 0.26, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.32, m), color: '#5a1612' },
    { geometry: new THREE.CircleGeometry(r * 0.14, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.48, m + r * 0.012, { sy: 0.55 }), color: '#f0707c' },
  ], false);
  f.oh = made([{ geometry: new THREE.CircleGeometry(r * 0.12, 18), matrix: place(0, y - r * 0.44, m, { sy: 1.15 }), color: '#5a1612' }], false);
  const cx = wide * 1.75, cy = y - r * 0.3;
  f.cheeks = made([-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 0.11, 12, 8), matrix: place(s * cx, cy, on(cx, cy) - r * 0.02, { sz: 0.4 }), color: '#ef9a86', shade: [1, 1] })), false);
  return f;
}

/**
 * The child: a round head with a big kind face, a yellow raincoat, red boots.
 * Built, not fetched, so it is all one hand with the stand and the things.
 * One metre tall before `CHILD.tall`; its group's place is the ground under
 * its feet. `arms` are its two shoulders: [0] on the child's left as the
 * class sees it (the umbrella's), [1] on the right.
 */
function makeChild() {
  const SKIN = '#d79b6a', SKIN_DEEP = '#c58957', HAIR = '#2a1a14';
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const low = [];
  for (const s of [-1, 1]) {
    low.push({ geometry: new THREE.CylinderGeometry(0.042, 0.042, 0.17, 12), matrix: place(s * 0.075, 0.2, 0), color: SKIN_DEEP });
    low.push({ geometry: new THREE.CylinderGeometry(0.06, 0.056, 0.12, 14), matrix: place(s * 0.075, 0.1, 0), color: TRIM, shade: [0.86, 1.05] });
    low.push({ geometry: new THREE.SphereGeometry(0.066, 14, 10), matrix: place(s * 0.075, 0.046, 0.034, { sy: 0.7, sz: 1.5 }), color: TRIM, shade: [0.82, 1.05] });
  }
  // The raincoat: wide at its hem, narrow at the neck.
  const coat = [[0.001, 0.25], [0.19, 0.25], [0.205, 0.265], [0.2, 0.3], [0.172, 0.42], [0.135, 0.535], [0.105, 0.59], [0.07, 0.625], [0.001, 0.635]].map(([r, h]) => new THREE.Vector2(r, h));
  low.push({ geometry: new THREE.LatheGeometry(coat, 32), matrix: place(0, 0, 0), color: COAT, shade: [0.84, 1.04] });
  low.push({ geometry: new THREE.TorusGeometry(0.2, 0.017, 8, 36), matrix: place(0, 0.272, 0, { rx: Math.PI / 2 }), color: TRIM });
  low.push({ geometry: new THREE.TorusGeometry(0.074, 0.022, 8, 24), matrix: place(0, 0.615, 0, { rx: Math.PI / 2 }), color: TRIM });
  for (const [h, out] of [[0.36, 0.188], [0.45, 0.165], [0.535, 0.137]]) low.push(ball(0.018, 0, h, out, TRIM, {}, [1, 1], 10, 8));
  body.add(made(low));

  // The head turns at the neck.
  const head = new THREE.Group();
  head.position.set(0, 0.62, 0);
  const R = 0.19, up = 0.175;
  const hair = new THREE.SphereGeometry(R * 1.045, 30, 14, 0, Math.PI * 2, 0, Math.PI * 0.47);
  head.add(made([
    ball(R, 0, up, 0, SKIN, {}, [0.9, 1.05], 32, 24),
    ball(0.042, -R * 0.97, up - 0.015, 0, SKIN_DEEP, { sx: 0.6 }, [1, 1], 10, 8),
    ball(0.042, R * 0.97, up - 0.015, 0, SKIN_DEEP, { sx: 0.6 }, [1, 1], 10, 8),
    { geometry: hair, matrix: place(0, up, 0, { rx: -0.5 }), color: HAIR, shade: [0.9, 1.5] },
    // A fringe over the brow, and a bunch at each side tied in pink.
    ball(0.062, -0.08, up + R * 0.72, R * 0.6, HAIR, { sy: 0.62, sz: 0.7, rz: 0.35 }, [0.9, 1.4], 12, 8),
    ball(0.066, 0.012, up + R * 0.78, R * 0.6, HAIR, { sy: 0.6, sz: 0.7 }, [0.9, 1.4], 12, 8),
    ball(0.062, 0.1, up + R * 0.7, R * 0.58, HAIR, { sy: 0.62, sz: 0.7, rz: -0.4 }, [0.9, 1.4], 12, 8),
    ball(0.06, -R * 1.03, up + R * 0.52, -0.03, HAIR, {}, [0.9, 1.5], 14, 10),
    ball(0.06, R * 1.03, up + R * 0.52, -0.03, HAIR, {}, [0.9, 1.5], 14, 10),
    ball(0.026, -R * 0.86, up + R * 0.47, 0, TRIM, {}, [1, 1], 10, 8),
    ball(0.026, R * 0.86, up + R * 0.47, 0, TRIM, {}, [1, 1], 10, 8),
    // A small nose.
    ball(0.016, 0, up - R * 0.2, R * 0.985, SKIN_DEEP, {}, [1, 1], 8, 6),
  ]));
  const looks = new THREE.Group();
  looks.position.set(0, up, 0);
  const f = face(R);
  for (const piece of [f.open, f.happy, f.smile, f.laugh, f.oh, f.cheeks]) looks.add(piece);
  head.add(looks);
  body.add(head);

  // An arm is two short sleeves and a hand, put where the play says the hand is (`bendArm`).
  const arms = [-1, 1].map((s) => {
    const arm = { side: s, hand: new THREE.Group(), shoulder: new THREE.Vector3(s * 0.122, 0.555, 0.005) };
    arm.sleeves = [0, 1].map(() => {
      const group = new THREE.Group();
      group.add(made([{ geometry: new THREE.CapsuleGeometry(0.043, ARM, 4, 12), matrix: place(0, ARM / 2, 0), color: COAT, shade: [0.9, 1.03] }]));
      body.add(group);
      return group;
    });
    arm.sleeves[1].add(made([{ geometry: new THREE.TorusGeometry(0.044, 0.012, 6, 16), matrix: place(0, ARM * 0.93, 0, { rx: Math.PI / 2 }), color: TRIM }]));
    arm.hand.add(made([ball(0.05, 0, 0, 0, SKIN, {}, [0.94, 1.04], 14, 10)]));
    body.add(arm.hand);
    return arm;
  });

  group.scale.setScalar(CHILD.tall);
  group.rotation.y = CHILD.turn;
  return { group, body, head, face: f, arms, up };
}

/** How long each half of an arm is. */
const ARM = 0.175;
const UP = new THREE.Vector3(0, 1, 0), reachTo = new THREE.Vector3(), pole = new THREE.Vector3(), elbow = new THREE.Vector3(), half = new THREE.Vector3();

/** Put an arm's hand at `target` (in the body's own metres), its elbow bent outward and down. */
function bendArm(arm, target) {
  const { shoulder, side, sleeves, hand } = arm;
  reachTo.subVectors(target, shoulder);
  const far = Math.min(reachTo.length(), ARM * 1.98);
  reachTo.normalize();
  pole.set(side, -0.25, -0.1).addScaledVector(reachTo, -pole.dot(reachTo)).normalize();
  elbow.copy(shoulder).addScaledVector(reachTo, far / 2).addScaledVector(pole, Math.sqrt(Math.max(0, ARM * ARM - (far * far) / 4)));
  hand.position.copy(shoulder).addScaledVector(reachTo, far + 0.02);
  sleeves[0].position.copy(shoulder);
  sleeves[0].quaternion.setFromUnitVectors(UP, half.subVectors(elbow, shoulder).normalize());
  sleeves[1].position.copy(elbow);
  sleeves[1].quaternion.setFromUnitVectors(UP, half.subVectors(hand.position, elbow).normalize());
}

/* ------------------------------------------------------------- umbrella -- */

/** The umbrella. Its place is the grip; the shaft goes up from it to the top of the canopy, which opens and furls. */
function makeUmbrella() {
  const { long: L, wide: R, dome } = UMBRELLA;
  const group = new THREE.Group();
  group.add(made([
    rod([0, -0.07, 0], [0, L + 0.035, 0], 0.011, '#f6efe4', 8),
    { geometry: new THREE.TorusGeometry(0.04, 0.017, 8, 16, Math.PI), matrix: place(0.04, -0.07, 0, { rz: Math.PI }), color: TRIM_DEEP },
    ball(0.02, 0.08, -0.07, 0, TRIM_DEEP, {}, [1, 1], 10, 8),
    ball(0.022, 0, L + 0.045, 0, TRIM_DEEP, {}, [1, 1], 10, 8),
  ]));
  const canopy = new THREE.Group();
  canopy.position.y = L;
  const panels = [];
  for (let i = 0; i < 8; i += 1) {
    const geometry = new THREE.SphereGeometry(R, 6, 10, (i * Math.PI) / 4, Math.PI / 4, 0, Math.PI / 2);
    geometry.translate(0, -R, 0);
    panels.push({ geometry, matrix: place(0, 0, 0, { sy: dome / R }), color: i % 2 ? CREAM : TRIM, shade: [0.84, 1.06] });
    const a = (i * Math.PI) / 4;
    panels.push(ball(0.02, Math.sin(a) * R, -dome, Math.cos(a) * R, TRIM_DEEP, {}, [1, 1], 8, 6));
  }
  canopy.add(made(panels));
  group.add(canopy);
  return { group, canopy };
}

/* ---------------------------------------------------------------- cloud -- */

/** The balls the cloud is made of (across, up, radius, forward), in the order the wisps make them. */
const PUFFS = [
  [-0.22, 0.02, 0.68, 0.1], [0.5, 0.0, 0.66, 0.1], [0.1, 0.46, 0.6, 0.02], [-0.92, -0.05, 0.54, 0.04], [1.16, -0.07, 0.53, 0.04],
  [-0.68, 0.36, 0.48, 0], [0.82, 0.34, 0.48, 0], [-1.5, -0.13, 0.4, 0], [1.66, -0.13, 0.4, 0],
];

/** The cloud, a kind face on its front. White as it is drawn; the play tints it grey. Its place is its middle. */
function cloudGroup() {
  const group = new THREE.Group();
  const skin = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false });
  const puffs = PUFFS.map(([x, y, r, z]) => {
    const mesh = laid([ball(r, 0, 0, 0, '#f7fbff', { sz: 0.6 }, [0.87, 1.04], 28, 18)], skin);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  });
  const LINE = '#4d5a80', front = 0.56;
  const looks = new THREE.Group();
  looks.position.set(0.14, 0, front);
  const arc = (x, y, r, turn, tube) => ({ geometry: new THREE.TorusGeometry(r, tube, 6, 18, Math.PI), matrix: place(x, y, 0, { rz: turn }), color: LINE, shade: [1, 1] });
  const f = {
    open: laid([-1, 1].flatMap((s) => [disc(0.075, s * 0.33, 0.07, 0, LINE, { sy: 1.3 }), disc(0.026, s * 0.33 + 0.025, 0.11, 0.01, '#ffffff')])),
    happy: laid([arc(-0.33, 0.04, 0.09, 0, 0.026), arc(0.33, 0.04, 0.09, 0, 0.026)]),
    smile: laid([arc(0, -0.12, 0.14, Math.PI, 0.025)]),
    blow: laid([disc(0.075, 0, -0.17, 0, LINE), disc(0.045, 0, -0.17, 0.01, '#8a5570')]),
  };
  // Cheeks that can fill up: a pink ball either side of the mouth.
  const cheeks = [-1, 1].map((s) => { const mesh = laid([ball(0.1, 0, 0, 0, '#f3b3c6', { sz: 0.3 }, [0.95, 1.03], 18, 12)]); mesh.position.set(s * 0.5, -0.14, 0); looks.add(mesh); return mesh; });
  for (const piece of Object.values(f)) looks.add(piece);
  group.add(looks);
  return { group, skin, puffs, looks, face: f, cheeks };
}

/* --------------------------------------------------------------- vapour -- */

/** Soft round tufts to a wisp. */
const TUFTS = 11;

/**
 * One wisp: a curving trail of soft tufts, thick in the middle and thin at
 * both ends, its foot at `foot`. `put(j, x, y, z, r)` takes each tuft.
 * `long` metres of it, `wide` across, waving with `wave`; as `ball` goes from
 * 0 to 1 the trail winds round and closes up into one round tuft.
 */
function trail(foot, long, wide, wave, ball, way, put) {
  const step = long / (TUFTS - 1), middle = long * 0.45;
  let x = 0, y = 0;
  for (let j = 0; j < TUFTS; j += 1) {
    const u = j / (TUFTS - 1), a = Math.PI / 2 + 0.7 * Math.cos(u * 5.4 - wave) + way * (0.5 + 3 * ball) * u * u;
    const r = wide * 0.5 * (0.3 + 0.7 * Math.sin(Math.PI * (0.06 + 0.88 * u)));
    const round = u * 5.6 + ball * 3 * way, ring = wide * 0.42;
    put(j, foot.x + lerp(x, Math.cos(round) * ring, ball), foot.y + lerp(y, middle + Math.sin(round) * ring * 0.7, ball), foot.z + j * 0.002, r * (1 + 0.35 * ball));
    x += Math.cos(a) * step; y += Math.sin(a) * step;
  }
}

/* ------------------------------------------------------------------ sun -- */

/** The sun: a round warm face with soft rays that turn. One across its disc is two; its place is its middle. */
function sunGroup() {
  const group = new THREE.Group();
  const rays = [];
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2, long = i % 2 ? 0.34 : 0.56;
    rays.push({ geometry: petal(long, 0.15), matrix: place(Math.cos(a) * 1.12, Math.sin(a) * 1.12, 0, { rz: a - Math.PI / 2 }), color: '#ffb534', shade: [1, 1] });
  }
  const turning = laid(rays);
  const LINE = '#a8551c';
  const disc = laid([
    { geometry: new THREE.CircleGeometry(1, 56), matrix: place(0, 0, 0.04), color: '#ffd23f', shade: [1, 1] },
    { geometry: new THREE.CircleGeometry(0.86, 56), matrix: place(0, 0, 0.06), color: '#ffe066', shade: [1, 1] },
    { geometry: new THREE.CircleGeometry(0.1, 20), matrix: place(-0.32, 0.16, 0.09, { sy: 1.2 }), color: LINE, shade: [1, 1] },
    { geometry: new THREE.CircleGeometry(0.1, 20), matrix: place(0.32, 0.16, 0.09, { sy: 1.2 }), color: LINE, shade: [1, 1] },
    { geometry: new THREE.CircleGeometry(0.034, 12), matrix: place(-0.285, 0.21, 0.11), color: '#fff6d8', shade: [1, 1] },
    { geometry: new THREE.CircleGeometry(0.034, 12), matrix: place(0.355, 0.21, 0.11), color: '#fff6d8', shade: [1, 1] },
    { geometry: new THREE.RingGeometry(0.3, 0.375, 28, 1, Math.PI + 0.42, Math.PI - 0.84), matrix: place(0, -0.03, 0.09), color: LINE, shade: [1, 1] },
    { geometry: new THREE.CircleGeometry(0.15, 20), matrix: place(-0.56, -0.16, 0.08), color: '#ffa860', shade: [1, 1] },
    { geometry: new THREE.CircleGeometry(0.15, 20), matrix: place(0.56, -0.16, 0.08), color: '#ffa860', shade: [1, 1] },
  ]);
  group.add(turning, disc);
  return { group, turning };
}

/* ---------------------------------------------------------------- names -- */

/** The card a name's Hindi is on: the browser's own writing sets it, so every matra sits where it should. */
const FACE = 'JalChakraDevanagari';
let writing = null;
/** Pixels to a metre on a card. */
const DOTS = 230;

function rounded(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}

/** One card, `tall` metres high: `text` in Hindi, its edge in `edge` (a colour). */
function nameCard(text, edge, tall) {
  const font = `${Math.round(tall * 0.56 * DOTS)}px "${FACE}", "Noto Sans Devanagari", sans-serif`;
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = font;
  const wide = probe.measureText(text).width / DOTS + tall * 0.72;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(wide * DOTS); canvas.height = Math.round(tall * DOTS);
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height, rim = Math.round(H * 0.075);
  c.fillStyle = edge;
  rounded(c, 0, 0, W, H, H * 0.24); c.fill();
  c.fillStyle = '#ffffff'; rounded(c, rim, rim, W - 2 * rim, H - 2 * rim, H * 0.24 - rim); c.fill();
  c.font = font; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = '#1f2d3d'; c.strokeStyle = '#1f2d3d'; c.lineWidth = H * 0.014; c.lineJoin = 'round';
  c.strokeText(text, W / 2, H * 0.69);
  c.fillText(text, W / 2, H * 0.69);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, toneMapped: false, fog: false }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/* ----------------------------------------------------------------- play -- */

/** How full the pond is, 0 (its lowest) to 1 (up to its pebbles). */
function fullness(step, t) {
  if (step <= 1) return 1;
  if (step === 2) return 1 - 0.22 * smooth((t - 2.2) / 4.5);
  if (step === 3) return 0.78 * (1 - smooth((t - 1.0) / 5.6));
  if (step === 4) return 0;
  if (step === 5) return 0.3 * smooth((t - 3.2) / 4.8);
  return 0.3 + 0.7 * smooth((t - 0.1) / 2.5);
}

/** How hard it is raining at second `t` of a step: 0 to 1. Before a step began is the end of the step before. */
function raining(step, t) {
  if (step === 5) return t < 0 ? 0 : smooth((t - 2.0) / 0.9);
  if (step === 6) return t < 0 ? 1 : 1 - smooth((t - 1.2) / 1.2);
  return 0;
}

/** When a wisp leaves the water, how long it climbs, and when it goes into the cloud (seconds of step 3; step 4 begins at 8). */
const LEAVES = (i) => 0.45 + i * 0.235, CLIMB = 3.4, JOINS = (i) => Math.max(LEAVES(i) + CLIMB, 9.1 + i * 0.115), INTO = 0.85;
/** The same for the new wisps of the last step. */
const AGAIN = (i) => 3.5 + i * 0.3;

const tint = new THREE.Color(), point = new THREE.Vector3(), spot = new THREE.Vector3();
const still = new THREE.Matrix4(), lean = new THREE.Quaternion(), size3 = new THREE.Vector3(), straight = new THREE.Quaternion();
const NOWHERE = new THREE.Matrix4().makeScale(0, 0, 0);
const GREY = new THREE.Color('#7f8cab'), WHITE = new THREE.Color('#ffffff'), WATERY = new THREE.Color('#9ad4fb');

AFRAME.registerComponent('jalchakra', {
  schema: {
    /** Where the child's eyes are, in the stand's own metres: what is up in the sky is placed by where it is seen from there. */
    eye: { type: 'vec3', default: { x: 0, y: 0.8, z: 2.75 } },
    /** Each step's name in Hindi, the colour of its card's edge, the second it comes in, and how many rows of letters are over it. */
    names: { type: 'array', default: [] },
    edges: { type: 'array', default: [] },
    waits: { type: 'array', default: [] },
    rows: { type: 'array', default: [] },
    /** The card: where the middle of its top is seen (across, down) and how far off; how tall it is, and one row of letters more, in metres. */
    card: { type: 'vec3', default: { x: 290, y: 130, z: 6 } },
    tall: { type: 'number', default: 0.7 },
    row: { type: 'number', default: 0.9 },
  },

  init() {
    const { eye } = this.data;
    const seen = (px, py, away) => new THREE.Vector3(eye.x + ((px - 640) / FOCAL) * away, eye.y + ((360 - py) / FOCAL) * away, eye.z - away);
    this.seen = seen;
    this.root = new THREE.Group();

    // The page: one colour all round, and a second that comes in softly toward the top.
    this.colours = PAGE.map((pair) => pair.map((c) => new THREE.Color(c)));
    this.page = flat(new THREE.SphereGeometry(38, 24, 16), PAGE[0][0], { side: THREE.BackSide, depthWrite: false });
    this.page.renderOrder = -9;
    const dome = new THREE.SphereGeometry(37, 48, 48), up = dome.getAttribute('position'), fade = [];
    for (let i = 0; i < up.count; i += 1) fade.push(1, 1, 1, smooth((up.getY(i) / 37 + 0.05) / 0.6));
    dome.setAttribute('color', new THREE.Float32BufferAttribute(fade, 4));
    this.high = flat(dome, PAGE[0][1], { side: THREE.BackSide, depthWrite: false, transparent: true, vertexColors: true });
    this.high.renderOrder = -8;
    this.root.add(this.page, this.high, standGroup());

    this.pond = pondGroup();
    this.child = makeChild();
    this.child.group.position.set(CHILD.x, 0, CHILD.z);
    this.umbrella = makeUmbrella();
    this.root.add(this.pond.group, this.child.group, this.umbrella.group);

    this.cloud = cloudGroup();
    this.cloudHome = seen(CLOUD.x, CLOUD.y, CLOUD.away);
    this.cloudUnit = (CLOUD.unit / FOCAL) * CLOUD.away;
    this.sun = sunGroup();
    this.sunHome = seen(SUN.x, SUN.y, SUN.away);
    this.sunNear = seen(SUN.near[0], SUN.near[1], SUN.away);
    this.sunUnit = SUN.away / FOCAL;
    this.root.add(this.cloud.group, this.sun.group);

    // The sun's warm light on the pond: four broad soft beams, pale where they land.
    this.beams = [[-0.72, 0.1], [-0.24, 0.42], [0.24, 0.05], [0.7, 0.3]].map(([x, z]) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 0.95, 1, 1, 1, 0.95, 1, 1, 1, 0.3, 1, 1, 1, 0.3], 4));
      g.setIndex([0, 1, 2, 1, 3, 2]);
      const mesh = flat(g, '#ffe28a', { transparent: true, vertexColors: true, depthWrite: false, opacity: 0 });
      mesh.userData.x = POND.x + x * POND.rx; mesh.userData.z = POND.z + z * POND.rz;
      mesh.renderOrder = 2;
      this.root.add(mesh);
      return mesh;
    });

    // The vapour: where each wisp leaves the water, and where it waits high up.
    const random = chance(23);
    this.wisps = [...Array(WISPS)].map((_, i) => {
      const a = i * 2.4, r = 0.14 + 0.4 * Math.sqrt(random());
      return {
        x: POND.x + Math.cos(a) * r * POND.rx, z: POND.z + 0.04 + Math.sin(a) * r * POND.rz,
        up: seen(lerp(520, 860, frac(i * 0.618 + 0.3)), lerp(118, 226, frac(i * 0.382 + 0.1)), lerp(3.2, 3.5, random())),
        long: lerp(0.72, 0.95, random()), wide: lerp(0.2, 0.27, random()), wave: random() * 6.28, way: i % 2 ? 1 : -1, puff: PUFFS[i % PUFFS.length],
      };
    });

    this.steam = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: glowMap(), transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false, fog: false }), WISPS * TUFTS);
    this.steam.userData.castShadow = false; this.steam.userData.receiveShadow = false; this.steam.frustumCulled = false;
    this.steam.renderOrder = 4;
    this.root.add(this.steam);

    // The rain: drops, the two beads each breaks into, and the rings on the water.
    const tear = new THREE.LatheGeometry([[0.001, -1], [0.55, -0.85], [0.9, -0.45], [1, 0], [0.82, 0.55], [0.45, 1.3], [0.14, 2.1], [0.001, 2.45]].map(([r, h]) => new THREE.Vector2(r, h)), 7);
    const many = (geometry, color, count) => {
      const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false }), count);
      mesh.userData.castShadow = false; mesh.userData.receiveShadow = false; mesh.frustumCulled = false; mesh.visible = false;
      this.root.add(mesh);
      return mesh;
    };
    this.drops = many(tear, '#1f7fe0', RAIN.drops);
    this.beads = many(new THREE.SphereGeometry(1, 6, 4), '#4b9ff0', RAIN.drops * 2);
    const ripple = new THREE.RingGeometry(0.8, 1, 32);
    ripple.rotateX(-Math.PI / 2);
    this.ripples = many(ripple, '#e2f4ff', RAIN.drops);
    this.fall = [];
    while (this.fall.length < RAIN.drops) {
      const z = lerp(RAIN.back, RAIN.front, random()), away = eye.z - z, tall = (360 - CLOUD.y - 82) / FOCAL;
      const from = eye.x + ((CLOUD.x + (random() * 2 - 1) * RAIN.half - 640) / FOCAL) * away, top = eye.y + tall * away;
      const x = from + RAIN.slant * top;
      if ((x / (STAND.rx - 0.12)) ** 2 + (z / (STAND.rz - 0.08)) ** 2 > 1) continue;
      this.fall.push({ x, z, top, phase: random(), every: 1.25 + random() * 0.3, share: random(), turn: random() * 6.28 });
    }
    // The one drop of the hello.
    this.first = flat(tear.clone(), '#1f7fe0');
    this.root.add(this.first);

    // Glitter on the warm water.
    const spark = sparkGeometry();
    this.sparks = [[-0.6, 0.12, 0.2], [-0.3, 0.5, 0.17], [0.06, -0.3, 0.2], [0.3, 0.42, 0.22], [0.62, 0.02, 0.17], [-0.36, -0.36, 0.15], [0.14, 0.68, 0.17], [0.7, 0.34, 0.15]].map(([x, z, size]) => {
      const mesh = flat(spark, '#fffbe6');
      Object.assign(mesh.userData, { x, z, size });
      this.root.add(mesh);
      return mesh;
    });

    this.cards = [];
    writing ??= new FontFace(FACE, 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((loaded) => { document.fonts.add(loaded); });
    writing.catch((error) => console.error('[jalchakra] could not load the writing face', error)).then(() => {
      if (this.left) return;
      const { names, edges, rows, card, tall, row } = this.data;
      const top = seen(card.x, card.y, card.z);
      this.cards = names.map((name, i) => {
        const mesh = nameCard(name, edges[i] || '#9fb6cc', tall);
        mesh.position.set(top.x, top.y - tall / 2 - row * ((Number(rows[i]) || 1) - 1), top.z);
        mesh.visible = false;
        this.root.add(mesh);
        return mesh;
      });
    });

    this.el.setObject3D('life', this.root);
  },

  tick() {
    const step = Math.min(6, Math.max(1, stepNumber())), t = stepSeconds(), now = lessonSeconds();
    this.cards.forEach((mesh, i) => {
      mesh.visible = i === step - 1;
      if (mesh.visible) mesh.scale.setScalar(Math.max(0.001, popped(t, (Number(this.data.waits[i]) || 0) + 0.15, 0.45)));
    });
    this.sky(step, t, now);
    this.water(step, t, now);
    this.weather(step, t, now);
    this.vapour(step, t, now);
    this.act(step, t, now);
    this.rain(step, t, now);
  },

  /** The page's colour. */
  sky(step, t) {
    const { page, high, colours } = this;
    const [from, over] = TURNS[step - 1], k = smooth((t - from) / over);
    const now = colours[step - 1], was = colours[Math.max(0, step - 2)];
    page.material.color.copy(was[0]).lerp(now[0], k);
    high.material.color.copy(was[1]).lerp(now[1], k);
    // "Eyes on me" blacks the sky out; this page has to go dark with it.
    page.visible = high.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
  },

  /** The pond's level, the boat on it, and the light on it. */
  water(step, t, now) {
    const { pond } = this;
    const down = lerp(POND.low, POND.full, fullness(step, t));
    this.level = -down;
    this.wide = reach(down);
    pond.water.position.y = -down;
    pond.water.scale.set(POND.rx * this.wide, 1, POND.rz * this.wide);
    pond.strokes.forEach((mesh, i) => { mesh.position.x = mesh.userData.x + 0.05 * Math.sin(now * 0.7 + i * 1.9); });
    const wet = raining(step, t);
    pond.boat.position.set(BOAT.x * POND.rx, -down + 0.012 + 0.006 * Math.sin(now * 1.9), BOAT.z * POND.rz);
    pond.boat.rotation.z = (0.035 + 0.05 * wet) * Math.sin(now * (1.5 + wet));

    // Warm light on it: the sun of step 2, still there while the vapour lifts, and again at the end.
    const heat = step === 2 ? smooth((t - 1.3) / 1.4) : step === 3 ? 1 - 0.35 * smooth(t / 3) : step === 4 ? 0.65 * (1 - smooth(t / 1.2)) : step === 6 ? 0.8 * smooth((t - 3.4) / 1.2) : 0;
    pond.warm.material.opacity = heat * (0.8 + 0.1 * Math.sin(now * 2.4));
    pond.warm.visible = heat > 0.01;
    this.sparks.forEach((mesh, i) => {
      const k = heat > 0.3 && step !== 4 ? Math.sin(Math.PI * frac(now / 1.3 + i * 0.37)) ** 4 * heat : 0;
      mesh.visible = k > 0.03;
      if (!mesh.visible) return;
      mesh.position.set(POND.x + mesh.userData.x * POND.rx * this.wide, this.level + 0.04, POND.z + mesh.userData.z * POND.rz * this.wide);
      mesh.scale.setScalar(mesh.userData.size * k);
      mesh.rotation.z = 0.3 * Math.sin(now * 2 + i);
    });
  },

  /** The sun, its beams, and the cloud. */
  weather(step, t, now) {
    const { sun, sunHome, sunNear, beams, cloud, cloudHome } = this;
    // The sun: comes in big from beyond the corner, stays by, slides behind the cloud, and peeps out from behind it.
    let out = step === 1 ? 0 : 1, big = 0, hid = 0;
    if (step === 2) { out = 1; big = 1; }
    if (step === 3) big = 1 - smooth((t - 0.1) / 1.3);
    if (step === 5) { hid = smooth((t - 0.2) / 1.5); out = 1 - smooth((t - 1.3) / 0.5); }
    if (step === 6) { hid = 1 - smooth((t - 2.5) / 1.4); out = smooth((t - 2.4) / 0.5); }
    const disc = lerp(SUN.disc, SUN.big, big) * (step === 6 ? 1.15 : 1);
    sun.group.visible = out > 0.01;
    sun.group.position.lerpVectors(sunHome, sunNear, big);
    // It rides in from beyond the top right corner.
    const far = step === 2 ? 1 - smooth((t - 0.1) / 1.0) : 0;
    sun.group.position.x += 4.2 * far; sun.group.position.y += 2.6 * far;
    sun.group.position.x -= 1.9 * hid;
    sun.group.position.y -= 0.1 * hid;
    sun.group.scale.setScalar(Math.max(0.001, this.sunUnit * disc * out * (1 + 0.02 * Math.sin(now * 1.7) + 0.05 * bump(t, 1.1, 1.0) * (step === 2 ? 1 : 0))));
    sun.turning.rotation.z = now * 0.22;

    const light = step === 2 ? smooth((t - 1.0) / 0.3) : step === 3 ? 0.85 - 0.45 * smooth((t - 0.2) / 2.2) : step === 4 ? 0.4 * (1 - smooth(t / 1.0)) : step === 6 ? 0.75 * smooth((t - 3.4) / 0.4) : 0;
    const come = step === 2 ? smooth((t - 1.0) / 1.0) : step === 6 ? smooth((t - 3.4) / 0.9) : 1;
    const from = sun.group.position, r = this.sunUnit * disc;
    beams.forEach((mesh, i) => {
      mesh.visible = light > 0.01;
      if (!mesh.visible) return;
      mesh.material.opacity = light * (0.78 + 0.16 * Math.sin(now * 2.2 - i * 1.4));
      const { x, z } = mesh.userData, at = mesh.geometry.getAttribute('position');
      const sx = from.x + (i - 1.5) * r * 0.42, sy = from.y - r * 0.5, sz = from.z - 0.05;
      const ex = lerp(sx, x, come), ey = lerp(sy, this.level + 0.012, come), ez = lerp(sz, z, come), w = lerp(0.05, 0.19, come);
      at.setXYZ(0, sx - r * 0.16, sy, sz); at.setXYZ(1, sx + r * 0.16, sy, sz);
      at.setXYZ(2, ex - w, ey, ez); at.setXYZ(3, ex + w, ey, ez);
      at.needsUpdate = true;
    });

    // The cloud: small in the hello; made by the wisps; heavy and grey; small and white again.
    let size = 0, x = 0, y = 0, grey = 0, sag = 0;
    let eyes = 'open', mouth = 'smile', cheek = 1, look = 0;
    if (step === 1) {
      const k = smooth((t - 0.7) / 1.5);
      size = t > 0.7 ? 0.54 : 0;
      x = lerp(0.6, -0.98, k); y = lerp(1.9, -0.42, k); grey = 0.16;
      if (t > 2.4 && t < 3.3) { mouth = 'blow'; cheek = 1.3; }
      if (t > 3.4 && t < 4.6) eyes = 'happy';
      look = 1;
    }
    if (step === 2) { const k = smooth(t / 1.2); size = k < 1 ? 0.54 : 0; x = lerp(-0.98, -0.5, k); y = lerp(-0.42, 1.9, k); grey = 0.16; look = 1; }
    if (step === 4) {
      let joined = 0;
      for (let i = 0; i < WISPS; i += 1) joined += smooth((t + 8 - JOINS(i) - INTO * 0.7) / 0.3);
      size = joined > 0 ? 0.62 + 0.38 * (joined / WISPS) : 0;
      cloud.puffs.forEach((mesh, i) => mesh.scale.setScalar(Math.max(0.001, popped(t + 8, JOINS(i * 1.6) + INTO * 0.55, 0.5))));
      look = popped(t, 3.0, 0.5);
      if (t > 4.6 && t < 5.7) eyes = 'happy';
    } else cloud.puffs.forEach((mesh) => mesh.scale.setScalar(1));
    if (step === 5) {
      const k = smooth((t - 0.2) / 1.9);
      size = lerp(1.0, 1.29, k); x = -0.02 * k; y = -0.13 * k; grey = k; look = 1;
      sag = k * (1 - 0.3 * smooth((t - 2.4) / 0.8));
      if (t > 1.0 && t < 3.0) { mouth = 'blow'; cheek = 1 + 1.1 * during(t, 1.0, 3.1, 0.5); }
      if (t >= 3.0) eyes = 'happy';
    }
    if (step === 6) {
      const k = smooth((t - 1.8) / 1.8);
      let joined = 0;
      for (let i = 0; i < WISPS; i += 1) joined += smooth((t - AGAIN(i) - CLIMB - INTO * 0.7) / 0.3);
      y = -0.13 * (1 - k); size = lerp(1.29, 0.66, k) + 0.022 * joined; x = lerp(-0.02, -0.1, k); grey = 1 - k; sag = 0.7 * (1 - k); look = 1;
      eyes = t < 2.4 ? 'happy' : 'open';
      if (t > 7.2) eyes = 'happy';
    }
    cloud.group.visible = size > 0.01;
    const u = this.cloudUnit * size;
    cloud.group.position.set(cloudHome.x + x, cloudHome.y + y - 0.09 * sag + 0.015 * Math.sin(now * 1.2), cloudHome.z);
    cloud.group.scale.set(u * (1 + 0.05 * sag), u * (1 + 0.03 * Math.sin(now * 1.6)), u);
    // Heavy: its foot hangs lower than its crown.
    cloud.puffs.forEach((mesh, i) => { const [px, py, r, pz] = PUFFS[i]; mesh.position.set(px, py - (py < 0.2 ? 0.13 * sag * (1 - Math.abs(px) / 2.4) : 0), pz + r * 0); });
    cloud.skin.color.copy(WHITE).lerp(GREY, grey);
    cloud.looks.visible = look > 0.01;
    cloud.looks.scale.setScalar(Math.max(0.001, look));
    cloud.looks.position.y = -0.1 * sag;
    cloud.face.open.visible = eyes === 'open'; cloud.face.happy.visible = eyes === 'happy';
    cloud.face.smile.visible = mouth === 'smile'; cloud.face.blow.visible = mouth === 'blow';
    cloud.cheeks.forEach((mesh) => mesh.scale.setScalar(cheek));
    this.cloudSize = u;
  },

  /** The wisps: off the water, up the whole height of the picture, and into the cloud. */
  vapour(step, t, now) {
    const { wisps, cloud, steam } = this;
    steam.visible = step === 3 || step === 4 || step === 6;
    if (!steam.visible) return;
    wisps.forEach((wisp, i) => {
      const { up, long, wide, wave, way, puff } = wisp;
      let since = -1, join = 0;
      if (step === 3) since = t - LEAVES(i);
      if (step === 4) { since = t + 8 - LEAVES(i); join = clamp01((t + 8 - JOINS(i)) / INTO); }
      if (step === 6) { since = t - AGAIN(i); join = clamp01((since - CLIMB) / INTO); }
      if (since <= 0 || join >= 1) {
        for (let j = 0; j < TUFTS; j += 1) steam.setMatrixAt(i * TUFTS + j, NOWHERE);
        return;
      }
      const k = clamp01(since / CLIMB), e = 0.55 * k + 0.45 * smooth(k), grown = smooth(since / 0.9), into = smooth(join);
      const high = step === 6 ? 0.45 : 0; // the last step's cloud is small: they go to it more straight
      const y0 = this.level + 0.01;
      point.set(
        lerp(wisp.x, lerp(up.x, cloud.group.position.x, high), smooth(e)) + 0.05 * Math.sin(e * 7 + wave),
        lerp(y0, up.y - long * 0.5, e) + 0.02 * Math.sin(now * 1.3 + wave) * smooth((k - 0.9) / 0.1),
        lerp(wisp.z, up.z, e),
      );
      // Into the cloud: round and in, to the ball of it this one makes.
      if (join > 0) {
        spot.set(cloud.group.position.x + puff[0] * this.cloudUnit * 0.75, cloud.group.position.y + puff[1] * this.cloudUnit * 0.75 - 0.08, cloud.group.position.z - 0.12);
        const swing = 0.22 * Math.sin(into * Math.PI) * way;
        point.set(lerp(point.x, spot.x, into) + swing, lerp(point.y, spot.y - long * 0.3, into) + Math.abs(swing) * 0.5, lerp(point.z, spot.z, into));
      }
      const settled = smooth((k - 0.6) / 0.4);
      tint.copy(WATERY).lerp(WHITE, smooth(since / 1.3));
      const thick = smooth(since / 0.5) * (1 - smooth((join - 0.8) / 0.2));
      trail(point, long * (0.1 + 0.9 * grown) * (1 - 0.3 * settled), wide * (0.55 + 0.45 * grown) * (1 + 0.3 * settled), now * 1.6 + wave, into, way, (j, x, y, z, r) => {
        const size = Math.max(0.0001, r * 1.5 * thick);
        still.makeScale(size, size, 1).setPosition(x, y, z);
        steam.setMatrixAt(i * TUFTS + j, still);
        steam.setColorAt(i * TUFTS + j, tint);
      });
    });
    steam.instanceMatrix.needsUpdate = true;
    if (steam.instanceColor) steam.instanceColor.needsUpdate = true;
  },

  /** What the child does, and where the umbrella is. */
  act(step, t, now) {
    const { child, umbrella } = this;
    // Hands: where each is, in the body's own metres. Head: up and to the side, in radians.
    const L = this.L ??= new THREE.Vector3(), R = this.R ??= new THREE.Vector3(), to = this.to ??= new THREE.Vector3();
    L.set(-0.235, 0.3, 0.05); R.set(0.235, 0.3, 0.05);
    const move = (hand, x, y, z, k) => hand.lerp(to.set(x, y, z), clamp01(k));
    let up = 0, side = 0.12, hop = 0, mouth = 'smile', eyes = 'open', held = 0, open = 0, shade = 0;

    if (step === 1) {
      const waving = during(t, 0.1, 1.5, 0.3), palm = smooth((t - 1.8) / 0.5) * (1 - smooth((t - 5.4) / 0.6));
      move(R, 0.4 + 0.05 * Math.sin(t * 11), 0.86, 0.06, waving);
      move(R, 0.42, 0.6, 0.16, palm);
      const look = during(t, 1.3, 3.15, 0.4), hand = during(t, 3.2, 4.5, 0.25), wonder = smooth((t - 4.6) / 0.5);
      up = 0.34 * look - 0.22 * hand + 0.34 * wonder; side = 0.12 + 0.42 * Math.max(look, hand, wonder);
      hop = 0.05 * jumps(t, 3.35, 2);
      if (waving > 0.5 || hand > 0.5) mouth = 'laugh';
      if (look > 0.5) mouth = 'oh';
      if (t > 3.35 && t < 4.25) eyes = 'happy';
    }
    if (step === 2) {
      const look = smooth(t / 0.6);
      up = lerp(0.34, 0.3, look); side = lerp(0.54, 0.5, look);
      shade = smooth((t - 0.7) / 0.5);
      if (t < 1.1) mouth = 'oh'; else if (t < 4.4) mouth = 'laugh';
      // Then a look at the water, a hand toward it.
      const see = during(t, 4.6, 7.8, 0.5);
      shade *= 1 - see; up = lerp(up, -0.18, see); side = lerp(side, 0.55, see);
      move(R, 0.4, 0.5, 0.2, see);
    }
    if (step === 3) {
      // The eyes go with the vapour: down at the water, then up, up.
      const climb = smooth((t - 1.6) / 3.4);
      side = lerp(0.55, 0.42, climb); up = lerp(-0.18, 0.48, climb);
      move(R, 0.4, 0.5, 0.2, 1);
      move(R, 0.32, 0.98, 0.14, climb);
      move(L, -0.36, 0.78, 0.12, smooth((t - 4.2) / 0.7));
      mouth = t < 1.2 ? 'smile' : t < 4.4 ? 'oh' : 'laugh';
    }
    if (step === 4) {
      const cold = during(t, 0.4, 2.0, 0.35), glad = during(t, 3.4, 7.6, 0.4);
      up = 0.42; side = 0.45;
      move(R, 0.32, 0.98, 0.14, 1 - smooth(t / 0.4)); move(L, -0.36, 0.78, 0.12, 1 - smooth(t / 0.4));
      // Cold: arms round itself, a shiver.
      move(R, -0.05, 0.47, 0.2, cold); move(L, 0.05, 0.42, 0.21, cold);
      side += 0.03 * Math.sin(t * 38) * cold;
      move(R, 0.36, 0.95, 0.14, glad);
      hop = 0.05 * jumps(t, 3.6, 2);
      mouth = glad > 0.5 ? 'laugh' : cold > 0.5 ? 'smile' : 'oh';
      if (t > 3.6 && t < 4.5) eyes = 'happy';
    }
    if (step === 5) {
      up = 0.4 * (1 - smooth((t - 3.2) / 0.5)); side = lerp(0.42, 0.3, smooth((t - 3.2) / 0.5));
      move(R, 0.36, 0.95, 0.14, 1 - smooth(t / 0.4));
      held = smooth((t - 1.1) / 0.7); open = smooth((t - 1.95) / 0.3);
      const feel = during(t, 3.6, 7.9, 0.5);
      move(R, 0.43, 0.6, 0.12, feel);
      mouth = t < 2.1 ? 'oh' : 'laugh';
      if (feel > 0.5 && t < 5.4) eyes = 'happy';
    }
    if (step === 6) {
      open = 1 - smooth((t - 2.2) / 0.35); held = 1 - smooth((t - 2.4) / 0.6);
      move(R, 0.43, 0.6, 0.12, 1 - smooth((t - 1.6) / 0.6));
      // Down at the pond as it fills; then up at the sun; then round with the water, once more.
      const see = 1 - smooth((t - 2.5) / 0.5), round = smooth((t - 4.2) / 0.5) * (1 - smooth((t - 8.6) / 0.6));
      const a = -1.2 + (t - 4.2) * 1.5;
      up = lerp(0.36, -0.14, see); side = lerp(0.45, 0.5, see);
      up = lerp(up, 0.12 + 0.3 * Math.sin(a), round);
      move(R, 0.36 + 0.13 * Math.cos(a), 0.76 + 0.2 * Math.sin(a), 0.16, round);
      hop = 0.06 * jumps(t, 8.6, 3);
      if (t > 8.7) { move(R, 0.36, 0.97, 0.08, (t - 8.7) / 0.3); move(L, -0.36, 0.97, 0.08, (t - 8.7) / 0.3); eyes = 'happy'; }
      mouth = 'laugh';
    }

    child.body.position.y = hop + 0.006 * Math.sin(now * 2.2);
    child.body.rotation.z = 0.02 * Math.sin(now * 1.1);
    child.head.rotation.set(-up, side, 0.04 * Math.sin(now * 0.9));
    if (shade > 0) {
      // A hand at the brow, against the sun.
      child.head.updateMatrix();
      to.set(0.135, child.up + 0.105, 0.155).applyMatrix4(child.head.matrix);
      R.lerp(to, shade);
    }
    move(L, -0.27, 0.66, 0.15, held);
    bendArm(child.arms[0], L);
    bendArm(child.arms[1], R);
    const f = child.face;
    f.open.visible = eyes === 'open'; f.happy.visible = eyes === 'happy';
    f.smile.visible = mouth === 'smile'; f.laugh.visible = mouth === 'laugh'; f.oh.visible = mouth === 'oh';
    f.middles.position.set(clamp01(Math.abs(side) / 0.5) * Math.sign(side) * f.reach, clamp01(Math.abs(up) / 0.4) * Math.sign(up) * f.reach * 0.7, 0);

    // The umbrella: furled and stood in the grass, or up in the hand, and the swing between.
    const { long } = UMBRELLA, s = CHILD.tall;
    this.root.updateMatrixWorld(true);
    child.arms[0].hand.getWorldPosition(point);
    this.root.worldToLocal(point);
    const swing = Math.sin(held * Math.PI);
    umbrella.group.position.set(lerp(UMBRELLA.x, point.x, held) - 0.12 * swing, lerp((long + 0.05) * s, point.y, held) + 0.1 * swing, lerp(UMBRELLA.z, point.z, held));
    umbrella.group.rotation.set(0, 0, lerp(Math.PI - 0.09, -0.4, held));
    umbrella.canopy.rotation.z = 0.3 * open;
    umbrella.group.scale.setScalar(s);
    const spread = lerp(0.13, 1, open) + 0.14 * bump(open, 0.3, 0.8);
    umbrella.canopy.scale.set(spread, lerp(1.95, 1, clamp01(open * 2.4)), spread);
    this.cover = open > 0.6 && held > 0.9
      ? { x: umbrella.group.position.x + Math.sin(0.4) * long * s, y: umbrella.group.position.y + Math.cos(0.4) * long * s, z: umbrella.group.position.z, r: UMBRELLA.wide * spread * s }
      : null;
  },

  /** The rain: each drop falls to the water, the grass or the umbrella, and breaks there; on the water it leaves a ring. */
  rain(step, t, now) {
    const { drops, beads, ripples, fall, cover, first } = this;

    // The one drop of the hello: it swells under the small cloud, and falls into the open hand.
    first.visible = false;
    let burst = -1;
    if (step === 1 && t > 2.3) {
      child: {
        this.child.arms[1].hand.getWorldPosition(point);
        this.root.worldToLocal(point);
        const foot = this.cloud.group.position.y - 0.5 * this.cloudSize, k = clamp01((t - 2.75) / 0.5);
        if (k >= 1) { burst = t - 3.25; break child; }
        first.visible = true;
        first.position.set(point.x, lerp(foot, point.y + 0.08, k * k), lerp(this.cloud.group.position.z + 0.3, point.z, 1));
        first.scale.setScalar(0.05 * popped(t, 2.3, 0.4));
      }
    }
    const any = step >= 5 && (step === 5 || t < 4.2);
    drops.visible = ripples.visible = any;
    beads.visible = any || (burst >= 0 && burst < 0.5);
    if (burst >= 0 && burst < 0.5) {
      for (let i = 0; i < beads.count; i += 1) beads.setMatrixAt(i, NOWHERE);
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2, k = burst / 0.5, size = 0.022 * (1 - k * 0.6);
        still.makeScale(size, size, size).setPosition(point.x + Math.cos(a) * 0.17 * k, point.y + 0.07 + 0.5 * k * (1 - k) + 0.05 * Math.sin(a) * k, point.z + 0.05 + Math.sin(a) * 0.08 * k);
        beads.setMatrixAt(i, still);
      }
      beads.instanceMatrix.needsUpdate = true;
    }
    if (!any) return;

    lean.setFromAxisAngle(size3.set(0, 0, 1), Math.atan(RAIN.slant));
    fall.forEach((drop, i) => {
      const { x, z, top } = drop;
      const since = frac(now / drop.every + drop.phase) * drop.every;
      let seen = raining(step, t - since) > drop.share;
      let ground = 0, dx = 0, dz = 0, wet = false;
      const px = (x - POND.x) / POND.rx, pz = (z - POND.z) / POND.rz, off = Math.hypot(px, pz);
      if (off < this.wide * 0.94) { ground = this.level; wet = true; } else if (off < 1) ground = -POND.slope * Math.min(1, (1 - off) / (1 - POND.floor));
      if (cover) {
        const ox = x - cover.x, oz = z - cover.z, far = Math.hypot(ox, oz);
        if (far < cover.r * 0.97) {
          ground = cover.y - UMBRELLA.dome * CHILD.tall * (1 - Math.sqrt(1 - (far / cover.r) ** 2));
          dx = ox / Math.max(0.05, far); dz = oz / Math.max(0.05, far); wet = false;
        }
      }
      if (top - ground < 0.06) seen = false; // the canopy stands higher than this one starts
      const after = since - (top - ground) / RAIN.speed, y = top - RAIN.speed * since;
      if (seen && after < 0) {
        still.compose(point.set(x - RAIN.slant * (y - ground), y, z), lean, size3.setScalar(0.03));
        drops.setMatrixAt(i, still);
      } else drops.setMatrixAt(i, NOWHERE);
      const landed = seen && after >= 0;
      for (const s of [0, 1]) {
        if (landed && after < 0.34) {
          const k = after / 0.34, way = drop.turn + s * Math.PI;
          const ax = dx ? dx * 0.9 + Math.cos(way) * 0.35 : Math.cos(way), az = dz ? dz * 0.9 + Math.sin(way) * 0.35 : Math.sin(way);
          const size = 0.018 * (1 - k * 0.7);
          still.makeScale(size, size, size).setPosition(x + ax * 0.13 * k, ground + 0.02 + 0.44 * k * (1 - k), z + az * 0.13 * k);
          beads.setMatrixAt(i * 2 + s, still);
        } else beads.setMatrixAt(i * 2 + s, NOWHERE);
      }
      if (landed && wet && i % 3 === 0 && after < 0.7) {
        const k = after / 0.7, size = Math.min(0.03 + 0.15 * k, (this.wide - off) * POND.rz + 0.03);
        still.compose(point.set(x, ground + 0.014, z), straight, size3.set(size * 1.25, 1, size * 0.8));
        ripples.setMatrixAt(i, still);
        ripples.setColorAt(i, tint.set('#ffffff').lerp(WATERY, k));
      } else ripples.setMatrixAt(i, NOWHERE);
    });
    drops.instanceMatrix.needsUpdate = true;
    beads.instanceMatrix.needsUpdate = true;
    ripples.instanceMatrix.needsUpdate = true;
    if (ripples.instanceColor) ripples.instanceColor.needsUpdate = true;
  },

  remove() {
    this.left = true;
    const shared = flatMaterial();
    this.root.traverse((object) => {
      if (!object.isMesh) return;
      object.geometry.dispose();
      if (object.material !== shared && object.material !== plain) { object.material.map?.dispose?.(); object.material.dispose(); }
    });
    plain?.dispose();
    plain = null;
    this.el.removeObject3D('life');
  },
});
