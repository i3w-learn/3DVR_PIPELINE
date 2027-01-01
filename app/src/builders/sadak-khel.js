/**
 * The game of "Safe on the road": "Light the lanterns of the school gate".
 *
 * In five steps one small thing is asked, and three round cards rise in one row on the left, clear of everybody, each with a picture and one short
 * word, so a child who cannot read can play. The right one sends a spark over the street to the arch of the school gate, and there one more paper
 * lantern begins to glow: five questions, five lanterns, and under them the three wave at the end. A card that does not fit only shakes its head and
 * fades away. Nobody has to play: the right card lights by itself, and Back and Next find all lanterns as they were.
 *
 * What is remembered, how a card is chosen, the plate of writing, sparkles and bells are those of the magic words (jadukhel.js). The pictures are
 * photographs of the lesson's own things, on one sheet (textures/sadak_cards.webp, taken by tools/build/road-cards.js). Every sentence comes from
 * GAME in tools/build/roadsafety.js.
 */
import { as, finished as made, softBox } from './finish-kit.js';
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { place } from './terrain.js';
import { LANTERNS } from './sadak-town.js';
import { TAU, after, clamp01, during, mix, quiet, shape, smooth } from './sadak-stuff.js';

/** From half its size to all of it, a little over and back. */
const grown = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return 0.5 + 0.5 * (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2); };
/** Three cards in one row at the left; in a headset low and near before the child, lying back a little. */
const CARD = { side: -0.775, x: 0.325, y: 0.985, z: -0.86, r: 0.165, size: 0.84, lean: -0.05 }, LOW = { side: -0.27, x: 0.33, y: 0.66, z: -1.06, size: 0.84, lean: -0.38, turn: 0.2 }, RISE = 0.7, INK = '#173f4a', COLS = 4, ROWS = 3;
export const FLY = 0.35, FLIGHT = 1.15;
const A = new THREE.Vector3(), B = new THREE.Vector3(), PAPER = ['#e2573a', '#e9a52b', '#2f9d94', '#e9a52b', '#e2573a'];

