/**
 * The letters of "Blends" (kaanch.js) as a pure sum of the seconds of a step: where each piece of glass stands, how it glows, when two melt, how the pair becomes the beginning of its word.
 *
 * `T`: [first letter, second letter, blend, blend again, word, last word], the seconds of one language. Two letters stand apart; each glows at its own name; they glide to each other
 * and touch at the blend; there they grow into one piece and one light runs through both. For the word the pair goes up to the beam while the other letters come down beside it: all
 * arrive together, so that no half word ever stands still. Registers nothing.
 */
import { AT } from './kaanch-ghar.js';
import { Chamak, HUE } from './kaanch-sheesha.js';
import { after, clamp01, during, mix, numbers, quiet, smooth } from './kaanch-log.js';

/** How far apart the two stand first, in heights of a letter. */
const APART = 0.40;
const spring = (q, fast = 13, die = 12) => (q <= 0 ? 0 : 1 - Math.exp(-q * die) * Math.cos(q * fast));

/** The seconds of one step, worked out once. */
export function times(T, long) {
  const [l1, l2, b1, b2, w1, w2] = T, go = Math.min(l2 + 0.36, b1 - 0.42), up = Math.max(b1 + 0.22, Math.min(b2 + 0.16, w1 - 0.55)), there = Math.max(w1 - 0.02, up + 0.30), free = Math.max(w1, w2) + 1.5; return { l1, l2, b1, b2, w1, w2, go, up, there, free, alone: long - 1.5, long };
}

