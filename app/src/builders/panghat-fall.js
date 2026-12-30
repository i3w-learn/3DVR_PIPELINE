/**
 * How Jack and Jill come down their hill: a slip, a seat on the wet grass, a slide
 * that gets faster and faster, a roll head over heels, and the soft hay. Nobody is hurt.
 *
 * A FALL is a small list of seconds on the film's own clock (`falls`): when the feet
 * go, when they sit on the grass, when they roll, when the hay has them, and when they
 * are up again. `lies` puts the whole body where it is at any of those seconds: a sum,
 * so a pause holds them in the air and Back shows the same again.
 * THE CROWN is two halves (`halves`): on a head, in the air, in his hands or in hers.
 */
import { palmTo } from './jadu-folk.js';
import { Kids, after, during, look } from './panghat-kids.js';
import { lap } from './sawan-kids.js';
import { HAY, TAU, V, YOUNG, clamp01, land, mix, smooth } from './panghat-stuff.js';

/** The lines they slide on, from the brow into the hay; and how they sit there, turned to the child. */
export const LINES = [{ from: [-0.36, -5.27], to: [-2.93, -3.2], turn: 0.3 }, { from: [0.02, -5.2], to: [-2.13, -3.2], turn: 0.12 }];
/** Where they stand at the edge of the top, and before the hay when they are up again. */
export const BROWS = [{ x: -0.3, z: -5.32, turn: -0.42 }, { x: 0.36, z: -5.2, turn: -0.22 }], UPS = [{ x: -2.68, z: -2.68, turn: 0.42 }, { x: -2.06, z: -2.66, turn: 0.2 }];
/** How high the hay is there (nothing beside it). */
export function hayTop(x, z) { const r = Math.hypot((x - HAY.x) / 0.68, (z - HAY.z) / 0.54); return r >= 1 ? -9 : land(HAY.x, HAY.z) - 0.03 + 0.5 * (1 - r ** 2.1); }
const SEAT = 0.115, C = V(0, 0.25, 0.03), A = V(0, 0, 0), B = V(0, 0, 0), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(), X = V(1, 0, 0), UPRIGHT = new THREE.Quaternion().setFromAxisAngle(X, 0.72);
/** `k` of the way down a line: where, how high the seat is, how steep it is there. */
function down(line, k) {
  const [x0, z0] = line.from, [x1, z1] = line.to, x = mix(x0, x1, k), z = mix(z0, z1, k), high = (q) => { const a = mix(x0, x1, q), b = mix(z0, z1, q), g = land(a, b); return Math.max(g, Math.min(hayTop(a, b) - 0.14, g + 0.5)); };
  let y = 0, n = 0; for (let j = -2; j <= 2; j += 1) { const w = 3 - Math.abs(j); y += w * high(Math.min(1, Math.max(-0.05, k + j * 0.025))); n += w; } const long = Math.hypot(x1 - x0, z1 - z0) * 0.12; return { x, z, y: y / n, steep: Math.atan2(high(k - 0.06) - high(Math.min(1, k + 0.06)), long) };
}

export class Fallers extends Kids {
  constructor(set) {
    super(set); for (const who of this.both) who.group.rotation.order = 'YXZ'; this.lap = lap(this.both[1]); this.low = [0, 0]; this.blind = [0, 0]; this.sits = [0, 0];
    this.kept = this.joints.map((l) => l.map(() => ({ p: V(0, 0, 0), q: new THREE.Quaternion() }))); this.keptFeet = [0, 1].map(() => [0, 1].map(() => ({}))); this.pair = [0, 1].map(() => ({ p: V(0, 0, 0), q: new THREE.Quaternion(), wide: 0.23 }));
  }

  T(step, t) { return this.world.clock(step - 1, t); }
  /** The falls of one of them: { slip, down, roll: [from, to, turns], land, up, line, glad }. */
  falls(w) {
    const all = this.fell ??= {}, key = `${this.lang}${w}`; if (all[key]) return all[key]; const T = (s, t) => this.T(s, t), [, , , four, five, six, seven] = this.plan.steps, up = T(6, this.sec(six.at.up)), list = [];
    if (w === 0) { const W = four.lines[0].words, F = W[1][0]; list.push({ slip: T(4, F - 0.2), down: T(4, F + 0.07), roll: [T(4, W[4][0] - 0.1), T(4, W[4][0] + 0.45), 1], land: T(4, W[4][0] + 0.47), up: up - 0.06, line: LINES[0], glad: 0 }); }
    else { const W = five.lines[0].words, G = W[2][0]; list.push({ slip: T(5, G - 0.22), down: T(5, G + 0.05), roll: [T(5, W[3][0] - 0.02), T(5, W[4][0] + 0.12), 2], land: T(5, W[4][0] + 0.14), up: up + 0.06, line: LINES[1], glad: 0.4 }); }
    const l = seven.lines[6], a = 0.09 * w; list.push({ slip: T(7, l.words[1][0] - 0.34 + a), down: T(7, l.words[1][0] - 0.02 + a), roll: null, land: T(7, l.words[6][0] + a), up: T(7, seven.at.music.at(-1)[0] - 0.12 + a), line: LINES[w], glad: 1 });
    return (all[key] = list);
  }
  /** Which fall it is now, and how much of it: null while they stand. */
  falling(w, c = this.clock) { for (const f of this.falls(w)) if (c > f.slip && c < f.up + 0.85) return f; return null; }

