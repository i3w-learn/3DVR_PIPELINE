/**
 * The letter wears the matra: क and the six signs it can put on.
 *
 *   matraplay   one low stand, a shelf with the six matras on it, the letter
 *               क, and the thing each new word names
 *
 * ## What a child sees
 *
 * One letter, क, in one deep colour, from the first step to the last. The
 * matras are its clothes, all in one bright colour. They wait on a shelf
 * over its head, pale until their turn has been.
 *
 *   hello    क stands in the middle and nods; at "the matras" the six come
 *            down in a row over it, bright, hop one after another and settle
 *            on the shelf.
 *   base     क walks up to the child, bows, and sparkles at "keep it in mind".
 *   sign:n   "This is the aa matra." क steps to the left and waits. The matra
 *            comes down from the shelf, big, and shows itself with a little
 *            turn. A round of pale dots is where a letter would stand, as a
 *            primer prints it.
 *   wear:n   "क with the aa matra makes का." क walks to the middle, the matra
 *            flies to it and settles where it is written: after, before,
 *            under or on top. At the last word the two hop as one.
 *   word:n   "का for काजू — a cashew." The two go up and the rest of the word
 *            comes to them in a calm third colour; under it the thing comes
 *            up and does one small thing. Then the matra is back on its
 *            shelf, bright now: done. (The word keeps its own.)
 *
 * ## Why this is right Hindi
 *
 * Nothing here is guessed or pushed together by eye. A Hindi syllable is
 * drawn by a font as several outlines set in exact places: कि is the outline
 * of ि that has a hook of the right length for क, and then क. Which outline
 * and which place were read from the browser's own shaping of the whole
 * string, and are written down in tools/build/matra.js. So every syllable is
 * the shaped one, and because its parts are still parts, each can have its
 * own colour and the matra can really come and go.
 *
 * ## Time
 *
 * Every frame asks only "it is second 2.1 of step 5" (lesson-seconds.js). The
 * moments come from the clips, one table for each language (`plan.times`).
 */

import { box, drum, painted, pot } from './habithome.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** From 0 to 1 between the seconds `a` and `b`, easy at both ends. */
const during = (t, a, b) => smooth((t - a) / (b - a));
/** Up and down once over `long` seconds, from `from`. */
const swell = (t, from, long) => { const k = (t - from) / long; return k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI); };
/** A knock that dies away: 1 at the moment, swinging to nothing. */
const ring = (t, from, long = 0.7) => { const u = t - from; return u < 0 || u > long ? 0 : Math.exp(-5.5 * u) * Math.cos(17 * u) * (1 - u / long); };
/** Fast, a little past its place, and back. */
const outBack = (k) => { const c = clamp01(k) - 1; return 1 + c * c * (2.6 * c + 1.6); };

/** Parts as one thing of matte colour that throws and takes shadow. */
function made(parts, material = flatMaterial()) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

let clear = null;
/** The same matte paint, but not tone-mapped: yellow and cream stay as bright as they are asked to be. */
const clearPaint = () => (clear ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide, toneMapped: false }));

/** A mesh that neither throws nor takes shadow. */
function quiet(mesh) {
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

const ball = (r, x, y, z, color, turn = {}, shade = [0.86, 1.05]) => ({ geometry: new THREE.SphereGeometry(r, 20, 14), matrix: place(x, y, z, turn), color, shade });
const shaded = (part, shade = [0.86, 1.05]) => ({ ...part, shade });

/** A sparkle: a star of four long points, one unit from middle to tip. */
function starShape() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 ? 0.32 : 1, a = (i / 8) * TAU + Math.PI / 2;
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

/**
 * A round body along a bent line in the plane of the picture: `line(u)` gives
 * [x, y] and `thick(u)` the half thickness, for u from 0 to 1.
 */
function bent(line, thick, along = 20, round = 14) {
  const position = [], index = [];
  for (let i = 0; i <= along; i += 1) {
    const u = i / along, [x, y] = line(u);
    const a = line(Math.max(0, u - 0.01)), b = line(Math.min(1, u + 0.01));
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / long, ny = (b[0] - a[0]) / long, r = thick(u);
    for (let j = 0; j < round; j += 1) {
      const w = (j / round) * TAU, c = Math.cos(w) * r;
      position.push(x + nx * c, y + ny * c, Math.sin(w) * r);
    }
  }
  for (let i = 0; i < along; i += 1) {
    for (let j = 0; j < round; j += 1) {
      const a = i * round + j, b = i * round + ((j + 1) % round), c = a + round, d = b + round;
      index.push(a, b, c, b, d, c);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/* ------------------------------------------------------------ letters -- */

/**
 * One outline as a solid, in font units, moved so that the point `(ox, oy)`
 * of it is at the origin. A font's y points down and three.js's up, so y is
 * turned over.
 */
function solidOf(glyph, unit, ox, oy) {
  const path = new THREE.ShapePath();
  for (const c of glyph.commands) {
    switch (c[0]) {
      case 'M': path.moveTo(c[1], -c[2]); break;
      case 'L': path.lineTo(c[1], -c[2]); break;
      case 'Q': path.quadraticCurveTo(c[1], -c[2], c[3], -c[4]); break;
      case 'C': path.bezierCurveTo(c[1], -c[2], c[3], -c[4], c[5], -c[6]); break;
      case 'Z': path.currentPath?.closePath(); break;
      default: break;
    }
  }
  const deep = unit * 0.1;
  const geometry = new THREE.ExtrudeGeometry(path.toShapes(false), {
    depth: deep, bevelEnabled: true, bevelThickness: unit * 0.02, bevelSize: unit * 0.02, bevelSegments: 3, curveSegments: 10,
  });
  geometry.translate(-ox, -oy, -deep / 2);
  geometry.scale(1 / unit, 1 / unit, 1 / unit);
  return geometry;
}

/** Face and side of a solid letter in one colour. Not tone-mapped: the colour that is asked for is the colour that is seen. */
function inks(color) {
  const face = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0, emissive: new THREE.Color(color), emissiveIntensity: 0.12, toneMapped: false });
  const dark = new THREE.Color(color).multiplyScalar(0.66);
  const side = new THREE.MeshStandardMaterial({ color: dark, roughness: 0.6, metalness: 0, emissive: dark.clone(), emissiveIntensity: 0.12, toneMapped: false });
  return { face, side, light(k) { face.emissiveIntensity = 0.12 + k; side.emissiveIntensity = 0.12 + k * 0.5; }, set(c) { face.color.copy(c); face.emissive.copy(c); side.color.copy(c).multiplyScalar(0.66); side.emissive.copy(side.color); } };
}

/* ------------------------------------------------------- the pictures -- */
/*
 * Each stands on the middle of the stand's top, in its own metres, and gives
 * back `{ group, update(t) }`: `t` is how many seconds it has been there.
 */

const SKIN = '#e3a877', WHITE = '#ffffff', INK = '#2b2130';

/** A flat patch that is one colour whatever the light: an eye, a cheek. */
const patch = (geometry, color, opacity = 1) => quiet(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, toneMapped: false, fog: false })));

/** A round bright eye that looks at the child, `r` tall by half. Its group can be squashed for a blink. */
function eye(r, x, y, z, turn = 0) {
  const one = new THREE.Group();
  const dark = quiet(new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), new THREE.MeshStandardMaterial({ color: '#241a22', roughness: 0.25 })));
  dark.scale.set(0.86, 1.05, 0.45);
  const spark = patch(new THREE.CircleGeometry(r * 0.32, 14), WHITE);
  spark.position.set(r * 0.28, r * 0.38, r * 0.47);
  const small = patch(new THREE.CircleGeometry(r * 0.15, 10), WHITE);
  small.position.set(-r * 0.28, -r * 0.35, r * 0.47);
  one.add(dark, spark, small);
  one.position.set(x, y, z);
  one.rotation.y = turn;
  return one;
}

