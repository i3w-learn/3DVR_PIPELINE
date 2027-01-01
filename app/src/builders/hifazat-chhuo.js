/**
 * What answers when a child touches it in "Safe at home" (hifazat.js), and how: a first and a second answer for everybody and everything. What is hot, sharp, live,
 * high or wet answers with its warning light, and the hero shows his open palm: stop. What is safe answers with a green light. People and the kitten have their own ways.
 *
 * The balls that a ray meets, and what was touched when, are those of phulwari-touch.js. An answer is laid on top of what somebody is doing anyway, from nothing
 * back to nothing; the voice goes on. Hands that hold somebody or something stay there: then only the face answers.
 */
import { AT } from './hifazat-ghar.js';
import { HAATH } from './hifazat-haath.js';
import { HANDS } from './hifazat-tan.js';
import { during, smooth } from './hifazat-stuff.js';
import { Touch, hold } from './phulwari-touch.js';

const BALL = { beta: 0.19, mummy: 0.22, papa: 0.23 }, WARN = '#ff5a34', SAFE = '#6fe39a';
/** The open palm of the hero. */
const stop = (p) => ({ at: [-0.205, p.info.arms[1].shoulder[1] + 0.03, 0.20], along: [0.05, 1, 0.12], palm: [-0.25, 0, 1], elbow: [-0.7, -1, 0], hand: HANDS.flat });

