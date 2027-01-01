/**
 * The game of "Humpty Dumpty": "Light the fort lamps".
 *
 * After each line one of the two children asks one small thing, and three round
 * cards rise with a picture and a word, so a child who cannot read can play. The
 * right one sends a spark across the court, and one more lamp burns in the wall
 * of the fort: six lines, six lamps. In the evening all six burn. After that the
 * child plays freely: a friend who is touched hops (step 8), and a lamp that is
 * touched flares up and throws a little gold (step 9).
 *
 * It is the game of the magic words (jadukhel.js: what is remembered, how a card
 * is chosen, the bubble, sparkles, bells). Nobody has to play: the right card
 * lights by itself. The pictures are photographs of the lesson's own things and
 * of real models, on one sheet (textures/kila_cards.jpg, taken by
 * tools/build/kila-cards.js). Every sentence comes from GAME in
 * tools/build/rhymehumpty.js.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { as, finished as made, softBox } from './finish-kit.js';
import { place } from './terrain.js';
import { LAMPS } from './kila-dusk.js';
import { songTimes } from './kila-song.js';
import { clamp01, mix, smooth } from './sawan-stuff.js';

const after = (t, from, over = 0.3) => smooth((t - from) / over);
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
const still = (m) => { m.userData.castShadow = false; m.userData.receiveShadow = false; return m; };

/** Three cards in one row to the right, flat to the child's eyes, below all faces. */
const CARD = { side: 0.97, x: 0.415, y: 0.8, z: -1.42, r: 0.165, lean: -0.24, turn: -0.42 }, RISE = 0.7, LOW = { side: 0.33, x: 0.34, y: 0.69, z: -0.70, size: 0.82, lean: -0.42, turn: -0.3 }, INK = '#4a1d10', COLS = 6, ROWS = 3;
/** From the card to the lamp: when the spark leaves, and how long it flies. */
const FLY = 0.4, FLIGHT = 1.2;
const A = new THREE.Vector3(), B = new THREE.Vector3();
/** Who can be touched in the dance, and how large they are to a ray. */
export const DANCERS = ['humpty', 'boy', 'girl', 'drummer', 'round', 'long', 'horse', 'horse2'];
const WIDE = { humpty: [0.55, 0.8], boy: [0.55, 1.3], girl: [0.6, 1.35], drummer: [0.6, 1.5], round: [0.6, 1.5], long: [0.6, 1.6], horse: [1.3, 1.8], horse2: [1.3, 1.8] };

export class KilaKhel extends Khel {
  constructor({ el, root }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false; this.touches = [];
    const map = this.map = new THREE.TextureLoader().load('assets/textures/kila_cards.jpg'); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; this.faceOn = new THREE.MeshBasicMaterial({ map, fog: false, toneMapped: false });
    const idle = () => this.last - (this.touches.at(-1)?.at ?? -9) > 0.5; this.dancers = DANCERS.map((n) => this.target(() => this.dances && this.last > 1 && this.last < this.free && idle(), new Set(), () => this.touch(n), ...WIDE[n], ['friend', n])); this.lampHits = LAMPS.map((_, i) => this.target(() => this.nights && this.last > this.yours && this.last < this.long - 0.4 && idle(), new Set(), () => this.touch(i), 1.5, 2.2, ['lamp', i]));
  }

