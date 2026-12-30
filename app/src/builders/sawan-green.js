/**
 * All that grows round the yard of "Rain Rain Go Away": the tree with the
 * swing, trees and bushes beyond the wall, a banana plant by the corner of the
 * house, and tufts of grass.
 *
 * The leaves of the trees are the photographs of a real mango tree that the
 * feelings lesson uses (textures/mangotree_leaves.webp, from "Mang Tree-01" by
 * ASMA3D, CC-BY; see tools/build/mango-tree-pictures.js), and a tree is put
 * together as there (manghar-trees.js): heaps of cards that look this way,
 * dark below and within. Here the crown leans away from the wind, and a long
 * bough goes out low over the yard.
 *
 * Every leaf nods: the wind carries the crowns, and on the big banana leaves
 * each heavy drop is seen as it strikes (`nod` in the shader).
 */
import { as, finished, softBox } from './finish-kit.js';
import { groundMap } from '../scene/ground-material.js';
import { seeded } from './random.js';
import { place, rod } from './terrain.js';
import { G, POOLS, TAU, U, clamp01, into, mix, outOf, quiet, smooth, some, wetted } from './sawan-stuff.js';

/** The foot of the tree, and the swing: under the bough, how high the bough is there and how long the ropes are. */
export const TREE = { x: 5.75, z: -5.8 }, SWING = { x: 4.22, z: -5.5, y: 3.0, long: 2.45, wide: 0.5, turn: -0.4 };

