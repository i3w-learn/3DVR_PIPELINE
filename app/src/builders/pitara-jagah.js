/**
 * Puts the toys of "My toys" (pitara.js) where the second wants them, as the acts say it (`state.put`: place, turn, and what a thing does there): the blocks, the
 * teddy, the doll and her cap, the drum and its sticks, the balloon and the kite with their strings. What is not named is in the chest, where only the teddy and
 * the doll look over the edge; the way between two places is a small arc, so nothing slides through a wall or the floor. Registers nothing.
 */
import { CHILD, inChest } from './pitara-acts.js';
import { TED, WAITING } from './pitara-aage.js';
import { Dori, KITE, slack } from './pitara-hawa.js';
import { DRUM } from './pitara-lakdi.js';
import { Form, WOOD, dark } from './pitara-maal.js';
import { TAU, V, clamp01, mix, shady, smooth, some, tint, way } from './pitara-stuff.js';

const E = new THREE.Euler(), quat = (x, y, z) => new THREE.Quaternion().setFromEuler(E.set(x, y, z)), Y = V(0, 1, 0), A = V(), B = V(), Q = new THREE.Quaternion(), NONE = new THREE.Quaternion();
/** From one place to another in a small arc. */
export const flowAt = (a, b, k) => { const far = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); return [mix(a[0], b[0], k), mix(a[1], b[1], k) + Math.min(0.2, far * 0.35) * Math.sin(Math.PI * k), mix(a[2], b[2], k)]; };
/** Home into the chest: high over whoever sits before it. */
export const homeAt = (a, b, k) => way(smooth(k), [[0, ...a], [0.5, a[0] * 0.45 + b[0] * 0.55, Math.max(a[1], 0.44), a[2] * 0.45 + b[2] * 0.55], [1, ...b]]);
/** A thing that rests throws only the soft dark under it, no shadow of the sun: that is drawn for what plays. */
export const casts = (o, yes) => { if (o.userData.casts === yes) return; o.userData.casts = yes; o.traverse((m) => { if (m.isMesh && m.userData.castShadow !== false) m.castShadow = yes; }); };
/** Where in the chest each of them comes from. */
const HOMES = { block0: [0.02, 0.09, 0], block1: [0.05, 0.10, 0], block2: [0.08, 0.10, 0], block3: [0.10, 0.09, 0], block4: [0.06, 0.08, 0], drum: [0.115, 0.045, 0], cap: [0.12, 0.17, 0.02], spool: [0.1, 0.1, 0] };

