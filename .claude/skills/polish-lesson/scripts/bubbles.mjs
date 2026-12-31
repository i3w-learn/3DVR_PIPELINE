// Every speech bubble and answer card of a lesson in the flat teacher view: is it whole? Run from a worktree root:
//   node bubbles.mjs <base, e.g. http://localhost:4993/app/> <lesson id> [langs hi,mr,or,en] [size 1280x720,1324x908] [seconds between two looks, 0.7]
// It holds the lesson and moves the page's clock, as still.mjs does. Prints every bubble and card whose edge is nearer than 8 px to the edge of the picture or
// to the caption bar (a negative number is what is cut off), and one line "worst" for each language and size.
import path from 'node:path'; import { createRequire } from 'node:module';
const require = createRequire(path.join(process.cwd(), 'package.json')); const { chromium } = require('playwright-core');
const [base, id, langs = 'hi,mr,or,en', sizes = '1280x720,1324x908', every = '0.7'] = process.argv.slice(2), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const lesson = await (await fetch(`${base}lessons/${id}.json`)).json(), b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
for (const lang of langs.split(',')) for (const size of sizes.split(',')) {
  const [width, height] = size.split('x').map(Number), p = await (await b.newContext({ viewport: { width, height } })).newPage(); p.on('pageerror', (e) => console.log('page error:', e.message));
  await p.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; });
  await p.goto(`${base}?role=teacher&lesson=${id}&review=1&lang=${lang}`, { waitUntil: 'load', timeout: 90000 }); await p.waitForFunction(() => document.querySelector('#position')?.textContent, null, { timeout: 90000 }); await p.click('[data-action="pause"]'); await p.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {}); await sleep(1500);
  const seen = new Map(); let looks = 0;
  for (let n = 1; n <= lesson.steps.length; n += 1) {
    if (n > 1) { await p.click('[data-action="next"]'); await sleep(150); } const long = lesson.steps[n - 1].duration / 1000;
    for (let t = Number(every); t < long - 0.1; t += Number(every)) {
      await p.evaluate((seconds) => { const stage = document.querySelector('#stage'), pause = (paused) => stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } })), index = Number(document.querySelector('#position').textContent.split('/')[0]) - 1; stage.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index } })); pause(false); window.__ahead += seconds * 1000; pause(true); }, t);
      await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); looks += 1;
      const found = await p.evaluate(() => {
        const T = AFRAME.THREE, cam = document.querySelector('a-scene').camera, W = innerWidth, H = innerHeight; let bar = document.querySelector('#position'); while (bar.parentElement && bar.getBoundingClientRect().width < W * 0.9) bar = bar.parentElement; const floor = bar.getBoundingClientRect().top; cam.updateWorldMatrix(true, false);
        const shown = (m) => { for (let o = m; o; o = o.parent) if (!o.visible) return false; return true; }, out = [], things = new Set();
        for (const el of document.querySelectorAll('a-scene *')) for (const k of Object.values(el.components ?? {})) for (const g of [k, k.game, k.khel]) if (g && typeof g === 'object' && (g.bubble?.mesh || Array.isArray(g.cards))) things.add(g);
        const put = (corners, m) => { let [l, r, u, d] = [1e9, -1e9, 1e9, -1e9]; for (const [x, y, z] of corners) { const v = new T.Vector3(x, y, z).applyMatrix4(m.matrixWorld).project(cam), X = (v.x + 1) / 2 * W, Y = (1 - v.y) / 2 * H; l = Math.min(l, X); r = Math.max(r, X); u = Math.min(u, Y); d = Math.max(d, Y); } return { left: Math.round(l), right: Math.round(W - r), top: Math.round(u), bar: Math.round(floor - d) }; };
        for (const g of things) {
          const q = g.bubble; if (q?.mesh && q.canvas && shown(q.mesh) && (q.mesh.material.opacity ?? 1) > 0.6) {
            const key = String(q.says ?? '') || 'bubble'; if (q.__key !== key) { q.__key = key; const { width: w, height: h } = q.canvas, a = q.canvas.getContext('2d').getImageData(0, 0, w, h).data; let [x0, x1, y0, y1] = [w, 0, h, 0]; for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) if (a[(y * w + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 4); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 4); } q.__box = [x0 / w, x1 / w, y0 / h, y1 / h]; }
            const [x0, x1, y0, y1] = q.__box; if (x1 > x0) { q.mesh.geometry.computeBoundingBox(); const { min, max } = q.mesh.geometry.boundingBox, X = (k) => min.x + (max.x - min.x) * k, Y = (k) => max.y - (max.y - min.y) * k; q.mesh.updateWorldMatrix(true, false); out.push({ what: `bubble "${key.slice(0, 46)}"`, ...put([[X(x0), Y(y0), 0], [X(x1), Y(y0), 0], [X(x0), Y(y1), 0], [X(x1), Y(y1), 0]], q.mesh) }); } }
          (g.cards ?? []).forEach((c, i) => { if (!c?.group || !shown(c.group)) return; c.group.updateWorldMatrix(true, true); let far = null; c.group.traverse((m) => { if (!m.isMesh || !shown(m) || (m.material?.opacity ?? 1) < 0.6) return; m.geometry.computeBoundingBox(); const { min, max } = m.geometry.boundingBox, z = (min.z + max.z) / 2, e = put([[min.x, min.y, z], [max.x, min.y, z], [min.x, max.y, z], [max.x, max.y, z]], m); far = far ? { left: Math.min(far.left, e.left), right: Math.min(far.right, e.right), top: Math.min(far.top, e.top), bar: Math.min(far.bar, e.bar) } : e; }); if (far) out.push({ what: `card ${i + 1}`, ...far }); });
        } return out;
      });
      for (const e of found) { const side = ['left', 'right', 'top', 'bar'].reduce((a, k) => (e[k] < e[a] ? k : a), 'left'), key = `step ${n} ${e.what}`, was = seen.get(key); if (!was || e[side] < was.px) seen.set(key, { px: e[side], side, t: +t.toFixed(1) }); }
    }
  }
  const all = [...seen].sort((a, c) => a[1].px - c[1].px); for (const [key, e] of all) if (e.px < 8) console.log(`${id} ${lang} ${size}  ${key}: ${e.px} px at the ${e.side}, ${e.t} s${e.px < 0 ? '  CUT' : ''}`);
  console.log(`${id} ${lang} ${size}: ${seen.size} bubbles and cards in ${looks} looks, worst ${all[0] ? `${all[0][1].px} px (${all[0][0]})` : 'none seen'}`); await p.context().close();
}
await b.close();
