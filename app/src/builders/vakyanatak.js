/**
 * Simple sentences as a page to read, with a small living picture under it
 * (tools/build/sentences.js).
 *
 *   vakyanatak   the stand and the pale round behind it, the sentence written
 *                on word tiles over the stand, and the play that shows what
 *                the sentence says
 *
 * The WRITTEN SENTENCE is what is taught, so it is the first thing on the
 * page: solid letters, each word on a tile of its own, always in one place,
 * a capital at the start and a round full stop at the end (both in red).
 * Every reading of it is a "pass": in the first the tiles hop in, each as its
 * word is spoken; in the others each lights and lifts in turn, as a finger
 * moves under the words. The picture acts the sentence on every pass.
 *
 * The acts, in step order:
 *
 *   hello   two children wave; three loose tiles float in mixed up, then snap
 *           into one line, and the cat walks in and sits
 *   cat     the cat walks in and SITS
 *   rules   the T comes down off its tile, big and gold, and stands beside a
 *           small t; then the full stop grows, turns gold and bounces
 *   bird    the girl shades her eyes; a bird lands; she points at it
 *   boy     he RUNS across
 *   sun     the sun rises and glows; the girl fans herself
 *   ball    two children throw and catch a ball
 *   camel   a kind camel WALKS across
 *   list    all six sentences; every capital lights together, then every full
 *           stop bounces; everyone waves
 *
 * The people and the animals are one set of soft toys, made here of simple
 * shapes. Everybody faces +z before being turned.
 *
 * The words are timed for the language being spoken: each clip says the
 * English sentence first, and each says it at its own pace. Everything runs on
 * the step's own clock (lesson-seconds.js), so every headset shows the same
 * moment and Pause holds it.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.3) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** One hump: 0 at both ends of a stretch, 1 in its middle. */
const bell = (t, from, to) => (t <= from || t >= to ? 0 : Math.sin((Math.PI * (t - from)) / (to - from)));
/** Something that pops: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.3) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.28 * Math.sin(Math.PI * u)); };
/** A value that goes through `keys` ([second, value] pairs), eased from one to the next. */
function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i += 1) {
    if (t < keys[i][0]) return mix(keys[i - 1][1], keys[i][1], smooth((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
  }
  return keys[keys.length - 1][1];
}

const DOWN = new THREE.Vector3(0, -1, 0);
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();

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
/** Something with no shadow, given or taken. */
const quiet = (o) => { o.userData.castShadow = false; o.userData.receiveShadow = false; return o; };
const plain = (color) => new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false });
const ball = (r, across = 24, down = 16) => new THREE.SphereGeometry(r, across, down);

/** A soft round of light, bright in the middle and gone at the rim. */
function glow(color) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.6)');
  g.addColorStop(0.72, 'rgba(255,255,255,0.16)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return quiet(new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, fog: false, toneMapped: false })));
}

/**
 * The language the class is hearing: the folder of the clip the narrator is
 * playing (as in space-labels.js), or the page's own.
 */
function spokenLanguage() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}

/* --------------------------------------------------------- the writing -- */

const NAVY = '#1c3f94', RED = '#e5372c', GOLD = '#ffab00';
const INKS = {
  [NAVY]: [new THREE.Color(NAVY), new THREE.Color('#0f2560')],
  [RED]: [new THREE.Color(RED), new THREE.Color('#9c1d16')],
  [GOLD]: [new THREE.Color(GOLD), new THREE.Color('#b86a00')],
  pale: [new THREE.Color('#a9b9d8'), new THREE.Color('#8798bd')],
};
const TILE = [new THREE.Color('#ffffff'), new THREE.Color('#b7cfe2')];
const LIT = [new THREE.Color('#ffe14d'), new THREE.Color('#e0a90f')];
/** Room between letters, between a word's ink and its tile's edge, and between two tiles, in em. */
const LETTER = 0.02, PAD = 0.19, GAP = 0.14;
/** A tile's foot and top, from the line the letters stand on, in em: clear of a p below and a b above. */
const FOOT = -0.31, HEAD = 0.93;
const DOT = 0.088;

/** A letter's outline as flat shapes, `pen` along the row, in em. */
function outline(font, char, pen) {
  const glyph = font.glyphs[char];
  if (!glyph) { console.warn(`[vakyanatak] no outline for "${char}"`); return [[], 0.4]; }
  const path = new THREE.ShapePath(), k = 1 / font.unitsPerEm;
  const x = (v) => v * k + pen, y = (v) => -v * k;
  for (const c of glyph.commands) {
    if (c[0] === 'M') path.moveTo(x(c[1]), y(c[2]));
    else if (c[0] === 'L') path.lineTo(x(c[1]), y(c[2]));
    else if (c[0] === 'Q') path.quadraticCurveTo(x(c[1]), y(c[2]), x(c[3]), y(c[4]));
    else if (c[0] === 'C') path.bezierCurveTo(x(c[1]), y(c[2]), x(c[3]), y(c[4]), x(c[5]), y(c[6]));
  }
  return [path.toShapes(false), glyph.advance * k + LETTER];
}

/** Solid letters from flat shapes, their own colour in front and a deeper one at the sides. */
function letters(shapes, ink, middle = 0) {
  const geometry = new THREE.ExtrudeGeometry(shapes, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 2, curveSegments: 8 });
  geometry.translate(-middle, 0, 0);
  const mesh = quiet(new THREE.Mesh(geometry, INKS[ink].map((c) => plain(c))));
  mesh.position.x = middle;
  mesh.userData.ink = ink;
  return mesh;
}
/** Colour a piece of writing: from one ink towards another by `k`. */
function dye(mesh, from, to, k) {
  mesh.material.forEach((m, i) => m.color.copy(from[i]).lerp(to[i], clamp01(k)));
}

/** A card with round corners from (left, FOOT) to (right, HEAD), in em; its face is at z = 0. */
function tile(left, right) {
  const r = 0.16, s = new THREE.Shape();
  s.moveTo(left + r, FOOT); s.lineTo(right - r, FOOT); s.absarc(right - r, FOOT + r, r, -Math.PI / 2, 0, false);
  s.lineTo(right, HEAD - r); s.absarc(right - r, HEAD - r, r, 0, Math.PI / 2, false);
  s.lineTo(left + r, HEAD); s.absarc(left + r, HEAD - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(left, FOOT + r); s.absarc(left + r, FOOT + r, r, Math.PI, Math.PI * 1.5, false);
  const geometry = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: false, curveSegments: 8 });
  geometry.translate(0, 0, -0.1);
  return quiet(new THREE.Mesh(geometry, TILE.map((c) => plain(c))));
}

/**
 * A sentence, its capital `tall` metres high, its words in a row centred on
 * the group's place. `tiles`: each word on a tile of its own; otherwise all of
 * them on one card, starting at the group's place (for the list).
 * Its `words` are [{ group, home, card, rest }], in order; `first` is the
 * capital and `stop` the full stop, each turning and growing on its own foot.
 */
function sentence(font, words, tall, tiles = true) {
  const em = tall / 0.714, group = new THREE.Group(), made = [];
  let at = 0, first = null, stop = null, firstWide = 0;
  words.forEach((word, n) => {
    const one = new THREE.Group();
    const inkFrom = tiles ? PAD : 0;
    let pen = inkFrom;
    const shapes = [];
    [...word].forEach((char, i) => {
      const [drawn, wide] = outline(font, char, pen);
      if (n === 0 && i === 0) {
        firstWide = wide;
        first = letters(drawn, RED, pen + wide / 2);
        one.add(first);
      } else shapes.push(...drawn);
      pen += wide;
    });
    let rest = null;
    if (shapes.length) { rest = letters(shapes, NAVY); one.add(rest); }
    if (n === words.length - 1) {
      // A flat round dot, as thick as the letters: a ball would look like an egg away from the middle of the page.
      const spot = new THREE.Shape();
      spot.absarc(0, DOT, DOT, 0, TAU, false);
      stop = letters([spot], RED);
      stop.position.x = pen + 0.125;
      one.add(stop);
      pen += 0.125 + DOT + LETTER;
    }
    const wide = pen - LETTER + (tiles ? PAD : 0);
    let card = null;
    if (tiles) { card = tile(0, wide); one.add(card); }
    // Each word turns and grows about its own middle.
    one.children.forEach((c) => { c.position.x -= wide / 2; c.position.y -= (FOOT + HEAD) / 2; });
    one.position.x = at + wide / 2;
    at += wide + (tiles ? GAP : 0.27);
    group.add(one);
    made.push({ group: one, card, rest, home: one.position.x, wide });
  });
  const wide = at - (tiles ? GAP : 0.27);
  const shift = tiles ? -wide / 2 : 0;
  for (const w of made) { w.home += shift; w.group.position.x = w.home; }
  let card = null;
  if (!tiles) { card = tile(-0.22, wide + 0.24); card.position.y = -(FOOT + HEAD) / 2; group.add(card); }
  group.scale.setScalar(em);
  group.visible = false;
  return { group, words: made, first, stop, stopHome: stop.position.clone(), firstWide, wide: wide * em, em, card };
}

