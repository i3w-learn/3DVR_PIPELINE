/**
 * THE RAIN of "Sunny day and rainy day" (barkha.js), in its depths.
 *
 * NEAR AND MIDDLE. Single drops, each worked out in the shader from the clock alone: one falls, and when it is down the next begins
 * somewhere else. A streak is as long as a fast drop is in the time an eye needs; soft at its sides, brighter in its lower half. None
 * falls under the roof or under the umbrella, and none is ever between the child and a face.
 * FAR. Two curtains of very fine threads round the child, one before the banana plants, one out over the fields, that thin and thicken
 * with the gusts. Behind them the air itself goes grey (barkha-stuff.js, `airOver`, and the hanging rain of the sky).
 *
 * Also what runs from the edge of the roof: a drop that left it at one moment is lower and faster at the next, so a whole thread
 * thins, stretches and breaks into pearls by itself (after the roof of "Rain rain go away", sawan-rain.js). Registers nothing.
 */
import { DICE, TAU, U, WEATHERS, WEATHER, clamp01, dots, mix, quiet, share, smooth, some } from './barkha-stuff.js';

const GLASSY = { transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }, END = `
#include <tonemapping_fragment>
#include <colorspace_fragment>`;
export const SHY = { heads: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, brolly: { value: new THREE.Vector4(0, 0, 0, -9) }, roof: { value: new THREE.Vector4(1, 0, 1, 0) }, roofAt: { value: new THREE.Vector4(0, 0, 1, 0) }, eye: { value: new THREE.Vector3(0, 0.9, 0) } };
const COUNT = 1250;

/** Threads of far rain as numbers: fine, long, unlike each other, without a seam. */
function threads() { const W = 256, H = 256, a = new Float32Array(W * H); for (let i = 0; i < 620; i += 1) { const x = Math.floor(some(i, 51) * W), y0 = some(i, 52) * H, l = mix(26, 90, some(i, 53)), k = mix(0.15, 0.75, some(i, 54) ** 2); for (let t = 0; t < l; t += 1) { const y = Math.floor(y0 + t) % H, v = k * Math.sin((t / l) * Math.PI) ** 0.8; a[y * W + x] = Math.max(a[y * W + x], v); a[y * W + ((x + 1) % W)] = Math.max(a[y * W + ((x + 1) % W)], v * 0.35); } } const d = new Uint8Array(W * H * 4); a.forEach((v, i) => { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = d[i * 4 + 3] = Math.round(clamp01(v) * 255); }); return dots(d, W, H, { repeat: true }); }

