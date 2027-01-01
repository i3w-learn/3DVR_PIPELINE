/**
 * How animals, people and things of "Animals of the hot desert and the cold snow" (yatra.js) answer when they are touched. (chhuo: touch it.)
 *
 * The first touch and the second have two answers. An animal that stands does a small act of its own: the camel calls, then says "no" with its whole neck; the fox turns its
 * ears, then hops; the lizard does its nods, then turns once round; the bear yawns, then shakes its fur; the penguin beats its flippers, then turns once round; the yak shakes
 * its long hair, then calls; the leopard yawns, then blinks slowly and curls its tail; the goat springs, then nods with its horns. Who sits, lies, swims or is on its way answers
 * with head, ears and voice only, so nobody ever leaves the ground out of a wrong pose, and none ever comes nearer to the child.
 *
 * NOTHING JERKS: what an answer adds is followed softly (`Ease`), from the pose of the moment and back to it. Registers nothing.
 */
import { HAATH } from './yatra-log.js';
import { hop, leap } from './yatra-chaal.js';
import { TAU, blend, clamp01, hold, mix, smooth, swing } from './yatra-stuff.js';

const once = (k, a = 0.2, b = 0.8) => smooth(k / a) * (1 - smooth((k - b) / (1 - b))), glad = (p, k) => { p.eyes.happy = 1; p.eyes.lid = Math.max(p.eyes.lid, 0.96 * k); };
/** It sits, lies, swims or goes. */
const calm = (name, p) => !!p.under || !!p.run || p.hip[0] < -0.03 || p.feet.some(([, y]) => y > (name === 'lizard' ? 0.012 : 0.03));