/* ------------------------------------------------------------ the faces -- */

const INK = '#3a2414';

/** A face's pieces, each its own mesh so it can be shown or hidden. `r` is the head's half-width. */
function face(r, { wide = 0.37, up = 0, z = 0.88, eye = 1, mouth = true, cheeks = true } = {}) {
  const f = {}, x = r * wide, y = r * (up - 0.04), front = r * z;
  const arc = (s, turn, lift = 0) => ({ geometry: new THREE.TorusGeometry(r * 0.135 * eye, r * 0.036, 6, 14, Math.PI), matrix: place(s * x, y + lift, front + r * 0.04, { rz: turn }), color: INK });
  f.open = new THREE.Group();
  f.open.add(solid([-1, 1].map((s) => ({ geometry: ball(r * 0.215 * eye, 16, 12), matrix: place(s * x, y, front - r * 0.09, { sz: 0.55 }), color: '#ffffff' })), false));
  f.middles = solid([-1, 1].flatMap((s) => [
    { geometry: ball(r * 0.142 * eye, 14, 10), matrix: place(s * x * 0.96, y - r * 0.01, front + r * 0.015, { sz: 0.55 }), color: '#22140e' },
    { geometry: ball(r * 0.048 * eye, 8, 6), matrix: place(s * x * 0.96 + r * 0.045, y + r * 0.05, front + r * 0.082), color: '#ffffff' },
  ]), false);
  f.open.add(f.middles);
  f.reach = r * 0.06;
  f.happy = solid([-1, 1].map((s) => arc(s, 0, -r * 0.05)), false);
  f.shut = solid([-1, 1].map((s) => arc(s, Math.PI, r * 0.05)), false);
  if (mouth) {
    f.smile = solid([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.036, 6, 20, Math.PI), matrix: place(0, y - r * 0.3, front + r * 0.02, { rz: Math.PI }), color: '#8a2a1c' }], false);
    f.laugh = solid([
      { geometry: new THREE.CircleGeometry(r * 0.26, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.3, front + r * 0.02), color: '#6a1814' },
      { geometry: new THREE.CircleGeometry(r * 0.14, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.45, front + r * 0.03, { sy: 0.55 }), color: '#f27a84' },
    ], false);
  }
  if (cheeks) f.cheeks = solid([-1, 1].map((s) => ({ geometry: ball(r * 0.12, 12, 8), matrix: place(s * x * 1.72, y - r * 0.27, front - r * 0.17, { sz: 0.4 }), color: '#f2907e' })), false);
  return f;
}
const faceParts = (f) => ['open', 'happy', 'shut', 'smile', 'laugh', 'cheeks'].map((k) => f[k]).filter(Boolean);
/** Show one face: which eyes, which mouth. Open eyes blink now and then. */
function look(who, eyes, mouth, T = 0) {
  const f = who.face;
  const e = eyes === 'open' && (T + who.seed * 1.7) % 3.7 > 3.58 ? 'shut' : eyes;
  for (const k of ['open', 'happy', 'shut']) f[k].visible = k === e;
  for (const k of ['smile', 'laugh']) if (f[k]) f[k].visible = k === mouth;
}
/** Where open eyes look: -1 is the head's own right (the picture's left when it faces the child), 1 its left. */
const gaze = (who, side = 0, up = 0) => who.face.middles.position.set(clamp01(Math.abs(side)) * Math.sign(side) * who.face.reach, up * who.face.reach * 0.8, 0);

/* ------------------------------------------------------------ the limbs -- */

/**
 * An arm or a leg of two bones, `a` and `b` long: `upper` hangs from `from`,
 * `lower` from the joint, and the end goes to `to` with the joint bent towards
 * `bend`. All in the body's own space.
 */
function limb(body, a, b, upper, lower, from, bend) {
  const one = { a, b, up: solid(upper), low: solid(lower), from: new THREE.Vector3(...from), to: new THREE.Vector3(), bend: new THREE.Vector3(...bend) };
  body.add(one.up, one.low);
  return one;
}
function bendLimb(l) {
  A.copy(l.to).sub(l.from);
  const far = Math.min(l.a + l.b - 0.001, Math.max(Math.abs(l.a - l.b) + 0.01, A.length()));
  A.normalize();
  const along = (l.a * l.a + far * far - l.b * l.b) / (2 * far);
  B.copy(l.bend).addScaledVector(A, -l.bend.dot(A)).normalize();
  C.copy(l.from).addScaledVector(A, along).addScaledVector(B, Math.sqrt(Math.max(0, l.a * l.a - along * along)));
  l.up.position.copy(l.from);
  l.up.quaternion.setFromUnitVectors(DOWN, B.copy(C).sub(l.from).normalize());
  l.low.position.copy(C);
  B.copy(l.from).addScaledVector(A, far).sub(C).normalize();
  l.low.quaternion.setFromUnitVectors(DOWN, B);
}
/** A bone `long`, hanging down from its joint, `r` thick. */
const bone = (long, r, color, shade = [0.92, 1.03]) => ({ geometry: new THREE.CapsuleGeometry(r, long, 4, 12), matrix: place(0, -long / 2, 0), color, shade });

/* --------------------------------------------------------- the children -- */

/** A child like a soft toy, about 1.05 m tall before `size`: a big round head, a small body, arms and legs that bend. */
function child({ girl, skin, hair, top, trim, legs, shoes, seed }) {
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  body.add(solid(girl ? [
    { geometry: new THREE.CylinderGeometry(0.094, 0.215, 0.27, 30), matrix: place(0, 0.43, 0), color: top, shade: [0.8, 1.04] },
    { geometry: new THREE.CylinderGeometry(0.212, 0.219, 0.04, 30, 1, true), matrix: place(0, 0.312, 0), color: trim },
    { geometry: new THREE.CylinderGeometry(0.1, 0.1, 0.03, 24), matrix: place(0, 0.553, 0), color: trim },
    { geometry: ball(0.106, 20, 12), matrix: place(0, 0.6, 0, { sy: 0.52 }), color: top },
  ] : [
    { geometry: new THREE.CylinderGeometry(0.108, 0.128, 0.22, 26), matrix: place(0, 0.49, 0), color: top, shade: [0.86, 1.04] },
    { geometry: ball(0.108, 20, 12), matrix: place(0, 0.6, 0, { sy: 0.48 }), color: top },
    { geometry: new THREE.CylinderGeometry(0.124, 0.128, 0.045, 26, 1, true), matrix: place(0, 0.47, 0), color: trim },
    { geometry: ball(0.126, 22, 14), matrix: place(0, 0.375, 0, { sy: 0.62 }), color: legs, shade: [0.86, 1.02] },
  ]));

  const head = new THREE.Group();
  head.position.set(0, 0.625, 0);
  body.add(head);
  const R = 0.2, skull = new THREE.Group();
  skull.position.y = 0.185;
  head.add(skull);
  const parts = [
    { geometry: ball(R, 36, 26), matrix: place(0, 0, 0, { sy: 0.96, sz: 0.95 }), color: skin, shade: [0.88, 1.06] },
    ...[-1, 1].map((s) => ({ geometry: ball(0.042, 12, 8), matrix: place(s * 0.196, -0.015, 0, { sx: 0.6 }), color: skin })),
    { geometry: new THREE.CylinderGeometry(0.05, 0.055, 0.07, 12), matrix: place(0, -0.175, 0), color: skin, shade: [0.8, 0.9] },
    { geometry: new THREE.SphereGeometry(R * 1.035, 30, 14, 0, TAU, 0, Math.PI * 0.53), matrix: place(0, 0, -0.004, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: hair, shade: [0.9, 1.55] },
  ];
  if (girl) {
    for (const s of [-1, 1]) {
      parts.push({ geometry: ball(0.075, 14, 10), matrix: place(s * 0.085, 0.115, 0.118, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }), color: hair, shade: [0.95, 1.5] });
      parts.push({ geometry: ball(0.082, 16, 12), matrix: place(s * 0.236, 0.075, -0.03, { sy: 1.25, rz: s * 0.42 }), color: hair, shade: [0.85, 1.5] });
      parts.push({ geometry: ball(0.034, 10, 8), matrix: place(s * 0.18, 0.122, -0.02, { sx: 0.7 }), color: trim });
    }
  } else {
    parts.push({ geometry: ball(0.1, 16, 10), matrix: place(-0.035, 0.125, 0.105, { sx: 1.5, sy: 0.55, sz: 0.55, rz: 0.22 }), color: hair, shade: [0.95, 1.5] });
    parts.push({ geometry: new THREE.ConeGeometry(0.035, 0.08, 8), matrix: place(0.03, 0.205, -0.02, { rz: -0.5 }), color: hair, shade: [1, 1.5] });
  }
  skull.add(solid(parts));
  const f = face(R);
  skull.add(...faceParts(f));

  const arms = [-1, 1].map((s) => limb(body, 0.155, 0.19,
    [bone(0.155, 0.036, skin), { geometry: new THREE.CapsuleGeometry(0.049, 0.06, 4, 12), matrix: place(0, -0.04, 0), color: top }],
    [bone(0.155, 0.034, skin), { geometry: ball(0.049, 14, 10), matrix: place(0, -0.19, 0), color: skin }],
    [s * 0.118, 0.585, 0], [s * 0.5, -0.4, -0.75]));
  const shins = [-1, 1].map((s) => limb(body, 0.155, 0.155,
    girl ? [bone(0.155, 0.044, skin)] : [bone(0.155, 0.044, skin), { geometry: new THREE.CapsuleGeometry(0.061, 0.09, 4, 14), matrix: place(0, -0.045, 0), color: legs }],
    [bone(0.155, 0.041, skin), { geometry: new THREE.CylinderGeometry(0.046, 0.044, 0.05, 14), matrix: place(0, -0.125, 0), color: '#ffffff' }],
    [s * 0.064, 0.355, 0], [0, 0, 1]));
  const feet = [-1, 1].map(() => {
    const g = solid([
      { geometry: ball(0.062, 16, 10), matrix: place(0, 0.002, 0.03, { sy: 0.66, sz: 1.5 }), color: shoes, shade: [0.85, 1.05] },
      { geometry: ball(0.063, 16, 8), matrix: place(0, -0.026, 0.03, { sy: 0.26, sz: 1.52 }), color: '#ffffff' },
    ]);
    body.add(g);
    return g;
  });
  return { kind: 'child', group, body, head, face: f, arms, legs: shins, feet, seed, girl };
}

