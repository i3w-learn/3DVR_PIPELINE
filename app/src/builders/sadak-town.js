/**
 * What stands along the street of "Safe on the road": painted kerb stones; on the other
 * side small shops with awnings, a wall, and the gate of the school with its five lanterns;
 * behind them the school, trees and the hazy town.
 *
 * Quiet on purpose: soft old colours, further off paler (`haze`), no sign that could be read, no brand.
 * Walls wear a free photograph of plaster (plaster_color.jpg, CC0), tinted, with the rain's darker foot.
 * All that stands still is one net and one draw call. Leaves are painted from numbers (`leafSheet`).
 */
import { groundMap } from '../scene/ground-material.js';
import { seeded } from './random.js';
import { FAR, KERB, LOW, NEAR, TAU, U, V, WALL, clamp01, dots, lumps, mix, quiet, shape, smooth, some } from './sadak-stuff.js';
import { STANDS, gritty } from './sadak-wet.js';
import { ROW, row, barkStuff, street, trunk } from './sadak-lane.js';

const C = new THREE.Color(), HAZE = `
uniform vec3 air; uniform sampler2D grit; uniform float beat; varying float vFar; varying vec3 vAll;
/** Soft leaf shade on walls and stones round the two trees over there: the shadow net of the sun only reaches the near side. */
float shaded(vec3 p) { vec2 q = p.xy + vec2(0.55, 0.0) * (p.z + 8.6) + vec2(0.0, 0.7) * (p.z + 8.6) + 0.02 * sin(beat * 0.7 + p.yx * 2.0); float a = texture2D(grit, q * 0.23).r, b = texture2D(grit, q * 0.61 + 0.4).g, near = max(1.0 - length((q - vec2(2.2, 1.5)) / vec2(2.3, 2.0)), 1.0 - length((q - vec2(-4.95, 1.2)) / vec2(1.8, 1.7))); near = max(near, 0.62 - length((q - vec2(7.4, 2.2)) / vec2(2.6, 2.2))); float s = smoothstep(0.0, 0.32, near + (a - 0.5) * 1.1 + (b - 0.5) * 0.7); return p.z > -6.9 ? 1.0 : 1.0 - 0.46 * s; }`;
/** The stuff of the town: plaster over the colours of the corners, paler with the distance. */
function townStuff() {
  const map = groundMap('plaster_color.jpg', 1, THREE.SRGBColorSpace), m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.86, metalness: 0, envMapIntensity: 0.3, side: THREE.DoubleSide }); m.userData.leafFinished = true;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { air: U.air, beat: U.beat, grit: { value: gritty() } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFar; varying vec3 vAll; attribute float flaps; uniform float beat;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  if (flaps > 0.0) { float gust = 0.55 + 0.45 * sin(beat * 0.43 + position.x * 0.35); transformed.y += flaps * gust * (0.022 * sin(beat * 3.1 + position.x * 5.0) + 0.012 * sin(beat * 5.3 - position.x * 9.0)); transformed.z += flaps * gust * 0.03 * sin(beat * 2.2 + position.x * 3.4); }').replace('#include <fog_vertex>', '#include <fog_vertex>\n  vFar = position.z; vAll = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>${HAZE}`).replace('#include <map_fragment>', '{ vec3 p = texture2D(map, vMapUv).rgb, q = texture2D(map, vMapUv * 0.31 + 0.2).rgb; diffuseColor.rgb *= mix(vec3(1.0), p * q * 1.95, 0.85); diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.22)) * mix(vec3(0.80), vec3(0.74, 0.64, 0.53), smoothstep(-6.5, -7.6, vFar)) * shaded(vAll); }').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, air, max(0.62 * smoothstep(-9.6, -22.0, vFar) + 0.2 * smoothstep(-20.0, -34.0, vFar), 0.74 * smoothstep(15.0, 46.0, abs(vAll.x))));\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'sadak-town-7'; return m;
}

