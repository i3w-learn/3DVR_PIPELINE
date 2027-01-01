/**
 * Small things in the wide sky of "Things that fly" (tekri.js): birds far off that beat their wings, the white trail behind the aeroplane, soft lights (lamps in the
 * evening, sparks, stars), and the paper birds of the game that go round over the tree. All of them are few triangles. Registers nothing.
 */
import { TAU, U, V, clamp01, mix, quiet, smooth, some } from './tekri-stuff.js';

const cloth = (count) => new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage);
/** Birds far off: two wings of two triangles each and a slim body. */
export class Jhund {
  constructor(on, many = 16) {
    this.many = many; const g = new THREE.InstancedBufferGeometry(), p = [], w = [], put = (x, y, z, k) => { p.push(x, y, z); w.push(k); }; for (const s of [1, -1]) { put(0, 0, 0.10, 0); put(0, 0, -0.10, 0); put(s * 0.36, 0, 0.13, 0.5); put(s * 0.36, 0, -0.08, 0.5); put(s * 0.92, 0, -0.06, 1); } put(0, 0.01, 0.34, 0); put(0.05, 0, 0, 0); put(-0.05, 0, 0, 0); put(0.05, 0, -0.42, 0); put(-0.05, 0, -0.42, 0);
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('wing', new THREE.Float32BufferAttribute(w, 1)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 5, 7, 6, 7, 8, 6, 7, 9, 8, 10, 11, 12, 12, 11, 13, 12, 13, 14]); this.A = cloth(many); this.B = cloth(many); g.setAttribute('spot', this.A); g.setAttribute('how', this.B);
    const m = new THREE.ShaderMaterial({ uniforms: { hue: { value: new THREE.Color('#3b4657') }, air: { value: new THREE.Color('#a9bfe0') }, lit: { value: new THREE.Color('#ffd9a0') } }, side: THREE.DoubleSide, toneMapped: false, vertexShader: 'attribute float wing; attribute vec4 spot; attribute vec4 how; varying float vUp; void main() { float a = how.y, bend = a * (0.75 + 0.5 * wing); vec3 p = position; float r = abs(p.x), s = sign(p.x); p.x = s * r * cos(bend * step(0.06, r)); p.y += r * sin(bend) * step(0.06, r); vUp = 0.5 + 0.5 * sin(a) * s; float c = cos(how.x), d = sin(how.x); p = vec3(p.x * c + p.z * d, p.y, -p.x * d + p.z * c) * spot.w + spot.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }', fragmentShader: 'varying float vUp; uniform vec3 hue; uniform vec3 air; uniform vec3 lit; void main() { gl_FragColor = vec4(mix(hue, air, 0.22) + lit * 0.10 * vUp, 1.0);\n#include <colorspace_fragment>\n}' });
    this.mesh = quiet(new THREE.Mesh(g, m)); this.mesh.frustumCulled = false; on.add(this.mesh);
  }
  /** `at(i)`: { p: [x, y, z], yaw, size, beat } or nothing. */
  show(at, air) { let n = 0; for (let i = 0; i < this.many; i += 1) { const b = at(i); if (!b) continue; const f = ((b.beat % 5) + 5) % 5, flap = f < 3.4 ? 0.12 + 0.55 * Math.cos(f * TAU) * smooth(Math.min(f, 3.4 - f) * 3) : 0.12; this.A.setXYZW(n, ...b.p, b.size); this.B.setXYZW(n, b.yaw, flap, 0, 0); n += 1; } this.mesh.geometry.instanceCount = n; this.mesh.visible = n > 0; this.A.needsUpdate = this.B.needsUpdate = true; if (air) this.mesh.material.uniforms.air.value.copy(air); }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.removeFromParent(); }
}

