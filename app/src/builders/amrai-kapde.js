/**
 * The feast clothes of Bandar Mama, all too large for him: striped pajama with a string, saffron kurta, velvet cap,
 * green jutti.
 *
 * Pajama and kurta are cloth: rings of corners round a leg, an arm, the body, worked out anew for every picture from
 * where his joints are. A ring lies where the cloth would lie: if there is more cloth than leg it lies in creases; what
 * hangs follows him a moment later (`drag`). The same rings can also be a pajama that is held up and shaken like a flag
 * (`held`), and they go from the one to the other. Cap and shoes are firm and go with head and feet.
 */
import { clamp01, G, mix, smooth, SPOT, TAU } from './amrai-jagah.js';
import { clothStuff, NOISE } from './amrai-kapda.js';
import { EASY, TALL } from './amrai-mama.js';
import { boughAt, boughOver } from './amrai-ped.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), P = V(), W = V(), L = V(), STILL = new THREE.Quaternion(), SPOTS = new THREE.Matrix4(), STEP = new THREE.Matrix4(), TO = new THREE.Quaternion(), BIG = V();
/** Where the kurta lies over the bough: over the place where he will put it on. */
const PEG = boughAt(boughOver(SPOT.x), 0, V());
/** The kurta can be this far over his neck. */
const HIGH = 1.7;

/** Tubes of cloth in one mesh: [{ rows, cols }]. */
class Tubes {
  constructor(parent, stuff, tubes) {
    let n = 0; const index = []; this.tubes = tubes.map(({ rows, cols }) => { const from = n; for (let i = 0; i < rows; i += 1) for (let j = 0; j < cols; j += 1) { const a = from + i * (cols + 1) + j, b = a + cols + 1; index.push(a, b, a + 1, b, b + 1, a + 1); } n += (rows + 1) * (cols + 1); return { from, rows, cols }; });
    const g = this.g = new THREE.BufferGeometry(); this.at = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.at); this.uv = new THREE.BufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('uv', this.uv); g.setIndex(index); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.deep = new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('deep', this.deep); this.mesh = new THREE.Mesh(g, stuff); this.mesh.frustumCulled = false; this.mesh.userData = { castShadow: true, receiveShadow: true }; this.stuff = stuff; parent.add(this.mesh);
  }
  put(t, i, j, p, deep = 0) { const { from, cols } = this.tubes[t], n = from + i * (cols + 1) + j; this.at.setXYZ(n, p.x, p.y, p.z); this.deep.setX(n, deep); }
  cloth(t, i, j, x, y) { const { from, cols } = this.tubes[t]; this.uv.setXY(from + i * (cols + 1) + j, x, y); }
  /** Where a tube closes both edges are one place and are lit as one. */
  done() { this.at.needsUpdate = true; this.deep.needsUpdate = true; this.g.computeVertexNormals(); const n = this.g.getAttribute('normal'); for (const { from, rows, cols } of this.tubes) for (let i = 0; i <= rows; i += 1) { const a = from + i * (cols + 1), b = a + cols; P.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, P.x, P.y, P.z); n.setXYZ(b, P.x, P.y, P.z); }
    // Where cloth is drawn together to nothing it has no side; a normal of no length would be a black speck.
    const v = n.array; for (let i = 0; i < v.length; i += 3) if (v[i] * v[i] + v[i + 1] * v[i + 1] + v[i + 2] * v[i + 2] < 1e-6) v[i + 2] = 1; }
}
/** A line through some places: where one is after `d` metres of it, and which way it goes there. */
class Line {
  set(...p) { this.p = p; this.d = [0]; for (let i = 1; i < p.length; i += 1) this.d.push(this.d[i - 1] + p[i].distanceTo(p[i - 1])); this.long = this.d.at(-1); return this; }
  at(d, out, way) { let i = 0; const { p } = this; while (i < p.length - 2 && d > this.d[i + 1]) i += 1; const l = this.d[i + 1] - this.d[i] || 1e-6, k = (d - this.d[i]) / l; out.lerpVectors(p[i], p[i + 1], k); if (way) { way.subVectors(p[i + 1], p[i]).normalize(); const near = 0.045; // Round the bend, not over an edge.
      if (i < p.length - 2 && this.d[i + 1] - d < near) way.lerp(W.subVectors(p[i + 2], p[i + 1]).normalize(), 0.5 * (1 - (this.d[i + 1] - d) / near)).normalize(); else if (i > 0 && d - this.d[i] < near) way.lerp(W.subVectors(p[i], p[i - 1]).normalize(), 0.5 * (1 - (d - this.d[i]) / near)).normalize(); } return out; }
}
/** The same, but bent softly at every place: for sleeves. */
class Bow extends Line {
  set(...p) { const c = new THREE.CatmullRomCurve3(p, false, 'centripetal'), n = (p.length - 1) * 8; super.set(...Array.from({ length: n + 1 }, (_, i) => c.getPoint(i / n))); this.six = 8; return this; }
  after(i) { return this.d[i * this.six]; }
}
/** How far along `path` metres the cloth lies that is `k` of its `long` metres from its beginning: loose cloth gathers at the end. */
const gather = (k, long, path) => { const s = 1.5 * Math.max(0, long / path - 1); return s < 0.02 ? k * path : (path * (1 - Math.exp(-s * k * 1.4))) / (1 - Math.exp(-s * 1.4)); };

/**
 * The rings of a leg of the pajama, from the waistband down: [how far down, 1 = on the inner side]. The cloth is turned over at the band and at the hem, so one sees that it is thick and looks into it.
 */
