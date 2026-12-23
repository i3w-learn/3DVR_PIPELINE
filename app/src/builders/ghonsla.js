/**
 * "Birds and their nests" as a little play on one plain page
 * (tools/build/birdnests.js): each bird builds its own nest in front of the
 * child, and every line of the voice is acted at its word.
 *
 *   ghonsla     one act of the play: the one place its bird nests in, the bird,
 *               and the nest that grows as it works
 *   nestground  the low stand everything is on, and the pale round of light behind
 *
 * The acts (`act`), in step order:
 *
 *   hello       the child walks along; seven birds fly in and land
 *   nest        a cup nest; the bird settles in it, lifts, and there are eggs
 *   sparrow     a piece of brick wall with a hole: a twig, then straw
 *   crow        a tall tree: sticks, one load after another, into its fork
 *   weaver      a branch: a ring, a ball and a long tube of grass, loop by loop
 *   woodpecker  a trunk: the hole deepens at each tap, and is its home
 *   tailorbird  two leaves drawn together stitch by stitch into a cup
 *   pigeon      the ledge of an old stone building: a few loose twigs
 *   eagle       a cliff top: a nest far bigger than any other
 *   chicks      the eggs crack, chicks come out, the mother feeds them
 *   bye         all seven nests, each bird at home; the child looks, and waves
 *
 * The voice speaks four languages and says its words at different moments in
 * each, so every act has its own small table of moments a language (WORDS),
 * read off the recorded clips. Everything is a plain sum of the step's clock
 * (lesson-seconds.js): every headset shows the same moment, Pause holds it.
 *
 * The birds and the child are ghonsla-birds.js.
 */

import { ball, bump, clamp01, course, DEG, during, limb, makeBird, makeChild, mix, pop, ramp, smooth, solid } from './ghonsla-birds.js';
import { stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';
import { flatMaterial, place, rod } from './terrain.js';

/* -------------------------------------------------------------- the words -- */

/** The second at which each word is said, in each language's clip. */
const WORDS = {
  hello: { en: { hi: 0.5, walk: 1.9, birds: 3.8 }, hi: { hi: 1.1, walk: 3.6, birds: 6.4 }, mr: { hi: 0.4, walk: 2.0, birds: 4.4 }, or: { hi: 0.4, walk: 2.6, birds: 6.0 } },
  nest: { en: { home: 2.2, eggs: 4.1 }, hi: { home: 2.0, eggs: 4.2 }, mr: { home: 2.4, eggs: 4.6 }, or: { home: 2.3, eggs: 5.1 } },
  sparrow: { en: { hole: 2.3, twigs: 4.5 }, hi: { hole: 1.3, twigs: 4.5 }, mr: { hole: 1.3, twigs: 3.9 }, or: { hole: 1.5, twigs: 4.4 } },
  crow: { en: { sticks: 2.3, high: 2.9 }, hi: { sticks: 1.9, high: 1.2 }, mr: { sticks: 1.8, high: 1.2 }, or: { sticks: 1.5, high: 0.9 } },
  weaver: { en: { weaves: 1.3, hangs: 4.0 }, hi: { weaves: 1.0, hangs: 3.3 }, mr: { weaves: 1.1, hangs: 4.1 }, or: { weaves: 0.9, hangs: 3.6 } },
  woodpecker: { en: { pecks: 1.0, taps: [3.12, 3.72, 4.26], home: 4.8 }, hi: { pecks: 1.4, taps: [2.92, 3.42, 3.96], home: 4.5 }, mr: { pecks: 1.4, taps: [4.07, 4.72, 5.32], home: 5.8 }, or: { pecks: 1.1, taps: [2.92, 3.42, 3.95], home: 4.7 } },
  tailorbird: { en: { sews: 1.25 }, hi: { sews: 1.7 }, mr: { sews: 1.7 }, or: { sews: 1.7 } },
  pigeon: { en: { ledge: 2.0 }, hi: { ledge: 1.8 }, mr: { ledge: 1.8 }, or: { ledge: 1.6 } },
  eagle: { en: { big: 1.8, high: 3.15 }, hi: { big: 1.6, high: 0.8 }, mr: { big: 1.9, high: 0.8 }, or: { big: 1.8, high: 0.9 } },
  chicks: { en: { out: 1.2, mother: 2.8, food: 4.1 }, hi: { out: 0.9, mother: 2.7, food: 4.4 }, mr: { out: 1.1, mother: 2.8, food: 4.7 }, or: { out: 1.0, mother: 2.7, food: 4.8 } },
  bye: { en: { work: 0.9, never: 3.1 }, hi: { work: 0.9, never: 2.9 }, mr: { work: 1.2, never: 3.9 }, or: { work: 1.3, never: 4.4 } },
};

/** The language the class is hearing: the folder of the clip that is playing, or the page's own. */
function language() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  const spoken = /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang;
  return WORDS.hello[spoken] ? spoken : 'en';
}

/* ---------------------------------------------------- where everything is -- */

/** The middle of each act's own set, the top of the stand, and how far off it is. */
const CX = 0.6, FLOOR = 0.35, CZ = -2.2;

const TWIG = ['#9a6a41', '#7f5533', '#b28353', '#8c5f3b', '#a3764a'];
const STICK = ['#8a6248', '#6f4c38', '#a37c5c', '#7a5641'];
const STRAW = ['#f0cd6b', '#e3b94f', '#f7dc8c'];
const GRASS = ['#a9bd4c', '#c3c95c', '#8fab3e', '#d3cc6e', '#b5c053'];

/* ------------------------------------------------------------- the makings -- */

/** Parts drawn as one mesh that can be shown one after another: `show(k)` shows the first share `k` of them. */
function grower(parts, options) {
  const ends = [];
  let n = 0;
  for (const p of parts) { n += p.geometry.index ? p.geometry.index.count : p.geometry.getAttribute('position').count; ends.push(n); }
  const mesh = solid(parts, options);
  mesh.show = (k) => {
    const i = Math.round(clamp01(k) * ends.length);
    mesh.visible = i > 0;
    if (i) mesh.geometry.setDrawRange(0, ends[i - 1]);
  };
  mesh.show(0);
  return mesh;
}

/** A stick to carry in a beak: it lies across. (The bird tilts it, so that its near end hangs below the face: see `pose`.) */
function carried(long, thick, color) {
  const g = new THREE.Group();
  const a = [-0.44 * long, -0.02 * long, 0.03], b = [0.44 * long, 0.02 * long, 0.03];
  g.add(solid([limb([a, [0, -0.01, 0.03], b], thick, thick * 0.7, color, { along: 6, sides: 6 }), rod([0.16 * long, 0, 0.04], [0.26 * long, 0.13 * long, 0.05], thick * 0.6, color, 5)]));
  return g;
}
/** A few straws together. */
function straws(long) {
  return solid([-1, 0, 1].map((i) => limb([[-0.42 * long, i * 0.05 - 0.02, 0.02 + i * 0.02], [0, 0.0, 0.02], [0.42 * long, i * 0.05 - 0.02, 0.02 - i * 0.02]], 0.012, 0.008, STRAW[i + 1], { along: 6, sides: 5 })));
}

/** A round cup of twigs: `R` across its half, `H` high. Its group's place is the middle of its foot. */
function cup({ R, H, n = 150, colours = TWIG, thick = 0.014, seed = 5, rough = 0.1, lining = STRAW }) {
  const random = seeded(seed);
  const parts = [];
  for (let i = 0; i < n; i += 1) {
    const k = i / n, y = H * (0.06 + k * 0.94);
    const r = R * (0.56 + 0.44 * Math.sqrt(k)) * (0.93 + random() * 0.1);
    const a = i * 2.39996 + random() * 0.4;
    const half = R * (0.34 + random() * 0.26);
    const lift = (random() - 0.5) * rough * 2.2, outer = (random() - 0.35) * rough;
    const c = [Math.cos(a) * r, y, Math.sin(a) * r], d = [-Math.sin(a), Math.cos(a)];
    const pull = 0.86;
    parts.push(limb([
      [c[0] * pull - d[0] * half, y - lift, c[2] * pull - d[1] * half],
      [c[0] * (1.02 + outer * 0.3), y + (random() - 0.5) * 0.03, c[2] * (1.02 + outer * 0.3)],
      [c[0] * pull + d[0] * half, y + lift, c[2] * pull + d[1] * half],
    ], thick * (0.8 + random() * 0.5), thick * 0.6, colours[Math.floor(random() * colours.length)], { along: 5, sides: 5 }));
  }
  const g = new THREE.Group();
  const twigs = grower(parts);
  const dark = new THREE.Color(colours[1]).multiplyScalar(0.62);
  const hollow = [[0.001, 0.1], [0.45, 0.12], [0.72, 0.36], [0.87, 0.72], [0.94, 0.95]].map(([r, y]) => new THREE.Vector2(r * R, y * H));
  const skin = [[0.001, 0.02], [0.5, 0.03], [0.72, 0.2], [0.88, 0.55], [0.94, 0.95]].map(([r, y]) => new THREE.Vector2(r * R, y * H));
  const bowl = solid([
    { geometry: new THREE.LatheGeometry(hollow, 32), color: new THREE.Color(colours[2]).multiplyScalar(0.8) },
    { geometry: new THREE.LatheGeometry(skin, 32), color: dark },
  ]);
  const soft = lining ? solid(Array.from({ length: 26 }, (_, i) => {
    const a = i * 2.39996, r = R * (0.25 + 0.5 * ((i * 7) % 26) / 26), y = H * (0.2 + 0.45 * (r / R) ** 2);
    return rod([Math.cos(a) * r - Math.sin(a) * R * 0.22, y, Math.sin(a) * r + Math.cos(a) * R * 0.22], [Math.cos(a) * r + Math.sin(a) * R * 0.22, y + 0.02, Math.sin(a) * r - Math.cos(a) * R * 0.22], thick * 0.55, lining[i % lining.length], 4);
  })) : null;
  g.add(bowl, twigs);
  if (soft) g.add(soft);
  return {
    g,
    show(k) {
      twigs.show(k);
      bowl.visible = k > 0.08;
      const wide = 0.56 + 0.44 * Math.sqrt(clamp01(k));
      bowl.scale.set(wide, Math.max(0.05, k * (0.7 + 0.27 * k)), wide);
      if (soft) soft.visible = k > 0.9;
    },
  };
}

/** A heap of twigs lying on the ground, `n` of them; `show(k)` leaves the share `k`. */
function heap({ n, long, thick, colours, seed = 3, spread = 0.16 }) {
  const random = seeded(seed), parts = [];
  for (let i = 0; i < n; i += 1) {
    const a = random() * Math.PI, y = thick + (i / n) * thick * 7, x = (random() - 0.5) * spread, z = (random() - 0.5) * spread;
    const d = [Math.cos(a) * long / 2, Math.sin(a) * long / 2 * 0.7];
    parts.push(limb([[x - d[0], y, z - d[1]], [x, y + thick * 0.8, z], [x + d[0], y + random() * thick * 2, z + d[1]]], thick, thick * 0.6, colours[i % colours.length], { along: 4, sides: 6 }));
  }
  return grower(parts);
}

/** An egg, long way up, `tall` high; its place is its middle. */
const eggPart = (tall, x, y, z, more = {}) => ({ geometry: ball(tall / 2, 20, 16), matrix: place(x, y, z, { sx: 0.78, sz: 0.78, ...more }), color: '#eaf4f2', shade: [0.88, 1.04] });
const specks = (tall, x, y, z, seed) => {
  const random = seeded(seed);
  return Array.from({ length: 12 }, () => {
    const a = random() * Math.PI * 2, e = (random() - 0.35) * 2.2, r = tall / 2;
    return { geometry: ball(tall * 0.032, 6, 5), matrix: place(x + Math.cos(a) * Math.cos(e) * r * 0.78, y + Math.sin(e) * r, z + Math.sin(a) * Math.cos(e) * r * 0.78), color: '#b9906b' };
  });
};

