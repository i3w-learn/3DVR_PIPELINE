/**
 * The rhyme train: a small friendly engine and six open wagons on a toy track,
 * and on each wagon the two things of one rhyme, with their two words over
 * them (tools/build/rhymingwords.js).
 *
 *   rhymetrain   the green bank and its track, the engine, the six wagons and
 *                all that rides on them, the words, and what every one of them
 *                does on each step
 *   rhymeglow    a pale round of light on the page behind the wagon that is
 *                being taught
 *
 * Two words rhyme when they END the same. So each wagon carries one pair as a
 * little picture (a cat on a mat, a frog on a log, a goat in a boat, a bee in
 * a tree, a mouse in a house, a duck and a truck), and over it the two words
 * in solid small letters: the beginning of each in one quiet dark colour, the
 * end that is the same (-at, -og, -oat, -ee, -ouse, -uck) in the wagon's own
 * bright colour in BOTH words. Each word hops as it is said; at "rhyme" the
 * two bright ends swell together and the two riders bounce together.
 *
 * ## The steps
 *
 *   1      hello: the whole train, small, rolls in on two tracks (the engine
 *          and three wagons on a shelf, three wagons on the bank); at
 *          "Listen" the cat and mat wagon comes to the front at its full size
 *          and its two words are heard and seen
 *   2 – 7  a pair a step: its wagon stands in the middle, full size and in
 *          full colour, the wagons either side of it washed pale; the picture
 *          is acted, the words hop, the ends swell; then the train rolls on by
 *          one wagon
 *   8      all six: the train stands small on its two tracks again, each
 *          wagon lights and hops as its pair is said; then the engine toots
 *          hearts of steam and the train rolls away
 *
 * Everything is a sum of the step and the seconds into it (lesson-seconds.js):
 * every headset shows the same moment, and Pause holds it. The four languages
 * say a line at different speeds, so the moments (`cues`) are given for each
 * language, and the one being heard is read off the narrator's clip.
 *
 * All of it is made of simple shapes in one hand-made toy style: there is no
 * model here. One wagon's things share one paint, so a wagon that is not
 * being taught is washed towards the colour of the page in one go.
 *
 * Params (rhymetrain):
 *   plan   JSON: { page, pairs: [{ a, b, cut: [n, n], hi: [.., ..], color }],
 *          title, titleHi, long: [seconds of each step],
 *          sounds: [id of the lesson object whose `sound` is the step's noise],
 *          cues: { en: { hello, pairs, bye }, hi: …, mr: …, or: … } }
 *
 * Params (rhymeglow):
 *   radius, color   the round
 *   from            when it comes up, in seconds of the step: a number, or one
 *                   for each language ("en:4 hi:5.8 mr:5.3 or:4.4")
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { mergeParts, place } from './terrain.js';
import { loadOutlines } from './letter3d.js';

/* ------------------------------------------------------------- numbers -- */

const TURN = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const easeOut = (k) => { const c = clamp01(k); return 1 - (1 - c) * (1 - c) * (1 - c); };
const easeIn = (k) => { const c = clamp01(k); return c * c; };
const mix = (a, b, k) => a + (b - a) * k;
/** One hop: 0, up to 1, and 0 again, from `at` for `long` seconds. */
const bump = (t, at, long = 0.45) => (t <= at || t >= at + long ? 0 : Math.sin(((t - at) / long) * Math.PI));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.25) => clamp01(Math.min((t - from) / soft, (to - t) / soft));
/** Something that pops in: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.4) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.22 * Math.sin(Math.PI * u)); };

/** The language the class is hearing: the folder of the clip the narrator is playing, or else the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}

/* -------------------------------------------------------------- sizes -- */

/** How high the top of the rails is over the top of the bank, and the bank's own top over the floor. */
const BANK = { top: 0.27, deep: 0.95 };
const RAIL = 0.06;
/** A wagon: an open flat wagon, its deck `deck` over the rails. */
const WAGON = { long: 1.84, deep: 0.62, deck: 0.4, body: 0.3, wheel: 0.13 };
const ENGINE = { long: 1.45 };
/** From the middle of one wagon to the middle of the next. */
const PITCH = 2.0;
/** Where each of the seven stands along the train: the engine, then the six wagons. The train heads to the child's left. */
const ALONG = [-(WAGON.long / 2 + 0.2 + ENGINE.long / 2), 0, 1, 2, 3, 4, 5].map((v, i) => (i ? v * PITCH : v));
/**
 * The train drawn small, all of it at once, as a toy train is put away on two
 * shelves: on a shelf, the engine and the first three wagons; on the bank
 * under them, the other three, each under one of the first. `GRID` is how far
 * to the child's right the middle wagons of the two rows stand, so that the
 * engine has room on the left.
 */
const SMALL = 0.42;
/** In the hello it has no words over it, and can be a little bigger. */
const HELLO = 0.46;
const GRID = 0.3;
const SLEEPER = 0.3;

/** The words: the size of the type in metres, how far over the rails their feet are, and the room between the two. */
const TYPE = { em: 0.43, foot: 1.79, gap: 0.3, depth: 0.07, spacing: 0.06 };
/**
 * Over a small wagon there is no room for two words side by side: they stand
 * one over the other, their ends in line (so the same end is seen twice, one
 * under the other), a little bigger for their wagon than over a big one.
 */
const STACK = { foot: 1.8, line: 1.0, big: 1.12 };
const QUIET = '#3b3654';

const INK = '#2a1c14';
const WHITE = '#ffffff';
const CREAM = '#fff3d9';
const WOOD = '#e9c48f';
const DARK = '#5b4636';

/* ------------------------------------------------------------- shapes -- */

const ball = (r = 0.5, across = 20, down = 14) => new THREE.SphereGeometry(r, across, down);
const cyl = (top, bottom, high, sides = 16) => new THREE.CylinderGeometry(top, bottom, high, sides);
const cone = (r, high, sides = 16) => new THREE.ConeGeometry(r, high, sides);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
/** An arc of a ring, lying in the picture plane: half a turn of it is a smile once turned over (`rz: Math.PI`). */
const arc = (r, thick, turn = Math.PI, pieces = 14) => new THREE.TorusGeometry(r, thick, 6, pieces, turn);

/** One piece of one colour, somewhere: what `mergeParts` (terrain.js) takes. */
const P = (geometry, color, at = [0, 0, 0], how = {}) => ({
  geometry, color, matrix: place(at[0], at[1], at[2], how), shade: how.shade ?? [0.84, 1.05], lumpy: how.lumpy,
});
/** Several pieces as one thing to draw, in `paint`. */
function made(parts, paint, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), paint);
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  mesh.userData.castShadow = shadow;
  return mesh;
}

/** A flat outline with round corners, `w` by `h`, about its middle. */
function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
/** A block with soft edges, `w` (x) by `h` (y) by `d` (z), about its middle: a sanded wooden block. */
function block(w, h, d, r = 0.04) {
  const soft = Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002);
  const g = new THREE.ExtrudeGeometry(roundedRect(w - 2 * soft, h - 2 * soft, Math.max(0.002, r - soft * 0.4)), {
    depth: d - 2 * soft, bevelEnabled: true, bevelThickness: soft, bevelSize: soft, bevelSegments: 2, curveSegments: 4,
  });
  g.translate(0, 0, -(d - 2 * soft) / 2);
  return g;
}
/** A flat plate cut to an outline, `thick` thick, about z = 0. */
function plate(shape, thick, bevel = 0) {
  const g = new THREE.ExtrudeGeometry(shape, bevel
    ? { depth: thick, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 8 }
    : { depth: thick, bevelEnabled: false, curveSegments: 8 });
  g.translate(0, 0, -thick / 2);
  return g;
}
/** A round thing lying along the track (x). */
const barrel = (r, long, sides = 24) => new THREE.CylinderGeometry(r, r, long, sides).rotateZ(Math.PI / 2);
/** A wheel's shape, its axle across the track (z). */
const disc = (r, thick, sides = 24) => new THREE.CylinderGeometry(r, r, thick, sides).rotateX(Math.PI / 2);

function heartShape(size) {
  const s = new THREE.Shape();
  const k = size;
  s.moveTo(0, -0.5 * k);
  s.bezierCurveTo(-0.9 * k, 0.1 * k, -0.55 * k, 0.75 * k, 0, 0.3 * k);
  s.bezierCurveTo(0.55 * k, 0.75 * k, 0.9 * k, 0.1 * k, 0, -0.5 * k);
  return s;
}
function starShape(size) {
  const s = new THREE.Shape();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TURN + Math.PI / 2, r = i % 2 ? size * 0.36 : size;
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return s;
}

/** A pair of round dark eyes with a spark in each, as one thing about the line between them: shut by squashing it. */
function eyesOf(paint, apart, r, forward = 0, spark = true) {
  const parts = [];
  for (const e of [-1, 1]) {
    parts.push(P(ball(r, 14, 10), INK, [e * apart, 0, forward], { sy: 1.12, sz: 0.7, shade: [1, 1] }));
    if (spark) parts.push(P(ball(r * 0.34, 8, 6), WHITE, [e * apart - r * 0.3, r * 0.36, forward + r * 0.55], { shade: [1.3, 1.3] }));
  }
  return made(parts, paint, false);
}
/** They blink now and then, each rider at its own moment. */
function blink(eyes, T, seed) {
  const beat = (T + seed * 1.93) % 3.6;
  eyes.scale.y = beat > 3.44 ? 0.12 : 1;
}

/* ---------------------------------------------------------- the type -- */

/** opentype's commands into three.js shapes, in em units, y up (see letter3d.js, which this is taken from). */
function shapesFor(glyph, unitsPerEm, shift = 0) {
  const path = new THREE.ShapePath();
  const s = 1 / unitsPerEm;
  const x = (v) => (v + shift) * s;
  for (const c of glyph.commands) {
    switch (c[0]) {
      case 'M': path.moveTo(x(c[1]), -c[2] * s); break;
      case 'L': path.lineTo(x(c[1]), -c[2] * s); break;
      case 'Q': path.quadraticCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s); break;
      case 'C': path.bezierCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s, x(c[5]), -c[6] * s); break;
      case 'Z': path.currentPath?.closePath(); break;
      default: break;
    }
  }
  return path.toShapes(false);
}

/** How wide a word is, in em. */
function wideOf(font, text, spacing) {
  return [...text].reduce((sum, c) => sum + glyphOf(font, c).advance / font.unitsPerEm, 0) + spacing * (text.length - 1);
}
/** A letter's outline; a space has none and is a third of an em wide. */
const glyphOf = (font, c) => font.glyphs[c] ?? { advance: font.unitsPerEm * 0.3, commands: [] };

/**
 * A word in solid letters, in two pieces: its first `cut` letters and the
 * rest, each a group about its own middle so that it can swell where it
 * stands. The word's own middle is at x = 0 and its feet at y = 0.
 */
function solidWord(font, text, cut, em, depth, spacing, paints) {
  const upm = font.unitsPerEm;
  const wide = wideOf(font, text, spacing);
  const pieces = [[], []];
  const spans = [[Infinity, -Infinity], [Infinity, -Infinity]];
  let pen = 0;
  [...text].forEach((ch, i) => {
    const glyph = glyphOf(font, ch);
    const which = i < cut ? 0 : 1;
    pieces[which].push(...shapesFor(glyph, upm, pen));
    spans[which][0] = Math.min(spans[which][0], pen / upm);
    spans[which][1] = Math.max(spans[which][1], (pen + glyph.advance) / upm);
    pen += glyph.advance + spacing * upm;
  });
  const word = new THREE.Group();
  const out = { word, wide: wide * em, parts: [] };
  pieces.forEach((shapes, which) => {
    if (!shapes.length) { out.parts.push(null); return; }
    const middle = (spans[which][0] + spans[which][1]) / 2;
    const g = new THREE.ExtrudeGeometry(shapes, {
      depth: depth / em, bevelEnabled: true, bevelThickness: 0.012 / em, bevelSize: 0.007 / em, bevelSegments: 2, curveSegments: 6,
    });
    g.translate(-middle, -0.25, -depth / em / 2);
    g.scale(em, em, em);
    const mesh = new THREE.Mesh(g, paints[which]);
    mesh.castShadow = false;
    mesh.userData.castShadow = false;
    const group = new THREE.Group();
    // Its middle is a little above its feet, so that it swells about the letters and not about the line they stand on.
    group.position.set((middle - wide / 2) * em, 0.25 * em, 0);
    group.add(mesh);
    word.add(group);
    out.parts.push(group);
  });
  return out;
}

