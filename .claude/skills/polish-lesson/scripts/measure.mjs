// Measure things in one 1280x720 step picture: how tall, how wide, and at what angle from the middle.
// Run from the root of the repo or of a worktree:
//   node <kit>/scripts/measure.mjs <picture.jpg> [left,top,width,height] [--colour #rrggbb] [--tol 60]
// Without --colour it finds what differs from the page colour (the commonest colour along the top
// and side edges of the box). That works on a plain page; a pale round of light or a stand counts as
// a thing too, so give a box round the thing you mean, or name the thing's own colour:
//   node <kit>/scripts/measure.mjs shots/s02-b.jpg --colour #f6c22d          (the gold star)
//   node <kit>/scripts/measure.mjs shots/s04-b.jpg 500,80,500,480            (whatever stands in that box)
// The default box is the picture above the caption bar: 0,0,1280,575.
// It prints the five biggest patches. "tall" is what the rule of a third to a half is about.
// Angles are for a headset: keep things within about 35 degrees to a side and 25 degrees up.
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(path.join(process.cwd(), 'package.json'));
const sharp = require('sharp');
const args = process.argv.slice(2);
const file = args[0];
if (!file) { console.log('usage: measure.mjs <picture.jpg> [left,top,width,height] [--colour #rrggbb] [--tol 60]'); process.exit(1); }
const opt = (name, fallback) => { const i = args.indexOf(name); return i > 0 && args[i + 1] ? args[i + 1] : fallback; };
const [bx, by, bw, bh] = (args[1] && !args[1].startsWith('--') ? args[1] : '0,0,1280,575').split(',').map(Number);
const colour = opt('--colour', null);
const tol = Number(opt('--tol', colour ? 70 : 45));
const { data, info } = await sharp(file).resize(1280, 720, { fit: 'fill' }).extract({ left: bx, top: by, width: bw, height: bh }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, N = W * H;
let ref;
if (colour) {
  const n = parseInt(colour.replace('#', ''), 16);
  ref = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
} else {
  const count = new Map();
  const add = (x, y) => { const i = (y * W + x) * 3; const k = ((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3); count.set(k, (count.get(k) ?? 0) + 1); };
  for (let x = 0; x < W; x += 2) add(x, 0);
  for (let y = 0; y < H; y += 2) { add(0, y); add(W - 1, y); }
  const k = [...count].sort((a, b) => b[1] - a[1])[0][0];
  ref = [((k >> 10) & 31) * 8 + 4, ((k >> 5) & 31) * 8 + 4, (k & 31) * 8 + 4];
}
const mask = new Uint8Array(N);
for (let i = 0; i < N; i++) {
  const d = Math.hypot(data[i * 3] - ref[0], data[i * 3 + 1] - ref[1], data[i * 3 + 2] - ref[2]);
  mask[i] = colour ? (d <= tol ? 1 : 0) : (d > tol ? 1 : 0);
}
const seen = new Uint8Array(N), stack = new Int32Array(N), patches = [];
for (let s = 0; s < N; s++) {
  if (!mask[s] || seen[s]) continue;
  let top = 0, n = 0, x0 = W, x1 = 0, y0 = H, y1 = 0;
  stack[top++] = s; seen[s] = 1;
  while (top) {
    const i = stack[--top], x = i % W, y = (i - x) / W; n++;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    if (x > 0 && mask[i - 1] && !seen[i - 1]) { seen[i - 1] = 1; stack[top++] = i - 1; }
    if (x < W - 1 && mask[i + 1] && !seen[i + 1]) { seen[i + 1] = 1; stack[top++] = i + 1; }
    if (y > 0 && mask[i - W] && !seen[i - W]) { seen[i - W] = 1; stack[top++] = i - W; }
    if (y < H - 1 && mask[i + W] && !seen[i + W]) { seen[i + W] = 1; stack[top++] = i + W; }
  }
  if (n >= 150) patches.push({ n, x0: x0 + bx, x1: x1 + bx, y0: y0 + by, y1: y1 + by });
}
patches.sort((a, b) => b.n - a.n);
const deg = (px) => Math.round(Math.atan(px / 437) * 180 / Math.PI);
console.log(`${path.basename(file)}: ${colour ? 'colour ' + colour : 'page colour rgb(' + ref.join(',') + ')'}, tolerance ${tol}, ${patches.length} patch(es)`);
for (const p of patches.slice(0, 5)) {
  const tall = p.y1 - p.y0 + 1, wide = p.x1 - p.x0 + 1;
  const side = Math.max(Math.abs(deg(p.x0 - 640)), Math.abs(deg(p.x1 - 640)));
  console.log(`  tall ${tall} px (${Math.round(tall / 7.2)}% of the picture)  wide ${wide} px  left ${p.x0} top ${p.y0}  outer edge ${side} deg to the side  top ${deg(360 - p.y0)} deg above eye level`);
}
if (!patches.length) console.log('  nothing found: try another --tol, a box, or the thing\'s own --colour');
