/**
 * What Humpty DOES, second by second: he climbs his wall, bows, dusts it, sits,
 * swings his legs; a butterfly comes; he leans back too far, falls into the
 * straw, kicks, comes up again and is cracked.
 *
 * `raw` puts him where he is at second t of a step. Where his middle is, how he
 * is turned, how far he sits or lies, all stand in one row of numbers (`spot`);
 * his arms, his looks and his face come over that. `act` mixes a new step out of
 * the last one going on, joint by joint, so nothing ever jumps.
 *
 * His loose things are numbers too (`own`): the bow tie, the pieces of shell, the
 * butterfly, the handkerchief, the dent in the straw.
 */
import { armBetween, armTo, fingers, palmTo } from './jadu-folk.js';
import { as, finished } from './finish-kit.js';
import { EGG, onEgg } from './kila-shell.js';
import { Humpty, LEG, MIDDLE, TIED } from './kila-humpty.js';
import { G } from './kila-fort.js';
import { Bandage } from './kila-bandage.js';
import { HEAP, heapHigh, STEPS, WALL } from './kila-court.js';
import { bounce, inRing, joined, ringAt, songTimes } from './kila-song.js';
import { blend, clamp01, mix, smooth, some, TAU } from './sawan-stuff.js';

export const after = (t, from, over = 0.3) => smooth((t - from) / over);
export const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
const FLOW = 1.05, FOOT = LEG + MIDDLE, ZW = WALL.z + 0.03;
/** Where his middle is when he sits on the wall, and when he sits in the straw. */
export const SEAT = [0.05, WALL.top + EGG.a - 0.016, WALL.z + WALL.deep / 2 - 0.035], NEST = [HEAP.x - 0.02, G + 0.89, HEAP.z + 0.1];
/** The bow tie lies there afterwards, and the two pieces of shell. */
const TIE_LIES = [HEAP.x - 0.34, G + heapHigh(HEAP.x - 0.34, HEAP.z + 0.3) + 0.05, HEAP.z + 0.3], BITS = [[0.31, 0.24, 0.3], [0.4, 0.27, 2.1]].map(([x, z, r]) => [HEAP.x + x, G + heapHigh(HEAP.x + x, HEAP.z + z) + 0.03, HEAP.z + z, r]);
/** In the evening he sits on a cushion on the lowest step, his legs over its edge. */
export const CUSHION = [STEPS[0].x - 0.055, STEPS[0].y, WALL.z + 0.03], REST = [CUSHION[0], CUSHION[1] + 0.115 + EGG.a - 0.03, WALL.z + 0.13];
const V = new THREE.Vector3(), W = new THREE.Vector3();
/** The seconds of the kind step in the language that is heard: friends, hug, when the arms let go, the bandage and how long it is wound, he, smiled, when his tie comes back, when all is done. `sec` picks the language. */
export function hugTimes(step, sec) { const at = Object.fromEntries(Object.entries(step.at).map(([k, v]) => [k, sec(v)])), long = Math.min(1.45, at.he - at.bandage - 0.06), tie = at.smiled + 1.75; return { ...at, band: at.bandage - 0.05, lets: at.bandage - 0.22, long, tie, end: at.smiled + 1.7, calm: tie + 1.0 }; }
/** The sore place on his head, in the set, while he sits in the straw. */
export const HURT = [NEST[0] + 0.135, NEST[1] + 0.215, NEST[2] + 0.175];
/**
 * Where a piece of shell is in the step that tries to mend him: [x, y, z, turn, spin]. The hands of the men go where it is.
 * Piece 0 is taken up, turned the wrong way round, pressed on, and falls. Piece 1 goes up over him, sits on top like a hat, and slides down.
 */
export function bitAt(step, t, n) {
  const a = BITS[n], { one, press, drop, two, set, slide } = step.at, arc = (p, q, k, up) => [0, 1, 2].map((i) => mix(p[i], q[i], smooth(k)) + (i === 1 ? up * Math.sin(Math.PI * smooth(k)) : 0));
  if (n === 0) { if (t < one) return [...a, 0]; const on = [HURT[0] + 0.02, HURT[1] + 0.012, HURT[2] + 0.02]; if (t < drop) { const k = clamp01((t - one) / (press - one)), p = arc(a, on, k, 0.1), w = during(t, press, drop, 0.15); return [p[0] + 0.004 * Math.sin(t * 19) * w, p[1] + 0.004 * Math.cos(t * 23) * w, p[2], mix(a[3], 0.7, smooth(k)), Math.PI * smooth(k * 1.2)]; } const k = clamp01((t - drop) / 0.5), p = [mix(on[0], a[0], k), mix(on[1], a[1], k * k), mix(on[2], a[2], k)]; if (k < 1) p[1] += 0.03 * Math.sin(Math.PI * k); return [...p, a[3], Math.PI + (TAU + Math.PI) * k]; }
  if (t < two) return [...a, 0]; const hand = [NEST[0] + 0.37, NEST[1] + 0.1, NEST[2] + 0.16], top = [NEST[0] + 0.02, NEST[1] + EGG.a + 0.014, NEST[2] + 0.02]; if (t < slide) { const k = clamp01((t - two) / 0.6), q = clamp01((t - two - 0.6) / (set - two - 0.6)), p = q > 0 ? arc(hand, top, q, 0.1) : arc(a, hand, k, 0); return [...p, mix(a[3], TAU, smooth(q)), 0.62 * smooth(q)]; }
  // Down over his forehead and his nose, and off his belly into the straw.
  const s = clamp01((t - slide) / 0.95), y = mix(EGG.a, -0.05, s * s), z = s < 0.02 ? 0.02 : Math.sqrt(Math.max(0.0004, 1 - (y / EGG.a) ** 2)) * EGG.b + 0.02, f = clamp01((t - slide - 0.95) / 0.3), p = [NEST[0] + 0.02 + 0.05 * s, NEST[1] + y, NEST[2] + z]; return [mix(p[0], a[0], f), mix(p[1], a[1], f * f), mix(p[2], a[2], f), mix(TAU, a[3], f), 0.62 + 1.1 * s + (TAU - 1.72) * f];
}
/** How round the mouth is on the vowels of each line. */
const VOWELS = { wall: [0.1, 0.1, 0, 0.6, 0.3, 0.75], fall: [0.1, 0.1, 0, 0.3, 0, 0.7], horses: [0.7, 0.2, 0, 0.8], men: [0, 0.7, 0.2, 0, 0], together: [0.5, 0.6, 0.1, 0.1, 0.1] };
VOWELS.all = ['wall', 'fall', 'horses', 'men', 'together'].flatMap((k) => VOWELS[k]);

/** A way with hops: stops [second, x, y, z, yaw, how high the hop there is]; between two stops with the same place he stands. */
function way(t, stops) {
  let i = 0; while (i < stops.length - 1 && t >= stops[i + 1][0]) i += 1; const a = stops[i], b = stops[i + 1]; if (!b) return { x: a[1], y: a[2], z: a[3], yaw: a[4], air: 0, k: 0 }; const k = clamp01((t - a[0]) / (b[0] - a[0])), hop = b[5] ?? 0;
  return { x: mix(a[1], b[1], hop ? k : smooth(k)), y: mix(a[2], b[2], hop ? k : smooth(k)) + 4 * hop * k * (1 - k), z: mix(a[3], b[3], hop ? k : smooth(k)), yaw: mix(a[4], b[4], smooth(k)), air: hop ? Math.sin(Math.PI * k) : 0, k: hop ? k : 0 };
}
/** The knees give before a hop and after it. */
const give = (t, stops) => stops.reduce((m, s, i) => (s[5] && i ? Math.max(m, during(t, stops[i - 1][0] - 0.16, stops[i - 1][0] + 0.05, 0.09), during(t, s[0] - 0.03, s[0] + 0.24, 0.1)) : m), 0);

