/**
 * Sky, mountains and light of "Naming words" (dhalaan.js): a little after sunrise in the hills, golden and low from the left, with mist in the valley. (roshni: light.)
 *
 * `Aakash` is all that is far: the sky, soft clouds, the snow mountains and the valley all round (dhalaan_pahad.webp), and below them the mist, so that the picture
 * is whole also when the child turns round or looks down over the wall. `Roshni` turns the stage's own lights and puts them back when the lesson is left. Registers nothing.
 */
import { U, picture, quiet } from './dhalaan-stuff.js';

const RAD = Math.PI / 180, C = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, unit = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); };
/** Where the clouds stand all round: degrees to the right, up, how wide, which one of the sheet, 1 when turned round. */
const CLOUDS = [[-58, 40, 30, 2, 1], [66, 41, 32, 0, 0], [22, 50, 34, 4, 1], [-20, 55, 30, 3, 0], [104, 32, 30, 5, 0], [-106, 34, 30, 1, 1], [142, 26, 32, 0, 1], [-146, 28, 30, 4, 0], [178, 24, 30, 2, 0], [-86, 22, 34, 6, 0], [126, 16, 38, 7, 0]];
/** `to`: where the sun stands; `sun`, `power`; `sky`, `ground`, `fill`: the light from all sides; `env`: what shines in brass and eyes; `face`: the soft light from the child's side; `front`: the warm light that lies on people only; `haze`: the air between the houses. */
export const HOURS = { subah: { to: unit([0.88, 0.40, 0.34]), sun: C('#ffbe78'), power: 3.7, sky: C('#a9bfe6'), ground: C('#a08762'), fill: 0.74, env: 0.32, face: 0.20, front: 0.92, top: C('#4a86bd'), low: C('#f7d9ae'), glow: C('#ffc077'), cloud: C('#ffe7c4'), shade: C('#b9acc0'), haze: C('#d8cbb4'), mist: C('#f1dcb8'), dark: 0.35 } };

