/**
 * Scales, and the SNAKE of "Animals of the hot desert and the cold snow" (yatra.js).
 *
 * SCALES: one small picture made of numbers, rows of round scales that overlap like tiles; it is laid on from three sides, so it never stretches. It gives each
 * scale its own tone and a soft edge for the light, no colour. The lizard (yatra-janwar.js) and the snake wear it.
 *
 * THE SNAKE is a sand boa: slow, short, round-nosed, the colour of the sand, harmless. Its body is a round thing along a line; every part of it goes where
 * the part before it went, as a real one's does. `show({ way, at, lift, look, tongue })`: `way(s)` the place on its road, `at` how far its head has come.
 */
import { Eye, inPlace } from './yatra-body.js';
import { blinks } from './yatra-rig.js';
import { COOL, SHADE, TAU, V, clamp01, dots, mix, quiet, shape, smooth, soften, some } from './yatra-stuff.js';

let tiles = null;
/** Red: how high the skin is there; green: the tone of each scale. It repeats: 16 x 16 scales. */
function scalePicture(S = 256, n = 16) {
  if (tiles) return tiles; const data = new Uint8Array(S * S * 4), wrap = (v) => ((v % n) + n) % n; for (let j = 0; j < S; j += 1) for (let i = 0; i < S; i += 1) {
    const x = (i / S) * n, y = (j / S) * n; let best = 0, who = 0; for (let q = -1; q <= 1; q += 1) { const row = Math.floor(y) + q, off = wrap(row) % 2 ? 0.5 : 0, col = Math.round(x - off), dx = x - off - col, dy = y - row - 0.5, d = Math.hypot(dx * 1.75, dy * 1.05), h = clamp01(1 - d ** 3) * (0.55 + 0.45 * clamp01(0.5 - dy * 0.5)); if (h > best) { best = h; who = wrap(row) * n + wrap(col); } }
    const k = (j * S + i) * 4; data[k] = 255 * best; data[k + 1] = 255 * some(who, 3); data[k + 2] = 255 * smooth(best / 0.35); data[k + 3] = 255;
  } tiles = dots(data, S, S, { repeat: true }); return tiles;
}
export const letScalesGo = () => { tiles?.dispose(); tiles = null; };
const BUMP = `vec3 bumpBy(vec3 n, float h, float deep) { vec2 l = vec2(dFdx(h), dFdy(h)); return normalize(n - vec3(l, 0.0) * deep); }`;

/** On a skin of yatra-body.js; `many`: how many scales go on a metre. */
export function scales(material, many) {
  material.userData.more = (s) => {
    s.uniforms.tiles = { value: scalePicture() }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest; varying vec3 vRestN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vRest = position; vRestN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D tiles; varying vec3 vRest; varying vec3 vRestN; vec3 gScale; ${BUMP}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>').replace('// The hair lies along the body (z)', `{ vec3 w = pow(abs(normalize(vRestN)), vec3(4.0)); w /= w.x + w.y + w.z; vec3 r = vRest * ${(many / 16).toFixed(3)}; gScale = texture2D(tiles, r.xz).rgb * w.y + texture2D(tiles, r.yz + 0.3).rgb * w.x + texture2D(tiles, r.xy + 0.6).rgb * w.z; diffuseColor.rgb *= mix(0.80, 1.08, gScale.b) * mix(0.90, 1.10, gScale.g); }
  // The hair lies along the body (z)`).replace('normal = normalize(normal - vec3(l, 0.0) * 0.34 * hair * faceDirection); }', 'normal = normalize(normal - vec3(l, 0.0) * 0.34 * hair * faceDirection); normal = bumpBy(normal, gScale.r, 0.55); }');
  }; return material;
}