  /** Who came into the hay, and how many seconds ago. */
  lands() { const c = this.clock, list = []; for (const [at, w] of this.thrown ?? []) { const s = c - at; if (s > 0 && s < 3.4) list.push([w, s, 1]); } for (const w of [0, 1]) for (const f of this.falls(w)) { const s = c - f.land; if (s > 0 && s < 3.6) list.push([w, s]); } return list; }
  /** Straw in their hair, from the hay until they brush it off. */
  straws(straw) {
    const c = this.clock, six = this.plan.steps[5]; for (const w of [0, 1]) { const who = this.both[w], f = this.falls(w)[0], off = this.T(6, this.sec(six.at.fine) + 0.5), k = smooth((c - f.land - 0.02) / 0.1) * (1 - smooth((c - off) / 0.8)); if (k <= 0) continue; who.skull.updateWorldMatrix(true, false); const R = who.R;
      for (const [i, [x, y, z, turn]] of [[-0.42, 0.94, 0.5, 0.9], [0.36, 1.0, 0.42, -0.6], [0.02, 1.06, 0.36, 1.4], [0.72, 0.66, 0.45, 0.2], [-0.76, 0.6, 0.4, 2.2], [0.2, 0.86, 0.72, 2.0]].entries()) { A.set(x * R, y * R, z * R).applyMatrix4(who.skull.matrixWorld).sub(this.off); const drop = smooth((c - off - 0.06 * i) / 0.8); straw.one(A.x, A.y - 0.7 * drop, A.z + 0.1 * drop, 0.1 + 0.02 * (i % 3), turn + (w ? 0.5 : 0) - who.head.rotation.z + 3 * drop, i + w, k); } }
  }

  go(w, p) { super.go(w, p); this.lies(w); }

  /** `make` sets the whole body another way; `e` of the way there from how it is. */
  over(w, e, make) {
    if (e <= 0) return; const who = this.both[w], l = this.joints[w], kept = this.kept[w], feet = this.keptFeet[w]; if (e < 1) { l.forEach((o, j) => { kept[j].p.copy(o.position); kept[j].q.copy(o.quaternion); }); who.feet.forEach((f, j) => Object.assign(feet[j], f)); }
    make(who); if (e >= 1) return; l.forEach((o, j) => { o.position.lerpVectors(kept[j].p, o.position, e); o.quaternion.copy(kept[j].q.slerp(o.quaternion, e)); }); who.feet.forEach((f, j) => { for (const n of ['x', 'y', 'z', 'tip']) f[n] = mix(feet[j][n], f[n], e); });
  }

