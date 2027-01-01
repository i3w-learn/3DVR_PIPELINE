/**
 * What is printed, woven and drawn on the people of the magic words lesson:
 * the little flowers of a frock, checks and stripes, the gold border of a
 * saree, the coloured ring of an eye, and the soft shades of a face.
 *
 * Every one is worked out as numbers (see `prints` in finish-kit.js), so no
 * browser can put specks in it. u and v go from 0 to 1.
 */

import { prints } from './finish-kit.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const ease = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
const blend = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
/** The nearest way from b to a on a tile that repeats. */
const near = (a, b) => { const d = a - b; return d - Math.round(d); };
const bell = (x, y, w, h = w) => Math.exp(-((x / w) ** 2 + (y / h) ** 2));

/** Little flowers with five petals and a leaf or two, strewn on the cloth. */
function flowers(list, petal, heart, leaf) {
  const P = hex(petal), H = hex(heart), L = hex(leaf);
  return (u, v) => {
    let a = 0, c = P;
    for (const [x, y, size, turn] of list) {
      const dx = near(u, x), dy = near(v, y), r = Math.hypot(dx, dy) / size, t = Math.atan2(dy, dx) + turn;
      for (const side of [0.9, 3.6]) {
        const lx = Math.cos(t - side) * r - 1.25, ly = Math.sin(t - side) * r, k = 1 - ease(0.8, 1, Math.hypot(lx / 0.42, ly / 0.2));
        if (k > a) { a = k; c = L; }
      }
      const edge = 0.72 + 0.28 * Math.abs(Math.cos(t * 2.5)), k = 1 - ease(edge - 0.1, edge + 0.06, r);
      if (k > 0.02) { a = Math.max(a, k); c = blend(P, H, 1 - ease(0.24, 0.32, r)); }
    }
    return [...c, a];
  };
}
/** Threads of other colours, across and along: [where, how wide, colour, how strong]. */
function checks(down, across) {
  const lines = (list) => list.map(([at, wide, color, strong]) => [at, wide, hex(color), strong]);
  const D = lines(down), A = lines(across);
  return (u, v) => {
    let c = D[0]?.[2] ?? A[0][2], a = 0;
    for (const [list, x] of [[D, u], [A, v]]) for (const [at, wide, color, strong] of list) {
      const k = strong * (1 - ease(wide / 2 - 0.008, wide / 2 + 0.008, Math.abs(near(x, at))));
      if (k > 0) { const all = a + k * (1 - a); c = blend(c, color, k / all); a = all; }
    }
    return [...c, a];
  };
}
const dots = (color, list, size) => { const C = hex(color); return (u, v) => [...C, 1 - ease(size - 0.012, size + 0.012, Math.min(...list.map(([x, y]) => Math.hypot(near(u, x), near(v, y)))))]; };

/** An eye from the front: the white, a little rosy at its edge, the ring of the iris with its fine rays and dark rim, the pupil. */
function iris(outer, inner) {
  const O = hex(outer), I = hex(inner), dark = blend(O, [0, 0, 0], 0.72), white = hex('#fbf8f3'), rosy = hex('#e6c3b4'), lid = hex('#a98f86');
  return (u, v) => {
    const x = u * 2 - 1, y = v * 2 - 1, r = Math.hypot(x, y), t = Math.atan2(y, x), ring = 0.6;
    let c = blend(white, rosy, 0.75 * ease(0.72, 1.0, r));
    // The lid's own soft shade on the top of the ball.
    c = blend(c, lid, 0.42 * ease(0.2, 0.72, y));
    if (r < ring + 0.05) {
      const k = r / ring, ray = 0.5 + 0.5 * Math.sin(t * 34 + 3 * Math.sin(t * 9)) * Math.sin(t * 13 + 1.3);
      let e = blend(I, O, ease(0.45, 0.95, k));
      e = blend(e, I, 0.4 * ray * (1 - ease(0.7, 1, k)));
      // Light that comes in at the top shines out again at the bottom.
      e = blend(e, blend(I, [1, 0.8, 0.52], 0.3), 0.5 * ease(0.1, 0.8, -y / ring) * (1 - ease(0.75, 0.98, k)));
      e = blend(e, dark, 0.92 * ease(0.8, 0.97, k));
      e = blend(e, dark, 0.45 * ease(0.1, 0.9, y / ring));
      e = blend(e, [0.035, 0.022, 0.02], 1 - ease(0.44, 0.51, k));
      c = blend(c, e, 1 - ease(ring - 0.03, ring + 0.035, r));
    }
    return [...c, 1];
  };
}

