/**
 * The hair of the three of "How we send news and talk", worked out from numbers, with what is worn on a head: ribbons, jasmine, a knitted cap, ear rings. Used by khabar-make.js.
 *
 * Hair is laid in sheets that follow the way it is combed (across it `u`, along it `v`), with locks in them, and single locks on top; plaits are three
 * strands each. `hold` says how far a place goes with what the hair hangs on (1) and not with the head (0). A moustache and an old man's brows are tufts
 * that move with the face (`fur`: the same parts of a face as in khabar-heads.js). Each head has it twice or three times: `near`, `far`, and `less` for those farthest off.
 */
import { TAU, add, clamp, clamp01, cross, dice, dot, front, len, lerp3, mix, noise, outward, ramp, slope, smooth, sub, unit } from './khabar-form.js';

const slerp = (a, b, k) => { const w = Math.acos(clamp(dot(a, b), -1, 1)), s = Math.sin(w); return s < 1e-5 ? a : unit(add(a.map((v) => (v * Math.sin((1 - k) * w)) / s), b, Math.sin(k * w) / s)); };
const curve = (P, k) => { const n = P.length - 1, x = clamp01(k) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i, p = (j) => P[clamp(j, 0, n)], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2); return b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)); };
const hex = (h) => { const n = Number.parseInt(h.slice(1), 16), l = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return [l(n >> 16), l((n >> 8) & 255), l(n & 255)]; };
const flip = (side) => (p) => [p[0] * side, p[1], p[2]];

