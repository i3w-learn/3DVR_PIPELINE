/**
 * The small question in "Picture talk: the park" (upvan.js): after the swing, the seesaw, the fountain, the dog and the kite the child is asked to find that thing
 * among three pictures of the park's own things (textures/upvan_cards.webp, taken in this park). The right card shines, and the thing itself shines out in the park;
 * one that does not fit shakes its head and grows pale. Nobody has to play: the right card answers by itself. What is remembered, how a card is chosen, bubble,
 * sparkles and bells are those of the magic words (jadukhel.js). Every sentence comes from tools/build/parktalk.js. (khel: game.) Registers nothing.
 */
import { Khel, fit, letters, write } from './jadukhel.js';
import { after, clamp01, during, mix } from './upvan-stuff.js';
import { picture } from './upvan-vstuff.js';

/** Where each picture lies on the sheet: four in a row, two rows. */
const SHEET = ['swing', 'slide', 'seesaw', 'fountain', 'icecream', 'dog', 'gardener', 'kite'];
const pop = (t, from, over = 0.5) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
const RISE = 0.7, W = 0.724, H = 0.543, INK = '#4a2211', A = new THREE.Vector3(), still = (m, order) => { m.userData.castShadow = m.userData.receiveShadow = false; m.renderOrder = order; return m; };
const round = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return new THREE.ShapeGeometry(s, 7); };
/** Flat screen: one column at the right, clear of the thing and of the caption bar. Glasses: one low row before the child. */
const FLAT = { z: -1.6, top: 2.062, step: 0.597, size: 1 }, LENS = { z: -1.40, y: 0.43, step: 0.575, size: 0.72 };

