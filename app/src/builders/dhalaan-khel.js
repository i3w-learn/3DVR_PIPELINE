/**
 * The small question in "Naming words" (dhalaan.js): "Cow: what is it?", with three cards that show the signs of the girl's album: person, animal, place, thing.
 *
 * A card that does not fit only shakes its head, grows pale and steps back. Nobody has to play: the right card lights by itself. What is remembered, how a card
 * is chosen, the bubble, sparkles and bells are those of the magic words (jadukhel.js). Every sentence comes from tools/build/namingwords.js. (khel: game.)
 */
import { KIN, sign } from './dhalaan-album.js';
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { after, clamp01, during, mix, quiet, smooth } from './dhalaan-stuff.js';

const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
const RISE = 0.7, INK = '#4a2211', SIDE = 0.62, HIGH = 0.24, LABEL = 0.15, A = new THREE.Vector3();
/** Which part of the sheet (four in a row) shows what: [left, low, wide, high]. */
const cell = (i) => [i / 4, 0, 1 / 4, 1];
/** The four signs, each on the colour of its page. */
const signs = () => { const S = 384, H = 152, canvas = document.createElement('canvas'); canvas.width = S * 4; canvas.height = H; const c = canvas.getContext('2d'); KIN.forEach((k, i) => { c.fillStyle = k.hue; c.fillRect(i * S, 0, S, H); sign(c, i, (i + 0.5) * S, H * 0.5, H * 0.80, '#fff4dc', k.hue); }); const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.userData.ready = true; return map; };
/** A flat plate with round corners. */
const round = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); const g = new THREE.ShapeGeometry(s, 6), p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i += 1) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g; };

