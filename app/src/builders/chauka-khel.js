/**
 * The game of "Aloo Kachaloo": "How does Aloo feel?"
 *
 * After each of the four lines one small thing is asked, and three round cards rise
 * with a picture and a word, so that a child who cannot read can play: where is he,
 * what is he doing, how does he feel, and how does he feel now. The faces on the
 * cards are his own. For each right card a marigold flies into his mother's hair:
 * four lines, four flowers, and she wears them to the end. In the dance and at the
 * good night there are no cards: there everybody can be touched (chauka-chhuo.js),
 * and he waves back.
 *
 * It is the game of the magic words (jadukhel.js: what is remembered, how a card is
 * chosen, the plate, sparkles, bells). Nobody has to play: the right card answers by
 * itself before the step ends. A card that does not fit only shakes its head and
 * steps back. The pictures are on one sheet (textures/chauka_cards.jpg, taken in the
 * lesson itself by tools/build/chauka-cards.js). Every sentence comes from GAME in
 * tools/build/kavitaaloo.js.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { as, finished as made, softBox } from './finish-kit.js';
import { place } from './terrain.js';
import { TOP } from './chauka-place.js';
import { clamp01, mix, smooth, TAU } from './sawan-stuff.js';
import { after, during } from './chauka-song.js';
import { warmStuff } from './chauka-paas.js';

const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
const still = (m) => { m.userData.castShadow = false; m.userData.receiveShadow = false; return m; };

/** Three cards in one straight row on the quiet wall at the upper right, flat to the child's eyes, above all heads. */
const CARD = { side: 1.135, x: 0.49, y: 2.12, z: -1.42, r: 0.165, size: 1.2 }, RISE = 0.7, INK = '#4a1d10', COLS = 5, ROWS = 2;
/** In a headset they stand on the worktop near the child instead, low, leaning back like picture books: nobody has to look up, and all faces are over them. */
const LOW = { side: 0.52, x: 0.24, y: TOP + 0.15, z: -0.93, size: 0.585, lean: -0.42, turn: 0 };
/** The question: a plate on the wall where the great word was; at the good night it is beside the word. */
const ASKED = { x: -0.79, y: 2.46, z: -2.42, size: 1.4 }, BESIDE = { x: 1.42, y: 2.46, z: -2.42, size: 1.4 };
/** From the card to her hair: when the flower leaves, and how long it flies. */
const FLY = 0.4, FLIGHT = 1.15;
const A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Matrix4();

/** A marigold: three crowns of small petals, one in the other. Lies in the xy plane, looks along z. */
function marigold() {
  const petal = (r, tall, lift, wide) => { const g = new THREE.PlaneGeometry(wide, tall, 2, 1), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const u = p.getX(i) / wide, v = p.getY(i) / tall + 0.5; p.setXYZ(i, p.getX(i) * (0.55 + 0.6 * v), r + v * tall, lift * Math.sin(v * 1.9) + 0.16 * tall * Math.cos(u * 9) * v); } g.computeVertexNormals(); return g; };
  const parts = [{ geometry: new THREE.SphereGeometry(0.011, 7, 4).scale(1, 1, 0.7), matrix: place(0, 0, 0.012), color: '#e87a08', kind: 'fine' }]; for (const [n, r, tall, lift, wide, color] of [[11, 0.01, 0.027, 0.004, 0.017, '#ef8a12'], [9, 0.006, 0.021, 0.013, 0.015, '#f59f1c'], [6, 0.002, 0.014, 0.018, 0.012, '#f7ad2c']]) for (let i = 0; i < n; i += 1) parts.push({ geometry: petal(r, tall, lift, wide), matrix: place(0, 0, 0, { rz: (i / n) * TAU + n }), color, kind: 'fine', shade: [0.82, 1.08] });
  const m = made(parts, { casts: false }); m.material = warmStuff(); m.material.side = THREE.DoubleSide; return still(m);
}

export class ChaukaKhel extends Khel {
  /** `mummy`: in whose hair the flowers go. */
  constructor({ el, root, mummy }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false; this.mummy = mummy;
    const map = this.map = new THREE.TextureLoader().load('assets/textures/chauka_cards.jpg'); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; this.faceOn = new THREE.MeshBasicMaterial({ map, fog: false, toneMapped: false });
    const one = marigold(); this.flowers = mummy.hair.seats.map((seat, i) => { const m = i ? still(new THREE.Mesh(one.geometry, one.material)) : one; m.matrixAutoUpdate = false; m.visible = false; mummy.dressed.add(m); return { m, seat }; });
  }

