/**
 * The heads of the people of the magic words lesson: a face that is one
 * modelled skin with a nose, cheeks and a chin; round eyes in soft sockets
 * with lids that really close; brows, and a mouth with lips, teeth and a
 * tongue, that go from one feeling to the next; ears; and combed hair.
 *
 * Everything that moves is a joint. A feeling (MOUTHS, BROWS, EYES below) says
 * where the joints of a face go, and `feel` takes them there a little at a
 * time, so a smile grows and a blink closes.
 *
 * Measures are in parts of the head's half-width, R.
 */

import { as, finished } from './finish-kit.js';
import { place } from './terrain.js';
import { TAU } from './jadu-prints.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (k) => { const c = clamp(k, 0, 1); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
const bell = (x, y, w, h = w) => Math.exp(-((x / w) ** 2 + (y / h) ** 2));
const V = new THREE.Vector3(), N = new THREE.Vector3(), S = new THREE.Vector3(), T = new THREE.Vector3();

/** A net of points, `rows` + 1 by `cols` + 1, as a geometry. `at(i, j)` gives [x, y, z]; `uv(i, j)` likewise, or it is even. */
function net(rows, cols, at, { uv = null, spread = [0.1, 0.1], ring = false, skip = null } = {}) {
  const position = [], list = [], index = [];
  for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1) { position.push(...at(i, j)); list.push(...(uv ? uv(i, j) : [j / cols, i / rows])); }
  for (let i = 0; i < rows; i += 1) for (let j = 0; j < cols; j += 1) {
    const a = i * (cols + 1) + j, b = a + cols + 1;
    if (skip?.(position, a, b)) continue;
    index.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(list, 2)); g.setIndex(index); g.computeVertexNormals();
  if (ring) {
    const n = g.getAttribute('normal');
    for (let i = 0; i <= rows; i += 1) { const a = i * (cols + 1), b = a + cols; V.fromBufferAttribute(n, a).add(N.fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, V.x, V.y, V.z); n.setXYZ(b, V.x, V.y, V.z); }
  }
  g.userData.spread = spread;
  return g;
}

/* ------------------------------------------------------------ the skull -- */

/** What makes a face its own. Each person's `face` in FOLK changes some of it. */
const PLAIN = {
  broad: 0.95, jaw: 0.15, chin: 0.07, cheek: 0.05, long: 1.04, nose: 0.105, noseWide: 0.078, noseLow: -0.2, bridge: 0.03,
  eyeX: 0.37, eyeY: -0.03, eye: 0.2, tall: 1.12, slant: 0.05, iris: 'eyeDark', lash: 0,
  brow: 0.03, browY: 0.27, browLong: 0.19, arch: 0.05, browTilt: 0.085,
  mouthY: -0.485, mouth: 0.225, lips: 0.034, lip: null, ear: 0.2, shades: 'faceYoung',
};

/** Where the skin is in a direction from the middle of the head (R is 1). `bare`: without the nose. */
function skinAlong(f, x, y, z, bare = false) {
  const low = smooth((-y - 0.2) / 0.8);
  let px = x * f.broad * (1 - f.jaw * low), py = y * f.long, pz = z * 0.95;
  const front = z > 0 ? 1 : 0, X = Math.abs(px);
  if (front) {
    const c = f.cheek * bell(X - 0.52, py + 0.3, 0.25, 0.2); px += Math.sign(px) * c * 0.6; pz += c;
    pz += f.chin * bell(px, py + 0.86, 0.3, 0.2);
    pz -= 0.05 * bell(X - f.eyeX, py - f.eyeY, 0.19, 0.17);
    pz -= 0.012 * bell(px, py + 0.64, 0.16, 0.05);
    if (!bare) {
      // Room behind the lips.
      pz -= 0.075 * bell(px, py - f.mouthY + 0.05, f.mouth * 0.8, 0.105);
      const dy = py - f.noseLow, tip = f.nose * bell(px, dy, f.noseWide * 1.15, dy > 0 ? 0.15 : 0.062), wing = 0.42 * f.nose * bell(X - f.noseWide * 1.05, py - f.noseLow + 0.028, f.noseWide * 0.6, 0.045);
      const line = f.bridge * Math.exp(-((px / 0.075) ** 2)) * smooth((py - f.noseLow) / 0.08) * (1 - smooth((py - 0.0) / 0.2));
      pz += tip + wing + line;
    }
  }
  return [px, py, pz];
}
/** How far forward the skin is at x, y of the face. */
function skinAt(f, x, y, bare = true) {
  let dx = x / f.broad, dy = y / f.long, z = 0;
  for (let i = 0; i < 7; i += 1) {
    const q = Math.min(0.995, Math.hypot(dx, dy)), s = Math.hypot(dx, dy) > 0.995 ? 0.995 / Math.hypot(dx, dy) : 1;
    dx *= s; dy *= s;
    const p = skinAlong(f, dx, dy, Math.sqrt(1 - q * q), bare);
    z = p[2]; dx += (x - p[0]) / f.broad; dy += (y - p[1]) / f.long;
  }
  return z;
}

/** The skin of the head, closer knit where the nose, the eyes and the mouth are. */
function skullSkin(f, R, skin, q, spec) {
  const cols = Math.round(41 * q), rows = Math.round(29 * q), lines = [];
  // Rows crowd together from the eyes to the chin.
  let sum = 0; const steps = [];
  for (let i = 0; i <= 200; i += 1) { const a = (i / 200) * Math.PI; steps.push(sum); sum += 1 + 2.4 * Math.exp(-(((a - 1.82) / 0.42) ** 2)); }
  for (let i = 0; i <= rows; i += 1) { const want = (i / rows) * steps[200]; let k = 0; while (k < 199 && steps[k + 1] < want) k += 1; lines.push(((k + (want - steps[k]) / (steps[k + 1] - steps[k])) / 200) * Math.PI); }
  const at = (i, j) => {
    const s = (j / cols) * 2 - 1, lon = Math.PI * (0.36 * s + 0.64 * s ** 3), a = clamp(lines[i], 0.0005, Math.PI - 0.0005);
    return skinAlong(f, Math.sin(a) * Math.sin(lon), Math.cos(a), Math.sin(a) * Math.cos(lon)).map((v) => v * R);
  };
  const g = net(rows, cols, at, {
    ring: true, spread: [R * 5, R * 3],
    uv: (i, j) => { const [x, y, z] = at(i, j); return z > 0 ? [clamp((x / R / 0.92) * 0.5 + 0.5, 0.002, 0.998), clamp((y / R / 0.92) * 0.5 + 0.5, 0.002, 0.998)] : [0.002, clamp((y / R / 0.92) * 0.5 + 0.5, 0.002, 0.998)]; },
    // What the hair hides is not drawn.
    skip: f.bald ? null : (p, a, b) => { const y = Math.min(p[a * 3 + 1], p[b * 3 + 1]), z = Math.max(p[a * 3 + 2], p[b * 3 + 2], p[a * 3 + 5]); return z < -0.32 * R && y > (spec.hair === 'plaits' || spec.hair === 'bunches' || spec.hair === 'bun' ? -0.3 : -0.42) * R; },
  });
  return { geometry: g, color: skin, shade: [0.94, 1.03], kind: 'skin', print: { of: f.shades, own: true } };
}

