/**
 * Munna and his sister after the small cup has been given (angna-kids.js has who they are
 * and the first five steps). Munna leaps for joy, the cup slips and breaks; he sulks, with
 * folded arms and his lower lip out, and is won back bit by bit; new cups, claps, a hug,
 * milk; the dance round the lamp, where this time he CATCHES the cup; and good night under
 * the quilt.
 */
import { hops, on } from './angna-touch.js';
import { armBetween, fingers, palmAt, palmTo, turnHand, wave } from './jadu-folk.js';
import { look } from './sawan-kids.js';
import { skinAt } from './jadu-face.js';
import { Bachche } from './angna-kids.js';
import { LAND, breaks } from './angna-cups.js';
import { CLINK, DOWN, MEET, NIGHT, SEAT, STAND, at, calls, cheers, drinks, goes, keys, ringAt, seatOf, sulk, whole } from './angna-plot.js';
import { G, TAU, after, clamp01, during, mix, rock, smooth, three } from './angna-stuff.js';

const two = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), V = new THREE.Vector3();
/** So high at most is a hop that goes backwards. */
const BACK = 0.2;
/** Folded arms as his body sees them: left (tucked under) and right (over it, the hand on the other arm). */
const HANGS = new THREE.Vector3(0, -1, 0), FOLD = [{ elbow: [-0.172, 0.155, 0.08], wrist: [-0.045, 0.165, 0.132], along: [1, 0.03, -0.5], palm: [-0.45, 0, -1], hold: 'flat' }, { elbow: [0.17, 0.16, 0.1], wrist: [0.03, 0.198, 0.168], along: [-1, -0.02, -0.42], palm: [0.4, 0.1, -1], hold: 'soft' }];

export class Kinder extends Bachche {
  /* ---- where they are ---- */
  where(step, t) {
    const seat = [0, 1].map((w) => seatOf(SEAT, w)), sits = seat.map((s) => ({ ...s, y: G, perch: 1, seat: 0 })); this.night = 0;
    if (step.act === 'broke') { const B = breaks(step), d = DOWN, back = B.crack + 2.2; const s = seat[0], track = [[-9, s.x, s.z, G, s.turn], [0.22, s.x, s.z, G, s.turn], [0.62, d[0], d[1], G, 0.35, 0.16], [back, d[0], d[1], G, 0.2], [back + 0.5, s.x, s.z, G, s.turn, 0.2]]; sits[0] = { ...this.along(t, track), at: s, perch: Math.max(1 - after(t, 0.2, 0.3), after(t, back + 0.12, 0.38)), seat: 0 }; }
    if (['upset', 'fresh', 'claps', 'cheer'].includes(step.act)) sits[0].turn += this.yaw(step, t);
    if (step.act === 'night') { const e = 1; this.night = e; [0, 1].forEach((w) => { sits[w] = { ...seatOf(NIGHT, w), y: G, perch: 1, seat: 0 }; }); }
    if (step.act === 'all') {
      const A = whole(step), [m, h] = seat, M = STAND.munna, D = STAND.didi, over = [-1.12, -2.72], r1 = ringAt(1, 0, A.ring), r2 = ringAt(2, 0, A.ring), e1 = ringAt(1, 99, A.ring), e2 = ringAt(2, 99, A.ring), T0 = A.ring[0], T1 = A.ring[1], H = A.home, end = step.length;
      const munna = [[-9, m.x, m.z, G, m.turn], [0.2, m.x, m.z, G, m.turn], [0.62, DOWN[0], DOWN[1], G, 0.4, 0.14], [1.1, 0.13, -1.75, G, 0.4], [1.55, 0.14, -2.3, G, 0.1], [T0 - 0.3, r1.x, r1.z, G, 0.2], [T1, e1.x, e1.z, G, 0.2], [T1 + 0.05, e1.x, e1.z, G, 0.2], [T1 + 0.75, M[0], M[1], G, M[2]], [H + 0.95, M[0], M[1], G, M[2]], [H + 1.95, DOWN[0], DOWN[1], G, 0.2], [H + 2.08, DOWN[0], DOWN[1], G, 0.2], [H + 2.5, m.x, m.z, G, m.turn, 0.2]];
      const didi = [[-9, h.x, h.z, G, h.turn], [0.15, h.x, h.z, G, h.turn], [0.75, over[0], over[1], G, 0.4, 0.42], [0.85, over[0], over[1], G, 0.4], [T0 - 0.3, r2.x, r2.z, G, 0.3], [T1, e2.x, e2.z, G, 0.3], [T1 + 0.05, e2.x, e2.z, G, 0.3], [T1 + 1.1, D[0], D[1], G, D[2]], [H + 0.72, D[0], D[1], G, D[2]], [H + 1.85, -1.14, -1.46, G, 0.2], [H + 1.95, -1.14, -1.46, G, 0.2], [H + 2.38, h.x, h.z, G, h.turn, 0.2]];
      [[munna, 0, [0.2, 0.3], [H + 2.24, 0.26]], [didi, 1, [0.15, 0.4], [H + 2.12, 0.26]]].forEach(([track, w, up, down]) => { let p = this.along(t, track); if (t > T0 - 0.3 && t < T1) { const r = ringAt(w + 1, t, A.ring), to = Math.atan2(-this.set.position.x - r.x, 0.22 - r.z - this.off), side = Math.atan2(Math.sin(r.way - to), Math.cos(r.way - to)); const face = to + 1.15 * Math.sin(side), on = after(t, T0 - 0.3, 0.45) * (1 - after(t, T1 - 0.45, 0.45)), was = p.turn; p = { x: r.x, z: r.z, y: G, turn: was + Math.atan2(Math.sin(face - was), Math.cos(face - was)) * on, way: r.way, gone: r.gone, far: r.far, lead: 1 }; } sits[w] = { ...p, at: seat[w], perch: Math.max(1 - after(t, ...up), after(t, ...down)), seat: 0 }; }); this.last0 = end;
    }
    return sits;
  }
  /** Which foot goes first is said once: who runs straight ahead would else change feet in the middle of a step. */
  along(t, track) {
    const p = { lead: 1, ...super.along(t, track) }, n = track.findIndex(([at]) => at > t), to = track[n]; if (!p.hop || p.hop > BACK || !to) return p;
    return { ...p, turn: mix(track[n - 1][4], to[4], smooth(p.air)) }; // the little hop up on to the cot goes backwards: no turning round for it
  }
  place(w, p, t) { const { perch } = p; super.place(w, { ...p, perch: 0 }, t, true); if (perch > 0.001) this.perch(w, p.at ?? p, perch); }
  /** `e`: how far from standing (as it is now) to sitting on the edge of the cot. */
  perch(w, p, e = 1) {
    const who = this.both[w]; if (e >= 1) return super.perch(w, p); const g = who.group, was = { p: g.position.clone(), q: g.quaternion.clone(), feet: who.feet.map((f) => ({ ...f })), body: who.body.rotation.x }, arms = who.arms.map((a) => [a.shoulder.quaternion.clone(), a.elbow.quaternion.clone(), a.hand.quaternion.clone()]); super.perch(w, p); const k = smooth(e);
    g.position.lerpVectors(was.p, g.position, k); g.quaternion.copy(was.q.slerp(g.quaternion, k)); who.feet.forEach((f, i) => { for (const n of ['x', 'y', 'z', 'tip']) f[n] = mix(was.feet[i][n], f[n], k); }); who.body.rotation.x = mix(was.body, who.body.rotation.x, k); who.arms.forEach((a, i) => { a.shoulder.quaternion.copy(arms[i][0].slerp(a.shoulder.quaternion, k)); a.elbow.quaternion.copy(arms[i][1].slerp(a.elbow.quaternion, k)); a.hand.quaternion.copy(arms[i][2].slerp(a.hand.quaternion, k)); });
  }
  /** How far Munna is turned from how he sits: a turned back says it all. Each time a little less. */
  yaw(step, t) {
    if (step.act === 'upset') { const S = sulk(step); return keys(t, [[0, 0], [S.turns, -0.95, 0.5], [S.peep, -0.5, 0.45], [S.back, -0.95, 0.4], [S.funny + 0.7, -0.45, 0.6], [S.away1, -0.8, 0.45], [S.tickle + 0.5, -0.3, 0.7], [S.away2, -0.62, 0.45], [S.walks + 0.8, -0.3, 0.7], [S.away3 - 0.35, -0.42, 0.5]]); }
    if (step.act === 'fresh') { const C = calls(step); return keys(t, [[0, -0.42], [C.claps[0] + 0.1, -0.2, 0.4], [C.comes + 0.4, 0.05, 0.6], [C.here + 1.0, -0.4, 0.5], [C.here + 3.6, -0.1, 0.8]]); }
    if (step.act === 'claps') return keys(t, [[0, -0.1], [step.length - 1.6, -0.3, 0.6]]); const C = cheers(step); return keys(t, [[0, -0.3], [C.chin + 0.3, 0.0, 0.8], [C.laugh, 0.1, 0.5]]);
  }

