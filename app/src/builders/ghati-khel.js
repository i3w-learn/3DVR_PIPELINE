/**
 * The questions of "गिनती 1 से 20" (ghati.js): "How many flowers?" when a row is full, and once "What comes after 8?". The great figure is away then; the girl asks,
 * and three cream plates with solid figures come up before the grass, under the heads of the flowers, so that a child can count them and choose. A plate
 * that does not fit shakes its head kindly, and the flowers are counted once more with light (ghati-natak.js); the right one sends its light to the girl: another part of her
 * wreath, and petals in her basket. Nobody has to play: the right plate lights by itself before the step ends.
 *
 * What is remembered, how a card is chosen, the bubble, sparkles and bells are those of the magic words (jadukhel.js). Every sentence comes from
 * tools/build/ginti.js. Registers nothing.
 */
import { fit, Khel, letters, plate, write } from './jadukhel.js';
import { V, after, clamp01, during, mix, pop, quiet } from './ghati-stuff.js';

/** The plates in the room: the middle one, how far apart, how large. They stand over the ground and nearer than every blade of grass that is higher. The question: [x, y of its lower edge, z, size]. */
const PLATE = { x: -0.310, y: 0.888, z: -1.08, gap: 0.330, size: 0.270 }, ASK = { flat: [1.18, 1.715, -1.5, 0.74], lens: [1.16, 1.70, -1.5, 0.61] }, NARROW = 1.19, RISE = 0.7, FLY = 0.25, FLIGHT = 0.85, A = V(), B = V();
/** When the light has reached her, seconds after the right choice. */
export const ARRIVES = FLY + FLIGHT;
/** A plate of 1 x 1 with round corners, a little thick, its face at z = 0. */
function slab(wide, thick, r, z) { const s = new THREE.Shape(), a = wide / 2 - r; s.moveTo(-a, -a - r); s.lineTo(a, -a - r); s.absarc(a, -a, r, -Math.PI / 2, 0); s.lineTo(a + r, a); s.absarc(a, a, r, 0, Math.PI / 2); s.lineTo(-a, a + r); s.absarc(-a, a, r, Math.PI / 2, Math.PI); s.lineTo(-a - r, -a); s.absarc(-a, -a, r, Math.PI, Math.PI * 1.5); return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 2, curveSegments: 5 }).translate(0, 0, z - thick - 0.014); }

