/**
 * The lights of the feast, and the flowers: brass lanterns and open lamps on chains from the boughs and clay lamps on
 * two low stones by the trees, all burning; one short string of small bulbs; five large paper lanterns that are lit one by
 * one (each right answer of the game lights one); and garlands of marigolds with ruffled petals (textures/amrai_genda.webp, painted by tools/build/amrai-genda.js). Everything hangs from a bough, a
 * nail in the bark or the edge of the table: nothing hangs from the sky.
 */
import { picture, sprites, turned } from './finish-kit.js';
import { boughAt } from './amrai-ped.js';
import { clamp01, G, mix, ring, smooth, some, TABLE, TAU } from './amrai-jagah.js';
import { brassStuff, join, spot } from './amrai-kapda.js';
import { DIYAS } from './amrai-zameen.js';

const quiet = (m, casts = false, takes = false) => { m.userData = { castShadow: casts, receiveShadow: takes }; m.frustumCulled = false; return m; };
const V = new THREE.Vector3(), move = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);

/** A lantern: a cap like a small temple, six ribs, a bowl with a flame in it, a drop below. Its ring is at the origin; it hangs down from there. */
function lantern() {
  const p = [{ geometry: new THREE.TorusGeometry(0.013, 0.0032, 4, 8), matrix: move(0, -0.012, 0) }, { geometry: turned([[0.0005, -0.022], [0.008, -0.026], [0.012, -0.034], [0.007, -0.042], [0.02, -0.05], [0.05, -0.066], [0.07, -0.088], [0.078, -0.1], [0.074, -0.104], [0.06, -0.103]], { across: 12, rows: 8 }) }];
  for (let i = 0; i < 6; i += 1) { const a = (i / 6) * TAU; p.push({ geometry: new THREE.CylinderGeometry(0.0036, 0.0036, 0.128, 4, 1, true), matrix: move(Math.sin(a) * 0.065, -0.166, Math.cos(a) * 0.065) }); }
  p.push({ geometry: turned([[0.066, -0.222], [0.077, -0.226], [0.08, -0.232], [0.076, -0.246], [0.058, -0.264], [0.03, -0.276], [0.012, -0.282], [0.017, -0.292], [0.013, -0.304], [0.0005, -0.318]], { across: 12, rows: 8 }), matrix: move(0, 0, 0) }, { geometry: turned([[0.0005, -0.246], [0.03, -0.244], [0.066, -0.224]], { across: 14, rows: 2 }), matrix: move(0, 0, 0) }); return p;
}
/** A small open lamp on three chains. */
function small() {
  const p = [{ geometry: turned([[0.0005, -0.205], [0.014, -0.203], [0.034, -0.192], [0.046, -0.174], [0.05, -0.162], [0.047, -0.16], [0.04, -0.172], [0.0005, -0.184]], { across: 11, rows: 6 }) }, { geometry: new THREE.SphereGeometry(0.007, 5, 4), matrix: move(0, -0.211, 0) }, { geometry: new THREE.TorusGeometry(0.008, 0.0022, 3, 6), matrix: move(0, -0.006, 0) }], up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 3; i += 1) { const a = (i / 3) * TAU + 0.5, d = new THREE.Vector3(-Math.sin(a) * 0.047, 0.15, -Math.cos(a) * 0.047), m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize())); m.setPosition(Math.sin(a) * 0.047 + d.x / 2, -0.162 + d.y / 2, Math.cos(a) * 0.047 + d.z / 2); p.push({ geometry: new THREE.CylinderGeometry(0.0017, 0.0017, d.length(), 3, 1, true), matrix: m }); } return p;
}
/** A thin chain from (0,0,0) up to `long`: from where the child stands its links are one line. */
const chain = (long) => [{ geometry: new THREE.CylinderGeometry(0.0030, 0.0030, long, 4, 1, true), matrix: move(0, long / 2, 0) }];

/** Lanterns: [where on the bough (0 to 1) or x, y, z of a branch, how long the chain, how large]. */
const BIG = [{ on: 0.27, long: 0.20, size: 1.5 }, { at: [2.24, 2.98, -2.99], long: 0.52, size: 1.35 }];
/** A small open lamp that burns all evening, on the right tree: over the clearing, where he hangs, dresses and jumps, there is no open flame. */
const SMALL = [{ at: [2.72, 2.99, -3.55], long: 0.20, size: 1.3 }];
/** The five paper lanterns of the game, in the order in which they are lit: where each hangs, how long its cord, how large, its colour. */
export const FIVE = [[-1.02, [0.62, 0.020, 0.055]], [-0.42, [0.74, 0.230, 0.012]], [0.18, [0.030, 0.270, 0.240]], [0.78, [0.340, 0.050, 0.330]], [1.38, [0.190, 0.310, 0.030]]].map(([x, color], i) => ({ x, long: 0.10 + 0.03 * (i % 2), s: 0.135, color }));
/** The cord they hang on, from tree to tree over the clearing. */
const CORD = [[-2.62, 3.80, -2.98], [-1.42, 3.55, -2.98], [0.02, 3.45, -3.02], [1.52, 3.55, -3.10], [2.80, 3.85, -3.92]];

