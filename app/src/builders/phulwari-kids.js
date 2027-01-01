/**
 * A girl of five and a boy of four, each on a low mossy log in the grass behind the
 * flowers of "तितली रानी" (phulwari.js), their bare feet before them, leaning in over them. The child who watches is as small
 * as a flower; they are as large as real children are then: the kit's figures,
 * all of one group, twice and more their size.
 *
 * Their eyes go where Titli Rani goes. On the beat of the song they sway; they point at
 * her, whisper to each other, copy her feelers with two fingers and her wings with both
 * arms. Nobody rests with half shut eyes: they look with wide ones, or laugh with two
 * bows. What they do in each step is below, by its act.
 *
 * FLOW: for the first second of a step each joint is mixed out of the last step
 * going on, so nothing jumps. All is a sum of the second of the step.
 */
import { blink, breathe, faceTo, fingers, glance, gripOf, namaste, palmAt, palmTo, person, rest, unmake } from './jadu-folk.js';
import { living } from './manghar-skin.js';
import { lighter, plainShadow } from './bhedbaada-light.js';
import { barefoot, fringe, lap, look, mop } from './sawan-kids.js';
import { TAU, after, clamp, clamp01, during, mix, net, numbers, quiet, smooth, some } from './phulwari-stuff.js';
import { WAIT, byeTimes, flowerTimes, lovelyTimes, nectarTimes } from './phulwari-acts.js';
import { CUP, TWIG, cleverTimes } from './phulwari-flight.js';
import { hold } from './phulwari-touch.js';

const FLOW = 1.0, P = new THREE.Vector3(), Q0 = new THREE.Vector3(), Q = new THREE.Quaternion();
export const BIG = 2.35;
const FOLK = [
  { pieces: 0.8, leg: 0.37, torso: 0.335, head: 0.228, wide: 0.124, arm: 0.375, dress: 'tee', shoes: 'bare', hair: 'straight', skin: '#b87b52', locks: '#1d120c', top: '#f0e4cb', bottom: '#7f9bb8', trim: '#d8c39a', collar: '#d8c39a', seed: 1.7,
    face: { eye: 0.224, tall: 1.14, brow: 0.029, arch: 0.058, browTilt: 0.05, cheek: 0.1, jaw: 0.12, chin: 0.04, broad: 1.0, nose: 0.086, noseWide: 0.08, ear: 0.225, mouth: 0.21, lip: '#b0604f', softLips: true } },
  { pieces: 0.8, leg: 0.375, torso: 0.385, head: 0.226, wide: 0.13, arm: 0.41, dress: 'frock', shoes: 'bare', hair: 'plaits', skin: '#b47d57', locks: '#2a1710', top: '#d9a9a0', bottom: '#d9a9a0', trim: '#fbf1dd', ribbon: '#f3e0b0', sash: '#fbf1dd', seed: 0.6,
    face: { broad: 0.95, jaw: 0.15, chin: 0.06, lash: 1, eye: 0.216, tall: 1.13, slant: 0.05, brow: 0.025, arch: 0.066, browTilt: 0.045, iris: 'eyeWarm', nose: 0.092, noseWide: 0.073, mouth: 0.22, lip: '#c9605a', cheek: 0.075, softLips: true } },
];
/** Where they sit (in the numbers of the set) and which way they are turned; how high their hips are, and how far before them their feet stand (in their own numbers). */
const HIPS = 0.152, FEET = 0.236;
export const PLACE = [{ x: -2.95, z: -3.95, turn: 0.54 }, { x: 3.06, z: -4.0, turn: -0.56 }];
const ofHead = (who, j) => { for (let o = j; o; o = o.parent) if (o === who.head) return true; return false; };
function darkEyes(who) { for (const { geometry } of who.skinOf.meshes) { const m = geometry.getAttribute('made'); for (let i = 0; i < m.count; i += 1) if (Math.abs(m.getX(i) - 1) < 0.02 && Math.abs(m.getY(i) - 0.12) < 0.01) m.setY(i, 1); m.needsUpdate = true; } }

/** Yellow pollen on the tip of a nose: grains on a small cap that sits over it; it is shown after they have smelled at a flower. */
function dusted(who) {
  const R = who.R, g = net(6, 14, (i, j) => { const a = -j * TAU, u = i * 1.25; return [Math.sin(u) * Math.cos(a) * 0.125 * R, Math.sin(u) * Math.sin(a) * 0.1 * R, Math.cos(u) * 0.115 * R]; }), map = numbers(96, 48, (u, v) => { const k = some(Math.floor(u * 40) + 50 * Math.floor(v * 14), 77), soft = 1 - smooth((v - 0.35) / 0.6); return [1, 0.66 + 0.2 * k, 0.08 + 0.12 * k, clamp01(soft * 1.45 - 0.85 * k)]; }, { srgb: true, repeat: true });
  const m = quiet(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, emissive: '#6a3c00', emissiveIntensity: 0.4 }))); m.position.set(0, 0.7 * R, R * 0.945); m.renderOrder = 3; m.visible = false; who.head.add(m); return m;
}

