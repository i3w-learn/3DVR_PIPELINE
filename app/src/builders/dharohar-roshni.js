/**
 * Sky and light of every hour in "Monuments of India" (dharohar.js): each step has its own, from a clear morning to the blue of the evening. (roshni: light.)
 *
 * `Aakash` is all that is far: sky, sun, stars, single clouds and the trees or roofs at the edge of the sky, drawn round the child. `Roshni` turns the stage's own lights and
 * puts them back when the lesson is left. In the rooms the light is that of dharohar-dhoop.js. Registers nothing.
 */
import { U, blend, numbers, picture, quiet, some } from './dharohar-stuff.js';

const RAD = Math.PI / 180;
/** Each place has a sky of its own. Where the clouds stand all round: degrees to the right of the view, up, how wide, which one of the sheet (0 to 5 heaps, 6 and 7 veils), 1 when turned round. None behind the words. */
const CLOUDS = {
  station: [[-52, 13, 62, 6, 0], [6, 9, 54, 7, 1], [86, 16, 60, 6, 1], [-112, 20, 62, 7, 0], [150, 14, 66, 6, 0], [-172, 30, 60, 7, 1], [-84, 7, 20, 1, 0], [118, 8, 22, 3, 1]],
  river: [[-66, 31, 58, 7, 0], [96, 30, 60, 6, 1], [-120, 14, 46, 6, 0], [160, 20, 64, 7, 1], [12, 4.5, 30, 7, 0], [80, 6, 26, 6, 0]],
  heaps: [[-61, 11, 19, 0, 0], [-41, 7, 12, 3, 1], [2, 10, 15, 4, 0], [17, 6, 11, 1, 0], [70, 9, 17, 2, 0], [84, 21, 22, 5, 1], [104, 10, 20, 0, 1], [-84, 24, 26, 4, 1], [-116, 12, 20, 2, 0], [138, 14, 26, 3, 0], [166, 9, 20, 1, 1], [-146, 18, 28, 5, 0], [-170, 8, 18, 0, 0]],
  tower: [[-62, 24, 46, 2, 0], [-88, 13, 34, 5, 1], [88, 25, 44, 4, 0], [66, 8, 20, 1, 1], [122, 16, 38, 0, 1], [-130, 22, 44, 3, 0], [168, 26, 48, 2, 1], [8, 41, 34, 6, 0]],
  dusk: [[-48, 8, 50, 7, 0], [2, 13, 46, 6, 1], [70, 7, 52, 7, 1], [118, 14, 56, 6, 0], [-104, 13, 58, 6, 1], [172, 9, 60, 7, 0]],
  sunset: [[-20, 34, 58, 7, 0], [-58, 17, 34, 3, 1], [10, 13, 25, 5, 0], [-38, 8, 40, 6, 0], [26, 7, 36, 7, 1], [80, 20, 36, 1, 0], [-94, 26, 40, 0, 0], [120, 14, 42, 4, 1], [-140, 18, 46, 2, 1], [168, 22, 50, 5, 0]],
  late: [[-70, 22, 60, 6, 0], [110, 26, 64, 7, 1]],
};
/** The edge of the land: how high (radians) the row `f` of three stands at `az`: treetops of a flat country, or roofs. */
const HILLS = `float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float one(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(grain(vec2(i, 3.0)), grain(vec2(i + 1.0, 3.0)), f); }
uniform vec4 rim; /* how high the far trees or roofs stand, how uneven, 1: roofs, how much lower to the right (open sea) */
float ridge(float az, float f) { float x = az * (17.0 - f * 3.0) + f * 7.3, w = one(x + 60.0) * 0.6 + one(x * 3.1 + 90.0) * 0.4; if (rim.z > 0.5) { float b = az * (26.0 + 9.0 * f); w = grain(vec2(floor(b), 5.0 + f)) * step(0.12, grain(vec2(floor(b * 3.0), f))) + 0.12 * step(0.86, grain(vec2(floor(b * 4.0), 8.0 + f))); } float sea = rim.w > 0.0 ? smoothstep(rim.w, rim.w + 0.25, abs(az + 0.1)) : 0.0; return mix(rim.x * (1.0 + (rim.z > 0.5 ? 0.45 : 0.22) * f) + rim.y * (w - 0.3), -0.02, sea); }`;

