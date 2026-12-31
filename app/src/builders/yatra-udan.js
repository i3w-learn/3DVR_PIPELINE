/**
 * What flies in the air of yatra.js: sand and snow that the wind drives over the ground, flakes that fall, breath in the cold, the snow a bear shakes off, bubbles, puffs under feet.
 * All soft round dots with no hard edge, one net, one call. Registers nothing.
 */
import { standing } from './yatra-chaal.js';
import { L, WATER } from './yatra-jagah.js';
import { TAU, V, clamp01, dots, during, mix, quiet, smooth, some } from './yatra-stuff.js';

const MANY = 640;
export class Udan {
  constructor(set) {
    const S = 64, d = new Uint8Array(S * S * 4); for (let j = 0; j < S; j += 1) for (let i = 0; i < S; i += 1) { const r = Math.hypot(i - 31.5, j - 31.5) / 31, o = (j * S + i) * 4; d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = 255 * (1 - smooth(r)) ** 1.4; } this.map = dots(d, S, S, {}); this.map.colorSpace = THREE.NoColorSpace;
    const g = this.g = new THREE.InstancedBufferGeometry(), a = (n, k) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(MANY * k), k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; }; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.at = a('at', 4); this.hue = a('hue', 4); this.long = a('wide', 1); g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { map: { value: this.map } }, vertexShader: 'attribute vec4 at; attribute vec4 hue; attribute float wide; varying vec4 vHue; varying vec2 vSpot; void main() { vHue = hue; vSpot = position.xy * 0.5 + 0.5; vec4 p = modelViewMatrix * vec4(at.xyz, 1.0); float s = length(modelMatrix[0].xyz) * at.w; p.xy += position.xy * s * vec2(wide, 1.0); vHue.a *= smoothstep(0.5, 1.3, -p.z); gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform sampler2D map; varying vec4 vHue; varying vec2 vSpot; void main() { gl_FragColor = vec4(vHue.rgb, vHue.a * texture2D(map, vSpot).a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }); this.mesh = quiet(new THREE.Mesh(g, m)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; set.add(this.mesh);
  }
  add(x, y, z, size, [r, g, b], a, wide = 1) { if (a < 0.004 || this.n >= MANY) return; const n = this.n; this.at.setXYZW(n, x, y, z, size); this.hue.setXYZW(n, r, g, b, a); this.long.setX(n, wide); this.n += 1; }
  /** A burst from one place: `s` seconds after it began. */
  burst(s, [x, y, z], { many = 12, wide = 0.3, high = 0.3, size = 0.03, long = 0.9, hue = [0.86, 0.90, 0.95], strong = 0.7, seed = 0, fall = 1.2 } = {}) { if (s <= 0 || s >= long) return; const k = s / long; for (let i = 0; i < many; i += 1) { const a = some(i, seed + 1) * TAU, r = wide * Math.sqrt(some(i, seed + 2)) * (1 - (1 - k) ** 2), u = high * some(i, seed + 3); this.add(x + Math.cos(a) * r, Math.max(0.01, y + u * 2.4 * k - fall * k * k * high), z + Math.sin(a) * r, size * (0.6 + 0.9 * some(i, seed + 4)) * (0.7 + 0.9 * k), hue, strong * (1 - k) ** 1.3 * Math.min(1, k * 12)); } }
  show(i, t, clock, w, eye, poses, hue, acts) {
    this.n = 0; this.stand ??= standing([[0.084, 0.026, -0.01], [-0.084, 0.026, -0.01]]); const { x: sand, y: ice, z: high } = L.sky.value, cold = 1 - sand, k = (eye[3] ?? eye[1]) / 1.26, low = eye[1] - (eye[3] ?? eye[1]), half = w.split ? eye[0] + 0.02 : null, air = eye[1] < 0.05 ? 0 : 1, h = [mix(hue.r, 1, 0.12), mix(hue.g, 1, 0.12), mix(hue.b, 1, 0.12)], wind = w.storm; void ice;
    // The wind over the ground: long low veils, more in the storm of the change.
    const veils = air * Math.round(16 + 130 * wind); for (let q = 0; q < veils; q += 1) { const speed = 0.35 + 0.35 * some(q, 1) + 2.6 * wind, life = 3.2, s = clock / life + some(q, 2), u = s % 1, n = Math.floor(s), z = eye[2] - k * (1.7 + 7 * some(q + n * 7, 3)), x = eye[0] + k * (-5 + 9 * some(q + n * 5, 4)) + speed * k * (u - 0.3) * life, y = k * (0.03 + (0.10 + 2.3 * wind) * some(q + n * 3, 5) ** (2 - wind)); this.add(x, y, z, k * (0.09 + 0.30 * wind * some(q, 6) + 0.05 * some(q, 7)), h, (0.10 + 0.26 * wind) * Math.sin(Math.PI * u), 3.2); }
    // Flakes.
    const flakes = air * Math.round(110 * smooth((cold - 0.3) / 0.6)); for (let q = 0; q < flakes; q += 1) { const s = clock * (0.11 + 0.05 * some(q, 11)) + some(q, 12), u = s % 1, n = Math.floor(s), z = eye[2] - k * (1.5 + 6.5 * some(q + n, 13)), x = eye[0] + k * (-5 + 10 * some(q + n * 3, 14)) + k * (0.9 + 5 * wind) * u + 0.10 * k * Math.sin(clock * 1.3 + q); if (half !== null && x < half + (eye[2] - z) * L.split.value.y) continue; this.add(x, low + k * 3.2 * (1 - u), z, k * (0.012 + 0.012 * some(q, 15)), [0.90, 0.93, 0.97], 0.75 * Math.min(1, u * 8, (1 - u) * 8)); }
    // Breath in the cold.
    for (const [n, y, a] of [['bear', 1.05, 1.15], ['yak', 0.95, 1.2], ['leopard', 0.62, 0.62], ['goat', 1.0, 0.72]]) { const p = poses[n]; if (!p || i < 6 || i > 10) continue; const s = (clock / 3.1) % 1; for (let q = 0; q < 5; q += 1) { const u = clamp01(s * 1.5 - q * 0.05); if (u > 0 && u < 1) this.add(p.x + Math.sin(p.yaw) * (a + 0.35 * u) + 0.03 * q, p.y + p.hip[0] + y + 0.12 * u, p.z + Math.cos(p.yaw) * (a + 0.35 * u), 0.03 + 0.12 * u, [0.93, 0.95, 0.98], 0.16 * Math.sin(Math.PI * u)); } }
    // The bear shakes the snow out of its fur: a cloud with the sun in it.
    if (i === 6 && poses.bear) { const s = t - acts.at(6, 'fur') + 0.10, p = poses.bear; for (let q = 0; q < 6; q += 1) this.burst(s - q * 0.20, [p.x - 0.1, 0.95, p.z], { many: 26, wide: 1.05, high: 0.60, size: 0.026, long: 1.0, hue: q % 2 ? [1.0, 0.86, 0.62] : [0.92, 0.94, 0.98], strong: 0.95, seed: q * 9, fall: 3 }); for (let q = 0; q < 5; q += 1) this.burst(s - 0.15 - q * 0.25, [p.x - 0.35 + 0.18 * q, 1.0, p.z + 0.1], { many: 3, wide: 0.7, high: 0.4, size: 0.24, long: 1.3, hue: [1.0, 0.88, 0.70], strong: 0.30, seed: 70 + q, fall: 1 }); }
    // The penguin: snow under its belly, a splash, a trail of bubbles, a splash again.
    if (i === 7 && poses.penguin) { const in_ = acts.at(7, 'swim') - 0.02, out = in_ + 4.28, p = poses.penguin; for (const [at, x] of [[in_, 1.0], [out, 1.12]]) { this.burst(t - at, [x, -0.02, -4.4], { many: 34, wide: 0.40, high: 0.55, size: 0.030, long: 0.85, hue: [0.86, 0.95, 0.97], strong: 0.9, seed: 5, fall: 2.6 }); } this.burst(t - in_ + 0.45, [1.35, 0.02, -4.3], { many: 14, wide: 0.35, high: 0.12, size: 0.03, long: 0.6, strong: 0.7, seed: 61 });
      const swims = t - in_; if (swims > 0 && swims < 5.6) for (let q = 0; q < 110; q += 1) { const life = 1.5, born = q * 0.040, s = swims - born; if (s < 0 || s > life || born > 4.2) continue; const a = this.wake(acts, born + in_, q); if (!a) continue; const u = s / life, y = a[1] + 0.12 + 0.05 * some(q, 23) + 0.42 * s * (0.5 + 0.5 * some(q, 21)); if (y > WATER - 0.01) continue; this.add(a[0] + 0.16 * (some(q, 22) - 0.5) + 0.02 * Math.sin(s * 9 + q), y, a[2] + 0.10 * (some(q, 24) - 0.5) + 0.12, 0.020 + 0.036 * some(q, 25) ** 2, [0.93, 1.0, 1.0], 1.0 * Math.min(1, s * 9) * (1 - u) ** 0.6); } }
    // The lizard throws up the sand behind it.
    if (i === 3) for (const [w0, [a, over, from, to]] of acts.runs().entries()) for (let q = 0; q < 9; q += 1) { const f = q / 9, s = t - a - over * f * 0.9; if (s > 0 && s < 0.7) this.burst(s, [mix(from[0], to[0], f), 0.004, mix(from[1], to[1], f)], { many: 9, wide: 0.060, high: 0.085, size: 0.0125, long: 0.70, hue: [0.66, 0.41, 0.17], strong: 1.0, seed: 40 + q + 11 * w0, fall: 1.5 }); }
    // Snow and dust under the goat's hooves.
    if (i === 10) acts.jumps().forEach((at, q) => { const [x, y, z] = acts.ledges()[q + 1]; this.burst(t - at - 0.60, [x, y + 0.02, z], { many: 16, wide: 0.38, high: 0.14, size: 0.035, long: 0.7, strong: 0.7, seed: 80 + q }); });
    void V; void during; void high;
  }
  /** All of this picture is written. */
  done() {
    this.g.instanceCount = this.n; for (const b of [this.at, this.hue, this.long]) b.needsUpdate = true;
  }
  /** Where the penguin was at second `at` (each place is worked out once). */
  wake(acts, at, q) { const key = `${acts.lang}|${q}`; this.known ??= new Map(); if (!this.known.has(key)) { const H = [[0.084, 0.026, -0.01], [-0.084, 0.026, -0.01]], p = acts.penguin(7, at, { S: this.stand, H, child: [0, 0, 0] }); this.known.set(key, p?.under ? [p.x, p.y, p.z] : null); } return this.known.get(key); }
  remove() { this.map.dispose(); }
}
