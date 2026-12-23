/**
 * "Hickory Dickory Dock" as a little play on one low stand close to the child
 * (tools/build/rhymehickory.js). Nothing else is in the room.
 *
 *   ghadichuha   the stand, a pale round of light behind it, a tall smiling
 *                toy grandfather clock, a small round grey mouse, the line of
 *                the rhyme written to the left of them, and what they do
 *
 * The clock is right: twelve numbers in order, a short hand and a long one
 * that share one middle, and the short hand creeps on as the long one turns.
 * Its left side carries little ledges, so the mouse runs up and down where the
 * child can see it.
 *
 * The clips of the four languages say the words at different seconds. The
 * build tool gives a table of them (`times`), and every act goes by it: the
 * pendulum is at the end of a swing at each of "Hickory", "dickory", "dock".
 *
 * Everything moves on the step's own clock (lesson-seconds.js): every headset
 * shows the same moment, and Pause holds it.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import { mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.25) => Math.min(smooth((t - from) / soft), smooth((to - t) / soft));
/** Something that pops up: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.4) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.25 * Math.sin(Math.PI * u)); };

/** The language the class is hearing: the folder of the clip the narrator plays, or else the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}
function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/** One material for the whole set: plain colours that stay as bright as they are written. */
let paintwork = null;
const toy = () => (paintwork ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0, toneMapped: false }));
function solid(parts, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), toy());
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}
const quiet = (o) => { o.userData.castShadow = false; o.userData.receiveShadow = false; return o; };
const ball = (r, x, y, z, color, more = {}, shade) => ({ geometry: new THREE.SphereGeometry(r, 20, 14), matrix: place(x, y, z, more), color, shade });

/** A block with soft edges: its middle at x and z, its foot at y. */
function block(w, h, d, x, y, z, color, { r = 0.04, shade = [0.86, 1.06] } = {}) {
  const b = Math.min(0.018, h * 0.3), a = w / 2 - b, c = h / 2 - b, q = Math.min(r, a, c);
  const s = new THREE.Shape();
  s.moveTo(-a + q, -c); s.lineTo(a - q, -c); s.quadraticCurveTo(a, -c, a, -c + q);
  s.lineTo(a, c - q); s.quadraticCurveTo(a, c, a - q, c); s.lineTo(-a + q, c);
  s.quadraticCurveTo(-a, c, -a, c - q); s.lineTo(-a, -c + q); s.quadraticCurveTo(-a, -c, -a + q, -c);
  const geometry = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 5 });
  return { geometry, matrix: place(x, y + h / 2, z - d / 2 + b), color, shade };
}

/* ------------------------------------------------- where everything is -- */

/** The clock: the middle of its foot, and how much of its own plan it is drawn at. Heights are over the top of the stand. */
const CLOCK = { x: 0.74, z: -2.74, k: 0.95 };
/** A place on the clock, in the clock's own plan, to a place on the stand. */
const on = (x, y, z = 0.2) => [CLOCK.x + x * CLOCK.k, y * CLOCK.k, CLOCK.z + z * CLOCK.k];
/**
 * The ledges up its left side: the middle of each one's top. They are shallow
 * and set back: the mouse is taller than the gap between two of them, and runs
 * up in FRONT of them, so no ledge ever cuts through it or hides it.
 */
const MOUSE_Z = 0.3;
const LEDGES = [[-0.54, 0.39], [-0.57, 0.78], [-0.735, 1.14], [-0.735, 1.48], [-0.735, 1.82]];
const TOP = on(-0.5, 2.15, 0.16);
const SPOT = [-0.62, 0, -2.42];
const FOOT = [0.0, 0, -2.42];
const PAT = [0.075, 0, -2.44];
const BEHIND = [0.62, 0, -3.2];
const PAST = [-0.02, 0, -3.1];
const PEEP = [1.6, 0, -3.12];
/** The dial's middle, in the clock's plan, and its half-width. */
const DIAL = { y: 1.63, z: 0.262, r: 0.455 };

/* ------------------------------------------------------------- the clock */

const RED = '#e2553a', DEEP = '#c43c28', GOLD = '#f5ad2c', AMBER = '#d98a1c', INK = '#4a2320';

/** The dial, painted once: white, sixty small marks, twelve upright numbers. */
function dialPicture() {
  const size = 1024, mid = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fffdf6'; ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 60; i += 1) {
    const a = (i / 60) * TAU, big = i % 5 === 0;
    ctx.beginPath();
    ctx.arc(mid + Math.sin(a) * mid * 0.925, mid - Math.cos(a) * mid * 0.925, big ? 11 : 5, 0, TAU);
    ctx.fillStyle = big ? DEEP : '#d8b79a'; ctx.fill();
  }
  ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.font = '700 138px "Noto Sans", Roboto, Helvetica, Arial, sans-serif';
  for (let n = 1; n <= 12; n += 1) {
    const [x, y] = numberAt(n);
    const m = ctx.measureText(String(n));
    ctx.fillText(String(n), mid + x * mid, mid - y * mid + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return map;
}
/** Where a number's middle is on the dial, as a share of its half-width. */
const numberAt = (n) => [Math.sin((n / 12) * TAU) * 0.765, Math.cos((n / 12) * TAU) * 0.765];

/** The light behind the number 1 and the number itself, brighter: laid over the dial when it strikes. */
function onePicture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 126);
  g.addColorStop(0, 'rgba(255,212,40,1)'); g.addColorStop(0.55, 'rgba(255,214,60,0.95)'); g.addColorStop(1, 'rgba(255,224,110,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#1557d6'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.font = '700 158px "Noto Sans", Roboto, Helvetica, Arial, sans-serif';
  const m = ctx.measureText('1');
  ctx.fillText('1', 128, 128 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

/** A hand of the clock, pointing up from its middle. */
function hand(long, wide, color, tip) {
  const s = new THREE.Shape();
  s.moveTo(-wide * 0.5, -long * 0.14); s.lineTo(wide * 0.5, -long * 0.14); s.lineTo(wide * 0.5, long - tip); s.lineTo(wide * 1.25, long - tip);
  s.lineTo(0, long); s.lineTo(-wide * 1.25, long - tip); s.lineTo(-wide * 0.5, long - tip);
  return solid([{ geometry: new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }), color }], false);
}

