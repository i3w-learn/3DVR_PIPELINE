/**
 * The eyes of "Pets and how we care for them" (dulaar.js): two wet balls in one mesh, the same warm brown for all.
 *
 * Each point of a ball works out what is seen there: a warm white that is darker under the upper lid, and behind a clear bulge, a little way in,
 * the iris: brown fibres with amber where the light goes through and comes out below, a dark ring round it, and the pupil. On top one large and one small light.
 */
import { TAU, clamp, clamp01, hex, mix, numbers, patch, quiet, ramp, smooth, some } from './dulaar-log.js';
import { KIND } from './dulaar-stuff.js';

/** The iris from straight before: u, v from 0 to 1. Alpha says how far the fibres stand up. */
export function iris() {
  const ring = (n, own) => Array.from({ length: n }, (_, i) => some(i, own)), a1 = ring(46, 3), a2 = ring(97, 5), a3 = ring(23, 8), at = (l, a) => { const x = (((a / TAU) % 1) + 1) % 1 * l.length, i = Math.floor(x), k = smooth(x - i); return mix(l[i % l.length], l[(i + 1) % l.length], k); };
  const OUT = hex('#170c07'), MID = hex('#3b2013'), LIGHT = hex('#74451f'), blend = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k)));
  return numbers(192, 192, (u, v) => { const x = u * 2 - 1, y = v * 2 - 1, r = Math.hypot(x, y), a = Math.atan2(y, x), wave = 0.05 * Math.sin(a * 9), f = 0.3 + 0.4 * (0.5 * at(a1, a + 0.12 * r) + 0.32 * at(a2, a - 0.1 * r) + 0.18 * at(a3, a + r * 0.4)), collar = 0.5 + wave + 0.08 * at(a3, a); let c = blend(MID, LIGHT, 0.75 * ramp(0.35, 0.72, f)); c = blend(c, LIGHT, 0.45 * Math.exp(-(((r - collar) / 0.12) ** 2))); c = blend(c, OUT, 0.92 * ramp(0.66, 0.97, r)); c = blend(c, OUT, 0.55 * ramp(0.5, 0.36, r)); return [...c, clamp01(0.3 + 0.7 * f)]; }, { srgb: true });
}

