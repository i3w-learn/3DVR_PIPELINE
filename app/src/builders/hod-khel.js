/**
 * The game of "First, second, third: the race" (hod.js): "Who is first?" (khel: game.)
 *
 * After five of the lines the picture looks up a little: all who are in stand side by side in their order, the ribbons on their breasts turned over, and three large cards
 * with their portraits come up in the free sky. The right one ties a ribbon to the gate, and the ribbon of that animal turns round and shows its figure. A card that
 * does not fit shakes its head and waits. Nobody has to play: the right card answers by itself.
 *
 * What is remembered, how a card is chosen, sparkles and bells are those of the magic words (jadukhel.js). The portraits are the lesson's own animals
 * (textures/hod_cards.webp, taken by tools/build/hod-cards.js). Every sentence comes from GAME in tools/build/ordinal.js. Registers nothing.
 */
import { Khel, fit, letters, sheet, write } from './jadukhel.js';
import { ORDER } from './hod-daud.js';
import { V, after, during, mix, picture, pop } from './hod-stuff.js';

/** A card in units of its own: width 1, the portrait above, the word below. */
const TALL = 0.86, WORD = 0.25, RISE = 0.55, INK = '#3b2238';
/** Flat: [middle of the row, down (parts of the picture)], how far apart and how wide (parts of its height); headset: degrees to the right, metres over the eye, metres away, degrees apart, metres wide. */
const ROW = { flat: { at: [0.660, 0.240], apart: 0.335, wide: 0.278, ask: 0.066, ahead: 1.1 }, lens: { deg: 0, up: 0.70, far: 2.1, apart: 17.5, wide: 0.60, ask: 0.395 } };
const round = (w, h, r, y = 0) => { const s = new THREE.Shape(), x0 = -w / 2, x1 = w / 2, y0 = y - h / 2, y1 = y + h / 2; s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); return new THREE.ShapeGeometry(s, 5); };
const plain = (color, more = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, ...more }), flat = (g, m, order) => { const o = new THREE.Mesh(g, m); o.renderOrder = order; o.frustumCulled = false; o.userData = { castShadow: false, receiveShadow: false }; o.castShadow = o.receiveShadow = false; return o; };

