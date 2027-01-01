/**
 * The questions of "This and that" (kinara.js; khel: game). After a thing was shown it shines once more, and two cards come: at the left, where THIS and THESE always stand, a hand that lies on a thing;
 * at the right, where THAT and THOSE always stand, a finger that points far out. Which word is it? The right card shines and hops; one that does not fit shakes its head kindly, grows pale, and the
 * question stays open. Nobody has to answer: after a good four seconds the right card lights by itself.
 *
 * ONE thing is remembered: which card was chosen in this step, and at which second. It is forgotten when the step changes or begins again; all the rest is a sum of the second of the step, so a pause
 * holds the game still. The pictures are photographs of the lesson itself (textures/kinara_cards.webp, taken by tools/build/kinara-cards.js); the words come from tools/build/thisthat.js and are
 * written, never spoken. Registers nothing.
 */
import { fit, letters, sheet, write } from './jadukhel.js';
import { after, clamp01, pop, smooth } from './kinara-stuff.js';

const CREAM = '#fff6e2', INK = '#3d2413', HUE = { this: '#d8431a', these: '#d8431a', that: '#1c62c4', those: '#1c62c4' }, CELL = { this: 0, that: 1, these: 2, those: 3 }, CW = 380, CH = 430;
/** In the picture 1280 wide: where the middle of each card is and how large; the question above. In a headset a little nearer together. */
export const SPOT = { card: { x: [136, 1146], y: 186, w: 190, h: 215, d: 2.3 }, ask: { x: 520, y: 42, w: 400, h: 54, d: 2.3 }, worn: { x: [112, 1206], close: [188, 1112], up: 34, y: 58, ask: -40, k: 1.55, wide: 1.28, d: 2.1 } };
/** Cards can be chosen this long after the spoken part, and after so much more the right one lights by itself. */
const OPEN = 0.75, WAIT = 4.5;
const round = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
export class Khel {
  constructor(el, set, plan) {
    this.el = el; this.set = set; this.plan = plan; this.picks = []; this.ready = false; const im = this.photos = new Image(); im.onload = im.onerror = () => { this.ready = true; this.drawn = ''; }; im.src = 'assets/textures/kinara_cards.webp';
    this.cards = [0, 1].map((k) => { const group = new THREE.Group(), gold = sheet(CW, CH, 1, CH / CW, 30), face = sheet(CW, CH, 1, CH / CW, 31); for (const m of [gold, face]) { m.mesh.material.depthTest = false; group.add(m.mesh); } gold.c.fillStyle = '#ffc62e'; round(gold.c, 2, 2, CW - 4, CH - 4, 46); gold.c.fill(); gold.map.needsUpdate = true; gold.mesh.scale.setScalar(1.085); gold.mesh.position.z = -0.001; group.visible = false; set.add(group);
      const hit = document.createElement('a-entity'), card = { group, gold, face, hit, over: new Set(), k, up: false }; hit.setAttribute('geometry', { primitive: 'plane', width: 1, height: CH / CW }); hit.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false, side: 'double' }); hit.classList.add('clickable'); hit.dataset.card = String(k);
      const only = () => { const m = hit.getObject3D('mesh'); if (!m || m.userData.only) return; const ray = m.raycast; m.raycast = (r, hits) => { if (card.up) ray.call(m, r, hits); }; m.userData.only = true; m.visible = m.castShadow = m.receiveShadow = false; }; hit.addEventListener('object3dset', only); hit.addEventListener('loaded', only);
      hit.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); hit.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); hit.addEventListener('click', () => this.choose(k)); el.appendChild(hit); return card; });
    this.ask = sheet(960, 128, 1, 128 / 960, 32); this.ask.mesh.material.depthTest = false; this.ask.mesh.visible = false; set.add(this.ask.mesh);
  }
  get done() { return this.ready; }
  choose(k) { const c = this.cards[k]; if (!c.up || this.right !== null || this.picks.some((p) => p.k === k)) return; this.picks.push({ k, at: this.t }); }
  /** First of all in a frame: the second in which this step's question was answered, or nothing. */
  answered(i, t) {
    if (i !== this.i || t < this.t - 0.25) this.picks = []; this.i = i; this.t = t; const s = this.plan.steps[i], a = s.ask; this.step = a ? { game: { right: a.cards.indexOf(a.right) } } : null; this.right = null; if (!a) return null;
    const open = s.long + OPEN, own = this.picks.find((p) => p.k === this.step.game.right)?.at ?? Infinity, by = Math.min(own, open + WAIT); this.right = t >= by ? by : null; return this.right;
  }
  #draw(a, lang) {
    const own = lang !== 'en' ? lang : null, face = own ? letters(own) : null, key = `${a.cards}|${a.right}|${lang}|${this.ready}|${face?.ready ?? 1}`; if (key === this.drawn) return; this.drawn = key;
    this.cards.forEach(({ face: { c, map } }, k) => { const word = a.cards[k], im = this.photos; c.clearRect(0, 0, CW, CH); c.fillStyle = CREAM; round(c, 2, 2, CW - 4, CH - 4, 42); c.fill(); c.save(); round(c, 18, 18, CW - 36, 246, 30); c.clip(); c.fillStyle = '#a9c6cf'; c.fillRect(18, 18, CW - 36, 246); if (im.naturalWidth) c.drawImage(im, CELL[word] * 344, 0, 344, 246, 18, 18, CW - 36, 246); c.restore(); const big = fit(c, word.toUpperCase(), 'en', CW - 50, 120, 92, 1); if (big) write(c, big, CW / 2, own ? 312 : 342, HUE[word]); if (own && face.ready) { const small = fit(c, this.plan.tongue[word][lang], lang, CW - 60, 84, 54, 1); if (small) write(c, small, CW / 2, 385, INK); } map.needsUpdate = true; });
    const { c, map } = this.ask; c.clearRect(0, 0, 960, 128); c.fillStyle = CREAM; round(c, 2, 2, 956, 124, 56); c.fill(); if (!own || face.ready) { const q = fit(c, a.say[lang] ?? a.say.en, lang, 880, 110, 74, 1); if (q) write(c, q, 480, 64, INK); } map.needsUpdate = true;
  }
  /** `V0`: the view: eye, lens and horizon. */
  show(t, lang, V0, worn) {
    const s = this.plan.steps[this.i], a = s.ask, from = s.long, g = a && t > from ? t - from : -1, off = a ? after(t, s.length - 0.55, 0.4) : 1; if (g < 0 || off >= 1) { for (const c of this.cards) { c.group.visible = c.up = false; } this.ask.mesh.visible = false; return; } this.#draw(a, lang); const W = SPOT.worn, sd = worn ? W.d : SPOT.card.d, unit = sd / V0.F, put = (m, x, y, k) => { const X = ((x - 640) * sd) / V0.F; m.position.set(V0.at[0] + X, V0.at[1] - ((y - V0.line) * sd) / V0.F, V0.at[2] - sd); m.rotation.set(0, worn ? Math.atan2(-X, sd) : 0, 0); m.scale.setScalar(Math.max(1e-4, k)); };
    const won = this.right !== null ? t - this.right : -1, R = this.step.game.right; for (const c of this.cards) {
      const mine = c.k === R, come = pop(clamp01((g - 0.08 - c.k * 0.12) / 0.42), 0, 1), no = this.picks.find((p) => p.k === c.k && !mine), n = no ? t - no.at : -1, pale = n > 0 ? smooth(n / 0.5) : 0, gone = !mine && won > 0 ? smooth(won / 0.35) : 0, hop = mine && won > 0 ? Math.abs(Math.sin(clamp01(won / 1.1) * Math.PI * 2)) * (1 - clamp01(won / 1.1)) : 0, warm = c.over.size && won < 0 && !no ? 1 : 0, k = come * (1 + 0.05 * warm + (mine && won > 0 ? 0.07 * smooth(won / 0.3) : 0) - 0.10 * pale) * (1 - gone) * (1 - off), y = (worn ? W.y - (V0.close ? W.up : 0) : SPOT.card.y) - 20 * hop + 8 * pale;
      c.group.visible = k > 0.02; c.up = g > OPEN && won < 0 && !no; put(c.group, (worn ? (V0.close ? W.close : W.x) : SPOT.card.x)[c.k], y, SPOT.card.w * unit * (worn ? W.k : 1) * k); c.group.rotation.z = n > 0 ? 0.10 * Math.sin(n * 15) * Math.exp(-n * 3.2) : 0; const shine = 1 - 0.50 * pale; c.face.mesh.material.opacity = 1 - gone; c.face.mesh.material.color.setRGB(shine, shine, shine + 0.03 * pale); c.gold.mesh.material.opacity = mine && won > 0 ? smooth(won / 0.2) : 0.55 * warm; c.gold.mesh.visible = c.gold.mesh.material.opacity > 0.01;
      const at = this.set.localToWorld(c.group.position.clone()); this.el.object3D.worldToLocal(at); c.hit.object3D.position.copy(at); c.hit.object3D.rotation.set(0, c.group.rotation.y + this.set.rotation.y, 0); c.hit.object3D.scale.setScalar(SPOT.card.w * unit * (worn ? W.k : 1));
    }
    const q = smooth(g / 0.3) * (1 - off) * (won > 0 ? 1 - smooth((won - 0.1) / 0.3) : 1); this.ask.mesh.visible = q > 0.02; put(this.ask.mesh, worn ? 640 : SPOT.ask.x, worn ? W.ask - (V0.close ? W.up : 0) : SPOT.ask.y, SPOT.ask.w * unit * (worn ? W.wide : 1)); this.ask.mesh.material.opacity = q;
  }
  remove() { for (const c of this.cards) { c.hit.remove(); c.group.removeFromParent(); for (const m of [c.gold, c.face]) { m.mesh.geometry.dispose(); m.mesh.material.dispose(); m.map.dispose(); } } this.ask.mesh.removeFromParent(); this.ask.mesh.geometry.dispose(); this.ask.mesh.material.dispose(); this.ask.map.dispose(); this.photos.onload = this.photos.onerror = null; }
}