/** The two paints of a solid word: its face, and its sides a little darker. */
function typePaint(color) {
  const face = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0, emissive: color, emissiveIntensity: 0.12 });
  const side = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.66), roughness: 0.6, metalness: 0 });
  return [face, side];
}

/* ----------------------------------------------- writing that is drawn -- */

/** The face Hindi is written in: the one the lesson's cards use (glyph.js), under a name of its own. */
const FACE = { family: 'RhymeDevanagari', url: 'lib/fonts/NotoSansDevanagari-Regular.ttf' };
let face = null;
function loadFace() {
  face ??= new FontFace(FACE.family, `url(${FACE.url})`).load().then(
    (loaded) => { document.fonts.add(loaded); },
    (error) => { console.error(`[rhymetrain] could not load ${FACE.url}`, error); },
  );
  return face;
}

/**
 * Hindi words written on a see-through strip `wide` by `high` metres: only
 * the browser's own writing of text puts the marks of a Hindi word where they
 * go. `words` are [text, where along the strip 0…1]. `card` paints a rounded
 * card behind each word.
 */
function written(words, wide, high, color, card = '') {
  const H = 160, W = Math.round((H * wide) / high);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const draw = () => {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    for (const [text, where] of words) {
      let size = H * 0.6;
      ctx.font = `${size}px ${FACE.family}, sans-serif`;
      const most = W * (words.length > 1 ? 0.44 : 0.9);
      const is = ctx.measureText(text).width;
      if (is > most) { size *= most / is; ctx.font = `${size}px ${FACE.family}, sans-serif`; }
      if (card) {
        const w = Math.min(W - 8, ctx.measureText(text).width + H * 0.5), x = W * where - w / 2;
        ctx.fillStyle = card;
        ctx.beginPath();
        ctx.roundRect(x, 4, w, H - 8, H * 0.24);
        ctx.fill();
      }
      ctx.fillStyle = color;
      ctx.fillText(text, W * where, H * 0.5 + size * 0.3);
    }
    texture.needsUpdate = true;
  };
  loadFace().then(draw);
  const paint = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false, fog: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), paint);
  mesh.castShadow = false;
  mesh.userData.castShadow = false;
  mesh.renderOrder = 2;
  return mesh;
}

/* ---------------------------------------------------------- the riders -- */
/*
 * Each rider is made facing the child (+z), standing on y = 0, and is given
 * back as { root, pose(now) }. `now` is what it is doing this instant:
 *   u      how far through its little act it is (0: waiting at the left end
 *          of the wagon; 1: where the picture ends)
 *   a, b   a hop, 0…1, of the first thing (the animal) and of the second
 *   call   0…1 while it makes its own noise
 *   T      seconds, for what it does all the time (blinking, breathing)
 */

/** A point on a hop from `from` to `to` (each [x, y]) `high` metres at its top, `k` of the way through it. */
function hopBetween(from, to, high, k) {
  const c = clamp01(k);
  return [mix(from[0], to[0], c), mix(from[1], to[1], c) + Math.sin(c * Math.PI) * high];
}
/** A hop squashes on the way down and stretches on the way up. */
function squash(node, k, much = 0.14) {
  const s = Math.sin(clamp01(k) * Math.PI);
  const land = k > 0.86 && k < 1 ? (1 - Math.abs((k - 0.93) / 0.07)) : 0;
  const y = 1 + s * much * 0.6 - land * much;
  node.scale.set(1 / Math.sqrt(y), y, 1 / Math.sqrt(y));
}

/** A cat on a mat. */
function catAndMat(paint, seed) {
  const root = new THREE.Group();
  const COAT = '#f0953f', STRIPE = '#c9651b', PALE = '#fff4e2', PINK = '#f58fa2';

  // The mat: a thick woven mat with stripes across it and a fringe at each end; its free end can lift.
  const MAT = { x: 0.19, long: 1.22, deep: 0.56, thick: 0.065 };
  const stripes = ['#e8472b', '#ffd43b', '#2f9e44', '#1c7ed6', '#ffd43b', '#e8472b', '#2f9e44', '#ffd43b', '#1c7ed6'];
  const strip = MAT.long / stripes.length;
  const piece = (from, to) => {
    const parts = [];
    for (let i = from; i < to; i += 1) {
      parts.push(P(block(strip + 0.004, MAT.thick, MAT.deep, 0.02), stripes[i], [(i + 0.5) * strip, MAT.thick / 2, 0], { shade: [0.9, 1.04] }));
    }
    return parts;
  };
  const fringe = (x, way) => {
    const parts = [];
    for (let i = 0; i < 9; i += 1) parts.push(P(cyl(0.011, 0.011, 0.09, 6), PALE, [x + way * 0.04, 0.03, -MAT.deep / 2 + 0.035 + i * ((MAT.deep - 0.07) / 8)], { rz: way * -1.25 }));
    return parts;
  };
  const mat = new THREE.Group();
  mat.position.set(MAT.x - MAT.long / 2, 0, 0.02);
  const FREE = 6; // the stripes from here on are the end that lifts
  mat.add(made([...piece(0, FREE), ...fringe(0, -1)], paint));
  const flap = new THREE.Group();
  flap.position.set(FREE * strip, 0, 0);
  const flapMesh = made([...piece(FREE, stripes.length), ...fringe(MAT.long, 1)], paint);
  flapMesh.position.x = -FREE * strip;
  flap.add(flapMesh);
  mat.add(flap);
  root.add(mat);

  // The cat: round and soft, sitting, the same cat as the one in "Animals and their young ones".
  const cat = new THREE.Group();
  const k = 0.98;
  const body = made([
    P(ball(), COAT, [0, 0.28, -0.03], { sx: 0.54, sy: 0.56, sz: 0.54 }),
    P(ball(), COAT, [0, 0.42, 0.01], { sx: 0.42, sy: 0.4, sz: 0.42 }),
    ...[-1, 1].flatMap((s) => [
      P(ball(), COAT, [s * 0.18, 0.15, -0.03], { sx: 0.27, sy: 0.3, sz: 0.36 }),
      P(ball(), PALE, [s * 0.185, 0.035, 0.13], { sx: 0.13, sy: 0.07, sz: 0.2 }),
      P(cyl(0.05, 0.058, 0.26), COAT, [s * 0.085, 0.17, 0.185]),
      P(ball(), COAT, [s * 0.085, 0.3, 0.178], { sx: 0.104, sy: 0.13, sz: 0.11 }),
      P(ball(), PALE, [s * 0.085, 0.04, 0.215], { sx: 0.135, sy: 0.085, sz: 0.17 }),
    ]),
    P(ball(), PALE, [0, 0.4, 0.105], { sx: 0.25, sy: 0.34, sz: 0.25 }),
    P(ball(), PALE, [0, 0.5, 0.15], { sx: 0.2, sy: 0.13, sz: 0.15 }),
  ], paint);
  cat.add(body);
  const way = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0.02), new THREE.Vector3(0.17, 0, -0.03), new THREE.Vector3(0.31, -0.01, 0.12),
    new THREE.Vector3(0.33, 0, 0.3), new THREE.Vector3(0.25, 0.03, 0.43),
  ]);
  const end = way.getPoint(1);
  const tail = made([
    P(new THREE.TubeGeometry(way, 30, 0.048, 10), COAT),
    P(ball(), PALE, [end.x, end.y, end.z], { sx: 0.108, sy: 0.108, sz: 0.13 }),
  ], paint);
  tail.position.set(0, 0.07, -0.25);
  cat.add(tail);
  const head = new THREE.Group();
  head.position.set(0, 0.56, 0.05);
  head.add(made([
    P(ball(0.5, 28, 20), COAT, [0, 0.17, 0.02], { sx: 0.47, sy: 0.41, sz: 0.42 }),
    ...[-1, 1].flatMap((e) => [
      P(cone(0.078, 0.17), COAT, [e * 0.15, 0.375, 0], { rz: -e * 0.3, rx: -0.12, sz: 0.6 }),
      P(cone(0.05, 0.115, 12), PINK, [e * 0.148, 0.365, 0.022], { rz: -e * 0.3, rx: -0.12, sz: 0.45 }),
      P(ball(), PALE, [e * 0.052, 0.1, 0.2], { sx: 0.125, sy: 0.1, sz: 0.1 }),
      P(ball(), COAT, [e * 0.135, 0.115, 0.03], { sx: 0.24, sy: 0.2, sz: 0.3 }),
      P(arc(0.024, 0.0052, Math.PI, 10), INK, [e * 0.024, 0.099, 0.246], { rz: Math.PI, shade: [1, 1] }),
      ...[-1, 0, 1].map((up) => P(cyl(0.0035, 0.002, 0.17, 5), '#fffaf0', [e * 0.165, 0.103 + up * 0.016, 0.2], { rz: e * (Math.PI / 2 + up * 0.2), ry: e * 0.22 })),
    ]),
    P(ball(), PALE, [0, 0.07, 0.185], { sx: 0.085, sy: 0.07, sz: 0.09 }),
    P(ball(), PINK, [0, 0.128, 0.247], { sx: 0.046, sy: 0.032, sz: 0.03 }),
    ...[-0.06, 0, 0.06].map((x) => P(ball(0.5, 10, 8), STRIPE, [x, x ? 0.343 : 0.35, x ? 0.122 : 0.127], { sx: 0.03, sy: 0.03, sz: x ? 0.095 : 0.12, rx: 0.52 })),
  ], paint));
  const open = new THREE.Group();
  open.position.set(0, 0.195, 0.19);
  open.add(made([-1, 1].flatMap((e) => [
    P(ball(), '#7cc36a', [e * 0.098, 0, 0], { sx: 0.1, sy: 0.108, sz: 0.06, shade: [1, 1] }),
    P(ball(), INK, [e * 0.098, 0, 0.012], { sx: 0.068, sy: 0.082, sz: 0.05, shade: [1, 1] }),
    P(ball(0.5, 8, 6), WHITE, [e * 0.098 - 0.016, 0.022, 0.034], { sx: 0.026, sy: 0.026, sz: 0.014, shade: [1.3, 1.3] }),
  ]), paint, false));
  const shut = made([-1, 1].map((e) => P(arc(0.036, 0.0075, Math.PI, 12), INK, [e * 0.098, 0.183, 0.215], { shade: [1, 1] })), paint, false);
  // Its mouth, open to mew: a small dark round under its nose.
  const mew = made([P(ball(), '#7a2b2b', [0, 0, 0], { sx: 0.05, sy: 0.055, sz: 0.03, shade: [1, 1] })], paint, false);
  mew.position.set(0, 0.078, 0.238);
  head.add(open, shut, mew);
  cat.add(head);
  cat.scale.setScalar(k);
  root.add(cat);

  const START = [-0.66, 0], MID = [-0.38, 0], END = [MAT.x - 0.3, MAT.thick];
  return {
    root,
    pose({ u, a, b, call, T }) {
      // Two hops: along the deck, then up onto the mat. Then it turns to the child and settles, eyes shut, pleased.
      let at = START, yaw = 0.5, hop = 0;
      if (u < 0.45) { at = hopBetween(START, MID, 0.12, u / 0.45); hop = u / 0.45; } else if (u < 0.9) { at = hopBetween(MID, END, 0.16, (u - 0.45) / 0.45); hop = (u - 0.45) / 0.45; } else at = END;
      if (u <= 0) hop = 0;
      const settled = smooth((u - 0.9) / 0.1);
      yaw = mix(u > 0 ? 0.75 : 0.35, -0.12, settled);
      cat.position.set(at[0], at[1] + a * 0.09, 0.03);
      cat.rotation.y = yaw;
      squash(body, hop);
      const snug = settled * (1 - a);
      body.scale.y *= 1 - snug * 0.05;
      tail.rotation.y = Math.sin(((T + seed) / 2.2) * TURN) * 0.14;
      head.rotation.set(Math.sin((T + seed) * 0.9) * 0.03 - call * 0.16, Math.sin((T + seed) * 0.6) * 0.06 * (1 - a), Math.sin(a * Math.PI) * 0.12);
      // Pleased, its eyes shut into two smiles for a moment when it has settled and when its word is said.
      const pleased = a > 0.15 || call > 0.2;
      shut.visible = pleased;
      open.visible = !pleased;
      blink(open, T, seed);
      mew.scale.setScalar(Math.max(0.001, call));
      mew.visible = call > 0.02;
      // The free end of the mat lifts and falls when the mat is named.
      flap.rotation.z = b * 0.75;
      mat.position.y = b * 0.035;
    },
  };
}