/** Bits that fly from a blow: each goes out, up and down again. `burst(i, u, x, y, z, side)`. */
function chips(count, color) {
  const all = Array.from({ length: count }, (_, i) => {
    const m = solid([{ geometry: new THREE.BoxGeometry(0.075, 0.026, 0.018), color: color[i % color.length] }], { cast: false });
    m.visible = false;
    return m;
  });
  return {
    all,
    /** The bits of blow `n` (`each` of them), `since` seconds after it, from a place. */
    fly(n, each, since, from, side = -1) {
      for (let j = 0; j < each; j += 1) {
        const m = all[(n * each + j) % all.length], u = since / 1.05;
        if (u <= 0 || u >= 1) continue;
        const v = 0.35 + ((j * 37 + n * 11) % 10) / 14, out = side * (0.12 + ((j * 53 + n * 29) % 10) / 13);
        m.visible = true;
        m.position.set(from[0] + out * u * 1.1, from[1] + v * u - 1.5 * u * u, from[2] + 0.12 + 0.3 * u);
        m.rotation.set(u * 9 + j, u * 7, j * 2 + u * 11);
        m.scale.setScalar(1 - smooth((u - 0.75) / 0.25));
      }
    },
    clear() { for (const m of all) m.visible = false; },
  };
}

/** Rounded leaves in a clump. */
const clump = (x, y, z, r, color, sy = 0.78) => ({ geometry: new THREE.IcosahedronGeometry(r, 3), matrix: place(x, y, z, { sy }), color, shade: [0.76, 1.12], lumpy: 0.05 });
const leafPart = (x, y, z, long, wide, { rx = 0, ry = 0, rz = 0 } = {}, color = '#7cc04f') => ({ geometry: ball(1, 12, 8), matrix: place(x, y, z, { rx, ry, rz, sx: long / 2, sy: wide / 2, sz: 0.012 }), color, shade: [0.88, 1.08] });

/** A picture painted on a canvas, to be laid over a wall `metres` wide and high. */
function painted(px, paint, metres) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = px;
  paint(canvas.getContext('2d'), px);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1 / metres, 1 / metres);
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0 });
}
const round = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fill(); };
/** Courses of bricks or blocks, each its own shade, soft at the corners. */
function courses(c, px, { rows, cols, mortar, shades, gap, seed }) {
  const random = seeded(seed);
  c.fillStyle = mortar; c.fillRect(0, 0, px, px);
  const h = px / rows, w = px / cols;
  for (let r = 0; r < rows; r += 1) {
    const shift = r % 2 ? -w / 2 : 0;
    for (let i = 0; i <= cols; i += 1) {
      c.fillStyle = shades[(i === cols && shift ? 0 : i) * 3 % shades.length === 0 ? r % shades.length : (r * 5 + (i % cols) * 3) % shades.length];
      round(c, i * w + shift + gap / 2, r * h + gap / 2, w - gap, h - gap, gap * 1.1);
    }
  }
  for (let i = 0; i < 260; i += 1) { c.fillStyle = `rgba(255,255,255,${random() * 0.07})`; c.beginPath(); c.arc(random() * px, random() * px, 2 + random() * 9, 0, 7); c.fill(); }
}
const thing = (geometry, material, take = true) => { const m = new THREE.Mesh(geometry, material); m.userData.receiveShadow = take; return m; };

/* ================================================================== acts */

const ACTS = {};

/** What a bird does when it is home on the last page: it looks at the child, and hops when its turn comes. */
const atHome = (now, hop, more) => ({ happy: hop > 0.15 ? 1 : 0, hop: hop * 0.16, flutter: hop, jaw: hop * 0.6, ...more });

/* 2 and 10. The cup nest on a stump. */
const NEST = { x: CX, y: 0.78, z: CZ, R: 0.62, H: 0.4, tilt: 0.32 };
function cupOnStump(g) {
  const stump = solid([
    { geometry: new THREE.CylinderGeometry(0.33, 0.42, 0.46, 26), matrix: place(NEST.x, FLOOR + 0.23, NEST.z), color: '#a97c56', shade: [0.8, 1.05] },
    { geometry: new THREE.CylinderGeometry(0.31, 0.31, 0.02, 26), matrix: place(NEST.x, FLOOR + 0.462, NEST.z), color: '#e7c795' },
    ...[0.4, 1.5, 2.6, 4.1, 5.3].map((a) => ({ geometry: ball(1, 10, 8), matrix: place(NEST.x + Math.cos(a) * 0.4, FLOOR + 0.03, NEST.z + Math.sin(a) * 0.4, { ry: -a, sx: 0.17, sy: 0.07, sz: 0.09 }), color: '#a0744f' })),
  ], { take: true });
  const nest = cup({ R: NEST.R, H: NEST.H, n: 210, thick: 0.017, seed: 8 });
  nest.g.position.set(NEST.x, NEST.y, NEST.z);
  nest.g.rotation.x = NEST.tilt;
  g.add(stump, nest.g);
  return nest;
}
const EGGS = [[-0.25, 0.0], [0.25, 0.0], [0, 0.1]];

ACTS.nest = (g) => {
  const nest = cupOnStump(g);
  EGGS.forEach(([x, z], i) => nest.g.add(solid([eggPart(0.29, x, 0.31, z, { rz: x * -0.6 }), ...specks(0.29, x, 0.31, z, i + 4)])));
  const eggs = nest.g.children.slice(-3);
  const bird = makeBird('sparrow', 0.78, 2);
  g.add(bird.root);
  const inside = [NEST.x, 1.02, NEST.z - 0.04], rim = [NEST.x + 0.72, 1.14, NEST.z - 0.02];
  return (t, w) => {
    nest.show(ramp(t, 0.05, 1.1));
    const go = course({ at: [NEST.x + 2.4, 2.3, CZ], yaw: -60 }, [
      { t: w.home - 0.75, at: inside, yaw: 14, long: 1.0, arc: 0.1 },
      { t: w.eggs - 0.55, at: rim, yaw: -42, long: 0.7, arc: 0.3 },
      { t: w.eggs + 2.3, at: inside, yaw: 14, long: 0.7, arc: 0.3 },
    ]);
    const p = go(t);
    const sat = Math.max(during(t, w.home + 0.3, w.eggs - 0.55, 0.25), ramp(t, w.eggs + 3.0, w.eggs + 3.3));
    const looking = during(t, w.eggs + 0.2, w.eggs + 2.2, 0.25);
    bird.pose(t, { ...p, sit: sat, scale: t < w.home - 0.75 ? 0 : 1, nod: looking * 26, bow: looking * 14, happy: sat > 0.9 && t % 2.2 > 0.9 ? 1 : 0 });
    eggs.forEach((e, i) => { e.visible = t > w.eggs - 0.6; e.rotation.z = bump(t, w.eggs + 0.6 + i * 0.35, 0.5) * 0.08; });
  };
};

/* 3. The sparrow and the hole in the wall. */
ACTS.sparrow = (g) => {
  const x0 = CX - 0.76, x1 = CX + 0.66, top = 2.12, hole = { x: CX - 0.05, y: 1.42, r: 0.385 }, front = -2.3;
  const shape = new THREE.Shape();
  shape.moveTo(x0, FLOOR);
  shape.lineTo(x1, FLOOR);
  for (const [x, y] of [[x1, 1.72], [x1 - 0.16, 1.72], [x1 - 0.16, 1.92], [x1 - 0.42, 1.92], [x1 - 0.42, top], [x0 + 0.3, top], [x0 + 0.3, top - 0.13], [x0, top - 0.13]]) shape.lineTo(x, y);
  shape.closePath();
  const gap = new THREE.Path();
  // A hole where bricks have fallen out: round, a little uneven.
  for (let i = 0; i <= 40; i += 1) {
    const a = (i / 40) * Math.PI * 2, r = hole.r * (1 + 0.035 * Math.sin(a * 5 + 1) + 0.025 * Math.sin(a * 3));
    gap[i ? 'lineTo' : 'moveTo'](hole.x + Math.cos(a) * r, hole.y + Math.sin(a) * r * 0.98);
  }
  shape.holes.push(gap);
  const bricks = painted(1024, (c, px) => courses(c, px, { rows: 8, cols: 4, mortar: '#f0dcc4', shades: ['#d98a62', '#cf7b55', '#e09a72', '#c9714e', '#d58259'], gap: 15, seed: 4 }), 1.08);
  const side = new THREE.MeshStandardMaterial({ color: '#b9684a', roughness: 0.95 });
  const wall = thing(new THREE.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.014, bevelSegments: 2, curveSegments: 20 }), [bricks, side]);
  wall.position.z = front - 0.24;
  const dark = solid([
    { geometry: new THREE.CylinderGeometry(hole.r * 1.12, hole.r * 1.12, 0.62, 28, 1, true), matrix: place(hole.x, hole.y, front - 0.52, { rx: 90 * DEG }), color: '#6a3f2e' },
    { geometry: new THREE.CircleGeometry(hole.r * 1.12, 28), matrix: place(hole.x, hole.y, front - 0.82), color: '#4e2e24' },
  ], { cast: false });
  const nest = cup({ R: 0.36, H: 0.25, n: 120, thick: 0.013, seed: 12, rough: 0.16, colours: [...TWIG, '#e3b94f', '#f0cd6b'], lining: null });
  nest.g.position.set(hole.x, hole.y - 0.45, front - 0.04);
  nest.g.scale.z = 0.72;
  // Loose straws that hang over the edge of the hole: they come with the straw.
  const loose = grower([[-0.24, -0.2], [-0.1, -0.3], [0.05, -0.26], [0.17, -0.32], [0.27, -0.18], [-0.17, -0.34]].map(([x, y], i) => limb([[hole.x + x * 0.8, hole.y - 0.22, front], [hole.x + x, hole.y - 0.27, front + 0.1], [hole.x + x * 1.12, hole.y + y - 0.16, front + 0.07]], 0.011, 0.007, STRAW[i % 3], { along: 6, sides: 5 })));
  const pile = { x: CX + 1.0, z: -2.16 };
  const twigs = heap({ n: 8, long: 0.42, thick: 0.017, colours: TWIG }), hay = heap({ n: 14, long: 0.4, thick: 0.011, colours: STRAW, seed: 9 });
  twigs.position.set(pile.x - 0.06, FLOOR, pile.z - 0.06);
  // Small enough to lie wholly on the stand.
  twigs.scale.setScalar(0.7);
  hay.scale.setScalar(0.7);
  hay.position.set(pile.x + 0.06, FLOOR, pile.z + 0.08);
  const bird = makeBird('sparrow', 0.86, 3);
  bird.give('twig', carried(0.62, 0.02, '#8a5c38'));
  bird.give('straw', straws(0.6));
  g.add(wall, dark, nest.g, loose, twigs, hay, bird.root);
  const inside = [hole.x, hole.y - 0.63, front - 0.31], ground = [CX + 0.54, FLOOR, -2.04];
  const tick = (t, w) => {
    const T = w.twigs;
    const p = course({ at: [CX - 0.42, FLOOR, -1.72], yaw: 30 }, [
      { t: w.hole - 0.8, at: inside, yaw: 6, long: 0.95, arc: 0.1, tuck: true },
      { t: T - 1.0, at: ground, yaw: 66, long: 0.85, arc: 0.12 },
      { t: T + 0.5, at: inside, yaw: 6, long: 1.05, arc: 0.12, tuck: true },
      { t: T + 2.75, at: ground, yaw: 66, long: 0.9, arc: 0.12 },
      { t: T + 4.2, at: inside, yaw: 6, long: 1.05, arc: 0.12, tuck: true },
    ])(t);
    const one = T + 2.0, two = T + 5.7;
    const bend = Math.max(during(t, T - 0.15, T + 0.3, 0.16), during(t, T + 3.7, T + 4.1, 0.16));
    const lay = Math.max(during(t, one - 0.35, one + 0.15, 0.15), during(t, two - 0.35, two + 0.15, 0.15));
    const chirps = [T + 6.6, T + 7.05, T + 8.1, T + 8.55].reduce((m, at) => Math.max(m, bump(t, at, 0.32)), 0);
    const hello = bump(t, 0.35, 0.4) + bump(t, 0.75, 0.4);
    bird.hold(t > T + 0.08 && t < one ? 'twig' : t > T + 3.9 && t < two ? 'straw' : null);
    bird.pose(t, { ...p, bow: bend * 58, nod: bend * 20 + lay * 24 - chirps * 10, jaw: chirps, hop: hello * 0.09, stretch: p.z < front - 0.2 ? 0.14 : 0, tip: during(t, w.hole + 0.4, T - 1.1, 0.3) * 10, happy: t > T + 9.0 || during(t, T + 6.1, T + 6.5, 0.05) ? 1 : 0 });
    nest.show(0.55 * ramp(t, one - 0.1, one + 0.45) + 0.45 * ramp(t, two - 0.1, two + 0.45));
    loose.show(ramp(t, two, two + 0.5));
    twigs.show(t > T + 0.08 ? 0.75 : 1);
    hay.show(t > T + 3.9 ? 0.6 : 1);
  };
  tick.calls = (w) => w.twigs + 6.6;
  tick.home = (t, hop) => { nest.show(1); loose.show(1); twigs.visible = false; hay.visible = false; bird.hold(null); bird.pose(t, atHome(t, hop, { x: inside[0], y: inside[1], z: inside[2], yaw: 4, stretch: 0.14 })); };
  return tick;
};