/** A smile: a piece of a thin round bar, `w` wide. */
function smile(w, x, y, z, color, thick = 0.09) {
  const one = quiet(new THREE.Mesh(new THREE.TorusGeometry(w / 2, w * thick, 8, 24, Math.PI * 0.8), new THREE.MeshStandardMaterial({ color, roughness: 0.6 })));
  one.rotation.z = Math.PI * 1.1;
  one.position.set(x, y, z);
  return one;
}

/** काजू: a dish of cashews, each bent like a small moon. A hand comes in and picks the top one. */
function cashews() {
  const group = new THREE.Group();
  const NUT = '#e3b368', PALE = '#efc986', BLUSH = '#d59d54';
  const line = (u) => { const a = lerp(-0.42, Math.PI + 0.42, u); return [Math.cos(a) * 0.12 * 1.2, Math.sin(a) * 0.115]; };
  const thick = (u) => 0.104 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), 3.2))) * lerp(1.12, 0.78, u);
  const nut = (x, y, z, turn, color = NUT, size = 1) => ({ geometry: bent(line, thick, 22, 14), matrix: place(x, y, z, { sx: size, sy: size, sz: size, ...turn }), color, shade: [0.88, 1.06] });

  group.add(made([
    shaded(pot([[0, 0.06], [0.52, 0.06], [0.78, 0.2], [0.84, 0.3], [0.87, 0.3], [0.82, 0.16], [0.56, 0.0], [0, 0]], 0, 0, 0, '#2f9e93', { sz: 0.62 }, 48), [0.8, 1.06]),
    { geometry: new THREE.TorusGeometry(0.855, 0.02, 8, 56), matrix: place(0, 0.3, 0, { rx: Math.PI / 2, sy: 0.62 }), color: '#fff3dc' },
  ]));
  group.add(made([
    // From the back row to the front, and up.
    nut(-0.46, 0.34, -0.12, { rz: 0.5 }, BLUSH), nut(-0.08, 0.36, -0.16, { rz: -0.3 }, NUT), nut(0.32, 0.35, -0.14, { rz: 2.7 }, BLUSH),
    nut(-0.56, 0.34, 0.14, { rz: -0.5, rx: -0.2 }, PALE), nut(-0.24, 0.32, 0.24, { rz: 2.9, rx: -0.25 }, NUT), nut(0.12, 0.33, 0.27, { rz: 0.15, rx: -0.25 }, PALE), nut(0.48, 0.34, 0.16, { rz: 0.7, rx: -0.2 }, NUT),
    nut(-0.36, 0.58, 0.04, { rz: 0.35 }, NUT), nut(-0.02, 0.57, 0.14, { rz: -2.8 }, BLUSH), nut(0.3, 0.58, 0.05, { rz: -0.45 }, PALE),
    nut(-0.17, 0.81, 0.02, { rz: 0.2 }, PALE), nut(0.17, 0.79, 0.04, { rz: 2.6 }, NUT),
  ], clearPaint()));

  // The one that is picked, and the hand: a child's, in a yellow sleeve, from the right.
  const picked = made([nut(0, 0, 0, { rz: 0.1 }, PALE, 1.12)], clearPaint());
  group.add(picked);
  const LEAN = Math.PI / 2 + 0.1;
  const hand = new THREE.Group();
  const finger = (x, y, z, turn) => ({ geometry: new THREE.SphereGeometry(0.034, 12, 8), matrix: place(x, y, z, { sx: 2.1, ...turn }), color: SKIN, shade: [0.92, 1.05] });
  hand.add(made([
    { geometry: new THREE.SphereGeometry(0.115, 20, 14), matrix: place(0.2, 0.07, 0, { sx: 1.05, sy: 0.72, sz: 0.95 }), color: SKIN, shade: [0.92, 1.05] },
    // Fingers over the front of the nut, the thumb under it.
    finger(0.08, 0.1, 0.07, { rz: 0.35 }), finger(0.075, 0.045, 0.1, { rz: 0.1 }), finger(0.1, -0.01, 0.085, { rz: -0.15 }), finger(0.1, 0.0, -0.05, { rz: -0.3 }),
    shaded(drum(0.062, 0.07, 0.3, 0.38, 0.08, 0, SKIN, { rz: LEAN }, 16), [0.92, 1.05]),
    drum(0.098, 0.1, 0.07, 0.54, 0.096, 0, WHITE, { rz: LEAN }, 18),
    shaded(drum(0.1, 0.125, 0.34, 0.73, 0.115, 0, '#ffc02e', { rz: LEAN }, 18), [0.9, 1.05]),
    ball(0.125, 0.89, 0.131, 0, '#ffc02e'),
  ]));
  group.add(hand);
  const TOP = [0.0, 1.0, 0.12];
  return {
    group,
    update(t) {
      const come = during(t, 0.45, 1.15), lift = during(t, 1.4, 2.2), look = during(t, 2.1, 2.7);
      const x = TOP[0] + lift * 0.46, y = TOP[1] - lift * 0.13 + Math.sin(lift * Math.PI) * 0.04 + Math.sin(t * 3) * 0.012 * look;
      picked.position.set(x, y, TOP[2] + lift * 0.12);
      picked.rotation.z = Math.sin(look * Math.PI) * 0.35;
      hand.visible = come > 0.01;
      hand.position.set(x + (1 - come) * 0.75 + 0.1, y + (1 - come) * 0.05, TOP[2] + lift * 0.12 + 0.02);
      hand.scale.setScalar(Math.max(0.001, during(t, 0.4, 0.75)));
    },
  };
}

/** A page or a cover painted by `paint(c, w, h)`. */
function sheetOf(w, h, paint, background = '#fff6df') {
  const W = 512, H = Math.round((512 * h) / w);
  const map = painted(W, H, (c) => { c.fillStyle = background; c.fillRect(0, 0, W, H); paint(c, W, H); });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.85 });
}
const lines = (c, w, h, from, n) => { c.fillStyle = '#b9b3c4'; for (let i = 0; i < n; i += 1) { c.beginPath(); c.roundRect(w * 0.14, h * from + i * h * 0.075, w * (i === n - 1 ? 0.42 : 0.72), h * 0.022, 6); c.fill(); } };
const disc = (c, x, y, r, color) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };

/** किताब: a red book, standing up, that opens and turns a leaf. */
function book() {
  const group = new THREE.Group();
  const W = 0.98, H = 1.26, THICK = 0.13;
  const lean = new THREE.Group();
  lean.rotation.x = -0.1;
  lean.position.y = 0.02;
  group.add(lean);
  const spine = new THREE.Group();
  lean.add(spine);

  const coverFront = sheetOf(W, H, (c, w, h) => {
    c.strokeStyle = '#ffd45c'; c.lineWidth = 14; c.beginPath(); c.roundRect(w * 0.09, h * 0.07, w * 0.82, h * 0.86, 26); c.stroke();
    disc(c, w * 0.5, h * 0.46, w * 0.25, '#ffd45c');
    c.fillStyle = '#ffffff'; c.beginPath();
    for (let i = 0; i < 10; i += 1) { const a = -Math.PI / 2 + (i / 10) * TAU, r = w * (i % 2 ? 0.085 : 0.19); c.lineTo(w * 0.5 + Math.cos(a) * r, h * 0.46 + Math.sin(a) * r); }
    c.closePath(); c.fill();
  }, '#d8362f');
  const paintFlower = (c, w, h) => {
    c.strokeStyle = '#3f9b4c'; c.lineWidth = 16; c.beginPath(); c.moveTo(w * 0.5, h * 0.6); c.lineTo(w * 0.5, h * 0.36); c.stroke();
    for (let i = 0; i < 6; i += 1) { const a = (i / 6) * TAU; disc(c, w * 0.5 + Math.cos(a) * w * 0.12, h * 0.27 + Math.sin(a) * w * 0.12, w * 0.085, '#f0609a'); }
    disc(c, w * 0.5, h * 0.27, w * 0.08, '#ffcf3d');
    c.fillStyle = '#58b765'; c.beginPath(); c.ellipse(w * 0.6, h * 0.5, w * 0.1, w * 0.045, -0.5, 0, TAU); c.fill();
    lines(c, w, h, 0.7, 3);
  };
  const flower = sheetOf(W, H, paintFlower);
  /** The inside of the cover: a page with the red of the cover left showing round it. */
  const inside = sheetOf(W, H, (c, w, h) => { c.fillStyle = '#fff6df'; c.fillRect(w * 0.05, h * 0.04, w * 0.95, h * 0.92); paintFlower(c, w, h); }, '#c8302a');
  const sun = sheetOf(W, H, (c, w, h) => {
    c.fillStyle = '#cdeafc'; c.beginPath(); c.roundRect(w * 0.12, h * 0.09, w * 0.76, h * 0.5, 22); c.fill();
    c.save(); c.clip();
    disc(c, w * 0.66, h * 0.24, w * 0.12, '#ffc933');
    disc(c, w * 0.28, h * 0.78, w * 0.46, '#8ccf6b'); disc(c, w * 0.82, h * 0.82, w * 0.46, '#6fbd5b');
    c.restore();
    lines(c, w, h, 0.7, 3);
  });
  const fish = sheetOf(W, H, (c, w, h) => {
    c.fillStyle = '#ff9838'; c.beginPath(); c.ellipse(w * 0.47, h * 0.33, w * 0.23, w * 0.15, 0, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(w * 0.66, h * 0.33); c.lineTo(w * 0.86, h * 0.23); c.lineTo(w * 0.86, h * 0.43); c.closePath(); c.fill();
    disc(c, w * 0.36, h * 0.31, w * 0.032, WHITE); disc(c, w * 0.355, h * 0.31, w * 0.018, INK);
    lines(c, w, h, 0.62, 4);
  });
  const paper = new THREE.MeshStandardMaterial({ color: '#efe6d3', roughness: 0.9 });
  const red = new THREE.MeshStandardMaterial({ color: '#b52a26', roughness: 0.7 });
  /** A slab whose left edge is on the spine. Its front and its back each have a picture. */
  const slab = (w, h, d, front, back, edge) => {
    const geometry = new THREE.BoxGeometry(w, h, d);
    geometry.translate(w / 2, H / 2, 0);
    const mesh = new THREE.Mesh(geometry, [edge, edge, edge, edge, front, back]);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };
  const back = slab(W + 0.05, H + 0.08, 0.03, red, red, red);
  back.position.set(0, 0, -THICK / 2 - 0.015);
  const block = slab(W - 0.03, H - 0.04, THICK, sun, paper, paper);
  const cover = new THREE.Group();
  cover.add(slab(W + 0.05, H + 0.08, 0.03, coverFront, inside, red));
  cover.position.z = THICK / 2 + 0.02;
  const leaf = new THREE.Group();
  leaf.add(slab(W - 0.05, H - 0.06, 0.006, fish, flower, paper));
  leaf.position.z = THICK / 2 + 0.003;
  // When the cover lies open its inside is a page too: `flower` is seen on it until the leaf comes over.
  spine.add(back, block, cover, leaf);
  return {
    group,
    update(t) {
      const open = during(t, 0.6, 1.6), turn = during(t, 2.1, 2.95);
      spine.position.x = lerp(-W / 2, 0, open);
      cover.rotation.y = -open * 3.02;
      leaf.rotation.y = -turn * 2.99;
      lean.rotation.y = Math.sin(t * 1.4) * 0.04 * (1 - open);
      group.position.y = swell(t, 3.1, 0.45) * 0.06;
    },
  };
}

/** कीड़ा: a ladybird with a smile. It crawls along the stand, stops, and looks at the child. */
function ladybird() {
  const group = new THREE.Group();
  const bug = new THREE.Group();
  group.add(bug);
  bug.scale.setScalar(1.22);
  const RED = '#e63a2c', DARK = '#33283a';
  const A = 0.62, B = 0.6, C = 0.52, UP = 0.2;
  const spot = (x, z, r) => { const y = B * Math.sqrt(Math.max(0, 1 - (x / A) ** 2 - (z / C) ** 2)); return { geometry: new THREE.SphereGeometry(r, 16, 10), matrix: place(x * 0.97, UP + y * 0.97, z * 0.97), color: DARK }; };
  bug.add(made([
    { geometry: new THREE.SphereGeometry(1, 36, 18, 0, TAU, 0, Math.PI / 2), matrix: place(0, UP, 0, { sx: A, sy: B, sz: C }), color: RED, shade: [0.84, 1.06] },
    { geometry: new THREE.SphereGeometry(1, 28, 10), matrix: place(0, UP, 0, { sx: A * 0.97, sy: 0.11, sz: C * 0.97 }), color: DARK },
    // The line down its back, where the wings meet.
    { geometry: new THREE.TorusGeometry(1.0, 0.018, 6, 40, Math.PI), matrix: place(0, UP, 0, { sx: A, sy: B, sz: 1 }), color: DARK },
    spot(-0.3, 0.27, 0.1), spot(0.12, 0.33, 0.115), spot(-0.08, 0.14, 0.09), spot(0.3, 0.13, 0.085), spot(-0.42, 0.06, 0.075),
    spot(-0.3, -0.27, 0.1), spot(0.12, -0.33, 0.115), spot(0.3, -0.14, 0.085),
  ]));
  const legs = [];
  for (const side of [1, -1]) for (const x of [-0.3, 0, 0.28]) {
    const leg = new THREE.Group();
    leg.add(made([rod([0, 0, 0], [0, -0.06, side * 0.16], 0.034, DARK, 8), rod([0, -0.06, side * 0.16], [0.02, -0.2, side * 0.2], 0.03, DARK, 8), ball(0.045, 0.03, -0.185, side * 0.2, DARK)]));
    leg.position.set(x, UP + 0.03, side * (C - 0.12));
    bug.add(leg);
    legs.push(leg);
  }
  const head = new THREE.Group();
  head.position.set(A + 0.1, 0.44, 0.06);
  bug.add(head);
  head.add(made([ball(0.31, 0, 0, 0, DARK, { sy: 0.95 })]));
  const eyes = [-1, 1].map((side) => {
    const one = new THREE.Group();
    const white = quiet(new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 12), new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.4 })));
    white.scale.z = 0.5;
    one.add(white, eye(0.066, 0.0, -0.005, 0.044));
    one.position.set(side * 0.115, 0.075, 0.262);
    one.rotation.y = side * 0.3;
    head.add(one);
    return one;
  });
  head.add(smile(0.2, 0, -0.045, 0.292, '#ffd9c9', 0.085));
  for (const side of [-1, 1]) { const cheek = patch(new THREE.CircleGeometry(0.04, 16), '#ff8f8f', 0.9); cheek.position.set(side * 0.19, -0.06, 0.262); cheek.rotation.y = side * 0.65; head.add(cheek); }
  const feelers = [-1, 1].map((side) => {
    const one = new THREE.Group();
    one.add(made([rod([0, 0, 0], [side * 0.1, 0.2, 0.02], 0.017, DARK, 8), ball(0.044, side * 0.105, 0.21, 0.02, '#ff8f3d')]));
    one.position.set(side * 0.1, 0.27, 0);
    head.add(one);
    return one;
  });
  bug.rotation.y = -0.5;
  return {
    group,
    update(t) {
      const walk = clamp01((t - 0.35) / 2.35), going = walk > 0 && walk < 1 ? 1 : 0;
      bug.position.x = lerp(-0.85, 0.25, lerp(walk, smooth(walk), 0.5));
      bug.position.y = going * Math.abs(Math.sin(t * 9)) * 0.022;
      legs.forEach((leg, i) => { leg.rotation.z = going * Math.sin(t * 13 + (i % 2) * Math.PI) * 0.5; });
      head.rotation.y = lerp(0.5, 0.2, smooth(walk));
      head.rotation.z = Math.sin(t * 2.2) * 0.05 + swell(t, 2.9, 0.7) * 0.16;
      feelers.forEach((one, i) => { one.rotation.z = Math.sin(t * 5 + i * 1.3) * 0.13; });
      const blink = ((t + 1.5) % 2.9) > 2.8 ? 0.12 : 1;
      eyes.forEach((one) => { one.scale.y = blink; });
    },
  };
}