/** A frog on a log. */
function frogAndLog(paint, seed) {
  const root = new THREE.Group();
  const GREEN = '#57b947', DEEP = '#3d9a3a', BELLY = '#eef8c9';
  const BARK = '#a8754a', RIDGE = '#8a5c38', CUT = '#f3dcae';

  // The log: lying along the wagon, turned a little so that its cut end with its rings is seen; a stub with a leaf on it.
  const LOG = { x: 0.26, r: 0.2, long: 1.16 };
  const log = new THREE.Group();
  log.position.set(LOG.x, LOG.r, 0);
  const lying = new THREE.Group();
  lying.rotation.y = -0.3;
  const logParts = [
    P(barrel(LOG.r, LOG.long, 22), BARK, [0, 0, 0], { shade: [0.78, 1.06] }),
    P(disc(LOG.r - 0.012, 0.012, 22), CUT, [LOG.long / 2 + 0.002, 0, 0], { ry: Math.PI / 2, shade: [1, 1] }),
    P(arc(0.12, 0.007, TURN, 22), RIDGE, [LOG.long / 2 + 0.01, 0, 0], { ry: Math.PI / 2, shade: [1, 1] }),
    P(arc(0.06, 0.007, TURN, 16), RIDGE, [LOG.long / 2 + 0.01, 0, 0], { ry: Math.PI / 2, shade: [1, 1] }),
    P(disc(LOG.r - 0.012, 0.012, 22), CUT, [-LOG.long / 2 - 0.002, 0, 0], { ry: Math.PI / 2, shade: [1, 1] }),
    // A cut stub on top, near the right end, and a leaf on it.
    P(cyl(0.05, 0.062, 0.16, 12), BARK, [0.34, LOG.r + 0.05, -0.02], { rz: -0.35 }),
    P(cyl(0.046, 0.046, 0.008, 12), CUT, [0.368, LOG.r + 0.128, -0.02], { rz: -0.35, shade: [1, 1] }),
    P(ball(), '#69c15b', [0.45, LOG.r + 0.16, 0.0], { sx: 0.17, sy: 0.03, sz: 0.09, rz: 0.5 }),
    // A knot on the side the child sees.
    P(arc(0.05, 0.012, TURN, 14), RIDGE, [-0.12, 0.02, LOG.r - 0.004], { shade: [1, 1] }),
  ];
  for (let i = 0; i < 7; i += 1) {
    const turn = -0.5 + i * 0.36, long = 0.3 + ((i * 37) % 5) * 0.08, x = -0.42 + ((i * 53) % 7) * 0.12;
    logParts.push(P(box(long, 0.012, 0.012), RIDGE, [x, Math.cos(turn) * (LOG.r + 0.001), Math.sin(turn) * (LOG.r + 0.001)], { shade: [1, 1] }));
  }
  lying.add(made(logParts, paint));
  log.add(lying);
  root.add(log);

  // The frog: squat and round, big eyes on top of its head, a wide smile.
  const frog = new THREE.Group();
  const body = new THREE.Group();
  body.add(made([
    P(ball(), GREEN, [0, 0.25, 0], { sx: 0.62, sy: 0.46, sz: 0.56 }),
    P(ball(), GREEN, [0, 0.42, 0.08], { sx: 0.56, sy: 0.36, sz: 0.46 }),
    P(ball(), BELLY, [0, 0.2, 0.17], { sx: 0.46, sy: 0.34, sz: 0.3 }),
    ...[-1, 1].flatMap((s) => [
      P(ball(0.11, 16, 12), GREEN, [s * 0.15, 0.6, 0.12]),
      P(ball(), GREEN, [s * 0.3, 0.14, -0.05], { sx: 0.22, sy: 0.22, sz: 0.36, ry: s * 0.5 }),
      P(ball(), DEEP, [s * 0.36, 0.03, 0.14], { sx: 0.2, sy: 0.055, sz: 0.28, ry: s * 0.3 }),
      P(cyl(0.045, 0.05, 0.26, 10), GREEN, [s * 0.18, 0.13, 0.25], { rz: s * 0.18 }),
      P(ball(), DEEP, [s * 0.2, 0.022, 0.32], { sx: 0.14, sy: 0.045, sz: 0.16 }),
      P(ball(0.5, 8, 6), INK, [s * 0.04, 0.5, 0.3], { sx: 0.016, sy: 0.016, sz: 0.01, shade: [1, 1] }),
      P(ball(), '#f7a8a0', [s * 0.24, 0.4, 0.24], { sx: 0.07, sy: 0.05, sz: 0.03, shade: [1, 1] }),
    ]),
    P(arc(0.17, 0.012, Math.PI * 0.8, 16), INK, [0, 0.47, 0.262], { rz: Math.PI + Math.PI * 0.1, rx: 0.25, shade: [1, 1] }),
    P(ball(), DEEP, [-0.12, 0.43, -0.1], { sx: 0.12, sy: 0.05, sz: 0.1 }),
    P(ball(), DEEP, [0.1, 0.38, -0.2], { sx: 0.1, sy: 0.05, sz: 0.09 }),
  ], paint));
  // Its eyes: white, with a dark middle and a spark. They are shut by squashing them.
  const eyes = made([-1, 1].flatMap((s) => [
    P(ball(0.085, 14, 10), WHITE, [s * 0.15, 0, 0], { shade: [1.1, 1.1] }),
    P(ball(0.05, 12, 8), INK, [s * 0.15, 0.004, 0.058], { sz: 0.7, shade: [1, 1] }),
    P(ball(0.018, 8, 6), WHITE, [s * 0.15 - 0.016, 0.022, 0.092], { shade: [1.3, 1.3] }),
  ]), paint, false);
  eyes.position.set(0, 0.62, 0.17);
  // The bag under its chin, which swells when it croaks.
  const throat = made([P(ball(), BELLY, [0, 0, 0], { sx: 0.24, sy: 0.16, sz: 0.16 })], paint, false);
  throat.position.set(0, 0.27, 0.27);
  body.add(eyes, throat);
  frog.add(body);
  frog.scale.setScalar(0.8);
  root.add(frog);

  const START = [-0.62, 0], MID = [-0.4, 0], END = [LOG.x - 0.3, LOG.r * 2 - 0.035];
  return {
    root,
    pose({ u, a, b, call, T }) {
      let at = START, hop = 0;
      if (u < 0.38) { at = hopBetween(START, MID, 0.17, u / 0.38); hop = u / 0.38; } else if (u < 0.92) { at = hopBetween(MID, END, 0.2, (u - 0.38) / 0.54); hop = (u - 0.38) / 0.54; } else at = END;
      if (u <= 0) hop = 0;
      const on = u >= 0.92 ? 1 : 0;
      log.position.y = LOG.r + b * 0.04;
      log.rotation.z = Math.sin(b * Math.PI) * 0.03;
      frog.position.set(at[0], at[1] + a * 0.1 + on * b * 0.04, 0.04);
      frog.rotation.y = mix(u > 0 ? 0.7 : 0.3, -0.1, smooth((u - 0.86) / 0.14));
      squash(body, a > 0 ? a * 0.5 : hop, 0.2);
      blink(eyes, T, seed);
      const croak = call > 0 ? 0.5 + 0.5 * Math.sin(T * 9) : 0;
      throat.scale.setScalar(1 + call * croak * 0.9 + Math.sin(T * 2.2 + seed) * 0.04);
    },
  };
}