export class Aankhen {
  /** `eye`: where the balls lie and how large they are (dulaar-people.js); `map`: the iris all eight share. */
  constructor(on, eye, map, sun) {
    const [ex, ey, ez] = eye.at, R = eye.ball; this.eye = eye; this.nets = {};
    this.u = { irisMap: { value: map }, turnL: { value: new THREE.Matrix3() }, turnR: { value: new THREE.Matrix3() }, eyeAt: { value: new THREE.Vector4(ex, ey, ez, R) }, lid: { value: new THREE.Vector4(0.158, 0.158, -0.094, -0.094) }, wide: { value: new THREE.Vector2(eye.out, eye.in) }, pupil: { value: 0.33 }, glint: { value: 1 }, sunTo: { value: sun ?? new THREE.Vector3(-0.42, 0.66, 0.62).normalize() } };
    for (const [key, w, h] of [['near', 20, 10], ['far', 10, 5], ['small', 8, 4]]) {
      const parts = [1, -1].map((s) => { const g = new THREE.SphereGeometry(R, w, h, 0, TAU, 0, 1.5); g.rotateX(Math.PI / 2); g.setAttribute('side', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(s), 1)); return g; }), a = parts[0], b = parts[1], count = a.getAttribute('position').count, g = new THREE.BufferGeometry();
      for (const [name, size] of [['position', 3], ['normal', 3], ['side', 1]]) { const l = new Float32Array(count * 2 * size); l.set(a.getAttribute(name).array); l.set(b.getAttribute(name).array, count * size); g.setAttribute(name, new THREE.BufferAttribute(l, size)); } { const p = g.getAttribute('position'), s = g.getAttribute('side'); for (let i = 0; i < p.count; i += 1) p.setXYZ(i, p.getX(i) + s.getX(i) * ex, p.getY(i) + ey, p.getZ(i) + ez); } g.setIndex([...a.index.array, ...Array.from(b.index.array, (i) => i + count)]); parts.forEach((q) => q.dispose()); this.nets[key] = { g };
    }
    const m = this.stuff = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.16, metalness: 0, envMapIntensity: 0.9 }); m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u); s.uniforms.kind_ = KIND; s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute float side; uniform vec4 eyeAt; varying vec3 vBall; varying float vSide; varying vec3 vToEye;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvSide = side; vBall = (position - vec3(side * eyeAt.x, eyeAt.yz)) / eyeAt.w; vToEye = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz - position;']]);
      s.fragmentShader = patch(s.fragmentShader, [
        ['#include <common>', `#include <common>
uniform sampler2D irisMap; uniform mat3 turnL; uniform mat3 turnR; uniform vec4 lid; uniform float pupil; uniform float glint; uniform vec2 wide; uniform vec3 sunTo; uniform vec4 eyeAt; uniform mat3 normalMatrix; varying vec3 vBall; varying float vSide; varying vec3 vToEye;
const float IRIS = 0.634; float lidDark; float spark; uniform float kind_; float inIris; float lowRim; vec3 bulge; vec3 bright;`],
        ['#include <color_fragment>', `{
  // The ball as it is turned: its own front looks along z.
  mat3 G = vSide > 0.0 ? turnL : turnR; vec3 p = normalize(vBall), b = p * G, e = normalize(vToEye), v = e * G; float r = length(b.xy), dome = (1.0 - smoothstep(IRIS * 0.72, IRIS * 1.12, r)) * step(0.0, b.z);
  vec3 n = normalize(vec3(b.xy * (1.0 + 0.55 * dome), b.z)); bulge = G * n;
  // Into the clear bulge, bent, down to the iris.
  vec3 d = refract(-v, n, 0.76); float deep = sqrt(1.0 - IRIS * IRIS) - 0.05, k = (deep - b.z) / min(d.z, -0.08); vec2 q = (b.xy + d.xy * clamp(k, 0.0, 0.6)) / IRIS; float ir = length(q), edge = fwidth(ir) + 0.012; inIris = (1.0 - smoothstep(0.985 - edge, 1.01 + edge, max(ir, r / (IRIS * 1.06)))) * step(0.0, b.z);
  /* the lower rim of the iris, where light that came in from above shines out again */ lowRim = inIris * smoothstep(0.5, 0.82, ir) * smoothstep(1.0, 0.9, ir) * smoothstep(0.15, 0.95, -q.y / max(ir, 0.001)); vec4 fibre = texture2D(irisMap, q * 0.5 + 0.5); vec3 hue = fibre.rgb; vec3 L = sunTo * G; float under = clamp(dot(normalize(q + 1e-4), -normalize(L.xy + 1e-4)), 0.0, 1.0); hue *= 0.72 + 1.5 * under * smoothstep(0.3, 0.8, ir) * smoothstep(1.02, 0.72, ir) + 0.25 * fibre.a;
  float hole = 1.0 - smoothstep(pupil - 0.035, pupil + 0.03, ir + 0.012 * sin(atan(q.y, q.x) * 7.0)); hue = mix(hue, vec3(0.006, 0.004, 0.004), hole);
  float own = vBall.x * vSide * eyeAt.w, s = clamp(own / (own > 0.0 ? wide.x : wide.y), -1.0, 1.0), up = vSide > 0.0 ? lid.x : lid.y, low = vSide > 0.0 ? lid.z : lid.w, arch = pow(max(0.0, 1.0 - pow(abs(s), 2.35)), 0.8), y = vBall.y * eyeAt.w, top = up * arch, foot = low * arch;
  lidDark = 1.0 - 0.46 * smoothstep(-0.050, 0.004, y - top) - 0.2 * smoothstep(0.03, -0.004, y - foot); lidDark *= 1.0 - 0.30 * smoothstep(0.70, 1.02, abs(s));
  /* a light beside the pupil that stays wherever the eye turns */ spark = (1.0 - smoothstep(0.105, 0.150, length(b.xy - vec2(-0.20, 0.23)))) + 0.45 * (1.0 - smoothstep(0.05, 0.085, length(b.xy - vec2(0.19, -0.22)))); spark *= step(0.0, b.z);
  vec3 white = mix(vec3(0.90, 0.87, 0.84), vec3(0.62, 0.36, 0.31), 0.55 * smoothstep(0.52, 0.98, abs(s)) + 0.12 * smoothstep(0.03, 0.0, y - foot)); float rim = smoothstep(1.35, 1.0, r / IRIS); white = mix(white, white * vec3(0.62, 0.55, 0.52), rim * 0.22);
  diffuseColor.rgb = mix(white, hue, inIris) * lidDark;
}`],
        ['#include <normal_fragment_maps>', 'normal = normalize(normalMatrix * bulge);'],
        ['#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.24, 0.1, inIris);'],
        ['#include <lights_fragment_end>', `#include <lights_fragment_end>
{ reflectedLight.indirectSpecular *= lidDark * 0.9; reflectedLight.directSpecular *= 0.35 * lidDark;
  vec3 R = reflect(-geometryViewDir, normal); vec3 W = normalize(vec3(-0.42, 0.66, 0.62)), X = normalize(cross(vec3(0.0, 1.0, 0.0), W)), Y = cross(W, X); vec2 w = vec2(dot(R, X), dot(R, Y)) / vec2(0.3, 0.34); float on = step(0.0, dot(R, W)), win = on * (1.0 - smoothstep(0.78, 1.08, pow(pow(abs(w.x), 3.0) + pow(abs(w.y), 3.0), 0.3333)));
  bright = glint * vec3(1.0, 0.97, 0.9) * max(win * 0.6, spark * 0.85) * smoothstep(0.35, 0.8, lidDark);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * kind_ * vec3(1.0, 0.90, 0.78) * 0.50; lowRim *= 1.0; }`],
        ['#include <opaque_fragment>', 'outgoingLight += bright;\n#include <opaque_fragment>'],
      ]);
    }; m.customProgramCacheKey = () => 'dulaar-eye-people';
    for (const n of Object.values(this.nets)) { n.mesh = quiet(new THREE.Mesh(n.g, m), true); on.add(n.mesh); } this.Q = new THREE.Matrix4(); this.E = new THREE.Euler(); this.gaze = [[0, 0], [0, 0]]; this.detail('near');
  }
  detail(net) { for (const [key, n] of Object.entries(this.nets)) n.mesh.visible = key === net; }
  /** Where each eye looks: [to her left, up] in turns of the ball, for her left and her right eye. */
  look(l, r) { [[l, this.u.turnL], [r, this.u.turnR]].forEach(([[x, y], u], i) => { const a = clamp(x, -0.62, 0.62), b = clamp(y, -0.45, 0.4); this.gaze[i] = [a, b]; this.Q.makeRotationFromEuler(this.E.set(-b, a, 0, 'YXZ')); u.value.setFromMatrix4(this.Q); }); }
  lids(upL, upR, lowL, lowR) { this.u.lid.value.set(upL, upR, lowL, lowR); }
  remove() { for (const n of Object.values(this.nets)) n.g.dispose(); this.stuff.dispose(); }
}
