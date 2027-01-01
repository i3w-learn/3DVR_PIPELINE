/**
 * The lake of "Top, middle, bottom; before, after, between" (baramda.js): what lies far away right round (the picture is painted by tools/build/baramda-pictures.js),
 * and the water, in which all of it stands upside down.
 *
 * THE MIRROR. What stands near on the water (layer `SEEN`: boats, posts, the landing stage) is drawn once a picture from a camera as deep under the water as
 * the child's eye is above it. A spot of water then sends its look on, off its own small slope, to the plane in which the boats lie, and takes what the mirror
 * camera sees there. So both eyes get a true mirror from one drawing, and every ring and every breath of wind bends it.
 *
 * RINGS. `ring(x, z, age, strong)`: a round wave that goes out from a spot; light on one side and dark on the other, never a white line.
 * Registers nothing.
 */
import { TAU, V, dots, picture, quiet, some } from './baramda-stuff.js';

export const SEEN = 5, WATER = -0.34, RINGS = 8;
const TOP = 60;
/** Small slopes of water that repeats: many little waves, all of them closing at the edge. */
function slopes(N = 128) { const waves = Array.from({ length: 26 }, (_, i) => { const a = some(i, 3) * TAU, f = 1 + Math.floor(some(i, 5) ** 1.6 * 9), x = Math.round(Math.cos(a) * f), y = Math.round(Math.sin(a) * f) || 1; return [x, y, some(i, 9) * TAU, 1 / (1 + Math.hypot(x, y)) ** 0.9]; }), d = new Uint8Array(N * N * 4); let most = 0; const all = new Float32Array(N * N * 2); for (let j = 0, o = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, o += 2) for (const [x, y, p, h] of waves) { const c = Math.cos(TAU * (x * i + y * j) / N + p) * h; all[o] += c * x; all[o + 1] += c * y; most = Math.max(most, Math.abs(all[o]), Math.abs(all[o + 1])); } for (let i = 0; i < N * N; i += 1) { d[i * 4] = 127.5 + 127 * all[i * 2] / most; d[i * 4 + 1] = 127.5 + 127 * all[i * 2 + 1] / most; d[i * 4 + 3] = 255; } return dots(d, N, N, { repeat: true }); }

