/**
 * The players of the poem "बंदर मामा पहन पजामा" (bandarnatak.js), and what
 * they wear and hold.
 *
 *   monkey()     Uncle Monkey: a big brown soft toy with round ears, a cheeky
 *                face and a long curly tail; and his clothes, each its own
 *                piece, so it can go on at its word: striped pajama, a loose
 *                kurta whose sleeves flap past his hands, a cap, curly shoes
 *   girl()       the girl who serves
 *   rabbit()     a guest, who fetches the water
 *   squirrel()   a guest, who fans him
 *
 * Every figure is the same few pieces (hips, body, head, two arms with an
 * elbow, two legs with a knee), and is put into a pose afresh each frame
 * (`apply`), so a paused lesson holds still. A hand is told where to be and
 * the shoulder and elbow are worked out.
 *
 * A mouth is one small surface lying on the muzzle, drawn again each frame
 * from four numbers (how wide, how open, how curved, how round): so a smile
 * opens into a gasp and does not jump from one picture to another.
 *
 * Registers nothing; bandarnatak.js uses it.
 */

import { mergeParts, place } from './terrain.js';

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const smooth = (k) => { const c = clamp(k); return c * c * (3 - 2 * c); };
export const mix = (a, b, k) => a + (b - a) * k;

const INK = '#3a2012';
const DOWN = new THREE.Vector3(0, -1, 0);
const V = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Vector3();
const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion();

/* ----------------------------------------------------- making things -- */

export const ball = (r, x, y, z, color, turn = {}, shade = [0.84, 1.06], across = 16, up = 12) => ({ geometry: new THREE.SphereGeometry(r, across, up), matrix: place(x, y, z, turn), color, shade });
export const tube = (top, foot, long, x, y, z, color, turn = {}, sides = 20, shade = [0.86, 1.04]) => ({ geometry: new THREE.CylinderGeometry(top, foot, long, sides, 1, true), matrix: place(x, y, z, turn), color, shade });
export const rodlike = (top, foot, long, x, y, z, color, turn = {}, sides = 16, shade = [0.86, 1.04]) => ({ geometry: new THREE.CylinderGeometry(top, foot, long, sides), matrix: place(x, y, z, turn), color, shade });
export const pill = (r, long, x, y, z, color, turn = {}, shade = [0.88, 1.04]) => ({ geometry: new THREE.CapsuleGeometry(r, long, 5, 12), matrix: place(x, y, z, turn), color, shade });
export const ring = (r, thick, x, y, z, color, turn = {}, arc = Math.PI * 2, across = 28) => ({ geometry: new THREE.TorusGeometry(r, thick, 7, across, arc), matrix: place(x, y, z, turn), color });

let paint = null;
export function toyPaint() {
  paint ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0, side: THREE.DoubleSide, toneMapped: false });
  return paint;
}
let flat = null;
/** For what is drawn ON a face: always its own colour, in shade or out of it. */
function facePaint() {
  flat ??= new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false, fog: false });
  return flat;
}
export function made(parts, { casts = true, takes = false, material = toyPaint() } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = takes;
  return mesh;
}
const drawn = (parts) => made(parts, { casts: false, material: facePaint() });
const group = (...children) => { const g = new THREE.Group(); if (children.length) g.add(...children); return g; };

/* ------------------------------------------------------------- mouth -- */

const COLS = 18, ROWS = 4;
/** The four layers of a mouth, back to front: lips, the dark inside, the top teeth, the tongue. */
const LAYERS = ['#7c2a1c', '#4a100e', '#ffffff', '#f2808c'];

