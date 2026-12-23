/**
 * The fruit basket of the "fruits and their colours" lesson
 * (tools/build/fruits.js): a girl, her basket of ten fruits, and the story
 * that is played with them on a plain cream page.
 *
 *   phaltokri   a low wooden table, a round card behind it, a flat woven
 *               basket (a tokri) tipped up to show its ten fruits, the girl
 *               who loves fruit, and everything that is seen to happen
 *
 * ## Why it is made here
 *
 * The lesson stood in a market: palms, a stall, a cart, grass and sky, and
 * far off on a table one scanned fruit a sixth of the picture high, the
 * apple a dull brown, the strawberry a blob, with its name tilted in the
 * sky. Nothing the voice said of a fruit could be seen. Here there is one
 * thing to look at, and it is made the way a picture book makes it: ten
 * fruits drawn by hand in one bright style, each about a metre high when it
 * is named, each able to do the one thing its sentence says.
 *
 * ## What is seen to happen
 *
 * "Hello kids!": the girl waves beside her basket, and all ten fruits are in
 * it. Then, one step for each fruit: as the voice names it, that fruit jumps
 * out of the basket to the middle of the picture and is BIG, under its name.
 * The others wait in the basket, pale. When the voice says the second
 * sentence the round card behind the fruit fills with that fruit's colour,
 * and the sentence is seen:
 *
 *   apple        "is red"            it opens: white inside, two brown seeds
 *   banana       "is yellow"         its peel folds down, half way
 *   mango        "king of fruits"    a gold crown drops on it, a red cushion
 *                                    comes under it, and everyone bows
 *   orange       "is round"          it rolls one way and back, then opens to
 *                                    show its ring of segments
 *   grapes       "are purple"        the bunch swings on its vine, and one
 *                                    grape drops into the girl's hand
 *   watermelon   "is big and green"  it rolls in, the biggest of all, and a
 *                                    slice comes out, red with black seeds
 *   pineapple    "has a crown"       its crown of leaves springs up and shines
 *   papaya       "is yellow"         it opens: orange inside, black seeds
 *   pomegranate  "is red"            it opens: full of ruby seeds
 *   strawberry   "is small and red"  it stands small beside the watermelon,
 *                                    and then grows so its seeds and cap show
 *
 * Then the fruit goes back to the basket in full colour, so the basket fills
 * with colour as the lesson goes. Nothing is ringed or pointed at with an
 * arrow: the fruit that is named is shown by being brought forward and made
 * big, and its colour by the round card.
 *
 * ## How it is played
 *
 * Where everything is, is a plain sum of which step the class is on and how
 * many seconds into it (lesson-seconds.js): the same on every headset, still
 * on Pause, right again when the teacher steps back. The plan
 * (phaltokri-plan.js) says where and when.
 *
 * Everything is made here from plain shapes, some 60,000 triangles in all;
 * it downloads nothing.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { BASKET, CHILD, FRUITS, HERO, LAST, ROUND, STAND, TABLE, TIMES, basketAt, slotAt } from './phaltokri-plan.js';

const DEG = Math.PI / 180, TAU = Math.PI * 2;
const TINY = 0.0001;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** Out past its place and back, as a thing that springs up does. */
const pop = (k) => { const c = clamp01(k); return c < 1 ? 1 - Math.pow(1 - c, 3) * Math.cos(c * 7) : 1; };
/** Up and down again: nothing before it begins or after it lands. */
const hop = (k) => (k <= 0 || k >= 1 ? 0 : 4 * k * (1 - k));
/** There between `from` and `to`, coming and going over `edge` seconds. */
const during = (t, from, to, edge = 0.4) => smooth((t - from) / edge) * (1 - smooth((t - (to - edge)) / edge));
/** Falls, lands and bounces twice: 0 at the start, 1 once it has settled. */
const bounce = (k) => {
  const c = clamp01(k), n = 7.5625, d = 2.75;
  if (c < 1 / d) return n * c * c;
  if (c < 2 / d) return n * (c - 1.5 / d) ** 2 + 0.75;
  if (c < 2.5 / d) return n * (c - 2.25 / d) ** 2 + 0.9375;
  return n * (c - 2.625 / d) ** 2 + 0.984375;
};
const mix = (a, b, k) => a + (b - a) * k;
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const C = (hex) => new THREE.Color(hex);

/** A number from 0 to 1 that is the same every time for the same `n`. */
const chance = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** The few colours the set is painted in. The fruits bring their own. */
const PAINT = {
  top: '#cf9a5c', apron: '#b9814a', leg: '#a5713e', board: '#ecd3a0', boardRim: '#c79a5c',
  straw: '#e9c46f', strawPale: '#f3d894', strawDark: '#c9973f', rim: '#c98f3a', rimDark: '#a97227',
  skin: '#dca273', skinDark: '#bf8558', hair: '#2a1711', dress: '#14a39d', hem: '#9be5dc', collar: '#fff6e6',
  shoe: '#8e3b46', ribbon: '#ff6f91', eye: '#24160f', lip: '#c0392f', mouth: '#8f2424', tongue: '#f48a8a', cheek: '#ee8d7c',
  leaf: '#3f9e3a', leafDark: '#2b7d2f', leafPale: '#6fbd4c', stalk: '#7a4a21',
  gold: '#ffc928', goldDark: '#d99a12', velvet: '#c62828', gem: '#e53935',
};

/** A skin that takes its colours from the corners of what it covers. A fruit's is a little glossy; wood and cloth are matt. */
const skin = (roughness = 0.5) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0, side: THREE.DoubleSide });

/** The pale edge every fruit is drawn with, as a cut-out in a picture book is: it keeps a red apple clear of a red card. */
const LINE = new THREE.MeshBasicMaterial({ color: '#fffaf0', side: THREE.BackSide, toneMapped: false });
const EDGE = 0.014;

/** No part of this throws or takes a shadow. */
const quiet = (object) => {
  object.traverse((one) => { one.userData.castShadow = false; one.userData.receiveShadow = false; one.castShadow = false; one.receiveShadow = false; });
  return object;
};

const move = (x, y, z, { rx = 0, ry = 0, rz = 0, order = 'XYZ', s = 1, sx = s, sy = s, sz = s } = {}) => new THREE.Matrix4().compose(
  V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, order)), V(sx, sy, sz));

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const ball = (r = 1, across = 14, up = 10) => new THREE.SphereGeometry(r, across, up);
const cone = (r, h, across = 10) => new THREE.ConeGeometry(r, h, across);
const tube = (top, foot, h, across = 12, open = false) => new THREE.CylinderGeometry(top, foot, h, across, 1, open);
const hoop = (r, thick, across = 24, round = 6, arc = TAU) => new THREE.TorusGeometry(r, thick, round, across, arc);

/**
 * Several pieces as one geometry, each painted its own colour all over: a
 * little darker at its foot and lighter at its head if it gives a `shade`.
 * A piece with colours of its own (`color` left out) keeps them.
 */
function join(list) {
  const ready = [];
  let total = 0;
  for (const { geometry, matrix, color, shade } of list) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const p = g.getAttribute('position');
    if (color !== undefined) {
      const c = C(color);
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

/** A list of pieces, and the two lines that add to it: `add` by place, `put` by a matrix worked out elsewhere. */
function pieces() {
  const list = [];
  const put = (geometry, color, matrix, { shade, edge } = {}) => { list.push({ geometry, color, matrix, shade, edge }); };
  const add = (geometry, color, [x, y, z] = [0, 0, 0], more = {}) => put(geometry, color, move(x, y, z, more), more);
  return { list, add, put };
}

/** The same shape a hair bigger all round, to be drawn behind it as its pale edge. */
function swell(geometry, by) {
  const p = geometry.getAttribute('position'), n = geometry.getAttribute('normal');
  for (let i = 0; i < p.count; i += 1) p.setXYZ(i, p.getX(i) + n.getX(i) * by, p.getY(i) + n.getY(i) * by, p.getZ(i) + n.getZ(i) * by);
  p.needsUpdate = true;
  geometry.computeBoundingSphere();
  return geometry;
}

/** Pieces as one thing to look at: the thing, and its pale edge behind it (pieces that say `edge: false` have none). */
function solid(list, material, edge = EDGE) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(join(list), material));
  const rimmed = list.filter((one) => one.edge !== false);
  if (edge && rimmed.length) group.add(quiet(new THREE.Mesh(swell(join(rimmed), edge), LINE)));
  return group;
}

/**
 * A sheet: `nu` by `nv` squares, each corner put where `where(u, v, point)`
 * says (u and v from 0 to 1) and painted what `paint(u, v, colour)` says.
 * `wrap` joins its last column to its first, so a thing turned all the way
 * round has no seam.
 */
