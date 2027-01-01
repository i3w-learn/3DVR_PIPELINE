/**
 * The game of "Save water" (boond.js): after four of the acts one small thing is asked and three cards come up on the calm side of the yard, a picture and one
 * short word each, so a child who cannot read can play. The right one lets the glass of the house shine and its water rise by one mark. A card that does not
 * fit only shakes its head, grows pale and steps back. Nobody has to play: the right card lights by itself.
 *
 * It is the game of the magic words (jadukhel.js: what is remembered, how a card is chosen, the bubble, sparkles, bells). The pictures are one sheet
 * (textures/boond_cards.webp, painted by tools/build/boond-cards.js). Every sentence comes from GAME in tools/build/savewater.js; none is spoken.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { after, clamp01, during, mix, picture, quiet, smooth } from './boond-stuff.js';

const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
const DEEP = -1.9, ROW = 0.90, OVER = 1.23, RISE = 0.7, INK = '#12324f', SIDE = 0.58, HIGH = 0.5, LABEL = 0.17, A = new THREE.Vector3();
/** The sheet: four across, three down, in this order (tools/build/boond-cards.js). */
export const CARDS = ['water', 'soap', 'broom', 'paper', 'shoe', 'close', 'open', 'go', 'green', 'blue', 'floor'];
const cell = (n) => [(n % 4) / 4 + 0.001, 1 - (Math.floor(n / 4) + 1) / 3 + 0.001, 0.248, 1 / 3 - 0.002];
const round = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); const g = new THREE.ShapeGeometry(s, 8), p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i += 1) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g; };