/** Puts plain pieces together into one net: every corner with its place, its normal, its colour and its place on the plaster (metres). */
class Mason {
  at = []; normal = []; color = []; uv = []; index = []; loose = new Map();
  /** A flat piece through four corners a b c d (against the clock, seen from outside), split `n` by `m`; `low` and `high`: how bright below and above. */
  sheet(a, b, c, d, color, { n = 1, m = 1, low = 0.92, high = 1.03, bend = null } = {}) {
    C.set(color); const first = this.at.length / 3, N = V().subVectors(b, a).cross(V().subVectors(d, a)).normalize(), P = V(), Q = V(), wide = a.distanceTo(b), tall = a.distanceTo(d), y0 = Math.min(a.y, b.y, c.y, d.y), y1 = Math.max(a.y, b.y, c.y, d.y);
    for (let j = 0; j <= m; j += 1) for (let i = 0; i <= n; i += 1) { P.lerpVectors(a, b, i / n); Q.lerpVectors(d, c, i / n); P.lerp(Q, j / m); const off = bend ? bend(i / n, j / m) : 0; const k = mix(low, high, y1 - y0 < 0.01 ? 1 : (P.y - y0) / (y1 - y0)); this.at.push(P.x + N.x * off, P.y + N.y * off, P.z + N.z * off); this.normal.push(N.x, N.y, N.z); this.color.push(C.r * k, C.g * k, C.b * k); this.uv.push((i / n) * wide * 0.42 + a.x * 0.42, (j / m) * tall * 0.42 + a.y * 0.42 + a.z * 0.1); }
    for (let j = 0; j < m; j += 1) for (let i = 0; i < n; i += 1) { const p = first + j * (n + 1) + i, q = p + n + 1; this.index.push(p, p + 1, q + 1, p, q + 1, q); }
  }
  /** A box whose foot stands at y; sides: which are built, of 'f' front, 'b' back, 'l', 'r', 't' top, 'u' under. */
  box(x, y, z, w, h, d, color, sides = 'flrt', how = {}) {
    const [x0, x1, y1, z0, z1] = [x - w / 2, x + w / 2, y + h, z - d / 2, z + d / 2], p = (a, b, c) => V(a, b, c); if (sides.includes('f')) this.sheet(p(x0, y, z1), p(x1, y, z1), p(x1, y1, z1), p(x0, y1, z1), color, how); if (sides.includes('b')) this.sheet(p(x1, y, z0), p(x0, y, z0), p(x0, y1, z0), p(x1, y1, z0), color, how);
    if (sides.includes('l')) this.sheet(p(x0, y, z0), p(x0, y, z1), p(x0, y1, z1), p(x0, y1, z0), color, how); if (sides.includes('r')) this.sheet(p(x1, y, z1), p(x1, y, z0), p(x1, y1, z0), p(x1, y1, z1), color, how); if (sides.includes('t')) this.sheet(p(x0, y1, z1), p(x1, y1, z1), p(x1, y1, z0), p(x0, y1, z0), color, how); if (sides.includes('u')) this.sheet(p(x0, y, z0), p(x1, y, z0), p(x1, y, z1), p(x0, y, z1), color, how);
  }
  /** A round post or a ball of `rings`: [[radius, y] …] turned about x, z. */
  turned(x, z, rings, color, across = 10) { C.set(color); const first = this.at.length / 3; rings.forEach(([r, y], j) => { const a = rings[Math.max(0, j - 1)], b = rings[Math.min(rings.length - 1, j + 1)], dy = b[1] - a[1], dr = b[0] - a[0], l = Math.hypot(dy, dr) || 1; for (let i = 0; i <= across; i += 1) { const t = (i / across) * TAU, k = 0.92 + 0.1 * (j / rings.length); this.at.push(x + Math.sin(t) * r, y, z + Math.cos(t) * r); this.normal.push((Math.sin(t) * dy) / l, -dr / l, (Math.cos(t) * dy) / l); this.color.push(C.r * k, C.g * k, C.b * k); this.uv.push(i / across, y * 0.4); } }); for (let j = 0; j < rings.length - 1; j += 1) for (let i = 0; i < across; i += 1) { const a = first + j * (across + 1) + i, b = a + across + 1; this.index.push(a, a + 1, b, b, a + 1, b + 1); } }
  /** A roof of baked half-round tiles that slopes to the front, from (x0, y0, z0) at its eave to y1, z1 at its ridge. */
  tiles(x0, x1, y0, z0, y1, z1, color, wide = 0.32, deep = 0.33) {
    const n = Math.round((x1 - x0) / (wide / 4)), rows = Math.max(3, Math.round(Math.hypot(y1 - y0, z1 - z0) / deep)), up = V(0, z0 - z1, y1 - y0).normalize(), first = this.at.length / 3; for (let j = 0; j <= rows * 2 - 1; j += 1) { const row = Math.floor(j / 2), k = (row + (j % 2)) / rows, lift = j % 2 ? 0.004 : 0.03; for (let i = 0; i <= n; i += 1) { const a = (i / 4) * TAU, h = 0.02 * Math.cos(a) + lift, t = 0.74 + 0.2 * some(Math.round(i / 4) + 31 * row, x0) + 0.12 * Math.cos(a) + (j % 2 ? 0.02 : 0.12); C.set(color).multiplyScalar(t); this.at.push(mix(x0, x1, i / n), mix(y0, y1, k) + up.y * h, mix(z0, z1, k) + up.z * h); this.normal.push(-Math.sin(a) * -0.55, up.y, up.z); this.color.push(C.r, C.g, C.b); this.uv.push(i * 0.02, k); } }
    for (let j = 0; j < rows * 2 - 1; j += 1) for (let i = 0; i < n; i += 1) { const a = first + j * (n + 1) + i, b = a + n + 1; this.index.push(a, a + 1, b + 1, a, b + 1, b); }
  }
  /** A cloth roof over a shop window: broad stripes, a scalloped edge, a little hollow. */
  awning(x0, x1, y1, z1, y0, z0, colors, n = 10) {
    const first = this.at.length / 3;
    for (let i = 0; i < n; i += 1) { const a = mix(x0, x1, i / n), b = mix(x0, x1, (i + 1) / n), c = colors[i % 2], P = [[y1, z1], [mix(y1, y0, 0.52) - 0.035, mix(z1, z0, 0.5)], [y0, z0]]; for (let j = 0; j < 2; j += 1) this.sheet(V(a, P[j + 1][0], P[j + 1][1]), V(b, P[j + 1][0], P[j + 1][1]), V(b, P[j][0], P[j][1]), V(a, P[j][0], P[j][1]), c, { low: j ? 0.98 : 0.94, high: j ? 0.94 : 0.8 }); for (let q = 0; q < 3; q += 1) { const u = mix(a, b, q / 3), v = mix(a, b, (q + 1) / 3), d = [0.075, 0.115, 0.115, 0.075]; this.sheet(V(u, y0 - d[q], z0 + 0.004), V(v, y0 - d[q + 1], z0 + 0.004), V(v, y0, z0), V(u, y0, z0), c, { low: 0.8, high: 0.92 }); } }
    for (let i = first; i < this.at.length / 3; i += 1) { const k = clamp01((this.at[i * 3 + 2] - z1) / (z0 - z1)); this.loose.set(i, k * k * (this.at[i * 3 + 1] < y0 - 0.01 ? 1.9 : 1)); } /* its free edge flutters */
  }
  done() { const flaps = new Float32Array(this.at.length / 3); for (const [i, k] of this.loose) flaps[i] = k; return shape(this.at, this.normal, this.index, { color: [this.color, 3], uv: [this.uv, 2], flaps: [flaps, 1] }); }
}

