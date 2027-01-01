/**
 * The butterflies of "गिनती 1 से 20" (ghati.js): saffron, blue and rose, with dark edges and pale dots. Their two wings beat, their body hangs between. They are told
 * where they are, which way they look and how far their wings are up. Registers nothing.
 */
import { TAU, V, clamp01, joined, mix, net, numbers, quiet, rgb, smooth } from './ghati-stuff.js';

const MOST = 4, HUES = ['#ff8a14', '#2f8fe0', '#e8557f', '#f2b01e'];
/** One wing: its root at the left edge, the front wing above, the hind wing below; light and dark as numbers, its colour comes from the butterfly. */
const wing = () => numbers(128, 128, (u, v) => { const y = v * 2 - 1, lobe = (cx, cy, rx, ry, a) => { const c = Math.cos(a), s = Math.sin(a), X = u - cx, Y = y - cy, p = X * c + Y * s, q = -X * s + Y * c; return 1 - Math.hypot(p / rx, q / ry); }, front = lobe(0.46, 0.42, 0.56, 0.34, 0.62), hind = lobe(0.36, -0.36, 0.44, 0.36, -0.50), d = Math.max(front, hind), edge = smooth((0.27 - d) / 0.10), a = Math.atan2(y - (front > hind ? 0.02 : -0.02), u + 0.02), vein = smooth((Math.abs(Math.sin(a * 8.5)) - 0.05) / 0.10), dot = smooth((0.075 - Math.abs(d - 0.135)) / 0.05) * smooth((Math.abs(Math.sin(a * 11)) - 0.72) / 0.12), body = mix(0.42 + 0.58 * clamp01(u * 1.7), 1, 0.3) * mix(0.45, 1, vein); const c = mix(body, 0.10, edge), w = mix(c, 0.95, dot * edge); return [w, w, dot * edge > 0.5 ? 1 : 0, clamp01(d / 0.035)]; });

export class Titli {
  constructor(set) {
    const g = this.group = new THREE.Group(); set.add(g); this.map = wing(); const sheet = net(3, 3, (i, j) => [0.03 + i * 0.97, j * 2 - 1, 0.10 * Math.sin(i * 2.6) * (1 - 0.5 * Math.abs(j * 2 - 1))]); { const uv = sheet.getAttribute('uv'), P = sheet.getAttribute('position'); for (let q = 0; q < uv.count; q += 1) uv.setXY(q, P.getX(q), P.getY(q) * 0.5 + 0.5); }
    this.stuff = new THREE.MeshStandardMaterial({ map: this.map, side: THREE.DoubleSide, roughness: 0.55, envMapIntensity: 0.5, alphaTest: 0.5, emissive: '#ffffff', emissiveIntensity: 0.16, emissiveMap: this.map }); this.stuff.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '{ vec4 t = texture2D(map, vMapUv); diffuseColor.a = t.a; vec3 dots = vec3(0.95, 0.90, 0.78); diffuseColor.rgb = t.b > 0.5 && t.r > 0.4 ? dots : vColor * t.r; }').replace('#include <color_fragment>', '').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb;'); }; this.stuff.customProgramCacheKey = () => 'ghati-titli';
    this.wings = quiet(new THREE.InstancedMesh(sheet, this.stuff, MOST * 2)); this.wings.setColorAt(0, new THREE.Color()); const D = rgb('#3a2418'), parts = [{ g: new THREE.SphereGeometry(1, 7, 5), m: new THREE.Matrix4().makeScale(0.055, 0.42, 0.06), tint: D }, { g: new THREE.SphereGeometry(0.085, 7, 5), m: new THREE.Matrix4().makeTranslation(0, 0.46, 0.02), tint: D }, ...[-1, 1].map((s) => ({ g: net(3, 3, (i, j) => { const a = -j * TAU, r = i > 0.9 ? 0.028 : 0.012; return [s * (0.02 + 0.20 * i) + Math.cos(a) * r, 0.50 + 0.34 * i, 0.03 + 0.10 * i * i + Math.sin(a) * r]; }), tint: D }))]; this.bodies = quiet(new THREE.InstancedMesh(joined(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), MOST));
    for (const m of [this.wings, this.bodies]) { m.frustumCulled = false; g.add(m); } this.M = new THREE.Matrix4(); this.N = new THREE.Matrix4(); this.hue = new THREE.Color();
  }
  /** `list`: each { at, turn, flap (0 flat to about 1.3), size, own }. */
  pose(list) {
    const { M, N, wings, bodies } = this; this.group.visible = list.length > 0; list.slice(0, MOST).forEach((b, i) => { M.makeRotationFromEuler(new THREE.Euler(-0.55, b.turn, 0.14 * Math.sin(b.turn * 3), 'YXZ')).scale(V(b.size, b.size, b.size)).setPosition(...b.at); bodies.setMatrixAt(i, M); [1, -1].forEach((s, q) => { N.makeRotationY(-s * b.flap).multiply(new THREE.Matrix4().makeScale(s, 1, 1)).premultiply(M); wings.setMatrixAt(i * 2 + q, N); wings.setColorAt(i * 2 + q, this.hue.set(HUES[b.own % HUES.length])); }); }); wings.count = Math.min(MOST, list.length) * 2; bodies.count = Math.min(MOST, list.length); wings.instanceMatrix.needsUpdate = bodies.instanceMatrix.needsUpdate = true; if (wings.instanceColor) wings.instanceColor.needsUpdate = true;
  }
  remove() { for (const m of [this.wings, this.bodies]) { m.geometry.dispose(); m.material.dispose(); m.dispose(); } this.map.dispose(); this.group.removeFromParent(); }
}
