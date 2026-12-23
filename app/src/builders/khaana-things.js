/**
 * The things of the "top, middle, bottom" lesson (khaanaplay.js), all in one
 * soft toy style: the ginger cat, the shoe rack of three shelves, a pair of
 * chappals, a pair of shoes, and the little sailing boats that carry the
 * numbers.
 *
 * The cat is made the way the cat of "Who says what" is, of smooth clay
 * (khaana-clay.js); so is the upper of a shoe.
 *
 * Registers nothing.
 */

import { drawLine, eyeStuff, eyes, giveEyes, giveMouth, inkOf, openMouth, orb, piece, roll, sculpt, stand, toyStuff } from './khaana-clay.js';
import { mergeParts, place } from './terrain.js';

const FORWARD = [0, 0, -1], DOWN = [0, -1, 0];
const HALF = Math.PI / 2;

/* ------------------------------------------------------------- shapes -- */

const part = (geometry, x, y, z, color, turn, shade) => ({ geometry, matrix: place(x, y, z, turn ?? {}), color, shade });
/** A flat board with round corners, `d` thick, its middle at 0, its edge a little rounded. */
export function rounded(w, h, r, d, soft = 0.012) {
  const s = new THREE.Shape(), x = w / 2 - soft, y = h / 2 - soft;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -HALF, 0);
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, HALF);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, HALF, Math.PI);
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return thick(s, d, soft);
}
function thick(shape, d, soft = 0.012, curve = 6) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, d - soft * 2), bevelEnabled: soft > 0, bevelThickness: soft, bevelSize: soft, bevelSegments: 2, curveSegments: curve });
  g.translate(0, 0, -d / 2 + soft);
  return g;
}
export const stuff = (extra = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0, side: THREE.DoubleSide, ...extra });
let common = null;
export function made(parts, { material = (common ??= stuff()), cast = true, take = false } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.userData.castShadow = cast; mesh.userData.receiveShadow = take;
  return mesh;
}

/* ------------------------------------------------------------ the cat -- */

const nose = (pet, p, r, color) => {
  const { at } = pet.touch(p, FORWARD);
  pet.fasten('head', piece([
    orb(at.x, at.y, at.z, r[0], r[1], r[2], color, {}, [0.9, 1.08], 14),
    orb(at.x - r[0] * 0.3, at.y + r[1] * 0.5, at.z + r[2] * 0.7, r[0] * 0.24, r[1] * 0.2, r[2] * 0.2, '#ffffff', {}, [1, 1], 8),
  ], eyeStuff(), false));
};

/** Her smile: two small curves under the nose. */
const twoCurves = (w, y, up) => [[w, y + up, 0.8], [w * 0.7, y + up * 0.15, 0.8], [w * 0.35, y, 0.8], [0, y + up * 0.8, 0.8], [-w * 0.35, y, 0.8], [-w * 0.7, y + up * 0.15, 0.8], [-w, y + up, 0.8]];

