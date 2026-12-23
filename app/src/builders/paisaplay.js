/**
 * The money lesson, played on one low stand on a plain page.
 *
 * A child knows money from a shop, so it begins and ends at one: a small
 * hand-made counter with a striped awning and a smiling shopkeeper. Between,
 * the shop slides away and each coin and note stands by itself, big, where
 * the shop's customer would stand.
 *
 * - A coin comes ROLLING along the stand, as a round thing does, and stops
 *   with its number upright; then it turns once, so it is seen to be a thin
 *   piece of metal. On "round" the four turn like wheels; on "metal" a glint
 *   runs over them. On "golden" gold light comes up behind the five; on "two
 *   colours" the ring of the ten lights and then its middle.
 * - A note FLUTTERS down, as paper does, and stands facing the child. On
 *   "paper" the four ripple. When its colour is named, light of that colour
 *   comes up behind the note.
 * - Then a girl comes to buy a lollipop, and coin and lollipop go from hand
 *   to hand, never by themselves.
 *
 * The coins and notes are the lesson's own pictures (tools/build/rupees.js):
 * the models are loaded and their pictures used as they are. A note takes no
 * light from the room, so its colour is the colour of its picture.
 *
 * The people are paisa-folk.js; places, sizes and the second of each word are
 * paisa-plan.js. The English words are the lesson's own objects, written by
 * tools/build/coins.js; they are brought in here because the four voices do
 * not say a word at the same second.
 *
 * Nothing here remembers anything: each frame is a sum of the step and the
 * second in it. So a paused lesson holds still, a step gone back to starts
 * again, and thirty headsets agree.
 */

import { ACTS, COINS, COLOURS as INK, FOLK, NOTES, PLACE, SCALE, SIGNS, WHEN } from './paisa-plan.js';
import { blink, breathe, faceTo, gaze, look, namaste, person, reachFor, rest, stride, unmake } from './paisa-folk.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { mergeParts, place } from './terrain.js';

const { PI } = Math, TAU = PI * 2;
const { floor: FLOOR, front: FRONT, words: W } = PLACE;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0 until `from`, and 1 from `over` seconds after it. */
const after = (t, from, over = 0.3) => smooth((t - from) / over);
/** 0 before `from` and after `to`, 1 between them, eased at each end. */
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
/** Comes up a little too big, and settles. */
const pop = (t, from) => { const k = clamp01((t - from) / 0.42); return k <= 0 ? 0 : k < 0.6 ? 1.1 * smooth(k / 0.6) : mix(1.1, 1, smooth((k - 0.6) / 0.4)); };
/** One hop, `high` metres. */
const hop = (t, from, high = 0.08, long = 0.5) => { const k = (t - from) / long; return k > 0 && k < 1 ? high * Math.sin(PI * k) : 0; };

/* ------------------------------------------------------------- drawing -- */

const drum = (top, foot, h, x, y, z, color, turn = {}, sides = 20) => ({ geometry: new THREE.CylinderGeometry(top, foot, h, sides), matrix: place(x, y, z, turn), color });
const box = (w, h, d, x, y, z, color, turn = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turn), color });
const ball = (r, x, y, z, color, turn = {}, across = 9) => ({ geometry: new THREE.SphereGeometry(r, across, Math.ceil(across * 0.7)), matrix: place(x, y, z, turn), color, shade: [0.86, 1.06] });
/** A box with its corners rounded, like a wooden toy. */
function soft(w, h, d, r, x, y, z, color) {
  const b = Math.min(r * 0.5, d * 0.3), a = w / 2 - b, c = h / 2 - b, q = Math.min(r, a, c), s = new THREE.Shape();
  s.moveTo(-a + q, -c); s.lineTo(a - q, -c); s.quadraticCurveTo(a, -c, a, -c + q);
  s.lineTo(a, c - q); s.quadraticCurveTo(a, c, a - q, c); s.lineTo(-a + q, c);
  s.quadraticCurveTo(-a, c, -a, c - q); s.lineTo(-a, -c + q); s.quadraticCurveTo(-a, -c, -a + q, -c);
  const geometry = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 3 });
  geometry.translate(0, 0, -(d - b * 2) / 2);
  return { geometry, matrix: place(x, y, z), color, shade: [0.92, 1.03] };
}
function made(parts, material, { casts = true, takes = true } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes;
  return mesh;
}
const quiet = (mesh) => { mesh.userData.castShadow = false; mesh.userData.receiveShadow = false; return mesh; };
function painted(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  paint(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  return texture;
}
/** Light on a sheet that faces the child: nothing of the room is in it. */
const light = (map, color = '#ffffff', extra = {}) => new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, opacity: 0, fog: false, toneMapped: false, ...extra });
const sheet = (w, h, material, order = -1) => { const m = quiet(new THREE.Mesh(new THREE.PlaneGeometry(w, h), material)); m.renderOrder = order; return m; };

/** A soft round of light. */
const softRound = () => painted(256, 256, (c) => {
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.7, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 256, 256);
});
/** The same behind a note: an oblong with soft edges. */
const softOblong = () => painted(512, 256, (c) => {
  // Drawn off the sheet, so that only its blur lands on it.
  c.shadowColor = '#fff'; c.shadowBlur = 44; c.shadowOffsetX = 1000;
  c.fillStyle = '#fff';
  for (let i = 0; i < 2; i += 1) { c.beginPath(); c.roundRect(-1000 + 46, 46, 512 - 92, 256 - 92, 26); c.fill(); }
});
/** A band of shine that runs over metal. */
const shineBand = () => painted(128, 8, (c) => {
  const g = c.createLinearGradient(0, 0, 128, 0);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 8);
});