/** The edge of a lid, in parts of the eye's height over the line between its corners: wide open (up for the upper lid, down for the lower), shut in a blink, and shut in a laugh. */
const OPEN = 0.7, SHUT = -0.36, HAPPY = 0.4;
/** How much of a lid's way its joint is asked to carry: the rest is left for the cheek. */
const HELD = 0.62;
/**
 * The two lids of an eye. Each is a piece of the face itself: when it is shut
 * it lies on the skin, and has the skin's own colour, shades and way of
 * facing, so nothing is seen of it but the line of the lashes. Its edge is
 * pulled over the ball by one joint; its rim stays.
 */
function lidsOf(f, R, s, nest, q, touch) {
  const r = f.eye, wide = r * 0.95, high = r * f.tall, cols = q < 0.7 ? 8 : 12, rows = q < 0.7 ? 3 : 4, near = 0.009, turn = [Math.cos(s * f.slant), Math.sin(s * f.slant)];
  const bow = (x) => Math.max(0, 1 - (x / wide) ** 2) ** 0.6;
  const spot = (x, k) => { const y = k * high * bow(x); return [s * f.eyeX + x * turn[0] - y * turn[1], f.eyeY + x * turn[1] + y * turn[0]]; };
  const skinZ = (x, y) => skinAt(f, x, y, false);
  // How far forward the ball is at a place of the face (nothing where it is not).
  nest.updateMatrix(); const back = nest.matrix.clone().invert(), O = new THREE.Vector3(), D = new THREE.Vector3();
  const ballZ = (x, y) => {
    O.set(x * R, y * R, 0).applyMatrix4(back); D.set(x * R, y * R, R).applyMatrix4(back).sub(O);
    const a = D.dot(D), b = O.dot(D), c = O.dot(O) - (r * R) ** 2, d = b * b - a * c;
    return d < 0 ? -9 : (-b + Math.sqrt(d)) / a;
  };
  let deep = 0;
  for (let i = -4; i <= 4; i += 1) for (let j = -4; j <= 4; j += 1) { const [x, y] = spot((i / 4) * wide * 0.98, j / 4); deep = Math.max(deep, ballZ(x, y) - skinZ(x, y) + 0.012); }
  const tone = (y) => 0.94 + 0.09 * ((y / f.long + 1) / 2);
  const one = (rest, rim, lashes) => {
    const X = (j) => -Math.cos((j / cols) * Math.PI) * wide, share = [], line = [], normal = [];
    const pull = (x, y, k) => [k * HELD, Math.min(1 - k * HELD, 0.9 * bell(x - s * 0.47, y + 0.29, 0.17, 0.12)), 0];
    const at = (i, j) => {
      const x0 = X(j), k = rest < rim ? i / rows : 1 - i / rows, [x, y] = spot(x0, mix(rim, rest, k));
      share.push(...pull(x, y, k * bow(x0)));
      const z = touch(x * R, y * R, N); normal.push(N.x, N.y, N.z);
      return [x * R, y * R, z + near * R];
    };
    const g = net(rows, cols, at, { spread: [R * 5 * (wide / 3), R * 3 * (high / 3)], uv: (i, j) => { const k = rest < rim ? i / rows : 1 - i / rows, [x, y] = spot(X(j), mix(rim, rest, k)); return [x / 1.84 + 0.5, y / 1.84 + 0.5]; } });
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.computeBoundingBox();
    const part = { geometry: g, kind: 'skin', shade: [tone(g.boundingBox.min.y / R), tone(g.boundingBox.max.y / R)], print: { of: f.shades, own: true } };
    let lash = null;
    if (lashes) lash = net(1, cols, (i, j) => {
      const x0 = X(j), out = (s * x0 / wide + 1) / 2, e = bow(x0), [x, y] = spot(x0, rest), flick = f.lash * r * 0.2 * Math.exp(-(((out - 0.93) / 0.12) ** 2));
      const t = i ? r * (0.03 + 0.1 * e ** 0.8 * (0.75 + 0.35 * out)) : -r * 0.025 * e;
      line.push(...pull(x, y, e));
      return [(x + (i ? s * flick : 0)) * R, (y + t + (i ? flick * 0.55 : 0)) * R, (skinZ(x, y) + near + 0.012 + (i ? 0 : 0.004)) * R];
    });
    // How far forward the joint must be, for each place of the edge, so that no part of the lid is under the skin or the ball.
    const steps = 16, low = Math.min(rest, -OPEN), top = Math.max(rest, OPEN), overSkin = [], overBall = [];
    for (let n = 0; n <= steps; n += 1) {
      const edge = mix(low, top, n / steps); let a = 0, b = -9;
      for (let j = 1; j < 8; j += 1) for (let i = 1; i <= 4; i += 1) {
        const x0 = (j / 4 - 1) * wide, k = i / 4, w = k * bow(x0), [x1, y1] = spot(x0, mix(rim, rest, k)), [x, y] = spot(x0, mix(rim, rest, k) + k * (edge - rest)), z = skinZ(x1, y1);
        a = Math.max(a, (skinZ(x, y) - z) / w); b = Math.max(b, (ballZ(x, y) - z - near + r * 0.045) / w);
      }
      overSkin.push(a); overBall.push(b);
    }
    const read = (list, edge) => { const t = clamp((edge - low) / (top - low), 0, 1) * steps, i = Math.min(steps - 1, Math.floor(t)); return mix(list[i], list[i + 1], t - i); };
    const put = (joint, edge, sink) => { const d = ((edge - rest) * high) / HELD; joint.position.set(-d * turn[1] * R, d * turn[0] * R, (Math.max(read(overSkin, edge), read(overBall, edge) - sink) / HELD) * R); };
    return { skin: part, lash, share: Float32Array.from(share), line: Float32Array.from(line), put };
  };
  return { upper: one(SHUT, 1.02, true), lower: one(HAPPY, -1.02, false), deep };
}

/** Asks a face that is made already: how far forward is it at x, y, and (into `n`) which way does it look there? */
function toucher(g) {
  const p = g.getAttribute('position'), m = g.getAttribute('normal'), list = [];
  for (let i = 0; i < g.index.count; i += 3) { const t = [0, 1, 2].map((k) => g.index.getX(i + k)); if (t.every((k) => p.getZ(k) > 0 && m.getZ(k) > 0)) list.push(t); }
  return (x, y, n) => {
    for (const [a, b, c] of list) {
      const ax = p.getX(a), ay = p.getY(a), bx = p.getX(b) - ax, by = p.getY(b) - ay, cx = p.getX(c) - ax, cy = p.getY(c) - ay, d = bx * cy - by * cx;
      if (Math.abs(d) < 1e-12) continue;
      const u = ((x - ax) * cy - (y - ay) * cx) / d, v = (bx * (y - ay) - by * (x - ax)) / d, w = 1 - u - v;
      if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
      n.set(0, 0, 0); for (const [k, s] of [[a, w], [b, u], [c, v]]) n.addScaledVector(T.fromBufferAttribute(m, k), s);
      n.normalize(); return w * p.getZ(a) + u * p.getZ(b) + v * p.getZ(c);
    }
    n.set(0, 0, 1); return 0;
  };
}

