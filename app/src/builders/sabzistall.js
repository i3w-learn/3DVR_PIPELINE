/**
 * The vegetable market of the "names of vegetables" lesson
 * (tools/build/vegetables.js): one small stall on a plain page, and the
 * story that is played at it.
 *
 *   sabzistall   the stall (a wooden cart, two rows of tipped crates, a
 *                striped awning, a hanging balance), the girl's cloth bag on
 *                an upturned crate, and everything that is seen to happen
 *
 * ## Why it is made here
 *
 * The lesson stood on a farm: a barn, a tractor, a scarecrow, a rack, rows
 * of crops, and in the middle of them one vegetable a fifth of the picture
 * high, with its name far up in the sky. A child's eye went everywhere but
 * to the vegetable. Here there is one thing to look at, drawn the way a
 * picture book draws a market stall: a few plain shapes in light wood, cream
 * and red, on a page of one colour.
 *
 * ## What is seen to happen
 *
 * A girl has come to the stall with an empty bag. Each time the voice names
 * a vegetable, that one comes up out of its crate to the middle of the
 * picture, big, turning slowly, under its name; the stall behind it goes
 * pale, as if a thin sheet of the page had come down over it. What the voice
 * then says of it is seen: the carrot grows longer, the onion rolls, the
 * pumpkin swells, leaves open out round the cabbage, and a soft light of its
 * own colour comes up behind one that is "red" or "purple". Then it goes
 * into the girl's bag, and its crate is left empty. At the end all ten come
 * out of the full bag and stand in two rows.
 *
 * Nothing is ringed or pointed at with an arrow: the one that is named is
 * shown by being brought forward and by light.
 *
 * ## How it is played
 *
 * The vegetables and the two people are ordinary things of the lesson (so
 * the checker counts them, and the lesson's file says what they are); this
 * moves them, finding each by its name. Where each one is, is a plain sum of
 * which step the class is on and how many seconds into it
 * (lesson-seconds.js): the same on every headset, still on Pause, and never
 * ahead of the voice however long a step is held. The plan (sabzistall-plan.js)
 * says where and when.
 *
 * About 13,000 triangles in 29 pieces (the ten leaves and the ten tops in the
 * bag are a piece each, and most are unseen at any one moment), all made
 * here; it downloads nothing.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import {
  BAG, BALANCE, BUYER, CRATE, HERO, PAGE, ROWS, SELLER, STALL, TIMES, VEGETABLES, VEIL, crateAt, restOf, rowAt,
} from './sabzistall-plan.js';

const DEG = Math.PI / 180;
const TINY = 0.0001;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** Out past its place and back, as a thing that pops up does. */
const pop = (k) => { const c = clamp01(k); return c < 1 ? 1 - Math.pow(1 - c, 3) * Math.cos(c * 7) : 1; };
/** Up and down again: nothing before it begins or after it lands. */
const hop = (k) => (k <= 0 || k >= 1 ? 0 : 4 * k * (1 - k));
const mix = (a, b, k) => a + (b - a) * k;
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);

/** The few colours all of it is painted in. */
const PAINT = {
  wood: '#d7a565', pale: '#e6c38d', mid: '#c89453', dark: '#a9763f',
  crate: '#e8c68c', slat: '#d8b072', straw: '#e6c66c',
  red: '#d53d24', cream: '#fff1d6', brass: '#d39a2b', string: '#8a6638',
  cloth: '#f3bf3a', hem: '#d99a1c', inside: '#b98a2a', patch: '#f0deb6',
};

/** A matt skin that takes its colours from the corners of what it covers. */
const skin = (roughness = 0.86) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0, side: THREE.DoubleSide });

/** No part of this throws or takes a shadow. */
const quiet = (object) => {
  object.traverse((one) => { one.userData.castShadow = false; one.userData.receiveShadow = false; one.castShadow = false; one.receiveShadow = false; });
  return object;
};

