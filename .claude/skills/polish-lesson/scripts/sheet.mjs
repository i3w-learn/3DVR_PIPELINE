// Tile pictures into one contact sheet, each with its file name above it.
// Run from the root of the repo or of a worktree:
//   W=<width of ONE cell> COLS=<cells across> node .claude/skills/polish-lesson/scripts/sheet.mjs <dir> <out.jpg> <files...>
// Keep the finished sheet under 8000 px on its longer side.
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(path.join(process.cwd(), 'package.json'));
const sharp = require('sharp');
const [dir, out, ...files] = process.argv.slice(2);
if (!dir || !out || !files.length) { console.log('usage: sheet.mjs <dir> <out.jpg> <files...>'); process.exit(1); }
const W = Number(process.env.W ?? 800), H = Math.round(W * 9 / 16), COLS = Number(process.env.COLS ?? 2), L = 22;
const rows = Math.ceil(files.length / COLS);
const tiles = await Promise.all(files.map(async (f, i) => {
  const img = await sharp(path.join(dir, f)).resize(W, H).toBuffer();
  const label = Buffer.from(`<svg width="${W}" height="${L}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#111"/><text x="6" y="16" font-family="Helvetica" font-size="14" fill="#fff">${f}</text></svg>`);
  const left = (i % COLS) * W, top = Math.floor(i / COLS) * (H + L);
  return [{ input: label, left, top }, { input: img, left, top: top + L }];
}));
await sharp({ create: { width: W * COLS, height: rows * (H + L), channels: 3, background: '#000' } }).composite(tiles.flat()).jpeg({ quality: 80 }).toFile(out);
console.log(out);
