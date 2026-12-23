/**
 * The ten toys of the "My toys" play, hand-built in one bright, clean style:
 * a striped ball, a wooden spinning top, a train of three on a round track, a
 * red car, five alphabet blocks, a teddy bear, a cloth doll, a drum with two
 * sticks, a balloon and a kite; and the box they all live in.
 *
 * Each maker gives back `g` (its group: the place of the group is the ground
 * under the toy, the toy faces the child) and the parts that move. The sizes
 * are in metres as the toy is seen on its own step; for the box and for the
 * last step the play makes them smaller.
 *
 * Registers nothing; khilauna.js imports it.
 */

import { PI, TAU, ball, between, capsule, group, plain, rope, solid, starShape } from './khilauna-folk.js';
import { place } from './terrain.js';

const RED = '#f2322c', BLUE = '#1b78ee', SUN = '#ffc414', GREEN = '#1fae54', PINK = '#fb4f96', VIOLET = '#8a4bea', ORANGE = '#ff7f1a', SKY = '#35b8f3', WHITE = '#fffdf6';

/** A box with soft edges, its middle at 0. */
export function soft(w, h, d, r = 0.03) {
  const a = w / 2 - r, b = h / 2 - r, s = new THREE.Shape();
  s.moveTo(-a, -b - r); s.lineTo(a, -b - r); s.absarc(a, -b, r, -PI / 2, 0); s.lineTo(a + r, b); s.absarc(a, b, r, 0, PI / 2);
  s.lineTo(-a, b + r); s.absarc(-a, b, r, PI / 2, PI); s.lineTo(-a - r, -b); s.absarc(-a, -b, r, PI, PI * 1.5);
  return bevelled(s, d, r);
}
/** A flat shape made solid, `d` deep over all, its middle at 0, its edges rounded by `r`. */
function bevelled(shape, d, r, curve = 5) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, d - r * 2), bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.7, bevelOffset: -r * 0.7, bevelSegments: 2, curveSegments: curve });
  g.translate(0, 0, -(d - r * 2) / 2);
  return g;
}
const rod = (ax, ay, az, bx, by, bz, r, color) => ({ geometry: new THREE.CylinderGeometry(r, r, 1, 8), matrix: between(ax, ay, az, bx, by, bz), color });

/* ------------------------------------------------------------- the ball -- */

export function ballMade() {
  const R = 0.71, g = group(), squash = group(g), roll = group(squash, 0, R, 0);
  const inks = [RED, SUN, BLUE, ORANGE, GREEN, PINK];
  roll.add(solid([
    ...inks.map((color, i) => ({ geometry: new THREE.SphereGeometry(R, 8, 28, (i / 6) * TAU, TAU / 6), color, shade: [0.82, 1.03] })),
    ...[-1, 1].map((s) => ({ geometry: ball(R * 0.21, 24, 10), matrix: place(0, s * R * 0.965, 0, { sy: 0.25 }), color: WHITE })),
  ]));
  roll.rotation.order = 'ZXY';
  return { g, squash, roll, R };
}

/* -------------------------------------------------------------- the top -- */

/** The outline of the top, from its iron foot to its knob: [how far out, how high]. */
const TOP = [[0, 0], [0.028, 0.02], [0.034, 0.12], [0.1, 0.19], [0.24, 0.35], [0.39, 0.54], [0.53, 0.74], [0.615, 0.9], [0.63, 0.98], [0.6, 1.06], [0.5, 1.13], [0.36, 1.18], [0.19, 1.22], [0.085, 1.25], [0.07, 1.36], [0.1, 1.41], [0.1, 1.47], [0.05, 1.505], [0, 1.51]];
/** The bands, from the foot up: which two outline points each lies between, its colour, its second colour (none: a plain ring), how many patches. */
const BANDS = [
  [0, 3, '#9aa3ad'], [3, 4, '#e8a55c'], [4, 5, RED, SUN, 8], [5, 6, '#f2b46c'], [6, 7, BLUE, WHITE, 10],
  [7, 9, RED, SUN, 12], [9, 10, GREEN, WHITE, 10], [10, 11, SUN], [11, 13, RED], [13, 18, '#e8a55c'],
];
function lathe(a, b, from, long, seg) {
  return new THREE.LatheGeometry(TOP.slice(a, b + 1).map(([x, y]) => new THREE.Vector2(x, y)), seg, from, long);
}
export function topMade() {
  const g = group(), lean = group(g), spin = group(lean);
  // Standing still you see every painted patch; spinning, the patches run together into smooth bands.
  const still = solid(BANDS.flatMap(([a, b, one, two, n]) => (two
    ? Array.from({ length: n }, (_, i) => ({ geometry: lathe(a, b, (i / n) * TAU, TAU / n, Math.max(3, Math.round(40 / n))), color: i % 2 ? two : one }))
    : [{ geometry: lathe(a, b, 0, TAU, 40), color: one }])));
  const mixed = (one, two, k) => `#${new THREE.Color(one).lerp(new THREE.Color(two), k).getHexString()}`;
  const fast = solid(BANDS.flatMap(([a, b, one, two]) => {
    if (!two) return [{ geometry: lathe(a, b, 0, TAU, 40), color: one }];
    // A band of patches at speed: both colours mixed, with long soft streaks of each.
    return Array.from({ length: 60 }, (_, i) => ({ geometry: lathe(a, b, (i / 60) * TAU, TAU / 60 + 0.002, 1), color: mixed(one, two, 0.3 + 0.2 * Math.sin(i * TAU / 20)) }));
  }));
  spin.add(still, fast);
  // The string wound round its neck, before it is pulled.
  const wound = solid([0, 1, 2, 3].map((i) => ({ geometry: new THREE.TorusGeometry(0.1 - i * 0.004, 0.017, 6, 24), matrix: place(0, 1.262 + i * 0.026, 0, { rx: PI / 2 }), color: WHITE })));
  lean.add(wound);
  const string = rope(18, 0.022, '#8d6a4a');
  return { g, lean, spin, still, fast, wound, string };
}

