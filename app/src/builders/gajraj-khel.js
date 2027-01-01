/**
 * The game of "हाथी राजा कहाँ चले": "Feed the king".
 *
 * After four of the lines the girl asks one small thing, and three round cards rise in one straight row on the sand
 * before the child, each with a picture and one word, so a child who cannot read can play. The right one sends a ladoo
 * through the air to the brass plate on the table; in the last step the boy holds that plate out, and the king eats
 * them. In the song and at the end the child plays freely: who is touched, answers (gajraj-chhua.js).
 *
 * It is the game of the magic words (jadukhel.js: what is remembered, how a card is chosen, the bubble, sparkles, bells),
 * in the manner of the fort lamps (kila-khel.js). Nobody has to play: the right card answers by itself. The pictures are
 * photographs of the lesson's own things and of real models, on one sheet (textures/gajraj_cards.webp, taken by
 * tools/build/gajraj-cards.js). Every sentence comes from GAME in tools/build/kavitahathi.js.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { as, finished as made, softBox } from './finish-kit.js';
import { place } from './terrain.js';
import { after, clamp01, during, mix } from './gajraj-stuff.js';

const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; }, still = (m) => { m.userData.castShadow = false; m.userData.receiveShadow = false; return m; };
/** The row on the screen, just over the line of text; in a headset nearer and lower, tipped to the eyes, in reach of a hand. */
const CARD = { x: 0.462, y: 0.582, z: -1.42, r: 0.148, size: 1.3 }, LOW = { side: 0.08, x: 0.295, y: 0.685, z: -0.68, size: 0.80, lean: -0.42, turn: -0.26 }, RISE = 0.7, INK = '#4a1d10', COLS = 5, ROWS = 2;
/** Which ladoo each step wins; when it leaves the card, and how long it flies. */
export const WINS = { march: 0, swing: 1, eat: 2, creak: 3 }, FLY = 0.35, FLIGHT = 1.25;
const A = new THREE.Vector3();
/** The same stuff once more, for one card alone, so that this card can fade. */
const own = (m) => Object.assign(m.clone(), { onBeforeCompile: m.onBeforeCompile, customProgramCacheKey: m.customProgramCacheKey, transparent: true });

export class GajrajKhel extends Khel {
  constructor({ el, root }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false;
    const map = this.map = new THREE.TextureLoader().load('assets/textures/gajraj_cards.webp'); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; this.faceOn = new THREE.MeshBasicMaterial({ map, fog: false, toneMapped: false });
  }