/** The bones and the clay of an animal that sits up like a cat: a round body, haunches, two straight front legs. */
function sitting({ coat, foot, chest = coat }) {
  return {
    bones: { body: [null, [0, 0.1, -0.02]], head: ['body', [0, 0.53, 0.04]], legL: ['body', [0.08, 0.38, 0.12]], legR: ['body', [-0.08, 0.38, 0.12]] },
    lumps: [
      { bone: 'body', o: [0, 0.235, -0.03], r: [0.205, 0.225, 0.2], c: coat },
      { bone: 'body', a: [0, 0.3, 0.0], b: [0, 0.52, 0.03], r0: 0.165, r1: 0.13, c: chest },
      { m: true, bone: 'body', o: [0.15, 0.125, 0.05], r: [0.105, 0.125, 0.165], c: coat, k: 0.05 },
      { m: true, bone: 'body', o: [0.185, 0.045, 0.19], r: [0.068, 0.046, 0.095], c: foot, k: 0.03 },
      { m: true, bone: 'leg*', a: [0.075, 0.37, 0.12], b: [0.075, 0.07, 0.2], r0: 0.066, r1: 0.054, c: coat, k: 0.04 },
      { m: true, bone: 'leg*', o: [0.075, 0.046, 0.225], r: [0.062, 0.047, 0.078], c: foot, k: 0.03 },
    ],
  };
}
/** A tail through some points, one bone for each stretch of it. */
function tail(points, radii, colours) {
  const bones = {}, lumps = [];
  for (let i = 0; i + 1 < points.length; i += 1) {
    bones[`tail${i + 1}`] = [i ? `tail${i}` : 'body', points[i]];
    lumps.push({ bone: `tail${i + 1}`, a: points[i], b: points[i + 1], r0: radii[i], r1: radii[i + 1], c: colours[i] ?? colours[0], k: 0.03 });
  }
  return { bones, lumps };
}
export function makeCat() {
  const coat = '#f07c12', stripe = '#c9500c', white = '#fff6e8';
  const set = sitting({ coat, foot: white });
  const end = tail([[0.1, 0.1, -0.16], [0.27, 0.07, -0.14], [0.375, 0.14, -0.06], [0.385, 0.27, -0.02], [0.35, 0.37, -0.03]], [0.05, 0.05, 0.05, 0.052, 0.05], [coat, coat, coat, white]);
  const pet = sculpt({
    name: 'cat', melt: 0.06, cell: 0.029,
    bones: { ...set.bones, ...end.bones },
    lumps: [
      ...set.lumps, ...end.lumps,
      { bone: 'head', o: [0, 0.71, 0.05], r: [0.245, 0.205, 0.2], c: coat },
      { m: true, bone: 'head', o: [0.12, 0.645, 0.13], r: [0.1, 0.085, 0.09], c: coat, k: 0.05 },
      { m: true, bone: 'head', o: [0.043, 0.638, 0.232], r: [0.062, 0.048, 0.044], c: white, k: 0.03 },
      { m: true, bone: 'head', a: [0.145, 0.85, 0.04], b: [0.2, 0.985, 0.03], r0: 0.078, r1: 0.018, c: coat, k: 0.04 },
    ],
    paints: [
      { o: [0, 0.4, 0.2], r: [0.095, 0.13, 0.12], c: white, soft: 0.08 },
      { o: [0.05, 0.63, 0.26], r: [0.105, 0.062, 0.1], c: white, soft: 0.08 },
      { o: [0.172, 0.893, 0.1], r: [0.036, 0.062, 0.06], c: '#ffb3ad', soft: 0.12 },
      { o: [0.165, 0.655, 0.2], r: [0.045, 0.03, 0.08], c: '#ffb07a', soft: 0.5 },
    ],
    pattern: { code: `
      // Three bars on her brow, two on each cheek, bands down her sides and round her tail.
      float bars = step(.0, rest.z) * smoothstep(.79, .83, rest.y) * smoothstep(.019, .011, min(abs(rest.x), side.x < .03 ? 9. : abs(side.x - .06) + .1 * max(0., .85 - rest.y)));
      float cheeks = smoothstep(.185, .205, side.x) * step(.58, rest.y) * step(rest.y, .8) * smoothstep(.25, .5, sin(rest.y * 82. + 1.2)) * step(-.03, rest.z) * step(.5, rest.y);
      float flank = smoothstep(.1, .15, side.x) * step(rest.y, .5) * step(.14, rest.y) * step(rest.z, .1) * step(side.x, .262) * smoothstep(.3, .55, sin(rest.y * 58.));
      float ring = step(.27, rest.x) * step(rest.y, .34) * smoothstep(.2, .45, sin(rest.y * 62. + rest.x * 26.)) * step(rest.z, .03);
      coat = mix(coat, ${inkOf(stripe)}, clamp(max(max(bars, cheeks), max(flank, ring)), 0., 1.));` },
  });
  giveEyes(pet, 'head', [0.1, 0.735, 0.6], FORWARD, 0.057, { iris: '#3d7a35', white: 0.88 });
  nose(pet, [0, 0.672, 0.8], [0.026, 0.018, 0.016], '#e8637a');
  giveMouth(pet, 'head', twoCurves(0.066, 0.618, 0.024), FORWARD, 0.0065, { open: [0.058, 0.062, 0.04], drop: 0.6 });
  // Her whiskers, all six in one piece.
  pet.fasten('head', piece([1, -1].flatMap((s) => [-1, 0, 1].flatMap((k) => roll([[s * 0.115, 0.632 + k * 0.016, 0.235], [s * 0.2, 0.632 + k * 0.03, 0.235], [s * 0.28, 0.625 + k * 0.05, 0.21]], 0.0036, 0.002, '#fffdf6', [1, 1], 5))), toyStuff(), false));
  return pet;
}

/**
 * One moment of the cat. `open`: her mouth. `squash`: 1 is crouched low to
 * jump, -1 is stretched long in the air. `leap`: her front paws reach out.
 * `wag`: her tail goes quickly. `turn`, `nod`: her head, to her own left and down.
 */