/* ------------------------------------------------------------ the train -- */

/** The track: two straights and two half rounds. `L` is half a straight, `R` the bend's radius. */
export const TRACK = { L: 0.6, R: 0.72 };
TRACK.long = 4 * TRACK.L + TAU * TRACK.R;
/** The place `s` metres along the track: 0 is the middle of the near straight, and on it the train goes to the right. */
export function onTrack(s, out) {
  const { L, R, long } = TRACK;
  let u = ((s % long) + long) % long;
  if (u < L) return out.set(u, 0, R);
  u -= L;
  if (u < PI * R) { const a = u / R; return out.set(L + R * Math.sin(a), 0, R * Math.cos(a)); }
  u -= PI * R;
  if (u < 2 * L) return out.set(L - u, 0, -R);
  u -= 2 * L;
  if (u < PI * R) { const a = u / R; return out.set(-L - R * Math.sin(a), 0, -R * Math.cos(a)); }
  return out.set(-L + (u - PI * R), 0, R);
}
class Rail extends THREE.Curve {
  constructor(off, y) { super(); this.off = off; this.y = y; }
  getPoint(k, out = new THREE.Vector3()) {
    const p = onTrack(k * TRACK.long, out), x = Math.sign(p.x) * Math.max(0, Math.abs(p.x) - TRACK.L), d = Math.hypot(x, p.z) || 1;
    p.x += (x / d) * this.off; p.z += (p.z / d) * this.off; p.y = this.y;
    return p;
  }
}
const GAUGE = 0.13;
export function trainMade() {
  const g = group();
  const track = group(g);
  const at = new THREE.Vector3(), next = new THREE.Vector3();
  track.add(solid([
    ...Array.from({ length: 28 }, (_, i) => {
      const s = (i / 28) * TRACK.long;
      onTrack(s, at); onTrack(s + 0.02, next);
      return { geometry: new THREE.BoxGeometry(0.085, 0.024, GAUGE * 2 + 0.16), matrix: place(at.x, 0.014, at.z, { ry: -Math.atan2(next.z - at.z, next.x - at.x) }), color: '#b9793f' };
    }),
    ...[-1, 1].map((s) => ({ geometry: new THREE.TubeGeometry(new Rail(s * GAUGE, 0.04), 90, 0.017, 6, true), color: '#7c8a99' })),
  ], { take: true }));

  /** One of the three: a body on two pairs of wheels, going to the right. Its place is the top of the rails under its middle. */
  const wagon = (long, r, parts, ink) => {
    const w = group(g);
    w.add(solid(parts));
    const wheels = [-1, 1].map((s) => {
      const axle = group(w, s * long * 0.29, r, 0);
      axle.add(solid([-1, 1].flatMap((side) => [
        { geometry: new THREE.CylinderGeometry(r, r, 0.05, 22), matrix: place(0, 0, side * 0.19, { rx: PI / 2 }), color: ink },
        { geometry: new THREE.CylinderGeometry(r * 0.62, r * 0.62, 0.056, 18), matrix: place(0, 0, side * 0.19, { rx: PI / 2 }), color: SUN },
        ...[0, 1].map((k) => ({ geometry: new THREE.BoxGeometry(r * 1.2, r * 0.2, 0.06), matrix: place(0, 0, side * 0.191, { rz: k * PI / 2 }), color: ink })),
      ])));
      return axle;
    });
    return { g: w, wheels, r, long };
  };
  const E = 0.92, C = 0.74;
  const engine = wagon(E, 0.115, [
    { geometry: soft(E, 0.1, 0.36, 0.03), matrix: place(0, 0.17, 0), color: '#2a3550' },
    { geometry: new THREE.CylinderGeometry(0.165, 0.165, 0.5, 28), matrix: place(0.14, 0.38, 0, { rz: PI / 2 }), color: RED, shade: [0.95, 1.02] },
    { geometry: ball(0.165, 24, 14), matrix: place(0.39, 0.38, 0, { sx: 0.32 }), color: SUN },
    ...[-0.02, 0.24].map((x) => ({ geometry: new THREE.CylinderGeometry(0.172, 0.172, 0.036, 28), matrix: place(x, 0.38, 0, { rz: PI / 2 }), color: SUN })),
    { geometry: soft(0.32, 0.46, 0.38, 0.03), matrix: place(-0.27, 0.43, 0), color: BLUE, shade: [0.9, 1.05] },
    ...[-1, 1].map((s) => ({ geometry: soft(0.18, 0.19, 0.02, 0.008), matrix: place(-0.27, 0.51, s * 0.19), color: '#d9f3ff' })),
    { geometry: soft(0.42, 0.07, 0.46, 0.03), matrix: place(-0.27, 0.69, 0), color: SUN },
    { geometry: new THREE.CylinderGeometry(0.05, 0.05, 0.2, 18), matrix: place(0.28, 0.61, 0), color: '#2a3550' },
    { geometry: new THREE.CylinderGeometry(0.105, 0.05, 0.13, 20), matrix: place(0.28, 0.75, 0), color: RED },
    { geometry: new THREE.CylinderGeometry(0.108, 0.108, 0.03, 20), matrix: place(0.28, 0.82, 0), color: SUN },
    { geometry: ball(0.062), matrix: place(0.06, 0.57, 0), color: SUN },
    { geometry: ball(0.05), matrix: place(0.45, 0.43, 0, { sx: 0.6 }), color: WHITE },
    { geometry: soft(0.08, 0.1, 0.4, 0.03), matrix: place(0.48, 0.16, 0), color: RED },
  ], RED);
  const coach = (body, roof) => wagon(C, 0.095, [
    { geometry: soft(C, 0.09, 0.34, 0.03), matrix: place(0, 0.15, 0), color: '#2a3550' },
    { geometry: soft(C - 0.04, 0.38, 0.38, 0.04), matrix: place(0, 0.37, 0), color: body, shade: [0.9, 1.05] },
    ...[-1, 1].flatMap((s) => [-0.21, 0, 0.21].map((x) => ({ geometry: soft(0.15, 0.17, 0.02, 0.008), matrix: place(x, 0.42, s * 0.19), color: '#fff7d6' }))),
    { geometry: soft(C + 0.02, 0.07, 0.44, 0.03), matrix: place(0, 0.59, 0), color: roof },
    rod(-C / 2 - 0.1, 0.15, 0, -C / 2 + 0.05, 0.15, 0, 0.02, '#2a3550'), rod(C / 2 - 0.05, 0.15, 0, C / 2 + 0.1, 0.15, 0, 0.02, '#2a3550'),
  ], '#2a3550');
  const cars = [engine, coach(GREEN, SUN), coach(ORANGE, BLUE)];
  /** How far each one's middle is behind the engine's middle. */
  const behind = [0, (E + C) / 2 + 0.11, (E + C) / 2 + C + 0.22];
  // Two white puffs of steam, each a small cloud.
  const puffs = [0, 1].map(() => {
    const cloud = solid([[0, 0, 0, 0.16], [-0.14, -0.03, 0.02, 0.115], [0.14, -0.02, 0, 0.125], [0.05, 0.1, 0.02, 0.115], [-0.07, 0.09, 0, 0.1]].map(([x, y, z, r]) => ({ geometry: ball(r, 16, 12), matrix: place(x, y, z), color: '#ffffff' })), { cast: false });
    g.add(cloud);
    return cloud;
  });
  return { g, track, cars, behind, puffs };
}
/** Put the train on its track, the engine's middle `s` metres along. */
const near = new THREE.Vector3(), far = new THREE.Vector3();
export function runTrain(train, s) {
  train.cars.forEach((w, i) => {
    const mid = s - train.behind[i];
    onTrack(mid + w.long * 0.29, near); onTrack(mid - w.long * 0.29, far);
    w.g.position.set((near.x + far.x) / 2, 0.055, (near.z + far.z) / 2);
    w.g.rotation.y = -Math.atan2(near.z - far.z, near.x - far.x);
    w.wheels.forEach((a) => { a.rotation.z = -mid / w.r; });
  });
}

