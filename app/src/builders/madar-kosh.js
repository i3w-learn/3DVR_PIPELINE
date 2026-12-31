/**
 * The pupa of "How a butterfly grows" (madar.js): the case of a plain tiger. Smooth and jade green, hung by a short black stalk from a pad of white silk, with a
 * line of gold and black beads round its widest part and a few drops of gold. One unit is its height; the pad is at 0, the case hangs down.
 *
 * `clear`: 0 green, 1 clear as glass; then the folded orange wings with their dark veins and white dots are seen lying round the body inside (they are the
 * very wings of madar-titli.js). `open`: the seam at the front opens from below. `empty`: only the thin clear skin is left. `lit`: light from behind. Registers nothing.
 */
import { SPAN, distances } from './madar-titli.js';
import { patch, shady } from './madar-stuff.js';

const LINE = [[0, 0.0], [0.050, -0.002], [0.034, -0.014], [0.017, -0.030], [0.017, -0.075], [0.030, -0.095], [0.075, -0.118], [0.135, -0.150], [0.190, -0.195], [0.228, -0.245], [0.241, -0.295], [0.236, -0.335], [0.226, -0.40], [0.224, -0.50], [0.232, -0.60], [0.234, -0.70], [0.218, -0.80], [0.175, -0.89], [0.105, -0.96], [0.045, -0.99], [0, -1.0]];
export class Kosh {
  constructor(on) {
    const line = new THREE.CatmullRomCurve3(LINE.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getPoints(46).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)).reverse(); const g = this.g = new THREE.LatheGeometry(line, 40), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const y = p.getY(i), k = Math.max(0, Math.min(1, (-y - 0.34) / 0.3)); p.setZ(i, p.getZ(i) * (1 + (p.getZ(i) > 0 ? 0.10 * k : -0.05 * k))); } g.computeVertexNormals();
    this.u = { clear: { value: 0 }, open: { value: 0 }, empty: { value: 0 }, lit: { value: 0 }, grown: { value: 1 }, from: { value: 0 }, soft: { value: 0 }, wing: { value: distances() } };
    const m = this.stuff = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.27, clearcoat: 0.55, clearcoatRoughness: 0.12, side: THREE.DoubleSide, transparent: true, envMapIntensity: 0.9 }); m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u); s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vE;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vE = normalize((inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz - position);']]);
      s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>\nvarying vec3 vP; varying vec3 vE; uniform float clear; uniform float open; uniform float empty; uniform float lit; uniform float grown; uniform float from; uniform float soft; uniform sampler2D wing; float gold; float glow; float own;
vec4 folded(vec3 p) { float a = atan(p.x, p.z), side = abs(a), k = (-p.y - 0.245) / 0.70, x = 0.015 + 0.475 * k, y = 0.008 + 0.225 * k + (0.62 - side) * 0.150 * (0.45 + 0.75 * k); return vec4(x, y, side, k); }`],
        ['#include <color_fragment>', `{
  float a = atan(vP.x, vP.z), y = vP.y; if (y < -0.105 - 0.90 * grown || (from > 0.001 && y > -from)) discard;
  float seam = abs(a) - open * 1.15 * (1.0 - smoothstep(-0.62, -0.30, y)); if (open > 0.001 && seam < 0.0) discard;
  float stalk = smoothstep(-0.085, -0.075, y), pad = smoothstep(-0.022, -0.016, y); vec3 jade = mix(vec3(0.085, 0.310, 0.105), vec3(0.170, 0.430, 0.170), smoothstep(-0.9, -0.2, y)); jade = mix(jade, vec3(0.26, 0.50, 0.22), 0.4 * (1.0 - smoothstep(0.0, 0.9, abs(a))) * (1.0 - smoothstep(-0.5, -0.35, y)));
  { float s = abs(abs(a) - (0.98 + 0.12 * sin(y * 7.0))); jade *= 1.0 - 0.10 * (1.0 - smoothstep(0.0, 0.10, s)) * (1.0 - smoothstep(-0.44, -0.36, y)) * smoothstep(-0.97, -0.88, y); }
  // What lies inside: the two forewings, folded round the body, meeting at the front; between and above them the dark body.
  vec3 P1 = vP - vE * 0.030; vec4 q = folded(P1); vec2 w2 = q.xy; vec2 st = vec2((w2.x + 0.01) / ${SPAN.toFixed(2)} * 0.5, (w2.y + 0.10) / ${SPAN.toFixed(2)}); vec4 d = texture2D(wing, st); float inside = smoothstep(0.24, 0.262, d.r) * step(0.0, q.w) * step(q.z, 1.62);
  float vein = 1.0 - smoothstep(0.0022, 0.0040, d.g * d.g * 0.03), rim = 1.0 - smoothstep(0.004, 0.016, (d.r - 0.25) / 5.0), s1 = dot(w2 - vec2(0.235, 0.198), vec2(0.394, 0.919)), corner_ = smoothstep(-0.004, 0.006, s1); vec3 orange = mix(vec3(0.50, 0.15, 0.022), vec3(0.72, 0.27, 0.040), smoothstep(0.05, 0.7, q.w)), dark = vec3(0.026, 0.018, 0.016), w = mix(orange, dark, max(max(corner_, rim * 0.9), vein * 0.85)); w = mix(w, vec3(0.80, 0.77, 0.70), smoothstep(0.45, 0.55, d.b)); vec3 body = mix(vec3(0.040, 0.026, 0.020), vec3(0.17, 0.085, 0.035), 0.5 + 0.5 * sin(y * 60.0)) ; body = mix(body, dark, (1.0 - smoothstep(-0.42, -0.34, y))); vec3 in_ = mix(body, w, inside); in_ = mix(in_, dark, (1.0 - smoothstep(0.012, 0.030, q.z)) * (1.0 - smoothstep(-0.4, -0.3, y)));
  vec3 c = mix(jade, in_ * 0.94 + vec3(0.012, 0.020, 0.014), smoothstep(0.0, 1.0, clear)); c = mix(c, mix(vec3(0.62, 0.66, 0.56), vec3(0.75), 0.3), empty);
  float bead = -0.292 + 0.004 * cos(a * 2.0), on = 1.0 - smoothstep(0.0085, 0.0115, abs(y - bead)), dotg = smoothstep(-0.15, 0.25, cos(a * 26.0)); gold = on * dotg; c = mix(c, vec3(0.03, 0.022, 0.018), on * (1.0 - dotg)); float line2 = 1.0 - smoothstep(0.003, 0.005, abs(y - bead - 0.0145)); c = mix(c, vec3(0.035, 0.028, 0.020), line2 * 0.9);
  for (int i = 0; i < 5; i += 1) { float ga = (float(i) - 2.0) * 0.62, gy = i == 2 ? -0.90 : (i == 1 || i == 3 ? -0.845 : -0.43); vec2 e = vec2((a - ga) * 0.2, y - gy); gold = max(gold, 1.0 - smoothstep(0.0085, 0.0125, length(e))); } gold *= 1.0 - 0.7 * empty; gold *= smoothstep(-0.105 - 0.90 * grown, -0.13 - 0.80 * grown, y) ;
  c = mix(c, vec3(0.92, 0.62, 0.16), gold); c = mix(c, vec3(0.020, 0.016, 0.014), stalk * (1.0 - pad)); c = mix(c, vec3(0.80, 0.78, 0.70), pad); gold *= 1.0 - soft; c = mix(c, vec3(0.22, 0.40, 0.09) * (0.92 + 0.16 * sin(y * 70.0 + 2.0 * sin(a * 3.0)) * (1.0 - smoothstep(0.0, 1.6, abs(a)) * 0.4)), soft * 0.85 * (1.0 - stalk)); diffuseColor.rgb = c; glow = (1.0 - stalk) * (1.0 - gold); own = max(gold, stalk);
  diffuseColor.a = mix(1.0, 0.30, empty * (1.0 - own));
}`],
        ['#include <metalnessmap_fragment>', 'float metalnessFactor = gold * 0.85;'],
        ['#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(roughness, 0.62, soft), 0.24, gold);'],
        ['#include <opaque_fragment>', `{ float away = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); vec3 hue = diffuseColor.rgb;
#if NUM_DIR_LIGHTS > 0
  for (int i = 0; i < NUM_DIR_LIGHTS; i += 1) { float n = dot(normal, directionalLights[i].direction); outgoingLight += hue * directionalLights[i].color * RECIPROCAL_PI * vec3(0.8, 1.0, 0.7) * glow * 0.6 * clamp(0.6 - abs(n + 0.1), 0.0, 0.6); }
#endif
  outgoingLight += hue * lit * glow * mix(vec3(0.9, 1.0, 0.55), vec3(1.6, 1.15, 0.7), clear) * (0.55 + 0.6 * away); outgoingLight += vec3(0.20, 0.23, 0.20) * pow(away, 3.0) * glow; diffuseColor.a = min(1.0, diffuseColor.a + 0.45 * empty * pow(away, 2.0)); }
#include <opaque_fragment>`]]);
    }; m.customProgramCacheKey = () => 'madar-kosh'; this.mesh = shady(new THREE.Mesh(g, m), true, true); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; this.group = new THREE.Group(); this.group.add(this.mesh); on.add(this.group);
  }
  show({ clear = 0, open = 0, empty = 0, lit = 0, grown = 1, from = 0, soft = 0, slim = 1 }) { const u = this.u; u.from.value = from; u.soft.value = soft; this.stuff.clearcoat = 0.55 * (1 - soft); this.mesh.scale.set(slim, 1, slim); u.clear.value = clear; u.open.value = open; u.empty.value = empty; u.lit.value = lit; u.grown.value = grown; }
  remove() { this.g.dispose(); this.stuff.dispose(); }
}
