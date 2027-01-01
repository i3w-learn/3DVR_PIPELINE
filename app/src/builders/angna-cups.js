/**
 * What comes after the small painted cup has been given to Munna: how it flies out of
 * his hand and breaks in five clean pieces; how the pieces rise as light; the three new
 * cups on a cloud no larger than a cushion; milk with thick cream, and the white
 * moustaches it leaves; the quilt at night; and the six stars in the neem.
 *
 *   breaks(step), newCups(step, t), REST …   when and where: the players ask here too
 *   class Cups                               the things themselves
 *
 * Everything is a sum of the second of the step. A thing is there only while it is needed.
 */
import { hops, on, sparks } from './angna-touch.js';
import { finished, glowStar, softDot, sprites, turned } from './finish-kit.js';
import { net, skinAt } from './jadu-face.js';
import { place } from './terrain.js';
import { Puffs } from './angna-cloud.js';
import { COT, onCot } from './angna-things.js';
import { G, TAU, after, clamp01, during, mix, quiet, smooth, some } from './angna-stuff.js';

const V3 = THREE.Vector3;
/** The cup's own measure: its rim is 5.6 cm from the middle, it stands 10.6 cm high. `HELD`: as Munna holds it; `GREAT`: as it flies towards the child, and its pieces. */
const CR = 0.056, HIGH = 0.106, HELD = 1.12, GREAT = 3.4;
/** Where it breaks: on the swept ground close before the child, beside Munna, so that both are in one picture. */
export const LAND = [0.36, G, -1.88];
/** The three new ones: blue, yellow, green. How large on the cloud, how large in a hand. */
const DYES = [['#2577ad', '#fff1d6'], ['#e2a11e', '#a3271f'], ['#3c8a4c', '#fff1d6']], ON_CLOUD = 2.0, IN_HAND = 1.5;
/** Where the small cloud stands still, and how far one cup is from the next. */
const NEAR = [0.17, 0.72, -1.72], APART = 0.27;
/** In the last dance it stays over the heads of the two. */
export const LOW = [0.26, 1.5, -2.45];
/** While he is cheered up the cloud waits on the other side, by the stove, so that nothing is before the two. */
export const ASIDE = [1.13, 0.8, -1.78];

/** Step 6: he throws his hands up, it slips; it breaks on the last hard sound of the word. */
export const breaks = (step) => { const w = step.lines[0].words[2][0]; return { slip: w - 0.22, crack: w + (2.5 * step.bar) / 3 }; };
/** The way of the cup between two seconds, slower in the middle: { at, turn, size }. */
export function falls(t, from, slip, crack) {
  const k = clamp01((t - slip) / (crack - slip)), e = k + 0.09 * Math.sin(TAU * k), top = Math.max(from[1] + 0.46, 1.41), y0 = from[1], up = 0.4, y = e < up ? mix(y0, top, 1 - (1 - e / up) ** 2) : mix(top, LAND[1] + 0.02, ((e - up) / (1 - up)) ** 2);
  return { at: [mix(from[0], LAND[0], e) - 0.035 * Math.sin(Math.PI * e), y, mix(from[2], LAND[2], e ** 1.4) + 0.32 * Math.sin(Math.PI * e)], turn: 7.4 * e, size: mix(HELD, GREAT, smooth(e * 1.15)) }; // it grows late: in the air it stays between the two faces
}
/** The small cloud with the new cups at second `t` of a step: where and how large. It comes from second `from` to second `to`, down on the left of his face and only under it to its place; to the place beside him it goes on his other side. */
export function sinks(t, from, to, clock, REST = NEAR) { const k = clamp01((t - from) / (to - from)), e = 1 - (1 - k) ** 2.2, w = 0.32 * Math.sin(e * 7.5) * (1 - e); return { at: [mix(REST[0] > 0.9 ? 1.75 : -0.08, REST[0], smooth(e ** 2.4)) + w * (REST[0] > 0.9 ? 0 : 0.5), mix(3.5, REST[1], e) + 0.014 * Math.sin(clock * 1.3), mix(-4.2, REST[2], e)], size: mix(0.35, 1, smooth(e * 1.3)) * smooth(k * 8), k }; }
export const rests = (clock, REST = NEAR) => ({ at: [REST[0], REST[1] + 0.014 * Math.sin(clock * 1.3), REST[2]], size: 1, k: 1 });
/** Where cup `i` stands on that cloud, `hop` over it; as a matrix. */
export function onCloud({ at: [x, y, z], size }, i, { hop = 0, lean = 0, turn = 0 } = {}) { const s = ON_CLOUD * size; return place(x + (i - 1) * APART * size, y + (0.052 + hop) * size, z + (i === 1 ? 0.05 : 0) * size, { rz: lean, ry: turn, sx: s, sy: s, sz: s }); }
/** A cup in a hand: its middle at `at`, tipped by `tilt` to who drinks; `k`: how far it has come there from the matrix `from`. */
export function inHand([x, y, z], tilt = 0, { from = null, k = 1, roll = 0, big = IN_HAND } = {}) {
  const m = place(x, y - HIGH * 0.5 * big, z, { rx: -tilt, rz: roll, sx: big, sy: big, sz: big }); if (!from || k >= 1) return m; const a = new V3(), b = new V3(), q = new THREE.Quaternion(), r = new THREE.Quaternion(), s = new V3(), u = new V3(); from.decompose(a, q, s); m.decompose(b, r, u); const e = smooth(k); a.lerp(b, e); a.y += 0.1 * Math.sin(Math.PI * e); return new THREE.Matrix4().compose(a, q.slerp(r, e), s.lerp(u, e));
}

