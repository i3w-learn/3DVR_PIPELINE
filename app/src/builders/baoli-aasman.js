/**
 * Sky and light of "Simple sentences" (baoli.js): one day over the step well, from the first sun on the child's left to the gold of the evening on the right.
 * The stage's own sun and sky light are turned with it and put back when the lesson is left. Registers nothing.
 */
import { AIR, KIND, U, V, dots, mix, quiet, smooth, spotted } from './baoli-stuff.js';

/** `side`: where the sun stands, in degrees from straight ahead (+ to the right, 180 behind the child); `up`: how high it shines from; `high`: how high it is seen. */
export const HOURS = [
  { side: -118, up: 25, high: 14, sun: 2.7, fill: 0.70, face: 0.50, hue: '#ffcf96', sky: '#b9c8ea', ground: '#b98a5c', low: '#f3d7ac', mid: '#a9c6d6', top: '#5f97c8', glow: '#ffca80' },
  { side: -112, up: 27, high: 18, sun: 2.8, fill: 0.70, face: 0.50, hue: '#ffd29c', sky: '#b9c8ea', ground: '#b98a5c', low: '#f3d9b2', mid: '#a6c6da', top: '#5894ca', glow: '#ffd08a' },
  { side: -106, up: 30, high: 22, sun: 2.8, fill: 0.72, face: 0.50, hue: '#ffd6a4', sky: '#bccbea', ground: '#ba8d60', low: '#f2dcba', mid: '#a4c7dd', top: '#5292cc', glow: '#ffd596' },
  { side: -124, up: 33, high: 27, sun: 2.8, fill: 0.74, face: 0.55, hue: '#ffdaac', sky: '#bccdec', ground: '#bb9064', low: '#f0dec2', mid: '#a0c6e0', top: '#4c90cd', glow: '#ffdaa0' },
  { side: -134, up: 38, high: 34, sun: 2.8, fill: 0.76, face: 0.70, hue: '#ffdfb4', sky: '#bccfee', ground: '#bc9268', low: '#eedfc6', mid: '#9cc6e2', top: '#488ece', glow: '#ffdfa8' },
  { side: 27, up: 40, high: 14.5, sun: 2.6, fill: 0.84, face: 1.15, hue: '#ffd793', sky: '#c4cfe4', ground: '#c69a66', low: '#fbdfa6', mid: '#b9cbd0', top: '#6a9cc6', glow: '#ffd070' },
  { side: 186, up: 34, high: 26, sun: 2.7, fill: 0.95, face: 1.45, hue: '#ffd6a0', sky: '#bccbea', ground: '#bb8e60', low: '#f2dab0', mid: '#a4c5da', top: '#5690c8', glow: '#ffd08a' },
  { side: 140, up: 25, high: 14, sun: 2.8, fill: 0.70, face: 0.60, hue: '#ffc07c', sky: '#b4bfe4', ground: '#b88254', low: '#f6cd98', mid: '#aebfcc', top: '#5f8cc0', glow: '#ffb866' },
  { side: 152, up: 20, high: 9, sun: 2.7, fill: 0.66, face: 0.65, hue: '#ffab62', sky: '#acb2dc', ground: '#b4764a', low: '#f9bd80', mid: '#bfb6c0', top: '#6a86b8', glow: '#ff9e4e' },
];
const HUES = ['hue', 'sky', 'ground', 'low', 'mid', 'top', 'glow'], SUMS = ['side', 'up', 'high', 'sun', 'fill', 'face', 'kind'], RAD = Math.PI / 180, MIDDLE = V(0, 0.9, -2.9);
HOURS.forEach((h, i) => { h.kind = [1.4, 1.15, 1.15, 1.72, 1.6, 1.55, 2.15, 1.2, 1.5][i]; }); for (const h of HOURS) for (const k of HUES) h[k] = new THREE.Color(h[k]);

