/**
 * What grows on the hill of "Jack and Jill": grass, wild flowers, fern, the big
 * tree by the well, and the heap of hay at the foot.
 *
 * GRASS. Some thousands of tufts in one draw call. Each is two crossed cards with a
 * photograph of real blades (textures/panghat_grass.webp, made by
 * tools/build/panghat-pictures.js), standing on the ground and lit as the
 * ground there is, dark at the foot, with the sun shining through the tips.
 * It thins out towards the path, stands high round stones, bows in the wind and gives way to feet (`TREAD`).
 *
 * THE TREE is put together as the mango trees of the other lessons are
 * (manghar-trees.js; leaves and bark are photographs from "Mang Tree-01" by ASMA3D,
 * CC-BY): a stout trunk that leans over the well, one long bough before it, heaps
 * of cards of leaves. It throws its real shade.
 */
import { groundMap } from '../scene/ground-material.js';
import { lumps } from './manghar-sky.js';
import { seeded } from './random.js';
import { HAY, HILL, M, PATH, STEPS, TAU, TOP, TREE, U, V, WELL, clamp01, land, lean, mix, quiet, smooth, some, toBrook, toPath, upHill } from './panghat-stuff.js';
import { BOULDERS, bare, drawn } from './panghat-land.js';
import { Young } from './panghat-young.js';

/** Feet in the grass: x, y, z, how hard. The blades lean away from them. */
export const TREAD = { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, -9, 0, 0)) };

/** The four pictures of the grass sheet, [u, v, size]: thick, loose with seed heads, fern; and the small ones: yellow, white, pink flowers. */
const THICK = [0, 0.5, 0.5], LOOSE = [0.5, 0.5, 0.5], FERN = [0, 0, 0.5], BLOOMS = [[0.5, 0.25, 0.25], [0.75, 0.25, 0.25], [0.5, 0, 0.25]];
const lush = lumps(83, 9), fine = lumps(89, 37), dry = lumps(97, 6);

