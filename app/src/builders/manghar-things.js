/**
 * The things of the feelings lesson, and how they fall.
 *
 * PHYSICS. The ball, the blocks and the scoop are bodies with weight. What
 * happens to them is worked out ONCE, when the lesson is built, in steps of
 * 1/240 of a second, and written down 60 times a second (`toppling`). The
 * play then reads the page for the second it is at, so a pause holds a block
 * in the air, Back starts again, and every device shows the same fall. The
 * page is turned so that the hit is on its word in each language.
 *
 * The bodies move in the plane the child looks at: boxes and a ball, with
 * weight, spin, friction and bounce, pushed apart where they touch (each
 * touch solved a few times over, as games do). At the end they lie flat.
 */

import { picture, as, finished as made, softBox, turned } from './finish-kit.js';
import { net } from './jadu-face.js';
import { place, rod } from './terrain.js';

const TAU = Math.PI * 2;
const some1 = (i) => { const n = Math.sin(i * 127.1 + 3.3) * 43758.5453; return n - Math.floor(n); };
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };

/* --------------------------------------------------------------- falling -- */

const STEP = 1 / 240, KEEP = 4;
/** How big a block is, and the ball. */
export const BLOCK = 0.17, BALL = 0.115;

/** Where two bodies touch: a list of { x, y, nx, ny (from a to b), deep }. A body is { x, y, a, h (half a side) } or { x, y, r }. */
function touches(a, b) {
  const list = [];
  const corners = (o) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const c = Math.cos(o.a), s = Math.sin(o.a); return [o.x + (i * c - j * s) * o.h, o.y + (i * s + j * c) * o.h]; });
  const inside = (o, x, y) => { const c = Math.cos(o.a), s = Math.sin(o.a), dx = x - o.x, dy = y - o.y; return [dx * c + dy * s, -dx * s + dy * c]; };
  const face = (o, lx, ly) => { const ex = o.h - Math.abs(lx), ey = o.h - Math.abs(ly), c = Math.cos(o.a), s = Math.sin(o.a); return ex < ey ? { n: [Math.sign(lx) * c, Math.sign(lx) * s], deep: ex } : { n: [-Math.sign(ly) * s, Math.sign(ly) * c], deep: ey }; };
  if (a.floor !== undefined) {
    if (b.r) { if (b.y - b.r < a.floor) list.push({ x: b.x, y: a.floor, nx: 0, ny: 1, deep: a.floor - b.y + b.r }); } else for (const [x, y] of corners(b)) if (y < a.floor) list.push({ x, y, nx: 0, ny: 1, deep: a.floor - y });
    return list;
  }
  if (a.wall !== undefined) { if (!b.r) for (const [x, y] of corners(b)) if (x < a.wall) list.push({ x, y, nx: 1, ny: 0, deep: a.wall - x }); return list; }
  if (a.r && !b.r) return touches(b, a).map((t) => ({ ...t, nx: -t.nx, ny: -t.ny }));
  if (b.r) {
    const [lx, ly] = inside(a, b.x, b.y), qx = Math.max(-a.h, Math.min(a.h, lx)), qy = Math.max(-a.h, Math.min(a.h, ly)), d = Math.hypot(lx - qx, ly - qy);
    if (d < b.r && d > 1e-6) { const c = Math.cos(a.a), s = Math.sin(a.a), ux = (lx - qx) / d, uy = (ly - qy) / d; list.push({ x: a.x + qx * c - qy * s, y: a.y + qx * s + qy * c, nx: ux * c - uy * s, ny: ux * s + uy * c, deep: b.r - d }); }
    return list;
  }
  if (Math.hypot(a.x - b.x, a.y - b.y) > (a.h + b.h) * 1.42) return list;
  // The way in which the two overlap least is the way they are pushed apart; the corners inside the other are where.
  let best = null;
  for (const o of [a, b]) for (let k = 0; k < 2; k += 1) {
    const w = o.a + (k * TAU) / 4, nx = Math.cos(w), ny = Math.sin(w), half = (q) => q.h * (Math.abs(Math.cos(q.a - w)) + Math.abs(Math.sin(q.a - w))), d = (b.x - a.x) * nx + (b.y - a.y) * ny, over = half(a) + half(b) - Math.abs(d);
    if (over <= 0) return list;
    if (!best || over < best.over - 1e-4) best = { over, nx: nx * (d < 0 ? -1 : 1), ny: ny * (d < 0 ? -1 : 1) };
  }
  const reach = Math.max(...corners(a).map(([x, y]) => x * best.nx + y * best.ny)), far = Math.min(...corners(b).map(([x, y]) => x * best.nx + y * best.ny));
  for (const [o, q] of [[a, b], [b, a]]) for (const [x, y] of corners(o)) { const [lx, ly] = inside(q, x, y); if (Math.abs(lx) > q.h + 0.002 || Math.abs(ly) > q.h + 0.002) continue; const at = x * best.nx + y * best.ny, deep = o === a ? at - far : reach - at; if (deep > -0.001) list.push({ x, y, nx: best.nx, ny: best.ny, deep }); }
  return list;
}

