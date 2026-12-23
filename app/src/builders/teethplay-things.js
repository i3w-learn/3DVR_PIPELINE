/**
 * The things of the teeth lesson, all built here in one soft toy style:
 *
 *   smileModel   the big friendly smile: a pink arch of gum above and one
 *                below, ten rounded white teeth in each, that opens, shuts,
 *                turns and grinds, like the model a dentist shows children
 *   appleToy     a red apple, whole or with one clean bite out of it
 *   carrotToy, bananaToy, cucumberToy, candyToy, lollyToy, toffeeToy
 *   brushToy     a toothbrush with a stripe of paste
 *   glassToy, basinToy, chairToy, mirrorToy, sunToy, moonToy
 *
 * Registers nothing; teethplay.js uses it.
 */

import { ball, cushion, made, pill, rim, slab, toyPaint, tube } from './teethplay-folk.js';
import { place } from './terrain.js';

const TAU = Math.PI * 2;
let shared = null;
/** The one paint of everything that never changes colour. */
const paint = () => { shared ??= toyPaint({ roughness: 0.6 }); return shared; };
const flat = (color) => new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false, side: THREE.DoubleSide });
const quiet = (mesh) => { mesh.userData.castShadow = false; mesh.userData.receiveShadow = false; return mesh; };

/* ------------------------------------------------------- the big smile -- */

const GUM = '#ff6684', DEEP = '#b02f4d', TONGUE = '#ff5f7c';
/** The arch the teeth stand on (half its width, how deep it is), where the rows meet, and how long a crown is below and above. */
export const ARCH = { a: 0.8, c: 0.5, meet: 0.5, low: 0.26, high: 0.29 };
/** Half a row, from the middle out: how wide each tooth is, how thick, and what it is for. */
const HALF = [
  { w: 0.19, d: 0.12, kind: 'cut' }, { w: 0.175, d: 0.12, kind: 'cut' }, { w: 0.175, d: 0.14, kind: 'cut' },
  { w: 0.23, d: 0.21, kind: 'grind' }, { w: 0.25, d: 0.23, kind: 'grind' },
];

/** The place a length `s` along the arch from its middle (left is less than nothing), and which way is out. */
function onArch(s, a, c) {
  let th = 0, gone = 0;
  const step = 0.004, sign = Math.sign(s) || 1;
  while (gone < Math.abs(s)) { gone += Math.hypot(a * Math.cos(th), c * Math.sin(th)) * step; th += step; }
  th *= sign;
  const nx = Math.sin(th) / a, nz = Math.cos(th) / c, l = Math.hypot(nx, nz);
  return { x: a * Math.sin(th), z: c * Math.cos(th), nx: nx / l, nz: nz / l };
}

/** One tooth, its neck at nothing and its crown `h` long, going up. */
function crown({ w, d, kind }, h) {
  if (kind === 'cut') {
    // A front tooth: broad, and thin at the edge that cuts.
    return cushion(w * 0.97, h * 1.12, d, 3.4, (p) => {
      const k = Math.max(0, p.y / (h * 0.56));
      p.z *= 1 - 0.62 * k; p.x *= 0.92 + 0.08 * k; p.y += h * 0.44;
    }, 18, 14);
  }
  // A back tooth: thick and square, flat on top with four low bumps.
  return cushion(w * 0.97, h * 1.12, d, 4.2, (p) => {
    const k = Math.max(0, p.y / (h * 0.56));
    p.y += h * 0.42 + 0.02 * k ** 6 * Math.cos((p.x / w) * TAU * 1.0 + Math.PI) * Math.cos((p.z / d) * TAU + Math.PI);
  }, 22, 16);
}

