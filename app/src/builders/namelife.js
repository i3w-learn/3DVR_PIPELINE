/**
 * The page of "Naming words" (tools/build/namingwords.js): a small museum of
 * names on one plain page. One low round stand, a round of light behind it,
 * and four shelves in four colours that are filled one thing at a time.
 *
 * The child is to take away each NAME, and that names come in four KINDS. So
 * every kind has one colour from the first step to the last: a person pink,
 * an animal orange, a place green, a thing blue. The voice says "The teacher
 * is a person. Teacher!" and the page says it with her:
 *
 *   1  the thing comes, big, and does what it does (she writes A B C);
 *   2  "...a person": the round behind it takes the kind's colour, the kind's
 *      tag lights at the top of the round, and that kind's shelf stirs;
 *   3  "Teacher!": the label springs up beside it. Then a small copy of the
 *      thing hops on to its kind's shelf and stays there.
 *
 * On the first step the four shelves stand big in the middle and come one by
 * one as people, animals, places and things are said; on the last they are
 * big again and full, and each thing lights and hops as it is named.
 *
 * When each word is said is measured from the clips, for each language, and
 * told here by the lesson (`plan`). Everything is a sum of the lesson's own
 * clock (lesson-seconds.js), so every headset sees the same, Pause holds it
 * and Back finds the shelves as they were.
 *
 * All of it is made here from simple shapes, in one toy style. The small
 * copies are the big things themselves, melted into one mesh each.
 */

import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2, HALF = Math.PI / 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.3) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** The size of something that springs up at second `at`: over, under, and still. */
const spring = (t, at) => { const u = t - at; return u <= 0 ? 0 : 1 - Math.exp(-6.5 * u) * Math.cos(12 * u); };
/** One hop beginning at second `at`: 0 to 1 and back. */
const hop = (t, at, long = 0.5) => { const u = (t - at) / long; return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u); };

/* -------------------------------------------------- the four kinds -- */

const KINDS = ['person', 'animal', 'place', 'thing'];
const STRONG = { person: '#e8437f', animal: '#ee7a12', place: '#2c9a45', thing: '#1f6fd6' };
const PALE = { person: '#ffcfdf', animal: '#ffdba8', place: '#cbedbf', thing: '#c3dfff' };
const PLAIN = '#fdeccd';
/** The eight, in the order the lesson names them: two of each kind. */
const THINGS = ['teacher', 'doctor', 'cow', 'dog', 'school', 'park', 'bag', 'ball'];
const kindOf = (i) => Math.floor(i / 2);

/* ------------------------------------------------------- where things are -- */

/** The top of the stand, and where the big thing stands on it. */
const TOP = 0.45;
const HERO = { x: -0.22, z: -2.42 };
const ROUND = { x: -0.33, y: 1.74, z: -3.62, r: 1.98 };
const TAG = { x: -0.31, y: 3.2, z: -3.5 };
/** A label's left edge, its middle, and its depth. */
const LABEL = { left: 0.87, y: 1.66, z: -2.3 };
/** The shelves down the side, and the shelves big in the middle: each one's place and size. */
const SIDE = [155, 262, 369, 476].map((py) => ({ x: -2.27, y: 1.25 + ((360 - py) * 2.6) / 437, z: -2.6, s: 1.03 }));
const MIDDLE = [[-1, 238], [1, 238], [-1, 447], [1, 447]].map(([s, py]) => ({ x: s * 0.99, y: 1.25 + ((360 - py) * 2.5) / 437, z: -2.5, s: 1.88 }));
/** Who sets off after whom when they travel: the two that go furthest first, so none runs into another. */
const AFTER = [0.15, 0, 0.3, 0.1];
/** A shelf, in its own measure: 1 wide. */
const SHELF = { h: 0.6, board: 0.13, deep: 0.15 };

/* ------------------------------------------------------------ shapes -- */

const part = (geometry, x, y, z, color, turn, shade) => ({ geometry, matrix: place(x, y, z, turn ?? {}), color, shade });
const LIT = [0.84, 1.05];
const ball = (r, x, y, z, color, turn, shade = LIT) => part(r < 0.14 ? new THREE.SphereGeometry(r, 16, 11) : new THREE.SphereGeometry(r, 24, 16), x, y, z, color, turn, shade);
const bead = (r, x, y, z, color, turn, shade) => part(r < 0.03 ? new THREE.SphereGeometry(r, 8, 6) : new THREE.SphereGeometry(r, 12, 8), x, y, z, color, turn, shade);
const cyl = (rt, rb, h, x, y, z, color, turn, shade = [0.9, 1.03], sides = 24) => part(new THREE.CylinderGeometry(rt, rb, h, sides), x, y, z, color, turn, shade);
const slab = (w, h, d, x, y, z, color, turn, shade) => part(new THREE.BoxGeometry(w, h, d), x, y, z, color, turn, shade);
const spun = (outline, x, y, z, color, turn, shade = [0.88, 1.04], sides = 36) => part(new THREE.LatheGeometry(outline.map(([r, h]) => new THREE.Vector2(r, h)), sides), x, y, z, color, turn, shade);
const ring = (R, r, x, y, z, color, turn, arc = TAU) => part(new THREE.TorusGeometry(R, r, 8, 28, arc), x, y, z, color, turn);

/** A round limb from one point to another. */
function limb(from, to, r0, r1, color, shade = LIT) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), way = b.clone().sub(a), long = way.length();
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize());
  const matrix = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), turn, new THREE.Vector3(1, 1, 1));
  return [
    { geometry: new THREE.CylinderGeometry(r1, r0, long, 14, 1, true), matrix, color, shade },
    bead(r0, ...from, color, {}, shade), bead(r1, ...to, color, {}, shade),
  ];
}

/** A rectangle with round corners, standing up, its middle at 0 0. */
function roundRect(w, h, r) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}
/** A soft block: a round-cornered slab with rounded edges, its middle at 0 0 0. */
function block(w, h, d, r, bevel = 0.03) {
  const g = new THREE.ExtrudeGeometry(roundRect(w - bevel * 2, h - bevel * 2, r), { depth: d - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 5 });
  g.translate(0, 0, -(d - bevel * 2) / 2);
  return g;
}
/** A roof seen from the front: `w` wide at the eaves, `h` high, `d` deep, its foot at 0. */
function gable(w, h, d) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 });
  g.translate(0, 0, -d / 2);
  return g;
}

let glossStuff = null;
/** Varnished: wet eyes, a ball, a bag's buckle. */
const gloss = () => (glossStuff ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0, side: THREE.DoubleSide }));

function made(parts, { material = flatMaterial(), cast = true, take = false } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.userData.castShadow = cast;
  mesh.userData.receiveShadow = take;
  return mesh;
}
/** A flat thing of one plain colour that no light changes. */
function plain(geometry, color, more = {}) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false, ...more }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}
const joint = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

let glowMap = null;
function glow(color) {
  if (!glowMap) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d'), g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    glowMap = new THREE.CanvasTexture(canvas);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  s.userData.castShadow = false;
  return s;
}

/** Everything that can be seen in a group, melted into one shape of plain colours, in the group's own measure. */
function melted(group) {
  group.updateMatrixWorld(true);
  const back = new THREE.Matrix4().copy(group.matrixWorld).invert(), m = new THREE.Matrix4(), turn = new THREE.Matrix3();
  const found = [];
  (function walk(o) {
    if (!o.visible) return;
    if (o.isMesh && o.geometry.getAttribute('color')) found.push(o);
    o.children.forEach(walk);
  }(group));
  const total = found.reduce((n, o) => n + o.geometry.getAttribute('position').count, 0);
  const position = new Float32Array(total * 3), normal = new Float32Array(total * 3), color = new Float32Array(total * 3);
  const v = new THREE.Vector3();
  let at = 0;
  for (const o of found) {
    m.multiplyMatrices(back, o.matrixWorld); turn.getNormalMatrix(m);
    const p = o.geometry.getAttribute('position'), n = o.geometry.getAttribute('normal'), c = o.geometry.getAttribute('color');
    for (let i = 0; i < p.count; i += 1, at += 3) {
      v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(position, at);
      v.fromBufferAttribute(n, i).applyMatrix3(turn).normalize().toArray(normal, at);
      v.fromBufferAttribute(c, i).toArray(color, at);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/* ------------------------------------------------------------- words -- */

const SPACING = 0.07, CAP = 0.714;
/** A word's outlines and how wide it is, `cap` metres tall. */
function wordShapes(font, text) {
  const shapes = [], s = 1 / font.unitsPerEm;
  let pen = 0;
  for (const char of text) {
    if (char === ' ') { pen += 0.32 * font.unitsPerEm; continue; }
    const glyph = font.glyphs[char];
    const path = new THREE.ShapePath(), x = (v) => (v + pen) * s;
    for (const c of glyph.commands) {
      if (c[0] === 'M') path.moveTo(x(c[1]), -c[2] * s);
      else if (c[0] === 'L') path.lineTo(x(c[1]), -c[2] * s);
      else if (c[0] === 'Q') path.quadraticCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s);
      else if (c[0] === 'C') path.bezierCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s, x(c[5]), -c[6] * s);
      else path.currentPath?.closePath();
    }
    shapes.push(...path.toShapes(false));
    pen += glyph.advance + SPACING * font.unitsPerEm;
  }
  return shapes;
}
/** A word in solid letters, standing on 0, its middle at 0. `userData.wide` is its width. */
function solidWord(font, text, cap, color) {
  const em = cap / CAP;
  const g = new THREE.ExtrudeGeometry(wordShapes(font, text), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.026, bevelSize: 0.02, bevelSegments: 2, curveSegments: 6 });
  g.computeBoundingBox();
  const b = g.boundingBox, wide = (b.max.x - b.min.x) * em;
  g.translate(-(b.min.x + b.max.x) / 2, 0, 0);
  g.scale(em, em, em);
  // The face is the kind's own colour exactly, as the frame round it is; the sides are that colour in shade.
  const face = new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false });
  const side = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(0.55), fog: false, toneMapped: false });
  const mesh = new THREE.Mesh(g, [face, side]);
  mesh.userData.wide = wide;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}
/** A flat word, its middle at 0 0. */
function flatWord(font, text, cap, color) {
  const g = new THREE.ShapeGeometry(wordShapes(font, text), 8), em = cap / CAP;
  g.computeBoundingBox();
  const b = g.boundingBox, wide = (b.max.x - b.min.x) * em;
  g.translate(-(b.min.x + b.max.x) / 2, -0.27, 0);
  g.scale(em, em, em);
  const mesh = plain(g, color);
  mesh.userData.wide = wide;
  return mesh;
}

