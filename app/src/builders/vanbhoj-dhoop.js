/**
 * The light of the day in "Describing words" (vanbhoj.js): one warm afternoon that turns to gold. Always a low or
 * half-high sun from the child's left and a little behind, so that faces are bright, and every thing has a bright and a shaded side and a long soft shadow. The stage's own sun and sky light are turned with the
 * hour and put back when the lesson is left. Registers nothing.
 */
import { mix, smooth } from './vanbhoj-stuff.js';

/** `side`: where the sun stands, in degrees from straight ahead (180 behind the child, + to the right); `up`: how high it shines from; `high`: how high the sky takes it to be (radians); `sun`, `fill`: how strong; `hue` the sun's colour, `sky`, `ground` the soft light from above and below; `air` the haze near, `blue` far; `cover` clouds, `glow` gold at the foot of the sky, `edge` light from behind on hair and shoulders. */
export const HOURS = {
  hello: { side: -110, up: 25, high: 0.2, sun: 3.7, fill: 0.9, hue: '#ffd092', sky: '#c0ccee', ground: '#b8a468', air: '#f6e0b8', blue: '#aebad8', cover: 0.42, glow: 0.58, thick: 0.6, edge: 1.5 },
  gate: { side: -108, up: 26, high: 0.22, sun: 3.7, fill: 0.9, hue: '#ffd49c', sky: '#c0ccf0', ground: '#b8a468', air: '#f2dfbe', blue: '#a8b8da', cover: 0.4, glow: 0.46, thick: 0.5, edge: 1.5 },
  small: { side: -110, up: 25, high: 0.2, sun: 3.65, fill: 0.9, hue: '#ffcf90', sky: '#c0caec', ground: '#b8a468', air: '#f4ddb6', blue: '#aeb8d6', cover: 0.4, glow: 0.53, thick: 0.6, edge: 1.5 },
  tall: { side: -106, up: 26, high: 0.22, sun: 3.7, fill: 0.9, hue: '#ffd6a0', sky: '#c0cef2', ground: '#b8a468', air: '#f0e0c4', blue: '#a4b8de', cover: 0.36, glow: 0.40, thick: 0.45, edge: 1.4 },
  seb: { side: -112, up: 25, high: 0.19, sun: 3.7, fill: 0.9, hue: '#ffcd8c', sky: '#c0caec', ground: '#b8a468', air: '#f5dcb2', blue: '#b0b8d4', cover: 0.4, glow: 0.58, thick: 0.6, edge: 1.6 },
  late: { side: -108, up: 23, high: 0.16, sun: 3.7, fill: 0.88, hue: '#ffc680', sky: '#bcc4e8', ground: '#b8a064', air: '#f8d8a8', blue: '#b2b4d0', cover: 0.4, glow: 0.73, thick: 0.65, edge: 1.7 },
  gold: { side: -104, up: 20, high: 0.12, sun: 3.8, fill: 0.86, hue: '#ffbb70', sky: '#b8bce4', ground: '#b89c5c', air: '#ffd49c', blue: '#b4aece', cover: 0.36, glow: 1.03, thick: 0.65, edge: 2.0 },
};
const HUES = ['hue', 'sky', 'ground', 'air', 'blue'], SUMS = ['sun', 'fill', 'cover', 'glow', 'thick', 'edge'], MIDDLE = new THREE.Vector3(0, 1.2, -4.6), RAD = Math.PI / 180;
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
