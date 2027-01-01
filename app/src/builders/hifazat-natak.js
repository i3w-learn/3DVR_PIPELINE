/**
 * "Safe at home" (hifazat.js): the flat, the three people, the kitten and the things together. `show(i, t, …)` sets all of them to second `t` of step `i`,
 * as hifazat-acts.js says; the same second always gives the same picture. Here records become bones: feet stay where they were put down, hands lie on what
 * they hold, both eyes meet in one point. Registers nothing.
 */
import { iris } from './hifazat-aankh.js';
import { Acts, ROOM } from './hifazat-acts.js';
import { strands } from './hifazat-baal.js';
import { Bhaap } from './hifazat-bhaap.js';
import { BIG, Billi } from './hifazat-billi.js';
import { Chaal } from './hifazat-chaal.js';
import { Cheez } from './hifazat-cheez.js';
import { Ghar, PITCH } from './hifazat-ghar.js';
import { Saaman } from './hifazat-saaman.js';
import { HANDS, Vyakti } from './hifazat-tan.js';
import { U, blend, clamp, clamp01, drift, mix, smooth, some } from './hifazat-stuff.js';

export const WHO = ['beta', 'mummy', 'papa'];
/** Where the morning sun stands, for the lights in the eyes; how far a foot stands from the middle; how long it is. */
export const SUN = [-3.6, 4.2, 4.4];
const HALF = { beta: 0.056, mummy: 0.072, papa: 0.088 }, FOOT = { beta: 0.15, mummy: 0.215, papa: 0.248 }, V = (...a) => new THREE.Vector3(...a), UP = V(0, 1, 0);

/** How each one is seen in a shining floor: half as wide, how high, the colour above and below. */
const MIRROR = { beta: [0.15, 1.08, '#d99a4a', '#5a4a4a'], mummy: [0.19, 1.56, '#c8604a', '#e0cba8'], papa: [0.22, 1.68, '#6f9f90', '#8f7a5a'] };

export class Natak {
  constructor(set) {
    this.set = set; this.home = new Ghar(set); const play = this.play = new THREE.Group(); set.add(play); this.things = new Cheez(play, this.home.maps); this.things.calm(); this.more = new Saaman(play, this.things.stuffs, this.home.maps.marble); this.air = new Bhaap(play); this.shared = { iris: iris(), hairs: strands(), sun: V(...SUN) }; this.P = Object.fromEntries(WHO.map((who) => [who, new Vyakti(play, who, this.shared)])); this.cat = new Billi(play); for (const p of Object.values(this.P)) p.shown(false); this.cat.shown(false); this.walks = new Map();
    this.acts = new Acts(this.P); this.acts.cat = this.cat; this.acts.lid = () => this.things.lidEdge(); this.ready = Promise.all([...Object.values(this.P).map((p) => p.ready), this.cat.ready]).then(() => { this.done = !this.gone; });
  }
  /** Have all pictures come? */
  get all() { return Boolean(this.done) && Object.values(this.home.maps).every((m) => m.userData.ready) && WHO.every((n) => { const p = this.P[n]; return p.map.userData.ready && p.face.map.userData.ready && p.face.relief.userData.ready; }); }
  remove() { this.gone = true; this.home.remove(); this.more.remove(); this.things.remove(); this.air.remove(); for (const p of Object.values(this.P)) p.remove(); this.cat.remove(); this.shared.iris.dispose?.(); this.shared.hairs.dispose?.(); this.play.removeFromParent(); }

