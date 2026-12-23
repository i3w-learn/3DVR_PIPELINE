/**
 * The rhyme "Humpty Dumpty" as a little play on one low round lawn close to
 * the child (tools/build/rhymehumpty.js). Nothing else is in the room.
 *
 *   humptyplay   the lawn, a pale round of light behind it, one low brick
 *                wall, Humpty, the king's two horses, three of his men, three
 *                friends, the line written up, and what everybody does
 *
 * The cast is built in humptyfolk.js. A step is a line of the rhyme and is
 * ACTED at its own words: `words` gives, for each language the class may be
 * hearing, the second each word is said in each step's clip.
 *
 * Everything is a pure sum of the step's own clock (lesson-seconds.js), so
 * every headset shows the same moment, Pause holds it, and a step begins with
 * everybody where the step before left them.
 *
 * Acts used twice (a line's own step, and the whole rhyme told again) are
 * written once and given their times.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { mergeParts, place } from './terrain.js';
import { HUMPTY, bandageRoll, clamp01, hold, humptyEgg, mix, reach, solid, toyBunny, toyHorse, toyPerson } from './humptyfolk.js';

const TAU = Math.PI * 2;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.3) => smooth(Math.min((t - from) / soft, (to - t) / soft));

/** The language the class is hearing: the folder of the clip the narrator is playing, or else the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}
function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}
const quiet = (o) => { o.userData.castShadow = false; o.userData.receiveShadow = false; return o; };

/* ------------------------------------------------------ where things are -- */

/** Metres from the child (x to the right, z away is minus), heights from the top of the lawn. */
const LAWN = { wide: 2.15, deep: 0.72, z: -2.42 };
const WALL = { x: 0.72, z: -2.66, wide: 1.9, deep: 0.34, high: 0.9 };
/** Where he stands to say hello, and where he lands. */
const HELLO = [-0.32, -2.15], GRASS = [0.3, -2.15], SEAT = [WALL.x, WALL.z + 0.02];
const HORSES = { near: [[-0.86, -2.2], [-1.5, -2.55]], back: [[-1.2, -2.25], [-1.84, -2.58]] };
const MEN = {
  line: [[1.12, -2.2], [1.5, -2.2], [1.88, -2.2]],
  // The second of them climbs on to the wall, to hold Humpty from above; he stays up there.
  help: [[0.97, -1.98], [0.62, WALL.z + 0.06], [1.5, -2.22]],
  sorry: [[1.14, -2.1], [0.62, WALL.z + 0.06], [1.62, -2.26]],
  back: [[1.52, -2.32], [1.14, WALL.z + 0.06], [1.93, -2.36]],
};
const BOY = [-0.36, -1.94], GIRL = [0.95, -1.94], BUNNY = [-0.76, -1.88];

/* -------------------------------------------------------------- the set -- */

function lawn(drop) {
  const { wide, deep, z } = LAWN;
  const mesh = solid([
    { geometry: new THREE.CylinderGeometry(1, 1, 0.06, 80), matrix: place(0, -0.03, z, { sx: wide, sz: deep }), color: '#8ccf63' },
    { geometry: new THREE.CylinderGeometry(0.988, 0.975, drop - 0.06, 80, 1, true), matrix: place(0, -0.06 - (drop - 0.06) / 2, z, { sx: wide, sz: deep }), color: '#ffe2ae', shade: [0.86, 1.02] },
  ], false);
  mesh.userData.receiveShadow = true;
  return mesh;
}

/** A tuft of soft grass. */
function tuft(x, z, size, seed) {
  const blades = [];
  for (let i = 0; i < 5; i += 1) {
    const lean = (i - 2) * 0.26 + Math.sin(seed * 5.1 + i) * 0.1;
    blades.push({ geometry: new THREE.ConeGeometry(size * 0.17, size * (1 - Math.abs(i - 2) * 0.16), 6), matrix: place(x + (i - 2) * size * 0.19, size * 0.4, z + Math.sin(seed + i * 2) * size * 0.1, { rz: -lean, sz: 0.6 }), color: i % 2 ? '#5fae42' : '#74c04f' });
  }
  return blades;
}

/** One low toy wall of round-edged bricks under a pale cap. */
function wall() {
  const { x, z, wide, deep, high } = WALL, CAP = 0.095, ROWS = 5, row = (high - CAP) / ROWS;
  const inks = ['#e8653f', '#ee7449', '#e05a38', '#f07f52', '#e66a44'];
  const parts = [{ geometry: new THREE.BoxGeometry(wide - 0.03, high - CAP, deep - 0.03), matrix: place(x, (high - CAP) / 2, z), color: '#ffdcbd' }];
  const long = wide / 6.5;
  for (let r = 0; r < ROWS; r += 1) {
    let left = x - wide / 2, n = 0;
    if (r % 2) { parts.push(brick(left, long / 2, r)); left += long / 2; }
    while (left < x + wide / 2 - 0.01) {
      const w = Math.min(long, x + wide / 2 - left);
      parts.push(brick(left, w, r, n += 1));
      left += w;
    }
  }
  function brick(left, w, r, n = 0) {
    const s = new THREE.Shape(), a = w - 0.022, b = row - 0.022, c = 0.024;
    s.moveTo(c, 0); s.lineTo(a - c, 0); s.quadraticCurveTo(a, 0, a, c); s.lineTo(a, b - c); s.quadraticCurveTo(a, b, a - c, b);
    s.lineTo(c, b); s.quadraticCurveTo(0, b, 0, b - c); s.lineTo(0, c); s.quadraticCurveTo(0, 0, c, 0);
    return { geometry: new THREE.ExtrudeGeometry(s, { depth: deep - 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.007, bevelSegments: 1, curveSegments: 3 }), matrix: place(left + 0.011, r * row + 0.011, z - deep / 2 + 0.01), color: inks[(r * 3 + n * 2) % inks.length] };
  }
  const cap = new THREE.Shape(), cw = wide + 0.1, h = CAP - 0.02, k = 0.035;
  cap.moveTo(-cw / 2 + k, 0); cap.lineTo(cw / 2 - k, 0); cap.quadraticCurveTo(cw / 2, 0, cw / 2, k); cap.lineTo(cw / 2, h - k); cap.quadraticCurveTo(cw / 2, h, cw / 2 - k, h);
  cap.lineTo(-cw / 2 + k, h); cap.quadraticCurveTo(-cw / 2, h, -cw / 2, h - k); cap.lineTo(-cw / 2, k); cap.quadraticCurveTo(-cw / 2, 0, -cw / 2 + k, 0);
  parts.push({ geometry: new THREE.ExtrudeGeometry(cap, { depth: deep + 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.01, bevelSegments: 2, curveSegments: 4 }), matrix: place(x, high - CAP + 0.01, z - deep / 2 - 0.025), color: '#ffeccb' });
  const mesh = solid(parts);
  mesh.userData.receiveShadow = true;
  return mesh;
}

/* ---------------------------------------------------- the written lines -- */

