/**
 * The lane round the shop of "Our money" (dukaan.js), softly out of focus: a round wall of 14 m with the painted lane, sky above it, sunny dust below; and
 * who goes by out there, slowly, on small sheets that always look at the shop. (gali: lane.) The pictures: tools/build/dukaan-pictures.js.
 */
import { U, clamp01, picture, quiet, smooth } from './dukaan-stuff.js';

const R = 14, LOW = -1.6, TALL = (448 / 3072) * Math.PI * 2 * R;
/** The way of the lane from the shop: where it runs together, seen from the middle. */
const AWAY = (-30 * Math.PI) / 180;
export class Gali {
  constructor(on) {
    this.group = new THREE.Group(); on.add(this.group); this.map = picture('dukaan_gali.webp'); this.map.wrapS = THREE.RepeatWrapping; this.folk = picture('dukaan_rahgir.webp'); this.light = { value: 1 };
    /* the camera that takes the picture for the metal sees the day as bright as it is: brighter than white */ const plain = (more) => { const m = new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, ...more }); m.onBeforeCompile = (s) => { s.uniforms.probe = U.probe; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float probe;').replace('#include <opaque_fragment>', 'outgoingLight *= 1.0 + 1.3 * probe;\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'dukaan-gali'; return m; };
    /* the cylinder is seen from inside; its u runs so that the middle of the picture lies straight ahead */
    const g = new THREE.CylinderGeometry(R, R, TALL, 72, 1, true, 0, Math.PI * 2), uv = g.getAttribute('uv'), at = g.getAttribute('position'); for (let i = 0; i < uv.count; i += 1) uv.setX(i, 0.5 - uv.getX(i) + 0.5); void at; this.wall = quiet(new THREE.Mesh(g, plain({ map: this.map, side: THREE.BackSide }))); this.wall.position.y = LOW + TALL / 2; this.wall.rotation.y = 0;
    this.sky = quiet(new THREE.Mesh(new THREE.SphereGeometry(R * 1.4, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), plain({ color: '#a9d2e4', side: THREE.BackSide }))); this.sky.position.y = LOW + TALL - 6; this.ground = quiet(new THREE.Mesh(new THREE.CircleGeometry(R, 40).rotateX(-Math.PI / 2), plain({ color: '#c59d72' }))); this.ground.position.y = -0.24;
    this.walkers = [0, 1, 2, 3].map((n) => { const p = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), t = p.getAttribute('uv'); for (let i = 0; i < t.count; i += 1) t.setX(i, (n + t.getX(i)) / 4); const m = quiet(new THREE.Mesh(p, plain({ map: this.folk, transparent: true, depthWrite: false, side: THREE.DoubleSide }))); m.renderOrder = -2; this.group.add(m); return m; });
    this.wall.renderOrder = -3; this.sky.renderOrder = -4; this.group.add(this.wall, this.sky, this.ground);
  }
  /** `clock` runs on; each goes its way, comes back after a while. */
  show(clock, open) {
    const day = 0.5 + 0.5 * smooth(open); for (const m of [this.wall, this.ground, this.sky, ...this.walkers]) { m.userData.hue ??= m.material.color.clone(); m.material.color.copy(m.userData.hue).multiplyScalar(day); }
    /* across the mouth of the lane, from left to right or back: [who, how far away, how fast, when, how large] */
    const S = [[0, 7.5, 0.55, 3, 1.75], [1, 8.6, -1.15, 11, 1.8], [2, 9.4, 0.8, 24, 1.4], [3, 6.8, -0.32, 34, 1.75]]; S.forEach(([n, far, fast, from, tall]) => { const m = this.walkers[n], long = 46, t = ((clock - from) % long + long) % long, x = (t * Math.abs(fast) - 5.5) * Math.sign(fast), k = clamp01((5.5 - Math.abs(x)) / 1.2), c = Math.cos(AWAY), s = Math.sin(AWAY); m.visible = Math.abs(x) < 5.5; if (!m.visible) return; const px = s * far + c * x, pz = -c * far + s * x; m.position.set(px, -0.12 + 0.02 * Math.abs(Math.sin(clock * 4.2)), pz); m.rotation.y = -AWAY; m.scale.set(tall * (n === 3 && fast > 0 ? -1 : 1) * (n === 1 && fast < 0 ? -1 : 1), tall, 1); m.material.opacity = k; });
  }
  remove() { for (const m of [this.wall, this.sky, this.ground, ...this.walkers]) { m.geometry.dispose(); m.material.dispose(); } this.map.dispose(); this.folk.dispose(); }
}
