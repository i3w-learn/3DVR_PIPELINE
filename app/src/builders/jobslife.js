/**
 * Five people at work, on one low stand.
 *
 * The "people at work" lesson names five workers, each twice: who they are,
 * and what they do and with what. Standing people beside a tool on a stool
 * taught two words and not the work. So here each work is DONE, at the word:
 * the doctor lays the stethoscope on a boy's chest and a soft heart beats
 * beside him; the teacher opens a big book to two children; the postman
 * comes on his bicycle and gives a girl a letter at her door; the farmer
 * drives a tractor from side to side and the plough leaves furrows behind
 * it; the firefighter runs for the fire engine, comes back in it and puts
 * out a small fire of straw.
 *
 * Drawn here: the stand and the round of light, the tools, the two vehicles
 * and the few small things the work needs. The people are jobs-folk.js; who
 * they are, and the second each word is spoken at in each language, are
 * jobs-plan.js. The words are the lesson's own objects, written by
 * tools/build/jobs.js; they are brought in here, because the four voices do
 * not say a word at the same second.
 *
 * Nothing here remembers anything: each frame is a sum of the step and the
 * second in it. So a paused lesson holds still, a step gone back to starts
 * again, and thirty headsets agree.
 */

import { ACTS, FOLK, JOBS_COLOURS as INK, PLACE, WORDS } from './jobs-plan.js';
import {
  armTo, blink, breathe, cheer, clap, faceTo, footTo, handAt, look, namaste, person, reachFor, rest, salute, sit, sitOn, stride, unmake, wave,
} from './jobs-folk.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { mergeParts, place, rod } from './terrain.js';

const { PI } = Math, TAU = PI * 2;
const FLOOR = PLACE.floor;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0 until `from`, and 1 from `over` seconds after it. */
const after = (t, from, over = 0.3) => smooth((t - from) / over);
/** 0 before `from` and after `to`, 1 between them, eased at each end. */
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
/** Comes up a little too big, and settles. */
const pop = (t, from) => { const k = clamp01((t - from) / 0.42); return k <= 0 ? 0 : k < 0.6 ? 1.12 * smooth(k / 0.6) : mix(1.12, 1, smooth((k - 0.6) / 0.4)); };
const veer = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
/** The way to face, from a place on the stand, to look at the child. */
const home = (x, z) => Math.atan2(-x, -z);

/* ------------------------------------------------------------- drawing -- */

const box = (w, h, d, x, y, z, color, turn = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turn), color });
const drum = (top, foot, h, x, y, z, color, turn = {}, sides = 20) => ({ geometry: new THREE.CylinderGeometry(top, foot, h, sides), matrix: place(x, y, z, turn), color });
const ball = (r, x, y, z, color, turn = {}, across = 10) => ({ geometry: new THREE.SphereGeometry(r, across, Math.ceil(across * 0.7)), matrix: place(x, y, z, turn), color, shade: [0.86, 1.06] });
const hoop = (r, tube, x, y, z, color, turn = {}, sides = 24) => ({ geometry: new THREE.TorusGeometry(r, tube, 5, sides), matrix: place(x, y, z, turn), color });
/** A box with every edge rounded, like a wooden toy. */
function soft(w, h, d, r, x, y, z, color, turn = {}) {
  const b = Math.min(r * 0.6, d * 0.3), a = w / 2 - b, c = h / 2 - b, q = Math.min(r, a, c);
  const s = new THREE.Shape();
  s.moveTo(-a + q, -c); s.lineTo(a - q, -c); s.quadraticCurveTo(a, -c, a, -c + q);
  s.lineTo(a, c - q); s.quadraticCurveTo(a, c, a - q, c); s.lineTo(-a + q, c);
  s.quadraticCurveTo(-a, c, -a, c - q); s.lineTo(-a, -c + q); s.quadraticCurveTo(-a, -c, -a + q, -c);
  const geometry = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 3 });
  geometry.translate(0, 0, -(d - b * 2) / 2);
  return { geometry, matrix: place(x, y, z, turn), color, shade: [0.9, 1.04] };
}

const matte = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0, side: THREE.DoubleSide });
function made(parts, material, { casts = true, takes = true } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = takes;
  return mesh;
}
function painted(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  paint(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
const quiet = (mesh) => { mesh.userData.castShadow = false; mesh.userData.receiveShadow = false; return mesh; };

/** A soft round of light, to stand behind a thing that is being named. */
function glowSprite(texture) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, color: '#fff6b8', transparent: true, depthWrite: false, opacity: 0, toneMapped: false }));
  s.renderOrder = -1;
  return s;
}
const softRound = () => painted(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
});

/** A cord through a few points, made again each frame: a tube of the stethoscope, the hose, the water. */
class Cord {
  constructor(count, r, material, rings = 28, sides = 7) {
    this.points = Array.from({ length: count }, () => new THREE.Vector3());
    this.curve = new THREE.CatmullRomCurve3(this.points, false, 'centripetal');
    this.r = r; this.rings = rings; this.sides = sides;
    const g = new THREE.BufferGeometry();
    this.position = new THREE.BufferAttribute(new Float32Array((rings + 1) * sides * 3), 3);
    this.normal = new THREE.BufferAttribute(new Float32Array((rings + 1) * sides * 3), 3);
    const index = [];
    for (let i = 0; i < rings; i += 1) for (let j = 0; j < sides; j += 1) {
      const a = i * sides + j, b = i * sides + ((j + 1) % sides);
      index.push(a, b, a + sides, b, b + sides, a + sides);
    }
    g.setAttribute('position', this.position); g.setAttribute('normal', this.normal); g.setIndex(index);
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.frustumCulled = false;
    this.mesh.userData.receiveShadow = false;
  }

  /** Draw it through its points; `thick(k)` may make it thicker along the way. */
  lay(thick) {
    const { rings, sides, r } = this;
    N0.set(0, 0, 1);
    for (let i = 0; i <= rings; i += 1) {
      const k = i / rings;
      this.curve.getPoint(k, C0);
      this.curve.getPoint(Math.min(1, k + 0.01), C1);
      this.curve.getPoint(Math.max(0, k - 0.01), C2);
      C1.sub(C2);
      if (C1.lengthSq() < 1e-10) C1.set(0, 1, 0);
      C1.normalize();
      N0.addScaledVector(C1, -N0.dot(C1));
      if (N0.lengthSq() < 1e-6) N0.set(C1.y, -C1.x, 0.01);
      N0.normalize();
      N1.crossVectors(C1, N0);
      const w = thick ? r * thick(k) : r;
      for (let j = 0; j < sides; j += 1) {
        const a = (j / sides) * TAU, c = Math.cos(a), s = Math.sin(a), n = i * sides + j;
        const x = N0.x * c + N1.x * s, y = N0.y * c + N1.y * s, z = N0.z * c + N1.z * s;
        this.normal.setXYZ(n, x, y, z);
        this.position.setXYZ(n, C0.x + x * w, C0.y + y * w, C0.z + z * w);
      }
    }
    this.position.needsUpdate = true; this.normal.needsUpdate = true;
  }
}
const C0 = new THREE.Vector3(), C1 = new THREE.Vector3(), C2 = new THREE.Vector3(), N0 = new THREE.Vector3(), N1 = new THREE.Vector3();

/* ------------------------------------------------------------ the place -- */

function standAndLight(material) {
  const group = new THREE.Group(), { stand: S, light: L } = PLACE;
  group.add(made([
    { geometry: new THREE.CylinderGeometry(1, 1, FLOOR - 0.05, 80, 1, true), matrix: place(S.x, (FLOOR - 0.05) / 2, S.z, { sx: S.rx, sz: S.rz }), color: INK.standSide },
    { geometry: new THREE.CylinderGeometry(1, 1.012, 0.05, 80), matrix: place(S.x, FLOOR - 0.025, S.z, { sx: S.rx, sz: S.rz }), color: INK.stand },
  ], material, { casts: false }));
  const round = quiet(new THREE.Mesh(new THREE.CircleGeometry(L.r, 72), new THREE.MeshBasicMaterial({ color: INK.light, fog: false, toneMapped: false })));
  round.position.set(0, L.y, L.z);
  group.add(round);
  return group;
}

/**
 * The Hindi of a word, on a pale card with round corners. All are written at
 * one size, and each card is as wide as its own word: only the browser that
 * writes a word knows how wide it comes out, so it is measured here.
 */
let face = null;
function hindiCard(text) {
  const { words: W } = PLACE, H = 192, SIZE = 138, canvas = document.createElement('canvas');
  const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, fog: false })));
  mesh.visible = false;
  face ??= new FontFace('JobsDevanagari', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((loaded) => { document.fonts.add(loaded); })
    // Loud: without the face a headset draws empty boxes for every letter.
    .catch((error) => console.error('[jobslife] the Devanagari face did not load', error));
  face.then(() => {
    const c = canvas.getContext('2d'), font = `${SIZE}px "JobsDevanagari", sans-serif`;
    c.font = font;
    const m = c.measureText(text), ink = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    canvas.width = Math.ceil(ink + 84); canvas.height = H;
    c.fillStyle = INK.card;
    c.beginPath(); c.roundRect(3, 3, canvas.width - 6, H - 6, 40); c.fill();
    c.fillStyle = INK.ink; c.strokeStyle = INK.ink; c.lineWidth = 3; c.lineJoin = 'round';
    c.font = font; c.textBaseline = 'alphabetic';
    // The same line for every word, with room over it for a sign above and under it for one below.
    const x = 42 + m.actualBoundingBoxLeft;
    c.fillText(text, x, 134); c.strokeText(text, x, 134);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    mesh.material.map = map; mesh.material.needsUpdate = true;
    mesh.geometry.dispose();
    mesh.geometry = new THREE.PlaneGeometry((W.cardTall * canvas.width) / H, W.cardTall);
    mesh.userData.ready = true;
  });
  mesh.position.set(0, W.card + W.cardTall / 2, W.z);
  return mesh;
}

/* ------------------------------------------------------- the small tools -- */

/** The doctor's bag, with a green plus on it. Its handle's middle is the origin. */
const doctorBag = (m) => made([
  soft(0.3, 0.2, 0.13, 0.05, 0, -0.17, 0, '#8a4f2b'),
  box(0.302, 0.02, 0.134, 0, -0.105, 0, '#6d3b1f'),
  { geometry: new THREE.TorusGeometry(0.06, 0.013, 6, 14, PI), matrix: place(0, -0.07, 0), color: '#6d3b1f' },
  { geometry: new THREE.CircleGeometry(0.066, 24), matrix: place(0, -0.18, 0.068), color: '#ffffff' },
  box(0.082, 0.028, 0.006, 0, -0.18, 0.071, '#1f9d55'), box(0.028, 0.082, 0.006, 0, -0.18, 0.071, '#1f9d55'),
], m, { takes: false });

function stool(m, high) {
  const parts = [drum(0.19, 0.18, 0.055, 0, high - 0.028, 0, '#e58b3a', {}, 28)];
  for (let i = 0; i < 4; i += 1) {
    const a = PI / 4 + (i * PI) / 2;
    parts.push(rod([Math.cos(a) * 0.12, high - 0.05, Math.sin(a) * 0.12], [Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17], 0.022, '#b5642a', 8));
  }
  return made(parts, m);
}