  build() {
    const r = CARD.r, back = made([...as('plain', { geometry: new THREE.CircleGeometry(r + 0.012, 32), matrix: place(0, 0, -0.002), color: '#fff2d2' }), ...as('wood', { geometry: softBox(0.318, 0.108, 0.022, 0.010, 1), matrix: place(0, -r * 0.90, 0.006), color: '#a5502f' }), ...as('painted', { geometry: new THREE.BoxGeometry(0.300, 0.090, 0.016), matrix: place(0, -r * 0.90, 0.014), color: '#fff6e2' })]), rim = new THREE.CylinderGeometry(r + 0.030, r + 0.030, 0.008, 28).rotateX(Math.PI / 2);
    const stuff = back.material; for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), board = i ? new THREE.Mesh(back.geometry) : back; if (i) Object.assign(board.userData, back.userData); board.material = own(stuff); board.userData.castShadow = false;
      const face = still(new THREE.Mesh(new THREE.CircleGeometry(r, 28), own(this.faceOn))), text = sheet(768, 230, 0.292, 0.0875, 4), glow = still(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }))), pale = still(new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshBasicMaterial({ color: '#a08d80', transparent: true, opacity: 0, fog: false })));
      face.userData.uv = face.geometry.getAttribute('uv').clone(); text.mesh.position.set(0, -r * 0.90, 0.0235); glow.position.z = -0.026; pale.position.z = 0.003; [glow, board, face, pale, text.mesh].forEach((m, n) => { m.renderOrder = 6 + n; }); group.add(board, face, text.mesh, glow, pale); group.visible = false; group.rotation.order = 'YXZ'; this.root.add(group);
      const card = { i, group, board, face, text, glow, pale, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(() => this.open(i), card.over, () => this.choose(i), 0.345, 0.40, i); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(open, over, pick, w, h, i) {
    const box = document.createElement('a-entity'); box.setAttribute('geometry', { primitive: 'box', width: w, height: h, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) pick(); }); box.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }

  see(number, step, t, lang) { super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 0 }, lang); this.row = step.row ?? 0; }
  /** A ladoo of the plate at second `t` of a step: 0 while it is not won, 1 when it lies there, or where it flies: [x, y, z, size], as the set counts. */
  ladoo(i, step, t, won, dish, off) {
    const own = WINS[step.act], done = Object.entries(WINS).filter(([, k]) => k === i)[0][0], order = ['hello', 'march', 'swing', 'home', 'eat', 'sit', 'creak', 'together', 'bye']; if (own !== i) return order.indexOf(step.act) > order.indexOf(done) ? 1 : 0;
    const k = (t - won - FLY) / FLIGHT; if (!(k > 0)) return 0; if (k >= 1) return 1; const [cx, cy, cz] = this.at(step.game.right), e = k * k * (3 - 2 * k) * 0.6 + k * 0.4, to = [dish[0], dish[1] + (i === 3 ? 0.118 : 0.05), dish[2]], from = [cx - off.x, cy + 0.06 - off.y, cz - off.z + 0.05]; return [mix(from[0], to[0], e), mix(from[1], to[1], e) + 0.55 * Math.sin(Math.PI * e), mix(from[2], to[2], e), Math.min(1, k * 6) * (1 + 0.5 * Math.sin(Math.PI * k))];
  }

  /** `from`: the top of the head of who asks, in the room; `at`: where the bubble is; `dish`: the plate, in the room. */
  show(t, dt, { from, at, dish }) {
    this.near = Boolean(this.el.sceneEl.renderer?.xr?.isPresenting) || this.asIfWorn; this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours; if (this.playing && !this.cards.length) this.build(); this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, from, from, at);
    if (t > W) { const big = !this.won?.alone, [cx, cy, cz] = this.at(this.step.game.right); A.set(cx, cy + 0.05, cz + 0.08); this.burst(t - W - 0.05, A, big ? 52 : 38, 0.42); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); } this.burst(t - W - FLY - FLIGHT, A.set(...dish), 26, 0.55); }
    this.fire.end(); this.halo.end();
  }
  at(i) { return this.near ? [LOW.side + (i - 1) * LOW.x, LOW.y, LOW.z + 0.07 * Math.abs(i - 1)] : [this.row + (i - 1) * CARD.x, CARD.y + (this.rise ?? 0), CARD.z]; }

  card(card, t, dt) {
    const { i, group, board, glow, pale, face, text, near = this.near } = card, E = this.yours, W = this.right, game = this.step.game, mine = i === game?.right, f = game?.cards?.[i] ?? 0, size0 = near ? LOW.size : CARD.size;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, up = t ? pop(t, E + RISE + i * 0.13, 0.55) : 0, no = clamp01((t - miss) / 1.1), sink = after(t, miss + 0.7, 0.5), leave = mine ? after(t, W + 1.15, 0.45) : after(t, W, 0.4), big = mine ? during(t, W, W + 1.5, 0.2) : 0, fade = t ? after(t, E + RISE + i * 0.13, 0.32) * (1 - leave) : 0, size = (0.5 + 0.5 * up) * (1 - 0.4 * leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = fade > 0.01; board.material.opacity = fade; face.material.opacity = fade;
    // A card that does not fit shakes its head, kindly, and steps back.
    const [cx, cy, cz] = this.at(i), nod = t > miss ? Math.sin(no * Math.PI * 5) * (1 - no) : 0, x = cx + 0.012 * nod, y = cy - 0.22 * (1 - clamp01(up)) - 0.03 * sink - 0.08 * leave + 0.02 * big, z = cz - 0.07 * sink + 0.03 * big, lean = near ? LOW.lean : 0, turn = near ? LOW.turn - 0.22 * (i - 1) : 0;
    group.position.set(x, y, z); group.rotation.set(lean, turn + 0.42 * nod, 0); group.scale.setScalar(Math.max(0.001, size0 * size * (1 - 0.13 * sink) * (1 + 0.06 * card.warm + 0.10 * big)));
    if (card.hit.object3D) { card.hit.object3D.position.set(cx, cy - 0.02, cz); card.hit.object3D.rotation.order = 'YXZ'; card.hit.object3D.rotation.set(lean, turn, 0); card.hit.object3D.scale.setScalar(size0); }
    if (!group.visible) return; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * fade; pale.visible = sink > 0.01; pale.material.opacity = 0.55 * sink * fade; if (shine > 0.02) this.halo.add(x, y, z - 0.05, 0.75, 0.75, '#ffb02e', 0.55 * shine);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((f % COLS) + was.getX(k)) / COLS, (ROWS - 1 - Math.floor(f / COLS) + was.getY(k)) / ROWS); uv.needsUpdate = true; }
    text.mesh.material.opacity = mix(1, 0.45, sink) * fade; const word = this.game.names[f], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 30, canvas.height - 6, s, 1), least = Math.min(...game.cards.map((q) => (one(this.game.names[q], 172)?.step ?? 172) / (ink ? 1.34 : 1.16))), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }

  /** Which line is up at second `t`. */
  line(t) {
    const E = this.yours, W = this.right, game = this.game, { act, tells } = this.step; if (!game) return null; if (!this.playing) return tells ? { text: game.ask, from: tells[0], to: tells[1] } : null; void act;
    if (t >= W) return { text: game.yes, from: W + 0.12, to: Math.min(this.long - 0.15, W + 3.6) }; const X = this.wrong; return t >= X && t < X + 2.8 ? { text: game.wrong, from: X + 0.1, to: X + 2.8 } : { text: game.ask, from: t >= X ? X + 2.8 : E + 0.15, to: Infinity };
  }

  remove() { super.remove(); this.faceOn.dispose(); this.map.dispose(); }
}
