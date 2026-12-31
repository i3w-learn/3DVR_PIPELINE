/**
 * The game of "My toys" (pitara.js): "Which one spins?"
 *
 * After five of the steps one small thing is asked, and three cards come up on the calm wall where the word was: a picture of a toy and its name, so a child who
 * cannot read can play. The right one sends a gold star to the inside of the lid of the chest, where it stays: five questions, five stars. A card that does not
 * fit only shakes its head and grows pale. Nobody has to play: the right card lights by itself.
 *
 * What is remembered, how a card is chosen, the bubble, the sparkles and the bells are those of the magic words (jadukhel.js). The pictures are photographs of
 * the toys, on one sheet (textures/pitara_cards.webp, taken by tools/build/pitara-cards.js). Every sentence comes from GAME in tools/build/mytoys.js.
 */
import { Khel, fit, letters, sheet, write } from './jadukhel.js';
import { CHEST } from './pitara-lakdi.js';
import { Form, METAL } from './pitara-maal.js';
import { TAU, V, after, clamp01, during, mix, picture, quiet, shady, smooth, tint } from './pitara-stuff.js';

const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** Three cards in one straight row, flat to the child's eyes: the middle one, how far apart, how large; with a headset on nearer to the middle and lower. The question stands above them. */
const FLAT = { x: -1.28, y: 2.255, z: -1.9, gap: 0.755, size: 1.14, ask: [-1.28, 2.665, 1.28] }, LENS = { x: -0.86, y: 1.86, z: -2.1, gap: 0.50, size: 0.76, ask: [-0.86, 2.15, 1.02] };
const RISE = 0.7, INK = '#4a2211', SIDE = 0.58, HIGH = 0.5, LABEL = 0.17, FLY = 0.35, FLIGHT = 1.05, ACROSS = 5, ROWS = 2, STARS = 5, A = V(), B = V(), C = V(), Q = new THREE.Quaternion();

/** A flat plate with round corners. */
const round = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); const g = new THREE.ShapeGeometry(s, 6), p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i += 1) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g; };
/** A star of gold foil with a ridge to each of its points, `r` metres; it looks to +z. */
function star(stuff, r) {
  const f = new Form(1), corner = (i) => { const w = (i / 10) * TAU, l = r * (i % 2 ? 0.46 : 1); return [Math.sin(w) * l, Math.cos(w) * l, 0]; }; for (let i = 0; i < 10; i += 1) { const p = corner(i), q = corner(i + 1); f.net(1, 1, (a, b) => (a ? (b ? q : p) : [0, 0, r * 0.30]), { kind: METAL, trait: [0.30, 0.85, 0], color: tint('#ffc42e') }); } return f.mesh(stuff, false, false);
}

