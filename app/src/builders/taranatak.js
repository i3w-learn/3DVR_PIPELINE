/**
 * "Twinkle Twinkle Little Star" as a little play in a plain night sky
 * (tools/build/rhymetwinkle.js). Nothing else is in the sky.
 *
 *   taranatak   the page (one deep night blue all round), small soft stars
 *               that slowly pulse, a white cloud close by with a child in
 *               pyjamas on it, and ONE LITTLE STAR: plump, golden, smiling
 *
 * Each line of the rhyme is an act, and every act is told by the builder
 * WHEN each of its words is sung (`parts`), so the same act is played the
 * first time, again on the step that repeats two lines, and again when the
 * whole rhyme is sung:
 *
 *   twinkle   the star comes near and flares on each "twinkle" (it brightens,
 *             its points stretch, sparkles fly off), and bows at "little star"
 *   wonder    the child puts a hand to the chin; a thought cloud rises with a
 *             tiny star in it; the star tilts its head and smiles back
 *   high      a small round world slides in low, and the star climbs high over
 *             it; the child looks up, a hand shading the eyes
 *   diamond   the star turns this way and that, and a cut diamond comes out of it at
 *             "diamond"; the two shine side by side, then it melts back
 *
 * and round them: `hello` (the child floats in and waves, the small stars come
 * out, the star peeps from behind the title and winks), `ready` and `cheer`
 * (before and after the whole song), and `night` (a yawn, a blanket, a kiss, a
 * new moon).
 *
 * The solid names (STAR तारा …) are the lesson's own objects. The lines of the
 * whole song are written here, from the same letter outlines.
 *
 * Everything moves on the step's own clock (lesson-seconds.js): every headset
 * shows the same moment, and Pause holds it. The star's pictures and its shape
 * are copied from the first star, rhymestar.js, which other lessons may use.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import { seeded } from './random.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2;
const clamp = (k, a, b) => (k < a ? a : k > b ? b : k);
const clamp01 = (k) => clamp(k, 0, 1);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, eased over `soft` seconds at each end. */
const during = (t, from, to, soft = 0.4) => Math.min(smooth((t - from) / soft), smooth((to - t) / soft));
/** Up and down again, once, between two moments. */
const bell = (t, from, to) => (t <= from || t >= to ? 0 : Math.sin((Math.PI * (t - from)) / (to - from)));
/** Something that pops up: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.45) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.22 * Math.sin(Math.PI * u)); };

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}
const once = (make) => { let made = null; return () => (made ??= make()); };
function paint(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  return picture;
}
const quiet = (o) => { o.userData.castShadow = false; o.userData.receiveShadow = false; return o; };

/** One mesh of plain colours, lit by the land's lamps. */
function solid(parts, shadow = false) {
  const mesh = quiet(new THREE.Mesh(mergeParts(parts), flatMaterial()));
  mesh.userData.castShadow = shadow;
  return mesh;
}

/* ------------------------------------------------- where everything is -- */

/**
 * In metres, from the child's feet. The flat view: a thing `d` away and `x` to
 * the side is 437·x/d pixels off the middle; a height `y` is 437·(1.25 − y)/d
 * below it.
 */
const SEAT = { x: -1.12, y: 0.42, z: -2.4 };
/** The child is drawn this much bigger than its own plan (1 m standing). */
const SIZE = 1.3;
/** The star: x, y, z, metres across. */
const HOME = [1.02, 1.4, -2.6, 1.75];
const PEEP = [-0.06, 2.3, -3.2, 1.5];
const HIDE = [-1.2, 2.45, -3.5, 0.001];
/** A little further off, to leave room for the thought. */
const ASIDE = [1.2, 1.4, -2.6, 1.72];
const LOW = [1.12, 1.88, -2.6, 1.42];
const HIGH = [1.18, 2.34, -2.6, 1.2];
const BESIDE = [0.42, 1.36, -2.6, 1.42];
const BED = [0.8, 1.42, -2.6, 1.42];
const GEM = [1.77, 1.4, -2.6, 1.16];
const WORLD = [1.24, 0.53, -2.8, 0.6];
const THOUGHT = [-0.2, 1.36, -2.62];
const MOON = [2.05, 2.55, -2.95, 0.4];
/** The written lines of the whole song: their middle, and how tall a capital is. */
const VERSE = { x: -1.3, y: 2.12, z: -2.8, tall: 0.23, row: 0.4 };

/* ------------------------------------------------------------ pictures -- */

/** How thick the star is at its middle, front to back, as a share of its width. */
const STAR_FRONT = 0.135;

/** The halo: brightest just round the star, gone a little way out. Tinted by its material. */
const haloPicture = once(() => paint(256, 256, (ctx, size) => {
  const mid = size / 2;
  const g = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.42, 'rgba(255,255,255,0.6)');
  g.addColorStop(0.68, 'rgba(255,255,255,0.2)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
}));

/** A sparkle as a child draws one: a bright dot with four rays. */
const glintPicture = once(() => paint(128, 128, (ctx, size) => {
  const mid = size / 2;
  const dot = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid * 0.35);
  dot.addColorStop(0, 'rgba(255,255,255,1)');
  dot.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = dot;
  ctx.fillRect(0, 0, size, size);
  for (const [w, h] of [[size, 6], [6, size]]) {
    const ray = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
    ray.addColorStop(0, 'rgba(255,255,255,0.95)');
    ray.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = ray;
    ctx.fillRect(mid - w / 2, mid - h / 2, w, h);
  }
}));