/* 4. The crow and the tall tree. */
ACTS.crow = (g) => {
  const x = CX + 0.02, z = -2.34, fork = 1.5;
  const bark = '#a9825f';
  const tree = solid([
    { ...limb([[x + 0.02, FLOOR - 0.02, z], [x - 0.03, 0.9, z], [x, fork - 0.04, z]], 0.17, 0.115, bark, { along: 12, sides: 14, shade: [0.86, 1.06] }) },
    ...[0.5, 1.7, 2.9, 4.2, 5.4].map((a) => limb([[x, FLOOR + 0.13, z], [x + Math.cos(a) * 0.19, FLOOR + 0.03, z + Math.sin(a) * 0.17], [x + Math.cos(a) * 0.32, FLOOR - 0.01, z + Math.sin(a) * 0.28]], 0.075, 0.025, bark, { along: 6, sides: 8 })),
    limb([[x, fork - 0.1, z], [x - 0.3, fork + 0.12, z], [x - 0.56, fork + 0.42, z - 0.04], [x - 0.64, fork + 0.74, z - 0.06]], 0.095, 0.03, bark, { along: 12, sides: 10 }),
    limb([[x, fork - 0.1, z], [x + 0.32, fork + 0.12, z], [x + 0.6, fork + 0.4, z - 0.04], [x + 0.7, fork + 0.76, z - 0.06]], 0.095, 0.03, bark, { along: 12, sides: 10 }),
    limb([[x, fork - 0.12, z], [x + 0.03, fork + 0.05, z + 0.16], [x + 0.1, fork + 0.1, z + 0.3]], 0.07, 0.03, bark, { along: 8, sides: 8 }),
    limb([[x - 0.02, 1.02, z], [x - 0.24, 1.12, z + 0.02], [x - 0.4, 1.24, z + 0.02]], 0.045, 0.018, bark, { along: 8, sides: 8 }),
    limb([[x + 0.01, 0.86, z], [x + 0.22, 0.98, z], [x + 0.36, 1.06, z]], 0.04, 0.016, bark, { along: 8, sides: 8 }),
    clump(x - 0.68, fork + 0.76, z - 0.1, 0.24, '#7dbd57'), clump(x - 0.52, fork + 0.92, z - 0.16, 0.19, '#93cc66'), clump(x - 0.8, fork + 0.56, z - 0.08, 0.16, '#6fb04c'),
    clump(x + 0.74, fork + 0.78, z - 0.1, 0.25, '#7dbd57'), clump(x + 0.58, fork + 0.95, z - 0.16, 0.19, '#93cc66'), clump(x + 0.9, fork + 0.56, z - 0.08, 0.17, '#6fb04c'),
    clump(x - 0.45, 1.3, z, 0.13, '#86c45d'), clump(x + 0.42, 1.1, z, 0.12, '#86c45d'),
  ], { take: true });
  const nest = cup({ R: 0.5, H: 0.34, n: 96, thick: 0.02, seed: 21, rough: 0.24, colours: STICK, lining: null });
  nest.g.position.set(x, fork + 0.06, z + 0.04);
  const pile = { x: x + 1.02, z: -1.9 };
  const sticks = heap({ n: 14, long: 0.56, thick: 0.026, colours: STICK, seed: 14, spread: 0.2 });
  sticks.position.set(pile.x - 0.04, FLOOR, pile.z);
  sticks.scale.setScalar(0.85);
  const bird = makeBird('crow', 0.88, 1);
  bird.give('stick', carried(0.8, 0.026, '#8a6248'));
  g.add(tree, nest.g, sticks, bird.root);
  const up = [x, fork + 0.14, z + 0.02], down = [x + 0.52, FLOOR, -1.98];
  const LOADS = 4, EACH = 2.55;
  const tick = (t, w) => {
    const S = w.sticks, moves = [], picks = [], lays = [];
    for (let i = 0; i < LOADS; i += 1) {
      const at = S + i * EACH;
      if (i) moves.push({ t: at - 0.95, at: down, yaw: 62, long: 0.75, arc: 0.1 });
      picks.push(at + 0.05);
      moves.push({ t: at + 0.3, at: up, yaw: i % 2 ? -58 : 58, long: 0.85, arc: 0.25 });
      lays.push(at + 1.3);
    }
    const p = course({ at: down, yaw: 32 }, moves)(t);
    let bend = 0, lay = 0, load = 0, has = false;
    picks.forEach((at, i) => {
      bend = Math.max(bend, during(t, at - 0.2, at + 0.2, 0.16));
      lay = Math.max(lay, during(t, lays[i] - 0.15, lays[i] + 0.2, 0.14));
      load += ramp(t, lays[i], lays[i] + 0.35);
      if (t > at && t < lays[i]) has = true;
    });
    const done = lays[LOADS - 1] + 0.7, facing = ramp(t, done - 0.35, done);
    const caw = [done + 0.6, done + 1.25, done + 2.4, done + 3.05].reduce((m, at) => Math.max(m, bump(t, at, 0.5)), 0);
    bird.hold(has ? 'stick' : null);
    const y = p.y + ramp(t, lays[0], done) * 0.17 * (p.y > 1.2 ? 1 : 0);
    // It turns its beak to the pile to pick; where it says "high up" before "sticks", it looks up first.
    bird.pose(t, { ...p, y, yaw: t < S + 0.3 ? mix(32, 62, ramp(t, S - 0.55, S - 0.2)) : mix(p.yaw, -36, facing), bow: bend * 55 + lay * 26 - caw * 9, nod: bend * 18 + lay * 14 - caw * 20 - (w.high < S ? during(t, w.high - 0.2, S - 0.4, 0.2) * 30 : 0), jaw: caw, sit: ramp(t, done, done + 0.3) * 0.4, wings: caw * 0.45, hop: bump(t, 0.3, 0.4) * 0.09, happy: t > done + 3.6 || during(t, done, done + 0.5, 0.05) ? 1 : 0 });
    nest.show(load / LOADS);
    sticks.show(1 - 0.2 * picks.filter((at) => t > at).length);
  };
  tick.calls = (w) => w.sticks + (LOADS - 1) * EACH + 2.6;
  tick.home = (t, hop) => { nest.show(1); sticks.visible = false; bird.hold(null); bird.pose(t, atHome(t, hop, { x: up[0], y: up[1] + 0.17, z: up[2], yaw: -34, sit: 0.4 * (1 - Math.min(1, hop * 4)) })); };
  return tick;
};