  /** The whole body in a fall: sitting on the slope, sliding, rolling, in the hay. */
  lies(w) {
    this.low[w] = 0; this.blind[w] = 0; this.sits[w] = 0; const f = this.falling(w), c = this.clock; if (!f) return;
    const e = smooth((c - f.slip) / (f.down - f.slip)) * (1 - smooth((c - f.up) / 0.8)), u = clamp01((c - f.down) / (f.land - f.down)), k = mix(0.28 * u + 0.72 * u * u, u * u * (1.6 - 0.6 * u), f.glad >= 1 ? 1 : 0), s = c - f.land, [r0, r1, turns] = f.roll ?? [1e9, 1e9, 0], r = clamp01((c - r0) / (r1 - r0)), tuck = f.roll ? during(c, r0 - 0.1, r1 + 0.03, 0.13) : 0, flop = smooth((s + 0.22) / 0.24) * Math.exp(-Math.max(0, s) * 3.4), soft = s > 0 ? Math.exp(-s * 5) * Math.sin(s * 13) : 0, at = down(f.line, k), inHay = smooth((k - 0.86) / 0.12), jolts = u > 0 && u < 1 ? 0.014 * Math.abs(Math.sin(k * 23)) * u * (1 - tuck) : 0;
    const steep = at.steep * (1 - inHay) + 0.12 * inHay, course = Math.atan2(f.line.to[0] - f.line.from[0], f.line.to[1] - f.line.from[1]), turn = mix(mix(this.gone[w].turn, course * 0.62, smooth((c - f.slip) / 0.4)), f.line.turn, inHay), hop = f.roll ? 0.13 * Math.sin(Math.PI * clamp01((c - r1 + 0.26) / 0.28)) : 0.05 * Math.sin(Math.PI * clamp01((c - f.land + 0.2) / 0.22));
    this.low[w] = (this.both[w].leg - SEAT) * e; this.blind[w] = Math.max(tuck, 0) * 0.96; this.sits[w] = e; this.tuck ??= [0, 0]; this.tuck[w] = tuck;
    this.over(w, e, (who) => {
      const g = who.group, spin = TAU * turns * (r < 1 ? mix(r, smooth(r), 0.25) : 1), tilt = steep * (1 - 0.6 * tuck) - 0.22 * flop; Q.setFromEuler(E.set(tilt, turn, 0, 'YXZ')); A.copy(C).applyAxisAngle(X, spin); B.copy(C).sub(A).applyQuaternion(Q); g.rotation.set(tilt + spin, turn, 0); g.position.set(at.x + B.x, at.y + B.y + hop + jolts + 0.05 * soft + 0.03 * tuck + (w ? 0 : 0.045 * inHay), at.z + B.z);
      const air = smooth(u / 0.14) * (1 - smooth((u - 0.86) / 0.14)) * (1 - tuck), back = mix(mix(-0.46, -0.3, inHay), -0.8, tuck); who.hips.position.set(0, SEAT + 0.07 * tuck, 0); who.hips.rotation.set(back, 0, 0); who.body.position.set(0, 0, 0); who.body.rotation.set(mix(mix(0.1 - 0.16 * f.glad, 0.2, inHay), 1.62, tuck) + 0.12 * soft, 0, 0.1 * Math.sin(k * 17 + w) * air); who.head.rotation.set(mix(0.02, 0.62, tuck), 0, 0); who.swing.rotation.set(0, 0, 0);
      who.feet.forEach((o, i) => { const q = i ? 1 : -1, own = i === w ? 1 : 0; o.x = q * mix(0.035 + 0.02 * air, 0.0, tuck); o.z = mix(mix(0.325, 0.255, own) + 0.02 * inHay, 0.17, tuck); o.y = mix(mix(0.0, 0.035, own) + 0.1 * air * (0.5 + 0.5 * Math.sin(k * 26 + i * 2.4)) * 0.7, 0.13, tuck) + 0.24 * flop * (0.7 + 0.3 * Math.sin(s * 16 + i * 2.6)); o.tip = mix(-1.0, 0.5, tuck); });
      for (const i of [0, 1]) { const q = i ? 1 : -1, wild = Math.sin(c * 11 + i * 2.2) * air; palmTo(who, i, q * mix(mix(who.wide + 0.2, who.wide + 0.13, inHay), 0.1, tuck), mix(mix(who.torso * (1.16 + 0.2 * f.glad) + 0.05 * wild, who.torso * 0.03, inHay * (1 - flop)), who.torso * 0.14, tuck), mix(mix(0.1 + 0.05 * wild, 0.12, inHay), 0.27, tuck), [mix(q * 0.6, -q * 0.6, tuck), mix(mix(1, -0.35, inHay * (1 - flop)), -0.4, tuck), mix(mix(0.1, 0.8, inHay), 0.6, tuck)], [0, mix(mix(0.05, -1, inHay * (1 - flop)), -0.9, tuck), mix(mix(1, 0.1, inHay), -0.45, tuck)], { hold: tuck > 0.5 ? 'soft' : 'open' }); }
    });
  }
  /** While the head is tucked in nobody looks about. */
  gaze(w, list) { const k = 1 - this.blind[w]; if (k <= 0.04) return; const { head } = this.both[w]; if (k < 1) Q2.copy(head.quaternion); super.gaze(w, list); if (k < 1) head.quaternion.slerpQuaternions(Q2, Q.copy(head.quaternion), k); }
  cloth() { super.cloth(); this.lap.set(clamp01(this.sits[1] * (1 - 0.25 * (this.tuck?.[1] ?? 0)))); }

  /* ------------------------------------------------------- the crown -- */

