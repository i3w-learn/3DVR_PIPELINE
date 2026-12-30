/**
 * संदेश नाटक: how a drawing of a flower gets to Nani.
 *
 * The means of communication lesson as one small play. A child has made a
 * drawing of a flower for Nani, who lives far away: her little house stands
 * on a pale hill at the right, at the end of a long road, small because it
 * is far. All through the lesson the child sends her the same news. By letter:
 * she writes it, folds it, reaches up and drops it in the post box, and the
 * postman takes it all the way up the road on his bicycle. On the telephone
 * and on the mobile they talk. The email is there before you can blink. And on
 * the last but one step Nani walks in herself, big and near, and the two of
 * them talk face to face, and she is given the drawing. In between, the
 * child and the grandmother who lives with her listen to the radio, watch the
 * television and look at the newspaper.
 *
 * One plain page (studio.js), one low stand of two steps close to the child,
 * one pale round of light behind it, and on it only the thing the voice is
 * naming, as big as the people who use it.
 *
 *   sandeshnatak   `plan` is JSON from tools/build/communication.js: the
 *                  words, and for each step what happens (`act`) and when the
 *                  voice says what in each language (`at`)
 *
 * Nothing here remembers anything: each frame everybody is asked "it is
 * second 3 of the step called `letter`, where are you and what are you
 * doing?", and the answer is a sum. So a paused lesson holds still, a step
 * gone back to starts again, and thirty headsets agree.
 *
 * The people are sandesh-folk.js, the things sandesh-things.js.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import {
  armTo, blink, breathe, chat, cheer, clap, faceTo, footTo, listen, look, pale, person, reachFor, rest, sit, stride, unmake, wave,
} from './sandesh-folk.js';
import {
  BIKE, INK, ball, bicycle, box, computer, curlyCord, drawing, drum, envelope, made, mobile, newspaper, note, pencil, picture, postBox, radio, receiver, sun, telephone, television, unmakeThing, writingSheet,
} from './sandesh-things.js';
import { place, rod } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** Part of the way from one way of facing to another, by the shorter way round. */
const veer = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
/** 0 until `from`, and 1 from `over` seconds after it. */
const after = (t, from, over = 0.3) => smooth((t - from) / over);
/** 0 before `from` and after `to`, 1 between them, eased over `fade` seconds at each end. */
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
/** Grows from nothing, a little too big, and settles. */
const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** One hop, `high` metres, that starts at `from`. */
const hop = (t, from, high = 0.1, over = 0.4) => { const k = (t - from) / over; return k > 0 && k < 1 ? high * 4 * k * (1 - k) : 0; };

/* ------------------------------------------------------------- where -- */

/** The top of the stand, and of the step at the back of it. */
const FLOOR = 0.45, STEP = 0.27;
const STAND = { z: -2.62, rx: 2.0, rz: 1.02, backZ: -3.02, backX: 1.62, backR: 0.36 };
/** The hill Nani's house is on. */
const HILL = { x: 6.6, z: -6.9, y: 1.5, top: 2.1, foot: 4.3 };
const HOME = { x: 7.15, z: -7.1, turn: -0.62 };
/** Where Nani stands when she is far away, and how she is turned: to the child. */
const FAR = { x: 5.55, z: -6.2, turn: -0.62 };
/** The road, from beside the post box to Nani's door. */
const ROAD = [[1.34, 0.45, -2.35], [1.8, 0.45, -2.48], [2.55, 0.5, -2.95], [3.7, 0.72, -4.15], [4.05, 1.02, -5.15], [4.85, 1.42, -6.0], [5.4, 1.5, -6.5]];
/** Where Nani comes to meet the postman, left of the road and nearer; and how much of the road he rides to her. */
const MEET = { x: 3.98, y: 0.86, z: -5.3, turn: -0.5 }, RIDE = 0.49;
const PAGE = new THREE.Color('#d5e8f7');

const FOLK = {
  child: {
    leg: 0.3, torso: 0.36, head: 0.22, wide: 0.12, arm: 0.42, dress: 'frock', hair: 'plaits',
    skin: '#dfa97c', locks: '#2a1710', top: '#f9b62b', trim: '#ffffff', ribbon: '#e8453a', shoe: '#e8453a', pocket: '#ee8f1a', seed: 0.4,
  },
  grandma: {
    leg: 0.5, torso: 0.49, head: 0.222, wide: 0.182, arm: 0.54, dress: 'saree', hair: 'bun',
    skin: '#d6a077', locks: '#e3e5ec', top: '#3aa655', blouse: '#1f6f3a', trim: '#fff3d6', shoe: '#8a5230', bindi: '#c8102e', earrings: '#f7c531', glasses: '#5a3a2a', seed: 4.6,
  },
  nani: {
    leg: 0.52, torso: 0.49, head: 0.215, wide: 0.165, arm: 0.55, dress: 'saree', hair: 'bun',
    skin: '#c98f64', locks: '#b9b6c4', top: '#b03a9c', blouse: '#6d1f66', trim: '#ffd35c', ribbon: '#ff8fb3', shoe: '#8a5230', bindi: '#c8102e', earrings: '#f7c531', glasses: '#4a2a5a', seed: 2.2,
  },
  postman: {
    leg: 0.6, torso: 0.48, head: 0.21, wide: 0.16, arm: 0.6, dress: 'shirt', hair: 'short', knees: true,
    skin: '#c78c5e', locks: '#22130c', top: '#c9a464', bottom: '#a67f45', trim: '#e6c98f', shoe: '#3a2a20', moustache: { color: '#22130c' }, brows: '#22130c', seed: 1.3,
  },
};

/* ------------------------------------------------------- the place -- */

function theStand() {
  const { z, rx, rz, backZ, backX, backR } = STAND;
  return made([
    { geometry: new THREE.CylinderGeometry(1, 1, FLOOR, 72), matrix: place(0, FLOOR / 2, z, { sx: rx, sz: rz }), color: '#efb287', shade: [0.9, 1.02] },
    { geometry: new THREE.CylinderGeometry(1, 1, 0.05, 72), matrix: place(0, FLOOR - 0.02, z, { sx: rx + 0.03, sz: rz + 0.03 }), color: '#fff6e6' },
    { geometry: new THREE.CylinderGeometry(1, 1, STEP, 72), matrix: place(0, FLOOR + STEP / 2, backZ, { sx: backX, sz: backR }), color: '#f2bf9a', shade: [0.95, 1.02] },
    { geometry: new THREE.CylinderGeometry(1, 1, 0.04, 72), matrix: place(0, FLOOR + STEP - 0.015, backZ, { sx: backX + 0.02, sz: backR + 0.02 }), color: '#fff6e6' },
  ], { casts: true });
}

/** How high the hill is, `r` from the middle of it. */
const hillAt = (r) => HILL.y * (1 - smooth((r - HILL.top) / (HILL.foot - HILL.top)));

