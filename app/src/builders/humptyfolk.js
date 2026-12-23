/**
 * The people and animals of the rhyme "Humpty Dumpty" (humptyplay.js moves
 * them), all in one soft toy style: round bodies, plain colours, big kind eyes.
 *
 *   humptyEgg    Humpty Dumpty: a cream egg with a face, arms, legs, a bow tie,
 *                one crack line that can be shown, and a bandage that winds on
 *   toyPerson    a king's man (coat, tall hat) or a child (dress or shirt)
 *   toyHorse     a king's horse, seen from the side, facing +x
 *   toyBunny     a small rabbit
 *
 * A face is laid on the skin of whatever it belongs to: every patch asks the
 * body how far forward its skin is there, so an eye or a mouth curves with it.
 * The mouth is one shape bent by three numbers (wide, curve, open), so a smile
 * can droop into a wobbling lip without a jump.
 *
 * Registers nothing; humptyplay.js imports it.
 */

import { mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2;
export const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
export const mix = (a, b, k) => a + (b - a) * k;

/** One mesh of plain colours, lit by the land's lamps, kept as bright as they are named. */
let toy = null;
export function solid(parts, shadow = true) {
  toy ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(mergeParts(parts), toy);
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}

const ball = (r, x, y, z, color, more = {}) => {
  const { seg = 18, shade, ...squash } = more;
  return { geometry: new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), matrix: place(x, y, z, squash), color, ...(shade ? { shade } : {}) };
};
const pill = (r, long, x, y, z, color, turn = {}) => ({ geometry: new THREE.CapsuleGeometry(r, long, 4, 12), matrix: place(x, y, z, turn), color });

/* ------------------------------------------------------------------ faces */

const skins = new Map();
/** A plain colour that lies just over a skin. */
function paint(color) {
  if (!skins.has(color)) skins.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.6, side: THREE.DoubleSide, toneMapped: false }));
  return skins.get(color);
}
const flat = (geometry, color) => {
  const m = new THREE.Mesh(geometry, paint(color));
  m.userData.castShadow = false; m.userData.receiveShadow = false;
  return m;
};

/** A filled round-ish patch lying on a skin: `edge(a)` gives its outline about (cx, cy). */
function patch(skin, cx, cy, edge, proud, color, rings = 4, around = 28) {
  const P = [], I = [];
  P.push(cx, cy, skin(cx, cy) + proud);
  for (let r = 1; r <= rings; r += 1) for (let i = 0; i < around; i += 1) {
    const [x, y] = edge((i / around) * TAU);
    const px = cx + (x * r) / rings, py = cy + (y * r) / rings;
    P.push(px, py, skin(px, py) + proud);
  }
  const at = (r, i) => 1 + (r - 1) * around + (i % around);
  for (let i = 0; i < around; i += 1) {
    I.push(0, at(1, i), at(1, i + 1));
    for (let r = 1; r < rings; r += 1) I.push(at(r, i), at(r + 1, i), at(r + 1, i + 1), at(r, i), at(r + 1, i + 1), at(r, i + 1));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return flat(g, color);
}
const oval = (w, h) => (a) => [w * Math.cos(a), h * Math.sin(a)];

/** A line lying on a skin through `points`, `width` across. */
function stroke(skin, points, width, proud, color) {
  const n = points.length, P = [], I = [];
  points.forEach(([x, y], i) => {
    const [ax, ay] = points[Math.max(0, i - 1)], [bx, by] = points[Math.min(n - 1, i + 1)];
    const long = Math.hypot(bx - ax, by - ay) || 1;
    const nx = -(by - ay) / long, ny = (bx - ax) / long;
    const w = (typeof width === 'function' ? width(i / (n - 1)) : width) / 2;
    for (const s of [-1, 1]) { const px = x + s * nx * w, py = y + s * ny * w; P.push(px, py, skin(px, py) + proud); }
    if (i) I.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return flat(g, color);
}

const MOUTH_ACROSS = 20;
/** The mouth: a dark strip and a tongue, both bent anew whenever its three numbers change. */
function mouth(skin, cy, proud) {
  const strip = (color) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((MOUTH_ACROSS + 1) * 9), 3));
    const I = [];
    for (let i = 0; i < MOUTH_ACROSS; i += 1) for (let r = 0; r < 2; r += 1) { const a = i * 3 + r; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
    g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, fog: false, toneMapped: false }));
    m.userData.castShadow = false; m.userData.receiveShadow = false; m.frustumCulled = false;
    return m;
  };
  const group = new THREE.Group(), dark = strip('#6b1d1a'), tongue = strip('#f0707c');
  group.add(dark, tongue);
  let was = '';
  /** `wide` half its width; `curve` up at the corners (a smile) or down; `open` how far the lower lip drops. */
  group.userData.set = (wide, curve, open, line) => {
    const key = `${wide.toFixed(4)} ${curve.toFixed(4)} ${open.toFixed(4)}`;
    if (key === was) return;
    was = key;
    const D = dark.geometry.getAttribute('position'), T = tongue.geometry.getAttribute('position');
    for (let i = 0; i <= MOUTH_ACROSS; i += 1) {
      const u = (i / MOUTH_ACROSS) * 2 - 1, round = Math.sqrt(Math.max(0, 1 - u * u));
      const x = wide * u, top = cy + curve * (u * u - 0.5) + (line / 2) * round;
      const low = top - line * Math.min(1, round * 2.2) - open * round;
      const put = (at, row, y, out) => at.setXYZ(i * 3 + row, x, y, skin(x, y) + out);
      for (let r = 0; r < 3; r += 1) put(D, r, mix(top, low, r / 2), proud);
      const tip = Math.max(low + line * 0.3, Math.min(top - line * 0.6, low + open * 0.42 * round));
      for (let r = 0; r < 3; r += 1) T.setXYZ(i * 3 + r, x * 0.72, mix(tip, low + line * 0.3, r / 2), skin(x * 0.72, tip) + proud * 1.35);
    }
    D.needsUpdate = true; T.needsUpdate = true;
    tongue.visible = open > line * 1.2;
  };
  return group;
}