/** An ear: a soft rim, a fold inside it, and the lobe. */
function ear(s, f, R, skin, q) {
  const r = f.ear * R, dark = new THREE.Color(skin).lerp(new THREE.Color('#b04a34'), 0.3).multiplyScalar(0.86);
  const shape = (rings, color) => {
    const n = Math.max(8, Math.round(13 * q));
    const g = net(rings.length - 1, n, (i, j) => { const a = (j / n) * TAU, [k, h] = rings[i], w = 0.68 + 0.14 * Math.sin(a); return [Math.cos(a) * r * w * k, Math.sin(a) * r * 1.12 * k - (k < 0.7 ? r * 0.05 : 0), h * r]; }, { ring: true, spread: [r * 5, r] });
    return { geometry: g, matrix: place(s * R * 0.965 * f.broad, -R * 0.09, -R * 0.06, { ry: s * 1.02, rz: -s * 0.1 }), color, kind: 'skin', shade: [0.94, 1.04] };
  };
  return [shape([[0.6, -0.3], [0.94, -0.05], [1.0, 0.12], [0.93, 0.25], [0.8, 0.22], [0.7, 0.1]], skin), shape([[0.74, 0.12], [0.55, 0.1], [0.42, 0.17], [0.26, 0.02], [0.02, -0.02]], dark)];
}

/* ------------------------------------------------------------- the hair -- */

/** A lock of hair: a tapered soft band along places over the skull, each [x, y, z, how far over the skin]. `wide`, `thick` in R. */
function lock(f, R, line, wide, thick, color, { steps = 6, sides = 5, end = 0.08, root = 0.55, shade = [0.85, 1.25] } = {}) {
  const pts = line.map(([x, y, z, up]) => { const l = Math.hypot(x, y, z), p = skinAlong(f, x / l, y / l, z / l, true); return new THREE.Vector3(...p).multiplyScalar(1 + up); });
  const curve = new THREE.CatmullRomCurve3(pts), long = curve.getLength() * R, frames = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps, p = curve.getPoint(t), d = curve.getTangent(t); N.copy(p).normalize(); S.crossVectors(d, N).normalize(); N.crossVectors(S, d).normalize();
    const w = t < 0.35 ? mix(root, 1, smooth(t / 0.35)) : mix(1, end, smooth((t - 0.35) / 0.65) * 0.75 + ((t - 0.35) / 0.65) * 0.25);
    frames.push({ p, n: N.clone(), s: S.clone(), w });
  }
  const g = net(steps, sides, (i, j) => { const { p, n, s, w } = frames[i], a = (j / sides) * TAU, c = Math.cos(a) * wide * w, h = Math.sin(a) * thick * Math.sqrt(w); return [(p.x + s.x * c + n.x * h) * R, (p.y + s.y * c + n.y * h) * R, (p.z + s.z * c + n.z * h) * R]; }, { ring: true, spread: [wide * R * 4, long] });
  return { geometry: g, color, shade, kind: 'hair' };
}

/**
 * Hair that is parted and combed to the sides: on each side from the parting
 * over the head to where it is gathered (`to`, a direction). `front` is how high the
 * hairline is (an angle up from straight ahead), `nape` how far down it goes behind.
 */
function parted(f, R, color, q, { to, front = 0.62, nape = 3.7, lift = 0.075, cut = 0.96 }) {
  const parts = [];
  for (const s of [-1, 1]) {
    const pole = new THREE.Vector3(s * to[0], to[1], to[2]).normalize(), rows = Math.max(5, Math.round(8 * q * (f.fineHair ?? 1))), cols = Math.max(10, Math.round(22 * q * (f.fineHair ?? 1)));
    const at = (i, j) => {
      const phi = mix(front, nape, (j / cols) ** 1.15), t = i / rows, mid = V.set(0, Math.sin(phi), Math.cos(phi));
      const angle = Math.acos(clamp(mid.dot(pole), -1, 1)) * cut * t, axis = S.crossVectors(mid, pole).normalize();
      mid.applyAxisAngle(axis, angle);
      const edge = smooth((phi - front) / 0.2), groove = smooth(t / 0.13), end = smooth((1 - t) / 0.12);
      const wave = 0.012 * Math.sin(phi * 15 + s) * smooth(t * 3);
      const up = 0.006 + (lift * mix(0.35, 1, groove) + wave) * mix(0.12, 1, edge) * mix(0.75, 1, end);
      const p = skinAlong(f, mid.x, mid.y, mid.z, true);
      return p.map((v) => v * R * (1 + up));
    };
    parts.push({ geometry: net(rows, cols, at, { spread: [R * 2.6, R * 1.4] }), color, shade: [0.8, 1.35], kind: 'hair' });
  }
  return parts;
}

/** Short hair: from the crown down to a hairline that goes high over the forehead, down before the ear, round it and down to the nape. */
function cropped(f, R, color, q, { front = 0.56, temple = 0.3, side = -0.12, nape = -0.56, lift = 0.07, crown = [0, 1, -0.25] }) {
  const top = new THREE.Vector3(...crown).normalize(), rows = Math.max(5, Math.round(7 * q * (f.fineHair ?? 1))), cols = Math.max(14, Math.round(28 * q * (f.fineHair ?? 1))), X = new THREE.Vector3(1, 0, 0), Zed = new THREE.Vector3().crossVectors(X, top).normalize();
  /** How low the hair comes at an angle round the head: 0 is the front, 1 the back. */
  const low = (a) => { const k = Math.abs(a) / Math.PI; const go = (a0, b0) => smooth((k - a0) / (b0 - a0)); return front - 0.03 * go(0, 0.24) + (temple - front + 0.03) * go(0.2, 0.33) + (side - temple) * go(0.31, 0.39) + (0.1 - side) * go(0.4, 0.48) + (nape - 0.1) * go(0.52, 0.68); };
  const at = (i, j) => {
    const a = (j / cols) * TAU - Math.PI, t = i / rows, y1 = low(a) + 0.022 * Math.sin(a * 11 + 1) * Math.sin(a * 4.3) + 0.012 * Math.sin(a * 23);
    // Down along the head from the crown until the hairline's height is met.
    V.copy(Zed).multiplyScalar(Math.cos(a)).addScaledVector(X, Math.sin(a));
    let lo = 0, hi = 2.6; for (let n = 0; n < 14; n += 1) { const m = (lo + hi) / 2; if (Math.cos(m) * top.y + Math.sin(m) * V.y > y1) lo = m; else hi = m; }
    const m = lo * t; T.copy(top).multiplyScalar(Math.cos(m)).addScaledVector(V, Math.sin(m)).normalize();
    const edge = smooth((1 - t) / 0.2), bump = 0.01 * Math.sin(a * 13) * smooth(t * 2);
    const up = 0.004 + 0.026 * smooth((Math.abs(a) / Math.PI - 0.5) / 0.15) + (lift + bump) * mix(0.14, 1, edge), p = skinAlong(f, T.x, T.y, T.z, true);
    return p.map((v) => v * R * (1 + up));
  };
  return { geometry: net(rows, cols, at, { ring: true, spread: [R * 4, R * 1.5] }), color, shade: [0.78, 1.3], kind: 'hair' };
}

