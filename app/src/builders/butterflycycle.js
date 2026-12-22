/**
 * The milkweed plant of the butterfly life-cycle lesson, and the little lives
 * on it: an egg, the caterpillar that hatches from it and eats the leaf, the
 * pupa it hangs as, and the pupa going dark and clear as the butterfly inside
 * gets ready. The butterfly itself is a real model (realbutterfly2, a
 * monarch), flown by perform.js; everything before it is drawn here, because
 * each of these has to change while the voice speaks: a leaf that really gets
 * eaten, a caterpillar that really grows.
 *
 *   milkweedlife   the plant, and what is happening on it in this step (`scene`)
 *   lifering       the four stages round a circle, with arrows, for the last steps
 *
 * Where the plant's leaves, twig, egg and bites are is written once, in
 * butterfly-plan.js, which the lesson's tool also reads.
 *
 * Every change is a sum of the seconds into the step (lesson-seconds.js), so
 * every headset shows the same bite at the same moment and Pause holds it.
 * Second 0 of every scene is a good picture: a step opened while paused shows
 * it.
 *
 * Scenes (`scene`), each starting its change at `at` and taking `over`:
 *   plant    the plant alone
 *   eggs     the egg appears on the leaf at `at`
 *   hatch    the egg cracks at `at`; a tiny caterpillar comes out and wriggles
 *   eat      the caterpillar crawls to the leaf's edge and starts to eat it
 *   grow     it eats on along the edge and grows big and fat
 *   pupa     hanging from the twig in a J, it wraps itself into a green pupa
 *   change   the pupa goes dark and clear: the wings show through
 *   emerge   the pupa splits at `at`; it is left an empty case
 *   empty    the empty case alone, after the butterfly has come out
 */

import { BITES, EGG, EGGS, FLOWERS, HANG, HERO, LEAVES, STEM, TWIG, frame, halfWidth, leafPoint, twigPoint } from './butterfly-plan.js';
import { stepSeconds } from './lesson-seconds.js';
import { showing } from './rainbow.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const v3 = (p) => new THREE.Vector3(p[0], p[1], p[2]);
const lerp = (a, b, k) => a + (b - a) * k;

