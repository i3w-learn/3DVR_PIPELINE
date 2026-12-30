/**
 * The clothes of the people of the magic words lesson: what a child, a
 * grandfather, a sweet seller and two neighbours put on in the morning. Woven
 * cotton with small prints, collars, plackets with buttons, pockets, hems, a
 * sash, pleats, a saree with its gold border, shoes with soles and straps.
 *
 * `dressOf` gives lists of parts (see finish-kit.js) for the places they hang on:
 *   body    from the waist up            swing   a frock's skirt, hung at `swingY`
 *   skirt   a saree's fall, on the hips  leg(s)  what is on a leg: { over, shin, foot }
 *   arm(s)  { upper, whole, wrist }: the sleeve, one that bends with the arm, what is at the wrist
 */

import { as, smoothLine, softBox, turned } from './finish-kit.js';
import { net } from './jadu-face.js';
import { place } from './terrain.js';
import { TAU } from './jadu-prints.js';

const mix = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const tint = (c, k) => new THREE.Color(c).multiplyScalar(k);
/** How much deeper from side to side than from front to back a body is. */
export const FLAT = 0.88;

/** A piece of cloth that lies on a turned shape: from angle `a0` to `a1`, from `y0(u)` down to `y1(u)`, `off` over it, its edges folded back. */
function patch(profile, color, { a0, a1, y0, y1, off = 0.01, cols = 8, rows = 4, folds = 9, print, kind = 'cloth', shade = [0.95, 1.03], flat = FLAT, puff = 0 }) {
  const line = smoothLine(profile, 60), top = typeof y0 === 'function' ? y0 : () => y0, low = typeof y1 === 'function' ? y1 : () => y1;
  const at = (y) => { for (let i = 0; i < 60; i += 1) if (line[i][1] >= y && line[i + 1][1] <= y) { const k = (line[i][1] - y) / Math.max(1e-9, line[i][1] - line[i + 1][1]); return [mix(line[i][0], line[i + 1][0], k), mix(line[i][2], line[i + 1][2], k)]; } return y > line[0][1] ? [line[0][0], line[0][2]] : [line[60][0], line[60][2]]; };
  const C = cols + 2, W = rows + 2, side = (i, n) => clamp((i - 1) / (n - 2), 0, 1);
  const mid = at((top(0.5) + low(0.5)) / 2)[0];
  const g = net(W, C, (i, j) => {
    const u = side(j, C), v = side(i, W), rim = i === 0 || i === W || j === 0 || j === C, a = mix(a0, a1, u), y = mix(top(u), low(u), v), [r, f] = at(y), R = r * (1 + f * Math.cos(folds * a)) + (rim ? 0.001 : off + puff * Math.sin(Math.PI * u) * Math.sin(Math.PI * v));
    return [Math.sin(a) * R, y, Math.cos(a) * R * flat];
  }, { spread: [Math.abs(a1 - a0) * mid, Math.abs(top(0.5) - low(0.5))], uv: (i, j) => [side(j, C), 1 - side(i, W)] });
  return { geometry: g, color, print, kind, shade, fine: true };
}
const around = (profile, color, how = {}, more = {}) => ({ geometry: turned(profile, how), matrix: place(0, 0, 0, { sz: FLAT }), color, shade: [0.88, 1.03], kind: 'cloth', fine: how.off !== undefined, ...more });
const button = (r, x, y, z, color, kind = 'plastic') => ({ geometry: new THREE.SphereGeometry(r, 8, 5), matrix: place(x, y, z, { sz: 0.5 }), color, kind, fine: true });
const band = (r, thick, y, color, kind = 'cloth', turn = {}, across = 16) => ({ geometry: new THREE.TorusGeometry(r, thick, 4, across), matrix: place(0, y, 0, { rx: Math.PI / 2, ...turn }), color, kind, fine: true });
/** A ball bent into another shape: `fn(x, y, z)` from the round of 1 to where it goes. */
const bent = (fn, across, up, color, kind, more = {}) => {
  const g = new THREE.SphereGeometry(1, across, up), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i += 1) p.setXYZ(i, ...fn(p.getX(i), p.getY(i), p.getZ(i)));
  g.computeVertexNormals(); g.userData.spread = [0.3, 0.15];
  return { geometry: g, color, kind, shade: [0.86, 1.05], ...more };
};

