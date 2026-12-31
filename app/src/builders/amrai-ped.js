/**
 * The two old mango trees over the feast of "Bandar Mama": stout trunks in real bark, the great bough from which he
 * hangs, and leaves. Near by every leaf is a leaf: long, folded along its middle, hanging in rosettes from the ends of
 * the twigs, and the low sun shines through it. Farther up whole branch ends are photographs. A few ripe mangoes.
 *
 * Bark and branch ends: textures/mangotree_* ("Mang Tree-01" by ASMA3D, CC-BY).
 */
import { groundMap } from '../scene/ground-material.js';
import { clamp01, G, mix, RANGOLI, smooth, some, SUN, TAU } from './amrai-jagah.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), quiet = (m, casts = false, takes = false) => { m.userData = { castShadow: casts, receiveShadow: takes }; m.frustumCulled = false; return m; };
/** The bough over the clearing, from the trunk outwards; and where on it he hangs (`at`: 0 to 1 along it). */
export const BOUGH = [V(-2.42, G + 1.35, -2.80), V(-2.14, 2.36, -2.46), V(-1.58, 2.60, -1.88), V(-0.80, 2.565, -1.55), V(0.06, 2.72, -1.62), V(0.86, 3.0, -1.95), V(1.6, 3.62, -2.5)];
const bend = new THREE.CatmullRomCurve3(BOUGH), LEAN = 0.09;
/** How far the bough gives way under him, `k` 0 to 1 along it, when `heavy` (0 to 1) hangs on it. */
/** How far along the bough it is over `x`. */
export const boughOver = (x) => { let best = 0, near = 9; for (let i = 20; i <= 90; i += 1) { const d = Math.abs(bend.getPoint(i / 100).x - x); if (d < near) { near = d; best = i / 100; } } return best; };
export const boughAt = (k, heavy = 0, out = new THREE.Vector3()) => { bend.getPoint(clamp01(k), out); out.y -= LEAN * heavy * smooth((k - 0.1) / 0.6); return out; };

/** Twigs that carry fruit: from the wood they grow out of to the knot from which the mangoes hang on their stalks; and how many hang there. */
/** Two trees far off: [x, z, half as thick as the trunk, which way they lean]. */
const FAR = [[-5.9, -8.6, 0.30, 1], [7.7, -8.2, 0.32, -1]];
const TWIGS = [[V(-1.22, 2.585, -1.69), V(-1.19, 2.40, -1.60), 3], [V(1.95, 3.32, -2.85), V(1.98, 2.92, -2.62), 3], [V(2.55, G + 2.45, -3.5), V(2.62, 2.66, -3.24), 2]];

