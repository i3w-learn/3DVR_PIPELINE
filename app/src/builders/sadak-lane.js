/**
 * How the street of "Safe on the road" goes on at both ends: beside the last shops two
 * dwelling houses with deep windows, a balcony, washing and flower pots; behind them more
 * houses, each further back, smaller and paler; a neem tree, poles with their wires, a
 * water tank on legs and the tower of a small temple far away.
 *
 * All of it goes into the one net of the town (sadak-town.js): no draw call of its own.
 * And the bark of the tree on the near footpath, with its painted band.
 * Registers nothing.
 */
import { TAU, V, WALL, mix } from './sadak-stuff.js';
import { gritty } from './sadak-wet.js';

const dim = (color, k) => { const c = new THREE.Color(color); return c.multiplyScalar(k); };

/** A house to live in: `x` its middle, `z` its front, `wall` and `trim` its colours, `on` what is on its balcony. The windows lie a hand's length deep in the wall. */
function dwelling(m, T, crown, { x, z, w, wall, trim, wood, on }) {
  const x0 = x - w / 2, x1 = x + w / 2, floor = 2.3, high = 4.05, lit = (y) => mix(0.8, 1.04, y / high), deep = z - 0.2, third = w / 3;
  const face = (a, b, y0, y1) => m.sheet(V(a, y0, z), V(b, y0, z), V(b, y1, z), V(a, y1, z), wall, { low: lit(y0), high: lit(y1) });
  /** One floor: the wall round its openings [from, to, sill, top]. */
  const storey = (y0, y1, holes) => { let a = x0; for (const [p, q, s, t] of holes) { face(a, p, y0, y1); if (s > y0) face(p, q, y0, s); face(p, q, t, y1); a = q; } face(a, x1, y0, y1); };
  const mids = [x0 + third * 0.55, x, x1 - third * 0.55], window = (c, y, tall = 1.12) => [c - 0.42, c + 0.42, y, y + tall], door = (c, y, tall = 1.86) => [c - 0.44, c + 0.44, y, y + tall];
  const low = [window(mids[0], 0.82), door(mids[1], 0.12), window(mids[2], 0.82)], up = [window(mids[0], floor + 0.5, 1.0), door(mids[1], floor + 0.1, 1.55), window(mids[2], floor + 0.5, 1.0)]; storey(0, floor, low); storey(floor, high, up);
  m.sheet(V(x1, 0, z), V(x1, 0, z - 3), V(x1, high, z - 3), V(x1, high, z), wall, { low: 0.66, high: 0.82 }); m.sheet(V(x0, 0, z - 3), V(x0, 0, z), V(x0, high, z), V(x0, high, z - 3), wall, { low: 0.76, high: 0.94 });
  for (const [k, [a, b, s, t]] of [...low, ...up].entries()) {
    const gate = t - s > 1.5, mid = (a + b) / 2; m.sheet(V(a, s, deep), V(a, s, z), V(a, t, z), V(a, t, deep), dim(wall, 0.62)); m.sheet(V(b, s, z), V(b, s, deep), V(b, t, deep), V(b, t, z), dim(wall, 0.95)); m.sheet(V(a, t, z), V(b, t, z), V(b, t, deep), V(a, t, deep), dim(wall, 0.42)); m.sheet(V(a, s, z), V(b, s, z), V(b, s, deep), V(a, s, deep), dim(wall, 1.02));
    if (gate) { m.sheet(V(a, s, deep), V(b, s, deep), V(b, t, deep), V(a, t, deep), wood, { low: 0.82, high: 0.5 }); for (const q of [-0.2, 0.2]) for (const y of [0.16, 0.54 * (t - s)]) m.box(mid + q, s + y, deep + 0.012, 0.28, 0.36 * (t - s), 0.024, dim(wood, 1.22), 'flrtu', { low: 0.86, high: 0.72 }); }
    else {
      // Glass that holds the evening sky, a cross of wood, bars of iron, one wing of the shutter open.
      m.sheet(V(a, s, deep), V(b, s, deep), V(b, t, deep), V(a, t, deep), '#4d626d', { low: 1.25, high: 0.5 }); m.box(mid, s, deep + 0.02, 0.05, t - s, 0.03, trim, 'flr', { low: 0.95, high: 0.7 }); m.box(mid, s + 0.62, deep + 0.02, b - a, 0.045, 0.03, trim, 'f'); for (let i = 1; i < 5; i += 1) m.sheet(V(mix(a, b, i / 5) - 0.009, s, z - 0.06), V(mix(a, b, i / 5) + 0.009, s, z - 0.06), V(mix(a, b, i / 5) + 0.009, t, z - 0.06), V(mix(a, b, i / 5) - 0.009, t, z - 0.06), '#3d4a4c');
      if (k % 2 === 0) { const out = 0.34; m.sheet(V(a - 0.16, s, z + out), V(a, s, z), V(a, t, z), V(a - 0.16, t, z + out), wood, { low: 1.05, high: 1.2 }); m.sheet(V(b, s, z), V(b + 0.16, s, z + out), V(b + 0.16, t, z + out), V(b, t, z), wood, { low: 0.72, high: 0.86 }); }
      m.box(mid, s - 0.07, z + 0.05, b - a + 0.16, 0.07, 0.16, trim, 'flrt');
    }
    // The sun shade of stone above it, and its shadow on the wall.
    if (!(gate && k > 2)) { m.sheet(V(a - 0.1, t - 0.16, z + 0.006), V(b + 0.18, t - 0.16, z + 0.006), V(b + 0.14, t + 0.08, z + 0.006), V(a - 0.14, t + 0.08, z + 0.006), dim(wall, 0.66)); m.sheet(V(a + 0.002, t - 0.17, z + 0.004), V(b, t - 0.17, z + 0.004), V(b, t, z + 0.004), V(a + 0.002, t, z + 0.004), dim(wall, 0.3)); m.box(mid, t + 0.08, z + 0.2, b - a + 0.3, 0.06, 0.4, trim, 'flrtu', { low: 0.86, high: 1.02 }); }
  }
  // The painted foot, the ledge between the floors, the edge of the roof, a black tank for water on it.
  m.box(x, 0, z + 0.014, w, 0.42, 0.03, wood, 'ft', { low: 0.7, high: 1, n: 3 }); m.box(x, 0, z + 0.2, 1.2, 0.12, 0.4, '#b9ab97', 'flrt'); m.box(x, floor - 0.06, z + 0.03, w + 0.06, 0.1, 0.08, trim, 'flrtu'); m.box(x, high, z - 0.02, w + 0.16, 0.13, 0.24, trim, 'flrtu'); m.box(x, high + 0.13, z - 0.08, w, 0.2, 0.12, wall, 'flrt'); m.turned(x + Math.sign(x) * w * 0.27, z - 1.3, [[0.36, high], [0.4, high + 0.2], [0.4, high + 0.86], [0.3, high + 1.0], [0.12, high + 1.05], [0, high + 1.12]], '#4a4a4c', 8);
  // The balcony: a slab on two brackets with its shadow below, a rail of iron, and what the people have put out.
  const bx0 = x - third * 0.72, bx1 = x + third * 0.72, y = floor + 0.04, out = z + 0.78; m.sheet(V(bx0 - 0.1, y - 0.62, z + 0.008), V(bx1 + 0.35, y - 0.62, z + 0.008), V(bx1 + 0.1, y, z + 0.008), V(bx0, y, z + 0.008), dim(wall, 0.62)); m.box(x, y, z + 0.39, bx1 - bx0, 0.1, 0.78, trim, 'flrtu', { low: 0.9, high: 1.02 });
  for (const q of [bx0 + 0.16, bx1 - 0.16]) { m.sheet(V(q, y - 0.42, z), V(q, y, out - 0.16), V(q, y, z), V(q, y - 0.1, z), dim(trim, 0.8)); }
  const bar = (a, b, zz) => { for (let i = 0; i <= Math.round((b - a) / 0.2); i += 1) { const p = Math.min(a + i * 0.2, b); m.sheet(V(p - 0.01, y + 0.1, zz), V(p + 0.01, y + 0.1, zz), V(p + 0.01, y + 0.82, zz), V(p - 0.01, y + 0.82, zz), '#41585a'); } m.box((a + b) / 2, y + 0.8, zz, b - a, 0.045, 0.045, '#41585a', 'ft'); m.box((a + b) / 2, y + 0.18, zz, b - a, 0.025, 0.02, '#41585a', 'f'); }; bar(bx0, bx1, out - 0.03);
  for (const q of [bx0, bx1]) m.box(q, y + 0.1, out - 0.03, 0.045, 0.78, 0.045, '#41585a', 'flr');
  if (on === 'washing') {
    // Cloth over the rail and on a line: it hangs loose and the wind has it.
    const cloth = (a, b, top, down, zz, colors, folds) => { const n = 5; for (let j = 0; j < 3; j += 1) { const first = m.at.length / 3, ya = top - (top - down) * (j + 1) / 3, yb = top - (top - down) * j / 3; m.sheet(V(a, ya, zz), V(b, ya, zz), V(b, yb, zz), V(a, yb, zz), colors[j], { n, bend: (u) => 0.03 * Math.sin(u * folds + a), low: 0.86, high: 1 }); for (let i = first; i < m.at.length / 3; i += 1) m.loose.set(i, 0.9 * ((top - m.at[i * 3 + 1]) / (top - down)) ** 1.5); } };
    cloth(bx0 + 0.12, bx0 + 0.66, y + 0.86, y + 0.02, out + 0.02, ['#e9b23c', '#e9b23c', '#c2413a'], 14); const line = y + 1.42; m.sheet(V(bx0, line, out - 0.1), V(bx1, line, out - 0.1), V(bx1, line + 0.014, out - 0.1), V(bx0, line + 0.014, out - 0.1), '#e8e2d2'); for (const q of [bx0, bx1]) m.box(q, y + 0.8, out - 0.1, 0.035, 0.74, 0.035, '#41585a', 'flr');
    cloth(bx0 + 0.78, bx0 + 1.1, line, line - 0.52, out - 0.09, ['#f2efe6', '#f2efe6', '#f2efe6'], 9); cloth(bx0 + 1.18, bx0 + 1.5, line, line - 0.44, out - 0.09, ['#5fa8a0', '#5fa8a0', '#4c958e'], 8); cloth(bx0 + 1.6, bx0 + 1.94, line, line - 0.6, out - 0.09, ['#d9728a', '#d9728a', '#d9728a'], 10);
  } else {
    for (const [i, q] of [0.16, 0.5, 0.84].entries()) { const p = mix(bx0, bx1, q); m.turned(p, out - 0.2, [[0.1, y + 0.1], [0.15, y + 0.34], [0.17, y + 0.35], [0.17, y + 0.4]], '#b9613f', 8); crown(T, [[p, y + 0.62, out - 0.2, 0.24]], { thick: 105, card: 0.13, seed: 60 + i, hue: ['#cfe59a', '#ffb0a0', '#d8e8a0'][i], kinds: [2, 3], floor: 0.55 }); }
  }
}