function grass() {
  const random = seeded(404), spots = [], c = new THREE.Color(), GREENS = ['#dfe8c4', '#b9d6a0', '#f4e6b4', '#a6c890', '#e2efc4'].map((h) => new THREE.Color(h));
  /** One tuft: where, how tall, which picture, how bright. */
  const put = (x, z, tall, tile, light, wide = 1) => { const n = lean(x, z), y = drawn(x, z), d = dry(x / 17 + 0.5, z / 17 + 0.5); c.copy(GREENS[Math.floor(random() * 5)]).multiplyScalar(light * (0.82 + 0.34 * random())); if (d > 0.5) c.r *= 1 + 0.4 * (d - 0.5); spots.push({ x, y: y - 0.014 - 0.07 * tall, z, turn: (random() - 0.5) * 1.5, tall, wide, tile, n: [n.x, n.y, n.z], hue: [c.r, c.g, c.b], own: random() }); };
  const free = (x, z) => { const w = Math.hypot(x - WELL.x, z - WELL.z), h = Math.hypot((x - HAY.x) / 0.62, (z - HAY.z) / 0.5); return w > WELL.outer + 0.1 && h > 1 && toBrook(x, z) > 0.43 && !STEPS.some((o) => Math.hypot(x - o.x, z - o.z) < 0.24); };
  // Even but not in rows: a loose grid, its meshes finer where it is seen from near.
  const strew = (x0, x1, z0, z1, gap, size) => { for (let z = z0; z < z1; z += gap * 0.86) for (let x = x0; x < x1; x += gap) {
    const a = x + (random() - 0.5) * gap * 1.5, b = z + (random() - 0.5) * gap * 1.5, k = bare(a, b); if (random() < k * 1.7 || !free(a, b)) continue; if (k > 0.12) { for (let q = 0; q < 2; q += 1) { const u = a + (random() - 0.5) * 0.12, w = b + (random() - 0.5) * 0.12; if (bare(u, w) < 0.62) put(u, w, 0.055 + 0.05 * random(), THICK, 0.86, 1.25); } } const l = lush(a / 13 + 0.5, b / 13 + 0.5), f = fine(a / 13 + 0.5, b / 13 + 0.5), foot = Math.max(1 - smooth((Math.hypot(a - TREE.x, b - TREE.z) - 0.3) / 0.3), 1 - smooth((toBrook(a, b) - 0.4) / 0.25)), top = smooth((upHill(a, b) - 0.75) / 0.25);
    const tall = size * mix(0.66, 1.28, l * 0.6 + f * 0.4) * (1 - 0.42 * smooth(k * 2)) * (1 - 0.24 * top) * (1 + 0.45 * foot) * (0.82 + 0.4 * random()), r = random(); put(a, b, r > 0.965 - 0.05 * foot ? tall * 1.5 : tall, r > 0.965 - 0.05 * foot ? LOOSE : r < 0.045 ? FERN : random() < 0.1 ? LOOSE : THICK, mix(0.72, 1.12, l)); } };
  strew(-3.4, 3.7, -2.5, -0.5, 0.138, 0.235); strew(-3.9, 4.3, -5.3, -2.5, 0.106, 0.19); strew(-2.4, 4.4, -8.2, -5.3, 0.138, 0.19); strew(-7.5, -3.9, -8, 1, 0.3, 0.27); strew(4.3, 9, -9, 1, 0.3, 0.27); strew(3.7, 6, -2.5, 1, 0.24, 0.25); strew(-3.9, 4, -0.5, 1.4, 0.26, 0.25); strew(-6, 6, 1.4, 7, 0.6, 0.32);
  // Flowers grow in company.
  const beds = [[-1.05, -1.5, 0.35, 5, 0], [0.95, -2.75, 0.4, 6, 1], [-2.1, -2.35, 0.3, 4, 2], [2.35, -1.75, 0.4, 5, 0], [-0.55, -3.75, 0.4, 5, 0], [0.75, -4.2, 0.35, 4, 1], [-1.6, -4.2, 0.5, 6, 1], [2.9, -3.7, 0.4, 5, 2], [2.35, -5.05, 0.3, 4, 0], [-0.95, -5.75, 0.35, 4, 0], [2.0, -6.1, 0.22, 3, 1], [-0.45, -6.7, 0.3, 4, 2], [-3.2, -2.3, 0.5, 6, 0], [3.6, -5.4, 0.5, 6, 1], [-1.5, -1.05, 0.25, 3, 1], [1.75, -3.1, 0.25, 3, 0], [0.35, -2.35, 0.22, 3, 2], [-3.4, -4.6, 0.6, 6, 0]];
  for (const [x, z, far, many, kind] of beds) for (let i = 0; i < many; i += 1) { const a = random() * TAU, r = far * Math.sqrt(random()), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r * 0.8; if (bare(px, pz) > 0.35 || !free(px, pz)) continue; put(px, pz, 0.17 + 0.08 * random(), BLOOMS[random() < 0.8 ? kind : Math.floor(random() * 3)], 1.12, 1); }
  // Round stones, the posts of the well and the hay it is never trodden.
  for (const [x, z, r, n, t] of [[WELL.x, WELL.z, WELL.outer + 0.06, 26, 0.17], [TREE.x, TREE.z, 0.42, 16, 0.24], [HAY.x, HAY.z, 0.66, 26, 0.24]]) for (let i = 0; i < n; i += 1) { const a = (i / n) * TAU + 0.3 * random(), q = r * (1 + 0.12 * random()); put(x + Math.cos(a) * q, z + Math.sin(a) * q * (r > 0.6 && r < 0.7 ? 0.84 : 1), t * (0.7 + 0.6 * random()), random() < 0.2 ? LOOSE : THICK, 0.86); }
  for (const [x, z, w] of BOULDERS) for (let i = 0; i < 11; i += 1) { const a = (i / 11) * TAU + 0.4 * random(), q = w * (0.6 + 0.16 * random()); put(x + Math.cos(a) * q, z + Math.sin(a) * q * 0.86, 0.13 + 0.09 * random(), THICK, 0.86, 1.1); }
  for (const o of STEPS) for (const e of [-1, 1]) for (let i = 0; i < 2; i += 1) { const a = e * (o.wide / 2 + 0.04 + 0.06 * random()), b = (random() - 0.5) * o.deep; put(o.x + a * Math.cos(o.turn) + b * Math.sin(o.turn), o.z - a * Math.sin(o.turn) + b * Math.cos(o.turn), 0.12 + 0.08 * random(), THICK, 0.95); }

  // Where they stand and the view comes near, a tuft is two crossed cards; further off one is enough.
  const meadow = (s) => s.z < -0.95 && s.z > -3.15 && s.x > -3.1 && s.x < 1.5, brow = (s) => s.z < -4.5 && s.z > -5.75 && s.x > -0.9 && s.x < 2.1, far = (s) => !meadow(s) && !brow(s), sheets = [spots.filter((s) => !far(s)), spots.filter(far)].map((list, one) => sheet(list, one ? [[0, 0]] : [[0, 0], [1.25, 0.02]], c));
  return { sheets, tips: spots.filter((s) => s.tile === THICK && s.z > -5.5 && s.z < -0.9 && Math.abs(s.x) < 3.4) };
}
/** One net of tufts that all have the same cards. */
function sheet(spots, cards, c) {
  const at = [], uv = [], index = []; for (const [turn, off] of cards) { const cx = Math.cos(turn), sz = Math.sin(turn), b = at.length / 3; for (const [x, y] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { at.push(x * cx, y, x * sz + off); uv.push(x + 0.5, y); } index.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  const n = spots.length, tile = new Float32Array(n * 4), stand = new Float32Array(n * 3); spots.forEach((s, i) => { tile.set([...s.tile, s.own], i * 4); stand.set(s.n, i * 3); }); g.setAttribute('tile', new THREE.InstancedBufferAttribute(tile, 4)); g.setAttribute('stand', new THREE.InstancedBufferAttribute(stand, 3));
  const map = groundMap('panghat_grass.webp', 1, THREE.SRGBColorSpace); map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  const m = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, alphaTest: 0.4, alphaToCoverage: true }); m.userData.leafFinished = true;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { tread: TREAD });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tile; attribute vec3 stand; uniform float beat; uniform float wind; uniform vec4 tread[4]; varying vec2 vTall; varying vec2 vPic; varying float vSteep;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMapUv = tile.xy + vec2(mix(uv.x, 1.0 - uv.x, step(0.5, fract(tile.w * 7.0))), uv.y) * tile.z; vTall = vec2(uv.y, tile.w); vPic = vMapUv; vSteep = smoothstep(0.12, 0.42, stand.z);')
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n  transformedNormal = normalize(normalMatrix * stand);')
      .replace('#include <project_vertex>', `vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0); { vec3 root = instanceMatrix[3].xyz; float h = uv.y * uv.y, high = length(instanceMatrix[1].xyz), gust = 0.5 + 0.5 * sin(root.x * 0.55 - beat * 0.9 + root.z * 0.3);
  mvPosition.x += h * high * wind * (0.16 + 0.62 * gust * gust + 0.22 * sin(beat * 2.3 + root.x * 3.1 + tile.w * 6.0)); mvPosition.z += h * high * wind * 0.2 * sin(beat * 1.7 + root.z * 2.3 + tile.w * 9.0);
  for (int i = 0; i < 4; i += 1) { vec3 o = root - tread[i].xyz; float k = tread[i].w * smoothstep(0.3, 0.05, length(o.xz)) * smoothstep(0.3, 0.05, abs(o.y)); mvPosition.xz += normalize(o.xz + 1e-4) * k * h * high * 0.7; mvPosition.y -= k * uv.y * high * 0.6; } }
  mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`)
      .replace('#include <shadowmap_vertex>', '#include <shadowmap_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vTall; varying vec2 vPic; varying float vSteep; uniform vec3 sunTo; uniform float dew; uniform float beat;')
      // A thin blade far off covers less than a point: its picture is given back what the smaller copies of it lose.
      .replace('#include <alphatest_fragment>', '{ vec2 dx = dFdx(vPic * 1024.0), dy = dFdy(vPic * 1024.0); float lod = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy)))); diffuseColor.a = min(1.0, diffuseColor.a * (1.0 + 0.42 * lod)) * smoothstep(0.0, 0.05 + 0.22 * vSteep + 0.2 * fract(sin(floor(vPic.x * 170.0) * 12.98) * 43758.5) * fract(sin(floor(vPic.x * 41.0) * 7.98) * 23758.5) + 0.05 * abs(vPic.x * 4.0 - 1.0 - 2.0 * floor(vPic.x * 2.0)), vTall.x); }\n#include <alphatest_fragment>')
      .replace('#include <color_fragment>', '#include <color_fragment>\n  float tip = vTall.x; diffuseColor.rgb *= mix(mix(0.24, 0.52, vSteep), 1.15, smoothstep(0.02, 0.62, tip)) * vec3(0.47, 0.59, 0.42);')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);')
      .replace('#include <opaque_fragment>', `{ // The sun shines through the thin tips, most where one looks towards it.
#if NUM_DIR_LIGHTS > 0
    vec3 lit = reflectedLight.directDiffuse / max(vec3(0.02), diffuseColor.rgb); float to = max(0.0, dot(normalize(vViewPosition), -directionalLights[0].direction)); outgoingLight += diffuseColor.rgb * vec3(1.0, 0.95, 0.32) * lit * smoothstep(0.3, 1.0, tip) * (0.2 + 0.9 * to * to);
#endif
  }
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'panghat-grass';
  const mesh = new THREE.InstancedMesh(g, m, n), o = new THREE.Object3D(); spots.forEach((s, i) => { o.position.set(s.x, s.y, s.z); o.rotation.set(0, s.turn, 0); o.scale.set(s.tall * s.wide * 1.02, s.tall, s.tall * 1.02); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, c.setRGB(...s.hue)); });
  mesh.frustumCulled = false; return quiet(mesh, true);
}

/* --------------------------------------------------------------- the tree -- */

class Wood {
  at = []; normal = []; paint = []; uv = []; index = [];
  limb(points, r0, r1, across, steps, flare = 0, dark = 3.6) {
    const line = new THREE.CatmullRomCurve3(points), long = line.getLength(), side = V(0, 0, 0), up = V(0, 0, 0), t = V(0, 0, 0), p = V(0, 0, 0), q = V(0, 0, 0), n = V(0, 0, 0), first = this.at.length / 3, round = Math.max(1, Math.round(r0 * 5));
    for (let i = 0; i <= steps; i += 1) { const k = i / steps; line.getPoint(k, p); line.getTangent(k, t); side.set(0.31, 0.1, 0.94).cross(t).normalize(); up.crossVectors(t, side); for (let j = 0; j <= across; j += 1) { const a = (j / across) * TAU, r = mix(r0, r1, k ** 0.8) * (1 + 0.1 * Math.sin(a * 3 + i * 0.9) + 0.05 * Math.sin(a * 5 - i * 1.7)) + flare * (1 - k) ** 6 * (0.7 + 0.5 * Math.cos(a * 4 + 0.6)); n.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); q.copy(p).addScaledVector(n, r); const tone = mix(1.05, 0.5, smooth((q.y - dark) / 1.4)); this.at.push(q.x, q.y, q.z); this.normal.push(n.x, n.y, n.z); this.paint.push(tone, tone, tone); this.uv.push((j / across) * round, (k * long) / 1.3); } }
    for (let i = 0; i < steps; i += 1) for (let j = 0; j < across; j += 1) { const a = first + i * (across + 1) + j, b = a + across + 1; this.index.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  done() { const g = new THREE.BufferGeometry(); for (const [name, list, n] of [['position', this.at, 3], ['normal', this.normal, 3], ['color', this.paint, 3], ['uv', this.uv, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n)); g.setIndex(this.index); return g; }
}
const SHADY = new THREE.Color(0.24, 0.36, 0.24), SUNNY = new THREE.Color(0.86, 1.02, 0.5), YOUNG = new THREE.Color(1.12, 1.02, 0.42), SUN = V(-0.62, 0.68, 0.4).normalize(), ENDS = [[0, 0.5], [0.5, 0.5], [0, 0]];
/** The leaves of some heaps [centre, radius]: photographed branch ends that look this way, dark below and within. */
function foliage(heaps, { thick, card, seed, middle }) {
  const at = [], normal = [], paint = [], uv = [], stir = [], index = [], random = seeded(seed), out = V(0, 0, 0), whole = V(0, 0, 0), p = V(0, 0, 0), q = V(0, 0, 0), one = V(0, 0, 0), two = V(0, 0, 0), face = V(0, 0, 0), c = new THREE.Color();
  const tint = (centre, r, bright, own, young) => { out.copy(q).sub(centre).divideScalar(r); out.y /= 0.82; const deep = clamp01((out.length() - 0.35) / 0.75); out.normalize(); whole.copy(q).sub(middle).normalize().multiplyScalar(0.5).addScaledVector(out, 0.65).normalize(); c.copy(SHADY).lerp(SUNNY, clamp01(0.16 + 0.86 * whole.dot(SUN) + own)); if (young) c.lerp(YOUNG, 0.5); c.multiplyScalar(bright * (0.4 + 0.7 * clamp01((out.y + 0.75) / 1.35)) * (0.48 + 0.58 * deep)); };
  for (const [centre, r] of heaps) for (const [many, near, far, bright, big] of [[Math.round(thick * r * r * 0.45 + 3), 0.25, 0.55, 0.34, 1.2], [Math.round(thick * r * r + 5), 0.66, 1.16, 1, 1]]) for (let i = 0; i < many; i += 1) {
    const v = 1 - (2 * (i + 0.5)) / many, a = i * 2.399963 + random() * 0.8, s = Math.sqrt(1 - v * v); out.set(Math.cos(a) * s, v, Math.sin(a) * s); if (out.z < -0.35) continue;
    p.copy(out).multiplyScalar(r * mix(near, far, random())); p.y *= 0.82; p.add(centre); face.copy(out).multiplyScalar(0.75).add(two.set(random() - 0.5, random() - 0.4, 0.7 + 0.5 * random())).normalize();
    const tilt = 1.5 * (random() - 0.5); one.set(Math.cos(tilt), Math.sin(tilt), 0.4 * (random() - 0.5)).addScaledVector(face, -one.dot(face)).normalize(); two.crossVectors(face, one).normalize();
    const half = card * big * (0.8 + 0.42 * random()), [u0, v0] = ENDS[Math.floor(random() * 3)], flip = random() < 0.5, own = 0.22 * (random() - 0.5), young = random() < 0.1, b = at.length / 3, phase = random() * TAU;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { q.copy(p).addScaledVector(one, x * half).addScaledVector(two, y * half); tint(centre, r, bright, own, young); at.push(q.x, q.y, q.z); normal.push(whole.x, whole.y, whole.z); paint.push(c.r, c.g, c.b); uv.push(u0 + 0.25 * (flip ? 1 - x : 1 + x), v0 + 0.25 * (1 + y)); stir.push(phase, (y + 1.3) / 2); }
    index.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(); for (const [name, list, n] of [['position', at, 3], ['normal', normal, 3], ['color', paint, 3], ['uv', uv, 2], ['stir', stir, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n)); g.setIndex(index); return g;
}
/** The tree by the well, its foot at 0. */
function tree() {
  const s = new Wood(), heaps = [], fork = V(-0.14, 1.75, 0.06);
  s.limb([V(0.1, -0.3, 0), V(-0.02, 0.45, 0.02), V(0.05, 1.05, 0.03), fork, V(0.05, 2.7, 0), V(0.25, 3.9, -0.1)], 0.25, 0.07, 11, 11, 0.24, 3.0);
  // The long bough that goes out over the well.
  s.limb([V(-0.1, 1.6, 0.05), V(-0.6, 2.2, 0.3), V(-1.2, 2.55, 0.55), V(-1.8, 2.72, 0.72), V(-2.3, 2.66, 0.8)], 0.125, 0.035, 7, 8, 0, 3.0);
  for (const [x, y, z, r] of [[-2.35, 2.95, 0.75, 0.52], [-1.55, 3.12, 0.55, 0.62], [-0.8, 3.0, 0.5, 0.6], [0.35, 2.85, 0.75, 0.68], [1.15, 2.75, 0.45, 0.74], [1.8, 3.1, 0.1, 0.66]]) { const end = V(x, y - 0.2, z); if (x > -1) s.limb([fork.clone().add(V(0.05, 0.15, 0)), fork.clone().lerp(end, 0.5).add(V(0, 0.1, 0)), end], 0.09, 0.028, 6, 4, 0, 3.0); heaps.push([V(x, y, z), r]); }
  for (const [x, y, z, r] of [[-1.35, 3.85, 0.1, 0.72], [-0.45, 3.95, 0.35, 0.82], [0.55, 3.8, 0.35, 0.85], [1.4, 3.85, 0.05, 0.75], [-0.75, 4.75, -0.1, 0.74], [0.2, 4.9, -0.1, 0.84], [1.0, 4.65, -0.1, 0.7]]) heaps.push([V(x, y, z), r]);
  // Sprays that hang from the bough.
  for (const [x, y, z] of [[-2.55, 2.5, 0.95], [-1.95, 2.42, 0.95], [-1.25, 2.4, 0.8]]) heaps.push([V(x, y, z), 0.24]);
  return { solid: s.done(), leaves: foliage(heaps, { thick: 30, card: 0.31, seed: 37, middle: V(0.1, 3.4, -0.5) }) };
}
function sway(material, key, flutter) {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float beat; uniform float wind;${flutter ? ' attribute vec2 stir; varying float vEdge;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>
  float high = smoothstep(1.8, 5.0, position.y); transformed.x += wind * high * (0.07 + 0.12 * sin(beat * 0.9 + position.y * 0.4) + 0.05 * sin(beat * 1.7 + position.x * 0.8)); transformed.z += wind * high * 0.06 * sin(beat * 1.2 + position.x * 0.5);${flutter ? '\n  transformed += (0.2 + wind) * 0.045 * vec3(sin(beat * 2.6 + stir.x), cos(beat * 3.1 + stir.x * 1.7), 0.0) * stir.y; vEdge = stir.y;' : ''}`);
    if (flutter) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);').replace('#include <opaque_fragment>', `