function sheet(nu, nv, where, paint, { flip = false, wrap = false } = {}) {
  const positions = [], colours = [], indices = [];
  const p = new THREE.Vector3(), c = new THREE.Color();
  const cols = wrap ? nu : nu + 1;
  for (let j = 0; j <= nv; j += 1) {
    for (let i = 0; i < cols; i += 1) {
      where(i / nu, j / nv, p);
      paint(i / nu, j / nv, c);
      positions.push(p.x, p.y, p.z);
      colours.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < nv; j += 1) {
    for (let i = 0; i < nu; i += 1) {
      const i2 = wrap ? (i + 1) % nu : i + 1;
      const a = j * cols + i, b = j * cols + i2, d = (j + 1) * cols + i, e = (j + 1) * cols + i2;
      if (flip) indices.push(a, d, b, b, d, e); else indices.push(a, b, d, b, e, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

/** A smooth outline through a few points `[how far out, how high]`, from the foot of a fruit to its head. */
function curve(points, count) {
  const line = new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r, y)));
  return line.getPoints(count).map((p) => [Math.max(0, p.x), p.y]);
}

/** How far out an outline is at height `y`. */
function widthAt(profile, y) {
  let best = 0;
  for (let i = 1; i < profile.length; i += 1) {
    const [r0, y0] = profile[i - 1], [r1, y1] = profile[i];
    if ((y - y0) * (y - y1) <= 0 && y0 !== y1) best = Math.max(best, mix(r0, r1, (y - y0) / (y1 - y0)));
  }
  return best;
}

/**
 * An outline turned about the upright axis, from angle `from` to `to` (0 is
 * towards the child, a quarter turn is to the right). `paint(colour, angle,
 * v, out, high)` colours it; `warp(point)` may push it out of true, as a
 * mango is; `bulge(angle, v)` may swell it in places, as a pineapple is.
 */
function revolve(profile, paint, { from = 0, to = TAU, across = 28, warp, bulge } = {}) {
  const nv = profile.length - 1, wrap = Math.abs(to - from - TAU) < 1e-6;
  let phi = 0, row = 0;
  const g = sheet(across, nv, (u, v, p) => {
    row = Math.round(v * nv);
    phi = from + (to - from) * u;
    const r = profile[row][0] * (bulge ? bulge(phi, v) : 1);
    p.set(r * Math.sin(phi), profile[row][1], r * Math.cos(phi));
    if (warp) warp(p);
  }, (u, v, c) => paint(c, phi, v, profile[row][0], profile[row][1]), { wrap });
  // Where the outline meets the axis every corner of the row is one point: give them one direction, or the end is a star.
  const normal = g.getAttribute('normal'), cols = wrap ? across : across + 1;
  for (const j of [0, nv]) {
    if (profile[j][0] > 1e-6) continue;
    const sum = V(0, 0, 0);
    for (let i = 0; i < cols; i += 1) sum.add(V(normal.getX(j * cols + i), normal.getY(j * cols + i), normal.getZ(j * cols + i)));
    sum.normalize();
    for (let i = 0; i < cols; i += 1) normal.setXYZ(j * cols + i, sum.x, sum.y, sum.z);
  }
  // An open edge would catch the light as a crease: give it the direction the whole turned shape has there.
  if (!wrap && !warp && !bulge) {
    const step = (to - from) / across, n = V(0, 0, 0), up = V(0, 1, 0);
    for (let j = 0; j <= nv; j += 1) {
      if (profile[j][0] <= 1e-6) continue;
      for (const [edge, next, turn] of [[0, 1, -step], [across, across - 1, step]]) {
        n.set(normal.getX(j * cols + next), normal.getY(j * cols + next), normal.getZ(j * cols + next)).applyAxisAngle(up, turn);
        normal.setXYZ(j * cols + edge, n.x, n.y, n.z);
      }
    }
  }
  return g;
}

/** The flat face where a turned outline is cut along its axis, at angle `phi`. `paint(colour, u, v, out, high)`: u is 0 at the axis and 1 at the skin. */
function cutFace(profile, phi, paint, { across = 9, warp } = {}) {
  const nv = profile.length - 1;
  let row = 0, uu = 0;
  return sheet(across, nv, (u, v, p) => {
    row = Math.round(v * nv);
    uu = u;
    const r = u * profile[row][0];
    p.set(r * Math.sin(phi), profile[row][1], r * Math.cos(phi));
    if (warp) warp(p);
  }, (u, v, c) => paint(c, uu, v, uu * profile[row][0], profile[row][1]));
}

/** A flat round face, looking at the child. `paint(colour, angle, rho)`: rho is 0 at its middle and 1 at its edge. */
function discFace(radius, paint, { spokes = 60, rings = 10 } = {}) {
  let angle = 0, rho = 0;
  return sheet(spokes, rings, (u, v, p) => {
    angle = u * TAU;
    rho = v;
    p.set(v * radius * Math.cos(angle), v * radius * Math.sin(angle), 0);
  }, (u, v, c) => paint(c, angle, rho), { wrap: true, flip: true });
}

/** A leaf lying along +x from its stalk end: pointed at both ends, folded a little along its rib. */
function leaf(long, wide, { fold = 0.3, droop = 0.2, color = PAINT.leaf, rib = PAINT.leafDark, tip = PAINT.leafPale } = {}) {
  const green = C(color), dark = C(rib), pale = C(tip);
  return sheet(8, 4, (u, v, p) => {
    const w = wide * Math.pow(Math.sin(Math.PI * clamp01(u * 0.96 + 0.02)), 0.8);
    const side = v * 2 - 1;
    p.set(u * long, Math.abs(side) * w * fold - droop * long * u * u, side * w);
  }, (u, v, c) => {
    c.copy(green).lerp(pale, 0.5 * u);
    if (Math.abs(v - 0.5) < 0.01) c.copy(dark);
  });
}

/** A thin rod from one point to another. */
function rod(from, to, r, across = 7) {
  const g = tube(r, r, from.distanceTo(to), across);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), to.clone().sub(from).normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(from.clone().add(to).multiplyScalar(0.5), q, V(1, 1, 1)));
  return g;
}

/** A little four-pointed star, flat, looking at the child: a twinkle. */
function starGeometry(r) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU + Math.PI / 2, d = i % 2 ? r * 0.26 : r;
    if (i === 0) shape.moveTo(Math.cos(a) * d, Math.sin(a) * d); else shape.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  return new THREE.ShapeGeometry(shape);
}

/** A few twinkles at `spots`; `shine(amount, t)` makes them wink. */
function twinkles(spots) {
  const group = new THREE.Group();
  const stuff = new THREE.MeshBasicMaterial({ color: '#fffdf0', side: THREE.DoubleSide, toneMapped: false });
  const stars = spots.map(([x, y, z, r]) => {
    const star = new THREE.Mesh(starGeometry(r), stuff);
    star.position.set(x, y, z);
    group.add(star);
    return star;
  });
  quiet(group);
  const shine = (amount, t) => {
    stars.forEach((star, n) => {
      const k = amount * Math.max(0, Math.sin(t * 5.2 + n * 2.1));
      star.visible = k > 0.02;
      star.scale.setScalar(Math.max(TINY, k));
      star.rotation.z = t * 0.9 + n;
    });
  };
  shine(0, 0);
  return { group, shine };
}

/* ------------------------------------------------------------------ the set */

/** The low table: a top with round ends, an apron under it, and six short legs. */
function tableGeometry() {
  const { list, add } = pieces();
  const { top, half, front, back } = TABLE;
  const deep = front - back, mid = (front + back) / 2, round = 0.32;
  const shape = new THREE.Shape();
  shape.moveTo(-half + round, -deep / 2);
  shape.lineTo(half - round, -deep / 2);
  shape.absarc(half - round, -deep / 2 + round, round, -Math.PI / 2, 0);
  shape.lineTo(half, deep / 2 - round);
  shape.absarc(half - round, deep / 2 - round, round, 0, Math.PI / 2);
  shape.lineTo(-half + round, deep / 2);
  shape.absarc(-half + round, deep / 2 - round, round, Math.PI / 2, Math.PI);
  shape.lineTo(-half, -deep / 2 + round);
  shape.absarc(-half + round, -deep / 2 + round, round, Math.PI, Math.PI * 1.5);
  const slab = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 8 });
  add(slab, PAINT.top, [0, top - 0.012, mid], { rx: Math.PI / 2 });
  add(box(half * 2 - 0.5, 0.11, deep - 0.34), PAINT.apron, [0, top - 0.125, mid]);
  for (const x of [-(half - 0.38), 0, half - 0.38]) {
    for (const z of [front - 0.24, back + 0.24]) add(tube(0.055, 0.04, top - 0.07, 10), PAINT.leg, [x, (top - 0.07) / 2, z], { shade: [0.85, 1] });
  }
  // The round board the named fruit stands on.
  add(tube(STAND.r, STAND.r, STAND.high, 40), PAINT.board, [STAND.x, top + STAND.high / 2, STAND.z]);
  add(hoop(STAND.r, 0.014, 40, 5), PAINT.boardRim, [STAND.x, top + STAND.high / 2, STAND.z], { rx: Math.PI / 2 });
  return join(list);
}

/** A round card with its foot cut straight, so it stands on the ground. */
function roundGeometry(r, foot) {
  const g = new THREE.CircleGeometry(r, 72);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i += 1) if (p.getY(i) < foot) p.setY(i, foot);
  return g;
}

/** The basket: a flat woven tray seen from its front, with a thick rim, and two legs behind to prop it. */
function basketGeometry() {
  const { list, add } = pieces();
  const r = BASKET.r, lean = BASKET.lean * DEG;
  add(tube(r, r, 0.03, 40), PAINT.strawDark, [0, 0, -0.02], { rx: Math.PI / 2 });
  // Coils of straw, one inside the next.
  for (let i = 0; i < 8; i += 1) {
    const ring = 0.04 + i * 0.066;
    add(hoop(ring, 0.035, Math.max(14, Math.round(ring * 80)), 6), i % 2 ? PAINT.straw : PAINT.strawPale, [0, 0, 0], { sz: 0.5 });
  }
  // The rim, bound round and round.
  const turns = 30;
  for (let i = 0; i < turns; i += 1) {
    add(hoop(r, 0.052, 3, 8, TAU / turns), i % 2 ? PAINT.rim : PAINT.rimDark, [0, 0, 0.035], { rz: (i / turns) * TAU });
  }
  // Two legs behind, from the back of the tray down to the table.
  const high = r * Math.cos(lean) + 0.04;
  for (const side of [-1, 1]) {
    const foot = V(side * 0.27, -high, -0.46).applyAxisAngle(V(1, 0, 0), lean);
    list.push({ geometry: rod(V(side * 0.25, 0.3, -0.03), foot, 0.02), color: PAINT.leg });
  }
  return join(list);
}

/* --------------------------------------------------------------- the fruits */

/**
 * A fruit turned about its axis and cut in two from head to foot. Closed, it
 * is whole. Open (`set(1)`), the half at the back comes a little forward and
 * shows its cut face, and the half at the front goes to the left of it, half
 * the size, and turns its own cut face to the child.
 *
 * `extra(back, front)` adds what is on the faces (seeds) and on the head
 * (a stalk, a leaf); `to` is where the small half goes: across, and forward.
 */
function halves({ profile, skinPaint, fleshPaint, material, across = 36, shift = 0.1, to, extra }) {
  const back = pieces(), front = pieces();
  back.put(revolve(profile, skinPaint, { from: 90 * DEG, to: 270 * DEG, across: across / 2 }));
  front.put(revolve(profile, skinPaint, { from: -90 * DEG, to: 90 * DEG, across: across / 2 }));
  for (const half of [back, front]) {
    for (const side of [90, 270]) half.put(cutFace(profile, side * DEG, fleshPaint), undefined, undefined, { edge: false });
  }
  extra?.(back, front);
  return pair(back.list, front.list, material, { foot: -Math.min(...profile.map(([, y]) => y)), shift, to });
}

