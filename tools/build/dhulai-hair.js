/**
 * The hair of the eight of "Sort by colour", worked out from numbers, with what is worn on a head: ribbons, jasmine, a knitted cap, ear rings. Used by dhulai-make.js.
 *
 * Hair is laid in sheets that follow the way it is combed (across it `u`, along it `v`), with locks in them, and single locks on top; plaits are three
 * strands each. `hold` says how far a place goes with what the hair hangs on (1) and not with the head (0). A moustache and an old man's brows are tufts
 * that move with the face (`fur`: the same parts of a face as in dhulai-heads.js). Each head has it twice or three times: `near`, `far`, and `less` for those farthest off.
 */
import { TAU, add, clamp, clamp01, cross, dice, dot, front, len, lerp3, mix, noise, outward, ramp, slope, smooth, sub, unit } from './dhulai-form.js';

const slerp = (a, b, k) => { const w = Math.acos(clamp(dot(a, b), -1, 1)), s = Math.sin(w); return s < 1e-5 ? a : unit(add(a.map((v) => (v * Math.sin((1 - k) * w)) / s), b, Math.sin(k * w) / s)); };
const curve = (P, k) => { const n = P.length - 1, x = clamp01(k) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i, p = (j) => P[clamp(j, 0, n)], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2); return b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)); };
const hex = (h) => { const n = Number.parseInt(h.slice(1), 16), l = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return [l(n >> 16), l((n >> 8) & 255), l(n & 255)]; };
const flip = (side) => (p) => [p[0] * side, p[1], p[2]];

