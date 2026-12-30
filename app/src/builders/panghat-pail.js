/**
 * The things of "Jack and Jill": the old tin pail with its wire handle and wooden
 * grip, and the water in it; the crown of leaves and meadow flowers; and water
 * that flies: drops, sparks, a torn sheet, rings.
 *
 * THE PAIL hangs from its grip (the origin), so it can lie in a hand or on the
 * hook of the rope; it swings about that place, and its water stays level.
 * WATER THAT FLIES is a sum of the seconds since it was let go: each drop goes
 * its own way and falls as things fall.
 */
import { as, finished, picture, softDot, sprites, turned } from './finish-kit.js';
import { net } from './jadu-face.js';
import { ringlet } from './sawan-rain.js';
import { place, rod } from './terrain.js';
import { watered } from './panghat-land.js';
import { glint } from './panghat-place.js';
import { TAU, V, clamp01, mix, quiet, smooth, some } from './panghat-stuff.js';

/** The pail: how wide above and below, how high, how far its rim is under the grip. */
export const PAIL = { r: 0.146, foot: 0.112, high: 0.228, bail: 0.13 };
/** How far under the grip its foot is. */
export const HANGS = PAIL.bail + PAIL.high;

export class Pail {
  constructor(set, mirror) {
    const { r, foot, high, bail } = PAIL, tin = '#cfc9bd', dark = '#8d857a', y1 = -bail, y0 = -bail - high, line = [[0, y0 + 0.012], [foot - 0.012, y0 + 0.012], [foot - 0.006, y0 + 0.02], [mix(foot, r, 0.5) - 0.005, mix(y0, y1, 0.5)], [r - 0.006, y1 - 0.004], [r - 0.003, y1 + 0.005], [r + 0.006, y1 + 0.006], [r + 0.009, y1 - 0.002], [r + 0.004, y1 - 0.01], [r - 0.001, y1 - 0.014], [mix(foot, r, 0.72) + 0.001, mix(y0, y1, 0.72)], [mix(foot, r, 0.69) + 0.006, mix(y0, y1, 0.69)], [mix(foot, r, 0.65) + 0.001, mix(y0, y1, 0.65)], [mix(foot, r, 0.3), mix(y0, y1, 0.3)], [mix(foot, r, 0.27) + 0.006, mix(y0, y1, 0.27)], [mix(foot, r, 0.23), mix(y0, y1, 0.23)], [foot, y0 + 0.012], [foot + 0.005, y0 + 0.008], [foot + 0.003, y0], [foot - 0.012, y0]];
    const shell = turned(line, { across: 24, rows: 25 }), wire = net(16, 4, (i, j) => { const a = Math.PI * (i / 16), w = (j / 4) * TAU, R = r + 0.004, x = Math.cos(a), y = Math.sin(a) ** 0.8, c = Math.cos(w) * 0.0052, s = Math.sin(w) * 0.0052; return [x * (R + c), y1 + 0.012 + y * (bail - 0.012 + c), s]; }, { ring: true, spread: [0.03, 0.5] });
    const ear = (s) => [{ geometry: new THREE.CylinderGeometry(0.02, 0.02, 0.006, 10), matrix: place(s * (r + 0.004), y1 + 0.008, 0, { rz: Math.PI / 2 }), color: dark }, { geometry: new THREE.SphereGeometry(0.0095, 8, 6), matrix: place(s * (r + 0.009), y1 + 0.012, 0), color: dark }];
    const parts = [...as('steel', { geometry: shell, color: tin, shade: [0.72, 1.06] }, { geometry: wire, color: dark }, ...ear(1), ...ear(-1), rod([foot + 0.003, y0 + 0.01, -0.012], [r + 0.001, y1 - 0.008, -0.016], 0.003, dark, 4)), ...as('wood', { geometry: turned([[0.0005, 0.056], [0.011, 0.054], [0.0145, 0.03], [0.0155, 0], [0.0145, -0.03], [0.011, -0.054], [0.0005, -0.056]], { across: 10, rows: 8 }), matrix: place(0, 0, 0, { rz: Math.PI / 2 }), color: '#9a6a3c' })];
    const mesh = this.mesh = finished(parts, { casts: true, takes: true }); // Dents where it met stones, rust where water stood, and light where hands polish it.
    const p = mesh.geometry.getAttribute('position'), c = mesh.geometry.getAttribute('color'); for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = Math.hypot(x, z), a = Math.atan2(x, z), k = clamp01((y - y0) / high); if (q < foot * 0.8 || y > y1 + 0.004) continue; let dent = 0; for (const [da, dk, wide, deep] of [[0.35, 0.45, 0.5, 0.011], [-0.75, 0.78, 0.34, 0.007], [2.2, 0.3, 0.5, 0.01], [-2.3, 0.6, 0.45, 0.009], [1.25, 0.85, 0.3, 0.006]]) { const d = Math.hypot(Math.atan2(Math.sin(a - da), Math.cos(a - da)) / wide, (k - dk) / (wide * 0.62)); dent += deep * (1 - smooth(d)); } p.setXYZ(i, x * (1 - dent / q), y, z * (1 - dent / q)); const rust = clamp01(0.55 * smooth((0.26 - k) / 0.26) + 0.6 * smooth((some(Math.round(a * 5), Math.round(k * 7)) - 0.72) / 0.2) * (1 - k)); c.setXYZ(i, mix(c.getX(i), 0.3, rust), mix(c.getY(i), 0.16, rust), mix(c.getZ(i), 0.08, rust)); }
    mesh.geometry.computeVertexNormals();
    const at = [0, 0, 0], uv = [0, 0], deep = [0.3], index = [], N = 28; for (let j = 1; j <= 2; j += 1) for (let i = 0; i <= N; i += 1) { const a = (i / N) * TAU, q = j / 2; at.push(Math.sin(a) * q, 0, Math.cos(a) * q); uv.push(Math.sin(a) * q * 0.12, Math.cos(a) * q * 0.12); deep.push(0.3); } for (let i = 0; i < N; i += 1) { index.push(0, 1 + i, 2 + i, 1 + i, N + 2 + i, 2 + i, N + 2 + i, N + 3 + i, 2 + i); }
    const g = new THREE.BufferGeometry(); for (const [k, l, n] of [['position', at, 3], ['uv', uv, 2], ['deep', deep, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, n)); g.setIndex(index); this.pool = quiet(new THREE.Mesh(g, watered(mirror, { ripple: 0.05, tile: 0.3, flow: [0.03, 0.05], murk: [0.05, 0.07, 0.07], thick: 9, spark: 2, cool: true }))); this.pool.frustumCulled = false; this.pool.renderOrder = 1; this.pool.material.side = THREE.DoubleSide;
    this.group = new THREE.Group(); this.group.add(mesh); set.add(this.group, this.pool); this.q = new THREE.Quaternion(); this.v = V(0, 0, 0);
  }
  /** `at`: where the grip is; `yaw` which way it lies; `swing` and `roll` how far it has swung (about the grip, and along it); `full` 0 to 1. */
  show({ at, yaw = 0, swing = 0, roll = 0, full = 0 }) {
    const { group, pool } = this; group.position.set(...at); group.rotation.set(swing, yaw, roll, 'YXZ'); group.updateMatrixWorld(true); pool.visible = full > 0.02; if (!pool.visible) return;
    const up = mix(0.03, PAIL.high - 0.016, full), r = mix(PAIL.foot, PAIL.r, up / PAIL.high) - 0.007; this.v.set(0, -HANGS + up, 0).applyQuaternion(this.q.setFromEuler(group.rotation)); pool.position.set(at[0] + this.v.x, at[1] + this.v.y, at[2] + this.v.z); pool.scale.set(r, 1, r); pool.rotation.set(swing * 0.42, yaw, roll * 0.42, 'YXZ');
  }
  /** The middle of its mouth. */
  mouth(out) { return out.set(0, -PAIL.bail, 0).applyQuaternion(this.q.setFromEuler(this.group.rotation)).add(this.group.position); }
}

