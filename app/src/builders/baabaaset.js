/**
 * The things of "Baa Baa Black Sheep" (baabaaplay.js), all built from round
 * shapes in one soft toy style:
 *
 *   blackSheep   the star: a round body of many dark puffs of wool, each with
 *                a lighter curl on it so that the wool reads as wool and not
 *                as one black patch; a kind grey face; a bell on a red collar
 *   woolBag      a plump cloth bag tied at the neck, black curls peeping out
 *   grassStand   the low round of grass everyone stands on
 *   laneAndHouse a small green rise, a winding lane up it and a tiny house
 *   writing      a line of the rhyme in solid letters, in two rows
 *   hindiWord    a word in Devanagari, drawn by the browser (which joins the
 *                letters rightly) on a clear picture
 *
 * Registers nothing.
 */

import { mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2;
const quiet = (o) => { o.userData.castShadow = false; o.userData.receiveShadow = false; return o; };
const paintOf = (more = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side: THREE.DoubleSide, toneMapped: false, ...more });
function solid(parts, paint, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), paint);
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}
const ball = (r, x, y, z, color, turn = {}, shade = [0.84, 1.06], across = 14, up = 10) => ({ geometry: new THREE.SphereGeometry(r, across, up), matrix: place(x, y, z, turn), color, shade });

/* ---------------------------------------------------------------- wool -- */

export const WOOL = '#44454f', WOOL_DEEP = '#34353e', CURL = '#7d808f';
const OUT = new THREE.Vector3(), FRONT = new THREE.Vector3(0, 0, 1), SPIN = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1);

/** A puff of wool and the lighter curl that lies on the side of it that faces out along `n`. */
function puff(r, x, y, z, n, turn, deep) {
  OUT.set(...n).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(FRONT, OUT).multiply(SPIN.setFromAxisAngle(FRONT, turn));
  const at = new THREE.Vector3(x, y, z).addScaledVector(OUT, r * 0.86);
  const small = at.clone().addScaledVector(OUT, r * 0.06);
  return [
    ball(r, x, y, z, deep ? WOOL_DEEP : WOOL, {}, [0.72, 1.16], 12, 9),
    { geometry: new THREE.TorusGeometry(r * 0.5, r * 0.085, 5, 14, Math.PI * 1.45), matrix: new THREE.Matrix4().compose(at, q, ONE), color: CURL, shade: [0.86, 1.14] },
    { geometry: new THREE.TorusGeometry(r * 0.22, r * 0.075, 5, 9, Math.PI * 1.3), matrix: new THREE.Matrix4().compose(small, q, ONE), color: CURL, shade: [0.9, 1.14] },
  ];
}

/** Puffs spread evenly over an egg of half-widths `a`, `b`, `c`; `keep` says which places have one. */
function fleece(count, [a, b, c], r, keep = () => true) {
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const y = 1 - (2 * (i + 0.5)) / count, across = Math.sqrt(1 - y * y), turn = i * 2.39996;
    const x = Math.cos(turn) * across, z = Math.sin(turn) * across;
    if (!keep(x, y, z)) continue;
    const size = r * (0.9 + 0.22 * Math.abs(Math.sin(i * 7.3)));
    parts.push(...puff(size, x * a, y * b, z * c, [x / a, y / b, z / c], i * 1.7, i % 3 === 0));
  }
  return parts;
}

/* --------------------------------------------------------------- the sheep -- */

const FACE = '#a9a6b0', MUZZLE = '#c9c5cc', LEG = '#8d8a96', HOOF = '#3b3942', PINK = '#f3a6b0', INK = '#241a1e';

/**
 * The black sheep, one metre tall as built (it is scaled up on the stage),
 * its feet at 0, facing +z. Its parts turn by themselves: head, ears, jaw,
 * eyes, bell, tail and four legs.
 */
