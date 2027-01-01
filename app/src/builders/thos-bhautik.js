/**
 * How the five shapes move in "3D shapes" (thos.js): each because of its form, and as fast as it would.
 *
 * All of it is a sum of the second since the push: no step-by-step engine, so Back, Next and Pause are always right. What rolls turns exactly as far as it goes; a
 * full ball gains 5/7 and a full cylinder 2/3 of the slope's pull; the cube slides against its rubbing and turns over its edge only when it is pushed past the
 * balance; the cone rolls round its own point. Everything comes to true rest and stands or lies ON the board.
 *
 * A place is { at: [x, y, z] of the middle, q: how it is turned }. Registers nothing.
 */
import { E, FORM } from './thos-lakdi.js';
import { clamp01, mix } from './thos-stuff.js';

/** A little under the real pull, so that a small child's eye can follow. */
export const G = 6.6;
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
export const turn = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
export const about = (axis, a) => new THREE.Quaternion().setFromAxisAngle(axis, a);
/** The cylinder laid down across the board. */
export const LYING = about(X, Math.PI / 2);

/** A plank from the high end `a` [x, y] down to `b` [x, y]; both on its upper side. */
export function plank(a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); return { a, b, L, lean: Math.atan2(-dy, dx), u: [dx / L, dy / L], n: [-dy / L, dx / L] }; }
/** Where the middle of something of radius `r` is, `s` metres down the plank and on over the table, whose top is at `low`. */
function along(p, r, s, low) { const bend = r * Math.tan(p.lean / 2), down = p.L - bend; if (s <= down || p.b[1] > low + 0.002) return [p.a[0] + p.u[0] * s + p.n[0] * r, p.a[1] + p.u[1] * s + p.n[1] * r]; return [p.b[0] + bend + (s - down), low + r]; }

/** Rolls from `from` metres below the high end, over the foot and along the table, and comes to rest after `till` metres in all. `share`: 5/7 for a ball, 2/3 for a cylinder. Gives the way and the time of rest. */
export function rolls(p, r, share, { from, till }) {
  const a = share * G * Math.sin(p.lean), bend = r * Math.tan(p.lean / 2), one = p.L - bend - from, t1 = Math.sqrt((2 * one) / a), v = a * t1, two = Math.max(0.01, till - one), slow = (v * v) / (2 * two), t2 = v / slow;
  return { rest: t1 + t2, foot: t1, way: (t) => (t <= 0 ? 0 : t < t1 ? 0.5 * a * t * t : t < t1 + t2 ? one + v * (t - t1) - 0.5 * slow * (t - t1) ** 2 : one + two), speed: (t) => (t <= 0 || t > t1 + t2 ? 0 : t < t1 ? a * t : v - slow * (t - t1)) };
}
const roller = (share, r, lie) => (p, low, { from = 0.08, till = 1.2, z }) => { const m = rolls(p, r, share, { from, till }); return { rest: m.rest, foot: m.foot, at: (t) => { const s = m.way(t), [x, y] = along(p, r, from + s, low); return { at: [x, y, z], q: about(Z, -s / r).multiply(lie) }; } }; };
export const ballRolls = roller(5 / 7, FORM.sphere, new THREE.Quaternion()), drumRolls = roller(2 / 3, FORM.cylinder[0], LYING);

/** The ball leaves a plank whose foot is over the table, falls, and bounces on: each time as high as its rubber gives back. `squash` while it touches. */
export function ballHops(p, low, { from = 0.08, back = 0.80, till = 4, z }) {
  const r = FORM.sphere, a = (5 / 7) * G * Math.sin(p.lean), one = p.L - from, t1 = Math.sqrt((2 * one) / a), v = a * t1, [x0, y0] = along(p, r, p.L, low), vx = v * Math.cos(p.lean); let y = y0, vy = -v * Math.sin(p.lean), t = t1, x = x0; const hops = [], base = low + r;
  for (let i = 0; i <= till; i += 1) { const T = (vy + Math.sqrt(vy * vy + 2 * G * Math.max(0, y - base))) / G, sx = vx * 0.94 ** i; hops.push({ t, x, y, vy, vx: sx, T }); t += T; x += sx * T; y = base; vy = (G * T - hops.at(-1).vy) * back; }
  return { foot: t1, hits: hops.map((h) => h.t + h.T), rest: t, end: [x, base, z], at: (s) => { if (s < t1) { const w = s <= 0 ? 0 : 0.5 * a * s * s, [X0, Y0] = along(p, r, from + w, low); return { at: [X0, Y0, z], q: about(Z, -w / r), squash: 0 }; } const h = [...hops].reverse().find((k) => s >= k.t), k = Math.min(s, t) - h.t, yy = h.y + h.vy * k - 0.5 * G * k * k, near = hops.map((q) => Math.abs(s - q.t - q.T)).reduce((m, d, i) => Math.max(m, clamp01(1 - d / 0.055) * 0.8 ** i), 0), spin = one / r + (s - t1) * (v / r) * 0.85; return { at: [h.x + h.vx * k, Math.max(base, yy), z], q: about(Z, -spin), squash: near }; } };
}
/** A ball dropped on the table: falls from `high` over it, gives back `back` of its speed, and rests. */
export function drops(high, { back = 0.78, n = 6 } = {}) { const hops = [{ t: -Math.sqrt((2 * high) / G), v: Math.sqrt(2 * G * high) }]; let t = -hops[0].t, v = hops[0].v * back; for (let i = 0; i < n; i += 1) { hops.push({ t, v }); t += (2 * v) / G; v *= back; } return { rest: t, at: (s) => { if (s <= 0) return [high, 0]; if (s >= t) return [0, 0]; const h = [...hops].reverse().find((k) => s >= k.t), k = s - h.t, touch = Math.max(0, ...hops.slice(1).map((q) => (q.v / hops[0].v) * clamp01(1 - Math.abs(s - q.t) / 0.05))); return [Math.max(0, h.v * k - 0.5 * G * k * k), touch]; } }; }