function makeClock() {
  const c = { root: new THREE.Group(), body: new THREE.Group() };
  c.root.add(c.body);
  const parts = [
    ...[-0.4, 0.4].map((x) => ball(0.075, x, 0.045, 0.16, AMBER, { sy: 0.7 }, [0.8, 1.1])),
    block(1.04, 0.3, 0.56, 0, 0.05, 0, RED, { r: 0.05 }),
    block(0.72, 0.15, 0.03, 0, 0.125, 0.285, DEEP, { r: 0.04 }),
    block(1.1, 0.055, 0.62, 0, 0.335, 0, GOLD),
    block(0.8, 0.76, 0.44, 0, 0.38, 0, RED),
    block(1.24, 0.06, 0.6, 0, 1.1, 0, GOLD),
    block(1.16, 0.96, 0.5, 0, 1.155, 0, RED, { r: 0.07 }),
    block(1.3, 0.06, 0.62, 0, 2.09, 0, GOLD),
    // The little door: a gold frame round the dark inside where the pendulum hangs.
    block(0.68, 0.66, 0.03, 0, 0.42, 0.215, GOLD, { r: 0.12 }),
    block(0.6, 0.58, 0.03, 0, 0.46, 0.222, '#6b2a3a', { r: 0.1, shade: [0.8, 1.15] }),
    ball(0.022, 0.31, 0.72, 0.245, DEEP),
    // The ledges, each on a round bracket.
    ...LEDGES.flatMap(([x, y], i) => [
      block(0.3, 0.05, 0.22, x + 0.02, y - 0.05, 0.02, GOLD, { r: 0.02 }),
      ball(0.055, x + (i < 2 ? 0.12 : 0.1), y - 0.07, 0.02, AMBER, { sz: 1.4 }),
    ]),
  ];
  // The crown with the face on it.
  const crown = new THREE.Shape();
  crown.moveTo(-0.42, 0); crown.lineTo(0.42, 0); crown.bezierCurveTo(0.42, 0.2, 0.26, 0.37, 0, 0.37); crown.bezierCurveTo(-0.26, 0.37, -0.42, 0.2, -0.42, 0);
  parts.push({ geometry: new THREE.ExtrudeGeometry(crown, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 3, curveSegments: 20 }), matrix: place(CROWN_X, 2.15, -0.18), color: RED, shade: [0.94, 1.08] });
  // The gold arch the bell hangs in.
  parts.push({ geometry: new THREE.TorusGeometry(0.19, 0.022, 8, 28, Math.PI), matrix: place(CROWN_X, 2.69, BELL_Z), color: AMBER });
  parts.push(...[-0.19, 0.19].map((x) => ({ geometry: new THREE.CylinderGeometry(0.022, 0.03, 0.26, 10), matrix: place(CROWN_X + x, 2.56, BELL_Z), color: AMBER })));
  c.body.add(solid(parts));

  // The dial and its gold rim.
  c.dial = quiet(new THREE.Mesh(new THREE.CircleGeometry(DIAL.r, 64), new THREE.MeshBasicMaterial({ map: dialPicture(), toneMapped: false, fog: false })));
  c.dial.position.set(0, DIAL.y, DIAL.z);
  c.body.add(c.dial, solid([{ geometry: new THREE.TorusGeometry(DIAL.r, 0.03, 10, 64), matrix: place(0, DIAL.y, DIAL.z), color: GOLD }], false));
  c.one = quiet(new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.21), new THREE.MeshBasicMaterial({ map: onePicture(), transparent: true, depthWrite: false, toneMapped: false, fog: false })));
  const [ox, oy] = numberAt(1);
  c.one.position.set(ox * DIAL.r, DIAL.y + oy * DIAL.r, DIAL.z + 0.006);
  c.one.renderOrder = 2;
  c.hour = hand(0.205, 0.036, DEEP, 0.07); c.minute = hand(0.292, 0.022, INK, 0.05);
  c.hour.position.set(0, DIAL.y, DIAL.z + 0.012); c.minute.position.set(0, DIAL.y, DIAL.z + 0.028);
  c.body.add(c.one, c.hour, c.minute, solid([ball(0.032, 0, DIAL.y, DIAL.z + 0.042, GOLD, { sz: 0.6 })], false));

  // The pendulum: it hangs from the top of the door.
  c.pendulum = new THREE.Group();
  c.pendulum.position.set(0, 1.03, 0.262);
  c.pendulum.add(solid([
    { geometry: new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8), matrix: place(0, -0.18, 0), color: GOLD },
    ball(0.088, 0, -0.41, 0, GOLD, { sz: 0.35 }, [0.9, 1.1]), ball(0.05, 0, -0.41, 0.018, '#ffe08a', { sz: 0.35 }),
  ], false));
  c.body.add(c.pendulum);

  // The bell.
  c.bell = new THREE.Group();
  c.bell.position.set(CROWN_X, 2.87, BELL_Z);
  c.bell.scale.setScalar(1.22);
  const curve = new THREE.SplineCurve([[0.001, 0], [0.045, -0.01], [0.075, -0.05], [0.085, -0.11], [0.115, -0.165], [0.12, -0.18]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(18);
  c.bell.add(solid([
    { geometry: new THREE.LatheGeometry(curve.reverse(), 28), matrix: place(0, 0, 0), color: GOLD, shade: [0.86, 1.1] },
    { geometry: new THREE.TorusGeometry(0.115, 0.012, 8, 28), matrix: place(0, -0.18, 0, { rx: Math.PI / 2 }), color: AMBER },
  ]));
  c.clapper = solid([ball(0.03, 0, -0.195, 0, DEEP)], false);
  c.bell.add(c.clapper);
  c.body.add(c.bell);

  // The face on the crown: round eyes with sleepy lids, and a smile.
  const face = new THREE.Group();
  face.position.set(CROWN_X, 2.15, 0.213);
  const er = 0.072, ex = 0.125, ey = 0.205;
  face.add(solid([-1, 1].flatMap((s) => [ball(er, s * ex, ey, 0, '#ffffff', { sz: 0.55 }), ball(0.038, s * (ex + 0.1), ey - 0.105, -0.004, '#ff9a86', { sz: 0.35 })]), false));
  c.pupils = solid([-1, 1].flatMap((s) => [ball(0.042, s * ex, ey, 0.026, '#2b1512', { sz: 0.5 }), ball(0.014, s * ex + 0.013, ey + 0.017, 0.046, '#ffffff')]), false);
  c.lids = [-1, 1].map((s) => {
    const lid = solid([{ geometry: new THREE.SphereGeometry(er * 1.1, 22, 10, 0, TAU, 0, Math.PI / 2), color: '#ff8a66' }], false);
    const holder = new THREE.Group();
    holder.position.set(s * ex, ey, 0); holder.scale.z = 0.72;
    holder.add(lid); face.add(holder);
    return lid;
  });
  c.shut = solid([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(0.052, 0.0095, 6, 18, Math.PI), matrix: place(s * ex, ey + 0.012, 0.064, { rz: Math.PI, sy: 0.75 }), color: INK })), false);
  c.smile = solid([{ geometry: new THREE.TorusGeometry(0.062, 0.011, 6, 20, Math.PI), matrix: place(0, 0.12, 0.022, { rz: Math.PI, sy: 0.8 }), color: INK }], false);
  c.laugh = solid([
    { geometry: new THREE.CircleGeometry(0.068, 22, Math.PI, Math.PI), matrix: place(0, 0.125, 0.022), color: '#7a1f1c' },
    { geometry: new THREE.CircleGeometry(0.036, 16, Math.PI, Math.PI), matrix: place(0, 0.085, 0.024, { sy: 0.5 }), color: '#ff8d8d' },
  ], false);
  face.add(c.pupils, c.shut, c.smile, c.laugh);
  c.body.add(face);
  c.root.scale.setScalar(CLOCK.k);
  return c;
}
/** The crown stands a little to the right, to leave the mouse its seat on the left. */
const CROWN_X = 0.09, BELL_Z = 0.1;