export function smileModel() {
  const { a, c, meet, low, high } = ARCH;
  const group = new THREE.Group(), tip = new THREE.Group(), turn = new THREE.Group();
  group.add(tip); tip.add(turn);
  const lower = new THREE.Group(), upper = new THREE.Group();
  turn.add(lower, upper);
  upper.position.set(0, meet, -0.3);

  const arch = (radius) => {
    const at = [];
    for (let i = 0; i <= 26; i += 1) { const th = (-98 + (196 * i) / 26) * (Math.PI / 180); at.push(new THREE.Vector3(a * 0.985 * Math.sin(th), 0, c * 0.97 * Math.cos(th))); }
    const curve = new THREE.CatmullRomCurve3(at);
    return { tube: new THREE.TubeGeometry(curve, 44, radius, 14), ends: [at[0], at[26]] };
  };
  /** A gum: the arch, round at both ends, a soft swelling over every tooth, and what is inside the arch. */
  const gum = (y, sy, necks, up) => {
    const { tube: t, ends } = arch(0.155);
    const parts = [{ geometry: t, matrix: place(0, y, 0, { sy }), color: GUM, shade: [0.86, 1.05] }];
    for (const e of ends) parts.push(ball(0.155, e.x, y, e.z, GUM, { sy }, [0.86, 1.05], 16, 12));
    for (const n of necks) parts.push(ball(n.w * 0.5, n.x + n.nx * 0.075, y + up * 0.06, n.z + n.nz * 0.075, GUM, { sy: 1.15, sz: 0.8, sx: 0.95, ry: Math.atan2(n.nx, n.nz) }, [0.93, 1.05], 12, 10));
    return parts;
  };

  const teeth = [];
  const rows = [['lower', lower, low, a, c, 0], ['upper', upper, high, a + 0.02, c + 0.035, 0.3]];
  const necks = { lower: [], upper: [] };
  for (const [row, holder, h, A, C, back] of rows) {
    for (const side of [-1, 1]) {
      let s = 0;
      HALF.forEach((kind, k) => {
        const spot = onArch(side * (s + kind.w / 2), A, C);
        s += kind.w;
        const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.28, metalness: 0 });
        const mesh = new THREE.Mesh(crown(kind, h), mat);
        mesh.userData.castShadow = true; mesh.userData.receiveShadow = false;
        const hold = new THREE.Group();
        const y = row === 'lower' ? meet - h : h;
        hold.position.set(spot.x, y, spot.z + back);
        hold.rotation.set(0, Math.atan2(spot.nx, spot.nz), row === 'lower' ? 0 : Math.PI);
        hold.add(mesh); holder.add(hold);
        necks[row].push({ ...spot, z: spot.z + back, w: kind.w });
        teeth.push({ row, side, k, kind: kind.kind, hold, mesh, mat, home: hold.position.clone(), out: new THREE.Vector3(spot.nx, 0, spot.nz), order: side < 0 ? 4 - k : 5 + k });
      });
    }
  }

  // Below: the gum, the floor of the mouth and a round tongue.
  lower.add(made(gum(0.15, 0.97, necks.lower, 0), paint()));
  lower.add(made([
    { geometry: new THREE.CylinderGeometry(1, 1, 0.1, 36), matrix: place(0, 0.13, 0, { sx: a * 0.9, sz: c * 0.9 }), color: DEEP },
    ball(1, 0, 0.2, 0.02, TONGUE, { sx: a * 0.56, sy: 0.17, sz: c * 0.62 }, [0.9, 1.05], 24, 16),
  ], paint()));
  // Above: the gum and the roof.
  const roof = gum(high + 0.13, 0.97, necks.upper.map((n) => ({ ...n, z: n.z - 0.3 })), 0).map((p) => ({ ...p, matrix: place(0, 0, 0.3).multiply(p.matrix) }));
  roof.push({ geometry: new THREE.CylinderGeometry(1, 1, 0.16, 36), matrix: place(0, high + 0.17, 0.3, { sx: a * 0.95, sz: c * 0.95 }), color: DEEP });
  upper.add(made(roof, paint()));
  // The back of the mouth: a deep pink wall behind the teeth, so that white teeth are seen white.
  const throat = quiet(made([{ geometry: new THREE.SphereGeometry(1, 28, 16), matrix: place(0, 0, 0), color: DEEP, shade: [0.92, 1.02] }], paint()));
  turn.add(throat);

  /** `open` 0 shut to 1 wide; `slide` moves the top row across, as grinding does. */
  const pose = ({ open = 0, slide = 0 }) => {
    upper.rotation.x = -0.24 * open;
    upper.position.set(slide, meet + 0.1 * open, -0.3);
    throat.position.set(0, meet + 0.05 + 0.08 * open, -0.06);
    throat.scale.set(a * 0.8, 0.26 + 0.16 * open, c * 0.62);
  };
  pose({});
  return { group, tip, turn, lower, upper, teeth, pose };
}

