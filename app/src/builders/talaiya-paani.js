/**
 * The pond of "Take away: frogs on the pond" (talaiya.js): still, clear, and a second evening sky (after the lake of "Day and night", jheel-water.js). It looks into
 * the small picture that talaiya-aasman.js takes of all that is far, and bends that look with its own ripples. Rings (`ring`) go out from every leap and every touch.
 *
 * What is near is mirrored truly: `twin` draws a mesh once more, turned over at the water, and lets the same rings break it (after the puddle of "Sunny day and
 * rainy day", barkha-paani.js). Registers nothing.
 */
import { AIR, MIRROR } from './talaiya-aasman.js';
import { TAU, WATER, clamp01, ground, mix, numbers, quiet, smooth, some } from './talaiya-cheez.js';

const RAD = Math.PI / 180, RINGS = 10;

/** How the rings of the moment lean the water at a spot, and the small foam where each began. */
const RIPPLES = `uniform vec4 rings[${RINGS}]; uniform float clock;
vec3 ringsAt(vec2 p) { vec3 s = vec3(0.0); for (int i = 0; i < ${RINGS}; i += 1) { vec4 q = rings[i]; float age = clock - q.z; if (age < 0.0 || age > 5.0 || q.w < 0.001) continue; vec2 d = p - q.xy; float r = length(d), front = 0.05 + age * 0.46, w = exp(-pow((r - front * 0.62) / (0.1 + front * 0.36), 2.0)) * smoothstep(front + 0.3, front, r), wave = cos((r - age * 0.46) * 30.0 / (1.0 + age * 0.35)); s.xy += d / max(r, 0.03) * wave * w * q.w * 0.30 * smoothstep(0.0, 0.12, age) * exp(-age * 0.62) / (1.0 + r * 0.8); s.z += exp(-r * r * 60.0) * exp(-age * 5.0) * q.w * 0.35; } return s; }`;
const SHARED = { setAt: { value: new THREE.Vector3() } };
/** Makes `m` draw its mesh as the water shows it. `strong`: how much of it is seen at most. */
export function mirrored(m, water, { strong = 1 } = {}) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m); m.transparent = true; m.depthWrite = true; m.alphaToCoverage = false; m.side = THREE.BackSide; m.onBeforeCompile = (s, r) => {
    was?.call(m, s, r); s.uniforms.rings = water.u.rings; s.uniforms.clock = water.u.clock; s.uniforms.setAt = SHARED.setAt; s.uniforms.strong = { value: strong }; const flat = `(setAt.y + ${WATER.toFixed(4)})`;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vUnder; uniform vec3 setAt; ${RIPPLES}`).replace('#include <normal_vertex>', '#include <normal_vertex>\n#ifdef FLIP_SIDED\n  vNormal = -vNormal;\n#endif').replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
  float flat_ = ${flat}; vec4 real = modelMatrix * mvPosition, under = real; under.y = 2.0 * flat_ - real.y;
  { vec3 ray = under.xyz - cameraPosition; float k = clamp((flat_ - cameraPosition.y) / min(ray.y, -0.0001), 0.0, 1.0), deep = length(ray) * (1.0 - k); vec3 at = cameraPosition + ray * k; vec2 p = at.xz - setAt.xz, l = ringsAt(p).xy * 0.35 + 0.006 * vec2(cos(p.x * 5.1 + p.y * 9.3 - clock * 1.1), cos(p.y * 11.3 - p.x * 1.7 - clock * 1.4)), o = normalize(ray.xz + 0.0001);
    under.xz -= vec2(-o.y, o.x) * dot(l, vec2(-o.y, o.x)) * deep * 1.1; under.y += dot(l, o) * deep * 1.25; vec3 near = at + (under.xyz - at) * 0.010; mvPosition = viewMatrix * under; gl_Position = projectionMatrix * mvPosition; vec4 q = projectionMatrix * viewMatrix * vec4(near, 1.0); gl_Position.z = q.z / q.w * gl_Position.w; vUnder = under.xyz; }`)
      .replace('vViewPosition = - mvPosition.xyz;', `vViewPosition = (viewMatrix * vec4(vec3(cameraPosition.x, 2.0 * ${flat} - cameraPosition.y, cameraPosition.z) - real.xyz, 0.0)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vUnder; uniform vec3 setAt; uniform float strong; ${RIPPLES}`).replace('#include <dithering_fragment>', `#include <dithering_fragment>
  { float flat_ = ${flat}; if (vUnder.y > flat_ + 0.002 || gl_FragColor.a < 0.45) discard; vec3 ray = vUnder - cameraPosition; float k = (flat_ - cameraPosition.y) / min(ray.y, -0.0001); vec3 at = cameraPosition + ray * k; vec2 l = ringsAt(at.xz - setAt.xz).xy, o = normalize(ray.xz + 0.0001); float steep = dot(l, o), broken = smoothstep(0.03, 0.15, length(l)), up = clamp(-normalize(ray).y, 0.0, 1.0);
    /* a mirror is darker than the thing; where a ring leans, the look goes elsewhere, and heals */ gl_FragColor.rgb *= vec3(0.62, 0.67, 0.68) * (1.0 + 1.2 * steep); gl_FragColor.a = strong * clamp((0.06 + 0.94 * pow(1.0 - up, 3.0)) * 1.9, 0.0, 0.9) * (1.0 - 0.75 * broken); /* what is high above the water is lost among the waves */ float high_ = smoothstep(0.30, 0.52, flat_ - vUnder.y); if (high_ > 0.97) discard; gl_FragColor.a *= 1.0 - high_; }`); };
  m.customProgramCacheKey = () => `${key?.() ?? ''}|mirror`; return m;
}
/** The mirror picture of a mesh: a second mesh. `stuff`: a material like its own, made for the mirror. */
export function twin(mesh, stuff, water, { geometry = mesh.geometry, on = mesh, strong = 1 } = {}) {
  const m = mirrored(stuff, water, { strong }); let t; if (mesh.isSkinnedMesh) { t = new THREE.SkinnedMesh(geometry, m); t.bindMode = mesh.bindMode; t.bind(mesh.skeleton, mesh.bindMatrix); } else if (mesh.isInstancedMesh) { t = new THREE.InstancedMesh(geometry, m, mesh.count); t.instanceMatrix = mesh.instanceMatrix; } else t = new THREE.Mesh(geometry, m);
  t.frustumCulled = false; t.renderOrder = -30; quiet(t); on.add(t); return t;
}