class Wood {
  at = []; normal = []; paint = []; uv = []; index = [];
  limb(points, r0, r1, across, steps, flare = 0, dark = 3.6) {
    const line = new THREE.CatmullRomCurve3(points), long = line.getLength(), side = new THREE.Vector3(), up = new THREE.Vector3(), t = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3(), n = new THREE.Vector3(), first = this.at.length / 3, round = Math.max(1, Math.round(r0 * 5));
    for (let i = 0; i <= steps; i += 1) {
      const k = i / steps; line.getPoint(k, p); line.getTangent(k, t); side.set(0.31, 0.1, 0.94).cross(t).normalize(); up.crossVectors(t, side);
      for (let j = 0; j <= across; j += 1) {
        const a = (j / across) * TAU, r = mix(r0, r1, k ** 0.8) * (1 + 0.1 * Math.sin(a * 3 + i * 0.9) + 0.05 * Math.sin(a * 5 - i * 1.7)) + flare * (1 - k) ** 6 * (0.7 + 0.5 * Math.cos(a * 4 + 0.6));
        n.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); q.copy(p).addScaledVector(n, r);
        const tone = mix(0.95, 0.42, smooth((q.y - dark) / 1.4)); this.at.push(q.x, q.y, q.z); this.normal.push(n.x, n.y, n.z); this.paint.push(tone, tone, tone); this.uv.push((j / across) * round, (k * long) / 1.3);
      }
    }
    for (let i = 0; i < steps; i += 1) for (let j = 0; j < across; j += 1) { const a = first + i * (across + 1) + j, b = a + across + 1; this.index.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  done() { const g = new THREE.BufferGeometry(); for (const [name, list, n] of [['position', this.at, 3], ['normal', this.normal, 3], ['color', this.paint, 3], ['uv', this.uv, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n)); g.setIndex(this.index); return g; }
}

const SHADY = new THREE.Color(0.2, 0.34, 0.24), SUNNY = new THREE.Color(0.74, 0.98, 0.5), YOUNG = new THREE.Color(1.0, 1.0, 0.42), SUN = new THREE.Vector3(0.5, 0.78, 0.4).normalize();
const ENDS = [[0, 0.5], [0.5, 0.5], [0, 0]];
/** The leaves of some heaps [centre, radius]. */
function foliage(heaps, { thick, card, seed, middle }) {
  const at = [], normal = [], paint = [], uv = [], stir = [], index = [], random = seeded(seed), out = new THREE.Vector3(), whole = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3(), one = new THREE.Vector3(), two = new THREE.Vector3(), face = new THREE.Vector3(), c = new THREE.Color();
  const tint = (centre, r, bright, own, young) => {
    out.copy(q).sub(centre).divideScalar(r); out.y /= 0.82; const deep = clamp01((out.length() - 0.35) / 0.75); out.normalize(); whole.copy(q).sub(middle).normalize().multiplyScalar(0.5).addScaledVector(out, 0.65).normalize();
    c.copy(SHADY).lerp(SUNNY, clamp01(0.14 + 0.86 * whole.dot(SUN) + own)); if (young) c.lerp(YOUNG, 0.5); c.multiplyScalar(bright * (0.36 + 0.72 * clamp01((out.y + 0.75) / 1.35)) * (0.45 + 0.6 * deep));
  };
  for (const [centre, r] of heaps) for (const [many, near, far, bright, big] of [[Math.round(thick * r * r * 0.45 + 3), 0.25, 0.55, 0.3, 1.2], [Math.round(thick * r * r + 5), 0.66, 1.16, 1, 1]]) for (let i = 0; i < many; i += 1) {
    const v = 1 - (2 * (i + 0.5)) / many, a = i * 2.399963 + random() * 0.8, s = Math.sqrt(1 - v * v); out.set(Math.cos(a) * s, v, Math.sin(a) * s); if (out.z < -0.35) continue;
    p.copy(out).multiplyScalar(r * mix(near, far, random())); p.y *= 0.82; p.add(centre); face.copy(out).multiplyScalar(0.75).add(two.set(random() - 0.5, random() - 0.4, 0.7 + 0.5 * random())).normalize();
    const lean = 1.5 * (random() - 0.5); one.set(Math.cos(lean), Math.sin(lean), 0.4 * (random() - 0.5)).addScaledVector(face, -one.dot(face)).normalize(); two.crossVectors(face, one).normalize();
    const half = card * big * (0.8 + 0.42 * random()), [u0, v0] = ENDS[Math.floor(random() * 3)], flip = random() < 0.5, own = 0.2 * (random() - 0.5), young = random() < 0.09, b = at.length / 3, phase = random() * TAU;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { q.copy(p).addScaledVector(one, x * half).addScaledVector(two, y * half); tint(centre, r, bright, own, young); at.push(q.x, q.y, q.z); normal.push(whole.x, whole.y, whole.z); paint.push(c.r, c.g, c.b); uv.push(u0 + 0.5 * (flip ? 1 - x : 1 + x) / 2, v0 + 0.5 * (1 + y) / 2); stir.push(phase, (y + 1.3) / 2); }
    index.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(); for (const [name, list, n] of [['position', at, 3], ['normal', normal, 3], ['color', paint, 3], ['uv', uv, 2], ['stir', stir, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n)); g.setIndex(index); return g;
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** The big tree: a stout trunk that leans, a long bough over the yard for the swing, a crown the wind has pushed to the right. */
function swingTree() {
  const s = new Wood(), fork = V(0.12, 2.3, 0), heaps = [];
  s.limb([V(0.1, -0.2, 0), V(-0.06, 0.8, 0.02), V(0.06, 1.6, 0.04), fork, V(0.42, 3.3, 0), V(0.7, 4.9, -0.1)], 0.34, 0.09, 10, 10, 0.22);
  // The bough the swing hangs from.
  s.limb([V(0.02, 2.2, 0.02), V(-0.55, 2.86, 0.2), V(-1.3, 3.0, 0.3), V(-1.72, 3.06, 0.3), V(-1.98, 3.13, 0.27)], 0.15, 0.07, 7, 8, 0, 3.7);
  for (const [x, y, z, r] of [[-0.72, 4.5, 0.1, 0.62], [-0.2, 4.0, 0.75, 0.6], [0.55, 4.1, 1.0, 0.85], [1.5, 3.85, 0.7, 0.9], [2.35, 4.1, 0.3, 0.95], [3.1, 4.6, 0.0, 0.8]]) { const end = V(x, y - 0.25, z); s.limb([fork.clone().add(V(0.05, 0.2, 0)), fork.clone().lerp(end, 0.5).add(V(0, 0.12, 0)), end], 0.12, 0.035, 6, 4); heaps.push([V(x, y, z), r]); }
  for (const [x, y, z, r] of [[-0.35, 5.3, 0, 0.78], [0.45, 5.05, 0.5, 0.95], [1.4, 5.0, 0.4, 1.0], [2.4, 5.2, 0.1, 0.9], [0.3, 6.0, -0.1, 0.9], [1.3, 6.15, -0.1, 0.95], [2.1, 6.0, -0.2, 0.75]]) heaps.push([V(x, y, z), r]);
  return { solid: s.done(), leaves: foliage(heaps, { thick: 24, card: 0.4, seed: 31, middle: V(0.7, 4.7, -0.5) }) };
}
function distant() {
  const s = new Wood(), heaps = [[V(-1.4, 3.5, 0.2), 1.15], [V(1.4, 3.4, 0.3), 1.25], [V(0, 3.7, 0.7), 1.3], [V(-0.8, 4.9, 0), 1.2], [V(0.8, 5.1, 0), 1.15], [V(0.1, 5.9, 0), 0.8]];
  s.limb([V(0, -0.2, 0), V(0.1, 1.6, 0), V(0, 3.4, 0)], 0.3, 0.16, 5, 3, 0.1);
  return { solid: s.done(), leaves: foliage(heaps, { thick: 11, card: 0.76, seed: 91, middle: V(0, 3.8, -0.4) }) };
}
/** A bush behind the wall. */
const bush = () => ({ solid: null, leaves: foliage([[V(-0.6, 0.5, 0), 0.62], [V(0.45, 0.62, 0.1), 0.75], [V(1.15, 0.4, 0), 0.5]], { thick: 20, card: 0.34, seed: 57, middle: V(0.2, 0.2, -0.4) }) });

/** Trees and bushes. */
function grove() {
  const root = new THREE.Group();
  const sway = (material, key, flutter) => {
    material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float beat; uniform float wind; uniform float rain;${flutter ? ' attribute vec2 stir;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>
  float high = smoothstep(2.4, 7.0, position.y), here = instanceMatrix[3].x;
  transformed.x += wind * high * (0.12 + 0.17 * sin(beat * 0.9 + position.y * 0.35 + here) + 0.06 * sin(beat * 1.7 + position.x * 0.8));
  transformed.z += wind * high * 0.07 * sin(beat * 1.2 + position.x * 0.5 + here);${flutter ? `
  transformed += (0.25 + wind) * 0.05 * vec3(sin(beat * 2.6 + stir.x), cos(beat * 3.1 + stir.x * 1.7), 0.0) * stir.y;
  // A drop strikes: the twig goes down, and springs back.
  float hit = fract(beat * (0.7 + 0.13 * sin(stir.x * 5.0)) + stir.x * 0.61); transformed.y -= rain * 0.085 * stir.y * exp(-hit * 5.5) * sin(hit * 17.0);` : ''}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float wet; uniform float sunny; uniform vec3 high; uniform vec3 low; varying vec3 vTo;').replace('#include <opaque_fragment>', `outgoingLight += mix(high, low, 0.35) * wet * diffuseColor.rgb * mix(${flutter ? '1.15, 0.4' : '0.9, 0.3'}, sunny) + ${flutter ? 'mix(high, low, 0.5) * wet * (1.0 - sunny) * 0.075 * smoothstep(0.1, 0.8, normalize(vNormal).y) * smoothstep(0.02, 0.2, diffuseColor.g)' : 'vec3(0.0)'};\n#include <opaque_fragment>`).replace('varying vec3 vTo;', '');
      if (flutter) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);'); else s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= mix(1.0, 0.86, wet);');
    };
    material.customProgramCacheKey = () => key; return material;
  };
  const map = groundMap('mangotree_leaves.webp', 1, THREE.SRGBColorSpace); map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  const bark = sway(new THREE.MeshLambertMaterial({ map: groundMap('mangotree_bark.jpg', 1, THREE.SRGBColorSpace), normalMap: groundMap('mangotree_bark_normal.jpg', 1), color: '#d8c2ac', vertexColors: true }), 'sawan-bark', false), leaf = sway(new THREE.MeshLambertMaterial({ map, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.35, alphaToCoverage: true }), 'sawan-leaves', true);
  leaf.userData.leafFinished = true; // foliage.js would finish every cut-out leaf in its own way: these are finished
  const spot = new THREE.Object3D(), plant = ({ solid, leaves }, places) => {
    for (const [geometry, material] of [[solid, bark], [leaves, leaf]]) { if (!geometry) continue; const m = new THREE.InstancedMesh(geometry, material, places.length); places.forEach(([x, z, size, turn], i) => { spot.position.set(x, G - 0.05, z); spot.rotation.set(0, turn, 0); spot.scale.setScalar(size); spot.updateMatrix(); m.setMatrixAt(i, spot.matrix); }); m.frustumCulled = false; quiet(m, false); root.add(m); }
  };
  plant(swingTree(), [[TREE.x, TREE.z, 1, 0]]);
  plant(distant(), [[-1.2, -13.5, 0.8, 0.3], [2.0, -17.5, 0.72, -0.4], [4.9, -19.0, 0.8, 0.5], [8.6, -16.5, 0.92, -0.2], [12.4, -15.0, 1.0, 0.4], [15.5, -11.0, 1.1, -0.9], [14.0, -5.6, 1.0, -1.3], [-8.5, -13, 1.1, 0.5]]);
  plant(bush(), [[0.2, -8.3, 0.9, 0], [3.9, -8.5, 0.95, 0.3], [5.6, -8.2, 1.15, -0.3], [7.4, -7.8, 1.2, 0.2], [9.4, -6.6, 1.2, -0.9], [-1.5, -8.0, 1.1, 0.2], [9.9, -4.4, 1.2, -1.3]]);
  return root;
}

/** The swing: a worn plank on two ropes. `swing(a)` puts it at an angle. */
function swing() {
  const g = new THREE.Group(), { long, wide } = SWING, parts = [];
  for (const s of [-1, 1]) { parts.push(...as('cloth', rod([s * wide / 2, 0.02, 0], [s * wide / 2, -long, 0], 0.014, '#b79d74', 6), { geometry: new THREE.TorusGeometry(0.1, 0.016, 5, 10), matrix: place(s * wide / 2, 0.07, 0, { ry: Math.PI / 2 }), color: '#a98f66' })); }
  parts.push(...as('wood', { geometry: softBox(wide + 0.16, 0.036, 0.21, 0.012, 1), matrix: place(0, -long - 0.012, 0), color: '#7d5535', shade: [0.8, 1.05] }));
  const m = finished(parts, { casts: false }); g.add(m); g.position.set(SWING.x, SWING.y + G, SWING.z); g.rotation.order = 'YXZ'; g.rotation.y = SWING.turn; return g;
}

/** A banana plant: a thick stem of old sheaths, and long leaves the wind has torn into ribbons along their veins. */
function banana(x, z, size, seed) {
  const at = [], normal = [], paint = [], uv = [], stir = [], index = [], c = new THREE.Color(), random = seeded(seed);
  const quad = (list, n, tone, st) => { const b = at.length / 3; list.forEach(([q, u, v, k], i) => { at.push(q.x, q.y, q.z); normal.push(n[i].x, n[i].y, n[i].z); c.set(tone).multiplyScalar(k); paint.push(c.r, c.g, c.b); uv.push(u, v); stir.push(st[0], st[1][i], st[2]); }); index.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); };
  const leaves = [[0.35, 1.5, 0.95, 0.55], [1.55, 1.42, 0.75, 0.75], [-0.75, 1.5, 0.85, 0.62], [2.7, 1.3, 1.0, 0.45], [-1.75, 1.35, 0.7, 0.8], [0.95, 1.15, 1.25, 0.28], [-0.2, 1.05, 1.4, 0.2]], N = 11;
  for (const [turn, long, rise, droop] of leaves) {
    const phase = random() * 9, way = V(Math.sin(turn), 0, Math.cos(turn)), side = V(way.z, 0, -way.x), rib = (k) => V(0, 1.02, 0).addScaledVector(way, long * (0.08 * k + 0.72 * k ** 1.25)).add(V(0, long * (rise * k - (rise * 0.62 + droop) * k ** 2.2), 0)), width = (k) => 0.215 * Math.sin(Math.PI * Math.min(1, k * 0.93 + 0.04) ** 0.85) ** 0.62 * (long / 1.4);
    for (let i = 1; i < N; i += 1) {
      const k0 = i / N, k1 = (i + 1) / N, a = rib(k0), b = rib(k1), along = b.clone().sub(a).normalize(), up = V().crossVectors(along, side).normalize(); if (up.y < 0) up.negate();
      for (const s of [-1, 1]) {
        // Each ribbon hangs a little by itself.
        const hang = 0.16 + 0.55 * random() * k0 + 0.18, gap = random() < 0.45 ? 0.013 : 0.001, w0 = width(k0), w1 = width(Math.min(0.995, k1)), tone = ['#5f9a3a', '#6da843', '#548c36', '#79ad48'][Math.floor(random() * 4)], n1 = up.clone().addScaledVector(side, s * 0.35).normalize();
        const edge = (p, w, half) => p.clone().addScaledVector(side, s * w * half * (1 - 0.22 * hang * half)).addScaledVector(V(0, 1, 0), -w * half * half * hang - 0.012 * half).addScaledVector(along, 0.24 * w * half);
        const A = a.clone().addScaledVector(along, gap), B = b.clone().addScaledVector(along, -gap), kk = [k0 * k0, k0 * k0, k1 * k1, k1 * k1], young = turn === -0.2 ? 1.25 : 1;
        quad([[A, 0, k0, 0.86 * young], [edge(A, w0, 0.5), 0.5, k0, 1.0 * young], [B, 0, k1, 0.86 * young], [edge(B, w1, 0.5), 0.5, k1, 1.0 * young]], [up, n1, up, n1], tone, [phase, kk, hang]); quad([[edge(A, w0, 0.5), 0.5, k0, 1.0 * young], [edge(A, w0, 1), 1, k0, 0.9 * young], [edge(B, w1, 0.5), 0.5, k1, 1.0 * young], [edge(B, w1, 1), 1, k1, 0.86 * young]], [n1, n1, n1, n1], tone, [phase, kk, hang]);
      }
      // The thick pale rib.
      const r0 = 0.014 * (1 - 0.7 * k0), under = V(0, -r0 * 1.6, 0); quad([[a.clone().addScaledVector(side, -r0), 2, k0, 1], [a.clone().addScaledVector(side, r0).add(V(0, 0.006, 0)), 2, k0, 1], [b.clone().addScaledVector(side, -r0 * 0.9), 2, k1, 1], [b.clone().addScaledVector(side, r0 * 0.9).add(V(0, 0.006, 0)), 2, k1, 1]], [up, up, up, up], '#b9cf83', [phase, [k0 * k0, k0 * k0, k1 * k1, k1 * k1], 0]); under.y = 0;
    }
  }
  // The stem.
  const R = 9; for (let i = 0; i < 5; i += 1) for (let j = 0; j < R; j += 1) { const ring = (ii, jj) => { const k = ii / 5, a = (jj / R) * TAU, r = mix(0.125, 0.07, k) * (1 + 0.07 * Math.sin(a * 3 + k * 5)); return [V(Math.sin(a) * r, k * 1.06, Math.cos(a) * r), V(Math.sin(a), 0, Math.cos(a))]; }, [p0, n0] = ring(i, j), [p1, n1] = ring(i, j + 1), [p2] = ring(i + 1, j), [p3] = ring(i + 1, j + 1); quad([[p0, 3, i / 5, 0.62 + 0.07 * i], [p1, 3, i / 5, 0.62 + 0.07 * i], [p2, 3, (i + 1) / 5, 0.69 + 0.07 * i], [p3, 3, (i + 1) / 5, 0.69 + 0.07 * i]], [n0, n1, n0, n1], '#8a9a55', [0, [0, 0, 0, 0], 0]); }
  const g = new THREE.BufferGeometry(); for (const [name, list, n] of [['position', at, 3], ['normal', normal, 3], ['color', paint, 3], ['uv', uv, 2], ['stir', stir, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n)); g.setIndex(index);
  const m = wetted(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), 'banana', {
    sheen: 0.5, head: 'varying vec2 vLeaf;',
    color: `if (vLeaf.x > 2.5) { float a = atan(vOn.x, vOn.z), y = vOn.y; vec3 s = texture2D(spots, vec2(a * 1.6, y * 0.22)).rgb, w = texture2D(spots, vec2(a * 0.35 + y * 0.5, y * 0.8)).rgb; float peel = smoothstep(0.55, 0.62, fract(y * 1.7 + a * 0.23 + 0.3 * w.r)); diffuseColor.rgb *= 0.55 + 0.9 * s.g; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.12, 0.055) * (0.6 + 0.8 * s.r), 0.75 * smoothstep(0.45, 0.62, w.g + 0.25 * peel - 0.25 * y)); diffuseColor.rgb *= 0.8 + 0.2 * peel; }
  float blade = step(vLeaf.x, 1.05), vein = sin((vLeaf.y + vLeaf.x * 0.05) * 210.0), n = texture2D(spots, vLeaf * vec2(0.4, 1.3) + vOn.x).g; diffuseColor.rgb *= mix(vec3(1.0), (0.9 + 0.1 * vein) * (0.6 + 0.6 * n) * vec3(0.8, 0.86, 0.66), blade); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.33, 0.08), blade * 0.5 * smoothstep(0.93, 1.0, vLeaf.x + 0.1 * (n - 0.5)) * smoothstep(0.45, 0.7, n)); gloss = blade * (0.5 + 0.9 * n) * (gl_FrontFacing ? 1.0 : 0.3);`,
    // Light comes through a leaf from the other side.
    end: 'outgoingLight += diffuseColor.rgb * vec3(0.75, 1.0, 0.3) * high * step(vLeaf.x, 1.05) * 0.5;',
  });
  const before = m.onBeforeCompile; m.onBeforeCompile = (s) => { before(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 stir; varying vec2 vLeaf; uniform float beat; uniform float rain; uniform float wind;').replace('#include <begin_vertex>', `#include <begin_vertex>
  vLeaf = uv; float t = beat * (0.55 + 0.05 * sin(stir.x * 7.0)) + stir.x, one = fract(t), two = fract(t * 1.37 + 0.4);
  float nod = rain * (0.13 * exp(-one * 4.5) * sin(one * 15.0) + 0.09 * exp(-two * 5.0) * sin(two * 19.0));
  transformed.y -= stir.y * (nod + wind * 0.05 * sin(beat * 1.3 + stir.x)); transformed.x += stir.y * wind * (0.1 + 0.09 * sin(beat * 1.05 + stir.x * 2.0)); transformed.y -= uv.x * step(uv.x, 1.0) * stir.z * 0.05 * (rain + wind) * sin(beat * 5.0 + uv.y * 23.0 + stir.x) * stir.y;`); };
  const mesh = quiet(new THREE.Mesh(g, m)); mesh.position.set(x, G - 0.02, z); mesh.scale.setScalar(size); mesh.frustumCulled = false; return mesh;
}

/** How much grass grows at a place of the yard, 0 to 1: none where they walk, before the house, in the pools and under the swing. */
export function grassy(x, z) {
  const [hx, hz] = into(x, z); if (hx < 1.8 && hz < 0.75) return 0;
  const before = smooth((Math.max(hx - 2.0, hz - 1.0)) / 0.8), px = mix(1.0, 2.1, clamp01((-2.4 - z) / 4.8)), path = smooth((Math.abs(x - px) - 0.42) / 0.55), sway = smooth((Math.hypot(x - SWING.x, (z - SWING.z) * 1.3) - 0.45) / 0.5);
  let k = Math.min(before, path, sway); for (const [a, b, wide, deep] of POOLS) k *= smooth((Math.hypot((x - a) / wide, (z - b) / (deep * wide)) - 0.75) / 0.5); return k;
}

/** Tufts of grass with drops on them, bending in the wind. */
function tufts(count = 370) {
  const at = [], tip = [], index = [], random = seeded(77);
  for (let i = 0; i < 6; i += 1) { const a = random() * TAU, r = 0.055 * random(), x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.08 + 0.09 * random(), w = 0.006, lx = Math.cos(a) * (0.03 + 0.06 * random()), lz = Math.sin(a) * 0.05, b = at.length / 3; at.push(x - w, 0, z, x + w, 0, z, x + lx * 0.4 - w * 0.7, h * 0.6, z + lz * 0.4, x + lx * 0.4 + w * 0.7, h * 0.6, z + lz * 0.4, x + lx, h, z + lz); tip.push(0, 0, 0.6, 0.6, 1); index.push(b, b + 1, b + 2, b + 2, b + 1, b + 3, b + 2, b + 3, b + 4); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('tip', new THREE.Float32BufferAttribute(tip, 1)); g.setIndex(index);
  const spot = [], tint = [], c = new THREE.Color(); let n = 0;
  for (let i = 0; i < 9000 && n < count; i += 1) { const x = mix(0.2, 8.4, random()), z = mix(-7.0, -2.3, random() ** 0.8), k = grassy(x, z), wall = smooth((-6.2 - z) / 0.6), foot = 1 - smooth((Math.hypot(x - TREE.x, z - TREE.z) - 0.4) / 0.6); if (random() > k * (0.35 + 0.65 * Math.max(wall, foot, 0.4 * random()))) continue; spot.push(x, z, random() * TAU, 0.75 + 0.8 * random() + 0.5 * Math.max(wall, foot)); c.set(['#6f9c3c', '#5d8a36', '#86ab48', '#4d7a32'][Math.floor(random() * 4)]).multiplyScalar(0.8 + 0.4 * random()); tint.push(c.r, c.g, c.b); n += 1; }
  // Some at the corner of the house and at the foot of the banana.
  for (let i = 0; i < 26; i += 1) { const [x, z] = outOf(1.75 + 0.5 * random(), -1.9 + 2.0 * random()); spot.push(x, z, random() * TAU, 0.8 + 0.8 * random()); c.set('#5d8a36').multiplyScalar(0.7 + 0.5 * random()); tint.push(c.r, c.g, c.b); n += 1; }
  g.setAttribute('spot', new THREE.InstancedBufferAttribute(new Float32Array(spot), 4)); g.setAttribute('tint', new THREE.InstancedBufferAttribute(new Float32Array(tint), 3)); g.instanceCount = n;
  const u = { ...U, light: { value: new THREE.Color(1, 1, 1) }, air: { value: new THREE.Color() } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide, fog: false, toneMapped: false,
    vertexShader: `attribute float tip; attribute vec4 spot; attribute vec3 tint; varying vec3 vTint; varying float vTip; varying float vFar; uniform float beat; uniform float wind; uniform float rain;
void main() { float c = cos(spot.z), s = sin(spot.z); vec3 p = position * spot.w; p.xz = mat2(c, -s, s, c) * p.xz; float hit = fract(beat * (0.8 + 0.2 * sin(spot.z * 9.0)) + spot.z);
  p.x += tip * tip * 0.05 * wind * (0.6 + sin(beat * 2.1 + spot.x * 1.7)); p.y -= tip * rain * 0.045 * exp(-hit * 6.0) * sin(hit * 20.0); vTip = tip; vTint = tint; vec4 at = modelViewMatrix * vec4(p + vec3(spot.x, ${G.toFixed(2)} - 0.01, spot.y), 1.0); vFar = -at.z; gl_Position = projectionMatrix * at; }`,
    fragmentShader: `varying vec3 vTint; varying float vTip; varying float vFar; uniform vec3 light; uniform vec3 air; uniform vec3 high; uniform float wet;
void main() { vec3 c = vTint * mix(0.6, 1.5, vTip) * light + high * wet * 0.1 * vTip * vTip; gl_FragColor = vec4(mix(c, air, clamp((vFar - 6.0) / 60.0, 0.0, 0.5)), 1.0);
  #include <colorspace_fragment>
}`,
  })); m.frustumCulled = false; quiet(m, false); return { mesh: m, u };
}

export class Green {
  constructor(set) {
    this.trees = grove(); this.seat = swing(); this.banana = banana(1.02, -4.25, 1.12, 5); this.small = banana(1.62, -4.75, 0.72, 23); this.grass = tufts();
    this.drawn = [this.trees]; set.add(this.trees, this.seat, this.banana, this.small, this.grass.mesh);
  }
  /** `sway`: how far the swing is from hanging still, in radians. */
  show(h, sway) { this.seat.rotation.x = sway; const k = 0.42 * h.fill + 0.1 * h.power; this.grass.u.light.value.copy(h.sun).multiplyScalar(0.12 * h.power).add((this.pale ??= new THREE.Color()).copy(h.sky).multiplyScalar(k)); this.grass.u.air.value.copy(h.air); }
  remove() { for (const m of this.trees.children) m.dispose(); }
}
