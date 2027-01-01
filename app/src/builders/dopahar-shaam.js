/**
 * The evening of the last step: the light of sun and sky turns to gold, a warm light from the
 * front keeps faces clear, and at the foot of the pot, where drops fell, a small green shoot
 * comes out of the ground. Registers nothing.
 */
import { SEAT, TAU, V, clamp01, mix, pipe, quiet, sheet, smooth } from './dopahar-stuff.js';

const NOON = { sun: new THREE.Color('#ffedcf'), sky: new THREE.Color('#bcd2f2'), ground: new THREE.Color('#c98f56'), front: new THREE.Color('#ffd9a8') }, EVE = { sun: new THREE.Color('#ffb765'), sky: new THREE.Color('#cdb6dc'), ground: new THREE.Color('#d98f55'), front: new THREE.Color('#ffc58a') };
export class Evening {
  constructor(set) {
    // The shoot: one stem, two round first leaves, and between them the next small pair.
    const g = new THREE.Group(), leaf = (long, wide) => sheet(9, 6, (u, v) => { const w = wide * Math.sin(Math.PI * Math.min(1, 0.06 + u * 0.94)) ** 0.75, s = v - 0.5; return [s * w, long * (0.52 * u - 0.36 * u * u) + 0.35 * Math.abs(s) * w, long * u]; }), stuff = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, side: THREE.DoubleSide, emissive: color, emissiveIntensity: 0.16 }); this.parts = [];
    const stem = quiet(new THREE.Mesh(pipe([[0, -0.02, 0, 0.0095], [0.012, 0.06, 0.004, 0.0085], [0.004, 0.13, 0.006, 0.007], [0, 0.19, 0, 0.005]], 8, true), stuff('#8fbf4a')), true, true); g.add(stem); for (const [y, turn, size, color] of [[0.125, 0.5, 1, '#6fb23c'], [0.12, 0.5 + Math.PI, 0.94, '#78b944'], [0.185, 1.7, 0.55, '#9ed05a'], [0.183, 1.7 + Math.PI, 0.5, '#a6d862']]) { const m = quiet(new THREE.Mesh(leaf(0.15, 0.1), stuff(color)), true, true); m.position.y = y; m.rotation.set(0, turn, 0); m.userData.size = size; m.frustumCulled = false; g.add(m); this.parts.push(m); }
    g.position.set(SEAT.pot[0] + 0.52, SEAT.pot[1] - 0.01, SEAT.pot[2] + 0.3); g.visible = false; this.shoot = g; set.add(g); void TAU; void V;
  }
  /** `gold` 0 to 1: how much it is evening; `grown` 0 to 1: how far the shoot is out. */
  show(gold, grown, clock, light) {
    const sun = document.querySelector('#sun')?.getObject3D('light'), sky = [...document.querySelectorAll('[light]')].map((e) => e.getObject3D('light')).find((l) => l?.isHemisphereLight);
    if (sun) { this.power ??= sun.intensity; sun.color.copy(NOON.sun).lerp(EVE.sun, gold); sun.intensity = this.power * mix(1, 0.86, gold); } if (sky) { this.air ??= sky.intensity; sky.color.copy(NOON.sky).lerp(EVE.sky, gold); sky.groundColor.copy(NOON.ground).lerp(EVE.ground, gold); sky.intensity = this.air * mix(1, 1.08, gold); } light.rim.color.copy(NOON.front).lerp(EVE.front, gold); light.rim.intensity = mix(1.25, 1.75, gold);
    this.shoot.visible = grown > 0.01; if (!this.shoot.visible) return; this.shoot.scale.set(mix(0.6, 1.25, grown), 1.25 * smooth(grown * 1.4), mix(0.6, 1.25, grown)); this.shoot.rotation.z = 0.04 * Math.sin(clock * 1.6); this.parts.forEach((m, i) => { const k = smooth(clamp01(grown * 1.7 - 0.35 - 0.2 * Math.floor(i / 2))); m.scale.setScalar(Math.max(0.001, k * m.userData.size)); m.rotation.x = mix(-1.2, 0.12, k); });
  }
}