/** Kerb stones, black and white by turns, each a little different, their edges worn round. */
function kerbs(mason) {
  for (const [z, s] of [[NEAR, 1], [FAR, -1]]) for (let i = -26; i < 26; i += 1) {
    const w = 0.52, x0 = i * w + 0.006, x1 = x0 + w - 0.012, lift = 0.006 * (some(i, 5 + s) - 0.5), white = (i + 40) % 2, color = white ? '#efeae0' : '#33322f', r = 0.028, q = 0.86 + 0.2 * some(i, 8), c = new THREE.Color(color).multiplyScalar(q), back = z + s * KERB, y = 0.008 + lift, p = (x, a, b) => V(x, a, b);
    const line = [[LOW - 0.02, z], [y - r, z], [y - r * 0.3, z + s * r * 0.3], [y, z + s * r], [y, back]]; for (let j = 0; j < line.length - 1; j += 1) { const [a, b] = [line[j], line[j + 1]]; if (s > 0 && j === 0) mason.sheet(p(x1, a[0], a[1]), p(x0, a[0], a[1]), p(x0, b[0], b[1]), p(x1, b[0], b[1]), c, { low: 0.6, high: 0.95 }); else if (s > 0) mason.sheet(p(x0, b[0], b[1]), p(x1, b[0], b[1]), p(x1, a[0], a[1]), p(x0, a[0], a[1]), c); else mason.sheet(p(x0, a[0], a[1]), p(x1, a[0], a[1]), p(x1, b[0], b[1]), p(x0, b[0], b[1]), c, { low: j ? 0.95 : 0.62, high: j ? 1.05 : 0.98 }); }
  }
}

/** Where the five lanterns hang on the arch of the gate (for the game), as the set counts. */
export const LANTERNS = [-1, -0.5, 0, 0.5, 1].map((k) => [-1.1 + 1.02 * k, 2.42 + 0.3 * Math.cos(k * 1.35), WALL + 0.24]);

/** One small shop: `x0` to `x1`, a plastered front, a tiled roof, an awning over a deep open window with goods in it, a door. */
function shop(m, { x0, x1, z, high, wall, trim, stripes, roof, door = 1, goods }) {
  const w = x1 - x0, mid = (x0 + x1) / 2, dx = door > 0 ? x1 - 0.62 : x0 + 0.62, a = door > 0 ? x0 + 0.24 : x0 + 1.08, b = door > 0 ? x1 - 1.08 : x1 - 0.24, sill = 0.78, top = 1.98, dark = '#3a2f29', deep = z - 0.55;
  const part = (p0, p1, y0, y1) => m.sheet(V(p0, y0, z), V(p1, y0, z), V(p1, y1, z), V(p0, y1, z), wall, { n: 3, m: 3, low: y0 < 0.1 ? 0.78 : 0.96, high: y0 < 0.1 ? 0.98 : 1.03 });
  part(x0, a, 0, high); part(b, door > 0 ? dx - 0.36 : x1, 0, high); if (door > 0) part(dx + 0.36, x1, 0, high); else { part(x0, dx - 0.36, 0, high); part(dx + 0.36, a, 0, high); } part(a, b, 0, sill); part(a, b, top, high); part(dx - 0.36, dx + 0.36, 1.95, high);
  m.sheet(V(x1, 0, z), V(x1, 0, z - 3), V(x1, high, z - 3), V(x1, high, z), wall, { low: 0.7, high: 0.84 }); m.sheet(V(x0, 0, z - 3), V(x0, 0, z), V(x0, high, z), V(x0, high, z - 3), wall, { low: 0.8, high: 0.94 });
  // The painted foot of the wall, the board over the window (empty: nothing to read), the frames.
  m.box(mid, 0, z + 0.012, w, 0.34, 0.03, trim, 'ft', { low: 0.7, high: 0.95, n: 4 }); m.box((a + b) / 2, top + 0.12, z + 0.03, b - a + 0.16, 0.36, 0.05, trim, 'flrtu', { low: 0.92, high: 1.05 }); m.box((a + b) / 2, top + 0.17, z + 0.058, b - a + 0.06, 0.26, 0.01, '#f1e4c6', 'f'); for (const x of [a, b]) m.box(x, sill, z + 0.02, 0.07, top - sill, 0.08, trim, 'flr'); m.box((a + b) / 2, sill - 0.06, z + 0.07, b - a + 0.14, 0.07, 0.2, trim, 'flrt');
  // Inside it is cool and dark; shelves with jars, tins and baskets.
  m.sheet(V(a, sill, deep), V(b, sill, deep), V(b, top, deep), V(a, top, deep), dark, { low: 0.9, high: 0.6 }); m.sheet(V(a, sill, z), V(b, sill, z), V(b, sill, deep), V(a, sill, deep), '#7a5a3e'); m.sheet(V(a, sill, deep), V(a, sill, z), V(a, top, z), V(a, top, deep), dark); m.sheet(V(b, sill, z), V(b, sill, deep), V(b, top, deep), V(b, top, z), dark);
  for (const y of [1.2, 1.58]) m.box((a + b) / 2, y, deep + 0.1, b - a, 0.03, 0.18, '#6b4a33', 'ft'); const n = Math.floor((b - a) / 0.17); for (let r = 0; r < 3; r += 1) for (let i = 0; i < n; i += 1) { const x = a + 0.1 + (i + 0.5) * ((b - a - 0.2) / n), y = [sill, 1.23, 1.61][r], c = goods[Math.floor(some(i + r * 13, x0) * goods.length)], h = 0.12 + 0.12 * some(i, r + x0), wd = 0.045 + 0.02 * some(i, r + 4); if (some(i + 40 * r, x0 + 2) < 0.12) continue; if (r) m.turned(x, deep + 0.11, [[wd, y], [wd, y + h * 0.8], [wd * 0.55, y + h]], c, 5); else m.box(x, y, z - 0.18 - 0.12 * some(i, 9), 0.13, h * 0.7, 0.16, c, 'flrt'); }
  // A wooden door in its frame, half in shade.
  m.box(dx, 0, z + 0.014, 0.76, 1.97, 0.04, trim, 'flrt'); m.sheet(V(dx - 0.3, 0.05, z + 0.046), V(dx + 0.3, 0.05, z + 0.046), V(dx + 0.3, 1.88, z + 0.046), V(dx - 0.3, 1.88, z + 0.046), '#7c5638', { low: 0.8, high: 0.7 }); for (const x of [-0.15, 0.15]) for (const y of [0.18, 1.02]) m.box(dx + x, y, z + 0.056, 0.21, 0.7, 0.02, '#8d6443', 'flrtu', { low: 0.8, high: 0.82 }); m.box(dx, -0.0, z + 0.16, 0.92, 0.1, 0.34, '#b7aa98', 'flrt');
  m.awning(a - 0.16, b + 0.16, top + 0.1, z + 0.06, 1.66, z + 0.86, stripes); for (const x of [a - 0.1, b + 0.1]) { m.sheet(V(x - 0.01, 1.64, z + 0.84), V(x + 0.01, 1.64, z + 0.84), V(x + 0.01, 1.2, z + 0.02), V(x - 0.01, 1.2, z + 0.02), '#5a5048'); }
  m.tiles(x0 - 0.18, x1 + 0.18, high - 0.06, z + 0.42, high + 0.74, z - 1.5, roof); m.box(mid, high - 0.13, z + 0.4, w + 0.36, 0.07, 0.05, '#6d4b34', 'flru');
}

