/**
 * The lotus of "Day and night" (jheel.js): three pink flowers between their leaves on the water before the shore. They are shut at
 * night, open when the first sun reaches them and shut again in the evening: so also a flower knows day and night.
 *
 * Leaf, petals and threads are the photographs of textures/jalrani_lotus.webp. A petal is turned out from its foot by how far
 * its flower is open (`bloom`). All flowers are one net and one drawing call, the leaves a second. Registers nothing.
 */
import { TAU, WATER, mix, picture, quiet, some, swing } from './jheel-stuff.js';

/** Where they swim: x, z, how large, how each is turned. */
export const FLOWERS = [[-2.5, -3.72, 1.0, 0.4], [-3.35, -5.95, 0.95, 1.9], [-3.3, -4.75, 0.78, 2.8]];
const PADS = [[-2.22, -3.4, 0.24], [-2.86, -3.5, 0.28], [-2.12, -3.86, 0.18], [-2.95, -3.95, 0.24], [-3.4, -3.72, 0.3], [-3.62, -4.35, 0.27], [-3.0, -4.5, 0.2], [-3.72, -5.0, 0.28], [-2.98, -5.1, 0.25], [-3.05, -6.25, 0.24], [-3.75, -6.3, 0.27], [-3.05, -5.6, 0.2], [-4.0, -5.65, 0.26], [-4.2, -4.6, 0.3]];
/** Light that comes through a thin leaf from behind. */
const THIN = (much) => `
#if NUM_DIR_LIGHTS > 0
  { float to_ = max(0.0, dot(normalize(vViewPosition), -directionalLights[0].direction)); outgoingLight += diffuseColor.rgb * directionalLights[0].color * (${much.toFixed(3)} + ${(much * 2.4).toFixed(3)} * to_ * to_); }
#endif
#include <opaque_fragment>`;

