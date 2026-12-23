/**
 * How a butterfly grows, played on one big milkweed leaf ("तितली का जीवन चक्र").
 *
 * The child is as small as a ladybird: one milkweed stem stands close to them,
 * with one leaf as wide as half the picture and one twig over it, on a plain
 * page. Nothing else is there. The lesson (tools/build/butterflycycle.js) is one
 * life, a step a line:
 *
 *   hello    a butterfly flies in and lands on the leaf
 *   egg      she dips and leaves one pearly egg; she goes, and the egg comes close
 *   hatch    the egg wobbles and cracks, and a tiny striped caterpillar comes out
 *   eat      it takes round bites out of the leaf
 *   grow     with every bite it swells, till it is long and fat, and pats its tummy
 *   pupa     it climbs to the twig, hangs in a J, and a jade case closes over it
 *   change   the case turns to glass, and folded orange wings are seen in it
 *   out      the case splits and the butterfly pulls itself out, small and crumpled
 *   fly      its wings open wide, flap twice, and it flies away in a loop
 *   cycle    the four of them round a wheel of vine, each hopping as it is named;
 *            the butterfly lays an egg again, and the wheel goes round once
 *   bye      all four on the plant, the butterfly in the middle opening her wings
 *
 * ## Dots
 *
 * Everything is measured in the dots of the teacher's flat picture (1280 by
 * 720, the eyes in the middle of it): a thing at (x, y) with z = 0 is seen
 * exactly there. One dot is `far / 437` metres. `up` turns a height counted
 * down the picture into one counted up from the eyes.
 *
 * All of it is a plain sum of which step the class is on and how many seconds
 * into it (lesson-seconds.js): every headset sees the same, and Pause holds it.
 * Everything is drawn here from simple shapes; nothing is downloaded.
 */

import { painted } from './habithome.js';
import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2, HALF = Math.PI / 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 once `takes` seconds have gone by after it, and smooth between. */
const ease = (t, from, takes) => smooth((t - from) / takes);
/** 1 between `from` and `to`, coming and going over `soft` seconds. */
const during = (t, from, to, soft = 0.3) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** One hop that starts at `from`: 0, up to 1, and 0 again. */
const hop = (t, from, takes = 0.55) => { const k = (t - from) / takes; return k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI); };
/** From nothing to its size, a little past it and back. */
const popUp = (t) => (t <= 0 ? 0 : smooth(t / 0.4) * (1 + 0.14 * Math.sin(clamp01(t / 0.65) * Math.PI)));
const across = (x) => x - 640, up = (y) => 360 - y;

/* -------------------------------------------------------------- the voice -- */

/**
 * When the words that something waits for are said, in seconds of their step.
 * Measured from the clips; the four languages differ.
 */
const CUES = {
  egg: { name: { en: 5.1, hi: 3.95, mr: 4.6, or: 5.2 } },
  pupa: {
    wrap: { en: 3.0, hi: 3.6, mr: 4.4, or: 4.2 }, closed: { en: 5.4, hi: 6.3, mr: 6.6, or: 7.7 },
    name: { en: 5.8, hi: 7.1, mr: 7.1, or: 8.5 },
  },
  change: { wings: { en: 3.4, hi: 3.3, mr: 2.9, or: 3.3 } },
  cycle: {
    egg: { en: 0.4, hi: 0.8, mr: 0.3, or: 0.35 }, cat: { en: 1.0, hi: 1.5, mr: 0.95, or: 0.95 },
    pupa: { en: 1.8, hi: 2.15, mr: 1.5, or: 2.0 }, fly: { en: 2.35, hi: 2.8, mr: 2.35, or: 2.65 },
    lays: { en: 3.5, hi: 3.8, mr: 3.75, or: 3.7 }, round: { en: 6.0, hi: 6.4, mr: 6.5, or: 6.3 },
  },
};

/** The language the class is hearing: the folder of the clip that is playing, or the one the page was opened in. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}

/* ------------------------------------------------------------- the plant -- */

const STEM = across(1000);
/** The big leaf: from its stalk on the stem to its tip on the left; how wide it is across, and how it lies. */
const LEAF = { from: across(985), long: 625, wide: 128, tip: across(985) - 625 };
/** How high the middle line of the big leaf is, `x` across. */
const leafY = (x) => { const u = clamp01((LEAF.from - x) / LEAF.long); return up(446) + 24 * Math.sin(Math.PI * u) - 6 * u; };
/** How high the twig is, `x` across. */
const twigY = (x) => up(88) - 26 * smooth((x - across(620)) / 380);
/** Where the pupa hangs. */
const HANG = across(760);
/** Where the egg is laid. */
const EGG = across(640);

/** How wide a milkweed leaf is, as a share of its widest, `u` of the way from its stalk to its tip. */
const broad = (u) => Math.sin(Math.PI * clamp01(u) ** 0.88) ** 0.6;

/** Paint a milkweed leaf on 1024 by 512, its stalk on the left; `bites` are round pieces gone: [u, v, r]. */
function paintLeaf(c, bites = []) {
  const W = 1024, H = 512, x0 = 14, L = W - 28, half = 240;
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, W, H);
  const outline = () => {
    c.beginPath();
    for (let i = 0; i <= 80; i += 1) { const u = i / 80; c[i ? 'lineTo' : 'moveTo'](x0 + u * L, H / 2 - half * broad(u)); }
    for (let i = 80; i >= 0; i -= 1) { const u = i / 80; c.lineTo(x0 + u * L, H / 2 + half * broad(u)); }
    c.closePath();
  };
  const fill = c.createLinearGradient(0, 0, 0, H);
  fill.addColorStop(0, '#58b64a'); fill.addColorStop(0.49, '#7fd265'); fill.addColorStop(0.51, '#6cc457'); fill.addColorStop(1, '#4aa844');
  c.fillStyle = fill;
  outline(); c.fill();
  c.save();
  outline(); c.clip();
  c.lineCap = 'round';
  for (let i = 0; i < 9; i += 1) {
    const u = 0.05 + i * 0.098;
    for (const side of [-1, 1]) {
      const x = x0 + u * L, reach = half * broad(u + 0.09) * 0.93;
      c.beginPath(); c.moveTo(x, H / 2); c.quadraticCurveTo(x + 62, H / 2 + side * reach * 0.4, x + 112, H / 2 + side * reach);
      c.strokeStyle = 'rgba(40,120,52,0.28)'; c.lineWidth = 13; c.stroke();
      c.strokeStyle = '#b4e694'; c.lineWidth = 5; c.stroke();
    }
  }
  c.strokeStyle = '#d6f3b6'; c.lineWidth = 15;
  c.beginPath(); c.moveTo(0, H / 2); c.lineTo(W * 0.6, H / 2); c.stroke();
  c.lineWidth = 8;
  c.beginPath(); c.moveTo(W * 0.6, H / 2); c.lineTo(W - 20, H / 2); c.stroke();
  outline(); c.strokeStyle = '#a5df83'; c.lineWidth = 10; c.stroke();
  c.restore();
  const round = (u, v, r, more) => { c.beginPath(); c.ellipse(x0 + u * L, H / 2 + v * half, (r + more) * L / LEAF.long, (r + more) * half / LEAF.wide, 0, 0, TAU); c.fill(); };
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = '#d4efac';
  for (const [u, v, r] of bites) round(u, v, r, 5);
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = '#000';
  for (const [u, v, r] of bites) round(u, v, r, 0);
  c.fillRect(x0 + LEFT[bites.length] * L, 0, W, H);
  c.globalCompositeOperation = 'source-over';
}

/** The bites, in the order they are taken: four while it is hungry, four more as it grows. */
const BITES = [
  [0.97, 0.02, 40], [0.915, -0.5, 40], [0.91, 0.5, 42], [0.875, 0.0, 42],
  [0.835, -0.62, 45], [0.828, 0.62, 47], [0.8, 0.06, 45], [0.765, -0.4, 45],
];
/** After so many bites nothing is left of the leaf past this far from its stalk: no loose scraps hang in the air. */
const LEFT = [1.2, 0.97, 0.955, 0.905, 0.895, 0.885, 0.83, 0.82, 0.79];
/** When they are taken: the first four in the `eat` step, the others in the `grow` step. */
const EATS = [2.2, 3.3, 4.4, 5.7], GROWS = [0.6, 1.6, 2.6, 3.6];

/** A leaf as a thin bent sheet: `long` from its stalk towards -x, `wide` its half width, near edge down. */
function leafShape(long, wide, lineY, nx = 26, ny = 8) {
  const geometry = new THREE.PlaneGeometry(1, 1, nx, ny);
  const p = geometry.attributes.position, uv = geometry.attributes.uv;
  for (let i = 0; i < p.count; i += 1) {
    const u = p.getX(i) + 0.5, v = -p.getY(i) * 2;
    p.setXYZ(i, -u * long, lineY(u) - v * wide * 0.6 + v * v * 10, v * wide * 0.46);
    uv.setXY(i, u, 0.5 - v / 2);
  }
  geometry.computeVertexNormals();
  const n = geometry.attributes.normal;
  for (let i = 0; i < n.count; i += 1) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return geometry;
}

/* ------------------------------------------------------------- materials -- */

/** Bright toy colours that keep their colour in the shade. */
const toy = (more = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0, toneMapped: false, ...more });

function mesh(geometry, material, casts = true, takes = false) {
  const one = new THREE.Mesh(geometry, material);
  one.userData.castShadow = casts;
  one.userData.receiveShadow = takes;
  return one;
}

