/**
 * The things of "Count and match" (ginomilao.js), hand-built in one toy style:
 * cup, saucer, chair, nest on its stump, bone, apple, samosa, number card, and
 * the face that everything here shares. Registers nothing.
 */
import { flatMaterial, mergeParts, place } from './terrain.js';

export const INK = '#3a2414';
export const mix = (a, b, t) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;
export const ball = (r, across = 14, down = 10) => new THREE.SphereGeometry(r, across, down);
export const quiet = (mesh, cast = false, take = false) => { mesh.userData.castShadow = cast; mesh.userData.receiveShadow = take; mesh.castShadow = cast; mesh.receiveShadow = take; return mesh; };
/** One mesh of plain colours. */
export const solid = (parts, cast = true) => quiet(new THREE.Mesh(mergeParts(parts), flatMaterial()), cast);
const lathe = (points, around = 30) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), around);
const plain = [1, 1];

/* ------------------------------------------------------------- the face -- */

/**
 * A face on a rounded front. `r` is its size, `ex`/`ey` where the eyes are,
 * `my` the mouth, `surf(x, y)` how far out the front is there. Eyes: open,
 * happy, shut. Mouths: smile, laugh, oh (a small round "hm?"), none.
 */
export function makeFace({ r, ex, ey, my, surf, cheeks = '#f28a80', mouth = true }) {
  const group = new THREE.Group();
  const f = { group, r };
  const put = (name, parts) => { f[name] = solid(parts.map((p) => ({ shade: plain, ...p })), false); group.add(f[name]); };
  const zE = surf(ex, ey), zM = surf(0, my);
  const two = (make) => [-1, 1].flatMap(make);
  put('whites', two((s) => [{ geometry: ball(r * 0.21, 14, 10), matrix: place(s * ex, ey, zE - r * 0.07, { sz: 0.6, sy: 1.08 }), color: '#ffffff' }]));
  put('middles', two((s) => [
    { geometry: ball(r * 0.14, 12, 10), matrix: place(s * ex * 0.97, ey - r * 0.01, zE + r * 0.025, { sz: 0.55 }), color: '#22140e' },
    { geometry: ball(r * 0.048, 8, 6), matrix: place(s * ex * 0.97 + r * 0.05, ey + r * 0.05, zE + r * 0.09), color: '#ffffff' },
  ]));
  const lid = (up) => two((s) => [{ geometry: new THREE.TorusGeometry(r * 0.14, r * 0.036, 6, 14, Math.PI), matrix: place(s * ex, ey - (up ? r * 0.06 : 0), zE + r * 0.04, up ? {} : { rz: Math.PI, sy: 0.5 }), color: INK }]);
  put('happy', lid(true));
  put('shut', lid(false));
  put('brows', two((s) => [{ geometry: new THREE.CapsuleGeometry(r * 0.028, r * 0.17, 4, 8), matrix: place(s * ex, ey + r * 0.34, surf(ex, ey + r * 0.34) + r * 0.03, { rz: Math.PI / 2 - s * 0.38 }), color: INK }]));
  if (mouth) {
    put('smile', [{ geometry: new THREE.TorusGeometry(r * 0.21, r * 0.038, 6, 20, Math.PI), matrix: place(0, my + r * 0.08, zM + r * 0.02, { rz: Math.PI }), color: '#8a2a1c' }]);
    put('laugh', [
      { geometry: new THREE.CircleGeometry(r * 0.27, 22, Math.PI, Math.PI), matrix: place(0, my + r * 0.09, zM + r * 0.045), color: '#6a1814' },
      { geometry: new THREE.CircleGeometry(r * 0.14, 16, Math.PI, Math.PI), matrix: place(0, my - r * 0.06, zM + r * 0.055, { sy: 0.55 }), color: '#f27a84' },
    ]);
    put('oh', [{ geometry: ball(r * 0.085, 12, 9), matrix: place(r * 0.05, my, zM + r * 0.01, { sz: 0.5, sx: 1.15 }), color: '#7a2418' }]);
  }
  if (cheeks) put('cheeks', two((s) => [{ geometry: ball(r * 0.14, 12, 8), matrix: place(s * ex * 1.7, ey - r * 0.3, surf(ex * 1.7, ey - r * 0.3) - r * 0.015, { sz: 0.3 }), color: cheeks }]));
  look(f);
  return f;
}
/** Show one face. */
export function look(f, eyes = 'open', mouth = 'smile') {
  f.whites.visible = f.middles.visible = eyes === 'open';
  f.happy.visible = eyes === 'happy';
  f.shut.visible = eyes === 'shut';
  f.brows.visible = mouth === 'oh';
  for (const m of ['smile', 'laugh', 'oh']) if (f[m]) f[m].visible = m === mouth;
}
/** Where open eyes look: side 1 is the picture's right, up 1 is up. */
export function gaze(f, side = 0, up = 0) { f.middles.position.set(side * f.r * 0.075, up * f.r * 0.07, 0); }

