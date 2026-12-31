/**
 * The lake of "Day and night" (jheel.js): still, clear, and a second sky. It looks into the small picture that jheel-sky.js
 * takes of all that is far, bends that look with its own ripples, and lets one see the pebbles where it is shallow.
 *
 * What stands in it or beside it is mirrored by a sum: each is an egg of its colour (`stands`), and the look that comes off
 * the water is asked whether it meets one. Rings (`ring`) go out from every touch and every splash and break it all.
 * Registers nothing.
 */
import { SHORE } from './jheel-path.js';
import { AIR, MIRROR } from './jheel-sky.js';
import { TAU, WATER, clamp01, ground, mix, numbers, quiet, smooth, some } from './jheel-stuff.js';

const RAD = Math.PI / 180, RINGS = 8, STANDS = 8;

export class Water {
  constructor(set, sky, eye, bed) {
    this.sky = sky; this.rings = Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, -99, 0)); this.stands = Array.from({ length: STANDS }, () => new THREE.Vector4(0, -9, 0, 0.01)); this.sizes = Array.from({ length: STANDS }, () => new THREE.Vector4(1, 1, 1, 0)); this.hues = Array.from({ length: STANDS }, () => new THREE.Vector3());
    // A net round the eye: fine near us, wide far off, up to the other shore.
    const across = 72, rows = 26, p = [], deep = [], index = []; for (let i = 0; i <= across; i += 1) { const az = mix(-112, 112, i / across), end = SHORE(Math.max(-80, Math.min(80, az))) * 1.03; for (let j = 0; j <= rows; j += 1) { const k = j / rows, r = 0.35 + (end - 0.35) * (0.045 * k + 0.955 * k ** 4.6), x = eye.x + Math.sin(az * RAD) * r, z = eye.z - Math.cos(az * RAD) * r; p.push(x, WATER, z); deep.push(r > 14 ? 3 : Math.max(-0.4, WATER - ground(x, z)) * (r > 9 ? mix(1, 2.5, (r - 9) / 5) : 1)); if (i < across && j < rows) { const o = i * (rows + 1) + j; index.push(o, o + rows + 1, o + 1, o + 1, o + rows + 1, o + rows + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('deep', new THREE.Float32BufferAttribute(deep, 1)); g.setIndex(index); g.computeBoundingSphere();
    // Small waves of many lengths and ways, that fit together at the edges: how the surface leans.
    const waves = Array.from({ length: 26 }, (_, i) => { const n = 2 + Math.floor(some(i, 41) * (3 + i * 0.55)), a = some(i, 42) * TAU, fx = Math.round(Math.cos(a) * n), fy = Math.round(Math.sin(a) * n); return [fx, fy, some(i, 43) * TAU, 1 / Math.max(1, Math.hypot(fx, fy)) ** 0.55]; }).filter(([a, b]) => a || b); const sum = waves.reduce((s, w) => s + w[3], 0);
    this.leans = numbers(256, 256, (u, v) => { let x = 0, y = 0; for (const [fx, fy, s, k] of waves) { const c = Math.cos(TAU * (fx * u + fy * v) + s) * k, l = Math.hypot(fx, fy); x += (c * fx) / l; y += (c * fy) / l; } return [0.5 + (x / sum) * 1.3, 0.5 + (y / sum) * 1.3, 0.5, 1]; }, { repeat: true });
    this.u = { glass: { value: sky.mirror.texture }, leans: { value: this.leans }, bed: { value: bed }, wind: { value: 0.1 }, still: { value: 0 }, rings: { value: this.rings }, stands: { value: this.stands }, sizes: { value: this.sizes }, hues: { value: this.hues }, clock: { value: 0 }, deepHue: { value: new THREE.Vector3(0.01, 0.05, 0.055) }, warmLamp: { value: new THREE.Vector4(0, 0, 0, 0) } };
    this.material = new THREE.ShaderMaterial({ uniforms: { ...sky.u, ...this.u }, transparent: true, depthWrite: false, fog: false, vertexShader: `attribute float deep; varying vec3 spot, seen; varying float down; void main() { vec4 w = modelMatrix * vec4(position, 1.0); spot = position; seen = cameraPosition - (w.xyz - position); down = deep; gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: `varying vec3 spot, seen; varying float down; uniform float flatly, clock, wind, mist, haze; uniform sampler2D glass, leans, bed, rough; uniform vec4 rings[${RINGS}], stands[${STANDS}], sizes[${STANDS}]; uniform vec3 hues[${STANDS}]; uniform vec3 roadHue, moonRoad, lightHue, lightTo, airHue, moonHue, moonLight, sunHue, glowHue, deepHue; ${AIR}
vec2 lean(vec2 p, float far) { vec2 a = texture2D(leans, p * 0.31 + vec2(clock * 0.011, clock * 0.017)).rg - 0.5, b = texture2D(leans, p * vec2(0.83, 0.71) + vec2(-clock * 0.023, clock * 0.013)).rg - 0.5, c = texture2D(leans, p * 0.047 + vec2(clock * 0.004, -clock * 0.003)).rg - 0.5; return (a + b * 0.6 + c * 1.5) * wind * 0.34; }
void main() { vec3 v = spot - seen; float far = length(v); v /= far; if (down < -0.12) discard;
  float patchy = 0.35 + 1.3 * smoothstep(0.35, 0.68, texture2D(rough, spot.xz * 0.011 + vec2(clock * 0.0021, 0.0)).r); vec2 n2 = lean(spot.xz, far) * patchy / (1.0 + far * 0.012); float foam = 0.0;
  for (int i = 0; i < ${RINGS}; i += 1) { vec4 q = rings[i]; float age = clock - q.z; if (age < 0.0 || age > 5.0 || q.w < 0.001) continue; vec2 d = spot.xz - q.xy; float r = length(d), front = 0.05 + age * 0.52, w = exp(-pow((r - front * 0.62) / (0.1 + front * 0.36), 2.0)) * step(r, front + 0.3), wave = cos((r - age * 0.52) * 34.0 / (1.0 + age * 0.35)); n2 += d / max(r, 0.02) * wave * w * q.w * 0.32 * exp(-age * 0.62) / (1.0 + r * 0.8); foam += exp(-r * r * 60.0) * exp(-age * 5.0) * q.w * 0.5; }
  vec3 n = normalize(vec3(n2.x, 1.0, n2.y)), o = reflect(v, n); o.y = max(o.y, 0.004); float slope = max(0.0, dot(-v, n)), f = 0.024 + 0.976 * pow(1.0 - slope, 5.0); f = mix(f, 1.0, 0.13);
  float az = atan(o.x, -o.z), el = asin(clamp(o.y, 0.0, 1.0)); vec2 at = vec2(az / ${(2 * MIRROR.side * RAD).toFixed(5)} + 0.5, (el - ${(MIRROR.low * RAD).toFixed(5)}) / ${((MIRROR.high - MIRROR.low) * RAD).toFixed(5)}); at = clamp(at, vec2(0.002), vec2(0.998));
  float smear = wind * (0.012 + 0.03 * smoothstep(2.0, 60.0, far)); vec3 sees = texture2D(glass, at).rgb * 0.4 + texture2D(glass, at + vec2(0.0, smear)).rgb * 0.24 + texture2D(glass, at - vec2(0.0, min(smear, at.y - 0.05))).rgb * 0.24 + textureLod(glass, at, 2.0).rgb * 0.12;
  for (int i = 0; i < ${STANDS}; i += 1) { vec4 s = stands[i]; if (s.w < 0.02) continue; vec3 c = (spot - s.xyz) / sizes[i].xyz, e = o / sizes[i].xyz; float A = dot(e, e), b = dot(c, e), D = b * b - A * (dot(c, c) - 1.0); if (D > 0.0 && b < 0.0) { float edge = smoothstep(0.0, 0.12 * A, D); vec3 m = normalize(c + e * ((-b - sqrt(D)) / A)); sees = mix(sees, hues[i] * (airHue * (0.75 + 0.35 * m.y) + lightHue * max(0.0, dot(m, lightTo)) + moonHue * max(0.0, dot(m, moonLight))), edge * s.w); } }
  float depth = max(0.0, down), way = depth / max(0.12, -v.y); vec3 light = airHue * 0.8 + lightHue * max(0.0, lightTo.y) * 0.75 + moonHue * 0.4, soil = texture2D(bed, (spot.xz + v.xz / max(0.15, -v.y) * depth * 0.6 + n2 * 0.6) * 0.62).rgb, body = soil * vec3(0.72, 0.8, 0.7) * light * exp(-way * vec3(2.1, 1.25, 1.5)) + deepHue * light * (1.0 - exp(-way * 1.1));
  vec3 c = mix(body, sees, f) + light * foam * 0.5; float glint = pow(max(0.0, dot(o, lightTo.y > 0.03 ? normalize(vec3(sunTo.xy, sunTo.z)) : vec3(0.0, -1.0, 0.0))), 900.0); c += lightHue * glint * 1.6 * wind;
  /* The road of light of a low sun, and of the moon: every small wave that leans the right way holds one spark of it. */
  { vec3 lit = vec3(0.0); float ripple = texture2D(leans, spot.xz * vec2(0.9, 2.3) + vec2(clock * 0.05, clock * 0.083)).r + texture2D(leans, spot.xz * vec2(1.7, 4.9) + vec2(-clock * 0.07, clock * 0.11)).g, far2 = texture2D(leans, spot.xz * vec2(0.11, 0.36) + vec2(0.0, clock * 0.03)).r; ripple = mix(ripple, 0.55 + far2, smoothstep(10.0, 45.0, far)); vec2 g = normalize(v.xz);
    for (int k = 0; k < 2; k += 1) { vec3 to = k == 0 ? sunTo : moonTo, hue = k == 0 ? roadHue : moonRoad; if (hue.r + hue.b < 0.004) continue; vec2 s = normalize(to.xz); float off = g.x * s.y - g.y * s.x, wide = 0.05 + 0.055 * exp(-far * 0.12) + 0.09 * abs(n2.x), on = exp(-off * off / (wide * wide)) * step(0.0, dot(g, s)); lit += hue * on * (0.16 + 1.5 * smoothstep(1.0 - 0.10 * on, 1.16, ripple) + 0.5 * smoothstep(40.0, 160.0, far)); }
    c += lit * smoothstep(0.0, 0.12, down); }
  float milky = 1.0 - exp(-max(0.0, far - 3.0) * mist * 0.0042 * (0.4 + 1.2 * texture2D(rough, spot.xz * 0.006 + vec2(clock * 0.0012, 0.4)).g)); vec3 away = normalize(vec3(v.x, 0.03, v.z)); c = mix(c, airAt(away) * 0.95 + glowHue * pow(max(dot(away, sunTo), 0.0), 14.0), clamp(milky, 0.0, 0.8));
  gl_FragColor = vec4(c, smoothstep(-0.004, 0.035, down)); #include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; }`.replace('gl_FragColor = vec4(c, smoothstep(-0.004, 0.035, down)); #include', 'gl_FragColor = vec4(c, smoothstep(-0.004, 0.035, down));\n#include') });
    this.mesh = quiet(new THREE.Mesh(g, this.material)); this.mesh.frustumCulled = false; this.mesh.renderOrder = -40; set.add(this.mesh); this.next = 0;
  }
  /** One ring from a place, begun at `at` on the lesson's clock. All rings of a moment are given anew each frame. */
  begin() { this.next = 0; for (const r of this.rings) r.w = 0; }
  ring(x, z, at, strong = 1) { if (this.next < RINGS) this.rings[this.next].set(x, z, at, strong); this.next += 1; }
  /** What is mirrored near us: an egg at a place, how large, of what colour. */
  stand(i, [x, y, z], [a, b, c], hue, much = 1) { this.stands[i].set(x, y, z, much); this.sizes[i].set(a, b, c, 0); this.hues[i].set(...hue); }
  show(H, clock) { this.u.clock.value = clock; this.u.wind.value = clamp01(H.wind); }
  remove() { this.mesh.geometry.dispose(); this.material.dispose(); this.leans.dispose(); this.mesh.removeFromParent(); }
}
void smooth;
