/**
 * How a butterfly grows, played on one big milkweed leaf ("तितली का जीवन चक्र").
 *
 * The child is as small as a ladybird: one milkweed stem stands close to them,
 * with one leaf and one twig over it, on a plain page. Nothing else is there,
 * and the plant is a soft sage: what acts is the brightest thing in sight.
 *
 * Every act is seen from near. The set (never the child) comes close about the
 * thing that acts, holds while it acts, and goes back: `look` and `shots`
 * below. The words are not part of the set and stay where they are. The lesson
 * (tools/build/butterflycycle.js) is one life, a step a line:
 *
 *   hello    a butterfly flies in, sits on the leaf and waves
 *   laying   she touches her tail to the leaf and leaves one pearly egg; close on the egg
 *   hatch    close: a crack runs, the top breaks off, a tiny caterpillar peeps and climbs out
 *   eat      close: it rubs its tummy, and takes round bites out of the leaf
 *   grow     it swells in three stages, and the view goes back as it does
 *   turning  it climbs to the twig and hangs in a J; close: a jade case grows over it
 *   change   very close: the case turns to glass, and folded orange wings light up in it
 *   out      close: the case splits from the bottom and the butterfly climbs out, crumpled
 *   dries    its wings pump open; then far back, and it flies off in a loop
 *   cycle    the four of them on a ring of vine, each coming forward as it is named;
 *            the butterfly lays an egg again, and a light runs round the ring
 *   bye      all four on the plant, and butterflies fly in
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
  /** When the word of a step lands (0: it is there from the start). */
  word: [
    { en: 5.1, hi: 5.7, mr: 6.7, or: 6.6 }, { en: 5.5, hi: 4.1, mr: 4.75, or: 5.4 }, { en: 3.3, hi: 3.0, mr: 3.0, or: 3.6 }, 0, 0,
    { en: 5.9, hi: 7.3, mr: 7.4, or: 8.7 }, 0, { en: 2.8, hi: 3.0, mr: 3.4, or: 3.7 }, 0,
    { en: 8.3, hi: 9.2, mr: 10.8, or: 9.2 }, { en: 3.4, hi: 2.8, mr: 3.6, or: 4.3 },
  ],
  egg: { lays: { en: 2.2, hi: 2.75, mr: 3.4, or: 3.8 } },
  hatch: { cracks: { en: 1.45, hi: 1.4, mr: 1.35, or: 1.7 }, peeps: { en: 2.9, hi: 2.7, mr: 2.6, or: 3.1 }, out: { en: 4.1, hi: 3.9, mr: 3.8, or: 4.5 } },
  eat: { hungry: { en: 1.3, hi: 1.2, mr: 1.4, or: 1.5 }, one: { en: 2.75, hi: 3.05, mr: 3.4, or: 4.35 }, two: { en: 3.4, hi: 3.7, mr: 4.1, or: 5.3 } },
  grow: { grows: { en: 1.95, hi: 1.6, mr: 1.55, or: 1.7 }, big: { en: 2.55, hi: 2.15, mr: 2.1, or: 2.2 }, fat: { en: 3.2, hi: 2.75, mr: 2.7, or: 2.8 } },
  pupa: {
    hangs: { en: 1.7, hi: 2.3, mr: 2.2, or: 2.75 },
    wrap: { en: 3.1, hi: 3.7, mr: 4.4, or: 4.2 }, closed: { en: 5.4, hi: 6.3, mr: 6.6, or: 7.7 },
  },
  change: { changes: { en: 2.0, hi: 1.7, mr: 1.7, or: 2.0 }, wings: { en: 4.6, hi: 4.15, mr: 3.7, or: 4.1 } },
  out: { opens: { en: 1.25, hi: 0.85, mr: 0.9, or: 0.95 }, comes: { en: 1.9, hi: 1.5, mr: 1.75, or: 1.9 } },
  dries: { off: { en: 3.6, hi: 3.4, mr: 3.9, or: 3.4 } },
  cycle: {
    egg: { en: 0.4, hi: 0.8, mr: 0.3, or: 0.35 }, cat: { en: 1.0, hi: 1.5, mr: 0.95, or: 0.95 },
    pupa: { en: 1.8, hi: 2.15, mr: 1.5, or: 2.0 }, fly: { en: 2.35, hi: 2.8, mr: 2.35, or: 2.65 },
    lays: { en: 3.5, hi: 3.8, mr: 3.75, or: 3.7 }, round: { en: 5.9, hi: 6.2, mr: 6.9, or: 6.0 },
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
function paintLeaf(c, bites = [], fine = 1) {
  const W = 1024, H = 512, x0 = 14, L = W - 28, half = 240;
  c.setTransform(fine, 0, 0, fine, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, W, H);
  const outline = () => {
    c.beginPath();
    for (let i = 0; i <= 80; i += 1) { const u = i / 80; c[i ? 'lineTo' : 'moveTo'](x0 + u * L, H / 2 - half * broad(u)); }
    for (let i = 80; i >= 0; i -= 1) { const u = i / 80; c.lineTo(x0 + u * L, H / 2 + half * broad(u)); }
    c.closePath();
  };
  const fill = c.createLinearGradient(0, 0, 0, H);
  fill.addColorStop(0, '#a3c39c'); fill.addColorStop(0.49, '#b4d0aa'); fill.addColorStop(0.51, '#adcaa4'); fill.addColorStop(1, '#9dbf97');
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
      c.strokeStyle = '#bfd8b6'; c.lineWidth = 3; c.stroke();
    }
  }
  c.strokeStyle = '#c8dfbf'; c.lineWidth = 9;
  c.beginPath(); c.moveTo(0, H / 2); c.lineTo(W * 0.6, H / 2); c.stroke();
  c.lineWidth = 5;
  c.beginPath(); c.moveTo(W * 0.6, H / 2); c.lineTo(W - 20, H / 2); c.stroke();
  outline(); c.strokeStyle = '#c0d9b6'; c.lineWidth = 6; c.stroke();
  c.restore();
  const round = (u, v, r, more) => { c.beginPath(); c.ellipse(x0 + u * L, H / 2 + v * half, (r + more) * L / LEAF.long, (r + more) * half / LEAF.wide, 0, 0, TAU); c.fill(); };
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = '#e4efd3';
  for (const [u, v, r] of bites) round(u, v, r, 3);
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = '#000';
  for (const [u, v, r] of bites) round(u, v, r, 0);
  c.globalCompositeOperation = 'source-over';
}

/** The bites, in the order they are taken: five small ones while it is tiny, four big ones as it grows. */
const BITES = [
  [0.985, 0, 27], [0.945, 0.2, 24], [0.94, -0.22, 25], [0.912, 0.04, 24], [0.9, 0.44, 24],
  [0.88, -0.3, 40], [0.862, 0.36, 42], [0.82, -0.6, 42], [0.815, 0.02, 44],
];
const SMALL = 5;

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