/**
 * The tower and the ball, from the ball's coming in to everything lying still.
 * Gives { hit, over, at(t) }: `hit` is when the ball meets the tower, and
 * `at(t)` a list of [x, y, angle] of the blocks and then the ball, x from the
 * tower's middle and y from the floor.
 */
export function toppling({ from = 1.75, wall = -0.62, throwAt = [0.34, -3.2, 3.2], heavy = 0.5 } = {}) {
  const H = BLOCK / 2, bodies = [];
  const box = (x, y) => bodies.push({ x, y, a: 0, h: H, vx: 0, vy: 0, w: 0, im: 1 / 0.13, ii: 6 / (0.13 * BLOCK * BLOCK) });
  box(-H * 1.06, H); box(H * 1.06, H); box(0.004, H * 3); box(-0.006, H * 5); box(0.004, H * 7);
  const ball = { x: from, y: throwAt[0], a: 0, r: BALL, vx: throwAt[1], vy: throwAt[2], w: 5, im: 1 / heavy, ii: 1 / (0.4 * heavy * BALL * BALL) }; bodies.push(ball);
  const still = [{ floor: 0, x: 0, y: 0, vx: 0, vy: 0, w: 0, im: 0, ii: 0 }, { wall, x: wall, y: 0, vx: 0, vy: 0, w: 0, im: 0, ii: 0 }], pages = [];
  let hit = null;
  for (let n = 0; n < 240 * 5; n += 1) {
    if (n % KEEP === 0) pages.push(bodies.map(({ x, y, a }) => [x, y, a]));
    const awake = hit !== null;
    for (const b of bodies) { if (!awake && b !== ball) continue; b.vy -= 9.8 * STEP; }
    const list = [];
    for (let i = 0; i < bodies.length; i += 1) {
      if (!awake && bodies[i] !== ball) continue;
      for (const s of still) for (const t of touches(s, bodies[i])) list.push({ a: s, b: bodies[i], ...t });
      for (let j = 0; j < bodies.length; j += 1) if (awake ? j < i : j !== i) for (const t of touches(bodies[j], bodies[i])) list.push({ a: bodies[j], b: bodies[i], ...t });
    }
    if (!awake && list.some(({ a, b }) => (a === ball || b === ball) && a.floor === undefined)) hit = n * STEP;
    for (const c of list) {
      const rel = (o) => [o.vx - o.w * (c.y - o.y), o.vy + o.w * (c.x - o.x)], [ax, ay] = rel(c.a), [bx, by] = rel(c.b), vn = (bx - ax) * c.nx + (by - ay) * c.ny, round = c.a.r || c.b.r;
      c.bounce = vn < -0.35 ? -vn * (round ? (c.a.floor !== undefined ? 0.62 : 0.25) : 0.12) : 0; c.jn = 0; c.jt = 0;
      const arm = (o, x, y) => { const k = (c.x - o.x) * y - (c.y - o.y) * x; return o.im + k * k * o.ii; };
      c.mn = 1 / (arm(c.a, c.nx, c.ny) + arm(c.b, c.nx, c.ny)); c.mt = 1 / (arm(c.a, -c.ny, c.nx) + arm(c.b, -c.ny, c.nx)); c.push = Math.min(0.9, (Math.max(0, c.deep - 0.0012) * 0.16) / STEP);
    }
    for (let turn = 0; turn < 14; turn += 1) for (const c of list) {
      const { a, b, nx, ny } = c, give = (x, y, j) => { for (const [o, s] of [[a, -1], [b, 1]]) { o.vx += x * j * o.im * s; o.vy += y * j * o.im * s; o.w += ((c.x - o.x) * y - (c.y - o.y) * x) * j * o.ii * s; } };
      const go = (x, y) => (b.vx - b.w * (c.y - b.y) - a.vx + a.w * (c.y - a.y)) * x + (b.vy + b.w * (c.x - b.x) - a.vy - a.w * (c.x - a.x)) * y;
      let j = c.jn; c.jn = Math.max(0, j + (Math.max(c.bounce, c.push) - go(nx, ny)) * c.mn); give(nx, ny, c.jn - j);
      const most = 0.46 * c.jn; j = c.jt; c.jt = Math.max(-most, Math.min(most, j - go(-ny, nx) * c.mt)); give(-ny, nx, c.jt - j);
    }
    for (const b of bodies) {
      if (!awake && b !== ball) continue;
      b.x += b.vx * STEP; b.y += b.vy * STEP; b.a += b.w * STEP;
      const slow = Math.hypot(b.vx, b.vy) < 0.05 && Math.abs(b.w) < 0.4; if (b.r) { b.w *= 0.9985; b.vx *= 0.9982; } else if (slow) { b.vx *= 0.93; b.vy *= 0.97; b.w *= 0.93; }
    }
  }
  const last = pages.length - 1;
  return {
    hit, over: last / 60, last: pages[last],
    at(t) { const k = Math.max(0, Math.min(last, t * 60)), i = Math.floor(k), f = k - i, a = pages[i], b = pages[Math.min(last, i + 1)]; return a.map((p, n) => p.map((v, q) => mix(v, b[n][q], f))); },
  };
}