/** A goat in a boat. */
function goatAndBoat(paint, seed) {
  const root = new THREE.Group();
  const COAT = '#fdf6ea', TAN = '#d9a86c', HORN = '#8d7355', HOOF = '#5b4636';
  const HULL = '#e03131', RIM = '#fff4e2', SEA = '#74c0fc', FOAM = '#c5e4fd';

  // The water the boat is in: a slab of blue with a wavy edge towards the child.
  // The boat is at the right end of the wagon: at the left end there is room for the goat to stand before it jumps.
  const BOAT = { x: 0.3, long: 0.84 };
  const sea = [P(block(1.26, 0.07, 0.58, 0.03), SEA, [BOAT.x - 0.03, 0.035, 0])];
  for (let i = 0; i < 7; i += 1) sea.push(P(ball(), FOAM, [BOAT.x - 0.58 + i * 0.185, 0.062, 0.2 + (i % 2) * 0.05], { sx: 0.2, sy: 0.05, sz: 0.1 }));
  root.add(made(sea, paint));

  // The boat: a painted wooden hull, its bow to the left, a white rim, a mast with a little sail and a flag at its stern.
  const boat = new THREE.Group();
  boat.position.set(BOAT.x, 0.05, 0);
  boat.scale.x = BOAT.long;
  const side = new THREE.Shape();
  side.moveTo(-0.72, 0.36);
  side.quadraticCurveTo(-0.6, 0.02, -0.38, 0);
  side.lineTo(0.5, 0);
  side.quadraticCurveTo(0.64, 0.04, 0.68, 0.34);
  side.closePath();
  const rim = new THREE.Shape();
  rim.moveTo(-0.74, 0.39);
  rim.lineTo(-0.705, 0.325);
  rim.lineTo(0.67, 0.305);
  rim.lineTo(0.7, 0.37);
  rim.closePath();
  const sail = new THREE.Shape();
  sail.moveTo(0.435, 0.46);
  sail.lineTo(0.435, 0.98);
  sail.lineTo(0.73, 0.46);
  sail.closePath();
  const flag = new THREE.Shape();
  flag.moveTo(0.41, 1.1);
  flag.lineTo(0.41, 1.0);
  flag.lineTo(0.24, 1.05);
  flag.closePath();
  boat.add(made([
    P(plate(side, 0.5, 0.02), HULL, [0, 0, 0], { shade: [0.8, 1.05] }),
    P(plate(rim, 0.56, 0.008), RIM, [0, 0, 0], { shade: [1, 1] }),
    P(cyl(0.018, 0.022, 0.8, 8), '#8a5c38', [0.41, 0.72, 0]),
    P(plate(sail, 0.012), '#fff9e6', [0, 0, 0], { shade: [0.94, 1.03] }),
    P(plate(flag, 0.012), '#ffd43b', [0, 0, 0], { shade: [1, 1] }),
    // Two round windows painted on its side.
    P(disc(0.05, 0.01, 14), RIM, [-0.25, 0.17, 0.273], { shade: [1, 1] }),
    P(disc(0.05, 0.01, 14), RIM, [0.3, 0.17, 0.273], { shade: [1, 1] }),
  ], paint));
  root.add(boat);

  // The goat: white with tan ears, a long face, two horns swept back, ears that stand out sideways, a beard, and a red collar with a bell.
  const goat = new THREE.Group();
  const body = made([
    P(ball(), COAT, [0, 0.52, -0.05], { sx: 0.36, sy: 0.38, sz: 0.64 }),
    P(ball(), COAT, [0, 0.56, 0.2], { sx: 0.33, sy: 0.36, sz: 0.32 }),
    P(ball(), TAN, [0.0, 0.67, -0.14], { sx: 0.27, sy: 0.1, sz: 0.3 }),
    P(cyl(0.085, 0.125, 0.3, 14), COAT, [0, 0.76, 0.3], { rx: 0.45 }),
    P(arc(0.1, 0.022, TURN, 16), '#e03131', [0, 0.78, 0.31], { rx: Math.PI / 2 + 0.45, shade: [1, 1] }),
    P(ball(0.036, 10, 8), '#ffd43b', [0, 0.705, 0.4], { shade: [1, 1.1] }),
    ...[-1, 1].flatMap((s) => [
      P(cyl(0.045, 0.038, 0.38, 10), COAT, [s * 0.11, 0.19, 0.2]),
      P(cyl(0.045, 0.038, 0.38, 10), COAT, [s * 0.11, 0.19, -0.29]),
      P(cyl(0.05, 0.054, 0.08, 10), HOOF, [s * 0.11, 0.04, 0.2]),
      P(cyl(0.05, 0.054, 0.08, 10), HOOF, [s * 0.11, 0.04, -0.29]),
    ]),
    // A short tail that stands up.
    P(ball(), COAT, [0, 0.74, -0.37], { sx: 0.09, sy: 0.17, sz: 0.09, rx: -0.5 }),
  ], paint);
  goat.add(body);
  const head = new THREE.Group();
  head.position.set(0, 0.98, 0.43);
  head.add(made([
    P(ball(), COAT, [0, 0, 0], { sx: 0.31, sy: 0.32, sz: 0.34 }),
    // Its long face, and a pink nose at the end of it.
    P(ball(), '#fff9ee', [0, -0.09, 0.15], { sx: 0.2, sy: 0.2, sz: 0.36, rx: 0.35 }),
    P(ball(), '#f09a9a', [0, -0.13, 0.315], { sx: 0.085, sy: 0.05, sz: 0.04, shade: [1, 1] }),
    P(arc(0.05, 0.008, Math.PI, 10), INK, [0, -0.175, 0.29], { rz: Math.PI, rx: 0.5, shade: [1, 1] }),
    // Its beard.
    P(cone(0.05, 0.2, 10), '#e6d2ad', [0, -0.3, 0.17], { rx: Math.PI - 0.15 }),
    ...[-1, 1].flatMap((s) => [
      // A horn: it rises from the top of the head and sweeps back.
      P(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.07, 0.1, -0.02), new THREE.Vector3(s * 0.09, 0.26, -0.07), new THREE.Vector3(s * 0.115, 0.35, -0.19), new THREE.Vector3(s * 0.14, 0.35, -0.33),
      ]), 12, 0.032, 8), HORN, [0, 0, 0], { shade: [0.8, 1.08] }),
      P(ball(0.032, 8, 6), HORN, [s * 0.14, 0.35, -0.33]),
      // An ear: a leaf that stands out sideways.
      P(ball(), TAN, [s * 0.25, 0.0, -0.03], { sx: 0.27, sy: 0.075, sz: 0.14, rz: -s * 0.28 }),
      P(ball(), '#f7c9c0', [s * 0.25, 0.0, 0.0], { sx: 0.19, sy: 0.04, sz: 0.11, rz: -s * 0.28, shade: [1, 1] }),
      P(ball(), '#ffb3b3', [s * 0.1, -0.1, 0.22], { sx: 0.055, sy: 0.04, sz: 0.03, shade: [1, 1] }),
    ]),
  ], paint));
  const eyes = eyesOf(paint, 0.105, 0.036);
  eyes.position.set(0, 0.04, 0.138);
  const bleat = made([P(ball(), '#7a2b2b', [0, 0, 0], { sx: 0.07, sy: 0.06, sz: 0.03, shade: [1, 1] })], paint, false);
  bleat.position.set(0, -0.185, 0.275);
  head.add(eyes, bleat);
  goat.add(head);
  goat.scale.setScalar(0.7);
  root.add(goat);

  const START = [-0.62, 0], END = [BOAT.x - 0.2, 0.08];
  return {
    root,
    pose({ u, a, b, call, T }) {
      // The boat rocks on its water all the time, and hard when the goat lands in it and when it is named.
      const landed = clamp01((u - 0.72) / 0.28);
      const jolt = u > 0.72 && u < 1 ? (1 - landed) : 0;
      const rock = Math.sin(((T + seed) / 2.4) * TURN) * 0.035 + Math.sin(T * 7) * 0.07 * jolt + Math.sin(b * Math.PI * 2) * 0.1;
      boat.rotation.z = rock;
      boat.position.y = 0.05 + Math.sin(((T + seed) / 1.7) * TURN) * 0.012 - jolt * 0.035 + b * 0.05;
      // One jump, from the deck into the boat.
      const k = clamp01((u - 0.12) / 0.6);
      const at = u <= 0.12 ? START : hopBetween(START, END, 0.27, k);
      const leap = u > 0.12 && u < 0.72 ? Math.sin(k * Math.PI) : 0;
      const inBoat = u >= 0.72 ? 1 : 0;
      goat.position.set(at[0], at[1] + a * 0.07 + inBoat * (boat.position.y - 0.05), 0.02);
      // It waits facing the child, turns to the boat to jump, and stands in it side on.
      goat.rotation.set(0, mix(mix(0.55, 1.25, smooth(u / 0.2)), 0.95, smooth((u - 0.7) / 0.3)), 0);
      goat.rotation.z = inBoat * rock * 0.8;
      const crouch = u > 0 && u < 0.12 ? Math.sin((u / 0.12) * Math.PI) : 0;
      body.scale.set(1, 1 - crouch * 0.1, 1);
      head.rotation.set(leap * 0.45 - call * 0.3 - Math.sin(a * Math.PI) * 0.18 + Math.sin((T + seed) * 0.8) * 0.03, mix(-0.3, -0.62, smooth(u / 0.2)) + Math.sin((T + seed) * 0.5) * 0.08, 0);
      blink(eyes, T, seed);
      bleat.scale.setScalar(Math.max(0.001, call));
      bleat.visible = call > 0.02;
    },
  };
}

/** A bee in a tree. */
function beeAndTree(paint, seed) {
  const root = new THREE.Group();
  const LEAF = '#63bd55', LEAF2 = '#7fcf68', LEAF3 = '#4fa847', TRUNK = '#9b6a43';
  const YELLOW = '#ffd43b', BAND = '#3b2a1a';

  // The tree: a short trunk in a patch of grass and a round crown, with blossom and three red apples.
  const TREE = { x: 0.44 };
  const CROWN = 0.4;
  const tree = new THREE.Group();
  tree.position.set(TREE.x, 0, -0.02);
  tree.add(made([
    P(cyl(0.3, 0.33, 0.035, 20), '#a8dc8a', [0, 0.018, 0]),
    P(cyl(0.065, 0.11, 0.46, 12), TRUNK, [0, 0.23, 0], { shade: [0.8, 1.05] }),
    P(cyl(0.03, 0.045, 0.2, 8), TRUNK, [0.1, 0.38, 0.02], { rz: -0.8 }),
  ], paint));
  const crown = new THREE.Group();
  crown.position.set(0, CROWN, 0);
  crown.scale.setScalar(0.96);
  const crownParts = [
    P(ball(0.33, 18, 14), LEAF, [0, 0.36, 0], { lumpy: 0.07, shade: [0.74, 1.08] }),
    P(ball(0.26, 16, 12), LEAF3, [-0.25, 0.22, 0.03], { lumpy: 0.07, shade: [0.74, 1.08] }),
    P(ball(0.27, 16, 12), LEAF, [0.25, 0.24, 0], { lumpy: 0.07, shade: [0.74, 1.08] }),
    P(ball(0.22, 16, 12), LEAF2, [0.03, 0.6, 0.02], { lumpy: 0.07, shade: [0.8, 1.1] }),
    P(ball(0.2, 14, 10), LEAF2, [-0.12, 0.42, 0.2], { lumpy: 0.07, shade: [0.8, 1.1] }),
  ];
  for (const [x, y, z] of [[0.2, 0.44, 0.24], [0.33, 0.2, 0.2], [0.02, 0.2, 0.31]]) {
    crownParts.push(P(ball(0.055, 12, 10), '#e03131', [x, y, z], { shade: [0.85, 1.1] }));
    crownParts.push(P(cyl(0.005, 0.005, 0.04, 5), TRUNK, [x, y + 0.065, z]));
  }
  // The blossom the bee comes to, on the side of the crown towards the child, and a few more.
  for (const [x, y, z, r] of [[-0.4, 0.25, 0.2, 0.062], [0.12, 0.66, 0.2, 0.04], [-0.02, 0.5, 0.33, 0.04], [0.4, 0.38, 0.14, 0.04]]) {
    for (let i = 0; i < 5; i += 1) {
      const turn = (i / 5) * TURN;
      crownParts.push(P(ball(r * 0.6, 8, 6), '#ffc9de', [x + Math.cos(turn) * r * 0.8, y + Math.sin(turn) * r * 0.8, z], { sz: 0.5, shade: [1, 1.05] }));
    }
    crownParts.push(P(ball(r * 0.5, 8, 6), '#ffd43b', [x, y, z + r * 0.3], { shade: [1, 1] }));
  }
  const leaves = made(crownParts, paint);
  crown.add(leaves);
  tree.add(crown);
  root.add(tree);

  // The bee: round and furry, in yellow and dark bands, a big kind face, two feelers and two wings.
  const bee = new THREE.Group();
  const body = new THREE.Group();
  body.add(made([
    P(ball(), YELLOW, [0, 0, -0.13], { sx: 0.3, sy: 0.28, sz: 0.38 }),
    P(arc(0.142, 0.03, TURN, 18), BAND, [0, 0, -0.1], { sy: 0.93, shade: [1, 1] }),
    P(arc(0.128, 0.03, TURN, 18), BAND, [0, 0, -0.22], { sy: 0.93, shade: [1, 1] }),
    P(cone(0.03, 0.09, 8), BAND, [0, 0, -0.35], { rx: -Math.PI / 2 }),
    P(ball(0.165, 18, 14), '#ffe066', [0, 0.04, 0.12]),
    P(arc(0.052, 0.009, Math.PI, 12), INK, [0, 0.0, 0.272], { rz: Math.PI, rx: 0.1, shade: [1, 1] }),
    ...[-1, 1].flatMap((s) => [
      P(ball(), '#ff9fb0', [s * 0.105, -0.005, 0.235], { sx: 0.06, sy: 0.04, sz: 0.03, shade: [1, 1] }),
      P(cyl(0.007, 0.007, 0.15, 6), BAND, [s * 0.07, 0.24, 0.16], { rz: -s * 0.35, rx: 0.3 }),
      P(ball(0.024, 8, 6), BAND, [s * 0.096, 0.305, 0.183], { shade: [1, 1] }),
      P(cyl(0.008, 0.008, 0.12, 5), BAND, [s * 0.1, -0.15, -0.05], { rz: s * 0.4 }),
      P(cyl(0.008, 0.008, 0.12, 5), BAND, [s * 0.1, -0.15, -0.18], { rz: s * 0.4 }),
    ]),
  ], paint));
  const eyes = eyesOf(paint, 0.07, 0.042);
  eyes.position.set(0, 0.075, 0.248);
  body.add(eyes);
  // Its wings are a little see-through, and have a paint of their own.
  const wingPaint = new THREE.MeshStandardMaterial({ color: '#eaf6ff', roughness: 0.3, metalness: 0, transparent: true, opacity: 0.82, side: THREE.DoubleSide });
  const wings = [-1, 1].map((s) => {
    const wing = new THREE.Group();
    wing.position.set(s * 0.07, 0.12, -0.08);
    const blade = new THREE.Mesh(ball(0.5, 14, 8), wingPaint);
    blade.scale.set(0.3, 0.02, 0.19);
    blade.position.set(s * 0.15, 0, 0);
    blade.castShadow = false;
    blade.userData.castShadow = false;
    wing.add(blade);
    body.add(wing);
    return wing;
  });
  bee.add(body);
  bee.scale.setScalar(0.8);
  root.add(bee);

  // It flies once round the crown (in front of it, round its right side, behind it) and comes down on the big blossom.
  const blossom = new THREE.Vector3(TREE.x - 0.52, CROWN + 0.33, 0.34);
  const START = new THREE.Vector3(-0.62, 0.5, 0.12);
  const flight = new THREE.CatmullRomCurve3([
    START, new THREE.Vector3(-0.2, 0.86, 0.44), new THREE.Vector3(TREE.x + 0.05, 0.98, 0.56), new THREE.Vector3(TREE.x + 0.56, 0.9, 0.18),
    new THREE.Vector3(TREE.x + 0.2, 0.96, -0.44), new THREE.Vector3(TREE.x - 0.5, 0.92, -0.22), new THREE.Vector3(TREE.x - 0.62, 0.82, 0.3), blossom,
  ]);
  const at = new THREE.Vector3(), ahead = new THREE.Vector3();
  return {
    root, wingPaint,
    pose({ u, a, b, call, T }) {
      const k = smooth(clamp01((u - 0.04) / 0.9));
      flight.getPoint(k, at);
      const flying = u > 0.04 && u < 0.94;
      let yaw = u >= 0.94 ? 0.1 : 0.5;
      if (flying) { flight.getPoint(Math.min(1, k + 0.02), ahead); yaw = Math.atan2(ahead.x - at.x, ahead.z - at.z) * 0.75; }
      const hover = Math.sin((T + seed) * 3.1) * (u >= 0.94 ? 0.012 : 0.03);
      const buzz = call * Math.sin(T * 30) * 0.02;
      bee.position.set(at.x + buzz, at.y + hover + Math.sin(a * Math.PI) * 0.16, at.z);
      bee.rotation.set(flying ? 0.2 : 0, yaw, Math.sin(a * TURN) * 0.4);
      const fast = flying || a > 0 || call > 0.1 ? 46 : (u >= 0.94 ? 9 : 34);
      const wide = flying || a > 0 || call > 0.1 ? 0.7 : (u >= 0.94 ? 0.25 : 0.6);
      wings.forEach((wing, i) => { wing.rotation.z = (i ? 1 : -1) * (0.3 + Math.sin(T * fast) * wide); });
      blink(eyes, T, seed);
      // The crown shakes its leaves when the tree is named.
      crown.scale.set(1 + b * 0.07, 1 - b * 0.09, 1 + b * 0.07);
      crown.rotation.z = Math.sin(b * TURN) * 0.07 + Math.sin((T + seed) * 0.7) * 0.012;
    },
  };
}