const ball = (x, y, z, rx, ry, rz, color, o = {}) =>
  ({ geometry: new THREE.SphereGeometry(1, o.w ?? 18, o.h ?? 12), matrix: place(x, y, z, { sx: rx, sy: ry, sz: rz, rx: o.rx ?? 0, ry: o.ry ?? 0, rz: o.rz ?? 0 }), color, shade: o.shade ?? [0.88, 1.05] });

/** A bent line of thickness `r` through the points. */
function wire(parts, points, r, color) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  parts.push({ geometry: new THREE.TubeGeometry(curve, 8, r, 6), matrix: new THREE.Matrix4(), color, shade: [1, 1] });
}

/** Two open eyes, about y = 0 so they can be shut by squashing, and two happy shut ones. */
function eyesOf(gap, z, r) {
  const open = [], shut = [];
  for (const s of [-1, 1]) {
    open.push(ball(s * gap, 0, z, r, r * 1.12, r * 0.6, '#ffffff', { shade: [1, 1] }));
    open.push(ball(s * gap + s * r * -0.08, -r * 0.04, z + r * 0.36, r * 0.66, r * 0.76, r * 0.36, '#1c1412', { shade: [1, 1] }));
    open.push(ball(s * gap + r * 0.2, r * 0.32, z + r * 0.7, r * 0.22, r * 0.22, r * 0.12, '#ffffff', { w: 8, h: 6, shade: [1, 1] }));
    shut.push({ geometry: new THREE.TorusGeometry(r * 0.8, r * 0.17, 6, 12, Math.PI), matrix: place(s * gap, -r * 0.2, z + r * 0.45), color: '#2a1a14', shade: [1, 1] });
  }
  return [open, shut];
}
const smileOf = (y, z, R, tube, color = '#6b2418') => ({ geometry: new THREE.TorusGeometry(R, tube, 6, 14, 2.1), matrix: place(0, y + R, z, { rz: -HALF - 1.05 }), color, shade: [1, 1] });

/* ------------------------------------------------------- the caterpillar -- */

const RINGS = 9;

/** One ring of its body, a ball of radius 1 with its stripes across x: yellow, then black, then white. */
function ringParts() {
  const parts = [];
  const band = (a, b, color) => {
    const pts = [];
    for (let i = 0; i <= 5; i += 1) { const x = lerp(a, b, i / 5); pts.push(new THREE.Vector2(Math.max(0.001, Math.sqrt(1 - x * x)), x)); }
    parts.push({ geometry: new THREE.LatheGeometry(pts, 22), matrix: place(0, 0, 0, { rz: -HALF }), color, shade: [0.86, 1.05] });
  };
  band(-1, -0.33, '#fffdf2'); band(-0.33, -0.17, '#241d1f'); band(-0.17, 0.17, '#ffd01f'); band(0.17, 0.33, '#241d1f'); band(0.33, 1, '#fffdf2');
  for (const s of [-1, 1]) parts.push(ball(0, -0.9, s * 0.45, 0.2, 0.22, 0.2, '#33282a', { w: 8, h: 6 }));
  return parts;
}

function makeCaterpillar(paint) {
  const root = new THREE.Group();
  const ring = mergeParts(ringParts());
  const rings = Array.from({ length: RINGS }, () => { const m = mesh(ring, paint); root.add(m); return m; });
  const head = new THREE.Group();
  const parts = [
    ball(0, 0, 0, 1, 0.96, 0.95, '#ffd52e', { w: 26, h: 18 }),
    ball(-0.56, -0.2, 0.74, 0.17, 0.12, 0.08, '#ff9a6b', { ry: -0.6, shade: [1, 1] }), ball(0.56, -0.2, 0.74, 0.17, 0.12, 0.08, '#ff9a6b', { ry: 0.6, shade: [1, 1] }),
    smileOf(-0.5, 0.86, 0.3, 0.045),
  ];
  for (const s of [-1, 1]) {
    wire(parts, [[s * 0.36, 0.8, 0], [s * 0.55, 1.3, 0.05], [s * 0.85, 1.62, 0.1]], 0.07, '#241d1f');
    parts.push(ball(s * 0.87, 1.66, 0.1, 0.15, 0.15, 0.15, '#241d1f', { w: 10, h: 8 }));
  }
  head.add(mesh(mergeParts(parts), paint));
  const [open, shut] = eyesOf(0.36, 0.84, 0.25);
  const eyes = mesh(mergeParts(open), paint, false), happy = mesh(mergeParts(shut), paint, false);
  eyes.position.y = happy.position.y = 0.16;
  const mouth = mesh(mergeParts([ball(0, 0, 0, 0.27, 0.27, 0.1, '#8c2430', { shade: [1, 1] }), ball(0, -0.12, 0.05, 0.16, 0.12, 0.07, '#ff8d8d', { shade: [1, 1] })]), paint, false);
  mouth.position.set(0, -0.36, 0.88);
  head.add(eyes, happy, mouth);
  root.add(head);
  const arm = mergeParts([{ geometry: new THREE.CylinderGeometry(1, 1, 1, 8), matrix: place(0, 0.5, 0), color: '#ff9a2e', shade: [1, 1] }]);
  const hand = mergeParts([ball(0, 0, 0, 1, 1, 1, '#ff9a2e', { w: 12, h: 8 })]);
  const arms = [0, 1].map(() => { const a = mesh(arm, paint), h = mesh(hand, paint); root.add(a, h); return { a, h }; });
  return { root, rings, head, eyes, happy, mouth, arms };
}

/* --------------------------------------------------------- the butterfly -- */

/** The two wings of the right side, in dots, as bent lines: the front one and the back one. */
const WING = { x0: -4, x1: 212, y0: -126, y1: 170 };
const FORE = [[4, 14], [30, 74, 92, 150, 166, 160], [200, 164, 210, 142, 198, 112], [190, 82, 176, 52, 150, 34], [110, 10, 40, 0, 4, 2]];
const HIND = [[4, 10], [50, 16, 122, 24, 148, -6], [164, -40, 144, -90, 102, -112], [74, -122, 44, -98, 30, -72], [16, -46, 6, -20, 4, 10]];

function bend(path) {
  const out = [];
  let [x, y] = path[0];
  for (const [ax, ay, bx, by, cx, cy] of path.slice(1)) {
    for (let i = 0; i < 14; i += 1) {
      const t = i / 14, q = 1 - t;
      out.push([q ** 3 * x + 3 * q * q * t * ax + 3 * q * t * t * bx + t ** 3 * cx, q ** 3 * y + 3 * q * q * t * ay + 3 * q * t * t * by + t ** 3 * cy]);
    }
    [x, y] = [cx, cy];
  }
  return out;
}