export class Chhuo extends Touch {
  /** `play`: the component hifazat: its people and things are in `natak`. */
  constructor(el, play) {
    super(el); this.play = play; const N = play.natak, room = (out, v) => { out.set(...v); N.play.localToWorld(out); return true; }, now = () => N.state?.props, step = () => (play.now?.i ?? 0) + 1;
    for (const who of ['beta', 'mummy', 'papa']) this.add(who, BALL[who], (out) => { const p = N.P[who]; return N.state?.who[who] && p.headTo ? room(out, p.toRoom(p.onHead(0, -0.35, 0.15))) : false; });
    this.add('cat', 0.15, (out) => { const a = N.state?.cat && N.catAt; return a ? room(out, [a[0], a[1] + 0.10, a[2] + 0.05]) : false; });
    this.kinds = {}; const thing = (name, kind, r, wide, at) => { this.kinds[name] = { kind, wide, at }; this.add(name, r, (out) => { const v = now() && at(now(), step()); return v ? room(out, v) : false; }); };
    thing('iron', 'warn', 0.17, 0.75, (p) => p.iron && [p.iron.at[0], p.iron.at[1] + 0.14, p.iron.at[2] + 0.05]); thing('socket', 'warn', 0.19, 0.70, (p) => p.socket && [AT.socket[0], AT.socket[1] - 0.02, AT.socket[2] + 0.06]); thing('knife', 'warn', 0.13, 0.5, (p) => p.knife && p.knife.at.map((v, q) => v + [0.10, 0.02, 0.03][q])); thing('tomatoes', 'safe', 0.13, 0.55, (p) => p.food && [AT.table[0] - 0.32, AT.table[1] + 0.10, -2.0]);
    thing('scissors', 'warn', 0.12, 0.5, (p) => p.scissors && [p.scissors.at[0], p.scissors.at[1] + 0.02, p.scissors.at[2] + 0.03]); thing('star', 'safe', 0.10, 0.4, (p) => p.star && [p.star.at[0], p.star.at[1] + 0.02, p.star.at[2] + 0.03]); thing('bottle', 'warn', 0.11, 0.45, (p) => p.medicine && p.medicine.bottle.at.map((v, q) => v + [0, 0.10, 0.03][q])); thing('sweets', 'safe', 0.12, 0.45, (p) => p.medicine && [AT.sweets[0], AT.sweets[1] + 0.05, AT.sweets[2]]);
    thing('wall', 'warn', 0.22, 1.1, (p) => p.kite && [-0.72, 0.42, AT.rail + 0.15]); thing('floor', 'safe', 0.18, 0.9, (p, n) => n === 7 && [0.37, 0.10, -2.45]); thing('puddle', 'warn', 0.20, 0.9, (p) => p.puddle && [AT.puddle[0] - 0.12, 0.05, AT.puddle[1]]); thing('lamp', 'safe', 0.17, 0.7, (p) => p.puddle && AT.lamp); thing('stars', 'safe', 0.26, 0.9, (p, n) => (n === 1 || n === 9) && [AT.stars[3][0], AT.stars[3][1], AT.stars[3][2] + 0.08]);
  }
  /** May this hand leave what it is doing? */
  free(who, i, step, t, w) {
    if (who === 'beta') { if (step === 2) return t < w.hot || t > 1e6; if (step === 3) return false; if (step === 5) return t < w.two + 0.1 || t > w.two + 8.1; if (step === 7) return t < w.two - 0.4 ? i === 0 : t > w.two + 0.8 && i === 1; return true; }
    if (who === 'mummy') { if (step === 2) return i === 0 && t > Math.max(w.three + 0.7, w.hot + 2.25) + 1.6; if (step === 3) return i === 1 && (t < w.two + 1.6 || t > w.two + 4.6); if (step === 5) return t < w.two + 0.9 || t > w.two + 7.2; if (step === 7) return t < w.two - 0.3 ? i === 1 : t > w.two + 1.1 && i === 0; return true; }
    if (step === 4) return t < w.two - 0.6 || t > w.two + 6.8; if (step === 6) return i === 1 && (t < w.two + 0.6 || t > w.two + 7.8); return step !== 8;
  }
  /** Lay all answers on the state `s` of the story. */
  answer(s, i, t, w) {
    const { P } = this.play.natak, step = i + 1, { beta, mummy, papa } = s.who, more = (a, n, v) => { a.face[n] = Math.max(a.face[n] ?? 0, v); }, arm = (who, k, q, how) => { if (this.free(who, q, step, t, w)) s.who[who].arms[q].push([k, how(P[who], q)]); return this.free(who, q, step, t, w); }, look = (a, k) => { a.gaze = { mixed: [a.gaze?.mixed ? (a.gaze.mixed[2] > 0.5 ? a.gaze.mixed[1] : a.gaze.mixed[0]) : a.gaze, 'child', smooth(k)] }; };
    const either = (who, k, how) => arm(who, k, 1, how) || arm(who, k, 0, how);
    if (beta) this.of('beta', (n, q) => { const k = hold(q, 0.26, 1.9, 0.6), soon = hold(q, 0.14, 1.8, 0.5); look(beta, soon); more(beta, 'laugh', (n ? 0.9 : 0.55) * soon); if (n) { arm('beta', k, 0, HAATH.up); arm('beta', k, 1, HAATH.up); beta.roll += 0.08 * Math.sin(q * 7) * k; more(beta, 'glad', hold(q - 0.4, 0.12, 0.5, 0.2) * (q > 0.4)); } else { either('beta', k, (p, h) => HAATH.wave(p, h, q)); beta.roll += 0.07 * k; } });
    if (mummy) this.of('mummy', (n, q) => { const k = hold(q, 0.28, 1.9, 0.6), soon = hold(q, 0.14, 1.8, 0.5); look(mummy, soon); more(mummy, 'laugh', (n ? 0.75 : 0.4) * soon); either('mummy', k, (p, h) => (n ? HAATH.thumb(p, h) : HAATH.heart(p, h))); mummy.roll += (n ? -0.06 : 0.08) * k; more(mummy, 'glad', hold(q - 0.5, 0.12, 0.5, 0.2) * (q > 0.5)); });
    if (papa) this.of('papa', (n, q) => { const k = hold(q, 0.28, 1.9, 0.6), soon = hold(q, 0.14, 1.8, 0.5); look(papa, soon); more(papa, 'laugh', (n ? 0.8 : 0.45) * soon); more(papa, 'browUp', 0.8 * soon); either('papa', k, (p, h) => (n ? HAATH.wave(p, h, q) : HAATH.thumb(p, h))); papa.roll += 0.05 * Math.sin(q * 8) * k * (n ? 1 : 0.4); });
    if (s.cat) this.of('cat', (n, q) => { const k = hold(q, 0.16, 1.7, 0.7), c = s.cat; c.look = 'child'; if (c.p) { c.p = { ...c.p, eyes: { ...c.p.eyes, happy: Math.max(c.p.eyes?.happy ?? 0, n ? 0 : k), lid: n ? c.p.eyes?.lid ?? 0.12 : 0.2 + 0.8 * k }, jaw: Math.max(c.p.jaw ?? 0, n ? 0.4 * during(q, 0.1, 0.9, 0.15, 0.3) : 0), head: (c.p.head ?? [0, 0, 0]).map((v, g) => v + (g === 2 ? 0.24 * k * (n ? -1 : 1) : 0)) }; } const v = this.play.natak.catAt; if (v && !n) s.glow.push([v[0], v[1] + 0.12, v[2] + 0.02, 0.5, '#ffd9a0', 0.35 * k]); });
    for (const [name, { kind, wide, at }] of Object.entries(this.kinds)) this.of(name, (n, q) => {
      const v = at(s.props, step); if (!v) return; const calm = name === 'socket' && s.props.socket?.safe > 0.5, warn = kind === 'warn' && !calm, k = hold(q, 0.12, 1.7, 0.7), pulse = 0.82 + 0.18 * Math.sin(q * 6); s.glow.push([v[0], v[1], v[2] + 0.03, wide * (n ? 1.15 : 1), warn ? WARN : SAFE, (warn ? 0.62 : 0.72) * k * pulse]);
      if (warn && beta) { const g = hold(q, 0.24, 1.8, 0.6); look(beta, hold(q, 0.16, 1.8, 0.5)); if (!n) { if (!arm('beta', g, 1, stop)) beta.turn += 0.20 * Math.sin(q * 7.5) * g; more(beta, 'browUp', 0.7 * g); } else { beta.turn += 0.22 * Math.sin(q * 7.5) * g; for (const a of [mummy, papa]) if (a) { look(a, g); a.turn += 0.14 * Math.sin(q * 7 + 0.6) * g; } } }
      if (!warn) { for (const a of [beta, mummy, papa]) if (a) more(a, 'laugh', 0.5 * k); if (n) s.spark.push({ at: [v[0], v[1], v[2] + 0.06], wide: 0.30 * k, hue: '#ffe08a', k: 0.8 * k, turn: q * 1.2 }); }
      if (name === 'stars') for (let g = 0; g < 7; g += 1) { const z = hold(q - g * 0.05, 0.12, 1.4, 0.6) * (q > g * 0.05); s.props.lit[g] = Math.max(s.props.lit[g], (n ? 1 : 0.7) * z); const [a, b, c] = AT.stars[g]; s.glow.push([a, b, c + 0.1, 0.5, '#ffd46a', 0.5 * z]); }
      if (name === 'puddle' && s.props.puddle) s.props.puddle.rings = [[v[0], v[2], Math.min(0.99, q / 1.2)], ...(s.props.puddle.rings ?? [])].slice(0, 8); if (name === 'iron' && s.props.iron) s.props.iron.hot = Math.max(s.props.iron.hot, k);
    });
    return s;
  }
}
