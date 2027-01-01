/**
 * THE SOUNDS OF LIGHT of "Sounds around me" (goonj.js): what is heard becomes visible. Each sound has its own form and colour and comes from the side where its source is:
 * golden and rose rings for the door bell, a hissing ribbon for the cooker, trembling rings for the telephone, blue drops for rain, broad double waves for the horn, great slow
 * rings for the temple bell, two beads that swing for the clock, a long broad ribbon for the train, blunt frames for a knock, bright flowers for clapping.
 *
 * WHEN each thing is heard is measured in the sound files themselves (`HEARD`, seconds from their beginning); the light is born at that very moment. A pure sum of the time.
 * (dhwani: sound.) Registers nothing.
 */
import { TAU, clamp01, mix, quiet, smooth, some } from './goonj-stuff.js';

/** When something is heard in each file, in its own seconds: [moment, how strong]; for a long tone [from, to]. */
export const HEARD = {
  doorbell: [[0.03, 1], [0.42, 0.9], [1.13, 1], [1.52, 0.9]], cooker: { tone: [1.66, 3.45] }, phone: { tone: [[0, 1.25], [2.5, 3.75]] }, horn: [[0.40, 1, 0.38], [1.01, 1, 0.6]], bell: [[0.02, 1], [0.80, 0.9], [1.86, 1], [3.06, 1], [3.91, 0.9]], clock: [0.03, 0.77, 1.50, 2.22, 2.96, 3.69, 4.45].map((t) => [t, 1]), train: { tone: [0.03, 4.25] }, knock: [0, 0.42, 0.84, 2.0, 2.42, 2.84].map((t) => [t, 1]), clap: [0, 0.5, 1, 1.5, 2, 2.5].map((t) => [t, 1]),
  rain: [0.15, 0.31, 0.64, 0.91, 1.13, 1.42, 1.74, 1.9, 2.02, 2.32, 2.61, 2.83, 2.91, 3.09, 3.28, 3.39, 3.68, 3.79, 4.11, 4.26, 4.39, 4.84, 4.95, 5.1, 5.56, 5.79, 6.33, 6.55, 6.82].map((t) => [t, 1]),
};
/** Their colours, as light. */
export const LIGHTS = { doorbell: [[1.0, 0.66, 0.16], [1.0, 0.34, 0.36]], cooker: [[0.30, 0.95, 0.90], [0.75, 1.0, 0.95]], phone: [[1.0, 0.28, 0.52], [1.0, 0.62, 0.30]], rain: [[0.25, 0.62, 1.0], [0.55, 0.85, 1.0]], horn: [[1.0, 0.46, 0.10], [1.0, 0.78, 0.25]], bell: [[0.78, 0.50, 1.0], [1.0, 0.76, 0.40]], clock: [[0.40, 1.0, 0.45], [0.95, 0.95, 0.40]], train: [[1.0, 0.30, 0.16], [1.0, 0.66, 0.26]], knock: [[0.95, 0.60, 0.30], [1.0, 0.80, 0.50]], clap: [[1.0, 0.82, 0.25], [1.0, 0.45, 0.65]] };
export const DOT = 0, RING = 1, TREMBLE = 2, WAVE = 3, FLOWER = 4, FRAME = 5, DROP = 6;
const MANY = 120;
export class Dhwani {
  constructor(set) {
    const base = new THREE.PlaneGeometry(2, 2), g = this.g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.getAttribute('position')); const A = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MANY * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.at = A('at', 4); this.way = A('way', 4); this.hue = A('hue', 4); this.own = A('own', 2); g.instanceCount = 0;
    const blend = { transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
    this.stuff = new THREE.ShaderMaterial({ ...blend, vertexShader: `attribute vec4 at, way, hue; attribute vec2 own; varying vec2 q; varying vec4 vHue; varying vec2 vOwn; varying float form;
void main() { q = position.xy; vHue = hue; vOwn = own; form = way.w; vec4 mid = modelViewMatrix * vec4(at.xyz, 1.0);
  if (way.w < 0.5 || way.w > 5.5) mid.xy += position.xy * at.w * (way.w > 5.5 ? vec2(0.62, 1.0) : vec2(1.0)); else { vec3 n = normalize((modelViewMatrix * vec4(way.xyz, 0.0)).xyz), x = normalize(cross(vec3(0.0, 1.0, 0.001), n)), y = cross(n, x); mid.xyz += (x * position.x + y * position.y) * at.w; } gl_Position = projectionMatrix * mid; }`,
      fragmentShader: `varying vec2 q; varying vec4 vHue; varying vec2 vOwn; varying float form;
float band(float d, float w) { return exp(-pow(d / w, 2.0)); }
void main() { float r = length(q), a = atan(q.y, q.x), k = 0.0, core = 0.0;
  if (form < 0.5) { k = pow(max(1.0 - r, 0.0), 1.8); core = pow(max(1.0 - r * 2.2, 0.0), 1.2); }
  else if (form < 1.5) { float d = r - 0.80; k = band(d, 0.10) * 0.55 + band(d, 0.035) + 0.16 * smoothstep(0.80, 0.30, r) * smoothstep(0.1, 0.5, r); core = band(d, 0.022); }
  else if (form < 2.5) { float z = abs(fract(a / 6.2831853 * 14.0 + vOwn.x) - 0.5) * 2.0, d = r - 0.74 - 0.10 * (z - 0.5); k = band(d, 0.075) * 0.6 + band(d, 0.032); core = band(d, 0.018); }
  else if (form < 3.5) { float d = min(abs(r - 0.82), abs(r - 0.56) * 1.15); k = band(d, 0.085); core = band(d, 0.042) * 0.8; k *= 0.55 + 0.45 * cos(a * 2.0); k += 0.12 * (1.0 - smoothstep(0.5, 0.9, r)); }
  else if (form < 4.5) { float p = 0.5 + 0.5 * cos(a * 8.0 + vOwn.x), d = r - mix(0.34, 0.84, p * p); k = smoothstep(0.06, -0.10, d) * smoothstep(0.02, 0.30, r) * (0.55 + 0.45 * r); core = band(r, 0.16) + band(d, 0.03) * 0.5; }
  else if (form < 5.5) { vec2 b = abs(q); float e = pow(pow(b.x, 5.0) + pow(b.y, 5.0), 0.2), d = e - 0.76; k = band(d, 0.10) * 0.6 + band(d, 0.045); core = band(d, 0.026); }
  else { vec2 p = vec2(q.x, q.y + 0.22); float w = p.y > 0.0 ? 0.48 * pow(max(1.0 - p.y / 1.05, 0.0), 1.25) : sqrt(max(0.23 - p.y * p.y, 0.0)); float d = abs(p.x) - w; k = smoothstep(0.05, -0.12, d); core = k * band(length(p - vec2(-0.12, -0.05)), 0.16); k *= 0.72; k += 0.25 * pow(max(1.0 - r, 0.0), 2.0); }
  k *= smoothstep(1.0, 0.93, max(abs(q.x), abs(q.y))); float s = k * vHue.a; if (s < 0.004) discard; vec3 c = mix(vHue.rgb, vec3(1.0, 0.95, 0.86), clamp(core * 0.75, 0.0, 0.8)); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\ngl_FragColor = vec4(gl_FragColor.rgb * clamp(s, 0.0, 0.92), clamp(s, 0.0, 1.0) * 0.55); }` });
    this.many = quiet(new THREE.Mesh(g, this.stuff)); this.many.frustumCulled = false; this.many.renderOrder = 12; set.add(this.many); base.dispose();
    /* the ribbons: five strands that flow side by side */ const S = this.S = 5, N = this.N = 64, h = this.h = new THREE.BufferGeometry(), uv = [], own = [], I = []; for (let s = 0; s < S; s += 1) for (let i = 0; i <= N; i += 1) for (const e of [-1, 1]) { uv.push(i / N, e); own.push(s); if (i < N && e < 0) { const a = (s * (N + 1) + i) * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } } this.line = new THREE.BufferAttribute(new Float32Array(own.length * 3), 3); this.line.setUsage(THREE.DynamicDrawUsage); h.setAttribute('position', this.line); h.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); h.setAttribute('own', new THREE.Float32BufferAttribute(own, 1)); h.setIndex(I);
    this.flow = new THREE.ShaderMaterial({ ...blend, uniforms: { head: { value: 0 }, tail: { value: 0 }, much: { value: 0 }, t: { value: 0 }, hueA: { value: new THREE.Vector3() }, hueB: { value: new THREE.Vector3() }, fast: { value: 1 } }, vertexShader: 'attribute float own; varying vec2 q; varying float vOwn; void main() { q = uv; vOwn = own; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec2 q; varying float vOwn; uniform float head, tail, much, t, fast; uniform vec3 hueA, hueB; void main() { float on = smoothstep(head, head - 0.07, q.x) * smoothstep(tail - 0.02, tail + 0.10, q.x), a = abs(q.y), runs = 0.5 + 0.5 * sin(q.x * 34.0 - t * 15.0 * fast + vOwn * 1.9), k = exp(-a * a * 3.4) * smoothstep(1.0, 0.7, a), core = exp(-a * a * 26.0), tip = exp(-pow((q.x - head + 0.04) * 20.0, 2.0)); vec3 c = mix(mix(hueA, hueB, fract(vOwn * 0.4)), vec3(1.0, 0.97, 0.9), clamp(core * (0.35 + 0.35 * runs) + tip * 0.3, 0.0, 0.8)); float s = k * on * much * (0.50 + 0.35 * runs) * mix(1.0, 0.35, smoothstep(0.85, 1.0, q.x)); if (s < 0.004) discard; gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\ngl_FragColor = vec4(gl_FragColor.rgb * min(s, 0.92), s * 0.5); }` });
    this.ribbon = quiet(new THREE.Mesh(h, this.flow)); this.ribbon.frustumCulled = false; this.ribbon.renderOrder = 11; this.ribbon.visible = false; set.add(this.ribbon); this.n = 0;
  }
  begin() { this.n = 0; this.ribbon.visible = false; }
  /** One piece of light: where [x, y, z], its half width, its colour, how strong, its form, which way it looks. */
  add(p, size, hue, k, form = DOT, way = [0, 0, 1], own = 0) { const i = this.n; if (i >= MANY || k < 0.004 || size < 0.002) return; this.at.setXYZW(i, ...p, size); this.way.setXYZW(i, ...way, form); this.hue.setXYZW(i, ...hue, k); this.own.setXY(i, own, 0); this.n += 1; }
  end() { this.g.instanceCount = this.n; for (const a of [this.at, this.way, this.hue, this.own]) a.needsUpdate = true; }
  /** The way from the source to the ears: a soft arch. */
  way0(from, to, lift) { return (s) => { const q = clamp01(s), u = 1 - q; return [0, 1, 2].map((c) => u * u * from[c] + 2 * u * q * ((from[c] + to[c]) / 2 + (c === 1 ? lift : 0)) + q * q * to[c]); }; }
  /**
   * Sound `id`, `e` seconds after its file began: from `from` to `to` (both in the place). `size`: how large all of it is; `k`: how strong; `over`: how long the light is on its way.
   */
  sound(id, e, { from, to, lift = 0.25, size = 1, k = 1, over = 1.5, eye }) {
    if (e < 0) return; const H = HEARD[id], [a, b] = LIGHTS[id], P = this.way0(from, to, lift), dir = [0, 1, 2].map((c) => to[c] - from[c]), l = Math.hypot(...dir) || 1, face = eye ? [0, 1, 2].map((c) => (eye[c] - from[c])) : [0, 0, 1], fl = Math.hypot(...face) || 1, look = [0, 1, 2].map((c) => 0.62 * (dir[c] / l) + 0.78 * (face[c] / fl));
    if (!Array.isArray(H)) { const tones = Array.isArray(H.tone[0]) ? H.tone : [H.tone]; if (id === 'phone') { for (const [t0, t1] of tones) for (let t = t0, n = 0; t < t1 - 0.05; t += 0.155, n += 1) { const g = (e - t) / over; if (g <= 0 || g >= 1) continue; const fade = smooth(g * 9) * (1 - smooth((g - 0.62) / 0.38)); this.add(P(g ** 0.9), size * mix(0.10, 0.36, g ** 0.8) * (1 + 0.06 * Math.sin(e * 60 + n * 2)), n % 2 ? b : a, 0.85 * k * fade, TREMBLE, look, 0.5 * (n % 2) + e * 1.5); } return; }
      const [t0, t1] = tones[0], run = over * 0.62, head = (e - t0) / run, tail = (e - t1) / run; if (head <= 0 || tail >= 1.05) return; this.band(P, { head: Math.min(1.05, 0.05 + head), tail: Math.max(-0.1, tail), e, id, size, k, eye, a, b }); for (let i = 0; i < 16; i += 1) { const s = ((e * (id === 'train' ? 0.42 : 0.8) + i * 0.618) % 1), on = s < head && s > tail ? 1 : 0; if (!on) continue; const p = P(s), w = size * mix(0.05, 0.20, s); this.add([p[0] + w * Math.sin(i * 2.4 + e), p[1] + w * 1.2 * Math.cos(i * 4.1 + e * 1.3), p[2] + w * Math.sin(i * 1.1)], size * (0.022 + 0.016 * some(i, 3)), i % 2 ? a : b, 0.8 * k * Math.sin(Math.PI * s), DOT); } this.add(from, size * 0.17, a, 0.55 * k * (1 - smooth((e - t1) / 0.3)), DOT); return; }
    H.forEach(([t, strong], n) => { const slow = id === 'bell' ? 1.9 : id === 'rain' ? 0.9 : id === 'clock' ? 0.8 : 1, g = (e - t) / (over * slow); if (g <= 0 || g >= 1) return; const q = 1 - (1 - g) ** 1.5, rise = smooth((e - t) / 0.07), fade = rise * (1 - smooth((g - 0.55) / 0.45)) * strong * k, c = n % 2 ? b : a, flash = Math.max(0, 1 - (e - t) / 0.35) * k;
      if (id === 'doorbell') { for (const j of [0, 1]) { const w = q - j * 0.13; if (w > 0) this.add(P(w), size * mix(0.07, 0.40, w), c, fade * (j ? 0.5 : 1), RING, look); } this.add(from, size * 0.24, c, 0.7 * flash, DOT); }
      else if (id === 'bell') for (const j of [0, 1, 2]) { const w = q - j * 0.12; if (w > 0) this.add(P(w * 0.9), size * mix(0.10, 0.85, w), c, fade * (1 - 0.3 * j), RING, look); }
      else if (id === 'horn') for (const j of [0, 1]) { const w = q - j * 0.17; if (w > 0) this.add(P(w), size * mix(0.12, 0.48, w), c, fade * 1.1 * (1 - 0.3 * j), WAVE, look); }
      else if (id === 'clock') { const up = Math.sin(Math.PI * q) * 0.14 * size; const p = P(q); this.add([p[0], p[1] + up, p[2]], size * 0.10, c, fade, RING, look); this.add([p[0], p[1] + up, p[2]], size * 0.075, c, fade, DOT); }
      else if (id === 'knock') { this.add(P(q), size * mix(0.07, 0.28, q), c, fade, FRAME, look); this.add(from, size * 0.20, c, 0.7 * flash, DOT); }
      else if (id === 'clap') for (let j = 0; j < 3; j += 1) { const w = TAU * some(n * 3 + j, 2), d = size * (0.06 + 0.24 * q), p = P(q * (0.75 + 0.25 * some(n + j, 5))); this.add([p[0] + d * Math.cos(w), p[1] + d * Math.sin(w), p[2]], size * mix(0.05, 0.13, Math.sin(Math.PI * q)), (n + j) % 2 ? a : b, fade, FLOWER, look, w + e); }
      else for (let j = 0; j < 4; j += 1) { const x = some(n * 4 + j, 1), y = some(n * 4 + j, 4), p = P(0.12 + 0.88 * x); this.add([p[0], p[1] + size * (0.55 - 0.95 * g - 0.25 * y), p[2] + size * 0.2 * (y - 0.5)], size * mix(0.045, 0.080, y), j % 2 ? a : b, fade, DROP); } });
  }
  /** The ribbon along the way: strands that swing round it, quick and narrow for a whistle, slow and broad for a train. */
  band(P, { head, tail, e, id, size, k, eye, a, b }) {
    const { S, N, line } = this, wide = size * (id === 'train' ? 0.085 : 0.034), waves = id === 'train' ? 5 : 15, amp = size * (id === 'train' ? 0.13 : 0.075), fast = id === 'train' ? 3.2 : 17, E = eye ?? [0, 1.2, 5], at = (q, s) => { const p = P(q), f = smooth(q * 3.5), w = q * waves - e * fast + s * 1.26; return [p[0] + amp * 0.5 * f * Math.cos(w * 0.7), p[1] + (amp * Math.sin(w) + (s - 2) * wide * 0.9 * (0.5 + q)) * f, p[2] + amp * 0.4 * f * Math.sin(w * 0.9)]; };
    for (let s = 0, v = 0; s < S; s += 1) { let p = at(0, s); for (let i = 0; i <= N; i += 1, v += 2) { const n = at(Math.min(1, (i + 1) / N), s), d = [n[0] - p[0], n[1] - p[1], n[2] - p[2]], u = [E[0] - p[0], E[1] - p[1], E[2] - p[2]], c = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], l = Math.hypot(...c); if (l > 1e-9) this.side = c.map((x) => x / l); const q = this.side ?? [0, 1, 0], w = wide * mix(0.35, 1.15, smooth((i / N) * 2)); line.setXYZ(v, p[0] - q[0] * w, p[1] - q[1] * w, p[2] - q[2] * w); line.setXYZ(v + 1, p[0] + q[0] * w, p[1] + q[1] * w, p[2] + q[2] * w); p = n; } }
    line.needsUpdate = true; const u = this.flow.uniforms; u.head.value = head; u.tail.value = tail; u.much.value = k; u.t.value = e; u.fast.value = id === 'train' ? 0.4 : 1; u.hueA.value.set(...a); u.hueB.value.set(...b); this.ribbon.visible = true;
  }
  remove() { this.g.dispose(); this.h.dispose(); this.stuff.dispose(); this.flow.dispose(); this.many.removeFromParent(); this.ribbon.removeFromParent(); }
}