/** How far the plant has faded into the page, for all that belongs to it. */
const PALE = { value: 0 }, INTO = { value: new THREE.Color('#dcebf0').convertLinearToSRGB() };
/** Let a material fade into the page when something else is acting. */
function quiet(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.pale = PALE;
    shader.uniforms.into = INTO;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float pale;\nuniform vec3 into;')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, into, pale);');
  };
  material.customProgramCacheKey = () => 'titlichakra-quiet';
  return material;
}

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
  // Her head: a warm brown cap, and a kind light face in it. It is its own piece, so she looks at the child however she leans.
  const head = [], arm = [];
  head.push(ball(0, 62, 2, 29, 28, 26, brown, { w: 24, h: 18 }), ball(0, 59, 9, 25, 23.5, 21.5, '#ffd79a', { w: 24, h: 18 }));
  head.push(ball(-15, 51, 26, 5, 3.6, 2.5, '#ff9478', { ry: -0.5, shade: [1, 1] }), ball(15, 51, 26, 5, 3.6, 2.5, '#ff9478', { ry: 0.5, shade: [1, 1] }), smileOf(46.5, 29.6, 7.5, 1.25));
  for (const s of [-1, 1]) {
    wire(head, [[s * 9, 84, 2], [s * 14, 106, 4], [s * 30, 124, 6]], 1.9, brown);
    head.push(ball(s * 31, 125, 6, 4.8, 4.8, 4.8, brown, { w: 10, h: 8 }));
    for (const [y, x, fy] of [[14, 30, -36], [4, 22, -52]]) wire(body, [[s * 12, y, 10], [s * (x + 6), y - 14, 18], [s * x, fy, 12]], 1.7, brown);
  }
  wire(arm, [[0, 0, 0], [22, 0, 8], [42, 10, 12]], 3, brown);
  arm.push(ball(47, 14, 12, 7.5, 8.5, 6, cream, { w: 12, h: 8 }));
  const [open, shut] = eyesOf(9.6, 28.4, 6.6);
  const wing = wingShape();
  creaseWings(wing, 0);
  const foreMap = wingPaint(FORE, [[60, 90, 150, 150], [80, 76, 196, 140], [90, 60, 200, 100], [90, 40, 184, 66], [80, 20, 156, 34]], true);
  const hindMap = wingPaint(HIND, [[70, 12, 158, -14], [70, -8, 156, -52], [56, -20, 128, -96], [36, -30, 82, -114], [90, 10, 150, 6]], false);
  const wingMat = (map) => new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.7, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.25, toneMapped: false });
  return {
    body: mergeParts(body), head: mergeParts(head), arm: mergeParts(arm), eyes: mergeParts(open), shut: mergeParts(shut), wing, paint,
    fore: wingMat(foreMap), hind: wingMat(hindMap),
  };
}

/** Where her head turns on her body. */
const NECK = 44;

function makeButterfly(kit) {
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  root.add(mesh(kit.body, kit.paint));
  const head = new THREE.Group(), face = new THREE.Group();
  head.position.y = NECK;
  face.position.y = -NECK;
  const eyes = mesh(kit.eyes, kit.paint, false), happy = mesh(kit.shut, kit.paint, false);
  eyes.position.y = happy.position.y = 61;
  face.add(mesh(kit.head, kit.paint), eyes, happy);
  head.add(face);
  const arm = mesh(kit.arm, kit.paint, false);
  arm.position.set(12, 20, 14);
  root.add(head, arm);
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
  return { root, head, arm, eyes, happy, wings };
}

/* ----------------------------------------------------- the egg, the pupa -- */

const EGGS = { high: 82, wide: 30, crack: 0.6 };
/** The outline of the egg: how wide it is `k` of the way up. */
const eggWide = (k) => EGGS.wide * Math.sin(Math.PI * lerp(0.1, 1, clamp01(k)) ** 0.82) ** 0.5 * (1 - 0.12 * k);

