/**
 * आलू कचालू as a little play, on one low stand close to the child
 * (tools/build/kavitaaloo.js). Nothing else is in the room.
 *
 *   aloonatak   the stand, a pale round of light behind it, the basket of
 *               sleepy brinjals, Beta Aloo and Mummy Aloo, the line of the
 *               poem written over them, and what everybody does on each step
 *
 * The cast is drawn here, big: Beta Aloo stands about 1.05 m tall and Mummy
 * about 1.25 m, like soft toys on a table, so their faces are read from where
 * the child stands. Every face has eyes that open, shut, laugh and cry, and a
 * mouth for each mood.
 *
 * The poem's lines are written by the browser's own text shaper (the solid
 * letters have no Hindi vowel signs), with the line's key word in colour.
 *
 * Everything moves on the step's own clock (lesson-seconds.js): every headset
 * shows the same moment, and Pause holds it.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.3) => clamp01(Math.min((t - from) / soft, (to - t) / soft));

/**
 * The language the class is hearing: the folder of the clip the narrator is
 * playing (a headset is told the language only that way), or else the page's
 * own. The whole poem takes a different time to say in each.
 */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/** One mesh of plain colours. */
function solid(parts, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/* ------------------------------------------------------------- faces -- */

const INK = '#3a2414';

/**
 * A face's pieces, each its own mesh so it can be shown or hidden. `r` is the
 * half-width of the body it is on, `z` how far forward its skin is, `y` the
 * height of the eyes. `pale` is for a dark skin (a brinjal): the lines are
 * drawn light.
 */
function face(r, { z = r * 0.9, y = r * 0.22, wide = r * 0.3, bindi = false, pale = false, proud = r * 0.07, cheek = 1.75 } = {}) {
  const f = {};
  /** How far forward the mouth is: lower on the body the skin is nearer than at the eyes. */
  const m = z + proud;
  const line = pale ? '#f3e6ff' : INK;
  const arc = (s, turn, lift = 0) => ({
    geometry: new THREE.TorusGeometry(r * 0.13, r * 0.032, 6, 16, Math.PI),
    matrix: place(s * wide, y + lift, z + r * 0.02, { rz: turn }),
    color: line,
  });
  // Open eyes: the whites stay, the dark middles look where the play says (gaze()).
  f.open = new THREE.Group();
  f.open.add(solid([-1, 1].map((s) => (
    { geometry: new THREE.SphereGeometry(r * 0.2, 16, 12), matrix: place(s * wide, y, z - r * 0.07, { sz: 0.6 }), color: '#ffffff' }
  )), false));
  f.open.userData.middles = solid([-1, 1].flatMap((s) => [
    { geometry: new THREE.SphereGeometry(r * 0.115, 14, 10), matrix: place(s * wide * 0.97, y - r * 0.02, z + r * 0.035, { sz: 0.6 }), color: '#1c1410' },
    { geometry: new THREE.SphereGeometry(r * 0.04, 8, 6), matrix: place(s * wide * 0.97 + r * 0.04, y + r * 0.035, z + r * 0.09), color: '#ffffff' },
  ]), false);
  f.open.add(f.open.userData.middles);
  f.open.userData.reach = r * 0.07;
  // Asleep: two soft curves, like a bowl. Laughing: the same curves the other way up.
  f.sleep = solid([-1, 1].map((s) => arc(s, Math.PI, r * 0.03)), false);
  f.happy = solid([-1, 1].map((s) => arc(s, 0, -r * 0.05)), false);
  // Crying: eyes squeezed shut under sad brows.
  f.sad = solid([-1, 1].flatMap((s) => [
    arc(s, Math.PI, r * 0.02),
    { geometry: new THREE.BoxGeometry(r * 0.3, r * 0.05, r * 0.03), matrix: place(s * wide, y + r * 0.27, z, { rz: -s * 0.42 }), color: line },
  ]), false);
  f.smile = solid([{ geometry: new THREE.TorusGeometry(r * 0.22, r * 0.035, 6, 20, Math.PI), matrix: place(0, y - r * 0.34, m, { rz: Math.PI }), color: pale ? line : '#7a2a1a' }], false);
  f.laugh = solid([
    { geometry: new THREE.CircleGeometry(r * 0.28, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.3, m), color: '#5a1612' },
    { geometry: new THREE.CircleGeometry(r * 0.15, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.48, m + r * 0.01, { sy: 0.55 }), color: '#f0707c' },
  ], false);
  f.wail = solid([
    { geometry: new THREE.CircleGeometry(r * 0.2, 22), matrix: place(0, y - r * 0.5, m, { sx: 1.15, sy: 0.85 }), color: '#5a1612' },
    { geometry: new THREE.CircleGeometry(r * 0.11, 16), matrix: place(0, y - r * 0.58, m + r * 0.01, { sy: 0.55 }), color: '#f0707c' },
  ], false);
  f.oh = solid([{ geometry: new THREE.CircleGeometry(r * 0.13, 18), matrix: place(0, y - r * 0.42, m, { sy: 1.15 }), color: pale ? '#3a1458' : '#5a1612' }], false);
  f.cheeks = solid([-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 0.11, 12, 8), matrix: place(s * wide * cheek, y - r * 0.3, z - r * 0.08, { sz: 0.4 }), color: pale ? '#c07ae0' : '#f09a86' })), false);
  if (bindi) f.bindi = solid([{ geometry: new THREE.SphereGeometry(r * 0.06, 10, 8), matrix: place(0, y + r * 0.34, z - r * 0.025, { sz: 0.5 }), color: '#d0102a' }], false);
  return f;
}

