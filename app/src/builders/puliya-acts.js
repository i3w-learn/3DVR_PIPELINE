/**
 * What happens in each step of "The Greedy Dog" (puliya.js), word by word: what the dog does, where the bone, the pot and the leaf are, and
 * where the view stands. Everything is a sum of the step's own second; the seconds of the words come with the plan
 * (tools/build/dog-times.json), so every act lies on its word in each language.
 *
 * Places are in the space of the set: metres, 0 in the middle of the bridge, -x the lane, +x home. Registers nothing.
 */
import { NEAR, back, relay } from './puliya-near.js';
import { SIT, STAND, as, regard, trot, turning, walk } from './puliya-dog.js';
import { deck, floor, ground } from './puliya-place.js';
import { LEVEL } from './puliya-water.js';
import { TAU, after, blend, clamp01, during, mix, smooth, swing as swingOut, track } from './puliya-stuff.js';

/** Where he begins and ends in each step; where things lie. */
export const SPOT = { sit: [-0.12, 0], bank: [-2.0, 0], look: [-0.24, 0.085], on: [-1.42, 0] };
export const POT = [-2.33, 0.3, 1.12], LEAF = [-1.62, 0.175], DIG = [-1.6, 0.17];
/** How he stands when his nose is at the ground, and how he lies on his elbows at the edge of the planks, both paws holding on, his behind up, his head over the edge; and how he looks up from there to the child. */
const SNIFF = as({ hip: [-0.015, -0.01], pitch: 0.27, neck: [0, 2.0], head: [0, 1.02, 0], tail: [0.45, 1, 0], out: [0.12, 0.12, 0.08, 0.08], smile: 0 });
const YAW = 0.82, OVER = as({ hip: [-0.03, -0.02], pitch: 0.56, elbow: 1, grip: [1, 1], neck: [0, 1.9], head: [-0.1, 0.7, 0.05], paws: [[0.135, 0, 0.26, 0], [-0.15, 0, 0.13, 0], [0.1, 0, -0.25, 0], [-0.1, 0, -0.25, 0]], out: [0.1, 0.1, 0.2, 0.2], tail: [1.0, 1.3, 0], smile: 0.1 }), UP = { neck: [-0.25, 1.68], head: [-0.65, 0.12, 0.1], jaw: 0.17 };
/** Where the other dog is: straight under his own face; where his own bone is before his eyes. */
const OTHER = [-0.02, -0.42, 0.42], OWN = [0.05, -0.05, 0.5];
/** Where the bone falls into the water, and where it comes to rest on the bed [across, ahead]; where he sits at home; his bowl; the piece for the bird. */
export const FALL = [0.36, 0.5], BED = [0.47, 0.55], HOME = [1.93, 0], BOWL = [2.1, 0, 0.3], CRUMB = [1.76, 0, 0.25], MOUTH = [0.02, 0.05, 0.34], LIP = [0.035, -0.02, 0.325];
const CARRY = { jaw: 0.25, smile: 0.35 };
/** The same places in a headset, where the banks lie nearer together (puliya-near.js). */
const LAID = [[SPOT.sit, [-0.5, 0]], [SPOT.bank, [-1.18, 0]], [SPOT.on, [-0.85, 0]], [POT, [-1.51, 0.3, 1.12]], [LEAF, [-0.8, 0.175]], [DIG, [-0.78, 0.17]], [HOME, [1.13, 0]], [BOWL, [1.32, 0, 0.32]], [CRUMB, [1.04, 0, 0.36]]];
export const layActs = (on) => relay(LAID, on);
/** How much of his mirror picture there is: only over the water. */
export const wet = (x) => smooth((1.6 - Math.abs(NEAR.on ? back(x, 0) : x)) / 0.42);
/** A way through points in time, without stopping at each: [second, value] in turn. */
export function glide(t, keys) {
  const n = keys.length; if (t <= keys[0][0]) return keys[0][1]; if (t >= keys[n - 1][0]) return keys[n - 1][1]; let i = 0; while (t > keys[i + 1][0]) i += 1; const slope = (j) => { if (j === 0 || j === n - 1) return 0; const a = (keys[j][1] - keys[j - 1][1]) / (keys[j][0] - keys[j - 1][0]), b = (keys[j + 1][1] - keys[j][1]) / (keys[j + 1][0] - keys[j][0]); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); }, [t0, a] = keys[i], [t1, b] = keys[i + 1], h = t1 - t0, k = (t - t0) / h, k2 = k * k, k3 = k2 * k; return a * (2 * k3 - 3 * k2 + 1) + b * (3 * k2 - 2 * k3) + slope(i) * h * (k3 - 2 * k2 + k) + slope(i + 1) * h * (k3 - k2);
}
const wave = (k) => (k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k));

/**
 * In a headset: where the child stands in each step. Never up or down, and less than half a metre from one step to the
 * next (one metre here is 1.6 in the room). It glides there slowly while a step begins; where he walks over the bridge it goes with him.
 */
const EYES = 0.3375, WORN = { hello: [-0.48, EYES, 1.25], hungry: [-0.78, EYES, 1.25], bone: [-0.78, EYES, 1.25], bridge: [-0.49, EYES, 1.32], look: [-0.2, EYES, 1.39], greedy: [0.06, EYES, 1.35], splash: [0.22, EYES, 1.4], down: [0.18, EYES, 1.27], sad: [0.47, EYES, 1.26], moral: [0.77, EYES, 1.27] };

export class Acts {
  constructor(plan) { this.steps = plan.steps; this.lang = 'en'; this.bar = 0.577; }
  at(i, name) { const a = this.steps[i].at[name]; return a?.[this.lang] ?? a?.en ?? 0; }
  /** When the word of a step is written: `steps[i].wordAt` in the language that is heard. */
  word(i) { const w = this.steps[i].wordAt; return (w[this.lang] ?? w.en) - 0.06; }

  /* ---------------------------------------------------------- where we look from -- */