/**
 * A whole face on `skin(x, y)`. Sizes in metres: `eye` the half-height of an
 * eye, `apart` how far each is from the middle, `y` their height.
 */
function face(skin, { eye, apart, y, mouthY, cheekX, cheekY, wide, brow = false, ink = '#2b1a12' }) {
  const group = new THREE.Group(), proud = eye * 0.1;
  const eyes = [-1, 1].map((s) => {
    const one = new THREE.Group(), x = s * apart;
    const open = new THREE.Group();
    open.add(patch(skin, x, y, oval(eye * 0.9, eye * 1.08), proud, '#ffffff'));
    const pupil = new THREE.Group();
    pupil.add(patch(skin, x, y, oval(eye * 0.56, eye * 0.68), proud * 1.9, ink));
    pupil.add(patch(skin, x + eye * 0.2, y + eye * 0.27, oval(eye * 0.2, eye * 0.2), proud * 2.8, '#ffffff', 2, 14));
    pupil.add(patch(skin, x - eye * 0.2, y - eye * 0.3, oval(eye * 0.09, eye * 0.09), proud * 2.8, '#ffffff', 2, 10));
    open.add(pupil);
    const arc = (up) => stroke(skin, Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (i / 12); return [x + eye * 0.85 * Math.cos(a), y + up * (eye * 0.62 * Math.sin(a) - eye * 0.25)]; }), eye * 0.24, proud * 1.6, ink);
    const glad = arc(1), shut = arc(-1);
    one.add(open, glad, shut);
    group.add(one);
    return { x, open, pupil, glad, shut };
  });
  const lips = mouth(skin, mouthY, proud * 1.3);
  group.add(lips);
  for (const s of [-1, 1]) group.add(patch(skin, s * cheekX, cheekY, oval(eye * 0.62, eye * 0.46), proud * 0.7, '#ff9d92', 3, 20));
  const brows = brow ? [-1, 1].map((s) => {
    const b = new THREE.Group(), line = stroke((px, py) => skin(px + s * apart, py + y + eye * 1.6) + 0, [-1, -0.5, 0, 0.5, 1].map((u) => [u * eye * 0.72, eye * 0.16 * (1 - u * u)]), eye * 0.24, proud * 2, '#8a5a3c');
    b.position.set(s * apart, y + eye * 1.6, 0);
    b.add(line);
    group.add(b);
    return b;
  }) : [];
  const f = { group, eyes, brows, brow0: y + eye * 1.6 };
  /**
   * `eyes`: open, glad, shut. `side`, `up` where they look. `smile` −1…1,
   * `open` 0…1, `wideness` of the mouth. `worry` 0…1 tips the brows up in the middle.
   */
  f.set = ({ eyes: how = 'open', side = 0, up = 0, smile = 1, open = 0, wideness = 1, worry = 0, lift = 0 } = {}) => {
    eyes.forEach((e) => {
      e.open.visible = how === 'open'; e.glad.visible = how === 'glad'; e.shut.visible = how === 'shut';
      // The dark middle slides over the skin, not through it.
      const dx = side * eye * 0.27, dy = up * eye * 0.3;
      e.pupil.position.set(dx, dy, Math.max(skin(e.x + dx, y + dy) - skin(e.x, y), -proud) + proud * 1.6 * Math.min(1, Math.hypot(side, up)));
    });
    lips.userData.set(wide * wideness, wide * 0.62 * smile, wide * 0.95 * open, wide * 0.17);
    brows.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * 0.42 * worry; b.position.y = f.brow0 + eye * (0.3 * lift + 0.12 * worry); });
  };
  f.set();
  return f;
}