const RINGS = [[0.055, 1], [0.012, 1], [0, 0.5], [0.012, 0], [0.060, 0], [0.080, 0], ...Array.from({ length: 14 }, (_, i) => [0.136 + 0.0605 * i, 0]), [0.985, 0], [1, 0.5], [0.985, 1], [0.92, 1]], RIM = 0.0065;
const LEG = 0.53, ROWS = RINGS.length - 1, COLS = 18, KURTA = 0.53, KR = 19, KC = 36, SR = 25, SC = 17, SLEEVE = 0.66;
/** How far along a sleeve ring `i` is: they lie closer at the shoulder, where it bends most. */
const along = (i) => (i / SR) ** 1.12;
/** The kurta from the neck down: how far below it, half as wide, half as deep. */
const CUT = [[0, 0.092, 0.086], [0.010, 0.112, 0.096], [0.026, 0.150, 0.108], [0.046, 0.176, 0.122], [0.082, 0.188, 0.136], [0.14, 0.188, 0.148], [0.24, 0.196, 0.168], [0.34, 0.212, 0.180], [0.44, 0.230, 0.192], [KURTA, 0.250, 0.206]];
const cutAt = (d) => { let i = 0; while (i < CUT.length - 2 && d > CUT[i + 1][0]) i += 1; const [a, b] = [CUT[i], CUT[i + 1]], k = clamp01((d - a[0]) / (b[0] - a[0])); return [mix(a[1], b[1], k), mix(a[2], b[2], k)]; };

/** How far under the neck ring `k` of the kurta is; the first ones are its collar and stand up. */
const below = (k) => (k < 0.06 ? mix(-0.018, 0, k / 0.06) : k < 0.24 ? mix(0, 0.050, (k - 0.06) / 0.18) : mix(0.050, KURTA, (k - 0.24) / 0.76));

export class Clothes {
  constructor(mama) {
    this.m = mama; const { place } = mama; this.pajama = new Tubes(place, clothStuff('dhari', { thin: 0.5, folds: true }), [{ rows: ROWS, cols: COLS }, { rows: ROWS, cols: COLS }]); this.kurta = new Tubes(place, clothStuff('kesar', { thin: 0.55, folds: true }), [{ rows: KR, cols: KC }, { rows: SR, cols: SC }, { rows: SR, cols: SC }]);
    for (const t of [0, 1]) for (let i = 0; i <= ROWS; i += 1) for (let j = 0; j <= COLS; j += 1) this.pajama.cloth(t, i, j, (j / COLS) * 0.44 + 0.011, LEG * (1 - RINGS[i][0]) + 0.2); for (let i = 0; i <= KR; i += 1) for (let j = 0; j <= KC; j += 1) this.kurta.cloth(0, i, j, (j / KC) * 1.10, KURTA - below(i / KR)); for (const t of [1, 2]) for (let i = 0; i <= SR; i += 1) for (let j = 0; j <= SC; j += 1) this.kurta.cloth(t, i, j, 2 + (j / SC) * 0.396, SLEEVE * (1 - along(i)));
    this.string(place); this.topi(mama); this.shoes(mama); this.path = new Line(); this.sleeve = new Bow(); this.hull = Array.from({ length: KR + 1 }, () => ({ c: V(), x: V(), z: V(), rx: 1, rz: 1 }));
  }