/* ----------------------------------------------------------------- food -- */

const LEAF = '#58b947', STEM = '#7a5230';

/** A red apple `r` from its middle to its side. `bite`: one clean bite, with the marks of the teeth, on its +z side. */
export function appleToy(r, bite = false) {
  const g = new THREE.SphereGeometry(1, bite ? 56 : 32, bite ? 40 : 22);
  const p = g.getAttribute('position'), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 1) {
    v.fromBufferAttribute(p, i);
    const round = Math.hypot(v.x, v.z);
    if (v.y > 0) v.y -= 0.3 * Math.exp(-((round / 0.32) ** 2)); else { v.x *= 1 + 0.1 * v.y; v.z *= 1 + 0.1 * v.y; v.y += 0.14 * Math.exp(-((round / 0.26) ** 2)); }
    p.setXYZ(i, v.x, v.y * 0.95, v.z);
  }
  g.computeVertexNormals();
  const parts = [], RED = '#e3211f';
  if (!bite) parts.push({ geometry: g, matrix: place(0, 0, 0, { sx: r, sy: r, sz: r }), color: RED, shade: [0.8, 1.1] });
  else for (const [geometry, color, shade] of bitten(g)) parts.push({ geometry, matrix: place(0, 0, 0, { sx: r, sy: r, sz: r }), color, ...(shade ? { shade } : {}) });
  parts.push(tube(r * 0.05, r * 0.045, r * 0.42, r * 0.03, r * 0.84, 0, STEM, { rz: -0.15 }, 8));
  parts.push(ball(r * 0.24, r * 0.3, r * 0.96, 0, LEAF, { sx: 1.25, sy: 0.2, sz: 0.62, rz: 0.35 }));
  return made(parts, paint());
}

