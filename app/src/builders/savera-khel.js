/**
 * The small question in "Sight words" (savera.js): the little word is missing in its sentence; three that look alike stand on cards. The right one flies into
 * the gap; one that does not fit shakes its head and grows pale. Nobody has to play: the right card answers by itself. What is remembered, how a card is chosen,
 * bubble, sparkles and bells are those of the magic words (jadukhel.js). The words are printed as on the board. (khel: game.)
 */
import { Khel, fit, letters, write } from './jadukhel.js';
import { Likha } from './savera-takhti.js';
import { after, clamp01, during, mix, quiet, smooth } from './savera-stuff.js';

const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
const RISE = 0.7, INK = '#173f38', SIDE = 0.62, HIGH = 0.46, FLY = 0.55, A = new THREE.Vector3();
const round = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return new THREE.ShapeGeometry(s, 8); };

export class SaveraKhel extends Khel {
  /** `place()`: where the cards stand: { at: the middle [x, y, z] of the row, wide }; `gap()`: where the empty place on the board is. */
  constructor({ el, root, place, gap, chhapa, words }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.placed = place; this.gapAt = gap; this.paper.visible = false; this.chhapa = chhapa; this.words = words; this.build(); this.bubble.mesh.material.depthTest = false; this.bubble.mesh.renderOrder = 9;
  }
  build() {
    const board = round(SIDE, HIGH, 0.07), rim = round(SIDE + 0.05, HIGH + 0.05, 0.09), edge = round(SIDE + 0.018, HIGH + 0.018, 0.078), M = (color, o = {}) => new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false, transparent: true, depthTest: false, depthWrite: false, ...o });
    for (let i = 0; i < 3; i += 1) { const group = new THREE.Group(), glow = quiet(new THREE.Mesh(rim, M('#ffb01c'))), frame = quiet(new THREE.Mesh(edge, M('#8a6238'))), plate = quiet(new THREE.Mesh(board, M('#f3e8cc'))); glow.renderOrder = 7; frame.renderOrder = 8; plate.renderOrder = 9; group.add(glow, frame, plate); group.visible = false; this.root.add(group);
      const prints = Object.fromEntries(this.words.map((w) => { const l = new Likha(group, this.chhapa, w, 0.36); l.mesh.position.set(0, -0.10, 0.004); l.mesh.renderOrder = 10; l.mesh.material.depthTest = false; l.u.cream.value = new THREE.Color(INK); l.u.gold.value = new THREE.Color('#c25a08'); return [w, l]; })), card = { i, group, glow, frame, plate, prints, hands: [], warm: 0, over: new Set() }; card.hit = this.target(card); this.cards.push(card); }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'), open = () => this.open(card.i); box.setAttribute('geometry', { primitive: 'box', width: SIDE + 0.04, height: HIGH + 0.04, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) this.choose(card.i); }); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  get where() { const { at, wide } = this.placed(), P = this.place ??= { ask: [0, 0, 0] }; [P.x, P.y, P.z] = at; P.gap = wide / 2.86; P.size = (P.gap * 0.80) / SIDE; P.wide = wide; P.ask[0] = P.x; P.ask[1] = P.y + (HIGH / 2 + 0.10) * P.size; P.ask[2] = 0.92 * P.size; return P; }
  see(number, step, t, lang) { letters(lang); super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 0 }, lang); }
  mood(t) { if (!this.playing) return { ask: 0, glad: 0, no: 0, to: null }; const E = this.yours, W = this.right, X = this.wrong, on = this.cards.findIndex((c) => c.warm > 0.4); return { ask: during(t, E + 0.2, Math.min(W + 0.6, 1e6), 0.5), glad: W < Infinity ? during(t, W + 0.15, W + 3.4, 0.3, 0.7) : 0, no: X < Infinity ? during(t, X + 0.1, X + 1.2, 0.2, 0.3) : 0, to: on >= 0 ? this.at(on) : null }; }
  /** How far the word is missing on the board, 0 to 1. */
  gone(t) { return this.playing ? during(t, this.yours - 0.1, this.right < Infinity ? this.right + FLY + 0.5 : 1e6, 0.4, 0.2) : 0; }
  show(t, dt) {
    const P = this.where, W = this.right, own = this.playing && t > this.yours; this.fire.begin(); this.halo.begin(); this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, null, null, { x: P.ask[0], y: P.ask[1], z: P.z, size: P.ask[2] });
    if (this.playing && t > W) { const big = !this.won?.alone; A.set(...this.at(this.step.game.right)); A.z += 0.06; this.burst(t - W - 0.05, A, big ? 40 : 28, 0.4); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); } } this.fire.end(); this.halo.end();
  }
  drawBubble(text) { const { c, canvas, map } = this.bubble, W = canvas.width, H = canvas.height, most = Math.min(W - 60, ((this.where.wide * 0.98) / this.where.ask[2] / 1.6) * W), pad = 40; c.clearRect(0, 0, W, H); const set = fit(c, text, this.lang, most - pad * 2.4, H - pad * 2.6, 118, 1); if (!set) return; const w = Math.max(460, set.wide + pad * 2.4), h = set.step * set.lines.length + pad * 1.3, y = H - 24 - h; c.lineWidth = 12; c.strokeStyle = '#8a6238'; c.fillStyle = '#fbf3df'; c.lineJoin = 'round'; c.beginPath(); c.roundRect((W - w) / 2, y, w, h, 56); c.stroke(); c.fill(); write(c, set, W / 2, y + h / 2, INK); map.needsUpdate = true; }
  at(i) { const P = this.where; return [P.x + (i - 1) * P.gap, P.y, P.z]; }
  card(card, t, dt) {
    const { i, group, plate, frame, glow, prints } = card, P = this.where, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, rise = t ? clamp01((t - E - RISE - i * 0.13) / 0.5) : 0, up = t ? pop(t, E + RISE + i * 0.13, 0.5) : 0, sink = after(t, miss, 0.55), fly = mine ? smooth((t - W - 0.30) / FLY) : 0, leave = mine ? after(t, W + 0.30 + FLY, 0.2) : after(t, W, 0.45), big = mine ? during(t, W, W + 0.5, 0.15) : 0;
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); const [cx, cy, cz] = this.at(i), clear = Math.min(1, rise * 2.2) * (1 - leave) * mix(1, 0.42, sink); group.visible = clear > 0.01 && Boolean(game); const g = fly > 0 ? this.gapAt() : null, p = [cx, cy - 0.05 * sink, cz - 0.06 * sink + 0.04 * big], size = P.size * (0.5 + 0.5 * up) * (1 - 0.1 * sink) * (1 + 0.05 * card.warm + 0.07 * big);
    if (g) { group.position.set(mix(p[0], g.at[0], fly), mix(p[1], g.at[1], fly) + 0.05 * Math.sin(Math.PI * fly), mix(p[2], g.at[2], fly)); group.scale.setScalar(mix(size, g.em / 0.36, fly)); } else { group.position.set(...p); group.scale.setScalar(size); } group.rotation.set(0, 0, sink > 0 ? 0.12 * Math.sin((t - miss) * 11) * Math.exp(-(t - miss) * 2.2) : 0);
    if (card.hit.object3D) { card.hit.object3D.position.set(cx, cy, cz); card.hit.object3D.scale.setScalar(P.size); } if (!group.visible) return; const shell = clear * (1 - smooth(fly * 1.8)), shine = Math.max(card.warm, big); for (const m of [plate, frame]) m.material.opacity = shell; glow.visible = shine > 0.02; glow.material.opacity = shine * shell; for (const [w, l] of Object.entries(prints)) l.set({ clear: w === game.cards[i] ? clear : 0, lit: () => (fly > 0 ? 1 : 0.5 * card.warm) });
  }
  line(t) { const E = this.yours, W = this.right, game = this.game; if (!game || !this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: Math.min(W + 2.4, this.long - 0.15) }; const X = this.wrong; return t >= X && t < X + 2.4 ? { text: game.wrong, from: X + 0.1, to: X + 2.4 } : { text: game.ask, from: t >= X ? X + 2.4 : E + 0.6, to: Infinity }; }
  remove() { super.remove(); for (const c of this.cards) { for (const m of [c.plate, c.frame, c.glow]) { m.geometry.dispose(); m.material.dispose(); } for (const l of Object.values(c.prints)) l.remove(); } }
}