/* 5. The weaver bird's long nest. */
ACTS.weaver = (g) => {
  const tie = [CX, 2.33, CZ + 0.02];
  const branch = solid([
    limb([[CX + 1.35, 2.56, CZ - 0.12], [CX + 0.7, 2.44, CZ], [CX, 2.37, CZ + 0.02], [CX - 0.5, 2.41, CZ], [CX - 0.8, 2.36, CZ]], 0.07, 0.024, '#a9825f', { along: 20, sides: 10 }),
    limb([[CX + 0.62, 2.43, CZ], [CX + 0.86, 2.3, CZ + 0.06], [CX + 1.05, 2.24, CZ + 0.08]], 0.03, 0.012, '#a9825f', { along: 8, sides: 8 }),
    limb([[CX - 0.38, 2.4, CZ], [CX - 0.56, 2.52, CZ], [CX - 0.7, 2.6, CZ]], 0.026, 0.01, '#a9825f', { along: 8, sides: 8 }),
    ...[[1.08, 2.2, -0.5], [1.2, 2.3, 0.3], [0.94, 2.36, 0.7], [-0.74, 2.65, 0.7], [-0.62, 2.67, 1.6], [-0.88, 2.34, -0.2], [-0.82, 2.46, 0.7], [0.5, 2.55, 1.1], [1.02, 2.62, 0.9], [0.28, 2.49, 2.1]].map(([dx, y, rz], i) => leafPart(CX + dx, y, CZ + 0.05, 0.24, 0.1, { rz }, i % 2 ? '#8ccb5e' : '#76b84c')),
  ]);
  const swing = new THREE.Group();
  swing.position.set(...tie);
  g.add(branch, swing);
  // The nest's outline, from the knot down: [below the branch, half width].
  const OUT = [[0.14, 0.05], [0.24, 0.13], [0.36, 0.27], [0.5, 0.37], [0.66, 0.41], [0.8, 0.39], [0.92, 0.32], [1.02, 0.255], [1.14, 0.225], [1.26, 0.22], [1.38, 0.225], [1.48, 0.245], [1.54, 0.265]];
  const wideAt = (d) => { for (let i = 1; i < OUT.length; i += 1) if (d <= OUT[i][0]) { const [a, r] = OUT[i - 1], [b, s] = OUT[i]; return mix(r, s, smooth((d - a) / (b - a)) * 0.5 + 0.5 * (d - a) / (b - a)); } return OUT[OUT.length - 1][1]; };
  const random = seeded(17);
  // The knot, and the first ring, drawn a piece at a time.
  const ringR = 0.31, ringY = -0.62;
  const start = [];
  for (let i = 0; i < 5; i += 1) start.push({ geometry: new THREE.TorusGeometry(0.075 + i * 0.004, 0.018, 6, 14), matrix: place((i - 2) * 0.026, 0.03, 0, { ry: 90 * DEG, rx: 0.1 * i }), color: GRASS[i % 5] });
  start.push(rod([0, 0, 0], [0, ringY + ringR, 0], 0.03, GRASS[2], 8), rod([0.03, 0, 0.01], [-0.02, ringY + ringR, 0.02], 0.016, GRASS[3], 6));
  for (let i = 0; i < 26; i += 1) {
    const a = 90 * DEG + (i / 26) * Math.PI * 2, b = a + Math.PI * 2 / 24;
    start.push(rod([Math.cos(a) * ringR, ringY + Math.sin(a) * ringR, 0], [Math.cos(b) * ringR, ringY + Math.sin(b) * ringR, 0], 0.036, GRASS[i % 5], 7));
  }
  const ring = grower(start);
  // Loop upon loop of grass, a dark lining behind each, a few blades woven across and some ends left loose.
  const loops = [], LOOPS = 47, first = 0.15, last = 1.54;
  const depth = (i) => mix(first, last, i / (LOOPS - 1));
  for (let i = 0; i < LOOPS; i += 1) {
    const d = depth(i), r = wideAt(d), e = Math.min(last, depth(i + 1));
    const points = [], phase = random() * 6, lean = (random() - 0.5) * 0.05;
    for (let j = 0; j < 14; j += 1) { const a = (j / 14) * Math.PI * 2; const rr = r * (1 + 0.02 * Math.sin(a * 3 + phase)); points.push(new THREE.Vector3(Math.cos(a) * rr, -d + Math.sin(a + phase) * lean, Math.sin(a) * rr)); }
    loops.push({ geometry: new THREE.CylinderGeometry(r * 0.97, wideAt(e) * 0.97, e - d + 0.012, 20, 1, true), matrix: place(0, -(d + e) / 2, 0), color: '#6f7f31' });
    loops.push({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), 24, 0.021, 5, true), color: GRASS[Math.floor(random() * 5)], shade: [0.9, 1.08] });
    for (let j = 0; j < 3; j += 1) {
      const a = random() * Math.PI * 2, b = a + 0.3 + random() * 0.35, f = Math.min(last, d + 0.09), s = wideAt(f) + 0.022, q = r + 0.022;
      loops.push(rod([Math.cos(a) * q, -d, Math.sin(a) * q], [Math.cos(b) * s, -f, Math.sin(b) * s], 0.009, GRASS[Math.floor(random() * 5)], 4));
    }
    if (i % 3 === 1) { const a = random() * Math.PI * 2, q = r + 0.01; loops.push(rod([Math.cos(a) * q, -d, Math.sin(a) * q], [Math.cos(a + 0.2) * (q + 0.1), -d - 0.06, Math.sin(a + 0.2) * (q + 0.1)], 0.007, GRASS[3], 4)); }
  }
  const woven = grower(loops);
  swing.add(ring, woven);
  const bird = makeBird('weaver', 0.74, 4);
  const blade = new THREE.Group();
  blade.add(solid([limb([[0, 0, 0], [0.12, 0.08, 0.12], [0.3, -0.1, 0.22], [0.4, -0.42, 0.2]], 0.016, 0.006, '#86b13a', { along: 12, sides: 5 }), limb([[0, 0, 0], [-0.1, 0.05, 0.05], [-0.24, -0.06, 0.04]], 0.014, 0.006, '#9cc04a', { along: 8, sides: 5 })]));
  bird.give('blade', blade);
  swing.add(bird.root);
  const BALL = 0.56; // the share of the loops that make the ball
  const tick = (t, w) => {
    const W = w.weaves, H = w.hangs, mid = mix(W, H, 0.42);
    const tube = H + 1.9, done = tube + 3.9;
    const loop = BALL * clamp01((t - mid) / (H + 0.1 - mid)) + (1 - BALL) * clamp01((t - tube) / (done - tube));
    ring.show(0.16 + 0.84 * clamp01((t - W + 0.1) / (mid - W)));
    woven.show(loop);
    // It sways whenever it is said, or shown, to hang; a little always.
    const sway = Math.max(during(t, H, H + 2.0, 0.35), during(t, done + 0.1, done + 1.6, 0.35) * 0.8);
    swing.rotation.z = (sway * 0.13 * Math.sin((t - H) * 4.2) + 0.012 * Math.sin(t * 1.7));
    // Where the work is: the end of the grass, on the bird's side.
    const edge = loop > 0 ? depth(loop * (LOOPS - 1)) : mix(0.4, 0.75, clamp01((t - W) / (mid - W)));
    const r = loop > 0 ? wideAt(edge) : 0.3;
    const working = t > W - 0.1 && t < done && !(t > H + 0.15 && t < tube);
    const pull = Math.sin((t - W) * 6.2);
    const clingAt = [r + 0.25, -Math.max(0.62, edge) - 0.42, 0.16];
    const go = done + 1.7;
    let p;
    if (t < W - 0.05) {
      p = course({ at: [1.9, 0.25, 0.3], yaw: -60 }, [{ t: W - 1.25, at: clingAt, yaw: -72, long: 1.15, arc: 0.05 }])(t);
    } else if (t < go) {
      p = { x: clingAt[0] + (working ? pull * 0.035 : 0), y: clingAt[1], z: clingAt[2], yaw: -72, fly: 0 };
    } else {
      p = course({ at: clingAt, yaw: -72 }, [
        { t: go, at: [0.1, -2.02, 0.46], yaw: 0, long: 0.8, arc: -0.1 },
      ])(t);
      p.fly = Math.max(p.fly, during(t, go + 0.05, go + 1.3, 0.12));
    }
    let more = { turn: t < go ? 48 * Math.max(during(t, H + 0.15, tube - 0.1, 0.3), during(t, done + 0.1, go, 0.3)) : 0, cling: t < go ? 0.75 : 0, pitch: t < go && t > W - 0.05 ? -16 : 0, nod: working ? 8 + pull * 22 : 0, jaw: 0, happy: 0 };
    const enter = go + 0.8, inside = enter + 0.75, peep = inside + 0.5;
    if (t >= enter && t < inside) {
      // Up into the tube from below, beak first.
      const k = smooth((t - enter) / (inside - enter));
      p = { x: mix(0.1, 0, k), y: mix(-2.02, -1.3, k), z: mix(0.46, 0.27, smooth(k * 2)), yaw: 0, pitch: -84 * smooth(k * 2.4), fly: 1 - smooth(k * 2) };
      more = {};
    } else if (t >= inside) {
      // It has turned round inside: out comes its head, the right way up, and looks at the child.
      const k = pop(t, peep, 0.45), look = t - peep;
      p = { x: 0, y: mix(-1.2, -1.73, k), z: -0.47, yaw: 0, fly: 0, scale: t > peep ? 1 : 0 };
      more = { pitch: 90, nod: -88 + 4 * Math.sin(look * 2), turn: 16 * Math.sin(look * 1.6), sit: 1, stretch: 0.05, jaw: bump(t, peep + 1.0, 0.3) + bump(t, peep + 1.4, 0.3), happy: look > 1.9 && look < 2.7 ? 1 : 0 };
    }
    bird.hold(t < done && !(t > H + 0.15 && t < tube - 0.1) ? 'blade' : null);
    blade.scale.setScalar(working ? 0.8 + 0.25 * pull : 1);
    bird.pose(t, { ...p, ...more });
  };
  tick.home = (t, hop) => {
    ring.show(1); woven.show(1); bird.hold(null); swing.rotation.z = 0.05 * Math.sin(t * 2) + hop * 0.12;
    bird.pose(t, atHome(t, 0, { x: 0, y: -1.73 - hop * 0.05, z: -0.47, pitch: 90, nod: -88, sit: 1, stretch: 0.05, happy: hop > 0.15 ? 1 : 0, jaw: hop }));
  };
  return tick;
};

/* 6. The woodpecker and its hole. */
ACTS.woodpecker = (g) => {
  const x = CX + 0.24, z = -2.52, R = 0.44, az = -20 * DEG, high = 1.58;
  const bark = '#b48a63', parts = [
    { geometry: new THREE.CylinderGeometry(R * 0.93, R * 1.06, 2.0, 36), matrix: place(x, FLOOR + 1.0, z), color: bark, shade: [0.92, 1.04] },
    { geometry: new THREE.CylinderGeometry(R * 0.86, R * 0.93, 0.05, 36), matrix: place(x, FLOOR + 2.02, z), color: '#e9cb9c' },
    ...[0.2, 1.0, 1.8, 2.7, 3.6, 5.4].map((a) => ({ geometry: ball(1, 12, 8), matrix: place(x + Math.sin(a) * R, FLOOR + 0.06, z + Math.cos(a) * R, { ry: a, sx: 0.14, sy: 0.13, sz: 0.24 }), color: bark, shade: [0.85, 1] })),
    limb([[x + 0.3, 1.86, z], [x + 0.62, 2.02, z + 0.04], [x + 0.84, 2.24, z + 0.06]], 0.085, 0.03, bark, { along: 10, sides: 10 }),
    clump(x + 0.88, 2.3, z + 0.04, 0.19, '#7dbd57'), clump(x + 0.74, 2.42, z, 0.14, '#93cc66'), clump(x + 0.99, 2.2, z + 0.08, 0.12, '#93cc66'),
  ];
  // Long furrows in the bark, all round but not over the hole.
  const random = seeded(6);
  for (let i = 0; i < 52; i += 1) {
    const a = random() * Math.PI * 2, y = FLOOR + 0.2 + random() * 1.7, long = 0.12 + random() * 0.2;
    if (Math.abs(((a - az + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.95 && Math.abs(y - high) < 0.36 + long) continue;
    const r = mix(R * 1.06, R * 0.93, (y - FLOOR) / 2);
    parts.push({ geometry: ball(1, 8, 8), matrix: place(x + Math.sin(a) * r, y, z + Math.cos(a) * r, { ry: a, sx: 0.02, sy: long, sz: 0.012 }), color: random() > 0.5 ? '#94694a' : '#cfa57b' });
  }
  const trunk = solid(parts, { take: true });
  // The hole lies on the curve of the trunk: a pale rim of fresh wood, and the dark inside. Its size can change.
  const rings = [[0, '#2b1a14'], [0.55, '#33201a'], [0.86, '#4a2f22'], [0.9, '#d8ab78'], [1.04, '#f1d3a2'], [1.12, '#e2b887']], SIDES = 36;
  const base = rings.flatMap(([, c]) => Array.from({ length: SIDES + 1 }, () => new THREE.Color(c)));
  const holeGeometry = new THREE.BufferGeometry();
  const spots = new Float32Array(base.length * 3), index = [];
  holeGeometry.setAttribute('position', new THREE.BufferAttribute(spots, 3));
  holeGeometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(base.length * 3), 3));
  holeGeometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(base.flatMap((c) => [c.r, c.g, c.b])), 3));
  for (let i = 0; i < rings.length - 1; i += 1) for (let j = 0; j < SIDES; j += 1) { const a = i * (SIDES + 1) + j, b = a + SIDES + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  holeGeometry.setIndex(index);
  const hole = new THREE.Mesh(holeGeometry, flatMaterial());
  hole.userData.castShadow = false; hole.userData.receiveShadow = false;
  hole.frustumCulled = false;
  let wide = -1;
  const setHole = (r) => {
    hole.visible = r > 0.01;
    if (Math.abs(r - wide) < 0.0005) return;
    wide = r;
    const normal = holeGeometry.getAttribute('normal').array;
    let n = 0;
    for (const [k] of rings) for (let j = 0; j <= SIDES; j += 1) {
      const a = (j / SIDES) * Math.PI * 2, u = Math.cos(a) * r * k, v = Math.sin(a) * r * k * 1.08;
      const phi = az + u / R, rr = R * 0.985 + (k > 0.88 ? 0.024 : 0.018);
      spots.set([x + Math.sin(phi) * rr, high + v, z + Math.cos(phi) * rr], n);
      normal.set([Math.sin(phi), 0, Math.cos(phi)], n);
      n += 3;
    }
    holeGeometry.getAttribute('position').needsUpdate = true;
    holeGeometry.getAttribute('normal').needsUpdate = true;
  };
  setHole(0.02);
  const bits = chips(40, ['#e9c48f', '#d9a76c', '#f3dbb0']);
  const bird = makeBird('woodpecker', 0.92, 2);
  bird.give('chip', solid([{ geometry: new THREE.BoxGeometry(0.17, 0.05, 0.05), matrix: place(0, 0, 0.02, { rz: 0.4, ry: 0.5 }), color: '#e9c48f' }]));
  g.add(trunk, hole, ...bits.all, bird.root);
  const n = [Math.sin(az), 0, Math.cos(az)];
  const mouth = [x + n[0] * R, high, z + n[2] * R];
  const cling = [mouth[0] - 0.72, high - 0.67, mouth[2] + 0.2];
  const inside = (k) => [x + n[0] * (R - 0.34 - (1 - k) * 0.4), high - 0.72, z + n[2] * (R - 0.34 - (1 - k) * 0.4)];
  const tick = (t, w) => {
    const first = [w.pecks, w.pecks + 0.4, w.pecks + 0.8, w.pecks + 1.2].filter((at) => at < w.taps[0] - 0.35);
    const blows = [...first, ...w.taps];
    let strike = 0, size = 0.03;
    bits.clear();
    blows.forEach((at, i) => {
      const tap = i >= first.length;
      // Back a little, then in, exactly at the word.
      strike += t < at ? -0.55 * during(t, at - 0.26, at - 0.02, 0.1) : bump(t, at - 0.09, 0.22) * (tap ? 1 : 0.75);
      size += ramp(t, at, at + 0.12) * (tap ? 0.06 : 0.09 / first.length);
      bits.fly(i, 5, t - at, [mouth[0] - 0.04, high, mouth[2]], i % 2 ? 1 : -1);
    });
    const go = Math.max(w.home - 0.15, w.taps[2] + 0.35);
    size += ramp(t, go, go + 0.3) * 0.02;
    setHole(size * 1.02);
    let p = { x: cling[0], y: cling[1], z: cling[2], yaw: 72, pitch: -20 + strike * 15, cling: 1, nod: strike * 16, stretch: Math.max(0, strike) * 0.05, hop: 0 };
    p.x += strike * 0.045;
    if (t < blows[0] - 0.3) p = { ...p, yaw: mix(38, 72, ramp(t, blows[0] - 0.7, blows[0] - 0.35)), hop: bump(t, 0.3, 0.35) * 0.05 };
    let shown = 0;
    if (t >= go && t < go + 0.75) {
      p = course({ at: cling, yaw: 72 }, [{ t: go, at: [mouth[0] - 0.04, high - 0.72, mouth[2] + 0.5], yaw: 150, long: 0.75, arc: 0.05 }])(t);
    } else if (t >= go + 0.75 && t < go + 1.5) {
      // In it climbs, back to us.
      const k = smooth((t - go - 0.75) / 0.6), into = inside(0);
      p = { x: mix(mouth[0] - 0.04, into[0], k), y: high - 0.72, z: mix(mouth[2] + 0.5, into[2] - 0.35, k), yaw: 160, nod: -8, scale: mix(1, 0.8, k) };
      if (k >= 1) p.scale = 0;
    } else if (t >= go + 1.5) {
      // It has turned round: its head comes out of the hole and looks about; then it throws out the last chips.
      const out = go + 1.75, dips = [out + 2.6, out + 4.4, out + 6.2];
      shown = pop(t, out, 0.45);
      let chip = false, toss = 0;
      dips.forEach((at, i) => {
        shown *= 1 - during(t, at, at + 0.6, 0.2);
        if (t > at + 0.3 && t < at + 1.05) chip = true;
        toss += bump(t, at + 0.85, 0.4) * (i % 2 ? -1 : 1);
        bits.fly(10 + i, 5, t - at - 1.05, [mouth[0], high + 0.02, mouth[2] + 0.3], i % 2 ? 1 : -1);
      });
      const at = inside(Math.min(1, shown)), look = t - out;
      const last = t > dips[2] + 1.6;
      bird.hold(chip ? 'chip' : null);
      p = { x: at[0], y: at[1], z: at[2], yaw: az / DEG * 0.6, sit: 0, stretch: 0.31, turn: toss * 42 + (chip || last ? 0 : Math.sin(look * 1.9) * 20), nod: -4, happy: during(t, out + 1.5, out + 2.3, 0.05) || last ? 1 : 0, scale: shown > 0.02 ? 1 : 0 };
    }
    if (t < go + 1.5) bird.hold(null);
    bird.pose(t, p);
  };
  tick.home = (t, hop) => { bits.clear(); setHole(0.31); bird.hold(null); const at = inside(1 + hop * 0.2); bird.pose(t, atHome(t, 0, { x: at[0], y: at[1], z: at[2], yaw: -10, stretch: 0.31, happy: hop > 0.15 ? 1 : 0, jaw: hop, turn: hop * 14 })); };
  return tick;
};

