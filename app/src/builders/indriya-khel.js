/**
 * The game of "Our five senses" (indriya.js): "What do we see with?"
 *
 * After each sense one small thing is asked, and three cards come up in the free air beside the girl: cuts of her own face and one short word each, so a child who
 * cannot read can play. The right one sends a flower to the string round her neck: five questions, five flowers. A card that does not fit only shakes its head and
 * steps back. In the last step it goes the other way round: she shows the rose, and asks for the sense. Nobody has to play: the right card lights by itself.
 *
 * It is the game of the magic words (jadukhel.js: what is remembered, how a card is chosen, the bubble, sparkles, bells). The pictures are photographs of the
 * girl, on one sheet (textures/indriya_cards.webp, taken by tools/build/indriya-cards.js). Every sentence comes from GAME in tools/build/fivesenses.js.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { Heap, tint } from './indriya-heap.js';
import { TAU, after, clamp01, during, mix, picture, quiet, shady } from './indriya-stuff.js';

const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** Three cards in one straight row, flat to the child's eyes: the middle one, how far apart, how large; and in a headset, nearer to the middle. The question stands above them. */
const FLAT = { x: -1.44, y: 1.52, z: -1.9, gap: 0.665, size: 1, ask: [-1.44, 2.02, 1.36] }, LENS = { x: -1.03, y: 1.5, z: -1.9, gap: 0.5, size: 0.75, ask: [-1.03, 1.88, 1.04] };
const RISE = 0.7, INK = '#4a2211', SIDE = 0.58, HIGH = 0.5, LABEL = 0.17, FLY = 0.35, FLIGHT = 1.05, PARTS = 5, A = new THREE.Vector3(), B = new THREE.Vector3();
/** The five flowers: one for each sense, in its own colour. */
const HUES = [['#1f56c4', '#79b4f2'], ['#6a24a8', '#c08cf0'], ['#b3123a', '#f2779a'], ['#d24a00', '#ff9a3a'], ['#d9c9ae', '#fffaf0']];

/** A flat plate with round corners. */
const round = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); const g = new THREE.ShapeGeometry(s, 6), p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i += 1) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g; };