/** The hair of each: everybody's is done in their own way. */
function hairOf(style, f, R, color, ribbon, q) {
  const L = (line, wide, thick, how) => lock(f, R, line, wide, thick, color, { steps: q < 0.7 ? 4 : 6, sides: q < 0.7 ? 4 : 5, ...how }), parts = [];
  const flower = (x, y, z, r, petal, heart) => {
    for (let i = 0; i < 5; i += 1) { const a = (i / 5) * TAU; parts.push({ geometry: new THREE.SphereGeometry(R * r * 0.62, 6, 4), matrix: place(R * (x + 0.75 * r * Math.cos(a)), R * (y + 0.75 * r * Math.sin(a)), R * z, { sz: 0.55 }), color: petal, kind: 'fine' }); }
    parts.push({ geometry: new THREE.SphereGeometry(R * r * 0.42, 6, 4), matrix: place(R * x, R * y, R * (z + r * 0.35)), color: heart, kind: 'fine' });
  };
  /** Short hairs of unlike length along the front, so that no hairline is a ruled one. */
  const strands = (y, wide, n, lean, long = 1) => { for (let i = 0; i < n; i += 1) { const odd = (m) => { const v = Math.sin(i * m + n) * 437.58; return v - Math.floor(v); }, k = ((i + 0.6 * odd(12.9) - 0.3) / (n - 1)) * 2 - 1, x = k * wide, d = (0.015 + 0.11 * odd(78.2)) * long, top = y - 0.09 * k * k, z = Math.sqrt(Math.max(0.1, 1 - x * x - top * top)); parts.push(L([[x - lean * 0.06, top + 0.16, z - 0.09, 0.055], [x, top + 0.04, z, 0.05], [x + lean * 0.09, top - d, z + 0.03, 0.012]], 0.075 + 0.05 * odd(37.7), 0.02, { steps: 3, sides: 4, end: 0.12, root: 0.9, shade: [0.9, 1.05] })); } };
  if (style === 'plaits') {
    parts.push(...parted(f, R, color, q, { to: [1, -0.27, -0.2], front: 0.6, nape: 3.95 }));
    // A few short hairs that never stay in the plait.
    for (const s of [-1, 1]) parts.push(
      L([[s * 0.1, 0.62, 0.8, 0.05], [s * 0.3, 0.5, 0.82, 0.075], [s * 0.52, 0.34, 0.8, 0.05], [s * 0.62, 0.2, 0.78, 0.03]], 0.085, 0.03),
      L([[s * 0.55, 0.52, 0.65, 0.07], [s * 0.78, 0.26, 0.58, 0.07], [s * 0.88, 0.0, 0.46, 0.04], [s * 0.86, -0.2, 0.42, 0.03]], 0.06, 0.026),
    );
    parts.push(L([[0.02, 0.68, 0.74, 0.05], [-0.05, 0.56, 0.84, 0.07], [-0.13, 0.42, 0.9, 0.03]], 0.035, 0.018));
  } else if (style === 'bun') {
    // Parted, drawn back over the ears to a round bun low behind, with a string of jasmine round it.
    parts.push(...parted(f, R, color, q, { to: [0.9, -0.36, -0.42], front: 0.56, nape: 4.0, lift: 0.08, cut: 0.98 }));
    parts.push({ geometry: new THREE.SphereGeometry(R * 0.4, 12, 9), matrix: place(0, R * 0.42, -R * 1.02, { sz: 0.8 }), color, shade: [0.8, 1.3], kind: 'hair' });
    for (let i = 0; i < 13; i += 1) { const a = -0.5 + (i / 12) * (Math.PI + 1.0), r = 0.45; parts.push({ geometry: new THREE.SphereGeometry(R * 0.075, 6, 4), matrix: place(R * r * Math.cos(a), R * (0.46 + r * Math.sin(a)), -R * (0.86 - 0.03 * (i % 2))), color: i % 4 === 3 ? ribbon : '#fffaf0', kind: 'fine' }); }
    // From the bun the string comes forward over the side of her head.
    for (let i = 0; i < 8; i += 1) { const a = mix(0.5, 1.22, i / 7), p = skinAlong(f, Math.sin(a) * 0.98, Math.cos(a) * 0.98, 0.2, true), l = Math.hypot(...p); parts.push({ geometry: new THREE.SphereGeometry(R * (i % 2 ? 0.062 : 0.078), 6, 4), matrix: place(p[0] * R * (1 + 0.1 / l), p[1] * R * (1 + 0.1 / l), p[2] * R * (1 + 0.1 / l), { rz: i }), color: i === 3 || i === 6 ? ribbon : '#fffaf0', kind: 'fine' }); }
  } else if (style === 'bunches') {
    // Two high bunches with bands.
    parts.push(...parted(f, R, color, q, { to: [0.98, 0.0, -0.22], front: 0.58, nape: 3.9, cut: 0.96 }));
    for (const s of [-1, 1]) {
      const c = [s * 0.98, 0.05, -0.22];
      parts.push({ geometry: new THREE.TorusGeometry(R * 0.13, R * 0.055, 5, 10), matrix: place(R * c[0] * 1.08, R * c[1] * 1.08, R * c[2], { ry: s * 1.2, rx: -0.4 }), color: ribbon, kind: 'fine' });
      for (const [dx, dy, dz, w] of [[0.36, 0.16, 0.0, 0.17], [0.42, -0.02, 0.1, 0.16], [0.34, -0.06, -0.14, 0.16]]) parts.push(L([[c[0], c[1], c[2], 0.0], [c[0] + s * dx * 0.5, c[1] + 0.12 + dy * 0.5, c[2] + dz * 0.5, 0.26], [c[0] + s * dx, c[1] + dy - 0.1, c[2] + dz, 0.42], [c[0] + s * dx * 0.95, c[1] + dy - 0.55, c[2] + dz, 0.36]], w, w * 0.8, { root: 0.4 }));
    }
    for (const s of [-1, 1]) parts.push(L([[s * 0.06, 0.66, 0.78, 0.05], [s * 0.24, 0.5, 0.84, 0.075], [s * 0.4, 0.3, 0.86, 0.03]], 0.1, 0.03));
  } else if (style === 'swept') {
    // A boy's hair, brushed to one side, with a tuft that will not lie down.
    parts.push(cropped(f, R, color, q, { front: 0.6 })); strands(0.6, 0.56, 7, 1);
    [[-0.42, 0.02, 0.3, 0.5], [-0.34, 0.22, 0.5, 0.44], [-0.2, 0.4, 0.66, 0.42], [-0.02, 0.56, 0.78, 0.38], [0.16, 0.7, 0.86, 0.32]].forEach(([x, x1, x2, y2], i) => parts.push(L([[x - 0.08, 0.86, 0.36 - 0.03 * i, 0.06], [x + 0.06, 0.82, 0.62, 0.13], [mix(x, x2, 0.55), 0.68, 0.76, 0.13], [x2, y2 + 0.06, 0.8 - 0.1 * i * 0.5, 0.05]], 0.17, 0.065, { end: 0.12 })));
    parts.push(L([[-0.5, 0.78, 0.36, 0.05], [-0.62, 0.66, 0.5, 0.1], [-0.68, 0.46, 0.6, 0.04]], 0.13, 0.05));
    for (const [x, up, z] of [[0.06, 0.24, -0.34], [0.16, 0.2, -0.26], [-0.04, 0.17, -0.3]]) parts.push(L([[x * 0.5, 0.95, -0.25, 0.03], [x, 0.95, z, up * 0.7], [x * 2.6, 0.95, z - 0.04, up]], 0.06, 0.04, { steps: 3 }));
  } else if (style === 'straight') {
    // Straight hair with a fringe.
    parts.push(cropped(f, R, color, q, { front: 0.6, lift: 0.085 }));
    for (let i = 0; i < 7; i += 1) { const k = i / 3 - 1, x = k * 0.62; parts.push(L([[x * 0.4, 0.9, 0.3, 0.07], [x * 0.8, 0.78, 0.62, 0.115], [x * 1.05, 0.4 - 0.06 * Math.abs(k) + 0.04 * (i % 2), 0.86 - 0.22 * Math.abs(k), 0.05]], 0.15, 0.05, { end: 0.3, steps: 4 })); }
  } else if (style === 'crew') parts.push(cropped(f, R, color, q, { front: 0.53, temple: 0.42, side: 0.0, lift: 0.045 })), strands(0.55, 0.6, 7, 0.6, 0.6);
  else if (style === 'neat') {
    // A man's hair, parted at the side and combed over.
    parts.push(cropped(f, R, color, q, { front: 0.58, temple: 0.36 })); strands(0.58, 0.55, 7, 0.8);
    parts.push(L([[-0.46, 0.76, 0.6, 0.05], [-0.1, 0.8, 0.7, 0.14], [0.36, 0.7, 0.72, 0.13], [0.74, 0.44, 0.58, 0.04]], 0.19, 0.07, { end: 0.2 }), L([[-0.44, 0.7, 0.66, 0.04], [-0.12, 0.7, 0.78, 0.11], [0.24, 0.62, 0.8, 0.1], [0.56, 0.46, 0.72, 0.03]], 0.12, 0.05, { end: 0.15 }));
    for (let i = 0; i < 5; i += 1) { const x = -0.4 + i * 0.04; parts.push(L([[x, 0.88, 0.5 - i * 0.2, 0.06], [x + 0.32, 0.9, 0.52 - i * 0.2, 0.14], [x + 0.72, 0.72, 0.5 - i * 0.18, 0.12], [x + 1.02, 0.42, 0.42 - i * 0.16, 0.05]], 0.17, 0.06, { end: 0.25 })); }
    parts.push(L([[-0.46, 0.84, 0.42, 0.05], [-0.62, 0.7, 0.4, 0.1], [-0.8, 0.42, 0.34, 0.05]], 0.17, 0.05, { end: 0.3 }));
  } else if (style === 'old') {
    // Thin white hair: gone from the top of the forehead, soft round the sides.
    parts.push(cropped(f, R, color, q, { front: 0.82, temple: 0.46, lift: 0.045 }));
    for (const s of [-1, 1]) for (const [y, z, w] of [[0.5, 0.3, 0.13], [0.34, 0.12, 0.14], [0.16, -0.08, 0.14], [0.0, -0.3, 0.14]]) parts.push(L([[s * 0.7, y + 0.3, z + 0.08, 0.04], [s * 0.88, y + 0.1, z - 0.02, 0.1], [s * 0.94, y - 0.14, z - 0.14, 0.06]], w, 0.045, { end: 0.25 }));
    for (let i = 0; i < 4; i += 1) parts.push(L([[-0.5 + i * 0.06, 0.8, 0.44 - i * 0.16, 0.02], [-0.1 + i * 0.05, 0.96, 0.42 - i * 0.16, 0.07], [0.42, 0.84, 0.36 - i * 0.16, 0.04]], 0.075, 0.025, { end: 0.3 }));
  } else if (style === 'capped') parts.push(cropped(f, R, color, q, { front: 0.6, temple: 0.34, lift: 0.05 }));
  // `face.part`: the skin seen in the parting, a thin line of this colour from the brow over the crown.
  if (f.part) parts.push(L([0.66, 0.85, 1.1, 1.4, 1.75, 2.1].map((a) => [0.004 * Math.sin(a * 9), Math.sin(a), Math.cos(a), 0.034]), 0.017, 0.012, { steps: 12, color: f.part, shade: [1, 1.1], end: 0.4, root: 0.4 }));
  // `face.wisps`: a few loose hairs along the front, as thin as hairs are.
  if (f.wisps) for (const s of [-1, 1]) for (let i = 0; i < f.wisps; i += 1) {
    const odd = (m) => { const v = Math.sin(i * m + s * 3.7) * 437.58; return v - Math.floor(v); }, turn = 0.1 + 1.15 * ((i + 0.7 * odd(12.9)) / f.wisps), pole = new THREE.Vector3(s, -0.27, -0.2).normalize();
    const spot = (phi, a, up) => { const v = new THREE.Vector3(0, Math.sin(phi), Math.cos(phi)); v.applyAxisAngle(new THREE.Vector3().crossVectors(v, pole).normalize(), a); return [v.x, v.y, v.z, up]; };
    parts.push(L([spot(0.86, turn, 0.07), spot(0.66, turn + 0.04, 0.05), spot(0.52 - 0.12 * odd(5.3), turn + 0.12 + 0.1 * odd(8.1), 0.018)], 0.011 + 0.008 * odd(37.7), 0.008, { steps: 4, sides: 3, end: 0.05, root: 0.7, shade: [0.9, 1.05] }));
  }
  return as('hair', parts);
}

