/**
 * The light on everything near, for "Day and night" (jheel.js). The stage's own sun is turned with the hour: first it is
 * the sun, then, after an hour in which it is out, the moon. The sky's light, a soft light from our side for the faces, and
 * the warm lamp of the veranda go with it. All goes back to what it was when the lesson is left. Registers nothing.
 */
import { BED } from './jheel-home.js';
import { LAMP } from './jheel-place.js';
import { mix, smooth } from './jheel-stuff.js';

/** What the shadows are thrown on: the middle of the act. */
const MIDDLE = new THREE.Vector3(0.5, 0.4, -3.5);
const GOLD = new THREE.Color('#ffb648'), FACE = new THREE.Vector3(BED.x - 0.95, 1.55, BED.head + 0.75);
export class Light {
  constructor(set) {
    this.front = new THREE.DirectionalLight('#ffffff', 0.5); this.front.position.set(-1.6, 2.6, 4.5); this.front.target.position.set(0.8, 0.8, -3); this.lamp = new THREE.PointLight('#ffbe7c', 0, 7.5, 1.4); this.lamp.position.set(LAMP[0] - 0.1, LAMP[1] - 0.1, LAMP[2] + 0.25); /* From behind, low, where the sun or the moon itself is seen: the bright edge on hair, wool and feathers. */ this.rim = new THREE.DirectionalLight('#ffb060', 0); this.rim.target.position.set(0.3, 0.6, -3.5); set.add(this.front, this.front.target, this.lamp, this.rim, this.rim.target);
  }
  show(H, sky, scene, lamp, swell = 0, ray = 0) {
    const sun = document.querySelector('#sun')?.getObject3D('light'), fill = document.querySelector('#sun-sky')?.getObject3D('light'); if (!sun || !fill) return; const el = sun.el?.object3D ?? sun.parent;
    const w = this.was ??= { sun, fill, scene, el, p: el.position.clone(), s: sun.intensity, c: sun.color.clone(), f: fill.intensity, a: fill.color.clone(), g: fill.groundColor.clone(), e: scene.environmentIntensity, n: sun.shadow.normalBias, t: sun.target.position.clone(), tp: sun.target.parent }; void w;
    const day = H.sun > 0.001, to = day ? H.lightTo : H.moonLight, high = Math.max(to[1], 0.2); this.dir ??= new THREE.Vector3(); this.dir.set(to[0], high, to[2]).normalize(); el.position.copy(MIDDLE).addScaledVector(this.dir, 9); el.updateMatrixWorld(); if (!sun.target.parent) scene.add(sun.target); sun.target.position.copy(MIDDLE); sun.target.updateMatrixWorld();
    if (day) { sun.color.setRGB(sky.sun[0], mix(sky.sun[1], 1, 0.12), mix(sky.sun[2], 1, 0.1)); sun.intensity = H.sun * mix(0.95, 0.76, smooth(H.el / 25)) * (1 + 0.25 * swell); } else { sun.color.setRGB(0.56, 0.74, 1); sun.intensity = 0.95 * H.moonUp * (1 + 0.25 * swell); }
    sun.shadow.normalBias = mix(0.055, 0.02, smooth((Math.asin(high) * 57.3 - 8) / 30)); const [r, g, b] = sky.airColor, k = smooth((-3 - H.el) / 8), level = mix(0.34, 1.5, smooth(H.gain / 0.36)); fill.color.setRGB(mix(r, 0.42, k * 0.7), mix(g, 0.58, k * 0.7), mix(b, 1, k * 0.7)); fill.groundColor.setRGB(mix(0.5, 0.2, k), mix(0.44, 0.25, k), mix(0.33, 0.38, k)); fill.intensity = level * (1 + 0.1 * swell); scene.environmentIntensity = mix(0.05, 0.34, smooth(H.gain / 0.36));
    this.edge(H, swell); this.front.intensity = H.face * 0.62; this.front.color.setRGB(mix(1, 0.92, k), mix(0.93, 0.86, k), mix(0.84, 0.86, k)); this.lamp.intensity = lamp * 3.4 * (1 - smooth(H.gain / 0.3) * 0.8); this.lamp.color.set('#ffbe7c'); this.lamp.position.set(LAMP[0] - 0.35, LAMP[1] - 0.1, LAMP[2] + 0.45); if (ray > 0) { /* the first ray of the morning, on her face */ this.lamp.color.lerp(GOLD, ray); this.lamp.position.lerp(FACE, ray); this.lamp.intensity = mix(this.lamp.intensity, 3.4, ray); }
  }
  /** The warm edge. */
  edge(H, swell) { const low = smooth((H.at.el + 1.5) / 4) * (1 - smooth((H.at.el - 9) / 14)), moon = H.sun > 0.001 ? 0 : H.moonUp, to = moon ? H.moonTo : H.sunTo, { rim } = this; rim.position.set(0.3 + to[0] * 8, 0.6 + 8 * Math.max(0.16, to[1]), -3.5 + to[2] * 8); if (moon) rim.color.setRGB(0.6, 0.76, 1); else rim.color.setRGB(1, mix(0.5, 0.8, smooth(H.el / 9)), mix(0.16, 0.5, smooth(H.el / 9))); rim.intensity = (3.2 * low + 0.9 * moon) * (1 + 0.3 * swell); }
  remove() { const w = this.was; if (w) { w.sun.color.copy(w.c); w.sun.shadow.normalBias = w.n; w.sun.intensity = w.s; w.el.position.copy(w.p); w.sun.target.position.copy(w.t); w.fill.color.copy(w.a); w.fill.groundColor.copy(w.g); w.fill.intensity = w.f; w.scene.environmentIntensity = w.e; } this.front.dispose(); this.lamp.dispose(); this.rim.dispose(); }
}
