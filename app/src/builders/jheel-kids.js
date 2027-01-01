/**
 * The girl and her little brother of "Day and night" (jheel.js). They live in the house by the lake: she is six, he is four.
 * Before dawn they sit on the corner of the veranda in one shawl; when it is day they fly a kite and play with a ball.
 *
 * Their eyes go where the light is, and at least once in every step to the child who watches. What they do in a step is
 * below, by its act; every act goes by the second its word is spoken (`step.at`, from tools/build/daynight-times.json).
 *
 * FLOW: for the first second of a step each joint is mixed out of the last step going on, so nothing jumps. All is a sum of
 * the second of the step. Registers nothing.
 */
import { blink, breathe, faceTo, fingers, glance, gripOf, palmAt, palmTo, person, rest, settle, stride, unmake } from './jadu-folk.js';
import { living } from './manghar-skin.js';
import { lighter, plainShadow } from './bhedbaada-light.js';
import { barefoot, fringe, lap, look } from './sawan-kids.js';
import { thatch } from './jheel-hair.js';
import { BED, MAT } from './jheel-home.js';
import { FLOOR, STAIRS, TREADS, tread } from './jheel-place.js';
import { hold } from './phulwari-touch.js';
import { Shawl } from './jheel-shawl.js';
import { EYE, after, clamp, clamp01, during, mix, smooth } from './jheel-stuff.js';

const FLOW = 1.0, P = new THREE.Vector3(), Q0 = new THREE.Vector3();
const LAP = 0.95;
export const BIG = 1.2, GIRL = 0, BOY = 1;
const FOLK = [
  { pieces: 0.52, leg: 0.4, torso: 0.39, head: 0.226, wide: 0.13, arm: 0.4, dress: 'frock', shoes: 'bare', hair: 'plaits', skin: '#a8703f', locks: '#22130d', top: '#a23a40', bottom: '#a23a40', trim: '#f2dfb8', ribbon: '#e9a93a', sash: '#1f6a68', seed: 0.6,
    face: { broad: 0.95, jaw: 0.15, chin: 0.06, lash: 1, eye: 0.216, tall: 1.13, slant: 0.05, brow: 0.025, arch: 0.066, browTilt: 0.045, iris: 'eyeWarm', nose: 0.092, noseWide: 0.073, mouth: 0.22, lip: '#c9605a', cheek: 0.085, softLips: true } },
  { pieces: 0.52, leg: 0.35, torso: 0.33, head: 0.213, wide: 0.126, arm: 0.35, dress: 'tee', shoes: 'bare', hair: 'straight', skin: '#a66a3c', locks: '#1d120c', top: '#d9b06a', bottom: '#4c6377', trim: '#a9713a', collar: '#a9713a', seed: 1.7,
    face: { eye: 0.224, tall: 1.14, brow: 0.029, arch: 0.058, browTilt: 0.05, cheek: 0.11, jaw: 0.12, chin: 0.05, broad: 0.94, nose: 0.086, noseWide: 0.08, ear: 0.225, mouth: 0.21, lip: '#b9655a', softLips: true } },
];
/** Where they sit on the corner of the veranda, and which way the corner looks. */
const LOOK = -Math.PI / 4, ALONG = 0.33;
export const SEAT = [-1, 1].map((s) => ({ x: STAIRS.mid[0] + s * ALONG * Math.SQRT1_2 - STAIRS.out[0] * 0.1, z: STAIRS.mid[1] + s * ALONG * Math.SQRT1_2 - STAIRS.out[1] * 0.1 }));
/** Where they stand when they play, and which way they are turned. */
export const PLAY = [{ x: -0.42, z: -3.62, turn: 0.82 }, { x: 0.30, z: -2.99, turn: -0.62 }];
/** Where they stand with the kite: she further to the side, so that its line goes up between the two. */
const DAY = [{ x: -0.68, z: -3.52, turn: 0.82 }, PLAY[1]];
/** His fist on the line, before the gap between them. */
const LINE = [-0.05, 0.98, -2.72];
/** Where the firefly comes to rest on the boy's hand; where each lies in the bed. */
export const PERCH = [SEAT[BOY].x - 0.36, 1.0, SEAT[BOY].z + 0.36];
const BEDS = [-0.29, 0.28].map((x) => ({ x: BED.x + x, z: BED.foot - 0.3 }));
/** The foot of the steps, for the girl at her end of them and for the boy at his: neither goes through the place of the other. */
const FOOT = [-0.42, 0.0].map((d) => [STAIRS.mid[0] + STAIRS.out[0] * 0.64 + d, STAIRS.mid[1] + STAIRS.out[1] * 0.64 + d]);
const ofHead = (who, j) => { for (let o = j; o; o = o.parent) if (o === who.head) return true; return false; };
function darkEyes(who) { for (const { geometry } of who.skinOf.meshes) { const m = geometry.getAttribute('made'), c = geometry.getAttribute('color'); /* the white of the eye, and the iris that lies on it (white, with its picture): both matt, or they mirror the bright sky and turn pale */ for (let i = 0; i < m.count; i += 1) if (Math.abs(m.getX(i) - 1) < 0.02 && (Math.abs(m.getY(i) - 0.12) < 0.01 || (Math.abs(m.getY(i) - 0.2) < 0.01 && Math.min(c.getX(i), c.getY(i), c.getZ(i)) > 0.8))) { m.setY(i, 1); m.setW(i, 0); /* no glow of the edge on an eye: it makes a black pupil grey */ } m.needsUpdate = true; } }
/** Their own skin: here the sun often stands behind them and grazes the face, and then its shine lay white on forehead and iris. None on the eyes (each has its own white spark), a third of it on skin. */
let own = null;
function softSun(who) {
  for (const mesh of who.skinOf.meshes) {
    if (!own) {
      const kit = mesh.material; own = kit.clone(); own.customProgramCacheKey = () => 'jheel-people';
      own.onBeforeCompile = (s, r) => { kit.onBeforeCompile(s, r); const a = 'reflectedLight.directSpecular *= dim;'; if (!s.fragmentShader.includes(a)) console.warn('[jheel] the skin has changed'); s.fragmentShader = s.fragmentShader.replace(a, 'float isEye = step(abs(vMade.x - 1.0), 0.02) * step(0.98, vMade.y); dim *= mix(mix(1.0, 0.33, isSkin), 0.0, isEye); reflectedLight.directSpecular *= dim;'); };
    }
    mesh.material = own;
  }
}
/** The thin band above the hem lies half inside a skirt of few pieces, and only splinters of it are seen: it takes the red of the skirt. */
function plainHem(who) { const red = new THREE.Color(who.spec.bottom); for (const { geometry } of who.skinOf.meshes) { const c = geometry.getAttribute('color'), p = geometry.getAttribute('position'); for (let i = 0; i < c.count; i += 1) if (p.getY(i) < who.spec.leg + 0.02 && c.getY(i) > c.getX(i) * 1.6 && c.getZ(i) > c.getX(i) * 1.4) c.setXYZ(i, red.r, red.g, red.b); c.needsUpdate = true; } }