export class BoondKhel extends Khel {
  /** `column()`: from where to where the calm column at the left goes; `part`: 'game' or 'game2', which question of a step this one asks. */
  constructor({ el, root, column, part = 'game', map }) { super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); Object.assign(this, { column, part }); this.paper.visible = false; this.map = map; this.faceOn = new THREE.MeshBasicMaterial({ map, fog: false, toneMapped: false, transparent: true }); this.build(); this.bubble.mesh.material.depthTest = false; this.bubble.mesh.renderOrder = 9; }
  static map() { return picture('boond_cards.webp'); }
  build() {
    const board = round(SIDE + 0.05, HIGH + LABEL + 0.075, 0.07), photo = round(SIDE - 0.01, HIGH, 0.05), rim = round(SIDE + 0.1, HIGH + LABEL + 0.125, 0.09), plain = (color, more = {}) => new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false, transparent: true, depthTest: false, depthWrite: false, ...more });
    for (let i = 0; i < 3; i += 1) { const group = new THREE.Group(), plate = quiet(new THREE.Mesh(board, plain('#fff9ea'))), face = quiet(new THREE.Mesh(photo.clone(), this.faceOn.clone())), text = sheet(768, 224, SIDE, SIDE * 0.2917, 10), glow = quiet(new THREE.Mesh(rim, plain('#ffb92a'))); face.material.depthTest = false; text.mesh.material.depthTest = false; face.userData.uv = face.geometry.getAttribute('uv').clone(); plate.position.y = -LABEL / 2; face.position.z = 0.006; text.mesh.position.set(0, -HIGH / 2 - LABEL / 2 - 0.004, 0.008); glow.position.set(0, -LABEL / 2, -0.008); plate.renderOrder = 8; face.renderOrder = 9; glow.renderOrder = 7; group.add(plate, face, text.mesh, glow); group.visible = false; this.root.add(group); const card = { i, group, plate, face, text, glow, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(card); this.cards.push(card); }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const el = document.createElement('a-entity'), open = () => this.open(card.i); el.setAttribute('geometry', { primitive: 'box', width: SIDE + 0.04, height: HIGH + LABEL + 0.06, depth: 0.05 }); el.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); el.classList.add('clickable'); el.dataset.card = card.i; el.dataset.part = this.part;
    const only = () => { const mesh = el.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = mesh.receiveShadow = false; mesh.visible = false; };
    el.addEventListener('object3dset', only); el.addEventListener('loaded', only); el.addEventListener('click', () => { if (open()) this.choose(card.i); }); el.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); el.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(el); return el;
  }
  /** Three cards in one straight row, flat to the child's eyes, in the column; the question stands above them. */
  get where() { const [a, b] = this.column(), gap = (b - a) / 3, P = this.place ??= { ask: [0, 0, 0] }; P.x = (a + b) / 2; P.y = ROW; P.z = DEEP; P.gap = gap; P.size = Math.min(0.98, gap / (SIDE + 0.09)); P.wide = b - a; P.ask[0] = P.x; P.ask[1] = OVER; P.ask[2] = 0.8; return P; }
  see(number, step, t, lang) { letters(lang); const g = step[this.part]; super.see(number, { game: g, length: (g?.until ?? step.length) * 1000 }, t, { yours: g?.from ?? 0 }, lang); }
  /** What everybody does about it: `ask` while a card is to be chosen, `glad` after the right one, `no` just after one that does not fit; `rise`: one mark more in the glass. */
  mood(t) { if (!this.playing) return { ask: 0, glad: 0, no: 0, rise: 0 }; const E = this.yours, W = this.right, X = this.wrong; return { ask: during(t, E + 0.2, Math.min(W + 0.6, 1e6), 0.5), glad: W < Infinity ? during(t, W + 0.15, W + 3.4, 0.3, 0.7) : 0, no: X < Infinity ? during(t, X + 0.1, X + 1.2, 0.2, 0.3) : 0, rise: W < Infinity ? smooth((t - W - 0.3) / 1.2) : 0 }; }
  /** `gauge`: the glass, in the room: sparkles there too. */
  show(t, dt, gauge) {
    const P = this.where; this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours; this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, null, null, { x: P.ask[0], y: P.ask[1], z: P.z, size: P.ask[2] });
    if (this.playing && t > W) { const big = !this.won?.alone; A.set(...this.at(this.step.game.right)); A.z += 0.08; this.burst(t - W - 0.05, A, big ? 40 : 30, 0.4); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); } if (gauge) this.burst(t - W - 0.7, gauge, 20, 0.28); } this.fire.end(); this.halo.end();
  }
  drawBubble(text) { const { c, canvas, map } = this.bubble, W = canvas.width, H = canvas.height, most = Math.min(W - 60, ((this.where.wide * 1.04) / this.where.ask[2] / 1.6) * W), pad = 40; c.clearRect(0, 0, W, H); const set = fit(c, text, this.lang, most - pad * 2.4, H - pad * 2.6, 128, 3); if (!set) return; const w = Math.max(460, set.wide + pad * 2.4), h = set.step * set.lines.length + pad * 1.5, y = H - 24 - h; c.lineWidth = 13; c.strokeStyle = '#2f8fc0'; c.fillStyle = '#fffdf5'; c.lineJoin = 'round'; c.beginPath(); c.roundRect((W - w) / 2, y, w, h, 60); c.stroke(); c.fill(); write(c, set, W / 2, y + h / 2, INK); map.needsUpdate = true; }
  at(i) { const P = this.where; return [P.x + (i - 1) * P.gap, P.y, P.z]; }
  card(card, t, dt) {
    const { i, group, plate, glow, face, text } = card, P = this.where, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, f = game?.cards?.[i] ?? 0, miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, rise = t ? clamp01((t - E - RISE - i * 0.13) / 0.5) : 0, up = t ? pop(t, E + RISE + i * 0.13, 0.5) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.3, 0.5) : after(t, W, 0.45), big = mine ? during(t, W, W + 1.7, 0.2) : 0;
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); const [cx, cy, cz] = this.at(i), clear = Math.min(1, rise * 2.2) * (1 - leave) * mix(1, 0.42, sink); group.visible = clear > 0.01; const x = cx, y = cy - 0.05 * sink + 0.02 * big + 0.006 * Math.sin(this.last * 1.6 + i * 1.3), z = cz - 0.06 * sink + 0.04 * big;
    group.position.set(x, y, z); group.rotation.set(0, sink > 0 ? 0.4 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0, 0); group.scale.setScalar(P.size * (0.5 + 0.5 * up) * (1 - 0.1 * sink) * (1 + 0.05 * card.warm + 0.07 * big)); if (card.hit.object3D) { card.hit.object3D.position.set(x, y - LABEL * 0.5 * P.size, z); card.hit.object3D.scale.setScalar(P.size); } if (!group.visible || !game) return;
    for (const m of [plate, face, text.mesh]) m.material.opacity = clear; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * (1 - leave); if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv, [a, b, w, h] = cell(f); for (let k = 0; k < uv.count; k += 1) uv.setXY(k, a + w * was.getX(k), b + h * was.getY(k)); uv.needsUpdate = true; }
    const word = this.game.names[f], says = `${this.lang}|${word}`, ink = letters(this.lang); if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 40, canvas.height - 10, s, 1), least = Math.min(...game.cards.map((q) => (one(this.game.names[q], 186)?.step ?? 186) / (ink ? 1.34 : 1.16))), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }
  /** Which line is up at second `t`. */
  line(t) { const E = this.yours, W = this.right, game = this.game; if (!game || !this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: Math.min(W + 2.8, this.long - 0.15) }; const X = this.wrong; return t >= X && t < X + 2.4 ? { text: game.wrong, from: X + 0.1, to: X + 2.4 } : { text: game.ask, from: t >= X ? X + 2.4 : E + 0.6, to: Infinity }; }
  remove() { super.remove(); this.faceOn.dispose(); for (const c of this.cards) for (const m of [c.plate, c.face, c.glow]) { m.geometry.dispose(); m.material.dispose(); } }
}
