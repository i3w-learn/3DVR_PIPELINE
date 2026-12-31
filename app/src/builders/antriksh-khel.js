/**
 * The small games of "Sun, moon and earth" (antriksh.js) and the five lamps on the wall.
 *
 * After five of the steps one thing is asked, and three cards come up: a picture and one short word each, so a child who cannot read can play. The right one
 * sends a light to its lamp on the wall, and the lamp burns from then on. A card that does not fit only shakes its head, grows pale and steps back. Nobody has
 * to play: the right card lights by itself.
 *
 * It is the game of the magic words (jadukhel.js: what is remembered, how a card is chosen, the bubble, sparkles, bells). The pictures are on one sheet
 * (textures/antriksh_cards.webp, tools/build/antriksh-cards.js). Every sentence comes from GAME in tools/build/sunmoonearth.js; none is spoken.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { LAMPS } from './antriksh-chhat.js';
import { spot } from './antriksh-rasta.js';
import { after, clamp01, during, mix, picture, quiet, smooth } from './antriksh-stuff.js';

/** The pictures of the sheet, in their order. */
export const CARDS = ['sun', 'moon', 'lamp', 'day', 'night', 'rain', 'kite', 'half', 'new', 'earth'];
const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
const RISE = 0.7, INK = '#3b2238', SIDE = 0.58, HIGH = 0.5, LABEL = 0.17, FLY = 0.35, FLIGHT = 1.15, A = new THREE.Vector3(), B = new THREE.Vector3(), HALO = 0.8667;
const cell = (n) => [(n % 4) / 4, 1 - (Math.floor(n / 4) + 1) / 3, 0.25, 1 / 3];
/** A flat plate with round corners. */
const round = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); const g = new THREE.ShapeGeometry(s, 6), p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i += 1) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g; };