export class HodKhel extends Khel {
  constructor({ el, root }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false; this.root.matrixAutoUpdate = false; for (const m of [this.fire.mesh, this.halo.mesh]) { m.renderOrder += 30; m.material.depthTest = false; } this.bubble.mesh.visible = false; this.bubble.mesh.material.depthTest = false; this.bubble.mesh.renderOrder = 34; this.make();
  }
  build() {}
  make() {
    const map = this.map = picture('hod_cards.webp'), art = [0.94, TALL - WORD - 0.035], frame = round(1.05, TALL + 0.05, 0.085), board = round(1, TALL, 0.07); this.shapes = [frame, board];
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), rim = flat(frame, plain('#a8672c'), 26), face = flat(board, plain('#fff7e4'), 27), g = new THREE.PlaneGeometry(...art), photo = flat(g, plain('#ffffff', { map }), 28), text = sheet(768, 192, 0.96, 0.24, 29), pale = flat(board, plain('#c9d2dc', { opacity: 0 }), 30); photo.position.y = (TALL - art[1]) / 2 - 0.03; text.mesh.position.y = -TALL / 2 + WORD / 2 + 0.005; text.mesh.material.depthTest = false; photo.userData.uv = g.getAttribute('uv').clone(); group.add(rim, face, photo, text.mesh, pale); group.visible = false; this.root.add(group);
      const card = { i, group, rim, photo, text, pale, hands: [], warm: 0, over: new Set(), says: '', of: null }; card.hit = this.target(card); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'), open = () => this.open(card.i); box.setAttribute('geometry', { primitive: 'box', width: 1.05, height: TALL + 0.05, depth: 0.02 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) this.choose(card.i); }); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  /** Look at the clock before anybody is moved. Gives { E, W, right, cards }: when the question comes, when it is answered, or null. */
  see(i, step, t, lang) { letters(lang); super.see(i + 1, { ...step, length: step.length * 1000 }, t, { yours: step.game ? step.game.from[lang] ?? step.game.from.en : Infinity }, lang); return step.game ? { E: this.yours, W: this.right, right: ORDER.indexOf(step.game.cards[step.game.right]) } : null; }
  /** Card `i`: where its middle is, how wide it is, how it is turned. */
  place(i) { const { lens, seen } = this; if (lens) { const { deg, up, far, apart, wide } = ROW.lens, a = (deg + (i - 1) * apart) * Math.PI / 180; return { p: [Math.sin(a) * far, up, -Math.cos(a) * far], wide, yaw: -a }; } const { at, ahead } = ROW.flat, { tall, aspect, sky, k: less } = seen, apart = ROW.flat.apart * less, wide = ROW.flat.wide * less, k = tall * ahead, half = (apart + wide / 2 + 0.03), x = Math.min((at[0] - 0.5) * aspect, aspect / 2 - half); return { p: [(x + (i - 1) * apart) * k, (sky - at[1]) * k, -ahead], wide: wide * k, yaw: 0 }; }
  /** `eye`: where the eye is in the room; `seen`: how the flat picture is cut; `toSet(v)`: from the room to the place. */
  show(t, dt, { lens, eye, seen }) {
    Object.assign(this, { lens, seen }); this.root.position.set(...eye); this.root.updateMatrix(); this.fire.begin(); this.halo.begin(); const own = this.playing && t > this.yours; this.cards.forEach((card) => this.card(card, own ? t : -1, dt)); this.asks(t);
    if (this.playing && t > this.right) { const { p, wide } = this.place(this.step.game.right), at = V(p[0], p[1], p[2] + 0.02), big = !this.won?.alone; this.burst(t - this.right - 0.05, at, big ? 44 : 32, wide * 0.9); if (!this.rang) { this.rang = true; if (t - this.right < 0.5) this.chime(V(...eye).add(at), big); } } this.fire.end(); this.halo.end();
  }
  card(card, t, dt) {
    const { i, group, rim, photo, text, pale, hit } = card, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, from = E + RISE + i * 0.12, up = t > from ? 0.5 + 0.5 * pop(t, from, 0.45) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.5, 0.45) : after(t, W, 0.4), big = mine ? during(t, W, W + 1.7, 0.2) : 0, size = up * (1 - leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = size > 0.01 && !!game; const { p, wide, yaw } = this.place(i), k = Math.max(0.001, wide * size * (1 - 0.10 * sink) * (1 + 0.05 * card.warm + 0.07 * big)); group.position.set(p[0], p[1] - wide * (0.05 * sink + 0.1 * leave) + wide * 0.012 * Math.sin(this.last * 1.6 + i * 1.3), p[2]); group.rotation.set(0, yaw, sink > 0 ? 0.10 * Math.sin((t - miss) * 11) * Math.exp(-(t - miss) * 2.2) : 0); group.scale.setScalar(k);
    if (hit.object3D) { hit.object3D.position.copy(group.position).add(this.root.position); hit.object3D.rotation.set(0, yaw, 0); hit.object3D.scale.setScalar(wide); } if (!group.visible) return;
    const shine = Math.max(card.warm, big); rim.material.color.set('#a8672c').lerp(GOLD, shine); rim.scale.setScalar(1 + 0.045 * shine); pale.visible = sink > 0.01; pale.material.opacity = 0.6 * sink; if (shine > 0.02) this.halo.add(p[0], p[1], p[2] - 0.01, wide * 1.9, wide * 1.7, '#ffb02e', 0.5 * shine);
    const who = game.cards[i]; if (card.of !== who) { card.of = who; const uv = photo.geometry.getAttribute('uv'), was = photo.userData.uv, n = ORDER.indexOf(who); for (let q = 0; q < uv.count; q += 1) uv.setX(q, (n + mix(0.004, 0.996, was.getX(q))) / 5); uv.needsUpdate = true; }
    const names = this.game.names, says = `${this.lang}|${names}`, face = letters(this.lang); if (card.says === says || (face && !face.ready)) return; card.says = says; const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 40, canvas.height - 4, s, 1), least = Math.min(...names.map((w) => one(w, 142)?.size ?? 142)), set = one(names[i], least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true;
  }
  /** The question on a cream plate over the cards; then whether it was right. */
  asks(t) {
    const G = this.game, { mesh } = this.bubble, face = letters(this.lang), W = this.right, X = this.wrong; mesh.visible = false; if (!this.playing || t < this.yours + 0.3 || (face && !face.ready)) return; const line = t >= W ? { text: G.yes, from: W + 0.1, to: W + 3.6 } : t >= X && t < X + 1.8 ? { text: G.wrong, from: X + 0.1, to: X + 1.8 } : { text: G.ask, from: t >= X ? X + 1.8 : this.yours + 0.3, to: Infinity }, k = pop(t, line.from, 0.35) * (1 - after(t, line.to - 0.16, 0.16)); if (k <= 0.01) return;
    const says = `${this.lang}|${line.text}`; if (this.bubble.says !== says) { this.bubble.says = says; const { c, canvas, map } = this.bubble, w0 = canvas.width, h0 = canvas.height; c.clearRect(0, 0, w0, h0); const set = fit(c, line.text, this.lang, w0 - 130, 190, 118, 1); if (set) { const w = set.wide + 110, h = 176; c.lineWidth = 12; c.strokeStyle = '#e79a2b'; c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect((w0 - w) / 2, (h0 - h) / 2, w, h, 70); c.stroke(); c.fill(); write(c, set, w0 / 2, h0 / 2, INK); } map.needsUpdate = true; }
    const { p, wide, yaw } = this.place(1), S = wide * 1.62; mesh.visible = true; mesh.rotation.set(0, yaw, 0); mesh.position.set(p[0], this.lens ? p[1] + ROW.lens.ask : (this.seen.sky - ROW.flat.ask) * this.seen.tall * ROW.flat.ahead, p[2] + 0.001); mesh.scale.setScalar(S * k);
  }
  line() { return null; }
  /** Where the right card is, in the room: from there its ribbon flies to the gate. */
  from() { const { p } = this.place(this.step.game.right); return V(...p).multiplyScalar(4.2 / Math.abs(p[2])).add(this.root.position); }
  remove() { super.remove(); for (const s of this.shapes) s.dispose(); for (const c of this.cards) { for (const m of [c.rim, c.photo, c.pale]) m.material.dispose(); c.photo.geometry.dispose(); c.text.map.dispose(); } }
}
const GOLD = new THREE.Color('#ffc02e');