/** A mouse in a house. */
function mouseAndHouse(paint, seed) {
  const root = new THREE.Group();
  const WALL = '#fff1d2', ROOF = '#e8503a', TRIM = '#8a5c38', DARKIN = '#4a3327';
  const FUR = '#c7bbb0', BELLY = '#f8efe6', PINK = '#f6a5b6';

  // The house: four walls with a real doorway and a real window in the front one, a red roof, a chimney.
  const H = { x: 0.38, wide: 0.98, high: 0.68, deep: 0.56, door: [-0.37, -0.05, 0.47], pane: [0.08, 0.42, 0.2, 0.6], wall: 0.04 };
  const house = new THREE.Group();
  house.position.set(H.x, 0, -0.02);
  const front = H.deep / 2 - H.wall / 2;
  const slab = (x0, x1, y0, y1) => P(box(x1 - x0, y1 - y0, H.wall), WALL, [(x0 + x1) / 2, (y0 + y1) / 2, front], { shade: [0.92, 1.03] });
  const [dx0, dx1, dh] = H.door, [wx0, wx1, wy0, wy1] = H.pane;
  const walls = [
    slab(-H.wide / 2, dx0, 0, H.high), slab(dx0, dx1, dh, H.high), slab(dx1, wx0, 0, H.high),
    slab(wx0, wx1, 0, wy0), slab(wx0, wx1, wy1, H.high), slab(wx1, H.wide / 2, 0, H.high),
    P(box(H.wall, H.high, H.deep), WALL, [-H.wide / 2 + H.wall / 2, H.high / 2, 0], { shade: [0.86, 1.0] }),
    P(box(H.wall, H.high, H.deep), WALL, [H.wide / 2 - H.wall / 2, H.high / 2, 0], { shade: [0.86, 1.0] }),
    // Inside it is dark: a dark back wall and a dark floor.
    P(box(H.wide - 0.02, H.high, 0.03), DARKIN, [0, H.high / 2, -H.deep / 2 + 0.015], { shade: [1, 1] }),
    P(box(H.wide - 0.02, 0.012, H.deep - 0.02), DARKIN, [0, 0.006, 0], { shade: [1, 1] }),
    // The frames of the door and of the window, and a sill.
    P(box(0.03, dh, 0.06), TRIM, [dx0 - 0.005, dh / 2, front + 0.012]),
    P(box(0.03, dh, 0.06), TRIM, [dx1 + 0.005, dh / 2, front + 0.012]),
    P(box(dx1 - dx0 + 0.07, 0.035, 0.06), TRIM, [(dx0 + dx1) / 2, dh + 0.012, front + 0.012]),
    P(box(wx1 - wx0 + 0.08, 0.035, 0.09), '#ffffff', [(wx0 + wx1) / 2, wy0 - 0.012, front + 0.03], { shade: [0.95, 1.02] }),
    P(box(0.026, wy1 - wy0 + 0.03, 0.05), '#ffffff', [wx0 - 0.008, (wy0 + wy1) / 2, front + 0.01], { shade: [0.95, 1.02] }),
    P(box(0.026, wy1 - wy0 + 0.03, 0.05), '#ffffff', [wx1 + 0.008, (wy0 + wy1) / 2, front + 0.01], { shade: [0.95, 1.02] }),
    P(box(wx1 - wx0 + 0.06, 0.026, 0.05), '#ffffff', [(wx0 + wx1) / 2, wy1 + 0.008, front + 0.01], { shade: [0.95, 1.02] }),
    // A doorstep.
    P(box(dx1 - dx0 + 0.1, 0.03, 0.1), '#d9cbb8', [(dx0 + dx1) / 2, 0.015, front + 0.06]),
  ];
  house.add(made(walls, paint));
  const gable = new THREE.Shape();
  gable.moveTo(-H.deep / 2 - 0.09, 0);
  gable.lineTo(0, 0.36);
  gable.lineTo(H.deep / 2 + 0.09, 0);
  gable.closePath();
  const roofShape = plate(gable, H.wide + 0.16, 0.012).rotateY(Math.PI / 2);
  const roof = made([
    P(roofShape, ROOF, [0, 0, 0], { shade: [0.82, 1.06] }),
    P(box(0.13, 0.24, 0.13), '#d9cbb8', [0.28, 0.27, -0.08]),
    P(box(0.16, 0.04, 0.16), ROOF, [0.28, 0.4, -0.08]),
  ], paint);
  roof.position.y = H.high;
  house.add(roof);
  root.add(house);

  // The mouse: small and round, sitting up, with big round ears, a pink nose and a long tail.
  const mouse = new THREE.Group();
  const curl = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.05, -0.13), new THREE.Vector3(0.14, 0.02, -0.24), new THREE.Vector3(0.3, 0.02, -0.14), new THREE.Vector3(0.36, 0.05, 0.03), new THREE.Vector3(0.3, 0.11, 0.12),
  ]);
  const body = made([
    P(ball(), FUR, [0, 0.2, 0], { sx: 0.34, sy: 0.4, sz: 0.34 }),
    P(ball(), BELLY, [0, 0.18, 0.09], { sx: 0.23, sy: 0.29, sz: 0.2 }),
    P(ball(0.175, 20, 16), FUR, [0, 0.47, 0.04], { sy: 0.94 }),
    P(cone(0.09, 0.17, 14), FUR, [0, 0.44, 0.2], { rx: Math.PI / 2 }),
    P(ball(0.03, 10, 8), PINK, [0, 0.44, 0.29], { shade: [1, 1.05] }),
    P(arc(0.03, 0.006, Math.PI, 8), INK, [0, 0.41, 0.213], { rz: Math.PI, rx: 0.5, shade: [1, 1] }),
    ...[-1, 1].flatMap((s) => [
      P(ball(), FUR, [s * 0.16, 0.63, 0], { sx: 0.3, sy: 0.3, sz: 0.07 }),
      P(ball(), PINK, [s * 0.16, 0.63, 0.018], { sx: 0.21, sy: 0.21, sz: 0.05, shade: [1, 1.04] }),
      P(ball(0.035, 8, 6), PINK, [s * 0.1, 0.27, 0.17], { shade: [1, 1.04] }),
      P(ball(), PINK, [s * 0.1, 0.025, 0.14], { sx: 0.1, sy: 0.045, sz: 0.15, shade: [1, 1.04] }),
      P(ball(), '#f9b9c5', [s * 0.105, 0.4, 0.16], { sx: 0.06, sy: 0.04, sz: 0.03, shade: [1, 1] }),
      ...[-1, 1].map((up) => P(cyl(0.003, 0.002, 0.14, 5), '#fffaf0', [s * 0.11, 0.435 + up * 0.012, 0.22], { rz: s * (Math.PI / 2 + up * 0.18), ry: s * 0.3 })),
    ]),
    P(new THREE.TubeGeometry(curl, 24, 0.013, 6), PINK, [0, 0, 0], { shade: [1, 1.04] }),
  ], paint);
  const eyes = eyesOf(paint, 0.072, 0.03);
  eyes.position.set(0, 0.51, 0.172);
  mouse.add(body, eyes);
  mouse.scale.setScalar(0.74);
  root.add(mouse);

  // Its way: along the deck to the door, in, across behind the wall, and up to the window to look out.
  const door = H.x + (dx0 + dx1) / 2, pane = H.x + (wx0 + wx1) / 2;
  const WAY = [
    [0.0, [-0.68, 0, 0.14]], [0.42, [door - 0.06, 0, 0.42]], [0.58, [door, 0, 0.16]], [0.66, [door + 0.02, 0, 0.0]],
    [0.84, [pane, 0, 0.0]], [1, [pane, 0.07, 0.09]],
  ];
  return {
    root,
    pose({ u, a, b, T }) {
      let i = 1;
      while (i < WAY.length - 1 && u > WAY[i][0]) i += 1;
      const [t0, p0] = WAY[i - 1], [t1, p1] = WAY[i];
      const k = clamp01((u - t0) / (t1 - t0));
      const e = i === WAY.length - 1 ? smooth(k) : k;
      const running = u > 0 && u < 0.84;
      const scurry = running ? Math.abs(Math.sin(T * 26)) * 0.025 : 0;
      mouse.position.set(mix(p0[0], p1[0], e), mix(p0[1], p1[1], e) + scurry + Math.sin(a * Math.PI) * 0.06, mix(p0[2], p1[2], e));
      const heading = Math.atan2(p1[0] - p0[0], p1[2] - p0[2]);
      // At the window it leans out, so that its whole face and its ears are seen.
      const lean = i === WAY.length - 1 ? smooth(k) * 0.45 : 0;
      mouse.rotation.set(running ? 0.25 : lean, running ? heading : mix(0.45, 0, clamp01(u)) + Math.sin(a * TURN) * 0.25, 0);
      body.rotation.z = running ? Math.sin(T * 26) * 0.05 : 0;
      blink(eyes, T, seed);
      // The roof hops when the house is named.
      roof.position.y = H.high + b * 0.1;
      roof.rotation.z = Math.sin(b * TURN) * 0.03;
      house.scale.set(1 + b * 0.03, 1 - b * 0.04, 1);
    },
  };
}

