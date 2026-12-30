/**
 * The court close to the child: the paved floor, HUMPTY'S WALL with its three
 * worn steps, the heap of straw at its end, clay pots, the trough, the big old
 * trees, marigolds in pots, gold dust in the light, and the soft dark under
 * everything that stands.
 *
 * STRAW. The heap is a soft body under some fifteen hundred single straws. It
 * gives way where he lies: `dent` (x, y, z, how deep) presses both down, in the
 * shader, so the straws bend with him. What flies up when he lands is sums of
 * the seconds since then (`fly`).
 */
import { seen, thinned } from './kila-thin.js';
import { as, finished, softDot, sprites, turned } from './finish-kit.js';
import { grove } from './manghar-trees.js';
import { G } from './kila-fort.js';
import { box, clamp01, lathe, lay, mix, place, quiet, SHADE, smooth, some, stoneStuff, TAU, U } from './kila-stone.js';

/** His wall: from x0 to x1, its middle z, how deep, its top; the steps go down to the left, each `tread` long. */
export const WALL = { x0: -0.6, x1: 0.33, z: -1.92, deep: 0.44, top: G + 1.06, tread: 0.27 };
/** Their middles, from the lowest up. */
export const STEPS = [0.245, 0.49, 0.745].map((k, i) => ({ x: WALL.x0 - WALL.tread * (2.5 - i), y: G + (WALL.top - G) * k }));
/** The heap of straw: its middle, how wide and deep, how high. */
export const HEAP = { x: 0.95, z: -1.96, a: 0.66, b: 0.52, h: 0.74 };
export const heapHigh = (x, z) => { const q = Math.hypot((x - HEAP.x) / HEAP.a, (z - HEAP.z) / HEAP.b); return q >= 1.25 ? 0 : HEAP.h * (1 - smooth(q / 1.25)) ** 0.72 * (1 + 0.05 * Math.sin(x * 19) * Math.cos(z * 17)); };

/** A block that has been sat on for four hundred years: its edges are round and not one is straight. */
function block(w, h, d, x, y, z, seed, { worn = 0.026, dip = 0 } = {}) {
  const g = new THREE.BoxGeometry(w, h, d, Math.max(3, Math.round(w / 0.1)), 3, 3), p = g.getAttribute('position'), n = new THREE.Vector3(), a = [w / 2, h / 2, d / 2], { widthSegments: s0, heightSegments: s1, depthSegments: s2 } = g.parameters, cell = [w / s0, h / s1, d / s2];
  // The rows next to an edge lie close to it: a narrow round edge, not a slope.
  for (let i = 0; i < p.count; i += 1) p.setXYZ(i, ...[p.getX(i), p.getY(i), p.getZ(i)].map((v, k) => (Math.abs(Math.abs(v) - (a[k] - cell[k])) < 0.001 ? Math.sign(v) * (a[k] - worn * 1.5) : v)));
  for (let i = 0; i < p.count; i += 1) {
    const q = [p.getX(i), p.getY(i), p.getZ(i)], r = worn * (1 + 0.8 * (some(Math.round(q[0] * 15) + 3, seed) - 0.5)), c = q.map((v, k) => Math.max(-(a[k] - r), Math.min(a[k] - r, v))); n.set(q[0] - c[0], q[1] - c[1], q[2] - c[2]); if (n.lengthSq() > 1e-9) { n.normalize().multiplyScalar(r); q[0] = c[0] + n.x; q[1] = c[1] + n.y; q[2] = c[2] + n.z; }
    const wob = 0.003 * Math.sin(q[0] * 23 + seed) * Math.cos(q[1] * 19 + seed * 2) + 0.003 * Math.sin(q[2] * 31 + q[0] * 9); if (q[2] > a[2] - 0.03) q[2] += wob; if (q[1] > a[1] - 0.03) q[1] += wob * 0.7 - dip * Math.cos((q[0] / w) * Math.PI) * Math.cos((q[2] / d) * Math.PI * 0.8);
    p.setXYZ(i, ...q);
  }
  g.computeVertexNormals(); const foot = (_, yy, zz, m) => mix(0.6, 1, smooth((yy - G) / 0.34)) * (m.y < -0.5 ? 0.5 : 1); return { g, m: place(x, y, z, { rz: 0.007 * Math.sin(seed * 5.1) }), cut: 3, own: some(seed, 9), ao: foot, tint: ['#ffffff', '#f4ece4', '#d9cfc8', '#fff8ec', '#c9bdb6', '#efe0d4', '#fffaf4'][Math.floor(some(seed, 13) * 7)] };
}

