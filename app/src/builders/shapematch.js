/**
 * The shapes lesson, drawn (tools/build/shapes.js lays it out): one plain
 * page, a low table, and on it ONE idea a child must see thirty times over:
 * the clock IS a circle.
 *
 *   tintpage     the page: one soft colour all round, a new one for each shape
 *   shapetable   the low table everything stands on
 *   shapeshow    what is on the table in one step:
 *                  hello   the ten shapes, each with a face, popping up in turn
 *                  name    one shape, big, drawing its own bold outline
 *                  thing   a real thing of that shape, big, in the middle; the
 *                          shape itself stands small at the left and THROWS
 *                          ITS OUTLINE over: the outline lifts off the shape,
 *                          flies across, turns if it must and lies down on
 *                          the thing's own edge. The things already named
 *                          wait small at the right, each still wearing its
 *                          outline, so the family of three builds up.
 *
 * Every thing is made here from the outline it teaches (shapes.js draws the
 * ten outlines; a thing's body is that outline given thickness, or for an egg
 * and a lemon a ball squashed to it), so the outline that lands on it fits to
 * the millimetre: no model to trace round.
 * A thing is drawn in the outline's own units, about one unit across, facing
 * +z, and the step that shows it says how many metres a unit is.
 *
 * Everything that moves is a plain sum of the step's clock
 * (lesson-seconds.js): every headset sees the outline land at the same
 * moment, and the teacher's Pause holds it in the air.
 */

import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { SHAPE_COLOURS } from './shape-plan.js';
import { FAMILIES, HELLO, SPOT, heroSize, thingOf, turnedBox } from './shapematch-plan.js';
import { shapeOutline } from './shapes.js';
import { mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2;
const QUARTER = Math.PI / 2;
const DEG = Math.PI / 180;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;
/** Past the end and back: a thing that pops up and settles. */
const backOut = (k) => { const c = clamp01(k) - 1; return 1 + c * c * (2.7 * c + 1.7); };
/** A dropped thing: down, a small bounce, a smaller one. */
function bounceOut(k) {
  const c = clamp01(k);
  if (c < 1 / 2.75) return 7.5625 * c * c;
  if (c < 2 / 2.75) return 7.5625 * (c - 1.5 / 2.75) ** 2 + 0.75;
  if (c < 2.5 / 2.75) return 7.5625 * (c - 2.25 / 2.75) ** 2 + 0.9375;
  return 7.5625 * (c - 2.625 / 2.75) ** 2 + 0.984375;
}
/** Up and down again between 0 and 1; nothing outside. */
const hump = (k) => (k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI));
const mix = (a, b, k) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;

const INK = '#2b2433';

/* ================================================================ outlines */

/**
 * An outline as a ring of points, a few centimetres apart, going clockwise
 * from its top: what a bead runs along, what a ribbon is laid on, and what a
 * thing's body is cut to. Corners are kept exactly.
 */
const LOOPS = new Map();
function loop(kind) {
  if (LOOPS.has(kind)) return LOOPS.get(kind);
  const raw = shapeOutline(kind).getPoints(64).map((p) => [p.x, p.y]);
  const tidy = [];
  for (const p of raw) {
    const q = tidy[tidy.length - 1];
    if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4) tidy.push(p);
  }
  if (tidy.length > 2 && Math.hypot(tidy[0][0] - tidy[tidy.length - 1][0], tidy[0][1] - tidy[tidy.length - 1][1]) < 1e-4) tidy.pop();
  if (area(tidy) > 0) tidy.reverse();
  const fine = [];
  tidy.forEach((a, i) => {
    const b = tidy[(i + 1) % tidy.length];
    const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.025));
    for (let k = 0; k < steps; k += 1) fine.push([lerp(a[0], b[0], k / steps), lerp(a[1], b[1], k / steps)]);
  });
  let top = 0;
  fine.forEach((p, i) => {
    const q = fine[top];
    if (p[1] > q[1] + 1e-6 || (Math.abs(p[1] - q[1]) <= 1e-6 && Math.abs(p[0]) < Math.abs(q[0]))) top = i;
  });
  const pts = [...fine.slice(top), ...fine.slice(0, top)];
  LOOPS.set(kind, pts);
  return pts;
}

function area(pts) {
  let sum = 0;
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; sum += p[0] * q[1] - q[0] * p[1]; });
  return sum / 2;
}

/** The ring turned by quarter turns, anticlockwise. */
function turned(pts, turn = 0) {
  let out = pts;
  for (let i = 0; i < ((turn % 4) + 4) % 4; i += 1) out = out.map(([x, y]) => [-y, x]);
  return out;
}

/** The ring moved `d` outwards (inwards if negative), corners kept as corners. */
function offset(pts, d) {
  const n = pts.length;
  const sign = area(pts) > 0 ? 1 : -1;
  return pts.map((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    let ax = p[0] - a[0], ay = p[1] - a[1], bx = b[0] - p[0], by = b[1] - p[1];
    const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1;
    ax /= la; ay /= la; bx /= lb; by /= lb;
    const n1 = [ay * sign, -ax * sign], n2 = [by * sign, -bx * sign];
    let mx = n1[0] + n2[0], my = n1[1] + n2[1];
    const lm = Math.hypot(mx, my);
    if (lm < 0.2) { mx = n1[0]; my = n1[1]; } else { mx /= lm; my /= lm; }
    const k = 1 / Math.max(0.42, mx * n1[0] + my * n1[1]);
    return [p[0] + mx * d * k, p[1] + my * d * k];
  });
}

/** The middle of a run of points, with `cut` of it (0 to 0.5) left off each end. */
const middle = (pts, cut) => pts.slice(Math.floor(pts.length * cut), Math.ceil(pts.length * (1 - cut)));

/** The ring made smaller about a point: for a star inside a star. */
const shrunk = (pts, k, cx = 0, cy = 0) => pts.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);

/** A flat band `width` wide laid along the ring, in the order of the ring: showing more of it draws the outline. */
function band(pts, width) {
  const out = offset(pts, width / 2), inn = offset(pts, -width / 2);
  const n = pts.length;
  const position = new Float32Array(n * 18);
  for (let i = 0; i < n; i += 1) {
    const j = (i + 1) % n;
    position.set([
      out[i][0], out[i][1], 0, inn[i][0], inn[i][1], 0, out[j][0], out[j][1], 0,
      inn[i][0], inn[i][1], 0, inn[j][0], inn[j][1], 0, out[j][0], out[j][1], 0,
    ], i * 18);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.computeBoundingSphere();
  return geometry;
}

/* ============================================================ flat shapes */

const P = {
  from(pts) {
    const s = new THREE.Shape();
    s.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) s.lineTo(pts[i][0], pts[i][1]);
    s.closePath();
    return s;
  },
  disc(r, x = 0, y = 0) { const s = new THREE.Shape(); s.absellipse(x, y, r, r, 0, TAU, false, 0); return s; },
  oval(rx, ry, x = 0, y = 0, turn = 0) { const s = new THREE.Shape(); s.absellipse(x, y, rx, ry, 0, TAU, false, turn); return s; },
  /** A box `w` by `h` about `x y`, its corners rounded by `r`. */
  rect(w, h, x = 0, y = 0, r = 0) {
    const s = new THREE.Shape();
    const l = x - w / 2, b = y - h / 2;
    if (r <= 0) { s.moveTo(l, b); s.lineTo(l + w, b); s.lineTo(l + w, b + h); s.lineTo(l, b + h); s.closePath(); return s; }
    s.moveTo(l + r, b); s.lineTo(l + w - r, b); s.absarc(l + w - r, b + r, r, -QUARTER, 0, false);
    s.lineTo(l + w, b + h - r); s.absarc(l + w - r, b + h - r, r, 0, QUARTER, false);
    s.lineTo(l + r, b + h); s.absarc(l + r, b + h - r, r, QUARTER, Math.PI, false);
    s.lineTo(l, b + r); s.absarc(l + r, b + r, r, Math.PI, Math.PI * 1.5, false);
    return s;
  },
  /** A shape with a hole the shape of another. */
  holed(outer, inner) { outer.holes.push(inner); return outer; },
  /** Part of a ring: from radius `r0` to `r1`, from angle `a0` to `a1` (radians). */
  sector(r0, r1, a0, a1, x = 0, y = 0, n = 20) {
    const pts = [];
    for (let i = 0; i <= n; i += 1) { const a = lerp(a0, a1, i / n); pts.push([x + Math.cos(a) * r1, y + Math.sin(a) * r1]); }
    for (let i = n; i >= 0; i -= 1) { const a = lerp(a0, a1, i / n); pts.push([x + Math.cos(a) * r0, y + Math.sin(a) * r0]); }
    return P.from(pts);
  },
  /** A line of some width through these points. */
  stroke(pts, width) {
    const left = [], right = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      const nx = -dy / l, ny = dx / l;
      left.push([p[0] + nx * width / 2, p[1] + ny * width / 2]);
      right.push([p[0] - nx * width / 2, p[1] - ny * width / 2]);
    });
    return P.from([...left, ...right.reverse()]);
  },
  /** A leaf: two arcs that meet in a point at each end. */
  leaf(long, wide) {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(long / 2, wide, long, 0);
    s.quadraticCurveTo(long / 2, -wide, 0, 0);
    return s;
  },
};

/** Points along an arc, for a stroke. */
function arc(cx, cy, r, a0, a1, n = 14) {
  return Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
}

/* =================================================================== kit */

let toyStuff = null, glossStuff = null, flatStuff = null;
/** Paint for everything solid: a painted wooden toy. */
const toy = () => (toyStuff ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, toneMapped: false }));
/** A shinier coat: a balloon, a sweet, a jewel. */
const gloss = () => (glossStuff ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0, toneMapped: false }));
/** Colours that take no light at all: eyes, a smile. */
const sticker = () => (flatStuff ??= new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));

/** Whether a part throws a shadow and takes one: `shadowed` (behaviours/scene-look.js) reads these. */
function lit(mesh, { cast = true, take = false } = {}) {
  if (!cast) mesh.userData.castShadow = false;
  if (!take) mesh.userData.receiveShadow = false;
  return mesh;
}

/** A box of parts that become one mesh: every part a colour, all one draw. */
function makeKit() {
  const parts = [];
  const K = {
    parts,
    geo(geometry, color, matrix, more = {}) { parts.push({ geometry, color, matrix, ...more }); return K; },
    /** A flat shape given thickness: its back at `z`, its face `depth` in front, its edge rounded by `bevel` without growing. */
    ext(shape, color, { z = 0, depth = 0.02, bevel = 0, x = 0, y = 0, rot = 0, sx = 1, sy = 1, shade, seg = 2 } = {}) {
      const b = Math.max(0, Math.min(bevel, depth / 2 - 0.0005));
      const geometry = new THREE.ExtrudeGeometry(shape, b > 0
        ? { depth: depth - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: seg, curveSegments: 28 }
        : { depth, bevelEnabled: false, curveSegments: 28 });
      parts.push({ geometry, color, matrix: place(x, y, z + b, { rz: rot, sx, sy }), shade });
      return K;
    },
    ball(x, y, z, r, color, { sx = 1, sy = 1, sz = 1, rz = 0, shade = [0.82, 1.08], seg = 18 } = {}) {
      parts.push({ geometry: new THREE.SphereGeometry(1, seg, Math.max(8, Math.round(seg * 0.7))), color, matrix: place(x, y, z, { rz, sx: r * sx, sy: r * sy, sz: r * sz }), shade });
      return K;
    },
    rod(from, to, r, color, sides = 8) { parts.push(rod(from, to, r, color, sides)); return K; },
    /** A flat thing with no thickness (a band), lying at `z`. */
    flat(geometry, color, z = 0) { parts.push({ geometry, color, matrix: place(0, 0, z), flat: true }); return K; },
    mesh(material = toy()) { return lit(new THREE.Mesh(mergeParts(parts), material)); },
  };
  return K;
}