export class UpvanKhel extends Khel {
  constructor({ el, root }) { super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false; this.map = picture('upvan_cards.webp'); this.build(); this.bubble.mesh.renderOrder = 30; this.bubble.mesh.material.depthTest = false; for (const s of [this.fire, this.halo]) { s.mesh.material.depthTest = false; s.mesh.renderOrder = 29; } this.halo.mesh.renderOrder = 19; }
  build() {
    const M = (o) => new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, transparent: true, depthTest: false, depthWrite: false, ...o }), rim = round(W + 0.060, H + 0.060, 0.075), edge = round(W + 0.030, H + 0.030, 0.062);
    for (let i = 0; i < 3; i += 1) { const group = new THREE.Group(), glow = still(new THREE.Mesh(rim, M({ color: '#ffb01c' })), 20), frame = still(new THREE.Mesh(edge, M({ color: '#fff3d8' })), 21), face = round(W, H, 0.05), plate = still(new THREE.Mesh(face, M({ map: this.map })), 22), pale = still(new THREE.Mesh(edge, M({ color: '#cfc8b8', opacity: 0 })), 23); group.add(glow, frame, plate, pale); group.visible = false; this.root.add(group); const card = { i, group, glow, frame, plate, pale, hands: [], warm: 0, over: new Set(), says: '' }; card.hit = this.target(card); this.cards.push(card); }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'), open = () => this.open(card.i); box.setAttribute('geometry', { primitive: 'box', width: W + 0.03, height: H + 0.03, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) this.choose(card.i); }); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  see(number, step, t, lang) { letters(lang); super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 1e9 }, lang); }
  /** Has the turn of the child come? Then the word makes room. */
  turn(t) { return this.playing && t > this.yours - 0.1 ? 1 : 0; }
  /** How glad all are about the right answer. */
  glad(t) { return this.playing && t > this.right ? during(t, this.right + 0.05, this.right + 4.2, 1.35, 1.9) : 0; }
  at(i) { const o = this.worn ? LENS : FLAT; return this.worn ? [(i - 1) * o.step, o.y, o.z] : [2.387 * this.q - 0.48, o.top - i * o.step, o.z]; }
  show(t, dt, { worn, narrow }) {
    this.worn = worn; this.q = narrow; const own = this.playing && t > this.yours, R = this.right; this.fire.begin(); this.halo.begin(); for (const c of this.cards) this.card(c, own ? t : 0, dt); this.talk(t, null, null, worn ? { x: this.step?.game?.cards[this.step.game.right] === 'kite' ? -1.02 : -0.62, y: 2.17, z: -2.3, size: 1.40 } : { x: -1.20 * narrow, y: 1.90, z: -1.6, size: 1.12 * Math.min(1, narrow * 1.05) });
    if (this.playing && t > R) { const big = !this.won?.alone; A.set(...this.at(this.step.game.right)); A.z += 0.05; this.burst(t - R - 0.05, A, big ? 40 : 26, 0.40); if (!this.rang) { this.rang = true; if (t - R < 0.5) this.chime(A, big); } } this.fire.end(); this.halo.end();
  }
  drawBubble(text) { const { c, canvas, map } = this.bubble, w0 = canvas.width, h0 = canvas.height, pad = 40; c.clearRect(0, 0, w0, h0); const set = fit(c, text, this.lang, w0 - 210, h0 - pad * 2.6, 132, 2); if (!set) return; const w = Math.max(460, set.wide + pad * 2.4), h = set.step * set.lines.length + pad * 1.3, y = (h0 - h) / 2; c.lineWidth = 12; c.strokeStyle = '#e79a2b'; c.fillStyle = '#fff8e6'; c.lineJoin = 'round'; c.beginPath(); c.roundRect((w0 - w) / 2, y, w, h, 56); c.stroke(); c.fill(); write(c, set, w0 / 2, y + h / 2, INK); map.needsUpdate = true; }
  card(card, t, dt) {
    const { i, group, glow, frame, plate, pale } = card, E = this.yours, R = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, up = t ? pop(t, E + RISE + i * 0.13) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, R + 2.6, 0.6) : after(t, R + 0.1, 0.5), big = mine ? during(t, R, R + 2.9, 0.18, 0.5) : 0, clear = clamp01(up * 2) * (1 - leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = clear > 0.01 && Boolean(game); const [x, y, z] = this.at(i), S = this.worn ? LENS.size : FLAT.size; if (card.hit.object3D) { card.hit.object3D.position.set(x, y, z); card.hit.object3D.scale.setScalar(S); } if (!group.visible) return;
    const name = game.cards[i]; if (card.says !== name) { card.says = name; const n = SHEET.indexOf(name), u0 = (n % 4) / 4, v0 = n < 4 ? 0.5 : 0, p = plate.geometry.getAttribute('position'), uv = plate.geometry.getAttribute('uv'); for (let k = 0; k < p.count; k += 1) uv.setXY(k, u0 + 0.25 * mix(0.006, 0.994, p.getX(k) / W + 0.5), v0 + 0.5 * mix(0.006, 0.994, p.getY(k) / H + 0.5)); uv.needsUpdate = true; }
    group.position.set(x, y, z + 0.02 * big); group.scale.setScalar(S * (0.55 + 0.45 * up) * (1 - 0.06 * sink) * (1 + 0.02 * card.warm + 0.03 * big)); group.rotation.set(0, sink > 0 ? 0.35 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0, 0); const shine = Math.max(card.warm, big); for (const m of [frame, plate]) m.material.opacity = clear; glow.visible = shine > 0.02; glow.material.opacity = shine * clear; pale.visible = sink > 0.01; pale.material.opacity = 0.58 * sink * clear; if (big > 0.02) this.halo.add(x, y, z - 0.03, 1.5 * W, 1.6 * H, '#ffb02e', 0.5 * big);
  }
  line(t) { const E = this.yours, R = this.right, G = this.game; if (!G || !this.playing) return null; if (t >= R) return { text: G.yes, from: R + 0.12, to: Math.min(R + 3.2, this.long - 0.3) }; const X = this.wrong; return t >= X && t < X + 2.2 ? { text: G.wrong, from: X + 0.1, to: X + 2.2 } : { text: G.ask, from: t >= X ? X + 2.2 : E + 0.25, to: Infinity }; }
  remove() { super.remove(); for (const c of this.cards) for (const m of [c.glow, c.frame, c.plate, c.pale]) { m.geometry.dispose(); m.material.dispose(); } this.map.dispose(); }
}