/** Paper lanterns that hang from the arch of the gate on short strings: pale paper by day, and warm and bright when they are lit. */
export class Lanterns {
  constructor(set) {
    const P = [], uv = [], I = [], rows = 8, cols = 14; for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1) { const s = i / rows, a = (j / cols) * TAU, r = s < 0.06 || s > 0.94 ? 0.062 : 0.062 + 0.083 * Math.sin(Math.PI * (s - 0.06) / 0.88) ** 0.62 * (1 + 0.025 * Math.cos(s * 44)); P.push(Math.cos(a) * r, 0.14 - 0.28 * s, Math.sin(a) * r); uv.push(j / cols, s); if (i < rows && j < cols) { const b = i * (cols + 1) + j; I.push(b, b + 1, b + cols + 2, b, b + cols + 2, b + cols + 1); } }
    // The string above, and a tassel below.
    for (const [y0, y1, r0, r1] of [[0.32, 0.13, 0.005, 0.005], [-0.14, -0.29, 0.008, 0.026]]) { const b = P.length / 3; for (let i = 0; i <= 1; i += 1) for (let j = 0; j <= 5; j += 1) { const a = (j / 5) * TAU, r = i ? r1 : r0; P.push(Math.cos(a) * r, i ? y1 : y0, Math.sin(a) * r); uv.push(0, -1); if (!i && j < 5) I.push(b + j, b + j + 6, b + j + 7, b + j, b + j + 7, b + j + 1); } }
    const g = shape(P, null, I, { uv: [uv, 2] }), n = LANTERNS.length; this.lit = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); this.lit.setUsage(THREE.DynamicDrawUsage); g.setAttribute('lit', this.lit); const hue = new Float32Array(n * 3), c = new THREE.Color(); PAPER.forEach((p, i) => { c.set(p); hue.set([c.r, c.g, c.b], i * 3); }); g.setAttribute('hue', new THREE.InstancedBufferAttribute(hue, 3));
    const m = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float lit; attribute vec3 hue; varying float vLit; varying vec3 vHue; varying vec2 vPaper;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vLit = lit; vHue = hue; vPaper = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLit; varying vec3 vHue; varying vec2 vPaper;').replace('#include <color_fragment>', 'float cap = step(vPaper.y, 0.065) + step(0.935, vPaper.y), rib = pow(abs(cos(vPaper.y * 34.5)), 18.0); diffuseColor.rgb = vPaper.y < -0.5 ? vec3(0.45, 0.10, 0.05) : mix(mix(vHue, vec3(0.75, 0.70, 0.60), 0.28) * (1.0 - 0.25 * rib), vec3(0.35, 0.16, 0.03), min(cap, 1.0));').replace('#include <opaque_fragment>', 'if (vPaper.y > 0.065 && vPaper.y < 0.935) outgoingLight = mix(outgoingLight, mix(vec3(1.0, 0.62, 0.16), vHue * 1.5 + 0.06, 0.42 + 0.5 * abs(vPaper.y - 0.55)) * (1.12 - 0.3 * pow(abs(cos(vPaper.y * 34.5)), 18.0)), vLit);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'sadak-lantern-1';
    this.mesh = quiet(new THREE.InstancedMesh(g, m, n)); this.mesh.frustumCulled = false; set.add(this.mesh); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.S = new THREE.Vector3(1, 1, 1);
  }
  /** `lit(i)`: how bright lantern `i` is, 0 to 1. */
  show(clock, lit, more = () => [0, 0]) { LANTERNS.forEach(([x, y, z], i) => { const [swing, shine] = more(i), a = swing + 0.07 * Math.sin(clock * 1.1 + i * 1.7) + 0.03 * Math.sin(clock * 2.7 + i), k = lit(i), swell = 1 + 0.16 * k * (1 - k) * 4 + 0.1 * shine; this.lit.setX(i, k); this.M.compose(A.set(x + Math.sin(a) * 0.32, y + 0.32 - Math.cos(a) * 0.32 - 0.12, z), this.Q.setFromEuler(this.E.set(0, i * 0.7 + 0.2 * Math.sin(clock * 0.6 + i), a)), this.S.setScalar(swell)); this.mesh.setMatrixAt(i, this.M); }); this.mesh.instanceMatrix.needsUpdate = true; this.lit.needsUpdate = true; }
  /** Its light: soft round shine, drawn by the street's own glow. */
  glow(clock, lit, add, more = () => [0, 0]) { LANTERNS.forEach(([x, y, z], i) => { const shine = more(i)[1], k = Math.min(1.7, lit(i) + 0.7 * shine); if (k < 0.02) return; const r = (0.92 + 0.3 * shine) * (1 + 0.05 * Math.sin(clock * 2.1 + i * 1.9)); add(x, y - 0.12, z + 0.2, r, r, '#ffb04a', 0.5 * k); }); }
  dispose() { this.mesh.dispose(); }
}

