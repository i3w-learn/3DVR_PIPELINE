/**
 * What makes it early morning in "Naming words" (dhalaan.js): mist that lies between the houses and the deodars, and the water that runs in the gutter along the lane.
 * (subah: morning.) Registers nothing.
 */
import { U, quiet } from './dhalaan-stuff.js';

const DICE = 'float dice(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float two(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1.0, 0.0)), f.x), mix(dice(i + vec2(0.0, 1.0)), dice(i + vec2(1.0, 1.0)), f.x), f.y); }', v3 = () => ({ value: new THREE.Vector3() });
/** Three soft rings of mist, one behind the other: [how far, where the middle lies, how high, how thick]; what stands behind is paler than what stands before. */
const RINGS = [[12.6, 1.9, 3.0, 0.50], [15.6, 2.8, 3.8, 0.55], [19.5, 3.4, 4.6, 0.60]];
export function dhundh(on) {
  const p = [], q = [], id = [], n = 40; RINGS.forEach(([r, mid, high, thick], k) => { const o = p.length / 3; for (let i = 0; i <= n; i += 1) for (const e of [0, 1]) { const a = (i / n) * Math.PI * 2; p.push(Math.sin(a) * r, mid + (e - 0.5) * high * 2, -Math.cos(a) * r - 0.6); q.push((i / n) * (18 + 4 * k), e, thick, k); } for (let i = 0; i < n; i += 1) { const a = o + i * 2; id.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('lie', new THREE.Float32BufferAttribute(q, 4)); g.setIndex(id);
  const m = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { haze: v3(), glow: v3(), sunTo: v3(), beat: U.beat }, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false, vertexShader: 'attribute vec4 lie; varying vec4 vLie; varying vec3 vTo; void main() { vLie = lie; vec4 w = modelMatrix * vec4(position, 1.0); vTo = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec4 vLie; varying vec3 vTo; uniform vec3 haze, glow, sunTo; uniform float beat; ${DICE}
void main() { float wrap = 18.0 + 4.0 * vLie.w, x = vLie.x, y = vLie.y, seam = smoothstep(0.0, 1.2, x) * smoothstep(0.0, 1.2, wrap - x); vec2 s = vec2(x + beat * 0.035 * (1.0 + vLie.w * 0.3), y * 2.2 + vLie.w * 7.0); float n = two(s) * 0.55 + two(s * 2.3 + 4.0) * 0.30 + two(s * 5.1 - beat * 0.02) * 0.15; float a = smoothstep(0.0, 0.30, y) * (1.0 - smoothstep(0.42, 1.0, y + 0.35 * (0.5 - n))) * smoothstep(0.12, 0.72, n) * vLie.z * mix(0.55, 1.0, seam); if (a < 0.004) discard; float s0 = pow(max(dot(normalize(vTo.xz), normalize(sunTo.xz)) * 0.5 + 0.5, 0.0), 2.0); gl_FragColor = vec4(mix(haze, glow * 1.04, 0.35 * s0), a);
  #include <colorspace_fragment>
}` }))); m.name = 'dhalaan-mist'; m.renderOrder = 1; m.frustumCulled = false; on.add(m); return m;
}
/** Running water in a channel: it ripples along, shows the dark stone under it and mirrors the sky. */
export class Naali {
  constructor(on, line, wide = 0.21) {
    const p = [], uv = [], id = []; let far = 0; line.forEach(([x, z], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if (i) far += Math.hypot(x - line[i - 1][0], z - line[i - 1][1]); for (const s of [-1, 1]) { p.push(x + nx * s * wide, 0.022, z + nz * s * wide); uv.push(s * wide, far); } if (i) { const o = i * 2; id.push(o - 2, o - 1, o, o, o - 1, o + 1); } });
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id);
    const m = this.m = new THREE.ShaderMaterial({ uniforms: this.u = { top: v3(), low: v3(), haze: v3(), beat: U.beat }, side: THREE.DoubleSide, fog: false, vertexShader: 'varying vec2 vUv; varying vec3 vTo; varying float vFar; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vTo = w.xyz - cameraPosition; vFar = length(vTo); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec2 vUv; varying vec3 vTo; varying float vFar; uniform vec3 top, low, haze; uniform float beat; ${DICE}
float high(vec2 q) { return two(vec2(q.x * 15.0 + 0.4 * sin(q.y * 3.0), q.y * 4.2 - beat * 2.0)) * 0.6 + two(vec2(q.x * 31.0, q.y * 11.0 - beat * 3.1)) * 0.4; }
void main() { float e = 0.012, h = high(vUv); vec2 g = vec2(high(vUv + vec2(e, 0.0)) - h, high(vUv + vec2(0.0, e * 2.0)) - h); vec3 n = normalize(vec3(-g.x * 0.9, 1.0, -g.y * 0.9)), d = normalize(vTo), r = reflect(d, n); float f = 0.06 + 0.94 * pow(1.0 - max(dot(-d, n), 0.0), 3.0); vec3 bed = mix(vec3(0.055, 0.05, 0.035), vec3(0.20, 0.17, 0.11), two(vUv * vec2(26.0, 17.0))) * mix(vec3(0.8, 1.0, 0.7), vec3(1.0), two(vUv * 3.0)); vec3 sky = mix(low, top, smoothstep(0.05, 0.75, r.y)); vec3 c = mix(bed, sky * 0.85, clamp(f, 0.0, 0.85)); c += vec3(1.0, 0.86, 0.62) * smoothstep(0.62, 0.86, h) * 0.30; c *= mix(0.35, 1.0, smoothstep(0.21, 0.13, abs(vUv.x))); c = mix(c, haze, 1.0 - exp(-pow(max(vFar - 8.0, 0.0) * 0.026, 1.35))); gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }); this.mesh = quiet(new THREE.Mesh(g, m)); this.mesh.name = 'dhalaan-water'; on.add(this.mesh);
  }
  show(h) { this.u.top.value.set(...h.top); this.u.low.value.set(...h.low); this.u.haze.value.set(...h.haze); }
  remove() { this.m.dispose(); }
}
/** The breath of mist behind which the seat changes: one plate before both eyes, `k` 0 to 1. */
export class Parda {
  constructor(on) { this.u = { k: { value: 0 }, haze: v3(), beat: U.beat }; this.mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `varying vec2 vUv; uniform float k, beat; uniform vec3 haze; ${DICE}
void main() { float n = two(vUv * vec2(3.0, 2.0) + beat * 0.4) * 0.6 + two(vUv * vec2(7.0, 5.0) - beat * 0.3) * 0.4; gl_FragColor = vec4(haze * (0.62 + 0.10 * n), clamp(k * 1.35 - (1.0 - k) * 0.5 * n, 0.0, 1.0));
  #include <colorspace_fragment>
}` }))); this.mesh.renderOrder = 60; this.mesh.frustumCulled = false; this.mesh.visible = false; on.add(this.mesh); }
  show(k, h) { this.mesh.visible = k > 0.004; this.u.k.value = k; this.u.haze.value.set(...h.mist); }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