/* -------------------------------------------------------------- the car -- */

export function carMade() {
  const g = group(), body = group(g);
  const line = (points) => { const s = new THREE.Shape(); s.moveTo(...points[0]); points.slice(1).forEach((p) => (p.length === 2 ? s.lineTo(...p) : s.quadraticCurveTo(...p))); s.closePath(); return s; };
  const shell = line([[-1.2, 0.3], [-1.27, 0.32, -1.27, 0.42], [-1.25, 0.66], [-1.23, 0.78, -1.08, 0.79], [0.55, 0.77], [1.12, 0.73, 1.22, 0.55], [1.28, 0.32, 1.2, 0.3]]);
  const cabin = line([[-0.86, 0.7], [-0.72, 1.12], [-0.68, 1.22, -0.55, 1.22], [0.12, 1.22], [0.24, 1.22, 0.32, 1.12], [0.62, 0.7]]);
  const window1 = line([[-0.72, 0.8], [-0.61, 1.08], [-0.59, 1.11, -0.54, 1.11], [-0.2, 1.11], [-0.2, 0.8]]);
  const window2 = line([[-0.1, 0.8], [-0.1, 1.11], [0.08, 1.11], [0.15, 1.11, 0.2, 1.06], [0.4, 0.8]]);
  body.add(solid([
    { geometry: bevelled(shell, 1.06, 0.11), color: RED, shade: [0.8, 1.05] },
    { geometry: bevelled(cabin, 0.84, 0.1), color: RED, shade: [0.95, 1.08] },
    ...[-1, 1].flatMap((s) => [window1, window2].map((w) => ({ geometry: new THREE.ExtrudeGeometry(w, { depth: 0.012, bevelEnabled: false }), matrix: place(0, 0, s > 0 ? 0.417 : -0.429), color: '#c5ecff' }))),
    { geometry: soft(0.5, 0.02, 0.66, 0.006), matrix: place(0.475, 0.94, 0, { rz: -0.955 }), color: '#c5ecff' },
    { geometry: soft(0.42, 0.02, 0.66, 0.006), matrix: place(-0.8, 0.95, 0, { rz: 1.25 }), color: '#c5ecff' },
    ...[-1, 1].flatMap((s) => [
      { geometry: ball(0.115, 20, 12), matrix: place(1.17, 0.56, s * 0.33, { sx: 0.5 }), color: '#fff2a8' },
      { geometry: ball(0.075, 14, 8), matrix: place(-1.24, 0.6, s * 0.36, { sx: 0.4 }), color: SUN },
      { geometry: soft(1.0, 0.05, 0.02, 0.008), matrix: place(-0.08, 0.6, s * 0.53), color: WHITE },
      { geometry: soft(0.13, 0.03, 0.03, 0.01), matrix: place(-0.28, 0.7, s * 0.535), color: WHITE },
    ]),
    { geometry: soft(0.09, 0.11, 1.0, 0.04), matrix: place(1.26, 0.35, 0), color: '#e9eef3' },
    { geometry: soft(0.09, 0.11, 1.0, 0.04), matrix: place(-1.26, 0.36, 0), color: '#e9eef3' },
  ]));
  const r = 0.27;
  const wheels = [-0.76, 0.74].map((x) => {
    const axle = group(g, x, r, 0);
    axle.add(solid([-1, 1].flatMap((s) => [
      { geometry: new THREE.TorusGeometry(r * 0.76, r * 0.25, 10, 28), matrix: place(0, 0, s * 0.5), color: '#2b2f3a' },
      { geometry: new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.13, 24), matrix: place(0, 0, s * 0.49, { rx: PI / 2 }), color: '#2b2f3a' },
      { geometry: new THREE.CylinderGeometry(r * 0.56, r * 0.56, 0.15, 24), matrix: place(0, 0, s * 0.49, { rx: PI / 2 }), color: SUN },
      ...[0, 1, 2, 3, 4].map((k) => ({ geometry: ball(r * 0.09, 8, 6), matrix: place(Math.cos(k * TAU / 5) * r * 0.36, Math.sin(k * TAU / 5) * r * 0.36, s * 0.565), color: RED })),
    ])));
    return axle;
  });
  return { g, body, wheels, r };
}