/** A seed lying on a cut face: on the face at angle `phi`, `out` from the axis and `y` high, `side` saying which way the face looks. */
function onFace(half, phi, side, out, y, [thin, high, long], color) {
  const spot = V(out * Math.sin(phi), y, out * Math.cos(phi)).add(V(Math.cos(phi), 0, -Math.sin(phi)).multiplyScalar(side * thin * 0.6));
  half.put(ball(1, 7, 5), color, new THREE.Matrix4().compose(spot, new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), phi), V(thin, high, long)), { edge: false });
}

/**
 * A fruit turned about its axis with one slice cut out of it, from `from` to
 * `to` degrees round (0 looks at the child, 90 is to the right). Closed, it
 * is whole. Open (`set(1)`), the slice comes out and stands at the left,
 * smaller, with its cut face to the child, and the fruit shows its inside
 * where the slice was: most of it is still its skin, so a red apple is still
 * red. `seeds(half, phi, side)` puts what is on each cut face.
 */
function quarter({ profile, skinPaint, fleshPaint, material, across = 40, from = -12, to = 62, seeds, extra, goes = [-0.42, 0.25] }) {
  const a0 = from * DEG, a1 = to * DEG, share = (a1 - a0) / TAU;
  const body = pieces(), wedge = pieces();
  body.put(revolve(profile, skinPaint, { from: a1, to: a0 + TAU, across: Math.round(across * (1 - share)) }));
  wedge.put(revolve(profile, skinPaint, { from: a0, to: a1, across: Math.max(5, Math.round(across * share)) }));
  for (const [half, faces] of [[body, [[a1, -1], [a0, 1]]], [wedge, [[a1, 1], [a0, -1]]]]) {
    for (const [phi, side] of faces) {
      half.put(cutFace(profile, phi, fleshPaint), undefined, undefined, { edge: false });
      seeds?.(half, phi, side);
    }
  }
  extra?.(body);
  const group = new THREE.Group();
  const slice = solid(wedge.list, material);
  group.add(solid(body.list, material), slice);
  const foot = -Math.min(...profile.map(([, y]) => y)), mid = (a0 + a1) / 2;
  const set = (a) => {
    // Straight out of its place first, then round to the left, turning its cut face to the child.
    const s = mix(1, 0.56, a);
    slice.position.set(goes[0] * a + Math.sin(mid) * 0.4 * hop(a), -foot * (1 - s), goes[1] * a + Math.cos(mid) * 0.5 * hop(a));
    slice.rotation.y = -(to + 72) * DEG * a;
    slice.scale.setScalar(s);
  };
  return { group, foot, set };
}

/** Two halves that open as `halves` says. */
function pair(backList, frontList, material, { foot, shift, to, small = 0.45 }) {
  const group = new THREE.Group();
  const far = solid(backList, material), near = solid(frontList, material);
  group.add(far, near);
  const open = (a) => {
    far.position.set(shift * a, 0, 0.12 * a);
    const s = mix(1, small, a);
    near.position.set(to[0] * a, -foot * (1 - s), to[1] * a + 0.5 * hop(a));
    near.rotation.y = -Math.PI * a;
    near.scale.setScalar(s);
  };
  return { group, foot, open, set: (a) => { open(a); } };
}

function appleRig(material) {
  const profile = curve([[0, -0.385], [0.1, -0.44], [0.27, -0.43], [0.43, -0.27], [0.5, 0], [0.48, 0.2], [0.38, 0.39], [0.22, 0.455], [0.09, 0.42], [0, 0.36]], 26);
  const red = C('#d81a1a'), light = C('#ea3226'), gold = C('#f0c040'), flesh = C('#fffaea'), core = C('#f1e2a6');
  const rig = quarter({
    profile, material, across: 44,
    skinPaint: (c, phi, v) => {
      c.copy(red).lerp(light, 0.32 * (0.5 + 0.5 * Math.sin(phi * 7 + 3 * Math.sin(phi * 3))));
      c.lerp(gold, 0.35 * smooth((v - 0.9) / 0.1));
      c.multiplyScalar(0.86 + 0.18 * v);
    },
    fleshPaint: (c, u, v, r, y) => {
      c.copy(flesh);
      if (u > 0.94) c.copy(red);
      else if (r < 0.14 && Math.abs(y - 0.01) < 0.21) c.lerp(core, 0.8);
    },
    seeds: (half, phi, side) => onFace(half, phi, side, 0.062, 0.0, [0.012, 0.06, 0.03], '#5a2d0c'),
    extra(body) {
      body.list.push({ geometry: rod(V(-0.012, 0.34, -0.012), V(0.03, 0.6, -0.012), 0.022), color: PAINT.stalk, edge: false });
      body.put(leaf(0.38, 0.1, { droop: 0.12, color: '#2f8f2f', tip: '#4dab3d' }), undefined, move(0.02, 0.5, -0.014, { rz: 24 * DEG, rx: 62 * DEG }), { edge: false });
    },
  });
  return { ...rig, tall: 0.9 };
}

function papayaRig(material) {
  const profile = curve([[0, -0.52], [0.1, -0.515], [0.22, -0.44], [0.29, -0.26], [0.3, -0.05], [0.26, 0.18], [0.19, 0.37], [0.11, 0.485], [0, 0.52]], 28);
  const yellow = C('#ffcb1f'), warm = C('#ffb01f'), green = C('#9cc53d'), flesh = C('#ff8a34'), deep = C('#f26a1b'), hollow = C('#a8481a');
  const inside = (r, y) => (r / 0.15) ** 2 + ((y + 0.06) / 0.32) ** 2;
  const rig = quarter({
    profile, material, across: 40,
    skinPaint: (c, phi, v) => {
      c.copy(yellow).lerp(warm, 0.5 * (0.5 + 0.5 * Math.sin(phi * 5 + v * 4)));
      c.lerp(green, 0.6 * smooth((v - 0.72) / 0.28) * (0.6 + 0.4 * Math.sin(phi * 3)));
      c.multiplyScalar(0.88 + 0.15 * v);
    },
    fleshPaint: (c, u, v, r, y) => {
      c.copy(flesh).lerp(deep, 0.5 * (1 - u));
      if (u > 0.95) c.copy(yellow);
      if (inside(r, y) < 1) c.copy(hollow);
    },
    // The hollow down its middle is full of round black seeds.
    seeds(half, phi, side) {
      for (let row = 0; row < 12; row += 1) {
        for (const col of [0, 1]) {
          const n = row * 2 + col + (side > 0 ? 40 : 0) + Math.round(phi * 10);
          const y = -0.34 + row * 0.052 + (chance(n) - 0.5) * 0.016, out = 0.034 + col * 0.058 + (chance(n * 3) - 0.5) * 0.014;
          if (inside(out + 0.028, y) > 1) continue;
          onFace(half, phi, side, out, y, [0.02, 0.027, 0.027], chance(n * 7) > 0.75 ? '#3a332e' : '#17120f');
        }
      }
    },
    extra(body) { body.add(tube(0.03, 0.04, 0.07, 8), PAINT.stalk, [0, 0.54, 0], { edge: false }); },
  });
  return { ...rig, tall: 1.04 };
}

function pomegranateRig(material) {
  const profile = curve([[0, -0.43], [0.2, -0.415], [0.38, -0.28], [0.45, 0], [0.41, 0.24], [0.26, 0.4], [0.11, 0.44], [0, 0.43]], 24);
  const red = C('#cf1f3a'), rose = C('#ea4a5c'), blush = C('#f0a03c'), pith = C('#ffe4b8');
  const skinPaint = (c, phi, v) => {
    c.copy(red).lerp(rose, 0.45 * (0.5 + 0.5 * Math.sin(phi * 4 + v * 5)));
    c.lerp(blush, 0.28 * smooth((Math.sin(phi * 2 + 1) - 0.5) / 0.5) * smooth((v - 0.3) / 0.4));
    c.multiplyScalar(0.86 + 0.18 * v);
  };
  const rig = halves({
    profile, material, across: 36, shift: 0.1, to: [-0.56, 0.14], skinPaint,
    fleshPaint: (c, u) => { c.copy(pith); if (u > 0.94) c.copy(red); },
    extra(back, front) {
      // Ruby seeds, packed as close as they grow.
      const gem = new THREE.SphereGeometry(1, 7, 3, 0, TAU, 0, Math.PI / 2);
      for (const [half, turn, salt] of [[back, Math.PI / 2, 0], [front, -Math.PI / 2, 300]]) {
        let n = 0;
        for (let row = 0; row < 13; row += 1) {
          const y = -0.355 + row * 0.059;
          const reach = widthAt(profile, y) * 0.93 - 0.05;
          for (let col = -7; col <= 7; col += 1) {
            n += 1;
            const x = col * 0.068 + (row % 2 ? 0.034 : 0) + (chance(n + salt) - 0.5) * 0.012;
            if (Math.abs(x) > reach) continue;
            const shade = chance(n * 5 + salt);
            half.add(gem, shade > 0.72 ? '#d81f3c' : shade > 0.3 ? '#c4122b' : '#a30c21', [x, y + (chance(n * 9 + salt) - 0.5) * 0.012, 0], { rx: turn, s: 0.041, sy: 0.036, edge: false });
          }
        }
      }
      // The little crown a pomegranate wears.
      back.add(tube(0.075, 0.06, 0.07, 10, true), '#c2203a', [0, 0.46, -0.03], { edge: false });
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * TAU + 0.3;
        back.add(cone(0.032, 0.1, 4), '#d8314b', [Math.sin(a) * 0.082, 0.53, -0.03 + Math.cos(a) * 0.082], { rz: -Math.sin(a) * 0.5, rx: Math.cos(a) * 0.5, sz: 0.6, edge: false });
      }
    },
  });
  return { ...rig, tall: 1 };
}

