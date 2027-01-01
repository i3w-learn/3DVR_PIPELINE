/**
 * The small question after each sentence of "Simple sentences" (baoli.js): three cards stand on the low wall, and one of them finishes, names or shows what was just read.
 *
 * A card that does not fit shakes its head kindly, grows pale and steps back; the game stays open. Nobody has to play: the right card lights by itself before the step ends.
 * What is remembered and how a card is chosen, sparkles and bells are those of the magic words (jadukhel.js). Every word comes from tools/build/sentences.js; the three
 * pictures are photographs of the lesson itself (tools/build/baoli-cards.js). (khel: game.)
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { pen, wideOf } from './baoli-akshar.js';
import { after, clamp01, during, mix, picture, pop, quiet, smooth } from './baoli-stuff.js';

const WIDE = 0.585, HIGH = 0.415, STEP = 0.625, Z = -1.45, LOW = 0.625, INK = '#3c2314', A = new THREE.Vector3(), SOON = 0.55;
/** A flat plate with round corners; its picture from `a` to `b` of the sheet's width. */
const plate = (w, h, r, a = 0, b = 1) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); const g = new THREE.ShapeGeometry(s, 7), p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i += 1) uv.setXY(i, mix(a, b, p.getX(i) / w + 0.5), p.getY(i) / h + 0.5); return g; };
const flat = (more) => new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, transparent: true, ...more });