/** Many copies of small shapes as one geometry (one draw call): [geometry, matrix] pairs. */
function merged(parts) {
  const pos = [];
  const nor = [];
  for (const [g, m] of parts) {
    const one = g.index ? g.toNonIndexed() : g.clone();
    one.applyMatrix4(m);
    pos.push(...one.attributes.position.array);
    nor.push(...one.attributes.normal.array);
    one.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return out;
}
const placed = (x, y, z, rx = 0, ry = 0, rz = 0, k = 1) => new THREE.Matrix4().compose(
  new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(k, k, k),
);

/* ------------------------------------------------------------ colours -- */

/** A milkweed leaf: grey-green and waxy, with a pale midrib. */
const LEAF = { light: '#93ad84', dark: '#6b8c5f', rib: '#d8e2c4' };
/** A monarch caterpillar's bands, head to tail, over and over. */
const BANDS = ['#f2c200', '#141414', '#f4f1e6', '#141414'];
const PUPA = { jade: '#3fae6a', dark: '#1d2a22', gold: '#e3b23c', shell: '#d8d3b4' };

/* --------------------------------------------------------------- leaf -- */

const TEX = { w: 512, h: 256 };

/** Paint a milkweed leaf into a canvas: s goes left to right, w from the bottom (-1) to the top (1). */
function paintLeaf(ctx, bites = 0) {
  const { w: W, h: H } = TEX;
  ctx.clearRect(0, 0, W, H);
  const y = (w, s) => H / 2 - (w * halfWidth(s) * (H / 2 - 4));
  ctx.beginPath();
  for (let i = 0; i <= 64; i += 1) { const s = i / 64; ctx.lineTo(s * W, y(1, s)); }
  for (let i = 64; i >= 0; i -= 1) { const s = i / 64; ctx.lineTo(s * W, y(-1, s)); }
  ctx.closePath();
  const fill = ctx.createLinearGradient(0, 0, 0, H);
  fill.addColorStop(0, LEAF.dark);
  fill.addColorStop(0.5, LEAF.light);
  fill.addColorStop(1, LEAF.dark);
  ctx.fillStyle = fill;
  ctx.fill();
  // The veins: from the midrib out to the edge, curving towards the tip.
  ctx.strokeStyle = 'rgba(220,232,205,0.55)';
  ctx.lineWidth = 2;
  for (let s0 = 0.1; s0 < 0.9; s0 += 0.08) {
    for (const side of [1, -1]) {
      ctx.beginPath();
      ctx.moveTo(s0 * W, H / 2);
      ctx.quadraticCurveTo((s0 + 0.05) * W, y(side * 0.5, s0 + 0.05), (s0 + 0.12) * W, y(side * 0.92, s0 + 0.12));
      ctx.stroke();
    }
  }
  ctx.strokeStyle = LEAF.rib;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, H / 2);
  ctx.lineTo(W * 0.97, H / 2);
  ctx.stroke();
  // The bites: round scallops out of the edge, as a caterpillar's jaws leave them.
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < bites && i < BITES.length; i += 1) {
    const [s, side, depth] = BITES[i];
    const r = (depth * H) / 2;
    const edge = y(side, s);
    const cx = s * W;
    // The middle of the bite sits beyond the edge, so only a scallop is taken.
    const out = side === 0 ? 0 : Math.sign(side) * -1;
    const cy = side === 0 ? H / 2 : edge + out * r * 0.35;
    ctx.beginPath();
    ctx.arc(side === 0 ? cx + r * 0.35 : cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    // Two smaller bites at its sides make the scalloped edge.
    for (const k of [-0.75, 0.75]) {
      ctx.beginPath();
      ctx.arc(cx + k * r, cy + out * -r * 0.25, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}

/** A leaf's surface, bent to its frame: a grid whose points are leafPoint() of their (s, w). */
function leafGeometry(f) {
  const geometry = new THREE.PlaneGeometry(1, 1, 28, 12);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const s = p.getX(i) + 0.5;
    const w = p.getY(i) * 2;
    const q = leafPoint(f, s, w);
    p.setXYZ(i, q[0], q[1], q[2]);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function leafMaterial(texture) {
  return new THREE.MeshStandardMaterial({ map: texture, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0 });
}

/* -------------------------------------------------------------- plant -- */

function tube(points, radius, color, segments = 24) {
  const curve = new THREE.CatmullRomCurve3(points.map(v3));
  const mesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve, segments, radius, 10, false),
    new THREE.MeshStandardMaterial({ color, roughness: 0.75 }),
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Shared between every plant: the uneaten leaf picture. */
let plainLeaf = null;
function plainLeafTexture() {
  if (plainLeaf) return plainLeaf;
  const canvas = document.createElement('canvas');
  canvas.width = TEX.w;
  canvas.height = TEX.h;
  paintLeaf(canvas.getContext('2d'), 0);
  plainLeaf = new THREE.CanvasTexture(canvas);
  plainLeaf.colorSpace = THREE.SRGBColorSpace;
  plainLeaf.anisotropy = 4;
  return plainLeaf;
}

/** The plant: stem, twig, leaves and a cluster of flowers. The hero leaf is the one returned, with its own picture so it can be eaten. */
function plant(root) {
  root.add(tube(STEM, 0.016, '#7d8f62'));
  root.add(tube([TWIG.from, [(TWIG.from[0] + TWIG.to[0]) / 2, TWIG.from[1] + 0.035, (TWIG.from[2] + TWIG.to[2]) / 2], TWIG.to], TWIG.thick, '#7d8f62', 12));
  const plainMat = leafMaterial(plainLeafTexture());
  for (const [base, dir, up, length, width] of LEAVES) {
    const leaf = new THREE.Mesh(leafGeometry(frame(base, dir, up, length, width)), plainMat);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    root.add(leaf);
  }
  // The flowers: a round head of small pale-purple stars, each with a dark crown.
  const stars = [];
  const crowns = [];
  const star = new THREE.ConeGeometry(0.026, 0.014, 5);
  const crown = new THREE.SphereGeometry(0.011, 8, 6);
  for (let i = 0; i < 13; i += 1) {
    const a = i * 2.4;
    const r = FLOWERS.wide * 0.42 * Math.sqrt((i + 0.5) / 13);
    const x = FLOWERS.at[0] + Math.cos(a) * r, y = FLOWERS.at[1] + 0.03 - r * 0.35, z = FLOWERS.at[2] + Math.sin(a) * r;
    stars.push([star, placed(x, y, z, Math.PI, a, 0)]);
    crowns.push([crown, placed(x, y + 0.009, z)]);
  }
  const head = new THREE.Mesh(merged(stars), new THREE.MeshStandardMaterial({ color: '#e7d8ef', roughness: 0.6 }));
  head.castShadow = true;
  root.add(head, new THREE.Mesh(merged(crowns), new THREE.MeshStandardMaterial({ color: '#8d4f9e', roughness: 0.6 })));
  // The hero leaf, with its own picture.
  const canvas = document.createElement('canvas');
  canvas.width = TEX.w;
  canvas.height = TEX.h;
  const ctx = canvas.getContext('2d');
  paintLeaf(ctx, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const hero = new THREE.Mesh(leafGeometry(HERO), leafMaterial(texture));
  hero.castShadow = true;
  hero.receiveShadow = true;
  root.add(hero);
  return { ctx, texture, eaten: 0 };
}

/* --------------------------------------------------------- caterpillar -- */

const SEGMENTS = 12;

/** A monarch caterpillar: a row of round bands, a black head, and black feelers at both ends. Its length is set by scaling. */
function caterpillar() {
  const group = new THREE.Group();
  const ball = new THREE.SphereGeometry(1, 14, 10);
  const mats = BANDS.map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.55 }));
  const parts = [];
  for (let i = 0; i < SEGMENTS; i += 1) {
    const m = new THREE.Mesh(ball, i === 0 ? mats[1] : mats[i % BANDS.length]);
    m.castShadow = true;
    group.add(m);
    parts.push(m);
  }
  // Pale stripes on the black face.
  const face = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.11, 6, 18), mats[0]);
  face.position.z = 0.45;
  face.scale.setScalar(0.85);
  parts[0].add(face);
  // The feelers: two at the head, two at the tail.
  const feeler = new THREE.CylinderGeometry(0.07, 0.12, 1.5, 5);
  feeler.translate(0, 0.75, 0);
  const feelers = [];
  for (const [end, side] of [[0, 1], [0, -1], [SEGMENTS - 1, 1], [SEGMENTS - 1, -1]]) {
    const f = new THREE.Mesh(feeler, mats[1]);
    parts[end].add(f);
    f.rotation.set(end === 0 ? 0.6 : -0.6, 0, side * 0.45);
    feelers.push(f);
  }
  return { group, parts };
}

