/**
 * Two letters meet and make a word: the Hindi words of two letters.
 *
 *   aksharmel   the low round stage, the letters of each word, their coming
 *               together, and the thing the word names
 *
 * ## What a child sees
 *
 * A word is taught in two steps.
 *
 *   look   "Look: न, ल." The two letters come down one after the other, as
 *          the voice names them, and stand on the stage, big and well apart,
 *          each in its own colour. A little later each hops in turn, for the
 *          class to say it again.
 *   join   "Together they make नल — tap." The same two letters slide to each
 *          other until their top lines meet: they give a little, a soft
 *          shine runs along the join, and small stars fly from it. Each
 *          letter keeps its own colour, top line and all: two letters each
 *          had a top line of their own, and a word has one. Then the word
 *          goes up and the thing it names comes up on the stage under it,
 *          and does what such a thing does: a hand turns the tap and it
 *          fills a bucket, fruit drops into the bowl, the lamps of the house
 *          come on and its chimney smokes, a jug pours a glass of water, the
 *          straw lands in the juice, the bus drives.
 *
 * Before the first word, `hello`: "Hello kids!" Two blank letters with faces
 * come down on the stage, look at each other, slide together and are one
 * under one top line; over them a 2, and over that the lesson's name. The
 * name has a matra and a half letter in it, so the browser writes it
 * (`written`); the "दो" of it is the blue of the 2.
 *
 * After the last word, the goodbye: all six words stand small in a row, and
 * the bus, small too, drives along under them; each hops as it goes by.
 *
 * Nothing is drawn round anything, and nothing points: what is being said is
 * the thing that is moving.
 *
 * ## Why the letters are drawn here and not by `letter3d`
 *
 * `letter3d` drops a letter out of the sky and lets it bob and turn. Here a
 * letter has to stand apart, slide, give at the join, and then rise and grow
 * smaller as one word with its neighbour, all in time with the voice; and
 * the same solid letter has to do all of it, or the child sees one letter
 * vanish and another appear. So the outlines are the same ones
 * (lib/fonts/letters-3d.json), and the moving is done here.
 *
 * No shaping is done: each letter is one outline. That is right for these
 * words and only for words like them, with no matra and no half letter. Set
 * as type sets them, each beginning where the one before it ends, their top
 * lines overlap and are one line.
 *
 * ## Time
 *
 * Every frame asks only "it is second 2.1 of step 5" (lesson-seconds.js), so
 * every headset shows the same thing, and Pause holds it still.
 *
 * `acts` is what each step is, in step order: `hello`, then `look:0 join:0
 * look:1 join:1 …`, the number being the word. `plan` says where everything
 * is; both are written by tools/build/doakshar.js.
 */

import { box, drum, painted, pot } from './habithome.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

/** Font units from a Hindi letter's foot to the top of its top line, and to the underside of that line (Noto Sans Devanagari). */
const TOP = 622, LINE = 551;

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** Out past its place and back, as a thing that pops up does. */
const pop = (k) => { const c = clamp01(k); return c < 1 ? 1 - Math.pow(1 - c, 3) * Math.cos(c * 7.5) : 1; };
/** Up and down once over `long` seconds, from `from`. */
const swell = (t, from, long) => { const k = (t - from) / long; return k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI); };
/** A knock that dies away: 1 at the moment, swinging to nothing. */
const ring = (t, from, long = 0.7) => { const u = t - from; return u < 0 || u > long ? 0 : Math.exp(-5.5 * u) * Math.cos(17 * u) * (1 - u / long); };
/** A fall onto a place with two small bounces, 0 at the top and 0 when at rest: how high it is, as a share of the fall. */
function dropped(k) {
  if (k <= 0) return 1;
  if (k >= 1) return 0;
  if (k < 0.5) return 1 - (k / 0.5) ** 2;
  if (k < 0.8) return 0.22 * Math.sin(((k - 0.5) / 0.3) * Math.PI);
  return 0.07 * Math.sin(((k - 0.8) / 0.2) * Math.PI);
}

/** Fast, a little past its place, and back: a thing that settles. */
const outBack = (k) => { const c = clamp01(k) - 1; return 1 + c * c * (2.6 * c + 1.6); };

/** A rectangle `w` by `h` about the origin, its corners rounded to `r`. */
function roundedShape(w, h, r) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2 + r, -h / 2);
  shape.lineTo(w / 2 - r, -h / 2);
  shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  shape.lineTo(w / 2, h / 2 - r);
  shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  shape.lineTo(-w / 2 + r, h / 2);
  shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  shape.lineTo(-w / 2, -h / 2 + r);
  shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return shape;
}

/** Parts as one thing of matte colour that throws and takes shadow. */
function made(parts, material = flatMaterial()) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** A mesh that neither throws nor takes shadow: water, glass, light. */
function quiet(mesh) {
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

const ball = (r, x, y, z, color, turn = {}, shade = [0.84, 1.06]) => ({ geometry: new THREE.SphereGeometry(r, 20, 14), matrix: place(x, y, z, turn), color, shade });
const shaded = (part, shade = [0.84, 1.05]) => ({ ...part, shade });

let glowMap = null;
/** A soft round light, bright in the middle and gone at the edge. */
const glowPicture = () => (glowMap ??= painted(128, 128, (c) => {
  const soft = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  soft.addColorStop(0, 'rgba(255,255,255,1)'); soft.addColorStop(0.3, 'rgba(255,255,255,0.5)');
  soft.addColorStop(0.65, 'rgba(255,255,255,0.12)'); soft.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = soft; c.fillRect(0, 0, 128, 128);
}));

function glow(x, y, z, size, color) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowPicture(), color, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending }));
  sprite.position.set(x, y, z);
  sprite.scale.setScalar(size);
  sprite.renderOrder = 4;
  return quiet(sprite);
}

let glintMap = null;
/** A soft white streak, long and thin: the shine that runs along a top line. */
const glintPicture = () => (glintMap ??= painted(128, 32, (c) => {
  c.translate(64, 16);
  c.scale(1, 0.25);
  const soft = c.createRadialGradient(0, 0, 0, 0, 0, 64);
  soft.addColorStop(0, 'rgba(255,255,255,1)'); soft.addColorStop(0.35, 'rgba(255,255,255,0.75)'); soft.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = soft; c.fillRect(-64, -64, 128, 128);
}));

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

/* ------------------------------------------------------------ letters -- */

/**
 * One outline as three.js shapes, one unit from the letter's foot to the top
 * of its top line. A font's y points down and three.js's up, so y is turned
 * over (see letter3d.js for what happens if it is not).
 */
function shapesOf(glyph) {
  const path = new THREE.ShapePath();
  const s = 1 / TOP;
  for (const c of glyph.commands) {
    switch (c[0]) {
      case 'M': path.moveTo(c[1] * s, -c[2] * s); break;
      case 'L': path.lineTo(c[1] * s, -c[2] * s); break;
      case 'Q': path.quadraticCurveTo(c[1] * s, -c[2] * s, c[3] * s, -c[4] * s); break;
      case 'C': path.bezierCurveTo(c[1] * s, -c[2] * s, c[3] * s, -c[4] * s, c[5] * s, -c[6] * s); break;
      case 'Z': path.currentPath?.closePath(); break;
      default: break;
    }
  }
  return path.toShapes(false);
}

/** How far a letter's rounded edge stands out from its outline, in letter heights. */
const EDGE = 0.014;

/** The face the browser writes whole words in, fetched once. */
let writing;
const FAMILY = 'AksharmelWriting';
function loadWriting(url) {
  writing ??= new FontFace(FAMILY, `url(${url})`).load().then((face) => { document.fonts.add(face); }, (error) => { console.error(`[aksharmel] could not load ${url}`, error); });
  return writing;
}

/**
 * A line of writing on a clear sheet that faces the child: `parts` are pieces
 * of it, each `{ text, color }`, written one after the other. The browser
 * writes it, so half letters join and matras sit where they should; every
 * stroke is drawn over once more, a little fatter, so that it is as heavy as
 * the solid letters of the lesson. `height` is that of the whole sheet, in
 * metres; the writing is about six tenths of it.
 */