/* ----------------------------------------------------------- the blocks -- */

export const CUBE = 0.31;
export function blocksMade() {
  const g = group();
  const inks = [RED, BLUE, SUN, GREEN, PINK];
  const cubes = [...'ABCDE'].map((letter, i) => {
    const c = group(g);
    c.add(solid([
      { geometry: soft(CUBE, CUBE, CUBE, 0.03), matrix: place(0, CUBE / 2, 0), color: inks[i], shade: [0.88, 1.06] },
      ...[0, 1, 2, 3].map((k) => { const a = k * PI / 2; return { geometry: soft(CUBE * 0.76, CUBE * 0.76, 0.012, 0.005), matrix: place(Math.sin(a) * CUBE * 0.5, CUBE / 2, Math.cos(a) * CUBE * 0.5, { ry: a }), color: WHITE }; }),
    ]));
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.font = '900 112px "Arial Rounded MT Bold", "Nunito", Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = i === 2 ? '#d98a00' : inks[i];
    ctx.fillText(letter, 64, 104);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const face = plain(new THREE.PlaneGeometry(CUBE * 0.7, CUBE * 0.7), '#ffffff', { map, transparent: true, side: THREE.FrontSide });
    for (const k of [0, 1, 3]) {
      const f = k ? face.clone() : face, a = k * PI / 2, d = CUBE * 0.5 + 0.0085;
      f.position.set(Math.sin(a) * d, CUBE / 2, Math.cos(a) * d);
      f.rotation.y = a;
      c.add(f);
    }
    return c;
  });
  return { g, cubes };
}

/* ------------------------------------------------------------ the teddy -- */