function heart() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.46);
  s.bezierCurveTo(-0.16, -0.28, -0.5, -0.08, -0.5, 0.18);
  s.bezierCurveTo(-0.5, 0.36, -0.37, 0.46, -0.25, 0.46);
  s.bezierCurveTo(-0.12, 0.46, -0.03, 0.38, 0, 0.27);
  s.bezierCurveTo(0.03, 0.38, 0.12, 0.46, 0.25, 0.46);
  s.bezierCurveTo(0.37, 0.46, 0.5, 0.36, 0.5, 0.18);
  s.bezierCurveTo(0.5, -0.08, 0.16, -0.28, 0, -0.46);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.07, bevelSegments: 4, curveSegments: 10 });
  g.translate(0, 0, -0.05);
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#f0304f', roughness: 0.5, emissive: '#ff2f55', emissiveIntensity: 0.25 }));
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** One page of the big book. */
function pagePicture(which) {
  return painted(512, 672, (c) => {
    c.fillStyle = '#fffdf3'; c.fillRect(0, 0, 512, 672);
    c.strokeStyle = '#f2b632'; c.lineWidth = 10; c.strokeRect(26, 26, 460, 620);
    c.lineJoin = 'round'; c.lineCap = 'round';
    if (which === 'letter') {
      // A big A, drawn with three strokes.
      c.strokeStyle = '#2563c4'; c.lineWidth = 62;
      c.beginPath(); c.moveTo(112, 530); c.lineTo(256, 142); c.lineTo(400, 530); c.stroke();
      c.beginPath(); c.moveTo(172, 404); c.lineTo(340, 404); c.stroke();
      return;
    }
    // An apple.
    c.fillStyle = '#e2332d';
    c.beginPath(); c.moveTo(256, 250);
    c.bezierCurveTo(200, 196, 78, 214, 78, 366);
    c.bezierCurveTo(78, 482, 168, 566, 220, 556);
    c.bezierCurveTo(240, 552, 272, 552, 292, 556);
    c.bezierCurveTo(344, 566, 434, 482, 434, 366);
    c.bezierCurveTo(434, 214, 312, 196, 256, 250); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.beginPath(); c.ellipse(152, 330, 26, 52, 0.35, 0, TAU); c.fill();
    c.strokeStyle = '#6b3f1d'; c.lineWidth = 22;
    c.beginPath(); c.moveTo(256, 262); c.quadraticCurveTo(254, 190, 284, 140); c.stroke();
    c.fillStyle = '#3fa045';
    c.beginPath(); c.moveTo(282, 196); c.quadraticCurveTo(312, 112, 410, 132); c.quadraticCurveTo(376, 214, 282, 196); c.fill();
  });
}
const PAGE = { w: 0.26, h: 0.345 };
/** A book that opens: two halves on a spine that stands up along y. */
function bigBook(m) {
  const book = new THREE.Group();
  book.halves = [-1, 1].map((s) => {
    const half = new THREE.Group();
    half.add(made([
      soft(PAGE.w + 0.014, PAGE.h + 0.024, 0.016, 0.02, s * (PAGE.w / 2 + 0.004), 0, -0.012, '#d8352c'),
      box(PAGE.w - 0.004, PAGE.h, 0.012, s * PAGE.w / 2, 0, 0.001, '#fff6df'),
      // A yellow star of a label on the cover.
      { geometry: new THREE.CircleGeometry(0.06, 5), matrix: place(s * PAGE.w / 2, 0.03, -0.021, { ry: PI }), color: '#f7c531' },
    ], m, { takes: false }));
    const leaf = quiet(new THREE.Mesh(new THREE.PlaneGeometry(PAGE.w - 0.008, PAGE.h - 0.006), new THREE.MeshBasicMaterial({ map: pagePicture(s < 0 ? 'letter' : 'apple'), toneMapped: false })));
    leaf.position.set((s * PAGE.w) / 2, 0, 0.0082);
    half.add(leaf);
    book.add(half);
    return half;
  });
  /** 0 shut, 1 open wide. */
  book.open = (o) => {
    const a = mix(PI / 2 - 0.05, 0.13, o);
    book.halves[0].rotation.y = a; book.halves[1].rotation.y = -a;
  };
  return book;
}

/** An envelope, its middle on the origin. */
const envelopeParts = (w, h, x, y, z, turn = {}, color = '#fffaf0') => {
  const at = place(x, y, z, turn), put = (p) => { p.matrix = at.clone().multiply(p.matrix); return p; };
  const fall = Math.atan2(h * 0.52, w / 2), long = Math.hypot(h * 0.52, w / 2);
  return [
    box(w, h, 0.012, 0, 0, 0, color),
    ...[-1, 1].flatMap((s) => [box(w, h * 0.05, 0.014, 0, s * h * 0.475, 0, '#3a6fd0'), box(w * 0.035, h, 0.014, s * w * 0.482, 0, 0, '#3a6fd0')]),
    ...[-1, 1].map((s) => box(long, 0.009, 0.004, s * w / 4, h * 0.24, 0.008, '#c9a36a', { rz: s * fall })),
    box(w * 0.16, h * 0.24, 0.004, w * 0.36, -h * 0.28, 0.0075, '#e2352a'),
  ].map(put);
};

/** The postman's bag for the shoulder on his -x side: open at the top, full of envelopes, its strap across the chest. */
function postBag(who, m) {
  const { torso: T, wide: SW } = who, x = -SW * 1.62;
  const parts = [
    soft(0.12, 0.27, 0.32, 0.03, x, -0.04, 0.02, '#8a4a22'),
    box(0.126, 0.11, 0.3, x - 0.004, 0.03, 0.02, '#6f3a1a'),
    ball(0.02, x - 0.068, 0.0, 0.02, '#f2c44a'),
  ];
  const reach = Math.hypot(SW * 2.5, T * 0.86), tilt = Math.atan2(SW * 2.5, T * 0.86);
  for (const f of [-1, 1]) parts.push(box(0.04, reach, 0.022, -SW * 0.34, T * 0.58, f * SW * 1.02, '#6f3a1a', { rz: -tilt, rx: -f * 0.09 }));
  const bag = new THREE.Group();
  bag.add(made(parts, m, { takes: false }));
  bag.letters = made([[-0.1, 0.1, '#fffaf0'], [-0.02, 0.13, '#ffe3a3'], [0.07, 0.11, '#cfe6ff'], [0.12, 0.09, '#fffaf0']].flatMap(([z, y, color], i) =>
    envelopeParts(0.2, 0.15, x + 0.02 - i * 0.015, y, z + 0.02, { ry: -PI / 2, rx: 0, rz: (i - 1.5) * 0.12 }, color)), m, { casts: false, takes: false });
  bag.add(bag.letters);
  who.body.add(bag);
  return bag;
}

/* --------------------------------------------------------- the vehicles -- */

const WHEEL = 0.26;
function bicycle(m) {
  const bike = new THREE.Group(), red = '#d23b2e', steel = '#c9d2da', dark = '#33363f';
  const B = [-0.43, WHEEL, 0], F = [0.45, WHEEL, 0], C = [0.0, 0.27, 0], S = [-0.13, 0.53, 0], H = [0.32, 0.66, 0];
  bike.add(made([
    rod(C, S, 0.021, red, 8), rod(S, H, 0.021, red, 8), rod(C, H, 0.023, red, 8), rod(B, C, 0.016, red, 8), rod(B, S, 0.016, red, 8),
    rod(H, F, 0.02, red, 8), rod(H, [0.28, 0.8, 0], 0.018, steel, 8), rod(S, [-0.145, 0.6, 0], 0.017, steel, 8),
    ball(0.1, -0.16, 0.62, 0, dark, { sx: 1.25, sy: 0.42, sz: 0.85 }),
    rod([0.27, 0.8, -0.2], [0.27, 0.8, 0.2], 0.016, steel, 8), rod([0.27, 0.8, 0.13], [0.2, 0.8, 0.22], 0.022, dark, 8), rod([0.27, 0.8, -0.13], [0.2, 0.8, -0.22], 0.022, dark, 8),
    // The carrier over the back wheel, and the mudguards.
    box(0.3, 0.016, 0.13, -0.46, 0.575, 0, steel), rod([-0.56, 0.57, 0.06], B, 0.009, steel, 6), rod([-0.56, 0.57, -0.06], B, 0.009, steel, 6),
    { geometry: new THREE.TorusGeometry(WHEEL + 0.03, 0.018, 6, 20, PI * 0.8), matrix: place(...B, { rz: PI * 0.22 }), color: red },
    { geometry: new THREE.TorusGeometry(WHEEL + 0.03, 0.018, 6, 16, PI * 0.5), matrix: place(...F, { rz: PI * 0.35 }), color: red },
  ], m, { takes: false }));
  bike.wheels = [B, F].map((at) => {
    const parts = [hoop(WHEEL - 0.02, 0.024, 0, 0, 0, dark), hoop(WHEEL - 0.052, 0.008, 0, 0, 0, steel), drum(0.03, 0.03, 0.06, 0, 0, 0, steel, { rx: PI / 2 }, 10)];
    for (let i = 0; i < 6; i += 1) { const a = (i * PI) / 6; parts.push(rod([Math.cos(a) * 0.21, Math.sin(a) * 0.21, 0], [-Math.cos(a) * 0.21, -Math.sin(a) * 0.21, 0], 0.0045, steel, 4)); }
    const wheel = made(parts, m, { takes: false });
    wheel.position.set(...at);
    bike.add(wheel);
    return wheel;
  });
  bike.pedals = [-1, 1].map((s) => {
    const p = made([box(0.09, 0.02, 0.07, 0, 0, s * 0.11, dark), rod([0, 0, s * 0.05], [0, 0, s * 0.1], 0.01, steel, 6)], m, { casts: false, takes: false });
    bike.add(p);
    return p;
  });
  bike.crank = C;
  /** The bell: a gold dome on the handlebar, big enough to be seen. */
  bike.bell = made([{ geometry: new THREE.SphereGeometry(0.055, 16, 8, 0, TAU, 0, PI / 2), matrix: place(0, 0, 0), color: '#ffc928' }, drum(0.058, 0.058, 0.014, 0, 0, 0, '#d99a14'), ball(0.013, 0, 0.06, 0, '#fff0b0', {}, 6)], m, { casts: false, takes: false });
  bike.bell.position.set(0.29, 0.83, 0.06);
  bike.add(bike.bell);
  return bike;
}

/** A small house front: a wall with a door in it that opens, under a tiled roof. */
function houseFront(m) {
  const house = new THREE.Group(), W = 1.2, H = 1.24, dw = 0.62, dh = 1.06;
  const parts = [];
  for (const s of [-1, 1]) parts.push(box((W - dw) / 2, H, 0.16, s * (dw + (W - dw) / 2) / 2, H / 2, 0, '#fbe0a8'));
  parts.push(box(dw, H - dh, 0.16, 0, dh + (H - dh) / 2, 0, '#fbe0a8'));
  for (const s of [-1, 1]) parts.push(soft(0.07, dh + 0.04, 0.22, 0.02, s * (dw / 2 + 0.02), dh / 2, 0.01, '#ffffff'));
  parts.push(soft(dw + 0.14, 0.08, 0.22, 0.02, 0, dh + 0.03, 0.01, '#ffffff'));
  parts.push(box(dw + 0.1, 0.03, 0.3, 0, 0.015, 0.1, '#e9a77e'));
  const roof = new THREE.Shape();
  roof.moveTo(-W / 2 - 0.1, 0); roof.lineTo(W / 2 + 0.1, 0); roof.lineTo(0, 0.36); roof.lineTo(-W / 2 - 0.1, 0);
  parts.push({ geometry: new THREE.ExtrudeGeometry(roof, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.025, bevelSegments: 2 }), matrix: place(0, H + 0.02, -0.12), color: '#d8613c' });
  house.add(made(parts, m));
  house.add(made([box(dw, dh, 0.02, 0, dh / 2, -0.1, '#6b4632')], m, { casts: false, takes: false }));
  const leaf = new THREE.Group();
  leaf.position.set(dw / 2, 0, 0.06);
  leaf.add(made([
    soft(dw - 0.02, dh - 0.02, 0.05, 0.02, -dw / 2, dh / 2, 0, '#2f8f8a'),
    ...[0.3, 0.75].map((y) => soft(dw * 0.6, 0.3, 0.02, 0.02, -dw / 2, y, 0.025, '#4aa7a0')),
    ball(0.03, -dw + 0.09, dh * 0.5, 0.05, '#f2c44a'),
  ], m));
  house.add(leaf);
  house.leaf = leaf;
  return house;
}