/** The hill, the road up to it, and Nani's house: all pale, because they are far. */
function farAway(road) {
  const grass = '#93d3a4', way = '#f7e2b8';
  const profile = [];
  for (let i = 0; i <= 16; i += 1) { const r = (HILL.foot * i) / 16; profile.push(new THREE.Vector2(Math.max(0.001, r), hillAt(r))); }
  const hill = made([{ geometry: new THREE.LatheGeometry(profile, 48), matrix: place(HILL.x, 0, HILL.z), color: grass, shade: [0.95, 1.03] }], { casts: false });

  // The road: a bank of earth from the stand to the hill, and a pale strip along the top of it.
  const N = 48, bank = [], strip = [], p = new THREE.Vector3(), d = new THREE.Vector3();
  const rows = [];
  for (let i = 0; i <= N; i += 1) {
    const u = mix(0.075, 1, i / N);
    road.getPointAt(u, p); road.getTangentAt(u, d); d.y = 0; d.normalize();
    const nx = -d.z, nz = d.x, w = 0.27, flare = w + p.y * 0.55;
    rows.push([[p.x - nx * flare, 0, p.z - nz * flare], [p.x - nx * w, p.y, p.z - nz * w], [p.x + nx * w, p.y, p.z + nz * w], [p.x + nx * flare, 0, p.z + nz * flare]]);
  }
  const quad = (out, a, b, c, e) => out.push(...a, ...b, ...c, ...a, ...c, ...e);
  const lift = (q) => [q[0], q[1] + 0.012, q[2]], inside = (a, b) => [mix(a[0], b[0], 0.1), mix(a[1], b[1], 0.1), mix(a[2], b[2], 0.1)];
  for (let i = 0; i < N; i += 1) {
    const a = rows[i], b = rows[i + 1];
    for (let j = 0; j < 3; j += 1) quad(bank, a[j], a[j + 1], b[j + 1], b[j]);
    quad(strip, lift(inside(a[1], a[2])), lift(inside(a[2], a[1])), lift(inside(b[2], b[1])), lift(inside(b[1], b[2])));
  }
  const shape = (list) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); g.computeVertexNormals(); return g; };
  const lane = made([{ geometry: shape(bank), color: grass, shade: [0.95, 1.03] }, { geometry: shape(strip), color: way }], { casts: false });

  // Nani's house: cream walls, a tiled roof, a blue door, a round window each side.
  const roof = new THREE.Shape();
  roof.moveTo(-1.3, 0); roof.lineTo(0, 0.92); roof.lineTo(1.3, 0); roof.lineTo(-1.3, 0);
  const slope = new THREE.ExtrudeGeometry(roof, { depth: 1.7, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 });
  const house = made([
    box(2.1, 1.35, 1.5, 0, 0.675, 0, '#fff4df'), { geometry: slope, matrix: place(0, 1.34, -0.85), color: '#ec9c86' },
    box(0.26, 0.55, 0.26, 0.62, 2.0, -0.2, '#f1c0ae'),
    box(0.56, 0.98, 0.06, 0, 0.49, 0.75, '#7fb4dd'), box(0.68, 0.06, 0.1, 0, 1.0, 0.76, '#ffffff'), ball(0.035, 0.18, 0.5, 0.8, '#f7c531'),
    ...[-1, 1].flatMap((s) => [drum(0.22, 0.22, 0.05, s * 0.68, 0.82, 0.75, '#ffffff', { rx: Math.PI / 2 }), drum(0.17, 0.17, 0.06, s * 0.68, 0.82, 0.755, '#bfe2f2', { rx: Math.PI / 2 }), box(0.34, 0.03, 0.02, s * 0.68, 0.82, 0.79, '#ffffff'), box(0.03, 0.34, 0.02, s * 0.68, 0.82, 0.79, '#ffffff')]),
  ], { casts: false });
  house.position.set(HOME.x, HILL.y - 0.02, HOME.z);
  house.rotation.y = HOME.turn;
  const g = new THREE.Group();
  g.add(hill, lane, house);
  return g;
}

let roundMap = null;
const softRound = () => (roundMap ??= picture(256, 256, (c, s) => {
  const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.86, 'rgba(255,255,255,1)'); g.addColorStop(0.93, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, s, s);
}).map);
let glowMap = null;
const softGlow = () => (glowMap ??= picture(128, 128, (c, s) => {
  const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, s, s);
}).map);

function light(map, color, opacity = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity, depthWrite: false, fog: false, toneMapped: false }));
  m.userData.castShadow = false; m.userData.receiveShadow = false;
  return m;
}

/* ------------------------------------------------------- the words -- */

/** One height of letter and one place for every name: over the stand, in the middle. */
const WORD = { x: 0, y: 2.55, z: -2.6, cap: 0.255, hindi: 0.15, hindiY: 2.36 };

function solidWord(font, text, color, cap) {
  const shapes = [];
  let pen = 0;
  for (const char of [...text]) {
    const glyph = font.glyphs[char];
    if (!glyph) continue;
    const path = new THREE.ShapePath(), s = 1 / font.unitsPerEm, x = (v) => v * s + pen;
    for (const c of glyph.commands) {
      if (c[0] === 'M') path.moveTo(x(c[1]), -c[2] * s);
      else if (c[0] === 'L') path.lineTo(x(c[1]), -c[2] * s);
      else if (c[0] === 'Q') path.quadraticCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s);
      else if (c[0] === 'C') path.bezierCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s, x(c[5]), -c[6] * s);
      else if (c[0] === 'Z') path.currentPath?.closePath();
    }
    shapes.push(...path.toShapes(false));
    pen += glyph.advance * s + 0.05;
  }
  const size = cap / 0.714;
  const geometry = new THREE.ExtrudeGeometry(shapes, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 2, curveSegments: 7 });
  geometry.translate(-(pen - 0.05) / 2, 0, 0);
  geometry.scale(size, size, size);
  const mesh = new THREE.Mesh(geometry, [new THREE.MeshStandardMaterial({ color, roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.62), roughness: 0.7 })]);
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  return mesh;
}

