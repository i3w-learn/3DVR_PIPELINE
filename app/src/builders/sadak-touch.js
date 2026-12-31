/**
 * What answers a touch in "Safe on the road": the push button and the lamps over it, the auto-rickshaw, the car, the
 * bus, the dog, the girl, her grandfather, the puddles. The first touch and the second have two answers; each begins at
 * once, is added to what is done anyway and ends in nothing, so no step is ever spoiled by one.
 *
 * THE BUTTON is the lesson itself: it changes the light in its true order, and the traffic obeys (sadak-traffic.js).
 * Where a pointer rests a soft breath of light comes: behind a thing, never on a face.
 *
 * The sounds are made here, soft and short; no sound file is played.
 */
import { softDot, sprites } from './finish-kit.js';
import { OVER, Touch, hold } from './phulwari-touch.js';
import { LANTERNS } from './sadak-town.js';
import { GIRL, GRANDPA } from './sadak-folk.js';
import { ANSWERS, HOPS } from './sadak-acts.js';
import { dogAnswers } from './sadak-dog-acts.js';
import { PUSH, TURN, lampAt } from './sadak-lamp.js';
import { NAMES } from './sadak-traffic.js';
import { DRIPS, POST, U, clamp01, falls, mix, smooth } from './sadak-stuff.js';
import { POOLS, WET } from './sadak-wet.js';

/** The puddles one can touch: [x, z, the height of the ground]. */
const PUDDLES = { puddle0: [POOLS.path[0][0], POOLS.path[0][1], 0], puddle1: [1.75, -3.12, -0.13], puddle2: [POOLS.path[2][0], POOLS.path[2][1], 0] };
/** The horns, each its own voice: notes, how long, how loud. */
const HORNS = { scooter: [[[523, 0], [523, 0.16]], 0.1, 0.04], cycle: [[[2093, 0], [2093, 0.13]], 0.16, 0.03], auto: [[[620, 0], [620, 0.17]], 0.1, 0.05], car: [[[392, 0], [494, 0.02]], 0.22, 0.045], bus: [[[196, 0], [247, 0.02]], 0.36, 0.06] };