/** A spring let go: from 0 up past 1 and back, `quick` swings (radians a second), dying away. */
export const spring = (t, quick = 12, die = 2.4) => (t <= 0 ? 0 : 1 - Math.exp(-die * t) * (Math.cos(quick * t) + (die / quick) * Math.sin(quick * t)));
/** A ball let fall from `high`: how high it is `t` seconds on, each bounce lower. */
export function bouncing(t, high, keep = 0.5) {
  if (t <= 0) return high;
  let v = 0, h = high, at = t; const first = Math.sqrt((2 * high) / 9.8); if (at < first) return high - 4.9 * at * at; at -= first; v = 9.8 * first;
  for (let i = 0; i < 6; i += 1) { v *= keep; const over = (2 * v) / 9.8; if (at < over) return v * at - 4.9 * at * at; at -= over; } h = 0; return h;
}

/* ---------------------------------------------------------------- things -- */

const box = (w, h, d, x, y, z, color, turn = {}, soft = 0.012) => ({ geometry: softBox(w, h, d, soft), matrix: place(x, y, z, turn), color, shade: [0.9, 1.04] });
const ball = (r, x, y, z, color, turn = {}, across = 18, up = 12) => ({ geometry: new THREE.SphereGeometry(r, across, up), matrix: place(x, y, z, turn), color, shade: [0.86, 1.06] });
const wheel = (profile, x, y, z, color, how = {}, turn = {}) => ({ geometry: turned(profile, how), matrix: place(x, y, z, turn), color, shade: [0.88, 1.05] });

export function block(color, pale) {
  const parts = [box(BLOCK, BLOCK, BLOCK, 0, 0, 0, color, {}, 0.02)], s = BLOCK * 0.62, o = BLOCK / 2;
  for (const f of [-1, 1]) parts.push(box(s, s, 0.008, 0, 0, f * o, pale, {}, 0.004), box(0.008, s, s, f * o, 0, 0, pale, {}, 0.004), box(s, 0.008, s, 0, f * o, 0, pale, {}, 0.004));
  return made(as('painted', parts));
}