/** The orange looks at the child with its stalk end, so it rolls like a wheel; cut across, it shows its ring of segments. */
function orangeRig(material) {
  const R = 0.475, n = 20;
  const profile = Array.from({ length: n + 1 }, (_, i) => [R * Math.sin((Math.PI * i) / n), -R * 0.97 * Math.cos((Math.PI * i) / n)]);
  const peel = C('#ff8c0a'), deep = C('#f07400'), pithC = C('#fff0d0'), flesh = C('#f57600'), juicy = C('#ff9a26'), wall = C('#ffd9a0');
  const skinPaint = (c, phi, v, r, y) => {
    c.copy(peel).lerp(deep, 0.5 * (0.5 + 0.5 * Math.sin(phi * 19 + y * 43) * Math.sin(y * 37 - phi * 7)));
    c.multiplyScalar(0.96 + 0.06 * Math.sin(phi));
  };
  const segments = 10;
  const wheel = (c, angle, rho) => {
    if (rho > 0.91) { c.copy(peel); return; }
    if (rho > 0.85) { c.copy(pithC); return; }
    if (rho < 0.09) { c.copy(pithC); return; }
    const part = ((angle / TAU) * segments) % 1;
    if (part < 0.085 || part > 0.915) { c.copy(wall); return; }
    c.copy(flesh).lerp(juicy, 0.5 + 0.5 * Math.sin(angle * 70 + rho * 9));
  };
  const turn = move(0, 0, 0, { rx: Math.PI / 2 });
  const back = pieces(), front = pieces();
  back.put(revolve(profile.slice(0, n / 2 + 1), skinPaint, { across: 36 }), undefined, turn);
  front.put(revolve(profile.slice(n / 2), skinPaint, { across: 36 }), undefined, turn);
  back.put(discFace(R, wheel, { spokes: segments * 8, rings: 12 }), undefined, move(0, 0, 0.001), { edge: false });
  front.put(discFace(R, wheel, { spokes: segments * 8, rings: 12 }), undefined, move(0, 0, -0.001), { edge: false });
  // Its stalk end: a green star, and one leaf lying on the peel.
  const top = R * 0.97;
  front.add(ball(1, 8, 6), '#4e8f2f', [0, 0, top], { s: 0.03, sz: 0.018, edge: false });
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * TAU + 0.3;
    front.add(ball(1, 8, 6), '#5aa637', [Math.cos(a) * 0.05, Math.sin(a) * 0.05, top - 0.004], { rz: a, sx: 0.045, sy: 0.02, sz: 0.012, edge: false });
  }
  const lie = new THREE.Matrix4().multiplyMatrices(move(0.02, 0.02, top + 0.012, { rz: 52 * DEG }), move(0, 0, 0, { rx: Math.PI / 2 }));
  front.put(leaf(0.33, 0.1, { droop: 0.28, fold: 0.2 }), undefined, lie, { edge: false });

  const rig = pair(back.list, front.list, material, { foot: R, shift: 0.1, to: [-0.52, 0.14] });
  return {
    ...rig, tall: 0.95,
    set(a, t, { live }) {
      if (!live) { rig.open(0); return; }
      // "Round": it rolls one way, the other way, and back to its place; then it opens.
      const [from] = TIMES.act;
      const k = clamp01((t - from) / 1.9);
      const along = 0.17 * Math.sin(k * TAU) * smooth(k * 6) * smooth((1 - k) * 6);
      rig.group.position.x += along * rig.group.scale.x;
      rig.group.rotation.z = (-2.2 * along) / R;
      rig.group.rotation.y *= 1 - during(t, from - 0.2, TIMES.act[3], 0.3);
      rig.open(smooth((t - from - 2.0) / 0.7) * (1 - smooth((t - TIMES.act[2]) / (TIMES.act[3] - TIMES.act[2]))));
    },
  };
}

/** The banana stands like a new moon; its top half is three strips of peel over the white fruit, and they fold down. */
function bananaRig(material) {
  const bend = 0.75, half = 48 * DEG;
  const middle = (s) => {
    const th = -half + 2 * half * s;
    return { th, x: bend * Math.cos(th) - bend * Math.cos(half) - 0.125, y: bend * Math.sin(th) };
  };
  const thick = (s) => (s > 0.9 ? mix(0.075, 0.045, smooth((s - 0.9) / 0.04)) : 0.16 * Math.pow(Math.sin(Math.PI * (0.06 + (0.86 * s) / 0.9)), 0.55));
  /** A point on the banana: `s` along it, `psi` round it (0 is its outer side, a quarter turn is towards the child), `k` times its thickness out. */
  const at = (s, psi, k, p) => {
    const { th, x, y } = middle(s);
    const r = thick(s) * k * (1 + 0.05 * Math.cos(5 * psi));
    return p.set(x + r * Math.cos(psi) * Math.cos(th), y + r * Math.cos(psi) * Math.sin(th), r * Math.sin(psi));
  };
  const yellow = C('#ffd62e'), ripe = C('#ffc21a'), green = C('#b9c53a'), brown = C('#5b4424'), cream = C('#fff4c6'), pale = C('#fff1b0');
  const peelPaint = (s, psi, c) => {
    c.copy(yellow).lerp(ripe, 0.5 + 0.5 * Math.cos(5 * psi));
    c.lerp(green, 0.55 * (smooth((0.1 - s) / 0.1) + smooth((s - 0.82) / 0.1)));
    if (s < 0.025 || s > 0.985) c.copy(brown);
  };
  const cut = 0.5;

  const body = pieces();
  body.put(sheet(22, 14, (u, v, p) => at(cut * v, u * TAU - Math.PI / 2, 1, p), (u, v, c) => peelPaint(cut * v, u * TAU - Math.PI / 2, c), { wrap: true, flip: true }));
  body.add(ball(1, 8, 6), '#4a3a1c', [middle(0).x, middle(0).y, 0], { s: thick(0) * 0.95, edge: false });
  // The fruit inside: seen once the peel is down.
  const fruitThick = (s) => 0.8 * (s < 0.78 ? 1 : Math.pow(Math.cos(((s - 0.78) / 0.11) * (Math.PI / 2)), 0.6));
  body.put(sheet(18, 12, (u, v, p) => at(mix(cut - 0.05, 0.888, v), u * TAU, fruitThick(mix(cut - 0.05, 0.888, v)), p), (u, v, c) => c.copy(cream).lerp(pale, 0.4 * Math.abs(Math.sin(u * TAU * 2.5))), { wrap: true, flip: true }), undefined, undefined, { edge: false });

  const group = new THREE.Group();
  group.add(solid(body.list, material));
  // Three strips of peel over the top half. A strip is not hinged: it is bent afresh whenever it moves, each row of it
  // turned a little more than the row below, so that it curls over and hangs as a peel does, with no break in it.
  const top = 0.9, nu = 8, nv = 14;
  const along = (v) => mix(cut, top, v);
  const strips = [30, 150, 270].map((mid, n) => {
    const psi0 = (mid - 60) * DEG;
    const centres = Array.from({ length: nv + 1 }, (_, j) => at(along(j / nv), mid * DEG, 1, V(0, 0, 0)).clone());
    // It folds about the line across its foot: away from the fruit and down.
    const axis = V(0, 1, 0).cross(V(Math.cos(mid * DEG), 0, Math.sin(mid * DEG))).normalize();
    const rowOf = (index) => Math.floor(index / (nu + 1));
    const layers = [
      { g: sheet(nu, nv, (u, v, p) => at(along(v), psi0 + u * 120 * DEG, 1, p), (u, v, c) => peelPaint(along(v), psi0 + u * 120 * DEG, c), { flip: true }), row: rowOf },
      { g: sheet(nu, nv, (u, v, p) => at(along(v), psi0 + u * 120 * DEG, 0.9, p), (u, v, c) => c.copy(pale)), row: rowOf },
    ];
    // The stalk stays on the end of the strip at the back.
    if (n === 2) layers.push({ g: sheet(10, 4, (u, v, p) => at(mix(top, 1, v), u * TAU, 1, p), (u, v, c) => peelPaint(mix(top, 1, v), 0, c), { wrap: true, flip: true }), row: () => nv });
    for (const layer of layers) {
      layer.rest = Float32Array.from(layer.g.getAttribute('position').array);
      group.add(new THREE.Mesh(layer.g, material));
    }
    return {
      // The banana leans over to the left above its middle, so a strip on its right has further to fold before it hangs.
      centres, axis, layers, far: (190 + 30 * Math.cos(mid * DEG)) * DEG,
      spots: centres.map((one) => one.clone()), turns: centres.map(() => new THREE.Quaternion()),
    };
  });
  const foot = bend * Math.sin(half);
  const q = new THREE.Quaternion(), p = new THREE.Vector3();
  let was = -1;
  const open = (a) => {
    if (Math.abs(a - was) < 0.0005) return;
    was = a;
    strips.forEach(({ centres, axis, layers, far, spots, turns }, n) => {
      // It comes away from the tip downward: below `hinge` it still lies on the fruit.
      const e = smooth(a * 1.3 - 0.12 * n), hinge = 1 - e;
      const turn = (v) => (v <= hinge ? 0 : far * (0.55 + 0.45 * e) * (1 - Math.pow(1 - (v - hinge) / (1 - hinge), 3)));
      spots[0].copy(centres[0]);
      turns[0].identity();
      for (let j = 1; j <= nv; j += 1) {
        q.setFromAxisAngle(axis, turn((j - 0.5) / nv));
        spots[j].copy(centres[j]).sub(centres[j - 1]).applyQuaternion(q).add(spots[j - 1]);
        turns[j].setFromAxisAngle(axis, turn(j / nv));
      }
      for (const { g, rest, row } of layers) {
        const position = g.getAttribute('position');
        for (let i = 0; i < position.count; i += 1) {
          const j = row(i);
          p.set(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]).sub(centres[j]).applyQuaternion(turns[j]).add(spots[j]);
          position.setXYZ(i, p.x, p.y, p.z);
        }
        position.needsUpdate = true;
        g.computeVertexNormals();
        g.computeBoundingSphere();
      }
    });
  };
  return { group, foot, tall: foot * 2, set: (a) => open(a) };
}