  /** Both halves, each { p, q, wide }. `crown`: jack 1 on his head, 0 on hers; fly: in the air; hands: in his; hers: in hers; gap: how far they are apart. */
  halves() {
    const { crown: k } = this.props, whole = this.crownAt(), fly = clamp01(k.fly ?? 0), his = clamp01(k.hands ?? 0), hers = clamp01(k.hers ?? 0);
    for (const n of [0, 1]) {
      const o = this.pair[n], q = n ? 1 : -1; o.p.copy(whole.at); o.q.copy(whole.q); o.wide = whole.wide;
      if (fly > 0) { A.set(k.x + q * k.gap * 0.5, k.y + q * 0.07 * k.gap, k.z); Q.setFromEuler(E.set(k.spin * 0.8, k.spin * 0.4 + q * k.gap * 0.5, q * (0.2 + 1.5 * k.gap) * k.gap * 1.6, 'YXZ')); o.p.lerp(A, fly); o.q.slerp(Q, fly); }
      if (his > 0) { this.palmOf(0, n, A, 0.02, 0.45); this.held2(0, n, q, o.wide, 0.42, B, Q2); o.p.lerp(A.add(B), his); o.q.slerp(Q2, his); }
      if (hers > 0) { const g = this.both[1]; g.body.updateWorldMatrix(true, false); A.set(q * mix(0.05, 0, clamp01(k.whole ?? 0)), g.torso * mix(0.5, 0.42, k.show ?? 0), 0.27).applyMatrix4(g.body.matrixWorld).sub(this.off); g.body.getWorldQuaternion(Q2); Q2.multiply(Q.setFromEuler(E.set(-Math.PI / 2 + 0.25 + 0.5 * (k.show ?? 0), 0, q * -0.2 * (1 - clamp01(k.whole ?? 0)), 'XYZ'))); o.p.lerp(A, hers); o.q.slerp(Q2, hers); }
    } return this.pair;
  }
  /** A half held up by the middle of its arch: from the palm to where the ring's middle would be, and how it is turned. */
  held2(w, n, q, wide, lean, p, turn) { const g = this.both[w]; g.body.getWorldQuaternion(turn); p.set(-q * wide, 0, 0.015).applyAxisAngle(V(0, 0, 1), -q * lean).applyQuaternion(turn); turn.multiply(Q.setFromAxisAngle(V(0, 0, 1), -q * lean)).multiply(UPRIGHT); return turn; }

  /* ------------------------------------------ the pail, let go up there -- */

  /** The pail's grip, when its middle is at `c` and it lies as `swing`, `yaw`, `roll` say. */
  gripOver(c, swing, yaw, roll) { return A.set(0, 0.244, 0).applyEuler(E.set(swing, yaw, roll, 'YXZ')).add(B.set(...c)); }
  /** `s` seconds after it was let go: up, over and over, on to the grass, twice more, and it lies there with its mouth to the child. */
  flung(s) {
    const g = (x, z, up = 0.14) => [x, land(x, z) + up, z], stops = [[0, [0.05, 2.226, -5.18], 0], [0.94, g(-0.72, -3.85), 4.0], [1.36, g(-1.12, -3.25), 6.75], [1.64, g(-1.24, -2.86), 7.72], [2.2, g(-1.29, -2.6, 0.137), 7.86]], high = [null, null, 0.26, 0.07, 0]; let i = 0; while (i < 3 && s > stops[i + 1][0]) i += 1;
    const [t0, a, r0] = stops[i], [t1, b, r1] = stops[i + 1], k = clamp01((s - t0) / (t1 - t0)), e = i === 3 ? 1 - (1 - k) ** 2 : k, c = a.map((v, n) => mix(v, b[n], e)), D = t1 - t0; c[1] += i === 0 ? 4.9 * D * D * k * (1 - k) : 4 * high[i + 1] * k * (1 - k); const swing = mix(r0, r1, e), yaw = mix(0.05, 0.5, clamp01(s / 1.6)), roll = 0.5 * Math.sin(clamp01(s / 1.6) * Math.PI), p = this.gripOver(c, swing, yaw, roll); return { x: p.x, y: p.y, z: p.z, swing, yaw, roll, full: 1 - smooth(s / 0.3) };
  }
  /** Where the butterfly is: before Jack on the hill's edge, then slowly down after them, then about the little tree. */
  flutter(step, t) {
    const c = this.clock, F = step.lines?.[0]?.words[1]?.[0] ?? 1, L = step.length, EDGE = [-0.92, 2.95, -4.7], HEAP = [-1.12, 1.3, -3.1], SAPLING = [YOUNG.x - 0.34, 1.95, YOUNG.z + 0.4], from = [-2.6, 3.6, -5.6], lerp = (a, b, k) => a.map((v, i) => mix(v, b[i], smooth(k)));
    const p = { hello: SAPLING, hill: SAPLING, water: lerp(from, EDGE, (t - L + 4) / 3.2), fell: lerp(EDGE, HEAP, (t - F - 1) / 6), tumble: HEAP, fine: lerp(HEAP, SAPLING, (t - L + 3) / 3) }[step.act] ?? SAPLING; return { x: p[0] + 0.12 * Math.sin(c * 1.3) + 0.05 * Math.sin(c * 3.1), y: p[1] + 0.07 * Math.sin(c * 2.2 + 1) + 0.03 * Math.sin(c * 5.3), z: p[2] + 0.1 * Math.sin(c * 0.9 + 2), on: step.act === 'water' ? after(t, L - 4, 0.8) : step.act === 'hello' || step.act === 'hill' ? 0 : 1 };
  }
  /** What flies and falls in steps 4 to 6. */
  fallen(step, t, p) {
    const { pail, end, haul, crown } = p, c = this.clock; Object.assign(end, { pail: 0 }); void haul; void c;
    if (step.act === 'fell') {
      const W = step.lines[0].words, F = W[1][0], broke = W[4][0], now = W[6][0], off = broke - 0.32, D = now + 0.04 - off, [f] = this.falls(0), u = clamp01((this.T(4, off) - f.down) / (f.land - f.down)), s = t - off; Object.assign(pail, this.flung(Math.max(0, t - F + 0.03)), { two: 1 - after(t, F - 0.05, 0.1) });
      const o = down(LINES[0], 0.28 * u + 0.72 * u * u), y0 = o.y + 0.7, y1 = 1.42, q = clamp01(s / D) * D; Object.assign(crown, { x: mix(o.x, LINES[0].to[0], q / D), y: y0 + ((y1 - y0) / D + 1.5 * D) * q - 1.5 * q * q, z: mix(o.z, LINES[0].to[1] + 0.3, q / D), spin: 4.4 * q, gap: 0.62 * smooth((t - broke) / 0.6), fly: after(t, off, 0.26), hands: after(t, now - 0.1, 0.24) }); return p;
    }
    Object.assign(pail, this.flung(9)); Object.assign(crown, { x: LINES[0].to[0], y: 1.42, z: LINES[0].to[1] + 0.3, spin: 4, gap: 0.62, fly: 0, hands: 1 });
    if (step.act === 'fine') { const K = this.mends(step), hers = during(t, K, K + 2.75, 0.5); Object.assign(crown, { hers, hands: 1 - after(t, K + 0.5, 0.1), whole: after(t, K + 0.8, 0.4), show: during(t, K + 1.2, K + 2.2, 0.35), lift: during(t, K + 2.0, K + 2.95, 0.3) }); } return p;
  }