/** Cut a bite out of an apple of radius 1: its red skin, and the pale hollow. Each triangle the edge of the bite crosses is cut along it, so the edge is clean. */
function bitten(g) {
  const B = 0.42, marks = [[-0.27, 0.13], [0.0, 0.19], [0.27, 0.11], [-0.15, -0.14], [0.15, -0.15]].map(([x, y]) => new THREE.Vector3(x, y, 1.04));
  const deep = (v) => Math.min(...marks.map((m) => v.distanceTo(m) - B));
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), index = g.index.array;
  const skin = { p: [], n: [] }, flesh = { p: [], n: [] }, o = new THREE.Vector3(), c = new THREE.Vector3();
  const push = (to, poly) => { for (let i = 1; i < poly.length - 1; i += 1) for (const q of [poly[0], poly[i], poly[i + 1]]) { to.p.push(q.v.x, q.v.y, q.v.z); to.n.push(q.n.x, q.n.y, q.n.z); } };
  /** From a place inside the bite, in towards the middle of the apple to the floor of the hollow. */
  const floor = ({ v }) => {
    const at = v.clone(); o.copy(v).negate().normalize();
    let mark = marks[0];
    for (let k = 0; k < 4; k += 1) for (const m of marks) {
      if (at.distanceTo(m) >= B - 1e-5) continue;
      c.copy(at).sub(m);
      const b = c.dot(o);
      at.addScaledVector(o, -b + Math.sqrt(Math.max(0, b * b - c.lengthSq() + B * B)));
      mark = m;
    }
    if (at.equals(v)) mark = marks.reduce((a, m) => (v.distanceTo(m) < v.distanceTo(a) ? m : a));
    return { v: at, n: mark.clone().sub(at).normalize() };
  };
  /** Hollows want more, smaller pieces than the skin has. */
  const split = (tri, times) => {
    if (!times) { push(flesh, tri.map(floor)); return; }
    const mid = (a, b) => ({ v: a.v.clone().lerp(b.v, 0.5), n: a.n });
    const [a, b, d] = tri, e = mid(a, b), f = mid(b, d), h = mid(d, a);
    for (const one of [[a, e, h], [e, b, f], [h, f, d], [e, f, h]]) split(one, times - 1);
  };
  for (let i = 0; i < index.length; i += 3) {
    const tri = [0, 1, 2].map((k) => { const q = { v: new THREE.Vector3().fromBufferAttribute(p, index[i + k]), n: new THREE.Vector3().fromBufferAttribute(n, index[i + k]) }; q.d = deep(q.v); return q; });
    const out = [], into = [];
    tri.forEach((a, k) => {
      const b = tri[(k + 1) % 3];
      (a.d >= 0 ? out : into).push(a);
      if (a.d >= 0 !== b.d >= 0) {
        let lo = 0, hi = 1;
        for (let s = 0; s < 14; s += 1) { const m = (lo + hi) / 2; if (deep(o.copy(a.v).lerp(b.v, m)) >= 0 === a.d >= 0) lo = m; else hi = m; }
        const x = { v: a.v.clone().lerp(b.v, lo), n: a.n.clone().lerp(b.n, lo).normalize() };
        out.push(x); into.push(x);
      }
    });
    if (out.length > 2) push(skin, out);
    for (let k = 1; k < into.length - 1; k += 1) split([into[0], into[k], into[k + 1]], 1);
  }
  g.dispose();
  return [[skin, '#e3211f', [0.8, 1.1]], [flesh, '#fff0c0', null]].map(([one, color, shade]) => {
    const made2 = new THREE.BufferGeometry();
    made2.setAttribute('position', new THREE.Float32BufferAttribute(one.p, 3)); made2.setAttribute('normal', new THREE.Float32BufferAttribute(one.n, 3));
    return [made2, color, shade];
  });
}

/** A small piece of apple: pale flesh, a red skin on its outer side. */
export function appleBit(s) {
  return made([
    { geometry: cushion(s, s * 0.8, s * 0.8, 3.2), matrix: place(0, 0, 0), color: '#ffefc2', shade: [0.92, 1.04] },
    { geometry: cushion(s * 1.02, s * 0.36, s * 0.24, 3.2), matrix: place(0, -s * 0.22, s * 0.32), color: '#e3211f' },
  ], paint());
}

/** The foods stand up on their own ends: nothing at the bottom, `h` tall. */
export function carrotToy(h) {
  const root = h * 0.7, R = h * 0.15, line = [];
  for (const [t, k] of [[0, 0.02], [0.03, 0.2], [0.15, 0.42], [0.4, 0.68], [0.7, 0.9], [0.9, 1], [0.98, 0.86], [1, 0.4], [1.005, 0]]) line.push(new THREE.Vector2(R * k, root * t));
  const parts = [{ geometry: new THREE.LatheGeometry(line, 22), matrix: place(0, 0, 0), color: '#ff8a24', shade: [0.86, 1.05] }];
  for (const [t, a] of [[0.35, 0.3], [0.5, -0.5], [0.66, 0.4], [0.8, -0.2]]) parts.push(slab(R * 0.4, h * 0.008, 0.008, Math.sin(a) * R * (0.4 + 0.68 * t), root * t, Math.cos(a) * R * (0.4 + 0.68 * t), '#d9660f', { ry: a }));
  for (const [x, z, k] of [[0, 0, 1], [-0.5, 0.1, 0.84], [0.5, 0.1, 0.84], [-0.24, -0.3, 0.92], [0.26, 0.35, 0.8]]) {
    parts.push(pill(h * 0.022, h * 0.2 * k, x * R * 0.9, root + h * 0.11 * k, z * R, '#4ca63c', { rz: -x * 0.75, rx: z * 0.5 }));
    parts.push(ball(h * 0.055, x * R * 2.0, root + h * 0.23 * k, z * R * 1.6, LEAF, { sy: 1.25 }, [0.85, 1.08], 10, 8));
  }
  return made(parts, paint());
}