/* ------------------------------------------------------------------- arms */

const DOWN = new THREE.Vector3(0, -1, 0);
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = new THREE.Vector3(), euler = new THREE.Euler();

/** An arm that hangs from `at`, `long` to the middle of its hand. */
function arm(at, long, thick, sleeve, hand, handSize = 1.55) {
  const shoulder = new THREE.Group();
  shoulder.position.set(...at);
  shoulder.add(solid([
    pill(thick, long - thick * 2, 0, -long / 2 + thick * 0.4, 0, sleeve),
    ball(thick * handSize, 0, -long, 0, hand, { seg: 14 }),
    ball(thick * 0.62, thick * 0.9, -long * 0.96, thick * 0.9, hand, { seg: 10 }),
  ]));
  shoulder.userData.long = long;
  shoulder.userData.side = Math.sign(at[0]) || 1;
  return shoulder;
}
/** Hold an arm `out` from its side and `fwd` to the front, in radians (0, 0 hangs down). */
export function hold(a, out, fwd = 0) {
  a.quaternion.setFromEuler(euler.set(-fwd, 0, a.userData.side * out, 'XYZ'));
  a.scale.set(1, 1, 1);
}
/** Bring the hand towards a place given in the frame of `root`; `k` 0…1 from how it is held to touching. */
export function reach(a, root, place3, k = 1) {
  if (k <= 0) return;
  const parent = a.parent;
  root.updateWorldMatrix(true, false);
  parent.updateWorldMatrix(true, false);
  va.set(...place3);
  root.localToWorld(va);
  parent.worldToLocal(va);
  va.sub(a.position);
  const far = va.length() || 0.001;
  qa.copy(a.quaternion);
  qb.setFromUnitVectors(DOWN, va.divideScalar(far));
  a.quaternion.slerpQuaternions(qa, qb, k);
  a.scale.y = mix(a.scale.y, Math.min(1.7, Math.max(0.65, far / a.userData.long)), k);
}

/* ----------------------------------------------------------------- Humpty */

const EGG = { r: 0.475, h: 0.6 };
const SHELL = '#f8e3cb';
/** The egg's half-width at height `y` (0 is its middle): wider below, narrower above. */
const girth = (y) => { const c = Math.max(-1, Math.min(1, y / EGG.h)); return EGG.r * Math.sqrt(1 - c * c) * (1 - 0.17 * c); };
const shell = (x, y) => { const r = girth(y); return Math.sqrt(Math.max(0, r * r - x * x)); };

/** Humpty's sizes: the middle of the egg above the ground when he stands, and when he sits. */
export const HUMPTY = { stand: 0.85, sit: 0.565, tall: 0.85 + EGG.h };