/** The tractor, looking to +x, with a plough of three blades behind it. */
const REAR = 0.4, FRONT = 0.24, PLOUGH = -0.98;
function tractor(m) {
  const t = new THREE.Group(), green = '#2fa04c', deep = '#1f7a37', yellow = '#f7c531', dark = '#33363f';
  t.add(made([
    soft(0.86, 0.32, 0.36, 0.08, 0.38, 0.56, 0, green), soft(0.62, 0.05, 0.26, 0.02, 0.42, 0.735, 0, deep),
    soft(1.2, 0.14, 0.26, 0.03, 0.12, 0.36, 0, dark),
    box(0.02, 0.2, 0.26, 0.815, 0.55, 0, dark), ...[-1, 1].map((s) => ball(0.05, 0.8, 0.66, s * 0.13, '#fff6c8', { sx: 0.5 })),
    box(0.44, 0.03, 0.022, 0.42, 0.52, 0.185, yellow), box(0.44, 0.03, 0.022, 0.42, 0.52, -0.185, yellow),
    // The seat, the wheel to steer by, the pipe.
    soft(0.3, 0.08, 0.32, 0.03, -0.36, 0.53, 0, dark), soft(0.07, 0.3, 0.32, 0.03, -0.53, 0.66, 0, dark, { rz: 0.12 }),
    rod([0.04, 0.6, 0], [-0.06, 0.82, 0], 0.016, dark, 8), hoop(0.11, 0.016, -0.065, 0.83, 0, dark, { ry: PI / 2, rx: 0, rz: 0 }, 20),
    drum(0.026, 0.026, 0.3, 0.62, 0.86, 0, dark, {}, 10), drum(0.036, 0.03, 0.05, 0.62, 1.02, 0, dark, {}, 10),
    // Guards over the big wheels.
    ...[-1, 1].map((s) => ({ geometry: new THREE.CylinderGeometry(REAR + 0.045, REAR + 0.045, 0.17, 20, 1, true, -0.2, PI * 0.78), matrix: place(-0.36, REAR, s * 0.34, { rx: PI / 2, ry: PI * 0.55 }), color: green })),
    // The plough: a beam and three bent blades.
    rod([-0.5, 0.3, 0], [-0.8, 0.26, 0], 0.025, dark, 8), rod([-0.8, 0.26, -0.18], [-0.8, 0.26, 0.18], 0.028, '#d2362b', 8),
    ...[-0.15, 0, 0.15].flatMap((z) => [rod([-0.8, 0.26, z], [PLOUGH + 0.06, 0.2, z], 0.02, '#d2362b', 8), rod([PLOUGH + 0.06, 0.2, z], [PLOUGH, 0.02, z], 0.018, '#d2362b', 8),
      { geometry: new THREE.ConeGeometry(0.055, 0.17, 4), matrix: place(PLOUGH + 0.05, 0.05, z, { rz: -2.1, sz: 0.5 }), color: '#aeb8c2' }]),
  ], m));
  t.wheels = [[-0.36, REAR, 0.35, 0.17], [-0.36, REAR, -0.35, 0.17], [0.56, FRONT, 0.27, 0.12], [0.56, FRONT, -0.27, 0.12]].map(([x, r, z, w]) => {
    const parts = [drum(r * 0.94, r * 0.94, w, 0, 0, 0, dark, { rx: PI / 2 }, 26), drum(r * 0.58, r * 0.58, w + 0.02, 0, 0, 0, yellow, { rx: PI / 2 }, 20), drum(r * 0.2, r * 0.2, w + 0.05, 0, 0, 0, '#d9971a', { rx: PI / 2 }, 12)];
    const lugs = r > 0.3 ? 14 : 10;
    for (let i = 0; i < lugs; i += 1) { const a = (i * TAU) / lugs; parts.push(box(0.05, 0.05, w * 0.98, Math.cos(a) * r * 0.93, Math.sin(a) * r * 0.93, 0, dark, { rz: a })); }
    for (let i = 0; i < 5; i += 1) { const a = (i * TAU) / 5; parts.push(drum(r * 0.09, r * 0.09, w + 0.026, Math.cos(a) * r * 0.38, Math.sin(a) * r * 0.38, 0, '#b97c10', { rx: PI / 2 }, 8)); }
    const wheel = made(parts, m);
    wheel.position.set(x, r, z);
    wheel.r = r;
    t.add(wheel);
    return wheel;
  });
  return t;
}

/** The strip of field: a bed of bare soil, higher at the back so its top is seen, and three rows of furrows that lengthen. */
const FIELD = { wide: 3.3, deep: 1.34, z: -2.88, tilt: 0.1, top: 0.09, rows: [-3.3, -2.88, -2.46] };
const soilAt = (z) => FIELD.top + (FIELD.z - z) * Math.tan(FIELD.tilt);
function field(m) {
  const g = new THREE.Group();
  const bed = made([soft(FIELD.wide, 0.16, FIELD.deep, 0.05, 0, -0.08, 0, '#b77d49')], m);
  const lumps = [];
  for (let i = 0; i < 26; i += 1) lumps.push(ball(0.018 + 0.012 * ((i * 7) % 5) / 5, (((i * 0.618) % 1) - 0.5) * (FIELD.wide - 0.2), 0.002, (((i * 0.383) % 1) - 0.5) * (FIELD.deep - 0.15), '#a56c3b', { sy: 0.5 }, 6));
  const tilted = new THREE.Group();
  tilted.position.set(0, FLOOR + FIELD.top, FIELD.z);
  tilted.rotation.x = FIELD.tilt;
  tilted.add(bed, made(lumps, m, { casts: false }));
  g.rows = FIELD.rows.map((z, i) => {
    const s = i % 2 ? -1 : 1, long = FIELD.wide - 0.14, parts = [box(long, 0.012, 0.38, s * long / 2, 0.003, 0, '#5e3519')];
    for (const at of [-0.126, 0, 0.126]) parts.push({ geometry: new THREE.CylinderGeometry(0.05, 0.05, long, 10, 1), matrix: place(s * long / 2, 0.0, at, { rz: PI / 2, sx: 0.85 }), color: '#8b5429' });
    const row = made(parts, m);
    row.position.set(-s * long / 2, 0.002, (z - FIELD.z) / Math.cos(FIELD.tilt));
    row.long = long;
    tilted.add(row);
    return row;
  });
  g.add(tilted);
  return g;
}

/** The fire engine, looking to +x: an open cab with a window to see the driver by, lockers, a ladder on the roof, a lamp. */
const CAB = { x: 0.86, seat: 0.3 };
function fireEngine(m) {
  const e = new THREE.Group(), red = '#e2322a', deep = '#b8231d', cream = '#fff3da', steel = '#ccd5dc', dark = '#33363f';
  const parts = [
    soft(2.62, 0.14, 0.8, 0.04, 0, 0.27, 0, dark),
    // Behind: the body with its lockers, and a band of cream along it.
    soft(1.68, 0.76, 0.86, 0.07, -0.48, 0.7, 0, red), box(1.6, 0.075, 0.876, -0.48, 0.44, 0, cream),
    ...[-0.98, -0.48].flatMap((x) => [soft(0.42, 0.4, 0.03, 0.03, x, 0.76, 0.43, steel), ...[0, 1, 2, 3].map((i) => box(0.38, 0.01, 0.01, x, 0.63 + i * 0.085, 0.449, '#98a5b0'))]),
    // The reel the hose is wound on.
    drum(0.19, 0.19, 0.05, 0.06, 0.76, 0.43, dark, { rx: PI / 2 }, 24), hoop(0.14, 0.03, 0.06, 0.76, 0.455, '#f2c44a', {}, 24), hoop(0.08, 0.028, 0.06, 0.76, 0.455, '#e0a92c', {}, 20), drum(0.04, 0.04, 0.04, 0.06, 0.76, 0.46, steel, { rx: PI / 2 }, 12),
    // The cab: doors, posts, roof, and the back of it.
    soft(0.92, 0.5, 0.84, 0.06, 0.86, 0.56, 0, red), box(0.86, 0.06, 0.852, 0.86, 0.44, 0, cream),
    box(0.05, 0.6, 0.8, 0.42, 1.03, 0, red), ...[-1, 1].map((s) => rod([1.29, 0.78, s * 0.38], [1.2, 1.32, s * 0.38], 0.028, red, 8)),
    ...[-1, 1].map((s) => rod([0.44, 0.78, s * 0.39], [0.44, 1.32, s * 0.39], 0.034, red, 8)),
    soft(0.9, 0.09, 0.86, 0.035, 0.81, 1.35, 0, deep), box(0.012, 0.44, 0.7, 1.25, 1.06, 0, '#bfe6f5', { rz: 0.16 }),
    soft(0.09, 0.14, 0.84, 0.03, 1.33, 0.3, 0, steel), ...[-1, 1].map((s) => ball(0.07, 1.315, 0.52, s * 0.28, '#fff6c8', { sx: 0.45 })),
    box(0.1, 0.02, 0.02, 0.62, 0.62, 0.432, steel),
    // The ladder, lying on the roof on two rests.
    ...[-1, 1].map((s) => rod([-1.36, 1.3, 0.2 + s * 0.12], [0.36, 1.2, 0.2 + s * 0.12], 0.026, '#f2c44a', 8)),
    ...Array.from({ length: 9 }, (_, i) => rod([-1.28 + i * 0.19, 1.295 - i * 0.011, 0.08], [-1.28 + i * 0.19, 1.295 - i * 0.011, 0.32], 0.018, '#f2c44a', 6)),
    box(0.06, 0.2, 0.34, -1.1, 1.17, 0.2, steel), box(0.06, 0.14, 0.34, 0.1, 1.13, 0.2, steel),
  ];
  e.add(made(parts, m));
  e.wheels = [[-0.78, 0.4], [-0.78, -0.4], [0.86, 0.4], [0.86, -0.4]].map(([x, z]) => {
    const r = 0.25, p = [drum(r, r, 0.15, 0, 0, 0, dark, { rx: PI / 2 }, 26), drum(r * 0.56, r * 0.56, 0.17, 0, 0, 0, steel, { rx: PI / 2 }, 20), drum(r * 0.2, r * 0.2, 0.19, 0, 0, 0, red, { rx: PI / 2 }, 12)];
    for (let i = 0; i < 6; i += 1) { const a = (i * TAU) / 6; p.push(drum(0.018, 0.018, 0.178, Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4, 0, '#7f8b96', { rx: PI / 2 }, 6)); }
    const wheel = made(p, m);
    wheel.position.set(x, r, z);
    e.add(wheel);
    return wheel;
  });
  // The lamp: a blue dome, and two soft beams that go round.
  const lamp = quiet(new THREE.Mesh(new THREE.SphereGeometry(0.1, 18, 10, 0, TAU, 0, PI / 2), new THREE.MeshStandardMaterial({ color: '#2f86ff', emissive: '#2f86ff', emissiveIntensity: 0.6, roughness: 0.3 })));
  lamp.position.set(0.78, 1.42, 0);
  // Inside the dome a bright side goes round, and a soft blue light swells as it comes to the front.
  const beam = quiet(new THREE.Mesh(new THREE.SphereGeometry(0.103, 10, 8, -0.7, 1.4, 0.2, PI / 2 - 0.25), new THREE.MeshBasicMaterial({ color: '#e6f4ff', toneMapped: false })));
  lamp.add(beam);
  e.add(lamp);
  e.lamp = lamp;
  return e;
}