/* 7. The tailorbird's two leaves. */
ACTS.tailorbird = (g) => {
  const ax = CX + 0.06, az = -2.24, R = 0.35, W = (Math.PI * R) / 2, top = 2.2, LONG = 1.5, V0 = 0.44;
  const twig = solid([
    limb([[ax + 1.05, 2.5, az - 0.06], [ax + 0.45, 2.38, az], [ax - 0.2, 2.35, az], [ax - 0.75, 2.42, az]], 0.05, 0.02, '#a9825f', { along: 16, sides: 10 }),
    ...[-1, 1].map((s) => limb([[ax + s * 0.36, 2.37, az], [ax + s * 0.39, 2.29, az + 0.03], [ax + s * 0.385, top - 0.03, az + 0.03]], 0.018, 0.014, '#7fae4c', { along: 6, sides: 7 })),
    leafPart(ax - 0.78, 2.5, az, 0.26, 0.11, { rz: 0.7 }), leafPart(ax + 0.82, 2.56, az, 0.26, 0.11, { rz: 1.1 }), leafPart(ax + 1.1, 2.6, az, 0.26, 0.11, { rz: 0.5 }, '#8ccb5e'),
  ]);
  g.add(twig);
  /** Half a leaf's width at `v` down it. */
  const half = (v) => W * mix(0.05, 1, smooth(Math.min(1, v / V0) * 0.86 + 0.02) / smooth(0.88)) * (v > V0 ? Math.max(0.1, 1 - ((v - V0) / (1.02 - V0)) ** 2.1) : 1);
  const round2 = (v) => Math.max(0.05, (half(Math.max(v, V0)) * 2) / Math.PI);
  const ACROSS = 16, ALONG = 22;
  const leaf = (s) => {
    const geometry = new THREE.PlaneGeometry(1, 1, ACROSS, ALONG);
    const colour = new Float32Array(geometry.getAttribute('position').count * 3), c = new THREE.Color();
    for (let j = 0; j <= ALONG; j += 1) for (let i = 0; i <= ACROSS; i += 1) {
      const u = i / ACROSS, rib = Math.abs(u - 0.5) < 0.04, vein = Math.abs(((j / ALONG) * 7 + Math.abs(u - 0.5) * 3) % 1 - 0.5) < 0.16;
      c.set(rib ? '#d8ef9c' : vein ? '#9acb58' : '#82bb42').multiplyScalar(0.94 + 0.1 * (1 - j / ALONG));
      colour.set([c.r, c.g, c.b], (j * (ACROSS + 1) + i) * 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
    const mesh = new THREE.Mesh(geometry, flatMaterial());
    mesh.userData.receiveShadow = false;
    mesh.frustumCulled = false;
    /** `curl` 0 is nearly flat, 1 is half a cup; `gap(v)` is how far the front edges stand apart. */
    mesh.bend = (curl, gap) => {
      const p = geometry.getAttribute('position');
      for (let j = 0; j <= ALONG; j += 1) {
        const v = j / ALONG, h = half(v), r = round2(v), c1 = mix(0.24, 1, curl) / r;
        const zf = az + r, y = top - v * LONG * mix(1.02, 0.98, curl);
        // The leaf stays on its stalk however it is bent: its top is drawn in to it.
        const hold = v < V0 ? (1 - v / V0) ** 1.3 : 0;
        const inX = hold * (0.385 - gap(0) / 2 - Math.sin(W * c1) / c1), inZ = hold * (az + 0.03 - zf + (1 - Math.cos(W * c1)) / c1);
        for (let i = 0; i <= ACROSS; i += 1) {
          // How far from the seam, along the leaf: above the cup the leaf narrows about its rib; below, about the seam.
          const near = v < V0 ? W - h : (W - h) * (1 - curl) * 0.35;
          const d = near + (i / ACROSS) * h * 2;
          p.setXYZ(j * (ACROSS + 1) + i, ax + s * (gap(v) / 2 + Math.sin(d * c1) / c1 + inX), y + Math.abs(i / ACROSS - 0.5) * 0.04, zf - (1 - Math.cos(d * c1)) / c1 + inZ + 0.012 * Math.cos((i / ACROSS - 0.5) * 6));
        }
      }
      p.needsUpdate = true;
      geometry.computeVertexNormals();
    };
    g.add(mesh);
    return mesh;
  };
  const leaves = [leaf(-1), leaf(1)];
  // The stitches: one below another down the seam, each a slanting stitch of thick pale thread and its two holes.
  const COUNT = 6, seam = (i) => V0 + 0.045 + i * 0.076;
  const spot = (v) => [ax, top - v * LONG, az + round2(v) + 0.012];
  const stitches = Array.from({ length: COUNT }, (_, i) => {
    const m = solid([
      limb([[-0.095, 0.032, -0.012], [0, 0, 0.022], [0.095, -0.032, -0.012]], 0.0165, 0.0165, '#fffdf2', { along: 6, sides: 7 }),
      limb([[-0.095, -0.032, -0.012], [0, 0, 0.02], [0.095, 0.032, -0.012]], 0.0165, 0.0165, '#fff3d6', { along: 6, sides: 7 }),
    ], { cast: false });
    m.position.set(...spot(seam(i)));
    g.add(m);
    return m;
  });
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 1, 6), new THREE.MeshStandardMaterial({ color: '#fffdf2', roughness: 0.8 }));
  thread.userData.castShadow = false;
  g.add(thread);
  const fluff = (n, r, seed) => { const random = seeded(seed); return Array.from({ length: n }, (_, i) => ({ geometry: new THREE.IcosahedronGeometry(r * (0.75 + random() * 0.4), 2), matrix: place((random() - 0.5) * r * 3.4, i * 0.01 + random() * r, (random() - 0.5) * r * 2.4), color: i % 3 ? '#fffdf6' : '#f3ecdf', shade: [0.88, 1.03], lumpy: 0.12 })); };
  const cushion = solid([...Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * Math.PI * 2; return { geometry: new THREE.IcosahedronGeometry(0.105, 2), matrix: place(Math.sin(a) * 0.235, 0.02 * Math.sin(i * 5), Math.cos(a) * 0.235), color: i % 3 ? '#fffdf6' : '#f3ecdf', shade: [0.88, 1.03], lumpy: 0.12 }; }), { geometry: ball(0.24, 14, 10), matrix: place(0, -0.06, 0, { sy: 0.5 }), color: '#f7f1e4' }]);
  cushion.position.set(ax, top - V0 * LONG + 0.05, az);
  const pileOf = solid(fluff(9, 0.1, 5));
  pileOf.position.set(ax + 0.84, FLOOR + 0.05, -2.0);
  const bird = makeBird('tailorbird', 0.8, 3);
  bird.give('fluff', solid(fluff(4, 0.055, 8), { cast: false }));
  g.add(cushion, pileOf, bird.root);
  const beakTo = (v) => { const [x, y, z] = spot(v); return [x - 0.53, Math.max(FLOOR, y - 0.575), z + 0.17]; };
  const seat = [ax, top - V0 * LONG - 0.17, az - 0.03], ground = [ax + 0.36, FLOOR, -1.92];
  const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0);
  const tick = (t, w) => {
    const S = w.sews, EACH = 1.02, last = S + COUNT * EACH;
    const at = (i) => S + 0.12 + i * EACH; // the moment stitch `i` goes in
    let sewn = 0;
    stitches.forEach((m, i) => { const k = pop(t, at(i), 0.25); sewn += ramp(t, at(i) + 0.05, at(i) + 0.6); m.visible = k > 0.01; m.scale.setScalar(Math.max(0.01, k)); });
    const curl = smooth(sewn / COUNT);
    const gap = (v) => { const done = clamp01((V0 + 0.09 + (sewn / COUNT) * 0.66 - v) / 0.16); return v < V0 ? mix(0.13, 0.012, smooth(sewn * 0.8)) : mix(0.13, 0.012, smooth(done)); };
    leaves.forEach((m) => m.bend(curl, gap));
    const now = Math.min(COUNT - 1, Math.max(0, Math.floor((t - S + 0.3) / EACH)));
    const from = beakTo(seam(Math.max(0, now - 1))), to = beakTo(seam(now)), k = ramp(t, at(now) - 0.42, at(now) - 0.16);
    const work = [0, 1, 2].map((i) => (now ? mix(from[i], to[i], k) : to[i]));
    // In goes the beak at the stitch; then it draws back and pulls the thread tight.
    let push = 0, pull = 0;
    for (let i = 0; i < COUNT; i += 1) { push = Math.max(push, bump(t, at(i) - 0.14, 0.32)); pull = Math.max(pull, during(t, at(i) + 0.16, at(i) + 0.62, 0.16)); }
    const F = last + 0.15;
    const p = course({ at: work, yaw: 72 }, [
      { t: F, at: ground, yaw: 62, long: 0.8, arc: 0.1 },
      { t: F + 1.15, at: [ax + 0.56, top - V0 * LONG - 0.08, az + 0.26], yaw: -62, long: 0.75, arc: 0.12 },
      { t: F + 2.35, at: ground, yaw: 62, long: 0.7, arc: 0.1 },
      { t: F + 3.4, at: [ax + 0.56, top - V0 * LONG - 0.08, az + 0.26], yaw: -62, long: 0.75, arc: 0.12 },
      { t: F + 4.6, at: seat, yaw: 14, long: 0.65, arc: 0.28 },
    ])(t);
    const sewing = t < F, home = F + 5.3;
    if (sewing) { p.x += -pull * 0.13 + push * 0.03; p.yaw = t < S - 0.35 ? mix(34, 72, ramp(t, S - 0.7, S - 0.35)) : 72 - pull * 10; }
    // While it stands on the air at the cup's edge its wings beat.
    if ((t > F + 1.8 && t < F + 2.45) || (t > F + 4.05 && t < F + 4.7)) p.fly = 1;
    const bend = Math.max(during(t, F + 0.82, F + 1.12, 0.12), during(t, F + 3.07, F + 3.37, 0.12));
    const sat = ramp(t, F + 5.2, F + 5.5);
    bird.hold((t > F + 0.98 && t < F + 2.05) || (t > F + 3.22 && t < F + 4.3) ? 'fluff' : null);
    const chirp = [home + 0.6, home + 1.0, home + 2.0].reduce((m, a) => Math.max(m, bump(t, a, 0.3)), 0);
    bird.pose(t, { ...p, cling: sewing ? 0.8 : 0, bow: bend * 58, nod: bend * 20 + (sewing ? push * 10 - pull * 14 : 0), jaw: chirp, sit: sat * 0.7, hop: bump(t, 0.3, 0.35) * 0.05, happy: during(t, home + 0.05, home + 0.55, 0.05) || t > home + 2.4 ? 1 : 0 });
    cushion.scale.setScalar(Math.max(0.01, 0.62 * pop(t, F + 2.0, 0.4) + 0.38 * ramp(t, F + 4.25, F + 4.6)));
    cushion.visible = t > F + 2.0;
    pileOf.scale.setScalar(1 - 0.35 * ramp(t, F + 0.95, F + 1.05) - 0.4 * ramp(t, F + 3.2, F + 3.3));
    pileOf.visible = t < F + 3.4;
    // The thread runs from the last stitch to the beak.
    thread.visible = sewing && t > at(0);
    if (thread.visible) {
      bird.root.updateMatrixWorld(true);
      bird.beak.getWorldPosition(V1);
      g.worldToLocal(V1);
      const doneTo = Math.max(0, Math.min(COUNT - 1, Math.floor((t - at(0)) / EACH)));
      V2.set(...spot(seam(doneTo)));
      V3.copy(V1).sub(V2);
      const long = V3.length();
      thread.visible = long > 0.03;
      thread.scale.set(1, long, 1);
      thread.position.copy(V1).add(V2).multiplyScalar(0.5);
      thread.quaternion.setFromUnitVectors(UPV, V3.normalize());
    }
  };
  let bent = false;
  tick.home = (t, hop) => {
    if (!bent) { leaves.forEach((m) => m.bend(1, () => 0.012)); bent = true; }
    thread.visible = false; pileOf.visible = false; bird.hold(null);
    bird.pose(t, atHome(t, hop, { x: seat[0], y: seat[1], z: seat[2], yaw: 10, sit: 0.7 * (1 - Math.min(1, hop * 4)) }));
  };
  return tick;
};