/* ------------------------------------------------------------- feelings -- */

/** Where the four joints of a mouth go from half open: its corners [out, up], the middle of the upper and the lower lip, how far the jaw drops, and how the cheeks rise. */
const MOUTHS = {
  smile: { out: 0.1, up: 0.12, top: -0.086, bottom: 0.014, jaw: 0, cheek: 0.7 },
  laugh: { out: 0.085, up: 0.085, top: -0.07, bottom: -0.12, jaw: 0.85, cheek: 1 },
  oh: { out: -0.115, up: -0.02, top: -0.012, bottom: -0.05, jaw: 0.6, cheek: 0 },
  // Lips that lie on each other, the corners up.
  soft: { out: 0.05, up: 0.082, top: -0.082, bottom: 0.079, jaw: 0, cheek: 0.55 },
  sad: { out: -0.055, up: -0.05, top: -0.066, bottom: 0.078, jaw: 0, cheek: 0 },
  // For the feelings lesson: a pout with full cheeks, a small worried mouth, a gasp, a yawn, a breath let out.
  pout: { out: -0.085, up: -0.075, top: -0.06, bottom: 0.062, jaw: 0, cheek: 0.1, puff: 1 },
  worry: { out: -0.07, up: -0.04, top: -0.05, bottom: 0.03, jaw: 0.2, cheek: 0 },
  gasp: { out: -0.09, up: -0.02, top: 0.012, bottom: -0.1, jaw: 1.1, cheek: 0 },
  yawn: { out: -0.075, up: -0.01, top: 0.03, bottom: -0.15, jaw: 1.6, cheek: 0.35 },
  blow: { out: -0.14, up: -0.01, top: -0.035, bottom: 0.0, jaw: 0.25, cheek: 0.1, puff: 0.6 },
};
/** The brows: how far up, and how far their inner ends go up (tilt). */
const BROWS = { smile: [0.0, 0], soft: [0.0, 0], laugh: [0.045, 0.04], oh: [0.1, 0.1], sad: [0.035, 0.36], pout: [-0.065, -0.56], worry: [0.085, 0.3], gasp: [0.15, 0.06], yawn: [0.07, 0.16], blow: [0.02, 0.05] };
/** How far the upper lid is down and the lower lid up. */
const EYES = { open: [0, 0], happy: [0.3, 1], shut: [1, 0.3], wide: [0, 0], heavy: [0.56, 0.12], cross: [0.2, 0.25] };
const KEYS = ['lid', 'low', 'out', 'up', 'top', 'bottom', 'jaw', 'cheek', 'brow0', 'brow1', 'tilt', 'gx', 'gy', 'puff', 'wide'];

