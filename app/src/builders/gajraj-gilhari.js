/**
 * The palm squirrel of the yard (gajraj.js): grey brown with three pale stripes down her back and a brush of a tail. She
 * watches everything from the table, nibbles at a nut, and is the first to jump when the chair creaks.
 */
import { as, finished, fuse } from './finish-kit.js';
import { sleeve } from './gajraj-maina.js';
import { TAU, clamp01, mix, smooth, some } from './gajraj-stuff.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), at = (x, y, z, rx = 0, ry = 0, rz = 0, s = [1, 1, 1]) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s));
const FUR = '#94714e', DARK = '#4e3522', PALE = '#f3e3c3', BELLY = '#efdfc4', LINKS = 5;

export class Gilhari {
  constructor(set) {
    const g = this.group = new THREE.Group(), joint = (on, x, y, z) => { const j = new THREE.Group(); j.position.set(x, y, z); on.add(j); return j; }, put = (j, ...parts) => j.add(finished(parts.flat(), { casts: false })); set.add(g);
    // The body leans up from the hips; she looks along +z.
    const body = this.body = joint(g, 0, 0.040, -0.030), rows = [[-0.036, 0.008, 0.008, 0.000], [-0.026, 0.030, 0.030, 0.002], [0.000, 0.043, 0.041, 0.004], [0.034, 0.041, 0.036, 0.006], [0.070, 0.033, 0.029, 0.010], [0.100, 0.025, 0.024, 0.014], [0.118, 0.012, 0.012, 0.017]];
    put(body, as('cloth', { geometry: sleeve(rows, 12), color: FUR, shade: [0.70, 1.10] }, { geometry: new THREE.SphereGeometry(1, 9, 6), matrix: at(0, -0.016, 0.045, 0, 0, 0, [0.026, 0.027, 0.056]), color: BELLY }));
    // Three pale stripes between dark ones, laid on her back.
    const stripe = (a, wide, color, lift) => { const p = [], uv = [], list = []; for (let i = 0; i <= 10; i += 1) { const z = mix(-0.026, 0.104, i / 10); let n = 1; while (n < rows.length - 1 && rows[n][0] < z) n += 1; const [z0, h0, w0, y0] = rows[n - 1], [z1, h1, w1, y1] = rows[n], k = (z - z0) / (z1 - z0), h = mix(h0, h1, k) + lift, w = mix(w0, w1, k) + lift, y = mix(y0, y1, k); for (const s of [-1, 1]) { const b = a + s * wide * Math.sin(Math.PI * (0.12 + 0.76 * i / 10)); p.push(Math.sin(b) * w, y + Math.cos(b) * h, z); uv.push(s, i / 10); } } for (let i = 0; i < 10; i += 1) list.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(list); q.computeVertexNormals(); return { geometry: q, color }; };
    put(body, as('plain', stripe(0, 0.85, DARK, 0.0010), stripe(0, 0.15, PALE, 0.0022), stripe(0.56, 0.15, PALE, 0.0022), stripe(-0.56, 0.15, PALE, 0.0022)));
    for (const s of [-1, 1]) put(body, as('cloth', { geometry: new THREE.SphereGeometry(1, 8, 6), matrix: at(s * 0.030, -0.014, 0.002, 0.2, 0, 0, [0.017, 0.029, 0.031]), color: FUR }, { geometry: new THREE.SphereGeometry(1, 6, 4), matrix: at(s * 0.030, -0.036, 0.026, 0, 0, 0, [0.010, 0.006, 0.022]), color: PALE }));
    const head = this.head = joint(body, 0, 0.028, 0.116); put(head, as('cloth', { geometry: new THREE.SphereGeometry(1, 12, 9), matrix: at(0, 0.006, 0.010, 0, 0, 0, [0.0290, 0.0275, 0.0330]), color: FUR, shade: [0.8, 1.08] }, { geometry: new THREE.SphereGeometry(1, 9, 6), matrix: at(0, -0.004, 0.034, 0, 0, 0, [0.0170, 0.0145, 0.0170]), color: BELLY }, ...[-1, 1].flatMap((s) => [{ geometry: new THREE.SphereGeometry(1, 7, 5), matrix: at(s * 0.0215, 0.0325, -0.002, 0.1, s * 0.5, s * -0.25, [0.0100, 0.0125, 0.0050]), color: FUR }, { geometry: new THREE.SphereGeometry(1, 7, 4), matrix: at(s * 0.0220, 0.0320, 0.0025, 0.1, s * 0.5, s * -0.25, [0.0062, 0.0085, 0.0030]), color: '#e3a78e' }, { geometry: new THREE.SphereGeometry(1, 8, 5), matrix: at(s * 0.0205, 0.0105, 0.0240, 0, s * 0.75, 0, [0.0115, 0.0112, 0.0050]), color: PALE }])), as('eye', ...[-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(0.0082, 9, 6), matrix: at(s * 0.0215, 0.0105, 0.0255), color: '#1c0d08' })), { geometry: new THREE.SphereGeometry(1, 7, 5), matrix: at(0, 0.0015, 0.0510, 0, 0, 0, [0.0048, 0.0036, 0.0032]), color: '#3a1c16' }), as('plain', ...[-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(0.0024, 6, 4), matrix: at(s * 0.0265, 0.0145, 0.0305), color: '#ffffff' }))));
    // Small arms that hold the nut.
    this.arms = [-1, 1].map((s) => { const a = joint(body, s * 0.020, 0.006, 0.092); put(a, as('cloth', { geometry: new THREE.CapsuleGeometry(0.0075, 0.030, 2, 6), matrix: at(-s * 0.003, -0.016, 0.006, -0.35), color: FUR }, { geometry: new THREE.SphereGeometry(0.0080, 6, 4), matrix: at(-s * 0.006, -0.034, 0.013), color: PALE })); return a; });
    this.nut = joint(body, 0, -0.024, 0.122); put(this.nut, as('wood', { geometry: new THREE.SphereGeometry(1, 8, 5), matrix: at(0, 0, 0, 0, 0, 0, [0.0125, 0.0155, 0.0125]), color: '#a9682d' }));
    // The tail: links with hair standing off all round.
    this.tail = []; let on = joint(g, 0, 0.048, -0.056); for (let i = 0; i < LINKS; i += 1) { const j = i ? joint(on, 0, 0, -0.036) : on; this.tail.push(j); const R = [0.016, 0.023, 0.027, 0.025, 0.017][i]; put(j, as('cloth', { geometry: new THREE.SphereGeometry(1, 8, 5), matrix: at(0, 0, -0.016, 0, 0, 0, [R * 0.78, R * 0.78, 0.028]), color: i % 2 ? '#86654a' : FUR }), as('hair', ...Array.from({ length: 17 }, (_, k) => { const a = (k / 17) * TAU + i * 0.5, r = R * 0.62; return { geometry: new THREE.ConeGeometry(0.0062, R * 0.85, 3, 1, true).translate(0, R * 0.30, 0), matrix: new THREE.Matrix4().compose(V(Math.cos(a) * r, Math.sin(a) * r, -0.006 - 0.018 * some(k, i)), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(Math.cos(a), Math.sin(a), -1.15).normalize()), V(1, 1, 1)), color: k % 3 ? '#a78462' : '#e6d3b0' }; }))); on = j; }
    g.scale.setScalar(1.75); this.piece = fuse(g);
  }
  /** `at`: her feet; `turn`; `up`: how far she sits up; `look`: [aside, up]; `tail`: how high the brush stands; `hop`; `nib`: gnawing. */
  pose({ at: p, turn = 0, up = 1, look = [0, 0], tail = 1, hop = 0, nib = 0, clock = 0, flick = 0, nut = true, big = 1 }) {
    const g = this.group; g.position.set(p[0], p[1] + hop, p[2]); g.rotation.set(0, turn, 0); g.scale.setScalar(1.75 * big); this.body.rotation.x = -mix(0.10, 1.05, smooth(up)); this.head.rotation.set(mix(0.05, 0.98, smooth(up)) - look[1] + 0.05 * nib * Math.sin(clock * 26), look[0], 0);
    this.tail.forEach((j, i) => { j.rotation.set(mix(0.12, i < 2 ? 0.95 : i > 3 ? -1.05 : 0.10, tail) + 0.10 * Math.sin(clock * 2.1 - i * 0.6) + flick * 0.35 * Math.sin(clock * 22 - i), 0.10 * Math.sin(clock * 1.7 - i * 0.7), 0); }); this.arms.forEach((a, i) => { a.rotation.set(mix(0.3, -0.75, smooth(up)) + 0.10 * nib * Math.sin(clock * 26 + i), 0, 0); }); this.nut.scale.setScalar(nut ? 1 : 0.0001); this.nut.position.set(0, mix(-0.04, -0.006, smooth(up)), 0.122); g.updateMatrixWorld(true);
  }
  remove() { this.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); this.piece?.dispose?.(); this.group.removeFromParent(); }
}
void clamp01;