/** The white trail: a band that always looks at the child, broad and thin where it is old. */
export class Lakeer {
  constructor(on, rows = 40) { this.rows = rows; const g = new THREE.BufferGeometry(), ix = [], uv = []; for (let i = 0; i <= rows; i += 1) uv.push(i / rows, 0, i / rows, 1); for (let i = 0; i < rows; i += 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((rows + 1) * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    this.stuff = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, uniforms: { much: { value: 1 }, beat: U.beat, spots: U.spots, hue: { value: new THREE.Color('#f3efe6') } }, vertexShader: 'varying vec2 vT; void main() { vT = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vT; uniform float much; uniform vec3 hue; uniform sampler2D spots; uniform float beat; void main() { float s = abs(vT.y * 2.0 - 1.0), n = texture2D(spots, vec2(vT.x * 2.6 - beat * 0.02, vT.y * 0.35)).r, a = smoothstep(1.0, 0.15, s + 0.55 * (n - 0.5)) * smoothstep(0.0, 0.03, vT.x) * pow(1.0 - vT.x, 1.3); gl_FragColor = vec4(hue * (0.86 + 0.14 * n), min(1.0, a * much));\n#include <colorspace_fragment>\n}' }); this.mesh = quiet(new THREE.Mesh(g, this.stuff)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; on.add(this.mesh); }
  /** `at(s)`: where it was `s` seconds ago (null: not there yet); `past`: how many seconds long; `wide(k, p)`: half of its breadth. */
  show(at, past, wide, much, eye, hue) { this.mesh.visible = much > 0.01; if (!this.mesh.visible) return; const P = this.mesh.geometry.getAttribute('position'), a = V(), b = V(), d = V(), E = V(...eye), list = []; let last = null; for (let i = 0; i <= this.rows; i += 1) { const k = (i / this.rows) ** 1.3; last = at(k * past) ?? last; list.push(last); } for (let i = 0; i <= this.rows; i += 1) { a.set(...list[i]); b.set(...list[Math.min(this.rows, i + 1)]).sub(d.set(...list[Math.max(0, i - 1)])); d.copy(a).sub(E); b.cross(d).normalize(); if (!Number.isFinite(b.x)) b.set(0, 1, 0); if (b.y < 0) b.negate(); const w = wide(i / this.rows, d.length()); P.setXYZ(i * 2, a.x - b.x * w, a.y - b.y * w, a.z - b.z * w); P.setXYZ(i * 2 + 1, a.x + b.x * w, a.y + b.y * w, a.z + b.z * w); } P.needsUpdate = true; this.stuff.uniforms.much.value = much; if (hue) this.stuff.uniforms.hue.value.copy(hue); }
  remove() { this.mesh.geometry.dispose(); this.stuff.dispose(); this.mesh.removeFromParent(); }
}

/** Soft round lights: lamps of the machines, stars, a spark. */
export class Roshni {
  constructor(on, many = 60) { this.many = many; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.A = cloth(many); this.B = cloth(many); g.setAttribute('spot', this.A); g.setAttribute('hue', this.B); this.n = 0; const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, vertexShader: 'attribute vec4 spot; attribute vec4 hue; varying vec2 vP; varying vec4 vHue; void main() { vP = position.xy; vHue = hue; vec4 v = modelViewMatrix * vec4(spot.xyz, 1.0); v.xy += position.xy * spot.w; gl_Position = projectionMatrix * v; }', fragmentShader: 'varying vec2 vP; varying vec4 vHue; void main() { float r = length(vP), a = pow(max(0.0, 1.0 - r), 2.2) * 0.75 + smoothstep(0.26, 0.12, r) * 0.7; gl_FragColor = vec4(vHue.rgb * min(1.0, a) * vHue.a, 1.0);\n#include <colorspace_fragment>\n}' }); this.mesh = quiet(new THREE.Mesh(g, m)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; on.add(this.mesh); this.C = new THREE.Color(); }
  begin() { this.n = 0; }
  add(x, y, z, r, hue, k = 1) { if (k < 0.01 || this.n >= this.many) return; this.C.set(hue); this.A.setXYZW(this.n, x, y, z, r); this.B.setXYZW(this.n, this.C.r, this.C.g, this.C.b, k); this.n += 1; }
  end() { this.mesh.geometry.instanceCount = this.n; this.mesh.visible = this.n > 0; this.A.needsUpdate = this.B.needsUpdate = true; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.removeFromParent(); }
}

/** Birds folded out of coloured paper: they go round over the tree, one for each answer that was found. */
const FOLDS = ['#d8492c', '#f0a024', '#1e8c93', '#c76a9c', '#6f9a3a'], ROUND = [8.6, 4.9, -8.6];
export class Kagaz {
  constructor(on) {
    const tri = [[0, 0.02, 0.10], [0, -0.13, 0.0], [0, 0.02, -0.12], /* the body, folded in two */ [0, 0.02, 0.10], [0, 0.20, 0.30], [0, -0.04, 0.06], [0, 0.20, 0.30], [0, 0.13, 0.42], [0, 0.15, 0.29], [0, 0.02, -0.12], [0, 0.17, -0.42], [0, -0.05, -0.04]], wing = [[0, 0, 0.10], [0.50, 0, -0.10], [0, 0, -0.12]], geo = (list, both) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3)); if (both) g.computeVertexNormals(); g.computeVertexNormals(); return g; };
    this.geos = [geo(tri), geo(wing), geo(wing.map(([x, y, z]) => [-x, y, z]).reverse())]; this.list = FOLDS.map((hue) => { const stuff = new THREE.MeshStandardMaterial({ color: hue, roughness: 0.8, side: THREE.DoubleSide, flatShading: true, envMapIntensity: 0.4 }), root = new THREE.Group(), parts = this.geos.map((g) => { const m = quiet(new THREE.Mesh(g, stuff)); root.add(m); return m; }); root.rotation.order = 'YXZ'; root.visible = false; on.add(root); return { root, parts, stuff }; });
  }
  /** Where bird `i` goes round at a second of the lesson. */
  static at(i, clock) { const a = clock * 0.42 + (i / FOLDS.length) * TAU, r = 1.75 + 0.2 * Math.sin(i * 2.1); return { p: [ROUND[0] + Math.cos(a) * r, ROUND[1] + 0.28 * Math.sin(a * 2 + i) + 0.30 * Math.sin(a), ROUND[2] + Math.sin(a) * r * 0.8], yaw: Math.atan2(-Math.sin(a) * r, Math.cos(a) * r * 0.8) }; }
  /** `there(i)`: { k: 0 to 1 how far it has come, from: where it is folded, wide: how open its wings are }. */
  show(there, clock) { this.list.forEach((b, i) => { const h = there(i); b.root.visible = h.k > 0; if (h.k <= 0) return; const to = Kagaz.at(i, clock), e = smooth(h.k), p = h.from ? to.p.map((v, q) => mix(h.from[q], v, e) + (q === 1 ? 0.7 * Math.sin(Math.PI * e) : 0)) : to.p, flap = Math.sin(clock * 7.5 + i * 1.7) * mix(0.75, 0.45, e) + 0.25; b.root.position.set(...p); b.root.rotation.set(-0.12, h.from && h.k < 1 ? mix(1.2, to.yaw, e) : to.yaw, -0.22 * e); b.root.scale.setScalar(mix(0.42, 1.35, e) * (h.grow ?? 1)); b.parts[1].rotation.z = flap * (h.wide ?? 1) + 1.45 * (1 - (h.wide ?? 1)); b.parts[2].rotation.z = -b.parts[1].rotation.z; }); }
  remove() { for (const g of this.geos) g.dispose(); for (const b of this.list) { b.stuff.dispose(); b.root.removeFromParent(); } }
}
export { clamp01, some };
