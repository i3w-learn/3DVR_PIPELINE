/**
 * The night over the courtyard: a deep blue that turns to silver mist low down, stars
 * that twinkle, thin high cloud, a few soft clouds that sail, far trees with the
 * lights of a village in them. Where the moon stands the sky is bright round it, and
 * it stays bright there while he is down in the yard.
 *
 * `Path`: the way of light he comes on. It is let down like a strip of silk (`grow`),
 * from the sky over the wall into the yard, and light runs down in it all the time.
 */
import { Puffs } from './angna-cloud.js';
import { FAR, U, mix, quiet, smooth, some } from './angna-stuff.js';

const EYE = [0, 1.26, 0.22], toMoon = () => new THREE.Vector3(FAR[0] - EYE[0], FAR[1] - EYE[1], FAR[2] - EYE[2]).normalize();
/** Soft clouds that sail: where (degrees to the side, degrees up), how large, how many balls. */
const CLOUDS = [[-33, 26, 1.0, 9], [-6, 34, 0.62, 6], [31, 11, 0.8, 7], [52, 27, 1.1, 8], [-58, 13, 1.1, 8]];

export class Sky {
  constructor(root) {
    this.u = { moonAt: { value: toMoon() }, halo: { value: 1 }, spots: U.spots, beat: U.beat };
    this.dome = quiet(new THREE.Mesh(new THREE.SphereGeometry(60, 22, 14), new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
      vertexShader: 'varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `precision highp float; varying vec3 vAt; uniform vec3 moonAt; uniform float halo; uniform float beat; uniform sampler2D spots;
vec2 h22(vec2 p) { vec3 a = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973)); a += dot(a, a.yzx + 33.33); return fract((a.xx + a.yz) * a.zy); }
float stars(vec2 p, float cell, float own, float few) { vec2 id = floor(p / cell), f = p / cell - id, h = h22(id + own), k = h22(id * 1.7 + own + 9.0); if (k.x > few) return 0.0; vec2 at = 0.18 + 0.64 * h; float d = length(f - at) * cell, big = 0.0017 + 0.0021 * k.y * k.y * k.y; float tw = 0.72 + 0.28 * sin(beat * (0.8 + 2.4 * h.y) + h.x * 40.0); return (1.0 - smoothstep(big * 0.55, big * 1.25, d)) * (0.35 + 0.65 * k.y) * tw + 0.22 * exp(-d / (big * 2.4)) * k.y * k.y * tw * (1.0 - smoothstep(0.05 * cell, 0.17 * cell, d)); }
void main() { vec3 d = normalize(vAt); float el = asin(clamp(d.y, -1.0, 1.0)), az = atan(d.x, -d.z);
  vec3 c = mix(vec3(0.052, 0.15, 0.27), vec3(0.0135, 0.052, 0.168), smoothstep(0.0, 0.36, el)); c = mix(c, vec3(0.0042, 0.0135, 0.066), smoothstep(0.24, 0.85, el));
  float ang = acos(clamp(dot(d, moonAt), -1.0, 1.0)); float near = 0.52 * exp(-ang * 7.5) + 0.12 * exp(-ang * 2.4); c += vec3(0.36, 0.52, 0.86) * near * halo;
  // Thin cloud, high up; it lights up near the moon.
  vec2 q = d.xz / (max(d.y, 0.0) + 0.3) * 0.11 + vec2(beat * 0.0009, 0.0); float n = 0.6 * texture2D(spots, q * vec2(1.0, 2.1)).r + 0.3 * texture2D(spots, q * vec2(2.7, 4.4) + 0.3).g + 0.1 * texture2D(spots, q * 7.0).b, veil = smoothstep(0.42, 0.78, n) * smoothstep(0.02, 0.3, el);
  vec2 s = vec2(az * cos(el * 0.8), el); float st = stars(s, 0.075, 3.0, 0.62) + 0.8 * stars(s + 0.37, 0.043, 17.0, 0.4); c += vec3(0.86, 0.92, 1.0) * st * smoothstep(0.07, 0.3, el) * (1.0 - 0.75 * veil) * (1.0 - smoothstep(0.55, 0.12, ang) * 0.8);
  c = mix(c, vec3(0.05, 0.11, 0.24) + vec3(0.42, 0.55, 0.8) * near * 1.3 * halo, 0.5 * veil);
  // Far trees in the mist, a farther row and a nearer one; and lamps in the houses among them.
  float a1 = 0.05 + 0.055 * texture2D(spots, vec2(az * 0.31, 0.21)).r + 0.022 * texture2D(spots, vec2(az * 1.3, 0.6)).g + 0.009 * texture2D(spots, vec2(az * 4.3, 0.1)).b, a2 = 0.018 + 0.06 * texture2D(spots, vec2(az * 0.42 + 0.4, 0.73)).r + 0.02 * texture2D(spots, vec2(az * 1.9, 0.3)).g + 0.01 * texture2D(spots, vec2(az * 5.7, 0.8)).b;
  vec3 mist = vec3(0.05, 0.135, 0.225) + vec3(0.3, 0.42, 0.62) * near * 0.5 * halo; c = mix(c, mix(mist, vec3(0.024, 0.075, 0.125), smoothstep(0.02, 0.09, el)), smoothstep(0.003, -0.003, el - a1)); c = mix(c, mix(mist * 0.8, vec3(0.009, 0.036, 0.058), smoothstep(-0.01, 0.06, el)), smoothstep(0.0025, -0.0025, el - a2));
  for (int i = 0; i < 6; i += 1) { float k = float(i); vec2 w = vec2(-0.36 + 0.27 * k + 0.05 * sin(k * 5.0), 0.062 + 0.012 * sin(k * 3.7)); float r = length((s - w) * vec2(1.0, 0.9)); c += vec3(1.0, 0.5, 0.14) * (1.1 * smoothstep(0.0042, 0.0018, r) + 0.16 * exp(-r / 0.011)) * (0.85 + 0.15 * sin(beat * (1.1 + 0.3 * k) + k)); }
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (h22(gl_FragCoord.xy).x - 0.5) / 160.0; }`,
    }))); this.dome.renderOrder = -10; this.dome.position.set(...EYE); root.add(this.dome);
    this.clouds = new Puffs(40, { order: -5, from: [0.3, 0.85, 0.15], soft: 0.6 }); root.add(this.clouds.mesh);
  }
  /** `halo`: how bright it is where the moon stands (or stood). */
  tick(clock, halo) {
    this.u.halo.value = halo; const c = this.clouds; c.begin(); let n = 0;
    for (const [deg, up, size, many] of CLOUDS) {
      const a = ((deg + clock * 0.11) * Math.PI) / 180, e = (up * Math.PI) / 180, R = 40, X = Math.sin(a) * Math.cos(e) * R, Y = EYE[1] + Math.sin(e) * R, Z = -Math.cos(a) * Math.cos(e) * R, rx = Math.cos(a), rz = Math.sin(a), lit = smooth(1 - Math.hypot(deg - 14, up - 15) / 60);
      for (let i = 0; i < many; i += 1) { const k = many > 1 ? i / (many - 1) - 0.5 : 0, x = k * 11 * size, y = (1.5 * Math.cos(k * 3) * (0.4 + some(n, 731)) - 0.6) * size, w = (3.6 + 2.2 * some(n, 732)) * size * (1 - 0.5 * Math.abs(k)); c.add(X + rx * x, Y + y, Z + rz * x, w * 1.25, w * 0.72, lit > 0.4 ? '#e3edff' : '#b4c9f2', lit > 0.4 ? '#5a7fc2' : '#3f64a6', mix(0.5, 0.74, lit), n * 2.31); n += 1; }
    }
    c.end();
  }
  dispose() { this.clouds.dispose(); this.dome.geometry.dispose(); this.dome.material.dispose(); }
}

/** The line of his way: out of the moon in two wide bends, over the wall, down to where he lands (`LANDS`), and on over the ground to the feet of the children. */
const WAY = [[FAR[0] + 0.1, 6.5, -13.1], [1.9, 5.1, -11.4], [1.75, 3.3, -9.3], [0.45, 2.6, -7.6], [0.3, 1.75, -5.9], [0.98, 0.72, -4.4], [0.86, 0.1, -3.05], [0.42, 0.035, -2.35], [-0.12, 0.03, -1.78], [-0.75, 0.03, -1.52]];
/** Half as wide as the ribbon, far off and near. */
const WIDE = [0.62, 0.4];
export class Path {
  constructor(set) {
    this.line = new THREE.CatmullRomCurve3(WAY.map((p) => new THREE.Vector3(...p)), false, 'centripetal'); this.line.arcLengthDivisions = 400; const rows = 120, cols = 8, at = [], uv = [], index = [], p = new THREE.Vector3(), T = new THREE.Vector3(), see = new THREE.Vector3(), flat = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), eye = new THREE.Vector3(...EYE); let best = 9; this.lands = 0.8;
    for (let i = 0; i <= rows; i += 1) {
      const k = i / rows; this.line.getPointAt(k, p); this.line.getTangentAt(k, T); const w = mix(...WIDE, smooth(k * 1.2)), far = Math.hypot(p.x - 0.84, p.z + 2.95); if (k > 0.4 && far < best) { best = far; this.lands = k; }
      // In the air it shows its broad side to the child, as a ribbon does that rolls; on the ground it lies flat.
      see.subVectors(eye, p).normalize(); S.crossVectors(T, see).normalize(); flat.crossVectors(T, UP).normalize(); if (S.dot(flat) < 0) S.negate(); S.lerp(flat, 0.25 + 0.75 * smooth((0.75 - p.y) / 0.6)).normalize();
      for (let j = 0; j <= cols; j += 1) { const c = (j / cols) * 2 - 1; at.push(p.x + S.x * c * w, Math.max(0.018, p.y + S.y * c * w), p.z + S.z * c * w); uv.push(c, k); }
    }
    for (let i = 0; i < rows; i += 1) for (let j = 0; j < cols; j += 1) { const a = i * (cols + 1) + j, b = a + cols + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); this.u = { grow: { value: 0 }, strong: { value: 1 }, metres: { value: this.line.getLength() }, spots: U.spots, beat: U.beat };
    this.mesh = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // Soft moonlight, a little brighter along both edges like the hem of a silk; slow broad folds lie across it; in it silver dust that drifts down.
      fragmentShader: `uniform float grow; uniform float strong; uniform float beat; uniform float metres; uniform sampler2D spots; varying vec2 vUv;
vec3 h23(vec2 p) { vec3 a = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973)); a += dot(a, a.yxz + 33.33); return fract((a.xxy + a.yzz) * a.zyx); }
float dust(vec2 p, float cell, float own) { vec2 id = floor(p / cell), f = p / cell - id; vec3 h = h23(id + own); vec2 d = (f - 0.22 - 0.56 * h.xy) * cell; float r = 0.009 + 0.016 * h.z * h.z, l = length(d), px = fwidth(p.y) * 0.8; return step(h.y, 0.62) * smoothstep(r + px, max(0.0, r * 0.4 - px), l) * min(1.0, r / (px * 1.4)) * (0.55 + 0.45 * sin(beat * (0.9 + 1.7 * h.x) + h.z * 40.0)); }
void main() { float x = vUv.x, v = vUv.y, m = v * metres, tip = grow * 1.1 - v; float wave = 0.09 * (texture2D(spots, vec2(m * 0.06 - beat * 0.012, 0.31)).r - 0.5), q = abs(x + wave), edge = 1.0 - smoothstep(0.5, 0.97, q), a = edge * smoothstep(0.0, 0.12, tip) * smoothstep(0.0, 0.05, v) * smoothstep(1.0, 0.86, v);
  float fold = 0.5 + 0.5 * sin(m * 1.9 - beat * 0.55 + 1.4 * x + 3.0 * texture2D(spots, vec2(m * 0.05, 0.7)).g), hem = smoothstep(0.42, 0.72, q) * (1.0 - smoothstep(0.74, 0.92, q)); float s = 0.52 + 0.24 * fold + 0.13 * hem;
  vec2 p = vec2(x * 0.45, m - beat * 0.11); float stars = dust(p, 0.15, 3.0) + 0.8 * dust(p + vec2(0.31, beat * 0.05), 0.21, 11.0);
  vec3 c = mix(vec3(0.27, 0.42, 0.88), vec3(0.72, 0.82, 1.0), smoothstep(0.5, 0.95, s)); float head = exp(-(tip - 0.05) * (tip - 0.05) / 0.0016) * edge * step(grow, 0.985) * smoothstep(0.01, 0.06, v) * mix(1.0, 0.1, smoothstep(0.45, 0.72, v)); a *= strong; vec3 light = c * s * a * mix(0.62, 0.46, smoothstep(0.45, 0.8, v)) + vec3(0.93, 0.96, 1.0) * (stars * a * 0.95 + head * strong * 0.45); gl_FragColor = vec4(light, a * 0.62);
  #include <colorspace_fragment>
}` }))); this.mesh.renderOrder = 1; set.add(this.mesh);
  }
  show(grow, strong = 1) { this.u.grow.value = grow; this.u.strong.value = strong; this.mesh.visible = grow > 0.003 && strong > 0.003; }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
