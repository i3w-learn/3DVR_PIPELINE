/**
 * What answers when a child touches it in "Sort by colour" (dhulai.js), and how: a first and a second answer for tubs, things, tree, water, people and dog. And what the
 * child does ITSELF: while a thing waits, a touch on the tub of its colour sends it there (`did.go`, a second of the step, handed to the story). Another tub
 * rocks kindly, the boy shakes his head with a smile, and the thing stays: no thing is ever in a wrong tub. Registers nothing.
 */
import { COLOURS, THINGS, TUB_AT, WHO } from './dhulai-acts.js';
import { BASIN, TREE } from './dhulai-ghar.js';
import { HAATH } from './dhulai-haath.js';
import { clamp01, smooth } from './dhulai-stuff.js';
import { Touch, hold, swing } from './dhulai-touch.js';

export class Chhuo extends Touch {
  constructor(el, play) {
    super(el); this.play = play; this.did = { i: -1 }; for (const who of WHO) this.add(who, who === 'nani' ? 0.22 : 0.17, (out) => { const p = play.P[who], s = play.state?.all[who]; if (!p.done || !s?.here) return false; out.copy(p.onHead(0, -0.5, 0.2)).applyMatrix4(p.group.matrix); play.set.localToWorld(out); return true; });
    const thing = (n, r, at) => this.add(n, r, (out) => { const s = play.state; if (!s) return false; const w = at(s); if (!w) return false; out.set(...w); play.set.localToWorld(out); return true; });
    for (const c of COLOURS) thing(`tub-${c}`, 0.235, (s) => s.tubs[c].here && [TUB_AT[c][0], TUB_AT[c][1] + 0.17, TUB_AT[c][2] + 0.10]);
    thing('thing', 0.24, (s) => { const o = s.i > 0 && s.i < 9 ? s.things[THINGS[s.i - 1].key] : null; if (s.free) return s.free.u > 0.7 && s.free.pos.toArray(); return o && !o.gone && o.u > 0.6 && play.story.spot(s, o); }); thing('water', 0.24, (s) => (s.i > 6 ? [-0.93, BASIN.water - 0.02, -1.0] : [-1.0, BASIN.water - 0.02, -0.85])); thing('pup', 0.17, (s) => s.pup.at[0] < 5 && [s.pup.at[0], s.pup.at[1] + 0.27, s.pup.at[2]]); thing('tree', 0.55, () => [TREE.at[0] - 0.1, 1.5, TREE.at[2]]);
  }
  begin(i, t) { if (this.did.i !== i || t < (this.lastT ?? 0) - 0.4) { this.did = { i }; this.fresh(); } this.lastT = t; }
  touched(thing) { const n = thing.list.length; super.touched(thing); if (thing.list.length === n) return; const s = this.play.state; if (!s || !thing.name.startsWith('tub-') || s.i < 1) return; if (s.i === 9) { const f = s.free; if (!f) return; const right = f.colour === thing.name.slice(4); thing.list.at(-1).wrong = !right; if (right) this.did[`free${f.k}`] ??= s.t; return; } const th = THINGS[s.i - 1], o = s.things[th.key]; thing.list.at(-1).wrong = Boolean(o && !o.gone && th.colour !== thing.name.slice(4)); if (o && !o.gone && th.colour === thing.name.slice(4)) this.did.go ??= s.t; }
  answer(s) {
    const F = s.felt = { stir: 0, tree: 0, wind: 0, hop: 0, spin: 0, pool: [], bubbles: 0 };
    for (const c of COLOURS) { const T = s.tubs[c]; for (const { n, at, wrong } of this.things.get(`tub-${c}`).list) { const t = this.now - at; if (t <= 0) continue; if (wrong) { T.rock[1] += 0.10 * swing(t, 2.6, 2.6); T.shake += 0.6 * Math.exp(-t * 2); F.stir = Math.max(F.stir, 0.5 * hold(t, 0.1, 0.5, 0.5)); const a = s.all.chhotu; a.turn += 0.22 * swing(t - 0.05 > 0 ? t - 0.05 : 0, 1.5, 1.3); a.gaze = 'child'; a.face.laugh = Math.max(a.face.laugh, 0.4 * hold(t, 0.2, 1.4, 0.4)); continue; } if (n === 0) { T.rings.push([0.05, 0.05, t]); T.shake += 0.6 * Math.exp(-t * 1.6); s.splashes.push({ at: [T.at[0] + 0.05, T.at[1] + 0.21, T.at[2] + 0.05], q: t, much: 0.4, colour: c, soft: true }); T.glow += 0.5 * hold(t, 0.1, 0.5, 0.7); } else { T.at[1] += 0.08 * Math.max(0, Math.sin(clamp01(t / 0.4) * Math.PI)); T.rock[0] += 0.05 * swing(t, 2.2, 2.4); F.bubbles = Math.max(F.bubbles, hold(t, 0.2, 2.6, 1.2)); F.from = c; } } }
    this.of('thing', (n, t) => { if (n === 0) { F.stir = Math.max(F.stir, hold(t, 0.12, 0.9, 0.9)); F.hop = Math.max(F.hop, Math.max(0, Math.sin(clamp01(t / 0.42) * Math.PI))); } else { F.spin += Math.PI * 2 * smooth(t / 1.1); F.stir = Math.max(F.stir, 0.6 * hold(t, 0.12, 0.9, 0.9)); } });
    this.of('water', (n, t) => { if (n === 0) { F.pool.push([0.05, 0.08, t]); F.pool.push([0.0, 0.05, t - 0.22]); F.dip = t; } else { F.bubbles = Math.max(F.bubbles, hold(t, 0.2, 2.6, 1.2)); F.from = 'pool'; } }); this.of('tree', (n, t) => { F.tree = Math.max(F.tree, hold(t, 0.12, n ? 1.6 : 0.8, 0.9)); if (n) { F.stir = Math.max(F.stir, 0.8 * hold(t, 0.4, 1.4, 1.0)); F.wind = hold(t, 0.3, 1.6, 1.2); } });
    this.of('pup', (n, t) => { s.pup.look = 'child'; s.pup.glad = 1; if (n === 0) s.pup.tilt = 0.4 * hold(t, 0.2, 1.4, 0.4); else s.pup.hop = Math.max(s.pup.hop, Math.abs(Math.sin(clamp01(t / 0.9) * Math.PI * 2))); });
    for (const who of WHO) { const a = s.all[who], p = this.play.P[who]; if (!p.done) continue; this.of(who, (n, t) => { const k = hold(t, 0.25, 1.9, 0.6), soon = hold(t, 0.16, 1.7, 0.5); a.gaze = 'child'; a.face.laugh = Math.max(a.face.laugh, (who === 'nani' ? 0.45 : 0.75) * soon); if (n === 0) { if (who === 'nani') { for (const j of [0, 1]) a.arms[j].push([k, HAATH.namaste(p, j)]); a.bow += 0.1 * k; } else { a.arms[1].push([k, HAATH.wave(p, 1, t)]); a.roll += 0.05 * k; } } else if (who === 'nani') a.arms[1].push([k, HAATH.heart(p, 1)]); else { for (const j of [0, 1]) a.arms[j].push([k, HAATH.up(p, j)]); a.way = { ...a.way, air: a.way.air + 0.07 * Math.max(0, Math.sin(clamp01((t - 0.2) / 0.4) * Math.PI)) }; } }); }
  }
}
