/**
 * THE PRINT of "Simple sentences" (baoli.js): one line of thick sandstone letters that stand on the beam of the old gate.
 *
 * Every letter is made here from the strokes a child learns to write: one-storey a, capital I with its bars, a plain t. A stroke is a line with a round pen;
 * how far each place is from the nearest line gives the outline, and the outline gives a solid letter with a broken edge that takes the light.
 *
 * The capital is of gold and the full stop is a round red stone; both are nets of their own, for they are what is taught. Each word is one net, so it can
 * stand up, light and hop by itself. Registers nothing.
 */
import { TAU, U, V, clamp01, mix, quiet, shape, smooth, soften } from './baoli-stuff.js';

const PEN = 0.108, arc = (x, y, rx, ry, a, b, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * Math.PI) / 180; return [x + rx * Math.cos(t), y + ry * Math.sin(t)]; });
const T = 1.50, X = 0.892, L = 0.108; // where the middle of the pen goes: at the top of a tall letter, of a small one, on the line
const bowl = arc(0.47, 0.5, 0.362, 0.392, 0, 360, 28), hump = (x, r) => [...arc(x + r, 0.57, r, 0.322, 180, 0, 12), [x + 2 * r, L]];
/** Each letter: how wide it is, and its strokes. */
const LETTERS = {
  a: [0.94, bowl, [[0.832, X], [0.832, L]]], b: [0.94, [[0.108, T], [0.108, L]], bowl], c: [0.80, arc(0.47, 0.5, 0.362, 0.392, 48, 312, 20)], d: [0.94, bowl, [[0.832, T], [0.832, L]]],
  e: [0.94, [[0.108, 0.5], [0.832, 0.5]], arc(0.47, 0.5, 0.362, 0.392, 0, 316, 24)], g: [0.94, bowl, [[0.832, X], [0.832, -0.12], ...arc(0.47, -0.12, 0.362, 0.27, 0, -150, 12)]],
  h: [0.86, [[0.108, T], [0.108, L]], hump(0.108, 0.318)], i: [0.22, [[0.108, X], [0.108, L]], [[0.108, 1.30], [0.108, 1.301]]], k: [0.80, [[0.108, T], [0.108, L]], [[0.66, X], [0.13, 0.42]], [[0.34, 0.58], [0.69, L]]], l: [0.22, [[0.108, T], [0.108, L]]],
  m: [1.24, [[0.108, X], [0.108, L]], hump(0.108, 0.255), hump(0.618, 0.255)], n: [0.86, [[0.108, X], [0.108, L]], hump(0.108, 0.318)], o: [0.94, bowl], p: [0.94, [[0.108, X], [0.108, -0.40]], bowl],
  r: [0.60, [[0.108, X], [0.108, L]], arc(0.41, 0.56, 0.302, 0.332, 180, 62, 10)], s: [0.72, [...arc(0.36, 0.695, 0.235, 0.197, 28, 270, 16), ...arc(0.36, 0.305, 0.252, 0.197, 90, -152, 16).slice(1)]],
  t: [0.60, [[0.29, 1.28], [0.29, 0.34], ...arc(0.50, 0.34, 0.21, 0.232, 180, 285, 8)], [[0.07, X], [0.53, X]]], u: [0.86, [[0.108, X], [0.108, 0.43], ...arc(0.426, 0.43, 0.318, 0.322, 180, 360, 12)], [[0.744, X], [0.744, L]]],
  w: [1.16, [[0.10, X], [0.34, L], [0.58, 0.80], [0.82, L], [1.06, X]]], y: [0.84, [[0.10, X], [0.42, L + 0.02]], [[0.74, X], [0.24, -0.40]]],
  T: [1.10, [[0.10, T], [1.00, T]], [[0.55, T], [0.55, L]]], I: [0.74, [[0.12, T], [0.62, T]], [[0.12, L], [0.62, L]], [[0.37, T], [0.37, L]]], W: [1.62, [[0.10, T], [0.44, L], [0.81, 1.18], [1.18, L], [1.52, T]]],
};
const GAP = 0.185, SPACE = 0.66;

