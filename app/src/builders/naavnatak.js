/**
 * "Row, Row, Row Your Boat" as a little play on one plain page
 * (tools/build/rhymerowboat.js).
 *
 *   naavnatak   the page (one soft colour all round), a ribbon of blue toy
 *               water that runs across it from left to right between two low
 *               green banks, a red rowing boat seen from the side, a smiling
 *               child in it who really rows, and a few friends of the stream:
 *               a duck and two ducklings, a fish, a frog on a lily leaf and a
 *               dragonfly
 *
 * The boat stays in the middle of the picture. The banks slide past it to the
 * left, and the wave curls and a leaf slide along to the right, the way the
 * stream runs.
 *
 * Each line of the rhyme is an act, and the tool says WHEN each of its words
 * is said, in each language (`parts`), so the same act is played the first
 * time and again when the whole rhyme is said:
 *
 *   row     one whole stroke of the oars at each "row": the blades go in at
 *           the word, pull, lift and swing forward, and the boat surges; at
 *           "boat" the child pats its side and it shines
 *   glide   "gently down the stream": the oars rest, the boat glides, a leaf
 *           floats by, the child trails a hand in the water
 *   merry   one merry thing at each "merrily": the child laughs and bobs, the
 *           fish leaps, the ducks bob, the frog hops from leaf to leaf, and
 *           then all of them
 *   dream   the page turns to dusk, slow stars come out, the child leans back
 *           with hands behind the head, and the boat floats up among clouds
 *
 * and round them: `hello` (the child waves from the bank, walks to the boat,
 * jumps in and takes the oars), `ready` and `cheer` (before and after the
 * whole rhyme), and `bye` (the boat goes away down the stream and grows small).
 *
 * The duck's quack is the lesson's own sound (this object's `sound`): it is
 * asked for at second `quack` of step `quackStep`, once each time.
 *
 * Everything moves on the step's own clock (lesson-seconds.js): every headset
 * shows the same moment, and Pause holds it. The child's face and arms are
 * copied from the pyjama child of the Twinkle rhyme.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import { mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2;
const clamp = (k, a, b) => (k < a ? a : k > b ? b : k);
const clamp01 = (k) => clamp(k, 0, 1);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, eased over `soft` seconds at each end. */
const during = (t, from, to, soft = 0.4) => Math.min(smooth((t - from) / soft), smooth((to - t) / soft));
/** Up and down again, once, between two moments. */
const bell = (t, from, to) => (t <= from || t >= to ? 0 : Math.sin((Math.PI * (t - from)) / (to - from)));
/** Something that pops up: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.45) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.22 * Math.sin(Math.PI * u)); };

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}
const once = (make) => { let made = null; return () => (made ??= make()); };
function paint(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  return picture;
}
const quiet = (o) => { o.userData.castShadow = false; o.userData.receiveShadow = false; return o; };

/** One mesh of plain colours, lit by the land's lamps. */
function solid(parts, shadow = false) {
  const mesh = quiet(new THREE.Mesh(mergeParts(parts), stuff()));
  mesh.userData.castShadow = shadow;
  return mesh;
}

/** What every lit thing here is made of: one material, so the whole play can take the colour of dusk. */
const stuff = once(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, side: THREE.DoubleSide, fog: false, toneMapped: false }));

/* ------------------------------------------------- where everything is -- */

/**
 * In metres, from the child's feet. The flat view: a thing `d` away and `x` to
 * the side is 437·x/d pixels off the middle; a height `y` is 437·(1.25 − y)/d
 * below it.
 */
/** The top of the water; its near and far edge; the top of the far bank. */
const WATER = 0.47, NEAR = -1.9, FAR = -3.75, BANK = 0.57;
/** The boat's middle; how near the far bank it lies when tied up; half its length and its width; its rim over the water. */
const BOAT_Z = -2.85, TIED_Z = -3.2, HALF = 1.9, BEAM = 0.42, RIM = 0.4;
/** The child is drawn this much bigger than its own plan (1 m standing), and sits here in the boat. */
const SIZE = 2.0;
const SEAT = { x: -0.76, y: -0.3, z: 0 };
/** The oarlocks: along the boat, over the water. The oar: metres inside and outside of the lock. */
const LOCK = { x: -1.1, y: 0.47 }, IN = 0.36, OUT = 0.76;
/** How far an oar swings, how deep it dips and how high it is carried. */
const SWING = 1.02, DIP = 0.82, HIGH = 0.3;
/** The friends' places. */
const DUCK = { x: -2.14, z: -2.24 }, LEAVES = [[1.86, -2.36], [2.5, -2.42]];
/** The written lines: left edge, the first row's middle, how tall a capital is, one row to the next, and the Hindi card. */
const VERSE = { x: 1.42, y: 2.29, z: -2.8, tall: 0.215, row: 0.35, hindi: 0.735, card: 0.3 };

/* ------------------------------------------------------------ pictures -- */

/** The halo: brightest just round the star, gone a little way out. Tinted by its material. */
const haloPicture = once(() => paint(256, 256, (ctx, size) => {
  const mid = size / 2;
  const g = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.42, 'rgba(255,255,255,0.6)');
  g.addColorStop(0.68, 'rgba(255,255,255,0.2)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
}));

/** A little five-pointed star in its own soft glow. */
const littleStarPicture = once(() => paint(128, 128, (ctx, size) => {
  const mid = size / 2;
  const glow = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
  glow.addColorStop(0, 'rgba(255,236,150,0.75)');
  glow.addColorStop(0.5, 'rgba(255,214,100,0.22)');
  glow.addColorStop(1, 'rgba(255,214,100,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 ? 17 : 38, a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(mid + Math.cos(a) * r, mid + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#ffd94a';
  ctx.stroke();
  ctx.fillStyle = '#fff6c0';
  ctx.fill();
}));

/** The shine on the boat's side: a plump white star of four points in a soft glow. */
const gleamPicture = once(() => paint(128, 128, (ctx, size) => {
  const mid = size / 2;
  const glow = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
  glow.addColorStop(0, 'rgba(255,246,190,0.9)'); glow.addColorStop(1, 'rgba(255,246,190,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * TAU, b = a + TAU / 8, next = a + TAU / 4;
    if (!i) ctx.moveTo(mid + Math.cos(a) * mid * 0.92, mid + Math.sin(a) * mid * 0.92);
    ctx.quadraticCurveTo(mid + Math.cos(b) * mid * 0.08, mid + Math.sin(b) * mid * 0.08, mid + Math.cos(next) * mid * 0.92, mid + Math.sin(next) * mid * 0.92);
  }
  ctx.fill();
}));

/* --------------------------------------------------------- small makers -- */

function sprite(picture, color = '#ffffff', add = false) {
  const s = quiet(new THREE.Sprite(new THREE.SpriteMaterial({
    map: picture, color, transparent: true, depthWrite: false, toneMapped: false, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
  })));
  s.visible = false;
  return s;
}
/** Show a sprite at a place, this big and this strong. */
function shine(s, x, y, z, size, strength) {
  s.visible = strength > 0.004 && size > 0.004;
  s.position.set(x, y, z); s.scale.set(size, size, 1);
  s.material.opacity = clamp01(strength);
}
const ball = (r, across = 18, down = 12) => new THREE.SphereGeometry(r, across, down);
/** A cloud of soft balls: `puffs` are [x, y, z, half-width, height share]. */
const cloud = (puffs) => solid(puffs.map(([x, y, z, r, tall = 0.75]) => ({ geometry: ball(r, 24, 16), matrix: place(x, y, z, { sy: tall }), color: '#ffffff', shade: [0.86, 1.05] })));

/* ------------------------------------------------------------ the child -- */

const SKIN = '#cf8f5e', HAIR = '#2a1710', INK = '#3a2414', SHIRT = '#ffc42e', VEST = '#17a398', PANTS = '#3f6fd1', CREAM = '#fff6e2', RIBBON = '#ff5d73';

/** A face's pieces, each its own mesh so it can be shown or hidden. `r` is the head's half-width. */
function face(r) {
  const f = {};
  const wide = r * 0.37, y = -r * 0.1, z = r * 0.88;
  const arc = (s, turn, lift = 0) => ({ geometry: new THREE.TorusGeometry(r * 0.13, r * 0.034, 6, 14, Math.PI), matrix: place(s * wide, y + lift, z + r * 0.035, { rz: turn }), color: INK });
  f.open = new THREE.Group();
  f.open.add(solid([-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 0.215, 16, 12), matrix: place(s * wide, y, z - r * 0.09, { sz: 0.55 }), color: '#ffffff' }))));
  f.middles = solid([-1, 1].flatMap((s) => [
    { geometry: new THREE.SphereGeometry(r * 0.138, 14, 10), matrix: place(s * wide * 0.96, y - r * 0.01, z + r * 0.015, { sz: 0.55 }), color: '#22140e' },
    { geometry: new THREE.SphereGeometry(r * 0.046, 8, 6), matrix: place(s * wide * 0.96 + r * 0.045, y + r * 0.05, z + r * 0.08), color: '#ffffff' },
  ]));
  f.open.add(f.middles);
  f.reach = r * 0.065;
  f.happy = solid([-1, 1].map((s) => arc(s, 0, -r * 0.05)));
  f.sleep = solid([-1, 1].map((s) => arc(s, Math.PI, r * 0.03)));
  f.smile = solid([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.036, 6, 20, Math.PI), matrix: place(0, y - r * 0.28, z + r * 0.02, { rz: Math.PI }), color: '#8a2a1c' }]);
  f.laugh = solid([
    { geometry: new THREE.CircleGeometry(r * 0.25, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.27, z + r * 0.02), color: '#6a1814' },
    { geometry: new THREE.CircleGeometry(r * 0.13, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.42, z + r * 0.03, { sy: 0.55 }), color: '#f27a84' },
  ]);
  f.oh = solid([{ geometry: new THREE.CircleGeometry(r * 0.1, 18), matrix: place(0, y - r * 0.4, z + r * 0.02, { sy: 1.15 }), color: '#6a1814' }]);
  f.yawn = solid([
    { geometry: new THREE.CircleGeometry(r * 0.2, 22), matrix: place(0, y - r * 0.44, z + r * 0.02, { sy: 1.12 }), color: '#6a1814' },
    { geometry: new THREE.CircleGeometry(r * 0.12, 16), matrix: place(0, y - r * 0.54, z + r * 0.03, { sy: 0.6 }), color: '#f27a84' },
  ]);
  f.cheeks = solid([-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 0.13, 12, 8), matrix: place(s * wide * 1.72, y - r * 0.27, z - r * 0.17, { sz: 0.4 }), color: '#f58a7c' })));
  return f;
}
function look(who, eyes, mouth) {
  for (const e of ['open', 'happy', 'sleep']) who.face[e].visible = e === eyes;
  for (const m of ['smile', 'laugh', 'oh', 'yawn']) who.face[m].visible = m === mouth;
}