const NAVY = '#24305e';
let outlines = null;
const letters = () => (outlines ??= fetch('lib/fonts/letters-3d.json').then((r) => r.json()));
let hindiFace = null;
const loadHindi = () => (hindiFace ??= new FontFace('HumptyHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch(() => {}));

/** One character of the outlines as flat shapes, `pen` along the row, in em. Those the file lacks are made from what it has. */
function shapesOf(font, char, pen) {
  const path = new THREE.ShapePath(), k = 1 / font.unitsPerEm;
  const dot = (x, y, r) => { path.moveTo(x + r, y); for (let i = 1; i <= 16; i += 1) path.lineTo(x + r * Math.cos((-i / 16) * TAU), y + r * Math.sin((-i / 16) * TAU)); };
  if (char === '.') { dot(pen + 0.13, 0.06, 0.07); return [path.toShapes(false), 0.27]; }
  if (char === '!') {
    dot(pen + 0.14, 0.06, 0.07);
    path.moveTo(pen + 0.07, 0.72); path.lineTo(pen + 0.21, 0.72); path.lineTo(pen + 0.18, 0.21); path.lineTo(pen + 0.1, 0.21); path.lineTo(pen + 0.07, 0.72);
    return [path.toShapes(false), 0.3];
  }
  const glyph = font.glyphs[char === ',' ? "'" : char]; // a comma is an apostrophe let down to the line
  if (!glyph) return [[], 0.26];
  const x = (v) => v * k + pen, y = (v) => -v * k - (char === ',' ? 0.58 : 0);
  for (const c of glyph.commands) {
    if (c[0] === 'M') path.moveTo(x(c[1]), y(c[2]));
    else if (c[0] === 'L') path.lineTo(x(c[1]), y(c[2]));
    else if (c[0] === 'Q') path.quadraticCurveTo(x(c[1]), y(c[2]), x(c[3]), y(c[4]));
    else if (c[0] === 'C') path.bezierCurveTo(x(c[1]), y(c[2]), x(c[3]), y(c[4]), x(c[5]), y(c[6]));
  }
  return [path.toShapes(false), glyph.advance * k + 0.03];
}

/** Where the words stand: one place for every line, its rows starting under one another at the left. */
const WORDS = { x: -2.5, y: 2.32, z: -3, row: 0.325, tall: 0.205, hindi: 0.155 };

/** A line in solid letters, the part between stars in `ink`; its Hindi, if any, under it. */
function writing({ rows, ink, hindi, big = 1 }) {
  const group = quiet(new THREE.Group());
  group.position.set(WORDS.x, WORDS.y, WORDS.z);
  group.visible = false;
  const em = (WORDS.tall * big) / 0.714, down = WORDS.row * (big > 1 ? big * 0.98 : 1);
  letters().then((font) => {
    const parts = [];
    rows.forEach((text, n) => {
      let pen = 0, key = false;
      for (const char of text) {
        if (char === '*') { key = !key; continue; }
        const [shapes, wide] = shapesOf(font, char, pen);
        if (shapes.length) {
          const geometry = new THREE.ExtrudeGeometry(shapes, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.018, bevelSegments: 1, curveSegments: 6 });
          parts.push({ geometry, matrix: new THREE.Matrix4().makeScale(em, em, em).multiply(new THREE.Matrix4().makeTranslation(0, (-n * down) / em, 0)), color: key ? ink : NAVY });
        }
        pen += wide;
      }
    });
    const shape = mergeParts(parts), way = shape.getAttribute('normal'), dye = shape.getAttribute('color'), c = new THREE.Color();
    for (let i = 0; i < way.count; i += 1) if (way.getZ(i) <= 0.5) { c.setRGB(dye.getX(i), dye.getY(i), dye.getZ(i)).multiplyScalar(0.55); dye.setXYZ(i, c.r, c.g, c.b); }
    group.add(quiet(new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false }))));
  });
  if (hindi) {
    const SIZE = 160, PAD = 60, canvas = document.createElement('canvas');
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const card = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false })));
    card.visible = false;
    group.add(card);
    loadHindi().then(() => {
      const ctx = canvas.getContext('2d'), font = `${SIZE}px "HumptyHindi", sans-serif`;
      ctx.font = font;
      const wide = ctx.measureText(hindi).width;
      canvas.width = Math.ceil(wide + PAD * 2); canvas.height = Math.ceil(SIZE * 2);
      ctx.font = font; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.fillStyle = ctx.strokeStyle = ink; ctx.lineWidth = SIZE * 0.028;
      ctx.strokeText(hindi, PAD, SIZE * 1.3); ctx.fillText(hindi, PAD, SIZE * 1.3);
      map.needsUpdate = true;
      const metre = (WORDS.hindi * Math.min(big, 1.15)) / (SIZE * 0.62), w = canvas.width * metre, h = canvas.height * metre;
      card.scale.set(w, h, 1);
      // Its first letter starts where the rows above start; its foot is a row under them.
      card.position.set(w / 2 - PAD * metre, -down * (rows.length - 1) - 0.3 * (big > 1 ? 1.15 : 1) + (SIZE * 1.3 - canvas.height / 2) * metre, 0.02);
      card.visible = true;
    });
  }
  return group;
}

/* ------------------------------------------------------- small things -- */

function star(size) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) { const a = Math.PI / 2 + (i / 10) * TAU, r = i % 2 ? 0.48 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  s.closePath();
  const m = quiet(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.14, bevelSegments: 2 }), new THREE.MeshStandardMaterial({ color: '#ffc21a', emissive: '#c98700', emissiveIntensity: 0.55, roughness: 0.5, toneMapped: false })));
  m.scale.setScalar(size); m.userData.size = size; m.visible = false;
  return m;
}
function heart(size, color) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5); s.bezierCurveTo(-0.75, 0.1, -0.45, 0.75, 0, 0.36); s.bezierCurveTo(0.45, 0.75, 0.75, 0.1, 0, -0.5);
  const h = quiet(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 2, curveSegments: 10 }), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, roughness: 0.5, toneMapped: false })));
  h.scale.setScalar(size); h.userData.size = size; h.visible = false;
  return h;
}
function note(color) {
  const n = solid([{ geometry: new THREE.SphereGeometry(0.045, 14, 10), matrix: place(0, 0, 0, { sx: 1.25, sy: 0.9, sz: 0.5, rz: 0.4 }), color }, { geometry: new THREE.BoxGeometry(0.016, 0.17, 0.02), matrix: place(0.047, 0.085, 0), color }, { geometry: new THREE.BoxGeometry(0.075, 0.03, 0.02), matrix: place(0.078, 0.15, 0, { rz: -0.55 }), color }], false);
  n.visible = false;
  return n;
}

/* ---------------------------------------------------------- the play -- */