function mangoRig(material) {
  const profile = curve([[0, -0.47], [0.14, -0.455], [0.3, -0.36], [0.4, -0.15], [0.43, 0.08], [0.38, 0.3], [0.25, 0.44], [0.1, 0.485], [0, 0.47]], 26);
  const lean = (y) => 0.1 * Math.sin((y / 0.48) * 1.3) - 0.09 * Math.max(0, -y / 0.47) ** 2;
  const warp = (p) => { p.x += lean(p.y); p.z *= 0.82; };
  const gold = C('#ffc21a'), deep = C('#ff9a1f'), blush = C('#e9472c'), green = C('#a7c23a');
  const { list, add, put } = pieces();
  put(revolve(profile, (c, phi, v, r, y) => {
    c.copy(gold).lerp(deep, smooth((v - 0.25) / 0.5));
    c.lerp(blush, 0.8 * smooth((Math.sin(phi) * r * 1.6 + y * 1.25 - 0.12) / 0.5));
    c.lerp(green, 0.35 * smooth((0.12 - v) / 0.12));
    c.multiplyScalar(0.9 + 0.13 * v);
  }, { across: 40, warp }));
  add(tube(0.022, 0.03, 0.07, 8), PAINT.stalk, [lean(0.47), 0.5, 0], { edge: false });
  const group = new THREE.Group();
  group.add(solid(list, material));

  // The king's crown: a gold band with five points, a ball on each, and red stones.
  const crown = new THREE.Group();
  const gilt = skin(0.35);
  const c = pieces();
  c.add(tube(0.19, 0.185, 0.1, 28, true), PAINT.gold, [0, 0.05, 0], { shade: [0.85, 1.05] });
  c.add(hoop(0.188, 0.014, 28, 6), PAINT.goldDark, [0, 0.005, 0], { rx: Math.PI / 2 });
  c.add(hoop(0.192, 0.012, 28, 6), PAINT.goldDark, [0, 0.1, 0], { rx: Math.PI / 2 });
  c.add(ball(1, 14, 8), PAINT.velvet, [0, 0.1, 0], { sx: 0.175, sy: 0.08, sz: 0.175 });
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * TAU;
    c.add(cone(0.062, 0.16, 4), PAINT.gold, [Math.sin(a) * 0.185, 0.175, Math.cos(a) * 0.185], { ry: a + Math.PI / 4, shade: [0.9, 1.1] });
    c.add(ball(0.03, 8, 6), PAINT.gold, [Math.sin(a) * 0.185, 0.27, Math.cos(a) * 0.185]);
    const b = a + TAU / 10;
    c.add(ball(0.024, 8, 6), i % 2 ? '#1e9aa8' : PAINT.gem, [Math.sin(b) * 0.196, 0.052, Math.cos(b) * 0.196]);
  }
  crown.add(new THREE.Mesh(join(c.list), gilt));
  const stars = twinkles([[-0.33, 0.16, 0.1, 0.07], [0.34, 0.2, 0.1, 0.06], [0.31, 0.0, 0.14, 0.045], [-0.29, -0.02, 0.16, 0.05]]);
  crown.add(stars.group);
  const sits = V(lean(0.47) - 0.008, 0.43, 0);
  crown.rotation.z = -9 * DEG;
  group.add(crown);

  // The king's cushion: red, with a gold ball at each corner.
  const k = pieces();
  k.add(ball(1, 18, 10), PAINT.velvet, [0, 0, 0], { sx: 0.44, sy: 0.055, sz: 0.34, shade: [0.8, 1.05] });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(ball(0.032, 8, 6), PAINT.gold, [sx * 0.37, 0, sz * 0.25]);
  const cushion = new THREE.Mesh(join(k.list), skin(0.8));
  cushion.position.set(lean(-0.47), -0.47 - 0.02, 0);
  group.add(cushion);

  return {
    group, foot: 0.47, tall: 0.955, extra: [gilt],
    set(a, t, { live }) {
      const on = live ? a : 0;
      // It swoops down beside the name and across onto the mango's head, and bounces there; and it goes as it came.
      const e = clamp01(on / 0.75);
      crown.visible = on > 0.01;
      crown.position.set(sits.x + 0.75 * (1 - smooth((e - 0.15) / 0.85)), sits.y + 0.5 * (1 - smooth(e * 1.6)) + 0.05 * hop((on - 0.75) / 0.25), sits.z);
      crown.scale.setScalar(Math.max(TINY, smooth(on * 5)));
      stars.shine(smooth((on - 0.85) / 0.15), t);
      cushion.visible = on > 0.01;
      cushion.scale.setScalar(Math.max(TINY, pop(on * 1.4)));
      group.position.y += 0.065 * on * group.scale.y;
    },
  };
}

function grapesRig(material) {
  const r = 0.12;
  const spots = [];
  const ring = (y, count, out, turn = 0) => { for (let i = 0; i < count; i += 1) { const a = (i / count) * TAU + turn; spots.push([Math.sin(a) * out, y, Math.cos(a) * out]); } };
  ring(0.32, 6, 0.235); spots.push([0, 0.33, 0]);
  ring(0.15, 7, 0.255, 0.4); spots.push([0, 0.16, 0.06]);
  ring(-0.02, 6, 0.215, 0.2); spots.push([0, -0.01, 0.05]);
  ring(-0.19, 4, 0.15, 0.5); spots.push([0, -0.18, 0.04]);
  ring(-0.34, 3, 0.09, 0.3);
  const last = [0, -0.47, 0];
  const purple = ['#7b3fb5', '#8a4cc4', '#6b339f', '#9558cc'];
  const { list, add } = pieces();
  spots.forEach(([x, y, z], n) => add(ball(r, 14, 10), purple[n % purple.length], [x, y, z], { shade: [0.78, 1.12] }));
  list.push({ geometry: rod(V(0, 0.4, 0), V(0, 0.55, 0), 0.02), color: PAINT.stalk, edge: false });
  const hang = V(0, 0.55, 0);
  // The bunch hangs from here, so it is drawn about this point and swings about it.
  const bunch = solid(list.map((one) => ({ ...one, matrix: new THREE.Matrix4().makeTranslation(-hang.x, -hang.y, -hang.z).multiply(one.matrix ?? new THREE.Matrix4()) })), material);
  bunch.position.copy(hang);
  const loose = solid([{ geometry: ball(r, 14, 10), color: purple[1], shade: [0.78, 1.12] }], material);
  bunch.add(loose);
  const home = V(last[0], last[1], last[2]).sub(hang);

  // The little vine it hangs from: an arch of brown stem with three leaves and a curl.
  const foot = 0.62;
  const stem = new THREE.CatmullRomCurve3([V(-0.48, -foot, 0), V(-0.5, -0.1, 0), V(-0.38, 0.36, 0), V(0, 0.57, 0), V(0.38, 0.36, 0), V(0.5, -0.1, 0), V(0.48, -foot, 0)]);
  const v = pieces();
  v.put(new THREE.TubeGeometry(stem, 44, 0.022, 6), '#8a5a2b');
  // Its leaves look at the child, so they are seen as leaves.
  const vineLeaf = (x, y, turn, long) => v.put(leaf(long, long * 0.36, { droop: 0.05, fold: 0.12 }), undefined,
    new THREE.Matrix4().multiplyMatrices(move(x, y, 0.03, { rz: turn * DEG }), move(0, 0, 0, { rx: Math.PI / 2 })));
  vineLeaf(-0.3, 0.44, 162, 0.3);
  vineLeaf(0.26, 0.46, 12, 0.32);
  vineLeaf(0.5, 0.02, -24, 0.26);
  vineLeaf(-0.5, -0.2, 200, 0.24);
  const curl = new THREE.CatmullRomCurve3(Array.from({ length: 14 }, (_, i) => V(0.47 - 0.035 * Math.sin(i * 1.2) - i * 0.004, -0.36 + i * 0.012, 0.035 * Math.cos(i * 1.2) + 0.03)));
  v.put(new THREE.TubeGeometry(curl, 30, 0.008, 5), '#7fb24a');
  const vine = new THREE.Mesh(join(v.list), material);

  const group = new THREE.Group();
  group.add(vine, bunch);
  const hand = V(0, 0, 0);
  return {
    group, foot, tall: 1.2,
    set(a, t, { live, hero, hand: where }) {
      vine.scale.setScalar(Math.max(TINY, pop(hero * 1.2)));
      vine.visible = hero > 0.02;
      bunch.rotation.z = live ? 5.5 * DEG * Math.sin(t * 2.3) * hero : 0;
      bunch.scale.set(1, 1 + (live ? 0.03 * Math.sin(t * 4.6) * hero : 0), 1);
      loose.position.copy(home);
      loose.scale.setScalar(1);
      if (!live || !where) return;
      // One grape lets go, and lands in the girl's open hand; she eats it; and there is one on the bunch again when it goes home.
      const [from, , undo, undone] = TIMES.act;
      const fly = smooth((t - from - 0.75) / 0.85), back = smooth((t - undo) / (undone - undo));
      if (fly <= 0 || back >= 1) return;
      group.updateMatrixWorld(true);
      bunch.worldToLocal(hand.copy(where));
      const world = group.scale.x;
      hand.y += 0.06 / world;
      const eaten = smooth((t - from - 2.3) / 0.15);
      if (back > 0) { loose.scale.setScalar(Math.max(TINY, pop(back))); return; }
      loose.position.lerpVectors(home, hand, fly);
      loose.position.y += (0.3 * hop(fly) - 0.12 * hop(clamp01((t - from - 0.45) / 0.3)) * (1 - fly)) / world;
      loose.scale.setScalar(Math.max(TINY, mix(1, 0.34, fly) * (1 - eaten)));
    },
  };
}

