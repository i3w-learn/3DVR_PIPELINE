/**
 * The game of "Things in our kitchen" (rasoighar.js): "What whistles?" (khel: game.)
 *
 * After five of the things one small question comes up, and three cards hang in one straight row in the free air over the people: a photograph of the thing itself
 * and one short word, so a child who cannot read can play. The right one sends a jasmine flower into the brass vase on the window sill: five questions, five
 * flowers. A card that does not fit only shakes its head, grows pale and steps back; the others can still be chosen. Nobody has to play: the right card lights by itself.
 *
 * What is remembered, how a card is chosen, the bubble, sparkles and bells are those of the magic words (jadukhel.js). The pictures are on one sheet
 * (textures/rasoighar_cards.webp, taken by tools/build/rasoighar-cards.js). Every sentence comes from GAME in tools/build/kitchenthings.js.
 */
import { Khel, fit, letters, sheet as page, write } from './jadukhel.js';
import { GLOSS, PLAIN, dhatu, mesh, of, rod, set, sheet, spun } from './rasoighar-dhatu.js';
import { WALL, WINDOW } from './rasoighar-ghar.js';
import { TAU, after, clamp01, during, mix, picture, quiet } from './rasoighar-stuff.js';

const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** Three cards in one row, flat to the child: the middle one, how far apart, how large. The question stands above them. */
const FLAT = { x: -0.53, y: 1.945, z: -1.3, gap: 0.548, size: 0.775, ask: [-0.53, 2.268, 0.84] }, RIGHT = (left) => ({ ...FLAT, x: left + 0.79, y: 1.99, gap: 0.482, size: 0.682, ask: [left + 0.79, 2.285, 0.78] }), LENS = { x: 0, y: 2.24, z: -1.9, gap: 0.63, size: 0.90, ask: [0, 2.61, 0.86] };
const RISE = 0.7, INK = '#4a2211', SIDE = 0.62, HIGH = 0.46, LABEL = 0.20, FLY = 0.35, FLIGHT = 1.75, PARTS = 7, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
/** The mouth of the vase, in the kitchen; and how each of the five leans in it. */
const VASE = [WINDOW.to - 0.15, WINDOW.low + 0.135, WALL + 0.05], LEAN = [[0.05, 0.30], [-0.42, 0.12], [0.46, -0.05], [-0.18, -0.30], [0.22, 0.55]];

/** A flat plate with round corners. */
const round = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); const g = new THREE.ShapeGeometry(s, 6), p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i += 1) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g; };
/** A jasmine flower on its stalk: six slim white petals, a pale heart, one leaf. Its foot is the origin. */
const jasmine = () => {
  const WHITE = of('#fffdf4', 0.55, 0, PLAIN), HEART = of('#f0d873', 0.6, 0, PLAIN), GREEN = of('#6d9a45', 0.5, 0, GLOSS), tall = 0.085, petal = (a, n) => set(sheet(5, 3, (u, v) => { const k = v * 2 - 1, wide = 0.0105 * Math.sin(Math.PI * clamp01(0.10 + 0.84 * u) ** 0.85); return [k * wide, 0.004 + 0.009 * u - 0.010 * u * u + 0.0022 * k * k, 0.003 + 0.0265 * u, 0.62 + 0.38 * clamp01(u * 1.6)]; }, WHITE, { flip: false }), { at: [0, tall, 0], turn: [0, a, 0], size: n % 2 ? 1 : 0.94 });
  return [rod([[0, 0, 0], [0.002, tall * 0.5, 0], [0, tall, 0]], 0.0016, GREEN, { round: 5, steps: 4 }), Array.from({ length: 6 }, (_, i) => [petal((i / 6) * TAU, i)]), set(spun([[0.0035, 0.002, 0.8], [0.0042, 0.006, 1], [0.002, 0.0085, 1], [0.0002, 0.009, 1]], HEART, { round: 7 }), { at: [0, tall, 0] }), set(sheet(3, 2, (u, v) => { const k = v * 2 - 1; return [k * 0.008 * Math.sin(Math.PI * clamp01(0.08 + 0.9 * u)), 0.012 * u, 0.034 * u, 1]; }, GREEN, { flip: false }), { at: [0, tall * 0.55, 0], turn: [0, 1.1, 0] })];
};