export class DhalaanKhel extends Khel {
  /** `place()`: where the cards stand: the middle [x, y, z] of the row before the child, and how wide it may be. */
  constructor({ el, root, place }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.placed = place; this.paper.visible = false; this.map = signs(); this.faceOn = new THREE.MeshBasicMaterial({ map: this.map, fog: false, toneMapped: false }); this.build(); this.bubble.mesh.material.depthTest = false; this.bubble.mesh.renderOrder = 9;
    for (const c of this.cards) for (const m of [c.plate, c.face, c.text.mesh, c.glow]) m.material.depthTest = false;
  }
  build() {
    const board = round(SIDE + 0.05, HIGH + LABEL + 0.075, 0.07), photo = round(SIDE - 0.01, HIGH, 0.05), rim = round(SIDE + 0.1, HIGH + LABEL + 0.125, 0.09), back = this.backOn = new THREE.MeshBasicMaterial({ color: '#fff6e0', fog: false, toneMapped: false, transparent: true });
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), plate = quiet(new THREE.Mesh(board, back.clone())), face = quiet(new THREE.Mesh(photo.clone(), this.faceOn.clone())), text = sheet(768, 186, SIDE, SIDE * 0.2422, 10), glow = quiet(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffb92a', fog: false, toneMapped: false, transparent: true, depthWrite: false })));
      face.material.transparent = true; face.userData.uv = face.geometry.getAttribute('uv').clone(); plate.position.y = -LABEL / 2; face.position.z = 0.006; text.mesh.position.set(0, -HIGH / 2 - LABEL / 2 - 0.004, 0.008); glow.position.set(0, -LABEL / 2, -0.008); plate.renderOrder = 8; face.renderOrder = 9; glow.renderOrder = 7; group.add(plate, face, text.mesh, glow); group.visible = false; this.root.add(group);
      const card = { i, group, plate, face, text, glow, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(card); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'), open = () => this.open(card.i); box.setAttribute('geometry', { primitive: 'box', width: SIDE + 0.04, height: HIGH + LABEL + 0.06, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) this.choose(card.i); }); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  /** Three cards in one straight row, flat to the child's eyes: the middle one, how far apart, how large. The question stands above them. */
get where() { const { at, wide } = this.placed(), gap = wide / 3, P = this.place ??= { ask: [0, 0, 0] }; [P.x, P.y, P.z] = at; P.gap = gap; P.size = Math.min(0.92, gap / (SIDE + 0.093)); P.wide = wide; P.ask[0] = P.x; P.ask[1] = P.y + (HIGH / 2 + 0.15) * P.size; P.ask[2] = 0.92; return P; }
  see(number, step, t, lang) { letters(lang); super.see(number, { ...step, length: (step.length - (step.tail ?? 0)) * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 0 }, lang); }
  /** What those in the room do about it: `ask` 0 to 1 while a card is to be chosen, `glad` after the right one, `no` just after one that does not fit; `to`: the card a pointer is on, or none. */
  mood(t) { if (!this.playing) return { ask: 0, glad: 0, no: 0, to: null }; const E = this.yours, W = this.right, X = this.wrong, on = this.cards.findIndex((c) => c.warm > 0.4); return { ask: during(t, E + 0.2, Math.min(W + 0.6, 1e6), 0.5), glad: W < Infinity ? during(t, W + 0.15, W + 3.4, 0.3, 0.7) : 0, no: X < Infinity ? during(t, X + 0.1, X + 1.2, 0.2, 0.3) : 0, to: on >= 0 ? this.at(on) : null }; }
  show(t, dt) {
    const P = this.where, W = this.right, own = this.playing && t > this.yours; this.fire.begin(); this.halo.begin(); this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); { const L = this.extra ? this.free?.place : null; this.talk(t, null, null, L ? { x: L[0], y: L[1], z: L[2], size: P.ask[2] } : { x: P.ask[0], y: P.ask[1], z: P.z, size: P.ask[2] }); } this.free?.fires(this);
    if (this.playing && t > W) { const big = !this.won?.alone; A.set(...this.at(this.step.game.right)); A.z += 0.08; this.burst(t - W - 0.05, A, big ? 40 : 30, 0.4); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); } } this.fire.end(); this.halo.end();
  }
  /** The question's plate: as wide as the column allows, no wider. */
  drawBubble(text) { const { c, canvas, map } = this.bubble, W = canvas.width, H = canvas.height, most = Math.min(W - 60, ((this.where.wide * 0.98) / this.where.ask[2] / 1.6) * W), pad = 40; c.clearRect(0, 0, W, H); const set = fit(c, text, this.lang, most - pad * 2.4, H - pad * 2.6, 128, 3); if (!set) return; const w = Math.max(460, set.wide + pad * 2.4), h = set.step * set.lines.length + pad * 1.5, y = H - 24 - h; c.lineWidth = 13; c.strokeStyle = '#e79a2b'; c.fillStyle = '#fffaf0'; c.lineJoin = 'round'; c.beginPath(); c.roundRect((W - w) / 2, y, w, h, 60); c.stroke(); c.fill(); write(c, set, W / 2, y + h / 2, INK); map.needsUpdate = true; }
  at(i) { const P = this.where; return [P.x + (i - 1) * P.gap, P.y, P.z]; }

  card(card, t, dt) {
    const { i, group, plate, glow, face, text } = card, P = this.where, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, f = game?.cards?.[i] ?? 0;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, rise = t ? clamp01((t - E - RISE - i * 0.13) / 0.5) : 0, up = t ? pop(t, E + RISE + i * 0.13, 0.5) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.3, 0.5) : after(t, W, 0.45), big = mine ? during(t, W, W + 1.7, 0.2) : 0;
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); const [cx, cy, cz] = this.at(i), clear = Math.min(1, rise * 2.2) * (1 - leave) * mix(1, 0.42, sink); group.visible = clear > 0.01; const x = cx, y = cy - 0.05 * sink + 0.02 * big + 0.006 * Math.sin(this.last * 1.6 + i * 1.3), z = cz - 0.06 * sink + 0.04 * big;
    // One that does not fit shakes its head, kindly, and grows pale.
    group.position.set(x, y, z); group.rotation.set(0, sink > 0 ? 0.4 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0, 0); group.scale.setScalar(P.size * (0.5 + 0.5 * up) * (1 - 0.1 * sink) * (1 + 0.05 * card.warm + 0.07 * big));
    if (card.hit.object3D) { card.hit.object3D.position.set(x, y - LABEL * 0.5 * P.size, z); card.hit.object3D.scale.setScalar(P.size); }
    if (!group.visible || !game) return; for (const m of [plate, face, text.mesh]) m.material.opacity = clear; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * (1 - leave);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv, [a, b, w, h] = cell(f); for (let k = 0; k < uv.count; k += 1) uv.setXY(k, a + w * was.getX(k), b + h * was.getY(k)); uv.needsUpdate = true; }
    const word = this.game.names[f], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 40, canvas.height - 10, s, 1), least = Math.min(...game.cards.map((q) => (one(this.game.names[q], 170)?.step ?? 170) / (ink ? 1.34 : 1.16))), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }
  /** Which line is up at second `t`. */
  line(t) { if (this.extra) return this.extra; const E = this.yours, W = this.right, game = this.game; if (!game || !this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: Math.min(W + 3.2, this.long - 0.15) }; const X = this.wrong; return t >= X && t < X + 2.4 ? { text: game.wrong, from: X + 0.1, to: X + 2.4 } : { text: game.ask, from: t >= X ? X + 2.4 : E + 0.6, to: Infinity }; }
  remove() { super.remove(); this.faceOn.dispose(); this.backOn.dispose(); this.map.dispose(); for (const c of this.cards) for (const m of [c.plate, c.face, c.glow]) { m.geometry.dispose(); m.material.dispose(); } }
}
