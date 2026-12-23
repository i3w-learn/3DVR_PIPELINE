/**
 * Solid Hindi words that are certain to be right, for the lesson on ं and ँ.
 *
 * The solid letters of this app (letter3d.js) are single outlines and know no
 * Hindi signs. So a word here is set by the browser's own text shaper, as one
 * whole string, large, on a canvas; its edge is then traced and the tracing is
 * made solid. Every sign therefore sits exactly where the font puts it.
 *
 * To have the mark as a thing of its own, the word is set twice: with the mark
 * and without it. The word without it is the solid word; what the word with it
 * has more is the mark, and where that is, is the mark's true place.
 *
 *   traceWord('अंगूर')  { base, wide, mark: { x, y, dot, moon } }
 *
 * All sizes are in em (the size of the type): the line the letters stand on is
 * y = 0 and the middle of the word is x = 0.
 *
 * Registers nothing; anusvarnatak.js uses it.
 */

/** How large the type is on the canvas, and the room round it. */
const EM = 320, PAD = 40, UP = 330, DOWN = 110;
/** How much thicker than the font the strokes are: the letters, a dot, and the moon (thin, or its dot would touch it). */
const BOLD = 0.05, BOLD_DOT = 0.05, BOLD_MOON = 0.012;
/** How far the front edge of a solid letter is rounded. */
const EDGE = 0.011;

let face = null;
/** The Devanagari face the cards use too (glyph.js), fetched once. */
export function loadHindi() {
  face ??= new FontFace('AnusvarHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); });
  return face;
}

/** How solid every pixel of a word is, 0 to 1. */
function ink(text, bold, across) {
  const canvas = document.createElement('canvas');
  canvas.width = across; canvas.height = UP + DOWN;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.font = `${EM}px "AnusvarHindi"`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round'; ctx.lineWidth = EM * bold;
  ctx.fillText(text, PAD, UP); ctx.strokeText(text, PAD, UP);
  const { data } = ctx.getImageData(0, 0, across, canvas.height);
  const a = new Float32Array(across * canvas.height);
  for (let i = 0; i < a.length; i += 1) a[i] = data[i * 4 + 3] / 255;
  return a;
}

/** Which edges of a cell (0 top, 1 right, 2 bottom, 3 left) the outline goes in and out by, the ink on its left. */
const WAYS = [[], [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2], [2, 3], [2, 0], [0, 1, 2, 3], [2, 1], [1, 3], [1, 0], [0, 3], []];

/** The closed outlines of what is inked, in pixels, between the pixels where the ink is half. */
function outlines(a, w) {
  const h = a.length / w, next = new Map(), where = new Map();
  const mid = (p, q) => (0.5 - p) / (q - p);
  const edge = (x, y, e) => {
    const [ex, ey, down] = e === 0 ? [x, y, 0] : e === 1 ? [x + 1, y, 1] : e === 2 ? [x, y + 1, 0] : [x, y, 1];
    const key = (ey * w + ex) * 2 + down, i = ey * w + ex;
    if (!where.has(key)) where.set(key, down ? [ex, ey + mid(a[i], a[i + w])] : [ex + mid(a[i], a[i + 1]), ey]);
    return key;
  };
  for (let y = 0; y < h - 1; y += 1) {
    for (let x = 0; x < w - 1; x += 1) {
      const i = y * w + x;
      const way = WAYS[(a[i] > 0.5) + 2 * (a[i + 1] > 0.5) + 4 * (a[i + w + 1] > 0.5) + 8 * (a[i + w] > 0.5)];
      for (let k = 0; k < way.length; k += 2) next.set(edge(x, y, way[k]), edge(x, y, way[k + 1]));
    }
  }
  const loops = [];
  while (next.size) {
    const first = next.keys().next().value;
    const loop = [];
    for (let key = first; next.has(key);) { loop.push(where.get(key)); const to = next.get(key); next.delete(key); key = to; }
    if (loop.length > 12) loops.push(loop);
  }
  return loops;
}

/** The same line with fewer points: none is left out that is further than `most` pixels off it. */
function thin(points, most) {
  const keep = new Uint8Array(points.length);
  const stack = [[0, points.length - 1]];
  keep[0] = keep[points.length - 1] = 1;
  while (stack.length) {
    const [i, j] = stack.pop();
    const [ax, ay] = points[i], [bx, by] = points[j];
    const long = Math.hypot(bx - ax, by - ay);
    let far = most, at = 0;
    for (let k = i + 1; k < j; k += 1) {
      const [x, y] = points[k];
      const d = long < 1e-6 ? Math.hypot(x - ax, y - ay) : Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / long;
      if (d > far) { far = d; at = k; }
    }
    if (at) { keep[at] = 1; stack.push([i, at], [at, j]); }
  }
  return points.filter((_, k) => keep[k]);
}

/** The line without the small shake a tracing has (each point the middle of itself and its two neighbours each side): a bevel on a shaking line folds over itself. */
const calm = (p) => p.map((_, i) => {
  const n = p.length, at = (k) => p[(i + k + n) % n];
  return [0, 1].map((c) => (at(-2)[c] + 4 * at(-1)[c] + 6 * at(0)[c] + 4 * at(1)[c] + at(2)[c]) / 16);
});

const area = (p) => p.reduce((sum, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return sum + x * v - u * y; }, 0) / 2;
const inside = ([x, y], p) => {
  let yes = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i, i += 1) {
    if ((p[i][1] > y) !== (p[j][1] > y) && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) yes = !yes;
  }
  return yes;
};

