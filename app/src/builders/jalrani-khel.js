/**
 * The game of "मछली जल की रानी है": "Open the lotus flowers".
 *
 * After each line one of the two children asks one small thing, and three round
 * cards rise before the old stones with a picture and a word, so a child who cannot
 * read can play. The right one sends a spark over the pond, and one more great lotus
 * bud opens: five lines, five flowers, and in the evening all of them glow. After
 * that the child plays freely with all that answers a touch (jalrani-touch.js).
 *
 * It is the game of the magic words (jadukhel.js: what is remembered, how a card is
 * chosen, the bubble, sparkles, bells) and of the fort (kila-khel.js). Nobody has to
 * play: the right card lights by itself. The pictures are photographs of the
 * lesson's own things and of real models, on one sheet (textures/jalrani_cards.jpg,
 * taken by tools/build/jalrani-cards.js). Every sentence comes from GAME in
 * tools/build/kavitamachhli.js.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { as, finished as made, softBox } from './finish-kit.js';
import { place } from './terrain.js';
import { FLOWERS } from './jalrani-green.js';
import { Touch } from './jalrani-touch.js';
import { LEVEL, clamp01, mix, smooth, after, during } from './jalrani-stuff.js';

/** From half its size to all of it, a little over and back. */
const grown = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return 0.5 + 0.5 * (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2); };
const still = (m) => { m.userData.castShadow = false; m.userData.receiveShadow = false; return m; };

/** Three cards in one row, flat to the child's eyes, before the stones under the children's feet; in a headset low and near before the child, lying back a little. */
const CARD = { side: 0.655, x: 0.272, y: 0.838, z: -0.86, r: 0.165, size: 0.62, lean: -0.1 }, LOW = { side: 0.36, x: 0.35, y: 0.66, z: -0.66, size: 0.84, lean: -0.42, turn: -0.26 }, RISE = 0.7, INK = '#14405c', COLS = 6, ROWS = 3;
/** From the card to the flower: when the spark leaves, and how long it flies. */
export const FLY = 0.4, FLIGHT = 1.2;
const A = new THREE.Vector3(), B = new THREE.Vector3();
/** For whom a little gold goes up when it is touched, how much, and how far over the place. */
const GOLD = { boy: [0.6, 0.66, -0.1], girl: [0.6, 0.66, -0.1], frog: [0.6, 0.1, 0], turtle: [0.6, 0.1, 0.1], flower: [0.6, 0.04, 0], lamp: [1, 0.08, 0.1] };

export class JalKhel extends Khel {
  constructor({ el, root, judge }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false;
    const map = this.map = new THREE.TextureLoader().load('assets/textures/jalrani_cards.jpg'); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; this.faceOn = new THREE.MeshBasicMaterial({ map, fog: false, toneMapped: false });
    this.touch = new Touch((...a) => this.target(...a), judge);
  }

