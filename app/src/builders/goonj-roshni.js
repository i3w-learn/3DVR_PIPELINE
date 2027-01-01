/**
 * The light of "Sounds around me" (goonj.js): a long blue evening, and in it one warm lamp that stands by the children (it throws the shadows and reaches only as far as its pool:
 * `U.poolA`, `U.poolB`, see goonj-imarat.js). The stage's own sun and sky light are turned into these two and put back when the lesson is left. (roshni: light.) Registers nothing.
 */
import { U, mix } from './goonj-stuff.js';

const WARM = new THREE.Color('#ffc88a'), SKYS = new THREE.Color('#7f9fe0'), LOW = new THREE.Color('#4c506c');
export class Roshni {
  constructor(root) { this.rim = new THREE.DirectionalLight('#8fb2ff', 0.9); root.add(this.rim, this.rim.target); }
  /** `l`: { from: [x, y, z] whence the lamp shines, seen by the child; at: what it shines on, before the child; sun, fill, rim: how strong; pool, pool2: [x, y, z, r] in the place }. */
  show(l, scene) {
    const sun = document.querySelector('#sun')?.getObject3D('light'), fill = document.querySelector('#sun-sky')?.getObject3D('light'); if (!sun || !fill) return; const el = sun.el?.object3D ?? sun.parent; this.was ??= { sun, fill, scene, el, p: el.position.clone(), s: sun.intensity, c: sun.color.clone(), f: fill.intensity, a: fill.color.clone(), g: fill.groundColor.clone(), t: sun.target.position.clone(), fog: scene.fog?.color?.clone(), n: sun.shadow.normalBias, r: sun.shadow.radius };
    const d = this.d ??= new THREE.Vector3(); d.set(...l.from).normalize(); el.position.set(...l.at).addScaledVector(d, 16); el.updateMatrixWorld(); if (!sun.target.parent) scene.add(sun.target); sun.target.position.set(...l.at); sun.target.updateMatrixWorld(); sun.color.copy(WARM); sun.intensity = l.sun; sun.shadow.normalBias = 0.022; sun.shadow.radius = 4; fill.intensity = l.fill; fill.color.copy(SKYS); fill.groundColor.copy(LOW); scene.fog?.color?.set('#3c4c74'); this.rim.position.set(l.at[0] + 3.2, 3.6, l.at[2] - 4.5); this.rim.target.position.set(...l.at); this.rim.intensity = l.rim; U.sunTo.value.set(0.55, 0.35, -0.75).normalize(); U.poolA.value.set(...l.pool); U.poolB.value.set(...(l.pool2 ?? [0, 0, 0, -1])); void mix;
  }
  remove() { const w = this.was; if (w) { w.sun.color.copy(w.c); w.sun.intensity = w.s; w.sun.shadow.normalBias = w.n; w.sun.shadow.radius = w.r; w.el.position.copy(w.p); w.sun.target.position.copy(w.t); w.fill.color.copy(w.a); w.fill.groundColor.copy(w.g); w.fill.intensity = w.f; if (w.fog) w.scene.fog.color.copy(w.fog); } this.rim.dispose(); this.rim.target.removeFromParent(); this.rim.removeFromParent(); }
}