/** The school over there: its wall with a painted band, the gate with two posts and an arch, the long low house behind it. */
function school(m) {
  const wall = '#e6cf9d', band = '#c98a5a', post = '#d9b777'; for (const [x0, x1] of [[-4.3, -2.42], [0.22, 1.62]]) { m.sheet(V(x0, 0, WALL), V(x1, 0, WALL), V(x1, 1.22, WALL), V(x0, 1.22, WALL), wall, { n: 5, m: 3, low: 0.74, high: 1.02 }); m.box((x0 + x1) / 2, 1.2, WALL - 0.08, x1 - x0, 0.09, 0.26, '#efe0bd', 'flrtu'); m.box((x0 + x1) / 2, 0, WALL + 0.01, x1 - x0, 0.3, 0.025, band, 'ft', { low: 0.66, high: 0.96, n: 4 }); }
  for (const x of [-2.3, 0.1]) { m.box(x, 0, WALL, 0.34, 1.98, 0.34, post, 'flrt', { low: 0.78, high: 1.04, m: 3 }); m.box(x, 0, WALL, 0.38, 0.34, 0.38, band, 'flrt', { low: 0.7, high: 0.98 }); m.box(x, 1.96, WALL, 0.44, 0.09, 0.44, '#f1e4c4', 'flrtu'); m.turned(x, WALL, [[0.02, 2.05], [0.13, 2.09], [0.15, 2.18], [0.1, 2.28], [0.0, 2.33]], '#f1e4c4', 10); }
  // The arch: a bow of iron with small rounds in it.
  for (const [r, y] of [[0.022, 0], [0.016, -0.2]]) for (let i = 0; i < 20; i += 1) { const p = (k) => { const a = (k / 20) * 2 - 1; return V(-1.1 + a * 1.14, 2.04 + y + 0.62 * Math.sqrt(Math.max(0, 1 - a * a * 0.93)) * 0.9, WALL + 0.12); }, a = p(i), b = p(i + 1), d = V().subVectors(b, a).normalize(), up = V(-d.y, d.x, 0).multiplyScalar(r); m.sheet(V().subVectors(a, up), V().subVectors(b, up), V().addVectors(b, up), V().addVectors(a, up), '#476a63'); }
  // The two wings of the gate stand open, of green iron bars.
  for (const s of [-1, 1]) { const hinge = -1.1 + s * 1.02, at = (k) => [hinge - s * k * 0.28, WALL - k * 0.86]; for (let i = 0; i <= 8; i += 1) { const [x, z] = at(i / 8); m.box(x, 0.08, z, 0.022, 0.98 + 0.1 * Math.sin((i / 8) * Math.PI), 0.022, '#4f7d72', 'flr'); } for (const y of [0.14, 0.58, 1.0]) { const [x0, z0] = at(0), [x1, z1] = at(1); m.sheet(V(x0, y, z0 + 0.014), V(x1, y, z1 + 0.014), V(x1, y + 0.04, z1 + 0.014), V(x0, y + 0.04, z0 + 0.014), '#4f7d72'); } }
  // A path to the house, and the house: a long veranda with posts, windows, a red roof.
  m.sheet(V(-2.0, 0.006, WALL + 0.1), V(-0.2, 0.006, WALL + 0.1), V(-0.4, 0.006, -14), V(-1.8, 0.006, -14), '#d8c4a0'); const z = -14.4, house = '#efdfc0'; m.sheet(V(-6.2, 0, z), V(4.2, 0, z), V(4.2, 2.7, z), V(-6.2, 2.7, z), house, { n: 8, m: 2, low: 0.82, high: 1 }); for (const x of [-5, -3.5, -2.3, 0.1, 1.4, 2.9]) { m.box(x, 0.95, z + 0.02, 0.76, 1.05, 0.04, '#8fb0b4', 'flrtu'); m.box(x, 0.98, z + 0.05, 0.64, 0.98, 0.02, '#54676c', 'f'); m.box(x, 0.98, z + 0.07, 0.04, 0.98, 0.02, '#8fb0b4', 'f'); } m.box(-1.1, 0, z + 0.03, 1.0, 1.9, 0.05, '#7a5238', 'flrt'); for (let x = -5.9; x < 4.2; x += 1.6) m.box(x, 0, z + 1.1, 0.14, 2.35, 0.14, '#e3a987', 'flr'); m.tiles(-6.6, 4.6, 2.3, z + 1.5, 3.5, z - 1.4, '#b7694b', 0.86, 0.95);
}

