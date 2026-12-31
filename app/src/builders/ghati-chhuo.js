/**
 * What answers in the flower valley of "गिनती 1 से 20" (ghati.js) when a child touches it: each thing in two ways. The balls a ray meets, and what was
 * touched when, are those of phulwari-touch.js.
 *
 * The count is never made wrong by a touch. An open flower that is touched says which one it is: a small figure comes up under it for a second; touched
 * again it is shy, folds its petals halfway (never further: it stays open for the count) and opens again. The bud that glows opens at once when it is
 * touched, a little before its word: then all of the step runs ahead by that much (`ahead`), figure, name and fingers with it, and falls back into step later.
 * Hands that show a number go on showing it.
 */
import { Touch, hold, swing } from './phulwari-touch.js';
import { ROWS, high } from './ghati-dhara.js';
import { CLAP, JOY, WAVE, arms } from './ghati-natak.js';
import { LAP } from './ghati-gudiya.js';
import { Saman } from './ghati-saman.js';
import { TAU, blend, clamp01, pop, smooth } from './ghati-stuff.js';

/** Where the water is touched in the four places and before the whole slope: [aside, from the row]; before the first row there is none. */
const BROOK = [null, [2.52, -0.72], [1.95, -0.40], [-1.35, -0.60], [-1.35, -0.60]];