const C = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, unit = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); };
/** `to`: where the sun stands; `sun`, `power`; `sky`, `ground`, `fill`: the light from all sides; `env`: what shines in brass; `face`: the soft light from the child's side; the colours of the sky; `star`, `far`: the air before the hills. */
export const HOURS = {
  dawn: { to: unit([0.66, 0.36, 0.66]), sun: C('#ffb890'), power: 2.2, sky: C('#b9bfe6'), ground: C('#a88f86'), fill: 1.0, env: 0.3, face: 0.35, top: C('#6f8fce'), low: C('#ffd3bd'), glow: C('#ffb48c'), cloud: C('#ffd9cc'), shade: C('#a79cc4'), far: C('#c3aebd'), star: 0, dark: 0.5, rim: [0.012, 0.008, 0, 0], clouds: 'station', front: 0.9 },
  tajpink: { to: unit([0.84, 0.36, 0.50]), sun: C('#ff9f86'), power: 2.35, sky: C('#bdb2e0'), ground: C('#b8909a'), fill: 0.95, env: 0.3, face: 0.25, top: C('#7f97d4'), low: C('#ffd0c6'), glow: C('#ffab98'), cloud: C('#ffd2cc'), shade: C('#b3a2c8'), far: C('#cfb4c2'), star: 0, dark: 0, rim: [0.006, 0.005, 0, 0], clouds: 'river', front: 0.85 },
  taj: { to: unit([0.84, 0.36, 0.50]), sun: C('#ffd6a8'), power: 2.25, sky: C('#b4c4ec'), ground: C('#c4ac98'), fill: 0.66, env: 0.26, face: 0.35, top: C('#6fa0dc'), low: C('#f8e2d2'), glow: C('#ffe0b8'), cloud: C('#fff4ea'), shade: C('#bcc3dc'), far: C('#cdc6cc'), star: 0, dark: 0, rim: [0.006, 0.005, 0, 0], clouds: 'river', front: 0.85 },
  qutub: { to: unit([-0.56, 0.60, 0.62]), sun: C('#ffe2b8'), power: 3.0, sky: C('#bcd3f2'), ground: C('#a9a078'), fill: 0.85, env: 0.34, face: 0.1, top: C('#3f8bd6'), low: C('#dcebee'), glow: C('#fff2d0'), cloud: C('#fffaf0'), shade: C('#bccbdc'), far: C('#b4c8c4'), star: 0, dark: 0, rim: [0.010, 0.008, 0, 0], clouds: 'heaps', front: 0.75 },
  gate: { to: unit([-0.46, 0.56, 0.72]), sun: C('#ffe0b0'), power: 2.8, sky: C('#c4daf4'), ground: C('#aba27c'), fill: 0.85, env: 0.34, face: 0.08, top: C('#4c8fd2'), low: C('#e6e9de'), glow: C('#fff0cc'), cloud: C('#fff8ec'), shade: C('#bfcada'), far: C('#bcc8c0'), star: 0, dark: 0, rim: [0.010, 0.007, 0, 0], clouds: 'tower', front: 0.78 },
  char: { to: unit([-0.62, 0.42, 0.66]), sun: C('#ff9f78'), power: 0.9, sky: C('#b0a4b4'), ground: C('#a87e60'), fill: 0.95, env: 0.25, face: 0.55, top: C('#27407a'), low: C('#f0a888'), glow: C('#f69a64'), cloud: C('#e8a08c'), shade: C('#66648c'), far: C('#6a5c78'), star: 0.55, dark: 1, rim: [0.022, 0.018, 1, 0], clouds: 'dusk', front: 0.85 },
  sea: { to: unit([-0.09, 0.150, -0.985]), sun: C('#ffa45c'), power: 2.4, sky: C('#e0c0c8'), ground: C('#d8a488'), fill: 1.55, env: 0.3, face: 1.0, top: C('#5273b8'), low: C('#ffbf80'), glow: C('#ff9650'), cloud: C('#ffb890'), shade: C('#8a7aa8'), far: C('#b98a94'), star: 0, dark: 0.6, rim: [0.030, 0.045, 1, 1.05], clouds: 'sunset', disc: 1, front: 0.9 },
  night: { to: unit([-0.5, 0.5, 0.7]), sun: C('#ffbe7c'), power: 1.45, sky: C('#cfae92'), ground: C('#a8744e'), fill: 0.95, env: 0.22, face: 0.7, top: C('#101b48'), low: C('#4a4684'), glow: C('#7a5590'), cloud: C('#6a6aa4'), shade: C('#2c3266'), far: C('#232a58'), star: 1, dark: 1, rim: [0.05, 0.04, 1, 0], clouds: 'late', moon: [-0.42, 0.30, 0], front: 1.0 },
};

