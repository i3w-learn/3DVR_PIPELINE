/**
 * The game of "Day and night" (jheel.js): "Light the lamps".
 *
 * After four of the lines one small thing is asked, and three round cards come up in one straight row in the free sky over the two
 * children: a picture and one word each, so a child who cannot read can play. The right one sends a golden spark over the
 * water, and one more lamp begins to swim with a light: four questions, four lamps, and they are still there in the morning.
 * A card that does not fit only shakes its head and steps back. Nobody has to play: the right card answers by itself.
 *
 * It is the game of the magic words (jadukhel.js: what is remembered, how a card is chosen, the bubble, sparkles, bells). The
 * pictures are photographs of the lesson's own things, on one sheet (textures/jheel_cards.jpg, taken by tools/build/jheel-cards.js).
 * Every sentence comes from ASK in tools/build/daynight.js. Registers nothing.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { as, finished as made, softBox } from './finish-kit.js';
import { place } from './terrain.js';
import { LAMPS } from './jheel-lamps.js';
import { WATER, after, clamp01, during, mix, pop } from './jheel-stuff.js';

const still = (m) => { m.userData.castShadow = false; m.userData.receiveShadow = false; return m; };
const RISE = 0.7, INK = '#232a5c', COLS = 4, ROWS = 3, FLY = 0.4, FLIGHT = 1.3, r = 0.165, A = new THREE.Vector3(), B = new THREE.Vector3();
/** The acts with a question: which lamp belongs to each. */
export const ASKS = ['sun', 'play', 'moon', 'sleep'];
/** Where the middle card stands from the child's eyes, how far apart they are, and how large: on a flat screen, and through a headset. So high that the sun and the moon stand whole under it. */
const ROW = { flat: { x: -0.72, y: 0.984, z: -1.75, apart: 0.54, size: 1.26, bubble: [-0.72, 1.233, -1.77, 0.94], lines: 1, letters: 94 }, lens: { x: -0.2, y: 2.085, z: -1.62, apart: 0.46, size: 1.06, bubble: [-0.2, 2.37, -1.64, 0.6], lines: 4, letters: 122 } };