/* 8. The pigeon on the ledge of the old building. */
ACTS.pigeon = (g) => {
  const x0 = CX - 0.86, x1 = CX + 0.94, front = -2.5, ledge = 1.0, mid = (x0 + x1) / 2, arch = 0.52;
  const shape = new THREE.Shape();
  shape.moveTo(x0, FLOOR); shape.lineTo(x1, FLOOR); shape.lineTo(x1, 2.3); shape.lineTo(x0, 2.3); shape.closePath();
  const gap = new THREE.Path();
  gap.moveTo(mid - arch, ledge); gap.lineTo(mid + arch, ledge); gap.lineTo(mid + arch, 1.62);
  gap.quadraticCurveTo(mid + arch * 0.92, 1.98, mid, 2.12); gap.quadraticCurveTo(mid - arch * 0.92, 1.98, mid - arch, 1.62);
  gap.closePath();
  shape.holes.push(gap);
  const stone = painted(1024, (c, px) => courses(c, px, { rows: 5, cols: 3, mortar: '#cdb28c', shades: ['#ecd6b0', '#e4cba2', '#f1dfbf', '#e0c598', '#e9d1a8'], gap: 13, seed: 9 }), 1.3);
  const plain = new THREE.MeshStandardMaterial({ color: '#dcc094', roughness: 0.95 });
  const wall = thing(new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false, curveSegments: 14 }), [stone, plain]);
  wall.position.z = front - 0.2;
  const more = solid([
    { geometry: new THREE.BoxGeometry(arch * 2 + 0.1, 1.3, 0.04), matrix: place(mid, 1.55, front - 0.24), color: '#b78f66', shade: [0.86, 1.05] },
    // The ledge, on its two brackets; a moulding along the top; a band round the arch.
    { geometry: new THREE.BoxGeometry(1.96, 0.1, 0.64), matrix: place(mid, ledge - 0.05, front + 0.26), color: '#f3e2c2', shade: [0.9, 1.02] },
    { geometry: new THREE.BoxGeometry(1.84, 0.06, 0.5), matrix: place(mid, ledge - 0.13, front + 0.2), color: '#d9bd90' },
    ...[-0.68, 0, 0.68].map((d) => ({ geometry: new THREE.CylinderGeometry(0.15, 0.03, 0.26, 4, 1), matrix: place(mid + d, ledge - 0.29, front + 0.1, { ry: 45 * DEG }), color: '#d2b486' })),
    { geometry: new THREE.BoxGeometry(1.96, 0.1, 0.34), matrix: place(mid, 2.32, front - 0.04), color: '#f3e2c2', shade: [0.9, 1.02] },
    { geometry: new THREE.BoxGeometry(1.88, 0.05, 0.28), matrix: place(mid, 2.245, front - 0.04), color: '#d9bd90' },
    limb([[mid - arch - 0.03, ledge, front + 0.01], [mid - arch - 0.03, 1.62, front + 0.01], [mid - arch * 0.72, 1.92, front + 0.01], [mid, 2.15, front + 0.01], [mid + arch * 0.72, 1.92, front + 0.01], [mid + arch + 0.03, 1.62, front + 0.01], [mid + arch + 0.03, ledge, front + 0.01]], 0.042, 0.042, '#f6e8cc', { along: 40, sides: 8 }),
    // Old: a few cracks.
    ...[[x0 + 0.16, 1.9, 0.3], [x1 - 0.18, 1.5, -0.4], [x1 - 0.14, 0.66, 0.5], [x0 + 0.2, 0.62, -0.3]].map(([x, y, a]) => limb([[x, y + 0.1, front + 0.004], [x + 0.04 * a * 4, y + 0.03, front + 0.004], [x - 0.02, y - 0.03, front + 0.004], [x + 0.03, y - 0.11, front + 0.004]], 0.007, 0.003, '#a98a63', { along: 8, sides: 4 })),
  ], { take: true });
  const spot = [mid - 0.3, ledge, front + 0.3];
  // A pigeon's nest: a few twigs, loose and flat.
  const random = seeded(31), twigParts = [];
  for (let i = 0; i < 30; i += 1) {
    const a = i * 2.4 + random(), r = 0.12 + 0.24 * random(), half = 0.17 + random() * 0.09, y = 0.018 + (i / 30) * 0.1;
    const c = [Math.cos(a) * r, Math.sin(a) * r * 0.55], d = [-Math.sin(a + 0.4) * half, Math.cos(a + 0.4) * half * 0.6];
    twigParts.push(limb([[c[0] - d[0], y, c[1] - d[1]], [c[0], y + 0.014, c[1]], [c[0] + d[0], y + random() * 0.03, c[1] + d[1]]], 0.0145, 0.009, TWIG[i % 5], { along: 4, sides: 6 }));
  }
  const nest = grower(twigParts);
  nest.position.set(...spot);
  const bird = makeBird('pigeon', 0.94, 2), mate = makeBird('pigeon', 0.9, 5);
  bird.give('twig', carried(0.6, 0.019, '#8a5c38'));
  g.add(wall, more, nest, bird.root, mate.root);
  const stand = [spot[0], ledge, spot[2] - 0.03], beside = [mid + 0.52, ledge, front + 0.3], off = [mid + 2.7, 2.0, -2.5];
  const tick = (t, w) => {
    const L = w.ledge;
    const p = course({ at: off, yaw: -68 }, [
      { t: Math.min(0.15, L - 1.5), at: stand, yaw: 38, long: L + 0.05 - Math.min(0.15, L - 1.5), arc: 0.1 },
      { t: L + 1.5, at: off, yaw: -68, long: 0.95, arc: 0.1 },
      { t: L + 2.55, at: stand, yaw: 38, long: 1.1, arc: 0.1 },
      { t: L + 4.5, at: off, yaw: -68, long: 0.95, arc: 0.1 },
      { t: L + 5.55, at: stand, yaw: 38, long: 1.1, arc: 0.1 },
    ])(t);
    const lays = [L + 0.75, L + 4.1, L + 7.1];
    const lay = lays.reduce((m, at) => Math.max(m, during(t, at - 0.35, at + 0.25, 0.18)), 0);
    bird.hold(t < lays[0] || (t > L + 2.4 && t < lays[1]) || (t > L + 5.4 && t < lays[2]) ? 'twig' : null);
    nest.show(lays.reduce((m, at) => m + ramp(t, at - 0.02, at + 0.3) / 3, 0));
    // Twice round, and down it sits.
    const T = L + 7.6, round1 = ramp(t, T, T + 1.9), sat = ramp(t, T + 2.0, T + 2.4);
    if (t > T) { p.yaw = 38 + 720 * round1 - 14 * sat; }
    const coo = (from) => [0, 0.55, 1.1].reduce((m, d) => Math.max(m, bump(t, from + d, 0.5)), 0);
    const c1 = Math.max(coo(T + 2.6), coo(T + 5.4));
    const stepping = t > T && t < T + 1.9 ? Math.abs(Math.sin((t - T) * 9)) * 0.03 : 0;
    bird.pose(t, { ...p, bow: lay * 46 + c1 * 6, nod: lay * 26 + c1 * 16, sit: sat * 0.95, hop: stepping, jaw: c1 * 0.35, stretch: c1 * 0.03, turn: ramp(t, T + 4.6, T + 4.9) * 14, happy: during(t, T + 2.45, T + 3.0, 0.05) || t > T + 5.0 ? 1 : 0 });
    const M = T + 3.3;
    const q = course({ at: off, yaw: -68 }, [{ t: M, at: beside, yaw: -30, long: 1.05, arc: 0.1 }])(t);
    const c2 = coo(M + 1.5);
    mate.pose(t, { ...q, scale: t > M ? 1 : 0, nod: c2 * 18, bow: c2 * 7, jaw: c2 * 0.35, turn: ramp(t, M + 1.1, M + 1.4) * -8, happy: t > M + 2.9 ? 1 : 0 });
  };
  tick.calls = (w) => w.ledge + 10.2;
  tick.home = (t, hop) => {
    nest.show(1); bird.hold(null);
    bird.pose(t, atHome(t, hop, { x: mid - 0.02, y: ledge, z: stand[2], yaw: 26, sit: 0.95 * (1 - Math.min(1, hop * 4)) }));
    nest.position.x = mid - 0.02;
    mate.root.visible = false;
  };
  return tick;
};

