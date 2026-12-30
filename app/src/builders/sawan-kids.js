/**
 * Little Johnny, five, with his mop of hair, and his big sister, seven, who is
 * never short of an idea: the two of "Rain Rain Go Away". They sit on the edge
 * of the veranda, their bare feet over the step, and play the song with their
 * whole bodies.
 *
 * Everything goes by the plan (tools/build/rhymerainrain.js): `words` (when each
 * word of the line is sung), `notes` (how far the mouth opens on it), `means`
 * (when the meaning is spoken after it; then the act is done again, smaller).
 * Between the acts they never sit like dolls (`play`): feet swing, a drop is
 * caught, one nudges the other.
 *
 * Here is what they are and what they can do while they sit; how they stand, run,
 * jump and swing, and the acts of every line, are in sawan-acts.js.
 *
 * FLOW. A step begins with both of them exactly as the last one left them: for
 * the first second each joint is mixed out of the last step going on.
 */
import { finished } from './finish-kit.js';
import { armBetween, armTo, blink, breathe, faceTo, fingers, glance, gripOf, look as show, palmAt, palmTo, person, rest, squash, unmake, wave } from './jadu-folk.js';
import { net, skinAlong } from './jadu-face.js';
import { living } from './manghar-skin.js';
import { EAVE, F, G, HOUSE, STEP, TAU, VALLEYS, blend, clamp01, mix, outOf, smooth, some } from './sawan-stuff.js';

export const after = (t, from, over = 0.3) => smooth((t - from) / over);
export const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
/** A smile here is one of lips that lie on each other. */
export const look = (who, eyes, mouth, brow = mouth) => { const kind = (m) => (m === 'smile' ? 'soft' : m); show(who, eyes, kind(mouth), kind(brow)); if (mouth === 'smile') { const w = who.face.want; w.up += 0.034; w.out += 0.03; w.cheek = 0.8; w.brow0 += 0.022; w.brow1 += 0.022; } };

/** A sock is put on by the clothes in jadu-dress.js whatever the shoe is; these two are barefoot (`barefoot` takes it off). */
const FOLK = [
  { pieces: 0.76, leg: 0.395, torso: 0.35, head: 0.224, wide: 0.131, arm: 0.312, dress: 'tee', shoes: 'bare', hair: 'straight', skin: '#b5784f', locks: '#1a0f0a', top: '#f4b01c', bottom: '#2c5f9e', trim: '#e2930f', collar: '#e89a12', seed: 2.3,
    face: { eye: 0.216, tall: 1.13, brow: 0.031, arch: 0.045, cheek: 0.085, jaw: 0.1, chin: 0.05, broad: 0.985, nose: 0.09, noseWide: 0.082, ear: 0.225, mouth: 0.215, lip: '#b0604f', softLips: true } },
  { pieces: 0.76, leg: 0.402, torso: 0.43, head: 0.226, wide: 0.141, arm: 0.348, dress: 'frock', shoes: 'bare', hair: 'bunches', skin: '#c08a60', locks: '#24140c', top: '#dd4a63', bottom: '#dd4a63', trim: '#fff0da', ribbon: '#ffc42e', sash: '#1f8d86', print: 'dots', printed: 0.1, bangles: true, seed: 0.9,
    face: { broad: 0.93, jaw: 0.17, chin: 0.075, lash: 1, eye: 0.203, tall: 1.1, slant: 0.065, brow: 0.026, arch: 0.06, iris: 'eyeWarm', nose: 0.1, noseWide: 0.074, mouth: 0.232, lip: '#c4605a', cheek: 0.05, softLips: true } },
];
/** Where each sits, as the house counts, and how far each is turned to the child. */
export const SEATS = [{ x: 0.34, z: -0.02, turn: 0.54 }, { x: -0.36, z: -0.015, turn: 0.52 }];
/** The hand on the side of the other one, and the free one. */
const IN = [0, 1], OUT = [1, 0], FLOW = 1.05;
/** The hollow of the roof whose water he can reach, and how high he holds his hand under it. */
export const RUNS = VALLEYS.reduce((a, x) => (Math.abs(x - 0.7) < Math.abs(a - 0.7) ? x : a)), CATCH = [...outOf(RUNS, EAVE.z + 0.045), 0.99];
/** Where the great cloud is for them: up over the open yard. */
export const CLOUD = [2.7, 3.1, -1.5];
const P = new THREE.Vector3(), V = new THREE.Vector3(), Q0 = new THREE.Quaternion(), E0 = new THREE.Euler();