const HINDI = 'NameLifeDevanagari';
let hindiFace = null;
const loadHindi = () => (hindiFace ??= new FontFace(HINDI, 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => document.fonts.add(f)).catch((error) => console.error('[namelife] no Devanagari face', error)));
/** A Hindi word, shaped by the browser (its marks and joined letters come out right), `high` metres from line to line. */
function hindiWord(text, high, color) {
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d'), size = 128;
  ctx.font = `${size}px "${HINDI}"`;
  const w = Math.ceil(ctx.measureText(text).width) + 40;
  canvas.width = w; canvas.height = 200;
  ctx.font = `${size}px "${HINDI}"`;
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineJoin = 'round';
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, w / 2, 138); ctx.strokeText(text, w / 2, 138);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const mesh = plain(new THREE.PlaneGeometry((high * w) / 200, high), '#ffffff', { map, transparent: true });
  mesh.userData.wide = (high * w) / 200;
  return mesh;
}

/* ------------------------------------------------------------ people -- */

const INK = '#2a1a14', GOLD = '#f3bd3a';

/** A face on a round head of radius `R` whose middle is `hu` above the neck. */
function face(head, R, hu, { bindi = false } = {}) {
  const f = {}, zAt = (x, y) => Math.sqrt(Math.max(0.0001, R * R - x * x - y * y));
  const piece = (parts) => { const m = made(parts, { cast: false }); head.add(m); return m; };
  const ex = 0.35 * R, ey = 0.06 * R, ez = zAt(ex, ey);
  f.open = joint(head);
  f.open.add(made([-1, 1].map((s) => ball(0.19 * R, s * ex, hu + ey, ez - 0.07 * R, '#ffffff', { sz: 0.55 }, [1, 1])), { cast: false }));
  f.middles = made([-1, 1].flatMap((s) => [
    ball(0.12 * R, s * ex * 0.97, hu + ey - 0.01 * R, ez + 0.022 * R, '#1c1410', { sz: 0.55 }),
    bead(0.04 * R, s * ex * 0.97 + 0.04 * R, hu + ey + 0.04 * R, ez + 0.075 * R, '#ffffff'),
  ]), { cast: false });
  f.open.add(f.middles);
  piece([-1, 1].map((s) => ring(0.16 * R, 0.022 * R, s * ex, hu + ey + 0.2 * R, zAt(ex, ey + 0.34 * R) + 0.004, INK, { rz: 0.7 + s * 0.1 }, HALF * 1.1)));
  const arc = (s, turn, lift) => ({ geometry: new THREE.TorusGeometry(0.13 * R, 0.032 * R, 6, 16, Math.PI), matrix: place(s * ex, hu + ey + lift, ez + 0.02 * R, { rz: turn }), color: INK });
  f.shut = piece([-1, 1].map((s) => arc(s, Math.PI, 0.04 * R)));
  f.happy = piece([-1, 1].map((s) => arc(s, 0, -0.05 * R)));
  const my = -0.34 * R, mz = zAt(0, my) + 0.012 * R;
  f.smile = piece([{ geometry: new THREE.TorusGeometry(0.22 * R, 0.034 * R, 6, 20, Math.PI), matrix: place(0, hu + my + 0.06 * R, mz - 0.01 * R, { rz: Math.PI }), color: '#8a2a1e' }]);
  f.laugh = piece([
    { geometry: new THREE.CircleGeometry(0.25 * R, 22, Math.PI, Math.PI), matrix: place(0, hu + my + 0.07 * R, mz), color: '#5a1612' },
    { geometry: new THREE.CircleGeometry(0.13 * R, 16, Math.PI, Math.PI), matrix: place(0, hu + my - 0.09 * R, mz + 0.004, { sy: 0.55 }), color: '#f0707c' },
  ]);
  const cx = 0.6 * R, cy = -0.24 * R;
  piece([-1, 1].map((s) => bead(0.12 * R, s * cx, hu + cy, zAt(cx, cy) - 0.055 * R, '#f08a78', { sz: 0.4 })));
  if (bindi) piece([bead(0.05 * R, 0, hu + 0.42 * R, zAt(0, 0.42 * R) - 0.012 * R, '#d0102a', { sz: 0.5 })]);
  f.reach = 0.07 * R; f.ex = ex; f.ey = hu + ey; f.ez = ez;
  return f;
}
function look(who, eyes, mouth) {
  const f = who.face;
  f.open.visible = eyes === 'open'; f.shut.visible = eyes === 'shut'; f.happy.visible = eyes === 'happy';
  f.smile.visible = mouth === 'smile'; f.laugh.visible = mouth === 'laugh';
}
const gaze = (who, side = 0, up = 0) => who.face.middles.position.set(side * who.face.reach, up * who.face.reach * 0.7, 0);

const M = { hip: 0.8, shoulder: 1.17, sx: 0.2, neck: 1.262, R: 0.215, L: 0.32, arm: 0.046, hand: 0.062 };

/** Arms, neck and a head on a body: what the teacher and the doctor share. `hair(R, hu)` and `wear(Y)` give the rest. */
function person({ skin, sleeve, bangles = false, cuff = skin, hair, wear, bindi }) {
  const group = new THREE.Group(), torso = joint(group, 0, M.hip, 0), Y = (y) => y - M.hip;
  torso.add(made([...wear(Y), cyl(M.R * 0.3, M.R * 0.34, 0.09, 0, Y(M.neck), 0, skin)]));
  const head = joint(torso, 0, Y(M.neck), 0), R = M.R, hu = R * 0.93;
  head.add(made([
    ball(R, 0, hu, 0, skin, {}, [0.92, 1.04]),
    ...[-1, 1].map((s) => bead(R * 0.2, s * R * 0.98, hu - R * 0.04, 0, skin, { sx: 0.55 })),
    bead(R * 0.075, 0, hu - R * 0.1, R * 0.99, '#cf9264'),
    ...hair(R, hu),
  ]));
  const f = face(head, R, hu, { bindi });
  const arms = [-1, 1].map(() => {
    const up = made([bead(M.arm * 1.4, 0, 0, 0, sleeve), cyl(M.arm * 1.14, M.arm * 1.34, M.L * 0.62, 0, M.L * 0.31, 0, sleeve, {}, undefined, 14), cyl(M.arm, M.arm * 1.04, M.L * 0.42, 0, M.L * 0.79, 0, cuff, {}, undefined, 14), bead(M.arm * 1.02, 0, M.L, 0, cuff)]);
    const lower = [cyl(M.arm * 0.86, M.arm, M.L, 0, M.L / 2, 0, cuff, {}, undefined, 14), bead(M.hand, 0, M.L + M.hand * 0.5, 0, skin)];
    if (bangles) for (const [at, c] of [[0.76, GOLD], [0.84, '#e2352b'], [0.92, GOLD]]) lower.push(ring(M.arm * 0.98, 0.009, 0, M.L * at, 0, c, { rx: HALF }));
    const fore = made(lower);
    torso.add(up, fore);
    return { up, fore };
  });
  const S = [-1, 1].map((s) => new THREE.Vector3(s * M.sx, Y(M.shoulder), 0));
  const who = { group, torso, head, face: f, arms, S, hands: [new THREE.Vector3(), new THREE.Vector3()] };
  look(who, 'open', 'smile');
  return who;
}
const UP = new THREE.Vector3(0, 1, 0);
const _d = new THREE.Vector3(), _v = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Vector3(), _h = new THREE.Vector3(), _w = new THREE.Vector3(), _m = new THREE.Matrix4();
function aim(mesh, from, to) {
  mesh.position.copy(from);
  _d.subVectors(to, from);
  if (_d.lengthSq() > 1e-8) mesh.quaternion.setFromUnitVectors(UP, _d.normalize());
}
/** Put hand `i` (0: on the picture's left, 1: right) at a place measured from the doll's own feet; the elbow finds its place. */
function arm(who, i, x, y, z) {
  const S = who.S[i], L = M.L, side = i ? 1 : -1;
  _v.set(x - S.x, y - M.hip - S.y, z - S.z);
  let far = _v.length();
  const most = 2 * L * 0.998;
  if (far > most) { _v.multiplyScalar(most / far); far = most; }
  _p.set(side * 0.75, -1, -0.3);
  _d.copy(_v).normalize();
  _p.addScaledVector(_d, -_p.dot(_d)).normalize();
  _e.copy(S).addScaledVector(_v, 0.5).addScaledVector(_p, Math.sqrt(Math.max(0, L * L - (far * far) / 4)));
  _h.copy(S).add(_v);
  who.hands[i].copy(_h);
  aim(who.arms[i].up, S, _e);
  aim(who.arms[i].fore, _e, _h);
}
/** Put hand `i` at a place on the stand. */
function reach(who, i, x, y, z) {
  who.group.updateMatrix(); who.torso.updateMatrix();
  _m.multiplyMatrices(who.group.matrix, who.torso.matrix).invert();
  _w.set(x, y, z).applyMatrix4(_m);
  arm(who, i, _w.x, _w.y + M.hip, _w.z);
}
function handOf(who, i, out) {
  who.group.updateMatrix(); who.torso.updateMatrix();
  _m.multiplyMatrices(who.group.matrix, who.torso.matrix);
  return out.copy(who.hands[i]).applyMatrix4(_m);
}
const blinks = (T, seed = 0) => (T + seed) % 3.7 < 0.13;

/*
 * Each of the eight: { group, act(t, T) }. `group` stands on the stand, its
 * foot at 0; `act` puts every joint where it is at second `t` of its step.
 */