/* ------------------------------------------------------------- leaves -- */

let leaves = null;
/** Four sprays of leaves out of numbers: two of small feathered leaves (gulmohar, neem), two of broad ones; each leaf with its rib, its own light and a paler edge. */
export function leafSheet() {
  if (leaves) return leaves; const S = 512, H = S / 2, data = new Uint8Array(S * S * 4), random = seeded(77), put = (tx, ty, x, y, a, long, wide, tone, warm) => {
    const c = Math.cos(a), s = Math.sin(a), r = long * 0.62 + 2, mx = x + c * long / 2, my = y + s * long / 2; for (let j = Math.max(1, Math.floor(my - r)); j <= Math.min(H - 2, my + r); j += 1) for (let i = Math.max(1, Math.floor(mx - r)); i <= Math.min(H - 2, mx + r); i += 1) {
      const u = ((i - x) * c + (j - y) * s) / long, v = (-(i - x) * s + (j - y) * c) / wide; if (u < 0 || u > 1) continue; const w = Math.sin(Math.PI * u ** 0.8) ** 0.8, e = (w - Math.abs(v)) * wide; if (e < 0) continue; const k = ((ty * H + j) * S + tx * H + i) * 4, rib = Math.exp(-((v * wide) ** 2) / 1.2), vein = 0.5 + 0.5 * Math.cos((u * 9 - Math.abs(v) * 2.2) * TAU), l = tone * (0.78 + 0.22 * (v > 0 ? 1 : 0.55) + 0.2 * rib + 0.05 * vein) * (1.05 - 0.2 * u), cover = clamp01(e / 1.1);
      const had = data[k + 3] / 255, all = cover + had * (1 - cover); const mixed = (now, was) => (now * cover + was * had * (1 - cover)) / Math.max(1e-3, all); data[k] = Math.min(255, mixed(255 * l * (0.42 + 0.26 * warm), data[k])); data[k + 1] = Math.min(255, mixed(255 * l * (0.62 + 0.1 * warm), data[k + 1])); data[k + 2] = Math.min(255, mixed(255 * l * 0.2, data[k + 2])); data[k + 3] = 255 * all;
    }
  };
  for (let t = 0; t < 4; t += 1) { const tx = t % 2, ty = Math.floor(t / 2), fine = t < 2, many = fine ? 74 : 40; for (let q = 0; q < many; q += 1) {
    // Behind dark, in front light; every leaf hangs its own way, more down than up, thicker in the middle.
    const k = q / many, r = H * 0.36 * Math.sqrt(random()) * (1 - 0.25 * k), o = random() * TAU, x = H / 2 + Math.cos(o) * r, y = H / 2 + Math.sin(o) * r * 0.86, a = -Math.PI / 2 + (random() - 0.5) * 2.5 + 0.55 * Math.cos(o), l = H * (fine ? 0.17 : 0.2) * (0.75 + 0.45 * random()), tone = 0.42 + 0.62 * k * (0.75 + 0.4 * random()); put(tx, ty, x - Math.cos(a) * l * 0.4, y - Math.sin(a) * l * 0.4, a, l, l * (fine ? 0.17 : 0.24), tone, random());
  } }
  // Colour runs out under the clear parts, so that no dark rim is mixed in.
  for (let pass = 0; pass < 6; pass += 1) { const was = data.slice(); for (let j = 1; j < S - 1; j += 1) for (let i = 1; i < S - 1; i += 1) { const k = (j * S + i) * 4; if (was[k + 3] > 8 || was[k + 1]) continue; let n = 0, r = 0, g = 0, b = 0; for (const o of [-4, 4, -S * 4, S * 4]) if (was[k + o + 1]) { n += 1; r += was[k + o]; g += was[k + o + 1]; b += was[k + o + 2]; } if (n) { data[k] = r / n; data[k + 1] = g / n; data[k + 2] = b / n; } } }
  leaves = dots(data, S, S, { color: true }); return leaves;
}
export const letTownGo = () => { leaves?.dispose(); leaves = null; };