/** A little five-pointed star in its own soft glow. */
const littleStarPicture = once(() => paint(128, 128, (ctx, size) => {
  const mid = size / 2;
  const glow = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
  glow.addColorStop(0, 'rgba(255,236,150,0.75)');
  glow.addColorStop(0.5, 'rgba(255,214,100,0.22)');
  glow.addColorStop(1, 'rgba(255,214,100,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 ? 17 : 38, a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(mid + Math.cos(a) * r, mid + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#ffd94a';
  ctx.stroke();
  ctx.fillStyle = '#fff6c0';
  ctx.fill();
}));

/**
 * The light on the gold star, painted on a ball: cream where it faces the
 * light (up and to the left), yellow across the front, deep orange at the rim.
 */
const goldLight = once(() => paint(256, 256, (ctx, size) => {
  ctx.fillStyle = '#e06f0a';
  ctx.fillRect(0, 0, size, size);
  const g = ctx.createRadialGradient(size * 0.41, size * 0.35, 0, size * 0.5, size * 0.5, size * 0.5);
  g.addColorStop(0, '#fffbd0');
  g.addColorStop(0.2, '#ffec6e');
  g.addColorStop(0.55, '#ffcf2e');
  g.addColorStop(0.8, '#fba91c');
  g.addColorStop(1, '#e8780c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const shine = ctx.createRadialGradient(size * 0.3, size * 0.24, 0, size * 0.3, size * 0.24, size * 0.14);
  shine.addColorStop(0, 'rgba(255,255,255,0.85)');
  shine.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = shine;
  ctx.fillRect(0, 0, size, size);
}));

/** The light in the diamond: white in front, ice blue round it, with sharp streaks so each cut face is its own shade. */
const iceLight = once(() => paint(256, 256, (ctx, size) => {
  const mid = size / 2;
  ctx.fillStyle = '#3f7fd8';
  ctx.fillRect(0, 0, size, size);
  const g = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.3, '#e6f5ff');
  g.addColorStop(0.6, '#a6d4ff');
  g.addColorStop(0.85, '#5c9cec');
  g.addColorStop(1, '#3f7fd8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const random = seeded(77);
  for (let i = 0; i < 16; i += 1) {
    const a = random() * TAU, r = (0.34 + random() * 0.6) * mid, wide = 0.12 + random() * 0.3, deep = 14 + random() * 44;
    ctx.fillStyle = ['rgba(255,255,255,0.8)', 'rgba(150,240,255,0.7)', 'rgba(255,180,230,0.55)', 'rgba(60,110,220,0.6)'][i % 4];
    ctx.beginPath();
    ctx.moveTo(mid + Math.cos(a) * r, mid + Math.sin(a) * r);
    ctx.lineTo(mid + Math.cos(a + wide) * (r + deep), mid + Math.sin(a + wide) * (r + deep));
    ctx.lineTo(mid + Math.cos(a - wide) * (r + deep), mid + Math.sin(a - wide) * (r + deep));
    ctx.fill();
  }
}));

/** An eye: big, dark and shiny, warm brown low down, with two white lights in it. */
const eyePicture = once(() => paint(128, 160, (ctx, w, h) => {
  ctx.beginPath();
  ctx.ellipse(w / 2, h / 2, w * 0.44, h * 0.46, 0, 0, TAU);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#160a04');
  g.addColorStop(0.55, '#2b1407');
  g.addColorStop(1, '#8a4a1c');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(w * 0.36, h * 0.3, w * 0.17, 0, TAU); ctx.fill();
  ctx.globalAlpha = 0.92;
  ctx.beginPath(); ctx.arc(w * 0.66, h * 0.68, w * 0.075, 0, TAU); ctx.fill();
}));

/** A shut eye, asleep: a curve like a smile. Turned upside down it is a happy wink. */
const lidPicture = once(() => paint(128, 64, (ctx) => {
  ctx.lineCap = 'round';
  ctx.lineWidth = 13;
  ctx.strokeStyle = '#2b1407';
  ctx.beginPath(); ctx.moveTo(14, 16); ctx.quadraticCurveTo(64, 72, 114, 16); ctx.stroke();
}));

/** The mouth at rest: a smile. */
const smilePicture = once(() => paint(128, 64, (ctx) => {
  ctx.lineCap = 'round';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#6a2a0c';
  ctx.beginPath(); ctx.moveTo(12, 12); ctx.quadraticCurveTo(64, 76, 116, 12); ctx.stroke();
}));

/** The mouth open to sing: dark inside, a pink tongue, smiling at the corners. */
const mouthPicture = once(() => paint(128, 128, (ctx) => {
  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(10, 30);
    ctx.quadraticCurveTo(64, 14, 118, 30);
    ctx.bezierCurveTo(116, 130, 12, 130, 10, 30);
    ctx.closePath();
  };
  ctx.save();
  shape();
  ctx.clip();
  const inside = ctx.createLinearGradient(0, 14, 0, 124);
  inside.addColorStop(0, '#5a1010');
  inside.addColorStop(1, '#8e2222');
  ctx.fillStyle = inside;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#ff8794';
  ctx.beginPath(); ctx.ellipse(64, 112, 36, 26, 0, 0, TAU); ctx.fill();
  ctx.restore();
  shape();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#6a2a0c';
  ctx.stroke();
}));

/** A rosy cheek. */
const cheekPicture = once(() => paint(64, 64, (ctx, size) => {
  const mid = size / 2;
  const g = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
  g.addColorStop(0, 'rgba(255,96,116,0.85)');
  g.addColorStop(0.55, 'rgba(255,110,126,0.5)');
  g.addColorStop(1, 'rgba(255,120,136,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
}));

/**
 * A plump five-pointed star, one metre across: its points and the dips
 * between them rounded off, and its front and back blown out like a cushion.
 */
const starShape = once(() => {
  const AROUND = 120, RINGS = 9, OUT = 0.5, IN = 0.285;
  const fifth = TAU / 5, S = Math.sin(fifth / 2), C = Math.cos(fifth / 2);
  // How far the edge is from the middle, going round: first as a star with straight edges…
  let edge = new Float32Array(AROUND);
  for (let i = 0; i < AROUND; i += 1) {
    let a = ((i / AROUND) * TAU) % fifth;
    if (a > fifth / 2) a = fifth - a;
    edge[i] = (OUT * IN * S) / (IN * S * Math.cos(a) + (OUT - IN * C) * Math.sin(a));
  }
  // …then smoothed, twice, which rounds the points and the dips.
  for (let pass = 0; pass < 2; pass += 1) {
    const next = new Float32Array(AROUND);
    for (let i = 0; i < AROUND; i += 1) {
      const at = (k) => edge[(i + k + AROUND) % AROUND];
      next[i] = (at(-2) + 2 * at(-1) + 3 * at(0) + 2 * at(1) + at(2)) / 9;
    }
    edge = next;
  }
  const most = Math.max(...edge);

  const places = [];
  const ring = (k, side) => {
    const t = Math.sin((k / RINGS) * (Math.PI / 2));
    const z = side * STAR_FRONT * Math.sqrt(Math.max(0, 1 - t * t));
    for (let i = 0; i < AROUND; i += 1) {
      const a = Math.PI / 2 + (i / AROUND) * TAU, r = (edge[i] / most) * OUT * t;
      places.push(Math.cos(a) * r, Math.sin(a) * r, z);
    }
  };
  // The front: its middle, then ring after ring out to the rim. The back: the same, sharing the rim.
  places.push(0, 0, STAR_FRONT);
  for (let k = 1; k <= RINGS; k += 1) ring(k, 1);
  const backMiddle = places.length / 3;
  places.push(0, 0, -STAR_FRONT);
  for (let k = 1; k < RINGS; k += 1) ring(k, -1);

  const index = [];
  const front = (k, i) => 1 + (k - 1) * AROUND + (i % AROUND);
  const back = (k, i) => (k === RINGS ? front(k, i) : backMiddle + 1 + (k - 1) * AROUND + (i % AROUND));
  for (let i = 0; i < AROUND; i += 1) {
    index.push(0, front(1, i), front(1, i + 1));
    index.push(backMiddle, back(1, i + 1), back(1, i));
    for (let k = 1; k < RINGS; k += 1) {
      index.push(front(k, i), front(k + 1, i), front(k + 1, i + 1), front(k, i), front(k + 1, i + 1), front(k, i + 1));
      index.push(back(k, i), back(k + 1, i + 1), back(k + 1, i), back(k, i), back(k, i + 1), back(k + 1, i + 1));
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
});

/** Soft rays of light, going round: for the star and the diamond shining together. */
const raysPicture = once(() => paint(512, 512, (ctx, size) => {
  const mid = size / 2;
  ctx.translate(mid, mid);
  for (let i = 0; i < 14; i += 1) {
    const long = mid * (i % 2 ? 0.98 : 0.74), wide = i % 2 ? 0.075 : 0.05;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, long);
    g.addColorStop(0, 'rgba(255,255,255,0.85)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.4)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.arc(0, 0, long, (i / 14) * TAU - wide, (i / 14) * TAU + wide);
    ctx.closePath(); ctx.fill();
  }
}));

/** The small round world: blue sea, green lands, two white caps. A child's drawing of it, not a map. */
const worldPicture = once(() => paint(1024, 512, (ctx, w, h) => {
  ctx.fillStyle = '#3fa4ee'; ctx.fillRect(0, 0, w, h);
  const land = (x, y, blobs) => {
    for (const shift of [-w, 0, w]) {
      ctx.beginPath();
      for (const [dx, dy, rx, ry] of blobs) { ctx.moveTo(x + dx + rx + shift, y + dy); ctx.ellipse(x + dx + shift, y + dy, rx, ry, 0, 0, TAU); }
      ctx.fill();
    }
  };
  const lands = [
    [130, 190, [[0, 0, 70, 52], [50, 40, 46, 40], [40, 120, 40, 62], [-40, -36, 44, 30]]],
    [420, 210, [[0, 0, 76, 58], [30, 84, 50, 66], [70, -50, 60, 34], [-46, 26, 40, 34]]],
    [700, 180, [[0, 0, 96, 54], [80, 30, 54, 44], [40, 70, 36, 44]]],
    [860, 340, [[0, 0, 58, 36], [36, 14, 34, 28]]],
  ];
  ctx.fillStyle = '#a5e27a'; ctx.save(); ctx.translate(0, -5); lands.forEach((l) => land(...l)); ctx.restore();
  ctx.fillStyle = '#5cc258'; lands.forEach((l) => land(...l));
  ctx.fillStyle = '#f7fbff'; ctx.fillRect(0, 0, w, 34); ctx.fillRect(0, h - 34, w, 34);
}));

/** A little heart, for the kiss. */
const heartPicture = once(() => paint(128, 128, (ctx) => {
  ctx.fillStyle = '#ff7d9c';
  ctx.beginPath(); ctx.moveTo(64, 112);
  ctx.bezierCurveTo(-14, 62, 20, 6, 64, 40); ctx.bezierCurveTo(108, 6, 142, 62, 64, 112);
  ctx.fill();
}));

/* --------------------------------------------------------- small makers -- */

const cardShape = once(() => new THREE.PlaneGeometry(1, 1));
/** A flat painted piece of the star's face. */
function card(picture, wide, high) {
  const mesh = quiet(new THREE.Mesh(cardShape(), new THREE.MeshBasicMaterial({ map: picture, transparent: true, depthWrite: false, toneMapped: false, fog: false })));
  mesh.scale.set(wide, high, 1);
  mesh.userData.wide = wide; mesh.userData.high = high;
  return mesh;
}
function sprite(picture, color = '#ffffff', add = true) {
  const s = quiet(new THREE.Sprite(new THREE.SpriteMaterial({
    map: picture, color, transparent: true, depthWrite: false, toneMapped: false, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
  })));
  s.visible = false;
  return s;
}
/** Show a sprite at a place, this big and this strong. */
function shine(s, x, y, z, size, strength) {
  s.visible = strength > 0.004 && size > 0.004;
  s.position.set(x, y, z); s.scale.set(size, size, 1);
  s.material.opacity = clamp01(strength);
}

/** The small stars all round: `count` of them, drawn as one, each brightened and dimmed by its own beat. */
function smallStars(picture, count, size, seed, colors, away) {
  const random = seeded(seed);
  const at = [];
  while (at.length < count) {
    const round = (random() * 2 - 1) * Math.PI, up = -0.42 + random() * 1.75;
    const deg = [round * 57.3, up * 57.3];
    // None behind the words, and none crowding the star's own place.
    if (away.some(([a, b, c, d]) => deg[0] > a && deg[0] < b && deg[1] > c && deg[1] < d)) continue;
    const R = 13;
    if (at.some((o) => Math.hypot(o.x - Math.sin(round) * Math.cos(up) * R, o.y - Math.sin(up) * R, o.z + Math.cos(round) * Math.cos(up) * R) < size * 1.6)) continue;
    at.push({ x: Math.sin(round) * Math.cos(up) * R, y: Math.sin(up) * R, z: -Math.cos(round) * Math.cos(up) * R, beat: 0.9 + random() * 1.1, phase: random() * TAU, come: random(), color: new THREE.Color(colors[Math.floor(random() * colors.length)]) });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const points = quiet(new THREE.Points(geometry, new THREE.PointsMaterial({
    map: picture, size, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending,
  })));
  points.frustumCulled = false;
  points.renderOrder = -5;
  points.userData.stars = at;
  return points;
}

/* ------------------------------------------------------------ the child -- */

const SKIN = '#cd8d5b', HAIR = '#2a1710', INK = '#3a2414', CLOTH = '#ff6b66', CREAM = '#fff1d6';

/** A face's pieces, each its own mesh so it can be shown or hidden. `r` is the head's half-width. */
function face(r) {
  const f = {};
  const wide = r * 0.37, y = -r * 0.1, z = r * 0.88;
  const arc = (s, turn, lift = 0) => ({ geometry: new THREE.TorusGeometry(r * 0.13, r * 0.034, 6, 14, Math.PI), matrix: place(s * wide, y + lift, z + r * 0.035, { rz: turn }), color: INK });
  f.open = new THREE.Group();
  f.open.add(solid([-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 0.215, 16, 12), matrix: place(s * wide, y, z - r * 0.09, { sz: 0.55 }), color: '#ffffff' }))));
  f.middles = solid([-1, 1].flatMap((s) => [
    { geometry: new THREE.SphereGeometry(r * 0.138, 14, 10), matrix: place(s * wide * 0.96, y - r * 0.01, z + r * 0.015, { sz: 0.55 }), color: '#22140e' },
    { geometry: new THREE.SphereGeometry(r * 0.046, 8, 6), matrix: place(s * wide * 0.96 + r * 0.045, y + r * 0.05, z + r * 0.08), color: '#ffffff' },
  ]));
  f.open.add(f.middles);
  f.reach = r * 0.065;
  f.happy = solid([-1, 1].map((s) => arc(s, 0, -r * 0.05)));
  f.sleep = solid([-1, 1].map((s) => arc(s, Math.PI, r * 0.03)));
  f.smile = solid([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.036, 6, 20, Math.PI), matrix: place(0, y - r * 0.28, z + r * 0.02, { rz: Math.PI }), color: '#8a2a1c' }]);
  f.laugh = solid([
    { geometry: new THREE.CircleGeometry(r * 0.25, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.27, z + r * 0.02), color: '#6a1814' },
    { geometry: new THREE.CircleGeometry(r * 0.13, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.42, z + r * 0.03, { sy: 0.55 }), color: '#f27a84' },
  ]);
  f.oh = solid([{ geometry: new THREE.CircleGeometry(r * 0.1, 18), matrix: place(0, y - r * 0.4, z + r * 0.02, { sy: 1.15 }), color: '#6a1814' }]);
  f.yawn = solid([
    { geometry: new THREE.CircleGeometry(r * 0.2, 22), matrix: place(0, y - r * 0.44, z + r * 0.02, { sy: 1.12 }), color: '#6a1814' },
    { geometry: new THREE.CircleGeometry(r * 0.12, 16), matrix: place(0, y - r * 0.54, z + r * 0.03, { sy: 0.6 }), color: '#f27a84' },
  ]);
  f.cheeks = solid([-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 0.13, 12, 8), matrix: place(s * wide * 1.72, y - r * 0.27, z - r * 0.17, { sz: 0.4 }), color: '#f58a7c' })));
  return f;
}
function look(who, eyes, mouth) {
  for (const e of ['open', 'happy', 'sleep']) who.face[e].visible = e === eyes;
  for (const m of ['smile', 'laugh', 'oh', 'yawn']) who.face[m].visible = m === mouth;
}