export function poseCat(pet, T, { open = 0, squash = 0, leap = 0, wag = 0, turn = 0, nod = 0, glad = false } = {}) {
  stand(pet);
  const b = pet.bones, breath = Math.sin(T * 2.1);
  const tall = 1 - 0.2 * squash + 0.01 * breath, wide = 1 + 0.11 * squash;
  b.body.scale.set(wide, tall, wide);
  b.body.rotation.x = 0.28 * leap;
  eyes(pet, !glad && (T + 1) % 4.3 > 0.14);
  openMouth(pet, open);
  b.head.rotation.set(nod - 0.25 * leap - 0.06 * open, turn, 0.05 * Math.sin(T * 1.1) + 0.1 * wag * Math.sin(T * 5));
  for (const s of ['L', 'R']) b[`leg${s}`].rotation.x = -1.25 * leap;
  for (let i = 1; b[`tail${i}`]; i += 1) b[`tail${i}`].rotation.y = 0.11 * Math.sin(T * 2.4 - i * 0.6) + 0.15 * wag * Math.sin(T * 8 - i * 0.5);
}

/* ----------------------------------------------------------- the rack -- */

/** The rack, from its own foot: how wide, how deep, how high the top of each shelf is. */
export const RACK = { wide: 1.6, deep: 0.56, thick: 0.075, bottom: 0.17, middle: 0.87, top: 1.55 };

/**
 * Three shelves between four round posts. Each shelf's board is painted in
 * the colour its word is written in. `light(level, k)` lights one: its
 * board, and the pale panel behind what stands on it.
 */
export function makeRack(inks) {
  const g = new THREE.Group(), wood = '#d9994f', { wide: W, deep: D, thick: H } = RACK, posts = [], parts = {};
  for (const s of [-1, 1]) for (const f of [-1, 1]) {
    posts.push(part(new THREE.CylinderGeometry(0.042, 0.046, RACK.top + 0.02, 14), s * (W / 2 + 0.012), RACK.top / 2 + 0.01, f * (D / 2 - 0.03), wood));
    posts.push(part(new THREE.SphereGeometry(0.062, 14, 9), s * (W / 2 + 0.012), RACK.top + 0.045, f * (D / 2 - 0.03), '#c07f38'));
  }
  g.add(made(posts, { take: true }));
  for (const level of ['top', 'middle', 'bottom']) {
    const board = new THREE.Mesh(rounded(W, D, 0.05, H, 0.016), new THREE.MeshStandardMaterial({ color: inks[level], roughness: 0.65, emissive: inks[level], emissiveIntensity: 0.08 }));
    board.rotation.x = HALF; board.position.y = RACK[level] - H / 2;
    board.userData.castShadow = true; board.userData.receiveShadow = true;
    g.add(board);
    parts[level] = { board: board.material };
    if (level === 'top') continue;
    const high = (level === 'middle' ? RACK.top : RACK.middle) - H - RACK[level];
    const back = new THREE.Mesh(new THREE.PlaneGeometry(W, high), new THREE.MeshBasicMaterial({ color: '#fdf3dc', side: THREE.DoubleSide, toneMapped: false, fog: false }));
    back.position.set(0, RACK[level] + high / 2, -D / 2 + 0.012);
    back.userData.castShadow = false; back.userData.receiveShadow = false;
    g.add(back);
    parts[level].back = back.material;
  }
  const pale = new THREE.Color('#fdf3dc'), warm = new THREE.Color('#ffd84d');
  return {
    group: g,
    light(level, k) {
      parts[level].board.emissiveIntensity = 0.08 + 0.5 * k;
      parts[level].back?.color.copy(pale).lerp(warm, k);
    },
  };
}

/* ------------------------------------------------ chappals and shoes -- */

/** The outline of the sole of one foot, its heel at y = 0 and its toe at y = 1; `s` is 1 for the picture's right one. */
function sole(s, grow = 0) {
  const p = [[0, 0], [0.13, 0.03], [0.175, 0.16], [0.155, 0.38], [0.19, 0.62], [0.215, 0.78], [0.165, 0.93], [0.03, 1.0], [-0.1, 0.96], [-0.175, 0.82], [-0.18, 0.64], [-0.13, 0.42], [-0.155, 0.17], [-0.12, 0.03]];
  const at = p.map(([x, y]) => new THREE.Vector2(s * x * (1 + grow * 2.4), 0.5 + (y - 0.5) * (1 + grow)));
  if (s < 0) at.reverse();
  const shape = new THREE.Shape();
  const line = new THREE.SplineCurve([...at, at[0]]).getPoints(36);
  shape.setFromPoints(line);
  return shape;
}