/** The cube slides down the plank, its lower edge meets the table, it lies down flat and rests. `rub`: how much it rubs. */
export function cubeSlides(p, low, { from = 0.16, rub = 0.06, till = 0.24, z }) {
  const h = E / 2, a = G * (Math.sin(p.lean) - rub * Math.cos(p.lean)), one = p.L - from - h, t1 = Math.sqrt((2 * one) / a), v = a * t1, two = E + till, slow = (v * v) / (2 * two), t2 = v / slow;
  return { foot: t1, rest: t1 + t2, at: (t) => { const s = t <= 0 ? 0 : t < t1 ? 0.5 * a * t * t : t < t1 + t2 ? one + v * (t - t1) - 0.5 * slow * (t - t1) ** 2 : one + two; if (s <= one) { const c = from + s; return { at: [p.a[0] + p.u[0] * c + p.n[0] * h, p.a[1] + p.u[1] * c + p.n[1] * h, z], q: about(Z, -p.lean) }; }
    // Its front edge goes on over the table, its back edge still lies on the plank.
    const e = Math.min(s - one, E + till), g = Math.min(e, E), tilt = g >= E ? 0 : p.lean - Math.asin(clamp01((g * Math.sin(p.lean)) / E)), fx = p.b[0] + e, c = Math.cos(tilt), n = Math.sin(tilt); return { at: [fx - h * c + h * n, low + h * n + h * c, z], q: about(Z, -tilt) }; } };
}
/** Pushed at its upper edge the cube turns over its lower one: first as the hand goes, from the balance on by its own weight, and lies down with one small rebound. `x`: its middle before. */
export const TIP = (() => { const d = E / Math.SQRT2, k = (G * d) / ((2 / 3) * E * E), push = 0.75, list = []; let a = (47 * Math.PI) / 180, w = 0.9, t = push; const dt = 1 / 240; while (a < Math.PI / 2) { list.push(a); w += k * Math.sin(a - Math.PI / 4) * dt; a += w * dt; t += dt; } const hit = t, back = 0.16, w2 = w * back, T = (2 * w2) / (k * Math.SQRT1_2); return { push, hit, rest: hit + T, angle: (s) => { if (s <= 0) return 0; if (s < push) { const q = s / push; return ((47 * Math.PI) / 180) * (q * q * (3 - 2 * q) * 0.75 + q * q * 0.25) ; } if (s < hit) return list[Math.min(list.length - 1, Math.floor((s - push) / dt))]; if (s < hit + T) { const q = s - hit; return Math.PI / 2 - Math.max(0, w2 * q - 0.5 * k * Math.SQRT1_2 * q * q); } return Math.PI / 2; } }; })();
export function cubeTips(x, low, z, s, way = 1) { const h = E / 2, a = TIP.angle(s), ex = x + way * h, c = Math.cos(a), n = Math.sin(a); return { at: [ex + way * (-h * c + h * n), low + h * n + h * c, z], q: about(Z, -way * a) }; }

/** The cone on its side: it rolls round its own point, which stays where it is, `round` turns in all, slower and slower, to rest. `from`: where its foot points first. */
export const CONE = (() => { const [R, L] = FORM.cone; return { half: Math.atan2(R, L), slant: Math.hypot(R, L), R, L }; })();
export function coneRolls(tip, low, { from = 0, round = 1, long = 2.4 }, t) {
  const { half, slant, R, L } = CONE, k = clamp01(t / long), way = TAU_ * round * (1 - (1 - k) ** 2), a = from + way, axis = new THREE.Vector3(Math.cos(half), Math.sin(half), 0).applyAxisAngle(Y, -a), lie = new THREE.Quaternion().setFromUnitVectors(Y, axis.clone().negate()); const mid = axis.clone().multiplyScalar(L / 2); void mix;
  return { at: [tip[0] + mid.x, low + mid.y, tip[1] + mid.z], q: about(axis, (way * slant) / R).multiply(lie), way };
}
const TAU_ = Math.PI * 2;
/** The path of the foot of the cone: how far it has gone round. */
export const coneWay = (round, long, t) => TAU_ * round * (1 - (1 - clamp01(t / long)) ** 2);