const nets = new Map();
/** One letter as places, directions and corners; its foot on 0, x-height 1, `DEEP` thick, its face at z = 0. */
const DEEP = 0.20, EDGE = 0.052;
function letter(ch) {
  if (nets.has(ch)) return nets.get(ch); const [wide, ...lines] = LETTERS[ch], legs = []; for (const l of lines) for (let i = 0; i < l.length - 1; i += 1) legs.push([...l[i], ...l[i + 1]]);
  const far = (x, y) => { let d = 9; for (const [ax, ay, bx, by] of legs) { const ux = bx - ax, uy = by - ay, k = clamp01(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1)), q = Math.hypot(x - ax - ux * k, y - ay - uy * k); if (q < d) d = q; } return d - (ch === 'i' && y > 1.09 ? PEN * 1.16 : PEN); };
  // The outline: squares walked over, each side that the rim crosses joined to the next.
  const S = 0.036, x0 = -0.09, y0 = -0.63, W = Math.ceil((wide + 0.2) / S), H = Math.ceil(2.36 / S), D = new Float32Array((W + 1) * (H + 1)); for (let j = 0; j <= H; j += 1) for (let i = 0; i <= W; i += 1) D[j * (W + 1) + i] = far(x0 + i * S, y0 + j * S);
  const at = (i, j) => D[j * (W + 1) + i], next = new Map(), place = new Map(), key = (i, j, up) => (j * (W + 1) + i) * 2 + up, cut = (i, j, up) => { const k = key(i, j, up); if (!place.has(k)) { const a = at(i, j), b = up ? at(i, j + 1) : at(i + 1, j), q = a / (a - b); place.set(k, [x0 + (i + (up ? 0 : q)) * S, y0 + (j + (up ? q : 0)) * S]); } return k; };
  for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const a = at(i, j) < 0, b = at(i + 1, j) < 0, c = at(i + 1, j + 1) < 0, d = at(i, j + 1) < 0, n = (a ? 1 : 0) | (b ? 2 : 0) | (c ? 4 : 0) | (d ? 8 : 0); if (!n || n === 15) continue; const B = () => cut(i, j, 0), R = () => cut(i + 1, j, 1), O = () => cut(i, j + 1, 0), E = () => cut(i, j, 1), go = (p, q) => next.set(p, q); /* the letter always on the left hand */ switch (n) { case 1: go(B(), E()); break; case 2: go(R(), B()); break; case 3: go(R(), E()); break; case 4: go(O(), R()); break; case 5: go(O(), E()); go(B(), R()); break; case 6: go(O(), B()); break; case 7: go(O(), E()); break; case 8: go(E(), O()); break; case 9: go(B(), O()); break; case 10: go(E(), B()); go(R(), O()); break; case 11: go(R(), O()); break; case 12: go(E(), R()); break; case 13: go(B(), R()); break; default: go(E(), B()); } }
  const out = (x, y) => { const e = 0.004, a = far(x + e, y) - far(x - e, y), b = far(x, y + e) - far(x, y - e), l = Math.hypot(a, b) || 1; return [a / l, b / l]; }, rings = []; while (next.size) { const first = next.keys().next().value, ring = []; let k = first; while (next.has(k)) { const p = place.get(k), q = next.get(k); next.delete(k); ring.push(p); k = q; } if (ring.length > 6) rings.push(ring); }
  /** Only as many corners as the bow needs. */
  const thin = (r) => { for (let n = 0; n < 2; n += 1) r = r.map((p) => { const [gx, gy] = out(...p), d = far(...p); return [p[0] - gx * d, p[1] - gy * d]; }); const keep = [r[0]]; let from = 0; for (let i = 2; i <= r.length; i += 1) { const a = r[from], b = r[i % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let bad = l > 0.62; for (let q = from + 1; q < i && !bad; q += 1) { const p = r[q]; if (Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / l > 0.0042) bad = true; } if (bad) { keep.push(r[i - 1]); from = i - 1; } } return keep; };
  const P = [], N = [], I = [], front = [], holes = [], add = (x, y, z, n) => { P.push(x, y, z); N.push(...n); return P.length / 3 - 1; }; const loops = rings.map((r) => thin(r)).sort((a, b) => Math.abs(THREE.ShapeUtils.area(b.map((p) => new THREE.Vector2(...p)))) - Math.abs(THREE.ShapeUtils.area(a.map((p) => new THREE.Vector2(...p)))));
  const outers = loops.filter((l) => THREE.ShapeUtils.area(l.map((p) => new THREE.Vector2(...p))) > 0), inner = loops.filter((l) => !outers.includes(l)); void front; void holes;
  const inside = (l) => l.map(([x, y]) => { const [gx, gy] = out(x, y); return new THREE.Vector2(x - gx * EDGE, y - gy * EDGE); }); outers.forEach((o, q) => { const c = inside(o), h = q ? [] : inner.map(inside), all = [...c, ...h.flat()], base = P.length / 3; for (const p of all) add(p.x, p.y, 0, [0, 0, 1]); for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(c, h)) I.push(base + a, base + b, base + d); });
  for (const l of loops) { const o = P.length / 3, m = l.length; for (const [x, y] of l) { const [gx, gy] = out(x, y), s = Math.SQRT1_2; add(x - gx * EDGE, y - gy * EDGE, 0, [gx * 0.35, gy * 0.35, 0.94]); add(x, y, -EDGE, [gx * 0.94, gy * 0.94, 0.35]); add(x, y, -DEEP, [gx, gy, 0]); void s; } for (let i = 0; i < m; i += 1) { const a = o + i * 3, b = o + ((i + 1) % m) * 3; I.push(a, a + 1, b, b, a + 1, b + 1, a + 1, a + 2, b + 1, b + 1, a + 2, b + 2); } }
  const made = { wide, P, N, I }; nets.set(ch, made); return made;
}
/** A word as one geometry; `x0` where it begins. Gives also how far it goes. */
export function word(text, size) {
  const P = [], N = [], I = []; let x = 0; for (const ch of text) { const l = letter(ch), o = P.length / 3; for (let i = 0; i < l.P.length; i += 3) P.push((l.P[i] + x) * size, l.P[i + 1] * size, l.P[i + 2] * size); N.push(...l.N); for (const i of l.I) I.push(o + i); x += l.wide + GAP; } return { wide: (x - GAP) * size, geometry: shape(P, N, I) };
}