/** A duck and a truck. */
function duckAndTruck(paint, seed) {
  const root = new THREE.Group();
  const DOWN = '#ffd43b', BEAK = '#ff922b';
  const CAB = '#339af0', BOX = '#ff922b', TYRE = '#463a35', HUB = '#fff3d9', GLASS = '#d8efff';

  // The truck: a toy lorry, its cab to the left, an open box behind with three bright blocks in it.
  const truck = new THREE.Group();
  truck.position.set(0.36, 0, 0);
  const wheelAt = [[-0.36, 0.115, 0.24], [0.26, 0.115, 0.24], [-0.36, 0.115, -0.24], [0.26, 0.115, -0.24]];
  truck.add(made([
    P(block(1.04, 0.07, 0.4, 0.02), TYRE, [-0.03, 0.17, 0]),
    P(block(0.36, 0.42, 0.5, 0.06), CAB, [-0.28, 0.41, 0]),
    P(block(0.2, 0.2, 0.46, 0.05), CAB, [-0.5, 0.3, 0]),
    P(block(0.2, 0.17, 0.012, 0.004), GLASS, [-0.3, 0.5, 0.252], { shade: [1, 1] }),
    P(block(0.012, 0.17, 0.36, 0.004), GLASS, [-0.462, 0.5, 0], { shade: [1, 1] }),
    P(ball(0.04, 10, 8), '#fff3a6', [-0.6, 0.31, 0.15], { sx: 0.5, shade: [1.1, 1.1] }),
    P(block(0.04, 0.06, 0.5, 0.012), '#e9ecef', [-0.61, 0.21, 0]),
    P(block(0.62, 0.3, 0.52, 0.035), BOX, [0.22, 0.37, 0]),
    P(block(0.64, 0.045, 0.54, 0.02), '#2f9e44', [0.22, 0.5, 0]),
    P(block(0.17, 0.17, 0.17, 0.02), '#e03131', [0.04, 0.6, 0.02], { ry: 0.3 }),
    P(block(0.17, 0.17, 0.17, 0.02), '#ffd43b', [0.24, 0.6, -0.03], { ry: -0.2 }),
    P(block(0.16, 0.16, 0.16, 0.02), '#7950f2', [0.42, 0.59, 0.04], { ry: 0.15 }),
    ...wheelAt.flatMap(([x, y, z]) => [
      P(disc(0.115, 0.08, 20), TYRE, [x, y, z]),
      P(disc(0.062, 0.02, 14), HUB, [x, y, z + Math.sign(z) * 0.036], { shade: [1, 1] }),
    ]),
  ], paint));
  root.add(truck);

  // The duck: yellow and round, an orange beak that opens, two little wings, orange feet.
  const duck = new THREE.Group();
  const body = new THREE.Group();
  body.add(made([
    P(ball(), DOWN, [0, 0.3, -0.02], { sx: 0.42, sy: 0.36, sz: 0.5 }),
    P(ball(), '#ffe680', [0, 0.26, 0.12], { sx: 0.3, sy: 0.26, sz: 0.26 }),
    P(cone(0.09, 0.2, 10), DOWN, [0, 0.42, -0.26], { rx: -0.9 }),
    P(ball(0.2, 20, 16), DOWN, [0, 0.66, 0.08]),
    P(ball(), DOWN, [0, 0.86, 0.04], { sx: 0.05, sy: 0.08, sz: 0.05, rx: -0.5 }),
    P(ball(), BEAK, [0, 0.645, 0.27], { sx: 0.17, sy: 0.05, sz: 0.17, shade: [0.9, 1.05] }),
    ...[-1, 1].flatMap((s) => [
      P(ball(), '#ffab91', [s * 0.13, 0.62, 0.21], { sx: 0.07, sy: 0.05, sz: 0.03, shade: [1, 1] }),
      P(cyl(0.022, 0.022, 0.1, 8), BEAK, [s * 0.1, 0.07, 0.03]),
      P(ball(), BEAK, [s * 0.1, 0.02, 0.1], { sx: 0.15, sy: 0.035, sz: 0.2, shade: [0.9, 1.05] }),
    ]),
  ], paint));
  const eyes = eyesOf(paint, 0.088, 0.034);
  eyes.position.set(0, 0.71, 0.243);
  const jaw = new THREE.Group();
  jaw.position.set(0, 0.628, 0.2);
  jaw.add(made([P(ball(), '#f76707', [0, -0.012, 0.06], { sx: 0.14, sy: 0.035, sz: 0.13, shade: [0.9, 1.05] })], paint, false));
  body.add(eyes, jaw);
  const wings = [-1, 1].map((s) => {
    const wing = new THREE.Group();
    wing.position.set(s * 0.2, 0.42, -0.02);
    const blade = made([P(ball(), '#ffc107', [s * 0.02, -0.12, -0.02], { sx: 0.08, sy: 0.26, sz: 0.3, shade: [0.86, 1.05] })], paint);
    wing.add(blade);
    body.add(wing);
    return wing;
  });
  duck.add(body);
  duck.scale.setScalar(0.9);
  root.add(duck);

  const START = -0.7, END = -0.48;
  return {
    root,
    pose({ u, a, b, call, T }) {
      // It waddles up beside the truck, rocking from foot to foot.
      const going = u > 0 && u < 1;
      const k = smooth(u);
      const waddle = going ? Math.sin(u * Math.PI * 7) : 0;
      duck.position.set(mix(START, END, k), Math.abs(waddle) * 0.025 + Math.sin(a * Math.PI) * 0.12, 0.07);
      duck.rotation.set(0, mix(going ? 0.75 : 0.35, 0.18, smooth((u - 0.85) / 0.15)), waddle * 0.13);
      blink(eyes, T, seed);
      const quack = call > 0 ? 0.5 + 0.5 * Math.sin(T * 13) : 0;
      jaw.rotation.x = call * quack * 0.55 + a * 0.3;
      wings.forEach((wing, i) => { wing.rotation.z = (i ? 1 : -1) * (Math.sin(a * Math.PI) * 1.1 + call * quack * 0.3); });
      // The truck hops on its springs when it is named.
      truck.position.y = Math.sin(b * Math.PI) * 0.075;
      truck.rotation.z = Math.sin(b * TURN) * 0.035;
    },
  };
}

const RIDERS = [catAndMat, frogAndLog, goatAndBoat, beeAndTree, mouseAndHouse, duckAndTruck];

/* ------------------------------------------------------- the component -- */