  /** Where the child's eye is, in the set. `still`: in a headset it goes nowhere within a step and never up or down. */
  view(i, t, still = false) {
    const act = this.steps[i].act; if (still) { const go = act === 'bridge' || act === 'sad' ? after(t, this.at(i, 'walked') - 0.2, 3.4) : 1; return go < 1 ? blend(WORN[this.steps[i - 1].act], WORN[act], go) : WORN[act]; } const low = clamp01((0.577 - this.bar) / 0.13), c = (n) => this.at(i, n); let v;
    if (act === 'hello') v = [0.14, 0.205, 1.28];
    else if (act === 'hungry') v = [-1.7, 0.34, 1.17];
    else if (act === 'bone') v = [-1.6, 0.35, 1.18 - 0.05 * after(t, c('bone'), 1.6)];
    else if (act === 'bridge') v = [mix(-0.94, 0.1, after(t, c('walked'), 6)), 0.15, 1.4];
    else if (act === 'look' || act === 'greedy' || act === 'splash') return act === 'look' ? track(t, [[0, [0.1, 0.16, 1.44]], [c('looked') - 0.15, [0.12, 0.14, 1.42]], [c('looked') + 1.5, this.over()]]) : this.over();
    else if (act === 'down') return track(t, [[c('noother') + 0.1, this.above()], [c('noother') + 1.8, this.over()]]);
    else if (act === 'sad') v = [mix(0.12, this.gone(i) + 0.24, after(t, c('walked') - 0.2, 5)), 0.2, 1.36]; else v = [2.16, 0.27, mix(1.4, 1.08, after(t, 1.45, 1.3))];
    // More rows of words below: the view goes back and a little down, so that feet and faces stay clear of them.
    v = [v[0], v[1] - 0.035 * low * (v[1] > 0.2 ? 1.5 : 0.3), v[2] * (1 + 0.1 * low)]; return v;
  }

  /** Near over the water, so far away that both dogs are seen whole above the words, however many rows those have. */
  over() { const bar = Math.max(0.33, Math.min(0.567, this.bar)); return [0.15, -0.108, 0.29 + 0.72 / bar + 1.5 * Math.max(0, 0.565 - bar)]; }

  /** Higher, and farther back: from here one sees through the water down to the sand. */
  above() { return [0.2, 0.1, 0.55 + 0.6 / (Math.max(0.33, Math.min(0.567, this.bar)) - 0.05)]; }

  /* ------------------------------------------------------------------- the dog -- */

  /** `w`: { child: where the child's eye is in the set, clock }. */
  dog(i, t, w) {
    const act = this.steps[i].act, p = (this[act] ?? this.waits).call(this, i, t, w); if (p.elbow > 0) p.earR = blend(p.earR, [p.earR[0] * 0.5 - 0.2, Math.max(p.earR[1], 0.5), p.earR[2]], p.elbow); /* bent over the water his tall ear falls forward and out: so the other one's is seen whole too */ return p;
  }
  /** He goes along x by `keys`, standing where nothing moves: the gait grows out of how he stands. `quick`: a run instead of a walk. */
  goes(t, keys, from, { quick = 0, long, high } = {}) {
    const x = glide(t, keys), v = Math.abs(glide(t + 0.03, keys) - glide(t - 0.03, keys)) / 0.06, s = Math.abs(x - keys[0][1]), k = smooth(v / 0.16), q = quick * smooth((v - 0.35) / 0.4), still = { ...from, x, y: floor(x, from.z) }; if (k < 0.001) return still; const step = walk(s, { from: still, long: long ?? 0.46, high: high ?? 0.045 }), run = q > 0 ? trot(s, { from: still, long: 0.8, high: 0.085 }) : step, g = q > 0 ? blend(step, run, q) : step; return { ...still, ...blend(still, g, k), y: still.y };
  }

  hello(i, t, w) {
    const hello = this.at(i, 'hello'), story = this.at(i, 'story'), name = this.at(i, 'name'), come = 1.42, seat = after(t, 1.72, 0.62); let p = this.goes(t, [[-1.05, SPOT.sit[0] - 1.5], [come, SPOT.sit[0]]], as({ yaw: 1.5, tail: [0.95, 1.4, 0], smile: 0.8 }), { quick: 1 }); p = turning(p, (t - come + 0.12) / 0.55, 1.5, 0.72, 2);
    p = blend(p, { ...SIT, x: p.x, y: p.y, z: 0, yaw: 0.72 }, seat); p = regard(p, w.child, after(t, hello - 0.32, 0.4), { tilt: 0.05 });
    // Hello: ears up, a laughing mouth. The tail beats the planks. On the name one paw goes up.
    const glad = during(t, hello - 0.15, 2.2, 0.3) + during(t, name + 0.35, name + 2.0, 0.3), up = during(t, name - 0.12, name + 1.35, 0.32), beat = seat * after(t, story - 0.5, 0.4), hit = Math.abs(Math.sin((t - story) * Math.PI * 2.3)); p.jaw = 0.34 * during(t, hello - 0.2, story + 0.9, 0.3) + 0.3 * during(t, name + 0.1, name + 2.6, 0.35); p.tongue = 0.75 * smooth(p.jaw / 0.25); p.pant = smooth(p.jaw / 0.2); p.smile = 0.9; p.wag = 0.9; p.tail = [p.tail[0] + 0.38 * hit * beat, p.tail[1], p.tail[2] + 0.0]; p.quick = 0.3 * glad;
    p.eyes = { ...p.eyes, happy: 1, lid: during(t, name + 0.55, name + 1.7, 0.16), soft: 0.3 }; if (up > 0) { const [x, y, z, a] = p.paws[0]; p.paws = [...p.paws]; p.paws[0] = [mix(x, 0.1, up), y + 0.2 * up + 0.03 * Math.sin(t * 11) * up, mix(z, 0.23, up), a + 0.7 * up]; p.head = [p.head[0], p.head[1], p.head[2] - 0.2 * up]; }
    p.head = [p.head[0], p.head[1] + 0.1 * wave((t - hello + 0.05) / 0.5), p.head[2] + 0.14 * during(t, story, name - 0.3, 0.4)]; p.earR = [0, 0.02, 0]; p.open = during(t, hello - 0.2, hello + 1, 0.15) + during(t, name - 0.4, name + 2, 0.15); return p;
  }