/* -------------------------------------------------------- written cards -- */

let hindiFace = null;
const loadHindi = () => (hindiFace ??= new FontFace('PaisaDevanagari', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((loaded) => { document.fonts.add(loaded); })
  // Loud: without the face a headset draws empty boxes for every letter.
  .catch((error) => console.error('[paisaplay] the Devanagari face did not load', error)));

/** A line written on a pale card `tall` metres high, as wide as the line needs. */
function card(text, tall, color, { paper = INK.card, edge = null } = {}) {
  const H = 192, canvas = document.createElement('canvas');
  const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, fog: false })));
  mesh.visible = false;
  loadHindi().then(() => {
    const c = canvas.getContext('2d'), font = '132px "PaisaDevanagari", sans-serif';
    c.font = font;
    const m = c.measureText(text), ink = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    canvas.width = Math.ceil(ink + 92); canvas.height = H;
    c.fillStyle = paper; c.strokeStyle = edge ?? paper; c.lineWidth = 10;
    c.beginPath(); c.roundRect(6, 6, canvas.width - 12, H - 12, 40); c.fill(); c.stroke();
    c.fillStyle = color; c.strokeStyle = color; c.lineWidth = 3; c.lineJoin = 'round';
    c.font = font; c.textBaseline = 'alphabetic';
    // The same line for every word, with room over it for a sign above and under it for one below.
    const x = 46 + m.actualBoundingBoxLeft;
    c.fillText(text, x, 136); c.strokeText(text, x, 136);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    mesh.material.map = map; mesh.material.needsUpdate = true;
    mesh.geometry.dispose();
    mesh.geometry = new THREE.PlaneGeometry((tall * canvas.width) / H, tall);
    mesh.userData.ready = true;
  });
  return mesh;
}

/* ------------------------------------------------------------- the shop -- */

/** The shop, in its own space: x 0 is the middle of its counter, y 0 the stand. */
const SHOP = { x: -1.24, top: 0.57, front: -1.86, back: -2.2, half: 1.03, keeperX: -0.02, keeperZ: -2.62, lolly: -0.62 };

function shopFront(material) {
  const g = new THREE.Group(), teal = '#2fa39a', deep = '#22877f', cream = '#fff3dc', red = '#d8332a';
  const S = SHOP, mid = (S.front + S.back) / 2, deepness = S.front - S.back;
  const parts = [
    // The counter: its front, a foot, a top that stands out.
    soft(S.half * 2, S.top - 0.05, deepness, 0.05, 0, (S.top - 0.05) / 2, mid, teal),
    box(S.half * 2 + 0.02, 0.07, deepness + 0.02, 0, 0.035, mid, deep),
    soft(S.half * 2 + 0.14, 0.08, deepness + 0.12, 0.03, 0, S.top - 0.03, mid, cream),
  ];
  for (const s of [-1, 1]) parts.push(drum(0.04, 0.04, 2.2, s * 1.3, 1.1, -2.88, cream, {}, 10));
  // The awning: seven stripes that slope down to the front, each ending in a round flap.
  const n = 7, wide = 2.5 / n, up = 0.66, out = 0.5, long = Math.hypot(up, out), lean = Math.atan2(out, up);
  for (let i = 0; i < n; i += 1) {
    const x = (i - (n - 1) / 2) * wide, color = i % 2 ? cream : red;
    parts.push(box(wide, long, 0.035, x, 1.67 + up / 2, -2.02 - out / 2 + 0.05, color, { rx: -lean }));
    parts.push({ geometry: new THREE.CylinderGeometry(wide / 2, wide / 2, 0.035, 16, 1, false, -PI / 2, PI), matrix: place(x, 1.675, -1.985, { rx: PI / 2 }), color });
  }
  g.add(made(parts, material));
  // The wall behind takes no shadow: it is the plain ground his face is seen on.
  g.add(made([soft(2.72, 2.2, 0.08, 0.12, -0.02, 1.1, -3.0, '#b4f0e0')], material, { casts: false, takes: false }));
  // Jars of sweets on a shelf to the shopkeeper's right hand side as we look: a shop has things in it.
  const jars = [box(0.62, 0.045, 0.2, 0.86, 1.0, -2.86, cream)];
  [['#f2b233', 0.66], ['#7fb94a', 0.88], ['#e88aa8', 1.1]].forEach(([color, x]) => {
    jars.push(drum(0.085, 0.085, 0.2, x, 1.125, -2.84, color, {}, 14), drum(0.07, 0.07, 0.05, x, 1.25, -2.84, '#fff8ea', {}, 14));
  });
  g.jars = made(jars, material);
  g.add(g.jars);
  return g;
}

