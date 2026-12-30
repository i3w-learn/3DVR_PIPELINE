/**
 * Little Munna, four, and his sister, seven. They sit on the edge of the string cot
 * with bare feet and live through the poem: they point at the moon, cannot believe
 * their eyes when he comes, smell the puas, and Munna gets his small cup.
 *
 * What arms, feet and faces can do comes from sawan-kids.js and sawan-acts.js; here is
 * who they are, how they sit and what they do on each word. Between the acts they
 * keep time, look at each other and at Mama; never both the same.
 */
import { armTo, fingers, namaste, onChest, palmTo, wave } from './jadu-folk.js';
import { after, during, look } from './sawan-kids.js';
import { Players } from './sawan-acts.js';
import { flight, fold } from './angna-acts.js';
import { COT, PAN, onCot } from './angna-things.js';
import { FAR, TAU, mix, rock, smooth, three } from './angna-stuff.js';

const FOLK = [
  { pieces: 0.58, leg: 0.345, torso: 0.325, head: 0.222, wide: 0.126, arm: 0.29, dress: 'tee', shoes: 'bare', hair: 'straight', print: 'dots', printed: 0.075, skin: '#bd8156', locks: '#1c100a', top: '#f0a01e', bottom: '#f3ead8', trim: '#a3271f', collar: '#a3271f', seed: 1.7,
    face: { eye: 0.226, tall: 1.12, brow: 0.029, arch: 0.05, cheek: 0.115, jaw: 0.13, chin: 0.045, broad: 1.02, nose: 0.082, noseWide: 0.078, ear: 0.22, mouth: 0.205, lip: '#b8604f', softLips: true } },
  { pieces: 0.58, leg: 0.402, torso: 0.43, head: 0.226, wide: 0.141, arm: 0.35, dress: 'frock', shoes: 'bare', hair: 'plaits', skin: '#c48f64', locks: '#24140c', top: '#c2265f', bottom: '#c2265f', trim: '#ffd884', ribbon: '#ffc42e', sash: '#148a80', print: 'flowers', printed: 0.1, bangles: true, seed: 0.9,
    face: { broad: 0.93, jaw: 0.17, chin: 0.075, lash: 1, eye: 0.205, tall: 1.1, slant: 0.065, brow: 0.026, arch: 0.06, iris: 'eyeWarm', nose: 0.1, noseWide: 0.074, mouth: 0.232, lip: '#c4605a', cheek: 0.06, softLips: true } },
];
/** Where each sits: along the cot, and how it is turned. */
const SEAT = [[0.4, COT.deep - 0.075, 0.4], [-0.4, COT.deep - 0.07, 0.34]];
const V = new THREE.Vector3();