  build() {
    const r = CARD.r, back = made([
      ...as('plain', { geometry: new THREE.CylinderGeometry(r + 0.013, r + 0.013, 0.02, 36), matrix: place(0, 0, -0.012, { rx: Math.PI / 2 }), color: '#fff2d2' }),
      ...as('satin', { geometry: softBox(0.375, 0.142, 0.024, 0.011, 1), matrix: place(0, -r - 0.052, -0.006), color: '#b3502f' }), ...as('painted', { geometry: softBox(0.357, 0.124, 0.018, 0.008, 1), matrix: place(0, -r - 0.052, 0.004), color: '#fff6e2' }),
    ]), rim = new THREE.CylinderGeometry(r + 0.03, r + 0.03, 0.008, 36).rotateX(Math.PI / 2);
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), board = i ? new THREE.Mesh(back.geometry, back.material) : back; Object.assign(board.userData, back.userData, { castShadow: false, receiveShadow: false });
      const face = still(new THREE.Mesh(new THREE.CircleGeometry(r, 36), this.faceOn)), text = sheet(896, 308, 0.345, 0.1186, 4), glow = still(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }))), pale = still(new THREE.Mesh(new THREE.CircleGeometry(r, 36), new THREE.MeshBasicMaterial({ color: '#a08d80', transparent: true, opacity: 0, fog: false })));
      face.userData.uv = face.geometry.getAttribute('uv').clone(); text.mesh.position.set(0, -r - 0.052, 0.0145); glow.position.z = -0.028; pale.position.z = 0.003; group.add(board, face, text.mesh, glow, pale); group.visible = false; group.rotation.order = 'YXZ'; this.root.add(group);
      const card = { i, group, face, text, glow, pale, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(card); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'), { i, over } = card; box.setAttribute('geometry', { primitive: 'box', width: 0.385, height: 0.5, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const { raycast } = mesh; mesh.raycast = (ray, hits) => { if (this.open(i)) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => this.choose(i)); box.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }

  see(number, step, t, lang) { super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.hi ?? 0 }, lang); this.dances = step.act === 'all'; this.nights = step.act === 'bye'; }
  /** How far flower `i` is in her hair: those of the steps before are; this step's comes with the spark. */
  worn(i, t) { const own = this.number - 2; return i < own ? 1 : i > own || own > 3 ? 0 : after(t, this.right + FLY + FLIGHT - 0.06, 0.45); }

  /** `clock`: the lesson's second, for a breath of air in the petals. */
  show(t, dt, clock) {
    this.near = Boolean(this.el.sceneEl.renderer?.xr?.isPresenting); this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours; if (this.playing && !this.cards.length) this.build(); this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, null, null, this.nights ? BESIDE : ASKED);
    this.flowers.forEach(({ m, seat }, i) => { const k = this.worn(i, t), s = k <= 0 ? 0 : k * (1 + 0.5 * Math.sin(Math.PI * k)) * 1.15; m.visible = s > 0.01; if (m.visible) m.matrix.copy(seat).multiply(M.makeRotationZ(0.05 * Math.sin(clock * 1.7 + i))).scale(B.setScalar(s)); });
    if (this.playing && t > W) {
      const big = !this.won?.alone, i = this.step.game.right, [cx, cy, cz] = this.at(i), size = this.near ? 0.55 : 0.85; A.set(cx, cy + 0.03, cz + 0.08); this.burst(t - W - 0.05, A, big ? 56 : 40, 0.5 * size); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); }
      const to = this.flowers[this.number - 2]; if (to) { B.setFromMatrixPosition(to.seat); this.mummy.dressed.updateWorldMatrix(true, false); this.mummy.dressed.localToWorld(B); this.root.updateWorldMatrix(true, false); this.root.worldToLocal(B); const k = (t - W - FLY) / FLIGHT; this.spark(k, A, B); if (k > 0.95) { B.z += 0.08; this.burst(t - W - FLY - FLIGHT, B, 26, 0.5); } }
    }
    this.fire.end(); this.halo.end();
  }
  /** A small light with a tail, in a bow. */
  spark(k, from, to) {
    if (k <= 0 || k > 1.3) return; const mid = [mix(from.x, to.x, 0.45), Math.max(from.y, to.y) + 0.35, mix(from.z, to.z, 0.5)];
    for (let i = 11; i >= 0; i -= 1) { const q = k - i * 0.026; if (q <= 0 || q > 1) continue; const e = q * q * (3 - 2 * q) * 0.55 + q * 0.45, m = 1 - e, at = (a, b, c) => m * m * a + 2 * m * e * b + e * e * c, x = at(from.x, mid[0], to.x), y = at(from.y, mid[1], to.y), z = at(from.z, mid[2], to.z), fade = (1 - i / 12) ** 1.4, s = i ? 0.11 * fade : 0.17; this.halo.add(x, y, z, s * 1.6, s * 1.6, i ? '#ffb43a' : '#ffa92a', i ? 0.6 * fade : 0.95); this.fire.add(x, y, z + 0.02, s, s, i ? '#ffd46a' : '#fff3c4', i ? 0.7 * fade : 1, k * 4 + i); }
  }
  /** Where card `i` stands. */
  at(i) { return this.near ? [LOW.side + (i - 1) * LOW.x * Math.cos(LOW.turn), LOW.y, LOW.z - (i - 1) * LOW.x * Math.sin(LOW.turn)] : [CARD.side + (i - 1) * CARD.x, CARD.y, CARD.z]; }

  card(card, t, dt) {
    const { i, group, glow, pale, face, text } = card, E = this.yours, W = this.right, game = this.step.game, mine = i === game?.right, f = game?.cards?.[i] ?? 0, full = (this.near ? LOW : CARD).size;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, up = t ? pop(t, E + RISE + i * 0.13, 0.55) : 0, sink = after(t, miss + 0.45, 0.5), leave = mine ? after(t, W + 1.25, 0.45) : after(t, W, 0.4), big = mine ? during(t, W, W + 1.6, 0.2) : 0, size = up * (1 - leave), no = t > miss ? Math.sin((t - miss) * 13) * Math.exp(-(t - miss) * 3.2) : 0;
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = size > 0.01;
    const [cx, cy, cz] = this.at(i), x = cx, y = cy - 0.12 * (1 - clamp01(up)) - 0.02 * sink + 0.02 * big, z = cz - 0.07 * sink + 0.03 * big;
    // One that does not fit shakes its head, and steps back.
    const lean = this.near ? LOW.lean : 0.02, turn = this.near ? LOW.turn : 0; group.position.set(x, y, z); group.rotation.order = 'YXZ'; group.rotation.set(lean + (big > 0 ? 0.05 * big * Math.sin((t - W) * 12) : 0), turn + 0.5 * no, 0); group.scale.setScalar(Math.max(0.001, full * size * (1 - 0.12 * sink) * (1 + 0.07 * card.warm + 0.11 * big)));
    if (card.hit.object3D) { const o = card.hit.object3D; o.position.set(x, y - 0.045 * full, z); o.rotation.order = 'YXZ'; o.rotation.set(lean, turn, 0); o.scale.setScalar(full); }
    if (!group.visible) return; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine; pale.visible = sink > 0.01; pale.material.opacity = 0.55 * sink; if (shine > 0.02) this.halo.add(x, y, z - 0.05, 0.8 * full, 0.8 * full, '#ffb02e', 0.55 * shine);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((f % COLS) + was.getX(k)) / COLS, (ROWS - 1 - Math.floor(f / COLS) + was.getY(k)) / ROWS); uv.needsUpdate = true; }
    text.mesh.material.opacity = mix(1, 0.45, sink); this.label(card, f);
  }
  /** What is written on a card: the Hindi word great, and in the other languages what it means small under it. All three in one size. */
  label(card, f) {
    const says = `${this.lang}|${f}`, inks = [letters('hi'), letters(this.lang)]; if (card.says === says || inks.some((k) => k && !k.ready)) return; const { c, canvas, map } = card.text, hindi = this.step.game.hi.names, own = this.lang === 'hi' ? null : this.game.names, W = canvas.width - 44, H = canvas.height, least = (names, lang, high, px) => Math.min(...this.step.game.cards.map((q) => fit(c, names[q], lang, W, high, px, 1)?.size ?? px)), draw = (word, lang, y, high, px) => { const set = fit(c, word, lang, W, high, px * 1.001, 1); if (set) write(c, set, canvas.width / 2, y, INK); };
    c.clearRect(0, 0, canvas.width, H); if (own) { draw(hindi[f], 'hi', H * 0.33, H * 0.7, least(hindi, 'hi', H * 0.7, 132)); draw(own[f], this.lang, H * 0.78, H * 0.46, least(own, this.lang, H * 0.46, 92)); } else draw(hindi[f], 'hi', H / 2, H - 16, least(hindi, 'hi', H - 16, 186)); map.needsUpdate = true; card.says = says;
  }

  /** Which line is up at second `t`. */
  line(t) {
    const E = this.yours, W = this.right, { game, step } = this; if (!game) return null;
    if (this.dances) { const L = step.lines, gap = [L[3].to + 1.7, L[4].from - 0.35]; return t < L[0].from ? { text: game.ask, from: 0.7, to: L[0].from - 0.2 } : { text: game.ask, from: gap[0], to: gap[1] }; }
    if (this.nights) return { text: game.ask, from: E + 0.1, to: this.long - 5.4 }; if (!this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: this.long - 0.2 };
    const X = this.wrong; return t >= X && t < X + 2.8 ? { text: game.wrong, from: X + 0.1, to: X + 2.8 } : { text: game.ask, from: t >= X ? X + 2.8 : E + 0.1, to: Infinity };
  }
  remove() { super.remove(); const one = this.flowers[0].m; for (const { m } of this.flowers) m.removeFromParent(); one.geometry.dispose(); one.material.dispose(); this.faceOn.dispose(); this.map.dispose(); }
}