const A = V(), B = V(), T = V(), X = V(), Y = V(), UP = V(0, 1, 0), M = new THREE.Matrix4();
export class Saanp {
  constructor(set) {
    this.space = new THREE.Group(); set.add(this.space); this.home = []; this.long = 1.62; this.STAND = { at: 0.95, way: (s) => [0.075 * Math.sin(s * 11), 0, s - 0.55], lift: 0.35, look: [0, 0], tongue: 0.6, x: 0, y: 0, z: 0, yaw: 0 };
    const n = this.n = 84, m = this.m = 14, P = new Float32Array((n + 1) * (m + 1) * 3), uv = [], I = []; for (let i = 0; i <= n; i += 1) for (let j = 0; j <= m; j += 1) { uv.push(j / m, this.of(i)); if (i < n && j < m) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } }
    const g = this.net = shape(P, null, I, { uv: [uv, 2] }); g.getAttribute('position').setUsage(THREE.DynamicDrawUsage); g.getAttribute('normal').setUsage(THREE.DynamicDrawUsage);
    const u = this.u = { warm: { value: 0 }, tiles: { value: scalePicture() }, cool: COOL }, mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.52, envMapIntensity: 0.55 }); mat.defines = { USE_UV: '' };
    mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSkin; varying vec2 vLies;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSkin = uv; vLies = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D tiles; uniform float warm; varying vec2 vSkin; varying vec2 vLies; float gH = 0.0; ${SHADE} ${BUMP}`)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nif (cool > 0.0) { float k = inShade(vLies); reflectedLight.directDiffuse *= 1.0 - 0.78 * k; reflectedLight.directSpecular *= 1.0 - k; reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(0.98, 1.10, 1.32), k); }')
        .replace('#include <color_fragment>', `{ float s_ = vSkin.y, a_ = abs(fract(vSkin.x) - 0.5) * 2.0; // a_: 0 on its back, 1 on its belly
  float head = 1.0 - smoothstep(0.040, 0.062, s_); vec3 t = texture2D(tiles, vec2(vSkin.x * mix(2.0, 1.0, head), s_ * mix(14.0, 9.0, head))).rgb, t2 = texture2D(tiles, vec2(vSkin.x * 0.5, s_ * 1.6)).rgb; gH = t.r * mix(1.0, 0.5, head);
  vec3 sand = mix(vec3(0.80, 0.56, 0.30), vec3(0.70, 0.45, 0.21), smoothstep(0.55, 0.0, a_)), dark = vec3(0.110, 0.040, 0.016), pale = vec3(0.86, 0.68, 0.43);
  // Big dark saddles on its back, each with a cream rim, and smaller ones on its sides between them.
  float w = s_ * 13.0 + 0.10 * sin(s_ * 43.0), on = 1.0 - head, sad = cos(w * 6.2831853) * 0.55 + 0.22 - a_ * 0.95, small = cos(w * 6.2831853 + 3.1415926) * 0.40 - abs(a_ - 0.58) * 2.6 + 0.02, both = max(sad, small), blot = smoothstep(-0.02, 0.07, both) * on, edge = smoothstep(-0.20, -0.08, both) * (1.0 - smoothstep(-0.06, 0.02, both)) * on;
  vec3 c = mix(sand, pale, smoothstep(0.66, 0.82, a_)); c = mix(c, pale * 1.04, 0.75 * edge); c = mix(c, dark, 0.93 * blot * (1.0 - smoothstep(0.80, 0.90, a_))); c = mix(c, sand * 1.04, head * (1.0 - smoothstep(0.6, 0.8, a_)));
  float cap = head * smoothstep(0.24, 0.16, abs(a_ - 0.10 - 5.0 * max(0.0, 0.040 - s_) * 0.0)) * smoothstep(0.030, 0.040, s_); c = mix(c, dark, 0.80 * cap);
  float lipLine = exp(-pow((a_ - 0.60 - 0.10 * smoothstep(0.022, 0.040, s_) * 0.0 + 0.16 * smoothstep(0.018, 0.042, s_)) / 0.022, 2.0)) * smoothstep(0.046, 0.040, s_); c = mix(c, vec3(0.20, 0.075, 0.04), 0.75 * lipLine); // its smile
  float eyeBand = exp(-pow((a_ - 0.42) / 0.09, 2.0)) * smoothstep(0.020, 0.032, s_) * smoothstep(0.085, 0.045, s_); c = mix(c, dark, 0.35 * eyeBand);
  c *= mix(0.80, 1.08, t.b) * mix(0.90, 1.10, t.g); diffuseColor.rgb = c; }`)
        .replace('#include <normal_fragment_maps>', 'normal = bumpBy(normal, gH, 0.50);').replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * warm * 0.4;\n#include <opaque_fragment>'); inPlace(s); soften(s); }; mat.customProgramCacheKey = () => 'yatra-snake';
    const mesh = this.mesh = quiet(new THREE.Mesh(g, mat), true, true); mesh.frustumCulled = false; this.space.add(mesh);
    // The head: eyes with a warm light, a thin forked tongue.
    this.head = new THREE.Group(); this.space.add(this.head); const fix = { fix: (name, thing, p) => { thing.position.set(...p); this.head.add(thing); } }, r = 0.0128, out = V(0.80, 0.42, 0.42).normalize(), right = V().crossVectors(UP, out).normalize(), up = V().crossVectors(out, right), mark = { at: [0.0208, 0.0142, -0.0290], out: out.toArray(), right: right.toArray(), up: up.toArray(), ball: r, half: r * 0.86, high: r * 0.78, low: r * 0.76, round: 0.54 };
    this.eyes = [1, -1].map((s) => new Eye(fix, mark, s, { iris: '#a8601c', rim: '#2a1206', skin: '#c98a4c', lash: '#5a321a', lashes: 0, big: 1.05, flat: 1.0, ring: 0.35, pupil: 0.50 }));
    { const P2 = [], I2 = [], strip = (x0, z0, x1, z1, w0, w1) => { const b = P2.length / 3; P2.push(x0 - w0, 0, z0, x0 + w0, 0, z0, x1 - w1, 0, z1, x1 + w1, 0, z1); I2.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }; strip(0, -0.004, 0, 0.026, 0.0016, 0.0014); strip(-0.0004, 0.026, -0.0075, 0.042, 0.0010, 0.0003); strip(0.0004, 0.026, 0.0075, 0.042, 0.0010, 0.0003); this.tongue = quiet(new THREE.Mesh(shape(P2, null, I2), new THREE.MeshStandardMaterial({ color: '#8c2f3a', roughness: 0.5, side: THREE.DoubleSide }))); this.tongue.position.set(0, -0.007, -0.002); this.head.add(this.tongue); }
    this.ready = Promise.resolve(this); this.built = true; this.pts = Array.from({ length: n + 1 }, () => V());
  }
  /** Where ring `i` sits, 0 nose to 1 tail: rings stand close at the head. */
  of(i) { const k = i / 84; return k < 0.24 ? 0.085 * (k / 0.24) ** 1.5 : 0.085 + 0.915 * ((k - 0.24) / 0.76); }
  /** How thick it is there: [half its width, half its height]. */
  thick(s) { const d = s * this.long, nose = Math.sqrt(clamp01(1 - (1 - clamp01(d / 0.022)) ** 2)), head = mix(0.0235, 0.0330, smooth(d / 0.045)) * mix(1, 0.88, smooth((d - 0.056) / 0.034)), body = 0.0320 + 0.0370 * smooth((s - 0.07) / 0.30), tail = 1 - 0.86 * smooth((s - 0.72) / 0.28) ** 1.1, w = mix(head, body, smooth((d - 0.055) / 0.08)) * tail * nose; return [w, w * mix(0.70, 0.88, smooth((d - 0.03) / 0.08))]; }
  show(p, { clock = 0 } = {}) {
    const { n, m, long, pts } = this, pos = this.net.getAttribute('position'), nor = this.net.getAttribute('normal'); this.space.position.set(p.x ?? 0, p.y ?? 0, p.z ?? 0); this.space.rotation.y = p.yaw ?? 0;
    // Its line: the ground it has gone over; the head may be lifted from it.
    for (let i = 0; i <= n; i += 1) { const s = this.of(i), d = s * long, w = p.way(p.at - d), [, h] = this.thick(Math.max(s, 0.05)), up = (p.lift ?? 0) * 0.17 * smooth((0.20 - d) / 0.16) ** 1.3; pts[i].set(w[0], w[1] + h * 0.94 + up, w[2]); }
    const breath = 1 + 0.018 * Math.sin(clock * 1.5);
    for (let i = 0; i <= n; i += 1) { A.copy(pts[Math.max(0, i - 1)]); B.copy(pts[Math.min(n, i + 1)]); T.copy(A).sub(B).normalize(); X.crossVectors(UP, T).normalize(); Y.crossVectors(T, X); const [w, h] = this.thick(this.of(i)), b = this.of(i) > 0.15 && this.of(i) < 0.6 ? breath : 1; for (let j = 0; j <= m; j += 1) { const a = (j / m) * TAU - Math.PI / 2, c = Math.cos(a), s = Math.sin(a), flat = s < 0 ? 0.86 : 1, k = i * (m + 1) + j; pos.setXYZ(k, pts[i].x + (X.x * c * w + Y.x * s * h * flat) * b, pts[i].y + (X.y * c * w + Y.y * s * h * flat) * b, pts[i].z + (X.z * c * w + Y.z * s * h * flat) * b); const nx = c / Math.max(w, 1e-4), ny = s / Math.max(h * flat, 1e-4), l = Math.hypot(nx, ny), fore = i < 5 ? 1 - smooth(i / 5) : 0; nor.setXYZ(k, (X.x * nx + Y.x * ny) / l + T.x * fore * 2, (X.y * nx + Y.y * ny) / l + T.y * fore * 2, (X.z * nx + Y.z * ny) / l + T.z * fore * 2); } }
    pos.needsUpdate = nor.needsUpdate = true; T.copy(pts[0]).sub(pts[9]).normalize(); X.crossVectors(UP, T).normalize(); Y.crossVectors(T, X); M.makeBasis(X, Y, T); this.head.quaternion.setFromRotationMatrix(M); this.head.position.copy(pts[0]);
    const lick = (p.tongue ?? 0) * Math.max(0, Math.sin(clock * 1.7)) ** 6, e = { lid: 0, happy: 1, wide: 0, soft: 0.25, sad: 0, wet: 0, ...p.eyes }, shut = Math.max(e.lid, blinks(clock, 9) * (1 - e.lid)); this.tongue.visible = lick > 0.04; this.tongue.scale.set(1, 1, Math.max(0.05, lick)); this.tongue.rotation.x = 0.25 + 0.35 * Math.sin(clock * 21) * lick; this.space.updateMatrixWorld(true);
    for (const eye of this.eyes) { eye.show(e, shut); if (p.spot) { A.set(...p.spot); this.space.parent.localToWorld(A); eye.at.worldToLocal(A).normalize(); const q = Math.min(1, 0.6 / Math.max(0.01, Math.hypot(A.x, A.y))); if (A.z > 0) eye.u.look.value.set(A.x * q, A.y * q); } }
  }
  glow(k) { this.u.warm.value = k; }
  remove() { this.gone = true; this.space.removeFromParent(); this.net.dispose(); this.mesh.material.dispose(); this.eyes.forEach((e) => e.remove()); this.tongue.geometry.dispose(); this.tongue.material.dispose(); }
}
