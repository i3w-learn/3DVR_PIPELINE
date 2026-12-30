/**
 * The old ginger cat of the hall (Hickory Dickory Dock): curled up asleep on its round stool. It never hunts. An ear turns
 * to the tick of the clock, one eye opens a little and shuts again; at the bell and at grandmother's step it lifts its head; and in
 * the song the end of its tail beats time.
 *
 * It is made just as the mouse is: soft pieces summed to one skin, and its coat drawn as hairs (ghadighar-mouse.js). It lies with its
 * middle at the group's place; x is to its left, z towards the child.
 */
import { as, finished as made } from './finish-kit.js';
import { place } from './terrain.js';
import { coat, sculpt } from './ghadighar-mouse.js';
import { onlySeen, plainer } from './ghadighar-wood.js';

const TAU = Math.PI * 2, clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const GINGER = new THREE.Color('#d98a42'), STRIPE = new THREE.Color('#702a0c'), PALE = new THREE.Color('#fbe6c4'), FUR = 0.0125;

const BODY = [
  { at: [0.1, 0.078, -0.02], r: [0.095, 0.08, 0.1], k: 0.04 }, { at: [0.0, 0.088, -0.075], r: [0.105, 0.082, 0.08], k: 0.04 }, { at: [-0.1, 0.08, -0.025], r: [0.08, 0.075, 0.09], k: 0.04 }, { at: [-0.11, 0.066, 0.045], r: [0.062, 0.058, 0.06], k: 0.035 }, { at: [0.115, 0.06, 0.05], r: [0.075, 0.055, 0.065], k: 0.03 }, { at: [0.0, 0.045, 0.0], r: [0.1, 0.045, 0.09], k: 0.04 },
  { a: [-0.12, 0.028, 0.085], b: [-0.012, 0.02, 0.135], ra: 0.027, rb: 0.02, k: 0.02 }, { a: [-0.07, 0.024, 0.07], b: [0.03, 0.019, 0.115], ra: 0.024, rb: 0.019, k: 0.015 }, { a: [0.13, 0.024, 0.09], b: [0.055, 0.02, 0.128], ra: 0.026, rb: 0.02, k: 0.02 },
  { a: [0.165, 0.045, -0.05], b: [0.2, 0.03, 0.03], ra: 0.026, rb: 0.022, k: 0.03 }, { a: [0.2, 0.03, 0.03], b: [0.19, 0.026, 0.105], ra: 0.022, rb: 0.021, k: 0.02 }, { a: [0.19, 0.026, 0.105], b: [0.135, 0.026, 0.158], ra: 0.021, rb: 0.02, k: 0.02 },
];
/** The end of the tail, from where it bends up to beat. */
const TIP = [{ a: [0.006, 0, 0], b: [-0.055, 0, 0.016], ra: 0.02, rb: 0.0195, k: 0.02 }, { a: [-0.055, 0, 0.016], b: [-0.12, 0.004, 0.012], ra: 0.0195, rb: 0.0155, k: 0.02 }];
const HEAD = [{ at: [0, 0, 0], r: [0.056, 0.047, 0.05], k: 0.02 }, { at: [0.024, -0.014, 0.022], r: [0.03, 0.026, 0.03], k: 0.02 }, { at: [-0.024, -0.014, 0.022], r: [0.03, 0.026, 0.03], k: 0.02 }, { at: [0.0105, -0.0165, 0.045], r: [0.0165, 0.0125, 0.0155], k: 0.012 }, { at: [-0.0105, -0.0165, 0.045], r: [0.0165, 0.0125, 0.0155], k: 0.012 }, { at: [0, -0.002, 0.036], r: [0.0135, 0.018, 0.02], k: 0.018 }, { at: [0, -0.029, 0.036], r: [0.015, 0.01, 0.014], k: 0.012 }, { at: [0, -0.02, -0.035], r: [0.05, 0.045, 0.045], k: 0.03 }];