/** कुत्ता: a puppy that sits, smiles and wags its tail. */
function puppy() {
  const group = new THREE.Group();
  const COAT = '#e2a566', PALE = '#fff0da', EAR = '#a8683c', NOSE = '#3a2726';
  group.add(made([
    { geometry: new THREE.SphereGeometry(1, 28, 20), matrix: place(0, 0.46, -0.06, { sx: 0.33, sy: 0.44, sz: 0.3 }), color: COAT, shade: [0.86, 1.04] },
    { geometry: new THREE.SphereGeometry(1, 24, 16), matrix: place(0, 0.47, 0.05, { sx: 0.225, sy: 0.33, sz: 0.24 }), color: PALE, shade: [0.92, 1.03] },
    // The haunches and the hind feet, either side.
    ...[-1, 1].flatMap((s) => [
      { geometry: new THREE.SphereGeometry(1, 22, 16), matrix: place(s * 0.29, 0.21, 0.0, { sx: 0.19, sy: 0.23, sz: 0.27 }), color: COAT, shade: [0.84, 1.03] },
      { geometry: new THREE.SphereGeometry(1, 18, 12), matrix: place(s * 0.35, 0.065, 0.27, { sx: 0.11, sy: 0.075, sz: 0.15 }), color: PALE, shade: [0.92, 1.02] },
      shaded(drum(0.075, 0.07, 0.36, s * 0.125, 0.23, 0.24, COAT, {}, 16), [0.9, 1.02]),
      { geometry: new THREE.SphereGeometry(1, 18, 12), matrix: place(s * 0.125, 0.065, 0.29, { sx: 0.095, sy: 0.075, sz: 0.12 }), color: PALE, shade: [0.92, 1.02] },
    ]),
    { geometry: new THREE.TorusGeometry(0.2, 0.036, 10, 32), matrix: place(0, 0.8, 0.02, { rx: Math.PI / 2 - 0.15 }), color: '#2f8fd6' },
    { geometry: new THREE.CylinderGeometry(0.058, 0.058, 0.02, 20), matrix: place(0, 0.73, 0.245, { rx: Math.PI / 2 }), color: '#ffcf3d' },
  ]));
  const tail = new THREE.Group();
  tail.add(made([{ geometry: bent((u) => [0.1 * u + 0.34 * u * u * (1 - 0.35 * u), 0.62 * u], (u) => 0.066 * Math.sqrt(Math.max(0.0, 1 - Math.pow(u, 6))) * (1 - u * 0.15) + 0.001, 16, 12), color: COAT, shade: [0.95, 1.05] }, ball(0.056, 0.31, 0.6, 0, PALE)]));
  tail.position.set(0.24, 0.2, -0.2);
  group.add(tail);

  const head = new THREE.Group();
  head.position.set(0, 1.09, 0.06);
  group.add(head);
  head.add(made([
    { geometry: new THREE.SphereGeometry(1, 30, 22), matrix: place(0, 0, 0, { sx: 0.37, sy: 0.335, sz: 0.31 }), color: COAT, shade: [0.92, 1.05] },
    // A pale blaze up the forehead, and the muzzle.
    { geometry: new THREE.SphereGeometry(1, 20, 16), matrix: place(0, 0.1, 0.075, { sx: 0.085, sy: 0.225, sz: 0.24 }), color: PALE },
    { geometry: new THREE.SphereGeometry(1, 24, 16), matrix: place(0, -0.1, 0.24, { sx: 0.18, sy: 0.13, sz: 0.15 }), color: PALE, shade: [0.94, 1.03] },
    { geometry: new THREE.SphereGeometry(1, 18, 12), matrix: place(0, -0.035, 0.38, { sx: 0.062, sy: 0.046, sz: 0.04 }), color: NOSE },
  ]));
  const eyes = [-1, 1].map((side) => { const one = eye(0.058, side * 0.155, 0.035, 0.27, side * 0.35); head.add(one); return one; });
  for (const side of [-1, 1]) {
    const lip = smile(0.105, side * 0.05, -0.1, 0.383, NOSE, 0.09);
    head.add(lip);
    const cheek = patch(new THREE.CircleGeometry(0.042, 16), '#f79a7e', 0.75); cheek.position.set(side * 0.225, -0.065, 0.247); cheek.rotation.y = side * 0.72; head.add(cheek);
  }
  const tongue = made([{ geometry: new THREE.SphereGeometry(1, 16, 12), matrix: place(0, -0.055, 0, { sx: 0.05, sy: 0.07, sz: 0.018 }), color: '#f4727f' }]);
  tongue.position.set(0, -0.135, 0.372);
  head.add(tongue);
  const ears = [-1, 1].map((side) => {
    const one = new THREE.Group();
    one.add(made([{ geometry: new THREE.SphereGeometry(1, 20, 16), matrix: place(side * 0.05, -0.19, 0, { sx: 0.105, sy: 0.235, sz: 0.075, rz: side * 0.16 }), color: EAR, shade: [0.9, 1.06] }]));
    one.position.set(side * 0.315, 0.16, 0.02);
    head.add(one);
    return one;
  });
  return {
    group,
    update(t) {
      const glad = 0.55 + 0.45 * during(t, 0.4, 0.8);
      tail.rotation.z = -0.35 + Math.sin(t * 11) * 0.42 * glad;
      head.rotation.z = Math.sin(t * 1.7) * 0.05 + swell(t, 0.9, 1.1) * 0.17 - swell(t, 2.4, 0.9) * 0.12;
      const hop = swell(t, 2.1, 0.38) + swell(t, 2.55, 0.38);
      group.position.y = hop * 0.07;
      ears.forEach((one, i) => { one.rotation.z = (i ? 1 : -1) * (0.08 + hop * 0.4 + Math.sin(t * 5.5) * 0.04); });
      tongue.scale.y = 0.85 + Math.sin(t * 8) * 0.15;
      const blink = ((t + 1.2) % 2.9) > 2.8 ? 0.12 : 1;
      eyes.forEach((one) => { one.scale.y = blink; });
    },
  };
}