/** Show one face: which eyes, which mouth. */
function look(who, eyes, mouth) {
  const f = who.face;
  for (const e of ['open', 'sleep', 'happy', 'sad']) if (f[e]) f[e].visible = e === eyes;
  for (const m of ['smile', 'laugh', 'wail', 'oh']) if (f[m]) f[m].visible = m === mouth;
  if (f.cheeks) f.cheeks.visible = mouth !== 'wail';
}

/** Where open eyes look: -1 is the child's left, 1 the child's right; `up` likewise. */
function gaze(who, side = 0, up = 0) {
  const e = who.face.open;
  e.userData.middles.position.set(side * e.userData.reach, up * e.userData.reach * 0.7, 0);
}

/* ---------------------------------------------------------- the cast -- */

/** A patch of a ball, stretched as a potato's body is: cloth that lies on the skin. */
function onBody(r, proud, { from = 0, to = Math.PI, tilt = 0, back = 0 } = {}) {
  const geometry = new THREE.SphereGeometry(r * proud, 36, 10, 0, Math.PI * 2, from, to - from);
  const matrix = new THREE.Matrix4().makeTranslation(0, 0, back)
    .multiply(new THREE.Matrix4().makeScale(1, 1.22, 0.9))
    .multiply(new THREE.Matrix4().makeRotationZ(tilt));
  return { geometry, matrix };
}

/**
 * A potato person: a lumpy golden body with a face, little arms and feet.
 * `r` is its half-width; it stands about 2.6 r tall. Its group's place is the
 * ground under its feet.
 */
function potato(r, seed, { bindi = false, sari, cap } = {}) {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  let k = seed;
  const random = () => { k = (k * 16807) % 2147483647; return (k - 1) / 2147483646; };
  const parts = [{ geometry: new THREE.SphereGeometry(r, 40, 28), matrix: place(0, 0, 0, { sx: 1, sy: 1.22, sz: 0.9 }), color: '#d9a14f', shade: [0.8, 1.08], lumpy: 0.045 }];
  // The little dark eyes a potato has: a few, away from the face.
  for (let i = 0; i < 16; i += 1) {
    const a = random() * Math.PI * 2, b = (random() - 0.5) * 2.2;
    const x = Math.cos(a) * Math.cos(b) * r, y = Math.sin(b) * r * 1.2, z = Math.sin(a) * Math.cos(b) * r * 0.88;
    if (z > r * 0.1 && Math.abs(y) < r * 0.8) continue; // not on the face
    if (z > 0 && y < -r * 0.5 && Math.abs(x) < r * 0.5) parts.push({ geometry: new THREE.SphereGeometry(r * 0.04, 6, 4), matrix: place(x, y, z), color: '#b8853f' });
    else parts.push({ geometry: new THREE.SphereGeometry(r * 0.045, 6, 4), matrix: place(x, y, z), color: '#b07c3a' });
  }
  if (sari) {
    // Mummy's sari: wrapped round her below the face, its gold edge, and the end of it up over one shoulder. Her hair in a bun.
    parts.push({ ...onBody(r, 1.055, { from: Math.PI * 0.645 }), color: sari, shade: [0.82, 1.04] });
    parts.push({ ...onBody(r, 1.062, { from: Math.PI * 0.625, to: Math.PI * 0.652 }), color: '#f6c22e' });
    parts.push({ ...onBody(r, 1.07, { from: Math.PI * 0.7, to: Math.PI * 0.8, tilt: 0.9 }), color: sari, shade: [0.9, 1.1] });
    parts.push({ ...onBody(r, 1.09, { from: 0, to: Math.PI * 0.3, back: -r * 0.07 }), color: '#2a1a12', shade: [0.9, 1.5] });
    parts.push({ geometry: new THREE.SphereGeometry(r * 0.3, 18, 12), matrix: place(0, r * 1.26, -r * 0.3), color: '#2a1a12', shade: [0.9, 1.5] });
    parts.push({ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.035, 6, 18), matrix: place(0, r * 1.1, -r * 0.24, { rx: Math.PI / 2 - 0.3 }), color: '#f6c22e' });
  }
  if (cap) {
    // Beta's cap: a round cap with a peak in front and a button on top.
    parts.push({ ...onBody(r, 1.085, { from: 0, to: Math.PI * 0.3 }), color: cap, shade: [0.85, 1.1] });
    parts.push({ geometry: new THREE.CylinderGeometry(r * 0.46, r * 0.46, r * 0.05, 22, 1, false, -Math.PI / 2, Math.PI), matrix: place(0, r * 0.75, r * 0.6, { rx: 0.22 }), color: cap, shade: [0.78, 0.9] });
    parts.push({ geometry: new THREE.SphereGeometry(r * 0.09, 10, 8), matrix: place(0, r * 1.32, 0), color: '#ffd23c' });
  }
  body.add(solid(parts, true));
  const f = face(r, { bindi, z: r * 0.84 });
  Object.values(f).forEach((m) => body.add(m));
  // Arms: one at each side, turning at the shoulder.
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * r * 0.93, -r * 0.02, r * 0.05);
    shoulder.add(solid([
      { geometry: new THREE.CapsuleGeometry(r * 0.085, r * 0.42, 4, 10), matrix: place(0, -r * 0.3, 0), color: '#c48d42' },
      { geometry: new THREE.SphereGeometry(r * 0.13, 12, 8), matrix: place(0, -r * 0.6, 0), color: '#d9a14f' },
    ]));
    shoulder.rotation.z = s * 0.35;
    body.add(shoulder);
    return shoulder;
  });
  body.add(solid([-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 0.19, 14, 10), matrix: place(s * r * 0.4, -r * 1.2, r * 0.14, { sy: 0.6, sz: 1.35 }), color: '#a9743a' }))));
  body.position.y = r * 1.31;
  const who = { group: g, body, face: f, arms, r };
  look(who, 'open', 'smile');
  return who;
}