/** A group whose own `body` moves and squashes, with a face on it. */
function thing(parts, face) {
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  body.add(solid(parts));
  if (face) body.add(face.group);
  return { group, body, face };
}

/* ----------------------------------------------------------- the things -- */

/** A round mug of tea, 0.56 tall, its handle at the picture's right. */
export function makeCup(color) {
  const deep = mix(color, '#000000', 0.18), pale = mix(color, '#ffffff', 0.45);
  const wide = (y) => 0.2 + 0.1 * Math.sin(Math.min(1, Math.max(0, y / 0.4)) * Math.PI / 2);
  const wall = [[0, 0], [0.17, 0], [0.2, 0.012], ...[0.05, 0.1, 0.16, 0.24, 0.34, 0.44, 0.52].map((y) => [wide(y), y]), [0.306, 0.545], [0.298, 0.56], [0.282, 0.556], [0.272, 0.52], [0.265, 0.46]];
  return thing([
    { geometry: lathe(wall), color, shade: [0.84, 1.05] },
    { geometry: new THREE.TorusGeometry(0.301, 0.014, 8, 36), matrix: place(0, 0.546, 0, { rx: Math.PI / 2 }), color: pale, shade: plain },
    { geometry: new THREE.CircleGeometry(0.272, 28), matrix: place(0, 0.505, 0, { rx: -Math.PI / 2 }), color: '#b9743c', shade: plain },
    { geometry: new THREE.TorusGeometry(0.12, 0.036, 10, 22, Math.PI * 1.15), matrix: place(0.285, 0.29, -0.02, { rz: -Math.PI * 0.575, sy: 1.1 }), color: deep },
  ], makeFace({ r: 0.27, ex: 0.1, ey: 0.32, my: 0.2, surf: (x, y) => Math.sqrt(Math.max(0.0001, wide(y) ** 2 - x * x)) }));
}

/** A saucer in its cup's colour, 0.76 wide. A face looks up out of it. */
export function makeSaucer(color) {
  const s = thing([
    { geometry: lathe([[0, 0], [0.2, 0], [0.22, 0.012], [0.3, 0.03], [0.375, 0.066], [0.382, 0.078], [0.37, 0.086], [0.29, 0.054], [0.2, 0.032], [0, 0.03]], 40), color: mix(color, '#ffffff', 0.12), shade: [0.93, 1.02] },
    { geometry: new THREE.TorusGeometry(0.366, 0.021, 8, 44), matrix: place(0, 0.078, 0, { rx: Math.PI / 2 }), color, shade: plain },
    { geometry: new THREE.TorusGeometry(0.225, 0.007, 6, 40), matrix: place(0, 0.036, 0, { rx: Math.PI / 2 }), color, shade: plain },
  ]);
  const face = makeFace({ r: 0.32, ex: 0.115, ey: 0.05, my: -0.09, surf: () => 0.034 });
  face.group.rotation.x = -Math.PI / 2;
  s.body.add(face.group);
  s.face = face;
  return s;
}

/** A small wooden chair, its seat 0.34 up, its back behind. */
export const SEAT = 0.34;
export function makeChair(color) {
  const deep = mix(color, '#000000', 0.2);
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const leg = (x, z, h, y = h / 2) => ({ geometry: new THREE.CylinderGeometry(0.026, 0.022, h, 10), matrix: place(x, y, z), color: deep });
  const back = new THREE.Shape();
  const w = 0.27, h = 0.3, c = 0.1;
  back.moveTo(-w, 0); back.lineTo(w, 0); back.lineTo(w, h - c); back.absarc(w - c, h - c, c, 0, Math.PI / 2); back.lineTo(-w + c, h); back.absarc(-w + c, h - c, c, Math.PI / 2, Math.PI); back.lineTo(-w, 0);
  return thing([
    leg(-0.22, 0.16, SEAT), leg(0.22, 0.16, SEAT), leg(-0.22, -0.16, SEAT), leg(0.22, -0.16, SEAT),
    { geometry: box(0.54, 0.05, 0.42), matrix: place(0, SEAT - 0.025, 0), color },
    { geometry: new THREE.CylinderGeometry(0.025, 0.025, 0.54, 10), matrix: place(0, SEAT - 0.025, 0.21, { rz: Math.PI / 2 }), color },
    { geometry: box(0.44, 0.03, 0.02), matrix: place(0, 0.15, 0.16), color: deep },
    leg(-0.22, -0.19, 0.3, SEAT + 0.13), leg(0.22, -0.19, 0.3, SEAT + 0.13),
    { geometry: new THREE.ExtrudeGeometry(back, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 8 }), matrix: place(0, SEAT + 0.17, -0.21), color, shade: [0.9, 1.05] },
  ]);
}