function written(parts, height) {
  const W = 2048, H = 384;
  const texture = painted(W, H, (ctx) => {
    const all = parts.map((part) => part.text).join('');
    let size = H * 0.6;
    ctx.font = `${size}px "${FAMILY}", sans-serif`;
    const wide = ctx.measureText(all).width;
    if (wide > W * 0.9) size *= (W * 0.9) / wide;
    ctx.font = `${size}px "${FAMILY}", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.lineWidth = size * 0.055;
    let x = (W - ctx.measureText(all).width) / 2;
    const y = H * 0.5 + size * 0.3;
    for (const { text, color } of parts) {
      ctx.fillStyle = ctx.strokeStyle = color;
      ctx.strokeText(text, x, y);
      ctx.fillText(text, x, y);
      x += ctx.measureText(text).width;
    }
  });
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  const sheet = quiet(new THREE.Mesh(
    new THREE.PlaneGeometry(height * W / H, height),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false, fog: false }),
  ));
  return sheet;
}

/**
 * A solid letter one unit tall, standing on its foot, the middle of its
 * outline over the origin. Returns the group to move, and its face material
 * to light.
 */
function solidLetter(glyph, color, deep, casts = true) {
  const geometry = new THREE.ExtrudeGeometry(shapesOf(glyph), {
    depth: deep, bevelEnabled: true, bevelThickness: 0.02, bevelSize: EDGE, bevelSegments: 3, curveSegments: 10,
  });
  geometry.translate(-(glyph.box[0] + glyph.box[2]) / 2 / TOP, 0, -deep / 2);
  const face = new THREE.MeshStandardMaterial({ color, roughness: 0.46, metalness: 0, emissive: new THREE.Color(color), emissiveIntensity: 0 });
  const dark = new THREE.Color(color).multiplyScalar(0.7);
  const side = new THREE.MeshStandardMaterial({ color: dark, roughness: 0.6, metalness: 0, emissive: dark.clone(), emissiveIntensity: 0 });
  const mesh = new THREE.Mesh(geometry, [face, side]);
  mesh.castShadow = casts;
  mesh.receiveShadow = false;
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = false;
  const group = new THREE.Group();
  group.add(mesh);
  return { group, face, side };
}

/* ------------------------------------------------------- the pictures -- */
/*
 * Each is drawn standing on the middle of the stage's top, in its own metres,
 * and gives back `{ group, update(t) }`: `t` is how many seconds it has been
 * there.
 */

const STEEL = '#b9c4cc', BRASS = '#e3a72f', BRASS_DARK = '#c58a1b', RED = '#e2452f', CREAM = '#fff3dc', WHITE = '#ffffff';
const WATER = '#0b7ae0', WATER_LIGHT = '#58b4f5';

const waterMaterial = (color = WATER, opacity = 0.86) => new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.15, metalness: 0, depthWrite: false });
const glassMaterial = () => new THREE.MeshStandardMaterial({ color: '#f4fbff', transparent: true, opacity: 0.2, roughness: 0.08, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
const lightMaterial = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false });

/** What is in a glass: a colour that is not seen through, drawn before the glass round it. */
const drink = (color, glowing) => new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0, emissive: new THREE.Color(glowing ?? color), emissiveIntensity: 0.1 });

/** A drop of water, point up, `r` across its round end, its middle at the origin. */
function dropMesh(r, material) {
  const outline = [];
  for (let i = 0; i <= 10; i += 1) { const a = -Math.PI / 2 + (i / 10) * (Math.PI * 0.72); outline.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); }
  outline.push(new THREE.Vector2(0, r * 2.1));
  return quiet(new THREE.Mesh(new THREE.LatheGeometry(outline, 16), material));
}

/** नल: a brass tap on a standpipe. It is opened, fills the bucket under it, and is shut again; then it drips. */
function tapPicture() {
  const group = new THREE.Group();
  const PIPE = 0.3, HIGH = 0.8, MOUTH = -0.11, MOUTH_Y = 0.655;
  group.add(made([
    shaded(drum(0.075, 0.09, 0.035, PIPE, 0.0175, 0, '#8f9aa3', {}, 24)),
    shaded(drum(0.036, 0.036, HIGH, PIPE, HIGH / 2, 0, STEEL, {}, 18)),
    ball(0.048, PIPE, HIGH, 0, STEEL),
    drum(0.036, 0.036, 0.17, PIPE - 0.085, HIGH, 0, STEEL, { rz: Math.PI / 2 }, 18),
    // The tap itself: a fat brass body, a collar at each end of it, and a spout that turns down.
    drum(0.06, 0.06, 0.24, 0.01, HIGH, 0, BRASS, { rz: Math.PI / 2 }, 24),
    drum(0.072, 0.072, 0.035, 0.125, HIGH, 0, BRASS_DARK, { rz: Math.PI / 2 }, 24),
    ball(0.06, MOUTH, HIGH, 0, BRASS),
    shaded(drum(0.05, 0.046, 0.11, MOUTH, HIGH - 0.075, 0, BRASS, {}, 20)),
    drum(0.056, 0.056, 0.03, MOUTH, MOUTH_Y + 0.012, 0, BRASS_DARK, {}, 20),
    drum(0.026, 0.03, 0.1, 0.01, HIGH + 0.085, 0, BRASS_DARK, {}, 14),
  ]));

  // The handle: a red bar across the top, turned to open and to shut.
  const handle = new THREE.Group();
  handle.add(made([
    drum(0.024, 0.024, 0.24, 0, 0, 0, RED, { rz: Math.PI / 2 }, 14),
    ball(0.036, -0.12, 0, 0, RED), ball(0.036, 0.12, 0, 0, RED), ball(0.034, 0, 0, 0, '#c2331f'),
  ]));
  handle.position.set(0.01, HIGH + 0.15, 0);
  group.add(handle);

  // The hand that opens it: a child's, in a yellow sleeve, come in from the right. It holds the handle from above and turns with it.
  const SKIN = '#e3a877', SLEEVE = '#ffc02e', LEAN = Math.PI / 2 + 0.04;
  const hand = new THREE.Group();
  hand.add(made([
    { geometry: new THREE.SphereGeometry(0.08, 20, 14), matrix: place(0.022, 0.036, 0, { sy: 0.62, sz: 0.95 }), color: SKIN, shade: [0.9, 1.05] },
    // Four fingers curled down over the front of the bar, and the thumb behind it.
    ...[-0.062, -0.022, 0.018, 0.058].map((x, i) => ({ geometry: new THREE.SphereGeometry(0.0245, 12, 8), matrix: place(x, i % 3 ? -0.018 : -0.012, 0.064, { sy: 1.55 }), color: SKIN, shade: [0.9, 1.05] })),
    { geometry: new THREE.SphereGeometry(0.027, 12, 8), matrix: place(-0.08, 0.0, -0.035, { sx: 1.4, rz: 0.5 }), color: SKIN, shade: [0.9, 1.05] },
    // The wrist and the forearm, away to the right and a little up; a white cuff, and the sleeve.
    shaded(drum(0.044, 0.05, 0.3, 0.22, 0.05, 0, SKIN, { rz: LEAN }, 16), [0.9, 1.05]),
    drum(0.068, 0.07, 0.05, 0.385, 0.057, 0, WHITE, { rz: LEAN }, 18),
    shaded(drum(0.07, 0.084, 0.24, 0.52, 0.062, 0, SLEEVE, { rz: LEAN }, 18), [0.88, 1.05]),
    ball(0.084, 0.64, 0.067, 0, SLEEVE),
  ]));
  hand.position.copy(handle.position);
  group.add(hand);
  const HAND = 1.2;

  // The bucket: open, blue, with a pale band round its rim and a handle lying back.
  const BX = MOUTH, RIM = 0.3, FOOT_R = 0.125, RIM_R = 0.17;
  const bucket = made([
    shaded(pot([[0, 0.014], [FOOT_R - 0.008, 0.014], [RIM_R - 0.01, RIM], [RIM_R, RIM], [FOOT_R, 0], [0, 0]], BX, 0, 0, '#3d8fe6', {}, 40), [0.82, 1.06]),
    { geometry: new THREE.TorusGeometry(RIM_R - 0.003, 0.012, 8, 40), matrix: place(BX, RIM, 0, { rx: Math.PI / 2 }), color: '#cfe6ff' },
    { geometry: new THREE.TorusGeometry(RIM_R + 0.004, 0.008, 6, 24, Math.PI), matrix: place(BX, RIM - 0.005, 0, { rx: -0.5 }), color: '#eef3f6' },
  ]);
  group.add(bucket);

  const inside = (y) => lerp(FOOT_R - 0.012, RIM_R - 0.014, clamp01((y - 0.014) / (RIM - 0.014)));
  const pool = quiet(new THREE.Mesh(new THREE.CircleGeometry(1, 36), waterMaterial(WATER, 0.95)));
  pool.rotation.x = -Math.PI / 2;
  group.add(pool);

  const stream = quiet(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.027, 1, 14), waterMaterial(WATER_LIGHT, 0.9)));
  group.add(stream);
  const sprayMat = waterMaterial(WATER_LIGHT, 0.95);
  const spray = [0, 1, 2, 3, 4].map(() => { const one = quiet(new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), sprayMat)); group.add(one); return one; });
  const drip = dropMesh(0.02, sprayMat);
  group.add(drip);

  const OPEN = 0.85, RUN = 1.15, SHUT = 4.3, DRY = 4.75;
  return {
    group,
    update(t) {
      // The hand comes in and takes the handle; a quarter of a turn opens the tap, and the same turn back shuts it.
      const turned = lerp(-0.25, 0.65, smooth((t - OPEN) / 0.55) - smooth((t - SHUT) / 0.55));
      handle.rotation.y = turned;
      hand.rotation.y = turned;
      hand.visible = t > 0.25;
      hand.scale.setScalar(Math.max(0.001, outBack((t - 0.25) / 0.45)) * HAND);
      hand.position.x = handle.position.x + (1 - smooth((t - 0.25) / 0.45)) * 0.3;
      const level = lerp(0.05, 0.25, smooth((t - RUN - 0.15) / (SHUT - RUN)));
      const wave = Math.sin(t * 9) * 0.003 * (t > RUN && t < DRY ? 1 : 0.3);
      pool.position.set(BX, level + wave, 0);
      pool.scale.setScalar(inside(level));

      const running = smooth((t - RUN) / 0.18) * (1 - smooth((t - SHUT) / (DRY - SHUT)));
      stream.visible = running > 0.01;
      if (stream.visible) {
        const reach = Math.min(1, (t - RUN) / 0.16);
        const from = MOUTH_Y, to = lerp(from, level, reach);
        stream.position.set(BX, (from + to) / 2, 0);
        stream.scale.set(running * (1 + Math.sin(t * 31) * 0.1), Math.max(0.001, from - to), running * (1 + Math.cos(t * 27) * 0.1));
      }
      spray.forEach((one, i) => {
        const k = ((t * 1.9 + i * 0.2) % 1 + 1) % 1, a = i * 2.4 + Math.floor(t * 1.9 + i * 0.2) * 1.7;
        one.visible = running > 0.6 && t > RUN + 0.3;
        one.position.set(BX + Math.cos(a) * 0.06 * k, level + Math.sin(k * Math.PI) * 0.07, Math.sin(a) * 0.06 * k);
        one.scale.setScalar(1 - k * 0.6);
      });
      // Shut, it still drips: a drop gathers at the mouth, falls, and is gone.
      const k = t > DRY + 0.2 ? ((t - DRY - 0.2) % 1.1) / 1.1 : -1;
      drip.visible = k >= 0 && k < 0.75;
      if (drip.visible) {
        const fall = k < 0.45 ? 0 : ((k - 0.45) / 0.3) ** 2;
        drip.position.set(BX, lerp(MOUTH_Y - 0.03, level + 0.02, fall), 0);
        drip.scale.setScalar(k < 0.45 ? 0.4 + (k / 0.45) * 0.6 : 1);
      }
    },
  };
}

/** फल: a bowl. The fruit in it are the lesson's own models; they are dropped in by `aksharmel` (see `dropIn`). */
function bowlPicture() {
  const group = new THREE.Group();
  group.add(made([
    shaded(pot([[0, 0.05], [0.2, 0.05], [0.36, 0.13], [0.435, 0.24], [0.455, 0.24], [0.39, 0.1], [0.24, 0.02], [0.2, 0], [0, 0]], 0, 0, 0, '#2a9d8f', {}, 56), [0.8, 1.06]),
    { geometry: new THREE.TorusGeometry(0.445, 0.016, 8, 56), matrix: place(0, 0.24, 0, { rx: Math.PI / 2 }), color: CREAM },
    { geometry: new THREE.TorusGeometry(0.405, 0.01, 6, 56), matrix: place(0, 0.155, 0, { rx: Math.PI / 2 }), color: '#7fd1c6' },
  ]));
  return { group, update() {} };
}

/** घर: a small house. Its lamps come on, window by window, and its chimney smokes. */
function housePicture() {
  const group = new THREE.Group();
  const W = 0.8, H = 0.46, D = 0.56, BASE = 0.05, EAVE = BASE + H, RISE = 0.36, OVER = 0.1;
  const WALL = '#ffe9c4', ROOF = '#e8613c', ROOF_DARK = '#c94a2b', DOOR = '#2a9d8f', LAWN = '#a6d977';

  // The roof: a prism whose three-cornered end faces the child, as a child draws a house.
  const gable = new THREE.Shape();
  gable.moveTo(-W / 2 - OVER, 0); gable.lineTo(W / 2 + OVER, 0); gable.lineTo(0, RISE + 0.05); gable.closePath();
  const roof = new THREE.ExtrudeGeometry(gable, { depth: D + 0.16, bevelEnabled: false });
  roof.translate(0, EAVE, -(D + 0.16) / 2);
  const wallEnd = new THREE.Shape();
  wallEnd.moveTo(-W / 2, 0); wallEnd.lineTo(W / 2, 0); wallEnd.lineTo(0, RISE * 0.78); wallEnd.closePath();
  const front = new THREE.ExtrudeGeometry(wallEnd, { depth: 0.012, bevelEnabled: false });
  front.translate(0, EAVE, D / 2 + 0.082);

  const FZ = D / 2;
  group.add(made([
    shaded(drum(0.6, 0.6, 0.02, 0, 0.01, 0.02, LAWN, {}, 56), [1, 1]),
    box(W + 0.05, BASE, D + 0.05, 0, BASE / 2, 0, '#e3b78a'),
    shaded(box(W, H, D, 0, BASE + H / 2, 0, WALL), [0.9, 1.04]),
    { geometry: roof, color: ROOF, shade: [0.86, 1.08] },
    { geometry: front, color: '#ffe3c2' },
    // The ridge, and a board along each eave.
    box(0.05, 0.03, D + 0.2, 0, EAVE + RISE + 0.05, 0, ROOF_DARK),
    // The chimney.
    shaded(box(0.11, 0.24, 0.11, 0.27, EAVE + 0.2, -0.08, '#d9704a')),
    box(0.15, 0.035, 0.15, 0.27, EAVE + 0.335, -0.08, ROOF_DARK),
    // The door, round at the top, with a step and a knob.
    box(0.2, 0.26, 0.02, -0.17, BASE + 0.13, FZ + 0.006, DOOR),
    drum(0.1, 0.1, 0.02, -0.17, BASE + 0.26, FZ + 0.006, DOOR, { rx: Math.PI / 2 }, 28),
    box(0.3, 0.03, 0.1, -0.17, 0.035, FZ + 0.06, '#f0cfa5'),
    ball(0.016, -0.11, BASE + 0.15, FZ + 0.022, '#ffd34d'),
    // The frame of the window beside the door, and of the round one under the roof.
    box(0.26, 0.26, 0.02, 0.19, BASE + 0.27, FZ + 0.004, WHITE),
    box(0.3, 0.035, 0.06, 0.19, BASE + 0.125, FZ + 0.02, WHITE),
    drum(0.075, 0.075, 0.016, 0, EAVE + 0.13, FZ + 0.094, WHITE, { rx: Math.PI / 2 }, 28),
    // A bush at each corner, with a flower or two.
    { ...ball(0.11, -0.5, 0.09, 0.16, '#5fae58'), lumpy: 0.14 }, { ...ball(0.08, -0.4, 0.07, 0.3, '#6fbf62'), lumpy: 0.14 },
    { ...ball(0.1, 0.5, 0.085, 0.2, '#5fae58'), lumpy: 0.14 },
    ball(0.022, -0.47, 0.19, 0.24, '#ff7aa8'), ball(0.02, -0.38, 0.14, 0.36, '#ffd34d'), ball(0.022, 0.49, 0.17, 0.28, '#ff7aa8'),
  ]));

  // The panes: day-blue until the lamp inside is lit.
  const DAY = new THREE.Color('#8fc2e8'), LIT = new THREE.Color('#ffd35a');
  const pane = (geometry, x, y, z) => { const one = quiet(new THREE.Mesh(geometry, lightMaterial(DAY))); one.position.set(x, y, z); group.add(one); return one; };
  const panes = [
    pane(new THREE.PlaneGeometry(0.2, 0.2), 0.19, BASE + 0.27, FZ + 0.016),
    pane(new THREE.CircleGeometry(0.055, 24), 0, EAVE + 0.13, FZ + 0.104),
  ];
  // The bars of the window, over the pane.
  group.add(made([box(0.2, 0.018, 0.012, 0.19, BASE + 0.27, FZ + 0.02, WHITE), box(0.018, 0.2, 0.012, 0.19, BASE + 0.27, FZ + 0.02, WHITE)]));
  const lamps = [glow(0.19, BASE + 0.27, FZ + 0.08, 0.62, '#ffc56a'), glow(0, EAVE + 0.13, FZ + 0.16, 0.36, '#ffc56a')];
  lamps.forEach((one) => group.add(one));

  const puffMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false });
  const puffs = [0, 1, 2, 3].map(() => { const one = quiet(new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), puffMat.clone())); group.add(one); return one; });

  const tint = new THREE.Color();
  return {
    group,
    update(t) {
      panes.forEach((one, i) => {
        const lit = smooth((t - 1.0 - i * 0.55) / 0.35);
        one.material.color.copy(tint.copy(DAY).lerp(LIT, lit));
        lamps[i].material.opacity = lit * (0.5 + Math.sin(t * 2.4 + i) * 0.06);
      });
      puffs.forEach((one, i) => {
        const k = ((t - 1.6) * 0.42 + i / puffs.length) % 1;
        const on = t > 1.6 + i * 0.3 && k >= 0;
        one.visible = on;
        if (!on) return;
        // Off to the side and hardly up: the word is overhead, and nothing touches a word.
        one.position.set(0.27 + Math.sin(k * 5 + i) * 0.02 + k * 0.26, EAVE + 0.38 + k * 0.07, -0.08);
        one.scale.setScalar(0.5 + k * 0.8);
        one.material.opacity = 0.85 * Math.sin(Math.min(1, k * 1.15) * Math.PI);
      });
    },
  };
}

/**
 * जल: water to drink. A clear jug is tipped over a glass and pours; the glass
 * fills and the jug empties, and then the jug is tipped back. (नल is the
 * brass tap and the hand that turns it: nothing here is brass, there is no
 * hand, and no bucket.)
 */
function waterPicture() {
  const group = new THREE.Group();
  const PALE = '#9fd2f2';
  const clear = (opacity) => new THREE.MeshStandardMaterial({ color: '#dff1fc', transparent: true, opacity, roughness: 0.08, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
  const line = () => new THREE.MeshStandardMaterial({ color: PALE, roughness: 0.2 });

  // The glass, a little to the left.
  const GX = -0.175, R = 0.19, TALL = 0.625, FLOOR = 0.045, IN = R - 0.015;
  const wall = quiet(new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.88, TALL, 40, 1, true), clear(0.3)));
  wall.position.set(GX, TALL / 2, 0);
  const foot = quiet(new THREE.Mesh(new THREE.CylinderGeometry(R * 0.88, R * 0.88, FLOOR, 40), new THREE.MeshStandardMaterial({ color: PALE, transparent: true, opacity: 0.9, roughness: 0.1 })));
  foot.position.set(GX, FLOOR / 2, 0);
  const rim = quiet(new THREE.Mesh(new THREE.TorusGeometry(R, 0.011, 8, 40), line()));
  rim.rotation.x = Math.PI / 2; rim.position.set(GX, TALL, 0);
  // The shine down the glass: what says it is glass and not a blue pot.
  const shineMat = new THREE.MeshBasicMaterial({ color: WHITE, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false });
  const shine = quiet(new THREE.Mesh(new THREE.PlaneGeometry(0.034, TALL * 0.68), shineMat));
  shine.position.set(GX - R * 0.6, TALL * 0.52, R * 0.8); shine.rotation.y = -0.55;
  // What throws the glass's shadow on the stage: the glass itself is too thin to.
  const shadow = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.94, R * 0.88, 0.3, 20), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  shadow.position.set(GX, 0.16, 0); shadow.castShadow = true; shadow.receiveShadow = false; shadow.userData.receiveShadow = false;

  const body = quiet(new THREE.Mesh(new THREE.CylinderGeometry(IN, IN * 0.9, 1, 40), drink(WATER, '#0d6fd0')));
  const top = quiet(new THREE.Mesh(new THREE.CircleGeometry(IN, 40), drink(WATER_LIGHT)));
  top.rotation.x = -Math.PI / 2;
  const ripple = quiet(new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40), new THREE.MeshBasicMaterial({ color: WHITE, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })));
  ripple.rotation.x = -Math.PI / 2;
  group.add(shadow, foot, body, top, ripple);

  // The jug. It is drawn about the tip of its lip, which is where it is tipped. Standing, the lip is at its top left and
  // its handle on its right, turned a little to the child; tipped over to pour it lies along to the right of the glass,
  // lip down and handle up and to the front (straight up, the handle would reach the word).
  const JH = 0.5, JR = 0.165, LIP = 0.13, MOUTH_X = GX + 0.03, MOUTH_Y = TALL + 0.09;
  const jug = new THREE.Group();
  jug.position.set(MOUTH_X, MOUTH_Y, 0);
  const profile = (k) => [[JR * 0.78, 0], [JR, JH * 0.2], [JR, JH * 0.5], [LIP * 0.84, JH * 0.8], [LIP, JH]].map(([r, y]) => new THREE.Vector2(r * k, y));
  const jugWall = quiet(new THREE.Mesh(new THREE.LatheGeometry(profile(1), 40), clear(0.36)));
  jugWall.position.set(LIP, -JH, 0);
  const jugFoot = quiet(new THREE.Mesh(new THREE.CylinderGeometry(JR * 0.78, JR * 0.78, 0.028, 40), new THREE.MeshStandardMaterial({ color: PALE, transparent: true, opacity: 0.9, roughness: 0.1 })));
  jugFoot.position.set(LIP, -JH + 0.014, 0);
  const jugRim = quiet(new THREE.Mesh(new THREE.TorusGeometry(LIP, 0.01, 8, 40), line()));
  jugRim.rotation.x = Math.PI / 2; jugRim.position.set(LIP, 0, 0);
  const lip = quiet(new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), line()));
  lip.scale.set(1.15, 0.3, 0.8); lip.position.set(0.018, -0.006, 0);
  const grip = quiet(new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.02, 10, 24, Math.PI), new THREE.MeshStandardMaterial({ color: '#6fbbea', roughness: 0.25 })));
  grip.rotation.z = -Math.PI / 2; grip.position.set(JR * 0.9, 0, 0);
  const held = new THREE.Group();
  held.position.set(LIP, -JH * 0.48, 0); held.rotation.y = -0.96;
  held.add(grip);
  const jugShine = quiet(new THREE.Mesh(new THREE.PlaneGeometry(JH * 0.46, 0.026), shineMat));
  jugShine.rotation.z = Math.PI / 2; jugShine.position.set(LIP - JR * 0.35, -JH * 0.62, JR * 0.92);
  // The water in it lies along the side that is down, and there is less of it as it is poured.
  const inJug = quiet(new THREE.Mesh(new THREE.LatheGeometry(profile(0.86), 32), drink(WATER, '#0d6fd0')));
  jug.add(inJug, jugFoot, jugWall, jugRim, lip, held, jugShine);
  group.add(jug);

  const streamMat = waterMaterial(WATER_LIGHT, 0.92);
  const stream = quiet(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 1, 14), streamMat));
  const drop = dropMesh(0.03, new THREE.MeshStandardMaterial({ color: WATER, roughness: 0.15, metalness: 0, emissive: new THREE.Color('#1b78c2'), emissiveIntensity: 0.25 }));
  const splash = [0, 1, 2, 3, 4].map(() => quiet(new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 6), streamMat)));
  group.add(stream, drop, ...splash, wall, rim, shine);

  // Held ready, tipped, poured, and tipped back.
  const READY = 1.36, POURING = 1.7, TIP = 0.7, RUN = 0.95, STOP = 3.7, DRY = 3.95, LAST = 4.55;
  const SX = MOUTH_X - 0.014;
  return {
    group,
    update(t) {
      const tipped = smooth((t - TIP) / 0.35) - smooth((t - STOP) / 0.45);
      jug.rotation.z = lerp(READY, POURING, tipped) + Math.sin(t * 2.1) * 0.01;
      const poured = smooth((t - RUN) / (STOP - RUN));
      const share = lerp(0.62, 0.2, poured);
      inJug.scale.set(share, 1, 1);
      inJug.position.set(LIP - (1 - share) * JR * 0.86, -JH + 0.02, 0);

      const running = smooth((t - RUN) / 0.18) * (1 - smooth((t - STOP) / (DRY - STOP)));
      const level = lerp(0.1, 0.52, poured) + (running > 0.5 ? Math.sin(t * 13) * 0.004 : Math.exp(-3 * Math.max(0, t - DRY)) * Math.sin(t * 9) * 0.004);
      body.scale.y = level - FLOOR; body.position.set(GX, (level + FLOOR) / 2, 0);
      top.position.set(GX, level + 0.001, 0);

      stream.visible = running > 0.01;
      if (stream.visible) {
        const reach = Math.min(1, (t - RUN) / 0.16);
        const from = MOUTH_Y - 0.005, to = lerp(from, level, reach);
        stream.position.set(SX, (from + to) / 2, 0);
        stream.scale.set(running * (1 + Math.sin(t * 31) * 0.12), Math.max(0.001, from - to), running * (1 + Math.cos(t * 27) * 0.12));
      }
      // Where the water lands it jumps, and rings run out across the top.
      const beat = ((t - RUN) * 1.7) % 1;
      const late = (t - LAST - 0.3) / 0.6;
      ripple.visible = (running > 0.5 && t > RUN + 0.2) || (late > 0 && late < 1);
      if (ripple.visible) {
        const far = running > 0.5 ? beat : late;
        ripple.position.set(GX, level + 0.004, 0); ripple.scale.setScalar(lerp(0.15, 0.98, far) * IN); ripple.material.opacity = 0.75 * (1 - far);
      }
      splash.forEach((one, i) => {
        const k = ((t * 1.9 + i * 0.2) % 1 + 1) % 1, a = i * 2.4 + Math.floor(t * 1.9 + i * 0.2) * 1.7;
        one.visible = running > 0.6 && t > RUN + 0.3;
        one.position.set(SX + Math.cos(a) * 0.08 * k, level + Math.sin(k * Math.PI) * 0.09, Math.sin(a) * 0.05 * k + 0.03);
        one.scale.setScalar(1 - k * 0.6);
      });
      // One last drop from the lip, when the jug has been tipped back.
      const k = (t - LAST + 0.5) / 0.8;
      drop.visible = k > 0 && k < 1;
      if (drop.visible) {
        const fall = k < 0.55 ? 0 : ((k - 0.55) / 0.45) ** 2;
        drop.position.set(SX, lerp(MOUTH_Y - 0.045, level + 0.03, fall), 0);
        drop.scale.setScalar(k < 0.55 ? 0.4 + (k / 0.55) * 0.6 : 1);
      }
    },
  };
}

/** रस: a tall glass of orange juice, a slice on its rim, and the orange it came from. A straw drops in; bubbles rise. */
function juicePicture() {
  const group = new THREE.Group();
  const FOOT = 0.12, RIM = 0.2, TALL = 0.64, FLOOR = 0.05, GX = -0.08;
  const at = (y) => lerp(FOOT, RIM, y / TALL);
  const glass = glassMaterial();
  const wall = quiet(new THREE.Mesh(new THREE.CylinderGeometry(RIM, FOOT, TALL, 40, 1, true), glass));
  wall.position.set(GX, TALL / 2, 0);
  const foot = quiet(new THREE.Mesh(new THREE.CylinderGeometry(at(FLOOR), FOOT, FLOOR, 40), new THREE.MeshStandardMaterial({ color: '#e6f2f8', transparent: true, opacity: 0.65, roughness: 0.1 })));
  foot.position.set(GX, FLOOR / 2, 0);
  const rim = quiet(new THREE.Mesh(new THREE.TorusGeometry(RIM, 0.009, 8, 40), new THREE.MeshStandardMaterial({ color: WHITE, transparent: true, opacity: 0.85, roughness: 0.1 })));
  rim.rotation.x = Math.PI / 2; rim.position.set(GX, TALL, 0);
  const shine = quiet(new THREE.Mesh(new THREE.PlaneGeometry(0.03, TALL * 0.62), new THREE.MeshBasicMaterial({ color: WHITE, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false })));
  shine.position.set(GX - 0.105, TALL * 0.5, 0.12); shine.rotation.set(0, -0.55, 0.125);
  const shadow = new THREE.Mesh(new THREE.CylinderGeometry(RIM * 0.85, FOOT, 0.4, 20), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  shadow.position.set(GX, 0.21, 0); shadow.castShadow = true; shadow.receiveShadow = false; shadow.userData.receiveShadow = false;

  const FULL = 0.52, JUICE = '#f47200';
  const body = quiet(new THREE.Mesh(new THREE.CylinderGeometry(at(FULL) - 0.013, at(FLOOR) - 0.013, FULL - FLOOR, 40), drink(JUICE, '#ff6a00')));
  body.position.set(GX, (FULL + FLOOR) / 2, 0);
  const top = quiet(new THREE.Mesh(new THREE.CylinderGeometry(at(FULL) - 0.013, at(FULL) - 0.013, 0.014, 40), drink('#ff9a2e')));
  top.position.set(GX, FULL + 0.006, 0);
  group.add(shadow, foot, body, top);

  // A straw of red and white stripes, leaning in the glass.
  const stripes = painted(32, 128, (c) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 32, 128); c.fillStyle = '#e2452f'; for (let y = -32; y < 160; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(32, y + 16); c.lineTo(32, y + 32); c.lineTo(0, y + 16); c.fill(); } });
  const straw = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.74, 14), new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.6 }));
  stick.position.y = 0.37; stick.castShadow = true;
  straw.add(stick);
  group.add(straw);

  // A slice of orange on the rim: rind, pith and the spokes of its flesh.
  const cut = painted(128, 128, (c) => {
    c.fillStyle = '#ff8a1a'; c.beginPath(); c.arc(64, 64, 63, 0, 7); c.fill();
    c.fillStyle = '#fff0d0'; c.beginPath(); c.arc(64, 64, 55, 0, 7); c.fill();
    c.fillStyle = '#ffab2e';
    for (let i = 0; i < 8; i += 1) { c.beginPath(); c.moveTo(64, 64); c.arc(64, 64, 50, (i / 8) * TAU + 0.07, ((i + 1) / 8) * TAU - 0.07); c.closePath(); c.fill(); }
    c.fillStyle = '#fff0d0'; c.beginPath(); c.arc(64, 64, 6, 0, 7); c.fill();
  });
  const faceMat = new THREE.MeshStandardMaterial({ map: cut, roughness: 0.55 });
  const slice = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.022, 36), [new THREE.MeshStandardMaterial({ color: '#ff8a1a', roughness: 0.6 }), faceMat, faceMat]);
  slice.rotation.set(Math.PI / 2, 0, 0.2);
  slice.position.set(GX - RIM + 0.012, TALL + 0.03, 0.02);
  slice.castShadow = true;
  group.add(slice);

  // Beside the glass: a whole orange with its leaf, and a half with its cut face to the child.
  const ORANGE = '#ff8a1a';
  group.add(made([
    ball(0.13, 0.3, 0.13, 0.08, ORANGE, {}, [0.8, 1.08]),
    ball(0.014, 0.3, 0.262, 0.08, '#5a7d2a'),
    { geometry: new THREE.SphereGeometry(0.06, 10, 6), matrix: place(0.335, 0.275, 0.08, { sy: 0.18, sz: 0.55, rz: -0.5 }), color: '#4fae4a' },
  ]));
  const half = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 12, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: ORANGE, roughness: 0.75 }));
  dome.rotation.x = -Math.PI / 2; dome.castShadow = true;
  const flesh = new THREE.Mesh(new THREE.CircleGeometry(0.1, 32), faceMat);
  flesh.position.z = 0.001;
  half.add(dome, flesh);
  half.position.set(0.24, 0.1, 0.33); half.rotation.set(-0.25, -0.35, 0);
  group.add(half);

  const bubbleMat = new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false });
  const bubbles = [0, 1, 2, 3, 4].map(() => { const one = quiet(new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), bubbleMat)); group.add(one); return one; });
  group.add(wall, rim, shine);

  return {
    group,
    update(t) {
      // The straw comes down into the glass, knocks about, and then leans and rocks a little.
      const down = dropped((t - 0.75) / 0.6);
      straw.visible = t > 0.75;
      straw.position.set(GX + 0.045, FLOOR + 0.01 + down * 0.2, -0.02);
      straw.rotation.z = -0.3 + Math.sin(t * 1.3) * 0.05 * smooth((t - 1.5) / 0.5);
      top.position.y = FULL + 0.006 + Math.sin(t * 3) * 0.003;
      bubbles.forEach((one, i) => {
        const k = ((t * 0.55 + i * 0.23) % 1 + 1) % 1, y = lerp(FLOOR + 0.03, FULL - 0.02, k);
        const a = i * 2.3;
        // In front of the juice, or it is hidden inside a thing that is not see-through.
        one.position.set(GX + Math.cos(a) * (at(y) - 0.02) * 0.55 + Math.sin(t * 3 + i) * 0.006, y, Math.abs(Math.sin(a)) * (at(y) - 0.012) * 0.6 + (at(y) - 0.012) * 0.72);
        one.scale.setScalar(0.7 + k * 0.9);
        one.visible = t > 1;
      });
    },
  };
}

/**
 * बस: a red bus on a road that runs the length of the stage, its nose to the
 * child's right, the way reading goes. Its wheels turn and the white lines of
 * the road run back under it: it is driving.
 *
 * It is the last word of the lesson, so it also says goodbye (`plan.recap`):
 * the six words of the lesson come back, small, in a row over the road; the
 * bus is small too, at the left end of it, and drives under each word in
 * turn, from the first to its own, and stops there.
 *
 * `update(since, t)`: `since` is how long it has been there, `t` the second
 * of the step.
 */
function busPicture(plan) {
  const group = new THREE.Group();
  const B = plan.bus, R = plan.recap;

  // The road: a strip along the stage, round at its ends.
  const [LONG, ACROSS] = B.road;
  const road = new THREE.Mesh(new THREE.ShapeGeometry(roundedShape(LONG, ACROSS, ACROSS * 0.46), 16), new THREE.MeshStandardMaterial({ color: '#737a84', roughness: 0.95 }));
  road.rotation.x = -Math.PI / 2; road.position.y = 0.02; road.receiveShadow = true; road.castShadow = false; road.userData.castShadow = false;
  group.add(road);
  const edge = new THREE.Mesh(new THREE.ShapeGeometry(roundedShape(LONG + 0.07, ACROSS + 0.07, ACROSS * 0.5), 16), new THREE.MeshStandardMaterial({ color: '#fff7e0', roughness: 0.9 }));
  edge.rotation.x = -Math.PI / 2; edge.position.y = 0.013; edge.receiveShadow = true; edge.castShadow = false; edge.userData.castShadow = false;
  group.add(edge);
  const PITCH = 0.46, DASHES = Math.ceil(LONG / PITCH) + 1, SPAN = DASHES * PITCH;
  const dashMat = new THREE.MeshBasicMaterial({ color: '#fff7e0', transparent: true, toneMapped: false });
  const dashes = Array.from({ length: DASHES }, () => { const one = quiet(new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.045), dashMat.clone())); one.rotation.x = -Math.PI / 2; group.add(one); return one; });

  // The bus, drawn with its nose to -x and then turned round, a little of its face to the child.
  const L = 1.02, WIDE = 0.4, FLOOR = 0.1, WAIST = 0.33, HEAD = 0.56, BODY = '#e63b2e', BAND = '#fff3dc', GLASS = '#a8dcf7', DARK = '#2b2d33';
  const carrier = new THREE.Group();
  carrier.rotation.y = Math.PI - B.turn;
  carrier.position.y = 0.02;
  group.add(carrier);
  const bus = new THREE.Group();
  const side = WIDE / 2;
  const windows = [];
  for (let i = 0; i < 4; i += 1) windows.push(box(0.15, 0.15, 0.012, -0.17 + i * 0.19, 0.445, side + 0.004, GLASS), box(0.15, 0.15, 0.012, -0.17 + i * 0.19, 0.445, -side - 0.004, GLASS));
  bus.add(made([
    shaded(box(L, WAIST - FLOOR, WIDE, 0, (WAIST + FLOOR) / 2, 0, BODY), [0.86, 1.04]),
    box(L - 0.02, HEAD - WAIST, WIDE - 0.02, 0, (HEAD + WAIST) / 2, 0, BAND),
    box(L + 0.01, 0.045, WIDE + 0.01, 0, HEAD + 0.02, 0, BODY),
    // A rounded brow over the windscreen and a rounded back.
    drum(0.022, 0.022, WIDE + 0.01, -L / 2, HEAD + 0.02, 0, BODY, { rx: Math.PI / 2 }, 12),
    drum(0.022, 0.022, WIDE + 0.01, L / 2, HEAD + 0.02, 0, BODY, { rx: Math.PI / 2 }, 12),
    box(L + 0.012, 0.03, WIDE + 0.012, 0, WAIST - 0.03, 0, '#ffd34d'),
    ...windows,
    // The driver's window by the nose, on the side the child sees, and the door on the other, where a bus here has it.
    box(0.13, 0.15, 0.012, -0.375, 0.445, -side - 0.004, GLASS),
    box(0.13, 0.36, 0.012, -0.375, 0.31, side + 0.005, '#7ec3ea'),
    box(0.012, 0.36, 0.014, -0.375, 0.31, side + 0.007, BODY),
    // The windscreen, the board over it, and the bumpers.
    box(0.012, 0.17, WIDE - 0.08, -L / 2 - 0.004, 0.44, 0, GLASS),
    box(0.012, 0.045, 0.2, -L / 2 - 0.006, 0.59 - 0.045, 0, '#ffd34d'),
    box(0.03, 0.045, WIDE + 0.02, -L / 2 - 0.006, FLOOR + 0.02, 0, '#d9dee3'),
    box(0.03, 0.045, WIDE + 0.02, L / 2 + 0.006, FLOOR + 0.02, 0, '#d9dee3'),
    // Wheel arches.
    drum(0.125, 0.125, WIDE + 0.006, -0.31, 0.105, 0, DARK, { rx: Math.PI / 2 }, 24),
    drum(0.125, 0.125, WIDE + 0.006, 0.3, 0.105, 0, DARK, { rx: Math.PI / 2 }, 24),
  ]));
  const lampMat = lightMaterial('#fff2a8');
  const lamps = [-1, 1].map((s) => { const one = quiet(new THREE.Mesh(new THREE.CircleGeometry(0.035, 16), lampMat)); one.position.set(-L / 2 - 0.012, 0.2, s * 0.12); one.rotation.y = -Math.PI / 2; bus.add(one); return one; });
  const beams = [-1, 1].map((s) => { const one = glow(-L / 2 - 0.03, 0.2, s * 0.12, 0.15, '#ffe9a0'); bus.add(one); return one; });

  const wheels = [];
  for (const x of [-0.31, 0.3]) for (const s of [-1, 1]) {
    const wheel = made([
      drum(0.1, 0.1, 0.07, 0, 0, 0, DARK, { rx: Math.PI / 2 }, 24),
      drum(0.052, 0.052, 0.076, 0, 0, 0, '#ffd34d', { rx: Math.PI / 2 }, 16),
      box(0.02, 0.085, 0.08, 0, 0, 0, '#c99a1e'), box(0.085, 0.02, 0.08, 0, 0, 0, '#c99a1e'),
    ]);
    wheel.position.set(x, 0.1, s * (side - 0.02));
    bus.add(wheel);
    wheels.push(wheel);
  }
  carrier.add(bus);

  return {
    group,
    update(since, t) {
      // Big, in the middle, driving on the spot; then small, at the left end; then along under the words; then stopped under its own.
      const tidy = R ? smooth((t - R.from) / R.tidy) : 0;
      const along = R ? clamp01((t - R.drive[0]) / (R.drive[1] - R.drive[0])) : 0;
      const stopped = R ? t - R.drive[1] : -1;
      const size = lerp(B.size, R ? R.bus : B.size, tidy);
      const x = R ? lerp(0, R.run[0], tidy) + (R.run[1] - R.run[0]) * along : 0;
      carrier.position.x = x;
      carrier.scale.setScalar(size);

      // How long it has driven on the spot: it stops doing that when it is made small.
      const spot = R ? Math.min(since, R.from - (t - since)) : since;
      const going = smooth((spot - 0.7) / 0.8) * (1 - tidy);
      const gone = spot < 0.7 ? 0 : (spot - 0.7 < 0.8 ? (spot - 0.7) ** 2 / 1.6 : 0.4 + (spot - 1.5)) * 0.55; // metres of road, as the bus is drawn
      const rolled = gone + (R ? ((R.run[1] - R.run[0]) * along) / R.bus : 0);
      for (const wheel of wheels) wheel.rotation.z = rolled / 0.1;
      dashes.forEach((one, i) => {
        const at = (((i * PITCH - gone * B.size) % SPAN) + SPAN) % SPAN - SPAN / 2;
        one.position.set(at, 0.027, 0);
        one.material.opacity = clamp01((LONG / 2 - 0.22 - Math.abs(at)) / 0.12);
      });
      const moving = Math.max(going, along > 0 && along < 1 ? 1 : 0);
      bus.position.y = Math.abs(Math.sin(t * 11)) * 0.006 * moving + (stopped > 0 ? swell(stopped, 0.1, 0.35) * 0.05 + swell(stopped, 0.5, 0.3) * 0.03 : 0);
      bus.rotation.z = Math.sin(t * 5.5) * 0.006 * moving - swell(since, 0.7, 0.5) * 0.03 + (stopped > 0 ? ring(stopped, 0, 0.5) * 0.03 : 0);
      const flash = 0.55 + 0.45 * Math.sin(t * 5);
      const lit = Math.max(going, along > 0 ? 1 : 0);
      beams.forEach((one) => { one.material.opacity = lit * 0.55 * (stopped > 0 ? 0.6 + 0.4 * Math.sin(stopped * 14) : flash); });
      lamps.forEach((one) => one.scale.setScalar(1 + lit * 0.15 * flash));
    },
  };
}

const PICTURES = { tap: tapPicture, fruit: bowlPicture, house: housePicture, water: waterPicture, juice: juicePicture, bus: busPicture };

/* ------------------------------------------------------------ the show -- */

/**
 * A blank letter with a face, for "Hello kids!": a rounded tile hanging from
 * its own bit of top line, as a Hindi letter does. `s` is how wide and tall
 * the tile is, `line` how long its top line is in tiles. Its middle is the
 * middle of the tile.
 */
function blankLetter(color, s, line) {
  const pivot = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0, emissive: new THREE.Color(color), emissiveIntensity: 0 });
  const deep = s * 0.16;
  const solid = (shape) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 3, curveSegments: 10 });
    g.translate(0, 0, -deep / 2);
    return g;
  };
  const tile = new THREE.Mesh(solid(roundedShape(s, s, s * 0.22)), paint);
  const bar = new THREE.Mesh(solid(roundedShape(s * line, s * 0.11, s * 0.03)), paint);
  bar.position.y = s * 0.7;
  const stalk = new THREE.Mesh(new THREE.BoxGeometry(s * 0.13, s * 0.22, deep * 0.8), paint);
  stalk.position.y = s * 0.58;
  for (const mesh of [tile, bar, stalk]) { mesh.castShadow = true; mesh.receiveShadow = false; mesh.userData.receiveShadow = false; }
  pivot.add(tile, bar, stalk);

  // The face: two round eyes that look about and blink, a smile, and a little pink on each cheek.
  const front = deep / 2 + 0.017;
  const flat = (geometry, colour, opacity = 1) => quiet(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: colour, toneMapped: false, fog: false, transparent: opacity < 1, opacity })));
  const eyes = [-1, 1].map((side) => {
    const eye = new THREE.Group();
    eye.position.set(side * s * 0.17, s * 0.09, front);
    const pupil = flat(new THREE.CircleGeometry(s * 0.06, 20), '#2b1d14');
    pupil.position.z = 0.002;
    const spot = flat(new THREE.CircleGeometry(s * 0.021, 12), '#ffffff');
    spot.position.set(-s * 0.02, s * 0.024, 0.002);
    pupil.add(spot);
    eye.add(flat(new THREE.CircleGeometry(s * 0.108, 24), '#ffffff'), pupil);
    pivot.add(eye);
    return { eye, pupil };
  });
  const mouth = flat(new THREE.RingGeometry(s * 0.15, s * 0.195, 24, 1, Math.PI * 1.13, Math.PI * 0.74), '#2b1d14');
  mouth.position.set(0, -s * 0.07, front);
  pivot.add(mouth);
  for (const side of [-1, 1]) {
    const cheek = flat(new THREE.CircleGeometry(s * 0.058, 16), '#ffd0d6', 0.55);
    cheek.position.set(side * s * 0.31, -s * 0.1, front);
    pivot.add(cheek);
  }
  return { pivot, paint, eyes, mouth };
}

AFRAME.registerComponent('aksharmel', {
  schema: {
    /** What each step is, in step order, parted by spaces: `hello`, `look:0`, `join:0`, … */
    acts: { type: 'string', default: 'hello' },
    /** Where everything is and when it moves (tools/build/doakshar.js), as JSON. */
    plan: { type: 'string', default: '{}' },
  },

  init() {
    this.acts = this.data.acts.trim().split(/\s+/).map((act) => { const [kind, n] = act.split(':'); return { kind, word: Number(n ?? -1) }; });
    const plan = this.plan = JSON.parse(this.data.plan);
    this.root = new THREE.Group();
    this.el.setObject3D('mesh', this.root);

    const [x, top, z] = plan.at;
    this.here = new THREE.Vector3(x, top, z);

    // The stage: low and long, round at its ends, a paler top inside a rim, its edge eased. It is turned as a round one and then drawn out sideways.
    const { wide, deep: R, top: topColour, side: sideColour, rim } = plan.stage;
    const stage = made([
      shaded(pot([[0, 0], [R + 0.02, 0], [R + 0.02, 0.03], [R, 0.05], [R, top - 0.025], [R - 0.025, top], [0, top]], 0, 0, 0, sideColour, {}, 96), [0.82, 1.02]),
      { geometry: new THREE.CylinderGeometry(R - 0.07, R - 0.07, 0.006, 96), matrix: place(0, top + 0.003, 0), color: topColour },
      { geometry: new THREE.TorusGeometry(R - 0.045, 0.012, 6, 96), matrix: place(0, top, 0, { rx: Math.PI / 2 }), color: rim },
      { geometry: new THREE.CylinderGeometry(R + 0.004, R + 0.004, 0.035, 96, 1, true), matrix: place(0, top - 0.085, 0), color: plan.stage.band },
    ]);
    stage.scale.x = wide / R;
    stage.position.set(x, 0, z);
    this.root.add(stage);

    // A great round of paler page behind everything, like the light of a lamp on a wall.
    if (plan.disc) {
      const disc = quiet(new THREE.Mesh(new THREE.CircleGeometry(plan.disc.radius, 96), new THREE.MeshBasicMaterial({ color: plan.disc.color, toneMapped: false, fog: false })));
      disc.position.set(x, plan.disc.y, z - plan.disc.back);
      this.root.add(disc);
    }

    // The things the words name, each standing on the stage.
    this.things = plan.words.map((word) => {
      const draw = PICTURES[word.thing];
      const thing = draw ? draw(plan) : { group: new THREE.Group(), update() {} };
      // A thing that is tall and thin stands nearer the child than the word does: it is bigger to the eye, and the word is still clear of it.
      thing.group.position.set(this.here.x, this.here.y, this.here.z + (word.front ?? 0));
      thing.group.visible = false;
      this.root.add(thing.group);
      return thing;
    });

    // The two blank letters of "Hello kids!", and the shine that runs along their top line when they are one.
    const H = plan.hello;
    this.tiles = H.colors.map((color, i) => {
      const one = blankLetter(color, H.size, H.line);
      const side = i ? 1 : -1;
      one.apart = side * (H.size * H.line + H.gap) / 2;
      one.joined = side * (H.size * H.line) / 2;
      one.pivot.visible = false;
      this.root.add(one.pivot);
      return one;
    });
    this.tileShine = quiet(new THREE.Sprite(new THREE.SpriteMaterial({ map: glintPicture(), transparent: true, depthWrite: false, opacity: 0, toneMapped: false, fog: false })));
    this.tileShine.renderOrder = 5;
    this.tileShine.visible = false;
    this.root.add(this.tileShine);
    this.el.emit('object3dset', { type: 'mesh', object: this.root }, true);

    // Small stars for the moment two letters meet.
    const star = starShape();
    this.stars = Array.from({ length: 12 }, (_, i) => {
      const one = quiet(new THREE.Mesh(star, new THREE.MeshBasicMaterial({ color: i % 3 ? '#ffb400' : '#ffffff', transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide })));
      one.visible = false;
      one.renderOrder = 5;
      this.root.add(one);
      return one;
    });

    this.words = [];
    this.build();
  },

  /** The letters, once the outlines are here. */
  async build() {
    const { glyphs } = await loadOutlines();
    const plan = this.plan;
    const deep = plan.deep;
    this.words = plan.words.map((word) => {
      const group = new THREE.Group();
      group.visible = false;
      const letters = word.letters.map(({ char, color }, i) => {
        const glyph = glyphs[char];
        if (!glyph) { console.warn(`[aksharmel] no outline for "${char}"`); return null; }
        const letter = solidLetter(glyph, color, deep, true);
        // Each a hair behind the one before it: their top lines overlap where they meet, and two faces in one plane flicker.
        letter.group.position.z = -i * 0.004;
        letter.wide = (glyph.box[2] - glyph.box[0]) / TOP;
        letter.mesh = letter.group.children[0];
        group.add(letter.group);
        return letter;
      }).filter(Boolean);

      // No line is laid over the word: each letter keeps its own top line, in its own colour, and set as type sets
      // them the two lines meet and are one. What is added is only light: a shine that runs along the line as they join.
      const first = letters[0], last = letters[letters.length - 1];
      const left = word.joined[0] - first.wide / 2, right = word.joined[word.joined.length - 1] + last.wide / 2;
      const thick = (TOP - LINE) / TOP;
      const shine = quiet(new THREE.Sprite(new THREE.SpriteMaterial({ map: glintPicture(), transparent: true, depthWrite: false, opacity: 0, toneMapped: false, fog: false })));
      shine.position.set(left, 1 - thick / 2, deep / 2 + 0.05);
      shine.scale.set(0.95, 0.3, 1);
      shine.renderOrder = 5;
      shine.visible = false;
      group.add(shine);

      this.root.add(group);
      return { ...word, group, letters, shine, left, long: right - left };
    });

    // The number of letters, for "Hello kids!": it pops up over the two blank letters when the second has come.
    if (plan.number) {
      const glyph = glyphs[plan.number.char];
      if (glyph) {
        const number = solidLetter(glyph, plan.number.color, deep * 1.3, false);
        number.group.visible = false;
        this.number = number;
        this.root.add(number.group);
      }
    }
    // The lesson's name, over the number.
    if (plan.title) {
      await loadWriting(plan.title.font);
      const title = written(plan.title.parts, plan.title.height);
      title.position.set(...plan.title.at);
      title.visible = false;
      this.title = title;
      this.root.add(title);
    }
    // The letters came after the first walk that switches shadows on: have it walk again.
    this.el.components.shadowed?.apply();
  },

  tick() {
    const act = this.acts[stepNumber() - 1] ?? this.acts[0];
    const t = stepSeconds();
    const plan = this.plan;
    const T = plan.times;
    const here = this.here;

    let showing = -1;      // which word's thing is on the stage
    let since = 0;         // and for how long
    this.starsFrom = -1;   // when the stars flew, and from where
    const starsAt = this.starsAt ??= new THREE.Vector3();

    // The goodbye, in the last word's step: all six words in a row, and the bus under them.
    const R = plan.recap;
    const last = this.words.length - 1;
    const goodbye = R && act.kind === 'join' && act.word === last ? t - R.from : -1;
    const slot = (n) => here.x + (R?.slots[n] ?? 0);
    /** How high the word in place `n` of the row jumps as the bus goes under it. */
    const passed = (n) => swell(t, lerp(R.drive[0], R.drive[1], last ? n / last : 0) - 0.2, 0.5);

    this.words.forEach((word, n) => {
      const mine = act.word === n && (act.kind === 'look' || act.kind === 'join');
      const inRow = goodbye > 0 && !mine;
      word.group.visible = mine || inRow;
      if (!word.group.visible) return;

      if (inRow) {
        // One of the words learnt before: small, in its place in the row, up when its turn comes.
        // Not before the bus has gone small: big, it stands where the row is.
        const from = R.tidy * 0.75 + n * R.beat;
        const k = outBack((goodbye - from) / 0.4);
        word.group.visible = goodbye > from;
        const hop = passed(n);
        word.group.position.set(slot(n), R.foot + hop * 0.07, here.z);
        word.group.scale.setScalar(Math.max(0.001, R.tall * k * (1 + hop * 0.22)));
        word.letters.forEach((letter, i) => {
          const g = letter.group;
          g.visible = true;
          g.position.set(word.joined[i], 0, g.position.z);
          g.rotation.z = 0;
          g.scale.setScalar(1);
          letter.mesh.castShadow = false;
          letter.face.emissiveIntensity = hop * 0.45;
          letter.side.emissiveIntensity = hop * 0.22;
        });
        word.shine.visible = false;
        return;
      }

      const joining = act.kind === 'join';
      const say = word.say ?? T.say;
      const slide = joining ? smooth((t - T.slide[0]) / (T.slide[1] - T.slide[0])) : 0;
      const met = T.slide[1];
      const rise = joining ? smooth((t - T.rise[0]) / (T.rise[1] - T.rise[0])) : 0;
      // In the goodbye this word, too, goes small and into its place in the row.
      const tidy = goodbye > 0 ? smooth(goodbye / R.tidy) : 0;
      const hop = goodbye > 0 ? passed(n) + swell(t, R.drive[1] + 0.25, 0.45) * 0.7 : 0;
      const size = lerp(lerp(plan.look.tall, plan.word.tall, rise), R?.tall ?? 0, tidy);
      const foot = lerp(lerp(plan.look.foot, plan.word.foot, rise), R?.foot ?? 0, tidy) + hop * 0.07;
      // The knock of the two meeting: the word gives, wide and short, and springs back.
      const knock = joining ? ring(t, met) : 0;
      // Said once more when the thing is there.
      const said = joining ? swell(t, say, 0.8) : 0;
      const bob = joining ? Math.sin(t * 1.5) * 0.008 * rise * (1 - tidy) : 0;

      word.group.position.set(lerp(here.x, R ? slot(n) : here.x, tidy), foot + bob, here.z);
      word.group.scale.set(size * (1 + knock * 0.07 + said * 0.06 + hop * 0.22), size * (1 - knock * 0.07 + said * 0.06 + hop * 0.22), size);

      word.letters.forEach((letter, i) => {
        const g = letter.group;
        const x = lerp(word.apart[i], word.joined[i], slide);
        let y = 0, grow = 1, lit = 0;
        if (!joining) {
          // Each comes down at its own moment, lands on the stage with a small bounce, and stands there.
          const k = (t - T.first - i * T.beat) / 0.55;
          g.visible = k > 0;
          grow = pop(k);
          y = (1 - smooth(k * 1.2)) * 0.35;
          // And hops and swells when it is its turn to be said again.
          const turn = swell(t, T.again + i * T.pause, 0.8);
          grow *= 1 + turn * 0.08;
          y += turn * 0.07;
          lit = turn * 0.3 + swell(t, T.first + i * T.beat, 0.9) * 0.25;
          g.rotation.z = 0;
        } else {
          g.visible = true;
          // A lean into the slide, as a thing that hurries has.
          const hurry = Math.sin(slide * Math.PI);
          g.rotation.z = (i === 0 ? -1 : 1) * hurry * 0.05;
          lit = swell(t, met - 0.05, 0.9) * 0.4 + said * 0.3 + hop * 0.45;
        }
        g.position.x = x;
        g.position.y = y;
        g.scale.setScalar(Math.max(0.001, grow));
        // Standing on the stage a letter throws its shadow on it; hung up over it, its shadow would be a stray fleck on the far edge.
        letter.mesh.castShadow = rise < 0.2;
        letter.face.emissiveIntensity = lit;
        letter.side.emissiveIntensity = lit * 0.5;
      });

      // The shine: it runs along the top line from the left, over the place where the two lines have met.
      const run = joining ? (t - met + 0.05) / 0.55 : -1;
      word.shine.visible = run > 0 && run < 1;
      if (word.shine.visible) {
        word.shine.position.x = lerp(word.left - 0.1, word.left + word.long + 0.1, smooth(run));
        word.shine.material.opacity = Math.sin(run * Math.PI) * 0.95;
      }

      if (joining) {
        showing = n;
        since = t - T.thing;
        this.starsFrom = met;
        const seam = (word.joined[0] + word.letters[0].wide / 2 + word.joined[1] - word.letters[1].wide / 2) / 2;
        starsAt.set(here.x + seam * plan.look.tall, plan.look.foot + plan.look.tall * 0.96, here.z + plan.deep);
      }
    });

    // The thing the word names comes up on the stage.
    this.things.forEach((thing, n) => {
      const on = showing === n && since > 0;
      thing.group.visible = on;
      if (!on) return;
      const k = Math.max(0.001, outBack(since / 0.5)) * (plan.words[n].size ?? 1);
      thing.group.scale.set(k, k * (1 + ring(since, 0.4, 0.5) * 0.04), k);
      thing.update(since, t);
    });
    this.dropIn(showing, since);

    // "Hello kids!": two blank letters come down on the stage, look at each other, slide together and are one; over them, the number.
    const hello = act.kind === 'hello';
    const H = plan.hello;
    const joinedFor = t - H.join[1];
    const cheer = H.hops.reduce((sum, at) => sum + swell(t, at, 0.5), 0);
    this.tiles.forEach((one, i) => {
      const a = (t - (H.lands[i] - 0.45)) / 0.45;
      one.pivot.visible = hello && a > 0;
      if (!one.pivot.visible) return;
      const k = smooth((t - H.join[0]) / (H.join[1] - H.join[0]));
      const knock = joinedFor > 0 ? ring(joinedFor, 0, 0.6) : 0;
      const grow = 0.5 + 0.5 * smooth(a * 1.4);
      one.pivot.position.set(here.x + lerp(one.apart, one.joined, k), here.y + H.size / 2 + 0.02 + (1 - outBack(a)) * 0.7 + cheer * 0.09, here.z - i * 0.006);
      one.pivot.scale.set(grow * (1 + knock * 0.06), grow * (1 - knock * 0.08 + cheer * 0.05), grow);
      one.pivot.rotation.z = (i ? 1 : -1) * Math.sin(k * Math.PI) * 0.06;
      one.paint.emissiveIntensity = swell(t, H.lands[i] - 0.1, 0.7) * 0.3 + (joinedFor > 0 ? swell(joinedFor, 0, 0.7) * 0.3 : 0) + cheer * 0.15;
      // It looks at the other until they are one, and then at the child; and it blinks.
      const look = (i ? -1 : 1) * H.size * 0.04 * (smooth((t - H.lands[i] - 0.15) / 0.3) - smooth(joinedFor / 0.35));
      const blink = ((t + i * 0.4) % 2.7) < 0.11 ? 0.12 : 1;
      one.eyes.forEach(({ eye, pupil }) => { pupil.position.x = look; eye.scale.y = blink; });
      one.mouth.scale.setScalar(1 + smooth(joinedFor / 0.3) * 0.22);
    });
    const glint = hello ? (joinedFor + 0.05) / 0.6 : -1;
    this.tileShine.visible = glint > 0 && glint < 1;
    if (this.tileShine.visible) {
      const half = H.size * H.line;
      this.tileShine.position.set(here.x + lerp(-half - 0.08, half + 0.08, smooth(glint)), here.y + H.size * 1.2 + 0.02, here.z + H.size * 0.08 + 0.06);
      this.tileShine.scale.set(H.size * 1.3, H.size * 0.42, 1);
      this.tileShine.material.opacity = Math.sin(glint * Math.PI) * 0.95;
    }
    if (hello && joinedFor > 0) { this.starsFrom = H.join[1]; starsAt.set(here.x, here.y + H.size * 1.2, here.z + 0.12); }

    if (this.number) {
      const N = plan.number;
      const g = this.number.group;
      g.visible = hello && t > N.at;
      if (g.visible) {
        const k = Math.max(0.001, outBack((t - N.at) / 0.45));
        const hop = N.hops.reduce((sum, at) => sum + swell(t, at, 0.5), 0);
        g.position.set(here.x, N.foot + hop * 0.1, here.z);
        g.scale.set(N.tall * k * (1 - hop * 0.04), N.tall * k * (1 + hop * 0.06), N.tall * k);
        g.rotation.y = Math.sin(t * 0.9) * 0.12;
        this.number.face.emissiveIntensity = hop * 0.25 + swell(t, N.at, 0.7) * 0.25;
      }
    }
    if (this.title) {
      this.title.visible = hello;
      if (hello) {
        const k = pop((t - 0.15) / 0.6);
        this.title.scale.setScalar(Math.max(0.001, k));
        this.title.position.y = plan.title.at[1] + Math.sin(t * 1.3) * 0.012;
      }
    }
    this.fly(t);
  },

  /** Small stars fly out from `starsAt`, from the second `starsFrom` of the step. */
  fly(t) {
    const starsAt = this.starsAt, starsFrom = this.starsFrom;
    this.stars.forEach((star, i) => {
      const u = starsFrom < 0 ? -1 : (t - starsFrom) / 0.8;
      star.visible = u > 0 && u < 1;
      if (!star.visible) return;
      const a = (i / this.stars.length) * TAU + 0.3, far = (0.14 + 0.5 * (1 - (1 - u) ** 2)) * (i % 2 ? 1 : 0.62);
      star.position.set(starsAt.x + Math.cos(a) * far, starsAt.y + Math.sin(a) * far * 0.8 + u * 0.05, starsAt.z + 0.06);
      star.rotation.z = u * 3 + i;
      star.scale.setScalar((i % 2 ? 0.055 : 0.038) * Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.5) * (1 - u * u));
      star.material.opacity = 1 - u * u;
    });
  },

  /**
   * The lesson's own models that belong to a picture (the fruit in the bowl):
   * each is dropped into its place when its turn comes, and then gives a
   * little hop now and then. They are the lesson's, so that they are fetched
   * and counted with everything else; here they are only moved.
   */
  dropIn(showing, since) {
    const lists = this.plan.models ?? {};
    for (const [thing, list] of Object.entries(lists)) {
      const n = this.plan.words.findIndex((word) => word.thing === thing);
      const on = showing === n;
      for (const [i, one] of list.entries()) {
        const el = (this.models ??= {})[one.id] ??= document.getElementById(one.id);
        if (!el) continue;
        const o = el.object3D;
        const k = on ? (since - one.wait) / 0.7 : -1;
        if (k <= 0) { o.scale.setScalar(0.0001); continue; }
        const [x, y, z] = one.at;
        const hop = swell(since, 3.2 + i * 0.45, 0.45) + swell(since, 5.4 + i * 0.3, 0.45);
        o.position.set(this.here.x + x, this.here.y + y + dropped(k) * 0.55 + hop * 0.05, this.here.z + z);
        o.scale.setScalar(one.scale * Math.min(1, k * 4));
        o.rotation.set(one.turn[0], one.turn[1], one.turn[2] + Math.sin(since * 2 + i) * 0.03 * Math.min(1, k));
      }
    }
  },

  remove() {
    // The matte material is every builder's; it is not this one's to throw away.
    const shared = flatMaterial();
    this.root.traverse((one) => {
      one.geometry?.dispose();
      for (const material of [].concat(one.material ?? [])) if (material !== shared) { material.map?.dispose?.(); material.dispose?.(); }
    });
    this.el.removeObject3D('mesh');
  },
});