/** The watermelon lies on its side. A long slice is cut from its top front; it comes out, turns, and shows red with black seeds. */
function watermelonRig(material) {
  const n = 22;
  const profile = Array.from({ length: n + 1 }, (_, i) => [0.5 * Math.pow(Math.sin((Math.PI * i) / n), 0.86), -0.62 * Math.cos((Math.PI * i) / n)]);
  const light = C('#74c24c'), dark = C('#1d6a2e'), rind = C('#eef6cf'), red = C('#f03a3e'), heart = C('#ff5b5b');
  const skinPaint = (c, phi, v) => {
    const stripe = smooth((Math.sin(phi * 9 + 0.7 * Math.sin(v * 15)) - 0.05) / 0.5);
    c.copy(light).lerp(dark, stripe);
    c.multiplyScalar(0.92 + 0.1 * Math.sin(v * Math.PI));
  };
  const fleshPaint = (c, u) => {
    if (u > 0.955) c.copy(dark); else if (u > 0.88) c.copy(rind); else c.copy(red).lerp(heart, 1 - u);
  };
  const lie = move(0, 0, 0, { rz: -90 * DEG });
  // Angles here are round the melon's long axis: 0 looks at the child, and a NEGATIVE angle is above that.
  const low = -20 * DEG, high = -70 * DEG;
  const seeds = (list, phi, side) => {
    for (let i = 0; i < 11; i += 1) {
      const y = -0.44 + i * 0.088, out = widthAt(profile, y) * (i % 2 ? 0.66 : 0.46);
      const spot = V(out * Math.sin(phi), y, out * Math.cos(phi)).add(V(Math.cos(phi), 0, -Math.sin(phi)).multiplyScalar(side * 0.006));
      const m = new THREE.Matrix4().multiplyMatrices(lie, new THREE.Matrix4().compose(spot, new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), phi), V(0.008, 0.02, 0.036)));
      list.push({ geometry: ball(1, 7, 5), color: '#17120f', matrix: m, edge: false });
    }
  };
  const body = pieces(), wedge = pieces();
  body.put(revolve(profile, skinPaint, { from: low, to: high + TAU, across: 46 }), undefined, lie);
  wedge.put(revolve(profile, skinPaint, { from: high, to: low, across: 8 }), undefined, lie);
  for (const [half, sides] of [[body, [[low, -1], [high, 1]]], [wedge, [[low, 1], [high, -1]]]]) {
    for (const [phi, side] of sides) {
      half.put(cutFace(profile, phi, fleshPaint, { across: 12 }), undefined, lie, { edge: false });
      seeds(half.list, phi, side);
    }
  }
  // The dry curl of stalk at one end.
  body.list.push({ geometry: rod(V(0.6, 0, 0), V(0.7, 0.07, 0), 0.02), color: '#8a7a3a', edge: false });
  const group = new THREE.Group();
  const slice = solid(wedge.list, material);
  group.add(solid(body.list, material), slice);
  return {
    group, foot: 0.5, tall: 1, wide: 1.24,
    set(a) {
      // Out of its place, round to hang with its rind down like a smile, and forward to the child, half the size.
      const out = smooth(a * 1.15);
      slice.rotation.x = 160 * DEG * out;
      slice.position.set(0.08 * out, -0.04 * out, 0.74 * out + 0.2 * hop(out));
      slice.scale.setScalar(mix(1, 0.42, out));
    },
  };
}

function pineappleRig(material) {
  const profile = curve([[0, -0.41], [0.2, -0.405], [0.32, -0.31], [0.37, -0.06], [0.355, 0.17], [0.275, 0.345], [0.14, 0.405], [0, 0.41]], 32);
  // Its body is dark, and on it stand rows of gold scales, each a low four-sided point: the lattice a pineapple is known by.
  const core = C('#96560e');
  const { list, put } = pieces();
  put(revolve(profile, (c, phi, v) => c.copy(core).multiplyScalar(0.85 + 0.25 * v), { across: 36 }));
  const around = 10, rows = 9, rise = 0.66 / (rows - 1);
  for (let j = 0; j < rows; j += 1) {
    const y = -0.33 + j * rise;
    const r = widthAt(profile, y), slope = (widthAt(profile, y + 0.01) - widthAt(profile, y - 0.01)) / 0.02;
    const len = Math.hypot(1, slope);
    for (let i = 0; i < around; i += 1) {
      const phi = ((i + (j % 2) * 0.5) / around) * TAU;
      const out = V(Math.sin(phi) / len, -slope / len, Math.cos(phi) / len), across = V(Math.cos(phi), 0, -Math.sin(phi));
      const up = new THREE.Vector3().crossVectors(across, out);
      const m = new THREE.Matrix4().makeBasis(across.multiplyScalar(((TAU * r) / around) * 0.52), out.clone().multiplyScalar(0.07), up.multiplyScalar(rise * 1.04));
      m.setPosition(V(r * Math.sin(phi), y, r * Math.cos(phi)).addScaledVector(out, 0.014));
      put(cone(1, 1, 4), (i + j) % 3 ? '#f5ab18' : '#ee9c10', m, { shade: [0.6, 1.18] });
    }
  }
  const group = new THREE.Group();
  group.add(solid(list, material));

  // The crown: three rings of long pointed leaves.
  const crownStuff = skin(0.6);
  const green = C('#2b9643'), pale = C('#69c45c'), darkG = C('#1c7231');
  const blade = (long, wide, tilt, bend) => sheet(3, 8, (u, v, p) => {
    const side = u * 2 - 1, w = wide * Math.pow(1 - v, 0.7) * (0.55 + 0.45 * Math.min(1, v * 5));
    const lean = tilt + bend * v * 0.5;
    p.set(side * w, long * v * Math.cos(lean), long * v * Math.sin(lean) + Math.abs(side) * w * 0.35);
  }, (u, v, c) => { c.copy(green).lerp(pale, v * 0.75); if (Math.abs(u - 0.5) < 0.2) c.lerp(darkG, 0.4 * (1 - v)); });
  const l = pieces();
  const rings = [[5, 0.47, 0.075, 7, 0.25, 0], [6, 0.41, 0.08, 26, 0.5, 0.5], [7, 0.31, 0.08, 50, 0.9, 0.2]];
  for (const [count, long, wide, tilt, bend, turn] of rings) {
    for (let i = 0; i < count; i += 1) l.put(blade(long, wide, tilt * DEG, bend), undefined, move(0, 0, 0, { ry: ((i + turn) / count) * TAU }), { edge: false });
  }
  l.add(tube(0.11, 0.14, 0.06, 12), '#3c8f3f', [0, 0.02, 0]);
  const crown = new THREE.Mesh(join(l.list), crownStuff);
  crown.position.y = 0.385;
  group.add(crown);
  const stars = twinkles([[-0.38, 0.74, 0.1, 0.075], [0.4, 0.68, 0.1, 0.065], [0.36, 0.42, 0.1, 0.05], [-0.3, 0.5, 0.2, 0.05], [-0.42, 0.3, 0.1, 0.045]]);
  group.add(stars.group);
  const glow = C('#d8ff66');
  return {
    group, foot: 0.41, tall: 1.27, extra: [crownStuff],
    set(a, t, { live }) {
      const on = live ? a : 0;
      // Down for a moment, then up past its height and back: a spring. And it shines.
      const dip = on < 0.3 ? Math.sin((on / 0.3) * Math.PI) * 0.3 : 0;
      const up = 0.13 * pop((on - 0.25) / 0.75);
      crown.scale.set(1 + 0.4 * up, Math.max(0.2, 1 - dip + up), 1 + 0.4 * up);
      crownStuff.emissive.add(glow.clone().multiplyScalar(0.16 * smooth((on - 0.5) / 0.5) * (0.75 + 0.25 * Math.sin(t * 6))));
      stars.shine(smooth((on - 0.6) / 0.4), t);
    },
  };
}

function strawberryRig(material) {
  const profile = curve([[0, -0.5], [0.1, -0.44], [0.25, -0.22], [0.37, 0.05], [0.4, 0.24], [0.33, 0.4], [0.18, 0.47], [0, 0.455]], 26);
  const red = C('#ea202d'), light = C('#ff4b4b'), dark = C('#c4141f');
  const { list, add, put } = pieces();
  put(revolve(profile, (c, phi, v) => {
    c.copy(red).lerp(light, 0.5 * smooth((v - 0.55) / 0.4));
    c.lerp(dark, 0.3 * smooth((0.25 - v) / 0.25));
  }, { across: 40 }));
  // Its seeds: small, yellow, in a spiral all over it.
  const seeds = 74;
  for (let i = 0; i < seeds; i += 1) {
    const y = -0.42 + (0.78 * (i + 0.5)) / seeds, a = i * 2.39996;
    const out = widthAt(profile, y) + 0.002;
    add(ball(1, 6, 4), i % 3 ? '#ffe37a' : '#f6c945', [Math.sin(a) * out, y, Math.cos(a) * out], { ry: a, sx: 0.016, sy: 0.024, sz: 0.012, edge: false });
  }
  // Its green cap: seven leaves lying over its shoulders, and a stalk.
  for (let i = 0; i < 7; i += 1) {
    put(leaf(0.44, 0.115, { droop: 0.45, fold: 0.18, color: '#2f9a3f', tip: '#57b84f', rib: '#237a30' }), undefined, move(0, 0.515, 0, { ry: (i / 7) * TAU + 0.2 }), { edge: false });
  }
  add(ball(1, 10, 6), '#2f9a3f', [0, 0.5, 0], { sx: 0.09, sy: 0.03, sz: 0.09, edge: false });
  list.push({ geometry: rod(V(0, 0.48, 0), V(0.03, 0.6, 0.02), 0.026), color: '#3f8f36', edge: false });
  const group = new THREE.Group();
  group.add(solid(list, material));
  return { group, foot: 0.5, tall: 0.97, set() {} };
}

const RIGS = {
  apple: appleRig, banana: bananaRig, mango: mangoRig, orange: orangeRig, grapes: grapesRig,
  watermelon: watermelonRig, pineapple: pineappleRig, papaya: papayaRig, pomegranate: pomegranateRig, strawberry: strawberryRig,
};

/* ----------------------------------------------------------------- the girl */

/**
 * The girl: a wooden doll of a child, a metre high, in a teal frock, with
 * two bunches of hair in pink bobbles. Her arms turn at the shoulder and her
 * head on her neck; she can smile, laugh, say "oh!" and shut her eyes with
 * pleasure. `pose(p, t)` stands her as `childPose` says.
 */
