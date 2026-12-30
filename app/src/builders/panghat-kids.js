/**
 * Jack, six, with his mop of hair, in a sunny yellow kurta and blue shorts, and
 * Jill, with her two plaits, in a berry red frock with small white flowers; both
 * barefoot, as one runs over a meadow after the rain.
 *
 * Here is what they are and what each of them can do: look, laugh, wave, jump,
 * clap, hold the other's hand, hold the pail, pull a rope. What they do in each
 * step is in panghat-acts.js, how they go over the hill in panghat-walk.js.
 *
 * FLOW. A step begins with both of them exactly as the last one left them: for
 * the first second each joint is mixed out of the last step going on.
 */
import { finished } from './finish-kit.js';
import { armTo, blink, breathe, faceTo, fingers, glance, gripOf, palmAt, palmTo, person, rest, squash, unmake, wave } from './jadu-folk.js';
import { net } from './jadu-face.js';
import { living } from './manghar-skin.js';
import { lighter, plainShadow } from './bhedbaada-light.js';
import { after, barefoot, during, fringe, look, mop } from './sawan-kids.js';
import { TAU, blend, clamp, clamp01, mix, smooth, some } from './panghat-stuff.js';

export { after, during, look };
const FLOW = 1.0, P = new THREE.Vector3(), D = new THREE.Vector3(), QB = new THREE.Quaternion();

export const FOLK = [
  { pieces: 0.76, leg: 0.392, torso: 0.36, head: 0.224, wide: 0.131, arm: 0.33, dress: 'tee', shoes: 'bare', hair: 'straight', skin: '#b5784f', locks: '#1c110b', top: '#f7b51d', bottom: '#2f5d9c', trim: '#b9322b', collar: '#b9322b', seed: 2.3,
    face: { eye: 0.216, tall: 1.13, brow: 0.031, arch: 0.056, browTilt: 0.05, cheek: 0.085, jaw: 0.1, chin: 0.05, broad: 0.985, nose: 0.09, noseWide: 0.082, ear: 0.225, mouth: 0.215, lip: '#b0604f', softLips: true } },
  { pieces: 0.76, leg: 0.386, torso: 0.418, head: 0.226, wide: 0.137, arm: 0.34, dress: 'frock', shoes: 'bare', hair: 'plaits', skin: '#b27a54', locks: '#2a1710', top: '#c3214c', bottom: '#c3214c', trim: '#fff3e2', ribbon: '#ffc832', sash: '#fff3e2', print: 'flowers', printed: 0.085, bangles: true, seed: 0.9,
    face: { broad: 0.94, jaw: 0.16, chin: 0.07, lash: 1, eye: 0.21, tall: 1.12, slant: 0.05, brow: 0.026, arch: 0.066, browTilt: 0.045, iris: 'eyeWarm', nose: 0.096, noseWide: 0.074, mouth: 0.225, lip: '#c9605a', cheek: 0.06, softLips: true } },
];