/* ------------------------------------------------------------- the mouse */

const GREY = '#8f95ad', PALE = '#d5d9e8', PINK = '#ff9db4', NIGHT = '#241a26';

function makeMouse() {
  const m = { root: new THREE.Group(), body: new THREE.Group(), head: new THREE.Group() };
  m.root.add(m.body);
  m.torso = new THREE.Group();
  m.torso.add(solid([
    ball(0.135, 0, 0, 0, GREY, { sy: 1.12, sz: 0.95 }, [0.8, 1.08]),
    ball(0.1, 0, -0.012, 0.052, PALE, { sy: 1.15, sz: 0.85 }),
  ]));
  m.torso.position.y = 0.175;
  m.head.position.set(0, 0.29, 0.01);
  m.head.add(solid([
    ball(0.142, 0, 0.095, 0, GREY, { sx: 1.05, sy: 0.98, sz: 0.98 }, [0.86, 1.08]),
    ball(0.075, 0, 0.055, 0.105, PALE, { sx: 1.1, sy: 0.75, sz: 0.95 }),
    ball(0.024, 0, 0.082, 0.18, '#ff6f91'),
    ...[-1, 1].map((s) => ball(0.028, s * 0.098, 0.052, 0.098, PINK, { sz: 0.5 })),
    ...[-1, 1].flatMap((s) => [0.14, -0.1].map((a) => ({ geometry: new THREE.CylinderGeometry(0.0028, 0.0028, 0.12, 4), matrix: place(s * 0.125, 0.052 + a * 0.12, 0.125, { rz: Math.PI / 2 + s * a * 1.6, ry: s * 0.35 }), color: '#6b7088' }))),
  ]));
  m.ears = [-1, 1].map((s) => {
    const ear = new THREE.Group();
    ear.position.set(s * 0.1, 0.19, -0.01);
    ear.add(solid([ball(0.098, s * 0.04, 0.055, 0, GREY, { sz: 0.3 }, [0.9, 1.08]), ball(0.073, s * 0.04, 0.053, 0.02, PINK, { sz: 0.22 })]));
    m.head.add(ear);
    return ear;
  });
  const ex = 0.062, ey = 0.118, ez = 0.122;
  m.eyes = {
    open: solid([-1, 1].flatMap((s) => [ball(0.03, s * ex, ey, ez, NIGHT, { sy: 1.15, sz: 0.55 }), ball(0.0105, s * ex + 0.009, ey + 0.013, ez + 0.017, '#ffffff')]), false),
    wide: solid([-1, 1].flatMap((s) => [ball(0.046, s * ex * 1.04, ey + 0.008, ez - 0.008, '#ffffff', { sz: 0.5 }), ball(0.02, s * ex * 1.04, ey + 0.008, ez + 0.014, NIGHT, { sz: 0.5 })]), false),
    happy: solid([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(0.027, 0.0068, 6, 16, Math.PI), matrix: place(s * ex, ey - 0.008, ez + 0.012), color: NIGHT })), false),
    shut: solid([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(0.025, 0.0062, 6, 16, Math.PI), matrix: place(s * ex, ey + 0.01, ez + 0.012, { rz: Math.PI, sy: 0.6 }), color: NIGHT })), false),
  };
  const mz = 0.176;
  m.mouths = {
    smile: solid([{ geometry: new THREE.TorusGeometry(0.03, 0.0056, 6, 18, Math.PI), matrix: place(0, 0.047, mz - 0.006, { rz: Math.PI, sy: 0.75, rx: 0.2 }), color: '#7a2438' }], false),
    laugh: solid([
      { geometry: new THREE.CircleGeometry(0.036, 20, Math.PI, Math.PI), matrix: place(0, 0.052, mz + 0.004, { rx: 0.15 }), color: '#8c2236' },
      { geometry: new THREE.CircleGeometry(0.02, 14, Math.PI, Math.PI), matrix: place(0, 0.031, mz + 0.006, { sy: 0.5 }), color: '#ff9aa8' },
    ], false),
    oh: solid([{ geometry: new THREE.CircleGeometry(0.02, 18), matrix: place(0, 0.034, mz + 0.004, { sy: 1.2 }), color: '#8c2236' }], false),
  };
  m.head.add(...Object.values(m.eyes), ...Object.values(m.mouths));
  // Fur on end: small soft spikes that come out when it is startled.
  m.fur = new THREE.Group();
  const spike = (x, y, a, r = 0.024, h = 0.075) => ({ geometry: new THREE.ConeGeometry(r, h, 7), matrix: place(x, y, -0.005, { rz: -a }), color: GREY });
  m.fur.add(solid([-0.42, -0.14, 0.14, 0.42].map((a) => spike(Math.sin(a) * 0.165, 0.095 + Math.cos(a) * 0.165, a)), false));
  m.head.add(m.fur);
  m.furLow = solid([1.1, 1.5, 1.9].flatMap((a) => [spike(Math.sin(a) * 0.16, 0.0 + Math.cos(a) * 0.17, a), spike(-Math.sin(a) * 0.16, Math.cos(a) * 0.17, -a)]), false);
  m.torso.add(m.furLow);
  m.arms = [-1, 1].map((s) => {
    const arm = new THREE.Group();
    arm.position.set(s * 0.112, 0.25, 0.035);
    arm.add(solid([
      { geometry: new THREE.CapsuleGeometry(0.026, 0.075, 4, 10), matrix: place(0, -0.05, 0), color: GREY },
      ball(0.033, 0, -0.112, 0.004, PINK),
    ]));
    m.body.add(arm);
    return arm;
  });
  m.feet = [-1, 1].map((s) => {
    const foot = new THREE.Group();
    foot.add(solid([ball(0.052, 0, 0.03, 0.028, PINK, { sy: 0.58, sz: 1.4 })]));
    foot.position.set(s * 0.07, 0, 0.03);
    m.body.add(foot);
    return foot;
  });
  // The tail: a chain of short links, each bent a little from the one before.
  m.tail = [];
  let on_ = new THREE.Group();
  on_.position.set(0, 0.075, -0.1);
  on_.rotation.order = 'YXZ';
  m.body.add(on_);
  const LINKS = 15, LONG = 0.034;
  for (let i = 0; i < LINKS; i += 1) {
    const r = mix(0.018, 0.0075, i / (LINKS - 1));
    on_.add(solid([{ geometry: new THREE.CapsuleGeometry(r, LONG, 3, 8), matrix: place(0, 0, -LONG / 2, { rx: Math.PI / 2 }), color: '#f58ba6' }]));
    m.tail.push(on_);
    const next = new THREE.Group();
    next.position.z = -LONG;
    on_.add(next);
    on_ = next;
  }
  m.body.add(m.torso, m.head);
  m.root.scale.setScalar(0.95);
  return m;
}

