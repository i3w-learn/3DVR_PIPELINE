/**
 * Sky and light of every hour in "Places around us" (nukkad.js): each step has its own, from a clear morning to the blue of the evening. (roshni: light.)
 *
 * `Aakash` is all that is far: sky, sun, stars, single clouds and the wooded hills behind the village, drawn round the child. `Roshni` turns the stage's own lights and
 * puts them back when the lesson is left. In the rooms the light is that of nukkad-dhoop.js. Registers nothing.
 */
import { U, blend, numbers, picture, quiet, some } from './nukkad-stuff.js';

const RAD = Math.PI / 180;
/** Where the clouds stand all round: degrees to the right, up, how wide, which one of the sheet (0 to 5 heaps, 6 and 7 veils), 1 when turned round. None behind the words. */
const CLOUDS = [[34, 27, 30, 0, 0], [-46, 23, 26, 2, 1], [62, 19, 22, 4, 0], [-22, 17.5, 13, 3, 0], [14, 17, 12, 1, 1], [-74, 30, 30, 4, 1], [92, 28, 28, 2, 0], [-104, 20, 22, 5, 0], [118, 20, 24, 0, 1], [-134, 31, 30, 1, 0], [148, 32, 32, 3, 1], [-160, 20, 24, 2, 0], [178, 22, 20, 5, 1], [-86, 14, 40, 6, 0], [130, 13, 44, 7, 0], [-176, 40, 40, 6, 1]];
/** The rim of the wooded hills: how high (radians) the ridge `f` of three stands at `az`. */
const HILLS = `float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float one(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(grain(vec2(i, 3.0)), grain(vec2(i + 1.0, 3.0)), f); }
float ridge(float az, float f) { float x = az * (2.4 + f * 1.7) + f * 7.3; return 0.225 - 0.062 * f + (0.085 - 0.018 * f) * (one(x + 20.0) * 0.7 + one(x * 2.7 + 9.0) * 0.3 - 0.3); }`;

const C = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, unit = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); };
/** `to`: where the sun stands; `sun`, `power`; `sky`, `ground`, `fill`: the light from all sides; `env`: what shines in brass; `face`: the soft light from the child's side; the colours of the sky; `star`, `far`: the air before the hills. */
export const HOURS = {
  morning: { to: unit([-0.86, 0.52, 0.56]), sun: C('#ffd59a'), power: 3.3, sky: C('#bcd3f2'), ground: C('#b39a74'), fill: 0.72, env: 0.34, face: 0.12, top: C('#3a86d2'), low: C('#e6eee6'), glow: C('#fff0c8'), cloud: C('#fffaf0'), shade: C('#bccbdc'), far: C('#b9d0d8'), star: 0, dark: 0 },
  day: { to: unit([-0.7, 0.72, 0.56]), sun: C('#ffe8c4'), power: 3.0, sky: C('#c4daf4'), ground: C('#b8a27c'), fill: 0.9, env: 0.4, face: 0.0, top: C('#3a86d2'), low: C('#dcecf2'), glow: C('#fff6da'), cloud: C('#ffffff'), shade: C('#bccbdc'), far: C('#b4cede'), star: 0, dark: 0 },
  gold: { to: unit([-0.84, 0.34, 0.52]), sun: C('#ffbe78'), power: 2.9, sky: C('#c6cdea'), ground: C('#b0906c'), fill: 0.78, env: 0.34, face: 0.1, top: C('#3f7cc4'), low: C('#ffe0b0'), glow: C('#ffcf8a'), cloud: C('#fff0d8'), shade: C('#b9b6cc'), far: C('#c0bcc4'), star: 0, dark: 0.12 },
  evening: { dark: 1, to: unit([-0.5, 0.4, -0.76]), sun: C('#8fa4e8'), power: 0.55, sky: C('#7d88cc'), ground: C('#5a4f74'), fill: 0.6, env: 0.2, face: 0.0, top: C('#152255'), low: C('#6a5f9c'), glow: C('#b06a86'), cloud: C('#8a80b8'), shade: C('#3f4680'), far: C('#4a4f88'), star: 1 },
  pink: { to: unit([-0.78, 0.30, 0.58]), sun: C('#ffb08a'), power: 2.3, sky: C('#c4b4dc'), ground: C('#a8848a'), fill: 0.92, env: 0.32, face: 0.45, top: C('#5a78c0'), low: C('#ffc0b0'), glow: C('#ff9c94'), cloud: C('#ffc4c0'), shade: C('#a890bc'), far: C('#b49ab4'), star: 0, dark: 0.5 },
  lamps: { to: unit([-0.72, 0.32, 0.62]), sun: C('#ffa468'), power: 1.0, sky: C('#969cd8'), ground: C('#86707c'), fill: 0.95, env: 0.25, face: 0.95, top: C('#20347c'), low: C('#e88f86'), glow: C('#f0806a'), cloud: C('#d890a0'), shade: C('#5c5894'), far: C('#6c6296'), star: 0.8, dark: 1 },
  dusk: { to: unit([-0.72, 0.30, 0.62]), sun: C('#ff9a58'), power: 1.35, sky: C('#a3a8dc'), ground: C('#94747a'), fill: 1.05, env: 0.28, face: 0.95, top: C('#33509a'), low: C('#ffac74'), glow: C('#ff8a48'), cloud: C('#ffb08c'), shade: C('#7d74a6'), far: C('#8a7aa6'), star: 0.35, dark: 0.85 },
};