const DOWN = new THREE.Vector3(0, -1, 0);
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3();
const UPPER = 0.155, FORE = 0.185;

/**
 * The child who rows, made like a soft toy: a big round head with a kind face
 * and two bunches of hair, a yellow shirt and a snug life jacket. The arms
 * bend at the elbow and the legs at the hip. It faces the viewer; its group's
 * place is the soles of its feet.
 */
function rower() {
  const group = new THREE.Group(), body = new THREE.Group();
  group.scale.setScalar(SIZE);
  group.add(body);
  body.add(solid([
    { geometry: new THREE.CylinderGeometry(0.096, 0.14, 0.32, 26), matrix: place(0, 0.41, 0), color: SHIRT, shade: [0.86, 1.04] },
    { geometry: ball(0.142, 24, 12), matrix: place(0, 0.255, 0, { sy: 0.55 }), color: PANTS, shade: [0.8, 0.96] },
    { geometry: ball(0.098, 18, 10), matrix: place(0, 0.57, 0, { sy: 0.44 }), color: SHIRT },
    // The life jacket: a plump band with a white stripe.
    { geometry: new THREE.CylinderGeometry(0.118, 0.15, 0.2, 26), matrix: place(0, 0.425, 0), color: VEST, shade: [0.9, 1.05] },
    { geometry: new THREE.TorusGeometry(0.137, 0.02, 8, 28), matrix: place(0, 0.33, 0, { rx: Math.PI / 2 }), color: VEST },
    { geometry: new THREE.TorusGeometry(0.106, 0.022, 8, 28), matrix: place(0, 0.522, 0, { rx: Math.PI / 2 }), color: VEST },
    { geometry: new THREE.CylinderGeometry(0.134, 0.139, 0.032, 26), matrix: place(0, 0.425, 0), color: CREAM },
  ], true));
  const legs = [-1, 1].map((s) => {
    const hip = new THREE.Group();
    hip.position.set(s * 0.072, 0.235, 0);
    hip.add(solid([
      { geometry: new THREE.CapsuleGeometry(0.06, 0.09, 4, 12), matrix: place(0, -0.06, 0), color: PANTS, shade: [0.88, 1.02] },
      { geometry: new THREE.CapsuleGeometry(0.042, 0.1, 4, 12), matrix: place(0, -0.145, 0), color: SKIN },
      { geometry: ball(0.056, 14, 10), matrix: place(0, -0.205, 0.022, { sy: 0.62, sz: 1.4 }), color: RIBBON },
    ], true));
    body.add(hip);
    return hip;
  });

  const head = new THREE.Group();
  head.position.set(0, 0.59, 0);
  body.add(head);
  const R = 0.2;
  const skull = new THREE.Group();
  skull.position.y = 0.185;
  head.add(skull);
  skull.add(solid([
    { geometry: new THREE.SphereGeometry(R, 36, 26), matrix: place(0, 0, 0, { sy: 0.96, sz: 0.95 }), color: SKIN, shade: [0.88, 1.06] },
    ...[-1, 1].map((s) => ({ geometry: ball(0.042, 12, 8), matrix: place(s * 0.196, -0.025, 0, { sx: 0.6 }), color: SKIN })),
    { geometry: new THREE.SphereGeometry(R * 1.05, 30, 14, 0, TAU, 0, Math.PI * 0.55), matrix: place(0, 0, -0.004, { rx: -0.42, sy: 0.98, sz: 0.98 }), color: HAIR, shade: [0.9, 1.5] },
    ...[[-0.085, 0.1, 0.13, 0.5], [0, 0.112, 0.145, 0], [0.085, 0.1, 0.13, -0.5]].map(([x, y, z, rz]) => ({ geometry: ball(0.058, 14, 10), matrix: place(x, y, z, { sx: 1.1, sy: 0.72, sz: 0.55, rz }), color: HAIR, shade: [0.95, 1.5] })),
    // Two bunches, each in a ribbon.
    ...[-1, 1].flatMap((s) => [
      { geometry: ball(0.074, 16, 12), matrix: place(s * 0.215, 0.115, -0.03), color: HAIR, shade: [0.95, 1.6] },
      { geometry: new THREE.TorusGeometry(0.038, 0.017, 8, 16), matrix: place(s * 0.163, 0.095, -0.028, { ry: Math.PI / 2, rx: 0 }), color: RIBBON },
    ]),
  ], true));
  const f = face(R);
  for (const m of [f.open, f.happy, f.sleep, f.smile, f.laugh, f.oh, f.yawn, f.cheeks]) skull.add(m);

  const arms = [-1, 1].map((s) => {
    const upper = new THREE.Group(), fore = new THREE.Group();
    upper.position.set(s * 0.108, 0.535, 0.01);
    upper.add(solid([{ geometry: new THREE.CapsuleGeometry(0.047, UPPER - 0.01, 4, 12), matrix: place(0, -UPPER / 2, 0), color: SHIRT, shade: [0.92, 1.03] }], true));
    fore.add(solid([
      { geometry: new THREE.CapsuleGeometry(0.036, FORE - 0.06, 4, 12), matrix: place(0, -(FORE - 0.02) / 2, 0), color: SKIN },
      { geometry: ball(0.048, 14, 10), matrix: place(0, -FORE, 0), color: SKIN },
    ], true));
    body.add(upper, fore);
    return { upper, fore, s };
  });
  return { group, body, head, skull, face: f, legs, arms, hands: [new THREE.Vector3(), new THREE.Vector3()], bend: [new THREE.Vector3(), new THREE.Vector3()] };
}
/** A place on the head (from the middle of the skull), in the body's own plan, as the head is now turned. */
function onHead(who, x, y, z, out) {
  return out.set(x, y + 0.185, z).applyEuler(who.head.rotation).add(who.head.position);
}
/** Lay both arms out so that each hand is at `who.hands[i]`, the elbow pushed towards `who.bend[i]`. A long reach stretches them a little. */
function layArms(who) {
  who.arms.forEach(({ upper, fore }, i) => {
    A.copy(upper.position);
    B.copy(who.hands[i]).sub(A);
    const pull = clamp(B.length() / (UPPER + FORE - 0.004), 1, 1.4);
    const U = UPPER * pull, F = FORE * pull;
    const far = clamp(B.length(), 0.06, U + F - 0.002);
    B.normalize();
    const along = (U * U - F * F + far * far) / (2 * far);
    const off = Math.sqrt(Math.max(0, U * U - along * along));
    C.copy(who.bend[i]).addScaledVector(B, -C.dot(B)).normalize();
    D.copy(A).addScaledVector(B, along).addScaledVector(C, off); // the elbow
    fore.position.copy(D);
    A.addScaledVector(B, far); // the hand
    fore.quaternion.setFromUnitVectors(DOWN, C.copy(A).sub(D).normalize());
    upper.quaternion.setFromUnitVectors(DOWN, C.copy(D).sub(upper.position).normalize());
    upper.scale.y = pull; fore.scale.y = pull;
  });
}

/* ------------------------------------------------------------- the boat -- */

/** Half the boat's width, and the height of its rim, `u` of the way from the stern (−1) to the bow (1). */
const broad = (u) => BEAM * (u < 0 ? 1 - 0.38 * (-u) ** 2.6 : Math.sqrt(Math.max(0, 1 - u ** 2.5)));
const rimAt = (u) => RIM + (u > 0 ? 0.17 * u ** 2.4 : 0.07 * u * u);

/** The boat, its middle at the water's top: a red side with a white stripe, a wooden inside, a rim and two seats. */
function rowingBoat() {
  const LONG = 44, UP = 14, RED = new THREE.Color('#ee3b2f'), DARK = new THREE.Color('#c92a22'), WHITE = new THREE.Color('#ffffff'), WOOD = new THREE.Color('#e0a35c');
  const skin = (inner) => {
    const at = [], dye = [], index = [];
    for (let i = 0; i <= LONG; i += 1) {
      const u = -1 + (2 * i) / LONG;
      for (let side = 0; side < 2; side += 1) for (let j = 0; j <= UP; j += 1) {
        const v = j / UP, wide = broad(u) * (0.66 + 0.34 * Math.sin((v * Math.PI) / 2)) - (inner ? 0.02 : 0);
        const low = -0.12 + 0.1 * Math.max(0, u) ** 3;
        // The bow leans forward, the stern a little back.
        const x = u * HALF * (u > 0 ? 0.9 + 0.1 * v : 0.96 + 0.04 * v);
        at.push(x, low + (rimAt(u) - low) * v, (side ? 1 : -1) * Math.max(0, wide));
        const c = inner ? WOOD : v > 0.66 && v < 0.86 ? WHITE : v < 0.35 ? DARK : RED;
        dye.push(c.r, c.g, c.b);
      }
    }
    const row = 2 * (UP + 1);
    for (let i = 0; i < LONG; i += 1) for (let side = 0; side < 2; side += 1) for (let j = 0; j < UP; j += 1) {
      const a = i * row + side * (UP + 1) + j, b = a + row;
      if (side) index.push(a, b, a + 1, a + 1, b, b + 1); else index.push(a, a + 1, b, a + 1, b + 1, b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(dye, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    const mesh = quiet(new THREE.Mesh(g, stuff()));
    mesh.userData.castShadow = !inner;
    return mesh;
  };
  const group = new THREE.Group();
  group.add(skin(false), skin(true));
  // The rim runs right round.
  const edge = [];
  const end = (u) => u * HALF;
  for (let i = 0; i <= 30; i += 1) { const u = -1 + (2 * i) / 30; edge.push(new THREE.Vector3(end(u), rimAt(u), broad(u))); }
  for (let i = 29; i >= 0; i -= 1) { const u = -1 + (2 * i) / 30; edge.push(new THREE.Vector3(end(u), rimAt(u), -broad(u))); }
  const plank = (x, y, w, z) => ({ geometry: new THREE.BoxGeometry(w, 0.05, z), matrix: place(x, y, 0), color: '#f0bd78' });
  const back = broad(-1);
  group.add(solid([
    { geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, true), 120, 0.034, 8, true), color: '#ffd98f' },
    // The stern board, the floor (over the water), the seats.
    { geometry: new THREE.BoxGeometry(0.05, rimAt(-1) + 0.1, back * 1.84), matrix: place(-HALF * 0.985, (rimAt(-1) - 0.1) / 2, 0), color: '#c92a22' },
    { geometry: new THREE.CylinderGeometry(1, 1, 0.03, 32), matrix: place(-0.1, 0.05, 0, { sx: HALF * 0.86, sz: BEAM * 0.8 }), color: '#c98a48' },
    plank(SEAT.x + 0.08, 0.2, 0.32, BEAM * 1.7), plank(0.72, 0.25, 0.26, BEAM * 1.5),
    // The oarlocks.
    ...[-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(0.045, 0.014, 8, 18), matrix: place(LOCK.x, LOCK.y, s * broad(LOCK.x / HALF)), color: '#8a93a3' })),
  ], true));
  return group;
}