  build() {
    const r = CARD.r, back = made([
      ...as('plain', { geometry: new THREE.CylinderGeometry(r + 0.013, r + 0.013, 0.02, 40), matrix: place(0, 0, -0.012, { rx: Math.PI / 2 }), color: '#fff2d2' }),
      ...as('wood', { geometry: softBox(0.385, 0.134, 0.024, 0.011), matrix: place(0, -r - 0.05, -0.006), color: '#a5502f' }), ...as('painted', { geometry: softBox(0.365, 0.114, 0.018, 0.008), matrix: place(0, -r - 0.05, 0.004), color: '#fff6e2' }),
    ]), rim = new THREE.CylinderGeometry(r + 0.032, r + 0.032, 0.008, 40).rotateX(Math.PI / 2);
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), board = i ? new THREE.Mesh(back.geometry, back.material) : back; Object.assign(board.userData, back.userData); board.userData.castShadow = false;
      const face = still(new THREE.Mesh(new THREE.CircleGeometry(r, 36), this.faceOn)), text = sheet(768, 240, 0.35, 0.1094, 4), glow = still(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }))), pale = still(new THREE.Mesh(new THREE.CircleGeometry(r, 36), new THREE.MeshBasicMaterial({ color: '#a08d80', transparent: true, opacity: 0, fog: false })));
      face.userData.uv = face.geometry.getAttribute('uv').clone(); text.mesh.position.set(0, -r - 0.05, 0.0145); glow.position.z = -0.028; pale.position.z = 0.003; group.add(board, face, text.mesh, glow, pale); group.visible = false; group.rotation.order = 'YXZ'; this.root.add(group);
      const card = { i, group, face, text, glow, pale, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(() => this.open(i), card.over, () => this.choose(i), 0.4, 0.52, ['card', i]); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its thing can be chosen. */
  target(open, over, pick, w, h, name) {
    const box = document.createElement('a-entity'); box.setAttribute('geometry', { primitive: 'box', width: w, height: h, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset[name[0]] = name[1];
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) pick(); }); box.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0));
    this.el.appendChild(box); return box;
  }

  /* ---- what is remembered ---- */

  see(number, step, t, lang) {
    if (number !== this.number || t < this.last - 0.4) this.touches = []; super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 0 }, lang);
    this.dances = step.act === 'all'; this.nights = step.act === 'bye'; if (this.dances) this.free = songTimes(step).leaves;
  }
  touch(what) { this.touches.push({ what, at: this.last }); if (this.touches.length > 6) this.touches.shift(); }
  /** Seconds since somebody was touched; a negative number if not. */
  since(what, t) { const p = this.touches.filter((q) => q.what === what && t >= q.at).at(-1); return p ? t - p.at : -1; }
  /** How far lamp `i` burns: those of the steps before burn; this step's is lit when the spark has come. `won`: when the step was won. */
  burns(i, number, t, won) { const own = number - 2; return i < own ? 1 : i > own || own > 5 ? 0 : after(t, won + FLY + FLIGHT - 0.06, 0.5); }

  /* ---- each frame ---- */

  /** `from`: who asks, { x, y, z }; `at`: where the bubble is; `off`, `aside`: how far the court stands from its own numbers; `where`: the places of the dancers in the room. */
  show(t, dt, { from, at, off, aside = 0, where = [] }) {
    this.near = Boolean(this.el.sceneEl.renderer?.xr?.isPresenting); this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours; if (this.playing && !this.cards.length) this.build(); this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, from, from, at);
    this.dancers.forEach((h, i) => { const p = where[i]; if (p && h.object3D) { h.object3D.position.set(p[0], p[1], p[2]); h.object3D.rotation.y = Math.atan2(-p[0], 0.22 - p[2]); } }); this.lampHits.forEach((h, i) => { const [x, y, z] = LAMPS[i]; h.object3D?.position.set(x + aside, y + 0.8, z + off + 0.3); });
    if (t > W) {
      // Sparks at the card; one flies over the court to the next lamp.
      const big = !this.won?.alone, i = this.step.game.right, [cx, cy, cz] = this.at(i); A.set(cx, cy + 0.05, cz + 0.08); this.burst(t - W - 0.05, A, big ? 60 : 44, 0.5); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); }
      const lamp = LAMPS[this.number - 2]; if (lamp) { const k = (t - W - FLY) / FLIGHT; B.set(lamp[0] + aside, lamp[1] + 1.0, lamp[2] + off + 0.15); this.spark(k, A, B); if (k > 0.95) this.burst(t - W - FLY - FLIGHT, B, 40, 1.7); }
    }
    const last = this.touches.at(-1); if (last && this.nights) { const [x, y, z] = LAMPS[last.what]; B.set(x + aside, y + 1, z + off + 0.2); this.burst(t - last.at - 0.05, B, 60, 2.6); } if (last && this.rangTouch !== last) { this.rangTouch = last; this.chime(B.set(0, 1.2, -2), false); } this.fire.end(); this.halo.end();
  }
  /** A small fire with a tail: over the heads and down into the niche. */
  spark(k, from, to) {
    if (k <= 0 || k > 1.3) return; const mid = [mix(from.x, to.x, 0.35), Math.max(from.y, to.y) + 1.3, mix(from.z, to.z, 0.35)];
    for (let i = 12; i >= 0; i -= 1) { const q = k - i * 0.026; if (q <= 0 || q > 1) continue; const e = q * q * (3 - 2 * q) * 0.55 + q * 0.45, m = 1 - e, x = m * m * from.x + 2 * m * e * mid[0] + e * e * to.x, y = m * m * from.y + 2 * m * e * mid[1] + e * e * to.y, z = m * m * from.z + 2 * m * e * mid[2] + e * e * to.z, far = mix(1, 3.4, e), fade = (1 - i / 13) ** 1.4, s = (i ? 0.13 * fade : 0.24) * far; this.halo.add(x, y, z, s * 1.5, s * 1.5, i ? '#ffb43a' : '#ffa92a', i ? 0.6 * fade : 0.95); this.fire.add(x, y, z + 0.02, s, s, i ? '#ffd46a' : '#fff3c4', i ? 0.7 * fade : 1, k * 4 + i); }
  }
  /** Where card `i` stands: in one straight row, flat on the screen; in a headset (`near`) turned a little, so that it is flat to the eyes. */
  at(i) { if (this.front) return [LOW.side + (i - 1) * LOW.x, LOW.y, LOW.z + 0.07 * Math.abs(i - 1)]; const x = CARD.side + (i - 1) * CARD.x, k = this.size(); return [x * k, 1.26 - (this.number === 2 ? 0.55 : 0.46) * k, 0.22 - (0.22 - CARD.z - (this.near ? 0.12 * (i - 1) : 0)) * k]; }
  /** While he sits on his wall the straw lies where the cards would be: there they come before it, smaller and nearer, and look just as large. */
  size() { return this.front ? LOW.size : this.number === 2 ? 0.72 : 1; }
  /** In a headset there is no line of text below: the row lies in front of the straw, so nobody can stand before a card. */
  get front() { return this.near && this.number !== 2; }

  card(card, t, dt) {
    const { i, group, glow, pale, face, text } = card, E = this.yours, W = this.right, game = this.step.game, mine = i === game?.right, f = game?.cards?.[i] ?? 0;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, up = t ? pop(t, E + RISE + i * 0.13, 0.55) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.15, 0.45) : after(t, W, 0.4), big = mine ? during(t, W, W + 1.5, 0.2) : 0, size = up * (1 - leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = size > 0.01;
    const [cx, cy, cz] = this.at(i), x = cx, y = cy - 0.3 * (1 - clamp01(up)) - 0.055 * sink - 0.1 * leave + 0.03 * big, z = cz - 0.07 * sink + 0.03 * big;
    group.position.set(x, y, z); const lean = this.front ? LOW.lean : this.near ? CARD.lean : -0.08, turn = this.front ? LOW.turn - 0.22 * (i - 1) : this.near ? CARD.turn : 0; group.rotation.set(lean, turn, sink > 0 ? 0.05 * Math.sin((t - miss) * 9) * Math.exp(-(t - miss) * 2) : 0); group.scale.setScalar(Math.max(0.001, this.size() * size * (1 - 0.13 * sink) * (1 + 0.08 * card.warm + 0.12 * big)));
    if (card.hit.object3D) { card.hit.object3D.position.set(x, y - 0.045, z); card.hit.object3D.rotation.order = 'YXZ'; card.hit.object3D.rotation.set(lean, turn, 0); card.hit.object3D.scale.setScalar(this.front ? LOW.size : 1); }
    if (!group.visible) return; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine; pale.visible = sink > 0.01; pale.material.opacity = 0.6 * sink; if (shine > 0.02) this.halo.add(x, y, z - 0.05, 0.85, 0.85, '#ffb02e', 0.6 * shine);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((f % COLS) + was.getX(k)) / COLS, (ROWS - 1 - Math.floor(f / COLS) + was.getY(k)) / ROWS); uv.needsUpdate = true; }
    text.mesh.material.opacity = mix(1, 0.4, sink); const word = this.game.names[f], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 40, canvas.height - 20, s, 1), least = Math.min(...game.cards.map((q) => (one(this.game.names[q], 178)?.step ?? 178) / (ink ? 1.34 : 1.16))), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }

  /** Which line is up at second `t`. */
  line(t) {
    const E = this.yours, W = this.right, game = this.game; if (!game) return null;
    if (this.dances) { const { ring } = songTimes(this.step); return t < 5 ? { text: game.ask, from: 0.7, to: this.step.first + 0.1 } : { text: game.ask, from: ring.a + 0.35, to: ring.b + 0.5 }; } if (this.nights) return { text: game.ask, from: E + 0.15, to: this.long - 0.2 };
    if (!this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: this.long - 0.15 }; const X = this.wrong; return t >= X && t < X + 3.2 ? { text: game.wrong, from: X + 0.1, to: X + 3.2 } : { text: game.ask, from: t >= X ? X + 3.2 : E + 0.15, to: Infinity };
  }

  remove() { super.remove(); for (const h of [...this.dancers, ...this.lampHits]) h.remove(); this.faceOn.dispose(); this.map.dispose(); }
}
