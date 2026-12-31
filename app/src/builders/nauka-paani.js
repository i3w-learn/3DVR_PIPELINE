/**
 * The river of "Three-letter words" (nauka.js): still clear water at y = 0 of the set. One sees the ground through it where it is shallow, deep green where it
 * is deep, and in it, trembling, all that stands at the bank.
 *
 * The mirror is a true one, taken once a frame into a small picture, seen from under the water. To be cheap it is not the room that is drawn a second time
 * but a little world of `twins`: the same shapes, all with one plain material. `twin(mesh, look)` puts a shape into it; it goes where its mesh goes.
 * Rings (`ring`) go out from every touch and every drop. Registers nothing.
 */
import { L } from './nauka-gagan.js';
import { TAU, numbers, quiet, some } from './nauka-stuff.js';

const RINGS = 10, V3 = () => new THREE.Vector3();
/** How a twin is lit: sun, sky and earth, no shadows. `parts`: what this kind needs. */
function plain({ map = null, leaf = false, bones = false, vary = false, flat = false } = {}) {
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, defines: { ...(map && { MAPPED: 1 }), ...(leaf && { LEAF: 1 }), ...(vary && { USE_COLOR: 1 }), ...(flat && { FLATLY: 1 }) }, uniforms: { map: { value: map }, hue: { value: new THREE.Color('#fff') }, lit: { value: 0 }, nTo: L.to, nSun: L.sun, nAir: L.air, nEarth: L.earth, nHaze: L.haze }, vertexShader: /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
varying vec3 vN, vC; varying vec2 vAt; varying float vHigh, vFar;
#ifdef MAPPED
uniform mat3 frame;
#endif
void main() {
  #include <beginnormal_vertex>
  #include <begin_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 w = vec4(transformed, 1.0); vec3 n = objectNormal;
  #ifdef USE_INSTANCING
  w = instanceMatrix * w; n = mat3(instanceMatrix) * n;
  #endif
  w = modelMatrix * w; vN = mat3(modelMatrix) * n; vHigh = w.y; vAt = uv; vC = vec3(1.0);
  #ifdef USE_COLOR
  vC = color;
  #endif
  #ifdef USE_INSTANCING_COLOR
  vC *= instanceColor;
  #endif
  vec4 v = viewMatrix * w; vFar = length(v.xyz); gl_Position = projectionMatrix * v; }`, fragmentShader: /* glsl */ `varying vec3 vN, vC; varying vec2 vAt; varying float vHigh, vFar; uniform vec3 hue, nTo, nSun, nAir, nEarth, nHaze; uniform float lit; uniform sampler2D map;
void main() { vec3 c = hue * vC;
  #ifdef MAPPED
  vec4 t = texture2D(map, vAt); if (t.a < 0.45) discard; c *= t.rgb;
  #endif
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  #ifdef LEAF
  n = normalize(n * 0.4 + vec3(0.0, 0.8, 0.0));
  #endif
  vec3 l = mix(nEarth, nAir, n.y * 0.5 + 0.5) + nSun * max(0.0, dot(n, nTo)) * 1.0;
  #ifdef FLATLY
  l = vec3(1.0);
  #endif
  c = c * l + hue * lit; gl_FragColor = vec4(mix(c, nHaze, 1.0 - exp(-max(0.0, vFar - 7.0) * 0.012)), 1.0); }` });
}

export class Paani {
  constructor(on, { small = 640 } = {}) {
    this.world = new THREE.Scene(); this.world.matrixWorldAutoUpdate = false; this.list = []; this.eye = new THREE.PerspectiveCamera(96, 1.5, 0.05, 600); this.eye.matrixAutoUpdate = false; this.glass = new THREE.WebGLRenderTarget(small, Math.round(small / 1.5), { type: THREE.HalfFloatType, samples: 0 }); this.glass.texture.generateMipmaps = false; this.rings = Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, -99, 0)); this.next = 0;
    const waves = Array.from({ length: 26 }, (_, i) => { const n = 2 + Math.floor(some(i, 41) * (3 + i * 0.55)), a = some(i, 42) * TAU, fx = Math.round(Math.cos(a) * n), fy = Math.round(Math.sin(a) * n); return [fx, fy, some(i, 43) * TAU, 1 / Math.max(1, Math.hypot(fx, fy)) ** 0.55]; }).filter(([a, b]) => a || b), sum = waves.reduce((s, w) => s + w[3], 0);
    this.leans = numbers(256, 256, (u, v) => { let x = 0, y = 0; for (const [fx, fy, s, k] of waves) { const c = Math.cos(TAU * (fx * u + fy * v) + s) * k, l = Math.hypot(fx, fy); x += (c * fx) / l; y += (c * fy) / l; } return [0.5 + (x / sum) * 1.3, 0.5 + (y / sum) * 1.3, 0.5, 1]; }, { repeat: true });
    this.into = new THREE.Matrix4(); this.u = { glass: { value: this.glass.texture }, leans: { value: this.leans }, into: { value: this.into }, rings: { value: this.rings }, clock: L.clock, deep: L.deep, haze: L.haze, sun: L.sun, air: L.air, to: L.to, wind: { value: 0.34 } };
    /* a round net: fine near us, wide far off */ const across = 72, rows = 22, p = [0, 0, 0], index = []; for (let i = 0; i <= across; i += 1) { const a = (i / across) * TAU; for (let j = 1; j <= rows; j += 1) { const r = 0.6 * (j / rows) + 260 * (j / rows) ** 6; p.push(Math.sin(a) * r, 0, -Math.cos(a) * r); if (i < across) { const o = 1 + i * rows + (j - 1), q = o + rows; if (j === 1) index.push(0, q, o); else index.push(o - 1, q - 1, o, o, q - 1, q); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(index);
    this.material = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'varying vec3 at; void main() { vec4 w = modelMatrix * vec4(position, 1.0); at = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: /* glsl */ `varying vec3 at; uniform sampler2D glass, leans; uniform mat4 into; uniform vec4 rings[${RINGS}]; uniform float clock, wind; uniform vec3 deep, haze, sun, air, to;
vec2 lean(vec2 p) { vec2 a = texture2D(leans, p * 0.31 + vec2(clock * 0.011, clock * 0.017)).rg - 0.5, b = texture2D(leans, p * vec2(0.83, 0.71) + vec2(-clock * 0.023, clock * 0.013)).rg - 0.5, c = texture2D(leans, p * 0.047 + vec2(clock * 0.004, -clock * 0.003)).rg - 0.5; return a + b * 0.6 + c * 1.5; }
void main() { vec3 v = at - cameraPosition; float far = length(v); v /= far; vec2 s = at.xz, n = lean(s) * wind * 0.20 / (1.0 + far * 0.02); float foam = 0.0;
  for (int i = 0; i < ${RINGS}; i += 1) { vec4 q = rings[i]; float age = clock - q.z; if (age < 0.0 || age > 5.0 || q.w < 0.001) continue; vec2 d = s - q.xy; float r = length(d), front = 0.05 + age * 0.52, w = exp(-pow((r - front * 0.62) / (0.1 + front * 0.36), 2.0)) * step(r, front + 0.3), wave = cos((r - age * 0.52) * 30.0 / (1.0 + age * 0.35)); n += d / max(r, 0.02) * wave * w * q.w * 0.22 * exp(-age * 0.62) / (1.0 + r * 0.8); foam += exp(-r * r * 60.0) * exp(-age * 5.0) * q.w * 0.4; }
  vec3 N = normalize(vec3(n.x, 1.0, n.y)); float slope = max(0.0, dot(-v, N)), f = 0.03 + 0.97 * pow(1.0 - slope, 4.4); f = mix(f, 1.0, 0.16);
  vec4 q = into * vec4(at, 1.0); vec2 uv = q.xy / q.w; vec2 off = n * vec2(0.30, 0.55) * (0.5 + 1.2 / (0.6 + far * 0.35)); uv += off; vec3 sees = (texture2D(glass, uv).rgb * 2.0 + texture2D(glass, uv + vec2(0.0, 0.005)).rgb + texture2D(glass, uv - vec2(0.0, 0.005)).rgb + texture2D(glass, uv + vec2(0.0026, 0.0)).rgb + texture2D(glass, uv - vec2(0.0026, 0.0)).rgb) / 6.0;
  vec3 o = reflect(v, N); float glint = pow(max(0.0, dot(o, to)), 500.0); vec3 c = sees * 0.94 * f + sun * (glint * 0.8 + foam * 0.35);
  /* what the water itself gives: a little of the sky's light comes back out of the deep */ float body = 0.16 * (1.0 - f); c += deep * (sun * max(0.0, to.y) + air) * body; float a = clamp(f + body + foam * 0.3, 0.0, 1.0);
  float mist = 1.0 - exp(-max(0.0, far - 14.0) * 0.010); c = mix(c, haze * 0.96, mist); a = mix(a, 1.0, mist); gl_FragColor = vec4(c, a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    this.mesh = quiet(new THREE.Mesh(g, this.material)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; on.add(this.mesh); this.kinds = new Map();
  }
  /** `look`: { hue, map, leaf (lit from above), vary (it has colours at its corners), flat (gives its own light), own (a material that is already unlit: the sky) }. */
  twin(mesh, look = {}) {
    const { own, hue = '#ffffff', ...kind } = look, stuff = own ?? plain({ ...kind, bones: mesh.isSkinnedMesh }); if (!own) stuff.uniforms.hue.value.set(hue); let t; if (mesh.isInstancedMesh) { t = new THREE.InstancedMesh(mesh.geometry, stuff, mesh.count); t.instanceMatrix = mesh.instanceMatrix; t.instanceColor = mesh.instanceColor; } else if (mesh.isSkinnedMesh) { t = new THREE.SkinnedMesh(mesh.geometry, stuff); t.bindMode = 'detached'; t.bind(mesh.skeleton, mesh.bindMatrix); } else t = new THREE.Mesh(mesh.geometry, stuff); t.matrixAutoUpdate = false; t.matrixWorldAutoUpdate = false; t.frustumCulled = false; t.renderOrder = mesh.renderOrder; this.world.add(t); const one = { mesh, twin: t, stuff, own: Boolean(own) }; this.list.push(one); return one;
  }
  begin() { this.next = 0; for (const r of this.rings) r.w = 0; }
  ring(x, z, at, strong = 1) { if (this.next < RINGS) this.rings[this.next].set(x, z, at, strong); this.next += 1; }
  /** Takes the mirror's picture for eyes that look out of `camera`; the water lies at height `level` of the room. */
  draw(renderer, camera, level = 0) {
    const { eye, list } = this, P = this.p ??= V3(), Q = this.q ??= new THREE.Quaternion(), S = this.s ??= V3(), D = this.d ??= V3(), U = this.up ??= V3(); camera.matrixWorld.decompose(P, Q, S); D.set(0, 0, -1).applyQuaternion(Q); U.set(0, 1, 0).applyQuaternion(Q); P.y = 2 * level - P.y; D.y = -D.y; U.y = -U.y; const X = (this.x ??= V3()).crossVectors(D, U).normalize(), Z = D.negate(); eye.matrixWorld.makeBasis(X, U.crossVectors(Z, X), Z).setPosition(P); eye.matrix.copy(eye.matrixWorld); eye.matrixWorldInverse.copy(eye.matrixWorld).invert(); const wide = renderer.xr.isPresenting; eye.fov = wide ? 104 : Math.min(100, camera.fov + 6); eye.aspect = wide ? 1.16 : Math.min(2, camera.aspect); eye.near = 0.05; eye.updateProjectionMatrix(); eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert(); this.into.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    /* nothing that is under the water is mirrored: the near side of the picture is the water itself */ const plane = (this.plane ??= new THREE.Plane()).set(U.set(0, 1, 0), -level + 0.002).applyMatrix4(eye.matrixWorldInverse), m = eye.projectionMatrix, e = m.elements, c = (this.clip ??= new THREE.Vector4()).set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant), q = (this.corner ??= new THREE.Vector4()).set((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w;
    for (const o of list) { let on = o.mesh.visible, p = o.mesh.parent; while (on && p) { on = p.visible; p = p.parent; } if (on && o.if) on = o.if(); o.twin.visible = on; if (on) { o.twin.matrixWorld.copy(o.mesh.matrixWorld); if (o.mesh.isInstancedMesh) o.twin.count = o.mesh.count; } }
    const was = renderer.getRenderTarget(), xr = renderer.xr.enabled, sh = renderer.shadowMap.autoUpdate; renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(this.glass); if (renderer.autoClear === false) renderer.clear(); renderer.render(this.world, eye); renderer.setRenderTarget(was); renderer.xr.enabled = xr; renderer.shadowMap.autoUpdate = sh;
  }
  remove() { for (const o of this.list) if (!o.own) o.stuff.dispose(); this.mesh.geometry.dispose(); this.material.dispose(); this.leans.dispose(); this.glass.dispose(); this.mesh.removeFromParent(); }
}
