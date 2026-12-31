/**
 * The brass sun-and-moon dial on the veranda of "Day and night" (jheel.js). Behind engraved hills of brass lies a small sky of
 * blue enamel. Only its sun and its moon move: the sun comes up on the left when the real one does, stands on top at noon and
 * goes down on the right, and then the moon comes up. A touch lets the light of the hour swell.
 *
 * It is small and stands lower than the faces. Registers nothing.
 */
import { finished } from './finish-kit.js';
import { FLOOR } from './jheel-place.js';
import { EYE, TAU, clamp01, mix, numbers, quiet, smooth, some, swing } from './jheel-stuff.js';

const R = 0.172, HIGH = 0.58;
export const DIAL = [1.88, FLOOR + HIGH, -3.6];
const FACE = Math.atan2(EYE[0] - DIAL[0], EYE[2] - DIAL[2]) * 0.8, DAY = new THREE.Color('#5fa9e6'), NIGHT = new THREE.Color('#1a2a66');
/** Enamel: a little lighter towards the hills, with small stars that are only seen when it is dark. */
const enamel = () => { const stars = Array.from({ length: 16 }, (_, i) => { const a = 0.3 + some(i, 61) * (Math.PI - 0.6), r = 0.3 + 0.62 * some(i, 62); return [Math.cos(a) * r, Math.sin(a) * r, 0.022 + 0.02 * some(i, 63)]; }); return numbers(128, 128, (u, v) => { const x = u * 2 - 1, y = v * 2 - 1; let s = 0; for (const [a, b, r] of stars) s = Math.max(s, clamp01((r - Math.hypot(x - a, y - b)) / 0.012 + 0.5)); const k = mix(1, 0.72, smooth((y + 0.1) / 1.1)); return [k, k, k, s]; }, { srgb: true }); };