/** A picture drawn on a canvas, hung flat: for the numbers on a clock. */
function picture(wide, high, px, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = px; canvas.height = Math.round(px * high / wide);
  const ctx = canvas.getContext('2d');
  draw(ctx, canvas.width, canvas.height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false }));
  mesh.userData.own = true;
  return lit(mesh, { cast: false });
}

/* ================================================================== faces */

/**
 * Two eyes and a smile, `s` across (in the units of what wears it), flat on
 * its front. `set` moves them: where it looks, a blink, a wide smile.
 */
function makeFace(s, { z = 0, cheeks = '#ff9db0', ink = INK } = {}) {
  const group = new THREE.Group();
  group.position.z = z;
  const whites = makeKit(), dots = makeKit(), smile = makeKit(), blush = makeKit();
  for (const side of [-1, 1]) {
    whites.ext(P.oval(0.07 * s, 0.088 * s), '#ffffff', { x: side * 0.15 * s, depth: 0.006 });
    dots.ext(P.disc(0.043 * s), ink, { x: side * 0.15 * s, y: -0.01 * s, z: 0.006, depth: 0.005 });
    dots.ext(P.disc(0.015 * s), '#ffffff', { x: (side * 0.15 + 0.015) * s, y: 0.012 * s, z: 0.011, depth: 0.003 });
    if (cheeks) blush.ext(P.disc(0.046 * s), cheeks, { x: side * 0.275 * s, y: -0.13 * s, depth: 0.004 });
  }
  smile.ext(P.stroke(arc(0, 0.05 * s, 0.1 * s, 205 * DEG, 335 * DEG, 14), 0.032 * s), ink, { depth: 0.006 });
  const eyes = new THREE.Group();
  eyes.position.y = 0.06 * s;
  const pupils = lit(dots.mesh(sticker()), { cast: false });
  eyes.add(lit(whites.mesh(sticker()), { cast: false }), pupils);
  const mouth = lit(smile.mesh(sticker()), { cast: false });
  mouth.position.y = -0.14 * s;
  group.add(eyes, mouth);
  if (cheeks) group.add(lit(blush.mesh(sticker()), { cast: false }));
  return {
    group,
    set({ lookX = 0, lookY = 0, blink = 0, joy = 0 } = {}) {
      pupils.position.set(lookX * 0.022 * s, lookY * 0.02 * s, 0);
      eyes.scale.y = 1 - 0.88 * blink;
      mouth.scale.set(1 + 0.3 * joy, 1 + 0.9 * joy, 1);
    },
  };
}

/** A blink now and then, as a number from 0 (open) to 1 (shut). No two faces of a row blink together. */
function blinking(now, seed = 0) {
  const every = 3.1 + (seed % 3) * 0.45;
  const t = (now + seed * 0.83) % every;
  return hump((t - every + 0.5) / 0.22);
}

/* ================================================================ outline */

/**
 * The bold outline of a shape, as a thing on its own: a band of the shape's
 * colour with a white edge, and a soft light round it. It is always seen
 * whole, in front of whatever wears it.
 */
function makeRibbon(ring, color, { core = 0.05, edge = 0.092, out = 0 } = {}) {
  // `out`: how far outside the shape's own edge its middle runs. On a thing it runs just outside, so the thing's own rim is seen.
  const pts = out ? offset(ring, out) : ring;
  const group = new THREE.Group();
  const stuff = (tint, opacity = 1) => new THREE.MeshBasicMaterial({
    color: tint, transparent: true, opacity, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
  });
  const layer = (width, tint, order, opacity = 1) => {
    const mesh = lit(new THREE.Mesh(band(pts, width), stuff(tint, opacity)), { cast: false });
    mesh.renderOrder = order;
    mesh.userData.own = true;
    group.add(mesh);
    return mesh;
  };
  const glowWide = layer(edge * 2.6, mix(color, '#ffffff', 0.55), 18, 0);
  const glowNear = layer(edge * 1.65, mix(color, '#ffffff', 0.4), 19, 0);
  const white = layer(edge, '#ffffff', 20);
  const line = layer(core, color, 21);
  return {
    group,
    /** Show the first `k` of it (0 to 1): the outline being drawn. */
    reveal(k) {
      const upTo = Math.round(clamp01(k) * pts.length) * 6;
      white.geometry.setDrawRange(0, upTo);
      line.geometry.setDrawRange(0, upTo);
      glowWide.geometry.setDrawRange(0, upTo);
      glowNear.geometry.setDrawRange(0, upTo);
    },
    /** How bright the light round it is, 0 to 1. */
    glow(k) {
      glowWide.material.opacity = 0.3 * k;
      glowNear.material.opacity = 0.42 * k;
    },
  };
}

/* ============================================================== the shape */

/** Where a shape's face goes on it, and how big: [x, y, size]. */
const FACE = {
  circle: [0, 0.03, 1], square: [0, 0.03, 1], triangle: [0, -0.12, 0.78], rectangle: [0, 0.02, 0.86], oval: [0, 0.02, 0.9],
  star: [0, 0, 0.6], diamond: [0, 0.03, 0.7], heart: [0, 0.1, 0.85], crescent: [-0.21, 0.02, 0.44], semicircle: [0, -0.04, 0.72],
};
/** How round a shape's edge may be before its points suffer. */
const SOFT = { star: 0.025, crescent: 0.014, diamond: 0.03 };
/** The outline as a thing wears it: a little slimmer than the shape's own, and just outside the thing's edge. */
const WORN = { core: 0.042, edge: 0.074, out: 0.022 };

/** One of the ten shapes as a wooden piece with a face and its bold outline. Drawn in the outline's own units. */
function makePal(kind) {
  const color = SHAPE_COLOURS[kind];
  const pts = loop(kind);
  const group = new THREE.Group();
  const K = makeKit();
  K.ext(P.from(pts), mix(color, '#ffffff', 0.42), { depth: 0.16, bevel: SOFT[kind] ?? 0.035, shade: [0.9, 1.04] });
  group.add(K.mesh());
  const [fx, fy, fs] = FACE[kind];
  const face = makeFace(fs, { z: 0.161, cheeks: mix(color, '#ffffff', 0.05) });
  face.group.position.x = fx;
  face.group.position.y = fy;
  group.add(face.group);
  const ribbon = makeRibbon(pts, color);
  ribbon.group.position.z = 0.13;
  group.add(ribbon.group);
  // The bead that draws the outline: a bright point with a soft light round it.
  const bead = new THREE.Group();
  const spark = (r, tint, opacity) => {
    const mesh = lit(new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshBasicMaterial({
      color: tint, transparent: true, opacity, depthTest: false, depthWrite: false, toneMapped: false,
    })), { cast: false });
    mesh.renderOrder = 23;
    mesh.userData.own = true;
    return mesh;
  };
  bead.add(spark(0.085, '#fff6c9', 0.55), spark(0.045, '#ffffff', 1));
  bead.position.z = 0.14;
  bead.visible = false;
  group.add(bead);
  return { group, face, ribbon, bead, pts, kind, color };
}

/* ============================================================= the things */