/** Outlines as shapes with their holes, in em, `x0` pixels being the middle. (A pixel's ink is that of its own middle, half a pixel in.) */
function shapes(loops, x0) {
  const flat = loops.map((loop) => thin(calm(loop), 0.12).map(([x, y]) => [(x + 0.5 - x0) / EM, (UP - y - 0.5) / EM])).filter((p) => p.length > 3);
  const outer = flat.filter((p) => area(p) > 0.0004).map((p) => ({ p, holes: [] }));
  for (const hole of flat.filter((p) => area(p) < -0.0002)) outer.find((o) => inside(hole[0], o.p))?.holes.push(hole);
  const v = (p) => p.map(([x, y]) => new THREE.Vector2(x, y));
  return outer.map((o) => { const s = new THREE.Shape(v(o.p)); s.holes = o.holes.map((h) => new THREE.Path(v(h))); s.userData = { p: o.p, area: area(o.p) }; return s; });
}

/**
 * Solid, its front rounded off. Letters are traced thinner than they are to
 * be by `EDGE` all round, and the rounding brings them out to their true
 * outline (`grow`): drawn in from the true outline instead, the flat front
 * folds over itself in the hollow of ख. The little moon, whose outline is
 * smooth, is drawn in.
 */
export function solidOf(list, deep, grow = true) {
  const g = new THREE.ExtrudeGeometry(list, { depth: deep - 2 * EDGE, bevelEnabled: true, bevelThickness: EDGE, bevelSize: EDGE, bevelOffset: grow ? 0 : -EDGE, bevelSegments: 2, curveSegments: 1, steps: 1 });
  g.translate(0, 0, EDGE - deep);
  return g;
}

/** `whole` leaves the marks on the word (a name to be read). `check` keeps the pixels too, for a test that lays the tracing over them. */
export function traceWord(text, { check = false, whole = false } = {}) {
  const bare = whole ? text : text.replace(/[ंँ]/g, '');
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = `${EM}px "AnusvarHindi"`;
  const across = Math.ceil(probe.measureText(text).width) + PAD * 2, x0 = across / 2;
  const without = ink(bare, BOLD, across);
  const isMoon = text.includes('ँ');
  const more = ink(text, isMoon ? BOLD_MOON : BOLD_DOT, across);
  for (let i = 0; i < more.length; i += 1) more[i] = Math.max(0, more[i] - without[i]);
  const base = shapes(outlines(ink(bare, BOLD - 2 * EDGE, across), across), x0);
  const parts = bare === text ? [] : shapes(outlines(more, across), x0).sort((a, b) => a.userData.area - b.userData.area);
  let mark = null;
  if (parts.length) {
    const box = (s) => { const xs = s.userData.p.map((q) => q[0]), ys = s.userData.p.map((q) => q[1]); return { l: Math.min(...xs), r: Math.max(...xs), b: Math.min(...ys), t: Math.max(...ys) }; };
    const d = box(parts[0]), all = box(parts.at(-1));
    const x = (all.l + all.r) / 2, y = (Math.min(all.b, d.b) + Math.max(all.t, d.t)) / 2;
    mark = { x, y, dot: { x: (d.l + d.r) / 2 - x, y: (d.b + d.t) / 2 - y, r: (d.r - d.l + d.t - d.b) / 4 }, moon: isMoon ? parts.at(-1) : null, pieces: parts.length };
  }
  return { text, base, wide: (across - PAD * 2) / EM, mark, ...(check ? { pixels: { without, more, across, x0, EM, UP } } : {}) };
}