/** A lock of hair over the skull through some places [x, y, z, how far over the skin]. */
function lock(f, R, line, wide, thick, color, steps = 5, sides = 5) {
  const N = new THREE.Vector3(), S = new THREE.Vector3(), curve = new THREE.CatmullRomCurve3(line.map(([x, y, z, up]) => { const l = Math.hypot(x, y, z); return new THREE.Vector3(...skinAlong(f, x / l, y / l, z / l, true)).multiplyScalar(1 + up); })), frames = [];
  for (let i = 0; i <= steps; i += 1) { const t = i / steps, p = curve.getPoint(t), d = curve.getTangent(t); N.copy(p).normalize(); S.crossVectors(d, N).normalize(); N.crossVectors(S, d).normalize(); frames.push({ p, n: N.clone(), s: S.clone(), w: t < 0.35 ? mix(0.5, 1, smooth(t / 0.35)) : mix(1, 0.07, smooth((t - 0.35) / 0.65)) }); }
  return { geometry: net(steps, sides, (i, j) => { const { p, n, s, w } = frames[i], a = (j / sides) * TAU, c = Math.cos(a) * wide * w, h = Math.sin(a) * thick * Math.sqrt(w); return [(p.x + s.x * c + n.x * h) * R, (p.y + s.y * c + n.y * h) * R, (p.z + s.z * c + n.z * h) * R]; }, { ring: true, spread: [wide * R * 4, curve.getLength() * R] }), color, shade: [0.82, 1.22], kind: 'hair' };
}
/** Johnny's mop: thick locks that go every way over his own short hair, some over the forehead, some up at the crown. */
export function mop(who) {
  const { R, spec } = who, f = who.face.f, parts = [], L = (line, w, h) => parts.push(lock(f, R, line, w, h, spec.locks));
  for (let i = 0; i < 9; i += 1) { const k = i / 4 - 1, x = 0.74 * k, odd = some(i, 71) - 0.5, y = 0.42 + 0.07 * odd - 0.05 * Math.abs(k); L([[x * 0.45 + 0.1 * odd, 0.94, 0.2, 0.1], [x * 0.8 + 0.12 * odd, 0.82, 0.58, 0.19], [x * 1.0 - 0.05, y + 0.18, 0.8 - 0.25 * Math.abs(k), 0.15], [x * 1.04 + 0.16 * odd, y - 0.02, 0.84 - 0.3 * Math.abs(k), 0.055]], 0.15, 0.06); }
  // The sides and the back, over the tops of the ears.
  for (const s of [-1, 1]) for (let i = 0; i < 5; i += 1) { const a = 0.45 - i * 0.42, o = some(i + 9 * (s + 1), 72) - 0.5; L([[s * 0.35, 0.92, a * 0.5, 0.1], [s * 0.78, 0.62, a * 0.9, 0.17], [s * 0.97, 0.26 + 0.1 * o, a, 0.13], [s * 0.98, 0.0 + 0.1 * o - 0.05 * i, a - 0.06, 0.06]], 0.17, 0.06); }
  for (let i = 0; i < 6; i += 1) { const a = i * 1.05 + 0.3, o = some(i, 73); L([[0.1 * Math.cos(a), 1, -0.25 + 0.1 * Math.sin(a), 0.09], [0.34 * Math.cos(a), 0.94, -0.22 + 0.34 * Math.sin(a), 0.2 + 0.08 * o], [0.66 * Math.cos(a), 0.76, -0.2 + 0.62 * Math.sin(a), 0.17 + 0.1 * o]], 0.14, 0.055); }
  const m = finished(parts, { casts: false }); m.material = who.skinOf.meshes[0].material; who.skull.add(m); return m;
}
/** Her fringe: soft locks combed to one side over the forehead, and one before each ear. */
export function fringe(who) {
  const { R, spec } = who, f = who.face.f, parts = [], L = (line, w, h) => parts.push(lock(f, R, line, w, h, spec.locks, 6, 5));
  for (let i = 0; i < 8; i += 1) { const k = i / 7, x = mix(-0.62, 0.6, k), o = some(i, 75) - 0.5, y = 0.46 - 0.1 * Math.abs(k - 0.42) - 0.05 * o; L([[mix(-0.2, 0.12, k), 0.93, 0.28, 0.035], [mix(-0.42, 0.34, k), 0.78, 0.62, 0.075], [x - 0.02, y + 0.16, 0.86 - 0.3 * Math.abs(x), 0.07], [x - 0.13, y - 0.03 + 0.04 * o, 0.86 - 0.32 * Math.abs(x - 0.1), 0.03]], 0.14, 0.035); }
  const m = finished(parts, { casts: false }); m.material = who.skinOf.meshes[0].material; who.skull.add(m); return m;
}
/**
 * Take off the sock (its corners go into the leg), and make his shorts long enough to go over the knee and bend with it:
 * then the cloth lies along the whole thigh when he sits, and its hem is on the shin, never a ring that looks at you.
 */