/** The board of the house where each word is put: cream paint in a wooden frame with a little folk line, on two ropes. The origin is where the ropes are tied; `BOARD.y` its middle under that. */
export const BOARD = { wide: 2.0, tall: 0.56, y: -0.71 };
export function board() {
  const { wide: w, tall: h, y } = BOARD, g = new THREE.Group(), wood = '#7c4a2b', parts = [], bar = (a, b, x, yy) => parts.push(...as('wood', box(a, b, 0.05, x, y + yy, 0, wood, {}, 0.014)));
  bar(w + 0.09, 0.055, 0, h / 2 + 0.01); bar(w + 0.09, 0.055, 0, -h / 2 - 0.01); bar(0.055, h, -w / 2 - 0.012, 0); bar(0.055, h, w / 2 + 0.012, 0);
  for (const s of [-1, 1]) {
    parts.push(...as('plain', rod([s * w * 0.4, y + h / 2, 0], [s * w * 0.4, 0, 0], 0.011, '#d9bd8a', 6)), ...as('clay', ball(0.026, s * w * 0.4, y + h / 2 + 0.05, 0, '#d9bd8a', {}, 8, 6)));
    for (let i = 0; i < 5; i += 1) parts.push(...as('plain', { geometry: new THREE.CircleGeometry(i % 2 ? 0.013 : 0.021, 12), matrix: place(s * (w / 2 - 0.055), y - 0.16 + i * 0.08, 0.0165), color: i % 2 ? '#1f7d74' : '#c4502f' }));
  }
  const face = new THREE.Mesh(softBox(w, h, 0.03, 0.006, 1), new THREE.MeshStandardMaterial({ color: '#ffefcf', roughness: 0.85, emissive: '#ffe9c4', emissiveIntensity: 0.16 })); face.position.y = y; face.userData.castShadow = false;
  g.add(made(parts, { casts: false }), face); return g;
}

/** A pale flower with a sprig at each side, painted on the board where no word is yet. As numbers. */
export function posy() {
  const soft = (d, w) => { const c = Math.max(0, Math.min(1, 0.5 - d / w)); return c * c * (3 - 2 * c); }, map = picture(256, (x, y) => {
    const u = x * 3.2, r = Math.hypot(u, y), a = Math.atan2(y, u); let k = 0, c = [0.85, 0.42, 0.3];
    const petal = soft(r - 0.3 - 0.34 * Math.abs(Math.cos(a * 3)) ** 0.7, 0.05); if (petal > k) k = petal * (0.65 + 0.35 * r);
    const heart = soft(r - 0.17, 0.05); if (heart > 0.2) { k = Math.max(k, heart); c = [0.95, 0.7, 0.2]; }
    const v = Math.abs(u), stem = soft(Math.abs(y - 0.12 * Math.sin(v * 2.4)) - 0.018, 0.03) * soft(v - 2.8, 0.1) * soft(0.85 - v, 0.1); let leaf = stem;
    for (let i = 0; i < 5; i += 1) for (const s of [-1, 1]) { const lx = v - 1.15 - i * 0.36, ly = (y - 0.12 * Math.sin((1.15 + i * 0.36) * 2.4)) * s, p = lx * 0.75 + ly * 0.66, q = -lx * 0.66 + ly * 0.75; leaf = Math.max(leaf, soft(Math.hypot((p - 0.17) / 0.17, q / 0.065) - 1, 0.3)); }
    if (leaf > k) { k = leaf; c = [0.2, 0.52, 0.45]; } return [...c, k];
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.35), new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.95 })); m.position.set(0, BOARD.y, 0.018); m.userData.castShadow = false; m.userData.receiveShadow = false; return m;
}

/** The gift: shiny paper, a ribbon both ways and a bow; its foot at the origin. */
export const GIFT = { w: 0.3, h: 0.24 };
export function gift() {
  const { w, h } = GIFT, r = '#ffd23f', parts = [...as('satin', box(w, h * 0.8, w * 0.86, 0, h * 0.4, 0, '#e2335e', {}, 0.012), box(w + 0.022, h * 0.22, w * 0.86 + 0.022, 0, h * 0.89, 0, '#ee4a72', {}, 0.012)), ...as('silk', box(0.05, h * 1.02, w * 0.86 + 0.03, 0, h * 0.505, 0, r, {}, 0.005), box(w + 0.03, h * 1.02, 0.05, 0, h * 0.505, 0, r, {}, 0.005))];
  for (const s of [-1, 1]) parts.push(...as('silk', { geometry: new THREE.TorusGeometry(0.05, 0.016, 6, 16), matrix: place(s * 0.055, h + 0.045, 0, { sy: 0.78, sz: 2.2, rz: s * 0.5 }), color: r, shade: [0.8, 1.08] }));
  parts.push(...as('silk', ball(0.026, 0, h + 0.03, 0, '#f3b81f')));
  return made(parts);
}