/** A heap of straw. */
function strawHeap(m) {
  const parts = [ball(0.3, 0, 0.02, 0, '#e3b548', { sy: 0.55, sz: 0.7 })];
  for (let i = 0; i < 42; i += 1) {
    const a = i * 2.399, r = 0.1 + 0.2 * ((i * 0.618) % 1), y = 0.16 * (1 - (r / 0.34) ** 2) + 0.02;
    const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.7, l = 0.12;
    parts.push(rod([x - Math.cos(a * 1.7) * l, Math.max(0.012, y - 0.03), z - 0.03], [x + Math.cos(a * 1.7) * l, y + 0.05 + 0.04 * (i % 3), z + 0.05], 0.009, i % 3 ? '#f2cb5e' : '#c9962f', 4));
  }
  return made(parts, m);
}
/** A toy flame: a round drop with a pointed top, one colour inside another. */
function flame() {
  const g = new THREE.Group();
  const drop = (r, h, color, z) => {
    const pts = [[0, 0], [0.62, 0.05], [0.95, 0.2], [1, 0.34], [0.82, 0.52], [0.5, 0.7], [0.22, 0.86], [0, 1]].map(([x, y]) => new THREE.Vector2(x * r, y * h));
    const mesh = quiet(new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(12).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 14), new THREE.MeshBasicMaterial({ color, toneMapped: false })));
    mesh.position.z = z;
    return mesh;
  };
  g.add(drop(0.15, 0.56, '#ff7a1c', 0), drop(0.1, 0.38, '#ffb524', 0.075), drop(0.055, 0.22, '#fff1a0', 0.135));
  return g;
}

/* ------------------------------------------------------------- the play -- */

const MAIN = [0, -2.2];
const LEFT = [-3.75, -2.3], RIGHT = [3.75, -2.3];
const ROW = { doctor: [-1.36, -2.76], teacher: [-0.68, -2.76], postman: [0, -2.76], farmer: [0.68, -2.76], firefighter: [1.36, -2.76] };
const SPOT = {
  doctor: [-0.4, -2.22], patient: [0.36, -2.2],
  teacher: [-0.55, -2.36], girl: [0.72, -2.5], boy: [1.24, -2.5],
  door: [1.58, -3.1], inside: [1.58, -3.35], meet: [1.1, -2.3], back: [1.42, -2.72],
  hose: [0.56, -2.32], fire: [1.5, -2.55],
};
const STOOL = 0.44;
const RIDE = { z: -2.42, from: -3.7, to: 0.04, t: [0.6, 2.4], yaw: -0.2 };
/**
 * The tractor: three passes over the field, turning towards the child at each
 * end, and the last bit of a row is turned over under it as it turns. All
 * three rows are done by 6.1 s; then it comes back to the middle, to `stop`.
 */
const PASS = { start: 0.72, reach: 1.42, ends: [2.5, 2.85, 4.15, 4.5, 5.75, 6.1, 6.95], stop: 0.12, z: -2.6 };
const ENGINE = { z: -3.02, from: -4.9, to: -0.82, t: [0.95, 2.95] };

/** Who is on the stand on each step, where they begin, and the walks they make. `L` is the language's word times. */
function cast(act, L) {
  const go = (t0, t1, to, more = {}) => ({ t: [t0, t1], to, ...more });
  const enter = [go(0.05, 1.45, MAIN, { ease: 'out' })];
  const leave = (from, t1 = 1.15, more = {}) => ({ start: from, moves: [go(0.02, t1, RIGHT, { ease: 'in', ...more })] });
  switch (act) {
    case 'hello': {
      const a = L.all;
      return {
        girl: { start: [-0.36, -2.2], moves: [go(a - 0.25, a + 0.75, [-1.72, -2.42], { ease: 'both' })] },
        boy: { start: [0.36, -2.2], moves: [go(a - 0.25, a + 0.75, [1.72, -2.42], { ease: 'both' })] },
        postman: { start: [-3.9, -2.74], moves: [go(a - 0.1, a + 1.5, ROW.postman, { ease: 'out' })] },
        teacher: { start: [-4.2, -2.74], moves: [go(a + 0.05, a + 1.6, ROW.teacher, { ease: 'out' })] },
        doctor: { start: [-4.5, -2.74], moves: [go(a + 0.2, a + 1.7, ROW.doctor, { ease: 'out' })] },
        farmer: { start: [3.9, -2.74], moves: [go(a - 0.1, a + 1.5, ROW.farmer, { ease: 'out' })] },
        firefighter: { start: [4.2, -2.74], moves: [go(a + 0.05, a + 1.6, ROW.firefighter, { ease: 'out' })] },
      };
    }
    case 'doctor': return {
      doctor: { start: ROW.doctor, moves: [go(0.15, 1.35, MAIN, { ease: 'both' })] },
      teacher: { start: ROW.teacher, moves: [go(0.02, 1.2, [-4, -2.8], { ease: 'in' })] },
      postman: { start: ROW.postman, moves: [go(0.02, 1.3, [-4, -2.8], { ease: 'in' })] },
      farmer: { start: ROW.farmer, moves: [go(0.02, 1.2, [4, -2.8], { ease: 'in' })] },
      firefighter: { start: ROW.firefighter, moves: [go(0.02, 1.1, [4, -2.8], { ease: 'in' })] },
      girl: { start: [-1.72, -2.42], moves: [go(0, 0.8, [-3.8, -2.3], { ease: 'in', run: true })] },
      boy: { start: [1.72, -2.42], moves: [go(0, 0.8, [3.8, -2.3], { ease: 'in', run: true })] },
    };
    case 'stethoscope': return {
      doctor: { start: MAIN, moves: [go(0.1, 0.8, SPOT.doctor, { side: true })] },
      boy: { start: RIGHT, moves: [go(0, 1.1, SPOT.patient, { ease: 'out', run: true })] },
    };
    case 'teacher': return { doctor: leave(SPOT.doctor), boy: leave(SPOT.patient, 1.05, { run: true }), teacher: { start: LEFT, moves: enter } };
    case 'book': return {
      teacher: { start: MAIN, moves: [go(0.05, 0.75, SPOT.teacher, { side: true })] },
      girl: { start: RIGHT, moves: [go(0, 1.05, SPOT.girl, { ease: 'out', run: true })] },
      boy: { start: [4.3, -2.4], moves: [go(0.05, 1.15, SPOT.boy, { ease: 'out', run: true })] },
    };
    case 'postman': return { teacher: leave(SPOT.teacher, 1.3), girl: leave(SPOT.girl, 1.1, { run: true }), boy: leave(SPOT.boy, 1.0, { run: true }), postman: { start: LEFT, moves: enter } };
    case 'letters': return {
      postman: { start: MAIN, moves: [go(0.02, 0.66, LEFT, { ease: 'in', run: true })] },
      girl: { start: SPOT.inside, moves: [go(2.45, 3.3, SPOT.meet, { ease: 'both' }), go(5.9, 6.8, SPOT.back, { side: true })] },
    };
    case 'farmer': return { postman: { start: MAIN, moves: [] }, girl: { start: SPOT.back, moves: [go(0, 0.4, SPOT.inside, { ease: 'both' })] }, farmer: { start: LEFT, moves: enter } };
    case 'tractor': return { farmer: { start: MAIN, moves: [go(0.02, 0.8, LEFT, { ease: 'in', run: true })] } };
    case 'firefighter': return { farmer: { start: MAIN, moves: [] }, firefighter: { start: RIGHT, moves: enter } };
    case 'engine': return { firefighter: { start: MAIN, moves: [go(0.12, 0.92, LEFT, { ease: 'in', run: true })] } };
    default: return {};
  }
}

const EASE = { in: (k) => k ** 1.7, out: (k) => 1 - (1 - k) ** 1.9, both: smooth };

/** Where somebody is at second `t` of a part, how far they have walked, and which way they face. */
function whereabouts(part, t, out) {
  let [x, z] = part.start;
  Object.assign(out, { gone: 0, stride: 0, run: 0, facing: home(x, z) });
  for (const move of part.moves) {
    const [t0, t1] = move.t, [ex, ez] = move.to, long = Math.hypot(ex - x, ez - z);
    if (t <= t0) break;
    if (t >= t1) { out.gone += long; x = ex; z = ez; out.facing = home(x, z); continue; }
    const s = (EASE[move.ease] ?? smooth)(clamp01((t - t0) / (t1 - t0)));
    const going = move.side ? home(x, z) : Math.atan2(ex - x, ez - z);
    const turn = Math.min(0.3, (t1 - t0) / 3), first = move.ease === 'out' ? 1 : smooth((t - t0) / turn), last = move.ease === 'in' ? 0 : smooth((t1 - t) / turn);
    // A walk from side to side shows a little of the face: the body is turned part of the way back to the child.
    const shown = move.side ? going : veer(going, home(mix(x, ex, s), mix(z, ez, s)), 0.2);
    out.facing = move.ease === 'in' ? veer(home(x, z), shown, first) : veer(home(ex, ez), veer(home(x, z), shown, first), last);
    out.gone += long * s;
    out.stride = clamp01(Math.min(long * s, long * (1 - s)) / 0.12);
    if (move.ease === 'in' || move.ease === 'out') out.stride = move.ease === 'in' ? clamp01((long * s) / 0.12) : clamp01((long * (1 - s)) / 0.12);
    out.run = move.run ? 1 : 0;
    x = mix(x, ex, s); z = mix(z, ez, s);
    break;
  }
  out.x = x; out.z = z;
  return out;
}

/** The language the class is hearing: the folder of the clip that plays, or the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  const lang = /audio\/([a-z]+)\//.exec(String(clip?.src ?? clip))?.[1] ?? document.body.dataset.lang ?? 'en';
  return WORDS.hello[lang] ? lang : 'en';
}

const A = new THREE.Vector3(), B = new THREE.Vector3(), H = new THREE.Vector3(), Z = new THREE.Vector3();
/** How far off to the side somebody is out of the flat picture, and is not drawn. */
const AWAY = 3.6;