export class Answers {
  /** `on`: the component: { el, set, folk, dog, traffic, vehicles, root }. */
  constructor(on) {
    this.on = on; const touch = this.touch = new Touch(on.el), { set, folk } = on, v = new THREE.Vector3(), at = (out, x, y, z) => { out.set(x, y, z).add(set.position); return true; }; this.sounds = []; this.press = -9; this.rings = 0; this.glow = sprites(52, softDot(64), { order: 7, glow: 0.92 }); on.root.add(this.glow.mesh);
    const step = () => on.now?.i ?? 0, works = () => step() >= 1 && step() <= 7;
    touch.add('push', 0.15, (out) => (works() ? at(out, POST.x + Math.sin(TURN) * PUSH.out, PUSH.y, POST.z + Math.cos(TURN) * PUSH.out) : false)); touch.add('lamps', 0.36, (out) => { if (!works()) return false; const p = lampAt(1, 0.02); return at(out, p[0], p[1], p[2]); });
    for (const n of NAMES) for (const e of n === 'auto' || n === 'cycle' ? [0] : [-1, 1]) touch.add(`${n}${e}`, n === 'auto' ? 0.66 : n === 'cycle' ? 0.6 : n === 'car' ? 0.56 : 0.9, (out) => { const c = on.cars?.[n]; if (!c || c.away) return false; const k = on.vehicles[n].kind; return at(out, c.x + e * k.long * 0.25, c.y + k.high * 0.52, c.z); });
    folk.both.forEach((who, w) => { const name = w === GIRL ? 'girl' : 'grandpa'; touch.add(name, 0.27, (out) => { if (!who.group.visible) return false; who.head.getWorldPosition(out); out.y += 0.1; return true; }); touch.add(`${name}Body`, w === GIRL ? 0.25 : 0.3, (out) => { if (!who.group.visible) return false; who.body.getWorldPosition(out); out.y += w === GIRL ? 0.14 : 0.2; return true; }); });
    { const R = on.riders; R.both.forEach((who, w) => touch.add(w ? 'mother' : 'boy', 0.27, (out) => { if (!R.visible) return false; who.head.getWorldPosition(out); out.y += 0.12; return true; })); touch.add('scooter', 0.36, (out) => (R.visible ? at(out, R.home.position.x + 0.12, 0.52, R.home.position.z + 0.1) : false)); }
    touch.add('dog', 0.23, (out) => { if (!on.dog.space.visible) return false; on.dog.spot('head', [0, 0.62, 0.32], v); return at(out, v.x, v.y, v.z); }); touch.add('dogBody', 0.24, (out) => { if (!on.dog.space.visible) return false; on.dog.spot('chest', [0, 0.36, 0.1], v); return at(out, v.x, v.y, v.z); });
    for (const [n, [x, z, y]] of Object.entries(PUDDLES)) touch.add(n, n === 'puddle0' ? 0.3 : 0.38, (out) => at(out, x, y - 0.1, z));
    // What the line itself is about: the stripes of the crossing, the sunny spots of the footpath, the lanterns of the gate.
    const act = () => on.plan.steps[step()]?.act; for (const [n, x, z, r] of [['zebra0', -1.1, -3.75, 0.5], ['zebra1', -1.1, -4.9, 0.55]]) touch.add(n, r, (out) => (act() === 'zebra' || act() === 'look' ? at(out, x, -0.3, z) : false)); for (const n of [0, 1]) touch.add(`spot${n}`, 0.34, (out) => (act() === 'footpath' ? at(out, HOPS.from - HOPS.long * (n ? 4 : 2), -0.14, HOPS.z + 0.03) : false));
    for (const n of [0, 1]) touch.add(`lantern${n}`, 0.62, (out) => { const l = LANTERNS[n ? 3 : 1]; return (act() === 'safe' || act() === 'hands') && on.set.position.z > 3.2 ? at(out, l[0], l[1] - 0.12, l[2]) : false; }); this.names();
  }
  /** Two balls of one living thing count as one: its second touch is the second answer, wherever it is touched. And what one hears at once. */
  names() {
    const { touch, on } = this, plain = touch.touched.bind(touch), whole = (n) => n.replace(/Body$|-?[01]$/, ''); touch.touched = (thing) => {
      const name = whole(thing.name), list = [...touch.things.values()].filter((t) => whole(t.name) === name && !name.startsWith('puddle')), before = thing.list.length; for (const o of list) if (o !== thing && o.list.length && touch.now - o.list.at(-1).at < 0.35) return; plain(thing); if (thing.list.length === before) return; for (const o of list) o.times = thing.times; const n = thing.list.at(-1).n;
      if (name === 'push' || name === 'lamps') { this.press = touch.now; const took = on.traffic.press(on.clock()); this.play([[took ? 880 : 660, 0], ...(took ? [[1175, 0.09]] : [])], 0.09, 0.05, 'sine'); }
      else if (HORNS[name]) { if (n === 0) this.play(...HORNS[name], name === 'bus' ? 'triangle' : 'square'); else this.play([[1500, 0], [1150, 0.28], [1500, 0.56], [1150, 0.84]], 0.035, 0.022, 'sine'); }
      else if (name === 'zebra') this.play((n ? [784, 698, 659, 587, 523] : [523, 587, 659, 698, 784]).map((hz, i) => [hz, i * 0.17]), 0.16, 0.035, 'triangle'); else if (name === 'spot') this.play(n ? [[659, 0], [988, 0], [659, 0.42], [988, 0.42]] : [[659, 0], [784, 0.13], [880, 0.26], [988, 0.39], [1175, 0.52]], 0.15, 0.03, 'sine'); else if (name === 'lantern') this.play(n ? [[523, 0], [659, 0.02], [784, 0.04], [1047, 0.3]] : [[784, 0], [880, 0.12], [988, 0.24], [1175, 0.36], [1319, 0.48]], 0.3, 0.03, 'sine'); else if (name.startsWith('puddle')) { this.ring(PUDDLES[thing.name], n); } else if (name === 'dog') this.play(n ? [[1760, 0], [1568, 0.13], [1976, 0.26]] : [[1568, 0], [1976, 0.12]], 0.14, 0.03, 'sine');
    };
  }
  /** Rings go out in a puddle: one drop, or three at once. */
  ring([x, z], n) { for (let q = 0; q < (n ? 3 : 1); q += 1) { const g = WET.rings.value[this.rings % 3]; this.rings += 1; g.set(x + (n ? 0.16 * Math.cos(q * 2.1 + 1) : 0), z + (n ? 0.07 * Math.sin(q * 2.1 + 1) : 0), -0.16 * q, 1); } this.play(n ? [[900, 0, 1500], [760, 0.15, 1300], [1000, 0.3, 1700]] : [[820, 0, 1450]], 0.09, 0.06, 'sine'); }
  tick(sec) { this.touch.tick(sec); for (const g of WET.rings.value) if (g.w > 0) g.z += sec; } fresh() { this.touch.fresh(); }
  /** The answers of a name whose balls are several. `each(n, l)`. */
  each(names, each) { for (const n of names) this.touch.of(n, each); }