/** A bare foot: a soft heel, an arch, the ball of the foot, and five toes. */
function bareFoot(r, ankle, color) {
  const foot = -ankle, part = (geometry, matrix, shade = [0.92, 1.04]) => ({ geometry, matrix, color, kind: 'skin', shade });
  return [
    bent((x, y, z) => { const toe = clamp(z, 0, 1), back = clamp(-z, 0, 1); return [x * r * (0.74 + 0.12 * toe - 0.1 * back) + 0.04 * r * toe, foot + r * 0.05 + (y > 0 ? y * r * (0.98 - 0.62 * toe) : 0.03 * r * y) + r * 0.12, r * 0.42 + z * r * 1.18]; }, 12, 9, color, 'skin', { shade: [0.9, 1.04] }),
    part(new THREE.SphereGeometry(r * 0.56, 10, 8), place(0, foot + r * 1.0, -r * 0.12, { sy: 1.5 })),
    ...[[-0.5, 0.27, 1.42], [-0.17, 0.2, 1.58], [0.1, 0.18, 1.56], [0.34, 0.165, 1.48], [0.55, 0.155, 1.36]].map(([x, s, z]) => part(new THREE.SphereGeometry(r * s, 8, 6), place(x * r, foot + r * s * 0.95, r * z, { sz: 1.35, sy: 0.95 }))),
  ];
}

/** A shoe, its sole on the ground at -`ankle`: `kind` is 'strap' (a girl's), 'laces' (a boy's, a man's), 'sandal' or 'slip' (soft leather, a little turned up). */
function shoe(kind, r, ankle, color, trim, q) {
  const parts = [], z0 = r * 0.42, across = q < 0.7 ? 10 : 13, up = q < 0.7 ? 5 : 8, foot = -ankle, thick = kind === 'laces' ? 0.02 : 0.012;
  const upper = (x, y, z) => { const toe = clamp(z, 0, 1), h = y > 0 ? r * (0.98 - 0.52 * toe) : r * 0.12; return [x * r * (0.92 - 0.1 * clamp(-z, 0, 1) + 0.05 * toe), foot + thick + r * 0.1 + y * h, z0 + z * r * 1.45 + (kind === 'slip' ? 0.012 * toe : 0)]; };
  if (kind !== 'sandal') parts.push(bent(upper, across, up, color, kind === 'laces' && trim ? 'satin' : 'plastic'));
  parts.push({ geometry: turned([[0, thick], [r * 0.93, thick], [r * 0.98, thick * 0.5], [r * 0.95, 0]], { across, rows: 3 }), matrix: place(0, foot, z0, { sz: 1.5 }), color: kind === 'laces' ? '#f6f1e8' : tint(color, 0.45), kind: 'satin', fine: true });
  if (kind === 'strap') {
    // The opening shows the sock; a strap goes over it to a small buckle.
    parts.push(bent((x, y, z) => [x * r * 0.6, foot + thick + r * 0.78 + y * r * 0.22, z0 + r * 0.12 + z * r * 0.78], 8, 5, '#fff6ec', 'cloth', { fine: true }));
    parts.push({ geometry: new THREE.TorusGeometry(r * 0.78, r * 0.1, 4, 10, Math.PI), matrix: place(0, foot + thick + r * 0.18, z0 + r * 0.05, { sy: 1.08 }), color, kind: 'plastic', fine: true });
    parts.push({ geometry: softBox(r * 0.2, r * 0.26, r * 0.1, r * 0.04, 1), matrix: place(r * 0.7, foot + thick + r * 0.52, z0 + r * 0.06, { rz: -0.5 }), color: '#e9bd4a', kind: 'brass', fine: true });
  } else if (kind === 'laces') {
    parts.push(bent((x, y, z) => { const p = upper(x * 0.62, Math.max(0.1, y), 0.1 + z * 0.62); return [p[0], p[1] + r * 0.04, p[2]]; }, 8, 6, tint(color, 1.2), 'cloth', { fine: true }));
    for (let i = 0; i < (q < 0.7 ? 2 : 3); i += 1) { const z = 0.1 + i * 0.2, y = foot + thick + r * (0.1 + (0.98 - 0.52 * z) * Math.sqrt(1 - z * z)) + r * 0.05; parts.push({ geometry: softBox(r * 0.72, r * 0.1, r * 0.1, r * 0.04, 1), matrix: place(0, y, z0 + z * r * 1.45, { rx: 0.5 }), color: trim ?? '#fffaf0', kind: 'satin', fine: true }); }
    if (trim) parts.push(bent((x, y, z) => { const p = upper(x, y, 0.55 + Math.max(-0.1, z) * 0.45); return [p[0] * 1.02, p[1] + 0.001, p[2] + 0.002]; }, 9, 5, '#f6f1e8', 'satin', { fine: true }));
  } else if (kind === 'sandal') for (const z of [0.05, 0.6]) parts.push({ geometry: new THREE.TorusGeometry(r * (0.8 - 0.1 * z), r * 0.12, 4, 10, Math.PI), matrix: place(0, foot + thick, z0 + z * r, { sy: 0.8 }), color, kind: 'plastic', fine: true });
  return parts;
}

