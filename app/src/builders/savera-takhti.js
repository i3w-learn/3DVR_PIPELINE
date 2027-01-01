/**
 * The notice board of "Sight words" (savera.js): old planks painted green, a frame of wood, two ropes round a bough; and what is printed on it, large, in the letters of
 * savera-akshar.js. Always at the same place before the child. Every word lights as it is said; a word that has left the board leaves its shape in the paint. On
 * a second plank below stands the other half of the ten words (first and last step). (takhti: board.) Registers nothing.
 */
import { BRUSH, Chhapa, ink, line, measure, thos } from './savera-akshar.js';
import { Chunai, METAL, PLAIN, PLASTER, WOOD, of } from './savera-imarat.js';
import { clamp01, mix, quiet, shady, smooth, some } from './savera-stuff.js';

/** The board in its own metres: half as wide, half as high; how large an em is on it, and on the plank of the ten words. */
export const HALF = [1.625, 0.196], EM = 0.286, EMS = 0.335;
const GREEN = '#1d4a42', MOST = 12, CREAM = new THREE.Color('#f1e6c9'), GOLD = new THREE.Color('#ffc02e');

const print = (map) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { map: { value: map }, lit: { value: new Float32Array(MOST) }, out: { value: new Float32Array(MOST) }, born: { value: new Float32Array(MOST) }, cream: { value: CREAM }, gold: { value: GOLD }, clear: { value: 1 } },
  vertexShader: `attribute float slot; attribute vec3 mid; uniform float lit[${MOST}]; uniform float out0[${MOST}]; uniform float born[${MOST}]; varying vec2 vUv; varying vec3 vHow; varying vec2 vAt;
void main() { int i = int(slot + 0.5); vUv = uv; vHow = vec3(lit[i], out0[i], born[i]); vec3 p = position; float k = (1.0 + 0.07 * lit[i] * (1.0 - out0[i])) * mix(0.6, 1.0, born[i]); p.xy = mid.xy + (p.xy - mid.xy) * k; vAt = p.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`.replace(/out0/g, 'gone'),
  fragmentShader: `precision highp float; varying vec2 vUv; varying vec3 vHow; varying vec2 vAt; uniform sampler2D map; uniform vec3 cream; uniform vec3 gold; uniform float clear;
float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1.0, 0.0)), f.x), mix(dice(i + vec2(0.0, 1.0)), dice(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() { float d = texture2D(map, vUv).r - 0.5, w = max(fwidth(d), 0.004), grain = soft(vAt * vec2(26.0, 190.0)) * 0.6 + soft(vAt * vec2(70.0, 60.0)) * 0.4; float in0 = smoothstep(-w, w, d - 0.012 * smoothstep(0.62, 0.9, grain)), worn = 1.0 - 0.20 * smoothstep(0.66, 0.92, grain);
  vec3 c = mix(cream * mix(0.90, 1.0, soft(vAt * 9.0)), gold, vHow.x); float a = in0 * mix(worn, 1.0, vHow.x), halo = vHow.x * 0.62 * smoothstep(-0.46, -0.02, d) * (1.0 - in0); vec3 on = mix(vec3(1.0, 0.70, 0.16), c, in0); float all = max(a, halo * halo * 1.4);
  /* the empty shape: the bare dark wood, a thin light edge below */ float under = smoothstep(-w, w, texture2D(map, vUv + vec2(0.0, 0.0035)).r - 0.5), rim = clamp(in0 - under, 0.0, 1.0); vec3 bare = mix(vec3(0.012, 0.035, 0.030), vec3(0.36, 0.55, 0.47), rim * 0.8) * mix(1.0, 1.2, grain); float hole = max(in0, 0.0) * 0.86;
  c = mix(on, bare, vHow.y); a = mix(all, hole, vHow.y) * vHow.z * clear; if (a < 0.004) discard; gl_FragColor = vec4(c, a);\n#include <colorspace_fragment>\n}` });