export class Lamps {
  constructor(root) {
    this.brass = brassStuff({ tint: '#dc9f3e', rough: 0.3 }); this.hung = [];
    const hang = (parts, one, big, i) => { const size = one.size ?? 1, joint = new THREE.Group(), g = join([...parts.map((q) => ({ ...q, matrix: move(0, -one.long, 0).multiply(new THREE.Matrix4().makeScale(size, size, size)).multiply(q.matrix ?? new THREE.Matrix4()) })), ...chain(one.long).map((q) => ({ ...q, matrix: move(0, -one.long, 0).multiply(q.matrix) }))]), mesh = quiet(new THREE.Mesh(g, this.brass)); joint.add(mesh); root.add(joint); this.hung.push({ joint, ...one, big, i, size, flame: -one.long - (big ? 0.225 * size : 0.168) }); };
    BIG.forEach((one, i) => hang(lantern(), one, true, i)); SMALL.forEach((one, i) => hang(small(), one, false, i)); this.paper(root); this.clay(root);
    // Flames: a drop of light; and round each its soft glow.
    this.flames = sprites(16, picture(96, (x, y) => { const k = (y + 1) / 2, w = 0.5 * Math.sin(Math.PI * clamp01(k) ** 0.62) * (1 - 0.35 * k), d = 1 - Math.abs(x) / Math.max(0.001, w); return [1, 1, 1, smooth(d * 2.2) * smooth((1 - k) * 6)]; }), { order: 5, glow: 0.6 }); this.cores = sprites(16, picture(48, (x, y) => [1, 1, 1, clamp01(1 - Math.hypot(x * 1.3, y)) ** 1.2]), { order: 5.1, glow: 1 }); this.halo = sprites(56, picture(96, (x, y) => [1, 1, 1, clamp01(1 - Math.hypot(x, y)) ** 2.4]), { order: 5.2, glow: 1 });
    root.add(this.flames.mesh, this.cores.mesh, this.halo.mesh); this.string(root);
  }
  /** Clay lamps with a little oil, on the two low stones by the trees: no flame is near a foot, a sleeve or a hem. */
  clay(root) {
    const one = () => turned([[0.0005, 0.016], [0.020, 0.018], [0.034, 0.028], [0.038, 0.031], [0.032, 0.014], [0.018, 0.0], [0.0005, 0.0]], { across: 9, rows: 5 }), at = DIYAS; this.fired = new THREE.MeshStandardMaterial({ color: '#a8502c', roughness: 0.8, side: THREE.DoubleSide }); root.add(quiet(new THREE.Mesh(join(at.map(([x, y, z]) => ({ geometry: one(), matrix: move(x, y, z) }))), this.fired), false, true)); this.ground = at.map(([x, y, z]) => [x, y + 0.030, z, 0.72]);
  }
  /** Lanterns of coloured paper, pleated; the light comes from inside. */
  paper(root) {
    const cord = new THREE.CatmullRomCurve3(CORD.map((p) => new THREE.Vector3(...p)), false, 'centripetal'); for (const l of FIVE) { let best = 9; for (let i = 0; i <= 200; i += 1) { cord.getPoint(i / 200, V); if (Math.abs(V.x - l.x) < best) { best = Math.abs(V.x - l.x); l.at = V.toArray(); } } }
    const line = new THREE.TubeGeometry(cord, 20, 0.0045, 3), g = turned([[0.30, 1.0], [0.34, 0.96], [0.74, 0.70], [1.0, 0.18], [1.0, -0.18], [0.74, -0.70], [0.34, -0.96], [0.30, -1.0]], { across: 14, rows: 7 }), glow = this.glow = new THREE.InstancedBufferAttribute(new Float32Array(FIVE.length), 1); glow.setUsage(THREE.DynamicDrawUsage); g.setAttribute('lit', glow);
    const m = this.sheet = new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide }); m.envMapIntensity = 0.9; m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float lit; varying float vLit; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = lit; vP = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLit; varying vec3 vP;').replace('#include <opaque_fragment>', `{ float a = atan(vP.x, vP.z) * 14.0 / 6.2831853, fold = abs(fract(a) - 0.5) * 2.0, y = vP.y, band = smoothstep(0.86, 0.90, abs(y)), in0 = exp(-y * y * 1.4) * pow(clamp(abs(normalize(vNormal).z), 0.0, 1.0), 0.6); outgoingLight = outgoingLight * (0.62 + 0.45 * fold) + diffuseColor.rgb * 0.06; outgoingLight = mix(outgoingLight, vec3(0.62, 0.36, 0.09), 0.85 * band); outgoingLight += (diffuseColor.rgb * 2.6 + vec3(0.85, 0.42, 0.09) * in0) * vLit * (0.55 + 0.9 * in0) * (0.86 + 0.18 * fold) * (1.0 - 0.6 * band); }\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'amrai-kagaz';
    this.papers = quiet(new THREE.InstancedMesh(g, m, FIVE.length)); FIVE.forEach((l, i) => this.papers.setColorAt(i, new THREE.Color().setRGB(...l.color))); this.cords = quiet(new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0028, 0.0028, 1, 4, 1, true).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ color: '#5a3a22', roughness: 0.9 }), FIVE.length)); root.add(this.papers, this.cords, quiet(new THREE.Mesh(line, this.cords.material)));
  }
  /** Small bulbs on one wire, from the bough to the other tree. */
  string(root) {
    const a = new THREE.Vector3(0.46, 2.80, -1.78), b = new THREE.Vector3(2.02, 3.28, -2.90), line = []; for (let i = 0; i <= 26; i += 1) { const k = i / 26; line.push(new THREE.Vector3().lerpVectors(a, b, k).add(new THREE.Vector3(0, -0.86 * k * (1 - k), 0))); }
    const wire = new THREE.CatmullRomCurve3(line), parts = [{ geometry: new THREE.TubeGeometry(wire, 18, 0.0032, 3) }]; this.bulbs = Array.from({ length: 11 }, (_, i) => wire.getPoint((i + 0.6) / 11.2)); for (const p of this.bulbs) parts.push({ geometry: new THREE.CylinderGeometry(0.006, 0.0075, 0.022, 5, 1, true), matrix: move(p.x, p.y - 0.012, p.z) });
    root.add(quiet(new THREE.Mesh(join(parts), new THREE.MeshStandardMaterial({ color: '#1c1511', roughness: 0.7 }))));
    this.glass = new THREE.MeshBasicMaterial({ toneMapped: false }); this.glass.color.setRGB(1.0, 0.80, 0.5); const g = new THREE.SphereGeometry(0.0145, 6, 4); g.scale(1, 1.25, 1); root.add(quiet(new THREE.Mesh(join(this.bulbs.map((p) => ({ geometry: g.clone(), matrix: move(p.x, p.y - 0.036, p.z) }))), this.glass))); g.dispose();
  }
  /**
   * `lit`: how far each of the five burns, 0 to 1; `touched`: { lamp0: { s: seconds since it was touched, n: first or second answer }, … }; `warm`: glows under the finger, by the same names;
   * `push`: the wind of somebody who goes by; `table`: flames that stand on the table [x, y, z, size].
   */
  show(clock, { heavy = 0, lit = [0, 0, 0, 0, 0], push = 0, touched = {}, warm = {}, table = [], bright = 1 } = {}) {
    const { flames, cores, halo } = this; flames.begin(); cores.begin(); halo.begin();
    const burn = (x, y, z, size, k, n) => { if (k <= 0.01) return; const f = 0.9 + 0.07 * Math.sin(clock * 9.1 + n * 2.1) + 0.05 * Math.sin(clock * 14.7 + n), w = 0.0025 * Math.sin(clock * 6.3 + n * 3), h = 0.062 * size * k * f; flames.add(x + w, y + h * 0.42, z, 0.036 * size * (0.6 + 0.4 * k), h, '#ffae3d', 0.95, 0.05 * Math.sin(clock * 5 + n)); cores.add(x + w * 0.6, y + h * 0.3, z + 0.001, 0.022 * size, h * 0.62, '#fff0c0', 0.95); halo.add(x, y + 0.02, z, 0.36 * size * f, 0.36 * size * f, '#ffa548', 0.55 * k * bright); halo.add(x, y + 0.02, z - 0.02, 1.15 * size, 1.15 * size, '#ff8f34', 0.20 * k * bright); };
    for (const l of this.hung) {
      const name = l.big ? `lamp${l.i}` : `small${l.i}`, q = touched[name], all = q?.all ?? [], sum = (of) => all.reduce((a, p) => a + of(p.s, p.n), 0); if (l.at) l.joint.position.set(...l.at); else { boughAt(l.on, heavy, l.joint.position); l.joint.position.y -= 0.06; } const wind = 0.03 * Math.sin(clock * 1.1 + l.i * 2 + (l.big ? 0 : 1)) + 0.02 * Math.sin(clock * 0.63 + l.i), hit = sum((s, n) => ring(s, 0, n ? -0.4 : 0.34, 5.6, 1.1)), side = sum((s, n) => (n ? ring(s, 0, 0.26, 5.6, 1.1) : 0));
      l.joint.rotation.set(wind * 0.5 + side + 0.4 * push, 0, wind + hit + push); l.joint.updateMatrix(); V.set(0, l.flame, 0).applyMatrix4(l.joint.matrix); const k = 1, up = Math.min(1.2, sum((s, n) => smooth(s / 0.05) * Math.exp(-s * 2.2) * (n ? 1 : 0.6))); burn(V.x, V.y, V.z, (l.big ? 1.25 * l.size : 0.95 * l.size) * (1 + 0.5 * up), k, l.i + (l.big ? 0 : 5)); const w = warm[name] ?? 0; if (w > 0.01) halo.add(V.x, V.y, V.z + 0.05, 0.5, 0.5, '#ffc26a', 0.4 * w); l.now = [V.x, V.y, V.z];
    }
    table.forEach(([x, y, z, size, k = 1], i) => burn(x, y, z, size, k, 20 + i)); this.ground.forEach(([x, y, z, size], i) => burn(x, y, z, size, 1, 30 + i));
    // The paper lanterns: one that is just being lit swells a little and swings.
    const O = this.o ??= new THREE.Object3D(); FIVE.forEach((l, i) => { const k = clamp01(lit[i] ?? 0), now = Math.sin(Math.PI * k), w = 0.05 * Math.sin(clock * 0.9 + i * 1.9) + 0.22 * now * Math.sin(clock * 6) + 0.5 * push; O.position.set(...l.at); O.rotation.set(0.5 * w, 0, w); O.scale.set(1, l.long, 1); O.updateMatrix(); this.cords.setMatrixAt(i, O.matrix); const reach = l.long + l.s, s = l.s * (1 + 0.14 * now); O.scale.set(s, s, s); V.set(0, -reach, 0).applyEuler(O.rotation); O.position.add(V); O.updateMatrix(); this.papers.setMatrixAt(i, O.matrix); this.glow.setX(i, k * (0.94 + 0.06 * Math.sin(clock * 3.1 + i * 2))); if (k > 0.01) halo.add(O.position.x, O.position.y, O.position.z - 0.02, l.s * 7, l.s * 7, '#ffae5c', 0.30 * k); l.now = O.position.toArray(); }); this.cords.instanceMatrix.needsUpdate = this.papers.instanceMatrix.needsUpdate = this.glow.needsUpdate = true;
    this.bulbs.forEach((p, i) => halo.add(p.x, p.y - 0.036, p.z, 0.15, 0.15, '#ffa950', (0.38 + 0.08 * Math.sin(clock * 1.3 + i * 1.9)) * bright)); flames.end(); cores.end(); halo.end();
  }
  dispose() { this.flames.dispose(); this.cores.dispose(); this.halo.dispose(); }
}