/**
 * The whole head but what swings: gives { meshes, joints }. The meshes hang on
 * `skull` when they are given back.
 */
export function headOf(skull, spec, q) {
  const R = spec.head, f = { ...PLAIN, ...spec.face, bald: spec.hair === 'old' }, skin = spec.skin, rig = { f, R, eyes: [], nests: [], glints: [], lids: [], lows: [], lidded: [], brows: [] };
  const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x * R, y * R, z * R); parent.add(g); return g; };
  const hang = (on, parts) => { const m = finished(parts, { casts: false }); on.add(m); return m; };

  // The skin: the jaw goes down with an open mouth, and the cheeks rise in a smile.
  rig.jaw = joint(skull, 0, -0.12, 0); rig.cheeks = [-1, 1].map((s) => joint(skull, s * 0.5, -0.3, 0.7));
  const face = hang(skull, [skullSkin(f, R, skin, q, spec)]), touch = toucher(face.geometry);
  {
    const p = face.geometry.getAttribute('position'), share = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i += 1) {
      const x = p.getX(i) / R, y = p.getY(i) / R, z = p.getZ(i) / R;
      if (z < -0.1) continue;
      share[i * 3] = smooth((f.mouthY + 0.02 - y) / 0.2) * smooth((z + 0.1) / 0.4);
      for (const s of [0, 1]) share[i * 3 + 1 + s] = 0.9 * bell(x - (s ? 1 : -1) * 0.47, y + 0.29, 0.17, 0.12) * (1 - share[i * 3]);
    }
    face.userData.pull = { joints: [rig.jaw, ...rig.cheeks], share };
  }
  hang(skull, [...ear(-1, f, R, skin, q), ...ear(1, f, R, skin, q), ...hairOf(spec.hair, f, R, spec.locks, spec.ribbon, q)]);

  // The eyes: a round ball, a little flattened, that turns in its socket under two lids.
  const r = f.eye, flat = 0.5, long = q < 0.7 ? 9 : 13;
  for (const s of [-1, 1]) {
    const z = skinAt(f, s * f.eyeX, f.eyeY), nest = joint(skull, s * f.eyeX, f.eyeY, z - r * flat * 0.45);
    nest.rotation.set(0, s * 0.3, s * f.slant); nest.scale.set(1, f.tall, flat);
    const ball = joint(nest, 0, 0, 0), g = new THREE.SphereGeometry(r * R, long, q < 0.7 ? 6 : 8, 0, TAU, 0, Math.PI * 0.56); g.rotateX(Math.PI / 2);
    const p = g.getAttribute('position'), uv = g.getAttribute('uv');
    for (let i = 0; i < p.count; i += 1) uv.setXY(i, p.getX(i) / (r * R) * 0.499 + 0.5, p.getY(i) / (r * R) * 0.499 + 0.5);
    hang(ball, [{ geometry: g, color: '#ffffff', kind: 'eye', print: { of: f.iris, own: true } }]);
    // The light in the eye does not turn with it.
    const glint = joint(nest, 0, 0, 0); rig.glints.push(glint);
    hang(glint, [[0.3, 0.33, 0.13], [-0.26, -0.27, 0.065]].map(([x, y, size]) => { const zz = Math.sqrt(1 - x * x - y * y) * 1.03; return { geometry: new THREE.CircleGeometry(size * r * R, 9), matrix: place(x * r * R, y * r * R, zz * r * R, { rx: -y * 0.9, ry: x * 0.9 }), color: '#ffffff', kind: 'plastic' }; }));
    const lids = lidsOf(f, R, s, nest, q, touch);
    const upper = joint(skull, 0, 0, 0), lower = joint(skull, 0, 0, 0), cheek = rig.cheeks[s < 0 ? 0 : 1];
    for (const [on, { skin: part, lash, share, line }] of [[upper, lids.upper], [lower, lids.lower]]) {
      hang(skull, [{ ...part, color: skin }]).userData.pull = { joints: [on, cheek, cheek], share };
      if (lash) hang(skull, [{ geometry: lash, color: '#20120c', kind: 'plain' }]).userData.pull = { joints: [on, cheek, cheek], share: line };
    }
    rig.lidded.push(lids); nest.userData.z = nest.position.z;
    rig.eyes.push(ball); rig.nests.push(nest); rig.lids.push(upper); rig.lows.push(lower);

    // The brow: short hairs in a soft bow, thick within and thin without.
    const bx = s * (f.eyeX + 0.01), by = f.browY + f.eyeY, brow = joint(skull, bx, by, skinAt(f, bx, by)), n = q < 0.7 ? 5 : 8, z0 = skinAt(f, bx, by);
    const hair = net(3, n, (i, j) => {
      const k = (j / n) * 2 - 1, out = s * k, x = k * f.browLong, w = f.brow * (0.45 + 0.75 * smooth((1 - out) / 1.6)) * Math.sqrt(Math.max(0.05, 1 - Math.abs(k) ** 5));
      const e = [-1, -0.4, 0.4, 1][i], y = f.arch * (1 - (k - 0.25 * s) ** 2) - f.arch * 0.6 - out * f.browTilt + e * w;
      return [x * R, y * R, (skinAt(f, bx + x, by + y) - z0 + (Math.abs(e) < 0.9 ? 0.024 : 0.002)) * R];
    }, { spread: [0.035, f.browLong * R * 2], uv: (i, j) => [i / 3, j / n] });
    hang(brow, [{ geometry: hair, color: spec.brows ?? spec.locks, kind: 'hair', shade: [0.95, 1.1] }]);
    brow.userData = { s, z: brow.position.z }; rig.brows.push(brow);
  }

  // The mouth: one skin from lip to lip, with teeth and tongue between, pulled by its two corners and the middles of its lips.
  {
    const a = f.mouth, m = f.mouthY, H = 0.08, z0 = skinAt(f, 0, m), n = q < 0.7 ? 10 : 16, t = f.lips;
    const lipColor = new THREE.Color(f.lip ?? '#c4614f').lerp(new THREE.Color(skin), 0.22), deep = '#3c0f0e', teeth = '#fffaf0', tongue = '#d8646a';
    // [between the lips: 0 upper, 1 lower; over the lip (R); out from the skin (R); colour; kind]
    const strips = [
      [[0, t * 1.15, 0.002], [0, t * 0.75, 0.021], [0, t * 0.12, 0.027], [0, -0.004, 0.014]],
      [[0, 0, 0.014], [0.04, 0, 0.008]], [[0.03, 0, 0.012], [0.36, 0, 0.012]], [[0.36, 0, 0.008], [0.64, 0, 0.004]], [[0.6, 0, 0.007], [0.8, 0, 0.012], [1, 0, 0.012]],
      [[1, 0.004, 0.014], [1, -t * 0.2, 0.03], [1, -t * 0.95, 0.026], [1, -t * 1.5, 0.002]],
    ], paint = [lipColor, deep, teeth, deep, tongue, lipColor], kinds = ['lip', 'satin', 'plastic', 'satin', 'satin', 'lip'];
    const corners = [-1, 1].map((s) => joint(skull, s * a, m, z0)), lips = [H, -H].map((h) => joint(skull, 0, m + h, z0)), shares = [];
    const parts = strips.map((strip, k) => ({
      geometry: net(strip.length - 1, n, (i, j) => {
        const s = (j / n) * 2 - 1, [v, over, out] = strip[i], e = 1 - Math.abs(s) ** 2.4, x = s * a, bow = k === 0 && i < 2 ? 1 + 0.22 * Math.exp(-(((Math.abs(s) - 0.2) / 0.16) ** 2)) - 0.12 * Math.exp(-((s / 0.1) ** 2)) : 1;
        const y = m + H * e * (1 - 2 * v) + over * bow * Math.sqrt(e) * (k === 0 || k === 5 ? 1 : 0), narrow = k === 4 ? 0.8 : 1;
        shares.push(1 - e, e * (1 - v), e * v);
        return [x * narrow * R, y * R, (skinAt(f, x, y) + out * (0.25 + 0.75 * Math.sqrt(e))) * R];
      }, { spread: [a * R * 2, 0.03] }), color: paint[k], kind: kinds[k], shade: k === 0 ? [0.86, 1] : [1, 1],
    }));
    // Each half goes with its own corner; in the middle that pull is nil.
    const mesh = hang(skull, parts), p = mesh.geometry.getAttribute('position'), joints = [corners[0], corners[1], lips[0], lips[1]];
    mesh.userData.pull = { joints: [corners[0], lips[0], lips[1]], share: Float32Array.from(shares), other: { joint: corners[1], when: (i) => p.getX(i) > 0 } };
    // `face.softLips`: a lip has no drawn edge; it goes over into the skin.
    if (f.softLips) {
      const c = mesh.geometry.getAttribute('color'), own = new THREE.Color(skin), last = p.count - 4 * (n + 1), blend = (row, k) => { for (let j = 0; j <= n; j += 1) { const at = row + j; c.setXYZ(at, mix(c.getX(at), own.r, k), mix(c.getY(at), own.g, k), mix(c.getZ(at), own.b, k)); } };
      blend(0, 0.94); blend(n + 1, 0.3); blend(last + 2 * (n + 1), 0.3); blend(last + 3 * (n + 1), 0.94);
    }
    rig.mouth = { corners, lips, joints, z0, at: [[-a, m], [a, m], [0, m + H], [0, m - H]] };
    if (spec.moustache) {
      const big = spec.moustache.big ? 1 : 0, wide = big ? 0.29 : 0.23, thick = big ? 0.037 : 0.032, y0 = m + 0.168, list = [];
      const tuft = [-1, 1].map((s) => ({
        geometry: net(6, 5, (i, j) => {
          const u = i / 6, w = thick * (0.55 + 0.75 * Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.2))) * (1 - 0.75 * smooth((u - 0.6) / 0.4)), c = (j / 5) * TAU, x = s * (u * wide - 0.004), y = y0 - 0.045 * Math.sin(u * 2.2) + (big ? 0.03 : 0.015) * u * u + Math.cos(c) * w;
          list.push(0.4 * u * u, 0.25 * (1 - u * u), 0);
          return [x * R, y * R, (skinAt(f, x, y) + 0.03 + Math.sin(c) * w * 0.75) * R];
        }, { ring: true, spread: [0.05, wide * R] }), color: spec.moustache.color, kind: 'hair', shade: [0.85, 1.15],
      }));
      const hairs = hang(skull, tuft); hairs.userData.pull = { joints: [corners[0], lips[0], lips[1]], share: Float32Array.from(list), other: { joint: corners[1], when: (i) => hairs.geometry.getAttribute('position').getX(i) > 0 } };
    }
  }

  const more = [];
  if (spec.bindi) more.push({ geometry: new THREE.SphereGeometry(R * 0.042, 10, 6), matrix: place(0, R * (f.eyeY + 0.3), R * (skinAt(f, 0, f.eyeY + 0.3) + 0.004), { sz: 0.35 }), color: spec.bindi, kind: 'satin' });
  if (spec.earrings) for (const s of [-1, 1]) more.push({ geometry: new THREE.SphereGeometry(R * 0.05, 8, 6), matrix: place(s * R * 1.0, -R * 0.3, R * 0.03), color: spec.earrings, kind: 'brass' }, { geometry: new THREE.ConeGeometry(R * 0.075, R * 0.11, 9, 1), matrix: place(s * R * 1.0, -R * 0.4, R * 0.03), color: spec.earrings, kind: 'brass' });
  if (spec.glasses) {
    const zf = skinAt(f, f.eyeX, f.eyeY) + 0.1, rr = 0.225;
    for (const s of [-1, 1]) {
      more.push({ geometry: new THREE.TorusGeometry(R * rr, R * 0.014, 5, 22), matrix: place(s * R * f.eyeX, R * (f.eyeY - 0.015), R * zf, { ry: s * 0.2, sy: 0.92 }), color: spec.glasses, kind: 'steel' });
      const x0 = f.eyeX + rr * 0.95, z1 = zf - 0.05, dx = 1.0 - x0, dz = z1 + 0.05, len = Math.hypot(dx, dz);
      more.push({ geometry: new THREE.CylinderGeometry(R * 0.012, R * 0.012, R * len, 5), matrix: place(s * R * (x0 + dx / 2), R * 0.03, R * (z1 - dz / 2), { rx: Math.PI / 2, rz: s * Math.atan2(dx, dz) }), color: spec.glasses, kind: 'steel' });
    }
    more.push({ geometry: new THREE.TorusGeometry(R * 0.15, R * 0.013, 5, 9, Math.PI * 0.7), matrix: place(0, R * (f.eyeY - 0.07), R * (zf + 0.035), { rz: Math.PI * 0.15 }), color: spec.glasses, kind: 'steel' });
  }
  if (more.length) hang(skull, more);
  rig.hairy = Boolean(spec.moustache); rig.want = Object.fromEntries(KEYS.map((k) => [k, 0])); rig.now = null;
  return rig;
}

