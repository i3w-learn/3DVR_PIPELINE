/**
 * Steam and cold mist of "Describing words" (vanbhoj.js): one soft sheet that always turns to the eye, on it threads of vapour that curl, widen and fade.
 * `warm` steam rises; `cold` mist sinks and creeps. No picture file: the threads are a sum of two soft unrests that slide past each other. Registers nothing.
 */
import { U, numbers, quiet, some, smooth, mix } from './vanbhoj-stuff.js';

function unrest(N = 64) { const layer = (own, n) => { const g = Array.from({ length: n * n }, (_, i) => some(i, own)); return (u, v) => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), G = (p, q) => g[(((q % n) + n) % n) * n + (((p % n) + n) % n)]; return mix(mix(G(i, j), G(i + 1, j), a), mix(G(i, j + 1), G(i + 1, j + 1), a), b); }; }, L = [4, 8, 16].map((n, k) => layer(60 + k, n)), M = [4, 8, 16].map((n, k) => layer(70 + k, n)), sum = (l, u, v) => l.reduce((s, f, k) => s + f(u, v) * [0.55, 0.3, 0.15][k], 0); return numbers(N, N, (u, v) => [sum(L, u, v), sum(M, u, v), L[1](u, v), 1], { repeat: true }); }
export class Bhaap {
  constructor(on, many = 6) {
    this.noise = unrest(); this.all = Array.from({ length: many }, (_, i) => { const g = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), m = new THREE.ShaderMaterial({ uniforms: { beat: U.beat, noise: { value: this.noise }, much: { value: 0 }, size: { value: new THREE.Vector2(1, 1) }, hue: { value: new THREE.Color('#ffffff') }, own: { value: i * 0.37 }, lean: { value: 0 }, down: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false,
      vertexShader: `uniform vec2 size; uniform float lean; varying vec2 vAt; void main() { vAt = uv; vec3 c = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz, to = cameraPosition - c; to.y = 0.0; to = normalize(to); vec3 side = vec3(to.z, 0.0, -to.x); vec3 p = c + side * (position.x * size.x + lean * uv.y * uv.y) + vec3(0.0, position.y * size.y, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `precision highp float; uniform sampler2D noise; uniform float beat; uniform float much; uniform float own; uniform float down; uniform vec3 hue; varying vec2 vAt;
void main() { float y = mix(vAt.y, 1.0 - vAt.y, down), x = vAt.x - 0.5, t = beat * mix(0.24, 0.10, down); vec2 w = texture2D(noise, vec2(x * 0.35 + own, y * 0.42 - t * 0.55)).rg - 0.5; x += w.x * (0.12 + 0.62 * y); float yy = y + w.y * 0.22;
  float wide = mix(0.12, 0.38, pow(clamp(y, 0.0, 1.0), 0.8)), body = exp(-pow(x / wide, 2.0) * 1.6); float a = texture2D(noise, vec2(x * 0.95 + own * 3.0 + w.y * 0.4, yy * 0.62 - t)).r, b = texture2D(noise, vec2(x * 1.9 - own, yy * 1.05 - t * 1.6)).g; float thread = smoothstep(0.30, 0.72, a * 0.62 + b * 0.5);
  float k = body * mix(0.45, 1.25, thread) * smoothstep(0.0, 0.10, y) * pow(1.0 - clamp(y, 0.0, 1.0), 0.85) * smoothstep(0.5, 0.36, abs(vAt.x - 0.5)) * much; gl_FragColor = vec4(hue, clamp(k, 0.0, 0.92));
#include <colorspace_fragment>
}` }), mesh = quiet(new THREE.Mesh(g, m)); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.visible = false; on.add(mesh); return mesh; });
  }
  begin() { for (const m of this.all) m.visible = false; this.used = 0; }
  /** Vapour out of `at`: `size` [wide, high], how `much` (0 to 1); `cold`: it sinks from there. */
  puff(at, size, much, { cold = 0, hue = cold ? '#dff1ff' : '#fffaf0', lean = 0, order = 5 } = {}) { const m = this.all[this.used]; if (!m || much < 0.01) return; this.used += 1; const u = m.material.uniforms; m.visible = true; m.renderOrder = order; m.position.set(at[0], at[1] - (cold ? size[1] : 0), at[2]); u.size.value.set(...size); u.much.value = much; u.hue.value.set(hue); u.lean.value = lean; u.down.value = cold; }
  remove() { for (const m of this.all) { m.geometry.dispose(); m.material.dispose(); m.removeFromParent(); } this.noise.dispose(); }
}