export class RoadKhel extends Khel {
  constructor({ el, root }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false; this.bubble.mesh.material.depthTest = false; this.bubble.mesh.renderOrder = 9.5;
    const map = this.map = new THREE.TextureLoader().load('assets/textures/sadak_cards.webp', () => { map.userData.ready = true; }, undefined, () => { map.userData.ready = true; console.error('[sadak] no cards'); }); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; this.faceOn = new THREE.MeshBasicMaterial({ map, fog: false, toneMapped: false });
  }
  get ready() { return Boolean(this.map.userData.ready); }
  build() {
    const r = CARD.r, back = made([
      ...as('plain', { geometry: new THREE.CylinderGeometry(r + 0.013, r + 0.013, 0.02, 30), matrix: place(0, 0, -0.012, { rx: Math.PI / 2 }), color: '#fffaf0' }),
      ...as('painted', { geometry: softBox(0.332, 0.138, 0.024, 0.011, 1), matrix: place(0, -r - 0.05, -0.006), color: '#1f7f86' }), ...as('painted', { geometry: softBox(0.312, 0.118, 0.018, 0.008, 1), matrix: place(0, -r - 0.05, 0.004), color: '#fffaf0' }),
    ]), rim = new THREE.CylinderGeometry(r + 0.032, r + 0.032, 0.008, 30).rotateX(Math.PI / 2);
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), stuff = back.material.clone(); stuff.onBeforeCompile = back.material.onBeforeCompile; stuff.customProgramCacheKey = () => 'sadak-card'; stuff.transparent = true; stuff.side = THREE.FrontSide; const board = quiet(new THREE.Mesh(back.geometry, stuff)), front = this.faceOn.clone(); front.transparent = true; board.renderOrder = 7.4;
      const face = quiet(new THREE.Mesh(new THREE.CircleGeometry(r, 36), front)), text = sheet(768, 288, 0.308, 0.1155, 9), glow = quiet(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }))), pale = quiet(new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: '#a8a294', transparent: true, opacity: 0, fog: false })));
      face.userData.uv = face.geometry.getAttribute('uv').clone(); text.mesh.position.set(0, -r - 0.05, 0.0145); glow.position.z = -0.028; pale.position.z = 0.003; face.renderOrder = 7.6; glow.renderOrder = 7.2; pale.renderOrder = 9; group.add(board, face, text.mesh, glow, pale); group.visible = false; group.rotation.order = 'YXZ'; group.traverse((o) => { o.frustumCulled = false; if (o.isMesh) o.material.depthTest = false; }); this.root.add(group);
      const card = { i, group, board, face, text, glow, pale, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(() => this.open(i), () => this.choose(i), 0.34, 0.5, i, card.over); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(open, pick, w, h, name, over) {
    const box = document.createElement('a-entity'); box.setAttribute('geometry', { primitive: 'box', width: w, height: h, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = name;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) pick(); }); box.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  see(number, step, t, lang) { super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? Infinity }, lang); }

  /** `lamp`: which lantern this step lights; `set`: where the street stands; `at`: where the plate of the question is. */
  show(t, dt, { lamp, set, at }) {
    this.near = Boolean(this.el.sceneEl.renderer?.xr?.isPresenting) || Boolean(this.asIfWorn); this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours; if (this.playing && !this.cards.length) this.build(); this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, null, null, at);
    if (this.playing && t > W) {
      const big = !this.won?.alone, i = this.step.game.right, [cx, cy, cz] = this.at(i), k0 = this.near ? 1 : 0.7; A.set(cx, cy + 0.03, cz + 0.06); this.burst(t - W - 0.05, A, big ? 56 : 40, 0.5 * k0); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); }
      const l = LANTERNS[lamp]; if (l) { const k = (t - W - FLY) / FLIGHT; const by = clamp01((set.z - 1) / 3); /* before the gate itself all is smaller and stays below the word */ B.set(l[0] + set.x, l[1] + set.y - mix(0.12, 0.26, by), l[2] + set.z + 0.25); this.spark(k, A, B, by); if (k > 0.95) this.burst(t - W - FLY - FLIGHT, B, by ? 26 : 40, mix(0.9, 0.36, by)); }
    } this.fire.end(); this.halo.end();
  }
  /** A small light with a tail: from the card over the street to the gate. */
  spark(k, from, to, by = 0) {
    if (k <= 0 || k > 1.3) return; const mid = [mix(from.x, to.x, 0.4), Math.max(from.y, to.y) + mix(0.35, -0.35, by), mix(from.z, to.z, 0.45)];
    for (let i = 13; i >= 0; i -= 1) { const q = k - i * 0.024; if (q <= 0 || q > 1) continue; const e = q * q * (3 - 2 * q) * 0.55 + q * 0.45, m = 1 - e, x = m * m * from.x + 2 * m * e * mid[0] + e * e * to.x, y = m * m * from.y + 2 * m * e * mid[1] + e * e * to.y, z = m * m * from.z + 2 * m * e * mid[2] + e * e * to.z, far = mix(0.7, mix(2.6, 1.0, by), e), fade = (1 - i / 14) ** 1.4, s = (i ? 0.11 * fade : 0.2) * far; this.halo.add(x, y, z, s * 1.5, s * 1.5, i ? '#ffd070' : '#ffc040', i ? 0.6 * fade : 0.95); this.fire.add(x, y, z + 0.02, s, s, i ? '#fff0a0' : '#fffbd0', i ? 0.7 * fade : 1, k * 4 + i); }
  }
  talk(t, from, answers, at) {
    super.talk(t, from, answers, at); const { mesh } = this.bubble, line = this.line(t); if (!mesh.visible || !line) return; const up = (mesh.position.y - at.y) / mesh.scale.x, s = grown(t, line.from, 0.42) * (at.size ?? 1); mesh.scale.setScalar(s); mesh.position.set(at.x - (this.near ? 0.17 : 0), at.y + up * s, mesh.position.z); mesh.material.transparent = true; mesh.material.opacity = after(t, line.from, 0.24) * (1 - after(t, line.to - 0.2, 0.18));
  }
  at(i) { return this.near ? [LOW.side + (i - 1) * LOW.x, LOW.y, LOW.z + 0.07 * Math.abs(i - 1)] : [CARD.side + (i - 1) * CARD.x, CARD.y, CARD.z]; }

  card(card, t, dt) {
    const { i, group, glow, pale, face, text } = card, E = this.yours, W = this.right, game = this.step.game, mine = i === game?.right, f = game?.cards?.[i] ?? 0, own = this.near ? LOW.size : CARD.size;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, from = E + RISE + i * 0.13, up = t ? after(t, from, 0.32) : 0, sink = after(t, miss, 0.55), /* it shakes its head, and then it fades away */ gone = after(t, miss + 1.1, 0.6), leave = mine ? after(t, W + 1.0, 0.4) : after(t, W, 0.34), big = mine ? during(t, W, W + 1.4, 0.2) : 0, there = up * (1 - leave) * (1 - gone), size = grown(t, from, 0.5) * (1 + (mine ? 0.12 : -0.06) * leave - 0.12 * gone);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = there > 0.01;
    const [x0, cy, cz] = this.at(i), /* the right one slides toward the middle of the row, so that it stays whole at the edge of the picture */ cx = x0 - (mine && !this.near ? 0.45 * (i - 1) * CARD.x * after(t, W, 0.35) : 0), y = cy + own * (-0.1 * (1 - up) - 0.055 * sink + 0.03 * big), z = cz - 0.07 * sink + 0.03 * big;
    group.position.set(cx, y, z); const lean = this.near ? LOW.lean : CARD.lean, turn = this.near ? LOW.turn - 0.22 * (i - 1) : 0, no = miss < t ? Math.exp(-(t - miss) * 2) * Math.sin((t - miss) * 11) : 0; group.rotation.set(lean, turn + 0.3 * no, 0.05 * no); group.scale.setScalar(Math.max(0.001, own * size * (1 - 0.13 * sink) * (1 + 0.06 * card.warm + 0.1 * big)));
    if (card.hit.object3D) { card.hit.object3D.position.set(cx, y - 0.045 * own, z); card.hit.object3D.rotation.order = 'YXZ'; card.hit.object3D.rotation.set(lean, turn, 0); card.hit.object3D.scale.setScalar(own); }
    if (!group.visible) return; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * there; pale.visible = sink > 0.01; pale.material.opacity = 0.5 * sink * there; card.board.material.opacity = face.material.opacity = there; if (shine > 0.02) this.halo.add(cx, y, z - 0.05, 0.85 * own, 0.85 * own, '#ffb02e', 0.6 * shine * there);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((f % COLS) + was.getX(k)) / COLS, (ROWS - 1 - Math.floor(f / COLS) + was.getY(k)) / ROWS); uv.needsUpdate = true; }
    text.mesh.material.opacity = mix(1, 0.4, sink) * there; const word = this.game.names[i], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 40, canvas.height - 16, s, 1), least = Math.min(...this.game.names.map((w) => (one(w, 220)?.step ?? 220) / (ink ? 1.34 : 1.16))), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }
  /** Which line is up at second `t`. */
  line(t) { const E = this.yours, W = this.right, game = this.game; if (!this.playing || !game) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: Math.min(W + 3.0, this.long - 0.15) }; const X = this.wrong; return t >= X && t < X + 2.6 ? { text: game.wrong, from: X + 0.1, to: X + 2.6 } : { text: game.ask, from: t >= X ? X + 2.6 : E + 0.15, to: Infinity }; }
  remove() { super.remove(); this.faceOn.dispose(); this.map.dispose(); }
}
export { smooth };
