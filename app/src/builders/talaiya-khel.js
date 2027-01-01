/**
 * The game of "Take away: frogs on the pond" (talaiya.js): "Light the lanterns". After each sum the child is asked how many are left, and three round cards come up in one
 * row in the free sky, each with a number and as many small green dots. The right one sends a golden spark to a lantern on the landing stage, and it is lit for the rest of
 * the evening. A card that does not fit only shakes its head. Nobody has to play: the right card answers by itself.
 *
 * What is remembered, how a card is chosen, bubble, sparkles and bells are those of the magic words (jadukhel.js), the round cards those of "Sunny day and rainy day"
 * (barkha-khel.js). Every sentence comes from tools/build/takeaway.js. Registers nothing.
 */
import { Khel, letters, sheet } from './jadukhel.js';
import { after, clamp01, during, mix, pop, smooth } from './talaiya-cheez.js';
import { LANTERNS, STAGE } from './talaiya-kinara.js';

const RISE = 0.7, FLY = 0.4, FLIGHT = 1.2, R = 0.2, A = new THREE.Vector3(), B = new THREE.Vector3(), still = (m) => { m.userData.castShadow = m.userData.receiveShadow = false; return m; };
const ROW = { flat: { x: 0.43, y: 0.312, z: -1.3, apart: 0.51, size: 1.06, bubble: 0.283, wide: 0.62, letters: 138 }, lens: { x: 0.34, y: 0.42, z: -2.1, apart: 0.60, size: 1.20, bubble: 0.31, wide: 0.86, letters: 138 } };
export class TalaiyaKhel extends Khel {
  constructor({ el, root, eye }) { super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.eye = eye; this.paper.visible = false; this.build(); this.bubble.mesh.renderOrder = 30; this.bubble.mesh.material.depthTest = false; }
  build() {
    const disc = new THREE.CircleGeometry(R, 40), rim = new THREE.RingGeometry(R - 0.004, R + 0.022, 40); for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), text = sheet(512, 512, R * 2, R * 2, 24), back = still(new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ color: '#fff4d8', fog: false, toneMapped: false }))), edge = still(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#c2702e', fog: false, toneMapped: false }))), glow = still(new THREE.Mesh(new THREE.RingGeometry(R + 0.018, R + 0.045, 40), new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }))), pale = still(new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ color: '#b9b7ad', transparent: true, opacity: 0, fog: false })));
      still(text.mesh); text.mesh.position.z = 0.004; edge.position.z = 0.006; glow.position.z = 0.002; pale.position.z = 0.008; back.renderOrder = 21; text.mesh.renderOrder = 22; edge.renderOrder = 23; glow.renderOrder = 20; pale.renderOrder = 24; group.add(back, text.mesh, edge, glow, pale); group.visible = false; this.root.add(group); const card = { i, group, text, glow, pale, hands: [], warm: 0, over: new Set(), says: '' }; card.hit = this.target(card); this.cards.push(card);
    }
  }
  target(card) {
    const box = document.createElement('a-entity'), open = () => this.open(card.i); box.setAttribute('geometry', { primitive: 'box', width: 0.45, height: 0.44, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) this.choose(card.i); }); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  see(number, step, t, lang) { letters(lang); super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 1e9 }, lang); }
  at(i) { const { eye, how } = this; return [eye[0] + how.x + (i - 1) * how.apart, eye[1] + how.y, eye[2] + how.z]; }
  /** How far the lantern of sum `n` is lit in step `i`. */
  alight(n, i, t, owns, right = this.right) { return i > owns ? 1 : i < owns || !this.playing ? 0 : after(t, right + FLY + FLIGHT - 0.05, 0.5); }
  /** How glad all are about the right answer. */
  joy(t) { const s = t - this.right; return s > 0 ? smooth((s - 0.1) / 0.3) * (1 - smooth((s - 3.0) / 0.9)) : 0; }
  show(t, dt, { lens, off, lit, clock, sum, late = 0 }) {
    this.how = lens ? ROW.lens : ROW.flat; if (this.was_ !== this.how) { this.was_ = this.how; this.bubble.says = ''; } this.late = late; const { how } = this, own = this.playing && t > this.yours; this.fire.begin(); this.halo.begin(); this.cards.forEach((c) => this.card(c, own ? t : 0, dt)); const [bx, by, bz] = this.at(1); this.talk(t, null, null, { x: bx, y: by + how.bubble * how.size, z: bz - 0.01, size: how.wide, most: 1, px: how.letters });
    lit.forEach((k, n) => { if (k < 0.01) return; const [x, z] = LANTERNS[n], b = 1 + 0.05 * Math.sin(clock * 5.3 + n * 2) + 0.03 * Math.sin(clock * 9.1 + n); this.halo.add(x + off.x, STAGE.top + 0.09 + off.y, z + off.z + 0.09, 0.42 * b, 0.40 * b, '#ff9c34', 0.42 * k); });
    if (this.playing && t > this.right) { const big = !this.won?.alone, [x, y, z] = this.at(this.step.game.right); A.set(x, y, z + 0.04); this.burst(t - this.right - 0.05, A, big ? 44 : 30, 0.42); if (sum < 0) { /* the free round: a shower of light, no lantern */ if (!this.rang) { this.rang = true; if (t - this.right < 0.5) this.chime(A, big); } this.burst(t - this.right - late, B.set(x, y + 0.2, z), 60, 0.8); this.fire.end(); this.halo.end(); return; } if (!this.rang) { this.rang = true; if (t - this.right < 0.5) this.chime(A, big); } const [lx, lz] = LANTERNS[sum]; B.set(lx + off.x, STAGE.top + 0.1 + off.y, lz + off.z + 0.05); this.spark((t - this.right - FLY) / FLIGHT, A, B); this.burst(t - this.right - FLY - FLIGHT, B, 16, 0.3); } this.fire.end(); this.halo.end();
  }
  /** A small golden light with a tail, in a bow from the card to the lantern. */
  spark(k, from, to) { if (k <= 0 || k > 1.3) return; const mid = [mix(from.x, to.x, 0.5), Math.max(from.y, to.y) + 0.16, mix(from.z, to.z, 0.5)]; for (let i = 12; i >= 0; i -= 1) { const q = k - i * 0.024; if (q <= 0 || q > 1) continue; const e = q * q * (3 - 2 * q) * 0.55 + q * 0.45, m = 1 - e, p = ['x', 'y', 'z'].map((c, n) => m * m * from[c] + 2 * m * e * mid[n] + e * e * to[c]), fade = (1 - i / 13) ** 1.4, s = i ? 0.10 * fade : 0.16; this.halo.add(...p, s * 1.5, s * 1.5, i ? '#ffb43a' : '#ffa92a', i ? 0.6 * fade : 0.95); this.fire.add(p[0], p[1], p[2] + 0.02, s, s, i ? '#ffd46a' : '#fff3c4', i ? 0.7 * fade : 1, k * 4 + i); } }
  card(card, t, dt) {
    const { i, group, glow, pale, text } = card, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, from = E + RISE + i * 0.13, up = t > from ? 0.5 + 0.5 * pop(t, from, 0.5) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.0, 0.45) : after(t, W, 0.35), big = mine ? during(t, W, W + 1.4, 0.2) : 0, size = up * (1 - leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = size > 0.01; const [x, y0, z] = this.at(i), y = y0 - 0.04 * sink - 0.05 * leave + 0.006 * Math.sin(this.last * 1.6 + i * 1.3); group.position.set(x, y, z); group.rotation.set(0, sink > 0 ? 0.42 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0, 0); group.scale.setScalar(Math.max(0.001, this.how.size * size * (1 - 0.14 * sink) * (1 + 0.06 * card.warm + 0.08 * big)));
    if (card.hit.object3D) { card.hit.object3D.position.set(x, y, z); card.hit.object3D.scale.setScalar(this.how.size); } if (!group.visible || !game) return; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine; pale.visible = sink > 0.01; pale.material.opacity = 0.6 * sink; if (shine > 0.02) this.halo.add(x, y, z - 0.03, 0.7 * this.how.size, 0.7 * this.how.size, '#ffb02e', 0.4 * shine);
    const n = game.cards[i]; if (card.says !== n) { card.says = n; const { c, canvas, map } = text, W1 = canvas.width; c.clearRect(0, 0, W1, W1); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = '800 300px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif'; c.fillStyle = '#8a3a14'; c.fillText(String(n), W1 / 2, 318); for (let q = 0; q < n; q += 1) { c.beginPath(); c.arc(W1 / 2 + (q - (n - 1) / 2) * 56, 400, 21, 0, Math.PI * 2); c.fillStyle = '#4f8c22'; c.fill(); } map.needsUpdate = true; }
  }
  line(t) { const E = this.yours, W = this.right, game = this.game; if (!game || !this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12 + (this.late ?? 0), to: Math.min(W + 3.4 + (this.late ?? 0) * 1.5, this.long - 0.15) }; const X = this.wrong; return t >= X && t < X + 2.6 ? { text: game.wrong, from: X + 0.1, to: X + 2.6 } : { text: game.ask, from: t >= X ? X + 2.6 : E + 0.15, to: Infinity }; }
  remove() { super.remove(); for (const card of this.cards) { card.group.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } }); } }
}
void clamp01;