  /** What the two people do on top of their act: a list for the acts (sadak-acts.js), in seconds since the touch. */
  people() { const out = []; for (const who of ['girl', 'grandpa']) this.each([who, `${who}Body`], (n, l) => { const a = ANSWERS[who][n]; if (l < a.long) out.push({ who, nth: n, l }); }); return out; }
  dog(p, eye) { let q = p; this.each(['dog', 'dogBody'], (n, l) => { if (l < 2.4) q = dogAnswers(q, n, l, eye); }); return q; }
  /** A vehicle: it winks with its lamps and bows; the second time it blinks to the side and its driver turns round to the child. */
  car(name, c) {
    const near = c.dir < 0 ? 1 : -1; this.each(name === 'auto' || name === 'cycle' ? [`${name}0`] : [`${name}-1`, `${name}1`], (n, l) => { if (n === 0) { const k = hold(l, 0.04, 0.5, 0.3); c.lamp = Math.max(c.lamp, k * (0.5 + 0.5 * Math.sign(Math.sin(l * 18)))); c.nod += 0.02 * Math.sin(l * 13) * hold(l, 0.05, 0.4, 0.5); c.y += 0.018 * Math.abs(Math.sin(l * 9)) * hold(l, 0.03, 0.3, 0.35); } else { const k = hold(l, 0.15, 1.6, 0.4); c.blink = Math.max(c.blink, l < 1.7 && (l % 0.56) < 0.3 ? 1 : 0); c.look = mix(c.look, near * 1.25, k); c.roll += 0.012 * Math.sin(l * 11) * hold(l, 0.05, 0.6, 0.5); } }); c.warm = this.warm(name);
  }
  /** Mother and boy on the scooter, and the scooter itself: how its lamp winks and its turn lamps blink. */
  riding() { const out = []; for (const who of ['boy', 'mother']) this.each([who], (n, l) => { if (l < 1.9) out.push({ who, nth: n, l }); }); return out; }
  scooter() { let wink = 0, side = 0; this.each(['scooter'], (n, l) => { if (n === 0) wink = Math.max(wink, hold(l, 0.04, 0.5, 0.3) * (0.5 + 0.5 * Math.sign(Math.sin(l * 18)))); else side = Math.max(side, l < 1.7 && (l % 0.56) < 0.3 ? 1 : 0); }); return [wink, side]; }
  /** The stripes: a light runs over them from here to the other side; the second time it comes back. [where, how strong] */
  stripes() { let out = null; this.each(['zebra0', 'zebra1'], (n, l) => { if (l < 1.7) { const q = l / 1.35; out = [n ? 7.6 - 9 * q : -0.6 + 9 * q, Math.min(1, (1.7 - l) * 3)]; } }); return out; }
  /** Sun spot `i`: they light up one after the other; the second time all together, twice. */
  spot(i) { let k = 0; this.each(['spot0', 'spot1'], (n, l) => { k += n ? hold(l, 0.03, 0.14, 0.24) + hold(l - 0.42, 0.03, 0.16, 0.5) : hold(l - 0.02 - 0.13 * i, 0.05, 0.12, 0.5); }); return Math.min(1.4, 1.2 * k); }
  /** Lantern `i`: [how far it swings, how much brighter]: first a breath of wind along the row, then all of them shine at once. */
  lantern(i) { let a = 0, b = 0; this.each(['lantern0', 'lantern1'], (n, l) => { if (n) b += hold(l - 0.02 * i, 0.08, 0.5, 0.9); else { const q = l - 0.09 * i; if (q > 0 && q < 2.6) a += 0.42 * Math.sin(q * 6.2) * Math.exp(-q * 1.5) * Math.min(1, q * 9); b += 0.6 * hold(q, 0.06, 0.2, 0.6); } }); return [a, Math.min(1, b)]; }
  warm(name) { let k = 0; for (const t of this.touch.things.values()) if (t.name.startsWith(name)) k = Math.max(k, t.warm); return k; }
  /** How far the button is pushed in, and how warm it is under a pointer. */
  push(calls) { const l = this.touch.now - this.press; return { press: l < 0.5 ? hold(l, 0.05, 0.16, 0.22) : 0, calls, warm: Math.max(this.warm('push'), 0.6 * this.warm('lamps')) }; }

