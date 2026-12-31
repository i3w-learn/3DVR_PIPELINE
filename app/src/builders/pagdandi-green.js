/**
 * What grows along the path of "The Hare and the Tortoise" (pagdandi.js): grass
 * and wild flowers, and the old tree with the hollow between its roots.
 *
 * GRASS is made as in "Jack and Jill" (panghat-green.js; the photograph of blades is
 * textures/panghat_grass.webp): tufts of one or two cards, in strips along the path, so that only what is
 * in view is drawn. It bows in the wind and gives way to feet (`TREAD`).
 *
 * THE OLD TREE is a body of its own: a trunk that goes out into roots, a dark hollow between the
 * two that lie nearest to us. Leaves and bark of all trees are photographs ("Mang Tree-01" by ASMA3D, CC-BY).
 */
import { groundMap } from '../scene/ground-material.js';
import { lumps } from './manghar-sky.js';
import { U } from './panghat-stuff.js';
import { seeded } from './random.js';
import { BED, BOULDERS, BRIDGE, FAR, TREE, bare, drawn, land, lean, pathZ, toBrook } from './pagdandi-land.js';
import { TAU, V, clamp01, mix, quiet, smooth, some } from './pagdandi-stuff.js';

/** Feet in the grass: x, y, z, how hard. */
export const TREAD = { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -9, 0, 0)) };
const THICK = [0, 0.5, 0.5], LOOSE = [0.5, 0.5, 0.5], FERN = [0, 0, 0.5], BLOOMS = [[0.5, 0.25, 0.25], [0.75, 0.25, 0.25], [0.5, 0, 0.25]], lush = lumps(83, 9), fine = lumps(89, 37), dry = lumps(97, 6);