  hungry(i, t, w) {
    const hungry = this.at(i, 'hungry'), looked = this.at(i, 'looked'), here = this.at(i, 'here'), there = this.at(i, 'there'), arrive = Math.min(1.8, hungry - 0.55), [bx, bz] = SPOT.bank;
    let p = this.goes(t, [[0.3, SPOT.sit[0]], [arrive, bx]], as({ yaw: -1.45, tail: [0.5, 1, 0] }), { quick: 1 }); p.yaw = -1.45; if (t < 0.62) p = turning(p, (t + 0.03) / 0.65, 0.72, -1.45, 3); if (t > arrive - 0.22) p = turning(p, (t - arrive + 0.22) / 0.9, -1.45, 0.5, 4); p.z = mix(0, bz, after(t, 0.3, 1));
    p = regard(p, w.child, during(t, 0.5, hungry - 0.1, 0.4) * 0.8);
    // Hungry: his belly growls. He looks round at it, both ears go up, and then he looks at us.
    const b = during(t, hungry - 0.2, looked - 0.1, 0.25), growl = during(t, hungry + 0.02, hungry + 0.75, 0.12), side = during(t, hungry - 0.12, hungry + 0.62, 0.22), us = during(t, hungry + 0.62, looked + 0.05, 0.25); p.belly = 0.35 + 0.5 * growl + 0.28 * growl * Math.sin(t * 38); p.neck = [mix(p.neck[0], -0.75, side), mix(p.neck[1], 0.6, side)]; p.head = [mix(p.head[0], -1.7, side), mix(p.head[1], 0.7, side), -0.12 * side]; p.spot = blend(p.spot, [bx - 0.12, 0.35, bz + 0.12], side); p = regard(p, w.child, us, { tilt: 0.16 }); p.earL = [0, 0, mix(0, -1.7, b)]; p.earR = [0, 0.02, 0]; p.eyes = { ...p.eyes, wide: 0.15 + 0.75 * b, soft: 0 }; p.brow = [0.95 * b, 0.1 * b]; p.smile = mix(0.25, -0.35, after(t, hungry - 0.2, 0.3));
    // Here: the nose along the ground and into the pot. There: the leaf, and his breath blows it away.
    const low = Math.min(looked - 0.15, here - 0.72), down = after(t, low, 0.42) * (1 - after(t, there + 1.15, 0.5)), go = after(t, there - 0.3, 0.36), late = Math.max(0.3, here - low - 0.45), seek = clamp01((t - low - 0.2) / late), swing = 0.5 * smooth((late - 0.5) / 0.5) * Math.sin(seek * TAU * Math.max(1, Math.round(late / 0.9))) * smooth(seek * 5) * smooth((1 - seek) * 5), way = mix(-0.98 + 0.25 * (1 - smooth(seek)) + swing * 0.55, 0.62, go), nudge = wave((t - here + 0.06) / 0.4), blow = wave((t - there - 0.12) / 0.45); let s = { ...SNIFF, x: p.x, y: p.y, z: p.z, yaw: p.yaw, neck: [way * 0.75, 2.0 - 0.18 * go], head: [way, 1.02 + 0.1 * Math.sin(t * 15) * 0.12 - 0.3 * nudge, 0], brow: [0.35, 0], spot: go > 0.5 ? [LEAF[0], 0.03, LEAF[1]] : [POT[0], 0.1, POT[1]], sniff: 1, tail: [0.55, 1.1, 0], wag: 0.35 }; s.hip = [s.hip[0], s.hip[1] + 0.03 * nudge - 0.02 * blow]; s.head[1] += 0.14 * blow; s.puff = 0.6 * during(t, there - 0.1, there + 0.2, 0.15); p = blend(p, s, down); p.sniff = down;
    // Nothing. He looks at us; and waits.
    const end = after(t, there + 1.25, 0.55); p = regard(p, w.child, end, { tilt: 0.2 * Math.sin((t - there) * 0.9) * 0.6 + 0.12 }); p.brow = [mix(p.brow[0], 2.0, end), mix(p.brow[1], -0.7, end)]; p.earL = blend(p.earL, [0.35, 0.1, 0.25], end); p.earR = blend(p.earR, [0.5, 0.25, 0.25], end); p.smile = mix(p.smile, -0.95, end); p.eyes = { ...p.eyes, wide: mix(p.eyes.wide, 0.35, end), sad: 0.6 * end, wet: 0.35 * end }; p.tail = blend(p.tail, [0.1, 0.4, 0], end); p.wag = mix(p.wag, 0.12, end); p.belly = mix(p.belly, 0.55, end); { /* while he waits he licks his lips, and looks into the pot once more */ const q = t - there - 1.9, lick = q > 0 ? during(q % 3.3, 0.5, 1.35, 0.2) : 0, pot = q > 0 ? during(q % 6.6, 2.4, 3.5, 0.35) : 0; p.jaw = Math.max(p.jaw, 0.2 * lick); p.tongue = Math.max(p.tongue, 0.95 * lick); p = regard(p, [POT[0] + 0.1, 0.12, POT[1] + 0.05], pot, { tilt: 0.1 }); } p.open = during(t, hungry - 0.2, looked, 0.15) + during(t, there + 1.3, there + 2.6, 0.2); return p;
  }

