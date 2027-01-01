/**
 * What answers when a child touches it in "How we send news and talk" (khabar.js), and how: a first and a second answer for everybody and everything.
 *
 * The balls that a ray meets, and what was touched when, are those of phulwari-touch.js. An answer is laid on top of what is going on anyway, from nothing back
 * to nothing; the voice goes on. (chhuo: touch!)
 */
import { BOX, RING, SETS, TABLE, TOP, seat } from './khabar-acts.js';
import { HAATH } from './khabar-haath.js';
import { WHO } from './khabar-log.js';
import { high } from './khabar-raasta.js';
import { clamp01, smooth } from './khabar-stuff.js';
import { Touch, hold } from './phulwari-touch.js';

/** Which hand is free for an answer. */
const FREE = { mithi: 0, nani: 1, dakiya: 1 };
export class Chhuo extends Touch {
  /** `play`: the component: its people `P`, the group `here` in which they stand, the step it is in (`now`). */
  constructor(el, play) {
    super(el); this.play = play;
    for (const who of WHO) this.add(who, who === 'mithi' ? 0.24 : 0.28, (out) => { const p = play.P[who], o = play.state?.props, s = play.state?.all[who]; if (!p.done || !s?.here || !p.group.visible || !p.headTo) return false; out.copy(p.onHead(0, o?.mobiles ? -0.95 : -0.5, 0.2)).applyMatrix4(p.group.matrix); play.here.localToWorld(out); return true; });
    const thing = (n, r, at) => this.add(n, r, (out) => { if (!play.state || play.peek) return false; const v = typeof at === 'function' ? at(play.state.props) : at; if (!v) return false; out.set(...v); play.here.localToWorld(out); return true; });
    thing('box', 0.17, (o) => (o.mobiles ? null : o.turned ? [BOX.at[0], 1.0, BOX.at[2]] : [BOX.at[0] - 0.2, 0.95, BOX.at[2]])); for (const q of [0, 1]) thing(`phone${q}`, 0.17, (o) => (o.phones ? [TABLE[q][0], TOP + 0.06, TABLE[q][2]] : null)); thing('town', 0.42, () => [-3.55 + (play.near?.town[0] ?? 0), 2.0, -3.2]); thing('hill', 0.34, (o) => (o.turned ? [3.5, 1.95, -3.4] : [2.95 + (play.near?.hill[0] ?? 0), 2.5, -3.4]));
    for (const q of [0, 1]) { for (const n of ['radio', 'tv', 'laptop']) thing(`${n}${q}`, n === 'tv' ? 0.24 : 0.19, (o) => { const [x, y, z] = SETS[n][q]; return o[n] ? [x, y + (n === 'tv' ? 0.4 : 0.15), z + 0.05] : null; }); thing(`mobile${q}`, 0.13, (o) => { if (!o.mobiles) return null; const [x, y, z] = play.goods.all[`mobile${q}`].position.toArray(); const c = play.near?.middle ?? 0; return [c + (x - c) * 0.86 + (q ? 0.1 : 0.05), y + (q ? 0.02 : 0.07), z + 0.36]; }); const [gx, gz] = [[4.6, 3.3], [6.2, 4.6]][q]; thing(`goat${q}`, 0.4, (o) => (o.turned ? null : [gx, high(gx, gz) + 0.55, gz])); }
    thing('paper', 0.2, (o) => (o.paper?.show > 0.5 ? play.goods.all.paper.position.toArray() : null)); thing('bus', 0.55, (o) => (o.bus ? [o.bus.at[0], o.bus.at[1] + 1.25, o.bus.at[2]] : null)); RING.all.forEach(([, , up], j) => thing(`ring${j}`, 0.17, (o) => { const [x, y, z] = seat(j); return o.ring10 ? [x, y + Math.max(0.1, up), z] : null; }));
  }
  /** Lay all answers on the state `s` of the story. */
  answer(s) {
    const { props: o } = s, { P } = this.play, up = (key, v) => { o[key] = Math.max(o[key] ?? 0, v); }, die = (t, fast, slow) => Math.sin(t * fast) * Math.exp(-t * slow);
    for (const who of WHO) { const a = s.all[who], p = P[who], i = FREE[who]; if (!a.here || !p.done) continue; const more = (n, v) => { a.face[n] = Math.max(a.face[n] ?? 0, v); }; this.of(who, (n, t) => { const k = hold(t, 0.2, 1.9, 0.6), soon = hold(t, 0.12, 1.7, 0.5); a.gaze = { mixed: [a.gaze?.mixed ? a.gaze.mixed[a.gaze.mixed[2] > 0.5 ? 1 : 0] : a.gaze, 'child', smooth(soon)] }; more('laugh', 0.8 * soon); if (n === 0) { a.arms[i].push([k, HAATH.wave(p, i, t)]); a.roll += 0.08 * Math.sin(t * 5) * k; } else { a.arms[i].push([k, who === 'nani' ? HAATH.heart(p, i) : HAATH.thumb(p, i)]); a.bow += who === 'nani' ? 0.12 * k : 0; a.roll += 0.1 * Math.sin(t * 6) * k; more('glad', t > 0.4 ? hold(t - 0.4, 0.12, 0.45, 0.2) : 0); } }); }
    o.shake = 0; this.of('box', (n, t) => { o.shake += (n ? 0.10 : 0.06) * die(t, n ? 15 : 21, 2.6); o.jump = (o.jump ?? 0) + (n ? 0.05 * Math.abs(die(t, 7, 2.4)) : 0); });
    if (o.phones) for (const q of [0, 1]) this.of(`phone${q}`, (n, t) => { const f = o.phones[q]; if (n) f.buzz = 0.9 * hold(t, 0.05, 1.0, 0.2) * Math.sin(t * 60); else f.dial = 2.4 * (t < 0.45 ? smooth(t / 0.45) : Math.max(0, 1 - (t - 0.45) / 0.9)); });
    o.flick = 0; this.of('box', (n, t) => { o.flick = Math.max(o.flick, hold(t, 0.12, 0.5, 0.2)); }); const nudge = o.nudge = {}, N = (k, v) => { nudge[k] = (nudge[k] ?? 0) + v; }; o.birds = []; o.sparks = []; o.goats = [0, 0];
    for (const q of [0, 1]) {
      if (o.phones) this.of(`phone${q}`, (n, t) => { if (n && t < 1.5) o.sparks.push({ way: q ? -1 : 1, k: t / 1.5 }); }); if (o.radio) this.of(`radio${q}`, (n, t) => { N('dial', 0.9 * hold(t, 0.1, 1.2, 0.5)); if (n) N(`radio${q}`, die(t, 17, 2.2)); else N('knob', 1.6 * hold(t, 0.3, 1.1, 0.4)); }); if (o.tv) this.of(`tv${q}`, (n, t) => { N(`tv${q}`, (n ? 1.0 : 0.45) * die(t, n ? 13 : 19, 2.4)); N('show', (n ? 0.3 : 0.55) * hold(t, 0.1, 0.9, 0.5)); });
      if (o.laptop) this.of(`laptop${q}`, (n, t) => { if (t < 1) o.birds.push({ way: q ? 0 : 1, k: t }); if (n) N(`laptop${q}`, 0.5 * die(t, 17, 2.6)); if (t > 0.95) { o.lands ??= [0, 0]; o.lands[1 - q] = Math.max(o.lands[1 - q], hold(t - 0.95, 0.1, 0.5, 0.5)); } }); if (o.mobiles) this.of(`mobile${q}`, (n, t) => { o.shine.push([this.play.goods.all[`mobile${q}`].position.toArray(), (n ? 0.9 : 0.6) * hold(t, 0.1, 0.8, 0.5), n ? 0.8 : 0.5]); o.buzz = (o.buzz ?? 0) + (n ? 2 : 1) * hold(t, 0.05, 0.7, 0.2) * Math.sin(t * 60); }); this.of(`goat${q}`, (n, t) => { o.goats[q] = Math.max(o.goats[q], hold(t, 0.25, n ? 3.4 : 1.9, 0.6)); });
    }
    if (o.paper) this.of('paper', (n, t) => { o.paper.up = Math.max(o.paper.up, hold(t, 0.35, 1.7, 0.6)); o.shine.push([this.play.goods.all.paper.position.toArray(), 0.5 * hold(t, 0.1, 0.6, 0.6), n ? 1.0 : 0.6]); }); if (o.bus) this.of('bus', (n, t) => { if (n) o.bus.at = [o.bus.at[0], o.bus.at[1] + 0.14 * Math.abs(die(t, 9, 2)), o.bus.at[2]]; else o.bus.lean += 0.05 * die(t, 15, 2.2); o.shine.push([[o.bus.at[0] + 1.6, o.bus.at[1] + 0.8, o.bus.at[2] + 0.6], 0.8 * hold(t, 0.05, 0.7, 0.3), 0.8]); }); if (o.ring10) RING.all.forEach((_, j) => this.of(`ring${j}`, (n, t) => { o.ring10[j] = Math.max(o.ring10[j], hold(t, 0.12, 1.4, 0.5)); if (n) N(`ring${j}`, Math.abs(die(t, 8, 2.2))); })); void clamp01;
    for (const w of ['town', 'hill']) this.of(w, (n, t) => up(w, n ? hold(t, 0.12, 2.4, 0.8) * (0.7 + 0.3 * Math.sin(t * 9)) : hold(t, 0.12, 1.8, 0.8))); return s;
  }
}