/** A plain house further off: walls, pale windows, a sun shade, the edge of its roof. */
function distant(m, [x, w, h, z, wall, trim]) {
  m.box(x, 0, z, w, h, 2, wall, 'flrt', { low: 0.86, high: 1.02 }); const n = Math.round(w / 1.5), rows = Math.floor(h / 1.9), front = z + 1;
  for (let i = 0; i < n; i += 1) for (let j = 0; j < rows; j += 1) { const c = x + ((i + 0.5) / n - 0.5) * w * 0.94, y = 0.9 + j * 1.8; m.box(c, y - 0.06, front + 0.01, 0.78, 1.04, 0.02, '#efe6d4', 'f'); m.box(c, y, front + 0.02, 0.62, 0.92, 0.02, (i * 5 + j * 3 + Math.round(Math.abs(x))) % 4 === 0 ? '#c9a995' : '#93a6ad', 'f', { low: 0.8, high: 1.16 }); m.box(c, y, front + 0.03, 0.05, 0.92, 0.02, '#e9dfcb', 'f'); m.box(c, y + 1.02, front + 0.12, 0.92, 0.07, 0.24, '#dccfb8', 'fu'); } m.box(x, 2.2, z + 1.0, w + 0.06, 0.08, 0.1, trim, 'ftu'); m.box(x, h, z + 0.9, w + 0.2, 0.18, 0.34, trim, 'flrtu');
}