export class RasoiKhel extends Khel {
  /** `set`: the kitchen, where the vase is; `rounds`: the numbers of the steps that ask. */
  constructor({ el, root, set: room, rounds }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false; this.room = room; this.rounds = rounds; this.map = picture('rasoighar_cards.webp'); this.faceOn = new THREE.MeshBasicMaterial({ map: this.map, fog: false, toneMapped: false }); this.build(); this.bubble.mesh.material.depthTest = false; this.bubble.mesh.renderOrder = 11;
    /* seen from both sides, and drawn after the cards so that it flies before them */ this.leaf = dhatu({ side: THREE.DoubleSide }); this.leaf.transparent = true; this.flowers = rounds.map((_, n) => { const m = mesh(this.leaf, jasmine()); quiet(m, true); m.visible = false; m.frustumCulled = false; m.rotation.order = 'YXZ'; m.userData.lean = LEAN[n]; room.add(m); return m; });
  }
  get ready() { return Boolean(this.map.userData.ready); }
  build() {
    const board = round(SIDE + 0.05, HIGH + LABEL + 0.075, 0.06), photo = round(SIDE - 0.01, HIGH, 0.045), rim = round(SIDE + 0.10, HIGH + LABEL + 0.125, 0.08), back = this.backOn = new THREE.MeshBasicMaterial({ color: '#fff6e0', fog: false, toneMapped: false, transparent: true });
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), plate = quiet(new THREE.Mesh(board, back.clone())), face = quiet(new THREE.Mesh(photo.clone(), this.faceOn.clone())), text = page(768, 248, SIDE, SIDE * 0.3229, 10), glow = quiet(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffb92a', fog: false, toneMapped: false, transparent: true, depthWrite: false })));
      face.material.transparent = true; face.userData.uv = face.geometry.getAttribute('uv').clone(); plate.position.y = -LABEL / 2; face.position.z = 0.006; text.mesh.position.set(0, -HIGH / 2 - LABEL / 2 - 0.004, 0.008); glow.position.set(0, -LABEL / 2, -0.008); plate.renderOrder = 9; face.renderOrder = 10; glow.renderOrder = 8.5; for (const m of [plate, face, text.mesh, glow]) m.material.depthTest = false; group.add(plate, face, text.mesh, glow); group.visible = false; this.root.add(group);
      const card = { i, group, plate, face, text, glow, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(card); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'), open = () => this.open(card.i); box.setAttribute('geometry', { primitive: 'box', width: SIDE + 0.04, height: HIGH + LABEL + 0.06, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const m = box.getObject3D('mesh'); if (!m || m.userData.only) return; const raycast = m.raycast; m.raycast = (ray, hits) => { if (open()) raycast.call(m, ray, hits); }; m.userData.only = true; m.castShadow = false; m.receiveShadow = false; m.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) this.choose(card.i); }); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  see(number, step, t, lang, worn) { this.worn = worn; letters(lang); super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 0 }, lang); }
  /** On a screen they hang over the girl, beside grandmother's head; before the fridge at the left, over the girl, wherever the window ends. */
  get where() { return this.worn ? LENS : this.step?.act === 'fridge' ? RIGHT(Math.max(-1.95, 0.115 - 1.5 * Math.tan((this.el.sceneEl.camera.fov * Math.PI) / 360) * this.el.sceneEl.camera.aspect)) : FLAT; }
  /** What people do about it: `ask` 0 to 1 while a card is to be chosen, `glad` after the right one, `no` just after one that does not fit; `to`: the card a pointer is on, or none. */
  mood(t) { if (!this.playing) return { ask: 0, glad: 0, no: 0, to: null }; const E = this.yours, W = this.right, X = this.wrong, on = this.cards.findIndex((c) => c.warm > 0.4); return { ask: during(t, E + 0.2, Math.min(W + 0.6, 1e6), 0.5), glad: W < Infinity ? during(t, W + 0.15, W + 3.4, 0.3, 0.7) : 0, no: X < Infinity ? during(t, X + 0.1, X + 1.2, 0.2, 0.3) : 0, to: on >= 0 ? this.at(on) : null }; }
  at(i) { const P = this.where; return [P.x + (i - 1) * P.gap, P.y, P.z]; }

  /** Each frame, once the kitchen stands. */
  show(t, dt, warm = false) {
    const P = this.where, W = this.right, own = this.playing && t > this.yours, round_ = this.rounds.indexOf(this.number), size = this.room.scale.x; this.fire.begin(); this.halo.begin(); this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, null, null, { x: P.ask[0], y: P.ask[1], z: P.z, size: P.ask[2], px: 126, most: 1 });
    if (this.playing && t > W) { const big = !this.won?.alone; A.set(...this.at(this.step.game.right)); A.z += 0.08; this.burst(t - W - 0.05, A, big ? 46 : 34, 0.36); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); } this.room.localToWorld(B.set(VASE[0], VASE[1] + 0.09, VASE[2])); this.root.worldToLocal(B); this.burst(t - W - FLY - FLIGHT, B, 14, 0.10 * size); }
    // The flowers: those of the rounds before stand in the vase; the one of this round is on its way, large at the card, and small when it comes to the others.
    this.flowers.forEach((m, n) => { const there = this.rounds[n] < this.number, k = there ? 1 : n === round_ && this.playing ? clamp01((t - W - FLY) / FLIGHT) : 0; m.visible = warm || there || (n === round_ && this.playing && t > W + FLY - 0.05); m.renderOrder = 0; if (!m.visible) return; if (warm && !there) { m.position.set(...VASE); m.scale.setScalar(0.0001); return; } const [tip, side] = m.userData.lean, e = k * k * (3 - 2 * k), up = Math.min(1, (t - W - FLY + 0.05) / 0.25);
      if (k >= 1) { m.position.set(VASE[0] + side * 0.012, VASE[1] - 0.022, VASE[2] + tip * 0.012); m.rotation.order = 'YXZ'; m.rotation.set(0.34 + 0.5 * Math.abs(tip), Math.atan2(tip, side + 0.35) + n * 1.1 - 0.4, 0); m.scale.setScalar(1.15); return; }
      const [x, y, z] = this.at(this.step.game.right); this.root.localToWorld(A.set(x, y - 0.03, z + 0.12)); this.room.worldToLocal(A); C.set(VASE[0], VASE[1] + 0.075, VASE[2]); m.renderOrder = 12; m.rotation.order = 'XYZ'; m.rotation.set(mix(1.25, 0.5, e), 5 * e, 0.25 * Math.sin(e * 7) * (1 - e)); const s = mix(6.5 / Math.max(1, size), 1.15, e ** 1.4) * up; m.scale.setScalar(s); m.position.copy(B.set(0, -0.085 * s, 0).applyEuler(m.rotation)).add(C.lerpVectors(A, C, e)); m.position.z += 0.10 * Math.sin(Math.PI * e); /* the blossom goes the way, never over the sentence */ /* its face is turned to the child, not its stalk */ });
    this.fire.end(); this.halo.end();
  }

  card(card, t, dt) {
    const { i, group, plate, glow, face, text } = card, P = this.where, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, f = game?.cards?.[i] ?? 0;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, rise = t ? clamp01((t - E - RISE - i * 0.13) / 0.5) : 0, up = t ? pop(t, E + RISE + i * 0.13, 0.5) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.3, 0.5) : after(t, W, 0.45), big = mine ? during(t, W, W + 1.7, 0.2) : 0;
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); const [cx, cy, cz] = this.at(i), clear = Math.min(1, rise * 2.2) * (1 - leave); group.visible = clear > 0.01; const x = cx, y = cy + (LABEL / 2) * P.size - 0.02 * sink - 0.022 * big + 0.005 * Math.sin(this.last * 1.6 + i * 1.3), z = cz - 0.05 * sink + 0.02 * big;
    // One that does not fit shakes its head, kindly, and grows pale.
    group.position.set(x, y, z); group.rotation.set(0, sink > 0 ? 0.4 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0, 0); group.scale.setScalar(P.size * (0.5 + 0.5 * up) * (1 - 0.12 * sink) * (1 + 0.03 * card.warm + 0.03 * big));
    if (card.hit.object3D) { card.hit.object3D.position.set(x, y - LABEL * 0.5 * P.size, z); card.hit.object3D.scale.setScalar(P.size); }
    if (!group.visible || !game) return; plate.material.opacity = clear; /* a card that does not fit fades on its own paper: nothing shines through it */ for (const m of [face, text.mesh]) m.material.opacity = clear * mix(1, 0.34, sink); const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * (1 - leave);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, (f + was.getX(k)) / PARTS, was.getY(k)); uv.needsUpdate = true; }
    const word = this.game.names[f], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 36, canvas.height - 6, s, 1), least = Math.min(...game.cards.map((q) => (one(this.game.names[q], 206)?.step ?? 206) / (ink ? 1.34 : 1.16))), line = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (line) write(c, line, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }
  /** Which line is up at second `t`. */
  line(t) { const E = this.yours, W = this.right, game = this.game; if (!game || !this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: Math.min(W + 3.2, this.long - 0.15) }; const X = this.wrong; return t >= X && t < X + 2.4 ? { text: game.wrong, from: X + 0.1, to: X + 2.4 } : { text: game.ask, from: t >= X ? X + 2.4 : E + 0.6, to: Infinity }; }
  remove() { super.remove(); this.faceOn.dispose(); this.backOn.dispose(); this.map.dispose(); this.leaf.dispose(); for (const f of this.flowers) f.geometry.dispose(); for (const c of this.cards) for (const m of [c.plate, c.face, c.glow]) { m.geometry.dispose(); m.material.dispose(); } }
}