/** केला: a banana that stands up and peels itself half way down. */
function banana() {
  const group = new THREE.Group();
  const tilt = new THREE.Group();
  tilt.position.set(0.02, 0.05, 0);
  group.add(tilt);
  const HINGE = 0.46, TALL = 1.28, BOW = 0.24;
  const line = (u) => [BOW * (4 * u * (1 - u)) - BOW * 0.6 + (u - 0.5) * -0.12, u * TALL];
  const frame = (u) => {
    const [x, y] = line(u), a = line(u - 0.01), b = line(u + 0.01), long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { p: [x, y], T: [(b[0] - a[0]) / long, (b[1] - a[1]) / long], N: [(b[1] - a[1]) / long, -(b[0] - a[0]) / long] };
  };
  const body = (u) => 0.215 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), 3.4)), 0.55);
  const YELLOW = '#ffd21c', INSIDE = '#ffd96e', FLESH = '#ffdc8c', BROWN = '#7a5230';
  tilt.add(made([
    // The fruit, whole, a shade thinner than its peel; and the peel that stays on.
    { geometry: bent((u) => line(lerp(0.02, 0.985, u)), (u) => body(lerp(0.02, 0.985, u)) * 0.92, 30, 20), color: FLESH, shade: [0.95, 1.03] },
    { geometry: bent((u) => line(lerp(0.0, HINGE + 0.012, u)), (u) => body(lerp(0.0, HINGE + 0.012, u)) + 0.012, 22, 24), color: YELLOW, shade: [0.9, 1.02] },
    ball(0.05, line(0)[0], line(0)[1] - 0.005, 0, BROWN, { sy: 0.8 }),
  ], clearPaint()));

  const outer = new THREE.MeshStandardMaterial({ color: YELLOW, roughness: 0.7, side: THREE.BackSide, toneMapped: false });
  const inner = new THREE.MeshStandardMaterial({ color: INSIDE, roughness: 0.85, side: THREE.FrontSide, toneMapped: false });
  const ROWS = 16, ACROSS = 7;
  const strips = [0.25, 0.75, 1.25, 1.75].map((share, n) => {
    const mid = share * Math.PI, geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((ROWS + 1) * (ACROSS + 1) * 3), 3));
    const index = [];
    for (let i = 0; i < ROWS; i += 1) for (let j = 0; j < ACROSS; j += 1) { const a = i * (ACROSS + 1) + j, b = a + 1, c = a + ACROSS + 1, d = c + 1; index.push(a, b, c, b, d, c); }
    geometry.setIndex(index);
    const front = new THREE.Mesh(geometry, outer), rear = new THREE.Mesh(geometry, inner);
    front.castShadow = true;
    rear.userData.castShadow = false;
    front.frustumCulled = rear.frustumCulled = false;
    tilt.add(front, rear);
    return { mid, geometry, n };
  });
  // The stalk, on the tip of the first strip.
  const stalk = made([shaded(drum(0.03, 0.042, 0.13, 0, 0.06, 0, '#c9a21c', {}, 12)), ball(0.034, 0, 0.13, 0, BROWN, { sy: 0.5 })]);
  tilt.add(stalk);

  /** Lays a strip along the fruit (k = 0) or bent out and down from its hinge (k = 1). */
  function lay({ mid, geometry, n }, k) {
    const at = geometry.getAttribute('position');
    const cm = Math.cos(mid), sm = Math.sin(mid);
    let prev = null, path = null, turn = 0, tip = null;
    for (let i = 0; i <= ROWS; i += 1) {
      const u = lerp(HINGE, 0.985, i / ROWS), { p, T, N } = frame(u), r = body(u) + 0.013;
      const O = [N[0] * cm, N[1] * cm, sm];
      const T3 = [T[0], T[1], 0];
      const here = [p[0] + O[0] * r, p[1] + O[1] * r, O[2] * r];
      // It bends most just over the hinge, and then hangs.
      turn = k * 2.85 * smooth((i / ROWS) * 2.3 + 0.12);
      if (!prev) path = here;
      else {
        const d = [here[0] - prev[0], here[1] - prev[1], here[2] - prev[2]];
        const along = d[0] * T3[0] + d[1] * T3[1], out = d[0] * O[0] + d[1] * O[1] + d[2] * O[2];
        const a = along * Math.cos(turn) - out * Math.sin(turn), o = along * Math.sin(turn) + out * Math.cos(turn);
        path = [path[0] + T3[0] * a + O[0] * o, path[1] + T3[1] * a + O[1] * o, path[2] + O[2] * o];
      }
      prev = here;
      const W = [-N[0] * sm, -N[1] * sm, cm];
      const out = [O[0] * Math.cos(turn) - T3[0] * Math.sin(turn), O[1] * Math.cos(turn) - T3[1] * Math.sin(turn), O[2] * Math.cos(turn)];
      for (let j = 0; j <= ACROSS; j += 1) {
        const w = (j / ACROSS - 0.5) * (Math.PI / 2) * (1 - k * 0.12), side = Math.sin(w) * r, dip = (Math.cos(w) - 1) * r;
        at.setXYZ(i * (ACROSS + 1) + j, path[0] + W[0] * side + out[0] * dip, path[1] + W[1] * side + out[1] * dip, path[2] + W[2] * side + out[2] * dip);
      }
      if (i === ROWS) tip = { path, dir: [T3[0] * Math.cos(turn) + O[0] * Math.sin(turn), T3[1] * Math.cos(turn) + O[1] * Math.sin(turn), O[2] * Math.sin(turn)] };
    }
    at.needsUpdate = true;
    geometry.computeVertexNormals();
    if (n === 0) {
      stalk.position.set(...tip.path);
      stalk.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...tip.dir).normalize());
    }
  }
  let was = '';
  return {
    group,
    update(t) {
      const k = strips.map((_, i) => outBack((t - 0.65 - i * 0.42) / 0.85) * (t > 0.65 + i * 0.42 ? 1 : 0));
      const now = k.map((one) => one.toFixed(4)).join();
      if (now !== was) { strips.forEach((strip, i) => lay(strip, k[i])); was = now; }
      tilt.rotation.z = Math.sin(t * 2.1) * 0.025 + ring(t, 0.7, 0.6) * 0.05;
      group.position.y = swell(t, 2.9, 0.42) * 0.06;
    },
  };
}