  bone(i, t, w) {
    const found = this.at(i, 'found'), bone = this.at(i, 'bone'), picked = this.at(i, 'picked'), happy = this.at(i, 'happy'), [bx, bz] = SPOT.bank, Y = 0.98; let p = as({ x: bx, y: floor(bx), z: bz, yaw: Y, tail: [0.95, 1.3, 0], wag: 0.6 }); if (t < 0.45) p = turning(p, (t + 0.02) / 0.45, 0.5, Y, 1);
    // He digs, one paw after the other, and the earth flies behind him.
    const dig = 1 - after(t, found - 0.05, 0.25), f = t * 3; if (dig > 0) { const d = { ...SNIFF, x: p.x, y: p.y, z: p.z, yaw: p.yaw, hip: [0.0, -0.035 + 0.01 * Math.sin(f * TAU * 2)], pitch: 0.33, neck: [0.1, 1.75], head: [0.12, 0.95 + 0.06 * Math.sin(f * TAU * 2), 0.06 * Math.sin(f * TAU)], spot: [DIG[0], 0, DIG[1]], wag: 0.9, tail: [1.05, 1.4, 0], brow: [0.2, 0.2], smile: 0.3 }; const scrape = (o) => { const k = ((f + o) % 1 + 1) % 1, back = k < 0.5 ? smooth(k / 0.5) : 1 - smooth((k - 0.5) / 0.5); return [k < 0.5 ? 0 : 0.085 * wave((k - 0.5) / 0.5), mix(0.27, 0.13, back), k < 0.5 ? 0.35 * back : 0.8 * (1 - (k - 0.5) * 2)]; }, [y1, z1, a1] = scrape(0), [y2, z2, a2] = scrape(0.5); d.paws = [[0.05, y1, z1, a1], [-0.05, y2, z2, a2], [0.085, 0, -0.27, 0], [-0.085, 0, -0.27, 0]]; p = blend(p, d, Math.min(dig, after(t, -0.1, 0.4))); }
    // Found! Up with both ears; the bone comes out, and he starts back before so much luck.
    const jump = wave((t - bone + 0.12) / 0.42), see = during(t, found, picked - 0.1, 0.25), wide = during(t, found, picked + 0.1, 0.18), us = during(t, bone + 0.42, Math.max(bone + 0.75, picked - 0.55), 0.22); p = regard(p, [DIG[0], 0.08, DIG[1]], see, { nod: 0.85 }); if (us > 0 && picked - bone > 1.3) p = regard(p, w.child, us, { tilt: -0.12 }); p.y += 0.05 * jump; p.hip = [p.hip[0] + 0.02 * jump, p.hip[1] - 0.05 * during(t, bone - 0.1, picked - 0.1, 0.25)]; p.earL = [0, 0, -1.6 * wide]; p.eyes = { ...p.eyes, wide: 0.15 + 0.85 * wide }; p.brow = [mix(p.brow[0], 0.7, wide), mix(p.brow[1], 0.8, wide)]; p.jaw = 0.3 * during(t, bone - 0.05, picked - 0.15, 0.2); p.smile = mix(p.smile, 0.9, after(t, bone, 0.3)); p.lag = [-0.7 * jump, 0, 0.6 * jump]; p.quick = 0.7 * after(t, bone, 0.3);
    // He takes it: down, the mouth open, and up again with it.
    const take = during(t, picked - 0.38, picked + 0.55, 0.36), bite = during(t, picked - 0.42, picked + 0.04, 0.2); if (take > 0) p = blend(p, { ...SNIFF, x: p.x, y: p.y, z: p.z, yaw: p.yaw, neck: [0.1, 1.72], head: [0.14, 0.85, 0], pitch: 0.24, spot: [DIG[0], 0.05, DIG[1]], eyes: { ...p.eyes, wide: 0.5 }, tail: [1, 1.3, 0] }, take); const has = after(t, picked - 0.02, 0.16); p.jaw = mix(mix(p.jaw, 0.75, bite), CARRY.jaw, has); if (has > 0) p.smile = mix(p.smile, 0.5, has);
    // Happy: he dances with it, on all fours and round about, and laughs with his eyes.
    const joy = after(t, happy - 0.15, 0.3), beat = (t - happy + 0.15) * 2.15, on = joy * (1 - after(t, happy + 3.0, 0.6)), hop = Math.abs(Math.sin(beat * Math.PI)) ** 1.2 * on, turn = Math.sin(beat * Math.PI * 0.5 + 0.3) * on; p = regard(p, w.child, during(t, picked + 0.45, 60, 0.35) * 0.95, { tilt: 0.16 * turn }); if (on > 0) { p.y += 0.085 * hop; p.yaw += 0.3 * turn; p.roll = 0.09 * turn; p.pitch = -0.12 * hop * Math.cos(beat * Math.PI) ; p.squash = 0.25 * on * (1 - Math.min(1, hop * 3)); p.lag = [-0.55 * Math.cos(beat * Math.PI * 2) * on, 0.3 * turn, 0.8 * hop]; p.paws = p.paws.map(([x, y, z, a], n) => [x, y + 0.035 * hop * (n % 2 ? 1.3 : 0.7), z + (n < 2 ? 0.02 : -0.01) * hop, a + 0.5 * hop]); }
    p.quick = mix(p.quick, 0.85, joy); p.eyes = { ...p.eyes, happy: 1, lid: during(t, happy + 0.05, happy + 1.25, 0.12) + during(t, happy + 2.1, happy + 2.9, 0.12), soft: 0.35 * after(t, picked + 0.5, 0.4) }; p.tail = blend(p.tail, [1.05, 1.5, 0], joy); p.open = during(t, found - 0.1, happy, 0.15); return p;
  }

  bridge(i, t, w) {
    const alone = this.at(i, 'alone'), home = this.at(i, 'home'), go = this.at(i, 'walked') - 0.15, on = this.at(i, 'bridge'), T = this.steps[i].length, arrive = Math.min(T - 1.5, on + (NEAR.on ? 3.2 : 4.4)), Y = 1.5; let p = as({ ...CARRY, x: SPOT.bank[0], y: floor(SPOT.bank[0]), yaw: Y, tail: [0.85, 1.3, 0], wag: 0.25 });
    // Creeping at first, low, so that nobody sees it; on the planks he feels safe and goes his way with his tail up.
    const low = during(t, Math.min(alone, home) - 0.25, on + 0.35, 0.4), from = { ...p, hip: [-0.055 * low, 0], neck: [0, 0.42 * low], head: [0, 0.14 + 0.1 * low, 0], earL: [0.15 * low, 0, 0], earR: [0.45 * low, 0, 0], tail: [mix(0.95, 0.15, low), mix(1.4, 0.5, low), 0] }; p = this.goes(t, [[go, SPOT.bank[0]], [on, SPOT.on[0]], [arrive, SPOT.look[0]]], from, { quick: 0, long: NEAR.on ? 0.34 : 0.46, high: mix(0.05, 0.07, low) }); if (t < 0.5) p = turning(p, (t + 0.02) / 0.5, 0.98, Y, 2);
    { const k = 0.44 * after(t, on - 0.15, 0.7); p = regard(p, w.child, k, { tilt: 0.16 }); p.roll = p.roll ?? 0; } // on the planks, past the post, his face a little to us, so that both ears are seen
    // Alone: a look over the one shoulder and over the other. Home: there, where the lamp burns.
    const a0 = Math.min(alone - 0.2, go - 1.0), first = home < alone ? 'home' : 'alone', left = [-3.4, 0.5, 2.2], house = [4.4, 0.9, -2.0], l1 = first === 'alone' ? during(t, a0 - 0.3, a0 + 0.55, 0.22) : during(t, alone - 0.15, alone + 0.6, 0.22), l2 = first === 'alone' ? during(t, a0 + 0.5, home - 0.1, 0.22) : during(t, alone + 0.55, alone + 1.2, 0.22), h1 = first === 'alone' ? during(t, home - 0.12, go + 0.1, 0.25) : during(t, home - 0.2, alone - 0.12, 0.25); p = regard(p, left, l1, { most: 1.75 }); p = regard(p, w.child, l2); p = regard(p, house, h1, { nod: 0.6 }); p.eyes = { ...p.eyes, wide: 0.15 + 0.6 * Math.max(l1, l2), soft: 0.35 * h1, happy: 1, lid: during(t, home + 0.3, Math.min(go + 0.05, home + 0.95), 0.12) * (h1 > 0.5 ? 1 : 0) }; p.brow = [0.3 * l1 + 0.5 * h1, 0.5 * Math.max(l1, l2)]; p.earL = blend(p.earL, [0, 0, -1.3], Math.max(l1, l2, h1) * 0.8);
    // On the way he looks at us once: is it not a fine bone?
    const proud = during(t, on + 1.1, on + 2.7, 0.4); p = regard(p, w.child, proud, { tilt: 0.1 }); p.eyes.soft = Math.max(p.eyes.soft, 0.4 * proud); p.smile = 0.35 + 0.5 * proud; p.wag = 0.25 + 0.5 * after(t, on, 0.6);
    // In the middle something in the water moves.
    const hear = after(t, arrive + 0.1, 0.4); p = regard(p, [0.1, -0.4, 0.8], hear, { most: 1.3 }); p.earL = blend(p.earL, [0, 0, -1.5], hear); p.open = during(t, on + 1, on + 2.8, 0.2) + Math.max(l1, l2); return p;
  }