const RADIUS = [[0, 0.74], [0.008, 0.8], [0.06, 0.965], [0.1, 1.04], [0.106, 1.0]];
const wide = (y) => { let i = 0; while (i < RADIUS.length - 2 && y > RADIUS[i + 1][0]) i += 1; const [a, b] = [RADIUS[i], RADIUS[i + 1]]; return CR * mix(a[1], b[1], clamp01((y - a[0]) / (b[0] - a[0]))); };
/** One of the five: four of the wall, with edges that would fit together again, and the foot. */
function shard(n) {
  const jag = (e, y) => { const v = (y / HIGH) * 3 + e * 0.37, f = v - Math.floor(v); return (e / 4) * TAU + 0.3 * (some(e, 41) - 0.5) + 0.26 * (Math.abs(f - 0.5) * 2 - 0.5) * (e % 2 ? 1 : -1); }, low = (a) => 0.03 + 0.011 * Math.sin(a * 4 + 0.8), foot = n === 4, T = 0.0062;
  const at = (a, y, inner) => { const r = wide(y) - (inner ? T : 0); return [Math.sin(a) * r, y, Math.cos(a) * r]; }, parts = [];
  if (foot) { parts.push({ geometry: net(9, 20, (i, j) => { const a = (j / 20) * TAU, v = i / 9; return v < 0.45 ? at(a, mix(0, low(a), v / 0.45), false) : v < 0.8 ? at(a, mix(low(a), 0.008, (v - 0.45) / 0.35), true) : [Math.sin(a) * CR * 0.7 * (1 - (v - 0.8) / 0.2), 0.008, Math.cos(a) * CR * 0.7 * (1 - (v - 0.8) / 0.2)]; }, { ring: true, spread: [0.3, 0.1] }), color: '#c8562c', kind: 'clay', shade: [0.85, 1.1] }); }
  else {
    const rows = 11, cols = 8, line = (y, v) => mix(jag(n, y), jag(n + 1, y) + (n === 3 ? 0 : 0), v); parts.push({ geometry: net(rows, cols, (i, j) => { const v = j / cols, end = j === 0 || j === cols, u = i / rows, a0 = line(0.06, v), y = u < 0.5 ? mix(low(a0), HIGH, u * 2) : mix(HIGH, low(a0), (u - 0.5) * 2); return at(line(y, v), y, u > 0.5 && !end); }, { spread: [0.1, 0.2] }), color: '#c8562c', kind: 'clay', shade: [0.85, 1.12] });
    const band = (y0, y1) => ({ geometry: net(1, cols, (i, j) => { const y = mix(y1, y0, i), [x, , z] = at(line(y, j / cols), y, false), k = 1.022; return [x * k, y, z * k]; }, { spread: [0.1, 0.01] }), color: '#fff1d6', kind: 'painted' }); parts.push(band(0.088, 0.1));
    for (const v of [0.3, 0.7]) { const a = line(0.06, v); parts.push({ geometry: new THREE.SphereGeometry(1, 8, 6), matrix: place(Math.sin(a) * CR * 0.955, 0.06, Math.cos(a) * CR * 0.955, { ry: a, sx: 0.0125, sy: 0.019, sz: 0.004 }), color: v < 0.5 ? '#2b7fb0' : '#ffd24a', kind: 'painted' }); }
  }
  // It turns about its own middle.
  const a = foot ? 0 : (jag(n, 0.06) + jag(n + 1, 0.06)) / 2, mid = foot ? [0, 0.012, 0] : [Math.sin(a) * CR * 0.85, 0.068, Math.cos(a) * CR * 0.85]; for (const p of parts) { if (p.matrix) p.matrix.premultiply(new THREE.Matrix4().makeTranslation(...mid.map((v) => -v))); else p.matrix = new THREE.Matrix4().makeTranslation(...mid.map((v) => -v)); } const m = finished(parts, { casts: false, takes: false }); m.visible = false; m.frustumCulled = false; return { m, a, mid };
}
/** Where each of the five comes to lie, round the place where it broke, and how: [way, how far, tip, roll]. */
const LIES = [[0.62, 0.34, -0.95, 0.35], [1.75, 0.37, -1.0, -0.4], [4.0, 0.3, -0.85, 0.3], [5.2, 0.36, -0.95, 0.5], [0, 0.02, 0.3, 0.15]];
/** The soft shadow under each of them, `t` seconds after the break: [x, y, z, wide, deep, how dark]. */
export const under = (t) => LIES.map(([way, far], n) => [LAND[0] + Math.sin(way) * far * 1.1, G, LAND[2] + Math.cos(way) * far * 0.62 + 0.02, n === 4 ? 0.46 : 0.36, n === 4 ? 0.3 : 0.2, 0.8 * after(t, 0.75, 0.4)]);

