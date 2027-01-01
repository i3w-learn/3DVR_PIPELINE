/**
 * The butterfly of "Our five senses" (indriya.js): a blue one of the Indian gardens, deep blue at the body, shining like the sky, with a dark velvet
 * edge and white dots; below, warm brown with rings. Four wings that bend (each a small net laid anew in every picture), a furry body, two feelers.
 */
import { TAU, clamp01, mix, numbers, quiet, ramp, shady, smooth } from './indriya-stuff.js';

const FORE = [[0, 0.02], [0.12, 0.13], [0.3, 0.29], [0.46, 0.39], [0.56, 0.41], [0.6, 0.36], [0.57, 0.24], [0.53, 0.12], [0.49, 0.02], [0.36, -0.04], [0.18, -0.045], [0, -0.02]], HIND = [[0, 0.01], [0.16, 0.02], [0.33, 0], [0.45, -0.07], [0.49, -0.18], [0.45, -0.3], [0.36, -0.39], [0.25, -0.43], [0.15, -0.36], [0.07, -0.2], [0, -0.05]];
/** One wing's box in the sheet: x from 0 to .62, y from -.46 to .46; the two wings side by side, the upper sides above, the lower sides below. */
const SPAN = 0.64, LOW = -0.47, HIGH = 0.45;
const closed = (P) => new THREE.CatmullRomCurve3(P.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal').getPoints(90).map((p) => [p.x, p.y]);
function edge(P, x, y) { let d = 9, on = false; for (let i = 0, j = P.length - 1; i < P.length; j = i, i += 1) { const [ax, ay] = P[j], [bx, by] = P[i], vx = bx - ax, vy = by - ay, t = clamp01(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy + 1e-9)); d = Math.min(d, Math.hypot(x - ax - vx * t, y - ay - vy * t)); if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) on = !on; } return on ? d : -d; }
export function wingSheet() {
  const F = closed(FORE), H = closed(HIND), hex = (h) => { const c = new THREE.Color(h).convertLinearToSRGB(); return [c.r, c.g, c.b]; }, NIGHT = hex('#14122b'), DEEP = hex('#1a3fae'), SKY = hex('#2f86ea'), PALE = hex('#8fd0fb'), WHITE = hex('#fffaf0'), GOLD = hex('#f0a22c'), BROWN = hex('#7a5230'), SAND = hex('#d9b483'), lay = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k)));
  return numbers(512, 512, (u, v) => {
    const hind = u > 0.5, under = v > 0.5, x = ((u * 2) % 1) * SPAN, y = mix(LOW, HIGH, (v * 2) % 1), P = hind ? H : F, d = edge(P, x, y), a = ramp(-0.004, 0.006, d), r = Math.hypot(x, y), w = Math.atan2(y - (hind ? -0.02 : 0.02), x + 0.02), rays = hind ? 7.5 : 8.5, vein = Math.abs(Math.sin(w * rays + (hind ? 0.4 : 0.2))), line = ramp(0.16 / (0.6 + r * 5), 0.05 / (0.6 + r * 5), vein) * ramp(0.05, 0.12, r);
    let c; if (!under) { c = lay(DEEP, SKY, ramp(0.05, 0.3, r)); c = lay(c, PALE, 0.75 * Math.exp(-(((r - 0.36) / 0.09) ** 2))); c = lay(c, NIGHT, 0.6 * line); c = lay(c, NIGHT, ramp(0.085, 0.045, d + (hind ? 0 : -0.045 * ramp(0.42, 0.56, x)))); } else { c = lay(BROWN, SAND, 0.4 + 0.45 * Math.sin(r * 46)); c = lay(c, BROWN, 0.7 * line); c = lay(c, NIGHT, 0.7 * ramp(0.05, 0.02, d)); }
    const dot = Math.exp(-(((d - 0.03) / 0.0085) ** 2)) * ramp(0.35, 0.75, 1 - vein) * ramp(0.2, 0.3, r); c = lay(c, WHITE, 1.3 * dot); const spot = (sx, sy, big) => { const q = Math.hypot(x - sx, y - sy) / big; c = lay(c, under ? GOLD : WHITE, ramp(1.05, 0.95, q)); c = lay(c, NIGHT, ramp(0.72, 0.62, q)); c = lay(c, PALE, ramp(0.3, 0.2, q)); }; if (hind) { spot(0.36, -0.17, 0.042); spot(0.29, -0.28, 0.034); } else spot(0.43, 0.2, 0.032); return [...c, a];
  }, { srgb: true });
}
const N = 7, M = 5;
export class Titli {
  constructor(set) {
    this.group = new THREE.Group(); set.add(this.group); this.map = wingSheet(); const g = this.g = new THREE.BufferGeometry(), n = 4 * (N + 1) * (M + 1), uv = new Float32Array(n * 2), idx = []; this.at = new Float32Array(n * 3); let k = 0; for (let w = 0; w < 4; w += 1) for (let i = 0; i <= N; i += 1) for (let j = 0; j <= M; j += 1, k += 1) { uv.set([(w > 1 ? 0.5 : 0) + (0.004 + 0.992 * (i / N)) * 0.5, (0.004 + 0.992 * (j / M)) * 0.5], k * 2); if (i < N && j < M) { const a = k, b = k + 1, c = k + M + 1, d = c + 1; if (w % 2) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); } }
    g.setAttribute('position', new THREE.BufferAttribute(this.at, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    const m = this.stuff = new THREE.MeshStandardMaterial({ map: this.map, roughness: 0.92, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5, alphaToCoverage: true, envMapIntensity: 0.8 }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec2 at = vMapUv; if (!gl_FrontFacing) at.y += 0.5; vec4 wing = texture2D(map, at); diffuseColor *= wing;').replace('#include <opaque_fragment>', `{ float a = clamp(dot(normal, geometryViewDir), 0.0, 1.0), blue = smoothstep(0.02, 0.3, diffuseColor.b - diffuseColor.r); outgoingLight += diffuseColor.rgb * blue * (0.5 + 0.9 * pow(a, 3.0)) + vec3(0.02, 0.12, 0.2) * blue * pow(1.0 - a, 2.0);
#if NUM_DIR_LIGHTS > 0
for (int i = 0; i < NUM_DIR_LIGHTS; i += 1) outgoingLight += diffuseColor.rgb * directionalLights[i].color * RECIPROCAL_PI * 0.55 * clamp(-dot(normal, directionalLights[i].direction), 0.0, 1.0);
#endif
}\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'indriya-wing';
    this.wings = shady(new THREE.Mesh(g, m), false, false); this.group.add(this.wings); const dark = this.dark = new THREE.MeshStandardMaterial({ color: '#2a2033', roughness: 0.9 }), body = this.body = new THREE.LatheGeometry([[0, -0.2], [0.014, -0.18], [0.021, -0.1], [0.017, -0.02], [0.03, 0.03], [0.031, 0.07], [0.017, 0.1], [0.026, 0.12], [0.026, 0.145], [0, 0.165]].map(([x, y]) => new THREE.Vector2(x, y)), 10); this.trunk = quiet(new THREE.Mesh(body, dark)); this.group.add(this.trunk);
    this.feel = []; for (const s of [1, -1]) { const c = new THREE.CatmullRomCurve3([[0.01 * s, 0.15, 0.012], [0.05 * s, 0.24, 0.04], [0.09 * s, 0.31, 0.03]].map((p) => new THREE.Vector3(...p))), t = new THREE.TubeGeometry(c, 6, 0.0045, 4), b = new THREE.SphereGeometry(0.0105, 6, 5); b.translate(0.09 * s, 0.312, 0.03); for (const q of [t, b]) { this.group.add(quiet(new THREE.Mesh(q, dark))); this.feel.push(q); } }
    this.spread(0.3, 0.3);
  }
  /** `up`: how far the wings stand up (0 flat, 1.5 shut above); `late`: the same a moment before, for their tips. */
  spread(up, late) {
    let k = 0; for (let w = 0; w < 4; w += 1) { const s = w % 2 ? -1 : 1, hind = w > 1; for (let i = 0; i <= N; i += 1) for (let j = 0; j <= M; j += 1, k += 1) { const x = (i / N) * SPAN, y = mix(LOW, HIGH, j / M), q = x / SPAN, a = mix(up, late, q * q * 0.9 + 0.1 * clamp01(-y * 2)) - (hind ? 0.06 : 0), c = Math.cos(a), h = Math.sin(a); this.at.set([s * (0.012 + x * c), y + 0.045, x * h + 0.016 - (hind ? 0.004 : 0) + 0.03 * q * q * Math.cos(a)], k * 3); } }
    this.g.getAttribute('position').needsUpdate = true; this.g.computeVertexNormals();
  }
  /** The whole butterfly, small, as it is mirrored in an eye. */
  small() { const F = closed(FORE), H = closed(HIND), W = 1.35; return numbers(96, 96, (u, v) => { const x = Math.abs(u - 0.5) * W, y = (v - 0.5) * W, d = Math.max(edge(F, x, y - 0.045), edge(H, x, y - 0.045)), k = ramp(-0.012, 0.012, d), rim = ramp(0.07, 0.03, d), body = ramp(0.035, 0.015, Math.hypot(x, y * 0.16)); return [mix(0.25, 0.03, Math.max(rim, body)), mix(0.62, 0.05, Math.max(rim, body)), mix(1, 0.12, Math.max(rim, body)), Math.max(k, body)]; }, { srgb: true, mips: false }); }
  remove() { for (const x of [this.g, this.map, this.stuff, this.dark, this.body, ...this.feel]) x.dispose(); }
}
void TAU; void smooth;