/** The Devanagari face the cards use too (glyph.js): fetched once. */
let hindiFace = null;
const loadHindi = () => (hindiFace ??= new FontFace('SandeshHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load()
  .then((f) => { document.fonts.add(f); }).catch((e) => console.error('[sandeshnatak] could not load the Hindi letters', e)));

/** A Hindi word, set by the browser's own shaper so every vowel sign sits where it should; `tall` is the body of a letter. */
function hindiWord(text, tall, color) {
  const SIZE = 128, PAD = 40;
  const canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  mesh.renderOrder = 4;
  loadHindi().then(() => {
    const c = canvas.getContext('2d'), font = `${SIZE}px "SandeshHindi", sans-serif`;
    c.font = font;
    canvas.width = Math.ceil(c.measureText(text).width + PAD * 2); canvas.height = Math.ceil(SIZE * 1.9);
    c.font = font; c.textBaseline = 'alphabetic'; c.fillStyle = color; c.strokeStyle = color; c.lineWidth = 4; c.lineJoin = 'round';
    c.fillText(text, PAD, SIZE * 1.25); c.strokeText(text, PAD, SIZE * 1.25);
    map.needsUpdate = true;
    const metre = tall / (SIZE * 0.62);
    mesh.scale.set(canvas.width * metre, canvas.height * metre, 1);
  });
  return mesh;
}

/* ---------------------------------------------------------- the play -- */

/**
 * The seven things, in the order the voice names them: how big each is in its row (its scale), and
 * what lifts its middle to the floor. They stand in two rows and are read like a page: the first
 * three on the step at the back, the other four in front of them on the stand.
 */
const ROW = [
  { key: 'letter', x: -0.86, back: true, size: 0.98, lift: 0.31, color: INK.letter },
  { key: 'telephone', x: 0, back: true, size: 0.65, lift: 0.03, color: INK.telephone },
  { key: 'mobile', x: 0.74, back: true, size: 0.74, lift: 0.37, color: INK.mobile },
  { key: 'radio', x: -1.06, size: 0.4, lift: 0, color: INK.radio },
  { key: 'television', x: -0.36, size: 0.345, lift: 0, color: INK.television },
  { key: 'newspaper', x: 0.36, size: 0.465, lift: 0.262, color: INK.newspaper },
  { key: 'farComputer', x: 1.06, size: 0.45, lift: 0, color: INK.computer },
];
const ROW_AT = { z: -2.14, backZ: -2.88, backY: FLOOR + STEP + 0.12 };
/** Two more steps of the stand, only there with the two rows: a low one under the back row, so that the front row hides none of it, and a high one for whoever stands behind. */
const TIER = { z: -3.34, x: 1.35, r: 0.3, y: FLOOR + STEP + 0.33, child: 0.15 };
/** How much a thing of the rows grows as it is named: the telephone less, for the child's face is just above it. */
const GROWS = { telephone: 0.15 };

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3();

AFRAME.registerComponent('sandeshnatak', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan);
    const root = new THREE.Group();
    this.root = root;
    this.road = new THREE.CatmullRomCurve3(ROAD.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
    this.long = this.road.getLength();

    this.disc = light(softRound(), '#fbfdff');
    this.disc.position.set(0, 1.62, -4.3);
    this.disc.scale.setScalar(5.7);
    this.disc.renderOrder = -5;
    this.glow = light(softGlow(), '#fff2b0', 0);
    this.glow.renderOrder = -4;
    root.add(this.disc, this.glow, theStand(), farAway(this.road));

    this.people = {};
    for (const [name, spec] of Object.entries(FOLK)) { const who = person(spec); this.people[name] = who; root.add(who.group); }
    // The postman's cap: khaki, with a red band and a dark peak.
    const R = FOLK.postman.head;
    this.people.postman.skull.add(made([
      drum(R * 1.03, R * 1.03, R * 0.34, 0, R * 0.56, -R * 0.06, '#d92a21', {}, 28), drum(R * 1.24, R * 1.02, R * 0.3, 0, R * 0.84, -R * 0.04, '#c9a464', {}, 28),
      ball(R * 1.2, 0, R * 0.95, -R * 0.04, '#c9a464', { sy: 0.28 }), { geometry: new THREE.CylinderGeometry(R * 0.95, R * 0.95, 0.018, 24, 1, false, -1.1, 2.2), matrix: place(0, R * 0.44, R * 0.36, { rx: 0.22 }), color: '#3a2a20' },
      ball(R * 0.13, 0, R * 0.66, R * 0.98, '#f7c531', { sz: 0.4 }),
    ]));

    const t = this.things = {
      sheet: writingSheet(), pencil: pencil(), letter: envelope(), posted: envelope(0.86, 0.6, true), box: postBox(), bike: bicycle(),
      telephone: telephone(), receiver: receiver(), cord: curlyCord(), mobile: mobile(), radio: radio(), television: television(),
      newspaper: newspaper(), computer: computer(), drawing: drawing(), sun: sun(),
      farReceiver: receiver(INK.telephone, 0.86), farMobile: mobile(), bigMobile: mobile(), farComputer: computer({ desk: false }), farMail: envelope(),
      tier: made([
        { geometry: new THREE.CylinderGeometry(1, 1, ROW_AT.backY, 64), matrix: place(0, ROW_AT.backY / 2, STAND.backZ, { sx: 1.45, sz: 0.3 }), color: '#f2bf9a', shade: [0.95, 1.02] },
        { geometry: new THREE.CylinderGeometry(1, 1, 0.04, 64), matrix: place(0, ROW_AT.backY - 0.015, STAND.backZ, { sx: 1.47, sz: 0.32 }), color: '#fff6e6' },
        { geometry: new THREE.CylinderGeometry(1, 1, TIER.y, 64), matrix: place(0, TIER.y / 2, TIER.z, { sx: TIER.x, sz: TIER.r }), color: '#f2bf9a', shade: [0.95, 1.02] },
        { geometry: new THREE.CylinderGeometry(1, 1, 0.04, 64), matrix: place(0, TIER.y - 0.015, TIER.z, { sx: TIER.x + 0.02, sz: TIER.r + 0.02 }), color: '#fff6e6' },
        drum(0.3, 0.3, TIER.child, 0, TIER.y + TIER.child / 2, TIER.z + 0.02, '#fff6e6', { sz: 0.85 }, 40),
      ]),
      plinth: made([drum(0.4, 0.42, 0.14, 0, 0.07, 0, '#5aa9e6', {}, 36)]),
      stool: made([drum(0.2, 0.2, 0.05, 0, 0.3, 0, '#e0904a'), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => rod([x * 0.12, 0.28, z * 0.12], [x * 0.17, 0, z * 0.17], 0.022, '#b96f30', 8)))]),
      cushionA: made([ball(0.42, 0, 0.05, 0, '#f27a9a', { sy: 0.2, sz: 0.85 })]), cushionB: made([ball(0.34, 0, 0.05, 0, '#5aa9e6', { sy: 0.22, sz: 0.85 })]),
    };
    // The round of light stands nearer than the far end of the road and is drawn over what is behind it: the letter is drawn after it, so it is seen whole all the way.
    t.posted.children.forEach((part, i) => { part.material = part.material.clone(); part.material.transparent = true; part.renderOrder = i ? 1 : 2; part.userData.castShadow = false; part.castShadow = false; });
    this.notes = ['#d6336c', '#2563c9', '#1f8f4d', '#8a4fd0', '#d9620c', '#d6336c', '#2563c9', '#1f8f4d'].map((c, i) => note(c, i % 2 === 1));
    this.streak = light(softGlow(), '#ffffff', 0.8);
    root.add(...Object.values(t), ...this.notes, this.streak);

    this.words = [];
    this.gone = false;
    loadOutlines().then((font) => {
      if (this.gone) return;
      const seen = new Map();
      this.words = this.plan.steps.map(({ word, hindi, color }) => {
        if (seen.has(word)) return seen.get(word);
        const g = new THREE.Group(), en = solidWord(font, word, color, WORD.cap), hi = hindiWord(hindi, WORD.hindi, '#33415c');
        en.position.set(WORD.x, WORD.y, WORD.z); hi.position.set(WORD.x, WORD.hindiY, WORD.z);
        g.add(en, hi); g.visible = false; g.userData = { en, hi, high: () => hi.scale.y };
        root.add(g); seen.set(word, g);
        return g;
      });
    });
    this.el.setObject3D('play', root);
  },

  remove() {
    this.gone = true;
    for (const who of Object.values(this.people)) unmake(who);
    unmakeThing(this.root);
    roundMap = null; glowMap = null;
    this.el.removeObject3D('play');
  },

  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() {
    const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
    return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
  },

  tick() {
    const number = Math.min(stepNumber(), this.plan.steps.length), step = this.plan.steps[number - 1], t = stepSeconds();
    const T = step.at[this.spoken()] ?? step.at.en;
    this.clock = number * 7.3 + t;
    for (const who of Object.values(this.people)) { rest(who); who.group.visible = false; who.group.rotation.set(0, 0, 0); }
    for (const thing of Object.values(this.things)) { thing.visible = false; }
    for (const one of this.notes) one.visible = false;
    this.streak.visible = false;
    this.glow.material.opacity = 0;
    this.disc.material.color.set('#fbfdff');
    this.things.newspaper.userData.open(1);
    this.things.newspaper.userData.edge(false);
    this.things.television.userData.show(null, 0);
    this.things.computer.userData.show({});
    this.things.farComputer.userData.show({});
    this.things.box.userData.door.rotation.y = 0;
    const g = this.people.grandma.face.glasses; g.visible = false; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0);

    this[step.act](t, T);

    this.words.forEach((w) => { w.visible = false; });
    const w = this.words[number - 1];
    if (w) {
      const from = T.word ?? 0.4, k = pop(t, from, 0.4), h = pop(t, from + 0.2, 0.35);
      w.visible = k > 0.01;
      const { en, hi } = w.userData;
      en.scale.setScalar(Math.max(0.001, k));
      en.position.y = WORD.y + (1 - clamp01(k)) * 0.1;
      hi.visible = h > 0.5;
    }
  },

  /* ---- helpers ---- */

  /** Stand somebody somewhere, alive: they breathe and blink. */
  stand(name, x, z, turn = 0, y = FLOOR) {
    const who = this.people[name];
    who.group.visible = true;
    who.group.position.set(x, y, z);
    who.group.rotation.y = turn;
    breathe(who, this.clock); blink(who, this.clock);
    pale(who, 0, PAGE);
    return who;
  },

  /** Walk somebody through places [[second, x, z], ...]; between them they stand turned `idle`. `keep` is how much of the way they turn to where they are going. */
  walk(name, t, places, idle = 0, { run = 0, keep = 1, y = () => FLOOR } = {}) {
    let i = 0;
    while (i < places.length - 2 && t >= places[i + 1][0]) i += 1;
    const [t0, x0, z0] = places[i], [t1, x1, z1] = places[Math.min(i + 1, places.length - 1)];
    const k = t1 > t0 ? clamp01((t - t0) / (t1 - t0)) : 1;
    const e = k * 0.7 + smooth(k) * 0.3;
    let gone = 0;
    for (let j = 0; j < i; j += 1) gone += Math.hypot(places[j + 1][1] - places[j][1], places[j + 1][2] - places[j][2]);
    const long = Math.hypot(x1 - x0, z1 - z0);
    gone += long * e;
    const going = long > 0.01 && t > t0 && t < t1 ? Math.min(1, (t - t0) / 0.18, (t1 - t) / 0.18) : 0;
    const x = mix(x0, x1, e), z = mix(z0, z1, e);
    const who = this.stand(name, x, z, veer(idle, Math.atan2(x1 - x0, z1 - z0), smooth(going) * keep), y(x, z));
    stride(who, gone, going, run);
    return who;
  },

  put(thing, x, y, z, size = 1, ry = 0, rx = 0, rz = 0) {
    thing.visible = size > 0.004;
    thing.position.set(x, y, z);
    thing.rotation.set(rx, ry, rz);
    thing.scale.setScalar(Math.max(0.001, size));
    return thing;
  },

  /** Nani at home, far away. */
  nani() {
    const who = this.stand('nani', FAR.x, FAR.z, FAR.turn, HILL.y);
    pale(who, 1, PAGE);
    return who;
  },

  /** A telephone receiver at somebody's ear: `i` is the hand, `long` how long the thing is. */
  toEar(who, i, thing, size, much = 1, from = null, ahead = 0.3) {
    const s = who.arms[i].s, R = who.R;
    who.group.updateWorldMatrix(true, true);
    // Its place, as the head has it: against the ear, a little forward.
    A.set(s * R * 1.16, R * 0.62, R * ahead).applyMatrix4(who.head.matrixWorld);
    if (from) A.lerpVectors(from, A, much);
    thing.visible = true;
    thing.position.copy(A);
    thing.scale.setScalar(size * who.group.scale.x);
    reachFor(who, i, A.x, A.y - 0.03, A.z, smooth(clamp01(much * 1.5)));
    return A;
  },

  /** The seven in their two rows. `up(i)` is how far each has come up; `lit(i)` is how much it is the one being named. */
  row(up, lit) {
    this.things.tier.visible = true;
    ROW.forEach((one, i) => {
      const k = up(i), l = lit(i);
      if (k <= 0.01) return;
      const thing = this.things[one.key], size = one.size * k * (1 + (GROWS[one.key] ?? 0.32) * l);
      const { x } = one, floor = one.back ? ROW_AT.backY : FLOOR, z = (one.back ? ROW_AT.backZ : ROW_AT.z) + 0.12 * l;
      this.put(thing, x, floor + one.lift * (size / one.size) + (GROWS[one.key] ? 0.03 : 0.07) * l, z, size, -x * 0.12 * (1 - l));
      if (one.key === 'telephone') {
        A.copy(this.things.telephone.userData.rest).multiplyScalar(size);
        this.put(this.things.receiver, x, thing.position.y + A.y, thing.position.z + A.z, size);
      }
      if (one.key === 'newspaper') { thing.userData.open(0.86); thing.userData.edge(true); }
      if (l > 0.02) {
        this.glow.position.set(x, floor + 0.35, z - 0.35);
        this.glow.scale.setScalar(1.35);
        this.glow.material.opacity = Math.max(this.glow.material.opacity, 0.95 * l);
      }
    });
  },

  /* ---- the steps ---- */

  /** "Hello kids! Today we will learn how we send news and talk to each other. These are the means of communication." */
  hello(t, T) {
    const back = T.means - 0.75;
    const k = this.walk('child', t, [[0, 0, -2.05], [back, 0, -2.05], [back + 0.55, 0, TIER.z + 0.04]], 0, { keep: 0, y: () => FLOOR + (TIER.y + TIER.child - FLOOR) * after(t, back + 0.1, 0.35) + hop(t, back, 0.16, 0.55) });
    const n = this.nani();
    wave(k, 0, t, during(t, 0.15, T.send - 0.2, 0.3));
    if (t < T.send) look(k, 'open', 'laugh');
    // The drawing comes out from behind her back; she holds it up and looks to Nani's house.
    const shows = after(t, T.send - 0.25, 0.45), to = during(t, T.send + 0.3, T.means - 0.7, 0.4), low = after(t, back, 0.5);
    k.group.rotation.y += 0.25 * to;
    if (shows > 0) {
      k.group.updateWorldMatrix(true, true);
      A.set(mix(0.12, mix(0.36, 0.44, low), shows), mix(0.42, mix(0.98, 0.84, low), shows), mix(-0.15, mix(0.24, 0.27, low), shows)).applyMatrix4(k.group.matrixWorld);
      this.put(this.things.drawing, A.x, A.y, A.z, mix(0.3, mix(0.92, 0.62, low), shows), k.group.rotation.y * 0.4, -0.05);
      reachFor(k, 1, A.x, A.y - mix(0.22, 0.15, low), A.z + 0.02, shows);
    }
    faceTo(k, FAR.x, HILL.y + 1, FAR.z, to * 0.45, to);
    wave(n, 0, t, during(t, T.send + 0.5, T.means + 0.2, 0.3));
    look(n, 'happy', 'laugh');
    if (t > T.means) look(k, 'happy', 'laugh');
    // The seven peep up, one after another.
    this.row((i) => pop(t, T.means + 0.1 + i * 0.13, 0.45), () => 0);
    if (t > T.means + 1.6) ROW.forEach((one, i) => { this.things[one.key].position.y += hop((t - T.means - 1.6) % 2.4, i * 0.16, 0.07, 0.36); if (i === 1) this.things.receiver.position.y += hop((t - T.means - 1.6) % 2.4, 0.16, 0.07, 0.36); });
  },

  /** "We write a letter and drop it in the post box. The postman takes it far away." */
  letter(t, T) {
    const { sheet, pencil: pen, posted: letter, box: post, bike } = this.things;
    const BOX = { x: 0.1, z: -2.2 }, SHEET = { x: -0.72, y: FLOOR + 0.55, z: -1.86 };
    const fold = T.drop - 0.78, shut = T.drop - 0.3, carry = T.drop + 0.35, drop = T.drop + 0.8, take = T.postman;
    this.put(post, BOX.x, FLOOR, BOX.z);
    const slotY = FLOOR + post.userData.slot, front = BOX.z + post.userData.r;
    // The letter is what this step teaches, so it is placed as the eye sees it: `u` across and `v` up from the
    // middle of the picture, `deep` metres away, and `tall` its share of the height of the lens (90 degrees).
    const seen = (v3, u, v, deep) => v3.set(u * deep, 1.25 + v * deep, -deep), sizeAt = (tall, deep) => (tall * 2 * deep) / 0.6;

    // The child: beside the big sheet, holds the letter up, runs to the box; then she waves the postman off.
    const c = this.walk('child', t, [[0, -1.36, -1.95], [carry, -1.36, -1.95], [carry + 0.45, -0.44, -1.93], [take + 9, -0.44, -1.93]], 0.25, { keep: 0.75, run: 0.5 });

    // Writing: the pencil goes over the sheet, and the flower and the lines are there behind it.
    const k = mix(0.3, 1, clamp01(t / (fold - 0.1)));
    if (t < shut) {
      const f = clamp01((t - fold) / 0.45);
      sheet.userData.write(k); sheet.userData.fold(f);
      this.put(sheet, SHEET.x, SHEET.y, SHEET.z, 1, 0.08, -0.1);
      const writes = 1 - after(t, fold - 0.12, 0.2);
      if (writes > 0.02) {
        sheet.userData.point(k, A); sheet.updateWorldMatrix(true, false); A.applyMatrix4(sheet.matrixWorld);
        this.put(pen, A.x, A.y, A.z + 0.02, 1, 0, 0.35, 0.95);
        c.body.rotation.z -= 0.16; c.group.position.x += 0.04;
        B.copy(A).add(C.set(-0.27, 0.17, 0.08));
        reachFor(c, 1, B.x, B.y, B.z);
      } else reachFor(c, 1, SHEET.x - 0.3, SHEET.y, SHEET.z + 0.05);
      faceTo(c, SHEET.x, SHEET.y + 0.2, SHEET.z + 0.4, 0.5, 1);
    } else if (t < take + 0.05) {
      // The envelope, stamp and flower on it: held up big for all to see; then up to the slot, and in.
      const up = smooth((t - shut) / 0.3), m = smooth((t - carry) / 0.45), inn = smooth((t - drop) / 0.42);
      seen(B, -0.35, -0.02, 1.78);
      A.set(SHEET.x, SHEET.y, SHEET.z).lerp(B, up);
      const size = mix(mix(0.86, sizeAt(0.178, 1.78), up), 0.5, smooth(m * 1.15 - 0.15)) * mix(1, 0.88, inn);
      const x = mix(A.x, BOX.x, smooth(m * 1.2)), y = mix(A.y, slotY, m) - 0.05 * Math.sin(m * Math.PI), z = mix(A.z, front + 0.27, m) - 0.42 * inn;
      if (inn < 0.99) {
        this.put(letter, x, y, z, size, 0, -0.06 - 0.99 * smooth((t - drop + 0.3) / 0.3), 0.05 * Math.sin((t - shut) * 7) * (1 - m));
        reachFor(c, 1, x - size * 0.42, y - 0.02, Math.max(z, front + 0.04) + 0.03);
        c.group.position.y += 0.1 * m + hop(t, shut + 0.1, 0.07, 0.4); c.body.rotation.z -= 0.12 * m; faceTo(c, x, y, z + 0.4, 0.4 * Math.max(m, 0.4), 1);
      }
      if (m < 0.1 || inn > 0.7) look(c, m < 0.1 ? 'open' : 'happy', 'laugh');
    }
    if (t > drop + 0.4) { post.position.y += hop(t, drop + 0.4, 0.05, 0.25); }

    // The postman: down the road, stops at the box, takes the letter out of its little door, turns, and rides away up the road with the letter held up beside him.
    const p = this.people.postman, L = this.long;
    const comes = take - 0.95, leaves = take + 1.25, there = 7.5;
    const inWay = 1 - smooth((t - comes) / 0.95), outWay = clamp01((t - leaves) / (there - leaves));
    const s = t < leaves ? inWay * 2.3 : (0.75 * outWay + 0.25 * smooth(outWay)) * L * RIDE;
    const has = after(t, there, 0.45);
    if (t > comes) {
      const u = Math.min(1, s / L), turned = smooth((t - leaves + 0.6) / 0.6);
      this.road.getPointAt(u, A); this.road.getTangentAt(u, D);
      const heading = Math.atan2(D.x, D.z), facing = veer(heading + Math.PI, heading, turned), far = -A.z;
      const grow = 0.92 * pop(t, comes, 0.3);
      for (const thing of [bike, p.group]) { thing.visible = true; thing.position.copy(A); thing.rotation.set(0, facing, 0); thing.scale.setScalar(grow); }
      bike.userData.wheels.forEach((w) => { w.rotation.x = (t < leaves ? -s : s) / (BIKE.wheel * 0.92); });
      const pedal = (t < leaves ? -s : s) * 2.6;
      bike.userData.cranks.rotation.x = pedal;
      breathe(p, this.clock); blink(p, this.clock);
      pale(p, 0.8 * smooth(outWay * 1.3), PAGE);
      const seat = 0.77, back = -0.2;
      p.hips.position.set(0, seat, back);
      p.body.rotation.x = 0.16;
      for (const i of [0, 1]) {
        const a = pedal + (i ? Math.PI : 0);
        footTo(p, i, BIKE.crank + Math.cos(a) * BIKE.arm - seat - 0.0, Math.sin(a) * BIKE.arm - back - 0.02);
      }
      p.group.updateWorldMatrix(true, true);
      const bar = (i) => { A.set(i ? 0.25 : -0.25, BIKE.bar[0] + 0.03, BIKE.bar[1] - 0.08).applyMatrix4(p.group.matrixWorld); reachFor(p, i, A.x, A.y, A.z); };
      bar(0); bar(1);
      look(p, 'open', t > take - 0.2 && t < leaves + 0.6 ? 'laugh' : 'smile');
      // Out of the little door, up into his hand; and it stays as big to the eye all the way he goes.
      const open = during(t, take - 0.15, take + 0.75, 0.2);
      post.userData.door.rotation.y = -1.9 * open;
      if (t > take) {
        const up = smooth((t - take) / 0.5), away = smooth(outWay * 2.2);
        const deep = mix(1.95, far - 0.1, away), tall = mix(0.155, 0.135, outWay);
        seen(C, mix(0.47, 0.5, away), mix(-0.03, 0.13, away) + 0.012 * Math.sin(t * 5) * away, deep);
        A.set(BOX.x, FLOOR + 0.36, front + 0.02).lerp(C, up);
        const size = mix(0.42, sizeAt(tall, deep), up);
        this.put(letter, A.x, A.y, A.z, size, 0, -0.03, 0.05 * Math.sin(t * 5) * up);
        reachFor(p, 1, A.x + size * 0.4, A.y - size * 0.1, A.z - 0.03, during(t, take - 0.1, there + 0.45, 0.25));
      }
      p.head.rotation.y += (turned < 0.5 ? 0.75 : -0.7) * (1 - outWay);
      wave(p, 0, t, after(t, there + 0.45, 0.3));
    }
    if (t > take + 0.7) { wave(c, 0, t, after(t, take + 1.25, 0.3)); faceTo(c, 2, 1.2, -2.6, 0.45, 1); look(c, 'open', 'laugh'); }

    // Nani hears the bell and comes out to the side of the road; there the letter is put in her hands, and she holds it up beside her.
    const go = leaves + 0.5, way = clamp01((t - go) / (there - 0.1 - go));
    const n = this.walk('nani', t, [[0, FAR.x, FAR.z], [go, FAR.x, FAR.z], [there - 0.1, MEET.x, MEET.z]], mix(FAR.turn, MEET.turn, smooth(way)), { keep: 0.8, y: () => mix(HILL.y, MEET.y, way) });
    pale(n, mix(1, 0.55, way), PAGE);
    wave(n, 0, t, during(t, leaves + 0.4, there - 0.2, 0.3));
    look(n, t > leaves + 0.4 ? 'happy' : 'open', t > leaves + 0.4 ? 'laugh' : 'smile');
    if (has > 0) {
      const deep = -MEET.z - 0.22;
      A.copy(letter.position); seen(B, 0.48, 0.06, deep);
      A.lerp(B, has);
      const size = mix(letter.scale.x, sizeAt(0.13, deep), has);
      this.put(letter, A.x, A.y + hop(t, there, 0.2, 0.45), A.z, size, 0, -0.03, 0.04 * Math.sin(t * 4));
      reachFor(n, 0, A.x + size * 0.41, A.y - 0.05, A.z + 0.03, has); reachFor(n, 1, A.x + size * 0.43, A.y - 0.3, A.z + 0.03, has);
    }
  },

  /** "On the telephone we can talk to someone far away. Hello, Nani!" */
  telephone(t, T) {
    const { telephone: phone, receiver: held, cord, farReceiver } = this.things;
    const at = { x: -0.5, z: -2.2, size: 1.16, turn: 0.12 };
    // It rings: a small shake, until she lifts it.
    const ring = during(t, 0, T.lift, 0.1) * Math.sin(t * 46);
    this.put(phone, at.x, FLOOR + 0.02, at.z, at.size, at.turn, 0, 0.012 * ring);
    phone.updateWorldMatrix(true, true);
    const c = this.stand('child', 0.68, -1.98, 0.12);
    const n = this.nani();
    const up = smooth((t - T.lift) / 0.65);
    B.copy(phone.userData.rest).applyMatrix4(phone.matrixWorld);
    const from = B.clone();
    if (up <= 0) { this.put(held, from.x, from.y + 0.012 * Math.abs(ring), from.z, at.size, at.turn, 0, 0.03 * ring); reachFor(c, 0, from.x + 0.35, from.y, from.z + 0.1, after(t, T.lift - 0.35, 0.35)); } else {
      this.toEar(c, 0, held, mix(at.size, 0.56, up), up, from);
      held.position.y += 0.18 * Math.sin(up * Math.PI);
      held.rotation.set(0.0, mix(at.turn, 0.35, up), mix(0, Math.PI / 2 + 0.12, up));
    }
    // The cord: from the phone's side to the low end of what she holds.
    held.updateWorldMatrix(true, false);
    A.set(-0.33, -0.1, 0).applyMatrix4(held.matrixWorld);
    C.set(0.5, 0.2, 0.22).applyMatrix4(phone.matrixWorld);
    if (up > 0.02) { cord.visible = true; cord.position.set(0, 0, 0); cord.scale.setScalar(1); cord.userData.lay(C, A, 0.12); }

    // Far away: Nani picks hers up. They talk by turns; at "Hello, Nani!" they wave to each other and laugh.
    const lifts = smooth((t - T.far) / 0.5);
    farReceiver.rotation.set(0, FAR.turn, Math.PI / 2 * lifts);
    n.group.updateWorldMatrix(true, true); D.set(-0.45, 0.75, 0.3).applyMatrix4(n.group.matrixWorld);
    const start = D.clone();
    if (t > T.far - 0.4) this.toEar(n, 0, farReceiver, 0.62, lifts, start);
    farReceiver.rotation.set(0, FAR.turn, -Math.PI / 2 * lifts + 0.1);
    const hi = T.hello, greets = during(t, hi - 0.1, hi + 2.1, 0.25), answers = during(t, hi + 0.45, hi + 2.7, 0.25);
    wave(c, 1, t, greets); wave(n, 1, t, answers);
    const turn = Math.floor((t - hi - 2.2) / 1.1) % 2;
    if (t > T.talk && t < T.far + 0.2) chat(c, t);
    if (t > hi - 0.1 && t < hi + 0.9) chat(c, t, 'open'); else if (t > hi + 0.9) { if (t > hi + 2.2 && turn === 0) chat(c, t); else look(c, 'happy', 'laugh'); }
    if (t > hi + 0.45) { if (t > hi + 2.2 && turn === 1) chat(n, t); else look(n, 'happy', 'laugh'); }
    faceTo(c, FAR.x, HILL.y + 1, FAR.z, 0.38 * after(t, T.talk - 0.2, 0.5), after(t, T.talk - 0.2, 0.4));
    c.hips.position.y += 0.03 * Math.abs(Math.sin(t * 6)) * greets;
  },

  /** "A mobile phone goes everywhere with us. We can talk while we walk." */
  mobile(t, T) {
    const { mobile: phone, farMobile, bigMobile } = this.things;
    const w = T.walk, g = T.every;
    const places = [[0, 0.0, -1.82], [g, 0.0, -1.82], [Math.min(g + 1.15, w - 0.1), -1.25, -1.98], [w, -1.25, -1.98], [w + 2.7, 1.1, -1.98], [w + 2.95, 1.1, -1.98], [w + 4.0, 0.36, -1.86]];
    // At the end she stands turned a little to Nani, so the phone at her ear is seen from its back and not from its edge.
    const c = this.walk('child', t, places, 0.6 * after(t, w + 3.7, 0.5), { keep: 0.5 });
    // Out of her pocket, and held up big; carried high to the end of the stand; then to her ear.
    const out = smooth((t - 0.15) / 0.5), small = after(t, g - 0.15, 0.5), ear = after(t, w - 0.35, 0.4);
    c.group.updateWorldMatrix(true, true);
    const f = c.group.rotation.y;
    A.set(0.14, 0.38, 0.2).applyMatrix4(c.group.matrixWorld);           // the pocket
    B.copy(c.group.position).add(C.set(0.52, 0.9, 0.3));                 // held up beside her face
    C.set(-0.3, 1.0, 0.24).applyMatrix4(c.group.matrixWorld);           // carried
    const at = A.clone().lerp(B, out).lerp(D.copy(c.group.position).add(C.set(0.42, 1.0, 0.2)), small);
    const size = mix(mix(0.16, 0.84, out), 0.56, small);
    if (ear < 1) {
      this.put(phone, at.x, at.y, at.z, mix(size, 0.4, ear), 0, 0, -0.08 + 0.05 * Math.sin(t * 5) * (1 - small));
      reachFor(c, 1, at.x - 0.05, at.y - size * 0.4, at.z - 0.04, Math.max(out, 0.01) * (1 - ear));
    }
    if (ear > 0) {
      this.toEar(c, 0, phone, mix(size, 0.44, ear), ear, at, 0.02);
      phone.rotation.set(0, veer(0, f + c.head.rotation.y + 1.35, ear), 0);
      phone.rotateZ(-0.35 * ear);
      chat(c, t);
      if (Math.floor((t - w) / 1.2) % 3 === 1) look(c, 'happy', 'laugh');
      c.head.rotation.y -= 0.3 * Math.sin(f);
    } else look(c, 'open', 'laugh');

    // As she walks away from it, the same phone stands up behind her, as tall as a door, its screen to the class.
    const tall = 1.64 * pop(t, w + 1.05, 0.5);
    this.put(bigMobile, -1.06, FLOOR + 0.02 + tall / 2, -2.2, tall, 0.12);

    // Nani, far away, talks on hers.
    const n = this.nani(), up = smooth((t - w + 0.2) / 0.45);
    n.group.updateWorldMatrix(true, true); D.set(-0.3, 0.8, 0.3).applyMatrix4(n.group.matrixWorld);
    if (t > w - 0.6) { this.toEar(n, 0, farMobile, 0.46, up, D.clone()); farMobile.rotation.set(0, FAR.turn + 0.3, 0.12); }
    if (t > w + 0.3) { if (Math.floor((t - w) / 1.2) % 3 === 1) chat(n, t); else look(n, 'happy', 'smile'); }
  },

  /** "Grandma turns on the radio. We listen to songs and news on the radio." */
  radio(t, T) {
    const r = this.things.radio, on = after(t, T.on + 0.1, 0.25), news = during(t, T.news - 0.1, 7.3, 0.25);
    const song = after(t, T.songs - 0.25, 0.25) * (1 - news), beat = Math.abs(Math.sin(t * 5.2));
    const at = { x: 0.08, z: -2.25, size: 1.12 };
    this.put(r, at.x, FLOOR + 0.05 * beat * song, at.z, at.size, 0, 0, 0.018 * Math.sin(t * 5.2) * song);
    const { speaker, turner, needle } = r.userData;
    turner.rotation.z = -1.5 * smooth((t - T.on) / 0.6);
    needle.position.x = -0.55 + 0.36 * smooth((t - T.on - 0.1) / 0.7);
    speaker.scale.setScalar(1 + 0.07 * on * Math.max(song * beat, news * Math.abs(Math.sin(t * 11)) * 0.8));
    r.updateWorldMatrix(true, true);

    const g = this.stand('grandma', -1.12, -2.12, 0.3), c = this.stand('child', 1.3, -1.95, -0.2);
    // Grandma's hand on the knob.
    const turns = during(t, T.on - 0.55, T.on + 0.95, 0.35);
    turner.getWorldPosition(A);
    g.body.rotation.z -= 0.1 * turns; g.body.rotation.x += 0.1 * turns;
    reachFor(g, 1, A.x - 0.04, A.y + 0.02, A.z + 0.1, turns);
    if (turns > 0.4) faceTo(g, A.x, A.y + 0.3, A.z + 0.3, 0.5, 1);
    // Songs: the child dances, Grandma claps in time.
    if (song > 0.02) {
      const s = Math.sin(t * 5.2);
      c.hips.position.y += 0.1 * beat * song; c.hips.rotation.z += 0.14 * s * song; c.group.rotation.y += 0.4 * Math.sin(t * 2.6) * song;
      cheer(c, t * 1.4, song); c.head.rotation.z -= 0.16 * s * song;
      c.legs[0].rotation.x -= 0.5 * Math.max(0, s) * song; c.legs[1].rotation.x -= 0.5 * Math.max(0, -s) * song;
      if (turns < 0.05) clap(g, t, song, 1.655);
      g.body.rotation.z += 0.07 * s * song; g.head.rotation.z -= 0.08 * s * song;
      if (song > 0.5) { look(c, 'happy', 'laugh'); look(g, 'happy', 'laugh'); }
    }
    // News: the notes are gone; both lean in, a hand behind the ear.
    if (news > 0.02) {
      g.group.rotation.y += 0.2 * news; c.group.rotation.y -= 0.2 * news;
      g.body.rotation.z -= 0.2 * news; c.body.rotation.z += 0.14 * news;
      listen(g, 0, news); listen(c, 1, news);
      faceTo(g, at.x, 1.0, -1.3, 0.35, news); faceTo(c, at.x, 0.9, -1.3, 0.35, news);
      if (news > 0.5) { blink(g, this.clock); blink(c, this.clock); }
      g.head.rotation.x += 0.05 * Math.sin(t * 3.4) * news;
    }
    // The notes float out of the speaker and away to both sides.
    this.notes.forEach((one, i) => {
      const life = 2.0, a = t - (T.songs - 0.25) - i * 0.25;
      if (a < 0) return;
      const k = (a % life) / life, born = t - k * life;
      if (born > T.news - 0.3 && born < 7.2) return;
      const s = i % 2 ? 1 : -1, high = Math.sin(k * Math.PI);
      const size = Math.min(1, k * 5) * Math.min(1, (1 - k) * 4) * 0.95 * song;
      this.put(one, at.x + 0.42 + (s > 0 ? 0.04 * k : -1.0 * k) + 0.05 * Math.sin(k * 9 + i), FLOOR + 0.75 + 0.72 * k, at.z + 0.3 + 0.1 * high, size, 0, 0, 0.3 * Math.sin(t * 3 + i));
    });
  },

  /** "On the television we can see and hear news, stories and cartoons." */
  television(t, T) {
    const tv = this.things.television;
    this.put(tv, 0, FLOOR, -2.42, 1.08);
    const on = T.on;
    let kind = null, since = 0;
    for (const [key, name] of [['news', 'news'], ['stories', 'story'], ['cartoons', 'cartoon']]) if (t >= T[key] - 0.1) { kind = name; since = t - T[key] + 0.1; }
    tv.userData.show(kind ?? (t > on ? 'news' : null), kind ? since : 0);
    this.put(this.things.cushionA, -1.3, FLOOR, -1.98, 0.92); this.put(this.things.cushionB, 1.24, FLOOR, -1.92, 0.95);
    const g = this.stand('grandma', -1.3, -2.02, 0.55, FLOOR + 0.07), c = this.stand('child', 1.24, -1.96, -0.55, FLOOR + 0.07);
    sit(g); sit(c);
    for (const who of [g, c]) { armTo(who, 0, -0.12, 0.1, who.front + 0.12); armTo(who, 1, 0.12, 0.1, who.front + 0.12); }
    faceTo(g, 0, FLOOR + 0.75, -1.9, 0.35, 1); faceTo(c, 0, FLOOR + 0.75, -1.9, 0.35, 1);
    if (kind === 'story') { look(c, 'open', 'oh'); c.body.rotation.x += 0.12; armTo(c, 0, -0.1, 0.34, 0.2, after(since, 0.1)); armTo(c, 1, 0.1, 0.34, 0.2, after(since, 0.1)); g.head.rotation.z += 0.1 * after(since, 0.1); }
    if (kind === 'cartoon') {
      const k = after(since, 0.15, 0.3), b = Math.abs(Math.sin(t * 7));
      look(c, 'happy', 'laugh'); look(g, 'happy', 'laugh');
      c.body.rotation.x -= (0.08 + 0.07 * b) * k; c.hips.position.y += 0.03 * b * k; g.body.position.y += 0.012 * b * k; g.body.rotation.x -= 0.05 * b * k;
      const beat = Math.floor(since / 1.8) % 2;
      if (beat === 0) { armTo(c, 0, -0.62, 0.42, 0.28, k); clap(g, t, k, 2.2); } else { clap(c, t, k, 2.6); }
    }
  },

  /** "Every morning, Grandma reads the news in the newspaper." */
  newspaper(t, T) {
    const { newspaper: paper, sun: morning, stool } = this.things;
    // The sun comes up in the corner, and the round of light turns to morning.
    const up = smooth((t - T.sun + 0.1) / 1.3);
    this.put(morning, -3.03, mix(1.1, 2.72, up) + 0.03 * Math.sin(t * 1.5) * up, -3.9, 0.95 * smooth(up * 2.2) * (1 + 0.02 * Math.sin(t * 3)));
    morning.userData.ring.rotation.z = t * 0.25;
    this.disc.material.color.set('#fbfdff').lerp(D_WARM, up);

    const g = this.stand('grandma', -0.12, -2.24, 0, FLOOR + 0.14);
    this.put(this.things.plinth, -0.12, FLOOR, -2.3);
    const G = { x: -0.12, z: -1.84, y: FLOOR + 0.5 };
    // She stretches to the morning, puts on her glasses, and opens the paper wide.
    const open = smooth((t - T.paper + 0.35) / 0.6), glasses = g.face.glasses, down = smooth((t - T.glasses) / 0.4);
    glasses.visible = true;
    glasses.position.set(0, (1 - down) * g.R * 0.62, -(1 - down) * g.R * 0.1);
    glasses.rotation.x = -(1 - down) * 0.42;
    paper.userData.open(open);
    const turn = Math.sin(t * 1.3) * 0.012 * open;
    this.put(paper, G.x - paper.userData.W * 0.5 * (1 - open), G.y + 0.012 * Math.sin(t * 1.7), G.z, 1.0, 0, -0.06, turn);
    // Her hands hold it by its top edge: its sides are further off than her arms are long.
    reachFor(g, 0, G.x - mix(0.34, 0.46, open), G.y + 0.51, G.z - 0.07);
    const puts = during(t, T.glasses - 0.25, T.glasses + 0.55, 0.22);
    reachFor(g, 1, G.x + mix(0.34, 0.26, open), G.y + 0.51, G.z - 0.05, 1 - puts);
    if (puts > 0) armTo(g, 1, g.R * 0.86, g.torso + g.R * 1.0 + (1 - down) * g.R * 0.5, g.R * 0.92, puts);
    // Reading: her eyes go along the lines, and she nods at what she finds.
    const reads = after(t, T.paper + 0.2, 0.3);
    g.head.rotation.x += 0.16 * reads + 0.03 * Math.sin(t * 2.1) * reads;
    if (reads > 0.5) { const e = (t * 0.55) % 1; g.face.open.userData.middles.position.set((e * 2 - 1) * g.face.open.userData.reach, -g.face.open.userData.reach * 0.7, 0); chat(g, t * 0.75); } else look(g, up > 0.3 && down < 0.1 ? 'happy' : 'open', 'smile');

    // The child climbs up on her stool behind, and peeps over the top.
    const climb = smooth((t - T.paper - 0.55) / 0.5);
    this.put(stool, 0.5, FLOOR, -2.18, 1);
    stool.scale.y = 1.4;
    const c = this.stand('child', 0.5, -2.18, -0.05, FLOOR + mix(-0.02, 0.455, climb) + hop(t, T.paper + 0.55, 0.12, 0.5));
    c.group.visible = climb > 0.0;
    if (climb <= 0) { c.group.visible = true; c.group.position.x = 0.98; stool.position.x = 0.5; c.group.position.y = FLOOR; c.group.position.z = -2.05; } else c.group.position.x = mix(0.98, 0.5, climb);
    for (const i of [0, 1]) reachFor(c, i, 0.5 + (i ? 0.17 : -0.17), G.y + 0.49, G.z + 0.03, climb);
    if (climb > 0.6) { c.head.rotation.x += 0.2; c.head.rotation.z += 0.1; look(c, (t % 3) < 1.5 ? 'open' : 'happy', 'laugh'); c.face.open.userData.middles.position.y = -c.face.open.userData.reach * 0.8; } else faceTo(c, -3.4, 2.4, -2.6, 0.5, up);
  },

  /** "On a computer we can write an email and send it. It reaches in a second!" */
  computer(t, T) {
    const { computer: pc, letter: mail, farComputer, farMail } = this.things;
    const at = { x: 0.3, z: -2.2, size: 1.06 };
    this.put(pc, at.x, FLOOR, at.z, at.size, -0.04);
    const write = clamp01((t - T.write + 0.7) / Math.max(0.6, T.send - T.write + 0.3)), sent = t >= T.send;
    pc.userData.show({ write: 0.25 + 0.75 * write, gone: sent, pop: 1 });
    pc.updateWorldMatrix(true, true);
    const c = this.stand('child', -0.88, -1.98, 0.5), n = this.nani();
    // Typing; then one finger, high, and down on the key.
    const press = during(t, T.send - 0.35, T.send + 0.2, 0.15), typing = 1 - after(t, T.send + 0.15, 0.3);
    A.copy(pc.userData.keysAt).applyMatrix4(pc.matrixWorld);
    if (typing > 0) for (const i of [0, 1]) reachFor(c, i, A.x - 0.26 + (i ? 0.22 : -0.08) + 0.03 * Math.sin(t * 7 + i * 2), A.y + 0.07 + 0.05 * Math.max(0, Math.sin(t * 15 + i * Math.PI)) * (1 - press) + (i ? 0.2 * Math.sin(press * Math.PI) * press : 0), A.z + 0.04, typing);
    c.body.rotation.x += 0.14 * typing;
    faceTo(c, at.x, FLOOR + 0.95, -1.7, 0.35, 1);
    c.head.rotation.y -= 0.1;

    // The letter comes out of the screen; and at "in a second" it is there.
    pc.userData.screenAt && B.copy(pc.userData.screenAt).applyMatrix4(pc.matrixWorld);
    const farAt = C.set(4.28, HILL.y - 0.16, -6.05).clone();
    this.put(farComputer, farAt.x, farAt.y, farAt.z, 0.92, FAR.turn);
    farComputer.updateWorldMatrix(true, true);
    const far = farComputer.userData.screenAt.clone().applyMatrix4(farComputer.matrixWorld);
    const go = T.reach - 0.12, fly = clamp01((t - go) / 0.34), lands = go + 0.34;
    if (sent && fly < 1) {
      const out = pop(t, T.send, 0.45), k = fly * fly;
      const x0 = B.x + 0.12, y0 = B.y + 0.06 + 0.04 * Math.sin(t * 5), z0 = B.z + 0.32 * out;
      // It goes as the eye sees it: across the picture first, still near, and then away and small.
      const on = (q, v) => { const deep = mix(-z0, -far.z, smooth((q - 0.5) / 0.5)), a = smooth(q * 1.15); return v.set(mix(x0 / -z0, far.x / -far.z, a) * deep, 1.25 + (mix((y0 - 1.25) / -z0, (far.y - 1.25) / -far.z, a) + 0.1 * Math.sin(q * Math.PI)) * deep, -deep); };
      on(k, A);
      this.put(mail, A.x, A.y, A.z, mix(0.98, 0.9, out) * mix(1, 0.85, k), 0, 0, 0.05 * Math.sin(t * 7) - 0.25 * Math.min(1, fly * 4));
      if (fly > 0) { const l = Math.max(0, k - 0.22); this.streak.visible = true; on(l, this.streak.position); this.streak.scale.set(1.3, 0.3, 1); this.streak.material.opacity = 0.85; }
    }
    const here = t >= lands;
    // On her own screen the letter is seen again, small and on its way: it is sent.
    if (here) pc.userData.show({ gone: true, sent: pop(t, lands, 0.4) });
    farComputer.userData.show({ gone: !here, pop: here ? pop(t, lands, 0.4) : 0 });
    if (here) {
      const k = pop(t, lands, 0.45);
      this.put(farMail, far.x - 0.05, far.y + 0.05 + 0.05 * Math.abs(Math.sin((t - lands) * 5)), far.z + 0.12, 1.25 * k, FAR.turn);
      this.glow.position.set(far.x - 0.1, far.y, far.z - 0.3); this.glow.scale.setScalar(2.4); this.glow.material.opacity = 0.9 * during(t, lands, lands + 1.6, 0.3);
      clap(n, t, after(t, lands + 0.1, 0.25), 2.4); look(n, 'happy', 'laugh'); n.hips.position.y += 0.06 * Math.abs(Math.sin(t * 6));
      cheer(c, t, during(t, lands + 0.1, lands + 2.2, 0.3)); look(c, 'happy', 'laugh'); c.group.position.y += hop(t, lands + 0.1, 0.14, 0.45) + hop(t, lands + 0.65, 0.1, 0.4);
      wave(c, 1, t, after(t, lands + 2.2, 0.3));
    } else { faceTo(n, far.x, far.y, far.z + 1, 0.4, 1); if (sent) look(c, 'open', 'laugh'); }
  },

  /** "And the easiest way of all: we talk to each other, face to face!" */
  talk(t, T) {
    const f = T.face, pic = this.things.drawing;
    const hug = during(t, f + 1.45, f + 2.75, 0.35), give = after(t, f + 3.05, 0.55);
    // Nani herself, down the road and onto the stand; the child runs to her.
    const n = this.walk('nani', t, [[0, 3.1, -3.15], [f - 1.0, 0.7, -2.05]], -0.62, { keep: 0.85, y: (x) => FLOOR + Math.max(0, (x - 1.75) * 0.13) });
    const c = this.walk('child', t, [[0, -0.72, -1.95], [f - 0.95, -0.72, -1.95], [f - 0.05, -0.02, -1.95], [f + 1.3, -0.02, -1.95], [f + 1.6, 0.06, -1.86], [f + 2.5, 0.06, -1.86], [f + 2.85, -0.02, -1.93]], 0.5, { run: 1, keep: 0.75 });
    const g = this.walk('grandma', t, [[0, -1.75, -2.35], [f + 1.2, -1.75, -2.35], [f + 2.5, -0.82, -2.2]], 0.42, { keep: 0.8 });
    g.group.visible = true;
    g.group.position.x = Math.max(-1.62, g.group.position.x);
    if (t < f - 1.0) { wave(n, 0, t, during(t, 0.3, f - 1.1, 0.3)); look(n, 'happy', 'laugh'); }
    if (t < f - 0.9) { cheer(c, t, during(t, 0.7, f - 0.95, 0.3)); look(c, 'open', 'laugh'); }
    // Face to face: near, eyes on each other, one talks and the other nods, by turns.
    const near = after(t, f - 0.2, 0.3);
    n.body.rotation.x += 0.16 * near; n.head.rotation.x += 0.14 * near;
    faceTo(c, 0.62, FLOOR + 1.2, -1.75, 0.22 * near, near); faceTo(n, 0, FLOOR + 0.9, -1.7, 0.3 * near, near);
    if (near > 0.5) {
      const mine = Math.floor((t - f) / 0.75) % 2 === 0;
      if (mine) { chat(c, t); look(n, 'happy', 'smile'); } else { chat(n, t); look(c, 'happy', 'smile'); }
      const s = Math.sin(t * 5), k = near * (1 - hug) * (1 - after(t, f + 2.7, 0.3));
      armTo(c, 1, 0.24, 0.34 + 0.05 * s, 0.26, mine ? k : k * 0.6); armTo(n, 0, -0.26, 0.24 - 0.04 * s, 0.34, mine ? k * 0.6 : k);
    }
    if (hug > 0.02) {
      n.body.rotation.x += 0.12 * hug;
      const p = c.group.position;
      reachFor(n, 0, p.x - 0.14, FLOOR + 0.56, p.z + 0.12, hug); reachFor(n, 1, p.x + 0.16, FLOOR + 0.52, p.z + 0.16, hug);
      reachFor(c, 1, 0.66, FLOOR + 0.78, -1.86, hug); reachFor(c, 0, 0.44, FLOOR + 0.66, -1.8, hug);
      look(c, 'happy', 'laugh'); look(n, 'happy', 'laugh');
    }
    // The drawing itself, from the child's hand to Nani's.
    const shows = after(t, f + 2.7, 0.35);
    if (shows > 0) {
      const p = c.group.position;
      A.set(p.x + 0.12, FLOOR + 0.62, -1.62); B.set(0.6, FLOOR + 0.62, -1.68);
      A.lerp(B, give);
      this.put(pic, A.x, A.y, A.z, 0.86 * pop(t, f + 2.7, 0.35), 0, -0.04, 0.04 * Math.sin(t * 2));
      reachFor(c, 1, A.x - 0.05, A.y - 0.24, A.z, shows * (1 - after(t, f + 3.8, 0.3)));
      reachFor(n, 1, A.x + 0.23, A.y - 0.06, A.z, give); reachFor(n, 0, A.x - 0.2, A.y - 0.12, A.z, give);
      if (t > f + 3.6) { look(n, 'happy', 'laugh'); look(c, 'happy', 'laugh'); clap(c, t, after(t, f + 4.0, 0.3)); look(g, 'happy', 'laugh'); clap(g, t, after(t, f + 4.0, 0.3), 2.0); }
    }
    faceTo(g, 0.4, FLOOR + 1.1, -1.7, 0.35, 1);
    if (hug > 0.5) look(g, 'happy', 'smile');
  },

  /** "Letter, telephone, mobile, radio, television, newspaper and computer. These are the means of communication!" */
  bye(t, T) {
    const all = [['grandma', -1.0, 0.08], ['child', 0, 0], ['nani', 1.0, -0.08]].map(([name, x, turn]) => this.stand(name, x, TIER.z + 0.04, turn, TIER.y + (name === 'child' ? TIER.child : 0)));
    let now = -1;
    T.names.forEach((from, i) => { if (t >= from - 0.12) now = i; });
    const lit = (i) => { const from = T.names[i] - 0.12, to = Math.min(T.names[i + 1] ?? T.means, from + 1.3); return after(t, from, 0.16) * (1 - after(t, to - 0.08, 0.2)); };
    this.row(() => 1, lit);
    if (t > T.means + 1.9) ROW.forEach((one, i) => { const h = hop((t - T.means - 1.9) % 2.4, i * 0.16, 0.07, 0.36); this.things[one.key].position.y += h; if (i === 1) this.things.receiver.position.y += h; });
    this.things.television.userData.show('cartoon', t);
    const bye = after(t, T.means - 0.1, 0.35);
    all.forEach((who, j) => {
      if (now >= 0 && bye < 1) { const { x } = ROW[now]; faceTo(who, x * 1.6, 0.9, -1.0, 0.45 * (1 - bye), 1 - bye); }
      wave(who, j === 2 ? 1 : j === 0 ? 0 : 1, t + j * 0.3, bye);
      if (bye > 0.5) look(who, (t + j) % 2.6 < 1.3 ? 'happy' : 'open', 'laugh');
      who.hips.position.y += 0.03 * Math.abs(Math.sin(t * 5 + j)) * bye;
    });
  },
});

const D_WARM = new THREE.Color('#fff0b8');