/**
 * The soft shades of a face, laid over the skin: u and v are the face from
 * the front, -0.92 to 0.92 of the head's half-width. `old` adds the lines that years
 * of smiling leave; `rosy` is how pink the cheeks are.
 */
function shades({ rosy = 0.36, old = 0, stubble = 0 }) {
  const pink = hex('#ea6a55'), deep = hex('#8a4526'), grey = hex('#5e4438');
  /**
   * A soft line through three places. Its ten pieces are worked out once for the whole face. A dot further from
   * the line's own box than three times its width gets less than `lay` below takes notice of, so it is not asked.
   */
  const line = (a, b, c, wide) => {
    const far = 3 * wide, xs = [a[0], b[0], c[0]], ys = [a[1], b[1], c[1]], x0 = Math.min(...xs) - far, x1 = Math.max(...xs) + far, y0 = Math.min(...ys) - far, y1 = Math.max(...ys) + far, parts = [];
    let lx = a[0], ly = a[1];
    for (let i = 1; i <= 10; i += 1) { const t = i / 10, px = (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0], py = (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1]; parts.push([lx, ly, px - lx, py - ly, t]); lx = px; ly = py; }
    return (x, y) => {
      if (x < x0 || x > x1 || y < y0 || y > y1) return 0;
      let best = 9;
      for (const [fx, fy, ex, ey, t] of parts) { const k = clamp01(((x - fx) * ex + (y - fy) * ey) / (ex * ex + ey * ey)); best = Math.min(best, Math.hypot(x - fx - ex * k, y - fy - ey * k) / (wide * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(0.96, Math.max(0.04, t - 0.1 + 0.1 * k)))))); }
      return Math.exp(-best * best);
    };
  };
  const over = line([0.17, 0.1], [0.36, 0.27], [0.56, 0.1], 0.03), under = line([0.2, -0.15], [0.36, -0.25], [0.55, -0.13], 0.06);
  const smile = line([0.15, -0.23], [0.3, -0.34], [0.335, -0.55], 0.018), brows = [[0.44, 0.34], [0.53, 0.28]].map(([h, w]) => line([-w, h - 0.02], [0, h + 0.03], [w, h - 0.02], 0.013)), feet = [[0.03, 0.06], [-0.01, 0], [-0.05, -0.06]].map(([dy, up]) => line([0.6, dy], [0.66, dy + up * 0.4], [0.73, dy + up], 0.011)), bag = line([0.24, -0.2], [0.38, -0.29], [0.5, -0.2], 0.014);
  return (u, v) => {
    const x = (u * 2 - 1) * 0.92, y = (v * 2 - 1) * 0.92, X = Math.abs(x);
    let c = pink, a = 0;
    const lay = (color, k) => { if (k <= 0.002) return; const all = a + k * (1 - a); c = blend(c, color, k / all); a = all; };
    lay(pink, 0.7 * rosy * bell(X - 0.52, y + 0.25, 0.27, 0.19));
    // Form: under the brow, beside the nose, below the cheek, and round under the chin.
    lay(deep, 0.16 * bell(X - 0.34, y - 0.13, 0.2, 0.06));
    lay(deep, 0.13 * bell(X - 0.16, y + 0.06, 0.05, 0.14));
    lay(deep, 0.3 * ease(-0.62, -0.98, y - 0.12 * X * X));
    lay(deep, 0.16 * ease(0.62, 0.92, X));
    lay(pink, 0.3 * rosy * bell(x, y + 0.2, 0.09, 0.07));
    // The nose: a soft shade under it, two nostrils, the crease of its wings.
    lay(deep, 0.34 * bell(x, y + 0.295, 0.12, 0.03));
    lay(deep, 0.62 * bell(X - 0.043, y + 0.272, 0.022, 0.013));
    lay(deep, 0.22 * bell(X - 0.115, y + 0.22, 0.016, 0.04));
    // The little valley under the nose, and the shade under the lower lip.
    lay(deep, 0.1 * bell(x, y + 0.35, 0.022, 0.04));
    lay(deep, 0.24 * bell(x, y + 0.655, 0.1, 0.026));
    // Over and under the eyes, where the skin goes in.
    lay(deep, 0.12 * over(X, y));
    lay(deep, 0.035 * under(X, y));
    if (stubble) lay(grey, stubble * ease(-0.36, -0.52, y) * (1 - ease(0.5, 0.75, X)) * (1 - bell(x, y + 0.5, 0.2, 0.09)));
    if (old) {
      lay(deep, 0.5 * old * smile(X, y));
      for (const brow of brows) lay(deep, 0.3 * old * brow(x, y));
      for (const foot of feet) lay(deep, 0.42 * old * foot(X, y));
      lay(deep, 0.12 * old * bag(X, y));
    }
    return [...c, a];
  };
}