export function humptyEgg() {
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);

  const outline = [];
  for (let i = 0; i <= 40; i += 1) { const y = -EGG.h * Math.cos((i / 40) * Math.PI); outline.push(new THREE.Vector2(Math.max(0, girth(y)), y)); }
  const egg = new THREE.Mesh(new THREE.LatheGeometry(outline, 56), new THREE.MeshStandardMaterial({ color: SHELL, roughness: 0.42, toneMapped: false }));
  egg.userData.castShadow = true; egg.userData.receiveShadow = false;
  body.add(egg);

  const f = face(shell, { eye: 0.098, apart: 0.142, y: 0.12, mouthY: -0.1, cheekX: 0.275, cheekY: -0.035, wide: 0.135, brow: true });
  body.add(f.group);

  // The bow tie, under his chin.
  const tieY = -0.315, tieZ = shell(0, tieY);
  const loop = (s) => ({ geometry: new THREE.ConeGeometry(0.088, 0.17, 18), matrix: place(s * 0.088, tieY, tieZ + 0.035, { rz: s * Math.PI / 2, sz: 0.5 }), color: '#e8372c' });
  body.add(solid([loop(1), loop(-1), ball(0.04, 0, tieY, tieZ + 0.055, '#ffc928'),
    ...[-1, 1].flatMap((s) => [[0.09, 0.022], [0.125, -0.03], [0.14, 0.036]].map(([x, y]) => ball(0.012, s * x, tieY + y, tieZ + 0.035 + 0.036, '#fff3c4', { seg: 8 })))]));

  const arms = [-1, 1].map((s) => { const a = arm([s * 0.435, -0.1, 0.06], 0.36, 0.045, '#2f7be0', '#f8e3cb'); body.add(a); return a; });

  // Legs: a hip and a knee each, a red shoe.
  const legs = [-1, 1].map((s) => {
    const hip = new THREE.Group(), knee = new THREE.Group();
    hip.position.set(s * 0.17, -0.5, 0.08);
    hip.add(solid([pill(0.05, 0.1, 0, -0.07, 0, '#2f7be0')]));
    knee.position.y = -0.15;
    knee.add(solid([
      pill(0.048, 0.08, 0, -0.05, 0, '#2f7be0'),
      ball(0.092, 0, -0.145, 0.045, '#e8372c', { sy: 0.66, sz: 1.42 }),
      { geometry: new THREE.TorusGeometry(0.05, 0.016, 6, 16), matrix: place(0, -0.088, 0, { rx: Math.PI / 2 }), color: '#ffffff' },
    ]));
    hip.add(knee);
    body.add(hip);
    return { hip, knee };
  });

  // The crack: one zigzag line high on his left, clear of his eye, and two small branches.
  const crackLine = [[0.05, 0.545], [0.135, 0.475], [0.075, 0.415], [0.215, 0.365], [0.185, 0.3], [0.305, 0.235], [0.262, 0.17], [0.35, 0.1], [0.325, 0.045]];
  const crack = new THREE.Group();
  const line = (scale) => {
    const g = new THREE.Group();
    g.add(stroke(shell, crackLine, (u) => scale * (0.04 * Math.sin(Math.PI * Math.min(1, 0.18 + u * 0.8)) + 0.006), 0.006, '#5f3020'));
    g.add(stroke(shell, [[0.215, 0.365], [0.275, 0.375], [0.3, 0.345]], (u) => scale * 0.024 * (1.05 - u), 0.006, '#5f3020'));
    g.add(stroke(shell, [[0.262, 0.17], [0.215, 0.195]], (u) => scale * 0.022 * (1.05 - u), 0.006, '#5f3020'));
    return g;
  };
  const wideCrack = line(1.25), thinCrack = line(0.28);
  crack.add(wideCrack, thinCrack);
  crack.visible = false;
  body.add(crack);

  // The bandage: a ribbon that goes round and round over the crack, let out from its beginning.
  const TURNS = 3, STEPS = 60, wind = [];
  const P = [], I = [], C = [];
  const white = new THREE.Color('#f3f7fd'), edge = new THREE.Color('#7f95b3');
  const total = TURNS * STEPS, START = 0.62;
  for (let i = 0; i <= total; i += 1) {
    const a = START + (i / STEPS) * TAU, turn = i / STEPS;
    const mid = 0.32 - 0.085 * Math.sin(a) + 0.035 * Math.cos(a) + (turn - 1.5) * 0.05;
    [-0.084, -0.074, 0.074, 0.084].forEach((d, k) => {
      const y = mid + d, r = girth(y) + 0.012 + turn * 0.004;
      P.push(r * Math.sin(a), y, r * Math.cos(a));
      const c = k === 0 || k === 3 ? edge : white;
      C.push(c.r, c.g, c.b);
    });
    wind.push([a, mid]);
    if (i) for (let k = 0; k < 3; k += 1) { const p = (i - 1) * 4 + k, q = i * 4 + k; I.push(p, q, p + 1, p + 1, q, q + 1); }
  }
  const ribbonShape = new THREE.BufferGeometry();
  ribbonShape.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  ribbonShape.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  ribbonShape.setIndex(I);
  ribbonShape.computeVertexNormals();
  const ribbon = new THREE.Mesh(ribbonShape, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, toneMapped: false }));
  ribbon.userData.castShadow = false; ribbon.userData.receiveShadow = false; ribbon.frustumCulled = false;
  body.add(ribbon);
  // The bow it is tied with.
  const bow = new THREE.Group();
  const bowAt = [Math.sin(START) * girth(0.29), 0.29, Math.cos(START) * girth(0.29)];
  bow.position.set(...bowAt);
  bow.rotation.set(-0.25, START, 0);
  bow.add(solid([
    ...[-1, 1].flatMap((s) => [
      { geometry: new THREE.TorusGeometry(0.05, 0.02, 8, 20), matrix: place(s * 0.068, 0.018, 0.045, { rz: s * 0.35, sy: 0.72, sx: 1.12 }), color: '#ffffff' },
      { geometry: new THREE.BoxGeometry(0.034, 0.1, 0.012), matrix: place(s * 0.035, -0.06, 0.04, { rz: s * 0.4 }), color: '#f4f7fb' },
    ]),
    ball(0.028, 0, 0.008, 0.05, '#dfe6f0', { seg: 12 }),
  ], false));
  body.add(bow);

  const who = { group, body, face: f, arms, legs, crack };
  /** 0 no crack to be seen, 1 the crack, less than 1 pressed nearly shut. */
  who.cracked = (k) => { crack.visible = k > 0; wideCrack.visible = k > 0.5; thinCrack.visible = k <= 0.5; };
  /** How much of the bandage is on (0…1), and whether its bow is tied (0…1). */
  who.bandage = (k, tied = 0) => {
    const steps = Math.round(clamp01(k) * total);
    ribbon.visible = steps > 0;
    ribbonShape.setDrawRange(0, steps * 18);
    f.brows.forEach((b) => { b.visible = k < 0.3; }); // the bandage lies over them
    bow.visible = tied > 0.01;
    bow.scale.setScalar(Math.max(0.01, tied * 1.45));
  };
  /** Where the loose end of the bandage is when `k` of it is on, in the egg's own frame. */
  who.looseEnd = (k) => { const [a, y] = wind[Math.round(clamp01(k) * total)]; const r = girth(y) + 0.09; return [r * Math.sin(a), y, r * Math.cos(a)]; };
  who.cracked(0); who.bandage(0);
  return who;
}

