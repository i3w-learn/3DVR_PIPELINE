/**
 * The game of "तितली रानी" (phulwari.js): "Open the buds".
 *
 * After four of the lines one small thing is asked, and three round cards come up between
 * the two children, over Titli Rani, who sits below and looks up at them: a picture and
 * one word each, so a child who cannot read can play. The right one sends a golden spark
 * to the twig, and one more bud opens there: four questions, four blossoms, and in the
 * last step she rests among them. A card that does not fit only shakes its head and
 * steps back. Nobody has to play: the right card lights by itself.
 *
 * It is the game of the magic words (jadukhel.js: what is remembered, how a card is chosen,
 * the bubble, sparkles, bells). The pictures are photographs of the lesson's own things and
 * of real models, on one sheet (textures/titli_cards.jpg, taken by
 * tools/build/titli-cards.js). Every sentence comes from GAME in tools/build/kavitatitli.js.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { as, finished as made, softBox } from './finish-kit.js';
import { place } from './terrain.js';
import { after, clamp01, during, mix } from './phulwari-stuff.js';
import { BUDS } from './phulwari-swarm.js';

const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
const still = (m) => { m.userData.castShadow = false; m.userData.receiveShadow = false; return m; };
/** Three cards in one straight row, flat to the child's eyes, in the free air between the two faces. */
export const CARD = { x: 0.6, y: 1.82, z: -1.86, r: 0.165, size: 1.36 };
const RISE = 0.7, INK = '#4a2211', COLS = 4, ROWS = 3, FLY = 0.4, FLIGHT = 1.2, A = new THREE.Vector3(), B = new THREE.Vector3();
/** The steps with a question: which bud belongs to each. */
export const ASKS = ['queen', 'wings', 'flower', 'nectar'];

