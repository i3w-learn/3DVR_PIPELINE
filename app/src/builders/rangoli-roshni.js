/**
 * The light of the day in "Patterns" (rangoli.js), from one number D and nothing else: 0 is the early morning, 1 the forenoon,
 * 2 the hour when the lamps are lit. The stage's own sun is turned, and all goes back when the lesson is left; the sky and the
 * air before the roofs follow. Registers nothing.
 */
import { LIT } from './rangoli-patthar.js';
import { U, V, clamp, mix, quiet, smooth } from './rangoli-stuff.js';

const C = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
/** `to`: where the sun stands; `sun`, `power`: its light; `sky`, `ground`, `fill`: the light from all sides; `face`: the soft light from our side; `top`, `low`, `glow`: the sky; `cloud`: how much cloud there is; `lamp`: how much the lamps burn. */
const KEYS = [
  { d: 0, to: [0.72, 0.40, 0.56], sun: C('#ffc887'), power: 3.0, sky: C('#a9c2f0'), ground: C('#c08050'), fill: 0.66, face: 0.7, env: 0.36, top: C('#6fa9dc'), low: C('#ffeacb'), glow: C('#ffd9a0'), cloud: 0.5, lamp: 0.35 },
  { d: 1, to: [0.66, 0.60, 0.58], sun: C('#ffe2b8'), power: 2.9, sky: C('#b2cdf4'), ground: C('#c08a5c'), fill: 0.7, face: 0.7, env: 0.38, top: C('#559fdf'), low: C('#dff0f8'), glow: C('#fff2d2'), cloud: 0.6, lamp: 0 },
  { d: 1.55, to: [0.76, 0.34, 0.55], sun: C('#ffb066'), power: 2.6, sky: C('#b7b6de'), ground: C('#c5865e'), fill: 0.75, face: 0.8, env: 0.32, top: C('#6a8fc6'), low: C('#ffcf9a'), glow: C('#ffb060'), cloud: 0.7, lamp: 0.45 },
  { d: 2, to: [0.8, 0.22, 0.55], sun: C('#ff8a50'), power: 0.0, sky: C('#5f70cc'), ground: C('#543a5c'), fill: 0.44, face: 0.30, env: 0.14, top: C('#18255c'), low: C('#d9786a'), glow: C('#ff8a58'), cloud: 0.6, lamp: 1 },
];
export function dayAt(D) { const d = clamp(D, 0, 2); let i = 0; while (i < KEYS.length - 2 && d >= KEYS[i + 1].d) i += 1; const a = KEYS[i], b = KEYS[i + 1], k = smooth((d - a.d) / (b.d - a.d)), o = { D: d }; for (const n in a) if (n !== 'd') o[n] = Array.isArray(a[n]) ? a[n].map((v, q) => mix(v, b[n][q], k)) : mix(a[n], b[n], k); return o; }

const MIDDLE = V(0, 1.35, -2.0);
export class Light {
  constructor(set) {
    this.set = set; this.face = new THREE.DirectionalLight('#fff0dc', 0.4); this.face.position.set(-2.4, 3.0, 4.5); this.face.target.position.set(0, 1.5, -2.2); this.lamp = new THREE.PointLight('#ffbc78', 0, 9, 1.4); this.lamp.position.set(0, 1.75, -1.1); set.add(this.face, this.face.target, this.lamp); this.p = V(); this.way = V();
    this.sky = quiet(new THREE.Mesh(new THREE.SphereGeometry(60, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: V() }, low: { value: V() }, glow: { value: V() }, much: { value: 0.5 }, beat: U.beat },
      vertexShader: 'varying vec3 vTo; void main() { vTo = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vTo; uniform vec3 top, low, glow; uniform float much, beat;
float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main() { vec3 d = normalize(vTo); float y = clamp(d.y, 0.0, 1.0), k = 1.0 - exp(-y * 3.1); vec3 c = mix(low, top, k); float s = clamp(dot(normalize(d.xz), normalize(vec2(0.75, 0.66))) * 0.5 + 0.5, 0.0, 1.0); c = mix(c, glow, pow(s, 3.0) * exp(-y * 2.6) * 0.75);
  vec2 q = d.xz / (d.y + 0.32) * vec2(1.5, 2.6) + vec2(beat * 0.006, 0.0); float f = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { f += a * n(q); q = q * 2.03 + 7.1; a *= 0.5; } float w = smoothstep(0.52, 0.86, f) * much * smoothstep(0.02, 0.22, d.y); c = mix(c, mix(glow, vec3(1.0, 0.97, 0.93) * (0.35 + 0.65 * low.g), 0.55), w * 0.62);
  c += (h(gl_FragCoord.xy * 0.017) - 0.5) / 255.0; gl_FragColor = vec4(max(c, vec3(0.0)), 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }))); this.sky.renderOrder = -10; this.sky.frustumCulled = false; set.add(this.sky);
  }
  show(day, scene) {
    const sun = document.querySelector('#sun')?.getObject3D('light'), fill = document.querySelector('#sun-sky')?.getObject3D('light'); const u = this.sky.material.uniforms; u.top.value.set(...day.top); u.low.value.set(...day.low); u.glow.value.set(...day.glow); u.much.value = day.cloud; if (!sun || !fill) return;
    const el = sun.el?.object3D ?? sun.parent; this.was ??= { sun, fill, scene, el, p: el.position.clone(), s: sun.intensity, c: sun.color.clone(), f: fill.intensity, a: fill.color.clone(), g: fill.groundColor.clone(), e: scene.environmentIntensity, n: sun.shadow.normalBias, b: sun.shadow.bias, r: sun.shadow.radius, t: sun.target.position.clone() };
    const { p } = this; this.set.localToWorld(p.copy(MIDDLE)); const to = LIT.to.value.set(...day.to).normalize(); LIT.low.value.set(...day.low); LIT.top.value.set(...day.top); LIT.air.value.set(...day.low.map((v, q) => mix(v, day.top[q], 0.22) * 0.92), mix(0.26, 0.14, smooth((day.D - 1.4) / 0.6))); LIT.home.value.copy(this.set.matrixWorld).invert(); el.position.copy(p).addScaledVector(this.way.copy(to).transformDirection(this.set.matrixWorld), 9); el.updateMatrixWorld(); if (!sun.target.parent) scene.add(sun.target); sun.target.position.copy(p); sun.target.updateMatrixWorld(); sun.color.setRGB(...day.sun); sun.intensity = day.power; sun.shadow.normalBias = 0.018; sun.shadow.bias = -0.0005; sun.shadow.radius = 3.2;
    fill.color.setRGB(...day.sky); fill.groundColor.setRGB(...day.ground); fill.intensity = day.fill; scene.environmentIntensity = day.env; this.face.intensity = day.face; const dark = smooth((day.D - 1.4) / 0.6); this.lamp.intensity = 4.0 * dark; this.face.color.setRGB(1, mix(0.95, 0.8, dark), mix(0.88, 0.66, dark));
  }
  remove() { const w = this.was; if (w) { w.sun.color.copy(w.c); w.sun.intensity = w.s; w.sun.shadow.normalBias = w.n; w.sun.shadow.bias = w.b; w.sun.shadow.radius = w.r; w.el.position.copy(w.p); w.sun.target.position.copy(w.t); w.fill.color.copy(w.a); w.fill.groundColor.copy(w.g); w.fill.intensity = w.f; w.scene.environmentIntensity = w.e; } this.face.dispose(); this.lamp.dispose(); }
}