export function barefoot(who) {
  const L = who.spec.leg, high = L * 0.47, lr = 0.036 + L * 0.03, hem = L - who.half * 0.93, bones = who.skinOf.skeleton.bones, legOf = bones.map((b) => who.legs.findIndex((l) => b === l || b === l.userData.knee || b === l.userData.foot)); for (const [m, { geometry }] of who.skinOf.meshes.entries()) { const weight = geometry.getAttribute('skinWeight'), p = geometry.getAttribute('position'), made = geometry.getAttribute('made'), which = geometry.getAttribute('skinIndex'); for (let i = 0; i < p.count; i += 1) {
    // The leg inside the shorts is thinner than it looks: a bent knee would come through the cloth.
    if (made.getX(i) > 0.5 && who.spec.dress === 'tee' && legOf[which.getX(i)] >= 0 && p.getY(i) > L * 0.42 && p.getY(i) < L * 0.8) { const c = (legOf[which.getX(i)] ? 1 : -1) * who.hipWide; p.setXYZ(i, c + (p.getX(i) - c) * (p.getY(i) < L * 0.5 ? 0.84 : 0.42), p.getY(i), p.getZ(i) * (p.getY(i) < L * 0.5 ? 0.84 : 0.42)); continue; }
    if (made.getX(i) > 0.5 || p.getY(i) < 0.02) continue; const leg = legOf[which.getX(i)], s = (leg < 0 ? Math.sign(p.getX(i)) : leg ? 1 : -1) * who.hipWide, y = p.getY(i), dx = p.getX(i) - s, r = Math.hypot(dx, p.getZ(i));
    if (y < high && r < lr * 1.3) p.setXYZ(i, s, y, 0); else if (leg >= 0 && who.spec.dress === 'tee' && y < L * 0.91 && r < lr * 2.2 && r > 0.001) {
      const [at, lip] = [L - y, r < lr + 0.012 && y < L - who.half * 0.8], steps = [[0.09, 0.09], [0.107, 0.133], [0.145, 0.175], [0.162, 0.232]].map((q) => q.map((v) => v * (L / 0.395))), n = steps.findIndex((q) => at < q[0]), [a, b] = n < 0 ? steps.slice(-2) : [steps[Math.max(0, n - 1)], steps[Math.max(1, n)]];
      const down = lip ? steps[3][1] - 0.008 : m ? steps[3][1] - 0.022 * clamp01((L - who.half * 0.94 - y) / (-who.half * 0.11)) : Math.max(at, mix(a[1], b[1], (at - a[0]) / (b[0] - a[0]))), to = lip ? 0.044 : mix(r, m ? 0.0565 : 0.0535, smooth((at - L * 0.09) / (L * 0.2))) * (dx * s < 0 ? 0.95 : 1), k = smooth((down - who.half + 0.034) / 0.068);
      p.setXYZ(i, s + (dx / r) * to, L - down, (p.getZ(i) / r) * to); which.setY(i, bones.indexOf(who.legs[leg].userData.knee)); weight.setX(i, 1 - k); weight.setY(i, k);
    }
    // The shirt ends over the hips, not in the lap.
    if (who.spec.dress === 'tee' && y > L - 0.02 && y < L + 0.07 && Math.hypot(p.getX(i), p.getZ(i) / 0.88) > who.spec.wide * 0.97 && Math.abs(p.getX(i)) < who.spec.wide * 1.06) p.setY(i, y + 0.045 * (1 - (y - L + 0.02) / 0.09));
  } p.needsUpdate = true; which.needsUpdate = true; weight.needsUpdate = true; }
}
/**
 * A frock sits down with her: in front it lies over the thighs and falls from the knees, at the sides and behind it lies on
 * the floor. The kit's twelve folds have hardly three corners each at this fineness and would make a zigzag of the hem: here
 * they are eight, and soft, and nearly gone where the cloth is stretched over the knees.
 * `set(k)`: 0 as she stands, 1 as she sits.
 */