AFRAME.registerComponent('jobslife', {
  schema: {
    /** The words of each step, in step order: the ids of its objects joined by +, the steps by a space. */
    words: { type: 'string', default: '' },
    /** The Hindi of each step's word, in step order, with a | between them. */
    hindi: { type: 'string', default: '' },
  },

  init() {
    const root = new THREE.Group();
    this.root = root;
    this.words = this.data.words.split(/\s+/).filter(Boolean).map((ids) => ids.split('+'));
    this.matte = matte();
    this.cards = this.data.hindi.split('|').filter(Boolean).map(hindiCard);
    if (this.cards.length) root.add(...this.cards);
    root.add(standAndLight(this.matte));

    // Everybody is painted from the same two pots: one for bodies, one for eyes and mouths.
    const pot = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
    const inks = this.inks = { skin: pot(), face: pot() };
    this.people = {}; this.at = {};
    for (const name of Object.keys(FOLK)) {
      this.people[name] = person(FOLK[name], inks);
      this.at[name] = { x: 0, z: 0 };
      root.add(this.people[name].group);
    }
    const P = this.people;
    this.round = softRound();
    this.glow = glowSprite(this.round);

    // The stethoscope hangs on the doctor and is drawn in the space of the doctor's body.
    this.scopeInk = new THREE.MeshStandardMaterial({ color: '#0c6f86', roughness: 0.45, emissive: '#25d6f0', emissiveIntensity: 0 });
    this.scopeSteel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: '#ffd24a', emissiveIntensity: 0 });
    this.scope = new Cord(8, 0.02, this.scopeInk, 32, 6);
    this.ears = [new Cord(3, 0.011, this.scopeInk, 10, 5), new Cord(3, 0.011, this.scopeInk, 10, 5)];
    this.drum = made([drum(0.07, 0.07, 0.03, 0, 0, 0, '#dfe7ec', { rx: PI / 2 }, 24), hoop(0.068, 0.013, 0, 0, 0.012, '#127f93', {}, 24), drum(0.018, 0.024, 0.03, 0, 0, 0.028, '#b9c5cd', { rx: PI / 2 }, 12)], this.scopeSteel, { casts: false, takes: false });
    this.tips = [0, 1].map(() => made([ball(0.02, 0, 0, 0, '#b9c5cd', {}, 8)], this.scopeSteel, { casts: false, takes: false }));
    for (const ear of this.ears) ear.mesh.userData.castShadow = false;
    P.doctor.body.add(this.scope.mesh, this.ears[0].mesh, this.ears[1].mesh, this.drum, ...this.tips);

    this.postbag = postBag(P.postman, this.matte);
    this.thumb = made([{ geometry: new THREE.CapsuleGeometry(0.021, 0.055, 4, 8), matrix: place(0, 0, 0), color: '#f2b62c' }], this.matte, { casts: false, takes: false });
    P.firefighter.arms[0].hand.add(this.thumb);

    this.vehicleInk = { tractor: matte(), engine: matte() };
    this.vehicleInk.tractor.emissive.set('#8dff9a'); this.vehicleInk.engine.emissive.set('#ff7a4a');
    const cloud = new THREE.SphereGeometry(1, 10, 7), clouds = (count) => {
      const all = new THREE.Group();
      for (let i = 0; i < count; i += 1) { const c = quiet(new THREE.Mesh(cloud, this.cloudInk)); c.renderOrder = 2; all.add(c); }
      return all;
    };
    this.cloudInk = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.85, depthWrite: false });
    this.hoseInk = new THREE.MeshStandardMaterial({ color: '#e8b534', roughness: 0.7 });
    this.waterInk = new THREE.MeshStandardMaterial({ color: '#3aa6f2', roughness: 0.15, emissive: '#3aa6f2', emissiveIntensity: 0.35, transparent: true, opacity: 0.82, depthWrite: false });
    this.hose = new Cord(5, 0.028, this.hoseInk, 22, 7);
    this.water = new Cord(5, 0.034, this.waterInk, 20, 7);
    this.water.mesh.userData.castShadow = false; this.water.mesh.renderOrder = 2;

    // The tools. Each is made when it is first asked for, and kept: `this.props.heart` makes the heart.
    this.props = {};
    const make = {
      bag: () => doctorBag(this.matte), stool: () => stool(this.matte, STOOL), heart, book: () => bigBook(this.matte),
      letter: () => made(envelopeParts(0.3, 0.2, 0, 0, 0), this.matte, { takes: false }), bike: () => bicycle(this.matte), house: () => houseFront(this.matte),
      tractor: () => tractor(this.vehicleInk.tractor), field: () => field(this.matte), straw: () => strawHeap(this.matte),
      engine: () => {
        const e = fireEngine(this.vehicleInk.engine), halo = glowSprite(this.round);
        halo.material.color.set('#4aa0ff'); halo.scale.set(0.62, 0.62, 1); halo.position.set(0.78, 1.46, -0.1);
        e.add(halo); e.halo = halo;
        return e;
      },
      flames: () => {
        const all = new THREE.Group();
        for (const [x, z] of [[-0.17, 0.02], [0.16, 0.04], [0, -0.02]]) { const f = flame(); f.position.set(x, 0.1, z); all.add(f); }
        return all;
      },
      steam: () => clouds(9), puffs: () => clouds(3),
      glow: () => this.glow, hose: () => this.hose.mesh, water: () => this.water.mesh, drops: () => this.drops,
      nozzle: () => made([drum(0.03, 0.045, 0.2, 0, 0.05, 0, '#f2c44a', {}, 14), drum(0.05, 0.05, 0.04, 0, -0.05, 0, '#c4261e', {}, 14), drum(0.04, 0.032, 0.03, 0, 0.16, 0, '#c4261e', {}, 14)], this.matte, { takes: false }),
      ring: () => made([-1, 0, 1].map((i) => box(0.014, 0.075, 0.012, Math.sin(i * 0.7) * 0.13, Math.cos(i * 0.7) * 0.13, 0, '#f0a412', { rz: -i * 0.7 })), this.matte, { casts: false, takes: false }),
    };
    this.drops = quiet(new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 6, 4), new THREE.MeshStandardMaterial({ color: '#8fd3ff', roughness: 0.2, emissive: '#4ab4f5', emissiveIntensity: 0.4 }), 30));
    this.drops.frustumCulled = false;
    for (const [name, build] of Object.entries(make)) {
      Object.defineProperty(this.props, name, {
        configurable: true, enumerable: false,
        get: () => {
          const prop = build();
          prop.visible = false;
          // A late comer is told of its shadows here; those made at the start are told by the stage.
          prop.traverse((o) => { if (o.isMesh) { o.castShadow = o.userData.castShadow !== false; o.receiveShadow = o.userData.receiveShadow !== false; } });
          root.add(prop);
          Object.defineProperty(this.props, name, { value: prop, enumerable: true });
          return prop;
        },
      });
    }
    for (const name of ['glow', 'drops']) root.add(this.props[name]); // these two are asked for by their own names
    this.el.setObject3D('life', root);
  },

  remove() {
    for (const who of Object.values(this.people)) unmake(who);
    for (const ink of Object.values(this.inks)) ink.dispose();
    this.root.traverse((o) => {
      if (o.isMesh || o.isSprite) {
        if (o.isMesh) o.geometry.dispose();
        for (const m of [].concat(o.material)) { m.map?.dispose?.(); m.dispose(); }
      }
    });
    this.el.removeObject3D('life');
  },

  tick() {
    const step = Math.min(stepNumber(), ACTS.length), act = ACTS[step - 1], t = stepSeconds();
    const L = WORDS[act][spoken()], P = this.people;
    this.L = L;
    this.hang(step, act, t, L);
    /** A clock that never starts a step where it started the last: for blinking and breathing. */
    const clock = step * 7.3 + t;
    this.clock = clock;
    const page = cast(act, L);
    for (const [name, who] of Object.entries(P)) {
      const part = page[name];
      rest(who);
      who.group.visible = Boolean(part);
      for (const leg of who.legs) leg.scale.setScalar(1);
      if (!part) continue;
      const at = whereabouts(part, t, this.at[name]);
      who.group.position.set(at.x, FLOOR, at.z);
      who.group.rotation.set(0, at.facing, 0);
      stride(who, at.gone, at.stride, at.run);
      if (at.stride < 1) breathe(who, clock);
      blink(who, clock);
      who.group.visible = Math.abs(at.x) < AWAY;
    }
    for (const prop of Object.values(this.props)) { prop.visible = false; prop.scale.setScalar(1); prop.rotation.set(0, 0, 0); }
    this.thumb.visible = false;
    this.postbag.letters.visible = true;
    this.scopeInk.emissiveIntensity = 0; this.scopeSteel.emissiveIntensity = 0;
    this.vehicleInk.tractor.emissiveIntensity = 0; this.vehicleInk.engine.emissiveIntensity = 0;
    this.scoped = { worn: 0, held: 0, target: null };
    this.bagTo = 0;
    this[act](t, L);
    if (P.doctor.group.visible) this.wearScope();
  },

  /** Bring in the words of this step at the second this language says them. */
  hang(step, act, t, L) {
    this.cards.forEach((card, i) => {
      const size = i === step - 1 && card.userData.ready ? pop(t, L.name + 0.14) : 0;
      card.visible = size > 0;
      if (size) card.scale.setScalar(size);
    });
    const ids = this.words[step - 1];
    if (!ids) return;
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const size = pop(t, L.name) || 0.0001;
      el.object3D.scale.setScalar(size);
      const letters = el.components?.letter3d;
      if (letters?.glow) letters.glow.visible = false; // on a pale page its halo is a smudge
    });
  },

  /* ---- small things the steps are made of ---- */

  show(name, x, y, z, ry = 0, size = 1) {
    const p = this.props[name];
    p.visible = size > 0.002;
    p.position.set(x, y, z);
    p.rotation.set(0, ry, 0);
    p.scale.setScalar(Math.max(0.001, size));
    return p;
  },

  shine(x, y, z, wide, high, much) {
    const g = this.glow;
    g.visible = much > 0.01;
    g.position.set(x, y, z);
    g.scale.set(wide, high, 1);
    g.material.opacity = 0.9 * much;
  },

  turn(who, x, z, much) {
    const p = who.group.position;
    who.group.rotation.y = veer(who.group.rotation.y, Math.atan2(x - p.x, z - p.z), much);
  },

  /** The doctor's bag: in the hand on his -x side, or `put` down on the stand beside him. */
  carryBag(put = 0) {
    const d = this.people.doctor;
    handAt(d, 0, H);
    this.show('bag', mix(H.x, d.group.position.x - 0.36, put), mix(H.y - 0.01, FLOOR + 0.27, put), mix(H.z + 0.01, d.group.position.z + 0.02, put), d.group.rotation.y * (1 - put));
  },

  /** The teacher's book, shut, under her arm on her -x side. */
  bookUnderArm(size = 1) {
    const w = this.people.teacher, b = this.props.book;
    armTo(w, 0, -w.wide - 0.1, w.torso * 0.28, 0.17, 1);
    w.group.updateWorldMatrix(true, true);
    A.set(-w.wide - 0.075, w.torso * 0.4, 0.17); w.body.localToWorld(A);
    b.visible = true; b.position.copy(A); b.scale.setScalar(size);
    b.rotation.set(0, w.group.rotation.y + PI / 2, 0);
    b.open(0);
  },

  /** The stethoscope, from round the neck (`worn` 0) to in the ears (1); its round end from the chest (`held` 0) to a place in the room (1). */
  wearScope() {
    const d = this.people.doctor, { worn, held, target } = this.scoped, k = smooth(worn), h = smooth(held);
    d.group.updateWorldMatrix(true, true);
    const P = this.scope.points;
    const NECK = [[-0.088, 0.33, 0.212], [-0.115, 0.46, 0.165], [-0.135, 0.545, 0.03], [0, 0.56, -0.135], [0.135, 0.545, 0.03], [0.115, 0.46, 0.165], [0.1, 0.31, 0.214], [0.092, 0.19, 0.232]];
    // The end that listens.
    A.set(...NECK[7]);
    if (target && h > 0) { B.copy(target); d.body.worldToLocal(B); A.lerp(B, h); }
    const jx = mix(NECK[0][0], 0, k), jy = mix(NECK[0][1], 0.37, k), jz = mix(NECK[0][2], 0.235, k);
    for (let i = 0; i < 8; i += 1) {
      const u = i / 7;
      // In use it hangs from under the chin to the hand, with a soft sag.
      const ux = mix(0, A.x, u), uy = mix(0.37, A.y, u) - 0.13 * Math.sin(PI * u), uz = mix(0.235, A.z, u) + 0.05 * Math.sin(PI * u);
      const lift = Math.sin(PI * k) * (i > 0 && i < 6 ? 0.5 : 0);
      P[i].set(mix(NECK[i][0], ux, k), mix(NECK[i][1], uy, k) + lift * Math.sin((PI * i) / 6), mix(NECK[i][2], uz, k));
    }
    if (h > 0 && k < 1) { P[7].copy(A); P[6].lerp(A, h * 0.45 * (1 - k)); }
    P[7].copy(A);
    this.scope.lay();
    this.drum.position.copy(A);
    this.drum.quaternion.identity();
    if (target && h > 0 && this.drumWay) { // turned to lie flat on what it listens to
      B.copy(this.drumWay).transformDirection(d.body.matrixWorld.clone().invert());
      this.drum.quaternion.slerp(Q.setFromUnitVectors(FACE, B), h);
    }
    [-1, 1].forEach((s, i) => {
      A.set(s * d.R * 1.03, -d.R * 0.02, d.R * 0.1); d.skull.localToWorld(A); d.body.worldToLocal(A);
      const e = this.ears[i].points;
      e[2].set(mix(NECK[0][0] + s * 0.045, A.x, k), mix(0.16, A.y, k), mix(0.236, A.z, k));
      e[1].set(mix(NECK[0][0] + s * 0.035, s * 0.17, k), mix(0.25, A.y * 0.5 + 0.2, k), mix(0.226, 0.2, k));
      e[0].set(jx, jy, jz);
      this.ears[i].lay();
      this.tips[i].position.copy(e[2]);
    });
  },

  lightScope(much) {
    this.scopeInk.emissiveIntensity = 0.55 * much;
    this.scopeSteel.emissiveIntensity = 0.35 * much;
  },

  /** The postman on his bicycle at `x`, having come `gone` metres. `down` is his near foot on the ground. */
  ride(x, gone, down, t, handsFree = 0) {
    const w = this.people.postman, b = this.show('bike', x, FLOOR, RIDE.z, RIDE.yaw);
    w.group.visible = Math.abs(x) < AWAY; b.visible = w.group.visible;
    if (!b.visible) return;
    for (const wheel of b.wheels) wheel.rotation.z = -gone / WHEEL;
    const a = -gone * 2.3;
    b.pedals.forEach((p, i) => p.position.set(b.crank[0] + Math.cos(a + i * PI) * 0.095, b.crank[1] + Math.sin(a + i * PI) * 0.095, 0));
    b.updateWorldMatrix(true, true);
    A.set(-0.15, 0.62, 0); b.localToWorld(A);
    rest(w);
    blink(w, this.clock, 'laugh');
    w.group.position.set(A.x, A.y - w.leg + 0.035, A.z);
    w.group.rotation.set(0, PI / 2 + RIDE.yaw, 0);
    w.body.rotation.set(0.12 * (1 - handsFree * 0.6), -0.42, 0);
    w.head.rotation.y = -0.62;
    [1, -1].forEach((s, i) => { // leg 0 is the one on the child's side (+z of the bicycle)
      A.set(0.0, 0.05, s * 0.12); b.pedals[i].localToWorld(A);
      footTo(w, i, A.x, A.y, A.z);
      if (!i && down > 0) { B.set(-0.02, 0.05, 0.27); b.localToWorld(B); A.lerp(B, down); footTo(w, 0, A.x, A.y, A.z); }
    });
    A.set(0.22, 0.83, 0.2); b.localToWorld(A); reachFor(w, 0, A.x, A.y, A.z, 1);
    A.set(0.22, 0.83, -0.2); b.localToWorld(A); reachFor(w, 1, A.x, A.y, A.z, 1);
  },

  /** The farmer on the tractor at `x`, `z`, the tractor turned by `yaw`. */
  drive(x, z, yaw, gone, t) {
    const w = this.people.farmer, v = this.props.tractor;
    v.visible = w.group.visible = Math.abs(x) < AWAY + 0.6;
    if (!v.visible) return;
    v.position.set(x, FLOOR + soilAt(z) * smooth((1.95 - Math.abs(x)) / 0.35), z);
    v.rotation.set(0, yaw, 0);
    v.position.y += 0.008 * Math.sin(t * 34);
    for (const wheel of v.wheels) wheel.rotation.z = -gone / wheel.r;
    v.updateWorldMatrix(true, true);
    rest(w);
    blink(w, this.clock, 'laugh');
    A.set(-0.33, 0.57, 0); v.localToWorld(A);
    w.group.position.set(A.x, A.y - w.leg + 0.05, A.z);
    w.group.rotation.set(0, PI / 2 + yaw, 0);
    const to = -Math.cos(yaw);
    w.body.rotation.set(0.06, 0.3 * to, 0);
    w.head.rotation.y = 0.75 * to;
    [1, -1].forEach((s, i) => { A.set(0.0, 0.42, s * 0.16); v.localToWorld(A); footTo(w, i, A.x, A.y, A.z); });
    [1, -1].forEach((s, i) => { A.set(-0.08, 0.84, s * 0.1); v.localToWorld(A); reachFor(w, i, A.x, A.y, A.z, 1); });
    // A puff from the pipe.
    const p = this.props.puffs;
    p.visible = true; p.position.set(0, 0, 0);
    p.children.forEach((c, i) => {
      const k = (t * 0.9 + i / 3) % 1;
      A.set(0.62 - 0.22 * k, 1.07 + 0.3 * k, 0); v.localToWorld(A);
      c.position.copy(A); c.scale.setScalar(0.025 + 0.06 * k * (1 - k * 0.4)); c.visible = k < 0.85;
    });
  },

  /** Where the tractor is on its three passes at second `t`: [x, z, yaw, gone]. */
  onField(t) {
    const [a, b, c, d, e, f, g] = PASS.ends, r = PASS.reach, [z0, z1, z2] = FIELD.rows;
    const run = (k) => 1 - (1 - k) ** 1.25;
    if (t < a) { const x = mix(-4.35, r, run(clamp01((t - PASS.start) / (a - PASS.start)))); return [x, z0, 0, x]; }
    if (t < b) { const k = smooth((t - a) / (b - a)); return [r, mix(z0, z1, k), -PI * k, r + k * 0.6]; }
    if (t < c) { const x = mix(r, -r, smooth((t - b) / (c - b))); return [x, z1, -PI, 3.4 + r - x]; }
    if (t < d) { const k = smooth((t - c) / (d - c)); return [-r, mix(z1, z2, k), -PI * (1 - k), 6.3 + k * 0.6]; }
    if (t < e) { const x = mix(-r, r, smooth((t - d) / (e - d))); return [x, z2, 0, 6.9 + r + x]; }
    if (t < f) { const k = smooth((t - e) / (f - e)); return [r, mix(z2, PASS.z, k) - 0.22 * Math.sin(PI * k), -PI * k, 9.8 + k * 0.6]; }
    const x = mix(r, PASS.stop, smooth((t - f) / (g - f)));
    return [x, PASS.z, -PI, 10.4 + r - x];
  },

  /** How much of each row the plough has turned, by second `t`; `x` is where the tractor is. */
  furrows(t, x) {
    const [a, b, c, d, e, f] = PASS.ends, rows = this.props.field.rows, long = rows[0].long, half = long / 2;
    // Along the row it is as far as the plough has come; the rest of it is done while the tractor turns at the end.
    const till = [[0, a, b, x], [b, c, d, -x], [d, e, f, x]];
    rows.forEach((row, i) => {
      const [from, end, turned, along] = till[i];
      const came = Math.max(0, Math.min(long, (t < end ? along : PASS.reach) + PLOUGH + half));
      const done = t < from ? 0 : t < end ? came : mix(came, long, smooth((t - end) / (turned - end)));
      row.visible = done > 0.01;
      row.scale.x = Math.max(0.001, done / long);
    });
  },

  /** The straw, burning by `burn` (0 out, 1 as it was). */
  fire(burn, t, k = 1) {
    const [x, z] = SPOT.fire;
    this.show('straw', x, FLOOR, z, 0, k);
    const f = this.show('flames', x, FLOOR, z, 0, 1);
    f.visible = burn > 0.02;
    f.children.forEach((one, i) => {
      const w = Math.sin(t * 9 + i * 2.1), s = one.children && [0.78, 0.7, 1.12][i] * burn;
      one.scale.set(s * (1 - 0.05 * w), s * (1 + 0.12 * w), s);
      one.rotation.z = 0.08 * Math.sin(t * 7 + i * 1.7);
    });
  },

  engineAt(x, gone, t) {
    const e = this.show('engine', x, FLOOR, ENGINE.z, 0);
    e.visible = x > -4.8;
    for (const wheel of e.wheels) wheel.rotation.z = -gone / 0.25;
    e.lamp.rotation.y = t * 5;
    e.halo.material.opacity = 0.25 + 0.45 * Math.max(0, Math.sin(t * 5 - 0.2));
    return e;
  },

  /* ---- the steps ---- */

  hello(t, L) {
    const P = this.people, a = L.all, up = during(t, L.tools - 0.05, 60, 0.45);
    for (const [i, name] of ['girl', 'boy'].entries()) {
      const hi = during(t, 0.2, a - 0.2, 0.25);
      if (hi > 0) { wave(P[name], i, t, hi); look(P[name], 'open', 'laugh'); }
      const w = P[name].group.position.x > 0 ? P.farmer : P.teacher;
      if (t > a + 1) faceTo(P[name], w.group.position.x, FLOOR + 1.3, w.group.position.z, 0.45 * (1 - during(t, L.tools + 1, 60)), 0.6);
      if (t > L.tools + 0.6) clap(P[name], t, after(t, L.tools + 0.6));
    }
    // All five wave, one just after the other.
    ['doctor', 'teacher', 'postman', 'farmer', 'firefighter'].forEach((name, i) => {
      const k = during(t, a + 1.35 + i * 0.08, L.tools - 0.1, 0.3);
      // Close beside the waver's own head, so no hand is over a neighbour's face.
      armTo(P[name], 1, 0.33 + 0.035 * Math.sin((t + i * 0.2) * 8.5), P[name].torso + 0.16, 0.2, k);
      if (k > 0.4 || t > L.tools) look(P[name], (this.clock + i) % 3.1 < 1.2 ? 'happy' : 'open', 'laugh');
    });
    this.tools(up, t);
  },

  /** Each worker's own tool, held up: how far up is `up`, and `size` is how big the tools are drawn. */
  tools(up, t, size = 1) {
    const P = this.people, lift = 0.02 * Math.sin(t * 3);
    this.carryBag(0);
    if (P.doctor.group.visible && up > 0) {
      armTo(P.doctor, 1, 0.24, 0.44 + lift, 0.36, up);
      handAt(P.doctor, 1, H); this.scoped.target = Z.set(H.x, H.y + 0.09, H.z + 0.05).clone(); this.scoped.held = up; this.drumWay = null;
      this.lightScope(up * 0.6);
    }
    const w = P.teacher, b = this.props.book;
    this.bookUnderArm();
    if (up > 0 && size) {
      const g = w.group.rotation.y;
      A.copy(b.position); B.set(w.group.position.x + Math.sin(g) * 0.32, FLOOR + w.leg + 0.3 + lift, w.group.position.z + Math.cos(g) * 0.32);
      b.position.lerpVectors(A, B, up); b.rotation.set(-0.1 * up, mix(g + PI / 2, g, up), 0); b.open(smooth(up * 1.4 - 0.4));
      reachFor(w, 0, b.position.x - 0.2, b.position.y - 0.1, b.position.z - 0.02, up);
      reachFor(w, 1, b.position.x + 0.2, b.position.y - 0.1, b.position.z - 0.02, up);
    }
    if (up > 0) {
      armTo(P.postman, 1, 0.13, 0.26 + lift, 0.36, up); handAt(P.postman, 1, H);
      this.show('letter', H.x, H.y + 0.08, H.z + 0.05, P.postman.group.rotation.y, up * size * 1.15).rotation.z = 0.08;
      armTo(P.farmer, 0, -0.12, 0.16 + lift, 0.36, up); armTo(P.farmer, 1, 0.12, 0.16 + lift, 0.36, up); handAt(P.farmer, 0, H); handAt(P.farmer, 1, B);
      const v = this.show('tractor', (H.x + B.x) / 2 + 0.02, (H.y + B.y) / 2 + 0.03, (H.z + B.z) / 2 + 0.02, P.farmer.group.rotation.y - 0.25, 0.3 * up * size);
      for (const wheel of v.wheels) wheel.rotation.z = -t * 3;
      const f = P.firefighter;
      armTo(f, 0, -0.06, 0.24 + lift, 0.38, up); armTo(f, 1, 0.12, 0.18 + lift, 0.32, up); handAt(f, 0, H); handAt(f, 1, B);
      const n = this.show('nozzle', H.x, H.y + 0.09, H.z + 0.03, 0, 1.35 * up * size); n.rotation.set(0.15, 0, 0.8);
      this.props.hose.visible = up * size > 0.5;
      const q = this.hose.points, p = f.group.position;
      q[0].set(H.x + 0.02, H.y + 0.03, H.z + 0.02); q[1].set(B.x, B.y, B.z + 0.03); q[2].set(p.x + 0.33, FLOOR + 0.55, p.z + 0.22); q[3].set(p.x + 0.34, FLOOR + 0.2, p.z + 0.2); q[4].set(p.x + 0.28, FLOOR + 0.03, p.z + 0.3);
      this.hose.lay();
    }
  },

  doctor(t, L) {
    const P = this.people, d = P.doctor, down = 1 - after(t, 0, 0.3);
    this.tools(down, t, down);
    this.scoped.held *= down;
    if (!P.teacher.group.visible) this.props.book.visible = false;
    if (Math.abs(this.at.teacher.x) > 3.4) this.props.book.visible = false;
    wave(d, 1, t, during(t, 1.5, 4.3));
    look(d, during(t, 1.6, 3.2) > 0.5 && (t % 1.6) < 1 ? 'happy' : 'open', t > 1.2 && t < 4.6 ? 'laugh' : 'smile');
  },

  stethoscope(t, L) {
    const P = this.people, d = P.doctor, b = P.boy, puts = after(t, 0.15, 0.45);
    this.show('stool', SPOT.patient[0], FLOOR, SPOT.patient[1], 0, pop(t, 0));
    this.carryBag(puts);
    const well = 6.0, on = L.listens, listen = after(t, on + 0.35, 0.5) * (1 - after(t, well - 0.15, 0.5));
    // The boy climbs on the stool and turns a little to the doctor.
    const sat = after(t, 1.0, 0.4);
    if (t > 0.95) { sitOn(b, STOOL, sat); b.group.rotation.y = veer(b.group.rotation.y, -0.42, sat); b.group.position.y = FLOOR + 0.12 * Math.sin(PI * clamp01((t - 0.95) / 0.45)); }
    b.legs.forEach((leg, i) => { leg.knee.rotation.x += 0.16 * Math.sin(t * 2.4 + i * 2) * sat; });
    if (sat > 0.9) b.arms.forEach((arm, i) => armTo(b, i, arm.s * 0.17, 0.02, 0.05, 1));
    this.turn(d, SPOT.patient[0], SPOT.patient[1] + 0.2, 0.5 * after(t, 0.6, 0.5));
    d.body.rotation.x += 0.3 * listen;
    // The place on the chest, and the hand that holds the round end there.
    b.group.updateWorldMatrix(true, true);
    A.set(-0.02, b.torso * 0.56, b.wide + 0.028); b.body.localToWorld(A);
    B.set(0, 0, 1).transformDirection(b.body.matrixWorld);
    this.drumWay = B.clone(); this.scoped.target = A.clone();
    this.scoped.worn = after(t, Math.max(0.55, on - 0.35), 0.6) ;
    this.scoped.held = listen;
    const ears = during(t, Math.max(0.5, on - 0.4), on + 0.45, 0.25);
    if (ears > 0) { armTo(d, 0, -d.R * 1.05, d.torso + d.R * 0.9, 0.12, ears); armTo(d, 1, d.R * 1.05, d.torso + d.R * 0.9, 0.12, ears * (1 - listen)); }
    if (listen > 0) reachFor(d, 1, A.x + B.x * 0.05 - 0.02, A.y - 0.01, A.z + B.z * 0.06, listen);
    faceTo(d, b.group.position.x, FLOOR + 0.95, b.group.position.z, 0.2 * after(t, 0.7), after(t, 0.7) * (1 - after(t, well)));
    faceTo(b, d.group.position.x, FLOOR + 1.3, d.group.position.z, 0.5 * during(t, 1.3, well, 0.4), during(t, 1.3, well, 0.4));
    // The heart beats twice, and rests, and twice again.
    const starts = on + 0.8, h = pop(t, starts), q = ((t - starts) * 1.05) % 1, beat = Math.exp(-(((q - 0.12) / 0.07) ** 2)) + 0.75 * Math.exp(-(((q - 0.38) / 0.07) ** 2));
    if (h > 0) this.show('heart', SPOT.patient[0] + 0.62, FLOOR + 0.86, SPOT.patient[1], -0.12, 0.4 * h * (1 + 0.24 * beat));
    // Named: the stethoscope lights.
    const lit = during(t, L.name, L.name + 2.4, 0.3) * (0.75 + 0.25 * Math.sin(t * 7));
    this.lightScope(lit);
    // All is well: he nods, and the boy laughs.
    const nod = during(t, well, 7.0, 0.2);
    d.head.rotation.x += 0.17 * Math.sin((t - well) * 11) * nod;
    if (t > well) { look(d, 'open', 'laugh'); look(b, 'happy', 'laugh'); cheer(b, t, after(t, well + 0.15) * (1 - after(t, 7.0))); } else if (t > starts) look(b, (this.clock % 3.6) < 0.13 ? 'shut' : 'open', 'laugh');
  },

  teacher(t) {
    const P = this.people, w = P.teacher, d = P.doctor;
    this.show('stool', SPOT.patient[0], FLOOR, SPOT.patient[1], 0, 1 - after(t, 0.12, 0.3));
    if (d.group.visible) this.carryBag(1 - after(t, 0, 0.25));
    this.scoped.worn = 1 - after(t, 0.05, 0.35);
    if (t < 0.25) sitOn(P.boy, STOOL, 1 - t / 0.25);
    if (!w.group.visible) return;
    const greets = during(t, 1.55, 4.4, 0.35);
    this.bookUnderArm();
    wave(w, 1, t, greets);
    look(w, greets > 0.5 && (t % 1.7) < 1 ? 'happy' : 'open', t > 1.2 && t < 4.7 ? 'laugh' : 'smile');
  },

  book(t, L) {
    const P = this.people, w = P.teacher, b = this.props.book;
    for (const [name, from] of [['girl', 1.0], ['boy', 1.1]]) {
      const c = P[name], k = after(t, from, 0.4);
      sit(c, k);
      c.group.rotation.y = veer(c.group.rotation.y, name === 'girl' ? -0.55 : -0.62, k);
      if (k > 0) faceTo(c, w.group.position.x + 0.2, FLOOR + 1.0, w.group.position.z, 0.45 * k, k);
      const glad = after(t, 4.0 + (name === 'boy' ? 0.15 : 0), 0.3) * (1 - after(t, 7.0, 0.4));
      if (glad > 0) { clap(c, t, glad); look(c, (t % 1.5) < 0.9 ? 'happy' : 'open', 'laugh'); } else if (t > L.name + 0.5) look(c, (this.clock + c.seed) % 3.6 < 0.13 ? 'shut' : 'open', t < 3.4 ? 'oh' : 'laugh');
    }
    this.bigOpen(after(t, L.name - 0.35, 0.8), t);
    // She points over the top of the book: at the letter with one hand, and then at the apple with the other.
    b.updateWorldMatrix(true, true);
    [[0, -PAGE.w * 0.5, during(t, 2.8, 4.2, 0.35)], [1, PAGE.w * 0.42, during(t, 4.2, 7.0, 0.35)]].forEach(([i, x, k]) => {
      if (k <= 0) return;
      A.set(x, PAGE.h * 0.39 + 0.006 * Math.sin(t * 6), 0.035); b.localToWorld(A);
      reachFor(w, i, A.x, A.y, A.z, k, true);
    });
    look(w, (this.clock % 3.6) < 0.13 ? 'shut' : 'open', t > 1.4 ? 'laugh' : 'smile');
    if (t > 1) faceTo(w, 0.95, FLOOR + 0.6, -2.5, 0.35 * during(t, 1.0, 2.6), during(t, 1.0, 2.6));
  },

  /** The teacher's book: `o` 0 shut under her arm, 1 held wide open before her, grown big enough for a class to see. */
  bigOpen(o, t) {
    const w = this.people.teacher, b = this.props.book, g = w.group.rotation.y;
    this.bookUnderArm();
    if (o <= 0) return;
    const size = mix(1, 2.3, o), f = 0.36;
    A.copy(b.position);
    B.set(w.group.position.x + Math.sin(g) * f + 0.06, FLOOR + w.leg + 0.06, w.group.position.z + Math.cos(g) * f);
    b.position.lerpVectors(A, B, o);
    b.rotation.set(-0.12 * o, mix(g + PI / 2, 0.1, o), 0);
    b.scale.setScalar(size);
    b.open(smooth(o * 1.35 - 0.35));
    b.updateWorldMatrix(true, true);
    [-1, 1].forEach((s, i) => { A.set(s * PAGE.w * 0.86, -PAGE.h * 0.22, 0.03); b.localToWorld(A); reachFor(w, i, A.x, A.y, A.z, o); });
  },

  postman(t) {
    const P = this.people, w = P.postman;
    const shut = 1 - after(t, 0, 0.45);
    if (P.teacher.group.visible) this.bigOpen(shut, t);
    for (const name of ['girl', 'boy']) if (t < 0.25) sit(P[name], 1 - t / 0.25);
    if (!w.group.visible) return;
    const greets = during(t, 1.5, 3.0, 0.3), waves = during(t, 3.1, 4.6, 0.3);
    salute(w, 1, greets); wave(w, 1, t, waves);
    look(w, waves > 0.5 ? 'happy' : (this.clock % 3.6) < 0.13 ? 'shut' : 'open', t > 1.2 && t < 4.9 ? 'laugh' : 'smile');
  },

  houseUp(k, open) {
    const h = this.show('house', SPOT.door[0], FLOOR, SPOT.door[1], -0.16, 1);
    h.visible = k > 0.01;
    h.scale.set(k, k, k);
    h.leaf.rotation.y = 1.75 * open;
  },

  letters(t, L) {
    const P = this.people, w = P.postman, g = P.girl, glad = 4.15;
    this.houseUp(pop(t, 0), after(t, 2.0, 0.45));
    g.group.visible = t > 1.9;
    if (t >= RIDE.t[0]) {
      const k = clamp01((t - RIDE.t[0]) / (RIDE.t[1] - RIDE.t[0])), x = mix(RIDE.from, RIDE.to, 1 - (1 - k) ** 1.7);
      this.ride(x, x, after(t, RIDE.t[1] - 0.1, 0.3), t, after(t, 2.6));
      const rings = during(t, 1.0, 2.5, 0.15);
      if (rings > 0) {
        const b = this.props.bike;
        b.bell.rotation.z = 0.35 * Math.sin(t * 42) * rings;
        A.set(0.29, 0.87, 0.06); b.localToWorld(A);
        this.show('ring', A.x, A.y, A.z, 0, (0.85 + 0.35 * Math.sin(t * 21)) * rings);
      } else this.props.bike.bell.rotation.z = 0;
      // At the word, still riding, his near hand brings a letter out of the bag and holds it up; at the door he holds it to the girl.
      const dips = after(t, L.name - 0.4, 0.3), draws = after(t, L.name - 0.08, 0.32), gives = after(t, 3.35, 0.4), gone = after(t, glad, 0.35);
      if (dips > 0) {
        w.group.updateWorldMatrix(true, true);
        A.set(-0.29, 0.2, 0.06); w.body.localToWorld(A);
        B.set(-0.24, 0.36, 0.46); w.body.localToWorld(B); A.lerp(B, draws);
        B.set(g.group.position.x - 0.42, FLOOR + 0.74, g.group.position.z + 0.02); A.lerp(B, gives);
        reachFor(w, 0, A.x, A.y, A.z, dips * (1 - gone));
        if (t > 2.5) faceTo(w, 0.9, FLOOR + 1.0, -2.2, 0.0, after(t, 2.5, 0.3));
      }
      if (draws > 0) {
        handAt(w, 0, H); A.set(H.x + 0.07, H.y + 0.06, H.z + 0.04);
        // She takes it and hugs it.
        g.group.updateWorldMatrix(true, true);
        B.set(0, g.torso * 0.5, g.wide + 0.09); g.body.localToWorld(B);
        const lit = during(t, L.name, 5.0, 0.3);
        this.show('letter', mix(A.x, B.x, gone), mix(A.y, B.y, gone), mix(A.z, B.z, gone), mix(-0.12, g.group.rotation.y, gone), mix(0.6, 1.15, draws) * mix(1, 0.92, gone)).rotation.z = mix(0.12, 0.06, gone);
        this.shine(this.props.letter.position.x, this.props.letter.position.y, this.props.letter.position.z - 0.06, 0.62, 0.5, lit * draws * (1 - gone));
      }
      if (t > 4.6) armTo(w, 0, -0.16, 0.5 + 0.07 * Math.sin(t * 8.5), 0.52, during(t, 4.8, 6.8, 0.3));
    }
    // The girl.
    const takes = during(t, 3.65, glad + 0.2, 0.3), hugs = after(t, glad, 0.4);
    if (t > 3.2) this.turn(g, w.group.position.x, w.group.position.z + 0.5, 0.5 * during(t, 3.1, 5.9, 0.4));
    if (t > 2.3 && t < 4.3) faceTo(g, w.group.position.x + 0.1, FLOOR + 1.2, w.group.position.z, 0.5, 1);
    if (takes > 0) { A.copy(this.props.letter.position); reachFor(g, 0, A.x + 0.1, A.y - 0.09, A.z + 0.02, takes); reachFor(g, 1, A.x + 0.15, A.y - 0.1, A.z + 0.05, takes); }
    if (hugs > 0) {
      armTo(g, 0, 0.05, g.torso * 0.42, g.wide + 0.115, hugs); armTo(g, 1, -0.05, g.torso * 0.6, g.wide + 0.12, hugs);
      if (t < 6) g.group.position.y += 0.07 * Math.abs(Math.sin((t - glad) * 5.2)) * during(t, glad + 0.3, 5.9, 0.2);
      g.body.rotation.z += 0.09 * Math.sin((t - glad) * 5.2) * during(t, glad + 0.3, 5.9, 0.2);
      look(g, 'happy', 'laugh');
    } else if (t > 2.3) look(g, 'open', 'laugh');
  },

  farmer(t) {
    const P = this.people, w = P.farmer, g = P.girl;
    // The postman rides on, the girl goes in and the house goes away.
    const k = clamp01(t / 1.25), x = RIDE.to + 4.1 * k ** 1.8;
    this.ride(x, x, 1 - after(t, 0, 0.2), t);
    this.houseUp(1 - after(t, 0.65, 0.4), 1 - after(t, 0.32, 0.25));
    g.group.visible = t < 0.55;
    if (g.group.visible) {
      armTo(g, 0, 0.05, g.torso * 0.42, g.wide + 0.115, 1); armTo(g, 1, -0.05, g.torso * 0.6, g.wide + 0.12, 1);
      g.group.updateWorldMatrix(true, true); B.set(0, g.torso * 0.5, g.wide + 0.09); g.body.localToWorld(B);
      this.show('letter', B.x, B.y, B.z, g.group.rotation.y, 1.06);
      look(g, 'happy', 'laugh');
    }
    if (!w.group.visible) return;
    namaste(w, during(t, 1.5, 3.3, 0.35));
    wave(w, 0, t, during(t, 3.4, 4.8, 0.3));
    look(w, t > 1.7 && t < 3.0 ? 'happy' : (this.clock % 3.6) < 0.13 ? 'shut' : 'open', t > 1.2 ? 'laugh' : 'smile');
  },

  tractor(t, L) {
    const f = this.props.field;
    f.visible = true; f.position.set(0, -0.32 * (1 - after(t, 0, 0.45)), 0);
    const [x, z, yaw, gone] = this.onField(t);
    if (t > PASS.start) {
      this.drive(x, z, yaw, gone, t);
      const lit = during(t, L.name, L.name + 1.9, 0.3);
      this.vehicleInk.tractor.emissiveIntensity = 0.045 * lit * (0.8 + 0.2 * Math.sin(t * 7));
      this.shine(x, FLOOR + 0.75, z - 0.5, 2.5, 1.9, lit);
      const waves = during(t, 6.2, 7.4, 0.3);
      if (waves > 0) armTo(this.people.farmer, 0, -0.1, 0.72, 0.5 + 0.09 * Math.sin(t * 8.5), waves);
    }
    this.furrows(t, t > PASS.start ? x : -9);
  },

  firefighter(t) {
    const P = this.people, w = P.firefighter, f = this.props.field;
    // The work is done: the tractor drives away to the left; the field goes down.
    const k = clamp01(t / 1.15), x = PASS.stop - 4.4 * k ** 1.7, down = after(t, 0.75, 0.5);
    this.drive(x, PASS.z, -PI, -x, t);
    f.visible = down < 1; f.position.set(0, -0.36 * down, 0);
    this.furrows(99, x);
    if (!w.group.visible) return;
    wave(w, 1, t, during(t, 1.5, 4.5));
    look(w, t > 1.7 && t < 3.2 ? 'happy' : (this.clock % 3.6) < 0.13 ? 'shut' : 'open', t > 1.2 && t < 4.9 ? 'laugh' : 'smile');
  },

  engine(t, L) {
    const w = this.people.firefighter;
    const [t0, t1] = ENGINE.t, k = clamp01((t - t0) / (t1 - t0)), x = mix(ENGINE.from, ENGINE.to, 1 - (1 - k) ** 1.7);
    const water = during(t, 3.95, 5.75, 0.2), burn = after(t, 0, 0.4) * (1 - after(t, 4.4, 1.0));
    this.fire(burn, t, pop(t, 0));
    if (t < t0) return;
    const e = this.engineAt(x, x, t), z = ENGINE.z;
    const lit = during(t, L.name, L.name + 2.0, 0.3);
    this.vehicleInk.engine.emissiveIntensity = 0.045 * lit * (0.8 + 0.2 * Math.sin(t * 7));
    this.shine(x, FLOOR + 0.8, z - 0.6, 4.0, 2.5, lit * smooth((x + 3) / 1.2));

    // At the wheel; then down from the cab with the hose; then the water.
    const jump = clamp01((t - 3.05) / 0.5), j = smooth(jump), sx = x + CAB.x - 0.06;
    w.group.visible = sx > -AWAY - 0.4;
    rest(w); blink(w, this.clock, 'laugh');
    const inCab = [sx, FLOOR + CAB.seat - w.leg + 0.05, z + 0.04];
    for (const leg of w.legs) leg.scale.setScalar(jump > 0 ? 1 : 0.0001); // behind the door of the cab
    w.group.position.set(mix(inCab[0], SPOT.hose[0], j), mix(inCab[1], FLOOR, j) + 0.1 * Math.sin(PI * jump), mix(inCab[2], SPOT.hose[1], j));
    w.group.rotation.y = mix(PI / 2 - 0.35, 0.72, j);
    if (jump < 1) {
      for (const leg of w.legs) { leg.rotation.x = -1.35 * (1 - j); leg.knee.rotation.x = 1.45 * (1 - j) + 0.7 * Math.sin(PI * jump); }
      w.head.rotation.y = -0.65 * (1 - j);
      if (jump <= 0) { armTo(w, 0, -0.04, 0.4, 0.3, 1); armTo(w, 1, 0.12, 0.4, 0.3, 1); } else cheer(w, t, Math.sin(PI * jump) * 0.6);
      return;
    }
    const aim = after(t, 3.55, 0.3) * (1 - after(t, 5.9, 0.35)), proud = after(t, 6.0, 0.35) * (1 - after(t, 7.7, 0.25));
    breathe(w, this.clock);
    armTo(w, 0, 0.06, 0.3, 0.4, aim); armTo(w, 1, 0.13, 0.24, 0.27, Math.max(aim, after(t, 3.55, 0.3) * 0.999));
    faceTo(w, SPOT.fire[0], FLOOR + 0.5, SPOT.fire[1], 0.35 * aim, aim);
    w.body.rotation.x -= 0.05 * water;
    w.group.rotation.y = mix(0.72, 0.1, proud);
    if (proud > 0) { // a thumb up, and a laugh
      armTo(w, 0, -0.3, 0.5, 0.26, proud);
      this.thumb.visible = proud > 0.4;
      w.arms[0].hand.updateWorldMatrix(true, false);
      this.thumb.position.set(0, 0, 0); this.thumb.quaternion.copy(w.arms[0].hand.getWorldQuaternion(Q)).invert();
      this.thumb.position.set(0, 0.085, 0.0).applyQuaternion(this.thumb.quaternion);
      look(w, 'happy', 'laugh');
    }
    // The nozzle lies in the hands, and points at the straw.
    handAt(w, aim > 0.5 ? 0 : 1, H); handAt(w, 1, B); handAt(w, 0, A);
    H.lerpVectors(B, A, 0.55 * aim);
    const n = this.show('nozzle', H.x, H.y, H.z + 0.02, 0, 1.25);
    Z.set(SPOT.fire[0] - H.x, 0.34 + 0.2 * (1 - aim), SPOT.fire[1] - H.z).normalize();
    n.quaternion.setFromUnitVectors(UP, Z);
    this.props.hose.visible = true;
    const q = this.hose.points;
    q[0].copy(H).addScaledVector(Z, -0.06); q[1].set(B.x - 0.12, B.y - 0.12, B.z); q[2].set(SPOT.hose[0] - 0.36, FLOOR + 0.06, SPOT.hose[1] + 0.12); q[3].set(x + 0.42, FLOOR + 0.05, z + 0.62); q[4].set(x + 0.06, FLOOR + 0.62, z + 0.5);
    this.hose.lay();
    if (water > 0.01) {
      const from = A.copy(H).addScaledVector(Z, 0.22), to = B.set(SPOT.fire[0] - 0.03, FLOOR + 0.2, SPOT.fire[1] + 0.05), far = after(t, 3.95, 0.3);
      const arc = (u, out) => out.set(mix(from.x, to.x, u), mix(from.y, to.y, u) + 1.1 * u * (1 - u), mix(from.z, to.z, u));
      this.props.water.visible = true;
      this.water.points.forEach((p, i) => arc((i / 4) * far, p));
      this.water.lay((u) => (0.75 + 1.1 * u) * water * (1 + 0.12 * Math.sin(u * 20 - t * 30)));
      this.drops.visible = far > 0.9;
      for (let i = 0; i < 30; i += 1) {
        const u = (t * 1.7 + i / 30) % 1, a = i * 2.4;
        if (i % 3) { arc(u, C0); C0.x += Math.cos(a) * 0.07 * u; C0.y += Math.sin(a) * 0.08 * u; } else { C0.set(to.x + Math.cos(a) * 0.3 * u, to.y + 0.5 * u * (1 - u) * 1.6, to.z + Math.sin(a) * 0.2 * u + 0.1); }
        this.drops.setMatrixAt(i, M.makeScale(1, 1, 1).setPosition(C0));
      }
      this.drops.instanceMatrix.needsUpdate = true;
    }
    // Where the water meets the fire: soft puffs of steam that rise and thin out.
    const puff = during(t, 4.4, 7.2, 0.5);
    if (puff > 0) {
      const s = this.props.steam; s.visible = true; s.position.set(SPOT.fire[0], FLOOR + 0.2, SPOT.fire[1]);
      s.children.forEach((c, i) => {
        const u = ((t - 4.4) * 0.42 + i / 9) % 1, born = (t - 4.4) * 0.42 > ((i * 4) % 9) / 9 * 0.5;
        c.visible = born;
        c.position.set(0.2 * Math.sin(i * 2.4) * (0.6 + u), u * 0.85, 0.12 * Math.cos(i * 1.9));
        c.scale.setScalar((0.05 + 0.13 * Math.sin(PI * Math.min(1, u * 1.05))) * puff);
      });
    }
  },
});

const Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), FACE = new THREE.Vector3(0, 0, 1), M = new THREE.Matrix4();