/** How wide a word is, where a small letter is 1 high. */
export const wideOf = (text) => [...text].reduce((t, ch) => t + LETTERS[ch][0] + GAP, -GAP);
/** The same letters written flat on a card: the word's middle at (x, y), a small letter `size` high. */
export function pen(c, text, x, y, size, hue = '#3c2314') { let at = x - (wideOf(text) * size) / 2; const tall = /[A-Zbdhklt]/.test(text) ? T : X, low = /[gpy]/.test(text) ? -0.4 : 0, foot = y + ((tall + low) / 2) * size; c.strokeStyle = hue; c.lineWidth = PEN * 2.1 * size; c.lineCap = c.lineJoin = 'round'; for (const ch of text) { const [wide, ...lines] = LETTERS[ch]; for (const l of lines) { c.beginPath(); l.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](at + a * size, foot - b * size)); c.stroke(); } at += (wide + GAP) * size; } }

/** Pale sandstone, gold, or red stone; `lit` 0 to 1: how much it shines of itself. */
export function stuff({ hue, glow, rough = 0.82, metal = 0, stone = 1 }, map) {
  const m = new THREE.MeshStandardMaterial({ color: hue, roughness: rough, metalness: metal, envMapIntensity: metal ? 1.5 : 0.5 }), u = m.userData.u = { lit: { value: 0 }, dim: { value: 0 }, glowHue: { value: new THREE.Color(glow) }, stoneMap: { value: map }, stony: { value: stone } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOwn; varying vec3 vWay;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vOwn = position; vWay = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOwn; varying vec3 vWay; uniform float lit; uniform float dim; uniform float stony; uniform vec3 glowHue; uniform sampler2D stoneMap;')
      .replace('#include <map_fragment>', 'vec3 grain_ = texture2D(stoneMap, (abs(vWay.z) > 0.5 ? vOwn.xy : vOwn.zy + 0.4) * 0.9).rgb; diffuseColor.rgb *= mix(vec3(1.0), grain_ / vec3(0.80, 0.62, 0.43), 0.55 * stony); diffuseColor.rgb = mix(diffuseColor.rgb, glowHue, 0.90 * lit); diffuseColor.rgb *= 1.0 - 0.45 * dim;')
      .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, glowHue * (0.80 + 0.20 * max(normal.z, 0.0)), 0.85 * lit);\n#include <opaque_fragment>'); soften(s); };
  m.customProgramCacheKey = () => 'baoli-print'; return m;
}

/** Where the line stands: the middle of its foot, how high a small letter is (metres). */
export const LINE = { y: 2.86, z: -3.068, size: 0.385 };
const CREAM = { hue: '#fbeed2', glow: '#ffe07a' }, GOLD = { hue: '#e9a21f', glow: '#ffcf4a', rough: 0.34, metal: 0.55, stone: 0.25 }, RED = { hue: '#c81d1a', glow: '#f2382a', rough: 0.52, stone: 0.2 };