/* --------------------------------------------------------- the writing -- */

const WORDS = { x: -1.2, z: -2.6, top: 2.18, row: 0.36, tall: 0.23, hindi: 0.128 };
const BROWN = '#5b2f22', BLUE = '#1557d6';
/** Rows of a panel; between stars is the key word, in blue. The Hindi is the lesson's own (the script's). */
const PANELS = {
  title: { rows: ['*Hickory*', '*Dickory*', '*Dock*'], hindi: [['घड़ी और चूहा', BLUE]] },
  dock: { rows: ['*Hickory,*', '*dickory,*', '*dock,*'], hindi: [['टिक टिक करती घड़ी,', BROWN]] },
  up: { rows: ['The mouse', 'ran *up*', 'the clock.'], hindi: [['चूहा घड़ी पर ', BROWN], ['ऊपर', BLUE], [' चढ़ा।', BROWN]] },
  one: { rows: ['The clock', 'struck', '*one,*'], hindi: [['घड़ी ने ', BROWN], ['एक', BLUE], [' बजाया,', BROWN]] },
  down: { rows: ['The mouse', 'ran', '*down,*'], hindi: [['चूहा ', BROWN], ['नीचे', BLUE], [' भागा,', BROWN]] },
  dockEnd: { rows: ['*Hickory,*', '*dickory,*', '*dock.*'], hindi: [['टिक टिक करती घड़ी।', BROWN]] },
  bye: { rows: ['*Tick tock,*', 'bye bye!'], hindi: [['टिक टिक,', BLUE], [' टाटा!', BROWN]] },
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
/** Rows of solid letters, the first row's foot at 0, each row centred. `tall` is a capital's height in metres. */
function letters(font, rows, tall, row, depth = 0.09) {
  const em = tall / 0.714, parts = [];
  rows.forEach((text, n) => {
    let pen = 0, ink = BROWN;
    const here = [];
    for (const char of text) {
      if (char === '*') { ink = ink === BROWN ? BLUE : BROWN; continue; }
      const [shapes, wide] = shapesOf(font, char, pen);
      if (shapes.length) here.push([shapes, ink]);
      pen += wide;
    }
    for (const [shapes, color] of here) {
      const g = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 1, curveSegments: 6 });
      const way = g.getAttribute('normal');
      parts.push({ geometry: g, matrix: new THREE.Matrix4().makeScale(em, em, em).multiply(new THREE.Matrix4().makeTranslation(-pen / 2, (-n * row) / em, 0)), color, front: way });
    }
  });
  const merged = mergeParts(parts), way = merged.getAttribute('normal'), dye = merged.getAttribute('color');
  // The sides of the letters are a darker shade of their front.
  for (let i = 0; i < way.count; i += 1) if (way.getZ(i) < 0.5) dye.setXYZ(i, dye.getX(i) * 0.5, dye.getY(i) * 0.5, dye.getZ(i) * 0.55);
  return quiet(new THREE.Mesh(merged, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false })));
}

let hindiFace = null;
const loadHindi = () => (hindiFace ??= new FontFace('GhadiHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch(() => {}));
/** One line of Hindi set by the browser's own shaper: `bits` are [text, colour], `tall` a letter's body in metres. */
function hindiLine(bits, tall) {
  const SIZE = 150, PAD = 60;
  const canvas = document.createElement('canvas');
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false })));
  mesh.visible = false;
  loadHindi().then(() => {
    const ctx = canvas.getContext('2d'), font = `${SIZE}px "GhadiHindi", sans-serif`;
    ctx.font = font;
    const widths = bits.map(([text]) => ctx.measureText(text).width);
    canvas.width = Math.ceil(widths.reduce((a, b) => a + b, 0) + PAD * 2);
    canvas.height = Math.ceil(SIZE * 1.9);
    ctx.font = font; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
    let x = PAD;
    bits.forEach(([text, color], i) => {
      ctx.lineWidth = SIZE * 0.028; ctx.strokeStyle = color; ctx.fillStyle = color;
      ctx.strokeText(text, x, SIZE * 1.28); ctx.fillText(text, x, SIZE * 1.28);
      x += widths[i];
    });
    map.needsUpdate = true;
    const metre = tall / (SIZE * 0.62);
    mesh.scale.set(canvas.width * metre, canvas.height * metre, 1);
    mesh.visible = true;
  });
  return mesh;
}