  /** What hangs in front of the pajama: two ends of a white cord, and the bow it makes. */
  string(place) { this.cord = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#efe3cc', roughness: 0.8 })); const N = 4 * 13, S = 6, index = []; for (let c = 0; c < 4; c += 1) for (let i = 0; i < 12; i += 1) for (let j = 0; j < S; j += 1) { const a = (c * 13 + i) * S + j, b = (c * 13 + i) * S + ((j + 1) % S); index.push(a, a + S, b, b, a + S, b + S); } this.cord.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * S * 3), 3)); this.cord.geometry.setIndex(index); this.cord.frustumCulled = false; this.cord.userData = { castShadow: false, receiveShadow: true }; place.add(this.cord); }
  tie(at, tie, drag, seen, hung = 0, round = null) {
    this.cord.visible = seen; if (!seen) return; const a = this.cord.geometry.getAttribute('position'), S = 6; let n = 0; const k = smooth(tie);
    // Two ends that hang, and two loops that come out of the knot.
    for (let c = 0; c < 4; c += 1) { const s = c % 2 ? 1 : -1, loop = c > 1; let last = null; for (let i = 0; i < 13; i += 1) { const q = i / 12; if (loop) { const b = q * TAU, r = 0.034 * k; P.set(s * (0.002 + r * (1 - Math.cos(b)) * 0.62), 0.004 * k - 0.010 * k * (1 - Math.cos(b)) + r * 0.42 * Math.sin(b), 0.006 + 0.006 * Math.sin(b * 0.5)); } else { const long = mix(0.17, 0.085, k); P.set(s * (0.006 + 0.028 * q) + drag[0] * q * q * 0.3, -long * q, 0.006 + 0.012 * Math.sin(q * 3) + drag[1] * q * q * 0.3); } P.add(at); /* On the bough: the two loops go up round the wood. */ if (loop && hung > 0.001) P.lerp(round(s, q), hung); const way = last ? W.subVectors(P, last).normalize() : W.set(0, -1, 0); last = P.clone(); L.set(0, 0, 1).cross(way).normalize(); if (L.lengthSq() < 0.1) L.set(1, 0, 0); const R = 0.0042 * (loop && k < 0.05 ? mix(0.01, 1.25, hung) : 1) * (q > 0.94 && !loop ? 1.5 : 1); for (let j = 0; j < S; j += 1) { const b = (j / S) * TAU, x = Math.cos(b) * R, z = Math.sin(b) * R; a.setXYZ(n, last.x + L.x * x, last.y + L.y * x, last.z + L.z * x + z); n += 1; } } } a.needsUpdate = true; this.cord.geometry.computeVertexNormals();
  }

  /**
   * The pajama: one pair of trousers, on him or in his hands. `up` 0 to 1: how far it is pulled up his legs; `tuck` 1: the kurta is over it and it lies close; `held` 0 to 1: its band is held open between two places (`hands`) and is not round his waist; `legs`: how far each of its legs still hangs empty from there (1) or is round his leg (0), and it flies (`fly`: radians out of the hang, `flap`: where the wave is); `tie`: the string; `hung`: it hangs from the bough by its string (`round`: where that goes).
   */
  pajamaAt({ seen = 1, up = 1, held = 0, legs = [0, 0], hands = null, fly = 0.3, flap = 0, puff = 0, tie = 1, tuck = 0, drag = [0, 0], down = V(0, -1, 0), out = V(0, 0, 1), floor = -9, hung = 0, round = null }) {
    const { m, pajama, path } = this, H = m.home; pajama.mesh.visible = seen; this.cord.visible = seen; if (!seen) return;
    const belly = m.at('hips', V(0, 0.552, 0.012)), turn = m.turnOf('hips', new THREE.Quaternion()), ax = V(1, 0, 0).applyQuaternion(turn), az = V(0, 0, 1).applyQuaternion(turn), front = V(), free = held > 0.001 || legs[0] > 0.001 || legs[1] > 0.001;
    // Held: the band is a ring from hand to hand; the nearer they are, the rounder it is.
    const e = V(1, 0, 0), mid = V(), ahead = V().copy(out); let half = 0.165, deep = 0.1, room = LEG; if (free) { e.subVectors(hands[0], hands[1]); half = e.length() / 2; e.normalize(); mid.lerpVectors(hands[1], hands[0], 0.5); ahead.addScaledVector(e, -e.dot(ahead)).addScaledVector(down, -down.dot(ahead)).normalize(); deep = Math.sqrt(Math.max(0.0030, 0.0445 - half * half)); half += 0.004; if (floor > -5) room = Math.min(LEG, Math.max(0.10, mid.y - floor)); }
    for (const t of [0, 1]) {
      const s = t ? -1 : 1, S = t ? 'R' : 'L', hip = m.at(`thigh${S}`, H[`thigh${S}`].at), knee = m.at(`shin${S}`, H[`shin${S}`].at), foot = m.at(`foot${S}`, V(H[`foot${S}`].at.x, H[`foot${S}`].at.y + 0.004, H[`foot${S}`].at.z)); path.set(foot, knee, hip, belly.clone()); const whole = path.long, top = whole * mix(0.10, 1, up), WC = V(), way = V(), C = V(), Q = V(), F = V();
      // Where the waist is: on the way up his legs, in the middle of both.
      { const other = t ? 'L' : 'R', a = path.at(top, V()), o = new Line().set(m.at(`foot${other}`, V(H[`foot${other}`].at.x, H[`foot${other}`].at.y + 0.004, H[`foot${other}`].at.z)), m.at(`shin${other}`, H[`shin${other}`].at), m.at(`thigh${other}`, H[`thigh${other}`].at), belly).at(top, V()); WC.addVectors(a, o).multiplyScalar(0.5); }
      const low = smooth((0.95 - up) / 0.4), rx = mix(0.151, 0.190, low) * (1 - 0.08 * tuck), rz = mix(0.142, 0.155, low) * (1 - 0.08 * tuck), crease = clamp01(LEG / top - 1), piled = clamp01(LEG / room - 1);
      for (let i = 0; i <= ROWS; i += 1) {
        const [k, inner] = RINGS[i], rim = RIM * inner, d = gather(k, LEG, top), waist = 1 - smooth((k - 0.03) / 0.26), band = Math.exp(-(((k - 0.072) / 0.010) ** 2)) * 0.004; path.at(Math.max(0.002, top - d), C, way); if (crease > 0.2) way.lerp(L.set(0, 1, 0), 0.8 * smooth((crease - 0.2) / 0.6)).normalize(); /* Cloth in a heap lies level. */ const wide = (1 - 0.32 * tuck * (1 - smooth((k - 0.42) / 0.22))) * mix(0.102, 0.078, smooth(k * 1.4)) * (1 + 0.10 * Math.sin(Math.PI * k)) + 0.014 * crease * Math.sin(Math.PI * (0.15 + 0.75 * k)); C.x += drag[0] * 0.25 * k * k; C.z += drag[1] * 0.25 * k * k; const lx = V().copy(ax).addScaledVector(way, -ax.dot(way)).normalize(), lz = V().crossVectors(lx, way).normalize(); if (lz.dot(az) < 0) lz.multiplyScalar(-1);
        // An empty leg: how it hangs, or flies; each in its own time. What does not find room over the ground lies in folds.
        const loose = free ? mix(held, mix(legs[t], (legs[0] + legs[1]) / 2, waist), smooth((k - 0.06) / 0.30)) : 0, d1 = gather(k, LEG, room); let dy = d1, dz = 0; if (loose > 0.001 && k > 0) { dy = 0; const n = 8; for (let q = 0; q < n; q += 1) { const kk = (k * (q + 0.5)) / n, a = fly * (0.25 + 0.75 * kk) + (0.10 + 0.50 * fly) * Math.sin(flap - kk * 3.4 + t * 1.1) * kk; dy += (Math.cos(a) * d1) / n; dz += (Math.sin(a) * d1) / n; } }
        for (let j = 0; j <= COLS; j += 1) {
          const a = (j / COLS) * TAU, c = Math.cos(a), z = Math.sin(a), fork = k < 0.27 ? smooth((-c - 0.20) / 0.45) : 0, gath = 0.004 * Math.sin(a * 9 + t) * (1 - smooth((k - 0.02) / 0.05) * 0.6), fold = 0.006 * k * Math.sin(a * 4 + t * 2 + 1.5 * Math.sin(k * 4)) + 0.0035 * Math.sin(a * 7 + 2) * smooth(k * 5) + crease * 0.012 * (0.8 * Math.sin(k * 19 + 1.7 * Math.sin(a + t * 2) + 0.9 * Math.sin(a * 2 + 1)) + 0.5 * Math.sin(k * 10 + a * 3)) * smooth(k * 3) + 0.0045 * Math.sin(k * 40 + 2 * Math.sin(a + t * 2)) * Math.exp(-(((k - 0.98) / 0.12) ** 2)), r = wide + fold + puff * 0.02 * Math.sin(Math.PI * k) - rim;
          Q.copy(C).addScaledVector(lx, s * c * r).addScaledVector(lz, z * r * 1.04 + 0.004);
          if (waist > 0.001) { const wx = Math.max(0, c) * (rx + gath - band - rim), wz = z * (rz + gath - band - rim); W.copy(WC).addScaledVector(way.set(0, -1, 0), (fork ? mix(d, gather(0.27, LEG, top), fork) : d) * 0.98).addScaledVector(ax, s * wx).addScaledVector(az, wz); Q.lerp(W, waist); }
          let shade = fold * 70; if (loose > 0.001) {
            // Soft folds down the empty cloth, from where the hands hold it; the band sags a little between them, in front more than behind.
            const soft = 0.0075 * smooth(k * 4) * Math.sin(a * 3 + t * 2.2 + 0.8 * Math.sin(k * 5 + flap * 0.5)) + 0.0040 * smooth(k * 6) * Math.sin(a * 6 + 1.3 * t + k * 2) + piled * 0.011 * (0.8 * Math.sin(k * 19 + 1.7 * Math.sin(a + t * 2) + 0.9 * Math.sin(a * 2 + 1)) + 0.5 * Math.sin(k * 10 + a * 3)) * smooth(k * 3), fx = 0.080 + 0.010 * k + 0.010 * piled * k + soft - rim, fz = 0.062 + 0.012 * k + 0.012 * piled * k + soft - rim, cx = mix(half * 0.5, 0.094, smooth(k * 2)) + 0.030 * k, x = mix(cx + c * fx, Math.max(0, c) * (half + gath - band - rim), waist), y = z * mix(fz, deep + gath - band - rim, waist), sag = waist * (z > 0 ? 0.024 : 0.006) * Math.abs(z) * (1 - Math.max(0, c) ** 2);
            F.copy(mid).addScaledVector(e, s * x).addScaledVector(down, (fork ? mix(dy, gather(0.27, LEG, room), fork) : dy) + sag).addScaledVector(ahead, y + dz); Q.lerp(F, loose); shade = mix(shade, soft * 75, loose); }
          if (tuck > 0.01) this.inside(Q, tuck);
          if (Q.y < floor) Q.y = floor + 0.12 * Math.max(-0.05, floor - Q.y); // What is too long lies on the ground.
          pajama.put(t, i, j, Q, shade - 0.45 * inner); if (inner === 0.5 && k === 0 && j === Math.round(COLS / 4)) { if (t) front.lerp(Q, 0.5); else front.copy(Q); }
        }
      }
    }
    pajama.done(); front.y -= 0.016; front.addScaledVector(free ? ahead : az, 0.004); this.tie(front, tie * (1 - held), drag, seen, hung, round);
  }

  /** What is under the kurta stays under it: a point of the pajama that would come out through it (a lifted knee) is taken back to its inner side. */
  inside(Q, much) {
    const H = this.hull, last = H[KR].c.y, edge = smooth((Q.y - last + 0.022) / 0.034) * much; if (edge <= 0) return; let i = KR - 1; while (i > 0 && H[i].c.y < Q.y) i -= 1; const a = H[i], b = H[i + 1], k = clamp01((a.c.y - Q.y) / Math.max(1e-4, a.c.y - b.c.y)); W.lerpVectors(a.c, b.c, k); P.subVectors(Q, W); const x = P.dot(b.x), z = P.dot(b.z), e = Math.hypot(x / mix(a.rx, b.rx, k), z / mix(a.rz, b.rz, k)); if (e <= 1) return; const f = (1 - 1 / e) * edge; Q.addScaledVector(b.x, -x * f).addScaledVector(b.z, -z * f);
  }

  /**
   * The kurta. `over`: how many metres it still is over his shoulders; `hung` 1: it hangs from the bough over the place where he will put it on, and nobody is in it; `shut` 0 to 1: his head has not found the hole; `sleeves`: how long each still is, 1 far over the hand, 0 pushed back; `drag`: how much it stays behind.
   */
  kurtaAt({ seen = 1, over = 0, hung = 0, shut = 0, sleeves = [0.3, 0.3], drag = [0, 0], poke = [0, 0, 0], puff = 0, sits = 0, floor = -9, lifted = 0 }) {
    const { m, kurta, path } = this, H = m.home; kurta.mesh.visible = seen; if (!seen) return;
    const own = (v, x, y, z) => v.lerp(W.set(x, y, z), hung), neck = own(m.at('neck', V(0, 0.862, -0.022)), 0, 0.862, -0.018), chest = own(m.at('chest', V(0, 0.715, -0.002)), 0, 0.715, -0.018), hips = own(m.at('hips', V(0, 0.470, 0.006)), 0, 0.47, -0.018), qc = m.turnOf('chest', new THREE.Quaternion()).slerp(STILL, hung), qh = m.turnOf('hips', new THREE.Quaternion()).slerp(STILL, hung), q = new THREE.Quaternion(), way = V(), C = V(), Q = V(), X = V(), Z = V(), Y = V(0, 1, 0).applyQuaternion(qc), head = m.b.head, skull = V(0, 1.142 - m.head.drop, -0.01).sub(H.head.at).applyMatrix4(head.matrixWorld).applyMatrix4(m.own), RX = 0.139 * EASY + 0.012, RY = 0.128 * EASY + 0.016, RZ = 0.150 * EASY + 0.022;
    const hem = hips.clone().add(V(drag[0] * 0.55, -0.285, drag[1] * 0.55)), lap = V(), line = path.set(neck.clone().addScaledVector(Y, HIGH), neck.clone(), chest, hips, hem), around = hung > 0.5 ? 0 : smooth((over - 0.002) / 0.020) * smooth((1.10 - over) / 0.05), slip = smooth(over / 0.010) * smooth((0.115 - over) / 0.060), hangs = smooth((over - 0.16) / 0.12), knees = hung > 0.01 ? 0 : Math.max(0, ...['L', 'R'].map((n) => m.at(`shin${n}`, H[`shin${n}`].at).z - hips.z - 0.075)), flat = hung * smooth((over - 0.5) / 0.3), air = over < 0.62 ? 1 : 0;
    // Over the bough: its middle lies on the wood, the hem hangs before it and the collar behind.
    const bough = (PEG.y - G) / TALL, drapes = (v, d, much) => { const q = d - 0.24, r = 0.108, a = Math.max(-1.45, Math.min(1.45, q / r)), rest = q - a * r, y = bough + Math.cos(a) * r - Math.abs(rest), z = (PEG.z - SPOT.z) / TALL + Math.sin(a) * r + 0.10 * rest * Math.sign(q) * Math.sign(rest); v.y = mix(v.y, y, much); v.z = mix(v.z, z + (v.z + 0.02) * 0.10, much); return v; };
    if (around > 0) { m.overHead(); /* His ears lie close to his head till the neck of the kurta is past them; then they spring out. */ const k = smooth((over - 0.09) / 0.07) * smooth((0.86 - over) / 0.12); for (const [n, s] of [['earL', 1], ['earR', -1]]) { m.b[n].scale.setScalar(1 - 0.62 * k); m.b[n].rotation.y -= s * 0.5 * k; } }
    for (let i = 0; i <= KR; i += 1) {
      const k = i / KR, d = below(k), [cx, cz] = cutAt(d); line.at(HIGH - over + d, C, way); const crown = shut > 0.001 ? smooth(shut) : 0; q.slerpQuaternions(qc, qh, smooth((d - over - 0.10) / 0.30)); X.set(1, 0, 0).applyQuaternion(q); Z.set(0, 0, 1).applyQuaternion(q); const low = smooth((d - 0.24) / 0.30); C.x += drag[0] * 0.18 * low; C.z += drag[1] * 0.18 * low + 0.006 + 0.55 * knees * low * (1 - sits); const L = sits * clamp01((d - 0.42) / 0.26); if (d > 0.42 && sits) C.lerp(lap.copy(hips).add(W.set(0, 0.030 - 0.02 * L, 0.055 * L)), sits);
      // His head has not found the hole: the cloth lies over it like a bag, round on top, and hangs down from there.
      const high = W.subVectors(C, skull).dot(Y) / RY, dome = Math.sqrt(Math.max(0, 1 - high * high)); let rx = cx * mix(1, 0.93, flat), rz = cz * mix(1, 0.42, flat) + 0.45 * knees * low * (1 - sits) + 0.150 * L; rx += 0.025 * L; if (over > 0.002 && air && dome > 0) C.addScaledVector(Z, 0.030 * dome * (1 - crown));
      if (crown > 0) { const g = Math.min(1, (d + 0.032) / 0.262), a = g * Math.PI / 2, down = clamp01((d - 0.230) / (KURTA - 0.230)), r = Math.sin(a); W.copy(skull).addScaledVector(Y, RY * Math.cos(a) + 0.010).addScaledVector(Z, 0.012); if (down > 0) W.lerp(C, down); C.lerp(W, crown); rx = mix(rx, mix(r * RX, cx, smooth(down)) + 0.004, crown); rz = mix(rz, mix(r * RZ, cz, smooth(down)) + 0.004, crown); }
      for (let j = 0; j <= KC; j += 1) {
        const a = (j / KC) * TAU, c = Math.cos(a), z = Math.sin(a), open = smooth((d - 0.06) / 0.4), fold = (0.017 * open * Math.sin(a * 7 + 1.2 * Math.sin(d * 9)) + 0.008 * open * Math.sin(a * 11 + 2 + d * 3)) * (1 + 0.6 * puff) + (0.006 * Math.sin(a * 5 + 1 + d * 22) + 0.005 * Math.sin(d * 52 + 2.6 * Math.sin(a * 2 + 0.6))) * Math.exp(-(((d - 0.17) / 0.10) ** 2)), sq = 1 + 0.05 * Math.sin(2 * a) ** 2 * (1 - crown); Q.copy(C).addScaledVector(X, c * (rx * sq + fold)).addScaledVector(Z, z * (rz * sq + fold) - 0.010 * (z < 0 ? 1 : 0) * open);
        // On the shoulders it slopes; the collar stands up a little.
        if (d < 0.05 && crown < 1) Q.addScaledVector(Y, (1 - crown) * ( 0.010 * (1 - Math.abs(c)) * (d < 0.004 ? 1.2 : 1) - 0.016 * Math.abs(c) ** 2 * smooth(d / 0.04))); if (poke[2] && i < 9) { W.set(poke[0], poke[1], 0.2).normalize(); X.copy(Q).sub(skull).normalize(); const e = X.dot(W); if (e > 0.6) Q.addScaledVector(W, poke[2] * smooth((e - 0.6) / 0.4)); X.set(1, 0, 0).applyQuaternion(q); }
        // He sits: it lies over his thighs, sags between them, and behind him on the ground.
        if (L > 0) Q.y += L * (z > 0 ? z * (0.062 - 0.040 * Math.exp(-((c / 0.22) ** 2))) - 0.05 * Math.abs(c) ** 3 : 0.16 * z);
        // Never through his head. When the edge of the neck has gone down over his face it slips under his chin.
        if (around > 0) { if (i < 3 && z > 0 && slip > 0) Q.addScaledVector(Y, -0.058 * slip * z); m.outside(Q, 0.011 + 0.0022 * Math.min(i, 7) + 0.4 * Math.max(0, fold), around, hangs * smooth((i - 2) / 4)); }
        if (flat > 0) drapes(Q, d, flat); if (Q.y < floor) { const deep = floor - Q.y; Q.x += (Q.x - C.x) * 1.1 * Math.min(0.5, deep * 6); Q.y = floor + 0.10 * deep; } kurta.put(0, i, j, Q, fold * 48);
      }
      { const h = this.hull[i]; h.c.copy(C); h.x.copy(X); h.z.copy(Z); h.rx = rx - 0.050; h.rz = rz - 0.050; }
    }
    for (const t of [0, 1]) {
      const S = t ? 'R' : 'L', s = t ? -1 : 1, sh = m.at(`arm${S}`, H[`arm${S}`].at), el = m.at(`fore${S}`, H[`fore${S}`].at), wr = m.at(`hand${S}`, H[`hand${S}`].at), f = V(m.dir[S].arm.x, m.dir[S].arm.y, 0).applyQuaternion(m.turnOf(`hand${S}`, q)), tip = wr.clone().addScaledVector(f, 0.16), raised = air ? 0.42 * over * (1 - hung) : 0, arm = (raised > 0.001 ? el.addScaledVector(Y, raised) : el).clone().sub(sh).normalize(), root = sh.clone().lerp(chest, 0.34).addScaledVector(arm, -0.024).addScaledVector(Y, 0.004 + over * 0.7), first = sh.clone().addScaledVector(arm, 0.055).addScaledVector(Y, -0.004 + over * 0.55); if (flat > 0) { const low = (v, x, d) => v.lerp(drapes(W.set(s * x, 0, 0), d, 1), flat); low(root, 0.075, 0.03); low(first, 0.150, 0.10); low(el, 0.185, 0.30); low(wr, 0.190, 0.43); low(tip, 0.195, 0.50); } // Cloth goes round an elbow in a bow, never over a corner.
      const l1 = 0.52 * el.distanceTo(first), l2 = 0.46 * el.distanceTo(wr), e1 = el.clone().lerp(first, l1 / Math.max(1e-4, el.distanceTo(first))), e2 = el.clone().lerp(wr, l2 / Math.max(1e-4, el.distanceTo(wr))); const path2 = this.sleeve.set(root, first, e1, e1.clone().add(e2).multiplyScalar(0.22).addScaledVector(el, 0.56), e2, wr, tip, flat > 0.99 ? tip.clone().add(V(0, -0.14, 0.01)) : tip.clone().add(V(drag[0] * 0.3, -0.14, drag[1] * 0.3 + 0.01)));
      const skin = path2.after(5), end = skin + mix(-0.075, 0.165, sleeves[t]), sag = 0.010;
      for (let i = 0; i <= SR; i += 1) {
        const k = along(i), full = 0.05 + SLEEVE, d = gather(k, full, end), crease = clamp01(full / end - 1); path2.at(Math.min(d, path2.long - 0.002), C, way); X.set(0, 0, 1).addScaledVector(way, -way.z).normalize(); if (X.lengthSq() < 0.2) X.set(1, 0, 0); Z.crossVectors(way, X).normalize(); C.y -= sag * Math.sin(Math.PI * k) * (1 - Math.abs(way.y)); const r = mix(0.050, 1, Math.sqrt(Math.max(0, 1 - (1 - clamp01(k / 0.20)) ** 2))) * mix(0.080, 0.068, smooth(k * 1.5)) + 0.006 * smooth((k - 0.7) / 0.3) + 0.006 * crease;
        for (let j = 0; j <= SC; j += 1) { const a = (j / SC) * TAU, fold = crease * 0.0115 * Math.sin(k * 40 + 1.5 * Math.sin(a * 2 + t)) * smooth(k * 2.4) + 0.0045 * Math.sin(a * 5 + k * 3) * k + 0.005 * Math.sin(k * 34 + 2 * Math.sin(a)) * Math.exp(-(((k - 0.42) / 0.12) ** 2)); Q.copy(C).addScaledVector(X, Math.cos(a) * (r + fold)).addScaledVector(Z, Math.sin(a) * (r + fold)); if (Q.y < C.y) Q.y -= 0.006 * (1 - Math.abs(way.y)); if (flat > 0) Q.z = mix(Q.z, C.z + (Q.z - C.z) * 0.45, flat); kurta.put(1 + t, i, j, Q, fold * 75); }
      }
    }
    // It hangs over its own place, wherever he is.
    if (hung > 0.999) { SPOTS.makeScale(TALL, TALL, TALL).setPosition(SPOT.x, G + 0.7 * lifted, SPOT.z); STEP.copy(m.place.matrix).invert().multiply(SPOTS); for (let i = 0; i < kurta.at.count; i += 1) { P.fromBufferAttribute(kurta.at, i).applyMatrix4(STEP); kurta.at.setXYZ(i, P.x, P.y, P.z); } }
    kurta.done();
  }

  /** The cap: stiff red velvet, a gold border and small gold flowers; round, a little higher in front. In the measure of his head. */
  topi(mama) {
    const joint = this.cap = new THREE.Group(); mama.mask.add(joint); const C = 34, prof = [[0.1235, -0.030], [0.1262, -0.026], [0.1262, -0.012], [0.1225, 0.010], [0.1175, 0.030], [0.1120, 0.041], [0.1030, 0.0465], [0.075, 0.0500], [0.040, 0.0520], [0.0004, 0.0528]], at = [], uv = [], index = []; let d = 0; prof.forEach(([r, y], i) => { if (i) d += Math.hypot(r - prof[i - 1][0], y - prof[i - 1][1]); for (let j = 0; j <= C; j += 1) { const a = (j / C) * TAU, front = 1 + 0.10 * Math.max(0, Math.sin(a)) * smooth((y + 0.02) / 0.05); at.push(Math.cos(a) * r, y * front, Math.sin(a) * r * 1.08); uv.push((j / C) * 0.78, d); } }); for (let i = 0; i < prof.length - 1; i += 1) for (let j = 0; j < C; j += 1) { const a = i * (C + 1) + j, b = a + C + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); const u = this.capU = { glow: { value: 0 } }, m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 1, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp float; varying vec2 vM; uniform float glow; float gold = 0.0, thread0 = 0.0; ${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 m = vM; vec3 c = vec3(0.205, 0.004, 0.012) * (0.8 + 0.4 * n2(m * 340.0)); float top = smoothstep(0.093, 0.097, m.y); vec2 q = vec2(near0(m.x, 0.039), m.y - 0.046); float r = length(q), a = atan(q.y, q.x), leaf = 0.0105 * (0.62 + 0.38 * abs(cos(a * 2.5))); float flower = line(r - leaf, 0.0011) + clamp((0.0024 - r) / (fwidth(r) + 1e-5) + 0.5, 0.0, 1.0); float bands = line(m.y - 0.006, 0.0022) + line(m.y - 0.026, 0.0012) + line(m.y - 0.0855, 0.0014), zig = line(m.y - 0.016 - 0.0045 * (abs(near0(m.x, 0.013)) / 0.0065 * 2.0 - 1.0), 0.0013); gold = clamp((flower * (1.0 - top)) * step(0.03, m.y) * step(m.y, 0.07) + bands + zig, 0.0, 1.0); thread0 = 0.75 + 0.5 * step(0.5, fract((m.x + m.y) / 0.0016)); c = mix(c, vec3(0.72, 0.42, 0.11) * mix(1.0, thread0, 0.6), gold); diffuseColor.rgb = gl_FrontFacing ? c : c * 0.4; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.95, 0.34, gold);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.85 * gold;').replace('#include <opaque_fragment>', '{ float e = 1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0); outgoingLight += (1.0 - gold) * vec3(0.62, 0.05, 0.05) * pow(e, 2.0) * 0.55 + diffuseColor.rgb * glow * 0.4; }\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'amrai-topi';
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.userData = { castShadow: true, receiveShadow: true }; joint.add(mesh); joint.visible = false;
  }
  /** `fall` 0 (as he likes it, a little at the back) to 1 (over his eyes); `lift`: over his head, not yet on it; `tilt`: to one side. */
  capAt({ seen = 1, on = 1, at = [0, 0, 0], turn = [0, 0, 0], fall = 0, lift = 0, tilt = 0, spin = 0 }) { const c = this.cap; c.visible = seen > 0.5; if (!c.visible) return; /* It slides over the round of his head, from the back of the crown down over his brow: his head is always in it, never through it. */ const lean = mix(-0.13, 0.66, fall), far = 0.111 + 0.004 * fall; c.scale.set(1 + 0.03 * fall, 1 + 0.14 * fall, 1 + 0.03 * fall); c.position.set(0.004 * tilt, 1.112 + far * Math.cos(lean) + lift, far * Math.sin(lean)); c.rotation.set(lean, spin, 0.12 * tilt, 'YXZ'); const e = this.m.b; for (const [n, s] of [['earL', 1], ['earR', -1]]) { e[n].rotation.z += -s * 0.55 * fall; e[n].rotation.y += -s * 0.3 * fall; }
    // Not on his head: it stands or flies where it is told (`at`, in the room of the set).
    if (on < 0.999) { const { mask } = this.m; mask.updateWorldMatrix(true, false); STEP.copy(mask.matrixWorld).invert().multiply(this.m.root.matrixWorld).multiply(SPOTS.makeRotationFromEuler(new THREE.Euler(...turn, 'YXZ')).scale(BIG.setScalar(EASY * TALL)).setPosition(...at)); STEP.decompose(P, TO, BIG); c.position.lerpVectors(P, L.copy(c.position), on); c.quaternion.slerp(TO, 1 - on); } }

  /** The shoes: soft green leather with gold stitches, open on top, the toe curled back in a point. */
  shoes(mama) {
    const R = 19, C = 14, at = [], uv = [], index = []; // Along the foot: where, half as wide, how high its upper edge is, how far the opening is.
    const cut = [[-0.050, 0.004, 0.030, 0.2], [-0.046, 0.017, 0.038, 0.55], [-0.034, 0.025, 0.036, 0.9], [-0.010, 0.027, 0.031, 1], [0.020, 0.0285, 0.030, 1], [0.050, 0.0325, 0.034, 0.95], [0.072, 0.0365, 0.040, 0.45], [0.090, 0.0385, 0.040, 0.05], [0.115, 0.0375, 0.035, 0], [0.140, 0.0310, 0.029, 0], [0.160, 0.0205, 0.023, 0], [0.176, 0.0110, 0.018, 0]], look = (f) => { let i = 0; while (i < cut.length - 2 && f > cut[i + 1][0]) i += 1; const k = smooth((f - cut[i][0]) / (cut[i + 1][0] - cut[i][0])); return [1, 2, 3].map((c) => mix(cut[i][c], cut[i + 1][c], k)); };
    for (let i = 0; i <= R; i += 1) { const k = i / R, body = Math.min(1, k / 0.78), f = mix(-0.050, 0.176, body), curl = Math.max(0, (k - 0.78) / 0.22), [w0, h, o] = look(f), w = w0 * (1 - 0.8 * curl), high = h * (1 - 0.72 * curl); for (let j = 0; j <= C; j += 1) { const u = (j / C) * 2 - 1, a = u * Math.PI * (1 - 0.30 * o) , x = Math.sin(a) * w * (1 + 0.12 * Math.abs(Math.sin(a))), y = (0.5 - 0.5 * Math.cos(a)) * high * (o > 0.02 ? 1 + 0.25 * o * smooth((Math.abs(u) - 0.8) / 0.2) : 1); let X = x, Y = y + 0.001, Z = f; if (curl) { const b = curl * 3.7, rr = 0.024 * (1 - 0.38 * curl); Z += Math.sin(b) * rr; Y += (1 - Math.cos(b)) * rr; } at.push(-X, Y, Z); uv.push(u * Math.max(0.012, w * 1.5), f + curl * 0.06); } }
    for (let i = 0; i < R; i += 1) for (let j = 0; j < C; j += 1) { const a = i * (C + 1) + j, b = a + C + 1; index.push(a, b, a + 1, a + 1, b, b + 1); } { // A red tuft on the tip.
      const from = at.length / 3, k = R * (C + 1) + Math.round(C / 2), tip = [at[k * 3], at[k * 3 + 1] + 0.004, at[k * 3 + 2]], A = 9, B = 6; for (let i = 0; i <= B; i += 1) for (let j = 0; j <= A; j += 1) { const a = (j / A) * TAU, b = (i / B) * Math.PI, r = 0.0135 * (1 + 0.10 * Math.sin(j * 5 + i * 3)); at.push(tip[0] + Math.sin(b) * Math.cos(a) * r, tip[1] + Math.cos(b) * r, tip[2] + Math.sin(b) * Math.sin(a) * r); uv.push(9 + j / A, i / B); } for (let i = 0; i < B; i += 1) for (let j = 0; j < A; j += 1) { const a = from + i * (A + 1) + j, b = a + A + 1; index.push(a, a + 1, b, a + 1, b + 1, b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
    const u = this.shoeU = { glow: { value: 0 } }, m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.42, metalness: 1, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }); m.envMapIntensity = 1.1; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vM; varying vec3 vWhere;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = uv; vWhere = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp float; varying vec2 vM; varying vec3 vWhere; uniform float glow; float gold = 0.0; ${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 m = vM; float worn = n3(vWhere * 60.0); vec3 c = mix(vec3(0.010, 0.085, 0.042), vec3(0.022, 0.150, 0.070), worn); vec2 q = vec2(m.x, m.y - 0.100); float r = length(q * vec2(1.0, 0.8)), st = step(0.35, fract((abs(m.x) + m.y) / 0.0042)); gold = clamp((line(r - 0.0215, 0.0011) + line(r - 0.0135, 0.0009) + clamp((0.0045 - r) / (fwidth(r) + 1e-5) + 0.5, 0.0, 1.0)) * st + line(abs(m.x) - 0.036, 0.0010) * st + line(m.y - 0.078 - 0.3 * abs(m.x), 0.0014), 0.0, 1.0) * step(0.004, vWhere.y); c = mix(c, vec3(0.90, 0.56, 0.16), gold); if (vWhere.y < 0.0045) c = vec3(0.13, 0.065, 0.032); if (!gl_FrontFacing) c = vec3(0.42, 0.14, 0.055) * (0.6 + 0.4 * worn); if (m.x > 8.0) { c = vec3(0.42, 0.020, 0.022) * (0.55 + 0.6 * n3(vWhere * 420.0)); gold = 0.0; } diffuseColor.rgb = c; }`).replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.8 * gold;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.40 + 0.2 * n3(vWhere * 200.0), 0.35, gold);').replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * glow * 0.4;\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'amrai-jutti';
    this.pair = ['L', 'R'].map((S) => { const o = new THREE.Mesh(g, m), a = mama.home[`foot${S}`].at; o.position.set(-(0) , -a.y, 0); o.scale.set(S === 'L' ? 1.40 : -1.40, 1.36, 1.26); o.frustumCulled = false; o.userData = { castShadow: true, receiveShadow: true }; const joint = new THREE.Group(); joint.add(o); mama.b[`foot${S}`].add(joint); joint.visible = false; return joint; }); this.free = this.pair.map((p) => { const o = p.children[0].clone(), g0 = new THREE.Group(); o.position.set(0, 0, 0); o.userData = { castShadow: true, receiveShadow: true }; g0.scale.setScalar(TALL); g0.add(o); g0.visible = false; mama.root.add(g0); return g0; });
  }
  /** Which shoes are on. */
  shoesAt(on, at = null) { this.pair.forEach((p, i) => { p.visible = on[i] > 0.5; const S = i ? 'R' : 'L', b = this.m.b; b[`toe${S}`].scale.setScalar(p.visible ? 0.3 : 1); b[`toes${S}`].scale.setScalar(p.visible ? 0.72 : 1); /* In a shoe the toes lie close together. */ const f = this.free[i]; f.visible = Boolean(at) && !p.visible; if (f.visible) { const [x, y, z, a = 0, tip = 0] = at[i]; f.position.set(x, y, z); f.rotation.set(tip, a, 0, 'YXZ'); } }); }
  glow(pajama, kurta, cap, shoe) { this.pajama.stuff.userData.glow.value = pajama; this.kurta.stuff.userData.glow.value = kurta; this.capU.glow.value = cap; this.shoeU.glow.value = shoe; }
}
