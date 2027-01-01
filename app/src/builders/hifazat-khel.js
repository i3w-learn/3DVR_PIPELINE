/**
 * The questions of "Safe at home" (hifazat.js): after five of the acts one small thing is asked, and three cards come up at the top left, where the big word was:
 * a picture and one or two words each, so that a child who cannot read can play. The right one lights the star of this step on the string of seven. A card that does
 * not fit only shakes its head, grows pale and steps back; there is no red and no cross. Nobody has to play: the right card lights by itself.
 *
 * It is the game of the magic words (jadukhel.js: what is remembered, how a card is chosen, the bubble, sparkles, bells). The pictures are on one sheet
 * (textures/hifazat_cards.webp, tools/build/hifazat-cards.js). Every sentence comes from GAME in tools/build/homesafety.js.
 */
import { starShape } from './hifazat-ghar.js';
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { after, clamp01, during, mix, picture, quiet, smooth } from './hifazat-stuff.js';

const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
const RISE = 0.7, INK = '#4a2211', SIDE = 0.58, HIGH = 0.4925, LABEL = 0.15, BUBBLE = 0.8667, FLY = 0.55, FLIGHT = 0.8, A = new THREE.Vector3();
/** Which part of the sheet is picture `i`: [left, low, wide, high]. */
const cell = (i) => [(i % 4) / 4, 0.75 - Math.floor(i / 4) * 0.25, 0.25, 0.25];
/** A flat plate with round corners. */
const round = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); const g = new THREE.ShapeGeometry(s, 6), p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i += 1) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g; };