export function bananaToy(h) {
  const at = [];
  for (let i = 0; i <= 12; i += 1) { const a = -0.95 + (1.9 * i) / 12; at.push(new THREE.Vector3(-(Math.cos(a) - 0.75) * h * 0.62, (Math.sin(a) / Math.sin(0.95) * 0.5 + 0.5) * h, 0)); }
  const curve = new THREE.CatmullRomCurve3(at), g = new THREE.TubeGeometry(curve, 36, h * 0.12, 16);
  const p = g.getAttribute('position'), c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 1) {
    const u = Math.floor(i / 17) / 36;
    curve.getPointAt(u, c); v.fromBufferAttribute(p, i).sub(c);
    v.multiplyScalar(Math.min(1, 0.3 + 0.75 * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.55)).add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  const a = at[0], b = at[12];
  return made([
    { geometry: g, matrix: place(0, 0, 0), color: '#ffd52e', shade: [0.88, 1.05] },
    ball(h * 0.045, a.x, a.y + h * 0.0, 0, '#6b4a22', {}, [1, 1], 10, 8),
    tube(h * 0.035, h * 0.042, h * 0.1, b.x - h * 0.02, b.y + h * 0.03, 0, '#a58a1f', { rz: 0.5 }, 10),
  ], paint());
}

export function cucumberToy(h) {
  const R = h * 0.15, parts = [{ geometry: new THREE.CapsuleGeometry(R, h - R * 2, 8, 24), matrix: place(0, h / 2, 0), color: '#3fa34a', shade: [0.86, 1.05] }];
  for (let i = 0; i < 9; i += 1) { const a = (i / 9) * TAU + 0.2; parts.push(pill(R * 0.09, h * 0.52, Math.sin(a) * R * 0.95, h * 0.5, Math.cos(a) * R * 0.95, '#8fd37a', {}, [1, 1])); }
  parts.push(tube(R * 0.13, R * 0.2, R * 0.5, 0, h + R * 0.12, 0, '#2e7d38', { rz: 0.25 }, 8));
  return made(parts, paint());
}

/* --------------------------------------------------------------- sweets -- */

/** A sweet in a twist of paper. */
export function candyToy(s, color, stripe) {
  const parts = [ball(s * 0.36, 0, 0, 0, color, { sx: 1.2 }, [0.88, 1.06], 20, 14)];
  for (const x of [-0.17, 0.05, 0.25]) parts.push({ geometry: new THREE.TorusGeometry(s * 0.36 * Math.sqrt(1 - (x / 0.44) ** 2) * 1.0, s * 0.035, 6, 22), matrix: place(x * s, 0, 0, { ry: Math.PI / 2 }), color: stripe });
  for (const k of [-1, 1]) parts.push({ geometry: new THREE.ConeGeometry(s * 0.27, s * 0.3, 10), matrix: place(k * s * 0.56, 0, 0, { rz: k * Math.PI / 2, sz: 0.5 }), color, shade: [0.8, 1.05] });
  return made(parts, paint());
}
/** A lollipop: a flat round with a swirl, on a stick. Its middle is the round's. */
export function lollyToy(s, color, swirl) {
  const at = [];
  for (let i = 0; i <= 60; i += 1) { const u = i / 60, a = u * TAU * 2.6; at.push(new THREE.Vector3(Math.cos(a) * s * 0.42 * u, Math.sin(a) * s * 0.42 * u, 0)); }
  const spiral = (z) => ({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(at), 80, s * 0.04, 6), matrix: place(0, 0, z), color: swirl });
  return made([
    { geometry: new THREE.CylinderGeometry(s * 0.46, s * 0.46, s * 0.14, 32), matrix: place(0, 0, 0, { rx: Math.PI / 2 }), color, shade: [0.9, 1.05] },
    { geometry: new THREE.TorusGeometry(s * 0.46, s * 0.07, 8, 32), matrix: place(0, 0, 0), color },
    spiral(s * 0.07), pill(s * 0.035, s * 0.75, 0, -s * 0.86, 0, '#ffffff'),
  ], paint());
}
/** A toffee: a brown block in clear gold paper twisted at both ends. */
export function toffeeToy(s, color = '#a8642c', paper = '#ffc94a') {
  const parts = [{ geometry: cushion(s * 0.72, s * 0.44, s * 0.42, 5), matrix: place(0, 0, 0), color, shade: [0.88, 1.08] }, { geometry: cushion(s * 0.3, s * 0.46, s * 0.44, 6), matrix: place(0, 0, 0), color: paper }];
  for (const k of [-1, 1]) parts.push({ geometry: new THREE.ConeGeometry(s * 0.22, s * 0.28, 8), matrix: place(k * s * 0.47, 0, 0, { rz: k * Math.PI / 2, sz: 0.5 }), color: paper, shade: [0.85, 1.05] });
  return made(parts, paint());
}

