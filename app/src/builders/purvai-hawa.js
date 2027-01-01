/**
 * THE WIND of "Air around us" (purvai.js). It is never drawn. One number, how strong it blows, runs over the meadow from the child's left to the right like
 * a wave over water; grass, hair, shirts, washing, sail, leaves, ripples all ask the same question, "how strong is it here, now?", and so a gust reaches them
 * one after the other. 0 is still air, 0.5 a breeze, 1 a strong wind.
 *
 * The number is known for the whole lesson beforehand (`Hawa.plan`), so everything is a sum of the second of the step: a pause holds the wind still, Back
 * brings it again. What a child sends with a finger (`push`) is added on top and dies away. The same sum stands in the shaders (`WIND`). Registers nothing.
 */
import { V, clamp, mix, smooth } from './purvai-stuff.js';

/** Which way it blows, and how fast a gust goes over the meadow (metres a second). */
export const WAY = [0.985, 0.17], FAST = 2.6, FROM = 5, MOST = 6.6, STEP = 0.6, MANY = 12;
/** How many seconds after the left edge of the meadow a place feels it. */
export const late = (x, z) => clamp((x * WAY[0] + z * WAY[1] + FROM) / FAST, 0, MOST - 0.01);
const past = { value: new Float32Array(MANY + 1) }, push = { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 99, 0)) };
export const HAWA = { past, push };
const bell = (e) => (e <= 0 ? 0 : smooth(e / 0.3) * Math.exp(-Math.max(0, e - 0.35) * 1.25));
export const WIND = `uniform float past[${MANY + 1}]; uniform vec4 push[4];
float windAt(vec2 p) { float l = clamp((dot(p, vec2(${WAY[0]}, ${WAY[1]})) + ${FROM.toFixed(1)}) / ${FAST.toFixed(1)}, 0.0, ${(MOST - 0.01).toFixed(2)}) / ${STEP.toFixed(1)}; int i = int(l); float w = mix(past[i], past[i + 1], fract(l));
  for (int k = 0; k < 4; k += 1) { if (push[k].w <= 0.0) continue; vec2 d = p - push[k].xy; float r = length(d), e = push[k].z - r / 3.4, along = dot(d, vec2(${WAY[0]}, ${WAY[1]})); if (e > 0.0) w += push[k].w * smoothstep(-1.3, 0.5, along) * exp(-r * 0.05) * smoothstep(0.0, 1.0, e / 0.3) * exp(-max(0.0, e - 0.35) * 1.25); } return w; }`;

/** How far the grass lies over in the waves of a gust, 0 to 1: the same for the blades and for the turf between them. `w`: the wind there. Needs the uniform `beat`. */
export const LIES = `uniform float beat; float lies(vec2 p, float w) { vec2 to = vec2(${WAY[0]}, ${WAY[1]}); float run = dot(p, to), side = dot(p, vec2(-to.y, to.x)), wave = 0.5 + 0.5 * sin(run * 1.55 - beat * 4.03 + 1.1 * sin(side * 0.75 + 0.4 * run) + 0.6 * sin(side * 1.9)); return smoothstep(0.10, 0.75, w) * (0.04 + 0.96 * smoothstep(0.42, 0.95, wave)) * smoothstep(0.0, 0.5, w); }`;

const RATE = 20, HEAD = 8;
export class Hawa {
  /** `steps`: how long each is; `keys(i)`: the wind of step i as [second, strength] at the LEFT EDGE of the meadow. */
  constructor(steps) { this.steps = steps; let from = 0; this.starts = steps.map((s) => { const at = from; from += s; return at; }); this.long = from; this.list = new Float32Array(Math.ceil((from + HEAD + 4) * RATE)); this.sum = new Float32Array(this.list.length); }
/** A gust that is felt early in a step has set out in the step before: what a step says goes before what the one before it had still to say. */
  plan(keys) { const { list, sum, starts, steps } = this, all = []; steps.forEach((_, i) => { const own = keys(i).map(([s, w]) => [starts[i] + s, w]).sort((a, b) => a[0] - b[0]); while (all.length && all.at(-1)[0] > own[0][0] - 0.05) all.pop(); all.push(...own); }); let i = 0; for (let n = 0; n < list.length; n += 1) { const c = n / RATE - HEAD; while (i < all.length - 1 && c >= all[i + 1][0]) i += 1; const [a, u] = all[i], [b, v] = all[Math.min(i + 1, all.length - 1)]; list[n] = c <= a || b <= a ? u : mix(u, v, smooth((c - a) / (b - a))); sum[n] = (n ? sum[n - 1] : 0) + list[n] / RATE; } }
  #read(a, c) { const q = clamp((c + HEAD) * RATE, 0, a.length - 1.001), n = Math.floor(q); return mix(a[n], a[n + 1], q - n); }
  /** The wind so many seconds ago; when a step is begun before its time (`leave`), it goes over softly from what was felt last. */
  #wind(ago) { const v = this.#read(this.list, this.c - ago); if (this.soft >= 1 || !this.was) return v; const q = Math.min(ago / STEP, MANY - 0.001), n = Math.floor(q); return mix(mix(this.was[n], this.was[n + 1], q - n), v, this.soft); }
  leave() { this.was = Array.from(past.value); }
  /** Once a frame: `i` the step, `t` its second, `pushed` what fingers have sent: { x, z, age, much }; `soft`: how much of the new step is there. */
  now(i, t, pushed = [], soft = 1) { this.args = [i, t, pushed, soft]; this.c = this.starts[i] + t; this.soft = this.was ? soft : 1; for (let n = 0; n <= MANY; n += 1) past.value[n] = this.#wind(n * STEP); push.value.forEach((v, n) => { const p = pushed[n]; if (p) v.set(p.x, p.z, p.age, p.much); else v.set(0, 0, 99, 0); }); }
  /** How strong it is at a place; `back`: so many seconds ago. */
  at(x, z, back = 0) { let w = this.#wind(late(x, z) + back); for (const p of push.value) if (p.w > 0) { const dx = x - p.x, dz = z - p.y, r = Math.hypot(dx, dz); w += p.w * smooth((dx * WAY[0] + dz * WAY[1] + 1.3) / 1.8) * Math.exp(-r * 0.05) * bell(p.z - back - r / 3.4); } return w; }
  /** How much wind has gone by at a place since the lesson began: what turns has turned so far. */
  gone(x, z) { let w = this.#read(this.sum, this.c - late(x, z)); for (const p of push.value) if (p.w > 0) { const e = p.z - Math.hypot(x - p.x, z - p.y) / 3.4; if (e > 0) w += p.w * smooth(((x - p.x) * WAY[0] + (z - p.y) * WAY[1] + 1.3) / 1.8) * (e < 0.35 ? 0.5 * e : 0.175 + 0.8 * (1 - Math.exp(-(e - 0.35) * 1.25))); } return w; }
  remove() { past.value.fill(0); for (const p of push.value) p.set(0, 0, 99, 0); }
}
/** The wind as a direction in the room. */
export const blows = (much = 1) => V(WAY[0] * much, 0, WAY[1] * much);