export class Lotus {
  constructor(set) {
    this.map = picture('jalrani_lotus.webp'); this.o = new THREE.Object3D(); this.pads = this.leaves(); this.flowers = this.blossoms(); set.add(this.pads, this.flowers);
  }
  get ready() { return this.map.userData.ready; }
  /** Round leaves that lie on the water with a low rim, each with its slit, a little turned up here and there. */
  leaves() {
    const at = [], uv = [], index = [], rings = [0, 0.3, 0.72, 1], n = 16; rings.forEach((r) => { for (let j = 0; j <= n; j += 1) { const a = 0.1 + (j / n) * (TAU - 0.2); at.push(Math.cos(a) * r, 0.02 + 0.055 * r ** 5 * (0.7 + 0.5 * Math.cos(a * 3 + 1)) + 0.01 * Math.cos(a * 7) * r, Math.sin(a) * r); uv.push(0.25 + 0.246 * Math.cos(a) * r, 0.75 + 0.246 * Math.sin(a) * r); } }); for (let i = 0; i < rings.length - 1; i += 1) for (let j = 0; j < n; j += 1) { const a = i * (n + 1) + j, b = a + n + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); const m = new THREE.MeshStandardMaterial({ map: this.map, side: THREE.DoubleSide, alphaTest: 0.5, roughness: 0.82, envMapIntensity: 0.6 }); m.fog = false; m.userData.leafFinished = true; m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= vec3(0.40, 0.55, 0.34); if (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.25, 0.07), 0.6);').replace('#include <opaque_fragment>', THIN(0.05)); };
    const mesh = quiet(new THREE.InstancedMesh(g, m, PADS.length), true), c = new THREE.Color(); PADS.forEach((_, i) => mesh.setColorAt(i, c.setHSL(0.22 + 0.06 * some(i, 5), 0.4, 0.74 + 0.2 * some(i, 6)))); mesh.frustumCulled = false; return mesh;
  }
  blossoms() {
    const at = [], uv = [], foot = [], index = [], ROW = 4, COL = 2; for (const [many, long, wide, out, r, off] of [[8, 0.27, 0.115, 1.32, 0.05, 0], [8, 0.275, 0.12, 1.0, 0.042, 0.4], [7, 0.25, 0.105, 0.66, 0.034, 0.1], [4, 0.2, 0.1, 0.36, 0.026, 0.7]]) for (let k = 0; k < many; k += 1) {
      const a = ((k + off) / many) * TAU, b = at.length / 3, second = k % 2; for (let j = 0; j <= ROW; j += 1) for (let i = 0; i <= COL; i += 1) { const v = j / ROW, u = (i / COL) * 2 - 1; at.push(u * wide, v * long * (0.94 + 0.12 * some(k, many)), -u * u * wide * 0.42 * (1 - 0.4 * v)); uv.push(0.625 + 0.25 * second + 0.121 * u, 0.503 + 0.494 * v); foot.push(a, out, r, v); } for (let j = 0; j < ROW; j += 1) for (let i = 0; i < COL; i += 1) { const p = b + j * (COL + 1) + i, q = p + COL + 1; index.push(p, p + 1, q, q, p + 1, q + 1); }
    }
    { const b = at.length / 3, n = 14, put = (x, y, z, u, v) => { at.push(x, y, z); uv.push(u, v); foot.push(0, 0, 0, -1); }; put(0, 0.092, 0, 0.625, 0.375); for (let i = 0; i <= n; i += 1) { const a = (i / n) * TAU, c = Math.cos(a), s = Math.sin(a); put(c * 0.05, 0.09, s * 0.05, 0.625 + 0.07 * c, 0.375 + 0.07 * s); put(c * 0.088, 0.105, s * 0.088, 0.625 + 0.118 * c, 0.375 + 0.118 * s); put(c * 0.022, 0, s * 0.022, 0.625 + 0.1 * c, 0.375 + 0.1 * s); } for (let i = 0; i < n; i += 1) { const p = b + 1 + i * 3; index.push(b, p + 3, p, p, p + 3, p + 1, p + 1, p + 3, p + 4, p + 2, p, p + 5, p + 5, p, p + 3); } }
    const g = new THREE.BufferGeometry(); for (const [k, l, n] of [['position', at, 3], ['uv', uv, 2], ['foot', foot, 4], ['normal', at.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, n)); g.setIndex(index); const bloom = this.bloom = new THREE.InstancedBufferAttribute(new Float32Array(FLOWERS.length), 1), shine = this.shine = new THREE.InstancedBufferAttribute(new Float32Array(FLOWERS.length), 1); g.setAttribute('bloom', bloom); g.setAttribute('shine', shine);
    const m = new THREE.MeshStandardMaterial({ map: this.map, side: THREE.DoubleSide, alphaTest: 0.45, roughness: 0.6 }); m.fog = false; m.userData.leafFinished = true; m.onBeforeCompile = (s) => {
      const turn = 'float open = bloom * foot.y + (1.0 - bloom) * (0.05 + 0.1 * foot.y), v = foot.w, lean = open * (0.55 + 0.6 * v), c1 = cos(lean), s1 = sin(lean), c2 = cos(foot.x), s2 = sin(foot.x);';
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 foot; attribute float bloom, shine; varying vec2 vPart; varying float vShine;').replace('#include <beginnormal_vertex>', `vec3 objectNormal = vec3(0.0, 1.0, 0.0); ${turn} if (foot.w >= 0.0) { vec3 q = normalize(vec3(position.x * 7.0, 0.0, 1.0)); q = vec3(q.x, -q.z * s1, q.z * c1); objectNormal = vec3(q.x * c2 + q.z * s2, q.y, -q.x * s2 + q.z * c2); }`).replace('#include <begin_vertex>', 'vec3 transformed = position; vShine = shine; vPart = vec2(foot.w, bloom); if (foot.w >= 0.0) { vec3 q = vec3(position.x * mix(0.8, 1.0, bloom), position.y * c1 - position.z * s1, position.y * s1 + position.z * c1 + foot.z); q.y += 0.02; transformed = vec3(q.x * c2 + q.z * s2, q.y, -q.x * s2 + q.z * c2); }');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPart; varying float vShine;').replace('#include <map_fragment>', '#include <map_fragment>\n  if (vPart.x >= 0.0) { diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.3)) * vec3(1.08, 0.94, 1.0); diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(0.0, 0.5, vPart.x)); }').replace('#include <opaque_fragment>', `  outgoingLight += vShine * vPart.y * vec3(1.0, 0.62, 0.34) * (vPart.x < 0.0 ? 1.1 : 0.5 * (1.0 - vPart.x) + 0.1);${THIN(0.10)}`);
    }; const mesh = quiet(new THREE.InstancedMesh(g, m, FLOWERS.length), true); mesh.frustumCulled = false; return mesh;
  }
  /** `open`: how far the hour has opened them; `touch`: what has been touched; `water`: takes the rings and the mirror. */
  show(open, clock, touch, water) {
    const { o } = this, rock = (x, z) => 0.012 * Math.sin(clock * 0.8 + x * 2.1) + 0.007 * Math.sin(clock * 1.7 + z * 5); FLOWERS.forEach(([x, z, big, turn], i) => {
      let k = open - 0.12 * i * (1 - open) * open * 4, nod = 0, shine = 0.35 * touch.warm(`lotus${i}`), up = 0; touch.of(`lotus${i}`, (n, t, at) => { const h = Math.min(1, t / 0.35) * (1 - Math.min(1, Math.max(0, t - 2.6) / 1.2)); if (n) { k = mix(k, k > 0.5 ? 0.18 : 0.9, h * h * (3 - 2 * h)); nod += swing(t, 1.1, 1.5) * 0.12; } else { k = mix(k, 1.12, h * h * (3 - 2 * h)); shine += h * 0.55; nod += swing(t, 1.4, 1.2) * 0.2; up += 0.05 * h; } water.ring(x, z, clock - t, 0.7); void at; });
      o.position.set(x, WATER + 0.105 + rock(x, z) + up, z); o.rotation.set(0.10 + nod, turn, nod * 0.6 + 0.02 * Math.sin(clock * 0.9 + i)); o.scale.setScalar(big * 1.05); o.updateMatrix(); this.flowers.setMatrixAt(i, o.matrix); this.bloom.setX(i, Math.max(0, k)); this.shine.setX(i, shine); water.stand(i, [x, WATER + 0.13 * big, z], [0.24 * big * mix(0.6, 1, k), 0.12 * big, 0.24 * big * mix(0.6, 1, k)], [0.62, 0.3, 0.38], 0.8);
    });
    PADS.forEach(([x, z, r], i) => { o.position.set(x, WATER + 0.012 + 0.35 * rock(x, z), z); o.rotation.set(0.03 * Math.sin(clock * 0.7 + i), i * 2.4, 0.03 * Math.cos(clock * 0.6 + i * 2)); o.scale.set(r, r, r); o.updateMatrix(); this.pads.setMatrixAt(i, o.matrix); }); this.flowers.instanceMatrix.needsUpdate = this.pads.instanceMatrix.needsUpdate = this.bloom.needsUpdate = this.shine.needsUpdate = true;
  }
  remove() { for (const m of [this.pads, this.flowers]) { m.geometry.dispose(); m.material.dispose(); m.dispose(); m.removeFromParent(); } this.map.dispose(); }
}