/** The pose `p` with the answers in `list` ([which, seconds since]) added; `H`: how its feet stand. */
export function answer(name, p, list, H) {
  if (!list.length || !p) return p; if (name === 'snake') { let { lift, eyes } = p; for (const [n, s] of list) { const k = hold(s, 0.25, 1.5, 0.6); if (n) eyes = { ...eyes, happy: 1, lid: Math.max(eyes.lid ?? 0, 0.95 * hold(s, 0.2, 0.9, 0.4)) }; else { lift = mix(lift, Math.max(lift, 0.95) + 0.05 * Math.sin(s * 5), k); eyes = { ...eyes, lid: (eyes.lid ?? 0) * (1 - k), wide: 0.6 * k }; } } return { ...p, lift, eyes }; }
  const low = calm(name, p); p = { ...p, hip: [...p.hip], neck: [...p.neck], head: [...p.head], earL: [...p.earL], earR: [...p.earR], tail: [...p.tail], wings: [...p.wings], eyes: { ...p.eyes } };
  for (const [n, s] of list) {
    if (low) { const k = hold(s, 0.25, 1.5, 0.55); if (!n) { p.neck[1] -= 0.10 * k; p.head[1] -= 0.16 * k; p.jaw = Math.max(p.jaw, 0.5 * hold(s - 0.15, 0.18, 0.8, 0.3)); p.eyes.lid *= 1 - k; } else { p.head[2] += 0.28 * swing(s, 0.9, 0.9); p.head[1] += 0.10 * swing(s, 1.7, 1.1); glad(p, hold(s - 0.15, 0.2, 0.5, 0.35)); p.smile = mix(p.smile, 1, k); } p.earL[1] += 0.3 * k; p.earR[1] += 0.3 * k; continue; }
    if (name === 'camel' && !n) { const k = hold(s, 0.35, 1.7, 0.6); p.neck[1] -= 0.18 * k; p.head[1] -= 0.30 * k; p.jaw = Math.max(p.jaw, 0.6 * hold(s - 0.25, 0.25, 1.0, 0.35)); p.earL[1] += 0.3 * k; p.earR[1] += 0.3 * k; }
    if (name === 'camel' && n) { const k = hold(s, 0.3, 1.9, 0.6); p.neck[0] += 0.14 * Math.sin(s * 6.5) * k; p.head[0] += 0.34 * Math.sin(s * 6.5 + 0.4) * k; p.jaw = Math.max(p.jaw, 0.16 * k * (1 + Math.sin(s * 22))); p.smile = mix(p.smile, 1, k); }
    if (name === 'fox' && !n) { const k = hold(s, 0.15, 1.6, 0.5); p.earL[0] += 0.5 * Math.sin(s * 8) * k; p.earR[0] -= 0.5 * Math.sin(s * 7 + 1) * k; p.head[2] += 0.36 * k; p.smile = mix(p.smile, 1, k); }
    if (name === 'fox' && n) { for (const at of [0.03, 0.60]) { const k = clamp01((s - at) / 0.55); if (k > 0 && k < 1) p = blend(p, leap(p, H, k, { high: 0.055, kick: 0.3, side: at > 0.3 ? -0.4 : 0.4 }), once(k, 0.24)); } p.wag += 1.5 * hold(s, 0.1, 1.6, 0.4); }
    if (name === 'lizard' && !n) { const k = hold(s, 0.15, 1.6, 0.4), b = 0.5 - 0.5 * Math.cos(s * TAU * 1.6); p.hip[0] += 0.007 * b * k; p.head[1] -= 0.45 * b * k; p.neck[1] -= 0.10 * b * k; }
    if (name === 'lizard' && n) { const k = clamp01(s / 1.5), on = once(k, 0.12, 0.88); p.yaw += TAU * smooth(k); p.side += 0.35 * on; p.feet = p.feet.map(([x, y, z, q, o], i) => { const u = Math.max(0, Math.sin((k * 7 + (i === 0 || i === 3 ? 0 : 0.5)) * TAU)) * on; return [x, y + 0.010 * u, z, q, o]; }); p.tail[1] += 0.5 * on; }
    if (name === 'bear' && !n) { const k = hold(s, 0.35, 1.5, 0.5); p.jaw = Math.max(p.jaw, 0.75 * hold(s - 0.1, 0.4, 0.9, 0.5)); p.tongue = Math.max(p.tongue, 0.3 * k); p.head[1] -= 0.22 * k; p.neck[1] -= 0.10 * k; glad(p, hold(s - 0.35, 0.25, 0.4, 0.35)); }
    if (name === 'bear' && n) { p.shake += 0.7 * hold(s, 0.12, 1.0, 0.45); glad(p, hold(s, 0.12, 0.6, 0.35)); }
    if (name === 'penguin' && !n) { const k = hold(s, 0.14, 1.1, 0.35); p.wings = p.wings.map((w) => Math.max(w, 1.35 * k)); p.flap = Math.max(p.flap, 1.0 * k); p.head[1] -= 0.3 * k; p.jaw = Math.max(p.jaw, 0.6 * k); for (const at of [0.1, 0.55]) { const u = clamp01((s - at) / 0.42); if (u > 0 && u < 1) p = blend(p, hop(p, H, u, 0.07, 1), once(u, 0.15, 0.85)); } }
    if (name === 'penguin' && n) { const k = clamp01(s / 2.0), on = once(k, 0.12, 0.88); p.yaw += TAU * smooth(k); p.roll += 0.10 * Math.sin(k * TAU * 4) * on; p.wings = p.wings.map((w) => Math.max(w, 0.7 * on)); p.feet = p.feet.map(([x, y, z, q, o], i) => [x, y + 0.03 * Math.max(0, Math.sin(k * TAU * 4 + (i ? Math.PI : 0))) * on, z, q, o]); }
    if (name === 'yak' && !n) { p.shake += 0.55 * hold(s, 0.15, 1.2, 0.5); glad(p, hold(s, 0.15, 0.7, 0.4)); }
    if (name === 'yak' && n) { const k = hold(s, 0.35, 1.6, 0.6); p.neck[1] -= 0.20 * k; p.head[1] -= 0.26 * k; p.jaw = Math.max(p.jaw, 0.6 * hold(s - 0.2, 0.25, 1.1, 0.35)); p.wag += 1.5 * k; }
    if (name === 'leopard' && !n) { const k = hold(s, 0.3, 1.3, 0.5); p.jaw = Math.max(p.jaw, 0.8 * hold(s - 0.1, 0.35, 0.8, 0.45)); p.tongue = Math.max(p.tongue, 0.4 * k); p.head[1] -= 0.18 * k; glad(p, hold(s - 0.3, 0.25, 0.4, 0.35)); }
    if (name === 'leopard' && n) { const k = hold(s, 0.35, 1.7, 0.6); p.head[2] += 0.26 * k; p.tail[0] += 0.5 * k; p.tail[1] += 0.5 * Math.sin(s * 4) * k; p.smile = mix(p.smile, 1, k); glad(p, hold(s - 0.2, 0.3, 0.5, 0.35)); }
    if (name === 'goat' && !n) { const k = clamp01((s - 0.03) / 0.70); if (k > 0 && k < 1) p = blend(p, leap(p, H, k, { high: 0.16, stiff: 1 }), once(k)); p.jaw = Math.max(p.jaw, 0.5 * hold(s - 0.75, 0.12, 0.5, 0.25)); }
    if (name === 'goat' && n) { p.head[1] += 0.55 * hold(s, 0.25, 0.25, 0.3) + 0.55 * hold(s - 0.75, 0.25, 0.25, 0.3); p.neck[1] += 0.25 * hold(s, 0.25, 1.0, 0.4); }
  } return p;
}
/** Girl or grandfather: first a wave and a laugh, then clapping hands (or, with him, the greeting of both palms). */
export function people(who, s, list, child) {
  if (!s || !list.length) return s; const arms = (s.arms ?? [[], []]).map((a) => [...a]), face = { ...s.face }; let look = s.look; for (const [n, q] of list) { const k = hold(q, 0.28, 1.7, 0.5); if (!n) arms[who === 'rani' ? 1 : 0].push([k, (p, i) => HAATH.wave(p, i, q)]); else for (const i of [0, 1]) arms[i].push([k, (p, h) => (who === 'rani' ? HAATH.clap(p, h, q) : HAATH.namaste(p, h))]); face.laugh = Math.max(face.laugh ?? 0, 0.85 * k); face.oh = (face.oh ?? 0) * (1 - k); if (k > 0.4) look = child; } return { ...s, arms, face, look };
}