/**
 * A pair of rubber chappals as every home has them: a white bed, a blue
 * sole, and the blue strap that comes up between the toes and goes to both
 * sides. They stand on their heels at y = 0 and lean back, so that the
 * child looks at them from above, as one looks at chappals on the floor.
 */
export function makeChappals() {
  const g = new THREE.Group(), LONG = 0.7, LEAN = -0.66, BLUE = '#2456c8';
  for (const s of [-1, 1]) {
    const one = new THREE.Group();
    const line = (to) => roll([[s * -0.055, 0.735, 0.045], [s * -0.05, 0.715, 0.13], [(to[0] + s * -0.05) * 0.56, 0.6, 0.165], [to[0] * 0.97, 0.44, 0.125], to], 0.034, 0.028, BLUE, [0.9, 1.1], 8);
    one.add(made([
      part(thick(sole(s, 0.03), 0.075, 0.014), 0, 0, 0, BLUE),
      part(thick(sole(s, -0.05), 0.03, 0.01), 0, 0, 0.042, '#fffdf4', {}, [1, 1]),
      ...line([0.165, 0.34, 0.03]), ...line([-0.15, 0.34, 0.03]),
      part(new THREE.SphereGeometry(0.04, 10, 7), s * -0.052, 0.715, 0.135, '#ffd23f'),
    ]));
    one.scale.setScalar(LONG);
    one.rotation.set(LEAN, 0, -s * 0.07);
    one.position.set(s * 0.2, 0.02, 0.14);
    g.add(one);
  }
  return g;
}

/** A shoe never bends: all that is fastened to it becomes one mesh, so that it costs one draw and not eight. */
function joined(pet) {
  pet.root.updateMatrixWorld(true);
  const all = [];
  pet.root.traverse((o) => { if (o.isMesh && o !== pet.skin) all.push(o); });
  const out = new THREE.BufferGeometry();
  for (const o of all) o.geometry.applyMatrix4(o.matrixWorld);
  for (const key of ['position', 'normal', 'color']) {
    const list = all.map((o) => o.geometry.attributes[key].array), whole = new Float32Array(list.reduce((n, a) => n + a.length, 0));
    list.reduce((at, a) => { whole.set(a, at); return at + a.length; }, 0);
    out.setAttribute(key, new THREE.BufferAttribute(whole, 3));
  }
  for (const o of all) { o.removeFromParent(); o.geometry.dispose(); }
  const mesh = new THREE.Mesh(out, toyStuff());
  mesh.userData.castShadow = true; mesh.userData.receiveShadow = false;
  pet.root.add(mesh);
}

/** A pair of red lace-up shoes with white toes, one behind the other, their toes to the picture's left and a little towards the child. */
export function makeShoes() {
  const g = new THREE.Group(), RED = '#e23b3b', WHITE = '#fbf7ee';
  for (const s of [-1, 1]) {
    const pet = sculpt({
      name: 'shoe', melt: 0.08, cell: 0.036, bones: { body: [null, [0, 0, 0]] },
      lumps: [
        { bone: 'body', o: [0, 0.19, -0.27], r: [0.165, 0.17, 0.2], c: RED },
        { bone: 'body', a: [0, 0.17, -0.2], b: [0, 0.14, 0.28], r0: 0.165, r1: 0.155, c: RED },
        { bone: 'body', o: [0, 0.125, 0.36], r: [0.18, 0.125, 0.18], c: RED },
        { bone: 'body', a: [0, 0.2, -0.24], b: [0, 0.33, -0.26], r0: 0.155, r1: 0.14, c: RED },
        { bone: 'body', a: [0, 0.36, -0.13], b: [0, 0.2, 0.18], r0: 0.11, r1: 0.115, c: RED },
      ],
      paints: [
        { o: [0, 0.08, 0.5], r: [0.24, 0.2, 0.2], c: WHITE, soft: 0.05 },
        { o: [0.16, 0.27, -0.2], r: [0.09, 0.062, 0.062], c: '#ffd23f', soft: 0.06 },
      ],
    });
    // The white rubber round the foot, with one red line.
    const foot = (grow, h, y, color) => part(thick(sole(s, grow), h, 0.012), 0, y, -0.5, color, { rx: HALF }, [1, 1]);
    pet.root.add(made([foot(0.03, 0.1, 0.05, WHITE), foot(0.045, 0.024, 0.062, RED)]));
    // The collar: open at the top, and dark inside.
    const wall = (r0, r1, h, y, color, shade) => part(new THREE.CylinderGeometry(r0, r1, h, 20, 1, true), 0, y, -0.262, color, { sz: 1.12 }, shade);
    pet.root.add(made([
      wall(0.15, 0.145, 0.2, 0.44, RED, [0.95, 1.05]), wall(0.128, 0.128, 0.2, 0.445, '#7a2424', [0.6, 1]),
      part(new THREE.CircleGeometry(0.135, 20), 0, 0.49, -0.262, '#5a1a1c', { rx: -HALF, sy: 1.1 }, [1, 1]),
      part(new THREE.TorusGeometry(0.14, 0.024, 8, 22), 0, 0.54, -0.262, WHITE, { rx: HALF, sy: 1.12 }),
      part(rounded(0.15, 0.24, 0.06, 0.035), 0, 0.5, -0.1, '#c92f31', { rx: -0.35 }),
    ]));
    for (const z of [-0.03, 0.055, 0.14, 0.225]) drawLine(pet, 'body', [[-0.095, 0.9, z + 0.012], [0, 0.9, z - 0.008], [0.095, 0.9, z + 0.012]], DOWN, 0.021, WHITE);
    // The bow.
    for (const f of [-1, 1]) pet.root.add(piece([...roll([[0, 0.475, -0.03], [f * 0.09, 0.535, 0.0], [f * 0.13, 0.47, 0.03], [f * 0.05, 0.455, 0.0], [0, 0.47, -0.03]], 0.015, 0.015, WHITE, [1, 1], 6)], toyStuff(), false));
    joined(pet);
    pet.root.scale.setScalar(0.72);
    pet.root.rotation.y = -0.95 - s * 0.08;
    pet.root.position.set(s * 0.3 + 0.02, 0, s * -0.05);
    g.add(pet.root);
  }
  return g;
}