export class Aasman {
  constructor(root) {
    this.now = Object.fromEntries(HUES.map((k) => [k, new THREE.Color()])); this.front = new THREE.DirectionalLight('#fff0dc', 0.5); this.front.position.set(0.5, 2.2, 3); this.front.target.position.set(0, 0.9, -2.5); this.rim = new THREE.DirectionalLight('#ffe2ae', 0.6); this.rim.target.position.set(0, 1, -2.4); root.add(this.front, this.front.target, this.rim, this.rim.target);
    const u = this.u = { spots: { value: spotted() }, disc: { value: 0 }, discAt: { value: V(0, 0.2, -1) } }; Object.assign(u, U);
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 vWay; uniform sampler2D spots; uniform float disc; uniform vec3 discAt; uniform float beat; ${AIR}
void main() { vec3 d = normalize(vWay); vec3 c = airAt(d); float up = max(d.y, 0.0);
  /* thin high cloud, drawn out by the wind */ vec2 q = d.xz / (d.y + 0.16); float a = texture2D(spots, q * vec2(0.055, 0.16) + beat * vec2(0.00035, 0.0)).r, b = texture2D(spots, q * vec2(0.17, 0.42) + 0.3).g; float k = smoothstep(0.50, 0.86, a * 0.72 + b * 0.36) * smoothstep(0.03, 0.22, up) * (1.0 - smoothstep(0.55, 0.95, up)); c = mix(c, mix(vec3(0.93, 0.91, 0.88), skySun, 0.25), 0.50 * k);
  /* the sun one sees, soft at its rim, in its own haze */ float s = acos(clamp(dot(d, normalize(discAt)), -1.0, 1.0)); c = mix(c, vec3(1.0, 0.72, 0.30), disc * 0.70 * exp(-s * s * 14.0)); c = mix(c, vec3(1.05, 0.48, 0.06), disc * 0.85 * exp(-pow(max(s - 0.13, 0.0) * 13.0, 1.4))); c = mix(c, vec3(1.10, 0.42, 0.01), disc * smoothstep(0.158, 0.146, s)); c = mix(c, vec3(1.25, 0.56, 0.02), disc * smoothstep(0.14, 0.04, s) * 0.8);
  gl_FragColor = vec4(c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 200.0, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
    this.dome = quiet(new THREE.Mesh(new THREE.SphereGeometry(60, 20, 12), m)); this.dome.renderOrder = -10; this.dome.frustumCulled = false; root.add(this.dome); void dots;
  }
  /** Between hour `a` and hour `b` by `k`; `disc`: how much of the sun itself is seen, `rise`: how far it has come up. */
  show(a, b, k, scene, { disc = 0, rise = 1 } = {}) {
    const A = HOURS[a], B = HOURS[b], n = this.now, e = smooth(k); for (const q of HUES) n[q].copy(A[q]).lerp(B[q], e); for (const q of SUMS) n[q] = mix(A[q], B[q], e); const side = n.side * RAD, dir = (up, o) => o.set(Math.sin(side) * Math.cos(up * RAD), Math.sin(up * RAD), -Math.cos(side) * Math.cos(up * RAD)), from = dir(n.up, V());
    U.skyLow.value.copy(n.low); U.skyMid.value.copy(n.mid); U.skyHigh.value.copy(n.top); U.skySun.value.copy(n.glow); const seen = disc ? mix(1.0, n.high, smooth(rise)) : n.high; if (disc) { const s = 8 * RAD; U.sunTo.value.set(Math.sin(s) * Math.cos(seen * RAD), Math.sin(seen * RAD), -Math.cos(s) * Math.cos(seen * RAD)); } else dir(seen, U.sunTo.value); this.u.disc.value = disc; this.u.discAt.value.copy(U.sunTo.value); KIND.value = n.kind;
    const sun = document.querySelector('#sun')?.getObject3D('light'), fill = document.querySelector('#sun-sky')?.getObject3D('light'); if (!sun || !fill) return; const el = sun.el?.object3D ?? sun.parent; this.was ??= { sun, fill, scene, el, p: el.position.clone(), s: sun.intensity, c: sun.color.clone(), f: fill.intensity, a: fill.color.clone(), g: fill.groundColor.clone(), t: sun.target.position.clone(), n: sun.shadow.normalBias, r: sun.shadow.radius };
    el.position.copy(MIDDLE).addScaledVector(from, 14); el.updateMatrixWorld(); if (!sun.target.parent) scene.add(sun.target); sun.target.position.copy(MIDDLE); sun.target.updateMatrixWorld(); sun.color.copy(n.hue); sun.intensity = n.sun; sun.shadow.normalBias = 0.022; fill.intensity = n.fill; fill.color.copy(n.sky); fill.groundColor.copy(n.ground); this.front.intensity = n.face; this.front.color.copy(n.hue).lerp(new THREE.Color('#ffffff'), 0.45); this.rim.position.set(-from.x * 5, 3, -8); this.rim.color.copy(n.hue); this.rim.intensity = 0.7;
  }
  remove() { const w = this.was; if (w) { w.sun.color.copy(w.c); w.sun.intensity = w.s; w.sun.shadow.normalBias = w.n; w.sun.shadow.radius = w.r; w.el.position.copy(w.p); w.sun.target.position.copy(w.t); w.fill.color.copy(w.a); w.fill.groundColor.copy(w.g); w.fill.intensity = w.f; } for (const l of [this.front, this.rim]) { l.dispose(); l.target.removeFromParent(); l.removeFromParent(); } }
}
