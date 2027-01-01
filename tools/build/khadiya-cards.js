#!/usr/bin/env node
/**
 * The pictures on the answer cards of "Things in our classroom": photographs of the lesson's own things, taken in its own room.
 *
 *   node tools/build/khadiya-cards.js [http://localhost:PORT/app/]     writes app/assets/textures/khadiya_cards.webp      (needs the app server and Google Chrome)
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import sharp from 'sharp';
import { TEXTURES_DIR } from '../lib/paths.js';

const { chromium } = createRequire(import.meta.url)('playwright-core'), BASE = process.argv[2] ?? 'http://localhost:5673/app/', W = 384, H = 336, COLS = 4, ROWS = 4, HALF_PI = Math.PI / 2;
/** A place before the lime-washed wall, above the board, and the eye a metre before it. */
const WALL = [-0.20, 2.46, -2.75], off = (x, y) => [WALL[0] + x, WALL[1] + y, WALL[2]], before = [WALL[0], WALL[1] + 0.02, WALL[2] + 1];
/** The order is that of `CARDS` in tools/build/classthings.js. `put`: [name, where, turn, how large]; `eye`; `see`: how many metres high the picture is at `far` metres. */
const CARDS = [
  { put: [['duster', WALL, [-0.45, -0.45, 0.10], 3]], eye: before, see: 0.50 },
  { book: { at: off(-0.20, -0.02), way: [HALF_PI - 0.12, 0.22, 0], open: 0, big: 2.6 }, eye: before, see: 0.66 },
  { put: [['bag', off(0, -0.24), [0, 0.28, 0], 1.5]], eye: before, see: 0.66 },
  { rest: { bin: [[-0.35, 0, -1.50]] }, eye: [-0.35, 0.74, -0.70], tip: 0.66, far: 1.0, see: 0.60, dy: 0.10 },
  { eye: [2.556, 1.32, -2.407], look: 0.6, far: 0.84, see: 0.72, fan: 0.12 },
  { put: [['pencil', off(-0.17, -0.15), [0, 0, -0.86], 2.8]], eye: before, see: 0.50 },
  { put: [['eraser', off(0, -0.06), [0.5, 0.5, 0.12], 7]], eye: before, see: 0.50 },
  { eye: [2.44, 1.52, -2.75], far: 0.8, see: 0.72 },
  { put: [['ball', [-0.35, 0.045, -1.50], [0.3, 0.6, 0], 2.4]], eye: [-0.35, 0.62, -0.88], tip: 0.75, far: 0.85, see: 0.34 },
];
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 960 }, deviceScaleFactor: 2 }); p.on('pageerror', (e) => console.log('page:', e.message));
  await p.goto(`${BASE}?role=teacher&lesson=eng-nur-classroom-things&review=1&lang=en`); await p.waitForFunction(() => document.querySelector('[khadiya]')?.components?.khadiya?.story, null, { timeout: 60000 }); await p.click('[data-action="pause"]'); await p.waitForTimeout(3500); await p.addStyleTag({ content: 'body > *:not(a-scene) { visibility: hidden !important }' });
  await p.evaluate(() => { const k = document.querySelector('[khadiya]').components.khadiya, was = k.story.at.bind(k.story); k.story.at = (...a) => { const s = was(...a), c = k.peek?.card; if (!c) return s; for (const w of Object.values(s.all)) w.here = false; Object.assign(s.props, { put: c.put ?? [], rest: c.rest ?? {}, book: c.book ?? null, chalk: null, pencil: null, light: {}, dust: [], smoke: null, beam: 0, abc: null, word: null, fan: { a: 0.45, fast: 0, look: c.fan ?? 0 } }); return s; }; });
  const cells = []; for (const c of CARDS) {
    await p.evaluate(async (c) => { const k = document.querySelector('[khadiya]').components.khadiya, v = { at: c.eye, big: 1, tip: c.tip ?? 0 }; k.peek = { i: 0, t: 0.1, wordless: true, card: c, view: { flat: v, worn: v, turn: c.look ?? 0 } }; for (let i = 0; i < 6; i += 1) await new Promise((r) => requestAnimationFrame(r)); }, c);
    const shot = await p.screenshot({ type: 'png' }), h = Math.min(1900, Math.round((1165 * c.see) / (c.far ?? 1))), w = Math.round((h * W) / H); cells.push(await sharp(shot).extract({ left: Math.round(1280 - w / 2 + 1165 * (c.side ?? 0)), top: Math.round(960 - h / 2 - 1165 * (c.dy ?? 0)), width: w, height: h }).resize(W, H).toBuffer());
  }
  const out = await sharp({ create: { width: W * COLS, height: H * ROWS, channels: 3, background: '#e6d9bd' } }).composite(cells.map((input, i) => ({ input, left: (i % COLS) * W, top: Math.floor(i / COLS) * H }))).webp({ quality: 88, effort: 5 }).toFile(path.join(TEXTURES_DIR, 'khadiya_cards.webp')); console.log(`khadiya_cards.webp ${out.width}x${out.height} ${Math.round(out.size / 1024)} KB`);
} finally { await b.close(); }
