/**
 * The old neem at the edge of the yard: a trunk with deep bark, boughs that reach over
 * the wall, and a crown of loose, hanging sprays of real neem leaves (angna_neem.webp,
 * tools/build/angna-pictures.js) on many small cards. It is night: the leaves are dark and calm
 * greens; only the rim that looks to the moon has a thin line of silver, and what hangs low
 * over the stove has a little gold.
 */
import { groundMap } from '../scene/ground-material.js';
import { MOONWARD, POOLS, TAU, U, mix, quiet, smooth, some } from './angna-stuff.js';
import { MOONLIT } from './angna-house.js';
import { seen } from './kila-thin.js';

/** The foot of it, and the balls its crown is made of: the middle, how large, how many cards. */
export const NEEM = [2.86, 0, -5.0];
const HEAPS = [[2.12, 3.86, -5.05, 0.66, 32], [2.55, 4.3, -5.3, 0.95, 46], [3.7, 4.4, -5.2, 1.05, 50], [4.75, 3.75, -4.9, 0.95, 42], [3.55, 3.45, -4.55, 0.72, 30], [5.5, 4.6, -5.4, 1.0, 36], [2.55, 5.35, -5.6, 0.85, 28], [4.2, 5.5, -5.6, 1.1, 34], [2.75, 3.3, -5.2, 0.55, 20]];
/** Twigs that hang: where, how long. */
const HANG = [[1.66, 3.5, -4.8, 0.6], [1.98, 3.12, -4.85, 0.7], [2.42, 3.02, -4.7, 0.72], [3.15, 2.92, -4.4, 0.7], [3.7, 2.86, -4.3, 0.78], [4.3, 3.0, -4.45, 0.8], [4.9, 3.05, -4.5, 0.82], [5.5, 3.6, -4.8, 0.9]];