export class GhatiKhel extends Khel {
  constructor({ el, root }) { super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false; this.bubble.mesh.material.depthTest = false; this.bubble.mesh.renderOrder = 19; }
  build() {}
  /** `ank`: the great figures; the plates borrow their shapes. */
  make(ank) {
    this.ank = ank; const wood = this.wood = new THREE.MeshStandardMaterial({ color: '#8b5a30', roughness: 0.7, envMapIntensity: 0.4, emissive: '#8b5a30', emissiveIntensity: 0.25 }), cream = this.cream = new THREE.MeshStandardMaterial({ color: '#fff3d8', roughness: 0.75, envMapIntensity: 0.4, emissive: '#fff3d8', emissiveIntensity: 0.22 }), back = this.back = slab(1.07, 0.05, 0.16, -0.012), face = this.face = slab(0.94, 0.03, 0.12, 0.016), ring = this.ring = slab(1.17, 0.02, 0.19, -0.05);
    for (let i = 0; i < 3; i += 1) { const group = new THREE.Group(), glow = quiet(new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: '#ffc24a', transparent: true, fog: false, toneMapped: false }))), frame = quiet(new THREE.Mesh(back, wood)), front = quiet(new THREE.Mesh(face, cream)), digit = quiet(new THREE.Mesh(ank.all[0].children[0].geometry, ank.all[0].children[0].material)); digit.position.z = 0.016; group.add(glow, frame, front, digit); group.visible = false; this.root.add(group); const card = { i, group, glow, digit, hands: [], warm: 0, over: new Set(), of: 0 }; card.hit = this.target(card); this.cards.push(card); } this.ready = true;
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'), open = () => this.open(card.i); box.setAttribute('geometry', { primitive: 'box', width: 1.12, height: 1.12, depth: 0.1 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) this.choose(card.i); }); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  /** `yours`: the second from which it is the child's turn. */
  see(number, step, t, yours, lang) { letters(lang); const q = step.ask, say = q && (q.say[lang] ?? q.say.en); super.see(number, { ...step, length: step.length * 1000, game: q && { cards: q.cards, right: q.right, en: { ask: say[0], yes: say[1], wrong: say[2] } } }, t, { yours }, 'en'); this.lang = lang; }
  at(i) { return [PLATE.x + (i - 1) * PLATE.gap, PLATE.y, PLATE.z]; }
  /** `head`: the girl's, in the room; `crown`: where the light flies to. */
  show(t, dt, head, crown, lens) {
    this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours, at = lens ? ASK.lens : ASK.flat; if (this.ready) this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); const deep = at[2] / (head.z || -1.5), x = head.x * deep; this.talk(t, { x }, { x }, { x: at[0], y: at[1], z: at[2], size: at[3] });
    if (this.playing && t > W) { const big = !this.won?.alone; A.set(...this.at(this.step.game.right)); A.z += 0.05; this.burst(t - W - 0.05, A, big ? 34 : 24, 0.28); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); }
      const k = (t - W - FLY) / FLIGHT; if (k > 0 && k < 1.3) for (let i = 11; i >= 0; i -= 1) { const q = k - i * 0.03; if (q <= 0 || q > 1) continue; const e = q * q * (3 - 2 * q), m = 1 - e, fade = (1 - i / 12) ** 1.4, s = i ? 0.075 * fade : 0.13, side = crown.x + 0.80, low = crown.y - 0.25; /* round her shoulder, not across her face */ B.set(m * m * A.x + 2 * m * e * side + e * e * crown.x, m * m * A.y + 2 * m * e * low + e * e * crown.y, m * m * A.z + 2 * m * e * mix(A.z, crown.z, 0.4) + e * e * (crown.z + 0.10)); this.halo.add(B.x, B.y, B.z, s * 1.5, s * 1.5, '#ffb43a', i ? 0.6 * fade : 0.95); this.fire.add(B.x, B.y, B.z + 0.01, s, s, i ? '#ffd76a' : '#fff3c4', i ? 0.7 * fade : 1, q * 4 + i); } this.burst(t - W - ARRIVES, crown, 16, 0.26); }
    this.fire.end(); this.halo.end();
  }
  card(card, t, dt) {
    const { i, group, glow, digit } = card, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, up = t ? pop(t, E + RISE + i * 0.13, 0.5) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.3, 0.45) : after(t, W, 0.4), big = mine ? during(t, W, W + 1.7, 0.2) : 0, size = up * (1 - leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = size > 0.02; const [cx, cy, cz] = this.at(i), x = cx, y = cy - 0.05 * (1 - Math.min(1, up)) - 0.012 * sink + 0.012 * big + 0.003 * Math.sin(this.last * 1.6 + i * 1.3), z = cz - 0.03 * sink + 0.02 * big + 0.012 * card.warm;
    group.position.set(x, y, z); group.rotation.set(-Math.atan2(1.25 - y, -z) * 0.55, sink > 0 && miss < Infinity ? 0.42 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0, 0); group.scale.setScalar(Math.max(0.001, PLATE.size * size * (1 - 0.14 * sink) * (1 + 0.05 * card.warm + 0.07 * big))); if (card.hit.object3D) { card.hit.object3D.position.set(cx, cy, cz); card.hit.object3D.scale.setScalar(PLATE.size); } if (!group.visible || !game) return;
    const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine; const n = game.cards[i]; if (card.of !== n) { card.of = n; const from = this.ank.all[n - 1], s = n > 9 ? 0.60 : 0.72; digit.geometry = from.children[0].geometry; digit.material = from.children[0].material; digit.scale.set(s, s, s * 0.8); }
  }
  /** Which line is up at second `t`. */
  line(t) { const E = this.yours, W = this.right, game = this.game; if (!game || !this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: Math.min(W + 2.6, this.long - 0.7) }; const X = this.wrong; return t >= X && t < X + 2.4 ? { text: game.wrong, from: X + 0.1, to: X + 2.4 } : { text: game.ask, from: t >= X ? X + 2.4 : E + 0.35, to: Infinity }; }
  /** As in the magic words, but narrow: two short rows, so that it fits over her head. */
  drawBubble(text, tail) {
    const { c, canvas, map } = this.bubble, W = canvas.width, H = canvas.height, per = W / 1.6, foot = 0.12 * per, pad = 44; c.clearRect(0, 0, W, H); const set = fit(c, text, this.lang, NARROW * per - 2 * pad, H - foot - pad * 1.5 - 24, text.length < 17 ? 190 : 150, 3); if (!set) return;
    const w = Math.max(520, set.wide + pad * 2.2), h = set.step * set.lines.length + pad * 1.5, x = (W - w) / 2, y = H - foot - h, tx = W / 2 + Math.max(-w / 2 + 120, Math.min(w / 2 - 120, (tail ?? 0) * per)), tip = tx + Math.sign(tail || 0.01) * 30, root = y + h - 12, wedge = () => { c.beginPath(); c.moveTo(tx - 56, root); c.lineTo(tip, H - 8); c.lineTo(tx + 56, root); c.closePath(); };
    c.lineWidth = 14; c.strokeStyle = '#e79a2b'; c.fillStyle = '#fffaf0'; c.lineJoin = 'round'; wedge(); c.stroke(); plate(c, x, y, w, h, 64); c.stroke(); c.fill(); wedge(); c.fill(); write(c, set, W / 2, y + h / 2, '#33203f'); map.needsUpdate = true; /* where the paper lies on its sheet, for the checks */ this.bubble.mesh.userData.paper = [x / W, y / H, (x + w) / W, (y + h) / H];
  }
  remove() { this.gone = true; super.remove(); for (const o of [this.back, this.face, this.ring, this.wood, this.cream]) o?.dispose(); }
}
