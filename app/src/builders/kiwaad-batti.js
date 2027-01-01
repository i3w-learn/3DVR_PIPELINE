/**
 * THE LANTERNS over the two gates of "A or an" (kiwaad.js): over AN five blue ones with A E I O U, over A yellow ones with B C D K and small ones without a letter, set like a crown on a bow of
 * wood. Paper on fine ribs, a cap and a foot of brass. Each has a light of its own (`lit`): it is a coloured paper in the sun, or it glows from inside. All of one gate are one drawing. Registers nothing.
 */
import { loadOutlines, shapesFor } from './letter3d.js';
import { GATE } from './kiwaad-gaon.js';
import { KIND, bar, heap, lathe, lay, saamaan, thing } from './kiwaad-lakdi.js';
import { U, patch, some } from './kiwaad-stuff.js';

const { cos, sin, PI } = Math, FAR = 0.90;
export const LETTERS = { A: ['B', 'C', 'D', 'K'], AN: ['A', 'E', 'I', 'O', 'U'] };
const ANGLES = { A: [45, 75, 105, 135], AN: [38, 64, 90, 116, 142] };
/** Where lantern `i` of a gate hangs, from the foot of the gate: the middle of its paper. */
export const spot = (name, i) => { const a = (180 - ANGLES[name][i]) * PI / 180; return [cos(a) * FAR, GATE.spring + sin(a) * FAR, 0.10]; };
const HUE = { A: { paper: '#d98a0a', letter: '#4a2208', glow: '#ffc24a' }, AN: { paper: '#285c9e', letter: '#f3e6c8', glow: '#4f9bea' } };
export class Batti {
  constructor(gate, name) {
    this.name = name; this.list = LETTERS[name]; this.lit = { value: new Float32Array(12) }; this.group = gate.group; this.wood = saamaan({}); const beam = heap(), r = FAR - 0.02; bar(beam, [[-r, 0.92, -0.02], ...Array.from({ length: 19 }, (_, i) => { const a = PI - (i / 18) * PI; return [cos(a) * r, GATE.spring + sin(a) * r, -0.02]; }), [r, 0.92, -0.02]], 0.026, { kind: KIND.wood, col: '#9c6a3c', sides: 7 }); this.beam = thing(beam, this.wood); this.group.add(this.beam);
    const h = heap(), own = [], hue = HUE[name], mark = (i, part) => { while (own.length / 4 < h.at.length / 3) own.push(i, part, 0, 0); }, hang = [];
    const one = (i, [x, y, z], k) => { const s = 0.150 * k; hang.push([x, y + s, z]); lathe(h, [[0.40, -0.80], [0.62, -0.70], [0.84, -0.42], [0.90, 0], [0.84, 0.42], [0.62, 0.70], [0.40, 0.80]].map(([a, b]) => [a * s, b * s]), { n: k < 1 ? 12 : 16, at: [x, y, z], kind: 11, col: hue.paper }); mark(i, 0); for (const [e, f] of [[1, 0], [-1, 0]]) { lathe(h, [[0.44, 0.76], [0.44, 0.90], [0.18, 0.98], [0.0005, 1.06]].map(([a, b]) => [a * s, b * s * e]).sort((a, b) => a[1] - b[1]), { n: k < 1 ? 7 : 9, at: [x, y, z], kind: KIND.brass, col: '#d9a03c' }); mark(i, 1); void f; } bar(h, [[x, y + s, z], [x, y + s * 1.05, 0]], 0.008, { kind: KIND.brass, col: '#c08a30', sides: 6 }); mark(i, 1); };
    this.list.forEach((_, i) => one(i, spot(name, i), 1)); if (name === 'A') [60, 90, 120].forEach((d, q) => { const a = d * PI / 180; one(4 + q, [cos(a) * (FAR + 0.02), GATE.spring + sin(a) * (FAR + 0.02), 0.05], 0.52); }); if (name === 'A') [26, 154].forEach((d, q) => { const a = d * PI / 180; one(7 + q, [cos(a) * (FAR + 0.0), GATE.spring + sin(a) * FAR, 0.05], 0.52); });
    this.hang = hang; this.ready = loadOutlines().then((font) => { if (this.gone) return; this.list.forEach((c, i) => { const [x, y, z] = spot(name, i), g = new THREE.ExtrudeGeometry(shapesFor(font.glyphs[c], font.unitsPerEm), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.028, bevelSegments: 1, curveSegments: 2 }); g.computeBoundingBox(); const b = g.boundingBox, k = 0.178 / (b.max.y - b.min.y); lay(h, g, { kind: 12, col: hue.letter, put: new THREE.Matrix4().makeTranslation(x, y, z + 0.128).multiply(new THREE.Matrix4().makeScale(k, k, 0.16)).multiply(new THREE.Matrix4().makeTranslation(-(b.max.x + b.min.x) / 2, -(b.max.y + b.min.y) / 2, 0)) }); mark(i, 2); });
      for (let i = 0; i < own.length; i += 4) { const p = hang[own[i]]; own[i + 2] = p[0]; own[i + 3] = p[1]; } this.stuff = this.#stuff(hue); this.mesh = thing(h, this.stuff, { casts: false }); this.mesh.geometry.setAttribute('own', new THREE.Float32BufferAttribute(own, 4)); this.group.add(this.mesh); this.here = true; });
  }
  #stuff(hue) {
    const m = saamaan({}), was = m.onBeforeCompile, lit = this.lit; m.onBeforeCompile = (s) => { was(s); Object.assign(s.uniforms, { lit, glowHue: { value: new THREE.Color(hue.glow) } });
      s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec4 own; varying vec2 vLamp; varying float vHigh; uniform float lit[12];'], ['#include <begin_vertex>', '#include <begin_vertex>\n{ float l = lit[int(own.x + 0.5)], a = 0.035 * sin(beat * 1.4 + own.x * 2.1) + 0.10 * l * sin(beat * 5.0 + own.x); vec2 d = transformed.xy - own.zw; vHigh = d.y; transformed.xy = own.zw + vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a)); vLamp = vec2(own.y, l); }']]);
      s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying vec2 vLamp; varying float vHigh; uniform vec3 glowHue;'], ['#include <opaque_fragment>', `if (vLamp.x < 0.5) { /* paper on ribs, light behind it: brightest in the middle */ float rib = smoothstep(0.55, 1.0, abs(fract(vHigh * 42.0) - 0.5) * 2.0), face0 = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0); outgoingLight *= 1.0 - 0.22 * rib; outgoingLight = mix(outgoingLight, glowHue * (0.62 + 0.42 * face0) * (1.0 - 0.10 * rib), vLamp.y * 0.92); } else if (vLamp.x > 1.5) outgoingLight = mix(outgoingLight, diffuseColor.rgb * 0.95, 0.35 + 0.6 * vLamp.y);\n#include <opaque_fragment>`]]); }; m.customProgramCacheKey = () => 'kiwaad-batti'; return m;
  }
  /** `list`: how brightly each shines, 0 to 1: first those with letters, then the small ones. */
  show(list) { this.lit.value.set(list.slice(0, 12)); }
  remove() { this.gone = true; for (const m of [this.mesh, this.beam]) { m?.geometry.dispose(); m?.removeFromParent(); } this.stuff?.dispose(); this.wood.dispose(); }
}
void U; void some;