/* ------------------------------------------------------------- the play -- */

/** A walk through places: keys are { t, at, yaw, arc }, `arc` the height of the hop that ends there. */
function along(keys, t) {
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1].t <= t) i += 1;
  const a = keys[i], b = keys[i + 1];
  if (!b || t <= a.t) return { at: [...a.at], yaw: a.yaw ?? 0, air: 0, go: 0, far: 0 };
  const u = clamp01((t - a.t) / (b.t - a.t)), k = b.arc ? u : smooth(u) * 0.35 + u * 0.65;
  const at = a.at.map((v, n) => mix(v, b.at[n], k));
  const air = b.arc ? 4 * u * (1 - u) : 0;
  at[1] += air * (b.arc ?? 0);
  const moved = Math.hypot(b.at[0] - a.at[0], b.at[1] - a.at[1], b.at[2] - a.at[2]);
  return { at, yaw: mix(a.yaw ?? 0, b.yaw ?? 0, smooth(u * 2.6)), air, go: moved > 0.05 ? 1 : 0, far: moved * k };
}
const UP = 0.27, DOWN = 0.24;
/** From where it stands to the foot, up ledge by ledge, and onto the top. */
function climbs(from, t0, pace = 1) {
  const keys = [{ t: 0, at: from, yaw: 10 }, { t: 0.36, at: FOOT, yaw: 78 }];
  LEDGES.forEach(([x, y], i) => keys.push({ t: 0.36 + (i + 1) * UP, at: on(x, y, MOUSE_Z), yaw: 62, arc: 0.09 }));
  const last = keys.at(-1).t;
  keys.push({ t: last + 0.32, at: TOP, yaw: 50, arc: 0.12 }, { t: last + 0.6, at: TOP, yaw: 8 });
  return keys.map((k) => ({ ...k, t: t0 + k.t * pace }));
}
const CLIMB = 0.36 + LEDGES.length * UP + 0.32;
/** Down again, off the foot, and across the stand to its own place. */
function descends(t0, pace = 1) {
  const keys = [{ t: 0, at: TOP, yaw: 8 }];
  [...LEDGES].reverse().forEach(([x, y], i) => keys.push({ t: 0.04 + (i + 1) * DOWN, at: on(x, y, MOUSE_Z), yaw: -48, arc: 0.07 }));
  const last = keys.at(-1).t;
  keys.push({ t: last + 0.28, at: FOOT, yaw: -60, arc: 0.12 }, { t: last + 0.72, at: SPOT, yaw: -75 }, { t: last + 0.98, at: SPOT, yaw: 0 });
  return keys.map((k) => ({ ...k, t: t0 + k.t * pace }));
}
const DESCENT = 0.04 + LEDGES.length * DOWN + 0.28 + 0.72;

/** The pendulum: at the end of a swing at each beat, one side then the other, and by itself before and after them. */
const EVERY = 0.7;
function swing(beats, t) {
  let i = 0;
  if (!beats.length) return -Math.cos((t / EVERY) * Math.PI);
  if (t <= beats[0]) return -Math.cos(((beats[0] - t) / EVERY) * Math.PI);
  while (i < beats.length - 1 && beats[i + 1] <= t) i += 1;
  const side = i % 2 ? 1 : -1;
  // A long wait between two words is filled with whole swings, an odd number of them.
  const gap = i < beats.length - 1 ? beats[i + 1] - beats[i] : Infinity;
  const each = gap === Infinity ? EVERY : gap / Math.max(1, 2 * Math.round((gap / EVERY - 1) / 2) + 1);
  return side * Math.cos(((t - beats[i]) / each) * Math.PI);
}