export class BaoliKhel extends Khel {
  constructor({ el, root }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false; this.pics = picture('baoli_cards.webp'); this.build();
    this.ask = sheet(1536, 320, 1.84, 0.3833, 9); this.ask.mesh.visible = false; this.root.add(this.ask.mesh); this.ask.says = '';
  }
  build() {
    const board = plate(WIDE, HIGH, 0.06), rim = plate(WIDE + 0.06, HIGH + 0.06, 0.085), edge = plate(WIDE + 0.018, HIGH + 0.018, 0.068);
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), back = quiet(new THREE.Mesh(board, flat({ color: '#fdf3dc' }))), frame = quiet(new THREE.Mesh(edge, flat({ color: '#b5652f' }))), glow = quiet(new THREE.Mesh(rim, flat({ color: '#ffc02e', depthWrite: false }))), text = sheet(512, 363, WIDE, HIGH, 8), face = quiet(new THREE.Mesh(plate(WIDE - 0.05, HIGH - 0.05, 0.045, i / 3, (i + 1) / 3), flat({ map: this.pics })));
      glow.position.z = -0.012; frame.position.z = -0.006; text.mesh.position.z = 0.006; face.position.z = 0.006; glow.renderOrder = 5; frame.renderOrder = 6; back.renderOrder = 7; face.renderOrder = 8; group.add(glow, frame, back, text.mesh, face); group.visible = false; this.root.add(group);
      const card = { i, group, back, frame, glow, text, face, hands: [], warm: 0, over: new Set(), says: '' }; card.hit = this.target(card); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'); box.setAttribute('geometry', { primitive: 'box', width: WIDE + 0.02, height: HIGH + 0.02, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (this.open(card.i)) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => this.choose(card.i)); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  /** `quiz`: the second the question comes: it waits for the child's stone, so it can move while the step runs, but never once the question is there. */
  see(number, step, t, quiz, lang) { letters(lang); super.see(number, { ...step, length: step.length * 1000 }, t, { yours: quiz }, lang); this.middle = step.game?.x ?? 0; }
  at(i) { return [this.middle + (i - 1) * STEP, LOW + HIGH / 2, Z]; }
  /** Is a pointer on a card, or has the child just chosen one? For those who look on. */
  get looked() { const c = this.cards.find((q) => q.warm > 0.4); return c ? this.at(c.i) : null; }
  show(t, dt) {
    const E = this.yours, W = this.right, own = this.playing && t > E; this.fire.begin(); this.halo.begin(); this.cards.forEach((c) => this.card(c, own ? t : 0, dt)); this.question(own ? t : 0);
    if (own && t > W) { const big = !this.won.alone; A.set(...this.at(this.step.game.right)); A.z += 0.06; this.burst(t - W - 0.03, A, big ? 44 : 28, big ? 0.5 : 0.38); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); } } this.fire.end(); this.halo.end();
  }
  card(card, t, dt) {
    const { i, group, back, frame, glow, text, face } = card, E = this.yours, W = this.right, G = this.playing ? this.step.game : null, mine = i === G?.right, miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, from = E + SOON + i * 0.12, up = t ? pop(t, from, 0.45) : 0, sink = t ? after(t, miss, 0.5) : 0, leave = mine ? after(t, W + 1.7, 0.5) : after(t, W, 0.4), big = mine && t ? during(t, W, W + 2.2, 0.2) : 0, clear = (t ? clamp01((t - from) / 0.2) : 0) * (1 - leave) * mix(1, 0.45, sink);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); const [x, y, z] = this.at(i), hop = big ? 0.05 * Math.abs(Math.sin((t - W) * 6)) * Math.exp(-(t - W) * 1.4) : 0; group.visible = clear > 0.01; group.position.set(x, y - 0.03 * sink + hop, z - 0.03 * sink + 0.03 * big); group.rotation.set(0, sink > 0 ? 0.38 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0, 0); group.scale.setScalar((0.6 + 0.4 * up) * (1 - 0.08 * sink) * (1 + 0.03 * card.warm));
    card.hit.object3D?.position.set(x, y, z); if (!group.visible || !G) return; const word = G.cards[i], pic = G.kind === 'pictures'; text.mesh.visible = !pic; face.visible = pic; for (const m of [back, frame, text.mesh, face]) m.material.opacity = clear; const shine = Math.max(0.8 * card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * (1 - leave); if (pic || card.says === word) return;
    card.says = word; const { c, canvas, map } = text; c.clearRect(0, 0, canvas.width, canvas.height); /* with the strokes of the print over the gate: the child sees the same letters twice */ pen(c, word, canvas.width / 2, canvas.height / 2, word.length === 1 ? 150 : Math.min(112, 420 / wideOf(word))); map.needsUpdate = true;
  }
  question(t) {
    const E = this.yours, W = this.right, X = this.wrong, G = this.game, { mesh } = this.ask; mesh.visible = false; if (!t || !G?.ask) return; const line = t >= W ? { text: G.yes, from: W + 0.1, to: this.long - 0.1 } : t >= X && t < X + 2.6 ? { text: G.wrong, from: X + 0.05, to: X + 2.6 } : { text: G.ask, from: t > X ? X + 2.6 : E + 0.1, to: 1e9 }, face = letters(this.lang); if (face && !face.ready) return;
    const k = pop(t, line.from, 0.35) * (1 - after(t, line.to - 0.15, 0.15)); if (k < 0.01) return; if (this.ask.says !== this.lang + line.text) { this.ask.says = this.lang + line.text; this.strip(line.text, this.step.game.rows ?? 2); } mesh.visible = true; mesh.scale.setScalar(k); mesh.position.set(this.middle, LOW + HIGH + 0.045 + 0.19, Z + 0.01);
  }
  strip(text, rows) { const { c, canvas, map } = this.ask, W = canvas.width, H = canvas.height; c.clearRect(0, 0, W, H); const set = fit(c, text, this.lang, W - 130, H - 60, 100, rows); if (!set) return; const w = set.wide + 110, h = set.step * set.lines.length + 44, y = H - 10 - h; c.lineWidth = 10; c.strokeStyle = '#d98a2b'; c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect((W - w) / 2, y, w, h, 54); c.stroke(); c.fill(); write(c, set, W / 2, y + h / 2, INK); map.needsUpdate = true; }
}
void smooth;