export class Kids {
  constructor(set) {
    this.set = set; this.ground = new THREE.Group(); this.ground.scale.setScalar(BIG); set.add(this.ground);
    this.both = FOLK.map((spec) => { const who = person(spec); barefoot(who); living(who); darkEyes(who); plainShadow(who, 0.07); lighter(who, 0.0175, (j) => ofHead(who, j) && !who.plaits?.includes(j)); this.ground.add(who.group); return who; }); lap(this.both[1]).set(1, 0.5); this.hair = [mop(this.both[0]), fringe(this.both[1])];
    this.noses = this.both.map((w) => dusted(w)); this.joints = this.both.map((w) => [w.group, w.hips, w.body, w.head, w.swing, ...w.arms.flatMap((a) => [a.shoulder, a.elbow, a.hand, ...a.digits.flatMap((d) => [d.root, d.mid])])]); this.held = this.joints.map((l) => l.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() })));
  }
  remove() { this.noses.forEach((m) => { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); }); this.both.forEach(unmake); this.hair.forEach((m) => m.geometry.dispose()); }

  /** `world`: { origin(i), clock(i, t), lang, titli(i, t): where her head is }. */
  act(plan, i, t, world) {
    this.world = world; this.plan = plan; const last = t < FLOW ? world.origin(i) : null, k = smooth(t / FLOW); if (last) { this.raw(last.i, last.t + t); this.joints.forEach((l, w) => l.forEach((o, j) => { this.held[w][j].p.copy(o.position); this.held[w][j].q.copy(o.quaternion); })); }
    const was = this.noses.map((n) => (last ? n.userData.on : 0)); this.raw(i, t); this.noses.forEach((n, w) => { const on = last ? mix(was[w], n.userData.on, k) : n.userData.on; n.visible = on > 0.02; n.material.opacity = on; }); if (last) this.joints.forEach((l, w) => l.forEach((o, j) => { o.position.lerpVectors(this.held[w][j].p, o.position, k); o.quaternion.copy(this.held[w][j].q.slerp(o.quaternion, k)); }));
  }
  sec(v) { return typeof v === 'number' ? v : v?.[this.world.lang] ?? v?.en ?? 0; }
  raw(i, t) {
    for (const n of this.noses) n.userData.on = 0; const step = this.plan.steps[i], clock = this.world.clock(i, t); this.t = t; this.i = i; this.clock = clock; this.her = this.world.titli(i, t); this.gazes = [[], []]; this.lean = [0.27, 0.27]; this.bend = [0, 0]; this.late = []; this.quiet = 0;
    this.both.forEach((who, w) => { const at = PLACE[w]; rest(who); breathe(who, clock); blink(who, clock * (w ? 0.93 : 1.04) + w * 1.7, 'smile'); this.sit(who, w); if (who.blink > 0) who.blink *= 1 - this.awake(step, t); who.group.position.set(at.x / BIG, 0, at.z / BIG); who.group.rotation.set(0, at.turn, 0); });
    (this[`do_${step.act}`] ?? this.do_wait).call(this, step, t);
    if (this.world.sight) for (const w of [0, 1]) this.gazes[w].push([this.world.sight.to, this.world.sight.k * 0.75]);
    // The right card: they are glad too, and clap a little.
    { const g = this.world.won; if (g?.i === i && t > g.at) for (const w of [0, 1]) { this.clap(w, during(t, g.at + 0.25 + w * 0.15, g.at + 2.1, 0.35)); if (t > g.at + 0.2 + w * 0.15 && t < g.at + 2.7) this.mouth(w, 'laugh', t < g.at + 1.7 ? 'happy' : 'open'); } }
    for (const w of [0, 1]) this.answer(w);
    this.both.forEach((who, w) => {
      // On the beat they sway, more while the song is sung; the head goes the other way.
      const o = (clock / this.plan.beat) * Math.PI / 2 + w * 0.7, s = Math.sin(o), sung = step.lines?.length ? during(t, step.lines[0].from - 0.6, step.sung + 0.4, 0.8) : 0, much = 0.02 + 0.045 * sung * (1 - (this.quiet ?? 0)); who.body.rotation.x += this.lean[w] + 0.6 * much * Math.sin(o * 2); who.body.rotation.z += much * s + this.bend[w]; who.head.rotation.z -= 0.8 * (much - 0.02) * s; who.head.rotation.x += 0.7 * (much - 0.02) * Math.abs(Math.sin(o * 2)); });
    this.set.updateMatrixWorld(); for (const f of this.late) f(); for (const w of [0, 1]) this.see(w);
  }
  /** On the log: the knees a little higher than the hips, the bare feet on the ground; now and then the toes of one foot tap to the song. */
  sit(who, w) { who.hips.position.set(0, HIPS, -0.02); who.feet.forEach((f, i) => { const o = (this.clock / this.plan.beat) * Math.PI, tap = during((this.clock + w * 3.1 + i * 5.3) % 10.6, 1.0, 4.4, 0.5) * Math.max(0, Math.sin(o)); f.x = (i ? 1 : -1) * 0.014; f.y = 0.012 * tap; f.z = FEET + (i ^ w ? 0.016 : -0.012); f.tip = -0.34 * tap; }); }
  /** Touched: a look at the child and a wave; touched again: a giggle that shakes the shoulders. The hand that waves is the outer one, so no face is covered. */
  answer(w) {
    const who = this.both[w], i = w ? 1 : 0, s = i ? 1 : -1; this.world.touch?.of(w ? 'girl' : 'boy', (n, t) => {
      const k = hold(t, 0.22, 1.9, 0.6); this.gazes[w].push(['child', hold(t, 0.15, 2.1, 0.5)]); if (k > 0.3) this.mouth(w, 'laugh', n ? 'happy' : 'open');
      if (n) { this.lean[w] += k * (0.05 + 0.035 * Math.sin(t * 19)); who.head.rotation.z += -s * 0.13 * k; who.hips.position.y += 0.008 * k * Math.abs(Math.sin(t * 9.5)); return; }
      const wave = Math.sin(Math.max(0, t - 0.2) * 11); this.late.push(() => palmTo(who, i, s * (who.wide * 2.7 + 0.03 * wave), who.torso * 1.62, who.front + 0.06, [s * (0.12 + 0.38 * wave), 1, 0.05], [0, 0.05, 1], { much: k, hold: 'flat' }));
    }, this.back ?? 0);
  }
  /** Nobody blinks on the great moments. */
  awake(step, t) { const name = step.at?.name, w = step.lines?.[0]?.words; let k = name === undefined ? 0 : during(t, this.sec(name) - 0.8, this.sec(name) + 1.8, 0.2); if (w && step.act !== 'all') k = Math.max(k, during(t, w[0][0] - 0.2, w.at(-1)[1] + 0.9, 0.2)); return k; }
  /** Look at places of the set: [[x, y, z] or 'child' or 'other', how much]; at first at her. The head goes a part of the way, the eyes the rest, and the face stays to be seen. */
  see(w) {
    const who = this.both[w]; let to = [...this.her]; for (const [what, k] of this.gazes[w]) { if (k <= 0) continue; const p = what === 'child' ? [-this.set.position.x, 1.26 - this.set.position.y, 0.3 - this.set.position.z] : what === 'other' ? this.eyesOf(1 - w) : what; to = to.map((v, n) => mix(v, p[n], clamp01(k))); }
    this.set.updateMatrixWorld(); who.body.updateWorldMatrix(true, false); P.set(...to); this.set.localToWorld(P); const world = P.clone(); who.body.worldToLocal(P); P.sub(who.head.position); P.y -= who.R * 0.9; const yaw = Math.atan2(P.x, Math.max(0.02, P.z)), pitch = Math.atan2(P.y, Math.hypot(P.x, P.z)), base = who.group.rotation.y + who.body.rotation.y, at = PLACE[w], free = Math.atan2(-at.x, 0.3 - at.z), want = yaw * 0.72, most = 0.5, y = clamp(base + want, free - most, free + most) - base;
    who.head.rotation.y += y; who.head.rotation.x += clamp(-pitch * 0.7, -0.55, 0.32); glance(who, world.x, world.y, world.z, 1);
  }
  eyesOf(w) { return w ? [2.42, 1.72, -3.5] : [-2.39, 1.6, -3.42]; }
  /** A palm at a place of the set (reached for when the body leans as it will): `f` where its fingers point, `n` where it looks, both as the body sees it. */
  hand(...a) { this.late.push(() => this.reach(...a)); }
  exact(...a) { this.late.push(() => this.reachExactly(...a)); }
  reach(w, i, [x, y, z], f, n, how) { P.set(x, y, z); this.set.localToWorld(P); palmAt(this.both[w], i, P.x, P.y, P.z, f, n, how); }
  /** The same, but exactly there: the wrist bends only so far, so what is missing is added to where the arm goes. */
  reachExactly(w, i, at, f, n, how) {
    const { shoulder, elbow, hand } = this.both[w].arms[i], was = [shoulder, elbow, hand].map((o) => o.quaternion.clone()), back = () => [shoulder, elbow, hand].forEach((o, q) => o.quaternion.copy(was[q])), to = [...at], p = new THREE.Vector3();
    for (let k = 0; k < 4; k += 1) { back(); this.reach(w, i, to, f, n, { ...how, much: 1 }); this.palm(w, i, p); to[0] += at[0] - p.x; to[1] += at[1] - p.y; to[2] += at[2] - p.z; } back(); this.reach(w, i, to, f, n, how);
  }
  /** A hand at ease: on the knee. */
  knee(w, i, much = 1, bow = 0) { if (much <= 0) return; /* `bow`: how much further than usual the body leans over the knees */ const who = this.both[w], s = i ? 1 : -1, b = Math.sin(this.clock * 1.7 + i * 2 + w); palmTo(who, i, s * (who.wide * 0.66), (w ? 0.176 : 0.146) + 0.19 * bow + 0.003 * b, w ? 0.165 : 0.158, [-s * 0.3, -0.5, 1], [0, -1, -0.45], { much, hold: 'soft' }); }
  /** Both hands joined under the chin in wonder. */
  wonder(w, much) { if (much <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * 0.022, who.torso * 0.86, who.front + 0.13, [-s * 0.35, 0.9, 0.1], [-s, -0.1, -0.1], { much, hold: 'soft' }); } }
  clap(w, much) { if (much <= 0) return; const who = this.both[w], gap = 0.014 + 0.07 * Math.abs(Math.sin((this.clock / this.plan.beat) * Math.PI / 2 + w * 0.2)); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * gap, who.torso * 0.74, who.front + 0.15, [-s * 0.1, 1, 0.45], [-s, 0, 0.05], { much, hold: 'flat' }); } }
  /** Arms spread as wings, and they beat: `beat` -1 down to 1 up. */
  wings(w, much, beat) { if (much <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1, /* the outer arm is bent, so that its hand stays in the picture */ far = i === w ? 2.45 : 3.2; palmTo(who, i, s * who.wide * far, who.torso * (1.02 + 0.4 * beat), who.front * 0.5 + 0.05, [s, (i === w ? 0.55 : 0.25) + 0.5 * beat, 0.12], [0, -1, 0.25], { much, hold: 'open' }); } this.bend[w] += 0; who.hips.position.y += 0.012 * much * Math.max(0, -beat); }
  /** A hand that waves, the outer one, clear of the face. */
  wave(w, much) { if (much <= 0) return; const who = this.both[w], i = w ? 1 : 0, s = i ? 1 : -1, o = Math.sin(this.clock * 8.4 + w); palmTo(who, i, s * (who.wide * 2.7 + 0.03 * o), who.torso * 1.62, who.front + 0.06, [s * (0.12 + 0.38 * o), 1, 0.05], [0, 0.05, 1], { much, hold: 'flat' }); }
  /** Both hands on the heart. */
  heart(w, much) { if (much <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * 0.028, who.torso * (0.68 + 0.05 * i), who.front + 0.035 + 0.02 * i, [-s, 0.35, 0.05], [0, 0, -1], { much, hold: 'flat' }); } }
  /** A face. Who only looks has wide awake eyes; who laughs has bows for eyes most of the time, and looks up in between. */
  mouth(w, kind, eyes = 'open') { const joy = kind === 'laugh' && eyes === 'open' && (this.clock * (w ? 0.93 : 1.04) + w * 1.3) % 3.1 < 1.9, want = this.both[w].face.want; look(this.both[w], joy ? 'happy' : eyes, kind); if (!joy && eyes === 'open') { want.low = 0.03; want.wide = 0.55; } }
  /** A hand goes from the knee up to a high place on a bow round the outside, `k` of the way. (Only turning the joints from one pose to the other could flip the arm over: here the hand itself has a path.) */
  raise(w, i, to, f, n, k, hold) {
    const who = this.both[w], s = i ? 1 : -1, m = 1 - k, a = [s * who.wide * 0.66, w ? 0.176 : 0.146, w ? 0.165 : 0.158], b = [s * who.wide * 2.3, who.torso * 0.8, who.front + 0.16], on = to.map((v, q) => m * m * a[q] + 2 * m * k * b[q] + k * k * v), turn = (p, q) => p.map((v, j) => mix(v, q[j], k));
    palmTo(who, i, ...on, turn([-s * 0.3, -0.5, 1], f), turn([0, -1, -0.45], n), { much: smooth(k / 0.15), hold });
  }
  /** A finger up on each side of the head, clear of the hair: her feelers. They nod to the beat. */
  feelers(w, much) { if (much <= 0) return; const who = this.both[w], o = Math.sin((this.clock / this.plan.beat) * Math.PI + w); for (const i of [0, 1]) { const s = i ? 1 : -1; this.raise(w, i, [s * who.R * (w ? 1.24 : 1.2), who.torso + who.R * 1.2, 0.05], [s * (0.22 + 0.16 * o), 1, 0.05 + 0.1 * o], [-s * 0.25, 0.05, 1], much, 'one'); } who.head.rotation.z += 0.07 * much * Math.sin((this.clock / this.plan.beat) * Math.PI / 2); }
  /** A finger that shows where to look: beside the breast, on the side of the middle, below every face. */
  point(w, [x, y, z], much, i = w ? 0 : 1) {
    if (much <= 0) return; this.late.push(() => { const who = this.both[w], s = i ? 1 : -1; P.set(x, y, z); this.set.localToWorld(P); who.body.updateWorldMatrix(true, false); who.body.worldToLocal(P); const from = [s * who.wide * 1.5, who.torso * 0.72, who.front + 0.09], d = P.sub(Q0.set(...from)).normalize(), jab = 0.018 * Math.max(0, Math.sin((this.clock / this.plan.beat) * Math.PI)); palmTo(who, i, from[0] + d.x * (0.13 + jab), from[1] + d.y * (0.09 + jab), from[2] + d.z * (0.1 + jab), [d.x, d.y, d.z], [s * -0.5, -0.6, 0.1], { much, hold: 'one' }); });
  }
  /** One leans over to the other and says something behind a hand; the other leans too, and listens. */
  whisper(w, much) {
    if (much <= 0) return; const to = 1 - w, lean = (v) => (v ? 1 : -1) * 0.15; this.bend[w] += lean(w) * much; this.bend[to] += lean(to) * 0.75 * much; const who = this.both[w], i = w ? 0 : 1, s = i ? 1 : -1, o = Math.sin(this.clock * 9); palmTo(who, i, s * who.R * 0.74, who.torso + who.R * 0.42, who.front + who.R * 0.62, [-s * 0.15, 1, 0.12], [-s, 0.1, -0.25], { much, hold: 'flat' });
    this.gazes[w].push(['other', much * 0.85]); this.gazes[to].push(['other', much * 0.8]); if (much > 0.5) { this.mouth(w, o > 0.1 ? 'oh' : 'soft'); this.mouth(to, 'laugh', this.clock % 1.9 > 0.9 ? 'happy' : 'open'); } this.both[to].head.rotation.x += 0.07 * much * Math.sin(this.clock * 6.3);
  }
  /** Where a palm is, in the numbers of the set. */
  palm(w, i, out) { gripOf(this.both[w], i, out, 0.004, 0.42); return this.set.worldToLocal(out); }

  do_wait() { for (const w of [0, 1]) { for (const i of [0, 1]) this.knee(w, i); this.gazes[w].push(['child', during((this.clock + w * 2.4) % 6.1, 3.6, 5.2, 0.4) * 0.9]); this.mouth(w, 'smile'); } }

  do_hello(step, t) {
    const N = this.sec(step.at.name), go = N - 0.85, sun = go - 1.35, leaf = [TWIG[0], TWIG[1] - 0.45, TWIG[2]];
    for (const w of [0, 1]) {
      const wow = after(t, N - 0.55 + w * 0.12, 0.25), glad = after(t, N + 0.75 + w * 0.2, 0.3), bow = during(t, N + 1.7 + w * 0.15, N + 3.0, 0.4); for (const i of [0, 1]) this.knee(w, i, 1 - 0.0 * wow);
      // Before: a look at the child, a look at each other, then the light on that leaf.
      this.gazes[w].push(['child', during(t, 0.1, sun - 0.1, 0.35)], ['other', during(t, sun - 0.5, sun + 0.35, 0.25) * 0.8], [leaf, during(t, sun + 0.3 + w * 0.15, go + 0.2, 0.3)]); this.mouth(w, 'smile'); if (t > sun + 0.4 + w * 0.15) this.mouth(w, 'soft', 'wide'); if (wow > 0.3) this.mouth(w, 'oh', 'wide'); if (glad > 0.3) this.mouth(w, 'laugh');
      this.lean[w] = 0.3 + 0.08 * after(t, sun + 0.3, 0.7) * (1 - after(t, go, 0.3)) - 0.16 * wow + 0.1 * glad; if (w) { this.point(1, leaf, during(t, sun + 0.35, N - 0.45, 0.35)); } this.wonder(w, during(t, N - 0.5 + w * 0.15, N + 1.7, 0.35)); if (bow > 0) { namaste(this.both[w], bow, bow * 0.9); } if (t > N + 3.0) this.gazes[w].push(['child', during((t - N + w * 1.7) % 4.4, 2.4, 3.6, 0.35) * 0.8]);
    }
    this.whisper(1, during(t, N + 4.4, N + 6.6, 0.5));
  }
  do_queen(step, t) {
    const w0 = step.lines[0].words, up = w0[0][0], crown = w0[3][0], all = w0[3][1] + 0.3 + WAIT, ends = Math.max(all + 1.6, this.sec(step.yours) - 1.4);
    for (const w of [0, 1]) { const wow = during(t, crown + 0.05 + w * 0.1, crown + 0.7, 0.2), clap = during(t, all + w * 0.15, ends + 0.2, 0.35); for (const i of [0, 1]) this.knee(w, i, 1); this.lean[w] = 0.3 - 0.15 * during(t, up + 0.1, ends + 1.2, 0.6); if (w) this.wonder(w, during(t, up + 0.3, crown + 0.5, 0.4)); else this.point(0, this.her, during(t, up + 0.05, crown + 0.2, 0.35)); if (t > w0[3][1] + 0.5) this.mouth(w, 'laugh'); this.feelers(w, during(t, w0[3][1] + 0.5 + w * 0.2, all + 0.15, 0.5)); this.clap(w, clap); this.mouth(w, 'smile'); if (t > up && t < crown) this.mouth(w, 'soft', 'wide'); if (wow > 0.4) this.mouth(w, 'oh', 'wide'); if (clap > 0.4) this.mouth(w, 'laugh', w && t % 3 > 1.8 ? 'happy' : 'open'); if (t > ends + 0.4) this.gazes[w].push([w ? 'other' : 'child', during((t + w * 2) % 5, 2.5, 3.9, 0.35) * 0.85]); }
  }
  do_clever(step, t) {
    const { trap, tap, lands, his, ask } = cleverTimes(step, this.sec(step.clip)), c = this.world.called(this.i), HAND = this.world.hands[1], HIS = this.world.hands[0];
    { // The boy: two hands come together round her, quick; and there is nothing in them.
      const w = 0, who = this.both[0], reach = after(t, 0.15, 0.5) * (1 - after(t, tap + 0.35, 0.6)), shut = after(t, trap - 0.16, 0.16), opens = after(t, trap + 0.55, 0.3), gap = mix(mix(0.32, 0.055, shut), 0.12, opens), at = [CUP[0] - 0.02, mix(CUP[1], 0.98, opens), CUP[2]], still = after(t, his - 1.9, 0.9); for (const i of [0, 1]) this.knee(w, i, 1);
      if (reach > 0) for (const i of [0, 1]) { const s = i ? 1 : -1; this.hand(w, i, [at[0] + s * gap * 0.93, at[1] + 0.03 * Math.sin(this.clock * 3 + i), at[2] + s * gap * 0.4], [-s * 0.25, mix(0.75, 0.5, opens), 0.8], [-s, mix(-0.1, 0.8, opens), -0.15], { much: reach, hold: 'give' }); }
      this.lean[0] = 0.3 + 0.12 * reach * (1 - opens) - 0.05 * during(t, tap, tap + 0.5, 0.15); this.mouth(0, 'smile'); if (t > 0.3 && t < trap) this.mouth(0, 'soft', 'wide'); if (t > trap + 0.15 && t < tap) this.mouth(0, 'oh', 'wide'); this.gazes[0].push([[at[0], at[1], at[2]], during(t, trap - 0.1, tap - 0.1, 0.12)]); if (t > tap - 0.02 && t < tap + 0.45) this.mouth(0, 'gasp', 'wide'); if (t >= tap + 0.45 && t < tap + 1.6) this.mouth(0, 'laugh', 'happy'); who.head.rotation.x -= 0.12 * during(t, tap, tap + 0.5, 0.1); who.head.rotation.z += 0.07 * during(t, lands + 0.8, his - 1.6, 0.5);
      // Then he does as his sister does.
      if (still > 0) { this.exact(0, 1, HIS, [0.8, 0.4, 0.8], [0, 1, -0.32], { much: still, hold: 'flat' }); if (t < his + 1.6) this.mouth(0, 'soft', 'wide'); else this.mouth(0, 'laugh'); }
    }
    { // The girl: one open hand, quite still.
      const out = Math.max(after(t, tap - 0.5, 0.8) * (1 - after(t, his + 0.5, 0.9)), after(t, his + 1.7, 0.7)), w = 1; for (const i of [0, 1]) this.knee(w, i, 1); if (out > 0) this.exact(1, 0, [HAND[0], HAND[1] - 0.02 * during(t, lands, lands + 0.4, 0.12), HAND[2]], [-0.8, 0.4, 0.8], [0, 1, -0.32], { much: out, hold: 'flat' }); this.mouth(1, 'soft'); if (t < tap) this.mouth(1, 'smile'); if (t > lands - 0.1 && t < lands + 0.8) this.mouth(1, 'oh', 'wide'); if (t >= lands + 0.8) this.mouth(1, 'smile'); if (t > his + 1.7) this.mouth(1, 'smile'); if (t > c + 1.6 && t < c + 2.3) this.mouth(1, 'oh', 'wide'); if (t >= c + 2.3) this.mouth(1, 'laugh', 'happy'); this.lean[1] = 0.3 + 0.03 * out; this.bend[1] = -0.13 * out; this.gazes[1].push(['child', during(t, ask + WAIT + 0.6, ask + WAIT + 1.6, 0.3) + during(t, his + 2.2, his + 3.4, 0.35)], [this.eyesOf(0), during(t, his - 1.6, his - 0.4, 0.3) * 0.9]);
    }
  }
  do_wings(step, t) {
    const w0 = step.lines[0].words, open = w0[0][0], ends = w0[2][1], M = Math.max(ends + 0.7, step.sung + 0.1), all = M + 0.6 + WAIT; for (const w of [0, 1]) { const clap = during(t, all + 0.1 + w * 0.2, all + 1.9, 0.35); for (const i of [0, 1]) this.knee(w, i, 1); this.wonder(w, during(t, open + w * 0.2, M + 0.4, 0.4)); this.lean[w] = 0.27 - 0.2 * during(t, open - 0.3, M + 0.3, 0.5); this.bend[w] += (w ? -0.1 : 0.12) * during(t, open - 0.3, M + 0.3, 0.5); this.wings(w, during(t, M + 0.45 + w * 0.2, all + 0.1, 0.35), Math.sin((this.clock / this.plan.beat) * Math.PI / 2 + w)); this.mouth(w, 'soft', 'wide'); if (t > w0[1][0] && t < w0[1][0] + 0.7) this.mouth(w, 'oh', 'wide'); if (t >= w0[1][0] + 0.7) this.mouth(w, 'laugh'); if (t > M + 0.6) this.mouth(w, 'laugh'); this.clap(w, clap); if (clap > 0.4) this.mouth(w, 'laugh', w ? 'happy' : 'open'); if (t > all + 2.2 + w) this.gazes[w].push(['child', during((t + w * 2.2) % 5.2, 2.8, 4.2, 0.35) * 0.85]); }
    this.whisper(0, during(t, all + 1.9, all + 4.0, 0.45));
  }

  /** LOVELY: she comes to each of them; and then all of them love her. */
  do_lovely(step, t) {
    const T = lovelyTimes(step); for (const w of [0, 1]) {
      const at = w ? T.girl : T.boy, by = during(t, at - 0.25, at + 1.1, 0.25), all = after(t, T.all + w * 0.15, 0.35), who = this.both[w]; for (const i of [0, 1]) this.knee(w, i, 1); this.heart(w, during(t, T.all + w * 0.15, T.all + 2.6, 0.4)); this.wonder(w, during(t, at - 0.5, at + 1.2, 0.4)); this.point(w, this.her, during(t, w ? T.boy - 0.1 : T.girl - 0.3, w ? T.snail + 0.5 : T.boy - 0.7, 0.3)); this.feelers(w, during(t, T.ask - 0.15 + w * 0.15, T.all + 0.1, 0.42)); this.mouth(w, 'smile'); if (t > T.ask - 0.1) this.mouth(w, 'laugh'); if (by > 0.3) this.mouth(w, 'laugh', t > at + 0.35 ? 'happy' : 'open'); if (all > 0.3) this.mouth(w, 'laugh', t % 2.6 > 1.3 + w * 0.5 ? 'happy' : 'open');
      who.head.rotation.z += (w ? 1 : -1) * (0.1 * by + 0.1 * during(t, T.all, T.all + 2.6, 0.4) * Math.sin(t * 3.2)); this.lean[w] += -0.04 * by; this.gazes[w].push(['child', during((t + w * 1.6) % 4.4, 2.0, 3.4, 0.35) * 0.85 * after(t, T.all + 2.4, 0.5)]);
    }
  }
  /** FLOWER: their heads go with her from flower to flower; on the two bells they nod too. */
  do_flower(step, t) {
    const T = flowerTimes(step, this.plan.beat), [m, , h] = T.lands.map((l) => l[1]); for (const w of [0, 1]) {
      const all = during(t, T.all + w * 0.2, T.all + 1.9, 0.35), who = this.both[w]; for (const i of [0, 1]) this.knee(w, i, 1); { /* each shows her the flower on its side */ const p = T.lands[1][1]; this.point(w, this.world.flower(w ? 'pale' : 'marigold'), w ? during(t, (m + p) / 2 - 0.1, p + 0.7, 0.3) : during(t, 0.1, m + 0.75, 0.3)); } this.wonder(w, during(t, h - 0.1 + w * 0.2, T.all + 0.1, 0.35)); this.clap(w, all); this.mouth(w, t < m ? 'smile' : 'laugh'); for (const b of T.bells) who.head.rotation.x += 0.16 * Math.sin(Math.PI * clamp01((t - b) / 0.36)); if (t > T.bells[1] + 0.4 && t < T.all) this.mouth(w, 'soft', 'wide'); if (all > 0.4) this.mouth(w, 'laugh', w ? 'open' : 'happy'); this.lean[w] += 0.05 * during(t, 0.3, h + 1, 0.5); this.gazes[w].push(['child', during((t + w * 2) % 5, 2.5, 3.9, 0.35) * 0.85 * after(t, T.all + 2.2, 0.5)]);
    }
  }
  /** How far each leans to its own flower to smell at it in step 7: the girl to the second hibiscus, the boy to the gold marigold. */
  sniffs(step, t, w) { const T = nectarTimes(step), a = T.turn + 0.7 + w * 0.35; return during(t, a, a + 2.3, 0.8); }
  /** A hand, the outer one, holds the flower by its stalk, just under its head. */
  stalk(w, much) { const at = this.world.head(w ? 'second' : 'gold'), s = w ? 1 : -1; this.hand(w, w ? 1 : 0, [at[0] + s * 0.1, at[1] - 0.3, at[2] - 0.1], [-s * 0.55, 0.75, 0.35], [-s * 0.7, 0, -0.6], { much, hold: 'glass' }); }
  /** NECTAR: they hold their breath while she drinks; then they smell at a flower themselves, and come up with yellow noses. */
  do_nectar(step, t) {
    const T = nectarTimes(step); for (const w of [0, 1]) {
      const k = this.sniffs(step, t, w), who = this.both[w], a = T.turn + 0.7 + w * 0.35, done = a + 2.3, nose = this.noses[w], see = this.world.head(w ? 'second' : 'gold'); for (const i of [0, 1]) this.knee(w, i, 1, (w ? 0.13 : 0.2) * k); this.wonder(w, during(t, 0.4 + w * 0.2, T.ask, 0.4) * (1 - k)); this.mouth(w, 'soft', t < T.drops[0][0] + 0.6 ? 'wide' : 'open'); if (t > T.drops[1][0] + 0.3) this.mouth(w, 'smile');
      this.lean[w] += (w ? 0.13 : 0.2) * k + 0.02 * k * Math.sin(t * 5.4); if (k > 0) this.stalk(w, k); this.gazes[w].push([see, k * (w ? 0.6 : 1)]); if (k > 0.5) this.mouth(w, 'soft', 'happy'); nose.userData.on = after(t, a + 1.3, 0.3);
      // Up again, a sneeze that does not come, and a look at each other's nose.
      if (t > done - 0.4 && t < done + 0.5) this.mouth(w, 'oh', 'wide'); if (t >= done + 0.5) this.mouth(w, 'laugh', (t + w) % 3 > 1.9 ? 'happy' : 'open'); this.gazes[w].push(['other', during(t, done - 0.1, done + 1.5, 0.3)], ['child', during(t, done + 1.6, done + 3.0, 0.3)]);
    }
  }
  /** ALL: line by line once more, and in the music between they dance with their arms as wings; at the last chord all are still. */
  do_all(step, t) {
    const [a, b] = step.at.music[1], { chord } = step.at, clap = (w, q, z) => this.clap(w, during(t, q, z, 0.3)); for (const w of [0, 1]) {
      const who = this.both[w]; for (const i of [0, 1]) this.knee(w, i, 1); this.mouth(w, 'smile'); if ((t + w * 1.3) % 5.2 > 3.1) this.mouth(w, 'laugh');
      if (t < step.lines[0].from + 0.3) { this.gazes[w].push(['child', during(t, 0.4 + w * 0.3, step.lines[0].from - 0.6, 0.35)]); clap(w, 2.4, step.lines[0].from + 0.1); }
      step.lines.forEach((l, n) => { const q = l.words, on = during(t, l.from - 0.1, l.to + 0.1, 0.3); /* a gesture may begin a little before its line and end after it */ if (t < l.from - 0.6 || t > l.to + 0.5) return; const second = n > 5; if (l.act === 'queen') this.feelers(w, during(t, q[1][0] - 0.15, l.to + 0.2, 0.5)); if (l.act === 'clever' && second !== Boolean(w)) this.point(w, this.her, during(t, q[0][0] - 0.1, l.to + 0.1, 0.35)); if (l.act === 'wings') this.wings(w, during(t, q[0][0], l.to + 0.2, 0.45), Math.sin(((t - l.from) / this.plan.beat) * Math.PI / 2 + w * 0.4)); if (l.act === 'lovely') { this.heart(w, during(t, q[1][0], l.to + 0.2, 0.4)); if (on > 0) this.mouth(w, 'laugh', t > q[2][0] ? 'happy' : 'open'); } if (l.act === 'flower') { if ((n % 2 === 0) === Boolean(w)) this.point(w, this.her, during(t, l.from, l.to + 0.1, 0.35)); else clap(w, l.from, l.to + 0.2); } if (l.act === 'nectar') { who.head.rotation.z += 0.09 * Math.sin(t * 3.9 + w) * on; if (t > q[1][0] && on > 0) this.mouth(w, 'smile', 'happy'); } if (l.act === 'clever' && !second && w === 0) { if (t > q[2][0] - 0.1 && t < q[2][0] + 0.45) this.mouth(0, 'gasp', 'wide'); else if (t > q[2][0] + 0.4) this.mouth(0, 'laugh', 'happy'); } if (l.act === 'clever' && second && w === 1) { this.exact(1, 0, this.world.hands[1], [-0.8, 0.4, 0.8], [0, 1, -0.32], { much: during(t, l.from - 0.3, q[3][0] + 0.7, 0.5), hold: 'flat' }); if (on > 0) this.mouth(1, t < q[1][0] + 0.6 ? 'soft' : 'laugh', t < q[1][0] + 0.6 ? 'wide' : 'open'); } });
      // The dance: on the beat the arms go up and down, and they sway from side to side.
      const k = during(t, a + 0.15 + w * 0.15, b - 0.05, 0.45), o = ((t - a) / this.plan.beat) * Math.PI; if (k > 0) { this.wings(w, k, Math.sin(o / 2 + w * 0.5)); this.bend[w] += 0.13 * k * Math.sin(o / 4 + w); who.head.rotation.z -= 0.08 * k * Math.sin(o / 4 + w); this.lean[w] -= 0.17 * k; if (k > 0.4) this.mouth(w, 'laugh', t % 3.2 > 2.1 ? 'happy' : 'open'); }
      const end = during(t, chord - 0.62, chord + 2.4, 0.6); if (end > 0) { this.wings(w, end, 0.75); this.lean[w] -= 0.17 * end; this.mouth(w, 'laugh', 'open'); } clap(w, chord + 2.3, chord + 4.6); this.gazes[w].push(['child', during((t + w * 2) % 5, 2.5, 3.9, 0.35) * 0.85 * after(t, chord + 4.6, 0.5)]);
    }
  }
  /** BYE: a wave; she comes to each once more; they look after her until there is only light; and gold sinks on the girl's hand. */
  do_bye(step, t) {
    const T = byeTimes(step, this.sec(step.at.bye)); for (const w of [0, 1]) {
      const by = w ? T.girl : T.boy; for (const i of [0, 1]) this.knee(w, i, 1, w ? 0.14 * after(t, T.gives, 1.5) : 0); this.gazes[w].push(['child', during(t, 0.2, T.at + 0.9, 0.35)]); this.wave(w, Math.max(during(t, T.at - 0.6 + w * 0.12, T.at + 1.9, 0.6) * (w ? 1 : 1 - after(t, T.boy - 0.6, 0.7)), during(t, T.leaves - 0.6 + w * 0.3, T.gone + (w ? -1.2 : 0.6), 0.6))); this.mouth(w, 'smile'); if (t > by - 0.2 && t < by + 1.5) this.mouth(w, 'laugh', t > by + 0.3 ? 'happy' : 'open'); if (t > T.rise + 0.4 && t < T.ring + 0.6) this.mouth(w, 'oh', 'wide'); if (t >= T.ring + 0.6 && t < T.leaves) { this.mouth(w, 'laugh'); }
      this.lean[w] -= 0.2 * during(t, T.rise + 0.3 + w * 0.2, T.gone + 0.8, 0.8); this.wonder(w, during(t, T.rise + 0.3 + w * 0.2, T.ring + 2.6, 0.5)); if (t > T.ring + 2.4) this.clap(w, during(t, T.ring + 2.6, T.leaves - 0.8, 0.4));
      if (w) { const give = after(t, T.gives, 1.5); this.exact(1, 0, this.world.palm(t), [mix(-0.8, -0.35, give), 0.4, mix(0.8, 1, give)], [0, 1, -0.32], { much: Math.max(during(t, T.girl - 0.9, T.girl + 2.9, 0.5), after(t, T.feather + 0.4, 0.9)), hold: 'flat' }); if (t > T.lies - 0.4) this.mouth(1, 'laugh', t < T.gives + 0.4 ? 'open' : 'happy'); if (t > T.gives + 1.6) this.mouth(1, 'laugh', (t * 0.9) % 2.6 > 1.7 ? 'happy' : 'open'); this.lean[1] += 0.12 * give; } else { this.point(0, this.world.feather(t), during(t, T.feather + 0.5, T.lies - 0.2, 0.4)); this.clap(0, after(t, T.gives + 0.2, 0.5)); if (t > T.lies) this.mouth(0, 'laugh'); } const k = after(t, T.feather + 0.3 + w * 0.3, 0.5); this.gazes[w].push([this.world.feather(t), k], ['child', during(t, T.lies + 0.9, step.length + 3, 0.4) * 0.9]);
    }
  }
}
export { FOLK, Q, faceTo, fingers };