  /* ---------------------------------------------------------- the acts -- */

  /** Arms round and round: nothing to hold on to. */
  wheels(w, t, e) { if (e <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const q = i ? 1 : -1, a = t * 9.5 * q + i * 1.3; palmTo(who, i, q * (who.wide + 0.22), who.torso * 0.95 + 0.115 * Math.sin(a), 0.06 + 0.115 * Math.cos(a), [q, 0.3 * Math.sin(a), 0.4 * Math.cos(a)], [0, -0.4, 1], { much: e, hold: 'open' }); } }
  /** The two pieces held up before him. `high` 0 at the chest to 1 over the head. */
  shows(e, high = 0, apart = 0.07) { if (e <= 0) return; const him = this.both[0], R = him.R * 1.04 * mix(1, 1, high); for (const i of [0, 1]) { const q = i ? 1 : -1; palmTo(him, i, q * (R + apart), him.torso * mix(0.62, 1.42, high), mix(0.27, 0.1, high), [-q * 0.25, 0.8, 0.5], [-q, 0, 0.12], { much: e, hold: 'grab' }); } }

  /** Rolling, as hands tell it: round and round each other. */
  rolls(w, t, e) { if (e <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const q = i ? 1 : -1, a = t * 9 + (i ? Math.PI : 0); palmTo(who, i, q * 0.045, who.torso * 0.74 + 0.075 * Math.sin(a), 0.25 + 0.075 * Math.cos(a), [-q, 0.05, 0.12], [0, 0, i ? 1 : -1], { much: e, hold: 'soft' }); } }
  /** Two arms full of hay, thrown up at second `at`. */
  tosses(w, t, at) { const low = during(t, at - 0.62, at + 0.02, 0.24), high = during(t, at - 0.06, at + 0.9, 0.16); const who = this.both[w]; if (low > 0) for (const i of [0, 1]) { const q = i ? 1 : -1; palmTo(who, i, q * 0.17, who.torso * 0.02, 0.24, [-q * 0.4, -0.1, 0.9], [0, 1, 0.1], { much: low, hold: 'give' }); } this.hurrah(w, 0, t, high); this.hurrah(w, 1, t, high); (this.thrown ??= []).push([this.T(this.i + 1, at), w]); }
  /** When the crown is put together again in step 6. */
  mends(step) { return Math.max(this.sec(step.clip), this.sec(step.at.laugh) + 2.3) + 0.45; }