/** Say what a face should show: which eyes ('open', 'happy', 'shut', 'wide', 'heavy', 'cross'), which mouth (MOUTHS), and brows that go with another mouth than this one. */
export function look(who, eyes, mouth, brow = mouth) {
  const w = who.face.want, m = MOUTHS[mouth], [up, tilt] = BROWS[brow];
  w.puff = 0; w.wide = eyes === 'wide' ? 1 : 0;
  [w.lid, w.low] = EYES[eyes];
  // A smile reaches the eyes a little.
  if (eyes === 'open' && (mouth === 'smile' || mouth === 'soft')) w.low = 0.14;
  Object.assign(w, m); w.brow0 = up;
  // Under a moustache a smile must open a little more to be seen from far away.
  if (who.face.hairy && mouth === 'smile') { w.up += 0.02; w.bottom -= 0.04; w.jaw = 0.15; }
  w.brow1 = up; w.tilt = tilt;
}
/** One brow up: a question. */
export function wonder(who, much = 1) { const w = who.face.want; w.brow1 += 0.085 * much; w.brow0 -= 0.015 * much; }
/** Talking: the mouth opens and shuts as words do. */
export function speak(who, t, much = 1) {
  const w = who.face.want, k = Math.max(0, 0.55 + 0.45 * Math.sin(t * 13 + who.seed) + 0.3 * Math.sin(t * 7.7)) * much, round = 0.5 + 0.5 * Math.sin(t * 4.3 + who.seed * 2);
  w.top = mix(-0.08, -0.05, k); w.bottom = mix(0.03, -0.045, k); w.out = mix(0.09, -0.03, round * k); w.jaw = 0.5 * k;
}
/** Where the eyes look: -1 is the figure's own -x side, 1 its +x; `up` likewise. */
export function gaze(who, side = 0, up = 0) { const w = who.face.want; w.gx = clamp(side, -1, 1); w.gy = clamp(up, -1, 1); }

