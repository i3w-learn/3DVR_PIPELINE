/**
 * How the hare, the tortoise and the snail of "The Hare and the Tortoise" (pagdandi.js) answer
 * a touch. Each answer is laid over what they are doing anyway, comes from nothing
 * and goes back to nothing; a first and a second touch have two answers:
 *
 *   the hare       a hop, his ears fly          ·  up he goes and boxes the air, his ears dance
 *     (he goes)    his ears wave, he is glad   ·  he looks round at us and laughs
 *     (he sleeps)  a deep snore, he turns       ·  his foot kicks, an ear twitches
 *   the tortoise   draws in his head, peeps out ·  a happy face, he waves a foot
 *     (he goes)    skips and is glad            ·  nods, and goes on
 *   the snail      waves the leaf               ·  into his house and out again
 */
import { blend, clamp01, smooth } from './pagdandi-stuff.js';
import { hold, swing } from './pagdandi-touch.js';

const lay = (p, more, k) => { if (k <= 0) return; if (more.eyes) more.eyes = { ...p.eyes, ...more.eyes }; Object.assign(p, blend(Object.fromEntries(Object.keys(more).map((n) => [n, p[n]])), more, k)); };
const GLAD = { lid: 1, happy: 1, soft: 0.5 }, add = (list, ...more) => list.map((v, i) => v + (more[i] ?? 0));
export function hareAnswers(p, touch) {
  // How far he sleeps, runs, or is about: each answer counts by that much, so none breaks off when he starts to run or falls asleep.
  const z = smooth(p.sleep), r = clamp01(p.run) * (1 - z), up1 = (1 - z) * (1 - clamp01(p.run));
  touch.of('hare', (n, t) => {
    if (z > 0) {
      if (n) { const k = z * swing(t, 5, 2.0) * smooth(t / 0.12); p.footL = add(p.footL, 0, 0.1 * Math.abs(k), 0.12 * k); p.earR = add(p.earR, -0.5 * z * hold(t, 0.14, 0.5, 0.6) + 0.35 * k, 0, -0.4 * k); }
      else { const k = z * hold(t, 0.18, 1.1, 1.2); p.puff += 2.4 * k; p.jaw += 0.45 * z * hold(t, 0.15, 0.9, 0.5); p.hip += 0.02 * k; p.roll += 0.12 * k; p.head = add(p.head, -0.42 * k, -0.06 * k, -0.26 * k); p.earL = add(p.earL, -0.5 * z * hold(t, 0.1, 0.35, 0.5), 0.3 * k); }
    }
    if (r > 0) { const w = r * swing(t, 3.2, 1.5) * smooth(t / 0.12), k = r * hold(t, 0.14, 0.5, 0.5); p.earL = add(p.earL, -0.22 * k, 0.4 * w); p.earR = add(p.earR, -0.22 * k, -0.4 * w); lay(p, n ? { smile: 1, jaw: 0.5 } : { smile: 1, jaw: 0.5, eyes: { ...GLAD } }, r * hold(t, 0.16, 0.8, 0.4)); if (n) p.head = add(p.head, -0.55 * Math.sign(Math.sin(p.yaw)) * k, -0.08 * k, 0.12 * w); }
    if (up1 <= 0) return;
    if (n) { const q = up1 * hold(t, 0.2, 1.5, 0.45), c = Math.abs(Math.sin(t * 9)), d = Math.sin(t * 9) * q; lay(p, { hip: 0.22, hz: -0.13, pitch: 0.3, bend: 0.16, handL: [0.07, 0.66 + 0.08 * c, 0.2 + 0.08 * c, 1], handR: [-0.07, 0.74 - 0.08 * c, 0.28 - 0.08 * c, 1], elbow: [0.4, 0.4], palmL: [0.5, 0, 0], palmR: [0.5, 0, 0], smile: 1, jaw: 0.35 }, q); p.earL = add(p.earL, 0.5 * d, 0.15 * q); p.earR = add(p.earR, -0.5 * d, 0.15 * q); p.side += 0.1 * d; return; }
    const h = (q, d) => (q > 0 && q < d ? Math.sin((q / d) * Math.PI) ** 1.5 : 0), up = up1 * (h(t - 0.12, 0.44) + 0.55 * h(t - 0.64, 0.36)), dip = up1 * (h(t, 0.16) + 0.6 * h(t - 0.54, 0.14) + 0.5 * h(t - 0.98, 0.18));
    p.y += 0.2 * up; p.squash += 0.7 * dip - 0.5 * up; p.hip -= 0.07 * dip; p.footL = add(p.footL, 0, -0.05 * up, -0.05 * up, 0.35 * up); p.footR = add(p.footR, 0, -0.05 * up, -0.05 * up, 0.35 * up); lay(p, { eyes: { ...GLAD }, smile: 1, jaw: 0.6, handL: [0.13, 0.66, 0.24, 1], handR: [-0.13, 0.64, 0.25, 1], elbow: [0.6, 0.6] }, up1 * hold(t, 0.18, 0.95, 0.35)); p.earL = add(p.earL, 0.5 * up - 0.3 * dip, 0.3 * up); p.earR = add(p.earR, 0.5 * up - 0.3 * dip, 0.3 * up);
  });
}
export function tortAnswers(p, touch, going = false) {
  const near = smooth((p.yaw - 0.95) / 0.45); // from the side he waves the foot that is nearer to us
  touch.of('tort', (n, t) => {
    // While he is on his way he never stops: cheered he skips and is glad, or nods to his friends.
    if (going) { const k = hold(t, 0.14, 1.2, 0.5), b = Math.abs(Math.sin(t * 7.5)) * hold(t, 0.1, 0.8, 0.4); lay(p, { eyes: { ...GLAD }, smile: 1, jaw: 0.4 }, k); p.up += (n ? 0.012 : 0.05) * b; p.roll += (n ? 0.02 : 0.07) * Math.sin(t * 15) * hold(t, 0.1, 0.8, 0.4); p.head = add(p.head, (n ? 0.45 : 0.2) * k, n ? 0.2 * Math.sin(t * 11) * k : -0.12 * k); p.neck = add(p.neck, 0, 0.7 * k); p.tail += 0.7 * swing(t, 4, 1.4); return; }
    if (n) { const k = hold(t, 0.2, 1.9, 0.45), w = Math.sin(t * 9); lay(p, { eyes: { ...GLAD }, smile: 1, jaw: 0.35, neck: [0.1, 1.2] }, k); p.head = add(p.head, 0, -0.1 * k, 0.12 * w * k); for (const [a, q] of [['armR', near * k], ['armL', (1 - near) * k]]) p[a] = add(p[a], 0.05 * q, 0.12 * q, (0.12 + 0.05 * w) * q, -0.9 * q); p.roll += (2 * near - 1) * 0.07 * k; return; }
    const k = hold(t, 0.18, 0.85, 0.3), peep = smooth((t - 1.05) / 0.4) * (1 - smooth((t - 1.9) / 0.4)); p.neck = [p.neck[0] * (1 - k) - 2.3 * k + 0.5 * peep, p.neck[1] * (1 - k) - 1.7 * k + 0.6 * peep]; p.up -= 0.035 * k; p.head = [p.head[0] * (1 - k) + 0.2 * peep, p.head[1] * (1 - k), p.head[2] * (1 - k) + 0.16 * peep]; lay(p, { eyes: { wide: 0.9 } }, peep); p.tail += 0.6 * swing(t, 4, 1.6);
  });
}
export function snailAnswers(p, touch) {
  touch.of('snail', (n, t) => { if (n) { p.in = Math.max(p.in, hold(t, 0.18, 0.9, 0.5)); lay(p, { eyes: { wide: 1 } }, clamp01(hold(t - 0.9, 0.2, 0.7, 0.4))); } else { const k = hold(t, 0.12, 1.7, 0.4); p.flag = p.flag * (1 - k) + 0.35 * k; p.wave += 2.2 * k * Math.sin(t * 12); lay(p, { eyes: { ...GLAD }, jaw: 0.9 }, k); } });
}
