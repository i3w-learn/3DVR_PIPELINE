/**
 * The light on everything near, for "Sunny day and rainy day" (barkha.js). The stage's own sun is the sun; the shadow of the cloud
 * takes it away in every material (barkha-stuff.js), so here it only turns and warms. The light of the sky, a soft light from our
 * side for the faces and a bright edge from where the sky is open go with the weather. All goes back when the lesson is left.
 * Registers nothing.
 */
import { SIZE, mix, smooth } from './barkha-stuff.js';

const MIDDLE = new THREE.Vector3(-0.7, 0.4, -3.2);
export class Light {
  constructor(root) { this.front = new THREE.DirectionalLight('#ffffff', 0.5); this.front.position.set(1.2, 2.6, 4.5); this.front.target.position.set(0, 0.8, -3); this.rim = new THREE.DirectionalLight('#ffffff', 0); this.rim.target.position.copy(MIDDLE); root.add(this.front, this.front.target, this.rim, this.rim.target); }
  show(M, scene, swell = 0) {
    const sun = document.querySelector('#sun')?.getObject3D('light'), fill = document.querySelector('#sun-sky')?.getObject3D('light'); if (!sun || !fill) return; const el = sun.el?.object3D ?? sun.parent;
    this.was ??= { sun, fill, scene, el, p: el.position.clone(), s: sun.intensity, c: sun.color.clone(), f: fill.intensity, a: fill.color.clone(), g: fill.groundColor.clone(), e: scene.environmentIntensity, n: sun.shadow.normalBias, t: sun.target.position.clone(), r: sun.shadow.radius, k: ['left', 'right', 'top', 'bottom'].map((q) => sun.shadow.camera[q]) };
    if (!this.wide) { /* the house and its shadow are wider than the stage's own square */ this.wide = true; const c = sun.shadow.camera; ['left', 'right', 'top', 'bottom'].forEach((q) => { c[q] = Math.sign(c[q]) * Math.max(6.6, Math.abs(c[q])); }); c.updateProjectionMatrix(); } this.dir ??= new THREE.Vector3(); this.dir.set(...M.lightTo).normalize(); el.position.copy(MIDDLE).addScaledVector(this.dir, 9); el.updateMatrixWorld(); if (!sun.target.parent) scene.add(sun.target); sun.target.position.copy(MIDDLE); sun.target.updateMatrixWorld(); const g = M.gold, dim = 1 - M.seen, after = smooth((M.at - 3.7) / 1.1);
    sun.color.setRGB(1, mix(0.95, 0.80, g), mix(0.86, 0.55, g)); sun.intensity = M.sun * 0.86 * (1 + 0.08 * swell); sun.shadow.normalBias = 0.02;
    fill.color.setRGB(mix(0.66, 0.74, dim), mix(0.80, 0.83, dim), mix(1.0, 0.95, dim)); fill.groundColor.setRGB(mix(0.50, 0.26, dim), mix(0.42, 0.25, dim), mix(0.30, 0.23, dim)); fill.intensity = mix(0.98, 1.50, dim) * M.sky * (1 + 0.04 * swell); scene.environmentIntensity = mix(0.30, 0.22, dim) * M.sky;
    this.front.intensity = M.face * mix(0.95, 1.05, dim); this.front.color.setRGB(mix(1, 0.92, dim), mix(0.93, 0.96, dim) - 0.12 * swell, mix(0.84, 1, dim) - 0.34 * swell); this.front.intensity *= 1 + 0.35 * swell; const [x, y, z] = M.sunTo; this.rim.position.set(MIDDLE.x + x * 8, 0.4 + 8 * Math.max(0.25, y), MIDDLE.z + z * 8); this.rim.color.setRGB(1, mix(0.92, 0.8, after), mix(0.74, 0.55, after)); this.rim.intensity = z < 0 ? 0.95 * M.seen * (1 + 0.5 * swell) : 0;
  }
  remove() { const w = this.was; if (w) { w.sun.color.copy(w.c); w.sun.shadow.normalBias = w.n; w.sun.intensity = w.s; w.el.position.copy(w.p); w.sun.target.position.copy(w.t); w.fill.color.copy(w.a); w.fill.groundColor.copy(w.g); w.fill.intensity = w.f; w.scene.environmentIntensity = w.e; ['left', 'right', 'top', 'bottom'].forEach((q, i) => { w.sun.shadow.camera[q] = w.k[i]; }); w.sun.shadow.camera.updateProjectionMatrix(); } this.front.dispose(); this.rim.dispose(); }
}
void SIZE;