export function teddyMade() {
  const FUR = '#b4713a', PALE = '#f0c78f', DARK = '#3a2114';
  const g = group(), squash = group(g);
  const body = group(squash);
  body.add(solid([
    { geometry: ball(0.44, 32, 24), matrix: place(0, 0.45, 0, { sx: 1, sy: 1.03, sz: 0.88 }), color: FUR, shade: [0.8, 1.05] },
    { geometry: ball(0.31, 28, 20), matrix: place(0, 0.42, 0.17, { sx: 0.95, sy: 1.02, sz: 0.76 }), color: PALE, shade: [0.92, 1.03] },
    ...[-1, 1].flatMap((s) => [
      { geometry: capsule(0.165, 0.2, 18), matrix: place(s * 0.36, 0.18, 0.26, { rx: PI / 2 - 0.05, rz: -s * 0.38 }), color: FUR, shade: [0.9, 1.08] },
      { geometry: ball(0.185, 22, 16), matrix: place(s * 0.44, 0.2, 0.46, { sz: 0.62, ry: s * 0.38 }), color: FUR, shade: [0.86, 1.05] },
      { geometry: ball(0.115, 20, 12), matrix: place(s * 0.475, 0.2, 0.55, { sz: 0.34, ry: s * 0.38 }), color: PALE },
    ]),
  ]));
  const arms = [-1, 1].map((s) => {
    const a = group(body, s * 0.36, 0.74, 0.06);
    a.add(solid([
      { geometry: capsule(0.115, 0.28, 16), matrix: place(0, -0.19, 0), color: FUR, shade: [0.86, 1.05] },
      { geometry: ball(0.075, 14, 10), matrix: place(0, -0.36, 0.06, { sz: 0.6 }), color: PALE },
    ]));
    return { a, s };
  });
  const head = group(squash, 0, 0.86, 0.02);
  head.add(solid([
    { geometry: ball(0.375, 34, 26), matrix: place(0, 0.24, 0, { sx: 1.06, sy: 0.95, sz: 0.93 }), color: FUR, shade: [0.86, 1.05] },
    ...[-1, 1].flatMap((s) => [
      { geometry: ball(0.15, 20, 14), matrix: place(s * 0.3, 0.52, -0.02, { sz: 0.6 }), color: FUR },
      { geometry: ball(0.095, 18, 12), matrix: place(s * 0.3, 0.515, 0.055, { sz: 0.45 }), color: PALE },
      { geometry: ball(0.056, 16, 12), matrix: place(s * 0.15, 0.29, 0.325, { sz: 0.6 }), color: '#1d120c' },
      { geometry: ball(0.019, 8, 6), matrix: place(s * 0.15 + 0.02, 0.312, 0.357), color: '#ffffff' },
      { geometry: ball(0.06, 14, 8), matrix: place(s * 0.262, 0.17, 0.255, { sz: 0.35, ry: s * 0.7 }), color: '#f08f6e' },
    ]),
    { geometry: ball(0.17, 26, 18), matrix: place(0, 0.14, 0.28, { sx: 1.06, sy: 0.82, sz: 0.7 }), color: PALE, shade: [0.94, 1.03] },
    { geometry: ball(0.058, 16, 10), matrix: place(0, 0.215, 0.385, { sx: 1.2, sy: 0.8, sz: 0.6 }), color: DARK },
    // Its smile is sewn on: a thread down from the nose, and two curls.
    rod(0, 0.19, 0.402, 0, 0.135, 0.405, 0.009, DARK),
    ...[-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(0.048, 0.009, 6, 14, PI), matrix: place(s * 0.047, 0.137, 0.398, { rz: PI, ry: s * 0.12 }), color: DARK })),
    // A red bow at its neck.
    ...[-1, 1].map((s) => ({ geometry: ball(0.12, 16, 10), matrix: place(s * 0.12, -0.075, 0.34, { sx: 1.05, sy: 0.72, sz: 0.4, rz: s * 0.3 }), color: RED, shade: [0.85, 1.08] })),
    { geometry: ball(0.056, 12, 8), matrix: place(0, -0.075, 0.375), color: SUN },
  ]));
  return { g, squash, body, head, arms };
}

/* ------------------------------------------------------------- the doll -- */