/** Humpty's wall and its steps. */
function lowWall() {
  const { x0, x1, z, deep, top, tread } = WALL, list = [], rows = 3, cap = 0.13, h = (top - G - cap) / rows; let s = 1;
  for (let r = 0; r < rows; r += 1) { const cuts = [[0, 0.37, 0.72, 1], [0, 0.55, 1], [0, 0.3, 0.68, 1]][r]; for (let i = 0; i < cuts.length - 1; i += 1) { const a = mix(x0, x1, cuts[i]), b = mix(x0, x1, cuts[i + 1]); s += 1; list.push(block(b - a - 0.013 - 0.007 * some(s, 14), h - 0.012 - 0.005 * some(s, 15), deep, (a + b) / 2, G + h * (r + 0.5), z + 0.011 * Math.sin(s * 2.7), s)); } }
  // The top slabs stand out a little, and are hollow where one sits.
  list.push(block(0.5, cap, deep + 0.08, x0 + 0.232, top - cap / 2, z, 21, { worn: 0.03, dip: 0.004 }), block(x1 - x0 - 0.46, cap, deep + 0.08, (x0 + 0.5 + x1 + 0.03) / 2, top - cap / 2, z, 25, { worn: 0.03, dip: 0.008 }));
  STEPS.forEach((p, i) => { const high = p.y - G, slab = 0.1; list.push(block(tread + 0.012, slab, deep + 0.05, p.x, p.y - slab / 2, z, 31 + i, { worn: 0.03, dip: 0.012 }), block(tread - 0.018, high - slab - 0.014, deep, p.x, G + (high - slab) / 2, z, 41 + i), { ...box(tread, high - 0.03, deep - 0.034, p.x, G + (high - 0.03) / 2, z), cut: 6, own: 0.3 }); });
  // Between the stones: old lime and sand, with crumbs in it and moss where the rain stands.
  list.push({ ...box(x1 - x0 - 0.036, top - G - 0.03, deep - 0.034, (x0 + x1) / 2, G + (top - G - 0.03) / 2, z), cut: 6, own: 0.1 });
  // One fallen stone lies by the foot of it.
  list.push(block(0.2, 0.13, 0.17, WALL.x0 - 1.02, G + 0.05, z + 0.34, 51, { worn: 0.04 })); return list;
}

/** What throws the shadow of the wall and the steps: a few plain boxes that are never seen themselves. */
function shadowOf() {
  const { x0, x1, z, deep, top, tread } = WALL, w = x1 - x0 - 0.05, m = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), g = new THREE.BoxGeometry(1, 1, 1), all = [[(x0 + x1) / 2, w, top - 0.02], ...STEPS.map((p) => [p.x, tread, p.y - 0.02])], mesh = new THREE.InstancedMesh(g, m, all.length), M = new THREE.Matrix4(); all.forEach(([x, wide, y], i) => mesh.setMatrixAt(i, M.makeScale(wide, y - G, deep - 0.03).setPosition(x, (y + G) / 2, z))); mesh.frustumCulled = false; mesh.userData = { castShadow: true, receiveShadow: false }; return mesh;
}

function floor() {
  const g = new THREE.PlaneGeometry(17, 17.4, 14, 14); g.rotateX(-Math.PI / 2); g.translate(1.4, 0, -1.2); const p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), z = p.getZ(i); p.setY(i, G + 0.01 * Math.sin(x * 1.3 + z) * Math.cos(z * 1.7) * smooth((Math.hypot(x, z + 1.9) - 2.4) / 1.5)); } g.computeVertexNormals();
  const out = new THREE.PlaneGeometry(9, 40, 2, 6).rotateX(-Math.PI / 2); return [{ g, cut: 4, own: 0.2, ao: (x, y, z) => mix(0.72, 1, smooth(Math.min(x + 6.7, 9.5 - x, z + 9.7) / 0.7)) }, { g: out, m: place(3.4, G - 0.01, -29.6), cut: 4, own: 0.2, tint: '#f3e0c4' }];
}

/* -------------------------------------------------------------- the straw -- */

