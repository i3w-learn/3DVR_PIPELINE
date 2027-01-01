/**
 * The game of "Our clothes" (poshak.js): "Which one fits?"
 *
 * After five of the lines one small thing is asked: what for the festival, for school, when it is hot, cold, when it rains. Three pictures of these very
 * clothes are pinned on the line over the children's heads, each with one word, so a child who cannot read can play. The right one shines, and a small
 * coloured flag flies to the line and stays there: five questions, five flags. A card that does not fit only shakes its head and grows pale. Nobody has to
 * play: the right card lights by itself.
 *
 * It is the game of the magic words (jadukhel.js: what is remembered, how a card is chosen, the bubble, sparkles, bells). The pictures are photographs of
 * the lesson's own clothes on one sheet (textures/poshak_cards.webp, taken by tools/build/poshak-cards.js). Every sentence comes from tools/build/clothes.js.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { as, finished as made, softBox } from './finish-kit.js';
import { place } from './terrain.js';
import { after, clamp01, during, mix } from './poshak-stuff.js';

const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
const still = (m) => { m.userData.castShadow = false; m.userData.receiveShadow = false; return m; };
/** One card: how wide and tall it is, in metres of the room; it hangs from the line by a peg. */
export const CARD = { wide: 0.46, tall: 0.61, pic: 0.42 };
const RISE = 0.7, INK = '#3d1d10', COLS = 4, ROWS = 3, FLY = 0.35, FLIGHT = 1.0, A = new THREE.Vector3(), B = new THREE.Vector3();