/** The two tails of a kurta, before and behind, open at the sides; they give way to the knees. */
function tails(who) {
  const w = who.wide, make = (s) => { const at = (off) => (i, j) => { const v = i / 6, a = (j / 14 - 0.5) * 2 * 1.42, y = 0.13 - v * 0.305, k = smooth((0.05 - y) / 0.22), r = w * (0.985 + 0.045 * smooth((0.11 - y) / 0.12) + 0.23 * k) + off + 0.0045 * k * Math.cos(a * 6.5 + 0.8), x = Math.sin(a) * r, z = Math.cos(a) * r * (0.88 + 0.02 * k); return [x * s, y + 0.012 * (1 - Math.cos(a * 1.4)) * k, z * s]; }, piece = (off, color, from = 0, to = 6) => ({ geometry: net(from ? 1 : 7, 14, (i, j) => at(off)(from ? mix(from, to, i) : (i * 6) / 7, j), { spread: [0.36, 0.22] }), color, shade: [0.88, 1.04], kind: 'cloth' }), inner = { geometry: net(6, 14, (i, j) => at(-0.005)(i, 14 - j), { spread: [0.36, 0.22] }), color: new THREE.Color(who.spec.top).multiplyScalar(0.62), kind: 'cloth' };
    const g = new THREE.Group(), m = finished([piece(0, who.spec.top), piece(0.0035, who.spec.trim, 5.55), piece(0.0035, who.spec.trim, 5.22, 5.38), inner], { casts: false }); m.material = who.skinOf.meshes[0].material; g.add(m); who.body.add(g); return { g, m }; };
  return { front: make(1), back: make(-1) };
}
/** Out here the light is strong: a wet eye that looks aside would turn all white. Only its two small lights shine. */
function darkEyes(who) { for (const { geometry } of who.skinOf.meshes) { const m = geometry.getAttribute('made'); for (let i = 0; i < m.count; i += 1) if (Math.abs(m.getX(i) - 1) < 0.02 && Math.abs(m.getY(i) - 0.12) < 0.01) m.setY(i, 1); m.needsUpdate = true; } }
/** The kit's shirt has a coloured collar, front and cuffs; a kurta's collar is of its own stuff. */
function plainCollar(who) { const red = new THREE.Color(who.spec.collar), own = new THREE.Color(who.spec.top), high = who.leg + who.torso * 0.85; for (const { geometry: g } of who.skinOf.meshes) { const c = g.getAttribute('color'), p = g.getAttribute('position'); for (let i = 0; i < c.count; i += 1) { const r = c.getX(i), a = c.getY(i) / r, b = c.getZ(i) / r; if (p.getY(i) < high || p.getY(i) > who.leg + who.torso * 1.06 || Math.abs(p.getX(i)) > who.wide * 0.86 || Math.abs(a - red.g / red.r) > 0.04 || Math.abs(b - red.b / red.r) > 0.04) continue; const k = r / red.r; c.setXYZ(i, own.r * k, own.g * k, own.b * k); } c.needsUpdate = true; } }
/** Where corners have been made one, the print of her frock ran back over the seam behind: those corners take their other place on the cloth again. */
function seam(who) {
  for (const set of who.skinOf.sets) {
    const p = set.out.getAttribute('position'), u = set.out.getAttribute('uv'), all = set.all, twin = (i, to) => { let best = i, near = 0.02 ** 2; for (let k = 0; k < p.count; k += 1) { if (Math.abs(u.getX(k) - to) > 0.01) continue; const d = (p.getX(k) - p.getX(i)) ** 2 + (p.getY(k) - p.getY(i)) ** 2 + (p.getZ(k) - p.getZ(i)) ** 2; if (d < near) { near = d; best = k; } } return best; };
    for (let t = 0; t < all.length; t += 3) { const us = [0, 1, 2].map((k) => u.getX(all[t + k])), most = Math.max(...us); if (most - Math.min(...us) < 2) continue; us.forEach((v, k) => { if (most - v > 2) all[t + k] = twin(all[t + k], Math.ceil(most - 0.001)); }); }
    set.last = '';
  } who.skinOf.sync();
}
const ofHead = (who, j) => { for (let o = j; o; o = o.parent) if (o === who.head) return true; return false; };