/** Along the road itself, for a child who turns the head (`s` -1 left, 1 right): house after house, paler and paler. The first stands at ROW from the middle. */
export const ROW = 17.2;
export function row(m, s) {
  for (const one of s < 0 ? [[-20.2, 5, 3.9, -10.5, '#d9c08e', '#efe4cf'], [-27, 5.4, 4.9, -10.6, '#c98f7c', '#ece2cd'], [-35.4, 7, 3.8, -10.5, '#a9bfa8', '#eadfca'], [-46, 9, 4.8, -10.7, '#d8c8b4', '#e8dcc6']] : [[19.8, 5, 4.0, -10.5, '#e2b48f', '#efe4cf'], [26.6, 5.4, 5.0, -10.6, '#a8c4c4', '#ece2cd'], [35, 7, 3.8, -10.5, '#dcab93', '#eadfca'], [45.6, 9, 4.7, -10.7, '#d8cfa8', '#e8dcc6']]) distant(m, one);
}

/** The rest of the street, both ways. */
export function street(m, T, { crown, wood }) {
  // The bare earth on which the far houses stand.
  m.sheet(V(-70, -0.02, -8.9), V(70, -0.02, -8.9), V(70, -0.02, -60), V(-70, -0.02, -60), '#c8b28c', { n: 4, m: 6, low: 1, high: 1 });
  dwelling(m, T, crown, { x: -10.95, z: WALL - 0.55, w: 4.5, wall: '#e08f86', trim: '#f3e3c8', wood: '#7d4b3a', on: 'washing' }); dwelling(m, T, crown, { x: 10.85, z: WALL - 0.5, w: 4.5, wall: '#8cc3e4', trim: '#f4ecd8', wood: '#5d6f86', on: 'pots' });
  for (const one of [[-16.1, 4.6, 3.7, -13.4, '#e3c88f', '#efe4cf'], [-21.4, 5.0, 5.0, -17.5, '#b9cdb4', '#ece2cd'], [-28, 5.6, 4.0, -22.5, '#dcab93', '#eadfca'], [16.0, 4.6, 3.8, -13.2, '#e5b9a0', '#efe4cf'], [21.6, 5.0, 5.2, -17.8, '#e2cf9b', '#ece2cd'], [28, 5.6, 4.2, -22.5, '#adc3c6', '#eadfca'], [6.4, 3, 5.0, -18, '#d8c8b4', '#e8dcc6'], [-8.2, 3.6, 4.8, -18, '#cfd2c8', '#e8dcc6']]) distant(m, one);
  // Trees between them: a neem on each side, and green far off that closes the view.
  for (const s of [-1, 1]) { const x = s * 13.9, z = -10.4; wood(m, [V(x, -0.1, z), V(x + 0.1, 1.1, z), V(x - 0.1 * s, 2.3, z - 0.1), V(x + 0.1, 3.4, z)], 0.17, 0.07, '#75604f', 7, 5); crown(T, [[x, 4.0, z, 1.15], [x - 1.0, 3.7, z - 0.2, 0.85], [x + 1.0, 3.8, z - 0.2, 0.9], [x + 0.2 * s, 4.9, z - 0.3, 0.85]], { thick: 30, card: 0.48, seed: 31 + s, hue: s > 0 ? '#c3d79a' : '#b3cc94', kinds: [0, 1] }); }
  crown(T, [[-18.4, 2.2, -21, 2.2], [-24.6, 2.6, -25, 2.7], [-33, 3.0, -28, 3.4], [18.6, 2.3, -21.5, 2.2], [25, 2.6, -25, 2.7], [33, 3.0, -28, 3.4], [-41, 3.4, -32, 4.2], [41, 3.4, -32, 4.2]], { thick: 2.6, card: 1.9, seed: 43, hue: '#a9c19a', kinds: [0, 1, 2, 3] });
  // Poles behind the houses, and wires that hang from one to the next; one goes down to the roof of the house.
  const wire = (a, b, sag, thick) => { const n = 5, at = (k) => V(mix(a.x, b.x, k), mix(a.y, b.y, k) - sag * 4 * k * (1 - k), mix(a.z, b.z, k)); for (let i = 0; i < n; i += 1) { const p = at(i / n), q = at((i + 1) / n), up = V(0, thick, 0); if (p.x > q.x) m.sheet(q, p, V().addVectors(p, up), V().addVectors(q, up), '#4a4642'); else m.sheet(p, q, V().addVectors(q, up), V().addVectors(p, up), '#4a4642'); } };
  for (const s of [-1, 1]) { let from = null; for (const [x, z] of [[12.7, -13.2], [19, -16.4], [26, -21], [34, -27]]) { const p = V(s * x - (s < 0 ? 2.6 : 0), 6.9, z); /* on the left further out: there the great word stands */ m.turned(p.x, p.z, [[0.11, 0], [0.065, p.y + 0.14]], '#8d867c', 6); m.box(p.x, p.y - 0.3, p.z, 1.1, 0.09, 0.09, '#6b645c', 'flrtu'); const to = [V(p.x - 0.48, p.y - 0.1, p.z), V(p.x + 0.48, p.y - 0.1, p.z)]; for (const t of to) m.box(t.x, t.y - 0.12, t.z, 0.08, 0.13, 0.08, '#e9e2d2', 'flr'); if (from) to.forEach((t, i) => wire(from[i], t, 0.2 + 0.03 * p.distanceTo(from[i]), 0.016 + 0.001 * -p.z)); else { const roof = V(s * 12.2, 5.0, -11.4); m.box(roof.x, 4.0, roof.z, 0.06, 1.05, 0.06, '#8d867c', 'flr'); wire(roof, to[s > 0 ? 0 : 1], 0.18, 0.03); } from = to; } }
  // A water tank on its legs, and the tower of a small temple with its flag.
  { const x = -19.5, z = -29; for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) m.box(x + a * 1.1, 0, z + b * 0.8, 0.26, 6.4, 0.26, '#cdbfa8', 'flr'); for (const y of [2.4, 4.4]) m.box(x, y, z + 0.8, 2.4, 0.18, 0.18, '#cdbfa8', 'ft'); m.turned(x, z, [[0.5, 6.2], [1.75, 6.9], [1.8, 7.1], [1.8, 8.7], [1.5, 9.2], [0.5, 9.6], [0, 9.65]], '#d9cdb8', 12); }
  { const x = 17.5, z = -30; m.turned(x, z, [[2.3, 0], [2.3, 3.4], [2.5, 3.5], [2.1, 3.7], [2.0, 5.2], [1.75, 6.8], [1.35, 8.3], [0.85, 9.5], [0.5, 10.0], [0.72, 10.2], [0.72, 10.4], [0.4, 10.6], [0.16, 10.8], [0.2, 11.0], [0, 11.3]], '#e9c9a4', 10); m.box(x, 11.2, z, 0.05, 1.5, 0.05, '#8a5a44', 'f'); const first = m.at.length / 3; m.sheet(V(x, 12.0, z + 0.03), V(x + 1.2, 12.2, z + 0.03), V(x + 1.2, 12.3, z + 0.03), V(x, 12.7, z + 0.03), '#e8792e', { n: 3 }); for (let i = first; i < m.at.length / 3; i += 1) m.loose.set(i, 1.6 * (m.at[i * 3] - x)); }
}

