/**
 * The lower half of the girl of "How a butterfly grows" (madar.js), who lies on her tummy: the skirt of her dress from the waist to the knees, and her lower legs
 * with bare feet, which swing up behind her. The upper half is madar-tan.js; its own standing skirt is taken off where this one begins.
 *
 * All in her own units (madar-ladki.js): 0 between her eyes, +z where her body points, the ground at `ground`. Registers nothing.
 */
import { TAU, V, clamp01, mix, patch, pipe, shady, sheet, smooth } from './madar-stuff.js';

/** The rings of the skirt: [how far back, height above the ground, half its width, up, down, folds]. The first is hers at the waist. */
const RINGS = [[-1.95, 0.52, 0.70, 0.40, 0.44, 0], [-2.40, 0.55, 0.85, 0.47, 0.53, 0.010], [-2.85, 0.51, 0.91, 0.44, 0.50, 0.022], [-3.35, 0.43, 0.95, 0.36, 0.42, 0.040], [-3.85, 0.37, 1.02, 0.30, 0.36, 0.062], [-4.15, 0.35, 1.08, 0.29, 0.345, 0.075]];
const KNEE = [0.40, 0.30, -3.95], SHIN = 1.72;

export class Leti {
  constructor(on, dress, ground, chest) {
    this.group = new THREE.Group(); on.add(this.group); const at = (u) => { const q = u * (RINGS.length - 1), i = Math.min(RINGS.length - 2, Math.floor(q)), k = q - i, a = RINGS[Math.max(0, i - 1)], b = RINGS[i], c = RINGS[i + 1], d = RINGS[Math.min(RINGS.length - 1, i + 2)]; return b.map((v, n) => 0.5 * (2 * v + (c[n] - a[n]) * k + (2 * a[n] - 5 * v + 4 * c[n] - d[n]) * k * k + (3 * v - a[n] - 3 * c[n] + d[n]) * k ** 3)); };
    // From the waist, which leans with her chest, into the skirt, which lies on the ground.
    const waist = (a, y, w, dz) => V(Math.cos(a) * w, y, -0.23 + Math.sin(a) * dz).applyMatrix4(chest), rows = 26, round = 60;
    const g = sheet(rows, round, (u, v) => { const a = v * TAU, k = smooth(u / 0.24); const [z, h, w, up, down, fold] = at(clamp01((u - 0.10) / 0.90)), s = Math.sin(a), c = Math.cos(a), f = 1 + fold * (Math.sin(a * 11 + 0.8 * Math.sin(a * 2)) + 0.4 * Math.sin(a * 17 + 1)) * (1 - 0.75 * c ** 6), y = Math.max(0.012, h + (s > 0 ? up * Math.abs(s) ** 0.9 : -down * Math.abs(s) ** 0.75) * f), p = V(Math.sign(c) * Math.abs(c) ** 0.92 * w * mix(f, 1, 0.55 * c * c), ground + y, z - 0.10 * Math.sin(a * 11) * fold); if (k >= 1) return p.toArray(); const q = waist(-a, mix(-1.98, -2.35, k), mix(0.50, 0.66, k), mix(0.235, 0.36, k)); return q.lerp(p, k).toArray(); }, true);
    const n = g.getAttribute('position').count, shade = new Float32Array(n), kind = new Float32Array(n), uv = g.getAttribute('uv'); for (let i = 0; i < n; i += 1) { const u = uv.getX(i), a = uv.getY(i) * TAU, y = g.getAttribute('position').getY(i) - ground; shade[i] = mix(0.55, 1, smooth(y / 0.35)) * (1 - 0.16 * u * (0.5 - 0.5 * Math.sin(a * 11 + 0.8 * Math.sin(a * 2)))); kind[i] = u > 0.965 ? 1 : 0; } g.setAttribute('shade', new THREE.BufferAttribute(shade, 1)); g.setAttribute('kind', new THREE.BufferAttribute(kind, 1));
    this.skirt = shady(new THREE.Mesh(g, dress), false); this.group.add(this.skirt); this.inner = new THREE.MeshLambertMaterial({ color: '#2b2018', side: THREE.DoubleSide });
    // A leg: the knee is 0, the shin goes back along -z, the foot is stretched, its sole up. The far side of the knee sinks into the skirt.
    const m = this.flesh = new THREE.MeshStandardMaterial({ color: '#b0704a', roughness: 0.6, envMapIntensity: 0.7 }); m.onBeforeCompile = (s) => { s.fragmentShader = patch(s.fragmentShader, [['#include <opaque_fragment>', '{ float away = 1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0); outgoingLight += (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * vec3(0.55, 0.30, 0.20) * pow(away, 2.5); }\n#include <opaque_fragment>']]); }; m.customProgramCacheKey = () => 'madar-leg'; this.silver = new THREE.MeshStandardMaterial({ color: '#d9d4c8', roughness: 0.28, metalness: 0.8 });
    const leg = [[0, 0, 0.10, 0.12], [0, 0, 0.03, 0.215], [0, 0, -0.06, 0.222], [0, 0.0, -0.22, 0.200], [0, 0.03, -0.50, 0.205], [0, 0.03, -0.78, 0.185], [0, 0.01, -1.10, 0.145], [0, 0, -1.42, 0.112], [0, 0, -1.62, 0.115], [0, 0.015, -1.76, 0.115]];
    const foot = sheet(18, 20, (u, v) => { const a = v * TAU, z = mix(0.12, -0.86, u), end = Math.sin(Math.PI * clamp01(mix(0.02, 0.985, u))) ** 0.42, w = mix(0.115, 0.185, smooth(u * 1.35)) * end, h = mix(0.135, 0.065, smooth(u * 1.15)) * end, arch = 0.035 * Math.exp(-(((u - 0.48) / 0.18) ** 2)); return [Math.cos(a) * w * (1 - 0.12 * Math.exp(-(((u - 0.5) / 0.16) ** 2))), Math.sin(a) * h - (Math.sin(a) > 0 ? arch * Math.sin(a) : 0), z]; }, true);
    this.legs = [1, -1].map((side) => { const L = new THREE.Group(), F = new THREE.Group(); L.position.set(KNEE[0] * side, ground + KNEE[1], KNEE[2]); const shin = shady(new THREE.Mesh(pipe(leg, 18, true), m), false), f = shady(new THREE.Mesh(side > 0 ? foot : foot.clone(), m), false); F.position.set(0, 0.0, -SHIN); F.add(f); [0.115, 0.048, -0.008, -0.060, -0.107].forEach((x, i) => { const r = [0.062, 0.046, 0.043, 0.040, 0.036][i], t = shady(new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8).scale(1, 0.85, 1.35), m), false); t.position.set(-x * side, 0.0, [-0.90, -0.90, -0.88, -0.845, -0.80][i]); F.add(t); }); const ring = shady(new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.013, 7, 26), this.silver), false); ring.position.z = -SHIN + 0.16; ring.rotation.x = 0.22; L.add(shin, F, ring); this.group.add(L); return { L, F, side }; });
  }
  /** `beat`: the clock; `glad`: how lively they swing. */
  show(beat, glad = 0) { this.legs.forEach(({ L, F, side }, i) => { const w = Math.sin(beat * 1.9 + i * Math.PI * 0.92), a = mix(1.28, 1.36, glad) + (0.34 + 0.12 * glad) * w; L.rotation.set(a, 0.10 * side * (0.4 + 0.6 * w), 0, 'YXZ'); F.rotation.set(-0.42 - 0.20 * Math.sin(beat * 1.9 + i * 2.9 + 0.7), 0, 0); }); }
  remove() { this.group.traverse((q) => q.geometry?.dispose()); for (const m of [this.flesh, this.silver, this.inner]) m.dispose(); }
}