/** Paint one wing: orange, with black veins, a black hem and white dots in it. */
function wingPaint(path, veins, tipDark) {
  const w = WING.x1 - WING.x0, h = WING.y1 - WING.y0, k = 3.4;
  return painted(Math.round(w * k), Math.round(h * k), (c) => {
    c.scale(k, k);
    c.translate(-WING.x0, WING.y1);
    c.scale(1, -1);
    const line = bend(path);
    const outline = () => { c.beginPath(); line.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); };
    outline(); c.save(); c.clip();
    const g = c.createRadialGradient(10, 10, 8, 10, 10, 190);
    g.addColorStop(0, '#ffb02a'); g.addColorStop(0.5, '#ff8a12'); g.addColorStop(1, '#f56a08');
    c.fillStyle = g; c.fillRect(WING.x0, WING.y0, w, h);
    c.strokeStyle = '#231a1c'; c.lineCap = 'round';
    c.lineWidth = 4.2;
    for (const [ax, ay, bx, by] of veins) { c.beginPath(); c.moveTo(8, 8); c.quadraticCurveTo(ax, ay, bx, by); c.stroke(); }
    if (tipDark) { c.fillStyle = '#231a1c'; c.beginPath(); c.ellipse(196, 158, 58, 34, 0.7, 0, TAU); c.fill(); }
    outline(); c.lineWidth = 27; c.stroke();
    c.fillStyle = '#ffffff';
    const mx = line.reduce((s, p) => s + p[0], 0) / line.length, my = line.reduce((s, p) => s + p[1], 0) / line.length;
    let gone = 0;
    for (let i = 1; i < line.length; i += 1) {
      const [x, y] = line[i];
      gone += Math.hypot(x - line[i - 1][0], y - line[i - 1][1]);
      if (gone < 13 || Math.hypot(x, y) < 78) continue;
      gone = 0;
      const d = Math.hypot(mx - x, my - y);
      c.beginPath(); c.arc(x + ((mx - x) / d) * 7, y + ((my - y) / d) * 7, 2.7, 0, TAU); c.fill();
    }
    if (tipDark) for (const [x, y, r] of [[158, 140, 5], [174, 128, 5.5], [150, 126, 3.6]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    c.restore();
  });
}

function wingShape() {
  const geometry = new THREE.PlaneGeometry(WING.x1 - WING.x0, WING.y1 - WING.y0, 10, 12);
  geometry.translate((WING.x0 + WING.x1) / 2, (WING.y0 + WING.y1) / 2, 0);
  geometry.userData.flat = geometry.attributes.position.array.slice();
  return geometry;
}

/** Bend the wings: a little always; and when `crumple` is over 0, small and creased like a wet cloth. */
function creaseWings(geometry, crumple) {
  const p = geometry.attributes.position, flat = geometry.userData.flat;
  const sx = lerp(1, 0.44, crumple), sy = lerp(1, 0.6, crumple);
  for (let i = 0; i < p.count; i += 1) {
    const x = flat[i * 3], y = flat[i * 3 + 1];
    const wave = Math.sin(x * 0.075 + y * 0.05) * 9 + Math.sin(y * 0.11 - x * 0.04) * 7;
    p.setXYZ(i, x * sx + wave * 0.35 * crumple, y * sy - crumple * (18 + x * 0.2), -x * x * 0.0006 + wave * crumple);
  }
  p.needsUpdate = true;
  geometry.computeVertexNormals();
}

/** What every butterfly is made of: made once, shared by all. */
function butterflyKit(paint) {
  const brown = '#4a2c22', cream = '#ffe9bd';
  const body = [
    ball(0, 18, 0, 19, 27, 18, brown, { w: 18, h: 12 }),
    ball(0, 32, 5, 17, 11, 15, cream, { w: 16, h: 10 }),
    ball(0, -34, 0, 14.5, 49, 14.5, brown, { w: 18, h: 16 }),
  ];
  for (const y of [-10, -26, -42, -57]) {
    const r = 14.5 * Math.sqrt(1 - ((y + 34) / 49) ** 2) + 0.7;
    body.push({ geometry: new THREE.CylinderGeometry(r, r, 5.5, 18, 1, true), matrix: place(0, y, 0), color: '#ffc04a', shade: [1, 1] });
  }
  // Her head: a warm brown cap, and a kind light face in it.
  body.push(ball(0, 62, 2, 29, 28, 26, brown, { w: 24, h: 18 }), ball(0, 59, 9, 25, 23.5, 21.5, '#ffd79a', { w: 24, h: 18 }));
  body.push(ball(-15, 51, 26, 5, 3.6, 2.5, '#ff9478', { ry: -0.5, shade: [1, 1] }), ball(15, 51, 26, 5, 3.6, 2.5, '#ff9478', { ry: 0.5, shade: [1, 1] }), smileOf(46.5, 29.6, 7.5, 1.25));
  for (const s of [-1, 1]) {
    wire(body, [[s * 9, 84, 2], [s * 14, 106, 4], [s * 30, 124, 6]], 1.9, brown);
    body.push(ball(s * 31, 125, 6, 4.8, 4.8, 4.8, brown, { w: 10, h: 8 }));
    for (const [y, x, fy] of [[14, 30, -36], [4, 22, -52]]) wire(body, [[s * 12, y, 10], [s * (x + 6), y - 14, 18], [s * x, fy, 12]], 1.7, brown);
  }
  const [open, shut] = eyesOf(9.6, 28.4, 6.6);
  const wing = wingShape();
  creaseWings(wing, 0);
  const foreMap = wingPaint(FORE, [[60, 90, 150, 150], [80, 76, 196, 140], [90, 60, 200, 100], [90, 40, 184, 66], [80, 20, 156, 34]], true);
  const hindMap = wingPaint(HIND, [[70, 12, 158, -14], [70, -8, 156, -52], [56, -20, 128, -96], [36, -30, 82, -114], [90, 10, 150, 6]], false);
  const wingMat = (map) => new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.7, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.25, toneMapped: false });
  return {
    body: mergeParts(body), eyes: mergeParts(open), shut: mergeParts(shut), wing, paint,
    fore: wingMat(foreMap), hind: wingMat(hindMap),
  };
}

function makeButterfly(kit) {
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  root.add(mesh(kit.body, kit.paint));
  const eyes = mesh(kit.eyes, kit.paint, false), happy = mesh(kit.shut, kit.paint, false);
  eyes.position.y = happy.position.y = 61;
  root.add(eyes, happy);
  const wings = [-1, 1].map((s) => {
    const hinge = new THREE.Group();
    const back = mesh(kit.wing, kit.hind), front = mesh(kit.wing, kit.fore);
    back.position.z = -5;
    hinge.add(back, front);
    hinge.position.set(s * 8, 16, -9);
    hinge.scale.x = s;
    root.add(hinge);
    return hinge;
  });
  return { root, eyes, happy, wings };
}

/* ----------------------------------------------------- the egg, the pupa -- */

const EGGS = { high: 82, wide: 30, crack: 0.6 };
/** The outline of the egg: how wide it is `k` of the way up. */
const eggWide = (k) => EGGS.wide * Math.sin(Math.PI * lerp(0.1, 1, clamp01(k)) ** 0.82) ** 0.62 * (1 - 0.12 * k);