/** A child at rest, `size` big, at `x` on the stand, turned by `turn`: each act then moves what it needs, and `settle` bends the limbs. */
function stand(who, x, z, turn, size) {
  who.group.visible = true;
  who.group.position.set(x, 0, z);
  who.group.rotation.set(0, turn, 0);
  who.group.scale.setScalar(size);
  who.body.position.set(0, 0, 0);
  who.body.rotation.set(0, 0, 0);
  who.head.rotation.set(0, 0, 0);
  who.arms.forEach((a, i) => { const s = i ? 1 : -1; a.to.set(s * 0.215, 0.3, 0.04); a.bend.set(s * 0.6, 0, -0.7); });
  who.legs.forEach((l, i) => l.to.set((i ? 1 : -1) * 0.066, 0.05, 0));
  who.feet.forEach((f) => f.rotation.set(0, 0, 0));
  gaze(who, 0, 0);
}
function settle(who) {
  who.arms.forEach(bendLimb);
  who.legs.forEach((l, i) => { bendLimb(l); who.feet[i].position.set(l.to.x, l.to.y - 0.012, l.to.z + 0.005); });
}
/** Bounce: the body dips and rises while the feet stay down. */
const bob = (who, much, T, pace = 3.6) => { const dy = much * Math.sin(T * pace + who.seed); who.body.position.y += dy; who.legs.forEach((l) => { l.to.y -= dy; }); };
/** Lift one hand high and wave it. `k`: how much. */
function wave(who, i, k, T) {
  const s = i ? 1 : -1;
  who.arms[i].to.lerp(A.set(s * (0.3 + 0.07 * Math.sin(T * 8 + who.seed)), 0.83, 0.07), k);
  who.arms[i].bend.set(s * 0.8, -0.5, 0);
}
/** A place on the stand in a child's own body space (for a hand to go to). */
function toBody(who, x, y, z, out) {
  out.set(x, y, z).sub(who.group.position).applyAxisAngle(A.set(0, 1, 0), -who.group.rotation.y).divideScalar(who.group.scale.x);
  return out.sub(who.body.position);
}
/** Point an arm straight at a place on the stand. */
function point(who, i, x, y, z, k = 1) {
  const arm = who.arms[i], to = toBody(who, x, y, z, new THREE.Vector3());
  to.sub(arm.from).normalize().multiplyScalar(0.343).add(arm.from);
  arm.to.lerp(to, k);
}
/** Run: `phase` goes round once for two strides; `k` is how hard. */
function run(who, phase, k = 1) {
  who.body.rotation.x = 0.2 * k;
  who.body.position.y = (0.03 + 0.045 * Math.abs(Math.cos(phase))) * k;
  who.legs.forEach((l, i) => {
    const p = phase + i * Math.PI;
    l.to.set((i ? 1 : -1) * 0.056, 0.05 + (0.035 + 0.13 * Math.max(0, Math.cos(p - 0.5))) * k, (0.2 * Math.sin(p) - 0.04) * k);
    who.feet[i].rotation.x = (0.5 * Math.max(0, -Math.sin(p)) - 0.25 * Math.max(0, Math.sin(p))) * 1.4 * k;
  });
  who.arms.forEach((a, i) => {
    const s = i ? 1 : -1, p = Math.sin(phase + (i ? 0 : Math.PI));
    a.to.lerp(B.set(s * (0.17 - 0.05 * Math.max(0, p)), 0.44 + 0.12 * p, 0.09 + 0.17 * p), k);
    a.bend.set(s * 0.45, -0.5, -0.8);
  });
}

/* -------------------------------------------------------------- the cat -- */

