/**
 * The things that are played with in "Rain Rain Go Away": a big black umbrella
 * that opens, a paper boat, and the frog of the house, which likes the rain.
 *
 * The frog is the scanned model of a real one (models/realfrog.glb). It is seen
 * a hand high and from some metres, so its six thousand pieces are drawn
 * together to a fifth when it is loaded (`thinned`); its picture stays whole.
 */
import { as, finished } from './finish-kit.js';
import { place, rod } from './terrain.js';
import { G, TAU, U, clamp01, mix, quiet, smooth, wetted } from './sawan-stuff.js';

const V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), M = new THREE.Matrix4();

/* ---------------------------------------------------------- the umbrella -- */

/** Eight ribs; how long one is; how long the stick; where the hand holds it, from below; how many corners between two ribs and along one. */
const RIBS = 8, LONG = 0.545, STICK = 0.8, HELD = 0.13, COLS = 4, ROWS = 6;
export class Umbrella {
  constructor(set) {
    this.root = new THREE.Group(); set.add(this.root); this.opened = -1;
    const n = RIBS * COLS, at = new Float32Array((n + 1) * (ROWS + 1) * 3), uv = [], index = []; for (let j = 0; j <= ROWS; j += 1) for (let i = 0; i <= n; i += 1) uv.push(i / COLS, j / ROWS);
    for (let j = 0; j < ROWS; j += 1) for (let i = 0; i < n; i += 1) { const a = j * (n + 1) + i, b = a + n + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(at.length), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
    // Black cotton, a little blue with age: seams along the ribs, and the light of the sky comes through a little.
    const m = wetted(new THREE.MeshStandardMaterial({ color: '#2a2f45', roughness: 0.9, side: THREE.DoubleSide }), 'umbrella', {
      sheen: 0.55, head: 'varying vec2 vCloth;', color: 'float seam = abs(fract(vCloth.x + 0.5) - 0.5), weave = texture2D(spots, vCloth * vec2(0.9, 1.3)).g; diffuseColor.rgb *= (0.8 + 0.4 * weave) * mix(0.62, 1.0, smoothstep(0.0, 0.03, seam)) * mix(1.0, 0.7, smoothstep(0.96, 0.99, vCloth.y)); gloss = gl_FrontFacing ? 1.0 : 0.15;',
      end: 'outgoingLight += (gl_FrontFacing ? 0.02 : 0.2) * diffuseColor.rgb * mix(high, vec3(1.6, 1.3, 1.0), sunny);',
    });
    const before = m.onBeforeCompile; m.onBeforeCompile = (s) => { before(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCloth;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloth = uv;'); };
    this.cloth = quiet(new THREE.Mesh(g, m), false); this.cloth.userData.castShadow = true; this.cloth.frustumCulled = false;
    this.ribs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0028, 0.0028, 1, 4, 1, true), new THREE.MeshStandardMaterial({ color: '#3c4150', roughness: 0.6, metalness: 0.1 }), RIBS * 3); this.ribs.frustumCulled = false; quiet(this.ribs, false);
    const W = '#7a4524', stick = finished([...as('steel', rod([0, 0.14, 0], [0, STICK + 0.045, 0], 0.0062, '#6d6f78', 7)), ...as('wood', rod([0, 0.0, 0], [0, 0.17, 0], 0.0125, W, 9), { geometry: new THREE.TorusGeometry(0.034, 0.0125, 7, 12, Math.PI), matrix: place(0.034, 0.0, 0, { rz: Math.PI }), color: W, shade: [0.8, 1.05] })], { casts: false });
    this.root.add(this.cloth, this.ribs, stick); this.root.visible = false;
  }
  /** Where the cloth is at rib-place `a` (0 to 8) and `s` of the way out, `k` open. */
  spot(a, s, k, out) {
    let r = 0.004, y = STICK; const N = 8; for (let q = 0; q < N; q += 1) { const e = ((q + 0.5) / N) * s, tip = mix(0.06 + 0.03 * e, 1.68 - 0.78 * e, k); r += (Math.sin(tip) * LONG * s) / N; y -= (Math.cos(tip) * LONG * s) / N; }
    // Between two ribs the cloth hangs in; when it is shut it is folded round the stick.
    const u = a - Math.floor(a), bow = Math.sin(Math.PI * u), turn = (a / RIBS) * TAU; r *= 1 - bow * mix(0.62, 0.075, k) * mix(1, 0.6 + 0.5 * s, k); y += k * (0.012 * bow * s + 0.03 * bow * s ** 6); return out.set(Math.cos(turn) * r, y, Math.sin(turn) * r);
  }
  shape(k) {
    if (Math.abs(k - this.opened) < 0.004) return; this.opened = k; const p = this.cloth.geometry.getAttribute('position'), n = RIBS * COLS; let i = 0;
    for (let j = 0; j <= ROWS; j += 1) for (let c = 0; c <= n; c += 1) { this.spot((c % n) / COLS, j / ROWS, k, V); p.setXYZ(i, V.x, V.y, V.z); i += 1; }
    p.needsUpdate = true; this.cloth.geometry.computeVertexNormals();
    const a = new THREE.Vector3(), b = new THREE.Vector3(), one = new THREE.Vector3(); let m = 0; const bar = (x, y) => { one.subVectors(y, x); const l = one.length(); Q.setFromUnitVectors(UP, one.divideScalar(l)); this.ribs.setMatrixAt(m, M.compose(V.addVectors(x, y).multiplyScalar(0.5), Q, one.set(1, l, 1))); m += 1; };
    for (let r = 0; r < RIBS; r += 1) { const low = (v) => { v.y -= 0.004; return v; }; bar(low(this.spot(r, 0.03, k, a)), low(this.spot(r, 0.5, k, b))); bar(low(this.spot(r, 0.5, k, a)), low(this.spot(r, 1, k, b))); this.spot(r, 0.5, k, b); const t = (r / RIBS) * TAU; bar(a.set(Math.cos(t) * 0.01, mix(0.36, STICK - 0.2, k), Math.sin(t) * 0.01), low(b)); }
    this.ribs.instanceMatrix.needsUpdate = true;
  }
  /** `hand`: where it is held; `axis`: which way the stick goes up; `open` 0 to 1; `spin` round its stick. */
  show(hand, axis, open, spin) { this.root.visible = true; this.shape(open); V.set(...axis).normalize(); this.axis = [V.x, V.y, V.z]; this.root.quaternion.setFromUnitVectors(UP, V).multiply(Q.setFromAxisAngle(UP, spin)); this.root.position.set(...hand).addScaledVector(V, -HELD); this.open = open; }
  /** The top of the open cloth over x, z, or nothing when it is not there: rain and the roof's water end on it. */
  over(x, z) { if (!(this.open > 0.7)) return null; const p = this.root.position, [ax, ay, az] = this.axis, top = [p.x + ax * STICK, p.y + ay * STICK, p.z + az * STICK], d = Math.hypot(x - top[0], z - top[2]), R = 0.46 * Math.max(0.4, ay); return d < R ? top[1] - 0.2 * (d / R) ** 1.8 - ((x - top[0]) * ax + (z - top[2]) * az) / Math.max(0.4, ay) : null; }
  remove() { this.ribs.dispose(); }
}

/* --------------------------------------------------------- the paper boat -- */

/** Folded from one sheet of white paper: a hull that is open above, and the peak between its sides. It floats with its keel at 0 and sails towards +x. */
export function paperBoat() {
  const L = 0.13, W = 0.045, bow = [L, 0.082, 0], back = [-L, 0.082, 0], k1 = [0.066, 0, 0], k2 = [-0.066, 0, 0], at = [], put = (...list) => { for (const v of list) at.push(...v); };
  for (const s of [1, -1]) { const rim = [0, 0.056, s * W], fold = [0, 0.012, s * 0.02], t = (a, b, c) => (s > 0 ? put(a, b, c) : put(a, c, b)); t(k1, bow, rim); t(k1, rim, fold); t(k2, fold, rim); t(k2, rim, back); t(k2, k1, fold); const a = [0.056, 0.05, s * 0.007], b = [-0.056, 0.05, s * 0.007], top = [0, 0.148, 0]; t(a, top, b); t([0.056, 0.05, 0], [0.056, 0.02, 0], a); t(a, b, [0, 0.01, s * 0.01]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.computeVertexNormals();
  const m = wetted(new THREE.MeshStandardMaterial({ color: '#fbf5e6', roughness: 0.95, side: THREE.DoubleSide, flatShading: true }), 'boat', { sheen: 0, color: 'float ink = smoothstep(0.38, 0.5, abs(fract(vOn.y * 62.0) - 0.5)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.56, 0.82), 0.22 * ink); diffuseColor.rgb *= mix(0.72, 1.0, smoothstep(0.0, 0.03, vOn.y)) * (gl_FrontFacing ? 1.0 : 0.86);', end: 'outgoingLight += diffuseColor.rgb * mix(high * 0.35, vec3(0.2), sunny);' });
  const mesh = quiet(new THREE.Mesh(g, m)); mesh.userData.castShadow = true; return mesh;
}

/* --------------------------------------------------------------- the frog -- */

/** Draw the corners that lie within one small cell together. The parts of the picture stay apart, so no seam smears. */
function thinned(geometry, cell) {
  const p = geometry.getAttribute('position'), uv = geometry.getAttribute('uv'), all = geometry.index, cells = new Map(), ends = new Map(), of = new Int32Array(p.count), at = [], put = [], index = [], seen = new Set();
  const key = (i) => `${Math.round(p.getX(i) / cell)} ${Math.round(p.getY(i) / cell)} ${Math.round(p.getZ(i) / cell)}`;
  for (let i = 0; i < p.count; i += 1) { const k = key(i), c = cells.get(k) ?? [0, 0, 0, 0]; c[0] += p.getX(i); c[1] += p.getY(i); c[2] += p.getZ(i); c[3] += 1; cells.set(k, c); }
  for (let i = 0; i < p.count; i += 1) { const k = key(i), whole = `${k} ${Math.floor(uv.getX(i) * 7)} ${Math.floor(uv.getY(i) * 7)}`; if (!ends.has(whole)) { const c = cells.get(k); ends.set(whole, [at.length / 3, k]); at.push(c[0] / c[3], c[1] / c[3], c[2] / c[3]); put.push(uv.getX(i), uv.getY(i)); } of[i] = ends.get(whole)[0]; }
  const home = [...ends.values()].map(([, k]) => k); for (let q = 0; q < all.count; q += 3) { const [a, b, c] = [0, 1, 2].map((n) => of[all.getX(q + n)]); if (home[a] === home[b] || home[b] === home[c] || home[a] === home[c]) continue; const id = [home[a], home[b], home[c]].sort().join('|'); if (seen.has(id)) continue; seen.add(id); index.push(a, b, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(put, 2)); g.setIndex(index);
  // One normal for each cell, whatever part of the picture it wears.
  const sum = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), P = g.getAttribute('position'); for (let q = 0; q < index.length; q += 3) { a.fromBufferAttribute(P, index[q]); b.fromBufferAttribute(P, index[q + 1]).sub(a); c.fromBufferAttribute(P, index[q + 2]).sub(a); b.cross(c); for (let n = 0; n < 3; n += 1) { const k = home[index[q + n]]; if (!sum.has(k)) sum.set(k, new THREE.Vector3()); sum.get(k).add(b); } }
  const normal = []; home.forEach((k) => { const n = (sum.get(k) ?? UP).clone().normalize(); normal.push(n.x, n.y, n.z); }); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); return g;
}
export class Frog {
  constructor(el, set) {
    this.root = new THREE.Group(); this.root.visible = false; set.add(this.root); this.u = { puff: { value: 0 } }; const loader = new THREE.GLTFLoader(), draco = el.sceneEl.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco);
    loader.load('assets/models/realfrog.glb', ({ scene }) => {
      let mesh = null; scene.updateMatrixWorld(true); scene.traverse((o) => { if (o.isMesh) mesh ??= o; }); if (this.gone || !mesh) return;
      const whole = new THREE.BufferGeometry(); for (const k of ['position', 'uv']) { const a = mesh.geometry.getAttribute(k), list = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i += 1) { list[i * a.itemSize] = a.getX(i); list[i * a.itemSize + 1] = a.getY(i); if (a.itemSize > 2) list[i * a.itemSize + 2] = a.getZ(i); } whole.setAttribute(k, new THREE.BufferAttribute(list, a.itemSize)); } whole.setIndex(mesh.geometry.index); whole.applyMatrix4(mesh.matrixWorld);
      whole.computeBoundingBox(); const box = whole.boundingBox, size = box.getSize(new THREE.Vector3()), k = 0.2 / Math.max(size.x, size.z); whole.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2); whole.scale(k, k, k); whole.rotateY(-Math.PI / 2);
      const m = wetted(new THREE.MeshStandardMaterial({ map: mesh.material.map, roughness: 0.5 }), 'frog', { sheen: 0.7, color: 'diffuseColor.rgb *= vec3(0.98, 1.06, 0.72);', end: 'vec3 r = reflect(-normalize(vViewPosition), normal); outgoingLight += (0.3 + 0.7 * sunny) * low * smoothstep(0.9, 0.99, dot(r, normalize(vec3(0.3, 0.8, 0.5)))) * 0.35;' });
      const before = m.onBeforeCompile, u = this.u; m.onBeforeCompile = (s) => { before(s); Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float puff;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += normal * puff * 0.02 * exp(-dot((position - vec3(0.0, 0.05, 0.07)) / 0.026, (position - vec3(0.0, 0.05, 0.07)) / 0.026));'); };
      this.mesh = quiet(new THREE.Mesh(thinned(whole, 0.0088), m)); this.mesh.userData.castShadow = true; this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.root.add(this.mesh); this.pieces = this.mesh.geometry.index.count / 3; mesh.geometry.dispose(); whole.dispose();
    }, undefined, (e) => console.error('[sawan] could not load the frog', e));
  }
  /** `f`: { x, y, z, turn, air (0 to 1 through a jump, or nothing), sink }. */
  show(f, clock) {
    if (!this.mesh) return; const { root, mesh } = this, j = f.air > 0 && f.air < 1 ? Math.sin(Math.PI * f.air) : 0, breath = Math.sin(clock * 5.3); root.visible = true; root.position.set(f.x, f.y, f.z); root.rotation.set(f.air > 0 && f.air < 1 ? mix(-0.6, 0.55, f.air) : 0, f.turn, 0, 'YXZ');
    mesh.scale.set(1 - 0.12 * j, (1 - 0.08 * j) * (1 + 0.012 * breath) * (1 - 0.16 * (f.squat ?? 0)), 1 + 0.3 * j); this.u.puff.value = 0.4 + 0.35 * breath + 1.1 * (f.sings ?? 0);
  }
  remove() { this.gone = true; }
}

/** How a thing flies from a to b in `k` 0 to 1, `high` over the line. */
export const bow = (a, b, k, high) => { const c = clamp01(k); return [mix(a[0], b[0], c), mix(a[1], b[1], c) + 4 * high * c * (1 - c), mix(a[2], b[2], c)]; };
export { G, U, smooth };