  /** The breath of light, and the light round the lamps of the vehicles. */
  draw(clock, vehicles, cars, more) {
    const g = this.glow, o = this.on.set.position; g.begin(); const add = (x, y, z, w, h, color, k) => g.add(x + o.x, y + o.y, z + o.z, w, h, color, k), soft = (name, r, y, back, strong) => { const k = this.warm(name), t = this.touch.things.get(name); if (k < 0.02 || !t?.here) return; const p = t.at, f = 1 + back; g.add(p.x * f, 1.26 + (p.y + y - 1.26) * f, 0.22 + (p.z - 0.22) * f, r * (1 + 0.04 * Math.sin(clock * 2.4)), r * (1 + 0.04 * Math.sin(clock * 2.4)), '#ffe3a0', strong * k); };
    soft('girl', 1.35, 0, 0.16, 0.6); soft('grandpa', 1.35, 0, 0.16, 0.6); soft('dog', 1.0, -0.1, 0.16, 0.6); soft('push', 0.62, 0, 0.05, 0.55); soft('puddle0', 0.9, 0.12, -0.02, 0.28); soft('puddle1', 1.0, 0.12, -0.02, 0.28); soft('puddle2', 0.8, 0.12, -0.02, 0.28); soft('zebra0', 1.3, 0.16, -0.02, 0.24); soft('zebra1', 1.3, 0.16, -0.02, 0.24); soft('spot0', 0.8, 0.14, -0.02, 0.3); soft('spot1', 0.8, 0.14, -0.02, 0.3); soft('boy', 1.2, 0.02, 0.2, 0.6); soft('mother', 1.2, 0.02, 0.2, 0.6);
    // The leaves still drip: a bright drop falls, and rings go out in the puddle.
    DRIPS.forEach(([x, z, high], i) => { const t = U.drips.value[i].z; if (t >= 0) return; const y = high - 4.9 * (t + falls(high)) ** 2, low = clamp01((1.35 - y) / 0.4); if (low > 0) add(x, y, z, 0.026, 0.06, '#eaf6ff', 0.95 * low); }); // only near the ground: before the sky a single drop looks like a white speck
    for (const n of NAMES) { const c = cars[n]; if (c.away) continue; const v = vehicles[n]; if (c.brake > 0.02) { const [x, y, z] = v.spot('tail'), r = n === 'bus' ? 0.75 : 0.55; add(x, y, z + 0.05, r, r, '#ff3a20', 0.55 * c.brake); } if (c.lamp > 0.02) { const [x, y, z] = v.spot('lamp'); add(x, y, z + 0.06, 0.8, 0.8, '#ffe9b0', 0.8 * c.lamp); } if (c.blink > 0.02) for (const s of [-1, 1]) { const p = v.group.position, e = v.kind.long * 0.47; add(p.x + s * e, p.y + (n === 'bus' ? 0.95 : 0.6), p.z + v.kind.wide / 2, 0.42, 0.42, '#ffa030', 0.7 * c.blink); } }
    more?.(add); g.end();
  }

  volume() { return Number(document.querySelector('#voice')?.components?.sound?.data?.volume ?? 1); }
  /** Soft notes [hertz, when, (slides to)], `long` seconds each. */
  play(notes, long, loud, shape = 'sine') {
    try {
      const sound = THREE.AudioContext.getContext(); if (sound.state !== 'running') return; const out = sound.createGain(), soft = sound.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 1900; out.gain.value = loud * this.volume(); out.connect(soft); soft.connect(this.on.el.sceneEl.audioListener?.getInput?.() ?? sound.destination);
      for (const [hz, when, to] of notes) { const s = sound.createOscillator(), g = sound.createGain(), a = sound.currentTime + 0.01 + when; s.type = shape; s.frequency.setValueAtTime(hz, a); if (to) s.frequency.exponentialRampToValueAtTime(to, a + long * 0.8); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(1, a + 0.015); g.gain.setValueAtTime(1, a + long * 0.6); g.gain.exponentialRampToValueAtTime(0.001, a + long + 0.12); s.connect(g); g.connect(out); s.start(a); s.stop(a + long + 0.15); this.sounds.push(s); } if (this.sounds.length > 24) this.sounds.splice(0, 12);
    } catch { /* A device that cannot make the sound still shows the answer. */ }
  }
  remove() { this.touch.remove(); this.glow.dispose(); for (const s of this.sounds) try { s.stop(); } catch { /* it had ended */ } }
}
export { GRANDPA, OVER, clamp01, smooth };