AFRAME.registerComponent('ghadichuha', {
  schema: {
    /** The seconds of the words, by language: see tools/build/rhymehickory.js. */
    times: { type: 'string', default: '{}' },
    /** The second the chime sounds on the strike step: the bell swings then. */
    chime: { type: 'number', default: 2.4 },
    stand: { type: 'number', default: 0.28 },
  },

  init() {
    this.times = JSON.parse(this.data.times);
    const root = new THREE.Group();
    this.el.setObject3D('mesh', root);
    this.set = new THREE.Group();
    this.set.position.y = this.data.stand;
    root.add(this.set);

    // The round of light behind, and the low stand.
    const light = quiet(new THREE.Mesh(new THREE.CircleGeometry(1.98, 72), new THREE.MeshBasicMaterial({ color: '#fff6e4', toneMapped: false, fog: false })));
    light.position.set(0.3, 1.52, -3.75);
    root.add(light);
    const stand = solid([
      { geometry: new THREE.CylinderGeometry(1, 1, this.data.stand - 0.03, 72), matrix: place(0.2, (this.data.stand - 0.03) / 2, -2.76, { sx: 1.78, sz: 0.8 }), color: '#e39c6c', shade: [0.86, 1] },
      { geometry: new THREE.CylinderGeometry(1, 1, 0.05, 72), matrix: place(0.2, this.data.stand - 0.025, -2.76, { sx: 1.82, sz: 0.84 }), color: '#ecc09a' },
    ], false);
    stand.userData.receiveShadow = true;
    root.add(stand);

    this.clock = makeClock();
    this.clock.root.position.set(CLOCK.x, 0, CLOCK.z);
    this.mouse = makeMouse();
    this.set.add(this.clock.root, this.mouse.root);

    this.panels = {};
    this.big = new THREE.Group();
    this.big.position.set(CLOCK.x + 0.93, DIAL.y * CLOCK.k - 0.24, -2.5);
    this.set.add(this.big);
    loadOutlines().then((font) => {
      for (const [key, { rows, hindi }] of Object.entries(PANELS)) {
        const g = new THREE.Group();
        g.position.set(WORDS.x, WORDS.top - WORDS.row, WORDS.z);
        const en = letters(font, rows, WORDS.tall, WORDS.row);
        en.position.y = WORDS.row;
        const hi = hindiLine(hindi, WORDS.hindi);
        hi.position.set(0, WORDS.row - rows.length * WORDS.row + 0.045, 0.03);
        g.add(en, hi);
        g.visible = false;
        root.add(g);
        this.panels[key] = g;
      }
      this.big.add(letters(font, ['*1*'], 0.52, 0, 0.05));
    }).catch(() => {});
  },

  /** What everything is doing at second `t` of step `n`. */
  moment(n, t, T) {
    const p = {
      keys: [{ t: 0, at: SPOT, yaw: 0 }], minute: 60, beats: [], nod: 0, line: null, lineAt: 0,
      eyes: 'open', mouth: 'smile', crouch: 0, wave: 0, pat: 0, chest: 0, puff: 0, clap: 0, fright: 0, up: 0, side: 0, sit: 0, wiggle: 0, giggle: 0, hop: 0, bob: 0, peep: 0,
      struck: 0, bell: 0, shake: 0, lids: -0.32, gaze: [0, 0], laugh: false, asleep: false,
    };
    const act = { hickory: (h, until) => {
      // Three words, three swings; then down low, ready to run.
      p.beats.push(...h); p.nod = Math.max(p.nod, during(t, h[0] - 0.2, until, 0.3)); 
    }, strike: (one, bell, calm) => {
      p.struck = pop(t, one); 
      const u = t - bell;
      // The bell draws back at the word, waits, and swings once when the chime sounds.
      p.bell = u < 0 ? -0.5 * ramp(t, one, Math.min(bell, one + 0.35)) : u < 2 ? mix(-0.5, 0, ramp(u, 0, 0.12)) + 0.72 * Math.sin(clamp01(u / 0.85) * Math.PI) * (u < 0.85 ? 1 : 0) - 0.12 * Math.sin(clamp01((u - 0.85) / 0.6) * Math.PI) : 0;
      p.shake = u > 0 && u < 0.7 ? Math.sin(u * 48) * (1 - u / 0.7) : 0;
      p.fright = during(t, bell + 0.02, calm, 0.12);
      if (u > 0.03 && t < calm) { p.eyes = 'wide'; p.mouth = 'oh'; }
      p.hop = u > 0.03 && u < 0.53 ? 0.27 * 4 * ((u - 0.03) / 0.5) * (1 - (u - 0.03) / 0.5) : 0;
      p.laugh = u > 0;
    } };

    if (n === 1) {
      p.minute = 55; p.line = 'title'; p.lineAt = 0.35;
      p.keys = [{ t: 0.1, at: BEHIND, yaw: -90 }, { t: 0.5, at: PAST, yaw: -80 }, { t: 1.25, at: SPOT, yaw: -60 }, { t: 1.5, at: SPOT, yaw: 0 }, { t: 4.0, at: SPOT, yaw: 0 }, { t: 4.3, at: SPOT, yaw: 38 }, { t: 6.5, at: SPOT, yaw: 38 }, { t: 6.8, at: SPOT, yaw: 0 }];
      p.wave = during(t, 1.5, 3.7);
      p.up = during(t, 4.1, 6.6); p.side = 0.12 * p.up;
      if (t > 1.5 && t < 3.6) p.mouth = 'laugh';
      p.gaze = [-1 * ramp(t, 0.6, 1.4), -0.6 * ramp(t, 0.6, 1.4)];
      p.nod = during(t, 6.9, 12);
      p.clap = 0; p.laugh = t > 4.2 && t < 6.4;
    } else if (n === 2 || n === 6) {
      const h = n === 2 ? T.s2 : T.s6;
      p.minute = n === 2 ? 55 : 60;
      p.line = n === 2 ? 'dock' : 'dockEnd'; p.lineAt = h[0] - 0.12;
      p.gaze = [-0.8, -0.6];
      if (n === 2) {
        act.hickory(h, 9);
        const low = Math.max(during(t, h[2] + 0.05, h[2] + 1.7, 0.18), ramp(t, 5.0, 5.3));
        p.crouch = low; p.wiggle = low; p.nod *= 1 - low * 0.8;
        p.keys = [{ t: h[2], at: SPOT, yaw: 0 }, { t: h[2] + 0.2, at: SPOT, yaw: 42 }, { t: h[2] + 1.6, at: SPOT, yaw: 42 }, { t: h[2] + 1.85, at: SPOT, yaw: 0 }, { t: 4.9, at: SPOT, yaw: 0 }, { t: 5.15, at: SPOT, yaw: 42 }];
        p.up = low * 0.7;
      } else {
        act.hickory(h, h[2] + 0.55);
        const go = h[2] + 0.5;
        p.keys = [{ t: go, at: SPOT, yaw: 0 }, { t: go + 0.5, at: PAT, yaw: 62 }, { t: go + 2.5, at: PAT, yaw: 50 }, { t: go + 2.95, at: SPOT, yaw: -50 }, { t: go + 3.15, at: SPOT, yaw: 0 }];
        p.pat = during(t, go + 0.5, go + 2.4);
        if (p.pat > 0.3) { p.eyes = 'happy'; p.laugh = true; }
        p.nod = Math.max(p.nod, during(t, go + 3.1, 12));
      }
    } else if (n === 3) {
      const [ran] = T.s3;
      p.minute = 55; p.line = 'up'; p.lineAt = 0.25;
      p.keys = [{ t: 0, at: SPOT, yaw: 42 }, ...climbs(SPOT, ran - 0.05).slice(1)];
      p.keys[0].t = ran - 0.05;
      p.crouch = 1 - ramp(t, ran - 0.15, ran); p.wiggle = p.crouch; p.up = p.crouch * 0.7;
      const there = ran + CLIMB;
      p.sit = ramp(t, there + 0.1, there + 0.4);
      p.up = p.up - 0.75 * during(t, there + 0.5, there + 2.0) ;
      p.wave = during(t, there + 2.1, there + 3.2);
      if (t > there + 0.3) { p.mouth = 'laugh'; if (t < there + 0.9 || t > there + 2.1) p.eyes = 'happy'; }
      p.gaze = [-0.9, mix(-0.7, 0.5, ramp(t, ran, there))];
      p.laugh = t > there;
    } else if (n === 4) {
      const [struck, one] = T.s4;
      const bell = this.data.chime;
      p.minute = mix(55, 60, ramp(t, 0.25, struck)); p.line = 'one'; p.lineAt = 0.2;
      p.keys = [{ t: 0, at: TOP, yaw: 8 }]; p.sit = 1 - during(t, bell, bell + 0.75, 0.05);
      act.strike(one, bell, bell + 1.7);
      p.up = -0.5 * during(t, 0.2, bell - 0.1);
      p.side = 0.35 * during(t, bell + 0.7, bell + 1.6);
      p.gaze = [t < bell ? 0.35 : -0.9, t < bell ? -1 : 0.5];
      p.chest = during(t, bell + 1.7, bell + 2.6);
      if (t > bell + 1.7) { p.mouth = 'laugh'; p.eyes = 'happy'; p.giggle = during(t, bell + 1.9, 6.6); }
    } else if (n === 5) {
      const [ran] = T.s5;
      p.line = 'down'; p.lineAt = 0.25;
      p.keys = descends(ran - 0.05);
      p.sit = 1 - ramp(t, ran - 0.3, ran - 0.05);
      const there = ran + DESCENT;
      p.puff = during(t, there + 0.1, there + 1.3); p.chest = during(t, there + 0.1, there + 1.35);
      if (p.puff > 0.2) { p.eyes = 'shut'; p.mouth = 'oh'; }
      if (t > there + 1.3) { p.eyes = 'happy'; p.mouth = 'laugh'; p.giggle = ramp(t, there + 1.3, there + 1.5); p.laugh = true; }
      p.gaze = [-0.9, mix(0.4, -0.7, ramp(t, ran, there))];
      // The big 1 of the step before goes as the new line comes.
      p.struck = 1 - ramp(t, 0.05, 0.4);
    } else if (n === 7) {
      const { h1, run1, struck, one, run2, h2, clock2 } = T.s7;
      const calm = run2 - 0.25;
      p.minute = t < clock2 - 0.6 ? mix(60, 55, ramp(t, 0.4, 1.7)) : mix(55, 60, ramp(t, clock2 - 0.6, struck));
      const lines = [['title', 0.25], ['dock', h1[0]], ['up', run1 - 0.5], ['one', clock2], ['down', run2 - 0.5], ['dockEnd', h2[0]], ['title', h2[2] + 1.1]];
      for (const [key, at] of lines) if (t >= at - 0.12) { p.line = key; p.lineAt = at - 0.12; }
      const end = h2[2] + 0.5, back = end + 3.4;
      // The whole rhyme is said quicker than its lines alone: the runs are quicker too, to be done by the next words.
      const upPace = Math.min(1, (clock2 - run1) / CLIMB), downPace = Math.min(1, Math.max(0.55, (h2[0] + 0.2 - run2) / DESCENT));
      const top = run1 + CLIMB * upPace;
      p.beats = [];
      act.hickory(h1, h1[2] + 0.3);
      p.crouch = during(t, h1[2] + 0.05, run1 - 0.02, 0.12);
      p.beats.push(...h2);
      const down = run2 - 0.05 + DESCENT * downPace;
      p.nod = Math.max(p.nod, during(t, down, h2[2] + 0.6, 0.15));
      if (t < h1[2] + 0.1) p.keys = [{ t: 0, at: SPOT, yaw: 0 }];
      else if (t < calm) p.keys = climbs(SPOT, run1 - 0.05, upPace);
      else if (t < down + 0.35) p.keys = descends(run2 - 0.05, downPace);
      else p.keys = [{ t: end + 0.2, at: SPOT, yaw: 0 }, { t: end + 0.8, at: PAT, yaw: 62 }, { t: end + 2.9, at: PAT, yaw: 50 }, { t: back, at: SPOT, yaw: -50 }, { t: back + 0.25, at: SPOT, yaw: 0 }];
      p.sit = during(t, top + 0.1, one, 0.2);
      if (t > top && t < one) p.mouth = 'laugh';
      act.strike(one, one + 0.05, calm);
      p.struck *= 1 - ramp(t, calm, calm + 0.35);
      if (t > calm) p.laugh = false;
      p.pat = during(t, end + 0.8, end + 2.8);
      p.clap = Math.max(during(t, 0.4, h1[0] - 0.4), during(t, back + 0.4, back + 2.2));
      p.hop = Math.max(p.hop, during(t, back + 0.4, back + 2.2) * 0.13 * Math.abs(Math.sin((t - back - 0.4) * Math.PI / 0.6)));
      p.nod = Math.max(p.nod, during(t, back + 2.3, 30));
      if (p.clap > 0.2 || p.pat > 0.2) { p.eyes = 'happy'; p.mouth = 'laugh'; p.laugh = true; }
      const high = ramp(t, run1, top) - ramp(t, run2, down);
      p.gaze = [-0.9, mix(-0.7, 0.5, high)];
    } else {
      const { tick, bye } = T.s8;
      p.line = t < tick[0] - 0.15 ? 'title' : 'bye'; p.lineAt = p.line === 'bye' ? tick[0] - 0.15 : -1;
      p.clap = during(t, 0.35, tick[0] - 0.4);
      act.hickory(tick, bye - 0.05);
      const go = bye + 1.35;
      p.keys = [{ t: go, at: SPOT, yaw: 0 }, { t: go + 0.75, at: PAST, yaw: 95 }, { t: go + 1.25, at: BEHIND, yaw: 90 }, { t: go + 1.6, at: PEEP, yaw: -22 }];
      p.wave = Math.max(during(t, bye - 0.05, go - 0.05), during(t, go + 1.7, go + 2.7));
      p.peep = ramp(t, go + 1.4, go + 1.6);
      if (p.clap > 0.2) { p.eyes = 'happy'; p.mouth = 'laugh'; p.laugh = true; }
      if (p.wave > 0.2) { p.mouth = 'laugh'; p.laugh = t < go; }
      const sleep = ramp(t, go + 1.9, go + 2.5);
      p.lids = mix(p.lids, 1.5, sleep); p.asleep = sleep > 0.8;
      p.gaze = [mix(-0.9, 0.9, ramp(t, go + 0.8, go + 1.5)), -0.6];
    }
    return p;
  },

  tick() {
    if (!showing(this.el)) return;
    const n = stepNumber(), t = stepSeconds(), now = lessonSeconds();
    const T = this.times[spoken()] ?? this.times.en;
    if (!T) return;
    const p = this.moment(n, t, T);
    const c = this.clock, m = this.mouse;

    // The clock.
    const side = swing(p.beats, t);
    c.pendulum.rotation.z = side * 0.46;
    c.minute.rotation.z = -p.minute * 6 * RAD;
    c.hour.rotation.z = -(p.minute / 60) * 30 * RAD;
    c.bell.rotation.z = p.bell;
    c.clapper.position.x = -Math.sin(p.bell) * 0.06;
    c.body.rotation.z = p.shake * 0.011;
    c.body.position.x = p.shake * 0.008;
    const glow = clamp01(p.struck);
    c.one.visible = glow > 0.02;
    c.one.material.opacity = glow;
    c.one.scale.setScalar(glow * (1.08 + 0.1 * Math.sin(now * 5)) || 0.001);
    const blink = !p.asleep && now % 4.3 < 0.13;
    const lid = blink ? 1.5 : p.lids;
    for (const l of c.lids) l.rotation.x = lid;
    c.shut.visible = p.asleep || blink;
    c.pupils.visible = !c.shut.visible;
    c.pupils.position.set(p.gaze[0] * 0.018, p.gaze[1] * 0.016, 0);
    c.laugh.visible = p.laugh; c.smile.visible = !p.laugh;

    // The big 1.
    this.big.visible = p.struck > 0.02;
    this.big.scale.setScalar(Math.max(0.001, p.struck));
    this.big.rotation.z = 0.05 * Math.sin(now * 2.4);

    // The mouse.
    const w = along(p.keys, t);
    const run = w.go, beat = w.far * 26;
    m.root.position.set(w.at[0], w.at[1] + p.hop + (run && !w.air ? Math.abs(Math.sin(beat)) * 0.022 : 0), w.at[2]);
    m.root.rotation.y = w.yaw * RAD;
    const climbing = w.air > 0, rising = climbing && w.yaw > 0;
    const breath = Math.sin(now * 2.6) * 0.012 + p.puff * Math.sin(t * 15) * 0.06;
    const low = p.crouch * 0.24 + p.sit * 0.12;
    m.body.scale.set(1 + low * 0.45 - (climbing ? 0.05 : 0), 1 - low + (climbing ? 0.07 : 0) + p.puff * Math.sin(t * 15) * 0.02, 1 + low * 0.45);
    m.body.rotation.x = run && !climbing ? 0.28 : rising ? -0.22 : climbing ? 0.2 : p.crouch * 0.14;
    m.body.rotation.z = -side * 0.1 * p.nod + p.wiggle * Math.sin(t * 13) * 0.055 + p.giggle * Math.sin(t * 17) * 0.035 - p.peep * 0.2;
    m.torso.scale.set(1 + breath, 1 + breath * 0.5, 1 + breath);
    m.head.rotation.set(-p.up * 0.5 + p.nod * 0.04 + (p.pat ? -0.05 : 0), p.side, -side * 0.27 * p.nod + p.wave * 0.08 * Math.sin(t * 7));
    m.head.position.y = 0.29 + p.giggle * Math.abs(Math.sin(t * 9)) * 0.012;
    const quick = now % 3.7 < 0.12 && p.eyes === 'open';
    for (const [k, e] of Object.entries(m.eyes)) e.visible = k === (quick ? 'shut' : p.eyes);
    for (const [k, e] of Object.entries(m.mouths)) e.visible = k === p.mouth;
    m.ears.forEach((ear, i) => {
      const s = i ? 1 : -1;
      ear.rotation.z = -s * p.fright * 0.75 + Math.sin(now * 1.7 + i) * 0.03 - s * run * 0.15;
      ear.rotation.x = -p.fright * 0.5 - run * 0.3;
    });
    m.fur.visible = m.furLow.visible = p.fright > 0.02;
    m.fur.scale.setScalar(0.72 + 0.32 * p.fright); m.furLow.scale.setScalar(0.72 + 0.32 * p.fright);
    m.arms.forEach((arm, i) => {
      const s = i ? 1 : -1, step = Math.sin(beat + i * Math.PI);
      let x = -0.35, z = s * 0.4;
      if (run) { x = climbing ? (rising ? -2.1 + 0.5 * step : -1.0 + 0.5 * step) : step * 1.0 - 0.3; z = s * 0.25; }
      const to = (k, ax, az) => { x = mix(x, ax, k); z = mix(z, az, k); };
      to(p.crouch, -0.9, s * 0.2);
      to(p.clap, -1.35, -s * (0.25 + 0.4 * Math.sin(t * 11)));
      to(p.fright, -0.3, s * 2.3);
      // A hand on its chest, to catch its breath.
      if (i) to(p.chest, -1.05, -0.95);
      if (i) to(p.wave, -0.15, 2.55 + 0.35 * Math.sin(t * 9));
      // The near hand reaches out to the clock's foot, and pats.
      if (i === 0) to(p.pat, -1.75 + 0.38 * Math.sin(t * 9), 0.12);
      arm.scale.setScalar(i === 0 ? 1 + 0.55 * p.pat : 1);
      arm.rotation.set(x, 0, z);
    });
    m.feet.forEach((foot, i) => {
      const step = Math.sin(beat + i * Math.PI);
      foot.position.z = 0.03 + (run ? step * 0.055 : p.sit * 0.05);
      foot.position.y = run && !climbing ? Math.max(0, Math.cos(beat + i * Math.PI)) * 0.03 : 0;
      foot.rotation.x = p.sit * (-0.5 + 0.2 * Math.sin(t * 5 + i * 2));
    });
    // The tail curls up at its side; it streams out behind when it runs.
    const wag = p.nod * -side * 0.35 + (1 - run) * Math.sin(now * 2.2) * 0.12;
    m.tail.forEach((link, i) => {
      const u = i / (m.tail.length - 1);
      if (i === 0) { link.rotation.set(run ? (rising ? -0.95 : 0.5) : 0.12, run ? 0 : 1.15, 0); return; }
      const stream = 0.05 * Math.sin(t * 16 - i * 0.7);
      const curl = p.fright > 0.3 ? 0.03 : mix(0.06, 0.34, u);
      link.rotation.set(run ? (climbing ? 0.03 : 0.05) + stream : curl, run ? stream : wag * 0.18, 0);
    });

    // The words.
    for (const [key, g] of Object.entries(this.panels)) {
      const k = key === p.line ? pop(t, p.lineAt, 0.35) : 0;
      g.visible = k > 0.02;
      if (g.visible) g.scale.setScalar(k);
    }
  },

  remove() {
    this.el.getObject3D('mesh')?.traverse((o) => {
      o.geometry?.dispose();
      if (o.material && o.material !== paintwork) { o.material.map?.dispose(); o.material.dispose(); }
    });
    this.el.removeObject3D('mesh');
  },
});
