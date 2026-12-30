/**
 * The boy and the girl who are Humpty's friends: the two children of "Rain Rain
 * Go Away" (sawan-kids.js, sawan-acts.js) in other clothes, on a dry morning, and
 * with other things to do: they wave, clap his wall song with him, see it coming,
 * cry "oh!", run to him, and never leave him again.
 *
 * All they can do with arms, feet and faces comes from there; here is where they
 * stand (`where`) and what they do on each word. Humpty is the one they look at,
 * unless an act says otherwise.
 */
import { armTo, fingers, onChest, palmAt, palmTo, squash, wave } from './jadu-folk.js';
import { finished } from './finish-kit.js';
import { after, during, look } from './sawan-kids.js';
import { Players } from './sawan-acts.js';
import { G } from './kila-fort.js';
import { levels } from './kila-thin.js';
import { BackHair } from './kila-hair.js';
import { CLOTH, clothAt, inRing, joined, onCloth, ringAt, songTimes } from './kila-song.js';
import { HEAP, STEPS, WALL } from './kila-court.js';
import { bitAt, HURT, hugTimes, NEST } from './kila-egg.js';
import { clamp01, mix, smooth, TAU } from './sawan-stuff.js';

const FOLK = [
  { pieces: 0.6, leg: 0.41, torso: 0.36, head: 0.224, wide: 0.133, arm: 0.322, dress: 'tee', shoes: 'laces', hair: 'straight', print: 'stripes', printed: 0.12, collar: '#fff6e6', sockTop: '#f0a81c', shoe: '#f4efe4', shoeTrim: '#2f6fae', skin: '#b5784f', locks: '#1a0f0a', top: '#2f7fc4', bottom: '#e9d9b8', trim: '#fff6e6', seed: 2.3,
    face: { eye: 0.216, tall: 1.13, brow: 0.031, arch: 0.045, cheek: 0.085, jaw: 0.1, chin: 0.05, broad: 0.985, nose: 0.09, noseWide: 0.082, ear: 0.225, mouth: 0.215, lip: '#b0604f', softLips: true } },
  { pieces: 0.6, leg: 0.415, torso: 0.43, head: 0.226, wide: 0.141, arm: 0.352, dress: 'frock', shoes: 'strap', hair: 'plaits', skin: '#c08a60', locks: '#24140c', top: '#f2c230', bottom: '#f2c230', trim: '#fffaf0', ribbon: '#2f9a5f', sash: '#2f9a5f', print: 'flowers', printed: 0.1, shoe: '#a8322c', bangles: true, seed: 0.9,
    face: { broad: 0.93, jaw: 0.17, chin: 0.075, lash: 1, eye: 0.203, tall: 1.1, slant: 0.065, brow: 0.026, arch: 0.06, iris: 'eyeWarm', nose: 0.1, noseWide: 0.074, mouth: 0.232, lip: '#c4605a', cheek: 0.05, softLips: true } },
];
/** When he sits high up one looks into the legs of his shorts: there is cloth, not a hole. */
function lining(who) {
  const wide = 0.036 + who.spec.leg * 0.03 + 0.027, g = new THREE.CircleGeometry(wide, 20).rotateX(Math.PI / 2), m = new THREE.MeshStandardMaterial({ color: new THREE.Color(who.spec.bottom).multiplyScalar(0.62), roughness: 0.95, envMapIntensity: 0.4 });
  return who.legs.map((leg) => { const d = new THREE.Mesh(g, m); d.position.y = -who.half * 0.84; d.visible = false; leg.add(d); return d; });
}
/** Where they stand: when they greet; while he sits up there; by the straw. */
/** From the fourth line on both stand before the wall, on Humpty's left: the horses and the men come in from the gate. */
const FRONT = [[0.41, -1.45, G, 0.5], [-0.27, -1.54, G, 0.45]], HORSE = [2.2, 1.45, -2.7], MEN = [2.6, 1.4, -2.65];
/** Close to him, one on each side, for the hug; and a step back from him afterwards. */
const CLOSE = [[NEST[0] + 0.425, NEST[2] - 0.03, G + 0.05, -0.8], [NEST[0] - 0.425, NEST[2] - 0.03, G + 0.05, 0.8]], NEXT = [[NEST[0] + 0.6, NEST[2] + 0.06, G, -0.6], [NEST[0] - 0.6, NEST[2] + 0.06, G, 0.6]];
/** While all sing: beside his wall and beside the straw; where they hold the cloth; and in the evening. */
const SONG = [[1.86, -1.6, G, -0.62], [-0.22, -1.45, G, 0.45]], HOLDS = [[1.82, -1.52, G, -0.95], [0.07, -1.48, G, 0.95]], LAST = [[-0.3, WALL.z + 0.17, WALL.top - 0.3, -0.35], [-1.93, -1.72, G, 0.5]];
const HI = [[-2.58, -2.6, G, 0.66], [-1.56, -2.3, G, 0.4]], UP = [[1.6, -2.52, G, -0.42], [-1.66, -2.5, G, 0.5]], BY = [[HEAP.x + 0.66, HEAP.z - 0.26, G, -0.55], [HEAP.x - 0.5, HEAP.z - 0.4, G, 0.42]];