const STRAW = ['#d9b45a', '#e6c673', '#c79a45', '#efd68e', '#b98a3a', '#dcbc68'];
function strawHeap() {
  const u = { dent: { value: new THREE.Vector4(0, 0, 0, 0) }, ...U }, press = `uniform vec4 dent; vec3 pressed(vec3 p) { float q = length((p.xz - dent.xy) / vec2(0.36, 0.34)), k = dent.w * exp(-q * q * 1.35), ring = dent.w * exp(-pow(q - 1.35, 2.0) * 3.0); float floorAt = ${G.toFixed(2)}; p.y = mix(p.y, min(p.y, dent.z), k) + 0.055 * ring; p.xz += normalize(p.xz - dent.xy + 0.0001) * 0.05 * ring; p.y = max(p.y, floorAt); return p; }`;
  const group = new THREE.Group(), seg = 28, rows = 9, at = [], paint = [], index = [], c = new THREE.Color();
  for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= seg; j += 1) { const q = (i / rows) * 1.25, a = (j / seg) * TAU, x = HEAP.x + Math.cos(a) * q * HEAP.a, z = HEAP.z + Math.sin(a) * q * HEAP.b, y = heapHigh(x, z) - 0.02; at.push(x, G + y, z); c.set('#a47a35').multiplyScalar(mix(0.55, 1.0, smooth(y / HEAP.h))); paint.push(c.r, c.g, c.b); } for (let i = 0; i < rows; i += 1) for (let j = 0; j < seg; j += 1) { const a = i * (seg + 1) + j, b = a + seg + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3)); g.setIndex(index); g.computeVertexNormals();
  const body = new THREE.MeshLambertMaterial({ vertexColors: true }); body.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vOn; ${press}`).replace('#include <begin_vertex>', 'vOn = position; vec3 transformed = pressed(position);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOn; uniform sampler2D spots;').replace('#include <color_fragment>', `#include <color_fragment>\n { vec3 p = vOn; vec2 q = vec2(p.x + p.z * 0.35, p.y * 1.15 + p.z * 0.5); float s = 0.0; for (int i = 0; i < 4; i += 1) { float a = float(i) * 0.83 + 0.25; vec2 r = mat2(cos(a), -sin(a), sin(a), cos(a)) * q; s = max(s, texture2D(spots, vec2(r.x * 0.7 + a, r.y * 15.0)).b * (0.75 + 0.5 * texture2D(spots, r * 2.3 + a).g)); } diffuseColor.rgb *= mix(0.34, 1.75, smoothstep(0.45, 0.9, s)); }`); }; body.customProgramCacheKey = () => 'kila-heap';
  const mound = quiet(new THREE.Mesh(g, body)); mound.userData.castShadow = true; group.add(mound);
  // Single straws: long, thin, lying every way over it, some sticking out, a few on the floor round it.
  const N = 760, P = [], M = [], T = [], K = [], I = [], up = new THREE.Vector3(), d = new THREE.Vector3(), side = new THREE.Vector3(), o = new THREE.Vector3();
  for (let i = 0; i < N; i += 1) {
    const r = (n) => some(i, 20 + n), loose = i > N - 150, q = loose ? 1.05 + 0.6 * r(1) ** 2 : 1.2 * Math.sqrt(r(1)), a = r(2) * TAU, x = HEAP.x + Math.cos(a) * q * HEAP.a, z = HEAP.z + Math.sin(a) * q * HEAP.b, y = heapHigh(x, z), e = 0.02, long = 0.12 + 0.17 * r(3), wide = 0.003 + 0.0026 * r(4);
    up.set((heapHigh(x - e, z) - heapHigh(x + e, z)) / (2 * e), 1, (heapHigh(x, z - e) - heapHigh(x, z + e)) / (2 * e)).normalize(); const w = r(5) * TAU; d.set(Math.cos(w), 0, Math.sin(w)).addScaledVector(up, -(Math.cos(w) * up.x + Math.sin(w) * up.z)).normalize(); d.addScaledVector(up, loose ? 0.02 : 0.42 * r(6) ** 3 + 0.05).normalize(); side.crossVectors(d, up).normalize(); o.set(x, G + y + 0.006 + 0.012 * r(7), z);
    c.set(STRAW[Math.floor(r(8) * 6)]).multiplyScalar(mix(0.66, 1.08, smooth(y / HEAP.h + 0.35 * r(9)))); const b = P.length / 3; for (const k of [-0.5, 0.5]) for (const s of [-1, 1]) { P.push(o.x + d.x * k * long + side.x * s * wide, o.y + d.y * k * long + side.y * s * wide, o.z + d.z * k * long + side.z * s * wide); M.push(up.x * 0.8 + side.x * s * 0.5, up.y * 0.8 + side.y * s * 0.5, up.z * 0.8 + side.z * s * 0.5 + 0.2); T.push(c.r, c.g, c.b); K.push(o.x, o.y, o.z); } I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
  }
  const h = new THREE.BufferGeometry(); for (const [k, l] of [['position', P], ['normal', M], ['color', T], ['base', K]]) h.setAttribute(k, new THREE.Float32BufferAttribute(l, 3)); h.setIndex(I);
  const stuff = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); stuff.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 base; ${press}`).replace('#include <begin_vertex>', 'vec3 transformed = position - base + pressed(base);'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); }; stuff.customProgramCacheKey = () => 'kila-straws';
  const straws = quiet(new THREE.Mesh(h, stuff)); straws.frustumCulled = false; group.add(straws); return { group, dent: u.dent.value };
}

/** What flies when he lands: straws and short chaff, low and to the sides, never before a face. `s` seconds since then. */
class Flying {
  constructor(set) {
    const n = this.n = 110, g = new THREE.PlaneGeometry(1, 1, 2, 1), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) if (Math.abs(p.getX(i)) < 0.1) p.setZ(i, 0.12); this.mesh = quiet(new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), n), false); this.mesh.frustumCulled = false; this.o = new THREE.Object3D(); const c = new THREE.Color(); for (let i = 0; i < n; i += 1) this.mesh.setColorAt(i, c.set(STRAW[i % 6])); set.add(this.mesh); this.mesh.visible = false;
  }
  show(s, [x, y, z], floorAt) {
    const { mesh, o } = this; mesh.visible = s > 0 && s < 5.5; if (!mesh.visible) return;
    for (let i = 0; i < this.n; i += 1) {
      const r = (k) => some(i, 60 + k), big = i % 2 === 0, a = r(1) * TAU, out = 0.45 + 0.75 * r(2), up = 0.18 + 0.42 * r(3), fall = big ? 2.6 : 3.8, late = 0.05 * r(4), q = Math.max(0, s - late), slow = big ? 0.55 : 0.8, px = x + Math.cos(a) * (0.22 + out * (1 - Math.exp(-q * 2.6)) * 0.95), pz = z + 0.16 + Math.sin(a) * (0.1 + out * (1 - Math.exp(-q * 2.6)) * 0.3), py = y + up * (1 - Math.exp(-q * 2.4)) / 2.4 * 1.5 - fall * slow * 0.5 * q * q / (1 + 0.7 * q), low = floorAt(px, pz) + 0.012, lies = py <= low;
      o.position.set(px, Math.max(low, py), pz); o.rotation.set(lies ? -Math.PI / 2 + 0.2 * r(5) : r(5) * 6 + q * (4 + 5 * r(6)), lies ? 0 : r(7) * 6 + q * 3, r(8) * 6); const k = smooth(s / 0.06) * (1 - smooth((s - 4.4) / 1)); if (big) o.scale.set((0.014 + 0.022 * r(9)) * k, 0.0042 * k, 0.02); else o.scale.set((0.06 + 0.07 * r(9)) * k, 0.005 * k, 0.05); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
}

/* ------------------------------------------------------------ small things -- */

/** Clay pots off the wheel, one of them on its side; the picture lies round them (`flat`: metres round and up). */
function pots() {
  const pot = (line, x, z, size, own, tilt = {}) => { const g = turned(line.map(([r, y]) => [r * size, y * size]), { across: 24, rows: 15 }), p = g.getAttribute('position'), uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i += 1) { uv[i * 2] = (i % 25) / 24; uv[i * 2 + 1] = p.getY(i); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return { g, m: place(x, G, z, tilt), cut: 5, own, flat: true, turned: true, ao: (_, y) => mix(0.5, 1.05, smooth((y - G) / 0.22)) }; };
  const round = [[0.0005, 0.02], [0.26, 0.0], [0.44, 0.14], [0.5, 0.34], [0.43, 0.54], [0.25, 0.68], [0.22, 0.76], [0.3, 0.83], [0.31, 0.86], [0.27, 0.87], [0.2, 0.79], [0.18, 0.7], [0.0005, 0.6]], tall = [[0.0005, 0.02], [0.2, 0], [0.38, 0.24], [0.42, 0.5], [0.34, 0.78], [0.19, 0.95], [0.18, 1.05], [0.27, 1.13], [0.26, 1.16], [0.16, 1.06], [0.0005, 0.9]], bowl = [[0.0005, 0.01], [0.22, 0], [0.33, 0.24], [0.37, 0.4], [0.42, 0.43], [0.42, 0.48], [0.36, 0.48], [0.32, 0.42], [0.0005, 0.4]];
  return [pot(tall, -3.75, -3.3, 0.52, 0.1), pot(round, -3.2, -3.45, 0.5, 0.45), pot(round, 5.75, -4.6, 0.5, 0.3), pot(tall, 5.5, -5.0, 0.48, 0.55), pot(bowl, ...BEDS[0], 0.5, 0.9), pot(bowl, ...BEDS[1], 0.5, 0.95)];
}
/** A marigold that looks along +z, ruffle upon ruffle of petals. */
export function bloom(r, m, shade = 0) {
  const tone = [['#d9660c', '#ea7d10', '#f59418', '#ffb02e'], ['#e08a0c', '#f2a516', '#ffbe28', '#ffd65a'], ['#c9540a', '#de6d0c', '#ee8512', '#fb9c1e']][shade], out = []; for (let l = 0; l < 4; l += 1) { const R = r * (1 - l * 0.23), n = 11 - l * 2, g = new THREE.CircleGeometry(1, n * 2), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), y = p.getY(i), a = Math.atan2(y, x) + l * 0.5, q = Math.hypot(x, y) > 0.5 ? 1 : 0, k = i % 2 ? 1 : 0.8; p.setXYZ(i, Math.cos(a) * q * R * k, Math.sin(a) * q * R * k, q ? r * (0.02 + l * 0.17 + (i % 2 ? 0 : 0.12)) : r * (0.34 + l * 0.2)); } g.computeVertexNormals(); out.push({ geometry: g, matrix: m, color: tone[l], shade: [0.82, 1.1] }); } return out;
}
/** Where the marigolds grow. */
const BEDS = [[-3.3, -2.75], [5.2, -4.3]];
function marigoldBeds() {
  const leaves = [], blooms = [], M = (x, y, z, rx, ry, k) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')).scale(new THREE.Vector3(k, k, k)).setPosition(x, y, z);
  BEDS.forEach(([x, z], b) => {
    for (let i = 0; i < 60; i += 1) { const a = some(i, 41 + b) * TAU, r = Math.sqrt(some(i, 43 + b)) * 0.19, h = 0.2 + 0.2 * some(i, 45 + b) * (1 - r * 2.6), long = 0.042 + 0.034 * some(i, 47), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.17, 0.02, 0.45, 0, -0.03, 0.5, 0.17, 0.02, 0.45, 0, -0.12, 1], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(10), 2)); g.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 3]); g.computeVertexNormals(); leaves.push({ geometry: g, matrix: M(x + Math.cos(a) * r, G + h, z + Math.sin(a) * r, 0.7 - 1.5 * some(i, 48), Math.PI / 2 - a + 1.4 * (some(i, 49) - 0.5), long), color: ['#3f6b2a', '#54853a', '#2f5622', '#6a9442'][i % 4], shade: [0.8, 1.1] }); }
    for (let i = 0; i < 8; i += 1) { const a = i * 2.4 + b, r = 0.045 * Math.sqrt(i) + 0.01, at = M(x + Math.cos(a) * r, G + 0.42 - r * 0.55 + 0.03 * some(i, 52), z + Math.sin(a) * r + 0.02, -0.55 - 0.5 * some(i, 53), 0.7 * Math.cos(a) - x * 0.12, 1); blooms.push(...bloom(0.038 + 0.01 * some(i, 50 + b), at, (i + b) % 3)); }
  });
  return finished([...as('plain', ...leaves), ...as('fine', ...blooms)], { casts: false });
}

/** The trough for the horses, with water in it that holds the sky. */
function trough() {
  const x = 4.6, z = -5.3, w = 1.5, d = 0.6, h = 0.55, t = 0.1, list = [block(w, h, t, x, G + h / 2, z + d / 2, 61), block(w, h, t, x, G + h / 2, z - d / 2, 62), block(t, h, d, x - w / 2 + t / 2, G + h / 2, z, 63), block(t, h, d, x + w / 2 - t / 2, G + h / 2, z, 64)];
  const water = quiet(new THREE.Mesh(new THREE.PlaneGeometry(w - 0.15, d - 0.06).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { ...U }, toneMapped: false, vertexShader: 'varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `varying vec3 vP; uniform sampler2D spots; uniform float beat; uniform float gold; void main() { vec2 w = texture2D(spots, vP.xz * 0.6 + beat * 0.02).rg + texture2D(spots, vP.xz * 1.1 - beat * 0.017).gb - 1.0; vec3 c = mix(mix(vec3(0.22, 0.26, 0.22), vec3(0.66, 0.76, 0.84), 0.55 + 0.5 * w.x), mix(vec3(0.2, 0.1, 0.08), vec3(0.95, 0.55, 0.3), 0.5 + 0.5 * w.x), gold); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}` })), false); water.position.set(x, G + h - 0.09, z); return { list, water };
}

export class Court {
  constructor(far, set) {
    this.set = set; const t = trough(); this.ground = lay(floor()); this.wall = seen(lay([lowWall()])); this.throws = shadowOf(); this.stones = thinned(lay([t.list, pots()]), 0.42); this.heap = strawHeap(); this.beds = marigoldBeds(); this.flying = new Flying(set);
    const near = [[-7.4, -3.5, 0.95, 1.05], [6.4, -6.6, 0.95, -0.72]]; this.trees = grove({ near, fruit: false, far: [[-8.6, -16, 0.95, 0.5], [-4.4, -18, 1.1, 2.6], [8.6, -17, 1.05, 1.2], [13, -13, 1.1, 0.9]] }); this.trees.u.beat = U.beat; for (const m of [this.ground, this.stones, this.beds]) seen(m);
    set.add(this.ground, this.wall, this.throws, this.stones, t.water, this.heap.group, this.beds, this.trees.root);
    this.under = sprites(60, softDot(), { flat: true, order: -4 }); this.dust = sprites(260, softDot(), { order: 5, glow: 0.6 }); set.add(this.under.mesh, this.dust.mesh); this.under.mesh.frustumCulled = this.dust.mesh.frustumCulled = false;
  }
  remove() { for (const s of [this.under, this.dust]) { s.mesh.removeFromParent(); s.dispose(); } }

  /** `dent`: [x, z, y, how much]; `puffs`: clouds of dust [x, y, z, seconds since, how big]. */
  show(clock, { dent = [HEAP.x, HEAP.z, G, 0], wind = 0.4, gold = 0, puffs = [], fly = -1, from = [0, 0, 0] } = {}) {
    U.beat.value = clock; U.wind.value = wind; U.gold.value = gold; this.trees.u.wind.value = 0.3 + wind * 0.5; this.heap.dent.set(...dent); this.flying.show(fly, from, (x, z) => G + heapHigh(x, z));
    const d = this.dust, day = gold < 0.5 ? '#ffe3a8' : '#ffc46a'; d.begin();
    // Gold dust that hangs in the light, and glitters when it turns.
    for (let i = 0; i < 90; i += 1) { const r = (k) => some(i, 90 + k), x = -2.6 + 5.6 * r(1) + 0.18 * Math.sin(clock * 0.21 + i), y = G + 0.1 + ((1.5 * r(2) + clock * (0.012 + 0.02 * r(3))) % 1.5), z = -3.6 + 2.5 * r(4) + 0.14 * Math.cos(clock * 0.17 + i * 2), s = 0.007 + 0.009 * r(5), spark = Math.max(0, Math.sin(clock * (0.8 + r(6)) + i * 2.4)) ** 6; d.add(x, y, z, s * (1 + spark), s * (1 + spark), day, 0.2 + 0.75 * spark); }
    for (const [x, y, z, s, big] of puffs) { if (s <= 0 || s > 2.6) continue; for (let i = 0; i < 12; i += 1) { const a = some(i, 71 + big) * TAU, r = (0.1 + 0.42 * (1 - Math.exp(-s * 2.4)) * (0.5 + some(i, 72))) * big, k = (0.16 + 0.26 * (1 - Math.exp(-s * 1.8))) * big; d.add(x + Math.cos(a) * r, y + 0.05 + 0.13 * s * some(i, 73) * big, z + Math.sin(a) * r * 0.5, k, k * 0.75, '#e2bd8c', 0.36 * smooth(s / 0.08) * (1 - s / 2.6) ** 1.6); } }
    d.end();
  }
}