/** An oar, its lock at the middle, its blade out along +z. */
function oar() {
  const wood = '#f2c27c';
  const blade = new THREE.Shape();
  blade.absellipse(0, 0, 0.17, 0.088, 0, TAU);
  return solid([
    { geometry: new THREE.CylinderGeometry(0.021, 0.021, IN + OUT - 0.1, 10), matrix: place(0, 0, (OUT - IN - 0.1) / 2, { rx: Math.PI / 2 }), color: wood },
    { geometry: new THREE.CylinderGeometry(0.03, 0.03, 0.13, 10), matrix: place(0, 0, -IN + 0.02, { rx: Math.PI / 2 }), color: '#b9743a' },
    { geometry: new THREE.ExtrudeGeometry(blade, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 14 }), matrix: place(0, 0, OUT - 0.08, { ry: -Math.PI / 2, rz: 0 }).premultiply(new THREE.Matrix4().makeRotationZ(0.75)), color: '#ffd21f' },
  ], true);
}

/* ---------------------------------------------------------- the friends -- */

/** A toy duck, half a metre long, facing +x. */
function duck(coat, wing, big) {
  const g = new THREE.Group(), neck = new THREE.Group(), jaw = new THREE.Group();
  g.add(solid([
    { geometry: ball(0.2, 24, 16), matrix: place(0, 0.1, 0, { sx: 1.2, sy: 0.78, sz: 0.86 }), color: coat, shade: [0.86, 1.03] },
    { geometry: new THREE.ConeGeometry(0.085, 0.2, 14), matrix: place(-0.235, 0.19, 0, { rz: 0.9, sz: 0.8 }), color: coat },
    ...[-1, 1].map((s) => ({ geometry: ball(0.12, 16, 12), matrix: place(0.0, 0.135, s * 0.15, { sx: 1.1, sy: 0.66, sz: 0.26, rz: 0.2 }), color: wing, shade: [0.9, 1.05] })),
  ], true));
  neck.position.set(0.15, 0.2, 0);
  const R = big ? 0.118 : 0.13;
  neck.add(solid([
    { geometry: new THREE.CapsuleGeometry(0.066, 0.09, 4, 12), matrix: place(0.0, 0.04, 0), color: coat },
    { geometry: ball(R, 22, 16), matrix: place(0.02, 0.165, 0), color: coat, shade: [0.92, 1.04] },
    { geometry: ball(0.062, 14, 10), matrix: place(0.02 + R + 0.018, 0.156, 0, { sx: 1.15, sy: 0.32, sz: 0.85 }), color: '#ff9326' },
    ...[-1, 1].map((s) => ({ geometry: ball(0.03, 10, 8), matrix: place(0.02 + R * 0.62, 0.13, s * R * 0.72), color: '#ffb0a6' })),
  ], true));
  jaw.position.set(0.02 + R * 0.85, 0.135, 0);
  jaw.add(solid([{ geometry: ball(0.052, 12, 8), matrix: place(0.035, 0, 0, { sx: 1.1, sy: 0.24, sz: 0.8 }), color: '#e87710' }]));
  neck.add(jaw);
  const open = solid([-1, 1].flatMap((s) => [
    { geometry: ball(0.027, 12, 10), matrix: place(0.02 + R * 0.58, 0.195, s * R * 0.68), color: '#1b1612' },
    { geometry: ball(0.009, 8, 6), matrix: place(0.02 + R * 0.58 + 0.014, 0.206, s * (R * 0.68 + 0.019)), color: '#ffffff' },
  ]));
  const shut = solid([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(0.024, 0.006, 6, 12, Math.PI), matrix: place(0.02 + R * 0.6, 0.198, s * (R * 0.8 + 0.006), { rz: Math.PI, ry: s * 0.4 }), color: '#1b1612' })));
  neck.add(open, shut);
  g.add(neck);
  return { group: g, neck, jaw, open, shut };
}

/** A plump orange fish, 0.4 m long, facing +x. */
function leaper() {
  const fin = new THREE.Shape();
  fin.moveTo(0, 0); fin.quadraticCurveTo(-0.1, 0.13, -0.19, 0.12); fin.quadraticCurveTo(-0.13, 0, -0.19, -0.12); fin.quadraticCurveTo(-0.1, -0.13, 0, 0);
  const flat = (shape) => new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1, curveSegments: 8 });
  const top = new THREE.Shape();
  top.moveTo(0.08, 0); top.quadraticCurveTo(0, 0.12, -0.1, 0.09); top.lineTo(-0.08, 0);
  return solid([
    { geometry: ball(0.13, 24, 16), matrix: place(0, 0, 0, { sx: 1.45, sy: 0.95, sz: 0.62 }), color: '#ff8a1f', shade: [1.12, 0.98] },
    { geometry: ball(0.1, 18, 12), matrix: place(0.03, -0.035, 0, { sx: 1.45, sy: 0.72, sz: 0.76 }), color: '#ffe0a8' },
    { geometry: flat(fin), matrix: place(-0.15, 0, -0.01), color: '#ff5f3a' },
    { geometry: flat(top), matrix: place(0, 0.1, -0.01), color: '#ff5f3a' },
    ...[-1, 1].flatMap((s) => [
      { geometry: ball(0.031, 12, 10), matrix: place(0.105, 0.03, s * 0.05), color: '#ffffff' },
      { geometry: ball(0.019, 10, 8), matrix: place(0.115, 0.032, s * 0.072), color: '#1b1612' },
      { geometry: new THREE.TorusGeometry(0.03, 0.006, 6, 12, Math.PI * 0.8), matrix: place(0.13, -0.018, s * 0.05, { rz: Math.PI * 1.1, ry: s * 0.6 }), color: '#8a2a1c' },
    ]),
  ], true);
}

/** A toy frog, 0.72 m tall in its own plan, facing the viewer (after the frogs of the take-away pond). */
function hopper() {
  const G = '#57b84a', P = '#f3f5c4';
  const g = new THREE.Group();
  g.add(solid([
    { geometry: ball(0.31, 20, 14), matrix: place(0, 0.27, -0.02, { sy: 0.86, sz: 0.95 }), color: G, shade: [0.76, 1.05] },
    { geometry: ball(0.25, 18, 12), matrix: place(0, 0.225, 0.115, { sx: 0.9, sy: 0.86, sz: 0.64 }), color: P, shade: [0.9, 1.03] },
    { geometry: ball(0.29, 22, 16), matrix: place(0, 0.47, 0.03, { sx: 1.12, sy: 0.7, sz: 0.98 }), color: G, shade: [0.88, 1.08] },
    { geometry: new THREE.TorusGeometry(0.17, 0.014, 6, 20, 2), matrix: place(0, 0.6, 0.275, { rx: -0.35, rz: -Math.PI / 2 - 1 }), color: '#2c5a22' },
    ...[-1, 1].flatMap((s) => [
      { geometry: ball(0.128, 14, 10), matrix: place(s * 0.168, 0.652, 0.055), color: G },
      { geometry: ball(0.05, 10, 8), matrix: place(s * 0.24, 0.46, 0.215, { ry: s * 0.75, sy: 0.62, sz: 0.3 }), color: '#ff9aa6' },
      { geometry: ball(0.068, 10, 8), matrix: place(s * 0.215, 0.15, 0.2, { rz: s * 0.16, sy: 2.1 }), color: G },
      { geometry: ball(0.085, 10, 8), matrix: place(s * 0.232, 0.03, 0.3, { sx: 1.2, sy: 0.36, sz: 1.2 }), color: '#8bd66c' },
      { geometry: ball(0.17, 14, 10), matrix: place(s * 0.33, 0.165, -0.06, { sx: 0.62, sy: 0.78, sz: 1.05 }), color: G, shade: [0.72, 1] },
      { geometry: ball(0.1, 10, 8), matrix: place(s * 0.365, 0.03, 0.13, { ry: s * 0.3, sx: 0.8, sy: 0.3, sz: 1.5 }), color: '#8bd66c' },
    ]),
  ], true));
  const open = solid([-1, 1].flatMap((s) => [
    { geometry: ball(0.103, 16, 12), matrix: place(s * 0.168, 0.665, 0.1), color: '#ffffff' },
    { geometry: ball(0.06, 12, 10), matrix: place(s * 0.158, 0.667, 0.163, { sz: 0.82 }), color: '#1b1612' },
    { geometry: ball(0.021, 8, 6), matrix: place(s * 0.158 + 0.026, 0.695, 0.209), color: '#ffffff' },
  ]));
  const shut = solid([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(0.07, 0.013, 6, 14, Math.PI), matrix: place(s * 0.168, 0.68, 0.18, { rz: Math.PI }), color: '#234a1c' })));
  g.add(open, shut);
  return { group: g, open, shut };
}

