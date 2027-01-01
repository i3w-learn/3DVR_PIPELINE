/**
 * The girl of six and her brother of three in "Patterns" (rangoli.js): head, eyes, hair and body put together and moved.
 * A child is told where it stands, where its feet and hands are and what it looks at; knees, elbows, neck and eyes follow. All
 * measures of a child are in units of half the width of her head (0 between the eyes); `SIZE` makes them metres. The brother is
 * `SMALL` times as large, and his head a little larger for his body, as with every small child. Registers nothing.
 */
import { Aankhen } from './rangoli-aankh.js';
import { Baal } from './rangoli-baal.js';
import { Chehra } from './rangoli-chehra.js';
import { HANDS, Tan, WEAR } from './rangoli-tan.js';
import { V, clamp, clamp01, drift, mix, smooth } from './rangoli-stuff.js';

export const SIZE = 0.205, SMALL = 0.8, SOLE = -7.57, ANKLE = -7.09, HIPS = [0, -3.2, -0.25];
const NECK = [0, -0.74, -0.2], WAIST = [0, -2.6, -0.25];
/** Arms that hang: the wrist beside her frock, the palm to her leg. */
export const HANG = [1, -1].map((s) => ({ at: [s * 1.13, -3.2, 0.02], along: [s * 0.1, -1, 0.12], palm: [-s, -0.1, 0.05], elbow: [s * 0.5, 0, -1], hand: HANDS.soft }));
/** Blinks now and then. */
const blink = (t) => { const n = Math.floor(t / 3.3), a = t - (n * 3.3 + 0.35 + 1.7 * Math.abs(Math.sin(n * 12.99))); return a > 0 && a < 0.16 ? clamp01(Math.min(a, 0.16 - a) / 0.045) : 0; };
/** Her brother's face: the same net, rounder cheeks, a shorter chin, a smaller nose, a higher round forehead. */
const HIS = ([x, y, z]) => { const s = Math.sign(x), a = Math.abs(x), front = smooth((z - 0.1) / 0.3), cheek = Math.exp(-(((a - 0.52) / 0.26) ** 2) - (((y + 0.42) / 0.24) ** 2)) * front, chin = smooth((-0.62 - y) / 0.2) * front, nose = Math.exp(-((x / 0.14) ** 2) - (((y + 0.25) / 0.12) ** 2)) * smooth((z - 0.62) / 0.15), high = smooth((y - 0.15) / 0.5); return [s * a * (1 + 0.075 * cheek + 0.02 * high), y + 0.055 * chin + 0.018 * nose + 0.03 * high, z + 0.03 * cheek - 0.02 * nose + 0.02 * high * front]; };
/** His head, larger about the neck. */
const BIG = new THREE.Matrix4().makeTranslation(0, -0.74 + 0.74 * 1.13, 0).multiply(new THREE.Matrix4().makeScale(1.13, 1.13, 1.13));
export class Ladki {
  /** `boy`: her small brother. */
  constructor(set, { boy = false } = {}) {
    const g = this.group = new THREE.Group(), head = this.head = new THREE.Group(); set.add(g); this.size = SIZE * (boy ? SMALL : 1); g.scale.setScalar(this.size); head.matrixAutoUpdate = false; g.add(head); this.boy = boy; this.face = new Chehra(head, boy ? { skin: 'rangoli_skin_b.webp', lash: false, shape: HIS } : {}); this.eyes = new Aankhen(head); this.body = new Tan(g, { boy }); this.hair = new Baal(head, boy ? { file: 'rangoli_hair_b.bin', loose: false, hue: '#1b100c' } : {}); this.headAt = new THREE.Matrix4(); this.chestAt = new THREE.Matrix4(); this.hipsAt = new THREE.Matrix4(); this.look = [[0, 0], [0, 0]]; this.set = set;
  }
  get done() { return Boolean(this.face.done && this.hair.done && this.body.done); }
  /**
   * `at`: where she stands (metres, in the set), `turn`: which way (0 to us, more: to her left); `hips`: [aside, up, forward] in her units, `bow`,
   * `lean`, `twist` of her back; `feet`: [left, right], each { at: [x, y over the ground, z], toe, out }; `arms`: like HANG; `tilt`, `nod`, `roll` of
   * the head; `tip`: she lies on her left side (1) or is on her way up from it (0), turned about her hips; `wear`: which clothes; `gaze`: a place in the set; `face`: { smile, laugh, glad, … }; `swing`: how much the plaits swing.
   */
  pose(s, clock, sec = 0.016) {
    const { group: g } = this; g.visible = !s.gone; this.size = SIZE * (this.boy ? SMALL : 1) * (s.big ?? 1); g.scale.setScalar(this.size); g.position.set(s.at[0], s.at[1] + ((s.hop ?? 0) - SOLE) * this.size, s.at[2]); g.rotation.set(0, s.turn ?? 0, 0); if (s.tip) { const h = s.hips ?? [0, 0, 0], p = V(h[0], HIPS[1] + h[1], HIPS[2] + h[2]).multiplyScalar(this.size), before = p.clone().applyQuaternion(g.quaternion); g.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), (-Math.PI / 2) * s.tip)); g.position.add(before).sub(p.applyQuaternion(g.quaternion)); } g.updateMatrix(); if (!this.done || s.gone) return; this.body.seat.value.set(s.seat?.[0] ?? 0, s.boy ? 0 : (s.seat?.[1] ?? 0) * (1 - (s.tip ?? 0))); if (this.worn !== (s.wear ?? 0)) { this.worn = s.wear ?? 0; this.body.wear.value = this.worn; this.hair.cloth.color.set(['#e58a16', '#c9a6dc', '#b3121d'][this.worn]); } const M = new THREE.Matrix4(), E = new THREE.Euler(), about = (out, p, off, x, y, z) => out.makeTranslation(p[0] + off[0], p[1] + off[1], p[2] + off[2]).multiply(M.makeRotationFromEuler(E.set(x, y, z, 'YXZ'))).multiply(M.makeTranslation(-p[0], -p[1], -p[2])), breath = Math.sin(clock * 1.55), H = s.hips ?? [0, 0, 0], sway = 0.02 * drift(clock * 0.5, 3);
    about(this.hipsAt, HIPS, [H[0] + sway, H[1], H[2]], 0, (s.twist ?? 0) * 0.3, s.sink ?? 0); about(this.chestAt, WAIST, [H[0] + sway, H[1] + 0.012 * breath, H[2]], (s.bow ?? 0) + 0.008 * breath, s.twist ?? 0, (s.lean ?? 0) - sway * 0.4);
    const face = this.gaze(s, clock, sec, (nod, turn) => { const h = about(new THREE.Matrix4(), NECK, [0, 0, 0], (s.nod ?? 0) + nod + 0.012 * drift(clock, 1), (s.tilt ?? 0) + turn + 0.02 * drift(clock * 0.8, 2), (s.roll ?? 0) + 0.014 * drift(clock * 0.9, 3)); this.headAt.multiplyMatrices(this.chestAt, h); if (this.boy) this.headAt.multiply(BIG); }); void face; this.head.matrix.copy(this.headAt); this.head.matrixWorldNeedsUpdate = true; g.updateMatrixWorld(true);
    this.body.hold(this.headAt, this.chestAt); const v = V(); (s.arms ?? HANG).forEach((a, i) => { const k = a.body ?? 0, p = [a.at[0], a.at[1] + 0.012 * Math.sin(clock * 1.55 + 0.6 + i) + H[1] * (a.free ? 0 : 1), a.at[2]]; if (a.head) { v.set(...a.at).applyMatrix4(this.headAt); for (let q = 0; q < 3; q += 1) p[q] = mix(p[q], v.getComponent(q), a.head); } void k; this.body.reach(i, { ...a, at: p }); });
    (s.feet ?? [{}, {}]).forEach((f, i) => { const side = i ? -1 : 1, a = f.at ?? [side * 0.34, 0, i ? 0.06 : -0.04]; this.body.step(i, { hips: this.hipsAt, ankle: [a[0], ANKLE + a[1] + 0.25 * Math.abs(Math.sin(f.toe ?? 0)), a[2] - 0.33], toe: f.toe ?? 0, out: f.out ?? 0.12, pole: f.pole ?? [side * 0.12, 0, 1] }); });
    const f = { smile: 0.6, ...s.face }, own = clamp01(f.glad ?? 0), shut = clamp01(f.shut ?? 0); f.glad = own; f.shut = Math.max(shut, blink(clock) * (1 - Math.max(own, shut))) * (1 - own); const open = clamp01((f.laugh ?? 0) + (f.oh ?? 0) + (f.soft ?? 0)), over = Math.max(1, (f.laugh ?? 0) + (f.oh ?? 0)); for (const n of ['laugh', 'oh']) if (f[n]) f[n] /= over; f.smile *= 1 - 0.85 * open; this.face.show(f); this.eyes.look(...this.look); const down = Math.max(f.shut, f.glad), up = 0.143 + 0.024 * (f.wide ?? 0) - 0.21 * down, low = -0.092 + 0.05 * f.glad; this.eyes.lids(up, up, low, low);
    const w = s.swing ?? 0, m = new THREE.Matrix4().copy(this.headAt).invert().multiply(this.chestAt).multiply(about(new THREE.Matrix4(), NECK, [0, 0, 0], (s.swingFore ?? 0) + 0.01 * Math.sin(clock * 1.1), 0, w + 0.01 * Math.sin(clock * 1.3))); this.hair.follow(m); if ((this.n = (this.n ?? 0) + 1) % 2) this.hair.tuck(0, 0, 0.012 * Math.sin(clock * 1.7) + 0.3 * w);
  }
  /** Both eyes on one place; what lies farther to the side her head turns to. */
  gaze(s, clock, sec, head) {
    if (!s.gaze) { head(0, 0); this.look = [[0, 0], [0, 0]]; return; } const G = this.group.matrix, M = new THREE.Matrix4(), p = V(), to = V(...s.gaze), see = () => { p.copy(to).applyMatrix4(M.multiplyMatrices(G, this.headAt).invert()); return [0.332, -0.332].map((x) => { const a = p.x - x, c = Math.max(0.4, p.z - 0.52); return [Math.atan2(a, c), Math.atan2(p.y, Math.hypot(a, c))]; }); }, soft = (x, m) => m * Math.tanh(x / m); head(0, 0); let [l, r] = see(); const side = (l[0] + r[0]) / 2, high = (l[1] + r[1]) / 2, aim = [side - soft(side, 0.25), -(high - soft(high, 0.16)) * 0.9]; const [turn, nod] = aim; void sec;
    head(clamp(nod, -0.5, 0.35), clamp(turn, -1.05, 1.05)); [l, r] = see(); const mid = (l[0] + r[0]) / 2, lift = (l[1] + r[1]) / 2, apart = clamp((r[0] - l[0]) / 2, -0.03, 0.16), x = soft(mid, 0.3) + 0.006 * drift(clock * 3.1, 7), y = soft(lift, 0.2) + 0.004 * drift(clock * 2.7, 9); this.look = [[x - apart, y], [x + apart, y]];
  }
  /** Where the middle of her head is, in the set. */
  headIn(out = V()) { return out.set(0, 0, 0).applyMatrix4(this.headAt).applyMatrix4(this.group.matrix); }
  remove() { for (const p of [this.face, this.eyes, this.body, this.hair]) p.remove(); }
}
export { WEAR };