/* -------------------------------------------------------------- bark -- */

/** The trunk of the neem on the near footpath through `points`: ridges that run up it, a knot where a bough once was, roots that take hold of the ground. `from`: how high its foot is (a bough begins high up: no root, no paint). */
export function trunk(points, r0, r1, across = 16, steps = 17, from = -0.1) {
  const line = new THREE.CatmullRomCurve3(points), at = [], normal = [], uv = [], index = [], P = V(), T = V(), S = V(), N = V(), long = line.getLength(), knot = [-0.55, 1.46];
  const wide = (k, a, h) => { const root = Math.max(0, 1 - h / 0.42), lobes = Math.max(0, Math.cos(a * 5 + 0.6)) ** 1.5, d = Math.hypot(Math.atan2(Math.sin(a - knot[0]), Math.cos(a - knot[0])) * 0.16, h - knot[1]) / 0.13; return mix(r0, r1, k ** 0.75) * (1 + 0.05 * Math.sin(a * 3 + h * 2.2) + 0.03 * Math.sin(a * 7 - h * 3) + root ** 2 * (0.35 + 1.5 * lobes) + 0.3 * Math.exp(-d * d)); };
  for (let j = 0; j <= steps; j += 1) { const k = (j / steps) ** 1.25; line.getPointAt(k, P); line.getTangentAt(k, T); S.set(1, 0, 0).addScaledVector(T, -T.x).normalize(); N.crossVectors(S, T).normalize(); for (let i = 0; i <= across; i += 1) { const a = (i / across) * TAU, r = wide(k, a, k * long + from), x = Math.sin(a), y = Math.cos(a); at.push(P.x + (S.x * x + N.x * y) * r, P.y + (S.y * x + N.y * y) * r, P.z + (S.z * x + N.z * y) * r); normal.push(S.x * x + N.x * y, S.y * x + N.y * y, S.z * x + N.z * y); uv.push((i / across) * (from > 1 ? 0.36 : 1), k * long + from); } }
  for (let j = 0; j < steps; j += 1) for (let i = 0; i < across; i += 1) { const a = j * (across + 1) + i, b = a + across + 1; index.push(a, a + 1, b, b, a + 1, b + 1); } return { at, normal, uv, index };
}