/** A piece of the egg from `a` to `b` of its height, with its fine ribs; a broken edge goes up and down. */
function eggShape(a, b, brokenLow, brokenTop) {
  const around = 56, rows = 14, pos = [], index = [];
  for (let j = 0; j <= rows; j += 1) {
    for (let i = 0; i <= around; i += 1) {
      const turn = (i / around) * TAU, zig = (Math.abs(((i / around) * 9) % 1 - 0.5) - 0.25) * 0.26;
      const k = lerp(a + (brokenLow ? zig : 0), b + (brokenTop ? zig : 0), j / rows);
      const r = eggWide(k) * (1 + 0.035 * Math.cos(turn * 14));
      pos.push(Math.sin(turn) * r, k * EGGS.high, Math.cos(turn) * r);
    }
  }
  for (let j = 0; j < rows; j += 1) for (let i = 0; i < around; i += 1) { const p = j * (around + 1) + i, q = p + around + 1; index.push(p, p + 1, q + 1, p, q + 1, q); }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

const PUPA = { high: 232 };
const OUTLINE = [[3, 0], [5, 10], [12, 17], [34, 30], [48, 46], [54, 64], [54, 72], [51, 80], [52, 100], [51, 126], [47, 154], [40, 180], [30, 203], [18, 221], [8, 230], [0.5, 232]];
/** How wide the case is, `y` dots under its top. */
function caseWide(y) {
  for (let i = 1; i < OUTLINE.length; i += 1) if (y <= OUTLINE[i][1]) return lerp(OUTLINE[i - 1][0], OUTLINE[i][0], (y - OUTLINE[i - 1][1]) / (OUTLINE[i][1] - OUTLINE[i - 1][1]));
  return 0.5;
}

/**
 * The case, or a side of it, ring under ring from the top: so it can be drawn
 * only so far down (`setDrawRange`), and closes from the top.
 */
const CASE = { rows: 58, around: 40 };
function caseShape(from = 0, to = TAU, thin = 1, around = CASE.around) {
  const pos = [], uv = [], index = [];
  for (let j = 0; j <= CASE.rows; j += 1) {
    const y = (j / CASE.rows) * PUPA.high, r = caseWide(y) * thin;
    for (let i = 0; i <= around; i += 1) {
      const turn = lerp(from, to, i / around) + Math.PI;
      pos.push(Math.sin(turn) * r, -y, Math.cos(turn) * r);
      uv.push(lerp(from, to, i / around) / TAU, 1 - y / PUPA.high);
    }
  }
  for (let j = 0; j < CASE.rows; j += 1) for (let i = 0; i < around; i += 1) { const p = j * (around + 1) + i, q = p + around + 1; index.push(p, q, q + 1, p, q + 1, p + 1); }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** What is seen through the glass: two folded orange wings that meet in front, and the dark body between them above. */
function foldedPaint() {
  return painted(1024, 512, (c) => {
    c.fillStyle = '#2b1d1c'; c.fillRect(0, 0, 1024, 512);
    for (const s of [-1, 1]) {
      c.save();
      c.translate(512, 0); c.scale(s, 1);
      c.beginPath(); c.moveTo(14, 150); c.bezierCurveTo(60, 70, 190, 60, 250, 110); c.lineTo(250, 420); c.bezierCurveTo(180, 480, 60, 470, 14, 420); c.closePath();
      const g = c.createLinearGradient(0, 80, 0, 470);
      g.addColorStop(0, '#ffa726'); g.addColorStop(1, '#f7730c');
      c.fillStyle = g; c.fill();
      c.save(); c.clip();
      c.strokeStyle = '#241a1c'; c.lineWidth = 9;
      for (const [x, y] of [[20, 470], [70, 480], [125, 480], [180, 470], [240, 440], [270, 330]]) { c.beginPath(); c.moveTo(150, 60); c.quadraticCurveTo(lerp(150, x, 0.5) + 20, 240, x, y); c.stroke(); }
      c.restore();
      c.strokeStyle = '#241a1c'; c.lineWidth = 26; c.stroke();
      c.fillStyle = '#fff';
      for (let i = 0; i < 8; i += 1) { c.beginPath(); c.ellipse(34 + i * 27, 462 - Math.abs(i - 3.4) * 5, 6, 5, 0, 0, TAU); c.fill(); }
      c.restore();
    }
  });
}

/** Its gold: a row of dots round its widest place on a fine dark line, and four more lower down. */
function goldParts() {
  const parts = [{ geometry: new THREE.TorusGeometry(54.3, 1.5, 6, 40), matrix: place(0, -68, 0, { rx: HALF }), color: '#2c4a34', shade: [1, 1] }];
  for (let i = 0; i < 18; i += 1) { const a = (i / 18) * TAU; parts.push(ball(Math.sin(a) * 55, -68, Math.cos(a) * 55, 4.6, 4.6, 4.6, '#ffc928', { w: 10, h: 8, shade: [0.95, 1.1] })); }
  for (const [a, y] of [[-0.42, 112], [0.42, 112], [-0.3, 176], [0.3, 176]]) { const r = caseWide(y); parts.push(ball(Math.sin(a) * r, -y, Math.cos(a) * r, 3.6, 3.6, 3, '#ffc928', { w: 8, h: 6, shade: [0.95, 1.1] })); }
  return parts;
}

/* -------------------------------------------------------------- the wheel -- */

const WHEEL = { x: across(838), y: up(300), rx: 232, ry: 150 };
/** The four places on it, as turns from the top the way a clock goes: egg, caterpillar, pupa, butterfly. */
const onWheel = (turn) => [WHEEL.x + WHEEL.rx * Math.sin(turn * TAU), WHEEL.y + WHEEL.ry * Math.cos(turn * TAU)];

/** Two green stems wound round each other all the way round the wheel. */
function vineShape(phase) {
  const points = Array.from({ length: 120 }, (_, i) => {
    const a = (i / 120) * TAU, wind = a * 15 + phase;
    return new THREE.Vector3((WHEEL.rx + 5 * Math.cos(wind)) * Math.sin(a), (WHEEL.ry + 5 * Math.cos(wind)) * Math.cos(a), 6 * Math.sin(wind));
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), 260, 4, 6, true);
}

/* ------------------------------------------------------------- its moves -- */

/** A way through the air: `keys` are [second, x, y, z] in dots of the picture; where it is at `t`, and which way it goes. */
function flight(keys, t) {
  const n = keys.length;
  let i = 0;
  while (i < n - 2 && t > keys[i + 1][0]) i += 1;
  const a = keys[Math.max(0, i - 1)], b = keys[i], c = keys[i + 1], d = keys[Math.min(n - 1, i + 2)];
  const k = clamp01((t - b[0]) / (c[0] - b[0]));
  const at = (q) => [1, 2, 3].map((j) => {
    const m0 = i === 0 ? 0 : ((c[j] - a[j]) / (c[0] - a[0])) * (c[0] - b[0]), m1 = i >= n - 2 ? 0 : ((d[j] - b[j]) / (d[0] - b[0])) * (c[0] - b[0]);
    const q2 = q * q, q3 = q2 * q;
    return (2 * q3 - 3 * q2 + 1) * b[j] + (q3 - 2 * q2 + q) * m0 + (-2 * q3 + 3 * q2) * c[j] + (q3 - q2) * m1;
  });
  const here = at(k), next = at(Math.min(1, k + 0.05)), was = at(Math.max(0, k - 0.05));
  return { x: across(here[0]), y: up(here[1]), z: here[2], going: next[0] - was[0] };
}

const FLAP = 2.6;
/** How far the wings are folded back while flying. */
const beat = (t) => 0.62 + 0.55 * Math.sin(t * FLAP * TAU);

/** How high above the leaf a butterfly of size `s` that sits there has her middle. */
const sits = (s) => 90 * s;
const BIG = 1.12;

/** The steps, by the part of the play below that each is. */
const STEPS = ['hello', 'laying', 'hatch', 'eat', 'grow', 'turning', 'change', 'out', 'dries', 'cycle', 'bye'];

/** The way the caterpillar comes out of its egg and along the leaf, for its middle; and the way up to the twig. */
const CRAWL = (() => {
  const low = leafY(EGG), leaf = (x, r) => [x, leafY(x) + r, 0];
  return {
    out: new THREE.CatmullRomCurve3([[EGG, low - 100, 0], [EGG, low - 30, 0], [EGG, low + 40, 0], [EGG - 2, low + 86, 4], [EGG - 34, low + 104, 10], [EGG - 62, low + 62, 10], [EGG - 92, leafY(EGG - 92) + 21, 6], leaf(EGG - 150, 19), leaf(EGG - 200, 19), leaf(EGG - 260, 19)].map((p) => new THREE.Vector3(...p))),
    climb: new THREE.CatmullRomCurve3([
      leaf(across(440), 48), leaf(across(600), 48), leaf(across(760), 48), leaf(across(880), 48), [across(962), up(370), 34], [across(994), up(300), 52], [across(992), up(230), 50],
      [across(940), up(182), 40], [across(860), twigY(across(860)) - 72, 26], [across(760), twigY(across(760)) - 66, 22], [across(585), twigY(across(585)) - 62, 22],
    ].map((p) => new THREE.Vector3(...p))),
  };
})();
for (const one of Object.values(CRAWL)) { one.arcLengthDivisions = 300; one.length = one.getLength(); }

/** How it hangs: a J, its tail on the twig and its head curled up at the end. */
const JAY = [[0, 20], [-3, 44], [-6, 76], [-8, 112], [-6, 148], [2, 182], [20, 210], [46, 224], [72, 216], [84, 196]].map(([x, y]) => [HANG + x, twigY(HANG) - y, 12]);

AFRAME.registerComponent('titlichakra', {
  schema: {
    /** How far off the plant is, in metres. */
    far: { type: 'number', default: 2.6 },
    /** The colour of the round of light behind it. */
    light: { type: 'color', default: '#e9f5fc' },
  },

  init() {
    this.root = new THREE.Group();
    this.root.scale.setScalar(this.data.far / 437);
    this.view = new THREE.Group();
    this.root.add(this.view);
    this.paint = toy();
    this.v = new THREE.Vector3();
    this.w = new THREE.Vector3();

    const disc = mesh(new THREE.CircleGeometry(1, 72), new THREE.MeshBasicMaterial({ color: this.data.light, toneMapped: false, fog: false }), false);
    disc.position.set(across(740) * 1.9, up(300) * 1.9, -393);
    disc.scale.setScalar(296 * 1.9);
    this.root.add(disc);

    this.makePlant();
    this.cat = makeCaterpillar(this.paint);
    this.kit = butterflyKit(this.paint);
    this.fly = makeButterfly(this.kit);
    this.friends = [0, 1, 2].map(() => makeButterfly(this.kit));
    this.view.add(this.cat.root, this.fly.root, ...this.friends.map((f) => f.root));
    this.makeEggs();
    this.makePupa();
    this.makeWheel();

    // Crumbs of leaf, and a soft light for what is named.
    const crumb = mergeParts([ball(0, 0, 0, 1, 0.7, 0.8, '#5fb84e', { w: 6, h: 4 })]);
    this.crumbs = Array.from({ length: 7 }, () => { const m = mesh(crumb, this.paint, false); this.view.add(m); return m; });
    this.glowMap = painted(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    });
    this.glow = mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: this.glowMap, color: '#ffe27a', transparent: true, depthWrite: false, toneMapped: false, fog: false }), false);
    this.glow.renderOrder = -2;
    this.view.add(this.glow);
    this.el.setObject3D('life', this.root);
  },

  makePlant() {
    this.plant = new THREE.Group();
    this.view.add(this.plant);
    const foot = -1.25 * 437 / this.data.far;
    const parts = [];
    const stem = '#58a548', wood = '#a8743f';
    const line = [[STEM + 14, foot - 4, -4], [STEM + 4, up(500), 0], [STEM - 2, up(400), 0], [STEM + 3, up(250), 0], [STEM, up(120), 0], [STEM + 6, up(40), 0]].map((p) => new THREE.Vector3(...p));
    parts.push({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 40, 11, 12), matrix: new THREE.Matrix4(), color: stem, shade: [0.92, 1.05] });
    const twig = Array.from({ length: 9 }, (_, i) => { const x = lerp(STEM, across(596), i / 8); return new THREE.Vector3(x, twigY(x), 6); });
    parts.push({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(twig), 30, 7.5, 10), matrix: new THREE.Matrix4(), color: wood, shade: [0.9, 1.08] });
    parts.push(ball(across(596), twigY(across(596)), 6, 8.5, 8.5, 8.5, wood, { w: 10, h: 8 }), ball(STEM, twigY(STEM), 3, 13, 11, 13, wood, { w: 12, h: 8 }));
    parts.push(rod([across(700), twigY(across(700)), 6], [across(684), twigY(across(700)) + 26, 8], 4.5, wood, 8), ball(across(684), twigY(across(700)) + 27, 8, 5.5, 7, 5.5, '#8ccf62', { w: 10, h: 8 }));
    parts.push(rod([STEM, up(462), 0], [LEAF.from - 4, leafY(LEAF.from), 0], 8, '#7cc060', 10));
    parts.push(ball(STEM + 14, foot - 40, -4, 90, 30, 70, '#c08a5c', { w: 26, h: 10 }));
    this.plant.add(mesh(mergeParts(parts), this.paint, true, true));

    // The big leaf, painted on its own sheet so bites can be taken out of it.
    this.leafCanvas = document.createElement('canvas');
    this.leafCanvas.width = 1024; this.leafCanvas.height = 512;
    this.leafMap = new THREE.CanvasTexture(this.leafCanvas);
    this.leafMap.colorSpace = THREE.SRGBColorSpace;
    this.leafMap.anisotropy = 8;
    this.bitten = '';
    const skin = (map, color = '#ffffff') => new THREE.MeshStandardMaterial({ map, color, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7, toneMapped: false });
    const shape = leafShape(LEAF.long, LEAF.wide, (u) => leafY(LEAF.from - u * LEAF.long));
    const top = mesh(shape, skin(this.leafMap), true, true), under = mesh(shape, skin(this.leafMap, '#4f8f4c'), false);
    top.position.x = under.position.x = LEAF.from;
    under.position.y = -7;
    under.renderOrder = -6;
    top.renderOrder = -5;
    this.plant.add(under, top);

    // The other leaves: whole, smaller, and behind.
    this.smallMap = painted(1024, 512, (c) => paintLeaf(c));
    this.smallMap.wrapS = this.smallMap.wrapT = THREE.ClampToEdgeWrapping;
    this.smallSkin = skin(this.smallMap);
    const other = leafShape(150, 44, (u) => 26 * Math.sin(Math.PI * u * 0.8), 12, 4);
    for (const [x, y, turn, size] of [[STEM + 6, up(300), 0.42, 1], [STEM + 6, up(170), 0.7, 0.82], [STEM + 8, up(470), 0.12, 0.95]]) {
      const leaf = mesh(other, this.smallSkin, true, true);
      leaf.position.set(x, y, -14);
      leaf.rotation.set(0, Math.PI, 0);
      leaf.rotation.z = -turn;
      leaf.scale.setScalar(size);
      this.plant.add(leaf);
    }
    this.other = other;
  },

  makeEggs() {
    const pearl = this.pearl = new THREE.MeshPhysicalMaterial({ color: '#ffe6ae', toneMapped: false, roughness: 0.28, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.2, sheen: 0.6, sheenColor: '#ffd9ec', emissive: '#ffd890', emissiveIntensity: 0.12, side: THREE.DoubleSide });
    const whole = eggShape(0, 1, false, false), cup = eggShape(0, EGGS.crack, false, true), lid = eggShape(EGGS.crack, 1, true, false);
    const one = () => { const g = new THREE.Group(); g.add(mesh(whole, pearl)); this.view.add(g); return g; };
    this.eggOne = one();
    this.eggTwo = one();
    this.broken = new THREE.Group();
    this.cup = mesh(cup, pearl);
    this.lid = new THREE.Group();
    const cap = mesh(lid, pearl);
    cap.position.y = -EGGS.crack * EGGS.high;
    this.lid.add(cap);
    this.broken.add(this.cup, this.lid);
    this.view.add(this.broken);
  },

  makePupa() {
    this.pupa = new THREE.Group();
    this.jade = new THREE.MeshPhysicalMaterial({ color: '#38a872', toneMapped: false, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.25, emissive: '#1f8a58', emissiveIntensity: 0.1, side: THREE.DoubleSide });
    this.glass = new THREE.MeshPhysicalMaterial({ color: '#9fdcc0', toneMapped: false, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide });
    this.film = this.glass.clone();
    this.film.opacity = 0.16;
    this.shell = mesh(caseShape(), this.jade);
    this.clear = mesh(this.shell.geometry, this.film, false);
    this.halves = [[0, Math.PI, -1], [Math.PI, TAU, 1]].map(([a, b, s]) => { const m = mesh(caseShape(a, b, 1, 20), this.glass, false); m.userData.side = s; m.renderOrder = -3; return m; });
    this.inner = mesh(caseShape(0, TAU, 0.92), new THREE.MeshStandardMaterial({ map: foldedPaint(), roughness: 0.7, emissive: '#ffffff', emissiveIntensity: 0.4, toneMapped: false }), false);
    this.inner.material.emissiveMap = this.inner.material.map;
    this.gold = mesh(mergeParts(goldParts()), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.2, toneMapped: false, emissive: '#6a4a00', emissiveIntensity: 0.35 }), false);
    this.stalk = mesh(mergeParts([ball(0, 1, 0, 5, 9, 5, '#2d2526', { w: 10, h: 8 })]), this.paint, false);
    this.edge = mesh(new THREE.TorusGeometry(1, 0.09, 8, 36), this.jade, false);
    this.edge.rotation.x = HALF;
    this.pupa.add(this.shell, this.clear, ...this.halves, this.inner, this.gold, this.stalk, this.edge);
    this.view.add(this.pupa);
  },

  makeWheel() {
    this.wheel = new THREE.Group();
    this.wheel.position.set(WHEEL.x, WHEEL.y, -30);
    const green = this.vinePaint = new THREE.MeshStandardMaterial({ color: '#66ad4c', roughness: 0.7, toneMapped: false });
    const dark = this.vineDark = new THREE.MeshStandardMaterial({ color: '#488f40', roughness: 0.7, toneMapped: false });
    this.wheel.add(mesh(vineShape(0), green), mesh(vineShape(Math.PI), dark));
    const small = this.sprig = leafShape(42, 12, (u) => 6 * Math.sin(Math.PI * u), 6, 2);
    this.sprigs = Array.from({ length: 28 }, () => { const m = mesh(small, this.smallSkin, false); this.wheel.add(m); return m; });
    this.view.add(this.wheel);
    const seat = this.seat = leafShape(190, 40, (u) => 10 * Math.sin(Math.PI * u), 14, 4);
    this.seats = [0, 1, 2, 3].map(() => { const m = mesh(seat, this.smallSkin, true, true); this.view.add(m); return m; });
  },

  /* ---- posing ---- */

  /** Nothing is there but the plant, unless a step asks for it. */
  clean() {
    this.view.scale.setScalar(1);
    this.view.position.set(0, 0, 0);
    this.plant.visible = true;
    for (const one of [this.cat.root, this.fly.root, this.eggOne, this.eggTwo, this.broken, this.pupa, this.wheel, this.glow, ...this.seats, ...this.crumbs, ...this.friends.map((f) => f.root)]) one.visible = false;
  },

  /** Bring a place on the leaf nearer: everything `size` times as big about it. */
  near(x, y, size) {
    this.view.scale.setScalar(size);
    this.view.position.set(x * (1 - size), y * (1 - size), 0);
  },

  bites(count) {
    const key = String(count);
    if (key === this.bitten) return;
    this.bitten = key;
    paintLeaf(this.leafCanvas.getContext('2d'), BITES.slice(0, count));
    this.leafMap.needsUpdate = true;
  },

  light(x, y, size, much) {
    this.glow.visible = much > 0.01;
    this.glow.position.set(x, y, -8);
    this.glow.scale.setScalar(size);
    this.glow.material.opacity = 0.95 * much;
  },

  setEgg(egg, x, y, size, lean = 0, z = 6) {
    egg.visible = size > 0.01;
    egg.position.set(x, y, z);
    egg.scale.setScalar(Math.max(0.01, size));
    egg.rotation.z = lean;
  },

  /** A butterfly: where, how big, how folded her wings are (0 wide open), and her lean. */
  setFly(one, { x, y, z = 20, s = BIG, fold = 0.1, yaw = 0, roll = 0, tip = 0, glad = 0, shut = 0 }) {
    one.root.visible = s > 0.02;
    one.root.position.set(x, y, z);
    one.root.scale.setScalar(Math.max(0.02, s));
    one.root.rotation.set(tip, yaw - 0.4 * Math.atan2(this.view.position.x + x * this.view.scale.x, 437 - z), roll);
    one.wings[0].rotation.y = -fold;
    one.wings[1].rotation.y = fold;
    one.happy.visible = glad > 0.5;
    one.eyes.visible = glad <= 0.5;
    one.eyes.scale.y = 1 - 0.9 * shut;
  },

  /** In the air at a place of a flight. */
  flies(one, keys, t, s, more = {}) {
    const f = flight(keys, t);
    const lean = Math.max(-0.45, Math.min(0.45, -f.going * 0.012));
    this.setFly(one, { x: f.x, y: f.y + 7 * Math.sin(t * FLAP * TAU + 1), z: f.z, s, fold: beat(t), roll: lean, yaw: -lean * 0.9, ...more });
  },

  /**
   * The caterpillar: `points` run from its tail to its head, one for each
   * ring and one for the head, [x, y, z]; `r` is how fat it is.
   */
  setCat(points, r, { headR = r * 1.18, long = 0, yaw = -0.45, roll = 0, open = 0, glad = 0, shut = 0, fat = 0, thin = null } = {}) {
    const cat = this.cat;
    cat.root.visible = true;
    const n = RINGS;
    for (let i = 0; i < n; i += 1) {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(n, i + 1)], here = points[i], ring = cat.rings[i];
      const gap = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / (Math.min(n, i + 1) - Math.max(0, i - 1));
      const k = i / (n - 1), size = r * (0.66 + 0.34 * smooth(k / 0.35)) * (1 - 0.14 * smooth((k - 0.7) / 0.3)) * (1 + fat * Math.sin(Math.PI * clamp01(k * 1.1))) * (thin ? thin(i) : 1);
      ring.visible = size > 0.5;
      ring.position.set(here[0], here[1] + (size - r) * (long ? 0 : 1), here[2]);
      ring.scale.set(Math.max(gap, long) * 1.2, size, size);
      ring.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI;
    }
    const h = points[n];
    cat.head.position.set(h[0], h[1] + (long ? 0 : headR * 0.35), h[2] + headR * 0.3);
    cat.head.scale.setScalar(headR);
    cat.head.rotation.set(0, yaw, roll);
    cat.mouth.visible = open > 0.05;
    cat.mouth.scale.set(0.7 + 0.3 * open, Math.max(0.05, open), 1);
    cat.happy.visible = glad > 0.5;
    cat.eyes.visible = glad <= 0.5;
    cat.eyes.scale.y = 1 - 0.9 * shut;
    for (const { a, h: hand } of cat.arms) a.visible = hand.visible = false;
  },

  /** One of its short arms, from a shoulder to a hand. */
  reach(i, from, to, r) {
    const { a, h } = this.cat.arms[i];
    a.visible = h.visible = true;
    a.position.set(...from);
    this.v.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const length = this.v.length();
    a.quaternion.setFromUnitVectors(UP, this.v.normalize());
    a.scale.set(r, length, r);
    h.position.set(...to);
    h.scale.setScalar(r * 1.7);
  },

  /** Points for a caterpillar on the leaf with its head at `x`; it humps along as `pace` goes. */
  onLeaf(x, long, r, pace = 0, hump = 0) {
    return Array.from({ length: RINGS + 1 }, (_, i) => {
      const at = x + long * (1 - i / RINGS);
      return [at, leafY(at) + r + hump * Math.max(0, Math.sin(pace * TAU + (i / RINGS) * TAU * 1.2)), 0];
    });
  },

  /** Points along a curve, its head `gone` dots along it. */
  onWay(way, gone, long, pace = 0, hump = 0) {
    return Array.from({ length: RINGS + 1 }, (_, i) => {
      way.getPointAt(clamp01((gone - long * (1 - i / RINGS)) / way.length), this.v);
      way.getTangentAt(clamp01((gone - long * (1 - i / RINGS)) / way.length), this.w);
      const lift = hump * Math.max(0, Math.sin(pace * TAU + (i / RINGS) * TAU * 1.2));
      return [this.v.x + this.w.y * lift, this.v.y - this.w.x * lift, this.v.z];
    });
  },

  /** Crumbs fall from a place since a bite. */
  falls(x, y, since, size = 1) {
    this.crumbs.forEach((crumb, i) => {
      const t = since - i * 0.03;
      crumb.visible = since > 0 && t > 0 && t < 0.95;
      const side = ((i * 37) % 7 - 3) * 17;
      crumb.position.set(x - 14 + side * (0.25 + t * 1.1), y - 26 * size - (i % 3) * 6 + 20 * t - 240 * t * t, 34 + (i % 3) * 8);
      crumb.rotation.set(t * 6, i, t * 5);
      crumb.scale.setScalar((5.5 + (i % 3) * 2) * size * (1 - smooth((t - 0.7) / 0.25)));
    });
  },

  /** The case: `closed` how far down it has closed, `clear` how glassy it is, `split` how far its two sides are apart. */
  setPupa({ x = HANG, y = twigY(HANG) - 12, z = 12, size = 1, closed = 1, clear = 0, split = 0, sway = 0, inner = 1, wriggle = 0 }) {
    this.pupa.visible = size > 0.01;
    this.pupa.position.set(x, y, z);
    this.pupa.scale.setScalar(Math.max(0.01, size));
    this.pupa.rotation.z = sway;
    const rows = Math.round(clamp01(closed) * CASE.rows);
    this.shell.geometry.setDrawRange(0, rows * CASE.around * 6);
    this.shell.visible = clear < 0.999 && split <= 0 && rows > 0;
    this.jade.transparent = clear > 0.001;
    this.jade.opacity = 1 - clear;
    this.jade.depthWrite = clear < 0.5;
    this.clear.visible = clear > 0.01 && split <= 0;
    this.halves.forEach((m) => { m.visible = split > 0; m.rotation.z = m.userData.side * 0.3 * split; m.position.x = m.userData.side * 14 * split; });
    this.inner.visible = clear > 0.01 && inner > 0.02;
    this.inner.scale.set(inner, 1, inner);
    this.inner.rotation.y = wriggle;
    this.gold.visible = closed * PUPA.high > 72 && split < 0.05;
    const low = clamp01(closed) * PUPA.high, r = caseWide(low);
    this.edge.visible = closed > 0.02 && closed < 0.99;
    this.edge.position.y = -low;
    this.edge.scale.set(r, r, 40);
  },

  /* ---- the play ---- */

  tick() {
    if (!this.root) return;
    const step = Math.min(STEPS.length, Math.max(1, stepNumber())), t = stepSeconds(), now = lessonSeconds();
    this.lang = spoken();
    this.clean();
    this.blink = during((now + 1.1) % 3.7, 3.3, 3.55, 0.08);
    this[STEPS[step - 1]](t, now);
  },

  cue(act, name) { const c = CUES[act][name]; return c[this.lang] ?? c.en; },

  hello(t, now) {
    this.bites(0);
    const x = 736, y = 360 - (leafY(across(x)) + sits(BIG));
    const keys = [[0, 1330, 60, 60], [0.9, 1120, 210, 60], [1.7, 900, 330, 50], [2.5, 690, 250, 56], [3.2, x, y, 56]];
    if (t < 3.2) { this.flies(this.fly, keys, t, BIG); return; }
    const wide = 0.12 + 0.5 * Math.max(0, Math.sin((t - 3.2) * TAU * 0.62)) * (1 - 0.7 * during(t, 5, 6.2));
    this.setFly(this.fly, { x: across(x), y: up(y) + 16 * hop(t, 3.7) + 16 * hop(t, 5.2) + 1.5 * Math.sin(now * 3), z: 56, fold: wide * 0.8, roll: 0.05 * Math.sin(now * 1.6), shut: this.blink, tip: -0.22, glad: during(t, 5.1, 6.6) });
  },

  laying(t, now) {
    this.bites(0);
    const s = BIG, ground = leafY(EGG), home = ground + sits(s), LAID = 2.0;
    const zoom = ease(t, 3.1, 1.5);
    this.near(EGG, ground + 20, 1 + 0.25 * zoom);
    const size = popUp(t - LAID) * 1;
    const name = this.cue('egg', 'name');
    this.setEgg(this.eggOne, EGG, ground - 3 + 12 * hop(t, name), size, 0.05 * Math.sin((t - name) * 9) * during(t, name, name + 1.2));
    this.light(EGG, ground + 42, 96 + 6 * Math.sin(now * 3), 0.85 * during(t, name - 0.2, 99, 0.4));
    const high = 360 - home;
    if (t < 1.0) this.flies(this.fly, [[0, 736, 360 - (leafY(across(736)) + sits(s)), 56], [0.45, 706, high - 44, 56], [1.0, 640, high, 56]], t, s);
    else if (t < 2.75) {
      const dip = during(t, 1.4, 2.1, 0.35), lift = ease(t, 2.0, 0.6);
      this.setFly(this.fly, { x: EGG + 46 * lift, y: home - 14 * dip + 70 * lift, z: 56, s, fold: 0.1 + 0.5 * dip + lift * (0.45 + 0.25 * Math.sin(t * 16)), glad: during(t, 1.3, 2.3, 0.1), tip: -0.22 * (1 - lift) });
    } else if (t < 5) this.flies(this.fly, [[2.75, 686, high - 70, 56], [3.3, 770, high - 130, 40], [3.9, 900, 180, 40], [4.6, 1190, 40, 0], [5, 1420, -80, 0]], t, s);
  },

  hatch(t, now) {
    this.bites(0);
    const ground = leafY(EGG);
    this.near(EGG, ground + 20, 1.25);
    const shake = during(t, 0.3, 1.5, 0.25) * 0.13 * Math.sin(t * 21);
    const OPEN = 1.4, gone = 1 - ease(t, 7.2, 0.8);
    if (t < OPEN) this.setEgg(this.eggOne, EGG, ground - 3, 1, shake);
    else {
      const k = clamp01((t - OPEN) / 0.75);
      this.broken.visible = gone > 0.01;
      this.broken.position.set(EGG, ground - 3, 6);
      this.broken.scale.setScalar(Math.max(0.01, gone));
      this.lid.position.set(74 * k, EGGS.crack * EGGS.high + 92 * k - 142 * k * k, 4);
      this.lid.rotation.z = -2.0 * smooth(k);
    }
    this.light(EGG, ground + 42, 100, 0.85 * (1 - ease(t, 2.2, 0.8)));
    if (t < OPEN + 0.1) return;
    const go = ease(t, 1.7, 3.6), far = lerp(150, CRAWL.out.length - 22, go);
    const points = this.onWay(CRAWL.out, far, 142, t * 1.3, 4 * during(t, 3.4, 5.3));
    this.setCat(points, 19, { headR: 31, yaw: -0.4 + 0.4 * during(t, 5.4, 99, 0.4), roll: 0.12 * Math.sin(now * 2.4), shut: this.blink, glad: during(t, 5.9, 7.2, 0.1), open: 0.7 * during(t, 5.4, 5.9, 0.15), thin: (i) => (points[i][1] < ground + 14 && Math.abs(points[i][0] - EGG) < 20 ? 0 : 1) });
  },

  /** Its head goes down to the leaf, chews and comes up: since the bite, in seconds. */
  chew(since) {
    if (since < -0.3 || since > 0.8) return { dip: 0, open: 0 };
    if (since < 0) return { dip: smooth((since + 0.3) / 0.3), open: smooth((since + 0.3) / 0.2) };
    return { dip: 1 - smooth(since / 0.4), open: 0.45 * Math.abs(Math.sin(since * 11)) * (1 - smooth((since - 0.5) / 0.3)) };
  },

  /** The bite nearest in time, its place on the leaf, and how long since. */
  biting(t, times, first) {
    let i = 0;
    while (i < times.length - 1 && t > times[i + 1] - 0.35) i += 1;
    const [u, v] = BITES[first + i], x = LEAF.from - u * LEAF.long;
    return { count: first + times.filter((at) => t >= at).length, since: t - times[i], x, y: leafY(x) - v * LEAF.wide * 0.6, v };
  },

  eat(t, now) {
    // Nearer to the eater, and back again before it grows.
    const ground = leafY(EGG), close = ease(t, 0, 1.6), back = ease(t, 7.6, 1.7);
    this.near(lerp(EGG, across(395), close), ground + 20, lerp(lerp(1.25, 1.36, close), 1, back));
    const b = this.biting(t, EATS, 0);
    this.bites(b.count);
    const { dip, open } = this.chew(b.since);
    const rest = lerp(across(408), across(462), ease(t, 2.4, 3.6));
    const x = lerp(across(404), rest, ease(t, 0.2, 1.2));
    const points = this.onLeaf(x, 146, 20, t * 1.2, 4 * during(t, 0.2, 1.4));
    const h = points[RINGS];
    h[0] += lerp(0, b.x + 26 - h[0], 0.75 * dip); h[1] += lerp(0, b.y - h[1] + 14, 0.8 * dip) + 14 * during(t, 0.5, 1.8);
    h[2] += b.v * 40 * dip;
    this.setCat(points, 20, { headR: 32, yaw: -0.15 - 0.5 * dip, roll: 0.1 * Math.sin(now * 2.2) + 0.25 * dip, open: Math.max(open, 0.75 * during(t, 0.6, 1.7, 0.2) * (0.6 + 0.4 * Math.sin(t * 12))), shut: this.blink, glad: during(t, 6.6, 9.4, 0.1) });
    this.falls(b.x + 10, b.y, b.since);
  },

  grow(t, now) {
    const b = this.biting(t, GROWS, 4);
    this.bites(b.count);
    const { dip, open } = this.chew(b.since);
    // It swells after every bite, a little past its new size and back.
    let k = 0;
    for (const at of GROWS) k += 0.25 * smooth((t - at - 0.15) / 0.5) * (1 + 0.25 * Math.sin(clamp01((t - at - 0.15) / 0.8) * Math.PI));
    const long = lerp(146, 372, k), r = lerp(20, 58, k), headR = lerp(32, 66, k);
    const x = lerp(across(462), across(552), smooth(k));
    const points = this.onLeaf(x, long, r);
    // At the end it sits up, turns to the child, and pats its tummy.
    const sit = ease(t, 4.7, 0.7);
    if (sit > 0) {
      const from = 5, turn = -0.62 * sit;
      for (let i = from + 1; i <= RINGS; i += 1) {
        const was = this.onLeaf(x, long, r), a = turn * ((i - from) / (RINGS - from)) * 1.9;
        const dx = was[i][0] - was[i - 1][0], dy = was[i][1] - was[i - 1][1];
        points[i] = [points[i - 1][0] + dx * Math.cos(a) - dy * Math.sin(a), points[i - 1][1] + dx * Math.sin(a) + dy * Math.cos(a), 6 * sit];
      }
    }
    const h = points[RINGS];
    h[0] += lerp(0, b.x + 40 - h[0], 0.6 * dip); h[1] += lerp(0, b.y - h[1] + 26, 0.6 * dip); h[2] += b.v * 30 * dip;
    const breath = 0.05 * sit * Math.sin(now * 3);
    this.setCat(points, r, { headR, yaw: lerp(-0.2 - 0.4 * dip, -0.12, sit), roll: 0.06 * Math.sin(now * 2) + 0.2 * dip, open, shut: this.blink, glad: during(t, 5.4, 8.9, 0.1), fat: 0.1 * smooth(k) + breath });
    if (sit > 0.3) {
      const w = smooth((sit - 0.3) / 0.7), shoulder = points[8], belly = points[6];
      [0, 1].forEach((i) => {
        const pat = 0.5 + 0.5 * Math.sin(now * 7 + i * Math.PI);
        const from = [shoulder[0] + (i ? 40 : -30), shoulder[1] + (i ? 4 : -22), shoulder[2] + r * 0.8];
        const to = [belly[0] + (i ? 40 : -22), belly[1] - 2, belly[2] + r * 1.12 + 16 * pat];
        this.reach(i, from, from.map((v, q) => lerp(v, to[q], w)), 9 * w);
      });
    }
    this.falls(b.x + 14, b.y, b.since, 1.35);
  },

  turning(t, now) {
    this.bites(BITES.length);
    const wrap = this.cue('pupa', 'wrap'), closed = this.cue('pupa', 'closed'), name = this.cue('pupa', 'name');
    const way = CRAWL.climb, climbs = wrap - 1.0, go = smooth(t / climbs) * 0.5 + clamp01(t / climbs) * 0.5;
    const long = lerp(372, 190, ease(t, climbs * 0.3, climbs * 0.7)), r = lerp(58, 42, ease(t, 0, climbs));
    const walk = this.onWay(way, lerp(480, way.length - 2, go), long, t * 1.6, 7 * during(t, 0.1, climbs, 0.3));
    const drop = ease(t, climbs, 0.75), k = clamp01((t - wrap) / (closed - wrap));
    // Under the case it draws itself up, straight and small, till the case is over it.
    const tuck = smooth((k - 0.25) / 0.7);
    const swing = 10 * Math.sin((t - climbs) * 5) * during(t, climbs + 0.2, wrap + 0.4, 0.3) * Math.exp(-(t - climbs - 0.2));
    const points = walk.map((p, i) => {
      const j = JAY[i], f = i / RINGS, inside = [HANG, twigY(HANG) - 30 - f * 158, 12];
      const hung = j.map((v, q) => lerp(v, inside[q], tuck));
      hung[0] += swing * f;
      // It swings down about its tail, and is as long on the way as at either end.
      const topX = HANG, topY = twigY(HANG) - 20, about = (q) => { const a = Math.atan2(q[1] - topY, q[0] - topX); return a < HALF ? a + TAU : a; };
      if (drop <= 0) return p;
      if (drop >= 1) return hung;
      const a = lerp(about(p), about(hung), drop), far = lerp(Math.hypot(p[0] - topX, p[1] - topY), Math.hypot(hung[0] - topX, hung[1] - topY), drop);
      const swung = [topX + far * Math.cos(a), topY + far * Math.sin(a), lerp(p[2], hung[2], drop)];
      // The tail end, so near the twig that it has no side to speak of, just goes straight.
      const own = smooth((i - 1) / 2);
      return swung.map((v, q) => lerp(lerp(p[q], hung[q], drop), v, own));
    });
    if (k < 1) this.setCat(points, lerp(r, 40, drop), { headR: lerp(lerp(66, 50, clamp01(t / climbs)), 40, tuck), long: 26, yaw: lerp(-0.3, 0.1, drop), roll: 0.08 * Math.sin(now * 2), shut: Math.max(this.blink, ease(t, wrap - 0.1, 0.3) * 0), glad: ease(t, wrap - 0.3, 0.1), thin: (i) => lerp(1, [0.5, 0.8][i] ?? 1, drop) });
    if (k > 0) this.setPupa({ closed: k, sway: 0.05 * Math.sin((t - closed) * 6) * during(t, closed, closed + 1.6, 0.2) + 0.06 * hop(t, name) });
    this.light(HANG, twigY(HANG) - 128, 190, 0.8 * during(t, name - 0.1, 99, 0.4));
  },

  change(t, now) {
    this.bites(BITES.length);
    const wings = this.cue('change', 'wings'), clear = ease(t, wings - 1.7, 1.7);
    const stir = during(t, 0.5, 9.2, 0.5);
    this.setPupa({
      clear, inner: 1, size: 1 + 0.015 * Math.sin(now * 3.2),
      sway: stir * (0.035 * Math.sin(now * 2.3) + 0.06 * Math.sin(t * 13) * (during(t, 0.6, 1.5, 0.2) + during(t, wings + 0.3, wings + 1.2, 0.2) + during(t, wings + 3, wings + 3.8, 0.2))),
      wriggle: stir * 0.26 * Math.sin(now * 1.9),
    });
    this.light(HANG, twigY(HANG) - 128, 200 + 8 * Math.sin(now * 3), 0.85 * Math.max(clear, 0.6 * during(t, 0.4, 2.2, 0.4)));
  },

  /** Where she hangs from her empty case. */
  hangs: { x: HANG, y: up(254) },

  out(t, now) {
    this.bites(BITES.length);
    const SPLIT = 0.8, split = ease(t, SPLIT, 0.7), come = ease(t, SPLIT + 0.55, 2.45);
    this.setPupa({ clear: 1, split: Math.max(split, 0.001), inner: 1 - ease(t, SPLIT + 0.25, 0.4), sway: 0.05 * Math.sin(t * 17) * during(t, 0.1, SPLIT + 0.4, 0.2), z: lerp(12, -16, split) });
    creaseWings(this.kit.wing, 1);
    this.creased = 1;
    if (come <= 0) return;
    const pull = 0.12 * Math.sin(t * 7) * during(t, SPLIT + 0.6, SPLIT + 3, 0.3);
    this.setFly(this.fly, { x: this.hangs.x, y: lerp(up(215), this.hangs.y, come) - 26 * Math.sin(Math.PI * come), z: lerp(4, 26, smooth(come * 3)), s: lerp(0.7, BIG, smooth(come * 1.25)), fold: lerp(1.1, 0.42, come) + 0.05 * Math.sin(now * 2.6), roll: pull, shut: Math.max(this.blink, 1 - ease(t, SPLIT + 2.2, 0.4)), glad: during(t, 5.2, 7.2, 0.1) });
  },

  dries(t, now) {
    this.bites(BITES.length);
    const OFF = 3.9, crumple = 1 - ease(t, 0.3, 1.9);
    if (this.creased !== crumple) { creaseWings(this.kit.wing, crumple); this.creased = crumple; }
    this.setPupa({ clear: 1, split: 1, inner: 0, z: -16, sway: t > OFF ? 0.07 * Math.sin((t - OFF) * 7) * Math.exp(-(t - OFF)) : 0 });
    if (t < OFF) {
      const flap = 0.85 * (hop(t, 2.5, 0.6) + hop(t, 3.15, 0.6));
      this.setFly(this.fly, { ...this.hangs, z: 26, s: BIG, fold: lerp(0.03, 0.42, crumple) + flap * 0.85, roll: 0.03 * Math.sin(now * 2), shut: this.blink, glad: during(t, 2.0, 3.7, 0.1) });
      return;
    }
    const y = 360 - this.hangs.y;
    const keys = [[OFF, 760, y, 26], [OFF + 0.7, 680, 300, 60], [OFF + 1.5, 730, 372, 70], [OFF + 2.4, 920, 350, 70], [OFF + 3.2, 1010, 240, 70], [OFF + 4.0, 860, 140, 60], [OFF + 4.9, 690, 60, 20], [OFF + 5.7, 600, -190, 0]];
    if (t < OFF + 5.7) this.flies(this.fly, keys, t, BIG);
  },

  /** The four of them round the wheel. */
  cycle(t, now) {
    this.flatten();
    this.plant.visible = false;
    const round = this.cue('cycle', 'round'), lays = this.cue('cycle', 'lays');
    const said = ['egg', 'cat', 'pupa', 'fly'].map((name) => this.cue('cycle', name));
    const turn = ease(t, round, 3.4), grow = ease(t, -0.2, 0.5);
    this.wheel.visible = true;
    this.wheel.scale.setScalar(Math.max(0.01, grow));
    this.sprigs.forEach((leaf, i) => {
      const a = (i / this.sprigs.length + turn) * TAU, out = i % 2 ? 1 : -1;
      leaf.position.set(WHEEL.rx * Math.sin(a), WHEEL.ry * Math.cos(a), 4);
      leaf.rotation.set(0, 0, -a + (out > 0 ? -2.2 : 0.6));
    });
    const end = this.cue('cycle', 'round') + 3.7;
    const spots = [0, 1, 2, 3].map((i) => {
      const [x, y] = onWheel(i / 4 + turn);
      const jump = hop(t, said[i]) + 0.8 * hop(t, end + i * 0.22) + 0.5 * hop(t, end + 1.6);
      return { x, y: y + 22 * jump, big: 1 + 0.13 * during(t, said[i] - 0.05, said[i] + 0.65, 0.18), k: popUp(t + 0.3) };
    });
    let lit = -1;
    said.forEach((at, i) => { if (t >= at - 0.1) lit = i; });
    // Each one's own leaf: it stands on it, or, the pupa, hangs under it.
    const seat = [-34, -26, 66, -78];
    this.seats.forEach((leaf, i) => {
      leaf.visible = true;
      leaf.position.set(spots[i].x + 95, spots[i].y + seat[i], -6);
      leaf.scale.setScalar(Math.max(0.01, spots[i].k));
    });
    const [egg, cat, pupa, fly] = spots;
    this.setEgg(this.eggOne, egg.x - 6, egg.y - 26, 1.12 * egg.big * egg.k, 0.06 * Math.sin(now * 3) * (lit === 0));
    const r = 25 * cat.big * cat.k, long = 128 * cat.big * cat.k;
    const points = Array.from({ length: RINGS + 1 }, (_, i) => [cat.x - 52 + long * (1 - i / RINGS), cat.y - 16 + r + 7 * Math.max(0, Math.sin(now * 3 + i * 0.8)), 4]);
    points[RINGS][1] += 10;
    this.setCat(points, r, { headR: 39 * cat.big * cat.k, yaw: -0.1, roll: 0.1 * Math.sin(now * 2), shut: this.blink, glad: during(t, said[1], said[1] + 0.9, 0.1) });
    this.setPupa({ x: pupa.x, y: pupa.y + 58, z: 4, size: 0.6 * pupa.big * pupa.k, sway: 0.06 * Math.sin(now * 2.2) });

    // The butterfly: at home on her leaf; at "lays eggs again" over to the egg's leaf, and back.
    const s = 0.62, small = 0.42, fx = (p) => p + 640, fy = (p) => 360 - p;
    const side = [egg.x + 56, egg.y - 26], sit = side[1] + 96 * small;
    const out = lays, there = lays + 0.8, leave = there + 0.75, home = leave + 0.75;
    if (t < out || t >= home) this.setFly(this.fly, { x: fly.x, y: fly.y + 5, z: 12, s: s * fly.big * fly.k, fold: 0.12 + 0.35 * Math.max(0, Math.sin(now * 2.6)), shut: this.blink, glad: during(t, said[3], said[3] + 0.9, 0.1) });
    else if (t < there) this.flies(this.fly, [[out, fx(fly.x), fy(fly.y + 5), 12], [out + 0.4, fx((fly.x + side[0]) / 2 - 20), fy(sit + 10), 40], [there, fx(side[0]), fy(sit), 40]], t, lerp(s, small, ease(t, out, 0.8)));
    else if (t < leave) { const dip = hop(t, there, 0.7); this.setFly(this.fly, { x: side[0], y: sit + 20 * ease(t, there + 0.4, 0.3) - 8 * dip, z: 40, s: small, fold: 0.3 + 0.4 * dip, glad: 1 }); }
    else this.flies(this.fly, [[leave, fx(side[0]), fy(sit + 20), 40], [leave + 0.4, fx((fly.x + side[0]) / 2 - 20), fy(sit + 14), 40], [home, fx(fly.x), fy(fly.y + 5), 12]], t, lerp(small, s, ease(t, leave, 0.75)));
    this.setEgg(this.eggTwo, side[0], side[1], 0.85 * popUp(t - there - 0.4), 0, 12);
    if (lit >= 0 && t < lays) this.light(spots[lit].x, spots[lit].y + [14, 6, -8, 10][lit], 118, during(t, said[lit] - 0.1, (said[lit + 1] ?? said[lit] + 0.9), 0.15));
    else this.light(side[0], side[1] + 36, 92, during(t, there + 0.5, round, 0.3));
  },

  flatten() {
    if (this.creased) { creaseWings(this.kit.wing, 0); this.creased = 0; }
  },

  bye(t, now) {
    this.bites(0);
    const s = 0.98, x = 636, y = 360 - (leafY(across(x)) + sits(s));
    const cheer = (i) => 18 * hop(t, 3.0 + i * 0.25) + 14 * hop(t, 5.4 + i * 0.12);
    this.setEgg(this.eggOne, across(440), leafY(across(440)) - 3 + cheer(0), 1, 0.05 * Math.sin(now * 3), 26);
    const points = this.onLeaf(across(842), 124, 23).map((p) => [p[0], p[1] + cheer(2), 20]);
    this.setCat(points, 23, { headR: 37, yaw: -0.05, roll: 0.12 * Math.sin(now * 2.3), shut: this.blink, glad: during(t, 3, 4.6, 0.1) });
    this.setPupa({ x: across(908), y: twigY(across(908)) - 12, size: 0.74, sway: 0.06 * Math.sin(now * 2) });
    if (t < 2.2) this.flies(this.fly, [[0, 1340, 120, 40], [0.8, 1060, 300, 60], [1.5, 780, 200, 50], [2.2, x, y, 44]], t, s);
    else this.setFly(this.fly, { x: across(x), y: up(y) + cheer(1) * 0.7, s, fold: lerp(1.0, 0.04, ease(t, 2.3, 0.9)) + 0.45 * (hop(t, 4.0, 0.6) + hop(t, 4.7, 0.6) + hop(t, 6.2, 0.6)), tip: -0.22, z: 44, roll: 0.03 * Math.sin(now * 2), shut: this.blink, glad: during(t, 3.4, 5.6, 0.1) });
    // Two on the left, one after the other, and one on the right: never behind her.
    const ways = [
      [[1.6, -140, 420], [2.8, 130, 400], [3.8, 290, 300], [4.8, 120, 250], [5.8, -160, 330]],
      [[5.0, -140, 440], [6.0, 190, 400], [6.9, 300, 290], [7.8, 120, 240], [9, -140, 200]],
      [[2.4, 1420, 160], [3.7, 1180, 300], [5.0, 1120, 180], [6.2, 1200, 90], [7.6, 1430, 130]],
    ];
    this.friends.forEach((f, i) => {
      const way = ways[i];
      if (t > way[0][0] && t < way[way.length - 1][0]) this.flies(f, way.map(([at, a, b]) => [at, a, b, -70]), t + 0, 0.46 + 0.05 * i, { fold: beat(t + i * 0.17) });
    });
  },

  remove() {
    const seen = new Set();
    this.root.traverse((object) => {
      if (!object.isMesh) return;
      seen.add(object.geometry);
      seen.add(object.material);
      if (object.material.map) seen.add(object.material.map);
    });
    for (const one of [this.jade, this.glass, this.film, this.pearl, this.glowMap, this.leafMap, this.smallMap]) seen.add(one);
    seen.forEach((one) => one?.dispose?.());
    this.el.removeObject3D('life');
  },
});

const UP = new THREE.Vector3(0, 1, 0);
