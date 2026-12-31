/**
 * The game of "The Lion and the Mouse": "Light the firefly lamps".
 *
 * In five steps one small thing is asked, and three round cards rise in one row on the left, clear of everybody, each with a picture and one short
 * word, so a child who cannot read can play. The right one sends a spark up into the banyan, and there one more lantern flower fills with fireflies: five
 * questions, five lamps, and they all glow in the evening. A card that does not fit only shakes its head and sinks away. Nobody has to play: the right
 * card lights by itself, and Back and Next find all lamps as they were.
 *
 * It is the game of the magic words and of the fish (jadukhel.js, jalrani-khel.js): what is remembered, how a card is chosen, the plate of writing,
 * sparkles, bells. The pictures are photographs of the lesson's own things, on one sheet (textures/vanraj_cards.webp, taken by
 * tools/build/vanraj-cards.js). Every sentence comes from GAME in tools/build/storylion.js.
 */
import { as, finished as made, softBox } from './finish-kit.js';
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { place } from './terrain.js';
import { TAU, after, clamp01, during, mix, quiet, ramp, shape, smooth, some, underLeaves } from './vanraj-stuff.js';

/** From half its size to all of it, a little over and back. */
const grown = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return 0.5 + 0.5 * (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2); };
/** Three cards in one row, on the left where only grass is; in a headset low and near before the child, lying back a little. */
const CARD = { side: -0.785, x: 0.32, y: 1.0, z: -0.86, r: 0.165, size: 0.82, lean: -0.05 }, LOW = { side: -0.44, x: 0.35, y: 0.59, z: -1.02, size: 0.86, lean: -0.42, turn: 0.28 }, RISE = 0.7, INK = '#4a2410', COLS = 5, ROWS = 3;
export const FLY = 0.4, FLIGHT = 1.2;
/** The five lantern flowers: where each hangs (its middle) and how long its stalk is. */
export const LAMPS = [[-0.6, 3.0, -2.72, 0.75], [-0.26, 2.84, -2.78, 0.85], [0.08, 3.05, -2.74, 0.6], [0.4, 2.88, -2.82, 0.75], [0.7, 3.12, -2.78, 0.5]];
const A = new THREE.Vector3(), B = new THREE.Vector3();