/** A soft cone that flops over to one side: the night cap. */
function floppy(r, h) {
  const g = new THREE.ConeGeometry(r, h, 24, 12, true);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i += 1) {
    const u = p.getY(i) / h + 0.5;
    p.setXYZ(i, p.getX(i) * (1 + 0.5 * Math.sin(Math.PI * u) * u) - 0.3 * u * u, p.getY(i) - 0.62 * h * u * u * u, p.getZ(i) * (1 + 0.5 * Math.sin(Math.PI * u) * u));
  }
  g.computeVertexNormals();
  return g;
}

const DOWN = new THREE.Vector3(0, -1, 0);
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3();
const UPPER = 0.155, FORE = 0.185;

/**
 * A child in pyjamas and a night cap, made like a soft toy: the same big round
 * head and kind face as the children of the festivals lesson. The arms bend at
 * the elbow and the legs at the hip, so it can sit, think, shade its eyes and
 * lie down. Its group's place is the seat; it faces the viewer.
 */
function sleeper() {
  const group = new THREE.Group(), body = new THREE.Group();
  group.scale.setScalar(SIZE);
  group.add(body);
  // Pyjamas: a round-bottomed shirt, a cream collar, three buttons, a pocket star.
  body.add(solid([
    { geometry: new THREE.CylinderGeometry(0.098, 0.165, 0.34, 26), matrix: place(0, 0.41, 0), color: CLOTH, shade: [0.84, 1.04] },
    { geometry: new THREE.SphereGeometry(0.165, 24, 12), matrix: place(0, 0.245, 0, { sy: 0.5 }), color: CLOTH, shade: [0.7, 0.9] },
    { geometry: new THREE.SphereGeometry(0.1, 18, 10), matrix: place(0, 0.58, 0, { sy: 0.44 }), color: CLOTH },
    { geometry: new THREE.TorusGeometry(0.075, 0.026, 8, 22), matrix: place(0, 0.598, 0.006, { rx: Math.PI / 2 }), color: CREAM },
    ...[0, 1, 2].map((i) => ({ geometry: new THREE.SphereGeometry(0.016, 10, 8), matrix: place(0, 0.33 + i * 0.075, 0.154 - i * 0.0165), color: CREAM })),
  ], true));
  const legs = [-1, 1].map((s) => {
    const hip = new THREE.Group();
    hip.position.set(s * 0.078, 0.235, 0.03);
    hip.add(solid([
      { geometry: new THREE.CapsuleGeometry(0.062, 0.15, 4, 12), matrix: place(0, -0.1, 0), color: CLOTH, shade: [0.88, 1.02] },
      { geometry: new THREE.TorusGeometry(0.05, 0.018, 8, 18), matrix: place(0, -0.205, 0, { rx: Math.PI / 2 }), color: CREAM },
      { geometry: new THREE.SphereGeometry(0.058, 14, 10), matrix: place(0, -0.245, 0.028, { sy: 0.68, sz: 1.4 }), color: SKIN },
    ], true));
    body.add(hip);
    return hip;
  });

  const head = new THREE.Group();
  head.position.set(0, 0.6, 0);
  body.add(head);
  const R = 0.2, hy = 0.185;
  const skull = new THREE.Group();
  skull.position.y = hy;
  head.add(skull);
  skull.add(solid([
    { geometry: new THREE.SphereGeometry(R, 36, 26), matrix: place(0, 0, 0, { sy: 0.96, sz: 0.95 }), color: SKIN, shade: [0.88, 1.06] },
    ...[-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(0.042, 12, 8), matrix: place(s * 0.196, -0.025, 0, { sx: 0.6 }), color: SKIN })),
    { geometry: new THREE.SphereGeometry(R * 1.035, 30, 14, 0, TAU, 0, Math.PI * 0.53), matrix: place(0, 0, -0.004, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: HAIR, shade: [0.9, 1.5] },
    ...[[-0.085, 0.09, 0.13, 0.5], [0, 0.1, 0.145, 0], [0.085, 0.09, 0.13, -0.5]].map(([x, y, z, rz]) => ({ geometry: new THREE.SphereGeometry(0.056, 14, 10), matrix: place(x, y, z, { sx: 1.1, sy: 0.72, sz: 0.55, rz }), color: HAIR, shade: [0.95, 1.5] })),
  ], true));
  const cap = floppy(0.178, 0.34);
  skull.add(solid([
    { geometry: cap, matrix: place(0, 0.26, -0.035, { rx: -0.2 }), color: '#7b6cf0', shade: [0.85, 1.12] },
    { geometry: new THREE.TorusGeometry(0.17, 0.036, 10, 30), matrix: place(0, 0.115, -0.012, { rx: Math.PI / 2 - 0.2 }), color: CREAM },
    { geometry: new THREE.SphereGeometry(0.05, 14, 10), matrix: place(-0.3, 0.215, -0.07), color: CREAM },
  ], true));
  const f = face(R);
  for (const m of [f.open, f.happy, f.sleep, f.smile, f.laugh, f.oh, f.yawn, f.cheeks]) skull.add(m);

  // Arms, in two pieces that `reach` lays out from the shoulder to wherever the hand is wanted.
  const arms = [-1, 1].map((s) => {
    const upper = new THREE.Group(), fore = new THREE.Group();
    upper.position.set(s * 0.112, 0.545, 0.01);
    upper.add(solid([{ geometry: new THREE.CapsuleGeometry(0.049, UPPER - 0.01, 4, 12), matrix: place(0, -UPPER / 2, 0), color: CLOTH, shade: [0.92, 1.03] }], true));
    fore.add(solid([
      { geometry: new THREE.CapsuleGeometry(0.046, FORE - 0.09, 4, 12), matrix: place(0, -(FORE - 0.05) / 2, 0), color: CLOTH, shade: [0.94, 1.03] },
      { geometry: new THREE.TorusGeometry(0.04, 0.016, 8, 16), matrix: place(0, -FORE + 0.045, 0, { rx: Math.PI / 2 }), color: CREAM },
      { geometry: new THREE.SphereGeometry(0.05, 14, 10), matrix: place(0, -FORE, 0), color: SKIN },
    ], true));
    body.add(upper, fore);
    return { upper, fore, s };
  });
  return { group, body, head, skull, face: f, legs, arms, hands: [new THREE.Vector3(), new THREE.Vector3()], bend: [new THREE.Vector3(), new THREE.Vector3()] };
}
/** A place on the head (from the middle of the skull), in the body's own plan, as the head is now turned. */
function onHead(who, x, y, z, out) {
  return out.set(x, y + 0.185, z).applyEuler(who.head.rotation).add(who.head.position);
}
/** Lay both arms out so that each hand is at `who.hands[i]`, the elbow pushed towards `who.bend[i]`. */
function layArms(who) {
  who.arms.forEach(({ upper, fore }, i) => {
    A.copy(upper.position);
    B.copy(who.hands[i]).sub(A);
    const far = clamp(B.length(), 0.06, UPPER + FORE - 0.002);
    B.normalize();
    const along = (UPPER * UPPER - FORE * FORE + far * far) / (2 * far);
    const off = Math.sqrt(Math.max(0, UPPER * UPPER - along * along));
    C.copy(who.bend[i]).addScaledVector(B, -C.dot(B)).normalize();
    D.copy(A).addScaledVector(B, along).addScaledVector(C, off); // the elbow
    fore.position.copy(D);
    A.addScaledVector(B, far); // the hand
    fore.quaternion.setFromUnitVectors(DOWN, C.copy(A).sub(D).normalize());
    upper.quaternion.setFromUnitVectors(DOWN, C.copy(D).sub(upper.position).normalize());
  });
}