export class Kids {
  constructor(set) {
    this.set = set; this.both = FOLK.map((spec) => { const who = person(spec); barefoot(who); living(who); darkEyes(who); plainShadow(who, 0.07); lighter(who, 0.0175, (j) => ofHead(who, j) && !who.plaits?.includes(j)); if (spec.dress === 'frock') seam(who); set.add(who.group); return who; }); this.hair = [mop(this.both[0]), fringe(this.both[1])]; this.tails = tails(this.both[0]); plainCollar(this.both[0]);
    this.joints = this.both.map((w) => [w.group, w.hips, w.body, w.head, w.swing, ...w.arms.flatMap((a) => [a.shoulder, a.elbow, a.hand, ...a.digits.flatMap((d) => [d.root, d.mid])])]);
    this.held = this.joints.map((l) => l.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() }))); this.feet = [0, 1].map(() => [0, 1].map(() => ({ x: 0, y: 0, z: 0, tip: 0 }))); this.at = new THREE.Vector3();
  }
  remove() { this.both.forEach(unmake); for (const m of [...this.hair, this.tails.front.m, this.tails.back.m]) m.geometry.dispose(); }

  /** Both as they are at second `t` of step `i`. `world`: { origin(i), clock(i, t), lang }. */
  act(plan, i, t, world) {
    this.world = world; this.plan = plan; const last = t < FLOW ? world.origin(i) : null, k = smooth(t / FLOW); let had = null;
    if (last) { this.raw(plan, last.i, last.t + t); had = this.props; this.joints.forEach((l, w) => { l.forEach((o, j) => { this.held[w][j].p.copy(o.position); this.held[w][j].q.copy(o.quaternion); }); this.both[w].feet.forEach((f, j) => Object.assign(this.feet[w][j], f)); }); }
    this.raw(plan, i, t);
    // Whoever was elsewhere is simply here: nobody glides over the hill.
    if (last) this.joints.forEach((l, w) => { if (this.held[w][0].p.distanceTo(l[0].position) > 0.7) return; l.forEach((o, j) => { o.position.lerpVectors(this.held[w][j].p, o.position, k); o.quaternion.copy(this.held[w][j].q.slerp(o.quaternion, k)); }); this.both[w].feet.forEach((f, j) => { for (const n of ['x', 'y', 'z', 'tip']) f[n] = mix(this.feet[w][j][n], f[n], k); }); });
    if (had) this.props = blend(had, this.props, k);
  }
  raw(plan, i, t) {
    const step = this.step = plan.steps[i]; this.t = t; this.i = i; this.end = step.length; this.clock = this.world.clock(i, t); this.off = this.set.position; this.looks = [[], []]; this.late = []; this.lang = this.world.lang; this.free = [0.52, 0.52]; this.thrown = []; this.props = this.things(step, t);
    this.both.forEach((who, w) => { rest(who); breathe(who, this.clock); blink(who, this.clock * (w ? 0.94 : 1.03) + w * 1.9, 'smile'); if (who.blink > 0) who.blink *= 1 - this.awake(t); this.go(w, this.way(w).at(this.clock, [-this.off.x, 0, 0.22 - this.off.z])); });
    (this[`do_${step.act}`] ?? this.do_wait).call(this, step, t); for (const w of [0, 1]) this.gaze(w, this.looks[w]); for (const f of this.late) f(); this.sing(step, t);
  }
  sec(v) { return typeof v === 'number' ? v : v?.[this.lang ?? this.world.lang] ?? v?.en ?? 0; }
  /** No blink on the great words. */
  awake(t) { let k = 0; const { at, act } = this.step; if (at) for (const v of [at.name, at.fine, at.laugh, at.bye]) if (v !== undefined) k = Math.max(k, during(t, this.sec(v) - 0.25, this.sec(v) + (act === 'fine' ? 1.1 : 1.6), 0.2)); for (const l of this.step.lines ?? []) k = Math.max(k, during(t, l.from - 0.3, l.to + 0.5, 0.2)); return k; }

  /** Put one where the way says, each foot on its own spot, and let the body run with it. */
  go(w, p) {
    const who = this.both[w], g = who.group, c = Math.cos(p.turn), s = Math.sin(p.turn); g.position.set(p.x, p.y, p.z); g.rotation.set(0, p.turn, 0); this.gone ??= []; this.gone[w] = p; p.feet.forEach((f, i) => { const dx = f.x - p.x, dz = f.z - p.z, to = who.feet[i]; to.x = dx * c - dz * s - (i ? 1 : -1) * who.hipWide; to.z = dx * s + dz * c; to.y = f.y - p.y; to.tip = f.tip; });
    const m = p.much; if (m > 0) {
      const swing = (p.beat % 2 ? 1 : -1) * Math.cos(Math.PI * p.k), up = Math.sin(Math.PI * p.k), run = clamp01((p.fast - 0.5) / 1.1), rel = p.way - p.turn, fore = Math.cos(rel), aside = Math.sin(rel);
      who.hips.position.y += (-0.03 + 0.034 * up) * m; who.body.rotation.x += (0.05 + 0.11 * run) * m * Math.max(0.25, fore); who.body.rotation.z -= 0.09 * run * m * aside; who.body.rotation.y += 0.12 * swing * m; who.head.rotation.y -= 0.08 * swing * m; who.body.rotation.z += 0.03 * swing * m;
      for (const arm of who.arms) { arm.shoulder.rotation.x += arm.s * swing * (0.45 + 0.3 * run) * m; arm.elbow.rotation.x -= (0.35 + 0.65 * run) * m; arm.shoulder.rotation.z += arm.s * 0.1 * m; }
    }
    // Nobody's arms hang like a doll's.
    const loose = 1 - m; if (loose > 0.01) for (const i of [0, 1]) { const q = i ? 1 : -1, b = Math.sin(this.clock * 4.19 + w * 0.8 + i * 1.7); palmTo(who, i, q * (who.wide + 0.1 + 0.012 * b), who.torso * 0.28 + 0.014 * b, 0.075 + 0.014 * Math.sin(this.clock * 2.1 + i * 2 + w), [q * 0.34, -0.72, 0.6], [-q * 0.75, -0.25, -0.1], { much: loose * 0.9, hold: 'soft' }); }
    if (p.hop) this.leap(w, p.air, clamp01(p.hop / 0.2)); this.sway(w, 1 - m);
  }
  /** Standing they are never still: the weight goes from foot to foot in the time of the song. */
  sway(w, e) { if (e <= 0.01) return; const who = this.both[w], o = (this.clock * Math.PI) / 0.75 / 2 + w * 0.5, s = Math.sin(o) * e; who.hips.position.x += 0.017 * s; who.hips.position.y -= 0.01 * (0.5 - 0.5 * Math.cos(o * 2)) * e; who.body.rotation.z -= 0.04 * s; who.body.rotation.y += 0.05 * Math.sin(o + 0.6) * e; who.head.rotation.z -= 0.03 * s; }
  /** How the body is in a leap, `k` from the push to the landing. */
  leap(w, k, big = 1) { const who = this.both[w], up = Math.sin(Math.PI * k) * big; who.body.rotation.x += 0.16 * (1 - 2 * k) * big; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.18), who.torso * 1.12, 0.1, [s * 0.75, 0.7, 0.15], [0, 0.1, 1], { much: up * 0.9, hold: 'open' }); } }
  /** Up from the ground so that both feet land at second `land`. */
  jump(w, t, land, high = 0.12, over = 0.42, much = 1) {
    const who = this.both[w], k = (t - land + over) / over, down = during(t, land - over - 0.18, land - over + 0.06, 0.1) + 0.9 * during(t, land - 0.02, land + 0.3, 0.11); if (down > 0) squash(who, down * much); if (k <= 0 || k >= 1) return; who.group.position.y += 4 * high * k * (1 - k); who.feet.forEach((f, i) => { f.y += 0.055 * Math.sin(Math.PI * k) * (high / 0.12); f.tip += 0.45 * Math.sin(Math.PI * k) * (1 - k); f.z -= (0.03 + 0.02 * i) * Math.sin(Math.PI * k); });
  }

  /* ---------------------------------------------------------- eyes -- */

  /** Targets: 'other', 'child', or a place of the set. `list` is [target, weight]; the rest goes out over the land. */
  gaze(w, list = [], head = 0.86) {
    const who = this.both[w], o = this.both[1 - w].group.position, h = who.group.position, c = this.clock, { off } = this, sunk = this.low ?? [0, 0], at = [h.x + off.x, h.y + who.eyesHigh - sunk[w] + off.y, h.z + off.z];
    const way = (x, y, z) => { const dx = x - at[0], dy = y - at[1], dz = z - at[2]; return [Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz))]; }; let [turn, up] = way(0.5 * Math.sin(c * 0.5 + w * 2), 1.5 + 0.3 * Math.sin(c * 0.37 + w), 0.6);
    for (const [what, e] of list) { if (e <= 0) continue; const [a, b] = way(...(what === 'other' ? [o.x + off.x, o.y + this.both[1 - w].eyesHigh - sunk[1 - w] + off.y, o.z + off.z + 0.1] : what === 'child' ? [0, 1.24, 0.2] : [what[0] + off.x, what[1] + off.y, what[2] + off.z])), k = clamp01(e); turn += Math.atan2(Math.sin(a - turn), Math.cos(a - turn)) * k; up = mix(up, b, k); }
    // The head never goes so low that the face is lost: the eyes go the rest of the way.
    const put = (a) => [at[0] + Math.sin(turn) * Math.cos(a) * 2, at[1] + Math.sin(a) * 2, at[2] + Math.cos(turn) * Math.cos(a) * 2]; faceTo(who, ...put(clamp(up, -0.16, 0.5)), head, 0); who.head.rotation.x -= 0.75 * Math.max(0, who.body.rotation.x); this.show(w, this.free[w]); glance(who, ...put(up), 1);
  }
  /** However far one looks aside, the face stays to be read: the head turns no more than some 32 degrees from the child, and the eyes go the rest. */
  show(w, most = 0.52) {
    const who = this.both[w], g = who.group, to = Math.atan2(-this.off.x - g.position.x, 0.22 - g.position.z - this.off.z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), base = g.rotation.y + who.hips.rotation.y + who.body.rotation.y, d = wrap(base + who.head.rotation.y - to), over = Math.abs(d) - most;
    if (over > 0) who.head.rotation.y = clamp(wrap(to + Math.sign(d) * (most + 0.05 * Math.tanh(over * 3)) - base), -1.15, 1.15);
  }
  laugh(w, e = 1) { if (e > 0.35) look(this.both[w], 'open', 'laugh'); }
  /** The shoulders shake in a laugh. */
  shake(w, t, e) { if (e <= 0) return; const who = this.both[w]; who.body.position.y += 0.006 * Math.sin(t * 21 + w) * e; who.body.rotation.x += 0.02 * Math.sin(t * 10.5 + w) * e; who.head.rotation.x -= 0.07 * e; }
  /** The mouth of who sings, opened by the notes. */
  sing(step, t) {
    let k = 0, n = 0; (step.notes ?? []).forEach(([from, to, much], j) => { if (t > from - 0.08 && t < to + 0.06) { const v = much * after(t, from - 0.05, 0.1) * (1 - after(t, to - 0.09, 0.12)); if (v > k) { k = v; n = j; } } }); if (k <= 0.03) return;
    for (const w of [0, 1]) { const f = this.both[w].face.want, m = k * (w ? 0.95 : 1), round = [0.2, 0.2, 0.9, 0.35][n % 4]; f.top = mix(-0.07, -0.045, m); f.bottom = mix(0.03, -0.085, m); f.out = mix(0.06, -0.06, round * m); f.up = 0.06; f.jaw = 0.62 * m; f.cheek = 0.5; }
  }

  /* --------------------------------------------------------- hands -- */

  /** A palm at a place of the set. */
  hand(w, i, [x, y, z], f, n, how) { palmAt(this.both[w], i, x + this.off.x, y + this.off.y, z + this.off.z, f, n, how); }
  /** Where a palm is, as the set counts. */
  palmOf(w, i, out = this.at, off = 0.012, along = 0.4) { gripOf(this.both[w], i, out, off, along); return out.sub(this.off); }
  hurrah(w, i, t, e) { if (e <= 0) return; const who = this.both[w], s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.2 + 0.03 * Math.sin(t * 9 + i)), who.torso * 1.36, 0.09, [s * 0.5, 1, 0.1], [0, 0.05, 1], { much: e, hold: 'open' }); }
  clap(w, t, e, high = 0.8) { if (e <= 0) return; const who = this.both[w], gap = 0.012 + 0.085 * Math.abs(Math.sin((t / 0.375) * Math.PI)); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * gap, who.torso * high, who.front + 0.17, [-s * 0.12, 1, 0.42], [-s, 0, 0.05], { much: e, hold: 'flat' }); } }
  /** One finger at a place of the set. */
  point(w, i, to, e) { if (e <= 0) return; const who = this.both[w], o = who.arms[i].shoulder.position, r = who.reach * 0.95; who.body.updateWorldMatrix(true, false); P.set(to[0] + this.off.x, to[1] + this.off.y, to[2] + this.off.z); who.body.worldToLocal(P); P.sub(o).normalize(); P.z = Math.max(P.z, 0.12); P.normalize(); armTo(who, i, o.x + P.x * r, o.y + P.y * r, o.z + P.z * r, e); fingers(who, i, 'one', e); }
  /** A hand on the hip, the elbow out. */
  hip(w, i, e) { if (e <= 0) return; const who = this.both[w], s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.02), who.torso * 0.16, 0.055, [-s * 0.75, -0.35, 0.5], [-s * 0.7, 0, -0.5], { much: e, hold: 'soft' }); }
  /** Their inner hands in each other: Jack's `a`, Jill's `b`. */
  hold(a, b, e, swing = 0) {
    if (e <= 0) return; const [p, q] = this.both.map((k, w) => { const s = (w ? b : a) ? 1 : -1, y = k.group.rotation.y; return D.clone().set(k.group.position.x + Math.cos(y) * s * k.wide, k.group.position.y + k.leg + k.torso * 0.82, k.group.position.z - Math.sin(y) * s * k.wide); }), far = Math.hypot(p.x - q.x, p.z - q.z), low = Math.sqrt(Math.max(0.01, 0.375 ** 2 - Math.min(0.37, far / 2) ** 2)), at = [(p.x + q.x) / 2, (p.y + q.y) / 2 - low * 0.92 + 0.05 * Math.abs(swing), (p.z + q.z) / 2 + 0.07 * swing + 0.02];
    for (const w of [0, 1]) { const who = this.both[w], y = who.group.rotation.y, from = w ? q : p, dx = at[0] - from.x, dy = at[1] - from.y, dz = at[2] - from.z, f = [dx * Math.cos(y) - dz * Math.sin(y), dy, dx * Math.sin(y) + dz * Math.cos(y)], s = (w ? b : a) ? 1 : -1; this.hand(w, w ? b : a, at, f, [w ? 0.2 * s : -0.2 * s, 0.1, w ? 1 : -1], { much: e, hold: 'grab', along: 0.5 }); }
  }
  nudge(w, t, e) { if (e <= 0) return; const s = w ? -1 : 1, k = Math.sin(t * 7) * 0.3 + 0.7; for (const n of [0, 1]) { const who = this.both[n], much = e * k * (n === w ? 1 : -0.55); who.body.rotation.z += s * 0.12 * much; who.head.rotation.z += s * 0.05 * much; } }

  /** After the legs have been bent: the tails of the kurta lie on the thighs. */
  cloth() {
    const who = this.both[0], sat = this.sits?.[0] ?? 0; let fore = 0, back = 0; for (const leg of who.legs) { D.set(0, -1, 0).applyQuaternion(leg.quaternion); if (sat < 0.5) D.applyQuaternion(who.hips.quaternion); else D.applyQuaternion(QB.copy(who.body.quaternion).invert()); const a = Math.atan2(D.z, -D.y); fore = Math.max(fore, a); back = Math.max(back, -a); } const lean = sat < 0.5 ? who.body.rotation.x : 0; this.tails.front.g.rotation.x = -clamp(fore * 0.95 + 0.03, 0, sat < 0.5 ? 1.35 : 1.7) - lean * 0.7 + 0.2 * who.swing.rotation.x; this.tails.back.g.rotation.x = clamp(back * 0.85, 0, 1.0) - lean * 0.5 + 0.25 * who.swing.rotation.x; this.tails.front.g.rotation.z = this.tails.back.g.rotation.z = 0.5 * who.swing.rotation.z;
    // When he sits, the front one would stand up like a hoop: he has it under him, it draws in beneath the shirt.
    const under = Math.max(smooth((sat - 0.25) / 0.6), smooth((fore - 1.3) / 0.3)); this.tails.front.m.scale.set(1 - 0.22 * under, 1 - 0.62 * under, 1 - 0.45 * under);
  }

  things() { return {}; }
  do_wait(step, t) { this.play(t, [1, 1]); }

  /**
   * Between the acts each has a round of small doings of his or her own, never the same as the other's at the same time.
   * `e`: how free each is; `arms`: which of the arms are free.
   */
  play(t, e, arms = [[0, 1], [0, 1]]) {
    const c = this.clock; for (const w of [0, 1]) {
      const free = e[w]; look(this.both[w], 'open', 'smile'); if (free <= 0.01) continue; const who = this.both[w], long = 2.6, at = c / long + w * 0.47, n = Math.floor(at), k = (at - n) * long, a = free * during(k, 0.05, 2.5, 0.38), what = (w ? [0, 3, 1, 4, 2, 5] : [2, 4, 5, 0, 3, 1])[((n % 6) + 6) % 6], A = arms[w], o = A.includes(w ? 1 : 0) ? (w ? 1 : 0) : A[0], both = A.length > 1, s = o ? 1 : -1;
      this.looks[w].push(['child', [0, 2, 3, 5].includes(what) ? a : 0.25 * free], ['other', [1, 4].includes(what) ? a * 0.85 : 0]); if (o === undefined) continue;
      if (what === 0) wave(who, o, k, a); if (what === 1) { if (both) this.clap(w, t, a); who.head.rotation.z += 0.08 * Math.sin(k * 5.2) * a; }
      if (what === 2) { for (const i of A) this.hurrah(w, i, t, a); this.jump(w, k, 0.95, 0.09 * a, 0.36, a); this.jump(w, k, 1.6, 0.075 * a, 0.36, a); } if (what === 3) { for (const i of A) this.hip(w, i, a); who.hips.position.x += 0.03 * Math.sin(k * 4.4) * a; who.head.rotation.z -= 0.07 * Math.sin(k * 4.4) * a; }
      if (what === 4) this.nudge(w, k, a); if (what === 5) { palmTo(who, o, s * 0.2, who.torso * 0.9, 0.3, [s * 0.2, 0.7, 0.8], [0, 0.6, 0.6], { much: a, hold: 'give' }); who.head.rotation.z += 0.1 * s * a; who.hips.position.y -= 0.02 * Math.abs(Math.sin(k * 5)) * a; } if (a > 0.3 && [0, 2, 4].includes(what)) this.laugh(w);
    }
  }
}
export { some };