/** The crown: a ring of leaves laid over each other, with daisies and buttercups between; two halves that can part. */
export function crown() {
  const halves = [-1, 1].map((side) => {
    const parts = [], greens = ['#4f8a2c', '#6aa336', '#3d7426', '#83b545'], R = 1; for (let i = 0; i < 15; i += 1) { const a = side * (0.05 + ((i + 0.5) / 15) * (Math.PI - 0.1)), up = (i % 3) - 1, x = Math.sin(a) * R, z = Math.cos(a) * R, long = 0.44 + 0.12 * some(i, side + 3), wide = 0.17 + 0.05 * some(i, side + 5), lean = 0.5 * up + 0.3 * (some(i, side + 7) - 0.5), out = 0.32 + 0.3 * some(i, side + 9);
      parts.push({ geometry: net(4, 2, (p, q) => { const k = p / 4, v = q - 1, w = wide * Math.sin(Math.PI * Math.min(1, 0.12 + k * 0.9)) ** 0.8, c = side * (a * side), t = k * long - long * 0.35, o = 0.02 + out * 0.16 * k + 0.035 * Math.abs(v) - 0.05 * k * k, yy = v * w * 0.5 + Math.sin(lean) * t, r = R + o; const b = c + (Math.cos(lean) * t * side) / R; return [Math.sin(b) * r, yy, Math.cos(b) * r]; }, { spread: [0.1, 0.2] }), color: greens[(i * 7 + (side > 0 ? 1 : 0)) % 4], shade: [0.72, 1.18], kind: 'satin' }); void x; void z; }
    // The flowers: five of them on each half, the largest at the front.
    [[0.17, 0.31, 0], [0.66, 0.28, 1], [1.2, 0.33, 2], [1.85, 0.3, 0], [2.6, 0.3, 1]].forEach(([b, size, kind], n) => { const a = side * b, petals = kind === 1 ? 6 : 9, color = ['#fff8ee', '#ffc928', '#f58ca8'][(kind + (side > 0 ? 0 : 1)) % 3], tip = new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(0, 0.09 + 0.05 * (n % 2), R + 0.1)).multiply(new THREE.Matrix4().makeRotationX(n ? -0.55 : -0.3)); for (let i = 0; i < petals; i += 1) { const q = (i / petals) * TAU + n; parts.push({ geometry: net(2, 2, (p, w) => { const k = p / 2, v = w - 1, r = size * (0.16 + 0.84 * k), h = size * 0.27 * Math.sin(Math.PI * Math.min(0.96, 0.14 + 0.8 * k)) ** 0.7 * v, up = 0.05 * k * k - 0.045 * k ** 4 + 0.02 * Math.abs(v); return [Math.cos(q) * r - Math.sin(q) * h, Math.sin(q) * r + Math.cos(q) * h, up]; }, { spread: [0.06, 0.05] }), matrix: tip, color, shade: [0.8, 1.05], kind: 'satin' }); } parts.push({ geometry: new THREE.SphereGeometry(size * 0.24, 7, 4), matrix: tip.clone().multiply(new THREE.Matrix4().makeScale(1, 1, 0.6)).multiply(new THREE.Matrix4().makeTranslation(0, 0, size * 0.12)), color: kind === 1 && side > 0 ? '#c97a12' : '#f2a71b', kind: 'sugar' }); });
    // The stem they are bound to.
    parts.push({ geometry: net(16, 5, (i, j) => { const a = side * (i / 16) * Math.PI, w = (j / 5) * TAU; return [Math.sin(a) * (R + 0.045 * Math.cos(w)), 0.045 * Math.sin(w), Math.cos(a) * (R + 0.045 * Math.cos(w))]; }, { ring: true, spread: [0.05, 0.5] }), color: '#5f7d33', kind: 'wood' });
    const m = finished(parts, { casts: false, takes: true }); m.material.side = THREE.DoubleSide; return m;
  }); const g = new THREE.Group(); g.add(...halves); return { group: g, halves };
}