export function lap(who) {
  const bone = who.skinOf.skeleton.bones.indexOf(who.swing), { leg: L, torso: T } = who, sets = who.skinOf.meshes.map(({ geometry: g }) => {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), which = g.getAttribute('skinIndex'), list = []; for (let i = 0; i < p.count; i += 1) if (which.getX(i) === bone) list.push(i); if (!list.length) return null;
    const rows = new Map(), row = (y) => Math.round(y * 200); for (const i of list) { const key = row(p.getY(i)), r = Math.hypot(p.getX(i), p.getZ(i) / 0.88), a = rows.get(key) ?? [0, 0]; a[0] += r; a[1] += 1; rows.set(key, a); }
    // From the waist down to the hem: how high and how far in front the cloth lies when she sits.
    const way = [[0, 0.206, 0.1], [0.3, 0.13, 0.13], [0.5, 0.094, 0.172], [0.72, 0.084, 0.24], [0.88, 0.048, 0.285], [1, -0.02, 0.297]], on = (k, c) => { let j = 0; while (j < way.length - 2 && k > way[j + 1][0]) j += 1; return mix(way[j][c], way[j + 1][c], smooth(clamp01((k - way[j][0]) / (way[j + 1][0] - way[j][0]))) * 0.4 + 0.6 * clamp01((k - way[j][0]) / (way[j + 1][0] - way[j][0]))); };
    // What is sewn on the skirt (the pale hem, the ribbon) has another colour and lies a little over it.
    const dye = g.getAttribute('color'), sewn = (i) => dye.getY(i) > dye.getX(i) * 0.55, ribbon = (i) => dye.getY(i) > dye.getX(i) * 1.3;
    const make = list.map((i) => {
      const a = Math.atan2(p.getX(i), p.getZ(i) / 0.88), y = p.getY(i) - L, [sum, many] = rows.get(row(p.getY(i))), k = clamp01((T * 0.48 - y) / (T * 0.7)), over = sewn(i) ? 0.007 : -0.007 * smooth((k - 0.8) / 0.08), ang = Math.abs(a);
      const r = (sum / many) * (1 + 0.058 * k ** 0.7 * Math.cos(8 * a + 0.5 * Math.sin(2 * a))) + over - (ribbon(i) && k > 0.5 ? 0.013 : 0), x = Math.sin(a) * r, z = Math.cos(a) * r * 0.88, wave = Math.cos(6 * a + 0.7) * k * k;
      const front = 1 - smooth((ang - 0.9) / 0.95), X = Math.sin(a) * mix(sum / many, 0.222, smooth(k / 0.6)) * (1 + 0.02 * wave), side = smooth((Math.abs(X) - 0.115) / 0.12), flat = smooth((k - 0.2) / 0.2) * (1 - smooth((k - 0.86) / 0.12));
      const yy = on(k, 1) + over * flat - 0.05 * side * smooth((k - 0.35) / 0.45) + 0.006 * wave - 0.012 * Math.exp(-((X / 0.03) ** 2)) * smooth((k - 0.4) / 0.2) * (1 - smooth((k - 0.85) / 0.15)), zz = on(k, 2) * (1 - 0.13 * side) + over * (1 - flat) + 0.009 * wave;
      return [x, y + L, z, mix(x * 1.04, X, front), mix(y, yy, front) + L, mix(z * 1.04, zz, front), 0.085 * front * smooth((k - 0.15) / 0.45) * (1 - 0.6 * side)];
    });
    const seat = new Map(), same = list.map((i, j) => { const key = `${Math.round(p.getX(i) * 2000)} ${Math.round(p.getY(i) * 2000)} ${Math.round(p.getZ(i) * 2000)}`; if (!seat.has(key)) seat.set(key, j); return seat.get(key); }), of = new Map(list.map((i, j) => [i, j])), all = g.index, faces = []; for (let q = 0; q < all.count; q += 3) if (of.has(all.getX(q))) faces.push([of.get(all.getX(q)), of.get(all.getX(q + 1)), of.get(all.getX(q + 2))]);
    return { g, p, n, list, make, same, faces };
  }).filter(Boolean); let was = -1, high = 0;
  /** `up`: how far she has drawn up her knees. */
  return { set(k, up = 0) {
    if (Math.abs(k - was) < 0.004 && Math.abs(up - high) < 0.01) return; was = k; high = up; const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
    for (const { p, n, list, make, same, faces } of sets) { const sum = list.map(() => new THREE.Vector3()); list.forEach((i, j) => { const m = make[j]; p.setXYZ(i, mix(m[0], m[3], k), mix(m[1], m[4], k) + m[6] * up * k, mix(m[2], m[5], k)); }); for (const [a, b, c] of faces) { A.fromBufferAttribute(p, list[a]); B.fromBufferAttribute(p, list[b]).sub(A); C.fromBufferAttribute(p, list[c]).sub(A); B.cross(C); for (const j of [a, b, c]) sum[same[j]].add(B); } list.forEach((i, j) => { const v = A.copy(sum[same[j]]).normalize(); n.setXYZ(i, v.x, v.y, v.z); }); p.needsUpdate = true; n.needsUpdate = true; }
  } };
}