/**
 * A brinjal person, sitting up: one smooth purple body, wide below and
 * narrow above, a green cap and stalk, a sleepy face. `h` is its height; its
 * group's place is under it. `foot` gives it the leg that kicks.
 */
function brinjal(h, { foot = false } = {}) {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  const outline = new THREE.SplineCurve([[0, 0], [0.17, 0.012], [0.29, 0.08], [0.36, 0.21], [0.375, 0.35], [0.34, 0.5], [0.275, 0.64], [0.2, 0.76], [0.15, 0.85], [0.11, 0.91], [0, 0.94]]
    .map(([x, y]) => new THREE.Vector2(x * h, y * h))).getPoints(30);
  outline.forEach((p) => { p.x = Math.max(0, p.x); });
  const parts = [
    { geometry: new THREE.LatheGeometry(outline, 30), matrix: place(0, 0, 0), color: '#7d3fb8', shade: [0.66, 1.2] },
    // The shine a brinjal has.
    { geometry: new THREE.SphereGeometry(h * 0.045, 8, 6), matrix: place(-h * 0.21, h * 0.56, h * 0.24, { sy: 2.4, sz: 0.35, rz: 0.22 }), color: '#b48be6' },
    { geometry: new THREE.SphereGeometry(h * 0.21, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), matrix: place(0, h * 0.79, 0, { sy: 0.85 }), color: '#5e9a36', shade: [0.85, 1.12] },
    { geometry: new THREE.CylinderGeometry(h * 0.035, h * 0.055, h * 0.17, 7), matrix: place(h * 0.02, h * 1.02, 0, { rz: -0.3 }), color: '#4f8a2c' },
  ];
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    parts.push({ geometry: new THREE.SphereGeometry(h * 0.11, 8, 6), matrix: place(Math.cos(a) * h * 0.19, h * 0.79, Math.sin(a) * h * 0.19, { sy: 0.4, ry: -a }), color: '#5e9a36' });
  }
  body.add(solid(parts, true));
  const f = face(h * 0.36, { z: h * 0.355, y: h * 0.44, wide: h * 0.125, pale: true, proud: h * 0.022, cheek: 1.4 });
  Object.values(f).forEach((m) => body.add(m));
  const who = { group: g, body, face: f, h };
  if (foot) {
    // The leg that kicks: it turns at the hip, low on the side nearest Beta.
    who.leg = new THREE.Group();
    who.leg.position.set(h * 0.25, h * 0.2, h * 0.2);
    who.leg.add(solid([
      { geometry: new THREE.CapsuleGeometry(h * 0.08, h * 0.26, 4, 8), matrix: place(0, -h * 0.2, 0), color: '#6a31a0' },
      { geometry: new THREE.SphereGeometry(h * 0.14, 14, 10), matrix: place(h * 0.04, -h * 0.44, 0, { sy: 0.8, sx: 1.3 }), color: '#8ed05a' },
    ]));
    body.add(who.leg);
  }
  look(who, 'sleep', 'smile');
  return who;
}

/** A big wicker basket, open at the top, `r` across its mouth. */
function basket(r, h) {
  const foot = r * 0.8;
  const parts = [
    { geometry: new THREE.CylinderGeometry(r, foot, h, 40, 1, true), matrix: place(0, h / 2, 0), color: '#d6a252', shade: [0.7, 1.06] },
    { geometry: new THREE.CylinderGeometry(foot, foot, 0.02, 40), matrix: place(0, 0.01, 0), color: '#8a6030' },
    { geometry: new THREE.TorusGeometry(r, r * 0.06, 10, 40), matrix: place(0, h, 0, { rx: Math.PI / 2 }), color: '#b07c36' },
    // The dark inside, just under the rim: the brinjals sit on it.
    { geometry: new THREE.SphereGeometry(r * 0.97, 28, 8, 0, Math.PI * 2, 0, Math.PI / 2), matrix: place(0, h * 0.6, 0, { sy: 0.26 }), color: '#5a3a1c' },
  ];
  for (let i = 1; i < 5; i += 1) {
    const y = (h * i) / 5, rr = foot + (r - foot) * (i / 5);
    parts.push({ geometry: new THREE.TorusGeometry(rr + 0.005, r * 0.022, 5, 40), matrix: place(0, y, 0, { rx: Math.PI / 2 }), color: '#b98638' });
  }
  for (let i = 0; i < 20; i += 1) {
    const a = (i / 20) * Math.PI * 2;
    parts.push({ geometry: new THREE.CylinderGeometry(r * 0.015, r * 0.015, h * 1.02, 5), matrix: place(Math.cos(a) * (foot + r) / 2, h / 2, Math.sin(a) * (foot + r) / 2, { rz: -Math.cos(a) * 0.2, rx: Math.sin(a) * 0.2 }), color: '#c08e46' });
  }
  return solid(parts);
}

/* ------------------------------------------------- signs and writing -- */

/** A sprite of one sign: a letter, or a shape drawn by `draw`. */
function signSprite(drawing) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  drawing(ctx);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false }));
  s.userData.castShadow = false;
  s.visible = false;
  return s;
}