export class JheelKhel extends Khel {
  constructor({ el, root, eye }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.eye = eye; this.paper.visible = false; this.map = new THREE.TextureLoader().load('assets/textures/jheel_cards.jpg', () => { this.ready = true; }, undefined, () => { this.ready = true; }); this.map.colorSpace = THREE.SRGBColorSpace; this.map.anisotropy = 8; this.faceOn = new THREE.MeshBasicMaterial({ map: this.map, fog: false, toneMapped: false }); this.build(); this.bubble.mesh.material.depthTest = false;
  }
  build() {
    const back = made([...as('plain', { geometry: new THREE.CylinderGeometry(r + 0.014, r + 0.014, 0.02, 36), matrix: place(0, 0, -0.012, { rx: Math.PI / 2 }), color: '#fff6de' }), ...as('painted', { geometry: softBox(0.386, 0.138, 0.03, 0.011, 1), matrix: place(0, -r - 0.05, -0.006), color: '#3c5aa0' }), ...as('painted', { geometry: softBox(0.366, 0.118, 0.026, 0.008, 1), matrix: place(0, -r - 0.05, 0.004), color: '#fff8e6' })]), rim = new THREE.CylinderGeometry(r + 0.034, r + 0.034, 0.008, 36).rotateX(Math.PI / 2);
    /* They are read at noon and at midnight: their own light, not the hour's. */ back.material = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false });
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), board = i ? new THREE.Mesh(back.geometry, back.material) : back; Object.assign(board.userData, back.userData); board.userData.castShadow = false; board.userData.receiveShadow = false;
      const face = still(new THREE.Mesh(new THREE.CircleGeometry(r, 36), this.faceOn)), text = sheet(768, 256, 0.354, 0.118, 4), glow = still(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }))), pale = still(new THREE.Mesh(new THREE.CircleGeometry(r, 36), new THREE.MeshBasicMaterial({ color: '#aab2c4', transparent: true, opacity: 0, fog: false })));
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
  /** How far lamp `n` is alight at second `t` of the step: those of the steps before are, this one's when the spark has come. */
  alight(n, steps, i, t, won) { const own = steps.findIndex((s) => s.act === ASKS[n]); return own < i ? 1 : own > i ? 0 : after(t, won + FLY + FLIGHT - 0.06, 0.9); }
  /** The room the cards and the bubble take: left, low, right, high, and how far off. */
  place(lens) { const { x, y, z, apart, size, bubble } = lens ? ROW.lens : ROW.flat, up = lens ? 0 : this.eye.y, side = apart + 0.2 * size; return [this.eye.x + x - side, up + y - 0.29 * size, this.eye.x + x + side, up + bubble[1] + (lens ? 0.26 : 0.2), this.eye.z + z]; }
  /** What the two look at while a card is to be chosen, and how much. */
  get sight() { if (!this.playing) return null; const t = this.last, k = during(t, this.yours + RISE, Math.min(this.right + 0.9, 1e6), 0.4), over = this.right < Infinity ? this.step.game.right : this.cards.findIndex((c) => c.warm > 0.4); return k > 0 ? { to: this.at(over >= 0 ? over : 1 + 0.8 * Math.sin(t * 0.8)), k } : null; }

  show(t, dt, { lens, off }) {
    const how_ = lens ? ROW.lens : ROW.flat; if (how_ !== this.how) this.bubble.says = ''; this.how = how_; const { eye, how } = this, [bx, by, bz, size] = how.bubble; this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours; this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, null, null, { x: eye.x + bx, y: lens ? by : eye.y + by, z: eye.z + bz, size, most: how.lines, px: how.letters });
    if (this.playing && t > W) {
      const big = !this.won?.alone, [cx, cy, cz] = this.at(this.step.game.right); A.set(cx, cy, cz + 0.08); this.burst(t - W - 0.05, A, big ? 44 : 32, 0.4); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); }
      const [x, z] = LAMPS[ASKS.indexOf(this.step.act)]; B.set(x + off.x, WATER + 0.18 + off.y, z + off.z); this.spark((t - W - FLY) / FLIGHT, A, B); this.burst(t - W - FLY - FLIGHT, B, 22, 0.55);
    } this.fire.end(); this.halo.end();
  }
  /** A small golden light with a tail, in a bow from the card to the lamp. */
  spark(k, from, to) { if (k <= 0 || k > 1.3) return; const mid = [mix(from.x, to.x, 0.5), Math.max(from.y, to.y) + 0.35, mix(from.z, to.z, 0.5)]; for (let i = 12; i >= 0; i -= 1) { const q = k - i * 0.024; if (q <= 0 || q > 1) continue; const e = q * q * (3 - 2 * q) * 0.55 + q * 0.45, m = 1 - e, p = ['x', 'y', 'z'].map((c, n) => m * m * from[c] + 2 * m * e * mid[n] + e * e * to[c]), fade = (1 - i / 13) ** 1.4, s = (i ? 0.12 * fade : 0.2) * mix(1, 2.6, e); this.halo.add(...p, s * 1.5, s * 1.5, i ? '#ffb43a' : '#ffa92a', i ? 0.6 * fade : 0.95); this.fire.add(p[0], p[1], p[2] + 0.02, s, s, i ? '#ffd46a' : '#fff3c4', i ? 0.7 * fade : 1, k * 4 + i); } }
  at(i) { const { eye, how = ROW.flat } = this, lens = how === ROW.lens; return [eye.x + how.x + (i - 1) * how.apart, lens ? how.y : eye.y + how.y, eye.z + how.z]; }

  card(card, t, dt) {
    const { i, group, glow, pale, face, text } = card, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, f = game?.cards?.[i] ?? 0;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, up = t ? pop(t, E + RISE + i * 0.13, 0.55) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.15, 0.45) : after(t, W, 0.4), big = mine ? during(t, W, W + 1.5, 0.2) : 0, size = up * (1 - leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = size > 0.01; const [cx, cy, cz] = this.at(i), x = cx, y = cy - 0.2 * (1 - clamp01(up)) - 0.05 * sink - 0.06 * leave + 0.02 * big + 0.008 * Math.sin(this.last * 1.6 + i * 1.3), z = cz - 0.1 * sink + 0.04 * big;
    // One that does not fit shakes its head, kindly.
    group.position.set(x, y, z); group.rotation.set(0, sink > 0 ? 0.42 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0, 0); group.scale.setScalar(Math.max(0.001, this.how.size * size * (1 - 0.14 * sink) * (1 + 0.07 * card.warm + 0.08 * big)));
    if (card.hit.object3D) { card.hit.object3D.position.set(x, y - 0.06, z); card.hit.object3D.scale.setScalar(this.how.size); }
    if (!group.visible || !game) return; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine; pale.visible = sink > 0.01; pale.material.opacity = 0.62 * sink; if (shine > 0.02) this.halo.add(x, y, z - 0.05, 0.95, 0.95, '#ffb02e', 0.5 * shine);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((f % COLS) + was.getX(k)) / COLS, (ROWS - 1 - Math.floor(f / COLS) + was.getY(k)) / ROWS); uv.needsUpdate = true; }
    text.mesh.material.opacity = mix(1, 0.4, sink); const word = this.game.names[f], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 36, canvas.height - 16, s, 1), least = Math.min(...game.cards.map((q) => (one(this.game.names[q], 200)?.step ?? 200) / (ink ? 1.34 : 1.16))), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }
  /** Which line is up at second `t`. */
  line(t) { const E = this.yours, W = this.right, game = this.game; if (!game || !this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: Math.min(W + 3.4, this.long - 0.15) }; const X = this.wrong; return t >= X && t < X + 2.8 ? { text: game.wrong, from: X + 0.1, to: X + 2.8 } : { text: game.ask, from: t >= X ? X + 2.8 : E + 0.15, to: Infinity }; }
  remove() { super.remove(); this.faceOn.dispose(); this.map.dispose(); }
}