export function dollMade() {
  const SKIN = '#ffdfc2', YARN = '#d9622b', FROCK = '#2cb6b0', TRIM = '#fff3cf';
  const g = group(), body = group(g);
  body.add(solid([
    { geometry: new THREE.CylinderGeometry(0.15, 0.47, 0.5, 36), matrix: place(0, 0.31, 0), color: FROCK, shade: [0.8, 1.04] },
    { geometry: new THREE.CylinderGeometry(0.452, 0.485, 0.07, 36, 1, true), matrix: place(0, 0.085, 0), color: TRIM },
    { geometry: new THREE.CylinderGeometry(0.15, 0.185, 0.24, 26), matrix: place(0, 0.62, 0), color: FROCK, shade: [0.95, 1.05] },
    { geometry: ball(0.155, 22, 12), matrix: place(0, 0.73, 0, { sy: 0.45 }), color: FROCK },
    { geometry: new THREE.TorusGeometry(0.183, 0.022, 8, 30), matrix: place(0, 0.51, 0, { rx: PI / 2 }), color: PINK },
    { geometry: new THREE.TorusGeometry(0.105, 0.032, 8, 26), matrix: place(0, 0.775, 0, { rx: PI / 2, sz: 1 }), color: TRIM },
    ...[0.66, 0.58].map((y) => ({ geometry: ball(0.02, 10, 8), matrix: place(0, y, 0.176), color: PINK })),
    // Big spots all round her frock.
    ...Array.from({ length: 11 }, (_, i) => { const a = -PI * 0.62 + (i / 10) * PI * 1.24, y = i % 2 ? 0.36 : 0.2, r = 0.15 + (0.56 - y) * 0.64; return { geometry: ball(0.035, 12, 8), matrix: place(Math.sin(a) * r, y, Math.cos(a) * r, { ry: a, sz: 0.3 }), color: TRIM }; }),
    // Her legs, straight out in front: striped socks and round shoes.
    ...[-1, 1].flatMap((s) => [
      ...[0, 1, 2, 3].map((k) => ({ geometry: new THREE.CylinderGeometry(0.082, 0.082, 0.075, 18), matrix: place(s * 0.17, 0.095, 0.4 + k * 0.07, { rx: PI / 2 }), color: k % 2 ? WHITE : PINK })),
      { geometry: ball(0.12, 20, 14), matrix: place(s * 0.18, 0.13, 0.7, { sy: 1.15, sz: 0.68 }), color: RED, shade: [0.88, 1.06] },
    ]),
  ]));
  const arms = [-1, 1].map((s) => {
    const a = group(body, s * 0.15, 0.72, 0.02);
    a.add(solid([
      { geometry: capsule(0.056, 0.26, 14), matrix: place(0, -0.18, 0), color: SKIN },
      { geometry: ball(0.092, 16, 12), matrix: place(0, -0.03, 0, { sy: 0.95 }), color: FROCK },
      { geometry: ball(0.07, 14, 10), matrix: place(0, -0.36, 0), color: SKIN },
    ]));
    return { a, s };
  });
  const head = group(body, 0, 0.78, 0.01), y = 0.29, R = 0.3;
  head.add(solid([
    { geometry: ball(R, 34, 26), matrix: place(0, y, 0, { sx: 1.04, sy: 0.97, sz: 0.92 }), color: SKIN, shade: [0.92, 1.03] },
    // Hair of thick yarn: a cap of it, two soft swags on the forehead, and a plait on each side.
    { geometry: new THREE.SphereGeometry(R * 1.05, 30, 16, 0, TAU, 0, PI * 0.54), matrix: place(0, y, -0.006, { rx: -0.42, sx: 1.04, sy: 0.98, sz: 0.94 }), color: YARN, shade: [0.85, 1.12] },
    ...[-1, 1].flatMap((s) => [
      { geometry: ball(0.115, 18, 12), matrix: place(s * 0.125, y + 0.175, 0.175, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }), color: YARN, shade: [0.9, 1.1] },
      ...[0, 1, 2, 3].map((k) => ({ geometry: ball(0.084 - k * 0.007, 14, 10), matrix: place(s * (0.315 + k * 0.012), y - 0.05 - k * 0.1, 0.08 + k * 0.03, { sy: 0.86 }), color: YARN, shade: [0.78, 1.12] })),
      ...[-1, 1].map((k) => ({ geometry: ball(0.055, 12, 8), matrix: place(s * 0.355 + k * 0.05, y - 0.43, 0.2, { sy: 0.75, sz: 0.5, rz: k * 0.4 }), color: PINK })),
      { geometry: new THREE.ConeGeometry(0.058, 0.11, 12), matrix: place(s * 0.355, y - 0.51, 0.175), color: YARN },
      // Button eyes.
      { geometry: new THREE.CylinderGeometry(0.052, 0.052, 0.022, 22), matrix: place(s * 0.115, y + 0.01, 0.262, { rx: PI / 2 }), color: '#33231c' },
      ...[-1, 1].map((k) => ({ geometry: ball(0.0085, 6, 5), matrix: place(s * 0.115 + k * 0.014, y + 0.018, 0.275), color: '#ffffff' })),
      { geometry: ball(0.05, 14, 8), matrix: place(s * 0.195, y - 0.085, 0.205, { sz: 0.35, ry: s * 0.6 }), color: '#ff8f86' },
    ]),
    { geometry: ball(0.021, 10, 8), matrix: place(0, y - 0.045, 0.28), color: '#f5a583' },
    { geometry: new THREE.TorusGeometry(0.075, 0.0115, 6, 20, PI * 0.9), matrix: place(0, y - 0.085, 0.262, { rz: PI + PI * 0.05 }), color: '#c22f3c' },
  ]));
  // The cap: a soft pink crown and brim, a yellow band, and one big flower.
  const cap = group(head);
  const petals = 6;
  cap.add(solid([
    { geometry: new THREE.SphereGeometry(0.3, 32, 14, 0, TAU, 0, PI / 2), matrix: place(0, 0.02, 0, { sy: 0.78, sx: 1.04 }), color: PINK, shade: [0.86, 1.08] },
    { geometry: new THREE.CylinderGeometry(0.316, 0.316, 0.055, 36, 1, true), matrix: place(0, 0.045, 0, { sx: 1.02 }), color: SUN },
    { geometry: new THREE.CylinderGeometry(0.3, 0.44, 0.045, 40), matrix: place(0, 0.005, 0.03), color: PINK, shade: [0.8, 1.05] },
    ...Array.from({ length: petals }, (_, i) => { const a = (i / petals) * TAU; return { geometry: ball(0.062, 14, 8), matrix: place(0.16 + Math.cos(a) * 0.07, 0.12 + Math.sin(a) * 0.07, 0.295, { sz: 0.35, ry: 0.45, rx: -0.25 }), color: WHITE }; }),
    { geometry: ball(0.045, 14, 10), matrix: place(0.165, 0.12, 0.318, { sz: 0.6 }), color: ORANGE },
  ]));
  /** Where the cap sits when it is on her head, in the head's own space. */
  const worn = new THREE.Vector3(0, y + 0.12, -0.025);
  cap.position.copy(worn);
  cap.rotation.x = -0.16;
  return { g, body, head, arms, cap, worn };
}

/* ------------------------------------------------------------- the drum -- */