/** The kite's long tail: a paper ribbon with bows, laid along a way of its own in each picture. */
class Dum {
  constructor(on, soft) {
    const N = this.n = 22, P = 2 * (N + 1) + 6 * 6, g = this.g = new THREE.BufferGeometry(), I = [], c = [], bows = this.bows = [4, 7, 10, 13, 16, 19], hues = ['#e23a6e', '#f2b32c', '#1f8a45', '#1b5fb4', '#e23a6e', '#f2b32c'].map((h) => tint(h)), pale = tint('#f6c23c');
    for (let i = 0; i <= N; i += 1) for (let s = 0; s < 2; s += 1) c.push(...pale); for (let i = 0; i < N; i += 1) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } for (let b = 0; b < bows.length; b += 1) { const o = 2 * (N + 1) + b * 6; for (let q = 0; q < 6; q += 1) c.push(...hues[b].map((v) => v * (q % 3 ? 1.1 : 0.7))); I.push(o, o + 1, o + 2, o + 3, o + 4, o + 5); }
    for (const [n, s] of [['position', 3], ['normal', 3], ['grain', 2]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(P * s), s).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(c), 3)); g.setAttribute('trait', new THREE.BufferAttribute(Float32Array.from({ length: P * 4 }, (_, i) => [0.62, 0, 0.5, 0][i % 4]), 4)); g.setIndex(I); this.mesh = shady(new THREE.Mesh(g, soft), false, false); this.mesh.frustumCulled = false; on.add(this.mesh);
  }
  /** `from`: where it is fast; `gust`: how much wind there is; `floor`: how low it may hang; `clock`. */
  lay(from, gust, clock, floor = 0.012) {
    const { n, g } = this, p = g.getAttribute('position'), m = g.getAttribute('normal'), W = 0.011, step = 0.034, at = [...from], w = smooth(gust), side = [], places = []; let lies = 0;
    for (let i = 0; i <= n; i += 1) {
      const k = i / n, a = clock * 5.2 - i * 0.55, d = [0.55 * w * Math.sin(a) * (0.35 + k) + 0.05 * Math.sin(clock * 1.7 - i * 0.3), -1, -0.30 * w + 0.28 * w * Math.sin(a * 0.8 + 1)]; if (at[1] <= floor + 1e-4) lies += 1; if (lies) { d[0] = 0.75 + 0.3 * Math.sin(i * 0.7); d[2] = 0.65 * Math.cos(i * 0.55 + 0.6); d[1] = 0; } const l = Math.hypot(...d); places.push([...at]); side.push(lies ? [-d[2] / l, 0, d[0] / l] : [d[1] / -l, d[0] / l, 0.35 * Math.sin(a + 0.8) * w]); for (let q = 0; q < 3; q += 1) at[q] += (d[q] / l) * step; at[1] = Math.max(floor, at[1]);
    }
    const set = (o, [x, y, z], s) => { p.setXYZ(o, x, y, z); m.setXYZ(o, s[1] * 0.2, lies > 3 ? 0.9 : 0.25, lies > 3 ? 0.3 : 0.95); }; for (let i = 0; i <= n; i += 1) for (const q of [0, 1]) { const e = q ? W : -W; set(i * 2 + q, places[i].map((v, c) => v + side[i][c] * e), side[i]); }
    this.bows.forEach((i, b) => { const o = 2 * (n + 1) + b * 6, c = places[i], s = side[i], d = places[Math.min(n, i + 1)].map((v, q) => (v - c[q]) / step), flap = 0.012 * w * Math.sin(clock * 11 + b * 2), wing = (e, u) => c.map((v, q) => v + s[q] * e * 0.050 + d[q] * u * 0.020 + (q === 2 ? flap * e : 0)); set(o, c, s); set(o + 1, wing(1, -1), s); set(o + 2, wing(1, 1), s); set(o + 3, c, s); set(o + 4, wing(-1, 1), s); set(o + 5, wing(-1, -1), s); }); p.needsUpdate = m.needsUpdate = true;
  }
  remove() { this.g.dispose(); }
}