const move = (x, y, z, { rx = 0, ry = 0, rz = 0, s = 1, sx = s, sy = s, sz = s } = {}) => new THREE.Matrix4().compose(
  V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const ball = (r, across = 14, up = 10) => new THREE.SphereGeometry(r, across, up);
const cone = (r, h, across = 10) => new THREE.ConeGeometry(r, h, across);
const tube = (top, foot, h, across = 12, open = false) => new THREE.CylinderGeometry(top, foot, h, across, 1, open);

/**
 * Several pieces as one geometry, each painted its own colour all over: a
 * little darker at its foot and lighter at its head if it gives a `shade`.
 * A piece with colours of its own (`color` left out) keeps them.
 */
function join(pieces) {
  const ready = [];
  let total = 0;
  for (const { geometry, matrix, color, shade } of pieces) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const p = g.getAttribute('position');
    if (color !== undefined) {
      const c = new THREE.Color(color);
      const out = new Float32Array(p.count * 3);
      g.computeBoundingBox();
      const low = g.boundingBox.min.y, span = Math.max(1e-6, g.boundingBox.max.y - low);
      const [dark, light] = shade ?? [1, 1];
      for (let i = 0; i < p.count; i += 1) {
        const k = dark + (light - dark) * ((p.getY(i) - low) / span);
        out.set([c.r * k, c.g * k, c.b * k], i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(out, 3));
    }
    if (matrix) g.applyMatrix4(matrix);
    ready.push(g);
    total += p.count;
  }
  const position = new Float32Array(total * 3), normal = new Float32Array(total * 3), colour = new Float32Array(total * 3);
  let offset = 0;
  for (const g of ready) {
    position.set(g.getAttribute('position').array, offset * 3);
    normal.set(g.getAttribute('normal').array, offset * 3);
    colour.set(g.getAttribute('color').array, offset * 3);
    offset += g.getAttribute('position').count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(position, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  out.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  out.computeBoundingSphere();
  return out;
}

/** A list of pieces, and the one line that adds to it. */
function pieces() {
  const list = [];
  const add = (geometry, color, x, y, z, more, shade) => { list.push({ geometry, color, shade, matrix: move(x, y, z, more) }); };
  return { list, add };
}

/**
 * A sheet: `nu` by `nv` squares, each corner put where `where(u, v, point)`
 * says (u and v from 0 to 1) and painted what `paint(u, v, colour)` says.
 */
function sheet(nu, nv, where, paint) {
  const positions = [], colours = [], indices = [];
  const p = new THREE.Vector3(), c = new THREE.Color();
  for (let j = 0; j <= nv; j += 1) {
    for (let i = 0; i <= nu; i += 1) {
      where(i / nu, j / nv, p);
      paint(i / nu, j / nv, c);
      positions.push(p.x, p.y, p.z);
      colours.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < nv; j += 1) {
    for (let i = 0; i < nu; i += 1) {
      const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1;
      indices.push(a, b, d, b, e, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

/** A thin rod from one point to another. */
function rod(from, to, r, across = 6) {
  const g = tube(r, r, from.distanceTo(to), across);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), to.clone().sub(from).normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(from.clone().add(to).multiplyScalar(0.5), q, V(1, 1, 1)));
  return g;
}

/** A box of slats with no lid, `w` wide, `d` deep and `h` high, standing on the ground about its middle. Returns pieces. */
function slatBox(w, d, h, rows, colours) {
  const { list, add } = pieces();
  const t = 0.012, tall = (h - 0.012) / rows;
  add(box(w, t, d), colours.slat, 0, t / 2, 0);
  for (let i = 0; i < rows; i += 1) {
    const y = 0.012 + tall * (i + 0.5);
    const paint = i % 2 ? colours.slat : colours.crate;
    for (const s of [-1, 1]) {
      add(box(w, tall - 0.014, t), paint, 0, y, s * (d / 2 - t / 2));
      add(box(t, tall - 0.014, d), paint, s * (w / 2 - t / 2), y, 0);
    }
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(box(0.022, h, 0.022), colours.post ?? colours.slat, sx * (w / 2 - 0.011), h / 2, sz * (d / 2 - 0.011));
  return list;
}

/** The stall, as one thing that never moves: the cart, its crates, its posts and its awning. */
function stallGeometry() {
  const { list, add } = pieces();
  const { wide, front, back, bed, riser, riserFront, post, awning } = STALL;
  const mid = (front + back) / 2, deep = front - back;

  // The cart: its bed, a front of three planks, its sides, and the step the back row stands on.
  add(box(wide, 0.08, deep), PAINT.wood, 0, bed - 0.04, mid, {}, [0.92, 1]);
  [PAINT.mid, PAINT.pale, PAINT.mid].forEach((paint, i) => add(box(wide, 0.1, 0.03), paint, 0, bed - 0.135 - i * 0.106, front - 0.004));
  for (const s of [-1, 1]) add(box(0.03, 0.33, deep), PAINT.mid, s * (wide / 2 - 0.015), bed - 0.245, mid);
  add(box(wide - 0.04, riser - bed, riserFront - back), PAINT.mid, 0, (riser + bed) / 2, (riserFront + back) / 2, {}, [0.88, 1]);
  add(box(wide - 0.04, 0.03, riserFront - back + 0.02), PAINT.wood, 0, riser - 0.015, (riserFront + back) / 2 + 0.01);

  // Two wooden wheels at the front.
  for (const s of [-1, 1]) {
    const x = s * 0.68, y = 0.34, z = front + 0.055;
    add(new THREE.TorusGeometry(0.3, 0.036, 8, 30), PAINT.dark, x, y, z);
    for (let i = 0; i < 4; i += 1) add(box(0.56, 0.036, 0.03), PAINT.mid, x, y, z, { rz: (i * Math.PI) / 4 });
    add(tube(0.065, 0.065, 0.09, 16), PAINT.red, x, y, z + 0.005, { rx: Math.PI / 2 });
  }

  // The two posts and the beam between them.
  for (const s of [-1, 1]) add(box(0.07, post.top, 0.07), PAINT.dark, s * post.x, post.top / 2, post.z);
  add(box(post.x * 2 + 0.07, 0.07, 0.07), PAINT.dark, 0, post.top - 0.035, post.z);

  // The arm the balance hangs from, and its hook.
  add(box(BALANCE.x - post.x + 0.04, 0.045, 0.045), PAINT.dark, (BALANCE.x + post.x) / 2 + 0.02, BALANCE.arm, post.z);
  list.push({ geometry: rod(V(BALANCE.x, BALANCE.arm, post.z), V(BALANCE.x, BALANCE.y, post.z), 0.006), color: PAINT.string });

  // The crates: tipped up at the back, a bed of straw in each.
  const tilt = CRATE.tilt * DEG;
  for (let row = 0; row < 2; row += 1) {
    for (let i = 0; i < 5; i += 1) {
      const foot = crateAt(row, i);
      const stand = move(foot.x, foot.y, foot.z + CRATE.deep / 2, { rx: tilt });
      const inside = move(0, 0, -CRATE.deep / 2);
      for (const one of slatBox(CRATE.wide, CRATE.deep, CRATE.high, 2, PAINT)) list.push({ ...one, matrix: stand.clone().multiply(inside).multiply(one.matrix) });
      list.push({
        geometry: ball(1, 14, 8), color: PAINT.straw, shade: [0.9, 1],
        matrix: stand.clone().multiply(move(0, 0.075, -CRATE.deep / 2, { sx: CRATE.wide / 2 - 0.018, sy: 0.055, sz: CRATE.deep / 2 - 0.018 })),
      });
    }
  }

  // The awning: stripes of red and cream that run down the roof and on down the cloth that hangs from its edge, each ending in a scallop.
  const each = (awning.half * 2) / awning.stripes;
  const slope = Math.hypot(awning.ridge - awning.eave, awning.front - awning.back);
  const lie = Math.atan2(awning.back - awning.front, awning.ridge - awning.eave);
  const straight = awning.hang - each / 2;
  const scallop = new THREE.Shape();
  scallop.moveTo(-each / 2, 0);
  scallop.lineTo(each / 2, 0);
  scallop.lineTo(each / 2, -straight);
  scallop.absarc(0, -straight, each / 2, 0, -Math.PI, true);
  scallop.lineTo(-each / 2, 0);
  for (let i = 0; i < awning.stripes; i += 1) {
    const x = -awning.half + each * (i + 0.5);
    const paint = i % 2 ? PAINT.cream : PAINT.red;
    add(new THREE.PlaneGeometry(each, slope), paint, x, (awning.eave + awning.ridge) / 2, (awning.front + awning.back) / 2, { rx: lie }, [0.9, 1]);
    add(new THREE.ShapeGeometry(scallop, 10), paint, x, awning.eave, awning.front + 0.004, {}, [0.86, 1]);
  }

  // The upturned crate the bag stands on.
  for (const one of slatBox(0.4, 0.36, BAG.stool - 0.02, 3, PAINT)) list.push({ ...one, matrix: move(BAG.x, BAG.stool - 0.02, BAG.z, { rx: Math.PI }).multiply(one.matrix) });
  add(box(0.42, 0.02, 0.38), PAINT.wood, BAG.x, BAG.stool - 0.01, BAG.z);

  return join(list);
}

/** The balance: a brass beam, and (apart, so that they hang straight) its two pans. */
function balanceBeam() {
  const { list, add } = pieces();
  add(box(0.38, 0.02, 0.02), PAINT.brass, 0, 0, 0);
  add(ball(0.024, 10, 8), PAINT.brass, 0, 0, 0);
  add(cone(0.012, 0.07, 6), PAINT.brass, 0, 0.045, 0);
  return join(list);
}
function balancePan() {
  const { list, add } = pieces();
  const drop = 0.25, rim = 0.09;
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    list.push({ geometry: rod(V(0, 0, 0), V(Math.cos(a) * rim, -drop, Math.sin(a) * rim), 0.0035, 5), color: PAINT.string });
  }
  add(tube(rim + 0.006, 0.062, 0.034, 20, true), PAINT.brass, 0, -drop - 0.017, 0, {}, [0.8, 1]);
  add(new THREE.CircleGeometry(0.062, 20), PAINT.brass, 0, -drop - 0.034, 0, { rx: -Math.PI / 2 });
  return join(list);
}

/**
 * The bag: a cloth bag the colour of the sun, square-cornered and soft, a
 * little wider at its mouth, with a hem and two red handles. Its foot is at 0.
 */
function bagGeometry() {
  const cloth = new THREE.Color(PAINT.cloth), hem = new THREE.Color(PAINT.hem);
  const round = (c, n) => Math.sign(c) * Math.pow(Math.abs(c), 2 / n);
  const body = sheet(40, 10, (u, v, p) => {
    const a = u * Math.PI * 2;
    // Soft folds down the cloth, deepest half way up; none at the hem.
    const fold = 0.006 * Math.sin(a * 7) * Math.sin(v * Math.PI);
    const swell = Math.sin(v * Math.PI) * 0.012;
    p.set(
      round(Math.cos(a), 5) * (mix(BAG.wide / 2 - 0.04, BAG.wide / 2, v) + swell + fold),
      v * BAG.high,
      round(Math.sin(a), 5) * (mix(BAG.deep / 2 - 0.025, BAG.deep / 2, v) + swell + fold),
    );
  }, (u, v, c) => {
    c.copy(v > 0.9 ? hem : cloth).multiplyScalar(mix(0.86, 1, v) * (1 - 0.05 * Math.sin(u * Math.PI * 14)));
  });
  const { list, add } = pieces();
  list.push({ geometry: body });
  add(new THREE.CircleGeometry(1, 24), PAINT.inside, 0, BAG.high - 0.07, 0, { rx: -Math.PI / 2, sx: BAG.wide / 2 - 0.012, sy: BAG.deep / 2 - 0.012 });
  for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.1, 0.012, 6, 18, Math.PI), PAINT.red, 0, BAG.high - 0.012, s * (BAG.deep / 2 - 0.004), { rx: s * 0.62, sy: 1.15 });
  return join(list);
}

/**
 * The top of each vegetable as it shows out of the bag: a few plain shapes
 * in its colour, a hand's width across. They are small and far down in the
 * picture; all they have to say is "the bag is filling, and that is the
 * onion's pink".
 */
const PEEK = {
  carrot(add) {
    add(cone(0.036, 0.13, 12), '#ee7f1d', 0, 0, 0, { rx: Math.PI }, [1, 0.85]);
    for (const a of [-0.5, 0, 0.5]) add(cone(0.014, 0.085, 6), '#4fae3c', a * 0.03, 0.1, 0, { rz: -a * 0.7 });
  },
  potato(add) { add(ball(1, 12, 8), '#c99b62', 0, 0.02, 0, { sx: 0.054, sy: 0.042, sz: 0.046 }, [0.85, 1]); },
  tomato(add) {
    add(ball(1, 14, 10), '#e2392c', 0, 0.02, 0, { sx: 0.05, sy: 0.043, sz: 0.05 }, [0.85, 1]);
    for (let i = 0; i < 5; i += 1) add(cone(0.008, 0.032, 5), '#3f9a36', Math.cos(i * 1.257) * 0.014, 0.064, Math.sin(i * 1.257) * 0.014, { rz: -Math.cos(i * 1.257) * 1.25, rx: Math.sin(i * 1.257) * 1.25 });
  },
  onion(add) {
    add(ball(0.045, 14, 10), '#bd3d7c', 0, 0.02, 0, {}, [0.82, 1]);
    add(cone(0.02, 0.05, 8), '#d86a9d', 0, 0.075, 0);
  },
  cabbage(add) {
    add(ball(0.054, 14, 10), '#a9d970', 0, 0.02, 0, {}, [0.8, 1]);
    add(ball(1, 12, 8), '#7fc052', -0.02, 0.005, 0.012, { sx: 0.05, sy: 0.046, sz: 0.046 });
  },
  cauliflower(add) {
    for (let i = 0; i < 6; i += 1) add(ball(0.024, 8, 6), '#fbf6e4', Math.cos(i * 1.047) * 0.026, 0.035, Math.sin(i * 1.047) * 0.022);
    add(ball(0.028, 8, 6), '#fffaea', 0, 0.05, 0);
    for (let i = 0; i < 6; i += 1) add(ball(1, 8, 6), '#6fb548', Math.cos(i * 1.047 + 0.5) * 0.042, 0.004, Math.sin(i * 1.047 + 0.5) * 0.036, { sx: 0.024, sy: 0.034, sz: 0.02 });
  },
  brinjal(add) {
    add(ball(1, 12, 10), '#5c2b88', 0, 0, 0, { sx: 0.036, sy: 0.07, sz: 0.036 }, [0.8, 1.1]);
    add(cone(0.03, 0.035, 8), '#4d9c3c', 0, 0.066, 0);
    add(tube(0.006, 0.008, 0.035, 6), '#4d9c3c', 0, 0.095, 0);
  },
  pumpkin(add) {
    add(ball(1, 16, 10), '#ee8b20', 0, 0.01, 0, { sx: 0.058, sy: 0.044, sz: 0.054 }, [0.82, 1]);
    add(tube(0.008, 0.012, 0.03, 6), '#7a8a3a', 0, 0.062, 0);
  },
  capsicum(add) {
    add(ball(1, 12, 10), '#2fa043', 0, 0.015, 0, { sx: 0.044, sy: 0.05, sz: 0.044 }, [0.8, 1]);
    add(tube(0.006, 0.009, 0.03, 6), '#3f8a34', 0, 0.075, 0);
  },
  corn(add) {
    add(ball(1, 12, 10), '#f6cf3b', 0, 0.02, 0, { sx: 0.03, sy: 0.085, sz: 0.03 }, [0.85, 1]);
    for (const s of [-1, 1]) add(ball(1, 8, 8), '#7fc052', s * 0.026, -0.01, 0, { sx: 0.014, sy: 0.062, sz: 0.026, rz: s * 0.28 });
  },
};

/** Where vegetable `n`'s top shows in the mouth of the bag: two rows of five, the back row higher. */
function peekAt(n) {
  const back = n < 5;
  return V(((n % 5) - 2) * 0.084, BAG.high + (back ? 0.04 : 0.0), back ? -0.05 : 0.045);
}

/** One leaf of the cabbage: broad, cupped, pale down its rib. It lies along +y from its stalk at 0. */
function leafGeometry() {
  const wide = 0.34;
  const deep = new THREE.Color('#3f922b'), tip = new THREE.Color('#84c653'), rib = new THREE.Color('#d3edaa');
  return sheet(10, 12, (u, v, p) => {
    const across = (u - 0.5) * 2;
    // Round as a cabbage leaf is, broadest past its middle, with a wavy edge.
    const round = Math.sqrt(Math.max(0, 1 - Math.pow(2 * Math.pow(v, 0.8) - 1, 2)));
    const half = (wide / 2) * round * (0.8 + 0.2 * v) + 0.006;
    p.set(across * half * (1 + 0.04 * Math.sin(v * 16) * Math.abs(across)), v, 0.07 * (across * across - 0.35) * Math.sin(v * Math.PI) - 0.04 * v * v);
  }, (u, v, c) => {
    const across = Math.abs(u - 0.5) * 2;
    c.copy(deep).lerp(tip, Math.min(1, v * 0.7 + across * 0.35));
    if (across < 0.16) c.lerp(rib, 0.75 * (1 - across / 0.16) * (1 - v * 0.5));
  });
}

/** A soft round light, white in the middle and nothing at its edge, drawn once: what is lit tints it. */
let glowTexture = null;
function glow() {
  if (glowTexture) return glowTexture;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.45, 'rgba(255, 255, 255, 0.88)');
  g.addColorStop(0.7, 'rgba(255, 255, 255, 0.36)');
  g.addColorStop(0.88, 'rgba(255, 255, 255, 0.06)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  glowTexture = new THREE.CanvasTexture(canvas);
  glowTexture.colorSpace = THREE.SRGBColorSpace;
  return glowTexture;
}

const LAST = VEGETABLES.length + 1;

/** The top of the board a round vegetable rolls on: just under it as it hangs. */
const boardTop = (veg, shape) => (veg.hero.y ?? HERO.y) - (veg.hero.size * shape.tall) / 2;

/**
 * How vegetable `n` (0 to 9, in the order said) is at second `t` of step
 * `step`: where its middle is, how big, how it is turned. Written into `out`.
 * `rest` is where it lies in its crate; `shape` is how wide and how tall it
 * is, as parts of its longest side.
 */
function stateOf(veg, n, step, t, out, rest, shape) {
  const own = n + 2;
  out.x = rest.x; out.y = rest.y; out.z = rest.z;
  out.size = veg.rest.size; out.lean = veg.rest.lean; out.spin = 0; out.long = 1;

  // Still in its crate. On the first step each gives a hop, one after another, as the voice says "vegetables".
  if (step < own) {
    if (step === 1) {
      const k = hop((t - TIMES.wave.from - n * TIMES.wave.gap) / TIMES.wave.long);
      out.y += 0.1 * k;
      out.size *= 1 + 0.14 * k;
    }
    return out;
  }

  // Its own step: out of the crate, held up, shown, and into the bag.
  if (step === own && t < TIMES.gone) {
    const r = smooth((t - TIMES.rise[0]) / (TIMES.rise[1] - TIMES.rise[0]));
    out.x = mix(rest.x, HERO.x, r);
    out.y = mix(rest.y, veg.hero.y ?? HERO.y, r) + 0.1 * hop(r);
    out.z = mix(rest.z, HERO.z, r);
    out.size = mix(veg.rest.size, veg.hero.size, r);
    out.lean = mix(veg.rest.lean, veg.hero.lean, r);
    const turning = Math.max(0, t - TIMES.rise[1]);
    out.spin = veg.rock ? 30 * Math.sin(turning * 1.15) : turning * 36;

    const [from, to] = TIMES.act;
    const lit = smooth((t - from) / 0.6) * (1 - smooth((t - (to - 0.5)) / 0.5));
    if (veg.act === 'long') {
      // "Long": it lies down across the picture and grows longer, where there is room for it to.
      const lie = smooth((t - from) / 0.7) * (1 - smooth((t - (to - 0.7)) / 0.7));
      out.lean = mix(out.lean, 86, lie);
      out.long = 1 + 0.42 * smooth((t - from - 0.5) / 0.8) * (1 - smooth((t - (to - 0.9)) / 0.5));
      out.spin *= 1 - lie;
    } else if (veg.act === 'round' || veg.act === 'big') {
      // "Round": it rolls along a board, one way and back. A thing that is not quite a ball rises and falls as it rolls.
      if (veg.act === 'big') out.size *= 1 + 0.3 * pop((t - from) / 0.9) * (1 - smooth((t - (to - 0.45)) / 0.45));
      else out.size *= 1 + 0.04 * lit;
      const [starts, lasts, far] = veg.act === 'big' ? [from + 1.3, 1.7, 0.13] : [from + 0.25, 2.7, 0.27];
      const sway = far * Math.sin(clamp01((t - starts) / lasts) * Math.PI * 2);
      const a = (out.size * shape.wide) / 2, b = (out.size * shape.tall) / 2;
      const roll = -sway / ((a + b) / 2);
      const still = 1 - lit;
      out.x += sway;
      out.lean += roll / DEG;
      out.spin *= still;
      out.y = mix(boardTop(veg, shape) + Math.hypot(a * Math.sin(roll), b * Math.cos(roll)), out.y, r < 1 ? 1 : smooth((t - (to - 0.1)) / 0.4));
    } else {
      out.size *= 1 + 0.08 * lit;
    }

    const [drop, landed] = TIMES.drop;
    const u = smooth((t - drop) / (landed - drop));
    if (u > 0) {
      out.x = mix(out.x, BAG.x, u);
      out.y = mix(out.y, BAG.mouth + 0.17, u) + 0.34 * hop(u);
      out.z = mix(out.z, BAG.z, u);
      out.size = mix(out.size, 0.2, u);
      const sunk = clamp01((t - landed) / (TIMES.gone - landed));
      out.y -= 0.24 * sunk;
      out.size = mix(out.size, TINY, sunk);
    }
    return out;
  }

  // In the bag, out of sight.
  out.x = BAG.x; out.y = BAG.mouth - 0.1; out.z = BAG.z; out.size = TINY; out.lean = 0;
  if (step !== LAST) return out;

  // The last picture: out of the bag one after another, into two rows, and a cheer.
  const { from, gap, fly, cheer } = TIMES.finale;
  const t0 = from + n * gap;
  if (t <= t0) return out;
  const u = smooth((t - t0) / fly), spot = rowAt(n);
  out.x = mix(BAG.x, spot.x, u);
  out.y = mix(BAG.mouth + 0.1, spot.y, u) + 0.3 * hop(u);
  out.z = mix(BAG.z, spot.z, smooth(u * 3));
  out.size = mix(0.1, (ROWS.size * veg.hero.size) / 0.8, pop((t - t0) / (fly * 1.35)));
  out.lean = veg.hero.lean;
  for (const c of cheer) {
    const k = hop((t - c - n * 0.035) / 0.44);
    out.y += 0.09 * k;
    out.size *= 1 + 0.08 * k;
  }
  return out;
}

/**
 * A scanned figure can carry a crumb or two: a few triangles of it left hanging
 * in the air beside it, and on a plain page a crumb reads as a fly. Find every
 * island of the model (corners at one place are one corner) and fold away any
 * island that comes within 4 cm of nothing bigger than itself.
 */
function brush(model) {
  const isles = [], spot = new THREE.Vector3();
  model.updateMatrixWorld(true);
  model.traverse((part) => {
    const index = part.isMesh && part.geometry?.index;
    if (!index) return;
    const corners = part.geometry.getAttribute('position');
    const up = Int32Array.from({ length: corners.count }, (_, i) => i);
    const root = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
    const join = (a, b) => { up[root(a)] = root(b); };
    const at = new Map();
    for (let i = 0; i < corners.count; i += 1) {
      const key = `${Math.round(corners.getX(i) * 2e4)},${Math.round(corners.getY(i) * 2e4)},${Math.round(corners.getZ(i) * 2e4)}`;
      if (at.has(key)) join(i, at.get(key)); else at.set(key, i);
    }
    for (let i = 0; i < index.count; i += 3) { join(index.getX(i), index.getX(i + 1)); join(index.getX(i), index.getX(i + 2)); }
    const mine = new Map();
    for (let i = 0; i < index.count; i += 3) {
      const key = root(index.getX(i));
      let isle = mine.get(key);
      if (!isle) { isle = { index, faces: [], points: [], box: new THREE.Box3() }; mine.set(key, isle); isles.push(isle); }
      isle.faces.push(i);
      for (let k = 0; k < 3; k += 1) {
        const point = spot.fromBufferAttribute(corners, index.getX(i + k)).applyMatrix4(part.matrixWorld).clone();
        isle.points.push(point);
        isle.box.expandByPoint(point);
      }
    }
  });
  isles.sort((a, b) => b.faces.length - a.faces.length);
  for (const isle of isles.slice(1)) {
    const near = isle.box.clone().expandByScalar(0.04);
    if (isles.some((other) => other !== isle && other.faces.length >= isle.faces.length && other.points.some((point) => near.containsPoint(point)))) continue;
    for (const i of isle.faces) { const one = isle.index.getX(i); isle.index.setX(i + 1, one); isle.index.setX(i + 2, one); }
    isle.index.needsUpdate = true;
  }
}

AFRAME.registerComponent('sabzistall', {
  schema: {},

  init() {
    this.group = new THREE.Group();

    // The stall and everything on it that keeps still.
    this.group.add(new THREE.Mesh(stallGeometry(), skin()));

    // A patch of pale ground under it, so that it stands somewhere.
    const patch = new THREE.Mesh(new THREE.CircleGeometry(1, 56), new THREE.MeshStandardMaterial({ color: PAINT.patch, roughness: 1, metalness: 0 }));
    patch.rotation.x = -Math.PI / 2;
    patch.scale.set(2.55, 0.8, 1);
    patch.position.set(0.02, 0.006, -2.52);
    patch.userData.castShadow = false;
    this.group.add(patch);

    // The balance: the beam rocks a little, and the pans hang straight under its ends.
    const brass = skin(0.5);
    this.beam = new THREE.Mesh(balanceBeam(), brass);
    this.beam.position.set(BALANCE.x, BALANCE.y, BALANCE.z);
    const pan = balancePan();
    this.pans = [-1, 1].map((side) => {
      const one = new THREE.Mesh(pan, brass);
      one.userData.side = side;
      return one;
    });
    this.group.add(this.beam, ...this.pans);

    // The bag, and the top of each vegetable in it (unseen until that vegetable has gone in).
    this.bag = new THREE.Group();
    this.bag.position.set(BAG.x, BAG.stool, BAG.z);
    this.bag.add(new THREE.Mesh(bagGeometry(), skin(0.95)));
    this.peeks = VEGETABLES.map((veg, n) => {
      const { list, add } = pieces();
      PEEK[veg.id](add);
      const one = new THREE.Mesh(join(list), skin(0.7));
      one.position.copy(peekAt(n));
      one.userData.size = 1.25;
      one.visible = false;
      this.bag.add(one);
      return one;
    });
    this.group.add(this.bag);

    // The sheet of the page that comes down over the stall while a vegetable is held up.
    this.veil = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 10),
      new THREE.MeshBasicMaterial({ color: PAGE, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }),
    );
    this.veil.position.set(0, 2.5, VEIL.z);
    this.veil.renderOrder = 2; // after the shadows on the floor, which it must pale as well
    this.veil.visible = false;

    // The light that comes up behind a vegetable when its colour is said.
    this.light = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: glow(), transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }),
    );
    this.light.position.set(HERO.x, HERO.y, VEIL.z + 0.035);
    this.light.renderOrder = 3;
    this.light.visible = false;

    // The leaves that open out round the cabbage.
    const leaf = leafGeometry(), green = skin(0.8);
    this.leaves = new THREE.Group();
    this.leaves.position.set(HERO.x, VEGETABLES.find((veg) => veg.act === 'leaves')?.hero.y ?? HERO.y, HERO.z - 0.11);
    for (let i = 0; i < 10; i += 1) {
      const one = new THREE.Mesh(leaf, green);
      const a = (i * 36 + 18) * DEG;
      one.position.set(Math.sin(a) * 0.1, Math.cos(a) * 0.08, (i % 2) * 0.014);
      one.rotation.z = -a;
      one.userData.turn = -a;
      // Longer to the sides than up and down: the name is over it, and the edge of the picture under it.
      one.userData.long = 0.34 + 0.12 * Math.abs(Math.sin(a));
      this.leaves.add(one);
    }
    this.leaves.visible = false;

    // The board a round vegetable rolls along.
    this.board = new THREE.Mesh(join([
      { geometry: box(1.3, 0.036, 0.36), color: PAINT.mid, shade: [0.8, 1] },
      ...[-1, 1].map((side) => ({ geometry: box(0.07, 0.05, 0.38), color: PAINT.dark, matrix: move(side * 0.6, 0, 0) })),
    ]), skin());
    this.board.visible = false;

    this.group.add(quiet(this.veil), quiet(this.light), quiet(this.leaves), quiet(this.board));
    this.el.setObject3D('mesh', this.group);

    /** The things of the lesson this moves, found by name when they are first there. */
    this.found = new Map();
    this.state = { x: 0, y: 0, z: 0, size: 1, lean: 0, spin: 0, long: 1 };
    /** The one that is held up now: where it is and how big, for the light behind it. */
    this.held = { x: HERO.x, y: HERO.y, size: 0.6, long: 1 };
    this.turn = new THREE.Quaternion();
    this.about = new THREE.Quaternion();
    this.up = new THREE.Vector3();
    this.cabbage = VEGETABLES.findIndex((veg) => veg.act === 'leaves');
  },

  /**
   * A thing of the lesson, once its model is there, with the box it fills
   * measured in its own frame: where its middle is and how long it is. The
   * models are not all made about the same point, so this is looked at and
   * not assumed.
   */
  find(id) {
    const had = this.found.get(id);
    if (had) return had;
    const el = document.getElementById(id);
    const model = el?.getObject3D('mesh');
    if (!model) return null;
    const o = el.object3D;
    o.updateMatrixWorld(true);
    const back = new THREE.Matrix4().copy(o.matrixWorld).invert();
    const bounds = new THREE.Box3(), one = new THREE.Box3(), m = new THREE.Matrix4();
    model.traverse((part) => {
      if (!part.isMesh || !part.geometry) return;
      if (!part.geometry.boundingBox) part.geometry.computeBoundingBox();
      bounds.union(one.copy(part.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(back, part.matrixWorld)));
    });
    if (bounds.isEmpty()) return null;
    const size = bounds.getSize(new THREE.Vector3());
    const longest = Math.max(size.x, size.y, size.z);
    const thing = {
      el, o, longest, middle: bounds.getCenter(new THREE.Vector3()), put: new THREE.Vector3(),
      shape: { wide: size.x / longest, tall: size.y / longest },
    };
    const veg = VEGETABLES.find((one) => one.id === id);
    if (veg) thing.rest = restOf(veg, { width: size.x, height: size.y, depth: size.z });
    // The two people throw their shadows on the ground but take none: at this
    // size the shadow of a nose on a lip reads as a smudge on the face.
    else {
      model.traverse((part) => { if (part.isMesh) { part.userData.receiveShadow = false; part.receiveShadow = false; } });
      brush(model);
    }
    this.found.set(id, thing);
    return thing;
  },

  tick() {
    const step = stepNumber(), t = stepSeconds();
    const named = step >= 2 && step <= LAST ? VEGETABLES[step - 2] : null;

    // The vegetables. Each is turned about its own middle: leant over first, then spun about its own length.
    VEGETABLES.forEach((veg, n) => {
      const thing = this.find(veg.id);
      if (!thing) return;
      const s = stateOf(veg, n, step, t, this.state, thing.rest, thing.shape);
      const k = s.size / thing.longest;
      this.turn.setFromAxisAngle(this.up.set(0, 0, 1), s.lean * DEG);
      this.turn.multiply(this.about.setFromAxisAngle(this.up.set(0, 1, 0), s.spin * DEG));
      thing.o.quaternion.copy(this.turn);
      thing.o.scale.set(k, k * s.long, k);
      thing.put.copy(thing.middle).multiply(thing.o.scale).applyQuaternion(this.turn);
      thing.o.position.set(s.x - thing.put.x, s.y - thing.put.y, s.z - thing.put.z);
      if (veg === named) { this.held.x = s.x; this.held.y = s.y; this.held.size = s.size; this.held.long = s.long; }
    });

    // The sheet of the page: down while a vegetable is held up, and again for the last picture.
    let veil = 0;
    if (named) {
      const [a, b, c, d] = TIMES.veil;
      veil = smooth((t - a) / (b - a)) * (1 - smooth((t - c) / (d - c)));
      if (step === LAST) veil = Math.max(veil, smooth((t - TIMES.finale.from + 0.3) / 0.8));
    }
    this.veil.visible = veil > 0.002;
    this.veil.material.opacity = veil * VEIL.most;

    // The light of its colour, and the cabbage's leaves.
    const [from, to] = TIMES.act;
    const lit = named ? smooth((t - from) / 0.7) * (1 - smooth((t - (to - 0.5)) / 0.5)) : 0;
    const shines = named && named.act !== 'leaves' ? lit : 0;
    this.light.visible = shines > 0.002;
    if (this.light.visible) {
      this.light.material.color.set(named.light);
      this.light.material.opacity = shines * 0.95;
      // Behind it wherever it is, and no wider than it needs: a long thing lying down has a long light.
      // (And never so wide that it comes up behind the name.)
      const wide = Math.min(1.34, this.held.size * 2.1) * (0.8 + 0.2 * shines), lying = named.act === 'long';
      this.light.scale.set(lying ? this.held.size * this.held.long * 1.34 : wide, lying ? wide * 0.5 : wide, 1);
      this.light.position.x = this.held.x;
      this.light.position.y = this.held.y;
    }
    const leafy = named && named.act === 'leaves' && t > from - 0.1 && t < to + 0.4;
    this.leaves.visible = Boolean(leafy);
    if (leafy) {
      this.leaves.children.forEach((one, i) => {
        const open = Math.max(TINY, pop((t - from - i * 0.07) / 0.6) * (1 - smooth((t - (to - 0.45) - (9 - i) * 0.03) / 0.4)));
        one.scale.set(open, open * one.userData.long, open);
        one.rotation.z = one.userData.turn + 0.05 * Math.sin(t * 2.2 + i * 1.3) * open;
      });
    }

    // The board comes up under a round one just before it rolls, and goes down again after.
    const rolls = named && (named.act === 'round' || named.act === 'big') ? this.find(named.id) : null;
    const up = rolls ? smooth((t - from + 0.35) / 0.45) * (1 - smooth((t - to) / 0.4)) : 0;
    this.board.visible = up > 0.002;
    if (this.board.visible) {
      this.board.position.set(HERO.x, boardTop(named, rolls.shape) - 0.018 - 0.3 * (1 - up), HERO.z);
      this.board.scale.set(0.6 + 0.4 * up, 1, 1);
    }

    // The bag: what has gone in shows at its mouth, and it gives as each one lands.
    const [, landed] = TIMES.drop;
    this.peeks.forEach((one, n) => {
      const own = n + 2;
      const k = step > own ? 1 : step === own ? pop((t - landed) / 0.45) * (t >= landed ? 1 : 0) : 0;
      one.visible = k > 0.002;
      one.scale.setScalar(Math.max(TINY, k * one.userData.size));
    });
    const give = named ? Math.sin(clamp01((t - landed) / 0.55) * Math.PI) : 0;
    this.bag.scale.set(1 + 0.07 * give, 1 - 0.09 * give, 1 + 0.07 * give);

    // The balance never quite stops.
    const tip = 0.07 * Math.sin(lessonSeconds() * 1.3);
    this.beam.rotation.z = tip;
    for (const one of this.pans) {
      const side = one.userData.side;
      one.position.set(BALANCE.x + side * 0.18 * Math.cos(tip), BALANCE.y + side * 0.18 * Math.sin(tip), BALANCE.z);
    }

    // The girl: she comes hopping in on the first step, and gives a hop each time something lands in her bag.
    const girl = this.find('buyer');
    if (girl) {
      let x = BUYER.x, y = 0;
      if (step === 1) {
        const come = smooth((t - 0.2) / 1.5);
        x += 0.85 * (1 - come);
        y = 0.1 * hop(clamp01((t - 0.2) / 0.75)) + 0.1 * hop(clamp01((t - 0.95) / 0.75));
      } else {
        y = 0.11 * hop((t - landed - 0.1) / 0.5);
        if (step === LAST) for (const c of TIMES.finale.cheer) y += 0.12 * hop((t - c) / 0.5);
      }
      girl.o.position.set(x, y, BUYER.z);
    }

    // The seller: a small bow as the lesson opens, and a nod as each vegetable is handed over.
    const seller = this.find('seller');
    if (seller) {
      const bow = step === 1
        ? 7 * smooth((t - 0.5) / 0.5) * (1 - smooth((t - 1.4) / 0.6))
        : 4 * smooth((t - TIMES.drop[0]) / 0.4) * (1 - smooth((t - landed) / 0.5));
      this.turn.setFromAxisAngle(this.up.set(0, 1, 0), SELLER.yaw * DEG);
      this.turn.multiply(this.about.setFromAxisAngle(this.up.set(1, 0, 0), bow * DEG));
      seller.o.quaternion.copy(this.turn);
    }
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});
