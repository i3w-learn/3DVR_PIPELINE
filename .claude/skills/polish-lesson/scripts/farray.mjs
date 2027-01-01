// farray.mjs <viewer base> <ids,comma> [seconds into each step, default 2.5] : touch things the headset's pointer cannot reach (its ray ends at 40 m)
import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(path.join(process.cwd(), 'package.json'))('playwright-core');
const [base, ids, sec = '2.5'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const look = () => {
  const T = AFRAME.THREE, scene = document.querySelector('a-scene'), head = scene.camera; head.updateWorldMatrix(true, false); const eye = new T.Vector3().setFromMatrixPosition(head.matrixWorld), out = [];
  let n = 0; for (const el of document.querySelectorAll('.clickable')) { const o = el.object3D; if (!o) continue; let seen = true; for (let g = o; g; g = g.parent) if (!g.visible) seen = false; if (!seen) continue; const box = new T.Box3().setFromObject(o); if (box.isEmpty()) continue; n += 1;
    const c = box.getCenter(new T.Vector3()), dir = c.clone().sub(eye).normalize(), ray = new T.Raycaster(eye, dir, 0, 5000); ray.camera = head; let hit = null; try { hit = ray.intersectObject(o, true)[0]; } catch (e) { /* none */ } const d = hit ? hit.distance : box.distanceToPoint(eye);
    if (d > 38) out.push(`${el.id || el.dataset.touch || el.dataset.id || el.getAttribute('class')} ${d.toFixed(0)} m${hit ? '' : '?'}`); }
  return { n, out };
};
for (const id of ids.split(',')) { const c = await b.newContext({ viewport: { width: 700, height: 660 } }), p = await c.newPage(); try {
  await p.goto(`${base}?role=teacher&lesson=${id}&lang=hi`, { waitUntil: 'load', timeout: 90000 }); await p.waitForSelector('#vrview-cover button:not([disabled])', { timeout: 90000 }); await p.click('#vrview-cover button'); await p.waitForTimeout(2000);
  const where = async () => (await p.textContent('#position')).split('/').map(Number), [, many] = await where(), rows = []; let most = 0;
  for (let n = 1; n <= many; n += 1) { for (let g = 0; g < 9 && (await where())[0] < n; g += 1) { await p.evaluate(() => document.querySelector('[data-action="next"]').click()); await p.waitForTimeout(200); } await p.waitForTimeout(Number(sec) * 1000); const r = await p.evaluate(look); most = Math.max(most, r.n); if (r.out.length) rows.push(`${n}: ${r.out.join(', ')}`); }
  console.log(`${id} (${many} steps, up to ${most} touch things): ${rows.length ? 'FAR ' + rows.join(' | ') : 'all in reach'}`);
} catch (e) { console.log(`${id}: FAILED ${e.message.split('\n')[0]}`); } await c.close(); }
await b.close();