export class Kids {
  /** Another play may give its own two, `folk`: with shoes on they keep them. */
  constructor(set, folk = FOLK) {
    this.set = set; this.both = folk.map((spec) => { const who = person(spec); if (spec.shoes === 'bare') barefoot(who); living(who); set.add(who.group); return who; }); this.hair = [mop(this.both[0]), fringe(this.both[1])]; this.lap = lap(this.both[1]);
    this.joints = this.both.map((w) => [w.group, w.hips, w.body, w.head, w.swing, ...w.arms.flatMap((a) => [a.shoulder, a.elbow, a.hand, ...a.digits.flatMap((d) => [d.root, d.mid])])]);
    this.held = this.joints.map((l) => l.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() }))); this.feet = [0, 1].map(() => [0, 1].map(() => ({ x: 0, y: 0, z: 0, tip: 0 }))); this.palm = new THREE.Vector3(); this.wet = 0;
  }
  remove() { this.both.forEach(unmake); for (const m of this.hair) m.geometry.dispose(); }

  /** Both as they are at second `t` of step `i`. `world`: { origin(i), clock(i, t), lang, cloud(i, t) }. */
  act(plan, i, t, world) {
    this.world = world; const last = t < FLOW ? world.origin(i) : null, k = smooth(t / FLOW);
    let had = null; if (last) { this.raw(plan, last.i, last.t + t); had = this.props; this.joints.forEach((l, w) => { l.forEach((o, j) => { this.held[w][j].p.copy(o.position); this.held[w][j].q.copy(o.quaternion); }); this.both[w].feet.forEach((f, j) => Object.assign(this.feet[w][j], f)); }); }
    this.raw(plan, i, t);
    if (last) this.joints.forEach((l, w) => { l.forEach((o, j) => { o.position.lerpVectors(this.held[w][j].p, o.position, k); if (!this.both[w].even || !this.both[w].arms.some((a) => o === a.shoulder || o === a.elbow || o === a.hand)) o.quaternion.copy(this.held[w][j].q.slerp(o.quaternion, k)); }); if (this.both[w].even) for (const a of this.both[w].arms) armBetween(a, ...[a.shoulder, a.elbow, a.hand].map((o) => this.held[w][l.indexOf(o)].q), k); this.both[w].feet.forEach((f, j) => { for (const n of ['x', 'y', 'z', 'tip']) f[n] = mix(this.feet[w][j][n], f[n], k); }); });
    if (had) this.props = blend(had, this.props, k);
  }

  raw(plan, i, t) {
    const step = this.step = plan.steps[i]; this.t = t; this.i = i; this.end = step.length; this.clock = this.world.clock(i, t); this.off = this.set.position.z; this.looks = [[], []]; this.late = []; this.wet = 0; this.lang = this.world.lang;
    this.splashes = []; this.free = [false, false]; this.props = this.things(step, t); const where = this.where(step, t);
    this.both.forEach((who, w) => { rest(who); breathe(who, this.clock); blink(who, this.clock * (w ? 0.94 : 1.03) + w * 1.9, 'smile'); if (who.blink > 0) who.blink *= 1 - this.awake(t); this.place(w, where[w], t); });
    (this[`do_${step.act}`] ?? this.do_wait).call(this, step, t);
    for (const w of [0, 1]) this.gaze(w, this.looks[w]); for (const f of this.late) f(); this.sing(step, t); this.lap.set(where[1].seat ?? 0, this.knees);
  }
  /** Where the two are, and the things: sawan-acts.js says more. */
  where() { return [{ seat: 1 }, { seat: 1 }]; }
  things() { return {}; }
  place(w) { this.sit(w); }
  /** Where a palm is now, in the room. */
  palmOf(w, i, out) { return gripOf(this.both[w], i, out, 0.004, 0.62); }
  /** No blink on the great words. */
  awake(t) { let k = 0; for (const l of this.step.lines ?? []) k = Math.max(k, during(t, l.from - 0.3, l.to + 0.5, 0.2)); return k; }

  /* ---- what they can do; `w` is which of them, `e` how much ---- */

  /** On the edge of the veranda; the feet hang over the step and swing, each in its own time. `e`: how far from standing (where the group is now) to sitting. */
  sit(w, e = 1) {
    if (w) this.knees = 0; const who = this.both[w], a = SEATS[w], tall = who.leg * 0.985, hips = 0.118, c = this.clock, [x, z] = outOf(a.x, a.z), swing = [0, 1].map((i) => Math.sin(c * (w ? 2.9 : 3.7) + i * 2.6 + w)), g = who.group, half = Math.sin(Math.PI * e);
    g.position.set(mix(g.position.x, x, e), mix(g.position.y, F + hips - tall, e) + 0.05 * half, mix(g.position.z, z, e)); g.rotation.y = mix(g.rotation.y, a.turn, e); who.body.rotation.x += 0.05 * e + 0.22 * half;
    who.feet.forEach((foot, i) => { const to = { y: tall - who.half - who.ankle + 0.012 + 0.016 * Math.max(0, swing[i]), z: who.half + 0.005 + 0.052 * swing[i], x: (i ? 1 : -1) * 0.006, tip: 0.3 - 0.22 * swing[i] }; for (const n of ['x', 'y', 'z', 'tip']) foot[n] = mix(foot[n], to[n], e); });
    for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.07), -0.055, 0.045, [s * 0.3, -0.12, 1], [0, -1, -0.1], { much: e, hold: 'flat' }); }
  }
  /** Feet up out of the wet, knees together. */
  tuck(w, e) { if (e <= 0) return; const who = this.both[w]; if (w) this.knees = Math.max(this.knees, e); who.feet.forEach((f, i) => { f.z = mix(f.z, who.half * 0.5, e * 0.8); f.y += (0.085 + 0.02 * i) * e; f.x -= (i ? 1 : -1) * 0.02 * e; f.tip = mix(f.tip, 0.55, e); }); who.body.rotation.x -= 0.1 * e; who.hips.rotation.x -= 0.06 * e; }
  /** Places are given across as the set counts, and deep as the room does. `list` is [target, weight]; the rest goes out over the yard, to the rain. Targets: 'other', 'child', 'cloud', or a place. */
  gaze(w, list = [], head = 0.86) {
    const who = this.both[w], o = this.both[1 - w].group.position, h = who.group.position, c = this.clock, at = [h.x, h.y + who.eyesHigh, h.z + this.off];
    const way = (x, y, z) => { const dx = x - at[0], dy = y - at[1], dz = z - at[2]; return [Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz))]; };
    let [turn, up] = way(1.5 + 0.7 * Math.sin(c * 0.5 + w * 2), 0.95 + 0.4 * Math.sin(c * 0.37 + w), -0.9);
    for (const [what, e] of list) { if (e <= 0) continue; const [a, b] = way(...(what === 'other' ? [o.x, o.y + this.both[1 - w].eyesHigh, o.z + this.off + 0.12] : what === 'child' ? [-this.set.position.x, 1.24, 0.2] : what === 'cloud' ? [CLOUD[0] - this.set.position.x, CLOUD[1], CLOUD[2]] : what)), k = clamp01(e); turn = mix(turn, a, k); up = mix(up, b, k); }
    for (const [what, e] of list) if (what === 'cloud') head -= 0.3 * clamp01(e);
    // The head never goes so low that the face is lost: the eyes go the rest of the way.
    const put = (a) => [at[0] + Math.sin(turn) * Math.cos(a) * 2, at[1] + Math.sin(a) * 2, at[2] + Math.cos(turn) * Math.cos(a) * 2]; faceTo(who, ...put(Math.max(up, -0.12)), head, 0); who.head.rotation.x -= 0.75 * Math.max(0, who.body.rotation.x); this.show(w, this.free[w] ? 0.95 : 0.52); glance(who, ...put(up), 1);
  }
  /** However far one looks aside, the face stays to be read: the head turns no more than some 32 degrees from the child, and the eyes go the rest. */
  show(w, most = 0.52) {
    const who = this.both[w], to = Math.atan2(-this.set.position.x - who.group.position.x, 0.22 - who.group.position.z - this.off), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), base = who.group.rotation.y + who.hips.rotation.y + who.body.rotation.y, d = wrap(base + who.head.rotation.y - to), over = Math.abs(d) - most;
    if (over > 0) who.head.rotation.y = Math.min(1.25, Math.max(-1.25, wrap(to + Math.sign(d) * (most + 0.05 * Math.tanh(over * 3)) - base)));
  }
  laugh(w, e = 1) { if (e > 0.35) look(this.both[w], 'open', 'laugh'); }
  /** The shoulders shake in a laugh. */
  shake(w, t, e) { const who = this.both[w]; who.body.position.y += 0.006 * Math.sin(t * 21 + w) * e; who.body.rotation.x += 0.02 * Math.sin(t * 10.5 + w) * e; who.head.rotation.x -= 0.07 * e; }
  /** His hand under the water that runs from the roof, palm up; the fingers play in it. */
  dip(t, e, tickle = 1) {
    if (e <= 0) return; const who = this.both[0], k = smooth(e); who.body.rotation.x += 0.27 * k; who.body.rotation.y -= 0.3 * k; who.body.rotation.z -= 0.07 * k; who.hips.position.z += 0.012 * k;
    const x = CATCH[0] + 0.012 * Math.sin(t * 2.3), y = CATCH[2] + 0.014 * Math.sin(t * 3.1), z = CATCH[1] + this.off + 0.01 * Math.cos(t * 2.0);
    this.late.push(() => { palmAt(who, 1, x, y, z, [0.18, -0.05, 1], [0.05, 1, -0.05], { much: e, hold: 'give', along: 0.55 }); who.arms[1].digits.forEach(({ root }, f) => { root.rotation.x += 0.2 * Math.sin(t * 9 + f * 1.3) * e * tickle; }); this.wet = e > 0.93 ? 1 : 0; });
  }
  /** "Shoo!": the hand sweeps out and up to the cloud, the fingers first behind, then flung after. `beats`: when each stroke begins. */
  shoo(w, i, t, e, beats, big = 1) {
    if (e <= 0) return; const who = this.both[w], s = i ? 1 : -1; let k = 0, late = 0; for (const b of beats) { k = Math.max(k, during(t, b - 0.02, b + 0.52, 0.24)); late = Math.max(late, during(t, b + 0.09, b + 0.62, 0.22)); }
    const T = who.torso; palmTo(who, i, s * mix(0.1, who.wide + 0.1, k) + 0.05 * k, T * mix(0.74, 1.05, k * big), mix(0.17, 0.33, k), [s * mix(-0.25, 0.3, late), mix(-0.75, 0.8, late), mix(0.55, 0.75, late)], [0.05, mix(-0.5, 0.35, late), mix(-0.8, 0.9, late)], { much: e, hold: 'flat' }); fingers(who, i, 'soft', e * (1 - late) * 0.9);
    who.body.rotation.x += 0.05 * k * e; who.body.position.y += 0.006 * k * e;
  }
  /** One finger up to the cloud. */
  point(w, i, e, bob = 0) {
    if (e <= 0) return; const who = this.both[w], o = who.arms[i].shoulder.position, r = who.reach * 0.96; who.body.updateWorldMatrix(true, false); P.set(CLOUD[0], CLOUD[1] + bob, CLOUD[2]); who.body.worldToLocal(P); P.sub(o).normalize(); P.y = Math.max(P.y, w ? 1.15 : 0.85); P.z = Math.max(P.z, 0.25); if (w) P.x *= 0.35; P.normalize();
    armTo(who, i, o.x + P.x * r, o.y + P.y * r, o.z + P.z * r, e); fingers(who, i, 'one', e); who.arms[i].hand.quaternion.slerp(Q0.setFromEuler(E0.set(0, i ? -0.5 : 0.5, 0)), smooth(e));
  }
  /** Both hands up at the sides of the head, open: it comes down hard! */
  oh(w, e) { if (e <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.09), who.torso * 0.9, 0.15, [s * 0.25, 1, 0.15], [-s * 0.15, 0.1, 1], { much: e, hold: 'open' }); } who.body.position.y -= 0.012 * e; }
  /** An arm round him, or a small push with the shoulder. */
  nudge(w, t, e) { if (e <= 0) return; const s = w ? 1 : -1, k = Math.sin(t * 7) * 0.3 + 0.7; for (const n of [0, 1]) { const who = this.both[n], much = e * k * (n === w ? 1 : -0.55); who.body.rotation.z -= s * 0.13 * much; who.head.rotation.z -= s * 0.05 * much; } }
  /** The mouth of who sings, opened by the notes: he the first half, both the rest. */
  sing(step, t) {
    let k = 0, n = 0; (step.notes ?? []).forEach(([from, to, much], j) => { if (t > from - 0.08 && t < to + 0.06) { const v = much * after(t, from - 0.05, 0.1) * (1 - after(t, to - 0.09, 0.12)); if (v > k) { k = v; n = j; } } }); if (k <= 0.03) return;
    for (const w of [0, 1]) { const f = this.both[w].face.want, m = k * (w ? 0.9 : 1), round = [0.2, 0.2, 0.9, 0.35][n % 4]; f.top = mix(-0.07, -0.045, m); f.bottom = mix(0.03, -0.085, m); f.out = mix(0.06, -0.06, round * m); f.up = 0.06; f.jaw = 0.62 * m; f.cheek = 0.5; }
  }

  /* ---- the acts ---- */

  do_wait(step, t) { this.play(t, 1); }
  play() {}

  /** They wave to you; as the rhyme is named he puts his hand under the running water; and then he flicks it at her. */
  do_hello(step, t) {
    const N = step.at.name[this.lang] ?? step.at.name.en, flick = N + 3.35, [him, her] = this.both, hi = [during(t, 0.25, N - 0.25, 0.42), during(t, 0.45, N + 0.25, 0.42)]; this.play(t, after(t, flick + 2.6, 0.8));
    wave(him, 1, t, hi[0]); wave(her, 0, t * 0.94 + 0.6, hi[1]); this.laugh(0, hi[0]); this.laugh(1, hi[1]); this.looks[0].push(['child', 1 - after(t, N - 0.3, 0.35)]); this.looks[1].push(['child', 1 - after(t, N + 0.35, 0.35)]);
    // Under the water: it runs over his fingers. She bends to see.
    const under = during(t, N - 0.1, flick + 0.12, 0.42), sees = during(t, N + 0.5, flick + 0.1, 0.4), look0 = during(t, N + 0.1, flick - 1.0, 0.3), palm = [CATCH[0], CATCH[2] + 0.03, CATCH[1] + this.off]; this.dip(t, under); this.looks[0].push([palm, look0], ['child', during(t, N + 1.55, N + 2.7, 0.28)]);
    if (t > N + 0.3 && t < N + 1.1) look(him, 'wide', 'oh'); if (t > N + 1.1 && t < flick) this.laugh(0); this.shake(0, t, during(t, N + 1.2, N + 2.4, 0.3)); her.body.rotation.x += 0.16 * sees; her.body.rotation.y += 0.12 * sees; this.looks[1].push([palm, sees]); if (t > N + 1.0 && t < flick) this.laugh(1);
    // The flick: a look at her first, then the wet hand goes over; she squeals, hands up, and leans away; both laugh at you.
    const sly = during(t, flick - 0.75, flick + 1.9, 0.25), throwIt = during(t, flick + 0.05, flick + 0.75, 0.22), duck = during(t, flick + 0.26, flick + 1.7, 0.2); this.looks[0].push(['other', sly]); if (sly > 0.5) this.laugh(0);
    palmTo(him, 1, mix(0.12, -0.12, after(t, flick + 0.12, 0.2)), him.torso * 0.86, him.front + 0.17, [-0.85, 0.35, 0.5], [-0.35, 0.1, -1], { much: throwIt, hold: 'open' }); him.body.rotation.y -= 0.25 * throwIt;
    this.oh(1, duck); her.body.rotation.z += 0.2 * duck; her.head.rotation.z += 0.12 * duck; this.tuck(1, duck * 0.4); if (duck > 0.4) look(her, t < flick + 0.7 ? 'shut' : 'open', 'laugh'); this.looks[1].push(['other', during(t, flick + 0.7, flick + 2.2, 0.25)]);
    const both = during(t, flick + 1.8, flick + 3.4, 0.4); this.looks[0].push(['child', both]); this.looks[1].push(['child', during(t, flick + 2.1, flick + 3.6, 0.4)]); this.shake(0, t, during(t, flick + 0.6, flick + 2.4, 0.3)); this.shake(1, t, during(t, flick + 0.8, flick + 2.8, 0.3)); if (both > 0.4) { this.laugh(0); this.laugh(1); }
  }
  /** Water flies from his hand in step 1: seconds since, or a negative number. */
  flicked(step, t) { return step.act === 'hello' ? t - (step.at.name[this.world?.lang] ?? step.at.name.en) - 3.35 - 0.14 : -1; }

  /** "Rain, rain, go away": they look up at the great cloud and point; he shoos with one hand, she with both. It rains harder: feet up, oh!, and they laugh. */
  do_shoo(step, t) {
    const [l] = step.lines, [r1, r2, go, away] = l.words, [him, her] = this.both, answer = away[1] + 0.25, M = step.means?.[this.lang], calm = M ? M[1] + 2.4 : answer + 3.5, ohs = M ? Math.min(M[0] - 0.12, answer + 1.7) : answer + 1.7;
    this.play(t, Math.max(after(t, calm + 0.2, 0.9)));
    const line = (from, a, b, c, d, end, big) => {
      const up = during(t, from - 0.3, end + 0.3, 0.4), points = during(t, from - 0.22, c + 0.05, 0.26), waves = during(t, c - 0.2, end + 0.5, 0.26), bobs = 0.35 * (during(t, a, a + 0.4, 0.18) + during(t, b, b + 0.4, 0.18));
      this.looks[0].push(['cloud', up]); this.looks[1].push(['cloud', up]); this.both.forEach((who) => { who.body.rotation.y += 0.2 * up; who.body.rotation.x -= 0.03 * up; });
      this.point(0, 1, points * big, bobs); this.point(1, 1, points * big, bobs * 0.8); squash(him, 0.25 * during(t, a - 0.05, a + 0.3, 0.14)); squash(her, 0.2 * during(t, b - 0.05, b + 0.3, 0.14));
      const strokes = [c - 0.04, d - 0.02, d + (end - d) * 0.62]; this.shoo(0, 1, t, waves * big, strokes, big); for (const i of [0, 1]) this.shoo(1, i, t, waves * big, strokes.map((s) => s + 0.07 + 0.03 * i), big);
      her.body.rotation.z += 0.06 * Math.sin((t - c) * 7) * waves; him.head.rotation.z -= 0.08 * waves;
    };
    line(r1[0], r1[0], r2[0], go[0], away[0], away[1], 1);
    // It answers.
    const pour = M ? Math.max(during(t, answer + 0.25, M[0] - 0.1, 0.3), during(t, M[1] + 0.1, calm, 0.35)) : during(t, answer + 0.25, calm, 0.35), laughs = during(t, M ? M[1] + 0.15 : answer + 1.35, calm + 0.6, 0.4), turns = M ? M[1] + 0.1 : answer + 1.25;
    for (const w of [0, 1]) { this.oh(w, during(t, answer + 0.3 + 0.1 * w, ohs + 0.1 * w, 0.24)); this.tuck(w, pour * (w ? 0.5 : 0.6)); this.looks[w].push(['cloud', during(t, answer, answer + 1.2 + 0.15 * w, 0.3)], ['other', during(t, turns + 0.1 * w, turns + 1.25, 0.3)], ['child', during(t, turns + 1.25, calm + 0.5, 0.3)]); if (t > answer + 0.25 && t < answer + 1.3) look(this.both[w], 'wide', 'gasp'); if (laughs > 0.35) this.laugh(w); this.shake(w, t, laughs); } this.nudge(1, t, during(t, turns + 0.25, turns + 1.55, 0.35));
    // In the languages that tell the meaning: once more, smaller.
    if (M) { const long = M[1] - M[0], at = (k) => M[0] + long * k; line(M[0], at(0.02), at(0.26), at(0.5), at(0.68), at(0.96), 0.82); }
  }
}
