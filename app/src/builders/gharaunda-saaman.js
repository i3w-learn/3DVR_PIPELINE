/**
 * Three things that have been left before the house of "My home" (gharaunda.js) and go back to where they belong: a pillow, a cooking pot, a towel, on a low
 * bench at the gate. `show(places)`: how far each has come on its way to the window of its room, 0 to 1, and how high it hops. (saaman: things.)
 * Registers nothing.
 */
import { makePatila } from './gharaunda-chulha.js';
import { CLOTH, TEAK, block, casts, leaner, mesh, of, rod, set } from './gharaunda-dhatu.js';
import { cushion } from './gharaunda-kamre.js';
import { ground } from './gharaunda-bagiya.js';
import { mix, shady, smooth } from './gharaunda-stuff.js';

/** The bench: its middle and the height of its seat. */
export const BENCH = [-0.02, -2.5], SEAT = ground(...BENCH) + 0.46;
/** In this order: pillow, pot, towel; from where, to which window, which lamp lights there. */
export const THINGS = [{ name: 'pillow', from: [-0.36, SEAT + 0.14, -2.52], to: [-1.72, 3.2, -6.25], lamp: 2 }, { name: 'pan', from: [0.02, SEAT + 0.002, -2.48], to: [-1.8, 1.05, -6.2], lamp: 0 }, { name: 'towel', from: [0.34, SEAT + 0.002, -2.48], to: [1.75, 3.45, -6.25], lamp: 3 }];

export class Saaman {
  constructor(on, stuff, both) {
    const g = this.group = new THREE.Group(); g.name = 'gharaunda-saaman'; on.add(g); g.visible = false; const [x, z] = BENCH, y = ground(x, z), P = [set(block(1.14, 0.045, 0.32, 0.012, TEAK), { at: [x, SEAT - 0.0225, z] })]; for (const a of [-1, 1]) { for (const b of [-1, 1]) P.push(rod([[x + a * 0.48, SEAT - 0.03, z + b * 0.1], [x + a * 0.52, y, z + b * 0.13]], 0.022, TEAK, { round: 7, steps: 1 })); P.push(rod([[x + a * 0.5, y + 0.16, z - 0.12], [x + a * 0.5, y + 0.16, z + 0.12]], 0.014, TEAK, { round: 6, steps: 1 })); }
    g.add(shady(mesh(stuff, P), false, true)); casts(g, set(block(1.1, 0.05, 0.3, 0, TEAK), { at: [x, SEAT - 0.04, z] }));
    const pillow = new THREE.Group(); pillow.add(shady(mesh(both, set(cushion(0.36, 0.26, 0.15, of('#f3e9d8', 0.9, 0, CLOTH)), { turn: [-0.3, 0.1, 0] })), false, true)); const pot = leaner(0.55, () => makePatila(stuff)); const cloth = new THREE.Group(), O = of('#e8613c', 0.95, 0, CLOTH), W = of('#fff0d0', 0.95, 0, CLOTH), L = []; for (let i = 0; i < 4; i += 1) L.push(set(block(0.27 - 0.006 * i, 0.034, 0.19 - 0.004 * i, 0.015, O), { at: [0.003 * (i % 2), 0.018 + i * 0.033, 0] })); L.push(set(block(0.03, 0.137, 0.196, 0.012, W), { at: [0.07, 0.069, 0] })); cloth.add(shady(mesh(stuff, L), false, true));
    this.things = [pillow, pot, cloth]; g.add(...this.things);
  }
  /** `s`: for each { k: on its way, hop: metres, spin }. */
  show(s) { this.things.forEach((o, i) => { const { from, to } = THINGS[i], { k = 0, hop = 0, spin = 0 } = s?.[i] ?? {}, a = smooth(k); o.visible = k < 0.995; o.position.set(mix(from[0], to[0], a), mix(from[1], to[1], a) + hop + 1.0 * Math.sin(Math.PI * a) * (1 - 0.4 * a), mix(from[2], to[2], a)); o.rotation.set(0, spin + a * Math.PI * 2, 0.25 * Math.sin(Math.PI * a)); o.scale.setScalar((i === 1 ? 1.15 : 1) * (1 + 0.5 * Math.sin(Math.PI * Math.min(1, a * 1.3))) * (1 - 0.35 * smooth((k - 0.75) / 0.25))); }); }
  remove() { this.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); }
}