export class Friends extends Players {
  constructor(set) { super(set, FOLK); for (const who of this.both) who.even = true; this.free = [false, false]; /* Faces stay clear: the coarse shadow of hair and hands would lie on them like dirt. */ for (const who of this.both) for (const m of who.skinOf.meshes) m.userData.receiveShadow = false; this.plain = this.both.map((who, w) => levels(who.group, w ? 0.62 : 0.68)); this.back = new BackHair(this.both); this.lining = lining(this.both[0]); }
  /** Never do two shut their eyes at the same time: Humpty goes first, then the boy, then the girl. */
  place(w, p, t) { const who = this.both[w]; who.blink *= (1 - this.world.shut()) * (w ? 1 - Math.min(1, this.both[0].blink * 3) : 1); super.place(w, p, t); if (!w) for (const m of this.lining) m.visible = p.perch > 0; if (p.perch > 0) this.perch(w, p.perch); }
  /** On the edge of the wall, the legs hanging and swinging, the hands on the stone. */
  perch(w, e) {
    const who = this.both[w], [x, z, , turn] = LAST[0], tall = who.leg * 0.985, c = this.clock, g = who.group, half = Math.sin(Math.PI * e), swing = [0, 1].map((i) => Math.sin(c * 3.41 + i * 2.6)); g.position.set(mix(g.position.x, x, e), mix(g.position.y, WALL.top + 0.112 - tall, e) + 0.05 * half, mix(g.position.z, z, e)); g.rotation.y = mix(g.rotation.y, turn, e); who.body.rotation.x += 0.05 * e + 0.2 * half;
    who.feet.forEach((foot, i) => { const to = { y: tall - who.half - who.ankle + 0.012 + 0.018 * Math.max(0, swing[i]), z: who.half + 0.005 + 0.056 * swing[i], x: (i ? 1 : -1) * 0.006, tip: 0.3 - 0.22 * swing[i] }; for (const n of ['x', 'y', 'z', 'tip']) foot[n] = mix(foot[n], to[n], e); }); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.08), -0.05, 0.05, [s * 0.3, -0.12, 1], [0, -1, -0.1], { much: e, hold: 'flat' }); }
  }
  splash() {}
  /** From the fourth line on the men and the horses are there too: then the two are drawn with fewer triangles, except where they stand right in front. */
  act(plan, i, t, world) { const act = plan.steps[i].act, plain = !['hello', 'wall', 'fall'].includes(act); for (const set of this.plain) set(plain); super.act(plan, i, t, world); }
  /** Who turns while walking keeps to the foot that went first. */
  along(t, track) { const p = super.along(t, track); if (p.way !== undefined) p.lead = Math.sin(p.way) >= 0 ? 1 : 0; /* A step or two aside is taken without turning away. */ if (p.way !== undefined && p.far < 0.32) { let i = 0; while (i < track.length - 1 && t >= track[i + 1][0]) i += 1; const a = track[i], b = track[i + 1]; if (Math.abs(a[4] - b[4]) < 0.7) p.turn = mix(a[4], b[4], smooth((t - a[0]) / (b[0] - a[0]))); } /* On the way to the dance and back they pass right in front: sideways, the face to the child, and they turn only at the side. */ const e = this.passing(t); if (e > 0) { const to = Math.atan2(-this.set.position.x - p.x, 0.22 - p.z - this.off), d = Math.atan2(Math.sin(p.turn - to), Math.cos(p.turn - to)); p.turn += (Math.max(-0.7, Math.min(0.7, d)) - d) * e * smooth((p.z + 1.95) / 0.35); } return p; }
  passing(t) { if (this.step.act !== 'all') return 0; const { ring } = songTimes(this.step); return Math.max(during(t, ring.a - 2.1, ring.a - 0.2, 0.35), during(t, ring.b + 0.3, ring.b + 2.9, 0.35)); }
  /** Nobody sings on while he falls. */
  sing(step, t) { if (step.act !== 'fall' || t < step.lines[0].words[2][0] - 0.1) super.sing(step, t); }
  arms() { return [0, 1]; }
  things() { return { sway: 0 }; }
  /** What Humpty is to them: his face, in the set. */
  humpty() { const [x, y, z] = this.world.egg(this.i, this.t); return [x, y + 0.08, z + this.off + 0.2]; }
  gaze(w, list = [], head) { super.gaze(w, [[this.humpty(), 1], ...list], head); }

  where(step, t) {
    if (step.act === 'hello') return HI.map(([x, z, y, turn]) => ({ x, z, y, turn }));
    if (step.act === 'wall') { const [b, g] = HI, [u, v] = UP; return [{ track: [[0, ...b], [0.05, ...b], [0.62, -1.15, -2.95, G, 1.4], [1.62, 1.0, -2.98, G, 1.2], [2.12, ...u], [99, ...u]] }, { track: [[0, ...g], [0.25, ...g], [0.75, ...v], [99, ...v]] }]; }
    if (step.act === 'fall') { const at = step.lines[0].words[5][0], [u, v] = UP, [b, g] = BY; return [{ track: [[0, ...u], [at + 0.75, ...u], [at + 1.35, ...b], [99, ...b]] }, { track: [[0, ...v], [at + 0.45, ...v], [at + 1.45, 0.02, -2.76, G, 1.2], [at + 1.95, ...g], [99, ...g]] }]; }
    if (step.act === 'horses') { const [b, g] = BY, [u, v] = FRONT; return [{ track: [[0, ...b], [0.05, ...b], [0.45, 1.05, -2.72, G, -1.3], [0.95, 0.42, -2.5, G, -0.6], [1.35, 0.41, -1.9, G + 0.22, 0.2, 0.1], [1.75, ...u, 0.05], [99, ...u]] }, { track: [[0, ...g], [0.1, ...g], [0.55, 0.4, -1.86, G + 0.22, 0.0, 0.1], [0.95, 0.24, -1.42, G, -0.6, 0.05], [1.35, ...v], [99, ...v]] }]; }
    if (step.act === 'hug') { const T = hugTimes(step, (v) => this.sec(v)), h = T.hug, [b, g] = FRONT, [u, v] = CLOSE, [p, q] = NEXT; return [
      { track: [[0, ...b], [h - 1.9, ...b], [h - 1.55, 0.41, -1.9, G + 0.22, 0.2, 0.1], [h - 1.2, 0.44, -2.45, G, 0.9, 0.05], [h - 0.8, 0.95, -2.62, G, 1.2], [h - 0.42, 1.5, -2.2, G, 0.1], [h - 0.02, ...u], [T.lets, ...u], [T.lets + 0.4, ...p], [99, ...p]] },
      { track: [[0, ...g], [h - 0.62, ...g], [h - 0.04, ...v], [T.lets, ...v], [T.lets + 0.4, ...q], [99, ...q]] }]; }
    if (step.act === 'all') return this.sung(step, t);
    if (step.act === 'bye') return LAST.map(([x, z, y, turn], w) => ({ x, z, y, turn, perch: w ? 0 : 1 }));
    return FRONT.map(([x, z, y, turn]) => ({ x, z, y, turn }));
  }
  /** Their ways while all is sung twice: to their places, to the cloth, to him for the hug, into the ring, and the same again; then to where the evening finds them. */
  sung(step, t) {
    const S = songTimes(step), R = ringAt(step, t), [V0, V1] = S.verses, spots = (w) => { const at = SONG[w], hold = HOLDS[w], hug = CLOSE[w], free = NEXT[w], list = [[0, ...free], [3.5 + 0.3 * w, ...free], [4.8 + 0.2 * w, ...at]]; for (const V of S.verses) list.push([w ? V.had - 0.12 : V.sees - 0.1, ...at], [w ? V.had + 0.5 : V.sees + 0.75, ...hold], [V.together - 0.85, ...hold], [V.together - 0.08, ...hug], [V.again + 0.05, ...hug], [V.again + 0.45, ...free]); return list; };
    if (R.within) return [1, 2].map((n) => { const [x, z, turn, way] = inRing(R.angles[n]); return { x, z, y: G, turn, way, gone: R.gone, far: R.far, lead: 1 }; });
    const [b, g] = [0, 1].map(spots), cut = (l, a, z) => l.filter(([s]) => (a === null || s > a) && (z === null || s < z)), [, bx, gx] = R.angles.map(inRing), a = S.ring.a, z = S.ring.b, put = (q) => [q[0], q[1], G, q[2]];
    if (t <= a) { b.splice(0, b.length, ...cut(b, null, a - 1.9), [a - 1.8, ...NEXT[0]], [a - 1.0, 2.05, -2.3, G, 0.4], [a - 0.1, ...put(bx)], [99, ...put(bx)]); g.splice(0, g.length, ...cut(g, null, a - 2.1), [a - 2.0, ...NEXT[1]], [a - 1.45, 0.85, -1.27, G, 1.4], [a - 0.95, 1.7, -1.5, G, 1.9], [a - 0.2, ...put(gx)], [99, ...put(gx)]); return [{ track: b }, { track: g }]; }
    const L = S.leaves, late = (l) => cut(l, z + 2.7, V1.again + 1); return [
      { track: [[z, ...put(bx)], [z + 0.25, ...put(bx)], [z + 1.2, 2.3, -1.9, G, -0.5], [z + 1.7, ...SONG[0]], ...late(b), [L + 1.3, ...NEXT[0]], [L + 1.8, 1.3, -1.9, G + 0.32, -1.1, 0.1], [L + 1.95, 1.3, -1.9, G + 0.32, -1.1], [L + 2.5, 0.2, WALL.z + 0.05, WALL.top, -0.9, 0.3], [L + 2.6, 0.2, WALL.z + 0.05, WALL.top, -0.9], [L + 3.2, -0.3, WALL.z + 0.05, WALL.top, -0.4], [99, -0.3, WALL.z + 0.05, WALL.top, -0.4]], perch: after(t, L + 3.3, 0.5) },
      { track: [[z, ...put(gx)], [z + 0.15, ...put(gx)], [z + 1.0, 1.75, -1.5, G, -1.2], [z + 1.75, 0.85, -1.27, G, -1.3], [z + 2.65, ...SONG[1]], ...late(g), [L + 0.3, ...NEXT[1]], [L + 1.0, -0.1, -1.4, G, -1.2], [L + 2.1, -1.3, -1.38, G, -1.0], [L + 2.7, ...LAST[1]], [99, ...LAST[1]]] }];
  }
  /** In the ring they look at each other, not over their shoulder; and whoever turns the back to the child has round hair there. */
  show(w, most) { if (!this.rings) super.show(w, most); }
  raw(plan, i, t) { this.rings = false; this.back.show(false); super.raw(plan, i, t); }

  /* ---- what they can do ---- */
  /** Hands that meet on the beats: `first`, then every `each` seconds. */
  claps(w, t, e, first, each) { if (e <= 0) return; const who = this.both[w], k = (t - first) / each, off = Math.abs(k - Math.round(k)) * 2, gap = 0.012 + 0.12 * smooth(off * 1.25); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * gap, who.torso * 0.86, who.front + 0.17, [-s * 0.12, 1, 0.42], [-s, 0, 0.05], { much: e, hold: 'flat' }); } who.hips.position.y -= 0.018 * (1 - smooth(off * 1.6)) * e; }
  /** An open hand that shows somebody or something: a place of the set. */
  shows(w, i, [x, y, z], e, hold = 'give') { if (e <= 0) return; const who = this.both[w], o = who.arms[i].shoulder.position, r = who.reach * 0.93; who.body.updateWorldMatrix(true, false); const p = who.body.worldToLocal(new THREE.Vector3(x + this.set.position.x, y, z + this.off)).sub(o).normalize(); p.z = Math.max(p.z, 0.22); p.normalize(); armTo(who, i, o.x + p.x * r, o.y + p.y * r, o.z + p.z * r, e); fingers(who, i, hold, e); }
  /** Hands on the cheeks: oh no! Under the cheekbones, so that the face stays free. */
  cheeks(w, e) { if (e <= 0) return; const who = this.both[w], R = who.R; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * R * 0.93, who.torso + R * 0.3, R * 0.68, [-s * 0.12, 1, 0.02], [-s, 0.05, -0.45], { much: e, hold: 'flat', off: 0.004 }); } }
  gasp(w, e) { if (e > 0.4) look(this.both[w], 'wide', 'oh'); }
  worried(w, e) { if (e > 0.4) look(this.both[w], 'open', 'sad'); }
  /** Bent over to him, a hand on the knee. */
  bends(w, e) { if (e <= 0) return; const who = this.both[w], s = w ? 1 : -1; who.body.rotation.x += 0.24 * e; who.body.rotation.z -= s * 0.05 * e; }
  /** A palm on his shell, and it strokes. */
  strokes(w, i, t, e) { if (e <= 0) return; const [x, y, z] = this.world.egg(this.i, this.t), s = w ? -1 : 1, up = 0.03 * Math.sin(t * 2.6); this.late.push(() => palmAt(this.both[w], i, x + this.set.position.x + s * 0.2, y + 0.06 + up, z + this.off - 0.06, [s * -0.2, 0.75, 0.6], [-s, -0.1, 0.25], { much: e, hold: 'give', along: 0.55 })); }

  /** Standing: they dance a little in the knees, look at each other, clap, wave; never both the same. `glad`: how cheerful it is. */
  play(t, e, glad = 1) {
    if (e <= 0) return; const c = this.clock, beat = TAU / 1.84; this.both.forEach((who, w) => { const k = Math.abs(Math.sin(c * beat * 0.5 + w * 0.7)); who.hips.position.y -= 0.02 * k * e * glad; who.body.rotation.z += 0.05 * Math.sin(c * beat * 0.5 + w * 1.4) * e * glad; who.head.rotation.z += 0.05 * Math.sin(c * beat * 0.5 + w + 0.6) * e; });
    const J = this.turn(c, [['clap', 2.8], ['look', 1.7], ['wave', 2.3], ['show', 2.2], ['child', 1.5]]), S = this.turn(c + 3.9, [['show', 2.1], ['child', 1.7], ['clap', 2.9], ['look', 1.8], ['wave', 2.3]]), much = (o, k) => (o[k] ?? 0) * e, at = this.world.egg(this.i, this.t);
    [J, S].forEach((o, w) => { this.claps(w, t, much(o, 'clap') * glad, 0.66, 0.46); wave(this.both[w], w ? 0 : 1, t + w, much(o, 'wave') * glad); this.shows(w, w ? 1 : 0, at, much(o, 'show')); this.looks[w].push(['other', much(o, 'look')], ['child', Math.max(much(o, 'wave'), much(o, 'child'))]); if (e > 0.5 && glad > 0.5 && ['clap', 'look', 'wave', 'child'].some((n) => (o[n] ?? 0) > 0.4)) this.laugh(w); });
    this.cheer(t);
  }
  /** They look on: what happens there is so good. `there`: a place of the set. */
  watch(t, e, there, glad = 1) {
    if (e <= 0) return; const c = this.clock, J = this.turn(c, [['there', 2.2], ['clap', 2.4], ['him', 1.9], ['child', 1.6], ['show', 2.1]]), S = this.turn(c + 4.7, [['him', 2.0], ['show', 2.2], ['child', 1.7], ['there', 2.0], ['clap', 2.6]]), much = (o, k) => (o[k] ?? 0) * e, far = [there[0], there[1], there[2] + this.off];
    this.both.forEach((who, w) => { const k = Math.abs(Math.sin(c * 1.7 + w * 0.7)); who.hips.position.y -= 0.016 * k * e * glad; who.body.rotation.z += 0.04 * Math.sin(c * 1.7 + w * 1.4) * e; }); [J, S].forEach((o, w) => { this.claps(w, t, much(o, 'clap') * glad, 0.66, 0.46); this.shows(w, 1, there, much(o, 'show')); this.looks[w].push([far, Math.max(much(o, 'there'), much(o, 'show'))], ['child', much(o, 'child')]); if (e > 0.5 && glad > 0.5) this.laugh(w); }); this.cheer(t);
  }
  /** By the straw: they comfort him. */
  care(t, e) {
    if (e <= 0) return; const c = this.clock, J = this.turn(c + 1.2, [['stroke', 3.4], ['other', 1.8], ['child', 1.6], ['heart', 2.2]]), S = this.turn(c + 4.4, [['stroke', 3.6], ['child', 1.7], ['heart', 2.0], ['other', 1.7]]), much = (o, k) => (o[k] ?? 0) * e; this.both.forEach((who, w) => { who.body.rotation.z += 0.03 * Math.sin(c * 1.7 + w) * e; });
    [J, S].forEach((o, w) => { const k = much(o, 'stroke'); this.bends(w, 0.35 * e + 0.55 * k); this.strokes(w, w, t, k); onChest(this.both[w], w ? 0 : 1, much(o, 'heart')); this.looks[w].push(['other', much(o, 'other')], ['child', much(o, 'child')]); if (e > 0.5 && (o.child ?? 0) < 0.5) this.worried(w, e); }); this.cheer(t);
  }
  cheer(t) { const at = this.world.won(this.i); if (!(t > at)) return; const e = during(t, at, at + 3, 0.35); for (const w of [0, 1]) { this.jump(w, t, at + 0.55 + 0.12 * w, 0.1); this.jump(w, t, at + 1.15 + 0.12 * w, 0.08); if (w) for (const i of [0, 1]) this.hurrah(1, i, t, e); else this.claps(0, t, e, at, 0.3); this.looks[w].push(['child', during(t, at, at + 2, 0.25)]); if (e > 0.3) this.laugh(w); } }

  /* ---- the acts ---- */
  do_wait(step, t) { this.care(t, 1); }

  /** They wave to you; at his name they show him to you; they clap for the bow and giggle at the dusting. */
  do_hello(step, t) {
    const N = this.sec(step.at.name), hi = [during(t, 0.3, N - 0.3, 0.42), during(t, 0.12, N - 0.45, 0.42)], show = during(t, N - 0.2, N + 1.2, 0.3), clap = during(t, N + 1.05, N + 2.9, 0.3), at = this.world.egg(this.i, t);
    wave(this.both[0], 1, t, hi[0]); wave(this.both[1], 0, t * 0.94 + 0.6, hi[1]); for (const w of [0, 1]) { this.looks[w].push(['child', Math.max(hi[w] * (1 - during(t, 0.75 + 0.2 * w, 1.75, 0.25)), during(t, N + 0.25, N + 1.0, 0.25))]); this.shows(w, w ? 1 : 0, at, show); this.claps(w, t, clap, N + 1.3, 0.34 + 0.03 * w); if (t > 0.1 && t < N + 3) this.laugh(w); this.both[w].hips.position.y -= 0.016 * Math.abs(Math.sin(t * 4.1 + w)); } this.shake(1, t, during(t, N + 2.3, N + 3.6, 0.3)); this.play(t, after(t, N + 3.1, 0.7));
  }
  /** They clap the beat; on SAT they cheer; on WALL they show it. */
  do_wall(step, t) {
    const [l] = step.lines, W = l.words.map((q) => q[0]), M = step.means?.[this.world.lang], calm = Math.max((M?.[1] ?? 0) + 0.3, l.to + 1.6), wall = [-0.15, WALL.top - 0.25, WALL.z + 0.25]; const clapA = during(t, W[0] + 0.62, W[2] + 0.05, 0.25), yes = during(t, W[2] - 0.05, W[5] - 0.05, 0.22), show = during(t, W[5] - 0.18, l.to + 0.35, 0.22), clapB = during(t, l.to + 0.2, calm + 0.2, 0.3);
    this.claps(0, t, clapA, W[0], 0.46); this.claps(1, t, clapA * after(t, 1.0, 0.25), W[0], 0.46); for (const i of [0, 1]) { this.hurrah(0, i, t, yes); if (i) this.hurrah(1, 1, t, yes); } this.shows(0, 0, wall, show); this.shows(1, 1, wall, show); this.claps(0, t, clapB, W[5], 0.46); this.claps(1, t, clapB, W[5], 0.46); squash(this.both[0], 0.5 * during(t, W[2] - 0.05, W[2] + 0.3, 0.12));
    this.looks[0].push([[wall[0], wall[1], wall[2] + this.off], show * 0.8], ['child', during(t, l.to - 0.1, l.to + 1.2, 0.3)]); this.looks[1].push([[wall[0], wall[1], wall[2] + this.off], show * 0.8], ['child', during(t, l.to + 0.5, l.to + 1.8, 0.3)]); if (t > 0.6 && t < calm + 0.6) for (const w of [0, 1]) this.laugh(w); this.play(t, after(t, calm, 0.7));
  }
  /** They see the butterfly; they see him lean: careful! He falls: hands on the cheeks. They run to him. */
  do_fall(step, t) {
    const [l] = step.lines, W = l.words.map((q) => q[0]), at = W[5], runs = at + 0.75, M = step.means?.[this.world.lang], cracks = at + 1.97, calm = Math.max(cracks + 2.6, (M?.[1] ?? 0) + 0.2), egg = this.world.egg(this.i, t), sees = during(t, 0.25, W[1], 0.3), stop = during(t, W[1] + 0.1, at + 0.02, 0.28), oh = during(t, at - 0.12, runs + 0.05, 0.16), oh2 = during(t, cracks + 0.05, cracks + 2.0, 0.22);
    this.shows(0, 0, [egg[0], egg[1] + 0.12, egg[2]], sees, 'one'); this.shows(1, 1, [egg[0], egg[1] + 0.12, egg[2]], sees * 0.9, 'one'); for (const w of [0, 1]) { for (const i of [0, 1]) this.shows(w, i, [egg[0] + (i ? 0.12 : -0.12), egg[1] - 0.5, egg[2] + 0.2], stop, 'open'); this.both[w].body.rotation.x += 0.1 * stop; this.cheeks(w, w ? during(t, at - 0.1, at + 0.4, 0.15) : oh); this.cheeks(w, oh2); if (t < W[1]) { if (t > 0.3) this.laugh(w); } else if (t < cracks + 2.1) this.gasp(w, 1); else this.worried(w, 1); }
    this.bends(0, during(t, runs + 0.6, cracks + 0.1, 0.25)); this.bends(1, during(t, at + 2.1, cracks + 0.3, 0.2)); this.looks[0].push(['other', during(t, cracks + 1.2, cracks + 1.8, 0.2)]); this.care(t, after(t, calm, 0.6));
  }
  /** Hooves! They run round to his other side; HORSES: they cheer and show them. It sniffs him: they hold their breath; it blows: they laugh. */
  do_horses(step, t) {
    const [l] = step.lines, W = l.words.map((q) => q[0]), { sniff, blow, neigh } = step.at, M = step.means?.[this.world.lang], calm = Math.max(neigh + 1.3, (M?.[1] ?? 0) + 0.3), there = [HORSE[0], HORSE[1], HORSE[2] + this.off], nose = [HEAP.x + 0.3, 1.2, HEAP.z + 0.1 + this.off], yes = during(t, W[3] - 0.05, 2.75, 0.25), show = during(t, 2.55, sniff + 0.5, 0.3), hush = during(t, sniff + 0.4, blow + 0.05, 0.3), ha = during(t, blow + 0.1, calm + 0.3, 0.25), again = M ? during(t, M[0], M[1], 0.3) : 0, oh = during(t, neigh, neigh + 0.9, 0.2);
    for (const w of [0, 1]) { this.hurrah(w, 1, t, yes); if (!w) this.hurrah(w, 0, t, yes); this.shows(w, 1, HORSE, Math.max(show * (w ? 0 : 1), again)); this.claps(w, t, during(t, blow + 0.5 + 0.2 * w, M ? M[0] : neigh, 0.3), blow, 0.46); this.looks[w].push([there, Math.max(during(t, 0.2, sniff + 0.3, 0.3), again)], [nose, during(t, sniff + 0.2, blow + 0.4, 0.3)], ['other', during(t, blow + 0.5, blow + 1.3, 0.2)], ['child', during(t, blow + 1.3 + 0.2 * w, neigh, 0.2)], [[3.6, 1.5, -3.2 + this.off], oh]); this.shake(w, t, during(t, blow + 0.2, blow + 1.6, 0.3)); if (t < W[3] || hush > 0.4) this.gasp(w, 1); else if (t < sniff + 0.4 || ha > 0.4) this.laugh(w); if (oh > 0.4 && w) this.gasp(w, 1); } onChest(this.both[1], 0, hush); this.watch(t, after(t, calm, 0.6), HORSE, 0.8);
  }
  /** Drums! Who comes there? MEN: they cheer; the men stop and salute, and so do they. The turban slips: they hold their sides. */
  do_men(step, t) {
    const [l] = step.lines, W = l.words.map((q) => q[0]), { stop } = step.at, M = step.means?.[this.world.lang], down = Math.max(stop + 2.2, M ? M[1] - 0.2 : 0), calm = down + 1.5, gate = [2.1, 1.4, -5.5 + this.off], row = [MEN[0], MEN[1], MEN[2] + this.off], hears = during(t, 0.1, W[4], 0.25), yes = during(t, W[4] - 0.05, stop + 0.1, 0.25), sal = during(t, stop + 0.35, stop + 1.55, 0.25), ha = during(t, stop + 1.3, calm + 0.2, 0.3);
    for (const w of [0, 1]) { this.shows(w, 1, w ? [2.2, 1.3, -4.6] : [2.2, 1.7, -4.6], hears * (w ? 0.9 : 1), 'one'); this.hurrah(w, 1, t, yes); if (w) this.hurrah(w, 0, t, yes); this.salutes(w, sal); this.looks[w].push([gate, hears], [row, during(t, W[4] - 0.1, stop + 0.5, 0.2)], ['child', during(t, stop + 0.45, stop + 1.3, 0.2)], [row, during(t, stop + 1.3, down + 0.3, 0.2)], ['other', during(t, down + 0.3, down + 1.2, 0.2)]); if (t < W[4] - 0.1) this.gasp(w, t > 0.35 ? 1 : 0); else if (t < calm) this.laugh(w); this.shake(w, t, ha); this.claps(w, t, during(t, down, calm, 0.3), down, 0.36 + 0.05 * w); } onChest(this.both[1], 0, ha * (1 - after(t, down - 0.2, 0.3))); this.watch(t, after(t, calm, 0.6), MEN, 0.8);
  }
  salutes(w, e) { if (e <= 0) return; const who = this.both[w], R = who.R; palmTo(who, 1, R * 1.17, who.torso + R * 1.4, R * 0.42, [-0.62, 0.76, 0.1], [0.28, 0.05, 1], { much: e, hold: 'flat', along: 0.7 }); who.body.rotation.x -= 0.04 * smooth(e); }
  /** Will it hold? Fingers pressed together; it is on: they rise on their toes; it falls: oh no! And again. Then she looks at him: he looks at her: they know what to do. */
  do_together(step, t) {
    const { one, press, drop, two, set, slide } = step.at, M = step.means?.[this.world.lang], calm = Math.max(slide + 3.4, (M?.[1] ?? 0) + 0.3), hope = Math.max(during(t, one - 0.2, drop, 0.25), during(t, two + 0.3, slide, 0.25)), up = Math.max(during(t, press, drop, 0.2), during(t, set, slide, 0.2)), oh = Math.max(during(t, drop + 0.03, drop + 1.0, 0.13), during(t, slide + 0.3, slide + 1.3, 0.13)), bit = (n) => { const q = bitAt(step, t, n); return [q[0], q[1], q[2] + this.off]; }, idea = during(t, calm - 1.4, calm + 0.3, 0.3);
    for (const w of [0, 1]) { this.hopes(w, hope); this.both[w].body.position.y += 0.014 * up; this.cheeks(w, oh); this.looks[w].push([bit(0), during(t, one - 0.3, drop + 0.7, 0.2)], [bit(1), during(t, two, slide + 1.0, 0.2)], ['other', during(t, slide + 1.3, slide + 2.1, 0.2)], ['child', idea]); if (oh > 0.35) this.gasp(w, 1); else if (up > 0.4) this.laugh(w); else if (t > slide + 1) (idea > 0.4 ? this.laugh(w) : this.worried(w, 1)); }
    // He scratches his head like the men; she puts up a finger: I know!
    const b = this.both[0], a = t * 9; palmTo(b, 1, b.R * 1.12, b.torso + b.R * 1.5 + 0.014 * Math.sin(a), -b.R * 0.05, [-0.5, 0.75, -0.3], [-0.85, -0.2, -0.2], { much: during(t, slide + 1.3, calm - 1.2, 0.3), hold: 'grab', along: 0.75, cut: 4 }); const g = this.both[1]; palmTo(g, 1, g.wide + 0.07, g.torso * 1.12, 0.17, [0.05, 1, 0.1], [-0.1, 0, 1], { much: idea, hold: 'one' }); this.care2(t, after(t, calm, 0.6));
  }
  /** Both hands pressed together before the breast: let it hold! */
  hopes(w, e) { if (e <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * 0.016, who.torso * 0.72, who.front + 0.09, [-s * 0.1, 1, 0.25], [-s, 0, 0], { much: e, hold: 'soft' }); } }
  /** They wait beside him, and think of him. */
  care2(t, e) { if (e <= 0) return; const c = this.clock, J = this.turn(c + 1.2, [['heart', 2.4], ['other', 1.8], ['child', 1.6], ['think', 2.4]]), S = this.turn(c + 4.4, [['child', 1.7], ['heart', 2.4], ['think', 2.2], ['other', 1.7]]); [J, S].forEach((o, w) => { const much = (k) => (o[k] ?? 0) * e, who = this.both[w]; who.body.rotation.z += 0.03 * Math.sin(c * 1.7 + w) * e; onChest(who, w ? 0 : 1, much('heart')); palmTo(who, 1, who.R * 0.5, who.torso + who.R * 0.12, who.R * 0.98, [-0.5, 0.85, 0], [-0.3, 0.2, -0.9], { much: much('think'), hold: 'one' }); this.looks[w].push(['other', much('other')], ['child', much('child')]); if (e > 0.5) (o.child ?? 0) > 0.4 || (o.other ?? 0) > 0.4 ? look(who, 'open', 'smile') : this.worried(w, 1); }); this.cheer(t); }

  /** Arms round him, one hand behind his back and one before him, and a cheek on his shell. */
  hugs(w, t, e) {
    if (e <= 0) return; const who = this.both[w], [x, y, z] = NEST, s = w ? -1 : 1, X = this.set.position.x, near = w ? 0 : 1, back = 1 - near, pat = 0.012 * Math.sin(t * 5.5); who.body.rotation.x += 0.1 * e; who.body.rotation.z += s * 0.1 * e; who.head.rotation.z += s * 0.13 * e;
    this.late.push(() => { palmAt(who, near, x + X - s * 0.02, y - 0.15 - (w ? 0 : 0.05) + pat, z + this.off + 0.235, [-s, 0.12, 0.05], [0, 0, -1], { much: e, hold: 'give', along: 0.5 }); palmAt(who, back, x + X - s * 0.05, y - 0.02 + (w ? 0.05 : 0), z + this.off - 0.235, [-s, 0.1, -0.05], [0, 0, 1], { much: e, hold: 'give', along: 0.5 }); });
  }
  /** BUT HIS FRIENDS: they run to him. A BIG HUG. The roll goes round him, from her hand to his and back; she ties, he sticks the plaster on; SMILED: hurrah! And she puts his bow tie on. */
  do_hug(step, t) {
    const T = hugTimes(step, (v) => this.sec(v)), { friends, hug, band, he, smiled } = T, [b, g] = this.both, X = this.set.position.x, [roll, a] = this.world.roll(), wind = during(t, band - 0.22, band + T.long + 0.16, 0.36), side = 0.5 + 0.5 * Math.tanh(Math.sin(a) * 1.25), e = during(t, hug - 0.16, T.lets + 0.1, 0.3), joy = during(t, smiled + 0.15, T.end, 0.3), tie = this.world.tie(), ties = during(t, T.tie - 0.42, T.tie + 1.0, 0.36);
    for (const w of [0, 1]) { const s = w ? -1 : 1, k = (w ? 1 - side : side) * wind; this.hugs(w, t, w ? during(t, hug - 0.34, T.lets + 0.1, 0.5) : e); this.late.push(() => palmAt(this.both[w], w ? 1 : 0, roll.x + X, roll.y, roll.z + this.off, [-s * 0.45, 0.35, w ? 0.7 : -0.7], [-s, -0.15, 0.1], { much: k, hold: 'glass', along: 0.8, cut: 4.3 })); this.both[w].body.rotation.x += 0.12 * wind; this.looks[w].push(['child', during(t, hug + 0.35, T.lets, 0.25) * 0.85], [[roll.x, roll.y, roll.z + this.off], wind], ['child', during(t, smiled + 0.6, T.end, 0.2)]); for (const i of [0, 1]) this.hurrah(w, i, t + w, joy); this.jump(w, t, smiled + 0.75 + 0.12 * w, 0.09); if (t < friends) this.worried(w, 1); else this.laugh(w); if (e > 0.75 && t > hug + 0.5 + 0.15 * w) look(this.both[w], 'shut', 'smile'); }
    // At "and Humpty" they show him; he presses the plaster on.
    this.shows(1, 0, [NEST[0], NEST[1] + 0.1, NEST[2]], during(t, he + 0.12, smiled + 0.15, 0.2)); this.late.push(() => { palmAt(b, 0, HURT[0] + X - 0.16, HURT[1] + 0.02, HURT[2] + this.off + 0.05, [-0.8, 0.5, -0.1], [-0.2, -0.2, -1], { much: during(t, he - 0.2, he + 0.3, 0.16), hold: 'one', along: 0.95 }); palmAt(g, 1, tie.x + X, tie.y - 0.01, tie.z + this.off + 0.03, [0.5, 0.75, -0.3], [0.2, -0.1, -1], { much: ties, hold: 'sweet', along: 0.8, cut: 4.3 }); }); g.body.rotation.x += 0.16 * ties; this.looks[1].push([[tie.x, tie.y, tie.z + this.off], ties]); this.looks[0].push(['other', ties * 0.7]); this.claps(0, t, during(t, T.tie + 0.2, T.calm + 0.4, 0.3), T.tie, 0.4); this.play(t, after(t, T.calm, 0.6), 1);
  }
  /** NOW ALL TOGETHER: they wave you in; clap the wall line; catch him in the cloth; show the horses; salute; hug him; and dance. Everything twice. */
  do_all(step, t) {
    const S = songTimes(step), n = t < S.ring.b ? 0 : 1, V = S.verses[n], R = ringAt(step, t), half = S.beat / 2, bob = Math.abs(Math.sin(((t - S.first) / S.beat) * Math.PI)), X = this.set.position.x, last = n && t > V.to + 0.2, state = clothAt(step, t), sings = during(t, S.first, S.chord + 0.3, 0.5); this.rings = R.on > 0.4; this.back.show(R.on > 0.02);
    const come = during(t, 0.2, 2.5, 0.35), claps = Math.max(during(t, n ? S.ring.b + 1.9 : 2.7, V.sat - 0.05, 0.3), 0), yes = during(t, V.sat - 0.05, V.wall - 0.1, 0.2), show = during(t, V.wall - 0.2, V.wallTo + 0.1, 0.2), holds = during(t, V.sees + 0.75, V.second[1] + 0.2, 0.25), horses = during(t, V.gallop + 0.3, V.march, 0.22), men = during(t, V.men - 0.35, V.put - 0.1, 0.22), no = during(t, V.put - 0.02, V.together - 0.45, 0.2), hug = during(t, V.together - 0.2, V.again + 0.08, 0.25), hands = during(t, V.again + 0.02, V.to + 0.35, 0.2), egg = this.world.egg(this.i, t), joy = n ? during(t, V.to + 0.1, S.leaves + 0.5, 0.35) : 0;
    for (const w of [0, 1]) {
      const who = this.both[w], s = w ? -1 : 1; if (!R.within) { who.hips.position.y -= 0.022 * (1 - bob) * sings; who.body.rotation.z += 0.035 * Math.sin(((t - S.first) / S.beat) * Math.PI + w) * sings; } this.laugh(w); this.looks[w].push(['child', Math.max(come, during(t, 3.0 + 0.4 * w, 5.2, 0.4))]);
      wave(who, w ? 0 : 1, t + w, come); this.claps(w, t, claps, S.first, half); for (const i of [0, 1]) this.hurrah(w, i, t + w, Math.max(yes, hands, joy * (w ? 1 : 0))); this.shows(w, w ? 1 : 0, [-0.1, WALL.top - 0.25, WALL.z + 0.25], show); if (!w) this.claps(0, t, joy, S.first, half);
      const grabs = during(t, V.had + 0.35, V.second[1] + 0.2, 0.2);
      // Each holds one side of the cloth with both hands, looks up at him, and gives in the knees when he lands.
      if (holds > 0) { this.late.push(() => { for (const i of [0, 1]) { const [x, y, z] = onCloth(state, w ? 0.015 : 0.985, (w ? i : 1 - i) ? 0.66 : 0.97); palmAt(who, i, x + X, y - 0.012, z + this.off, [-s * 0.9, -0.05, -0.35], [0, 1, 0], { much: w ? grabs : holds, hold: 'grab', along: 0.6 }); } }); squash(who, 6 * Math.max(0, state.press) * holds); } this.looks[w].push([[egg[0], egg[1] + 0.05, egg[2] + this.off + 0.1], during(t, V.sees + 0.1, V.lands + 0.3, 0.25)]); if (t > V.had - 0.1 && t < V.fall + 0.08) this.gasp(w, 1); this.shake(w, t, during(t, V.fall + 0.2, V.lands + 0.4, 0.2));
      this.shows(w, w ? 0 : 1, [3.6, 1.45, -4.0], horses); this.looks[w].push([[3.6, 1.5, -4.0 + this.off], horses]); this.salutes(w, men); this.looks[w].push(['child', during(t, V.men - 0.2, V.put, 0.2)]);
      for (const i of [0, 1]) { const q = i ? 1 : -1; palmTo(who, i, q * (who.wide + 0.2), who.torso * 0.62, 0.2, [q * 0.7, 0.35, 0.5], [0, 0.95, 0.3], { much: no, hold: 'open' }); } who.head.rotation.y += 0.2 * Math.sin((t - V.put) * 9 + w) * no; this.hugs(w, t, hug); if (hug > 0.75) look(who, 'shut', 'smile'); this.looks[w].push(['child', Math.max(hands, during(t, V.again, V.to + 0.4, 0.2), joy)]);
      const felt = this.world.touch(w ? 'girl' : 'boy', t); if (felt >= 0) { this.jump(w, t, t - felt + 0.62, 0.13); this.looks[w].push(['child', during(felt, 0, 1.4, 0.2)]); }
      this.jump(w, t, V.again + 0.75 + 0.1 * w, 0.09); if (last) for (let j = 0; j < 4; j += 1) this.jump(w, t, V.to + 0.9 + j * S.beat + 0.08 * w, 0.09);
      // Hand in hand: round and round, a hop on every beat.
      if (R.on > 0) { const a = R.angles[w + 1], g = who.group.position; g.y += 0.05 * bob * R.on; this.late.push(() => { for (const i of [0, 1]) { const [x, y, z] = joined(a, i), q = i ? 1 : -1; palmAt(who, i, x + X, y, z + this.off, [Math.cos(a) * -q * 0.8, -0.5, Math.sin(a) * q * 0.8], [0, -1, 0], { much: R.on, hold: 'grab', along: 0.6, cut: 4 }); } }); who.body.rotation.x += 0.05 * R.on; this.looks[w].push(['other', R.on * (Math.sin(t * 1.7 + w * 2) > 0 ? 1 : 0)], [[egg[0], egg[1] + 0.1, egg[2] + this.off], R.on * (Math.sin(t * 1.7 + w * 2) > 0 ? 0 : 1)]); }
      if (w) this.looks[w].push(['child', this.passing(t)]);
      this.looks[w].push([[-1.35, 0.9, -1.8 + this.off], during(t, S.leaves + 0.6, S.leaves + 3.0, 0.3)], ['child', after(t, S.leaves + 3.3 + 0.2 * w, 0.3)]); wave(who, w ? 0 : 1, t, after(t, S.leaves + 3.7 + 0.2 * w, 0.4) * 0.95);
    }
  }
  /** BYE BYE: everybody waves. Then she puts a hand on his back, he swings his legs and points at the lamps. */
  do_bye(step, t) {
    const B0 = this.sec(step.at.bye), c = this.clock, [b, g] = this.both, soft = during(t, B0 + 3.8, B0 + 6.6, 0.5), again = during(t, B0 + 7, step.length + 9, 0.4), lamps = during(t, B0 + 4.0, B0 + 6.6, 0.4), first = 1 - after(t, B0 + 3.5, 0.4);
    for (const w of [0, 1]) { this.laugh(w); this.both[w].body.rotation.z += 0.035 * Math.sin(c * 1.7 + w * 2); this.looks[w].push(['child', Math.max(first, again)]); wave(this.both[w], w ? 0 : 1, t + 0.7 * w, Math.max(first, again)); } this.hurrah(0, 0, t, during(t, B0 - 0.1, B0 + 2.2, 0.3)); this.hurrah(1, 1, t, during(t, B0, B0 + 2.3, 0.3)); g.hips.position.y -= 0.016 * Math.abs(Math.sin(c * 1.7));
    this.shows(0, 1, [2.6, 1.75, -2.3], lamps, 'one'); this.looks[0].push([[2.2, 2.2, -9 + this.off], lamps * 0.8]); onChest(g, 0, soft); this.strokes(1, 1, t, soft); this.looks[1].push(['other', during(t, B0 + 5.4, B0 + 6.7, 0.3)]);
  }
}