export const DRUM = { R: 0.8, H: 0.72, tilt: 0.42 };
export function drumMade() {
  const { R, H, tilt } = DRUM;
  const g = group();
  // It leans to the child, so that its skin is seen: it stands on the front of its foot, and a wooden rest holds its back up.
  const tip = group(g, 0, 0, R * Math.cos(tilt));
  const drum = group(tip, 0, 0, 0);
  tip.rotation.x = tilt;
  const o = group(drum, 0, 0, -R);
  const zig = 14, lo = 0.1, hi = H - 0.1, r = R * 1.012;
  const on = (i) => { const a = (i / zig) * TAU; return [Math.sin(a) * r, Math.cos(a) * r]; };
  o.add(solid([
    { geometry: new THREE.CylinderGeometry(R * 0.985, R * 0.985, H, 48, 1, true), matrix: place(0, H / 2, 0), color: RED, shade: [0.82, 1.03] },
    { geometry: new THREE.CylinderGeometry(R * 0.98, R * 0.98, 0.02, 40), matrix: place(0, 0.02, 0), color: '#b9793f' },
    ...[lo * 0.5, H - lo * 0.5].flatMap((y) => [
      { geometry: new THREE.CylinderGeometry(R * 1.03, R * 1.03, lo, 48, 1, true), matrix: place(0, y, 0), color: BLUE, shade: [0.9, 1.05] },
      { geometry: new THREE.TorusGeometry(R * 1.02, 0.026, 8, 48), matrix: place(0, y + lo * 0.5, 0, { rx: PI / 2 }), color: SUN },
      { geometry: new THREE.TorusGeometry(R * 1.02, 0.026, 8, 48), matrix: place(0, y - lo * 0.5, 0, { rx: PI / 2 }), color: SUN },
    ]),
    // The cord, down and up all the way round.
    ...Array.from({ length: zig }, (_, i) => { const [ax, az] = on(i), [mx, mz] = on(i + 0.5), [bx, bz] = on(i + 1); return [rod(ax, hi, az, mx, lo, mz, 0.017, WHITE), rod(mx, lo, mz, bx, hi, bz, 0.017, WHITE)]; }).flat(),
  ]));
  o.add(solid([{ geometry: new THREE.CylinderGeometry(R * 0.965, R * 0.965, 0.012, 48), matrix: place(0, H - 0.075, 0), color: '#ecd9b0' }], { take: true }));
  // The skin: a very flat bowl. Beaten, it dips.
  const skin = solid([{ geometry: new THREE.ConeGeometry(R * 0.985, 1, 48, 6, true), matrix: place(0, -0.5, 0, { rx: PI }), color: '#ffeccb' }], { take: true, cast: false });
  skin.position.y = H + 0.004;
  o.add(skin);
  const back = 2 * R * Math.sin(tilt);
  g.add(solid([-1, 1].map((s) => rod(s * R * 0.5, 0, -R * 0.75, s * R * 0.5, back * 0.86, -R * 0.55, 0.05, '#b9793f'))));
  const sticks = [0, 1].map(() => solid([
    { geometry: new THREE.CylinderGeometry(0.02, 0.026, 0.62, 12), matrix: place(0, 0.25, 0), color: '#e0a050' },
    { geometry: ball(0.06, 16, 12), matrix: place(0, 0.57, 0), color: SUN },
  ]));
  return { g, tip, o, skin, sticks };
}

/* ---------------------------------------------------------- the balloon -- */

export function balloonMade() {
  const g = group();
  const outline = [];
  for (let i = 0; i <= 26; i += 1) {
    const a = (i / 26) * PI, r = Math.sin(a) * 0.56 * (1 - 0.13 * (1 + Math.cos(a)) * 0.5), y = -Math.cos(a);
    outline.push(new THREE.Vector2(Math.max(0, r), 0.76 + y * (y < 0 ? 0.7 : 0.6)));
  }
  const skin = new THREE.Mesh(new THREE.LatheGeometry(outline, 40), new THREE.MeshStandardMaterial({ color: '#f5264f', roughness: 0.3, metalness: 0, toneMapped: false }));
  skin.userData.castShadow = true;
  g.add(skin);
  g.add(solid([
    { geometry: new THREE.ConeGeometry(0.075, 0.1, 16), matrix: place(0, 0.03, 0), color: '#c81238' },
    { geometry: new THREE.TorusGeometry(0.035, 0.014, 6, 14), matrix: place(0, 0.065, 0, { rx: PI / 2 }), color: '#c81238' },
  ]));
  return { g, string: rope(16, 0.018, '#6b5a50') };
}

/* ------------------------------------------------------------- the kite -- */