/** A soft round cat, one unit tall sitting. `pose(sit, walk phase, how much)` moves it from standing to sitting. */
function makeCat() {
  const COAT = '#f39a45', STRIPE = '#cf6d20', PALE = '#fff4e2', PINK = '#f58fa2';
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  // The trunk lies along +z from the hips, and tips up on them when she sits.
  const trunk = new THREE.Group();
  trunk.add(solid([
    { geometry: ball(0.5, 30, 20), matrix: place(0, 0, 0.03, { sx: 0.43, sy: 0.4, sz: 0.44 }), color: COAT },
    { geometry: ball(0.5, 30, 20), matrix: place(0, 0.0, 0.2, { sx: 0.37, sy: 0.35, sz: 0.56 }), color: COAT },
    { geometry: ball(0.5, 26, 18), matrix: place(0, 0.0, 0.4, { sx: 0.34, sy: 0.34, sz: 0.32 }), color: COAT },
    ...[0.08, 0.2, 0.32].map((z) => ({ geometry: new THREE.TorusGeometry(0.165, 0.02, 8, 20, Math.PI * 0.7), matrix: place(0, 0.022, z, { rz: Math.PI * 0.15 }), color: STRIPE })),
  ]));
  const bib = solid([{ geometry: ball(0.5, 24, 16), matrix: place(0, 0, 0, { sx: 0.25, sy: 0.38, sz: 0.2 }), color: PALE }]);
  const hips = solid([-1, 1].map((s) => ({ geometry: ball(0.5, 22, 16), matrix: place(s * 0.13, 0, 0, { sx: 0.24, sy: 0.32, sz: 0.34 }), color: COAT })));
  body.add(trunk, bib, hips);
  const leg = (long) => limb(body, long / 2, long / 2, [bone(long / 2, 0.055, COAT)], [bone(long / 2 - 0.02, 0.052, COAT), { geometry: ball(0.5, 16, 12), matrix: place(0, -long / 2 + 0.01, 0.025, { sx: 0.135, sy: 0.095, sz: 0.17 }), color: PALE }], [0, 0, 0], [0, 0, 1]);
  const front = [leg(0.44), leg(0.44)], back = [leg(0.4), leg(0.4)];

  const tail = new THREE.Group();
  const way = new THREE.CatmullRomCurve3([[0, 0, 0.02], [0, 0.04, -0.15], [0.05, 0.16, -0.26], [0.12, 0.33, -0.27], [0.2, 0.42, -0.2]].map((p) => new THREE.Vector3(...p)));
  const band = (from, to) => ({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 1, 2, 3].map((i) => way.getPoint(from + ((to - from) * i) / 3))), 8, 0.0475, 12), color: STRIPE });
  const tip = way.getPoint(1);
  tail.add(solid([{ geometry: new THREE.TubeGeometry(way, 32, 0.045, 12), color: COAT }, band(0.32, 0.42), band(0.56, 0.66), { geometry: ball(0.058, 14, 10), matrix: place(tip.x, tip.y, tip.z), color: PALE }]));
  body.add(tail);

  const head = new THREE.Group();
  body.add(head);
  const parts = [
    { geometry: ball(0.5, 36, 26), matrix: place(0, 0.17, 0.02, { sx: 0.5, sy: 0.42, sz: 0.42 }), color: COAT, shade: [0.92, 1.05] },
    ...[-1, 1].flatMap((s) => [
      { geometry: ball(0.5, 20, 14), matrix: place(s * 0.14, 0.11, 0.04, { sx: 0.25, sy: 0.2, sz: 0.28 }), color: COAT },
      { geometry: new THREE.ConeGeometry(0.082, 0.18, 20), matrix: place(s * 0.15, 0.37, 0, { rz: -s * 0.32, sz: 0.6 }), color: COAT },
      { geometry: new THREE.ConeGeometry(0.05, 0.115, 16), matrix: place(s * 0.147, 0.362, 0.026, { rz: -s * 0.32, sz: 0.5 }), color: PINK },
      { geometry: ball(0.5, 16, 12), matrix: place(s * 0.05, 0.095, 0.2, { sx: 0.13, sy: 0.105, sz: 0.1 }), color: PALE },
      ...[-1, 0, 1].map((u) => ({ geometry: new THREE.CylinderGeometry(0.0045, 0.003, 0.16, 5), matrix: place(s * 0.19, 0.1 + u * 0.02, 0.19, { ry: s * 0.25, rz: s * (Math.PI / 2 + u * 0.2) }), color: '#fffaf0' })),
      // The smile: two curves from under the nose, turned up at the ends.
      { geometry: new THREE.TorusGeometry(0.036, 0.0075, 6, 16, Math.PI), matrix: place(s * 0.035, 0.088, 0.252, { rz: Math.PI }), color: INK },
    ]),
    { geometry: ball(0.5, 14, 10), matrix: place(0, 0.132, 0.253, { sx: 0.056, sy: 0.038, sz: 0.035 }), color: PINK },
    ...[-0.065, 0, 0.065].map((x) => ({ geometry: ball(0.5, 14, 10), matrix: place(x, x ? 0.345 : 0.352, x ? 0.122 : 0.127, { rx: 0.52, ry: x * 2.2, sx: 0.034, sy: 0.034, sz: x ? 0.1 : 0.12 }), color: STRIPE })),
  ];
  head.add(solid(parts));
  const f = face(0.21, { wide: 0.5, z: 0.9, mouth: false, eye: 1.08 });
  const faces = new THREE.Group();
  faces.position.set(0, 0.2, 0.005);
  faces.add(...faceParts(f));
  head.add(faces);

  const cat = { kind: 'cat', group, body, head, face: f, seed: 0.9, front, back, tail };
  cat.pose = (sit, phase, go, T) => {
    const hipY = mix(0.37, 0.18, sit), hipZ = mix(-0.2, -0.13, sit), tilt = mix(0.02, 1.02, sit);
    const step = Math.abs(Math.sin(phase)) * 0.018 * go;
    trunk.position.set(0, hipY + step, hipZ);
    trunk.rotation.x = -tilt;
    const cy = hipY + step + 0.36 * Math.sin(tilt), cz = hipZ + 0.36 * Math.cos(tilt);
    hips.position.set(0, mix(hipY - 0.03, 0.155, sit) + step, mix(hipZ + 0.02, -0.03, sit));
    hips.scale.setScalar(mix(0.9, 1.08, sit));
    bib.position.set(0, cy - mix(0.06, 0.08, sit), cz + mix(0.14, 0.105, sit));
    head.position.set(0, cy + mix(0.05, 0.07, sit), cz + mix(0.15, 0.06, sit));
    front.forEach((l, i) => {
      const s = i ? 1 : -1, p = phase + i * Math.PI;
      l.from.set(s * mix(0.095, 0.085, sit), cy - 0.04, cz + 0.05);
      l.to.set(s * mix(0.095, 0.08, sit), 0.045 + 0.09 * Math.max(0, Math.cos(p)) * go, cz + mix(0.05, 0.13, sit) + 0.11 * Math.sin(p) * go);
      l.bend.set(0, 0, -1);
    });
    back.forEach((l, i) => {
      const s = i ? 1 : -1, p = phase + (1 - i) * Math.PI + 0.5;
      l.from.set(s * 0.12, mix(hipY - 0.02, 0.13, sit) + step, mix(hipZ + 0.02, -0.02, sit));
      l.to.set(s * mix(0.11, 0.175, sit), 0.045 + 0.08 * Math.max(0, Math.cos(p)) * go, mix(hipZ, 0.17, sit) + 0.11 * Math.sin(p) * go);
      l.bend.set(s * 0.5 * sit, 0.4 * sit, 1);
    });
    tail.position.set(0, hipY + mix(0.06, -0.08, sit) + step, hipZ - mix(0.12, 0.13, sit));
    tail.rotation.set(0, 0.25 * Math.sin(T * 2.2), mix(0, -0.35, sit) + 0.1 * Math.sin(T * 1.7));
  };
  cat.settle = () => { front.forEach(bendLimb); back.forEach(bendLimb); };
  return cat;
}

/* ------------------------------------------------------------- the bird -- */

/** A plump little bird, about 0.7 tall before its size, with wings that beat. */
function makeBird() {
  const BLUE = '#2f9be0', DEEP = '#1c6fb8', BELLY = '#fff0b8', BEAK = '#ff9a1f';
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  body.add(solid([
    { geometry: ball(0.21, 30, 22), matrix: place(0, 0.3, 0, { sy: 1.02, sz: 0.98 }), color: BLUE, shade: [0.86, 1.05] },
    { geometry: ball(0.17, 26, 18), matrix: place(0, 0.27, 0.075, { sy: 1.0, sz: 0.86 }), color: BELLY },
    // The tail: three feathers up behind.
    ...[-1, 0, 1].map((s) => ({ geometry: ball(0.5, 14, 10), matrix: place(s * 0.055, 0.24, -0.27, { rx: 0.5, ry: s * 0.3, sx: 0.09, sy: 0.05, sz: 0.3 }), color: DEEP })),
  ]));
  const legs = solid([-1, 1].flatMap((s) => [
    { geometry: new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8), matrix: place(s * 0.07, 0.06, 0.02), color: BEAK },
    ...[-0.5, 0, 0.5].map((a) => ({ geometry: new THREE.CapsuleGeometry(0.013, 0.07, 3, 8), matrix: place(s * 0.07 + Math.sin(a) * 0.04, 0.013, 0.02 + Math.cos(a) * 0.04, { rx: Math.PI / 2, rz: -a }), color: BEAK })),
  ]));
  body.add(legs);
  const wings = [-1, 1].map((s) => {
    const w = new THREE.Group();
    w.position.set(s * 0.175, 0.38, -0.01);
    w.add(solid([
      { geometry: ball(0.5, 20, 12), matrix: place(s * 0.03, -0.12, 0, { sx: 0.09, sy: 0.32, sz: 0.2 }), color: DEEP },
      { geometry: ball(0.5, 16, 10), matrix: place(s * 0.035, -0.2, -0.05, { sx: 0.07, sy: 0.22, sz: 0.14 }), color: '#58b6f0' },
    ]));
    body.add(w);
    return w;
  });
  const head = new THREE.Group();
  head.position.set(0, 0.46, 0.02);
  body.add(head);
  head.add(solid([
    { geometry: ball(0.165, 30, 22), matrix: place(0, 0.08, 0, { sz: 0.96 }), color: BLUE, shade: [0.92, 1.08] },
    { geometry: new THREE.ConeGeometry(0.05, 0.11, 18), matrix: place(0, 0.052, 0.19, { rx: Math.PI / 2, sz: 0.62 }), color: BEAK },
    { geometry: new THREE.ConeGeometry(0.038, 0.07, 16), matrix: place(0, 0.022, 0.172, { rx: Math.PI / 2 + 0.35, sz: 0.55 }), color: '#e67d0c' },
    ...[-0.35, 0, 0.35].map((a) => ({ geometry: ball(0.5, 10, 8), matrix: place(Math.sin(a) * -0.05, 0.27 - Math.abs(a) * 0.05, -0.02, { rz: a, sx: 0.03, sy: 0.1, sz: 0.03 }), color: DEEP })),
  ]));
  const f = face(0.165, { wide: 0.46, up: 0.1, mouth: false, eye: 1.15 });
  const faces = new THREE.Group();
  faces.position.y = 0.08;
  faces.add(...faceParts(f));
  head.add(faces);
  return { kind: 'bird', group, body, head, wings, legs, face: f, seed: 2.2 };
}

/* ------------------------------------------------------------ the camel -- */