/* 9. The eagle's very big nest on the cliff. */
ACTS.eagle = (g) => {
  const x = CX - 0.02, z = -2.4, high = 1.4;
  const rocks = [];
  const rockColours = ['#b39a80', '#a1886e', '#c2ab92', '#98806a', '#ad9378'];
  // A crag: tall rough pillars of rock standing close, each with its paler top, and ledges where they break.
  for (const [dx, dz, r, h, turn] of [
    [0, -0.02, 0.42, 1.05, 0.2], [-0.36, 0.0, 0.34, 0.98, 0.7], [0.36, -0.02, 0.35, 1.0, 1.1], [-0.12, 0.24, 0.3, 0.84, 0.4], [0.24, 0.26, 0.27, 0.7, 0.9],
    [-0.46, 0.22, 0.26, 0.58, 0.1], [-0.62, 0.04, 0.24, 0.42, 0.5], [0.56, 0.18, 0.26, 0.5, 0.3], [0.04, 0.42, 0.24, 0.4, 1.3], [-0.26, 0.44, 0.2, 0.26, 0.6], [0.36, 0.44, 0.2, 0.24, 0.2],
  ]) {
    const color = rockColours[rocks.length % 5];
    rocks.push({ geometry: new THREE.CylinderGeometry(r * 0.86, r * 1.08, h, 7, 4), matrix: place(x + dx, FLOOR + h / 2 - 0.01, z + dz, { ry: turn, sz: 0.82 }), color, shade: [0.8, 1.06], flat: true, lumpy: 0.07 });
    rocks.push({ geometry: new THREE.CylinderGeometry(r * 0.76, r * 0.9, 0.05, 7), matrix: place(x + dx, FLOOR + h + 0.01, z + dz, { ry: turn, sz: 0.82 }), color: '#dccbb4', flat: true });
  }
  rocks.push({ geometry: new THREE.IcosahedronGeometry(1, 1), matrix: place(x + 0.98, 0.94, z + 0.1, { sx: 0.32, sy: 0.12, sz: 0.24 }), color: '#c7b49e', shade: [0.85, 1.08], flat: true, lumpy: 0.12 });
  rocks.push({ geometry: new THREE.IcosahedronGeometry(1, 1), matrix: place(x + 0.8, 0.66, z + 0.02, { sx: 0.4, sy: 0.34, sz: 0.28 }), color: '#a8927c', shade: [0.82, 1.08], flat: true, lumpy: 0.14 });
  for (const [dx, dz, h] of [[-1.0, 0.2, 0.24], [-0.82, 0.38, 0.19], [-1.16, 0.34, 0.17], [1.2, 0.3, 0.21], [1.02, 0.46, 0.17]]) {
    rocks.push({ geometry: new THREE.CylinderGeometry(0.012, 0.016, h * 0.4, 6), matrix: place(x + dx, FLOOR + h * 0.18, z + dz), color: '#8d6a4c' });
    rocks.push({ geometry: new THREE.ConeGeometry(h * 0.3, h * 0.8, 10), matrix: place(x + dx, FLOOR + h * 0.62, z + dz), color: '#74b455', shade: [0.85, 1.12] });
  }
  // (The small trees at its foot are there so its height is seen.)
  const cliff = solid(rocks, { take: true });
  const nest = cup({ R: 0.86, H: 0.44, n: 190, thick: 0.027, seed: 51, rough: 0.2, colours: STICK, lining: null });
  nest.g.position.set(x, high, z + 0.06);
  nest.g.scale.z = 0.72;
  const small = new THREE.Group(), smallCup = cup({ R: NEST.R, H: NEST.H, n: 130, thick: 0.02, seed: 8 });
  EGGS.forEach(([ex, ez], i) => small.add(solid([eggPart(0.29, ex, 0.31, ez), ...specks(0.29, ex, 0.31, ez, i + 4)])));
  small.add(smallCup.g);
  smallCup.show(1);
  small.position.set(x + 0.99, 1.04, z + 0.13);
  small.rotation.x = 0.3;
  // A small cloud that floats by, lower than the nest.
  const cloud = solid([[-0.2, 0, 0.13], [0, 0.05, 0.18], [0.2, 0.01, 0.14], [0.34, -0.03, 0.09], [-0.34, -0.03, 0.09]].map(([cx, cy, r]) => ({ geometry: ball(r, 18, 12), matrix: place(cx, cy, 0, { sy: 0.72 }), color: '#ffffff', shade: [0.94, 1.04] })), { cast: false });
  const bird = makeBird('eagle', 1.0, 1);
  bird.give('branch', carried(1.05, 0.034, '#7a5641'));
  g.add(cliff, nest.g, small, cloud, bird.root);
  const stand = [x, high + 0.29, z + 0.02], off = [x + 3.2, 1.8, -2.3];
  const tick = (t, w) => {
    const B = w.big;
    const moves = [{ t: 0.05, at: stand, yaw: -54, long: B - 0.05, arc: 0.06 }], lays = [B + 0.55];
    for (const i of [0, 1]) {
      moves.push({ t: B + 1.8 + i * 3.3, at: off, yaw: -68, long: 1.0, arc: 0.1 }, { t: B + 2.85 + i * 3.3, at: stand, yaw: i ? -54 : 54, long: 1.25, arc: 0.06 });
      lays.push(B + 4.6 + i * 3.3);
    }
    const p = course({ at: off, yaw: -68 }, moves)(t);
    const lay = lays.reduce((m, at) => Math.max(m, during(t, at - 0.4, at + 0.2, 0.18)), 0);
    bird.hold(lays.some((at, i) => t < at && (i === 0 || t > at - 2.6)) ? 'branch' : null);
    const load = 0.62 + lays.reduce((m, at) => m + ramp(t, at - 0.02, at + 0.4) * 0.127, 0);
    nest.show(load);
    // The little cup nest comes to stand beside it for a while: how small it is.
    const C = lays[2] + 0.7, k = pop(t, C, 0.45) * (1 - ramp(t, C + 4.0, C + 4.35));
    small.visible = k > 0.01;
    small.scale.setScalar(Math.max(0.01, 0.36 * k));
    const looks = during(t, C + 0.3, C + 3.6, 0.3);
    const proud = Math.max(during(t, C + 4.3, 60, 0.5), during(t, B + 1.0, B + 1.75, 0.2) * 0.7);
    bird.pose(t, { ...p, y: p.y + (p.fly ? 0 : 0.06 * load), bow: lay * 40 + looks * 6, nod: lay * 24 + looks * 16, yaw: mix(p.yaw, 18, ramp(t, C - 0.3, C + 0.1)), turn: looks * 30, wings: proud, jaw: bump(t, C + 5.0, 0.5) * 0.7, happy: during(t, C + 2.0, C + 3.2, 0.05) || t > C + 6.2 ? 1 : 0 });
    // The cloud drifts across the cliff's waist from "high up".
    const c = clamp01((t - w.high + 0.35) / 9);
    cloud.visible = c > 0 && c < 1;
    cloud.position.set(mix(x - 0.95, x + 0.75, c), 0.98 + 0.02 * Math.sin(t), z + 0.74);
    cloud.scale.setScalar(Math.max(0.01, 0.9 * ramp(c, 0, 0.06) * (1 - ramp(c, 0.93, 1))));
  };
  tick.home = (t, hop) => { nest.show(1); small.visible = false; cloud.visible = false; bird.hold(null); bird.pose(t, atHome(t, hop, { x: stand[0], y: stand[1] + 0.05, z: stand[2], yaw: 16, wings: hop, flutter: 0 })); };
  return tick;
};

/* 10. The eggs open; the mother brings food. */
ACTS.chicks = (g) => {
  const nest = cupOnStump(g);
  nest.show(1);
  const TALL = 0.31;
  const babies = EGGS.map(([x, z], i) => {
    const egg = new THREE.Group();
    egg.position.set(x * 1.3, 0.3, z);
    // The shell in two halves with a zigzag edge, whole until it opens.
    const half = (up) => {
      const geometry = new THREE.SphereGeometry(TALL / 2, 24, 9, 0, Math.PI * 2, up ? 0 : Math.PI / 2, Math.PI / 2);
      const p = geometry.getAttribute('position'), edge = up ? 9 : 0;
      for (let j = 0; j <= 24; j += 1) { const n = edge * 25 + j; p.setY(n, (j % 2 ? 1 : -1) * TALL * 0.05); }
      return solid([{ geometry, matrix: place(0, 0, 0, { sx: 0.8, sz: 0.8 }), color: '#eaf4f2', shade: [0.92, 1.04] }, ...specks(TALL, 0, 0, 0, i + 4).filter((s) => { const y = new THREE.Vector3().setFromMatrixPosition(s.matrix).y; return up ? y > TALL * 0.09 : y < -TALL * 0.09; })]);
    };
    const lid = half(true), cupHalf = half(false);
    const crack = solid(Array.from({ length: 24 }, (_, j) => { const at = (q) => { const a = -(q / 24) * Math.PI * 2, r = TALL * 0.403; return [-Math.cos(a) * r, (q % 2 ? 1 : -1) * TALL * 0.05, Math.sin(a) * r]; }; return rod(at(j), at(j + 1), 0.006, '#8f7a66', 4); }), { cast: false });
    egg.add(lid, cupHalf, crack);
    const chick = makeBird('chick', 0.52, i + 2);
    nest.g.add(egg, chick.root);
    return { egg, lid, cupHalf, crack, chick, x: x * 1.3, z };
  });
  const worm = () => { const m = solid([limb([[-0.12, -0.13, 0.02], [-0.06, 0.0, 0.03], [0, 0.0, 0.01], [0.06, -0.02, 0.03], [0.1, -0.14, 0.02]], 0.02, 0.014, '#ef8f86', { along: 14, sides: 8 })], { cast: false }); m.rotation.y = 0.8; return m; };
  const mother = makeBird('sparrow', 0.84, 6);
  mother.give('worm', worm());
  g.add(mother.root);
  const off = [NEST.x + 2.9, 2.2, CZ], perch = [NEST.x + 0.88, 1.1, NEST.z + 0.02], perch2 = [NEST.x - 0.74, 1.1, NEST.z + 0.02], off2 = [NEST.x + 2.9, 2.35, CZ - 0.2];
  return (t, w) => {
    const opens = [0, 1, 2].map((i) => w.out + i * 0.55);
    // Three visits: who is fed, and when the worm goes in. In from the right each time; the second to the other side.
    const F = w.food;
    const visits = [{ who: 1, at: F + 0.45, spot: perch, yaw: -58 }, { who: 0, at: F + 4.25, spot: perch2, yaw: 58 }, { who: 2, at: F + 7.75, spot: perch, yaw: -58 }];
    const moves = [
      { t: Math.min(w.mother - 0.1, F - 1.5), at: perch, yaw: -58, long: 1.35, arc: 0.12 },
      { t: visits[0].at + 0.75, at: off2, yaw: 60, long: 0.95, arc: 0.1 },
      { t: visits[1].at - 1.95, at: perch2, yaw: 58, long: 1.4, arc: 0.35 },
      { t: visits[1].at + 0.75, at: off2, yaw: 60, long: 1.05, arc: 0.4 },
      { t: visits[2].at - 1.6, at: perch, yaw: -58, long: 1.15, arc: 0.1 },
    ];
    const p = course({ at: off, yaw: -68 }, moves)(t);
    const feed = visits.reduce((m, v) => Math.max(m, during(t, v.at - 0.35, v.at + 0.25, 0.2)), 0);
    const done = visits[2].at + 0.7;
    mother.hold(visits.some((v, i) => t < v.at && (i === 0 || t > visits[i - 1].at + 1.2)) ? 'worm' : null);
    mother.pose(t, { ...p, scale: t > moves[0].t ? 1 : 0, bow: feed * 34, nod: feed * 26, happy: t > done ? 1 : 0, jaw: bump(t, visits.find((v) => Math.abs(t - v.at) < 0.4)?.at - 0.05 || -9, 0.3) * 0.6 });
    babies.forEach((b, i) => {
      const at = opens[i], since = t - at;
      // It rocks, a crack runs round, the lid lifts and rolls away behind, and up comes the chick.
      b.egg.rotation.z = during(t, at - 0.75, at + 0.02, 0.1) * Math.sin(t * 30) * 0.09;
      b.crack.visible = since > -0.45 && since < 0.05;
      const up = smooth(since / 0.4);
      b.lid.visible = since < 0.75;
      b.lid.position.set(up * (i === 0 ? -0.1 : i === 1 ? 0.1 : 0), up * 0.34 - smooth((since - 0.4) / 0.35) * 0.2, -up * 0.22 - smooth((since - 0.4) / 0.35) * 0.3);
      b.lid.rotation.set(-up * 1.4, 0, 0);
      const rise = pop(t, at + 0.08, 0.45);
      const fed = visits.find((v) => v.who === i), sinceFed = t - fed.at;
      const eating = sinceFed > 0 && sinceFed < 1.5;
      const hungry = since > 0.6 && !eating && t < done + 0.3 ? 0.66 + 0.34 * Math.sin(t * 7 + i * 2) : 0;
      const wantsUp = since > 0.6 && t < done ? 1 : 0;
      b.chick.pose(t, {
        x: b.x, y: 0.2 + 0.1 * rise - (1 - clamp01(rise)) * 0.1, z: b.z - 0.01, scale: since > 0.05 ? mix(0.55, 1, clamp01(rise)) : 0,
        pitch: -NEST.tilt / DEG + 4, yaw: (i === 0 ? 12 : i === 1 ? -12 : 0) + (feed && fed && Math.abs(sinceFed) < 0.5 ? (fed.spot === perch ? 42 : -42) : 0) * during(t, fed.at - 0.5, fed.at + 0.4, 0.15),
        nod: -20 * wantsUp - (Math.abs(sinceFed) < 0.4 ? 12 : 0), jaw: Math.max(hungry, during(t, fed.at - 0.4, fed.at + 0.05, 0.1)) * 1.15, hop: Math.abs(Math.sin(t * 6 + i)) * 0.045 * wantsUp, happy: eating || t > done + 0.3 ? 1 : 0, sit: 0.4,
      });
    });
  };
};