  look(i, t, w) {
    const looked = this.at(i, 'looked'), saw = this.at(i, 'saw'), other = this.at(i, 'other'), bone = this.at(i, 'bone'), Y = YAW; let p = as({ ...CARRY, x: SPOT.look[0], y: deck(SPOT.look[0]), yaw: Y, tail: [0.95, 1.4, 0], wag: 0.3 }); p = turning(p, (t - 0.1) / 0.75, 1.5, Y, 2); p.z = SPOT.look[1] * after(t, 0.1, 0.75); p = regard(p, [0.12, -0.4, 0.75], 1 - after(t, looked - 0.2, 0.5));
    p = this.peers(p, after(t, looked - 0.25, 0.75), w); // Down over the edge, near to the water.
    // There is somebody! He starts, his eyes grow, both ears stand. The other one does the same.
    const start = wave((t - saw + 0.05) / 0.4), wide = after(t, saw - 0.05, 0.18), calm = after(t, other + 1.4, 1.2), tilt = during(t, other - 0.05, other + 1.25, 0.3) * 0.34 - during(t, bone - 0.1, bone + 1.25, 0.3) * 0.32; p.hip = [p.hip[0] + 0.03 * start, p.hip[1] - 0.035 * start]; p.head = [p.head[0], p.head[1] - 0.16 * start, p.head[2] + tilt]; p.earL = [0, 0, -1.6 * wide * (1 - 0.6 * calm)]; p.lag = [-0.5 * start, 0, 0]; p.eyes = { ...p.eyes, wide: 0.15 + 0.8 * wide * (1 - 0.35 * calm) }; p.brow = [0.6 * wide, 0.75 * wide]; p.wag = 0.3 * (1 - wide) + 0.5 * calm; p.tail = [mix(0.95, 1.15, wide), 1.3, 0];
    // And once he looks at us: do you see him too?
    const us = during(t, bone + 1.0, bone + 2.1, 0.35); p.open = during(t, looked - 0.3, bone + 2.3, 0.2); p = this.up(p, us, w); return p;
  }
  /** From there he looks up to the child: `k` 0 to 1; his head stays low, so that the other one's is seen too. */
  up(p, k, w, tilt = 0.1) { return k > 0 ? blend(p, { ...p, neck: UP.neck, head: [UP.head[0], UP.head[1], tilt], jaw: Math.min(p.jaw, UP.jaw), spot: w.child }, k) : p;
  }
  /** Down over the edge of the planks, his face near to the water: `k` 0 to 1. */
  peers(p, k, w) { void w; const o = { ...OVER, x: p.x, y: p.y, z: p.z, yaw: p.yaw, jaw: p.jaw, wag: p.wag, earL: p.earL, earR: p.earR, brow: p.brow, eyes: p.eyes, spot: OTHER }; return blend(p, o, k); }

