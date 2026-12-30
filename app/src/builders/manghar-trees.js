/**
 * The mango trees behind the walls of the girl's home (Feelings): a stout
 * trunk that forks, boughs, and a round crown of heaps of leaves, with bunches
 * of fruit under it. And smaller, hazier trees far behind the house.
 *
 * Leaves, fruit and bark are photographs of a real mango tree, put together by
 * tools/build/mango-tree-pictures.js from the ones in the model "Mang Tree-01"
 * by ASMA3D (CC-BY). One card is the thick end of a branch with some three
 * hundred leaves, each about as long as a hand.
 *
 * They are seen from the veranda only, so the leaves lie on the side of each
 * heap that looks this way. Two things to draw for each kind of tree: wood and
 * leaves. The wind moves the crown a little and each card a very little more.
 */
import { groundMap } from '../scene/ground-material.js';
import { seeded } from './random.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };

/** Where they stand in the set, how big, turned how: beyond the walls, clear of the board and the lamp. */
const LEFT = [-11.2, -13.4, 1.0, 0.68], RIGHT = [11.8, -13.2, 1.06, -0.72];
const FAR = [[-19.5, -24, 1.05, 0.5], [-15.2, -25, 0.86, 1.4], [-11.4, -27, 0.94, 2.6], [-20.2, -19, 0.9, 2.1], [-23.8, -17.4, 0.96, 0.9], [11.2, -26, 0.9, 0.9], [15.4, -25, 0.98, 1.2], [20.5, -22, 1.05, 2.9], [22.6, -17.6, 0.9, 1.9], [27, -17, 1.2, 0.4], [-26, -15.5, 1.15, 1.7]];

/** Trunk and boughs, for the photo of bark: round the limb and along it, in metres. */
class Wood {
  at = []; normal = []; paint = []; uv = []; index = [];

  /** A trunk or a bough through some points, thinning from r0 to r1; the higher into the crown, the darker. */
  limb(points, r0, r1, across, steps, flare = 0) {
    const line = new THREE.CatmullRomCurve3(points), long = line.getLength(), side = new THREE.Vector3(), up = new THREE.Vector3(), t = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3(), n = new THREE.Vector3(), first = this.at.length / 3, round = Math.max(1, Math.round(r0 * 5));
    for (let i = 0; i <= steps; i += 1) {
      const k = i / steps; line.getPoint(k, p); line.getTangent(k, t); side.set(0.31, 0.1, 0.94).cross(t).normalize(); up.crossVectors(t, side);
      for (let j = 0; j <= across; j += 1) {
        const a = (j / across) * TAU, r = mix(r0, r1, k ** 0.8) * (1 + 0.1 * Math.sin(a * 3 + i * 0.9) + 0.05 * Math.sin(a * 5 - i * 1.7)) + flare * (1 - k) ** 6 * (0.7 + 0.5 * Math.cos(a * 4 + 0.6));
        n.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); q.copy(p).addScaledVector(n, r);
        const tone = mix(1, 0.34, smooth((q.y - 3.1) / 1.5)); this.at.push(q.x, q.y, q.z); this.normal.push(n.x, n.y, n.z); this.paint.push(tone, tone, tone); this.uv.push((j / across) * round, (k * long) / 1.3);
      }
    }
    for (let i = 0; i < steps; i += 1) for (let j = 0; j < across; j += 1) { const a = first + i * (across + 1) + j, b = a + across + 1; this.index.push(a, a + 1, b, b, a + 1, b + 1); }
  }

  done() {
    const g = new THREE.BufferGeometry(); for (const [name, list, n] of [['position', this.at, 3], ['normal', this.normal, 3], ['color', this.paint, 3], ['uv', this.uv, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n)); g.setIndex(this.index);
    return g;
  }
}