  /** "Jack FELL down and BROKE his CROWN": he looks at the butterfly, the wet stone slips away; on the grass, over, and into the hay; the crown comes down in two pieces. */
  do_fell(step, t) {
    const W = step.lines[0].words, F = W[1][0], broke = W[4][0], crown = W[6][0], [him, her] = this.both, [f] = this.falls(0), Ld = f.land - this.T(4, 0), M = step.means?.[this.lang], P = this.props, there = [P.fly.x, P.fly.y, P.fly.z], hay = [LINES[0].to[0], 1.35, LINES[0].to[1]], top = [BROWS[1].x, 3.1, BROWS[1].z];
    const rest = after(t, Math.max(crown + 5.6, (M?.[1] ?? 0) + 0.4), 0.7); this.play(t, [0, rest]); this.between(P.pail.two * (1 - after(t, F - 0.32, 0.28))); const whoa = during(t, F - 0.6, F + 0.04, 0.28); this.wheels(0, t, whoa * (1 - this.sits[0])); him.body.rotation.x -= 0.2 * whoa; him.body.rotation.z += 0.1 * Math.sin(t * 17) * whoa;
    this.looks[0].push([there, 1 - after(t, F - 0.35, 0.2)], ['child', after(t, F - 0.3, 0.25)]); look(him, 'open', t < F - 0.45 ? 'smile' : t < Ld ? 'gasp' : t < crown + 1.7 ? 'oh' : 'smile'); this.free[0] = 0.5;
    // In the hay: up go the hands, and into each comes one half.
    const catches = after(t, Ld + 0.05, 0.22), lowers = after(t, crown + 0.12, 0.5), tries = Math.max(during(t, crown + 2.4, crown + 4.2, 0.4), during(t, (M?.[1] ?? crown + 5.2) + 1.6, (M?.[1] ?? crown + 5.2) + 3.4, 0.4)), told = M ? during(t, M[0], M[1] + 0.1, 0.3) : 0; this.shows(catches, Math.max((1 - lowers) * 0.86, 0.82 * tries), 0.19 - 0.17 * tries);
    if (t > crown + 0.3) { const left = during(t, crown + 0.55, crown + 1.15, 0.2), right = during(t, crown + 1.15, crown + 1.8, 0.2), H = him.group.position; this.looks[0].push([[H.x - 0.3, H.y + 0.5, H.z + 0.4], left * 0.8], [[H.x + 0.3, H.y + 0.5, H.z + 0.4], right * 0.8], [top, during(t, crown + 4.3, crown + 5.3, 0.3) * 0.7]); him.head.rotation.z += 0.1 * right - 0.1 * left; if (tries > 0.5) look(him, 'open', 'laugh'); him.body.rotation.z += 0.05 * Math.sin(t * 1.9) * catches; }
    // Told again: from up there … down here.
    if (told > 0) { const k = clamp01((t - M[0]) / (M[1] - M[0] - 0.4)), d = smooth((k - 0.25) / 0.5), at = [mix(-0.4, -2.6, d), mix(2.7, 0.9, d), mix(-5.2, -3.0, d)]; this.looks[0].push([at, 0.75 * told * (1 - after(t, M[1] - 0.6, 0.3))]); him.body.rotation.y += 0.3 * told * (1 - d); this.point(1, 0, at, told); this.looks[1].push([at, told * 0.8]); him.group.position.y += 0.05 * Math.abs(Math.sin((t - M[0]) * 6)) * during(t, M[0] + 0.55 * (M[1] - M[0]), M[1], 0.2); }
    // Jill on the top: her hands fly up, then she calls to him; he is well, and she claps.
    const oh = during(t, F - 0.05, crown + 1.4, 0.2), calls = during(t, crown + 1.4, crown + 3.1, 0.3), glad = during(t, crown + 3.2, crown + 5.4, 0.3) * (1 - told); if (oh > 0) for (const i of [0, 1]) { const q = i ? 1 : -1; palmTo(her, i, q * her.R * 0.98, her.torso + her.R * 0.62, 0.16, [-q * 0.15, 1, 0.1], [-q, 0, -0.2], { much: oh, hold: 'flat' }); }
    this.looks[1].push([hay, Math.max(after(t, F - 0.1, 0.3) * (1 - after(t, crown + 5.6, 0.6)), 0.4)], ['child', during(t, crown + 3.4, crown + 4.6, 0.3) * 0.8]); if (t < crown + 5.4) look(her, 'open', t > F - 0.05 && t < crown + 1.2 ? 'gasp' : t > crown + 3.1 ? 'laugh' : 'smile'); her.body.rotation.x += 0.12 * oh; if (calls > 0) palmTo(her, 0, -her.wide * 1.2 - 0.05 * Math.sin(t * 9), her.torso * 1.35, 0.16, [-0.3 * Math.sin(t * 9), 1, 0.2], [0, 0, 1], { much: calls, hold: 'open' }); this.clap(1, t, glad); this.jump(1, t, crown + 3.75, 0.08, 0.36); this.jump(1, t, crown + 4.4, 0.08, 0.36);
  }