AFRAME.registerComponent('rhymetrain', {
  schema: {
    plan: { type: 'string', default: '{}' },
  },

  init() {
    this.plan = JSON.parse(this.data.plan || '{}');
    this.page = new THREE.Color(this.plan.page ?? '#ffffff');
    this.group = new THREE.Group();
    this.el.setObject3D('mesh', this.group);
    this.vehicles = [];
    this.called = '';
    this.was = { step: 0, t: 0 };

    this.bank();
    this.mainTrack = this.track(60);
    this.mainTrack.position.y = BANK.top;
    this.group.add(this.mainTrack);
    this.shelf = this.shelfAndTrack();
    this.group.add(this.shelf);
    this.engine();
    (this.plan.pairs ?? []).forEach((pair, i) => this.wagon(pair, i));
    loadOutlines().then((font) => this.type(font), (error) => console.error('[rhymetrain] no letters', error));
    this.el.emit('model-loaded', { format: 'built', model: this.group }, false);
  },

  /** One paint for all of one vehicle, which can be washed towards the page. */
  paint() {
    return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, emissive: this.page.clone(), emissiveIntensity: 0 });
  },

  /** The green bank the track lies on: all the way across the page. */
  bank() {
    const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
    const long = 60;
    const mesh = made([
      P(block(long, 0.08, BANK.deep, 0.035), '#cfeab0', [0, BANK.top - 0.04, 0], { shade: [0.97, 1.02] }),
      P(box(long, BANK.top - 0.05, BANK.deep - 0.03), '#a9d68c', [0, (BANK.top - 0.05) / 2, 0], { shade: [0.8, 1.0] }),
    ], paint, false);
    mesh.receiveShadow = true;
    this.group.add(mesh);
  },

  /** A length of toy track about x = 0: two rails on sleepers, its foot on y = 0. */
  track(long) {
    const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
    const parts = [];
    const count = Math.floor(long / SLEEPER);
    for (let i = 0; i < count; i += 1) parts.push(P(box(0.09, 0.03, 0.5), '#c99a6b', [(i - count / 2 + 0.5) * SLEEPER, 0.015, 0], { shade: [0.94, 1.03] }));
    for (const z of [-0.19, 0.19]) parts.push(P(box(long, RAIL - 0.028, 0.035), '#8c7d77', [0, 0.028 + (RAIL - 0.028) / 2, z], { shade: [0.9, 1.08] }));
    const mesh = made(parts, paint, false);
    mesh.receiveShadow = true;
    const group = new THREE.Group();
    group.add(mesh);
    return group;
  },

  /**
   * The shelf over the bank: a second, narrower strip of green all the way
   * across the page with a track of its own, on which the engine and the
   * first three wagons stand when the whole train is shown small. It comes
   * up out of the bank and goes down into it again.
   */
  shelfAndTrack() {
    const group = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
    const plank = made([
      P(block(60, 0.04, 0.44, 0.018), '#cfeab0', [0, -0.02, 0], { shade: [0.97, 1.02] }),
      P(block(60, 0.035, 0.4, 0.012), '#a9d68c', [0, -0.052, 0], { shade: [0.85, 1.0] }),
    ], paint, false);
    plank.receiveShadow = true;
    group.add(plank);
    this.shelfTrack = this.track(60);
    group.add(this.shelfTrack);
    group.visible = false;
    return group;
  },

  /** A wheel on the side the child sees: a tyre, a painted face, and three pale dots that show it turning. */
  wheel(vehicle, x, r, z, hub) {
    const turning = made([
      P(disc(r, 0.07), DARK, [0, 0, 0]),
      P(disc(r * 0.68, 0.02, 18), hub, [0, 0, 0.03], { shade: [1, 1] }),
      P(disc(r * 0.2, 0.02, 10), CREAM, [0, 0, 0.042], { shade: [1, 1] }),
      ...[0, 1, 2].map((k) => P(disc(r * 0.1, 0.02, 8), CREAM, [Math.cos((k * TURN) / 3) * r * 0.45, Math.sin((k * TURN) / 3) * r * 0.45, 0.042], { shade: [1, 1] })),
    ], vehicle.paint);
    turning.position.set(x, r, z);
    vehicle.group.add(turning);
    vehicle.wheels.push({ turning, r });
  },

  vehicle() {
    const vehicle = { group: new THREE.Group(), paint: this.paint(), wheels: [], hindi: null, rider: null, words: null, sparks: [] };
    this.group.add(vehicle.group);
    this.vehicles.push(vehicle);
    return vehicle;
  },

  engine() {
    const v = this.vehicle();
    const RED = '#e03131', BLUE = '#1c7ed6', GOLD = '#f6b72c', BLACK = '#3c3431';
    const { group, paint } = v;
    const y0 = 0.2;
    group.add(made([
      // What it rolls on, the wheels of its far side, its buffer and its cow-catcher.
      P(block(1.36, 0.08, 0.5, 0.03), DARK, [0.0, y0 - 0.02, 0]),
      P(block(0.16, 0.05, 0.09, 0.02), DARK, [ENGINE.long / 2 + 0.03, y0 - 0.03, 0]),
      P(disc(0.17, 0.07), DARK, [0.4, 0.17, -0.25]),
      P(disc(0.17, 0.07), DARK, [0.02, 0.17, -0.25]),
      P(disc(0.12, 0.07), DARK, [-0.45, 0.12, -0.25]),
      P(block(0.08, 0.16, 0.52, 0.02), RED, [-0.69, 0.2, 0], { rz: 0.5 }),
      // The boiler, its bands, its dark front and its lamp.
      P(barrel(0.27, 0.82, 26), RED, [-0.26, y0 + 0.31, 0], { shade: [0.8, 1.06] }),
      P(barrel(0.277, 0.045, 26), GOLD, [-0.52, y0 + 0.31, 0], { shade: [0.85, 1.06] }),
      P(barrel(0.277, 0.045, 26), GOLD, [-0.02, y0 + 0.31, 0], { shade: [0.85, 1.06] }),
      P(barrel(0.25, 0.05, 26), BLACK, [-0.68, y0 + 0.31, 0]),
      P(ball(0.06, 12, 10), '#fff3a6', [-0.71, y0 + 0.52, 0], { shade: [1.1, 1.1] }),
      // Its chimney and its dome.
      P(cyl(0.095, 0.07, 0.28, 16), BLACK, [-0.47, y0 + 0.7, 0]),
      P(cyl(0.115, 0.1, 0.05, 16), GOLD, [-0.47, y0 + 0.855, 0]),
      P(ball(0.115, 16, 12), GOLD, [-0.12, y0 + 0.57, 0]),
      // The cab, its roof, and the window the driver looks out of.
      P(block(0.52, 0.66, 0.56, 0.06), BLUE, [0.43, y0 + 0.35, 0]),
      P(block(0.66, 0.06, 0.66, 0.025), GOLD, [0.43, y0 + 0.71, 0]),
      P(plate(roundedRect(0.3, 0.27, 0.06), 0.014), '#16324f', [0.43, y0 + 0.44, 0.283], { shade: [1, 1] }),
    ], paint));
    this.wheel(v, 0.4, 0.17, 0.25, RED);
    this.wheel(v, 0.02, 0.17, 0.25, RED);
    this.wheel(v, -0.45, 0.12, 0.25, RED);

    // The driver, looking out: a round smiling face under a blue cap, and a hand that waves.
    const driver = new THREE.Group();
    driver.position.set(0.43, y0 + 0.42, 0.3);
    driver.add(made([
      P(ball(0.105, 18, 14), '#c98d62', [0, 0, 0], { shade: [0.92, 1.04] }),
      P(ball(), BLUE, [0, 0.062, -0.005], { sx: 0.225, sy: 0.13, sz: 0.225, shade: [0.9, 1.05] }),
      P(block(0.17, 0.02, 0.08, 0.008), BLUE, [0, 0.05, 0.1]),
      P(arc(0.042, 0.008, Math.PI, 10), '#8a2f24', [0, -0.025, 0.092], { rz: Math.PI, shade: [1, 1] }),
      ...[-1, 1].map((s) => P(ball(), '#f2a48f', [s * 0.068, -0.02, 0.078], { sx: 0.035, sy: 0.025, sz: 0.02, shade: [1, 1] })),
    ], paint, false));
    const eyes = eyesOf(paint, 0.04, 0.015);
    eyes.position.set(0, 0.012, 0.094);
    driver.add(eyes);
    const hand = new THREE.Group();
    hand.position.set(0.12, -0.1, 0.02);
    hand.add(made([
      P(cyl(0.022, 0.026, 0.15, 8), BLUE, [0, 0.07, 0]),
      P(ball(0.034, 10, 8), '#c98d62', [0, 0.16, 0]),
    ], paint, false));
    driver.add(hand);
    group.add(driver);
    v.driver = { eyes, hand };

    // Steam: round white puffs from the chimney, and at the end of the lesson hearts.
    const steam = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, metalness: 0, emissive: '#ffffff', emissiveIntensity: 0.55 });
    const love = new THREE.MeshStandardMaterial({ color: '#ff6b8a', roughness: 0.6, metalness: 0, emissive: '#ff6b8a', emissiveIntensity: 0.35 });
    v.chimney = new THREE.Vector3(-0.47, y0 + 0.9, 0);
    v.puffs = Array.from({ length: 5 }, () => {
      const puff = new THREE.Mesh(ball(0.5, 12, 10), steam);
      puff.castShadow = false;
      puff.userData.castShadow = false;
      puff.visible = false;
      group.add(puff);
      return puff;
    });
    const heart = plate(heartShape(0.5), 0.12, 0.03);
    v.hearts = Array.from({ length: 6 }, () => {
      const one = new THREE.Mesh(heart, love);
      one.castShadow = false;
      one.userData.castShadow = false;
      one.visible = false;
      group.add(one);
      return one;
    });
  },

  wagon(pair, index) {
    const v = this.vehicle();
    const { group, paint } = v;
    const colour = pair.color;
    const deep = `#${new THREE.Color(colour).multiplyScalar(0.72).getHexString()}`;
    const { long, deep: across, deck, body, wheel } = WAGON;
    group.add(made([
      // What it rolls on, its couplings, the wheels of its far side.
      P(block(long * 0.94, 0.07, across * 0.8, 0.03), DARK, [0, deck - body - 0.02, 0]),
      P(block(0.22, 0.05, 0.09, 0.02), DARK, [-(long / 2 + 0.06), deck - body + 0.03, 0]),
      P(block(0.22, 0.05, 0.09, 0.02), DARK, [long / 2 + 0.06, deck - body + 0.03, 0]),
      P(disc(wheel, 0.07), DARK, [-long * 0.31, wheel, -across * 0.44]),
      P(disc(wheel, 0.07), DARK, [long * 0.31, wheel, -across * 0.44]),
      // The wagon: a painted block, a pale panel on the side the child sees, a wooden deck on top.
      P(block(long, body, across, 0.06), colour, [0, deck - body / 2, 0], { shade: [0.84, 1.05] }),
      P(block(long + 0.05, 0.04, across + 0.05, 0.018), deep, [0, deck - 0.012, 0]),
      P(block(long - 0.08, 0.02, across - 0.08, 0.008), WOOD, [0, deck + 0.004, 0], { shade: [1, 1] }),
      P(plate(roundedRect(long - 0.14, body - 0.085, 0.06), 0.012), CREAM, [0, deck - body / 2 - 0.012, across / 2 + 0.004], { shade: [1, 1] }),
    ], paint));
    this.wheel(v, -long * 0.31, wheel, across * 0.44, deep);
    this.wheel(v, long * 0.31, wheel, across * 0.44, deep);

    // The Hindi of its two things, painted on its side under each.
    v.hindi = written([[pair.hi[0], 0.25], [pair.hi[1], 0.75]], long - 0.2, body - 0.11, deep);
    v.hindi.position.set(0, deck - body / 2 - 0.012, across / 2 + 0.012);
    group.add(v.hindi);

    // The last wagon of a train has a little flag behind it.
    if (index === (this.plan.pairs.length - 1)) {
      const pennant = new THREE.Shape();
      pennant.moveTo(0, 0);
      pennant.lineTo(0.3, -0.09);
      pennant.lineTo(0, -0.18);
      pennant.closePath();
      group.add(made([
        P(cyl(0.014, 0.014, 0.62, 8), DARK, [long / 2 - 0.05, deck + 0.31, -across / 2 + 0.06]),
        P(plate(pennant, 0.012), colour, [long / 2 - 0.04, deck + 0.62, -across / 2 + 0.06], { shade: [1, 1] }),
      ], paint));
    }

    const rider = RIDERS[index % RIDERS.length](paint, index * 1.7 + 0.6);
    rider.root.position.y = deck + 0.014;
    group.add(rider.root);
    v.rider = rider;
    v.pair = pair;
  },

  /** The words, once the letters have come: two over each wagon, and the lesson's name for the hello. */
  type(font) {
    (this.plan.pairs ?? []).forEach((pair, i) => {
      const v = this.vehicles[i + 1];
      const quiet = typePaint(QUIET);
      const bright = typePaint(pair.color);
      const one = solidWord(font, pair.a, pair.cut[0], TYPE.em, TYPE.depth, TYPE.spacing, [quiet, bright]);
      const two = solidWord(font, pair.b, pair.cut[1], TYPE.em, TYPE.depth, TYPE.spacing, [quiet, bright]);
      const total = one.wide + two.wide + TYPE.gap;
      const holder = new THREE.Group();
      holder.position.set(0, TYPE.foot, 0.05);
      holder.add(one.word, two.word);
      v.group.add(holder);
      // Side by side over a big wagon; one over the other, their ends in line, over a small one.
      const right = Math.max(one.wide, two.wide) / 2;
      const side = [-total / 2 + one.wide / 2, total / 2 - two.wide / 2];
      const pile = [right - one.wide / 2, right - two.wide / 2];
      // Little stars that come out round the two bright ends when the words are found to rhyme.
      const gold = new THREE.MeshStandardMaterial({ color: '#ffb703', roughness: 0.45, metalness: 0, emissive: '#ff9500', emissiveIntensity: 0.3 });
      const star = plate(starShape(0.07), 0.02);
      const ends = [one, two].map((w, n) => side[n] + (w.parts[1]?.position.x ?? 0));
      const up = TYPE.em;
      const places = [
        [ends[0] - 0.05, up * 0.98, 1.0], [ends[1] + 0.05, up * 1.0, 0.9], [(side[0] + one.wide / 2 + side[1] - two.wide / 2) / 2, up * 0.62, 0.8],
        [side[0] - one.wide / 2 - 0.1, up * 0.6, 0.6], [side[1] + two.wide / 2 + 0.1, up * 0.56, 0.7], [(side[0] + one.wide / 2 + side[1] - two.wide / 2) / 2, up * 0.1, 0.5],
      ];
      v.sparks = places.map(([x, y, size], n) => {
        const mesh = new THREE.Mesh(star, gold);
        mesh.position.set(x, y, 0.08);
        mesh.userData = { size, turn: n * 0.9, castShadow: false };
        mesh.castShadow = false;
        mesh.visible = false;
        holder.add(mesh);
        return mesh;
      });
      v.words = { holder, one, two, side, pile, bright: bright[0], paints: [...quiet, ...bright].map((paint) => ({ paint, is: paint.color.clone() })) };
      one.word.visible = two.word.visible = false;
    });

    // The lesson's name, for the hello: solid capitals, and its Hindi on a card under them.
    const title = new THREE.Group();
    const purple = typePaint('#6a2c91');
    const name = solidWord(font, this.plan.title ?? '', 0, 0.3, 0.06, 0.07, [purple, purple]);
    name.word.position.y = 0.3;
    title.add(name.word);
    const card = written([[this.plan.titleHi ?? '', 0.5]], 1.5, 0.25, '#4a3a2a', '#ffe9a3');
    card.position.set(0, 0.1, 0.02);
    title.add(card);
    title.visible = false;
    this.group.add(title);
    this.title = title;
  },

  /** Where a vehicle stands when wagon `k` (0…5) is the one in the middle, at full size. */
  slotBig(v, k) {
    return { x: ALONG[v] - ALONG[k + 1], y: BANK.top + RAIL, s: 1 };
  },

  /** Where a vehicle stands when the whole train is shown small: the first four on the shelf, `high` up, the rest on the bank. */
  slotSmall(v, high, s = SMALL) {
    const grid = GRID * (s / SMALL);
    if (v <= 3) return { x: (ALONG[v] - ALONG[2]) * s + grid, y: high + RAIL * s, s };
    return { x: (ALONG[v] - ALONG[5]) * s + grid, y: BANK.top + RAIL * s, s };
  },

  tick() {
    const plan = this.plan;
    if (!plan.pairs) return;
    const step = stepNumber();
    const t = stepSeconds();
    const cues = plan.cues?.[spoken()] ?? plan.cues?.en;
    if (!cues) return;
    const count = plan.pairs.length;
    const last = count + 2;
    const long = plan.long?.[step - 1] ?? 10;
    const T = t + step * 7.3;

    // Each vehicle: where it is, how big, how far washed out, and what its riders and words do.
    const now = this.vehicles.map(() => ({ x: 0, y: 0, s: 1, wash: 0, hop: 0, u: 0, a: 0, b: 0, call: 0, w1: 0, w2: 0, h1: 0, h2: 0, pulse: 0, spark: 0, stack: 0 }));
    // The shelf: how high its top is and how big its track; under the bank's top it is not there.
    let shelf = { y: 0, s: 1 };
    let title = 0, puffing = 0, hearts = -1, wave = 0, sound = -1;
    const swell = (from, to) => (t > from && t < to ? during(t, from, to, 0.2) * (0.5 - 0.5 * Math.cos((t - from) * TURN * 1.6)) : 0);

    if (step <= 1) {
      // Hello: the whole train, small, rolls in on its two tracks; at "Listen" the first wagon comes to the front, full size.
      const c = cues.hello;
      const high = plan.shelf?.[0] ?? 1.16;
      const from = c.listen - 0.55;
      const k = smooth((t - from) / 1.15);
      now.forEach((n, v) => {
        const small = this.slotSmall(v, high, HELLO), big = this.slotBig(v, 0);
        const roll = (1 - easeOut((t - (v <= 3 ? 0.1 : 0.5)) / 2.2)) * 7.5;
        n.x = mix(small.x + roll, big.x, k);
        n.y = mix(small.y, big.y, k);
        n.s = mix(small.s, big.s, k);
        n.wash = v === 1 ? 0 : k;
        // "Hello kids!": the riders hop one after another along the train.
        n.a = bump(t, 2.5 + v * 0.13, 0.4) * (1 - k);
      });
      shelf = { y: mix(high, BANK.top, k), s: mix(HELLO, 1, k) };
      title = pop(t, 0.3) * (1 - smooth((t - (from - 0.3)) / 0.3));
      puffing = 1 - k;
      wave = during(t, 0.6, 2.8, 0.3);
      const first = now[1];
      first.w1 = pop(t, c.c1 - 0.08);
      first.w2 = pop(t, c.c2 - 0.08);
      first.h1 = bump(t, c.c1);
      first.h2 = bump(t, c.c2);
      first.a += bump(t, c.c1 + 0.03);
      first.b = bump(t, c.c2 + 0.03);
      // The two words flash their end, twice.
      first.pulse = swell(c.c2 + 0.55, c.c2 + 1.8);
    } else if (step < last) {
      // A pair: its wagon in the middle. The train stops as the line begins, and rolls on by one wagon as the step ends.
      const k = step - 2;
      const [a, b, w1, w2, r, e] = cues.pairs[k];
      const final = k === count - 1;
      const settle = k >= 1 ? 0.5 * (1 - easeOut(t / 0.55)) : 0;
      const leaving = final ? 0 : smooth((t - (long - 1.5)) / 1.35);
      // After the last pair the whole train is put away small on its two tracks, ready for all six to be said.
      const gather = final ? smooth((t - (long - 1.75)) / 1.5) : 0;
      const high = plan.shelf?.[1] ?? 1.56;
      const shift = settle - (PITCH - 0.5) * leaving;
      const fresh = smooth(t / 0.45);
      const actEnd = Math.max(a + 1.3, Math.min(a + 3.2, w1 - 0.2));
      const both = Math.max(r + 0.45, e - 0.65);
      // After the line the animal makes its own noise; and where there is time, the two words are gone through once more, for the class to say.
      const noise = plan.noise?.[k] ?? 0;
      const callAt = e + 0.35;
      const againAt = callAt + (noise ? noise + 0.3 : 0.6);
      const again = (long - 1.75) - againAt >= 2.3 ? againAt : Infinity;
      now.forEach((n, v) => {
        const big = this.slotBig(v, k), small = this.slotSmall(v, high);
        n.x = mix(big.x + shift, small.x, gather);
        n.y = mix(big.y, small.y, gather);
        n.s = mix(big.s, small.s, gather);
        const mine = v === k + 1;
        n.wash = mine ? (k >= 1 ? 1 - fresh : 0) : mix(v === k && k >= 1 ? fresh : 1, 0.3, gather);
        n.u = v >= 1 && v - 1 < k ? 1 : 0;
        if (!mine && v >= 1 && final) {
          n.stack = 1;
          n.w1 = pop(t, long - 0.75 + v * 0.04, 0.3);
          n.w2 = pop(t, long - 0.7 + v * 0.04, 0.3);
        }
      });
      shelf = { y: mix(BANK.top, high, gather), s: mix(1, SMALL, gather) };
      const me = now[k + 1];
      me.u = clamp01((t - a) / (actEnd - a));
      const gone = 1 - smooth((t - (long - (final ? 1.85 : 1.6))) / 0.3);
      me.w1 = (k === 0 ? 1 : pop(t, a - 0.08)) * gone;
      me.w2 = (k === 0 ? 1 : pop(t, b - 0.08)) * gone;
      if (final && t > long - 1.2) {
        me.stack = 1;
        me.w1 = pop(t, long - 0.75 + (k + 1) * 0.04, 0.3);
        me.w2 = pop(t, long - 0.7 + (k + 1) * 0.04, 0.3);
      }
      me.h1 = bump(t, a, 0.4) * 0.5 + bump(t, w1);
      me.h2 = bump(t, b, 0.4) * 0.5 + bump(t, w2);
      me.a = bump(t, w1 + 0.03) + bump(t, both);
      me.b = bump(t, b + 0.05, 0.4) * 0.6 + bump(t, w2 + 0.03) + bump(t, both);
      me.pulse = swell(r + 0.15, Math.max(r + 1.4, e + 0.25));
      me.spark = bump(t, both, 1.0);
      for (const once of [again, again + 3.0]) {
        if (once + 2.3 > long - 1.75) break;
        me.h1 += bump(t, once);
        me.h2 += bump(t, once + 0.65);
        me.a += bump(t, once + 0.03) + bump(t, once + 1.33);
        me.b += bump(t, once + 0.68) + bump(t, once + 1.33);
        me.pulse = Math.max(me.pulse, swell(once + 1.3, once + 2.3));
        me.spark = Math.max(me.spark, bump(t, once + 1.33, 0.9));
      }
      me.call = noise ? during(t, callAt, callAt + noise, 0.12) : 0;
      if (noise && t >= callAt && t < callAt + 0.5) sound = step;
    } else {
      // All six: the train stands small on its two tracks; each wagon lights and hops as its pair is said; then it toots and rolls away.
      const c = cues.bye;
      const high = plan.shelf?.[1] ?? 1.56;
      const toot = c.end + 0.35;
      const away = easeIn((t - Math.max(toot + 1.4, long - 3.5)) / 3.4) * 4.4;
      const listing = during(t, c.on[0][0] - 0.25, c.well - 0.05, 0.2);
      const fresh = 1 - smooth(t / 0.4);
      const cheer = bump(t, c.well + 0.25, 0.42) + bump(t, c.well + 0.85, 0.42);
      now.forEach((n, v) => {
        const small = this.slotSmall(v, high);
        n.x = small.x - away;
        n.y = small.y;
        n.s = small.s;
        n.u = 1;
        n.stack = 1;
        if (v === 0) { n.wash = Math.max(0.3 * fresh, 0.3 * listing); n.hop = cheer * 0.05; return; }
        const [on, on2] = c.on[v - 1];
        const next = c.on[v]?.[0] ?? c.well;
        const lit = during(t, on - 0.15, next - 0.12, 0.15);
        n.wash = Math.max(v === count ? 0 : 0.3 * fresh, listing * (1 - lit) * 0.5);
        n.hop = bump(t, on, 0.42) * 0.09 + bump(t, on2, 0.4) * 0.06 + cheer * 0.06;
        n.w1 = n.w2 = 1;
        n.h1 = bump(t, on);
        n.h2 = bump(t, on2);
        n.a = bump(t, on + 0.03) + cheer;
        n.b = bump(t, on2 + 0.03) + cheer;
        n.pulse = swell(on2 + 0.1, on2 + 0.725);
      });
      shelf = { y: high, s: SMALL };
      puffing = 1;
      hearts = t - toot;
      wave = during(t, c.well, toot + 4, 0.3);
      if (t >= toot && t < toot + 0.5) sound = step;
    }

    // The step's own noise (the cat's mew, the engine's horn): once, as its moment comes.
    if (step !== this.was.step || t < this.was.t - 0.2) this.called = '';
    this.was = { step, t };
    if (sound === step && this.called !== `s${step}`) {
      this.called = `s${step}`;
      const id = plan.sounds?.[step - 1];
      if (id) document.querySelector('#stage')?.emit('performer-calls', { id }, false);
    }

    // Draw it.
    this.vehicles.forEach((vehicle, v) => {
      const n = now[v];
      const { group } = vehicle;
      group.position.set(n.x, n.y + n.hop * n.s, 0);
      group.scale.setScalar(n.s);
      const wash = clamp01(n.wash) * 0.78;
      vehicle.paint.color.setScalar(1 - wash);
      vehicle.paint.emissiveIntensity = wash;
      for (const wheel of vehicle.wheels) wheel.turning.rotation.z = -(n.x / n.s) / wheel.r;
      if (vehicle.hindi) {
        const read = smooth((n.s - 0.55) / 0.3);
        vehicle.hindi.material.opacity = (1 - clamp01(n.wash) * 0.85) * read;
        vehicle.hindi.visible = read > 0.02;
      }
      if (vehicle.rider) {
        vehicle.rider.pose({ u: n.u, a: clamp01(n.a), b: clamp01(n.b), call: n.call, T: T + v });
        if (vehicle.rider.wingPaint) vehicle.rider.wingPaint.opacity = 0.82 * (1 - wash * 0.8);
      }
      const words = vehicle.words;
      if (words) {
        const st = clamp01(n.stack);
        words.holder.position.y = mix(TYPE.foot, STACK.foot, st);
        words.holder.scale.setScalar(mix(1, STACK.big, st));
        const show = (word, k, hop, x, y) => {
          word.word.visible = k > 0.01;
          word.word.scale.setScalar(Math.max(0.001, k));
          word.word.position.set(x, y + clamp01(hop) * mix(0.13, 0.06, st), 0);
        };
        show(words.one, n.w1, n.h1, mix(words.side[0], words.pile[0], st), st * STACK.line * TYPE.em);
        show(words.two, n.w2, n.h2, mix(words.side[1], words.pile[1], st), 0);
        const big = 1 + n.pulse * 0.24;
        for (const word of [words.one, words.two]) word.parts[1]?.scale.setScalar(big);
        // Words go pale with their wagon, but less: they are still to be read.
        const pale = clamp01(n.wash) * 0.62;
        for (const { paint, is } of words.paints) paint.color.copy(is).lerp(this.page, pale);
        words.bright.emissiveIntensity = (0.12 + n.pulse * 0.55) * (1 - pale);
        const k = clamp01(n.spark) * (n.w1 > 0.5 && st < 0.5 ? 1 : 0);
        vehicle.sparks.forEach((star, i) => {
          star.visible = k > 0.02;
          star.scale.setScalar(Math.max(0.001, k * star.userData.size * 1.5));
          star.rotation.z = star.userData.turn + T * 1.5 + i;
        });
      }
    });

    // The engine: its driver, its steam, its hearts.
    const engine = this.vehicles[0];
    if (engine?.driver) {
      const s = now[0].s;
      blink(engine.driver.eyes, T, 0.3);
      engine.driver.hand.rotation.z = -0.5 * wave + wave * Math.sin(T * 9) * 0.45;
      engine.driver.hand.visible = wave > 0.02;
      engine.puffs.forEach((puff, i) => {
        const age = ((T * 0.55 + i / engine.puffs.length) % 1);
        puff.visible = puffing > 0.05;
        const size = (0.09 + age * 0.24) * Math.sin(Math.min(1, age * 1.15) * Math.PI) ** 0.6 * puffing;
        puff.scale.setScalar(Math.max(0.001, size));
        puff.position.set(engine.chimney.x + age * 0.5 + Math.sin(i * 3 + age * 5) * 0.03, engine.chimney.y + 0.06 + age * 0.8, engine.chimney.z);
      });
      engine.hearts.forEach((heart, i) => {
        const since = hearts - i * 0.45;
        const age = since > 0 ? (since / 2.7) % 1 : -1;
        heart.visible = age > 0;
        if (!heart.visible) return;
        const size = (0.26 / s ** 0.5) * Math.sin(Math.min(1, age * 1.2) * Math.PI) ** 0.5;
        heart.scale.setScalar(Math.max(0.001, size));
        heart.position.set(engine.chimney.x + age * 1.3 + Math.sin(i * 2.4 + age * 6) * 0.2, engine.chimney.y + 0.15 + age * 2.0, 0.12);
        heart.rotation.z = Math.sin(i * 1.7 + age * 5) * 0.3;
      });
    }

    // The track on the bank is as big as the wagons that stand on it; the shelf comes up out of the bank and goes down into it.
    this.mainTrack.scale.setScalar(now[5]?.s ?? 1);
    this.shelf.visible = shelf.y > BANK.top + 0.03;
    this.shelf.position.y = shelf.y;
    this.shelfTrack.scale.setScalar(shelf.s);

    if (this.title) {
      this.title.visible = title > 0.01;
      this.title.scale.setScalar(Math.max(0.001, title));
      this.title.position.set(plan.titleAt?.[0] ?? 0, plan.titleAt?.[1] ?? 1.95, 0.05);
    }
  },

  remove() {
    this.group.traverse((o) => { o.geometry?.dispose(); });
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------ the glow -- */

/** "en:4 hi:5.8" or "4": a number of seconds for each language, or one for all. */
function secondsFor(text) {
  const out = {};
  for (const piece of String(text).trim().split(/\s+/)) {
    const [lang, seconds] = piece.includes(':') ? piece.split(':') : ['all', piece];
    out[lang] = Number(seconds) || 0;
  }
  return () => out[spoken()] ?? out.all ?? out.en ?? 0;
}

AFRAME.registerComponent('rhymeglow', {
  schema: {
    radius: { type: 'number', default: 1.2 },
    color: { type: 'color', default: '#ffffff' },
    strength: { type: 'number', default: 1 },
    /** When it comes up and when it goes, in seconds of the step. */
    from: { type: 'string', default: '0' },
    until: { type: 'string', default: '999' },
  },

  init() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const soft = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    soft.addColorStop(0, 'rgba(255,255,255,1)');
    soft.addColorStop(0.82, 'rgba(255,255,255,1)');
    soft.addColorStop(0.93, 'rgba(255,255,255,0.45)');
    soft.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = soft;
    ctx.fillRect(0, 0, 256, 256);
    this.texture = new THREE.CanvasTexture(canvas);
    this.material = new THREE.MeshBasicMaterial({ map: this.texture, color: this.data.color, fog: false, toneMapped: false, transparent: true, opacity: 0, depthWrite: false });
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(this.data.radius * 2, this.data.radius * 2), this.material);
    disc.castShadow = false;
    disc.userData.castShadow = false;
    disc.renderOrder = -1;
    this.from = secondsFor(this.data.from);
    this.until = secondsFor(this.data.until);
    this.el.setObject3D('mesh', disc);
    this.el.emit('model-loaded', { format: 'built', model: disc }, false);
  },

  tick() {
    if (!this.material || !this.el.object3D.visible) return;
    const t = stepSeconds();
    this.material.opacity = this.data.strength * smooth((t - this.from()) / 0.6) * (1 - smooth((t - (this.until() - 0.5)) / 0.5));
  },

  highlightAnchor() { return { radius: this.data.radius, thickness: 0.02, opacity: 0 }; },

  remove() {
    this.texture?.dispose();
    this.material?.dispose();
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});