/** Four small points of light, for a thing that twinkles. */
function twinkle(K, x, y, z, r, color = '#ffffff') {
  const pts = [];
  for (let i = 0; i < 8; i += 1) { const a = i / 8 * TAU, rr = i % 2 ? r * 0.26 : r; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  K.ext(P.from(pts), color, { x, y, z, depth: 0.004 });
}

/**
 * The thirty things. Each is given a kit `K` for what stands still, and `e`:
 *
 *   e.pts          its outline, already turned the way the thing lies
 *   e.body(colour) the outline given thickness: the thing's own body
 *   e.part()       a kit and a group of its own, for a part that moves
 *   e.picture()    a small drawn picture (numbers)
 *   e.floor        how far down the table is, in the thing's units
 *
 * It may hand back `rim` (how far forward its edge is, where the outline
 * lies), `tick(t, now)` to move its parts (`t` seconds since it came in),
 * and `extra`: more places an outline belongs ([x, y, size, turn]).
 */
const THINGS = {
  /* ---------------------------------------------------------- circle -- */
  clock(K, e) {
    e.body('#1f5fd0', { depth: 0.16, bevel: 0.035 });
    K.ext(P.disc(0.405), '#fffdf2', { z: 0.16, depth: 0.012 });
    for (let i = 0; i < 12; i += 1) {
      const a = i / 12 * TAU, big = i % 3 === 0;
      if (big) continue;
      K.ext(P.rect(0.02, 0.05), INK, { z: 0.172, depth: 0.004, x: Math.sin(a) * 0.345, y: Math.cos(a) * 0.345, rot: -a });
    }
    const numbers = e.picture(0.8, 0.8, 512, (ctx, w) => {
      ctx.fillStyle = INK;
      ctx.font = `800 ${w * 0.15}px "Trebuchet MS", "Verdana", system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      [['12', 0, -1], ['3', 1, 0], ['6', 0, 1], ['9', -1, 0]].forEach(([text, x, y]) => ctx.fillText(text, w / 2 + x * w * 0.385, w / 2 + y * w * 0.385 + w * 0.01));
    });
    numbers.position.z = 0.176;
    e.group.add(numbers);
    const hour = e.part(), minute = e.part(), second = e.part();
    hour.K.ext(P.rect(0.05, 0.22, 0, 0.085, 0.022), INK, { z: 0.18, depth: 0.012, bevel: 0.004 });
    minute.K.ext(P.rect(0.036, 0.33, 0, 0.14, 0.016), INK, { z: 0.194, depth: 0.012, bevel: 0.004 });
    second.K.ext(P.rect(0.014, 0.4, 0, 0.13), '#e3342b', { z: 0.208, depth: 0.006 });
    K.ext(P.disc(0.04), '#e3342b', { z: 0.2, depth: 0.03, bevel: 0.01 });
    return {
      rim: 0.125,
      tick(t) {
        second.g.rotation.z = -t / 5 * TAU;
        minute.g.rotation.z = -(0.1 + t / 60) * TAU;
        hour.g.rotation.z = 0.2 * TAU - (t / 720) * TAU;
      },
    };
  },

  plate(K, e) {
    // A steel thali with a meal on it: two small bowls, a roti and rice. Every one of them round.
    e.body('#9fb0c0', { depth: 0.1, bevel: 0.035, shade: [0.86, 1.1] });
    K.ext(P.holed(P.disc(0.478), P.disc(0.405)), '#e9eff5', { z: 0.094, depth: 0.014, bevel: 0.005 });
    K.ext(P.disc(0.405), '#c9d4df', { z: 0.09, depth: 0.012, shade: [0.92, 1.08] });
    K.ext(P.sector(0.43, 0.458, 2.0, 2.9), '#ffffff', { z: 0.109, depth: 0.003 });
    K.ext(P.sector(0.43, 0.458, 5.3, 5.9), '#ffffff', { z: 0.109, depth: 0.003 });
    const bowl = (x, y, r, food, dots) => {
      K.ext(P.disc(r), '#8696a6', { z: 0.102, depth: 0.03, bevel: 0.01, x, y });
      K.ext(P.disc(r * 0.86), '#eef3f8', { z: 0.132, depth: 0.004, x, y });
      K.ext(P.disc(r * 0.74), food, { z: 0.136, depth: 0.006, x, y });
      dots.forEach(([dx, dy, color], i) => K.ext(P.disc(r * 0.13), color, { z: 0.142, depth: 0.003, x: x + dx * r, y: y + dy * r }));
    };
    bowl(-0.15, 0.2, 0.115, '#f0b323', [[-0.2, 0.15, '#3f9c3a'], [0.25, -0.1, '#3f9c3a'], [0.0, -0.3, '#d9482b']]);
    bowl(0.15, 0.2, 0.115, '#4c9f45', [[-0.25, 0.1, '#ffe08a'], [0.2, 0.2, '#ffe08a'], [0.05, -0.28, '#ffe08a']]);
    // The roti: pale brown, with the dark spots of the fire.
    K.ext(P.disc(0.185), '#e7bd80', { z: 0.102, depth: 0.012, bevel: 0.005, x: -0.13, y: -0.15 });
    for (const [x, y, r] of [[-0.2, -0.1, 0.022], [-0.08, -0.2, 0.026], [-0.15, -0.25, 0.016], [-0.05, -0.08, 0.018], [-0.23, -0.2, 0.014]]) {
      K.ext(P.disc(r), '#a9713a', { z: 0.114, depth: 0.003, x, y });
    }
    // And a heap of rice.
    K.ball(0.2, -0.13, 0.1, 0.125, '#fffdf4', { sz: 0.5, shade: [0.9, 1.04], seg: 16 });
    for (let i = 0; i < 9; i += 1) { const a = i * 2.4; K.ext(P.oval(0.013, 0.006, 0, 0, a), '#e6dfcb', { z: 0.158, depth: 0.003, x: 0.2 + Math.cos(a) * 0.06 * (1 + (i % 3) * 0.2), y: -0.13 + Math.sin(a) * 0.06 }); }
    return { rim: 0.07 };
  },

  biscuit(K, e) {
    e.body('#dba052', { depth: 0.12, bevel: 0.04, shade: [0.86, 1.08] });
    K.ext(P.holed(P.disc(0.39), P.disc(0.372)), '#c2853a', { z: 0.12, depth: 0.004 });
    for (let i = 0; i < 22; i += 1) {
      const a = i / 22 * TAU;
      K.ball(Math.cos(a) * 0.435, Math.sin(a) * 0.435, 0.105, 0.026, '#c98d40', { sz: 0.6, seg: 8 });
    }
    for (const [x, y] of [[0, 0], [0.15, 0.09], [-0.15, 0.09], [0.15, -0.09], [-0.15, -0.09], [0, 0.19], [0, -0.19], [0.27, 0], [-0.27, 0]]) {
      K.ext(P.disc(0.021), '#8f5d24', { z: 0.12, depth: 0.004, x, y });
    }
    for (let i = 0; i < 14; i += 1) {
      const a = i * 2.4, r = 0.08 + (i * 0.37 % 1) * 0.26;
      K.ext(P.disc(0.008), '#fff3d6', { z: 0.121, depth: 0.004, x: Math.cos(a) * r, y: Math.sin(a) * r });
    }
    return { rim: 0.08 };
  },

  /* ---------------------------------------------------------- square -- */
  carrom(K, e) {
    e.body('#5b3317', { depth: 0.1, bevel: 0.02 });
    K.ext(P.rect(0.86, 0.86), '#f1cf95', { z: 0.1, depth: 0.008, shade: [0.94, 1.05] });
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) K.ext(P.disc(0.048), '#24160d', { z: 0.108, depth: 0.003, x: sx * 0.375, y: sy * 0.375 });
    const RED = '#b22a22';
    for (let i = 0; i < 4; i += 1) {
      const a = i * QUARTER;
      const at = (x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
      for (const y of [-0.29, -0.25]) { const [x0, y0] = at(0, y); K.ext(P.rect(0.4, 0.008), RED, { z: 0.108, depth: 0.003, x: x0, y: y0, rot: a }); }
      for (const x of [-0.2, 0.2]) { const [x0, y0] = at(x, -0.27); K.ext(P.disc(0.026), RED, { z: 0.108, depth: 0.004, x: x0, y: y0 }); }
    }
    K.ext(P.holed(P.disc(0.125), P.disc(0.113)), INK, { z: 0.108, depth: 0.003 });
    const coin = (x, y, color) => K.ext(P.disc(0.034), color, { z: 0.108, depth: 0.016, bevel: 0.005, x, y });
    coin(0, 0, '#e3342b');
    for (let i = 0; i < 6; i += 1) { const a = i / 6 * TAU + 0.5; coin(Math.cos(a) * 0.072, Math.sin(a) * 0.072, i % 2 ? '#2a2a2e' : '#fff4dc'); }
    const striker = e.part();
    striker.K.ext(P.disc(0.046), '#58c2ee', { z: 0.108, depth: 0.018, bevel: 0.006 });
    striker.K.ext(P.disc(0.02), '#ffffff', { z: 0.126, depth: 0.003 });
    return {
      rim: 0.08,
      tick(t) { striker.g.position.set(Math.sin(t * 1.3) * 0.16, -0.27, 0); },
    };
  },

  window(K, e) {
    e.body('#a5642c', { depth: 0.12, bevel: 0.02 });
    K.ext(P.rect(0.8, 0.8), '#8fd4ff', { z: 0.12, depth: 0.006, shade: [1.0, 0.9] });
    K.ext(P.oval(0.5, 0.2, 0, -0.44), '#69c35a', { z: 0.126, depth: 0.004 });
    K.ext(P.disc(0.075), '#ffd23f', { z: 0.126, depth: 0.004, x: 0.2, y: 0.2 });
    K.ext(P.holed(P.rect(1, 1), P.rect(0.8, 0.8)), '#c58444', { z: 0.12, depth: 0.045, bevel: 0.012 });
    K.ext(P.rect(0.06, 0.82), '#c58444', { z: 0.13, depth: 0.03, bevel: 0.008 });
    K.ext(P.rect(0.82, 0.06), '#c58444', { z: 0.13, depth: 0.03, bevel: 0.008 });
    const clouds = e.part();
    const cloud = (x, y, s) => {
      for (const [dx, dy, r] of [[-0.07, 0, 0.05], [0, 0.025, 0.065], [0.075, 0, 0.05], [0, -0.015, 0.06]]) {
        clouds.K.ext(P.oval(r * s * 1.2, r * s), '#ffffff', { z: 0.1275, depth: 0.002, x: x + dx * s, y: y + dy * s });
      }
    };
    cloud(-0.12, 0.2, 1);
    cloud(0.1, -0.13, 0.8);
    return {
      rim: 0.145,
      tick(t) { clouds.g.position.x = Math.sin(t * 0.5) * 0.1; },
    };
  },

  dice(K, e) {
    const deep = 0.7;
    const cube = e.part();
    cube.g.position.z = 0.14 - deep / 2;
    cube.K.ext(P.from(e.pts), '#f2f4f7', { z: -deep / 2, depth: deep, bevel: 0.045, seg: 3, shade: [0.9, 1.04] });
    const pip = (x, y, z, face) => {
      const flat = { front: { sz: 0.25 }, side: { sx: 0.25 }, top: { sy: 0.25 } }[face];
      cube.K.ball(x, y, z, 0.082, INK, { ...flat, shade: [1, 1], seg: 14 });
    };
    const h = 0.5, d = deep / 2, q = 0.25, qz = deep * 0.26;
    for (const [x, y] of [[-q, -q], [q, q], [-q, q], [q, -q], [0, 0]]) pip(x, y, d, 'front');
    for (const [y, z] of [[q, -qz], [0, 0], [-q, qz]]) pip(h, y, z, 'side');
    for (const [y, z] of [[q, qz], [q, -qz], [-q, qz], [-q, -qz]]) pip(-h, y, z, 'side');
    for (const [x, z] of [[-q, -qz], [q, qz]]) pip(x, h, z, 'top');
    return {
      rim: 0.1, arrive: 'roll',
      roll(k) { cube.g.rotation.x = (1 - k) * -TAU; },
    };
  },

  /* -------------------------------------------------------- triangle -- */
  pizza(K, e) {
    e.body('#f7c53f', { depth: 0.1, bevel: 0.025, shade: [0.92, 1.06] });
    K.ext(P.from([[-0.55, 0.48], [0.55, 0.48], [0.47, 0.34], [-0.47, 0.34]]), '#c98738', { z: 0.02, depth: 0.14, bevel: 0.04, shade: [0.9, 1.1] });
    for (const [x, y, r] of [[-0.21, 0.16, 0.085], [0.19, 0.13, 0.08], [0.0, -0.06, 0.075], [-0.03, -0.28, 0.05]]) {
      K.ext(P.disc(r), '#c9332a', { z: 0.1, depth: 0.02, bevel: 0.008, x, y });
      for (const [dx, dy] of [[-0.3, 0.2], [0.3, -0.1], [0, -0.4]]) K.ext(P.disc(r * 0.13), '#9c241d', { z: 0.12, depth: 0.003, x: x + dx * r, y: y + dy * r });
    }
    for (const [x, y, a] of [[0.0, 0.2, 0.3], [-0.14, -0.08, 1.4], [0.13, -0.16, 2.6], [0.28, 0.25, 4]]) {
      K.ext(P.sector(0.026, 0.044, a, a + 2.5, 0, 0, 10), '#3f9c3a', { z: 0.1, depth: 0.012, x, y });
    }
    for (const [x, y] of [[-0.33, 0.27], [0.06, 0.27], [0.11, 0.0], [-0.07, -0.17]]) K.ext(P.holed(P.disc(0.03), P.disc(0.013)), INK, { z: 0.1, depth: 0.012, x, y });
    return { rim: 0.075 };
  },

  samosa(K, e) {
    // Fat and fried: a plump golden body, browner where the oil was hottest, the fold of its pastry and a pinched edge.
    e.body('#e3a43f', { depth: 0.36, bevel: 0.14, seg: 5, shade: [0.84, 1.1] });
    for (const [x, y, rx, ry, turn] of [[-0.3, -0.33, 0.13, 0.06, 0.2], [0.3, -0.33, 0.12, 0.055, -0.2], [0.0, 0.26, 0.06, 0.1, 0], [0.12, -0.06, 0.1, 0.07, 0.6]]) {
      K.ext(P.oval(rx, ry, 0, 0, turn), '#cf8a2c', { z: 0.358, depth: 0.003, x, y });
    }
    K.ext(P.stroke([[0.02, 0.33], [-0.03, 0.12], [-0.13, -0.12], [-0.3, -0.37]], 0.02), '#b46f1f', { z: 0.361, depth: 0.004 });
    K.ext(P.stroke([[-0.01, 0.3], [-0.06, 0.1], [-0.16, -0.12], [-0.33, -0.35]], 0.012), '#f4c770', { z: 0.361, depth: 0.004 });
    for (let i = 0; i < 9; i += 1) K.ext(P.stroke([[0, 0], [0.012, 0.05]], 0.016), '#b46f1f', { z: 0.361, depth: 0.004, x: -0.36 + i * 0.09, y: -0.43 });
    for (const [x, y, r] of [[0.14, 0.02, 0.026], [0.22, -0.2, 0.02], [0.02, -0.24, 0.018], [0.05, 0.12, 0.016], [-0.22, -0.25, 0.018], [0.3, -0.3, 0.014]]) {
      K.ext(P.disc(r), '#f6cf7c', { z: 0.362, depth: 0.003, x, y });
    }
    const steam = e.steam([[-0.34, 0.1], [0.36, 0.06]]);
    return { rim: 0.2, tick: (t, now) => steam(now) };
  },

  hat(K, e) {
    e.body('#e22f8b', { depth: 0.12, bevel: 0.028, shade: [0.9, 1.06] });
    const half = (y) => 0.55 * (0.48 - y) / 0.96 * 0.94;
    const stripe = (y0, y1, color) => K.ext(P.from([[-half(y0), y0], [half(y0), y0], [half(y1), y1], [-half(y1), y1]]), color, { z: 0.12, depth: 0.006 });
    stripe(-0.45, -0.37, '#ffd23f');
    stripe(-0.2, -0.1, '#22b8d8');
    stripe(0.05, 0.13, '#ffd23f');
    stripe(0.26, 0.32, '#22b8d8');
    for (const [x, y] of [[-0.3, -0.285], [-0.1, -0.285], [0.1, -0.285], [0.3, -0.285], [-0.12, -0.025], [0.12, -0.025], [0, 0.195]]) {
      K.ext(P.disc(0.03), '#ffffff', { z: 0.12, depth: 0.006, x, y });
    }
    K.ball(0, 0.5, 0.06, 0.085, '#ffd23f', { seg: 14 });
    for (let i = 0; i < 9; i += 1) { const a = i / 9 * TAU; K.ball(Math.cos(a) * 0.065, 0.5 + Math.sin(a) * 0.065, 0.07, 0.034, '#ffe27a', { seg: 8 }); }
    return { rim: 0.09 };
  },

  /* ------------------------------------------------------- rectangle -- */
  door(K, e) {
    e.body('#7c4519', { depth: 0.1, bevel: 0.015 });
    K.ext(P.rect(0.68, 1.3, 0, -0.01), '#b8722f', { z: 0.1, depth: 0.02, bevel: 0.006, shade: [0.92, 1.06] });
    for (const [y, h] of [[0.33, 0.46], [-0.32, 0.56]]) {
      K.ext(P.rect(0.5, h, 0, y), '#99591f', { z: 0.12, depth: 0.004 });
      K.ext(P.rect(0.42, h - 0.08, 0, y), '#c9853d', { z: 0.122, depth: 0.012, bevel: 0.005 });
    }
    K.ext(P.rect(0.1, 0.2, 0.27, 0.0, 0.02), '#f1c64b', { z: 0.12, depth: 0.008 });
    K.ball(0.27, 0.02, 0.15, 0.045, '#ffd23f', { seg: 14 });
    return { rim: 0.085 };
  },

  book(K, e) {
    e.body('#2a62cc', { depth: 0.2, bevel: 0.012, shade: [0.9, 1.05] });
    K.ext(P.rect(0.03, 0.74, 0.68, 0), '#fff6dd', { z: 0.02, depth: 0.16 });
    K.ext(P.rect(0.13, 0.8, -0.635, 0), '#1d4596', { z: 0.2, depth: 0.004 });
    for (const y of [0.3, -0.3]) K.ext(P.rect(0.13, 0.025, -0.635, y), '#ffd23f', { z: 0.204, depth: 0.003 });
    K.ext(P.rect(0.86, 0.42, 0.09, 0.08, 0.04), '#fff6dd', { z: 0.2, depth: 0.006 });
    const title = e.picture(0.8, 0.4, 512, (ctx, w, h) => {
      ctx.font = `800 ${h * 0.74}px "Trebuchet MS", "Verdana", system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      [['A', '#e3342b', 0.2], ['B', '#2f9e44', 0.5], ['C', '#1f5fd0', 0.8]].forEach(([text, color, x]) => { ctx.fillStyle = color; ctx.fillText(text, w * x, h * 0.54); });
    });
    title.position.set(0.09, 0.08, 0.209);
    e.group.add(title);
    K.ext(P.rect(0.5, 0.035, 0.09, -0.22, 0.015), '#bcd3ff', { z: 0.2, depth: 0.004 });
    K.ext(P.rect(0.3, 0.035, 0.09, -0.29, 0.015), '#bcd3ff', { z: 0.2, depth: 0.004 });
    return { rim: 0.185 };
  },

  phone(K, e) {
    e.body('#1d2129', { depth: 0.09, bevel: 0.022 });
    K.ext(P.rect(0.68, 1.24, 0, 0, 0.04), '#37b4ff', { z: 0.09, depth: 0.004, shade: [1.12, 0.9] });
    const COLOURS = ['#2fbf5b', '#ff5a4d', '#ffd23f', '#8b5cf6', '#ff8a2a', '#ff6fae', '#ffffff', '#12b5a6', '#2a62cc', '#ffb02e', '#e3342b', '#7ddc6a'];
    for (let row = 0; row < 4; row += 1) for (let col = 0; col < 3; col += 1) {
      K.ext(P.rect(0.135, 0.135, 0, 0, 0.035), COLOURS[row * 3 + col], { z: 0.094, depth: 0.008, bevel: 0.003, x: (col - 1) * 0.2, y: 0.36 - row * 0.2 });
    }
    K.ext(P.rect(0.6, 0.17, 0, -0.47, 0.05), '#bfe7ff', { z: 0.094, depth: 0.004 });
    for (const [x, color] of [[-0.18, '#2fbf5b'], [0, '#ffffff'], [0.18, '#ff5a4d']]) K.ext(P.disc(0.055), color, { z: 0.098, depth: 0.008, bevel: 0.003, x, y: -0.47 });
    K.ext(P.rect(0.16, 0.022, 0, 0.56, 0.011), '#0d1016', { z: 0.094, depth: 0.004 });
    return { rim: 0.068 };
  },

  /* ------------------------------------------------------------ oval -- */
  egg(K) {
    K.ball(0, 0, 0, 1, '#f6d8ab', { sx: 0.42, sy: 0.68, sz: 0.34, shade: [0.8, 1.08], seg: 36 });
    K.ball(-0.13, 0.26, 0.262, 1, '#fff3de', { sx: 0.075, sy: 0.15, sz: 0.03, rz: 0.35, shade: [1, 1], seg: 12 });
    for (const [x, y] of [[0.14, -0.2], [-0.1, -0.36], [0.2, 0.1], [-0.2, -0.08], [0.1, 0.36], [0.22, -0.3]]) {
      const z = 0.34 * Math.sqrt(Math.max(0, 1 - (x / 0.42) ** 2 - (y / 0.68) ** 2));
      K.ball(x, y, z, 0.013, '#d9ad73', { sz: 0.3, shade: [1, 1], seg: 8 });
    }
    return { rim: 0.02 };
  },

  mirror(K, e) {
    e.body('#d9991a', { depth: 0.11, bevel: 0.035, shade: [0.88, 1.1] });
    const glass = offset(e.pts, -0.075);
    K.ext(P.from(glass), '#cdeaf7', { z: 0.105, depth: 0.008, shade: [0.92, 1.08] });
    const beads = offset(e.pts, -0.037);
    for (let i = 0; i < beads.length; i += 4) K.ball(beads[i][0], beads[i][1], 0.1, 0.02, '#ffd866', { seg: 8 });
    K.ext(P.stroke([[-0.2, 0.2], [-0.02, 0.46]], 0.05), '#ffffff', { z: 0.113, depth: 0.003 });
    K.ext(P.stroke([[-0.21, 0.02], [-0.13, 0.14]], 0.03), '#ffffff', { z: 0.113, depth: 0.003 });
    // Who is in the mirror: a child's smiling face.
    K.ext(P.disc(0.19), '#f0b98a', { z: 0.113, depth: 0.004, y: -0.14 });
    K.ext(P.sector(0.0, 0.205, 0.05, Math.PI - 0.05, 0, -0.12, 16), '#3b2a1d', { z: 0.117, depth: 0.004 });
    for (const side of [-1, 1]) {
      K.ext(P.disc(0.022), INK, { z: 0.121, depth: 0.003, x: side * 0.07, y: -0.15 });
      K.ext(P.disc(0.03), '#f79c8f', { z: 0.118, depth: 0.003, x: side * 0.12, y: -0.21 });
    }
    K.ext(P.stroke(arc(0, -0.17, 0.07, 215 * DEG, 325 * DEG, 10), 0.018), INK, { z: 0.121, depth: 0.003 });
    return { rim: 0.075 };
  },

  lemon(K) {
    K.ball(0, 0, 0, 1, '#ffd620', { sx: 0.68, sy: 0.42, sz: 0.34, shade: [0.8, 1.08], seg: 36 });
    for (const side of [-1, 1]) K.ball(side * 0.635, 0, 0.02, 0.05, '#e9b600', { sz: 0.8, seg: 10 });
    K.ball(-0.22, 0.17, 0.24, 1, '#fff3a8', { sx: 0.16, sy: 0.07, sz: 0.03, rz: 0.25, shade: [1, 1], seg: 12 });
    for (let i = 0; i < 16; i += 1) {
      const x = -0.45 + (i * 0.618 % 1) * 0.9, y = -0.26 + (i * 0.377 % 1) * 0.5;
      const inside = 1 - (x / 0.68) ** 2 - (y / 0.42) ** 2;
      if (inside > 0.12) K.ball(x, y, 0.34 * Math.sqrt(inside), 0.011, '#eebf10', { sz: 0.3, shade: [1, 1], seg: 6 });
    }
    K.rod([-0.5, 0.27, 0.03], [-0.56, 0.43, 0.03], 0.02, '#6f8f2a');
    K.ext(P.leaf(0.3, 0.14), '#3f9c3a', { z: 0.02, depth: 0.02, bevel: 0.006, x: -0.56, y: 0.42, rot: 0.5 });
    K.ext(P.stroke([[0, 0], [0.26, 0]], 0.012), '#2f7a2c', { z: 0.04, depth: 0.003, x: -0.56, y: 0.42, rot: 0.5 });
    return { rim: 0.02 };
  },

  /* ------------------------------------------------------------ star -- */
  starfish(K, e) {
    e.body('#ff8330', { depth: 0.2, bevel: 0.05, seg: 4, shade: [0.86, 1.08] });
    for (let arm = 0; arm < 5; arm += 1) {
      const a = QUARTER + arm / 5 * TAU;
      [0.2, 0.29, 0.38, 0.46].forEach((r, i) => K.ball(Math.cos(a) * r, Math.sin(a) * r, 0.19 - i * 0.012, 0.024 - i * 0.003, '#ffd7a6', { sz: 0.6, seg: 8 }));
    }
    const face = makeFace(0.52, { z: 0.202, cheeks: '#ff5f3a' });
    face.group.position.y = -0.02;
    e.group.add(face.group);
    return { rim: 0.14, tick: (t, now) => face.set({ blink: blinking(now, 3), lookX: Math.sin(now * 0.7) * 0.5 }) };
  },

  gold(K, e) {
    // A star on a wand, twinkling.
    K.rod([0, -0.2, -0.02], [0, e.floor, -0.02], 0.034, '#8a52d6');
    for (const y of [-0.52, -0.6]) K.rod([0, y, -0.02], [0, y - 0.035, -0.02], 0.04, '#ffd23f');
    K.ext(P.oval(0.2, 0.05), '#6d3bb8', { y: e.floor + 0.035, z: -0.06, depth: 0.08, bevel: 0.02 });
    e.body('#ffab00', { depth: 0.16, bevel: 0.03, shade: [0.9, 1.08] });
    K.ext(P.from(shrunk(e.pts, 0.66)), '#ffd028', { z: 0.16, depth: 0.012, bevel: 0.004 });
    K.ext(P.from(shrunk(e.pts, 0.3)), '#ffe98a', { z: 0.172, depth: 0.008, bevel: 0.003 });
    const glints = [[-0.5, 0.42, 0.11], [0.52, 0.34, 0.09], [0.4, -0.22, 0.07], [-0.44, -0.14, 0.08], [0.02, 0.33, 0.05], [-0.2, 0.62, 0.06], [0.62, 0.02, 0.055]].map(([x, y, r]) => {
      const part = e.part(glint());
      twinkle(part.K, 0, 0, 0, r);
      part.g.position.set(x, y, 0.19);
      return part.g;
    });
    return {
      rim: 0.125, arrive: 'drop',
      tick(t, now) { glints.forEach((g, i) => { const k = 0.5 + 0.5 * Math.sin(now * 3.1 + i * 1.9); g.scale.setScalar(0.1 + 1.0 * k * k); g.rotation.z = now * 0.6 + i; }); },
    };
  },

  red(K, e) {
    // A badge: a red star with two ribbon tails under it.
    for (const side of [-1, 1]) {
      K.ext(P.from([[side * 0.03, -0.1], [side * 0.23, -0.1], [side * 0.3, e.floor], [side * 0.19, e.floor + 0.09], [side * 0.08, e.floor]]), side < 0 ? '#1f5fd0' : '#2f7bf0', { z: 0.01, depth: 0.03, bevel: 0.006 });
    }
    e.body('#e22b2b', { depth: 0.16, bevel: 0.03, shade: [0.9, 1.08] });
    K.ext(P.holed(P.from(shrunk(e.pts, 0.74)), P.from(shrunk(e.pts, 0.64).reverse())), '#ffffff', { z: 0.16, depth: 0.005 });
    K.ext(P.disc(0.1), '#ffd23f', { z: 0.16, depth: 0.014, bevel: 0.005 });
    K.ext(P.stroke([[-0.33, 0.13], [-0.2, 0.19]], 0.026), '#ff9d95', { z: 0.162, depth: 0.003 });
    return { rim: 0.125, arrive: 'drop' };
  },

  /* --------------------------------------------------------- diamond -- */
  kite(K, e) {
    e.body('#fffdf2', { depth: 0.05, bevel: 0.012 });
    const quarter = (sx, sy, color) => K.ext(P.from(shrunk([[0, 0], [0.42 * sx, 0], [0, 0.6 * sy]], 0.9, 0.14 * sx, 0.2 * sy)), color, { z: 0.05, depth: 0.006 });
    quarter(-1, 1, '#e3342b'); quarter(1, 1, '#ffc928'); quarter(1, -1, '#2f9e44'); quarter(-1, -1, '#1f5fd0');
    K.rod([0, -0.58, 0.066], [0, 0.58, 0.066], 0.011, '#8a5a2b');
    K.rod([-0.4, 0, 0.066], [0.4, 0, 0.066], 0.011, '#8a5a2b');
    const tail = e.tail(['#e3342b', '#ffc928', '#2f9e44']);
    return { rim: 0.04, tick: (t, now) => tail(now) };
  },

  card(K, e) {
    e.body('#d61f3c', { depth: 0.14, bevel: 0.035 });
    const T = [0, 0.6], R = [0.42, 0], B = [0, -0.6], L = [-0.42, 0];
    const t = [0, 0.27], r = [0.19, 0], b = [0, -0.27], l = [-0.19, 0];
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const facet = (pts, color) => K.ext(P.from(shrunk(pts, 0.94, (pts[0][0] + pts[1][0] + pts[2][0]) / 3, (pts[0][1] + pts[1][1] + pts[2][1]) / 3)), color, { z: 0.133, depth: 0.012, bevel: 0.004 });
    K.ext(P.from(shrunk([t, r, b, l], 0.94)), '#ff7184', { z: 0.133, depth: 0.016, bevel: 0.005 });
    facet([T, mid(T, L), t], '#ff5a70'); facet([mid(T, L), L, l], '#f23c57'); facet([t, mid(T, L), l], '#ff8b9a');
    facet([T, t, mid(T, R)], '#f23c57'); facet([mid(T, R), r, R], '#c2182f'); facet([t, r, mid(T, R)], '#e02a45');
    facet([B, b, mid(B, L)], '#c2182f'); facet([mid(B, L), l, L], '#e02a45'); facet([b, l, mid(B, L)], '#d61f3c');
    facet([B, mid(B, R), b], '#a31226'); facet([mid(B, R), R, r], '#b3152b'); facet([b, mid(B, R), r], '#c2182f');
    const glints = [[-0.16, 0.36, 0.1], [0.22, 0.14, 0.07], [-0.24, -0.1, 0.06], [0.1, -0.34, 0.07]].map(([x, y, s]) => {
      const part = e.part(glint());
      twinkle(part.K, 0, 0, 0, s);
      part.g.position.set(x, y, 0.17);
      return part.g;
    });
    return {
      rim: 0.105,
      tick(t, now) { glints.forEach((g, i) => { const k = 0.5 + 0.5 * Math.sin(now * 2.8 + i * 2.2); g.scale.setScalar(0.1 + k * k); }); },
    };
  },

  patang(K, e) {
    e.body('#7a3fd0', { depth: 0.05, bevel: 0.012 });
    K.ext(P.from([[-0.34, -0.11], [0.34, -0.11], [0.42, 0], [0.34, 0.11], [-0.34, 0.11], [-0.42, 0]].map(([x, y]) => [x * 0.95, y])), '#ff7ac2', { z: 0.05, depth: 0.006 });
    for (const side of [-1, 1]) {
      K.ext(P.disc(0.085), '#ffffff', { z: 0.05, depth: 0.006, x: side * 0.13, y: 0.27 });
      K.ext(P.disc(0.045), INK, { z: 0.056, depth: 0.004, x: side * 0.13, y: 0.26 });
    }
    K.ext(P.stroke(arc(0, -0.2, 0.12, 205 * DEG, 335 * DEG, 10), 0.03), '#ffd23f', { z: 0.05, depth: 0.006 });
    K.rod([0, -0.58, 0.066], [0, 0.58, 0.066], 0.01, '#5a2e9c');
    K.ext(P.from([[-0.1, -0.74], [0.1, -0.74], [0, -0.56]]), '#ff7ac2', { z: 0.0, depth: 0.03, bevel: 0.006 });
    const tail = e.tail(['#ffd23f', '#ff7ac2', '#22b8d8'], -0.74);
    return { rim: 0.04, tick: (t, now) => tail(now) };
  },

  /* ----------------------------------------------------------- heart -- */
  balloon(K, e) {
    e.body('#ef2439', { depth: 0.36, bevel: 0.13, seg: 5, shade: [0.8, 1.1] }, gloss());
    const shine = e.part(sticker());
    shine.K.ext(P.stroke(arc(-0.28, 0.2, 0.17, 100 * DEG, 190 * DEG, 10), 0.05), '#ffb3bd', { z: 0.33, depth: 0.003 });
    shine.K.ext(P.disc(0.03), '#ffb3bd', { z: 0.33, depth: 0.003, x: -0.4, y: 0.05 });
    K.ext(P.from([[-0.05, -0.56], [0.05, -0.56], [0, -0.47]]), '#c4182b', { z: 0.14, depth: 0.08, bevel: 0.02 });
    const string = e.string(-0.56, '#7a6a5a');
    return { rim: 0.2, tick: (t, now) => string(now) };
  },

  chocolates(K, e) {
    e.body('#b21d33', { depth: 0.16, bevel: 0.03, shade: [0.88, 1.08] });
    K.ext(P.from(offset(e.pts, -0.065)), '#f8dcbb', { z: 0.155, depth: 0.008 });
    const sweets = [[-0.27, 0.24], [0, 0.13], [0.27, 0.24], [-0.19, -0.03], [0.19, -0.03], [0, -0.16], [0, -0.34]];
    sweets.forEach(([x, y], i) => {
      K.ext(P.disc(0.105), '#e8b46a', { z: 0.163, depth: 0.006, x, y });
      const dark = i % 3 === 1;
      K.ball(x, y, 0.17, 0.078, dark ? '#3d1f10' : '#6a3a1c', { sz: 0.7, seg: 14 });
      if (i % 2) K.ext(P.stroke([[-0.045, -0.02], [-0.015, 0.02], [0.015, -0.02], [0.045, 0.02]], 0.014), '#f3e2c4', { z: 0.222, depth: 0.004, x, y });
      else K.ball(x, y, 0.223, 0.022, i % 4 ? '#ff7aa8' : '#f3e2c4', { sz: 0.6, seg: 8 });
    });
    for (const side of [-1, 1]) K.ext(P.oval(0.1, 0.055, side * 0.1, 0.36, side * 0.5), '#ffd23f', { z: 0.165, depth: 0.03, bevel: 0.01 });
    K.ball(0, 0.34, 0.19, 0.04, '#f1b90f', { seg: 10 });
    return { rim: 0.13 };
  },

  lollipops(K, e) {
    // Three on their sticks in a stand: the big one, and one at each side that does not hide it.
    const others = [[-0.82, -0.3, 0.5, 0.2, '#ff5fa8', '#ffd3e6'], [0.82, -0.3, 0.5, -0.2, '#ff9a1f', '#ffe3b0']];
    const one = (x, y, s, turn, deep, pale, z) => {
      const here = e.pts.map(([px, py]) => [px * s, py * s]);
      const down = [Math.sin(turn), -Math.cos(turn)];
      const from = [x + down[0] * 0.42 * s, y + down[1] * 0.42 * s];
      const reach = (e.floor - from[1]) / down[1];
      K.rod([from[0], from[1], z + 0.05], [from[0] + down[0] * reach, e.floor, z + 0.05], 0.03 * Math.sqrt(s), '#f1dcb4');
      K.ext(P.from(here), deep, { x, y, rot: turn, z, depth: 0.13, bevel: 0.035, seg: 3 });
      [[0.74, pale], [0.5, deep], [0.26, pale]].forEach(([k, color], i) => {
        K.ext(P.from(shrunk(here, k, 0, 0.05 * s)), color, { x, y, rot: turn, z: z + 0.13 + i * 0.004, depth: 0.004 });
      });
      K.ext(P.stroke(arc(-0.26 * s, 0.2 * s, 0.16 * s, 100 * DEG, 185 * DEG, 8), 0.04 * s), '#ffffff', { x, y, rot: turn, z: z + 0.143, depth: 0.003 });
    };
    for (const [x, y, s, turn, deep, pale] of others) one(x, y, s, turn, deep, pale, -0.02);
    one(0, 0, 1, 0, '#ef2439', '#ffc6cf', 0);
    K.ext(P.rect(1.9, 0.1, 0, e.floor + 0.05, 0.05), '#f2b7cf', { z: -0.12, depth: 0.3, bevel: 0.03 });
    return { rim: 0.1, arrive: 'drop', extra: others.map(([x, y, s, turn]) => [x, y, s, turn, -0.02]) };
  },

  /* -------------------------------------------------------- crescent -- */
  moon(K, e) {
    e.body('#ffd43a', { depth: 0.18, bevel: 0.014, shade: [0.88, 1.08] });
    for (const [x, y, r] of [[-0.27, 0.27, 0.04], [-0.31, -0.2, 0.05], [-0.16, -0.38, 0.03], [-0.12, 0.4, 0.025]]) K.ext(P.disc(r), '#f3bd17', { z: 0.18, depth: 0.004, x, y });
    const face = e.part(sticker());
    face.K.ext(P.stroke(arc(-0.16, 0.14, 0.05, 200 * DEG, 340 * DEG, 8), 0.022), INK, { z: 0.181, depth: 0.004 });
    face.K.ext(P.stroke(arc(-0.2, -0.02, 0.075, 250 * DEG, 345 * DEG, 8), 0.024), INK, { z: 0.181, depth: 0.004 });
    face.K.ext(P.disc(0.04), '#ffa24a', { z: 0.181, depth: 0.003, x: -0.3, y: 0.03 });
    return { rim: 0.16 };
  },

  banana(K, e) {
    // The crescent lying on its back: a stalk at one point, a dark tip at the other, and the long ridges of its skin.
    e.body('#ffd21a', { depth: 0.22, bevel: 0.014, shade: [0.86, 1.08] });
    const along = (d, cut, width, color) => K.ext(P.stroke(middle(e.arcs(d).outer, cut), width), color, { z: 0.22, depth: 0.004 });
    along(0.05, 0.22, 0.026, '#fff08f');
    along(0.115, 0.1, 0.013, '#dfa200');
    along(0.2, 0.2, 0.011, '#dfa200');
    const [stalk, tip] = e.tips();
    K.rod([stalk.at[0] - stalk.out[0] * 0.07, stalk.at[1] - stalk.out[1] * 0.07, 0.11], [stalk.at[0] + stalk.out[0] * 0.07, stalk.at[1] + stalk.out[1] * 0.07, 0.11], 0.04, '#8a9a2c');
    K.ball(stalk.at[0] + stalk.out[0] * 0.075, stalk.at[1] + stalk.out[1] * 0.075, 0.11, 0.046, '#6b4a1f', { seg: 10 });
    K.ball(tip.at[0] - tip.out[0] * 0.03, tip.at[1] - tip.out[1] * 0.03, 0.11, 0.045, '#4a3520', { sz: 1.6, seg: 10 });
    return { rim: 0.2 };
  },

  cashew(K, e) {
    // Roasted: pale brown, a shine down its fat outside curve and the seam a cashew has down its inside one.
    e.body('#e6ba78', { depth: 0.2, bevel: 0.014, shade: [0.86, 1.08] });
    K.ext(P.stroke(middle(e.arcs(0.085).outer, 0.2), 0.05), '#f6dfb2', { z: 0.2, depth: 0.004 });
    K.ext(P.stroke(middle(e.arcs(0.05).inner, 0.14), 0.014), '#b98445', { z: 0.2, depth: 0.004 });
    const freckles = middle(e.arcs(0.19).outer, 0.24);
    for (const k of [0.1, 0.36, 0.62, 0.9]) {
      const at = freckles[Math.floor((freckles.length - 1) * k)];
      K.ext(P.disc(0.012), '#c08f4f', { z: 0.2, depth: 0.004, x: at[0], y: at[1] });
    }
    return { rim: 0.18 };
  },

  /* ------------------------------------------------------ semicircle -- */
  slice(K, e) {
    e.body('#2a9a43', { depth: 0.16, bevel: 0.03 });
    const half = (r) => P.sector(0, r, Math.PI, TAU, 0, 0.3, 40);
    K.ext(half(0.545), '#f3f8e6', { z: 0.155, depth: 0.008 });
    K.ext(half(0.505), '#f23a4d', { z: 0.16, depth: 0.01, shade: [0.92, 1.06] });
    for (const [a, r] of [[205, 0.36], [235, 0.4], [270, 0.39], [305, 0.4], [335, 0.36], [222, 0.2], [255, 0.22], [287, 0.22], [318, 0.2]]) {
      const x = Math.cos(a * DEG) * r, y = 0.3 + Math.sin(a * DEG) * r;
      K.ext(P.oval(0.016, 0.03, 0, 0, 0), INK, { z: 0.17, depth: 0.004, x, y, rot: (a - 270) * DEG });
    }
    return { rim: 0.13 };
  },

  fan(K, e) {
    const BLADES = 14, each = Math.PI / BLADES;
    const blades = Array.from({ length: BLADES }, (_, i) => {
      const part = e.part();
      const deep = i % 2 ? '#e0408a' : '#ff8fc0';
      part.K.ext(P.sector(0.1, 0.6, QUARTER - each / 2, QUARTER + each / 2, 0, 0, 6), deep, { depth: 0.03, z: i * 0.0015 });
      part.K.ext(P.sector(0.5, 0.54, QUARTER - each / 2, QUARTER + each / 2, 0, 0, 6), '#ffd23f', { depth: 0.004, z: 0.031 + i * 0.0015 });
      part.K.ext(P.sector(0.3, 0.325, QUARTER - each / 2, QUARTER + each / 2, 0, 0, 6), '#fff0f7', { depth: 0.004, z: 0.031 + i * 0.0015 });
      part.K.ext(P.rect(0.018, 0.3, 0, 0.16), '#b9772f', { depth: 0.006, z: 0.031 + i * 0.0015 });
      part.g.position.y = -0.3;
      return part.g;
    });
    K.ext(P.sector(0, 0.13, 0, Math.PI, 0, -0.3, 16), '#b9772f', { z: 0.01, depth: 0.05, bevel: 0.01 });
    K.ext(P.sector(0, 0.045, 0, Math.PI, 0, -0.3, 12), '#ffd23f', { z: 0.06, depth: 0.012 });
    return {
      rim: 0.03, arrive: 'open',
      open(k) { blades.forEach((g, i) => { g.rotation.z = (QUARTER - each / 2 - i * each) * k; }); },
    };
  },

  bowl(K, e) {
    e.body('#2a7ad8', { depth: 0.34, bevel: 0.12, seg: 5, shade: [0.8, 1.08] });
    K.ext(P.rect(1.14, 0.05, 0, 0.268, 0.02), '#9fd0ff', { z: 0.325, depth: 0.012, bevel: 0.004 });
    for (let i = 0; i < 7; i += 1) K.ext(P.disc(0.034), '#ffffff', { z: 0.34, depth: 0.004, x: -0.36 + i * 0.12, y: 0.12 });
    const wave = Array.from({ length: 25 }, (_, i) => [-0.4 + i / 24 * 0.8, -0.04 + Math.sin(i / 24 * Math.PI * 5) * 0.035]);
    K.ext(P.stroke(wave, 0.026), '#ffd23f', { z: 0.34, depth: 0.004 });
    K.rod([0.24, 0.26, 0.1], [0.5, 0.58, 0.1], 0.024, '#c9d1d9');
    K.ball(0.5, 0.58, 0.1, 0.034, '#c9d1d9', { seg: 8 });
    const steam = e.steam([[-0.22, 0.34], [0.0, 0.36]]);
    return { rim: 0.2, tick: (t, now) => steam(now) };
  },
};

/** Where in a crescent's ring its two points are: the upper one and the lower one (it opens to the right). */
function crescentTips(plain) {
  const far = (keep) => plain.reduce((best, p, i) => (keep(p) && (best < 0 || p[0] > plain[best][0]) ? i : best), -1);
  return [far((p) => p[1] > 0), far((p) => p[1] < 0)];
}

let glintStuff = null;
/** Colour that is lit by nothing: a glint, a twinkle. */
const glint = () => (glintStuff ??= new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));

