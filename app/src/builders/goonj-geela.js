/**
 * WET GROUND AND THE RIVER of "Sounds around me" (goonj.js). After the rain the stones of the yard and the lane shine: sky, lamps, the warm wall of the house, the lights of a car and
 * the lit windows of the train lie in them, drawn out long as on real wet stone. Nothing is drawn a second time for it: the line of sight is thrown back by a short sum and meets
 * the same sky (goonj-aasman.js) and a list of lamps. (geela: wet.) Registers nothing.
 */
import { AIR, SKY } from './goonj-aasman.js';
import { U, mix, quiet } from './goonj-stuff.js';

const MOST = 8;
/** `sheets`: lists of rows of [x, y, z]; `full`: 1 deep water, 0 puddles on stone. */
function net(sheets) {
  const P = [], F = [], I = []; for (const { rows, full } of sheets) { const o = P.length / 3, n = rows[0].length; for (const r of rows) for (const p of r) { P.push(...p); F.push(full); } for (let i = 0; i < rows.length - 1; i += 1) for (let j = 0; j < n - 1; j += 1) { const a = o + i * n + j, b = a + 1, c = a + n, d = c + 1; I.push(a, b, d, a, d, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('full', new THREE.Float32BufferAttribute(F, 1)); g.setIndex(I); return g;
}
export class Geela {
  constructor(set, { river, high }) {
    const flat = (x0, x1, z0, z1, y) => ({ full: 0, rows: [[[x0, y, z0], [x1, y, z0]], [[x0, y, z1], [x1, y, z1]]] }), run = []; for (let i = 0; i < river.length - 1; i += 1) for (let k = 0; k < 6; k += 1) { const q = k / 6, a = river[Math.max(0, i - 1)], b = river[i], c = river[i + 1], d = river[Math.min(river.length - 1, i + 2)]; run.push([0, 1].map((w) => 0.5 * (2 * b[w] + (c[w] - a[w]) * q + (2 * a[w] - 5 * b[w] + 4 * c[w] - d[w]) * q * q + (3 * b[w] - a[w] - 3 * c[w] + d[w]) * q ** 3))); } run.push(river.at(-1));
    const wide = run.map((p, i) => { const a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], w = 3.3; return [-1, -0.33, 0.33, 1].map((s) => { const x = p[0] + n[0] * s * w, z = p[1] + n[1] * s * w; return [x, high(x, z) + 0.07, z]; }); });
    this.u = { ...AIR, beat: U.beat, wet: { value: 0 }, lit: { value: 1 }, lampAt: { value: Array.from({ length: MOST }, () => new THREE.Vector4()) }, lampHue: { value: Array.from({ length: MOST }, () => new THREE.Vector3()) }, row: { value: new THREE.Vector4(0, 0, 0, 0) }, drum: { value: 0 } };
    const stuff = { uniforms: this.u, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'attribute float full; varying vec3 vAt, vEye; varying float vFull; void main() { vAt = position; vFull = full; vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `precision highp float; varying vec3 vAt, vEye; varying float vFull; uniform float wet, lit, drum; uniform vec4 lampAt[${MOST}]; uniform vec3 lampHue[${MOST}]; uniform vec4 row;
${SKY}
float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float two(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1.0, 0.0)), f.x), mix(dice(i + vec2(0.0, 1.0)), dice(i + vec2(1.0, 1.0)), f.x), f.y); }
vec2 rings(vec2 p, float own) { vec2 q = p * 2.1 + own * 7.3, c = floor(q), f = fract(q) - 0.5; float n = dice(c + own), t = fract(beat * 0.9 + n), r = length(f - 0.28 * (vec2(dice(c + 3.1), dice(c + 9.7)) - 0.5)), w = sin((r - t * 0.55) * 46.0) * exp(-pow((r - t * 0.55) * 11.0, 2.0)) * (1.0 - t); return normalize(f + 1e-4) * w; }
void main() { vec3 to = vAt - vEye; float far = length(to); vec3 d = to / far; vec2 p = vAt.xz; float much = vFull;
  if (vFull < 0.5) { float n = two(p * 0.62 + 3.0) * 0.60 + two(p * 1.9 + 11.0) * 0.28 + two(p * 6.1) * 0.12; much = smoothstep(0.44, 0.50, n) * wet; float film = wet * (0.50 + 0.22 * two(p * 2.7 + 5.0)); much = max(much, film); } if (much < 0.01) discard;
  float pool = vFull > 0.5 ? 1.0 : smoothstep(0.74, 0.95, much); vec2 lean = (vec2(two(p * 3.1 + beat * 0.5), two(p * 3.1 - beat * 0.4 + 40.0)) - 0.5) * mix(0.05, 0.035, pool) + (vec2(two(p * 17.0 + beat * 0.8), two(p * 17.0 + 9.0 - beat)) - 0.5) * mix(0.055, 0.012, pool); lean *= mix(1.0, 0.35, smoothstep(6.0, 40.0, far)); if (drum > 0.01) lean += drum * 0.085 * pool * (rings(p, 0.0) + rings(p, 1.0)) * smoothstep(9.0, 3.0, far);
  vec3 N = normalize(vec3(lean.x, 1.0, lean.y)), R = reflect(d, N); R.y = abs(R.y); float F = 0.08 + 0.92 * pow(1.0 - clamp(-d.y, 0.0, 1.0), 3.2); F = mix(F, max(F, 0.42), pool); vec3 c = skyAt(R, 0.0) * 0.9;
  /* the front of the house, the low wall, the land beyond */ if (R.z < -0.01) { float s = -vAt.z / R.z; vec3 h = vAt + R * s; if (s > 0.0 && abs(h.x) < 4.4 && h.y < 3.1) c = mix(vec3(0.34, 0.20, 0.085), vec3(0.13, 0.085, 0.06), smoothstep(1.2, 3.0, h.y)) * (0.35 + 0.65 * lit); } if (vAt.z < 6.6 && R.z > 0.01) { float s = (6.6 - vAt.z) / R.z; if (vAt.y + R.y * s < 0.8) c = vec3(0.10, 0.10, 0.13); } c = mix(c, vec3(0.05, 0.065, 0.11), (1.0 - smoothstep(0.02, 0.09, R.y)) * 0.75);
  /* lamps: long soft streaks toward the one who looks */ for (int i = 0; i < ${MOST}; i += 1) { vec4 L = lampAt[i]; if (L.w <= 0.0) continue; vec3 v = L.xyz - vAt; float l = length(v); v /= l; vec3 X = normalize(vec3(-v.z, 0.0, v.x)); float side = dot(R, X), up = R.y - v.y; float w = L.w / l + 0.018, tall = w * 2.0 + 0.10; c += lampHue[i] * 1.5 * exp(-side * side / (w * w)) * exp(-up * up / (tall * tall)) * step(0.0, dot(R, v)); }
  /* the lit windows of the train */ if (row.y > row.x && R.z > 0.02) { float s = (31.78 - vAt.z) / R.z; vec3 h = vAt + R * s; float on = step(0.0, s) * smoothstep(row.x - 0.4, row.x, h.x) * smoothstep(row.y + 0.4, row.y, h.x), q = abs(fract((h.x - row.x) / 1.05) - 0.5); c += vec3(1.5, 0.92, 0.38) * on * smoothstep(0.42, 0.25, q) * exp(-pow((h.y - row.z) / 0.75, 2.0)); }
  float dark = vFull > 0.5 ? 1.0 : much * mix(0.42, 0.72, pool); vec3 bed = vFull > 0.5 ? vec3(0.012, 0.024, 0.045) : vec3(0.0); float hz = 1.0 - exp(-pow(max(far - 8.0, 0.0) * 0.026, 1.35)); vec3 o = bed * (1.0 - F) + min(c, vec3(1.3)) * F * (vFull > 0.5 ? 1.0 : much); float a = max(dark, F * much); o = mix(o, vec3(0.115, 0.165, 0.300) * a, hz * 0.8); o = min(o, vec3(0.80)); gl_FragColor = vec4(max(o / max(a, 0.01), 0.0), 1.0);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a); }` };
    const m = new THREE.ShaderMaterial(stuff); this.stuff = m; this.ground = quiet(new THREE.Mesh(net([flat(-9, 7.5, -0.02 + 2.1, 6.6, 0.006), flat(-9, -4.1, -1, 2.08, 0.006), flat(-60, 60, 7.1, 10.9, -0.014)]), m)); this.river = quiet(new THREE.Mesh(net([{ full: 1, rows: wide }]), m)); for (const o of [this.ground, this.river]) { o.renderOrder = 2; set.add(o); } void mix;
  }
  /** `wet` 0 to 1; `lamps`: [x, y, z, half width, r, g, b] each; `row`: [x0, x1, y] of lit windows on the bridge; `drum`: how hard it rains. */
  show({ wet = 0, lamps = [], row = null, lit = 1, drum = 0 }) { const u = this.u; u.wet.value = wet; u.lit.value = lit; u.drum.value = drum; this.ground.visible = wet > 0.01; for (let i = 0; i < MOST; i += 1) { const l = lamps[i]; u.lampAt.value[i].set(...(l ? l.slice(0, 4) : [0, 0, 0, 0])); if (l) u.lampHue.value[i].set(l[4], l[5], l[6]); } u.row.value.set(...(row ?? [0, 0, 0]), 0); }
  remove() { for (const o of [this.ground, this.river]) { o.geometry.dispose(); o.removeFromParent(); } this.stuff.dispose(); }
}
