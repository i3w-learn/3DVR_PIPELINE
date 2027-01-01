/**
 * The light of the day in "Things that fly" (tekri.js): from the gold of the first sun over the white heat of noon to the gold of the evening. Always a low or
 * half-high sun from the child's left and a little behind, so that faces are bright, and every thing has a bright and a shaded side and a long soft shadow. The stage's own sun and sky light are turned with the
 * hour and put back when the lesson is left. Registers nothing.
 */
import { mix, smooth } from './tekri-stuff.js';

/** `side`: where the sun stands, in degrees from straight ahead (180 behind the child, + to the right); `up`: how high it shines from; `high`: how high the sky takes it to be (radians); `sun`, `fill`: how strong; `hue` the sun's colour, `sky`, `ground` the soft light from above and below; `air` the haze near, `blue` far; `cover` clouds, `glow` gold at the foot of the sky, `edge` light from behind on hair and shoulders. */
export const HOURS = {
  morning: { side: -140, up: 33, high: 0.15, sun: 2.24, fill: 0.60, hue: '#ffbf78', sky: '#b4c4f2', ground: '#a89a5c', air: '#f6d9ae', blue: '#a3b4da', cover: 0.52, glow: 0.55, thick: 0.75, edge: 1.6 },
  early: { side: -128, up: 36, high: 0.26, sun: 2.19, fill: 0.60, hue: '#ffd29a', sky: '#b8cbf6', ground: '#a69c60', air: '#e9ddc6', blue: '#9db6e0', cover: 0.52, glow: 0.14, thick: 0.5, edge: 1.3 },
  fresh: { side: -122, up: 39, high: 0.36, sun: 2.14, fill: 0.60, hue: '#ffdeb0', sky: '#bcd0f8', ground: '#a49e66', air: '#dde4e2', blue: '#98b6e3', cover: 0.53, glow: 0, thick: 0.4, edge: 1.2 },
  noon: { side: -132, up: 52, high: 0.62, sun: 2.26, fill: 0.64, hue: '#fff2d8', sky: '#c4d8fa', ground: '#b8a874', air: '#e6e6da', blue: '#a4c0e4', cover: 0.47, glow: 0, thick: 0.7, edge: 1.0 },
  shade: { side: -132, up: 50, high: 0.62, sun: 2.35, fill: 0.71, hue: '#fff0d2', sky: '#c2d8f0', ground: '#97a262', air: '#dbe6dc', blue: '#9dbce0', cover: 0.47, glow: 0, thick: 0.5, edge: 1.0 },
  blue: { side: -126, up: 40, high: 0.7, sun: 2.14, fill: 0.60, hue: '#ffe6bc', sky: '#bcd2fa', ground: '#a69c64', air: '#d8e4ea', blue: '#92b4e6', cover: 0.52, glow: 0, thick: 0.35, edge: 1.2 },
  after: { side: -128, up: 34, high: 0.36, sun: 2.14, fill: 0.60, hue: '#ffd8a2', sky: '#bacdf6', ground: '#a89a5e', air: '#e4dfcc', blue: '#9cb6de', cover: 0.50, glow: 0.08, thick: 0.34, edge: 1.4 },
  late: { side: -130, up: 27, high: 0.2, sun: 2.19, fill: 0.60, hue: '#ffc582', sky: '#b4c2f0', ground: '#ac9858', air: '#f1d9b4', blue: '#a4b2da', cover: 0.52, glow: 0.35, thick: 0.6, edge: 1.6 },
  plant: { side: -132, up: 25, high: 0.16, sun: 2.22, fill: 0.60, hue: '#ffbe78', sky: '#b8caf6', ground: '#a89c60', air: '#e8dcc2', blue: '#9eb6df', cover: 0.50, glow: 0.5, thick: 0.55, edge: 1.8 },
  gold: { side: -116, up: 20, high: 0.08, sun: 2.59, fill: 0.58, hue: '#ffb060', sky: '#b0b6e8', ground: '#b09454', air: '#ffd29a', blue: '#ada8d0', cover: 0.43, glow: 1.0, thick: 0.6, edge: 2.4 },
};
const HUES = ['hue', 'sky', 'ground', 'air', 'blue'], SUMS = ['sun', 'fill', 'cover', 'glow', 'thick', 'edge'], FIRE = new THREE.Color('#ff8a3a'), MIDDLE = new THREE.Vector3(-0.4, 1.0, -4.2), RAD = Math.PI / 180;
for (const h of Object.values(HOURS)) for (const k of HUES) h[k] = new THREE.Color(h[k]);
export class Dhoop {
  constructor(root) { this.now = { from: new THREE.Vector3(), to: new THREE.Vector3(), ...Object.fromEntries(HUES.map((k) => [k, new THREE.Color()])) }; /* a little light from the child's side, for faces under leaves; a warm edge from behind */ this.front = new THREE.DirectionalLight('#fff0dc', 0.55); this.front.position.set(0.6, 1.9, 3); this.front.target.position.set(0, 0.9, -2.5); this.rim = new THREE.DirectionalLight('#ffe2ae', 0.7); this.rim.target.position.set(0, 1, -2.5); root.add(this.front, this.front.target, this.rim, this.rim.target); }
  /** Goes from hour `a` to hour `b` by `k`. `from`: whence the light comes; `to`: where the sky has its sun. */
  mixed(a, b = a, k = 0) { const A = HOURS[a], B = HOURS[b], n = this.now, side = mix(A.side, B.side, k) * RAD, up = mix(A.up, B.up, k) * RAD, high = mix(A.high, B.high, k); for (const q of HUES) n[q].copy(A[q]).lerp(B[q], k); for (const q of SUMS) n[q] = mix(A[q], B[q], k); n.from.set(Math.sin(side) * Math.cos(up), Math.sin(up), -Math.cos(side) * Math.cos(up)); n.to.set(Math.sin(side) * Math.cos(high), Math.sin(high), -Math.cos(side) * Math.cos(high)); return n; }
  show(n, scene, { face = 0.4, fire = 0 } = {}) {
    const sun = document.querySelector('#sun')?.getObject3D('light'), fill = document.querySelector('#sun-sky')?.getObject3D('light'); if (!sun || !fill) return; const el = sun.el?.object3D ?? sun.parent; this.was ??= { sun, fill, scene, el, p: el.position.clone(), s: sun.intensity, c: sun.color.clone(), f: fill.intensity, a: fill.color.clone(), g: fill.groundColor.clone(), t: sun.target.position.clone(), fog: scene.fog?.color?.clone(), n: sun.shadow.normalBias, r: sun.shadow.radius };
    el.position.copy(MIDDLE).addScaledVector(n.from, 16); el.updateMatrixWorld(); if (!sun.target.parent) scene.add(sun.target); sun.target.position.copy(MIDDLE); sun.target.updateMatrixWorld(); sun.color.copy(n.hue); sun.intensity = n.sun; sun.shadow.normalBias = 0.022; sun.shadow.radius = 3.2; fill.intensity = n.fill; fill.color.copy(n.sky); fill.groundColor.copy(n.ground); scene.fog?.color?.copy(n.air).lerp(n.blue, 0.55); this.front.intensity = face; this.front.color.copy(n.hue).lerp(new THREE.Color('#ffffff'), 0.5); /* the fire of the rocket shines on their faces */ this.front.position.set(mix(0.6, 1.6, fire), mix(1.9, 1.5, fire), mix(3, 0.6, fire)); if (fire > 0) { this.front.intensity += 1.25 * fire; this.front.color.lerp(FIRE, 0.8 * fire); sun.intensity *= 1 - 0.35 * fire; } this.rim.position.set(-n.from.x * 5, 3.0, -9); this.rim.color.copy(n.hue); this.rim.intensity = n.edge; void smooth;
  }
  remove() { const w = this.was; if (w) { w.sun.color.copy(w.c); w.sun.intensity = w.s; w.sun.shadow.normalBias = w.n; w.sun.shadow.radius = w.r; w.el.position.copy(w.p); w.sun.target.position.copy(w.t); w.fill.color.copy(w.a); w.fill.groundColor.copy(w.g); w.fill.intensity = w.f; if (w.fog) w.scene.fog.color.copy(w.fog); } for (const l of [this.front, this.rim]) { l.dispose(); l.target.removeFromParent(); l.removeFromParent(); } }
}