/** A lollipop, a big swirl on a stick. Its foot is the foot of the stick. */
const LOLLY = { r: 0.25, stick: 0.46, tall: 0.92 };
function lollipop() {
  const g = new THREE.Group(), { r, stick } = LOLLY;
  const swirl = painted(256, 256, (c) => {
    c.fillStyle = '#fff4ec'; c.fillRect(0, 0, 256, 256);
    c.strokeStyle = '#e3203f'; c.lineCap = 'round';
    for (let arm = 0; arm < 3; arm += 1) for (let i = 0; i < 60; i += 1) {
      const at = (k) => { const d = 6 + 136 * k, a = (arm / 3) * TAU + k * 4.6; return [128 + d * Math.cos(a), 128 + d * Math.sin(a)]; };
      c.lineWidth = 7 + 46 * (i / 60);
      c.beginPath(); c.moveTo(...at(i / 60)); c.lineTo(...at((i + 1.2) / 60)); c.stroke();
    }
  });
  const geometry = new THREE.SphereGeometry(r, 28, 14), p = geometry.attributes.position, uv = geometry.attributes.uv;
  for (let i = 0; i < p.count; i += 1) uv.setXY(i, 0.5 + (p.getX(i) / r) * 0.49, 0.5 + (p.getY(i) / r) * 0.49);
  const sweet = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: swirl, roughness: 0.3 }));
  sweet.scale.z = 0.3; sweet.position.y = LOLLY.tall - r;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, stick, 10), new THREE.MeshStandardMaterial({ color: '#fffdf6', roughness: 0.6 }));
  rod.position.y = stick / 2;
  for (const m of [sweet, rod]) { m.userData.castShadow = true; m.userData.receiveShadow = false; }
  g.add(sweet, rod);
  g.visible = false;
  return g;
}

/* ------------------------------------------------------ coins and notes -- */

/**
 * One coin, about its own middle, one metre across: a group to be placed,
 * turned and sized. The model comes in when it has loaded.
 */
function coin(spec, load, round, shine) {
  const g = new THREE.Group(), turn = new THREE.Group();
  g.add(turn); g.turn = turn; g.visible = false;
  g.glow = sheet(1.5, 1.5, light(round, '#ffffff', { depthTest: false }), -1);
  g.glow.position.z = -0.12;
  g.add(g.glow);
  g.shine = sheet(0.34, 1.0, light(shine), 3);
  g.shineClip = 0.5;
  g.shine.rotation.z = -0.42;
  turn.add(g.shine);
  if (spec.key === 'coin10') {
    // The two colours of the ten, to be lit one after the other: its ring, and its middle.
    g.ring = quiet(new THREE.Mesh(new THREE.RingGeometry(0.335, 0.487, 48), light(null, '#ffc21a')));
    g.middle = quiet(new THREE.Mesh(new THREE.CircleGeometry(0.33, 40), light(null, '#ffffff')));
    for (const m of [g.ring, g.middle]) { m.position.z = 0.045; m.renderOrder = 2; turn.add(m); }
  }
  load(spec.model, (scene) => {
    const k = 1000 / spec.mm;
    scene.scale.multiplyScalar(k);
    scene.position.y = -0.5;
    scene.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = false;
      o.material.roughness = 0.42;
      o.material.toneMapped = false; o.material.color.multiplyScalar(0.86); // or its gold goes pale and green
      o.material.transparent = true; // drawn after its own light, which so is not cut off where the stand begins
      if (o.material.map) o.material.map.anisotropy = 8;
    });
    turn.add(scene);
  });
  return g;
}

/** One note, about its own middle, a sheet that can bend, one metre for each metre of `SCALE` one. */
function note(spec, load, oblong) {
  const g = new THREE.Group(), w = spec.w / 1000, h = spec.h / 1000;
  const geometry = new THREE.PlaneGeometry(w, h, 26, 1);
  const ink = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false, fog: false, transparent: true });
  ink.color.setRGB(...spec.tint, THREE.LinearSRGBColorSpace);
  // The picture is held the other way up from three.js's own sheets.
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i += 1) uv.setY(i, 1 - uv.getY(i));
  const paper = new THREE.Mesh(geometry, ink);
  paper.visible = false;
  paper.userData.castShadow = true; paper.userData.receiveShadow = false;
  g.add(paper); g.paper = paper; g.w = w; g.h = h;
  // A soft shade close behind, so that its white edges show on the pale page; and its own colour, when that is named.
  g.shade = sheet(w * 1.13, h * 1.26, light(oblong, '#a0683a', { depthTest: false }), -2);
  g.shade.position.set(0.0006, -0.0012, -0.004);
  g.glows = spec.glow.map((color, i) => {
    const two = spec.glow.length > 1, m = sheet(w * (two ? 0.86 : 1.4), h * 1.72, light(oblong, color, { depthTest: false }), -1);
    m.position.set(two ? (i ? 1 : -1) * w * 0.29 : 0, 0, -0.007);
    return m;
  });
  g.add(g.shade, ...g.glows);
  g.visible = false;
  load(spec.model, (scene) => {
    scene.traverse((o) => { if (o.isMesh && o.material.map) { ink.map = o.material.map; ink.map.anisotropy = 8; ink.needsUpdate = true; } });
    paper.visible = true;
  });
  return g;
}
/** Bend a note: a wave that runs along it. `much` is in shares of its width. */
function bend(g, much, phase) {
  const p = g.paper.geometry.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i) / g.w;
    p.setZ(i, g.w * much * Math.sin(x * 7 - phase));
  }
  p.needsUpdate = true;
}

