/**
 * The dial of the clock tower in "What time is it? O'clock" (samay.js): cream enamel with a painted lotus, twelve black numbers
 * that can light up one by one, a deep red SHORT hand and a deep blue LONG one, brass round it all. The hands are set from
 * samay-hours.js alone. Both hands end before the numbers, so the number a hand points to is always seen whole.
 *
 * `Dial` is the great one, `little` a small one for a card of the game: the same shapes, the same sums. Registers nothing.
 */
import { angle, longHand, shortHand } from './samay-hours.js';
import { handShape, loadDigits, numberShapes, seat } from './samay-ank.js';
import { front } from './samay-mistri.js';
import { TAU, V, mix, numbers, patch, quiet, shady, smooth } from './samay-stuff.js';

export const RED = '#93040c', BLUE = '#08288a', INK = '#15120f', CREAM = '#f3e8cf', BRASS = '#d3a045';
/** All measures of the great dial, in metres: where the numbers stand, where the hands end. */
export const M = { number: 0.862, tall: 0.24, face: 1.09, rim: 1.215, long: 0.685, short: 0.455 };
const SHORT = { long: M.short, tail: 0.17, neck: 0.036, head: 0.235, wide: 0.088, eye: 0.085 }, LONG = { long: M.long, tail: 0.22, neck: 0.024, head: 0.215, wide: 0.050, eye: 0.066 };