export function dressOf(spec, m) {
  const { leg: L, torso: T, wide: SW, dress } = spec, { R, q, lr, half, ankle, footR, ar, a, wr } = m;
  const top = spec.top, low = spec.bottom ?? spec.top, trim = spec.trim ?? '#ffffff', kid = L < 0.45, few = q < 0.7;
  const out = { body: [], swing: null, swingY: 0, skirt: null };
  const worn = spec.print ? { of: spec.print, w: spec.printed ?? 0.11, h: spec.printed ?? 0.11 } : null, N = (n) => Math.max(8, Math.round(n * q));
  const chest = (foot) => [[R * 0.3, T * 1.035], [SW * 0.6, T * 1.0], [SW * 0.95, T * 0.925], [SW * 1.0, T * 0.8], ...foot];
  /** Two halves of a collar that meet in front: `long` how far down, `point` how pointed. */
  const collar = (line, color, { long = 0.13, point = 0, gap = 0.05, print = null } = {}) => [-1, 1].map((s) => patch(line, color, {
    a0: s * gap, a1: s * 2.9, off: 0.013, cols: few ? 7 : 10, rows: 2, print,
    y0: T * 1.025, y1: (u) => T * (1.0 - long * (point ? 0.4 + 0.75 * point * Math.max(0, 1 - u * 5) - 0.12 * (1 - Math.min(1, u * 12)) : Math.min(1, Math.sqrt(u / 0.1 + 0.12)))), shade: [0.96, 1.04],
  }));
  const pocket = (line, color, x, y, w, h, off = 0.014, how = {}) => { const r = SW * 1.0; return [patch(line, color, { a0: x / r, a1: (x + w) / r, off, cols: 6, rows: 4, y0: y, y1: (u) => y - h * (1 - 0.28 * Math.abs(u * 2 - 1) ** 5), puff: 0.004, ...how }), patch(line, how.edge ?? tint(color, 0.86), { a0: (x - 0.002) / r, a1: (x + w + 0.002) / r, off: off + 0.004, cols: 4, rows: 1, y0: y + 0.006, y1: y - h * 0.16, folds: how.folds })]; };
  const front = (y, line) => { const s = smoothLine(line, 60); let r = SW; for (let i = 0; i < 60; i += 1) if (s[i][1] >= y && s[i + 1][1] <= y) r = s[i][0]; return r * FLAT; };

  if (dress === 'frock') {
    const w = SW * 0.86, above = chest([[w * 0.98, T * 0.58], [w * 0.92, T * 0.46]]);
    out.body.push(around(above, top, { rows: N(11), across: N(28) }, { print: worn }));
    out.body.push(...collar(above, trim, { long: 0.135 }));
    out.body.push(patch(above, tint(trim, 0.98), { a0: -0.09, a1: 0.09, off: 0.007, cols: 2, rows: 3, y0: T * 0.9, y1: T * 0.55 }));
    for (let i = 0; i < 3; i += 1) { const y = T * (0.84 - 0.105 * i); out.body.push(button(0.0095, 0, y, front(y, above) + 0.008, spec.ribbon)); }
    // The sash, with a small flat bow at the side.
    out.body.push(around(above, spec.sash ?? spec.ribbon, { from: T * 0.545, to: T * 0.45, off: 0.011, rows: 3, across: N(28) }, { kind: 'silk', shade: [0.86, 1.06] }));
    const bx = w * 0.62, bz = w * 0.8 * FLAT + 0.016;
    for (const s of [-1, 1]) out.body.push({ geometry: new THREE.SphereGeometry(0.026, 8, 6), matrix: place(bx + s * 0.026, T * 0.5, bz - s * 0.012, { sy: 0.62, sz: 0.4, rz: s * 0.25, ry: 0.6 }), color: spec.sash ?? spec.ribbon, kind: 'silk', fine: true }, patch([[SW * 0.98, T * 0.5], [SW * 1.3, T * 0.12]], spec.sash ?? spec.ribbon, { a0: 0.72 + s * 0.1 - 0.06, a1: 0.72 + s * 0.13 + 0.06, y0: T * 0.49, y1: T * 0.27, off: 0.018, cols: 2, rows: 2, kind: 'silk' }));
    out.body.push(button(0.012, bx, T * 0.5, bz + 0.004, spec.sash ?? spec.ribbon, 'silk'));
    const folds = 12, bell = [[w * 0.92, 0, 0.004], [SW * 1.14, -T * 0.11, 0.03], [SW * 1.46, -T * 0.36, 0.052], [SW * 1.72, -T * 0.6, 0.068], [SW * 1.8, -T * 0.7, 0.072]], hang = { folds, across: few ? 40 : 60 };
    out.swingY = T * 0.48;
    out.swing = [
      { ...around(bell, top, { ...hang, rows: N(8) }, { print: worn, shade: [0.8, 1.05] }) },
      around(bell, trim, { ...hang, from: -T * 0.655, to: -T * 0.7, off: 0.005, rows: 1 }, { shade: [0.96, 1.02] }), around(bell, spec.sash ?? spec.ribbon, { ...hang, from: -T * 0.6, to: -T * 0.618, off: 0.004, rows: 1 }, { shade: [0.96, 1.02], kind: 'silk' }),
      ...(spec.pocket ? pocket(bell, spec.pocket, -0.105, -T * 0.24, 0.078, T * 0.2, 0.012, { folds, edge: trim }) : []),
    ];
  } else if (dress === 'saree') {
    const w = SW * 0.86, above = chest([[w, T * 0.55], [w * 1.05, T * 0.34]]), drops = { of: 'drops', w: 0.085, h: 0.085 }, gold = { of: 'border', w: 0.055, own: false };
    out.body.push(around(above, spec.blouse, { rows: N(10), across: N(28) }, { kind: 'silk' }));
    /** The end of the saree: from one hip over the chest to the other shoulder, in soft long folds. */
    const sash = (w0, w1, off, color, print, n = 16, k = 6) => {
      const line = smoothLine(above, 60), at = (y) => { let r = line[60][0]; for (let i = 0; i < 60; i += 1) if (line[i][1] >= y && line[i + 1][1] <= y) r = line[i][0]; if (y > line[0][1]) r = line[0][0]; return r; };
      return { geometry: net(n, k, (i, j) => { const s = i / n, v = j / k, wide = mix(w0, w1, v), an = mix(1.35, -0.86, s) + wide * 0.32, h = mix(T * 0.33, T * 0.985, s ** 0.92) + wide * T * 0.12, r = at(Math.min(h, T * 1.0)) + off + 0.0055 * Math.cos(j * Math.PI) * (print ? 0 : 1) + (h > T * 0.9 ? 0.008 : 0); return [Math.sin(an) * r, Math.min(h, T * 1.03), Math.cos(an) * r * FLAT]; }, { spread: [print === gold ? 0.03 : 0.12, 0.42], uv: (i, j) => (print === gold ? [i / n, j / k] : [j / k, i / n]) }), color, shade: [0.94, 1.03], kind: 'silk', print: print === gold ? { of: 'border', w: 0.012, h: 0 } : print, fine: true };
    };
    out.body.push(sash(-1, 1, 0.013, top, null), sash(-1.3, -0.92, 0.02, '#ffd25a', gold, 16, 1), sash(0.94, 1.18, 0.017, '#ffd25a', gold, 16, 1));
    out.body.push({ geometry: new THREE.SphereGeometry(SW * 0.36, 10, 7), matrix: place(-SW * 0.72, T * 0.955, 0, { sy: 0.36, sz: 1.15, rz: 0.36 }), color: top, kind: 'silk', fine: true });
    // It falls behind from the shoulder.
    const back = [[SW * 1.0, T * 1.0], [SW * 1.06, T * 0.6], [SW * 1.16, T * 0.1], [SW * 1.26, -T * 0.3]];
    out.body.push(patch(back, top, { a0: Math.PI - 0.25, a1: Math.PI + 1.2, y0: T * 0.97, y1: -T * 0.28, off: 0.014, cols: 8, rows: 6, print: drops, kind: 'silk' }), patch(back, '#ffd25a', { a0: Math.PI - 0.25, a1: Math.PI + 1.2, y0: -T * 0.2, y1: -T * 0.29, off: 0.018, cols: 8, rows: 1, print: { of: 'border', w: 0.055 }, kind: 'silk' }));
    // A fine gold chain.
    out.body.push({ geometry: new THREE.TorusGeometry(R * 0.4, 0.0035, 4, 20), matrix: place(0, T * 0.965, SW * 0.1, { rx: Math.PI / 2 + 0.5 }), color: '#f2c14a', kind: 'brass', fine: true });
    const fall = [[w * 1.07, T * 0.42], [SW * 1.12, T * 0.1, 0.008], [SW * 1.14, -L * 0.35, 0.022], [SW * 1.24, -L * 0.8, 0.036], [SW * 1.3, -L + 0.03, 0.042]], hang = { folds: 11, across: 52 };
    out.skirt = [
      around(fall, top, { ...hang, rows: 9 }, { print: drops, shade: [0.82, 1.05], kind: 'silk' }),
      around(fall, '#ffd25a', { ...hang, from: -L + 0.105, to: -L + 0.032, off: 0.004, rows: 1 }, { print: { of: 'border', w: 0.055 }, shade: [0.96, 1.03], kind: 'silk' }),
      // The pleats, tucked in at the waist and opening like a fan.
      ...Array.from({ length: 5 }, (_, i) => patch(fall, tint(top, i % 2 ? 0.9 : 1.02), { a0: -0.24 + i * 0.075, a1: -0.24 + i * 0.075 + 0.11, y0: T * 0.36, y1: -L + 0.108, off: 0.009 + i * 0.0035, cols: 2, rows: 4, folds: 11, kind: 'silk', flat: FLAT })),
    ];
  } else if (dress === 'shirt') {
    const above = chest([[SW * 0.97, T * 0.5], [SW * 0.95, T * 0.15], [SW * 0.98, -0.03]]);
    out.body.push(around(above, top, { rows: N(12), across: N(28) }, { print: worn }));
    out.body.push(patch(above, tint(top, 1.06), { a0: -0.13, a1: 0.13, y0: T * 0.95, y1: 0, off: 0.005, cols: 2, rows: 6, print: worn }), ...collar(above, spec.collar ?? top, { long: 0.115, point: 1, gap: 0.09, print: spec.collar ? null : worn }));
    for (let i = 0; i < 4; i += 1) { const y = T * (0.8 - 0.19 * i); out.body.push(button(0.0095, 0, y, front(y, above) + 0.007, '#fffaf0')); }
    // Trousers from the hips down, and a belt with its buckle.
    out.body.push({ geometry: new THREE.SphereGeometry(SW * 0.955, 20, 8), matrix: place(0, 0.0, 0, { sy: 0.42, sz: FLAT }), color: low, kind: 'cloth', shade: [0.88, 1] });
    out.body.push(around([[SW * 1.0, 0.02], [SW * 1.0, -0.05]], '#4a2f20', { from: 0.0, to: -0.034, off: 0.006, across: N(28), rows: 2 }, { kind: 'satin' }), { geometry: softBox(0.05, 0.038, 0.012, 0.005, 1), matrix: place(0, -0.017, SW * FLAT + 0.01), color: '#e3b84e', kind: 'brass', fine: true });
    if (!spec.apron) {
      out.body.push(...pocket(above, tint(top, 1.03), 0.045, T * 0.76, 0.078, T * 0.19, 0.008, { print: worn }));
      for (const [x, c] of [[0.066, '#d8423a'], [0.082, '#22314f']]) out.body.push({ geometry: new THREE.CylinderGeometry(0.0045, 0.0045, 0.05, 6), matrix: place(x, T * 0.785, front(T * 0.78, above) * 0.93 + 0.016), color: c, kind: 'plastic', fine: true });
    } else {
      // An apron: a bib with straps over the shoulders, a waistband, a wide pocket, soft folds.
      const A = spec.apron, over = [...chest([[SW * 0.985, T * 0.4], [SW * 1.02, T * 0.06], [SW * 1.1, -T * 0.25, 0.012], [SW * 1.2, -T * 0.62, 0.03]])];
      out.body.push(patch(over, A, { a0: -0.72, a1: 0.72, y0: (u) => T * (0.7 + 0.02 * Math.cos((u - 0.5) * 6)), y1: T * 0.1, off: 0.014, cols: 10, rows: 5 }), patch(over, A, { a0: -1.35, a1: 1.35, y0: T * 0.12, y1: -T * 0.6, off: 0.02, cols: 22, rows: 7, folds: 12, shade: [0.88, 1.02] }));
      out.body.push(patch(over, trim, { a0: -0.73, a1: 0.73, y0: T * 0.725, y1: T * 0.68, off: 0.018, cols: 8, rows: 1 }), around(over, trim, { from: T * 0.14, to: T * 0.07, off: 0.024, across: N(30), rows: 2 }));
      for (const s of [-1, 1]) out.body.push(patch(over, trim, { a0: s * 0.62, a1: s * 0.76, y0: T * 0.985, y1: T * 0.7, off: 0.016, cols: 1, rows: 4 }));
      out.body.push(...pocket(over, tint(A, 0.97), -0.09, T * 0.0, 0.18, T * 0.24, 0.028, { folds: 12, edge: trim }));
      out.body.push(patch(over, trim, { a0: -1.36, a1: 1.36, y0: -T * 0.56, y1: -T * 0.6, off: 0.024, cols: 22, rows: 1, folds: 12 }));
    }
  } else if (dress === 'night') {
    // Night clothes: a loose cotton shirt with a round collar, piped edges and buttons, over trousers of the same stuff.
    const above = chest([[SW * 0.99, T * 0.5], [SW * 1.03, T * 0.15, 0.006], [SW * 1.09, -0.035, 0.014], [SW * 1.1, -0.05, 0.014]]);
    out.body.push(around(above, top, { rows: N(14), across: N(34) }, { print: worn }), { ...around(above, trim, { from: -0.03, to: -0.046, off: 0.004, rows: 1, across: N(34) }), kind: 'plain' }, ...collar(above, trim, { long: 0.13 }).map((p) => ({ ...p, kind: 'plain', shade: [0.8, 1] })));
    out.body.push(patch(above, trim, { a0: -0.075, a1: 0.075, y0: T * 0.92, y1: -0.03, off: 0.006, cols: 2, rows: 6 }));
    for (let i = 0; i < 4; i += 1) { const y = T * (0.8 - 0.2 * i); out.body.push(button(0.0095, 0, y, front(y, above) + 0.009, spec.button ?? '#ffffff')); }
    out.body.push(...pocket(above, tint(top, 1.02), 0.05, T * 0.66, 0.07, T * 0.18, 0.009, { print: worn, edge: trim }));
    out.body.push({ geometry: new THREE.SphereGeometry(SW * 1.0, 20, 8), matrix: place(0, -0.005, 0, { sy: 0.46, sz: FLAT }), color: low, kind: 'cloth', shade: [0.86, 1] });
  } else if (dress === 'kurta') {
    const above = chest([[SW * 0.97, T * 0.5], [SW * 0.99, T * 0.15], [SW * 1.05, -L * 0.15, 0.01], [SW * 1.15, -L * 0.46, 0.035], [SW * 1.17, -L * 0.5, 0.035]]), jacket = trim, open = 0.36;
    out.body.push(around(above, top, { rows: N(15), across: N(40), folds: 9 }));
    out.body.push(patch(above, tint(top, 1.02), { a0: -0.11, a1: 0.11, y0: T * 0.98, y1: T * 0.3, off: 0.005, cols: 2, rows: 5 }));
    for (let i = 0; i < 4; i += 1) { const y = T * (0.86 - 0.14 * i); out.body.push(button(0.009, 0, y, front(y, above) + 0.007, '#e8b443', 'brass')); }
    out.body.push(around(above, tint(top, 0.93), { from: -L * 0.455, to: -L * 0.475, off: 0.003, across: 40, rows: 1 }));
    // The sleeveless jacket: open in front, a standing collar, buttons down one edge, a pocket with a handkerchief.
    for (const s of [-1, 1]) out.body.push(patch(above, jacket, { a0: s * open, a1: s * 3.18, y0: T * 1.0, y1: (u) => T * (0.08 + 0.05 * Math.max(0, 1 - u * 9) ** 2), off: 0.016, cols: N(16), rows: 8, shade: [0.86, 1.05] }), patch(above, tint(jacket, 0.72), { a0: s * (open - 0.012), a1: s * (open + 0.05), y0: T * 0.99, y1: T * 0.12, off: 0.019, cols: 1, rows: 6 }));
    for (let i = 0; i < 4; i += 1) { const y = T * (0.78 - 0.17 * i), r = front(y, above) / FLAT + 0.024; out.body.push(button(0.0115, Math.sin(open + 0.1) * r, y, Math.cos(open + 0.1) * r * FLAT, '#e8b443', 'brass')); }
    out.body.push(...pocket(above, tint(jacket, 1.05), 0.092, T * 0.7, 0.062, T * 0.15, 0.022, { edge: tint(jacket, 0.72) }));
    out.body.push(patch(above, '#fffaf0', { a0: 0.105 / SW, a1: 0.142 / SW, y0: (u) => T * (0.735 + 0.03 * Math.sin(u * Math.PI)), y1: T * 0.68, off: 0.022, cols: 3, rows: 1 }));
    out.body.push(around([[R * 0.44, T * 1.06], [R * 0.47, T * 0.965]], jacket, { across: 20, rows: 3, phi: Math.PI, span: TAU - 0.7 }, { fine: true }), around([[R * 0.375, T * 1.065], [R * 0.4, T * 0.97]], top, { across: 20, rows: 2, phi: Math.PI, span: TAU - 0.16 }, { fine: true }));
  } else if (dress === 'tee') {
    const above = chest([[SW * 0.98, T * 0.5], [SW * 0.99, T * 0.15], [SW * 1.02, 0.0], [SW * 0.99, -0.014]]);
    out.body.push(around(above, top, { rows: N(12), across: N(28) }, { print: worn }), around(above, tint(top, 0.86), { from: 0.022, to: -0.006, off: 0.004, rows: 1, across: N(28) }));
    out.body.push(...collar(above, spec.collar ?? trim, { long: 0.125, point: 1, gap: 0.08 }), patch(above, spec.collar ?? trim, { a0: -0.1, a1: 0.1, y0: T * 0.93, y1: T * 0.66, off: 0.007, cols: 2, rows: 3 }));
    for (let i = 0; i < 2; i += 1) { const y = T * (0.83 - 0.1 * i); out.body.push(button(0.0085, 0, y, front(y, above) + 0.009, few ? tint(top, 0.6) : '#c9583a')); }
    if (spec.chestPocket) out.body.push(...pocket(above, spec.chestPocket, 0.035, T * 0.68, 0.06, T * 0.17, 0.008));
    out.body.push({ geometry: new THREE.SphereGeometry(SW * 0.98, few ? 14 : 20, 7), matrix: place(0, 0.004, 0, { sy: 0.44, sz: FLAT }), color: low, kind: 'cloth', shade: [0.84, 1.0] });
  }
  out.body.push({ geometry: turned([[R * 0.27, T + 0.16], [R * 0.27, T + 0.06], [R * 0.31, T + 0.0], [R * 0.4, T - 0.03]], { across: 14, rows: 4 }), matrix: place(0, 0, -0.004), color: new THREE.Color(spec.skin).multiplyScalar(0.74), shade: [0.88, 0.96], kind: 'skin' });

  out.leg = (s) => {
    const over = [], shin = [];
    if (dress === 'tee') {
      const line = [[lr * 0.9, 0.03], [lr + 0.02, 0], [lr + 0.026, -half * 0.55], [lr + 0.032, -half * 0.9], [lr + 0.03, -half * 0.97], [lr + 0.008, -half * 0.93]];
      over.push({ geometry: turned(line, { across: N(18), rows: 7 }), color: low, kind: dress === 'night' ? 'plain' : 'cloth', shade: [0.9, 1], ...(dress === 'night' && { print: worn }) }, { geometry: turned(line, { from: -half * 0.84, to: -half * 0.95, off: 0.004, across: N(18), rows: 1 }), color: tint(low, 0.8), kind: 'cloth', fine: true });
    }
    if (dress === 'night') {
      // The trouser leg, with its piped hem, ends above the bare foot.
      const line = [[lr * 0.95, -half * 0.55], [lr * 1.08, -half * 0.75, 0.02], [lr * 1.16, -half * 0.88, 0.03], [lr * 1.0, -half * 0.9]];
      shin.push({ geometry: turned(line, { across: N(16), rows: 5, folds: 5 }), color: low, kind: 'plain', shade: [0.86, 1], print: worn }, { geometry: turned(line, { from: -half * 0.8, to: -half * 0.88, off: 0.003, across: N(16), rows: 1, folds: 5 }), color: trim, kind: 'plain', fine: true });
    } else if (kid) {
      // A sock with a turned-down top.
      const c = spec.sock ?? '#fff6ec', y = -half + 0.004;
      shin.push({ geometry: turned([[lr * 0.72, y + 0.075], [lr * 0.8, y + 0.07], [lr * 0.79, y + 0.03], [lr * 0.78, y - 0.02]], { across: N(12), rows: 3 }), color: c, kind: 'cloth' }, { geometry: turned([[lr * 0.8, y + 0.08], [lr * 0.98, y + 0.066, 0.05], [lr * 0.96, y + 0.045, 0.05]], { across: N(16), rows: 2, folds: 8 }), color: spec.sockTop ?? c, kind: 'cloth', fine: true });
    } else if (dress !== 'saree') {
      // The trouser leg breaks softly on the shoe.
      shin.push({ geometry: turned([[lr * 0.98, -half * 0.6], [lr * 1.1, -half * 0.86, 0.02], [lr * 1.17, -half * 0.95, 0.03], [lr * 1.12, -half * 1.0], [lr * 0.9, -half * 0.97]], { across: 16, rows: 6, folds: 5 }), color: low, kind: 'cloth', shade: [0.9, 1] });
    }
    return { over, shin, foot: spec.shoes === 'bare' ? bareFoot(footR, ankle, spec.skin) : shoe(spec.shoes ?? 'strap', footR, ankle, spec.shoe, spec.shoeTrim, q) };
  };

  out.arm = (s) => {
    const upper = [], whole = [], wrist = [], kind = dress === 'saree' ? 'silk' : 'cloth', color = dress === 'saree' ? spec.blouse : top;
    if (dress === 'frock') upper.push({ geometry: turned([[0.001, ar * 1.2], [ar * 1.2, ar * 0.9, 0.03], [ar * 1.75, -ar * 0.15, 0.06], [ar * 1.62, -ar * 1.15, 0.06], [ar * 1.16, -ar * 1.55, 0.02]], { across: few ? 18 : 27, rows: N(6), folds: 9 }), color, print: worn, kind, shade: [0.82, 1.05] }, { geometry: turned([[ar * 1.2, -ar * 1.42], [ar * 1.24, -ar * 1.78]], { across: N(16), rows: 1 }), color: trim, kind, fine: true });
    else if (dress === 'night') {
      whole.push({ geometry: turned([[0.001, ar * 1.0], [ar * 0.9, ar * 0.82], [ar * 1.36, ar * 0.0], [ar * 1.32, -a * 0.5], [ar * 1.24, -a], [ar * 1.2, -a * 1.4], [wr * 1.85, -a * 1.7], [wr * 1.8, -a * 1.82], [wr * 1.6, -a * 1.84], [wr * 1.0, -a * 1.8]], { across: 14, rows: 18 }), color, print: worn, kind, shade: [0.9, 1.02] }, { geometry: turned([[wr * 1.86, -a * 1.7], [wr * 1.84, -a * 1.825]], { across: 14, rows: 1, off: 0.003 }), color: trim, kind: 'plain', fine: true });
    } else if (dress === 'kurta') {
      whole.push({ geometry: turned([[0.001, ar * 0.98], [ar * 0.88, ar * 0.8], [ar * 1.32, ar * 0.0], [ar * 1.26, -a * 0.5], [ar * 1.16, -a], [ar * 1.12, -a * 1.4], [wr * 1.6, -a * 1.72], [wr * 1.56, -a * 1.9], [wr * 1.45, -a * 1.93], [wr * 1.0, -a * 1.9]], { across: 14, rows: 18 }), color, kind, shade: [0.9, 1.02] }, { geometry: turned([[wr * 1.6, -a * 1.74], [wr * 1.56, -a * 1.9]], { across: 14, rows: 1, off: 0.003 }), color: tint(top, 0.95), kind, fine: true });
      // The jacket has no sleeve; its armhole lies over the shirt.
      upper.push({ geometry: new THREE.TorusGeometry(ar * 1.3, 0.007, 4, 16), matrix: place(-s * ar * 0.35, -ar * 0.1, 0, { rz: s * 0.25, ry: Math.PI / 2, sy: 1.15 }), color: tint(trim, 0.75), kind, fine: true });
    } else {
      const end = dress === 'tee' ? -a * 0.72 : dress === 'saree' ? -a * 0.7 : -a * 0.86;
      upper.push({ geometry: turned([[0.001, ar * 0.98], [ar * 0.88, ar * 0.8], [ar * 1.33, ar * 0.0], [ar * 1.3, end * 0.5], [ar * 1.34, end * 0.95], [ar * 1.3, end], [ar * 1.0, end + 0.006]], { across: N(16), rows: N(9) }), color, print: dress === 'saree' ? null : worn, kind, shade: [0.88, 1.03] });
      upper.push(dress === 'saree' ? { geometry: turned([[ar * 1.36, end * 0.8], [ar * 1.36, end * 1.01]], { across: 16, rows: 1 }), color: '#ffd25a', kind, print: { of: 'border', w: 0.04 }, fine: true } : { geometry: turned([[ar * 1.33, end * 0.86], [ar * 1.36, end * 0.88], [ar * 1.36, end * 1.0]], { across: N(16), rows: 2 }), color: dress === 'tee' ? spec.collar ?? trim : tint(top, 1.05), print: dress === 'tee' ? null : worn, kind, fine: true });
    }
    // At the wrist: bangles, a watch.
    const y = -a + wr * 1.5;
    if (spec.bangles && (dress === 'saree' || s > 0)) (dress === 'saree' ? ['#f2c14a', '#c9252d', '#f2c14a', '#2f8f4e', '#f2c14a'] : ['#e4483a', '#f2c14a', '#2f8f6e']).forEach((c, i) => wrist.push({ geometry: new THREE.TorusGeometry(wr * 1.2, 0.0042, 3, 12), matrix: place(0, y + i * 0.0105, 0, { rx: Math.PI / 2 }), color: c, kind: i % 2 && dress === 'saree' ? 'plastic' : 'brass', fine: true }));
    if (spec.watch && s > 0) wrist.push({ geometry: turned([[wr * 1.1, y + 0.012], [wr * 1.18, y], [wr * 1.1, y - 0.012]], { across: 14, rows: 2 }), color: '#3a2418', kind: 'satin', fine: true }, { geometry: new THREE.CylinderGeometry(0.018, 0.018, 0.008, 14), matrix: place(0, y, -wr * 1.2, { rx: Math.PI / 2 }), color: '#e3b84e', kind: 'brass', fine: true }, { geometry: new THREE.CylinderGeometry(0.0145, 0.0145, 0.01, 14), matrix: place(0, y, -wr * 1.2, { rx: Math.PI / 2 }), color: '#fffdf6', kind: 'plastic', fine: true });
    return { upper, whole, wrist };
  };
  return out;
}