/* ------------------------------------------------------------- the play -- */

/** Where a coin or the lollipop is held, as places of its middle (coin) or of its foot (lollipop). */
const PAY = 0.82; // the coin that is paid, in metres across: a quarter of the picture
const HOLD = {
  girl: new THREE.Vector3(0.33, 0.86, -1.93),
  keeper: new THREE.Vector3(-0.15, 1.36, -1.98),
  till: new THREE.Vector3(-0.72, 0.42, -2.42),
};
const GIRL = { x: 1.14, near: 0.76, take: 0.5, z: -2.1 };
const V = new THREE.Vector3(), V2 = new THREE.Vector3();

/** The way the lollipop goes from the counter, low before the shopkeeper's apron so that it never hides his face, over the counter's end to the girl. */
const passes = new THREE.CatmullRomCurve3([
  new THREE.Vector3(SHOP.x + SHOP.lolly, FLOOR + SHOP.top, -2.03),
  new THREE.Vector3(-1.78, 0.98, -2.16),
  new THREE.Vector3(-1.35, 0.6, -2.32),
  new THREE.Vector3(-0.75, 0.62, -2.32),
  new THREE.Vector3(-0.36, 0.97, -2.2),
  new THREE.Vector3(-0.09, 0.9, -2.12),
], false, 'centripetal');
const LOLLY_HERS = new THREE.Vector3(-0.02, 0.76, -2.04);

function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  const lang = /audio\/([a-z]+)\//.exec(String(clip?.src ?? clip))?.[1] ?? document.body.dataset.lang ?? 'en';
  return WHEN.hello[lang] ? lang : 'en';
}

