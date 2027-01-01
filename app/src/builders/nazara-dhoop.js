/**
 * The light of "Land and water forms" (nazara.js): one low sun from behind the child's left shoulder, the same as in the picture of the land; it is turned with the view, goes from morning to gold, and is put back when the lesson is left.
 * Registers nothing.
 */
import { mix } from './nazara-stuff.js';

const SIDE = -120, UP = 27, RAD = Math.PI / 180, MIDDLE = new THREE.Vector3(0, 0.9, -2.2), HUE = [new THREE.Color('#ffe9c8'), new THREE.Color('#ffc27a')], SKY = [new THREE.Color('#bcd2f6'), new THREE.Color('#c4bce4')], GROUND = [new THREE.Color('#b08a66'), new THREE.Color('#b88a58')];
export class Dhoop {
  constructor(root) { this.to = new THREE.Vector3(); this.front = new THREE.DirectionalLight('#fff0dc', 0.8); this.front.position.set(-0.6, 1.9, 3); this.front.target.position.set(0.8, 0.9, -2.3); this.rim = new THREE.DirectionalLight('#ffe2ae', 0.9); this.rim.position.set(3.5, 3, -7); this.rim.target.position.set(0.8, 1, -2.3); root.add(this.front, this.front.target, this.rim, this.rim.target); }
  /** `yaw`: how far the view is turned (radians); `gold`: 0 day, 1 evening; `face`: how much light from the child's side. */
  show(scene, yaw, gold, face) {
    const sun = document.querySelector('#sun')?.getObject3D('light'), fill = document.querySelector('#sun-sky')?.getObject3D('light'); if (!sun || !fill) return; const el = sun.el?.object3D ?? sun.parent; this.was ??= { sun, fill, scene, el, p: el.position.clone(), s: sun.intensity, c: sun.color.clone(), f: fill.intensity, a: fill.color.clone(), g: fill.groundColor.clone(), t: sun.target.position.clone(), n: sun.shadow.normalBias, r: sun.shadow.radius };
    const a = SIDE * RAD - yaw, u = mix(UP, 22, gold) * RAD; this.to.set(Math.sin(a) * Math.cos(u), Math.sin(u), -Math.cos(a) * Math.cos(u)); el.position.copy(MIDDLE).addScaledVector(this.to, 14); el.updateMatrixWorld(); if (!sun.target.parent) scene.add(sun.target); sun.target.position.copy(MIDDLE); sun.target.updateMatrixWorld(); sun.color.copy(HUE[0]).lerp(HUE[1], gold); sun.intensity = 3.0; sun.shadow.normalBias = 0.022; sun.shadow.radius = 3; fill.intensity = 0.85; fill.color.copy(SKY[0]).lerp(SKY[1], gold); fill.groundColor.copy(GROUND[0]).lerp(GROUND[1], gold); this.front.intensity = face; this.rim.color.copy(sun.color);
  }
  remove() { const w = this.was; if (w) { w.sun.color.copy(w.c); w.sun.intensity = w.s; w.sun.shadow.normalBias = w.n; w.sun.shadow.radius = w.r; w.el.position.copy(w.p); w.sun.target.position.copy(w.t); w.fill.color.copy(w.a); w.fill.groundColor.copy(w.g); w.fill.intensity = w.f; } for (const l of [this.front, this.rim]) { l.dispose(); l.target.removeFromParent(); l.removeFromParent(); } }
}