/** कोट: a little coat on a stand. Its two sides close and it buttons itself, one button after another. */
function coat() {
  const group = new THREE.Group();
  const CLOTH = '#d9476b', DEEP = '#b9335a', LINING = '#ffe3c4', WOOD = '#c98a4b', GOLD = '#ffcb3a';
  const shapeOf = (points) => { const s = new THREE.Shape(); points.forEach((p, i) => (i === 0 ? s.moveTo(p[0], p[1]) : p.length === 2 ? s.lineTo(p[0], p[1]) : s.quadraticCurveTo(...p))); s.closePath(); return s; };
  const thick = (shape, depth) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 10 });
  group.add(made([
    { geometry: new THREE.CylinderGeometry(0.26, 0.29, 0.05, 36), matrix: place(0, 0.025, -0.1), color: WOOD, shade: [0.85, 1.02] },
    shaded(drum(0.028, 0.028, 1.35, 0, 0.695, -0.1, WOOD, {}, 14)),
    ball(0.045, 0, 1.385, -0.1, WOOD),
  ]));
  const cloth = new THREE.Group();
  group.add(cloth);
  const FOOT = 0.2;
  const half = (s) => [[0, FOOT], [s * 0.45, FOOT, s * 0.47, FOOT + 0.02], [s * 0.36, 0.86], [s * 0.35, 1.2], [s * 0.3, 1.27, s * 0.13, 1.33], [0, 1.33]];
  const both = [[-0.47, FOOT], [0.47, FOOT], [0.36, 0.86], [0.35, 1.2], [0.3, 1.27, 0.13, 1.33], [-0.13, 1.33], [-0.3, 1.27, -0.35, 1.2], [-0.36, 0.86]];
  const sleeve = (s) => [
    shaded(rod([s * 0.31, 1.17, 0], [s * 0.6, 0.62, 0.05], 0.105, CLOTH, 22), [0.9, 1.03]),
    ball(0.112, s * 0.31, 1.175, 0, CLOTH),
    shaded(rod([s * 0.575, 0.668, 0.045], [s * 0.625, 0.572, 0.055], 0.121, DEEP, 22), [0.95, 1.03]),
  ];
  cloth.add(made([
    { geometry: thick(shapeOf(both), 0.03), matrix: place(0, 0, -0.1), color: CLOTH },
    { geometry: new THREE.ShapeGeometry(shapeOf(both.map(([x, y, ...r]) => [x * 0.95, y, ...r.map((v, i) => (i % 2 ? v : v * 0.95))]))), matrix: place(0, 0, -0.045), color: LINING },
    ...sleeve(-1), ...sleeve(1),
  ]));
  const flaps = [-1, 1].map((s) => {
    const hinge = new THREE.Group();
    const HX = s * 0.36;
    // The near side laps a little over the other, as a coat does.
    const lap = s < 0 ? 0.055 : 0;
    const points = half(s).map(([x, y, ...r]) => [x === 0 ? -s * lap : x, y, ...r]);
    points[points.length - 1][1] = 1.24;
    points.splice(points.length - 1, 1, [-s * lap * 0.4, 1.02]);
    const parts = [
      { geometry: thick(shapeOf(points), 0.025), matrix: place(-HX, 0, 0), color: CLOTH, shade: [0.94, 1.03] },
      // A pocket, and the turned-back collar.
      { geometry: thick(shapeOf([[s * 0.13, 0.44], [s * 0.33, 0.44], [s * 0.32, 0.6], [s * 0.13, 0.6]]), 0.012), matrix: place(-HX, 0, 0.045), color: DEEP },
      { geometry: thick(shapeOf([[-s * lap * 0.4, 1.0], [s * 0.24, 1.17], [s * 0.2, 1.33], [s * 0.1, 1.37]]), 0.018), matrix: place(-HX, 0, 0.052), color: LINING },
    ];
    hinge.add(made(parts));
    hinge.position.set(HX, 0, 0.055 - (s > 0 ? 0.012 : 0));
    cloth.add(hinge);
    return { hinge, s };
  });
  const buttons = [0.88, 0.68, 0.48, 0.3].map((y) => {
    const one = made([{ geometry: new THREE.CylinderGeometry(0.052, 0.058, 0.03, 24), matrix: place(0, 0, 0, { rx: Math.PI / 2 }), color: GOLD }, { geometry: new THREE.TorusGeometry(0.04, 0.008, 6, 24), matrix: place(0, 0, 0.016), color: '#e0a21c' }]);
    one.position.set(0.0, y, 0.135);
    cloth.add(one);
    return one;
  });
  return {
    group,
    update(t) {
      flaps.forEach(({ hinge, s }) => { const shut = during(t, s > 0 ? 0.45 : 0.75, s > 0 ? 1.15 : 1.45); hinge.rotation.y = s * (1 - shut) * 1.05; });
      let tug = 0;
      buttons.forEach((one, i) => {
        const from = 1.5 + i * 0.35, k = (t - from) / 0.32;
        one.visible = k > 0;
        one.scale.setScalar(Math.max(0.001, outBack(k)));
        one.position.z = 0.135 + (1 - smooth(k)) * 0.22;
        tug += ring(t, from + 0.2, 0.4);
      });
      cloth.scale.set(1 + tug * 0.02, 1 - tug * 0.012, 1);
      cloth.rotation.y = Math.sin(t * 1.6) * 0.05 + swell(t, 3.0, 0.7) * 0.22;
    },
  };
}

const PICTURES = { cashews, book, ladybird, puppy, banana, coat };

/* -------------------------------------------------------------- the play -- */

/** The language the class is hearing: from the folder of the clip that plays, or from the page. */
function spoken(known) {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  const lang = /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
  return known[lang] ? lang : 'en';
}

const mix = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k), s: lerp(a.s, b.s, k) });