/** A kind camel, about 1.25 tall: one hump, a red rug, long legs that bend, a long neck. */
function makeCamel() {
  const COAT = '#dba85f', PALE = '#f3d6a0', DARK = '#9a6630';
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const neck = new THREE.CatmullRomCurve3([[0, 0.7, 0.24], [0, 0.63, 0.4], [0, 0.72, 0.54], [0, 0.92, 0.58], [0, 1.06, 0.58]].map((p) => new THREE.Vector3(...p)));
  body.add(solid([
    { geometry: ball(0.5, 34, 22), matrix: place(0, 0.72, 0, { sx: 0.36, sy: 0.36, sz: 0.74 }), color: COAT, shade: [0.84, 1.05] },
    { geometry: ball(0.5, 28, 18), matrix: place(0, 0.7, 0.2, { sx: 0.32, sy: 0.36, sz: 0.36 }), color: COAT, shade: [0.86, 1.04] },
    { geometry: ball(0.5, 28, 20), matrix: place(0, 0.89, -0.03, { sx: 0.26, sy: 0.36, sz: 0.36 }), color: COAT },
    { geometry: ball(0.5, 20, 14), matrix: place(0, 1.035, -0.03, { sx: 0.13, sy: 0.12, sz: 0.17 }), color: DARK },
    { geometry: new THREE.TubeGeometry(neck, 30, 0.082, 16), color: COAT },
    // The rug over the back, before and behind the hump: red, with a yellow edge.
    { geometry: ball(0.5, 34, 22), matrix: place(0, 0.735, -0.02, { sx: 0.385, sy: 0.36, sz: 0.44 }), color: '#e2453a', shade: [0.86, 1.06] },
    ...[-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(0.172, 0.016, 8, 30), matrix: place(0, 0.735, -0.02 + s * 0.135, { sx: 0.93, sy: 0.88 }), color: '#ffd23c' })),
  ]));
  const tail = new THREE.Group();
  tail.position.set(0, 0.78, -0.35);
  tail.add(solid([
    { geometry: new THREE.CapsuleGeometry(0.018, 0.2, 3, 8), matrix: place(0, -0.1, -0.03, { rx: 0.25 }), color: COAT },
    { geometry: ball(0.036, 10, 8), matrix: place(0, -0.22, -0.065, { sy: 1.5 }), color: DARK },
  ]));
  body.add(tail);
  const legs = [[-1, 0.24], [1, 0.24], [-1, -0.24], [1, -0.24]].map(([s, z]) => {
    const l = limb(body, 0.31, 0.31,
      [bone(0.31, 0.052, COAT), { geometry: ball(0.085, 16, 12), matrix: place(0, -0.02, 0, { sy: 1.5 }), color: COAT }],
      [bone(0.28, 0.04, COAT), { geometry: ball(0.053, 12, 10), matrix: place(0, 0, 0), color: PALE }, { geometry: ball(0.07, 16, 10), matrix: place(0, -0.3, 0.018, { sy: 0.6, sz: 1.25 }), color: DARK }],
      [s * 0.105, 0.64, z], [0, 0, z > 0 ? 1 : -0.6]);
    l.home = [s * 0.105, z];
    return l;
  });
  const head = new THREE.Group();
  head.position.set(0, 1.08, 0.58);
  body.add(head);
  head.add(solid([
    { geometry: ball(0.13, 28, 20), matrix: place(0, 0.06, 0.01, { sy: 0.98 }), color: COAT },
    { geometry: ball(0.5, 26, 18), matrix: place(0, -0.005, 0.12, { sx: 0.22, sy: 0.17, sz: 0.24 }), color: PALE, shade: [0.92, 1.04] },
    ...[-1, 1].flatMap((s) => [
      { geometry: ball(0.5, 14, 10), matrix: place(s * 0.13, 0.135, -0.03, { rz: -s * 0.9, sx: 0.06, sy: 0.12, sz: 0.045 }), color: COAT },
      { geometry: ball(0.011, 8, 6), matrix: place(s * 0.036, 0.038, 0.226, { sy: 1.3 }), color: DARK },
    ]),
    { geometry: ball(0.5, 16, 10), matrix: place(0, 0.185, 0, { sx: 0.13, sy: 0.06, sz: 0.12 }), color: DARK },
    // The smile, right round the muzzle.
    { geometry: new THREE.TorusGeometry(0.062, 0.008, 6, 20, Math.PI), matrix: place(0, 0.0, 0.226, { rx: 0.12, rz: Math.PI }), color: '#7a3420' },
  ]));
  const f = face(0.13, { wide: 0.5, up: 0.12, mouth: false, eye: 1.2, z: 0.92, cheeks: false });
  const faces = new THREE.Group();
  faces.position.y = 0.07;
  faces.add(...faceParts(f));
  head.add(faces);
  const camel = { kind: 'camel', group, body, head, face: f, legs, tail, seed: 0.3 };
  /** Walk: `phase` once round is one stride of every leg; `go` how much of it. */
  camel.walk = (phase, go, T) => {
    body.position.y = 0.012 * Math.sin(phase * 2) * go;
    legs.forEach((l, i) => {
      const p = phase + [0, Math.PI, -Math.PI / 2, Math.PI / 2][i];
      l.to.set(l.home[0], 0.045 + 0.09 * Math.max(0, Math.cos(p)) * go - body.position.y, l.home[1] + 0.13 * Math.sin(p) * go);
      bendLimb(l);
    });
    tail.rotation.z = 0.35 * Math.sin(T * 2.4);
    head.rotation.x = 0.05 * Math.sin(phase * 2 + 0.6) * go;
  };
  return camel;
}

/* ---------------------------------------------------------- the few props -- */

/** The sun: a warm round face with rays that turn slowly. `r` to its edge. */
function makeSun(r) {
  const group = new THREE.Group();
  const light = glow('#ffd23a');
  light.position.z = -0.1;
  const rays = quiet(new THREE.Mesh(mergeParts(Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * TAU, long = i % 2 ? 0.3 : 0.4;
    return { geometry: new THREE.ConeGeometry(r * 0.17, r * long, 14), matrix: place(Math.cos(a) * r * (1.13 + long / 2), Math.sin(a) * r * (1.13 + long / 2), 0, { rz: a - Math.PI / 2, sz: 0.5 }), color: '#ffffff' };
  })), plain('#ff9d1c')));
  const disc = quiet(new THREE.Mesh(ball(r, 40, 28), plain('#ffc928')));
  disc.scale.z = 0.4;
  group.add(light, rays, disc);
  const f = face(r, { z: 0.36, wide: 0.34, eye: 0.9 });
  group.add(...faceParts(f));
  return { group, light, rays, disc, face: f, r, seed: 3.1 };
}

/** A palm-leaf hand fan. Its place is where it is held; the leaf is above. */
function makeFan() {
  return solid([
    { geometry: new THREE.CylinderGeometry(0.012, 0.014, 0.2, 10), matrix: place(0, 0.05, 0), color: '#a8652c' },
    { geometry: new THREE.CylinderGeometry(0.125, 0.125, 0.014, 30), matrix: place(0, 0.25, 0, { rx: Math.PI / 2, sz: 1.05 }), color: '#4fbf7a' },
    { geometry: new THREE.TorusGeometry(0.125, 0.012, 8, 32), matrix: place(0, 0.25, 0, { sy: 1.05 }), color: '#ff5d7d' },
    { geometry: ball(0.035, 14, 10), matrix: place(0, 0.25, 0, { sz: 0.45 }), color: '#ffd23c' },
  ]);
}
/** A bright ball in three colours, `r` in radius. */
function makeBall(r) {
  return solid([
    { geometry: ball(r, 30, 22), color: '#f0433a', shade: [0.86, 1.08] },
    { geometry: new THREE.CylinderGeometry(r * 1.008, r * 1.008, r * 0.34, 34, 1, true), color: '#ffffff' },
    ...[-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 1.01, 24, 6, 0, TAU, 0, 0.5), matrix: place(0, 0, 0, { rx: s > 0 ? 0 : Math.PI }), color: '#ffd23c' })),
  ]);
}

/* ------------------------------------------------------------- the play -- */