export class PoshakKhel extends Khel {
  constructor({ el, root }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false; this.map = new THREE.TextureLoader().load('assets/textures/poshak_cards.webp', () => { this.ready = true; }, undefined, () => { this.ready = true; }); this.map.colorSpace = THREE.SRGBColorSpace; this.map.anisotropy = 8; this.faceOn = new THREE.MeshBasicMaterial({ map: this.map, fog: false, toneMapped: false }); this.build(); this.row = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; this.size = 1;
  }
  build() {
    const { wide: w, tall: h, pic } = CARD, back = made([
      ...as('painted', { geometry: softBox(w, h, 0.016, 0.007, 1), matrix: place(0, -h / 2, -0.008), color: '#fff4da' }), ...as('wood', { geometry: softBox(0.034, 0.1, 0.02, 0.008, 1), matrix: place(0, -0.004, 0.006), color: '#e2b368' }),
    ]), rim = softBox(w + 0.05, h + 0.05, 0.008, 0.0039, 1);
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), board = i ? new THREE.Mesh(back.geometry, back.material) : back; Object.assign(board.userData, back.userData); board.userData.castShadow = false;
      const face = still(new THREE.Mesh(new THREE.PlaneGeometry(pic, pic), this.faceOn)), text = sheet(768, 256, 0.426, 0.142, 4), glow = still(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }))), pale = still(new THREE.Mesh(new THREE.PlaneGeometry(pic, pic), new THREE.MeshBasicMaterial({ color: '#c9c2ae', transparent: true, opacity: 0, fog: false })));
      face.userData.uv = face.geometry.getAttribute('uv').clone(); face.position.set(0, -0.022 - pic / 2, 0.0025); pale.position.set(0, -0.022 - pic / 2, 0.005); text.mesh.position.set(0, -h + 0.083, 0.004); glow.position.set(0, -h / 2, -0.02); group.add(board, face, text.mesh, glow, pale); group.visible = false; this.root.add(group);
      const card = { i, group, face, text, glow, pale, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(card); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'), open = () => this.open(card.i); box.setAttribute('geometry', { primitive: 'box', width: CARD.wide, height: CARD.tall, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) this.choose(card.i); }); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }

  see(number, step, t, lang) { letters(lang); super.see(number, { ...step, length: step.length * 1000 }, t, { yours: typeof step.yours === 'number' ? step.yours : step.yours?.[lang] ?? step.yours?.en ?? 0 }, lang); }
  /** How far the flag of this step has come: 0 not there, 1 on the line. */
  flagged(t) { return after(t, this.right + FLY + FLIGHT - 0.05, 0.45); }
  /** What everybody looks at while a card is to be chosen: the one a pointer is on, or the row. */
  get sight() { if (!this.playing) return null; const over = this.right < Infinity ? this.step.game.right : this.cards.findIndex((c) => c.warm > 0.4); if (over >= 0) return this.at(over); const [a, , c] = this.row, k = 0.5 + 0.5 * Math.sin(this.last * 0.8); return [mix(a[0], c[0], k), a[1] - CARD.tall * 0.5, a[2]]; }
  /** The middle of card `i`, in the room. */
  at(i) { const [x, y, z] = this.row[i]; return [x, y - CARD.tall * 0.5 * this.size, z]; }

  /* ---- each frame ---- */

  /** `row`: where the pegs of the three cards sit on the line, in the room; `size`: how large; `at`: the bubble; `flag`: where this step's flag goes. */
  show(t, dt, { row, size, at, flag }) {
    this.row = row; this.size = size; this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours; this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, null, at.tail ? { x: at.tail } : null, at);
    if (this.playing && t > W && flag) {
      const big = !this.won?.alone, [cx, cy, cz] = this.at(this.step.game.right); A.set(cx, cy, cz + 0.08); this.burst(t - W - 0.05, A, big ? 48 : 34, 0.36); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); }
      B.set(flag[0], flag[1] + 0.09, flag[2] + 0.04); this.spark((t - W - FLY) / FLIGHT, A, B); this.burst(t - W - FLY - FLIGHT, B, 18, 0.24);
    } this.fire.end(); this.halo.end();
  }
  /** A small golden light with a tail, in a bow from the card to the line. */
  spark(k, from, to) { if (k <= 0 || k > 1.3) return; const mid = [mix(from.x, to.x, 0.4), Math.max(from.y, to.y) + 0.22, mix(from.z, to.z, 0.4) + 0.12]; for (let i = 12; i >= 0; i -= 1) { const q = k - i * 0.024; if (q <= 0 || q > 1) continue; const e = q * q * (3 - 2 * q) * 0.55 + q * 0.45, m = 1 - e, p = ['x', 'y', 'z'].map((c, n) => m * m * from[c] + 2 * m * e * mid[n] + e * e * to[c]), fade = (1 - i / 13) ** 1.4, s = i ? 0.085 * fade : 0.14; this.halo.add(...p, s * 1.5, s * 1.5, i ? '#ffb43a' : '#ffa92a', i ? 0.6 * fade : 0.95); this.fire.add(p[0], p[1], p[2] + 0.02, s, s, i ? '#ffd46a' : '#fff3c4', i ? 0.7 * fade : 1, k * 4 + i); } }

  card(card, t, dt) {
    const { i, group, glow, pale, face, text } = card, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, f = game?.cards?.[i] ?? 0;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, up = t ? pop(t, E + RISE + i * 0.13, 0.55) : 0, sink = after(t, miss, 0.55), leave = after(t, W + 1.9, 0.45), dim = mine ? 0 : after(t, W, 0.4), big = mine ? during(t, W, W + 2.1, 0.2) : 0, size = clamp01(up) * (1 - leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = size > 0.01; const [x, y, z] = this.row[i];
    // It unrolls from its peg, and swings a little; one that does not fit shakes its head, kindly.
    group.position.set(x, y, z + 0.015 + 0.03 * big - 0.01 * Math.max(sink, dim)); group.rotation.set(0, sink > 0 ? 0.38 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0, 0.02 * Math.sin(this.last * 1.4 + i * 1.3) + 0.12 * (1 - clamp01(up)) * (i - 1) + (big > 0 ? 0.06 * big * Math.sin((t - W) * 9) * Math.exp(-(t - W) * 1.6) : 0)); const s = this.size * (1 + 0.05 * card.warm + 0.09 * big - 0.06 * sink); group.scale.set(s, Math.max(0.001, s * up * (1 - leave)), s);
    if (card.hit.object3D) { card.hit.object3D.position.set(x, y - (CARD.tall / 2) * this.size, z + 0.02); card.hit.object3D.scale.setScalar(this.size); }
    if (!group.visible || !game) return; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine; const off = Math.max(sink, dim * 0.8); pale.visible = off > 0.01; pale.material.opacity = 0.6 * off; if (shine > 0.02) this.halo.add(x, y - CARD.tall / 2, z - 0.05, 0.85, 1.05, '#ffb02e', 0.5 * shine);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((f % COLS) + was.getX(k)) / COLS, (ROWS - 1 - Math.floor(f / COLS) + was.getY(k)) / ROWS); uv.needsUpdate = true; }
    text.mesh.material.opacity = mix(1, 0.4, off); const word = this.game.names[f], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, q) => fit(c, w, this.lang, canvas.width - 24, canvas.height - 10, q, 1), least = Math.min(...game.cards.map((q) => (one(this.game.names[q], 172)?.step ?? 172) / (ink ? 1.34 : 1.16))), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }

  /** Which line is up at second `t`. */
  line(t) { const E = this.yours, W = this.right, game = this.game; if (!game || !this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: Math.min(W + 2.3, this.long - 0.15), answer: true }; const X = this.wrong; return t >= X && t < X + 2.8 ? { text: game.wrong, from: X + 0.1, to: X + 2.8, answer: true } : { text: game.ask, from: t >= X ? X + 2.8 : E + 0.15, to: Infinity, answer: true }; }
  /** One stroke of a small brass bell, from where it hangs. */
  ding([x, y, z]) {
    try { const sound = THREE.AudioContext.getContext(); if (sound.state !== 'running') return; const out = sound.createGain(), pan = sound.createPanner(), ear = this.el.sceneEl.audioListener; out.gain.value = 0.11 * this.volume(); pan.panningModel = 'HRTF'; pan.refDistance = 2; pan.positionX.value = x; pan.positionY.value = y; pan.positionZ.value = z; out.connect(pan); pan.connect(ear?.getInput?.() ?? sound.destination); for (const [over, loud, long] of [[1, 1, 1.5], [2.02, 0.4, 0.9], [2.74, 0.3, 0.7], [5.4, 0.12, 0.3]]) { const o = sound.createOscillator(), g = sound.createGain(), from = sound.currentTime + 0.01; o.frequency.value = 1180 * over; g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(loud, from + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, from + long); o.connect(g); g.connect(out); o.start(from); o.stop(from + long + 0.05); this.sounds.push(o); } } catch { /* A device that cannot make the sound still sees the bell swing. */ }
  }
  remove() { super.remove(); this.faceOn.dispose(); this.map.dispose(); }
}