  /** He wants it: the other one's bone grows in his eyes; he looks at his own, at the other's, he reaches for it, his mouth waters; and then he looks at us, sly and funny, never fierce. */
  greedy(i, t, w) {
    const big = this.at(i, 'bigger'), word = this.at(i, 'greedy'), want = this.at(i, 'want'), too = this.at(i, 'too'); let p = as({ ...CARRY, x: SPOT.look[0], y: deck(SPOT.look[0]), z: SPOT.look[1], yaw: YAW, wag: 0.4 }); p = this.peers(p, 1, w);
    const grows = after(t, big - 0.2, 0.3), own = during(t, big + 0.32, word + 0.3, 0.2), sly = after(t, word - 0.1, 0.3), reach = during(t, want - 0.12, too + 0.35, 0.34), us = during(t, too + 0.75, too + 2.15, 0.32), last = after(t, too + 2.2, 0.4);
    p.eyes = { ...p.eyes, wide: 0.35 + 0.65 * grows * (1 - 0.55 * own) }; p.spot = blend(OTHER, OWN, own); p.earL = [0, 0, -1.6 * grows * (1 - own)]; p.brow = [mix(0.4, 1.0, own) * (1 - sly) + 0.15 * sly, mix(0.4 + 0.5 * grows, 0.1, own) * (1 - sly) + 0.95 * sly]; p.smile = mix(0.35, 1, sly); p.head = [p.head[0] + 0.12 * own, p.head[1] + 0.1 * own + 0.05 * Math.sin(t * 5) * grows * (1 - sly), p.head[2] + 0.3 * during(t, big - 0.15, big + 0.7, 0.25) - 0.28 * during(t, word - 0.1, want + 0.1, 0.25)];
    if (reach > 0) { const pat = Math.sin((t - want) * TAU * 1.9); p.paws = [...p.paws]; p.paws[1] = blend(p.paws[1], [-0.15, -0.15 + 0.035 * pat, 0.245, 0.45], reach); p.grip = [1, 1 - reach]; p.hip = [p.hip[0] - 0.01 * reach, p.hip[1] + 0.02 * reach]; }
    // His whole back half wriggles, as before a jump.
    p.wag = mix(0.4, 1, sly); p.quick = 0.5 * sly; p.side = 0.09 * Math.sin(t * TAU * 1.7) * Math.max(0.5 * reach, last * 0.7); p.open = during(t, big - 0.2, too + 2.4, 0.2); return this.up(p, us, w, 0.2);
  }
  /** Woof, woof: at the first the bone wobbles on his tongue, the second throws it out; splash! He shuts his eyes, waits, and cannot believe it. */
  splash(i, t, w) {
    const m = this.at(i, 'mouth'), w1 = this.at(i, 'woof1'), w2 = this.at(i, 'woof2'), s = this.at(i, 'splash'), fell = this.at(i, 'fell'); let p = as({ ...CARRY, x: SPOT.look[0], y: deck(SPOT.look[0]), z: SPOT.look[1], yaw: YAW, wag: 0.7 }); p = this.peers(p, 1, w);
    const breath = during(t, m - 0.25, w1 - 0.02, 0.35), bark = wave((t - w1 + 0.08) / 0.4) + wave((t - w2 + 0.08) / 0.42), draw = wave((t - w1 + 0.34) / 0.3) + wave((t - w2 + 0.3) / 0.26), gone = after(t, w2 + 0.05, 0.12), shut = during(t, s + 0.03, s + 1.05, 0.09), back = during(t, s + 0.0, s + 1.7, 0.16), stare = after(t, s + 1.15, 0.35), sinks = after(t, fell + 0.1, 1.2), us = during(t, fell + 1.3, fell + 2.9, 0.4), again = after(t, fell + 2.9, 0.6);
    p.eyes = { ...p.eyes, wide: mix(0.6, 1, stare * (1 - 0.5 * sinks)), happy: 0, lid: shut, sad: 0.62 * sinks, wet: 0.4 * sinks }; p.brow = [0.35 + 0.35 * bark + 1.3 * sinks, 0.55 + 0.3 * bark - 1.0 * sinks]; p.smile = mix(0.7, -1.0, after(t, s + 0.1, 0.4)); p.spot = t < w2 ? OTHER : t < s ? [mix(0.05, FALL[0], clamp01((t - w2) / (s - w2))), 0.0, FALL[1]] : [FALL[0], -0.3, FALL[1]];
    p.jaw = Math.max(mix(CARRY.jaw + 0.06 * breath, 0.3 * (1 - after(t, s + 1.9, 0.6)), gone), 0.95 * Math.min(1, bark)); p.tongue = 0.25 * Math.min(1, bark); p.belly = 0.5 * breath; p.neck = [p.neck[0] - 0.1 * breath, p.neck[1] - 0.3 * breath * (1 - bark) - 0.34 * draw - 0.2 * bark - 0.75 * back]; p.head = [p.head[0] - 0.25 * breath - 0.5 * back + 0.42 * gone * (1 - back) * (1 - again), p.head[1] - 0.28 * breath - 0.2 * bark - 0.4 * back, p.head[2] + 0.1 * bark + 0.24 * back]; p.hip = [p.hip[0] + 0.012 * bark - 0.03 * back, p.hip[1] + 0.035 * bark - 0.03 * draw - 0.06 * back];
    p.earL = blend([0, 0, -1.3], [0.75, 0.3, 0.2], Math.max(back, 0.6 * sinks)); p.earR = blend(p.earR, [0.7, 0.3, 0.2], Math.max(back, 0.5 * sinks)); p.lag = [0.7 * bark - 0.7 * draw, 0.2 * bark, 0.5 * bark]; p.wag = mix(0.7, 0, after(t, s, 0.2)); p.tail = blend([1.05, 1.4, 0], [-1.6, 0.4, 0], after(t, s + 0.1, 0.8)); p.quick = 0.6 * (1 - gone); p.open = after(t, s + 1.1, 0.1) * (1 - after(t, fell + 2.6, 0.3)) + (t < s ? 1 : 0); return this.up(p, us, w, 0.22);
  }
  /** Down, down, down: his eyes go with it. Then the water is calm: nobody there but himself; he tilts his head, he puts a paw down to the water, and the other's paw comes up to meet it. Oh. */
  down(i, t, w) {
    const d1 = this.at(i, 'down1'), d2 = this.at(i, 'down2'), d3 = this.at(i, 'down3'), none = this.at(i, 'noother'), own = this.at(i, 'own'), word = this.at(i, 'reflection'); let p = as({ x: SPOT.look[0], y: deck(SPOT.look[0]), z: SPOT.look[1], yaw: YAW, smile: -0.9 }); p = this.peers(p, 1, w);
    const sunk = (after(t, d1, 0.4) + after(t, d2, 0.4) + after(t, d3, 0.6)) / 3, see = after(t, none - 0.15, 0.5), seeks = during(t, none + 0.45, own - 0.45, 0.4), asks = during(t, own - 0.5, word - 0.02, 0.26), nods = during(t, word - 0.02, word + 1.0, 0.28), waves = during(t, word + 0.5, word + 2.35, 0.32), oh = during(t, word + 0.1, word + 2.4, 0.2), low = after(t, word + 2.3, 0.9), us = during(t, word + 2.7, word + 4.2, 0.4);
    p.spot = blend([BED[0], mix(-0.25, -0.46, sunk), BED[1]], OTHER, see); p.head = [p.head[0] + 0.4 * (1 - see) + 0.16 * Math.sin((t - none) * 2.6) * seeks, p.head[1] + (0.16 * sunk - 0.08) * (1 - see) + 0.05 * oh, p.head[2] + 0.4 * asks - 0.4 * nods]; p.neck = [p.neck[0] + 0.14 * (1 - see), p.neck[1] + (0.14 * sunk - 0.06) * (1 - see)]; p.eyes = { ...p.eyes, happy: 0, wide: 0.5 + 0.5 * Math.max(oh, 0.5 * asks) - 0.3 * low, sad: 0.3 * (1 - see) + 0.62 * low, wet: 0.4 };
    p.brow = blend([1.0, -0.1], [0.55, 0.8], Math.max(asks, oh)); if (low > 0) p.brow = blend(p.brow, [2.1, -0.8], low); p.jaw = 0.17 * during(t, word + 0.1, word + 1.0, 0.18); p.smile = mix(-0.7, 0.05, oh) - 0.35 * low; p.earL = blend(blend([0.45, 0.2, 0.15], [0, 0, -1.5], Math.max(asks, oh)), [0.6, 0.25, 0.2], low); p.earR = blend(blend([0.5, 0.25, 0.2], [0, 0.02, 0], Math.max(asks, oh)), [0.7, 0.3, 0.25], low); p.tail = blend([-1.6, 0.4, 0], [0.7, 1.2, 0], Math.max(asks, oh) * (1 - low)); p.wag = 0.25 * oh;
    if (waves > 0) { p.paws = [...p.paws]; p.paws[1] = blend(p.paws[1], [-0.15, -0.178 + 0.012 * Math.sin((t - word) * TAU * 0.7), 0.245, 0.35], waves); p.grip = [1, 1 - waves]; } p.open = oh + (1 - see); return this.up(p, us, w, 0.16);
  }
  /** Where he has come to at the end of step 9, and where he sits down at home. */
  gone(i) { return -0.24 + Math.min(NEAR.on ? 0.5 : 1.5, (this.steps[i].length - 0.35 - this.at(i, 'walked')) * 0.3); }
  sad(i, t, w) {
    const none = this.at(i, 'nobone'), sad = this.at(i, 'sad'), go = this.at(i, 'walked') - 0.1, T = this.steps[i].length, end = this.gone(i), Y0 = 0.5, heavy = after(t, sad - 0.3, 0.8), droop = { earL: [0.55, 0.2, 0.25], earR: [0.75, 0.3, 0.25], tail: [-1.7, 0.3, 0], smile: -1.1 };
    let from = as({ ...droop, yaw: Y0, z: 0, neck: [0, 0.3 + 0.32 * heavy], head: [0, 0.2 + 0.32 * heavy, 0], brow: [2.2, -0.9], eyes: { sad: 0.66, wet: 0.55, happy: 0, wide: 0.2 } }), p = this.goes(t, [[go, SPOT.look[0]], [NEAR.on ? Math.min(T - 0.35, go + 3.4) : T - 0.35, end]], from, { long: NEAR.on ? 0.26 : 0.34, high: 0.028 }); p.yaw = t < go - 0.75 ? Y0 : p.yaw; if (t > go - 0.75) p = turning(p, (t - go + 0.75) / 0.8, Y0, 1.5, 3);
    { const k = after(t, go - 0.1, 0.8); p.neck = [p.neck[0] - 0.16 * k, p.neck[1]]; p.head = [p.head[0] - 0.64 * k, p.head[1], p.head[2] + 0.12 * k]; } // his face a little to us
    // Up from the edge of the planks: back, and onto his four feet.
    const up = after(t, 0.12, 0.95); if (up < 1) { const o = this.down(i - 1, this.steps[i - 1].length, w); p = { ...blend(o, p, up) }; p.y += 0.02 * wave(up); }
    // No bone at all: he looks at his empty mouth, he looks at us; then his head sinks.
    const looks = during(t, none - 0.1, none + 0.85, 0.25), us = during(t, none + 0.95, sad + 0.1, 0.35), sigh = wave((t - sad + 0.1) / 1.3); p.jaw = 0.24 * looks; if (looks > 0) p.spot = blend(p.spot, [p.x + 0.18, p.y + 0.2, 0.42], looks); p = regard(p, w.child, us, { tilt: 0.14 }); p.belly = 0.6 * sigh; p.hip = [p.hip[0] - 0.014 * sigh, p.hip[1]]; p.puff = 0.5 * sigh;
    // Once he looks back, to where it lies.
    const back = during(t, go + 1.5, go + 2.9, 0.4); p = regard(p, [0.1, -0.2, 1.5], back, { most: 1.75, tilt: -0.1 }); p.eyes = { ...p.eyes, sad: 0.66, wet: 0.55, happy: 0 }; p.open = us + back; return p;
  }
  /** At home: his own small bowl, one roti in it. A piece of it he pushes over to the bird; then he is content, and his tail beats. */
  shares(i) { return Math.max(1.75, this.at(i, 'have') - 0.3); }
  moral(i, t, w) {
    const happy = this.at(i, 'happy'), sh = this.shares(i), x0 = this.gone(i - 1), come = NEAR.on ? 1.3 : 1.0, Y = NEAR.on ? 0 : 0.34; let p = this.goes(t, [[-0.4, x0], [come, HOME[0]]], as({ yaw: 1.5, neck: [0, 0.1], tail: [0.5, 0.9, 0], smile: 0.1 }), { quick: 0.6 }); p = turning(p, (t - come + 0.15) / 0.5, 1.5, Y, 2); p = blend(p, { ...SIT, x: p.x, y: p.y, z: 0, yaw: Y }, after(t, come + 0.2, 0.55));
    const early = happy < sh ? during(t, happy - 0.1, sh - 0.12, 0.25) : 0, bows = during(t, sh, sh + 1.35, 0.32), k = smooth((t - sh - 0.3) / 0.75), watch = during(t, sh + 1.2, sh + 2.35, 0.35), joy = after(t, sh + 2.2, 0.4), glad = Math.max(early, joy, 0.7 * watch), beat = after(t, sh + 1.2, 0.4), hit = Math.abs(Math.sin(t * Math.PI * 2.1));
    p = regard(p, w.child, during(t, 0.7, sh + 0.1, 0.35), { tilt: 0.08 }); if (bows > 0) p = blend(p, { ...p, hip: [p.hip[0] + 0.02, p.hip[1]], pitch: -0.72, neck: [mix(0.5, -0.35, k) + (0.34 - Y) * 0.8, 1.35], head: [mix(0.55, -0.5, k) + 0.34 - Y, 0.72, 0], spot: [mix(BOWL[0], CRUMB[0], k), 0.05, BOWL[2]], brow: [0.4, 0.4] }, bows); p = regard(p, [CRUMB[0] - 0.05, 0.12, CRUMB[2]], watch, { tilt: -0.16 }); p = regard(p, w.child, joy, { tilt: 0.12 * Math.sin((t - sh) * 1.1) });
    p.smile = mix(0.3, 1, glad); p.jaw = 0.32 * Math.max(early, joy); p.tongue = 0.7 * smooth(p.jaw / 0.25); p.pant = smooth(p.jaw / 0.2); p.eyes = { ...p.eyes, happy: 1, soft: 0.35 * glad, lid: 0.96 * early + during(t, sh + 2.5, sh + 3.9, 0.16) + 0.0, wide: 0.15 }; p.earL = blend(p.earL, [0, 0, -0.6], glad); p.wag = mix(0.3, 0.95, Math.max(beat, early)); p.quick = 0.35 * beat; p.tail = [p.tail[0] + 0.36 * hit * beat, p.tail[1], p.tail[2]]; p.open = during(t, 0.6, sh, 0.2) + watch + after(t, sh + 4, 0.2); return p;
  }
  waits(i, t, w) { void t; return regard(STAND, w.child, 1); }