function childRig() {
  const matt = skin(0.85);
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);

  const b = pieces();
  for (const side of [-1, 1]) {
    b.add(ball(1, 12, 8), PAINT.shoe, [side * 0.072, 0.036, 0.028], { sx: 0.056, sy: 0.036, sz: 0.088 });
    b.add(tube(0.036, 0.036, 0.2, 10), PAINT.skin, [side * 0.072, 0.15, 0]);
    b.add(tube(0.04, 0.04, 0.045, 10), '#fffaf0', [side * 0.072, 0.085, 0]);
  }
  const frock = curve([[0, 0.21], [0.19, 0.2], [0.25, 0.215], [0.236, 0.27], [0.165, 0.46], [0.125, 0.6], [0.105, 0.655], [0, 0.66]], 18);
  const teal = C(PAINT.dress), hem = C(PAINT.hem);
  b.put(revolve(frock, (c, phi, v, r, y) => { c.copy(y < 0.262 ? hem : teal); c.multiplyScalar(0.9 + 0.14 * v); }, { across: 28 }));
  b.add(hoop(0.082, 0.02, 20, 6), PAINT.collar, [0, 0.652, 0], { rx: Math.PI / 2 });
  b.add(tube(0.05, 0.055, 0.06, 10), PAINT.skin, [0, 0.685, 0]);
  for (const [x, y] of [[-0.07, 0.4], [0.06, 0.34], [0, 0.5], [0.1, 0.47], [-0.1, 0.5]]) {
    const out = widthAt(frock, y);
    b.add(ball(0.017, 8, 6), PAINT.collar, [x, y, Math.sqrt(Math.max(0, out * out - x * x)) + 0.002], { sz: 0.4 });
  }
  body.add(new THREE.Mesh(join(b.list), matt));

  /** An arm hanging from its shoulder: a puff of sleeve, the arm, the hand. */
  const arm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.128, 0.615, 0);
    const a = pieces();
    a.add(ball(0.058, 10, 8), PAINT.dress, [0, -0.01, 0]);
    a.add(tube(0.03, 0.033, 0.25, 8), PAINT.skin, [0, -0.15, 0]);
    a.add(ball(0.045, 10, 8), PAINT.skin, [0, -0.3, 0]);
    pivot.add(new THREE.Mesh(join(a.list), matt));
    const hand = new THREE.Object3D();
    hand.position.set(0, -0.3, 0);
    pivot.add(hand);
    body.add(pivot);
    return { pivot, hand };
  };
  const near = arm(1), away = arm(-1); // `near` is the arm on the fruit's side

  const head = new THREE.Group();
  head.position.set(0, 0.69, 0);
  body.add(head);
  const R = 0.175, up = 0.165;
  const h = pieces();
  h.add(ball(R, 24, 18), PAINT.skin, [0, up, 0], { shade: [0.92, 1.04] });
  h.add(ball(R + 0.01, 18, 14), PAINT.hair, [0, up + 0.012, -0.032]);
  h.add(new THREE.SphereGeometry(R + 0.009, 20, 8, 0, TAU, 0, Math.PI * 0.42), PAINT.hair, [0, up + 0.004, 0.002], { rx: -0.3 });
  for (const [x, y, wide] of [[-0.075, 0.118, 0.07], [0, 0.132, 0.075], [0.075, 0.118, 0.07]]) h.add(ball(1, 10, 8), PAINT.hair, [x, up + y, 0.112], { sx: wide, sy: 0.04, sz: 0.055, rz: -x * 3 });
  for (const side of [-1, 1]) {
    h.add(ball(0.068, 12, 10), PAINT.hair, [side * 0.222, up + 0.075, -0.02]);
    h.add(ball(0.03, 10, 8), PAINT.ribbon, [side * 0.168, up + 0.1, 0.0]);
    h.add(ball(1, 8, 6), PAINT.cheek, [side * 0.102, up - 0.04, 0.133], { sx: 0.032, sy: 0.024, sz: 0.012 });
    h.add(hoop(0.03, 0.0055, 8, 5, Math.PI * 0.6), PAINT.hair, [side * 0.064, up + 0.052, 0.158], { rz: Math.PI * 0.2 });
  }
  h.add(ball(0.013, 8, 6), PAINT.skinDark, [0, up - 0.012, R + 0.001]);
  head.add(new THREE.Mesh(join(h.list), matt));

  /** A small flat-coloured part of her face, on its own so that it can be shown and hidden. */
  const part = (list, parent = head) => {
    const mesh = quiet(new THREE.Mesh(join(list), matt));
    parent.add(mesh);
    return mesh;
  };
  const eyesOpen = new THREE.Group();
  head.add(eyesOpen);
  const eyes = pieces(), shut = pieces();
  for (const side of [-1, 1]) {
    eyes.add(ball(1, 10, 8), PAINT.eye, [side * 0.064, up + 0.012, 0.157], { sx: 0.023, sy: 0.031, sz: 0.012 });
    eyes.add(ball(0.0085, 6, 5), '#ffffff', [side * 0.064 + 0.008, up + 0.024, 0.168]);
    shut.add(hoop(0.024, 0.0065, 10, 5, Math.PI), PAINT.eye, [side * 0.064, up + 0.004, 0.162]);
  }
  part(eyes.list, eyesOpen);
  const eyesShut = part(shut.list);
  const smile = part([{ geometry: hoop(0.058, 0.0115, 14, 6, Math.PI * 0.7), color: PAINT.lip, matrix: move(0, up - 0.026, 0.158, { rz: Math.PI * 1.15, rx: 0.22 }) }]);
  const laugh = pieces();
  laugh.add(new THREE.CircleGeometry(0.046, 16, Math.PI, Math.PI), PAINT.mouth, [0, up - 0.045, 0.164], { rx: 0.22 });
  laugh.add(new THREE.CircleGeometry(0.026, 12, Math.PI, Math.PI), PAINT.tongue, [0, up - 0.062, 0.168], { rx: 0.22 });
  const open = part(laugh.list);
  const oh = part([{ geometry: new THREE.CircleGeometry(0.021, 14), color: PAINT.mouth, matrix: move(0, up - 0.066, 0.158, { rx: 0.3, sy: 1.2 }) }]);

  const pose = (p, t) => {
    body.position.y = p.hop;
    body.rotation.set(p.bow * DEG, 0, -p.lean * DEG);
    near.pivot.rotation.set(p.near[0] * DEG, 0, p.near[1] * DEG);
    away.pivot.rotation.set(p.away[0] * DEG, 0, p.away[1] * DEG);
    head.rotation.set(p.nod * DEG, p.look * DEG, p.tilt * DEG);
    // She blinks now and then.
    const blink = (t % 3.3) < 0.12 && p.eyes === 'open';
    eyesOpen.visible = p.eyes === 'open';
    eyesOpen.scale.y = blink ? 0.12 : 1;
    eyesOpen.position.y = blink ? (up + 0.012) * 0.88 : 0;
    eyesShut.visible = p.eyes === 'shut';
    smile.visible = p.mouth === 'smile';
    open.visible = p.mouth === 'laugh';
    oh.visible = p.mouth === 'oh';
  };
  return { group, pose, hand: near.hand };
}

/** The ways she can hold her arms: [forward and back, out to the side] for the arm on the fruit's side and for the other, in degrees. */
const HOLD = {
  rest: () => ({ near: [0, 8], away: [0, -8] }),
  clap: (t) => { const c = 0.5 + 0.5 * Math.sin(t * 15); return { near: [-62, -4 - 19 * c], away: [-62, 4 + 19 * c] }; },
  reach: () => ({ near: [-30, 76], away: [0, -10] }),
  wide: () => ({ near: [-8, 126], away: [-8, -126] }),
  small: () => ({ near: [-70, -17], away: [-70, 17] }),
  point: () => ({ near: [-14, 138], away: [0, -10] }),
  bow: () => ({ near: [14, 5], away: [14, -5], bow: 22 }),
  smell: () => ({ near: [-24, 32], away: [0, -8], lean: 13 }),
  cup: () => ({ near: [-70, 50], away: [0, -8] }),
  eat: () => ({ near: [-128, -14], away: [0, -8] }),
  wave: (t) => ({ near: [0, 8], away: [-24, -146 + 13 * Math.sin(t * 9)] }),
  cheer: (t) => ({ near: [-24, 138 + 9 * Math.sin(t * 11)], away: [-24, -138 - 9 * Math.sin(t * 11)] }),
};

/** What she does for each fruit while its sentence is seen. */
const DOES = {
  apple: 'clap', banana: 'reach', mango: 'bow', orange: 'clap', grapes: 'cup',
  watermelon: 'wide', pineapple: 'point', papaya: 'smell', pomegranate: 'clap', strawberry: 'small',
};