  /** Touched: a look at the child, a hop and a laugh; touched again, one is tickled. Who sulks peeps; and then: no, no! */
  gaze(w, list = [], head) { const f = this.world.felt?.(w ? 'didi' : 'munna', this.i, this.t); super.gaze(w, f ? [...list, ...this.answer(w, f)] : list, head); }
  answer(w, f) {
    const who = this.both[w], { s } = f, e = on(f, 1.9), { act } = this.step, sulks = !w && ((act === 'broke' && this.t > breaks(this.step).slip) || ['upset', 'fresh', 'claps'].includes(act) || (act === 'cheer' && this.t < cheers(this.step).smile)), still = act === 'cup' || act === 'broke';
    if (sulks) { if (e > 0.3) look(who, f.odd ? 'open' : 'shut', 'pout'); who.body.position.y += 0.016 * e; if (f.odd) { who.body.rotation.y += 0.22 * e; this.late.push(() => { who.head.rotation.z += 0.1 * e; }); return [['child', e]]; } who.body.rotation.y -= 0.16 * e; this.late.push(() => { who.head.rotation.y += 0.2 * Math.sin(s * 11) * e; who.head.rotation.x -= 0.1 * e; }); return []; }
    if (e > 0.3) { if (f.odd) look(who, 'open', 'laugh'); else this.beams(w); } if (f.odd) { if (still) this.late.push(() => { who.head.rotation.z += 0.12 * Math.sin(s * 10) * e; }); else who.group.position.y += hops(s, 0.085); if (w) this.late.push(() => { who.head.rotation.y += 0.22 * Math.sin(s * 9) * e; }); return [['child', e]]; }
    this.shake(w, s, e); if (!still) { who.body.rotation.z += 0.075 * Math.sin(s * 14) * e; who.body.position.y += 0.012 * e; } this.late.push(() => { who.head.rotation.z -= 0.14 * e * (w ? -1 : 1) + 0.05 * Math.sin(s * 14) * e; }); return [['child', 0.6 * e]];
  }

