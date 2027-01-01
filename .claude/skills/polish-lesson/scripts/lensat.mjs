// One step as a child in a headset sees it (one eye, round lens). From a worktree root: node lensat.mjs <viewer base> <out prefix> <lesson id> <component> "11:4,7;12:5" [lang hi]
import path from 'node:path'; import { createRequire } from 'node:module';
const require = createRequire(path.join(process.cwd(), 'package.json')); const { chromium } = require('playwright-core');
const [base, out, id, comp, when, lang = 'hi'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] }), c = await b.newContext({ viewport: { width: 1000, height: 940 } });
await c.addInitScript(() => { try { localStorage.setItem('vrview.eyes', '1'); localStorage.setItem('vrview.lens', '1'); localStorage.setItem('vrview.height', '1.2'); } catch (e) { /* none */ } });
const p = await c.newPage(); p.on('pageerror', (e) => console.log('page error:', e.message)); await p.goto(`${base}?role=teacher&lesson=${id}&lang=${lang}`, { waitUntil: 'load', timeout: 90000 }); await p.waitForSelector('#vrview-cover button:not([disabled])', { timeout: 90000 }); await p.click('#vrview-cover button'); await p.waitForTimeout(2500);
for (const part of when.split(';')) { const [n, ts] = part.split(':'), at = async () => Number((await p.textContent('#position')).split('/')[0]); for (let k = 0; k < 60 && (await at()) !== Number(n); k += 1) { await p.evaluate((d) => document.querySelector(`[data-action="${d}"]`).click(), (await at()) < Number(n) ? 'next' : 'back'); await p.waitForTimeout(250); }
  for (const t of ts.split(',')) { await p.waitForFunction(([k, n, t]) => { const q = document.querySelector(`[${k}]`)?.components[k]?.now; return q && q.i === n - 1 && q.t >= t; }, [comp, Number(n), Number(t)], { timeout: 40000 }); await p.screenshot({ path: `${out}-${n}-${t}.jpg`, type: 'jpeg', quality: 85 }); } }
await b.close(); console.log('done');