/** Lantern flowers: thin dry paper with ribs, on a stalk; full of fireflies they glow from inside. */
export class Lamps {
  constructor(on) {
    const P = [], uv = [], I = [], rows = 8, cols = 15; for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1) { const s = i / rows, a = (j / cols) * TAU, r = 0.082 * Math.sin(Math.PI * Math.min(1, 0.06 + s * 0.93) ** 0.8) ** (s > 0.5 ? 1.15 : 0.75) * (1 + 0.1 * Math.abs(Math.cos(a * 2.5))) + 0.002; P.push(Math.cos(a) * r, 0.085 - 0.19 * s, Math.sin(a) * r); uv.push(j / cols, s); if (i < rows && j < cols) { const b = i * (cols + 1) + j; I.push(b, b + 1, b + cols + 2, b, b + cols + 2, b + cols + 1); } }
    const b = P.length / 3; for (let i = 0; i <= 4; i += 1) for (let j = 0; j < 4; j += 1) { const a = (j / 3) * TAU, s = i / 4; P.push(Math.cos(a) * 0.0055 + 0.02 * Math.sin(s * 5), 0.08 + s, Math.sin(a) * 0.0055); uv.push(0, -0.2); if (i < 4 && j < 3) { const k = b + i * 4 + j; I.push(k, k + 4, k + 5, k, k + 5, k + 1); } }
    const g = shape(P, null, I, { uv: [uv, 2] }), lit = this.lit = new THREE.InstancedBufferAttribute(new Float32Array(LAMPS.length * 2), 2); lit.setUsage(THREE.DynamicDrawUsage); g.setAttribute('lit', lit);
    const m = underLeaves(new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide }), { name: 'lamp', floor: 0.7, head: 'attribute vec2 lit;\nvarying vec2 vLit;\nvarying vec2 vPaper;', move: 'vLit = lit; vPaper = uv; if (uv.y < -0.1) transformed.y = 0.08 + (transformed.y - 0.08) * lit.y;', more: '{ float rib = pow(abs(cos(vPaper.x * 15.708)), 14.0); diffuseColor.rgb = vPaper.y < -0.1 ? vec3(0.30, 0.22, 0.08) : mix(vec3(0.70, 0.30, 0.09), vec3(0.42, 0.15, 0.04), rib) * (0.8 + 0.4 * vPaper.y); }' }), made_ = m.onBeforeCompile; m.onBeforeCompile = (s) => { made_(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'if (vPaper.y > -0.1) { float rib = pow(abs(cos(vPaper.x * 15.708)), 14.0); outgoingLight = mix(outgoingLight, mix(vec3(1.0, 0.40, 0.035), vec3(0.55, 0.15, 0.01), 0.85 * rib) * (0.72 + 0.4 * smoothstep(0.1, 0.65, vPaper.y)), vLit.x); }\n#include <opaque_fragment>'); };
    this.mesh = quiet(new THREE.InstancedMesh(g, m, LAMPS.length)); this.mesh.frustumCulled = false; on.add(this.mesh); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler();
  }
  /** `lit(i)`: how full lamp `i` is, 0 to 1; `dust`: where the small lights are drawn. */
  show(clock, lit, dust, wind = 0, eve = 0) {
    LAMPS.forEach(([x, y, z, long], i) => { const k = lit(i), a = 0.05 * Math.sin(clock * 0.9 + i * 1.7) + 0.35 * wind * Math.sin(clock * 6 + i), top = y + long; this.lit.setXY(i, k, long); this.E.set(0.03 * Math.sin(clock * 0.7 + i), i * 1.3, 0); this.M.compose(A.set(x + Math.sin(a) * long, top - Math.cos(a) * long, z), this.Q.setFromEuler(this.E.set(0.4 * a, i * 1.3, a)), B.set(1.15, 1.15, 1.15)); this.M.elements[13] -= 0; this.mesh.setMatrixAt(i, this.M);
      if (k > 0.01) { const px = x + Math.sin(a) * long, py = top - Math.cos(a) * long, beat = 1 + 0.07 * Math.sin(clock * 2.3 + i * 1.9); dust.add(px, py - 0.01, z - 0.06, 0.62 * k * beat, 0.62 * k * beat, '#ff9a30', (0.16 + 0.44 * eve) * k); for (let n = 0; n < 5; n += 1) { const b = clock * (0.7 + 0.2 * n) + n * 1.26 + i, r = 0.14 + 0.05 * Math.sin(clock * 1.3 + n), on_ = 0.5 + 0.5 * Math.sin(clock * 3 + n * 2 + i); dust.add(px + Math.cos(b) * r, py + 0.11 * Math.sin(b * 1.4 + n), z + Math.sin(b) * r, 0.035, 0.035, '#fff2a0', k * (0.35 + 0.65 * on_)); } } });
    this.mesh.instanceMatrix.needsUpdate = true; this.lit.needsUpdate = true;
  }
  dispose() { this.mesh.dispose(); }
}