/** The teacher: a sari, glasses, a bun, and a small board on which she writes A B C. */
function teacher() {
  const group = new THREE.Group();
  const SARI = '#12908a', LIGHT = '#2bb3a8', BLOUSE = '#f2a51c';
  const who = person({
    skin: '#dfa273', sleeve: BLOUSE, bangles: true, bindi: true,
    hair: (R, hu) => [
      ball(R * 1.045, 0, hu + R * 0.1, -R * 0.17, '#2b1a14'),
      ball(R * 0.5, 0, hu + R * 0.72, -R * 0.78, '#2b1a14'),
      ball(R * 0.16, R * 0.42, hu + R * 0.98, -R * 0.55, '#fff3f6'), ball(R * 0.16, R * 0.16, hu + R * 1.13, -R * 0.52, '#fff3f6'), ball(R * 0.16, -R * 0.14, hu + R * 1.13, -R * 0.52, '#fff3f6'),
      ...[-1, 1].map((s) => bead(R * 0.08, s * R * 1.05, hu - R * 0.3, R * 0.06, GOLD)),
    ],
    wear: (Y) => {
      const rz = 0.6, cy = Y(1.03);
      const parts = [
        spun([[0.285, 0.03], [0.265, 0.45], [0.205, 0.86], [0.185, 0.96]].map(([r, y]) => [r, Y(y)]), 0, 0, 0, SARI),
        spun([[0.292, 0.03], [0.288, 0.11]].map(([r, y]) => [r, Y(y)]), 0, 0, 0, GOLD),
        spun([[0.185, 0.95], [0.2, 1.06], [0.2, 1.13], [0.17, 1.19], [0.1, 1.235], [0.07, 1.25]].map(([r, y]) => [r, Y(y)]), 0, 0, 0, BLOUSE),
        part(new THREE.CylinderGeometry(0.213, 0.213, 0.15, 36, 1, true), 0, cy, 0, LIGHT, { rz }),
        ring(0.085, 0.01, 0, Y(1.235), 0.012, GOLD, { rx: HALF }),
      ];
      for (const s of [-1, 1]) parts.push(part(new THREE.CylinderGeometry(0.2145, 0.2145, 0.018, 36, 1, true), -Math.sin(rz) * 0.075 * s, cy + Math.cos(rz) * 0.075 * s, 0, GOLD, { rz }));
      // The folds down the front.
      for (let i = -2; i <= 2; i += 1) parts.push(...limb([i * 0.03, Y(0.88), 0.2], [i * 0.055, Y(0.13), 0.275], 0.013, 0.02, i % 2 ? LIGHT : SARI));
      for (const s of [-1, 1]) parts.push(bead(0.07, s * 0.1, Y(0.035), 0.24, '#8a4a2a', { sy: 0.5, sz: 1.3 }));
      return parts;
    },
  });
  const f = who.face, R = M.R;
  who.head.add(made([
    ...[-1, 1].map((s) => ring(R * 0.265, R * 0.034, s * f.ex, f.ey, f.ez + R * 0.1, '#8d2147')),
    slab(R * 0.2, R * 0.05, R * 0.04, 0, f.ey + R * 0.04, f.ez + R * 0.13, '#8d2147'),
    ...[-1, 1].map((s) => slab(R * 0.03, R * 0.05, R * 0.9, s * R * 0.76, f.ey + R * 0.04, R * 0.42, '#8d2147', { ry: s * 0.36 })),
  ], { cast: false }));
  group.add(who.group);

  const B = { x: 0.44, y: 1.03, w: 0.86, h: 0.66 };
  group.add(made([
    part(block(B.w, B.h, 0.05, 0.05, 0.015), B.x, B.y, -0.03, '#c98a4b', {}, [0.9, 1.05]),
    part(block(B.w - 0.1, B.h - 0.1, 0.03, 0.03, 0.008), B.x, B.y, 0.0, '#1f5b4a', {}, [0.95, 1.05]),
    slab(B.w * 0.7, 0.03, 0.07, B.x, B.y - B.h / 2 - 0.01, 0.03, '#a86c34'),
    ...[-1, 1].flatMap((s) => limb([B.x + s * 0.36, 0.02, 0.05], [B.x + s * 0.24, 1.38, -0.07], 0.024, 0.02, '#a86c34')),
    ...limb([B.x, 0.02, -0.3], [B.x, 1.3, -0.08], 0.022, 0.02, '#8c5828'),
  ]));
  // A, B and C, dot after dot along the way a hand writes them.
  const strokes = { A: [], B: [], C: [] }, line = (list, a, b) => { for (let i = 0; i <= 14; i += 1) list.push([lerp(a[0], b[0], i / 14), lerp(a[1], b[1], i / 14)]); };
  line(strokes.A, [-0.09, -0.16], [0, 0.16]); line(strokes.A, [0, 0.16], [0.09, -0.16]); line(strokes.A, [-0.055, -0.045], [0.055, -0.045]);
  line(strokes.B, [-0.07, 0.16], [-0.07, -0.16]);
  for (const [cy, rx, ry] of [[0.08, 0.12, 0.08], [-0.08, 0.145, 0.08]]) for (let i = 0; i <= 18; i += 1) { const a = HALF - (i / 18) * Math.PI; strokes.B.push([-0.07 + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
  for (let i = 0; i <= 30; i += 1) { const a = 0.85 + (i / 30) * (TAU - 1.7); strokes.C.push([0.02 + 0.115 * Math.cos(a), 0.16 * Math.sin(a)]); }
  const letters = [['A', -0.245, '#ffffff', 0.7], ['B', 0.01, '#ffe06a', 2.0], ['C', 0.25, '#ffb0c9', 3.4]].map(([key, dx, color, from]) => {
    const list = strokes[key], mesh = made(list.map(([x, y]) => part(new THREE.SphereGeometry(0.018, 6, 4), B.x + dx + x, B.y + y, 0.018, color, { sz: 0.5 })), { cast: false });
    return { mesh, list, from, long: 1.05, dx, per: mesh.geometry.getAttribute('position').count / list.length };
  });
  letters.forEach((l) => group.add(l.mesh));
  const chalk = made([cyl(0.014, 0.014, 0.09, 0, 0, 0, '#ffffff', { rx: HALF })], { cast: false });
  group.add(chalk);
  const P = new THREE.Vector3();
  const act = (t, T) => {
    const done = ramp(t, 4.5, 4.9);
    let tip = null;
    for (const l of letters) {
      const k = clamp01((t - l.from) / l.long), n = Math.floor(k * l.list.length);
      l.mesh.visible = n > 0;
      l.mesh.geometry.setDrawRange(0, n * l.per);
      if (t < l.from + l.long + 0.3 && !tip) { const [x, y] = l.list[Math.min(l.list.length - 1, n)]; tip = [B.x + l.dx + x, B.y + y]; }
    }
    const walk = track(t, [[0.5, -0.36], [1.7, -0.36], [2.0, -0.3], [3.1, -0.3], [3.4, -0.2], [4.4, -0.2], [4.9, -0.36]]);
    who.group.position.set(walk, 0, 0.06);
    who.group.rotation.y = 0.32 * (1 - done);
    who.torso.position.y = M.hip + 0.03 * Math.abs(Math.sin(T * 3.4)) * done;
    who.torso.rotation.z = -0.05 * (1 - done);
    who.head.rotation.set(0, 0.28 * (1 - done) - 0.45 * during(t, 1.75, 2.2, 0.2) - 0.45 * during(t, 3.05, 3.5, 0.2), 0.05 * Math.sin(T * 1.7));
    gaze(who, 0.7 * (1 - done), 0);
    arm(who, 0, -0.27, 0.74 + 0.01 * Math.sin(T * 2), 0.14);
    if (tip && done < 0.5) { reach(who, 1, tip[0] - 0.02, tip[1] - 0.02, 0.13); } else {
      // Done: a hand held out to her three letters, and a laugh to the child.
      reach(who, 1, -0.02, 1.0 + 0.03 * Math.sin(T * 3), 0.16);
    }
    handOf(who, 1, P);
    chalk.position.set(P.x + 0.02, P.y + 0.03, P.z - 0.02);
    if (blinks(T)) look(who, 'shut', done > 0.5 ? 'laugh' : 'smile'); else look(who, 'open', done > 0.5 ? 'laugh' : 'smile');
  };
  return { group, act };
}

/** A teddy bear, sitting, a kind face, its foot at 0. About 0.62 tall. */
function teddy() {
  const g = new THREE.Group(), FUR = '#c98848', PALEFUR = '#f3d2a0';
  g.add(made([
    ball(0.17, 0, 0.18, 0, FUR, { sy: 1.08 }), ball(0.12, 0, 0.17, 0.075, PALEFUR, { sy: 1.05 }),
    ...[-1, 1].flatMap((s) => [...limb([s * 0.1, 0.075, 0.06], [s * 0.16, 0.07, 0.2], 0.07, 0.065, FUR), bead(0.045, s * 0.165, 0.075, 0.25, PALEFUR, { sz: 0.4 }), ...limb([s * 0.14, 0.27, 0.02], [s * 0.21, 0.15, 0.1], 0.05, 0.048, FUR)]),
  ]));
  const head = joint(g, 0, 0.33, 0);
  head.add(made([
    ball(0.17, 0, 0.12, 0, FUR), ball(0.085, 0, 0.075, 0.13, PALEFUR, { sy: 0.8, sz: 0.8 }), bead(0.028, 0, 0.105, 0.198, INK, { sx: 1.25 }),
    ...[-1, 1].flatMap((s) => [ball(0.062, s * 0.13, 0.25, -0.01, FUR), bead(0.036, s * 0.13, 0.25, 0.035, PALEFUR), bead(0.023, s * 0.062, 0.15, 0.152, '#1c1410'), bead(0.008, s * 0.062 + 0.008, 0.158, 0.173, '#ffffff'), bead(0.026, s * 0.105, 0.085, 0.128, '#f08a78', { sz: 0.4 })]),
    ring(0.032, 0.006, 0, 0.078, 0.196, '#7a2a1e', { rz: Math.PI, rx: 0.2 }, Math.PI),
  ]));
  return { group: g, head };
}

/** A plus with four even arms, `w` across, in the doctor's green. */
const plus = (w, x, y, z, turn) => [slab(w, w * 0.34, 0.012, x, y, z, '#1f9d4d', turn), slab(w * 0.34, w, 0.012, x, y, z, '#1f9d4d', turn)];

/** The doctor: a white coat, a stethoscope, and a teddy to listen to. */
function doctor() {
  const group = new THREE.Group(), COAT = '#ffffff', SHIRT = '#7cc4ee', TROUSERS = '#34507e';
  const who = person({
    skin: '#d99a6c', sleeve: COAT, cuff: COAT,
    hair: (R, hu) => [
      part(new THREE.SphereGeometry(R * 1.05, 30, 16, 0, TAU, 0, Math.PI * 0.52), 0, hu + R * 0.03, -R * 0.03, '#2b1a14', { rx: -0.42 }, [0.9, 1.4]),
      ball(R * 0.5, -R * 0.2, hu + R * 0.78, R * 0.42, '#2b1a14', { sx: 1.45, sy: 0.5, sz: 0.6, rz: 0.2 }, [0.95, 1.4]),
      ball(R * 0.36, R * 0.48, hu + R * 0.74, R * 0.36, '#2b1a14', { sx: 1.1, sy: 0.55, sz: 0.6, rz: -0.6 }, [0.95, 1.4]),
    ],
    wear: (Y) => [
      ...[-1, 1].flatMap((s) => [cyl(0.088, 0.075, 0.5, s * 0.1, Y(0.32), 0, TROUSERS), bead(0.085, s * 0.105, Y(0.05), 0.045, '#4a2f22', { sy: 0.62, sz: 1.4 })]),
      spun([[0.275, 0.42], [0.262, 0.46], [0.235, 0.7], [0.205, 0.9], [0.2, 1.0], [0.212, 1.1], [0.2, 1.16], [0.15, 1.215], [0.09, 1.24]].map(([r, y]) => [r, Y(y)]), 0, 0, 0, COAT, {}, [0.86, 1.02]),
      // The shirt and tie where the coat is open, its two lapels, its edge and its buttons.
      part(new THREE.ConeGeometry(0.085, 0.2, 3), 0, Y(1.115), 0.172, SHIRT, { rx: Math.PI - 0.12, ry: 0, sz: 0.35 }),
      slab(0.036, 0.15, 0.014, 0, Y(1.125), 0.206, '#e2a21a', { rx: -0.13 }),
      ...[-1, 1].map((s) => slab(0.05, 0.2, 0.016, s * 0.062, Y(1.12), 0.2, '#e6eef5', { rz: s * 0.34, rx: -0.13 })),
      slab(0.008, 0.52, 0.01, 0, Y(0.74), 0.232, '#bccbd8', { rx: -0.12 }),
      ...[0.94, 0.8, 0.66].map((y) => bead(0.013, 0.03, Y(y), 0.206 + (0.94 - y) * 0.12, '#8fa3b5')),
      slab(0.105, 0.11, 0.012, 0.115, Y(0.99), 0.168, '#eaf1f7', { ry: 0.55 }), ...plus(0.075, 0.12, Y(0.99), 0.178, { ry: 0.55 }),
      ...[-1, 1].map((s) => slab(0.12, 0.13, 0.012, s * 0.14, Y(0.64), 0.2, '#eaf1f7', { ry: s * 0.6, rx: -0.1 })),
      ring(0.12, 0.014, 0, Y(1.215), 0.02, '#2f3b4a', { rx: HALF - 0.35 }),
    ],
  });
  group.add(who.group);
  const X = 0.46, SEAT = 0.52, bear = teddy();
  group.add(made([
    cyl(0.27, 0.27, 0.06, X, SEAT - 0.03, 0, '#ffffff', {}, [0.92, 1.02], 36), cyl(0.275, 0.275, 0.022, X, SEAT - 0.05, 0, '#1f9d4d', {}, undefined, 36),
    ...[0.8, 2.35, 3.93, 5.5].flatMap((a) => limb([X + 0.21 * Math.cos(a), 0.02, 0.21 * Math.sin(a)], [X + 0.15 * Math.cos(a), SEAT - 0.06, 0.15 * Math.sin(a)], 0.024, 0.022, '#dfe7ee')),
  ]));
  bear.group.position.set(X, SEAT, 0); bear.group.rotation.y = -0.35; bear.group.scale.setScalar(1.22);
  group.add(bear.group);
  // The stethoscope: the tube from his neck to the round end in his hand, bent anew as he moves.
  const curve = new THREE.CatmullRomCurve3([0, 1, 2, 3].map((i) => new THREE.Vector3(i * 0.1, i * 0.05, 0.3)));
  const shape = () => new THREE.TubeGeometry(curve, 24, 0.017, 7);
  const tube = made([{ geometry: shape(), color: '#2f3b4a' }], { cast: false });
  tube.frustumCulled = false;
  const disc = made([cyl(0.062, 0.062, 0.03, 0, 0, 0, '#aeb9c4', { rx: HALF }), cyl(0.045, 0.045, 0.036, 0, 0, 0, '#5b6b7b', { rx: HALF })]);
  group.add(tube, disc);
  const P = new THREE.Vector3(), N = new THREE.Vector3();
  const act = (t, T) => {
    const lean = during(t, 0.5, 4.9, 0.6), press = 0.5 + 0.5 * Math.sin(T * 4.4), done = ramp(t, 4.9, 5.4);
    who.group.position.set(-0.3, 0, 0.02);
    who.group.rotation.y = 0.42 * lean;
    who.torso.position.y = M.hip + 0.03 * Math.abs(Math.sin(T * 3.4)) * done;
    who.torso.rotation.set(0.1 * lean, 0, -0.08 * lean);
    who.head.rotation.set(0.12 * lean, 0.18 * lean - 0.5 * during(t, 2.0, 3.0, 0.3) * lean, 0.06 * Math.sin(T * 1.6));
    gaze(who, 0.8 * lean, -0.6 * lean);
    arm(who, 0, -0.3, 0.76, 0.12);
    reach(who, 1, lerp(0.06, X - 0.13, lean), lerp(0.95, SEAT + 0.3, lean), 0.24 - 0.02 * press * lean);
    handOf(who, 1, P);
    disc.position.set(P.x + 0.065, P.y - 0.01, P.z - 0.015);
    disc.rotation.y = 0.5;
    who.torso.updateMatrix();
    N.set(-0.02, 1.17 - M.hip, 0.13).applyMatrix4(_m.multiplyMatrices(who.group.matrix, who.torso.matrix));
    curve.points[0].copy(N);
    curve.points[1].set(N.x + 0.0, N.y - 0.26, N.z + 0.16);
    curve.points[2].set(lerp(N.x, disc.position.x, 0.45), Math.min(N.y, disc.position.y) - 0.13, N.z + 0.2);
    curve.points[3].copy(disc.position);
    const g = shape(), flat = g.toNonIndexed(), to = tube.geometry;
    to.getAttribute('position').copy(flat.getAttribute('position')).needsUpdate = true;
    to.getAttribute('normal').copy(flat.getAttribute('normal')).needsUpdate = true;
    g.dispose(); flat.dispose();
    bear.group.scale.set(1.22 * (1 + 0.025 * press * lean), 1.22 * (1 - 0.015 * press * lean + 0.05 * hop(t % 0.6, 0, 0.6) * done), 1.22);
    bear.head.rotation.set(0, 0, 0.12 * Math.sin(T * 2.2));
    look(who, blinks(T, 1) ? 'shut' : 'open', t > 2 ? 'laugh' : 'smile');
  };
  return { group, act };
}

/* ----------------------------------------------------------- animals -- */

/** An animal's eye: white, a big dark middle, a spark of light. */
const eye = (r, side) => made([
  ball(r, 0, 0, 0, '#ffffff', {}, [0.95, 1]), ball(r * 0.68, side * r * 0.2, 0, r * 0.5, '#1b1612'), bead(r * 0.24, side * r * 0.34 + r * 0.05, r * 0.32, r * 1.02, '#ffffff'),
], { material: gloss(), cast: false });

/** The cow: white with brown patches, a pink nose, small horns, a bell. She chews, and she moos at second `moo`. */
function cow(moo) {
  const group = new THREE.Group(), body = joint(group), WHITE = '#fffaf0', BROWN = '#8a5432', PINK = '#f7a9a4', HOOF = '#5b4034';
  body.add(made([
    ball(0.31, 0, 0.74, -0.05, WHITE, { sz: 1.75 }), ball(0.3, 0, 0.75, 0.26, WHITE), ball(0.305, 0, 0.75, -0.36, WHITE),
    ball(0.2, 0.17, 0.86, -0.02, BROWN, { sx: 0.8, sy: 0.85, sz: 1.15 }), ball(0.2, -0.17, 0.84, 0.05, BROWN, { sx: 0.8, sz: 1.3 }), ball(0.19, 0.13, 0.8, -0.5, BROWN, { sx: 0.95, sy: 1.1 }), ball(0.16, -0.15, 0.72, -0.5, BROWN),
    ball(0.13, 0, 0.47, -0.28, PINK, { sy: 0.8 }), ...[-1, 1].flatMap((s) => [bead(0.026, s * 0.05, 0.375, -0.22, PINK, { sy: 1.4 }), bead(0.026, s * 0.05, 0.375, -0.33, PINK, { sy: 1.4 })]),
    ...limb([0, 0.86, 0.36], [0, 1.08, 0.55], 0.19, 0.15, WHITE),
    ring(0.178, 0.026, 0, 0.98, 0.47, '#d8322c', { rx: -0.85 }),
    cyl(0.028, 0.06, 0.085, 0, 0.79, 0.62, GOLD, {}, [0.85, 1.1]), bead(0.022, 0, 0.74, 0.62, '#9a6a14'),
  ]));
  const legs = [[0.17, 0.27], [-0.17, 0.27], [0.17, -0.38], [-0.17, -0.38]].map(([x, z], i) => {
    const leg = joint(body, x, 0.56, z);
    leg.add(made([ball(0.13, 0, 0, 0, WHITE, { sx: 0.85, sy: 1.2 }), cyl(0.09, 0.082, 0.44, 0, -0.24, 0, WHITE), cyl(0.09, 0.1, 0.11, 0, -0.505, 0, HOOF, {}, [0.9, 1.1])]));
    return leg;
  });
  const tail = joint(body, 0, 0.92, -0.65), tail2 = joint(tail, 0, -0.27, -0.09);
  tail.add(made(limb([0, 0, 0], [0, -0.27, -0.09], 0.034, 0.028, WHITE)));
  tail2.add(made([...limb([0, 0, 0], [0, -0.2, 0], 0.028, 0.022, WHITE), ball(0.066, 0, -0.27, 0, BROWN, { sy: 1.7 })]));
  const head = joint(body, 0, 1.12, 0.58);
  head.rotation.order = 'YXZ';
  head.add(made([
    ball(0.235, 0, 0.12, 0.05, WHITE, { sy: 1.02 }), ball(0.14, 0.125, 0.19, 0.1, BROWN, { sx: 0.95, sy: 1.15 }),
    ball(0.165, 0, 0.005, 0.22, PINK, { sx: 1.2, sy: 0.74, sz: 0.92 }), ...[-1, 1].map((s) => bead(0.026, s * 0.075, 0.045, 0.36, '#a04a50', { sy: 1.2, sz: 0.6 })),
    ring(0.085, 0.009, 0, -0.005, 0.362, '#a04a50', { rz: Math.PI, rx: 0.35 }, Math.PI),
    ball(0.1, 0, 0.32, 0.03, BROWN, { sx: 1.15, sy: 0.6 }), ball(0.05, 0, 0.305, 0.13, BROWN, { sy: 0.8 }),
    ...[-1, 1].flatMap((s) => [
      ...limb([s * 0.115, 0.31, 0], [s * 0.185, 0.4, 0], 0.04, 0.03, '#f1dfb4'), ...limb([s * 0.185, 0.4, 0], [s * 0.175, 0.48, 0.01], 0.03, 0.012, '#e9d29c'),
      bead(0.04, s * 0.19, 0.07, 0.185, '#ffb9b2', { sz: 0.4, sx: 0.8 }),
    ]),
  ]));
  const ears = [-1, 1].map((s) => { const e = joint(head, s * 0.2, 0.22, 0); e.add(made([ball(0.115, s * 0.1, -0.01, 0, s > 0 ? BROWN : WHITE, { sy: 0.52, sz: 0.4, rz: -s * 0.2 }), ball(0.075, s * 0.1, -0.012, 0.024, PINK, { sy: 0.46, sz: 0.4, rz: -s * 0.2 })])); return e; });
  const eyes = [-1, 1].map((s) => { const e = eye(0.058, 0); e.position.set(s * 0.1, 0.165, 0.232); head.add(e); return e; });
  const lids = made([-1, 1].map((s) => ring(0.05, 0.011, s * 0.1, 0.165, 0.282, INK, { rz: Math.PI }, Math.PI)), { cast: false });
  head.add(lids);
  const jaw = joint(head, 0, -0.045, 0.12);
  jaw.add(made([ball(0.13, 0, -0.045, 0.08, '#f39a96', { sx: 1.12, sy: 0.56 }), ball(0.09, 0, -0.012, 0.1, '#c7444f', { sy: 0.4 })]));
  const grass = made([-2, -1, 0, 1, 2].map((i) => part(new THREE.ConeGeometry(0.014, 0.2, 6), 0.15 + 0.05 * Math.abs(i % 2), -0.05 + i * 0.012, 0.3, i % 2 ? '#3fae45' : '#6cc94c', { rz: -1.35 + i * 0.22 })));
  head.add(grass);
  const act = (t, T) => {
    const walk = 1 - ramp(t, 0.75, 1.2), phase = t * 11;
    group.position.x = lerp(-0.75, 0, smooth(t / 1.15));
    legs.forEach((leg, i) => { leg.rotation.x = 0.4 * walk * Math.sin(phase + (i === 0 || i === 3 ? 0 : Math.PI)); });
    body.position.y = 0.02 * walk * Math.abs(Math.sin(phase));
    const call = during(t, moo, moo + 1.7, 0.25), chew = (1 - call) * ramp(t, 0.2, 0.5);
    jaw.position.x = 0.032 * chew * Math.sin(T * 7);
    jaw.position.y = -0.045 - 0.022 * chew * (0.5 + 0.5 * Math.cos(T * 14)) - 0.02 * call;
    jaw.rotation.x = 0.55 * call;
    grass.visible = t < moo - 0.1; grass.rotation.z = 0.1 * Math.sin(T * 7); grass.scale.setScalar(1 - 0.35 * ramp(t, 1, moo));
    head.rotation.set(-0.3 * call + 0.1 + 0.05 * Math.sin(T * 1.6), -0.82, 0.05 * Math.sin(T * 1.3));
    tail.rotation.z = 0.75 * Math.sin(T * 2.7); tail2.rotation.z = 0.75 * Math.sin(T * 2.7 - 0.8);
    ears.forEach((e, i) => { e.rotation.z = (i ? -1 : 1) * (0.1 + 0.25 * Math.max(0, Math.sin(T * 2.1 + i * 0.7)) ** 6); });
    const shut = blinks(T, 2);
    eyes.forEach((e) => { e.visible = !shut; }); lids.visible = shut;
  };
  group.userData.turn = 0.98;
  return { group, act, size: 1.02 };
}

/** The dog: a round brown dog with floppy ears and a red collar. He trots in and wags; he barks at second `bark`. */
function dog(bark) {
  const group = new THREE.Group(), body = joint(group), COAT = '#c47a3c', CREAM = '#fff0d8', EAR = '#74431f';
  body.add(made([
    ball(0.2, 0, 0.56, -0.02, COAT, { sx: 0.96, sz: 1.86 }), ball(0.218, 0, 0.578, 0.21, COAT), ball(0.205, 0, 0.568, -0.26, COAT),
    ball(0.165, 0, 0.535, 0.32, CREAM, { sx: 0.86, sy: 1.12, sz: 0.62 }), ball(0.16, 0, 0.435, 0.02, CREAM, { sx: 0.78, sy: 0.5, sz: 1.9 }),
    ball(0.13, 0.1, 0.66, -0.12, EAR, { sx: 0.8, sz: 1.3 }),
    ...limb([0, 0.66, 0.29], [0, 0.875, 0.405], 0.135, 0.122, COAT),
    ring(0.127, 0.03, 0, 0.79, 0.36, '#e2352b', { rx: -1.05 }), bead(0.036, 0, 0.72, 0.475, '#ffd23f', { sz: 0.6 }),
  ]));
  const legs = [[0.115, 0.25, 0.098], [-0.115, 0.25, 0.098], [0.122, -0.27, 0.128], [-0.122, -0.27, 0.128]].map(([x, z, thigh]) => {
    const leg = joint(body, x, 0.46, z);
    leg.add(made([ball(thigh, 0, -0.02, 0, COAT, { sx: 0.82, sy: 1.15 }), cyl(0.08, 0.07, 0.36, 0, -0.2, 0, COAT), ball(0.088, 0, -0.405, 0.035, CREAM, { sy: 0.62, sz: 1.32 })]));
    return leg;
  });
  const tail = joint(body, 0, 0.67, -0.43), tail2 = joint(tail, 0, 0, -0.2);
  tail.rotation.order = tail2.rotation.order = 'YXZ';
  tail.add(made(limb([0, 0, 0], [0, 0, -0.2], 0.052, 0.044, COAT)));
  tail2.add(made([...limb([0, 0, 0], [0, 0, -0.17], 0.044, 0.034, COAT), bead(0.05, 0, 0, -0.2, CREAM, { sz: 1.3 })]));
  const head = joint(body, 0, 0.86, 0.4);
  head.rotation.order = 'YXZ';
  head.add(made([
    ball(0.225, 0, 0.12, 0.05, COAT, { sy: 0.97 }), ball(0.132, 0, 0.052, 0.24, CREAM, { sx: 1.05, sy: 0.64, sz: 1.3 }), ball(0.05, 0, 0.082, 0.395, '#2b1d17', { sx: 1.15, sy: 0.84, sz: 0.9 }), bead(0.014, 0.018, 0.106, 0.43, '#ffffff'),
    ball(0.088, 0, 0.004, 0.2, '#8a2a36', { sx: 0.9, sy: 0.5, sz: 1.4 }), ball(0.1, -0.12, 0.19, 0.18, EAR, { sx: 0.45, sy: 1.08 }),
  ]));
  const eyes = [-1, 1].map((s) => { const e = eye(0.06, 0); e.position.set(s * 0.108, 0.2, 0.215); head.add(e); return e; });
  const lids = made([-1, 1].map((s) => ring(0.05, 0.012, s * 0.108, 0.2, 0.264, INK, { rz: Math.PI }, Math.PI)), { cast: false });
  head.add(lids);
  const ears = [-1, 1].map((s) => { const e = joint(head, s * 0.175, 0.275, 0); e.add(made([ball(0.105, s * 0.03, -0.15, 0, EAR, { sx: 0.42, sy: 1.6, sz: 0.98 })])); return e; });
  const jaw = joint(head, 0, 0, 0.08);
  jaw.add(made([ball(0.1, 0, -0.04, 0.16, '#f4d9b4', { sx: 0.95, sy: 0.42, sz: 1.42 }), ball(0.066, 0, -0.002, 0.2, '#f5788e', { sx: 0.95, sy: 0.3, sz: 1.5 })]));
  const act = (t, T) => {
    const walk = 1 - ramp(t, 1.0, 1.35), phase = t * 15;
    group.position.x = lerp(-0.85, 0, smooth(t / 1.3));
    legs.forEach((leg, i) => { const at = phase + (i === 0 || i === 3 ? 0 : Math.PI); leg.rotation.x = 0.55 * walk * Math.sin(at); leg.scale.y = 1 - 0.1 * walk * Math.max(0, Math.cos(at)); });
    const barks = Math.max(hop(t, bark, 0.28), hop(t, bark + 0.42, 0.28)), glad = ramp(t, 4.6, 5);
    body.position.y = 0.03 * walk * Math.abs(Math.sin(phase)) + 0.05 * barks + 0.05 * glad * Math.abs(Math.sin(T * 5.5));
    tail.rotation.set(0.85, 0.62 * Math.sin(T * 13) * (0.4 + 0.6 * (1 - walk)), 0); tail2.rotation.set(0.35, 0.5 * Math.sin(T * 13 - 0.9), 0);
    head.rotation.set(-0.16 * barks + 0.03 * Math.sin(T * 2) + 0.27, -0.85 * (1 - walk), 0.17 * during(t, 1.7, 3.1, 0.3) - 0.13 * glad);
    jaw.rotation.x = 0.3 + 0.35 * barks + 0.05 * Math.sin(T * 9);
    ears.forEach((e, i) => { const s = i ? 1 : -1; e.rotation.z = s * (0.2 + 0.3 * barks + 0.1 * walk * Math.sin(phase * 2) + 0.12 * glad * Math.abs(Math.sin(T * 5.5))); });
    const shut = blinks(T, 1.2);
    eyes.forEach((e) => { e.visible = !shut; }); lids.visible = shut;
  };
  group.userData.turn = 0.95;
  return { group, act, size: 1.3 };
}

/* ------------------------------------------------------------ places -- */

/** The school: a bright toy front with ABC over the door and a bell in its little tower, which rings from second `ringing`. */
function school(font, ringing) {
  const group = new THREE.Group(), up = joint(group), WALL = '#ffcf52', MID = '#ffe6a3', ROOF = '#e2503c', FRAME = '#ffffff', PANE = '#58b4ea';
  const parts = [
    slab(1.64, 0.06, 0.66, 0, 0.03, 0.02, '#d9c7a4', {}, [0.95, 1.03]), slab(0.5, 0.045, 0.16, 0, 0.0225, 0.42, '#e9dabb'),
    slab(1.5, 0.62, 0.42, 0, 0.37, -0.03, WALL, {}, [0.92, 1.03]),
    slab(0.58, 0.86, 0.5, 0, 0.49, 0.02, MID, {}, [0.92, 1.03]),
    part(gable(0.74, 0.3, 0.6), 0, 0.92, 0.02, ROOF, {}, [0.9, 1.06]),
  ];
  // The two wings: a red roof that leans back, two windows each.
  for (const s of [-1, 1]) {
    parts.push(slab(0.56, 0.035, 0.36, s * 0.535, 0.765, 0.1, ROOF, { rx: 0.62 }), slab(0.56, 0.035, 0.3, s * 0.535, 0.765, -0.17, ROOF, { rx: -0.62 }), slab(0.56, 0.05, 0.03, s * 0.535, 0.665, 0.235, '#c43f2d'));
    for (const x of [0.405, 0.625]) {
      parts.push(part(block(0.17, 0.27, 0.03, 0.03, 0.008), s * x, 0.4, 0.185, FRAME), slab(0.12, 0.215, 0.012, s * x, 0.4, 0.2, PANE), slab(0.014, 0.215, 0.018, s * x, 0.4, 0.202, FRAME), slab(0.12, 0.014, 0.018, s * x, 0.4, 0.202, FRAME), slab(0.2, 0.03, 0.05, s * x, 0.25, 0.2, FRAME));
    }
    parts.push(ball(0.09, s * 0.7, 0.12, 0.31, '#3da24a'), ball(0.075, s * 0.6, 0.11, 0.33, '#57bb57'), ball(0.07, s * 0.5, 0.1, 0.32, '#3da24a'));
    for (const [dx, dy] of [[0.7, 0.18], [0.62, 0.16], [0.5, 0.14]]) parts.push(bead(0.018, s * dx, dy, 0.39, '#ff6f9d'));
  }
  // The door, its arch and its two leaves.
  parts.push(slab(0.3, 0.38, 0.03, 0, 0.25, 0.275, FRAME), part(new THREE.CircleGeometry(0.15, 24, 0, Math.PI), 0, 0.44, 0.29, FRAME), slab(0.24, 0.36, 0.02, 0, 0.24, 0.29, '#1f8f9c'), part(new THREE.CircleGeometry(0.12, 24, 0, Math.PI), 0, 0.42, 0.302, '#1f8f9c'), slab(0.008, 0.48, 0.012, 0, 0.29, 0.303, '#125e68'), ...[-1, 1].map((s) => bead(0.014, s * 0.03, 0.25, 0.308, GOLD)));
  // The tower the bell hangs in.
  parts.push(slab(0.32, 0.05, 0.3, 0, 1.205, 0.02, MID), ...[-1, 1].flatMap((s) => [-1, 1].map((q) => cyl(0.018, 0.018, 0.27, s * 0.12, 1.36, 0.02 + q * 0.11, FRAME))), part(new THREE.ConeGeometry(0.26, 0.2, 4), 0, 1.585, 0.02, ROOF, { ry: Math.PI / 4 }, [0.9, 1.08]), bead(0.026, 0, 1.7, 0.02, GOLD));
  up.add(made(parts));
  [['A', -0.13, '#e8437f'], ['B', 0, '#1f6fd6'], ['C', 0.125, '#ee7a12']].forEach(([c, x, color]) => {
    const g = new THREE.ExtrudeGeometry(wordShapes(font, c), { depth: 0.12, bevelEnabled: false, curveSegments: 8 });
    g.computeBoundingBox(); g.translate(-(g.boundingBox.min.x + g.boundingBox.max.x) / 2, 0, 0); g.scale(0.19, 0.19, 0.19);
    up.add(made([part(g, x, 0.675, 0.27, color)], { cast: false }));
  });
  const bell = joint(up, 0, 1.475, 0.02);
  bell.add(made([spun([[0.0, -0.01], [0.035, -0.015], [0.052, -0.06], [0.06, -0.12], [0.09, -0.16], [0.085, -0.17], [0, -0.165]], 0, 0, 0, GOLD, {}, [0.8, 1.12], 24), bead(0.026, 0, -0.185, 0, '#9a6a14')], { material: gloss() }));
  const act = (t, T) => {
    const k = t <= 0.15 ? 0.001 : spring(t, 0.15);
    up.scale.set(0.75 + 0.25 * Math.min(1, k), Math.max(0.001, k), 0.75 + 0.25 * Math.min(1, k));
    const loud = during(t, ringing, ringing + 2.8, 0.3);
    bell.rotation.z = (0.09 * Math.sin(T * 3) + 0.7 * loud * Math.sin((t - ringing) * 9)) ;
    up.rotation.z = 0.012 * loud * Math.sin((t - ringing) * 18);
  };
  group.userData.turn = -0.1;
  return { group, act, size: 1.06 };
}

/** The park: a round of grass with a tree, a slide, a bench, and a swing that swings. */
function park() {
  const group = new THREE.Group(), LEAF = '#3fa343', LEAF2 = '#5cbb4c', RED = '#e8483a', YEL = '#ffc22e', BLU = '#2f7fdc', WOOD = '#b77a3f';
  const parts = [
    part(new THREE.CylinderGeometry(1.0, 1.04, 0.07, 56), 0, 0.035, 0, '#86cf5b', { sz: 0.66 }, [0.8, 1.02]),
    ...limb([-0.5, 0.05, -0.22], [-0.47, 0.75, -0.24], 0.08, 0.055, '#8a5a34'), ...limb([-0.48, 0.6, -0.23], [-0.3, 0.82, -0.2], 0.035, 0.03, '#8a5a34'),
    ball(0.3, -0.48, 1.12, -0.24, LEAF, {}, [0.72, 1.12]), ball(0.22, -0.68, 0.96, -0.2, LEAF2, {}, [0.72, 1.12]), ball(0.23, -0.25, 0.98, -0.18, LEAF2, {}, [0.72, 1.12]), ball(0.2, -0.5, 0.93, -0.06, LEAF, {}, [0.76, 1.12]), ball(0.18, -0.38, 1.32, -0.24, LEAF2, {}, [0.76, 1.14]),
    // The bench under it.
    ...[0, 1, 2].map((i) => slab(0.44, 0.022, 0.05, -0.62, 0.25, 0.2 + i * 0.058, WOOD)), ...[0, 1].map((i) => slab(0.44, 0.05, 0.02, -0.62, 0.34 + i * 0.075, 0.165 - i * 0.012, WOOD)),
    ...[-1, 1].flatMap((s) => [slab(0.03, 0.2, 0.17, -0.62 + s * 0.17, 0.15, 0.26, '#4b5563'), slab(0.03, 0.22, 0.025, -0.62 + s * 0.17, 0.33, 0.15, '#4b5563')]),
  ];
  // The slide: a ladder up, a yellow way down to the right.
  const ladder = [
    ...[-1, 1].flatMap((q) => [...limb([0.27, 0.06, -0.2 + q * 0.1], [0.4, 0.86, -0.2 + q * 0.1], 0.02, 0.02, RED), ...limb([0.4, 0.62, -0.2 + q * 0.1], [0.47, 0.06, -0.2 + q * 0.1], 0.018, 0.018, RED), ring(0.075, 0.016, 0.44, 0.8, -0.2 + q * 0.1, RED, {}, Math.PI)]),
    ...[0, 1, 2, 3].map((i) => cyl(0.014, 0.014, 0.2, 0.295 + i * 0.025, 0.18 + i * 0.14, -0.2, YEL, { rx: HALF }, undefined, 10)),
    slab(0.14, 0.025, 0.22, 0.45, 0.63, -0.2, RED),
  ];
  group.add(made(parts));
  const slide = joint(group, 0.03, 0, 0.06);
  slide.scale.set(1.15, 1.2, 1.15);
  slide.add(made(ladder));
  // The way down, bent like a wave: a strip and two edges.
  const path = new THREE.CatmullRomCurve3([[0.5, 0.65], [0.6, 0.55], [0.7, 0.32], [0.78, 0.17], [0.86, 0.13]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const chute = [];
  const pts = path.getPoints(18);
  for (let i = 0; i < 18; i += 1) {
    const a = pts[i], b = pts[i + 1], long = a.distanceTo(b) * 1.15, rz = Math.atan2(b.y - a.y, b.x - a.x);
    chute.push(slab(long, 0.018, 0.19, (a.x + b.x) / 2, (a.y + b.y) / 2, -0.2, YEL, { rz }), ...[-1, 1].map((q) => slab(long, 0.05, 0.018, (a.x + b.x) / 2, (a.y + b.y) / 2 + 0.02, -0.2 + q * 0.1, '#ff9a1f', { rz })));
  }
  slide.add(made(chute));
  // The swing, in front, turned a little so that it is seen to go to and fro.
  const frame = joint(group, 0.02, 0.05, 0.22);
  frame.rotation.y = 0.8;
  frame.scale.setScalar(0.92);
  frame.add(made([...[-1, 1].flatMap((s) => [-1, 1].flatMap((q) => limb([s * 0.24, 0, q * 0.17], [s * 0.2, 0.7, 0], 0.02, 0.018, BLU))), ...limb([-0.23, 0.7, 0], [0.23, 0.7, 0], 0.02, 0.02, BLU)]));
  const seat = joint(frame, 0, 0.7, 0);
  seat.add(made([...[-1, 1].map((s) => cyl(0.007, 0.007, 0.5, s * 0.085, -0.25, 0, '#6b7280', {}, undefined, 8)), part(block(0.23, 0.03, 0.12, 0.01, 0.008), 0, -0.505, 0, RED)]));
  const act = (t, T) => {
    group.position.x = lerp(0.9, 0, smooth(t / 1.0));
    group.scale.setScalar(Math.max(0.001, 0.4 + 0.6 * smooth(t / 0.9)));
    seat.rotation.x = 0.62 * Math.sin(T * 2.6);
  };
  return { group, act, size: 1.02 };
}

/* ------------------------------------------------------------ things -- */

/** The school bag: its flap lifts at second 1, and a book looks out. */
function bag() {
  const group = new THREE.Group(), RED = '#e5433a', DARK = '#b92f2b', YEL = '#ffc22e';
  const W = 0.98, H = 0.98, D = 0.42;
  group.add(made([
    part(block(W, H, D, 0.2, 0.06), 0, H / 2, 0, RED, {}, [0.84, 1.05]),
    part(block(W * 0.72, H * 0.4, 0.16, 0.08, 0.045), 0, 0.27, D / 2 + 0.05, YEL, {}, [0.86, 1.04]),
    slab(W * 0.56, 0.02, 0.012, 0, 0.385, D / 2 + 0.135, '#d8911a'), bead(0.024, 0.14, 0.375, D / 2 + 0.145, '#ffffff'),
    ...[-1, 1].map((s) => part(block(0.13, 0.42, 0.24, 0.05, 0.04), s * (W / 2 + 0.03), 0.28, 0.0, YEL, {}, [0.86, 1.04])),
    // Inside, seen when it is open.
    part(block(W * 0.8, 0.02, D * 0.66, 0.005, 0.004), 0, H + 0.002, 0.02, '#7a1f20'),
    ring(0.13, 0.026, 0, H + 0.04, -D / 2 - 0.0, DARK, {}, Math.PI),
  ]));
  const book = joint(group, 0, 0.5, 0.02);
  book.add(made([
    part(block(0.56, 0.68, 0.11, 0.03, 0.012), 0, 0, 0, '#7b45c9', {}, [0.92, 1.04]), slab(0.52, 0.66, 0.086, 0.018, 0.012, 0, '#fffaf0'), slab(0.05, 0.68, 0.118, -0.262, 0, 0, '#5b2fa0'),
    part(new THREE.CircleGeometry(0.13, 28), 0.02, 0.13, 0.058, '#ffd84a'), ...[-1, 1].map((s) => bead(0.018, 0.02 + s * 0.045, 0.155, 0.06, INK, { sz: 0.3 })), ring(0.05, 0.009, 0.02, 0.125, 0.06, INK, { rz: Math.PI }, Math.PI),
  ]));
  // The flap, hung from the back edge of the top.
  const flap = joint(group, 0, H - 0.03, -D / 2 + 0.05);
  flap.add(made([
    part(block(W * 0.96, D + 0.06, 0.07, 0.05, 0.03), 0, 0.045, D / 2 - 0.02, DARK, { rx: HALF }, [0.9, 1.04]),
    part(block(W * 0.96, 0.46, 0.07, 0.13, 0.03), 0, -0.16, D - 0.005, DARK, {}, [0.88, 1.05]),
    ...[-1, 1].flatMap((s) => [slab(0.075, 0.3, 0.02, s * 0.24, -0.19, D + 0.035, YEL), part(block(0.11, 0.09, 0.03, 0.02, 0.01), s * 0.24, -0.34, D + 0.045, '#f4f1ea')]),
  ]));
  const act = (t, T) => {
    group.position.y = 0.55 * (1 - smooth(t / 0.45)) + 0.07 * hop(t, 0.45, 0.35);
    group.scale.set(1 + 0.05 * hop(t, 0.4, 0.3), Math.max(0.001, smooth(t / 0.3)) * (1 - 0.06 * hop(t, 0.4, 0.3)), 1);
    const open = ramp(t, 0.8, 1.35);
    flap.rotation.x = -2.35 * open - 0.05 * Math.sin(T * 3) * open;
    book.position.y = lerp(0.5, 1.17, ramp(t, 1.15, 1.8)) + 0.03 * Math.sin(T * 3.2) * open - 0.2 * during(t, 3.9, 4.35, 0.2);
    book.rotation.z = 0.07 * Math.sin(T * 2.4) * ramp(t, 1.6, 2);
    book.visible = t > 0.7;
  };
  group.userData.turn = -0.28;
  return { group, act, size: 1.0 };
}

/** The ball: six stripes, bounced in from the side, then rolling to and fro. */
function theBall() {
  const group = new THREE.Group(), R = 0.68, squash = joint(group), roll = joint(squash, 0, R, 0), lean = joint(roll);
  const COLOURS = ['#f0402f', '#ffffff', '#ffc61f', '#ffffff', '#27a35a', '#ffffff'];
  lean.rotation.set(1.05, 0, 0.35);
  lean.add(made([
    ...COLOURS.map((c, i) => part(new THREE.SphereGeometry(R, 12, 32, (i / 6) * TAU, TAU / 6), 0, 0, 0, c)),
    ...[-1, 1].map((s) => part(new THREE.SphereGeometry(R * 1.006, 28, 6, 0, TAU, 0, 0.3), 0, 0, 0, '#f0402f', { rx: s > 0 ? 0 : Math.PI })),
  ], { material: gloss() }));
  const act = (t, T) => {
    // Three bounces, each lower, then it rolls a little each way.
    let y = 0, flat = 0;
    for (const [from, long, high] of [[-0.3, 0.75, 1.0], [0.45, 0.6, 0.5], [1.05, 0.45, 0.24], [1.5, 0.3, 0.09]]) { y = Math.max(y, high * hop(t, from, long)); flat = Math.max(flat, hop(t, from - 0.07, 0.16) * (from > 0 ? 1 : 0)); }
    const x = 1.05 * (1 - smooth(t / 1.8)) + 0.24 * Math.sin((t - 2.6) * 1.9) * ramp(t, 2.6, 3.4);
    group.position.x = x;
    squash.position.y = y;
    squash.scale.set(1 + 0.1 * flat, 1 - 0.16 * flat, 1 + 0.1 * flat);
    roll.rotation.z = -x / R;
    group.visible = t > 0.02;
  };
  return { group, act, size: 1.0 };
}

/** The value at second `t` of a list of [second, value], eased between them. */
function track(t, list) {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i += 1) if (t < list[i][0]) return lerp(list[i - 1][1], list[i][1], smooth((t - list[i - 1][0]) / (list[i][0] - list[i - 1][0])));
  return list[list.length - 1][1];
}

/* -------------------------------------------------------------- the page -- */

/** The language the class is hearing: the folder of the clip the narrator is playing, or else the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}
function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

AFRAME.registerComponent('namelife', {
  schema: {
    /** JSON: { kinds, names, first, last, end, calls, hindi, title } — when each word is said, by language, and the Hindi of each name. */
    plan: { type: 'string', default: '' },
    /** Not the page at all: an empty thing that calls for its own sound at this second of its step. */
    call: { type: 'number', default: -1 },
  },

  init() {
    this.root = new THREE.Group();
    this.el.setObject3D('mesh', this.root);
    if (this.data.call >= 0) return;
    this.plan = JSON.parse(this.data.plan);
    this.ready = false;
    Promise.all([loadOutlines(), loadHindi()]).then(([font]) => { this.build(font); this.ready = true; this.el.emit('model-loaded', { format: 'built', model: this.root }, false); });
  },

  build(font) {
    const { plan, root } = this;

    // The round of light, and the stand.
    this.round = plain(new THREE.CircleGeometry(ROUND.r, 72), PLAIN);
    this.round.position.set(ROUND.x, ROUND.y, ROUND.z);
    this.stand = joint(root, HERO.x, 0, HERO.z - 0.03);
    this.stand.add(made([
      part(new THREE.CylinderGeometry(1.13, 1.17, TOP - 0.06, 64), 0, (TOP - 0.06) / 2, 0, '#eccf9c', { sz: 0.8 }, [0.88, 1.0]),
      part(new THREE.CylinderGeometry(1.16, 1.16, 0.06, 64), 0, TOP - 0.03, 0, '#ffe9c2', { sz: 0.8 }, [0.94, 1.0]),
    ], { take: true }));
    root.add(this.round);

    // The kind's tag, one for each kind, at the top of the round.
    this.tags = KINDS.map((kind) => {
      const g = joint(root, TAG.x, TAG.y, TAG.z), word = flatWord(font, kind, 0.23, '#ffffff'), w = word.userData.wide + 0.4;
      g.add(plain(new THREE.ShapeGeometry(roundRect(w + 0.07, 0.49, 0.24), 10), '#ffffff'), plain(new THREE.ShapeGeometry(roundRect(w, 0.42, 0.21), 10), STRONG[kind]), word);
      g.children[1].position.z = 0.012; word.position.z = 0.024;
      return g;
    });

    // The eight.
    const { cow: moo, dog: bark, school: ringing } = plan.calls;
    this.big = [teacher(), doctor(), cow(moo), dog(bark), school(font, ringing), park(), bag(), theBall()];
    this.places = this.big.map((one) => {
      const holder = joint(root, HERO.x, TOP, HERO.z), turn = joint(holder);
      turn.rotation.y = one.group.userData.turn ?? 0;
      turn.scale.setScalar(one.size ?? 0.97);
      // What walks in crosses the picture whichever way it faces, so it is slid outside the turn.
      const slide = joint(turn);
      slide.add(one.group);
      return holder;
    });

    // Each one's label: the word solid in its kind's colour on a white card with a frame of that colour, its Hindi under it.
    this.labels = THINGS.map((name, i) => {
      const color = STRONG[KINDS[kindOf(i)]], word = solidWord(font, name.toUpperCase(), 0.225, color), hindi = hindiWord(plan.hindi[i], 0.27, '#3a2c28');
      const w = Math.max(word.userData.wide, hindi.userData.wide) + 0.26, h = 0.66, g = joint(root, LABEL.left + w / 2, LABEL.y, LABEL.z), card = joint(g);
      card.add(plain(new THREE.ShapeGeometry(roundRect(w, h, 0.12), 10), color), plain(new THREE.ShapeGeometry(roundRect(w - 0.07, h - 0.07, 0.09), 10), '#fffdf8'), word, hindi);
      card.children[1].position.z = 0.012;
      word.position.set(0, 0.015, 0.02);
      hindi.position.set(0, -0.16, 0.024);
      return g;
    });

    // The shelves, and on each the shadows of the two that will come, the two themselves, and their small names.
    this.small = [];
    this.shelves = KINDS.map((kind, k) => {
      const g = joint(root), { h, board, deep } = SHELF;
      const frame = plain(new THREE.ShapeGeometry(roundRect(1, h, 0.08), 10), STRONG[kind]), back = plain(new THREE.ShapeGeometry(roundRect(0.955, h - 0.045, 0.06), 10), PALE[kind]);
      back.position.z = 0.008;
      const shelf = made([part(block(1.04, board, deep, 0.03, 0.02), 0, -h / 2 + board / 2, deep / 2 - 0.02, '#ffffff', {}, [0.94, 1.03])], { cast: false, material: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }) });
      const word = flatWord(font, kind, 0.075, '#ffffff');
      word.position.set(0, -h / 2 + board / 2 + 0.006, deep - 0.012);
      g.add(frame, back, shelf, word);
      for (const j of [0, 1]) this.small.push(this.smallOne(font, k * 2 + j, g, back.material));
      return { g, back, word, frame, shelf };
    });

    this.title = joint(root, 0, 0, -2.5);
    const words = solidWord(font, 'NAMING WORDS', 0.25, '#6a3fb5'), hindi = hindiWord(plan.title, 0.36, '#4a2c86');
    const w = words.userData.wide + 0.24 + hindi.userData.wide;
    words.position.x = -w / 2 + words.userData.wide / 2;
    hindi.position.set(w / 2 - hindi.userData.wide / 2, 0.1, 0.02);
    this.title.add(words, hindi);
    this.title.position.y = 1.25 + ((360 - 92) * 2.5) / 437;

    this.a = new THREE.Color(); this.b = new THREE.Color(); this.P = new THREE.Vector3(); this.Q = new THREE.Vector3();
  },

  /** The small copy of thing `i` on its shelf: the big one, doing what it does best, melted into one mesh. */
  smallOne(font, i, shelf) {
    const one = this.big[i], kind = KINDS[kindOf(i)];
    one.act([4.2, 3.4, 2.4, 4.9, 5, 5, 3.4, 60][i], 1.0);
    if (i === 7) { one.group.position.x = 0; }
    const holder = this.places[i];
    const at = holder.children[0].children[0];
    const geometry = melted(at), turned = geometry; // in the thing's own measure
    turned.applyMatrix4(new THREE.Matrix4().makeRotationY(holder.children[0].rotation.y));
    turned.computeBoundingBox();
    const b = turned.boundingBox, w = b.max.x - b.min.x, h = b.max.y - b.min.y;
    turned.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
    const item = joint(shelf, i % 2 ? 0.24 : -0.24, -SHELF.h / 2 + SHELF.board, 0.075);
    const mesh = new THREE.Mesh(turned, i > 5 ? gloss() : flatMaterial());
    mesh.userData.castShadow = false;
    const shade = plain(turned, new THREE.Color(PALE[kind]).lerp(new THREE.Color(STRONG[kind]), 0.2));
    const light = glow('#ffffff');
    light.position.set(0, 0.16, -0.1);
    const label = solidWord(font, THINGS[i].toUpperCase(), 0.054, STRONG[kind]);
    label.position.set(0, 0.371, -0.05);
    item.add(light, shade, mesh, label);
    // Its size when the shelf is small at the side, and when it is big in the middle with a name over it.
    return { item, mesh, shade, light, label, w, h, side: Math.min(0.35 / h, 0.45 / w), middle: Math.min(0.29 / h, 0.43 / w), kind };
  },

  /** The noise's own caller: once, at its second, and not for somebody who comes to the step late. */
  call() {
    const late = stepSeconds() - this.data.call;
    if (!showing(this.el) || late < 0) { this.called = false; return; }
    if (this.called) return;
    this.called = true;
    if (late < 0.4) this.el.emit('performer-calls', { id: this.el.id });
  },

  tick() {
    if (this.data.call >= 0) { this.call(); return; }
    if (!this.ready || !showing(this.el)) return;
    const { plan } = this, step = stepNumber(), t = stepSeconds(), T = lessonSeconds();
    const lang = plan.first[spoken()] ? spoken() : 'en', long = plan.lengths[step - 1] ?? 9;
    const n = step - 2, inside = n >= 0 && n < 8;
    const says = inside ? plan.kinds[lang][n] : 0, name = inside ? plan.names[lang][n] : 0;

    /* Where the shelves are: big in the middle on the first step and the last, small at the side between. */
    const LEAVE = long - (step === 9 ? 1.75 : 0.5);
    let big = 0;
    if (step === 1) big = 1 - ramp(t, long - 1.15, long - 0.25);
    else if (step === 9) big = ramp(t, long - 1.25, long - 0.3);
    else if (step >= 10) big = 1;
    this.stand.position.y = -0.62 * big;
    this.stand.visible = big < 0.99;

    /* The round and its tag. */
    const on = inside ? ramp(t, says, says + 0.35) * (1 - ramp(t, LEAVE, LEAVE + 0.45)) : 0;
    this.a.set(PLAIN); if (inside) this.a.lerp(this.b.set(PALE[KINDS[kindOf(n)]]), on);
    this.round.material.color.copy(this.a);
    this.round.scale.setScalar(1 + 0.035 * hop(t, says, 0.5) * (inside ? 1 : 0));
    this.tags.forEach((g, k) => {
      const s = inside && kindOf(n) === k ? spring(t, says) * (1 - ramp(t, LEAVE, LEAVE + 0.3)) : 0;
      g.visible = s > 0.01; g.scale.setScalar(Math.max(0.001, s) * (1 + 0.04 * Math.sin(T * 3)));
    });

    /* The one on the stand, and its label. */
    this.places.forEach((g, i) => {
      const gone = ramp(t, LEAVE, LEAVE + 0.42), here = inside && i === n && gone < 0.99;
      g.visible = here;
      if (!here) return;
      this.big[i].act(t, T);
      // A thing that walks in does so across the picture, not along its own nose.
      const one = this.big[i].group;
      g.position.x = HERO.x + one.position.x; one.position.x = 0;
      g.scale.setScalar(Math.max(0.001, (1 - gone) * Math.min(1, 0.55 + t * 2.2)));
    });
    this.labels.forEach((g, i) => {
      const s = inside && i === n ? spring(t, name) * (1 - ramp(t, LEAVE, LEAVE + 0.3)) : 0;
      g.visible = s > 0.01;
      g.scale.setScalar(Math.max(0.001, s));
      g.position.y = LABEL.y - 0.25 * (1 - Math.min(1, s)) + 0.012 * Math.sin(T * 1.8);
    });

    /* The shelves. */
    const first = plan.first[lang], end = plan.end[lang], named = plan.last[lang];
    this.shelves.forEach(({ g, back, word, frame, shelf }, k) => {
      const a = SIDE[k], b = MIDDLE[k];
      let hue = 1, stir = 0;
      if (step === 1) { hue = ramp(t, first[k] - 0.05, first[k] + 0.2); stir = hop(t, first[k] + 0.1, 0.7) + 0.6 * hop(t, 6.4 + k * 0.22, 0.45); }
      if (inside && kindOf(n) === k) stir = 0.7 * hop(t, says, 0.5);
      if (step >= 10) stir = 0.25 * hop(t, end, 0.5);
      // They travel one a little after another, in an arc.
      const go = clamp01(big * 1.3 - AFTER[k]), arc = Math.sin(Math.PI * go) * (step === 1 || step === 9 ? 1 : 0);
      g.position.set(lerp(a.x, b.x, go), lerp(a.y, b.y, go) + 0.05 * stir, lerp(a.z, b.z, go) + 0.25 * arc);
      g.scale.setScalar(Math.max(0.001, lerp(a.s, b.s, go) * (1 + 0.05 * stir)));
      // Before its kind is said on the first step a shelf is plain wood; then it takes its colour, for good.
      frame.material.color.set('#ecd9b4').lerp(this.b.set(STRONG[KINDS[k]]), hue);
      shelf.material.color.set('#f3e2c0').lerp(this.b, hue);
      back.material.color.set('#fffaf0').lerp(this.b.set(PALE[KINDS[k]]), hue).lerp(this.b.set('#ffffff'), 0.45 * clamp01(stir));
      word.visible = hue > 0.02; word.scale.setScalar(Math.max(0.001, step === 1 ? spring(t, first[k]) : 1) * (1 + 0.3 * clamp01(stir)));
    });

    /* What stands on them. */
    const FLY = inside ? Math.max(name + 1.6, LEAVE - 1.9) : 0, LAND = FLY + 0.75;
    this.small.forEach((s, i) => {
      // On the first step all eight are there to say hello, and hop away again to come one by one.
      const off = long - 2.75 + i * 0.09, hello = step === 1 && t < off + 0.35;
      const here = step >= 10 || hello || i < n || (i === n && t >= FLY);
      s.mesh.visible = here;
      s.shade.visible = !here || (i === n && t < LAND);
      const go = clamp01(big * 1.3 - AFTER[kindOf(i)]), size = lerp(s.side, s.middle, go);
      s.shade.scale.setScalar(size);
      s.shade.scale.z = size * 0.05; s.shade.position.z = -0.055;
      s.item.position.y = -SHELF.h / 2 + SHELF.board;
      // Turned to the child, wherever its shelf hangs.
      const g = this.shelves[kindOf(i)].g, face = -0.8 * Math.atan2(g.position.x + s.item.position.x * g.scale.x, -g.position.z);
      s.shade.rotation.y = 0;
      let up = 0, light = 0, called = 0;
      if (i === n) { up = 0.1 * hop(t, LAND, 0.35); light = during(t, LAND, LAND + 0.9, 0.25); }
      if (hello) up = 0.06 * hop(t, 0.55 + i * 0.09, 0.4) + 0.09 * hop(t, first[kindOf(i)] + 0.05, 0.45) + 0.12 * hop(t, off, 0.5);
      if (step >= 10) {
        const at = named[i];
        up = 0.035 * hop(t, at, 0.42) + 0.03 * hop(t, end, 0.45) + 0.03 * hop((t - end - 1 - i * 0.16) % 2.4, 0, 0.4) * (t > end + 1 ? 1 : 0);
        light = Math.max(during(t, at, at + 0.75, 0.15), 0.75 * ramp(t, end, end + 0.3));
        called = spring(t, at) * (1 + 0.14 * hop(t, end, 0.55));
      }
      const swell = 1 + 0.1 * during(t, step >= 10 ? named[i] : -9, step >= 10 ? named[i] + 0.55 : -8, 0.15);
      s.mesh.position.set(0, up, 0); s.mesh.rotation.y = face; s.mesh.scale.setScalar(Math.max(0.001, size * swell * (hello ? spring(t, 0.05 + i * 0.05) * (1 - ramp(t, off + 0.1, off + 0.35)) : 1)));
      s.label.visible = called > 0.01; s.label.scale.setScalar(Math.max(0.001, called)); s.label.position.y = 0.371 + up * 0.2;
      s.light.visible = light > 0.01; s.light.material.opacity = 0.95 * light; s.light.scale.set(0.5, 0.5, 1);
      if (i === n && t >= FLY && t < LAND) {
        // The hop from the stand to the shelf: from the big one's own middle, over in an arc, growing small.
        const u = smooth((t - FLY) / (LAND - FLY)), shelf = this.shelves[kindOf(i)].g;
        shelf.updateMatrixWorld(true);
        this.P.set(HERO.x - 0.2, TOP + 0.75, HERO.z + 0.5);
        s.item.parent.worldToLocal(this.root.localToWorld(this.P)).sub(s.item.position);
        s.mesh.position.set(this.P.x * (1 - u), this.P.y * (1 - u) + 0.45 * Math.sin(Math.PI * u), this.P.z * (1 - u));
        s.mesh.scale.setScalar(size * lerp(1.7, 1, u) * Math.min(1, (t - FLY) / 0.12));
        s.mesh.rotation.y = face * u + 0.35 * Math.sin(TAU * u);
      }
    });

    /* The title: with "naming words" on the first step, and again at the very end. */
    const says2 = step === 1 ? plan.titleAt[lang] : end;
    const s = step === 1 ? spring(t, says2) * (1 - ramp(t, long - 1.3, long - 0.9)) : step >= 10 ? spring(t, says2) : 0;
    this.title.visible = s > 0.01;
    this.title.scale.setScalar(Math.max(0.001, s));
  },

  remove() { this.el.removeObject3D('mesh'); },
});