/** A roll of bandage. */
export function bandageRoll() {
  return solid([
    { geometry: new THREE.CylinderGeometry(0.062, 0.062, 0.13, 22), matrix: place(0, 0, 0), color: '#ffffff' },
    { geometry: new THREE.TorusGeometry(0.04, 0.006, 6, 20), matrix: place(0, 0.066, 0, { rx: Math.PI / 2 }), color: '#b9c6d8' },
    { geometry: new THREE.TorusGeometry(0.02, 0.006, 6, 16), matrix: place(0, 0.066, 0, { rx: Math.PI / 2 }), color: '#b9c6d8' },
    { geometry: new THREE.TorusGeometry(0.062, 0.004, 6, 24), matrix: place(0, 0.05, 0, { rx: Math.PI / 2 }), color: '#c9d4e2' },
    { geometry: new THREE.TorusGeometry(0.062, 0.004, 6, 24), matrix: place(0, -0.05, 0, { rx: Math.PI / 2 }), color: '#c9d4e2' },
  ]);
}

/* ----------------------------------------------------------------- people */

/**
 * A toy person about 0.98 m tall without a hat, feet at the group's place,
 * facing +z. `kind`: soldier, girl, boy.
 */
export function toyPerson(kind, { skin = '#c98a5c', coat = '#17954a', trousers = '#ffffff', shoes = '#2a2430', hair = '#2a1a14', trim = '#ffd23c', size = 1 } = {}) {
  const group = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  group.scale.setScalar(size);
  group.add(body);
  const HIP = 0.27, NECK = 0.6, R = 0.19;
  const dress = kind === 'girl', soldier = kind === 'soldier';

  const outline = (dress ? [[0, 0.19], [0.225, 0.19], [0.235, 0.215], [0.16, 0.42], [0.125, 0.56], [0.07, 0.62], [0, 0.63]] : [[0, 0.2], [0.13, 0.2], [0.158, 0.235], [0.15, 0.36], [0.14, 0.5], [0.115, 0.585], [0.06, 0.625], [0, 0.63]]).map(([x, y]) => new THREE.Vector2(x, y));
  const parts = [{ geometry: new THREE.LatheGeometry(outline, 30), matrix: place(0, 0, 0, { sz: 0.86 }), color: coat, shade: [0.88, 1.06] }];
  if (soldier) {
    parts.push({ geometry: new THREE.CylinderGeometry(0.157, 0.16, 0.045, 30), matrix: place(0, 0.345, 0, { sz: 0.87 }), color: '#ffffff' });
    parts.push(ball(0.028, 0, 0.345, 0.137, trim, { sz: 0.5, seg: 12 }));
    for (const s of [-1, 1]) {
      for (const y of [0.42, 0.485, 0.55]) parts.push(ball(0.018, s * 0.05, y, 0.121 - (y - 0.42) * 0.12, trim, { seg: 10 }));
      parts.push(ball(0.062, s * 0.135, 0.585, 0, trim, { sy: 0.5, seg: 14 }));
    }
    parts.push({ geometry: new THREE.TorusGeometry(0.066, 0.022, 8, 22), matrix: place(0, 0.61, 0, { rx: Math.PI / 2 }), color: trim });
  } else {
    parts.push(ball(0.05, 0, 0.625, 0.03, '#ffffff', { sx: 1.5, sy: 0.4, seg: 14 }));
    if (dress) parts.push({ geometry: new THREE.TorusGeometry(0.228, 0.016, 8, 34), matrix: place(0, 0.21, 0, { rx: Math.PI / 2, sy: 0.86 }), color: '#ffffff' });
    for (const y of dress ? [0.46, 0.53] : [0.34, 0.42, 0.5]) parts.push(ball(0.016, 0, y, (dress ? 0.138 - (y - 0.46) * 0.35 : 0.127 - (y - 0.34) * 0.08), '#ffffff', { seg: 10 }));
  }
  body.add(solid(parts));

  const arms = [-1, 1].map((s) => { const a = arm([s * 0.15, 0.545, 0], 0.27, 0.042, coat, soldier ? '#ffffff' : skin, 1.3); body.add(a); return a; });
  const legs = [-1, 1].map((s) => {
    const hip = new THREE.Group();
    hip.position.set(s * 0.075, HIP, 0);
    hip.add(solid([
      pill(0.05, 0.13, 0, -0.1, 0, dress ? skin : trousers),
      ...(soldier ? [pill(0.056, 0.06, 0, -0.17, 0, shoes)] : []),
      ball(0.066, 0, -0.232, 0.028, shoes, { sy: 0.56, sz: 1.4, seg: 14 }),
    ]));
    group.add(hip);
    return hip;
  });

  head.position.y = NECK + R * 0.86;
  body.add(head);
  const scalp = [];
  if (kind === 'girl') {
    scalp.push({ geometry: new THREE.SphereGeometry(R * 1.06, 28, 16, 0, TAU, 0, Math.PI * 0.42), matrix: place(0, 0.004, -0.014, { rx: -0.34 }), color: hair });
    scalp.push({ geometry: new THREE.SphereGeometry(R * 1.05, 28, 16, 0, TAU, 0, Math.PI * 0.6), matrix: place(0, 0, -0.012, { rx: -1.25 }), color: hair });
    for (const s of [-1, 1]) scalp.push(ball(0.085, s * 0.215, 0.09, -0.03, hair, { sy: 1.15 }), ball(0.034, s * 0.165, 0.105, 0, '#ff5d8f', { seg: 12 }));
  } else if (kind === 'boy') {
    scalp.push({ geometry: new THREE.SphereGeometry(R * 1.07, 28, 16, 0, TAU, 0, Math.PI * 0.4), matrix: place(0, 0.004, -0.012, { rx: -0.3 }), color: hair });
    scalp.push({ geometry: new THREE.SphereGeometry(R * 1.05, 28, 16, 0, TAU, 0, Math.PI * 0.55), matrix: place(0, 0, -0.012, { rx: -1.3 }), color: hair });
    for (const [x, y, r] of [[-0.09, 0.16, 0.05], [0, 0.185, 0.058], [0.085, 0.165, 0.05]]) scalp.push(ball(r, x, y, 0.075, hair, { seg: 12 }));
  } else {
    // The tall furry hat, a gold badge on it, and a short fringe at the back.
    const hat = [[0, 0], [0.172, 0], [0.19, 0.03], [0.186, 0.15], [0.17, 0.25], [0.12, 0.315], [0.05, 0.337], [0, 0.34]].map(([x, y]) => new THREE.Vector2(x, y));
    scalp.push({ geometry: new THREE.LatheGeometry(hat, 28), matrix: place(0, 0.085, -0.008), color: '#2b2838', shade: [0.85, 1.35] });
    scalp.push(ball(0.042, 0, 0.215, 0.172, trim, { sz: 0.35, seg: 14 }));
    scalp.push({ geometry: new THREE.TorusGeometry(0.183, 0.011, 6, 30), matrix: place(0, 0.105, -0.006, { rx: Math.PI / 2 }), color: trim });
    scalp.push(pill(0.024, 0.08, 0.17, 0.33, 0, '#ffffff', { rz: -0.2 }));
    scalp.push({ geometry: new THREE.SphereGeometry(R * 1.035, 24, 14, 0, TAU, 0, Math.PI * 0.56), matrix: place(0, 0, -0.012, { rx: -1.35 }), color: hair });
  }
  head.add(solid([ball(R, 0, 0, 0, skin, { seg: 30 }), ball(0.034, -R * 0.99, -0.01, 0, skin, { seg: 12 }), ball(0.034, R * 0.99, -0.01, 0, skin, { seg: 12 }), ball(0.02, 0, -0.025, R * 0.99, skin, { seg: 12 }), ...scalp]));
  const skinAt = (x, y) => Math.sqrt(Math.max(0, R * R - x * x - y * y));
  const f = face(skinAt, { eye: 0.043, apart: 0.069, y: 0.018, mouthY: -0.085, cheekX: 0.115, cheekY: -0.055, wide: 0.055, brow: !soldier || true });
  // Under the hat's brim the brows sit lower.
  if (soldier) f.brow0 -= 0.012;
  head.add(f.group);
  return { group, body, head, face: f, arms, legs, size };
}