  /** "And Jill came TUMBLING after": she runs, slips, slides, over and over, and sits beside him; hay flies. */
  do_tumble(step, t) {
    const W = step.lines[0].words, G = W[2][0], A0 = W[4], [him, her] = this.both, [f] = this.falls(1), Ld = f.land - this.T(5, 0), M = step.means?.[this.lang], end = Math.max(A0[1], M?.[1] ?? 0), up = [LINES[1].from[0], 2.9, LINES[1].from[1]], told = M ? during(t, M[0], M[1] + 0.15, 0.3) : 0, rest = after(t, end + 2.6, 0.7), s = t - Ld; this.play(t, [rest, rest], [[], [0, 1]]);
    // He looks up to her, then he is thrown up a little when she lands; his two pieces fly up with his hands.
    const bump = s > 0 ? Math.exp(-s * 3.2) * Math.abs(Math.sin(s * 8)) : 0; him.group.position.y += 0.1 * bump; him.feet.forEach((o, i) => { o.y += 0.12 * bump * (i ? 1 : 0.6); }); this.shows(1, Math.max(0.55 * during(t, G - 0.4, Ld - 0.1, 0.3), 0.8 * during(t, Ld - 0.05, Ld + 1.2, 0.25), 0.7 * during(t, end + 1.5, end + 2.5, 0.3)), 0.19);
    this.looks[0].push(['other', 1 - rest], ['child', during(t, A0[0] + 1.0, end + 0.1, 0.4) * 0.8]); this.looks[1].push([[LINES[1].to[0], 1.2, LINES[1].to[1]], 1 - after(t, G - 0.1, 0.2)], ['child', after(t, G - 0.1, 0.25) * (1 - rest)], ['other', during(t, Ld + 0.5, Ld + 1.5, 0.3)]); this.free = [0.6, 0.56];
    // She calls and runs; then there is nothing under her feet.
    const calls = 1 - after(t, 0.3, 0.3); if (calls > 0) this.hurrah(1, 1, t, calls * after(t, 0, 0.2)); this.wheels(1, t, during(t, G - 0.42, G + 0.02, 0.16) * (1 - this.sits[1])); look(him, 'open', t < Ld - 0.1 ? 'gasp' : 'laugh'); look(her, 'open', t < G - 0.3 ? 'smile' : t < G + 0.35 ? 'gasp' : 'laugh'); if (s > 0.2) { this.shake(0, t, 1 - rest); this.shake(1, t, 1 - rest); } if (rest > 0.5) { look(him, 'open', 'smile'); }
    // Beside him: hay in both arms, and up with it. Then a straw out of his hair.
    this.tosses(1, t, A0[0] + 1.35); this.tosses(1, t, end + 5.6); const picks = during(t, end + 1.4, end + 2.7, 0.3); if (picks > 0) this.late.push(() => { him.skull.updateWorldMatrix(true, false); A.set(him.R * 0.62, him.R * 0.95, him.R * 0.4).applyMatrix4(him.skull.matrixWorld).sub(this.off); this.hand(1, 0, [A.x + 0.05, A.y + 0.05 + 0.12 * after(t, end + 2.1, 0.3), A.z + 0.02], [-0.85, 0.35, 0.1], [0, -0.7, 0.2], { much: picks, hold: 'sweet', along: 0.7 }); });
    // Told again: from up there, over and over, down here.
    if (told > 0) { const k = clamp01((t - M[0]) / (M[1] - M[0] - 0.3)), d = smooth((k - 0.3) / 0.5), at = [mix(up[0], -1.9, d), mix(up[1], 1.0, d), mix(up[2], -3.0, d)]; this.looks[1].push([at, 0.7 * told * (1 - after(t, M[1] - 0.6, 0.3))]); this.point(1, 1, at, told * (1 - after(k, 0.42, 0.1))); this.rolls(1, t, told * after(k, 0.42, 0.12)); her.body.rotation.z += 0.09 * Math.sin((t - M[0]) * 7) * told * after(k, 0.42, 0.12); this.looks[0].push(['other', told * 0.7]); }
  }