AFRAME.registerComponent('vakyanatak', {
  schema: {
    /**
     * What each step plays, in order: [{ act, words?, when }]. `when[lang]` is,
     * for a sentence, its passes ([[second of each word], …]); for hello,
     * rules and list the moments its act goes by (see each below).
     */
    parts: { type: 'string', default: '[]' },
    /** The stand: how tall, its half-width and half-depth. Its top is the entity's place. */
    stand: { type: 'number', default: 0.4 },
    wide: { type: 'number', default: 1.7 },
    deep: { type: 'number', default: 0.5 },
    /** The sentence: how tall its capital is, and where the middle of its tiles is above and behind the stand's top. */
    tall: { type: 'number', default: 0.37 },
    high: { type: 'number', default: 1.79 },
    back: { type: 'number', default: 0.25 },
    /** The list of the last step: how tall its capitals are. */
    small: { type: 'number', default: 0.19 },
  },

  init() {
    const d = this.data;
    this.parts = JSON.parse(d.parts);
    const root = new THREE.Group();
    this.el.setObject3D('mesh', root);

    // The stand, and the pale round of light on the page behind it.
    const table = solid([
      { geometry: new THREE.CylinderGeometry(1, 1, 0.05, 80), matrix: place(0, -0.025, 0, { sx: d.wide, sz: d.deep }), color: '#ffdd9c' },
      { geometry: new THREE.CylinderGeometry(1.0, 0.98, d.stand - 0.05, 80, 1, true), matrix: place(0, -0.05 - (d.stand - 0.05) / 2, 0, { sx: d.wide, sz: d.deep }), color: '#f3a765', shade: [0.86, 1.02] },
    ], false);
    table.userData.receiveShadow = true;
    const round = quiet(new THREE.Mesh(new THREE.CircleGeometry(2.3, 96), plain('#eefaff')));
    round.position.set(0, 1.2, -1.1);
    root.add(table, round);

    // The players. Everybody is made once, and only those a step needs are shown.
    this.girl = child({ girl: true, skin: '#dba274', hair: '#2a1710', top: '#f0508c', trim: '#ffd23c', shoes: '#7a4fd0', seed: 0.4 });
    this.boy = child({ girl: false, skin: '#cf9566', hair: '#22130c', top: '#35b06b', trim: '#ffffff', legs: '#2f62c4', shoes: '#f0503c', seed: 1.9 });
    this.cat = makeCat();
    this.bird = makeBird();
    this.camel = makeCamel();
    this.sun = makeSun(0.32);
    this.fan = makeFan();
    this.ball = makeBall(0.125);
    this.cast = [this.girl, this.boy, this.cat, this.bird, this.camel, this.sun].map((w) => w.group).concat(this.fan, this.ball);
    root.add(...this.cast);

    // The writing, once the outlines are in.
    this.page = new THREE.Group();
    this.page.position.set(0, d.high, -d.back);
    root.add(this.page);
    this.lines = {};
    loadOutlines().then((font) => {
      this.parts.forEach((p) => {
        const key = p.words?.join(' ');
        if (key && !this.lines[key]) { this.lines[key] = sentence(font, p.words, d.tall); this.page.add(this.lines[key].group); }
      });
      // The list: each sentence once, on one card, in two columns of three.
      const all = Object.keys(this.lines).map((key) => sentence(font, key.split(' '), d.small, false));
      const widest = [0, 1].map((c) => Math.max(...all.slice(c * 3, c * 3 + 3).map((l) => l.wide)));
      const em = all[0].em, gap = 0.92 * em, total = widest[0] + widest[1] + gap;
      this.list = all.map((l, i) => {
        const col = Math.floor(i / 3), row = i % 3;
        l.home = new THREE.Vector3(-total / 2 + col * (widest[0] + gap), -0.11 - (row - 1) * em * 1.33, 0);
        this.page.add(l.group);
        return l;
      });
      // The capital and the small letter of the rules.
      const [big] = outline(font, 'T', 0), [little] = outline(font, 't', 0);
      this.bigT = letters(big, GOLD, 0.29);
      this.littleT = letters(little, NAVY, 0.18);
      root.add(this.bigT, this.littleT);
      this.bigT.visible = this.littleT.visible = false;
    }).catch((error) => console.warn('[vakyanatak]', error));
  },

  /** What each word of a sentence does at `t`: hops in on the first pass, lights and lifts on the others. */
  read(line, passes, t, shown = false) {
    line.group.visible = true;
    line.words.forEach((w, i) => {
      let lit = 0;
      passes.forEach((p) => { const to = p[i + 1] ?? p[i] + 0.5; lit = Math.max(lit, during(t, p[i] - 0.05, to + 0.08, 0.1)); });
      const k = shown ? 1 : pop(t, passes[0][i] - 0.06, 0.26);
      w.group.visible = k > 0.01;
      w.group.scale.setScalar(Math.max(0.01, k * (1 + 0.05 * lit)));
      const hop = shown ? 0 : 0.28 * (1 - ramp(t, passes[0][i] - 0.06, passes[0][i] + 0.14));
      w.group.position.set(w.home, hop + 0.09 * lit, 0.12 * lit);
      w.group.rotation.set(0, 0, 0);
      dye(w.card, TILE, LIT, lit);
      if (w.rest) dye(w.rest, INKS[NAVY], INKS[NAVY], 0);
    });
    dye(line.first, INKS[RED], INKS[GOLD], 0);
    line.first.scale.setScalar(1);
    line.first.position.z = 0;
    dye(line.stop, INKS[RED], INKS[GOLD], 0);
    line.stop.scale.setScalar(1);
    line.stop.position.copy(line.stopHome);
  },

  /** The cat walks along `keys` ([second, x] pairs) and sits whenever she is not walking. `size` her height sitting. */
  catWalks(t, T, keys, size, z = 0.05) {
    const cat = this.cat;
    cat.group.visible = true;
    const x = track(t, keys);
    let sit = 1, go = 0, way = 0;
    for (let i = 1; i < keys.length; i += 1) {
      const [t0, x0] = keys[i - 1], [t1, x1] = keys[i];
      if (x0 === x1) continue;
      const on = during(t, t0 - 0.3, t1 + 0.32, 0.32);
      if (on > 0) { sit = Math.min(sit, 1 - (i === 1 && t < t1 - 0.02 ? 1 : on)); go = Math.max(go, i === 1 && t < t1 - 0.1 ? 1 : during(t, t0, t1, 0.15)); way = Math.sign(x1 - x0) * (i === 1 && t < t1 ? 1 : on); }
    }
    cat.group.position.set(x, 0, z);
    cat.group.scale.setScalar(size);
    cat.group.rotation.y = way * 1.02;
    cat.pose(sit, x * (13 / size), go, T);
    cat.settle();
    cat.head.rotation.set(0, -way * 0.62 + 0.08 * Math.sin(T * 0.9), 0.05 * Math.sin(T * 1.3) * sit, 'YXZ');
    look(cat, 'open', '', T);
    gaze(cat, 0, 0);
    return sit;
  },

  tick() {
    if (!showing(this.el)) return;
    const n = Math.min(stepNumber(), this.parts.length) - 1;
    const part = this.parts[n];
    if (!part) return;
    const t = stepSeconds(), T = lessonSeconds();
    const when = part.when[spokenLanguage()] ?? part.when.en;
    this.cast.forEach((g) => { g.visible = false; });
    for (const l of [...Object.values(this.lines), ...(this.list ?? [])]) l.group.visible = false;
    if (this.bigT) this.bigT.visible = this.littleT.visible = false;
    const line = this.lines[part.words?.join(' ')];
    this[`play_${part.act}`]?.(t, T, when, line);
  },

  /* when: { few, whole, read: [seconds] } */
  play_hello(t, T, when, line) {
    const { girl, boy } = this;
    const snap = ramp(t, when.whole, when.whole + 0.5);
    [girl, boy].forEach((who, i) => {
      const s = i ? 1 : -1;
      stand(who, s * 1.12, 0, -s * 0.3, 1.12);
      const hi = during(t, -1, when.few - 0.1, 0.35);
      wave(who, i, hi, T);
      const cheer = during(t, when.whole + 0.4, 99, 0.35);
      // Both look up at the words; then at the cat, and clap.
      const up = during(t, when.few - 0.1, when.whole + 0.6, 0.3);
      who.head.rotation.set(-0.3 * up + 0.05 * cheer, -s * (0.3 * up + 0.2 * cheer), 0);
      gaze(who, -s * 0.8 * (up + cheer), 0.8 * up);
      const clap = 0.035 + 0.075 * Math.abs(Math.sin(T * 6.5 + i));
      who.arms.forEach((a, j) => a.to.lerp(B.set((j ? 1 : -1) * clap, 0.5, 0.24), cheer));
      bob(who, 0.012, T, 4);
      look(who, cheer > 0.5 && (T * 0.4 + i * 0.5) % 1 < 0.5 ? 'happy' : 'open', 'laugh', T);
      settle(who);
    });
    if (line) {
      this.read(line, [when.read, when.read.map((s) => s + 2.4)], t, true);
      // Mixed up and tilted at first, each drifting by itself; then all three in one line.
      const LOOSE = [[0.98, 0.14, -0.2], [0.0, -0.06, 0.16], [-1.0, 0.12, 0.2]];
      line.words.forEach((w, i) => {
        const [x, y, turn] = LOOSE[i], inn = pop(t, when.few + i * 0.2, 0.4);
        const loose = 1 - snap;
        w.group.visible = inn > 0.01;
        w.group.scale.multiplyScalar(Math.max(0.01, inn) * (1 + 0.045 * bell(t, when.whole + 0.35, when.whole + 0.75)));
        w.group.position.x = mix(w.home, x / line.em + 0.05 * Math.sin(T * 1.7 + i * 2), loose);
        w.group.position.y += loose * (y / line.em + 0.05 * Math.sin(T * 2.1 + i * 1.4)) + 0.8 * (1 - clamp01(inn));
        w.group.rotation.z = loose * (turn + 0.06 * Math.sin(T * 1.9 + i));
      });
    }
    if (t > when.whole - 0.2) {
      this.catWalks(t, T, [[when.whole - 0.2, -0.62], [when.whole + 0.75, 0]], 0.86 * pop(t, when.whole - 0.2, 0.1), 0.08);
    }
  },

  play_cat(t, T, when, line) {
    if (line) this.read(line, when, t);
    const [v0, v1, v2] = when.map((p) => p[2]);
    const sit = this.catWalks(t, T, [[-0.35, -0.95], [v0 - 0.12, -0.05], [v1 - 1.15, -0.05], [v1 - 0.2, 0.5], [v2 - 1.2, 0.5], [v2 - 0.2, -0.05]], 1.12);
    // Sat down: a pleased little wriggle, her eyes two smiles.
    for (const v of [v0, v1, v2]) if (t > v + 0.45 && t < v + 1.15) look(this.cat, 'happy');
    this.cat.body.scale.set(1 + 0.03 * bell(t, v0 + 0.3, v0 + 0.7), 1 - 0.05 * bell(t, v0 + 0.3, v0 + 0.7) + 0.008 * Math.sin(T * 2.2) * sit, 1);
  },

  /* when: { capital, stop } */
  play_rules(t, T, when, line) {
    this.catWalks(t, T, [[-3, 0.86], [-2, 0.85]], 0.98);
    if (!line) return;
    this.read(line, [], t, true);
    // Said once, and then shown once more in the quiet after the clip.
    const again = Math.max(when.stop + 2.2, 6.7);
    const HOLD = Math.min(1.75, when.stop - when.capital - 0.25);
    const big = Math.max(during(t, when.capital - 0.05, when.capital + HOLD, 0.35), during(t, again, again + 1.35, 0.35));
    const first = Math.max(big, ramp(t, when.capital - 0.05, when.capital + 0.25));
    const dotUp = Math.max(during(t, when.stop - 0.05, when.stop + 1.5, 0.25), during(t, again + 1.5, again + 2.8, 0.25));
    const dotGold = Math.max(dotUp, ramp(t, when.stop - 0.05, when.stop + 0.2));
    // While one letter is spoken of, the others wait in a paler ink.
    const hush = Math.max(big, dotUp);
    for (const w of line.words) if (w.rest) dye(w.rest, INKS[NAVY], INKS.pale, hush);
    dye(line.first, INKS[RED], INKS[GOLD], first);
    line.first.scale.setScalar(1 + 0.22 * big);
    line.first.position.z = 0.05 * big;

    // A big gold T comes down off the tile and stands on the stand, a small t beside it.
    if (big > 0.01) {
      const em = line.em, from = line.first, word = line.words[0].group;
      const x0 = (word.position.x + from.position.x) * em, y0 = this.page.position.y + (word.position.y + from.position.y) * em, z0 = this.page.position.z + 0.06;
      const size = mix(em, 1.12, big);
      this.bigT.visible = true;
      this.bigT.scale.setScalar(size);
      this.bigT.position.set(mix(x0, -0.72, big), mix(y0, 0.01, big), mix(z0, 0.05, big));
      this.bigT.rotation.y = 0.12 * Math.sin(T * 2) * big;
      const small = pop(big, 0.55, 0.45);
      this.littleT.visible = small > 0.02;
      this.littleT.scale.setScalar(Math.max(0.01, 0.62 * small));
      this.littleT.position.set(-0.13, 0.01, 0.08);
    }
    // The full stop grows on its line, turns gold and bounces once.
    dye(line.stop, INKS[RED], INKS[GOLD], dotGold);
    const hop = bell(t, when.stop + 0.2, when.stop + 0.75) + bell(t, again + 1.75, again + 2.3);
    line.stop.scale.set(1 + 1.6 * dotUp, 1 + 1.6 * dotUp, 1); // rounder, not longer: it stays a dot
    line.stop.position.set(line.stopHome.x + 0.2 * dotUp, line.stopHome.y + 0.42 * hop, line.stopHome.z + 0.14 * dotUp);
    // The cat looks at whichever it is.
    this.cat.head.rotation.set(-0.12 * dotUp, -0.55 * big, 0, 'YXZ');
    gaze(this.cat, -0.9 * big - 0.3 * dotUp, 0.9 * dotUp + 0.2 * big);
    if (hush < 0.2 && t > again + 2.6) look(this.cat, 'happy');
  },

  play_bird(t, T, when, line) {
    if (line) this.read(line, when, t);
    const { girl, bird } = this;
    // The bird is down at each "bird", and up and round again before the next.
    const land = when.map((p) => p[3] + 0.05);
    const LAND = [0.62, 0, 0.08];
    let x = LAND[0], y = 0, air = 0, beat = 0;
    const flights = [[-0.9, land[0], 1], [land[1] - 1.75, land[1], 0], [land[2] - 1.75, land[2], 0]];
    for (const [from, to, first] of flights) {
      if (t < from || t > to + 0.15) continue;
      const u = clamp01((t - from) / (to - from));
      beat = during(t, from, to + 0.12, 0.12);
      if (first) { air = 1 - smooth(u); x = LAND[0] + 0.75 * air; y = 0.75 * air; } else { air = Math.sin(Math.PI * u) ** 0.7; x = LAND[0] + 0.3 * Math.sin(TAU * u); y = 0.4 * air; }
    }
    bird.group.visible = true;
    bird.group.position.set(x, y, LAND[2]);
    bird.group.scale.setScalar(0.98);
    bird.group.rotation.set(0, -0.32, -0.25 * air * (t < land[0] ? 1 : 0));
    bird.wings.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.z = s * (0.12 + beat * (1.25 + 0.75 * Math.sin(T * 24))); });
    bird.legs.scale.y = 1 - 0.5 * beat;
    const hop = beat < 0.1 ? Math.max(0, Math.sin(T * 2.6)) * 0.018 : 0;
    bird.body.position.y = hop;
    bird.head.rotation.set(0, 0.25 * Math.sin(T * 1.3) * (1 - beat), 0.14 * Math.sin(T * 1.9) * (1 - beat));
    look(bird, 'open', '', T);
    gaze(bird, 0, 0);

    // She looks for it under her hand, then points.
    stand(girl, -0.62, 0, 0.42, 1.25);
    let shade = 0, aim = 0;
    when.forEach((p, i) => {
      const next = when[i + 1];
      shade = Math.max(shade, during(t, i ? p[0] - 0.7 : -1, p[3] + 0.02, 0.22));
      aim = Math.max(aim, during(t, p[3] - 0.08, next ? next[0] - 0.8 : 99, 0.22));
    });
    girl.arms[0].to.lerp(B.set(-0.155, 0.9, 0.15), shade);
    girl.arms[0].bend.set(-1, -0.1, 0);
    point(girl, 1, x, y + 0.42, LAND[2], aim);
    girl.arms[1].bend.set(0.3, -1, 0);
    girl.head.rotation.set(-0.12 * air - 0.05, 0.16, 0);
    gaze(girl, 0.9, -0.2 + 0.9 * air);
    bob(girl, 0.012, T);
    look(girl, 'open', aim > 0.4 ? 'laugh' : 'smile', T);
    settle(girl);
  },

  play_boy(t, T, when, line) {
    if (line) this.read(line, when, t);
    const boy = this.boy;
    // Across to the right, back to the left, and across again; on the spot in between.
    const FAR = 1.12, [v0, v1, v2] = when.map((p) => p[1]);
    const legs = [[-0.25, Math.max(1.5, v0 + 1.05), -FAR, FAR], [v1 - 0.25, v1 + 1.35, FAR, -FAR], [v2 - 0.25, v2 + 1.35, -FAR, FAR]];
    let x = -FAR, way = 1, speed = 0;
    for (const [from, to, a, b] of legs) {
      if (t < from) { const near = ramp(t, from - 0.35, from); way = mix(way, Math.sign(b - a), near); break; }
      const u = clamp01((t - from) / (to - from));
      x = mix(a, b, u * 0.6 + smooth(u) * 0.4);
      way = Math.sign(b - a);
      speed = during(t, from, to, 0.2);
    }
    stand(boy, x, 0.02, way * mix(0.75, 1.12, speed), 1.18);
    run(boy, T * 11.5, mix(0.72, 1, speed));
    boy.head.rotation.set(-0.12, -way * mix(0.45, 0.6, speed), 0);
    look(boy, 'open', 'laugh', T);
    settle(boy);
  },

  play_sun(t, T, when, line) {
    if (line) this.read(line, when, t);
    const { girl, sun, fan } = this;
    // Up it comes from behind the stand at "sun"; at each "hot" it swells and glows.
    const rise = 0.35 * clamp01((t + 0.3) / 0.5) + 0.65 * ramp(t, when[0][1] - 0.2, when[0][3] + 0.15);
    let hot = 0;
    when.forEach((p, i) => { hot = Math.max(hot, during(t, p[3] - 0.05, when[i + 1] ? when[i + 1][1] - 0.4 : 99, 0.3)); });
    const throb = hot * (0.5 + 0.5 * Math.sin(T * 5));
    sun.group.visible = true;
    sun.group.position.set(0.72, mix(-0.5, 0.7, rise), -0.32);
    sun.group.scale.setScalar(1 + 0.1 * hot + 0.05 * throb);
    sun.rays.rotation.z = T * 0.35;
    sun.rays.scale.setScalar(1 + 0.09 * throb);
    sun.light.scale.setScalar(1.5 + 0.7 * hot + 0.16 * throb);
    sun.light.material.opacity = 0.35 + 0.5 * hot;
    look(sun, 'open', hot > 0.5 ? 'laugh' : 'smile', T);
    gaze(sun, -0.6, 0);

    stand(girl, -0.55, 0.05, 0.22, 1.25);
    const cool = ramp(t, when[0][3] - 0.1, when[0][3] + 0.3), wipe = Math.max(...when.slice(1).map((p) => during(t, p[1] - 0.2, p[3] + 0.35, 0.25)));
    // The fan is in her right hand, beside her cheek and never before her face.
    const flap = Math.sin(T * 9.5) * cool;
    const hand = B.set(-0.3 + 0.02 * flap, 0.6, 0.12);
    girl.arms[0].to.lerp(hand, mix(0.25, 1, cool));
    girl.arms[0].bend.set(-0.6, -1, 0);
    // Her other hand goes to her brow as the line is read again.
    girl.arms[1].to.lerp(A.set(0.155, 0.9, 0.15), wipe);
    girl.arms[1].bend.set(1, -0.3, 0);
    fan.visible = true;
    girl.group.updateMatrixWorld(true);
    fan.position.copy(girl.arms[0].to).applyAxisAngle(A.set(0, 1, 0), girl.group.rotation.y).multiplyScalar(1.25).add(girl.group.position);
    fan.position.z += 0.05;
    fan.scale.setScalar(1.25);
    fan.rotation.set(0, 0.35 + 0.75 * flap, 0.12 - 0.12 * flap);
    girl.head.rotation.set(-0.04, 0.12 * (1 - cool), 0.1 * cool);
    gaze(girl, 0.8 * (1 - cool) + 0.5 * wipe, 0.5);
    bob(girl, 0.01, T, 3);
    look(girl, cool > 0.6 && wipe < 0.3 && (T * 0.35) % 1 < 0.45 ? 'happy' : 'open', 'laugh', T);
    settle(girl);
  },

  play_ball(t, T, when, line) {
    if (line) this.read(line, when, t);
    const { girl, boy } = this;
    // To and fro all through the step; the first throw is at "play".
    const EVERY = 1.35, FLY = 0.78, start = when[0][1] - 0.05;
    const throws = Math.floor((t - start) / EVERY), u = (t - start) / EVERY - throws;
    const from = ((throws % 2) + 2) % 2; // 0: the boy throws
    const fly = t < start ? 0 : clamp01((u * EVERY) / FLY);
    const HOLD = 0.62;
    const players = [boy, girl];
    const hold = (i) => { const s = i ? 1 : -1; return [s * (HOLD - 0.02), 0.72]; };
    players.forEach((who, i) => {
      const s = i ? 1 : -1;
      stand(who, s * 1.02, 0, -s * 0.72, 1.22);
      const mine = t < start ? i === 0 : fly < 1 ? false : from !== i;
      const throwing = t >= start && from === i ? 1 - ramp(u * EVERY, 0.05, 0.5) : 0;
      const reach = mine || (from !== i && t >= start) ? 1 : throwing;
      const [hx] = hold(i);
      const lift = throwing * 0.24 * Math.sin(Math.PI * clamp01((u * EVERY) / 0.5));
      who.arms.forEach((a, j) => {
        const side = j ? 1 : -1;
        const to = toBody(who, hx, 0.66 + lift, 0.06, new THREE.Vector3());
        to.x += side * 0.095;
        a.to.lerp(to, Math.max(0.55, reach));
        a.bend.set(side, -0.8, -0.2);
      });
      who.head.rotation.set(-0.12 * Math.sin(Math.PI * fly), s * 0.22, 0);
      gaze(who, -s * 0.7, 0.3 * Math.sin(Math.PI * fly));
      // A small spring as the ball leaves the hands, and as it comes in.
      const jump = throwing > 0 ? 0.05 * bell(u * EVERY, 0, 0.4) : from !== i ? 0.045 * bell(u * EVERY, FLY - 0.2, FLY + 0.25) : 0;
      who.group.position.y = jump;
      bob(who, 0.01, T, 4);
      look(who, 'open', 'laugh', T);
      settle(who);
    });
    const [x0, y0] = hold(from), [x1, y1] = hold(1 - from);
    this.ball.visible = true;
    this.ball.position.set(mix(x0, x1, fly), mix(y0, y1, fly) + 0.4 * Math.sin(Math.PI * fly), 0.13);
    this.ball.rotation.set(0.4, 0, fly * (from ? 5 : -5) + 0.5);
  },

  play_camel(t, T, when, line) {
    if (line) this.read(line, when, t);
    const who = this.camel;
    const x = -0.98 + 1.86 * clamp01(t / 12.2);
    who.group.visible = true;
    who.group.position.set(x, 0, 0);
    who.group.scale.setScalar(0.98);
    who.group.rotation.y = 1.2;
    who.walk(T * 4.6, 1, T);
    who.head.rotation.y = -0.78 + 0.08 * Math.sin(T * 1.1);
    look(who, 'open', '', T);
    gaze(who, 0, 0);
  },

  /* when: { capital, stop, well } */
  play_list(t, T, when) {
    const { girl, boy, cat, bird, camel } = this;
    const well = during(t, when.well - 0.05, 99, 0.35);
    const caps = during(t, when.capital - 0.05, when.stop - 0.15, 0.22), dots = during(t, when.stop - 0.05, when.well - 0.05, 0.22);
    (this.list ?? []).forEach((l, i) => {
      const k = pop(t, -0.25 + i * 0.05, 0.3);
      l.group.visible = k > 0.01;
      l.group.scale.setScalar(Math.max(0.001, l.em * k));
      l.group.position.copy(l.home);
      l.group.position.y += 0.012 * well * Math.sin(T * 5 + i);
      for (const w of l.words) if (w.rest) dye(w.rest, INKS[NAVY], INKS.pale, Math.max(caps, dots) * 0.8);
      dye(l.first, INKS[RED], INKS[GOLD], Math.max(caps, well));
      l.first.scale.setScalar(1 + 0.3 * caps * (1 + 0.1 * Math.sin(T * 7)));
      l.first.position.z = 0.1 * caps;
      dye(l.stop, INKS[RED], INKS[GOLD], Math.max(dots, well));
      l.stop.scale.set(1 + 1.3 * dots, 1 + 1.3 * dots, 1);
      l.stop.position.set(l.stopHome.x + 0.15 * dots, l.stopHome.y + 0.3 * (bell(t, when.stop + 0.12, when.stop + 0.62) + 0.5 * bell(t, when.stop + 0.62, when.stop + 1)), l.stopHome.z + 0.1 * dots);
    });

    // Everyone from the six sentences in a row under them, in the order they came.
    const up = 1 - well;
    this.catWalks(t, T, [[-3, -1.27], [-2, -1.26]], 0.72, 0.1);
    cat.front[0].to.lerp(A.set(-0.4 + 0.05 * Math.sin(T * 8), 0.66, 0.16), well);
    cat.front[0].bend.set(-1, -0.4, 0);
    cat.settle();
    cat.head.rotation.set(-0.2 * up, 0.2 * up, 0.08 * Math.sin(T * 2) * well, 'YXZ');

    bird.group.visible = true;
    bird.group.position.set(-0.77, 0.05 * Math.abs(Math.sin(T * 4)) * well, 0.12);
    bird.group.rotation.set(0, 0.15, 0);
    bird.group.scale.setScalar(0.8);
    bird.body.position.y = 0;
    bird.legs.scale.y = 1;
    bird.wings.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.z = s * (0.12 + (i ? 0.25 : 1) * well * (1.9 + 0.4 * Math.sin(T * 9))); });
    bird.head.rotation.set(-0.25 * up, 0.1 * Math.sin(T * 1.5), 0.1 * Math.sin(T * 2) * well);
    look(bird, well > 0.5 && (T * 0.4) % 1 < 0.4 ? 'happy' : 'open', '', T);
    gaze(bird, 0, 0.8 * up);

    [[boy, -0.29, 0], [girl, 0.24, 1]].forEach(([who, x, i]) => {
      stand(who, x, 0.04, 0, 0.98);
      wave(who, i, well, T);
      who.head.rotation.set(-0.26 * up, 0, 0.05 * Math.sin(T * 2.2 + i));
      gaze(who, 0, 0.8 * up);
      bob(who, 0.014, T, 4);
      look(who, well > 0.5 && (T * 0.4 + i * 0.5) % 1 < 0.45 ? 'happy' : 'open', well > 0.2 ? 'laugh' : 'smile', T);
      settle(who);
    });

    camel.group.visible = true;
    camel.group.position.set(1.08, 0, -0.02);
    camel.group.scale.setScalar(0.8);
    camel.group.rotation.y = -0.95;
    camel.walk(T * 5, 0, T);
    // A camel has no hand to wave: it lifts a front foot and nods.
    const foot = camel.legs[0];
    foot.to.lerp(A.set(-0.14, 0.42 + 0.07 * Math.sin(T * 8), 0.5), well);
    bendLimb(foot);
    camel.head.rotation.set(0.14 * Math.sin(T * 5) * well - 0.1 * up, 0.62, 0);
    look(camel, 'open', '', T);
    gaze(camel, 0, 0.6 * up);
  },

  remove() { this.el.removeObject3D('mesh'); },
});