/** A woven nest on a short stump with two leaves. A bird sits at NEST_SEAT. */
export const NEST_SEAT = 0.36;
export function makeNest() {
  const parts = [
    { geometry: lathe([[0.17, 0], [0.12, 0.05], [0.095, 0.14], [0.11, 0.24], [0, 0.24]], 16), color: '#8a5a34', shade: [0.8, 1.05] },
    { geometry: lathe([[0, 0.22], [0.2, 0.23], [0.31, 0.3], [0.355, 0.4], [0.34, 0.445], [0.29, 0.44], [0.25, 0.36], [0, 0.31]], 28), color: '#b98447', shade: [0.72, 1.06] },
    ...[[-0.17, 0.13, 0.6], [0.16, 0.1, -0.7]].map(([x, y, rz]) => ({ geometry: ball(0.075, 12, 8), matrix: place(x, y, 0.04, { rz, sx: 0.55, sy: 1.35, sz: 0.3 }), color: '#54b25c' })),
  ];
  // Straws wound round it, each at its own small slant.
  const tones = ['#d9ab63', '#a06c36', '#e6c07c', '#c08d4b'];
  for (let i = 0; i < 11; i += 1) {
    const k = i / 10, y = 0.27 + k * 0.165;
    const r = 0.27 + 0.085 * Math.sin(Math.min(1, k * 1.5) * Math.PI / 2);
    parts.push({ geometry: new THREE.TorusGeometry(r, 0.0165, 6, 34), matrix: place(0, y, 0, { rx: Math.PI / 2 + 0.07 * Math.sin(i * 2.3), ry: 0.07 * Math.cos(i * 1.7) }), color: tones[i % 4], shade: plain });
  }
  return thing(parts);
}

/** A big toy bone lying across, 0.46 long, its middle at the middle. */
export function makeBone() {
  const c = '#f2d591', s = [0.86, 1.03];
  return thing([
    { geometry: new THREE.CapsuleGeometry(0.042, 0.26, 6, 14), matrix: place(0, 0, 0, { rz: Math.PI / 2 }), color: c, shade: s },
    ...[-1, 1].flatMap((x) => [-1, 1].map((y) => ({ geometry: ball(0.066), matrix: place(x * 0.17, y * 0.047, 0, { sz: 0.85 }), color: c, shade: s }))),
  ]);
}

/** A red apple, 0.6 across, a stalk and a leaf. */
export function makeApple() {
  const pts = [];
  for (let i = 0; i <= 22; i += 1) {
    const a = -Math.PI / 2 + (Math.PI * i) / 22;
    const dimple = 0.075 * Math.exp(-((Math.PI / 2 - a) ** 2) / 0.09), foot = 0.03 * Math.exp(-((a + Math.PI / 2) ** 2) / 0.06);
    pts.push([Math.max(0, 0.3 * Math.cos(a) * (1 + 0.05 * Math.sin(a))), 0.27 + 0.27 * Math.sin(a) - dimple + foot]);
  }
  return thing([
    { geometry: lathe(pts, 32), color: '#e8262c', shade: [0.76, 1.08] },
    { geometry: new THREE.CylinderGeometry(0.017, 0.013, 0.14, 8), matrix: place(0.01, 0.53, 0, { rz: -0.16 }), color: '#7a4a24' },
    { geometry: ball(0.085, 14, 8), matrix: place(0.105, 0.565, 0.01, { rz: 0.35, sx: 1.25, sy: 0.42, sz: 0.6 }), color: '#46b04c' },
    { geometry: ball(0.04, 10, 8), matrix: place(-0.165, 0.405, 0.195, { sz: 0.35, sy: 1.5, rz: -0.45, ry: -0.6 }), color: '#ff8f88', shade: plain },
  ], makeFace({ r: 0.27, ex: 0.1, ey: 0.3, my: 0.185, surf: (x, y) => Math.sqrt(Math.max(0.001, 0.09 - x * x - ((y - 0.27) * 1.08) ** 2)), cheeks: '#ff8a7c' }));
}