/**
 * Strings of marigolds: each a line of heads through some points, thick as they are threaded. The heads are pictures that
 * look at the child; each is turned its own way and stands a little before or behind the thread, so a string is round.
 */
export class Garlands {
  constructor(root) {
    const heads = [], put = (points, n, size, { kinds = [0, 0, 3, 0, 1], loose = 0.35 } = {}) => { const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal'); for (let i = 0; i < n; i += 1) { c.getPointAt(i / (n - 1), V); heads.push([V.x + (some(i, 31) - 0.5) * size * loose, V.y + (some(i, 32) - 0.5) * size * loose, V.z + (some(i, 33) - 0.3) * size * 0.5, size * (0.86 + 0.28 * some(i, 34)), kinds[i % kinds.length], some(i + heads.length, 35) * TAU]); } };
    // Along the front of the table: three bows, and a short end where each is tied.
    const c = Math.cos(TABLE.turn), s = Math.sin(TABLE.turn), T = (x, y, z) => [TABLE.x + x * c + z * s, G + y, TABLE.z - x * s + z * c], L = TABLE.long, F = TABLE.deep + 0.02, H = TABLE.high;
    for (let i = 0; i < 3; i += 1) { const a = mix(-L + 0.03, L - 0.03, i / 3), b = mix(-L + 0.03, L - 0.03, (i + 1) / 3), m = (a + b) / 2; put([T(a, H - 0.012, F), T(mix(a, m, 0.5), H - 0.066, F + 0.012), T(m, H - 0.085, F + 0.016), T(mix(b, m, 0.5), H - 0.066, F + 0.012), T(b, H - 0.012, F)], 13, 0.064); }
    for (let i = 0; i < 4; i += 1) { const x = mix(-L + 0.03, L - 0.03, i / 3); put([T(x, H - 0.02, F + 0.006), T(x + 0.004, H - 0.09, F + 0.012), T(x, H - 0.15, F + 0.014)], 5, 0.058, { kinds: [1, 0, 0, 3, 1] }); }
    // Round the trunk, and down from the bough and from the branch of the other tree.
    put([[-2.76, 2.02, -2.67], [-2.56, 1.9, -2.55], [-2.38, 1.86, -2.55], [-2.18, 1.92, -2.65]], 14, 0.080); put([[-2.06, 2.27, -2.28], [-2.055, 2.1, -2.26], [-2.05, 1.9, -2.26], [-2.05, 1.72, -2.26]], 12, 0.076, { kinds: [0, 1, 0, 3] });
    put([[2.52, 2.98, -3.44], [2.53, 2.8, -3.42], [2.53, 2.6, -3.42], [2.53, 2.36, -3.42]], 11, 0.088, { kinds: [0, 3, 0, 1] });
    const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.getAttribute('position')); g.setAttribute('uv', base.getAttribute('uv')); g.setAttribute('head', new THREE.InstancedBufferAttribute(Float32Array.from(heads.flatMap(([x, y, z, w]) => [x, y, z, w])), 4)); g.setAttribute('own', new THREE.InstancedBufferAttribute(Float32Array.from(heads.flatMap(([, , , , k, a], i) => [k, a, some(i, 36)])), 3)); g.instanceCount = heads.length;
    const map = this.map = new THREE.TextureLoader().load('assets/textures/amrai_genda.webp'); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const u = this.u = { map: { value: map }, beat: { value: 0 }, dusk: { value: 0 }, glow: { value: 0 } };
    this.mesh = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, alphaToCoverage: true, fog: false,
      vertexShader: `attribute vec4 head; attribute vec3 own; varying vec2 vUv; varying vec2 vOn; varying vec3 vOwn; uniform float beat;
void main() { vOwn = own; vec2 k = vec2(mod(own.x, 2.0), 1.0 - floor(own.x / 2.0)); vUv = (uv + k) * 0.5; float c = cos(own.y), s = sin(own.y); vec2 q = mat2(c, s, -s, c) * position.xy; vOn = q * 2.0; vec3 at = head.xyz; at.x += 0.004 * sin(beat * 1.2 + at.y * 5.0); vec4 m = modelViewMatrix * vec4(at, 1.0); m.xy += q * head.w; gl_Position = projectionMatrix * m; }`,
      // A flower is flat and rough: only a little of the light goes round it as round a ball.
      fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec2 vOn; varying vec3 vOwn; uniform float dusk; uniform float glow;
void main() { vec4 c = texture2D(map, vUv); float a = clamp((c.a - 0.5) / max(fwidth(c.a), 0.0001) + 0.5, 0.0, 1.0); if (a < 0.02) discard; float r = clamp(length(vOn), 0.0, 1.0); vec3 n = vec3(vOn, sqrt(1.0 - r * r)); float key = max(0.0, dot(n, normalize(vec3(-0.55, 0.6, 0.6)))), rim = pow(r, 3.0) * smoothstep(-0.2, 0.9, vOn.y); vec3 l = vec3(0.66, 0.52, 0.45) + vec3(0.62, 0.48, 0.34) * key + vec3(1.0, 0.5, 0.2) * 0.40 * rim * (1.0 - dusk); gl_FragColor = vec4(c.rgb * l * (0.85 + 0.3 * vOwn.z + 0.4 * glow), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }))); root.add(this.mesh); base.dispose(); this.count = heads.length;
  }
  show(clock, { dusk = 0, glow = 0 } = {}) { this.u.beat.value = clock; this.u.dusk.value = dusk; this.u.glow.value = glow; }
  dispose() { this.map.dispose(); }
}