export function blackSheep() {
  const s = { root: new THREE.Group(), legs: [], ears: [] };
  const skin = paintOf(), wool = paintOf({ emissive: '#8f93c4', emissiveIntensity: 0 });
  s.woolPaint = wool;
  s.body = new THREE.Group();
  s.body.position.y = 0.5;
  s.root.add(s.body);

  s.coat = new THREE.Group();
  s.coat.add(solid([
    ball(1, 0, 0, -0.04, WOOL_DEEP, { sx: 0.28, sy: 0.25, sz: 0.33 }, [0.8, 1.05], 22, 14),
  ], wool), solid(fleece(74, [0.255, 0.225, 0.31], 0.088), wool));
  s.coat.children[1].position.z = -0.04;
  s.body.add(s.coat);

  s.tail = new THREE.Group();
  s.tail.position.set(0, 0.06, -0.4);
  s.tail.add(solid([...puff(0.07, 0, 0, -0.03, [0, 0.3, -1], 0, false), ...puff(0.055, 0, -0.07, -0.05, [0, -0.2, -1], 1, true)], wool));
  s.body.add(s.tail);

  for (const [x, z] of [[-0.14, 0.15], [0.14, 0.15], [-0.14, -0.22], [0.14, -0.22]]) {
    const leg = new THREE.Group();
    leg.position.set(x, 0.32, z);
    leg.add(solid([
      { geometry: new THREE.CylinderGeometry(0.047, 0.042, 0.27, 14), matrix: place(0, -0.14, 0), color: LEG, shade: [0.86, 1] },
      { geometry: new THREE.CylinderGeometry(0.046, 0.054, 0.055, 14), matrix: place(0, -0.292, 0.006), color: HOOF, shade: [0.9, 1.1] },
    ], skin));
    s.root.add(leg);
    s.legs.push(leg);
  }

  // The bell under a red bow, on the front of the wool: it hangs from the bow and swings.
  s.neck = new THREE.Group();
  s.neck.position.set(0, 0.08, 0.27);
  s.body.add(s.neck);
  s.neck.add(solid([
    ...[-1, 1].map((k) => ball(1, k * 0.046, -0.045, 0.158, '#e2483d', { sx: 0.05, sy: 0.031, sz: 0.022, rz: k * 0.3 }, [0.86, 1.06], 14, 10)),
    ball(0.019, 0, -0.047, 0.17, '#c9352b'),
  ], skin));
  s.bell = new THREE.Group();
  s.bell.position.set(0, -0.06, 0.168);
  const brass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.25, side: THREE.DoubleSide, toneMapped: false });
  s.bell.add(solid([
    { geometry: new THREE.LatheGeometry([[0.004, 0], [0.026, -0.006], [0.036, -0.03], [0.042, -0.06], [0.056, -0.078]].map(([a, b]) => new THREE.Vector2(a, b)), 20), color: '#ffc928', shade: [0.86, 1.06] },
    ball(0.017, 0, -0.082, 0, '#b97a12'),
  ], brass));
  s.neck.add(s.bell);

  // The head.
  s.head = new THREE.Group();
  s.head.position.set(0, 0.17, 0.27);
  s.body.add(s.head);
  s.head.add(solid([
    ball(1, 0, 0.05, 0.09, FACE, { sx: 0.135, sy: 0.16, sz: 0.13 }, [0.88, 1.06], 26, 18),
    ball(1, 0, -0.035, 0.16, MUZZLE, { sx: 0.096, sy: 0.072, sz: 0.078 }, [0.9, 1.05], 22, 14),
    ball(1, 0, 0.0, 0.234, '#e58f9b', { sx: 0.03, sy: 0.019, sz: 0.014 }, [0.95, 1.05], 12, 8),
    ...[-1, 1].map((k) => ball(0.027, k * 0.108, 0.005, 0.158, PINK, { sz: 0.5, sy: 0.8, ry: k * 0.6 }, [1, 1], 12, 8)),
  ], skin));
  // Wool on the crown, in front of the brow and down the back of the neck.
  const crown = [];
  [[0, 0.235, 0.09, 0.075], [-0.085, 0.215, 0.075, 0.064], [0.085, 0.215, 0.075, 0.064], [-0.045, 0.2, 0.15, 0.054], [0.048, 0.2, 0.15, 0.054], [0, 0.2, 0.0, 0.085], [-0.1, 0.14, 0.0, 0.075], [0.1, 0.14, 0.0, 0.075], [0, 0.09, -0.05, 0.1], [-0.085, 0.03, -0.02, 0.085], [0.085, 0.03, -0.02, 0.085]]
    .forEach(([x, y, z, r], i) => crown.push(...puff(r, x, y, z, [x * 2, y - 0.08, z - 0.02], i * 1.3, i % 3 === 1)));
  s.head.add(solid(crown, wool));

  for (const k of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(k * 0.122, 0.12, 0.06);
    ear.userData.side = k;
    ear.add(solid([
      ball(1, k * 0.075, 0, 0, FACE, { sx: 0.088, sy: 0.042, sz: 0.024 }, [0.9, 1.06], 16, 10),
      ball(1, k * 0.078, -0.002, 0.014, PINK, { sx: 0.062, sy: 0.025, sz: 0.014 }, [1, 1], 14, 8),
    ], skin));
    s.head.add(ear);
    s.ears.push(ear);
  }

  // Eyes: big and open; two smiling arcs; two short lines for a blink.
  const eyes = (parts) => { const m = solid(parts, skin, false); s.head.add(m); return m; };
  const each = (make) => [-1, 1].flatMap(make);
  s.open = eyes(each((k) => [
    ball(1, k * 0.057, 0.078, 0.197, '#ffffff', { sx: 0.039, sy: 0.046, sz: 0.022, ry: k * 0.3 }, [1, 1], 18, 12),
    ball(1, k * 0.054, 0.074, 0.212, INK, { sx: 0.026, sy: 0.033, sz: 0.014, ry: k * 0.3 }, [1, 1], 16, 10),
    ball(0.0095, k * 0.054 + 0.01, 0.088, 0.226, '#ffffff', {}, [1, 1], 8, 6),
  ]));
  s.happy = eyes(each((k) => [{ geometry: new THREE.TorusGeometry(0.031, 0.0075, 6, 14, Math.PI), matrix: place(k * 0.057, 0.066, 0.22, { ry: k * 0.3 }), color: INK }]));
  s.shut = eyes(each((k) => [{ geometry: new THREE.TorusGeometry(0.031, 0.0065, 6, 14, Math.PI), matrix: place(k * 0.057, 0.082, 0.22, { ry: k * 0.3, rz: Math.PI, sy: 0.45 }), color: INK }]));

  // The mouth: a smile, or a jaw that opens.
  s.smile = eyes([{ geometry: new THREE.TorusGeometry(0.042, 0.0062, 6, 18, Math.PI * 0.8), matrix: place(0, -0.022, 0.236, { rz: Math.PI * 1.1 }), color: '#6a2a34' }]);
  s.jaw = new THREE.Group();
  s.jaw.position.set(0, -0.036, 0.226);
  s.jaw.add(solid([
    ball(1, 0, -0.02, 0, '#7a1d28', { sx: 0.05, sy: 0.042, sz: 0.022 }, [1, 1], 18, 12),
    ball(1, 0, -0.038, 0.011, '#f47f8c', { sx: 0.03, sy: 0.018, sz: 0.014 }, [1, 1], 14, 8),
  ], skin, false));
  s.head.add(s.jaw);
  return s;
}