/** One thing of one shape, in the outline's units, with its own outline ready to wear. */
function makeThing(kind, id) {
  const spec = thingOf(kind, id) ?? {};
  const turn = spec.turn ?? 0;
  const pts = turned(loop(kind), turn);
  const box = turnedBox(kind, turn);
  const size = heroSize(kind, turn, spec.scale ?? 1, spec.hover ?? 0);
  const group = new THREE.Group();
  const waiting = [];
  const K = makeKit();
  const materials = new Map([[K, toy()]]);
  const e = {
    pts, kind, group,
    floor: box[2] - (spec.hover ?? 0) / size,
    body(color, options = {}, material = null) {
      K.ext(P.from(pts), color, { shade: [0.88, 1.06], ...options });
      if (material) materials.set(K, material);
    },
    part(material = toy()) {
      const part = { K: makeKit(), g: new THREE.Group() };
      materials.set(part.K, material);
      waiting.push(part);
      group.add(part.g);
      return part;
    },
    picture(wide, high, px, draw) { return picture(wide, high, px, draw); },
    /** The two points of a crescent: where each is, and which way it points out of the shape. */
    tips() {
      const plain = loop(kind);
      return crescentTips(plain).map((i) => {
        const near = [-6, -5, -4, 4, 5, 6].map((d) => plain[(i + d + plain.length) % plain.length]);
        const mid = [near.reduce((sum, p) => sum + p[0], 0) / near.length, near.reduce((sum, p) => sum + p[1], 0) / near.length];
        const long = Math.hypot(plain[i][0] - mid[0], plain[i][1] - mid[1]) || 1;
        const [at, out] = turned([plain[i], [(plain[i][0] - mid[0]) / long, (plain[i][1] - mid[1]) / long]], turn);
        return { at, out };
      });
    },
    /** A crescent's two curves, `d` in from its edge: the long `outer` one and the bitten `inner` one, each from point to point. */
    arcs(d = 0) {
      const plain = loop(kind);
      const [top, low] = crescentTips(plain);
      const ring = turned(offset(plain, -d), turn);
      // The ring goes clockwise from its top: the upper point comes first, then the bite, then the lower point.
      return { inner: ring.slice(top, low + 1), outer: [...ring.slice(low), ...ring.slice(0, top + 1)] };
    },
    /** Wisps of steam over a hot thing, rising from these places. */
    steam(places) {
      const wisps = places.map(([x, y], i) => {
        const mesh = lit(new THREE.Mesh(
          new THREE.ShapeGeometry(P.stroke(Array.from({ length: 13 }, (_, k) => [Math.sin(k / 12 * Math.PI * 2) * 0.03, k / 12 * 0.2]), 0.026)),
          new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
        ), { cast: false });
        mesh.userData.own = true;
        mesh.userData.home = [x, y, i];
        group.add(mesh);
        return mesh;
      });
      return (now) => wisps.forEach((mesh) => {
        const [x, y, i] = mesh.userData.home;
        const k = ((now * 0.45 + i * 0.5) % 1 + 1) % 1;
        mesh.position.set(x + Math.sin(now * 1.3 + i) * 0.015, y + k * 0.16, 0.12);
        mesh.material.opacity = 0.75 * hump(k);
      });
    },
    /** A kite's tail: a string of bows from its lowest point down to the table, swinging. */
    tail(colours, from = box[2]) {
      const long = from - e.floor - 0.02;
      const bows = colours.map((color, i) => {
        const part = e.part();
        for (const side of [-1, 1]) part.K.ext(P.from([[0, 0], [side * 0.075, 0.04], [side * 0.075, -0.04]]), color, { depth: 0.012, z: 0.01 });
        part.home = from - long * (i + 0.8) / colours.length;
        return part;
      });
      const line = e.part(sticker());
      const N = 10;
      const pieces = Array.from({ length: N }, () => {
        const piece = { K: makeKit(), g: new THREE.Group() };
        piece.K.ext(P.rect(0.012, long / N * 1.08, 0, -long / N / 2), '#7a6a5a', { depth: 0.004, z: 0.012 });
        materials.set(piece.K, sticker());
        waiting.push(piece);
        line.g.add(piece.g);
        return piece.g;
      });
      const sway = (y, now) => Math.sin(now * 2.1 + (from - y) * 7) * 0.05 * ((from - y) / long);
      return (now) => {
        pieces.forEach((g, i) => {
          const y0 = from - long * i / N, y1 = from - long * (i + 1) / N;
          g.position.set(sway(y0, now), y0, 0);
          g.rotation.z = Math.atan2(sway(y1, now) - sway(y0, now), y0 - y1);
        });
        bows.forEach((bow) => { bow.g.position.set(sway(bow.home, now), bow.home, 0); bow.g.rotation.z = Math.sin(now * 2.1 + bow.home * 7) * 0.3; });
      };
    },
    /** A balloon's string: from `from` down to the table, waving a little. */
    string(from, color) {
      const long = from - e.floor;
      const N = 12;
      const pieces = Array.from({ length: N }, () => {
        const piece = { K: makeKit(), g: new THREE.Group() };
        piece.K.ext(P.rect(0.012, long / N * 1.1, 0, -long / N / 2), color, { depth: 0.004, z: 0.17 });
        materials.set(piece.K, sticker());
        waiting.push(piece);
        group.add(piece.g);
        return piece.g;
      });
      const sway = (y, now) => Math.sin(now * 1.8 + (from - y) * 9) * 0.03 * Math.sin((from - y) / long * Math.PI);
      return (now) => pieces.forEach((g, i) => {
        const y0 = from - long * i / N, y1 = from - long * (i + 1) / N;
        g.position.set(sway(y0, now), y0, 0);
        g.rotation.z = Math.atan2(sway(y1, now) - sway(y0, now), y0 - y1);
      });
    },
  };
  const made = THINGS[id]?.(K, e) ?? {};
  if (K.parts.length) group.add(K.mesh(materials.get(K)));
  for (const part of waiting) if (part.K.parts.length) part.g.add(part.K.mesh(materials.get(part.K)));

  // Its own outline, worn once the shape has thrown it over; and one for each more of it (three lollipops).
  const worn = new THREE.Group();
  const rim = made.rim ?? 0.1;
  const main = makeRibbon(loop(kind), SHAPE_COLOURS[kind], WORN);
  main.group.rotation.z = turn * QUARTER;
  main.group.position.z = rim;
  worn.add(main.group);
  const more = (made.extra ?? []).map(([x, y, s, lean, z]) => {
    const ribbon = makeRibbon(loop(kind), SHAPE_COLOURS[kind], WORN);
    ribbon.group.position.set(x, y, rim + (z ?? 0));
    ribbon.group.rotation.z = turn * QUARTER + lean;
    ribbon.group.scale.setScalar(s);
    worn.add(ribbon.group);
    return ribbon;
  });
  worn.visible = false;
  group.add(worn);
  made.tick?.(3, 3);
  made.open?.(1);
  made.roll?.(1);
  return { group, made, worn, ribbons: [main, ...more], turn, box, size, rim, hover: spec.hover ?? 0, kind, id };
}