/* ----------------------------------------------------------------- rabbit */

export function toyBunny() {
  const group = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  group.add(body);
  const FUR = '#c9a27e', SOFT = '#fff2e2';
  body.add(solid([ball(0.15, 0, 0.17, 0, FUR, { sy: 1.1 }), ball(0.11, 0, 0.16, 0.063, SOFT, { sy: 1.15, seg: 16 }), ball(0.05, 0, 0.1, -0.15, SOFT, { seg: 12 }),
    ball(0.062, -0.08, 0.035, 0.06, FUR, { sy: 0.6, sz: 1.6, seg: 14 }), ball(0.062, 0.08, 0.035, 0.06, FUR, { sy: 0.6, sz: 1.6, seg: 14 })]));
  head.position.y = 0.41;
  body.add(head);
  const ears = [-1, 1].map((s) => {
    const ear = new THREE.Group();
    ear.position.set(s * 0.065, 0.11, -0.01);
    ear.add(solid([ball(0.05, 0, 0.13, 0, FUR, { sy: 2.9, sz: 0.6 }), ball(0.03, 0, 0.13, 0.019, '#ffb3b0', { sy: 3.3, sz: 0.5, seg: 14 })]));
    head.add(ear);
    return ear;
  });
  const R = 0.15;
  head.add(solid([ball(R, 0, 0, 0, FUR, { seg: 26 }), ball(0.068, 0, -0.055, 0.092, SOFT, { sx: 1.3, sy: 0.85, seg: 18 }), ball(0.018, 0, -0.022, 0.162, '#ff7f86', { sx: 1.3, seg: 10 })]));
  const muzzle = (x, y) => Math.max(Math.sqrt(Math.max(0, R * R - x * x - y * y)), 0.092 + 0.068 * Math.sqrt(Math.max(0, 1 - (x / 0.088) ** 2 - ((y + 0.055) / 0.058) ** 2)));
  const f = face(muzzle, { eye: 0.035, apart: 0.064, y: 0.032, mouthY: -0.067, cheekX: 0.108, cheekY: -0.03, wide: 0.036 });
  head.add(f.group);
  const arms = [-1, 1].map((s) => { const a = arm([s * 0.115, 0.255, 0.05], 0.16, 0.032, FUR, FUR, 1.25); body.add(a); return a; });
  return { group, body, head, face: f, arms, ears };
}

