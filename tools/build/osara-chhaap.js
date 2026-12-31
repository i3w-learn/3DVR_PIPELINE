#!/usr/bin/env node
/**
 * The print of a small left hand in wet paint, for "Skip counting" (osara.js): node tools/build/osara-chhaap.js writes app/assets/textures/osara_chhaap.webp.
 *
 * Worked out from numbers, no photograph. Two prints side by side (the second pressed a little harder, each with one short drip). Red: how thick the paint lies (skin lines and dry spots are thin);
 * green: which finger (0 palm, then thumb, first, middle, ring, little in steps of 0.2); blue: how high the paint stands, for its wet edge; alpha: where there is paint.
 */
import path from 'node:path';
import sharp from 'sharp';
import { ROOT } from '../lib/paths.js';

const W = 512, H = 640, c01 = (k) => Math.min(1, Math.max(0, k)), sm = (a, b, x) => { const k = c01((x - a) / (b - a)); return k * k * (3 - 2 * k); }, h2 = (i, j, o) => { const v = Math.sin(i * 127.1 + j * 311.7 + o * 74.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x, y, o) => { const i = Math.floor(x), j = Math.floor(y), a = sm(0, 1, x - i), b = sm(0, 1, y - j); return (h2(i, j, o) * (1 - a) + h2(i + 1, j, o) * a) * (1 - b) + (h2(i, j + 1, o) * (1 - a) + h2(i + 1, j + 1, o) * a) * b; }, many = (x, y, o) => 0.55 * noise(x, y, o) + 0.28 * noise(x * 2.1, y * 2.1, o + 1) + 0.17 * noise(x * 4.3, y * 4.3, o + 2);
/** A round-ended rod from a to b with radii ra, rb: how far outside (below 0: inside), and how far along. */
const rod = (x, y, [ax, ay, ra], [bx, by, rb]) => { const dx = bx - ax, dy = by - ay, k = c01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return [Math.hypot(x - ax - dx * k, y - ay - dy * k) - (ra + (rb - ra) * k), k]; }, melt = (a, b, r) => { const k = c01(0.5 + (0.5 * (b - a)) / r); return b * (1 - k) + a * k - r * k * (1 - k); };
/** y runs up, 1 is the width of the picture: root, middle and tip of each finger. Thumb to the right: the print of a left hand. */
const FINGERS = [[[0.665, 0.42, 0.072], [0.800, 0.560, 0.066], [0.895, 0.665, 0.056]], [[0.610, 0.665, 0.060], [0.655, 0.865, 0.058], [0.690, 1.030, 0.050]], [[0.465, 0.700, 0.062], [0.468, 0.925, 0.060], [0.472, 1.115, 0.051]], [[0.325, 0.675, 0.059], [0.290, 0.880, 0.056], [0.262, 1.045, 0.048]], [[0.205, 0.605, 0.052], [0.142, 0.760, 0.048], [0.095, 0.885, 0.042]]];
const DRIPS = [[[0.55, 0.225, 0.050, 0.011]], [[0.42, 0.225, 0.070, 0.011]]];
function print(own, press) {
  return (u, v) => {
    const wob = 0.012 * (many(u * 9, v * 9, 31 + own) - 0.5) + 0.006 * (noise(u * 34, v * 34, 33 + own) - 0.5), x = u + wob, y = v + 0.8 * wob; let best = 9, which = 0, joint = 0, tipRing = 0, tipX = 0, tipY = 0;
    FINGERS.forEach(([a, b, c], f) => { const [d0, k0] = rod(x, y, a, b), [d1, k1] = rod(x, y, b, c), d = Math.min(d0, d1), along = d0 < d1 ? 0.55 * k0 : 0.55 + 0.45 * k1; if (d < best) { best = d; which = f + 1; joint = along; tipX = (x - c[0]) / c[2]; tipY = (y - c[1]) / c[2]; tipRing = Math.hypot(tipX, tipY * 0.7); } });
    /* the palm: heel, ball of the thumb, the pads under the fingers */ let palm = Math.hypot((x - 0.42) / 1.15, y - 0.46) - 0.175; palm = melt(palm, Math.hypot(x - 0.60, (y - 0.38) / 1.25) - 0.105, 0.05); palm = melt(palm, Math.hypot(x - 0.30, (y - 0.34) / 1.3) - 0.095, 0.06); palm = melt(palm, rod(x, y, [0.255, 0.585, 0.062], [0.575, 0.625, 0.066])[0], 0.045); palm = melt(palm, rod(x, y, [0.34, 0.245, 0.04], [0.56, 0.245, 0.04])[0], 0.07);
    let d = melt(best, palm, 0.018), id = palm < best ? 0 : which; let drip = 0; for (const [dx, dy, long, r] of DRIPS[own]) { const wave = 0.004 * Math.sin(v * 60 + own), [q] = rod(u + wave, v, [dx, dy, r * 0.8], [dx, dy - long, r * 0.8]), bead = Math.hypot(u + wave - dx, (v - dy + long) / 1.3) - r * 1.25, m = Math.min(q, bead); if (m < d) { drip = 1; if (d > 0) id = 0; } d = melt(d, m, 0.012); }
    const inside = sm(0.004, -0.004, d); if (inside <= 0) return [0.6, id * 0.2, 0, 0];
    let thick = 0.80 + 0.30 * (many(u * 14, v * 14, 7 + own) - 0.5); if (!drip || d < -0.02) {
      /* creases at the joints, the hollow of the palm, the three long lines */ if (id) thick -= (0.42 * Math.exp(-(((joint - 0.36) / 0.030) ** 2)) + 0.46 * Math.exp(-(((joint - 0.70) / 0.028) ** 2)) + 0.40 * Math.exp(-(((joint - 0.03) / 0.045) ** 2))) * (0.75 + 0.5 * noise(u * 30, v * 30, 3));
      else { const hollow = Math.exp(-(((x - 0.44) / 0.10) ** 2) - ((y - 0.45) / 0.075) ** 2); thick -= (0.55 - 0.25 * press) * hollow * (0.5 + many(u * 22, v * 22, 9)); for (const [f, w] of [[y - (0.555 + 0.10 * Math.sin((x - 0.22) * 3.2) - 0.10 * (x - 0.2)), 0.006], [y - (0.60 - 0.55 * (x - 0.26) - 0.6 * (x - 0.42) ** 2), 0.0055], [Math.hypot((x - 0.68) / 0.95, (y - 0.33) / 1.15) - 0.205, 0.006]]) thick -= 0.62 * Math.exp(-((f / w) ** 2)); }
      /* the fine lines of the skin */ const ring = id ? (tipRing < 1.5 ? Math.sin(tipRing * 21 + 1.5 * tipX) : Math.sin((x * 0.5 + y) * 300)) : Math.sin((x * 0.75 + y + 0.05 * Math.sin(x * 14)) * 250 + 3 * noise(x * 7, y * 7, 5)); thick += 0.10 * ring; thick -= 0.7 * sm(0.70, 0.80, many(u * 40, v * 40, 13 + own)) * (1 - 0.5 * press);
    } const rim = Math.exp(-(((d + 0.010) / 0.006) ** 2)); thick += 0.24 * rim; /* where the paint is thin the wall is seen */
    return [c01(thick), id * 0.2, c01(0.35 + 0.35 * thick + 0.45 * rim + (drip ? 0.25 * sm(0, -0.008, d) : 0)), inside * (0.42 + 0.58 * sm(0.10, 0.42, thick))];
  };
}
const px = Buffer.alloc(W * 2 * H * 4); for (let own = 0; own < 2; own += 1) { const f = print(own, own * 0.8); for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const s = [0, 0, 0, 0]; for (const [a, b] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) f((i + a) / W, (H - j - b) / W).forEach((q, n) => { s[n] += q / 4; }); s.forEach((q, n) => { px[(j * W * 2 + own * W + i) * 4 + n] = Math.round(q * 255); }); } }
const file = path.join(ROOT, 'app/assets/textures/osara_chhaap.webp'); console.log(path.relative(ROOT, file), (await sharp(px, { raw: { width: W * 2, height: H, channels: 4 } }).webp({ quality: 90, alphaQuality: 95, exact: true }).toFile(file)).size);