export class SurakshaKhel extends Khel {
  /** `zone()`: where the cards may stand: { left, wide, top, deep } in the room of the child's eyes. */
  constructor({ el, root, zone }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.zone = zone; this.paper.visible = false; this.map = picture('hifazat_cards.webp'); this.build(); this.bubble.mesh.material.depthTest = false; this.bubble.mesh.renderOrder = 25;
    { const g = starShape(0.10, 0.024, 1), m = this.row = quiet(new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.45, envMapIntensity: 0.5 }), 7)); m.frustumCulled = false; m.visible = false; m.renderOrder = 24; root.add(m); { const b = this.shelf = quiet(new THREE.Mesh(round(1, 0.25, 0.10), new THREE.MeshBasicMaterial({ color: '#2f6f73', transparent: true, fog: false, toneMapped: false }))); b.visible = false; b.renderOrder = 19; root.add(b); } this.pale = new THREE.Color('#b9c9c4'); this.gold = new THREE.Color('#ffa200'); this.hue = new THREE.Color(); this.M = new THREE.Matrix4(); for (let i = 0; i < 7; i += 1) m.setColorAt(i, this.pale); }
  }
  build() {
    const board = round(SIDE + 0.05, HIGH + LABEL + 0.065, 0.065), photo = round(SIDE - 0.01, HIGH, 0.045), rim = round(SIDE + 0.1, HIGH + LABEL + 0.115, 0.085), flat = (g, o) => quiet(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, transparent: true, depthTest: false, depthWrite: false, ...o })));
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), glow = flat(rim, { color: '#ffb92a' }), plate = flat(board, { color: '#fff3da' }), face = flat(photo.clone(), { map: this.map, color: '#f4efe6' }), text = sheet(768, 200, SIDE, SIDE * 0.2604, 23); face.userData.uv = face.geometry.getAttribute('uv').clone(); plate.position.y = glow.position.y = -LABEL / 2; text.mesh.material.depthTest = false; text.mesh.position.set(0, -HIGH / 2 - LABEL / 2, 0); glow.renderOrder = 20; plate.renderOrder = 21; face.renderOrder = 22; group.add(glow, plate, face, text.mesh); group.visible = false; this.root.add(group);
      const card = { i, group, plate, face, text, glow, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(card); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'), open = () => this.open(card.i); box.setAttribute('geometry', { primitive: 'box', width: SIDE + 0.04, height: HIGH + LABEL + 0.05, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) this.choose(card.i); }); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  /** The question on top, three cards in one straight row below it, flat to the child's eyes. */
  get where() { const { left, wide, top, deep } = this.zone(), P = this.place ??= {}, gap = wide / 3; P.gap = gap; P.size = Math.min(1, (gap - 0.035) / (SIDE + 0.05)); P.ask = 0.92 * P.size; P.x = left + wide / 2; P.z = deep; P.wide = wide; P.top = top; P.y = top - 0.232 * P.ask - 0.05 - (P.size * (HIGH + 0.05)) / 2; return P; }
  see(number, step, t, lang) { letters(lang); super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 0 }, lang); }
  at(i) { const P = this.where; return [P.x + (i - 1) * P.gap, P.y, P.z]; }
  /** What people do about it: `ask` 0 to 1 while a card is to be chosen, `glad` after the right one, `no` just after one that does not fit; `away`: 1 while the big word makes room. */
  mood(t) { if (!this.playing) return { ask: 0, glad: 0, no: 0, away: 0 }; const E = this.yours, W = this.right, X = this.wrong; return { ask: during(t, E + 0.2, Math.min(W + 0.6, 1e6), 0.5), glad: W < Infinity ? during(t, W + 0.15, W + 3.0, 0.3, 0.7) : 0, no: X < Infinity ? during(t, X + 0.1, X + 1.2, 0.2, 0.3) : 0, away: after(t, E - 0.1, 0.4) }; }

  show(i, t, dt) {
    const P = this.where; this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours; this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, null, null, { x: P.x, y: P.top - 0.232 * P.ask + 0.095 * P.ask, z: P.z, size: P.ask });
    // The seven stars, those of the steps before are gold; the card that is right sends this step's own one.
    const row = this.row, k = this.playing && W < Infinity ? pop(t, W + 0.35, 0.45) * (1 - after(t, this.long - 0.55, 0.3)) : 0; row.visible = this.shelf.visible = k > 0.01; if (row.visible) { this.shelf.position.set(P.x, P.y - 0.06, P.z - 0.05); this.shelf.scale.set(P.wide * 0.97 * k, k * P.size, 1); const mine = i - 1, y = P.y - (this.step.game ? 0.06 : 0), at = (n) => [P.x + (n - 3) * P.wide * 0.124, y, P.z + 0.02], fly = clamp01((t - W - FLY) / FLIGHT), e = smooth(fly), from = this.at(this.step.game.right); for (let n = 0; n < 7; n += 1) { const [x, yy, z] = at(n), beat = n === mine ? 1 + 0.55 * during(t, W + FLY + FLIGHT - 0.1, W + FLY + FLIGHT + 0.6, 0.12, 0.45) : 1, s = k * beat * P.size; this.M.makeRotationZ(0.10 * Math.sin(this.last * 1.5 + n)).scale(A.set(s, s, s)).setPosition(x, yy, z); row.setMatrixAt(n, this.M); row.setColorAt(n, this.hue.copy(this.pale).lerp(this.gold, n < mine ? 1 : n === mine ? after(t, W + FLY + FLIGHT - 0.08, 0.2) : 0)); } row.instanceMatrix.needsUpdate = true; row.instanceColor.needsUpdate = true; const to = at(mine); if (fly > 0 && fly < 1) this.fire.add(mix(from[0], to[0], e), mix(from[1], to[1], e) + 0.22 * Math.sin(Math.PI * e), P.z + 0.06, 0.24, 0.24, '#ffd24a', 1, t * 4); A.set(...to); A.z += 0.05; this.burst(t - W - FLY - FLIGHT, A, 18, 0.24); }
    if (this.playing && t > W) { const big = !this.won?.alone; A.set(...this.at(this.step.game.right)); A.z += 0.06; this.burst(t - W - 0.05, A, big ? 34 : 24, 0.36); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); } }
    this.fire.end(); this.halo.end();
  }
  /** The question's plate: one line, as wide as the zone allows. */
  drawBubble(text) { const { c, canvas, map } = this.bubble, W = canvas.width, H = canvas.height, most = Math.min(W - 60, (this.where.wide / this.where.ask / 1.6) * W), pad = 40; c.clearRect(0, 0, W, H); const set = fit(c, text, this.lang, most - pad * 2.4, H, 124, 1); if (!set) return; const w = Math.max(460, set.wide + pad * 2.4), h = 206, y = H - 24 - h; c.lineWidth = 12; c.strokeStyle = '#e79a2b'; c.fillStyle = '#fff6e2'; c.lineJoin = 'round'; c.beginPath(); c.roundRect((W - w) / 2, y, w, h, 60); c.stroke(); c.fill(); write(c, set, W / 2, y + h / 2, INK); map.needsUpdate = true; }

  card(card, t, dt) {
    const { i, group, plate, glow, face, text } = card, P = this.where, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, f = game?.cards?.[i] ?? 0;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, rise = t ? clamp01((t - E - RISE - i * 0.13) / 0.5) : 0, up = t ? pop(t, E + RISE + i * 0.13, 0.5) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 0.45, 0.35) : after(t, W, 0.35), big = mine ? during(t, W, W + 0.9, 0.18) : 0;
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); const [cx, cy, cz] = this.at(i), clear = Math.min(1, rise * 2.2) * (1 - leave) * mix(1, 0.42, sink); group.visible = clear > 0.01; const y = cy - 0.03 * sink + 0.005 * Math.sin(this.last * 1.6 + i * 1.3);
    // One that does not fit shakes its head, kindly, and grows pale.
    group.position.set(cx, y, cz); group.rotation.set(0, sink > 0 ? 0.4 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0, 0); group.scale.setScalar(P.size * (0.5 + 0.5 * up) * (1 - 0.08 * sink) * (1 + 0.03 * card.warm + 0.04 * big));
    if (card.hit.object3D) { card.hit.object3D.position.set(cx, y - LABEL * 0.5 * P.size, cz); card.hit.object3D.scale.setScalar(P.size); }
    if (!group.visible || !game) return; for (const m of [plate, face, text.mesh]) m.material.opacity = clear; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * (1 - leave);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv, [a, b, w, h] = cell(f); for (let k = 0; k < uv.count; k += 1) uv.setXY(k, a + w * was.getX(k), b + h * was.getY(k)); uv.needsUpdate = true; }
    const word = this.game.names[i], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 40, canvas.height - 6, s, 1), least = Math.min(...this.game.names.map((q) => (one(q, 170)?.step ?? 170) / (ink ? 1.34 : 1.16))), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }
  /** Which line is up at second `t`. */
  line(t) { const E = this.yours, W = this.right, game = this.game; if (!game || !this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: this.long - 0.25 }; const X = this.wrong; return t >= X && t < X + 2.0 ? { text: game.wrong, from: X + 0.1, to: X + 2.0 } : { text: game.ask, from: t >= X ? X + 2.0 : E + 0.35, to: Infinity }; }
  remove() { super.remove(); this.map.dispose(); this.row.geometry.dispose(); this.row.material.dispose(); this.row.dispose(); this.shelf.geometry.dispose(); this.shelf.material.dispose(); for (const c of this.cards) for (const m of [c.plate, c.face, c.glow]) { m.geometry.dispose(); m.material.dispose(); } }
}