AFRAME.registerComponent('paisaplay', {
  schema: {},

  init() {
    const root = this.root = new THREE.Group();
    this.matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, side: THREE.DoubleSide });
    this.round = softRound(); this.oblong = softOblong(); this.shine = shineBand();

    // The stand, and the round of light behind it.
    const { stand: S, light: L } = PLACE;
    root.add(made([
      { geometry: new THREE.CylinderGeometry(1, 1, FLOOR - 0.05, 72, 1, true), matrix: place(S.x, (FLOOR - 0.05) / 2, S.z, { sx: S.rx, sz: S.rz }), color: INK.standSide },
      { geometry: new THREE.CylinderGeometry(1, 1.01, 0.05, 72), matrix: place(S.x, FLOOR - 0.025, S.z, { sx: S.rx, sz: S.rz }), color: INK.stand },
    ], this.matte, { casts: false }));
    const disc = quiet(new THREE.Mesh(new THREE.CircleGeometry(L.r, 72), new THREE.MeshBasicMaterial({ color: INK.light, fog: false, toneMapped: false })));
    disc.position.set(0, L.y, L.z); disc.renderOrder = -3;
    root.add(disc);

    // The shop and its keeper.
    this.shop = shopFront(this.matte);
    root.add(this.shop);
    this.board = card('दुकान  SHOP', 0.27, '#8a2f12', { edge: '#f2b233' });
    this.board.position.set(0.22, 0.27, SHOP.front + 0.012);
    this.tag = card('₹5', 0.36, '#b8420f', { paper: '#ffe27a', edge: '#e2473b' });
    this.tag.position.set(SHOP.lolly, 0.27, SHOP.front + 0.03);
    this.shop.add(this.board, this.tag);
    const pot = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
    this.inks = { skin: pot(), face: pot() };
    this.keeper = person(FOLK.keeper, this.inks);
    this.girl = person(FOLK.girl, this.inks);
    root.add(this.keeper.group, this.girl.group);
    this.lolly = lollipop();
    root.add(this.lolly);

    // Coins and notes: one of each, used by every step that shows it.
    const loader = new THREE.GLTFLoader();
    const draco = this.el.sceneEl.systems['gltf-model']?.getDRACOLoader?.();
    if (draco) loader.setDRACOLoader(draco);
    const load = (model, done) => loader.load(`assets/models/${model}.glb`, ({ scene }) => { if (!this.gone) done(scene); }, undefined, (e) => console.error(`[paisaplay] ${model} did not load`, e));
    this.coins = Object.fromEntries(COINS.map((c) => [c.key, coin(c, load, this.round, this.shine)]));
    this.notes = Object.fromEntries(NOTES.map((n) => [n.key, note(n, load, this.oblong)]));
    root.add(...Object.values(this.coins), ...Object.values(this.notes));

    this.cards = SIGNS.map((s) => {
      const c = card(s.hindi, W.cardTall, s.color);
      c.position.set(s.shop ? W.shop : 0, W.card + W.cardTall / 2, W.z);
      root.add(c);
      return c;
    });
    this.el.setObject3D('life', root);
  },

  remove() {
    this.gone = true;
    unmake(this.keeper); unmake(this.girl);
    this.root.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      for (const m of [].concat(o.material)) { m.map?.dispose?.(); m.normalMap?.dispose?.(); m.dispose(); }
    });
    this.el.removeObject3D('life');
  },

  tick() {
    const step = Math.min(stepNumber(), ACTS.length), key = ACTS[step - 1], t = stepSeconds();
    const L = WHEN[key][spoken()];
    this.clock = step * 7.3 + t;
    this.hang(key, t, L);

    // Everything is away until the act brings it.
    for (const g of Object.values(this.coins)) {
      g.visible = false; g.turn.rotation.set(0, 0, 0); g.shine.material.opacity = 0; g.glow.material.opacity = 0;
      if (g.ring) { g.ring.material.opacity = 0; g.middle.material.opacity = 0; }
    }
    for (const g of Object.values(this.notes)) { g.visible = false; g.rotation.set(0, 0, 0); for (const m of g.glows) m.material.opacity = 0; }
    this.lolly.visible = false; this.lolly.rotation.set(0, 0, 0); this.tag.visible = false; this.girl.group.visible = false;

    if (key === 'hello') this.hello(t, L);
    else if (key === 'coins') this.allCoins(t, L);
    else if (key === 'notes') this.allNotes(t, L);
    else if (this.coins[key]) this.oneCoin(key, t, L);
    else if (this.notes[key]) this.oneNote(key, t, L);
    else this.buying(key, t, L);
  },

  /** The words of this step: each comes in when it is said, and a word that another takes the place of goes as that one comes. */
  hang(key, t, L) {
    SIGNS.forEach((s, i) => {
      const card = this.cards[i], mine = s.act === key;
      const size = (delay) => {
        if (!mine) return 0;
        const come = s.from ? pop(t, L[s.from] + delay + (s.key === 'Price' ? 0.18 : 0)) : 1;
        return s.to ? come * (1 - after(t, L[s.to] - 0.02, 0.18)) : come;
      };
      const k = card.userData.ready ? size(0.1) : 0;
      card.visible = k > 0.01;
      if (card.visible) card.scale.setScalar(k);
      if (!mine) return;
      const big = size(0) || 0.0001;
      s.word.split(' ').forEach((_, n) => {
        const el = document.getElementById(`word${s.key}${n ? `Part${n + 1}` : ''}`);
        if (!el) return;
        el.object3D.scale.setScalar(big);
        // Two words of one sign grow together, from the middle of the sign.
        const at = el.object3D.position, middle = s.shop ? W.shop : 0;
        el.object3D.userData.x ??= at.x;
        at.x = middle + (el.object3D.userData.x - middle) * big;
        // Matt paint: a gloss turned the tops of the letters grey.
        const letters = el.components?.letter3d;
        if (letters?.face && !letters.face.userData.matt) {
          for (const m of [letters.face, letters.sideMat]) { m.clearcoat = 0; m.roughness = 1; m.toneMapped = false; m.envMapIntensity = 0.55; m.userData.matt = true; }
          letters.sideMat.color.copy(letters.face.color).multiplyScalar(0.8); // close to the face, so the letters do not run together
        }
      });
    });
  },

  /* ------------------------------------------------------------- shop -- */

  /** Set the shop `aside` metres to the left of its place, its keeper in it, and pose him at rest. */
  openShop(aside = 0) {
    const on = aside < 4.4, { keeper: K } = this;
    this.shop.visible = on; K.group.visible = false;
    if (!on) return;
    this.shop.position.set(SHOP.x - aside, FLOOR, 0);
    this.shop.jars.position.y = 0;
    this.board.visible = Boolean(this.board.userData.ready);
    rest(K);
    K.group.scale.setScalar(FOLK.keeper.size);
    K.group.position.set(SHOP.x + SHOP.keeperX - aside, FLOOR, SHOP.keeperZ);
    K.group.rotation.set(0, 0.3, 0);
    breathe(K, this.clock);
    blink(K, this.clock);
  },

  hello(t, L) {
    this.openShop();
    const K = this.keeper, greet = during(t, 0.25, L.shop + 0.05, 0.35);
    // "Hello kids!"
    namaste(K, greet);
    if (greet > 0.5) look(K, 'happy', 'laugh');
    // "This is a shop.": his arm goes out over his shop, and its jars hop.
    const point = during(t, L.shop, L.shop + 1.7, 0.4);
    if (point > 0) { reachFor(K, 1, -0.42, 1.55, -2.35, point); look(K, 'open', 'laugh'); }
    this.shop.jars.position.y = hop(t, L.shop + 0.35, 0.09) + hop(t, L.shop + 0.9, 0.06);
    // "…our money.": two coins and a note come up beside him, big, and he looks at them.
    const T = L.name, eye = after(t, T - 0.1, 0.4);
    faceTo(K, 0.9, 1.3, -1.7, eye * 0.8, eye);
    if (t > T) look(K, (this.clock % 3.6) < 0.13 ? 'shut' : 'open', 'laugh');
    this.showNote('note100', 1.24, 1.49, -2.12, 11.2 * pop(t, T), { shade: after(t, T, 0.3), yaw: -0.08, ripple: 0.012 });
    this.showCoin('coin5', 0.8, FLOOR + 0.35, -1.95, 0.7 * pop(t, T + 0.18), { yaw: 0.12 * Math.sin(t * 1.3), hop: hop(t, T + 1.5) });
    this.showCoin('coin10', 1.62, FLOOR + 0.378, -1.95, 0.756 * pop(t, T + 0.34), { yaw: -0.14 + 0.12 * Math.sin(t * 1.3 + 1), hop: hop(t, T + 1.8) });
  },

  buying(key, t, L) {
    const K = this.keeper, G = this.girl;
    this.openShop(key === 'price' ? 5 * (1 - smooth(t / 0.9)) : 0);
    // The girl stands for the class. She walks in, steps up to give, and steps back; and again to take.
    let x = GIRL.x, facing = -0.5, gone = 0, going = 0;
    if (key === 'price') {
      const k = clamp01(t / 1.1);
      x = mix(3.1, GIRL.x, k); gone = 3.1 - x; going = 1 - after(t, 0.95, 0.25);
      facing = mix(-1.35, -0.5, after(t, 0.95, 0.35));
    } else {
      const [go, come] = key === 'pay' ? [L.give, 3.3] : [1.2, 2.55];
      const near = after(t, go, 0.75) * (1 - after(t, come, 0.7));
      x = mix(GIRL.x, key === 'pay' ? GIRL.near : GIRL.take, near); gone = GIRL.x - x;
      going = Math.max(during(t, go, go + 0.75, 0.2), during(t, come, come + 0.7, 0.2)) * 0.7;
      facing = -0.5 - 0.2 * near;
    }
    rest(G);
    G.group.scale.setScalar(FOLK.girl.size);
    G.group.position.set(x, FLOOR, GIRL.z);
    G.group.rotation.set(0, facing, 0);
    stride(G, gone / FOLK.girl.size, going);
    breathe(G, this.clock);
    blink(G, this.clock + 1.1);

    if (key === 'price') this.price(t, L, K, G);
    else if (key === 'pay') this.pay(t, L, K, G);
    else this.thanks(t, L, K, G);
  },

  /** "Let us buy a lollipop. It costs five rupees." */
  price(t, L, K, G) {
    const T = L.price, on = SHOP.x + SHOP.lolly;
    // The lollipop comes up on the counter as it is named, and he shows it.
    const size = pop(t, L.name - 0.1), wag = during(t, L.name, L.name + 1.3, 0.3);
    this.putLolly(on, FLOOR + SHOP.top + hop(t, L.name + 0.5, 0.07), -2.03, 0.16 * Math.sin(t * 7) * wag, size);
    const show = during(t, L.name - 0.25, T + 0.4, 0.4);
    reachFor(K, 0, on + 0.3, 1.32, -2.2, show);
    faceTo(K, on, 1.6, -1.4, show * 0.5, show);
    if (show > 0.4) look(K, 'open', 'laugh');
    // She points at it: that one.
    const wants = during(t, L.name + 0.1, T - 0.1, 0.35);
    reachFor(G, 0, 0.6, 1.12, -1.8, wants);
    faceTo(G, on, 1.5, -1.9, 0.7 * after(t, 0.6, 0.4), 1);
    if (wants > 0.4) look(G, 'open', 'laugh');
    // Its price: ₹5 on the counter under it, and the coin that is as much, in her hand.
    const tag = this.tag.userData.ready ? pop(t, T) : 0;
    this.tag.visible = tag > 0;
    if (tag) this.tag.scale.setScalar(tag * (1 + 0.1 * during(t, T + 0.9, T + 1.7, 0.35)));
    const c = pop(t, T + 0.12);
    this.showCoin('coin5', HOLD.girl.x, HOLD.girl.y + hop(t, T + 1.2, 0.06), HOLD.girl.z, PAY * c, { yaw: 0.1 * Math.sin(t * 1.4), glint: (t - T - 1.0) / 0.9 });
    reachFor(G, 0, HOLD.girl.x + 0.37, HOLD.girl.y - 0.08, HOLD.girl.z - 0.02, after(t, T - 0.05, 0.3));
    if (t > T + 0.4) look(G, 'happy', 'laugh');
  },

  /** "We give the shopkeeper a five rupee coin." */
  pay(t, L, K, G) {
    const on = SHOP.x + SHOP.lolly, go = L.give, k = smooth((t - go - 0.15) / 1.45);
    this.putLolly(on, FLOOR + SHOP.top, -2.03, 0, 1);
    this.tag.visible = Boolean(this.tag.userData.ready); this.tag.scale.setScalar(1);
    V.lerpVectors(HOLD.girl, HOLD.keeper, k);
    V.y += 0.03 * Math.sin(PI * k);
    // Held up and shown once he has it.
    const has = after(t, go + 2.3, 0.4);
    V.y += 0.03 * Math.sin(t * 2.2) * has;
    this.showCoin('coin5', V.x, V.y, V.z, PAY, { yaw: 0.1 * Math.sin(t * 1.4), glint: (t - go - 2.5) / 0.9 });
    // Her hand has it by its right edge until he has it by its left.
    const hers = 1 - after(t, go + 2.0, 0.4), his = after(t, go + 0.35, 0.8);
    reachFor(G, 0, V.x + 0.37, V.y - 0.12, V.z - 0.02, hers);
    reachFor(K, 1, V.x - 0.38, V.y - 0.1, V.z - 0.03, his);
    faceTo(G, V.x - 0.4, V.y + 0.3, V.z, 0.6, 1);
    const eye = after(t, 0.2, 0.4) * (1 - after(t, go + 3.4, 0.5));
    faceTo(K, V.x + 0.3, V.y, V.z + 0.8, eye * 0.7, eye);
    K.body.rotation.z -= 0.05 * during(t, go + 0.3, go + 2.2, 0.5);
    if (has > 0.3) { look(K, 'happy', 'laugh'); look(G, 'open', 'laugh'); }
    K.head.rotation.x += 0.12 * Math.sin(PI * clamp01((t - go - 2.5) / 0.7));
  },

  /** "The shopkeeper gives us the lollipop. Thank you!" */
  thanks(t, L, K, G) {
    // The coin goes down behind the counter, into the till.
    if (t < 0.85) {
      const a = smooth(t / 0.4), b = smooth((t - 0.25) / 0.55);
      V.set(mix(HOLD.keeper.x, HOLD.till.x, a), mix(HOLD.keeper.y, HOLD.till.y, b), mix(HOLD.keeper.z, HOLD.till.z, a));
      this.showCoin('coin5', V.x, V.y, V.z, PAY);
      reachFor(K, 1, V.x - 0.36, Math.max(V.y, 0.9), V.z - 0.03, 1);
    }
    // He steps along behind his counter to hold it out, and back.
    K.group.position.x += 0.52 * during(t, 0.7, 3.1, 0.75);
    // The lollipop: his near hand lifts it, the other holds it out over the end of the counter, and she takes it.
    const k = smooth((t - 0.5) / 1.4), hers = after(t, 2.1, 0.6);
    passes.getPoint(k, V2);
    V2.lerp(LOLLY_HERS, hers);
    const back = after(t, 2.55, 0.7);
    V2.x += (GIRL.x - GIRL.take) * back;
    const joy = after(t, L.thank, 0.3);
    this.putLolly(V2.x, V2.y + 0.02 * Math.sin(t * 3) * joy, V2.z, 0.05 * Math.sin(t * 2.4) * joy, 1);
    const y = V2.y + 0.2;
    reachFor(K, 0, V2.x - 0.02, y, V2.z - 0.04, after(t, 0.15, 0.4) * (1 - after(t, 1.2, 0.35)));
    if (t > 0.85) reachFor(K, 1, V2.x - 0.03, y - 0.06, V2.z - 0.03, after(t, 0.9, 0.35) * (1 - after(t, 2.35, 0.35)));
    reachFor(G, 0, V2.x + 0.03, y + 0.06, V2.z - 0.02, after(t, 1.5, 0.45));
    K.body.rotation.z -= 0.07 * during(t, 1.2, 2.5, 0.4);
    const eye = after(t, 0.3, 0.4) * (1 - after(t, L.thank, 0.4));
    faceTo(K, V2.x, V2.y + 0.6, V2.z + 0.9, 0.7 * eye, eye);
    faceTo(G, V2.x - 0.3, V2.y + 0.7, V2.z, 0.55 * (1 - joy), 1 - joy);
    if (t > 0.9) look(K, 'open', 'laugh');
    if (t > 1.2) look(G, 'open', 'laugh');
    // "Thank you!": she bows her head to him, and he joins his palms; then she waves and he smiles on.
    if (t > L.thank) {
      const bow = during(t, L.thank, L.thank + 1.2, 0.35);
      G.head.rotation.x += 0.3 * bow; G.body.rotation.x += 0.12 * bow;
      look(G, 'happy', 'laugh'); look(K, 'happy', 'laugh');
      namaste(K, after(t, L.thank + 0.1, 0.4));
      const bye = after(t, L.thank + 1.4, 0.4);
      if (bye > 0) { reachFor(G, 1, GIRL.x + 0.5 + 0.06 * Math.sin(t * 8), 1.42, GIRL.z + 0.05, bye); if (t > L.thank + 2.6) blink(G, this.clock, 'laugh'); }
      gaze(G, 0, 0);
    }
  },

  putLolly(x, y, z, lean = 0, size = 1) {
    this.lolly.visible = size > 0;
    this.lolly.position.set(x, y, z);
    this.lolly.rotation.z = lean;
    this.lolly.scale.setScalar(Math.max(size, 0.0001));
  },

  /* ------------------------------------------------------------ coins -- */

  /** Put a coin with its middle at x y z, `across` metres wide. `glint` is 0 to 1 while a shine runs over it. */
  showCoin(key, x, y, z, across, { yaw = 0, roll = 0, hop: up = 0, glow = 0, color = '#ffffff', glint = -1 } = {}) {
    const g = this.coins[key];
    g.visible = across > 0.001;
    if (!g.visible) return g;
    g.position.set(x, y + up, z);
    g.scale.setScalar(across);
    g.turn.rotation.set(0, yaw, roll, 'YXZ');
    g.glow.material.opacity = glow; g.glow.material.color.set(color);
    if (glint > 0 && glint < 1) {
      // A slanting band across the face, only as long as the coin is where it crosses.
      const at = mix(-0.36, 0.36, glint);
      g.shine.position.set(at, 0, 0.05);
      g.shine.scale.set(0.8, Math.sqrt(Math.max(0.01, 0.2 - at * at)) * 1.75, 1);
      g.shine.material.opacity = 0.8 * Math.sin(PI * glint);
      g.shine.rotation.z = -0.35;
    }
    return g;
  },

  allCoins(t, L) {
    this.openShop(5 * smooth(t / 0.7));
    const gap = 0.13, wide = COINS.map((c) => (c.mm / 1000) * SCALE.coinRow);
    let left = -(wide.reduce((a, b) => a + b, 0) + gap * 3) / 2;
    COINS.forEach((c, i) => {
      const across = wide[i], R = across / 2, x = left + R;
      left += across + gap;
      // They roll in from the right, the nearest to the left first, so none passes through another.
      const from = 0.15 + i * 0.22, k = 1 - (1 - clamp01((t - from) / 1.15)) ** 2, far = TAU * R * Math.ceil(3.4 / (TAU * R));
      if (t < from) return;
      // On "round" each turns once more where it stands, like a wheel; on "metal" once about, with a glint.
      const wheel = smooth((t - L.round) / 0.95) * TAU, again = smooth((t - L.metal - 2.9 - i * 0.12) / 0.95) * TAU;
      const T = L.metal + i * 0.22, about = smooth((t - T) / 0.9) * TAU;
      this.showCoin(c.key, x + far * (1 - k), FLOOR + R, FRONT, across, {
        roll: (far * (1 - k)) / R * -1 + wheel + again, yaw: about - (x / 2.0) * 0.35, glint: (t - T - 0.75) / 0.8,
      });
    });
  },

  oneCoin(key, t, L) {
    this.openShop(9);
    const spec = COINS.find((c) => c.key === key), across = (spec.mm / 1000) * SCALE.coin, R = across / 2;
    const k = 1 - (1 - clamp01(t / 1.05)) ** 2, far = TAU * R;
    const about = smooth((t - 1.35) / 1.0) * TAU, sway = 0.24 * Math.sin((t - 2.6) * 1.5) * after(t, 2.6, 0.5);
    const lit = L.colour ? after(t, L.colour, 0.45) : 0;
    const g = this.showCoin(key, far * (1 - k), FLOOR + R + hop(t, (L.colour ?? 3.0) + 0.1, 0.07), FRONT, across, {
      roll: -(far * (1 - k)) / R, yaw: about + sway * (1 - 0.6 * lit), glint: (t - (L.colour ? L.colour + 0.15 : 2.7)) / 0.95,
      glow: spec.glow ? lit * 0.95 : 0, color: spec.glow,
    });
    if (g.ring) {
      // "It has two colours.": gold, its ring; silver, its middle; and again.
      const T = L.colour;
      g.ring.material.opacity = 0.6 * (during(t, T, T + 1.0, 0.3) + during(t, T + 2.3, T + 3.2, 0.3));
      g.middle.material.opacity = 0.6 * (during(t, T + 1.0, T + 2.0, 0.3) + during(t, T + 3.2, T + 4.1, 0.3));
      g.shine.material.opacity = 0;
    }
  },

  /* ------------------------------------------------------------ notes -- */

  showNote(key, x, y, z, times, { yaw = 0, pitch = 0, roll = 0, shade = 1, ripple = 0, glow = 0 } = {}) {
    const g = this.notes[key];
    g.visible = times > 0.001;
    if (!g.visible) return g;
    g.position.set(x, y, z);
    g.rotation.set(pitch, yaw, roll);
    g.scale.setScalar(times);
    g.shade.material.opacity = 0.55 * shade * (1 - glow);
    for (const m of g.glows) m.material.opacity = glow * 0.85;
    bend(g, ripple, this.clock * 4.2);
    return g;
  },

  /** A note coming down from second `from`, `long` seconds, to its place. */
  flutter(key, t, from, long, x, y, z, times, more = {}) {
    if (t < from) return;
    const k = clamp01((t - from) / long), down = 1 - (1 - k) ** 2, air = 1 - down;
    const side = Math.sin(k * PI * 2.5) * 0.34 * (1 - k);
    this.showNote(key, x + side + 0.5 * air, y + 1.75 * air, z + 0.1 * air, times, {
      pitch: -0.95 * air, roll: 0.42 * Math.sin(k * PI * 2.5 + 0.8) * (1 - k), ...more,
      shade: smooth((k - 0.8) / 0.2), ripple: 0.045 * (1 - k) + (more.ripple ?? 0),
    });
  },

  allNotes(t, L) {
    this.openShop(9);
    const times = SCALE.noteRow, dx = 0.76, up = [1.43, 0.69];
    NOTES.forEach((n, i) => {
      const x = (i % 2 ? 1 : -1) * dx, y = up[i > 1 ? 1 : 0] + 0.02;
      // "Notes are made of paper.": a breath of wind goes through them, and they bend as paper does.
      const wind = during(t, L.paper, L.paper + 2.6, 0.5) + during(t, L.paper + 3.6, L.paper + 5.6, 0.5);
      this.flutter(n.key, t, 0.1 + i * 0.2, 1.2, x, y, FRONT - 0.02, times, { ripple: 0.004 + 0.036 * wind, yaw: -(i % 2 ? 1 : -1) * 0.06 });
    });
  },

  oneNote(key, t, L) {
    this.openShop(9);
    const n = NOTES.find((one) => one.key === key), lit = after(t, L.colour, 0.45);
    const y = FLOOR + 0.02 + (n.h / 1000) * SCALE.note / 2 + hop(t, L.colour + 0.05, 0.05);
    this.flutter(key, t, 0, 1.1, 0, y, FRONT, SCALE.note, { ripple: 0.004 + 0.008 * during(t, L.colour, L.colour + 2.4, 0.4), yaw: 0.06 * Math.sin((t - 1.1) * 1.2) * after(t, 1.1, 0.5), glow: lit });
  },
});