/** Glow behind the numbers and round the hands: how much each gets, and of what colour, comes in as numbers. */
const GLOW = {
  vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 at; uniform float lit[12], power; uniform vec4 heat, sweep; uniform vec3 red, blue, gold; uniform vec2 reach;
float bar(vec2 p, float turn, float from, float to) { vec2 d = vec2(sin(turn), cos(turn)); float l = clamp(dot(p, d), -from, to); return length(p - d * l); }
void main() { float r = length(at), a = atan(at.x, at.y); vec4 c = vec4(0.0);
  float n = floor(a / 0.5235988 + 0.5), k = lit[int(mod(n + 11.5, 12.0))]; vec2 m = vec2(sin(n * 0.5235988), cos(n * 0.5235988)) * ${M.number.toFixed(3)}; float q = length((at - m) / vec2(0.205, 0.185)); c = vec4(gold, 1.0) * k * (0.95 * smoothstep(1.0, 0.55, q) + 0.35 * smoothstep(1.35, 0.8, q) * step(0.0, 1.35 - q));
  vec2 h = heat.xy; float s = bar(at, sweep.x, 0.10, reach.x - 0.07), l = bar(at, sweep.y, 0.10, reach.y - 0.06); float ks = h.x * exp(-pow(max(s - 0.05, 0.0) / 0.058, 1.35)), kl = h.y * exp(-pow(max(l - 0.03, 0.0) / 0.052, 1.35)); c = mix(c, vec4(mix(red, vec3(1.0, 0.52, 0.32), 0.45), 1.0), 0.8 * ks); c = mix(c, vec4(mix(blue, vec3(0.32, 0.66, 1.0), 0.62), 1.0), 0.8 * kl);
  float bs = mod(sweep.x - a, 6.2831853), bl = mod(sweep.y - a, 6.2831853); if (sweep.w > 0.01 && r < reach.y) c = mix(c, vec4(blue, 1.0), min(0.46, 0.20 + 0.1 / max(sweep.w, 0.2)) * (1.0 - smoothstep(0.0, sweep.w, bl)) * smoothstep(0.02, 0.2, sweep.w) * smoothstep(reach.y, reach.y - 0.05, r)); if (sweep.z > 0.01 && r < reach.x) c = mix(c, vec4(red, 1.0), 0.34 * (1.0 - smoothstep(0.0, sweep.z, bs)) * smoothstep(0.02, 0.2, sweep.z) * smoothstep(reach.x, reach.x - 0.05, r));
  gl_FragColor = vec4(c.rgb / max(c.a, 0.001) * power, clamp(c.a, 0.0, 1.0)); if (gl_FragColor.a < 0.004) discard;
  #include <colorspace_fragment>
}`,
};

/** The painting on the enamel: cream, a lotus in the middle, a band of deep green with small leaves at the edge. Numbers, no canvas. */
function painting(N = 1024) {
  const cream = [0.955, 0.905, 0.800], petal = [0.905, 0.735, 0.600], line = [0.80, 0.50, 0.36], band = [0.055, 0.235, 0.225], gold = [0.84, 0.63, 0.25], leaf = (d, over) => smooth(0.5 - d / over);
  return numbers(N, N, (u, v) => {
    const x = (u - 0.5) * 2 * 1.125, y = (v - 0.5) * 2 * 1.125, r = Math.hypot(x, y), a = Math.atan2(x, y), px = (2.25 / N) * 1.6; let c = cream; const put = (hue, k) => { if (k > 0) c = c.map((q, i) => mix(q, hue[i], k)); };
    const ring = (n, off, from, to, wide, hue, edge) => { const w = TAU / n, b = Math.abs(((((a + off) % w) + w) % w) - w / 2) * r, k = (r - from) / (to - from); if (k <= 0 || k >= 1) return; const half = wide * Math.sin(Math.PI * k ** 0.8) ** 0.85 * (1 - 0.15 * k); put(edge, leaf(b - half, px)); put(hue, leaf(b - half + 0.0055, px)); };
    ring(12, 0.2618, 0.105, 0.345, 0.052, petal, line); ring(12, 0, 0.09, 0.285, 0.048, [0.945, 0.800, 0.665], line); ring(12, 0.2618, 0.08, 0.215, 0.036, petal, line);
    put(line, leaf(Math.abs(r - 0.378) - 0.0045, px)); put(band, smooth((r - 1.032) / px + 0.5)); if (r > 1.03) { const w = TAU / 48, q = ((((a) % w) + w) % w) - w / 2, b = q * r, dy = r - 1.066; put(gold, leaf(Math.hypot(b * 0.62 + dy * 0.5, dy * 1.25) - 0.0135, px)); put(gold, leaf(Math.hypot((Math.abs(b) - w * r * 0.5), dy) - 0.0062, px)); }
    /* fired enamel is never quite even */ const s = 1 + 0.014 * Math.sin(x * 9.1 + 2 * Math.sin(y * 5.3)) + 0.012 * Math.sin(y * 7.7 + 1.5 * Math.sin(x * 6.1)); return [c[0] * s, c[1] * s, c[2] * s, 1];
  }, { srgb: true });
}
const flat = (shapes, deep, bevel) => new THREE.ExtrudeGeometry(shapes, { depth: deep, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelOffset: -bevel * 0.8, bevelSegments: 1, curveSegments: 5 });
/** A profile [r, z] turned round the axis of the dial. */
export function turned(rows, n = 96) { const g = new THREE.LatheGeometry([...rows].reverse().map(([r, z]) => new THREE.Vector2(Math.max(r, 1e-4), z)), n); g.rotateX(Math.PI / 2); return g; }

export class Dial {
  constructor(set) {
    const g = this.group = new THREE.Group(); set.add(g); const add = (geometry, material, casts = false, takes = true) => { const m = shady(new THREE.Mesh(geometry, material), casts, takes); g.add(m); return m; };
    /* the enamel, a little domed */
    { const rows = [0, 0.5, 0.8, 1].map((k) => [k * (M.face + 0.02), 0.022 * (1 - k * k)]); const dome = turned(rows, 56), q = dome.getAttribute('position'), w = dome.getAttribute('uv'); for (let i = 0; i < q.count; i += 1) w.setXY(i, q.getX(i) / 2.25 + 0.5, q.getY(i) / 2.25 + 0.5); this.enamel = new THREE.MeshStandardMaterial({ map: painting(), roughness: 0.3, metalness: 0, envMapIntensity: 0.55, side: THREE.DoubleSide }); this.enamel.emissive = new THREE.Color('#ffe9bd'); this.enamel.emissiveMap = this.enamel.map; this.enamel.emissiveIntensity = 0; add(dome, this.enamel); }
    /* its brass rim: a round, a groove, a round */
    this.brass = new THREE.MeshStandardMaterial({ color: BRASS, roughness: 0.27, metalness: 0.92, envMapIntensity: 2.4 }); add(turned([[M.face - 0.010, 0.004], [M.face - 0.002, 0.06], [M.face + 0.022, 0.080], [M.face + 0.048, 0.060], [M.face + 0.058, 0.050], [M.face + 0.070, 0.072], [M.face + 0.094, 0.084], [M.face + 0.115, 0.064], [M.rim + 0.003, 0.0]], 76), this.brass);
    { const nail = new THREE.SphereGeometry(0.0125, 4, 3, 0, Math.PI), nails = shady(new THREE.InstancedMesh(nail, this.brass, 24), false, true), at = new THREE.Matrix4(); for (let i = 0; i < 24; i += 1) { const a = ((i + 0.5) / 24) * TAU; at.makeTranslation(Math.sin(a) * (M.face + 0.056), Math.cos(a) * (M.face + 0.056), 0.056); nails.setMatrixAt(i, at); } g.add(nails); }
    /* a dot for each minute between the numbers; painted, so they lie on the enamel */
    { const list = [], spot = (x, y, w, h, turn, n = 14) => { const c = new THREE.CircleGeometry(1, n); c.scale(w, h, 1); c.rotateZ(-turn); c.translate(x, y, 0.0205); list.push(c); }; for (let i = 0; i < 60; i += 1) { if (i % 5 === 0) continue; const a = (i / 60) * TAU; spot(Math.sin(a) * 1.006, Math.cos(a) * 1.006, 0.0072, 0.0072, a, 8); } this.dots = add(merge(list), new THREE.MeshStandardMaterial({ color: INK, roughness: 0.32 })); this.dots.position.z = -0.0145; }
    this.u = { lit: { value: new Array(12).fill(0) }, hue: { value: Array.from({ length: 12 }, () => new THREE.Color(INK)) }, power: { value: 1 }, heat: { value: new THREE.Vector4() }, sweep: { value: new THREE.Vector4() }, red: { value: new THREE.Color(RED) }, blue: { value: new THREE.Color(BLUE) }, gold: { value: new THREE.Color('#ffc545') }, reach: { value: new THREE.Vector2(M.short, M.long) } };
    const aura = this.aura = quiet(new THREE.Mesh(new THREE.CircleGeometry(M.face - 0.01, 64), new THREE.ShaderMaterial({ uniforms: this.u, ...GLOW, transparent: true, depthWrite: false, fog: false, toneMapped: false }))); aura.position.z = 0.0245; aura.renderOrder = 1; g.add(aura);
    /* the hands */
    const enamel = (hue) => new THREE.MeshPhysicalMaterial({ color: hue, roughness: 0.52, metalness: 0.0, specularIntensity: 0.4, clearcoat: 0.10, clearcoatRoughness: 0.35, envMapIntensity: 0.4, shadowSide: THREE.DoubleSide, emissive: hue, emissiveIntensity: 0 }), hand = (what, hue, z, deep) => { const m = shady(new THREE.Mesh(front(flat(handShape(what), deep, 0.0075)), enamel(hue)), true, true); m.position.z = z; const own = new THREE.Group(); own.add(m); g.add(own); return own; };
    this.short = hand(SHORT, RED, 0.034, 0.012); this.long = hand(LONG, BLUE, 0.062, 0.012); this.heats = [this.short, this.long].map((h) => h.children[0].material);
    add(turned([[0.0001, 0.112], [0.018, 0.110], [0.032, 0.100], [0.040, 0.088], [0.043, 0.072], [0.043, 0.02]], 28), this.brass); /* the pin on the long hand for the clock's own bird */ { const pin = shady(new THREE.Mesh(turned([[0.0001, 0.078], [0.006, 0.076], [0.0085, 0.070], [0.0085, 0.01]], 12), this.brass), true, true); pin.position.y = PIN; this.long.add(pin); }
    this.ready = loadDigits().then((all) => { if (!this.gone) this.write(all); }); this.H = null;
  }
  /** The twelve numbers, one mesh: each knows which it is and where its middle is. */
  write(all) {
    const list = []; for (let n = 1; n <= 12; n += 1) { const [x, y] = seat(n, n > 9 ? M.number - 0.006 : M.number), g = new THREE.ShapeGeometry(numberShapes(all, n, M.tall, { bold: 0.046, fine: 4, gap: n === 11 ? 0.13 : 0.07 }).shapes, 4).toNonIndexed(); g.translate(x, y, 0.0095); const c = g.getAttribute('position').count, own = new Float32Array(c * 3); for (let i = 0; i < c; i += 1) own.set([x, y, n - 1], i * 3); g.setAttribute('own', new THREE.BufferAttribute(own, 3)); g.deleteAttribute('uv'); list.push(g); }
    const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, envMapIntensity: 0.05 }); m.onBeforeCompile = (s) => { s.uniforms.lit = this.u.lit; s.uniforms.hue = this.u.hue; s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec3 own; uniform float lit[12]; uniform vec3 hue[12]; varying vec3 ink;'], ['#include <begin_vertex>', '#include <begin_vertex>\nint who = int(own.z + 0.5); float k = lit[who]; ink = hue[who]; transformed.xy = own.xy + (transformed.xy - own.xy) * (1.0 + (who == 11 ? 0.08 : 0.17) * k); transformed.z += 0.012 * k;']]); s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying vec3 ink;'], ['#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = ink;']]); };
    this.numbers = shady(new THREE.Mesh(front(merge(list)), m), false, true); this.numbers.position.z = 0.0105; this.numbers.frustumCulled = false; this.group.add(this.numbers);
  }
  /**
   * `H`: the hour (samay-hours.js). `extra`: [short, long] rounds a touch lets them run beyond it; they come back to whole.
   * `lit`: twelve numbers 0 to 1; `hues`: the colour a lit number takes; `heat`: [short, long] how much each hand glows;
   * `fast`: rounds a second the long hand goes: from two on it leaves a soft trail. `lamp`: the light behind the enamel at night.
   */
  show(H, { extra = 0, lit = null, hues = null, heat = [0, 0], fast = 0, lamp = 0 } = {}) {
    const at = H + extra, s = angle(shortHand(at)), l = angle(longHand(at)); this.H = H; this.short.rotation.z = s; this.long.rotation.z = l; const { u } = this; u.sweep.value.set(-s, -l, Math.min(2.6, Math.max(0, Math.abs(fast) / 12 - 0.35) * 1.1), Math.min(5.2, Math.max(0, Math.abs(fast) - 1.1) * 1.05)); u.heat.value.set(heat[0], heat[1], 0, 0);
    const c = (this.c ??= new THREE.Color()); for (let i = 0; i < 12; i += 1) { const k = lit ? lit[i] : 0; u.lit.value[i] = k; u.hue.value[i].set(INK); if (hues?.[i]) u.hue.value[i].lerp(c.set(hues[i]), k); } this.heats[0].emissiveIntensity = 0.10 + 0.55 * heat[0] + 0.25 * lamp; this.heats[1].emissiveIntensity = 0.12 + 0.75 * heat[1] + 0.35 * lamp; this.enamel.emissiveIntensity = 0.62 * lamp; const big = 1 + 0.045 * heat[0], big2 = 1 + 0.03 * heat[1]; this.short.children[0].scale.set(1 + 0.16 * heat[0], big, 1); this.long.children[0].scale.set(1 + 0.2 * heat[1], big2, 1); u.power.value = 1;
  }
  /** Where on the dial a hand's point is, for touches and for the bird. */
  tip(which, k = 1, out = V()) { const r = which === 'long' ? M.long * k : M.short * k, a = -(which === 'long' ? this.long : this.short).rotation.z; return out.set(Math.sin(a) * r, Math.cos(a) * r, 0.1); }
  remove() { this.gone = true; }
}
/** Flat shapes [geometry, colour, z] in one mesh, drawn in this order; `clear`: it can fade. */
export function sheetOf(list) { const parts = list.map(([g, hue, z = 0]) => { const q = g.index ? g.toNonIndexed() : g; if (q !== g) g.dispose(); q.deleteAttribute('uv'); q.deleteAttribute('normal'); q.translate(0, 0, z); const c = new THREE.Color(hue), n = q.getAttribute('position').count, own = new Float32Array(n * 3); for (let k = 0; k < n; k += 1) own.set([c.r, c.g, c.b], k * 3); q.setAttribute('color', new THREE.BufferAttribute(own, 3)); return q; }); return merge(parts); }
export const plainOf = (more = {}) => new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, transparent: true, depthWrite: false, vertexColors: true, ...more });
let FACE = null, HANDS2 = null;
/** One small clock for a card: flat and bright, the same numbers, the same two hands, set by the same sums; its hands are thicker than those of the great one, so that a child sees at one glance where they point. Its rim is 1.1 wide each way. */
export function little(all) {
  const g = new THREE.Group(), put = (geometry, order, on = g) => { const o = quiet(new THREE.Mesh(geometry, plainOf())); o.renderOrder = order; on.add(o); return o; };
  if (!FACE) { const list = [[new THREE.CircleGeometry(1.14, 56), '#c98a22'], [new THREE.CircleGeometry(1.085, 56), '#f3cd6a', 0.001], [new THREE.CircleGeometry(1.05, 56), '#fffaf0', 0.002]]; for (let n = 1; n <= 12; n += 1) { const [x, y] = seat(n, 0.845), s = new THREE.ShapeGeometry(numberShapes(all, n, 0.222, { bold: 0.05, fine: 3, gap: n === 11 ? 0.13 : 0.07 }).shapes, 3); s.translate(x, y, 0); list.push([s, INK, 0.004]); } FACE = sheetOf(list); HANDS2 = [sheetOf([[new THREE.ShapeGeometry(handShape({ ...SHORT, long: 0.50, tail: 0.18, wide: 0.170, neck: 0.076, head: 0.30, eye: 0.10 }), 6), '#c40f1a', 0.006]]), sheetOf([[new THREE.ShapeGeometry(handShape({ ...LONG, long: 0.70, tail: 0.20, wide: 0.116, neck: 0.056, head: 0.28, eye: 0.085 }), 6), '#1546c4', 0.008], [new THREE.CircleGeometry(0.062, 20), '#c98a22', 0.010]])]; const drop = () => { FACE = null; HANDS2 = null; }; FACE.addEventListener('dispose', drop); }
  put(FACE, 9); const hand = (geometry, order) => { const own = new THREE.Group(); put(geometry, order, own); g.add(own); return own; }, short = hand(HANDS2[0], 12), long = hand(HANDS2[1], 13);
  return { group: g, short, long, set(hour) { short.rotation.z = angle(shortHand(hour)); long.rotation.z = angle(longHand(hour)); g.userData.hour = hour; } };
}
/** Where on the long hand the pin is that the bird rides on: its middle, so that tip and number stay free. */
export const PIN = 0.29;

/** Several shapes in one. All must have the same lists. */
export function merge(list) {
  const parts = list.map((g) => (g.index ? g.toNonIndexed() : g)), names = Object.keys(parts[0].attributes), out = new THREE.BufferGeometry(); for (const n of names) { const size = parts[0].attributes[n].itemSize, all = new Float32Array(parts.reduce((s, g) => s + g.attributes[n].count, 0) * size); let at = 0; for (const g of parts) { all.set(g.attributes[n].array, at); at += g.attributes[n].count * size; } out.setAttribute(n, new THREE.BufferAttribute(all, size)); } for (const g of list) g.dispose(); parts.forEach((g, i) => { if (g !== list[i]) g.dispose(); }); return out;
}