  /** "Up they get": hand in hand out of the hay. They are FINE: nothing hurts. Then they look at each other, and laugh; and she puts his crown together again. */
  do_fine(step, t) {
    const up = this.sec(step.at.up), fine = this.sec(step.at.fine), l = this.sec(step.at.laugh), K = this.mends(step), [him, her] = this.both, P = this.props, rest = after(t, K + 4.0, 0.7), stand = after(t, up + 0.75, 0.3); this.play(t, [rest, rest]); this.free = [0.5, 0.5];
    this.looks[0].push(['other', during(t, -1, up + 0.4, 0.4)], ['child', stand * (1 - rest)], ['other', during(t, l - 0.1, l + 1.3, 0.3)], ['other', during(t, K - 0.2, K + 1.4, 0.3) * 0.9]); this.looks[1].push(['other', during(t, -1, up + 0.4, 0.4)], ['child', stand * (1 - rest)], ['other', during(t, l + 0.5, l + 1.9, 0.3)], [[-2.4, 1.0, -2.3], during(t, K + 0.1, K + 1.2, 0.3) * 0.6], ['other', during(t, K + 1.9, K + 3.1, 0.3)]);
    for (const w of [0, 1]) look(this.both[w], 'open', t > up + 0.3 && t < l - 0.2 ? 'smile' : 'laugh');
    const own = 1 - P.crown.hers, shown = during(t, fine - 0.15, fine + 0.75, 0.25), hold = 1 - after(t, K + 0.4, 0.2); this.shows(hold, Math.max(0.5 * during(t, up + 0.7, up + 1.5, 0.25), 0.85 * shown), 0.19 + 0.05 * shown); void own;
    // Up, with a hop at the end.
    this.jump(0, t, up + 1.35, 0.1, 0.36); this.jump(1, t, up + 1.3, 0.1, 0.36); this.hurrah(1, 1, t, during(t, up + 0.75, up + 1.6, 0.25));
    // FINE: arms wide, a turn this way and that; then off with the straw.
    if (shown > 0) for (const i of [0, 1]) { const q = i ? 1 : -1; palmTo(her, i, q * (her.wide + 0.27), her.torso * 0.86, 0.12, [q, 0.12, 0.3], [0, 1, 0.3], { much: shown, hold: 'give' }); } for (const w of [0, 1]) this.both[w].body.rotation.y += 0.3 * Math.sin((t - fine) * 5.5 + w) * during(t, fine - 0.1, fine + 1.2, 0.25);
    const wipes = during(t, fine + 0.7, Math.max(l, fine + 1.5), 0.22); if (wipes > 0) { const a = Math.sin(t * 15); palmTo(her, 1, her.wide * 0.6 + 0.03 * a, her.torso * (0.62 + 0.13 * a), her.front + 0.07, [-0.8, 0.25, 0.2], [0, 0, -1], { much: wipes, hold: 'flat' }); palmTo(her, 0, -her.wide * 1.05, her.torso * (0.3 - 0.12 * a), her.front + 0.05, [0.5, -0.8, 0.2], [0.3, 0, -1], { much: wipes, hold: 'flat' }); him.head.rotation.z += 0.16 * Math.sin(t * 16) * wipes; }
    // They look at each other: hay everywhere! And they laugh till they have to hold their sides.
    const laughs = during(t, l - 0.1, K + 0.1, 0.3); for (const w of [0, 1]) { const who = this.both[w]; this.shake(w, t, laughs); who.body.rotation.x += (0.13 + 0.1 * Math.sin((t - l) * 3.1 + w * 1.9)) * laughs; who.body.rotation.z += 0.05 * Math.sin((t - l) * 2.3 + w * 2) * laughs; this.jump(w, t, l + 0.75 + w * 0.42, 0.05, 0.3); } const points = during(t, l + 0.15, l + 1.2, 0.25); if (points > 0) { him.skull.updateWorldMatrix(true, false); A.set(0, him.R * 0.9, him.R * 0.4).applyMatrix4(him.skull.matrixWorld).sub(this.off); palmTo(her, 0, -(her.wide + 0.1), her.torso * (1.0 + 0.05 * Math.sin(t * 9)), 0.2, [-0.75, 0.6, 0.15], [0.2, 0.1, 1], { much: points, hold: 'one' }); }
    const sides = laughs * (1 - points); if (sides > 0) for (const i of [0, 1]) { const q = i ? 1 : -1; palmTo(her, i, q * her.wide * 0.62, her.torso * (0.34 + 0.1 * i), her.front + 0.055, [-q, 0.15, 0.1], [0, 0, -1], { much: sides * after(t, l + 0.9, 0.3), hold: 'flat' }); }
    // The crown: he gives her both pieces, she binds them with a flower, shows it, and puts it on his head.
    const has = during(t, K - 0.1, K + 2.3, 0.35), puts = during(t, K + 2.0, K + 3.15, 0.3), show = P.crown.show; if (has > 0) for (const i of [0, 1]) { const q = i ? 1 : -1; palmTo(her, i, q * mix(0.31, 0.262, P.crown.whole), her.torso * mix(0.46, 0.38, show), 0.27, [-q * 0.3, 0.75, 0.55], [-q, 0, 0.1], { much: has, hold: 'soft' }); }
    if (puts > 0) this.late.push(() => { const { at, wide } = this.crownAt(); this.hand(1, 1, [at.x + 0.93 * wide, at.y - 0.02, at.z + 0.38 * wide], [-0.55, 0.75, -0.15], [-0.75, 0, -0.5], { much: puts, hold: 'soft' }); this.hand(1, 0, [at.x + 0.86 * wide, at.y - 0.01, at.z - 0.55 * wide], [-0.6, 0.7, 0.2], [-0.5, 0, 0.8], { much: puts, hold: 'soft' }); }); him.hips.position.y -= 0.045 * puts; him.body.rotation.x += 0.05 * puts; him.body.rotation.z -= 0.1 * puts; her.body.rotation.z -= 0.09 * puts; // he bends to her, she keeps her head clear of his
    const joy = during(t, K + 3.05, K + 4.0, 0.25); this.hurrah(0, 0, t, joy); this.hurrah(0, 1, t, joy); this.clap(1, t, joy); this.jump(0, t, K + 3.55, 0.12, 0.4);
  }
}
