/**
 * Water of "Monuments of India" (dharohar.js): the long pool before the Taj Mahal and the harbour before the Gateway. (paani: water.)
 *
 * The mirror is true: when a step begins, the place is painted ONCE as it is seen from under the water, from where the child's eyes are mirrored; what stands far off does not move against
 * itself when the head moves a little, so this one picture serves every look and both eyes, and no triangle is drawn twice in the pictures that follow. Small waves bend the look; a falling
 * drop sends rings. The sun lays its road on the waves. Registers nothing.
 */
import { U, quiet } from './dharohar-stuff.js';

export class Paani {
  constructor() {
    this.cam = new THREE.PerspectiveCamera(74, 1.6, 0.5, 700); this.count = 0;
    this.u = { shot: { value: null }, look: { value: new THREE.Matrix4() }, beat: U.beat, drop: { value: new THREE.Vector4(0, 0, 0, 0) }, wave: { value: 1 }, deep: { value: new THREE.Vector3(0.05, 0.08, 0.075) }, skyLow: { value: new THREE.Vector3() }, skyTop: { value: new THREE.Vector3() }, sunTo: { value: new THREE.Vector3(0, 1, 0) }, road: { value: 0 }, sunHue: { value: new THREE.Vector3(1, 0.6, 0.3) }, spin: { value: new THREE.Matrix3() }, boats: { value: Array.from({ length: 3 }, () => new THREE.Vector4()) } };
    this.stuff = new THREE.ShaderMaterial({ uniforms: this.u, fog: false, vertexShader: 'varying vec3 at, own; void main() { own = position; vec4 w = modelMatrix * vec4(position, 1.0); at = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: /* glsl */ `
varying vec3 at, own; uniform sampler2D shot; uniform mat4 look; uniform float beat, wave, road; uniform vec4 drop; uniform vec3 deep, skyLow, skyTop, sunTo, sunHue; uniform mat3 spin; uniform vec4 boats[3];
float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1.0, 0.0)), f.x), mix(dice(i + vec2(0.0, 1.0)), dice(i + vec2(1.0, 1.0)), f.x), f.y); }
vec2 lean(vec2 p, float far) { /* how the water leans: long waves everywhere, small ones only near */ float t = beat; vec2 g = vec2(0.0); g += vec2(0.8, 0.6) * cos(dot(p, vec2(0.8, 0.6)) * 1.9 + t * 1.3); g += vec2(-0.5, 0.86) * cos(dot(p, vec2(-0.5, 0.86)) * 3.1 - t * 1.7 + 1.0); g += vec2(0.97, -0.2) * cos(dot(p, vec2(0.97, -0.2)) * 5.3 + t * 2.3 + 2.4) * 0.8; float near = 1.0 / (1.0 + far * 0.06); vec2 q = p * 5.5 + vec2(t * 0.55, -t * 0.4); g += near * 2.2 * vec2(soft(q + vec2(0.4, 0.0)) - soft(q - vec2(0.4, 0.0)), soft(q + vec2(0.0, 0.4)) - soft(q - vec2(0.0, 0.4))); q = p * 1.3 + vec2(-t * 0.3, t * 0.22); g += 2.4 * vec2(soft(q + vec2(0.4, 0.0)) - soft(q - vec2(0.4, 0.0)), soft(q + vec2(0.0, 0.4)) - soft(q - vec2(0.0, 0.4))); return g; }
vec3 mirror(vec3 r) { vec4 c = look * vec4(r, 0.0); vec3 sky = mix(skyLow, skyTop, smoothstep(0.0, 0.75, r.y)); if (c.w <= 0.0) return sky; vec2 q = c.xy / c.w; vec2 e = smoothstep(vec2(1.0), vec2(0.90), abs(q)); return mix(sky, texture2D(shot, q * 0.5 + 0.5).rgb, e.x * e.y); }
void main() {
  vec3 to = at - cameraPosition; float far = length(to); vec3 d = to / far; vec2 g = lean(own.xz, far) * wave * 0.0042;
  if (drop.z > 0.0) { vec2 v = own.xz - drop.xy; float l = length(v), front = drop.z * 0.62, ring = sin((l - front) * 21.0) * exp(-pow((l - front) * 2.6, 2.0)) + 0.6 * sin((l - front * 0.62) * 26.0) * exp(-pow((l - front * 0.62) * 3.2, 2.0)); g += normalize(v + 1e-4) * ring * 0.085 * drop.w; }
  vec3 G = spin * vec3(g.x, 0.0, g.y), n = normalize(vec3(-G.x, 1.0, -G.z)), r = reflect(d, n); r.y = abs(r.y) + 0.001; vec3 c;
  if (wave < 2.0) c = mirror(r); else { /* rough water pulls every picture long */ c = vec3(0.0); for (int i = 0; i < 5; i++) { float k = (float(i) - 1.6) * 0.022 * min(wave, 6.0) * 0.4; c += mirror(normalize(vec3(r.x + 0.4 * k * (soft(own.xz * 2.0) - 0.5), max(r.y + k, 0.002), r.z))); } c *= 0.2; }
  float up = clamp(-d.y, 0.0, 1.0), f = mix(0.60, 0.96, pow(1.0 - up, 3.0)); c = mix(deep, c, f);
  if (road > 0.0) { vec3 s = normalize(vec3(sunTo.x, max(sunTo.y, 0.02), sunTo.z)); vec2 a = normalize(d.xz), b = normalize(s.xz); float side = a.x * b.y - a.y * b.x, ahead = dot(a, b), q = soft(own.xz * vec2(1.3, 2.9) + vec2(beat * 0.5, -beat * 0.9)) * 0.6 + soft(own.xz * vec2(3.7, 7.0) - vec2(beat * 0.8, beat * 0.6)) * 0.4; float wide = 0.045 + 0.10 * up; float on = ahead > 0.0 ? exp(-side * side / (wide * wide)) : 0.0; float spark = mix(smoothstep(0.50, 0.72, q), 0.62, smoothstep(30.0, 160.0, far)); c += road * sunHue * on * spark * (1.15 + 0.5 * smoothstep(0.7, 0.85, q)); c += road * sunHue * 0.10 * exp(-side * side * 9.0) * step(0.0, ahead); }
  for (int i = 0; i < 3; i++) { if (boats[i].w <= 0.0) continue; vec2 v = own.xz - boats[i].xy; float a = exp(-v.x * v.x * 0.5) * smoothstep(-0.5, 0.6, v.y) * exp(-max(v.y, 0.0) * 0.22), q = soft(own.xz * vec2(2.4, 6.0) + vec2(0.0, -beat * 1.1)); c = mix(c, deep * 1.3, boats[i].z * smoothstep(1.0, 0.72, abs(v.x) / 3.6) * smoothstep(-0.8, 0.0, v.y) * (1.0 - smoothstep(0.6, 3.0, v.y)) * 0.75); c += boats[i].w * vec3(1.0, 0.55, 0.20) * a * smoothstep(0.42, 0.7, q); }
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  }
  /** A flat piece of water from [x0, z0] to [x1, z1] at the height `y`. */
  sheet(x0, x1, z0, z1, y, name) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeBoundingSphere(); const m = quiet(new THREE.Mesh(g, this.stuff)); m.name = name; return m; }
  /** Paints the mirror: `eye` the child's eyes in the world, `level` the water's height there, `to` a point in the world to look at; `hide`: what is not mirrored. */
  take(gl, scene, eye, level, to, hide) {
    this.target ??= new THREE.WebGLRenderTarget(1600, 1000, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 4 }); const c = this.cam, seenNow = hide.map((o) => o.visible); c.position.set(eye.x, 2 * level - eye.y, eye.z); c.lookAt(to.x, c.position.y + Math.hypot(to.x - eye.x, to.z - eye.z) * 0.42, to.z); c.updateMatrixWorld(true); c.updateProjectionMatrix(); for (const o of hide) o.visible = false;
    const was = gl.getRenderTarget(), xr = gl.xr.enabled, auto = gl.shadowMap.autoUpdate, n = gl.info.render.triangles; gl.xr.enabled = false; gl.shadowMap.autoUpdate = false; gl.setRenderTarget(this.target); gl.clear(); gl.render(scene, c); this.count = gl.info.autoReset ? gl.info.render.triangles : gl.info.render.triangles - n; gl.setRenderTarget(was); gl.xr.enabled = xr; gl.shadowMap.autoUpdate = auto; hide.forEach((o, i) => { o.visible = seenNow[i]; });
    const m = c.matrixWorldInverse.clone().setPosition(0, 0, 0); this.u.look.value.copy(c.projectionMatrix).multiply(m); this.u.shot.value = this.target.texture;
  }
  show(h, turn) { const { u } = this; u.skyLow.value.set(...h.low); u.skyTop.value.set(...h.top); u.sunTo.value.set(...h.to); u.sunHue.value.set(...h.sun); u.spin.value.setFromMatrix4(new THREE.Matrix4().makeRotationY(turn)); }
  remove() { this.target?.dispose(); this.stuff.dispose(); }
}