/* -- followed softly -- */
const KEYS = ['x', 'y', 'z', 'yaw', 'hip', 'pitch', 'roll', 'arch', 'side', 'neck', 'head', 'feet', 'earL', 'earR', 'tail', 'wag', 'flick', 'jaw', 'smile', 'tongue', 'curl', 'brow', 'sniff', 'squash', 'shake', 'wings', 'flap'], EYES = ['lid', 'wide'];
const flat = (p) => { const l = []; for (const k of KEYS) { const v = p[k] ?? 0; if (Array.isArray(v)) l.push(...v.flat()); else l.push(v); } for (const k of EYES) l.push(p.eyes[k] ?? 0); return l; };
const laid = (p, d) => { let i = 0; const q = { ...p, eyes: { ...p.eyes } }; for (const k of KEYS) { const v = p[k] ?? 0; q[k] = Array.isArray(v) ? v.map((w) => (Array.isArray(w) ? w.map((u) => u + d[i++]) : w + d[i++])) : v + d[i++]; } for (const k of EYES) q.eyes[k] = clamp01((p.eyes[k] ?? 0) + d[i++]); return q; };
export class Ease {
  constructor() { this.of = {}; }
  /** `p`: what it does anyway; `q`: with its answer. Given back: `p` and the softly followed difference. */
  follow(name, p, q, dt) {
    const s = this.of[name]; if (p === q && !s) return p; const a = flat(p), b = flat(q), st = s ?? (this.of[name] = { u: a.map(() => 0), v: a.map(() => 0) }), k = 1 - Math.exp(-dt / 0.045); let most = 0;
    for (let i = 0; i < a.length; i += 1) { let d = b[i] - a[i]; if (i === 3) d += TAU * Math.round((st.v[3] - d) / TAU); /* once round is where it was */ st.u[i] += (d - st.u[i]) * k; st.v[i] += (st.u[i] - st.v[i]) * k; most = Math.max(most, Math.abs(i === 3 ? st.v[3] - TAU * Math.round(st.v[3] / TAU) : st.v[i])); }
    if (p === q && most < 0.0004) { delete this.of[name]; return p; } const r = laid(p, st.v); r.eyes.happy = q.eyes.happy; return r;
  }
  fresh() { this.of = {}; }
}