/**
 * Lay a caterpillar along a spine: `spine(i)` is where band i (0 the head)
 * should be, `thick` the radius of a band, `lift` the way out of the surface
 * it is lying on. Each band is turned to face along the body.
 */
const TURN = new THREE.Matrix4();
function layOut(cat, spine, thick, lift, up = lift) {
  const points = [];
  for (let i = 0; i < SEGMENTS; i += 1) points.push(spine(i));
  for (let i = 0; i < SEGMENTS; i += 1) {
    const at = points[i];
    const part = cat.parts[i];
    const taper = i === 0 ? 0.92 : i < 3 ? 1 : 1 - (i - 3) * 0.035;
    const r = thick * taper;
    part.position.copy(at).addScaledVector(lift, r);
    part.scale.set(r, r, r * 1.15);
    // Each band's +z looks towards the head; its +y out of what it lies on.
    const ahead = i === 0 ? at.clone().add(at.clone().sub(points[1])) : points[i - 1];
    TURN.lookAt(ahead, at, up);
    part.quaternion.setFromRotationMatrix(TURN);
  }
}

/* -------------------------------------------------------------- pupa -- */

/** A monarch pupa: a plump green drop hanging from a short black stalk, a crown of gold dots round its shoulders. Height 1, its top at 0, hanging down. */
function pupaGeometry() {
  const points = [];
  for (let i = 0; i <= 20; i += 1) {
    const k = i / 20;
    // Narrow at the stalk, widest two-thirds down, round at the bottom.
    const r = 0.27 * Math.pow(Math.sin(Math.PI * Math.pow(k, 0.75)), 0.8) + (k < 0.08 ? 0.03 : 0);
    points.push(new THREE.Vector2(Math.max(r, 0.001), -k));
  }
  return new THREE.LatheGeometry(points, 24);
}