/** A line of print: one mesh, a sheet for every word, each with its own light. */
export class Likha {
  constructor(on, chhapa, text, em, { gap } = {}) {
    const L = line(text, gap), P = [], U = [], S = [], M = [], I = []; this.em = em; this.wide = L.all * em; this.words = L.words.map((w) => { const [, , b, t] = ink(w.word); return { ...w, at: [(w.x - L.all / 2) * em, 0], mid: [(w.x + w.wide / 2 - L.all / 2) * em, ((b + t) / 2) * em] }; });
    this.words.forEach((w, n) => { const { uv, box } = chhapa.cell(w.word), k = P.length / 3; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(w.at[0] + mix(box[0], box[2], a) * em, mix(box[1], box[3], b) * em, 0); U.push(uv[0] + uv[2] * a, uv[1] + uv[3] * b); S.push(n); M.push(...w.mid, 0); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('slot', new THREE.Float32BufferAttribute(S, 1)); g.setAttribute('mid', new THREE.Float32BufferAttribute(M, 3)); g.setIndex(I); const m = print(chhapa.map); m.uniforms.gone = m.uniforms.out; this.mesh = quiet(new THREE.Mesh(g, m)); this.mesh.renderOrder = 4; this.mesh.visible = false; on.add(this.mesh); this.u = m.uniforms; this.set({});
  }
  /** `lit(n)`, `out(n)`, `born(n)`: how word n is, 0 to 1. */
  set({ lit = () => 0, out = () => 0, born = () => 1, clear = 1 }) { for (let n = 0; n < this.words.length; n += 1) { this.u.lit.value[n] = clamp01(lit(n)); this.u.out.value[n] = clamp01(out(n)); this.u.born.value[n] = clamp01(born(n)); } this.u.clear.value = clear; this.mesh.visible = clear > 0.004; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

export class Takhti {
  /** `steps`: what each step has on the board; `ten`: the ten little words. */
  constructor(root, stuff, chhapa, { title, lines, ten, leaves }) {
    const g = this.group = new THREE.Group(); g.name = 'savera-takhti'; root.add(g); const [W, H] = HALF, FRAME = of('#8a6238', WOOD, 0.8), RAIL = of('#8a6238', WOOD, 0.8, { turn: true }), PAINT = of(GREEN, PLASTER, 0.86), NAIL = of('#3a3026', METAL, 0.5), ROPE = of('#b79a62', PLAIN, 1);
    const board = (b, h, planks, up) => { b.box(0, -h, -0.012, 2 * W - 0.03, 2 * h, 0.022, PAINT, { ao: [0.94, 1] }); void planks; b.box(0, -h, -0.026, 2 * W - 0.04, 2 * h, 0.008, of('#0c1f1b', PLAIN, 1), {}); for (const s of [-1, 1]) { b.box(0, s > 0 ? h : -h - 0.030, -0.004, 2 * W + 0.05, 0.030, 0.044, RAIL, { ao: [0.9, 1] }); b.box(s * (W + 0.008), -h, -0.004, 0.034, 2 * h, 0.042, FRAME, {}); for (const e of [-1, 1]) b.at([s * (W + 0.006), e * (h - 0.02), 0.0175], 0, () => b.disc(0, 0, 0.0005, 0.008, NAIL, { n: 8 })); if (up) b.tube([[s * W * 0.72, h + 0.015, 0.0], [s * W * 0.72, h + up, 0.0]], 0.017, ROPE, { n: 6 }); } };
    const make = (h, planks, up) => { const b = new Chunai(); board(b, h, planks, up); const m = b.mesh(stuff, 'savera-board'); m.receiveShadow = m.userData.receiveShadow = false; return m; }; this.top = new THREE.Group(); this.top.add(make(H, 3, 0)); g.add(this.top); /* a bough goes across the picture, both ropes hang from it: short on a screen, so that one sees what carries the board; longer round the head of who wears a headset */ this.ropes = new THREE.Group(); { const b = new Chunai(); for (const s of [-1, 1]) { b.tube([[s * W * 0.72, 0, 0], [s * W * 0.72, 1, 0]], 0.017, ROPE, { n: 7 }); } const m = quiet(b.mesh(stuff, 'savera-ropes')); this.ropes.add(m); } this.ropes.position.y = H + 0.012; this.top.add(this.ropes);
    this.bough = new THREE.Group(); this.top.add(this.bough); const line = (k) => [mix(-5.2, 5.2, k), 0.018 * Math.sin(k * 23) + 0.012 * Math.sin(k * 51), -0.02 + 0.03 * Math.sin(k * 11)], thick = (k) => mix(0.062, 0.036, k) * (1 + 0.10 * Math.sin(k * 47)); { const b = new Chunai(), n = 40; b.tube(Array.from({ length: n + 1 }, (_, i) => line(i / n)), thick, of('#6d5138', WOOD, 1), { n: 9 }); for (const s of [-1, 1]) for (let j = 0; j < 3; j += 1) { const x = s * W * 0.72 + (j - 1) * 0.034, k = (x + 5.2) / 10.4, [, y, z] = line(k), r = thick(k) + 0.012; b.tube(Array.from({ length: 13 }, (_, i) => [x, y + r * Math.cos((i / 12) * 6.283), z + r * Math.sin((i / 12) * 6.283)]), 0.016, ROPE, { n: 6 }); } this.bough.add(quiet(b.mesh(stuff, 'savera-bough'))); if (leaves) { this.ends = leaves(line, 46, (k) => (k < 0.5 ? mix(0.18, 0.325, k * 2) : mix(0.685, 0.80, k * 2 - 1))); this.middle = leaves(line, 60, (k) => mix(0.2, 0.8, k)); this.bough.add(this.ends, this.middle); } } this.low = new THREE.Group(); this.low.add(make(H, 3, 0.09)); g.add(this.low); this.low.visible = false;
    const on = (group, text, em, more) => { const l = new Likha(group, chhapa, text, em, more); l.mesh.position.set(0, -0.238 * em - 0.012, 0.004); return l; }; this.title = on(this.top, title, 0.36, { gap: 0.40 }); this.lines = lines.map((t) => (t ? on(this.top, t, EM) : null)); this.rows = [on(this.top, ten.slice(0, 5).join(' '), EMS, { gap: 0.72 }), on(this.low, ten.slice(5).join(' '), EMS, { gap: 0.62 })]; void some; void shady;
  }
  /** `at`: the middle of the board before the child, `size`: 1 is as built. `step`: which line; `low`: how far the second plank has come down. */
  stand([x, y, z], size, sway = 0, up = 1.0) { this.ropes.scale.y = up; this.bough.position.y = HALF[1] + 0.012 + up; if (this.middle) this.middle.visible = up > 0.5; this.group.position.set(x, y, z); this.group.scale.setScalar(size); this.top.rotation.z = 0; this.top.rotation.x = sway; }
  second(k, sway = 0) { this.low.visible = k > 0.002; const e = smooth(k); this.low.position.set(0, mix(-0.1, -(2 * HALF[1] + 0.075), e), -0.006); this.low.rotation.x = -1.35 * (1 - e) + sway; }
  hush() { for (const l of [this.title, ...this.lines, ...this.rows]) if (l) l.mesh.visible = false; }
  /** Where word `n` of a line begins on its base line, before the child, and how large an em is there. */
  of(l, n) { const v = new THREE.Vector3(l.words[n].at[0], 0, 0.006); l.mesh.updateWorldMatrix(true, false); l.mesh.localToWorld(v); this.group.parent.worldToLocal(v); return { at: v.toArray(), em: l.em * this.group.scale.x }; }
  remove() { for (const l of [this.title, ...this.lines, ...this.rows]) l?.remove(); this.group.traverse((m) => m.geometry?.dispose()); }
}

/* -------------------------------------------------------------------------------- the word that grows -- */
/** Painted wood, a little uneven, lit by the morning; it never sinks into its own shade. */
function paint(colour, own) {
  const m = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.62, metalness: 0, envMapIntensity: 0.35, emissive: colour, emissiveIntensity: 0.10 }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOwn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOwn; float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1.0, 0.0)), f.x), mix(dice(i + vec2(0.0, 1.0)), dice(i + vec2(1.0, 1.0)), f.x), f.y); }').replace('#include <color_fragment>', '#include <color_fragment>\n{ float g = soft(vOwn.xy * vec2(16.0, 90.0) + vOwn.z * 9.0) * 0.6 + soft(vOwn.xy * 14.0) * 0.4; diffuseColor.rgb *= mix(0.95, 1.02, g); diffuseColor.rgb *= mix(0.80, 1.0, smoothstep(-0.05, 0.03, vOwn.z)); }'); }; m.customProgramCacheKey = () => `savera-paint-${own}`; return m;
}
const shapes = new Map();
const cut = (c, edge) => { const k = c + edge; if (!shapes.has(k)) shapes.set(k, edge ? thos(c, BRUSH / 2 + 0.020, 0.034, 10) : thos(c)); return shapes.get(k); };
export class Bada {
  constructor(root, words) {
    this.group = new THREE.Group(); this.group.name = 'savera-word'; root.add(this.group); this.gold = paint('#ee7e00', 1); this.edge = paint('#ecd7a2', 2); this.edge.emissiveIntensity = 0.12; this.words = words.map((w) => { const g = new THREE.Group(), at = measure(w).at, [l, r, b, t] = ink(w); g.visible = false; const letters = [...w].map((c, i) => { const o = new THREE.Group(), back = quiet(new THREE.Mesh(cut(c, true), this.edge)), face = quiet(new THREE.Mesh(cut(c, false), this.gold)); back.position.z = -0.010; o.add(back, face); o.position.x = at[i]; g.add(o); return o; }); this.group.add(g); return { word: w, g, letters, at, box: [l, r, b, t] }; });
  }
  /** Word `n`: `k` 0 on the board (`from`: { at, em }) to 1 before the child (`to`: the middle [x, y, z] and the box [wide, high, most em]); `hop(i)`: how high letter i jumps, in ems. */
  show(n, k = 0, from = null, to = null, hop = null) {
    this.words.forEach((w, i) => { w.g.visible = i === n && k > 0.0005; }); if (n < 0 || k <= 0.0005) return; const w = this.words[n], [l, r, b, t] = w.box, em = Math.min(to.box[0] / (r - l), to.box[1] / (t - b), to.box[2]), end = [to.at[0] - ((l + r) / 2) * em, to.at[1] - ((b + t) / 2) * em, to.at[2]], e = smooth(k), size = from.em * (em / from.em) ** e, p = from.at.map((v, q) => mix(v, end[q], q ? e : smooth((e - 0.12) / 0.88))); p[2] += 0.10 * Math.sin(Math.PI * e) + 0.13 * smooth(e / 0.05) * (1 - smooth((e - 0.4) / 0.6)); /* its depth runs along the child's own look, so that the light rim is as wide on every side */ const deep = size * mix(0.12, 1, e), M = w.g.matrix; w.g.matrixAutoUpdate = false; M.set(size, 0, (-(p[0] + ((l + r) / 2) * size) / -p[2]) * deep * 0.72, p[0], 0, size, ((1.15 - p[1] - ((b + t) / 2) * size) / -p[2]) * deep * 0.72, p[1], 0, 0, deep, p[2], 0, 0, 0, 1); w.g.matrixWorldNeedsUpdate = true;
    w.letters.forEach((o, i) => { const h = hop?.(i) ?? { up: 0, turn: 0 }; o.position.set(w.at[i], h.up, 0); o.rotation.y = 0; o.rotation.z = h.turn; }); this.em = size; this.mid = [p[0] + ((l + r) / 2) * size, p[1] + ((b + t) / 2) * size, p[2]];
  }
  remove() { for (const m of [this.gold, this.edge]) m.dispose(); for (const g of shapes.values()) g.dispose(); shapes.clear(); this.group.removeFromParent(); }
}
export { Chhapa };
