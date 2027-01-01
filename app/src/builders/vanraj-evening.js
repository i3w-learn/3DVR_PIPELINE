/**
 * What changes in the clearing of "The Lion and the Mouse" (vanraj.js) in the second half: the light, which goes from the hot afternoon (0) to a low gold (1) and to a
 * warm evening that glows (2); white egrets that rise from the far wood when he roars; fireflies; the wind of the roar.
 */
import { TAU, U, clamp01, mix, quiet, shape, smooth, some, track, underLeaves } from './vanraj-stuff.js';

const hue = (h) => new THREE.Color(h), SUN_ = ['#ffd291', '#ffc27c', '#ffb277'].map(hue), SKY_ = ['#d3cfc4', '#d6c6b6', '#c3b2dc'].map(hue), EARTH_ = ['#b07a42', '#b27038', '#b0693f'].map(hue), C = new THREE.Color();
const three = (list, d) => (d <= 1 ? C.copy(list[0]).lerp(list[1], clamp01(d)) : C.copy(list[1]).lerp(list[2], clamp01(d - 1))), num = (a, d) => track(d, [[0, a[0]], [1, a[1]], [2, a[2]]]);
const MANY = 13, W = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();

export class Evening {
  constructor(on) {
    // An egret: a slim body and two wings, that beat.
    const pos = [0, 0.02, 0.5, 0.05, 0, 0, -0.05, 0, 0, 0, 0.015, -0.52, /* wings */ 0.03, 0.01, 0.16, 0.03, 0.01, -0.16, 0.42, 0.01, 0.14, 0.42, 0.01, -0.1, 0.86, 0.01, -0.1, -0.03, 0.01, 0.16, -0.03, 0.01, -0.16, -0.42, 0.01, 0.14, -0.42, 0.01, -0.1, -0.86, 0.01, -0.1], I = [0, 1, 2, 1, 3, 2, 4, 6, 5, 6, 7, 5, 6, 8, 7, 9, 10, 11, 11, 10, 12, 11, 12, 13], g = shape(pos, null, I), own = new Float32Array(MANY); for (let i = 0; i < MANY; i += 1) own[i] = some(i, 71); g.setAttribute('own', new THREE.InstancedBufferAttribute(own, 1));
    const m = underLeaves(new THREE.MeshBasicMaterial({ color: '#fffaf0', side: THREE.DoubleSide, fog: false }), { name: 'egret', head: 'attribute float own;', move: '{ float w = abs(position.x), a = sin(beat * (9.0 + 2.0 * own) + own * 6.28); transformed.y += w * (0.75 * a + 0.25) - max(0.0, w - 0.42) * 0.5 * a; }' }), plain = m.onBeforeCompile; m.onBeforeCompile = (s) => { plain(s); s.fragmentShader = s.fragmentShader.replace(/\n {2}\{ float d = dapple\(vRoom\)[^\n]*\n?/, '\n'); };
    this.birds = quiet(new THREE.InstancedMesh(g, m, MANY)); this.birds.visible = false; this.birds.frustumCulled = false; on.add(this.birds);
  }
  /** `day`: 0 to 2. */
  light(day) {
    this.sun ??= document.querySelector('#sun')?.getObject3D('light'); this.fill ??= document.querySelector('#sun-sky')?.getObject3D('light'); U.dusk.value = day; if (this.sun) { this.was ??= [this.sun.color.clone(), this.sun.intensity, this.fill?.color.clone(), this.fill?.groundColor?.clone(), this.fill?.intensity]; this.sun.color.copy(three(SUN_, day)); this.sun.intensity = num([3.35, 3.4, 2.5], day); } if (this.fill) { this.fill.color.copy(three(SKY_, day)); this.fill.groundColor?.copy(three(EARTH_, day)); this.fill.intensity = num([0.8, 0.86, 1.3], day); } if (this.sun) this.set = this.now();
  }
  now() { const { sun, fill } = this; return [sun.color.clone(), sun.intensity, fill?.color.clone(), fill?.groundColor?.clone(), fill?.intensity]; }
  /** `since`: seconds since they were startled. */
  rise(since) {
    this.birds.visible = since > 0 && since < 7.5; if (!this.birds.visible) return; for (let i = 0; i < MANY; i += 1) { const t = since - 0.09 * i, k = clamp01(t / 6.4), e = 1 - (1 - k) ** 1.5, side = 1.2 + 4.2 * some(i, 72), x = -7.6 + 1.9 * some(i, 73) + side * e * 1.7, y = 1.0 + (3.2 + 2.6 * some(i, 74)) * e + 0.15 * Math.sin(t * 2 + i), z = -12.5 + 1.5 * some(i, 75), big = 0.4 * smooth(t * 3) * (1 - smooth((k - 0.86) / 0.14)); W.compose(P.set(x, y, z), Q.setFromEuler(E.set(-0.45 * (1 - k), 1.15 + 0.3 * some(i, 76), 0.2 * Math.sin(t + i))), S.setScalar(Math.max(1e-4, big))); this.birds.setMatrixAt(i, W); } this.birds.instanceMatrix.needsUpdate = true;
  }
  /** Fireflies: small warm lights that come and go, over the grass and round the two. `k`: how many, 0 to 1. */
  flies(clock, k, dust) {
    if (k <= 0.01) return; for (let i = 0; i < 44; i += 1) { const a = some(i, 81), b = some(i, 82), c = some(i, 83), q = clock * (0.16 + 0.14 * c), x = mix(-2.6, 2.7, a) + 0.4 * Math.sin(q * 2.1 + i) + 0.2 * Math.sin(q * 5 + i * 2), z = mix(-1.4, -4.4, b) + 0.3 * Math.cos(q * 1.7 + i), y = 0.75 + 1.75 * c * c + 0.2 * Math.sin(q * 3.3 + i * 1.3), on = Math.max(0, Math.sin(clock * (1.1 + 0.7 * a) + i * 2.4)) ** 1.5 * smooth(k * 44 - i); if (on < 0.03) continue; dust.add(x, y, z, 0.2, 0.2, '#ffc850', 0.5 * on); dust.add(x, y, z + 0.01, 0.05, 0.05, '#fff6b8', on); }
  }
  dispose() { this.birds.dispose(); U.dusk.value = 0; U.gale.value = 0; /* the light goes back to what it was, but only where the next place has not already set its own */ if (this.was && this.set) { const { sun, fill, was, set } = this, now = this.now(), same = (i) => (now[i]?.isColor ? now[i].equals(set[i]) : now[i] === set[i]); if (same(0)) sun.color.copy(was[0]); if (same(1)) sun.intensity = was[1]; if (fill) { if (same(2)) fill.color.copy(was[2]); if (was[3] && same(3)) fill.groundColor.copy(was[3]); if (same(4)) fill.intensity = was[4]; } } }
}
export { TAU };