/** A way over the ground through places, each with the second one is there: [t, x, z]. Where one is, how far one has gone on this piece, how long it is, which way it goes. */
function walk(t, keys) { let i = 0; while (i < keys.length - 2 && t >= keys[i + 1][0]) i += 1; const [a, x0, z0] = keys[i], [b, x1, z1] = keys[i + 1], far = Math.hypot(x1 - x0, z1 - z0), k = clamp01((t - a) / (b - a)), e = mix(k, smooth(k), 0.6), ways = keys.slice(1).map((q, n) => Math.atan2(q[1] - keys[n][1], q[2] - keys[n][2])); let face = ways[0]; /* `face`: the same way, but the body takes half a second to turn into the next piece of it */ for (let n = 1; n < ways.length; n += 1) face = turnTo(face, ways[n], smooth((t - keys[n][0] + 0.25) / 0.5)); return { x: mix(x0, x1, e), z: mix(z0, z1, e), far, gone: far * e, way: ways[i], face, k }; }
const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export class Kids {
  constructor(set) {
    this.set = set; this.ground = new THREE.Group(); this.ground.scale.setScalar(BIG); set.add(this.ground); this.back = 0;
    this.both = FOLK.map((spec) => { const who = person(spec); barefoot(who); living(who); softSun(who); darkEyes(who); if (spec.dress === 'frock') plainHem(who); plainShadow(who, 0.034); lighter(who, spec.dress === 'frock' ? 0.0175 : 0.0155, (j) => ofHead(who, j) && !who.plaits?.includes(j)); this.ground.add(who.group); return who; }); this.lap = lap(this.both[GIRL]); this.lap.set(1, LAP); this.hair = [fringe(this.both[GIRL]), thatch(this.both[BOY])]; this.shawl = new Shawl(set);
    this.joints = this.both.map((w) => [w.group, w.hips, w.body, w.head, w.swing, ...w.arms.flatMap((a) => [a.shoulder, a.elbow, a.hand, ...a.digits.flatMap((d) => [d.root, d.mid])])]); this.held = this.joints.map((l) => l.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() }))); this.sits = [1, 1]; this.wrap = { slip: 0, shut: 1 }; this.bed = { up: 0, top: 1, lie: [0, 0] };
  }
  remove() { this.shawl.remove(); this.both.forEach(unmake); own?.dispose(); own = null; this.hair.forEach((m) => m.geometry.dispose()); }

  /** `world`: { origin(i), clock(i, t), lang, sun(i, t): where its light is, touch, ... }. */
  act(plan, i, t, world) {
    this.world = world; this.plan = plan; const last = t < FLOW ? world.origin(i) : null, k = smooth(t / FLOW), feet = this.both.map((w) => w.feet), old = []; let wrap = null, sits = null, bed = null; if (last) { this.raw(last.i, last.t + t); this.joints.forEach((l, w) => l.forEach((o, j) => { this.held[w][j].p.copy(o.position); this.held[w][j].q.copy(o.quaternion); })); feet.forEach((f, w) => { old[w] = f.map((q) => ({ ...q })); }); wrap = { ...this.wrap }; sits = [...this.sits]; bed = { ...this.bed, lie: [...this.bed.lie] }; }
    this.raw(i, t); if (!last) return; this.joints.forEach((l, w) => l.forEach((o, j) => { o.position.lerpVectors(this.held[w][j].p, o.position, k); o.quaternion.copy(this.held[w][j].q.slerp(o.quaternion, k)); })); feet.forEach((f, w) => f.forEach((q, n) => { for (const c of ['x', 'y', 'z', 'tip']) q[c] = mix(old[w][n][c], q[c], k); })); for (const c of ['slip', 'shut']) this.wrap[c] = mix(wrap[c], this.wrap[c], k); this.sits = this.sits.map((v, w) => mix(sits[w], v, k)); for (const c of ['up', 'top']) this.bed[c] = mix(bed[c], this.bed[c], k); this.bed.lie = this.bed.lie.map((v, w) => mix(bed.lie[w], v, k));
  }
  sec(v) { return typeof v === 'number' ? v : v?.[this.world.lang] ?? v?.en ?? 0; }
  raw(i, t) {
    const step = this.plan.steps[i], clock = this.world.clock(i, t); Object.assign(this, { t, i, clock, step, gazes: [[], []], lean: [0, 0], bend: [0, 0], late: [], at: [null, null], sits: [1, 1], wrap: { slip: 1, shut: 0 }, up: [0, 0], light: this.world.sun(i, t), bed: { up: 0, top: 1, lie: [0, 0] }, flat: [0, 0] });
    this.both.forEach((who, w) => { rest(who); breathe(who, clock); blink(who, clock * (w ? 0.93 : 1.04) + w * 1.7, 'smile'); }); (this[`do_${step.act}`] ?? this.do_wait).call(this, step, t); this.plays(step, t);
    for (const w of [0, 1]) { this.set_down(w); this.answer(w); }
    this.both.forEach((who, w) => { who.body.rotation.x += this.lean[w]; who.body.rotation.z += this.bend[w]; }); this.set.updateMatrixWorld(); for (const f of this.late) f(); for (const w of [0, 1]) this.see(w);
  }
  /** Where the body is: on the boards (`up` 0), or on its feet (`up` 1) at `at` { x, z, turn, far, gone, way }. */
  set_down(w) {
    const who = this.both[w], seat = SEAT[w], up = this.up[w], at = this.at[w] ?? { ...seat, turn: LOOK }, k = smooth(up), g = who.group; this.sits[w] = 1 - k; const sx = seat.x, sz = seat.z, x = mix(sx, at.x, up >= 1 ? 1 : k), z = mix(sz, at.z, up >= 1 ? 1 : k), turn = turnTo(LOOK, at.turn ?? LOOK, k), y0 = up >= 1 ? tread(x, z, 0.5) : mix(FLOOR - 0.35, tread(at.x, at.z, 0.5), k); g.position.set(x / BIG, y0 / BIG, z / BIG); g.rotation.set(0, turn, 0);
    if (up < 1) { const high = (FLOOR + 0.088 - y0) / BIG; who.hips.position.set(who.hips.position.x * k, mix(high, who.hips.position.y, k), -0.02 * (1 - k)); const f = w ? 0.262 : 0.275, sole = (0.35 - TREADS[0]) / BIG + 0.004; who.feet.forEach((q, n) => { const s = n ? 1 : -1, x1 = s * 0.012, z1 = f + (n ^ w ? 0.012 : -0.012), swing = w ? 0.03 * Math.sin(this.clock * 2.1 + n * 2.4) * (this.kick ?? 0) : 0; q.x = mix(x1, q.x, k); q.z = mix(z1 + swing, q.z, k); q.y = mix(sole + Math.max(0, swing) * 0.5, q.y, k); q.tip = mix(0, q.tip, k); }); }
    const lie = smooth(this.bed.lie[w]); if (lie > 0) { const b = BEDS[w], s0 = w ? 1 : -1, high = (FLOOR + MAT + 0.085 - y0) / BIG; g.position.x = mix(g.position.x, b.x / BIG, lie); g.position.z = mix(g.position.z, b.z / BIG, lie); g.rotation.y = turnTo(g.rotation.y, 0.8 * Math.atan2(EYE[0] - b.x, EYE[2] - b.z) - 0.05 * s0, lie); who.hips.position.y = mix(who.hips.position.y, high, lie) + 0.07 * Math.sin(Math.PI * lie); const leg = (w ? 0.35 : 0.4) * 0.97; who.feet.forEach((q, n) => { q.x = mix(q.x, (n ? 1 : -1) * 0.012, lie); q.z = mix(q.z, leg, lie); q.y = mix(q.y, (FLOOR + MAT + 0.02 - y0) / BIG, lie) + 0.05 * Math.sin(Math.PI * lie); q.tip = mix(q.tip, 0.5, lie); }); this.lean[w] -= 1.08 * this.flat[w]; }
    if (up >= 1 && at.far > 0.05) { const a = at.way - turn; stride(who, at.gone, at.far, Math.sin(a), Math.cos(a), w); /* always the same foot first: it does not change over while the body turns */ }
    if (up >= 1) { const c = Math.cos(turn), s = Math.sin(turn); who.feet.forEach((q, n) => { const lx = ((n ? 1 : -1) * who.hipWide + q.x) * BIG, lz = q.z * BIG; q.y += (tread(x + c * lx + s * lz, z - s * lx + c * lz, 0.16) - y0) / BIG; }); }
  }
  /** Touched: a look at the child and a wave; touched again: a giggle that shakes the shoulders. */
  answer(w) {
    const who = this.both[w], i = w ? 1 : 0, s = i ? 1 : -1; this.world.touch?.of(w ? 'boy' : 'girl', (n, t) => {
      const k = hold(t, 0.22, 1.9, 0.6); this.gazes[w].push(['child', hold(t, 0.15, 2.1, 0.5)]); if (k > 0.3) this.mouth(w, 'laugh', n ? 'happy' : 'open');
      if (n) { this.lean[w] += k * (0.05 + 0.035 * Math.sin(t * 19)); who.head.rotation.z += -s * 0.13 * k; who.hips.position.y += 0.008 * k * Math.abs(Math.sin(t * 9.5)); return; }
      this.wave(w, k, i, t * 11);
    }, this.back);
  }
  /** Looks at places of the set, or at 'child', 'other', 'light': [what, how much], one over the other. The head goes a part of the way, the eyes the rest, and the face stays to be seen. */
  see(w) {
    const who = this.both[w], g = who.group.position, here = [g.x * BIG, 1.2, g.z * BIG], O = this.set.position; let to = [...this.light]; for (const [what, k] of this.gazes[w]) { if (k <= 0) continue; const p = what === 'child' ? [EYE[0] - O.x, EYE[1] + 0.06 - O.y, EYE[2] - O.z] : what === 'other' ? this.eyesOf(1 - w) : what === 'light' ? this.light : what; to = to.map((v, n) => mix(v, p[n], clamp01(k))); }
    who.body.updateWorldMatrix(true, false); P.set(...to); this.set.localToWorld(P); const world = P.clone(); who.body.worldToLocal(P); P.sub(who.head.position); P.y -= who.R * 0.9; const yaw = Math.atan2(P.x, P.z), pitch = Math.atan2(P.y, Math.max(0.3, Math.hypot(P.x, P.z))), base = who.group.rotation.y + who.body.rotation.y, free = Math.atan2(EYE[0] - O.x - here[0], EYE[2] - O.z - here[2]), y = clamp(base + clamp(yaw * 0.74, -1.0, 1.0), free - 0.62, free + 0.62) - base;
    who.head.rotation.y += y; who.head.rotation.x += clamp(-pitch * 0.7, -0.55, 0.36); glance(who, world.x, world.y, world.z, 1);
  }
  /** Where the eyes are, in the numbers of the set. */
  eyesOf(w) { const { head, R } = this.both[w]; P.set(0, R * 0.92, R * 0.6); head.updateWorldMatrix(true, false); head.localToWorld(P); this.set.worldToLocal(P); return [P.x, P.y, P.z]; }
  exact(...a) { this.late.push(() => this.reachExactly(...a)); }
  reach(w, i, [x, y, z], f, n, how) { P.set(x, y, z); this.set.localToWorld(P); palmAt(this.both[w], i, P.x, P.y, P.z, f, n, how); }
  /** A palm exactly at a place of the set: the wrist bends only so far, so what is missing is added to where the arm goes. */
  reachExactly(w, i, at, f, n, how) { const { shoulder, elbow, hand } = this.both[w].arms[i], was = [shoulder, elbow, hand].map((o) => o.quaternion.clone()), back = () => [shoulder, elbow, hand].forEach((o, q) => o.quaternion.copy(was[q])), to = [...at], p = new THREE.Vector3(); for (let k = 0; k < 4; k += 1) { back(); this.reach(w, i, to, f, n, { ...how, much: 1 }); this.palm(w, i, p); to[0] += at[0] - p.x; to[1] += at[1] - p.y; to[2] += at[2] - p.z; } back(); this.reach(w, i, to, f, n, how); }
  palm(w, i, out) { gripOf(this.both[w], i, out, 0.004, 0.42); return this.set.worldToLocal(out); }
  /** A hand at ease: on the knee. */
  knee(w, i, much = 1) { if (much <= 0) return; const who = this.both[w], s = i ? 1 : -1, b = Math.sin(this.clock * 1.7 + i * 2 + w); palmTo(who, i, s * who.wide * 0.62, (w ? 0.092 : 0.215) + 0.003 * b, w ? 0.225 : 0.185, [-s * 0.3, w ? -0.12 : -0.15, 1], [0, -1, w ? -0.1 : -0.35], { much, hold: 'soft' }); }
  /** A hand drawn in under the shawl, before the breast. */
  clasp(w, i, much) { if (much <= 0) return; const who = this.both[w], s = i ? 1 : -1; palmTo(who, i, s * 0.045, who.torso * 0.5, who.front + 0.045, [-s * 0.8, 0.5, 0.1], [-s * 0.1, -0.2, -1], { much, hold: 'soft' }); }
  wave(w, much, i = w ? 1 : 0, o = this.clock * 8.4 + w) { if (much <= 0) return; const who = this.both[w], s = i ? 1 : -1, q = Math.sin(o); palmTo(who, i, s * (who.wide * 2.5 + 0.03 * q), who.torso * 1.5, who.front + 0.08, [s * (0.12 + 0.38 * q), 1, 0.05], [0, 0.05, 1], { much, hold: 'flat' }); }
  clap(w, much) { if (much <= 0) return; const who = this.both[w], gap = 0.014 + 0.07 * Math.abs(Math.sin(this.clock * 5.6 + w * 0.7)); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * gap, who.torso * 0.74, who.front + 0.15, [-s * 0.1, 1, 0.45], [-s, 0, 0.05], { much, hold: 'flat' }); } }
  wonder(w, much) { if (much <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * 0.022, who.torso * 0.86, who.front + 0.13, [-s * 0.35, 0.9, 0.1], [-s, -0.1, -0.1], { much, hold: 'soft' }); } }
  /** Both arms up: a stretch, or joy. The arm `inner`, beside the other child, goes up close before the own breast and never through the neighbour. */
  hooray(w, much, high = 1, inner = -1) { if (much <= 0) return; const who = this.both[w], all = much; for (const i of [0, 1]) { const s = i ? 1 : -1; much = all; if (i === inner) { palmTo(who, i, s * who.wide * 0.45, who.torso * 0.95, who.front + 0.15, [-s * 0.1, 1, 0.2], [-s * 0.4, 0, 1], { much: smooth(all / 0.5), hold: 'open' }); much = smooth((all - 0.4) / 0.6); if (much <= 0) continue; } palmTo(who, i, s * who.wide * (i === inner ? 0.75 : 2.3 - 0.7 * high), who.torso * (1.25 + 0.75 * high), who.front * 0.6 + 0.05, [s * 0.25, 1, 0.1], [-s * 0.2, 0, 1], { much, hold: 'open' }); } }
  /** A finger that shows where to look, clear of every face. */
  point(w, [x, y, z], much, i) { if (much <= 0) return; this.late.push(() => { const who = this.both[w], s = i ? 1 : -1; P.set(x, y, z); this.set.localToWorld(P); who.body.updateWorldMatrix(true, false); who.body.worldToLocal(P); const from = [s * who.wide * 1.35, who.torso * 0.86, who.front * 0.5 + 0.05], d = P.sub(Q0.set(...from)).normalize(); d.z = Math.max(d.z, 0.05); d.normalize(); palmTo(who, i, from[0] + d.x * 0.24, from[1] + d.y * 0.2, from[2] + d.z * 0.2, [d.x, d.y, d.z], [s * -0.4, -0.75, 0.1], { much, hold: 'one' }); }); }
  /** A face. Who only looks has wide awake eyes; who laughs has bows for eyes most of the time, and looks up in between. */
  mouth(w, kind, eyes = 'open') { const joy = kind === 'laugh' && eyes === 'open' && (this.clock * (w ? 0.93 : 1.04) + w * 1.3) % 3.1 < 1.5, want = this.both[w].face.want; look(this.both[w], joy ? 'happy' : eyes, kind); if (!joy && eyes === 'open') { want.low = 0.03; want.wide = 0.55; } }

  /** 1. In one shawl, before dawn. She greets; at the word for day both look where it grows light, at the word for night he looks up to the last stars. */
  do_wait(step, t) {
    const D = this.sec(step.at.day), N = this.sec(step.at.night), hello = during(t, 0.25, 1.75, 0.4), stars = during(t, N + 0.05, N + 1.7, 0.4), snug = after(t, N + 2.3, 1.0), dawn = during(t, D - 0.1, N + 0.1, 0.35); this.wrap = { slip: 0, shut: 1 }; this.kick = 0;
    for (const w of [0, 1]) for (const n of [0, 1]) this.clasp(w, n, 1); this.wave(GIRL, hello, 0, t * 9); this.bend[GIRL] = -0.03 + 0.03 * snug; this.bend[BOY] = 0.03 + 0.04 * snug; this.both[BOY].head.rotation.z += 0.12 * snug; this.both[GIRL].head.rotation.z += -0.09 * snug; this.lean[GIRL] = 0.12 + 0.1 * snug; this.lean[BOY] = 0.05 - 0.04 * snug;
    for (const w of [0, 1]) { this.gazes[w].push(['child', Math.max(during(t, -1, D - 0.35 + w * 0.15, 0.4), during(t, N + 3.2 + w * 0.5, N + 4.6 + w * 0.3, 0.4) * 0.9)], ['light', dawn]); this.mouth(w, 'smile'); } this.gazes[BOY].push([[-2.2, 4.6, -5.5], stars]); this.gazes[GIRL].push([[-2.6, 4.2, -5.5], during(t, N + 0.35, N + 1.5, 0.35) * 0.9], ['other', during(t, N + 1.7, N + 2.9, 0.4) * 0.9]); if (hello > 0.3) this.mouth(GIRL, 'laugh'); if (stars > 0.4) this.mouth(BOY, 'oh', 'wide'); if (dawn > 0.4) this.mouth(BOY, 'soft', 'wide');
  }
  /** 2. The sun comes up: they see it, the rooster crows, and the warm light takes the shawl from their shoulders. */
  do_morning(step, t) {
    const S = this.sec(step.at.sun), C = step.at.crow, wow = during(t, S + 0.1, C - 0.2, 0.35), crow = during(t, C + 0.1, C + 2.4, 0.3), slip = after(t, C + 2.3, 1.6), stretch = during(t, C + 2.7, C + 5.2, 0.7), end = after(t, C + 5.4, 0.6); this.wrap = { slip, shut: 1 - 0.7 * slip }; this.kick = after(t, C + 4, 1);
    for (const w of [0, 1]) for (const n of [0, 1]) { this.clasp(w, n, 1 - slip); this.knee(w, n, slip); }
    this.bend[BOY] = 0.06 * (1 - after(t, S, 0.7)); this.lean[GIRL] = 0.16 - 0.08 * after(t, C + 2.4, 0.8) - 0.12 * stretch; this.lean[BOY] = 0.04 - 0.1 * stretch; this.point(GIRL, this.light, during(t, S + 0.45, C - 0.3, 0.4), 0); this.hooray(BOY, stretch, 1, 0); this.hooray(GIRL, during(t, C + 3.0, C + 5.0, 0.7), 0.75, 1);
    for (const w of [0, 1]) { this.gazes[w].push([this.world.rooster, crow * 0.95], ['child', Math.max(during(t, C + 2.6 + w * 0.3, C + 4.6, 0.4), end * during((t + w) % 4.4, 0.6, 2.6, 0.4))]); this.mouth(w, 'smile'); } if (wow > 0.3) { this.mouth(BOY, 'oh', 'wide'); this.mouth(GIRL, t < S + 1.1 ? 'oh' : 'laugh', t < S + 1.1 ? 'wide' : 'open'); } if (crow > 0.3) { this.mouth(BOY, 'laugh'); this.mouth(GIRL, 'laugh'); } if (stretch > 0.3) { this.mouth(BOY, 'laugh', 'happy'); this.mouth(GIRL, 'smile', 'happy'); }
  }
  /** 3. She holds her hand into the light, and it glows; he does the same. */
  do_sun(step, t) {
    const S = this.sec(step.at.sun), L = this.sec(step.at.light), hand = during(t, L - 0.5, L + 4.6, 0.7), his = during(t, L + 1.0, L + 4.4, 0.7), face = during(t, S - 0.2, L - 0.2, 0.4); this.kick = 1; for (const w of [0, 1]) for (const i of [0, 1]) this.knee(w, i);
    const turn = Math.sin((t - L) * 1.1) * 0.35; if (hand > 0) { const e = SEAT[GIRL]; this.exact(GIRL, 0, [e.x - 0.42, 1.36 + 0.02 * Math.sin(t * 1.4), e.z + 0.24], [-0.35, 1, 0.12], [-0.75 + turn, 0.1, 0.7], { much: hand, hold: 'open' }); } if (his > 0) { const e = SEAT[BOY]; this.exact(BOY, 0, [e.x - 0.36, 1.2 + 0.02 * Math.sin(t * 1.7), e.z + 0.25], [-0.3, 1, 0.12], [-0.75 - turn, 0.1, 0.7], { much: his, hold: 'open' }); }
    this.gazes[GIRL].push([[SEAT[GIRL].x - 0.42, 1.5, SEAT[GIRL].z + 0.24], hand * 0.9], ['child', during(t, L + 2.6, L + 4.6, 0.4)]); this.gazes[BOY].push([[SEAT[BOY].x - 0.36, 1.36, SEAT[BOY].z + 0.25], his * 0.9], ['child', Math.max(during(t, 0.1, S - 0.1, 0.3), during(t, L + 3.3, L + 5.4, 0.4))]); for (const w of [0, 1]) this.mouth(w, 'smile'); if (face > 0.4) for (const w of [0, 1]) this.mouth(w, 'laugh', w ? 'open' : 'happy'); if (hand > 0.4) this.mouth(GIRL, t < L + 1.2 ? 'soft' : 'laugh', t < L + 1.2 ? 'wide' : 'open'); if (his > 0.4) this.mouth(BOY, t < L + 2.2 ? 'oh' : 'laugh', t < L + 2.2 ? 'wide' : 'open'); if (t > L + 5) this.gazes[GIRL].push(['other', during(t, L + 5, L + 6.6, 0.4)]);
  }
  /** 4. Up, down the steps, onto the grass: and there is a kite. */
  do_day(step, t) {
    const B = this.sec(step.at.blue), K = this.world.kite(this.i, t), stands = [0.1, 0.85]; for (const w of [0, 1]) {
      const a = stands[w], e = DAY[w], s = SEAT[w], foot = FOOT[w], up = clamp01((t - a) / 1.0), edge = [s.x + STAIRS.out[0] * 0.12, s.z + STAIRS.out[1] * 0.12], keys = [[a + 1.0, ...edge], [a + 2.0, ...foot], [a + 3.4 - w * 0.55, e.x, e.z]], q = walk(Math.max(t, a + 1.0), keys), last = q.face; this.up[w] = up; const goes = turnTo(LOOK, last, after(t, a + 1.9, 0.5) * (w ? 0.35 : 0.75)), turn = turnTo(goes, e.turn, after(t, keys[2][0] - 0.7, 0.8)); this.at[w] = { ...q, turn };
      for (const i of [0, 1]) this.knee(w, i, 1 - smooth(up * 1.4)); this.mouth(w, 'laugh'); this.lean[w] = 0.3 * Math.sin(Math.PI * smooth(up)); const there = after(t, keys[2][0] - 0.2, 0.5); this.gazes[w].push([[e.x, 0.6, e.z + 0.2], (1 - there) * 0.7], [K, there], ['child', during(t, B + 2.6 + w * 0.5, B + 4.5 + w * 0.2, 0.45)]);
      if (w === BOY && there > 0) { /* one fist up on the line, the other under it, and they pull in turn */ const o = Math.sin(this.clock * 2.3); this.exact(BOY, 0, [LINE[0], LINE[1] + 0.03 * o, LINE[2]], [0.45, 0.75, 0.3], [0.9, -0.2, -0.3], { much: there, hold: 'fist' }); this.exact(BOY, 1, [LINE[0] + 0.05, LINE[1] - 0.2 - 0.03 * o, LINE[2] + 0.02], [-0.5, 0.65, 0.3], [-0.9, -0.2, -0.3], { much: there, hold: 'fist' }); }
      if (w === GIRL) { this.point(GIRL, K, during(t, keys[2][0] - 0.1, B + 2.4, 0.45), 1); this.clap(GIRL, during(t, B + 2.5, B + 4.4, 0.4)); } if (there > 0.5) this.mouth(w, t < B + 1 ? 'oh' : 'laugh', t < B + 1 ? 'wide' : 'open'); this.lean[w] -= 0.07 * there;
    }
  }
  /** 5. They play: the ball goes from one to the other, and the last throw goes into the lake. */
  do_play(step, t) {
    const T = this.world.ball.times(step, this.sec(step.at.play)); for (const w of [0, 1]) {
      const who = this.both[w], e = PLAY[w]; this.up[w] = 1; this.at[w] = { x: e.x, z: e.z, turn: e.turn, far: 0 }; if (w === GIRL && t < 1.05) this.at[w] = { ...walk(Math.max(t, 0.05), [[0.05, DAY[w].x, DAY[w].z], [1.0, e.x, e.z]]), turn: e.turn }; this.mouth(w, 'laugh'); let throwing = 0, catching = 0, has = w === GIRL ? during(t, 0.2, T.throws[0].at + 0.1, 0.35) : 0; for (const [n, c] of T.throws.entries()) { if (c.from === w) throwing = Math.max(throwing, during(t, c.at - 0.42, c.at + 0.38, 0.22)); if (c.to === w) catching = Math.max(catching, during(t, c.lands - 0.5, c.lands + 0.45, 0.25)); if (c.to === w) has = Math.max(has, during(t, c.lands - 0.3, (T.throws[n + 1]?.at ?? c.lands) + 0.1, 0.25)); }
      const b = this.world.ball.at(this.i, t), give = Math.max(throwing, catching, has), hop = T.throws.filter((c) => c.to === w && c.lands < 90).reduce((s, c) => Math.max(s, Math.sin(Math.PI * clamp01((t - c.lands + 0.3) / 0.5))), 0); who.hips.position.y += 0.035 * hop; for (const q of who.feet) q.y += 0.03 * hop; if (give > 0) for (const i of [0, 1]) { const s = i ? 1 : -1; this.late.push(() => { this.set.updateMatrixWorld(); const at = this.world.ball.hands(w), k = smooth((0.3 - b.d) / 0.3); P.set(...at.map((v, n) => mix(v, b.p[n], k))); this.set.localToWorld(P); who.body.updateWorldMatrix(true, false); who.body.worldToLocal(P); const r = 0.115; P.z = Math.max(P.z, who.front + 0.12); palmTo(who, i, P.x + s * r, P.y, P.z, [-s * 0.15, 0.5, 0.9], [-s, 0.1, 0.1], { much: give, hold: 'give' }); }); }
      const over = after(t, T.splash + 0.05 + w * 0.1, 0.25); const lake = after(t, T.throws.at(-1).at + 0.15 + w * 0.08, 0.45); /* it flies past them: they turn after it, to the water at their side */ this.at[w].turn = turnTo(e.turn, -1.1, 0.42 * lake * (1 - after(t, T.splash + 1.7, 0.6))); this.gazes[w].push([b.p, 1], [[-3.4, 1.12, -4.1], lake], ['other', during(t, T.splash + 1.3 + w * 0.3, T.splash + 2.4, 0.35) * 0.8], ['child', during(t, T.splash + 2.4 + w * 0.2, T.splash + 4.2, 0.4)]); if (over > 0) { const oh = during(t, T.splash - 0.05, T.splash + 0.45, 0.12); if (oh > 0.4) this.mouth(w, 'oh', 'wide'); else this.mouth(w, 'laugh', (t - T.splash) % 1.6 < 0.8 === Boolean(w) ? 'happy' : 'open'); if (w) this.hooray(BOY, during(t, T.splash + 0.5, T.splash + 2.2, 0.4), 0.8); else this.clap(GIRL, during(t, T.splash + 1.0, T.splash + 3.0, 0.4)); }
    }
  }
  /** 6. Home to the steps; she shows how the sun goes down, he waves to it, and they lean their heads together. */
  do_evening(step, t) {
    const show = during(t, 3.6, 6.4, 0.5), bye = during(t, 6.3, 8.9, 0.45), snug = after(t, 8.6, 1.2); this.kick = after(t, 4, 1) * (1 - 0.6 * snug); for (const w of [0, 1]) {
      const a = w ? 0.05 : 0.5, e = PLAY[w], s = SEAT[w], edge = [s.x + STAIRS.out[0] * 0.12, s.z + STAIRS.out[1] * 0.12], keys = [[a, e.x, e.z], [a + 1.3, ...FOOT[w]], [a + 2.25, ...edge]], q = walk(Math.min(t, keys[2][0]), keys), up = 1 - clamp01((t - a - 2.2) / 0.95), sat = 1 - smooth(up); this.up[w] = up; const goes = turnTo(e.turn, q.face, during(t, a - 0.1, a + 2.1, 0.45) * 0.55); this.at[w] = { ...q, turn: turnTo(goes, LOOK, after(t, a + 1.6, 0.6)) };
      for (const i of [0, 1]) this.knee(w, i, sat); this.lean[w] = 0.28 * Math.sin(Math.PI * smooth(up)) + 0.06 * snug; this.mouth(w, 'smile'); this.gazes[w].push(['child', Math.max(during(t, 0.2, 1.6, 0.4), during(t, 9.0 + w * 0.35, 11.3 + w * 0.3, 0.45))]); this.bend[w] = (w ? 0.06 : -0.05) * snug * -1; this.both[w].head.rotation.z += (w ? 0.13 : -0.11) * snug; }
    this.point(GIRL, this.light, show, 0); this.wave(BOY, bye, 1, t * 9); this.wave(GIRL, during(t, 7.0, 8.9, 0.4), 0, t * 9 + 1); if (show > 0.4) { this.mouth(GIRL, 'smile'); this.mouth(BOY, t < 5.4 ? 'oh' : 'smile', 'wide'); } if (bye > 0.4) { this.mouth(BOY, 'laugh'); this.mouth(GIRL, 'smile', 'happy'); }
  }
  /** 7. It is dark: they look up, and a firefly comes and sits on his hand. */
  do_night(step, t) {
    const D = this.sec(step.at.dark), hand = during(t, 2.9, 8.3, 0.7), sits = during(t, 4.1, 7.7, 0.4), up = during(t, D - 0.2, D + 1.5, 0.45); this.kick = 1 - hand; for (const w of [0, 1]) for (const i of [0, 1]) this.knee(w, i); if (hand > 0) this.exact(BOY, 0, [PERCH[0], PERCH[1] - 0.03 + 0.01 * Math.sin(t * 1.3), PERCH[2]], [-0.75, 0.12, 0.6], [0.05, 1, 0.12], { much: hand, hold: 'open' });
    this.gazes[BOY].push([[-1.6, 3.3, -6], up], [this.world.fly ?? PERCH, after(t, 3.0, 0.4)], ['child', during(t, 5.7, 7.2, 0.35)]); this.gazes[GIRL].push([[-2.0, 3.0, -6], up], [[PERCH[0], PERCH[1] + 0.06, PERCH[2]], after(t, 3.5, 0.5)], ['child', during(t, 6.6, 8.6, 0.4)]); this.lean[BOY] = 0.05 * hand; this.bend[GIRL] = -0.05 * during(t, 3.6, 8.4, 0.6); for (const w of [0, 1]) this.mouth(w, 'smile'); if (up > 0.4) this.mouth(BOY, 'soft', 'wide'); if (sits > 0.3) { this.mouth(BOY, t < 5.4 ? 'oh' : 'laugh', t < 5.4 ? 'wide' : 'open'); this.mouth(GIRL, 'laugh', t < 5.6 ? 'open' : 'happy'); }
  }
  /** 8. The moon comes: she points, his mouth stays open in wonder. */
  do_moon(step, t) {
    const M = this.sec(step.at.moon), show = during(t, M + 0.05, M + 3.5, 0.4), wow = during(t, M + 0.35, M + 3.7, 0.4); this.kick = after(t, M + 4, 1); for (const w of [0, 1]) for (const i of [0, 1]) this.knee(w, i); this.point(GIRL, this.light, show, 0); this.wonder(BOY, wow); this.lean[BOY] = 0.08 * wow; this.lean[GIRL] = 0.05 * show;
    this.gazes[GIRL].push(['child', during(t, M + 1.7, M + 2.9, 0.35)], ['other', during(t, M + 3.3, M + 4.5, 0.35)]); this.gazes[BOY].push(['child', during(t, M + 3.6, M + 5.6, 0.4)]); for (const w of [0, 1]) this.mouth(w, 'smile'); if (wow > 0.3) { this.mouth(BOY, 'oh', 'wide'); this.mouth(GIRL, 'laugh', 'open'); }
  }
  /** 9. He counts the first stars with his finger; one falls, and she shuts her eyes for a wish. */
  do_stars(step, t) {
    const S = this.sec(step.at.stars), F = this.world.falls(step), n = Math.min(3, Math.max(0, Math.floor((t - S - 0.2) / 0.85))), q = smooth(((t - S - 0.2) / 0.85 - n) / 0.4), spot = [[-16, 27], [-5, 30], [5, 23], [-3, 38]], k = Math.max(0, n - 1), a = mix(spot[k][0], spot[n][0], q), e = mix(spot[k][1], spot[n][1], q), to = this.world.high(a, e), wow = during(t, F, F + 1.2, 0.15), wish = during(t, F + 1.3, F + 3.0, 0.35); this.kick = 0.5; for (const w of [0, 1]) for (const i of [0, 1]) this.knee(w, i);
    this.point(GIRL, to, during(t, S + 0.05, S + 3.8, 0.35), 0); this.wonder(GIRL, wish); this.point(GIRL, this.world.high(-6, 29), during(t, F + 0.05, F + 1.3, 0.2), 0); /* she points, on the open side: nobody's face is behind her arm */ for (const w of [0, 1]) { this.gazes[w].push([to, after(t, S - 0.1, 0.3) * (1 - after(t, F - 0.1, 0.2))], [this.world.high(mix(9, -13, clamp01((t - F) / 1.05)), mix(38, 20, clamp01((t - F) / 1.05))), wow], ['child', during(t, F + (w ? 1.6 : 3.1), F + 5, 0.4)]); this.mouth(w, 'smile'); this.lean[w] = -0.07 * during(t, S, F + 1, 0.5); } if (t > S && t < S + 3.6) { this.mouth(BOY, 'oh', 'wide'); this.mouth(GIRL, t < S + 1.5 ? 'oh' : 'laugh', t < S + 1.5 ? 'wide' : 'open'); } if (wow > 0.3) for (const w of [0, 1]) this.mouth(w, 'gasp', 'wide'); if (wish > 0.4) { this.mouth(GIRL, 'smile', 'shut'); this.mouth(BOY, 'laugh', 'open'); }
  }
  /** 10. To bed: he yawns, both lie down, the quilt comes up, and their eyes fall shut. */
  do_sleep(step, t) {
    const lie = [after(t, 0.25, 1.9), after(t, 0.1, 1.9)], pull = after(t, 1.7, 1.7); this.bed = { up: pull, top: 1, lie }; this.flat = lie.map((v, w) => smooth((t - 0.7 + 0.1 * w) / 1.5)); for (const w of [0, 1]) { const deep = after(t, w ? 3.3 : 3.9, 0.7), close = smooth((t - (this.world.won?.at ?? 1e9)) / 1.4), s = w ? 1 : -1; for (const i of [0, 1]) { this.knee(w, i, 1 - this.flat[w]); this.clasp(w, i, this.flat[w]); } this.gazes[w].push(['child', 1]); this.both[w].head.rotation.x += (0.16 + 0.05 * deep) * this.flat[w]; this.both[w].head.rotation.z += s * (0.10 + 0.05 * deep + 0.07 * close) * this.flat[w]; this.mouth(w, 'smile', deep > 0.5 ? 'shut' : t > 2.2 ? 'heavy' : 'open'); } if (t > 0.5 && t < 1.7) this.mouth(BOY, 'oh', 'shut');
  }
  /** 11. The first ray falls on her face: she wakes, sits up, stretches and smiles; the crow wakes him. */
  do_again(step, t) {
    const C = step.at.crow, up = [after(t, C + 0.2, 1.5), after(t, C + 0.75, 1.5)]; this.bed = { up: 1, top: 1 - 0.95 * after(t, C - 0.05, 1.1), lie: [1, 1] }; this.flat = up.map((v) => 1 - 0.9 * v); for (const w of [0, 1]) {
      const wake = w ? C + 0.25 : C - 0.75, s = w ? 1 : -1, open = t > wake + 0.75 ? 'open' : t > wake ? 'heavy' : 'shut', stretch = during(t, C + 1.7 + 0.35 * w, C + 4.0 + 0.25 * w, 0.6), wave = w ? 0 : during(t, C + 4.3, C + 7.4, 0.45), joy = w ? during(t, C + 4.6, C + 7.4, 0.45) : 0; for (const i of [0, 1]) { this.clasp(w, i, this.flat[w]); this.knee(w, i, up[w]); } /* the arm beside the other one stays close to the own head */ this.hooray(w, stretch, 1, w ? 0 : 1); this.wave(GIRL, wave, 0, t * 9); this.wave(BOY, joy, 1, t * 9 + 1); this.lean[w] -= 0.12 * stretch; this.gazes[w].push(['child', 1], [this.world.rooster, during(t, C + 0.35 + 0.3 * w, C + 1.7 + 0.2 * w, 0.3) * 0.9]);
      this.both[w].head.rotation.x += 0.21 * this.flat[w]; this.both[w].head.rotation.z += s * 0.15 * this.flat[w]; this.mouth(w, 'smile', open); if (stretch > 0.35) this.mouth(w, w ? 'oh' : 'laugh', 'happy'); if (wave > 0.3 || joy > 0.3) this.mouth(w, 'laugh', 'open'); }
  }
  /** The game: they look at the cards with the child, and when it is right they do what was asked for. */
  plays(step, t) {
    const { sight, won } = this.world; if (sight && this.i === this.world.playing && step.act !== 'sleep') for (const w of [0, 1]) { this.gazes[w].push([sight.to, sight.k * 0.9]); if (sight.k > 0.4) this.mouth(w, 'smile'); } if (!won || this.i !== won.i || t < won.at) return; const s = t - won.at, k = during(s, 0.5, 3.4, 0.4); if (k <= 0) return; if (step.act === 'sleep') return;
    if (step.act === 'play') for (const w of [0, 1]) { const hop = Math.max(0, Math.sin((s - 0.5) * 6.2 + w * 0.9)) * k; this.both[w].hips.position.y += 0.06 * hop; for (const q of this.both[w].feet) q.y += 0.055 * hop; this.hooray(w, k, 0.9); this.gazes[w].push(['child', k]); this.mouth(w, 'laugh', 'open'); }
    else { this.gazes[GIRL].push(['light', k * (1 - after(s, 2.1, 0.4))], ['child', after(s, 2.1, 0.4) * k]); this.gazes[BOY].push(['light', k * (1 - after(s, 1.5, 0.4))], ['child', after(s, 1.5, 0.4) * k]); if (step.act === 'moon') { this.point(GIRL, this.light, during(s, 0.5, 2.5, 0.35), 0); this.wave(BOY, k, 1, s * 9); } else { this.hooray(BOY, k, 0.85); this.clap(GIRL, k); } for (const w of [0, 1]) this.mouth(w, 'laugh', w ? 'open' : 'happy'); }
  }
  /** What the quilt lies on: for each of the two a line from the breast to the feet, [x, y, z, how wide]. */
  under() { return this.both.map((who, w) => { const skirt = w === GIRL ? 1 : 0; /* her wide skirt lies under it too */ const at = (o, x, y, z) => { P.set(x, y, z); o.updateWorldMatrix(true, false); o.localToWorld(P); this.set.worldToLocal(P); return [P.x, P.y, P.z]; }, breast = at(who.body, 0, who.torso * 0.98, who.front * 0.7), hip = at(who.body, 0, 0.05, who.front * 0.9), g = who.group.position, f = who.feet[0], a = who.group.rotation.y, foot = [(g.x + Math.sin(a) * f.z) * BIG, (g.y + f.y) * BIG, (g.z + Math.cos(a) * f.z) * BIG]; return { line: [[...breast.map((v, n) => v + (n === 1 ? 0.015 : 0)), 0.235], [hip[0], hip[1] + 0.03 + 0.06 * skirt, hip[2] + 0.02, 0.23 + 0.03 * skirt], [mix(hip[0], foot[0], 0.5), foot[1] + 0.13 + 0.05 * skirt, mix(hip[2], foot[2], 0.5), 0.19 + 0.03 * skirt], [foot[0], foot[1] + 0.15, foot[2] + 0.04, 0.16]] }; }); }
  /** The shawl, once both are where they are. */
  cover(clock) {
    const bodies = this.both.map((who, w) => { const s = SEAT[w], k = this.sits[w] * (1 - smooth(this.bed.lie[w] * 2)); P.set(0, who.torso * 0.93, 0); who.body.updateWorldMatrix(true, false); who.body.localToWorld(P); this.set.worldToLocal(P); return { x: mix(s.x, P.x * 0.75 + s.x * 0.25, k), z: mix(s.z, P.z * 0.75 + s.z * 0.25, k), seat: FLOOR, top: mix(FLOOR + 0.45, P.y, k), r: w ? 0.262 : 0.25 }; }); this.shawl.show(bodies[0], bodies[1], STAIRS.out, this.wrap.slip, this.wrap.shut, clock, this.bed.up);
  }
  /** Whether her frock lies in her lap or hangs as she stands. */
  dress() { const k = this.sits[GIRL]; if (Math.abs(k - (this.was ?? 1)) > 0.02 || (this.was !== k && (k === 0 || k === 1))) { this.lap.set(k, LAP); this.was = k; } }
}
export { faceTo, fingers, settle };