export class Water {
  constructor(set, sky, eye, bed) {
    this.sky = sky; this.rings = Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, -99, 0));
    // A net round the eye: fine near us, wide far off, up to the other shore.
    const across = 72, rows = 26, p = [], deep = [], index = []; for (let i = 0; i <= across; i += 1) { const az = mix(-112, 112, i / across), end = 11.5; for (let j = 0; j <= rows; j += 1) { const k = j / rows, r = 0.02 + (end - 0.02) * (0.3 * k + 0.7 * k * k), x = eye.x + Math.sin(az * RAD) * r, z = eye.z - Math.cos(az * RAD) * r; p.push(x, WATER, z); deep.push(Math.max(-0.4, WATER - ground(x, z))); if (i < across && j < rows) { const o = i * (rows + 1) + j; index.push(o, o + rows + 1, o + 1, o + 1, o + rows + 1, o + rows + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('deep', new THREE.Float32BufferAttribute(deep, 1)); g.setIndex(index); g.computeBoundingSphere();
    // Small waves of many lengths and ways, that fit together at the edges: how the surface leans.
    const waves = Array.from({ length: 26 }, (_, i) => { const n = 2 + Math.floor(some(i, 41) * (3 + i * 0.55)), a = some(i, 42) * TAU, fx = Math.round(Math.cos(a) * n), fy = Math.round(Math.sin(a) * n); return [fx, fy, some(i, 43) * TAU, 1 / Math.max(1, Math.hypot(fx, fy)) ** 0.55]; }).filter(([a, b]) => a || b); const sum = waves.reduce((s, w) => s + w[3], 0);
    this.leans = numbers(256, 256, (u, v) => { let x = 0, y = 0; for (const [fx, fy, s, k] of waves) { const c = Math.cos(TAU * (fx * u + fy * v) + s) * k, l = Math.hypot(fx, fy); x += (c * fx) / l; y += (c * fy) / l; } return [0.5 + (x / sum) * 1.3, 0.5 + (y / sum) * 1.3, 0.5, 1]; }, { repeat: true });
    this.u = { glass: { value: sky.mirror.texture }, leans: { value: this.leans }, bed: { value: bed }, wind: { value: 0.1 }, still: { value: 0 }, rings: { value: this.rings }, clock: { value: 0 }, deepHue: { value: new THREE.Vector3(0.008, 0.050, 0.075) }, warmLamp: { value: new THREE.Vector4(0, 0, 0, 0) } };
    this.material = new THREE.ShaderMaterial({ uniforms: { ...sky.u, ...this.u }, transparent: true, depthWrite: false, fog: false, vertexShader: `attribute float deep; varying vec3 spot, seen; varying float down; void main() { vec4 w = modelMatrix * vec4(position, 1.0); spot = position; seen = cameraPosition - (w.xyz - position); down = deep; gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: `varying vec3 spot, seen; varying float down; uniform float flatly, wind, mist, haze; uniform sampler2D glass, leans, bed, rough; uniform vec3 roadHue, moonRoad, lightHue, lightTo, airHue, moonHue, moonLight, sunHue, glowHue, deepHue; ${AIR}
${RIPPLES}
vec2 lean(vec2 p, float far) { vec2 a = texture2D(leans, p * 0.31 + vec2(clock * 0.011, clock * 0.017)).rg - 0.5, b = texture2D(leans, p * vec2(0.83, 0.71) + vec2(-clock * 0.023, clock * 0.013)).rg - 0.5, c = texture2D(leans, p * 0.047 + vec2(clock * 0.004, -clock * 0.003)).rg - 0.5; return (a + b * 0.6 + c * 1.5) * wind * 0.34; }
void main() { vec3 v = spot - seen; float far = length(v); v /= far; if (down < -0.12) discard;
  float patchy = 0.35 + 1.3 * smoothstep(0.35, 0.68, texture2D(rough, spot.xz * 0.011 + vec2(clock * 0.0021, 0.0)).r); vec2 n2 = lean(spot.xz, far) * patchy / (1.0 + far * 0.012); float foam = 0.0;
  vec3 ran = ringsAt(spot.xz); n2 += ran.xy; foam = ran.z;
  vec3 n = normalize(vec3(n2.x, 1.0, n2.y)), o = reflect(v, n); o.y = max(o.y, 0.004); float slope = max(0.0, dot(-v, n)), f = 0.024 + 0.976 * pow(1.0 - slope, 5.0); f = mix(f, 1.0, 0.50);
  float az = atan(o.x, -o.z), el = asin(clamp(o.y, 0.0, 1.0)); vec2 at = vec2(az / ${(2 * MIRROR.side * RAD).toFixed(5)} + 0.5, (el - ${(MIRROR.low * RAD).toFixed(5)}) / ${((MIRROR.high - MIRROR.low) * RAD).toFixed(5)}); at = clamp(at, vec2(0.002), vec2(0.998));
  float smear = wind * (0.012 + 0.03 * smoothstep(2.0, 60.0, far)); vec3 sees = texture2D(glass, at).rgb * 0.4 + texture2D(glass, at + vec2(0.0, smear)).rgb * 0.24 + texture2D(glass, at - vec2(0.0, min(smear, at.y - 0.05))).rgb * 0.24 + textureLod(glass, at, 2.0).rgb * 0.12;
  float depth = max(0.0, down), way = depth / max(0.12, -v.y); vec3 light = airHue * 0.8 + lightHue * max(0.0, lightTo.y) * 0.75 + moonHue * 0.4, soil = texture2D(bed, (spot.xz + v.xz / max(0.15, -v.y) * depth * 0.6 + n2 * 0.6) * 0.62).rgb, body = soil * vec3(0.20, 0.27, 0.24) * light * exp(-way * vec3(2.1, 1.25, 1.5)) + deepHue * light * (1.0 - exp(-way * 1.1));
  { /* by day: gold where it looks far, blue where it looks up */ float day_ = clamp(sunTo.y * 12.0, 0.0, 1.0); sees *= mix(vec3(1.0), mix(vec3(1.16, 1.0, 0.72), vec3(0.62, 0.98, 1.42), smoothstep(0.10, 0.42, o.y)), day_); }
  vec3 c = mix(body, sees, f) + light * foam * 0.5; float glint = pow(max(0.0, dot(o, lightTo.y > 0.03 ? normalize(vec3(sunTo.xy, sunTo.z)) : vec3(0.0, -1.0, 0.0))), 900.0); c += lightHue * glint * 1.6 * wind;
  /* The road of light of a low sun, and of the moon: every small wave that leans the right way holds one spark of it. */
  { vec3 lit = vec3(0.0); float ripple = texture2D(leans, spot.xz * vec2(0.9, 2.3) + vec2(clock * 0.05, clock * 0.083)).r + texture2D(leans, spot.xz * vec2(1.7, 4.9) + vec2(-clock * 0.07, clock * 0.11)).g, far2 = texture2D(leans, spot.xz * vec2(0.11, 0.36) + vec2(0.0, clock * 0.03)).r; ripple = mix(ripple, 0.55 + far2, smoothstep(10.0, 45.0, far)); vec2 g = normalize(v.xz);
    for (int k = 0; k < 2; k += 1) { vec3 to = k == 0 ? sunTo : moonTo, hue = k == 0 ? roadHue : moonRoad; if (hue.r + hue.b < 0.004) continue; vec2 s = normalize(to.xz); float off = g.x * s.y - g.y * s.x, wide = 0.05 + 0.055 * exp(-far * 0.12) + 0.09 * abs(n2.x), on = exp(-off * off / (wide * wide)) * step(0.0, dot(g, s)); /* far to both sides of the road single waves still catch it: glitter */ lit += hue * 0.55 * exp(-off * off / 0.22) * step(0.0, dot(g, s)) * smoothstep(1.10, 1.24, ripple) * smoothstep(1.2, 3.0, far); lit += hue * on * (0.16 + 1.5 * smoothstep(1.0 - 0.10 * on, 1.16, ripple) + 0.5 * smoothstep(40.0, 160.0, far)); }
    c += lit * smoothstep(0.0, 0.12, down); }
  float milky = 1.0 - exp(-max(0.0, far - 3.0) * mist * 0.0042 * (0.4 + 1.2 * texture2D(rough, spot.xz * 0.006 + vec2(clock * 0.0012, 0.4)).g)); vec3 away = normalize(vec3(v.x, 0.03, v.z)); c = mix(c, airAt(away) * 0.95 + glowHue * pow(max(dot(away, sunTo), 0.0), 14.0), clamp(milky, 0.0, 0.8));
  gl_FragColor = vec4(c, smoothstep(-0.004, 0.035, down)); #include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; }`.replace('gl_FragColor = vec4(c, smoothstep(-0.004, 0.035, down)); #include', 'gl_FragColor = vec4(c, smoothstep(-0.004, 0.035, down));\n#include') });
    this.mesh = quiet(new THREE.Mesh(g, this.material)); this.mesh.frustumCulled = false; this.mesh.renderOrder = -40; set.add(this.mesh); this.next = 0;
  }
  /** One ring from a place, begun at `at` on the lesson's clock. All rings of a moment are given anew each frame. */
  begin() { this.next = 0; for (const r of this.rings) r.w = 0; }
  ring(x, z, at, strong = 1) { if (this.next < RINGS) { this.rings[this.next].set(x, z, at, strong); this.next += 1; } }
  show(H, clock, off) { SHARED.setAt.value.copy(off); this.u.clock.value = clock; this.u.wind.value = clamp01(H.wind); }
  remove() { this.mesh.geometry.dispose(); this.material.dispose(); this.leans.dispose(); this.mesh.removeFromParent(); }
}
void smooth;