/** A golden samosa, plump, 0.54 across, its folded edge along the foot. */
export function makeSamosa() {
  const t = new THREE.Shape();
  // A triangle with soft corners.
  const P = [[-0.215, 0.05], [0.215, 0.05], [0, 0.57]];
  const near = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  P.forEach((p, i) => {
    const before = P[(i + 2) % 3], after = P[(i + 1) % 3];
    const a = near(p, before, 0.16), b = near(p, after, 0.16);
    if (i) t.lineTo(...a); else t.moveTo(...a);
    t.quadraticCurveTo(...p, ...b);
  });
  t.closePath();
  const puff = new THREE.ExtrudeGeometry(t, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.085, bevelSize: 0.055, bevelSegments: 6, curveSegments: 8 });
  puff.translate(0, 0, -0.045);
  const crimp = Array.from({ length: 9 }, (_, i) => ({ geometry: ball(0.038, 10, 7), matrix: place(-0.228 + i * 0.057, 0.034, 0.045, { sz: 2.1, sy: 0.85 }), color: i % 2 ? '#b8641c' : '#cb7624' }));
  return thing([
    { geometry: puff, color: '#e2882a', shade: [0.78, 1.12] },
    ...crimp,
    // The fold: a plaited edge down one side.
    ...Array.from({ length: 8 }, (_, i) => ({ geometry: ball(0.03, 10, 7), matrix: place(0.247 - i * 0.0285, 0.1 + i * 0.066, 0.05, { sz: 1.9, sx: 0.8 }), color: i % 2 ? '#b8641c' : '#cb7624' })),
  ], makeFace({ r: 0.235, ex: 0.077, ey: 0.25, my: 0.15, surf: () => 0.13, cheeks: '#ee6f3c' }));
}

/** A shoe for one bare foot. Its place is the ankle's, 0 is the sole.*/
export const shoeParts = (color) => [
  { geometry: ball(0.082, 16, 10), matrix: place(0, 0.052, 0.045, { sy: 0.72, sz: 1.5 }), color },
  { geometry: new THREE.CylinderGeometry(0.056, 0.064, 0.06, 14), matrix: place(0, 0.085, -0.012), color },
  { geometry: ball(0.085, 16, 8), matrix: place(0, 0.013, 0.045, { sy: 0.3, sz: 1.52 }), color: '#ffffff' },
  { geometry: new THREE.BoxGeometry(0.1, 0.018, 0.03), matrix: place(0, 0.108, 0.055, { rx: 0.45 }), color: '#ffffff' },
];

/**
 * The shoe of the last step, seen close: a high one with a white sole, a lace
 * and a round white cuff that the leg goes down into. Same place as shoeParts.
 */
export const highShoeParts = (color) => [
  { geometry: ball(1, 32, 20), matrix: place(0, 0.08, 0.056, { sx: 0.104, sy: 0.063, sz: 0.162 }), color },
  { geometry: ball(1, 32, 12), matrix: place(0, 0.024, 0.056, { sx: 0.111, sy: 0.026, sz: 0.172 }), color: '#ffffff' },
  { geometry: new THREE.CylinderGeometry(0.063, 0.078, 0.13, 28), matrix: place(0, 0.115, -0.012), color },
  { geometry: new THREE.TorusGeometry(0.057, 0.0145, 10, 28), matrix: place(0, 0.182, -0.012, { rx: Math.PI / 2 }), color: '#ffffff' },
  { geometry: new THREE.CapsuleGeometry(0.0075, 0.05, 4, 8), matrix: place(0, 0.152, 0.062, { rz: Math.PI / 2 }), color: '#ffffff' },
];

/** A plain number card, 1 tall; `digit` is a mesh whose middle is its middle. */
export function makeCard(roundedRect, digit, ink) {
  const group = new THREE.Group();
  const board = new THREE.ExtrudeGeometry(roundedRect(0.76, 0.96, 0.11), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 8 });
  board.translate(0, 0.5, -0.05);
  group.add(quiet(new THREE.Mesh(mergeParts([
    { geometry: board, color: ink, shade: plain },
    { geometry: new THREE.ShapeGeometry(roundedRect(0.68, 0.88, 0.085), 8), matrix: place(0, 0.5, 0.019), color: '#ffffff', shade: plain },
  ]), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false })), true));
  digit.position.set(0, 0.5, 0.022);
  group.add(digit);
  return { group };
}
