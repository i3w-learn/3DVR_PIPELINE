/**
 * The game of "The Hare and the Tortoise": five flowers for the finish.
 *
 * After five of the ten lines one of the animals asks one small thing, and three round
 * cards rise at the edge of the path with a picture and a word, so a child who cannot read can play. The right
 * one turns into a flower that flies on along the path; it hangs in the garland of the finish and stays there. When
 * the tortoise gets there the child's flowers are waiting for him, and in the evening all five glow.
 *
 * It is the game of the magic words (jadukhel.js: what is remembered, how a card is chosen, the bubble,
 * sparkles; its bells are left out, this story has no sound but the voice) with the round cards of the fish queen (jalrani-khel.js). Nobody has to play: the right card
 * lights by itself. The pictures are photographs of the lesson's own animals on one sheet
 * (textures/pagdandi_cards.jpg, taken by tools/build/pagdandi-cards.js). Every sentence comes from GAME in tools/build/storyharetortoise.js.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { as, finished as made, softBox } from './finish-kit.js';
import { place } from './terrain.js';
import { HUNG } from './pagdandi-party.js';
import { after, clamp01, during, mix, quiet } from './pagdandi-stuff.js';

/** From half its size to all of it, a little over and back. */
const grown = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return 0.5 + 0.5 * (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2); };
/** Three cards in one straight row at the lower right, flat to the child's eyes; in a headset low and near before the child, lying back a little. */
const CARD = { side: 0.755, x: 0.31, y: 1.04, z: -0.86, r: 0.165, size: 0.735, lean: -0.1 }, LOW = { x: 0.305, y: 0.515, z: -1.06, size: 0.75 }, RISE = 0.7, INK = '#5a2a12', COLS = 5, ROWS = 3;
/** When the flower leaves the card, and how long it flies. */
export const FLY = 0.35, FLIGHT = 1.35;
const A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Vector3();

export class PathKhel extends Khel {
  constructor({ el, root }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false; this.flying = null;
    const map = this.map = new THREE.TextureLoader().load('assets/textures/pagdandi_cards.jpg'); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; this.faceOn = new THREE.MeshBasicMaterial({ map, fog: false, toneMapped: false });
  }