/** The cone, its rim at the origin; and the scoop, its middle at the origin. */
export const SCOOP = 0.078;
export function cone() {
  const parts = as('sugar', wheel([[0.062, 0], [0.066, -0.004], [0.062, -0.03], [0.004, -0.2], [0.001, -0.2]], 0, 0, 0, '#dc9a4a', { across: 18, rows: 10 }), wheel([[0.001, -0.012], [0.056, -0.008]], 0, 0, 0, '#b9742e', { across: 16, rows: 1 }));
  for (let i = 0; i < 5; i += 1) parts.push(...as('plain', { geometry: new THREE.TorusGeometry(0.062 * (1 - (i + 0.6) / 6.2) + 0.002, 0.0022, 3, 18), matrix: place(0, -0.02 - i * 0.032, 0, { rx: Math.PI / 2 }), color: '#a9652a' }));
  return made(parts);
}
export function scoop() {
  const parts = as('sugar', ball(SCOOP, 0, 0, 0, '#ff8fb4', { sy: 0.94 }, 24, 14)); for (let i = 0; i < 11; i += 1) { const a = (i / 11) * TAU; parts.push(...as('sugar', ball(0.018 + 0.006 * (i % 3), Math.cos(a) * SCOOP * 0.93, -SCOOP * 0.5, Math.sin(a) * SCOOP * 0.93, '#ff8fb4', {}, 8, 6))); }
  parts.push(...as('plastic', ball(0.019, 0.01, SCOOP * 0.98, 0.01, '#d3202f'))); return made(parts);
}
/** What lies on the floor afterwards: a soft wet round. */
export function splat() {
  const parts = as('satin', { geometry: net(4, 26, (i, j) => { const a = (j / 26) * TAU, r = (i / 4) * (0.14 + 0.03 * Math.sin(a * 5 + 1) + 0.022 * Math.sin(a * 3)); return [Math.sin(a) * r, 0.022 * (1 - (i / 4) ** 3) + 0.001, Math.cos(a) * r]; }), color: '#ff9fbe' }); return made(parts, { casts: false });
}

/** A ball of six coloured sails. */
export function beachball() {
  const parts = []; ['#e8432f', '#fff6e4', '#2f86d8', '#fff6e4', '#ffc12e', '#fff6e4'].forEach((c, i) => parts.push({ geometry: new THREE.SphereGeometry(BALL, 5, 14, (i / 6) * TAU, TAU / 6), color: c, kind: 'plastic', shade: [0.92, 1.04] }));
  for (const s of [-1, 1]) parts.push({ geometry: new THREE.SphereGeometry(BALL * 1.012, 12, 3, 0, TAU, 0, 0.26), matrix: place(0, 0, 0, { rx: s < 0 ? Math.PI : 0 }), color: '#fff6e4', kind: 'plastic' });
  return made(parts);
}

/** Her teddy, sitting; the middle of its body at the origin. */
export function teddy() {
  const c = '#b9793f', p = '#ecc890', parts = as('cloth', ball(0.09, 0, 0, 0, c, { sy: 1.1, sz: 0.9 }), ball(0.06, 0, -0.005, 0.036, p, { sy: 1.15, sz: 0.85 }), ball(0.078, 0, 0.155, 0.012, c, { sy: 0.95 }), ball(0.036, 0, 0.137, 0.07, p, { sy: 0.8, sz: 0.8 }, 12, 8));
  for (const s of [-1, 1]) parts.push(...as('cloth', ball(0.03, s * 0.06, 0.216, 0, c, { sz: 0.6 }, 10, 8), ball(0.018, s * 0.06, 0.215, 0.012, p, { sz: 0.6 }, 8, 6), ball(0.034, s * 0.096, 0.036, 0.03, c, { sy: 1.7, rz: s * 0.75 }, 10, 8), ball(0.04, s * 0.062, -0.082, 0.056, c, { sz: 1.5 }, 12, 8), ball(0.026, s * 0.064, -0.082, 0.112, p, { sz: 0.35 }, 10, 6)), ...as('eye', ball(0.0085, s * 0.03, 0.17, 0.081, '#1c110c', {}, 8, 6)));
  parts.push(...as('eye', ball(0.0115, 0, 0.15, 0.099, '#2a1710', { sy: 0.75 }, 8, 6)), ...as('silk', { geometry: new THREE.TorusGeometry(0.055, 0.0105, 5, 18), matrix: place(0, 0.09, 0.006, { rx: Math.PI / 2 }), color: '#d8392f' }, ball(0.021, -0.025, 0.084, 0.064, '#d8392f', { sy: 0.7 }, 8, 6), ball(0.021, 0.025, 0.084, 0.064, '#d8392f', { sy: 0.7 }, 8, 6)));
  return made(parts);
}