/* ----------------------------------------------------------------- a bag -- */

/** How tall a bag of wool is, with the curls at its top, and how wide its half. */
export const BAG = { tall: 0.75, half: 0.22 };

/** A cloth bag full of black wool, its foot at 0; `ribbon` ties it. What is written on it goes in `label`. */
export function woolBag(ribbon) {
  const b = { root: new THREE.Group(), all: new THREE.Group(), curls: new THREE.Group(), label: new THREE.Group() };
  b.all.scale.setScalar(1.1);
  b.root.add(b.all);
  const cloth = paintOf();
  const line = [[0.001, 0], [0.13, 0.004], [0.18, 0.05], [0.2, 0.14], [0.195, 0.23], [0.165, 0.32], [0.11, 0.39], [0.07, 0.425], [0.075, 0.445], [0.125, 0.5], [0.135, 0.515], [0.118, 0.51], [0.06, 0.45]];
  b.all.add(solid([
    { geometry: new THREE.LatheGeometry(new THREE.SplineCurve(line.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(34), 26), color: '#e6c48f', shade: [0.8, 1.04] },
    { geometry: new THREE.TorusGeometry(0.076, 0.019, 8, 24), matrix: place(0, 0.43, 0, { rx: Math.PI / 2 }), color: ribbon },
    ...[-1, 1].map((k) => ball(1, k * 0.045, 0.43, 0.09, ribbon, { sx: 0.045, sy: 0.026, sz: 0.018, rz: k * 0.45 }, [0.9, 1.05], 12, 8)),
    ball(0.018, 0, 0.43, 0.1, ribbon),
    ...[-1, 1].map((k) => ({ geometry: new THREE.CylinderGeometry(0.009, 0.02, 0.09, 8), matrix: place(k * 0.026, 0.38, 0.108, { rz: k * 0.35, rx: -0.3 }), color: ribbon })),
  ], cloth));
  const tops = [];
  [[0, 0.075, 0, 0.078], [-0.075, 0.045, 0.02, 0.062], [0.075, 0.045, 0.02, 0.062], [-0.03, 0.045, 0.072, 0.056], [0.045, 0.04, 0.07, 0.054], [0, 0.045, -0.07, 0.06], [-0.1, 0.005, 0.055, 0.045], [0.105, 0.0, 0.05, 0.045]]
    .forEach(([x, y, z, r], i) => tops.push(...puff(r, x, y, z, [x, 0.05, z + 0.05], i * 1.9, i % 3 === 0)));
  b.curls.position.y = 0.51;
  b.curls.add(solid(tops, cloth));
  b.all.add(b.curls, b.label);
  return b;
}

/* ------------------------------------------------------------- the ground -- */

const GRASS = '#69a951', GRASS_LOW = '#4f8f3c';

/** A low oval of grass, its top at `y`: middle `x`, `z`, half-widths `rx`, `rz`. */
export function grassStand({ x, y, z, rx, rz }) {
  const edge = [[0.001, 0], [0.94, 0], [0.975, -0.012], [0.995, -0.045], [1, -0.09], [0.985, -y]].map(([a, b]) => new THREE.Vector2(a, b));
  const top = new THREE.Mesh(mergeParts([{ geometry: new THREE.LatheGeometry(edge, 72), matrix: place(x, y, z, { sx: rx, sz: rz }), color: GRASS }]), paintOf());
  top.userData.castShadow = false;
  // Tufts at the rim, away from everybody's feet.
  const tufts = [];
  for (const [a, k, size] of [[2.75, 0.9, 1], [3.05, 0.93, 0.8], [0.12, 0.93, 0.9], [-0.25, 0.9, 1], [3.6, 0.92, 0.8], [5.0, 0.93, 0.8], [4.35, 0.94, 0.9]]) {
    const cx = x + Math.cos(a) * rx * k, cz = z + Math.sin(a) * rz * k;
    for (let i = -2; i <= 2; i += 1) tufts.push({ geometry: new THREE.ConeGeometry(0.016 * size, (0.13 - 0.018 * Math.abs(i)) * size, 6), matrix: place(cx + i * 0.026 * size, y + 0.05 * size, cz, { rz: -i * 0.24 }), color: GRASS_LOW, shade: [0.92, 1.12] });
  }
  const group = new THREE.Group();
  group.add(top, quiet(new THREE.Mesh(mergeParts(tufts), paintOf())));
  return group;
}

/* ------------------------------------------------------- the lane, the house -- */

const smooth = (k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };

/** The little rise the house stands on. */
const RISE = { x: 2.06, z: -3.42, rx: 1.0, rz: 0.95, high: 0.3 };
export function riseAt(x, z) {
  return RISE.high * smooth(1.35 - 1.35 * Math.hypot((x - RISE.x) / RISE.rx, (z - RISE.z) / RISE.rz));
}

/** The lane: from the front of the grass, winding, up to the door. */
export const LANE = new THREE.CatmullRomCurve3([[1.2, -1.66], [1.66, -2.02], [2.08, -2.34], [2.2, -2.6], [2.02, -2.84], [1.84, -3.08]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
/** Where the house stands, and which way its door looks. */
export const HOUSE = { x: 2.06, z: -3.46, turn: -0.42 };

export function laneAndHouse(ground) {
  const group = new THREE.Group();
  group.position.set(HOUSE.x, ground, HOUSE.z);
  const here = (parts) => parts.map((p) => ({ ...p, matrix: new THREE.Matrix4().makeTranslation(-HOUSE.x, 0, -HOUSE.z).multiply(p.matrix ?? new THREE.Matrix4()) }));

  // The rise: rings of a round, lifted by riseAt.
  const round = new THREE.RingGeometry(0.0001, 1, 44, 12);
  round.rotateX(-Math.PI / 2);
  const p = round.getAttribute('position');
  for (let i = 0; i < p.count; i += 1) {
    const x = RISE.x + p.getX(i) * RISE.rx, z = RISE.z + p.getZ(i) * RISE.rz;
    p.setXYZ(i, x, riseAt(x, z) + 0.002, z);
  }
  round.computeVertexNormals();
  const rise = new THREE.Mesh(mergeParts(here([{ geometry: round, color: GRASS }])), paintOf());
  rise.userData.castShadow = false;
  group.add(rise);

  // The lane: a sandy ribbon that lies on the grass, and a paler edge under it.
  const ribbon = (half, lift) => {
    const at = [], n = 80;
    const side = (i) => { const c = LANE.getPointAt(i / n), d = LANE.getTangentAt(i / n), w = half * (1 - 0.25 * (i / n)); return [-1, 1].map((k) => [c.x - d.z * w * k, c.z + d.x * w * k]); };
    for (let i = 0; i < n; i += 1) {
      const [a, b] = side(i), [c, d] = side(i + 1);
      for (const [x, z] of [a, c, b, b, c, d]) at.push(x, riseAt(x, z) + lift, z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    return g;
  };
  const lane = new THREE.Mesh(mergeParts(here([{ geometry: ribbon(0.18, 0.011), color: '#d8b57c' }, { geometry: ribbon(0.15, 0.017), color: '#f7dfad' }])), paintOf());
  lane.userData.castShadow = false;
  group.add(lane);

  // The house.
  const house = new THREE.Group();
  house.position.set(0, riseAt(HOUSE.x, HOUSE.z) - 0.02, 0);
  house.rotation.y = HOUSE.turn;
  const W = 0.98, H = 0.96, D = 0.6, up = 0.52;
  const gable = new THREE.Shape([[-W / 2, 0], [W / 2, 0], [W / 2, H], [0, H + up], [-W / 2, H]].map(([x, y]) => new THREE.Vector2(x, y)));
  const slope = Math.hypot(W / 2 + 0.1, up + 0.1), tilt = Math.atan2(up, W / 2);
  house.add(solid([
    { geometry: new THREE.ExtrudeGeometry(gable, { depth: D, bevelEnabled: false }), matrix: place(0, 0, -D / 2), color: '#fff0d2', shade: [0.92, 1.02] },
    ...[-1, 1].map((k) => ({ geometry: new THREE.BoxGeometry(slope, 0.07, D + 0.2), matrix: place(k * (W / 4 + 0.03), H + up / 2 + 0.02, 0, { rz: -k * tilt }), color: '#e4573f', shade: [0.9, 1.05] })),
    { geometry: new THREE.BoxGeometry(0.13, 0.36, 0.13), matrix: place(0.27, H + up * 0.82, -0.08), color: '#c98a5a' },
    { geometry: new THREE.BoxGeometry(0.17, 0.05, 0.17), matrix: place(0.27, H + up * 0.82 + 0.19, -0.08), color: '#a86a40' },
    // The door frame, the dark doorway, and a round window over it.
    { geometry: new THREE.BoxGeometry(0.5, 0.92, 0.05), matrix: place(-0.13, 0.46, D / 2), color: '#c98a5a' },
    { geometry: new THREE.BoxGeometry(0.4, 0.86, 0.06), matrix: place(-0.13, 0.43, D / 2 + 0.003), color: '#6b4030' },
    { geometry: new THREE.CylinderGeometry(0.125, 0.125, 0.05, 24), matrix: place(0, H + 0.14, D / 2, { rx: Math.PI / 2 }), color: '#c98a5a' },
    { geometry: new THREE.BoxGeometry(0.27, 0.3, 0.05), matrix: place(0.31, 0.6, D / 2), color: '#c98a5a' },
  ], paintOf()));
  const glass = paintOf({ emissive: '#ffcf5a', emissiveIntensity: 0.35 });
  house.add(solid([
    { geometry: new THREE.CylinderGeometry(0.092, 0.092, 0.06, 24), matrix: place(0, H + 0.14, D / 2, { rx: Math.PI / 2 }), color: '#ffe08a' },
    { geometry: new THREE.BoxGeometry(0.2, 0.23, 0.06), matrix: place(0.31, 0.6, D / 2), color: '#ffe08a' },
  ], glass, false));
  // The door itself, open against the wall on its left.
  const door = new THREE.Group();
  door.position.set(-0.33, 0, D / 2 + 0.03);
  door.add(solid([
    { geometry: new THREE.BoxGeometry(0.38, 0.84, 0.035), matrix: place(-0.19, 0.42, 0), color: '#3f9fd6', shade: [0.92, 1.04] },
    ball(0.022, -0.33, 0.42, 0.03, '#f7c531'),
  ], paintOf()));
  door.rotation.y = 0.85;
  house.add(door);
  group.add(house);
  group.userData = { house, glass };
  return group;
}

/* ------------------------------------------------------------- the words -- */

/** One character of the outlines as flat shapes, `pen` along the row, in em, and how wide it is. Marks the file lacks are made here. */
function shapesOf(font, char, pen) {
  const path = new THREE.ShapePath(), k = 1 / font.unitsPerEm;
  const dot = (x, y, r) => { path.moveTo(x + r, y); for (let i = 1; i <= 16; i += 1) path.lineTo(x + r * Math.cos((-i / 16) * TAU), y + r * Math.sin((-i / 16) * TAU)); };
  if (char === '.') { dot(pen + 0.12, 0.06, 0.068); return [path.toShapes(false), 0.26]; }
  if (char === '!') {
    dot(pen + 0.13, 0.06, 0.068);
    path.moveTo(pen + 0.065, 0.72); path.lineTo(pen + 0.195, 0.72); path.lineTo(pen + 0.17, 0.21); path.lineTo(pen + 0.09, 0.21); path.lineTo(pen + 0.065, 0.72);
    return [path.toShapes(false), 0.29];
  }
  if (char === '?') {
    // A hook drawn as a band round an arc, a short stem, and a dot.
    dot(pen + 0.22, 0.06, 0.068);
    const cx = pen + 0.215, cy = 0.525, out = 0.2, inn = 0.085, from = Math.PI * 0.93, to = -Math.PI * 0.36, n = 20;
    const spot = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    const shape = [];
    for (let i = 0; i <= n; i += 1) shape.push(spot(out, from + (to - from) * (i / n)));
    shape.push([pen + 0.275, 0.3], [pen + 0.275, 0.205], [pen + 0.165, 0.205], [pen + 0.165, 0.335]);
    for (let i = n; i >= 0; i -= 1) shape.push(spot(inn, from + (to - from) * (i / n)));
    path.moveTo(...shape[0]); shape.slice(1).forEach((s) => path.lineTo(...s)); path.lineTo(...shape[0]);
    return [path.toShapes(false), 0.47];
  }
  const glyph = font.glyphs[char === ',' ? "'" : char]; // a comma is an apostrophe let down to the line
  if (!glyph) return [[], 0.26];
  const x = (v) => v * k + pen, y = (v) => -v * k - (char === ',' ? 0.58 : 0);
  for (const c of glyph.commands) {
    if (c[0] === 'M') path.moveTo(x(c[1]), y(c[2]));
    else if (c[0] === 'L') path.lineTo(x(c[1]), y(c[2]));
    else if (c[0] === 'Q') path.quadraticCurveTo(x(c[1]), y(c[2]), x(c[3]), y(c[4]));
    else if (c[0] === 'C') path.bezierCurveTo(x(c[1]), y(c[2]), x(c[3]), y(c[4]), x(c[5]), y(c[6]));
  }
  return [path.toShapes(false), glyph.advance * k + 0.025];
}

/** Solid writing: rows one under the other, each centred; what stands between two * is in `key`, the rest in `ink`. */
export function writing(font, rows, { tall, row, ink, key, depth = 0.07 }) {
  const em = tall / 0.714, parts = [];
  let widest = 0;
  rows.forEach((text, n) => {
    let pen = 0, color = ink;
    const here = [];
    for (const char of text) {
      if (char === '*') { color = color === ink ? key : ink; continue; }
      const [shapes, wide] = shapesOf(font, char, pen);
      if (shapes.length) here.push([shapes, color]);
      pen += wide;
    }
    widest = Math.max(widest, pen * em);
    for (const [shapes, dye] of here) {
      parts.push({
        geometry: new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 1, curveSegments: 6 }),
        matrix: new THREE.Matrix4().makeScale(em, em, em).multiply(new THREE.Matrix4().makeTranslation(-pen / 2, -(n * row) / em, 0)),
        color: dye,
      });
    }
  });
  const g = mergeParts(parts), way = g.getAttribute('normal'), dye = g.getAttribute('color');
  for (let i = 0; i < way.count; i += 1) if (way.getZ(i) < 0.5) dye.setXYZ(i, dye.getX(i) * 0.5, dye.getY(i) * 0.5, dye.getZ(i) * 0.5);
  const mesh = quiet(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false })));
  mesh.userData.wide = widest;
  return mesh;
}

/** The browser's own Devanagari, from the app's own font file. */
let face = null;
const devanagari = () => (face ??= new FontFace('BaaDevanagari', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); return f; }));

/** A Hindi word on a clear picture, `tall` metres from the top line to the foot of the letters. The mesh is given at once; the word comes when the font has. */
export function hindiWord(text, color, tall) {
  const canvas = document.createElement('canvas');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, fog: false, toneMapped: false })));
  mesh.renderOrder = 4;
  const size = 150;
  const draw = () => {
    const c = canvas.getContext('2d'), font = `${size}px BaaDevanagari, sans-serif`;
    c.font = font;
    const wide = Math.ceil(c.measureText(text).width) + size, high = size * 2;
    canvas.width = wide; canvas.height = high;
    c.font = font; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillStyle = color; c.strokeStyle = color; c.lineWidth = size * 0.028; c.lineJoin = 'round';
    c.fillText(text, wide / 2, size * 1.3); c.strokeText(text, wide / 2, size * 1.3);
    texture.dispose();
    texture.needsUpdate = true;
    const k = tall / (size * 0.64);
    mesh.scale.set(wide * k, high * k, 1);
  };
  devanagari().then(draw, draw);
  return mesh;
}
