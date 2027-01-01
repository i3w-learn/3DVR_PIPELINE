/**
 * The egg of "How a butterfly grows" (madar.js): like a small ribbed pearl, taller than wide, glued to the leaf by its foot. One unit is its height.
 *
 * `ripe`: the dark head of the caterpillar shows through the top. `hole`: how wide the hole is that it has gnawed near the top (0 none). `eaten`: how much of
 * the shell the caterpillar has eaten, from the top down. Registers nothing.
 */
import { TAU, patch, shady } from './madar-stuff.js';

const RIBS = 19, LINE = [[0, 0], [0.27, 0.0], [0.345, 0.045], [0.395, 0.14], [0.418, 0.27], [0.415, 0.40], [0.392, 0.54], [0.345, 0.68], [0.275, 0.80], [0.19, 0.895], [0.10, 0.955], [0.04, 0.978], [0, 0.98]];
export const HOLE = new THREE.Vector3(-0.10, 0.90, 0.17);
export class Anda {
  constructor(on) {
    const line = new THREE.CatmullRomCurve3(LINE.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getPoints(26).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)); this.g = new THREE.LatheGeometry(line, 57); this.u = { ripe: { value: 0 }, hole: { value: 0 }, eaten: { value: 0 }, holeAt: { value: HOLE }, warm: { value: 0 }, nib: { value: 0 } };
    const m = this.stuff = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.50, clearcoat: 0.10, clearcoatRoughness: 0.3, side: THREE.DoubleSide, alphaToCoverage: true, envMapIntensity: 0.7 }); m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u); s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nvarying vec3 vP;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvP = position;']]);
      s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>\nvarying vec3 vP; uniform float ripe; uniform float hole; uniform float eaten; uniform float warm; uniform float nib; uniform vec3 holeAt; float ribH; float soft;
float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.1137, 0.1373)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z * 9.7); } float vn3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`],
        ['#include <color_fragment>', `{
  float a = atan(vP.z, vP.x), r = length(vP.xz), up = vP.y, fade = smoothstep(0.03, 0.17, r) * smoothstep(0.0, 0.10, up); float k = abs(sin(a * ${(RIBS / 2).toFixed(1)})), rib = pow(1.0 - k, 0.8); rib *= fade; float rows = 0.5 + 0.5 * cos(up * 150.0); float valley = (1.0 - rib) * fade; ribH = 0.020 * rib + 0.0015 * rows * valley;
  float rag = 0.030 * (vn3(vP * 17.0) - 0.5) + 0.012 * (vn3(vP * 46.0) - 0.5), d = min(length(vP - holeAt) - hole + rag, (1.04 - 1.0 * eaten + 0.09 * sin(a * 3.0 + 1.0) * eaten + 0.05 * abs(sin(a * 6.5)) * eaten + rag) - up); if (hole <= 0.001 && eaten <= 0.001) d = 1.0; if (nib > 0.001) d = min(d, min(length(vP - vec3(-0.17, 0.42, 0.375)) - nib, length(vP - vec3(-0.12, 0.53, 0.365)) - nib * 0.75) + 0.5 * rag); float w = fwidth(d) + 1e-5; diffuseColor.a = clamp(d / w + 0.5, 0.0, 1.0); if (diffuseColor.a < 0.05) discard;
  vec3 pearl = mix(vec3(0.36, 0.305, 0.175), vec3(0.68, 0.64, 0.52), rib); pearl *= 1.0 - 0.045 * rows * valley; pearl = mix(pearl, vec3(0.52, 0.54, 0.30), 0.28 * (1.0 - smoothstep(0.0, 0.5, up))); soft = 1.0;
  float thr = (1.0 - smoothstep(0.17, 0.33, length((vP - vec3(-0.03, 0.76, 0.12)) * vec3(1.0, 1.15, 0.7)))); pearl = mix(pearl, vec3(0.040, 0.026, 0.022), ripe * 0.97 * thr * (1.0 - 0.16 * rib)); pearl = mix(pearl, pearl * vec3(0.93, 0.90, 0.80), ripe * 0.5);
  pearl = mix(pearl, vec3(0.70, 0.67, 0.55), (1.0 - smoothstep(0.0, 0.022, d)) * 0.7); if (!gl_FrontFacing) pearl *= vec3(0.80, 0.76, 0.62); diffuseColor.rgb = pearl;
}`],
        ['#include <normal_fragment_maps>', '{ vec3 vp = -vViewPosition, dx = dFdx(vp), dy = dFdy(vp); float unit = length(dx) / max(1e-6, length(dFdx(vP))), hx = dFdx(ribH) * unit, hy = dFdy(ribH) * unit; vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); vec3 g = sign(det) * (hx * r1 + hy * r2); g *= smoothstep(0.08, 0.45, abs(dot(normal, normalize(vViewPosition)))); normal = normalize(abs(det) * normal - g); }'],
        ['#include <opaque_fragment>', `{ float away = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition)));
#if NUM_DIR_LIGHTS > 0
  for (int i = 0; i < NUM_DIR_LIGHTS; i += 1) { float n = dot(normal, directionalLights[i].direction); outgoingLight += diffuseColor.rgb * directionalLights[i].color * RECIPROCAL_PI * vec3(0.9, 0.72, 0.42) * 0.25 * clamp(0.55 - abs(n + 0.15), 0.0, 1.0); }
#endif
  outgoingLight += vec3(0.20, 0.17, 0.12) * pow(away, 3.0) + diffuseColor.rgb * vec3(1.0, 0.72, 0.32) * (warm + 0.55 * ripe * (1.0 - away) * warm * 6.0); }
#include <opaque_fragment>`]]);
    }; m.customProgramCacheKey = () => 'madar-egg'; this.mesh = shady(new THREE.Mesh(this.g, m), true, true); this.mesh.frustumCulled = false; this.group = new THREE.Group(); this.group.add(this.mesh); on.add(this.group); void TAU;
  }
  show({ ripe = 0, hole = 0, eaten = 0, warm = 0, nib = 0 }) { this.u.nib.value = nib; this.u.ripe.value = ripe; this.u.hole.value = hole; this.u.eaten.value = eaten; this.u.warm.value = warm; }
  remove() { this.g.dispose(); this.stuff.dispose(); }
}