export class Rain {
  constructor(set) {
    this.set = set; const uniforms = { ...SHY }; share({ uniforms }, [...WEATHERS, 'rain', 'wind', 'dice', 'sunHue', 'lightTo']); uniforms.big = this.big = { value: 0.6 }; uniforms.sunny = this.sunny = { value: 0 };
    const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(), n = new Float32Array(COUNT); for (let i = 0; i < COUNT; i += 1) n[i] = i; g.index = base.index; g.setAttribute('position', base.getAttribute('position')); g.setAttribute('uv', base.getAttribute('uv')); g.setAttribute('own', new THREE.InstancedBufferAttribute(n, 1)); g.instanceCount = COUNT;
    this.fall = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...GLASSY, uniforms, vertexShader: `attribute float own; varying vec2 at; varying float vSee; varying float vFar; uniform float beat, rain, wind, big; uniform vec3 eye; uniform vec4 heads[3]; uniform vec4 brolly, roof, roofAt;
float pick(float a, float b) { return fract(sin(a * 127.1 + b * 311.7) * 43758.5453); }
void main() { at = uv; vSee = 0.0; vFar = 0.0; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); if (pick(own, 9.0) > rain) return;
  float quick = 1.32 + 0.25 * pick(own, 1.0), k = beat * quick + pick(own, 2.0), n = floor(k); k -= n; n = mod(n, 977.0);
  // A few are near, more in the middle, the most far off; they fall all round the child.
  float deep = pick(own + n * 0.37, 3.0), far = own < 60.0 ? mix(1.0, 2.1, deep) : mix(1.9, 13.0, pow(deep, 0.80)), turn = (pick(own + n * 0.71, 4.0) - 0.5) * (own < 900.0 ? 2.5 : 6.2831853); vec3 way = normalize(vec3(-0.05 - 0.20 * wind * (0.8 + 0.3 * sin(beat * 0.7 + own)), -1.0, 0.04)), low = vec3(eye.x + sin(turn) * far, -0.03, eye.z - cos(turn) * far);
  { vec2 o = low.xz - roofAt.xy; vec2 h = vec2(o.x * roofAt.z - o.y * roofAt.w, o.x * roofAt.w + o.y * roofAt.z); if (h.x > roof.x && h.x < roof.y && h.y > roof.z && h.y < roof.w) return; }
  for (int i = 0; i < 3; i++) { if (heads[i].w <= 0.0) continue; vec2 a = heads[i].xz - eye.xz, b = low.xz - eye.xz; float l = length(a), f = dot(b, a / l); if (f > 0.0 && f < l + 0.12 && abs(b.x * a.y - b.y * a.x) / l < heads[i].w * max(0.35, f / l) + 0.05) return; }
  float tall = 5.4, len = (0.22 + 0.13 * pick(own, 6.0)) * mix(1.0, 0.62, smoothstep(0.7, 1.0, big)), wide = max(0.0030 * mix(0.8, 1.7, big), 0.00125 * far) * (0.75 + 0.5 * pick(own, 5.0)); vec3 p0 = low - way * tall * (1.0 - k), side = normalize(cross(way, p0 - eye)), p = p0 + side * position.x * wide * 2.4 + way * position.y * len; if (p.y < -0.03) p.y = -0.03;
  vSee = (0.40 + 0.60 * pick(own, 7.0)) * smoothstep(0.9, 1.7, far) * mix(1.0, 0.55, smoothstep(4.0, 13.0, far)) * smoothstep(1.0, 0.97, k); if (length(p.xz - brolly.xy) < brolly.z && p.y < brolly.w) vSee = 0.0; vFar = far; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `varying vec2 at; varying float vSee, vFar; uniform vec3 sunHue; uniform float sunny; ${WEATHER} void main() { float x = at.x * 2.0 - 1.0, y = at.y, body = exp(-x * x * 3.6) * smoothstep(0.0, 0.55, y) * smoothstep(1.0, 0.88, y), a = body * vSee * (0.36 + 0.34 * sunny); if (a < 0.004) discard; vec3 c = mix(rainHue * (1.15 + 0.35 * y), sunHue * 0.75 + rainHue * 0.5, sunny * 0.75); gl_FragColor = vec4(c, a); ${END} gl_FragColor.rgb *= gl_FragColor.a; gl_FragColor.a *= 0.62; }` }));
    quiet(this.fall); this.fall.frustumCulled = false; this.fall.renderOrder = 6; set.add(this.fall);
    this.veil = threads(); const c = new THREE.CylinderGeometry(1, 1, 1, 40, 1, true); this.curtains = [[7.5, 6.5, 0.9, 7.0, 0.30], [19, 15, 0.42, 14, 0.36]].map(([r, h, quick, times, much], i) => { const u = {}; share({ uniforms: u }, [...WEATHERS, 'rain', 'wind', 'sunHue']); const m = new THREE.Mesh(c, new THREE.ShaderMaterial({ ...GLASSY, uniforms: { ...u, ...SHY, veil: { value: this.veil }, sunny: this.sunny, much: { value: much } }, vertexShader: 'varying vec2 at; varying vec3 vP; void main() { at = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 at; varying vec3 vP; uniform sampler2D veil; uniform float rain, wind, sunny, much; uniform vec3 sunHue; ${WEATHER} void main() { float t = beat * ${quick.toFixed(2)} * 1.6; vec2 p = vec2(at.x * ${times.toFixed(1)} + at.y * (0.10 + 0.22 * wind) * ${(h / r).toFixed(2)}, at.y * ${(h / r * times / 6.283 * 0.42).toFixed(3)} + t); float a = texture2D(veil, p).r + 0.7 * texture2D(veil, p * vec2(1.7, 1.31) + vec2(0.37, t * 0.29)).r; float gust = 0.45 + 0.9 * textureLod(deck, vec2(at.x * 2.0 - beat * 0.03, 0.3 + at.y * 0.12 + beat * 0.05), 3.0).a; a *= much * rain * gust * smoothstep(0.0, 0.10, at.y) * smoothstep(1.0, 0.7, at.y); if (a < 0.004) discard; gl_FragColor = vec4(mix(rainHue * 1.22, sunHue * 0.7 + rainHue * 0.4, sunny * 0.6), min(a, 0.8)); ${END} gl_FragColor.rgb *= gl_FragColor.a; gl_FragColor.a *= 0.75; }` })); m.scale.set(r, h, r); m.position.set(0, h / 2 - 0.35, 0); quiet(m); m.frustumCulled = false; m.renderOrder = i ? 0.5 : 1; set.add(m); return m; });
    this.ropes();
  }
  /** What runs from the roof: one upright strip for each hollow between two rows of straw or tiles. */
  ropes() {
    const N = this.most = 34, base = new THREE.PlaneGeometry(1, 1, 1, 8), g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.getAttribute('position')); g.setAttribute('uv', base.getAttribute('uv')); this.root = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.how = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); for (const a of [this.root, this.how]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('root', this.root); g.setAttribute('how', this.how);
    const uniforms = {}; share({ uniforms }, ['beat', 'wind', 'rainHue', 'sunHue', 'sunHere', 'deck']); uniforms.eye = SHY.eye; this.rope = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ ...GLASSY, uniforms, vertexShader: `attribute vec4 root, how; varying vec2 at; varying float vFall; varying vec4 vHow; uniform vec3 eye; uniform float beat, wind; void main() { at = uv; vHow = how; float down = (1.0 - uv.y) * max(0.0, root.y - how.y); vFall = down; vec3 p = vec3(root.x, root.y - down, root.z); p.x -= down * down * 0.03 * wind * (0.7 + 0.5 * sin(beat * 1.3 + root.w)); vec2 to = normalize(eye.xz - root.xz); p += vec3(to.y, 0.0, -to.x) * (uv.x - 0.5) * how.z * 2.6; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); if (how.x < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: `varying vec2 at; varying float vFall; varying vec4 vHow; uniform float beat, sunHere; uniform sampler2D deck; uniform vec3 rainHue, sunHue; void main() { float t = sqrt(vFall * 2.0 / 9.8 + 0.0016) - 0.04, left = beat - t, own = vHow.w; vec3 n = textureLod(deck, vec2(left * 0.9 + own * 0.31, own * 0.173), 0.0).rga; float quick = textureLod(deck, vec2(left * 3.1 + own * 0.7, own * 0.37 + 0.1), 0.0).a, full = vHow.x * (0.55 + 0.9 * n.x), solid_ = full * 1.5 - vFall * 0.95 - 0.55 * (1.0 - quick), bead = smoothstep(0.0, 0.22, solid_ + 0.30 * sin(left * 58.0 + own * 9.0 + n.y * 6.0)); float thin = mix(1.0, 0.42, smoothstep(0.0, 0.75, vFall)) * (0.7 + 0.5 * quick) * (0.55 + 0.5 * full), bend = 0.2 * sin(left * 21.0 + own * 5.0) * smoothstep(0.1, 0.9, vFall), x = ((at.x - 0.5) * 2.6 - bend) / thin, body = smoothstep(1.0, 0.78, abs(x)) * bead; if (body < 0.01) discard;
  float play = 0.35 + 0.65 * smoothstep(0.3, 0.7, textureLod(deck, vec2(left * 5.3 + own, own * 0.61), 0.0).a), light = play * exp(-pow((x - 0.25) / 0.3, 2.0)), side = exp(-pow((x + 0.62) / 0.2, 2.0)); vec3 c = mix(rainHue * 0.55, mix(rainHue * 1.6, sunHue, sunHere * 0.5), clamp(light + 0.4 * side, 0.0, 1.0)); gl_FragColor = vec4(c, body * clamp(0.18 + 0.66 * light + 0.24 * side, 0.0, 1.0)); ${END} gl_FragColor.rgb *= gl_FragColor.a; gl_FragColor.a *= 0.85; }` }))); this.rope.frustumCulled = false; this.rope.renderOrder = 6.2; this.set.add(this.rope); this.n = 0;
  }
  begin() { this.n = 0; }
  thread(x, y, z, strong, end, wide, own) { if (this.n >= this.most) return; this.root.setXYZW(this.n, x, y, z, own); this.how.setXYZW(this.n, strong, end, wide, own); this.n += 1; }
  end() { this.rope.geometry.instanceCount = this.n; this.rope.visible = this.n > 0; this.root.needsUpdate = this.how.needsUpdate = true; }
  show(M) { this.big.value = M.big; this.sunny.value = smooth((M.at - 3.7) / 0.9) * M.seen; this.fall.visible = M.rain > 0.01; for (const c of this.curtains) c.visible = M.rain > 0.03; SHY.eye.value.set(-this.set.position.x / U.setSize.value, (1.12 - this.set.position.y) / U.setSize.value, -this.set.position.z / U.setSize.value); }
  remove() { for (const m of [this.fall, this.rope, ...this.curtains]) { m.geometry.dispose(); m.material.dispose(); } this.veil.dispose(); }
}
void DICE; void TAU;