/* ================================================================ the show */

/** Throw away what a group was made of, but never the paint everything shares. */
function scrap(group) {
  group.traverse((part) => {
    if (!part.isMesh) return;
    part.geometry?.dispose();
    if (part.userData.own) { part.material?.map?.dispose(); part.material?.dispose?.(); }
  });
  group.clear();
}

/** Stand `it` on the table at `x`, `size` metres to its unit, `up` metres off it. */
function stand(it, x, size, up = 0, z = 0) {
  it.group.position.set(x, -it.box[2] * size + up, z);
  it.group.scale.setScalar(size);
}

AFRAME.registerComponent('shapeshow', {
  schema: {
    /** hello | name | thing */
    scene: { type: 'string', default: 'thing' },
    shape: { type: 'string', default: 'circle' },
    thing: { type: 'string', default: '' },
    /** Seconds into the step: when the outline leaves the shape, and when it lands on the thing. */
    lift: { type: 'number', default: 1.9 },
    land: { type: 'number', default: 2.85 },
    /** Which step shows it (1 is the first): it makes itself ready during the step before, so its own begins without a stumble. */
    step: { type: 'int', default: 0 },
  },

  init() {
    this.root = new THREE.Group();
    this.el.setObject3D('mesh', this.root);
    this.built = false;
    this.unseen = 0;
  },

  tick(_, dt) {
    if (!this.el.object3D.visible) {
      const next = this.data.step > 1 && stepNumber() === this.data.step - 1;
      if (next) {
        if (!this.built && stepSeconds() > 2.2) { this.build(); this.built = true; this.pose(0, lessonSeconds()); }
        this.unseen = 0;
      // Put away a little after its step has gone by: forty steps of things are not kept for a lesson that shows one.
      } else if (this.built && (this.unseen += dt) > 4000) { scrap(this.root); this.built = false; }
      return;
    }
    this.unseen = 0;
    if (!this.built) { this.build(); this.built = true; }
    this.pose(stepSeconds(), lessonSeconds());
  },

  build() {
    const { scene, shape, thing } = this.data;
    const root = this.root;
    if (scene === 'hello') {
      const step = makeKit();
      step.ext(P.rect(3.1, 0.26, 0, 0, 0.13), '#eddcbe', { depth: HELLO.step - 0.04, shade: [0.92, 1.0] });
      step.ext(P.rect(3.18, 0.32, 0, 0, 0.16), '#fbf2e0', { z: HELLO.step - 0.04, depth: 0.04, bevel: 0.012 });
      const riser = lit(step.mesh(), { take: true });
      riser.rotation.x = -QUARTER;
      riser.position.z = HELLO.back;
      root.add(riser);
      this.pals = FAMILIES.map((family, i) => {
        const pal = makePal(family.id);
        const box = turnedBox(family.id);
        pal.box = box;
        pal.size = Math.min(HELLO.size / (box[1] - box[0]), HELLO.size / (box[3] - box[2]));
        pal.x = ((i % 5) - 2) * HELLO.apart;
        pal.up = i < 5 ? 0 : HELLO.step;
        pal.z = i < 5 ? HELLO.front : HELLO.back;
        root.add(pal.group);
        return pal;
      });
      return;
    }
    const family = FAMILIES.find((one) => one.id === shape);
    const colour = SHAPE_COLOURS[shape];
    this.pal = makePal(shape);
    this.pal.box = turnedBox(shape);
    // On its own step the shape has the table to itself, and is a little bigger than any thing will be.
    this.palBig = heroSize(shape) * 1.04;
    this.palSmall = Math.min(SPOT.pal.size / (this.pal.box[1] - this.pal.box[0]), SPOT.pal.size / (this.pal.box[3] - this.pal.box[2]));
    root.add(this.pal.group);
    if (scene !== 'thing') return;

    const n = Math.max(0, family.things.findIndex((one) => one.id === thing));
    this.n = n;
    this.hero = makeThing(shape, family.things[n].id);
    root.add(this.hero.group);
    this.before = family.things.slice(0, n).map((one) => {
      const it = makeThing(shape, one.id);
      it.worn.visible = true;
      it.small = Math.min(SPOT.parkedSize / (it.box[1] - it.box[0]), SPOT.parkedSize / (it.box[3] - it.box[2])) * (it.made.extra ? 0.62 : 1);
      root.add(it.group);
      return it;
    });
    // The outline in the air, between the shape and the thing.
    this.flying = makeRibbon(loop(shape), SHAPE_COLOURS[shape], WORN);
    this.flying.group.visible = false;
    root.add(this.flying.group);

    // And a ring of small sparks that flies off the thing's edge as the outline lands on it.
    const ring = turned(loop(shape), this.hero.turn);
    const one = makeKit();
    twinkle(one, 0, 0, 0, 0.06, mix(colour, '#ffffff', 0.2));
    const shared = mergeParts(one.parts);
    this.sparks = Array.from({ length: 10 }, (_, i) => {
      const at = ring[Math.floor((i + 0.5) / 10 * ring.length)];
      const long = Math.hypot(at[0], at[1]) || 1;
      const mesh = lit(new THREE.Mesh(shared, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })), { cast: false });
      mesh.renderOrder = 24;
      mesh.userData.own = true;
      mesh.userData.from = at;
      mesh.userData.out = [at[0] / long, at[1] / long];
      mesh.visible = false;
      this.hero.group.add(mesh);
      return mesh;
    });
  },

  /** Everything where it is `t` seconds into the step (`now`: seconds into the lesson, for what never stops moving). */
  pose(t, now) {
    const { scene } = this.data;
    if (scene === 'hello') return this.poseHello(t, now);
    if (scene === 'name') return this.poseName(t, now);
    return this.poseThing(t, now);
  },

  /** The ten shapes pop up one after another, front row and then back, and then bob in a wave. */
  poseHello(t, now) {
    this.pals.forEach((pal, i) => {
      const k = (t - 0.5 - i * 0.3) / 0.5;
      const up = backOut(k);
      pal.group.visible = k > 0;
      const wave = Math.max(0, Math.sin(now * 2.6 - i * 0.7)) * 0.05 * smooth(k - 1);
      stand(pal, pal.x, pal.size * up, pal.up + wave, pal.z);
      pal.group.rotation.z = Math.sin(now * 1.3 + i) * 0.04;
      pal.face.set({ blink: blinking(now, i), lookX: Math.sin(now * 0.8 + i * 0.9) * 0.6, joy: 0.3 + 0.3 * Math.sin(now * 2.6 - i * 0.7) });
      pal.ribbon.glow(0);
    });
  },

  /** One shape, big: it pops up, and a bright bead runs round it drawing its bold outline. */
  poseName(t, now) {
    const pal = this.pal;
    const START = 0.9, END = 3.3;
    const up = backOut((t - 0.05) / 0.6);
    const done = smooth((t - END) / 0.3);
    const cheer = hump((t - END) / 0.7);
    stand(pal, SPOT.hero.x, this.palBig * up * (1 + 0.04 * cheer), 0.14 * cheer);
    pal.group.rotation.set(0, Math.sin(now * 0.9) * 0.1 * (1 - smooth((t - START + 0.3) / 0.4)) + 0, 0);
    const k = clamp01((t - START) / (END - START));
    const eased = k * k * (3 - 2 * k) * 0.5 + k * 0.5;
    pal.ribbon.reveal(eased);
    pal.ribbon.glow(0.5 * hump((t - END + 0.1) / 0.9) + 0.25 * done * (0.6 + 0.4 * Math.sin(now * 2.2)));
    const at = pal.pts[Math.min(pal.pts.length - 1, Math.floor(eased * pal.pts.length))];
    pal.bead.visible = t > START - 0.25 && t < END + 0.15;
    pal.bead.position.set(at[0], at[1], 0.14);
    pal.bead.scale.setScalar((0.9 + 0.25 * Math.sin(now * 14)) * smooth((t - START + 0.25) / 0.2) * (1 - smooth((t - END) / 0.15)));
    // Its eyes follow the bead round, and then look at the child.
    pal.face.set({ blink: blinking(now, 1), lookX: at[0] * 1.6 * (1 - done), lookY: at[1] * 1.6 * (1 - done), joy: 0.2 + 0.8 * done });
  },

  /** A thing of the shape, the shape looking on, and the outline thrown from one to the other. */
  poseThing(t, now) {
    const { lift, land } = this.data;
    const pal = this.pal, hero = this.hero;
    const move = smooth((t - 0.05) / 0.75);
    const landed = t >= land;

    // The shape: on the first thing it steps aside from the middle; after that it is already there.
    const aside = this.n === 0 ? move : 1;
    const ready = hump((t - lift + 0.4) / 0.5);          // it gathers itself to throw
    const cheer = hump((t - land) / 0.65);
    const palSize = lerp(this.palBig, this.palSmall, aside);
    const palX = lerp(SPOT.hero.x, SPOT.pal.x, aside);
    stand(pal, palX, palSize, 0.22 * hump(aside) * (this.n === 0 ? 1 : 0) + 0.13 * cheer);
    pal.group.scale.set(palSize * (1 + 0.1 * ready - 0.04 * cheer), palSize * (1 - 0.1 * ready + 0.08 * cheer), palSize);
    // It never turns away: a circle seen from the side is an oval. It leans, and its eyes go to the thing.
    pal.group.rotation.set(0, 0, Math.sin(now * 1.1) * 0.03 - 0.05 * aside * (1 - cheer));
    pal.ribbon.reveal(1);
    pal.ribbon.glow(0.55 * hump((t - lift + 0.35) / 0.6));
    pal.face.set({ blink: blinking(now, 2), lookX: 0.9 * aside * (1 - cheer), joy: 0.15 + 0.85 * smooth((t - land) / 0.3) });

    // The things already named: the last one hops from the middle to its place; the one before is there.
    this.before.forEach((it, i) => {
      const place0 = SPOT.parked[i];
      const going = i === this.n - 1 ? move : 1;
      const size = lerp(it.size, it.small, going);
      const x = lerp(SPOT.hero.x, place0.x, going);
      stand(it, x, size, it.hover * (size / it.size) + 0.2 * hump(going) * (i === this.n - 1 ? 1 : 0), 0.04 * going);
      it.group.rotation.set(0, 0, 0);
      it.ribbons.forEach((ribbon) => { ribbon.reveal(1); ribbon.glow(0); });
    });

    // The thing itself: it comes in, shows itself from side to side, and faces the child for the outline.
    const IN = 0.5, came = (t - IN) / 0.75;
    const how = hero.made.arrive ?? (hero.hover ? 'float' : 'drop');   // a thing on a stick says 'drop' itself
    hero.group.visible = came > 0;
    let up = hero.hover, x = SPOT.hero.x, grow = 1;
    if (how === 'float') { const k = 1 - backOut(came) ; up += 0.5 * k; x += 0.9 * k; up += Math.sin(now * 1.5) * 0.025; }
    else if (how === 'open') { grow = backOut(came); hero.made.open?.(smooth((t - IN - 0.25) / 0.9)); }
    else {
      // It drops a little way and grows as it comes, so it never falls through its own name.
      up += (1 - bounceOut(came)) * 0.42;
      grow = 0.55 + 0.45 * smooth(came / 0.6);
      if (how === 'roll') hero.made.roll?.(smooth(came));
    }
    const hit = hump((t - land) / 0.42);
    stand(hero, x, hero.size * grow * (1 + 0.03 * hit), up);
    const show = smooth((t - IN - 0.6) / 0.3) * (1 - smooth((t - lift + 0.55) / 0.5));
    hero.group.rotation.set(0, Math.sin((t - IN - 0.6) * 2.3) * 0.24 * show, hero.hover ? Math.sin(now * 1.2) * 0.02 : 0);
    hero.made.tick?.(Math.max(0, t - IN), now);

    // The outline: off the shape, through the air, on to the thing.
    const flying = this.flying;
    const k = smooth((t - lift) / (land - lift));
    flying.group.visible = t >= lift && !landed;
    if (flying.group.visible) {
      const from = pal.group.position, to = hero.group.position;
      // It stays the shape's own size until it is clear of the shape's name, and opens out as it arrives.
      const size = lerp(palSize, hero.size, smooth((k - 0.42) / 0.58));
      const quarter = hero.turn === 3 ? -1 : hero.turn;
      flying.group.position.set(lerp(from.x, to.x, k), lerp(from.y, to.y, k) + 0.08 * hump(k), lerp(0.13 * palSize, hero.rim * hero.size, k) + 0.16 * hump(k));
      flying.group.scale.setScalar(size * (1 + 0.06 * hump(k)));
      flying.group.rotation.z = quarter * QUARTER * k;
      flying.glow(0.9);
    }
    const burst = (t - land) / 0.75;
    this.sparks.forEach((spark, i) => {
      spark.visible = burst > 0 && burst < 1;
      if (!spark.visible) return;
      const far = 0.06 + 0.13 * (1 - (1 - burst) ** 2) * (0.7 + 0.3 * (i % 3));
      spark.position.set(spark.userData.from[0] + spark.userData.out[0] * far, spark.userData.from[1] + spark.userData.out[1] * far, hero.rim + 0.03);
      spark.scale.setScalar(hump(burst) * (0.7 + 0.25 * (i % 2)));
      spark.rotation.z = burst * 1.6 + i;
      spark.material.opacity = Math.min(1, 2.2 * (1 - burst));
    });
    hero.worn.visible = landed;
    if (landed) {
      const pop = 1 + 0.04 * hump((t - land) / 0.4);
      hero.ribbons.forEach((ribbon, i) => {
        const late = i ? smooth((t - land - 0.1 - i * 0.12) / 0.3) : 1;
        ribbon.group.visible = late > 0;
        if (i) ribbon.group.scale.setScalar(hero.made.extra[i - 1][2] * backOut((t - land - 0.1 - i * 0.12) / 0.4));
        else ribbon.group.scale.setScalar(pop);
        ribbon.reveal(1);
        ribbon.glow(0.9 * (1 - smooth((t - land) / 1.2)) + 0.32 + 0.16 * Math.sin(now * 2.4));
      });
    }
  },

  remove() {
    scrap(this.root);
    this.el.removeObject3D('mesh');
  },
});