export class Print {
  /** `lines`: the sentences, each a list of words; the first letter of the first is the capital. */
  constructor(on, lines, map) {
    this.group = new THREE.Group(); this.group.position.set(0, LINE.y, LINE.z); on.add(this.group); const S = LINE.size; this.map = map;
    this.words = Array.from({ length: 5 }, () => stuff(CREAM, map)); this.gold = stuff(GOLD, map); this.red = stuff(RED, map); this.rim = new THREE.MeshStandardMaterial({ color: '#f7e7c4', roughness: 0.6 });
    this.lines = lines.map((list) => { const g = new THREE.Group(); let x = 0; const parts = []; list.forEach((text, i) => { const cap = i === 0 ? word(text[0], S) : null, rest = text.slice(cap ? 1 : 0), w = { i, x, group: new THREE.Group() }; g.add(w.group); w.group.position.x = x; let own = 0; if (cap) { w.cap = quiet(new THREE.Mesh(cap.geometry, this.gold), true, true); w.group.add(w.cap); own = cap.wide; } if (rest) { const r = word(rest, S), at = cap ? own + GAP * S : 0; w.mesh = quiet(new THREE.Mesh(r.geometry, this.words[i]), true, true); w.mesh.position.x = at; w.group.add(w.mesh); own = at + r.wide; } w.wide = own; parts.push(w); x += own + SPACE * S; });
      const wide = x - SPACE * S + 0.62 * S; g.position.x = -wide / 2; g.visible = false; this.group.add(g); return { group: g, parts, wide, stop: [wide / 2 - 0.19 * S, 0.215 * S, -0.09] }; });
    const ball = new THREE.SphereGeometry(1, 20, 14), ring = new THREE.TorusGeometry(1.0, 0.13, 8, 24); this.stop = new THREE.Group(); this.stopR = 0.215 * S; this.stone = quiet(new THREE.Mesh(ball, this.red), true, true); this.stone.scale.set(1, 1, 0.8); const band = quiet(new THREE.Mesh(ring, this.rim), true, false); band.position.z = -0.12; this.stop.add(this.stone, band); this.group.add(this.stop);
    { /* the hand of light under the words */ const m = this.beam = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 }, hue: { value: new THREE.Color('#ffd36a') } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vUv; uniform float k; uniform vec3 hue; void main() { float x = 1.0 - smoothstep(0.55, 1.0, abs(vUv.x)), y = 1.0 - smoothstep(0.0, 1.0, abs(vUv.y)); gl_FragColor = vec4(hue, k * x * y * y); }' }))); m.renderOrder = 5; this.group.add(m); }
  }
  /**
   * `line`: which sentence, or -1; for each word `up` 0 to 1 (it lies on the beam or stands), `lit`, `hop`; `stop`: { at: [x, y, z] from its own place, r } or null; `cap`: how
   * much the capital glows; `beam`: { x0, x1, k }.
   */
  show({ line = -1, words = [], stop = null, cap = 0, red = 0, beam = null, dim = 0, sink = 0 }) {
    this.lines.forEach((l, i) => { l.group.visible = i === line; }); const l = this.lines[line]; this.stop.visible = !!(l && stop); this.beam.visible = !!(l && beam && beam.k > 0.01); if (!l) return; this.group.position.y = LINE.y - sink;
    for (const p of l.parts) { const w = words[p.i] ?? { up: 0 }, k = w.up ?? 0; p.group.visible = k > 0.01; p.group.rotation.x = -1.52 * (1 - k); p.group.position.y = LINE.size * 0.26 * (w.hop ?? 0); const u = this.words[p.i].userData.u; u.lit.value = w.lit ?? 0; u.dim.value = dim; if (p.cap) p.cap.position.y = LINE.size * 0.30 * (w.capHop ?? 0); }
    this.gold.userData.u.lit.value = Math.max(cap, 0.8 * (words[0]?.lit ?? 0)); this.gold.userData.u.dim.value = dim; this.red.userData.u.lit.value = red;
    if (stop) { const [x, y, z] = l.stop, q = stop.at ?? [0, 0, 0], r = this.stopR * (stop.r ?? 1); this.stop.position.set(x + q[0], y + q[1], z + q[2] + 0.02); this.stop.scale.set(r, r * (1 - 0.22 * (stop.flat ?? 0)), r); this.stop.rotation.z = -(stop.roll ?? 0); }
    if (this.beam.visible) { const o = l.group.position.x, a = o + beam.x0, b = o + beam.x1; this.beam.position.set((a + b) / 2, -0.055, -0.014); this.beam.scale.set(b - a + 0.34, 0.13, 1); this.beam.material.uniforms.k.value = beam.k; }
  }
  /** From where to where a word goes, in the line's own metres. */
  span(line, i) { const p = this.lines[line].parts[i]; return [p.x, p.x + p.wide]; }
  /** A capital by itself, for the lesson of step 3. */
  static alone(ch, size, map) { const w = word(ch, size), m = quiet(new THREE.Mesh(w.geometry, stuff(GOLD, map)), true, true); m.userData.wide = w.wide; return m; }
  remove() { for (const m of [...this.words, this.gold, this.red, this.rim]) m.dispose(); }
}
void TAU; void U; void V; void mix; void smooth;