/* ------------------------------------------------------------ the props -- */

/** A cloud of soft balls: `puffs` are [x, y, z, half-width, height share]. */
function cloud(puffs, color = '#f3f5ff', shade = [0.74, 1.05], shadow = false) {
  const mesh = solid(puffs.map(([x, y, z, r, tall = 0.72, long = 1]) => ({ geometry: new THREE.SphereGeometry(r, 26, 18), matrix: place(x, y, z, { sy: tall, sx: long }), color, shade })));
  mesh.userData.receiveShadow = shadow;
  return mesh;
}

/** A cut diamond, one metre across: a table, a crown of facets, a point below. Flat faces, so each catches its own light. */
function cutDiamond() {
  const N = 8, T = [], G = [], P = [];
  for (let i = 0; i < N; i += 1) {
    const a = (i / N) * TAU, b = ((i + 0.5) / N) * TAU;
    T.push([Math.cos(a) * 0.3, 0.3, Math.sin(a) * 0.3]);
    G.push([Math.cos(b) * 0.5, 0.07, Math.sin(b) * 0.5]);
  }
  const tri = (a, b, c) => P.push(...a, ...c, ...b);
  for (let i = 0; i < N; i += 1) {
    const j = (i + 1) % N;
    tri([0, 0.3, 0], T[i], T[j]);
    tri(T[i], G[i], T[j]);
    tri(T[j], G[i], G[j]);
    tri(G[i], [0, -0.52, 0], G[j]);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geometry.computeVertexNormals();
  const group = new THREE.Group();
  group.add(quiet(new THREE.Mesh(geometry, new THREE.MeshMatcapMaterial({ matcap: iceLight(), color: new THREE.Color(1.18, 1.14, 1.1), toneMapped: false, fog: false, flatShading: true, side: THREE.DoubleSide }))));
  group.add(quiet(new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 4), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, fog: false, toneMapped: false }))));
  return group;
}

/** The new moon: a bright crescent of radius 1, thick, open to the upper left. */
function crescent() {
  const d = 0.42, r2 = 0.8, x = (d * d + 1 - r2 * r2) / (2 * d), y = Math.sqrt(1 - x * x);
  const a = Math.atan2(y, x), low = Math.atan2(-y, x - d), high = Math.atan2(y, x - d) - TAU;
  const s = new THREE.Shape();
  for (let i = 0; i <= 40; i += 1) { const t = a + (i / 40) * (TAU - 2 * a); s[i ? 'lineTo' : 'moveTo'](Math.cos(t), Math.sin(t)); }
  for (let i = 1; i <= 40; i += 1) { const t = low + (i / 40) * (high - low); s.lineTo(d + Math.cos(t) * r2, Math.sin(t) * r2); }
  s.closePath();
  return quiet(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3 }), new THREE.MeshMatcapMaterial({ matcap: moonLight(), toneMapped: false, fog: false })));
}
const moonLight = once(() => paint(128, 128, (ctx, size) => {
  const g = ctx.createRadialGradient(size * 0.45, size * 0.4, 0, size * 0.5, size * 0.5, size * 0.5);
  g.addColorStop(0, '#fffdf0'); g.addColorStop(0.7, '#fff0b8'); g.addColorStop(1, '#e3c477');
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
}));

/* ---------------------------------------------------- the written lines -- */

const PALE = '#fff6dc', GOLD = '#ffcf33';
/** The song's lines, a row at a time; the key word between stars is gold. */
const LINES = {
  title: ['*Twinkle Twinkle*', '*Little Star*'],
  twinkle: ['*Twinkle, twinkle,*', 'little star,'],
  wonder: ['How I *wonder*', 'what you are!'],
  high: ['Up above the', 'world so *high,*'],
  diamond: ['Like a *diamond*', 'in the sky.'],
};

