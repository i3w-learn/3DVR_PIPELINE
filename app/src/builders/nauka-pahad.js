/**
 * The wooded hills behind the words of "Three-letter words" (nauka.js): three depths of rounded slopes, all crowns of trees, with the light of the hour on them
 * and haze that grows paler towards their foot. Every place on the river has its own line of hills (`HILLS[place]`). Registers nothing.
 */
import { L } from './nauka-gagan.js';
import { quiet } from './nauka-stuff.js';

const C = (h) => new THREE.Color(h), RAD = Math.PI / 180;
/** A round back: middle and half width in degrees to the side, height in degrees above the eye; `n` how square its shoulders are. */
const back = (c, w, h, n = 2) => (a) => h * Math.exp(-(Math.abs((a - c) / w) ** n));
const line = (low, ...list) => (a) => low + Math.hypot(...list.map((f) => f(a)));
/**
 * For each place the far, the middle and the near slope: `r` metres away, `up(degrees)` its line, colours in light and shade, `mist` how much air lies before it.
 * The far one always stands higher than the word before it, so that the word has one calm tone behind it.
 */
export const HILLS = [
  { haze: '#f2d9ae', side: -1, list: [ /* sunrise: gold light, blue air; a long back that falls to the right */
    { r: 60, up: line(6, back(2, 34, 26, 3), back(30, 26, 23)), lit: '#5f9a84', dark: '#1f5f6c', mist: 0.10, crown: 2.5 },
    { r: 50, up: line(3, back(50, 24, 17), back(-26, 20, 11)), lit: '#8fb850', dark: '#2c7048', mist: 0.08, crown: 2.2 },
    { r: 42, up: line(2, back(-52, 22, 9), back(30, 26, 5.5)), lit: '#b4c850', dark: '#3f7c34', mist: 0.04, crown: 2.0 }] },
  { haze: '#cfe6ee', side: -1, list: [ /* morning by the salt: blue hills, a saddle to the left, high to the right */
    { r: 62, up: line(6, back(20, 32, 29, 4), back(-40, 18, 19)), lit: '#4f94b0', dark: '#1c5a80', mist: 0.10, crown: 2.5 },
    { r: 52, up: line(3, back(-26, 24, 13), back(64, 18, 15)), lit: '#62a890', dark: '#1f6a70', mist: 0.10, crown: 2.2 },
    { r: 44, up: line(2, back(2, 30, 5), back(50, 20, 7)), lit: '#80b86a', dark: '#2c7850', mist: 0.08, crown: 2.0 }] },
  { haze: '#d4ecc8', side: -1, list: [ /* noon by the pond: fresh green, two round heads */
    { r: 58, up: line(7, back(-4, 24, 29, 3), back(34, 24, 27, 3)), lit: '#4fa05c', dark: '#125c48', mist: 0.08, crown: 2.5 },
    { r: 48, up: line(3, back(-46, 22, 16), back(60, 18, 15), back(18, 16, 9)), lit: '#74b83c', dark: '#1f7034', mist: 0.05, crown: 2.2 },
    { r: 40, up: line(2, back(-60, 20, 9), back(4, 24, 5)), lit: '#98cc3c', dark: '#2f8228', mist: 0.02, crown: 2.0 }] },
  { haze: '#f8e2b4', side: 1, list: [ /* afternoon by the sand: a high shoulder on the left, long slopes to the right */
    { r: 61, up: line(6, back(-12, 28, 29, 3), back(24, 30, 25)), lit: '#7fb062', dark: '#236a62', mist: 0.08, crown: 2.5 },
    { r: 51, up: line(3, back(-54, 20, 19), back(44, 20, 12)), lit: '#a2c44a', dark: '#2f7c42', mist: 0.06, crown: 2.2 },
    { r: 43, up: line(2, back(-10, 18, 6), back(64, 18, 9)), lit: '#c0cc48', dark: '#4f8a34', mist: 0.04, crown: 2.0 }] },
  { haze: '#ffdc8c', side: 1, list: [ /* late gold by the honey tree: soft rolling hills */
    { r: 59, up: line(7, back(12, 36, 29, 4), back(-44, 18, 22)), lit: '#a4aa3e', dark: '#256452', mist: 0.08, crown: 2.5 },
    { r: 49, up: line(3, back(-24, 18, 14), back(14, 20, 9), back(58, 16, 14)), lit: '#d0b430', dark: '#3f7a34', mist: 0.05, crown: 2.2 },
    { r: 41, up: line(2, back(-44, 16, 7), back(36, 20, 6)), lit: '#dcc02e', dark: '#54842c', mist: 0.03, crown: 2.0 }] },
  { haze: '#c9808c', side: 1, list: [ /* dusk by the palace: low violet hills, far away */
    { r: 62, up: line(5, back(-40, 26, 15), back(54, 28, 14)), lit: '#7c68a0', dark: '#3c4080', mist: 0.14, crown: 2.6 },
    { r: 52, up: line(3, back(-66, 20, 11), back(16, 34, 5), back(70, 16, 10)), lit: '#604f8c', dark: '#30346c', mist: 0.10, crown: 2.3 }] },
];
/** The slopes of one place as one mesh of a few hundred corners; the crowns are reckoned in the picture. */
export function hills(place) {
  const { list, haze, side } = HILLS[place], p = [], at = [], own = [], lit = [], dark = [], idx = [], N = 84, A0 = -84, A1 = 84;
  list.forEach(({ r, up, lit: l, dark: d, mist, crown }, q) => { const a1 = C(l), b1 = C(d), high = (a) => 1.15 + r * Math.tan(up(a) * RAD) * Math.min(1, (84 - Math.abs(a)) / 16); for (let i = 0; i <= N; i += 1) { const a = A0 + ((A1 - A0) * i) / N, h = high(a), s = (high(a + 0.5) - high(a - 0.5)) / (r * RAD), f = p.length / 3; for (const y of [-1.2, h + crown]) { p.push(Math.sin(a * RAD) * r, y, -Math.cos(a * RAD) * r); at.push(a * RAD * r, y, h, s); own.push(mist, crown, q * 7.3 + place * 3.1); lit.push(a1.r, a1.g, a1.b); dark.push(b1.r, b1.g, b1.b); } if (i) idx.push(f - 2, f, f - 1, f - 1, f, f + 1); } });
  const g = new THREE.BufferGeometry(); for (const [n, v, s] of [['position', p, 3], ['at', at, 4], ['own', own, 3], ['lit', lit, 3], ['dark', dark, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(v, s)); g.setIndex(idx);
  const m = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: { haze: { value: C(haze) }, side: { value: side }, clock: L.clock }, vertexShader: 'attribute vec4 at; attribute vec3 own, lit, dark; varying vec4 vAt; varying vec3 vOwn, vLit, vDark; void main() { vAt = at; vOwn = own; vLit = lit; vDark = dark; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: /* glsl */ `varying vec4 vAt; varying vec3 vOwn, vLit, vDark; uniform vec3 haze; uniform float side;
float some(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() { float D = vOwn.y; vec2 p = vAt.xy / D; const float STEP = 0.40; float got = 0.0, sun = 0.0, tint = 0.0, soft = fwidth(p.y) * 1.6 + 0.05; float first = ceil((p.y - 0.62) / STEP);
  /* crowns stand in rows up the slope; the lower row hides the foot of the next */ for (int k = 0; k < 4; k += 1) { float row = first + float(k), off = 0.5 * mod(row, 2.0) + some(vec2(row, vOwn.z)) * 0.3, cell = floor(p.x + off); float a = 0.0, s = 0.0, t = 0.0; for (int j = -1; j < 2; j += 1) { float c = cell + float(j), e1 = some(vec2(c, row + vOwn.z)), e2 = some(vec2(c + 31.0, row - vOwn.z)); vec2 m = vec2(c + 0.5 + 0.34 * (e1 - 0.5) - off, row * STEP + 0.16 * (e2 - 0.5)); /* near the line of the hill the crowns are smaller, so that it is round and never a stair */ float room = vAt.z / D + (m.x - p.x) * vAt.w - m.y; if (room < 0.0) continue; vec2 d = (p - m) / ((0.60 + 0.16 * e2) * mix(0.42, 1.0, smoothstep(0.0, 0.6, room))); float w = atan(d.y, d.x), l = length(d * vec2(1.0, 1.12)) + 0.035 * sin(w * 5.0 + e1 * 40.0) + 0.025 * sin(w * 9.0 + e2 * 30.0); float o = smoothstep(1.0, 1.0 - soft * 1.8, l); if (o <= a) continue; a = o; s = 0.5 + 0.5 * dot(normalize(vec3(d, 0.75)), normalize(vec3(0.75 * side, 0.85, 0.35))); s *= 0.72 + 0.28 * smoothstep(-0.9, 0.2, d.y); t = e1; } sun += (1.0 - got) * a * s; tint += (1.0 - got) * a * t; got += (1.0 - got) * a; if (got > 0.99) break; }
  if (got < 0.02) discard; sun /= got; tint /= got; /* the farther, the softer */ float near = clamp(1.0 - (D - 2.0) * 1.15, 0.0, 1.0); sun = mix(0.60, sun, near); tint = mix(0.5, tint, 0.4 + 0.6 * near); /* folds of the slope: broad light and shade */ float u = vAt.x * 0.085 + vOwn.z + vAt.y * 0.075 * side + 0.35 * sin(vAt.y * 0.16 + vOwn.z), fold = 0.5 + 0.32 * sin(u * 1.7) + 0.18 * sin(u * 0.73 + 1.3); float light = clamp(0.62 * sun + 0.30 * fold + 0.02 + 0.10 * (tint - 0.5), 0.0, 1.0); vec3 c = 0.62 * mix(vDark, vLit, smoothstep(0.10, 0.95, light));
  /* air: a little everywhere, much at the foot */ float down = 1.0 - clamp(vAt.y / max(4.0, vAt.z), 0.0, 1.0); c = mix(c, haze * 0.72, clamp(vOwn.x + 0.50 * down * down * down, 0.0, 0.92)); gl_FragColor = vec4(c, got);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }))); m.frustumCulled = false; return m;
}