/* ------------------------------------------------------------- brushing -- */

/** A toothbrush. The middle of its head is at nothing; the handle goes to +x, the bristles to -z. `BRUSH.hold` is where it is held. */
export const BRUSH = { hold: 1.12 };
export function brushToy(color = '#1f7fe0', soft = '#ffffff') {
  const parts = [
    { geometry: cushion(0.5, 0.17, 0.07, 4), matrix: place(0, 0, 0), color, shade: [0.92, 1.05] },
    pill(0.032, 0.34, 0.4, 0, 0.004, color, { rz: Math.PI / 2 }),
    pill(0.055, 0.62, 0.9, 0, 0.012, color, { rz: Math.PI / 2 }),
    pill(0.057, 0.2, 1.02, 0, 0.014, soft, { rz: Math.PI / 2 }),
  ];
  for (let i = 0; i < 7; i += 1) for (const y of [-0.045, 0.045]) parts.push({ geometry: cushion(0.056, 0.076, 0.15, 5, null, 8, 6), matrix: place(-0.195 + i * 0.065, y, -0.1), color: i % 2 ? '#bfe6ff' : '#ffffff' });
  const group = new THREE.Group();
  group.add(made(parts, paint()));
  const wavy = [];
  for (let i = 0; i <= 16; i += 1) wavy.push(new THREE.Vector3(-0.2 + i * 0.025, 0.018 * Math.sin(i * 1.5), -0.2));
  const paste = made([{ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wavy), 40, 0.035, 10), matrix: place(0, 0, 0), color: '#ffffff' }, { geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wavy.map((p) => p.clone().add(new THREE.Vector3(0, 0, -0.022)))), 40, 0.02, 8), matrix: place(0, 0, 0), color: '#36c2b0' }], paint());
  group.add(paste);
  return { group, paste };
}

/** A clear glass `h` tall with water in it; `water` can be scaled down as it is drunk. */
export function glassToy(h) {
  const group = new THREE.Group(), r = h * 0.3;
  const water = quiet(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.93, r * 0.8, h * 0.7, 26), new THREE.MeshStandardMaterial({ color: '#58c0f5', roughness: 0.2, transparent: true, opacity: 0.85 })));
  water.geometry.translate(0, h * 0.35, 0); water.position.y = h * 0.05;
  const glass = quiet(new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 0.86, h, 26, 1, true), new THREE.MeshStandardMaterial({ color: '#dff3ff', roughness: 0.1, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false })));
  glass.position.y = h / 2;
  const lip = made([{ geometry: new THREE.TorusGeometry(r * 1.02, h * 0.018, 8, 28), matrix: place(0, h, 0, { rx: Math.PI / 2 }), color: '#ffffff' }, tube(r * 0.86, r * 0.84, h * 0.05, 0, h * 0.025, 0, '#eaf7ff', {}, 26)], paint(), false);
  group.add(water, glass, lip);
  return { group, water };
}