/** One character of the outlines as flat shapes, `pen` along the row, in em. Those the file lacks are made from what it has. */
function shapesOf(font, char, pen) {
  const path = new THREE.ShapePath(), k = 1 / font.unitsPerEm;
  const dot = (x, y, r) => { path.moveTo(x + r, y); for (let i = 1; i <= 16; i += 1) path.lineTo(x + r * Math.cos((-i / 16) * TAU), y + r * Math.sin((-i / 16) * TAU)); };
  if (char === '.') { dot(pen + 0.13, 0.06, 0.07); return [path.toShapes(false), 0.27]; }
  if (char === '!') {
    dot(pen + 0.14, 0.06, 0.07);
    path.moveTo(pen + 0.07, 0.72); path.lineTo(pen + 0.21, 0.72); path.lineTo(pen + 0.18, 0.21); path.lineTo(pen + 0.1, 0.21); path.lineTo(pen + 0.07, 0.72);
    return [path.toShapes(false), 0.3];
  }
  // A comma is an apostrophe let down to the line.
  const glyph = font.glyphs[char === ',' ? "'" : char];
  if (!glyph) return [[], 0.26];
  const x = (v) => v * k + pen, y = (v) => -v * k - (char === ',' ? 0.58 : 0);
  for (const c of glyph.commands) {
    if (c[0] === 'M') path.moveTo(x(c[1]), y(c[2]));
    else if (c[0] === 'L') path.lineTo(x(c[1]), y(c[2]));
    else if (c[0] === 'Q') path.quadraticCurveTo(x(c[1]), y(c[2]), x(c[3]), y(c[4]));
    else if (c[0] === 'C') path.bezierCurveTo(x(c[1]), y(c[2]), x(c[3]), y(c[4]), x(c[5]), y(c[6]));
  }
  return [path.toShapes(false), glyph.advance * k + 0.03];
}
/** A line of the song in solid letters, its rows centred one under the other. */
function writing(font, rows) {
  const group = new THREE.Group();
  const inks = { [PALE]: [], [GOLD]: [] };
  const em = VERSE.tall / 0.714;
  rows.forEach((row, n) => {
    let pen = 0, ink = PALE;
    const here = [];
    for (const char of row) {
      if (char === '*') { ink = ink === PALE ? GOLD : PALE; continue; }
      const [shapes, wide] = shapesOf(font, char, pen);
      if (shapes.length) here.push([shapes, ink]);
      pen += wide;
    }
    for (const [shapes, color] of here) {
      const g = new THREE.ExtrudeGeometry(shapes, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.016, bevelSegments: 1, curveSegments: 6 });
      inks[color].push({ geometry: g, matrix: new THREE.Matrix4().makeScale(em, em, em).multiply(new THREE.Matrix4().makeTranslation(-pen / 2, ((rows.length - 1) / 2 - n) * (VERSE.row / em), 0)), color });
    }
  });
  for (const [color, parts] of Object.entries(inks)) {
    if (!parts.length) continue;
    const letters = mergeParts(parts), way = letters.getAttribute('normal'), dye = letters.getAttribute('color');
    const front = new THREE.Color(color), side = new THREE.Color(color === GOLD ? '#a5660a' : '#6c79bd');
    for (let i = 0; i < way.count; i += 1) { const c = way.getZ(i) > 0.5 ? front : side; dye.setXYZ(i, c.r, c.g, c.b); }
    const mesh = quiet(new THREE.Mesh(letters, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false })));
    group.add(mesh);
  }
  group.visible = false;
  return group;
}

/* ------------------------------------------------------------- the play -- */