export class AkashKhel extends Khel {
  /** `steps`: those of the plan; `view()`: { wide, worn }, how the picture is seen. */
  constructor({ el, root, steps, view }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false; this.view = view; this.map = picture('antriksh_cards.webp'); this.faceOn = new THREE.MeshBasicMaterial({ map: this.map, fog: false, toneMapped: false }); this.asked = steps.map((s, i) => (s.game ? i : -1)).filter((i) => i >= 0); this.build(); const m = this.bubble.mesh; m.material.depthTest = false; m.renderOrder = 12;
  }
  build() {
    const board = round(SIDE + 0.05, HIGH + LABEL + 0.075, 0.07), photo = round(SIDE - 0.01, HIGH, 0.05), rim = round(SIDE + 0.1, HIGH + LABEL + 0.125, 0.09), flat = (g, more, order) => { const m = quiet(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, transparent: true, depthWrite: false, depthTest: false, ...more }))); m.renderOrder = order; return m; };
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), plate = flat(board, { color: '#fff6e0' }, 9), face = flat(photo.clone(), { map: this.map }, 10), text = sheet(768, 224, SIDE, SIDE * 0.2917, 11), glow = flat(rim, { color: '#ffb92a' }, 8); text.mesh.material.depthTest = false; face.userData.uv = face.geometry.getAttribute('uv').clone(); plate.position.y = -LABEL / 2; face.position.z = 0.006; text.mesh.position.set(0, -HIGH / 2 - LABEL / 2 - 0.004, 0.008); glow.position.set(0, -LABEL / 2, -0.008); group.add(plate, face, text.mesh, glow); group.visible = false; this.root.add(group);
      const card = { i, group, plate, face, text, glow, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(card); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'), open = () => this.open(card.i); box.setAttribute('geometry', { primitive: 'box', width: SIDE + 0.04, height: HIGH + LABEL + 0.06, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) this.choose(card.i); }); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  /** Where the row of cards is and where the question stands: on a screen by its pixels (1280 x 720), in a headset nearer to straight ahead and turned to the eyes. */
  get where() {
    const { wide, worn } = this.view(), P = this.place ??= {}; if (worn) { const a = -0.235, d = 1.75, b = 0.42, e = 2.15; Object.assign(P, { x: Math.sin(a) * d, y: 0.74, z: -Math.cos(a) * d, yaw: -a, gap: 0.575, size: 0.83, ask: [Math.sin(b) * e, 1.5, -Math.cos(b) * e], askYaw: -b, askSize: 1.05 }); return P; }
    const [x, y, z] = spot(330, 428, 1.6), k = 0.25 + 0.75 * wide, q = spot(1004, 222, 1.9); Object.assign(P, { x: x * wide, y, z, yaw: 0, gap: 0.665 * k, size: 0.97 * k, ask: [q[0] * wide, q[1], q[2]], askYaw: 0, askSize: 1.3 * (0.2 + 0.8 * wide) }); return P;
  }
  at(i) { const P = this.where, s = (i - 1) * P.gap; return [P.x + s * Math.cos(P.yaw), P.y, P.z - s * Math.sin(P.yaw)]; }
  see(number, step, t, lang) { letters(lang); super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 0 }, lang); }
  /** What it does to the rest: `on` 0 to 1 while the sky makes room for the cards; `ask`, `glad`, `no`: what the two people feel about it; `to`: the card a pointer is on. */
  mood(t) { if (!this.playing) return { on: 0, ask: 0, glad: 0, no: 0, to: null }; const E = this.yours, W = this.right, X = this.wrong, c = this.cards.findIndex((q) => q.warm > 0.4), end = Math.min(W + 1.9, this.long); return { on: after(t, E - 0.1, 0.9) * (1 - after(t, end, 0.95)), ask: during(t, E + 0.2, Math.min(W + 0.5, 1e6), 0.5), glad: W < Infinity ? during(t, W + 0.1, W + 3.2, 0.3, 0.7) : 0, no: X < Infinity ? during(t, X + 0.1, X + 1.3, 0.2, 0.3) : 0, to: c >= 0 ? this.at(c) : null }; }
  /** How bright lamp `n` burns in step `i`: those that were won before burn, the others wait. */
  lamp(n, i, t) { const s = this.asked[n]; return i > s ? 1 : i < s || !this.playing ? 0 : after(t, this.right + FLY + FLIGHT - 0.05, 0.45); }

  show(i, t, dt, lampAt = (n) => LAMPS[n]) {
    const P = this.where, W = this.right, own = this.playing && t > this.yours; this.fire.begin(); this.halo.begin(); this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.bubble.mesh.rotation.y = P.askYaw; this.talk(t, null, null, { x: P.ask[0], y: P.ask[1], z: P.ask[2], size: P.askSize });
    if (this.playing && t > W) {
      const big = !this.won?.alone, from = this.at(this.step.game.right), n = this.asked.indexOf(i), to = lampAt(n); A.set(...from); A.z += 0.06; this.burst(t - W - 0.05, A, big ? 40 : 28, 0.4); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); }
      /* a small light goes to the lamp, in a low bow over the wall */ for (let q = 11; q >= 0; q -= 1) { const k = (t - W - FLY) / FLIGHT - q * 0.022; if (k <= 0 || k > 1) continue; const e = smooth(k), m = 1 - e, s = (q ? 0.1 * (1 - q / 12) : 0.2) * Math.min(1, k * 8); this.halo.add(m * m * from[0] + 2 * m * e * mix(from[0], to[0], 0.5) + e * e * to[0], m * m * from[1] + 2 * m * e * (from[1] + 0.55) + e * e * (to[1] - 0.01), m * m * from[2] + 2 * m * e * mix(from[2], to[2], 0.5) + e * e * to[2], s, s, '#ffc65a', 0.85 * (1 - q / 13)); }
      B.set(to[0], to[1], to[2] + 0.05); this.burst(t - W - FLY - FLIGHT, B, 16, 0.24);
    }
    this.fire.end(); this.halo.end();
  }
  /** The question's plate: no wider than the calm sky over the two. */
  drawBubble(text) { const { c, canvas, map } = this.bubble, W = canvas.width, H = canvas.height, most = W - 40, pad = 40; c.clearRect(0, 0, W, H); const set = fit(c, text, this.lang, most - pad * 2.4, 560, 142, 3); if (!set) return; const w = Math.max(460, set.wide + pad * 2.4), h = set.step * set.lines.length + pad * 1.5, y = H - 24 - h; c.lineWidth = 13; c.strokeStyle = '#e79a2b'; c.fillStyle = '#fffaf0'; c.lineJoin = 'round'; c.beginPath(); c.roundRect((W - w) / 2, y, w, h, 60); c.stroke(); c.fill(); write(c, set, W / 2, y + h / 2, INK); map.needsUpdate = true; void HALO; }

  card(card, t, dt) {
    const { i, group, plate, glow, face, text } = card, P = this.where, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, f = game?.cards?.[i] ?? 0;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, rise = t ? clamp01((t - E - RISE - i * 0.13) / 0.5) : 0, up = t ? pop(t, E + RISE + i * 0.13, 0.5) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.3, 0.5) : after(t, W, 0.45), big = mine ? during(t, W, W + 1.7, 0.2) : 0;
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); const [cx, cy, cz] = this.at(i), clear = Math.min(1, rise * 2.2) * (1 - leave) * mix(1, 0.42, sink); group.visible = clear > 0.01; const y = cy - 0.04 * sink + 0.01 * big + 0.005 * Math.sin(this.last * 1.6 + i * 1.3);
    // One that does not fit shakes its head, kindly, and grows pale.
    group.position.set(cx, y, cz); group.rotation.set(0, P.yaw + (sink > 0 ? 0.4 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0), 0); group.scale.setScalar(P.size * (0.5 + 0.5 * up) * (1 - 0.1 * sink) * (1 + 0.04 * card.warm + 0.06 * big));
    if (card.hit.object3D) { card.hit.object3D.position.set(cx, y - LABEL * 0.5 * P.size, cz); card.hit.object3D.rotation.y = P.yaw; card.hit.object3D.scale.setScalar(P.size); }
    if (!group.visible || !game) return; for (const m of [plate, face, text.mesh]) m.material.opacity = clear; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * (1 - leave);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv, [a, b, w, h] = cell(f); for (let k = 0; k < uv.count; k += 1) uv.setXY(k, a + w * (0.01 + 0.98 * was.getX(k)), b + h * (0.075 + 0.85 * was.getY(k))); uv.needsUpdate = true; }
    const word = this.game.names[i], says = `${this.lang}|${this.number}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 40, canvas.height - 10, s, 1), least = Math.min(...this.game.names.map((q) => (one(q, 186)?.step ?? 186) / (ink ? 1.34 : 1.16))), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }
  /** Which line is up at second `t`. */
  line(t) { const E = this.yours, W = this.right, game = this.game; if (!game || !this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: Math.min(W + 3.2, this.long - 0.15) }; const X = this.wrong; return t >= X && t < X + 2.4 ? { text: game.wrong, from: X + 0.1, to: X + 2.4 } : { text: game.ask, from: t >= X ? X + 2.4 : E + 0.6, to: Infinity }; }
  remove() { super.remove(); this.faceOn.dispose(); this.map.dispose(); for (const c of this.cards) { for (const m of [c.plate, c.face, c.glow, c.text.mesh]) { m.geometry.dispose(); m.material.dispose(); } c.text.map.dispose(); } this.bubble.map.dispose(); this.bubble.mesh.geometry.dispose(); this.bubble.mesh.material.dispose(); }
}