/** A dragonfly, 0.3 m long, facing −x: a thin bright body and four clear wings. */
function dragonfly() {
  const g = new THREE.Group();
  g.add(solid([
    { geometry: new THREE.CapsuleGeometry(0.014, 0.2, 4, 10), matrix: place(0.08, 0, 0, { rz: Math.PI / 2 }), color: '#1f8fd6' },
    { geometry: ball(0.034, 12, 10), matrix: place(-0.05, 0.004, 0, { sx: 1.3 }), color: '#28b3c9' },
    { geometry: ball(0.03, 12, 10), matrix: place(-0.11, 0.008, 0), color: '#1f8fd6' },
    ...[-1, 1].map((s) => ({ geometry: ball(0.017, 10, 8), matrix: place(-0.125, 0.018, s * 0.02), color: '#7a2f8f' })),
  ]));
  const wings = [[-0.055, 1], [-0.005, 1], [-0.055, -1], [-0.005, -1]].map(([x, s], i) => {
    const shape = new THREE.Shape();
    shape.absellipse(0, 0.095, 0.034, 0.095, 0, TAU);
    const w = quiet(new THREE.Mesh(new THREE.ShapeGeometry(shape, 14), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false })));
    w.renderOrder = 4;
    w.position.set(x, 0.015, 0);
    w.userData = { ...w.userData, s, lean: i % 2 ? -0.35 : 0.25 };
    g.add(w);
    return w;
  });
  return { group: g, wings };
}

/* ---------------------------------------------------- the written lines -- */

const NAVY = '#17375f', PALE = '#fff8e6', GOLD = '#ffd84a';
/** The lines, a row at a time; the key words between stars, in the colour the lesson gives them; and the key word in Hindi. */
const LINES = {
  title: { rows: ['*Row, row, row*', 'your *boat*'], ink: '#e2500a', hindi: 'नाव चलाओ' },
  row: { rows: ['*Row, row, row*', 'your boat,'], ink: '#e2500a', hindi: 'नाव चलाओ' },
  glide: { rows: ['Gently down', 'the *stream.*'], ink: '#1557d6', hindi: 'धारा' },
  merry: { rows: ['*Merrily, merrily,*', '*merrily, merrily,*'], ink: '#d6156f', hindi: 'खुशी-खुशी' },
  dream: { rows: ['Life is but', 'a *dream.*'], ink: '#7b2fbe', hindi: 'सपना' },
  bye: { rows: ['*Bye bye,*', 'little boat!'], ink: '#cf1414', hindi: 'टाटा' },
};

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
  // A comma is an apostrophe let down to the line.
  const glyph = font.glyphs[char === ',' ? "'" : char];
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
/** A line in solid letters, its rows centred one under the other. Its two inks can be changed: they go pale at dusk. */
function writing(font, { rows, ink: key }) {
  const group = new THREE.Group();
  const inks = { plain: [], key: [] };
  const em = VERSE.tall / 0.714;
  rows.forEach((row, n) => {
    let pen = 0, ink = 'plain';
    const here = [];
    for (const char of row) {
      if (char === '*') { ink = ink === 'plain' ? 'key' : 'plain'; continue; }
      const [shapes, wide] = shapesOf(font, char, pen);
      if (shapes.length) here.push([shapes, ink]);
      pen += wide;
    }
    for (const [shapes, use] of here) {
      const g = new THREE.ExtrudeGeometry(shapes, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.016, bevelSegments: 1, curveSegments: 6 });
      inks[use].push({ geometry: g, matrix: new THREE.Matrix4().makeScale(em, em, em).multiply(new THREE.Matrix4().makeTranslation(-pen / 2, -0.357 - n * (VERSE.row / em), 0)), color: '#ffffff' });
    }
  });
  group.userData.inks = [];
  for (const [use, parts] of Object.entries(inks)) {
    if (!parts.length) continue;
    const letters = mergeParts(parts), way = letters.getAttribute('normal'), dye = letters.getAttribute('color');
    for (let i = 0; i < way.count; i += 1) { const c = way.getZ(i) > 0.5 ? 1 : 0.5; dye.setXYZ(i, c, c, c); }
    const mesh = quiet(new THREE.Mesh(letters, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false })));
    group.userData.inks.push({ material: mesh.material, day: new THREE.Color(use === 'key' ? key : NAVY), dusk: new THREE.Color(use === 'key' ? GOLD : PALE) });
    group.add(mesh);
  }
  group.visible = false;
  return group;
}

const hindiFace = once(() => new FontFace('NaavHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((face) => { document.fonts.add(face); }));
/** The key word in Hindi on a small cream card. Drawn by the browser's own shaper, with room to spare on every side. */
function hindiCard(word) {
  const SIZE_PX = 120, HIGH_PX = 208;
  const measure = document.createElement('canvas').getContext('2d');
  measure.font = `${SIZE_PX}px NaavHindi`;
  const wide = Math.ceil(measure.measureText(word).width) + 96;
  const picture = paint(wide, HIGH_PX, (ctx, w, h) => {
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath(); ctx.roundRect(2, 2, w - 4, h - 4, 44); ctx.fill();
    ctx.font = `${SIZE_PX}px NaavHindi`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#1d2f4a'; ctx.strokeStyle = '#1d2f4a'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
    ctx.fillText(word, w / 2, h * 0.68); ctx.strokeText(word, w / 2, h * 0.68);
  });
  picture.anisotropy = 8;
  const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry((VERSE.card * wide) / HIGH_PX, VERSE.card), new THREE.MeshBasicMaterial({ map: picture, transparent: true, fog: false, toneMapped: false })));
  mesh.renderOrder = 5;
  return mesh;
}

/* ----------------------------------------------------------- the stream -- */

/** Something set along a bank again and again: where it is now, slid along by `gone`, always within `half` of the middle. */
const along = (x, gone, half) => ((((x - gone + half) % (2 * half)) + 2 * half) % (2 * half)) - half;

/** A tuft of grass, or a few reeds, standing at 0. */
function tuft(blades, tall, color, seed) {
  const parts = [];
  for (let i = 0; i < blades; i += 1) {
    const u = blades > 1 ? i / (blades - 1) - 0.5 : 0, h = tall * (0.75 + 0.25 * Math.sin(seed + i * 2.4) ** 2);
    parts.push({ geometry: new THREE.ConeGeometry(0.022, h, 6), matrix: place(u * 0.17, h / 2 - 0.02, 0.02 * Math.sin(i * 5), { rz: -u * 0.7 }), color, shade: [0.82, 1.12] });
  }
  return parts;
}
const moved = (parts, x, y, z) => parts.map((p) => ({ ...p, matrix: new THREE.Matrix4().makeTranslation(x, y, z).multiply(p.matrix ?? new THREE.Matrix4()) }));

/** A white wave curl, 0.3 m wide: a crest that rolls over to the right. */
function curl() {
  const crest = new THREE.CatmullRomCurve3([[-0.17, 0, 0], [-0.08, 0.018, 0], [-0.01, 0.062, 0], [0.055, 0.068, 0], [0.083, 0.035, 0], [0.05, 0.02, 0]].map((p) => new THREE.Vector3(...p)));
  const tail = new THREE.CatmullRomCurve3([[0.05, 0, 0], [0.12, 0.016, 0], [0.19, 0.002, 0]].map((p) => new THREE.Vector3(...p)));
  const g = mergeParts([
    { geometry: new THREE.TubeGeometry(crest, 24, 0.014, 6), color: '#ffffff' },
    { geometry: new THREE.TubeGeometry(tail, 10, 0.012, 6), color: '#ffffff' },
  ]);
  return g;
}

/** Which language the voice is in: the folder of the clip that is playing says so. */
function language() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}

/** Where the oars are, by the strokes' moments: how far swung (1 at the bow end, −1 at the stern), how deep (1: the blade is in), and the stroke's own share gone. */
function strokeAt(strokes, t) {
  let i = -1;
  while (i + 1 < strokes.length && strokes[i + 1] <= t) i += 1;
  const next = strokes[i + 1] ?? Infinity;
  const coming = smooth((t - next + 0.14) / 0.14);
  if (i < 0) return { swing: 1, deep: coming };
  const long = Math.min(next - strokes[i], 1.15), u = (t - strokes[i]) / long;
  if (u >= 1) return { swing: 1, deep: coming };
  const swing = u < 0.52 ? mix(1, -1, smooth(u / 0.52)) : mix(-1, 1, smooth((u - 0.52) / 0.48));
  return { swing, deep: Math.max(1 - smooth((u - 0.46) / 0.12), coming) };
}

/* ------------------------------------------------------------- the play -- */