/** The box with a surprise: { box, lid, coil, toy }; the coil is one metre long and is squeezed to what is needed. */
export const CRATE = 0.3;
export function surprise() {
  const s = CRATE, parts = [...as('painted', box(s, s * 0.06, s, 0, s * 0.03, 0, '#2f7fae')), ...as('painted', box(s, s, 0.02, 0, s / 2, s / 2 - 0.01, '#2f8fc4'), box(s, s, 0.02, 0, s / 2, -s / 2 + 0.01, '#2f8fc4'), box(0.02, s, s, s / 2 - 0.01, s / 2, 0, '#2a82b4'), box(0.02, s, s, -s / 2 + 0.01, s / 2, 0, '#2a82b4'))];
  const five = new THREE.Shape(); for (let i = 0; i < 10; i += 1) { const a = (i / 10) * TAU + Math.PI / 2, r = i % 2 ? 0.045 : 0.1; if (i) five.lineTo(Math.cos(a) * r, Math.sin(a) * r); else five.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  parts.push(...as('painted', { geometry: new THREE.ExtrudeGeometry(five, { depth: 0.008, bevelEnabled: false }), matrix: place(0, s / 2, s / 2), color: '#ffd23f' }));
  for (const x of [-1, 1]) for (const y of [0.03, 0.97]) parts.push(...as('brass', ball(0.014, x * (s / 2 - 0.02), y * s, s / 2 + 0.002, '#e8b443', {}, 8, 6)));
  const lid = made(as('painted', box(s + 0.02, 0.022, s + 0.02, 0, 0, (s + 0.02) / 2, '#ff9d2e'))), turns = 7, line = new THREE.CatmullRomCurve3(Array.from({ length: turns * 9 + 1 }, (_, i) => new THREE.Vector3(Math.cos(i * TAU / 9) * 0.05, i / (turns * 9), Math.sin(i * TAU / 9) * 0.05)));
  const coil = made(as('steel', { geometry: new THREE.TubeGeometry(line, turns * 12, 0.009, 5), color: '#d8dde6' }), { casts: false });
  // A rabbit in a frill.
  const w = '#fff8ee', pink = '#ff9fb8', toy = [...as('cloth', ball(0.085, 0, 0.13, 0, w, { sy: 0.95 }), ball(0.06, 0, 0.02, 0, '#ffb52e', { sy: 0.95 }), ball(0.03, 0, 0.108, 0.07, w, { sx: 1.35, sz: 0.7 }, 12, 8))];
  for (const x of [-1, 1]) toy.push(...as('cloth', ball(0.026, x * 0.04, 0.275, -0.005, w, { sy: 2.9, sz: 0.62, rz: -x * 0.14 }, 12, 10), ball(0.0145, x * 0.04, 0.275, 0.008, pink, { sy: 3.4, sz: 0.5, rz: -x * 0.14 }, 10, 8), ball(0.02, x * 0.075, 0.035, 0.03, w, { sy: 1.9, rz: x * 1.0 }, 10, 8), ball(0.017, x * 0.05, 0.107, 0.066, pink, { sz: 0.4 }, 8, 6)), ...as('eye', ball(0.0125, x * 0.033, 0.152, 0.075, '#1c110c', { sy: 1.2 }, 10, 8), ball(0.004, x * 0.033 + 0.004, 0.158, 0.087, '#fff', {}, 6, 4)));
  toy.push(...as('silk', wheel([[0.03, 0.07, 0], [0.085, 0.055, 0.14], [0.09, 0.05, 0.14]], 0, 0, 0, '#e2335e', { across: 48, rows: 3, folds: 9 })), ...as('eye', ball(0.009, 0, 0.122, 0.092, '#e2547a', {}, 8, 6)));
  return { box: made(parts), lid, coil, toy: made(toy) };
}

/** Her bed on the veranda: a charpai with woven bands, a mattress, a pillow; its sheet is a thing of its own. */
export const BED = { long: 1.5, wide: 0.68, top: 0.27 };
export function charpai() {
  const { long: L, wide: W, top: T } = BED, parts = [], leg = [[0.03, T + 0.06], [0.042, T + 0.05], [0.042, T - 0.05], [0.028, T - 0.08], [0.036, T * 0.45], [0.022, T * 0.3], [0.034, 0.03], [0.026, 0]];
  for (const x of [-1, 1]) for (const z of [-1, 1]) parts.push(...as('wood', wheel(leg, x * L / 2, 0, z * W / 2, '#8a4a2a', { across: 12, rows: 14 })));
  for (const z of [-1, 1]) parts.push(...as('wood', rod([-L / 2, T - 0.03, z * W / 2], [L / 2, T - 0.03, z * W / 2], 0.026, '#9a5832', 10))); for (const x of [-1, 1]) parts.push(...as('wood', rod([x * L / 2, T - 0.03, -W / 2], [x * L / 2, T - 0.03, W / 2], 0.026, '#9a5832', 10)));
  for (let i = 0; i < 13; i += 1) parts.push(...as('cloth', box(0.075, 0.008, W, -L / 2 + 0.09 + i * 0.11, T - 0.025, 0, i % 2 ? '#e9d3a6' : '#c9453a', {}, 0.003)));
  parts.push(...as('cloth', box(L - 0.1, 0.07, W - 0.06, 0, T + 0.02, 0, '#f3ead8', {}, 0.03), { geometry: softBox(0.34, 0.1, W - 0.16, 0.05, 3), matrix: place(-L / 2 + 0.23, T + 0.085, 0, { rz: 0.07 }), color: '#8fc4d8', shade: [0.85, 1.05] }));
  return made(parts);
}
/**
 * The blanket over somebody who lies on their side, from the feet (x = 0) to
 * the shoulder (x = -1): it follows feet, knees, hip and shoulder, lies down
 * on the mattress before and behind them, and falls over the edge in folds.
 * Its hem at the shoulder is turned back.
 */
export const SHEET = 0.97;
export function sheet() {
  const L = SHEET, bumps = [[0.08, 0.17], [0.3, 0.17], [0.5, 0.26], [0.66, 0.35], [0.84, 0.41], [0.95, 0.4], [1, 0.37]];
  const high = (u) => { let i = 0; while (i < bumps.length - 2 && bumps[i + 1][0] < u) i += 1; return mix(bumps[i][1], bumps[i + 1][1], smooth((u - bumps[i][0]) / (bumps[i + 1][0] - bumps[i][0]))); };
  // v runs over the bed: from behind her (-0.33) over her to the edge (0.34), and down.
  const at = (u, v, off = 0) => {
    const h = high(u) * smooth(u / 0.07 + 0.25), body = 0.03 + 0.03 * Math.sin(u * 5), wide = mix(0.13, 0.2, smooth((h - 0.15) / 0.2)), z0 = -0.36 + v * 0.86, z = Math.min(z0, 0.382 + 0.018 * (1 + Math.sin(u * 23)) * smooth((z0 - 0.37) / 0.1)), down = Math.max(0, z0 - 0.35);
    const over = Math.exp(-((Math.abs(z - body) / wide) ** 3)), pull = 0.012 * Math.sin((u * 1.4 + z * 0.9) * 21) * smooth((over - 0.02) / 0.2) * (1.1 - over) + 0.007 * Math.sin(u * 34 - z * 30) * (1 - over);
    // The folds only swing outward: the rail of the bed is just behind them (its front is at 0.366).
    const swing = 0.012 * (1 + Math.sin(u * 31 + 1)) * smooth(down / 0.1), falls = smooth(down / 0.06);
    return [-u * L, 0.012 + h * over + pull * 1.6 - down * (0.92 + 0.12 * Math.sin(u * 9)) + off * mix(1, -0.25, falls), z + swing + off * mix(0.4, 1, falls)];
  };
  const main = net(30, 26, (i, j) => at(i / 30, j / 26), { spread: [0.8, 0.97] });
  const hem = net(4, 26, (i, j) => { const k = i / 4, p = at(1 - 0.115 * k, j / 26, 0.012 + 0.012 * Math.sin(Math.PI * k)); return p; }, { spread: [0.8, 0.1] });
  return made([{ geometry: main, color: '#7fb7d6', kind: 'cloth', shade: [0.62, 1.08], print: { of: 'dots', w: 0.115, h: 0.115 } }, { geometry: hem, color: '#fdf3e2', kind: 'cloth', shade: [0.74, 1.04] }]);
}

/** Her shoes, side by side: a round toe, an opening, a strap. */
export function shoes() {
  const red = '#c93328', parts = [];
  for (const s of [-1, 1]) { const x = s * 0.038; parts.push(...as('satin', ball(0.03, x, 0.021, 0.028, red, { sy: 0.72, sz: 1.25 }, 14, 9), ball(0.027, x, 0.022, -0.02, red, { sy: 0.85, sz: 1.15 }, 14, 9), { geometry: new THREE.TorusGeometry(0.023, 0.004, 5, 14, Math.PI), matrix: place(x, 0.028, 0.0), color: red }), ...as('plain', ball(0.021, x, 0.036, -0.02, '#3a1712', { sy: 0.45, sz: 1.2 }, 12, 6), ball(0.031, x, 0.004, 0.004, '#4a2a1c', { sy: 0.16, sz: 1.75 }, 14, 5))); }
  return made(parts, { casts: false });
}

/** Leaves that have blown in: each a bent leaf with a rib. Its place on the floor is `at` [x, y, z, turn]. */
export function fallen(list) {
  const tones = ['#b9853a', '#8f9440', '#a8602e', '#c9a04a', '#7c5a30'];
  return made(list.map(([x, y, z, ry], i) => ({ geometry: net(2, 6, (a, b) => { const k = b / 6, v = a - 1, w = 0.02 * Math.sin(Math.PI * k ** 0.8) ** 0.9; return [v * w, 0.006 + 0.008 * Math.abs(v) + 0.016 * (k - 0.5) ** 2 * 4 * (0.4 + some1(i)), (k - 0.5) * (0.1 + 0.03 * some1(i + 9))]; }), matrix: place(x, y, z, { ry }), color: tones[i % 5], kind: 'plain', shade: [0.75, 1.1] })), { casts: false });
}

/** A tear. Its middle at the origin. */
export const tear = () => made(as('eye', wheel([[0.0005, 0.0215], [0.0035, 0.013], [0.0085, 0.0], [0.009, -0.006], [0.0065, -0.0125], [0.0005, -0.0155]], 0, 0, 0, '#9ad4f6', { across: 12, rows: 10 })), { casts: false });

/** A striped mat (durrie) with a few of her toys on it: a spinning top, rings on a stick. */
export function mat() {
  const parts = as('cloth', { geometry: new THREE.PlaneGeometry(0.86, 0.56, 1, 1), matrix: place(0, 0.006, 0, { rx: -Math.PI / 2 }), color: '#c9403a', print: { of: 'madras', w: 0.3, h: 0.3 } }, box(0.86, 0.008, 0.6, 0, 0.0, 0, '#a93430', {}, 0.004));
  ['#e8453a', '#ff9d2e', '#ffd23f', '#43b05c', '#3f8ae0'].forEach((c, i) => parts.push(...as('plastic', { geometry: new THREE.TorusGeometry(0.062 - i * 0.008, 0.019, 6, 15), matrix: place(-0.22, 0.03 + i * 0.034, 0.02, { rx: Math.PI / 2 }), color: c })));
  parts.push(...as('painted', ball(0.022, -0.22, 0.21, 0.02, '#e8453a'), wheel([[0.006, 0.13], [0.007, 0.09], [0.06, 0.07], [0.066, 0.055], [0.03, 0.018], [0.004, 0]], 0.14, 0.02, 0.1, '#2f86d8', { across: 20, rows: 12 }, { rz: 0.5 })));
  // Its two ends are knotted into a fringe.
  for (const s of [-1, 1]) for (let i = 0; i < 17; i += 1) parts.push({ geometry: new THREE.ConeGeometry(0.0075, 0.045, 4, 1, true), matrix: place(s * 0.45, 0.004, -0.28 + i * 0.035, { rz: s * Math.PI / 2, rx: 0 }), color: i % 2 ? '#fff0d2' : '#e9c98a', kind: 'cloth' });
  const m = made(parts, { casts: false }); return m;
}