  build() {
    const r = CARD.r, back = made([
      ...as('plain', { geometry: new THREE.CylinderGeometry(r + 0.013, r + 0.013, 0.02, 26), matrix: place(0, 0, -0.012, { rx: Math.PI / 2 }), color: '#fff6e0' }),
      ...as('painted', { geometry: softBox(0.385, 0.134, 0.024, 0.011, 1), matrix: place(0, -r - 0.05, -0.006), color: '#d4567e' }), ...as('painted', { geometry: softBox(0.365, 0.114, 0.018, 0.008, 1), matrix: place(0, -r - 0.05, 0.004), color: '#fffaf0' }),
    ]), rim = new THREE.CylinderGeometry(r + 0.032, r + 0.032, 0.008, 26).rotateX(Math.PI / 2);
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), stuff = back.material.clone(); stuff.onBeforeCompile = back.material.onBeforeCompile; stuff.customProgramCacheKey = () => 'jalrani-card'; stuff.transparent = true; stuff.side = THREE.FrontSide; const board = still(new THREE.Mesh(back.geometry, stuff)), front = this.faceOn.clone(); front.transparent = true; board.renderOrder = 7.4;
      const face = still(new THREE.Mesh(new THREE.CircleGeometry(r, 32), front)), text = sheet(768, 240, 0.35, 0.1094, 9), glow = still(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }))), pale = still(new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: '#8a9aa0', transparent: true, opacity: 0, fog: false })));
      face.userData.uv = face.geometry.getAttribute('uv').clone(); text.mesh.position.set(0, -r - 0.05, 0.0145); glow.position.z = -0.028; pale.position.z = 0.003; face.renderOrder = 7.6; glow.renderOrder = 7.2; pale.renderOrder = 9; group.add(board, face, text.mesh, glow, pale); group.visible = false; group.rotation.order = 'YXZ'; group.traverse((o) => { o.frustumCulled = false; }); this.root.add(group);
      const card = { i, group, board, face, text, glow, pale, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(() => this.open(i), () => this.choose(i), 0.38, 0.5, ['card', i], card.over); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its thing can be chosen. */
  target(open, pick, w, h, name, over = new Set()) {
    const box = document.createElement('a-entity'); box.setAttribute('geometry', { primitive: 'box', width: w, height: h, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset[name[0]] = name[1];
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', (e) => { if (open()) pick(e); }); box.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0));
    this.el.appendChild(box); return box;
  }

  /* ---- what is remembered ---- */

  see(number, step, t, lang) {
    this.touch.see(number, t, step.length); super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 0 }, lang);
    this.dances = step.act === 'together'; this.nights = step.act === 'bye';
  }
  /** How far flower `i` is open: those of the steps before are; this step's opens when the spark has come. `won`: when the step was won. */
  blooms(i, number, t, won) { const own = number - 2; return i < own ? 1 : i > own || own > 4 ? (own > 4 ? 1 : 0) : after(t, won + FLY + FLIGHT - 0.1, 1.3); }

  /* ---- each frame ---- */

  /** `from`: who asks, { x, y, z }; `at`: where the bubble is; `set`: where the pond stands; `places`: where all is that can be touched, in the room. */
  show(t, dt, { from, at, set, places = {} }) {
    this.near = Boolean(this.el.sceneEl.renderer?.xr?.isPresenting) || Boolean(this.asIfWorn); this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours; if (this.playing && !this.cards.length) this.build(); this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, from, from, at);
    this.touch.show(t, dt, places, set, this.halo);
    if (t > W) {
      // Sparks at the card; one flies over the pond to the next bud.
      const big = !this.won?.alone, i = this.step.game.right, [cx, cy, cz] = this.at(i), k0 = this.front ? 1 : 0.62; A.set(cx, cy + 0.03, cz + 0.06); this.burst(t - W - 0.05, A, big ? 56 : 40, 0.5 * k0); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); }
      const f = FLOWERS[this.number - 2]; if (f) { const k = (t - W - FLY) / FLIGHT; B.set(f.x + set.x, LEVEL + f.up + 0.13 + set.y, f.z + set.z + 0.1); this.spark(k, A, B); if (k > 0.95) this.burst(t - W - FLY - FLIGHT, B, 44, 0.85); }
    }
    for (const q of this.touch.recent(t).slice(-4)) { const g = GOLD[q.what.replace(/\d+$/, '')], p = this.touch.place(q.what); if (!g || !p) continue; B.set(p[0], p[1] + g[1], p[2] + g[2]); this.gold(q.s, B, g[0]); } { const q = this.touch.list.at(-1); if (q && q !== this.rangTouch) { this.rangTouch = q; const p = this.touch.place(q.what); if (p && q.what !== 'water' && (this.nights || this.dances) && t > this.yours) this.chime(B.set(...p), false); } } this.fire.end(); this.halo.end();
  }
  /** A little gold goes up from a place, and falls. */
  gold(s, p, big) { if (s < 0 || s > 2.4) return; for (let n = 0; n < 26; n += 1) { const q = s - 0.02 * n, a = n * 2.399963, k = q / 1.7; if (q <= 0 || k >= 1) continue; const out = (0.05 + 0.16 * ((n * 0.37) % 1)) * big, y = (0.75 + 0.35 * ((n * 0.61) % 1)) * big * q - 0.42 * q * q, w = 0.05 * big * (1 - k * 0.6) * (0.7 + 0.5 * Math.sin(q * 15 + n)); this.fire.add(p.x + Math.cos(a) * out * (0.4 + q), p.y + y, p.z + Math.sin(a) * out * 0.5, w, w, n % 3 ? '#ffd257' : '#fff0b8', 1 - k, n + q * 2); } this.halo.add(p.x, p.y + 0.05, p.z, 0.55 * big, 0.55 * big, '#ffc040', 0.6 * during(s, 0, 1.3, 0.35)); }
  /** A small fire with a tail: over the water, and down into the flower. */
  spark(k, from, to) {
    if (k <= 0 || k > 1.3) return; const mid = [mix(from.x, to.x, 0.4), Math.max(from.y, to.y) + 0.62, mix(from.z, to.z, 0.35)], one = this.front ? 1.2 : 1;
    for (let i = 12; i >= 0; i -= 1) { const q = k - i * 0.026; if (q <= 0 || q > 1) continue; const e = q * q * (3 - 2 * q) * 0.55 + q * 0.45, m = 1 - e, x = m * m * from.x + 2 * m * e * mid[0] + e * e * to.x, y = m * m * from.y + 2 * m * e * mid[1] + e * e * to.y, z = m * m * from.z + 2 * m * e * mid[2] + e * e * to.z, far = mix(0.7, 1.35, e) * one, fade = (1 - i / 13) ** 1.4, s = (i ? 0.11 * fade : 0.2) * far; this.halo.add(x, y, z, s * 1.5, s * 1.5, i ? '#ff9ac0' : '#ffa92a', i ? 0.6 * fade : 0.95); this.fire.add(x, y, z + 0.02, s, s, i ? '#ffd46a' : '#fff3c4', i ? 0.7 * fade : 1, k * 4 + i); }
  }
  /** What is asked grows like the cards, from half its size in a soft light. */
  talk(t, from, answers, at) {
    super.talk(t, from, answers, at); const { mesh } = this.bubble, line = this.line(t); if (!mesh.visible || !line) return; const up = (mesh.position.y - at.y) / mesh.scale.x, s = grown(t, line.from, 0.42) * (at.size ?? 1); mesh.scale.setScalar(s); mesh.position.set(at.x, at.y + up * s, mesh.position.z); mesh.material.transparent = true; mesh.material.opacity = after(t, line.from, 0.24) * (1 - after(t, line.to - 0.2, 0.18));
  }
  get front() { return this.near; }
  /** Where card `i` stands. */
  at(i) { return this.front ? [LOW.side + (i - 1) * LOW.x, LOW.y, LOW.z + 0.07 * Math.abs(i - 1)] : [CARD.side + (i - 1) * CARD.x, CARD.y, CARD.z]; }

  card(card, t, dt) {
    const { i, group, glow, pale, face, text } = card, E = this.yours, W = this.right, game = this.step.game, mine = i === game?.right, f = game?.cards?.[i] ?? 0, own = this.front ? LOW.size : CARD.size;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, from = E + RISE + i * 0.13, up = t ? after(t, from, 0.32) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.15, 0.4) : after(t, W, 0.34), big = mine ? during(t, W, W + 1.5, 0.2) : 0, there = up * (1 - leave), size = grown(t, from, 0.5) * (1 + (mine ? 0.12 : -0.06) * leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = there > 0.01;
    const [cx, cy, cz] = this.at(i), y = cy + own * (-0.1 * (1 - up) - 0.055 * sink + 0.03 * big), z = cz - 0.07 * sink + 0.03 * big;
    group.position.set(cx, y, z); const lean = this.front ? LOW.lean : CARD.lean, turn = this.front ? LOW.turn - 0.22 * (i - 1) : 0; group.rotation.set(lean, turn, sink > 0 ? 0.05 * Math.sin((t - miss) * 9) * Math.exp(-(t - miss) * 2) : 0); group.scale.setScalar(Math.max(0.001, own * size * (1 - 0.13 * sink) * (1 + 0.06 * card.warm + 0.1 * big)));
    if (card.hit.object3D) { card.hit.object3D.position.set(cx, y - 0.045 * own, z); card.hit.object3D.rotation.order = 'YXZ'; card.hit.object3D.rotation.set(lean, turn, 0); card.hit.object3D.scale.setScalar(own); }
    if (!group.visible) return; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * there; pale.visible = sink > 0.01; pale.material.opacity = 0.6 * sink * there; card.board.material.opacity = face.material.opacity = there; if (shine > 0.02) this.halo.add(cx, y, z - 0.05, 0.85 * own, 0.85 * own, '#ffb02e', 0.6 * shine * there);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((f % COLS) + was.getX(k)) / COLS, (ROWS - 1 - Math.floor(f / COLS) + was.getY(k)) / ROWS); uv.needsUpdate = true; }
    text.mesh.material.opacity = mix(1, 0.4, sink) * there; const word = this.game.names[f], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 40, canvas.height - 20, s, 1), least = Math.min(...game.cards.map((q) => (one(this.game.names[q], 178)?.step ?? 178) / (ink ? 1.34 : 1.16))), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }

  /** Which line is up at second `t`. */
  line(t) {
    const E = this.yours, W = this.right, game = this.game; if (!game) return null;
    if (this.dances) { const [a, b] = this.step.at.music[1]; return t < this.step.at.ends ? { text: game.ask, from: a + 0.75, to: b - 0.2 } : { text: game.ask, from: this.step.at.ends - 1.2, to: this.long - 0.15 }; } if (this.nights) return { text: game.ask, from: E + 0.15, to: this.long - 0.2 };
    if (!this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: this.long - 0.15 }; const X = this.wrong; return t >= X && t < X + 3.2 ? { text: game.wrong, from: X + 0.1, to: X + 3.2 } : { text: game.ask, from: t >= X ? X + 3.2 : E + 0.15, to: Infinity };
  }

  remove() { super.remove(); this.touch.remove(); this.faceOn.dispose(); this.map.dispose(); }
}