/** The sweet seller's cap: a soft folded white cotton cap, a little to one side. */
export function capOf(R, color) {
  const line = [[0.001, R * 0.44], [R * 0.5, R * 0.43], [R * 0.88, R * 0.3], [R * 1.06, R * 0.05], [R * 1.07, -R * 0.24], [R * 1.05, -R * 0.26]];
  const top = turned(line, { across: 34, rows: 12 }), p = top.getAttribute('position');
  // The crease along the top, from front to back.
  for (let i = 0; i < p.count; i += 1) { const x = p.getX(i) / R, y = p.getY(i) / R; if (y > 0) p.setY(i, R * (y - 0.035 * Math.exp(-((x / 0.3) ** 2)) * Math.min(1, y * 4))); }
  top.computeVertexNormals();
  const at = { rx: -0.16, rz: 0.05, sz: 1.02 };
  return as('cloth', { geometry: top, matrix: place(0, R * 0.7, -R * 0.06, at), color, shade: [0.94, 1.02] },
    { geometry: turned([[R * 1.085, -R * 0.02], [R * 1.1, -R * 0.06], [R * 1.1, -R * 0.24], [R * 1.07, -R * 0.27]], { across: 34, rows: 3 }), matrix: place(0, R * 0.7, -R * 0.06, at), color: tint(color, 0.96) });
}