/** The stuff of that tree: grey brown bark with deep long furrows, a little moss on the side away from the sun; and the band that is painted on street trees in India: red brown, with white above and below. */
export function barkStuff() {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92, metalness: 0, envMapIntensity: 0.3 }); m.userData.leafFinished = true;
  m.onBeforeCompile = (s) => { s.uniforms.grit = { value: gritty() }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 round_; varying vec2 vRound; varying vec3 vIn;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vRound = round_; vIn = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D grit; varying vec2 vRound; varying vec3 vIn;
/** How high the bark stands at p (once round, metres up): long plates between furrows that part and meet; round the knot they bend. */
float bark(vec2 p) { vec2 d = vec2((fract(p.x - 0.9125 + 0.5) - 0.5) * 1.0, p.y - 1.46) / vec2(0.11, 0.13); float k = exp(-dot(d, d)); vec2 q = vec2(p.x + 0.05 * k * sign(d.x) , p.y); float w = texture2D(grit, vec2(q.x, q.y * 0.42)).r - 0.5, a = texture2D(grit, vec2(q.x * 3.0 + 0.10 * w, q.y * 0.36)).g, b = texture2D(grit, vec2(q.x * 5.0 + 0.2 * w, q.y * 0.9 + 0.3)).b, c = texture2D(grit, vec2(q.x * 7.0, q.y * 3.1)).a; float h = smoothstep(0.02, 0.17, abs(a - 0.5)) * 0.62 + 0.26 * b + 0.12 * c; float r = length(d); float ring = 0.5 + 0.5 * cos(r * 9.0); return mix(h, 0.25 + 0.6 * ring * smoothstep(0.12, 0.5, r), smoothstep(1.35, 0.8, r)); }`)
      .replace('#include <map_fragment>', `float gBark = bark(vRound); { float up = vRound.y, n = texture2D(grit, vRound * vec2(2.0, 0.8)).r, f = texture2D(grit, vRound * vec2(6.0, 5.0)).a; vec3 hue = mix(vec3(0.085, 0.062, 0.046), mix(vec3(0.235, 0.17, 0.12), vec3(0.29, 0.24, 0.19), n), smoothstep(0.05, 0.8, gBark)) * (0.8 + 0.4 * f); hue = mix(hue, vec3(0.13, 0.17, 0.06), 0.55 * smoothstep(0.5, 0.72, n) * smoothstep(1.6, 0.1, up));
  // Paint lies on the ridges and leaves the deepest furrows dark; its edge is drawn by hand.
  float e = up + 0.022 * (texture2D(grit, vec2(vRound.x * 2.0, 0.3)).g - 0.5), on = smoothstep(0.02, 0.2, gBark + 0.25 * (f - 0.45)), white = smoothstep(0.268, 0.276, e) * (1.0 - smoothstep(1.094, 1.102, e)), red = smoothstep(0.398, 0.406, e) * (1.0 - smoothstep(0.964, 0.972, e)); vec3 paint = mix(vec3(0.80, 0.77, 0.70), vec3(0.150, 0.036, 0.022), red) * (0.72 + 0.3 * gBark + 0.16 * f); hue = mix(hue, paint, white * on * 0.94);
  hue *= mix(0.55, 1.0, smoothstep(-0.02, 0.22, up)); diffuseColor.rgb = hue; }`)
      .replace('#include <normal_fragment_maps>', `{ float h = gBark; vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); vec2 g = vec2(dFdx(h), dFdy(h)) * 0.018; normal = normalize(abs(det) * normal - sign(det) * (g.x * r1 + g.y * r2)); }`); };
  m.customProgramCacheKey = () => 'sadak-bark-3'; return m;
}