const STARS = () => { const W = 1024, H = 256, a = new Float32Array(W * H); for (let i = 0; i < 420; i += 1) { const x = Math.floor(some(i, 1) * W), y = Math.floor(some(i, 2) * H), k = 0.35 + 0.65 * some(i, 3) ** 3, r = i % 12 === 0 ? 1.5 : 0.8 + 0.3 * some(i, 4); for (let q = -4; q <= 4; q += 1) for (let p = -4; p <= 4; p += 1) { const at = ((y + q + H) % H) * W + ((x + p + W) % W); a[at] = Math.max(a[at], k * Math.exp(-((Math.hypot(p, q) / r) ** 2))); } } return numbers(W, H, (u, v) => { const k = a[Math.floor(v * H) * W + Math.floor(u * W)]; return [k, k, k, 1]; }, { repeat: true }); };
export class Aakash {
  constructor(root) {
    const v3 = () => ({ value: new THREE.Vector3() }), u = this.u = { stars: { value: STARS() }, top: v3(), low: v3(), glow: v3(), cloud: v3(), shade: v3(), far: v3(), sunTo: v3(), sunHue: v3(), skyHue: v3(), star: { value: 0 }, moon: v3(), beat: U.beat };
    const m = this.mesh = quiet(new THREE.Mesh(new THREE.SphereGeometry(90, 26, 16), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, vertexShader: 'varying vec3 to; void main() { to = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }', fragmentShader: `varying vec3 to; uniform sampler2D stars; uniform vec3 top, low, glow, cloud, shade, far, sunTo, sunHue, skyHue; uniform vec3 moon; uniform float star, beat;
${HILLS}
float two(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(grain(i), grain(i + vec2(1.0, 0.0)), f.x), mix(grain(i + vec2(0.0, 1.0)), grain(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() { vec3 d = normalize(to); float el = asin(clamp(d.y, -1.0, 1.0)), h = max(el, 0.0) / 1.5708, az = atan(d.x, -d.z), s = max(dot(d, sunTo), 0.0);
  vec3 c = mix(low, top, 1.0 - pow(1.0 - h, 3.2)); float wide = exp(-h * 5.0) * pow(max(dot(normalize(vec2(d.x, d.z) + 1e-5), normalize(sunTo.xz)) * 0.5 + 0.5, 0.0), 2.0); c = mix(c, glow, clamp(0.42 * wide + 0.35 * pow(s, 7.0), 0.0, 0.9)); c += glow * (1.0 - star) * 0.3 * pow(s, 60.0);
  if (star > 0.01) { vec2 p = vec2(az * 0.6366, el * 2.4) * 0.8; float k = textureLod(stars, p, 0.0).r, tw = 0.7 + 0.3 * sin(beat * 2.1 + 40.0 * grain(floor(p * 170.0))); c += vec3(0.95, 0.94, 1.0) * k * tw * smoothstep(0.3, 1.0, star) * smoothstep(0.03, 0.2, el) * 1.3; }
  if (star > 0.6) { /* a young moon, seen through her window */ vec3 m = normalize(vec3(moon.x, moon.y, -1.0)), mx = normalize(cross(vec3(0.0, 1.0, 0.0), m)), my = cross(m, mx); vec2 q = vec2(dot(d, mx), dot(d, my)) / 0.05; if (dot(d, m) > 0.0) { float disc = smoothstep(1.04, 0.96, length(q)), cut = smoothstep(0.92, 1.02, length(q - vec2(-0.48, 0.30))); c = mix(c, vec3(1.0, 0.93, 0.74), disc * cut); c += vec3(0.30, 0.27, 0.34) * exp(-dot(q, q) * 0.16) * 0.8; } }
  /* wooded hills, three deep, the farther the paler */ for (int i = 0; i < 3; i += 1) { float f = float(i), top0 = ridge(az, f) - 0.15 * star; float crowns = 0.006 * (1.0 + f) * two(vec2(az * (60.0 - 12.0 * f), f)) + 0.003 * two(vec2(az * 170.0, f + 4.0)); float e = top0 + crowns - el, a = smoothstep(-0.0015, 0.0025, e); vec2 q = vec2(az, el) * (34.0 - 7.0 * f); float leaf = two(q * vec2(1.0, 1.9)) * 0.6 + two(q * vec2(2.7, 5.0)) * 0.4; vec3 wood = mix(vec3(0.045, 0.10, 0.035), vec3(0.16, 0.24, 0.07), leaf) * (sunHue * 0.75 + skyHue * 0.5); c = mix(c, mix(wood, far, vec3(0.74 - 0.21 * f)), a); }
  c += (grain(gl_FragCoord.xy) - 0.5) / 220.0; gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}` }))); m.renderOrder = -10; m.frustumCulled = false; root.add(m); this.cloudy(m);
  }
  /** Single clouds, each lit from where the sun stands: the sheet of "Day and night" (tools/build/jheel-clouds.js) holds how much light comes through from each of six sides. */
  cloudy(on) {
    const p = [], cell = [], side = [], id = []; for (const [az, el, wide, kind, back] of CLOUDS) { const k = p.length / 3; for (const [x, y] of [[-0.5, -0.25], [0.5, -0.25], [0.5, 0.25], [-0.5, 0.25]]) { const e = (el + y * wide) * RAD, a = (az + (x * wide) / Math.cos(el * RAD)) * RAD; p.push(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); cell.push(((kind % 2) + (back ? -x : x) + 0.5) * 0.5, 1 - (Math.floor(kind / 2) + 0.5 - y * 2) * 0.25); side.push(back ? -1 : 1); } id.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    const g = new THREE.BufferGeometry(); for (const [n, l, s] of [['position', p, 3], ['cell', cell, 2], ['side', side, 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(l, s)); g.setIndex(id); this.sheets = [picture('jheel_clouds.webp', { raw: true }), picture('jheel_cloudlight.webp', { raw: true })];
    const m = this.clouds = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...this.u, A: { value: this.sheets[0] }, B: { value: this.sheets[1] } }, side: THREE.DoubleSide, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false, fog: false, toneMapped: false, vertexShader: 'attribute vec2 cell; attribute float side; varying vec2 vCell; varying vec3 to; varying float vSide; void main() { vCell = cell; to = position; vSide = side; gl_Position = projectionMatrix * modelViewMatrix * vec4(position * 88.0, 1.0); gl_Position.z = gl_Position.w * 0.99998; }', fragmentShader: `varying vec2 vCell; varying vec3 to; varying float vSide; uniform sampler2D A, B; uniform vec3 cloud, shade, glow, low, sunTo; uniform float star;
${HILLS}
void main() { vec4 a = texture2D(A, vCell); if (a.a < 0.004) discard; vec3 b = texture2D(B, vCell).rgb, d = normalize(to), h = normalize(vec3(-d.x, 0.0, -d.z)), r = normalize(vec3(-d.z, 0.0, d.x)) * vSide; vec3 l = vec3(dot(sunTo, r), sunTo.y, dot(sunTo, h)), p = max(l, 0.0), n = max(-l, 0.0); p *= p; n *= n;
  float sun = a.r * p.x + a.g * n.x + a.b * p.y + b.r * n.y + b.g * p.z + b.b * n.z, open = 0.46 * a.b + 0.3 * b.g + 0.24 * b.r; vec3 c = mix(shade, cloud, clamp(0.02 + 0.60 * sun + 0.36 * open, 0.0, 1.0)); c += glow * 0.25 * pow(max(dot(d, sunTo), 0.0), 9.0);
  float el = asin(clamp(d.y, -1.0, 1.0)), az = atan(d.x, -d.z), rim = max(ridge(az, 0.0), max(ridge(az, 1.0), ridge(az, 2.0))) - 0.15 * star; c = mix(low, c, 0.55 + 0.45 * smoothstep(0.2, 0.6, el)); gl_FragColor = vec4(c, a.a * smoothstep(rim + 0.004, rim + 0.03, el) * (0.96 - 0.5 * star));
  #include <colorspace_fragment>
}` }))); m.renderOrder = -9; m.frustumCulled = false; on.add(m);
  }
  show(h, eye) { this.mesh.position.copy(eye); const { u } = this, set = (q, c) => q.value.set(...c); for (const n of ['top', 'low', 'glow', 'cloud', 'shade', 'far']) set(u[n], h[n]); set(u.sunTo, h.to); set(u.sunHue, h.sun.map((v) => v * h.power * 0.4)); set(u.skyHue, h.sky.map((v) => v * h.fill)); u.star.value = h.star; }
  remove() { for (const m of this.sheets) m.dispose(); this.clouds.geometry.dispose(); this.clouds.material.dispose(); this.u.stars.value.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

export class Roshni {
  constructor(set) { this.set = set; this.face = new THREE.DirectionalLight('#fff0dc', 0.3); this.face.position.set(1.6, 3.0, 5); this.face.target.position.set(0, 1.0, -4); set.add(this.face, this.face.target); this.p = new THREE.Vector3(); }
  /** `h`: an hour (or two blended); `middle`: what the shadows are thrown round, `wide` metres to each side. */
  show(h, scene, middle, wide) {
    const sun = document.querySelector('#sun')?.getObject3D('light'), fill = document.querySelector('#sun-sky')?.getObject3D('light'); if (!sun || !fill) return; const el = sun.el?.object3D ?? sun.parent, cam = sun.shadow.camera; this.was ??= { sun, fill, scene, el, p: el.position.clone(), s: sun.intensity, c: sun.color.clone(), f: fill.intensity, a: fill.color.clone(), g: fill.groundColor.clone(), e: scene.environmentIntensity, n: sun.shadow.normalBias, b: sun.shadow.bias, t: sun.target.position.clone(), cam: [cam.left, cam.right, cam.top, cam.bottom, cam.near, cam.far] };
    const { p } = this; this.set.localToWorld(p.set(...middle)); el.position.copy(p).addScaledVector(this.v ??= new THREE.Vector3(), 0); el.position.set(p.x + h.to[0] * 14, p.y + h.to[1] * 14, p.z + h.to[2] * 14); el.updateMatrixWorld(); if (!sun.target.parent) scene.add(sun.target); sun.target.position.copy(p); sun.target.updateMatrixWorld(); sun.color.setRGB(...h.sun); sun.intensity = h.power; sun.shadow.normalBias = wide > 3 ? 0.03 : 0.012; sun.shadow.bias = wide > 3 ? -0.0008 : -0.0004;
    if (cam.right !== wide || cam.far !== 26) { cam.left = cam.bottom = -wide; cam.right = cam.top = wide; cam.near = 2; cam.far = 26; cam.updateProjectionMatrix(); }
    fill.color.setRGB(...h.sky); fill.groundColor.setRGB(...h.ground); fill.intensity = h.fill; scene.environmentIntensity = h.env; this.face.intensity = h.face;
  }
  remove() { const w = this.was; if (w) { w.sun.color.copy(w.c); w.sun.intensity = w.s; w.sun.shadow.normalBias = w.n; w.sun.shadow.bias = w.b; w.el.position.copy(w.p); w.sun.target.position.copy(w.t); w.fill.color.copy(w.a); w.fill.groundColor.copy(w.g); w.fill.intensity = w.f; w.scene.environmentIntensity = w.e; const c = w.sun.shadow.camera; [c.left, c.right, c.top, c.bottom, c.near, c.far] = w.cam; c.updateProjectionMatrix(); } this.face.dispose(); }
}
export const between = (a, b, k) => (k <= 0 ? HOURS[a] : k >= 1 ? HOURS[b] : blend(HOURS[a], HOURS[b], k));