AFRAME.registerComponent('humptyplay', {
  schema: {
    /** How high the lawn stands: its top is the entity's place. */
    stand: { type: 'number', default: 0.5 },
    glow: { type: 'color', default: '#e4f5fd' },
    /** { en: { 2: [second, …], … }, … }: when each word an act goes by is said. */
    words: { type: 'string', default: '{}' },
    /** { title: { rows, ink, hindi, big }, … }: what is written up. */
    lines: { type: 'string', default: '{}' },
    /** The step and the second at which a horse neighs (the lesson object's `sound`). */
    neigh: { type: 'string', default: '4 5.2' },
  },

  init() {
    this.words = JSON.parse(this.data.words);
    this.neigh = this.data.neigh.split(/\s+/).map(Number);
    const root = new THREE.Group();
    this.root = root;
    this.el.setObject3D('mesh', root);

    const round = quiet(new THREE.Mesh(new THREE.CircleGeometry(3.25, 96), new THREE.MeshBasicMaterial({ color: this.data.glow, fog: false, toneMapped: false })));
    round.position.set(0.1, 1.12, -3.95);
    root.add(round, lawn(this.data.stand), wall());
    const grass = [];
    for (let i = 0; i < 15; i += 1) {
      const x = WALL.x - WALL.wide / 2 - 0.05 + (i / 14) * (WALL.wide + 0.1);
      grass.push(...tuft(x, WALL.z + WALL.deep / 2 + 0.035 + 0.03 * Math.sin(i * 7), 0.085 + 0.04 * Math.abs(Math.sin(i * 2.3)), i));
    }
    for (const [x, z, s] of [[-1.95, -2.45, 0.1], [-1.2, -2.95, 0.11], [2.02, -2.5, 0.1], [1.75, -2.85, 0.1], [-0.55, -2.98, 0.1]]) grass.push(...tuft(x, z, s, x * 9));
    root.add(solid(grass, false));

    this.humpty = humptyEgg();
    this.horses = [toyHorse(), toyHorse({ coat: '#f3dcae', mane: '#c98a45', socks: '#fffaf0', plume: '#2f7be0' })];
    this.men = ['#c98a5c', '#8f5a38', '#e0a878'].map((skin) => toyPerson('soldier', { skin, size: 1 }));
    this.boy = toyPerson('boy', { coat: '#ff8a1f', trousers: '#3b62c4', shoes: '#ffffff', skin: '#a86c45', size: 0.9 });
    this.girl = toyPerson('girl', { coat: '#ff5d8f', shoes: '#ffffff', skin: '#c98a5c', size: 0.9 });
    this.bunny = toyBunny();
    this.roll = bandageRoll();
    this.everybody = [this.humpty, ...this.horses, ...this.men, this.boy, this.girl, this.bunny];
    this.everybody.forEach((who, i) => { who.seed = i * 1.37 + 0.4; root.add(who.group); });
    root.add(this.roll);

    this.stars = [0, 1, 2, 3, 4].map(() => star(0.052));
    this.hearts = ['#ff4f7d', '#ff7a9c', '#ff4f7d', '#ff7a9c'].map((c) => heart(0.13, c));
    this.kiss = heart(0.15, '#ff3f6e');
    this.notes = ['#7b2fbe', '#1557d6'].map(note);
    root.add(...this.stars, ...this.hearts, this.kiss, ...this.notes);

    this.written = Object.fromEntries(Object.entries(JSON.parse(this.data.lines)).map(([key, line]) => { const w = writing(line); root.add(w); return [key, w]; }));
  },

  /* ------------------------------------------------ what each body can do */

  /** Write a line up from second `since`: it pops up in its place. */
  write(key, t, since = 0.05, until = Infinity) {
    const w = this.written[key];
    if (!w || t < since || t >= until) return;
    const k = clamp01((t - since) / 0.28);
    w.visible = true;
    w.scale.setScalar(Math.max(0.01, smooth(k) * (1 + 0.14 * Math.sin(Math.PI * k))));
  },

  /** Humpty: where, how he leans (`rz` to our left is plus), sitting 0…1, legs hanging 0…1, `walk` how far his legs swing. */
  egg({ at = GRASS, y = 0, rz = 0, rx = 0, ry = 0, sit = 0, hang = 0, squash = 0, walk = 0, kick = 0, pace = 9 }) {
    const { group, body, legs } = this.humpty, T = this.T;
    const middle = mix(HUMPTY.stand, HUMPTY.sit, sit);
    group.visible = true;
    group.position.set(at[0], y, at[1]);
    group.rotation.set(0, ry, 0);
    body.position.set(-rz * middle * 0.35 * (Math.abs(rz) < 0.9 ? 1 : 0), middle * (1 - squash), 0);
    body.rotation.set(rx, 0, rz);
    body.scale.set(1 + squash * 0.6, 1 - squash, 1 + squash * 0.6);
    legs.forEach(({ hip, knee }, i) => {
      const s = i ? 1 : -1, swing = Math.sin(T * pace) * s;
      hip.rotation.set(-1.42 * sit + swing * 0.55 * walk, 0, s * 0.1 * sit);
      knee.rotation.set(1.42 * hang * sit - kick * (0.5 + 0.5 * Math.sin(T * 5 + i * Math.PI)) * 0.95 + Math.max(0, -swing) * 0.5 * walk, 0, 0);
    });
  },
  arms(who, l, r = l, fl = 0, fr = fl) { hold(who.arms[0], l, fl); hold(who.arms[1], r, fr); },

  /** His face, with a blink now and then. */
  look(who, mood = {}) {
    const blink = (this.T + who.seed * 3) % 3.7 < 0.12 && (mood.eyes ?? 'open') === 'open';
    who.face.set(blink ? { ...mood, eyes: 'shut' } : mood);
  },

  /** How high the ground is under `x`: the lawn, or the floor beyond it, with a jump between. */
  ground(x) {
    const k = clamp01((LAWN.wide + 0.28 - Math.abs(x)) / 0.5);
    return -this.data.stand * (1 - smooth(k)) + 0.07 * Math.sin(Math.PI * k);
  },

  /** A person or the rabbit: standing, walking (`walk` 0…1) or sitting on the grass. */
  person(who, at, { ry = 0, walk = 0, march = false, sit = 0, hop = 0, lean = 0, nod = 0, turn = 0, tilt = 0, y = 0 } = {}) {
    const T = this.T, beat = march ? 8.2 : 12, swing = Math.sin(T * beat + (march ? 0 : who.seed));
    who.group.visible = true;
    who.group.position.set(at[0], this.ground(at[0]) + y + hop + 0.03 * walk * Math.abs(Math.cos(T * beat)) - 0.17 * sit * (who.size ?? 1), at[1]);
    who.group.rotation.set(0, ry, 0);
    who.body.rotation.set(0, 0, lean);
    who.head.rotation.set(nod, turn, tilt);
    who.legs?.forEach((leg, i) => { leg.rotation.set(-1.45 * sit + (i ? 1 : -1) * swing * (march ? 0.75 : 0.8) * walk, 0, (i ? 1 : -1) * 0.12 * sit); });
    this.arms(who, 0.22, 0.22, (swing * 0.7) * walk + 0.05, -swing * 0.7 * walk + 0.05);
    this.look(who);
  },

  /** A horse: `ry` 0 looks along +x; `walk` 0…1 trots; `bow` puts its head down, `face` turns its face to us. */
  horse(who, at, { ry = 0, walk = 0, bow = 0, face = 0.75, shake = 0, up = 0, nod = 0 } = {}) {
    const T = this.T + who.seed, beat = 10.5;
    who.group.visible = true;
    who.group.position.set(at[0], this.ground(at[0]) + 0.05 * walk * Math.abs(Math.sin(T * beat)), at[1]);
    who.group.rotation.set(0, ry, 0);
    who.group.scale.setScalar(0.94);
    who.body.rotation.set(0, 0, 0.03 * walk * Math.sin(T * beat));
    who.legs.forEach((leg, i) => { const s = i === 0 || i === 3 ? 1 : -1; leg.rotation.set(0, 0, s * 0.62 * walk * Math.sin(T * beat)); });
    who.neck.rotation.set(0, 0, -bow * 0.75 + up * 0.22 + 0.02 * Math.sin(T * 1.6) + walk * 0.09 * Math.sin(T * beat + 1) - nod * 0.3 * (0.5 - 0.5 * Math.cos(T * 6)));
    who.head.rotation.set(0, -face + shake * 0.35 * Math.sin(T * 6.5), bow * 0.35);
    who.tail.rotation.set(0.16 * Math.sin(T * 2.1), 0, -0.35 * walk);
    who.feather.rotation.set(0.14 * Math.sin(T * 3) + 0.35 * walk * Math.sin(T * beat), 0, 0.08 * Math.sin(T * 2.3));
    this.look(who);
  },

  /** Somebody on the way from `a` to `b` between two seconds: where, and whether walking still. */
  way(t, a, b, from, to) {
    const k = clamp01((t - from) / (to - from)), e = 1 - (1 - k) ** 1.5;
    return { at: [mix(a[0], b[0], e), mix(a[1], b[1], k)], walk: k > 0 && k < 1 ? Math.min(1, (1 - k) * 5) : 0, k };
  },
  /** Off they go: first slowly, then away. */
  off(t, a, b, from, to) {
    const k = clamp01((t - from) / (to - from)), e = k ** 1.5;
    return { at: [mix(a[0], b[0], e), mix(a[1], b[1], k)], walk: k > 0 && k < 1 ? Math.min(1, k * 6) : 0, k };
  },

  /* ----------------------------------------------- the acts of the rhyme */

  /** On the wall: pleased with himself, legs swinging, a little too wobbly. */
  seated({ rock = 0, kick = 1, wave = 0, mood } = {}) {
    const T = this.T, H = this.humpty;
    this.egg({ at: SEAT, y: WALL.high, sit: 1, hang: 1, kick, rz: rock });
    this.arms(H, 0.55 + 0.1 * Math.sin(T * 3), 0.55 + 0.1 * Math.sin(T * 3 + 1) + wave * (1.85 + 0.35 * Math.sin(T * 8)));
    this.look(H, mood ?? { smile: 1, open: 0.55 });
  },

  /** "Humpty Dumpty sat on a wall": from the grass he hops up on to the wall, and sits at "sat". */
  sat(t, from, hd, sit) {
    const H = this.humpty, up = clamp01((t - hd) / Math.max(0.5, Math.min(0.85, sit - hd - 0.1))), landed = hd + Math.max(0.5, Math.min(0.85, sit - hd - 0.1));
    if (t < hd) { // he bends his knees
      const dip = ramp(t, hd - 0.3, hd);
      this.egg({ at: from, squash: 0.09 * dip });
      this.arms(H, 0.35, 0.35, -0.6 * dip); this.look(H, { smile: 1, open: 0.5, up: 0.5, side: from[0] < SEAT[0] ? 0.6 : 0 });
      return;
    }
    if (up < 1) {
      const e = smooth(up);
      this.egg({ at: [mix(from[0], SEAT[0], e), mix(from[1], SEAT[1], clamp01(e * 1.05))], y: WALL.high * Math.min(1, e * 1.25) + 0.24 * Math.sin(Math.PI * up), rz: -0.12 * Math.sin(Math.PI * up), walk: 0.6, pace: 16 });
      this.arms(H, 1.35); this.look(H, { smile: 1, open: 0.8, up: 0.4 });
      return;
    }
    const k = ramp(t, Math.max(landed, sit), Math.max(landed, sit) + 0.3), bump = during(t, sit + 0.2, sit + 0.55, 0.14);
    if (k < 1) {
      this.egg({ at: SEAT, y: WALL.high, sit: k, hang: 1, squash: 0.1 * bump });
      this.arms(H, mix(1.6, 0.6, k)); this.look(H, { smile: 1, open: 0.6 });
      return;
    }
    const calm = ramp(t, sit + 0.3, sit + 1.2);
    this.seated({ rock: calm * 0.075 * Math.sin((t - sit) * 2.6), kick: calm, mood: { eyes: during(t, sit + 1.4, sit + 2.9, 0.1) > 0.5 ? 'glad' : 'open', smile: 1, open: 0.35 + 0.25 * Math.sin(t * 4) } });
    this.humpty.body.scale.y *= 1 - 0.1 * bump;
  },
  /** He hums: two notes rise beside him. */
  hum(t, from, to) {
    this.notes.forEach((n, i) => {
      const u = ((t - from) * 0.42 + i * 0.5) % 1, k = during(t, from + i * 1.1, to, 0.2);
      n.visible = k > 0.02;
      n.position.set(SEAT[0] + (i ? 0.62 : 0.72) + 0.05 * Math.sin(t * 3 + i), WALL.high + 0.62 + 0.5 * u, SEAT[1] + 0.3);
      n.scale.setScalar(Math.max(0.01, 1.25 * k * Math.sin(Math.PI * u) ** 0.5));
      n.rotation.z = 0.2 * Math.sin(t * 4 + i * 2);
    });
  },

  /** "Humpty Dumpty had a great fall": he rocks too far, tips, turns over once in the air and lands sitting on the grass. */
  fall(t, rocks, tips, lands) {
    const H = this.humpty, T = this.T;
    if (t < tips) {
      const k = clamp01((t - rocks) / (tips - rocks));
      const rock = (0.07 + 0.27 * k) * Math.sin(k * k * 4.6 + k * 3 + 0.001) * -1;
      this.seated({ rock, kick: 0.6, mood: k < 0.35 ? { smile: 0.8, open: 0.3 } : { smile: -0.25, open: 0.75, wideness: 0.62, worry: 1, lift: 0.8, side: -Math.sign(rock) * 0.4 } });
      const mill = t * 15 * Math.min(1, k * 2);
      if (k > 0.2) this.arms(H, 1.55 + 0.75 * Math.sin(mill), 1.55 + 0.75 * Math.sin(mill + 2.4), 0.6 * Math.cos(mill), 0.6 * Math.cos(mill + 2.4));
      return;
    }
    H.cracked(t >= lands ? 1 : 0);
    if (t < lands) {
      const u = clamp01((t - tips) / (lands - tips)), start = (0.07 + 0.27) * Math.sin(7.6) * -1;
      const rz = mix(start, TAU, u);
      this.egg({ at: [mix(SEAT[0], GRASS[0], u * u), mix(SEAT[1], GRASS[1], smooth(u * 1.7))], y: WALL.high * (1 - u * u) + 0.16 * Math.sin(Math.PI * u), rz, sit: 1, hang: 1 - u });
      this.arms(H, 1.35); this.look(H, { smile: -0.1, open: 1, wideness: 0.6, worry: 1, lift: 1 });
      return;
    }
    const s = t - lands, bounce = s < 0.32 ? 0.09 * Math.sin((s / 0.32) * Math.PI) : 0;
    this.sitting(t, lands, { y: bounce, squash: 0.17 * during(t, lands - 0.02, lands + 0.13, 0.08) + 0.08 * during(t, lands + 0.32, lands + 0.5, 0.1) });
    // The stars go round his head.
    const k = during(t, lands + 0.05, lands + 4, 0.35);
    this.stars.forEach((m, i) => {
      const a = (t - lands) * 2.7 + (i / 5) * TAU;
      m.visible = k > 0.02;
      m.position.set(GRASS[0] + 0.4 * Math.cos(a), 1.2 + 0.07 * Math.sin(a * 2), GRASS[1] + 0.4 * Math.sin(a));
      m.rotation.set(0, Math.sin(a * 2) * 0.4, a);
      m.scale.setScalar(Math.max(0.01, m.userData.size * k));
    });
    const dizzy = during(t, lands - 1, lands + 3.2, 0.3);
    if (dizzy > 0.5) {
      const a = T * 7;
      H.body.rotation.z = 0.09 * Math.sin(t * 4.2);
      this.look(H, { smile: -0.1, open: 0.55, wideness: 0.55, worry: 0.7, side: Math.cos(a) * 0.95, up: Math.sin(a) * 0.95 });
      this.arms(H, 0.75, 0.75, 0.5);
    }
  },

  /** Sitting on the grass with his crack, sorry for himself: a hand goes to his head. `side`: where he looks. */
  sitting(t, since = -9, { y = 0, squash = 0, side = 0, hand = 1, mood, rz = 0 } = {}) {
    const H = this.humpty;
    H.cracked(1);
    this.egg({ at: GRASS, y, squash, sit: 1, rz: rz + 0.025 * Math.sin(t * 1.9) });
    this.arms(H, 0.5, 0.45, 0.25);
    reach(H.arms[1], this.root, [GRASS[0] + 0.41, 0.92, GRASS[1] + 0.34], hand * ramp(t, since + 3.1, since + 3.7));
    this.look(H, mood ?? { smile: -0.55, open: 0.0, wideness: 0.7, worry: 1, side, up: 0.15 + 0.3 * Math.abs(side) });
  },

  /** The horses trot in from the left and look down at him. `from`…`to`: on their way. */
  horsesCome(t, from, to) {
    this.horses.forEach((h, i) => {
      const w = this.way(t, [-3.9 - i * 0.75, HORSES.near[i][1]], HORSES.near[i], from, to + i * 0.25);
      if (w.k <= 0) return;
      const there = ramp(t, to + 0.15 * i, to + 0.7 + 0.15 * i);
      this.horse(h, w.at, { walk: w.walk, bow: 0.42 * there * (i ? 0.7 : 1), face: 0.8 });
      this.look(h, { smile: mix(1, -0.35, there), wideness: 0.8, worry: there, side: 0.9 * there, up: -0.4 * there });
    });
  },

  /** The king's men march in from the right in step, halt, salute, and gather round. */
  menCome(t, from, to, gather) {
    this.men.forEach((m, i) => {
      const w = this.way(t, [3.45 + i * 0.42, MEN.line[i][1]], MEN.line[i], from, to);
      if (w.k <= 0) return;
      const g = this.way(t, MEN.line[i], MEN.help[i], gather + i * 0.12, gather + 0.75 + i * 0.12);
      const at = t < gather ? w.at : g.at, halted = ramp(t, to - 0.1, to + 0.3);
      const climbs = i === 1 ? g.k : 0;
      this.person(m, at, { ry: mix(-1.15, mix(0, i === 1 ? -0.15 : -0.65, ramp(t, gather, gather + 0.4)), halted), walk: Math.max(w.walk, g.walk * 0.8), march: true, ...this.perched(climbs), nod: 0.18 * ramp(t, gather + 0.5, gather + 1), turn: -0.2 * ramp(t, gather + 0.5, gather + 1) });
      const salute = during(t, to + 0.25, gather, 0.22);
      this.salute(m, salute);
      const care = ramp(t, gather + 0.3, gather + 0.9);
      this.look(m, { smile: mix(1, -0.3, care), worry: care, side: (i === 1 ? -0.3 : -0.8) * care, up: (i === 1 ? -0.9 : -0.3) * care, open: 0 });
    });
  },
  /** On the way up on to the wall (0…1), and sitting there. */
  perched(k) {
    return { y: WALL.high * smooth(Math.min(1, k * 1.25)) + 0.2 * Math.sin(Math.PI * Math.min(1, k * 1.05)), sit: ramp(k, 0.75, 1) };
  },
  /** A hand to the brim of the hat. */
  salute(m, k) {
    if (k <= 0) return;
    const a = m.arms[0];
    m.head.updateWorldMatrix(true, false);
    const p = new THREE.Vector3(-0.19, 0.105, 0.13);
    m.head.localToWorld(p); this.root.worldToLocal(p);
    reach(a, this.root, p.toArray(), k);
  },

  /**
   * "Couldn't put Humpty together again": one man presses the crack shut with
   * both hands, one holds him steady, a horse nuzzles him. It springs open
   * each time. At `again` they step back, scratch their heads and shake them.
   */
  tries(t, begin, presses, again) {
    const H = this.humpty;
    const press = presses.map(([a, b]) => during(t, a, b + 0.08, Math.min(0.22, (b - a) / 3)));
    const pressing = Math.max(...press), sprung = presses.reduce((k, [, b]) => Math.max(k, t > b ? Math.exp(-(t - b) * 5) * Math.abs(Math.sin((t - b) * 22)) : 0), 0);
    const work = during(t, begin, again + 0.1, 0.25), sorry = ramp(t, again, again + 0.7);
    this.sitting(t, -9, { squash: 0.05 * pressing - 0.05 * sprung, rz: -0.07 * work + 0.05 * pressing, side: mix(0.7, 0.6 * Math.sin((t - again) * 1.5), sorry), hand: 0, mood: pressing > 0.5
      ? { eyes: 'shut', smile: -0.2, open: 0, worry: 1, wideness: 0.7 }
      : { smile: -0.75 - 0.2 * Math.sin(t * 16) * sorry * during(t, again, again + 4.6, 0.4), open: 0, wideness: 0.72 + 0.05 * Math.sin(t * 19) * sorry, worry: 1, side: mix(0.8, 0.7 * Math.sin((t - again) * 1.6), sorry), up: 0.35 } });
    H.cracked(pressing > 0.75 ? 0.3 : 1);
    H.crack.scale.setScalar(1);
    this.men.forEach((m, i) => {
      const b = this.way(t, MEN.help[i], MEN.sorry[i], again, again + 0.55);
      const shake = sorry * during(t, again + 0.5, again + 4.4, 0.4);
      this.person(m, b.at, { ...(i === 1 ? this.perched(1) : {}), ry: i === 1 ? -0.1 : mix(-0.75, -0.2, sorry), walk: b.walk * 0.6, march: true, nod: mix(0.12, 0.1, sorry), turn: shake * 0.5 * Math.sin((t - again) * 4.6 + i * 0.5), tilt: 0.12 * sorry * (i - 1), lean: i === 0 ? 0.05 * pressing : 0, hop: i === 0 ? 0.05 * pressing : 0 });
      this.look(m, { smile: mix(i < 2 && pressing > 0.3 ? 0.4 : -0.1, -0.55, sorry), worry: Math.max(sorry, 0.5), side: (i === 1 ? -0.3 : -0.8) * (1 - sorry), up: i === 1 ? -0.9 * (1 - sorry) : -0.3, open: sprung > 0.25 ? 0.7 : 0, eyes: i === 0 && pressing > 0.6 ? 'shut' : 'open' });
      if (i === 0) {
        const push = 0.05 * (1 - pressing);
        reach(m.arms[0], this.root, [GRASS[0] + 0.3 + push, 0.86, GRASS[1] + 0.31 + push], work);
        reach(m.arms[1], this.root, [GRASS[0] + 0.42 + push * 1.4, 0.68, GRASS[1] + 0.26 + push], work);
      } else if (i === 1) { // from the wall behind him: a hand at each side of the top of his head
        reach(m.arms[0], this.root, [GRASS[0] - 0.12, 1.1, GRASS[1] - 0.02], work);
        reach(m.arms[1], this.root, [GRASS[0] + 0.2, 1.12, GRASS[1] - 0.06], work);
      } else reach(m.arms[0], this.root, [m.group.position.x - 0.28, 0.62, m.group.position.z + 0.3], 0.8 * work);
      this.scratch(m, sorry, 1);
    });
    this.horses.forEach((h, i) => {
      const nuzzle = i ? 0 : work, at = HORSES.near[i];
      this.horse(h, [at[0] + 0.1 * nuzzle + 0.025 * nuzzle * Math.sin(t * 9), at[1] + 0.12 * nuzzle], { bow: 0.42 * (i ? 0.7 : 1) + 0.12 * nuzzle, face: mix(0.8, 0.45, nuzzle), shake: sorry * during(t, again + 0.5, again + 4.4, 0.4) });
      this.look(h, { smile: mix(nuzzle ? 0.4 : -0.35, -0.5, sorry), wideness: 0.8, worry: 1, side: 0.9, up: -0.4, eyes: nuzzle > 0.5 && pressing > 0.4 ? 'glad' : 'open' });
    });
  },
  /** A hand scratching the side of the head. */
  scratch(m, k, rub) {
    if (k <= 0) return;
    const p = new THREE.Vector3(0.2, 0.06 + 0.025 * rub * Math.sin(this.T * 13 + m.seed), 0.08);
    m.head.updateWorldMatrix(true, false); m.head.localToWorld(p); this.root.worldToLocal(p);
    reach(m.arms[1], this.root, p.toArray(), k);
  },

  /**
   * The kind ending: friends run in (`run`…`hug`), hug him from both sides,
   * wind the bandage round and round (`band`) and tie it, and at `smile` his
   * smile comes back; he stands up and everybody cheers until `end`.
   */
  kind(t, { run, hug, band, smile, end }) {
    const H = this.humpty, T = this.T;
    const arrive = hug - 0.05, bound = smile - 0.42;
    const squeeze = Math.max(during(t, arrive, band - 0.05, 0.25), during(t, smile + 5.2, end, 0.5));
    const wound = clamp01((t - band) / (bound - band)), tied = smooth((t - bound) / 0.25) * (1 + 0.35 * during(t, bound + 0.1, bound + 0.4, 0.14));
    const glad = ramp(t, smile - 0.1, smile + 0.25), up = ramp(t, smile + 0.45, smile + 0.95), cheer = during(t, smile + 0.3, end, 0.4);
    const twirl = ramp(t, smile + 3.6, smile + 4.7), jump = cheer * during(t, smile + 0.9, smile + 5, 0.3);
    // Humpty.
    H.cracked(1); H.bandage(wound, tied);
    this.egg({ at: GRASS, y: 0.11 * jump * Math.abs(Math.sin((t - smile) * 5)), sit: 1 - up, rz: 0.05 * Math.sin(t * 4) * squeeze + 0.04 * glad * Math.sin(t * 5) * (1 - squeeze), ry: TAU * twirl });
    this.arms(H, mix(0.5, 1.3, Math.max(squeeze, wound > 0 && wound < 1 ? 0.6 : 0)) + jump * (0.95 + 0.25 * Math.sin(t * 9)), undefined, 0.3 * squeeze);
    const spin = during(t, smile + 3.5, smile + 4.8, 0.2); // his arms are up while he turns, clear of his friends
    if (spin > 0) this.arms(H, mix(2.2, 2.85, spin));
    if (glad > 0.5) this.look(H, { eyes: squeeze > 0.4 || during(t, smile + 1.3, smile + 2.4, 0.1) > 0.5 ? 'glad' : 'open', smile: 1, open: 0.8, wideness: 1.12, lift: 0.5 });
    else this.look(H, squeeze > 0.4 ? { eyes: 'shut', smile: 0.25, open: 0, wideness: 0.75, worry: 0.6 } : { smile: t > hug ? 0.15 : -0.5, open: 0, wideness: 0.72, worry: t > hug ? 0.6 : 1, side: t < hug ? 0.8 * Math.sin(t * 2.6) : 0.7 * Math.sin((t - band) * 7), up: t > band ? 0.8 : 0.1 });
    // The two children, one at each side.
    [[this.boy, BOY, -1, 0], [this.girl, GIRL, 1, 0.1]].forEach(([who, home, s, late]) => {
      const w = this.way(t, [s * 3.7, -1.86], [home[0] - s * 0.1, home[1]], run + late, arrive);
      if (w.k <= 0) return;
      const at = w.k < 1 ? w.at : [home[0] - s * 0.13 * squeeze + s * 0.02, home[1]];
      this.person(who, at, { ry: mix(-s * 1.15, -s * (0.15 + 0.6 * Math.max(squeeze, wound > 0 && wound < 1 ? 1 : 0)), ramp(t, arrive - 0.15, arrive + 0.2)), walk: w.walk, lean: s * 0.16 * squeeze, hop: 0.13 * jump * Math.abs(Math.sin((t - smile) * 5 + 0.7 + s)), tilt: s * 0.18 * squeeze });
      this.look(who, squeeze > 0.4 ? { eyes: 'glad', smile: 1 } : { smile: w.k < 1 && t < arrive ? 0.3 : 1, open: glad * 0.7, side: -s * 0.7 * (1 - glad), eyes: glad > 0.5 && jump > 0.5 && Math.sin(t * 2.2 + s) > 0.2 ? 'glad' : 'open' });
      const near = s < 0 ? 1 : 0, far = 1 - near; // which arm is on Humpty's side
      reach(who.arms[near], this.root, [GRASS[0] + s * 0.24, 0.43, GRASS[1] + 0.45], squeeze);
      reach(who.arms[far], this.root, [GRASS[0] + s * 0.36, 0.3, GRASS[1] + 0.36], squeeze);
      if (jump > 0) { hold(who.arms[0], mix(0.22, 2.5 + 0.3 * Math.sin(t * 9), jump)); hold(who.arms[1], mix(0.22, 2.5 + 0.3 * Math.sin(t * 9 + 1), jump)); }
      if (wound > 0 && wound < 1) { // the hand nearest the roll helps it along
        const [ex, ey] = H.looseEnd(wound), k = clamp01((s * ex + 0.12) / 0.3);
        reach(who.arms[near], this.root, [GRASS[0] + ex, HUMPTY.sit + ey, GRASS[1] + H.looseEnd(wound)[2]], k);
      }
    });
    // The rabbit, who brings the bandage.
    const b = this.way(t, [-3.9, -1.8], BUNNY, run + 0.1, arrive + 0.15);
    if (b.k > 0) {
      const hop = b.walk ? 0.13 * Math.abs(Math.sin(t * 9)) : 0.12 * jump * Math.abs(Math.sin((t - smile) * 5 + 2)) + 0.05 * during(t, band, smile, 0.2) * Math.abs(Math.sin(t * 9));
      this.person(this.bunny, b.at, { ry: mix(1.1, 0.55 - 0.4 * glad, b.k), hop });
      this.arms(this.bunny, 0.35, undefined, t < band ? 1.35 : 0.9 + 0.6 * Math.sin(t * 11) * glad);
      this.bunny.ears.forEach((e, i) => { e.rotation.set(-0.25 * b.walk, 0, (i ? -1 : 1) * (0.1 + 0.06 * Math.sin(T * 3 + i))); });
      this.look(this.bunny, { smile: 1, open: glad * 0.8, side: 0.7 * (1 - glad), up: 0.4 * (1 - glad) });
      const own = [b.at[0] + 0.1, this.ground(b.at[0]) + hop + 0.2, b.at[1] + 0.21];
      const toss = clamp01((t - band + 0.28) / 0.28);
      const [lx, ly, lz] = H.looseEnd(wound), end3 = [GRASS[0] + lx, HUMPTY.sit + ly, GRASS[1] + lz];
      this.roll.visible = t < bound + 0.12;
      this.roll.position.set(mix(own[0], end3[0], toss), mix(own[1], end3[1], toss) + 0.3 * Math.sin(Math.PI * toss), mix(own[2], end3[2], toss));
      this.roll.rotation.set(0, t * 14, 0);
      this.roll.scale.setScalar(mix(1.25, 0.95, wound) * (1 - smooth((t - bound) / 0.12) * 0.98));
    }
    // Hearts at the hug and at the smile.
    this.love(t, arrive + 0.2, band + 0.2); if (t > smile) this.love(t, smile + 0.1, smile + 3.4);
    this.crowd(t, run, smile, end);
  },
  /** The horses and the king's men make room, watch, and cheer when he smiles. */
  crowd(t, room, smile, end) {
    const glad = ramp(t, smile, smile + 0.4), cheer = during(t, smile + 0.25, Math.min(end, smile + 5), 0.4);
    this.men.forEach((m, i) => {
      const w = this.way(t, MEN.sorry[i], MEN.back[i], room, room + 0.8);
      this.person(m, w.at, { ...(i === 1 ? this.perched(1) : {}), ry: i === 1 ? -0.1 : -0.35, walk: w.walk * 0.6, march: true, hop: (i === 1 ? 0.4 : 1) * 0.12 * cheer * Math.abs(Math.sin((t - smile) * 5 + i * 1.1)) });
      hold(m.arms[0], mix(0.22, 2.55 + 0.25 * Math.sin(t * 9 + i), cheer)); hold(m.arms[1], mix(0.22, 2.55 + 0.25 * Math.sin(t * 9 + i + 1), cheer));
      this.look(m, { smile: mix(t > room + 1 ? 0.5 : -0.4, 1, glad), open: 0.8 * cheer, side: -0.8 * (1 - glad), worry: 1 - ramp(t, room + 0.8, room + 1.6) });
    });
    this.horses.forEach((h, i) => {
      const w = this.way(t, HORSES.near[i], HORSES.back[i], room - 0.1, room + 0.7);
      this.horse(h, w.at, { walk: w.walk * 0.5, bow: 0.3 * (1 - ramp(t, room, room + 0.8)), up: 0.6 * cheer, nod: cheer, face: 0.95 });
      this.look(h, { smile: mix(0.4, 1, glad), open: 0.6 * cheer, side: 0.7 * (1 - glad) });
    });
  },
  love(t, from, to) {
    const spots = [[-0.26, 1.08], [0.1, 1.16], [-0.08, 1.2], [0.18, 1.1]];
    this.hearts.forEach((h, i) => {
      const u = (t - from - i * 0.3) / 1.7;
      if (u <= 0 || u >= 1 || t > to + 1) return;
      h.visible = true;
      h.position.set(GRASS[0] + spots[i][0] * 1.1 + 0.05 * Math.sin(t * 3 + i), spots[i][1] + 0.12 + 0.3 * u, GRASS[1] + 0.25);
      h.scale.setScalar(h.userData.size * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.5);
    });
  },

  /* -------------------------------------------------------------- the clock */

  tick() {
    if (!showing(this.el)) return;
    const step = stepNumber(), t = stepSeconds();
    this.T = lessonSeconds();
    this.neighs(step, t);
    const W = (this.words[spoken()] ?? this.words.en)?.[step] ?? [];
    const H = this.humpty;
    for (const who of this.everybody) who.group.visible = false;
    for (const o of [...this.stars, ...this.hearts, this.kiss, ...this.notes, this.roll]) o.visible = false;
    for (const w of Object.values(this.written)) w.visible = false;
    H.cracked(0); H.bandage(0); this.roll.scale.setScalar(1);

    switch (step) {
      case 1: { // He walks in, waves, bows at his name, and shows us his wall.
        const [name] = W, over = t > name + 3; // the second walk takes him to the foot of the wall
        const w = over ? this.way(t, HELLO, GRASS, name + 3, Math.min(8, name + 4)) : this.way(t, [-2.75, HELLO[1]], HELLO, -0.15, 2.3);
        const bow = during(t, name + 0.25, name + 1.35, 0.35), show = during(t, name + 1.9, name + 3.1, 0.3), joy = during(t, name + 1.5, name + 2.1, 0.15);
        const wave = Math.max(during(t, 0.25, name + 0.1, 0.25), during(t, Math.min(8, name + 4), 8.7, 0.3));
        this.egg({ at: w.at, y: this.ground(w.at[0]) + 0.05 * w.walk * Math.abs(Math.sin(this.T * 9)) + 0.12 * joy, walk: w.walk, ry: 0.55 * w.walk + 0.35 * show, rz: -0.07 * w.walk * Math.sin(this.T * 9), rx: 0.42 * bow });
        this.arms(H, mix(0.4, 1.0, bow), mix(0.4, 1.0, bow) + wave * (2 + 0.35 * Math.sin(t * 9)), -0.5 * bow, 0.6 * bow);
        reach(H.arms[1], this.root, [0.2, 0.95, -2.2], show);
        this.look(H, { smile: 1, open: 0.35 + 0.45 * wave, side: 0.9 * show, wideness: 1.05, eyes: bow > 0.5 ? 'glad' : 'open', lift: 0.4 * show });
        this.write('title', t, name);
        break;
      }
      case 2: {
        const [hd, sit, hd2, sit2] = W;
        this.write('one', t, hd - 0.1);
        this.sat(t, GRASS, hd, sit);
        const from = sit + 1;
        if (t > from) {
          this.hum(t, sit + 1.2, 7.4);
          const pat = hd2 ? during(t, hd2, (sit2 ?? hd2) + 0.6, 0.3) : during(t, 4.2, 5.6, 0.3);
          if (pat > 0) { // he waves to us from up there
            hold(H.arms[1], mix(0.6, 2.35 + 0.35 * Math.sin(t * 9), pat));
            this.look(H, { smile: 1, open: 0.7, wideness: 1.08 });
          }
          const wob = during(t, 6.2, 7.7, 0.25); // a little too wobbly
          if (wob > 0.02) { H.body.rotation.z += 0.12 * wob * Math.sin((t - 6.2) * 7); this.arms(H, mix(0.6, 1.5, wob)); this.look(H, { smile: 0.5, open: 0.5, wideness: 0.7, worry: 0.6 * wob, lift: 0.8 }); }
        }
        break;
      }
      case 3:
        this.write('two', t, W[0] - 0.1);
        this.fall(t, 0.15, W[1], W[2] + 0.28);
        break;
      case 4: {
        const [all, horses] = W;
        this.write('horses', t, all - 0.1);
        const seen = during(t, all + 0.3, 99, 0.4);
        this.sitting(t, -9, { side: -0.95 * seen, hand: 1 - ramp(t, 5.4, 6) });
        this.horsesCome(t, horses - 1.25, horses + 1.25);
        const call = during(t, this.neigh[1] - 0.1, this.neigh[1] + 1.1, 0.25);
        if (call > 0 && t > horses + 1.6) { // one of them calls, its head up
          const h = this.horses[0];
          this.horse(h, HORSES.near[0], { bow: 0.42 * (1 - call), up: 0.9 * call, face: 0.8, shake: 0.35 * call });
          this.look(h, { smile: 0.5, open: 0.9 * call, wideness: 0.8, worry: 0.5, side: 0.4 });
        }
        break;
      }
      case 5: {
        const [all, men] = W;
        this.write('men', t, all - 0.1);
        this.horsesCome(99, 0, 1);
        this.menCome(t, men - 1.45, men + 1.05, men + 2.45);
        this.sitting(t, -9, { side: mix(-0.95, 0.9, ramp(t, all + 0.2, all + 0.7)), hand: 0 });
        break;
      }
      case 6: {
        const [could, put, together, again] = W;
        this.write('four', t, could - 0.1);
        this.tries(t, 0.05, [[put - 0.1, (put + together) / 2 + 0.05], [together + 0.1, again - 0.05]], again + 0.05);
        break;
      }
      case 7: {
        const [friends, hug, band, humpty, smile] = W;
        this.kind(t, { run: friends - 0.75, hug, band, smile, end: 12.2 });
        this.write('kind', t, friends - 0.3, humpty - 0.1);
        this.write('smile', t, humpty - 0.05);
        break;
      }
      case 8: this.told(t, W); break;
      default: this.goodbye(t, W); break;
    }
  },

  /** The whole rhyme again: the bandage comes off for the telling, the acts at their words, and the kind ending once more. */
  told(t, W) {
    const [l1, sit, l2, had, fell, l3, horses, l4, men, could, put, together, again, over] = W;
    const H = this.humpty;
    this.write('title', t, 0.15, l1 - 0.12);
    this.write('one', t, l1 - 0.1, l2 - 0.12); this.write('two', t, l2 - 0.1, l3 - 0.12);
    this.write('horses', t, l3 - 0.1, l4 - 0.12); this.write('men', t, l4 - 0.1, could - 0.12);
    this.write('four', t, could - 0.1, over + 0.5);
    if (t >= over + 0.5) this.write('again', t, over + 0.52);

    if (t < l1 + 0.6) this.makeRoom(t, 0.35, Math.min(2.3, l1 + 0.5));
    if (t < l2 - 0.05) {
      if (t < l1 - 0.3) {
        // The bandage comes off again, round and round, and he is whole: the story starts from the beginning.
        const off = 1 - clamp01((t - 0.25) / 0.75);
        H.bandage(off, off >= 1 ? 1 - ramp(t, 0.05, 0.25) : 0); H.cracked(0);
        this.egg({ at: GRASS, y: 0.08 * during(t, 1, l1 - 0.3, 0.2) * Math.abs(Math.sin(t * 6)) });
        this.arms(H, 0.9 + 0.5 * Math.sin(t * 7), undefined, 1.0); this.look(H, { smile: 1, open: 0.7, wideness: 1.05 });
      } else this.sat(t, GRASS, l1, sit);
      return;
    }
    const lands = fell + 0.28;
    if (t < Math.max(could - 0.05, lands)) this.fall(t, l2 - 0.05, Math.max(had, fell - 0.75), lands);
    if (t < could - 0.05) {
      const gone = Math.min(lands + 0.2, horses - 1);
      if (t > horses - 1.1) this.look(H, { smile: -0.5, open: 0, wideness: 0.7, worry: 1, side: t < men - 0.6 ? -0.9 : 0.9, up: 0.3 });
      this.horsesCome(t, Math.max(gone - 0.2, horses - 1.5), horses + 0.75);
      this.menCome(t, men - 1.9, men + 0.1, Math.max(men + 0.35, could - 0.75));
      return;
    }
    if (t < over + 0.1) {
      this.tries(t, could - 0.05, [[put - 0.1, (put + together) / 2 + 0.05], [together + 0.1, again - 0.05]], again + 0.05);
      return;
    }
    this.kind(t, { run: over + 0.1, hug: over + 1.05, band: over + 1.75, smile: over + 3, end: Math.min(23.7, over + 11) });
  },
  /** Everybody else runs off to the sides so that the story can be told. */
  makeRoom(t, from, to) {
    this.men.forEach((m, i) => { const w = this.off(t, MEN.back[i], [3.7 + i * 0.3, -2.3], from, to - 0.1); if (w.k < 1) this.person(m, w.at, { ...(i === 1 ? this.perched(1 - clamp01((t - 0.05) / 0.45)) : {}), ry: 1.1 * ramp(t, from - 0.2, from + 0.2) - 0.35 * (1 - ramp(t, from - 0.2, from + 0.2)), walk: w.walk, march: true }); });
    this.horses.forEach((h, i) => { const w = this.off(t, HORSES.back[i], [-3.9 - i * 0.4, HORSES.back[i][1]], from, to); if (w.k < 1) this.horse(h, w.at, { ry: -Math.PI * ramp(t, 0.05, from + 0.45), walk: Math.max(w.walk, 0.5 * during(t, 0.05, from + 0.3, 0.1)), face: mix(0.95, -0.8, ramp(t, 0.05, from + 0.45)) }); });
    for (const [who, home, s] of [[this.boy, BOY, -1], [this.girl, GIRL, 1], [this.bunny, BUNNY, -1]]) {
      const w = this.off(t, home, [s * 3.7, -1.86], from, to);
      if (w.k < 1) { this.person(who, w.at, { ry: s * 1.15 * ramp(t, 0.1, from + 0.15), walk: w.walk, hop: who === this.bunny && w.walk ? 0.13 * Math.abs(Math.sin(t * 9)) : 0 }); this.look(who, { smile: 1, open: 0.5 }); }
    }
  },

  /** He sits safely on the grass with his friends; the king's men and horses go home; he waves with both arms and blows a kiss. */
  goodbye(t, [bye]) {
    const H = this.humpty, T = this.T;
    this.write('bye', t, bye - 0.05);
    const down = ramp(t, 0.35, 0.95), clap = during(t, 0.15, bye - 0.1, 0.25), wave = Math.max(during(t, bye, bye + 6.4, 0.3), during(t, bye + 9, 99, 0.5) * 0.99);
    const kiss = during(t, bye + 6.7, bye + 7.6, 0.25), lifted = ramp(t, bye + 6.7, bye + 6.95) * (1 - ramp(t, bye + 8.6, bye + 9)), blown = ramp(t, bye + 7.45, bye + 7.75) * (1 - ramp(t, bye + 8.6, bye + 9));
    H.cracked(1); H.bandage(1, 1);
    this.egg({ at: GRASS, sit: down, squash: 0.1 * during(t, 0.85, 1.15, 0.12), rz: 0.05 * Math.sin(t * 3.2) });
    this.arms(H, 0.55 + wave * (2.12 + 0.24 * Math.sin(t * 7)), 0.55 + wave * (2.12 + 0.24 * Math.sin(t * 7 + 1.4)));
    if (clap > 0) [0, 1].forEach((i) => reach(H.arms[i], this.root, [GRASS[0] + (i ? 1 : -1) * (0.05 + 0.07 * (0.5 + 0.5 * Math.sin(t * 13))), mix(0.72, 0.44, down), GRASS[1] + 0.56], clap));
    const lips = [GRASS[0] + 0.05, HUMPTY.sit - 0.13, GRASS[1] + 0.5];
    reach(H.arms[1], this.root, lips, lifted);
    reach(H.arms[1], this.root, [GRASS[0] + 0.46, 0.84, GRASS[1] + 0.6], blown);
    this.look(H, kiss > 0.4 ? { eyes: 'glad', smile: 0.1, open: 0.25, wideness: 0.4 } : { smile: 1, open: 0.5 + 0.35 * wave, wideness: 1.1, eyes: during(t, bye + 2.2, bye + 3.3, 0.1) > 0.5 ? 'glad' : 'open' });
    const f = (t - bye - 7.5) / 1.9;
    if (f > 0 && f < 1) {
      this.kiss.visible = true;
      this.kiss.position.set(mix(GRASS[0] + 0.42, 0.46, f) + 0.03 * Math.sin(f * 9), 0.92 + 0.36 * f, mix(-1.45, -1.25, f));
      this.kiss.scale.setScalar(this.kiss.userData.size * Math.min(1, f * 5) * Math.min(1, (1 - f) * 6));
    }
    for (const [who, home, s] of [[this.boy, BOY, -1], [this.girl, GIRL, 1]]) {
      const sits = ramp(t, 0.7 + 0.1 * s, 1.3 + 0.1 * s);
      this.person(who, [home[0] + s * 0.13 * sits, home[1]], { ry: -s * 0.12, sit: sits, tilt: 0.08 * Math.sin(t * 2.6 + s) });
      this.clapOrWave(who, t, clap, during(t, bye + 0.2, 99, 0.3));
      this.look(who, { smile: 1, open: 0.5 + 0.3 * Math.sin(t * 2 + s) });
    }
    this.person(this.bunny, [BUNNY[0] - 0.12 * down, BUNNY[1]], { ry: 0.25, hop: 0.06 * during(t, bye, bye + 6, 0.3) * Math.abs(Math.sin(t * 6)) });
    this.clapOrWave(this.bunny, t, clap, during(t, bye + 0.3, 99, 0.3));
    this.bunny.ears.forEach((e, i) => { e.rotation.set(0, 0, (i ? -1 : 1) * (0.1 + 0.08 * Math.sin(T * 3 + i))); });
    this.men.forEach((m, i) => {
      const w = this.off(t, MEN.back[i], [3.6 + i * 0.35, -2.3], bye + 2.3 + (2 - i) * 0.25, bye + 5 + (2 - i) * 0.1);
      if (w.k >= 1) return;
      const turn = ramp(t, bye + 1.95, bye + 2.4);
      this.person(m, w.at, { ry: mix(-0.2, 1.15, turn), walk: w.walk, march: true, ...(i === 1 ? this.perched(1 - clamp01((t - bye - 1.9) / 0.6)) : {}) });
      if (clap > 0) this.clapOrWave(m, t, clap, 0);
      this.salute(m, during(t, bye + 0.5, bye + 1.95, 0.25));
      this.look(m, { smile: 1, open: 0.35 });
    });
    this.horses.forEach((h, i) => {
      const go = bye + 3.4 + (1 - i) * 0.35, w = this.off(t, HORSES.back[i], [-4 - i * 0.3, HORSES.back[i][1]], go, go + 2.7);
      if (w.k >= 1) return;
      const turn = ramp(t, go - 0.55, go + 0.15);
      this.horse(h, w.at, { ry: -Math.PI * turn, walk: Math.max(w.walk, 0.45 * during(t, go - 0.5, go + 0.1, 0.1)), nod: 1.3 * during(t, bye + 0.6, bye + 2.7, 0.3), face: mix(0.95, -0.8, turn) });
      this.look(h, { smile: 1, open: 0.35 });
    });
  },
  clapOrWave(who, t, clap, wave) {
    const r = who.size ?? 0.6;
    if (wave > 0) { hold(who.arms[0], 0.22); hold(who.arms[1], mix(0.22, 2.45 + 0.35 * Math.sin(t * 8 + who.seed), wave)); }
    if (clap > 0) who.arms.forEach((a, i) => {
      const s = i ? 1 : -1, p = new THREE.Vector3(s * (0.02 + 0.06 * (0.5 + 0.5 * Math.sin(t * 13 + who.seed))), who === this.bunny ? 0.24 : 0.45, who === this.bunny ? 0.2 : 0.25);
      who.body.updateWorldMatrix(true, false); who.body.localToWorld(p); this.root.worldToLocal(p);
      reach(a, this.root, p.toArray(), clap * (r ? 1 : 1));
    });
  },

  /** The horse's own noise, once, at its own second; somebody who joins late has missed it. */
  neighs(step, t) {
    const late = step === this.neigh[0] ? t - this.neigh[1] : -1;
    if (late < 0) { this.neighed = false; return; }
    if (this.neighed) return;
    this.neighed = true;
    if (late < 0.4) this.el.emit('performer-calls', { id: this.el.id });
  },

  remove() { this.el.removeObject3D('mesh'); },
});