/* ---------------------------------------------------------- hello and bye -- */

const NAMES = ['sparrow', 'crow', 'weaver', 'woodpecker', 'tailorbird', 'pigeon', 'eagle'];
/** The step at the back of the stand on the first and the last page: where its top is. */
const BACK = { y: 1.12, z: -2.85 };
const riser = () => solid([
  { geometry: new THREE.CylinderGeometry(1, 1.02, BACK.y - FLOOR + 0.1, 48), matrix: place(CX + 0.22, (BACK.y + FLOOR - 0.1) / 2, BACK.z, { sx: 1.16, sz: 0.32 }), color: '#f1d6a0', shade: [0.93, 1.0] },
], { take: true });

ACTS.hello = (g) => {
  g.add(riser());
  const child = makeChild(1.06);
  g.add(child.root);
  // Four in front, three on the step behind, the big ones behind.
  const spots = { woodpecker: [0.0, 0], sparrow: [0.5, 0], tailorbird: [1.0, 0], weaver: [1.5, 0], crow: [0.22, 1], eagle: [0.84, 1], pigeon: [1.44, 1] };
  const order = ['sparrow', 'crow', 'weaver', 'woodpecker', 'tailorbird', 'pigeon', 'eagle'];
  const birds = order.map((kind, i) => {
    const bird = makeBird(kind, kind === 'eagle' ? 0.72 : kind === 'crow' || kind === 'pigeon' ? 0.62 : 0.56, i + 1);
    g.add(bird.root);
    const [x, back] = spots[kind];
    return { bird, at: [CX - 0.38 + x * 0.86, back ? BACK.y : FLOOR, back ? BACK.z + 0.08 : -1.98 + (i % 2) * 0.05], yaw: 16 - x * 26 };
  });
  return (t, w) => {
    const from = 1.15, to = -0.98, arrive = Math.max(w.walk + 2.0, w.birds - 0.1), k = clamp01((t - w.walk) / (arrive - w.walk));
    const walking = during(t, w.walk, arrive, 0.12), waves = Math.max(during(t, w.hi - 0.2, w.walk - 0.1, 0.25), during(t, w.birds + 3.0, 60, 0.3));
    const watching = during(t, w.birds, w.birds + 3.2, 0.3);
    child.stand(t, { x: mix(from, to, k), y: FLOOR, z: -1.95, yaw: -72 * walking + 22 * watching + ramp(t, arrive + 0.4, arrive + 0.8) * 8, stride: walking, turn: watching * 26, nod: -watching * 10, happy: waves > 0.8 && t % 1.6 > 0.7 });
    // The hand on the side away from the word waves.
    if (waves > 0.01) child.arm(1, mix(0.22, 2.35 + 0.32 * Math.sin(t * 9), waves), 0.25 * waves);
    birds.forEach(({ bird, at, yaw }, i) => {
      const T = w.birds - 0.55 + i * 0.4;
      const p = course({ at: [3.6, 2.7, -2.4], yaw: -68 }, [{ t: T, at, yaw, long: 1.25, arc: 0.25 }])(t);
      const land = T + 1.35;
      bird.pose(t, { ...p, scale: t > T ? 1 : 0, hop: p.fly ? 0 : (bump(t, land, 0.35) + bump(t, land + 2.2 + i * 0.12, 0.35)) * 0.12, happy: t > land + 2.1 && t < land + 2.9 ? 1 : 0, jaw: bump(t, land + 2.2 + i * 0.12, 0.35) });
    });
  };
};

ACTS.bye = (g) => {
  g.add(riser());
  const child = makeChild(1.06);
  g.add(child.root);
  const S = 0.335;
  // The high ones behind, the others in front.
  const spots = { sparrow: [-0.86, 0], woodpecker: [-0.36, 0], tailorbird: [0.3, 0], pigeon: [0.98, 0], weaver: [-0.52, 1], crow: [0.24, 1], eagle: [0.98, 1] };
  const homes = NAMES.map((kind) => {
    const set = new THREE.Group();
    const tick = ACTS[kind](set);
    const [x, back] = spots[kind];
    set.scale.setScalar(S);
    const at = [CX + x, back ? BACK.y : FLOOR, back ? BACK.z + 0.02 : -1.96];
    const down = kind === 'weaver' ? 0.2 : FLOOR;
    set.position.set(at[0] - CX * S, at[1] - down * S, at[2] - CZ * S);
    g.add(set);
    return tick;
  });
  return (t, w) => {
    const each = Math.min(0.36, (w.never + 0.2 - w.work) / 7);
    homes.forEach((tick, i) => tick.home(t + i, bump(t, w.work + i * each, 0.5)));
    // Hands behind the back, a look at the nests and a smile; then a wave to the birds.
    const wave = ramp(t, w.never + 2.2, w.never + 2.6);
    child.stand(t, { x: -0.98, y: FLOOR, z: -1.95, yaw: 26, turn: 20, nod: -2 + bump(t, w.never + 0.2, 0.7) * 6 + bump(t, w.never + 0.95, 0.7) * 6, happy: during(t, w.never + 1.4, w.never + 2.2, 0.05) > 0.5 || (wave > 0.9 && t % 1.7 > 0.9) });
    child.arm(0, 0.32, -0.75);
    child.arm(1, mix(0.32, 2.3 + 0.32 * Math.sin(t * 8.5) * wave, wave), mix(-0.75, 0.3, wave));
  };
};

/* ============================================================ components */

/**
 * How big each act is on the page, and how far it is moved: a low set is drawn
 * bigger, so every nest fills the page as well as the tall tree does. It grows
 * from the top of the stand.
 */
const FRAMES = {
  nest: { size: 1.18, x: 0.06, z: -0.16 }, chicks: { size: 1.16, x: 0.16, z: -0.16 }, sparrow: { size: 1.2, x: 0.08, z: 0 },
  woodpecker: { size: 1.12, x: 0.27, z: 0 }, tailorbird: { size: 1.06, x: 0.16, z: 0 }, pigeon: { size: 1.14, x: 0.14, z: 0 },
  weaver: { size: 1.0, x: 0.1, z: 0.06 }, crow: { size: 1.0, x: 0.06, z: 0 }, eagle: { size: 1.0, x: 0.1, z: 0 },
};

AFRAME.registerComponent('ghonsla', {
  schema: { act: { type: 'string', default: 'nest' } },

  init() {
    this.group = new THREE.Group();
    this.run = ACTS[this.data.act](this.group);
    const f = FRAMES[this.data.act];
    if (f) {
      this.group.scale.setScalar(f.size);
      this.group.position.set(CX * (1 - f.size) + f.x, FLOOR * (1 - f.size), CZ * (1 - f.size) + f.z);
    }
    this.el.setObject3D('mesh', this.group);
    this.tick();
  },

  tick() {
    for (let o = this.el.object3D; o; o = o.parent) if (!o.visible) return;
    const t = stepSeconds(), w = WORDS[this.data.act][language()];
    this.run(t, w);
    // Its own call, once, when its act says so and the voice has finished (lesson-sync.js plays the object's `sound`).
    const at = this.run.calls?.(w);
    if (at === undefined) return;
    if (t < at) this.called = false;
    else if (!this.called) {
      this.called = true;
      if (t - at < 0.4) this.el.emit('performer-calls', { id: this.el.id });
    }
  },

  highlightAnchor() { return { radius: 0.5, thickness: 0.02, opacity: 0 }; },

  remove() {
    this.group.traverse((part) => {
      if (!part.isMesh || part.userData.kept) return;
      part.geometry.dispose();
      for (const m of [part.material].flat()) if (m !== flatMaterial()) { m.map?.dispose(); m.dispose(); }
    });
    this.el.removeObject3D('mesh');
  },
});

AFRAME.registerComponent('nestground', {
  schema: {
    wide: { type: 'number', default: 1.95 },
    deep: { type: 'number', default: 0.95 },
    top: { type: 'number', default: FLOOR },
    color: { type: 'color', default: '#f6dfae' },
    /** The pale round behind: its middle, how big, and its colour. */
    light: { type: 'vec3', default: { x: 0.95, y: 1.55, z: -3.7 } },
    radius: { type: 'number', default: 2.0 },
    glow: { type: 'color', default: '#eefaff' },
  },

  init() {
    const d = this.data, group = new THREE.Group();
    group.add(solid([
      { geometry: new THREE.CylinderGeometry(1, 1, 0.1, 72), matrix: place(0, d.top - 0.05, 0, { sx: d.wide, sz: d.deep }), color: d.color },
      { geometry: new THREE.CylinderGeometry(0.985, 0.95, d.top - 0.08, 72), matrix: place(0, (d.top - 0.1) / 2, 0, { sx: d.wide, sz: d.deep }), color: '#e3c78f' },
    ], { cast: false, take: true }));
    const round1 = new THREE.Mesh(new THREE.CircleGeometry(d.radius, 80), new THREE.MeshBasicMaterial({ color: d.glow, toneMapped: false, fog: false }));
    round1.position.set(d.light.x - this.el.object3D.position.x, d.light.y, d.light.z - this.el.object3D.position.z);
    round1.userData.castShadow = false;
    round1.userData.receiveShadow = false;
    group.add(round1);
    this.el.setObject3D('mesh', group);
  },

  remove() { this.el.removeObject3D('mesh'); },
});