/** A small basin on a foot, its bowl at `h`. */
export function basinToy(h, r) {
  const bowl = [[0, 0.0], [0.3, 0.02], [0.72, 0.16], [0.95, 0.4], [1.02, 0.52], [1.0, 0.56], [0.9, 0.52], [0.66, 0.26], [0.3, 0.14], [0, 0.12]].map(([x, y]) => new THREE.Vector2(x * r, y * r));
  const parts = [
    { geometry: new THREE.LatheGeometry(bowl, 40), matrix: place(0, h - 0.56 * r, 0), color: '#ffffff', shade: [0.86, 1.02] },
    tube(r * 0.26, r * 0.36, h - 0.5 * r, 0, (h - 0.5 * r) / 2, 0, '#ffffff', {}, 24), tube(r * 0.44, r * 0.5, 0.05, 0, 0.025, 0, '#ff7d61', {}, 28),
    { geometry: new THREE.TorusGeometry(r * 0.985, r * 0.055, 10, 44), matrix: place(0, h, 0, { rx: Math.PI / 2 }), color: '#ff7d61' },
    // The tap, at the back.
    pill(r * 0.07, r * 0.5, 0, h + r * 0.22, -r * 0.95, '#ffc94a'),
    { geometry: new THREE.TorusGeometry(r * 0.2, r * 0.065, 8, 18, Math.PI), matrix: place(0, h + r * 0.46, -r * 0.75, { ry: Math.PI / 2 }), color: '#ffc94a' },
    ball(r * 0.12, 0, h + r * 0.76, -r * 0.8, '#ff7a59'),
  ];
  const group = new THREE.Group();
  group.add(made(parts, paint()));
  const water = quiet(new THREE.Mesh(new THREE.CircleGeometry(r * 0.78, 32), new THREE.MeshStandardMaterial({ color: '#7fd0f8', roughness: 0.15 })));
  water.rotation.x = -Math.PI / 2; water.position.y = h - 0.2 * r;
  group.add(water);
  return { group, water, h, r };
}

/** A small round friendly chair; its seat is at `h`. */
export function chairToy(h, w) {
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => pill(0.045, h - 0.2, x * w * 0.36, (h - 0.1) / 2, z * w * 0.3, '#ffffff'));
  return made([
    ...legs,
    { geometry: cushion(w, 0.18, w * 0.86, 4), matrix: place(0, h - 0.09, 0), color: '#ff7350', shade: [0.88, 1.05] },
    { geometry: cushion(w * 1.02, w * 1.15, 0.17, 3.4), matrix: place(0, h + w * 0.46, -w * 0.42, { rx: -0.12 }), color: '#ff7350', shade: [0.9, 1.05] },
    ...[-1, 1].map((s) => ({ geometry: cushion(0.13, 0.13, w * 0.76, 4), matrix: place(s * w * 0.53, h + 0.17, 0), color: '#ff9f86' })),
    ...[-1, 1].map((s) => pill(0.035, 0.12, s * w * 0.53, h + 0.06, w * 0.26, '#ff9f86')),
  ], paint());
}

/** The dentist's little round mirror: its round is at nothing and faces +z; the stick goes down -y. */
export function mirrorToy(r) {
  const glass = quiet(new THREE.Mesh(new THREE.CircleGeometry(r * 0.84, 28), new THREE.MeshStandardMaterial({ color: '#cdeefc', roughness: 0.08, metalness: 0.35, emissive: '#9fd8f0', emissiveIntensity: 0.25 })));
  glass.position.z = r * 0.17;
  const group = new THREE.Group();
  group.add(made([
    { geometry: new THREE.CylinderGeometry(r, r, r * 0.26, 28), matrix: place(0, 0, 0, { rx: Math.PI / 2 }), color: '#b9c9d6' },
    { geometry: new THREE.TorusGeometry(r * 0.94, r * 0.12, 8, 28), matrix: place(0, 0, r * 0.1), color: '#e6eef4' },
    pill(r * 0.16, r * 4.4, 0, -r * 3.3, 0, '#2bb5a4'),
  ], paint()), glass);
  return group;
}

