// How far from the child's eyes things stand in the headset view, step by step, read from the real depth of the picture.
// From a worktree root: node distance.mjs <viewer base> <out.json> <lesson id,lesson id,...> [seconds into each step, default 1.8,4.5]
// Prints per step: near = nearest thing in the lens (0.3 % of the picture is nearer), mid = the nearer quarter of the middle 30 x 30 degrees (the taught thing), under75 = share of the picture nearer than 0.75 m, cards = metres to the cards.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const require = createRequire(path.join(process.cwd(), 'package.json')); const { chromium } = require('playwright-core');
const [base, out, ids, secs = '1.8,4.5'] = process.argv.slice(2), at = secs.split(',').map(Number), all = {};
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const look = () => {
  const T = AFRAME.THREE, scene = document.querySelector('a-scene'), r = scene.renderer, W = 96, H = 90, k = window.distanceKit ??= (() => {
    const rt = new T.WebGLRenderTarget(W, H); rt.depthTexture = new T.DepthTexture(W, H, T.UnsignedIntType); const flat = new T.WebGLRenderTarget(W, H, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    const m = new T.ShaderMaterial({ uniforms: { d: { value: rt.depthTexture } }, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u; uniform sampler2D d; void main(){gl_FragColor=vec4(texture2D(d,u).x,0.,0.,1.);}', depthTest: false, depthWrite: false, toneMapped: false });
    const s = new T.Scene(); const q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); return { rt, flat, s, c: new T.Camera(), cam: new T.PerspectiveCamera(90, W / H, 0.05, 200), buf: new Float32Array(W * H * 4) }; })();
  const head = scene.camera; head.updateWorldMatrix(true, false); head.matrixWorld.decompose(k.cam.position, k.cam.quaternion, new T.Vector3()); k.cam.updateMatrixWorld(); const old = r.getRenderTarget(), pr = r.xr.isPresenting, en = r.xr.enabled; r.xr.enabled = false; const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
  try { r.setRenderTarget(k.rt); r.clear(); r.render(scene.object3D, k.cam); r.setRenderTarget(k.flat); r.render(k.s, k.c); r.readRenderTargetPixels(k.flat, 0, 0, W, H, k.buf); } finally { r.setRenderTarget(old); r.xr.enabled = en; r.shadowMap.autoUpdate = sh; }
  const n = 0.05, f = 200, all = [], mid = [], tan = Math.tan(Math.PI / 4); let close = 0;
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const z = k.buf[(y * W + x) * 4], d = (n * f) / (f - z * (f - n)), a = ((x + 0.5) / W * 2 - 1) * tan * W / H, e = ((y + 0.5) / H * 2 - 1) * tan; if (Math.hypot(a, e) > 1.0) continue; const m = d * Math.hypot(1, a, e); all.push(m); if (m < 0.75) close += 1; if (Math.abs(a) < 0.268 && e < 0.176 && e > -0.364) mid.push(m); }
  all.sort((p, q) => p - q); mid.sort((p, q) => p - q); const eye = k.cam.position, v = new T.Vector3(), cards = [...document.querySelectorAll('[data-card]')].filter((c) => { let o = c.object3D; for (let g = o; g; g = g.parent) if (!g.visible) return false; return true; }).map((c) => c.object3D.getWorldPosition(v).distanceTo(eye));
  const R = (q) => Math.round(q * 100) / 100; return { near: R(all[Math.floor(all.length * 0.003)]), mid: R(mid[Math.floor(mid.length / 4)]), half: R(mid[Math.floor(mid.length / 2)]), p10: R(mid[Math.floor(mid.length / 10)]), under75: R(close / all.length * 100), cards: cards.map(R) };
};
for (const id of ids.split(',')) {
  const c = await b.newContext({ viewport: { width: 1000, height: 940 } }); await c.addInitScript(() => { try { localStorage.setItem('vrview.eyes', '1'); localStorage.setItem('vrview.lens', '1'); localStorage.setItem('vrview.height', '1.2'); } catch (e) { /* none */ } });
  const p = await c.newPage(); try {
    await p.goto(`${base}?role=teacher&lesson=${id}&lang=hi`, { waitUntil: 'load', timeout: 90000 }); await p.waitForSelector('#vrview-cover button:not([disabled])', { timeout: 90000 }); await p.click('#vrview-cover button'); await p.waitForTimeout(2500);
    const where = async () => (await p.textContent('#position')).split('/').map(Number), [, many] = await where(), rows = [];
    for (let n = 1; n <= many; n += 1) { for (let g = 0; g < 9 && (await where())[0] < n; g += 1) { await p.evaluate(() => document.querySelector('[data-action="next"]').click()); await p.waitForTimeout(200); } let last = 0; for (const t of at) { await p.waitForTimeout((t - last) * 1000); last = t; const [now] = await where(); if (now !== n) break; rows.push({ n, t, ...(await p.evaluate(look)) }); } }
    all[id] = rows; const near = Math.min(...rows.map((q) => q.near)), mids = rows.map((q) => q.p10), bad = rows.filter((q) => q.under75 > 0.5 || q.p10 < 1 || q.p10 > 3);
    console.log(`${id}: nearest ${near} m | taught thing ${Math.min(...mids)} to ${Math.max(...mids)} m${bad.length ? ' | LOOK: ' + bad.map((q) => `${q.n}@${q.t}s mid ${q.p10}-${q.mid} near ${q.near} (${q.under75}%)`).join('; ') : ''}`);
  } catch (e) { console.log(`${id}: FAILED ${e.message.split('\n')[0]}`); } await c.close(); fs.writeFileSync(out, JSON.stringify(all));
}
await b.close();