/** What the photo of the leaves is multiplied by: in the shade of the crown, in the sun, and where the leaves are young. */
const SHADY = new THREE.Color(0.32, 0.4, 0.35), SUNNY = new THREE.Color(0.9, 0.84, 0.47), YOUNG = new THREE.Color(1.0, 0.78, 0.36);
/** From where the light comes: low, over the child's left shoulder (tools/build/feelings.js, `sun`). */
const SUN = new THREE.Vector3(-4.8, 2.9, 4.8).normalize();
/** The four pictures of mangotree_leaves.webp: three branch ends, and four bunches of fruit. */
const ENDS = [[0, 0.5], [0.5, 0.5], [0, 0]], BUNCHES = [[0.5, 0.25], [0.75, 0.25], [0.5, 0], [0.75, 0]];

/**
 * The leaves of some heaps [centre, radius]: photographed branch ends all over
 * the side that is seen, dark below and within, bright towards the sun; under
 * them a second, dark coat, so that the crown is deep and not a shell.
 */
function foliage(heaps, { thick, card, seed, middle, turn = 0, fruit = [] }) {
  const sun = SUN.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -turn), at = [], normal = [], paint = [], uv = [], stir = [], index = [], random = seeded(seed), out = new THREE.Vector3(), whole = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3(), one = new THREE.Vector3(), two = new THREE.Vector3(), face = new THREE.Vector3(), c = new THREE.Color();
  /** The shade of a spot of the crown: it runs on from card to card, so that no card is seen as a card. */
  const tint = (centre, r, bright, own, young) => {
    out.copy(q).sub(centre).divideScalar(r); out.y /= 0.82; const deep = clamp01((out.length() - 0.35) / 0.75); out.normalize();
    whole.copy(q).sub(middle).normalize().multiplyScalar(0.55).addScaledVector(out, 0.6).normalize();
    c.copy(SHADY).lerp(SUNNY, clamp01(0.2 + 0.78 * whole.dot(sun) + own)); if (young) c.lerp(YOUNG, 0.5);
    c.multiplyScalar(bright * (0.4 + 0.66 * clamp01((out.y + 0.8) / 1.35)) * (0.5 + 0.55 * deep));
  };
  const put = (half, tall, [u0, v0], size, flip, shade) => {
    const b = at.length / 3, phase = random() * TAU;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { q.copy(p).addScaledVector(one, x * half).addScaledVector(two, y * tall); if (shade) tint(...shade); at.push(q.x, q.y, q.z); normal.push(whole.x, whole.y, whole.z); paint.push(c.r, c.g, c.b); uv.push(u0 + size * (flip ? 1 - x : 1 + x) / 2, v0 + size * (1 + y) / 2); stir.push(phase, (y + 1.3) / 2); }
    index.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  for (const [centre, r] of heaps) for (const [many, near, far, bright, big] of [[Math.round(thick * r * r * 0.45 + 3), 0.25, 0.55, 0.3, 1.2], [Math.round(thick * r * r + 5), 0.66, 1.16, 1, 1]]) for (let i = 0; i < many; i += 1) {
    const v = 1 - (2 * (i + 0.5)) / many, a = i * 2.399963 + random() * 0.8, s = Math.sqrt(1 - v * v);
    out.set(Math.cos(a) * s, v, Math.sin(a) * s); if (out.z < -0.35) continue;
    p.copy(out).multiplyScalar(r * mix(near, far, random())); p.y *= 0.82; p.add(centre);
    // A card looks outward and a little to the child, and is turned any way in its own plane.
    face.copy(out).multiplyScalar(0.75).add(two.set(random() - 0.5, random() - 0.4, 0.7 + 0.5 * random())).normalize();
    const lean = 1.5 * (random() - 0.5); one.set(Math.cos(lean), Math.sin(lean), 0.4 * (random() - 0.5)).addScaledVector(face, -one.dot(face)).normalize(); two.crossVectors(face, one).normalize();
    const half = card * big * (0.8 + 0.42 * random()); put(half, half, ENDS[Math.floor(random() * 3)], 0.5, random() < 0.5, [centre, r, bright, 0.16 * (random() - 0.5), random() < 0.05]);
  }
  for (const [x, y, z, tall, which] of fruit) { p.set(x, y, z); one.set(1, 0, 0); two.set(0, 1, 0); whole.set(-0.2, 0.3, 0.9).normalize(); c.setRGB(0.5, 0.42, 0.3); put(tall / 2, tall / 2, BUNCHES[which], 0.25, x > 0); }
  const g = new THREE.BufferGeometry(); for (const [name, list, n] of [['position', at, 3], ['normal', normal, 3], ['color', paint, 3], ['uv', uv, 2], ['stir', stir, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n)); g.setIndex(index);
  return g;
}

/** A mango tree, about 7.6 m tall, its foot at the origin, looking along +z; `turned` is how it will be turned, so that its bright side is the sun's. */
function mango(seed, turned, bears = true) {
  const random = seeded(seed), s = new Wood(), V = (x, y, z) => new THREE.Vector3(x, y, z), heaps = [], fork = V(0.02, 2.5, 0);
  s.limb([V(0, -0.2, 0), V(0.12, 0.9, 0.02), V(-0.1, 1.8, 0.05), fork, V(0.14, 3.6, 0), V(-0.05, 5.4, -0.1)], 0.36, 0.09, 10, 10, 0.2);
  // Low boughs that carry the skirt of the crown, then a ring above it, then the top.
  for (const [turn, out, up, r] of [[-1.62, 2.6, 4.35, 1.0], [-1.05, 2.3, 3.9, 0.82], [-0.55, 1.9, 4.45, 0.95], [0.05, 1.7, 4.2, 0.85], [0.6, 2.2, 4.4, 0.95], [1.12, 2.45, 3.95, 0.8], [1.6, 2.55, 4.55, 1.05], [2.7, 1.7, 4.8, 1.0]]) {
    const o = out * (0.9 + 0.2 * random()), y = up + 0.4 * (random() - 0.5), end = V(Math.sin(turn) * o, y, Math.cos(turn) * o * 0.8), from = fork.clone().add(V(0, 0.8 * random() - 0.3, 0)), mid = from.clone().lerp(end, 0.5).add(V(0.2 * (random() - 0.5), -0.02 + 0.3 * random(), 0));
    s.limb([from, mid, end], 0.15, 0.04, 6, 5); heaps.push([end.clone().add(V(0, 0.3, 0)), r]);
  }
  for (const [turn, out, up, r] of [[-1.3, 1.95, 5.45, 0.95], [-0.5, 1.4, 5.55, 1.0], [0.4, 1.35, 5.4, 0.95], [1.3, 1.85, 5.6, 1.0]]) { const o = out * (0.9 + 0.2 * random()); heaps.push([V(Math.sin(turn) * o, up + 0.35 * (random() - 0.5), Math.cos(turn) * o * 0.8), r]); }
  heaps.push([V(-0.9, 6.45, 0), 0.85], [V(0.15, 6.8, 0), 0.9], [V(0.95, 6.35, 0.05), 0.85]);
  // Fruit in bunches under the skirt.
  const fruit = Array.from({ length: 7 }, (_, i) => { const [centre, r] = heaps[i % 7], a = 1.5 * (random() - 0.5); return [centre.x + Math.sin(a) * r * 0.8, centre.y - r * (0.35 + 0.35 * random()), centre.z + Math.cos(a) * r * 0.95, 0.32 + 0.08 * random(), [0, 3, 0, 1, 2, 0, 3][i]]; });
  return { solid: s.done(), leaves: foliage(heaps, { thick: 24, card: 0.43, seed: seed + 5, middle: V(0, 4.9, -0.4), turn: turned, fruit: bears ? fruit : [] }) };
}

/** A tree far off: a short trunk and a loose round crown. */
function distant() {
  const s = new Wood(), V = (x, y, z) => new THREE.Vector3(x, y, z), heaps = [[V(-1.5, 3.7, 0.2), 1.2], [V(1.4, 3.6, 0.3), 1.25], [V(0, 3.9, 0.7), 1.3], [V(-0.8, 5.1, 0), 1.25], [V(0.8, 5.2, 0), 1.15], [V(0.1, 6.0, 0), 0.8]];
  s.limb([V(0, -0.2, 0), V(0.1, 1.6, 0), V(0, 3.6, 0)], 0.3, 0.16, 5, 3, 0.1);
  return { solid: s.done(), leaves: foliage(heaps, { thick: 13, card: 0.72, seed: 91, middle: V(0, 4.0, -0.4) }) };
}

/** The photo of the leaves: its four pictures must not run over their edges into one another. */
const leafPhoto = () => { const map = groundMap('mangotree_leaves.webp', 1, THREE.SRGBColorSpace); map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping; return map; };

/** All the trees, and what moves them: `beat` the clock, `wind` how hard it blows. Another place may give its own spots: `near` two big ones, `far` the distant ones, each [x, z, size, turn]; `fruit: false` leaves the mangoes away. */
export function grove({ near = [LEFT, RIGHT], far = FAR, fruit = true } = {}) {
  const root = new THREE.Group(), u = { beat: { value: 0 }, wind: { value: 0.25 } };
  const sway = (material, key, flutter) => {
    material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float beat; uniform float wind;${flutter ? ' attribute vec2 stir;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>
  float high = smoothstep(2.4, 7.0, position.y);
  transformed.x += wind * high * (0.11 * sin(beat * 0.9 + position.y * 0.35) + 0.05 * sin(beat * 1.7 + position.x * 0.8));
  transformed.z += wind * high * 0.06 * sin(beat * 1.2 + position.x * 0.5);${flutter ? '\n  transformed += wind * 0.05 * vec3(sin(beat * 2.6 + stir.x), cos(beat * 3.1 + stir.x * 1.7), 0.0) * stir.y;' : ''}`);
      // Both faces of a leaf are lit as its heap is.
      if (flutter) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);');
    };
    material.customProgramCacheKey = () => key; return material;
  };
  const bark = sway(new THREE.MeshLambertMaterial({ map: groundMap('mangotree_bark.jpg', 1, THREE.SRGBColorSpace), normalMap: groundMap('mangotree_bark_normal.jpg', 1), color: '#f0dac4', vertexColors: true }), 'manghar-tree-solid', false), leaf = sway(new THREE.MeshLambertMaterial({ map: leafPhoto(), vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.35, alphaToCoverage: true }), 'manghar-tree-leaves', true);
  // Neither shines: the light from behind would bleach whole cards of leaves and draw a thin white line along every bough.
  // foliage.js finishes every cut-out leaf in its own way: these leaves are finished already.
  leaf.userData.leafFinished = true;
  const spot = new THREE.Object3D(), plant = ({ solid, leaves }, places) => {
    for (const [geometry, material] of [[solid, bark], [leaves, leaf]]) {
      const m = new THREE.InstancedMesh(geometry, material, places.length);
      places.forEach(([x, z, size, turn], i) => { spot.position.set(x, 0.1, z); spot.rotation.set(0, turn, 0); spot.scale.setScalar(size); spot.updateMatrix(); m.setMatrixAt(i, spot.matrix); });
      m.frustumCulled = false; m.userData.castShadow = false; m.userData.receiveShadow = false; root.add(m);
    }
  };
  plant(mango(17, near[0][3], fruit), [near[0]]); plant(mango(58, near[1][3], fruit), [near[1]]); plant(distant(), far.map(([x, z, size, turn]) => [x, z, size, Math.atan2(-x, -z) + 0.25 * Math.sin(turn * 3)]));
  return { root, u };
}