/** A piece of the egg from `a` to `b` of its height, with its fine ribs; a broken edge goes up and down. */
function eggShape(a, b, brokenLow, brokenTop) {
  const around = 98, rows = 16, pos = [], index = [];
  for (let j = 0; j <= rows; j += 1) {
    for (let i = 0; i <= around; i += 1) {
      const turn = (i / around) * TAU, zig = (Math.abs(((i / around) * 9) % 1 - 0.5) - 0.25) * 0.26;
      const k = lerp(a + (brokenLow ? zig : 0), b + (brokenTop ? zig : 0), j / rows);
      const r = eggWide(k) * (1 + 0.05 * Math.cos(turn * 14));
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

/** The crack: a thin dark line along the broken edge, round the front of the egg from left to right. */
function crackShape() {
  const points = Array.from({ length: 41 }, (_, i) => {
    const turn = lerp(-1.75, 1.75, i / 40), part = turn / TAU + 1;
    const k = EGGS.crack + (Math.abs((part * 9) % 1 - 0.5) - 0.25) * 0.26, r = eggWide(k) * 1.085;
    return new THREE.Vector3(Math.sin(turn) * r, k * EGGS.high, Math.cos(turn) * r);
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.1), 120, 0.75, 5);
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

/** Wing beats a second: in the air; and at rest, one slow open and close in so many seconds. */
const FLAP = 3.3, REST = 1.7;
/** How far the wings are folded back (over 0, up) or forward (under 0, down) while flying: about 65 degrees each way. */
const beat = (t) => 0.1 + 1.12 * Math.sin(t * FLAP * TAU);
/** The same at rest: from nearly flat to well up and back. */
const breathe = (t) => 0.55 - 0.5 * Math.cos((t * TAU) / REST);

/** How high above the leaf a butterfly of size `s` that sits there has her middle. */
const sits = (s) => 80 * s;
const BIG = 1;

/* ------------------------------------------------------------- its views -- */

/** A view of the set: its place (x, y) is seen at the picture's dot `at`, `size` times as big. */
const shot = (x, y, size, at) => ({ x, y, size, px: across(at[0]) - x * size, py: up(at[1]) - y * size });
const HOME = shot(0, 0, 1, [640, 360]);
/** From one view to another: the thing the nearer of them looks at goes straight to its place, and all grows by even steps. */
function between(a, b, k) {
  const f = b.size > a.size ? b : a, size = a.size * (b.size / a.size) ** k;
  const seen = (v, p, q) => v[p] + v.size * f[q];
  return { x: f.x, y: f.y, size, px: lerp(seen(a, 'px', 'x'), seen(b, 'px', 'x'), k) - size * f.x, py: lerp(seen(a, 'py', 'y'), seen(b, 'py', 'y'), k) - size * f.y };
}

/** The steps, by the part of the play below that each is. */
const STEPS = ['hello', 'laying', 'hatch', 'eat', 'grow', 'turning', 'change', 'out', 'dries', 'cycle', 'bye'];

/** The way the caterpillar comes out of its egg and along the leaf, for its middle; and the way up to the twig. */
const CRAWL = (() => {
  const low = leafY(EGG), leaf = (x, r) => [x, leafY(x) + r, 0];
  return {
    out: new THREE.CatmullRomCurve3([[EGG, low - 100, 12], [EGG, low - 30, 12], [EGG, low + 30, 12], [EGG - 1, low + 62, 14], [EGG - 24, low + 74, 16], [EGG - 50, low + 50, 16], [EGG - 74, leafY(EGG - 74) + 20, 12], leaf(EGG - 112, 16), leaf(EGG - 160, 16), leaf(across(420), 16)].map((p) => new THREE.Vector3(...p))),
    climb: new THREE.CatmullRomCurve3([
      leaf(across(440), 48), leaf(across(600), 48), leaf(across(760), 48), leaf(across(880), 48), [across(962), up(370), 34], [across(994), up(300), 52], [across(992), up(230), 50],
      [across(940), up(182), 40], [across(860), twigY(across(860)) - 72, 26], [across(760), twigY(across(760)) - 66, 22], [across(585), twigY(across(585)) - 62, 22],
    ].map((p) => new THREE.Vector3(...p))),
  };
})();
for (const one of Object.values(CRAWL)) { one.arcLengthDivisions = 300; one.length = one.getLength(); }

/** How it hangs: a J, its tail on the twig and its head curled up at the end. */
const JAY = [[0, 20], [-3, 44], [-6, 76], [-8, 112], [-6, 148], [2, 182], [20, 210], [46, 224], [72, 216], [84, 196]].map(([x, y]) => [HANG + x, twigY(HANG) - y, 12]);

/** How big its head is when it is born; and how finely the bitten leaf is painted, for it is seen from very near. */
const TINY = 26, FINE = 2;

/** The views that one step ends in and the next begins in. */
const WIDE = shot(across(740), up(330), 0.9, [775, 338]);
const EGGNEAR = shot(EGG, leafY(EGG) + 41, 2.85, [750, 345]), EGGMID = shot(EGG, leafY(EGG) + 41, 2.15, [750, 360]);
const WHOLELEAF = shot(across(560), leafY(across(560)), 1.25, [660, 430]);
const EATMID = shot(across(500), leafY(across(500)) + 30, 2.5, [770, 350]);
const GROWN = shot(0, 0, 1.05, [670, 392]);
const PUPANEAR = shot(HANG, twigY(HANG) - 135, 1.42, [800, 322]), PUPAMID = shot(HANG, twigY(HANG) - 135, 1.08, [800, 322]);
const OUTMID = shot(HANG, twigY(HANG) - 150, 1.12, [800, 322]), FAROFF = shot(HANG, twigY(HANG) - 180, 0.62, [850, 335]);

AFRAME.registerComponent('titlichakra', {
  schema: {
    /** How far off the plant is, in metres. */
    far: { type: 'number', default: 2.6 },
  },

  init() {
    this.root = new THREE.Group();
    this.root.scale.setScalar(this.data.far / 437);
    this.view = new THREE.Group();
    this.root.add(this.view);
    this.paint = toy();
    this.leafy = quiet(toy({ roughness: 0.8 }));
    this.v = new THREE.Vector3();
    this.w = new THREE.Vector3();

    this.makePlant();
    this.cat = makeCaterpillar(this.paint);
    this.kit = butterflyKit(this.paint);
    this.fly = makeButterfly(this.kit);
    this.friends = [0, 1, 2].map(() => makeButterfly(this.kit));
    // So small and far to the side, they throw no shadow anyone would see.
    for (const f of this.friends) f.root.traverse((o) => { if (o.isMesh) o.userData.castShadow = false; });
    this.view.add(this.cat.root, this.fly.root, ...this.friends.map((f) => f.root));
    this.makeEggs();
    this.makePupa();
    this.makeWheel();

    // Crumbs of leaf, and a soft light for what is named.
    const crumb = mergeParts([ball(0, 0, 0, 1, 0.7, 0.8, '#8cc279', { w: 6, h: 4 })]);
    this.crumbs = Array.from({ length: 7 }, () => { const m = mesh(crumb, this.paint, false); this.view.add(m); return m; });
    this.glowMap = painted(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    });
    this.glow = mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: this.glowMap, color: '#ffe27a', transparent: true, depthWrite: false, toneMapped: false, fog: false }), false);
    this.glow.renderOrder = -2;
    this.view.add(this.glow);
    this.spark = mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff3b0', toneMapped: false, fog: false }), false);
    this.view.add(this.spark);
    this.el.setObject3D('life', this.root);
  },

  makePlant() {
    this.plant = new THREE.Group();
    this.view.add(this.plant);
    const foot = -1.25 * 437 / this.data.far;
    const parts = [];
    const stem = '#83a17d', wood = '#ab9279';
    const line = [[STEM + 14, foot - 4, -4], [STEM + 4, up(500), 0], [STEM - 2, up(400), 0], [STEM + 3, up(250), 0], [STEM, up(120), 0], [STEM + 6, up(40), 0]].map((p) => new THREE.Vector3(...p));
    parts.push({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 40, 11, 12), matrix: new THREE.Matrix4(), color: stem, shade: [0.92, 1.05] });
    const twig = Array.from({ length: 9 }, (_, i) => { const x = lerp(STEM, across(596), i / 8); return new THREE.Vector3(x, twigY(x), 6); });
    parts.push({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(twig), 30, 7.5, 10), matrix: new THREE.Matrix4(), color: wood, shade: [0.9, 1.08] });
    parts.push(ball(across(596), twigY(across(596)), 6, 8.5, 8.5, 8.5, wood, { w: 10, h: 8 }), ball(STEM, twigY(STEM), 3, 13, 11, 13, wood, { w: 12, h: 8 }));
    parts.push(rod([across(700), twigY(across(700)), 6], [across(684), twigY(across(700)) + 26, 8], 4.5, wood, 8), ball(across(684), twigY(across(700)) + 27, 8, 5.5, 7, 5.5, '#93b18b', { w: 10, h: 8 }));
    parts.push(rod([STEM, up(462), 0], [LEAF.from - 4, leafY(LEAF.from), 0], 8, '#8fad88', 10));
    parts.push(ball(STEM + 14, foot - 40, -4, 90, 30, 70, '#b3a18c', { w: 26, h: 10 }));
    this.plant.add(mesh(mergeParts(parts), this.leafy, true, true));

    // The leaves are drawn first and hide nothing: what stands on one is never cut by it.
    // The big leaf, painted on its own sheet so bites can be taken out of it.
    this.leafCanvas = document.createElement('canvas');
    this.leafCanvas.width = 1024 * FINE; this.leafCanvas.height = 512 * FINE;
    this.leafMap = new THREE.CanvasTexture(this.leafCanvas);
    this.leafMap.colorSpace = THREE.SRGBColorSpace;
    this.leafMap.anisotropy = 8;
    this.bitten = '';
    const skin = (map, color = '#ffffff') => quiet(new THREE.MeshStandardMaterial({ map, color, alphaTest: 0.5, alphaToCoverage: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.85, toneMapped: false }));
    const shape = leafShape(LEAF.long, LEAF.wide, (u) => leafY(LEAF.from - u * LEAF.long));
    const top = mesh(shape, skin(this.leafMap), true, true), under = mesh(shape, skin(this.leafMap, '#c3d3bd'), false);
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
      leaf.renderOrder = -7;
      leaf.position.set(x, y, -14);
      leaf.rotation.set(0, Math.PI, 0);
      leaf.rotation.z = -turn;
      leaf.scale.setScalar(size);
      this.plant.add(leaf);
    }
    this.other = other;
  },

  makeEggs() {
    const pearl = this.pearl = new THREE.MeshPhysicalMaterial({ color: '#dac193', toneMapped: false, roughness: 0.28, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.2, sheen: 0.6, sheenColor: '#ffd9ec', emissive: '#ffd890', emissiveIntensity: 0.06, side: THREE.DoubleSide });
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
    this.crack = mesh(crackShape(), new THREE.MeshBasicMaterial({ color: '#8a5a2c', toneMapped: false }), false);
    this.broken.add(this.cup, this.lid, this.crack);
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
    const green = this.vinePaint = quiet(new THREE.MeshStandardMaterial({ color: '#a9c5a1', roughness: 0.8, toneMapped: false }));
    const dark = this.vineDark = quiet(new THREE.MeshStandardMaterial({ color: '#94b38d', roughness: 0.8, toneMapped: false }));
    this.wheel.add(mesh(vineShape(0), green), mesh(vineShape(Math.PI), dark));
    const small = this.sprig = leafShape(42, 12, (u) => 6 * Math.sin(Math.PI * u), 6, 2);
    this.sprigs = Array.from({ length: 28 }, () => { const m = mesh(small, this.smallSkin, false); this.wheel.add(m); return m; });
    this.view.add(this.wheel);
    const seat = this.seat = leafShape(190, 40, (u) => 10 * Math.sin(Math.PI * u), 14, 4);
    this.seats = [0, 1, 2, 3].map(() => { const m = mesh(seat, this.smallSkin, true, true); m.renderOrder = -4; this.view.add(m); return m; });
  },

  /* ---- posing ---- */

  /** Nothing is there but the plant, unless a step asks for it. */
  clean() {
    this.look(HOME);
    this.plant.visible = true;
    for (const one of [this.cat.root, this.fly.root, this.eggOne, this.eggTwo, this.broken, this.pupa, this.wheel, this.glow, this.spark, ...this.seats, ...this.crumbs, ...this.friends.map((f) => f.root)]) one.visible = false;
  },

  /** Show the set in one view. The nearer it is, the further the plant fades back behind what acts. */
  look(v, pale = 0.42 * smooth((v.size - 0.9) / 1.3)) {
    this.view.scale.setScalar(v.size);
    this.view.position.set(v.px, v.py, 0);
    PALE.value = pale;
  },

  /** The views of a step: the first, and then each `[second, takes, view]` in turn. Between two moves, also from one step to the next, it stands still for about two seconds. */
  shots(t, first, ...moves) {
    let here = first;
    for (const [at, takes, next] of moves) {
      const k = ease(t, at, takes);
      if (k >= 1) here = next;
      else { if (k > 0) here = between(here, next, k); break; }
    }
    this.look(here);
  },

  /** A place of the set as the picture shows it now: [x, y, z], for the way of something that flies free of the set. */
  spotOf(x, y, z = 0) {
    const s = this.view.scale.x, near = 437 / (437 - z * s);
    return [640 + (this.view.position.x + x * s) * near, 360 - (this.view.position.y + y * s) * near, z * s];
  },

  bites(count) {
    const key = String(count);
    if (key === this.bitten) return;
    this.bitten = key;
    paintLeaf(this.leafCanvas.getContext('2d'), BITES.slice(0, count), FINE);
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

  /**
   * A butterfly: where, how big, how far her wings are folded back (0 flat to
   * the child, under 0 forward), and how she leans. `tip` leans her towards the
   * child, so that wings that beat back and forward are seen to go up and down
   * with their flat sides showing; her face stays up. `wave` lifts one hand.
   */
  setFly(one, { x, y, z = 20, s = BIG, fold = 0.1, yaw = 0, roll = 0, tip = 0.4, glad = 0, shut = 0, wave = 0, face = 0.4 }) {
    one.root.visible = s > 0.02;
    one.root.position.set(x, y, z);
    one.root.scale.setScalar(Math.max(0.02, s));
    one.root.rotation.set(tip, yaw - face * Math.atan2(this.view.position.x + x * this.view.scale.x, 437 - z), roll);
    one.head.rotation.x = -tip * 0.85;
    one.wings[0].rotation.y = -fold;
    one.wings[1].rotation.y = fold;
    one.arm.visible = wave > 0.02;
    one.arm.scale.setScalar(Math.max(0.02, wave));
    one.arm.rotation.z = -0.05 + 0.4 * Math.sin(lessonSeconds() * 10);
    one.happy.visible = glad > 0.5;
    one.eyes.visible = glad <= 0.5;
    one.eyes.scale.y = 1 - 0.9 * shut;
  },

  /**
   * How she is in the air at second `t` of a way: her lean, her beating wings, and how her body goes down a
   * little as they go up. She comes into it from sitting, and goes out of it into sitting, without a jump.
   */
  flown(keys, f, t, beats = t) {
    const own = Math.min(t - keys[0][0], keys[keys.length - 1][0] - t), into = smooth(own / 0.35);
    const lean = into * Math.max(-0.35, Math.min(0.35, -f.going * 0.01));
    return { bob: -8 * into * Math.sin(beats * FLAP * TAU), pose: { fold: lerp(0.5, beat(beats), smooth(own / 0.15)), roll: lean, yaw: -lean * 0.7, tip: lerp(0.4, 0.62, into) } };
  },

  /** In the air at a place of a flight in the set. */
  flies(one, keys, t, s, more = {}) {
    const f = flight(keys, t), { bob, pose } = this.flown(keys, f, t);
    this.setFly(one, { x: f.x, y: f.y + s * bob, z: f.z, s, ...pose, ...more });
  },

  /** The same, but the way is in dots of the picture and `s` is her size there, whatever the view of the set is doing. */
  aloft(one, keys, t, s, { off = 0, ...more } = {}) {
    const f = flight(keys, t), v = this.view, size = v.scale.x, far = (437 - f.z) / 437, { bob, pose } = this.flown(keys, f, t, t + off);
    this.setFly(one, { x: (f.x * far - v.position.x) / size, y: ((f.y + s * bob) * far - v.position.y) / size, z: f.z / size, s: (s * far) / size, face: lerp(0.4, 0.9, smooth((t - keys[0][0]) / 0.4)), ...pose, ...more });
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

  /** Its head moves by [x, y, z], and the rings behind it stretch after it, so its neck never parts. */
  leans(points, move) {
    [[RINGS, 1], [8, 0.72], [7, 0.45], [6, 0.22], [5, 0.08]].forEach(([i, k]) => move.forEach((d, j) => { points[i][j] += d * k; }));
  },

  /** It sits up: the front of it, from ring 5 on, bends up by `how` (0 to 1). */
  rears(points, how) {
    const from = 5, was = points.map((p) => [...p]);
    for (let i = from + 1; i <= RINGS; i += 1) {
      const a = -0.62 * how * ((i - from) / (RINGS - from)) * 1.9, dx = was[i][0] - was[i - 1][0], dy = was[i][1] - was[i - 1][1];
      points[i] = [points[i - 1][0] + dx * Math.cos(a) - dy * Math.sin(a), points[i - 1][1] + dx * Math.sin(a) + dy * Math.cos(a), was[i][2] + 6 * how];
    }
  },

  /** Its two short arms come out and pat its tummy. */
  pats(points, r, now, w) {
    if (w <= 0) return;
    const q = r / 58, shoulder = points[8], belly = points[6];
    [0, 1].forEach((i) => {
      const pat = 0.5 + 0.5 * Math.sin(now * 7 + i * Math.PI);
      const from = [shoulder[0] + (i ? 40 : -30) * q, shoulder[1] + (i ? 4 : -22) * q, shoulder[2] + r * 0.8];
      const to = [belly[0] + (i ? 40 : -22) * q, belly[1] - 2 * q, belly[2] + r * 1.12 + 16 * q * pat];
      this.reach(i, from, from.map((v, j) => lerp(v, to[j], w)), 9 * q * w);
    });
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
    this.glass.opacity = lerp(0.16, 0.38, clamp01(split));
    this.halves.forEach((m) => { m.visible = split > 0; m.rotation.z = m.userData.side * 0.36 * split; m.position.x = m.userData.side * 4 * split; });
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
    this.word(step, t);
    this[STEPS[step - 1]](t, now);
  },

  cue(act, name) { const c = CUES[act][name]; return c[this.lang] ?? c.en; },

  /** The word of a step lands when it is said, in each language at its own time. The words are the lesson's; they are not part of the set. */
  word(step, t) {
    const c = CUES.word[step - 1], when = c ? c[this.lang] ?? c.en : -9;
    [['word', '', 0], ['word', 'b', 0], ['hindi', '', 0.15]].forEach(([kind, more, late]) => {
      document.getElementById(`${kind}${step}${more}`)?.object3D.scale.setScalar(Math.max(0.001, smooth((t - when - late) / 0.35) * (1 + 0.05 * hop(t, when + late + 0.1, 0.5))));
    });
  },

  hello(t, now) {
    this.bites(0);
    this.look(WIDE);
    const x = across(736), y = leafY(x) + sits(BIG), IN = 1.9;
    if (t < IN) { this.aloft(this.fly, [[0, 1330, 150, -40], [0.7, 1060, 330, -40], [1.3, 840, 230, -20], [IN, ...this.spotOf(x, y, 40)]], t, BIG * WIDE.size, { wave: ease(t, 0.5, 0.3) }); return; }
    const word = CUES.word[0][this.lang] ?? 5.1;
    this.setFly(this.fly, { x, y: y + 14 * hop(t, word) + 12 * hop(t, word + 0.7), z: 40, fold: breathe(t - IN + 0.4), roll: 0.04 * Math.sin(now * 1.6), shut: this.blink, wave: during(t, 0, 4.4, 0.3), glad: during(t, 2.2, 3.4, 0.1) + during(t, word, word + 1.4, 0.1) });
  },

  laying(t, now) {
    this.bites(0);
    const ground = leafY(EGG), home = ground + sits(BIG), LAID = this.cue('egg', 'lays'), GO = LAID + 0.35;
    this.shots(t, WIDE, [0.3, 1.4, shot(EGG, ground + 112, 1.28, [700, 345])], [Math.max(3.7, LAID + 0.95), 1.4, EGGNEAR], [8.2, 1.5, EGGMID]);
    const name = CUES.word[1][this.lang] ?? 5.7;
    this.setEgg(this.eggOne, EGG, ground - 3 + 7 * hop(t, name), popUp(t - LAID), 0.05 * Math.sin((t - name) * 9) * during(t, name, name + 1.2), 14);
    this.light(EGG, ground + 40, 84 + 4 * Math.sin(now * 3), 0.9 * during(t, LAID + 0.2, 99, 0.6));
    if (t < 1.1) this.flies(this.fly, [[0, 736, 360 - (leafY(across(736)) + sits(BIG)), 40], [0.45, 700, 360 - home - 40, 0], [1.1, 640, 360 - home, 30]], t, BIG);
    else if (t < GO) {
      // She lowers her tail to the leaf, and it is there that the egg is.
      const dip = during(t, LAID - 0.6, LAID + 0.3, 0.35);
      this.setFly(this.fly, { x: EGG, y: home - 9 * dip, z: 30, fold: lerp(breathe(t - 1.1), 0.75 + 0.1 * Math.sin(t * 20), dip), glad: dip, shut: this.blink, tip: 0.4 - 0.25 * dip });
    } else if (t < GO + 2.2) {
      this.aloft(this.fly, [[GO, ...this.spotOf(EGG, home, 30)], [GO + 0.5, 770, 275, -60], [GO + 1.1, 930, 250, -100], [GO + 1.6, 1200, 170, -100], [GO + 2.2, 1560, 0, -40]], t, lerp(BIG * 1.28, 1.05, ease(t, GO, 0.8)));
    }
  },

  hatch(t, now) {
    this.bites(0);
    const ground = leafY(EGG), cracks = this.cue('hatch', 'cracks'), OPEN = cracks + 0.65, peeps = Math.max(OPEN + 0.15, this.cue('hatch', 'peeps')), comes = this.cue('hatch', 'out'), away = 7.4;
    this.shots(t, EGGMID, [0, 1.3, shot(EGG, ground + 60, 3.0, [810, 318])], [away, 1.6, WHOLELEAF]);
    const shake = during(t, 0.5, OPEN, 0.25) * 0.07 * Math.sin(t * 21);
    // First the crack runs round it; then its top comes off.
    if (t < cracks - 0.1) this.setEgg(this.eggOne, EGG, ground - 3, 1, shake, 14);
    const left = 1 - ease(t, 9.3, 0.8);
    this.broken.visible = t >= cracks - 0.1 && left > 0.01;
    this.broken.position.set(EGG, ground - 3, 14);
    this.broken.scale.setScalar(Math.max(0.01, left));
    this.broken.rotation.z = shake;
    const k = clamp01((t - OPEN) / 0.8);
    this.lid.position.set(64 * k, EGGS.crack * EGGS.high + 84 * k - 116 * k * k, 4);
    this.lid.rotation.z = -2.0 * smooth(k);
    this.crack.visible = t > cracks - 0.1 && k <= 0;
    this.crack.geometry.setDrawRange(0, Math.round(120 * ease(t, cracks - 0.1, 0.6)) * 30);
    this.light(EGG, ground + 42, 84, 0.9 * (1 - ease(t, comes, 1)));
    if (t < OPEN + 0.1) return;
    // It peeps over the edge, looks about, climbs out and down on the leaf; and goes on along it.
    const rise = ease(t, peeps - 0.1, 0.6), long = 116, far = lerp(lerp(lerp(112, 156, rise), 318, ease(t, comes, 2.2)), CRAWL.out.length - 1, ease(t, away - 0.2, 2));
    const walks = during(t, comes, comes + 2.2) + during(t, away - 0.2, away + 1.8), about = during(t, peeps + 0.4, comes + 0.1, 0.2);
    const points = this.onWay(CRAWL.out, far, long, t * 1.3, 3.5 * walks);
    this.setCat(points, 16, { headR: TINY * lerp(0.62, 1, rise), yaw: lerp(-0.25, 0.75 * Math.sin((t - peeps - 0.4) * 5), about), roll: 0.12 * Math.sin(now * 2.4), shut: this.blink, glad: during(t, comes + 2.2, away - 0.2, 0.1), open: 0.6 * during(t, comes + 0.2, comes + 1.0, 0.15), thin: (i) => (points[i][1] < ground + 16 && Math.abs(points[i][0] - EGG) < 16 ? 0 : 1) });
  },

  /** Its head goes to the leaf, bites, chews and draws back: since the bite, in seconds. */
  chew(since) {
    if (since < -0.3 || since > 1) return { dip: 0, open: 0 };
    if (since < 0) return { dip: smooth((since + 0.3) / 0.3), open: smooth((since + 0.3) / 0.2) };
    return { dip: 1 - smooth(since / 0.35), open: 0.5 * Math.abs(Math.sin(since * 11)) * (1 - smooth((since - 0.7) / 0.3)) };
  },

  /** The bite nearest in time, its place on the leaf, and how long since. */
  biting(t, times, first) {
    let i = 0;
    while (i < times.length - 1 && t > times[i + 1] - 0.3) i += 1;
    const [u, v] = BITES[first + i], x = LEAF.from - u * LEAF.long;
    return { count: first + times.filter((at) => t >= at).length, since: t - times[i], x, y: leafY(x) - v * LEAF.wide * 0.6, v };
  },

  eat(t, now) {
    const one = this.cue('eat', 'one'), two = this.cue('eat', 'two'), hungry = this.cue('eat', 'hungry');
    this.shots(t, WHOLELEAF, [0, 1.4, shot(across(462), leafY(across(462)) + 30, 3.15, [735, 322])], [8.5, 1.5, EATMID]);
    const b = this.biting(t, [one, two, two + 1.05, two + 2.1, two + 3.1], 0);
    this.bites(b.count);
    const { dip, open } = this.chew(b.since);
    // It is a little bigger after every bite.
    const k = lerp(b.count - 1, b.count, ease(b.since, 0.2, 0.5)) / SMALL, fed = clamp01(b.count ? k : 0);
    const r = lerp(16, 20, fed), headR = lerp(TINY, 32, fed), long = lerp(116, 146, fed);
    const x = lerp(across(420), across(476), ease(t, one, two + 2.6 - one));
    const points = this.onLeaf(x, long, r);
    const sit = during(t, hungry - 0.5, one - 0.45, 0.45);
    this.rears(points, sit);
    const h = points[RINGS];
    this.leans(points, [(b.x + headR * 0.75 - h[0]) * 0.9 * dip, (b.y + headR * 0.2 - h[1]) * 0.9 * dip + 5 * (1 - dip) * ease(b.since, 0.1, 0.3), b.v * 40 * dip]);
    const licks = during(t, hungry - 0.2, one - 0.5, 0.2) * (0.55 + 0.45 * Math.sin(t * 11));
    this.setCat(points, r, { headR, yaw: -0.3 - 0.55 * dip, roll: 0.06 * Math.sin(now * 2.2) + 0.2 * dip, open: Math.max(open, licks), shut: this.blink, glad: during(t, two + 3.9, 10.4, 0.1) });
    this.pats(points, r * 1.15, now, smooth((sit - 0.3) / 0.7));
    this.falls(b.x + 6, b.y, b.since, 0.5);
  },

  grow(t, now) {
    const grows = ['grows', 'big', 'fat'].map((name) => this.cue('grow', name));
    const b = this.biting(t, [0.7, 1.4, grows[1] + 0.25, grows[2] + 0.45], SMALL);
    this.bites(b.count);
    this.shots(t, EATMID, [grows[0] - 0.5, 2.1, GROWN]);
    const { dip, open } = this.chew(b.since);
    // Three sizes, one at each word: it swells a little past its new size and back.
    let k = 0;
    for (const at of grows) k += (1 / 3) * smooth((t - at) / 0.4) * (1 + 0.22 * Math.sin(clamp01((t - at) / 0.6) * Math.PI));
    const long = lerp(146, 372, k), r = lerp(20, 58, k), headR = lerp(32, 66, k);
    const x = lerp(across(476), across(566), smooth(k));
    const points = this.onLeaf(x, long, r);
    // At the end it sits up, turns to the child, and pats its tummy.
    const sit = ease(t, grows[2] + 1.2, 0.8);
    if (sit > 0) this.rears(points, sit);
    const h = points[RINGS];
    this.leans(points, [(b.x + headR * 0.7 - h[0]) * 0.75 * dip, (b.y + headR * 0.3 - h[1]) * 0.75 * dip, b.v * 30 * dip]);
    const breath = 0.05 * sit * Math.sin(now * 3);
    this.setCat(points, r, { headR, yaw: lerp(-0.2 - 0.4 * dip, -0.12, sit), roll: 0.06 * Math.sin(now * 2) + 0.2 * dip, open: open * (1 - sit), shut: this.blink, glad: during(t, grows[2] + 2, 8.9, 0.1), fat: 0.1 * smooth(k) + breath });
    this.pats(points, r, now, smooth((sit - 0.3) / 0.7));
    this.falls(b.x + 10, b.y, b.since, lerp(0.6, 1.2, k));
  },

  turning(t, now) {
    this.bites(BITES.length);
    const climbs = this.cue('pupa', 'hangs'), wrap = this.cue('pupa', 'wrap'), closed = this.cue('pupa', 'closed'), name = CUES.word[5][this.lang] ?? 5.9;
    this.shots(t, GROWN, [climbs - 0.45, 1.5, PUPANEAR], [Math.max(9.6, name + 2.4), 1.5, PUPAMID]);
    const way = CRAWL.climb, go = smooth(t / climbs) * 0.5 + clamp01(t / climbs) * 0.5;
    const long = lerp(300, 190, ease(t, climbs * 0.3, climbs * 0.7)), r = lerp(52, 42, ease(t, 0, climbs));
    const walk = this.onWay(way, lerp(560, way.length - 2, go), long, t * 1.6, 7 * during(t, 0.1, climbs, 0.3));
    const drop = ease(t, climbs, 0.8), k = clamp01((t - wrap) / (closed - wrap));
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
    if (k < 1) this.setCat(points, lerp(r, 40, drop), { headR: lerp(lerp(62, 50, clamp01(t / climbs)), 40, tuck), long: 26, yaw: lerp(-0.3, 0.1, drop), roll: 0.08 * Math.sin(now * 2), shut: this.blink, glad: ease(t, wrap - 0.3, 0.1), thin: (i) => lerp(1, [0.5, 0.8][i] ?? 1, drop) });
    if (k > 0) this.setPupa({ closed: k, sway: 0.05 * Math.sin((t - closed) * 6) * during(t, closed, closed + 1.6, 0.2) + 0.06 * hop(t, name) });
    this.light(HANG, twigY(HANG) - 128, 180, 0.8 * during(t, name - 0.1, 99, 0.4));
  },

  change(t, now) {
    this.bites(BITES.length);
    const starts = this.cue('change', 'changes'), wings = this.cue('change', 'wings'), clear = ease(t, starts, 1.5), lit = ease(t, wings - 0.1, 0.5);
    this.shots(t, PUPAMID, [0, 1.4, shot(HANG, twigY(HANG) - 128, 1.72, [800, 320])], [8.0, 1.4, PUPANEAR]);
    const stir = during(t, 0.5, 11.4, 0.5), pulse = 0.5 + 0.5 * Math.sin((t - starts) * 4);
    // Dim at first, a light coming and going in it; at "the wings" they light up.
    this.inner.material.emissiveIntensity = lerp(0.02 + 0.1 * pulse, 0.12 + 0.08 * pulse, lit);
    this.inner.material.color.setScalar(lerp(0.32, 0.7, lit));
    this.setPupa({
      clear, inner: 1, size: 1 + 0.012 * Math.sin(now * 3.2),
      sway: stir * (0.03 * Math.sin(now * 2.3) + 0.05 * Math.sin(t * 13) * (during(t, 0.6, 1.5, 0.2) + during(t, wings + 0.6, wings + 1.4, 0.2))),
      wriggle: stir * 0.22 * Math.sin(now * 1.9),
    });
    this.light(HANG, twigY(HANG) - 128, 185 + 14 * pulse, Math.max(clear * lerp(0.5 + 0.3 * pulse, 0.95, lit), 0.8 * (1 - ease(t, 1.2, 1))));
  },

  /** Where she hangs from her empty case. */
  hangs: { x: HANG, y: twigY(HANG) - 158 },

  out(t, now) {
    this.bites(BITES.length);
    const SPLIT = this.cue('out', 'opens'), split = ease(t, SPLIT, 0.7), come = ease(t, Math.max(SPLIT + 0.45, this.cue('out', 'comes')), 2.2), done = this.cue('out', 'comes') + 2.2;
    this.shots(t, PUPANEAR, [0, 1.2, shot(HANG, twigY(HANG) - 145, 1.6, [825, 322])], [8.0, 1.5, OUTMID]);
    this.setPupa({ clear: 1, split: Math.max(split, 0.001), inner: 1 - ease(t, SPLIT + 0.35, 0.4), sway: 0.04 * Math.sin(t * 17) * during(t, 0.1, SPLIT + 0.4, 0.2), z: lerp(12, -16, split) });
    this.light(HANG, twigY(HANG) - 128, 190, 0.9 * (1 - ease(t, 0, 0.9)));
    this.inner.material.emissiveIntensity = 0.14;
    this.inner.material.color.setScalar(0.7);
    creaseWings(this.kit.wing, 1);
    this.creased = 1;
    // She is there in it as the folded wings slip together, small.
    const born = ease(t, SPLIT + 0.35, 0.4);
    if (born <= 0) return;
    // She pushes herself down out of the open end, and climbs up to hang from it. Her small wet wings tremble, and move slowly.
    const pull = 0.12 * Math.sin(t * 7) * during(t, SPLIT + 0.6, done, 0.3);
    this.setFly(this.fly, { x: this.hangs.x, y: this.hangs.y + lerp(26, 0, come) - 34 * Math.sin(Math.PI * come), z: lerp(4, 26, smooth(come * 3)), s: born * lerp(0.7, BIG, smooth(come * 1.25)), fold: lerp(1.1, 0.12 + 0.64 * breathe(t), come), tip: lerp(0, 0.3, come), roll: pull, shut: Math.max(this.blink, 1 - ease(t, done - 0.7, 0.4)), glad: during(t, done + 0.6, 8.6, 0.1) });
  },

  dries(t, now) {
    this.bites(BITES.length);
    const OFF = this.cue('dries', 'off'), open = ease(t, 0.5, OFF - 0.9), crumple = 1 - open;
    if (this.creased !== crumple) { creaseWings(this.kit.wing, crumple); this.creased = crumple; }
    this.shots(t, OUTMID, [OFF - 0.1, 1.8, FAROFF]);
    this.setPupa({ clear: 1, split: 1, inner: 0, z: -16, sway: t > OFF ? 0.07 * Math.sin((t - OFF) * 7) * Math.exp(-(t - OFF)) : 0 });
    if (t < OFF) {
      // Slow pumps, one a second, wider as the wings grow.
      const pump = 0.5 - 0.5 * Math.cos(t * TAU / 1.1);
      this.setFly(this.fly, { ...this.hangs, z: 26, fold: lerp(0.12 + 0.64 * breathe(t), lerp(0, 1.05, pump), ease(t, 0, 0.8)), tip: 0.3 + 0.1 * open, roll: 0.03 * Math.sin(now * 2), shut: this.blink, glad: during(t, OFF - 1.6, OFF - 0.2, 0.1) });
      return;
    }
    const keys = [[OFF, ...this.spotOf(this.hangs.x, this.hangs.y, 26)], [OFF + 0.7, 770, 350, 40], [OFF + 1.5, 830, 385, 20], [OFF + 2.3, 880, 325, 20], [OFF + 3.1, 800, 275, 20], [OFF + 3.9, 690, 310, 20], [OFF + 4.7, 760, 385, 20], [OFF + 5.6, 920, 280, 20], [OFF + 6.8, 1420, -200, 0]];
    if (t < OFF + 6.8) this.aloft(this.fly, keys, t, lerp(BIG * OUTMID.size, 0.9, ease(t, OFF, 1.8)), { glad: during(t, OFF + 1.6, OFF + 5, 0.1) });
  },

  /** The four of them round the ring. */
  cycle(t, now) {
    this.flatten();
    this.look(HOME, 0.3);
    this.plant.visible = false;
    const round = this.cue('cycle', 'round'), lays = this.cue('cycle', 'lays'), end = CUES.word[9][this.lang] ?? 8.3;
    const said = ['egg', 'cat', 'pupa', 'fly'].map((name) => this.cue('cycle', name));
    const grow = ease(t, -0.2, 0.5), there = lays + 0.8, leave = there + 0.7, home = leave + 0.75;
    this.wheel.visible = true;
    this.wheel.scale.setScalar(Math.max(0.01, grow));
    this.sprigs.forEach((leaf, i) => {
      const a = (i / this.sprigs.length) * TAU, out = i % 2 ? 1 : -1;
      leaf.position.set(WHEEL.rx * Math.sin(a), WHEEL.ry * Math.cos(a), 4);
      leaf.rotation.set(0, 0, -a + (out > 0 ? -2.2 : 0.6));
    });
    // The light goes round twice, and each of them lifts as it passes.
    const LAPS = 2, ran = LAPS * lerp(ease(t, round, 3.6), clamp01((t - round) / 3.6), 0.6), runs = during(t, round - 0.1, round + 3.7, 0.15);
    const spots = [0, 1, 2, 3].map((i) => {
      const [x, y] = onWheel(i / 4), away = Math.abs(((ran - i / 4 + 0.5 + LAPS) % 1) - 0.5);
      const pass = runs * smooth(1 - away * 7), cheer = hop(t, end + i * 0.2) + 0.6 * hop(t, end + 1.5);
      const near = during(t, said[i] - 0.12, (said[i + 1] ?? said[i] + 0.95) + 0.02, 0.2), again = i === 0 ? during(t, lays + 0.1, Math.max(home, round) + 0.3, 0.5) : 0;
      return { x: lerp(x, WHEEL.x, (i === 3 ? 0.35 : 0.55) * near + 0.1 * again), y: lerp(y, WHEEL.y, 0.6 * near + 0.95 * again) + 12 * pass + 18 * cheer - (i === 3 ? 25 * near : 0), big: 1 + [1.15, 0.8, 0.6, 0.6][i] * near + 0.25 * again + 0.16 * pass, z: 60 * near, k: popUp(t + 0.3) };
    });
    // Each one's own leaf: it stands on it, or, the pupa, hangs under it.
    const seat = [-34, -26, 66, -66];
    this.seats.forEach((leaf, i) => {
      const { x, y, big, k, z } = spots[i];
      leaf.visible = true;
      leaf.position.set(x + 95 * big, y + seat[i] * big, z - 6);
      leaf.scale.setScalar(Math.max(0.01, big * k));
    });
    const [egg, cat, pupa, fly] = spots;
    this.setEgg(this.eggOne, egg.x - 6, egg.y - 26 * egg.big, 1.12 * egg.big * egg.k, 0.05 * Math.sin(now * 3), 6 + egg.z);
    const r = 25 * cat.big * cat.k, long = 128 * cat.big * cat.k;
    const points = Array.from({ length: RINGS + 1 }, (_, i) => [cat.x - 52 * cat.big + long * (1 - i / RINGS), cat.y - 16 * cat.big + r + 5 * Math.max(0, Math.sin(now * 3 + i * 0.8)), 4 + cat.z]);
    points[RINGS][1] += 10;
    this.setCat(points, r, { headR: 39 * cat.big * cat.k, yaw: -0.1, roll: 0.1 * Math.sin(now * 2), shut: this.blink, glad: during(t, said[1], said[1] + 0.9, 0.1) + during(t, end, end + 3, 0.1) });
    this.setPupa({ x: pupa.x, y: pupa.y + 58 * pupa.big, z: 4 + pupa.z, size: 0.6 * pupa.big * pupa.k, sway: 0.06 * Math.sin(now * 2.2) });

    // The butterfly: at home on her leaf; at "lays eggs again" over to the egg's leaf, and back.
    const s = 0.68, small = 0.5, px = (p) => p + 640, py = (p) => 360 - p;
    const side = [egg.x - 68 * egg.big, egg.y - 26 * egg.big], sit = side[1] + sits(small), rest = fly.y - 63 * fly.big + sits(s) * fly.big;
    if (t < lays || t >= home) this.setFly(this.fly, { x: fly.x, y: rest, z: 12 + fly.z, s: s * fly.big * fly.k, fold: breathe(now), shut: this.blink, glad: during(t, said[3], said[3] + 0.9, 0.1) + during(t, end, end + 3, 0.1) });
    else if (t < there) this.flies(this.fly, [[lays, px(fly.x), py(rest), 12], [lays + 0.4, px((fly.x + side[0]) / 2), py(sit), 60], [there, px(side[0]), py(sit), 90]], t, lerp(s, small, ease(t, lays, 0.8)));
    else if (t < leave) { const dip = hop(t, there, 0.6); this.setFly(this.fly, { x: side[0], y: sit + 26 * ease(t, there + 0.45, 0.35) - 8 * dip, z: 90, s: small, fold: 0.5 + 0.4 * Math.sin(t * 12), glad: 1 }); }
    else this.flies(this.fly, [[leave, px(side[0]), py(sit + 26), 90], [leave + 0.35, px((fly.x + side[0]) / 2), py(sit + 10), 60], [home, px(fly.x), py(rest), 12]], t, lerp(small, s, ease(t, leave, 0.75)));
    this.setEgg(this.eggTwo, side[0], side[1], 0.95 * egg.big * popUp(t - there - 0.35), 0, 12 + egg.z);

    let lit = -1;
    said.forEach((at, i) => { if (t >= at - 0.1) lit = i; });
    if (runs > 0) {
      const [x, y] = onWheel(ran);
      this.light(x, y, 84, runs);
      this.spark.visible = true;
      this.spark.position.set(x, y, 0);
      this.spark.scale.setScalar(13 * runs);
    } else if (lit >= 0 && t < lays) this.light(spots[lit].x, spots[lit].y, 95 * spots[lit].big, during(t, said[lit] - 0.1, (said[lit + 1] ?? said[lit] + 0.95), 0.15));
    else if (t < round) this.light(side[0] + 30, side[1] + 36 * egg.big, 110, during(t, there + 0.4, round, 0.3));
    else this.light(WHEEL.x, WHEEL.y, 330, 0.55 * during(t, end, 99, 0.5));
  },

  flatten() {
    if (this.creased) { creaseWings(this.kit.wing, 0); this.creased = 0; }
  },

  bye(t, now) {
    this.flatten();
    this.bites(0);
    this.look(WIDE, 0.1);
    const s = 0.92, x = across(622), y = leafY(x) + sits(s), IN = 1.7;
    const cheer = (i) => 18 * hop(t, 2.6 + i * 0.25) + 14 * hop(t, 5.0 + i * 0.12) + 14 * hop(t, 6.4 + i * 0.12), glad = during(t, 2.6, 4.4, 0.1) + during(t, 5, 7.6, 0.1);
    this.setEgg(this.eggOne, across(430), leafY(across(430)) - 3 + cheer(0), 1.1, 0.05 * Math.sin(now * 3), 26);
    const points = this.onLeaf(across(836), 134, 26).map((p) => [p[0], p[1] + cheer(2), 20]);
    this.setCat(points, 26, { headR: 41, yaw: -0.05, roll: 0.12 * Math.sin(now * 2.3), shut: this.blink, glad });
    this.setPupa({ x: across(922), y: twigY(across(922)) - 12, size: 0.8, sway: 0.06 * Math.sin(now * 2) + 0.004 * cheer(3) });
    if (t < IN) this.aloft(this.fly, [[0, 1340, 160, -40], [0.6, 1040, 320, -40], [1.1, 800, 240, -20], [IN, ...this.spotOf(x, y, 44)]], t, s * WIDE.size);
    else this.setFly(this.fly, { x, y: y + cheer(1) * 0.7, s, fold: breathe(t - IN + 0.3), z: 44, roll: 0.03 * Math.sin(now * 2), shut: this.blink, glad, wave: during(t, 3.2, 7.8, 0.3) });
    // Three fly in and stay, dancing on the air, clear of the word and of each other.
    const ways = [[1.2, -140, 420, 225, 340], [1.9, 1430, 60, 1095, 150], [2.6, -140, 600, 335, 480]];
    this.friends.forEach((f, i) => {
      const [at, x0, y0, x1, y1] = ways[i];
      if (t <= at) return;
      const w = ease(t, at, 1.6), a = now * 1.5 + i * 2;
      this.aloft(f, [-9, 9].map((k) => [k, lerp(x0, x1, w) + 22 * w * Math.sin(a), lerp(y0, y1, w) + 18 * w * Math.sin(a * 1.6), 0]), 0, [0.44, 0.38, 0.4][i], { off: t + i * 0.11, roll: 0.12 * Math.cos(a), yaw: 0.2 * Math.cos(a) });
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
    for (const one of [this.jade, this.glass, this.film, this.pearl, this.leafy, this.glowMap, this.leafMap, this.smallMap]) seen.add(one);
    seen.forEach((one) => one?.dispose?.());
    this.el.removeObject3D('life');
  },
});

const UP = new THREE.Vector3(0, 1, 0);