AFRAME.registerComponent('matraplay', {
  schema: {
    /** What each step is, in step order, parted by spaces: `hello base sign:0 wear:0 word:0 …` */
    acts: { type: 'string', default: 'hello' },
    /** The outlines, where they stand, and when things happen (tools/build/matra.js), as JSON. */
    plan: { type: 'string', default: '{}' },
  },

  init() {
    this.acts = this.data.acts.trim().split(/\s+/).map((act) => { const [kind, n] = act.split(':'); return { kind, n: Number(n ?? -1) }; });
    const plan = this.plan = JSON.parse(this.data.plan);
    this.root = new THREE.Group();
    const [x, top, z] = plan.at;
    const root = this.root;

    // The stand: low and long, round at its ends, a paler top inside a rim.
    const { wide, deep: R, top: topColour, side: sideColour, rim, band } = plan.stand;
    const stand = made([
      shaded(pot([[0, 0], [R + 0.02, 0], [R + 0.02, 0.03], [R, 0.05], [R, top - 0.025], [R - 0.025, top], [0, top]], 0, 0, 0, sideColour, {}, 96), [0.86, 1.02]),
      { geometry: new THREE.CylinderGeometry(R - 0.07, R - 0.07, 0.006, 96), matrix: place(0, top + 0.003, 0), color: topColour },
      { geometry: new THREE.TorusGeometry(R - 0.045, 0.012, 6, 96), matrix: place(0, top, 0, { rx: Math.PI / 2 }), color: rim },
      { geometry: new THREE.CylinderGeometry(R + 0.004, R + 0.004, 0.03, 96, 1, true), matrix: place(0, top - 0.075, 0), color: band },
    ]);
    stand.scale.x = wide / R;
    stand.position.set(x, 0, z);
    root.add(stand);

    // The round of pale light behind.
    const light = quiet(new THREE.Mesh(new THREE.CircleGeometry(plan.disc.radius, 96), new THREE.MeshBasicMaterial({ color: plan.disc.color, toneMapped: false, fog: false })));
    light.position.set(x, plan.disc.y, z - plan.disc.back);
    root.add(light);

    // The shelf the matras wait on, and the two cords it hangs by.
    const S = plan.shelf;
    const shelf = made([
      box(S.wide, 0.045, 0.2, 0, 0, 0, S.color),
      ...[-1, 1].map((s) => ({ geometry: new THREE.CylinderGeometry(0.0225, 0.0225, 0.2, 14), matrix: place(s * S.wide / 2, 0, 0, { rx: Math.PI / 2 }), color: S.color })),
      ...[-1, 1].map((s) => drum(0.008, 0.008, 2.4, s * (S.wide / 2 - 0.05), 1.2, 0, S.cord, {}, 8)),
    ]);
    shelf.castShadow = false;
    shelf.userData.castShadow = false;
    shelf.position.set(x, S.y, z);
    root.add(shelf);

    const unit = plan.unit;
    const letter = (id, ink, ox, oy, casts = true) => {
      const g = plan.glyphs[id];
      const mesh = new THREE.Mesh(this.solids[`${id}@${ox},${oy}`] ??= solidOf(g, unit, ox, oy), [ink.face, ink.side]);
      mesh.castShadow = casts; mesh.receiveShadow = false;
      mesh.userData.castShadow = casts; mesh.userData.receiveShadow = false;
      const group = new THREE.Group();
      group.add(mesh);
      root.add(group);
      return Object.assign(group, { mesh, ink, ox, oy });
    };
    this.solids = {};
    this.bright = new THREE.Color(plan.ink.matra);
    this.pale = new THREE.Color(plan.ink.waiting);

    this.ka = letter('ka', inks(plan.ink.ka), (plan.glyphs.ka.box[0] + plan.glyphs.ka.box[2]) / 2, 0);
    this.matras = plan.matras.map((m) => {
      const [x0, y0, x1, y1] = plan.glyphs[m.glyph].box;
      const ox = (x0 + x1) / 2, oy = (y0 + y1) / 2;
      const worn = letter(m.glyph, inks(plan.ink.matra), ox, oy);
      const kept = letter(m.glyph, inks(plan.ink.matra), ox, oy, false);
      const rest = m.word.rest.map((one) => { const b = plan.glyphs[one.glyph].box; return Object.assign(letter(one.glyph, inks(plan.ink.rest), (b[0] + b[2]) / 2, 0, false), { at: one.at }); });
      const thing = PICTURES[m.thing]();
      thing.holder = new THREE.Group();
      thing.holder.add(thing.group);
      thing.holder.position.set(x, top, z + m.front);
      root.add(thing.holder);
      return { ...m, worn, kept, rest, picture: thing };
    });

    // The round of pale dots: the place of a letter.
    this.dots = new THREE.Group();
    const dot = new THREE.SphereGeometry(0.034, 12, 8), dotPaint = new THREE.MeshBasicMaterial({ color: plan.ink.dots, toneMapped: false, fog: false });
    for (let i = 0; i < 14; i += 1) { const one = quiet(new THREE.Mesh(dot, dotPaint)); one.position.set(Math.cos((i / 14) * TAU) * 0.4, Math.sin((i / 14) * TAU) * 0.4, 0); this.dots.add(one); }
    root.add(this.dots);

    const star = starShape();
    this.stars = Array.from({ length: 14 }, (_, i) => {
      const one = quiet(new THREE.Mesh(star, new THREE.MeshBasicMaterial({ color: i % 3 ? '#ffb400' : '#ffffff', transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide })));
      one.renderOrder = 5;
      root.add(one);
      return one;
    });
    this.starsAt = new THREE.Vector3();

    this.el.setObject3D('mesh', root);
    this.el.emit('object3dset', { type: 'mesh', object: root }, true);
  },

  /** Where a piece of writing stands: `mid` is the font x that is over `cx`, `foot` the height of the base line, `s` how tall a letter is, in metres. */
  pose(page, unitX, unitY) {
    return { x: this.plan.at[0] + page.cx + ((unitX - page.mid) / this.plan.unit) * page.s, y: page.foot + (unitY / this.plan.unit) * page.s, z: this.plan.at[2] + (page.z ?? 0), s: page.s };
  },

  tick() {
    const act = this.acts[stepNumber() - 1] ?? this.acts[0];
    const t = stepSeconds();
    const plan = this.plan;
    const T = plan.times[this.lang = spoken(plan.times)];
    const L = plan.look;
    const [x0, , z0] = plan.at;
    const { kind, n } = act;

    let starsFrom = -1;
    const burst = (at, x, y, z = z0 + 0.25) => { if (t >= at && t < at + 0.9) { starsFrom = at; this.starsAt.set(x, y, z); } };

    // The pages: how the letter and its matra stand at each stage of an act.
    const alone = { cx: 0, mid: this.ka.ox, foot: L.foot, s: L.tall };
    const near = { ...alone, s: L.tall * L.near, z: 0.02 }, small = { ...alone, s: L.tall * L.hello };
    const aside = { cx: L.aside.x, mid: this.ka.ox, foot: L.foot, s: L.tall * L.aside.size };
    const kaOn = (page, m) => this.pose(page, (m?.ka ?? 0) + this.ka.ox, 0);
    const wornOn = (page, m) => { const p = this.pose(page, m.at + m.worn.ox, m.worn.oy); p.z += 0.006 * page.s; return p; };
    const wearing = (m) => ({ cx: 0, mid: m.mid, foot: L.foot + m.lift * L.tall, s: L.tall });
    const written = (m) => ({ cx: 0, mid: m.word.mid, foot: m.word.foot, s: plan.word.tall });
    const showing = (m) => ({ cx: L.show.x, mid: m.show, foot: L.foot + m.lift * L.tall, s: L.tall });

    /* ---- क ---- */
    let ka, tip = 0, lean = 0, turn = 0, kaLit = 0, squash = 0, hop = 0;
    const M = this.matras[n];
    if (kind === 'hello') {
      ka = kaOn(small);
      ka.s *= outBack((t - 0.05) / 0.5);
      hop = swell(t, 0.75, 0.4) * 0.5;
      lean = swell(t, T.hello + 0.15, 0.9) * 0.2;
    } else if (kind === 'base') {
      // It walks up to the child: two swaying steps on either foot, and grows as it comes.
      const w = clamp01(t / 0.95);
      ka = mix(kaOn(small), kaOn(near), smooth(w));
      const going = Math.sin(w * Math.PI);
      tip = Math.sin(w * TAU * 2) * 0.07 * going;
      hop = Math.abs(Math.sin(w * TAU * 2)) * 0.3 * going + swell(t, T.base[0], 0.45) * 0.55;
      lean = swell(t, T.base[0] + 0.5, 0.9) * 0.16;
      kaLit = swell(t, T.base[1], 1.0) * 0.3;
      squash = ring(t, T.base[1], 0.6) * 0.5;
      hop += swell(t, T.base[1] + 1.1, 0.45) * 0.45;
      burst(T.base[1], x0, 1.45);
    } else if (kind === 'sign') {
      const before = n ? kaOn(written(this.matras[n - 1]), this.matras[n - 1]) : kaOn(near);
      const w = clamp01(t / 0.6);
      ka = mix(before, kaOn(aside), smooth(w));
      tip = Math.sin(w * TAU) * 0.06 * (1 - w);
      turn = 0.22 * smooth((t - 0.5) / 0.5);          // it looks across at the matra
      hop = swell(t, T.sign[n] + 1.1, 0.4) * 0.25;
    } else if (kind === 'wear') {
      const w = clamp01((t - 0.05) / 0.65);
      ka = mix(kaOn(aside), kaOn(wearing(M), M), smooth(w));
      // A sign that goes under it: it stands on the stand first, and jumps up to let it in.
      if (M.lift) { const up = during(t, T.wear[n] - 0.75, T.wear[n] - 0.3); ka.y = lerp(L.foot, ka.y, up); }
      tip = Math.sin(w * TAU * 1.5) * 0.06 * (1 - w);
      turn = 0.22 * (1 - smooth(w));
      hop = Math.abs(Math.sin(w * TAU)) * 0.18 * (1 - w);
    } else {
      ka = mix(kaOn(wearing(M), M), kaOn(written(M), M), during(t, ...this.rise(T, n)));
    }

    /* ---- the matra of this act ---- */
    let mate = null, mateTurn = 0, mateTip = 0, mateLit = 0;
    let together = 0, lit = 0, knock = 0;
    if (kind === 'sign') {
      const k = during(t, T.sign[n] - 0.55, T.sign[n] + 0.05);
      mate = mix(this.shelfPose(M), wornOn(showing(M), M), k);
      mate.z += Math.sin(k * Math.PI) * 0.35;
      mateTurn = Math.sin(during(t, T.sign[n] + 0.35, T.sign[n] + 1.75) * TAU) * 0.6;
      mate.y += (swell(t, T.sign[n] + 0.05, 0.42) * 0.1 + swell(t, 3.6, 0.42) * 0.1);
      mateLit = swell(t, T.sign[n] - 0.05, 1.0) * 0.3 + swell(t, 3.55, 0.6) * 0.25;
      burst(T.sign[n] + 0.05, mate.x, mate.y);
    } else if (kind === 'wear') {
      const land = T.wear[n] - 0.22, off = land - 0.72;
      const from = wornOn(showing(M), M), home = wornOn(wearing(M), M);
      // It makes way for the letter, waits a moment to the right, and goes to its place.
      const ready = { x: x0 + L.ready.x, y: M.lift ? L.foot + 0.45 : L.ready.y, z: z0 + 0.12, s: L.tall * 0.86 };
      const k = during(t, off, land);
      mate = mix(mix(from, ready, during(t, 0.02, 0.5)), home, k);
      const arc = Math.sin(k * Math.PI);
      mate.z += arc * 0.32;
      mate.y += arc * (M.lift ? -0.1 : M.over ? 0.05 : 0.02);
      mateTip = -arc * 0.18;
      if (t < off) mate.y += Math.sin(t * 6) * 0.025;
      lit = swell(t, land - 0.05, 0.8) * 0.3;
      knock = ring(t, land);
      // The proud hop, at the new sound, and once more for the class to say it.
      together = swell(t, T.wear[n], 0.5) + swell(t, 4.7, 0.5) * 0.8;
      lit += together * 0.22;
      burst(land, home.x, home.y);
    } else if (kind === 'word') {
      const page = written(M);
      mate = mix(wornOn(wearing(M), M), wornOn(page, M), during(t, ...this.rise(T, n)));
      together = swell(t, T.word[n][1], 0.45) * 0.35;
      lit = swell(t, T.word[n][0] - 0.05, 0.4) * 0.3 + swell(t, T.word[n][1], 0.7) * 0.25;
    }
    hop += together * (kind === 'wear' && M.lift ? 0.5 : 1);

    const set = (g, p, more = 0) => {
      const up = more * p.s * 0.09;
      g.visible = p.s > 0.002;
      g.position.set(p.x, p.y + up, p.z);
      g.scale.set(Math.max(0.001, p.s * (1 + squash * 0.08 + knock * 0.05)), Math.max(0.001, p.s * (1 - squash * 0.08 - knock * 0.05 + more * 0.03)), Math.max(0.001, p.s));
    };
    set(this.ka, ka, hop);
    this.ka.rotation.set(lean, turn, tip);
    this.ka.ink.light(kaLit + lit);
    this.ka.mesh.castShadow = kind !== 'word' || t < 0.3;

    /* ---- the six, on their shelf or at work ---- */
    this.matras.forEach((m, i) => {
      const mine = i === n && mate;
      m.worn.visible = Boolean(mine);
      if (mine) {
        set(m.worn, mate, kind === 'sign' ? 0 : hop);
        m.worn.rotation.set(0, mateTurn, mateTip);
        m.worn.ink.light(mateLit + lit);
        m.worn.mesh.castShadow = kind !== 'word';
      }

      // The one that is kept on the shelf. While it is at work its place there is empty.
      const home = this.shelfPose(m);
      let p = home, on = true, done = 0, jump = 0;
      if (kind === 'hello') {
        const come = T.matras - 0.25 + i * 0.11, go = T.matras + 1.75 + i * 0.12;
        const row = this.rowPose(m);
        const k = clamp01((t - come) / 0.45);
        on = k > 0;
        p = { ...row, y: row.y + (1 - outBack(k)) * 0.5, s: row.s * smooth(k * 2) };
        jump = swell(t, T.matras + 0.75 + i * 0.13, 0.38);
        p = mix(p, home, during(t, go, go + 0.5));
        done = 1 - during(t, go + 0.4, go + 1.0);
      } else if (kind === 'sign' || kind === 'wear') {
        on = i !== n;
        done = i < n ? 1 : 0;
      } else if (kind === 'word') {
        done = i <= n ? 1 : 0;
        if (i === n) {
          const from = plan.back, k = during(t, from, from + 0.55);
          on = k > 0;
          // It comes down on its own place on the shelf. (It does not fly there out of the word: on its way it would lie
          // over the letters after it, and for a moment the word would be wrongly written.)
          p = { ...home, y: home.y + (1 - outBack(k)) * 0.22, s: home.s * smooth(k * 2) };
          jump = swell(t, from + 0.55, 0.35);
        }
        // The goodbye: all six hop along the shelf.
        if (n === this.matras.length - 1) jump += swell(t, plan.back + 0.35 + i * 0.09, 0.4);
      }
      m.kept.visible = on;
      if (on) {
        m.kept.position.set(p.x, p.y + jump * 0.07, p.z);
        m.kept.scale.setScalar(Math.max(0.001, p.s * (1 + jump * 0.12)));
        m.kept.ink.set((this.tint ??= new THREE.Color()).copy(this.pale).lerp(this.bright, done));
        m.kept.ink.light(jump * 0.25);
      }

      // The rest of the word, and the thing.
      const word = kind === 'word' && i === n;
      m.rest.forEach((one, j) => {
        const k = (t - T.word[n]?.[1] + 0.22 - j * 0.1) / 0.36;
        one.visible = word && k > 0;
        if (!one.visible) return;
        const page = written(m), home2 = this.pose(page, one.at + one.ox, 0);
        // It slides in from the right along the word's own line.
        set(one, { ...home2, x: home2.x + (1 - outBack(k)) * 0.35, s: page.s * smooth(k * 1.6) }, together);
        one.ink.light(swell(t, T.word[n][1], 0.7) * 0.2);
      });
      const since = word ? t - T.word[n][1] - 0.4 : -1;
      const { holder, update } = m.picture;
      holder.visible = since > 0;
      if (since > 0) {
        const k = Math.max(0.001, outBack(since / 0.45)) * m.size;
        holder.scale.set(k, k * (1 + ring(since, 0.35, 0.5) * 0.05), k);
        update(since);
      }
    });

    /* ---- the round of dots ---- */
    const dotsIn = kind === 'sign' ? during(t, T.sign[n] - 0.25, T.sign[n] + 0.25) : kind === 'wear' ? 1 - during(t, 0.0, 0.3) : 0;
    this.dots.visible = dotsIn > 0.01;
    if (this.dots.visible) {
      const p = this.pose(showing(M), M.ka + this.ka.ox, plan.unit * 0.47);
      this.dots.position.set(p.x, p.y, p.z);
      this.dots.scale.setScalar(p.s * dotsIn);
    }

    this.fly(t, starsFrom);
  },

  /** The seconds between which a syllable goes up to be the beginning of its word: after it has been said alone, before the word is. */
  rise(T, n) {
    const [say, word] = T.word[n];
    const to = word - 0.02;
    return [Math.max(0.05, Math.min(say + 0.12, to - 0.42)), to];
  },

  /** Where matra `m` waits on the shelf. */
  shelfPose(m) {
    const S = this.plan.shelf, unit = this.plan.unit, box = this.plan.glyphs[m.glyph].box;
    const s = S.tall * (m.small ?? 1);
    return { x: this.plan.at[0] + m.slot, y: S.y + 0.03 + ((box[3] - box[1]) / 2 / unit) * s, z: this.plan.at[2] + 0.1, s };
  },

  /** Where it stands in the row over the letter, for "the matras". */
  rowPose(m) {
    const R = this.plan.row;
    return { x: this.plan.at[0] + m.row, y: R.y, z: this.plan.at[2] + 0.15, s: R.tall * (m.small ?? 1) };
  },

  /** Small stars fly out from `starsAt`, from the second `from` of the step. */
  fly(t, from) {
    this.stars.forEach((star, i) => {
      const u = from < 0 ? -1 : (t - from) / 0.85;
      star.visible = u > 0 && u < 1;
      if (!star.visible) return;
      const a = (i / this.stars.length) * TAU + 0.3, far = (0.35 + 0.6 * (1 - (1 - u) ** 2)) * (i % 2 ? 1 : 0.66);
      star.position.set(this.starsAt.x + Math.cos(a) * far, this.starsAt.y + Math.sin(a) * far * 0.8, this.starsAt.z);
      star.rotation.z = u * 2 + i;
      star.scale.setScalar((i % 2 ? 0.12 : 0.085) * Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.5) * (1 - u * u));
      star.material.opacity = 1 - u * u;
    });
  },

  remove() {
    const shared = flatMaterial();
    this.root.traverse((one) => {
      one.geometry?.dispose();
      for (const material of [].concat(one.material ?? [])) if (material !== shared) { material.map?.dispose?.(); material.dispose?.(); }
    });
    clear = null;
    this.el.removeObject3D('mesh');
  },
});