export function hairNet(name, form, near, less = 1) {
  const { P, solid, hairEdge, LOWER, polar, lip, moved, brow, REST, MOUTH } = form, f = solid(), random = dice(31 + (P.seed ?? 0)), light = (b) => (Array.isArray(b) ? b.map(light) : Math.max(b > 2 ? 3 : b, Math.round(b * less))), few = (a, b) => (near ? a : less < 1 ? light(b) : b);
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
  function parted(G, { thick = 1, locksOf = 8.5, ears = 1, nape = 231, line = 0.5, wide = 0.07, deep = 0.42 } = {}) {
    const BROW = [[E1, 90], [66.4, 66], [72.5, 45], [83, 30], [98, 22], [110.5, 11], [115, -8], [119, -28]].map(([a, t], i) => polar(i ? a - LOWER(t / 90) : a, t)); BROW.push(G); const lock = locks(locksOf), FROM = form.FROM, UP = form.UP;
    const way = (u, v) => { const a = (mix(E1, nape, u) * Math.PI) / 180, from = unit(add(FROM.map((q) => q * Math.cos(a)), UP, Math.sin(a))), plain = slerp(from, G, v), first = slerp(BROW[0], G, v), b = unit(curve(BROW, v)); return unit(add(plain, sub(b, first), (1 - u) ** 2.4)); };
    const fn = (u, v) => { const l = lock(u, v), part = smooth(v / 0.13), side = smooth(u / 0.1), low = smooth((1 - u) / 0.07), end = ramp(0.86, 1, v); let t = 0.004 + thick * (0.022 + 0.05 * part + 0.03 * smooth((v - 0.1) / 0.5) * smooth((u - 0.05) / 0.5)) * mix(0.3, 1, side) * mix(0.35, 1, low) + (0.026 * l.ridge - 0.012 + 0.022 * (l.high - 0.5)) * part * side * low * (1 - 0.6 * end); t = mix(t, 0.075, end * 0.8); const dark = mix(deep, 1, l.ridge ** 0.7) * mix(line, 1, smooth(v / wide)) * mix(1, 0.55, end); return { d: way(u, v), t, dark: mix(dark, 0.85, 1 - smooth(u / 0.05)), full: smooth(u / 0.03), high: l.high }; };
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
    gudiya() {
      const G = unit([0.57, -0.5, -0.68]); parted(G); for (const side of [1, -1]) { const g = outward(f, G), root = add(g, slope(f, g), 0.03), t = plait([root, [0.72, -0.86, -0.5], [0.77, -1.06, -0.22], [0.69, -1.25, 0.1], [0.59, -1.55, 0.3], [0.53, -1.86, 0.37]], (k) => mix(0.118, 0.082, k) * mix(0.8, 1, smooth(k / 0.08)), { side, holds: (k) => smooth((k - 0.05) / 0.42), out: (k) => unit(add([0.55, 0, 0.55], [0, 0.55, 0.2], Math.sin(Math.PI * clamp01(k * 1.3)))) }); ribbon(flip(side)(add(t.end, [0.01, 0.0, 0.075])), unit([0.35 * side, 0.12, 1]), '#f0b03a'); }
    },
    rani() {
      // Combed back under a teal band; a soft fringe before it; one long thick plait that comes over her shoulder.
      const G = unit([0, -0.16, -0.98]); back(G, { thick: 1.1 }); const lock = locks(13, 4), across = (t) => { const tt = t > 90 ? 180 - t : t; return hairEdge(tt / 90); };
      const fn = (u, v) => { const T = mix(150, 27, u), sweep = T + 13 * v * v * (T > 118 ? 0.3 : 1), l = lock(u, v * 0.5), a = mix(across(T) + 31, across(clamp(sweep, 3, 177)) - (17 - 9 * ramp(40, 78, Math.abs(T - 90)) + 3 * (l.high - 0.5)), v), side = smooth(u / 0.06) * smooth((1 - u) / 0.06), q = 0.012 + (0.05 + 0.07 * Math.sin(Math.PI * clamp01(0.18 + 0.62 * v))) * mix(0.35, 1, side) * mix(1, 0.3, ramp(0.7, 1, v)) + 0.03 * (l.ridge - 0.45) * side; return { d: polar(a, sweep), t: Math.max(0.008, q), dark: mix(0.5, 1, l.ridge ** 0.7), full: mix(1, 0.4 + 0.6 * l.ridge, ramp(0.72, 1, v)) * mix(1, 0.4, ramp(0.92, 1, v)), high: l.high }; };
      sheet(fn, { us: few(40, 15), vs: few(11, 5), wraps: 17, runs: 0.9 });
      const n = few(28, 14); /* its two edges go down into the hair: it sits */ wear([-1.12, -1, 0, 1, 1.12].map((w) => Array.from({ length: n + 1 }, (_, j) => { const T = mix(-14, 194, j / n), tt = T > 90 ? 180 - T : T, d = polar(across(clamp(T, 0, 180)) + mix(9, 32, ramp(-14, 70, tt)) + w * 5.2, T), s = outward(f, d); return add(s, slope(f, s, 0.02), (Math.abs(w) > 1 ? 0.03 : 0.138 * mix(0.55, 1, ramp(-10, 30, tt)) + 0.014 * (1 - w * w))); })), '#0f6f74', [0.55, 0, 0]);
      const r = outward(f, G), root = add(r, G, 0.05), t = plait([root, [0.3, -0.3, -1.12], [0.68, -0.6, -0.9], [0.88, -0.98, -0.36], [0.83, -1.3, 0.12], [0.7, -1.68, 0.36], [0.62, -2.05, 0.4]], (k) => mix(0.15, 0.1, k) * mix(0.75, 1, smooth(k / 0.08)), { turns: 4.2, holds: (k) => smooth((k - 0.05) / 0.4), out: (k) => unit([0.55 * (1 - 0.4 * k), 0.25 * (1 - k), mix(-0.6, 0.9, smooth(k * 1.6))]) }); ribbon(add(t.end, [0.01, 0, 0.085]), unit([0.2, 0.12, 1]), '#0f6f74', 0.95); earring('#e0b64a', 0.024, 0.0);
    },
    mother() {
      const G = unit([0.0, -0.24, -0.97]); parted(G, { thick: 1.05, nape: 238 }); const b = bun(G, 0.36, 0.95, { off: 0.04 }); if (near) for (const [t, s] of [[0.25, 1], [0.25, -1]]) void t, void s;
      // A string of jasmine buds round the bun, open below.
      const n = few(30, 14); for (let i = 0; i < n; i += 1) for (const row of near ? [0, 1] : [0]) { const a = mix(-0.85, Math.PI + 0.85, i / (n - 1)) + row * 0.05, R = b.r * (1.06 + 0.02 * row), p = add(add(add(b.mid, b.X, Math.cos(a) * R * 1.05), b.Y, Math.sin(a) * R * 0.98), b.n, -0.1 + 0.085 * row + 0.02 * noise(i, row)); ball(p, 0.036, i % 7 === 3 ? '#f2c9b4' : '#fbf6e6', [0.7, 0, 0], few([5, 3], [4, 2]), 0, unit(add(unit(sub(p, b.mid)), b.n, 0.7 * (noise(i * 2.1, row) - 0.3))), 1.5); }
      earring('#e3b341', 0.034, 0.01); if (near) for (const side of [1, -1]) ball([side * (P.ear.at[0] + 0.075), P.ear.at[1] - P.ear.tall * 0.9 - 0.075, P.ear.at[2] + 0.005], 0.026, '#c2283a', [0.25, 0.2, 0], [7, 5]);
    },
    nani() {
      const G = unit([0.0, 0.22, -0.98]); parted(G, { thick: 1.9, locksOf: 11, nape: 226, line: 0.0, wide: 0.17, deep: 0.0 }); bun(G, 0.40, 0.86, { off: 0.05 }); earring('#e3b341', 0.036, 0.008);
      ball([P.nose.wing[0] + P.nose.wing[3] * 0.72, P.nose.wing[1] + 0.012, P.nose.wing[2] + P.nose.wing[5] * 0.62], 0.014, '#f0c04a', [0.2, 1, 0], few([7, 5], [4, 3]));
    },
    mistri() {
      const W = unit([0.12, 0.72, -0.68]); fan(W, { thick: 0.042, many: 30, over: 1 }); const lock = locks(7, 9), backline = (v) => slerp(W, unit([-0.8, 0.3, -0.5]), v), foreline = (v) => { const t = mix(56, 137, v), tt = t > 90 ? 180 - t : t; return polar(hairEdge(tt / 90) - 1.6 + 2.5 * ramp(0.75, 1, v), t); };
      const fn = (u, v) => { const l = lock(1 - v * 0.35 + u, v * 0.4), root = smooth(v / 0.12), end = ramp(0.72, 1, v), side = smooth(u / 0.16), crest = Math.sin(Math.PI * clamp01(v * 0.86 + 0.06)) ** 0.8 * mix(1, 0.4, smooth((u - 0.25) / 0.75)), q = 0.012 + (0.028 + 0.092 * crest) * mix(0.42, 1, side) * mix(0.45, 1, root) * (1 - 0.75 * end) + 0.026 * (l.ridge - 0.45) * root * side * (1 - 0.7 * end); return { d: unit(lerp3(foreline(v), backline(v), smooth(u) * 0.35 + u * 0.65)), t: Math.max(0.006, q), dark: mix(0.45, 1, l.ridge ** 0.7) * mix(0.55, 1, root), full: Math.min(mix(0.5, 1, smooth(u / 0.08)), mix(1, 0.3, ramp(0.88, 1, v))) * mix(0.6, 1, smooth((1 - u) / 0.1)), high: l.high }; };
      sheet(fn, { us: few(18, 8), vs: few(18, 8), wraps: 8, runs: 1.3 });
      for (let q = 0; q < few(9, 4); q += 1) { const u = 0.03 + q * few(0.075, 0.17), line = (k) => { const g = fn(clamp01(u + 0.02 * Math.sin(k * 4 + q)), mix(0.03, 0.93, k)), s = outward(f, g.d); return add(s, slope(f, s), g.t - 0.002 + 0.02 * Math.sin(Math.PI * k)); }; band(line, { rows: few(12, 6), cols: 3, round: false, wide: (k) => 0.062 * Math.sin(Math.PI * clamp01(k * 0.9 + 0.07)) ** 0.7, high: (k) => 0.024 * Math.sin(Math.PI * clamp01(k * 0.9 + 0.07)), out: (k, p) => slope(f, p), runs: 1.4, dark: (k, x) => 1 - 0.4 * Math.abs(x) ** 3 }); }
    },
    chhotu() {
      const W = unit([0.14, 0.84, -0.46]), fn = fan(W, { thick: 0.105, fringe: 15, many: 24, over: 5, sides: 5 }); void fn;
      for (let i = 0; i < few(22, 9); i += 1) { const u = (i + 0.5 * random()) / few(22, 9), T = 90 + 360 * u, TT = T > 270 ? T - 360 : T, tt = TT > 90 ? 180 - TT : TT, fore = ramp(18, 46, tt), a = hairEdge(clamp(tt / 90, -1, 1)) - fore * (10 + 7 * random()) + 3, to = polar(a, TT), lift = 0.075 + 0.05 * random(), from = 0.12 + 0.2 * random(), line = (k) => { const s = outward(f, slerp(W, to, mix(from, 1, k))); return add(s, slope(f, s), 0.05 + lift * Math.sin(Math.PI * clamp01(0.15 + 0.62 * k)) * (1 - 0.55 * k)); }; band(line, { rows: few(8, 4), cols: 3, round: false, wide: (k) => 0.075 * Math.sin(Math.PI * clamp01(0.2 + k * 0.78)) ** 0.8, high: (k) => 0.03 * Math.sin(Math.PI * clamp01(0.2 + k * 0.78)), out: (k, p) => slope(f, p), runs: 1.2, dark: (k, x) => 1 - 0.45 * Math.abs(x) ** 3 }); }
      // The tuft that never lies down.
      for (let i = 0; i < few(4, 2); i += 1) { const w = outward(f, W), n = slope(f, w), a = i * 1.7, o = unit(add([Math.cos(a) * 0.5, 0.2, Math.sin(a) * 0.4], n, 0.8)); band((k) => add(add(w, n, 0.05 + 0.02 * k), o, 0.24 * k * (1 - 0.25 * k)), { rows: few(5, 3), cols: 3, round: false, wide: (k) => 0.045 * (1 - k ** 1.5) + 0.002, high: (k) => 0.02 * (1 - k ** 2) + 0.001, out: () => [Math.cos(a + 1.5), 0.6, Math.sin(a + 1.5)], runs: 1 }); }
    },
    baby() {
      const W = unit([0.08, 0.86, -0.42]); fan(W, { thick: 0.028, fringe: 2, many: 20, full: 0.72 });
      for (let i = 0; i < few(9, 5); i += 1) { const T = mix(48, 132, i / few(8, 4)), to = polar(52 + 8 * random(), T), line = (k) => { const s = outward(f, slerp(W, to, mix(0.25, 1, k))); return add(s, slope(f, s), 0.03 + 0.035 * Math.sin(Math.PI * clamp01(k * 0.8 + 0.1))); }; band(line, { rows: few(7, 4), cols: 3, round: false, wide: (k) => 0.042 * Math.sin(Math.PI * clamp01(0.2 + k * 0.78)) ** 0.8, high: () => 0.012, out: (k, p) => slope(f, p), runs: 1.2, full: (k) => mix(0.85, 0.35, k) }); }
      // One curl on top.
      const w = outward(f, unit([0.02, 0.93, 0.24])), n = slope(f, w); band((k) => { const a = k * 5.2, r = 0.115 * (1 - 0.55 * k); return add(add(w, n, 0.02 + r * Math.sin(a) + 0.1 * Math.min(1, k * 2)), [0.05 * k, 0, r * (1 - Math.cos(a)) - 0.03], 1); }, { rows: few(18, 9), cols: few(4, 3), round: false, wide: (k) => 0.05 * (1 - 0.7 * k), high: (k) => 0.018 * (1 - 0.6 * k), out: (k) => { const a = k * 5.2; return unit([0.2, Math.sin(a), 1 - Math.cos(a) + 0.2]); }, runs: 1.5 });
    },
    dada() {
      const W = unit([0.0, 0.8, -0.6]); fan(W, { thick: 0.06, many: 28, over: 2, sides: 1 });
      // A knitted cap: ribs, a rolled brim; it sits a little back on his head.
      const AX = unit([0.0, 0.9, -0.36]), F = unit(sub([0, 0, 1], AX.map((v) => v * AX[2]))), R = [1, 0, 0], RIM = 66, dir = (a, t) => { const A = (a * Math.PI) / 180; return unit(add(add(AX.map((v) => v * Math.cos(A)), F, Math.sin(A) * Math.cos(t)), R, Math.sin(A) * Math.sin(t))); }, cols = few(36, 18), rows = few(11, 6);
      const lay = (a, t, h) => { const s = outward(f, dir(a, t)), n = slope(f, s, 0.03); return add(s, n, h); };
      wear(Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: cols + 1 }, (_, j) => { const k = i / rows, t = (j / cols) * TAU; return lay(mix(1, RIM, k), t, 0.1 + 0.05 * Math.sin(Math.PI * k) + 0.012 * Math.sin(t * 3 + 1) * k); })), '#5e2119', [0.95, 0, 1], { closed: true, sides: -1 });
      wear(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * TAU; return Array.from({ length: cols + 1 }, (_, j) => { const t = (j / cols) * TAU; return lay(RIM - 3 + 7.5 * Math.cos(a), t, 0.105 + 0.045 * Math.sin(a) + 0.006 * Math.sin(t * 5)); }); }), '#6d2a1e', [0.95, 0, 2], { closed: true, sides: 1 });
      ball(lay(0, 0, 0.17), 0.085, '#d9b98c', [1, 0, 1], few([10, 7], [6, 4]));
    },
  };
  STYLE[name]();

  /* ----------------------------------------------- a moustache, an old man's brows -- */
  let fur = null; if (name === 'mistri' || name === 'dada') {
    const old = name === 'dada', M0 = REST.mouth, tufts = [], my = MOUTH.y, noseLow = P.nose.ball[1] - P.nose.ball[4], gap = noseLow - my, n = few(old ? 20 : 17, 7), rnd = dice(5);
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
