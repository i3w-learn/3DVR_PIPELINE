/**
 * The light in "Air around us" (purvai.js): one golden late afternoon by the sea, its sun low on the child's right and a little behind, so that faces are bright
 * and every blade throws a long soft shadow. From the first step to the last it sinks a little and the mist over the bay clears. The stage's own sun and sky
 * light are turned with it and put back when the lesson is left. Registers nothing.
 */
import { mix, smooth } from './purvai-stuff.js';

/** `side`: where the sun stands, in degrees from straight ahead (180 behind the child, + to the right); `up`: how high it shines from; `high`: how high the sky takes it to be (radians); `sun`, `fill`: how strong; `hue` the sun's colour, `sky`, `ground` the soft light from above and below; `air` the haze near, `blue` far; `cover` clouds, `glow` gold at the foot of the sky, `edge` light from behind on hair and shoulders. */
export const HOURS = {
  still: { side: 118, up: 25, high: 0.15, sun: 3.0, fill: 0.62, hue: '#ffc47e', sky: '#a9bff0', ground: '#8f9a58', air: '#f0dcb8', blue: '#a4b8da', cover: 0.44, glow: 0.10, thick: 0.80, edge: 1.5 },
  fresh: { side: 117, up: 24, high: 0.15, sun: 3.0, fill: 0.60, hue: '#ffc37c', sky: '#a9bff0', ground: '#8f9a58', air: '#eed9b6', blue: '#9db4dc', cover: 0.50, glow: 0.14, thick: 0.62, edge: 1.5 },
  clear: { side: 116, up: 23, high: 0.14, sun: 3.0, fill: 0.60, hue: '#ffbe74', sky: '#a9bdf0', ground: '#929a56', air: '#f0d7b0', blue: '#9ab0dc', cover: 0.50, glow: 0.24, thick: 0.42, edge: 1.6 },
  gold: { side: 114, up: 21, high: 0.12, sun: 3.0, fill: 0.60, hue: '#ffb464', sky: '#a6b6ec', ground: '#98965a', air: '#f4d0a0', blue: '#a6afd4', cover: 0.50, glow: 0.42, thick: 0.50, edge: 1.8 },
};
const HUES = ['hue', 'sky', 'ground', 'air', 'blue'], SUMS = ['sun', 'fill', 'cover', 'glow', 'thick', 'edge'], MIDDLE = new THREE.Vector3(-0.4, 1.0, -4.2), RAD = Math.PI / 180;
for (const h of Object.values(HOURS)) for (const k of HUES) h[k] = new THREE.Color(h[k]);
export class Dhoop {
  constructor(root) { this.now = { from: new THREE.Vector3(), to: new THREE.Vector3(), ...Object.fromEntries(HUES.map((k) => [k, new THREE.Color()])) }; /* a little light from the child's side, for faces under leaves; a warm edge from behind */ this.front = new THREE.DirectionalLight('#fff0dc', 0.55); this.front.position.set(0.6, 1.9, 3); this.front.target.position.set(0, 0.9, -2.5); this.rim = new THREE.DirectionalLight('#ffe2ae', 0.7); this.rim.target.position.set(0, 1, -2.5); root.add(this.front, this.front.target, this.rim, this.rim.target); }
  /** Goes from hour `a` to hour `b` by `k`. `from`: whence the light comes; `to`: where the sky has its sun. */
  mixed(a, b = a, k = 0) { const A = HOURS[a], B = HOURS[b], n = this.now, side = mix(A.side, B.side, k) * RAD, up = mix(A.up, B.up, k) * RAD, high = mix(A.high, B.high, k); for (const q of HUES) n[q].copy(A[q]).lerp(B[q], k); for (const q of SUMS) n[q] = mix(A[q], B[q], k); n.from.set(Math.sin(side) * Math.cos(up), Math.sin(up), -Math.cos(side) * Math.cos(up)); n.to.set(Math.sin(side) * Math.cos(high), Math.sin(high), -Math.cos(side) * Math.cos(high)); return n; }
  show(n, scene, { face = 0.4 } = {}) {
    const sun = document.querySelector('#sun')?.getObject3D('light'), fill = document.querySelector('#sun-sky')?.getObject3D('light'); if (!sun || !fill) return; const el = sun.el?.object3D ?? sun.parent; this.was ??= { sun, fill, scene, el, p: el.position.clone(), s: sun.intensity, c: sun.color.clone(), f: fill.intensity, a: fill.color.clone(), g: fill.groundColor.clone(), t: sun.target.position.clone(), fog: scene.fog?.color?.clone(), n: sun.shadow.normalBias, r: sun.shadow.radius };
    el.position.copy(MIDDLE).addScaledVector(n.from, 16); el.updateMatrixWorld(); if (!sun.target.parent) scene.add(sun.target); sun.target.position.copy(MIDDLE); sun.target.updateMatrixWorld(); sun.color.copy(n.hue); sun.intensity = n.sun; sun.shadow.normalBias = 0.022; sun.shadow.radius = 3.2; fill.intensity = n.fill; fill.color.copy(n.sky); fill.groundColor.copy(n.ground); scene.fog?.color?.copy(n.air).lerp(n.blue, 0.55); this.front.intensity = face; this.front.color.copy(n.hue).lerp(new THREE.Color('#ffffff'), 0.5); this.rim.position.set(-n.from.x * 5, 3.0, -9); this.rim.color.copy(n.hue); this.rim.intensity = n.edge; void smooth;
  }
  remove() { const w = this.was; if (w) { w.sun.color.copy(w.c); w.sun.intensity = w.s; w.sun.shadow.normalBias = w.n; w.sun.shadow.radius = w.r; w.el.position.copy(w.p); w.sun.target.position.copy(w.t); w.fill.color.copy(w.a); w.fill.groundColor.copy(w.g); w.fill.intensity = w.f; if (w.fog) w.scene.fog.color.copy(w.fog); } for (const l of [this.front, this.rim]) { l.dispose(); l.target.removeFromParent(); l.removeFromParent(); } }
}