#if NUM_DIR_LIGHTS > 0
  { float to = max(0.0, dot(normalize(vViewPosition), -directionalLights[0].direction)); outgoingLight += diffuseColor.rgb * vec3(1.0, 1.0, 0.3) * directionalLights[0].color * (0.05 + 0.28 * to * to); }
#endif
#include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => key; return material;
}

/* ---------------------------------------------------------------- the hay -- */

/** A heap of straw: a soft round body and loose straw all over it. */
function hay() {
  const g = new THREE.BufferGeometry(), at = [], uv = [], paint = [], normal = [], index = [], random = seeded(15), W = 0.68, D = 0.54, H = 0.5, lump = lumps(9, 6), c = new THREE.Color(), high = (r, a) => H * (1 - r ** 2.1) * (0.86 + 0.28 * lump(a / TAU, r)), y0 = land(HAY.x, HAY.z) - 0.03;
  const spot = (r, a, out = 0) => { const k = r * (0.94 + 0.12 * lump(a / TAU + 0.5, 0.3)); return V(HAY.x + Math.cos(a) * W * k * (1 + out), y0 + high(r, a) + out * 0.5, HAY.z + Math.sin(a) * D * k * (1 + out)); }, face = (r, a) => V(Math.cos(a) * r * 1.2, 1.15 - r * 0.6, Math.sin(a) * r * 1.4).normalize();
  for (let j = 0; j <= 7; j += 1) for (let i = 0; i <= 20; i += 1) { const r = j / 7, a = (i / 20) * TAU, p = spot(r, a), n = face(r, a); at.push(p.x, p.y, p.z); normal.push(n.x, n.y, n.z); uv.push(0.5 + 0.17 * r * Math.cos(a), 0.5 + 0.17 * r * Math.sin(a)); const k = mix(0.7, 0.42, r); paint.push(k, k, k); }
  for (let j = 0; j < 7; j += 1) for (let i = 0; i < 20; i += 1) { const a = j * 21 + i, b = a + 21; index.push(a, a + 1, b, b, a + 1, b + 1); }
  for (let i = 0; i < 150; i += 1) { const r = Math.sqrt((i + 0.5) / 150) * 1.03, a = i * 2.39996 + random() * 0.6, p = spot(Math.min(1, r), a, 0.03 + 0.05 * random()), n = face(Math.min(1, r), a).add(V((random() - 0.5) * 0.9, random() * 0.3, (random() - 0.3) * 0.9)).normalize(), t = V(random() - 0.5, random() - 0.5, random() - 0.5).cross(n).normalize(), s = V(0, 0, 0).crossVectors(n, t), h = 0.15 + 0.09 * random(), b = at.length / 3, k = (0.72 + 0.45 * random()) * mix(1.05, 0.7, r ** 2); if (r > 0.94) p.y = Math.max(p.y, y0 + 0.05); for (const [q, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { at.push(p.x + (t.x * q + s.x * w) * h, p.y + (t.y * q + s.y * w) * h, p.z + (t.z * q + s.z * w) * h); const m = face(Math.min(1, r), a); normal.push(m.x, m.y, m.z); uv.push((1 + q) / 2, (1 + w) / 2); c.setRGB(k, k * 0.98, k * 0.94); paint.push(c.r, c.g, c.b); } index.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  for (const [k, l, n] of [['position', at, 3], ['normal', normal, 3], ['uv', uv, 2], ['color', paint, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, n)); g.setIndex(index);
  const map = groundMap('panghat_straw.webp', 1, THREE.SRGBColorSpace), m = new THREE.MeshLambertMaterial({ map, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.42, alphaToCoverage: true }); m.userData.leafFinished = true;
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);'); }; m.customProgramCacheKey = () => 'panghat-straw'; const mesh = quiet(new THREE.Mesh(g, m), true, true); mesh.frustumCulled = false; return mesh;
}

export class Green {
  constructor(set) {
    const g = grass(); this.grass = g.sheets; this.tips = g.tips; const { solid, leaves } = tree();
    const map = groundMap('mangotree_leaves.webp', 1, THREE.SRGBColorSpace); map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
    this.wood = quiet(new THREE.Mesh(solid, sway(new THREE.MeshLambertMaterial({ map: groundMap('mangotree_bark.jpg', 1, THREE.SRGBColorSpace), normalMap: groundMap('mangotree_bark_normal.jpg', 1), vertexColors: true }), 'panghat-bark', false)), true, true); this.wood.material.color.setRGB(1.75, 1.5, 1.22); this.wood.material.normalScale.setScalar(0.7);
    const leaf = sway(new THREE.MeshLambertMaterial({ map, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.35, alphaToCoverage: true }), 'panghat-leaves', true); leaf.userData.leafFinished = true; leaf.color.setRGB(0.74, 0.7, 0.62); this.leaves = quiet(new THREE.Mesh(leaves, leaf), false, true); this.tree = new THREE.Group(); this.tree.add(this.wood, this.leaves); this.tree.scale.setScalar(0.88); this.tree.position.set(TREE.x, land(TREE.x, TREE.z), TREE.z); for (const o of this.tree.children) o.frustumCulled = false;
    this.young = new Young(set, { Wood, foliage, stuff: { wood: this.wood.material, leaf } }); this.hay = hay(); set.add(...this.grass, this.tree, this.hay); this.drawn = [this.wood, this.leaves];
  }
  remove() { for (const g of this.grass) g.dispose(); }
}
