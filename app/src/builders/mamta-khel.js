/**
 * The game of "Animals and their babies" (mamta.js): "Whose baby is this?"
 *
 * When a baby has been greeted it steps aside and looks at the child, and three cards come up in the morning air over the yard, in one straight row: a
 * head of one of the animals of the yard and one short word each, so a child who cannot read can play. The right one sends a golden light to the
 * family's own place, where flowers open and stay, and the baby runs to its mother. One that does not fit makes a funny face, shakes its head
 * kindly and goes. Nobody has to play: the right card lights by itself.
 *
 * It is the game of the magic words (jadukhel.js: what is remembered, how a card is chosen, sparks, bells). The heads are pictures of the lesson's own
 * animals (textures/mamta_cards.webp, taken by tools/build/mamta-cards.js). Every word comes from GAME in tools/build/youngones.js. Registers nothing.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { as, finished as made, softBox } from './finish-kit.js';
import { place } from './terrain.js';
import { after, clamp01, during, mix, pop } from './mamta-stuff.js';

const still = (m) => { m.userData.castShadow = false; m.userData.receiveShadow = false; return m; };
/** The row: its middle card, how far apart, how large; in the glasses it stands nearer to the middle, where the round rim cuts nothing. */
const ROW = { x: -1.165, y: 2.12, z: -1.60, gap: 0.665, size: 0.96, ask: 0.445 }, WORN = { x: -0.74, y: 1.94, z: -1.95, gap: 0.665, size: 0.94, ask: 0.445 }, BESIDE = { ...WORN, x: -1.07, size: 0.87 }; // beside the tall cow it stands further to the left
const R = 0.205, RISE = 0.5, OPEN = 1.1, FLY = 0.35, FLIGHT = 1.15, INK = '#4a1f16', NAMES = ['cow', 'ewe', 'dog', 'cat', 'hen'], A = new THREE.Vector3(), B = new THREE.Vector3();