const letterSign = (char, fill, edge) => (ctx) => {
  ctx.font = 'bold 104px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 14; ctx.strokeStyle = edge; ctx.strokeText(char, 64, 70);
  ctx.fillStyle = fill; ctx.fillText(char, 64, 70);
};

const starSign = (ctx) => {
  ctx.translate(64, 64);
  ctx.beginPath();
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2, d = i % 2 ? 26 : 58;
    ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fillStyle = '#ffd23c'; ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = '#f08a1c'; ctx.stroke();
};

function heart(size, color) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.5); shape.bezierCurveTo(-0.75, 0.1, -0.45, 0.75, 0, 0.36); shape.bezierCurveTo(0.45, 0.75, 0.75, 0.1, 0, -0.5);
  const h = new THREE.Mesh(new THREE.ShapeGeometry(shape, 10), new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  h.scale.setScalar(size);
  h.userData.castShadow = false;
  h.userData.size = size;
  h.visible = false;
  return h;
}

/** The Devanagari face the cards use too (glyph.js): fetched once. */
let hindiFace = null;
function loadHindi() {
  hindiFace ??= new FontFace('AlooHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load()
    .then((f) => { document.fonts.add(f); })
    .catch(() => {});
  return hindiFace;
}

/**
 * One line of writing, standing up and facing the child: `bits` is the line
 * in pieces, each `[text, colour]`; `tall` is the height of a letter's body
 * in metres. The browser's own shaper sets the Hindi, so every vowel sign
 * sits where it should. Drawn thick, with a pale edge round every stroke.
 */
function writing(bits, tall) {
  const SIZE = 150, PAD = 40;
  const canvas = document.createElement('canvas');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.visible = false;
  mesh.userData.ready = false;
  loadHindi().then(() => {
    const ctx = canvas.getContext('2d');
    const font = `${SIZE}px "AlooHindi", sans-serif`;
    ctx.font = font;
    const widths = bits.map(([text]) => ctx.measureText(text).width);
    const wide = widths.reduce((a, b) => a + b, 0);
    canvas.width = Math.ceil(wide + PAD * 2);
    canvas.height = Math.ceil(SIZE * 1.9);
    ctx.font = font;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const base = SIZE * 1.28;
    // First the pale edge under everything, then the ink.
    let x = PAD;
    bits.forEach(([text], i) => { ctx.lineWidth = SIZE * 0.2; ctx.strokeStyle = '#fffaf0'; ctx.strokeText(text, x, base); x += widths[i]; });
    x = PAD;
    bits.forEach(([text, color], i) => {
      ctx.lineWidth = SIZE * 0.045; ctx.strokeStyle = color; ctx.strokeText(text, x, base);
      ctx.fillStyle = color; ctx.fillText(text, x, base);
      x += widths[i];
    });
    texture.needsUpdate = true;
    // A letter's body (the part under the top line) is about 0.62 of the font size.
    const metre = tall / (SIZE * 0.62);
    mesh.scale.set(canvas.width * metre, canvas.height * metre, 1);
    mesh.userData.wide = canvas.width * metre;
    mesh.userData.high = canvas.height * metre;
    mesh.userData.ready = true;
  });
  return mesh;
}

/* -------------------------------------------------------- the play -- */

const BROWN = '#5a3310';
const LINES = {
  title: { tall: 0.24, bits: [['आलू ', '#d9791f'], ['कचालू', '#c2452d']] },
  one: { tall: 0.17, bits: [['आलू कचालू ', '#d9791f'], ['बेटा ', BROWN], ['कहाँ', '#e0572a'], [' गए थे?', BROWN]] },
  two: { tall: 0.17, bits: [['बैंगन', '#7a35b0'], [' की टोकरी में ', BROWN], ['सो', '#2f6fe0'], [' रहे थे।', BROWN]] },
  three: { tall: 0.17, bits: [['बैंगन', '#7a35b0'], [' ने ', BROWN], ['लात', '#e0572a'], [' मारी, ', BROWN], ['रो', '#2f8fe0'], [' रहे थे।', BROWN]] },
  four: { tall: 0.17, bits: [['मम्मी', '#d6336c'], [' ने ', BROWN], ['प्यार', '#e8457a'], [' किया, ', BROWN], ['हँस', '#e08a1c'], [' रहे थे।', BROWN]] },
  bye: { tall: 0.3, bits: [['टाटा!', '#d9791f']] },
};

/** Nothing that floats (a Z, a heart, a "?") rises above this, in metres over the stand: the writing is above it. */
const CEILING = 1.34;

/**
 * `acts`, in step order:
 *   hello     Beta Aloo alone: he waves, yawns, and hops into the basket of brinjals to sleep
 *   search    Mummy Aloo comes looking, this way and that, a "?" beside her; he sleeps on
 *   sleep     she finds him: he sleeps among the brinjals, the Zs rising
 *   kick      the brinjal beside him stretches in its sleep and its foot bumps him out; he cries
 *   love      Mummy comes and cuddles him, hearts rise, and he laughs
 *   together  the whole poem again, line by line, and then they dance
 *   bye       both wave
 */
AFRAME.registerComponent('aloonatak', {
  schema: {
    acts: { type: 'string', default: '' },
    /** How tall the stand is: its top is the entity's place. */
    stand: { type: 'number', default: 0.5 },
    /** The stand's half-width and half-depth. */
    wide: { type: 'number', default: 1.85 },
    deep: { type: 'number', default: 0.7 },
    /** The pale round behind: its colour. */
    glow: { type: 'color', default: '#fff8e4' },
    /**
     * The step that says the whole poem, for each language it is said in: when
     * each of the four lines starts, when the kick lands, and when the dance
     * starts, in seconds. `hi:2 4.5 7.1 10.7 7.75 14;en:…`
     */
    verse: { type: 'string', default: 'hi:2 4.5 7.1 10.7 7.75 14' },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    this.verse = Object.fromEntries(this.data.verse.split(';').filter(Boolean).map((v) => {
      const [lang, times] = v.split(':');
      return [lang.trim(), times.trim().split(/\s+/).map(Number)];
    }));
    const root = new THREE.Group();
    this.el.setObject3D('mesh', root);
    const { stand: H, wide: W, deep: D } = this.data;

    // Where things are on the stand, in metres from its middle.
    this.BASKET = { x: -1.02, z: -0.05 };
    this.NEST = { x: this.BASKET.x + 0.14, y: 0.14, z: this.BASKET.z };
    this.OUT = { x: 0.06, z: 0.14 };
    this.MUM = { x: 1.12, z: 0.02 };
    this.SEEK = { x: 0.62, z: 0.06 };
    this.HUG = { x: 0.8, z: -0.06 };

    // The stand: a low oval table, a pale top, a warm side.
    const table = solid([
      { geometry: new THREE.CylinderGeometry(1, 1, 0.07, 72), matrix: place(0, -0.035, 0, { sx: W, sz: D }), color: '#ffdc9c' },
      { geometry: new THREE.CylinderGeometry(0.985, 0.97, H - 0.07, 72, 1, true), matrix: place(0, -0.07 - (H - 0.07) / 2, 0, { sx: W, sz: D }), color: '#ec9a5c', shade: [0.8, 1.02] },
    ], false);
    table.userData.receiveShadow = true;
    root.add(table);

    // The pale round behind everybody: the words are read against it.
    const round = new THREE.Mesh(new THREE.CircleGeometry(2.6, 96), new THREE.MeshBasicMaterial({ color: this.data.glow, fog: false, toneMapped: false }));
    round.position.set(0, 0.95, -1.5);
    round.userData.castShadow = false; round.userData.receiveShadow = false;
    root.add(round);

    // The basket, a long one, and the brinjals asleep in it.
    this.tokri = new THREE.Group();
    this.tokri.position.set(this.BASKET.x, 0, this.BASKET.z);
    const wicker = basket(0.5, 0.36);
    wicker.scale.set(1.24, 1, 1);
    this.tokri.add(wicker);
    root.add(this.tokri);
    this.brinjals = [[0.47, -0.27, 0.62, -0.1], [-0.2, -0.36, 0.72, 0.06]].map(([x, z, h, lean]) => {
      const b = brinjal(h);
      b.group.position.set(x, 0.31, z);
      b.lean = lean;
      this.tokri.add(b.group);
      return b;
    });
    this.kicker = brinjal(0.56, { foot: true });
    this.kicker.group.position.set(-0.44, 0.31, 0.14);
    this.kicker.lean = 0.12;
    this.tokri.add(this.kicker.group);

    this.beta = potato(0.4, 11, { cap: '#2f6fe0' });
    this.mummy = potato(0.48, 29, { bindi: true, sari: '#e63f7a' });
    root.add(this.beta.group, this.mummy.group);

    this.zs = [0, 1, 2].map(() => signSprite(letterSign('Z', '#4f86ee', '#ffffff')));
    this.what = signSprite(letterSign('?', '#f07a1c', '#ffffff'));
    this.bump = signSprite(starSign);
    this.notes = [['♪', '#e8457a'], ['♫', '#2f6fe0'], ['♪', '#3aa050']].map(([n, c]) => signSprite(letterSign(n, c, '#ffffff')));
    root.add(...this.zs, this.what, this.bump, ...this.notes);
    this.tears = [0, 1, 2, 3, 4, 5].map(() => {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), new THREE.MeshStandardMaterial({ color: '#3fa8ff', roughness: 0.3 }));
      d.userData.castShadow = false;
      d.visible = false;
      root.add(d);
      return d;
    });
    this.hearts = [0, 1, 2, 3].map((i) => heart(0.17, i % 2 ? '#ff7a9c' : '#ff3f6e'));
    root.add(...this.hearts);

    // The writing, over everybody's heads.
    this.words = {};
    for (const [key, { bits, tall }] of Object.entries(LINES)) {
      const w = writing(bits, tall);
      w.position.set(0, key === 'title' || key === 'bye' ? 1.88 : 1.84, -0.5);
      root.add(w);
      this.words[key] = w;
    }
  },

  /** Show one line of writing, popping up at `since` seconds into the step (or not at all). */
  write(key, since, t, until = Infinity) {
    const w = this.words[key];
    if (!w || !w.userData.ready || t < since || t > until) return;
    const u = clamp01((t - since) / 0.35), out = clamp01((until - t) / 0.25);
    const pop = (1 + 0.12 * Math.sin(Math.PI * u)) * (0.6 + 0.4 * smooth(u));
    w.visible = true;
    w.scale.set(w.userData.wide * pop, w.userData.high * pop, 1);
    w.material.opacity = Math.min(u * 1.5, out, 1);
  },

  tick() {
    if (!showing(this.el)) return;
    const act = this.acts[Math.max(0, stepNumber() - 1)] ?? 'hello';
    const t = stepSeconds(), T = lessonSeconds();
    const { beta, mummy, kicker, brinjals, BASKET, NEST, OUT, MUM, SEEK, HUG } = this;
    const everyBrinjal = [...brinjals, kicker];

    /* Everybody at rest; each act then moves what it needs. */
    const rest = (who) => {
      who.group.rotation.set(0, 0, 0); who.group.scale.setScalar(1); who.group.visible = true;
      who.body.rotation.set(0, 0, 0); who.body.scale.set(1, 1, 1);
      who.arms?.forEach((a, i) => { a.rotation.set(0, 0, (i ? 1 : -1) * 0.35); });
      gaze(who, 0, 0);
    };
    rest(beta); rest(mummy);
    mummy.group.position.set(MUM.x, 0, MUM.z);
    this.tokri.scale.setScalar(1);
    for (const b of everyBrinjal) {
      b.body.rotation.set(0, 0, b.lean + 0.025 * Math.sin(T * 1.7 + b.h * 40));
      b.body.scale.set(1, 1 + 0.03 * Math.sin(T * 1.9 + b.h * 30), 1);
      gaze(b, 0, 0);
      look(b, 'sleep', 'smile');
    }
    kicker.leg.rotation.set(0, 0, 0);
    for (const s of [...this.zs, this.what, this.bump, ...this.notes, ...this.tears, ...this.hearts]) s.visible = false;
    for (const w of Object.values(this.words)) w.visible = false;
    let line = null, lineAt = 0, lineTo = Infinity;

    /* The moves the acts share. */
    const blink = (who, mouth = 'smile') => look(who, (T + who.r * 7) % 3.3 < 0.13 ? 'sleep' : 'open', mouth);
    const bounce = (who, high = 0.07, phase = 0, speed = 4) => { who.group.position.y += high * Math.abs(Math.sin(T * speed + phase)); };
    const wave = (who, s, much) => { who.arms[s > 0 ? 1 : 0].rotation.z = s * (0.35 + much * (2.25 + 0.35 * Math.sin(T * 7))); };
    const standAt = (who, p) => who.group.position.set(p.x, 0, p.z);
    /** The brinjals awake: eyes open (a blink now and then), looking `side`, with this mouth. */
    const awake = (mouth = 'smile', side = 0, sway = 0) => {
      for (const b of everyBrinjal) {
        look(b, (T + b.h * 9) % 2.9 < 0.12 ? 'sleep' : 'open', mouth);
        gaze(b, side, 0);
        if (sway) b.body.rotation.z = b.lean + sway * Math.sin(T * 5 + b.h * 20);
      }
    };

    const asleep = (zs = 1) => {
      beta.group.position.set(NEST.x, NEST.y, NEST.z);
      beta.group.rotation.set(-0.22, 0, -0.2); // lying back among the brinjals
      beta.body.scale.set(1 + 0.03 * Math.sin(T * 2.1), 1 + 0.045 * Math.sin(T * 2.1), 1);
      look(beta, 'sleep', 'smile');
      this.zs.forEach((z, i) => {
        const k = (T * 0.33 + i / 3) % 1;
        z.visible = zs > 0;
        z.position.set(NEST.x - 0.22 - 0.5 * k, 1.12 + 0.34 * k, NEST.z + 0.45);
        z.scale.setScalar((0.13 + 0.17 * k) * zs);
        z.material.opacity = Math.min(1, 2.5 * Math.sin(Math.PI * k));
      });
    };
    /** Beta hops from where he stands into the basket, between `from` and `to` seconds. */
    const hopIn = (tt, from, to) => {
      const u = ramp(tt, from, to);
      if (u >= 1) { asleep(clamp01((tt - to) / 0.6)); return; }
      beta.group.position.set(OUT.x + (NEST.x - OUT.x) * u, NEST.y * u + 0.28 * Math.sin(Math.PI * u), OUT.z + (NEST.z - OUT.z) * u);
      beta.group.rotation.set(-0.22 * u, 0, -0.2 * u);
      beta.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (0.35 + 1.4 * Math.sin(Math.PI * u)); });
      look(beta, u > 0.75 ? 'sleep' : 'open', u > 0.75 ? 'smile' : 'laugh');
    };
    /** Mummy looks for him: this way, that way, her arms out, a "?" beside her. */
    const seeking = (tt, since) => {
      const turn = Math.sin((tt - since) * 1.9);
      mummy.group.rotation.y = 0.36 * turn;
      mummy.body.rotation.z = -0.07 * turn;
      mummy.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (1.25 + 0.15 * Math.sin(tt * 4 + i)); });
      look(mummy, 'open', 'oh');
      gaze(mummy, turn, 0.2);
      const q = clamp01((tt - since - 0.3) / 0.3);
      this.what.visible = q > 0;
      this.what.position.set(mummy.group.position.x + 0.7, CEILING - 0.14 + 0.03 * Math.sin(T * 3), mummy.group.position.z + 0.3);
      this.what.scale.setScalar(0.42 * (0.5 + 0.5 * q + 0.15 * Math.sin(Math.PI * q)));
      this.what.material.opacity = q;
    };
    /** She has found him: she turns to the basket and points; she smiles. */
    const found = (tt, since) => {
      const k = ramp(tt, since, since + 0.6);
      mummy.group.rotation.y = -0.55 * k;
      mummy.arms[0].rotation.set(0, 0, -0.35 - 1.3 * k + 0.08 * Math.sin(tt * 5) * k); // pointing at the basket
      mummy.body.rotation.z = 0.08 * k;
      blink(mummy, k > 0.5 ? 'laugh' : 'oh');
      gaze(mummy, -k, -0.2 * k);
      bounce(mummy, 0.05 * during(tt, since + 0.5, since + 1.6, 0.2), 0, 7);
    };
    const crying = () => {
      look(beta, 'sad', 'wail');
      beta.body.rotation.z = 0.06 * Math.sin(T * 13);
      beta.arms.forEach((a, i) => { a.rotation.set(-0.5, 0, (i ? 1 : -1) * (2.2 + 0.12 * Math.sin(T * 9 + i))); });
      const p = beta.group.position, r = beta.r;
      this.tears.forEach((d, i) => {
        const k = (T * 0.95 + i / 6) % 1, s = i % 2 ? 1 : -1;
        d.visible = true;
        d.position.set(p.x + s * (r * 0.4 + 0.3 * k), p.y + r * 1.42 - 0.72 * k * k - 0.05 * k, p.z + r * 0.86 + 0.06);
        d.scale.set(1 - 0.3 * k, 1.5 - 0.3 * k, 1 - 0.3 * k);
      });
    };
    /** The brinjal stretches in its sleep; its foot bumps Beta out of the basket; he lands and cries. */
    const kicked = (tt, at) => {
      const lean = ramp(tt, at - 0.9, at - 0.3) * (1 - ramp(tt, at + 1.0, at + 1.4));
      const shoot = ramp(tt, at - 0.13, at) * (1 - ramp(tt, at + 1.0, at + 1.4));
      kicker.leg.rotation.z = 0.6 * lean + 1.0 * shoot;
      kicker.body.rotation.z = kicker.lean + 0.28 * lean;
      look(kicker, 'sleep', lean > 0.5 ? 'oh' : 'smile'); // a big sleepy stretch
      const star = during(tt, at - 0.02, at + 0.5, 0.1);
      this.bump.visible = star > 0;
      this.bump.position.set(BASKET.x + 0.02, 0.5, BASKET.z + 0.56);
      this.bump.scale.setScalar(0.22 * (0.6 + 0.6 * star));
      this.bump.material.opacity = star;
      if (tt < at) { asleep(); return; }
      const u = clamp01((tt - at) / 0.9), e = smooth(u);
      beta.group.position.set(NEST.x + (OUT.x - NEST.x) * e, NEST.y * (1 - e) + 0.24 * Math.sin(Math.PI * u), NEST.z + (OUT.z - NEST.z) * e);
      beta.group.rotation.set(-0.22 * (1 - e), 0, -0.2 * (1 - e) - 0.45 * Math.sin(Math.PI * u));
      beta.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * 2.3; });
      look(beta, 'open', 'oh');
      if (u >= 1) {
        const squash = during(tt, at + 0.9, at + 1.25, 0.15);
        beta.body.scale.set(1 + 0.12 * squash, 1 - 0.12 * squash, 1);
        crying();
      }
      // The brinjals wake at the noise and look at him, sorry.
      if (tt > at + 1.5) awake('oh', 1);
      // Mummy jumps back, out of his way, with a gasp.
      const back = ramp(tt, at - 0.1, at + 0.6);
      mummy.group.position.set(SEEK.x + (MUM.x - SEEK.x) * back, 0.2 * Math.sin(Math.PI * back), MUM.z);
      mummy.group.rotation.y = -0.4;
      const gasp = during(tt, at, at + 1.8, 0.2);
      mummy.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (0.35 + 1.7 * gasp); });
      look(mummy, 'open', 'oh');
      gaze(mummy, -1, -0.2);
    };
    /** Mummy comes and cuddles him, cheek to cheek; the hearts rise; he stops crying and laughs. */
    const loved = (tt, since) => {
      standAt(beta, OUT);
      const come = ramp(tt, since, since + 1.2);
      mummy.group.position.set(MUM.x + (HUG.x - MUM.x) * come, 0.05 * Math.abs(Math.sin(tt * 9)) * (come < 1 ? 1 : 0), MUM.z + (HUG.z - MUM.z) * come);
      mummy.group.rotation.y = -0.3 * come;
      const hug = during(tt, since + 1.1, since + 99, 0.45);
      const rock = 0.04 * Math.sin(tt * 2.4) * hug;
      mummy.body.rotation.z = 0.2 * hug + rock;
      mummy.arms[0].rotation.set(-0.9 * hug, 0, -0.35 - 1.0 * hug);
      mummy.arms[1].rotation.set(-0.6 * hug, 0, 0.35 + 0.5 * hug);
      look(mummy, hug > 0.5 ? 'happy' : 'open', 'smile');
      gaze(mummy, -1, -0.2);
      awake('smile', 1);
      const glad = tt > since + 2.4;
      if (!glad) crying();
      else {
        look(beta, 'happy', 'laugh');
        bounce(beta, 0.06, 0, 5);
        beta.body.rotation.z = -0.1 * hug + rock + 0.05 * Math.sin(T * 8);
        beta.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (1.7 + 0.35 * Math.sin(T * 8 + i * 2)); });
      }
      if (tt > since + 1.7) for (const d of this.tears) d.visible = false;
      const spots = [[-0.5, 0.5], [1.5, 0.4], [-0.3, 0.3], [1.36, 0.3]];
      this.hearts.forEach((h, i) => {
        const k = ((tt - since - 1.3) * 0.4 + i / 4) % 1;
        h.visible = tt > since + 1.3 + i * 0.35;
        h.position.set(spots[i][0] + 0.05 * Math.sin(i * 2.1 + tt * 1.3), 0.85 + (CEILING - 0.95) * k, spots[i][1]);
        h.scale.setScalar(h.userData.size * (0.6 + 0.6 * k));
        h.material.opacity = Math.min(1, 2.5 * Math.sin(Math.PI * k));
      });
    };
    /** Everybody dances: the potatoes bounce and sway, the brinjals wake up and sway, notes rise. */
    const dance = (tt, since) => {
      const k = ramp(tt, since, since + 0.6);
      standAt(beta, OUT);
      mummy.group.position.set(HUG.x + (MUM.x - HUG.x) * k, 0, MUM.z);
      look(beta, 'happy', 'laugh'); look(mummy, 'happy', 'laugh');
      bounce(beta, 0.12, 0, 5); bounce(mummy, 0.08, 1.2, 5);
      beta.body.rotation.z = 0.16 * Math.sin(T * 5); mummy.body.rotation.z = -0.12 * Math.sin(T * 5);
      beta.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (1.5 + 0.8 * Math.sin(T * 5 + i * Math.PI)); });
      mummy.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (1.4 + 0.7 * Math.sin(T * 5 + i * Math.PI + 1)); });
      awake('laugh', 0, 0.2);
      this.notes.forEach((n, i) => {
        const u = ((tt - since) * 0.3 + i / 3) % 1;
        n.visible = true;
        n.position.set([-0.46, -1.5, 1.68][i] + 0.06 * Math.sin(T * 2 + i), 0.95 + (CEILING - 1.05) * u, 0.5);
        n.scale.setScalar(0.24 + 0.08 * u);
        n.material.opacity = Math.min(1, 2.5 * Math.sin(Math.PI * u));
      });
    };

    switch (act) {
      case 'hello': {
        // He waves, yawns, and climbs into the basket for a nap.
        mummy.group.visible = false;
        line = 'title'; lineAt = 0.3;
        if (t < 6.4) {
          standAt(beta, OUT);
          const yawn = during(t, 4.6, 6.4, 0.3);
          if (yawn > 0.4) {
            look(beta, 'sleep', 'oh');
            beta.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (0.35 + 2.0 * yawn); });
            beta.body.rotation.x = -0.14 * yawn;
            beta.body.scale.set(1, 1 + 0.05 * yawn, 1);
          } else { blink(beta, 'laugh'); wave(beta, 1, during(t, 0.3, 4.6)); bounce(beta, 0.08 * during(t, 0.2, 4.4), 0, 4); }
        } else hopIn(t, 6.4, 7.5);
        break;
      }
      case 'search': {
        asleep(0.8);
        line = 'one'; lineAt = 0.2;
        // She comes in from the right, hop by hop, looking everywhere but in the basket.
        const come = ramp(t, 0, 1.5);
        mummy.group.position.set(MUM.x + 0.5 + (SEEK.x - MUM.x - 0.5) * come, 0.07 * Math.abs(Math.sin(t * 8)) * (come < 1 ? 1 : 0), SEEK.z);
        mummy.group.scale.setScalar(0.3 + 0.7 * smooth(t / 0.5));
        seeking(t, 0.4);
        break;
      }
      case 'sleep':
        asleep();
        line = 'two'; lineAt = 0.2;
        standAt(mummy, SEEK);
        found(t, 0.3);
        break;
      case 'kick':
        line = 'three'; lineAt = 0.2;
        standAt(mummy, SEEK); mummy.group.rotation.y = -0.55;
        mummy.arms[0].rotation.z = -1.65;
        blink(mummy, 'smile'); gaze(mummy, -1, -0.2);
        kicked(t, 1.5);
        break;
      case 'love':
        line = 'four'; lineAt = 0.2;
        loved(t, 0.3);
        break;
      case 'together': {
        const [a, b, c, d, kick, e] = this.verse[spoken()] ?? this.verse.hi ?? [2, 4.5, 7.1, 10.7, 7.75, 14];
        if (t < a) {
          // "All together now": he hops back into the basket and the play starts again.
          line = 'title'; lineAt = 0; lineTo = a - 0.1;
          const go = ramp(t, 0, 0.5);
          mummy.group.position.set(HUG.x + (MUM.x - HUG.x) * go, 0, MUM.z);
          blink(mummy, 'laugh'); wave(mummy, 1, during(t, 0.3, a));
          hopIn(t, 0.3, Math.min(1.5, a - 0.2));
        } else if (t < b) {
          asleep(0.8); line = 'one'; lineAt = a; lineTo = b - 0.1;
          const come = ramp(t, a, a + 0.7);
          mummy.group.position.set(MUM.x + (SEEK.x - MUM.x) * come, 0.06 * Math.abs(Math.sin(t * 9)) * (come < 1 ? 1 : 0), SEEK.z);
          seeking(t, a);
        } else if (t < c) {
          asleep(); line = 'two'; lineAt = b; lineTo = c - 0.1;
          standAt(mummy, SEEK); found(t, b);
        } else if (t < d) {
          line = 'three'; lineAt = c; lineTo = d - 0.1;
          standAt(mummy, SEEK); mummy.group.rotation.y = -0.55; blink(mummy, 'smile');
          kicked(t, kick);
        } else if (t < e) {
          line = 'four'; lineAt = d; lineTo = e - 0.1;
          loved(t, d);
        } else {
          line = 'title'; lineAt = e;
          dance(t, e);
        }
        break;
      }
      case 'bye':
      default:
        line = 'bye'; lineAt = 0.3;
        standAt(beta, OUT);
        blink(beta, 'laugh'); blink(mummy, 'laugh');
        wave(beta, 1, during(t, 0.3, 99)); wave(beta, -1, during(t, 0.3, 99)); wave(mummy, 1, during(t, 0.6, 99));
        bounce(beta, 0.06, 0, 4); bounce(mummy, 0.04, 1, 4);
        awake('smile', 0, 0.1);
        break;
    }
    if (line) this.write(line, lineAt, t, lineTo);
  },

  remove() { this.el.removeObject3D('mesh'); },
});