function grass() {
  const random = seeded(505), spots = [], c = new THREE.Color(), GREENS = ['#dfe8c4', '#b9d6a0', '#f4e6b4', '#a6c890', '#e2efc4'].map((h) => new THREE.Color(h));
  const put = (x, z, tall, tile, light, wide = 1) => { const n = lean(x, z), y = drawn(x, z), d = dry(x / 17 + 0.5, z / 17 + 0.5); c.copy(GREENS[Math.floor(random() * 5)]).multiplyScalar(light * (0.82 + 0.34 * random())); if (d > 0.5) c.r *= 1 + 0.4 * (d - 0.5); spots.push({ x, y: y - 0.014 - 0.05 * tall, z, turn: (random() - 0.5) * 1.5, tall, wide, tile, n: [n.x, n.y, n.z], hue: [c.r, c.g, c.b], own: random() }); };
  const trunk = (x, z) => Math.hypot((x - TREE.x) / 1.15, z - TREE.z) < 0.62, bed = (x, z) => Math.hypot((x - BED.x) / 0.92, (z - BED.z) / 0.36) < 1, deck = (x, z) => Math.abs(x - BRIDGE.x) < BRIDGE.half + 0.05 && Math.abs(z - BRIDGE.z) < BRIDGE.wide + 0.04, free = (x, z) => !trunk(x, z) && !bed(x, z) && !deck(x, z) && toBrook(x, z) > 1.35;
  const strew = (x0, x1, z0, z1, gap, size) => { for (let z = z0; z < z1; z += gap * 0.86) for (let x = x0; x < x1; x += gap) {
    const a = x + (random() - 0.5) * gap * 1.5, b = z + (random() - 0.5) * gap * 1.5, k = bare(a, b); if (random() < k * 1.8 || !free(a, b)) continue; const front = b > -2.7; if (k > 0.12) { for (let q = 0; q < 2; q += 1) { const u = a + (random() - 0.5) * 0.1, w = b + (random() - 0.5) * 0.1; if (bare(u, w) < 0.6) put(u, w, front ? 0.05 : 0.06 + 0.05 * random(), THICK, 0.9, 1.3); } }
    const l = lush(a / 13 + 0.5, b / 13 + 0.5), f = fine(a / 13 + 0.5, b / 13 + 0.5), wet = 1 - smooth((toBrook(a, b) - 1.3) / 1.0), near = 1 - smooth((Math.abs(b - pathZ(a)) - 0.62) / 0.5), tall = size * mix(0.66, 1.28, l * 0.6 + f * 0.4) * (1 - 0.45 * near) * (1 + 0.5 * wet) * (0.82 + 0.4 * random()), r = random(), seed = r > (front ? 2 : 0.965); put(a, b, seed ? tall * 1.45 : tall, seed ? LOOSE : r < 0.045 + 0.1 * wet && !front ? FERN : random() < 0.1 && !front ? LOOSE : THICK, mix(0.74, 1.12, l)); } };
  strew(-10, 12, -4.95, -3.5, 0.118, 0.2); strew(-11, 13, -7.4, -4.95, 0.165, 0.26); strew(-15, 16, -12.5, -7.4, 0.32, 0.34); strew(-10, 12, -2.5, -1.5, 0.125, 0.11); strew(-10, 12, -1.5, 0.2, 0.2, 0.17); strew(-9, 11, 0.2, 3.4, 0.42, 0.22);
  // Flowers grow in company, all along the back of the path; a few low ones in front.
  for (let n = 0; n < 34; n += 1) { const x0 = -9.6 + n * 0.64 + 0.3 * random(), z0 = -4.0 - 1.9 * random() ** 1.3, kind = Math.floor(random() * 3); for (let i = 0; i < 4 + 3 * random(); i += 1) { const a = random() * TAU, r = 0.36 * Math.sqrt(random()), x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r * 0.8; if (bare(x, z) > 0.3 || !free(x, z)) continue; put(x, z, 0.17 + 0.08 * random(), BLOOMS[random() < 0.82 ? kind : Math.floor(random() * 3)], 1.12); } }
  for (let n = 0; n < 26; n += 1) { const x = -9 + 20 * random(), z = pathZ(x) + 0.86 + 0.5 * random(); if (free(x, z)) put(x, z, 0.1 + 0.03 * random(), BLOOMS[Math.floor(random() * 3)], 1.1); }
  // Round stones, round the trunk and along the banks it is never trodden.
  for (let i = 0; i < 26; i += 1) { const a = 0.45 + (i / 26) * 2.25 + Math.PI * 0.5 + (i % 2 ? 0 : 3.1), x = TREE.x + Math.sin(a) * 1.02, z = TREE.z + Math.cos(a) * 0.86; if (!bed(x, z)) put(x, z, 0.2 + 0.14 * random(), random() < 0.3 ? FERN : THICK, 0.84); }
  for (const [x, z, w] of BOULDERS.slice(0, -1)) for (let i = 0; i < 11; i += 1) { const a = (i / 11) * TAU + 0.4 * random(), q = w * (0.6 + 0.16 * random()); if (free(x + Math.cos(a) * q, z + Math.sin(a) * q)) put(x + Math.cos(a) * q, z + Math.sin(a) * q * 0.86, Math.min(0.2, 0.3 * w + 0.03) * (0.8 + 0.6 * random()), THICK, 0.86, 1.1); }
  const strips = new Map(); for (const s of spots) { const two = s.z > -5.4 && s.z < -1.0 && !BLOOMS.includes(s.tile), key = `${two ? 2 : 1}|${s.z < -7.4 ? 'far' : Math.floor((s.x + 12) / 2.4)}|${s.z > -2.9 ? 'f' : 'b'}`; if (!strips.has(key)) strips.set(key, []); strips.get(key).push(s); }
  const stuff = blades(); return { sheets: [...strips].map(([key, list]) => sheet(list.map((s) => [random(), s]).sort((p, q) => p[0] - q[0]).map((p) => p[1]), key[0] === '2' ? [[0, 0], [1.25, 0.02]] : [[0, 0]], stuff, c)), tips: spots.filter((s) => s.tile === THICK && s.z > -5.2 && s.z < -1.4), stuff };
}
function blades() {
  const map = groundMap('panghat_grass.webp', 1, THREE.SRGBColorSpace); map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping; const m = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, alphaTest: 0.4, alphaToCoverage: true }); m.userData.leafFinished = true;
  m.onBeforeCompile = (s) => {
    FAR(s); s.uniforms.tread = TREAD;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tile; attribute vec3 stand; uniform float beat; uniform float wind; uniform vec4 tread[6]; varying vec2 vTall; varying vec2 vPic;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMapUv = tile.xy + vec2(mix(uv.x, 1.0 - uv.x, step(0.5, fract(tile.w * 7.0))), uv.y) * tile.z; vTall = vec2(uv.y, tile.w); vPic = vMapUv;')
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n  transformedNormal = normalize(normalMatrix * stand);')
      .replace('#include <project_vertex>', `vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0); { vec3 root = instanceMatrix[3].xyz; float h = uv.y * uv.y, high = length(instanceMatrix[1].xyz), gust = 0.5 + 0.5 * sin(root.x * 0.55 - beat * 0.9 + root.z * 0.3);
  mvPosition.x += h * high * wind * (0.16 + 0.62 * gust * gust + 0.22 * sin(beat * 2.3 + root.x * 3.1 + tile.w * 6.0)); mvPosition.z += h * high * wind * 0.2 * sin(beat * 1.7 + root.z * 2.3 + tile.w * 9.0);
  for (int i = 0; i < 6; i += 1) { vec3 o = root - tread[i].xyz; float k = tread[i].w * smoothstep(0.34, 0.05, length(o.xz)) * smoothstep(0.4, 0.05, abs(o.y)); mvPosition.xz += normalize(o.xz + 1e-4) * k * h * high * 0.8; mvPosition.y -= k * uv.y * high * 0.6; } }
  vHigh = mvPosition.y; mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vTall; varying vec2 vPic;')
      .replace('#include <alphatest_fragment>', '{ vec2 dx = dFdx(vPic * 1024.0), dy = dFdy(vPic * 1024.0); float lod = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy)))); diffuseColor.a = min(1.0, diffuseColor.a * (1.0 + 0.42 * lod)) * smoothstep(0.0, 0.05 + 0.2 * fract(sin(floor(vPic.x * 170.0) * 12.98) * 43758.5) * fract(sin(floor(vPic.x * 41.0) * 7.98) * 23758.5), vTall.x); }\n#include <alphatest_fragment>')
      .replace('#include <color_fragment>', '#include <color_fragment>\n  float tip = vTall.x; diffuseColor.rgb *= mix(0.26, 1.15, smoothstep(0.02, 0.62, tip)) * vec3(0.41, 0.53, 0.35);').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);')
      .replace('#include <opaque_fragment>', `{ // The sun shines through the thin tips.
#if NUM_DIR_LIGHTS > 0
    vec3 lit = reflectedLight.directDiffuse / max(vec3(0.02), diffuseColor.rgb); float to = max(0.0, dot(normalize(vViewPosition), -directionalLights[0].direction)); outgoingLight += diffuseColor.rgb * vec3(1.0, 0.95, 0.32) * lit * smoothstep(0.3, 1.0, tip) * (0.2 + 0.9 * to * to);
#endif
  }
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'pagdandi-grass'; return m;
}
function sheet(spots, cards, stuff, c) {
  const at = [], uv = [], index = []; for (const [turn, off] of cards) { const cx = Math.cos(turn), sz = Math.sin(turn), b = at.length / 3; for (const [x, y] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { at.push(x * cx, y, x * sz + off); uv.push(x + 0.5, y); } index.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  const n = spots.length, tile = new Float32Array(n * 4), stand = new Float32Array(n * 3); spots.forEach((s, i) => { tile.set([...s.tile, s.own], i * 4); stand.set(s.n, i * 3); }); g.setAttribute('tile', new THREE.InstancedBufferAttribute(tile, 4)); g.setAttribute('stand', new THREE.InstancedBufferAttribute(stand, 3));
  const mesh = new THREE.InstancedMesh(g, stuff, n), o = new THREE.Object3D(); spots.forEach((s, i) => { o.position.set(s.x, s.y, s.z); o.rotation.set(0, s.turn, 0); o.scale.set(s.tall * s.wide * 1.02, s.tall, s.tall * 1.02); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, c.setRGB(...s.hue)); }); mesh.computeBoundingSphere(); mesh.boundingSphere.radius += 0.3; return quiet(mesh, true);
}

/* --------------------------------------------------------------- the trees -- */

class Wood {
  at = []; normal = []; paint = []; uv = []; index = [];
  limb(points, r0, r1, across, steps, flare = 0, dark = 3.6) {
    const line = new THREE.CatmullRomCurve3(points), long = line.getLength(), side = V(), up = V(), t = V(), p = V(), q = V(), n = V(), first = this.at.length / 3, round = Math.max(1, Math.round(r0 * 5));
    for (let i = 0; i <= steps; i += 1) { const k = i / steps; line.getPoint(k, p); line.getTangent(k, t); side.set(0.31, 0.1, 0.94).cross(t).normalize(); up.crossVectors(t, side); for (let j = 0; j <= across; j += 1) { const a = (j / across) * TAU, r = mix(r0, r1, k ** 0.8) * (1 + 0.1 * Math.sin(a * 3 + i * 0.9) + 0.05 * Math.sin(a * 5 - i * 1.7)) + flare * (1 - k) ** 6 * (0.7 + 0.5 * Math.cos(a * 4 + 0.6)); n.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); q.copy(p).addScaledVector(n, r); const tone = mix(1.05, 0.78, smooth((q.y - dark) / 1.4)); this.at.push(q.x, q.y, q.z); this.normal.push(n.x, n.y, n.z); this.paint.push(tone, tone, tone); this.uv.push((j / across) * round, (k * long) / 1.3); } }
    for (let i = 0; i < steps; i += 1) for (let j = 0; j < across; j += 1) { const a = first + i * (across + 1) + j, b = a + across + 1; this.index.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  done(normals = false) { const g = new THREE.BufferGeometry(); for (const [name, list, n] of [['position', this.at, 3], ['normal', this.normal, 3], ['color', this.paint, 3], ['uv', this.uv, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n)); g.setIndex(this.index); if (normals) g.computeVertexNormals(); return g; }
}
const SHADY = new THREE.Color(0.36, 0.52, 0.32), SUNNY = new THREE.Color(0.88, 1.0, 0.52), YOUNG = new THREE.Color(1.16, 1.04, 0.42), SUN = V(-0.6, 0.66, 0.45).normalize(), ENDS = [[0, 0.5], [0.5, 0.5], [0, 0]];
function foliage(heaps, { thick, card, seed, middle }) {
  const at = [], normal = [], paint = [], uv = [], stir = [], index = [], random = seeded(seed), out = V(), whole = V(), p = V(), q = V(), one = V(), two = V(), face = V(), c = new THREE.Color();
  const tint = (centre, r, bright, own, young) => { out.copy(q).sub(centre).divideScalar(r); out.y /= 0.82; const deep = clamp01((out.length() - 0.35) / 0.75); out.normalize(); whole.copy(q).sub(middle).normalize().multiplyScalar(0.5).addScaledVector(out, 0.65).normalize(); c.copy(SHADY).lerp(SUNNY, clamp01(0.16 + 0.86 * whole.dot(SUN) + own)); if (young) c.lerp(YOUNG, 0.5); c.multiplyScalar(bright * (0.4 + 0.7 * clamp01((out.y + 0.75) / 1.35)) * (0.48 + 0.58 * deep)); };
  for (const [centre, r] of heaps) for (const [many, near, far, bright, big] of [[Math.round(thick * r * r * 0.4 + 2), 0.25, 0.55, 0.34, 1.25], [Math.round(thick * r * r + 4), 0.62, 1.05, 1, 1]]) for (let i = 0; i < many; i += 1) {
    const v = 1 - (2 * (i + 0.5)) / many, a = i * 2.399963 + random() * 0.8, s = Math.sqrt(1 - v * v); out.set(Math.cos(a) * s, v, Math.sin(a) * s); if (out.z < -0.4) continue;
    p.copy(out).multiplyScalar(r * mix(near, far, random())); p.y *= 0.82; p.add(centre); face.copy(out).multiplyScalar(0.75).add(two.set(random() - 0.5, random() - 0.4, 0.7 + 0.5 * random())).normalize(); if (face.z < 0.72) { face.z += 0.85; face.normalize(); } const tilt = 1.5 * (random() - 0.5); one.set(Math.cos(tilt), Math.sin(tilt), 0.4 * (random() - 0.5)).addScaledVector(face, -one.dot(face)).normalize(); two.crossVectors(face, one).normalize();
    const half = card * big * (0.8 + 0.42 * random()), [u0, v0] = ENDS[Math.floor(random() * 3)], flip = random() < 0.5, own = 0.22 * (random() - 0.5), young = random() < 0.12, b = at.length / 3, phase = random() * TAU;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { q.copy(p).addScaledVector(one, x * half).addScaledVector(two, y * half); tint(centre, r, bright, own, young); at.push(q.x, q.y, q.z); normal.push(whole.x, whole.y, whole.z); paint.push(c.r, c.g, c.b); uv.push(u0 + 0.25 * (flip ? 1 - x : 1 + x), v0 + 0.25 * (1 + y)); stir.push(phase, (y + 1.3) / 2); } index.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(); for (const [name, list, n] of [['position', at, 3], ['normal', normal, 3], ['color', paint, 3], ['uv', uv, 2], ['stir', stir, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n)); g.setIndex(index); return g;
}
/** The old tree, its foot at 0: how far its body reaches at `a` (0 towards us) and height `y`; roots go out like the fingers of a hand, between the two nearest is the hollow. */
const ROOTS = [[-0.72, 0.95, 0.2], [0.74, 1.05, 0.21], [1.75, 0.8, 0.24], [2.7, 0.6, 0.26], [-2.6, 0.7, 0.26], [-1.68, 0.88, 0.22]];
function trunk(a, y) { let r = mix(0.5, 0.36, smooth(y / 2.2)) * (1 + 0.05 * Math.sin(a * 7 + y * 1.3) + 0.035 * Math.sin(a * 13 - y * 2.1)); for (const [at, far, w] of ROOTS) { const d = Math.atan2(Math.sin(a - at - 0.12 * Math.sin(y * 3)), Math.cos(a - at)), k = Math.exp(-((d / (w * (1 + 0.8 * y))) ** 2)); r += far * k * Math.exp(-y / 0.3) + 0.11 * k * Math.exp(-y / 1.3); } const hole = Math.exp(-((a / 0.4) ** 4)) * (1 - smooth((y - 0.42) / 0.3)); return mix(r, 0.2, 0.92 * hole); }
function oldTree() {
  const s = new Wood(), A = 44, Y = [-0.12, 0, 0.05, 0.11, 0.18, 0.27, 0.38, 0.5, 0.62, 0.75, 0.95, 1.25, 1.65, 2.1, 2.45, 2.62, 2.77, 2.88, 2.94]; Y.forEach((y, j) => { for (let i = 0; i <= A; i += 1) { const a = (i / A) * TAU - Math.PI, r = trunk(a, Math.max(0, y)) * Math.sqrt(Math.max(0.0004, 1 - (Math.max(0, y - 2.3) / 0.65) ** 2)), lift = y; const hole = Math.exp(-((a / 0.42) ** 4)) * (1 - smooth((y - 0.45) / 0.3)), t = mix(1.08, 0.13, hole) * mix(0.55, 1, smooth((r - 0.3) / 0.25)) * mix(0.62, 1, smooth(y / 0.3)); s.at.push(Math.sin(a) * r + 0.05 * y * y * 0.25, lift, Math.cos(a) * r); s.normal.push(0, 0, 0); s.paint.push(t, t, t); s.uv.push((i / A) * 4, y / 1.1 + 0.2 * r); } if (j) for (let i = 0; i < A; i += 1) { const a = (j - 1) * (A + 1) + i, b = a + A + 1; s.index.push(a, a + 1, b, b, a + 1, b + 1); } });
  const body = s.done(true), limbs = new Wood(), fork = V(0.08, 2.45, 0), heaps = []; limbs.limb([V(0.06, 2.3, 0), V(-0.05, 3.0, 0.05), V(0.15, 3.9, 0), V(0.35, 4.8, -0.1)], 0.36, 0.1, 9, 6, 0, 3.3);
  for (const [points, r] of [[[fork, V(-0.7, 3.0, 0.25), V(-1.55, 3.25, 0.5), V(-2.3, 3.32, 0.6)], 0.27], [[fork, V(0.95, 3.0, 0.3), V(2.0, 3.2, 0.55), V(3.1, 3.25, 0.6)], 0.29], [[V(0.5, 2.9, 0.1), V(1.1, 3.7, -0.1), V(1.9, 4.2, -0.2)], 0.13], [[V(-0.1, 2.9, 0), V(-0.8, 3.8, -0.1), V(-1.3, 4.3, -0.1)], 0.13], [[V(0.1, 2.6, 0.1), V(0.4, 3.1, 0.7), V(0.5, 3.4, 1.2)], 0.11]]) limbs.limb(points, r, 0.035, 7, 6, 0, 3.0);
  for (const [x, y, z, r] of [[-2.35, 3.6, 0.6, 0.7], [-1.45, 3.75, 0.55, 0.8], [-0.5, 3.7, 0.75, 0.72], [0.5, 3.65, 1.15, 0.72], [1.35, 3.6, 0.7, 0.75], [2.25, 3.6, 0.6, 0.82], [3.2, 3.55, 0.6, 0.76], [-1.35, 4.6, 0, 0.9], [-0.2, 4.7, 0.3, 0.95], [0.95, 4.6, 0.3, 0.95], [2.05, 4.55, 0, 0.9], [0.3, 5.5, -0.1, 0.95], [1.3, 5.4, -0.1, 0.8], [-0.7, 5.4, -0.1, 0.8]]) heaps.push([V(x, y, z), r]);
  return { body, limbs: limbs.done(), leaves: foliage(heaps, { thick: 21, card: 0.36, seed: 37, middle: V(0.4, 4.0, -0.5) }) };
}
/** Bark and leaves, with the wind in them and the haze over them. */
function sway(material, key, flutter) {
  material.onBeforeCompile = (s) => {
    FAR(s); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float beat; uniform float wind;${flutter ? ' attribute vec2 stir;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>
  float high = smoothstep(1.8, 5.0, position.y); transformed.x += wind * high * (0.05 + 0.1 * sin(beat * 0.9 + position.y * 0.4) + 0.05 * sin(beat * 1.7 + position.x * 0.8)); transformed.z += wind * high * 0.05 * sin(beat * 1.2 + position.x * 0.5);${flutter ? '\n  transformed += (0.2 + wind) * 0.045 * vec3(sin(beat * 2.6 + stir.x), cos(beat * 3.1 + stir.x * 1.7), 0.0) * stir.y;' : ''}`);
    if (flutter) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);').replace('#include <alphatest_fragment>', `{ // A leaf card seen from its edge would be a loose green thread in the sky.
    vec3 card = cross(dFdx(vViewPosition), dFdy(vViewPosition)); diffuseColor.a *= smoothstep(0.16, 0.4, abs(dot(normalize(card), normalize(vViewPosition)))); }
#include <alphatest_fragment>`).replace('#include <opaque_fragment>', `
#if NUM_DIR_LIGHTS > 0
  { float to = max(0.0, dot(normalize(vViewPosition), -directionalLights[0].direction)); outgoingLight += diffuseColor.rgb * vec3(1.0, 1.0, 0.3) * directionalLights[0].color * (0.05 + 0.28 * to * to); }
#endif
#include <opaque_fragment>`);
    else s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.215, 0.165, 0.112), 0.5); // no hard flakes behind the sleeper');
  }; material.customProgramCacheKey = () => key; return material;
}
/** Where the ground lies in shade: under the old tree, and at the foot of the hedge. */
export const SHADES = [[TREE.x + 0.5, TREE.z - 0.1, 1.5, 0.35, 1.6]];

export class Green {
  constructor(set) {
    const g = grass(), leafMap = groundMap('mangotree_leaves.webp', 1, THREE.SRGBColorSpace), bark = (key) => { const m = sway(new THREE.MeshLambertMaterial({ map: groundMap('mangotree_bark.jpg', 1, THREE.SRGBColorSpace), normalMap: groundMap('mangotree_bark_normal.jpg', 1), vertexColors: true }), key, false); m.color.setRGB(1.32, 1.06, 0.8); m.normalScale.setScalar(0.5); return m; };
    this.grass = g.sheets; this.tips = g.tips; leafMap.wrapS = leafMap.wrapT = THREE.ClampToEdgeWrapping; const leaf = sway(new THREE.MeshLambertMaterial({ map: leafMap, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.35, alphaToCoverage: true }), 'pagdandi-leaves', true), wood = bark('pagdandi-bark'); leaf.userData.leafFinished = true; leaf.color.setRGB(0.74, 0.72, 0.6);
    const old = oldTree(), tree = this.tree = new THREE.Group(); tree.position.set(TREE.x, land(TREE.x, TREE.z) - 0.02, TREE.z); this.trunk = quiet(new THREE.Mesh(old.body, wood), true, true); this.leaves = quiet(new THREE.Mesh(old.leaves, leaf)); tree.add(this.trunk, quiet(new THREE.Mesh(old.limbs, wood), true, true), this.leaves); for (const o of tree.children) { o.geometry.computeBoundingSphere(); }
    set.add(...this.grass, tree); this.drawn = [tree]; this.leaf = leaf;
  }
  /** How much of the grass is drawn, 0 to 1: a headset draws everything twice. */
  thin(k) { if (this.much === k) return; this.much = k; for (const g of this.grass) { g.userData.all ??= g.count; g.count = Math.round(g.userData.all * k); } }
  remove() { for (const g of this.grass) g.dispose(); }
}