  /** `child`: the child's eyes, in the set's metres. `change(state)`: what a question or a touch adds. */
  show(i, t, { w, long, clock, child, lens = false, change = null }) {
    if (!this.done) return null; const { things, home, air, P, play } = this, s = this.acts.at(i, t, { w, long, clock, lens }); change?.(s); this.state = s; this.clock = clock; U.beat.value = clock; const x = ROOM[i] * PITCH; play.position.x = x; play.updateMatrixWorld(true); this.child = [child[0] - x, child[1], child[2]]; home.seen(ROOM[i]); home.hour(ROOM[i], i === 8); home.show(clock, s.props.lit);
    const { props } = s; things.only(props.only); if (props.iron) things.showIron(props.iron, props.flat, clock, 0); if (props.socket) things.showSocket({ x: 0, ...props.socket }, clock); if (props.knife) things.showKnife(props.knife.at, props.knife.turn, 0); if (props.food) things.showFood(props.food, clock);
    const list = WHO.filter((n) => s.who[n]); for (const n of WHO) P[n].shown(list.includes(n)); for (const n of list) this.#body(n, s.who[n], t, clock); this.#kitten(s, clock); for (const n of list) this.#looks(P[n], s.who[n], clock); this.#more(props, clock); for (const n of list) this.#hands(P[n], s.who[n], clock);
    home.mirrors(list.map((n) => { const w = s.who[n].way, k = MIRROR[n]; return [w.x, w.z, ...k]; }));
    if (props.cape) things.showCape(P.beta, { ...props.cape, clock }); if (props.badge !== undefined) things.showBadge(P.beta, props.badge, props.flash ?? 0);
    air.begin(); for (const m of s.mist) if (m.k > 0.01) air.steam(m.place, t, m.k, m); for (const [a, b, c, wide, hue, k, tall] of s.glow) air.glow(a, b, c, wide, hue, k, tall); for (const q of s.spark) { const at = q.on === 'badge' ? things.badge.position.toArray() : q.at; if (q.wide > 0.004) air.spark(at[0], at[1], at[2] + (q.on ? 0.03 : 0), q.wide, q.hue, q.k, q.turn); } air.end(); return s;
  }
  /** The puddle takes its small picture of those who stand at it (hifazat-paani.js). */
  reflect(scene) { if (this.done && this.cat.built) this.more.water.draw(scene, this); }
  /** The things of steps 5 to 9; one that comes near a face is told where it is only now, when the faces are in their places. */
  #more(props, clock) { const m = this.more, now = (w) => (typeof w === 'function' ? w() : w); m.only(props.only); if (props.scissors) { m.showScissors(props.scissors); m.place('sheet', props.sheet); m.place('star', props.star); } if (props.medicine) { props.medicine.spoon = now(props.medicine.spoon); m.showMedicine(props.medicine); } if (props.kite) m.showKite(props.kite, clock); if (props.puddle) m.showPuddle(props.puddle, clock); if (props.mop) m.showMop(props.mop); m.showPad(props.pad); if (props.wrap && this.cat.built) m.showWrap(this.cat, clock, props.wrap); }
  #walk(n, s, t) { if (!s.ways) { const key = `${n}`, c = this.walks.get(key) ?? this.walks.set(key, new Chaal([0, 0, 0], [], { half: HALF[n], foot: FOOT[n] })).get(key); c.start = s.at; return c.at(-1); } const key = `${n} ${s.at.join()} ${s.ways.map((q) => `${q.from.toFixed(3)},${q.at.join()}`).join(' ')}`; let c = this.walks.get(key); if (!c) { if (this.walks.size > 60) this.walks.clear(); c = new Chaal(s.at, s.ways, { half: HALF[n], foot: FOOT[n], high: FOOT[n] * 0.3 }); this.walks.set(key, c); } return c.at(t); }
  /** Bones of the body and the head; the hands come later, when what they hold is in its place. */
  #body(n, s, t, clock) {
    const p = this.P[n], h = p.info, w = this.#walk(n, s, t); if (s.up) { w.y += s.up; for (const f of w.feet) f.y += s.up; } s.way = w; p.detail(s.net); p.lays(s.seat ? 1 : 0, s.seat ? s.seat + 0.075 : undefined); p.stands(w.x, w.y, w.z, w.yaw); const feet = w.feet.map((f) => { const [x, y, z] = p.toOwn([f.x, f.y, f.z]), turn = f.yaw - w.yaw; return { at: [x, h.ankle + y + Math.max(0, Math.sin(f.pitch)) * h.foot * 0.62 + Math.max(0, Math.sin(-f.pitch)) * h.foot * 0.2, z], toe: { yaw: Math.atan2(Math.sin(turn), Math.cos(turn)), pitch: f.pitch }, knee: [Math.sin(turn) * 0.5 + (x > 0 ? 0.08 : -0.08), 0, 1] }; }), long = h.hip - h.ankle, breath = Math.sin(clock * 1.5 + some(n.length, 2) * 6); let hip = h.hip - s.sink; for (const f of feet) { const d = Math.hypot(f.at[0] - Math.sign(f.at[0]) * h.hx - s.shift, f.at[2]); hip = Math.min(hip, f.at[1] + Math.sqrt(Math.max(0.01, (long * 0.996) ** 2 - d * d))); }
    const pose = { hips: { at: [0.012 * w.swing + s.shift, hip, 0], yaw: s.swivel - 0.12 * w.swing, pitch: s.lean + 0.03 * w.much, roll: s.side + 0.02 * w.swing }, back: { yaw: s.twist + 0.2 * w.swing, pitch: s.bow + 0.010 * breath, roll: s.tilt - 0.02 * w.swing }, head: { yaw: s.turn, pitch: s.nod, roll: s.roll }, legs: s.legs ?? feet, arms: false };
    if (s.H && s.held > 0) { const H = s.H, k = s.held; pose.back = { yaw: pose.back.yaw, pitch: mix(pose.back.pitch, H.back.pitch, k), roll: pose.back.roll + H.back.roll * k }; pose.head.roll += H.head.roll * k * 0.6; } p.pose(pose);
  }
  /** The kitten: on its own feet, or in his arms, or on its way there. */
  #kitten(s, clock) {
    const c = s.cat, cat = this.cat; cat.shown(Boolean(c) && cat.built); if (!c || !cat.built) return; const b = this.P.beta, k = c.hold ?? 0, chest = V(...cat.cat.body.at.chest).multiplyScalar(BIG), Q0 = new THREE.Quaternion().setFromAxisAngle(UP, c.yaw ?? 0), own = V(...c.at).add(chest.clone().applyQuaternion(Q0)); let at = own, Q = Q0, p = c.p; const spot = this.play.localToWorld(V(...this.#spot(c.look ?? 'child'))).toArray();
    if (k > 0) { const H = c.H, to = V(...b.toRoom(H.at)), Q1 = new THREE.Quaternion().setFromAxisAngle(UP, b.group.rotation.y).multiply(H.turn), held = { ...cat.carried(clock, c.paw ? { feet: carriedPaw(cat, clock, c.paw) } : {}), ...H.pose }; at = own.clone().lerp(to, k); at.z += 0.05 * Math.sin(Math.PI * k); Q = Q0.clone().slerp(Q1, k); p = k < 1 && p ? blend(p, held, k) : held; } this.catAt = at.toArray(); cat.held(at, Q, { ...p, spot }, clock, c.near ? 0 : 1);
  }
  /** Where somebody looks, in the room of the step. */
  #spot(g) { if (g === 'child' || !g) return this.child; if (typeof g === 'function') return g(); if (Array.isArray(g)) return g; if (g === 'cat') { const a = this.catAt ?? this.state.cat.at; return [a[0], a[1] + 0.13, a[2] + 0.05]; } if (g.mixed) { const a = this.#spot(g.mixed[0]), b = this.#spot(g.mixed[1]), k = g.mixed[2]; return a.map((v, q) => mix(v, b[q], k)); } const p = this.P[g.who]; return p?.headTo && p.group.visible ? p.toRoom(p.onHead(0, 0, 0.4)) : this.child; }
  /** Both eyes on one point; what lies farther to the side the head turns to. */
  #looks(p, s, clock) {
    const at = p.toOwn(this.#spot(s.gaze)), own = p.who.charCodeAt(0), M = this.M ??= new THREE.Matrix4(), v = this.v ??= V(), E = p.face.head.eye, soft = (x, m) => m * Math.tanh(x / m), see = () => { v.set(...at).applyMatrix4(M.copy(p.headTo).invert()); return [E.at[0], -E.at[0]].map((x) => { const c = Math.max(0.6, v.z - E.at[2]); return [Math.atan2(v.x - x, c), Math.atan2(v.y - E.at[1], Math.hypot(v.x - x, c))]; }); };
    v.set(...at).applyMatrix4(M.copy(p.headTo).invert()); const yaw = Math.atan2(v.x, v.z), up = Math.atan2(v.y, Math.hypot(v.x, v.z)), turn = clamp((yaw - soft(yaw, 0.18)) * s.follow, -1.05, 1.05), nod = clamp(-(up - soft(up, 0.14)) * s.follow * (up < 0 ? 0.55 : 1), -0.45, 0.42); p.nod({ yaw: s.turn + turn + 0.012 * drift(clock * 0.8, own), pitch: s.nod + nod + 0.010 * drift(clock, own + 1), roll: s.roll });
    const [l, r] = see(), mid = (l[0] + r[0]) / 2, high = (l[1] + r[1]) / 2, apart = clamp((r[0] - l[0]) / 2, -0.02, 0.075), x = soft(mid, 0.34) + 0.005 * drift(clock * 3.1, own), y = soft(high, 0.24) + 0.003 * drift(clock * 2.7, own + 2), f = { ...s.face }; f.shut = Math.max(f.shut, blink(clock, own)); for (const e of ['glad', 'shut']) f[e] = smooth((clamp01(f[e]) - 0.28) / 0.44); f.shut *= 1 - f.glad; const open = f.laugh + f.oh; if (open > 1) { f.laugh /= open; f.oh /= open; } if (p.who === 'papa') { /* a moustache hides half of a smile: his is wider, and it lifts the ends of the moustache */ f.laugh = Math.max(f.laugh, 0.34 * (1 - f.oh)); f.smile *= 1.62; f.browUp = Math.max(f.browUp, 0.34); } f.smile *= 1 - (p.who === 'papa' ? 0.45 : 0.8) * Math.min(1, open); /* the upper lid goes down with a look down */ f.shut = Math.max(f.shut, 0.26 * clamp01((-y - 0.10) / 0.22) * (1 - f.glad)); p.feel(f, [[x - apart, y], [x + apart, y]], p.who === 'papa' ? 0.55 : 0);
  }
  /** What the arms do, one gesture laid over the other; the hands that hold the kitten go with it. */
  #hands(p, s, clock) {
    for (const i of [0, 1]) { let a = this.#rests(p, i, s.way, clock); for (const [much, how] of s.arms[i]) if (much > 0.002) a = blend(a, this.#own(p, typeof how === 'function' ? how() : how, i), clamp01(much)); if (s.H && s.take > 0.002) { const h = this.#own(p, s.H.arms[i], i), now = p.toOwn(this.catAt), d = now.map((v, q) => v - s.H.at[q]); a = blend(a, { ...h, at: h.at.map((v, q) => v + d[q]) }, s.take); } p.reach(i, a); }
  }
  #rests(p, i, w, clock) { const a = p.hang(i), s = i ? -1 : 1, sw = -s * w.swing * 0.5 * (p.info.up + p.info.fore); return { ...a, at: [a.at[0], a.at[1] + 0.25 * Math.abs(sw) + 0.003 * Math.sin(clock * 1.5), a.at[2] + sw], along: [a.along[0], a.along[1], a.along[2] + sw * 1.6], lift: 0, hand: HANDS.soft }; }
  /** How a gesture lies in this person's own space. */
  #own(p, how, i) { const { room, own, ...a } = how; a.lift ??= 0; if (own) return { ...a, elbow: a.elbow ?? p.chestWay(i ? -0.8 : 0.8, -0.8, -0.2) }; if (room) return { ...a, at: p.toOwn(a.at), along: p.wayToOwn(a.along), palm: p.wayToOwn(a.palm), elbow: a.elbow ?? p.chestWay(i ? -0.8 : 0.8, -0.8, -0.2) }; return { ...a, at: p.onChest(...a.at).toArray(), along: p.chestWay(...a.along), palm: p.chestWay(...a.palm), elbow: p.chestWay(...(a.elbow ?? [i ? -0.8 : 0.8, -0.8, -0.2])) }; }
}
/** Everybody blinks, each in their own time. */
const blink = (clock, own) => { const every = 3.4 + 0.7 * (own % 3), n = Math.floor((clock + own * 1.3) / every), q = (clock + own * 1.3) % every - 0.6 - 1.2 * some(n, own); return q < 0 || q > 0.20 ? 0 : Math.sin((Math.PI * q) / 0.20); };
/** In his arms it puts out one fore paw, only a little way. */
const carriedPaw = (cat, clock, k) => { const f = cat.carried(clock).feet, [x, y, z, a, b] = f[1]; return [f[0], [x * 0.7 - 0.012 * k, y + 0.030 * k, z + 0.012 * k, a * (1 - 0.7 * k), b * (1 - 0.4 * k)], f[2], f[3]]; };
