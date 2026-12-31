/**
 * The rosettes of the snow leopard (yatra-janwar.js): a small block of space filled with rings, made of numbers. Where the skin cuts through a ring one sees a
 * rosette, so each is a little different and none is stretched. On its legs, its face and its belly they are small full spots. Registers nothing.
 */
import { clamp01, smooth, some } from './yatra-stuff.js';

let block = null;
/** N x N x N numbers that repeat: red the rings of the flank, green small full spots. `n`: how many rosettes along an edge. */
export function spots(N = 72, n = 6) {
  if (block) return block; const data = new Uint8Array(N * N * N * 2), wrap = (v) => ((v % n) + n) % n;
  for (let z = 0; z < N; z += 1) for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
    const p = [x, y, z].map((v) => (v / N) * n), c = p.map(Math.floor); let best = 9, two = 9, who = 0, way = 0; for (let k = -1; k <= 1; k += 1) for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) { const id = wrap(c[0] + i) + n * (wrap(c[1] + j) + n * wrap(c[2] + k)), dx = c[0] + i + 0.5 + 0.62 * (some(id, 1) - 0.5) - p[0], dy = c[1] + j + 0.5 + 0.62 * (some(id, 2) - 0.5) - p[1], dz = c[2] + k + 0.5 + 0.62 * (some(id, 3) - 0.5) - p[2], d = Math.hypot(dx, dy, dz); if (d < best) { two = best; best = d; who = id; way = Math.atan2(dy, dz + dx); } else if (d < two) two = d; }
    // A ring broken in two or three places; between two rings a little pale fur stays.
    const r = 0.34 + 0.07 * some(who, 5), open = 0.5 + 0.5 * Math.sin(way * 2 + 6 * some(who, 6)) * Math.sin(way * 3 + 5 * some(who, 7)), apart = smooth((two - best - 0.04) / 0.14), o = (z * N * N + y * N + x) * 2;
    data[o] = 255 * clamp01(1 - Math.abs(best - r) / 0.17) * (0.55 + 0.45 * open) * apart; data[o + 1] = 255 * clamp01(1 - best / 0.62) * apart;
  }
  block = new THREE.Data3DTexture(data, N, N, N); block.format = THREE.RGFormat; block.minFilter = block.magFilter = THREE.LinearFilter; block.wrapS = block.wrapT = block.wrapR = THREE.RepeatWrapping; block.unpackAlignment = 1; block.needsUpdate = true; return block;
}
export const letSpotsGo = () => { block?.dispose(); block = null; };

/** Lays them on a coat (yatra-body.js: `furStuff`). */
export function rosettes(material) {
  const stone = { value: 0 }; material.userData.more = (s) => {
    s.uniforms.stone = stone; s.uniforms.spots = { value: spots() }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vRest = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler3D; uniform sampler3D spots; uniform float stone; varying vec3 vRest;').replace('// The hair lies along the body (z)', `{ vec3 r = vRest; float leg = smoothstep(0.42, 0.30, r.y) * step(-0.62, r.z), face = smoothstep(0.42, 0.50, r.z) * smoothstep(0.50, 0.56, r.y), tail = smoothstep(-0.52, -0.62, r.z), small = max(leg, face), under = smoothstep(0.40, 0.34, r.y) * (1.0 - leg) * (1.0 - tail);
    r += 0.012 * vec3(sin(r.y * 40.0), sin(r.z * 37.0), sin(r.x * 45.0)); float ring = smoothstep(0.22, 0.52, texture(spots, r * 2.05).r), dot_ = smoothstep(0.48, 0.66, texture(spots, r * mix(2.9, 5.0, face) + 0.31).g), band = smoothstep(0.35, 0.75, sin(r.z * 52.0 + 1.5 * sin(r.y * 18.0)));
    float ink = mix(mix(ring, dot_, small), max(band, 0.5 * ring), tail) * (1.0 - 0.8 * under), pale = smoothstep(0.25, 0.75, dot(diffuseColor.rgb, vec3(0.33))); ink *= mix(1.0, 0.75, face) * mix(0.75, 1.0, pale); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.040, 0.034, 0.030), 0.86 * ink * (1.0 - stone)); if (stone > 0.0) { vec3 grey = mix(vec3(0.13, 0.118, 0.115), vec3(0.33, 0.295, 0.27), smoothstep(0.25, 0.7, texture(spots, vRest * 1.1).g * 0.7 + 0.35 * texture(spots, vRest * 3.7).r)); grey = mix(grey, vec3(0.62, 0.64, 0.68), smoothstep(0.30, 0.15, r.z) * smoothstep(0.03, 0.09, r.y - 0.60 + 0.10 * (texture(spots, vRest * 2.3).r - 0.5))); diffuseColor.rgb = mix(diffuseColor.rgb, grey, stone * 0.96); } /* she lies so still that she looks like a rock */ }
  // The hair lies along the body (z)`);
  }; return stone;
}