/** The coat over some pieces: `paint(x, y, z, n)` gives { c: colour, fur: how long, comb: which way it lies, strand: where in the block of hairs }. */
function furred(pieces, h, lo, hi, paint, stuff, lays) {
  const { P, N, index } = sculpt(pieces, h, lo, hi), out = { color: [], fur: [], thin: [], comb: [], strand: [] };
  for (let i = 0; i < P.length; i += 3) { const n = [N[i], N[i + 1], N[i + 2]], q = paint(P[i], P[i + 1], P[i + 2], n), d = q.comb[0] * n[0] + q.comb[1] * n[1] + q.comb[2] * n[2]; out.color.push(q.c.r, q.c.g, q.c.b); out.fur.push(q.fur); out.thin.push(0); out.comb.push(...q.comb.map((v, k) => v - n[k] * d)); out.strand.push(...q.strand); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); for (const [k, n] of [['color', 3], ['fur', 1], ['thin', 1], ['comb', 3], ['strand', 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(out[k], n)); g.setIndex(index);
  g.setAttribute('lay', new THREE.InstancedBufferAttribute(Float32Array.from({ length: lays }, (_, i) => 1 - i / (lays - 1)), 1)); g.instanceCount = lays; const m = new THREE.Mesh(g, stuff); m.frustumCulled = false; m.userData = { castShadow: false, receiveShadow: true }; return m;
}
const striped = (s, base = 1) => new THREE.Color().copy(GINGER).lerp(STRIPE, 0.92 * smooth((Math.sin(s) - 0.1) / 0.5) * base);

export class Cat {
  constructor(set, { lays = 3 } = {}) {
    const g = this.group = new THREE.Group(); set.add(g); const stuff = this.stuff = coat();
    this.body = furred(BODY, 0.0218, [-0.24, -0.03, -0.2], [0.27, 0.21, 0.21], (x, y, z, n) => { const a = Math.atan2(z + 0.0, x), r = Math.hypot(x, z), c = striped(a * 11 + 0.8 * Math.sin(y * 40), smooth((y - 0.03) / 0.05)); c.lerp(PALE, 0.8 * smooth((0.035 - y) / 0.02) * smooth((z - 0.06) / 0.04)); return { c, fur: FUR * mix(0.45, 1, smooth((y - 0.02) / 0.04)), comb: [Math.sin(a) * 0.95, -0.35, -Math.cos(a) * 0.95], strand: [a * 0.022, y * 0.5, r * 0.5] }; }, stuff, lays); g.add(this.body);
    this.tip = new THREE.Group(); this.tip.position.set(0.135, 0.026, 0.158); this.tip.add(furred(TIP, 0.0125, [-0.16, -0.04, -0.035], [0.05, 0.05, 0.055], (x, y, z) => ({ c: striped(x * 130, 1), fur: FUR * 0.85, comb: [-1, 0, 0], strand: [x * 0.12, y * 0.5, z * 0.5] }), stuff, lays)); g.add(this.tip);
    // The head lies on the paws, turned to the child.
    const h = this.head = new THREE.Group(); g.add(h); h.add(furred(HEAD, 0.0128, [-0.09, -0.08, -0.095], [0.09, 0.07, 0.085], (x, y, z, n) => { const c = striped(Math.abs(x) * 260 + 1.2, smooth((y - 0.012) / 0.02) * smooth((0.03 - Math.abs(x)) / 0.01)); c.lerp(PALE, 0.9 * smooth((0.001 - y - Math.abs(x) * 0.25) / 0.012) * smooth((z - 0.02) / 0.02)); c.lerp(PALE, 0.5 * smooth(1 - Math.hypot(Math.abs(x) - 0.023, y - 0.004, z - 0.042) / 0.016)); const face = smooth((z - 0.01) / 0.04); return { c, fur: mix(FUR * 0.9, 0.0035, face), comb: [x * 9, 0.3 * face, -1], strand: [x * 0.6, y * 0.6, z * 0.14] }; }, stuff, lays));
    // Ears, nose, mouth, whiskers, eyes.
    const put = (on, parts) => { const m = plainer(made(parts, { casts: false }), 0.0028); on.add(m); return m; }; this.ears = [1, -1].map((s) => { const e = new THREE.Group(); e.position.set(s * 0.034, 0.034, -0.004); h.add(e); const ear = (r, tall, z, color, deep) => ({ geometry: new THREE.CylinderGeometry(r * 0.12, r, tall, 12, 3).translate(0, tall / 2, 0), matrix: place(0, 0, z, { sz: deep }), color, shade: [0.8, 1.05] }); put(e, as('plain', ear(0.0245, 0.042, 0, '#a87650', 0.42), ear(0.0165, 0.032, 0.0062, '#e2a48c', 0.36))); return e; });
    const ball = (r, x, y, z, color, s = [1, 1, 1], w = 12, t = 8) => ({ geometry: new THREE.SphereGeometry(r, w, t), matrix: place(x, y, z, { sx: s[0], sy: s[1], sz: s[2] }), color }), line = (pts, r, color) => ({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 5, r, 3), color });
    put(h, [...as('lip', ball(0.0056, 0, -0.007, 0.0605, '#d98478', [1.2, 0.75, 0.7])), ...as('plain', ...[1, -1].map((s) => line([[0, -0.0115, 0.0615], [0, -0.019, 0.062], [s * 0.0065, -0.0235, 0.0605], [s * 0.014, -0.021, 0.0565]], 0.0009, '#5d2d1c')), ...[1, -1].flatMap((s) => [0, 1, 2].map((i) => line([[s * 0.016, -0.014 - i * 0.003, 0.054], [s * 0.05, -0.012 - i * 0.007, 0.05], [s * 0.082, -0.02 - i * 0.011, 0.036]], 0.00045, '#fff4e2'))))]);
    this.eyes = [1, -1].map((s) => { const e = new THREE.Group(); e.position.set(s * 0.0232, 0.0045, 0.0408); e.rotation.set(-0.1, s * 0.42, s * 0.12); h.add(e); put(e, [...as('eye', ball(0.0108, 0, 0, 0, '#b9b23c', [1, 1, 1], 10, 7)), ...as('eye', ball(0.0098, 0, 0, 0.0014, '#0d0a06', [0.3, 0.86, 1], 10, 7)), ...as('plain', ball(0.0022, -0.0036, 0.0042, 0.0098, '#ffffff', [1, 1, 0.5], 6, 5))]); const lid = new THREE.Group(); e.add(lid); put(lid, [...as('plain', { geometry: new THREE.SphereGeometry(0.0121, 11, 5, 0, TAU, 0, Math.PI * 0.56), color: '#a8795a', shade: [1, 1] }), ...as('plain', { geometry: new THREE.TorusGeometry(0.012, 0.0019, 4, 18), matrix: place(0, -0.002, 0, { rx: Math.PI / 2 }), color: '#3c1b0f' })]); return { lid, s }; });
  }
  /** `lift`: how far the head is raised; `wake`: how far each eye is open; `turn`: where the raised head looks, left or right; `beat`: how high the end of the tail is. */
  show({ clock, lift = 0, wake = [0, 0], turn = 0, beat = 0, joy = 0 }) {
    const breath = Math.sin(clock * 1.7), e = smooth(lift); this.body.scale.set(1 + 0.006 * breath, 1.32 + 0.02 * breath, 1 + 0.006 * breath);
    this.head.scale.setScalar(1.42); this.head.position.set(mix(-0.05, -0.075, e), mix(0.092, 0.178, e) + 0.0015 * breath, mix(0.142, 0.122, e)); this.head.rotation.set(mix(0.06, -0.02, e), mix(0.3, 0.1 + turn, e), mix(-0.2, 0.1 * Math.sin(clock * 1.3) * joy, e), 'YXZ');
    const flick = (o) => { const k = (clock * 0.23 + o) % 1; return k < 0.05 ? Math.sin((k / 0.05) * TAU) : 0; }; this.ears.forEach((o, i) => { const s = i ? -1 : 1; o.rotation.set(-0.12 - 0.12 * e, s * (0.35 + 0.5 * flick(i * 0.4)), -s * (0.28 + 0.3 * flick(i * 0.4))); });
    this.eyes.forEach(({ lid }, i) => { lid.rotation.x = mix(0.06, -0.55, smooth(wake[i])); }); this.tip.rotation.set(0.1 * Math.sin(clock * 1.1), 0.12 * Math.sin(clock * 0.9), -0.75 * beat - 0.05 * (1 + Math.sin(clock * 1.9)));
  }
  /** What of the curled body looks away from the child is left out, once it lies where it lies. */
  trim() { this.group.updateMatrix(); onlySeen(this.body, this.group.matrix, 0.05, 0.3); }
  remove() { this.stuff.dispose(); }
}
