/**
 * What answers in "Let us measure" (paimana.js; jawab: answer), and the soft light that says "this one". Every thing has two answers, a first and a second; each begins at once and ends at nothing, and is
 * laid over what the play does anyway. A touch on the table, the mat, the fruit or the jug while the counting goes on brings the next span, step, apple or cup at once (`Natak.hurry`); a fruit that lies in
 * a pan hops out, and the balance feels it. Registers nothing.
 */
import { BENCH, COUNTER, LONG, MAT, MATLONG, TABLE } from './paimana-cheez.js';
import { HIGH } from './paimana-taraazu.js';
import { Touch, hold, swing } from './paimana-chhuo.js';
import { arc, blend, clamp01, during, quiet } from './paimana-stuff.js';
import { LAUGH, WONDER } from './paimana-natak.js';

const V = (...a) => new THREE.Vector3(...a);
/** How long a fruit is out of its pan. */
const HOP = 0.95;

export class Jawab {
  constructor(play) {
    this.play = play; const { set, log, scales, el } = play, T = this.touch = new Touch(el), q = () => play.q, part = () => play.q?.part, here = (out, p) => { set.localToWorld(out.set(...p)); }, add = (name, r, at) => T.add(name, r, (out) => { if (!q() || (play.game.playing && /^(ruler|jug|cup)/.test(name))) return false; /* what stands just behind the cards must not take their touch */ const p = at(q()); if (!p) return false; here(out, p); return true; });
    for (const who of ['minu', 'nana']) add(who, 0.13, (o) => { const p = log.all[who]; if (!o[who] || !p.done) return null; return p.toRoom(V().setFromMatrixPosition(p.headTo)); });
    add('table', 0.17, (o) => (o.part === 'mez' ? [TABLE.x + 0.08, TABLE.top - 0.02, TABLE.z + 0.06] : null)); add('mat', 0.24, (o) => (o.part === 'chatai' ? [MAT.x, MAT.stage, MAT.z + 0.08] : null));
    add('ruler', 0.15, (o) => (o.part === 'bench' ? [BENCH.x, BENCH.top + 0.06, BENCH.z + 0.2] : o.part === 'wide' ? [COUNTER.plank, COUNTER.top + 0.04, COUNTER.z + 0.14] : null)); add('beam', 0.085, (o) => (o.part === 'taul' || o.part === 'wide' ? [COUNTER.balance, COUNTER.top + HIGH * 0.9, COUNTER.z] : null));
    add('melon', 0.088, (o) => (o.part === 'taul' || o.part === 'wide') && scales.melon.visible && scales.melon.position.toArray()); add('apples', 0.095, (o) => { if ((o.part !== 'taul' && o.part !== 'wide') || !scales.apples[0].visible) return null; const i = Math.max(0, o.apples.findIndex((a) => a?.pan === undefined)); return scales.apples[i].position.toArray(); }); add('feather', 0.08, (o) => o.part === 'taul' && scales.feather.visible && scales.feather.position.toArray());
    add('jug', 0.095, (o) => (o.part === 'jug' || o.part === 'wide' ? [COUNTER.jug, COUNTER.top + 0.13, o.part === 'jug' ? o.jugZ ?? COUNTER.z : COUNTER.z] : null)); for (let k = 0; k < 4; k += 1) add(`cup${k}`, 0.055, (o) => o.part === 'jug' && o.cups[k]?.at && [o.cups[k].at[0], o.cups[k].at[1] + 0.045, o.cups[k].at[2] + 0.02]);
    void part; T.onTouch = (name) => this.touched(name); this.lifts = [];
    this.glows = Array.from({ length: 7 }, () => { const m = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { hue: { value: new THREE.Color('#ffc35a') }, k: { value: 0 } }, vertexShader: 'varying vec2 vP; void main() { vP = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vP; uniform vec3 hue; uniform float k; void main() { float r = length(vP), a = smoothstep(1.0, 0.0, r); gl_FragColor = vec4(hue * a * a * k, 1.0); }', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))); m.visible = false; m.renderOrder = 3; set.add(m); return m; });
  }
  fresh() { this.touch.fresh(); this.lifts = []; }
  touched(name) {
    const { i, t } = this.play.now, N = this.play.natak, act = this.play.plan.steps[i].act, o = this.play.q; if (!o) return; if ({ table: 'span', mat: 'steps', apples: 'weigh', jug: 'cups' }[name] === act || (/^cup/.test(name) && act === 'cups')) { if (N.hurry(i, t)) return; }
    if ((name === 'melon' || name === 'apples') && o.part === 'taul') { const thing = this.touch.things.get(name), first = thing.list.at(-1)?.n === 0, left = name === 'melon'; if (first && (left ? o.melon?.pan === 0 : o.apples.some((a) => a?.pan === 1)) && !this.lifts.some((l) => t < l.from + HOP + 0.3) && t + HOP + 0.2 < this.play.plan.steps[i].length) this.lifts.push({ left, from: t }); }
  }
  /** Lays the answers over the moment `q`. */
  lay(q, t) {
    const T = this.touch, N = this.play.natak, most = (list, k, v) => { if (list) list[k] = Math.max(list[k] ?? 0, v); };
    for (const who of ['minu', 'nana']) { const o = q[who]; if (!o) continue; T.of(who, (n, s) => { const k = hold(s, 0.14, 1.5, 0.5); o.feel = blend(o.feel ?? {}, n ? WONDER : LAUGH, k); o.look = blend(o.look, q.child, k * 0.8); const H = o.hips ??= {}, a = H.at ?? [0, 0, 0]; if (!n) H.at = [a[0], a[1] + 0.010 * k * Math.abs(Math.sin(s * 9)), a[2]]; else o.tilt = (o.tilt ?? 0) + 0.16 * k * Math.sin(s * 3.4); }); }
    const row = (name, list, lit, many) => T.of(name, (n, s) => { for (let m = 0; m < many; m += 1) { const j = n ? many - 1 - m : m, k = during(s, 0.02 + 0.10 * m, 0.02 + 0.10 * m + 0.5, 0.09, 0.3); list[j] = Math.max(list[j] ?? 0, 0.5 * k); most(lit, j, k); } });
    if (q.part === 'mez') { q.prints.lit.hers ??= []; row('table', q.prints.hers, q.prints.lit.hers, 5); } if (q.part === 'chatai') { q.prints.lit.feet ??= []; row('mat', q.prints.feet, q.prints.lit.feet, 6); }
    T.of('ruler', (n, s) => { const k = clamp01(s / 0.9); if (s < 2) { q.plank.on = 1; q.plank.run = Math.max(q.plank.run ?? 0, n ? arc(clamp01(s / 1.8)) : k); } });
    T.of('beam', (n, s) => { q.tip = (q.tip ?? 0) + (n ? -0.05 : 0.07) * swing(s, n ? 1.5 : 0.8, 1.0); });
    T.of('jug', (n, s) => { q.jug.stir = Math.max(q.jug.stir, hold(s, 0.1, 1.2, 0.9)); for (let m = 0; m < 4; m += 1) { const j = n ? 3 - m : m; q.jug.lit[j] = Math.max(q.jug.lit[j], during(s, 0.02 + 0.12 * m, 0.5 + 0.12 * m, 0.08, 0.3)); } });
    for (let k = 0; k < 4; k += 1) T.of(`cup${k}`, (n, s) => { const c = q.cups[k]; if (!c?.at || c.tip > 0.01 || c.held > 0.05) return; if (n) c.turn += 0.5 * swing(s, 1.4, 1.6); else c.at = [c.at[0], c.at[1] + 0.022 * arc(clamp01(s / 0.34)) + 0.009 * arc(clamp01((s - 0.34) / 0.24)), c.at[2]]; });
    /* fruit */ const up = (left) => this.lifts.reduce((a, l) => (l.left === left ? Math.max(a, arc(clamp01((t - l.from) / HOP)) ** 0.7) : a), 0), turn = (o, name) => T.of(name, (n, s) => { if (n) o.turn = [o.turn[0], o.turn[1] + Math.PI * 2 * (1 - (1 - clamp01(s / 1.2)) ** 3), o.turn[2] + 0.12 * swing(s, 2, 2)]; });
    if (q.melon) { q.melon.up = 0.085 * up(true); turn(q.melon, 'melon'); } for (const a of q.apples) if (a) { if (a.pan === 1) a.up = 0.075 * up(false); turn(a, 'apples'); } if (q.feather) T.of('feather', (n, s) => { const k = hold(s, 0.12, 0.9, 0.9); if (q.feather.pan !== undefined) q.feather.up = (n ? 0.02 : 0.05) * k; q.feather.turn = [q.feather.turn[0], q.feather.turn[1] + (n ? 0.9 : 0.25) * k * Math.sin(s * (n ? 3 : 7)), q.feather.turn[2] + 0.2 * k * Math.sin(s * 5)]; });
    if (q.load && this.lifts.length) { const f = q.load.f, L = this.lifts; q.load = { f: (s) => { const [l, r] = f(s), off = (left) => L.some((x) => x.left === left && s > x.from + 0.05 && s < x.from + HOP - 0.06); return [off(true) ? 0 : l, off(false) ? 0 : r]; }, key: `${q.load.key}|${L.map((l) => l.from).join()}`, push: [...q.load.push, ...L.map((l) => [l.from + HOP - 0.06, l.left ? 0 : 1, 0.35])] }; }
    void N;
  }
  /** Soft light behind what is meant. */
  shine(q) {
    const S = this.play.scales, B = COUNTER, list = [], warm = (n) => this.touch.warm(n) * 0.5, fruitAt = (i) => S.inPan(i, [0, -0.25, 0]);
    if (q.part === 'wide') { const [, b, c] = q.light ?? [0, 0, 0]; list.push([[B.balance, B.top + 0.33, B.z - 0.16], 1.0, 1.0, Math.max(b, warm('beam'), warm('melon'))], [[B.jug, B.top + 0.13, B.z - 0.14], 0.52, 0.6, Math.max(c, warm('jug'))]); }
    if (q.part === 'taul') { const g = q.glowFruit ?? 0; list.push([fruitAt(0).map((v, n) => v - (n === 2 ? 0.14 : 0)), 0.46, 0.46, Math.max(q.mark?.left ?? 0, g, warm('melon'))], [fruitAt(1).map((v, n) => v - (n === 2 ? 0.14 : 0)), 0.46, 0.46, Math.max(q.mark?.right ?? 0, g, warm('apples'), warm('feather'))], [[B.balance, B.top + HIGH - 0.145, B.z + 0.036], 0.15, 0.15, 1.5 * Math.max(q.level ?? 0, warm('beam'))]); }
    if (q.part === 'jug') list.push([[B.jug, B.top + 0.13, (q.jugZ ?? B.z) - 0.13], 0.44, 0.52, Math.max(warm('jug'), (q.glowJug ?? 0) * 0.7)]);
    this.glows.forEach((m, n) => { const g = list[n]; m.visible = Boolean(g) && g[3] > 0.01; if (!m.visible) return; m.position.set(...g[0]); m.scale.set(g[1], g[2], 1); m.material.uniforms.k.value = 0.42 * g[3]; });
  }
  tick(dt) { this.touch.tick(dt); }
  remove() { this.touch.remove(); }
}
/** The photographs on the cards: the girl's own hand and foot, the ruler, the fruit. */
export function shots(play) {
  const { log, natak, things, scales } = play, B = COUNTER, c = [B.x, 1.3, B.z], wear = (i, t) => () => { const q = natak.scene(i, t); log.wear('minu', log.numbers('minu', q.minu), 0); return q; }, calm = (o) => o, out = { melon: { what: scales.melon, before: () => { scales.melon.position.set(...c); scales.melon.rotation.set(0.25, 0.6, 0.1); scales.melon.scale.setScalar(1); }, from: [c[0], c[1] + 0.25, c[2] + 1], to: [c[0], c[1] + 0.004, c[2]], wide: 0.24 }, apple: { what: scales.apples[0], before: () => { scales.apples[0].position.set(...c); scales.apples[0].rotation.set(0.15, 0.4, 0.06); scales.apples[0].scale.setScalar(1); }, from: [c[0], c[1] + 0.35, c[2] + 1], to: [c[0], c[1] + 0.006, c[2]], wide: 0.165 }, feather: { what: scales.feather, before: () => { scales.feather.position.set(...c); scales.feather.rotation.set(1.35, -2.0, 0); scales.feather.scale.setScalar(1); }, from: [c[0], c[1] + 0.1, c[2] + 1], to: c, wide: 0.235, back: '#2f7f8c' } };
  { let l = null; const before = () => { l = things.lay('bench', {}); }; before(); const n = l.n, m = [l.mid[0] - 0.335, l.mid[1] - 0.026, l.mid[2] + 0.030]; out.ruler = { what: things.ruler, before, from: [m[0], m[1] + n[1] * 1, m[2] + n[2] * 1], to: m, wide: 0.36, back: '#2f7f8c', up: [0.28, n[2], -n[1]] }; }
  { const i = play.plan.steps.findIndex((s) => s.act === 'span'), at = natak.words(i)[3] + 0.05, q = natak.scene(i, at), a = q.minu.arms[0]; if (a) { const m = [TABLE.x, TABLE.top + 0.01, a.at[2] + 0.062]; m[0] = a.at[0] + 0.012; out.hand = { what: log.all.minu.group, before: wear(i, at), from: [m[0], m[1] + 0.13, m[2]], to: m, wide: 0.27, up: [0, 0, -1], back: '#f3cf86' }; } }
  { const i = play.plan.steps.findIndex((s) => s.act === 'steps'), m = [MAT.x - MATLONG / 2 - 0.115, MAT.stage + 0.066, MAT.walk]; out.foot = { what: log.all.minu.group, before: wear(i, 0.3), from: [m[0] + 0.25, m[1] + 0.45, m[2] + 1], to: m, wide: 0.30 }; } void calm; void LONG; return out;
}