/* ------------------------------------------------------------------ horse */

/** A toy horse about 1.2 m to its ears, facing +x, its hooves at the group's place. */
export function toyHorse({ coat = '#b9713c', mane = '#5b3222', socks = '#fff1de', cloth = '#7b2fbe', plume = '#e8372c' } = {}) {
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const parts = [
    pill(0.205, 0.36, 0, 0.6, 0, coat, { rz: Math.PI / 2 }),
    ball(0.225, -0.2, 0.615, 0, coat, { seg: 22 }), ball(0.215, 0.2, 0.61, 0, coat, { seg: 22 }),
  ];
  // The saddle cloth: a purple cloth over the back with a gold hem and one gold crown, and a small round saddle.
  const over = (r, from, to, long, x, color) => ({ geometry: new THREE.CylinderGeometry(r, r, long, 30, 1, true, from, to - from), matrix: place(x, 0.605, 0, { rz: Math.PI / 2 }), color });
  const span = 1.95; // half its reach round the body, from the top
  parts.push(over(0.238, -span + Math.PI / 2, span + Math.PI / 2, 0.36, -0.02, cloth));
  parts.push(over(0.242, -span + Math.PI / 2, -span + Math.PI / 2 + 0.17, 0.37, -0.02, '#ffd23c'), over(0.242, span + Math.PI / 2 - 0.17, span + Math.PI / 2, 0.37, -0.02, '#ffd23c'));
  for (const s of [-1, 1]) parts.push(over(0.242, -span + Math.PI / 2, span + Math.PI / 2, 0.028, -0.02 + s * 0.172, '#ffd23c'));
  for (const s of [-1, 1]) {
    const z = s * 0.243;
    parts.push({ geometry: new THREE.BoxGeometry(0.12, 0.03, 0.012), matrix: place(-0.02, 0.565, z), color: '#ffd23c' });
    for (const dx of [-0.045, 0, 0.045]) parts.push({ geometry: new THREE.ConeGeometry(0.022, 0.07, 4), matrix: place(-0.02 + dx, 0.61, z), color: '#ffd23c' }, ball(0.012, -0.02 + dx, 0.65, z, '#ff6b6b', { seg: 8 }));
  }
  parts.push(ball(0.13, -0.02, 0.835, 0, '#8a4a22', { sy: 0.36, sz: 1.05, seg: 18 }));
  body.add(solid(parts));

  const legs = [[0.22, 0.1], [0.22, -0.1], [-0.24, 0.1], [-0.24, -0.1]].map(([x, z]) => {
    const hip = new THREE.Group();
    hip.position.set(x, 0.52, z);
    hip.add(solid([pill(0.066, 0.3, 0, -0.19, 0, coat), pill(0.064, 0.08, 0, -0.37, 0, socks), { geometry: new THREE.CylinderGeometry(0.066, 0.082, 0.075, 16), matrix: place(0.008, -0.482, 0), color: '#4b3428' }]));
    group.add(hip);
    return hip;
  });

  const neck = new THREE.Group();
  neck.position.set(0.27, 0.68, 0);
  const crest = [];
  for (let i = 0; i < 6; i += 1) { const k = i / 5; crest.push(ball(0.075, mix(-0.1, 0.045, k), mix(0.06, 0.44, k), 0, mane, { sx: 0.9, sz: 0.72, seg: 14 })); }
  neck.add(solid([{ geometry: new THREE.CylinderGeometry(0.115, 0.17, 0.42, 20), matrix: place(0.075, 0.17, 0, { rz: -0.42 }), color: coat }, ...crest]));
  body.add(neck);

  // The head looks along +x; `turn` swings its face round to us.
  const head = new THREE.Group();
  head.position.set(0.17, 0.39, 0);
  neck.add(head);
  const R = 0.15;
  // Built facing +z like everybody else, so that one face suits all, then turned to look along +x.
  const skull = new THREE.Group();
  skull.rotation.y = Math.PI / 2;
  head.add(skull);
  skull.add(solid([
    ball(R, 0, 0, 0, coat, { sy: 1.08, seg: 26 }),
    ball(0.112, 0, -0.085, 0.13, socks, { sx: 1.08, sy: 0.88, sz: 1.12, seg: 24 }),
    ...[-1, 1].flatMap((s) => [
      ball(0.014, s * 0.042, -0.045, 0.244, '#6b4a3a', { seg: 8, sy: 1.3 }),
      { geometry: new THREE.ConeGeometry(0.042, 0.13, 12), matrix: place(s * 0.082, 0.19, -0.02, { rz: -s * 0.2, sz: 0.7 }), color: coat },
      { geometry: new THREE.ConeGeometry(0.024, 0.09, 10), matrix: place(s * 0.081, 0.183, 0.0, { rz: -s * 0.2, sz: 0.7 }), color: '#ffb9a8' },
    ]),
    ball(0.055, -0.02, 0.145, 0.075, mane, { sy: 1.1, seg: 12 }), ball(0.05, 0.035, 0.14, 0.085, mane, { sy: 1.2, seg: 12 }), ball(0.06, 0, 0.17, -0.02, mane, { seg: 12 }),
    // The bridle: one gold band over the nose, purple behind the ears.
    { geometry: new THREE.TorusGeometry(0.119, 0.012, 6, 26), matrix: place(0, -0.066, 0.092, { rx: 0.3 }), color: cloth },
  ]));
  const muzzle = (x, y) => Math.max(Math.sqrt(Math.max(0, R * R - x * x - (y / 1.08) ** 2)), 0.13 + 0.125 * Math.sqrt(Math.max(0, 1 - (x / 0.121) ** 2 - ((y + 0.085) / 0.099) ** 2)) - (Math.abs(x) > 0.119 || Math.abs(y + 0.085) > 0.097 ? 9 : 0));
  const f = face(muzzle, { eye: 0.041, apart: 0.078, y: 0.05, mouthY: -0.115, cheekX: 0.118, cheekY: -0.02, wide: 0.055, brow: true });
  skull.add(f.group);
  // The plume, nodding between the ears.
  const feather = new THREE.Group();
  feather.position.set(0, 0.17, 0);
  feather.add(solid([ball(0.028, 0, 0.012, 0, '#ffd23c', { seg: 12 }), ball(0.05, 0, 0.09, 0, plume, { sy: 1.6 }), ball(0.042, 0, 0.125, -0.045, plume, { sy: 1.4 }), ball(0.034, 0, 0.115, -0.085, '#ff7a5c', { sy: 1.2 })]));
  skull.add(feather);

  const tail = new THREE.Group();
  tail.position.set(-0.4, 0.7, 0);
  tail.add(solid([pill(0.055, 0.12, -0.03, -0.05, 0, mane, { rz: -0.6 }), pill(0.072, 0.2, -0.085, -0.22, 0, mane, { rz: -0.15 }), ball(0.05, -0.095, -0.38, 0, mane, { sy: 1.5, seg: 12 })]));
  body.add(tail);
  return { group, body, neck, head, face: f, legs, tail, feather };
}