const EYE = new THREE.Vector3();
/** Turn the eyes, `much` of the way, to a place in the room (the head must already be as it will be). */
export function glance(who, x, y, z, much = 1) {
  if (much <= 0) return;
  who.skull.updateWorldMatrix(true, false);
  who.skull.worldToLocal(EYE.set(x, y, z)); EYE.y -= who.face.f.eyeY * who.R;
  const w = who.face.want, far = Math.max(0.02, EYE.z - who.R * 0.8), k = smooth(much);
  w.gx = mix(w.gx, clamp(Math.atan2(EYE.x, far) / 0.55, -1, 1), k); w.gy = mix(w.gy, clamp(Math.atan2(EYE.y, Math.hypot(far, EYE.x)) / 0.4, -1, 1), k);
}

/** Bring a face to what it should show, `dt` seconds on; at once if `dt` is long or it was not seen before. */
export function feel(who, dt, T) {
  const rig = who.face, { want, f, R } = rig;
  if (!rig.now || dt > 0.4) rig.now = { ...want };
  const now = rig.now, quick = 1 - Math.exp(-dt * 11), eye = 1 - Math.exp(-dt * 22);
  for (const k of KEYS) now[k] += (want[k] - now[k]) * (k[0] === 'g' ? eye : quick);
  // Eyes are never quite still: every second or so they dart a very little.
  const beat = T * (0.8 + 0.3 * ((who.seed * 0.7) % 1)) + who.seed * 5, spot = (n) => { const v = Math.sin(n * 91.7 + who.seed * 13.1) * 43758.5; return (v - Math.floor(v)) * 2 - 1; }, n = Math.floor(beat), dart = smooth((beat - n) / 0.05);
  const gx = clamp(now.gx + 0.1 * mix(spot(n - 1), spot(n), dart), -1.1, 1.1), gy = clamp(now.gy + 0.06 * mix(spot(n + 40), spot(n + 41), dart), -1, 1);
  const b = who.blink ?? 0, lid = Math.max(now.lid - gy * 0.12, b), low = Math.max(now.low, b * 0.3);
  for (let i = 0; i < 2; i += 1) {
    const s = i ? 1 : -1;
    // The eye's own middle looks a little inward, so both meet on what they look at.
    rig.eyes[i].rotation.set(-gy * 0.36, gx * 0.5 - s * 0.24, 0);
    // Where the edges of the two lids are now. They meet and never cross.
    const L = rig.lidded[i], open = now.wide * (1 - b), under = mix(-OPEN, HAPPY, clamp(low, 0, 1)) - 0.1 * open, over = Math.max(under - 0.02, mix(OPEN, SHUT, clamp(lid, 0, 1)) + 0.16 * open);
    // As they come together the ball goes back behind them, and its light is gone.
    const gap = clamp((over - under) / (OPEN * 1.4), 0, 1), sink = L.deep * (1 - gap) ** 0.8;
    rig.glints[i].scale.setScalar(Math.max(0.001, smooth(gap * 1.6))); rig.nests[i].position.z = rig.nests[i].userData.z - sink * R;
    L.upper.put(rig.lids[i], over, sink); L.lower.put(rig.lows[i], under, sink);
    const brow = rig.brows[i], up = (i ? now.brow1 : now.brow0) - 0.03 * b - 0.02 * now.low;
    brow.position.y = (f.browY + f.eyeY + up) * R; brow.position.z = brow.userData.z - up * 0.42 * R; brow.rotation.z = -s * now.tilt;
    const c = rig.cheeks[i]; c.position.y = (-0.3 + 0.05 * now.cheek) * R; c.position.z = (0.7 + 0.03 * now.cheek) * R; c.position.x = s * (0.5 + 0.015 * now.cheek) * R;
    if (now.puff) { c.position.x += s * 0.1 * now.puff * R; c.position.z += 0.1 * now.puff * R; c.position.y -= 0.02 * now.puff * R; }
  }
  rig.jaw.rotation.x = 0.17 * now.jaw;
  const m = rig.mouth, goes = [[-now.out, now.up], [now.out, now.up], [0, now.top], [0, now.bottom]];
  goes.forEach(([dx, dy], i) => { const [x, y] = m.at[i]; m.joints[i].position.set((x + dx) * R, (y + dy) * R, (m.z0 + skinAt(f, x + dx, y + dy) - skinAt(f, x, y) - (i === 3 ? 0.03 * now.jaw : 0)) * R); });
}
export { net, skinAlong, skinAt };