export class Jagah {
  /** @param {object} p the toys as pitara.js made them */
  constructor(p) {
    this.p = p; p.teddy.group.visible = true; p.teddy.group.scale.setScalar(TED); this.thread = new Dori(p.set, p.stuff, { long: 26, wide: 0.0014, color: '#c2356c' }); this.tail = new Dum(p.set, p.soft);
    const f = new Form(0.75); f.egg([0, 0, 0], [0.0125, 0.0105, 0.0125], { kind: WOOD, trait: [0.3, 0, 0], color: tint('#d9702e'), rows: 7, across: 12, on: (u, v) => [u * 0.1, v * 0.1] }); this.bead = f.mesh(p.stuff, false); p.set.add(this.bead);
  }
  /** Teddy and doll in the chest: they look over its edge as soon as it is open. */
  peeks(name, s) {
    const { acts } = this.p, bear = name === 'teddy', up = smooth(clamp01((s.peek ?? 0) * 1.35 - (bear ? 0 : 0.17))), c = s.clock, nod = 0.006 * Math.sin(c * 1.7 + (bear ? 0 : 2.1)); return bear ? { at: inChest(acts.chestAt(name, s.i), mix(-0.20, 0.055, up) + nod, -0.02), q: quat(0, 0.18 + 0.05 * Math.sin(c * 0.9), 0.03 * Math.sin(c * 1.3)), inside: 1, hid: up < 0.02 } : { at: inChest(acts.chestAt(name, s.i), mix(-0.20, 0.045, up) + nod, -0.055), q: quat(0, -0.04 + 0.05 * Math.sin(c * 0.8 + 1), 0.03 * Math.sin(c * 1.1 + 2)), inside: 1, hid: up < 0.02 };
  }
  of(name, s) {
    const g = s.put[name]; if (g) return g; if (name === 'teddy' || name === 'doll') return this.peeks(name, s); if (name === 'cap' && s.capOn > 0) { const d = this.of('doll', s); return { ...this.p.acts.capWorn(d.at, d.q, d.sit ?? 0), on: 1 }; } return { at: inChest(...(HOMES[name] ?? [0, 0.1, 0])), q: NONE, hid: true };
  }
  /** Where a thing is now, out of where it was: null when it is not to be seen. */
  now(name, was, now, k) { const b = this.of(name, now), a = was ? this.of(name, was) : null; if (!a || k >= 1) return b.hid ? null : b; if (a.hid && b.hid) return null; const out = { ...b, at: b.hid ? homeAt(a.at, b.at, k) : flowAt(a.at, b.at, k), q: Q.copy(a.q).slerp(b.q, k).clone(), hid: false, inside: a.inside && b.inside, sit: mix(a.sit ?? 0, b.sit ?? 0, k), gust: mix(a.gust ?? 0, b.gust ?? 0, k) }; if (a.press && !b.press) { out.press = [...a.press.slice(0, 3), a.press[3] * (1 - k)]; out.press2 = a.press2 && [...a.press2.slice(0, 3), a.press2[3] * (1 - k)]; out.squash = mix(a.squash ?? 0, 0, k); } return out; }
  put(o, w) { o.visible = !!w; if (w) { o.position.set(...w.at); o.quaternion.copy(w.q); } return w; }
  /** Everything. `was`: the last step going on, `k`: how far this one has taken over. */
  show(was, now, k) {
    const { p } = this, c = now.clock, at = (n) => this.p.bumped(n, this.now(n, was, now, k)), G = p.doll, T = p.teddy, D = p.drum;
    for (let n = 0; n < 5; n += 1) { const w = this.put(p.blocks[n], at(`block${n}`)); if (w && w.at[1] < 0.10 && n !== 1) dark(w.at[0], w.at[2], 0.095, 0.75, Math.max(0, w.at[1] - 0.066)); }
    { const w = this.put(T.group, at('teddy')); if (w) { casts(T.group, !w.inside); T.feel({ press: w.press, press2: w.press2, comb: w.comb, squash: w.squash ?? 0 }); T.fur.geometry.setDrawRange(0, T.one * (w.inside || now.i === 11 ? 3 : now.i > 7 ? 4 : 5)); if (!w.inside && w.at[1] < 0.2) dark(w.at[0], w.at[2] + 0.02, 0.135, 0.8, w.at[1]); } }
    { const w = this.put(G.group, at('doll')); if (w) { casts(G.group, !w.inside); G.show({ sit: w.sit ?? 0, sway: w.sway }); for (const l of G.legs) l.visible = !w.inside; if (!w.inside && w.at[1] < 0.2) dark(w.at[0], w.at[2] + 0.03 * (w.sit ?? 0), 0.105, 0.8, w.at[1]); } const h = at('cap'); this.put(G.cap, h); if (h) { casts(G.cap, true); if (h.on && w) { G.worn(G.cap.matrix); G.cap.matrix.decompose(G.cap.position, G.cap.quaternion, G.cap.scale); } } }
    { const w = this.put(D.group, at('drum')), s = now.sticks ?? was?.sticks; if (w) { D.beat(now.skin?.beats ?? [], now.skin?.ring ?? 0); if (w.at[1] < 0.2) dark(w.at[0], w.at[2], 0.185, 0.85, w.at[1]); } D.sticks.forEach((m, i) => { const q = s?.[i]; m.visible = !!(w && q); if (m.visible) this.stick(m, q, i, w, now.put.drum ?? was?.put.drum); }); }
    { const w = at('balloon'); this.put(p.balloon.group, w); if (w) this.string(w, was, now, k, c); }
    { const w = at('kite'); this.put(p.kite.group, w); this.put(p.spool, at('spool')); if (w) { p.kite.u.gust.value = w.gust ?? 0; A.set(0, -KITE.down - 0.012, -0.030).applyQuaternion(w.q); this.tail.lay([w.at[0] + A.x, Math.max(0.012, w.at[1] + A.y), w.at[2] + A.z], w.gust ?? 0, c, w.at[2] < -1.05 ? -0.01 : 0.014); if (w.at[1] < 0.5 && w.at[2] > -0.9) dark(w.at[0], w.at[2] - 0.03, 0.17, 0.5, Math.max(0, w.at[1] - 0.12)); this.line(w, now, c); } }
  }
  /** A stick lies on the skin, or goes out of a hand to the place its head is at. */
  stick(m, q, i, drum, own) {
    const shift = own ? [0, 1, 2].map((c) => drum.at[c] - own.at[c]) : [0, 0, 0], at = q.at.map((v, c) => v + shift[c]); if (!q.tip || q.lies >= 1) { m.position.set(...at); m.quaternion.copy(q.q); return; } const h = this.p.boy.palm(i, 0.011, 0.44); A.set(...q.tip).sub(B.set(...h)); const far = A.length(); A.divideScalar(far); Q.setFromUnitVectors(Y, A); /* the hand holds it so far from its end that the head just comes to its place */ B.addScaledVector(A, far - 0.157); const l = smooth(q.lies); m.position.set(...[B.x, B.y, B.z].map((v, c) => mix(v, at[c], l))); m.quaternion.copy(Q).slerp(q.q, l);
  }
  /** The string of the balloon: to where it is tied, into his left hand, or hanging free with its bead. */
  string(w, was, now, k, c) {
    const s = now.string ?? {}, a = [w.at[0], w.at[1] - 0.005, w.at[2]], wave = [0.018 * Math.sin(c * 1.3), 0.014 * Math.sin(c * 1.1 + 1)], hand = s.hand !== undefined ? this.p.boy.palm(s.hand, 0.0, 0.30) : null, o = s.over ?? 0, thrown = hand && s.tie && o > 0 /* he throws its loop over the knob */, end = thrown ? [mix(hand[0], s.tie[0], o), mix(hand[1], s.tie[1], o) + 0.10 * Math.sin(Math.PI * o), mix(hand[2], s.tie[2], o)] : hand ?? s.tie; this.p.string.lay(end ? this.held(a, end, wave, !!hand && !thrown) : this.free(a, c)); const L = this.last; this.bead.visible = !s.tie || (!!hand && o < 1); if (this.bead.visible) this.bead.position.set(...L); void was; void k;
  }
  /** It is longer than the way to the hand: it bends, and its end with the bead hangs out of the fist. */
  held(a, b, wave, hangs) { const far = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), sag = Math.max(0.01, 0.10 * (0.62 - Math.min(0.62, far))), rope = slack(a, b, sag, wave), end = 0.09; this.last = [b[0] + wave[0] * 0.6, b[1] - end, b[2] + 0.01]; if (!hangs) { this.last = b; return rope; } return (k) => (k < 0.8 ? rope(k / 0.8) : [b[0] + wave[0] * 0.6 * (k - 0.8) * 5, b[1] - end * (k - 0.8) * 5, b[2] + 0.01 * (k - 0.8) * 5]); }
  free(a, c) { const L = 0.56, at = (k) => { const y = a[1] - L * k, low = Math.max(0, 0.012 - y); return [a[0] + 0.030 * k * Math.sin(c * 2.1 - k * 4) + 0.055 * Math.sin(low * 17) + low * 0.12, Math.max(0.012, y), a[2] + 0.022 * k * Math.sin(c * 1.7 - k * 3) + 0.045 * (1 - Math.cos(low * 17))]; }; this.last = at(1); return at; }
  /** The kite's line: from the spool through his right hand up to the kite, tight when it flies; else a short loose end of it. */
  line(w, now, c) {
    A.set(0, 0, 0.074).applyQuaternion(w.q); const end = [w.at[0] + A.x, w.at[1] + A.y, w.at[2] + A.z], sp = this.p.spool.position, from = [sp.x, sp.y + 0.028, sp.z]; if (now.line) { const h = this.p.boy.palm(now.line.hand, 0.006, 0.66), n = 0.16, a = slack(from, h, 0.012), b = slack(h, end, 0.05, [0.02 * Math.sin(c * 2), 0]); this.thread.lay((k) => (k < n ? a(k / n) : b((k - n) / (1 - n)))); } else this.thread.lay(slack(from, end, Math.min(0.06, 0.4 * Math.max(0, Math.min(from[1], end[1]) - 0.004)), [0.03, 0.02]));
  }
  /** Grains of dust that hop on the skin at each stroke. */
  grains(sprites, now) { const d = now.dustHops, at = now.put.drum?.at; if (!d || !at) return; for (let j = 0; j < 14; j += 1) { const r = 0.105 * Math.sqrt(some(j, 31)), a = TAU * some(j + d.n * 3, 32), up = (0.45 + 0.55 * some(j + d.n, 33)) * 0.95 * d.hard, y = Math.max(0, up * d.t - 4.9 * d.t * d.t); if (d.t > 0.5) continue; const out = 1 + 0.5 * d.t; sprites.add(at[0] + Math.sin(a) * r * out, at[1] + DRUM.tall + 0.006 + y, at[2] + Math.cos(a) * r * out, 0.0105, 0.0105, j % 3 ? '#ffd35a' : '#fff0c0', 0.95 * (1 - smooth((d.t - 0.3) / 0.2)), 0); } }
  remove() { this.thread.remove(); this.tail.remove(); }
}
void CHILD; void WAITING;