export class Neem {
  constructor(set) {
    /* The wood. */
    const at = [], normal = [], uv = [], paint = [], index = [], v = (x, y, z) => new THREE.Vector3(x, y, z), [nx, , nz] = NEEM;
    const limb = (pts, r0, r1, across, steps, flare = 0) => { const line = new THREE.CatmullRomCurve3(pts), long = line.getLength(), s = v(0, 0, 0), up = v(0, 0, 0), t = v(0, 0, 0), p = v(0, 0, 0), n = v(0, 0, 0), first = at.length / 3, wrap = Math.max(1, Math.round(r0 * 6)); for (let i = 0; i <= steps; i += 1) { const k = i / steps; line.getPoint(k, p); line.getTangent(k, t); s.set(0.31, 0.1, 0.94).cross(t).normalize(); up.crossVectors(t, s); for (let j = 0; j <= across; j += 1) { const a = (j / across) * TAU, r = mix(r0, r1, k ** 0.8) * (1 + 0.1 * Math.sin(a * 3 + i * 0.8) + 0.06 * Math.sin(a * 5 - i * 1.3)) + flare * (1 - k) ** 7 * (0.7 + 0.6 * Math.cos(a * 4 + 0.6)); n.copy(s).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); at.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); normal.push(n.x, n.y, n.z); const tone = mix(1, 0.45, smooth((p.y - 2.6) / 1.4)); paint.push(tone, tone, tone); uv.push((j / across) * wrap, (k * long) / 0.9); } } for (let i = 0; i < steps; i += 1) for (let j = 0; j < across; j += 1) { const a = first + i * (across + 1) + j, b = a + across + 1; index.push(a, a + 1, b, b, a + 1, b + 1); } };
    limb([v(nx, -0.05, nz), v(nx - 0.03, 0.6, nz), v(nx - 0.12, 1.4, nz + 0.03), v(nx - 0.05, 2.15, nz + 0.02), v(nx + 0.08, 2.9, nz - 0.05), v(nx + 0.24, 3.8, nz - 0.2), v(nx + 0.2, 4.9, nz - 0.4)], 0.25, 0.025, 18, 22, 0.13);
    limb([v(nx - 0.08, 1.95, nz + 0.02), v(nx - 0.35, 2.55, nz), v(nx - 0.8, 3.05, nz + 0.02), v(nx - 0.98, 3.35, nz - 0.1), v(nx - 1.1, 3.55, nz - 0.2)], 0.12, 0.014, 11, 14); limb([v(nx - 0.62, 2.9, nz), v(nx - 0.62, 3.5, nz - 0.1), v(nx - 0.45, 4.4, nz - 0.3)], 0.07, 0.03, 8, 8);
    limb([v(nx + 0.02, 2.4, nz), v(nx + 0.5, 2.95, nz + 0.12), v(nx + 1.2, 3.35, nz + 0.2), v(nx + 1.95, 3.75, nz + 0.12)], 0.12, 0.035, 11, 14); limb([v(nx + 0.75, 3.12, nz + 0.15), v(nx + 0.95, 3.8, nz), v(nx + 1.2, 4.7, nz - 0.3)], 0.065, 0.03, 8, 8);
    limb([v(nx - 0.8, 3.05, nz + 0.02), v(nx - 0.98, 3.12, nz + 0.05), v(nx - 1.1, 3.3, nz - 0.05)], 0.035, 0.01, 6, 6); limb([v(nx + 0.7, 3.08, nz + 0.15), v(nx + 0.75, 3.05, nz + 0.45), v(nx + 0.95, 3.2, nz + 0.7)], 0.04, 0.014, 6, 6);
    const g = new THREE.BufferGeometry(); for (const [n, l, s] of [['position', at, 3], ['normal', normal, 3], ['color', paint, 3], ['uv', uv, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(l, s)); g.setIndex(index);
    const bark = new THREE.MeshLambertMaterial({ map: groundMap('mangotree_bark.jpg', 1, THREE.SRGBColorSpace), normalMap: groundMap('mangotree_bark_normal.jpg', 1), color: '#c9a98f', vertexColors: true }); bark.normalScale = new THREE.Vector2(1.3, 1.3); bark.userData.leafFinished = true;
    bark.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOn; varying vec3 vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn = position; vUp = normal;'); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', MOONLIT()).replace('#include <common>', `#include <common>\nvarying vec3 vOn; varying vec3 vUp;\n${POOLS}`).replace('#include <opaque_fragment>', `{ float rim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.5); outgoingLight += diffuseColor.rgb * pools(vOn, normalize(vUp)) + vec3(0.3, 0.42, 0.7) * rim * 0.45 * smoothstep(-0.6, 0.5, dot(normalize(vUp), vec3(-0.35, 0.3, -0.6))); }\n#include <opaque_fragment>`); }; bark.customProgramCacheKey = () => 'angna-bark';
    this.wood = seen(quiet(new THREE.Mesh(g, bark), true)); set.add(this.wood);

    /* The leaves. */
    const P = [], N = [], UV = [], OWN = [], I = [], X = v(0, 0, 0), Y = v(0, 0, 0), Z = v(0, 0, 0), C = v(0, 0, 0), M = v(0, 0, 0);
    const card = (c, out, w, h, turn, which, deep, own, stand = false) => { const f = P.length / 3; Z.copy(out); if (stand) Z.y = 0; Z.z += 0.75; Z.normalize(); X.set(0, 1, 0).cross(Z).normalize(); Y.crossVectors(Z, X); const co = Math.cos(turn), si = Math.sin(turn); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = (a * co - b * si) * w, y = (a * si + b * co) * h; C.copy(c).addScaledVector(X, x).addScaledVector(Y, y - (stand ? h : 0)); P.push(C.x, C.y, C.z); M.copy(out).multiplyScalar(0.9).addScaledVector(X, x / w * 0.35).addScaledVector(Y, y / h * 0.35).normalize(); N.push(M.x, M.y, M.z); UV.push(((which % 2) + (a + 1) / 2) / 2, 1 - (Math.floor(which / 2) + (1 - b) / 2) / 2); OWN.push(own * 6.28, deep, stand ? (1 - b) / 2 : 0.5); } I.push(f, f + 1, f + 2, f, f + 2, f + 3); };
    let n = 0; const all = []; for (const [x, y, z, r, many] of HEAPS) for (let i = 0; i < many; i += 1) { const u = 1 - (2 * (i + 0.5)) / many, a = i * 2.39996 + x, s = Math.sqrt(1 - u * u), shell = i % 4 ? mix(0.72, 1.02, some(n, 741)) : 0.45, out = v(Math.cos(a) * s, u, Math.sin(a) * s); n += 1; if (out.z < -0.55) continue; all.push({ c: v(x + out.x * r * shell, y + out.y * r * 0.8 * shell, z + out.z * r * 0.75 * shell), out, r: mix(0.25, 0.36, some(n, 742)), turn: 0.75 * (some(n, 743) - 0.5), which: Math.floor(some(n, 744) * 3) % 3, deep: shell < 0.6 ? 0.42 : mix(0.72, 1, smooth((out.y + 0.7) / 1.2)), own: some(n, 745) }); }
    HANG.forEach(([x, y, z, l], i) => all.push({ c: v(x, y + 0.12, z), out: v(0.3 * (some(i, 751) - 0.5), 0.15, 0.6), r: l * 0.5, turn: 0.12 * (some(i, 752) - 0.5), which: 3, deep: 0.95, own: some(i, 753), stand: true }));
    all.sort((a, b) => a.c.z - b.c.z); for (const k of all) card(k.c, k.out, k.r, k.r, k.turn, k.which, k.deep, k.own, k.stand);
    const l = new THREE.BufferGeometry(); for (const [name, list, s] of [['position', P, 3], ['normal', N, 3], ['uv', UV, 2], ['own', OWN, 3]]) l.setAttribute(name, new THREE.Float32BufferAttribute(list, s)); l.setIndex(I);
    const leaf = new THREE.MeshBasicMaterial({ map: groundMap('angna_neem.webp', 1, THREE.SRGBColorSpace), alphaTest: 0.36, side: THREE.DoubleSide, fog: false }); leaf.map.wrapS = leaf.map.wrapT = THREE.ClampToEdgeWrapping; leaf.userData.leafFinished = true;
    leaf.onBeforeCompile = (s) => { Object.assign(s.uniforms, U, { moonward: { value: MOONWARD } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 own; varying vec3 vOwn; varying vec3 vOn; varying vec3 vUp; uniform float beat; uniform float wind;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = own; vOn = position; vUp = normal; { float a = own.x, sw = wind * (0.4 + 1.3 * own.z); transformed.x += (0.02 * sin(beat * 1.1 + a + position.y * 2.0) + 0.009 * sin(beat * 2.9 + a * 3.0)) * sw * 2.0; transformed.y += 0.008 * sin(beat * 2.3 + a * 2.0) * sw * 2.0; }');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOwn; varying vec3 vOn; varying vec3 vUp; uniform vec3 moonward;\n${POOLS}`).replace('#include <opaque_fragment>', `{ vec3 n = normalize(vUp), photo = diffuseColor.rgb; float l = dot(photo, vec3(0.32, 0.58, 0.1)), up = smoothstep(-0.5, 1.0, dot(n, normalize(moonward + vec3(0.0, 0.5, 0.3))));
  outgoingLight = photo * mix(vec3(0.42, 0.68, 0.8), vec3(0.78, 1.18, 1.22), up) * vOwn.y + photo * pools(vOn, n) * 0.6; /* thin rims: to the moon in the sky, and to the moon uncle in the yard */ float edge = smoothstep(0.7, 1.0, dot(n, vec3(-0.8, 0.45, -0.05)));
  vec3 to = fires[3].xyz - vOn; float far = dot(to, to), near = smoothstep(0.62, 1.0, dot(n, to / sqrt(far))) * fires[3].w / (1.0 + far * 0.3); outgoingLight += (0.12 + 2.2 * l) * vec3(0.62, 0.8, 1.0) * (0.3 * edge + 0.8 * near) * vOwn.y; }\n#include <opaque_fragment>`); }; leaf.customProgramCacheKey = () => 'angna-neem2';
    this.leaves = quiet(new THREE.Mesh(l, leaf)); set.add(this.leaves);
  }
  dispose() { for (const m of [this.wood, this.leaves]) { m.removeFromParent(); m.geometry.dispose(); m.material.map.dispose(); m.material.normalMap?.dispose(); m.material.dispose(); } }
}