AFRAME.registerComponent('taranatak', {
  schema: {
    /**
     * What is played on each step, in order: a list of acts,
     *   { act, from, to, words: [[from, to], …], written, big }
     * `words` are the moments the act goes by (see each act below), `written`
     * writes the line up, `big` plays it a little bigger.
     */
    parts: { type: 'string', default: '[]' },
    /** The sung notes of each step, [[from, to, how wide the mouth opens], …], by the step's number. */
    notes: { type: 'string', default: '{}' },
    /** The page: the night, and the shade darker it goes at "good night". */
    night: { type: 'color', default: '#1b2a78' },
    late: { type: 'color', default: '#141f5c' },
  },

  init() {
    this.parts = JSON.parse(this.data.parts);
    this.notes = JSON.parse(this.data.notes);
    const root = new THREE.Group();
    this.el.setObject3D('mesh', root);

    // The page.
    this.night = new THREE.Color(this.data.night); this.late = new THREE.Color(this.data.late);
    this.page = quiet(new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), new THREE.MeshBasicMaterial({ color: this.night, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })));
    this.page.renderOrder = -9;
    this.page.frustumCulled = false;
    root.add(this.page);
    const words = [-48, -3, -3, 36], moon = [24, 46, 12, 36], edge = [48, 62, -30, 45];
    this.skies = [
      smallStars(haloPicture(), 240, 0.3, 5, ['#ffffff', '#dfe8ff', '#fff0c0'], [words, moon]),
      smallStars(littleStarPicture(), 46, 0.85, 12, ['#ffffff', '#ffeeb8'], [words, [4, 46, -26, 36], edge]),
    ];
    root.add(...this.skies);

    // The cloud: a soft seat with a rounded arm at each end, and puffs in front.
    this.ride = new THREE.Group();
    this.ride.position.set(SEAT.x, SEAT.y, SEAT.z);
    root.add(this.ride);
    this.cloud = cloud([
      [0, -0.2, 0, 0.62, 0.34, 1.35], [-0.72, -0.1, -0.05, 0.3, 0.78], [0.76, -0.11, -0.05, 0.29, 0.76],
      [-0.98, -0.2, 0, 0.2, 0.7], [1.0, -0.2, 0, 0.19, 0.7],
      [-0.42, -0.24, 0.2, 0.28, 0.66], [0, -0.27, 0.26, 0.29, 0.6], [0.42, -0.25, 0.2, 0.28, 0.64],
      [-0.4, -0.02, -0.36, 0.3, 0.62], [0.06, 0.0, -0.42, 0.34, 0.62], [0.46, -0.03, -0.36, 0.28, 0.62],
    ], '#eef1ff', [0.68, 1.08], true);
    this.ride.add(this.cloud);

    this.kid = sleeper();
    this.ride.add(this.kid.group);
    // The blanket: it lies over the child from the feet, and is drawn up to the chest.
    this.blanket = new THREE.Group();
    this.blanket.add(solid([
      { geometry: new THREE.SphereGeometry(1, 34, 22), matrix: place(-0.33, 0, 0, { sx: 0.46, sy: 0.27, sz: 0.36 }), color: '#8b7cf6', shade: [0.72, 1.08] },
      { geometry: new THREE.TorusGeometry(0.2, 0.036, 10, 30), matrix: place(-0.64, 0, 0, { ry: Math.PI / 2, sy: 1.0, sx: 1.3 }), color: CREAM },
      ...[[-0.5, 0.1], [-0.33, 0.14], [-0.17, 0.08], [-0.42, -0.03], [-0.24, -0.02]].map(([x, y]) => {
        const u = (x + 0.33) / 0.46, v = y / 0.27;
        return { geometry: new THREE.SphereGeometry(0.026, 10, 8), matrix: place(x, y, 0.36 * Math.sqrt(1 - u * u - v * v), { sz: 0.5 }), color: '#ffe07a' };
      }),
    ], false));
    this.ride.add(this.blanket);

    this.makeStar(root);

    // The world: a ball, and two little clouds that stand off it.
    this.world = new THREE.Group();
    this.ball = quiet(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshStandardMaterial({ map: worldPicture(), roughness: 0.85, emissive: '#ffffff', emissiveMap: worldPicture(), emissiveIntensity: 0.28 })));
    this.ball.rotation.x = 0.35;
    this.airs = new THREE.Group();
    this.airs.add(cloud([[-0.62, 0.42, 0.8, 0.17], [-0.42, 0.46, 0.86, 0.21], [-0.22, 0.41, 0.92, 0.16]], '#ffffff', [0.86, 1.05]), cloud([[0.36, -0.2, 0.98, 0.14], [0.54, -0.17, 0.92, 0.18], [0.72, -0.21, 0.82, 0.13]], '#ffffff', [0.86, 1.05]));
    this.worldGlow = sprite(haloPicture(), '#6fc3ff');
    this.world.add(this.ball, this.airs);
    root.add(this.worldGlow, this.world);

    // The diamond, its light, and the rays behind it and the star.
    this.gem = cutDiamond();
    this.gemGlow = sprite(haloPicture(), '#9fd4ff');
    this.rays = [sprite(raysPicture(), '#ffdf8a'), sprite(raysPicture(), '#bfe4ff')];
    this.gemGlints = [[-0.42, 0.16], [0.34, 0.3], [0.1, -0.2], [0.5, 0.02], [-0.12, 0.36]].map(([x, y], i) => { const s = sprite(glintPicture()); s.userData = { x, y, i }; root.add(s); return s; });
    root.add(this.gemGlow, ...this.rays, this.gem);

    // The thought: three puffs from the child's head to a soft cloud, a tiny star and little dots in it.
    this.thought = new THREE.Group();
    this.thought.position.set(...THOUGHT);
    this.thought.add(cloud([[-0.24, 0, 0, 0.19, 0.86], [0.02, 0.07, -0.01, 0.25, 0.84], [0.27, 0.01, 0, 0.19, 0.86], [-0.1, -0.09, 0, 0.19, 0.8], [0.14, -0.09, 0, 0.2, 0.8]], '#e9eeff', [0.86, 1.06]));
    this.idea = quiet(new THREE.Mesh(starShape(), new THREE.MeshMatcapMaterial({ matcap: goldLight(), toneMapped: false, fog: false })));
    this.idea.position.set(0.02, 0.03, 0.3);
    this.ideaDots = solid([-0.24, 0.27].map((x) => ({ geometry: new THREE.SphereGeometry(0.03, 12, 8), matrix: place(x, 0.0, 0.215), color: '#ffc23a' })));
    this.thought.add(this.idea, this.ideaDots);
    this.puffs = [[-0.75, 1.17, 0.045], [-0.64, 1.215, 0.062]].map(([x, y, r]) => { const p = cloud([[0, 0, 0, r, 0.9]], '#e9eeff', [0.86, 1.06]); p.userData.at = [x, y, THOUGHT[2] + 0.05]; root.add(p); return p; });
    root.add(this.thought);

    // The new moon.
    this.moon = crescent();
    this.moonGlow = sprite(haloPicture(), '#fff0b8');
    root.add(this.moonGlow, this.moon);

    // The song's lines, when their outlines have come.
    this.lines = {};
    loadOutlines().then((font) => {
      for (const [key, rows] of Object.entries(LINES)) {
        const w = writing(font, rows);
        w.position.set(VERSE.x, VERSE.y, VERSE.z);
        root.add(w);
        this.lines[key] = w;
      }
    }).catch(() => {});
  },

  /** The little star: its body (with a stretched shape to melt into), its face, its halo, its sparkles and its light. */
  makeStar(root) {
    const s = this.star = { root: new THREE.Group(), turn: new THREE.Group() };
    s.root.add(s.turn);
    const shape = starShape().clone();
    const from = shape.getAttribute('position'), long = new Float32Array(from.count * 3);
    for (let i = 0; i < from.count; i += 1) {
      const x = from.getX(i), y = from.getY(i), r = Math.hypot(x, y), k = 1 + 0.26 * smooth((r - 0.27) / 0.23);
      long.set([x * k, y * k, from.getZ(i)], i * 3);
    }
    shape.morphAttributes.position = [new THREE.BufferAttribute(long, 3)];
    s.body = quiet(new THREE.Mesh(shape, new THREE.MeshMatcapMaterial({ matcap: goldLight(), toneMapped: false, fog: false })));
    s.turn.add(s.body);
    const f = new THREE.Group();
    f.position.z = STAR_FRONT + 0.012;
    s.eyes = [-1, 1].map((side) => {
      const eye = card(eyePicture(), 0.125, 0.156), lid = card(lidPicture(), 0.14, 0.07), cheek = card(cheekPicture(), 0.13, 0.105);
      eye.position.set(side * 0.105, 0.05, 0); lid.position.set(side * 0.105, 0.035, 0.001); cheek.position.set(side * 0.2, -0.045, -0.003);
      f.add(cheek, eye, lid);
      return { eye, lid };
    });
    s.smile = card(smilePicture(), 0.16, 0.08); s.smile.position.set(0, -0.085, 0);
    s.mouth = card(mouthPicture(), 0.17, 0.165);
    f.add(s.smile, s.mouth);
    s.turn.add(f);
    s.halo = sprite(haloPicture(), '#ffc65a');
    root.add(s.halo, s.root);
    s.sparks = Array.from({ length: 14 }, () => sprite(glintPicture(), '#fff0b0'));
    s.hearts = [0, 1].map(() => sprite(heartPicture(), '#ffffff', false));
    root.add(...s.sparks, ...s.hearts);
    s.light = new THREE.PointLight('#ffcf86', 0, 5, 1.4);
    root.add(s.light);
  },

  tick() {
    if (this.page) this.page.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    if (!showing(this.el)) return;
    const step = stepNumber(), t = stepSeconds(), T = lessonSeconds();
    const acts = this.parts[step - 1] ?? this.parts[0];
    if (!acts) return;
    const kid = this.kid;

    /* How everything is before the acts of this step say otherwise. */
    const s = { x: 0, y: 0, z: 0, size: 1, flare: 0, spin: 0, tilt: 0, bow: 0, hop: 0, wink: 0, sleep: 0, kiss: 0, dim: 0 };
    const k = { yaw: 0.5, up: 0.26, roll: 0, eyes: 'open', mouth: 'smile', bob: 0, lie: 0, chin: 0, shade: 0, cheeks: 0, wave: 0, clap: 0, twinkle: 0, stretch: 0, cover: 0 };
    const p = { lift: 0, ride: 0, world: 0, thought: 0, gem: 0, moon: 0, late: 0, sway: 0, out: 1, burst: [], glow: 0 };
    for (const w of Object.values(this.lines)) w.visible = false;

    // Where the star is: it goes from the place of one act to the place of the next.
    const stops = [];
    const go = (at, long, spot) => stops.push([at, long, spot]);

    for (const [n, a] of acts.entries()) {
      const on = during(t, a.from, a.to, 0.45), w = a.words ?? [];
      const last = n === acts.length - 1;
      const inside = t >= a.from && (t < a.to || last);
      const big = a.big ? 1.07 : 1;
      const home = [HOME[0], HOME[1], HOME[2], HOME[3] * big];
      switch (a.act) {
        // words: the title is said (from).
        case 'hello': {
          go(-9, 1, HIDE); go(2.6, 1.0, PEEP); go(w[0][0], 1.3, HOME);
          p.ride = -2.9 * (1 - ramp(t, 0, 3));
          p.out = 0; p.coming = t;
          k.wave = during(t, 0.5, 5.2);
          k.yaw = mix(0.12, 0.5, ramp(t, 3.2, 4)); k.up = mix(0, 0.24, ramp(t, 3.2, 4));
          k.mouth = t < 5.2 ? 'laugh' : 'smile';
          s.tilt = -0.24 * during(t, 2.8, w[0][0] + 0.5, 0.6);
          s.wink = during(t, 4.2, 5.0, 0.12) + during(t, w[0][0] + 3.2, w[0][0] + 3.9, 0.12);
          p.burst.push(w[0][0] + 1.3, w[0][0] + 2.3);
          k.clap = during(t, w[0][0] + 0.8, 99);
          break;
        }
        // words: twinkle, twinkle, little … star.
        case 'twinkle': {
          go(a.from - 0.1, 1.0, home);
          p.burst.push(w[0][0], w[1][0]);
          s.bow += bell(t, w[2][0], w[2][1] + 0.35);
          // Once more, softly, while the meaning is said (or the music rests).
          if (a.to - w[2][1] > 2.2) p.burst.push(w[2][1] + 1.0, w[2][1] + 2.0);
          if (inside) {
            k.twinkle = during(t, w[0][0] - 0.3, w[2][0], 0.4);
            k.clap = during(t, w[2][0], a.to + (last ? 9 : 0), 0.4);
            k.mouth = 'laugh';
          }
          break;
        }
        // words: how, wonder, … are.
        case 'wonder': {
          go(a.from - 0.1, 1.0, [ASIDE[0], ASIDE[1], ASIDE[2], ASIDE[3] * big]);
          const end = last ? 999 : a.to;
          if (inside) { k.chin = during(t, w[0][0] - 0.1, end, 0.7); k.roll = -0.2 * k.chin; k.up = 0.2; }
          p.thought = Math.max(p.thought, t < a.from ? 0 : Math.min(pop(t, w[1][0], 0.7), last ? 1 : smooth((a.to - t) / 0.35)));
          s.tilt += 0.24 * during(t, w[1][0], end, 0.7) * (0.75 + 0.25 * Math.cos((t - w[1][0]) * 1.3));
          s.wink += during(t, w[2][1] + 0.2, w[2][1] + 0.9, 0.12);
          break;
        }
        // words: up, high.
        case 'high': {
          const up = w[0][0], top = w[1][0];
          go(up, 1.4, LOW); go(up + 1.5, top - up - 1.3, HIGH);
          p.world = Math.max(p.world, Math.min(ramp(t, up + 0.8, up + 2.2), last ? 1 : 1 - ramp(t, a.to - 0.2, a.to + 0.7)));
          if (inside) {
            const rise = ramp(t, up + 1.2, top);
            k.shade = during(t, up + 0.9, last ? 999 : a.to, 0.7);
            k.up = mix(0.2, 0.42, rise);
            k.mouth = t > top ? 'laugh' : 'smile';
          }
          p.burst.push(top + 0.2);
          if (a.to - top > 4) p.burst.push(top + 2.6);
          break;
        }
        // words: like, diamond, … sky.
        case 'diamond': {
          const start = w[0][0], at = w[1][0], back = a.to - 1.1;
          go(a.from - 0.1, 1.4, BESIDE); go(back + 0.3, 1.1, home);
          // To one side and to the other, never edge-on: its face is always seen.
          s.spin += 0.8 * Math.sin(TAU * clamp01((t - start) / (at + 0.5 - start)));
          p.gem = Math.max(p.gem, Math.min(ramp(t, at - 0.15, at + 0.75), 1 - ramp(t, back - 0.2, back + 0.6)));
          p.burst.push(at, back + 0.5);
          if (inside) {
            k.cheeks = during(t, at - 0.2, back + 0.4, 0.5);
            k.mouth = t > at ? 'laugh' : 'smile';
          }
          break;
        }
        // Before the whole song: everyone gets ready. words: the music starts.
        case 'ready':
          go(0, 1.2, HOME);
          if (inside) { k.clap = 1; k.mouth = 'laugh'; k.bob = 1; }
          s.hop += Math.abs(Math.sin(t * 3)) * during(t, 0.3, a.to);
          break;
        // After it: a dance.
        case 'cheer':
          go(a.from, 1.0, home);
          if (inside) { k.wave = during(t, a.from + 0.2, 999, 0.5); k.mouth = 'laugh'; k.bob = 1; if (t > a.from + 0.4) k.eyes = 'happy'; }
          s.hop += Math.abs(Math.sin((t - a.from) * 3)) * during(t, a.from + 0.3, 999);
          p.burst.push(a.from + 0.6, a.from + 2.4);
          break;
        // words: good night.
        case 'night': default: {
          const bed = w[0][0];
          go(-9, 1, HOME); go(1.6, 1.6, BED);
          k.clap = during(t, -1, 1.7, 0.4);
          k.stretch = during(t, 1.9, 3.5, 0.5);
          k.lie = ramp(t, 3.6, 4.7);
          k.cover = ramp(t, 4.6, 5.7);
          k.eyes = t < 1.8 ? 'open' : during(t, 2.1, 3.4, 0.01) ? 'sleep' : t > 6.2 ? 'sleep' : 'open';
          k.mouth = t < 1.8 ? 'laugh' : during(t, 2.0, 3.4, 0.01) ? 'yawn' : 'smile';
          k.yaw = mix(0.5, 0.06, k.lie); k.up = mix(0.24, 0, k.lie);
          p.moon = ramp(t, bed - 0.4, bed + 2);
          p.late = ramp(t, bed, bed + 3);
          s.dim = ramp(t, bed + 1.5, bed + 3.5);
          s.kiss = during(t, 5.5, 6.4, 0.15); p.kissed = 5.9;
          s.sleep = ramp(t, 7.4, 7.7);
          break;
        }
      }
      if (a.written && this.lines[a.written]) {
        const line = this.lines[a.written];
        const show = Math.min(pop(t, a.from), last ? 1 : smooth((a.to - 0.05 - t) / 0.2));
        if (show > 0.01) { line.visible = true; line.scale.setScalar(show); }
      }
      // The whole song's own line under the picture is two rows deep: everything low rides a little higher, clear of it.
      if (a.written) p.lift = step > 1 ? 0.13 : 0;
      if (a.sway) p.sway = Math.max(p.sway, on);
    }

    this.playStar(s, p, stops, step, t, T);
    this.playKid(k, p, step, t, T);

    /* The page, and the small stars: each breathes by its own slow beat; they sway with the song. */
    this.page.material.color.copy(this.night).lerp(this.late, p.late);
    this.skies.forEach((points, n) => {
      const at = points.geometry.getAttribute('position'), ink = points.geometry.getAttribute('color');
      const lean = 0.06 * p.sway * Math.sin(T * 2.1);
      points.userData.stars.forEach((o, i) => {
        const here = p.out ? 1 : smooth((p.coming - 0.3 - o.come * 5) / 0.8);
        const light = here * (n ? 0.62 : 0.55) * (1 + 0.42 * Math.sin(T * o.beat + o.phase) + 0.25 * p.glow);
        ink.setXYZ(i, o.color.r * light, o.color.g * light, o.color.b * light);
        at.setXYZ(i, o.x + o.y * lean, o.y + 0.12 * p.sway * Math.sin(T * 2.1 + o.x), o.z);
      });
      at.needsUpdate = true; ink.needsUpdate = true;
    });

    /* The world. */
    this.world.visible = p.world > 0.002;
    this.world.position.set(WORLD[0], WORLD[1] + p.lift - 1.5 * (1 - p.world), WORLD[2]);
    this.world.scale.setScalar(WORLD[3] * (1 - 0.8 * p.lift));
    this.ball.rotation.y = T * 0.16;
    this.airs.rotation.y = 0.12 * Math.sin(T * 0.4);
    shine(this.worldGlow, WORLD[0], this.world.position.y, WORLD[2] - 0.5, WORLD[3] * 3.3, 0.4 * p.world);

    /* The diamond: it comes out of the star, turns slowly, flashes, and goes back in. */
    const g = p.gem, here = this.star.root.position;
    this.gem.visible = g > 0.002;
    const gx = mix(here.x, GEM[0], g), gy = mix(here.y, GEM[1], g) + 0.03 * Math.sin(T * 1.5) + 0.2 * Math.sin(Math.PI * g), gz = GEM[2] - 0.2 * (1 - g);
    this.gem.position.set(gx, gy, gz);
    this.gem.scale.setScalar(GEM[3] * Math.max(0.001, g));
    this.gem.rotation.set(0.24, T * 0.7, 0.06 + 0.05 * Math.sin(T * 1.1), 'ZXY');
    shine(this.gemGlow, gx, gy, gz - 0.7, 2.7, 0.55 * g);
    shine(this.rays[0], here.x, here.y, here.z - 0.75, 3.3, 0.34 * g);
    shine(this.rays[1], gx, gy, gz - 0.75, 3.1, 0.42 * g);
    this.rays[0].material.rotation = T * 0.22; this.rays[1].material.rotation = -T * 0.26;
    for (const glint of this.gemGlints) {
      const { x, y, i } = glint.userData, beat = Math.max(0, Math.sin(T * 2.3 + i * 1.9)) ** 5;
      shine(glint, gx + x * GEM[3], gy + y * GEM[3], gz + 0.62, 0.62 * beat, g * beat);
    }

    /* The thought. */
    const th = p.thought;
    this.puffs.forEach((q, i) => {
      const u = clamp01(th * 2.4 - i * 0.6);
      q.visible = u > 0.01; q.scale.setScalar(Math.max(0.001, u));
      q.position.set(q.userData.at[0], q.userData.at[1] + p.lift + 0.012 * Math.sin(T * 2 + i), q.userData.at[2]);
    });
    const thk = Math.max(0, (th - 0.35) / 0.65);
    this.thought.visible = thk > 0.01;
    this.thought.scale.setScalar(Math.max(0.001, thk));
    this.thought.position.y = THOUGHT[1] + 0.6 * p.lift + 0.02 * Math.sin(T * 1.6);
    this.idea.scale.setScalar(0.25 * (1 + 0.08 * Math.sin(T * 4)));
    this.idea.rotation.z = 0.14 * Math.sin(T * 1.8);

    /* The moon slides in from the upper right. */
    const m = p.moon;
    this.moon.visible = m > 0.002;
    this.moon.position.set(MOON[0] + 1.6 * (1 - m), MOON[1] + 0.7 * (1 - m), MOON[2]);
    this.moon.scale.setScalar(MOON[3]);
    this.moon.rotation.z = 0.5 + 0.04 * Math.sin(T);
    shine(this.moonGlow, this.moon.position.x, this.moon.position.y, MOON[2] - 0.3, 1.9, 0.4 * m);
  },

  /** The star: `s` is what its acts ask of it, `stops` where it goes and when. */
  playStar(s, p, stops, step, t, T) {
    const star = this.star;
    // A step begins with the star where the step before left it.
    const was = { 4: ASIDE, 5: HIGH, 7: ASIDE }[step] ?? HOME;
    let [x, y, z, size] = stops.length && stops[0][0] < -5 ? stops[0][2] : was;
    for (const [at, long, spot] of stops) {
      const u = ramp(t, at, at + long);
      x = mix(x, spot[0], u); y = mix(y, spot[1], u); z = mix(z, spot[2], u); size = mix(size, spot[3], u);
    }
    // The flares: quick to come, slow to go. Sparkles fly off each.
    let flare = 0;
    for (const b of p.burst) { const u = t - b; if (u > 0) flare = Math.max(flare, u < 0.22 ? smooth(u / 0.22) : Math.max(0, 1 - (u - 0.22) / 0.9) ** 1.4); }
    p.glow = flare;
    const float = 0.03 * Math.sin(T * 1.7);
    y += float + 0.14 * s.hop - 0.07 * s.bow;
    size *= (1 + 0.09 * flare) * (1 + 0.012 * Math.sin(T * 2.6));
    star.root.position.set(x, y, z);
    star.root.scale.setScalar(size);
    star.root.rotation.set(0, -0.55 * Math.atan2(x, -z), s.tilt + 0.035 * Math.sin(T * 1.25) + p.sway * 0.1 * Math.sin(T * 2.1));
    star.turn.rotation.set(0.62 * s.bow, s.spin, 0);
    star.body.morphTargetInfluences[0] = flare;
    star.body.material.color.setScalar((1 + 0.16 * flare) * (1 - 0.2 * s.dim));

    // Its face: it blinks, it opens its mouth on every sung word, it winks and it blows a kiss.
    const blink = (T % 4.3) < 0.14 ? 1 : 0, shut = s.sleep > 0.5;
    star.eyes.forEach(({ eye, lid }, i) => {
      const down = shut || blink || (i === 1 && s.wink > 0.5) || (s.kiss > 0.5);
      eye.visible = !down; lid.visible = Boolean(down);
      lid.scale.y = lid.userData.high * (shut || blink ? 1 : -1);
    });
    let sing = 0;
    for (const [from, to, wide] of this.notes[step] ?? []) if (t > from && t < to) sing = Math.max(sing, wide * smooth((t - from) / 0.1) * smooth((to - t) / 0.14));
    const kiss = s.kiss > 0.3;
    star.mouth.visible = sing > 0.12 || kiss; star.smile.visible = !star.mouth.visible;
    if (kiss) { star.mouth.scale.set(0.075, 0.085, 1); star.mouth.position.set(0, -0.1, 0); }
    else { star.mouth.scale.set(0.17, 0.165 * (0.35 + 0.65 * sing), 1); star.mouth.position.set(0, -0.075 - 0.045 * sing, 0); }
    this.sing = sing;

    shine(star.halo, x, y, z - 0.45, size * (1.95 + 0.5 * flare), (0.42 + 0.34 * flare) * (1 - 0.45 * s.dim) * clamp01(size));
    star.light.position.set(x - 0.35, y + 0.1, z + 1.1);
    star.light.intensity = (1.5 + 1.8 * flare) * (1 - 0.4 * s.dim) * clamp01(size);

    let since = 99;
    for (const b of p.burst) if (t >= b && t - b < since) since = t - b;
    star.sparks.forEach((q, i) => {
      const a = (i / star.sparks.length) * TAU + 0.3 + 0.14 * Math.sin(i * 7.7), long = 1.0 + 0.35 * Math.sin(i * 3.1) ** 2;
      const u = since / long;
      if (u >= 1) { q.visible = false; return; }
      const r = size * (0.42 + 0.42 * (1 - (1 - u) ** 2) * (0.8 + 0.3 * Math.sin(i * 5.3)));
      shine(q, x + Math.cos(a) * r, y + Math.sin(a) * r, z + 0.2, 0.36 * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.4))), Math.min(1, 3 * (1 - u)));
    });
    // The kiss: two little hearts float from the star down to the child.
    star.hearts.forEach((h, i) => {
      const u = p.kissed ? (t - p.kissed - i * 0.35) / 1.7 : -1;
      if (u <= 0 || u >= 1) { h.visible = false; return; }
      shine(h, mix(x - 0.25, SEAT.x + 0.35, smooth(u)), mix(y - 0.1, SEAT.y + 0.75, u) + 0.16 * Math.sin(Math.PI * u), z + 0.35, 0.17 + 0.05 * Math.sin(Math.PI * u), 4 * Math.sin(Math.PI * u));
    });
  },

  /** The child on the cloud: `k` is how much of each pose it is in. */
  playKid(k, p, step, t, T) {
    const kid = this.kid;
    const beat = Math.sin(T * 2.1);
    this.ride.position.set(SEAT.x + p.ride, SEAT.y + p.lift + 0.018 * Math.sin(T * 1.1) + 0.05 * Math.min(1, Math.abs(p.ride)), SEAT.z);
    const lie = k.lie;
    kid.group.position.set(0, 0, 0.12);
    kid.group.rotation.y = 0.16 * (1 - lie);
    // Sitting, the seat of the pyjamas is on the cloud; lying, the head is to the left and the front still faces us.
    kid.body.position.set(mix(0, 0.46, lie), mix(-0.19, 0.17, lie) + 0.02 * k.bob * Math.abs(Math.sin(T * 4.2)), 0);
    kid.body.rotation.set(0, 0, mix(0, 1.5, lie) + (1 - lie) * (0.05 * p.sway * beat + 0.03 * k.bob * beat));
    kid.legs.forEach((leg, i) => {
      const side = i ? 1 : -1;
      leg.rotation.set(mix(-1.28 - 0.1 * Math.max(0, Math.sin(T * 2.1 + i * Math.PI)), -0.12, lie), 0, side * mix(0.16, 0.02, lie));
    });
    kid.head.rotation.set(-k.up, k.yaw - 0.16 * (1 - lie), k.roll - 0.5 * lie + (1 - lie) * 0.05 * p.sway * beat, 'YXZ');

    // The hands: at rest on the knees, then drawn towards each pose by how much of it is asked for.
    const [L, R] = kid.hands;
    L.set(-0.15, 0.27, 0.17); R.set(0.15, 0.27, 0.17);
    kid.bend[0].set(-1, -0.4, -0.3); kid.bend[1].set(1, -0.4, -0.3);
    if (k.clap > 0) { const gap = 0.045 + 0.07 * Math.abs(Math.sin(T * 4.2)); L.lerp(C.set(-gap, 0.47, 0.23), k.clap); R.lerp(C.set(gap, 0.47, 0.23), k.clap); }
    if (k.twinkle > 0) {
      // "Twinkle, twinkle": both hands up, opening and closing beside the head.
      const w = 0.035 * Math.sin(T * 9);
      L.lerp(C.set(-0.31 - w, 0.72 + w, 0.1), k.twinkle); R.lerp(C.set(0.31 + w, 0.72 - w, 0.1), k.twinkle);
    }
    if (k.wave > 0) {
      const w = 0.07 * Math.sin(T * 7.5);
      R.lerp(C.set(0.3 + w, 0.8 - Math.abs(w) * 0.3, 0.06), k.wave);
      if (k.bob) L.lerp(C.set(-0.3 + w, 0.8 - Math.abs(w) * 0.3, 0.06), k.wave);
    }
    if (k.chin > 0) { R.lerp(onHead(kid, 0.055, -0.205, 0.165, C), k.chin); L.lerp(C.set(0.08, 0.36, 0.2), k.chin); kid.bend[1].set(0.7, -1, 0.1); }
    if (k.shade > 0) { R.lerp(onHead(kid, 0.185, 0.1, 0.14, C), k.shade); kid.bend[1].set(1, 0, -0.2); }
    if (k.cheeks > 0) { L.lerp(onHead(kid, -0.185, -0.1, 0.12, C), k.cheeks); R.lerp(onHead(kid, 0.185, -0.1, 0.12, C), k.cheeks); kid.bend[0].set(-1, -1, 0); kid.bend[1].set(1, -1, 0); }
    if (k.stretch > 0) { L.lerp(C.set(-0.27, 0.83, -0.02), k.stretch); R.lerp(C.set(0.27, 0.83, -0.02), k.stretch); }
    if (lie > 0) { L.lerp(C.set(-0.05, 0.36, 0.1), lie); R.lerp(C.set(0.1, 0.44, 0.22), lie); }
    layArms(kid);

    // The face.
    let eyes = k.eyes;
    if (eyes === 'open' && ((T + 1.3) % 3.4) < 0.13) eyes = 'sleep';
    let mouth = k.mouth;
    if (p.sway > 0.5 && this.notes[step]) mouth = this.sing > 0.3 ? 'laugh' : 'smile';
    look(kid, eyes, mouth);
    kid.face.middles.position.set(clamp(k.yaw * 1.4, -1, 1) * kid.face.reach, clamp(k.up * 2.4, -1, 1) * kid.face.reach * 0.8, 0);

    // The blanket: from the feet up.
    const c = k.cover;
    this.blanket.visible = c > 0.01;
    this.blanket.position.set(0.72, 0.21, 0.12);
    this.blanket.scale.set(1.28 * Math.max(0.05, c), 1.15 * mix(0.75, 1, c) * (1 + 0.015 * Math.sin(T * 1.6)), 1.1);
  },

  remove() { this.el.removeObject3D('mesh'); },
});