export class MaaKhel extends Khel {
  constructor({ el, root, game }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false; this.table = game; this.map = new THREE.TextureLoader().load('assets/textures/mamta_cards.webp', () => { this.ready = true; }, undefined, () => { this.ready = true; console.error('[mamta] no pictures for the cards'); }); this.map.colorSpace = THREE.SRGBColorSpace; this.map.anisotropy = 8; this.faceOn = new THREE.MeshBasicMaterial({ map: this.map, fog: false, toneMapped: false, transparent: true }); this.build();
    this.asked = sheet(1600, 256, 2.10, 0.336, 24); this.asked.mesh.material.depthTest = false; this.asked.mesh.visible = false; this.asked.says = ''; this.root.add(this.asked.mesh);
  }
  build() {
    const y1 = -R - 0.085, back = made([...as('plain', { geometry: new THREE.CylinderGeometry(R + 0.022, R + 0.022, 0.02, 32), matrix: place(0, 0, -0.012, { rx: Math.PI / 2 }), color: '#fff4dc' }), ...as('painted', { geometry: softBox(0.624, 0.226, 0.03, 0.013, 1), matrix: place(0, y1, -0.006), color: '#b8452f' }), ...as('painted', { geometry: softBox(0.602, 0.204, 0.026, 0.010, 1), matrix: place(0, y1, 0.004), color: '#fff8e8' })]), rim = new THREE.CylinderGeometry(R + 0.046, R + 0.046, 0.008, 32).rotateX(Math.PI / 2);
    const kit = back.material, skin = () => { const own = kit.clone(); own.onBeforeCompile = kit.onBeforeCompile; own.customProgramCacheKey = kit.customProgramCacheKey; own.forceSinglePass = true; own.transparent = true; return own; }; // each its own, for each fades by itself; and closed all round: to draw its inside first would only be work
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), board = i ? new THREE.Mesh(back.geometry, skin()) : back; if (!i) back.material = skin(); Object.assign(board.userData, back.userData); board.userData.castShadow = false; board.renderOrder = 21;
      const face = still(new THREE.Mesh(new THREE.CircleGeometry(R, 44), i ? this.faceOn.clone() : this.faceOn)), text = sheet(704, 304, 0.594, 0.2565, 23), glow = still(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }))); face.renderOrder = 22; glow.renderOrder = 20;
      face.userData.uv = face.geometry.getAttribute('uv').clone(); text.mesh.position.set(0, y1, 0.021); glow.position.z = -0.028; group.add(board, face, text.mesh, glow); group.visible = false; group.rotation.order = 'YXZ'; this.root.add(group);
      const card = { i, group, face, text, glow, hands: [], warm: 0, over: new Set(), says: '', of: '' }; card.hit = this.target(card); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'), open = () => this.open(card.i); box.setAttribute('geometry', { primitive: 'box', width: 0.63, height: 0.64, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) this.choose(card.i); }); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }

  /** Step `i` at second `t`. `yours`: when the question comes; `alone`: when the answer comes by itself. */
  see(i, step, t, lang, yours, alone) {
    letters(lang); if (i !== this.number || t < this.last - 0.4) { this.picks = []; this.rang = false; this.cards.forEach((c) => c.over.clear()); this.hush(); }
    Object.assign(this, { number: i, step: { ...step, game: step.game ?? null }, lang, last: t, yours, alone, long: step.length, playing: !!step.game }); if (this.playing && !this.won && t >= alone) this.picks.push({ i: step.game.right, at: alone, right: true, alone: true });
  }
  open(i) { const t = this.last; return this.playing && !this.won && t > this.yours + OPEN && t < this.alone && !this.picks.some((p) => p.i === i) && t - Math.max(-9, ...this.picks.map((p) => p.at)) > 0.5; }
  /** The question stands: its mother herself may be touched too. */
  get asking() { return this.playing && this.open(this.step.game.right); }
  /** How much of the air over the yard belongs to the game just now: then the written words go. */
  get here() { return this.playing ? during(this.last, this.yours - 0.35, this.right + 1.75, 0.4) : 0; }
  get row() { if (!this.worn) return ROW; const r = this.step?.game?.cards?.[this.step.game.right] === 'cow' ? BESIDE : WORN; return { ...r, y: r.y + (this.up ?? 0) }; }
  at(i) { const r = this.row; return [r.x + (i - 1) * r.gap * r.size, r.y, r.z]; }

  /** `home`: the place in the room where the flowers open. */
  show(t, dt, home) {
    this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours; this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.line(own ? t : 0);
    if (this.playing && t > W) { const big = !this.won?.alone, [x, y, z] = this.at(this.step.game.right); A.set(x, y, z + 0.08); this.burst(t - W - 0.05, A, big ? 52 : 34, 0.42); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); } B.copy(home); this.spark((t - W - FLY) / FLIGHT, A, B); this.burst(t - W - FLY - FLIGHT, B, 26, 0.36); }
    this.fire.end(); this.halo.end();
  }
  /** A small golden light with a tail, in a bow from the card to the place of the family. */
  spark(k, from, to) { if (k <= 0 || k > 1.3) return; const mid = [mix(from.x, to.x, 0.45), Math.max(from.y, to.y) + 0.35, mix(from.z, to.z, 0.5)]; for (let i = 12; i >= 0; i -= 1) { const q = k - i * 0.024; if (q <= 0 || q > 1) continue; const e = q * q * (3 - 2 * q) * 0.55 + q * 0.45, m = 1 - e, p = ['x', 'y', 'z'].map((c, n) => m * m * from[c] + 2 * m * e * mid[n] + e * e * to[c]), fade = (1 - i / 13) ** 1.4, s = i ? 0.13 * fade : 0.22; this.halo.add(...p, s * 1.5, s * 1.5, i ? '#ffb43a' : '#ffa92a', i ? 0.6 * fade : 0.95); this.fire.add(p[0], p[1], p[2] + 0.02, s, s, i ? '#ffd46a' : '#fff3c4', i ? 0.7 * fade : 1, k * 4 + i); } }

  card(card, t, dt) {
    const { i, group, glow, face, text } = card, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, who = game?.cards?.[i], miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity;
    const up = t ? pop(t, E + RISE + i * 0.13, 0.5) : 0, gone = mine ? after(t, W + 1.0, 0.45) : Math.max(after(t, miss + 1.25, 0.4), after(t, W, 0.35)), big = mine ? during(t, W, W + 1.5, 0.2) : 0, size = (0.5 + 0.5 * up) * (1 - 0.45 * gone), seen = clamp01(up * 1.6) * (1 - gone), row = this.row;
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = seen > 0.01; const [cx, cy, cz] = this.at(i), no = t - miss, y = cy - 0.10 * (1 - clamp01(up)) + 0.02 * big + 0.006 * Math.sin(this.last * 1.6 + i * 1.3);
    // One that does not fit shakes its head with a funny face, and goes.
    group.position.set(cx, y, cz + 0.03 * big); group.rotation.set(0, no > 0 ? 0.55 * Math.sin(no * 11) * Math.exp(-no * 2.0) : 0, no > 0 ? 0.10 * Math.sin(no * 5.5) * Math.exp(-no * 1.5) : 0); group.scale.setScalar(Math.max(0.001, row.size * size * (1 + 0.05 * card.warm + 0.07 * big))); if (card.hit.object3D) { card.hit.object3D.position.set(cx, y - 0.075, cz); card.hit.object3D.scale.setScalar(row.size); }
    if (!group.visible || !game) return; group.children[0].material.opacity = face.material.opacity = seen; /* disc, picture and name come and go as one thing */ const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * seen; if (shine > 0.02) this.halo.add(cx, y, cz - 0.05, 1.1, 1.1, '#ffb02e', 0.5 * shine * seen);
    const pic = `${who}${no > 0 ? '!' : ''}`; if (card.of !== pic) { card.of = pic; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv, c = NAMES.indexOf(who), r = no > 0 ? 0 : 1; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, (c + was.getX(k)) / NAMES.length, (r + was.getY(k)) / 2); uv.needsUpdate = true; }
    text.mesh.material.opacity = seen; const words = this.table.names[this.lang] ?? this.table.names.en, word = words[who], says = `${this.lang}|${word}`, ink = letters(this.lang); if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, set = fit(c, word, this.lang, canvas.width - 44, canvas.height, 238, 1); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }
  /** The question, on a pale band over the cards. */
  line(t) {
    const { asked: q, row } = this, k = t ? after(t, this.yours, 0.4) * (1 - after(t, this.right + 0.9, 0.5)) : 0; q.mesh.visible = k > 0.01; if (!q.mesh.visible) return; q.mesh.position.set(row.x, row.y + row.ask * row.size + 0.02 * (1 - k), row.z); q.mesh.scale.setScalar(row.size * (0.92 + 0.08 * k)); q.mesh.material.opacity = k;
    const text = this.table.ask[this.lang] ?? this.table.ask.en, says = `${this.lang}|${text}`, ink = letters(this.lang); if (q.says === says || (ink && !ink.ready)) return; const { c, canvas, map } = q, set = fit(c, text, this.lang, canvas.width - 150, canvas.height - 24, 158, 1); c.clearRect(0, 0, canvas.width, canvas.height); if (set) { const w = Math.min(canvas.width - 16, set.wide + 110), h = 208, x = (canvas.width - w) / 2, y = (canvas.height - h) / 2; c.fillStyle = '#b8452f'; c.beginPath(); c.roundRect(x, y, w, h, 100); c.fill(); c.fillStyle = '#fff8e8'; c.beginPath(); c.roundRect(x + 9, y + 9, w - 18, h - 18, 92); c.fill(); write(c, set, canvas.width / 2, canvas.height / 2, '#a51c2a'); } map.needsUpdate = true; q.says = says;
  }
  remove() { super.remove(); this.faceOn.dispose(); this.map.dispose(); this.asked.map.dispose(); }
}
const smoothly = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
