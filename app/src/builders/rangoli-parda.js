/**
 * The cloth that hangs over the low wall behind the row in "Patterns" (rangoli.js): one deep calm colour, so that each thing of
 * the row stands out before it, and along its upper edge a fine woven border of gold. For every step another cloth: the new one
 * is thrown over the wall and unrolls down over the old. Registers nothing.
 */
import { BENCH, NEAR } from './rangoli-chauki.js';
import { sunlit } from './rangoli-patthar.js';
import { TAU, clamp01, patch, shady, smooth } from './rangoli-stuff.js';

/** The cloths, deep enough that red, gold, clay and wood shine before them. */
const HUES = { plum: '#3a0d2c', green: '#083423', indigo: '#121a4c', teal: '#05343d' };
/** The cloth of each step. */
export const CLOTH = ['indigo', 'green', 'indigo', 'teal', 'indigo', 'green', 'plum', 'indigo'];
export class Parda {
  constructor(set) {
    const B = BENCH, nx = 84, W = B.half + 0.03, over = 0.045, rows = [[-0.10, B.back - 0.13], [-0.02, B.back - 0.10], [0.012, B.back - 0.05], [0.0, B.back + 0.004], [-0.05, B.back + over * 0.5], [-0.16, B.back + over * 0.62], [-0.30, B.back + over * 0.7], [B.top - B.wall + 0.001, B.back + over * 0.74]], p = [], uv = [], id = [];
    for (let i = 0; i <= nx; i += 1) { const u = i / nx, x = (u - 0.5) * 2 * W; rows.forEach(([y, z], j) => { const hang = smooth((j - 3) / 4), fold = hang * (0.014 * Math.sin(u * TAU * 7.5 + 0.6 * Math.sin(u * 19)) + 0.006 * Math.sin(u * TAU * 17 + 1)); p.push(x, B.wall + y + 0.014, z + fold); uv.push(x, -y); }); }
    const m = rows.length; for (let i = 0; i < nx; i += 1) for (let j = 0; j < m - 1; j += 1) { const a = i * m + j, b = a + 1, c = a + m, d = c + 1; id.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals();
    const M = this.mat = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, envMapIntensity: 0.45, side: THREE.DoubleSide }), u = this.u = { uOld: { value: new THREE.Color(HUES.indigo) }, uNew: { value: new THREE.Color(HUES.indigo) }, uDown: { value: 2 } };
    sunlit(M, { name: 'parda', front: false, more: (s) => {
      Object.assign(s.uniforms, u); s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nvarying vec2 vCloth; uniform float uDown;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvCloth = uv; { float d = uv.y - uDown; transformed.z += 0.022 * exp(-d * d / 0.0012); }']]);
      s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying vec2 vCloth; uniform vec3 uOld, uNew; uniform float uDown; float gold;'], ['#include <map_fragment>', `#include <map_fragment>
  { float x = vCloth.x, y = vCloth.y, d = y - uDown, w = fwidth(y) + 0.0004, wx = fwidth(x) + 0.0004; vec3 c = mix(uNew, uOld, smoothstep(-w, w, d)); c *= 1.0 - 0.55 * exp(-max(d, 0.0) / 0.03) * step(0.0, d) + 0.35 * exp(-d * d / 0.00016);
    /* thread over thread, seen only from near */ float near = 1.0 - smoothstep(0.0016, 0.0045, max(w, wx)); c *= 1.0 + 0.10 * near * sin(x * 1500.0) * sin(y * 1500.0);
    /* the border: two fine lines, and between them step after step a small lozenge */ float a = 1.0 - smoothstep(0.0026, 0.0026 + w, abs(y - 0.020)), b = 1.0 - smoothstep(0.0026, 0.0026 + w, abs(y - 0.066)), k = abs(fract(x / 0.05) - 0.5) * 2.0, q = abs(y - 0.043) / 0.0165 + k * 0.92, z = 1.0 - smoothstep(0.62 - w * 40.0, 0.62 + w * 40.0, q);
    gold = clamp(a + b + z, 0.0, 1.0); c = mix(c, vec3(0.62, 0.30, 0.045), gold); diffuseColor.rgb = c; }`], ['#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.42, gold);'], ['#include <metalnessmap_fragment>', 'float metalnessFactor = 0.55 * gold;'],
        ['#include <opaque_fragment>', '{ float rim = pow(1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0), 3.0); outgoingLight += diffuseColor.rgb * rim * 0.5; }\n#include <opaque_fragment>']]); } });
    this.mesh = shady(new THREE.Mesh(g, M), false, true); set.add(this.mesh);
    /* with a headset on the same cloth hangs before the low shelf too, behind what the child may choose */ const n2 = 40, high = B.low - 0.045 - NEAR.y, q = new THREE.PlaneGeometry(W * 1.94, high, n2, 1), P = q.attributes.position, U = q.attributes.uv; for (let i = 0; i < P.count; i += 1) { const x = P.getX(i), low = P.getY(i) < 0; P.setZ(i, (low ? 0.022 : 0.006) + (low ? 0.012 : 0.003) * Math.sin(x * 14 + 0.6 * Math.sin(x * 5))); U.setXY(i, x, low ? high : 0); } q.computeVertexNormals(); const m2 = this.low = shady(new THREE.Mesh(q, M), false, true); m2.position.set(0, NEAR.y + high / 2, B.lowFront + 0.008); m2.visible = false; set.add(m2);
  }
  /** The cloth of step `i`; at the end of the step (`left`: how many seconds it still has) the next one comes. */
  show(i, left, lens = false) { this.low.visible = lens; const u = this.u, k = clamp01((1.05 - left) / 0.95), next = CLOTH[Math.min(i + 1, CLOTH.length - 1)]; u.uOld.value.set(HUES[CLOTH[i]]); u.uNew.value.set(HUES[next]); u.uDown.value = next === CLOTH[i] || k <= 0 ? -0.2 : -0.1 + 0.62 * smooth(k); }
}