/** A butterfly, orange with dark edges: two wings, each two cards big, and a thin body. */
class Butterfly {
  constructor(set) {
    const wing = (x, y) => { const f = (cx, cy, a, b, turn) => { const c = Math.cos(turn), s = Math.sin(turn), dx = x - cx, dy = y - cy, u = (dx * c + dy * s) / a, v = (-dx * s + dy * c) / b; return Math.hypot(u, v); }, up = f(0.02, 0.36, 0.78, 0.46, 0.62), low = f(-0.18, -0.42, 0.56, 0.42, -0.5), r = Math.min(up, low), edge = smooth((r - 0.68) / 0.12), vein = Math.min(...[0.15, 0.5, 0.85, 1.2, -0.25, -0.65, -1.05].map((q) => Math.abs(Math.atan2(y + 0.02, x + 0.98) - q))), line = smooth((0.03 - vein) / 0.02) * 0.75, dots = smooth((0.05 - Math.abs(r - 0.86)) / 0.03) * smooth((Math.sin(Math.atan2(y, x + 0.4) * 17) - 0.35) / 0.3), dark = Math.max(edge, line) * (1 - dots); return [mix(mix(1.0, 0.98, r), 0.13, dark), mix(mix(0.62, 0.36, r), 0.05, dark), mix(mix(0.12, 0.05, r), 0.03, dark), smooth((1 - r) / 0.03)].map((v, i) => (i < 3 && dots > 0.5 && edge > 0.5 ? mix(v, 1, 0.85) : v)); };
    const N = 128, data = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i += 1) wing(((i % N) + 0.5) / N * 2 - 1, (Math.floor(i / N) + 0.5) / N * 2 - 1).forEach((v, k) => { data[i * 4 + k] = 255 * clamp01(v); }); this.map = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); Object.assign(this.map, { colorSpace: THREE.SRGBColorSpace, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true });
    const m = new THREE.MeshLambertMaterial({ map: this.map, side: THREE.DoubleSide, alphaTest: 0.5, alphaToCoverage: true }), g = new THREE.PlaneGeometry(0.062, 0.074); g.translate(0.031, 0, 0); m.userData.leafFinished = true; this.root = new THREE.Group(); this.wings = [1, -1].map((s) => { const w = new THREE.Mesh(g, m), hold = new THREE.Group(); hold.scale.x = s; hold.add(w); w.userData = { castShadow: false, receiveShadow: false }; this.root.add(hold); return w; });
    this.root.add(finished([{ geometry: new THREE.CapsuleGeometry(0.0034, 0.034, 3, 8), color: '#2a1710', kind: 'plain' }, ...[-1, 1].map((s) => ({ geometry: new THREE.CylinderGeometry(0.0006, 0.0006, 0.022, 4), matrix: new THREE.Matrix4().makeRotationZ(-s * 0.42).setPosition(s * 0.0045, 0.03, 0.001), color: '#2a1710', kind: 'plain' }))], { casts: false })); set.add(this.root);
  }
  show([x, y, z], open, yaw, tilt) { this.root.position.set(x, y, z); this.root.rotation.set(tilt, yaw, 0, 'YXZ'); this.wings[0].rotation.y = -open; this.wings[1].rotation.y = -open; }
}