const STARS = () => { const W = 1024, H = 256, a = new Float32Array(W * H); for (let i = 0; i < 420; i += 1) { const x = Math.floor(some(i, 1) * W), y = Math.floor(some(i, 2) * H), k = 0.35 + 0.65 * some(i, 3) ** 3, r = i % 12 === 0 ? 1.5 : 0.8 + 0.3 * some(i, 4); for (let q = -4; q <= 4; q += 1) for (let p = -4; p <= 4; p += 1) { const at = ((y + q + H) % H) * W + ((x + p + W) % W); a[at] = Math.max(a[at], k * Math.exp(-((Math.hypot(p, q) / r) ** 2))); } } return numbers(W, H, (u, v) => { const k = a[Math.floor(v * H) * W + Math.floor(u * W)]; return [k, k, k, 1]; }, { repeat: true }); };
export class Aakash {
  constructor(root) {
    const v3 = () => ({ value: new THREE.Vector3() }), u = this.u = { stars: { value: STARS() }, top: v3(), low: v3(), glow: v3(), cloud: v3(), shade: v3(), far: v3(), sunTo: v3(), sunHue: v3(), skyHue: v3(), star: { value: 0 }, moon: v3(), rim: { value: new THREE.Vector4(0.02, 0.02, 0, 0) }, disc: { value: 0 }, beat: U.beat };
    const m = this.mesh = quiet(new THREE.Mesh(new THREE.SphereGeometry(90, 26, 16), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, vertexShader: 'varying vec3 to; void main() { to = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }', fragmentShader: `varying vec3 to; uniform sampler2D stars; uniform vec3 top, low, glow, cloud, shade, far, sunTo, sunHue, skyHue; uniform vec3 moon; uniform float star, beat, disc;
${HILLS}
float two(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(grain(i), grain(i + vec2(1.0, 0.0)), f.x), mix(grain(i + vec2(0.0, 1.0)), grain(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() { vec3 d = normalize(to); float el = asin(clamp(d.y, -1.0, 1.0)), h = max(el, 0.0) / 1.5708, az = atan(d.x, -d.z), s = max(dot(d, sunTo), 0.0);
  vec3 c = mix(low, top, 1.0 - pow(1.0 - h, 3.2)); float wide = exp(-h * 5.0) * pow(max(dot(normalize(vec2(d.x, d.z) + 1e-5), normalize(sunTo.xz)) * 0.5 + 0.5, 0.0), 2.0); c = mix(c, glow, clamp(0.42 * wide + 0.35 * pow(s, 7.0), 0.0, 0.9)); c += glow * (1.0 - star) * 0.3 * pow(s, 60.0);
  if (star > 0.01) { vec2 p = vec2(az * 0.6366, el * 2.4) * 0.8; float k = textureLod(stars, p, 0.0).r, tw = 0.7 + 0.3 * sin(beat * 2.1 + 40.0 * grain(floor(p * 170.0))); c += vec3(0.95, 0.94, 1.0) * k * tw * smoothstep(0.3, 1.0, star) * smoothstep(0.03, 0.2, el) * 1.3; }
  if (star > 0.6) { /* a young moon, seen through her window */ vec3 m = normalize(vec3(moon.x, moon.y, -1.0)), mx = normalize(cross(vec3(0.0, 1.0, 0.0), m)), my = cross(m, mx); vec2 q = vec2(dot(d, mx), dot(d, my)) / 0.05; if (dot(d, m) > 0.0) { float disc = smoothstep(1.04, 0.96, length(q)), cut = smoothstep(0.92, 1.02, length(q - vec2(-0.48, 0.30))); c = mix(c, vec3(1.0, 0.93, 0.74), disc * cut); c += vec3(0.30, 0.27, 0.34) * exp(-dot(q, q) * 0.16) * 0.8; } }
  if (disc > 0.0) { float q = acos(clamp(dot(d, sunTo), -1.0, 1.0)); c = mix(c, vec3(1.0, 0.86, 0.55), disc * smoothstep(0.034, 0.030, q)); c += disc * vec3(0.42, 0.22, 0.07) * exp(-q * 9.0); }
  /* rows of trees or roofs, three deep, the farther the paler */ for (int i = 0; i < 3; i += 1) { float f = float(i), top0 = ridge(az, f) - 0.0 * star; float crowns = 0.006 * (1.0 + f) * two(vec2(az * (60.0 - 12.0 * f), f)) + 0.003 * two(vec2(az * 170.0, f + 4.0)); float e = top0 + crowns - el, a = smoothstep(-0.0015, 0.0025, e); vec2 q = vec2(az, el) * (34.0 - 7.0 * f); q *= 2.2; float leaf = two(q * vec2(1.0, 1.9)) * 0.6 + two(q * vec2(2.7, 5.0)) * 0.4; vec3 wood = mix(vec3(0.045, 0.10, 0.035), vec3(0.16, 0.24, 0.07), leaf) * (sunHue * 0.75 + skyHue * 0.5); c = mix(c, mix(wood, far, vec3(0.52 + 0.17 * f)), a); }
  c += (grain(gl_FragCoord.xy) - 0.5) / 220.0; gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}` }))); m.renderOrder = -10; m.frustumCulled = false; root.add(m); this.cloudy(m);
  }
  /** Single clouds, each lit from where the sun stands: the sheet of "Day and night" (tools/build/jheel-clouds.js) holds how much light comes through from each of six sides. */
  cloudy(on) {
    this.heaps = Object.fromEntries(Object.entries(CLOUDS).map(([name, list]) => { const p = [], cell = [], side = [], id = []; for (const [az, el, wide, kind, back] of list) { const k = p.length / 3; for (const [x, y] of [[-0.5, -0.25], [0.5, -0.25], [0.5, 0.25], [-0.5, 0.25]]) { const e = (el + y * wide) * RAD, a = (az + (x * wide) / Math.cos(el * RAD)) * RAD; p.push(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); cell.push(((kind % 2) + (back ? -x : x) + 0.5) * 0.5, 1 - (Math.floor(kind / 2) + 0.5 - y * 2) * 0.25); side.push(back ? -1 : 1); } id.push(k, k + 1, k + 2, k, k + 2, k + 3); }
      const g = new THREE.BufferGeometry(); for (const [n, l, s] of [['position', p, 3], ['cell', cell, 2], ['side', side, 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(l, s)); g.setIndex(id); return [name, g]; })); const g = this.heaps.station; this.sheets = [picture('jheel_clouds.webp', { raw: true }), picture('jheel_cloudlight.webp', { raw: true })];
    const m = this.clouds = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...this.u, A: { value: this.sheets[0] }, B: { value: this.sheets[1] } }, side: THREE.DoubleSide, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false, fog: false, toneMapped: false, vertexShader: 'attribute vec2 cell; attribute float side; varying vec2 vCell; varying vec3 to; varying float vSide; void main() { vCell = cell; to = position; vSide = side; gl_Position = projectionMatrix * modelViewMatrix * vec4(position * 88.0, 1.0); gl_Position.z = gl_Position.w * 0.99998; }', fragmentShader: `varying vec2 vCell; varying vec3 to; varying float vSide; uniform sampler2D A, B; uniform vec3 cloud, shade, glow, low, sunTo; uniform float star;
${HILLS}
void main() { vec4 a = texture2D(A, vCell); if (a.a < 0.004) discard; vec3 b = texture2D(B, vCell).rgb, d = normalize(to), h = normalize(vec3(-d.x, 0.0, -d.z)), r = normalize(vec3(-d.z, 0.0, d.x)) * vSide; vec3 l = vec3(dot(sunTo, r), sunTo.y, dot(sunTo, h)), p = max(l, 0.0), n = max(-l, 0.0); p *= p; n *= n;
  float sun = a.r * p.x + a.g * n.x + a.b * p.y + b.r * n.y + b.g * p.z + b.b * n.z, open = 0.46 * a.b + 0.3 * b.g + 0.24 * b.r; vec3 c = mix(shade, cloud, clamp(0.02 + 0.60 * sun + 0.36 * open, 0.0, 1.0)); c += glow * 0.25 * pow(max(dot(d, sunTo), 0.0), 9.0);
  float el = asin(clamp(d.y, -1.0, 1.0)), az = atan(d.x, -d.z), rim = max(ridge(az, 0.0), max(ridge(az, 1.0), ridge(az, 2.0))) - 0.0 * star; c = mix(low, c, 0.55 + 0.45 * smoothstep(0.2, 0.6, el)); gl_FragColor = vec4(c, a.a * smoothstep(rim + 0.004, rim + 0.03, el) * (0.96 - 0.5 * star));
  #include <colorspace_fragment>
}` }))); m.renderOrder = -9; m.frustumCulled = false; on.add(m);
  }
  show(h, eye, lift = 0) { this.mesh.position.copy(eye); this.mesh.rotation.x = lift; this.clouds.geometry = this.heaps[h.clouds] ?? this.heaps.heaps; const { u } = this, set = (q, c) => q.value.set(...c); for (const n of ['top', 'low', 'glow', 'cloud', 'shade', 'far']) set(u[n], h[n]); u.rim.value.set(...(h.rim ?? [0.02, 0.02, 0, 0])); u.disc.value = h.disc ?? 0; set(u.moon, h.moon ?? [9, 0.3, 0]); set(u.sunTo, h.to); set(u.sunHue, h.sun.map((v) => v * h.power * 0.4)); set(u.skyHue, h.sky.map((v) => v * h.fill)); u.star.value = h.star; }
  remove() { for (const m of this.sheets) m.dispose(); for (const g of Object.values(this.heaps)) g.dispose(); this.clouds.material.dispose(); this.u.stars.value.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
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
