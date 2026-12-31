/**
 * The light of "Top, middle, bottom; before, after, between" (baramda.js): the low golden sun after rain, from the lake at our left and a little behind us, so
 * that faces are in it and long soft shadows fall to the right; the cool light of the sky; and a soft light from our side for the faces. The stage's own sun
 * is the sun; here it only goes along with the place, and all goes back when the lesson is left. Registers nothing.
 */
import { mirrored } from './baramda-paani.js';

const DIR = new THREE.Vector3(-0.66, 0.54, 0.62).normalize();
export class Light {
  constructor(root) { this.front = new THREE.DirectionalLight('#fff0dc', 0.34); this.front.position.set(0.6, 1.9, 3); this.front.target.position.set(0, 0.6, -2); root.add(this.front, this.front.target); mirrored(this.front); }
  /** `mid`: the middle of what is looked at, in the room; `wide`: half of how much has shadows. */
  show(mid, wide) {
    const sun = document.querySelector('#sun')?.getObject3D('light'), fill = document.querySelector('#sun-sky')?.getObject3D('light'); if (!sun || !fill) return; const el = sun.el?.object3D ?? sun.parent, c = sun.shadow.camera, Q = ['left', 'right', 'top', 'bottom'];
    this.was ??= { sun, fill, el, p: el.position.clone(), s: sun.intensity, c: sun.color.clone(), f: fill.intensity, a: fill.color.clone(), g: fill.groundColor.clone(), n: sun.shadow.normalBias, r: sun.shadow.radius, t: sun.target.position.clone(), l: [sun.layers.mask, fill.layers.mask], k: Q.map((q) => c[q]) }; mirrored(sun); mirrored(fill);
    if (this.wide !== wide) { this.wide = wide; Q.forEach((q) => { c[q] = q === 'left' || q === 'bottom' ? -wide : wide; }); c.updateProjectionMatrix(); } el.position.copy(mid).addScaledVector(DIR, 9); el.updateMatrixWorld(); if (!sun.target.parent) document.querySelector('a-scene').object3D.add(sun.target); sun.target.position.copy(mid); sun.target.updateMatrixWorld();
    sun.color.set('#ffd6a2'); sun.intensity = 2.15; sun.shadow.normalBias = 0.014; fill.color.set('#c3d8ea'); fill.groundColor.set('#7d5f45'); fill.intensity = 0.74;
  }
  remove() { const w = this.was; if (w) { w.sun.color.copy(w.c); w.sun.intensity = w.s; w.sun.shadow.normalBias = w.n; w.el.position.copy(w.p); w.sun.target.position.copy(w.t); w.fill.color.copy(w.a); w.fill.groundColor.copy(w.g); w.fill.intensity = w.f; [w.sun.layers.mask, w.fill.layers.mask] = w.l; ['left', 'right', 'top', 'bottom'].forEach((q, i) => { w.sun.shadow.camera[q] = w.k[i]; }); w.sun.shadow.camera.updateProjectionMatrix(); } this.front.dispose(); }
}