/* ================================================================ the page */

/** "1:#fff4dc 2:#dcecfb 6:#ffe9dc": from which step each colour is the page. */
function pagesFrom(text) {
  return String(text ?? '').trim().split(/\s+/).filter(Boolean).map((one) => {
    const [from, color] = one.split(':');
    return { from: Number(from), color: new THREE.Color(color) };
  }).filter((one) => Number.isFinite(one.from)).sort((a, b) => a.from - b.from);
}

/**
 * The page: one colour all round, overhead and underfoot, and a floor that
 * shows only the shadows on it (the trick of builders/studio.js). The colour
 * is the step's: each shape has its own page, and one melts into the next.
 */
AFRAME.registerComponent('tintpage', {
  schema: {
    pages: { type: 'string', default: '1:#fff4dc' },
    radius: { type: 'number', default: 60 },
    floor: { type: 'number', default: 24 },
    shade: { type: 'color', default: '#6b5137' },
    strength: { type: 'number', default: 0.2 },
  },

  init() {
    const { radius, floor, shade, strength } = this.data;
    this.pages = pagesFrom(this.data.pages);
    this.group = new THREE.Group();
    this.wall = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 32, 20),
      new THREE.MeshBasicMaterial({ color: this.pages[0]?.color ?? '#ffffff', side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }),
    );
    this.wall.renderOrder = -10;
    this.wall.frustumCulled = false;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(floor, floor), new THREE.ShadowMaterial({ color: shade, opacity: strength, fog: false }));
    ground.rotation.x = -QUARTER;
    ground.receiveShadow = true;
    ground.userData.castShadow = false;
    this.group.add(this.wall, ground);
    this.el.setObject3D('tintpage', this.group);
    this.tint = new THREE.Color();
  },

  colourAt(step) {
    let color = this.pages[0]?.color;
    for (const page of this.pages) if (page.from <= step) color = page.color;
    return color;
  },

  tick() {
    if (!this.wall || !this.pages.length) return;
    this.wall.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    const step = stepNumber();
    this.tint.copy(this.colourAt(step - 1)).lerp(this.colourAt(step), smooth(stepSeconds() / 0.7));
    this.wall.material.color.copy(this.tint);
  },

  remove() {
    this.wall?.geometry.dispose();
    this.wall?.material.dispose();
    this.el.removeObject3D('tintpage');
  },
});

/** The low table: a long slab with round ends, pale as paper, that takes the shadows of what stands on it. */
AFRAME.registerComponent('shapetable', {
  schema: {
    wide: { type: 'number', default: 3.5 },
    deep: { type: 'number', default: 0.8 },
    top: { type: 'number', default: 0.62 },
    color: { type: 'color', default: '#fbf2e0' },
    side: { type: 'color', default: '#eddcbe' },
  },

  init() {
    const { wide, deep, top, color, side } = this.data;
    const K = makeKit();
    K.ext(P.rect(wide - 0.08, deep - 0.08, 0, 0, deep / 2 - 0.04), side, { depth: top - 0.04, shade: [0.86, 1.0] });
    K.ext(P.rect(wide, deep, 0, 0, deep / 2), color, { z: top - 0.04, depth: 0.04, bevel: 0.012 });
    const mesh = lit(K.mesh(), { take: true });
    mesh.rotation.x = -QUARTER;
    this.el.setObject3D('mesh', mesh);
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});