/** A white moustache of cream: thick, uneven, a drop at one end. `at(x)`: the place on the lip. */
function cream(at, w, h) { const parts = [], n = 8; for (let i = 0; i < n; i += 1) { const u = (i / (n - 1)) * 2 - 1, [x, y, z, turn] = at(u * w), r = h * (0.85 + 0.35 * some(i, 51)) * (1 - 0.35 * Math.abs(u) ** 3); parts.push({ geometry: new THREE.SphereGeometry(1, 7, 4), matrix: place(x, y - h * 0.1 * some(i, 52), z, { ry: turn, sx: r * 1.35, sy: r, sz: r * 0.55 }), color: '#fffdf6', kind: 'satin', shade: [0.94, 1.04] }); } const m = finished(parts, { casts: false, takes: false }); m.visible = false; m.frustumCulled = false; return m; }

/** The six stars: a bow of them in the crown of the neem, each a little nearer or farther. In the set. */
export const STARS = [[1.12, 2.86, -3.3], [1.56, 3.42, -3.5], [2.16, 3.72, -3.5], [2.82, 3.74, -3.6], [3.36, 3.38, -3.5], [3.72, 2.8, -3.4]];

export class Cups {
  constructor(set, { kids, mama, kitten, quilt }) {
    this.set = set; this.quilt = quilt; const put = (m) => { set.add(m); return m; };
    this.puffs = new Puffs(30, { order: 6 }); this.light = sprites(200, softDot(), { order: 8, glow: 1 }); this.stars = sprites(60, glowStar(), { order: 3, glow: 1 }); set.add(this.puffs.mesh, this.light.mesh, this.stars.mesh);
    this.shards = [0, 1, 2, 3, 4].map((n) => { const s = shard(n); put(s.m); return s; });
    // Light cups: a bowl, a painted rim, a row of dots.
    this.cups = DYES.map(([body, trim]) => { const m = finished([{ geometry: turned([[0.0005, 0.02], [CR * 0.66, 0.022], [CR * 0.95, 0.1], [CR * 1.04, 0.104], [CR * 0.97, 0.06], [CR * 0.76, 0.004], [0.0005, 0]], { across: 16, rows: 8 }), color: body, kind: 'painted', shade: [0.84, 1.1] }, { geometry: turned([[CR * 1.0, 0.101], [CR * 1.075, 0.097], [CR * 1.05, 0.086]], { across: 16, rows: 2 }), color: trim, kind: 'painted' }, ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU; return { geometry: new THREE.OctahedronGeometry(1, 0), matrix: place(Math.sin(a) * CR * 0.955, 0.054, Math.cos(a) * CR * 0.955, { ry: a, sx: 0.011, sy: 0.015, sz: 0.004 }), color: trim, kind: 'painted' }; })], { casts: false, takes: false }); m.visible = false; m.frustumCulled = false; return put(m); });
    // Milk, and on it a thick skin of cream with a soft hill in the middle.
    this.milk = quiet(new THREE.InstancedMesh(turned([[0.0005, 0.02], [CR * 0.3, 0.016], [CR * 0.55, 0.006], [CR * 0.8, 0.008], [CR * 0.95, 0.0]], { across: 16, rows: 7, folds: 5 }), new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.42, emissive: '#6d6a72', emissiveIntensity: 0.35 }), 3)); this.milk.material.userData.leafFinished = true; put(this.milk);
    // The moustaches.
    this.white = kids.map((who) => { const f = who.face.f, R = who.R, m = cream((x) => { const y = f.mouthY + 0.088 + 0.02 * Math.cos(x * 9); return [x * R, y * R, (skinAt(f, x, y) + 0.018) * R, x * 1.1]; }, 0.17, R * 0.06); who.skull.add(m); return m; });
    { const m = cream((x) => [x, -0.108 - 0.004 * Math.cos(x * 40), 0.279 - 1.4 * x * x, x * 2.6], 0.062, 0.0145); mama.ball.add(m); this.white.push(m); } { const m = cream((x) => [x, -0.016, 0.0665 - 2.2 * x * x, x * 8], 0.021, 0.0072); kitten.head.add(m); this.white.push(m); }
    this.cover = this.blanket(); put(this.cover);
  }
  /** The quilt of the night: over both laps and up to the chest, a hollow between the two. `rise` moves it up from the knees. */
  blanket() { const rows = 20, cols = 40, uv = [], index = []; for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1) uv.push((j / cols) * 1.0, 1 - i / rows); for (let i = 0; i < rows; i += 1) for (let j = 0; j < cols; j += 1) { const a = i * (cols + 1) + j, b = a + cols + 1; index.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((rows + 1) * (cols + 1) * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.userData = { rows, cols, was: -1 }; const m = new THREE.MeshStandardMaterial({ map: this.quilt.material.map, roughness: 0.92, side: THREE.DoubleSide, envMapIntensity: 0.4, color: '#a4b4ff' }); m.userData.leafFinished = true; const mesh = quiet(new THREE.Mesh(g, m), true); mesh.visible = false; return mesh; }
  /** `where`: along the cot, where the two sit; `tall`: how high their chests are over the cot's cloth. */
  tuck(k, clock, where = [0.14, -0.3], tall = [0.35, 0.43]) {
    this.cover.visible = k > 0.01; if (!this.cover.visible) return; const g = this.cover.geometry, p = g.getAttribute('position'), { rows, cols } = g.userData, e = smooth(k), D = COT.deep, bump = (x, w, wide0) => 1 - smooth((Math.abs(x - where[w]) - wide0) / 0.15), breath = 0.004 * Math.sin(clock * 1.5);
    for (let j = 0; j <= cols; j += 1) {
      const x = mix(-0.8, 0.62, j / cols), a = bump(x, 0, 0.12), b = bump(x, 1, 0.17), L = 0.065 * b, body = Math.max(a, b), chest = Math.max(0.16 + (tall[0] - 0.16) * a, 0.16 + (tall[1] - 0.16) * b) + breath * body, lap = 0.115 + 0.085 * body, line = [[mix(0.16, D + 0.056, body), chest], [mix(0.2, D + 0.085, body), mix(chest, lap, 0.45)], [mix(0.28, D + 0.12, body) + L * 0.6, lap + 0.03 + L * 0.7], [D + 0.05 + 0.13 * body + L, lap + 0.01 + L * 0.7], [D + 0.075 + 0.155 * body + L, lap - 0.04 + L * 0.5], [D + 0.085 + 0.16 * body + L, -0.08], [D + 0.09 + 0.15 * body + L, -0.27]];
      for (let i = 0; i <= rows; i += 1) { const u = mix(mix(0.62, 0, e), 1, i / rows) * (line.length - 1), n = Math.min(line.length - 2, Math.floor(u)), f = u - n, pt = (q) => line[Math.max(0, Math.min(line.length - 1, q))], cr = (c) => { const [p0, p1, p2, p3] = [pt(n - 1)[c], pt(n)[c], pt(n + 1)[c], pt(n + 2)[c]]; return 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3); }, hang = smooth((u - 4) / 1.2), puff = 0.011 * Math.sqrt(Math.abs(Math.sin((j / cols) * 10 * Math.PI) * Math.sin((i / rows) * 5 * Math.PI))), fold = 0.014 * Math.sin(x * 15 + 0.6) * hang; const z = cr(0) + puff + fold, y = cr(1) + puff * 0.5, [X, Z] = onCot(x, z); p.setXYZ(i * (cols + 1) + j, X, COT.top + y, Z); }
    } p.needsUpdate = true; g.computeVertexNormals();
  }

  /**
   * `s`: { pieces: { t, crack, rise, cup }, cloud: { at, size }, cups: [matrix or null, 3], milk: [0..1, 3], white: [munna, didi, mama, kitten], cover, glints: [[x, y, z, much]], lit: [0..1, 6], touched: [0..1, 6] }
   */
  show(clock, s = {}) {
    const { puffs, light, stars } = this; puffs.begin(); light.begin(); stars.begin();
    const q = s.pieces; this.shards.forEach(({ m, mid }, n) => {
      const a = q ? q.t - q.crack : -1, up = q ? clamp01((q.t - (q.rise ?? Infinity) - n * 0.09) / 1.15) : 0; m.visible = a >= 0 && up < 1; if (!m.visible) return;
      // They spring up, slowly as in a dream, come down once more, and lie.
      const [way, far, tip, roll] = LIES[n], one = clamp01(a / 0.78), two0 = clamp01((a - 0.78) / 0.34), k = 1 - (1 - clamp01(a / 1.15)) ** 1.8, high = n === 4 ? 0.12 : 0.34 + 0.12 * some(n, 61), y = 4 * high * one * (1 - one) + 0.07 * 4 * two0 * (1 - two0), S = GREAT * (1 - 0.7 * smooth(up)), turnk = smooth(a / 1.1), lie = (n === 4 ? 0.0 : 0.012) * GREAT, tap = q.f?.odd ? hops(q.f.s - n * 0.05, 0.11, 0.4) : 0;
      const e = smooth(up), x = LAND[0] + Math.sin(way) * far * k * 1.1 + mix(mid[0] * GREAT * (1 - k), 0, k), z = LAND[2] + Math.cos(way) * far * k * 0.62 + mid[2] * GREAT * (1 - k); m.position.set(mix(x, x * 0.4 + 0.3, e) + 0.12 * Math.sin(e * 7 + n) * e, LAND[1] + mix(mid[1] * GREAT, lie + (n === 4 ? mid[1] * GREAT + 0.045 : 0), turnk) + y + tap + 1.35 * e * e, z); if (q.f && !q.f.odd) { const g = during(q.f.s, 0.12 * n, 0.12 * n + 0.7, 0.25); if (g > 0) stars.add(m.position.x + 0.03, m.position.y + 0.08, m.position.z + 0.06, 0.13 * g, 0.13 * g, '#fffaf0', g, 0.3 + n); } m.rotation.set(tip * turnk + (1 - turnk) * a * 5 * (n % 2 ? 1 : -1) * one + e * 4, way * 0.4 * turnk + e * 3, roll * turnk); m.scale.setScalar(S);
      if (up > 0) { const g = Math.sin(Math.PI * Math.min(1, up * 1.05)); light.add(m.position.x, m.position.y, m.position.z + 0.05, 0.42 * g, 0.42 * g, '#ffe2a0', 0.8 * g, 0); light.add(m.position.x, m.position.y, m.position.z + 0.06, 0.13, 0.13, '#ffffff', g, 0); for (let i = 0; i < 4; i += 1) { const b = e - 0.05 * (i + 1); if (b > 0) light.add(m.position.x + 0.05 * (some(n * 5 + i, 62) - 0.5), LAND[1] + 1.35 * b * b, z, 0.05, 0.05, '#fff0c8', 0.6 * g * (1 - i / 4), 0); } }
    });
    // A small dust, low and round, where it broke.
    if (q && q.t > q.crack && q.t < q.crack + 1.7) { const a = (q.t - q.crack) / 1.7, r = 0.12 + 0.34 * (1 - (1 - a) ** 2.4); for (let i = 0; i < 9; i += 1) { const w = (i / 9) * TAU + 0.3; puffs.add(LAND[0] + Math.sin(w) * r * 1.2, LAND[1] + 0.05 + 0.09 * a + 0.03 * some(i, 63), LAND[2] + Math.cos(w) * r * 0.55, 0.2 + 0.22 * a, 0.14 + 0.16 * a, '#f1d3b8', '#a06f68', 0.62 * (1 - a) ** 1.3 * smooth(a * 14), i * 1.9 + 3, { warm: 0.1 }); } if (a < 0.12) { const g = 1 - a / 0.12; light.add(LAND[0], LAND[1] + 0.12, LAND[2] + 0.1, 0.9 * (1 - 0.4 * g), 0.6, '#ffe9c4', 0.5 * g, 0); } }
    // The small cloud.
    if (s.cloud && s.cloud.size > 0.02) { const { at: [x, y, z], size: S } = s.cloud; light.add(x, y + 0.02, z - 0.2, 1.7 * S, 1.0 * S, '#9dbcff', 0.4, 0); for (let i = 0; i < 9; i += 1) { const k = i / 8 - 0.5; puffs.add(x + k * 0.86 * S, y - 0.055 * S + 0.02 * Math.cos(k * 3) * S + 0.005 * Math.sin(clock + i), z - 0.05 + 0.02 * (i % 2), (0.3 + 0.08 * some(i, 64)) * S, (0.2 + 0.05 * some(i, 65)) * S, '#f6f9ff', '#8aa2dc', 0.96, i * 1.7 + 7, { warm: 0.05 }); } for (let i = 0; i < 7; i += 1) { const k = i / 6 - 0.5; puffs.add(x + k * 0.8 * S, y - 0.005 * S - 0.03 * Math.abs(k) * S + 0.004 * Math.sin(clock * 1.2 + i * 2), z + 0.13 * S, (0.21 + 0.05 * some(i, 66)) * S, (0.125 + 0.03 * some(i, 67)) * S, '#ffffff', '#a3b6e6', 0.94, i * 2.3 + 11, { warm: 0.06 }); } }
    this.cups.forEach((m, i) => { const at = s.cups?.[i]; m.visible = Boolean(at); if (at) { m.matrixAutoUpdate = false; m.matrix.copy(at); m.matrixWorldNeedsUpdate = true; } }); let n = 0; for (let i = 0; i < 3; i += 1) { const k = s.milk?.[i] ?? 0; if (s.cups?.[i] && k > 0.02) { this.milk.setMatrixAt(n, new THREE.Matrix4().copy(s.cups[i]).multiply(place(0, mix(0.03, 0.093, k), 0, { ry: i, sx: mix(0.78, 1, k), sz: mix(0.78, 1, k) }))); n += 1; } } this.milk.count = n; this.milk.visible = n > 0; this.milk.instanceMatrix.needsUpdate = true;
    this.white.forEach((m, i) => { const k = s.white?.[i] ?? 0; m.visible = k > 0.5; });
    this.tuck(s.cover ?? 0, clock); for (const [q0, p, how] of s.sparks ?? []) sparks(light, q0, p, how); for (const [x, y, z, k] of s.flies ?? []) { light.add(x, y, z, 0.3, 0.3, '#d8ef6a', 0.6 * k, 0); light.add(x, y, z + 0.01, 0.08, 0.08, '#fdffcf', k, 0); } for (const [x, y, z, k, size = 0.19] of s.glints ?? []) { light.add(x, y, z, size * k, size * k, '#ffe6ac', 0.8 * k, 0); stars.add(x, y, z + 0.01, size * 0.8 * k, size * 0.8 * k, '#fffaf0', k, 0.2); }
    // Stars in the neem: a faint point each; one is lit for every right answer.
    STARS.forEach(([X, Y, z], i) => { const f = s.touched?.[i], hot = on(f, 2.4, 0.3), k = Math.max(s.lit?.[i] ?? 0, 0.8 * hot), fall = f?.odd ? Math.sin(Math.PI * clamp01(f.s / 2.3)) : 0, tw = 0.86 + 0.14 * Math.sin(clock * (1.7 + 0.4 * i) + i * 2.1), d = (0.25 * k + 0.3 * hot) * (0.85 + 0.15 * tw), o = 0.02 * Math.sin(clock * 0.7 + i), at = (q) => [X - 0.34 * q, Y - 0.62 * q * q], [x, y] = at(fall); if (fall > 0.03) for (let q = 1; q < 9; q += 1) { const [a, b] = at(Math.max(0, fall - q * 0.045)); light.add(a, b + o, z - 0.01, 0.15 - 0.013 * q, 0.15 - 0.013 * q, '#fff0c0', 0.7 * (1 - q / 9) * (f.s < 1.2 ? 1 : 0.4), 0); } if (f && !f.odd) sparks(light, f.s, [X, Y, z], { many: 14, far: 0.42, up: 0.05, size: 0.1, long: 1.3, seed: i }); if (s.dim > 0.01 || k > 0) light.add(x, y + o, z, 0.06, 0.06, '#dfe8ff', 0.4 * (s.dim ?? 1) * (1 - k), 0); if (k <= 0.01) return; light.add(x, y + o, z - 0.02, d * 3.4, d * 3.4, '#ffce7a', 0.42 * tw, 0); stars.add(x, y + o, z, d * 1.3, d * 1.3, '#fff6d8', 1, 0.12 * Math.sin(clock * 0.5 + i)); light.add(x, y + o, z + 0.01, d * 0.42, d * 0.42, '#ffffff', 0.95, 0); });
    puffs.end(); light.end(); stars.end();
  }
  dispose() { for (const o of [this.puffs, this.light, this.stars]) o.dispose(); this.milk.dispose(); }
}
export { CR, GREAT, HELD, HIGH, IN_HAND, during, after };