export class Chhuo extends Touch {
  constructor(el, play) {
    super(el); this.play = play; this.bud = null; const s = () => play.state, thing = (n, r, at) => this.add(n, r, (out) => { if (!play.now || !play.state) return false; const p = at(); if (!p) return false; out.set(p[0], p[1], p[2]); play.set.localToWorld(out); return true; });
    for (let q = 0; q < 20; q += 1) thing(`f${q + 1}`, 0.14, () => { const h = s().heads[q], row = Math.floor(q / 5); if (s().flowers[q].open < 0.5 || (s().place < 4 && row > s().place)) return null; this.things.get(`f${q + 1}`).r = Math.max(0.12, h.size * 0.92); return h.at; });
    thing('bud', 0.13, () => { const { hero, n } = s(); return n && play.now.t < play.word - 0.05 && s().flowers[hero].open < 0.5 ? s().heads[hero].at : null; });
    thing('bee', 0.105, () => s().bee.at); const g = () => play.girl; thing('head', 0.165, () => { const p = g().done && g().headIn(); return p ? [p.x, p.y, p.z] : null; }); thing('body', 0.19, () => { const p = s().girl.at; return [p[0], p[1] + 0.50, p[2] + 0.05]; });
    thing('brook', 0.17, () => { if (!BROOK[s().place]) return null; const r = Math.min(3, s().place), [x, z] = BROOK[s().place]; return [x, high(x, ROWS[r].z + z) + 0.05, ROWS[r].z + z]; }); thing('titli', 0.15, () => s().titli[0]?.at); thing('basket', 0.13, () => { const p = Saman.at(Math.min(3, s().place)); return [p[0], p[1] + 0.07, p[2]]; });
    thing('fall', 0.22, () => (s().place === 1 ? [2.24, ROWS[1].y + 0.62, ROWS[1].z - 0.42] : null)); thing('sun', 0.16, () => (s().place === 2 ? [1.42, ROWS[2].y + 1.60, ROWS[2].z - 0.30] : null)); thing('tree', 0.30, () => (s().place === 2 ? [1.95, ROWS[2].y + 1.62, ROWS[2].z - 0.35] : null));
    this.add('figure', 0.26, (out) => { const { ank } = play, f = play.state?.figure; if (!ank.done || !f?.n || f.k < 0.6) return false; ank.all[f.n - 1].getWorldPosition(out); return true; });
  }
  touched(thing) { const n = thing.list.length; super.touched(thing); if (thing.name === 'bee' && thing.list.length > n) this.play.sound('bee', 0.22); if (thing.name === 'bud' && thing.list.length > n && !this.bud) { const { i, t } = this.play.now, most = this.play.word - t - 0.16; if (most > 0.04) this.bud = { i, from: t, by: Math.min(0.55, most) }; } }
  fresh() { super.fresh(); this.bud = null; }
  /** How far step `i` runs ahead at its second `t`, because its bud was touched; `T`: its word. Never backwards. */
  ahead(i, t, T) { const b = this.bud; if (!b) return 0; if (b.i !== i || t < b.from - 0.05) { this.bud = null; return 0; } return b.by * smooth((t - b.from) / 0.36) * (1 - smooth((t - T - 1.9) / 2.6)); }
  /** Lay all answers on the state `s`; gives what is not part of it: small figures, splashes, wind, light. */
  answer(s) {
    const out = { small: [], splash: [], wind: 0, ray: 0, spray: 0, tip: 0, hop: 0, figure: null }, { girl: G, bee: B, titli: L } = s, F = G.face, own = (o, n, k) => { o[n] = Math.max(o[n] ?? 0, k); };
    for (let q = 0; q < 20; q += 1) { const f = s.flowers[q], h = s.heads[q], name = `f${q + 1}`; f.glow += 0.16 * this.warm(name); this.of(name, (n, t) => { if (n) { const k = hold(t, 0.32, 0.62, 0.7); if (f.open >= 0.5) f.open = Math.max(0.56, f.open - 0.44 * k); h.look[1] -= 0.55 * k; h.look[0] += 0.16 * k; return; } const k = hold(t, 0.12, 1.1, 0.4); f.glow += 0.30 * k; h.size *= 1 + 0.05 * k; h.look[1] -= 0.30 * swing(t, 1.5, 2.2); if (f.grow < 0.15) out.small.push({ n: q + 1, q, k: pop(t, 0.02, 0.34) * (1 - smooth((t - 1.35) / 0.3)) }); }); }
    if (s.hero >= 0) { const f = s.flowers[s.hero], h = s.heads[s.hero]; f.glow += 0.20 * this.warm('bud'); this.of('bud', (n, t) => { const k = hold(t, 0.06, 0.35, 0.3); f.glow += 0.35 * k; h.at[0] += 0.012 * k * Math.sin(t * 40); }); }
    this.of('bee', (n, t) => { const k = clamp01(t / 1.15), a = smooth(k) * TAU, on = hold(t, 0.12, 1.2, 0.35); own(B.face, 'laugh', on); if (B.seated) { B.flap = Math.max(B.flap, 0.8 * on); B.head = [(B.head?.[0] ?? 0) * (1 - on), B.head?.[1] ?? 0, 0.35 * on * Math.sin(t * (n ? 16 : 9))]; return; } if (n) { B.turn += a; B.at = [B.at[0], B.at[1] + 0.05 * Math.sin(Math.PI * k), B.at[2]]; } else { B.at = [B.at[0] + 0.085 * Math.sin(a), B.at[1] + 0.085 * (1 - Math.cos(a)), B.at[2] + 0.05 * Math.sin(Math.PI * k)]; B.nose += 0.7 * Math.sin(a); B.bank -= 0.5 * Math.sin(a); } });
    // Hands that show a number, or hide her eyes, stay as they are.
    const busy = G.arms.some((a) => (a.free ?? 0) > 0.05), put = (list, k) => { if (!busy) G.arms = arms(LAP, list, k); };
    for (const name of ['head', 'body']) this.of(name, (n, t) => { const k = hold(t, 0.18, 1.6, 0.45), kind = (name === 'body' ? 1 : 0) + n; own(F, 'laugh', (kind ? 0.8 : 0.6) * k); F.glad = Math.max(F.glad ?? 0, 0.45 * hold(t - 0.15, 0.14, 0.35, 0.25)); G.gaze = blend(G.gaze, s.view.eye, k); if (kind === 0) { G.roll += 0.13 * k * Math.sin(t * 5.5); put([LAP[0], WAVE(t * 8.5)], k); } else if (kind === 1) put(CLAP(0.20 * Math.abs(Math.sin(t * 5.2))), k); else put(JOY(t * 6), k); G.nod += 0.08 * k * Math.sin(t * 10) * (kind === 1); });
    this.of('brook', (n, t) => BROOK[s.place] && out.splash.push({ at: this.brook(s.place), t, big: n })); this.of('titli', (n, t) => { const q = L[0]; if (!q) return; const k = clamp01(t / 1.7), a = smooth(k) * TAU, on = Math.sin(Math.PI * k); q.at = n ? [q.at[0] + 0.05 * Math.sin(a * 2), q.at[1] + 0.17 * on, q.at[2]] : [q.at[0] + 0.12 * Math.sin(a), q.at[1] + 0.09 * (1 - Math.cos(a)) * 0.6, q.at[2] + 0.10 * on]; q.turn += n ? a : 0.8 * Math.sin(a); q.flap = 0.2 + 1.0 * Math.abs(Math.sin(t * 13)); });
    this.of('basket', (n, t) => { if (n) out.tip += hold(t, 0.1, 0.7, 0.5); else out.hop += Math.sin(Math.PI * clamp01(t / 0.75)); }); this.of('fall', (n, t) => { out.spray += (n ? 1.5 : 0.9) * hold(t, 0.25, 1.5, 0.9); }); this.of('sun', (n, t) => { out.ray += (n ? 0.9 + 0.5 * Math.sin(t * 7) : 1.1) * hold(t, 0.25, 1.7, 0.9); }); this.of('tree', (n, t) => { out.wind += (n ? 7 : 4) * hold(t, 0.25, n ? 1.8 : 1.1, 0.9); });
    this.of('figure', (n, t) => { out.figure = { n, t }; }); return out;
  }
  brook(place) { const [x, z] = BROOK[place], r = Math.min(3, place); return [x, high(x, ROWS[r].z + z) + 0.10, ROWS[r].z + z]; }
}