export function hairNet(name, form, near, less = 1) {
  const { P, solid, hairEdge, LOWER, polar, lip, moved, brow, REST, MOUTH } = form, f = solid(), random = dice(31 + (P.seed ?? 0)), light = (b) => (Array.isArray(b) ? b.map(light) : Math.max(b > 2 ? 3 : b, Math.round(b * less))), half = (a, b) => (Array.isArray(a) ? a.map((v, i) => half(v, b[i])) : Math.round(a * 0.58 + b * 0.42)) /* nobody comes nearer than two metres */, few = (a, b) => (near ? half(a, b) : less < 1 ? light(b) : b);
  const at = [], normal = [], along = [], uv = [], look = [], hold = [], index = [], cloth = { at: [], normal: [], hue: [], kind: [], uv: [], hold: [], index: [] };
  const put = (p, n, t, w, l, h = 0) => { at.push(...p); normal.push(...n); along.push(...t); uv.push(...w); look.push(...l); hold.push(h); return at.length / 3 - 1; };

  /** A sheet of hair: `fn(u, v)` gives the way out of the head (`d`), how far it stands off (`t`), how dark, how thick it covers (`full`), its lock. */
  function sheet(fn, { us, vs, wraps, runs = 1.6, side = 1, bow = 1, closed = false }) {
    const m = flip(side), g = Array.from({ length: us + 1 }, (_, i) => Array.from({ length: vs + 1 }, (_, j) => { const u = (i / us) ** bow, v = j / vs, q = fn(u, v), s = q.p ?? outward(f, q.d), n = q.n ?? slope(f, s, 0.01); return { ...q, u, v, n, s, p: add(s, n, Math.max(0.003, q.t)) }; })), Q = (i, j) => (closed ? g[((i % us) + us) % us] : g[clamp(i, 0, us)])[clamp(j, 0, vs)].p, id = [];
    for (let i = 0; i <= us; i += 1) for (let j = 0; j <= vs; j += 1) { const q = g[i][j], a = sub(Q(i + 1, j), Q(i - 1, j)), b = sub(Q(i, j + 1), Q(i, j - 1)); let n = cross(b, a); n = len(...n) < 1e-9 ? q.n : unit(n); if (dot(n, q.n) < 0) n = n.map((v) => -v); n = unit(lerp3(n, q.n, 0.25)); id.push(put(m(q.p), m(n), m(len(...b) < 1e-9 ? [0, 0, 1] : unit(b)), [q.u * wraps * side + 0.13, q.v * runs], [clamp01(q.dark), clamp01(q.full), q.high ?? 0.5], q.hold ?? 0)); }
    for (let i = 0; i < us; i += 1) for (let j = 0; j < vs; j += 1) { const a = id[i * (vs + 1) + j], b = a + 1, c = a + vs + 1, d = c + 1; index.push(a, c, b, b, c, d); }
  }
  /** A flat round band along `line(k)`; `wide(k)`, `high(k)` its halves, `out(k, p)` what is up. */
  function band(line, { rows, cols, wide, high, out, holds = () => 0, round = true, wraps = 1.5, dark = () => 1, runs = 2, full = () => 1 }) {
    const id = []; for (let i = 0; i <= rows; i += 1) { const k = i / rows, p = line(k), t = unit(sub(line(Math.min(1, k + 0.02)), line(Math.max(0, k - 0.02)))), o = out(k, p), b = unit(cross(t, o)), n = unit(cross(b, t)), w = wide(k), h = high(k); for (let j = 0; j <= cols; j += 1) { const a = round ? (j / cols) * TAU : Math.PI * (1 - j / cols), x = Math.cos(a), y = Math.sin(a); id.push(put(add(add(p, b, x * w), n, y * h), unit(add(b.map((q) => q * x * h), n, y * w + 1e-6)), t, [(j / cols) * wraps + rows * 0.37 + p[0], k * runs], [dark(k, x, y), full(k), noise(rows * 1.3, p[0] * 9)], holds(k))); } }
    for (let i = 0; i < rows; i += 1) for (let j = 0; j < cols; j += 1) { const a = id[i * (cols + 1) + j], b = a + 1, c = a + cols + 1, d = c + 1; index.push(a, b, c, b, d, c); }
  }
  const locks = (many, own = 0) => (u, v) => { const q = u ** 0.86 * many + 0.55 * (noise(u * 5 + 3 + own, v * 2.2 + 7) - 0.5) + 0.22 * Math.sin(v * 3.1 + u * 9), i = Math.floor(q), k = q - i; return { ridge: 1 - Math.abs(2 * k - 1) ** 2.6, high: noise(i * 3.7 + 0.5 + own, 1.5) }; };
  /** Something worn: a net of its own with a colour and a finish (`kind`: rough, metal, knitted) at every corner. */
  const wear = (grid, colour, [rough, metal, knit], { closed = false, holds = 0, sides = 1 } = {}) => {
    const R = grid.length, C = grid[0].length, c = typeof colour === 'string' ? hex(colour) : colour, from = cloth.at.length / 3, G = (i, j) => grid[clamp(i, 0, R - 1)][closed ? ((j % (C - 1)) + C - 1) % (C - 1) : clamp(j, 0, C - 1)];
    grid.forEach((row, i) => row.forEach((p, j) => { let n = cross(sub(G(i, j + 1), G(i, j - 1)), sub(G(i + 1, j), G(i - 1, j))); n = len(...n) < 1e-10 ? [0, 0, 1] : unit(n); cloth.at.push(...p); cloth.normal.push(...n.map((v) => v * sides)); cloth.hue.push(...c); cloth.kind.push(rough, metal, knit); cloth.uv.push(j / (C - 1), i / (R - 1)); cloth.hold.push(typeof holds === 'function' ? holds(i / (R - 1), p) : holds); }));
    for (let i = 0; i < R - 1; i += 1) for (let j = 0; j < C - 1; j += 1) { const a = from + i * C + j, b = a + 1, d = a + C, e = d + 1; if (sides > 0) cloth.index.push(a, b, d, b, e, d); else cloth.index.push(a, d, b, b, d, e); }
  };
  const ball = (p, r, colour, finish, [a, b] = [6, 4], holds = 0, up = [0, 1, 0], tall = 1) => { const Y = unit(up), X = unit(cross(Math.abs(Y[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], Y)), Z = cross(X, Y); wear(Array.from({ length: b + 1 }, (_, i) => Array.from({ length: a + 1 }, (_, j) => { const h = Math.PI * (i / b), t = (j / a) * TAU, s = Math.sin(h) * r; return add(add(add(p, Y, Math.cos(h) * r * tall), X, Math.cos(t) * s), Z, -Math.sin(t) * s); })), colour, finish, { closed: true, holds }); };

  /* ---------------------------------------------------------------- the ways -- */
  const E1 = hairEdge(1) - 2.2;
  /** Parted in the middle and combed to one place behind (`G`, for the left half). */
  function parted(G, { thick = 1, locksOf = 8.5, ears = 1, nape = 231 } = {}) {
    const BROW = [[E1, 90], [66.4, 66], [72.5, 45], [83, 30], [98, 22], [110.5, 11], [115, -8], [119, -28]].map(([a, t], i) => polar(i ? a - LOWER(t / 90) : a, t)); BROW.push(G); const lock = locks(locksOf), FROM = form.FROM, UP = form.UP;
    const way = (u, v) => { const a = (mix(E1, nape, u) * Math.PI) / 180, from = unit(add(FROM.map((q) => q * Math.cos(a)), UP, Math.sin(a))), plain = slerp(from, G, v), first = slerp(BROW[0], G, v), b = unit(curve(BROW, v)); return unit(add(plain, sub(b, first), (1 - u) ** 2.4)); };
    const fn = (u, v) => { const l = lock(u, v), part = smooth(v / 0.13), side = smooth(u / 0.1), low = smooth((1 - u) / 0.07), end = ramp(0.86, 1, v); let t = 0.004 + thick * (0.022 + 0.05 * part + 0.03 * smooth((v - 0.1) / 0.5) * smooth((u - 0.05) / 0.5)) * mix(0.3, 1, side) * mix(0.35, 1, low) + (0.026 * l.ridge - 0.012 + 0.022 * (l.high - 0.5)) * part * side * low * (1 - 0.6 * end); t = mix(t, 0.075, end * 0.8); const dark = mix(0.42, 1, l.ridge ** 0.7) * mix(0.5, 1, smooth(v / 0.07)) * mix(1, 0.55, end); return { d: way(u, v), t, dark: mix(dark, 0.85, 1 - smooth(u / 0.05)), full: smooth(u / 0.03), high: l.high }; };
    for (const side of [1, -1]) {
      sheet(fn, { us: few(30, 12), vs: few(20, 9), wraps: 15, side, bow: 1.12 });
      // Before and over the ears: hair that grows at the temple and is combed back under the sheet.
      if (ears) sheet((r, k) => { const t = mix(66, -3, r), a0 = hairEdge(t / 90) - 1.5, a = mix(a0, mix(92, 119, r ** 0.8), k), T = mix(t, mix(50, 9, r), k) + 7 * Math.sin(Math.PI * k) * r, l = lock(0.1 + r * 0.42, 0.3 + k * 0.2); return { d: polar(a, T), t: 0.003 + 0.034 * smooth(k / 0.55) + 0.014 * (l.ridge - 0.5) * smooth(k / 0.4), dark: mix(0.5, 1, l.ridge ** 0.7) * mix(1, 0.6, k ** 3), full: Math.min(smooth(k / 0.3), smooth((1 - r) / 0.14) * 0.7 + 0.3), high: l.high }; }, { us: few(12, 6), vs: few(6, 3), wraps: 6, runs: 0.7, side });
      if (near) [[0.035, 0.05, 0.9, 0.05], [0.105, 0.03, 0.8, 0.058], [0.2, 0.07, 0.93, 0.06], [0.31, 0.04, 0.82, 0.06], [0.46, 0.06, 0.88, 0.06]].forEach(([u, a, b, w], q) => { const m = flip(side), line = (k) => { const v = mix(a, b, k), uu = u + 0.018 * Math.sin(k * 4 + q * 2), g = fn(uu, v), s = outward(f, g.d), n = slope(f, s); return m(add(s, n, Math.max(0.003, g.t) - 0.006 + 0.012 * Math.sin(Math.PI * k))); }; band(line, { rows: 14, cols: 3, round: false, wide: (k) => w * Math.sin(Math.PI * clamp01(k * 0.94 + 0.05)) ** 0.7, high: (k) => 0.018 * Math.sin(Math.PI * clamp01(k * 0.94 + 0.05)), out: (k, p) => slope(f, p), wraps: 1.4, runs: 1.5, dark: (k, x) => 1 - 0.22 * Math.abs(x) ** 3 }); });
    }
  }
  /** Combed back from the brow, the temples and the neck to one place `G`. */
  function back(G, { thick = 1 } = {}) {
    const lock = locks(9), turn = (u) => mix(90, -74, u), fn = (u, v) => { const t = turn(u), a = hairEdge(t / 90) - 2, from = polar(a, t), l = lock(u, v), root = smooth(v / 0.16), end = ramp(0.84, 1, v), top = 0.055 * Math.sin(Math.PI * clamp01(v * 0.9)) * ramp(0.55, 0.0, u); let q = 0.004 + thick * ((0.03 + 0.035 * smooth(v / 0.5) + top) * root + (0.024 * l.ridge - 0.012 + 0.02 * (l.high - 0.5)) * root * (1 - 0.5 * end)); q = mix(q, 0.06, end * 0.8); return { d: slerp(from, G, v), t: q, dark: mix(0.42, 1, l.ridge ** 0.7) * mix(0.62, 1, root) * mix(1, 0.6, end), full: 0.25 + 0.75 * smooth(v / 0.12), high: l.high }; };
    for (const side of [1, -1]) { sheet(fn, { us: few(30, 13), vs: few(16, 8), wraps: 16, side }); if (near) for (let q = 0; q < 6; q += 1) { const m = flip(side), u = 0.05 + q * 0.11, line = (k) => { const g = fn(u + 0.012 * Math.sin(k * 5 + q), mix(0.1, 0.9, k)), s = outward(f, g.d); return m(add(s, slope(f, s), Math.max(0.003, g.t) - 0.004 + 0.012 * Math.sin(Math.PI * k))); }; band(line, { rows: 12, cols: 3, round: false, wide: (k) => 0.05 * Math.sin(Math.PI * clamp01(k * 0.94 + 0.05)) ** 0.7, high: (k) => 0.018 * Math.sin(Math.PI * clamp01(k * 0.94 + 0.05)), out: (k, p) => slope(f, p), runs: 1.5, dark: (k, x) => 1 - 0.45 * Math.abs(x) ** 3 }); } }
  }
  /** Fallen from the crown `W` to all sides; over the brow it reaches `fringe` degrees beyond the hairline. */
  function fan(W, { thick, fringe = 0, many = 26, full = 1, over = 0, sides = 0 }) {
    const edgeAt = (T) => { const tt = T > 90 ? 180 - T : T; return { tt, a: hairEdge(clamp(tt / 90, -1, 1)) }; }, own = Array.from({ length: many }, (_, i) => 0.55 + 0.45 * noise(i * 7.3 + 0.5, P.seed + 0.5)), fn = (u, v) => {
      const T = 90 + 360 * u, TT = T > 270 ? T - 360 : T, { tt, a } = edgeAt(TT), q = u * many + 0.3 * Math.sin(v * 3 + u * 20), i = ((Math.floor(q) % many) + many) % many, k = q - Math.floor(q), ridge = 1 - Math.abs(2 * k - 1) ** 2.2, fore = ramp(18, 46, tt), side = ramp(30, 8, tt) * ramp(-22, -4, tt), reach = a - fore * fringe * own[i] * (0.52 + 0.48 * ridge) - sides * side * (0.4 + 0.6 * ridge) - over * 0.5 * (1 - fore);
      const to = polar(reach, TT), top = smooth(v / 0.2), end = ramp(0.62, 1, v), t = thick * (0.35 + 0.65 * top) * mix(1, 0.2, end) + thick * 0.42 * (ridge - 0.4) * top * (1 - 0.7 * end) + 0.012 * (own[i] - 0.75) * top; return { d: slerp(W, to, v), t: Math.max(0.006, t), dark: mix(0.45, 1, ridge ** 0.8) * mix(1, 0.85, end), full: full * mix(1, 0.35 + 0.65 * ridge, ramp(0.8, 1, v)) * mix(1, 0.35, ramp(0.93, 1, v)), high: own[i] };
    }; sheet(fn, { us: few(Math.min(78, many * 3), Math.min(30, Math.round(many * 1.15))), vs: few(12, 5), wraps: 26, runs: 1.1, closed: true }); return fn;
  }
  const bun = (G, r, tall, { off = 0.1, twist = 2.2 } = {}) => { const root = outward(f, G), n = G, mid = add(root, n, off + r * 0.42), Y = unit(sub([0, 1, 0], n.map((v) => v * n[1]))), X = unit(cross(Y, n)), lock = locks(7, 5); sheet((u, v) => { const h = Math.PI * mix(0.02, 0.86, v), t = u * TAU, sw = u * 7 + v * twist, k = sw - Math.floor(sw), ridge = 1 - Math.abs(2 * k - 1) ** 2.4, s = Math.sin(h), R = r * (0.93 + 0.1 * ridge), p = add(add(add(mid, X, Math.cos(t) * s * R * 1.08), Y, Math.sin(t) * s * R * tall), n, Math.cos(h) * R * 0.8); void lock; return { p, n: unit(sub(p, mid)), t: 0.003, dark: mix(0.4, 1, ridge ** 0.8) * mix(1, 0.6, ramp(0.7, 1, v)), full: 1, high: noise(Math.floor(sw) + 0.5, 3.5) }; }, { us: few(28, 12), vs: few(12, 6), wraps: 9, runs: 2, closed: true }); return { mid, X, Y, n, r }; };
  /** Three strands from `way(0)` to `way(1)`, with a tuft at the end. */
  function plait(way, size, { turns = 3.7, holds, out, side = 1 }) {
    const m = flip(side), C = (k) => curve(way, k * 0.86); for (let s = 0; s < 3; s += 1) { const ph = (s / 3) * TAU, one = (k) => { const c = C(k), t = unit(sub(C(Math.min(1, k + 0.01)), C(Math.max(0, k - 0.01)))), o = out(k), b = unit(cross(t, o)), n = unit(cross(b, t)), a = k * turns * TAU + ph, w = size(k); return m(add(add(c, b, 0.72 * w * Math.sin(a)), n, 0.42 * w * Math.sin(2 * a))); }; band(one, { rows: few(34, 15), cols: few(4, 3), wide: (k) => size(k) * 0.62, high: (k) => size(k) * 0.5, out: (k) => m(out(k)), holds, wraps: 2, runs: 9, dark: (k, x) => 1 - 0.5 * Math.abs(x) ** 2 }); }
    const end = C(1), down = unit(sub(C(1), C(0.97))); for (let s = 0; s < 3; s += 1) { const x = (s - 1) * 0.05; band((k) => m(add(add(end, down, k * 0.3), [x * (k + 0.2) * 1.5, 0, 0.02 * Math.sin(k * 3)])), { rows: few(5, 3), cols: few(5, 3), wide: (k) => 0.062 * Math.sin(Math.PI * clamp01(0.3 + 0.7 * k)) ** 0.8 + 0.001, high: (k) => 0.045 * Math.sin(Math.PI * clamp01(0.3 + 0.7 * k)) ** 0.8 + 0.001, out: () => m([0.3, 0, 1]), holds: () => 1, runs: 1, dark: (k) => mix(0.6, 1, k) }); } return { end, down };
  }
  /** A ribbon tied in a bow: a knot, two loops and two ends. */
  function ribbon(mid, face, colour, big = 1, holds = 1) {
    const X = unit(cross([0, 1, 0], face)), Y = unit(cross(face, X)), piece = (line, wide, rows) => wear(Array.from({ length: rows + 1 }, (_, i) => { const [x, y, z, tx, ty] = line(i / rows), l = len(tx, ty) || 1, w = wide(i / rows); return [-1, 0, 1].map((e) => { const q = [(x - (ty / l) * w * e) * big, (y + (tx / l) * w * e) * big, (z - 0.018 * Math.abs(e)) * big]; return add(add(add(mid, X, q[0]), Y, q[1]), face, q[2]); }); }), colour, [0.55, 0, 0], { holds });
    for (const w of [1, -1]) { piece((k) => { const a = k * TAU, r = 0.5 - 0.5 * Math.cos(a), x = w * 0.27 * r, y = 0.05 * r + 0.055 * Math.sin(a) * r ** 0.4; return [x, y, 0.012 + 0.075 * Math.sin(a) * r ** 0.5, w * 0.135 * Math.sin(a) + 1e-3 * w, 0.03]; }, (k) => 0.026 + 0.05 * (0.5 - 0.5 * Math.cos(k * TAU)) ** 0.8, few(14, 8)); piece((k) => [w * (0.02 + 0.12 * k), -0.03 - 0.27 * k + 0.02 * Math.sin(k * 5), 0.01 + 0.02 * Math.sin(k * 6 + w), w * 0.12, -0.27], (k) => 0.03 + 0.024 * k, few(5, 3)); }
    piece((k) => [0, mix(0.055, -0.06, k), 0.05 + 0.03 * Math.sin(Math.PI * k), 0, -1], () => 0.043, few(5, 3));
  }
  const earring = (colour, r, drop = 0.03) => { const E = P.ear; for (const side of [1, -1]) ball([side * (E.at[0] + 0.055 + 0.02), E.at[1] - E.tall * 0.9 - drop, E.at[2] + 0.005], r, colour, [0.28, 1, 0], few([8, 6], [5, 3])); };

  /* ------------------------------------------------------------ who wears what -- */
  const STYLE = {
    mithi() {
      // Parted in the middle; two bunches that stand off beside the head, tied with red ribbons; a few hairs at the brow.
      const G = unit([0.8, -0.02, -0.56]); parted(G, { thick: 0.98 }); for (const side of [1, -1]) { const m = flip(side), g = outward(f, G), root = add(g, slope(f, g), 0.045), many = few(8, 5); for (let q = 0; q < many; q += 1) { const a = (q / many) * TAU + 0.4, r = q % 2 ? 0.085 : 0.055, o = [Math.cos(a) * r, Math.sin(a) * r * 0.6, Math.sin(a) * r], way = [root, add([0.98, -0.02, -0.55], o, 0.9), add([1.13, -0.2, -0.46], o, 1.5), add([1.15, -0.46, -0.36], o, 1.5), add([1.08, -0.7, -0.27], o, 1.0), add([1.0, -0.88 - 0.05 * (q % 3), -0.2], o, 0.5)]; band((k) => m(curve(way, k)), { rows: few(16, 7), cols: few(6, 4), wide: (k) => 0.105 * Math.sin(Math.PI * clamp01(0.14 + 0.8 * k)) ** 0.7 + 0.002, high: (k) => 0.075 * Math.sin(Math.PI * clamp01(0.14 + 0.8 * k)) ** 0.7 + 0.002, out: () => m(unit(add([0.7, 0.1, 0.5], o, 5))), holds: (k) => 0.0 * k, wraps: 2, runs: 1.6, dark: (k, x) => mix(0.62, 1, smooth(k / 0.2)) * (1 - 0.35 * Math.abs(x) ** 3), full: (k) => mix(1, 0.55, ramp(0.82, 1, k)) }); }
        ribbon(m(add(root, [0.1, 0.05, 0.1])), unit([0.62 * side, 0.2, 0.76]), '#c9302a', 0.82, 0); }
      for (const [t, L] of near ? [[74, 0.2], [82, 0.15], [98, 0.17], [106, 0.22]] : []) { const tt = t > 90 ? 180 - t : t, a0 = hairEdge(tt / 90) + 4, s0 = t > 90 ? -1 : 1; band((k) => { const s = outward(f, polar(a0 - 60 * L * k, t - s0 * 16 * k * k)); return add(s, slope(f, s), 0.014 + 0.03 * Math.sin(Math.PI * clamp01(k * 0.9 + 0.1))); }, { rows: 7, cols: 2, round: false, wide: (k) => 0.02 * (1 - k) + 0.003, high: () => 0.006, out: (k, p) => slope(f, p), runs: 1, dark: () => 0.9 }); }
    },
    nani() {
      const G = unit([0.0, 0.06, -1.0]); parted(G, { thick: 0.86, nape: 226 }); bun(G, 0.3, 0.92, { off: 0.03 }); earring('#e3b341', 0.036, 0.008);
      ball([P.nose.wing[0] + P.nose.wing[3] * 0.72, P.nose.wing[1] + 0.012, P.nose.wing[2] + P.nose.wing[5] * 0.62], 0.014, '#f0c04a', [0.2, 1, 0], few([7, 5], [4, 3]));
    },
    dakiya() {
      // Short hair under a peaked cap: a dark band, a wide top, a shining peak, a brass badge.
      const W = unit([0, 0.8, -0.6]); fan(W, { thick: 0.03, many: 28, over: 1 });
      const AX = unit([0.0, 0.985, -0.17]), F = unit(sub([0, 0, 1], AX.map((v) => v * AX[2]))), cols = few(34, 18), C = add([0, 0, 0], AX, 0.62), ringOf = (h, rx, rz, z = 0, tilt = 0) => Array.from({ length: cols + 1 }, (_, j) => { const t = (j / cols) * TAU, x = Math.sin(t) * rx, q = Math.cos(t) * rz + z; return add(add(add(C, AX, h + tilt * Math.cos(t)), F, q), [1, 0, 0], x); }), S = P.skull, rx = S[3] + 0.075, rz = S[5] + 0.03, z0 = S[2] + 0.12;
      wear([ringOf(-0.12, rx, rz, z0), ringOf(-0.11, rx + 0.02, rz + 0.02, z0), ringOf(0.1, rx + 0.02, rz + 0.02, z0)], '#22304f', [0.7, 0, 0], { closed: true, sides: -1 });
      wear([ringOf(0.1, rx + 0.02, rz + 0.02, z0), ringOf(0.2, rx + 0.13, rz + 0.15, z0, 0.03), ringOf(0.29, rx + 0.2, rz + 0.22, z0, 0.06), ringOf(0.34, rx + 0.17, rz + 0.19, z0, 0.07), ringOf(0.37, rx * 0.6, rz * 0.6, z0, 0.04), ringOf(0.38, 0.02, 0.02, z0)], '#3f6796', [0.85, 0, 0], { closed: true, sides: -1 });
      const n = few(18, 10), peak = (r, d) => Array.from({ length: n + 1 }, (_, j) => { const t = mix(-1.08, 1.08, j / n), k = Math.cos(t * 1.38); return add(add(add(C, AX, -0.115 - 0.5 * r * Math.max(0, k) + d), F, Math.cos(t) * (rz + 0.02 + r * 0.9 * Math.max(0, k)) + z0), [1, 0, 0], Math.sin(t) * (rx + 0.02)); });
      wear([peak(0, 0.012), peak(0.2, 0.016), peak(0.4, 0.004), peak(0.4, -0.012), peak(0.2, -0.004), peak(0, -0.01)], '#0d0c0c', [0.22, 0, 0]);
      ball(add(add(C, AX, 0.02), F, rz + 0.035 + z0), 0.07, '#d9a53a', [0.3, 0.9, 0], few([10, 7], [6, 4]), 0, AX);
    },
  };
  STYLE[name]();

  /* ----------------------------------------------- a moustache, an old man's brows -- */
  let fur = null; if (name === 'dakiya') {
    const old = false, M0 = REST.mouth, tufts = [], my = MOUTH.y, noseLow = P.nose.ball[1] - P.nose.ball[4], gap = noseLow - my, n = few(old ? 20 : 17, 7), rnd = dice(5);
    for (const side of [1, -1]) for (let i = 0; i < n; i += 1) { const k = (i + 0.4 * rnd()) / n, row = i % 3, x0 = 0.008 + k * (M0.w * (old ? 0.98 : 0.9)), y0 = my + gap * mix(old ? 0.86 : 0.74, 0.42, k) - row * 0.02 - 0.02 * k, L = mix(0.13, old ? 0.2 : 0.15, k) * (0.85 + 0.3 * rnd()), down = mix(-1.25, old ? -0.62 : -0.35, k ** 0.7), curl = old ? 0.35 : 0.5; tufts.push({ of: 'lip', side, line: (q) => [x0 + L * q * Math.cos(down + curl * q), y0 + L * q * Math.sin(down + curl * q)], lift: (old ? 0.052 : 0.036) * (1 - 0.3 * k) + 0.008 * row, wide: old ? 0.034 : 0.029, tone: rnd() }); }
    if (old) for (const side of [1, -1]) for (let i = 0; i < few(13, 6); i += 1) { const k = (i + 0.5 * rnd()) / few(13, 6), b = brow(k), rise = mix(1.1, 0.1, ramp(0, 0.4, k)) - 0.4 * k, L = 0.105 * (0.8 + 0.4 * rnd()); tufts.push({ of: 'brow', side, line: (q) => [b.x + L * q * Math.cos(rise - 0.4 * q), b.y - 0.01 + (i % 2) * 0.014 + L * q * Math.sin(rise - 0.4 * q)], lift: 0.03, wide: 0.024, tone: rnd() }); }
    const rows = few(5, 3), cols = few(3, 2), F = { at: [], normal: [], along: [], uv: [], look: [], index: [], targets: [] };
    const state = (S) => { const g = form.lidded(S), P3 = [], N3 = [], A3 = []; for (const t of tufts) { const line = (q) => { let [x, y] = t.line(q); if (t.of === 'lip') { const s = clamp01(x / M0.w), w = S.mouth.w / M0.w, x1 = x * mix(1, w, 0.85), a = lip(Math.min(0.999, s), true, S.mouth).border - lip(Math.min(0.999, s), true, REST.mouth).border; x = x1; y += a * mix(1, 0.75, ramp(0, 0.2, y - my)); } else { const m = moved([x, y, 0.7], S); x += m[0]; y += m[1]; } const z = front(g, x, y), p = [x, y, z], nn = slope(g, p, 0.012); return { p: add(p, nn, t.lift * Math.sin(Math.PI * clamp01(0.12 + 0.72 * q)) ** 0.7), n: nn }; };
        for (let i = 0; i <= rows; i += 1) { const q = i / rows, c = line(q), a = line(Math.min(1, q + 0.06)).p, b = line(Math.max(0, q - 0.06)).p, d = unit(sub(a, b)), side = unit(cross(d, c.n)), w = t.wide * Math.sin(Math.PI * clamp01(0.22 + 0.76 * q)) ** 0.7; for (let j = 0; j <= cols; j += 1) { const h = Math.PI * (1 - j / cols), x = Math.cos(h), y = Math.sin(h), p = add(add(c.p, side, x * w), c.n, y * w * 0.5); P3.push([p[0] * t.side, p[1], p[2]]); const nn = unit(add(side.map((v) => v * x * 0.7), c.n, y + 0.3)); N3.push([nn[0] * t.side, nn[1], nn[2]]); A3.push([d[0] * t.side, d[1], d[2]]); } } } return { P3, N3, A3 }; };
    const rest = state(REST); F.at = rest.P3; F.normal = rest.N3; F.along = rest.A3; tufts.forEach((t, q) => { const from = q * (rows + 1) * (cols + 1); for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1) { F.uv.push([(j / cols) * 0.9 + t.tone * 7, (i / rows) * 0.9]); F.look.push([mix(0.6, 1, i / rows) * mix(0.75, 1, Math.sin(Math.PI * (j / cols))), 1 - 0.45 * ramp(0.6, 1, i / rows), t.tone]); } for (let i = 0; i < rows; i += 1) for (let j = 0; j < cols; j += 1) { const a = from + i * (cols + 1) + j, b = a + 1, c = a + cols + 1, d = c + 1; F.index.push(a, b, c, b, d, c); } });
    F.state = state; F.rest = rest; fur = F;
  }

  /* every triangle looks the way its corners' normals look */
  const right = (A, N, I) => { for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], g = (k, l) => [l[k * 3], l[k * 3 + 1], l[k * 3 + 2]], q = cross(sub(g(b, A), g(a, A)), sub(g(c, A), g(a, A))), n = add(add(g(a, N), g(b, N)), g(c, N)); if (dot(q, n) < 0) { I[i + 1] = c; I[i + 2] = b; } } }; right(at, normal, index); right(cloth.at, cloth.normal, cloth.index); if (fur) right(fur.at.flat(), fur.normal.flat(), fur.index);
  return { at, normal, along, uv, look, hold, index, cloth, fur };
}