export class Aakash {
  constructor(root) {
    const v3 = () => ({ value: new THREE.Vector3() }), u = this.u = { hills: { value: this.hills = picture('dhalaan_pahad.webp') }, top: v3(), low: v3(), glow: v3(), cloud: v3(), shade: v3(), haze: v3(), sunTo: v3(), beat: U.beat, turned: { value: 0 } }; this.hills.wrapS = THREE.RepeatWrapping; this.hills.generateMipmaps = false; this.hills.minFilter = THREE.LinearFilter;
    const m = this.mesh = quiet(new THREE.Mesh(new THREE.SphereGeometry(90, 26, 16), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, vertexShader: 'varying vec3 to; void main() { to = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }', fragmentShader: `varying vec3 to; uniform sampler2D hills; uniform vec3 top, low, glow, haze, sunTo; uniform float beat;
float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float two(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(grain(i), grain(i + vec2(1.0, 0.0)), f.x), mix(grain(i + vec2(0.0, 1.0)), grain(i + vec2(1.0, 1.0)), f.x), f.y); }
float across(float d) { return d < -70.0 ? (d + 180.0) / 110.0 * 0.125 : d > 70.0 ? 0.875 + (d - 70.0) / 110.0 * 0.125 : 0.125 + (d + 70.0) / 140.0 * 0.75; }
void main() { vec3 d = normalize(to); float el = degrees(asin(clamp(d.y, -1.0, 1.0))), h = clamp(el / 90.0, 0.0, 1.0), az = degrees(atan(d.x, -d.z)), s = max(dot(d, sunTo), 0.0), near = pow(max(dot(normalize(vec2(d.x, d.z) + 1e-5), normalize(sunTo.xz)) * 0.5 + 0.5, 0.0), 2.0);
  vec3 c = mix(mix(vec3(0.62, 0.76, 0.86), low, 0.25 + 0.75 * near), top, 1.0 - pow(1.0 - h, 4.6)); c = mix(c, glow, clamp(0.5 * exp(-h * 6.0) * near + 0.35 * pow(s, 7.0), 0.0, 0.9)); c += glow * 0.35 * pow(s, 60.0);
  if (el < 22.0) { float turn = az - 34.0; turn = turn < -180.0 ? turn + 360.0 : turn; vec4 p = texture2D(hills, vec2(across(turn), clamp((el * 0.92 + 12.0) / 34.0, 0.002, 0.998))); vec3 q = p.rgb * p.rgb * vec3(1.06, 0.98, 0.86); q = mix(q, mix(haze, low, 0.35 * near) * 0.98, 0.22 + 0.52 * smoothstep(6.0, -2.0, el)); c = mix(c, q, p.a); }
  if (el < -6.0) { /* the floor of the valley: woods and fields under a sea of mist that drifts */ vec2 g = d.xz / max(0.06, -d.y); float n = two(g * 0.55 + 3.0) * 0.6 + two(g * 1.7) * 0.4, mist = two(g * vec2(0.5, 0.8) + vec2(beat * 0.012, 0.0)) * 0.6 + two(g * 1.6 - vec2(beat * 0.018, 0.0)) * 0.4; vec3 v = mix(vec3(0.10, 0.17, 0.07), vec3(0.32, 0.36, 0.14), n); v = mix(v, haze * vec3(1.04, 1.02, 1.0), 0.45 + 0.45 * smoothstep(0.30, 0.66, mist)); c = mix(c, v, smoothstep(-6.0, -11.5, el)); }
  c += (grain(gl_FragCoord.xy) - 0.5) / 220.0; gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}` }))); m.renderOrder = -10; m.frustumCulled = false; root.add(m); this.cloudy(m);
  }
  /** Single clouds, each lit from where the sun stands: the sheet of "Day and night" (tools/build/jheel-clouds.js) holds how much light comes through from each of six sides. */
  cloudy(on) {
    const p = [], cell = [], side = [], id = []; for (const [az, el, wide, kind, back] of CLOUDS) { const k = p.length / 3; for (const [x, y] of [[-0.5, -0.25], [0.5, -0.25], [0.5, 0.25], [-0.5, 0.25]]) { const e = (el + y * wide) * RAD, a = (az + (x * wide) / Math.cos(el * RAD)) * RAD; p.push(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); cell.push(((kind % 2) + (back ? -x : x) + 0.5) * 0.5, 1 - (Math.floor(kind / 2) + 0.5 - y * 2) * 0.25); side.push(back ? -1 : 1); } id.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    const g = new THREE.BufferGeometry(); for (const [n, l, s] of [['position', p, 3], ['cell', cell, 2], ['side', side, 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(l, s)); g.setIndex(id); this.sheets = [picture('jheel_clouds.webp', { raw: true }), picture('jheel_cloudlight.webp', { raw: true })];
    const m = this.clouds = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...this.u, A: { value: this.sheets[0] }, B: { value: this.sheets[1] } }, side: THREE.DoubleSide, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false, fog: false, toneMapped: false, vertexShader: 'attribute vec2 cell; attribute float side; varying vec2 vCell; varying vec3 to; varying float vSide; void main() { vCell = cell; to = position; vSide = side; gl_Position = projectionMatrix * modelViewMatrix * vec4(position * 88.0, 1.0); gl_Position.z = gl_Position.w * 0.99998; }', fragmentShader: `varying vec2 vCell; varying vec3 to; varying float vSide; uniform sampler2D A, B; uniform vec3 cloud, shade, glow, low, sunTo;
void main() { vec4 a = texture2D(A, vCell); if (a.a < 0.004) discard; vec3 b = texture2D(B, vCell).rgb, d = normalize(to), h = normalize(vec3(-d.x, 0.0, -d.z)), r = normalize(vec3(-d.z, 0.0, d.x)) * vSide; vec3 l = vec3(dot(sunTo, r), sunTo.y, dot(sunTo, h)), p = max(l, 0.0), n = max(-l, 0.0); p *= p; n *= n;
  float sun = a.r * p.x + a.g * n.x + a.b * p.y + b.r * n.y + b.g * p.z + b.b * n.z, open = 0.46 * a.b + 0.3 * b.g + 0.24 * b.r; vec3 c = mix(shade, cloud, clamp(0.02 + 0.60 * sun + 0.36 * open, 0.0, 1.0)); c += glow * 0.25 * pow(max(dot(d, sunTo), 0.0), 9.0);
  gl_FragColor = vec4(mix(low, c, 0.80), a.a * 0.92);
  #include <colorspace_fragment>
}` }))); m.renderOrder = -9; m.frustumCulled = false; on.add(m);
  }
  show(h, eye) { this.mesh.position.copy(eye); for (const n of ['top', 'low', 'glow', 'cloud', 'shade', 'haze']) this.u[n].value.set(...h[n]); }
  turn(q, h) { this.mesh.rotation.y = q; this.u.sunTo.value.set(...h.to); }
  remove() { for (const m of [...this.sheets, this.hills]) m.dispose(); this.clouds.geometry.dispose(); this.clouds.material.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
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