export class PhulKhel extends Khel {
  constructor({ el, root }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false; this.map = new THREE.TextureLoader().load('assets/textures/titli_cards.jpg', () => { this.ready = true; }); this.map.colorSpace = THREE.SRGBColorSpace; this.map.anisotropy = 8; this.faceOn = new THREE.MeshBasicMaterial({ map: this.map, fog: false, toneMapped: false }); this.build(); this.bubble.mesh.material.depthTest = false;
  }
  build() {
    const r = CARD.r, back = made([
      ...as('plain', { geometry: new THREE.CylinderGeometry(r + 0.014, r + 0.014, 0.02, 44), matrix: place(0, 0, -0.012, { rx: Math.PI / 2 }), color: '#fff6de' }),
      ...as('painted', { geometry: softBox(0.372, 0.132, 0.03, 0.011), matrix: place(0, -r - 0.05, -0.006), color: '#7f9d4a' }), ...as('painted', { geometry: softBox(0.354, 0.114, 0.026, 0.008), matrix: place(0, -r - 0.05, 0.004), color: '#fff8e6' }),
    ]), rim = new THREE.CylinderGeometry(r + 0.034, r + 0.034, 0.008, 44).rotateX(Math.PI / 2);
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), board = i ? new THREE.Mesh(back.geometry, back.material) : back; Object.assign(board.userData, back.userData); board.userData.castShadow = false;
      const face = still(new THREE.Mesh(new THREE.CircleGeometry(r, 40), this.faceOn)), text = sheet(768, 240, 0.342, 0.1069, 4), glow = still(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }))), pale = still(new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ color: '#b9b79a', transparent: true, opacity: 0, fog: false })));
      face.userData.uv = face.geometry.getAttribute('uv').clone(); text.mesh.position.set(0, -r - 0.05, 0.019); glow.position.z = -0.028; pale.position.z = 0.003; group.add(board, face, text.mesh, glow, pale); group.visible = false; group.rotation.order = 'YXZ'; this.root.add(group);
      const card = { i, group, face, text, glow, pale, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(card); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'), open = () => this.open(card.i); box.setAttribute('geometry', { primitive: 'box', width: 0.4, height: 0.5, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) this.choose(card.i); }); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }

  see(number, step, t, lang) { letters(lang); super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 0 }, lang); }
  /** How far bud `n` is open at second `t` of the step with this act: those of the steps before are open, this one's opens when the spark has come. */
  opened(n, steps, i, t, won) { const own = steps.findIndex((s) => s.act === ASKS[n]); return own < i ? 1 : own > i ? 0 : after(t, won + FLY + FLIGHT - 0.06, 1.1); }
  /** What everybody looks at while a card is to be chosen: the one a pointer is on, or the row; and how much. */
  get sight() { if (!this.playing) return null; const t = this.last, k = during(t, this.yours + RISE, Math.min(this.right + 1.2, 1e6), 0.4), over = this.right < Infinity ? this.step.game.right : this.cards.findIndex((c) => c.warm > 0.4); return k > 0 ? { to: over >= 0 ? this.at(over) : [0.5 * Math.sin(t * 0.8), CARD.y, CARD.z], k } : null; }

  /* ---- each frame ---- */

  show(t, dt, { at, off }) {
    this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours; this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, null, null, at);
    if (this.playing && t > W) {
      // Sparks at the card; one flies to the twig, and there a bud opens.
      const big = !this.won?.alone, [cx, cy, cz] = this.at(this.step.game.right); A.set(cx, cy, cz + 0.08); this.burst(t - W - 0.05, A, big ? 52 : 38, 0.42); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); }
      const [x, y, z] = BUDS[ASKS.indexOf(this.step.act)]; B.set(x + off.x, y + off.y, z + off.z + 0.1); this.spark((t - W - FLY) / FLIGHT, A, B); this.burst(t - W - FLY - FLIGHT, B, 26, 0.36);
    } this.fire.end(); this.halo.end();
  }
  /** A small golden light with a tail, in a bow from the card to the twig. */
  spark(k, from, to) { if (k <= 0 || k > 1.3) return; const mid = [mix(from.x, to.x, 0.3), Math.max(from.y, to.y) + 0.5, mix(from.z, to.z, 0.4) + 0.15]; for (let i = 12; i >= 0; i -= 1) { const q = k - i * 0.024; if (q <= 0 || q > 1) continue; const e = q * q * (3 - 2 * q) * 0.55 + q * 0.45, m = 1 - e, p = ['x', 'y', 'z'].map((c, n) => m * m * from[c] + 2 * m * e * mid[n] + e * e * to[c]), fade = (1 - i / 13) ** 1.4, s = i ? 0.12 * fade : 0.2; this.halo.add(...p, s * 1.5, s * 1.5, i ? '#ffb43a' : '#ffa92a', i ? 0.6 * fade : 0.95); this.fire.add(p[0], p[1], p[2] + 0.02, s, s, i ? '#ffd46a' : '#fff3c4', i ? 0.7 * fade : 1, k * 4 + i); } }
  at(i) { return [(i - 1) * CARD.x, CARD.y, CARD.z]; }

  card(card, t, dt) {
    const { i, group, glow, pale, face, text } = card, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, f = game?.cards?.[i] ?? 0;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, up = t ? pop(t, E + RISE + i * 0.13, 0.55) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.15, 0.45) : after(t, W, 0.4), big = mine ? during(t, W, W + 1.5, 0.2) : 0, size = up * (1 - leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = size > 0.01; const [cx, cy, cz] = this.at(i), x = cx, y = cy - 0.2 * (1 - clamp01(up)) - 0.05 * sink - 0.06 * leave + 0.02 * big + 0.008 * Math.sin(this.last * 1.6 + i * 1.3), z = cz - 0.1 * sink + 0.04 * big;
    // One that does not fit shakes its head, kindly.
    group.position.set(x, y, z); group.rotation.set(-0.04, sink > 0 ? 0.42 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0, 0); group.scale.setScalar(Math.max(0.001, CARD.size * size * (1 - 0.14 * sink) * (1 + 0.07 * card.warm + 0.1 * big)));
    if (card.hit.object3D) { card.hit.object3D.position.set(x, y - 0.06, z); card.hit.object3D.scale.setScalar(CARD.size); }
    if (!group.visible || !game) return; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine; pale.visible = sink > 0.01; pale.material.opacity = 0.62 * sink; if (shine > 0.02) this.halo.add(x, y, z - 0.05, 1.0, 1.0, '#ffb02e', 0.55 * shine);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((f % COLS) + was.getX(k)) / COLS, (ROWS - 1 - Math.floor(f / COLS) + was.getY(k)) / ROWS); uv.needsUpdate = true; }
    text.mesh.material.opacity = mix(1, 0.4, sink); const word = this.game.names[f], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 40, canvas.height - 20, s, 1), least = Math.min(...game.cards.map((q) => (one(this.game.names[q], 178)?.step ?? 178) / (ink ? 1.34 : 1.16))), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }

  /** Which line is up at second `t`. */
  line(t) { const E = this.yours, W = this.right, game = this.game; if (!game || !this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: Math.min(W + 3.6, this.long - 0.15) }; const X = this.wrong; return t >= X && t < X + 2.8 ? { text: game.wrong, from: X + 0.1, to: X + 2.8 } : { text: game.ask, from: t >= X ? X + 2.8 : E + 0.15, to: Infinity }; }
  remove() { super.remove(); this.faceOn.dispose(); this.map.dispose(); }
}