export class SenseKhel extends Khel {
  constructor({ el, root, stuff }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false; this.map = picture('indriya_cards.webp'); this.faceOn = new THREE.MeshBasicMaterial({ map: this.map, fog: false, toneMapped: false }); this.build(); this.bubble.mesh.material.depthTest = false; this.bubble.mesh.renderOrder = 9;
    // The flowers: two rings of petals round a golden heart; and the thread they hang on.
    this.flowers = HUES.map(([deep, pale], q) => { const h = new Heap(); for (const [n, r, up, turn] of [[7, 1, 0.12, 0], [6, 0.66, 0.42, 0.4]]) for (let i = 0; i < n; i += 1) { const a = (i / n) * TAU + turn; h.leaf([Math.cos(a) * 0.12, Math.sin(a) * 0.12, up * 0.2], [Math.cos(a), Math.sin(a), up], [0, 0, 1], r, r * 0.86, (x, y) => tint(deep, pale, 0.15 + 0.85 * x + 0.12 * Math.abs(y - 0.5)), { sway: 0, bend: 0.16, fold: 0.1, rough: 0.75, thin: 0.12, net: [3, 2] }); } h.lathe([[0, -0.1], [0.24, 0], [0.22, 0.14], [0.1, 0.22], [0, 0.23]], [0, 0, 0], tint('#e0a010', '#ffd84a', 0.4), { across: 8, trait: [0.8, 0, 0, 0], lay: (p) => [p[0], p[2], p[1] + 0.12], flip: true }); const m = h.mesh(stuff, false); m.visible = false; m.frustumCulled = false; return m; });
  }
  build() {
    const board = round(SIDE + 0.05, HIGH + LABEL + 0.075, 0.07), photo = round(SIDE - 0.01, HIGH, 0.05), rim = round(SIDE + 0.1, HIGH + LABEL + 0.125, 0.09), back = this.backOn = new THREE.MeshBasicMaterial({ color: '#fff6e0', fog: false, toneMapped: false, transparent: true });
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), plate = quiet(new THREE.Mesh(board, back.clone())), face = quiet(new THREE.Mesh(photo.clone(), this.faceOn.clone())), text = sheet(768, 224, SIDE, SIDE * 0.2917, 10), glow = quiet(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffb92a', fog: false, toneMapped: false, transparent: true, depthWrite: false })));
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
  get where() { return this.el.sceneEl.renderer?.xr?.isPresenting ? LENS : FLAT; }
  see(number, step, t, lang) { letters(lang); super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 0 }, lang); }
  /** What the girl does about it: `ask` 0 to 1 while a card is to be chosen, `glad` after the right one, `no` just after one that does not fit; `to`: the card a pointer is on, or none. */
  mood(t) { if (!this.playing) return { ask: 0, glad: 0, no: 0, to: null }; const E = this.yours, W = this.right, X = this.wrong, on = this.cards.findIndex((c) => c.warm > 0.4); return { ask: during(t, E + 0.2, Math.min(W + 0.6, 1e6), 0.5), glad: W < Infinity ? during(t, W + 0.15, W + 3.4, 0.3, 0.7) : 0, no: X < Infinity ? during(t, X + 0.1, X + 1.2, 0.2, 0.3) : 0, to: on >= 0 ? this.at(on) : null }; }
  /** How far flower `n` (0 to 4) has come to her string: 0 to 1, and more than 1 when it is there; those of the steps before are there. */
  flower(n, i, t) { return n < i - 1 ? 2 : n === i - 1 && this.playing ? clamp01((t - this.right - FLY) / FLIGHT) + (t > this.right + FLY + FLIGHT ? 1 : 0) : 0; }

  /** `neck(n)`: where flower `n` hangs, in the room. */
  show(t, dt, neck) {
    const P = this.where; this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours; this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, null, null, { x: P.ask[0], y: P.ask[1], z: P.z, size: P.ask[2] });
    if (this.playing && t > W) { const big = !this.won?.alone; A.set(...this.at(this.step.game.right)); A.z += 0.08; this.burst(t - W - 0.05, A, big ? 46 : 34, 0.42); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); } const n = this.number - 2, to = n < PARTS ? neck(n) : null; if (to) { B.copy(to); this.burst(t - W - FLY - FLIGHT, B, 20, 0.3); } }
    this.fire.end(); this.halo.end();
  }
  /** Where a flower is on its way from the card to her neck, at `k` 0 to 1. */
  path(k, to, out) { const [x, y, z] = this.at(this.step.game.right), e = k * k * (3 - 2 * k), m = 1 - e; return out.set(m * m * x + 2 * m * e * mix(x, to.x, 0.4) + e * e * to.x, m * m * y + 2 * m * e * (Math.min(y, to.y) - 0.28) + e * e * to.y, m * m * (z + 0.12) + 2 * m * e * (Math.max(z, to.z) + 0.35) + e * e * to.z); }
  at(i) { const P = this.where; return [P.x + (i - 1) * P.gap, P.y, P.z]; }

  card(card, t, dt) {
    const { i, group, plate, glow, face, text } = card, P = this.where, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, f = game?.cards?.[i] ?? 0;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, rise = t ? clamp01((t - E - RISE - i * 0.13) / 0.5) : 0, up = t ? pop(t, E + RISE + i * 0.13, 0.5) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.3, 0.5) : after(t, W, 0.45), big = mine ? during(t, W, W + 1.7, 0.2) : 0;
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); const [cx, cy, cz] = this.at(i), clear = Math.min(1, rise * 2.2) * (1 - leave) * mix(1, 0.42, sink); group.visible = clear > 0.01; const x = cx, y = cy - 0.05 * sink + 0.02 * big + 0.006 * Math.sin(this.last * 1.6 + i * 1.3), z = cz - 0.06 * sink + 0.04 * big;
    // One that does not fit shakes its head, kindly, and grows pale.
    group.position.set(x, y, z); group.rotation.set(0, sink > 0 ? 0.4 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0, 0); group.scale.setScalar(P.size * (0.5 + 0.5 * up) * (1 - 0.1 * sink) * (1 + 0.05 * card.warm + 0.07 * big));
    if (card.hit.object3D) { card.hit.object3D.position.set(x, y - LABEL * 0.5 * P.size, z); card.hit.object3D.scale.setScalar(P.size); }
    if (!group.visible || !game) return; for (const m of [plate, face, text.mesh]) m.material.opacity = clear; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * (1 - leave);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, (f + was.getX(k)) / PARTS, was.getY(k)); uv.needsUpdate = true; }
    const word = this.game.names[f], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 40, canvas.height - 10, s, 1), least = Math.min(...game.cards.map((q) => (one(this.game.names[q], 186)?.step ?? 186) / (ink ? 1.34 : 1.16))), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }
  /** Which line is up at second `t`. */
  line(t) { const E = this.yours, W = this.right, game = this.game; if (!game || !this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: Math.min(W + 3.2, this.long - 0.15) }; const X = this.wrong; return t >= X && t < X + 2.4 ? { text: game.wrong, from: X + 0.1, to: X + 2.4 } : { text: game.ask, from: t >= X ? X + 2.4 : E + 0.6, to: Infinity }; }
  remove() { super.remove(); this.faceOn.dispose(); this.backOn.dispose(); this.map.dispose(); for (const f of this.flowers) f.geometry.dispose(); for (const c of this.cards) for (const m of [c.plate, c.face, c.glow]) { m.geometry.dispose(); m.material.dispose(); } }
}
void shady;