/* ------------------------------------------------------- morning, night -- */

const faceOn = (parts, r, sleepy) => {
  for (const s of [-1, 1]) parts.push({ geometry: sleepy ? new THREE.TorusGeometry(r * 0.12, r * 0.032, 6, 14, Math.PI) : new THREE.SphereGeometry(r * 0.1, 14, 10), matrix: place(s * r * 0.34, r * 0.12, r * 0.06, sleepy ? { rz: Math.PI } : { sz: 0.4, sy: 1.25 }), color: '#6a3d10' });
  parts.push({ geometry: new THREE.TorusGeometry(r * 0.3, r * 0.036, 6, 20, Math.PI * 0.8), matrix: place(0, -r * 0.08, r * 0.06, { rz: Math.PI * 1.1 }), color: '#6a3d10' });
  for (const s of [-1, 1]) parts.push({ geometry: new THREE.CircleGeometry(r * 0.12, 18), matrix: place(s * r * 0.6, -r * 0.16, r * 0.05), color: '#ff9d5c' });
};
const plain = () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, side: THREE.DoubleSide });

/** A smiling sun: `rays` turns slowly. */
export function sunToy(r) {
  const group = new THREE.Group(), rays = [], disc = [{ geometry: new THREE.CircleGeometry(r, 44), matrix: place(0, 0, 0), color: '#ffcf33' }];
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * TAU, s = new THREE.Shape();
    s.moveTo(-r * 0.15, r * 1.12); s.lineTo(r * 0.15, r * 1.12); s.quadraticCurveTo(r * 0.05, r * 1.4, 0, r * (i % 2 ? 1.42 : 1.55)); s.quadraticCurveTo(-r * 0.05, r * 1.4, -r * 0.15, r * 1.12);
    rays.push({ geometry: new THREE.ShapeGeometry(s), matrix: place(0, 0, -0.01, { rz: a }), color: '#ffab1f' });
  }
  faceOn(disc, r, false);
  const spokes = quiet(made(rays, plain(), false));
  group.add(spokes, quiet(made(disc, plain(), false)));
  return { group, rays: spokes };
}

/** A sleeping moon and five stars round it. */
export function moonToy(r) {
  const s = new THREE.Shape();
  s.absarc(0, 0, r, Math.PI * 0.28, Math.PI * 1.72, false);
  s.absarc(r * 0.58, 0, r * 0.8, Math.PI * 1.6, Math.PI * 0.4, true);
  const group = new THREE.Group();
  const moon = quiet(made([
    { geometry: new THREE.ShapeGeometry(s, 40), matrix: place(0, 0, 0), color: '#ffe9a0' },
    { geometry: new THREE.TorusGeometry(r * 0.11, r * 0.028, 6, 14, Math.PI), matrix: place(-r * 0.52, r * 0.16, 0.02, { rz: Math.PI }), color: '#8a6420' },
    { geometry: new THREE.TorusGeometry(r * 0.13, r * 0.028, 6, 14, Math.PI * 0.7), matrix: place(-r * 0.46, -r * 0.2, 0.02, { rz: Math.PI * 1.15 }), color: '#8a6420' },
  ], plain(), false));
  moon.rotation.z = -0.25;
  group.add(moon);
  const stars = [[0.75, 0.75, 0.2], [0.5, -0.15, 0.24], [1.5, 0.2, 0.16], [-1.35, 0.75, 0.15], [1.1, -0.85, 0.15]].map(([x, y, k]) => {
    const m = quiet(new THREE.Mesh(starShape(r * k), flat('#fff3bf')));
    m.position.set(x * r, y * r, 0); group.add(m); return m;
  });
  return { group, stars };
}

export function starShape(r, inner = 0.48, points = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i <= points * 2; i += 1) { const a = (i / (points * 2)) * TAU + Math.PI / 2, k = i % 2 ? r * inner : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k); }
  return new THREE.ShapeGeometry(s);
}