/** How the girl stands on step `step` at `t` seconds: a plain sum of the two. */
function childPose(step, t) {
  const p = { near: [0, 8], away: [0, -8], bow: 0, lean: 0, hop: 0, look: 0, nod: 0, tilt: 0, eyes: 'open', mouth: 'smile' };
  const hold = (name, w) => {
    if (w <= 0) return;
    const to = HOLD[name](t);
    for (const arm of ['near', 'away']) { p[arm][0] = mix(p[arm][0], to[arm][0], w); p[arm][1] = mix(p[arm][1], to[arm][1], w); }
    p.bow = mix(p.bow, to.bow ?? 0, w);
    p.lean = mix(p.lean, to.lean ?? 0, w);
  };
  const last = FRUITS.length + 1;
  const fruit = FRUITS[step - 2];

  if (step <= 1) {
    // "Hello kids!": she waves; "...the names of fruits": she shows her basket.
    const waving = during(t, 0.3, 3, 0.35), showing = during(t, 3.2, 6.4, 0.4);
    hold('wave', waving);
    hold('reach', showing);
    // As she waves her face is turned to the child who watches; then to her basket.
    p.look = mix(-4, 14, showing);
    p.tilt = 5 * waving * Math.sin(t * 4.5);
    p.hop = 0.05 * hop((t - 0.35) / 0.4);
    if (waving > 0.5) p.mouth = 'laugh';
    return p;
  }
  if (!fruit) return p;

  const strawberry = step === last;
  const [, , undo] = TIMES.act;
  const end = strawberry ? LAST.home[0] : TIMES.home[0];
  // "Oh!" as it jumps out and grows.
  p.look = 16 * smooth((t - 0.15) / 0.5);
  p.hop = 0.06 * hop((t - 0.8) / 0.4);
  if (t > 0.55 && t < 1.75) p.mouth = 'oh';

  const does = DOES[fruit.id];
  if (strawberry) {
    hold('small', during(t, LAST.melon.comes[0] + 0.3, LAST.melon.goes[0] + 0.4, 0.4));
    const big = during(t, LAST.grow[1] + 0.1, end - 0.2, 0.35);
    hold('clap', big);
    if (big > 0.5) p.mouth = 'laugh';
    if (t > LAST.grow[0] && t < LAST.grow[1] + 0.3) p.mouth = 'oh';
    p.hop += 0.06 * hop((t - LAST.grow[1]) / 0.4);
  } else if (does === 'cup') {
    // She holds out her hand, the grape lands in it, and she eats it.
    const [from] = TIMES.act;
    const eating = during(t, from + 2.1, from + 3.2, 0.3);
    hold('cup', during(t, from + 0.2, from + 3.2, 0.4));
    hold('eat', eating);
    if (eating > 0.6 || (t > from + 2.6 && t < undo + 0.4)) { p.eyes = 'shut'; p.mouth = t > from + 2.7 ? 'smile' : 'oh'; }
    p.tilt = t > from + 2.7 && t < undo + 0.3 ? 4 * Math.sin(t * 12) : 0;
  } else {
    const w = during(t, TIMES.act[0] + 0.1, undo + 0.2, 0.4);
    hold(does, w);
    if (w > 0.5 && (does === 'clap' || does === 'reach' || does === 'wide' || does === 'point')) p.mouth = 'laugh';
    if (w > 0.5 && does === 'smell') { p.eyes = 'shut'; }
    if (does === 'point') p.nod = -10 * w;
    if (does === 'bow') { p.nod = 10 * w; if (w > 0.5) p.eyes = 'shut'; }
    if (does === 'wide') p.hop += 0.05 * hop((t - 1.0) / 0.35);
  }
  // It goes home: her eyes go with it, and she is glad.
  const after = smooth((t - end) / 0.5);
  p.look = mix(p.look, 26, after);
  p.hop += 0.05 * hop((t - end - 1.0) / 0.4);
  if (t > end + 0.9 && t < end + 1.9) p.mouth = 'laugh';

  if (strawberry) {
    // The last picture: the basket is full of colour, and she cheers.
    const cheer = smooth((t - LAST.basket[0] - 0.5) / 0.5);
    hold('cheer', cheer);
    p.look = mix(p.look, -6, cheer);
    if (cheer > 0.5) p.mouth = 'laugh';
    for (const at of [LAST.hops.from, LAST.hops.from + 0.75, LAST.hops.from + LAST.hops.again, LAST.hops.from + LAST.hops.again + 0.75]) p.hop += 0.09 * hop((t - at) / 0.5);
  }
  return p;
}

/* -------------------------------------------------------------- where it is */

/** Where fruit `i` is on step `step` at `t` seconds, how big, and how far through its own doing: a plain sum. */
function fruitAt(i, step, t, basket, rig) {
  const fruit = FRUITS[i], own = i + 2, last = FRUITS.length + 1;
  const slot = slotAt(i, basket);
  const out = { x: slot.x, y: slot.y, z: slot.z, size: fruit.mini * basket.size, yaw: 0, roll: 0, tip: 0, squash: 0, a: 0, pale: 0, hero: 0, live: false };
  // Waiting to be named: pale. (At "Hello kids!" all ten are in colour; they go pale as the first is named.)
  if (step > 1 && step < own) out.pale = step === 2 ? smooth((t - 0.15) / 0.6) : 1;

  if (step === own) {
    const strawberry = step === last;
    const home = strawberry ? LAST.home : TIMES.home;
    const r = smooth((t - TIMES.rise[0]) / (TIMES.rise[1] - TIMES.rise[0]));
    const u = smooth((t - home[0]) / (home[1] - home[0]));
    const k = r * (1 - u);
    const spot = { x: HERO.x, y: HERO.foot + rig.foot * fruit.size, z: HERO.z, size: fruit.size };
    if (strawberry) {
      // Small first, alone on the stand, and the watermelon comes behind it at "small"; then it grows where every fruit stands.
      const g = smooth((t - LAST.grow[0]) / (LAST.grow[1] - LAST.grow[0]));
      const small = LAST.small.high / rig.tall;
      spot.size = mix(small, fruit.size, g);
      spot.x = mix(LAST.small.x, HERO.x, g);
      spot.z = mix(LAST.small.z, HERO.z, g);
      spot.y = HERO.foot + rig.foot * spot.size;
    }
    out.live = true;
    out.hero = k;
    out.x = mix(slot.x, spot.x, k);
    out.y = mix(slot.y, spot.y, k) + 0.3 * (hop(r) + hop(u));
    out.z = mix(slot.z, spot.z, k);
    out.size = mix(out.size, spot.size, k);
    out.squash = 0.07 * hop((t - TIMES.rise[1] + 0.06) / 0.34);
    out.yaw = 9 * DEG * Math.sin(Math.max(0, t - TIMES.rise[1]) * 1.15) * k;
    const [a0, a1, a2, a3] = TIMES.act;
    const late = fruit.act === 'open' || fruit.act === 'slice' || fruit.act === 'peel' ? TIMES.whole : 0;
    out.a = strawberry ? 0 : smooth((t - a0 - late) / (a1 - a0)) * (1 - smooth((t - a2) / (a3 - a2)));
    if (fruit.act === 'slice') {
      // The watermelon ROLLS in, lands heavily, and swells as the voice says "big".
      out.tip = -TAU * (1 - r) - TAU * u;
      out.squash *= 1.6;
      out.size *= 1 + 0.04 * during(t, a0, a0 + 1.3, 0.45);
      out.yaw *= 0.5;
    }
    if (fruit.act === 'open' || fruit.act === 'roll') out.yaw *= 1 - 0.6 * out.a;
    return out;
  }

  // The watermelon comes back on the strawberry's step, to be BIG behind it.
  if (step === last && fruit.act === 'slice') {
    const [c0, c1] = LAST.melon.comes, [g0, g1] = LAST.melon.goes;
    const w = smooth((t - c0) / (c1 - c0)) * (1 - smooth((t - g0) / (g1 - g0)));
    out.x = mix(slot.x, LAST.melon.x, w);
    out.y = mix(slot.y, TABLE.top + rig.foot * fruit.size, w) + 0.3 * hop(w);
    out.z = mix(slot.z, LAST.melon.z, w);
    out.size = mix(out.size, fruit.size, w);
    out.tip = -TAU * (1 - w);
    out.hero = w;
  }

  // The king is crowned: every other fruit bows to the mango.
  if (FRUITS[step - 2]?.act === 'crown') out.roll = 26 * DEG * during(t, TIMES.act[0] + 0.5, TIMES.act[2], 0.45);

  // The last picture: they hop in their places, one after another, twice.
  if (step === last) {
    for (const again of [0, LAST.hops.again]) {
      const k = hop((t - LAST.hops.from - again - i * LAST.hops.gap) / 0.42);
      out.y += 0.1 * basket.size * k;
      out.size *= 1 + 0.1 * k;
    }
  }
  return out;
}

const WASH = C('#f8e2b2');

AFRAME.registerComponent('phaltokri', {
  init() {
    const root = new THREE.Group();
    this.root = root;
    const matt = skin(0.88);

    root.add(new THREE.Mesh(tableGeometry(), matt));

    // The round card: pale, and over it the colour that spreads from its middle.
    const foot = 0.012 - ROUND.y;
    this.card = quiet(new THREE.Mesh(roundGeometry(ROUND.r, foot), new THREE.MeshBasicMaterial({ color: ROUND.pale, toneMapped: false })));
    this.card.position.set(ROUND.x, ROUND.y, ROUND.z);
    this.fill = quiet(new THREE.Mesh(roundGeometry(ROUND.r, foot), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })));
    this.fill.position.set(ROUND.x, ROUND.y, ROUND.z + 0.006);
    root.add(this.card, this.fill);

    this.basket = new THREE.Group();
    this.basket.add(new THREE.Mesh(basketGeometry(), matt));
    this.basket.rotation.x = -BASKET.lean * DEG;
    root.add(this.basket);

    this.child = childRig();
    this.child.group.position.set(CHILD.x, TABLE.top, CHILD.z);
    this.child.group.rotation.y = CHILD.yaw * DEG;
    root.add(this.child.group);

    this.rigs = FRUITS.map((fruit) => {
      const material = skin(0.46);
      const rig = RIGS[fruit.id](material);
      rig.materials = [material, ...(rig.extra ?? [])];
      root.add(rig.group);
      return rig;
    });

    this.handAt = new THREE.Vector3();
    this.el.setObject3D('phaltokri', root);
    this.tick();
  },

  tick() {
    if (!this.root) return;
    const step = stepNumber(), t = stepSeconds();
    const last = FRUITS.length + 1;

    const basket = basketAt(step, t);
    this.basket.position.set(basket.x, basket.y, basket.z);
    this.basket.scale.setScalar(basket.size);

    // The round fills with the colour of the fruit that is named, when the voice comes to its second sentence.
    const fruit = FRUITS[step - 2];
    let full = 0;
    if (fruit) {
      const [a, b, c, d] = step === last ? LAST.colour : TIMES.colour;
      full = smooth((t - a) / (b - a)) * (1 - smooth((t - c) / (d - c)));
      this.fill.material.color.set(fruit.round);
    }
    this.fill.visible = full > 0.002;
    this.fill.scale.setScalar(Math.max(TINY, full));

    this.child.pose(childPose(step, t), t);
    this.child.group.updateMatrixWorld(true);
    const hand = this.child.hand.getWorldPosition(this.handAt);

    this.rigs.forEach((rig, i) => {
      const s = fruitAt(i, step, t, basket, rig);
      rig.group.position.set(s.x, s.y, s.z);
      rig.group.rotation.set(s.tip, s.yaw, s.roll);
      rig.group.scale.set(s.size * (1 + s.squash), s.size * (1 - s.squash), s.size * (1 + s.squash));
      for (const material of rig.materials) {
        material.color.setScalar(1 - 0.72 * s.pale);
        material.emissive.copy(WASH).multiplyScalar(0.8 * s.pale);
      }
      rig.set(s.a, t, { live: s.live, hero: s.hero, hand });
    });
  },

  remove() {
    this.el.removeObject3D('phaltokri');
    this.root?.traverse((one) => { one.geometry?.dispose(); });
    this.root = null;
  },
});