/** The wings seen through the pupa's case near its end: orange with black veins and white dots. */
let wingTexture = null;
function wingsSeenThrough() {
  if (wingTexture) return wingTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e8791c';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#151515';
  ctx.lineWidth = 9;
  for (let i = 0; i < 7; i += 1) {
    ctx.beginPath();
    ctx.moveTo(128, 256);
    ctx.quadraticCurveTo(40 + i * 30, 150, 10 + i * 40, 0);
    ctx.stroke();
  }
  ctx.fillStyle = '#151515';
  ctx.fillRect(0, 0, 256, 26);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 12; i += 1) { ctx.beginPath(); ctx.arc(10 + i * 21, 13, 4, 0, Math.PI * 2); ctx.fill(); }
  wingTexture = new THREE.CanvasTexture(canvas);
  wingTexture.colorSpace = THREE.SRGBColorSpace;
  return wingTexture;
}

function pupa() {
  const group = new THREE.Group();
  const shape = pupaGeometry();
  const skin = new THREE.MeshStandardMaterial({ color: PUPA.jade, roughness: 0.28, metalness: 0.05, transparent: true, opacity: 1 });
  const case_ = new THREE.Mesh(shape, skin);
  case_.castShadow = true;
  group.add(case_);
  // The wings inside, folded: seen only as the case goes clear.
  const inner = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ map: wingsSeenThrough(), roughness: 0.6, transparent: true, opacity: 0 }));
  inner.scale.set(0.82, 0.88, 0.82);
  inner.position.y = -0.04;
  group.add(inner);
  // The gold crown, and the stalk it hangs by.
  const gold = new THREE.MeshStandardMaterial({ color: PUPA.gold, roughness: 0.25, metalness: 0.8, emissive: '#5a3c00', emissiveIntensity: 0.4 });
  const dot = new THREE.SphereGeometry(0.028, 8, 6);
  const dots = [];
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    dots.push([dot, placed(Math.cos(a) * 0.235, -0.28, Math.sin(a) * 0.235)]);
  }
  for (const a of [0.6, 2.4, 4.2]) dots.push([dot, placed(Math.cos(a) * 0.17, -0.82, Math.sin(a) * 0.17, 0, 0, 0, 0.8)]);
  group.add(new THREE.Mesh(merged(dots), gold));
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.08, 8), new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.6 }));
  stalk.position.y = 0.01;
  group.add(stalk);
  return { group, skin, inner, case_ };
}

/* ---------------------------------------------------------- the scene -- */