prints({
  flowers: flowers([[0.2, 0.24, 0.115, 0.3], [0.7, 0.42, 0.095, 1.2], [0.36, 0.76, 0.1, 2.1], [0.86, 0.9, 0.085, 0.8]], '#fffaf0', '#e4483a', '#4f9a4a'),
  stripes: checks([], [[0.25, 0.3, '#f6f1e4', 1], [0.75, 0.07, '#f6f1e4', 1]]),
  pins: checks([[0.25, 0.1, '#f4f7ff', 0.85], [0.75, 0.04, '#27457f', 0.6]], []),
  checks: checks([[0.2, 0.18, '#1d4d92', 0.55], [0.62, 0.05, '#f7fbff', 0.9], [0.78, 0.05, '#f7fbff', 0.9]], [[0.2, 0.18, '#1d4d92', 0.55], [0.62, 0.05, '#f7fbff', 0.9], [0.78, 0.05, '#f7fbff', 0.9]]),
  madras: checks([[0.2, 0.26, '#a3271f', 0.5], [0.6, 0.06, '#ffe3a1', 0.95], [0.8, 0.1, '#2f4e86', 0.5]], [[0.2, 0.26, '#a3271f', 0.5], [0.6, 0.06, '#ffe3a1', 0.95], [0.8, 0.1, '#2f4e86', 0.5]]),
  dots: dots('#fffdf2', [[0.25, 0.25], [0.75, 0.75]], 0.1),
  // Gold drops strewn on silk.
  drops: (u, v) => {
    const G = hex('#ffd873');
    let a = 0;
    for (const [x, y] of [[0.25, 0.3], [0.75, 0.8]]) {
      const dx = near(u, x), dy = near(v, y), w = 0.085 * Math.sqrt(clamp01((0.13 - dy) / 0.2)) * (dy > -0.1 ? 1 : 0);
      if (dy < 0.14 && dy > -0.1) a = Math.max(a, 1 - ease(w - 0.02, w + 0.006, Math.abs(dx)));
      a = Math.max(a, 1 - ease(0.016, 0.028, Math.hypot(dx, dy + 0.15)));
    }
    return [...G, a];
  },
  // A woven gold border: two fine lines, and diamonds between them.
  border: (u, v) => {
    const G = hex('#ffd25a'), dark = hex('#a8341f'), x = Math.abs(near(u * 2, 0.5)) * 2, y = Math.abs(v - 0.5) * 2;
    const gem = x + y / 0.55, k = Math.max(1 - ease(0.72, 0.8, gem), 0) * ease(0.3, 0.38, gem), line = Math.max(1 - ease(0.03, 0.05, Math.abs(y - 0.7)), 0);
    return [...blend(G, dark, Math.max(k, line)), 1];
  },
  // The stitching beside a seam.
  stitch: (u, v) => [1, 0.98, 0.9, (1 - ease(0.06, 0.1, Math.abs(v - 0.5))) * (1 - ease(0.28, 0.33, Math.abs(near(u * 1, 0.5)))) * 0.8],
  eyeDark: iris('#331709', '#6d3a18'),
  eyeWarm: iris('#40200d', '#874b1f'),
  faceYoung: shades({ rosy: 0.34 }),
  faceGrown: shades({ rosy: 0.26, old: 0.22 }),
  faceMan: shades({ rosy: 0.2, old: 0.26, stubble: 0.16 }),
  faceOld: shades({ rosy: 0.3, old: 1 }),
});

export { TAU };