/** Bark round a limb: with ridges, and roots where it goes into the ground. */
class Wood {
  at = []; normal = []; uv = []; paint = []; index = []; seams = [];
  limb(points, r0, r1, across, steps, { flare = 0, rough = 0.09, dark = 1, bough = 0, mist = 0 } = {}) {
    const line = points.getPoint ? points : new THREE.CatmullRomCurve3(points), long = line.getLength(), side = V(), up = V(), t = V(), p = V(), n = V(), first = this.at.length / 3, round = Math.max(1, Math.round(r0 * 4.2)), last = V(-0.2, 0.1, -0.97); this.seams.push([first, across, steps]);
    for (let i = 0; i <= steps; i += 1) {
      const k = i / steps; line.getPoint(k, p); line.getTangent(k, t); side.copy(last).addScaledVector(t, -last.dot(t)).normalize(); last.copy(side); up.crossVectors(t, side);
      for (let j = 0; j <= across; j += 1) { const a = (j / across) * TAU, r = mix(r0, r1, k ** 0.8) * (1 + rough * Math.sin(a * 3 + i * 0.7) + 0.6 * rough * Math.sin(a * 5 - i * 1.3) + 0.4 * rough * Math.sin(a * 9 + i * 0.4)) + flare * (1 - k) ** 7 * (0.65 + 0.55 * Math.cos(a * 5 + 0.6)); n.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); this.at.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); this.normal.push(n.x, n.y, n.z); this.uv.push((j / across) * round, (k * long) / 1.15); this.paint.push(dark * (0.7 + 0.3 * smooth(k * 5)), bough ? k : 0, mist); }
    }
    for (let i = 0; i < steps; i += 1) for (let j = 0; j < across; j += 1) { const a = first + i * (across + 1) + j, b = a + across + 1; this.index.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  done() { const g = new THREE.BufferGeometry(); for (const [name, list, n] of [['position', this.at, 3], ['normal', this.normal, 3], ['uv', this.uv, 2], ['shade', this.paint, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n)); g.setIndex(this.index); g.computeVertexNormals();
    // Where the bark closes round, both edges are one place.
    const n = g.getAttribute('normal'), v = V(); for (const [first, across, steps] of this.seams) for (let i = 0; i <= steps; i += 1) { const a = first + i * (across + 1), b = a + across; v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } return g; }
}

/** One leaf, its stalk at the origin, hanging along +y: a long folded blade that bends over. */
export function leafShape(R = 3) {
  const at = [], uv = [], index = []; for (let i = 0; i <= R; i += 1) { const k = i / R, w = 0.105 * Math.sin(Math.PI * Math.min(1, 0.04 + 0.96 * k ** 0.85)) ** 0.8 * (i === R ? 0 : 1), z = -0.32 * k * k; for (const s of [-1, 0, 1]) { at.push(s * w, k * (1 - 0.1 * k), z + Math.abs(s) * w * 0.42); uv.push(s * 0.5 + 0.5, k); } }
  for (let i = 0; i < R; i += 1) for (let j = 0; j < 2; j += 1) { const a = i * 3 + j, b = a + 3; if (i) index.push(a, a + 1, b); if (i < R - 1) index.push(b, a + 1, b + 1); else index.push(a, a + 1, b + 1); if (!i) index.push(a, a + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return g;
}

/** Leaves and boughs move with the same wind, and with him when he hangs there. */
const WIND = `uniform float beat; uniform float wind; uniform float heavy;
float giveWay(float k) { return ${LEAN.toFixed(3)} * heavy * smoothstep(0.1, 0.7, k); }`;

export class Trees {
  constructor(root) {
    const u = this.u = { beat: { value: 0 }, wind: { value: 0.3 }, heavy: { value: 0 }, glow: { value: 0 }, dusk: { value: 0 }, sun: { value: SUN } }, wood = new Wood();
    // The left tree, whose bough it is; and the right one, a little farther off.
    wood.limb([V(-2.52, G - 0.12, -3.0), V(-2.40, G + 0.7, -2.91), V(-2.46, G + 1.5, -2.85), V(-2.72, G + 2.6, -2.95), V(-2.8, G + 4.2, -3.15)], 0.33, 0.2, 13, 11, { flare: 0.2 });
    wood.limb(bend, 0.165, 0.042, 9, 20, { rough: 0.07, bough: 1 }); wood.limb([V(-1.58, 2.6, -1.88), V(-1.3, 2.95, -1.92), V(-0.8, 3.5, -2.2)], 0.075, 0.03, 6, 5);
    wood.limb([V(3.02, G - 0.12, -4.1), V(2.92, G + 0.9, -4.05), V(2.98, G + 1.9, -4.0), V(2.75, G + 2.9, -3.9), V(2.9, G + 4.4, -4.2)], 0.31, 0.17, 11, 9, { flare: 0.2, dark: 0.9 });
    wood.limb([V(-2.72, G + 2.7, -2.98), V(-1.5, 4.35, -2.7), V(0.2, 4.85, -2.6), V(1.9, 5.1, -2.7)], 0.13, 0.05, 6, 6); wood.limb([V(2.96, G + 1.75, -4.0), V(2.55, G + 2.45, -3.5), V(1.95, 3.32, -2.85), V(1.5, 3.42, -2.45)], 0.14, 0.035, 7, 8, { dark: 0.9 }); for (const [from, node] of TWIGS) wood.limb([from, from.clone().lerp(node, 0.5).add(V(0.03, 0.03, 0.02)), node], 0.016, 0.008, 5, 3, { rough: 0.02 });
    // Two more, far off in the haze: they give the orchard its depth.
    for (const [x, z, r, s] of FAR) { wood.limb([V(x, G - 0.1, z), V(x + 0.10 * s, G + 1.1, z), V(x - 0.05 * s, G + 2.3, z), V(x + 0.25 * s, G + 4.4, z)], r, r * 0.55, 8, 5, { flare: 0.22, mist: 0.60 }); wood.limb([V(x + 0.02, G + 1.7, z), V(x + 0.9 * s, G + 2.7, z + 0.2), V(x + 1.7 * s, G + 3.3, z + 0.1)], r * 0.45, 0.06, 5, 3, { mist: 0.60 }); wood.limb([V(x, G + 2.0, z), V(x - 0.8 * s, G + 3.0, z - 0.1), V(x - 1.5 * s, G + 3.6, z)], r * 0.42, 0.06, 5, 3, { mist: 0.60 }); }
    const bark = new THREE.MeshStandardMaterial({ map: groundMap('mangotree_bark.jpg', 1, THREE.SRGBColorSpace), normalMap: groundMap('mangotree_bark_normal.jpg', 1), normalScale: new THREE.Vector2(1.5, 1.5), roughness: 0.92, color: '#c9a586' }); bark.envMapIntensity = 0.8;
    bark.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 shade; varying vec3 vShade; ${WIND}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvShade = shade; transformed.y -= giveWay(shade.y); transformed.y += wind * 0.012 * shade.y * sin(beat * 1.1);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vShade; uniform float dusk; uniform float glow;').replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb, sqrt(max(diffuseColor.rgb, vec3(0.0))) * vec3(0.88, 0.76, 0.68), 0.42); diffuseColor.rgb *= vShade.x;')
        // The low sun draws a warm edge down each trunk.
        .replace('#include <opaque_fragment>', '{ float e = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.4); outgoingLight += diffuseColor.rgb * vec3(1.0, 0.44, 0.13) * e * 2.6 * (1.0 - 0.8 * dusk) + diffuseColor.rgb * glow * step(0.001, vShade.y) * vec3(0.5, 0.35, 0.15); outgoingLight = mix(outgoingLight, vec3(0.120, 0.098, 0.140), vShade.z); }\n#include <opaque_fragment>');
    }; bark.customProgramCacheKey = () => 'amrai-bark'; root.add(quiet(new THREE.Mesh(wood.done(), bark))); this.bark = bark;
    this.leaves(root, u); this.ends(root, u); this.fruit(root, u); this.fallen(root);
  }

  /** Rosettes of single leaves: [x, y, z, how large, how many, along the bough or -1, how far they hang]. */
  leaves(root, u) {
    const tufts = []; for (let i = 0; i < 13; i += 1) { const k = mix(0.18, 0.99, i / 12), p = boughAt(k), near = Math.exp(-(((p.x + 0.80) / 0.3) ** 2)), side = i % 2 ? 1 : -1; tufts.push([p.x + 0.12 * (some(i, 1) - 0.5), p.y + 0.06 + 0.12 * some(i, 2) + 0.12 * near, p.z + side * 0.07 - 0.1 * near, 0.19 + 0.05 * some(i, 3), 8, k, 0.5 * (1 - near)]); }
    for (const [x, y, z, s, n] of [[-1.92, 2.38, -1.64, 0.23, 9], [-1.6, 2.52, -1.38, 0.22, 9], [-2.16, 2.62, -1.74, 0.24, 9], [-1.34, 2.74, -1.3, 0.21, 8], [-2.25, 2.24, -2.0, 0.22, 8], [-1.0, 2.96, -1.6, 0.22, 8], [1.24, 2.96, -1.98, 0.22, 8], [1.62, 3.2, -2.3, 0.24, 9], [2.02, 2.98, -2.35, 0.25, 9], [2.3, 2.72, -2.42, 0.24, 9], [2.42, 3.1, -2.6, 0.25, 9], [1.86, 3.36, -2.6, 0.24, 8], [2.72, 2.42, -2.75, 0.23, 8]]) tufts.push([x, y, z, s, n, -1, 0.8]); for (const [, p] of TWIGS) tufts.push([p.x, p.y + 0.02, p.z, 0.20, 7, -1, 0.35]);
    const count = tufts.reduce((n, t) => n + t[4], 0), m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.42, side: THREE.DoubleSide }), mesh = new THREE.InstancedMesh(leafShape(), m, count), stir = new Float32Array(count * 2), o = new THREE.Object3D(), c = new THREE.Color(); let n = 0; m.envMapIntensity = 0.75; m.userData.leafFinished = true;
    for (const [i, [x, y, z, size, many, along, hang]] of tufts.entries()) for (let j = 0; j < many; j += 1) { const a = j * 2.399 + i, out = 1.55 + 0.75 * some(n, 5) + 0.25 * hang; o.position.set(x + 0.02 * Math.sin(a), y, z + 0.02 * Math.cos(a)); o.rotation.set(out, a, 0, 'YXZ'); o.scale.setScalar(size * (0.78 + 0.4 * some(n, 6))); o.updateMatrix(); mesh.setMatrixAt(n, o.matrix); const young = some(i, 9) > 0.8; c.setRGB(...(young ? [0.120, 0.110, 0.034] : [0.062, 0.096, 0.034])).multiplyScalar(0.75 + 0.6 * some(n, 7)); mesh.setColorAt(n, c); stir[n * 2] = some(n, 8) * TAU; stir[n * 2 + 1] = along; n += 1; }
    mesh.geometry.setAttribute('stir', new THREE.InstancedBufferAttribute(stir, 2)); this.leaf = m;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 stir; varying vec2 vLeaf; ${WIND}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvLeaf = uv; { float w = uv.y * uv.y * wind; transformed.z += w * 0.14 * sin(beat * 1.9 + stir.x) + w * 0.06 * sin(beat * 4.3 + stir.x * 3.0); transformed.x += w * 0.09 * sin(beat * 1.4 + stir.x * 2.0); }')
        .replace('#include <project_vertex>', 'vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0); if (stir.y >= 0.0) mvPosition.y -= giveWay(stir.y); mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLeaf; uniform vec3 sun; uniform float dusk;')
        // A pale rib along its middle, side ribs that run forward, and a tip that is a little dry.
        .replace('#include <color_fragment>', '#include <color_fragment>\n  float across0 = abs(vLeaf.x - 0.5) * 2.0, rib = smoothstep(0.11, 0.03, across0), ribs = smoothstep(0.75, 1.0, abs(sin((vLeaf.y * 17.0 - across0 * 3.2) * 1.5708))); diffuseColor.rgb *= 0.86 + 0.3 * ribs * (1.0 - across0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.24, 0.24, 0.08), 0.75 * rib); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.1, 0.03), 0.5 * smoothstep(0.9, 1.0, vLeaf.y));')
        // The sun shines through it from behind.
        .replace('#include <opaque_fragment>', '{ vec3 s0 = normalize((viewMatrix * vec4(sun, 0.0)).xyz), v0 = normalize(vViewPosition); float through = pow(max(0.0, dot(-v0, s0)), 5.0) * 0.9 + 0.26; outgoingLight += diffuseColor.rgb * vec3(2.0, 1.25, 0.42) * through * (0.7 + 0.3 * abs(dot(normal, s0))) * (1.0 - 0.75 * dusk); }\n#include <opaque_fragment>');
    }; m.customProgramCacheKey = () => 'amrai-leaf'; root.add(quiet(mesh));
  }

  /** Whole branch ends, farther up and behind: photographs on cards. */
  ends(root, u) {
    const at = [], uv = [], stir = [], paint = [], index = [], ENDS = [[0, 0.5], [0.5, 0.5], [0, 0]], put = (x, y, z, half, turn, which, k, mist = 0) => { const b = at.length / 3, c = Math.cos(turn) * half, s = Math.sin(turn) * half, [a, d] = ENDS[which]; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { at.push(x + i * c - j * s, y + i * s + j * c, z + 0.12 * i * half * (which - 1)); uv.push(a + (0.5 * (1 + i)) / 2, d + (0.5 * (1 + j)) / 2); stir.push(x * 2.1 + y, (j + 1) / 2); paint.push(k, mist); } index.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    // Where the words are written over the table there is only the sky, in every step: [how near, how far aside, how high the clearing is] then. On a screen 1280 wide no leaf hangs lower than `LOW` there and farther to the left than `FREE`; what would goes up or to the side, whichever is less.
    const FREE = 886, LOW = 82, VIEWS = [[0.12, -0.04, 0.03], [0.22, -0.10, 0.16], [0.46, -0.36, 0.20], [0.14, -0.13, 0.06], [0.34, -0.13, 0.21], [0.12, 0.02, 0.10]], clear = (p, r) => { for (let tries = 0; tries < 3; tries += 1) for (const [near, aside, up] of VIEWS) { const f = 437 / (0.22 - p[2] - near), left = 640 + (p[0] + aside - r) * f, foot = 360 - (p[1] + up - 1.26 - r) * f; if (left < FREE && foot > LOW) { if (FREE - left < foot - LOW) p[0] += (FREE - left) / f; else p[1] += (foot - LOW) / f; } } return p; };
    let n = 0; const heap = (cx, cy, cz, wide, tall, many, size, dark) => { for (let i = 0; i < many; i += 1) { n += 1; const a = i * 2.399, r = Math.sqrt((i + 0.5) / many), z = cz + 0.8 * (some(n, 21) - 0.5), big = size * (0.8 + 0.45 * some(n, 22)), wide0 = big * 1.25, far = -0.13 - z; let x = cx + Math.cos(a) * r * wide, y = cy + Math.sin(a) * r * tall; /* Where his head is when he stands under the bough there is only the evening: what would hang there goes up or behind the trunk. */ if (x < 0 && x + wide0 > 0.04 - 0.69 * far) { if (y > 2.9) y = Math.max(y, 1.15 + 0.53 * far + wide0); else x = 0.04 - 0.69 * far - wide0; } if (cx > 2) [x, y] = clear([x, y, z], big * 1.08); /* At both edges of the picture one looks out under the leaves into the evening. */ { const e = Math.abs(x) / (0.22 - z); if (e > 0.86) y = Math.max(y, 1.26 + 0.60 * smooth((e - 0.86) / 0.16) * Math.hypot(x, 0.22 - z) + big * 0.9); } put(x, y, z, big, TAU * some(n, 23), n % 3, dark * (0.52 + 0.50 * some(n, 24))); } };
    heap(-2.9, 3.7, -3.4, 1.4, 1.0, 22, 0.55, 0.7); heap(-2.0, 3.5, -2.8, 1.0, 0.55, 13, 0.46, 0.85); heap(-1.0, 3.7, -2.6, 0.8, 0.45, 10, 0.44, 0.8); heap(-3.9, 3.3, -3.7, 0.7, 0.5, 6, 0.46, 0.7); heap(3.6, 4.2, -4.3, 1.4, 1.0, 20, 0.56, 0.62); heap(2.7, 3.95, -3.4, 0.9, 0.5, 11, 0.46, 0.8); heap(4.9, 3.9, -4.6, 0.8, 0.6, 6, 0.48, 0.7); heap(0.4, 4.9, -2.6, 2.4, 0.5, 14, 0.6, 0.6);
    // The crowns of the two far trees; and low bushes all round, where the earth runs into the picture: smaller before the sun, so that the light stays open. Each card looks at the child.
    const round = (x, y, z, half, turn, which, k, mist) => { const b = at.length / 3, a = Math.atan2(x, 0.22 - z), ca = Math.cos(a), sa = Math.sin(a), c = Math.cos(turn) * half, s = Math.sin(turn) * half, [u0, v0] = ENDS[which]; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const w = i * c - j * s, h = i * s + j * c; at.push(x + w * ca, y + h, z + w * sa); uv.push(u0 + (0.5 * (1 + i)) / 2, v0 + (0.5 * (1 + j)) / 2); stir.push(x * 2.1 + y, (j + 1) / 2); paint.push(k, mist); } index.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    FAR.forEach(([x, z, , s], t) => { for (let i = 0; i < 20; i += 1) { const a = i * 2.399, r = Math.sqrt((i + 0.5) / 20); round(x + 0.2 * s + Math.cos(a) * r * 2.1, G + 3.75 + Math.sin(a) * r * 1.05, z + 0.5 * (some(i, 61 + t) - 0.5), 0.62 + 0.25 * some(i, 63 + t), TAU * some(i, 65 + t), i % 3, 0.50 + 0.35 * some(i, 67 + t), 0.52); } });
    for (let i = 0; i < 34; i += 1) { const a = i < 22 ? mix(-1.42, 1.42, (i + 0.5 * some(i, 71)) / 21.5) : mix(1.6, TAU - 1.6, (i - 22) / 11), sun0 = Math.exp(-(((a - 0.12) / 0.34) ** 2)), r = mix(5.6, 6.9, some(i, 72)) + 0.9 * sun0, tall = mix(0.42, 0.74, some(i, 73)) * (1 - 0.52 * sun0), many = i < 22 ? 5 : 3; for (let j = 0; j < many; j += 1) { const w = (j - (many - 1) / 2) * 0.36 * tall / 0.55, size = tall * (0.62 + 0.28 * some(i * 7 + j, 74)), k = a + w / r; round(Math.sin(k) * r, G + size * (0.52 + 0.30 * some(i * 7 + j, 75)), 0.22 - Math.cos(k) * r + 0.22 * (some(i * 7 + j, 76) - 0.5), size, 0.9 * (some(i * 7 + j, 77) - 0.5) + (j % 2 ? 0.35 : -0.35), (i + j) % 3, 0.55 + 0.45 * some(i * 7 + j, 78), mix(0.36, 0.50, sun0)); } }
    const g = new THREE.BufferGeometry(); for (const [name, list, k] of [['position', at, 3], ['uv', uv, 2], ['stir', stir, 2], ['much', paint, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, k)); g.setIndex(index); g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => [0, 0.35, 0.93][i % 3]), 3));
    const map = groundMap('mangotree_leaves.webp', 1, THREE.SRGBColorSpace); map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping; const m = this.end = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, alphaTest: 0.35, alphaToCoverage: true }); m.userData.leafFinished = true;
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 stir; attribute vec2 much; varying vec2 vMuch; varying float vSide; ${WIND}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvMuch = much; vSide = abs(atan(position.x, 0.22 - position.z) - 0.12); transformed.xy += wind * vec2(0.05 * sin(beat * 0.9 + stir.x), 0.03 * sin(beat * 1.3 + stir.x * 1.7)) * (0.4 + stir.y);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMuch; varying float vSide; uniform float dusk;').replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= vMuch.x * mix(vec3(0.66, 0.54, 0.42), vec3(0.4, 0.38, 0.4), dusk);').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);').replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * vec3(1.0, 0.55, 0.20) * 0.70 * (1.0 - dusk); { /* Before the sun they stand in golden haze; to the sides they keep their green, and the evening draws a warm line along their edge. */ float mid0 = exp(-vSide * vSide / 0.30), leaf0 = dot(diffuseColor.rgb, vec3(0.4, 0.5, 0.1)), rim = 1.0 - smoothstep(0.40, 0.95, diffuseColor.a); outgoingLight = mix(outgoingLight, mix(vec3(0.075, 0.105, 0.070), vec3(0.150, 0.088, 0.072), mid0), mix(0.20, 0.36, mid0)); outgoingLight += (1.0 - mid0) * (1.0 - 0.6 * dusk) * (leaf0 * vec3(0.52, 0.76, 0.26) + vec3(0.42, 0.230, 0.070) * rim * (0.40 + 2.2 * leaf0)); outgoingLight = mix(outgoingLight, mix(vec3(0.130, 0.150, 0.190), vec3(0.62, 0.30, 0.080), mid0), vMuch.y * mix(0.50, 1.0, mid0)); }\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'amrai-ends'; root.add(quiet(new THREE.Mesh(g, m)));
  }

  /** Mangoes: in twos and threes on stalks from one knot of a twig, leaning on each other among its leaves. */
  fruit(root, u) {
    const g = new THREE.SphereGeometry(1, 11, 8), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (y + 1) / 2; p.setXYZ(i, x * 0.052 * (0.82 + 0.24 * k) + 0.012 * (1 - k) ** 2, y * 0.07, z * 0.045 * (0.85 + 0.2 * k)); } g.computeVertexNormals(); const L = 0.16, stalk = new THREE.CylinderGeometry(0.0028, 0.0042, L - 0.062, 4, 1, true).translate(0, 0.062 + (L - 0.062) / 2, 0);
    const spots = TWIGS.flatMap(([, knot, many], t) => Array.from({ length: many }, (_, i) => ({ knot, a: 0.7 + t + (i / many) * TAU, lean: 0.27 + 0.05 * some(t, i), long: 0.86 + 0.26 * some(i, t + 4), s: 1.05 + 0.14 * some(i + t, 6) }))), m = this.mango = new THREE.MeshStandardMaterial({ roughness: 0.36, color: '#ffffff' }), mesh = new THREE.InstancedMesh(g, m, spots.length), stem = new THREE.InstancedMesh(stalk, new THREE.MeshStandardMaterial({ color: '#4a4a20', roughness: 0.8 }), spots.length), o = new THREE.Object3D(), M = new THREE.Matrix4(), N = new THREE.Matrix4();
    spots.forEach(({ knot, a, lean, long, s }, i) => { o.position.copy(knot); o.rotation.set(-lean * Math.cos(a), 0, lean * Math.sin(a), 'YXZ'); o.scale.set(1, long, 1); o.updateMatrix(); stem.setMatrixAt(i, M.copy(o.matrix).multiply(N.makeTranslation(0, -L, 0))); o.scale.setScalar(1); o.updateMatrix(); M.copy(o.matrix).multiply(N.makeTranslation(0, -0.062 * s - (L - 0.062) * long, 0)).multiply(N.makeScale(s, s, s)); mesh.setMatrixAt(i, M); });
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }').replace('#include <color_fragment>', '#include <color_fragment>\n  { float k = vAt.y / 0.07 * 0.5 + 0.5, red = smoothstep(-0.034, 0.024, vAt.x * 0.75 + vAt.z * 0.45 + 0.012 * k) * smoothstep(0.15, 0.75, k), dot0 = step(0.93, h3(floor(vAt * 420.0))); vec3 c = mix(vec3(0.62, 0.270, 0.020), vec3(0.24, 0.25, 0.026), smoothstep(0.35, 1.0, k)); c = mix(c, vec3(0.50, 0.030, 0.014), red * 0.92); diffuseColor.rgb = c * (1.0 + 0.35 * dot0) * (0.75 + 0.25 * k); }'); }; m.customProgramCacheKey = () => 'amrai-mango'; root.add(quiet(mesh), quiet(stem));
  }
  /** Marigold petals that lie round the round of flowers. (The dry leaves are the floor's: amrai-zameen.js.) */
  fallen(root) {
    const many = 26, m = new THREE.MeshStandardMaterial({ roughness: 0.75, side: THREE.DoubleSide }), mesh = new THREE.InstancedMesh(leafShape(2), m, many), o = new THREE.Object3D(), c = new THREE.Color(); m.userData.leafFinished = true; m.envMapIntensity = 0.7;
    for (let i = 0; i < many; i += 1) { const a = i * 2.399, r = RANGOLI.r * (1.12 + 0.95 * some(i, 82) ** 1.6); o.position.set(RANGOLI.x + Math.cos(a) * r * 1.15, G + 0.005, RANGOLI.z + Math.sin(a) * r * 0.85); o.rotation.set(Math.PI / 2 - 0.25 * some(i, 83), some(i, 84) * TAU, 0, 'YXZ'); o.scale.set(0.085, 0.024 + 0.008 * some(i, 85), 0.024); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, c.setRGB(...[[0.78, 0.22, 0.010], [0.80, 0.42, 0.020], [0.52, 0.020, 0.060]][i % 3])); }
    root.add(quiet(mesh, false, true));
  }
  /** `heavy` 0 to 1: he hangs on the bough. */
  show(clock, { heavy = 0, wind = 0.3, dusk = 0, glow = 0 } = {}) { const { u } = this; u.beat.value = clock; u.heavy.value = heavy; u.wind.value = wind; u.dusk.value = dusk; u.glow.value = glow; }
}