export class Bachche extends Players {
  constructor(set) { super(set, FOLK); for (const who of this.both) { who.even = true; for (const m of who.skinOf.meshes) m.userData.receiveShadow = false; } this.hold = [0, 0, 0]; this.quat = new THREE.Quaternion(); this.late = []; }
  arms() { return [0, 1]; }
  things() { return { sway: 0 }; }
  splash() {}
  where() { return SEAT.map(([a, b, turn]) => { const [x, z] = onCot(a, b); return { x, z, y: 0, turn, perch: 1, seat: 0 }; }); }
  raw(plan, i, t) { this.b = this.world.bars(i, t); this.late = []; for (const who of this.both) for (const a of who.arms) { a.high ??= a.shoulder.position.y; a.shoulder.position.y = a.high; } super.raw(plan, i, t); for (const f of this.late) f(); this.knees = 0; this.lap.set(1, 0); }
  place(w, p, t) { const who = this.both[w]; who.blink *= 1 - this.world.shut(); super.place(w, p, t); if (p.perch !== 0) this.perch(w, p); }
  /** On the edge of the cot: the thighs on the quilt, the legs hang down and swing. */
  perch(w, { x, z, turn }) {
    const who = this.both[w], tall = who.leg * 0.985, swing = [0, 1].map((i) => rock(this.b, i * 0.82 + w * 0.36) * (w ? 0.8 : 1)), g = who.group; g.position.set(x, COT.top + 0.118 - tall, z); g.rotation.y = turn; who.body.rotation.x += 0.05;
    who.feet.forEach((foot, i) => { foot.y = tall - who.half - who.ankle + 0.012 + 0.018 * Math.max(0, swing[i]); foot.z = who.half + 0.005 + 0.056 * swing[i]; foot.x = (i ? 1 : -1) * 0.006; foot.tip = 0.3 - 0.22 * swing[i]; });
    for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.075), -0.05, 0.05, [s * 0.3, -0.12, 1], [0, -1, -0.1], { hold: 'flat' }); }
  }
  /** What they look at if nothing else is said: Mama, or the moon he is. */
  gaze(w, list = [], head) {
    const [x, y, z] = this.world.mama(), g = this.both[w].group.position, o = this.both[1 - w].group.position, X = g.x, Z = g.z + this.off, to = Math.atan2(-this.set.position.x - X, 0.2 - Z);
    const seen = ([a, b, c]) => { const dx = a - X, dz = c - Z, far = Math.hypot(dx, dz), d = Math.atan2(dx, dz) - to, s = to + fold(Math.atan2(Math.sin(d), Math.cos(d))); return [X + Math.sin(s) * far, b, Z + Math.cos(s) * far]; };
    super.gaze(w, [[[x, y, z + this.off], 1], ...list].map(([what, e]) => [what === 'other' ? seen([o.x, o.y + this.both[1 - w].eyesHigh, o.z + this.off + 0.12]) : Array.isArray(what) ? seen(what) : what, e]), head);
  }

  /* ---- what they can do ---- */
  /** Clapping in threes: she claps the strong beat wide and the two light ones small, he only the strong one. */
  claps(w, e) { if (e <= 0) return; const who = this.both[w], q = (this.b - Math.floor(this.b)) * 3, n = Math.floor(q), wide = w ? [0.055, 0.05, 0.135][n] * Math.sin(Math.PI * (q - n)) : 0.13 * smooth(1.35 * (1 - Math.abs(q / 1.5 - 1))), gap = 0.012 + wide; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * gap, who.torso * 0.84, who.front + 0.17, [-s * 0.12, 1, 0.42], [-s, 0, 0.05], { much: e, hold: 'flat' }); } who.body.position.y -= 0.01 * three(this.b, w ? 0.35 : 0) * e; }
  /** An arm towards a place of the set; `up`: at least so steep. */
  shows(w, i, [x, y, z], e, hold = 'give', up = -9) { if (e <= 0) return; const who = this.both[w], o = who.arms[i].shoulder.position, r = who.reach * 0.95; who.body.updateWorldMatrix(true, false); const p = who.body.worldToLocal(new THREE.Vector3(x + this.set.position.x, y, z + this.off)).sub(o).normalize(); p.z = Math.max(p.z, 0.25); p.y = Math.max(p.y, up); if (hold === 'one' && up > 0) { p.x = (i ? 1 : -1) * 0.78; p.y = up; p.z = 0.12; } p.normalize(); armTo(who, i, o.x + p.x * r, o.y + p.y * r, o.z + p.z * r, e); fingers(who, i, hold, e); }
  /** Hands on the cheeks: the palms lie on the round of the head itself, wherever it turns, low and to the side, so that the face stays free; the elbows hang. */
  cheeks(w, e) { if (e <= 0) return; this.late.push(() => { const who = this.both[w], R = who.R, turn = this.quat.copy(who.head.quaternion).multiply(who.skull.quaternion), half = turn.clone().slerp(new THREE.Quaternion(), 0.55), way = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(turn), lies = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(half); for (const i of [0, 1]) { const s = i ? 1 : -1, p = way(s * R * 0.7, R * -0.6, R * 0.52).add(way(0, who.skull.position.y, 0)).add(who.head.position), f = lies(s * 0.22, 1, 0.1), n = lies(-s * 0.72, 0.42, -0.55); /* up before the chest first, the palm turning in, and then to the face: no hand goes half round at once */ palmTo(who, i, s * (who.wide + 0.05), who.torso * 0.86, who.front + 0.15, [s * 0.1, 0.9, 0.42], [-s * 0.72, -0.3, 0.55], { much: smooth(e / 0.55), hold: 'flat' }); palmTo(who, i, p.x, p.y, p.z, f.toArray(), n.toArray(), { much: smooth((e - 0.3) / 0.7), hold: 'flat' }); } }); }
  /** Laughing with open eyes, and for a second now and then so hard that they are pressed shut. */
  laugh(w, e = 1) { if (e <= 0.35) return; if ((this.clock + 1.7 * w) % 3.9 < 1.2) this.beams(w); else look(this.both[w], 'open', 'laugh'); }
  /** Eyes shut for joy: the lower lids push up, and what is left is two bows. */
  beams(w, mouth = 'laugh') { const who = this.both[w]; look(who, 'shut', mouth); who.face.want.low = 1; }
  bounce(w, e) { if (e <= 0) return; const who = this.both[w], b = this.b - 0.17 - 0.06 * w; who.group.position.y += 0.03 * three(b, 0.45) * e; who.body.rotation.z += 0.05 * rock(b) * e; }
  /** They keep time: a sway, a look, a clap. */
  idle(t, e, glad = 1) {
    if (e <= 0) return; const c = this.clock; this.both.forEach((who, w) => { who.body.rotation.z += 0.055 * rock(this.b, w * 0.12) * e * glad; who.head.rotation.z += 0.05 * rock(this.b, 0.2 + w * 0.12) * e; who.head.rotation.x += 0.022 * three(this.b - 0.04 * w) * e; });
    const J = this.turn(c, [['mama', 2.6], ['clap', 2.5], ['other', 1.7], ['child', 1.6]]), S = this.turn(c + 4.1, [['mama', 2.2], ['child', 1.7], ['clap', 2.5], ['other', 1.8]]), much = (o, k) => (o[k] ?? 0) * e; [J, S].forEach((o, w) => { this.claps(w, much(o, 'clap') * glad); this.looks[w].push(['other', much(o, 'other')], ['child', much(o, 'child')]); if (glad > 0.5 && e > 0.5 && (o.clap ?? 0) + (o.child ?? 0) > 0.4) this.laugh(w); });
  }
  /** Which of some doings it is now: { name: how much }. */
  turn(c, list) { const all = list.reduce((s, [, l]) => s + l, 0); let at = ((c % all) + all) % all; const out = {}; for (const [n, l] of list) { if (at < l) { out[n] = during(at, 0, l, 0.35); break; } at -= l; } return out; }

  /* ---- the acts ---- */
  do_wait(step, t) { this.idle(t, 1); }
  /** "Look, the moon!" They wave to you, then point at him; he winks, and they cannot believe it. */
  do_hello(step, t) {
    const N = this.world.sec(step.at.name), wink = N + 1.0, [him, her] = this.both, moon = [FAR[0], FAR[1], FAR[2]], hi = [during(t, 0.15, N - 0.35, 0.42), during(t, 0.35, N - 0.15, 0.42)]; wave(him, 0, t, hi[0]); wave(her, 0, t * 0.94 + 0.6, hi[1]); this.laugh(0, hi[0]); this.laugh(1, hi[1]);
    const points = [during(t, N - 0.45, wink + 0.75, 0.4), during(t, N - 0.25, wink + 1.0, 0.4)]; this.shows(0, 1, moon, points[0], 'one', 0.75); this.shows(1, 1, moon, points[1], 'one', 0.95); if (t > N - 0.4 && t < wink + 0.1) for (const w of [0, 1]) this.laugh(w);
    // He winked! At us!
    const oh = [during(t, wink + 0.35, wink + 1.7, 0.25), during(t, wink + 0.5, wink + 1.9, 0.25)]; this.oh(0, during(t, wink + 0.8, wink + 1.9, 0.3)); this.cheeks(1, during(t, wink + 0.95, wink + 2.8, 0.55)); if (oh[0] > 0.4) look(him, 'wide', 'oh'); if (t > wink + 0.4 && t < wink + 2.7) look(her, 'wide', 'laugh'); const glad = after(t, wink + 1.9, 0.4); if (glad > 0.4) { this.laugh(0); this.laugh(1); } this.claps(0, during(t, wink + 2.0, step.length + 1, 0.4)); this.bounce(0, glad * 0.8); this.idle(t, after(t, wink + 3.2, 0.8) * 0.6);
    this.looks[0].push(['child', Math.max(hi[0], 0.55 * during(t, N - 0.1, N + 0.8, 0.3))], ['other', during(t, wink + 1.8, wink + 2.8, 0.3)], ['child', during(t, wink + 2.9, wink + 4.2, 0.3)]); this.looks[1].push(['child', hi[1]], ['other', during(t, wink + 2.0, wink + 3.0, 0.3)], ['child', during(t, wink + 1.0, wink + 1.8, 0.3)]);
  }
  /** The light comes down, and in it somebody. */
  do_far(step, t) {
    const F = flight(step), [him, her] = this.both, M = step.means?.[this.lang], hi = F.land + 0.55, wow = during(t, 0.5, F.land - 0.3, 0.4); const p0 = during(t, 1.2, F.go + 0.7, 0.4), p1 = during(t, F.go + 0.2, F.land - 0.5, 0.4), m = this.world.mama(); this.shows(1, 1, m, p0, 'one', 0.9); this.shows(0, 1, m, p1, 'one', 0.55); this.cheeks(1, during(t, F.go + 0.7, F.land + 0.15, 0.6)); this.both.forEach((who, w) => { who.body.rotation.y += 0.12 * wow; who.head.rotation.x -= 0.05 * wow * (w + 1); if (wow > 0.45 && !(t > F.go - 0.1 && t < F.go + 0.6)) look(who, 'wide', 'gasp'); });
    // He is here!
    const joy = [during(t, F.land - 0.25, hi + 0.35, 0.3), during(t, F.land - 0.1, hi + 0.2, 0.3)]; this.claps(0, joy[0]); this.oh(1, joy[1]); for (const w of [0, 1]) { this.bounce(w, joy[w]); if (joy[w] > 0.4) this.laugh(w); } namaste(her, during(t, hi + 0.25, hi + 1.7, 0.4), during(t, hi + 0.25, hi + 1.7, 0.4)); namaste(him, during(t, hi + 0.5, hi + 1.85, 0.4), during(t, hi + 0.5, hi + 1.85, 0.4)); if (t > hi + 0.2) { this.laugh(0); this.laugh(1); }
    const tells = M ? M[0] + (M[1] - M[0]) * 0.42 : hi + 2.0, end = M ? M[1] + 0.4 : hi + 3.8; this.shows(0, 1, [1.6, 4.2, -8], during(t, tells + 0.35, end + 0.2, 0.4), 'one', 0.8); this.looks[0].push([[1.6, 3.6, -7], 0.7 * during(t, tells + 0.3, end, 0.4)]); this.looks[1].push(['child', during(t, hi + 1.9, hi + 3.2, 0.3)]); this.idle(t, after(t, end + 0.1, 0.8));
  }
  /** What smells so good? They lean over, they sniff, they count; one flies! */
  do_cook(step, t) {
    const [him, her] = this.both, [a, b, c0] = step.lines[0].words.map(([s]) => s), M = step.means?.[this.lang], leap = (M?.[0] ?? c0 + 2.8) - 0.15, pan = [PAN[0], PAN[1] + 0.12, PAN[2] + this.off], e = after(t, 0.1, 0.6) * (1 - after(t, leap + 3.2, 0.8)); this.both.forEach((who, w) => { who.body.rotation.x += 0.12 * e; who.body.rotation.y += 0.2 * e; who.body.rotation.z += 0.05 * rock(this.b, 0.3 * w) * e; });
    this.cheeks(1, during(t, 1.3, b + 1.35, 0.55)); this.looks[1].push(['child', Math.max(during(t, c0 + 0.7, c0 + 2.1, 0.3), during(t, leap + 1.6, leap + 2.9, 0.3))]); for (const w of [0, 1]) this.looks[w].push([pan, e * 0.85]);
    // Munna's hands rub his tummy: so hungry. The snow of sugar: she holds up her hands.
    const rub = during(t, b + 0.2, c0 + 0.1, 0.35), s = Math.sin(TAU * this.b); palmTo(him, 1, 0.03 + 0.03 * s, him.torso * 0.34 + 0.02 * Math.cos(TAU * this.b), him.front + 0.012, [-1, 0.1, 0.05], [0, 0, -1], { much: rub, hold: 'flat', along: 0.5 }); this.claps(0, during(t, c0 + 0.1, leap - 0.3, 0.35)); this.oh(1, during(t, c0 + 0.15, c0 + 1.9, 0.35)); if (t > c0) { this.laugh(0); this.laugh(1); }
    const fly = during(t, leap, leap + 1.15, 0.2); if (fly > 0.35) for (const who of this.both) look(who, 'wide', 'oh'); this.looks[0].push([[pan[0], pan[1] + 0.45, pan[2]], fly]); this.looks[1].push([[pan[0], pan[1] + 0.45, pan[2]], fly]); const yes = during(t, leap + 1.0, leap + 3.0, 0.3); this.claps(1, yes); this.bounce(0, yes); this.oh(0, yes); this.looks[0].push(['child', during(t, leap + 1.9, leap + 3.2, 0.3)]); this.idle(t, after(t, leap + 3.1, 0.8));
  }
  /** He eats: their mouths go with his. */
  do_thali(step, t) {
    const [him, her] = this.both, [, eat, big] = step.lines[0].words.map(([s]) => s), M = step.means?.[this.lang], again = (M ? M[0] : big + 2.0) + 0.1; this.both.forEach((who) => { who.body.rotation.x += 0.08; who.body.rotation.y += 0.1; }); this.cheeks(1, during(t, big - 0.35, big + 1.6, 0.55)); this.claps(1, during(t, eat - 0.4, eat + 0.6, 0.3)); if (t > big - 0.2 && t < big + 1.5) for (const who of this.both) look(who, 'wide', 'gasp');
    const mine = during(t, eat + 1.0, again + 0.4, 0.4), s = Math.sin(TAU * this.b), rub = Math.max(mine * (1 - during(t, big - 0.1, big + 1.2, 0.2)), during(t, again + 0.7, again + 3.0, 0.4)); palmTo(him, 1, 0.03 + 0.03 * s, him.torso * 0.34 + 0.02 * Math.cos(TAU * this.b), him.front + 0.012, [-1, 0.1, 0.05], [0, 0, -1], { much: rub, hold: 'flat', along: 0.5 }); onChest(her, 0, during(t, again + 0.4, again + 2.6, 0.4), 0.7); if (rub > 0.4 || t > again + 0.5) { this.laugh(0); this.laugh(1); } this.looks[0].push(['child', during(t, again + 1.2, again + 2.6, 0.3)]); this.looks[1].push(['child', during(t, big + 0.3, big + 1.5, 0.3)], ['other', during(t, again + 1.6, again + 3.0, 0.3)]); this.idle(t, after(t, again + 3.0, 0.8));
  }
  /** For me? Both hands are held out; then he looks in, and smells it, and shows it to you. */
  do_cup(step, t) {
    const [him, her] = this.both, W0 = step.lines[0].words, cup = W0[3][0], has = cup + 0.42, asks = after(t, 0.25, 0.45), sniff = during(t, has + 0.75, has + 2.1, 0.4), show = during(t, has + 2.4, has + 5.2, 0.45), c = this.clock; him.body.rotation.x += 0.1 * asks * (1 - after(t, has, 0.5)); him.body.rotation.y += 0.14 * asks;
    // Two open palms side by side; then round the cup.
    const near = after(t, has, 0.4), T = him.torso, at = [0.02 - 0.03 * near, mix(T * 0.68, T * 0.62, near) + 0.075 * sniff + 0.05 * show, him.front + mix(0.205, 0.135, near) + 0.05 * show - 0.02 * sniff]; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(him, i, at[0] + s * mix(0.05, 0.062, near), at[1] - mix(0.03, 0.0, near), at[2], [s * mix(0.14, -0.25, near), mix(0.12, 0.42, near), 1], [mix(-s * 0.35, -s, near), mix(1, 0.1, near), mix(0.1, 0.05, near)], { much: asks, hold: near > 0.5 ? 'glass' : 'give', along: 0.55, off: 0.004 * near }); }
    him.body.updateWorldMatrix(true, false); V.set(...at).applyMatrix4(him.body.matrixWorld); this.hold = [V.x - this.set.position.x, V.y + 0.045, V.z - this.set.position.z]; this.cup = t >= has ? { at: this.hold, tilt: 0.1 * sniff } : null;
    this.looks[0].push([[this.hold[0], this.hold[1], this.hold[2] + this.off], Math.max(during(t, has + 0.05, has + 2.2, 0.3), during(t, cup - 0.4, has, 0.2))], ['child', during(t, has + 2.4, has + 4.1, 0.45)]); if (t > cup - 0.1 && t < has + 0.6) look(him, 'wide', 'gasp'); else if (t >= has + 0.6) this.laugh(0); if (sniff > 0.6) look(him, 'shut', 'smile'); this.bounce(0, 0.5 * during(t, has + 2.2, has + 3.6, 0.3));
    // She is glad for him.
    this.claps(1, during(t, has + 0.1, has + 1.7, 0.35)); this.shows(1, 1, this.hold, 0.72 * during(t, 0.35, cup, 0.35), 'give'); her.body.rotation.z -= 0.1 * during(t, has + 2.0, has + 4.6, 0.5); this.looks[1].push(['other', Math.max(during(t, 0.3, cup, 0.3), during(t, has + 0.2, has + 3.4, 0.35))], ['child', during(t, has + 3.6, has + 5.0, 0.3)]); if (t > 0.4) this.laugh(1); this.idle(t, 0.4 * after(t, has + 5.2, 0.8));
  }
}