/** `muzzle`: the middle and half-sizes of the round thing the mouth lies on. `size`: what its numbers are measured in. */
function mouthOn(muzzle, y, size) {
  const count = LAYERS.length * (COLS + 1) * (ROWS + 1);
  const position = new Float32Array(count * 3), colour = new Float32Array(count * 3), index = [];
  const c = new THREE.Color();
  LAYERS.forEach((hex, layer) => {
    c.set(hex);
    const first = layer * (COLS + 1) * (ROWS + 1);
    for (let i = 0; i < (COLS + 1) * (ROWS + 1); i += 1) c.toArray(colour, (first + i) * 3);
    for (let i = 0; i < COLS; i += 1) {
      for (let j = 0; j < ROWS; j += 1) {
        const a = first + i * (ROWS + 1) + j, b = a + ROWS + 1;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, facePaint());
  mesh.frustumCulled = false;
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  const [mx, my, mz, rx, ry, rz] = muzzle;
  const skin = (px, py, lift) => mz + rz * Math.sqrt(Math.max(0.03, 1 - ((px - mx) / rx) ** 2 - ((py - my) / ry) ** 2)) + lift;

  /** w: half its width. h: how far open. c: how much the corners turn up. r: 0 opens downward (a laugh), 1 opens both ways (an "oh"). skew: one corner higher. */
  mesh.userData.draw = ({ w = 0.5, h = 0, c: curve = 0.3, r = 0, skew = 0, dy = 0, teeth = 1 }) => {
    const thin = 0.045 * size;
    let n = 0;
    LAYERS.forEach((_, layer) => {
      for (let i = 0; i <= COLS; i += 1) {
        const u = (i / COLS) * 2 - 1, belly = Math.sqrt(Math.max(0, 1 - u * u));
        const lips = layer === 0;
        const across = (w + (lips ? 0.06 : 0)) * size;
        const x = mx + u * across;
        const line = y + (dy + curve * (u * u - 0.4) + skew * u) * size;
        let top = line + r * h * 0.5 * belly * size, low = line - (1 - r * 0.5) * h * belly ** 0.8 * size;
        if (lips) { top += thin * (0.35 + 0.65 * belly); low -= thin * (0.35 + 0.65 * belly); }
        if (layer === 2) { const deep = Math.min(0.17 * size, (top - low) * 0.4) * (h > 0.2 ? teeth : 0); low = top - deep; }
        if (layer === 3) { const high = (top - low) * 0.42 * clamp((0.75 - Math.abs(u)) * 4) * (h > 0.2 ? 1 : 0); top = low + high; }
        for (let j = 0; j <= ROWS; j += 1) {
          const py = mix(top, low, j / ROWS);
          position[n] = x; position[n + 1] = py; position[n + 2] = skin(x, py, (0.012 + layer * 0.012) * size);
          n += 3;
        }
      }
    });
    geometry.attributes.position.needsUpdate = true;
  };
  return mesh;
}

/* -------------------------------------------------------------- face -- */

/**
 * Eyes, brows and mouth. `eye`: [half the space between, height, how far
 * forward, size]. `lid`: the colour of the skin round the eyes.
 */
function faceOn(skull, { eye: [ex, ey, ez, er], muzzle, mouthY, size, lid, lash = false }) {
  const f = { er };
  f.whites = drawn([-1, 1].map((s) => ball(er, s * ex, ey, ez, '#ffffff', { sy: 1.12, sz: 0.5 }, [0.97, 1], 20, 14)));
  f.rims = drawn([-1, 1].map((s) => ball(er * 1.1, s * ex, ey, ez - er * 0.1, INK, { sy: 1.12, sz: 0.45 }, [1, 1], 20, 14)));
  f.pupils = drawn([-1, 1].flatMap((s) => [
    ball(er * 0.56, s * ex * 0.94, ey, ez + er * 0.3, '#24130b', { sz: 0.42 }, [1, 1], 16, 12),
    ball(er * 0.2, s * ex * 0.94 + er * 0.2, ey + er * 0.24, ez + er * 0.5, '#ffffff', { sz: 0.5 }, [1, 1], 10, 8),
    ball(er * 0.09, s * ex * 0.94 - er * 0.2, ey - er * 0.2, ez + er * 0.5, '#ffffff', { sz: 0.5 }, [1, 1], 8, 6),
  ]));
  f.happy = drawn([-1, 1].map((s) => ring(er * 0.82, er * 0.17, s * ex, ey - er * 0.35, ez + er * 0.42, INK, {}, Math.PI, 16)));
  f.shut = drawn([-1, 1].map((s) => ring(er * 0.82, er * 0.15, s * ex, ey + er * 0.3, ez + er * 0.42, INK, { rz: Math.PI }, Math.PI, 16)));
  // Half-shut lids, for a proud look.
  f.lids = made([-1, 1].flatMap((s) => [
    { geometry: new THREE.SphereGeometry(er * 1.14, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.44), matrix: place(s * ex, ey, ez, { sy: 1.12, sz: 0.62, rx: 0.18 }), color: lid },
  ]), { casts: false });
  f.brows = [-1, 1].map((s) => {
    const b = drawn([pill(er * 0.13, er * 1.05, 0, 0, 0, INK, { rz: Math.PI / 2 }, [1, 1])]);
    b.position.set(s * ex * 1.04, ey + er * 1.6, ez - er * 0.22);
    b.userData.y = b.position.y;
    return b;
  });
  if (lash) f.whites.add(drawn([-1, 1].flatMap((s) => [0, 1].map((k) => pill(er * 0.07, er * 0.3, s * (ex + er * (0.98 + 0.12 * k)), ey + er * (0.72 - 0.34 * k), ez, INK, { rz: -s * (0.9 + 0.3 * k) }, [1, 1])))));
  f.mouth = mouthOn(muzzle, mouthY, size);
  skull.add(f.rims, f.whites, f.pupils, f.happy, f.shut, f.lids, ...f.brows, f.mouth);
  return f;
}

/** The mouths the play uses. */
export const MOUTH = {
  smile: { w: 0.52, h: 0, c: 0.32 },
  grin: { w: 0.6, h: 0.42, c: 0.3 },
  laugh: { w: 0.62, h: 0.78, c: 0.24 },
  smirk: { w: 0.48, h: 0, c: 0.3, skew: 0.14 },
  oh: { w: 0.24, h: 0.5, c: 0, r: 0.9 },
  hot: { w: 0.44, h: 1.02, c: -0.05, r: 0.55, teeth: 0.7 },
  blow: { w: 0.13, h: 0.24, c: 0, r: 1 },
  chew: { w: 0.26, h: 0, c: 0.2 },
  aah: { w: 0.42, h: 0.62, c: 0.12, r: 0.35 },
};

/* ------------------------------------------------------------ figure -- */

/**
 * The skeleton every figure shares.
 *   leg: { x, thigh, shin, ankle }  shoulder: [x, y]  arm: half its length
 *   neck: height of the neck over the hips   head: height of the skull over the neck
 */
function figure({ leg, shoulder, arm, neck, head }) {
  const f = { leg, sx: shoulder[0], sy: shoulder[1], a: arm, tall: leg.ankle + leg.thigh + leg.shin };
  f.group = group(); f.turn = group(); f.hips = group(); f.body = group(); f.head = group(); f.skull = group();
  f.group.add(f.turn); f.turn.add(f.hips); f.hips.add(f.body); f.body.add(f.head); f.head.add(f.skull);
  f.head.position.y = neck; f.skull.position.y = head;
  f.legs = [-1, 1].map((s) => {
    const hip = group(), knee = group(), foot = group();
    hip.position.set(s * leg.x, 0, 0); knee.position.y = -leg.thigh; foot.position.y = -leg.shin;
    hip.add(knee); knee.add(foot); f.hips.add(hip);
    return { hip, knee, foot, s };
  });
  f.arms = [-1, 1].map((s) => {
    const top = group(), elbow = group(), hand = group();
    top.position.set(s * shoulder[0], shoulder[1], 0); elbow.position.y = -arm; hand.position.y = -arm;
    top.add(elbow); elbow.add(hand); f.body.add(top);
    return { shoulder: top, elbow, hand, s };
  });
  return f;
}

/** Put the middle of a hand at a place in the body's own space; `out` is the way the elbow goes. */
function reach(f, i, [x, y, z, ox = 0.7, oy = -0.6, oz = -0.35]) {
  const arm = f.arms[i];
  D.set(x, y, z).sub(arm.shoulder.position);
  const more = clamp(D.length() / (f.a * 1.97), 1, 1.4), a = f.a * more;
  arm.shoulder.scale.set(1, more, 1);
  const far = clamp(D.length(), 0.08, a * 1.99);
  D.normalize();
  const bend = Math.acos(clamp(far / (2 * a), -1, 1));
  P.set(arm.s * ox, oy, oz);
  P.addScaledVector(D, -P.dot(D));
  if (P.lengthSq() < 1e-6) P.set(arm.s, 0, 0);
  P.normalize();
  E.copy(D).multiplyScalar(Math.cos(bend)).addScaledVector(P, Math.sin(bend));
  V.copy(D).multiplyScalar(far).addScaledVector(E, -a).normalize();
  Q.setFromUnitVectors(DOWN, E);
  arm.shoulder.quaternion.copy(Q);
  V.applyQuaternion(Q2.copy(Q).invert());
  // The arm is stretched along its own length only while it is straight, so the elbow may be turned after it.
  arm.elbow.quaternion.setFromUnitVectors(DOWN, V);
}

/**
 * Where the hands go for each gesture, for any figure: measured in its own
 * arm (`a` is half an arm). `t` keeps it moving.
 */
export const HANDS = {
  rest: (f, s, t) => [s * (f.sx + 0.42 * f.a), f.sy - 1.72 * f.a + 0.03 * f.a * Math.sin(t * 1.7 + s), 0.25 * f.a],
  wave: (f, s, t) => [s * (f.sx + 1.05 * f.a + 0.32 * f.a * Math.sin(t * 8.5)), f.sy + 1.28 * f.a, 0.45 * f.a, 1, -0.4, 0],
  hips: (f, s) => [s * (f.sx + 0.12 * f.a), f.sy - 1.42 * f.a, 0.55 * f.a, 1, 0.1, -0.5],
  namaste: (f, s, t) => [s * 0.2 * f.a, f.sy - 0.42 * f.a + 0.03 * f.a * Math.sin(t * 3), 1.3 * f.a, 1, -0.5, 0],
  clap: (f, s, t) => [s * (0.2 + 0.62 * Math.abs(Math.sin(t * 6.5))) * f.a, f.sy - 0.3 * f.a, 1.35 * f.a, 1, -0.6, 0],
  cheer: (f, s, t) => [s * (f.sx + 0.62 * f.a), f.sy + (1.55 + 0.16 * Math.sin(t * 9 + s)) * f.a, 0.35 * f.a, 1, 0, 0],
  open: (f, s, t) => [s * (f.sx + 1.6 * f.a), f.sy - 0.12 * f.a + 0.08 * f.a * Math.sin(t * 5), 0.6 * f.a, 0.2, -1, -0.2],
  rub: (f, s, t) => [s * 0.16 * f.a, f.sy - 0.75 * f.a + s * 0.17 * f.a * Math.sin(t * 13), 1.35 * f.a, 1, -0.6, 0],
  cheeks: (f, s) => [s * f.cheek[0], f.cheek[1], f.cheek[2], 1, -0.7, 0.2],
  giggle: (f, s, t) => (s < 0 ? [f.lip[0] - 0.06 * f.a, f.lip[1] + 0.03 * f.a * Math.sin(t * 14), f.lip[2] + 0.3 * f.a, 1, -0.9, 0] : [f.sx * 0.5, f.sy - 1.15 * f.a, 1.0 * f.a, 1, -0.2, 0]),
  fan: (f, s, t) => [s * (1.18 + 0.12 * Math.sin(t * 19)) * f.a, f.lip[1] + (-0.12 + 0.36 * Math.sin(t * 19 + (s > 0 ? 1.6 : 0))) * f.a, f.lip[2] + 0.12 * f.a, 1, -0.8, 0],
  gasp: (f, s) => [s * (f.cheek[0] + 0.55 * f.a), f.cheek[1] - 0.1 * f.a, f.cheek[2] + 0.2 * f.a, 1, -0.8, 0],
  belly: (f, s, t) => [s * 0.5 * f.a, f.sy - 1.12 * f.a + 0.05 * f.a * Math.sin(t * 12 + s), 1.12 * f.a, 1, -0.3, 0],
};

/** Everybody at rest. An act changes what it needs, then the figure is put into the pose by `apply`. */
export function pose(x, z, more = {}) {
  return {
    x, y: 0, z, yaw: 0, roll: 0, pitch: 0, crouch: 0, squash: 0, lean: 0, tilt: 0, twist: 0, nod: 0, turn: 0, cock: 0,
    hands: ['rest', 'rest'], mouth: MOUTH.smile, eyes: 'open', lids: false, brow: 0, frown: 0, gaze: [0, 0], wide: 1,
    legs: null, stride: 0, amp: 0, sit: 0, show: true, ...more,
  };
}

/** Put a figure into a pose. `t` is the lesson's clock: it breathes and blinks by it. */
export function apply(f, p, t) {
  f.group.visible = p.show;
  if (!p.show) return;
  f.group.position.set(p.x, p.y, p.z);
  f.group.rotation.set(0, p.yaw, 0);
  f.turn.rotation.set(p.pitch, 0, p.roll);
  const { thigh, shin, ankle } = f.leg;
  const c = clamp(p.crouch) * 1.05;
  f.hips.position.y = mix(ankle + (thigh + shin) * Math.cos(c), f.seat ?? 0.17, p.sit);
  f.legs.forEach((leg, i) => {
    const own = p.legs?.[i];
    const swing = Math.sin(p.stride + (i ? Math.PI : 0)) * p.amp, back = Math.max(0, Math.cos(p.stride + (i ? Math.PI : 0))) * p.amp;
    let hx = -c - swing * 0.75, kn = 2 * c + back * 1.1, hz = 0;
    if (own) { hx = -(own.lift ?? 0); kn = own.knee ?? 0; hz = leg.s * (own.out ?? 0); }
    leg.hip.rotation.set(mix(hx, -1.42, p.sit), mix(0, leg.s * 0.42, p.sit), hz);
    leg.knee.rotation.set(mix(kn, 0.12, p.sit), 0, 0);
    leg.foot.rotation.set(mix(own ? 0.2 * (own.lift ?? 0) : -(hx + kn), 0.1, p.sit), leg.s * (f.toes ?? 0.5), 0);
  });
  const breath = 0.01 * Math.sin(t * 1.9);
  f.body.rotation.set(p.lean, p.twist, p.tilt);
  f.body.scale.set(1 + p.squash * 0.5, 1 + breath - p.squash, 1 + p.squash * 0.5);
  f.head.rotation.set(p.nod, p.turn, p.cock);
  p.hands.forEach((hand, i) => {
    const s = i ? 1 : -1;
    let at = typeof hand === 'string' ? HANDS[hand](f, s, t) : hand;
    // [where from, where to, how far on the way]
    if (Array.isArray(at[0]) || typeof at[0] === 'string') {
      const from = typeof at[0] === 'string' ? HANDS[at[0]](f, s, t) : at[0], to = typeof at[1] === 'string' ? HANDS[at[1]](f, s, t) : at[1], k = smooth(at[2]);
      at = [0, 1, 2].map((n) => mix(from[n], to[n], k)).concat(k > 0.5 ? to.slice(3) : from.slice(3));
    }
    reach(f, i, at);
  });
  const face = f.face;
  const blink = p.eyes === 'open' && (t * 0.93 + f.sx * 31) % 3.6 < 0.12;
  const eyes = blink ? 'shut' : p.eyes;
  face.whites.visible = face.rims.visible = face.pupils.visible = eyes === 'open';
  face.happy.visible = eyes === 'happy'; face.shut.visible = eyes === 'shut';
  face.lids.visible = p.lids && eyes === 'open';
  face.whites.scale.set(1, 1, 1);
  face.pupils.position.set(clamp(p.gaze[0], -1, 1) * face.er * 0.34, clamp(p.gaze[1], -1, 1) * face.er * 0.34, 0);
  face.brows.forEach((b, i) => {
    b.position.y = b.userData.y + (0.26 * p.brow - (p.lids ? 0.18 : 0)) * face.er;
    b.rotation.z = (i ? 1 : -1) * (-0.12 - 0.35 * p.frown);
  });
  face.mouth.userData.draw(p.mouth);
}

/** A place on a figure, in the space of the stand. */
export function whereIs(root, node, x, y, z, out) {
  node.updateWorldMatrix(true, false);
  return root.worldToLocal(node.localToWorld(out.set(x, y, z)));
}

/* ------------------------------------------------------- uncle monkey -- */

const FUR = '#94552d', DARK = '#7d4524', TAN = '#f6cf9c', PINK = '#f29b8a';
const BLUE = '#2f6fe0', WHITE = '#ffffff';
export const KURTA = '#ffab14', EDGE = '#d81b60', GOLD = '#ffd34d', CAP = '#d3202f', SHOE = '#12986a';

const LEG = { x: 0.125, thigh: 0.25, shin: 0.25, ankle: 0.08 };

/** A round of cloth in up-and-down stripes: `n` stripes between two heights. */
function stripes(top, foot, long, y, n, turn = 0) {
  return Array.from({ length: n }, (_, i) => ({
    geometry: new THREE.CylinderGeometry(top, foot, long, 3, 1, true, turn + (i / n) * Math.PI * 2, (Math.PI * 2) / n),
    matrix: place(0, y, 0), color: i % 2 ? BLUE : WHITE, shade: [0.92, 1.02],
  }));
}
function stripedBall(r, y, n, sy = 1, turn = 0) {
  return Array.from({ length: n }, (_, i) => ({
    geometry: new THREE.SphereGeometry(r, 3, 10, turn + Math.PI / 2 + (i / n) * Math.PI * 2, (Math.PI * 2) / n),
    matrix: place(0, y, 0, { sy }), color: i % 2 ? BLUE : WHITE, shade: [0.96, 1.02],
  }));
}
const thighCloth = () => [...stripes(0.142, 0.15, LEG.thigh, -LEG.thigh / 2, 12), ...stripedBall(0.142, 0, 12)];
const shinCloth = () => [...stripedBall(0.15, 0, 12), ...stripes(0.15, 0.158, LEG.shin - 0.07, -(LEG.shin - 0.07) / 2, 12), ...stripes(0.158, 0.105, 0.045, -LEG.shin + 0.05, 12), rodlike(0.108, 0.108, 0.03, 0, -LEG.shin + 0.02, 0, BLUE)];
const seatCloth = () => [
  ...Array.from({ length: 18 }, (_, i) => ({ geometry: new THREE.CylinderGeometry(0.262, 0.285, 0.13, 3, 1, true, (i / 18) * Math.PI * 2, Math.PI / 9), matrix: place(0, 0.045, 0, { sz: 0.88 }), color: i % 2 ? BLUE : WHITE, shade: [0.94, 1.02] })),
  ...Array.from({ length: 18 }, (_, i) => ({ geometry: new THREE.SphereGeometry(0.285, 3, 6, Math.PI / 2 + (i / 18) * Math.PI * 2, Math.PI / 9, Math.PI / 2, Math.PI / 2), matrix: place(0, -0.02, 0, { sy: 0.5, sz: 0.88 }), color: i % 2 ? BLUE : WHITE, shade: [0.94, 1.02] })),
  tube(0.268, 0.268, 0.055, 0, 0.125, 0, '#ffffff', { sz: 0.88 }, 28),
];

/** The kurta's outline from the neck down: [height over the hips, half its width, its colour]. */
const CUT = [[0.6, 0.12, EDGE], [0.565, 0.16, EDGE], [0.565, 0.16, KURTA], [0.5, 0.27, KURTA], [0.4, 0.315, KURTA], [0.25, 0.345, KURTA], [0.1, 0.375, KURTA], [-0.03, 0.41, KURTA], [-0.09, 0.428, KURTA], [-0.09, 0.428, GOLD], [-0.105, 0.433, GOLD], [-0.105, 0.434, EDGE], [-0.165, 0.455, EDGE]];
const ROUND = 40;

/** The body of the kurta: loose, in soft folds, and it flares when he turns. */
function kurtaBody() {
  const position = new Float32Array(CUT.length * (ROUND + 1) * 3), colour = new Float32Array(position.length), index = [];
  const c = new THREE.Color();
  CUT.forEach(([, , hex], j) => {
    c.set(hex);
    for (let i = 0; i <= ROUND; i += 1) {
      c.toArray(colour, (j * (ROUND + 1) + i) * 3);
      if (i < ROUND && j < CUT.length - 1) { const a = j * (ROUND + 1) + i, b = a + ROUND + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, toyPaint());
  mesh.frustumCulled = false;
  mesh.userData.castShadow = true; mesh.userData.receiveShadow = false;
  mesh.userData.hang = (flare = 0, sway = 0) => {
    let n = 0;
    CUT.forEach(([y, r]) => {
      const k = clamp((0.42 - y) / 0.6);
      for (let i = 0; i <= ROUND; i += 1) {
        const a = (i / ROUND) * Math.PI * 2;
        const rr = r * (1 + 0.55 * flare * k * k) * (1 + 0.045 * k * Math.sin(a * 9 + sway * 2));
        position[n] = Math.sin(a) * rr + 0.05 * k * k * sway;
        position[n + 1] = y + 0.1 * flare * k * k;
        position[n + 2] = Math.cos(a) * rr * 0.88;
        n += 3;
      }
    });
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
  };
  mesh.userData.hang();
  return mesh;
}
/** The strip of embroidery down the front, with its buttons. */
const placket = () => [0.5, 0.44, 0.38, 0.32, 0.26].flatMap((y) => {
  const r = 0.88 * mix(0.276, 0.342, clamp((0.5 - y) / 0.24)) + (y > 0.45 ? 0.002 : 0.012);
  return [{ geometry: new THREE.BoxGeometry(0.075, 0.068, 0.014), matrix: place(0, y, r, { rx: y > 0.45 ? -0.62 : -0.22 }), color: EDGE }, ball(0.017, 0, y, r + 0.012, GOLD, {}, [1, 1], 10, 8)];
});

/** The tail: a long tube laid afresh each frame along a line that curls at its end. */
function curlyTail() {
  const N = 34, SIDES = 9;
  const position = new Float32Array((N + 1) * (SIDES + 1) * 3), colour = new Float32Array(position.length), index = [];
  const a = new THREE.Color(FUR), b = new THREE.Color(TAN), c = new THREE.Color();
  for (let i = 0; i <= N; i += 1) {
    c.copy(a).lerp(b, i > N - 7 ? 1 : 0);
    for (let j = 0; j <= SIDES; j += 1) {
      c.toArray(colour, (i * (SIDES + 1) + j) * 3);
      if (i < N && j < SIDES) { const p = i * (SIDES + 1) + j, q = p + SIDES + 1; index.push(p, q, p + 1, p + 1, q, q + 1); }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, toyPaint());
  mesh.frustumCulled = false;
  mesh.userData.castShadow = true; mesh.userData.receiveShadow = false;
  /** `sway`: how far it swings. `up`: 0 curled at his side, 1 held high (and straight, for a wave or a fright). */
  mesh.userData.lay = (t, { sway = 0.12, speed = 2, up = 0 } = {}) => {
    const long = 1.5, step = long / N;
    let x = -0.02, y = 0.02, z = -0.2, way = Math.PI + 0.5, n = 0;
    for (let i = 0; i <= N; i += 1) {
      const k = i / N;
      const thick = 0.046 * (1 - 0.35 * k) * (i === N ? 0.3 : 1);
      const nx = -Math.sin(way), ny = Math.cos(way);
      for (let j = 0; j <= SIDES; j += 1) {
        const q = (j / SIDES) * Math.PI * 2;
        position[n] = x + nx * Math.cos(q) * thick; position[n + 1] = y + ny * Math.cos(q) * thick; position[n + 2] = z + Math.sin(q) * thick;
        n += 3;
      }
      x += Math.cos(way) * step; y += Math.sin(way) * step; z += (k < 0.3 ? -0.05 : 0.02) * step;
      const curl = k < 0.45 ? 2.1 : mix(1.4, 11.5, ((k - 0.45) / 0.55) ** 1.3);
      way -= step * mix(curl, k < 0.4 ? 3.3 : 1.2 * Math.sin(k * 6 + t * 7), up) + step * sway * 6 * Math.sin(t * speed - k * 3);
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
  };
  return mesh;
}

/** A hand with a thumb: `up` is the same hand shut, its thumb standing. */
function paw(s, r, color) {
  const open = made([
    ball(r, 0, 0, 0, color, { sz: 0.75 }, [0.94, 1.04], 14, 10),
    ...[-1, 0, 1].map((k) => pill(r * 0.34, r * 0.62, k * r * 0.52, -r * 0.98, 0, color, { rz: k * 0.2 }, [0.97, 1.03])),
    pill(r * 0.32, r * 0.5, -s * r * 0.98, -r * 0.18, r * 0.12, color, { rz: -s * 0.75 }, [0.97, 1.03]),
  ]);
  const thumb = made([
    ball(r * 1.02, 0, 0, 0, color, { sz: 0.85 }, [0.94, 1.04], 14, 10),
    ...[-1, 0, 1].map((k) => pill(r * 0.3, r * 0.7, 0, k * r * 0.5, r * 0.75, color, { rz: Math.PI / 2 }, [0.97, 1.03])),
    pill(r * 0.36, r * 0.95, 0, r * 1.35, r * 0.1, color, {}, [0.97, 1.03]),
  ]);
  thumb.visible = false;
  return { open, thumb };
}

export function monkey() {
  const f = figure({ leg: LEG, shoulder: [0.255, 0.5], arm: 0.275, neck: 0.58, head: 0.3 });
  f.seat = 0.25; f.toes = 0.62;
  f.lip = [0, 0.76, 0.42]; f.cheek = [0.27, 0.78, 0.33];
  const a = f.a;

  f.body.add(made([
    ball(0.27, 0, 0.26, 0, FUR, { sy: 1.34, sz: 0.9 }, [0.84, 1.05], 26, 18),
    ball(0.2, 0, 0.25, 0.105, TAN, { sy: 1.4, sz: 0.8 }, [0.92, 1.03], 22, 16),
  ]));
  f.legs.forEach(({ hip, knee, foot }) => {
    hip.add(made([pill(0.088, LEG.thigh - 0.05, 0, -LEG.thigh / 2, 0, FUR)]));
    knee.add(made([pill(0.08, LEG.shin - 0.05, 0, -LEG.shin / 2, 0, FUR)]));
    foot.add(made([ball(0.09, 0, -0.022, 0.05, TAN, { sy: 0.62, sz: 1.5 }, [0.86, 1.04]), ...[-1, 0, 1].map((k) => ball(0.032, k * 0.05, -0.035, 0.17, TAN, {}, [0.9, 1.04], 10, 8))]));
  });
  f.arms.forEach((arm) => {
    arm.shoulder.add(made([pill(0.066, a - 0.05, 0, -a / 2, 0, FUR)]));
    arm.elbow.add(made([pill(0.062, a - 0.06, 0, -a / 2, 0, FUR)]));
    arm.paw = paw(arm.s, 0.074, TAN);
    arm.hand.add(arm.paw.open, arm.paw.thumb);
  });

  // The head: round ears, a pale heart of a face, a big soft muzzle.
  f.skull.add(made([
    ball(0.35, 0, 0, 0, FUR, { sx: 1.04, sz: 0.95 }, [0.84, 1.06], 32, 22),
    ...[-1, 1].flatMap((s) => [
      ball(0.145, s * 0.4, 0.03, -0.02, FUR, { sz: 0.45 }, [0.86, 1.05], 20, 14),
      ball(0.098, s * 0.405, 0.025, 0.035, PINK, { sz: 0.35 }, [0.96, 1.02], 18, 12),
      ball(0.17, s * 0.112, 0.07, 0.2, TAN, { sy: 1.12, sz: 0.85 }, [0.95, 1.03], 22, 16),
    ]),
    ball(0.24, 0, -0.13, 0.17, TAN, { sy: 0.74, sz: 0.94 }, [0.93, 1.03], 28, 20),
    ...[-1, 1].map((s) => ball(0.018, s * 0.026, -0.03, 0.385, DARK, { sy: 0.7, sz: 0.6 }, [1, 1], 10, 8)),
    ...[-1, 1].map((s) => ball(0.05, s * 0.235, -0.09, 0.26, PINK, { sz: 0.42, ry: s * 0.75 }, [1, 1], 14, 10)),
  ]));
  f.tuft = made([[-0.3, 0.1], [0, 0.13], [0.32, 0.1]].map(([k, h]) => ({ geometry: new THREE.ConeGeometry(0.04, h * 1.5, 9), matrix: place(k * 0.2, 0.35 + h * 0.35, 0.03, { rz: -k * 1.6 }), color: FUR })));
  f.skull.add(f.tuft);
  f.face = faceOn(f.skull, { eye: [0.11, 0.075, 0.325, 0.078], muzzle: [0, -0.13, 0.17, 0.24, 0.178, 0.226], mouthY: -0.115, size: 0.2, lid: TAN });
  // The cheek he keeps a whole rasgulla in, and the tongue he shows, with its sore spot.
  f.bulge = [-1, 1].map((s) => {
    const b = made([ball(0.1, 0, 0, 0, TAN, {}, [0.95, 1.04], 18, 12), ball(0.05, s * 0.055, 0.0, 0.068, PINK, { sz: 0.4, ry: s * 0.6 }, [1, 1], 12, 8)], { casts: false });
    b.position.set(s * 0.17, -0.14, 0.25);
    f.skull.add(b);
    return b;
  });
  f.tongue = group(made([ball(0.062, 0, -0.05, 0, '#ff9aa4', { sy: 1.35, sz: 0.36 }, [0.96, 1.04], 18, 14), pill(0.005, 0.07, 0, -0.035, 0.024, '#ee7886', {}, [1, 1])], { casts: false }));
  f.sore = drawn([ball(0.019, 0.024, -0.085, 0.018, '#d4123f', { sz: 0.6 }, [1, 1], 12, 10)]);
  f.tongue.add(f.sore);
  f.tongue.position.set(0, -0.2, 0.375);
  f.tongue.rotation.x = -0.25;
  f.skull.add(f.tongue);

  f.tail = curlyTail();
  f.hips.add(f.tail);

  /* His clothes. */
  const seat = () => made(seatCloth());
  f.pajama = [seat(), ...f.legs.flatMap(() => [made(thighCloth()), made(shinCloth())])];
  f.hips.add(f.pajama[0]);
  f.legs.forEach((leg, i) => { leg.hip.add(f.pajama[1 + i * 2]); leg.knee.add(f.pajama[2 + i * 2]); });
  f.cord = group(made([
    ...[-1, 1].map((s) => ring(0.034, 0.011, s * 0.04, 0, 0, EDGE, { sx: 1.2 }, Math.PI * 2, 16)),
    ...[-1, 1].map((s) => pill(0.011, 0.1, s * 0.03, -0.075, 0.004, EDGE, { rz: s * 0.25 })), ...[-1, 1].map((s) => ball(0.02, s * 0.046, -0.14, 0.004, GOLD, {}, [1, 1], 10, 8)),
  ]));
  f.cord.position.set(0, 0.125, 0.25);
  f.hips.add(f.cord);
  // The same pajama off him, to hold up and to step into.
  f.held = group(seat(), ...[-1, 1].map((s) => {
    const g = group(made(thighCloth()));
    const low = made(shinCloth()); low.position.y = -LEG.thigh; g.add(low);
    g.position.x = s * LEG.x;
    return g;
  }));

  f.kurta = kurtaBody();
  f.front = made(placket());
  f.body.add(f.kurta, f.front);
  f.arms.forEach((arm) => {
    arm.sleeve = [
      made([ball(0.112, 0, 0, 0, KURTA, {}, [0.96, 1.04]), tube(0.112, 0.128, a, 0, -a / 2, 0, KURTA, {}, 20, [0.94, 1.04])]),
      made([ball(0.128, 0, 0, 0, KURTA, {}, [0.96, 1.04]), tube(0.128, 0.142, a * 0.82, 0, -a * 0.41, 0, KURTA, {}, 20, [0.94, 1.04]), tube(0.144, 0.146, 0.045, 0, -a * 0.8, 0, EDGE, {}, 20)]),
    ];
    arm.shoulder.add(arm.sleeve[0]);
    arm.elbow.add(arm.sleeve[1]);
    // The part that is too long: it hangs past his fingers and flaps.
    arm.flap = group(made([tube(0.13, 0.152, 0.25, 0, -0.1, 0, KURTA, {}, 22, [0.94, 1.04]), tube(0.154, 0.157, 0.05, 0, -0.215, 0, EDGE, {}, 22), tube(0.153, 0.153, 0.012, 0, -0.186, 0, GOLD, {}, 22)]));
    arm.flap.position.y = -a * 0.86;
    arm.elbow.add(arm.flap);
  });
  // The kurta in the air, before it is on him.
  f.kurtaAir = group(kurtaBody(), made([...placket(), ...[-1, 1].flatMap((s) => [
    tube(0.1, 0.15, 0.5, s * 0.46, 0.4, 0, KURTA, { rz: s * 1.0 }, 20, [0.94, 1.04]), tube(0.152, 0.156, 0.05, s * 0.69, 0.255, 0, EDGE, { rz: s * 1.0 }, 20)])]));

  const cap = () => made([
    { geometry: new THREE.LatheGeometry([[0.232, 0], [0.236, 0.02], [0.226, 0.11], [0.212, 0.135], [0.17, 0.15], [0, 0.158]].map(([x, y]) => new THREE.Vector2(x, y)), 32), matrix: place(0, 0, 0), color: CAP, shade: [0.88, 1.08] },
    ring(0.236, 0.013, 0, 0.012, 0, GOLD, { rx: Math.PI / 2 }), ring(0.226, 0.009, 0, 0.112, 0, GOLD, { rx: Math.PI / 2 }),
    ...Array.from({ length: 14 }, (_, i) => { const q = (i / 14) * Math.PI * 2; return { geometry: new THREE.OctahedronGeometry(0.026), matrix: place(Math.sin(q) * 0.233, 0.062, Math.cos(q) * 0.233, { ry: q, sz: 0.4, sy: 1.25 }), color: i % 2 ? GOLD : '#ffffff' }; }),
    ball(0.03, 0, 0.168, 0, GOLD, {}, [1, 1], 12, 8),
  ]);
  f.cap = cap();
  f.cap.position.set(0, 0.265, 0.02); f.cap.rotation.set(-0.06, 0, -0.1);
  f.skull.add(f.cap);
  f.capAir = cap();

  const shoe = () => {
    const curl = new THREE.CatmullRomCurve3([[0, -0.03, 0.17], [0, -0.022, 0.235], [0, 0.03, 0.285], [0, 0.095, 0.275], [0, 0.11, 0.225], [0, 0.075, 0.205]].map((q) => new THREE.Vector3(...q)));
    return made([
      ball(0.112, 0, -0.012, 0.055, SHOE, { sy: 0.66, sz: 1.42 }, [0.84, 1.1], 22, 14),
      { geometry: new THREE.TubeGeometry(curl, 18, 0.03, 9), matrix: place(0, 0, 0), color: SHOE },
      ball(0.036, 0, 0.075, 0.2, GOLD, {}, [0.95, 1.05], 12, 8),
      ring(0.098, 0.016, 0, 0.034, 0.0, GOLD, { rx: Math.PI / 2 - 0.1 }),
      ...[-1, 0, 1].map((k) => ball(0.016, k * 0.045, 0.052 - 0.012 * k * k, 0.12, GOLD, { sy: 0.6 }, [1, 1], 8, 6)),
      rodlike(0.1, 0.1, 0.022, 0, -0.072, 0.05, '#8a5a2b', { sz: 1.4 }, 20),
    ]);
  };
  f.shoes = f.legs.map((leg) => { const s = shoe(); leg.foot.add(s); return s; });
  f.shoesAir = [shoe(), shoe()];
  return f;
}

const HAND_Q = new THREE.Quaternion();
/**
 * What he has on: each 0 (off) to 1 (on). `long`: 1, the sleeves hang past
 * his hands; 0, they are pushed up and his hands are free. `flare`: his kurta
 * swings out. `cheek`: which cheek is full, -1 to 1, and how full.
 */
export function dress(f, { pajama = 0, kurta = 0, cap = 0, shoes = 0, long = 0, flare = 0, sway = 0, cord = 1, full = 0, side = 0, tongue = 0, sore = 0, thumb = 0 }, t) {
  for (const m of f.pajama) m.visible = pajama > 0;
  f.cord.visible = pajama > 0 && cord > 0 && kurta <= 0;
  f.cord.scale.setScalar(Math.max(0.01, cord));
  f.kurta.visible = f.front.visible = kurta > 0;
  if (kurta > 0) f.kurta.userData.hang(flare, sway);
  f.front.position.z = 0;
  for (const arm of f.arms) {
    arm.sleeve.forEach((m) => { m.visible = kurta > 0; });
    arm.sleeve[1].scale.set(1, mix(0.7, 1, long), 1);
    arm.flap.visible = kurta > 0 && long > 0.02;
    if (arm.flap.visible) {
      // It hangs: mostly straight down, a little along the arm.
      arm.elbow.getWorldQuaternion(HAND_Q).invert();
      V.set(0.18 * Math.sin(t * 6 + arm.s), -1, 0.05).applyQuaternion(HAND_Q).normalize();
      V.lerp(DOWN, 0.42).normalize();
      arm.flap.quaternion.setFromUnitVectors(DOWN, V);
      arm.flap.scale.set(1, long, 1);
    }
    arm.paw.open.visible = !(thumb && arm.s > 0);
    arm.paw.thumb.visible = Boolean(thumb && arm.s > 0);
    if (arm.paw.thumb.visible) { arm.elbow.getWorldQuaternion(HAND_Q).invert(); arm.hand.quaternion.copy(HAND_Q); } else arm.hand.quaternion.identity();
  }
  f.cap.visible = cap > 0; f.tuft.visible = !(cap > 0);
  f.shoes.forEach((s) => { s.visible = shoes > 0; });
  f.bulge.forEach((b, i) => {
    const much = full * clamp(0.5 + (i ? 1 : -1) * side * 0.5 + 0.12);
    b.visible = much > 0.05;
    b.scale.setScalar(0.55 + 0.75 * much);
  });
  f.tongue.visible = tongue > 0.03;
  f.tongue.scale.set(1, Math.max(0.05, tongue), 1);
  f.sore.visible = sore > 0;
  if (sore > 0) f.sore.scale.setScalar(1);
}

/* ------------------------------------------------- the three friends -- */

function smallArms(f, color, r, cloth) {
  const a = f.a;
  f.arms.forEach((arm) => {
    arm.shoulder.add(made([pill(r, a - r, 0, -a / 2, 0, cloth ?? color)]));
    arm.elbow.add(made([pill(r * 0.92, a - r, 0, -a / 2, 0, color)]));
    arm.paw = paw(arm.s, r * 1.3, color);
    arm.hand.add(arm.paw.open);
  });
}

/** The girl who serves: a teal frock, a white apron, two plaits. */
export function girl() {
  const SKIN = '#dc9c6d', HAIR = '#2b1a12', FROCK = '#12a3a0', MARI = '#ffb52e';
  const f = figure({ leg: { x: 0.08, thigh: 0.17, shin: 0.17, ankle: 0.05 }, shoulder: [0.15, 0.34], arm: 0.2, neck: 0.4, head: 0.23 });
  f.lip = [0, 0.545, 0.26]; f.cheek = [0.2, 0.49, 0.2];
  f.body.add(made([
    tube(0.13, 0.15, 0.26, 0, 0.27, 0, FROCK, { sz: 0.85 }), ball(0.13, 0, 0.39, 0, FROCK, { sy: 0.4, sz: 0.85 }), rodlike(0.055, 0.06, 0.08, 0, 0.42, 0, SKIN),
    tube(0.15, 0.27, 0.32, 0, -0.01, 0, FROCK, { sz: 0.9 }, 26), tube(0.272, 0.276, 0.035, 0, -0.16, 0, MARI, { sz: 0.9 }, 26),
    { geometry: new THREE.CylinderGeometry(0.158, 0.262, 0.26, 14, 1, true, -0.75, 1.5), matrix: place(0, 0.02, 0.012, { sz: 0.92 }), color: '#ffffff' },
    { geometry: new THREE.CylinderGeometry(0.138, 0.156, 0.18, 10, 1, true, -0.55, 1.1), matrix: place(0, 0.26, 0.012, { sz: 0.88 }), color: '#ffffff' },
    ring(0.154, 0.013, 0, 0.15, 0, MARI, { rx: Math.PI / 2, sy: 0.88 }),
  ]));
  f.legs.forEach(({ hip, knee, foot }) => { hip.add(made([pill(0.045, 0.13, 0, -0.085, 0, SKIN)])); knee.add(made([pill(0.043, 0.13, 0, -0.085, 0, SKIN)])); foot.add(made([ball(0.055, 0, -0.015, 0.025, '#e0425e', { sy: 0.62, sz: 1.5 })])); });
  smallArms(f, SKIN, 0.042, FROCK);
  f.skull.add(made([
    ball(0.235, 0, 0, 0, SKIN, { sy: 0.97, sz: 0.95 }, [0.9, 1.05], 30, 20), ...[-1, 1].map((s) => ball(0.045, s * 0.232, -0.015, 0, SKIN, { sx: 0.6 })),
    ...[-1, 1].map((s) => ball(0.036, s * 0.142, -0.075, 0.172, '#f0836e', { sz: 0.35, ry: s * 0.7 }, [1, 1], 12, 8)), ball(0.02, 0, -0.03, 0.226, '#cf8a5c', { sy: 0.8 }),
    { geometry: new THREE.SphereGeometry(0.247, 30, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), matrix: place(0, 0.004, -0.012, { rx: -0.5, sz: 0.97 }), color: HAIR, shade: [0.95, 1.4] },
    ...[-1, 1].map((s) => ball(0.13, s * 0.09, 0.165, 0.115, HAIR, { sx: 1.05, sy: 0.52, sz: 0.6, rz: -s * 0.5 }, [0.95, 1.4])),
    ...[-1, 1].flatMap((s) => [0, 1, 2].map((k) => ball(0.052 - 0.006 * k, s * (0.262 + 0.02 * k), -0.1 - 0.075 * k, -0.02, HAIR, {}, [0.95, 1.4], 12, 8))),
    ...[-1, 1].map((s) => ball(0.032, s * 0.305, -0.3, -0.02, '#ff5b7f', { sx: 1.4 }, [1, 1], 10, 8)),
  ]));
  f.skull.add(drawn([ball(0.013, 0, 0.075, 0.222, '#d0102a', { sz: 0.5 }, [1, 1], 10, 8)]));
  f.face = faceOn(f.skull, { eye: [0.082, 0.012, 0.193, 0.045], muzzle: [0, 0, 0, 0.235, 0.228, 0.223], mouthY: -0.095, size: 0.12, lid: SKIN, lash: true });
  return f;
}

/** The rabbit: white, long pink ears that go up and down with how he feels, a blue waistcoat. */
export function rabbit() {
  const COAT = '#ece4ec', INNER = '#ffb3c0', VEST = '#4a7be0';
  const f = figure({ leg: { x: 0.085, thigh: 0.12, shin: 0.12, ankle: 0.05 }, shoulder: [0.15, 0.31], arm: 0.185, neck: 0.36, head: 0.2 });
  f.lip = [0, 0.49, 0.26]; f.cheek = [0.17, 0.5, 0.19];
  f.body.add(made([
    ball(0.18, 0, 0.17, 0, COAT, { sy: 1.24, sz: 0.92 }, [0.9, 1.03], 22, 16),
    { geometry: new THREE.SphereGeometry(0.19, 22, 8, Math.PI / 2 + 0.45, Math.PI * 2 - 0.9, Math.PI * 0.2, Math.PI * 0.42), matrix: place(0, 0.17, 0, { sy: 1.22, sz: 0.94 }), color: VEST },
    ball(0.07, 0, 0.06, -0.18, '#ffffff'),
    ...[-1, 1].map((s) => ({ geometry: new THREE.ConeGeometry(0.04, 0.075, 10), matrix: place(s * 0.042, 0.335, 0.15, { rz: s * Math.PI / 2, sz: 0.6 }), color: '#ff5b7f' })), ball(0.019, 0, 0.335, 0.158, '#d81b60'),
  ]));
  f.legs.forEach(({ hip, knee, foot }) => { hip.add(made([pill(0.055, 0.08, 0, -0.06, 0, COAT)])); knee.add(made([pill(0.05, 0.08, 0, -0.06, 0, COAT)])); foot.add(made([ball(0.06, 0, -0.015, 0.045, '#ffffff', { sy: 0.6, sz: 1.75 })])); });
  smallArms(f, COAT, 0.042);
  f.skull.add(made([
    ball(0.21, 0, 0, 0, COAT, { sx: 1.03, sz: 0.94 }, [0.92, 1.03], 28, 20), ball(0.1, 0, -0.075, 0.135, '#f8f2f6', { sx: 1.25, sy: 0.82, sz: 0.85 }, [0.97, 1.02], 18, 14),
    ball(0.024, 0, -0.03, 0.218, '#ff7f95', { sy: 0.75 }), ...[-1, 1].map((s) => ball(0.033, s * 0.143, -0.06, 0.145, '#ffa9b3', { sz: 0.35, ry: s * 0.7 }, [1, 1], 12, 8)),
  ]));
  f.ears = [-1, 1].map((s) => {
    const g = group(made([pill(0.052, 0.2, 0, 0.14, 0, COAT, { sz: 0.5 }), pill(0.03, 0.17, 0, 0.14, 0.018, INNER, { sz: 0.4 })]));
    g.position.set(s * 0.09, 0.165, -0.01);
    f.skull.add(g);
    return g;
  });
  f.face = faceOn(f.skull, { eye: [0.08, 0.03, 0.172, 0.042], muzzle: [0, -0.075, 0.135, 0.125, 0.082, 0.085], mouthY: -0.075, size: 0.095, lid: COAT });
  return f;
}

/** The squirrel: ginger, a great soft tail that stands up behind. */
export function squirrel() {
  const COAT = '#dd7a30', PALE = '#ffe3bd';
  const f = figure({ leg: { x: 0.08, thigh: 0.1, shin: 0.1, ankle: 0.045 }, shoulder: [0.14, 0.29], arm: 0.18, neck: 0.33, head: 0.185 });
  f.lip = [0, 0.45, 0.25]; f.cheek = [0.16, 0.46, 0.18];
  f.body.add(made([
    ball(0.17, 0, 0.16, 0, COAT, { sy: 1.22, sz: 0.92 }, [0.88, 1.05], 22, 16), ball(0.125, 0, 0.15, 0.058, PALE, { sy: 1.25, sz: 0.85 }, [0.95, 1.03], 18, 14),
    { geometry: new THREE.TorusGeometry(0.105, 0.028, 8, 22), matrix: place(0, 0.325, 0.01, { rx: Math.PI / 2 - 0.15 }), color: '#7a3fc0' }, pill(0.028, 0.08, 0.05, 0.265, 0.155, '#7a3fc0', { rz: 0.35 }),
  ]));
  f.legs.forEach(({ hip, knee, foot }) => { hip.add(made([pill(0.05, 0.06, 0, -0.05, 0, COAT)])); knee.add(made([pill(0.045, 0.06, 0, -0.05, 0, COAT)])); foot.add(made([ball(0.055, 0, -0.012, 0.035, PALE, { sy: 0.6, sz: 1.6 })])); });
  smallArms(f, COAT, 0.04);
  f.brush = group(made([[0, 0, 0.09], [-0.01, 0.12, 0.125], [0.0, 0.26, 0.15], [0.03, 0.4, 0.15], [0.09, 0.51, 0.12], [0.16, 0.55, 0.08]].map(([x, y, r], i) => ball(r, x, y, -0.02 * i, i > 3 ? '#f3a55c' : COAT, { sz: 0.7 }, [0.9, 1.05], 18, 12))));
  f.brush.position.set(0.12, -0.02, -0.16);
  f.hips.add(f.brush);
  f.skull.add(made([
    ball(0.195, 0, 0, 0, COAT, { sx: 1.05, sz: 0.94 }, [0.9, 1.05], 28, 20), ...[-1, 1].map((s) => ball(0.095, s * 0.078, 0.02, 0.105, PALE, { sy: 1.05, sz: 0.85 }, [0.97, 1.02], 18, 12)),
    ball(0.1, 0, -0.07, 0.12, PALE, { sx: 1.25, sy: 0.82, sz: 0.88 }, [0.97, 1.02], 18, 14), ball(0.022, 0, -0.025, 0.207, '#5a2a14', { sy: 0.75 }),
    ...[-1, 1].map((s) => ball(0.031, s * 0.14, -0.05, 0.135, '#ff9d86', { sz: 0.35, ry: s * 0.7 }, [1, 1], 12, 8)),
    ...[-1, 1].flatMap((s) => [ball(0.062, s * 0.135, 0.175, 0, COAT, { sy: 1.35, sz: 0.5, rz: -s * 0.3 }), ball(0.036, s * 0.134, 0.172, 0.022, PALE, { sy: 1.35, sz: 0.4, rz: -s * 0.3 }), { geometry: new THREE.ConeGeometry(0.026, 0.09, 8), matrix: place(s * 0.162, 0.27, 0, { rz: -s * 0.3 }), color: '#a9531a' }]),
  ]));
  f.face = faceOn(f.skull, { eye: [0.076, 0.03, 0.172, 0.04], muzzle: [0, -0.07, 0.12, 0.125, 0.082, 0.088], mouthY: -0.072, size: 0.095, lid: PALE });
  return f;
}