export class Lake {
  constructor(set) {
    this.set = set; const map = this.map = picture('baramda_lake.webp', { repeat: true }); map.wrapT = THREE.ClampToEdgeWrapping;
    const P = [], T = [], I = [], N = 72, M = 16; for (let j = 0; j <= M; j += 1) for (let i = 0; i <= N; i += 1) { const az = (i / N) * TAU - Math.PI, el = (-4 + 94 * (j / M)) * Math.PI / 180, c = Math.cos(el); P.push(Math.sin(az) * c, Math.sin(el), -Math.cos(az) * c); T.push(i / N, (el * 180 / Math.PI) / TOP); if (i < N && j < M) { const a = j * (N + 1) + i, b = a + N + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I);
    this.sky = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, toneMapped: false, fog: false, uniforms: { map: { value: map } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position * 40.0, 1.0); gl_Position.z = gl_Position.w * 0.99999; }', fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main() { vec3 c = texture2D(map, vec2(vUv.x, clamp(vUv.y, 0.003, 0.985))).rgb; c = mix(c, vec3(0.045, 0.190, 0.400), smoothstep(0.80, 1.25, vUv.y)); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n }' }))); this.sky.frustumCulled = false; this.sky.renderOrder = -10; set.add(this.sky);
    this.target = new THREE.WebGLRenderTarget(1024, 512, { type: THREE.HalfFloatType, samples: 2 }); this.eye = new THREE.PerspectiveCamera(46, 2, 0.05, 40); this.eye.layers.set(SEEN);
    const u = this.u = { map: { value: map }, slope: { value: slopes() }, glass: { value: this.target.texture }, toGlass: { value: new THREE.Matrix4() }, plane: { value: 0 }, there: { value: 0 }, beat: { value: 0 }, setAt: { value: V() }, rings: { value: Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, -1, 0)) }, breeze: { value: 1 } };
    const w = new THREE.CircleGeometry(90, 64).rotateX(-Math.PI / 2); this.water = quiet(new THREE.Mesh(w, new THREE.ShaderMaterial({ fog: false, uniforms: u, vertexShader: 'varying vec3 vAt; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `
uniform sampler2D map, slope, glass; uniform mat4 toGlass; uniform float plane, there, beat, breeze; uniform vec3 setAt; uniform vec4 rings[${RINGS}]; varying vec3 vAt;
vec3 skyAt(vec3 d, float lod) { float az = atan(d.x, -d.z) / 6.2831853 + 0.5, el = degrees(asin(clamp(d.y, 0.0, 1.0))) / ${TOP.toFixed(1)}; return textureLod(map, vec2(az, clamp(el, 0.004, 0.985)), lod).rgb; }
void main() {
  vec3 look = vAt - cameraPosition; float far = length(look); look /= far; vec2 p = vAt.xz - setAt.xz;
  vec2 s = (texture2D(slope, p * 0.31 + vec2(beat * 0.011, beat * 0.017)).xy - 0.5) + (texture2D(slope, p * vec2(0.83, 1.07) - vec2(beat * 0.021, beat * 0.013)).xy - 0.5) * 0.8; s *= 0.052 * breeze / (1.0 + far * 0.10); float crest = 0.0;
  for (int i = 0; i < ${RINGS}; i++) { vec4 r = rings[i]; if (r.w <= 0.0) continue; vec2 d = p - r.xy; float l = length(d), front = 0.42 * r.z, x = (l - front) / (0.055 + 0.05 * r.z), w = exp(-x * x * 0.55) * cos(x * 3.1) * r.w * exp(-r.z * 0.95) / (0.55 + l * 1.4); s += d / max(l, 0.02) * w * 0.34; crest += w; }
  vec3 n = normalize(vec3(-s.x, 1.0, -s.y)), r = reflect(look, n); r.y = max(r.y, 0.012); r = normalize(r); float face = clamp(-look.y, 0.0, 1.0), F = mix(0.94, 0.34, smoothstep(0.02, 0.62, face));
  vec3 sky = mix(skyAt(r, min(5.0, far * 0.09 + 0.6)), skyAt(normalize(r + vec3(0.0, 0.035, 0.0)), min(5.0, far * 0.09 + 1.2)), 0.45); sky = mix(sky, sky * sky * 1.25, 0.35) * vec3(0.80, 0.88, 0.90); vec3 body = mix(vec3(0.020, 0.095, 0.098), vec3(0.045, 0.170, 0.150), smoothstep(0.25, 0.9, face));
  vec3 c = mix(body, sky, F);
  if (there > 0.0) { float t = (plane - vAt.z) / min(r.z, -0.02); t = max(t, 0.04); vec4 q = toGlass * vec4(vAt + r * t, 1.0); vec2 g = q.xy / q.w * 0.5 + 0.5; if (q.w > 0.0 && g.x > 0.002 && g.x < 0.998 && g.y > 0.002 && g.y < 0.998) { vec4 m = texture2D(glass, g); vec3 seen = m.rgb / max(m.a, 0.001);
#ifdef TONE_MAPPING
    seen = toneMapping(seen);
#endif
    c = mix(c, mix(body, seen * vec3(0.74, 0.82, 0.82), max(F, 0.62)), clamp(m.a, 0.0, 1.0) * there); } }
  c *= 1.0 + 0.30 * clamp(crest, -0.8, 0.8); c = mix(c, mix(skyAt(normalize(vec3(look.x, 0.030, look.z)), 6.0), vec3(0.50, 0.58, 0.58), 0.35), smoothstep(14.0, 60.0, far));
  /* small golden glitter that wanders: only where two little waves meet, and never close by */ { vec2 g = p * vec2(1.0, 0.62); float a = texture2D(slope, g * 0.90 + vec2(beat * 0.031, -beat * 0.022)).x + texture2D(slope, g * 1.27 - vec2(beat * 0.027, beat * 0.035)).y + 0.5 * texture2D(slope, g * 0.13 + beat * 0.006).x; c += vec3(0.60, 0.47, 0.26) * smoothstep(1.62, 1.86, a) * smoothstep(1.6, 3.5, far) * smoothstep(26.0, 9.0, far); }
  gl_FragColor = vec4(max(c, vec3(0.0)), 1.0);
  #include <colorspace_fragment>
}` }))); this.water.position.set(-3, WATER, -4); this.water.frustumCulled = false; set.add(this.water); this.n = 0; this.clear = new THREE.Color();
  }
  get ready() { return Boolean(this.map.userData.ready); }
  begin(clock) { this.n = 0; this.u.beat.value = clock; for (const r of this.u.rings.value) r.w = 0; }
  /** One ring: where it began, how many seconds ago, how strong. */
  ring(x, z, age, strong = 1) { if (age < 0 || age > 4.5 || this.n >= RINGS) return; this.u.rings.value[this.n].set(x, z, Math.max(age, 0.02), strong * (1 - Math.max(0, (age - 3) / 1.5))); this.n += 1; }
  /** The mirror: `eye` the child's eye in the room, `mid` [x, z] of what stands on the water, in the set. `on`: nothing of it is in sight, nothing is drawn. */
  draw(renderer, scene, eye, mid, on) {
    const { set, u, target, eye: cam } = this; set.updateMatrixWorld(); u.setAt.value.copy(set.position); u.there.value = on ? 1 : 0; if (!on) return; const y = set.position.y + WATER; u.plane.value = set.position.z + mid[1]; cam.position.set(eye.x, 2 * y - eye.y, eye.z); cam.lookAt(set.position.x + mid[0], y + 0.55, u.plane.value); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); u.toGlass.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    /* nothing that hangs under the water may stand before the picture: the near plane is the water itself */ const M = cam.projectionMatrix, pl = (this.pl ??= new THREE.Plane()).set(V(0, 1, 0), -(y + 0.003)).applyMatrix4(cam.matrixWorldInverse), c = (this.c4 ??= new THREE.Vector4()).set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = M.elements, q = (this.q4 ??= new THREE.Vector4()).set((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w; cam.projectionMatrixInverse.copy(M).invert();
    const was = { t: renderer.getRenderTarget(), x: renderer.xr.enabled, b: scene.background, s: renderer.shadowMap.autoUpdate, a: renderer.getClearAlpha(), m: scene.matrixWorldAutoUpdate }; renderer.getClearColor(this.clear); renderer.xr.enabled = false; scene.background = null; renderer.shadowMap.autoUpdate = false; scene.matrixWorldAutoUpdate = false; renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(was.t); renderer.setClearColor(this.clear, was.a); renderer.xr.enabled = was.x; scene.background = was.b; renderer.shadowMap.autoUpdate = was.s; scene.matrixWorldAutoUpdate = was.m;
  }
  remove() { this.target.dispose(); this.u.slope.value.dispose(); for (const m of [this.sky, this.water]) { m.geometry.dispose(); m.material.dispose(); m.removeFromParent(); } }
}
/** So that a thing (or a light) is in the mirror too. */
export const mirrored = (o) => { o.traverse((m) => m.layers.enable(SEEN)); return o; };