export class Akshar {
  constructor(on, sheesha, words) {
    this.group = new THREE.Group(); on.add(this.group); this.of = sheesha; this.words = words; this.light = new Chamak(this.group, sheesha); this.bits = new Map(); this.ring = this.makeRing(); this.group.add(this.ring);
  }
  get done() { return Boolean(this.of.done); }
  makeRing() { this.ringMap = numbers(128, 128, (u, v) => { const r = Math.hypot(u - 0.5, v - 0.5) * 2, k = Math.exp(-(((r - 0.82) / 0.055) ** 2)) + 0.35 * Math.exp(-(((r - 0.74) / 0.13) ** 2)); return [1, 1, 1, k * (1 - smooth((r - 0.9) / 0.1))]; }); const m = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.ringMap, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }))); m.renderOrder = 6; m.visible = false; return m; }
  bit(key, what, kind, clear) { let m = this.bits.get(key); if (!m) { m = this.of.piece(what, kind, clear); this.group.add(m); this.bits.set(key, m); } return m; }
  /** How far the next letter stands from the one before, so that the room between them looks the same everywhere: a mean of all rows, never nearer than a hair. */
  room(a, b) { const A = this.of.sides[a].to, B = this.of.sides[b].from, most = 0.26; let o = 0; for (; o < 2; o += 0.01) { let sum = 0, least = 9; for (let r = 0; r < A.length; r += 1) { const g = A[r] === null || B[r] === null ? 9 : o + B[r] - A[r]; sum += Math.min(most, Math.max(0, g)); least = Math.min(least, g); } if (least > 0.05 && sum / A.length > 0.125) break; } return o; }
  /** Every piece there will ever be, so that nothing has to be made while the lesson runs. */
  ready() { if (this.all || !this.done) return; this.all = true; for (const w of this.words) { const p = w.slice(0, 2); this.bit(p, p); this.bit(`${p}0`, p[0], 'fine'); this.bit(`${p}1`, p[1], 'fine'); this.bit(`${p}~`, p, 'light'); if (p === 'SN' || p === 'TR') for (const i of [0, 1]) this.bit(`${p}~${i}`, p[i], 'light'); /* smaller ones for boards, for the snake and the wagon */ [...w.slice(2)].forEach((c, i) => this.bit(`${w}${i}`, c, 'light', true)); } this.layout = Object.fromEntries(this.words.map((w) => { const h = this.of.head, p = h.pairs[w.slice(0, 2)], at = []; let x = p.x; for (let i = 2; i < w.length; i += 1) { x += this.room(w[i - 1], w[i]); at.push(x); } const wide = w.length > 2 ? x + h.letters[w.at(-1)].wide : p.wide; return [w, { at, wide, pair: p }]; })); }
  /**
   * The glass of one word at second `t`. Gives what stands where: { parts: [{ key, x, y, z, size, melt, glow, glowB, beam, press, dim }], ... }. `free`: how the free seconds go:
   * { apart: 0..1, joined: seconds since they came together again }.
   */
  plan(w, t, K, free = null) {
    const L = this.layout[w], p = w.slice(0, 2), C = AT.letters.cap, wide = L.pair.wide, y = AT.letters.y, z = AT.letters.z, seg = [], word = AT.word.cap * Math.min(1, 2.16 / (L.wide * AT.word.cap)), up = smooth((t - K.up) / (K.there - K.up)), less = smooth(up * 1.5), /* it grows small faster than it goes up, so that it stays in the picture */ size = mix(C, word, less), x0 = mix(-wide * C / 2, -L.wide * word / 2, up), Y = mix(y, AT.beam.y, smooth(up * 1.3)) + 0.13 * Math.sin(Math.PI * up), Z = mix(z + 0.10 * smooth(up * 3), AT.beam.z, smooth((up - 0.66) / 0.3)); /* first up before the beam, then back onto it */
    const born = [0, 1].map((i) => clamp01(spring(t + 0.10 - i * 0.05, 9, 12))), near = smooth((t - K.go) / (K.b1 - K.go)) ** 1.25, gap = APART * (1 - near), melt = smooth((t - K.b1) / 0.5), q = t - K.b1, press = q > 0 ? 1.0 * Math.exp(-q * 5.0) * Math.cos(q * 13) : 0;
    const name = [during(t, K.l1 - 0.06, K.l1 + 0.56, 0.12, 0.3), during(t, K.l2 - 0.06, K.l2 + 0.56, 0.12, 0.3)], hum = 0.9 * during(t, K.b1 - 0.05, K.b1 + 0.6, 0.12, 0.35) + 0.75 * during(t, K.b2 - 0.05, K.b2 + 0.45, 0.12, 0.3), say = 0.8 * during(t, K.w1 - 0.04, K.w1 + 0.5, 0.12, 0.3) + 0.6 * during(t, K.w2 - 0.04, K.w2 + 0.5, 0.12, 0.3), calm = 0.12, hop = [0, 1].map((i) => 0.05 * Math.sin(Math.PI * clamp01((t - (i ? K.l2 : K.l1) + 0.03) / 0.34)) + 0.045 * Math.sin(Math.PI * clamp01((t - K.b2 + 0.02) / 0.3)) * (K.b2 > K.b1 + 0.25 ? 1 : 0));
    const beamAt = (a, long) => { const k = (t - a) / long; return k > 0 && k < 1 ? [mix(-0.25, wide + 0.25, k), 0.13, Math.sin(Math.PI * k) ** 0.6] : null; }, B = beamAt(K.b1 + 0.02, 0.62) ?? (K.b2 > K.b1 + 0.5 ? beamAt(K.b2, 0.5) : null) ?? beamAt(K.w2, 0.5), beam = B ?? [0, 1, 0], split = free?.apart ?? 0, back = free && free.joined >= 0 ? free.joined : null, again = back === null ? 0 : Math.exp(-back * 5) * Math.cos(back * 13);
    if (q < 0 || split > 0.002) { const g = split > 0.002 ? split * 0.17 : gap, glow = split > 0.002 ? 0.55 + 0.25 * Math.sin(t * 3.4) : 0; const own = split > 0.002 ? [1, 1] : born; seg.push({ key: `${p}0`, ch: p[0], x: x0 - (g / 2) * size, y: Y + hop[0] * size, z: Z, size: size * own[0], glow: calm + name[0] + glow + (free?.lit?.[0] ?? 0), beam: [0, 1, 0] }, { key: `${p}1`, ch: p[1], x: x0 + (L.pair.x + g / 2) * size, y: Y + hop[1] * size, z: Z, size: size * own[1], glow: calm + name[1] + glow + (free?.lit?.[1] ?? 0), beam: [0, 1, 0] }); }
    else { const lit = calm + 0.30 * up + hum + say + (back === null ? 0 : 0.8 * Math.exp(-back * 2.2)); const run = back !== null && back < 0.6 ? [mix(-0.25, wide + 0.25, back / 0.6), 0.15, Math.sin((Math.PI * back) / 0.6)] : beam; seg.push({ key: p, ch: p, x: x0, y: Y + hop[0] * size, z: Z, size, melt: back === null ? melt : smooth(back / 0.4), glow: lit, glowB: lit, beam: run, press: [press + again, L.pair.x + 0.0, 0] }); }
    const last = K.there + 0.02, n = w.length - 2; for (let i = 0; i < n; i += 1) { const a = clamp01((t - (last - 0.36 + i * (0.10 / Math.max(1, n - 1)))) / 0.28); if (a <= 0) continue; const e = 1 - (1 - a) ** 3, land = t - last, lift = 0; seg.push({ key: `${w}${i}`, ch: w[i + 2], clear: true, x: -L.wide * word / 2 + (L.at[i] + lift) * word + (1 - e) * 0.5, y: AT.beam.y + (1 - e) * 0.34 + 0.02 * Math.exp(-Math.max(0, land) * 9) * Math.abs(Math.sin(Math.max(0, land) * 16)), z: AT.beam.z, index: i, size: word * (0.35 + 0.65 * e), glow: 0.22 + 0.55 * say, beam: [0, 1, 0] }); }
    return { parts: seg, mid: [x0 + (L.pair.x) * size, Y + 0.5 * size, Z + 0.2], up, word, wide: L.wide, x0, size, hum, melt, pair: p, big: 1 - up };
  }
  /** Lays a plan (or several) on the pieces. */
  show(plans, clock, dim = 1) {
    this.of.beat.value = clock; for (const m of this.bits.values()) m.visible = false; const spots = [];
    for (const pl of plans) for (const s of pl.parts) { const m = this.bits.get(s.key); if (!m || s.size < 0.004) continue; m.visible = true; m.position.set(s.x, s.y, s.z); m.scale.setScalar(s.size); m.rotation.y = s.turn ?? 0; const u = m.material.uniforms; u.melt.value = s.ch.length > 1 ? s.melt : 0; u.glow.value = s.glow; u.glowB.value = s.glowB ?? s.glow; u.beam.value.set(s.beam[0], s.beam[1], 0, s.beam[2]); u.press.value.set(...(s.press ?? [0, 0, 0])); u.dim.value = (s.dim ?? 1) * dim; if (!s.clear) u.small.value = 1.1 * (1 - clamp01((s.size / AT.letters.cap - 0.45) / 0.4)); if (!s.clear && s.size > 0.6 * AT.letters.cap && pl.big > 0.3) for (const [i, ch] of [...s.ch].entries()) spots.push({ ch, x: s.x + (i ? this.of.head.pairs[s.ch].x * s.size : 0), y: AT.bench.y, z: s.z + 0.12 * s.size, size: s.size, k: (0.42 + 0.75 * Math.min(1.2, s.glow)) * smooth((pl.big - 0.3) / 0.5) * (1 - clamp01((s.y - AT.bench.y) * 1.5)), long: 0.52, lean: (i ? 0.10 : 0.02) }); }
    this.light.show(spots);
  }
  /** The soft ring when two have melted: `q` seconds since. */
  rings(q, at, size, hue = '#ffe2b0') { const r = this.ring, k = q / 0.75; r.visible = q > 0 && k < 1; if (!r.visible) return; r.position.set(at[0], at[1], at[2] + 0.12); r.scale.setScalar(size * (0.5 + 1.5 * (1 - (1 - k) ** 2))); r.material.opacity = 0.55 * (1 - k) ** 1.4; r.material.color.set(hue); }
  remove() { this.light.remove(); this.ring.geometry.dispose(); this.ring.material.dispose(); this.ringMap.dispose(); this.group.removeFromParent(); void HUE; }
}
