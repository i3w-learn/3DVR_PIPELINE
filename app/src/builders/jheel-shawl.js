/**
 * One shawl for two (Day and night, jheel.js): woven wool from Kullu in oat, honey and madder red, rows of small
 * stepped diamonds over its whole length and a broad bright band below. It lies round the backs of the girl and her brother and is shut before them; when the sun
 * is there it slips from their shoulders and stays on the boards.
 *
 * It is a net between two lines: over the shoulders above, on the boards below. Both lines go round the two bodies, whose
 * places are given each frame, so it moves with every breath. Registers nothing.
 */
import { clamp01, lumps, mix, numbers, smooth, some } from './jheel-stuff.js';

const ROWS = 12, ACROSS = 72;
/** The weave: `u` along the shawl (six small diamonds, then it begins again), `v` from its upper edge down: rows of stepped diamonds and thin stripes over its whole length, and the broad band below. */
const AGAIN = 7;
function weave() {
  const RED = [0.60, 0.11, 0.10], BRICK = [0.70, 0.24, 0.12], GOLD = [0.90, 0.60, 0.17], GREEN = [0.10, 0.36, 0.30], INK = [0.15, 0.09, 0.11], ROSE = [0.80, 0.30, 0.38], OAT = [0.83, 0.72, 0.54], HONEY = [0.84, 0.58, 0.28];
  const LINES = [[0.0, 0.05, RED], [0.055, 0.068, GREEN], [0.105, 0.117, BRICK], [0.262, 0.274, GREEN], [0.284, 0.302, RED], [0.312, 0.324, GREEN], [0.468, 0.480, GREEN], [0.490, 0.508, RED], [0.518, 0.530, GREEN], [0.690, 0.702, BRICK], [0.722, 0.742, INK], [0.742, 0.768, RED], [0.926, 0.954, RED], [0.954, 0.976, INK]], ROWS_OF = [[0.140, 0.238, HONEY, RED, GOLD], [0.346, 0.444, BRICK, GOLD, INK], [0.552, 0.650, HONEY, GREEN, GOLD]];
  const map = numbers(512, 512, (u, v) => { const x = u * 6, thread = 0.9 + 0.09 * Math.sin(u * 512 * 1.7) * Math.sin(v * 512 * 1.5) + 0.09 * (some(Math.floor(u * 256) + 600 * Math.floor(v * 170), 3) - 0.5), across = Math.abs((x % 1) - 0.5) * 2; let c = OAT;
    for (const [a, b, hue] of LINES) if (v >= a && v < b) c = hue;
    for (const [a, b, ground, stone, heart] of ROWS_OF) if (v >= a && v < b) { const y = Math.abs((v - (a + b) / 2) / ((b - a) / 2)), d = Math.floor(across * 5) / 5 + Math.floor(y * 5) / 5; c = y > 0.9 ? INK : d < 0.3 ? heart : d < 0.75 ? stone : d < 0.95 ? OAT : ground; }
    if (v >= 0.768 && v < 0.926) { const y = Math.abs((v - 0.847) / 0.079), step = Math.floor(across * 6) / 6, n = Math.floor(x) % 3; c = step + Math.floor(y * 6) / 6 < 0.34 ? GOLD : step + Math.floor(y * 6) / 6 < 0.68 ? [GREEN, ROSE, INK][n] : step + y < 1.05 ? OAT : RED; }
    return [...c.map((k) => k * thread), 1]; }, { srgb: true }); map.wrapS = THREE.RepeatWrapping; map.repeat.set(AGAIN, 1); map.anisotropy = 8; map.needsUpdate = true; return map;
}
export class Shawl {
  constructor(set) {
    const n = (ROWS + 1) * (ACROSS + 1), uv = [], index = []; for (let i = 0; i <= ROWS; i += 1) for (let j = 0; j <= ACROSS; j += 1) { uv.push(j / ACROSS, i / ROWS); if (i < ROWS && j < ACROSS) { const a = i * (ACROSS + 1) + j, b = a + ACROSS + 1; index.push(a, a + 1, b, b, a + 1, b + 1); } }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); this.map = weave(); this.m = new THREE.MeshStandardMaterial({ map: this.map, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }); this.m.fog = false;
    // Wool: a soft bright edge where one looks along it.
    this.m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * 0.0;').replace('#include <opaque_fragment>', 'float edge = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.6); outgoingLight += diffuseColor.rgb * edge * 0.35 * (reflectedLight.indirectDiffuse / max(vec3(0.001), diffuseColor.rgb)) ;\n#include <opaque_fragment>'); };
    this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.userData = { castShadow: true, receiveShadow: true }; set.add(this.mesh);
  }
  /**
   * `a`, `b`: where each sits: { x, z, seat (height of the boards), top (height of the shoulders), r (how broad) }; `out`: which way they
   * look [x, z]; `slip`: 0 round the shoulders, 1 down on the boards; `shut`: how far it is closed before them; `flat`: how flat it is pressed (the bed is made over it).
   */
  show(a, b, out, slip, shut, clock, flat = 0) {
    const P = this.g.getAttribute('position'), s = smooth(slip), dx = b.x - a.x, dz = b.z - a.z, long = Math.hypot(dx, dz), ax = dx / long, az = dz / long, [ox, oz] = out, ARC = 0.92, half = long / 2, whole = 2 * (half + ARC) + long, cut = (1 - shut * (1 - s)) * (half + 0.34) - 0.12 * shut * (1 - s); let at = 0;
    for (let i = 0; i <= ROWS; i += 1) for (let j = 0; j <= ACROSS; j += 1, at += 1) {
      const v = i / ROWS, u = j / ACROSS, d = mix(cut, whole - cut, u); let w, side, front;
      // Along: from the middle before them to the front of the first, round its outer side, behind both, round the second, back to the middle.
      if (d < half) { w = 0.5 - 0.5 * (d / half); side = 0; front = 1; } else if (d < half + ARC) { const t = ((d - half) / ARC) * Math.PI; w = 0; side = -Math.sin(t); front = Math.cos(t); } else if (d < half + ARC + long) { w = (d - half - ARC) / long; side = 0; front = -1; } else if (d < whole - half) { const t = ((whole - half - d) / ARC) * Math.PI; w = 1; side = Math.sin(t); front = Math.cos(t); } else { w = 0.5 + 0.5 * ((whole - d) / half); side = 0; front = 1; }
      const x0 = mix(a.x, b.x, w), z0 = mix(a.z, b.z, w), e = smooth(w), top = mix(a.top, b.top, e), seat = mix(a.seat, b.seat, w), r0 = mix(a.r, b.r, w), mid = Math.sin(Math.PI * w), before = Math.max(0, front);
      // Down: close at the neck, over the shoulder, over the knees before, then in folds to the boards.
      // Between the two it sinks in, so that one sees two children under it; from each shoulder it falls in deep soft folds.
      const over = smooth(v / 0.2), fall = clamp01((v - 0.14) / 0.86), lap_ = 0.02 * smooth((0.06 - u) / 0.04) * before, gap = mid ** 2.4, wave = u * 64 + 1.5 * Math.sin(u * 11) + 0.9 * v, fold = 1.15 - 2.1 * Math.abs(Math.sin(wave * 0.5)) ** 0.8 + 0.3 * Math.sin(u * 27 + 2 - 2.4 * v), deep = 0.010 + 0.046 * smooth(fall * 1.5 + 0.05), r = r0 * mix(0.5, 1, over) - gap * (front > 0 ? 0.14 * (1 - 0.8 * smooth(fall / 0.5)) : 0.05) * over + 0.03 * fall + fold * deep * over + lap_ + 0.23 * before * (1 - 0.3 * gap) * smooth((fall - 0.08) / 0.42), y = mix(top + 0.07 * (1 - over) - 0.13 * gap * (1 - fall), seat + 0.012 - 0.2 * before, fall ** 0.96) + 0.004 * Math.sin(clock * 1.7 + w * 2) * (1 - fall);
      // Slipped: a soft heap round their hips, lying on the boards.
      const k = v * 2.2 + 0.35 * lumps(u * 7, v * 3, 8), layR = r0 * 0.98 + 0.03 + 0.15 * Math.abs((k % 2) - 1) + fold * 0.02, layY = seat + 0.014 + (1 - 0.86 * smooth(flat)) * ((0.06 + 0.07 * lumps(u * 11, 2, 7)) * Math.sin(Math.PI * v) ** 0.7 + 0.04 * lumps(u * 15, v * 6, 9) * (1 - v)), R = mix(r, layR, s), Y = mix(y, layY, s);
      P.setXYZ(at, x0 + ax * side * R + ox * front * R, Y, z0 + az * side * R + oz * front * R);
    }
    P.needsUpdate = true; this.g.computeVertexNormals();
  }
  remove() { this.g.dispose(); this.m.dispose(); this.map.dispose(); this.mesh.removeFromParent(); }
}