export class VanKhel extends Khel {
  constructor({ el, root }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false; this.bubble.mesh.material.depthTest = false;
    const map = this.map = new THREE.TextureLoader().load('assets/textures/vanraj_cards.webp', () => { map.userData.ready = true; }, undefined, () => { map.userData.ready = true; console.error('[vanraj] no cards'); }); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; this.faceOn = new THREE.MeshBasicMaterial({ map, fog: false, toneMapped: false });
  }
  get ready() { return Boolean(this.map.userData.ready); }
  build() {
    const r = CARD.r, back = made([
      ...as('plain', { geometry: new THREE.CylinderGeometry(r + 0.013, r + 0.013, 0.02, 26), matrix: place(0, 0, -0.012, { rx: Math.PI / 2 }), color: '#fff6e0' }),
      ...as('painted', { geometry: softBox(0.384, 0.142, 0.024, 0.011, 1), matrix: place(0, -r - 0.05, -0.006), color: '#b5482a' }), ...as('painted', { geometry: softBox(0.364, 0.122, 0.018, 0.008, 1), matrix: place(0, -r - 0.05, 0.004), color: '#fffaf0' }),
    ]), rim = new THREE.CylinderGeometry(r + 0.032, r + 0.032, 0.008, 26).rotateX(Math.PI / 2);
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), stuff = back.material.clone(); stuff.onBeforeCompile = back.material.onBeforeCompile; stuff.customProgramCacheKey = () => 'vanraj-card'; stuff.transparent = true; stuff.side = THREE.FrontSide; const board = quiet(new THREE.Mesh(back.geometry, stuff)), front = this.faceOn.clone(); front.transparent = true; board.renderOrder = 7.4;
      const face = quiet(new THREE.Mesh(new THREE.CircleGeometry(r, 32), front)), text = sheet(768, 256, 0.36, 0.12, 9), glow = quiet(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }))), pale = quiet(new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: '#a89a80', transparent: true, opacity: 0, fog: false })));
      face.userData.uv = face.geometry.getAttribute('uv').clone(); text.mesh.position.set(0, -r - 0.05, 0.0145); glow.position.z = -0.028; pale.position.z = 0.003; face.renderOrder = 7.6; glow.renderOrder = 7.2; pale.renderOrder = 9; group.add(board, face, text.mesh, glow, pale); group.visible = false; group.rotation.order = 'YXZ'; /* they stand before all that is in the clearing, also before the grass at the child's feet */ group.traverse((o) => { o.frustumCulled = false; if (o.isMesh) o.material.depthTest = false; }); this.root.add(group);
      const card = { i, group, board, face, text, glow, pale, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(() => this.open(i), () => this.choose(i), 0.36, 0.5, i, card.over); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(open, pick, w, h, name, over) {
    const box = document.createElement('a-entity'); box.setAttribute('geometry', { primitive: 'box', width: w, height: h, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = name;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) pick(); }); box.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  see(number, step, t, lang) { super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? Infinity }, lang); }

  /** `lamp`: which lamp this step lights; `set`: where the clearing stands; `at`: where the plate of the question is. */
  show(t, dt, { lamp, set, at }) {
    this.near = Boolean(this.el.sceneEl.renderer?.xr?.isPresenting) || Boolean(this.asIfWorn); this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours; if (this.playing && !this.cards.length) this.build(); this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, null, null, at);
    if (this.playing && t > W) {
      const big = !this.won?.alone, i = this.step.game.right, [cx, cy, cz] = this.at(i), k0 = this.front ? 1 : 0.7; A.set(cx, cy + 0.03, cz + 0.06); this.burst(t - W - 0.05, A, big ? 56 : 40, 0.5 * k0); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); }
      const l = LAMPS[lamp]; if (l) { const k = (t - W - FLY) / FLIGHT; B.set(l[0] + set.x, l[1] + set.y, l[2] + set.z + 0.1); this.spark(k, A, B); if (k > 0.95) this.burst(t - W - FLY - FLIGHT, B, 40, 0.7); }
    } this.fire.end(); this.halo.end();
  }
  /** A firefly with a tail: from the card up into the tree. */
  spark(k, from, to) {
    if (k <= 0 || k > 1.3) return; const mid = [mix(from.x, to.x, 0.45), Math.max(from.y, to.y) + 0.25, mix(from.z, to.z, 0.4)], one = this.front ? 1.2 : 1;
    for (let i = 12; i >= 0; i -= 1) { const q = k - i * 0.026; if (q <= 0 || q > 1) continue; const e = q * q * (3 - 2 * q) * 0.55 + q * 0.45, m = 1 - e, x = m * m * from.x + 2 * m * e * mid[0] + e * e * to.x + 0.05 * Math.sin(q * 19) * m, y = m * m * from.y + 2 * m * e * mid[1] + e * e * to.y, z = m * m * from.z + 2 * m * e * mid[2] + e * e * to.z, far = mix(0.7, 1.35, e) * one, fade = (1 - i / 13) ** 1.4, s = (i ? 0.11 * fade : 0.2) * far; this.halo.add(x, y, z, s * 1.5, s * 1.5, i ? '#ffd070' : '#ffc040', i ? 0.6 * fade : 0.95); this.fire.add(x, y, z + 0.02, s, s, i ? '#fff0a0' : '#fffbd0', i ? 0.7 * fade : 1, k * 4 + i); }
  }
  talk(t, from, answers, at) {
    super.talk(t, from, answers, at); const { mesh } = this.bubble, line = this.line(t); if (!mesh.visible || !line) return; const up = (mesh.position.y - at.y) / mesh.scale.x, s = grown(t, line.from, 0.42) * (at.size ?? 1); mesh.scale.setScalar(s); mesh.position.set(at.x - (this.front ? 0.17 : 0), at.y + up * s, mesh.position.z); mesh.material.transparent = true; mesh.material.opacity = after(t, line.from, 0.24) * (1 - after(t, line.to - 0.2, 0.18));
  }
  get front() { return this.near; }
  at(i) { return this.front ? [LOW.side + (i - 1) * LOW.x, LOW.y, LOW.z + 0.07 * Math.abs(i - 1)] : [CARD.side + (i - 1) * CARD.x, CARD.y, CARD.z]; }

  card(card, t, dt) {
    const { i, group, glow, pale, face, text } = card, E = this.yours, W = this.right, game = this.step.game, mine = i === game?.right, f = game?.cards?.[i] ?? 0, own = this.front ? LOW.size : CARD.size;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, from = E + RISE + i * 0.13, up = t ? after(t, from, 0.32) : 0, sink = after(t, miss, 0.55), /* it shakes its head, and then it fades away */ gone = after(t, miss + 1.1, 0.6), leave = mine ? after(t, W + 1.15, 0.4) : after(t, W, 0.34), big = mine ? during(t, W, W + 1.5, 0.2) : 0, there = up * (1 - leave) * (1 - gone), size = grown(t, from, 0.5) * (1 + (mine ? 0.12 : -0.06) * leave - 0.12 * gone);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = there > 0.01;
    const [x0, cy, cz] = this.at(i), /* the right one slides toward the middle of the row, so that it stays whole at the edge of the picture */ cx = x0 - (mine && !this.front ? 0.45 * (i - 1) * CARD.x * after(t, W, 0.35) : 0), y = cy + own * (-0.1 * (1 - up) - 0.055 * sink + 0.03 * big), z = cz - 0.07 * sink + 0.03 * big;
    group.position.set(cx, y, z); const lean = this.front ? LOW.lean : CARD.lean, turn = this.front ? LOW.turn - 0.22 * (i - 1) : 0, no = miss < t ? Math.exp(-(t - miss) * 2) * Math.sin((t - miss) * 11) : 0; group.rotation.set(lean, turn + 0.3 * no, 0.05 * no); group.scale.setScalar(Math.max(0.001, own * size * (1 - 0.13 * sink) * (1 + 0.06 * card.warm + 0.1 * big)));
    if (card.hit.object3D) { card.hit.object3D.position.set(cx, y - 0.045 * own, z); card.hit.object3D.rotation.order = 'YXZ'; card.hit.object3D.rotation.set(lean, turn, 0); card.hit.object3D.scale.setScalar(own); }
    if (!group.visible) return; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * there; pale.visible = sink > 0.01; pale.material.opacity = 0.5 * sink * there; card.board.material.opacity = face.material.opacity = there; if (shine > 0.02) this.halo.add(cx, y, z - 0.05, 0.85 * own, 0.85 * own, '#ffb02e', 0.6 * shine * there);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((f % COLS) + was.getX(k)) / COLS, (ROWS - 1 - Math.floor(f / COLS) + was.getY(k)) / ROWS); uv.needsUpdate = true; }
    text.mesh.material.opacity = mix(1, 0.4, sink) * there; const word = this.game.names[i], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 40, canvas.height - 20, s, 1), least = Math.min(...this.game.names.map((w) => (one(w, 196)?.step ?? 196) / (ink ? 1.34 : 1.16))), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }
  /** Which line is up at second `t`. */
  line(t) { const E = this.yours, W = this.right, game = this.game; if (!this.playing || !game) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: Math.min(W + 4.2, this.long - 0.15) }; const X = this.wrong; return t >= X && t < X + 2.6 ? { text: game.wrong, from: X + 0.1, to: X + 2.6 } : { text: game.ask, from: t >= X ? X + 2.6 : E + 0.15, to: Infinity }; }
  remove() { super.remove(); this.faceOn.dispose(); this.map.dispose(); }
}
export { ramp, smooth, some };