  /* ---- what they can do ---- */
  /**
   * Arms folded, high and tight: the elbows stand out, one forearm lies over the other, the upper hand
   * holds the other arm, the lower one is tucked away under it; the shoulders are drawn up. His arms are
   * short and his hands large, so elbow and wrist are given here (FOLD) and not found by `palmTo`.
   */
  folds(w, e) {
    if (e <= 0) return; const who = this.both[w]; for (const a of who.arms) a.shoulder.position.y = a.high + 0.022 * smooth(clamp01(e));
    who.arms.forEach((arm, i) => { const F = FOLD[i], was = [arm.shoulder, arm.elbow, arm.hand].map((o) => o.quaternion.clone()), o = arm.shoulder.position, up = V.set(...F.elbow).sub(o).normalize(), fore = new THREE.Vector3(...F.wrist).sub(o).addScaledVector(up, -who.upper).normalize(); arm.shoulder.quaternion.setFromUnitVectors(HANGS, up); arm.elbow.quaternion.setFromUnitVectors(HANGS, fore.applyQuaternion(arm.shoulder.quaternion.clone().invert())); turnHand(who, i, F.along, F.palm); fingers(who, i, F.hold, e); if (e < 1) armBetween(arm, ...was, smooth(e)); });
    who.body.rotation.x += 0.02 * e;
  }
  /** The lower lip out. `k` under a half: he presses a smile away. */
  pouts(k, smile = 0) { const him = this.both[0]; if (smile > 0.5) look(him, 'open', 'soft', 'pout'); else if (k > 0.3) look(him, 'open', 'pout'); }
  /** A place of the set as the body of `w` sees it. */
  local(w, [x, y, z]) { const who = this.both[w]; who.body.updateWorldMatrix(true, false); const v = who.body.worldToLocal(new THREE.Vector3(x + this.set.position.x, y, z + this.off)); return [v.x, v.y, v.z]; }
  own(w, x, y, z) { const who = this.both[w]; who.body.updateWorldMatrix(true, false); V.set(x, y, z).applyMatrix4(who.body.matrixWorld); return [V.x - this.set.position.x, V.y, V.z - this.off]; }
  /** Where the mouth is, `out` before it, in the set. */
  lips(w, out = 0) { const who = this.both[w], f = who.face.f, R = who.R; who.skull.updateWorldMatrix(true, false); V.set(0, f.mouthY * R, skinAt(f, 0, f.mouthY) * R + out).applyMatrix4(who.skull.matrixWorld); return [V.x - this.set.position.x, V.y, V.z - this.off]; }
  /** Both hands round a cup whose middle is at `p` of the set; `r`: how wide it is. */
  grasp(w, p, e, tip = 0, r = 0.082) { if (e <= 0) return; const who = this.both[w], [x, y, z] = this.local(w, p); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, x + s * r, y - 0.004, z + 0.01, [-s * 0.3, 0.42 + tip, 1], [-s, 0.1, 0.05], { much: e, hold: 'glass', along: 0.55, off: 0.004 }); } }
  /** An arm round the one beside. */
  round(w, i, p, e, f, n) { if (e <= 0) return; palmAt(this.both[w], i, p[0] + this.set.position.x, p[1], p[2] + this.off, f, n, { much: e, hold: 'flat', along: 0.5 }); }
  /** Who sulks does not sing. */
  sing(step, t) { const him = this.both[0].face, cup = step.act === 'broke' ? t > breaks(step).slip : ['upset', 'fresh', 'claps', 'cheer'].includes(step.act), was = cup ? { ...him.want } : null; super.sing(step, t); if (was) Object.assign(him.want, was); }
  hurrah(w, i, t, e, high = 1.28) { if (e <= 0) return; const who = this.both[w], s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.17 + 0.02 * Math.sin(t * 8 + i)), who.torso * high, 0.1, [s * 0.5, 1, 0.1], [0, 0.05, 1], { much: e, hold: 'open' }); }

  /* ---- the acts ---- */
  /** Hop, hop: look what I have! And then it is gone out of his hand. */
  do_broke(step, t) {
    const [him, her] = this.both, B = breaks(step), M = step.means?.[this.lang], glad = 1 - after(t, B.slip + 0.05, 0.15), T = him.torso, back = B.crack + 2.2, tells = M ? M[0] : B.crack + 2.3; for (const [land, high] of [[1.1, 0.1], [1.62, 0.12], [B.slip + 0.1, 0.13]]) this.jump(0, t, land, high, 0.42);
    // One hand holds it high beside him; it slips; both hands catch at the air, and stay so.
    const up = after(t, 0.45, 0.4), drop = after(t, B.slip, 0.18), cup = two([0, T * 0.62, him.front + 0.15], [him.wide + 0.15, T * 1.12, 0.16], up), held = 1 - drop; palmTo(him, 0, cup[0] - 0.062, cup[1], cup[2], [0.25, 0.42, 1], [1, 0.1, 0.05], { much: held * (1 - up), hold: 'glass', along: 0.55, off: 0.004 }); palmTo(him, 1, cup[0] + 0.062, cup[1], cup[2], [mix(-0.25, 0.1, up), 0.55, 1], [-1, 0.1, 0.05], { much: held, hold: 'glass', along: 0.55, off: 0.004 }); this.hurrah(0, 0, t, during(t, 0.7, B.slip + 0.1, 0.3));
    him.body.updateWorldMatrix(true, false); this.hold = this.own(0, cup[0], cup[1] + 0.045, cup[2]); this.cup = t < B.slip ? { at: this.hold, tilt: 0 } : null; const grab = during(t, B.slip + 0.05, B.crack + 0.5, 0.16), stiff = during(t, B.crack - 0.05, B.crack + 2.1, 0.25); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(him, i, s * 0.1 + 0.12, T * 1.0, 0.29, [0.5, 0.3, 1], [-s * 0.7, 0.4, 0.2], { much: grab, hold: 'open' }); } this.oh(0, stiff * 0.92);
    const e = clamp01((t - B.slip) / (B.crack - B.slip)), way = [mix(this.hold[0], LAND[0], e), mix(1.4, 0.05, e * e), mix(this.hold[2], LAND[2], e) + this.off], see = after(t, B.slip, 0.12) * (1 - after(t, back + 0.6, 0.4)); if (glad > 0.5) { this.laugh(0); this.laugh(1); } else if (t < back - 0.3) for (const who of this.both) look(who, 'wide', t < B.crack ? 'oh' : 'gasp'); else { look(him, 'open', 'sad'); look(her, 'open', 'worry'); }
    this.looks[0].push(['child', glad * during(t, 0.6, B.slip, 0.3)], [way, see], ['child', during(t, back + 1.9, back + 3.1, 0.4)], [[LAND[0], 0.05, LAND[2] + this.off], 0.8 * during(t, back + 0.4, back + 2.0, 0.4)]); this.looks[1].push(['other', glad], [way, see]);
    // She claps with him; then her hands fly to her cheeks; then she puts an arm round him.
    this.claps(1, during(t, 0.25, B.slip + 0.05, 0.3)); this.cheeks(1, during(t, B.slip + 0.3, B.crack + 2.3, 0.45)); this.bounce(1, glad); const near = after(t, back + 0.5, 0.6); her.body.rotation.z -= 0.13 * near; her.body.rotation.y += 0.3 * near; this.looks[1].push(['other', near]); this.late.push(() => { const h = this.world.skull(0); this.round(1, 1, [h[0] - 0.1, h[1] - 0.36, h[2] - 0.1], near, [0.7, -0.1, 0.7], [0.25, -0.5, 0.8]); });
    him.body.rotation.x += 0.08 * near; him.head.rotation.x += 0.12 * near; him.body.position.y += 0.004 * Math.sin(t * 15) * during(t, tells + 0.8, tells + 2.2, 0.3);
  }
  /** Hmph. */
  do_upset(step, t) {
    const [him, her] = this.both, S = sulk(step), c = this.clock, cross = after(t, S.turns - 0.1, 0.5); this.folds(0, cross); this.pouts(cross); if (cross < 0.3) look(him, 'open', 'sad'); const breath = Math.sin(c * 2.6); him.body.position.y += 0.006 * breath * cross; him.head.rotation.x += 0.07 * cross; him.body.rotation.z += 0.04 * keys(t, [[0, 0], [S.turns, 1], [S.funny + 0.7, 0], [S.away1, 1], [S.tickle + 0.5, -0.6], [S.away2, 1], [S.walks + 1, 0], [S.away3, 0.6]], 0.4);
    // Where he looks: away; over his shoulder, and quickly away; at the funny face; at the tickling hand; at her fingers.
    const m = this.world.mama(), M0 = [m[0], m[1], m[2] + this.off], aside = [-1.5, 0.75, -0.2], peep = Math.max(during(t, S.peep, S.back + 0.1, 0.3), during(t, S.funny + 0.7, S.away1 + 0.1, 0.35), during(t, S.tickle + 0.2, S.away2 + 0.1, 0.35)), you = after(t, S.asks - 0.6, 0.6); this.looks[0].push([aside, cross], [M0, peep]); this.looks[1].push(['child', 0]);
    // The smile wants out; he presses it back.
    const funny = during(t, S.funny + 1.6, S.away1 + 0.15, 0.2), tick = during(t, S.tickle + 0.6, S.away2 + 0.15, 0.2), walk = during(t, S.walks + 1.3, S.away3 - 0.2, 0.2); if (funny > 0.5 && Math.sin(t * 3) > -0.2) this.pouts(1, 1); if (tick > 0.5) { if (Math.sin(t * 2.4) > 0.1) this.beams(0, 'smile'); else this.pouts(1, 1); } if (walk > 0.5 && Math.sin(t * 2.2) > 0) this.pouts(1, 1); him.body.rotation.z += 0.09 * Math.sin(t * 11) * tick; him.body.position.y += 0.01 * Math.abs(Math.sin(t * 9)) * tick; him.body.rotation.y += 0.12 * tick; for (const f of him.feet) f.z += 0.03 * Math.sin(t * 10) * tick;
    // One foot kicks the air when he is alone with himself.
    him.feet[1].z += 0.05 * Math.max(0, Math.sin(t * 4.2)) * cross * (1 - peep); const more = t > S.asks ? during(c % 8, 0.3, 2.4, 0.4) : 0; this.looks[0].push(['child', you * 0.9], [M0, you * more]); him.head.rotation.z += 0.06 * you * Math.sin(c * 0.8);
    // His sister: what now, uncle? She laughs at the face; then her two fingers walk up his arm.
    this.looks[1].push([M0, Math.max(during(t, S.back + 0.2, S.tells + 1.4, 0.35), during(t, S.funny - 0.2, S.away1, 0.4))], ['other', Math.max(during(t, 0.3, S.back, 0.3), during(t, S.away1, S.asks, 0.4))], ['child', during(t, S.tells + 1.5, S.tells + 2.9, 0.35)]); look(her, 'open', t < S.tells + 1.5 ? 'worry' : 'smile'); const shrug = during(t, S.back + 0.5, S.tells + 1.6, 0.4); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(her, i, s * (her.wide + 0.13), her.torso * 0.62, 0.22, [s * 0.5, 0.15, 0.9], [0, 1, 0.15], { much: shrug, hold: 'give' }); } her.body.position.y += 0.012 * shrug;
    if ((t > S.funny + 0.8 && t < S.away1) || (t > S.tickle + 0.4 && t < S.away2)) this.laugh(1); this.claps(1, during(t, S.funny + 1.2, S.away1 + 0.1, 0.35)); const w = during(t, S.walks, S.away3 + 0.1, 0.45), climb = clamp01((t - S.walks - 0.5) / (S.away3 - S.walks - 1.3)), hop = Math.abs(Math.sin(climb * Math.PI * 6)); her.body.rotation.z -= 0.16 * w; her.body.rotation.y += 0.35 * w; if (w > 0.4) look(her, 'open', 'smile'); this.late.push(() => { const h = this.world.skull(0), p = [h[0] - 0.19 - 0.03 * (1 - climb), h[1] - mix(0.5, 0.27, climb) + 0.03 * hop, h[2] + mix(0.2, 0.06, climb)]; this.round(1, 1, p, w, [0.75, -0.45, 0.35], [0.1, -0.8, 0.5]); });
    this.cheeks(1, during(t, S.asks + 0.4, S.asks + 3.4, 0.55)); this.looks[1].push(['child', during(c % 7, 0, 3.4, 0.4) * you], ['other', during(c % 7, 3.6, 6.6, 0.4) * you]); her.body.rotation.z += 0.03 * rock(this.b);
  }
  /** Something shines in the sky. He would so like to look; so he looks. */
  do_fresh(step, t) {
    const [him, her] = this.both, C = calls(step), c = this.clock, M = step.means?.[this.lang], p = this.world.cloud?.() ?? [0.2, 3, -4], P0 = [p[0], p[1] + 0.12, p[2] + this.off], sees = during(t, C.comes + 0.1, C.here + 1.0, 0.35), later = after(t, C.here + 3.4, 0.6), cross = 1 - during(t, C.comes + 0.7, C.here + 1.1, 0.5); this.folds(0, cross); this.pouts(1); him.head.rotation.x += 0.05 * cross; him.body.position.y += 0.005 * Math.sin(c * 2.6);
    const hears = during(t, C.claps[0] - 0.1, C.comes + 0.2, 0.3); this.looks[0].push([[-1.4, 0.8, 0], 1 - Math.max(hears, sees)], ['mama', 0], [P0, sees]); if (sees > 0.45) look(him, 'wide', t < C.here - 0.3 ? 'gasp' : 'oh'); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(him, i, s * 0.13 + 0.03, him.torso * 0.8, 0.24, [s * 0.1, 0.8, 0.6], [-s * 0.5, 0.2, 0.7], { much: 1 - cross, hold: 'open' }); }
    // He counts them, only with his eyes; and each time he is caught he looks away.
    const n = Math.floor((c % 6) / 1.1), one = [p[0] + ((n % 3) - 1) * 0.27, p[1] + 0.12, p[2] + this.off]; this.looks[0].push([one, later * during(c % 6, 0, 3.4, 0.3)], ['child', later * during(c % 6, 4.2, 5.7, 0.3)]); if (later > 0.5 && c % 6 < 3.3) this.pouts(1, 1);
    look(her, 'open', 'worry'); this.looks[1].push(['other', 1 - after(t, C.claps[0] - 0.2, 0.3)], [P0, Math.max(during(t, C.comes, C.here + 0.6, 0.35), 0.7 * during(t, C.here + 2.6, C.here + 5.4, 0.4))], ['other', during(t, C.here + 0.6, C.here + 2.4, 0.35)], ['child', during(t, C.here + 5.5, C.here + 7, 0.35)]); this.shows(1, 1, P0.map((v, i) => (i === 2 ? v - this.off : v)), during(t, C.comes + 0.25, C.here - 0.3, 0.35), 'one', 0.55); this.claps(1, during(t, C.here - 0.1, C.here + 2.0, 0.35)); this.bounce(1, during(t, C.here - 0.1, C.here + 2.0, 0.35)); if (t > C.comes + 0.3) this.laugh(1); if (sees > 0.4 && t < C.here - 0.6) look(her, 'wide', 'laugh');
    const tells = M ? M[1] + 0.7 : C.here + 2.2; this.shows(1, 1, [p[0] - 0.27, p[1] + 0.2, p[2]], during(t, tells, tells + 2.4, 0.4), 'give'); her.body.rotation.z += 0.05 * rock(this.b); const J = c % 10, on = after(t, tells + 2.6, 0.5); this.claps(1, on * during(J, 0.5, 3.2, 0.4)); this.cheeks(1, on * during(J, 4.4, 7.4, 0.55)); this.looks[1].push(['child', on * during(J, 0.2, 2.6, 0.4)], ['other', on * during(J, 7.4, 9.4, 0.4)]);
  }
  /** She claps; his foot begins, then a finger, then both hands; then he remembers that he is cross. */
  do_claps(step, t) {
    const [him, her] = this.both, c = this.clock, end = step.length, B = (n) => at(step, n), taps = during(t, B(1), B(5), 0.5), joins = during(t, B(6), end - 1.5, 0.5), q = three(this.b, 0.6); this.claps(1, after(t, 0.15, 0.4) * (1 - after(t, end - 0.7, 0.6))); this.bounce(1, 1); this.laugh(1); this.looks[1].push(['child', during(t, 0.4, 2.6, 0.35)], ['other', during(t, 3.4, 7.0, 0.35)], ['child', during(t, 7.6, 9.6, 0.35)]);
    this.folds(0, 1 - joins); him.feet[1].tip -= 0.45 * q * Math.max(taps, joins); him.feet[0].tip -= 0.3 * three(this.b + 0.5, 0) * joins; him.arms[1].digits.forEach(({ root }, f) => { root.rotation.x -= 0.5 * q * during(t, B(2.5), B(6), 0.4) * (f > 0 ? 1 : 0); }); this.claps(0, joins); him.body.rotation.z += 0.05 * rock(this.b) * Math.max(0.5 * taps, joins); him.head.rotation.x += 0.05 * q * Math.max(taps, joins); this.bounce(0, joins * 0.8);
    this.pouts(1, t > B(2) ? 1 : 0); if (joins > 0.5 && t > B(7)) { if (t < end - 2.4) this.laugh(0); else look(him, 'wide', 'oh'); } const p = this.world.cloud?.() ?? [0.2, 0.7, -1.7], P0 = [p[0], p[1] + 0.15, p[2] + this.off]; this.looks[0].push([P0, during(t, 0.4, B(3), 0.4)], ['other', during(t, B(3.4), B(5), 0.4)], ['child', during(t, B(7.4), end - 1.8, 0.4)], ['child', 0], [[-1.2, 0.8, 0], after(t, end - 1.5, 0.5)]); void c;
  }
  /** Her finger lifts his chin; there is the smile, first in the eyes; then he laughs; and is in his uncle's arms. */
  do_cheer(step, t) {
    const [him, her] = this.both, C = cheers(step), low = 1 - after(t, C.chin + 0.25, 0.9), hug = after(t, C.hug, 0.75) * (1 - after(t, C.lets, 0.5)), chin = during(t, C.chin - 0.5, C.laugh - 0.2, 0.55), c = this.clock; this.folds(0, 1 - after(t, C.smile - 0.2, 0.7)); him.head.rotation.x += 0.3 * low; look(him, 'open', t < C.chin + 0.4 ? 'sad' : 'soft'); if (t > C.smile) look(him, 'open', 'smile'); if (t > C.laugh) this.laugh(0);
    const m = this.world.mama(), M0 = [m[0], m[1], m[2] + this.off]; this.looks[0].push([[-0.5, 0.2, -0.9], low], ['other', during(t, C.chin + 0.3, C.smile + 0.2, 0.4)], [M0, during(t, C.smile + 0.2, C.hug + 0.6, 0.4)], ['child', Math.max(hug, during(t, C.lets - 1.7, C.lets + 1, 0.4))]); // in his arms he shows his face to the child
    her.body.rotation.z -= 0.14 * chin; her.body.rotation.y += 0.32 * chin; this.looks[1].push(['other', during(t, 0.2, C.hug, 0.4)], ['child', during(t, C.lets - 1.6, C.lets + 1, 0.4)]); look(her, 'open', t < C.smile ? 'soft' : 'laugh'); this.late.push(() => { const h = this.world.skull(0), R = him.R; this.round(1, 1, [h[0] - 0.05, h[1] - R * 1.06, h[2] + R * 0.62], chin, [0.75, 0.5, -0.25], [0.35, 0.85, -0.3]); });
    this.claps(1, during(t, C.laugh - 0.1, C.hug + 0.25, 0.3));
    // The hug: he throws himself to the right and lies in the white silk; she comes from behind him.
    if (hug > 0) { him.body.rotation.z -= (0.27 + 0.05 * Math.sin((t - C.hug) * 1.7)) * hug; him.body.rotation.y += 0.4 * hug; him.head.rotation.z -= 0.2 * hug; him.group.position.y += 0.03 * hug; const shut = t > C.hug + 0.9 && t < C.lets - 1.6; if (shut) this.beams(0, 'smile'); this.late.push(() => { for (const i of [0, 1]) this.round(0, i, [m[0] - 0.12 + 0.12 * i, i ? 0.93 : 0.74, m[2] + 0.32], hug, [0.8, 0.35, 0.3], [0.3, 0, -1]); const h = this.world.skull(0); this.round(1, 1, [h[0] - 0.02, h[1] - 0.33, h[2] + 0.17], hug, [0.95, 0.05, 0.1], [0, 0, -1]); this.round(1, 0, [h[0] - 0.19, h[1] - 0.4, h[2] + 0.12], hug, [0.7, 0.3, 0.5], [0.8, 0, -0.5]); }); her.body.rotation.z -= 0.3 * hug; her.body.rotation.y += 0.3 * hug; her.group.position.x += 0.1 * hug; her.head.rotation.z -= 0.12 * hug; if (t > C.hug + 1.2 && t < C.lets - 1.9) this.beams(1); }
    void c;
  }
  /** One for each. Clink; a long drink; and three white moustaches. */
  do_milk(step, t) {
    const D = drinks(step), c = this.clock, has = during(t, D.take + 0.3, step.length - 1.05, 0.45), raise = during(t, D.raise, D.clink + 0.35, 0.45), sips = [during(t, D.sip, D.down, 0.5), during(t, D.sip + 0.12, D.down + 0.15, 0.5)], again = [during(t, D.again + 1.6, D.again + 3.4, 0.5), during(t, D.again + 4.2, D.again + 5.9, 0.5)], laughs = during(t, D.laugh - 0.1, D.laugh + 3.4, 0.35), late = after(t, D.laugh + 3.6, 0.6); this.gulps = [0, 1].map((w) => ({ at: null, tilt: 0 }));
    this.both.forEach((who, w) => {
      const sip = Math.max(sips[w], again[w]), tap = clamp01(Math.abs((t - D.clink) / 0.12)), T = who.torso; who.body.rotation.z += 0.045 * rock(this.b, 0.15 * w); who.body.rotation.y += (w ? 0.3 : -0.1) * raise; who.body.rotation.x += 0.12 * raise * (w ? 1.6 : 0.4) - 0.04 * sip; if (w) { who.group.position.x += 0.16 * raise; who.body.rotation.z -= 0.16 * raise; } this.laugh(w); if (sip > 0.35) this.beams(w, 'smile'); if (t > D.down - 0.1 && t < D.laugh - 0.1) look(who, 'wide', 'oh');
      this.late.push(() => { const rest = this.own(w, 0.0, T * 0.62 + 0.008 * Math.sin(c * 2 + w), who.front + 0.185), meet = [CLINK[0] - (w ? 0.175 + 0.03 * tap : 0), CLINK[1] + (w ? 0.02 : 0), CLINK[2] - (w ? 0.02 : 0)], mouth = this.lips(w, 0.092), near = two(two(rest, meet, raise), [mouth[0], mouth[1] - 0.062, mouth[2]], sip); this.gulps[w] = { at: near, tilt: 0.8 * sip }; this.grasp(w, near, has, 0.35 * sip); });
      who.head.rotation.x -= 0.1 * sip;
    });
    const m = this.world.mama(), M0 = [m[0], m[1], m[2] + this.off], J = c % 9; this.looks[0].push([M0, Math.max(during(t, 0.6, D.raise, 0.3), during(t, D.laugh + 0.1, D.laugh + 1.6, 0.3))], ['other', during(t, D.laugh + 1.7, D.laugh + 3.0, 0.3)], ['child', Math.max(during(t, D.down - 0.1, D.laugh + 0.1, 0.25), late * during(J, 0.2, 3.4, 0.4))], ['other', late * during(J, 3.7, 5.8, 0.4)]); this.looks[1].push(['other', Math.max(during(t, D.laugh, D.laugh + 1.4, 0.3), late * during(J, 0.4, 2.6, 0.4))], [M0, Math.max(during(t, D.laugh + 1.5, D.laugh + 2.8, 0.3), late * during(J, 2.9, 5.0, 0.4))], ['child', Math.max(during(t, D.down, D.laugh, 0.25), late * during(J, 5.3, 8.6, 0.4))]); this.shake(0, t, laughs); this.shake(1, t + 0.2, laughs);
  }
  /** The whole poem: from the cot to the lamp, round it, and line by line. */
  do_all(step, t) {
    const [him, her] = this.both, A = whole(step), L = A.L, c = this.clock, w = (n, q) => L[n].words[q][0], e = (n, a = 0.3, b = 0.08) => during(t, L[n].from - a, L[n].to + b, 0.36), m = this.world.mama(), M0 = [m[0], m[1], m[2] + this.off]; for (const n of [0, 1]) { this.laugh(n); this.looks[n].push(['child', 0.8]); }
    const dance = during(t, A.ring[0] - 0.2, A.ring[1] + 0.1, 0.4), sings = after(t, A.ring[1] + 0.6, 0.4) * (1 - after(t, A.home, 0.4)); for (const n of [0, 1]) for (const i of [0, 1]) this.hurrah(n, i, t, dance * (0.75 + 0.25 * rock(this.b, i)), 0.86); /* hands like wings, under the chins: so they hide nobody */ this.both.forEach((who, n) => { who.body.rotation.z += 0.06 * rock(this.b, 0.12 * n) * sings; who.head.rotation.z += 0.05 * rock(this.b, 0.2 + 0.12 * n) * sings; who.hips.position.y -= 0.018 * three(this.b - 0.05 * n, 0.3) * sings; });
    // Far, far: arms to the sky. Stir, stir. So big a plate. For me?
    const far = e(0); this.shows(0, 1, [1.8, 5.2, -9], far, 'one', 0.7); this.shows(1, 1, [1.8, 5.2, -9], during(t, w(0, 1), L[0].to + 0.1, 0.36), 'one', 0.85); for (const n of [0, 1]) this.looks[n].push([[1.6, 3.6, -7], 0.6 * during(t, w(0, 2) - 0.2, L[0].to, 0.3)]);
    const cook = e(1), st = TAU * this.b; this.both.forEach((who, n) => { palmTo(who, 1, 0.04 + 0.06 * Math.cos(st + n), who.torso * 0.72, who.front + 0.17 + 0.05 * Math.sin(st + n), [-0.5, -0.3, 0.8], [-0.5, -0.7, 0], { much: cook, hold: 'stick' }); palmTo(who, 0, -0.1, who.torso * 0.45, who.front + 0.14, [0.6, 0.1, 0.8], [0.1, 1, 0], { much: cook, hold: 'give' }); });
    const plate = e(2); this.both.forEach((who, n) => { const grow = after(t, w(2, 2) - 0.15, 0.3); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * mix(0.12, who.wide + 0.2, grow), who.torso * mix(0.7, 0.86, grow), 0.24, [s * 0.4, 0.25, 0.9], [-s * 0.5, 0.75, 0.1], { much: plate, hold: 'give' }); } this.looks[n].push([M0, plate * (n ? 0.5 : 0.7)]); }); if (plate > 0.4 && t > w(2, 2) - 0.1) for (const who of this.both) look(who, 'wide', 'gasp');
    // The cup: he gets it; it slips; up it goes; and he has it! He holds it tight.
    const T = him.torso, asks = during(t, w(3, 0) - 0.15, A.gives + 0.3, 0.35), own = after(t, A.gives - 0.05, 0.25), slip = during(t, A.slip, A.catches - 0.02, 0.12), tight = after(t, A.catches - 0.15, 0.14), gone = after(t, A.comes + 0.5, 0.4), chest = [0.0, T * 0.6, him.front + 0.145], high = [0.03, T * 1.12, him.front + 0.19], cup = two(two(chest, high, during(t, A.gives + 0.2, A.catches + 0.5, 0.4)), chest, during(t, A.catches + 0.45, 99, 0.5)); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(him, i, s * mix(0.05, 0.064, own), cup[1] - 0.03 * (1 - own), cup[2], [s * mix(0.14, -0.25, own), mix(0.12, 0.42, own), 1], [mix(-s * 0.35, -s, own), mix(1, 0.1, own), 0.05], { much: Math.max(asks, own) * (1 - gone), hold: own > 0.5 ? 'glass' : 'give', along: 0.55, off: 0.004 * own }); }
    him.body.updateWorldMatrix(true, false); this.hold = this.own(0, cup[0], cup[1] + 0.045, cup[2]); { const u = clamp01((t - A.slip) / (A.catches - A.slip)), fly = u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0; this.cup = t >= A.gives && t < A.comes + 0.62 ? { at: [this.hold[0] + (u < 0.5 ? 0.19 : 0.1) * Math.abs(Math.sin(TAU * u)) ** 0.7 * (fly > 0) - 0.04 * fly /* past his cheek, not over his eyes, and high over his own head */, this.hold[1] + 0.71 * fly, this.hold[2] + 0.06 * fly], tilt: 0, turn: TAU * 2 * smooth(u), big: 1 - after(t, A.comes + 0.4, 0.22) } : null; this.flies = fly; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(him, i, s * 0.13, T * 1.18 + 0.03 * Math.sin(t * 15 + i), 0.26, [s * 0.1, 0.8, 0.5], [-s * 0.4, 0.6, 0.5], { much: slip, hold: 'open' }); } const a = [this.cup?.at[0] ?? 0, (this.cup?.at[1] ?? 1) + 0.05, (this.cup?.at[2] ?? 0) + this.off]; this.looks[0].push([a, Math.max(slip, asks * 0.5)]); this.looks[1].push([a, slip], ['other', asks * 0.8]); }
    if (slip > 0.4) for (const who of this.both) look(who, 'wide', 'gasp'); this.jump(0, t, A.catches + 0.26, 0.09, 0.42); const joy = during(t, A.catches, L[5].from + 0.1, 0.25); this.jump(1, t, A.catches + 0.6, 0.1, 0.4); this.claps(1, joy); if (joy > 0.3) for (const n of [0, 1]) { this.laugh(n); this.looks[n].push(['child', joy]); }
    // "And Munna got upset": he plays it, with the cup held tight, and his own smile gives him away.
    const cross = during(t, L[5].from + 0.05, A.quiet[1] - 0.9, 0.45), peep = during(t, A.quiet[0] - 0.2, A.quiet[0] + 1.3, 0.3), kind = during(t, A.quiet[0] + 1.4, A.quiet[1] + 0.2, 0.4); him.body.rotation.y -= 0.42 * cross * (1 - 0.6 * peep); him.head.rotation.x -= 0.1 * cross; this.looks[0].push([[-1.3, 1.0, 0], cross * (1 - peep)], [M0, peep]); if (cross > 0.5) { if (t < A.quiet[0]) look(him, 'open', 'pout'); else this.pouts(1, 1); } if (kind > 0.3) this.laugh(0); this.looks[0].push([M0, kind]); this.looks[1].push(['other', during(t, L[5].from, A.quiet[1], 0.4)]); if (cross > 0.4) look(her, 'open', 'soft'); her.body.rotation.z -= 0.09 * during(t, L[5].from + 0.3, A.quiet[1], 0.5); this.shows(1, 1, [this.hold[0] - 0.13, this.hold[1] + 0.17, this.hold[2] - 0.06], 0.75 * during(t, L[5].from + 0.5, A.quiet[1] - 0.3, 0.45), 'give');
    // New cups: there! Claps. The bow: he laughs and shakes his head, no more. Milk for all.
    const p = this.world.cloud?.() ?? [0.2, 3, -4], P0 = [p[0], p[1] + 0.12, p[2] + this.off], fresh = during(t, A.comes + 0.3, A.here + 0.8, 0.35); for (const n of [0, 1]) this.looks[n].push([P0, fresh]); this.shows(1, 1, p, during(t, A.comes + 0.4, A.here + 0.6, 0.35), 'one', 0.5); /* he stretches both hands out low: before his face they would hide it */ for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(him, i, s * (him.wide + 0.08), T * 0.8, 0.26, [s * 0.35, 0.35, 0.9], [-s * 0.3, 0.9, 0.1], { much: during(t, A.comes + 0.9, A.here + 0.6, 0.35), hold: 'give' }); } if (fresh > 0.5 && t < A.here) for (const who of this.both) look(who, 'wide', 'laugh'); this.claps(0, e(7)); this.claps(1, e(7)); for (const n of [0, 1]) this.bounce(n, 0);
    const bow = e(8, 0.25, 0.0); this.shows(1, 1, [this.hold[0], this.hold[1] + 0.25, this.hold[2]], bow * 0.8, 'give'); this.looks[1].push(['other', bow]); for (const i of [0, 1]) this.hurrah(0, i, t, during(t, w(8, 2) - 0.1, L[8].to, 0.3)); this.looks[0].push([M0, 0.8 * during(t, L[8].from, w(8, 2) + 0.4, 0.3)]);
    // Milk.
    const has = during(t, A.takes + 0.3, A.home + 0.35, 0.4), raise = during(t, A.takes + 0.6, A.sip - 0.1, 0.4), sip = during(t, A.sip, A.sip + 1.0, 0.3), cheer = during(t, A.chord - 0.3, A.ends + 0.1, 0.35); this.gulps = [{}, {}]; if (has > 0) this.both.forEach((who, n) => { const tap = clamp01(Math.abs((t - A.clink) / 0.12)); if (sip > 0.35) this.beams(n, 'smile'); this.late.push(() => { const rest = this.own(n, 0, who.torso * 0.62, who.front + 0.185), meet = [MEET[n + 1][0] - 0.03 * tap * n, MEET[n + 1][1], MEET[n + 1][2]], up = this.own(n, 0.0, who.torso * 1.02, who.front + 0.24), mouth = this.lips(n, 0.092), q = two(two(two(rest, meet, raise), [mouth[0], mouth[1] - 0.062, mouth[2]], sip), up, cheer); this.gulps[n] = { at: q, tilt: 0.8 * sip }; this.grasp(n, q, has, 0.35 * sip); }); });
    this.jump(0, t, A.chord + 0.1, 0.12, 0.45); this.jump(1, t, A.chord + 0.18, 0.1, 0.45); this.jump(0, t, A.chord + 1.3, 0.08, 0.42); for (const n of [0, 1]) { this.looks[n].push(['child', cheer]); wave(this.both[n], n ? 0 : 1, c + n, during(t, A.home + 2.6, step.length + 2, 0.4)); } void tight;
  }
  /** Under one quilt. They wave as long as they can see him; he winks; their eyes fall shut. */
  do_night(step, t) {
    const [him, her] = this.both, N = goes(step, this.lang), c = this.clock, sleep = after(t, N.sleep + 0.1, 1.1), m = this.world.mama(), M0 = [m[0], m[1], m[2] + this.off], hi = [during(t, 0.9, N.wink + 0.2, 0.5), during(t, 1.2, N.wink - 0.3, 0.5)];
    this.both.forEach((who, w) => { for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * 0.075, who.torso * (w ? 0.93 : 0.96), who.front + 0.105, [-s * 0.55, 0.12, 0.35], [0, -0.75, -0.6], { much: after(t, 0.5, 0.6), hold: 'soft', along: 0.6 }); } who.body.rotation.z += (w ? -0.05 : 0.05) + 0.03 * rock(c / 1.8, w * 0.3) * (1 - sleep) + (w ? -0.05 : 0.02) * sleep; who.body.rotation.x -= 0.04; who.head.rotation.z += (w ? -0.14 : 0.12) * sleep; /* head to head, but his hair not over her cheek */ who.head.rotation.x += 0.13 * sleep + 0.012 * Math.sin(c * 1.4) * sleep; });
    wave(him, 1, t, hi[0]); wave(her, 0, t * 0.92 + 0.8, hi[1]); for (const w of [0, 1]) { this.laugh(w); this.looks[w].push([M0, 1], ['child', during(t, N.bye - 0.4, N.bye + 0.9, 0.35)]); } if (t > N.wink + 0.3) for (const who of this.both) look(who, 'open', 'soft'); const yawn = during(t, N.wink + 0.7, N.wink + 1.7, 0.3); if (yawn > 0.3) look(him, 'shut', 'yawn'); if (sleep > 0.25) look(her, 'shut', 'soft'); if (sleep > 0.12 && yawn < 0.3) look(him, 'shut', 'soft'); this.looks[0].push(['child', sleep]); this.looks[1].push(['child', sleep]);
  }
}