AFRAME.registerComponent('naavnatak', {
  schema: {
    /**
     * What is played on each step, by language: { en: [[act, …], …], … }, an act being
     *   { act, from, to, words: […], strokes: […], merry: [[at, who], …], line, lineAt }
     * with the moments (seconds from the start of the step) its words are said.
     */
    parts: { type: 'string', default: '{}' },
    /** How long each step is, in seconds, so the banks go on from where they were. */
    lengths: { type: 'string', default: '[]' },
    /** The page by day, and at "a dream". */
    day: { type: 'color', default: '#cdeefa' },
    dusk: { type: 'color', default: '#8377c9' },
    /** The duck's own noise: the step and the second. */
    quackStep: { type: 'number', default: 3 },
    quack: { type: 'number', default: 2.5 },
  },

  init() {
    this.parts = JSON.parse(this.data.parts);
    this.lengths = JSON.parse(this.data.lengths);
    const root = new THREE.Group();
    this.el.setObject3D('mesh', root);

    /* The page, and a pale round of light behind the boat. */
    this.day = new THREE.Color(this.data.day); this.dusk = new THREE.Color(this.data.dusk);
    this.page = quiet(new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), new THREE.MeshBasicMaterial({ color: this.day, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })));
    this.page.renderOrder = -9; this.page.frustumCulled = false;
    this.round = quiet(new THREE.Mesh(new THREE.CircleGeometry(4.1, 72), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, fog: false, depthWrite: false, toneMapped: false })));
    this.round.position.set(0, 1.5, -8); this.round.renderOrder = -8;
    root.add(this.page, this.round);

    this.makeStream(root);

    /* The boat, the child in it, the oars. */
    this.boat = new THREE.Group();
    root.add(this.boat);
    this.boat.add(rowingBoat());
    this.kid = rower();
    this.boat.add(this.kid.group);
    this.oars = [1, -1].map((s) => {
      const lock = new THREE.Group(), turn = new THREE.Group();
      lock.position.set(LOCK.x, LOCK.y, s * broad(LOCK.x / HALF));
      lock.scale.z = s;
      turn.rotation.order = 'YXZ';
      turn.add(oar());
      lock.add(turn);
      this.boat.add(lock);
      return { lock, turn };
    });
    this.glints = [0, 1, 2].map(() => { const s = sprite(gleamPicture()); s.renderOrder = 6; root.add(s); return s; });

    /* The friends. */
    this.ducks = [duck('#ffffff', '#d3e2f0', true), duck('#ffdf4d', '#ffc21f', false), duck('#ffdf4d', '#ffc21f', false)];
    root.add(...this.ducks.map((d) => d.group));
    this.fish = leaper();
    this.frog = hopper();
    this.fly = dragonfly();
    root.add(this.fish, this.frog.group, this.fly.group);

    /* Dusk: slow stars and soft clouds. */
    this.stars = [[-2.5, 2.75, 0.5], [-1.6, 3.35, 0.36], [-0.35, 3.0, 0.42], [0.55, 3.55, 0.32], [2.1, 3.8, 0.46], [4.3, 3.2, 0.4], [-3.3, 1.95, 0.34], [4.0, 2.0, 0.34], [-1.9, 2.1, 0.26]].map(([x, y, size], i) => {
      const s = sprite(littleStarPicture()); s.userData = { ...s.userData, x, y, size, i }; s.renderOrder = -6; root.add(s); return s;
    });
    this.clouds = [
      [[[-0.3, 0, 0, 0.2], [0, 0.07, -0.02, 0.27], [0.3, 0.01, 0, 0.21], [0.52, -0.03, 0, 0.13]], -1.2, 0.5, -2.16],
      [[[-0.34, -0.02, 0, 0.16], [-0.08, 0.05, 0, 0.24], [0.22, 0.03, 0, 0.22], [0.45, -0.03, 0, 0.14]], 1.08, 0.5, -2.22],
      [[[-0.3, -0.02, 0, 0.15], [0, 0.03, 0, 0.2], [0.28, -0.01, 0, 0.15]], 0.0, 0.46, -2.1],
    ].map(([puffs, x, y, z]) => { const c = cloud(puffs); c.userData.at = [x, y, z]; root.add(c); return c; });

    /* The lines, when their letters have come. */
    this.lines = {};
    Promise.all([loadOutlines(), hindiFace()]).then(([font]) => {
      for (const [key, line] of Object.entries(LINES)) {
        const w = writing(font, line);
        const card = hindiCard(line.hindi);
        card.position.set(0, -VERSE.hindi, 0.01);
        w.add(card);
        w.position.set(VERSE.x, VERSE.y, VERSE.z);
        root.add(w);
        this.lines[key] = w;
      }
    }).catch((error) => console.error('[naavnatak] the written lines could not be made', error));
  },

  /** The two banks, the water, what slides along them, and the rings and drops that the play throws up. */
  makeStream(root) {
    const GRASS = '#5cad4b';
    const long = 34;
    root.add(solid([
      // The far bank: a low green step with a soft edge.
      { geometry: new THREE.BoxGeometry(long, BANK, 1.5), matrix: place(0, BANK / 2, FAR - 0.85), color: GRASS },
      { geometry: new THREE.CylinderGeometry(0.1, 0.1, long, 12), matrix: place(0, BANK - 0.1, FAR - 0.1, { rz: Math.PI / 2 }), color: GRASS },
      // The near bank: only its lip is in the picture.
      { geometry: new THREE.CylinderGeometry(0.09, 0.09, long, 12), matrix: place(0, WATER - 0.07, NEAR + 0.05, { rz: Math.PI / 2 }), color: '#62b34f' },
      { geometry: new THREE.BoxGeometry(long, WATER - 0.07, 0.3), matrix: place(0, (WATER - 0.07) / 2, NEAR + 0.19), color: GRASS },
    ]));
    /* The water: bright near us, paler far off. */
    const water = new THREE.PlaneGeometry(long, NEAR - FAR + 0.1, 1, 6);
    const dye = new Float32Array(water.getAttribute('position').count * 3), near = new THREE.Color('#35a9e6'), far = new THREE.Color('#7fd0f3');
    for (let i = 0; i < dye.length / 3; i += 1) { const c = near.clone().lerp(far, Math.floor(i / 2) ? 1 - Math.floor(i / 2) / 6 : 1); dye.set([c.r, c.g, c.b], i * 3); }
    water.setAttribute('color', new THREE.BufferAttribute(dye, 3));
    this.water = quiet(new THREE.Mesh(water, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false })));
    this.water.rotation.x = -Math.PI / 2;
    this.water.position.set(0, WATER, (NEAR + FAR) / 2);
    root.add(this.water);

    /* The curls that run with the stream, and long pale streaks of light. */
    this.foam = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, fog: false, toneMapped: false });
    const crest = curl();
    this.curls = [[-4.6, -2.0], [-3.1, -3.4], [-2.2, -2.06], [-0.8, -2.02], [0.55, -2.08], [1.7, -3.45], [2.3, -2.0], [3.6, -3.3], [4.3, -2.1], [5.6, -2.8], [-5.9, -2.9]].map(([x, z], i) => {
      const m = quiet(new THREE.Mesh(crest, this.foam)); m.userData = { ...m.userData, x, z, i }; root.add(m); return m;
    });
    this.light = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.3, depthWrite: false, fog: false, toneMapped: false });
    const streak = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
    this.streaks = [[-4, -2.5, 0.6], [-2.6, -2.12, 0.42], [-0.9, -2.2, 0.5], [0.9, -2.03, 0.5], [2.6, -2.7, 0.62], [4.4, -2.3, 0.5], [-3.4, -3.35, 0.6], [2.9, -3.45, 0.6]].map(([x, z, wide]) => {
      const m = quiet(new THREE.Mesh(streak, this.light)); m.scale.set(wide, 1, 0.022); m.renderOrder = 1; m.userData = { ...m.userData, x, z }; root.add(m); return m;
    });

    /* What stands on the banks: low, so that nothing is ever behind a word or a face. */
    this.bankside = [];
    const flower = (color, x) => [
      { geometry: new THREE.CylinderGeometry(0.01, 0.01, 0.14, 6), matrix: place(x, 0.07, 0), color: '#4a9a3f' },
      ...[0, 1, 2, 3, 4].map((i) => ({ geometry: ball(0.026, 8, 6), matrix: place(x + 0.034 * Math.cos(i * TAU / 5), 0.16 + 0.034 * Math.sin(i * TAU / 5), 0, { sz: 0.5 }), color })),
      { geometry: ball(0.02, 8, 6), matrix: place(x, 0.16, 0.014), color: '#ffc62e' },
    ];
    const reed = [...tuft(6, 0.36, '#4fa848', 2), ...[-0.05, 0.06].flatMap((x, i) => [
      { geometry: new THREE.CylinderGeometry(0.008, 0.008, 0.4, 6), matrix: place(x, 0.2, 0.02), color: '#6fae4c' },
      { geometry: new THREE.CapsuleGeometry(0.024, 0.075, 4, 10), matrix: place(x, 0.37 + i * 0.03, 0.02), color: '#9a5a2c' },
    ])];
    const stone = (x) => ({ geometry: ball(0.075, 14, 10), matrix: place(x, 0.02, 0, { sx: 1.3, sy: 0.62 }), color: '#cdbfa8', shade: [0.86, 1.02] });
    const kinds = {
      grass: () => tuft(5, 0.17, '#5cb549', 1),
      pink: () => [...flower('#ff8fb4', -0.05), ...flower('#ffffff', 0.09)],
      reeds: () => reed,
      stone: () => [stone(0), { geometry: ball(0.05, 12, 8), matrix: place(0.13, 0.01, 0.03, { sy: 0.6 }), color: '#b9aa92' }],
    };
    const shapes = Object.fromEntries(Object.entries(kinds).map(([k, make]) => [k, mergeParts(make())]));
    const set = (kind, x, y, z, half, size = 1) => { const m = quiet(new THREE.Mesh(shapes[kind], stuff())); m.position.set(x, y, z); m.scale.setScalar(size); m.userData = { ...m.userData, x, half }; root.add(m); this.bankside.push(m); };
    const row = ['grass', 'pink', 'reeds', 'grass', 'stone', 'pink', 'grass', 'reeds', 'grass', 'pink', 'stone', 'grass'];
    row.forEach((kind, i) => set(kind, -8 + i * (16 / row.length) + 0.3 * Math.sin(i * 7), kind === 'reeds' ? WATER : BANK - 0.01, kind === 'reeds' ? FAR + 0.05 : FAR - 0.24 - 0.12 * (i % 2), 8, kind === 'reeds' ? 1.05 : 1.25));

    /* The post the boat is tied to, and its rope. */
    this.post = solid([
      { geometry: new THREE.CylinderGeometry(0.05, 0.055, 0.42, 14), matrix: place(0, 0.21, 0), color: '#b9793f', shade: [0.85, 1.08] },
      { geometry: ball(0.058, 14, 10), matrix: place(0, 0.42, 0, { sy: 0.6 }), color: '#d79a5b' },
      { geometry: new THREE.TorusGeometry(0.062, 0.016, 8, 18), matrix: place(0, 0.3, 0, { rx: Math.PI / 2 }), color: '#fff0cf' },
    ], true);
    this.rope = solid([{ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.3, 0], [0.12, 0.16, 0.12], [0.26, 0.2, 0.26]].map((p) => new THREE.Vector3(...p))), 16, 0.014, 6), color: '#fff0cf' }]);
    root.add(this.post, this.rope);

    /* Two lily leaves, floating along beside the boat, a flower on one; and one brown leaf that the stream carries by. */
    const pad = new THREE.Shape();
    pad.moveTo(0, 0); pad.absarc(0, 0, 0.27, 0.35, TAU - 0.3, false); pad.lineTo(0, 0);
    const padShape = () => new THREE.ExtrudeGeometry(pad, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.012, bevelSegments: 2, curveSegments: 28 }).rotateX(-Math.PI / 2);
    this.pads = LEAVES.map(([x, z], i) => {
      const m = solid([
        { geometry: padShape(), matrix: place(0, 0, 0, { ry: 0.6 + i * 2 }), color: '#3f9f4c' },
        ...(i ? [0, 1, 2, 3, 4, 5].map((k) => ({ geometry: ball(0.045, 10, 8), matrix: place(0.2 + 0.05 * Math.cos(k * TAU / 6), 0.075, 0.13 + 0.05 * Math.sin(k * TAU / 6), { sx: 0.7, sy: 1.25, sz: 0.7 }), color: '#ff9cc2', shade: [0.92, 1.12] })) : []),
        ...(i ? [{ geometry: ball(0.03, 10, 8), matrix: place(0.2, 0.1, 0.13), color: '#ffd84a' }] : []),
      ]);
      m.userData.at = [x, z]; root.add(m); return m;
    });
    const leaf = new THREE.Shape();
    leaf.moveTo(-0.15, 0); leaf.quadraticCurveTo(-0.02, 0.11, 0.17, 0); leaf.quadraticCurveTo(-0.02, -0.11, -0.15, 0);
    this.leaf = solid([
      { geometry: new THREE.ExtrudeGeometry(leaf, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.005, bevelSegments: 1, curveSegments: 12 }), matrix: place(0, 0.02, 0, { rx: -1.0 }), color: '#f08a24' },
      { geometry: new THREE.CylinderGeometry(0.007, 0.007, 0.36, 6), matrix: place(-0.02, 0.032, 0.012, { rz: Math.PI / 2 }), color: '#b95a12' },
    ]);
    root.add(this.leaf);

    /* Rings on the water, and drops. */
    const ring = new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2);
    this.rings = Array.from({ length: 16 }, () => { const m = quiet(new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }))); m.renderOrder = 2; root.add(m); return m; });
    const drop = ball(1, 8, 6);
    this.dropStuff = new THREE.MeshBasicMaterial({ color: '#eaf8ff', fog: false, toneMapped: false });
    this.drops = Array.from({ length: 80 }, () => { const m = quiet(new THREE.Mesh(drop, this.dropStuff)); root.add(m); return m; });
  },

  /** A splash that began `since` seconds ago: a ring that opens and fades, and drops that fly up and fall. */
  splash(x, z, since, big = 1, drops = 7) {
    if (since < 0 || since > 1.5) return;
    const m = this.rings[this.ringsUsed];
    if (m) {
      this.ringsUsed += 1;
      const r = big * (0.07 + 0.26 * (1 - (1 - since / 1.5) ** 2));
      m.visible = true; m.position.set(x, WATER + 0.006, z); m.scale.set(r, 1, r);
      m.material.opacity = 0.85 * (1 - since / 1.5);
    }
    for (let i = 0; i < drops; i += 1) {
      const a = i * 2.4 + 0.6, up = (1.25 + 0.5 * Math.sin(i * 3.7)) * Math.sqrt(big), y = up * since - 2.6 * since * since;
      if (y < -0.01) continue;
      const d = this.drops[this.dropsUsed];
      if (!d) return;
      this.dropsUsed += 1;
      d.visible = true;
      d.position.set(x + Math.cos(a) * 0.3 * big * since, WATER + y, z + Math.sin(a) * 0.16 * big * since);
      d.scale.setScalar((0.017 + 0.008 * Math.sin(i * 5.1)) * (0.6 + 0.4 * big));
    }
  },

  /** How far the banks have gone by, `t` seconds into these acts. */
  slid(acts, t) {
    let gone = 0;
    for (const a of acts) {
      for (const s of a.strokes ?? []) gone += (a.act === 'row' ? 0.42 : 0.24) * smooth((t - s) / 1.3);
      const pace = { glide: 0.3, dream: 0.12, bye: 0, cheer: 0.1, ready: 0 }[a.act] ?? 0;
      if (pace) gone += pace * Math.max(0, Math.min(t, a.to) - a.from);
    }
    return gone;
  },

  tick() {
    if (this.page) { const lit = !this.el.sceneEl.getAttribute('sky-environment')?.blackout; this.page.visible = lit; this.round.visible = lit; }
    if (!showing(this.el)) { this.asked = 0; return; }
    const step = stepNumber(), t = stepSeconds(), T = lessonSeconds();
    if (step !== this.wasStep || t < this.wasAt - 0.5) { this.wasStep = step; this.lang = null; this.asked = 0; }
    this.wasAt = t;
    // The clip of the new step is set a moment after the step begins: ask until it has been going a little.
    if (!this.lang || t < 0.6) this.lang = language();
    const all = this.parts[this.lang] ?? this.parts.en;
    const acts = all?.[step - 1] ?? all?.[0];
    if (!acts) return;

    // The duck speaks: once, at its own second.
    if (step === this.data.quackStep && t >= this.data.quack && !this.asked) {
      this.asked = 1;
      if (t - this.data.quack < 0.4) this.el.emit('performer-calls', { id: this.el.id });
    }

    this.ringsUsed = 0; this.dropsUsed = 0;
    for (const m of this.rings) m.visible = false;
    for (const m of this.drops) m.visible = false;
    for (const w of Object.values(this.lines)) w.visible = false;

    let gone = 0;
    for (let i = 0; i < step - 1; i += 1) gone += this.slid(all[i], this.lengths[i] ?? 8);
    gone += this.slid(acts, t);

    /* How everything is before the acts of this step say otherwise. */
    const b = { x: 0, z: BOAT_Z, size: 1, up: 0, rock: 0, dip: 0, shine: -1 };
    const k = { yaw: -0.85, head: 0.62, up: 0.1, roll: 0, eyes: 'open', mouth: 'smile', hold: 0, swing: 1, deep: 0, amp: 1, pat: 0, trail: 0, back: 0, wave: 0, both: 0, clap: 0, bob: 0, sway: 0, bank: null };
    const p = { dusk: 0, stars: 0, leaf: -1, merry: [], tied: 0, rope: 0, fly: 0, friends: 1, away: 0 };
    // Step 6 begins where the dream of step 5 left off.
    if (step === 6) { p.dusk = 1 - ramp(t, 0, 1.1); b.up = 0.2 * p.dusk; p.stars = 1 - ramp(t, 0, 0.6); k.back = 1 - ramp(t, 0, 0.8); }

    for (const [n, a] of acts.entries()) {
      const last = n === acts.length - 1, end = last ? 999 : a.to;
      const on = during(t, n ? a.from - 0.1 : -9, end, 0.3), w = a.words ?? [];
      switch (a.act) {
        // words: hello, the title.
        case 'hello': {
          const WALK = [2.0, 3.7], LOOSE = 4.0, JUMP = [4.4, 5.15];
          const go = clamp01((t - WALK[0]) / (WALK[1] - WALK[0])), jump = clamp01((t - JUMP[0]) / (JUMP[1] - JUMP[0]));
          const cast = ramp(t, 6.4, 8.4);
          b.z = mix(TIED_Z, BOAT_Z, cast);
          p.tied = 1; p.rope = 1 - ramp(t, LOOSE, LOOSE + 0.35);
          if (jump < 1) k.bank = { x: mix(-2.95, -1.35, smooth(go)), walk: go > 0 && go < 1 ? 1 : 0, go, jump };
          const landed = t - JUMP[1];
          if (landed > 0) { b.rock += 0.07 * Math.exp(-landed * 1.6) * Math.sin(landed * 7); b.dip -= 0.05 * Math.exp(-landed * 2.2) * Math.cos(landed * 7); }
          this.splash(-1.75, b.z + 0.3, landed, 1.1); this.splash(0.4, b.z + 0.5, landed - 0.05, 1.2, 0);
          k.yaw = mix(t < WALK[0] - 0.2 ? 0.1 : mix(0.1, 1.0, during(t, WALK[0] - 0.2, WALK[1] + 0.1, 0.25)), -0.85, smooth(jump));
          k.head = mix(-0.1, 0.62, smooth(jump));
          k.wave = Math.max(during(t, w[0] - 0.35, WALK[0] - 0.1, 0.25), during(t, 7.6, 9.6, 0.35));
          k.loose = during(t, WALK[1], JUMP[0], 0.2);
          k.both = bell(t, JUMP[0] - 0.05, JUMP[1] + 0.2);
          k.hold = ramp(t, 5.7, 6.4) * (1 - during(t, 7.5, 9.7, 0.35) * 0.999);
          k.swing = 0.25; k.sway = 0.6 * ramp(t, 6.4, 7);
          k.mouth = t < WALK[0] || jump > 0 ? 'laugh' : 'smile';
          break;
        }
        // strokes: one at each "row"; words: boat (and when the oars are taken up again).
        case 'row': {
          const s = strokeAt(a.strokes, t);
          const pat = w.length ? during(t, w[0] - 0.12, w[1], 0.16) : 0;
          if (on > 0) {
            k.hold = Math.max(k.hold, on * (1 - pat)); k.swing = s.swing; k.deep = s.deep * (1 - pat); k.amp = 1;
            k.pat = pat; k.mouth = pat > 0.4 || t > w[1] ? 'laugh' : 'smile';
            k.eyes = pat > 0.5 ? 'happy' : 'open';
          }
          for (const q of a.strokes) { b.x += 0.1 * bell(t, q + 0.05, q + 1.2); b.rock += 0.016 * bell(t, q, q + 0.7); this.blades(q, t, 1); }
          if (w.length) b.shine = t - w[0];
          break;
        }
        // words: gently, down, stream.
        case 'glide': {
          k.trail = Math.max(k.trail, during(t, a.from + 0.15, end, 0.5));
          if (on > 0.5) { k.mouth = 'smile'; k.roll = 0.12; k.up = -0.12; k.sway = 0.4; }
          p.leaf = (t - a.from) / Math.max(4.2, a.to - a.from + (last ? 0.6 : 0.3));
          for (let q = a.from + 0.7; q < Math.min(t, a.to); q += 0.75) this.splash(-0.42 - 0.25 * (t - q), BOAT_Z + 0.62, t - q, 0.5, 0);
          break;
        }
        // merry: each "merrily" and who is merry at it (child, fish, ducks, frog, or all).
        case 'merry': {
          p.merry.push(...a.merry);
          const s = strokeAt(a.strokes ?? [], t);
          const lift = Math.max(0, ...a.merry.map(([at, kind]) => (kind === 'child' || kind === 'all' ? during(t, at - 0.1, at + 0.62, 0.16) : 0)));
          if (on > 0) { k.hold = Math.max(k.hold, on * (1 - lift)); k.both = Math.max(k.both, lift); k.swing = s.swing; k.deep = s.deep * (1 - lift); k.amp = 0.62; k.sway = on; k.mouth = 'laugh'; k.eyes = lift > 0.3 ? 'happy' : 'open'; }
          for (const [at] of a.merry) { k.bob += bell(t, at, at + 0.5); b.rock += 0.045 * bell(t, at, at + 0.34) - 0.045 * bell(t, at + 0.34, at + 0.68); }
          for (const q of a.strokes ?? []) this.blades(q, t, 0.62);
          p.fly = Math.max(p.fly, during(t, a.merry[0][0] + 0.4, last ? a.to - 0.9 : a.to + 0.3, 0.9));
          break;
        }
        // words: life, dream.
        case 'dream': {
          const sleep = during(t, w[0], end, 1.3);
          p.dusk = Math.max(p.dusk, during(t, w[0] - 0.05, last ? 999 : a.to + 0.7, 1.1));
          p.stars = Math.max(p.stars, during(t, w[1] - 0.2, last ? 999 : a.to + 0.4, 1.0));
          k.back = Math.max(k.back, sleep);
          b.up = Math.max(b.up, 0.2 * during(t, w[1] - 0.5, last ? 999 : a.to + 0.6, 1.9));
          if (on > 0.5) { k.mouth = 'smile'; k.sway = 0.35; if (t > w[1] + 0.3) k.eyes = 'sleep'; }
          break;
        }
        // Before the whole rhyme: come, all together.
        case 'ready':
          if (on > 0.4) { k.wave = during(t, 0.7, a.to - 0.5, 0.3); k.mouth = 'laugh'; k.sway = 0.6; }
          k.hold = Math.max(k.hold, during(t, a.to - 0.6, a.to + 0.2, 0.4));
          break;
        // After it: the morning is back, and everyone is glad.
        case 'cheer':
          if (on > 0.4) { k.both = on; k.mouth = 'laugh'; k.eyes = 'happy'; k.sway = 1; k.bob += Math.abs(Math.sin((t - a.from) * 3.2)) * on; }
          p.glad = on; p.gladAt = a.from + 0.7;
          break;
        // words: well done, bye bye, little boat.
        case 'bye': default: {
          k.clap = during(t, w[0] - 0.2, w[1] - 0.15, 0.25);
          k.wave = Math.max(during(t, w[1] - 0.1, w[2] - 0.1, 0.25), during(t, 5.6, 99, 0.4));
          k.mouth = 'laugh';
          k.head = 0.7; k.yaw = -0.6;
          const s = strokeAt(a.strokes, t);
          k.hold = during(t, w[2] - 0.15, 5.6, 0.3); k.swing = s.swing; k.deep = s.deep;
          for (const q of a.strokes) this.blades(q, t, 1);
          p.away = ramp(t, w[2], 6.9);
          break;
        }
      }
      if (a.line && this.lines[a.line]) {
        const line = this.lines[a.line];
        const show = Math.min(pop(t, a.lineAt ?? a.from), last ? 1 : smooth((a.to - 0.04 - t) / 0.16));
        if (show > 0.01) { line.visible = true; line.scale.setScalar(show); this.shown = line; }
      }
    }

    /* The boat goes away down the stream: first back and small, then off to the right. */
    const far = p.away;
    if (far > 0) {
      b.size = 1 - 0.6 * smooth(far * 1.25); b.x += 1.35 * smooth((far - 0.18) / 0.82); b.z = mix(BOAT_Z, -3.3, smooth(far * 1.6));
    }

    this.playBoat(b, k, p, t, T);
    this.playFriends(p, b, step, t, T);
    this.playStream(p, gone, t, T);
  },

  /** The two blades go in at moment `at`: a ring and a few drops by each, left behind as the boat moves on. */
  blades(at, t, amp) {
    const since = t - at;
    if (since < 0 || since > 1.5) return;
    const { x, z, size } = this.boatAt ?? { x: 0, z: BOAT_Z, size: 1 };
    const px = x + size * (LOCK.x + 0.42 * amp) - 0.3 * since;
    this.splash(px, z + size * 0.82, since, size, 8);
    // Out it comes at the other end of the pull, with a little drip.
    this.splash(x + size * (LOCK.x - 0.42 * amp) - 0.3 * (since - 0.4), z + size * 0.82, since - 0.4, 0.7 * size, 3);
  },

  playBoat(b, k, p, t, T) {
    const kid = this.kid, boat = this.boat;
    this.boatAt = { x: b.x, z: b.z, size: b.size };
    const beat = Math.sin(T * 2.4);
    boat.position.set(b.x, WATER + b.up + b.dip + 0.012 * Math.sin(T * 1.5) + (b.up > 0 ? 0.03 * Math.sin(T * 0.9) * (b.up / 0.2) : 0), b.z);
    boat.rotation.set(0, 0, b.rock + 0.008 * Math.sin(T * 1.2) + 0.02 * k.sway * beat * (1 - k.back));
    boat.scale.setScalar(b.size);

    /* The oars: rowing, or at rest along the boat's side with the blades out of the water. */
    const h = smooth(k.hold);
    const lean = h * (0.26 * k.swing * k.amp - 0.03);
    this.oars.forEach(({ turn }) => {
      const a = mix(-1.3, k.swing * SWING * k.amp, h), e = mix(0.2, mix(HIGH, DIP, k.deep), h);
      turn.rotation.set(e, a, 0);
      // Laid down, it is drawn in along its own length.
      turn.children[0].position.z = -0.36 * (1 - h);
    });

    /* The child: on the bank, in the air, or in the boat. */
    const g = kid.group, onBank = k.bank;
    g.position.set(SEAT.x, SEAT.y, SEAT.z - 0.13 * k.trail);
    let sit = 1;
    if (onBank) {
      const u = smooth(onBank.jump);
      sit = u;
      const bx = onBank.x - b.x, by = BANK - WATER, bz = FAR - 0.24 - b.z;
      const hop = 0.42 * Math.sin(Math.PI * onBank.jump) + (onBank.walk ? 0.035 * Math.abs(Math.sin(onBank.go * 14)) : 0);
      g.position.set(mix(bx, SEAT.x, u), mix(by, SEAT.y, u) + hop, mix(bz, SEAT.z, u));
    }
    // To wave or to clap it turns to us, so that no hand is before its face.
    const front = Math.max(k.wave, k.both, k.clap) * sit;
    g.rotation.y = mix(mix(k.yaw, -0.2, front), -0.62, k.back);
    const tilt = -0.3 * k.trail, back = -0.3 * k.back;
    kid.body.rotation.set(lean + back + 0.1 * k.trail, 0, tilt + 0.075 * k.sway * beat * (1 - k.back));
    // It leans from the seat, not from the feet.
    C.set(0, 0.235, 0).applyEuler(kid.body.rotation);
    kid.body.position.set(-C.x + 0.04 * k.trail, 0.235 - C.y + 0.03 * k.bob, -C.z);
    kid.legs.forEach((leg, i) => {
      const swing = onBank?.walk ? 0.6 * Math.sin(onBank.go * 14 + i * Math.PI) : 0;
      leg.rotation.set(mix(swing, -1.35 - lean - back, sit), sit * (-1.5 - g.rotation.y), 0, 'YXZ');
      leg.scale.setScalar(mix(1, 0.72, sit));
    });
    kid.head.rotation.set(-k.up - lean * 0.6 - back * 0.3, mix(mix(k.head, 0.1, front), 0.5, k.back), k.roll - tilt * 0.7 + 0.05 * k.sway * beat * (1 - k.back), 'YXZ');

    // The hands. In the child's own plan they rest on the knees; the oars, the boat's side and the water are the boat's, and are brought over.
    g.updateMatrix(); kid.body.updateMatrix();
    const home = (this.inBoat ??= new THREE.Matrix4()).multiplyMatrices(g.matrix, kid.body.matrix).invert();
    const [L, R] = kid.hands;
    L.set(-0.15, 0.3, 0.16); R.set(0.15, 0.3, 0.16);
    kid.bend[0].set(-1, -0.6, -0.4); kid.bend[1].set(1, -0.6, -0.4);
    if (onBank) { const sw = onBank.walk ? 0.12 * Math.sin(onBank.go * 14) : 0; L.lerp(C.set(-0.2, 0.27, sw + 0.02), 1 - sit); R.lerp(C.set(0.2, 0.27, 0.02 - sw), 1 - sit); }
    if (h > 0) {
      this.oars.forEach(({ lock, turn }, i) => {
        C.set(0, 0, -IN).applyEuler(turn.rotation);
        C.z *= lock.scale.z; C.add(lock.position).applyMatrix4(home);
        kid.hands[i ? 0 : 1].lerp(C, h);
      });
    }
    if (k.pat > 0) R.lerp(C.set(SEAT.x + 0.3, RIM + 0.1 + 0.09 * Math.abs(Math.sin(T * 7)), broad((SEAT.x + 0.3) / HALF) + 0.03).applyMatrix4(home), k.pat);
    if (k.trail > 0) R.lerp(C.set(SEAT.x + 0.32, 0.03 + 0.015 * Math.sin(T * 2), BEAM + 0.17).applyMatrix4(home), k.trail);
    if (k.loose > 0) R.lerp(C.set(-0.02, 0.32, 0.26), k.loose);
    if (k.clap > 0) { const gap = 0.045 + 0.07 * Math.abs(Math.sin(T * 6)); L.lerp(C.set(-gap, 0.46, 0.24), k.clap); R.lerp(C.set(gap, 0.46, 0.24), k.clap); }
    if (k.wave > 0) { const w = 0.07 * Math.sin(T * 7.5); R.lerp(C.set(0.31 + w, 0.8 - Math.abs(w) * 0.3, 0.08), k.wave); }
    if (k.both > 0) { const w = 0.03 * Math.sin(T * 9); L.lerp(C.set(-0.29 - w, 0.83, 0.05), k.both); R.lerp(C.set(0.29 + w, 0.83, 0.05), k.both); }
    if (k.back > 0) {
      L.lerp(onHead(kid, -0.15, -0.03, -0.13, C), k.back); R.lerp(onHead(kid, 0.15, -0.03, -0.13, C), k.back);
      kid.bend[0].lerp(C.set(-1, 0.25, 0.1), k.back); kid.bend[1].lerp(C.set(1, 0.25, 0.1), k.back);
    }
    layArms(kid);

    let eyes = k.eyes;
    if (eyes === 'open' && ((T + 1.3) % 3.4) < 0.13) eyes = 'sleep';
    look(kid, eyes, k.mouth);
    kid.face.middles.position.set((k.trail > 0.5 ? 0.6 : 0) * kid.face.reach, (k.trail > 0.5 ? -0.8 : 0) * kid.face.reach, 0);

    /* "Your boat": light runs along its side. */
    this.glints.forEach((s, i) => {
      const u = (b.shine - i * 0.16) / 0.95;
      if (u <= 0 || u >= 1) { s.visible = false; return; }
      shine(s, b.x + mix(-0.2, 1.5, u) - i * 0.12, WATER + 0.27 + 0.05 * i, b.z + BEAM + 0.1, 0.44 - 0.07 * i, 1.8 * Math.sin(Math.PI * u));
    });
  },

  playFriends(p, b, step, t, T) {
    const bobs = (who) => p.merry.filter(([, kind]) => kind === who || kind === 'all').map(([at]) => at);
    const glad = p.glad ?? 0, asleep = p.dusk > 0.6;

    /* The ducks come down the stream in step 3 and stay by the stern; at the end they follow the boat. */
    const come = step < 3 ? 0 : step === 3 ? ramp(t, -0.6, 3.2) : 1;
    this.ducks.forEach((d, i) => {
      d.group.visible = come > 0.001;
      if (!d.group.visible) return;
      let x = DUCK.x - [0, 0.47, 0.84][i] - 2.6 * (1 - come), z = DUCK.z - 0.05 * i, size = [1, 0.62, 0.62][i];
      let hop = 0;
      for (const at of bobs('ducks')) hop += 0.13 * bell(t, at + i * 0.13, at + 0.36 + i * 0.13) + 0.05 * bell(t, at + 0.45 + i * 0.13, at + 0.7 + i * 0.13);
      if (glad) hop += 0.07 * glad * Math.abs(Math.sin(T * 3.4 + i));
      if (p.away > 0) {
        const f = smooth((p.away - 0.12 - i * 0.05) / (0.88 - i * 0.05));
        x = mix(x, 0.28 - i * 0.22, f); z = mix(z, -3.2, smooth(f * 2)); size *= 1 - 0.55 * smooth(f * 1.6);
      }
      d.group.position.set(x, WATER - 0.02 + hop + 0.012 * Math.sin(T * 2.2 + i), z);
      d.group.scale.setScalar(size);
      d.group.rotation.set(0, -0.35, 0.05 * Math.sin(T * 2.2 + i) + 0.9 * hop);
      const quack = i === 0 && step === this.data.quackStep ? during(t, this.data.quack, this.data.quack + 0.9, 0.08) * (0.55 + 0.45 * Math.sin((t - this.data.quack) * 20)) : 0;
      d.jaw.rotation.z = -0.75 * Math.max(quack, hop > 0.03 ? 0.6 : 0);
      d.neck.rotation.z = 0.05 * Math.sin(T * 1.4 + i) + 0.22 * quack;
      d.open.visible = !asleep; d.shut.visible = asleep;
      if (hop < 0.02 && come < 1 && i === 0) this.splash(x - 0.3, z + 0.05, (T * 0.8) % 1.2, 0.6, 0);
    });

    /* The fish: a leap in one round arc over the ducks' end of the stream. */
    this.fish.visible = false;
    for (const at of [...bobs('fish'), ...(glad > 0.5 ? [p.gladAt ?? 0] : [])]) {
      const u = (t - at) / 0.85;
      const x0 = -3.8, x1 = -2.62, z = -3.1;
      if (u > -0.05 && u < 1.05) {
        const s = clamp01(u);
        this.fish.visible = true;
        this.fish.position.set(mix(x0, x1, s), WATER - 0.1 + 1.15 * 4 * s * (1 - s), z);
        this.fish.rotation.set(0, -0.15, Math.atan2(1.15 * 4 * (1 - 2 * s), 2.2));
        this.fish.scale.setScalar(1.35);
      }
      this.splash(x0, z, t - at, 1.2, 8); this.splash(x1, z, t - at - 0.82, 1.3, 9);
    }

    /* The frog on its leaf: one hop, one leaf. */
    const hops = bobs('frog');
    let on = 0, hop = 0, push = 0;
    for (const at of hops) {
      const u = (t - at) / 0.62;
      if (u >= 1) { on = 1 - on; push = Math.max(push, Math.exp(-(t - at - 0.62) * 3)); } else if (u > 0) { hop = u; }
    }
    const way = hop ? smooth(hop) : 0, from = this.pads[on].userData.at, to = this.pads[1 - on].userData.at;
    const fx = mix(from[0], to[0], way), fz = mix(from[1], to[1], way), air = 0.42 * Math.sin(Math.PI * hop) + 0.05 * glad * Math.abs(Math.sin(T * 3.6));
    this.frog.group.position.set(fx, WATER + 0.025 + air + 0.01 * Math.sin(T * 1.7), fz);
    const squash = hop ? 1 + 0.14 * Math.sin(Math.PI * hop) : 1 - 0.12 * push * Math.cos((1 - push) * 9);
    this.frog.group.scale.set(0.5 / Math.sqrt(squash), 0.5 * squash, 0.5);
    this.frog.group.rotation.set(0, -0.28, hop ? (on ? 0.22 : -0.22) * Math.sin(Math.PI * hop) : 0);
    const blink = ((T + 2.1) % 4.1) < 0.13 || asleep;
    this.frog.open.visible = !blink; this.frog.shut.visible = blink;
    for (const at of hops) this.splash(to[0], to[1] + 0.18, t - at - 0.6, 1.3, 4);
    this.pads.forEach((m, i) => { m.position.set(m.userData.at[0], WATER + 0.006 - (i === on ? 0.02 * push : 0), m.userData.at[1]); m.rotation.z = 0.02 * Math.sin(T * 1.6 + i * 2); });

    /* The dragonfly dances over the leaves. */
    const f = p.fly;
    this.fly.group.visible = f > 0.01;
    if (f > 0.01) {
      this.fly.group.position.set(2.85 + 0.2 * Math.sin(T * 1.5) + 2.4 * (1 - f), 1.42 + 0.09 * Math.sin(T * 3.1) + 0.5 * (1 - f), -2.5);
      this.fly.group.rotation.set(0.35, 0.35, 0.12 * Math.sin(T * 2));
      this.fly.group.scale.setScalar(1.3);
      for (const w of this.fly.wings) w.rotation.set(w.userData.s * (0.62 + 0.35 * Math.sin(T * 38)), 0, w.userData.lean, 'ZXY');
    }
  },

  playStream(p, gone, t, T) {
    const d = p.dusk;
    this.page.material.color.copy(this.day).lerp(this.dusk, d);
    this.round.material.opacity = mix(0.45, 0.13, d);
    stuff().color.setRGB(mix(1, 0.8, d), mix(1, 0.76, d), mix(1, 0.98, d));
    this.water.material.color.setRGB(mix(1, 0.95, d), mix(1, 0.68, d), mix(1, 0.86, d));
    this.foam.color.setRGB(mix(1, 0.86, d), mix(1, 0.84, d), 1);
    this.dropStuff.color.set('#eaf8ff');
    for (const line of Object.values(this.lines)) for (const { material, day, dusk } of line.userData.inks) material.color.copy(day).lerp(dusk, smooth((d - 0.42) / 0.14));

    const flow = T * 0.17;
    for (const m of this.curls) { const { x, z, i } = m.userData; m.position.set(along(x, -flow, 6.5), WATER + 0.002 + 0.008 * Math.sin(T * 2 + i), z); }
    for (const m of this.streaks) { const { x, z } = m.userData; m.position.set(along(x, -flow * 0.8, 6), WATER + 0.004, z); }
    for (const m of this.bankside) m.position.x = along(m.userData.x, gone, m.userData.half);

    const px = -1.98 - gone;
    this.post.visible = px > -7;
    this.post.position.set(px, BANK - 0.02, FAR - 0.16);
    this.rope.visible = p.rope > 0.02;
    this.rope.position.set(px, BANK - 0.02, FAR - 0.16);
    this.rope.scale.set(p.rope, p.rope, p.rope);

    /* The leaf the stream carries by. */
    const u = p.leaf;
    this.leaf.visible = u > 0 && u < 1.2;
    if (this.leaf.visible) {
      this.leaf.position.set(mix(-0.2, 1.65, u), WATER + 0.012 * Math.sin(T * 2.4), -2.08);
      this.leaf.rotation.set(0, 0.3 * Math.sin(T * 0.8), 0.06 * Math.sin(T * 2.1));
      this.leaf.scale.setScalar(1.25 * smooth(u * 14) * smooth((1.2 - u) * 6));
    }

    /* The dream's own sky: slow stars, soft clouds under and about the boat. */
    for (const s of this.stars) {
      const { x, y, size, i } = s.userData, here = smooth(p.stars * 2.2 - i * 0.13);
      shine(s, x + 0.05 * Math.sin(T * 0.3 + i), y + 0.04 * Math.sin(T * 0.5 + i * 2), -4.4, size * 1.5 * (0.85 + 0.15 * Math.sin(T * 1.3 + i * 1.7)) * here, here);
    }
    for (const [i, c] of this.clouds.entries()) {
      const [x, y, z] = c.userData.at, here = smooth(d * 1.3 - 0.12 * i);
      c.visible = here > 0.01;
      c.position.set(x + 0.09 * Math.sin(T * 0.35 + i * 2), y - 0.12 * (1 - here) + 0.02 * Math.sin(T * 0.8 + i), z);
      c.scale.setScalar(Math.max(0.01, here));
    }
  },

  remove() {
    stuff().color.set('#ffffff');
    this.el.removeObject3D('mesh');
  },
});
