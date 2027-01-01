/**
 * What the girl of "Our five senses" holds, and what lies on her (indriya.js): the rose on its stalk, the slice of mango, the drop on her chin, the teddy, and the
 * string of flowers round her neck. A thing that is held stands where the hand is; a slice that is eaten ends at her lips, and the hand goes where that asks for.
 */
import { Bhalu } from './indriya-bhalu.js';
import { Heap, tint } from './indriya-heap.js';
import { AT } from './indriya-place.js';
import { TAU, U, clamp01, mix, smooth, some } from './indriya-stuff.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), LONG = 0.215, TEDDY = 0.66, /* so deep may a hand lie in the ends of his hairs, in his own measure */ LIE = 0.0005, ROSE = [-0.3, 0.42, 0.88];
/** Where the five flowers hang: how far round the string, -1 to 1. */
const HANG = [-0.74, -0.38, 0, 0.38, 0.74], FLOWER = 0.118;

export class Cheez {
  constructor(play) { this.play = play; this.teddy = new Bhalu(play.set, play.place.stuff); this.teddy.group.scale.setScalar(TEDDY); play.head.add(play.place.tear); this.string = null; this.hold = 0; }
  /** A place on her chest, on the dress: the string hangs from the sides of her neck; `k` -1 to 1. In her own units. */
  lay() { const at = this.play.body.gown.geometry.getAttribute('position'), deep = (x, y) => { let z = -9; for (let i = 0; i < at.count; i += 1) if (Math.abs(at.getX(i) - x) < 0.12 && Math.abs(at.getY(i) - y) < 0.12) z = Math.max(z, at.getZ(i)); return z; }, P = Array.from({ length: 17 }, (_, i) => { const k = i / 8 - 1, x = 0.47 * Math.sin(k * 1.35) / Math.sin(1.35), y = -1.0 - 0.6 * Math.cos(k * 1.5) ** 0.85; return [x, y, 0]; }); P.forEach((p) => { p[2] = Math.max(-0.1, deep(p[0], p[1])) + 0.035; }); for (let n = 0; n < 2; n += 1) for (let i = 1; i < 16; i += 1) P[i][2] = Math.max(P[i][2], (P[i - 1][2] + P[i + 1][2]) / 2); this.line = new THREE.CatmullRomCurve3(P.map((p) => V(...p))); const h = new Heap(); h.bar(P, 0.012, tint('#c9a24a', '#efe0b0', 0.5), { rows: 26, across: 4, trait: [0.8, 0, 0, 0] }); this.string = h.mesh(this.play.place.stuff, false); this.string.matrixAutoUpdate = false; this.string.visible = false; this.play.girl.add(this.string); }
  /** Where flower `n` hangs, in the room. */
  neck(n) { if (!this.line) return null; return this.line.getPoint((HANG[n] + 1) / 2).add(V(0, 0, 0.05)).applyMatrix4(this.play.chestAt).applyMatrix4(this.play.girl.matrixWorld); }
  lips(out = V()) { return out.set(0, -0.63, 0.83).applyMatrix4(this.play.headAt); }
  /** Between thumb and first finger of her right hand (her own units), and which way what she holds points. */
  pinch() { const b = this.play.body; return b.tip(1, 0, 0, 0.03).add(b.tip(1, 1, 0, 0.03)).multiplyScalar(0.5); }
  /** The hand that feeds her goes where the slice asks for: call it after the arms were told; `again(i, by)` tells arm `i` anew, moved by `by`. */
  fit(s, again) {
    const { play } = this, k = play.girl.scale.x; if (s.slice.seen < 0.02 || !play.body.done) return; if (s.slice.feed > 0.001) { const P = this.pinch(), m = this.lips(), way = m.clone().sub(P).normalize(), long = (LONG / k) * 1.72, by = m.addScaledVector(way, -long).sub(P).multiplyScalar(s.slice.feed); again(1, by); }
  }
  /** The teddy at his place, and where hands press him: `by` moves hand 0 or 1 by so much (his own measure). */
  sit(T) { const g = this.teddy.group; g.position.set(...T.at); g.rotation.set(T.tilt, T.turn, T.roll, 'YXZ'); g.updateMatrix(); return g.matrix.clone().invert().multiply(this.play.girl.matrix); }
  presses(T, to, i = -1, by = null) { const palm = (n) => { const p = this.play.body.inHand(n, 0, 0.42, 0.06).applyMatrix4(to); if (n === i && by) p.add(by); return [p.x, p.y, p.z]; }; return [T.hands > 0.01 ? [...palm(0), T.hands] : null, T.poke > 0.01 ? [0, 0.3, 0.2, T.poke] : T.hands2 > 0.01 ? [...palm(1), T.hands2] : null]; }
  /** A hand lies on the teddy, never in him: where its skin would be under the ends of his hairs, the whole hand goes back, away from its palm, until it only touches. */
  rests(s, again) {
    const T = s.teddy, { body } = this.play; if (T.seen < 0.5 || !body.done) return; const to = this.sit(T), comb = [T.comb, 0, 0.2 * Math.abs(T.comb)];
    for (const i of [0, 1]) {
      if (body.inHand(i, 0, 0.3, 0).applyMatrix4(to).distanceTo(V(0, 0.5, 0)) > 1.1) continue; const away = body.inHand(i, 0, 0, -1).sub(body.inHand(i, 0, 0, 0)), step = away.clone().applyMatrix3(new THREE.Matrix3().setFromMatrix4(to)), q = V(), skin = body.feelers(i).map((p) => p.applyMatrix4(to)); const under = (k, list) => { const by = step.clone().multiplyScalar(k), P = this.presses(T, to, i, by).filter(Boolean); return list.map((p) => this.teddy.deep(q.copy(p).add(by), P, comb, T.squash)); };
      const now = under(0, skin); if (Math.max(...now) <= LIE) continue; const near = skin.filter((p, n) => now[n] > -0.12); let a = 0, b = 0.5; for (let n = 0; n < 10; n += 1) { const m = (a + b) / 2; if (Math.max(...under(m, near)) > LIE) a = m; else b = m; } again(i, away.multiplyScalar(b));
    }
  }
  show(s, t, clock, sec, touch) {
    const { play } = this, { place, body, girl } = play, G = girl.matrix; if (body.done && !this.string) this.lay(); if (!body.done) return; void sec;
    // The rose: at its place in the bush, or on its stalk in her left hand, turned to her nose.
    { const R = s.rose, sway = 0.03 * Math.sin(clock * 0.9) + (R.sway ?? 0), at = V(...AT.rose), face = V(ROSE[0] + 0.6 * sway, ROSE[1] + (R.nod ?? 0), ROSE[2]).normalize(); let through = null; if (R.hold > 0.001) { const g = body.inHand(0, 0, 0.36, 0.085).applyMatrix4(G), up = body.inHand(0, 1, 0.36, 0.085).applyMatrix4(G).sub(g).normalize(), to = V(0, 0, 1).addScaledVector(up, 0.55).normalize(), h = smooth(R.hold), c = g.clone().addScaledVector(up, 0.27).add(V(0, 0, 0.05)); at.lerp(c, h); face.lerp(to, h).normalize(); through = V(mix(AT.rose[0] + 0.16, g.x, h), mix(AT.rose[1] - 0.32, g.y, h), mix(AT.rose[2] - 0.1, g.z, h)).toArray(); } this.roseAt = at.toArray(); place.lean(at.toArray(), face.toArray(), 0.3 * sway, R.big ?? 1, through); U.breath.value = s.breath; U.pollen.value = s.pollen; }
    // Loose petals: down through the air, each its own way.
    place.loose.forEach((m, i) => { m.visible = false; touch.of('rose', (q, at) => { const k = (at - i * 0.12) / 2.0; if (!q || k <= 0 || k >= 1) return; m.visible = true; /* from the bush they drift over the table; from the rose in her hand they fall down on the other side, never before her face */ const h = smooth(s.rose.hold); m.position.set(this.roseAt[0] + mix(-0.1 + 0.05 * i - (0.5 + 0.18 * i) * k + 0.1 * Math.sin(k * 7 + i), 0.02 + 0.1 * ((i * 2) % 5) + (0.1 + 0.12 * ((i * 3) % 5)) * k + 0.06 * Math.sin(k * 7 + i * 2), h), this.roseAt[1] + mix(0.12 + 0.25 * Math.sin(k * 2.4), 0.02 - 0.07 * ((i * 3) % 4), h) - (0.75 - 0.12 * h * (i % 3)) * k * k, this.roseAt[2] + 0.12 + 0.06 * i * k); m.rotation.set(k * 4 + i, k * 3, k * 5 + i * 2); m.scale.setScalar(Math.min(1, k * 8) * (1 - smooth((k - 0.8) / 0.2))); }); });
    // The slice: from her fingers to her lips.
    const [whole, bitten] = place.slices; whole.visible = bitten.visible = false; if (s.slice.seen <= 0.5) { const m = play.now?.i > 4 || (play.now?.i === 4 && s.slice.bit > 0.5) ? bitten : whole; m.visible = true; m.position.set(AT.bowl[0] + 0.19, AT.bowl[1] + 0.165, AT.bowl[2] + 0.17); m.rotation.set(-0.35, -0.5, -0.32); m.scale.setScalar(LONG * 0.92); } else { const m = s.slice.bit > 0.5 ? bitten : whole, P = this.pinch().applyMatrix4(G), hand = body.inHand(1, 0.25, 1, 0.1).sub(body.inHand(1, 0, 0, 0)).transformDirection(G), to = this.lips().applyMatrix4(G).sub(P).normalize(), X = hand.lerp(to, smooth(s.slice.feed)).normalize(), Z = V(0, 0.45, 1).addScaledVector(X, -V(0, 0.45, 1).dot(X)).normalize(), Y = Z.clone().cross(X); m.visible = true; m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); m.position.copy(P).addScaledVector(X, LONG * 0.72); m.scale.setScalar(LONG); }
    // The drop runs from the corner of her mouth down to her chin.
    { const d = place.tear, k = s.tear.go; d.visible = s.tear.seen > 0.02; if (d.visible) { const y = mix(-0.66, -0.845, k), x = 0.085 - 0.02 * k, z = play.face.front?.(x, y) ?? mix(0.79, 0.735, k); d.position.set(x, y, z + 0.004); d.rotation.set(-0.25 - 0.5 * k, 0, 0); d.scale.setScalar(0.042 * s.tear.seen); d.scale.y *= 1 + 0.25 * Math.sin(Math.PI * k); } }
    // The teddy.
    { const T = s.teddy, g = this.teddy.group; g.visible = T.seen > 0.01; if (g.visible) { const [press, press2] = this.presses(T, this.sit(T)); this.teddy.feel({ press, press2, comb: [T.comb, 0, 0.2 * Math.abs(T.comb)], squash: T.squash }); } }
  }
  /** The string and its flowers; `game` knows how many have come. */
  wear(game, i, t) {
    const { play } = this; if (!this.string) return; this.string.matrix.copy(play.chestAt); let any = false; const E = new THREE.Euler(), Q = new THREE.Quaternion().setFromRotationMatrix(play.girl.matrixWorld).multiply(new THREE.Quaternion().setFromRotationMatrix(play.chestAt)); game.flowers.forEach((f, n) => { const k = game.flower(n, i, t); f.visible = k > 0.001; if (!f.visible) return; any = true; const to = this.neck(n); if (k < 1) game.path(k, to, f.position); else f.position.copy(to); const land = k >= 1 && k < 2 ? 1 : 0, own = 0.5 * (some(n, 3) - 0.5); f.quaternion.copy(Q).multiply(new THREE.Quaternion().setFromEuler(E.set(-0.25, HANG[n] * 0.55, own + (k < 1 ? (1 - k) * 5 : 0)))); f.scale.setScalar(FLOWER * (k < 1 ? mix(1.9, 1, smooth(k)) * Math.min(1, k * 6) : 1)); void land; }); this.string.visible = any;
  }
  remove() { this.teddy.remove(); this.string?.geometry.dispose(); }
}
void TAU; void clamp01;