/* ---------------------------------------------------------- the boats -- */

/** Where the middle of a sail is above the water line, and how tall its number is. */
export const SAIL = { y: 0.98, wide: 0.98, tall: 1.02, number: 0.76 };

/**
 * A toy sailing boat seen from the side, its bow to the picture's left; the
 * water line is y = 0. The three are the same in everything but the number.
 */
export function makeBoat(number) {
  const g = new THREE.Group();
  const hull = new THREE.Shape();
  hull.moveTo(-0.57, 0.36); hull.quadraticCurveTo(-0.45, -0.02, -0.27, -0.14); hull.lineTo(0.32, -0.14); hull.quadraticCurveTo(0.45, -0.04, 0.48, 0.3);
  hull.quadraticCurveTo(0, 0.2, -0.57, 0.36);
  const band = new THREE.Shape();
  band.moveTo(-0.58, 0.37); band.lineTo(-0.54, 0.27); band.quadraticCurveTo(0, 0.11, 0.47, 0.21); band.lineTo(0.49, 0.31); band.quadraticCurveTo(0, 0.21, -0.58, 0.37);
  g.add(made([
    part(thick(hull, 0.46, 0.035, 10), 0, 0, 0, '#e8743b', {}, [0.85, 1.05]),
    part(thick(band, 0.52, 0.02, 10), 0, 0, 0, '#fff3dc', {}, [1, 1]),
    part(new THREE.CylinderGeometry(0.026, 0.032, 1.55, 12), 0, 0.9, -0.05, '#a9713a'),
    part(new THREE.SphereGeometry(0.045, 12, 8), 0, 1.69, -0.05, '#ffc93a'),
    part(new THREE.CapsuleGeometry(0.02, SAIL.wide * 0.98, 3, 8), 0, SAIL.y + SAIL.tall / 2 + 0.005, 0, '#a9713a', { rz: HALF }),
    part(new THREE.CapsuleGeometry(0.02, SAIL.wide * 1.02, 3, 8), 0, SAIL.y - SAIL.tall / 2 - 0.005, 0, '#a9713a', { rz: HALF }),
  ]));
  const cloth = new THREE.Mesh(rounded(SAIL.wide, SAIL.tall, 0.07, 0.04, 0.014), new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.9, emissive: '#fff3d6', emissiveIntensity: 0.16 }));
  cloth.position.set(0, SAIL.y, 0);
  cloth.userData.castShadow = true; cloth.userData.receiveShadow = false;
  g.add(cloth);
  const wind = new THREE.Shape();
  wind.moveTo(0, 0); wind.lineTo(0, 0.17); wind.lineTo(0.27, 0.085); wind.closePath();
  const flag = made([part(thick(wind, 0.014, 0.004), 0, 0, 0, '#e8437f', {}, [1, 1])], { cast: false });
  flag.position.set(0.02, 1.5, -0.05);
  g.add(flag);
  return { group: g, flag, cloth, number };
}
