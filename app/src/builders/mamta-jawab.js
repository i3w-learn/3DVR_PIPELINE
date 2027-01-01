/**
 * How the animals of the farm yard (mamta.js) answer when they are touched. (jawab: an answer.)
 *
 * The first touch and the second have two answers: a mother calls, then does something of her own (the cow rings her bell, the ewe shakes her wool,
 * the dog bows to play, the cat blinks slowly, the hen pecks); a baby jumps, then does its trick. Who sits, lies or walks to its place answers with
 * its head, its ears and its voice only, so nobody ever leaves the ground out of a wrong pose.
 *
 * NOTHING JERKS: what an answer adds is not laid on at once but followed softly (`Ease`), from the pose of the moment and back to it. Registers nothing.
 */
import { hop, leap, peck, strut } from './mamta-chaal.js';
import { TAU, blend, clamp01, hold, mix, smooth, swing } from './mamta-stuff.js';

const BABIES = ['calf', 'lamb', 'puppy', 'kitten', 'chick'], once = (k, a = 0.2, b = 0.8) => smooth(k / a) * (1 - smooth((k - b) / (1 - b)));
const glad = (p, k) => { p.eyes.happy = 1; p.eyes.lid = Math.max(p.eyes.lid, 0.96 * k); };

/** The pose `p` with the answers in `list` ([which, seconds since]) added. `calm`: it sits, lies or is on its way. */
export function answer(name, p, list, a, calm) {
  if (!list.length) return p; p = { ...p, hip: [...p.hip], neck: [...p.neck], head: [...p.head], earL: [...p.earL], earR: [...p.earR], tail: [...p.tail], wings: [...p.wings], eyes: { ...p.eyes } }; const H = a.home, baby = BABIES.includes(name), bird = name === 'hen' || name === 'chick';
  for (const [n, s] of list) {
    if (calm) { const k = hold(s, 0.25, 1.5, 0.55); if (!n) { p.neck[1] -= 0.14 * k; p.head[1] -= 0.20 * k; p.jaw = Math.max(p.jaw, (name === 'cow' ? 0.40 : 0.60) * hold(s - 0.15, 0.18, bird ? 0.5 : 0.95, 0.3)); p.eyes.lid *= 1 - k; } else { p.head[2] += 0.30 * swing(s, 0.9, 0.9); p.head[1] += 0.12 * swing(s, 1.7, 1.1); glad(p, hold(s - 0.15, 0.2, 1.3, 0.35)); p.smile = mix(p.smile, 1, k); } p.earL[1] += 0.3 * k; p.earR[1] += 0.3 * k; p.flick += (baby ? 0.9 : 0.4) * k; if (name === 'cow') p.ring = (p.ring ?? 0) + 0.7 * hold(s, 0.15, 1.3, 0.7); if (bird) p.wings = p.wings.map((w) => Math.max(w, 0.22 * k)); continue; }
    if (name === 'cow' && !n) { const k = hold(s, 0.28, 1.5, 0.5); p.neck[1] -= 0.16 * k; p.head[1] -= 0.22 * k; p.jaw = Math.max(p.jaw, 0.45 * hold(s - 0.18, 0.2, 1.15, 0.3)); p.tongue *= 1 - k; p.earL[1] -= 0.3 * k; p.earR[1] -= 0.3 * k; p.eyes.lid *= 1 - k; p.ring = (p.ring ?? 0) + 0.3 * k; }
    if (name === 'cow' && n) { const k = hold(s, 0.35, 2.3, 0.7), w = Math.sin(s * TAU * 0.72) * k; p.neck[0] += 0.10 * w; p.head[0] += 0.10 * w; p.head[2] += 0.15 * w; p.neck[1] += 0.05 * k; p.ring = (p.ring ?? 0) + 0.85 * hold(s, 0.25, 2.4, 0.9); glad(p, hold(s, 0.25, 2.2, 0.4)); p.smile = mix(p.smile, 1, k); p.flick += 0.4 * k; } // softly from side to side, for the bell
    if (name === 'calf' && !n) { const k = clamp01((s - 0.02) / 0.85); if (k > 0 && k < 1) p = blend(p, leap(p, H, k, { high: 0.17, kick: 0.35, side: 0.2 }), once(k)); }
    if (name === 'calf' && n) { const k = hold(s, 0.15, 1.6, 0.5); p.tail[0] = mix(p.tail[0], 2.2, k); p.flick += 0.8 * k; p.head[2] += 0.32 * swing(s, 1.7, 0.9); p.head[1] += 0.16 * swing(s, 2.6, 1.1); p.neck[1] -= 0.12 * k; glad(p, k); p.side += 0.10 * Math.sin(s * TAU * 2.4) * k; p.smile = mix(p.smile, 1, k); }
    if (name === 'ewe' && !n) { const k = hold(s, 0.2, 1.3, 0.4); p.neck[1] -= 0.18 * k; p.head[1] -= 0.26 * k; p.jaw = Math.max(p.jaw, hold(s - 0.1, 0.15, 1.05, 0.25) * (0.62 + 0.16 * Math.sin(s * 34))); p.eyes.lid *= 1 - k; }
    if (name === 'ewe' && n) { const k = hold(s, 0.12, 1.1, 0.5); p.shake += 0.85 * k; glad(p, k); p.wag += 1.2 * k; p.hip[0] -= 0.012 * k; }
    if (name === 'lamb') { for (const at of n ? [0.02, 0.66] : [0.02]) { const k = clamp01((s - at) / 0.62); if (k > 0 && k < 1) p = blend(p, leap(p, H, k, { high: n ? 0.14 : 0.16, stiff: 1, side: n ? (at > 0.3 ? -0.6 : 0.6) : 0.15 }), once(k, 0.24)); } p.flick += 1.2 * hold(s, 0.1, 1.5, 0.4); p.eyes = { ...p.eyes }; if (n) glad(p, hold(s, 0.12, 1.1, 0.3)); }
    if (name === 'dog' && !n) { for (const at of [0.05, 0.50]) { const k = hold(s - at, 0.10, 0.18, 0.16); p.jaw = Math.max(p.jaw, 0.55 * k); p.neck[1] -= 0.12 * k; p.head[1] -= 0.18 * k; p.hip[0] += 0.012 * k; } p.flick += 1.2 * hold(s, 0.15, 1.8, 0.6); p.smile = mix(p.smile, 1, hold(s, 0.2, 1.6, 0.5)); } // she barks twice
    if (name === 'dog' && n) { const k = hold(s, 0.32, 1.7, 0.45); p.pitch += 0.36 * k; p.hip = [p.hip[0] - 0.035 * k, p.hip[1] - 0.09 * k]; p.feet = p.feet.map(([x, y, z, f, o], i) => (i < 2 ? [x * (1 + 0.15 * k), y, z + 0.075 * k, f - 0.55 * k, o] : [x, y, z, f, o])); p.neck[1] -= 0.30 * k; p.head[1] -= 0.22 * k; p.flick += 1.6 * k; p.jaw = Math.max(p.jaw, 0.28 * k); p.tongue = Math.max(p.tongue, 0.4 * k); p.smile = mix(p.smile, 1, k); } // "come and play": down in front, tail up
    if (name === 'puppy' && !n) { for (const at of [0.02, 0.56]) { const k = clamp01((s - at) / 0.52); if (k > 0 && k < 1) p = blend(p, leap(p, H, k, { high: 0.095, kick: 0.3, side: at > 0.3 ? -0.4 : 0.4 }), once(k, 0.24)); } p.flick += 1.5 * hold(s, 0.1, 1.6, 0.4); p.jaw = Math.max(p.jaw, 0.6 * hold(s - 0.2, 0.1, 0.25, 0.15)); }
    if (name === 'puppy' && n) { const k = clamp01(s / 1.7), on = once(k, 0.12, 0.85); p.yaw += TAU * smooth(k); p.side += 0.42 * on; p.neck[0] += 0.35 * on; p.head[0] += 0.45 * on; const f = k * 6; p.feet = p.feet.map(([x, y, z, q, o], i) => { const u = Math.max(0, Math.sin((f + (i === 0 || i === 3 ? 0 : 0.5)) * TAU)) * on; return [x, y + 0.022 * u, z, q + 0.6 * u, o + 0.3 * u]; }); p.tail[1] += 0.6 * on; } // round and round after its own tail
    if (name === 'cat' && !n) { const k = hold(s, 0.2, 0.95, 0.4); p.jaw = Math.max(p.jaw, 0.85 * hold(s - 0.08, 0.16, 0.6, 0.25)); p.neck[1] -= 0.12 * k; p.head[1] -= 0.22 * k; p.earL[1] -= 0.25 * k; p.earR[1] -= 0.25 * k; p.eyes.lid *= 1 - k; }
    if (name === 'cat' && n) { const k = hold(s, 0.4, 1.7, 0.6); glad(p, hold(s - 0.1, 0.5, 1.4, 0.6)); p.arch += 0.42 * k; p.tail[0] += 0.35 * k; p.head[2] += 0.18 * k; p.smile = mix(p.smile, 1, k); }
    if (name === 'kitten' && !n) { const k = clamp01((s - 0.28) / 0.50), low = hold(s, 0.12, 0.26, 0.1); p.hip[0] -= 0.016 * low; p.roll += 0.10 * Math.sin(s * 40) * low; if (k > 0 && k < 1) p = blend(p, leap(p, H, k, { high: 0.085, kick: 0.4 }), once(k)); p.eyes = { ...p.eyes, wide: Math.max(p.eyes.wide, hold(s, 0.1, 0.8, 0.3)) }; }
    if (name === 'kitten' && n) { const k = hold(s, 0.15, 1.4, 0.4); p.arch += 0.95 * k; p.hip[0] += 0.018 * k; p.tail[0] = mix(p.tail[0], 1.3, k); p.tail[1] += 0.15 * Math.sin(s * 14) * k; p.y += 0.016 * Math.abs(Math.sin(s * 7)) * k; p.x += 0.03 * Math.sin(s * 5) * k; p.eyes.wide = Math.max(p.eyes.wide, k); }
    if (name === 'hen' && !n) { const k = hold(s, 0.14, 0.75, 0.35); p.wings = p.wings.map((w) => Math.max(w, 0.95 * k)); p.flap = Math.max(p.flap, 0.75 * k); p.hip[0] += 0.014 * k; for (const at of [0.05, 0.35, 0.65]) p.jaw = Math.max(p.jaw, 0.8 * hold(s - at, 0.07, 0.12, 0.08)); p.neck[1] -= 0.20 * k; }
    if (name === 'hen' && n) for (const at of [0.05, 0.75]) p = peck(p, hold(s - at, 0.18, 0.26, 0.22));
    if (name === 'chick' && !n) { for (const at of [0.02, 0.44]) { const k = clamp01((s - at) / 0.40); if (k > 0 && k < 1) p = blend(p, hop(p, H, k, 0.045, 0.8), once(k, 0.15, 0.85)); } for (const at of [0.05, 0.3, 0.55]) p.jaw = Math.max(p.jaw, 0.9 * hold(s - at, 0.05, 0.1, 0.06)); }
    if (name === 'chick' && n) { const k = clamp01(s / 1.9), on = once(k, 0.12, 0.88), e = smooth(k), t = e * TAU, r = 0.075; const q = strut(p, H, e * TAU * r, { long: 0.075, high: 0.018, nod: 0.5, wag: 2 }); p = blend(p, { ...q, wings: [0.7, 0.7], flap: 0.8 }, on); const c = Math.cos(p.yaw), d = Math.sin(p.yaw), X = r * (1 - Math.cos(t)), Z = r * Math.sin(t); p.x += X * c + Z * d; p.z += -X * d + Z * c; p.yaw += t; }
  } return p;
}

/* -- followed softly -- */
const KEYS = ['x', 'y', 'z', 'yaw', 'hip', 'pitch', 'roll', 'arch', 'side', 'neck', 'head', 'feet', 'earL', 'earR', 'tail', 'wag', 'flick', 'jaw', 'smile', 'tongue', 'curl', 'brow', 'sniff', 'squash', 'shake', 'wings', 'flap', 'ring'], EYES = ['lid', 'wide'];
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