export class Egg extends Humpty {
  constructor(set) {
    super(set); this.even = true; this.joints = [this.turn, this.hips, this.body, ...this.arms.flatMap((a) => [a.shoulder, a.elbow, a.hand, ...a.digits.flatMap((d) => [d.root, d.mid])])]; this.held = this.joints.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() })); this.steps = [0, 1].map(() => ({ x: 0, y: 0, z: 0, tip: 0 })); this.fly = new Butterfly(set);
    this.loose = new THREE.Mesh(this.tie.geometry, this.tie.material); Object.assign(this.loose.userData, this.tie.userData); set.add(this.loose); this.loose.visible = false;
    this.bandage = new Bandage(this.egg); this.tieAt = new THREE.Vector3(); this.rollAt = new THREE.Vector3();
    // His handkerchief: a soft square with a red edge.
    const cloth = new THREE.PlaneGeometry(0.21, 0.21, 12, 12), p = cloth.getAttribute('position'), c = new Float32Array(p.count * 3), k = new THREE.Color(); for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), a = Math.atan2(y, x), rim = Math.max(Math.abs(x), Math.abs(y)); p.setXYZ(i, x * (1 - 1.5 * r), y * (1 - 1.5 * r) - 0.05, 0.018 * Math.cos(a * 5 + 0.6) * smooth(r / 0.08) + 0.007 * Math.sin(x * 70 + y * 30) - 0.35 * r * r * 4); k.set(rim > 0.082 && rim < 0.095 ? '#c8412f' : '#fff6e6'); c.set([k.r, k.g, k.b], i * 3); } cloth.computeVertexNormals(); cloth.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.hanky = new THREE.Mesh(cloth, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); this.hanky.userData = { castShadow: false, receiveShadow: true }; set.add(this.hanky);
    // Straws that stay on his head when he comes up.
    const straws = [], A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion(); for (let i = 0; i < 24; i += 1) { const f = -1.15 + 1.75 * some(i, 31), y = 0.2 + 0.085 * some(i, 32), d = some(i, 33) * TAU; onEgg(f, y, 0.006 + 0.006 * some(i, 34), A); onEgg(f + 0.05 * Math.cos(d) / Math.max(0.3, (0.3 - y) * 5), y + 0.02 * Math.sin(d), 0.008, B).sub(A).normalize(); const long = 0.07 + 0.1 * some(i, 35); straws.push({ geometry: new THREE.BoxGeometry(0.003, long, 0.002), matrix: new THREE.Matrix4().compose(A.clone(), Q.setFromUnitVectors(W.set(0, 1, 0), B).clone(), new THREE.Vector3(1, 1, 1)), color: ['#e6c673', '#d9b45a', '#efd68e', '#c79a45'][i % 4], kind: 'plain' }); } this.straws = finished(as('plain', ...straws), { casts: false }); this.egg.add(this.straws);
  }

  act(plan, i, t, world) {
    this.crowded(!['hello', 'wall', 'fall'].includes(plan.steps[i].act));
    this.world = world; const last = t < FLOW ? world.origin(i) : null, k = smooth(t / FLOW); let mood0, own0; if (last) { this.raw(plan, last.i, last.t + t); mood0 = this.mood; own0 = this.own; this.joints.forEach((o, j) => { this.held[j].p.copy(o.position); this.held[j].q.copy(o.quaternion); }); this.feet.forEach((f, j) => Object.assign(this.steps[j], f)); }
    this.raw(plan, i, t); if (!last) return; this.arms.forEach((a) => armBetween(a, ...[a.shoulder, a.elbow, a.hand].map((o) => this.held[this.joints.indexOf(o)].q), k)); this.joints.forEach((o, j) => { o.position.lerpVectors(this.held[j].p, o.position, k); if (!this.arms.some((a) => o === a.shoulder || o === a.elbow || o === a.hand)) o.quaternion.copy(this.held[j].q.slerp(o.quaternion, k)); }); this.feet.forEach((f, j) => { for (const n of ['x', 'y', 'z', 'tip']) f[n] = mix(this.steps[j][n], f[n], k); }); this.mood = blend(mood0, this.mood, k); this.own = blend(own0, this.own, k);
  }

  /** After the joints have their places: the face, the loose things. */
  finish() {
    const { own, set } = this, off = set.position; this.face.show(this.mood); this.u.glow.value = own.glow; this.u.sweep.value = own.sweep > 0 && own.sweep < 1 ? mix(-0.36, 0.42, own.sweep) : -1; this.broken(own.crack, own.crack > 0.12 && own.bits > 0.01 || own.crack > 0.9); this.bandage.show(...own.band, this.clock); this.egg.updateWorldMatrix(true, false); this.egg.localToWorld(this.rollAt.copy(this.bandage.at)).sub(off);
    this.bits.forEach((m, i) => { m.visible = own.bits > 0.01; const [x, y, z, turn] = own.bit[i]; m.position.set(x, y, z); m.rotation.set(own.spin[i] + 0.35, turn, 0.3 * (i ? -1 : 1)); m.scale.setScalar(1.75); });
    this.tie.visible = own.tie[0] < 0.02; this.loose.visible = !this.tie.visible; this.loose.position.set(own.tie[1], own.tie[2], own.tie[3]); this.loose.rotation.set(own.tie[4], own.tie[5], own.tie[6]); this.loose.scale.setScalar(1.15);
    // On its way back to his neck.
    if (this.loose.visible && own.tie[0] < 0.999) { this.body.updateWorldMatrix(true, false); this.body.localToWorld(V.set(...TIED)).sub(off); const k = 1 - own.tie[0]; this.loose.position.lerp(V, k); this.loose.position.y += 0.12 * Math.sin(Math.PI * k); this.loose.position.z += 0.1 * Math.sin(Math.PI * k); this.loose.rotation.set(own.tie[4] * (1 - k), own.tie[5] * (1 - k) + this.turn.rotation.y * k, own.tie[6] * (1 - k)); this.loose.scale.setScalar(mix(1.15, 1, k)); } this.tieAt.copy(this.loose.position);
    const off1 = 1 - own.straw; this.straws.visible = own.straw > 0.02; this.straws.scale.set(1 + 1.6 * off1, 1 + 0.5 * off1, 1 + 0.8 * off1); this.straws.position.set(-0.85 * off1, 0.2 * off1 - 0.75 * off1 * off1, 0.25 * off1); this.straws.rotation.z = 0.5 * off1;
    this.hanky.visible = own.cloth[0] > 0.02; if (this.hanky.visible) { const h = this.arms[1].hand; h.updateWorldMatrix(true, false); h.localToWorld(V.set(0, -this.palm * 0.62, this.palm * 0.12)); this.hanky.position.set(V.x - off.x, V.y - 0.004, V.z - off.z); this.hanky.rotation.set(-0.72 + 0.4 * (1 - own.cloth[1]), 0, own.cloth[2] * 0.6); this.hanky.position.z += 0.03; this.hanky.scale.setScalar(own.cloth[0]); }
    const b = own.fly, nose = this.nose(W); this.fly.show([mix(b[0], nose.x - off.x, b[3]), mix(b[1], nose.y, b[3]), mix(b[2], nose.z - off.z, b[3])], b[4], b[5], b[6]);
  }
  nose(out) { this.egg.updateWorldMatrix(true, false); return this.egg.localToWorld(out.set(0, 0.031, 0.28)); }

  sec(v) { return typeof v === 'number' ? v : v?.[this.world.lang] ?? v?.en ?? 0; }

  raw(plan, i, t) {
    const step = this.step = plan.steps[i], c = this.clock = this.world.clock(i, t); this.t = t; this.i = i; this.rest(); this.looks = []; this.lang = this.world.lang; this.late = []; this.mute = 0;
    const hurt = i > 2 && i < 7, well = i > 6; this.own = { crack: hurt ? 1 : well ? 0.12 : 0, bits: hurt ? 1 : 0, bit: BITS, spin: [0, 0], band: well ? [1, 1, 1] : [0, 0, 0], sweep: 0, glow: 0, tie: hurt ? [1, ...TIE_LIES, -0.9, 0.3, 0.25] : [0, ...TIED, 0, 0, 0], straw: 0, cloth: [0, 0, 0], fly: this.flutter(c), dent: i > 2 ? 1 : 0 };
    (this[`do_${step.act}`] ?? this.do_wait).call(this, step, t);
    // A breath, and blinks of his own.
    this.hips.position.y += 0.0025 * Math.sin(c * 1.9); const n = Math.floor(c / 3.3), at = (c - n * 3.3) - 0.6 - 1.7 * some(n, 5), shut = Math.max(0, 1 - Math.abs(at) / 0.09) * (1 - this.awake(t)); this.shut = smooth(shut * 1.4); this.mood.lids = this.mood.lids.map((v) => Math.max(v, this.shut));
    this.gaze(); for (const f of this.late) f(); this.sing(step, t);
  }
  awake(t) { let k = 0; for (const l of this.step.lines ?? []) k = Math.max(k, during(t, l.from - 0.2, l.to + 0.4, 0.2)); return k; }

  /** His middle there, turned `yaw`, leaning over `roll` and back `pitch`; `sit` 0 to 1 on an edge, `lie` 0 to 1 with his legs out in front. */
  spot({ x, y, z, yaw = 0, roll = 0, pitch = 0, sit = 0, lie = 0, air = 0, k = 0 }) {
    this.turn.position.set(x, y, z); this.turn.rotation.set(pitch, yaw, roll, 'YXZ'); this.at = [x, y, z]; const up = LEG * 0.985, c = this.clock;
    this.feet.forEach((f, i) => { const s = i ? 1 : -1, sw = Math.sin(c * (TAU / 1.84) + i * Math.PI); f.y += 0.075 * air * (i ? 1 : 0.8); f.z += (0.05 * (1 - k) - 0.01) * air * -1; f.tip += 0.5 * air * (1 - k);
      const e = { x: s * 0.012, y: up - this.half - this.ankle + 0.014 + 0.024 * Math.max(0, sw), z: this.half + 0.012 + 0.06 * sw, tip: 0.24 - 0.3 * sw }, l = { x: s * 0.035, y: up - 0.055 + 0.012 * Math.sin(c * 1.3 + i * 2), z: this.half * 1.86, tip: -0.75 + 0.08 * Math.sin(c * 1.7 + i) }; for (const n of ['x', 'y', 'z', 'tip']) { f[n] = mix(f[n], e[n], sit); f[n] = mix(f[n], l[n], lie); } });
    if (air > 0) for (const i of [0, 1]) this.wing(i, 0.25 + 0.75 * Math.sin(Math.PI * clamp01(k * 1.1)), air);
  }
  knees(e) { this.hips.position.y -= 0.032 * e; this.body.rotation.x += 0.07 * e; }

  /* ---- arms ---- */
  /** Out like a small bird's; `up`: how high. */
  wing(i, up, much) { const s = this.arms[i].s, a = mix(-0.7, 0.9, up); armTo(this, i, s * (0.217 + 0.235 * Math.cos(a)), MIDDLE - 0.088 + 0.24 * Math.sin(a), 0.06, much); fingers(this, i, 'open', much); }
  /** Both palms on what he sits on. */
  props(much, pat = 0) { for (const i of [0, 1]) { const s = this.arms[i].s; palmTo(this, i, s * 0.262, -0.022 + 0.055 * pat, 0.07, [s * 0.35, -0.1, 1], [0, -1, 0.05], { much, hold: 'flat' }); } }
  /** Like a mill: round and round, one half a turn behind the other. The arms go out first, and then begin to turn: `grow`. */
  mill(t, much, grow, fast = 11.5) { for (const i of [0, 1]) { const s = this.arms[i].s, a = t * fast + i * Math.PI, m = (w, c) => mix(w, c, grow); armTo(this, i, s * m(0.445, 0.217 + 0.13 + 0.1 * Math.cos(a)), MIDDLE - 0.088 + m(0.04, 0.21 * Math.sin(a)), m(0.06, 0.07 + 0.09 * Math.cos(a + 0.6)), much); fingers(this, i, 'open', much); } }
  hail(i, t, much) { if (much <= 0) return; const s = this.arms[i].s, b = Math.sin(t * 8.4), late = Math.sin(t * 8.4 - 0.8); palmTo(this, i, s * (0.345 + 0.03 * b), MIDDLE + 0.115, 0.12, [s * (0.12 + 0.4 * late), 1, 0.08], [-s * 0.08, 0, 1], { much, hold: 'open' }); this.body.rotation.z -= s * 0.05 * smooth(much); }
  /** Hands up: hurrah, on the beats. */
  cheerful(t, much) { for (const i of [0, 1]) { const s = this.arms[i].s; palmTo(this, i, s * 0.33, MIDDLE + 0.13 + 0.035 * Math.sin(t * 9.5 + i), 0.08, [s * 0.4, 1, 0.1], [0, 0, 1], { much, hold: 'open' }); } }
  /** A hand laid on his front, the other out behind: a bow. */
  bows(e) { palmTo(this, 0, -0.03, MIDDLE - 0.16, 0.262, [1, -0.1, 0.05], [0, 0.05, -1], { much: e, hold: 'flat' }); palmTo(this, 1, 0.41, MIDDLE - 0.12, -0.02, [1, -0.1, 0.12], [0, 0.6, 0.8], { much: e, hold: 'open' }); this.body.rotation.x += 0.44 * smooth(e); this.hips.position.z -= 0.03 * smooth(e); this.feet[1].z += 0.055 * smooth(e); this.feet[1].x += 0.02 * smooth(e); this.feet[1].tip -= 0.3 * smooth(e); }
  /** A hand goes up to the sore place, carefully. */
  touches(e, t) { palmTo(this, 1, 0.205 + 0.006 * Math.sin(t * 5), MIDDLE + 0.13, 0.205, [-0.62, 0.72, -0.2], [-0.62, -0.1, -0.7], { much: e, hold: 'give' }); }
  /** The hands in his lap. */
  lap(e) { for (const i of [0, 1]) { const s = this.arms[i].s; palmTo(this, i, s * 0.1, 0.02, 0.27, [-s * 0.8, -0.25, 0.4], [0, -0.8, -0.5], { much: e, hold: 'give' }); } }

  /* ---- his looks ---- */
  /** `looks`: [what, how much]: a place [x, y, z] of the set, or 'child', 'girl', 'boy'. The eyes go; the egg turns a little after them. */
  gaze() {
    const X = this.set.position.x, Z = this.set.position.z, kids = this.world.heads, [ex, ey, ez] = [this.at[0], this.at[1] + 0.09, this.at[2] + 0.22]; let u = 0, v = 0; const yaw = this.turn.rotation.y + this.body.rotation.y, of = (x, y, z) => { const dx = x - ex, dy = y - ey, dz = Math.max(0.05, z - ez), a = Math.atan2(dx, dz) - yaw; return [Math.max(-0.68, Math.min(0.68, a * 1.6)), Math.max(-0.7, Math.min(0.75, Math.atan2(dy, Math.hypot(dx, dz)) * 1.7))]; };
    [u, v] = of(-X, 1.26, 0.22 - Z); for (const [what, e] of this.looks) { if (e <= 0) continue; const [a, b] = what === 'child' ? of(-X, 1.26, 0.22 - Z) : what === 'girl' ? of(...kids[1]) : what === 'boy' ? of(...kids[0]) : Array.isArray(what) ? of(...what) : [what.u, what.v]; u = mix(u, a, clamp01(e)); v = mix(v, b, clamp01(e)); } this.mood.look = [u, v]; this.body.rotation.y += 0.3 * u;
  }
  mimic(e, more) { this.mood = blend(this.mood, { ...this.mood, ...more, mouth: { ...this.mood.mouth, ...more.mouth } }, smooth(clamp01(e))); }
  happy(e, open = 0.55) { this.mimic(e, { joy: 0.8, wide: 0, knit: 0, brow: [0.35, 0.35], lids: [0, 0], mouth: { open, wide: 0.45, up: 0.9, round: 0 } }); }
  oh(e) { this.mimic(e, { joy: 0, wide: 1, knit: 0, brow: [1, 1], lids: [0, 0], mouth: { open: 0.62, wide: 0, up: 0.1, round: 1 } }); }
  sorry(e) { this.mimic(e, { joy: 0, wide: 0.1, knit: -1, brow: [0.45, 0.45], lids: [0.02, 0.02], mouth: { open: 0.02, wide: -0.2, up: -0.42, round: 0.25 } }); }
  sing(step, t) { const V0 = VOWELS[step.act]; if (!V0) return; let k = 0, r = 0; (step.notes ?? []).forEach(([from, to, much], n) => { if (t < from - 0.08 || t > to + 0.06) return; const v = much * after(t, from - 0.06, 0.1) * (1 - after(t, to - 0.1, 0.13)); if (v > k) { k = v; r = V0[n % V0.length]; } }); k *= 1 - (this.mute ?? 0); if (k <= 0.03) return; const m = this.mood.mouth, open = mix(0.26, 0.62, k); this.mood.mouth = { open: mix(m.open, open, Math.min(1, k * 2)), wide: mix(m.wide, mix(0.35, -0.1, r), k), up: mix(m.up, 0.55, k), round: mix(m.round, r, k) }; }

  /* ---- the acts ---- */

  /** The butterfly by itself: it goes round the flowers. */
  flutter(c) { const a = c * 0.55, b = c * 1.3; return [1.95 + 0.42 * Math.sin(a), G + 0.72 + 0.14 * Math.sin(b), -2.35 + 0.26 * Math.cos(a * 1.4), 0, 0.75 + 0.7 * Math.sin(c * 15), 0.6 * Math.cos(a), -0.5]; }
  do_wait(step, t) { this.nest(t, 1); }

  do_hello(step, t) {
    const N = this.sec(step.at.name), [a, b, c] = STEPS, stops = [[0.12, -1.3, G + FOOT, -2.66, 0.6], [0.72, a.x, a.y + FOOT, ZW, 0.7, 0.24], [0.96, a.x, a.y + FOOT, ZW, 0.7], [1.38, b.x, b.y + FOOT, ZW, 0.6, 0.15], [1.6, b.x, b.y + FOOT, ZW, 0.6], [2.0, c.x, c.y + FOOT, ZW, 0.2, 0.15], [2.3, c.x, c.y + FOOT, ZW, 0.05]], p = way(t, stops); this.spot(p); this.knees(give(t, stops)); this.looks.push([[-0.4, 1.2, -1.5], 1 - after(t, 1.75, 0.3)]);
    // He waves; his name is said and he bows; then he takes out his handkerchief and dusts the wall.
    const waves = during(t, 2.15, N - 0.12, 0.3), bow = during(t, N - 0.1, N + 1.25, 0.36), D = N + 1.45, dust = during(t, D, D + 2.15, 0.35), wipe = Math.sin((t - D) * 9.2), puff = during(t, D + 2.2, D + 2.9, 0.22); this.hail(1, t, waves); this.happy(Math.max(waves, during(t, N + 1.1, D + 0.3, 0.3)), 0.5); this.bows(bow); this.looks.push(['child', bow], [[c.x + 0.42, WALL.top, WALL.z], dust]); this.mimic(bow, { lids: [0.04, 0.04], joy: 0.7, brow: [0.5, 0.5], mouth: { open: 0.1, wide: 0.4, up: 0.9, round: 0 } });
    palmTo(this, 1, 0.33 + 0.055 * wipe, WALL.top - c.y - LEG + 0.03, 0.2 + 0.02 * Math.cos((t - D) * 4.6), [0.75, -0.25, 0.7], [0, -0.92, -0.4], { much: dust, hold: 'flat' }); this.body.rotation.z -= 0.13 * dust; this.body.rotation.x += 0.08 * dust; this.proud(Math.max(dust, after(t, D + 2.3, 0.4)), [0]); this.proud(after(t, D + 2.6, 0.45), [1]); this.own.cloth = [during(t, D - 0.12, D + 2.35, 0.25), dust, 0.4 + 0.25 * wipe]; this.mimic(dust, { mouth: { open: 0, wide: -0.05, up: 0.2, round: 0.3 }, knit: 0.35 }); this.mimic(puff, { mouth: { open: 0.16, wide: -0.5, up: 0, round: 1 } }); this.happy(after(t, D + 2.85, 0.3), 0.12); this.body.rotation.x += 0.12 * puff; this.dusty = [c.x + 0.42, WALL.top + 0.02, WALL.z + 0.05, t - D - 0.3, 0.5];
  }

  /** HUMPTY DUMPTY: two skips along the wall; SAT: down he sits; WALL: he pats it with both hands. */
  do_wall(step, t) {
    const [l] = step.lines, W = l.words.map((q) => q[0]), c = STEPS[2], top = WALL.top + FOOT, stops = [[0.3, c.x, c.y + FOOT, ZW, 0.15], [W[0] + 0.08, -0.42, top, ZW, 0.5, 0.13], [W[0] + 0.5, -0.42, top, ZW, 0.5], [W[1] + 0.02, -0.02, top, ZW, 0.4, 0.1], [W[2] - 0.42, -0.02, top, ZW, 0.1], [W[2], ...SEAT, 0, 0.16]], p = way(t, stops), sit = after(t, W[2] - 0.34, 0.32); this.knees(give(t, stops.slice(0, 5)) * (1 - sit)); const after0 = Math.max(0, t - W[2]), bob = Math.exp(-after0 * 4) * Math.sin(after0 * 16) * after(t, W[2] - 0.02, 0.04);
    this.spot({ ...p, y: p.y - 0.014 * Math.abs(bob), sit, pitch: 0.07 * bob, roll: 0.05 * Math.sin(this.clock * (TAU / 1.84)) * after(t, W[3], 0.8), air: p.air * (1 - sit) });
    const M = step.means?.[this.lang], pats = [W[5], W[5] + 0.42, ...(M ? [M[0] + 0.5, M[0] + 0.9, M[1] - 0.4] : [])], pat = pats.reduce((m, s) => Math.max(m, during(t, s - 0.2, s + 0.03, 0.1)), 0); this.props(after(t, W[2] - 0.05, 0.25), pat); this.happy(after(t, W[2] - 0.2, 0.3), 0.32); this.looks.push([[SEAT[0] + 0.35, WALL.top, WALL.z + 0.3], during(t, W[5] - 0.15, W[5] + 0.6, 0.18) + (M ? during(t, M[0] + 0.3, M[0] + 1.1, 0.2) : 0)], ['child', after(t, W[5] + 0.5, 0.25)]); this.dusty = [SEAT[0], WALL.top + 0.02, WALL.z + 0.2, t - W[2], 0.55];
    this.idle(t, after(t, (M?.[1] ?? l.to) + 0.9, 0.7)); this.won(t);
  }
  /** Up there he is never still: he waves, hums, sets his bow tie straight, looks who is coming. */
  idle(t, e) {
    if (e <= 0) return; const list = [['wave', 2.4], ['hum', 2.6], ['tie', 2.2], ['girl', 1.6], ['up', 1.9], ['boy', 1.6]], all = 12.3; let at = this.clock % all, from = 0, n = ''; for (const [name, long] of list) { if (at < long) { n = name; from = at; at = long; break; } at -= long; } const k = e * during(from, 0, at, 0.35);
    if (n === 'wave') { this.hail(1, t, k); this.happy(k, 0.5); } if (n === 'hum') { this.mimic(k, { lids: [1, 1], joy: 0.7, mouth: { open: 0, wide: 0.1, up: 0.8, round: 0.2 } }); this.body.rotation.z += 0.06 * Math.sin(t * 3.41) * k; } if (n === 'tie') { for (const i of [0, 1]) { const s = this.arms[i].s; palmTo(this, i, s * 0.052, MIDDLE - 0.135 + 0.004 * Math.sin(t * 11), 0.275, [-s * 0.45, 0.75, 0.1], [-s * 0.8, 0, -0.5], { much: k, hold: 'sweet' }); } this.mimic(k, { mouth: { open: 0, wide: -0.05, up: 0.35, round: 0.2 }, brow: [0.7, 0.1] }); }
    if (n === 'girl' || n === 'boy') { this.looks.push([n, k]); this.happy(k, 0.4); } if (n === 'up') { this.looks.push([{ u: 0.5, v: 0.9 }, k]); this.mimic(k, { mouth: { open: 0.12, wide: -0.2, up: 0.4, round: 0.7 }, brow: [0.6, 0.6] }); }
  }
  /** The child has found it. */
  won(t) { const at = this.world.won(this.i); if (!(t > at)) return; const e = during(t, at, at + 2.6, 0.3), sad = this.i > 1 && this.i < 6; this.cheerful(t, e * (sad ? 0.75 : 1)); this.happy(e, sad ? 0.25 : 0.6); this.looks.push(['child', e]); this.hips.position.y += 0.012 * Math.abs(Math.sin((t - at) * 7)) * e; }

  /** A butterfly sits down on his nose. He leans back to see it, back, back: his arms go like a mill, and over he goes, into the straw. */
  do_fall(step, t) {
    const [l] = step.lines, W = l.words.map((q) => q[0]), T0 = W[2], T1 = W[5], lands = W[1] - 0.12, out = T1 + 1.02, cracks = out + 0.95, M = step.means?.[this.lang];
    const lean = after(t, lands - 0.1, T0 - lands) ** 1.6, wob = Math.sin((t - lands) * 7.4) * during(t, lands + 0.2, T0 + 0.05, 0.3), k = clamp01((t - T0) / (T1 - T0)), s = t - T1;
    let p; if (t < T0) p = { x: SEAT[0] + 0.02 * lean, y: SEAT[1] + 0.012 * lean, z: SEAT[2], pitch: -0.3 * lean, roll: 0.07 * wob - 0.1 * lean, sit: 1, lie: 0 };
    else if (s < 0) { const y1 = G + 0.47, y0 = SEAT[1] + 0.012; p = { x: mix(SEAT[0] + 0.02, HEAP.x, k ** 0.92), y: y0 + 0.95 * k - (y0 + 0.95 - y1) * k * k, z: mix(SEAT[2], HEAP.z - 0.03, k), pitch: -0.3 * (1 - after(k, 0, 0.5)), roll: -0.1 - (Math.PI - 0.25) * smooth(k) ** 1.05, sit: 1 - after(k, 0.05, 0.3), lie: 0 }; }
    else { const up = clamp01((t - out) / 0.5), e = 1 - (1 - up) ** 3, over = Math.sin(Math.PI * clamp01((t - out - 0.12) / 0.62)) * 0.09, sunk = -0.05 * Math.exp(-s * 5) * Math.cos(s * 14), calm = Math.exp(-Math.max(0, t - out - 0.45) * 2.6), shake = 0.13 * Math.sin((t - out) * 17) * during(t, out + 0.4, out + 1.0, 0.18); p = { x: mix(HEAP.x, NEST[0], e), y: mix(G + 0.47 + sunk, NEST[1], e) + over, z: mix(HEAP.z - 0.03, NEST[2], e), roll: mix(-Math.PI + 0.15, -TAU + 0.05, smooth(up)) + shake * 0.6 * (0.4 + calm), yaw: shake, pitch: -0.1 * e, sit: 0, lie: smooth((up - 0.55) / 0.45) }; }
    this.spot(p); const kick = during(t, T1 + 0.12, out + 0.1, 0.14); this.feet.forEach((f, i) => { const w = Math.sin(t * 15 + i * Math.PI); f.z += 0.075 * w * kick; f.y += 0.035 * Math.max(0, w) * kick; f.tip += 0.5 * w * kick; f.z += 0.05 * during(t, T0 + 0.1, T1, 0.2) * (i ? 1 : -1); });
    this.props((1 - after(t, lands - 0.05, 0.3))); this.mill(t - lands, during(t, lands - 0.02, T1 + 0.2, 0.3), after(t, lands + 0.12, 0.45) * (1 - after(t, T1 - 0.26, 0.24))); for (const i of [0, 1]) this.wing(i, 0.32, during(t, T1 - 0.1, out + 0.35, 0.22)); this.mute = during(t, lands + 0.05, l.to + 0.2, 0.2) * 0.45;
    // The butterfly.
    const come = after(t, 0.1, lands - 0.1), on = after(t, lands - 0.35, 0.35) * (1 - after(t, T0 - 0.18, 0.25)), go = after(t, T0 - 0.2, 1.6), home = this.flutter(this.clock), path = [mix(mix(home[0], SEAT[0] + 0.02, come), 0.5, go), mix(mix(home[1], SEAT[1] + 0.05, come), 2.35, go) + 0.09 * Math.sin(t * 5) * (1 - on), mix(mix(home[2], SEAT[2] + 0.31, come), -1.9, go)], back = after(t, 7.5, 3.5); this.own.fly = [...path.map((v, q) => mix(v, home[q], back)), on, mix(0.75 + 0.7 * Math.sin(t * 17), 0.35 + 0.3 * Math.sin(t * 5), on), mix(0.5 * Math.sin(t * 2), 0, on), -0.35 * (1 - on)];
    this.looks.push([{ u: 0, v: -0.55 }, during(t, lands - 0.2, T0 + 0.05, 0.2)], [[path[0], path[1], path[2]], during(t, 0.35, lands - 0.1, 0.3)]); this.mimic(during(t, 0.5, T1, 0.3), { joy: 0.35, wide: 0.7, brow: [0.8, 0.8], lids: [0, 0], mouth: { open: 0.15, wide: -0.1, up: 0.3, round: 0.5 } }); this.cross = during(t, lands - 0.1, T0, 0.2); this.oh(during(t, T0 - 0.35, out + 0.4, 0.2));
    // Up he comes, straw on his head: where am I? Then: crack!
    const u = this.own, c1 = after(t, cracks, 0.12), c2 = after(t, cracks + 0.42, 0.3), drop = clamp01((t - cracks - 0.85) / 0.36), calm = Math.max(cracks + 2.9, (M?.[1] ?? 0) + 0.3); u.dent = after(t, out + 0.05, 0.3); u.straw = after(t, out - 0.1, 0.1); u.crack = 0.42 * c1 + 0.58 * c2; this.mimic(during(t, out + 0.35, cracks, 0.15), { joy: 0.1, wide: 0.5, brow: [0.9, 0.3], mouth: { open: 0.05, wide: 0, up: 0.2, round: 0.4 } }); this.looks.push([{ u: -0.65, v: 0 }, during(t, out + 0.35, out + 0.7, 0.12)], [{ u: 0.6, v: 0 }, during(t, out + 0.65, cracks, 0.12)], [{ u: 0.6, v: 0.8 }, during(t, cracks + 0.04, cracks + 0.95, 0.1)]); this.oh(during(t, cracks, cracks + 2.2, 0.12)); this.lap(during(t, out + 0.5, cracks + 0.05, 0.25));
    const from = [this.at[0] + 0.13, this.at[1] + 0.22, this.at[2] + 0.2]; u.bits = drop > 0 ? 1 : 0; u.bit = BITS.map((b, q) => { const d = clamp01(drop * 1.15 - 0.12 * q); return [mix(from[0], b[0], d), mix(from[1], b[1], d * d) + 0.05 * Math.sin(Math.PI * clamp01((t - cracks - 1.2 - 0.05 * q) / 0.2)), mix(from[2], b[2], d), b[3] + (1 - d) * 3]; }); u.spin = [0, 1].map((q) => (1 - clamp01(drop * 1.15 - 0.12 * q)) * -5);
    this.looks.push([BITS[0].slice(0, 3), during(t, cracks + 0.95, cracks + 1.75, 0.16)], ['child', after(t, cracks + 1.75, 0.2)]); this.touches(during(t, cracks + 1.7, calm + 0.2, 0.35), t); this.sorry(after(t, cracks + 2.3, 0.5)); this.dusty = [HEAP.x, G + 0.55, HEAP.z + 0.25, s, 1.1]; this.nestle(t, after(t, calm, 0.6)); this.won(t);
    // The bow tie comes off as he goes over, and sails down after him.
    const off = T1 - 0.28, f = t - off; if (f > 0) { const q = clamp01(f / 1.75), high = [HEAP.x - 0.12, G + 1.15, HEAP.z + 0.24], e = q ** 1.0, sway = Math.sin(f * 5.2) * (1 - q) * 0.17; u.tie = q < 1 ? [1, mix(high[0], TIE_LIES[0], e) + sway, high[1] + 0.95 * Math.min(1, f / 0.36) * (2 - Math.min(1, f / 0.36)) * 0.55 - (high[1] + 0.52 - TIE_LIES[1]) * smooth((f - 0.3) / 1.45), mix(high[2], TIE_LIES[2], e), -0.9 * q + 0.7 * Math.cos(f * 5.2) * (1 - q), 0.3 * q + 0.6 * sway, 0.25 * q + 2.4 * sway] : [1, ...TIE_LIES, -0.9, 0.3, 0.25]; }
  }
  /** Hooves! He looks to the gate; HORSES: his arms go up. The first one bends down to him and sniffs: it tickles; it blows, and the straw is gone. He strokes its nose. */
  do_horses(step, t) {
    this.spot({ x: NEST[0], y: NEST[1], z: NEST[2], roll: 0.05, pitch: -0.1, lie: 1 }); const [l] = step.lines, W = l.words.map((q) => q[0]), { sniff, blow, neigh } = step.at, M = step.means?.[this.lang], nose = [NEST[0] + 0.33, NEST[1] + 0.2, NEST[2] - 0.02], calm = Math.max(neigh + 1.5, (M?.[1] ?? 0) + 0.3), hears = during(t, 0.1, W[3], 0.25), yes = during(t, W[3] - 0.1, sniff - 0.1, 0.3), near = during(t, sniff - 0.2, blow + 0.1, 0.35), puff = during(t, blow - 0.05, blow + 0.5, 0.12), glad = during(t, blow + 0.35, calm + 0.3, 0.3), pat = during(t, blow + 0.7, neigh - 0.1, 0.35), again = M ? during(t, M[0] + 0.1, M[1], 0.3) : 0;
    this.own.straw = 1 - clamp01((t - blow) / 0.75); this.lap(1 - after(t, W[3] - 0.2, 0.3) * (1 - after(t, calm, 0.5))); this.looks.push([[2.4, 1.4, -5.5], hears], [[2.3, 1.45, -2.8], yes], [nose, near], [nose, pat], ['child', during(t, blow + 0.4, blow + 0.8, 0.12)], [[3.6, 1.5, -3.2], during(t, neigh, neigh + 1.0, 0.2)], [[2.2, 1.5, -2.7], again]);
    this.mimic(hears, { joy: 0.2, wide: 0.8, brow: [0.9, 0.9], lids: [0, 0], mouth: { open: 0.12, wide: 0, up: 0.3, round: 0.4 } }); this.happy(yes, 0.55); this.cheerful(t, yes); this.mimic(near, { joy: 0.45, wide: 0.55, brow: [0.8, 0.6], lids: [0, 0], mouth: { open: 0.05, wide: 0.1, up: 0.5, round: 0.2 } }); for (const i of [0, 1]) this.wing(i, 0.22, near * 0.8);
    this.body.rotation.z += 0.12 * near + 0.16 * puff; this.body.rotation.y -= 0.06 * Math.sin(t * 13) * during(t, sniff + 0.3, blow, 0.2); this.mimic(puff, { lids: [1, 1], joy: 0.3, mouth: { open: 0.2, wide: 0.2, up: 0.2, round: 0.3 } }); this.happy(glad, 0.6); this.pats(nose, pat, t); if (M) { this.shows(1, again); this.happy(again, 0.4); } this.oh(during(t, neigh + 0.05, neigh + 0.75, 0.15)); this.nestle(t, after(t, calm, 0.6), 0.45); this.won(t);
  }
  /** Drums! He looks to the gate, sits up straight; MEN: he salutes too. A turban slips: he giggles. */
  do_men(step, t) {
    this.spot({ x: NEST[0], y: NEST[1], z: NEST[2], roll: 0.05, pitch: -0.1, lie: 1 }); const [l] = step.lines, W = l.words.map((q) => q[0]), { stop } = step.at, M = step.means?.[this.lang], down = Math.max(stop + 2.2, M ? M[1] - 0.2 : 0), calm = down + 1.4, hears = during(t, 0.05, W[4], 0.25), row = [2.6, 1.55, -2.7], yes = during(t, W[4] - 0.05, stop + 0.2, 0.25), sal = during(t, stop + 0.45, down - 0.5, 0.25), gig = during(t, stop + 0.4, calm, 0.3);
    this.lap(1 - Math.max(yes, sal)); this.mimic(hears, { joy: 0.35, wide: 0.7, brow: [0.9, 0.9], lids: [0, 0], mouth: { open: 0.12, wide: 0.1, up: 0.5, round: 0.3 } }); this.happy(yes, 0.5); this.cheerful(t, yes); this.salutes(sal); this.happy(gig, 0.5); this.looks.push([[2.1, 1.4, -5], hears], [row, during(t, W[4] - 0.05, calm, 0.3)], ['child', during(t, stop + 0.5, stop + 1.5, 0.2)], ['girl', during(t, down + 0.2, down + 1.1, 0.2)]); this.body.rotation.z += 0.03 * Math.sin(t * 6.83) * hears; this.hips.position.y += 0.008 * Math.abs(Math.sin(t * 17)) * gig; this.nestle(t, after(t, calm, 0.6), 0.45); this.won(t);
  }
  /** BUT HIS FRIENDS: he looks up; A BIG HUG: oh! and he shuts his eyes; AND A BANDAGE: it goes round and round, his eyes go with it; SMILED: the smile grows, and light runs over him. */
  do_hug(step, t) {
    const T = this.hugs = hugTimes(step, (v) => this.sec(v)), { friends, hug, band, he, smiled } = T, u = this.own, held = during(t, hug - 0.05, T.lets, 0.3), wind = clamp01((t - band) / T.long), smile = after(t, smiled - 0.1, 0.9), c = this.clock, sway = 0.045 * Math.sin((t - hug) * 3.0) * held;
    this.spot({ x: NEST[0], y: NEST[1], z: NEST[2], roll: 0.05 * (1 - held) + sway, pitch: -0.1 + 0.05 * held, lie: 1 }); this.lap(1 - Math.max(during(t, hug + 0.1, T.lets, 0.3), after(t, smiled + 0.2, 0.3) * (1 - after(t, T.calm, 0.4)))); this.sorry(1 - after(t, friends, 0.4));
    this.looks.push(['girl', during(t, friends - 0.1, friends + 0.55, 0.2)], ['boy', during(t, friends + 0.5, hug, 0.2)], ['child', during(t, he - 0.05, T.end, 0.2)]); this.mimic(during(t, friends, hug, 0.25), { joy: 0.35, brow: [0.8, 0.8], lids: [0, 0], mouth: { open: 0.04, wide: 0.1, up: 0.45, round: 0.2 } }); this.oh(during(t, hug - 0.05, hug + 0.45, 0.12)); this.mimic(during(t, hug + 0.4, T.lets + 0.1, 0.25), { lids: [1, 1], joy: 0.9, brow: [0.5, 0.5], knit: -0.2, mouth: { open: 0, wide: 0.45, up: 0.95, round: 0 } });
    for (const i of [0, 1]) { const s = this.arms[i].s; palmTo(this, i, s * 0.3, MIDDLE - 0.05 + 0.012 * Math.sin(t * 9 + i * 2), 0.2, [s * 0.25, 0.5, 0.8], [-s, 0.1, -0.2], { much: during(t, hug + 0.1, T.lets, 0.3), hold: 'give' }); }
    // The pieces are put back, and the bandage goes over them.
    const back = [0, 1].map((n) => clamp01((t - hug - 0.55 - 0.12 * n) / 0.5)); u.bit = BITS.map((b, n) => { const k = smooth(back[n]), to = [HURT[0] + 0.012 * (n ? 1 : -1), HURT[1] + 0.006, HURT[2] + 0.012]; return [mix(b[0], to[0], k), mix(b[1], to[1], k) + 0.12 * Math.sin(Math.PI * k), mix(b[2], to[2], k) + 0.1 * Math.sin(Math.PI * k), b[3] * (1 - k) + 0.6 * k]; }); u.spin = back.map((k) => -0.6 * smooth(k)); u.bits = t < band + 0.12 ? 1 : 0; u.crack = 1 - 0.88 * after(t, band + 0.15, T.long); if (t >= band + 0.12) u.crack = Math.min(u.crack, 0.89);
    u.band = [wind, clamp01((t - band - T.long + 0.02) / 0.3), clamp01((t - he + 0.12) / 0.25)]; const a = this.bandage.turn; this.mimic(during(t, band + 0.02, he, 0.12), { joy: 0.5, wide: 0.35, brow: [0.8, 0.5], lids: [0, 0], mouth: { open: 0.02, wide: 0.1, up: 0.5, round: 0.15 } }); this.looks.push([{ u: 0.6 * Math.sin(a), v: 0.75 }, during(t, band, band + T.long, 0.12)]); this.body.rotation.y += 0.1 * Math.sin(a) * during(t, band, he, 0.15);
    this.mimic(smile, { joy: 1, wide: 0.1, knit: 0, brow: [0.45, 0.45], lids: [0, 0], mouth: { open: 0.55 * after(t, smiled + 0.25, 0.4), wide: 0.75, up: 1, round: 0 } }); u.sweep = clamp01((t - smiled - 0.05) / 1.25); u.glow = 0.75 * during(t, smiled, smiled + 2.4, 0.5); this.cheerful(t, during(t, smiled + 0.35, T.end, 0.3)); this.hips.position.y += 0.014 * Math.abs(Math.sin((t - smiled) * 6.83)) * during(t, smiled + 0.3, T.end, 0.3);
    // She puts his bow tie on again.
    u.tie[0] = 1 - smooth((t - T.tie) / 0.7); this.looks.push(['girl', during(t, T.tie - 0.1, T.tie + 0.8, 0.2)]); this.happy(during(t, T.tie - 0.2, T.calm + 0.4, 0.2), 0.3); this.idle(c, after(t, T.calm, 0.6)); if (t > T.calm && c) this.lap(0); this.won(t);
  }
  salutes(e) { if (e <= 0) return; palmTo(this, 1, 0.235, MIDDLE + 0.135, 0.13, [-0.6, 0.78, 0.05], [0.3, 0.05, 1], { much: e, hold: 'flat' }); this.hips.position.y += 0.012 * smooth(e); }
  /** They mend him. The piece is on: he holds his breath, and looks up at it. It falls: oh. He looks from one to the other; and in the end he shrugs, and smiles a little at you. */
  do_together(step, t) {
    this.spot({ x: NEST[0], y: NEST[1], z: NEST[2], roll: 0.05 - 0.05 * during(t, step.at.press - 0.1, step.at.drop, 0.2), pitch: -0.1, lie: 1 }); const { one, press, drop, two, set, slide } = step.at, M = step.means?.[this.lang], calm = Math.max(slide + 3.4, (M?.[1] ?? 0) + 0.3), u = this.own; u.bit = [0, 1].map((n) => bitAt(step, t, n).slice(0, 4)); u.spin = [0, 1].map((n) => bitAt(step, t, n)[4]);
    const man = [1.7, 1.5, -1.9], hold = Math.max(during(t, press - 0.3, drop, 0.2), during(t, set - 0.35, slide, 0.2)), oh = Math.max(during(t, drop + 0.02, drop + 0.9, 0.12), during(t, slide + 0.02, slide + 1.0, 0.12)); this.lap(1); this.mimic(during(t, 0.1, one + 0.4, 0.3), { joy: 0.3, brow: [0.7, 0.7], mouth: { open: 0.05, wide: 0.1, up: 0.5, round: 0.1 } }); this.mimic(hold, { joy: 0.3, wide: 0.75, knit: 0.1, brow: [1, 1], lids: [0, 0], mouth: { open: 0, wide: -0.25, up: 0.25, round: 0.25 } }); this.oh(oh); for (const i of [0, 1]) this.wing(i, 0.3, hold * 0.75); this.looks.push([man, during(t, 0.2, press - 0.3, 0.3)], [{ u: 0.45, v: 0.8 }, hold], [bitAt(step, t, 0).slice(0, 3), during(t, drop + 0.05, drop + 0.9, 0.12)], [{ u: 0, v: 0.2 - 1.2 * clamp01((t - slide) / 0.9) }, during(t, slide, slide + 1.0, 0.1)], ['child', during(t, drop + 0.95, two, 0.15)]);
    // From one to the other: the drummer, the long one, the girl. Then to you, with a shrug.
    const s = slide + 1.05; this.looks.push([[1.95, 1.6, -2.5], during(t, s, s + 0.6, 0.14)], [man, during(t, s + 0.6, s + 1.15, 0.14)], ['girl', during(t, s + 1.15, s + 1.7, 0.14)], ['child', after(t, s + 1.75, 0.2)]); const shrug = during(t, s + 1.75, s + 2.8, 0.28); for (const i of [0, 1]) { const q = this.arms[i].s; palmTo(this, i, q * 0.38, MIDDLE - 0.03, 0.17, [q * 0.75, 0.3, 0.5], [0, 0.95, 0.3], { much: shrug, hold: 'open', cut: 4 }); } this.hips.position.y += 0.014 * shrug; this.mimic(during(t, s, s + 1.75, 0.2), { joy: 0.1, brow: [0.9, 0.35], mouth: { open: 0.02, wide: 0, up: 0.05, round: 0.2 } }); this.mimic(shrug, { joy: 0.5, brow: [0.9, 0.9], mouth: { open: 0.03, wide: 0.3, up: 0.35, round: 0 } }); this.nestle(t, after(t, Math.max(calm, s + 2.95), 0.6), 0.2); this.won(t);
  }
  /** A soft hand on a big nose: a place of the set. */
  pats([x, y, z], e, t) { if (e <= 0) return; const s = x > this.at[0] ? 1 : 0, dir = s ? 1 : -1; palmTo(this, s, dir * 0.35, MIDDLE + 0.07 + 0.03 * Math.sin(t * 4.2), 0.13, [dir * 0.75, 0.6, 0.25], [dir * 0.6, -0.5, -0.3], { much: e, hold: 'give' }); }
  /** An open hand to one side: there they are! */
  shows(i, e) { if (e <= 0) return; const s = this.arms[i].s; palmTo(this, i, s * 0.41, MIDDLE + 0.03, 0.1, [s, 0.35, 0.25], [0, 0.75, 0.65], { much: e, hold: 'give' }); }
  /** Sitting in the straw, sorry for himself, but not for long at a time. */
  nest(t, e) { this.spot({ x: NEST[0], y: NEST[1], z: NEST[2], roll: 0.05, pitch: -0.1, lie: 1 }); this.own.straw = this.i > 3 ? 0 : 1; this.nestle(t, e); }
  nestle(t, e, glad = 0) {
    if (e <= 0) return; this.lap(e); this.sorry(e * 0.85 * (1 - glad)); if (glad) this.mimic(e * glad, { joy: 0.4, knit: -0.3, mouth: { open: 0, wide: 0.25, up: 0.6, round: 0 } }); const list = [['sigh', 2.2], ['touch', 2.4], ['girl', 1.7], ['bit', 1.8], ['boy', 1.7], ['brave', 2.2]], all = 12; let at = this.clock % all, from = 0, n = ''; for (const [name, long] of list) { if (at < long) { n = name; from = at; at = long; break; } at -= long; } const k = e * during(from, 0, at, 0.35);
    if (n === 'sigh') { this.hips.position.y += 0.012 * Math.sin(from * 2.8) * k; this.mimic(k, { lids: [0.3, 0.3], mouth: { open: 0.1, wide: -0.2, up: -0.3, round: 0.6 } }); this.looks.push([{ u: 0, v: -0.5 }, k]); } if (n === 'touch') { this.touches(k, t); this.looks.push([{ u: 0.6, v: 0.75 }, k]); this.mimic(k, { knit: -0.7, lids: [0.05, 0.05] }); } if (n === 'girl' || n === 'boy') this.looks.push([n, k]); if (n === 'bit') this.looks.push([BITS[0].slice(0, 3), k]); if (n === 'brave') this.mimic(k, { joy: 0.4, knit: -0.4, mouth: { open: 0, wide: 0.2, up: 0.45, round: 0 } });
  }
  /**
   * NOW ALL TOGETHER, twice. He hops from the straw onto his wall, skips and sits; falls, but this time his friends catch him in a cloth, and he
   * flies up and laughs; horses, men; they cannot put him together, so they hug him. Between the two he dances in a ring with the children.
   */
  do_all(step, t) {
    const S = songTimes(step), n = t < S.ring.b ? 0 : 1, V0 = S.verses[n], w = V0.w, top = WALL.top + FOOT, c = this.clock, ring = ringAt(step, t), half = Math.PI / S.beat, hop = Math.abs(Math.sin((t - S.first) * half)), from = n ? S.ring.b + 0.12 : S.first + 0.75, b = bounce(V0, t), last = n && t > V0.to + 0.2;
    let p; const [rx, rz, ryaw] = inRing(ring.angles[0]);
    if (t > V0.lands) {
      p = { x: NEST[0], y: NEST[1], z: NEST[2], roll: 0.05, pitch: -0.1, lie: 1 };
      // Out of the straw and into the ring; or, after the second time, up and down for joy, and home to his cushion.
      if (!n && t > S.ring.in) { const q = way(t, [[S.ring.in + 0.55, ...NEST, 0], [S.ring.a - 0.35, rx, G + FOOT, rz, ryaw, 0.3]]); p = { ...q, lie: 1 - after(t, S.ring.in + 0.3, 0.35), sit: 0, roll: 0.05 * (1 - after(t, S.ring.in, 0.4)), pitch: -0.1 * (1 - after(t, S.ring.in, 0.4)) }; if (t >= S.ring.a - 0.35) p = { x: rx, y: G + FOOT + 0.045 * hop, z: rz, yaw: ryaw }; this.dusty = [rx, G + 0.02, rz + 0.1, t - S.ring.a + 0.35, 0.5]; }
      if (last && t < S.leaves + 0.3) { const k = (t - V0.to - 0.3) / (2 * S.beat), on = during(t, V0.to + 0.2, S.chord + 0.5, 0.3), u = k - Math.floor(k); p.y += 0.3 * u * (1 - u) * 4 * on * (k > 0 ? 1 : 0); }
      if (last && t >= S.leaves + 0.3) { const L = S.leaves + 0.35, [a, bb, cc] = STEPS, q = way(t, [[L, ...NEST, 0], [L + 0.6, 0.18, top, ZW, -0.5, 0.3], [L + 0.75, 0.18, top, ZW, -0.6], [L + 1.15, -0.2, top, ZW, -0.6, 0.12], [L + 1.25, -0.2, top, ZW, -0.6], [L + 1.65, cc.x + 0.02, cc.y + FOOT, ZW, -0.6, 0.12], [L + 1.8, cc.x + 0.02, cc.y + FOOT, ZW, -0.5], [L + 2.2, bb.x, bb.y + FOOT, ZW, -0.4, 0.12], [L + 2.4, bb.x, bb.y + FOOT, ZW, 0.0], [L + 2.95, ...REST, 0.12, 0.22]]); p = { ...q, lie: 1 - after(t, L - 0.1, 0.35), sit: after(t, L + 2.5, 0.4), roll: 0.05 * (1 - after(t, L - 0.05, 0.4)), pitch: -0.1 * (1 - after(t, L - 0.05, 0.4)) }; }
    } else if (b) { const k = b.air ?? 0; p = { x: NEST[0], y: b.y, z: NEST[2], yaw: n && !b.last ? TAU * smooth(b.k ?? 0) : 0, roll: (n && b.last ? -TAU * smooth(b.k) : 0) + 0.12 * Math.sin(t * 9) * k, pitch: -0.12 - 0.1 * k, lie: 1 }; }
    else if (t > V0.had) { const k = clamp01((t - V0.had) / (V0.fall - V0.had)), y0 = SEAT[1] + 0.012, y1 = 1.36; p = { x: mix(SEAT[0] + 0.02, NEST[0], k ** 0.92), y: y0 + 0.85 * k - (y0 + 0.85 - y1) * k * k, z: mix(SEAT[2], NEST[2], k), roll: -0.1 - (TAU - 0.1) * smooth(k), pitch: -0.12, sit: 1 - after(k, 0.05, 0.3), lie: after(k, 0.55, 0.4) }; }
    else {
      const up = n ? [[from, rx, G + FOOT, rz, ryaw], [from + 0.45, NEST[0], NEST[1] + 0.1, NEST[2], ryaw - 1.4, 0.3], [from + 0.6, NEST[0], NEST[1] + 0.1, NEST[2], 0], [from + 1.15, 0.2, top, ZW, 0.2, 0.3]] : [[from, ...NEST, 0], [from + 0.6, 0.2, top, ZW, 0.2, 0.3]], stops = [...up, [w[0][0] - 0.34, 0.2, top, ZW, 0.2], [w[0][0] + 0.06, -0.2, top, ZW, 0.35, 0.13], [w[0][1] - 0.36, -0.2, top, ZW, 0.35], [w[0][1] + 0.04, 0.05, top, ZW, 0.15, 0.1], [V0.sat - 0.42, 0.05, top, ZW, 0.1], [V0.sat, ...SEAT, 0, 0.16]], q = way(t, stops), sit = after(t, V0.sat - 0.34, 0.32); this.knees(give(t, stops.slice(1, -1)) * (1 - sit)); const stands = during(t, from + (n ? 1.2 : 0.7), w[0][0] - 0.4, 0.2); p = { ...q, y: q.y + 0.03 * hop * stands + (n ? 0.045 * hop * (1 - after(t, S.ring.b, 0.18)) : 0), sit, lie: n ? 0 : 1 - after(t, from - 0.12, 0.35), air: q.air * (1 - sit), roll: 0.05 * Math.sin(c * (TAU / 1.84)) * sit - 0.1 * after(t, V0.had - 0.7, 0.6) + 0.09 * Math.sin((t - V0.sees) * 7.4) * during(t, V0.sees + 0.2, V0.had, 0.3), pitch: -0.16 * after(t, V0.sees, 0.8) };
    }
    // Whoever is touched makes a little hop.
    const felt = this.world.touch('humpty', t), up = felt >= 0 ? clamp01((felt - 0.05) / 0.5) : 0; p.y += 0.6 * up * (1 - up);
    this.spot(p); this.own.dent = 1; this.own.fly = this.flutter(c); this.happy(1, 0.4); if (felt >= 0) this.looks.push(['child', during(felt, 0, 1.4, 0.2)]); this.looks.push(['child', during(t, 0.1, 3.4, 0.4)]); if (t > V0.lands && !last) this.dusty = t < S.ring.in ? [HEAP.x, G + 0.55, HEAP.z + 0.25, t - V0.lands, 0.8] : this.dusty;
    // Come, all of you! Then on his wall: his hands in the air on the beats, and flat on the stone when he sits.
    this.hail(1, t, during(t, 0.35, 2.3, 0.35)); this.cheerful(t, during(t, 2.4, S.first + 0.7, 0.3)); const sits = after(t, V0.sat - 0.05, 0.25) * (1 - after(t, V0.sees + 0.5, 0.3)), pat = during(t, V0.wall - 0.2, V0.wall + 0.03, 0.1) + during(t, V0.wall + 0.22, V0.wall + 0.45, 0.1); this.cheerful(t, during(t, from + (n ? 1.2 : 0.7), V0.sat - 0.2, 0.25)); this.props(sits, pat); this.looks.push([[SEAT[0] + 0.35, WALL.top, WALL.z + 0.3], during(t, V0.wall - 0.15, V0.wall + 0.5, 0.18)], ['girl', during(t, V0.sees + 0.1, V0.had - 0.1, 0.2)]);
    // Over he goes, and is caught: oh! And then he laughs, up and down.
    this.mill(t - V0.sees, during(t, V0.sees + 0.35, V0.fall - 0.05, 0.25), after(t, V0.sees + 0.5, 0.4)); this.oh(during(t, V0.had - 0.25, V0.fall + 0.12, 0.16)); const flies = during(t, V0.fall - 0.05, V0.lands + 0.1, 0.18); this.cheerful(t, flies); this.happy(during(t, V0.fall + 0.1, V0.lands + 0.6, 0.12), 0.8); this.mute = 0.5 * during(t, V0.had, V0.fall, 0.2);
    // Horses to the right! Then he salutes. No, it cannot be put together: he shakes his head and shows his empty hands. Then come the arms round him; and up with the hands.
    const gallop = during(t, V0.gallop + 0.25, V0.march - 0.05, 0.22), men = during(t, V0.men - 0.35, V0.put - 0.1, 0.22), no = during(t, V0.put - 0.02, V0.together - 0.35, 0.2), held = during(t, V0.together - 0.1, V0.again, 0.25), hands = during(t, V0.again - 0.05, V0.to + 0.35, 0.2); this.shows(1, gallop); this.looks.push([[3.6, 1.5, -3.9], gallop], [[1.4, 1.5, -2.6], during(t, V0.march + 0.1, V0.men + 0.2, 0.2)]); this.salutes(men);
    for (const i of [0, 1]) { const s = this.arms[i].s; palmTo(this, i, s * 0.38, MIDDLE - 0.03, 0.17, [s * 0.75, 0.3, 0.5], [0, 0.95, 0.3], { much: no, hold: 'open' }); palmTo(this, i, s * 0.3, MIDDLE - 0.05 + 0.012 * Math.sin(t * 9 + i * 2), 0.2, [s * 0.25, 0.5, 0.8], [-s, 0.1, -0.2], { much: held, hold: 'give' }); } this.body.rotation.y += 0.24 * Math.sin((t - V0.put) * 9) * no; this.mimic(no, { joy: 0.4, brow: [0.9, 0.9], mouth: { wide: 0.2, up: 0.4 } }); this.mimic(held, { lids: [1, 1], joy: 0.9, brow: [0.5, 0.5], mouth: { up: 0.95 } }); this.cheerful(t, hands); this.lap(during(t, V0.lands + 0.3, V0.gallop + 0.4, 0.2));
    // In the ring: a hand to each side.
    if (ring.on > 0) { const X = this.set.position.x; for (const i of [0, 1]) { const [hx, hy, hz] = joined(ring.angles[0], i); this.late.push(() => { this.body.updateWorldMatrix(true, false); const q = this.body.worldToLocal(V.set(hx + X, hy - 0.03, hz + this.set.position.z)); armTo(this, i, q.x, q.y, q.z, ring.on); fingers(this, i, 'grab', ring.on); }); } this.looks.push([this.t % 1.84 < 0.92 ? 'girl' : 'boy', ring.on * 0.9]); this.happy(ring.on, 0.7); this.feet.forEach((f, i) => { f.y += 0.04 * Math.max(0, Math.sin((t - S.ring.a) * half + i * Math.PI)) * ring.on; }); }
    // The last chord, and home.
    if (last) { this.cheerful(t, during(t, V0.to + 0.2, S.leaves + 0.2, 0.3)); this.happy(1, 0.65); this.looks.push(['child', during(t, V0.to + 0.2, S.leaves, 0.3)], [[REST[0], REST[1], -1.4], during(t, S.leaves + 0.5, S.leaves + 3, 0.3)], ['child', after(t, S.leaves + 3.4, 0.3)]); this.props(after(t, S.leaves + 3.35, 0.3) * 0.98); }
  }
  /** Evening. He sits on his cushion and waves; the horse breathes on his head; and he looks at the lamps, his eyes small. */
  do_bye(step, t) {
    const B0 = this.sec(step.at.bye), c = this.clock, k = after(t, B0 + 6, 2.5); this.spot({ x: REST[0], y: REST[1], z: REST[2], yaw: 0.12, sit: 1, roll: 0.035 * Math.sin(c * 1.7) }); this.own.fly = this.flutter(c); this.props(1); this.happy(1, 0.35); const w1 = during(t, 0.35, B0 + 3.6, 0.35), w2 = during(t, B0 + 7.2, step.length + 9, 0.4); this.hail(1, t, w1); this.hail(0, t + 0.3, during(t, B0 - 0.1, B0 + 2.4, 0.35)); this.hail(1, t * 0.8, w2 * 0.9); this.happy(Math.max(w1, w2), 0.6); this.looks.push([[-1.2, 2.2, -2.6], during(t, B0 + 3.7, B0 + 5.2, 0.3)], [[1.0, 1.6, -4], during(t, B0 + 5.5, B0 + 7, 0.35)]); this.mimic(during(t, B0 + 3.8, B0 + 5.1, 0.25), { joy: 0.9, lids: [0.05, 0.05], mouth: { open: 0.2, up: 0.9 } }); this.mimic(k * 0.6, { lids: [0.05, 0.05], joy: 1, brow: [0.45, 0.45], mouth: { open: 0.1, wide: 0.5, up: 0.95 } });
  }
}