export class Dial {
  constructor(set) {
    const all = this.group = new THREE.Group(), M = (x = 0, y = 0, z = 0) => new THREE.Matrix4().makeTranslation(x, y, z), brass = '#c08f3c', parts = []; all.position.set(...DIAL); all.rotation.y = FACE; set.add(all); this.map = enamel(); this.night = { value: 0 };
    this.disc = quiet(new THREE.Mesh(new THREE.CircleGeometry(R, 32), new THREE.MeshStandardMaterial({ map: this.map, roughness: 0.55, metalness: 0 })), true); this.disc.material.fog = false; this.disc.material.onBeforeCompile = (s) => { s.uniforms.night = this.night; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float night;').replace('#include <map_fragment>', 'vec4 own_ = texture2D(map, vMapUv); diffuseColor.rgb = mix(diffuseColor.rgb * own_.rgb, vec3(1.0, 0.93, 0.7), own_.a * night);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * 0.12;'); }; all.add(this.disc);
    // The two that move, on one wheel: a sun with twelve rays, and across from it a moon.
    const sun = new THREE.Shape(); for (let i = 0; i <= 24; i += 1) { const a = (i / 24) * TAU, r = i % 2 ? 0.027 : 0.041; sun[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const moon = new THREE.Shape(); moon.absarc(0, 0, 0.031, -2.2, 2.2, false); moon.absarc(-0.022, 0, 0.0262, 1.3, -1.3, true); const far = R * 0.62, wheel = [[sun, far, '#ffb51f'], [moon, -far, '#fff4cf']].map(([s, y, hue]) => { const g = new THREE.ShapeGeometry(s, 10), n = g.getAttribute('position').count, c = new THREE.Color(hue); g.translate(0, y, 0); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3)); return g; }), one = new THREE.BufferGeometry(), at = [], hue = [], index = []; for (const g of wheel) { const o = at.length / 3; at.push(...g.getAttribute('position').array); hue.push(...g.getAttribute('color').array); index.push(...[...g.index.array].map((q) => q + o)); g.dispose(); } one.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); one.setAttribute('color', new THREE.Float32BufferAttribute(hue, 3)); one.setIndex(index); this.wheel = quiet(new THREE.Mesh(one, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }))); this.wheel.position.z = 0.006; all.add(this.wheel);
    // The hills, cut out of brass sheet and engraved with three lines; the rim; the turned foot.
    const hill = (x) => -0.006 + 0.022 * Math.sin(x * 19 + 0.6) + 0.012 * Math.sin(x * 37 + 2), shape = new THREE.Shape(), r = R * 1.01, a0 = Math.asin(hill(-r) / r), edge = r * Math.cos(a0); shape.moveTo(-edge, hill(-r)); for (let i = 1; i <= 18; i += 1) shape.lineTo(mix(-edge, edge, i / 18), hill(mix(-r, r, i / 18))); for (let i = 1; i < 14; i += 1) { const a = -a0 - (i / 14) * (Math.PI - 2 * a0); shape.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    parts.push({ geometry: new THREE.ShapeGeometry(shape), matrix: M(0, 0, 0.013), color: '#a87c37', kind: 'satin', shade: [0.86, 1.05] }); for (const [k, down] of [[0, 0.02], [1, 0.05], [2, 0.08]]) { const half = Math.sqrt(r * r - (down + 0.03) ** 2) * 0.9, g = new THREE.PlaneGeometry(1, 1, 16, 1), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const x = p.getX(i) * 2 * half; p.setXYZ(i, x, hill(x) * (1 - k * 0.25) - down + p.getY(i) * 0.0035, 0); } parts.push({ geometry: g, matrix: M(0, 0, 0.0145), color: '#5f431c', kind: 'plain' }); }
    parts.push({ geometry: new THREE.TorusGeometry(R + 0.008, 0.016, 6, 30), color: brass, kind: 'brass' }, { geometry: new THREE.CylinderGeometry(R + 0.012, R + 0.012, 0.016, 24, 1, false).rotateX(Math.PI / 2), matrix: M(0, 0, -0.012), color: '#7c5722', kind: 'satin' }); for (let i = 0; i < 4; i += 1) { const a = (i / 4) * TAU; parts.push({ geometry: new THREE.SphereGeometry(0.014, 6, 4), matrix: M(Math.cos(a) * (R + 0.026), Math.sin(a) * (R + 0.026), 0.004), color: '#d9a850', kind: 'brass' }); }
    const foot = [[0.0, 0], [0.1, 0], [0.104, 0.014], [0.04, 0.045], [0.026, 0.1], [0.038, 0.15], [0.022, 0.21], [0.03, 0.33], [0.02, HIGH - R - 0.012]].map(([x, y]) => new THREE.Vector2(x, y)); parts.push({ geometry: new THREE.LatheGeometry(foot, 12), matrix: M(0, -HIGH, 0), color: '#6b3d22', kind: 'wood', shade: [0.8, 1.05] });
    this.body = finished(parts, { casts: false }); all.add(this.body);
  }
  /** `hour`: 0 the sun rises, 1 it sets, 2 it rises again. A touch makes the whole dial tremble like a small gong. */
  show(hour, clock, touch) { let nudge = 0, shine = 0.5 * touch.warm('dial'); touch.of('dial', (n, t) => { nudge += swing(t, n ? 2.2 : 3.2, 1.6) * (n ? 0.16 : 0.07); shine += Math.min(1, t / 0.2) * Math.exp(-t * 1.1); }); this.wheel.rotation.z = Math.PI / 2 - hour * Math.PI; this.group.rotation.z = nudge * 0.5; const h = ((hour % 2) + 2) % 2, dark = smooth((h - 0.98) / 0.14) * (1 - smooth((h - 1.86) / 0.14)); this.night.value = dark; this.disc.material.color.copy(DAY).lerp(NIGHT, dark).multiplyScalar(1 + 0.35 * shine); this.wheel.material.color.setScalar(mix(0.92, 0.8, dark) * (1 + 0.5 * shine)); this.wheel.scale.setScalar(1); void clock; }
  remove() { this.map.dispose(); for (const m of [this.disc, this.wheel]) { m.geometry.dispose(); m.material.dispose(); } this.body.geometry.dispose(); this.group.removeFromParent(); }
}