export function kiteMade() {
  const g = group(), tilt = group(g, 0, 0.75, 0);
  const W = 0.6, U = 0.55, D = 0.95;   // half its width; above and below the cross of its sticks
  const c = [0, 0.2], up = [0, 0.2 + U], down = [0, 0.2 - D], left = [-W, 0.2], right = [W, 0.2];
  const tri = (a, b, color) => { const s = new THREE.Shape(); s.moveTo(...c); s.lineTo(...a); s.lineTo(...b); s.closePath(); return { geometry: new THREE.ShapeGeometry(s), color }; };
  const edge = (a, b, r, color, z = 0.004) => rod(a[0], a[1], z, b[0], b[1], z, r, color);
  tilt.add(solid([
    tri(up, right, RED), tri(right, down, SUN), tri(down, left, BLUE), tri(left, up, GREEN),
    edge(up, right, 0.013, WHITE), edge(right, down, 0.013, WHITE), edge(down, left, 0.013, WHITE), edge(left, up, 0.013, WHITE),
    edge(up, down, 0.011, '#8a5a2c', 0.01), edge(left, right, 0.011, '#8a5a2c', 0.01),
  ]));
  const tail = rope(24, 0.02, '#8a5a2c');
  const bows = [PINK, SUN, SKY, ORANGE, VIOLET].map((color) => {
    const b = solid([
      ...[-1, 1].map((s) => ({ geometry: new THREE.ConeGeometry(0.075, 0.13, 14), matrix: place(s * 0.065, 0, 0, { rz: s * PI / 2, sz: 0.4 }), color })),
      { geometry: ball(0.03, 10, 8), color: WHITE },
    ]);
    return b;
  });
  const string = rope(22, 0.016, '#6b5a50');
  // What the child holds it by: a wooden reel, wound with string.
  const reel = solid([
    { geometry: new THREE.CylinderGeometry(0.075, 0.075, 0.14, 20), matrix: place(0, 0, 0, { rz: PI / 2 }), color: PINK },
    ...[-1, 1].map((s) => ({ geometry: new THREE.CylinderGeometry(0.105, 0.105, 0.024, 22), matrix: place(s * 0.08, 0, 0, { rz: PI / 2 }), color: SUN })),
    { geometry: new THREE.CylinderGeometry(0.02, 0.02, 0.4, 10), matrix: place(0, 0, 0, { rz: PI / 2 }), color: '#b9793f' },
  ]);
  return { g, tilt, tail, bows, string, reel, foot: down, tie: c };
}

/* --------------------------------------------------------------- the box -- */

export const BOX = { W: 1.7, H: 0.62, D: 0.74 };
export function boxMade() {
  const { W, H, D } = BOX, T = 0.05, F = 0.1;
  const g = group();
  const star = (x, y, r, color) => ({ geometry: starShape(r), matrix: place(x, y, D / 2 + 0.034), color });
  g.add(solid([
    { geometry: soft(W, H - F, T, 0.02), matrix: place(0, F + (H - F) / 2, D / 2), color: BLUE, shade: [0.9, 1.04] },
    { geometry: soft(W, H - F, T, 0.02), matrix: place(0, F + (H - F) / 2, -D / 2), color: '#1664cc' },
    ...[-1, 1].map((s) => ({ geometry: soft(D, H - F, T, 0.02), matrix: place(s * (W / 2 - 0.01), F + (H - F) / 2, 0, { ry: PI / 2 }), color: '#1664cc' })),
    { geometry: new THREE.BoxGeometry(W - 0.06, 0.03, D - 0.02), matrix: place(0, F + 0.02, 0), color: '#0e4c9e' },
    { geometry: soft(W + 0.05, 0.07, T + 0.03, 0.02), matrix: place(0, H - 0.02, D / 2), color: SUN },
    { geometry: soft(W + 0.05, 0.07, T + 0.03, 0.02), matrix: place(0, F + 0.03, D / 2), color: SUN },
    ...[-1, 1].map((s) => ({ geometry: soft(D + 0.05, 0.07, T + 0.03, 0.02), matrix: place(s * W / 2, H - 0.02, 0, { ry: PI / 2 }), color: SUN })),
    star(-0.5, 0.35, 0.13, PINK), star(0, 0.35, 0.15, SUN), star(0.5, 0.35, 0.13, WHITE),
  ], { take: true }));
  const wheels = [];
  for (const x of [-1, 1]) {
    const axle = group(g, x * (W / 2 - 0.2), 0.12, 0);
    axle.add(solid([-1, 1].flatMap((s) => [
      { geometry: new THREE.CylinderGeometry(0.12, 0.12, 0.06, 24), matrix: place(0, 0, s * (D / 2 + 0.07), { rx: PI / 2 }), color: RED },
      { geometry: new THREE.CylinderGeometry(0.05, 0.05, 0.07, 16), matrix: place(0, 0, s * (D / 2 + 0.07), { rx: PI / 2 }), color: WHITE },
      { geometry: ball(0.02, 8, 6), matrix: place(0.08, 0, s * (D / 2 + 0.1)), color: WHITE },
      { geometry: ball(0.02, 8, 6), matrix: place(-0.08, 0, s * (D / 2 + 0.1)), color: WHITE },
    ])));
    wheels.push(axle);
  }
  const lid = group(g, 0, H + 0.02, -D / 2);
  lid.add(solid([
    { geometry: soft(W + 0.06, D + 0.08, 0.06, 0.025), matrix: place(0, 0.03, D / 2, { rx: PI / 2 }), color: PINK },
    { geometry: soft(W - 0.2, D - 0.16, 0.02, 0.008), matrix: place(0, -0.006, D / 2, { rx: PI / 2 }), color: '#ff8dbb' },
    { geometry: ball(0.05, 14, 10), matrix: place(0, 0.02, D + 0.06), color: SUN },
  ]));
  return { g, lid, wheels, rope: rope(14, 0.024, '#c98b45') };
}