  /* ---------------------------------------------------------------- the things -- */

  /** Where the bone is. */
  boneAt(i, t) {
    const act = this.steps[i].act; if (act === 'hello' || act === 'hungry' || act === 'moral') return null;
    if (act === 'bone') { const found = this.at(i, 'found'), bone = this.at(i, 'bone'), picked = this.at(i, 'picked'), y = ground(...DIG), out = after(t, bone - 0.3, 0.32), tip = after(t, found - 0.05, 0.3), fly = wave((t - bone + 0.3) / 0.45); return { mouth: after(t, picked - 0.06, 0.16), at: [DIG[0] + 0.015 * out, y - 0.12 + 0.085 * tip + 0.085 * out + 0.13 * fly, DIG[1] + 0.02 * out], turn: [mix(0.1, 0, out), 0.35 + 0.35 * out, mix(1.15, 0.1, out) + 0.5 * fly], size: 1.12 * smooth(tip * 3), swing: 0.12 * Math.sin(t * 9) * after(t, this.at(i, 'happy'), 0.3) }; }
    if (act === 'splash') { const w1 = this.at(i, 'woof1'), w2 = this.at(i, 'woof2') + 0.05, s = this.at(i, 'splash'), wob = 0.42 * swingOut(t - w1, 2.6, 2.2) + 0.2 * after(t, w1, 0.15); if (t < w2) return { mouth: 1, swing: wob };
      if (t >= s) return this.sunk(t - s); const T = s - w2, k = (t - w2) / T, high = 0.17, drop = MOUTH[1] - LEVEL, g = (Math.sqrt(2 * high) + Math.sqrt(2 * (high + drop))) ** 2 / (T * T), v = Math.sqrt(2 * g * high), q = t - w2; return { mouth: 1 - after(t, w2, 0.14), swing: wob, at: [mix(MOUTH[0], FALL[0], k), MOUTH[1] + v * q - (g / 2) * q * q, mix(MOUTH[2], FALL[1], k)], turn: [0.5 * k, 0.35 * k, 0.2 - 3.3 * k], size: 1.16 }; }
    if (act === 'down') { const from = this.sunk(9), y0 = from.at[1], y1 = ground(...BED) + 0.026, d = [this.at(i, 'down1'), this.at(i, 'down2'), this.at(i, 'down3')], k = [0.3 * after(t, d[0] - 0.05, 0.42), 0.3 * after(t, d[1] - 0.05, 0.42), 0.4 * after(t, d[2] - 0.05, 0.62)].reduce((a, b) => a + b, 0), sway = Math.sin(k * 9) * (1 - k); return { mouth: 0, at: [mix(from.at[0], BED[0], smooth(k)) + 0.03 * sway, mix(y0, y1, k), mix(from.at[2], BED[1], k)], turn: [0.5 * (1 - k) * Math.cos(k * 7), from.turn[1] + 1.5 * k, mix(from.turn[2], 0.05, smooth(k * 1.1)) + 0.45 * sway], size: 1.2 }; }
    if (act === 'sad') { const y = ground(...BED) + 0.026; return { mouth: 0, at: [BED[0], y, BED[1]], turn: [0, this.sunk(9).turn[1] + 1.5, 0.05], size: 1.2 }; } return { mouth: 1, swing: act === 'bridge' ? 0.05 * Math.sin(t * 6.8) : 0 };
  }
  /** The bone `s` seconds after it fell in: it goes under, and hangs there for a while, turning slowly. */
  sunk(s) { const k = 1 - Math.exp(-s * 1.1); return { mouth: 0, at: [FALL[0] + 0.05 * k, LEVEL - 0.012 - 0.085 * k, FALL[1] + 0.01 * k], turn: [0.5 + 0.1 * k, 0.35 + 0.5 * k, -3.1 + 0.35 * k + 0.12 * Math.sin(Math.min(s, 9) * 1.1) * k], size: 1.16 + 0.04 * k };
  }
  /** How much larger the bone in the water looks than his own: a little from the start, and more when he begins to want it. */
  seems(i, t) { const act = this.steps[i].act; return act === 'look' ? mix(1.12, 1.24, after(t, this.at(i, 'saw'), 1)) : act === 'greedy' ? mix(1.24, 1.5, after(t, this.at(i, 'bigger') - 0.25, 0.7)) : act === 'splash' ? 1.5 : 1.12; }
  /** How far the evening has come: it begins when he has no bone, and at home the light is all gold. */
  evening(i, t) { const act = this.steps[i].act; return act === 'moral' ? 1 : act === 'sad' ? 0.92 * smooth((t - 0.6) / (this.at(i, 'walked') + 2.4)) : 0; }
  /** The piece of roti for the bird: where it is, or null. */
  crumb(i, t) { const k = smooth((t - this.shares(i) - 0.3) / 0.75), a = [BOWL[0] - 0.06, 0.05, BOWL[2] + 0.02], hop = wave(k); return { at: [mix(a[0], CRUMB[0], k), mix(a[1], ground(CRUMB[0], CRUMB[2]) + 0.03, k ** 2) + 0.03 * hop, mix(a[2], CRUMB[2], k)], turn: mix(0.2, 0.4, k), lean: mix(0.34, 0.9, k), size: 1.1 }; }
  /** The empty pot: how far it has rolled. */
  potRoll(i, t) { if (this.steps[i].act !== 'hungry') return 0.62; const h = this.at(i, 'here'), k = t - h; return k < 0 ? 0 : 0.62 * smooth(k / 0.55) + 0.2 * Math.sin(k * 8) * Math.exp(-k * 2.2) * smooth(k / 0.3); }
  /** The dry leaf: where, how turned; null once it is blown away. */
  leafAt(i, t) { const act = this.steps[i].act, y = ground(...LEAF) + 0.012; if (act === 'hello') return [[LEAF[0], y, LEAF[1]], [0.7, 0, 0]]; if (act !== 'hungry') return null; const f = t - this.at(i, 'there') - 0.28; return leafFlight(f, [LEAF[0], y, LEAF[1]]); }
}
/** A leaf that is blown off a place, `f` seconds ago: up, about and away to the right. */
export function leafFlight(f, [x, y, z], back = false) { if (f <= 0) return [[x, y, z], [0.7, 0, 0]]; const k = f / 2.6; if (!back && k >= 1) return null; const q = back ? Math.sin(Math.PI * Math.min(1, k)) : k, e = back ? smooth(Math.min(1, f / 2.6)) : smooth(Math.min(1, k * 1.15)); return [[x + (back ? 0.32 * Math.sin(e * TAU) * q : 1.9 * e), y + (back ? 0.3 * q : 0.34 * Math.sin(Math.min(1, k * 1.25) * Math.PI) + 0.16 * Math.sin(k * 9) * k * (1 - k)), z - (back ? 0.12 * q : 0.35 * e)], [0.7 + e * (back ? TAU : 7), 1.4 * Math.sin(f * 5) * q * 2, 1.2 * Math.sin(f * 3.7) * q * 2]]; }