export class ToyKhel extends Khel {
  /** @param {object} p the play: its chest, its material */
  constructor(p) {
    super({ el: p.el, root: p.root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.p = p; this.paper.visible = false; this.map = picture('pitara_cards.webp'); this.faceOn = new THREE.MeshBasicMaterial({ map: this.map, fog: false, toneMapped: false }); this.build(); this.bubble.mesh.material.depthTest = false; this.bubble.mesh.renderOrder = 24;
    // The five stars inside the lid, near its free edge; and one that flies.
    const D = CHEST.size[2]; this.stars = Array.from({ length: STARS }, (_, n) => { const m = star(p.stuff, 0.041), x = (n - 2) * 0.098, z = 0.226 - 0.012 * Math.abs(n - 2) * 0; void D; m.position.set(x, 0.052, z); m.rotation.set(Math.PI / 2 + 0.36, 0, 0.12 * (n % 2 ? 1 : -1)); m.visible = false; p.chest.lid.add(m); return m; }); this.flying = star(p.stuff, 0.041); this.flying.visible = false; p.set.add(this.flying);
    this.games = p.plan.steps.map((s, i) => (s.game ? i : -1)).filter((i) => i >= 0);
  }
  build() {
    const board = round(SIDE + 0.05, HIGH + LABEL + 0.075, 0.07), photo = round(SIDE - 0.01, HIGH, 0.05), rim = round(SIDE + 0.1, HIGH + LABEL + 0.125, 0.09), back = this.backOn = new THREE.MeshBasicMaterial({ color: '#fffaf0', fog: false, toneMapped: false, transparent: true, depthTest: false }), edge = round(SIDE + 0.066, HIGH + LABEL + 0.091, 0.078);
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), line = quiet(new THREE.Mesh(edge, new THREE.MeshBasicMaterial({ color: '#c98a4a', fog: false, toneMapped: false, transparent: true, depthTest: false }))), plate = quiet(new THREE.Mesh(board, back.clone())), face = quiet(new THREE.Mesh(photo.clone(), this.faceOn.clone())), text = sheet(768, 224, SIDE, SIDE * 0.2917, 23), glow = quiet(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffb92a', fog: false, toneMapped: false, transparent: true, depthWrite: false, depthTest: false })));
      Object.assign(face.material, { transparent: true, depthTest: false }); text.mesh.material.depthTest = false; face.userData.uv = face.geometry.getAttribute('uv').clone(); line.position.set(0, -LABEL / 2, -0.004); plate.position.y = -LABEL / 2; face.position.z = 0.006; text.mesh.position.set(0, -HIGH / 2 - LABEL / 2 - 0.004, 0.008); glow.position.set(0, -LABEL / 2, -0.008); glow.renderOrder = 20; line.renderOrder = 21; plate.renderOrder = 22; face.renderOrder = 23; group.add(line, plate, face, text.mesh, glow); group.visible = false; this.root.add(group);
      const card = { i, group, line, plate, face, text, glow, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(card); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'), open = () => this.open(card.i); box.setAttribute('geometry', { primitive: 'box', width: SIDE + 0.04, height: HIGH + LABEL + 0.06, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) this.choose(card.i); }); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  get where() { return this.el.sceneEl.renderer?.xr?.isPresenting ? LENS : FLAT; }
  see(i, step, t, lang) { letters(lang); super.see(i + 1, { ...step, length: step.length * 1000 }, t, { yours: step.yours ?? 0 }, lang); }
  /** What the boy does about it: `ask` 0 to 1 while a card is to be chosen, `glad` after the right one, `no` just after one that does not fit; `to`: the card a pointer is on, or none; `up`: how much the wall belongs to the game, so that the word is away. */
  mood(t) { if (!this.playing) return { ask: 0, glad: 0, no: 0, to: null, up: 0, since: 0 }; const E = this.yours, W = this.right, X = this.wrong, on = this.cards.findIndex((c) => c.warm > 0.4); return { ask: during(t, E + 0.2, Math.min(W + 0.6, 1e6), 0.5), glad: W < Infinity ? during(t, W + 0.15, W + 2.7, 0.42, 0.6) : 0, no: X < Infinity ? during(t, X + 0.1, X + 1.3, 0.2, 0.3) : 0, since: t - X, to: on >= 0 ? this.at(on) : null, up: after(t, E, 0.35) * (1 - after(t, W + 3.25, 0.3)) }; }
  /** How far star `n` has come to the lid in step `i`: 0 to 1, and 2 when it is there; those of the steps before are there. */
  star(n, i, t) { const own = this.games.indexOf(i); return i > this.games[n] ? 2 : n === own && this.playing ? clamp01((t - this.right - FLY) / FLIGHT) + (t > this.right + FLY + FLIGHT ? 1 : 0) : 0; }

  show(i, t, dt) {
    const P = this.where, W = this.right, own = this.playing && t > this.yours; this.fire.begin(); this.halo.begin(); this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, null, null, { x: P.ask[0], y: P.ask[1], z: P.z, size: P.ask[2], most: P === FLAT ? 1 : 2 }); this.flying.visible = false;
    this.stars.forEach((m, n) => { const k = this.star(n, i, t); m.visible = k >= 1; m.scale.setScalar(k >= 2 && n === this.games.indexOf(i) ? 1 + 0.35 * Math.exp(-(t - W - FLY - FLIGHT) * 5) * Math.cos((t - W - FLY - FLIGHT) * 16) : 1); if (k > 0 && k < 1) this.fly(m, k); });
    if (this.playing && t > W) { const big = !this.won?.alone; A.set(...this.at(this.step.game.right)); A.z += 0.08; this.burst(t - W - 0.05, A, big ? 46 : 34, 0.42); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); } const m = this.stars[this.games.indexOf(i)]; if (m) { m.getWorldPosition(B); this.burst(t - W - FLY - FLIGHT, B, 20, 0.34); } }
    this.fire.end(); this.halo.end();
  }
  /** A star on its way from the card to its place in the lid: in a bow towards the child, turning, with a trail of light. */
  fly(m, k) {
    const from = this.at(this.step.game.right), { set } = this.p, path = (q, out) => { const e = q * q * (3 - 2 * q), n = 1 - e; return out.set(n * n * from[0] + 2 * n * e * mix(from[0], B.x, 0.45) + e * e * B.x, n * n * from[1] + 2 * n * e * (Math.max(from[1], B.y) + 0.10) + e * e * B.y, n * n * (from[2] + 0.12) + 2 * n * e * (Math.max(from[2], B.z) + 0.35) + e * e * B.z); }; m.getWorldPosition(B); path(k, A);
    for (let j = 1; j < 9; j += 1) { const q = k - j * 0.028; if (q <= 0) break; path(q, C); const s = 0.16 * (1 - j / 9); this.halo.add(C.x, C.y, C.z - 0.01 * j, s * 1.6, s * 1.6, '#ffb43a', 0.5 * (1 - j / 9)); this.fire.add(C.x, C.y, C.z, s * 0.8, s * 0.8, '#ffd76a', 0.7 * (1 - j / 9), k * 4 + j); } this.halo.add(A.x, A.y, A.z - 0.04, 0.5, 0.5, '#ffc65a', 0.6);
    const o = this.flying; o.visible = true; set.worldToLocal(o.position.copy(A)); m.getWorldQuaternion(Q); set.getWorldQuaternion(o.quaternion).invert(); Q.premultiply(o.quaternion); o.quaternion.setFromAxisAngle(C.set(0, 1, 0), TAU * 2 * smooth(k)).multiply(Q); o.scale.setScalar(mix(1.9, 1, smooth(k)));
  }
  at(i) { const P = this.where; return [P.x + (i - 1) * P.gap, P.y, P.z]; }

  card(card, t, dt) {
    const { i, group, line, plate, glow, face, text } = card, P = this.where, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, f = game?.cards?.[i] ?? 0;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, rise = t ? clamp01((t - E - RISE - i * 0.13) / 0.5) : 0, up = t ? pop(t, E + RISE + i * 0.13, 0.5) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.5, 0.45) : after(t, W, 0.45), big = mine ? during(t, W, W + 1.9, 0.2) : 0;
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); const [cx, cy, cz] = this.at(i), clear = Math.min(1, rise * 2.2) * (1 - leave) * mix(1, 0.42, sink); group.visible = clear > 0.01; const x = cx, y = cy - 0.05 * sink + 0.02 * big + 0.006 * Math.sin(this.last * 1.6 + i * 1.3), z = cz - 0.06 * sink + 0.04 * big;
    // One that does not fit shakes its head, kindly, and grows pale.
    group.position.set(x, y, z); group.rotation.set(0, sink > 0 ? 0.4 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0, 0); group.scale.setScalar(P.size * (0.5 + 0.5 * up) * (1 - 0.1 * sink) * (1 + 0.05 * card.warm + 0.07 * big));
    if (card.hit.object3D) { card.hit.object3D.position.set(x, y - LABEL * 0.5 * P.size, z); card.hit.object3D.scale.setScalar(P.size); }
    if (!group.visible || !game) return; for (const m of [line, plate, face, text.mesh]) m.material.opacity = clear; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * (1 - leave);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((f % ACROSS) + 0.004 + 0.992 * was.getX(k)) / ACROSS, (ROWS - 1 - Math.floor(f / ACROSS) + 0.004 + 0.992 * was.getY(k)) / ROWS); uv.needsUpdate = true; }
    const word = this.game.names[f], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 40, canvas.height - 10, s, 1), least = Math.min(...game.cards.map((q) => (one(this.game.names[q], 186)?.step ?? 186) / (ink ? 1.34 : 1.16))), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }
  /** Which line is up at second `t`. */
  line(t) { const E = this.yours, W = this.right, game = this.game; if (!game || !this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: Math.min(W + 3.2, this.long - 0.15) }; const X = this.wrong; return t >= X && t < X + 2.4 ? { text: game.wrong, from: X + 0.1, to: X + 2.4 } : { text: game.ask, from: t >= X ? X + 2.4 : E + 0.35, to: Infinity }; }
  remove() { super.remove(); this.faceOn.dispose(); this.backOn.dispose(); for (const c of this.cards) { c.text.map.dispose(); for (const m of [c.line, c.plate, c.face, c.text.mesh, c.glow]) { m.geometry.dispose(); m.material.dispose(); } } this.bubble.map.dispose(); }
}
void shady;