function leafStuff() {
  const m = new THREE.MeshLambertMaterial({ map: leafSheet(), vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.42, alphaToCoverage: true }); m.userData.leafFinished = true;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { beat: U.beat, wind: U.wind, air: U.air, sunTo: U.sunTo });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 stir; uniform float beat; uniform float wind; varying float vFar;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  { float g = 0.6 + 0.4 * sin(beat * 0.5 + position.x * 0.7); transformed.x += wind * g * (0.5 * sin(beat * 1.1 + position.y * 0.8) + 0.55 * stir.y * sin(beat * 2.6 + stir.x)); transformed.y += wind * 0.5 * stir.y * sin(beat * 2.1 + stir.x * 1.7); vFar = position.z; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 air; uniform vec3 sunTo; varying float vFar;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);').replace('#include <alphatest_fragment>', 'diffuseColor.a = clamp((diffuseColor.a - 0.42) / max(fwidth(diffuseColor.a), 0.05) + 0.5, 0.0, 1.0); if (diffuseColor.a < 0.05) discard;')
      .replace('#include <opaque_fragment>', `{ vec3 lit = reflectedLight.directDiffuse; outgoingLight = outgoingLight * 0.82 + lit * vec3(0.5, 0.6, 0.14) * 0.3; outgoingLight *= mix(1.0, 0.8, smoothstep(-6.0, -9.0, vFar)); outgoingLight = mix(outgoingLight, air * vec3(0.86, 0.94, 0.86), smoothstep(-7.0, -24.0, vFar) * 0.62); }
#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'sadak-leaf-3'; return m;
}

/** Heaps of leaves [x, y, z, r] as cards that look this way, dark inside and below, bright where the sun comes from; each tree its own green. */
function crown(net, heaps, { thick = 60, card = 0.4, seed = 1, hue = '#ffffff', kinds = [0, 1], front = true, floor = 0.3 }) {
  const random = seeded(seed), sun = U.sunTo.value, own = new THREE.Color(hue), out = V(), p = V(), one = V(), two = V(), face = V(), mid = V(); for (const h of heaps) mid.add(V(h[0], h[1], h[2])); mid.divideScalar(heaps.length);
  for (const [x, y, z, r] of heaps) { const n = Math.round(thick * r * r); for (let i = 0; i < n; i += 1) {
    const v = 1 - (2 * (i + 0.5)) / n, a = i * 2.399963 + random(), s = Math.sqrt(1 - v * v); out.set(Math.cos(a) * s, v, Math.sin(a) * s); if (front && out.z < -0.3) continue; const deep = random() < 0.3 ? 0.55 : 0.86 + 0.2 * random(); p.copy(out).multiplyScalar(r * deep); p.y *= 0.84; p.add(two.set(x, y, z)); face.copy(out).multiplyScalar(0.6).add(two.set(random() - 0.5, random() - 0.45, 0.9)).normalize(); const t = random() * TAU; one.set(Math.cos(t), Math.sin(t), 0).addScaledVector(face, -face.x * Math.cos(t) - face.y * Math.sin(t)).normalize(); two.crossVectors(face, one);
    const whole = V().subVectors(p, mid).normalize().multiplyScalar(0.55).addScaledVector(out, 0.6).normalize(), l = (floor + (1.1 - floor) * clamp01(0.45 + 0.62 * whole.dot(sun))) * (deep < 0.7 ? 0.42 : 1) * (0.86 + 0.26 * random()) * (0.72 + 0.3 * clamp01(out.y + 0.6)), w = card * (0.75 + 0.5 * random()), kind = kinds[Math.floor(random() * kinds.length)], first = net.at.length / 3, phase = random() * TAU, yellow = random() < 0.12 ? 1.25 : 1;
    for (const [u, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { net.at.push(p.x + (one.x * u + two.x * q) * w, p.y + (one.y * u + two.y * q) * w, p.z + (one.z * u + two.z * q) * w); net.normal.push(...(floor > 0.5 ? [mix(whole.x, sun.x, 0.7), mix(whole.y, sun.y, 0.7), mix(whole.z, sun.z, 0.7)] : [whole.x, whole.y, whole.z])); net.color.push(l * own.r * yellow, l * own.g, l * own.b); net.uv.push((kind % 2) * 0.5 + 0.25 + u * 0.246, Math.floor(kind / 2) * 0.5 + 0.25 + q * 0.246); net.stir.push(phase, 0.5 + 0.5 * q); } net.index.push(first, first + 1, first + 2, first, first + 2, first + 3); } }
}
/** Trunk and boughs: a tube through some points, its bark in soft long ridges. */
function wood(m, points, r0, r1, color, across = 8, steps = 8) {
  const line = new THREE.CatmullRomCurve3(points), first = m.at.length / 3, P = V(), T = V(), S = V(), N = V(); C.set(color); for (let j = 0; j <= steps; j += 1) { const k = j / steps; line.getPoint(k, P); line.getTangent(k, T); S.set(0.2, 0.1, 0.97).cross(T).normalize(); N.crossVectors(T, S); for (let i = 0; i <= across; i += 1) { const a = (i / across) * TAU, r = mix(r0, r1, k ** 0.8) * (1 + 0.09 * Math.sin(a * 3 + j) + 0.35 * (1 - k) ** 8 * (0.6 + 0.4 * Math.cos(a * 5))), x = Math.cos(a), y = Math.sin(a), t = 0.8 + 0.3 * some(i % across, j) - 0.2 * k; m.at.push(P.x + (S.x * x + N.x * y) * r, P.y + (S.y * x + N.y * y) * r, P.z + (S.z * x + N.z * y) * r); m.normal.push(S.x * x + N.x * y, S.y * x + N.y * y, S.z * x + N.z * y); m.color.push(C.r * t, C.g * t, C.b * t); m.uv.push(i * 0.12, k * 1.2); } }
  for (let j = 0; j < steps; j += 1) for (let i = 0; i < across; i += 1) { const a = first + j * (across + 1) + i, b = a + across + 1; m.index.push(a, a + 1, b, b, a + 1, b + 1); }
}

/** The sky after the rain: warm and pale low down, a clear soft blue above, a few long clouds; quiet where the word stands. */
function sky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, toneMapped: false, uniforms: { grit: { value: gritty() }, beat: U.beat }, vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vDir; uniform sampler2D grit; uniform float beat;
    /** How deep one is in a heap of cloud at p (round the horizon, height): balls run into one another, their rims broken by finer and finer lumps. */
    float ball(vec2 p, vec2 c, float r) { return r - length((p - c) * vec2(1.0, 1.12)); }
    float heap(vec2 p) { float n = texture2D(grit, p * 0.8 + 0.13).r - 0.5, f = 0.5 - abs(texture2D(grit, p * 1.5 + 0.4).r - 0.5) * 2.6, g = 0.5 - abs(texture2D(grit, p * 2.7 + 0.7).r - 0.5) * 2.6; vec2 w = p + vec2(n, -n) * 0.05;
      float a = ball(w, vec2(0.50, 0.42), 0.150); a = max(a, ball(w, vec2(0.36, 0.36), 0.105)); a = max(a, ball(w, vec2(0.665, 0.385), 0.120)); a = max(a, ball(w, vec2(0.80, 0.33), 0.085)); a = max(a, ball(w, vec2(0.255, 0.30), 0.070)); a = max(a, ball(w, vec2(0.58, 0.51), 0.095)); a = max(a, ball(w, vec2(0.93, 0.30), 0.06)); a = min(a, (w.y - 0.255 - 0.02 * f) * 1.2);
      a = max(a, min(ball(w, vec2(-1.02, 0.30), 0.075), (w.y - 0.25) * 1.2)); return a + 0.06 * n + 0.042 * f + 0.02 * g; }
    void main() { vec3 d = normalize(vDir); float h = max(d.y, 0.0), round_ = atan(d.x, -d.z);
      // Deep and clear after the rain; warm and pale only low down and to the side of the sun.
      vec3 low = vec3(0.80, 0.74, 0.62), mid = vec3(0.28, 0.52, 0.74), top = vec3(0.055, 0.21, 0.50), c = mix(low, mid, smoothstep(0.03, 0.26, h)); c = mix(c, top, smoothstep(0.20, 0.72, h)); c += vec3(0.20, 0.12, 0.02) * exp(-pow((round_ + 1.0) / 0.55, 2.0)) * exp(-h * 2.6);
      // One large bright cloud on the right, lit from the left, and a small one far off.
      vec2 q = vec2(round_ - beat * 0.0004, d.y / max(length(d.xz), 0.05)); vec2 to = vec2(-0.050, 0.044); float a = heap(q), b = heap(q + to), b2 = heap(q + to * 0.35), body = smoothstep(0.0, 0.038, a); float lit = 0.62 * smoothstep(-0.05, 0.06, a - b) + 0.38 * smoothstep(-0.02, 0.026, a - b2); vec3 cloud = mix(vec3(0.44, 0.53, 0.68), vec3(1.0, 0.95, 0.85), lit); cloud = mix(cloud, vec3(0.62, 0.62, 0.68), 0.6 * smoothstep(0.37, 0.24, q.y)); c = mix(c, cloud, body * 0.97);
      // A few thin veils high up, not where the word stands.
      { vec2 v = vec2(round_ * 0.4 + beat * 0.0005, h * 1.7 + 0.16 * round_); float n = texture2D(grit, v * vec2(0.6, 1.5)).r * 0.6 + texture2D(grit, v * vec2(1.7, 4.6) + 0.37).r * 0.4, word = exp(-pow((round_ + 0.46) / 0.46, 4.0)); c = mix(c, vec3(0.86, 0.91, 0.96), 0.34 * smoothstep(0.52, 0.8, n) * smoothstep(0.12, 0.4, h) * (1.0 - 0.9 * word) * (1.0 - body)); } gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }` }), o = new THREE.Mesh(new THREE.SphereGeometry(60, 24, 14), m); o.renderOrder = -20; o.frustumCulled = false; return o;
}