  build() {
    const r = CARD.r, back = made([
      ...as('plain', { geometry: new THREE.CylinderGeometry(r + 0.013, r + 0.013, 0.02, 26), matrix: place(0, 0, -0.012, { rx: Math.PI / 2 }), color: '#fff6e0' }),
      ...as('painted', { geometry: softBox(0.385, 0.134, 0.024, 0.011, 1), matrix: place(0, -r - 0.05, -0.006), color: '#c5281f' }), ...as('painted', { geometry: softBox(0.365, 0.114, 0.018, 0.008, 1), matrix: place(0, -r - 0.05, 0.004), color: '#fffaf0' }),
    ]), rim = new THREE.CylinderGeometry(r + 0.032, r + 0.032, 0.008, 26).rotateX(Math.PI / 2);
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), stuff = back.material.clone(); stuff.onBeforeCompile = back.material.onBeforeCompile; stuff.customProgramCacheKey = () => 'pagdandi-card'; stuff.transparent = true; stuff.side = THREE.FrontSide; const board = quiet(new THREE.Mesh(back.geometry, stuff)), front = this.faceOn.clone(); front.transparent = true; board.renderOrder = 7.4;
      const face = quiet(new THREE.Mesh(new THREE.CircleGeometry(r, 32), front)), text = sheet(768, 240, 0.35, 0.1094, 9), glow = quiet(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }))), pale = quiet(new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: '#97a08a', transparent: true, opacity: 0, fog: false })));
      face.userData.uv = face.geometry.getAttribute('uv').clone(); text.mesh.position.set(0, -r - 0.05, 0.0145); glow.position.z = -0.028; pale.position.z = 0.003; face.renderOrder = 7.6; glow.renderOrder = 7.2; pale.renderOrder = 9; group.add(board, face, text.mesh, glow, pale); group.visible = false; group.rotation.order = 'YXZ'; group.traverse((o) => { o.frustumCulled = false; if (o.material) o.material.depthTest = false; }); this.root.add(group);
      const card = { i, group, board, face, text, glow, pale, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(card); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target({ i, over }) {
    const box = document.createElement('a-entity'); box.setAttribute('geometry', { primitive: 'box', width: 0.38, height: 0.5, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (this.open(i)) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => this.choose(i)); box.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0));
    this.el.appendChild(box); return box;
  }

  see(number, step, t, lang) { super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 0 }, lang); }
  /** How far flower `n` is there: those won in the steps before are; this step's from when it leaves its card. `won`: when. */
  has(n, own, t, won) { return n < own ? 1 : n > own ? 0 : after(t, won + FLY + FLIGHT - 0.05, 0.3); }

  /** `from`: who asks, { x, y, z }; `at`: where the bubble is; `set`: where the land stands; `flower`: which of the five this step wins; `home`: the garland is in view. */
  show(t, dt, { from, at, set, flower, home }) {
    this.near = Boolean(this.el.sceneEl.renderer?.xr?.isPresenting) || Boolean(this.asIfWorn); this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours; if (this.playing && !this.cards.length) this.build(); this.level(t); this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, from, from, at); this.flying = null;
    if (this.playing && t > W) {
      const big = !this.won?.alone, [cx, cy, cz] = this.at(this.step.game.right), k0 = this.front ? 1 : 0.62; A.set(cx, cy + 0.03, cz + 0.06); this.burst(t - W - 0.05, A, big ? 56 : 40, 0.5 * k0);
      // The flower: up from the card, along the path; into the garland if that is in view, otherwise on to it, out of sight.
      const h = HUNG[flower], k = clamp01((t - W - FLY) / FLIGHT); if (home) B.copy(h).add(set); else B.set(4.6, 1.75, -3.6); if (t > W + FLY && k < 1) { const e = k * k * (3 - 2 * k) * 0.6 + k * 0.4, m = 1 - e; M.set(mix(A.x, B.x, 0.35), Math.max(A.y, B.y) + 0.45, mix(A.z, B.z, 0.4)); const p = (q) => { const n = 1 - q; return [n * n * A.x + 2 * n * q * M.x + q * q * B.x, n * n * A.y + 2 * n * q * M.y + q * q * B.y, n * n * A.z + 2 * n * q * M.z + q * q * B.z]; }, at2 = p(e); void m; this.flying = { n: flower, at: at2, size: mix(0.12, 0.27, e) * after(k, 0, 0.12) * (home ? 1 : 1 - after(k, 0.9, 0.1)), turn: k * 7 }; for (let i = 1; i < 11; i += 1) { const q = e - i * 0.03; if (q <= 0) break; const [x, y, z] = p(q), f = (1 - i / 11) ** 1.3, s = 0.1 * f * mix(0.8, 1.7, e); this.fire.add(x, y - 0.012 * i * (1 - k), z, s, s, i % 2 ? '#ffd76a' : '#ff9ac0', 0.85 * f, i + k * 6); } this.halo.add(at2[0], at2[1], at2[2] - 0.03, 0.55 * mix(0.6, 1.4, e), 0.55 * mix(0.6, 1.4, e), '#ffd070', 0.7); }
      if (home) this.burst(t - W - FLY - FLIGHT, B, 40, 0.7);
    } this.fire.end(); this.halo.end();
  }
  /** How wide the plate really is: a long question must not touch the pole beside it (`at.right`). */
  drawBubble(...all) {
    super.drawBubble(...all); const { c, canvas } = this.bubble, W = canvas.width, row = c.getImageData(0, Math.round(canvas.height * 0.62), W, 1).data; let i = 0; while (i < W / 2 && row[i * 4 + 3] < 20) i += 1; this.half = ((W / 2 - i) / W) * 1.6;
  }
  /** What is asked grows like the cards, from half its size in a soft light. */
  talk(t, from, answers, at) {
    super.talk(t, from, answers, at); const { mesh } = this.bubble, line = this.line(t); if (!mesh.visible || !line) return; at.x = Math.min(at.x, (at.right ?? 9) - (this.half ?? 0) * (at.size ?? 1)); const up = (mesh.position.y - at.y) / mesh.scale.x, s = grown(t, line.from, 0.42) * (at.size ?? 1); mesh.scale.setScalar(s); mesh.position.set(at.x, at.y + up * s, mesh.position.z); mesh.material.transparent = true; mesh.material.opacity = after(t, line.from, 0.24) * (1 - after(t, line.to - 0.2, 0.18));
  }
  get front() { return this.near; }
  /** Where card `i` stands. */
  at(i) { return this.front ? [(i - 1) * LOW.x, this.low, LOW.z + 0.05 * Math.abs(i - 1)] : [CARD.side + (i - 1) * CARD.x, CARD.y, CARD.z]; }
  /** In a headset the row lies in the middle below the players, whole in the round picture for small and for tall: its height goes with the eye, and stays while the cards are up. */
  level(t) {
    if (!this.front || (this.low !== undefined && t > this.yours + RISE)) return; const { camera, renderer } = this.el.sceneEl, eye = A.setFromMatrixPosition((renderer?.xr?.isPresenting ? renderer.xr.getCamera() : camera).matrixWorld).y - 1.2; this.low = LOW.y + Math.max(-0.5, Math.min(0.6, eye)) * (eye < 0 ? 0.37 : 0.9); this.lean = -0.85 * Math.atan2(1.2 + eye - this.low, -LOW.z);
  }

  card(card, t, dt) {
    const { i, group, glow, pale, face, text } = card, E = this.yours, W = this.right, game = this.step.game, mine = i === game?.right, f = game?.cards?.[i] ?? 0, own = this.front ? LOW.size : CARD.size;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, from = E + RISE + i * 0.13, up = t ? after(t, from, 0.32) : 0, sink = after(t, miss, 0.55), gone = after(t, miss + 0.75, 0.5), leave = mine ? after(t, W + 1.0, 0.4) : after(t, W, 0.34), big = mine ? during(t, W, W + 1.4, 0.2) : 0, there = up * (1 - leave) * (1 - gone), size = grown(t, from, 0.5) * (1 + (mine ? 0.12 : -0.06) * leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = there > 0.01;
    const [cx, cy, cz] = this.at(i), y = cy + own * (-0.1 * (1 - up) - 0.055 * sink + 0.03 * big), z = cz - 0.07 * sink + 0.03 * big;
    group.position.set(cx, y, z); const lean = this.front ? this.lean : CARD.lean, turn = this.front ? -Math.atan2(cx, -cz) : 0; group.rotation.set(lean, turn, sink > 0 ? 0.05 * Math.sin((t - miss) * 9) * Math.exp(-(t - miss) * 2) : 0); group.scale.setScalar(Math.max(0.001, own * size * (1 - 0.13 * sink) * (1 + 0.06 * card.warm + 0.1 * big)));
    if (card.hit.object3D) { card.hit.object3D.position.set(cx, y - 0.045 * own, z); card.hit.object3D.rotation.order = 'YXZ'; card.hit.object3D.rotation.set(lean, turn, 0); card.hit.object3D.scale.setScalar(own); }
    if (!group.visible) return; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * there; pale.visible = sink > 0.01; pale.material.opacity = 0.6 * sink * there; card.board.material.opacity = face.material.opacity = there; if (shine > 0.02) this.halo.add(cx, y, z - 0.05, 0.85 * own, 0.85 * own, '#ffb02e', 0.6 * shine * there);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((f % COLS) + was.getX(k)) / COLS, (ROWS - 1 - Math.floor(f / COLS) + was.getY(k)) / ROWS); uv.needsUpdate = true; }
    text.mesh.material.opacity = mix(1, 0.4, sink) * there; const word = this.game.names[f], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, /* each word as large as its plate lets it be: the short ones are not held small by the long ones */ at = (edge) => fit(c, word, this.lang, canvas.width - edge, canvas.height * 1.05, ink ? 184 : 208, 1), wide = at(62), set = wide && wide.size < 170 ? at(40) : wide; c.clearRect(0, 0, canvas.width, canvas.height); if (set) { /* no sign above or below a letter is cut off by the edge */ c.font = set.font; const ink2 = c.measureText(word), base = canvas.height / 2 + set.size * (set.own ? 0.33 : 0.35), over = Math.max(0, 7 - (base - ink2.actualBoundingBoxAscent)), under = Math.max(0, base + ink2.actualBoundingBoxDescent - canvas.height + 5); write(c, set, canvas.width / 2, canvas.height / 2 + (over && under ? (over - under) / 2 : over - under), INK); } map.needsUpdate = true; card.says = says; }
  }

  /** Which line is up at second `t`. */
  line(t) { const E = this.yours, W = this.right, { game } = this; if (!game || !this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: Math.min(W + 3.4, this.long - 0.15) }; const X = this.wrong; return t >= X && t < X + 2.6 ? { text: game.wrong, from: X + 0.1, to: X + 2.6 } : { text: game.ask, from: t >= X ? X + 2.6 : E + 0.15, to: Infinity }; }
  remove() { super.remove(); this.faceOn.dispose(); this.map.dispose(); }
}