AFRAME.registerComponent('milkweedlife', {
  schema: {
    scene: { type: 'string', default: 'plant' },
    /** When this step's change begins, and how long it takes, in seconds into the step. */
    at: { type: 'number', default: 1.5 },
    over: { type: 'number', default: 6 },
    /** How many bites are gone from the hero leaf at the start of the step, and at its end. */
    bitesFrom: { type: 'int', default: 0 },
    bitesTo: { type: 'int', default: 0 },
    /** The caterpillar's length at the start of the step and at its end, in metres. */
    sizeFrom: { type: 'number', default: 0.06 },
    sizeTo: { type: 'number', default: 0.06 },
  },

  init() {
    const root = new THREE.Group();
    this.leaf = plant(root);
    const d = this.data;
    const scene = d.scene;
    const egg = EGGS[0];
    const lift = new THREE.Vector3(...HERO.n);

    if (['eggs', 'hatch'].includes(scene)) {
      // The egg: a small pale ridged drop standing on the leaf.
      const egg3 = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 16, 12),
        new THREE.MeshStandardMaterial({ color: '#f3edc8', roughness: 0.35 }),
      );
      egg3.scale.set(EGG.tall * 0.7, EGG.tall, EGG.tall * 0.7);
      const base = v3(leafPoint(HERO, egg[0], egg[1], EGG.tall * 0.45));
      egg3.position.copy(base);
      egg3.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), lift);
      egg3.castShadow = true;
      root.add(egg3);
      this.egg = egg3;
      this.eggBase = base;
    }

    if (['hatch', 'eat', 'grow', 'pupa'].includes(scene)) {
      this.cat = caterpillar();
      root.add(this.cat.group);
    }

    if (['pupa', 'change', 'emerge', 'empty'].includes(scene)) {
      this.pupa = pupa();
      const hang = v3(twigPoint(HANG.along));
      this.pupa.group.position.copy(hang);
      this.pupa.group.scale.set(HANG.pupa, HANG.pupa, HANG.pupa);
      root.add(this.pupa.group);
      // The silk pad it hangs by.
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshStandardMaterial({ color: '#f5f5f0', roughness: 0.9 }));
      pad.position.copy(hang).add(new THREE.Vector3(0, 0.004, 0));
      root.add(pad);
    }

    this.el.setObject3D('mesh', root);
    this.root = root;
    this.lift = lift;
    this.apply(0);
  },

  /** Rub out bites from the hero leaf until `n` are gone. */
  eat(n) {
    if (n === this.leaf.eaten) return;
    paintLeaf(this.leaf.ctx, n);
    this.leaf.texture.needsUpdate = true;
    this.leaf.eaten = n;
  },

  /**
   * A caterpillar lying on the hero leaf, its head at (s, w) and its body
   * trailing back towards the stem, `length` long, crawling (`wave` seconds)
   * and munching (`munch`, 0 to 1 how hard).
   */
  lie(s, w, length, t, { crawl = 0, munch = 0, heading = 0 } = {}) {
    const along = length / HERO.length;
    const thick = length * 0.085;
    const spine = (i) => {
      const k = i / (SEGMENTS - 1);
      // The body lies back along the leaf from the head, bending a little towards the middle.
      const si = s - Math.cos(heading) * along * k;
      const wi = w * (1 - 0.35 * k) - Math.sin(heading) * along * k * 2;
      // Crawling: a hump that runs from tail to head.
      const hump = crawl * Math.max(0, Math.sin(Math.PI * 2 * (k * 1.2 + t * 1.4))) * thick * 0.9;
      // Munching: the head nods down and up.
      const nod = i === 0 ? munch * thick * 0.6 * Math.sin(t * 9) : 0;
      const p = leafPoint(HERO, si, wi, hump + nod);
      return new THREE.Vector3(p[0], p[1], p[2]);
    };
    layOut(this.cat, spine, thick, this.lift);
    this.cat.group.visible = true;
  },

  /** A caterpillar hanging from the twig, head curled up in a J. `wrap` 0 to 1: the pupa closing over it. */
  hang(full, t, wrap) {
    const top = v3(twigPoint(HANG.along));
    // As the case closes it draws itself up into it: shorter, and thinner than the case.
    const length = lerp(full, HANG.pupa * 0.85, smooth(wrap * 1.6));
    const thick = lerp(full * 0.085, HANG.pupa * 0.09, smooth(wrap * 1.6));
    const down = length * 0.78;
    const toChild = new THREE.Vector3(0, 0, 1);
    const spine = (i) => {
      // i from 0 (the head) to the last (the tail, stuck to the silk): walk from the tail down, then curl up at the bottom.
      const k = (SEGMENTS - 1 - i) / (SEGMENTS - 1);
      const sway = Math.sin(t * 1.2) * 0.01;
      if (k * length <= down) return top.clone().add(new THREE.Vector3(sway * k, -k * length, 0));
      const a = ((k * length - down) / (length - down)) * Math.PI * 0.9;
      const r = (length - down) / (Math.PI * 0.9);
      return top.clone().add(new THREE.Vector3(sway, -down - Math.sin(a) * r, 0)).addScaledVector(toChild, (1 - Math.cos(a)) * r);
    };
    layOut(this.cat, spine, thick, new THREE.Vector3(), toChild);
    this.cat.group.visible = wrap < 0.9;
  },

  apply(t) {
    const d = this.data;
    const k = smooth((t - d.at) / d.over);
    const egg = EGGS[0];

    switch (d.scene) {
      case 'eggs': {
        // It is laid at `at`: it swells into being.
        const g = smooth((t - d.at) / 0.6);
        this.egg.visible = g > 0.01;
        this.egg.scale.set(EGG.tall * 0.7 * g, EGG.tall * g, EGG.tall * 0.7 * g);
        break;
      }
      case 'hatch': {
        // The top of the egg is nibbled away; the tiny caterpillar comes out and wriggles off a little way.
        const crack = smooth((t - d.at) / 1.2);
        this.egg.scale.set(EGG.tall * 0.7, EGG.tall * (1 - 0.55 * crack), EGG.tall * 0.7);
        this.egg.position.copy(this.eggBase).addScaledVector(this.lift, -EGG.tall * 0.25 * crack);
        const out = smooth((t - d.at - 0.6) / 2.5);
        const len = lerp(0.012, d.sizeTo, out);
        if (out <= 0) { this.cat.group.visible = false; break; }
        this.lie(egg[0] - 0.02 - out * 0.06, egg[1] + 0.05 + out * 0.07, len, t, { crawl: out });
        break;
      }
      case 'eat': {
        // From where it hatched, to the edge of the leaf; then bite after bite.
        const go = smooth((t - d.at) / 3);
        const first = BITES[0];
        const s = lerp(egg[0] - 0.08, first[0] + 0.03, go);
        const w = lerp(egg[1] + 0.12, Math.sign(first[1]) * 0.78, go);
        const len = lerp(d.sizeFrom, d.sizeTo, smooth((t - d.at) / d.over));
        const chew = clamp01((t - d.at - 3) / (d.over - 3));
        this.eat(Math.round(lerp(d.bitesFrom, d.bitesTo, chew)));
        this.lie(s, w, len, t, { crawl: go < 1 ? 1 : 0, munch: chew > 0 && chew < 1 ? 1 : 0 });
        break;
      }
      case 'grow': {
        // It eats on round the leaf, and grows with every bite.
        const n = lerp(d.bitesFrom, d.bitesTo, k);
        this.eat(Math.round(n));
        const at = BITES[Math.min(Math.floor(n), BITES.length - 1)];
        const len = lerp(d.sizeFrom, d.sizeTo, k);
        const side = at[1] === 0 ? 0.0 : Math.sign(at[1]) * (1 - at[2] * 0.9);
        // Never so far out that the body leaves the leaf.
        const s = Math.min(at[0] - 0.02, 0.86);
        this.lie(Math.max(s, len / HERO.length + 0.04), side * 0.85, len, t, { munch: k < 1 ? 1 : 0.3, heading: side * 0.25 });
        break;
      }
      case 'pupa': {
        // Hanging in its J it twitches; at `at` the green case closes over it, from the top down.
        this.eat(d.bitesTo);
        const wrap = smooth((t - d.at) / d.over);
        this.hang(d.sizeTo, t, wrap);
        this.pupa.group.visible = wrap > 0.01;
        this.pupa.group.scale.set(HANG.pupa * (0.55 + 0.45 * wrap), HANG.pupa * wrap, HANG.pupa * (0.55 + 0.45 * wrap));
        this.pupa.skin.opacity = 1;
        break;
      }
      case 'change': {
        // The green goes dark and the case goes clear: the orange wings show through.
        this.eat(d.bitesTo);
        this.pupa.skin.color.set(PUPA.jade).lerp(new THREE.Color(PUPA.dark), k);
        this.pupa.skin.opacity = 1 - 0.55 * k;
        this.pupa.inner.material.opacity = k;
        break;
      }
      case 'emerge':
      case 'empty': {
        // Dark and clear until it splits at `at`; then the empty case is left, pale and thin.
        this.eat(d.bitesTo);
        const split = d.scene === 'empty' ? 1 : smooth((t - d.at) / 0.8);
        this.pupa.skin.color.set(PUPA.dark).lerp(new THREE.Color(PUPA.shell), split);
        this.pupa.skin.opacity = lerp(0.45, 0.85, split);
        this.pupa.inner.material.opacity = 1 - split;
        // The empty case shrivels a little and its bottom opens.
        this.pupa.case_.scale.set(1 - 0.12 * split, 1 - 0.1 * split, 1 - 0.2 * split);
        break;
      }
      default:
        this.eat(d.bitesTo);
    }
  },

  tick() {
    if (!this.root || !showing(this.el)) return;
    this.apply(stepSeconds());
  },

  remove() {
    this.el.object3D.traverse((node) => {
      if (!node.isMesh) return;
      node.geometry.dispose();
    });
    this.leaf?.texture.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ---------------------------------------------------------- the ring -- */

/**
 * The life cycle as a circle, standing up in front of the child: the egg on
 * a leaf at the top, the caterpillar on the right, the pupa at the bottom,
 * the butterfly on the left (a real model the tool puts there), and arrows
 * going round from each to the next. At each `beats` second the stage named
 * swells and its arrow lights.
 *
 *   radius  metres from the middle to each stage
 *   beats   "t1,t2,t3,t4" — when the egg, the caterpillar, the pupa and the butterfly are named
 *   round   the second the arrows run round once more ("and again!"), 0 for never
 */
AFRAME.registerComponent('lifering', {
  schema: {
    radius: { type: 'number', default: 0.55 },
    beats: { type: 'string', default: '' },
    round: { type: 'number', default: 0 },
  },

  init() {
    const R = this.data.radius;
    const root = new THREE.Group();
    this.beats = this.data.beats.split(',').map(Number).filter((n) => Number.isFinite(n));
    // Where the stages are, going round with the clock: top, right, bottom, left.
    const place = [[0, R], [R, 0], [0, -R], [-R, 0]];
    this.stages = [];

    // The egg, on a piece of leaf.
    const eggStage = new THREE.Group();
    const piece = frame([-0.13, -0.02, 0], [1, 0, 0], [0, 0.35, 1], 0.26, 0.16);
    const pieceMesh = new THREE.Mesh(leafGeometry(piece), leafMaterial(plainLeafTexture()));
    eggStage.add(pieceMesh);
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), new THREE.MeshStandardMaterial({ color: '#f3edc8', roughness: 0.35 }));
    egg.scale.set(0.045, 0.065, 0.045);
    egg.position.set(0, 0.035, 0.03);
    eggStage.add(egg);

    // The caterpillar, lying on a leaf.
    const catStage = new THREE.Group();
    const leaf2 = frame([-0.17, -0.04, 0], [1, 0.05, 0], [0, 0.35, 1], 0.34, 0.2);
    catStage.add(new THREE.Mesh(leafGeometry(leaf2), leafMaterial(plainLeafTexture())));
    const cat = caterpillar();
    catStage.add(cat.group);
    const lift = new THREE.Vector3(...leaf2.n);
    layOut(cat, (i) => { const p = leafPoint(leaf2, 0.85 - (i / (SEGMENTS - 1)) * 0.65, 0.05 * Math.sin(i * 0.9)); return new THREE.Vector3(p[0], p[1], p[2]); }, 0.022, lift);

    // The pupa, hanging from a twig.
    const pupaStage = new THREE.Group();
    pupaStage.add(tube([[-0.14, 0.1, 0], [0, 0.115, 0], [0.14, 0.1, 0]], 0.012, '#7d8f62', 8));
    const p = pupa();
    p.group.scale.setScalar(0.2);
    p.group.position.set(0, 0.09, 0);
    pupaStage.add(p.group);

    // The butterfly's place: the tool puts the real model there; here only its glow.
    const flyStage = new THREE.Group();

    for (const [i, g] of [eggStage, catStage, pupaStage, flyStage].entries()) {
      // A soft white glow behind each stage: it brightens when the stage is named.
      const glow = new THREE.Mesh(
        new THREE.CircleGeometry(0.2, 32),
        new THREE.MeshBasicMaterial({ color: '#fff6d6', transparent: true, opacity: 0.55, depthWrite: false }),
      );
      glow.position.z = -0.06;
      const holder = new THREE.Group();
      holder.position.set(place[i][0], place[i][1], 0);
      holder.add(glow, g);
      root.add(holder);
      this.stages.push({ holder, glow, body: g });
    }

    // The arrows, going round with the clock, each from one stage towards the next.
    this.arrows = [];
    const arrowMat = () => new THREE.MeshStandardMaterial({ color: '#c0571b', roughness: 0.5, emissive: '#000000' });
    for (let i = 0; i < 4; i += 1) {
      const a0 = Math.PI / 2 - (i * Math.PI) / 2 - 0.42;
      const a1 = a0 - Math.PI / 2 + 0.84;
      const pts = [];
      for (let j = 0; j <= 16; j += 1) {
        const a = a0 + ((a1 - a0) * j) / 16;
        pts.push(new THREE.Vector3(Math.cos(a) * R * 1.02, Math.sin(a) * R * 1.02, 0));
      }
      const mat = arrowMat();
      const shaft = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.016, 8, false), mat);
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.1, 12), mat);
      const end = pts[pts.length - 1];
      const before = pts[pts.length - 2];
      head.position.copy(end);
      head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(before).normalize());
      shaft.castShadow = false;
      head.castShadow = false;
      root.add(shaft, head);
      this.arrows.push(mat);
    }
    this.el.setObject3D('mesh', root);
    this.root = root;
  },

  tick() {
    if (!this.root || !showing(this.el)) return;
    const t = stepSeconds();
    const lit = '#ff9a3c';
    this.stages.forEach((stage, i) => {
      const b = this.beats[i];
      let pop = 0;
      if (b !== undefined && t >= b) {
        const since = t - b;
        pop = since < 0.3 ? since / 0.3 : since < 0.7 ? 1 - ((since - 0.3) / 0.4) * 0.6 : 0.4;
      }
      // Once more round at `round`: each lights for a moment in turn.
      if (this.data.round && t >= this.data.round) {
        const turn = ((t - this.data.round) / 0.6) % 4;
        if (Math.floor(turn) === i && t - this.data.round < 4.8) pop = Math.max(pop, 0.8);
      }
      stage.holder.scale.setScalar(1 + 0.3 * pop);
      stage.glow.material.opacity = 0.45 + 0.5 * pop;
      const arrow = this.arrows[i];
      if (pop > 0.3) arrow.emissive.set(lit).multiplyScalar(0.6); else arrow.emissive.set('#000000');
    });
  },

  remove() {
    this.el.object3D.traverse((node) => { if (node.isMesh) node.geometry.dispose(); });
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------ the shade net -- */

/**
 * A plant nursery's shade house: thin steel posts in rows and a dark green
 * net stretched flat over them. The net lets the sun through (it throws no
 * shadow here, so the plants under it keep theirs); it is what tells the eye
 * this is a nursery and not a garden.
 *
 *   width, length   the size of the bay, metres (x and z)
 *   high            the height of the net
 *   every           metres between posts
 */
AFRAME.registerComponent('shadenet', {
  schema: {
    width: { type: 'number', default: 5 },
    length: { type: 'number', default: 12 },
    high: { type: 'number', default: 2.7 },
    every: { type: 'number', default: 3 },
  },

  init() {
    const d = this.data;
    const root = new THREE.Group();
    const steel = new THREE.MeshStandardMaterial({ color: '#8d9496', roughness: 0.45, metalness: 0.6 });
    const post = new THREE.CylinderGeometry(0.03, 0.03, d.high, 8);
    post.translate(0, d.high / 2, 0);
    const nx = Math.max(1, Math.round(d.width / d.every));
    const nz = Math.max(1, Math.round(d.length / d.every));
    const posts = [];
    for (let i = 0; i <= nx; i += 1) {
      for (let j = 0; j <= nz; j += 1) posts.push([post, placed(-d.width / 2 + (i * d.width) / nx, 0, -d.length / 2 + (j * d.length) / nz)]);
    }
    const all = new THREE.Mesh(merged(posts), steel);
    all.castShadow = true;
    root.add(all);
    // The wires along the top that hold the net up.
    for (const x of [-d.width / 2, d.width / 2]) {
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, d.length, 6), steel);
      wire.rotation.x = Math.PI / 2;
      wire.position.set(x, d.high, 0);
      root.add(wire);
    }
    // The net: a woven dark green, half see-through.
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(30,70,40,0.55)';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = 'rgba(20,50,28,0.9)';
    for (let i = 0; i < 64; i += 8) { ctx.fillRect(i, 0, 3, 64); ctx.fillRect(0, i, 64, 3); }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(d.width * 6, d.length * 6);
    const net = new THREE.Mesh(
      new THREE.PlaneGeometry(d.width, d.length),
      new THREE.MeshStandardMaterial({ map: texture, transparent: true, side: THREE.DoubleSide, roughness: 0.9, depthWrite: false }),
    );
    net.rotation.x = -Math.PI / 2;
    net.position.y = d.high;
    net.castShadow = false;
    net.userData.castShadow = false;
    root.add(net);
    this.el.setObject3D('mesh', root);
  },

  remove() {
    this.el.object3D.traverse((node) => { if (node.isMesh) { node.geometry.dispose(); node.material.map?.dispose(); } });
    this.el.removeObject3D('mesh');
  },
});