const GAZE = V(), EYE = V(), FIRST = V();
export class Town {
  constructor(set) {
    const m = new Mason(); kerbs(m); school(m);
    shop(m, { x0: 1.72, x1: 4.95, z: WALL + 0.12, high: 2.62, wall: '#c9d6cf', trim: '#5f8f8a', stripes: ['#f5ead2', '#d98f5c'], roof: '#b8654a', door: 1, goods: ['#d7a441', '#a9452f', '#7d9a4e', '#e8dcc0', '#8a5b3d', '#c9713f'] });
    shop(m, { x0: 5.1, x1: 8.3, z: WALL + 0.02, high: 2.9, wall: '#e9c79a', trim: '#8a5a44', stripes: ['#f3ead6', '#7fa39a'], roof: '#a85d48', door: -1, goods: ['#c44a3a', '#e0b04a', '#6f8f5c', '#efe3c8', '#7a90a4'] });
    shop(m, { x0: -8.4, x1: -4.5, z: WALL + 0.06, high: 2.74, wall: '#dcb7a0', trim: '#7a6a8c', stripes: ['#f4ecd8', '#8fa86f'], roof: '#ad6148', door: 1, goods: ['#d9a23c', '#b5503a', '#86a05a', '#ece0c6', '#94694a'] });
    const T = { at: [], normal: [], color: [], uv: [], stir: [], index: [] };
    street(m, T, { crown, wood });
    // The trees over there: one by the gate, one between the shops, and the green behind the school.
    wood(m, [V(1.6, -0.1, -8.35), V(1.62, 0.9, -8.38), V(1.86, 1.8, -8.5), V(1.95, 2.6, -8.5)], 0.13, 0.07, '#7b6654'); wood(m, [V(1.86, 1.7, -8.5), V(2.45, 2.5, -8.5), V(2.95, 3.0, -8.7)], 0.07, 0.03, '#7b6654', 6, 4); wood(m, [V(1.86, 1.8, -8.5), V(1.55, 2.6, -8.4), V(1.2, 3.0, -8.6)], 0.06, 0.03, '#7b6654', 6, 4);
    crown(T, [[1.98, 3.5, -8.6, 0.98], [2.9, 3.4, -8.8, 0.85], [1.26, 3.3, -8.8, 0.7], [2.3, 4.2, -9.0, 0.85], [1.56, 3.95, -9.0, 0.66]], { thick: 150, card: 0.27, seed: 5, hue: '#d6e8a8', kinds: [0, 1] });
    wood(m, [V(-5.35, -0.1, -8.3), V(-5.3, 0.9, -8.3), V(-5.42, 1.5, -8.4), V(-5.35, 2.1, -8.4)], 0.11, 0.06, '#75604f'); crown(T, [[-5.35, 2.36, -8.5, 0.68], [-5.95, 2.26, -8.6, 0.56], [-4.88, 2.3, -8.7, 0.5], [-5.45, 2.66, -8.8, 0.44]], { thick: 190, card: 0.22, seed: 8, hue: '#b9d49a', kinds: [2, 3] });
    crown(T, [[-9.5, 2.6, -15.5, 2.2], [-6.6, 2.2, -16.5, 1.9], [-3.6, 2.4, -17.2, 1.9], [-0.6, 2.3, -17.6, 1.9], [2.4, 2.6, -17.2, 2.0], [5.0, 2.9, -16.8, 2.1], [8.4, 2.8, -16.4, 2.3], [12.4, 2.8, -15.4, 2.4], [-13.4, 2.8, -14.8, 2.4]], { thick: 22, card: 0.72, seed: 11, hue: '#a9c19a', kinds: [0, 1, 2, 3] });
    this.stuff = townStuff(); this.solid = quiet(new THREE.Mesh(m.done(), this.stuff), true, false); this.leaf = leafStuff(); this.green = quiet(new THREE.Mesh(shape(T.at, T.normal, T.index, { color: [T.color, 3], uv: [T.uv, 2], stir: [T.stir, 2] }), this.leaf), false, false);
    // Near, at the right edge: a neem of the footpath leans in, and its leaves throw their shade on the stones.
    const L = { at: [], normal: [], color: [], uv: [], stir: [], index: [] }, n = { at: [], normal: [], uv: [], index: [] }; for (const o of [trunk([V(3.76, -0.1, -1.9), V(3.72, 0.9, -1.92), V(3.6, 1.9, -1.86), V(3.5, 2.8, -1.8)], 0.17, 0.1), trunk([V(3.57, 2.3, -1.84), V(3.0, 3.0, -1.8), V(2.3, 3.35, -1.95)], 0.075, 0.022, 7, 6, 2.4), trunk([V(3.53, 2.5, -1.84), V(3.6, 3.3, -1.95), V(3.1, 3.9, -2.2)], 0.07, 0.02, 7, 5, 2.4)]) { const first = n.at.length / 3; for (const k of ['at', 'normal', 'uv']) n[k].push(...o[k]); n.index.push(...o.index.map((v) => v + first)); }
    crown(L, [[2.35, 3.42, -1.95, 0.5], [2.9, 3.3, -1.8, 0.55], [3.35, 3.6, -1.9, 0.6], [2.7, 3.85, -2.2, 0.55], [3.6, 3.2, -1.6, 0.5], [3.2, 4.2, -2.3, 0.6]], { thick: 210, card: 0.17, seed: 21, hue: '#c3d79a', kinds: [0, 1], front: false, floor: 0.7 });
    // Up beyond the picture stands the rest of the tree and its neighbour on the left: only their shade is seen, in soft spots.
    this.bark = barkStuff(); this.near = quiet(new THREE.Mesh(shape(n.at, n.normal, n.index, { round_: [n.uv, 2] }), this.bark), true, true); this.boughs = quiet(new THREE.Mesh(shape(L.at, L.normal, L.index, { color: [L.color, 3], uv: [L.uv, 2], stir: [L.stir, 2] }), this.leaf), false, true); this.boughs.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafSheet(), alphaTest: 0.42 });
    this.sky = quiet(sky());
    this.wings = [-1, 1].map((s) => { const w = new Mason(); row(w, s); const o = quiet(new THREE.Mesh(w.done(), this.stuff), true, false); o.visible = false; o.userData.side = s; return o; });
    for (const o of [this.sky, this.solid, this.green, this.near, this.boughs, ...this.wings]) { o.frustumCulled = false; o.layers.enable(STANDS); set.add(o); }
  }
  /** The two rows of houses along the road stand beside the picture: each is drawn only when the head turns that way. */
  turn(camera, worn) {
    camera.getWorldDirection(GAZE); camera.getWorldPosition(EYE); const steep = Math.abs(GAZE.y) > 0.42, wide = Math.max(0.96, worn ? 0 /* the lens of a headset shows less than this to each side */ : Math.atan(Math.tan((camera.fov ?? 75) * Math.PI / 360) * (camera.aspect ?? 1)) || 0) + 0.035, yaw = Math.atan2(GAZE.x, -GAZE.z);
    for (const o of this.wings) { FIRST.set(o.userData.side * ROW, 1, WALL - 0.5); o.parent.localToWorld(FIRST).sub(EYE); const last = o.userData.side * Math.PI / 2, a = Math.atan2(FIRST.x, -FIRST.z) - yaw, b = last - yaw, off = Math.min(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), Math.abs(Math.atan2(Math.sin(b), Math.cos(b)))); o.visible = steep || off < wide; }
  }
  remove() { this.stuff.dispose(); this.bark.dispose(); this.leaf.dispose(); this.boughs.customDepthMaterial.dispose(); }
}
export { lumps, smooth };