/** A sheet of water torn by the air: threads and beads. As numbers. */
const torn = () => picture(128, (x, y) => { const h = (y + 1) / 2, top = 0.55 + 0.15 * Math.sin(x * 5.1 + 1) + 0.09 * Math.sin(x * 9.4 + 0.4) + 0.04 * Math.sin(x * 17 + 2), below = 1 - smooth((h - top + 0.03) / 0.1), side = 1 - smooth((Math.abs(x) - 0.3) / 0.62), threads = (0.5 + 0.5 * Math.sin(x * 19 + 2.8 * Math.sin(x * 4 + h * 5))) ** 2; let bead = 0; for (const [bx, by, br] of [[-0.42, 0.86, 0.05], [-0.1, 0.8, 0.04], [0.16, 0.92, 0.045], [0.4, 0.78, 0.05]]) bead = Math.max(bead, 1 - smooth((Math.hypot(x - bx, (h - by) * 1.3) - br * 0.6) / (br * 0.7))); return [1, 1, 1, clamp01(((0.16 + 0.2 * threads + 0.42 * Math.exp(-(((h - top + 0.08) / 0.1) ** 2))) * below * smooth(h / 0.2) + 0.7 * bead) * side)]; });

export class Spray {
  constructor(set) {
    // A drop in the sun is a bright bead, brightest above; flying fast it is a streak.
    this.drops = sprites(900, picture(48, (x, y) => { const r = Math.hypot(x, y), sun = Math.exp(-(x * x * 9 + (y - 0.3) ** 2 * 7)); return [1, 1, 1, clamp01((0.6 + 0.6 * sun) * (1 - smooth((r - 0.55) / 0.42)))]; }), { order: 6 });
    this.sparks = sprites(160, glint(), { order: 7, glow: 1 }); this.sheets = sprites(40, torn(), { order: 5 }); this.rings = sprites(16, ringlet(), { flat: true, order: 4 }); this.wet = sprites(26, softDot(), { flat: true, order: 3 }); this.all = [this.drops, this.sparks, this.sheets, this.rings, this.wet]; set.add(...this.all.map((s) => s.mesh));
  }
  begin() { for (const s of this.all) s.begin(); }
  end() { for (const s of this.all) s.end(); }
  /**
   * Water thrown up from a place, `s` seconds ago: `many` drops, as fast out and up as `out` and `up` say; `drift` a common way [x, y, z]; they are gone at height `floor`.
   */
  burst(s, [x, y, z], { many = 80, out = 1, up = 2.6, floor = -9, own = 1, drift = [0, 0, 0], round = 0.1, size = 1, slow = 1, sheet = 0.3, cords = Math.max(5, Math.round(many / 9)) } = {}) {
    const t0 = s * slow; if (s < 0 || t0 > 1.5) return; for (let i = 0; i < many; i += 1) {
      // Water does not break at once: it flies in strings of beads, each string one way, the first bead fastest.
      const e = own * 53 + i, line = own * 53 + 1000 + (i % cords), at = Math.floor(i / cords) / Math.max(1, many / cords), loose = i % 4 === 0 ? 1 : 0, a = (loose ? some(e, 41) : some(line, 41) + 0.012 * (some(e, 47) - 0.5)) * TAU, t = t0 - (loose ? 0.09 * some(e, 42) : 0.1 * at); if (t <= 0) continue; const pace = loose ? 1 : 1 - 0.34 * at, o = pace * out * mix(0.12, 1, (loose ? some(e, 43) : some(line, 43)) ** 0.8), u = pace * up * mix(0.3, 1, (loose ? some(e, 44) : some(line, 44)) ** 0.9), py = y + (u + drift[1]) * t - 4.9 * t * t; if (py < floor) continue; const vx = Math.cos(a) * o + drift[0], vz = Math.sin(a) * o + drift[2], vy = u + drift[1] - 9.8 * t, big = mix(0.0048, 0.019, some(e, 45) ** 2.4) * size, speed = Math.hypot(vx, vy);
      const px = x + Math.cos(a) * round + vx * t, pz = z + Math.sin(a) * round + vz * t; this.drops.add(px, py, pz, big, big * (1.15 + 0.85 * speed), i % 4 ? (i % 2 ? '#ffffff' : '#d5e8f8') : '#fff8ea', 0.95, Math.atan2(vy, vx) - Math.PI / 2); if (i % 4 === 0) { const near = Math.max(smooth((Math.abs(px - x) - 0.36) / 0.2), smooth((pz - z - 0.12) / 0.2)), f = Math.max(0, Math.sin(t * 15 + some(e, 46) * TAU)) ** 3 * smooth((t - 0.08) / 0.2) * (1 - near), wide = 0.16 * Math.min(size, 1.25) * (0.5 + 0.7 * some(e, 48)); /* no great flash before a face */ if (f > 0.06) this.sparks.add(px, py, pz + 0.02, wide, wide, '#fff2cc', f, 0.2 * i); }
    }
    const k = t0 / 0.4; if (sheet > 0 && k < 1) { const high = Math.sin(Math.PI * (0.1 + 0.88 * k)) * sheet; for (let i = 0; i < 9; i += 1) { const a = (i / 9) * TAU + own, r = round * 0.8 + 0.3 * sheet * k * 2; this.sheets.add(x + Math.cos(a) * r, y + high * 0.42, z + Math.sin(a) * r, (0.34 + 0.4 * k) * sheet * 1.5, high * (0.8 + 0.4 * some(i, own)), i % 2 ? '#dcebf8' : '#f6fbff', 0.66 * (1 - k ** 2.2), 0.2 * Math.cos(a)); } }
  }
  /** Water that runs off a thing in threads of drops: `rate` how much, from round its foot. */
  runs(clock, [x, y, z], round, rate, floor, own = 3) {
    if (rate <= 0.01) return; for (let i = 0; i < 34; i += 1) { const q = clock * (1.5 + 0.5 * some(i, own)) + some(i, own + 1) * 7, n = Math.floor(q); if (some(i + n * 13, own + 2) > rate) continue; const t = ((q - n) / (1.5 + 0.5 * some(i, own))), a = (Math.floor(some(i, own + 3) * 9) / 9) * TAU + 0.3 * some(n, i), py = y - 4.9 * t * t; if (py < floor) continue; const big = 0.006 + 0.008 * some(i + n, own + 4); this.drops.add(x + Math.cos(a) * round, py, z + Math.sin(a) * round, big, big * (1.2 + 3.2 * t), '#f6fbff', 0.95); }
  }
  /** Points of light that wake and go on something wet. */
  glints(clock, places, much = 1, size = 0.09) { places.forEach(([x, y, z], i) => { const f = Math.max(0, Math.sin(clock * (1.1 + 0.9 * some(i, 31)) + some(i, 32) * TAU)) ** 9 * much; if (f > 0.04) this.sparks.add(x, y, z, size * (0.6 + 0.6 * f), size * (0.6 + 0.6 * f), '#fff6dc', f, 0.4 * Math.sin(clock + i)); }); }
  remove() { for (const s of this.all) { s.mesh.removeFromParent(); s.dispose(); } }
}
