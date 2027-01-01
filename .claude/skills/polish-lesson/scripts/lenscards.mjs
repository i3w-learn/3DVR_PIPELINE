// Every round of answer cards of a lesson, as a child in a headset sees it (one eye, round lens). Run from a worktree root:
//   node lenscards.mjs <viewer base, e.g. http://localhost:4994/app/> <out.jpg> <lesson id> [lang en] [eye height 1.2] [seat back, as in headset-seat.js]
// Prints for every card how far its corners are from the middle of the lens (1 = the rim). More than 0.97 is cut: a child in a headset cannot answer.
import path from 'node:path'; import { createRequire } from 'node:module';
const require = createRequire(path.join(process.cwd(), 'package.json')); const { chromium } = require('playwright-core'); const sharp = require('sharp');
const [base, out, id, lang = 'en', height = '1.2', back] = process.argv.slice(2); const W = 1000, H = 940, T48 = Math.tan(48 * Math.PI / 180), f = Math.min(W / 2 / T48, H / 2 - 46), clip = { x: Math.round(W / 2 - f * T48), y: Math.round(H / 2 - f), width: Math.round(2 * f * T48), height: Math.round(2 * f) }, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] }), c = await b.newContext({ viewport: { width: W, height: H } });
await c.addInitScript((h) => { try { localStorage.setItem('vrview.eyes', '1'); localStorage.setItem('vrview.lens', '1'); localStorage.setItem('vrview.height', h); } catch (e) { /* none */ } }, height);
const p = await c.newPage(); p.on('pageerror', (e) => console.log('page error:', e.message)); await p.goto(`${base}?role=teacher&lesson=${id}&lang=${lang}`, { waitUntil: 'load', timeout: 90000 }); await p.waitForSelector('#vrview-cover button:not([disabled])', { timeout: 90000 }); await p.click('#vrview-cover button'); await sleep(2500);
if (back !== undefined) await p.evaluate((q) => document.querySelector('#rig').setAttribute('viewer-rig', 'back', q), Number(back));
const see = () => p.evaluate(() => {
  let game = null; for (const el of document.querySelectorAll('a-scene *')) for (const k of Object.values(el.components ?? {})) { const g = [k.game, k.khel, k].find((q) => Array.isArray(q?.cards) && q.cards.some((r) => r?.hit && r?.group)); if (g) game = g; }
  const [n, all] = document.querySelector('#position').textContent.split('/').map(Number), T = AFRAME.THREE, scene = document.querySelector('a-scene'), eye = new T.Vector3(), q = new T.Quaternion(); scene.camera.updateWorldMatrix(true, false); scene.camera.matrixWorld.decompose(eye, q, new T.Vector3()); q.invert(); const t48 = Math.tan(48 * Math.PI / 180);
  const cards = (game?.cards ?? []).map((r) => { if (!r.group?.visible) return null; let far = 0; r.group.updateWorldMatrix(true, true); r.group.traverse((m) => { if (!m.isMesh || !m.visible || m.material?.opacity < 0.5) return; m.geometry.computeBoundingBox(); const { min, max } = m.geometry.boundingBox; for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) { const v = new T.Vector3(x, y, (min.z + max.z) / 2).applyMatrix4(m.matrixWorld).sub(eye).applyQuaternion(q); far = Math.max(far, Math.hypot(v.x / -v.z / t48, v.y / -v.z)); } }); return +far.toFixed(2); });
  return { n, all, any: !!game, cards, up: cards.length > 0 && cards.every((r) => r !== null) };
});
const tiles = []; let s = await see(); if (!s.any) for (let k = 0; k < 20 && !s.any; k += 1) { await sleep(500); s = await see(); }
for (let n = 1; n <= s.all; n += 1) {
  for (let k = 0; k < 30 && (s = await see()).n < n; k += 1) { await p.evaluate(() => document.querySelector('[data-action="next"]').click()); await sleep(300); }
  const from = Date.now(); let got = false; while (Date.now() - from < 45000) { s = await see(); if (s.n !== n) break; if (s.up) { got = true; break; } await sleep(200); } if (!got) continue;
  await sleep(900); s = await see(); const shot = await p.screenshot({ type: 'jpeg', quality: 80, clip }); if (s.n !== n) continue; console.log(`${id} step ${n}: ${s.cards.map((r) => (r > 0.97 ? `${r} CUT` : r)).join('  ')}`);
  const label = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${clip.width}" height="44"><rect width="100%" height="100%" fill="#111"/><text x="12" y="30" font-family="Helvetica" font-size="26" fill="#fff">${id.replace(/^\w+-\w+-/, '')} · step ${n} · eye ${height} m · ${s.cards.join(' ')}</text></svg>`);
  tiles.push(await sharp({ create: { width: clip.width, height: clip.height + 44, channels: 3, background: '#111' } }).composite([{ input: label, left: 0, top: 0 }, { input: shot, left: 0, top: 44 }]).jpeg({ quality: 82 }).toBuffer());
}
if (tiles.length) { const wide = await sharp({ create: { width: clip.width * tiles.length, height: clip.height + 44, channels: 3, background: '#111' } }).composite(tiles.map((input, i) => ({ input, left: i * clip.width, top: 0 }))).jpeg({ quality: 88 }).toBuffer(); await sharp(wide).resize({ width: Math.min(3000, 500 * tiles.length) }).jpeg({ quality: 82 }).toFile(out); } else console.log(`${id}: no cards seen`);
await b.close();
