/**
 * The game of "The Greedy Dog" (puliya.js): five water lilies.
 *
 * After five of the ten lines one small thing is asked, and three round cards rise at the edge of the stream with a
 * picture and a word, so a child who cannot read can play. The right one sends a spark over to the stream, and there a
 * lily opens beside the bridge and stays open; at home in the evening all five of them shine.
 *
 * It is the game of the magic words (jadukhel.js: what is remembered, how a card is chosen, the bubble, sparkles; its
 * bells are left out, this story has no sound but the voice) with the round cards of the fish queen (jalrani-khel.js)
 * and the row of the hare's lesson, which is whole in a headset for small and for tall. Nobody has to play: the right card lights
 * by itself. The pictures are photographs of the lesson's own things (textures/puliya_cards.webp, taken by
 * tools/build/puliya-cards.js). Every sentence comes from GAME in tools/build/storydog.js.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { as, finished as made, softBox } from './finish-kit.js';
import { place } from './terrain.js';
import { LEVEL } from './puliya-water.js';
import { after, clamp01, during, mix, mix3, quiet, rgb, shape, some, TAU } from './puliya-stuff.js';

/** From half its size to all of it, a little over and back. */
const grown = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return 0.5 + 0.5 * (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2); };
/** Three cards in one straight row at the lower right, flat to the child's eyes; in a headset low and near before the child, lying back a little. */
const CARD = { x: 0.31, y: 1.04, z: -0.86, r: 0.165, size: 0.735, lean: -0.1 }, LOW = { x: 0.305, y: 0.515, z: -1.06, size: 0.75 }, CLOSE = 0.625 /* in a headset the row stands so much nearer than LOW says, and is so much smaller: it looks the same, and is before the banks */, RISE = 0.7, INK = '#54211c', COLS = 5, ROWS = 3;
/** When the spark leaves the card, and how long it flies. */
export const FLY = 0.35, FLIGHT = 1.35;
const RAY = new THREE.Ray(), INV = new THREE.Matrix4(), BOX = new THREE.Box3(new THREE.Vector3(-0.19, -0.25, -0.05), new THREE.Vector3(0.19, 0.25, 0.05));
const A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Vector3();

/** Where the five lilies are, [across, ahead, size]: beside the bridge on the child's side, and once more behind it, for the steps that look over the bridge from the banks. */
export const FRONT = [[0.62, 0.7, 1], [0.78, 0.66, 0.95], [0.7, 0.8, 0.9], [0.72, 0.56, 1], [0.87, 0.75, 0.9]], BEHIND = [[0.02, -1.3, 1.7], [0.22, -1.44, 1.75], [0.4, -1.28, 1.6], [0.08, -1.62, 1.8], [0.32, -1.66, 1.7]];

export class Lilies {
  constructor(set) {
    // One flower: three rings of petals; each leans on its own hinge, so that a bud can open.
    const P = [], C = [], H = [], L = [], I = [], white = rgb('#f6dde6').map((v) => v * 0.72), rose = rgb('#e2608f').map((v) => v * 0.7), gold = rgb('#ffb52e').map((v) => v * 0.7); for (const [ring, many, long, shut, open] of [[0, 7, 0.062, 1.42, 0.16], [1, 6, 0.056, 1.46, 0.62], [2, 4, 0.043, 1.5, 1.05]]) for (let p = 0; p < many; p += 1) { const a = (p / many) * TAU + ring * 0.35, at = P.length / 3; for (const [u, v] of [[-0.35, 0], [0.35, 0], [-1, 0.48], [1, 0.48], [-0.74, 0.82], [0.74, 0.82], [0, 1.04]]) { P.push(u * long * 0.3, v * long, 0); C.push(...mix3(white, rose, 0.06 + v ** 1.8 * (ring ? 0.8 : 0.94)).map((q) => q * mix(0.72, 1, v) * (1 - 0.1 * ring))); H.push(a, mix(0.012, 0.004, ring / 2)); L.push(shut, open); } I.push(at, at + 1, at + 2, at + 1, at + 3, at + 2, at + 2, at + 3, at + 4, at + 3, at + 5, at + 4, at + 4, at + 5, at + 6); }
    { const at = P.length / 3; for (let i = 0; i <= 6; i += 1) { const a = (i / 6) * TAU; if (i < 6) P.push(Math.cos(a) * 0.011, 0.014, Math.sin(a) * 0.011); else P.push(0, 0.021, 0); C.push(...gold); H.push(0, -1); L.push(0, 0); if (i < 6) I.push(at + 6, at + ((i + 1) % 6), at + i); } }
    const n = FRONT.length * 2 + BEHIND.length /* those in front once more upside down: seen in the water */, g = shape(P, new Array(P.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), I, { color: [C, 3], hinge: [H, 2], leans: [L, 2] }); this.opened = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('opened', this.opened);
    const stuff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide, envMapIntensity: 0.4 }); stuff.onBeforeCompile = (s) => { s.uniforms.lit = this.lit = { value: 0 }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 hinge; attribute vec2 leans; attribute float opened; varying float vOpen;').replace('#include <beginnormal_vertex>', 'vOpen = opened; float tip = mix(leans.x, leans.y, opened), ca = cos(hinge.x), sa = sin(hinge.x); vec3 objectNormal = hinge.y < 0.0 ? vec3(0.0, 1.0, 0.0) : normalize(vec3(ca * -sin(tip) + sa * position.x * 6.0, cos(tip) + 0.35, sa * -sin(tip) - ca * position.x * 6.0));').replace('#include <begin_vertex>', 'vec3 transformed = position; if (hinge.y >= 0.0) { float r = hinge.y + position.y * cos(tip) + abs(position.x) * 0.25, h = 0.006 + position.y * sin(tip) + position.x * position.x * 9.0; transformed = vec3(ca * r - sa * position.x, h, sa * r + ca * position.x); }'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float lit; varying float vOpen;').replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * (0.05 + lit) * vOpen; \n#include <opaque_fragment>'); }; stuff.customProgramCacheKey = () => 'puliya-lily';
    this.flowers = quiet(new THREE.InstancedMesh(g, stuff, n), true, false); this.flowers.frustumCulled = false; set.add(this.flowers);
    // Their leaves: round, with a cut, flat on the water.
    const PP = [0, 0, 0], PC = [...rgb('#39591f')], PI2 = [], m = 9; for (let i = 0; i <= m; i += 1) { const a = 0.22 + (i / m) * (TAU - 0.44); PP.push(Math.cos(a), 0.03 + 0.03 * Math.sin(a * 5), Math.sin(a)); PC.push(...rgb(i % 2 ? '#20461c' : '#2b5522')); if (i < m) PI2.push(0, i + 2, i + 1); } this.pads = quiet(new THREE.InstancedMesh(shape(PP, null, PI2, { color: [PC, 3] }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, envMapIntensity: 0.3 }), (FRONT.length + BEHIND.length) * 2), true, false); this.pads.frustumCulled = false; set.add(this.pads); this.o = new THREE.Object3D(); this.where = [...FRONT, ...BEHIND]; { const own = new THREE.Color(1, 1, 1), wet = new THREE.Color(0.5, 0.62, 0.6); for (let i = 0; i < n; i += 1) this.flowers.setColorAt(i, i < this.where.length ? own : wet); }
  }
  /** `open(n)` 0 to 1 for each of the five; `bow(n)`: how one that is touched sways. */
  show(clock, open, dusk, bits, bow = () => 0) {
    const { o } = this; if (this.lit) this.lit.value = 0.16 + 0.6 * dusk; this.where.forEach(([x, z, s], i) => { const n = i % 5, k = clamp01(open(n)), q = 0.004 * Math.sin(clock * 1.1 + i * 1.7), b = bow(i); const deep = i < FRONT.length; this.opened.array[i] = k * (1 + 0.05 * Math.sin(clock * 0.9 + i)); if (deep) this.opened.array[i + this.where.length] = this.opened.array[i]; o.position.set(x + 0.004 * Math.sin(clock * 0.6 + i), LEVEL + 0.004 + q, z); o.rotation.set(0.25 * b, i * 1.9 + 0.6 * b, 0.2 * b); o.scale.setScalar(s * mix(0.62, 1, k)); o.updateMatrix(); this.flowers.setMatrixAt(i, o.matrix); if (deep) { o.position.y = LEVEL - 0.006 - q; o.scale.y *= -1; o.updateMatrix(); this.flowers.setMatrixAt(i + this.where.length, o.matrix); } for (const h of [0, 1]) { const a = i * 2.3 + h * 2.6; o.position.set(x + Math.cos(a) * 0.055 * s, LEVEL + 0.003 + h * 0.0015 + q * 0.5, z + Math.sin(a) * 0.045 * s); o.rotation.set(0, a, 0); o.scale.setScalar((0.052 + 0.016 * some(i, h + 3)) * s); o.updateMatrix(); this.pads.setMatrixAt(i * 2 + h, o.matrix); } if (k > 0.5) bits.halo([x, LEVEL + 0.05 * s, z + 0.02], 0.26 * s, (0.05 + 0.6 * dusk) * (0.85 + 0.15 * Math.sin(clock * 1.7 + i)) * k); });
    this.flowers.instanceMatrix.needsUpdate = this.pads.instanceMatrix.needsUpdate = this.opened.needsUpdate = true;
  }
}

export class StreamKhel extends Khel {
  constructor({ el, root }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false; this.bar = 0.577;
    const map = this.map = new THREE.TextureLoader().load('assets/textures/puliya_cards.webp'); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; this.faceOn = new THREE.MeshBasicMaterial({ map, fog: false, toneMapped: false });
  }

  build() {
    const r = CARD.r, back = made([
      ...as('plain', { geometry: new THREE.CylinderGeometry(r + 0.013, r + 0.013, 0.02, 26), matrix: place(0, 0, -0.012, { rx: Math.PI / 2 }), color: '#fff6e0' }),
      ...as('painted', { geometry: softBox(0.385, 0.134, 0.024, 0.011, 1), matrix: place(0, -r - 0.05, -0.006), color: '#b3202e' }), ...as('painted', { geometry: softBox(0.365, 0.114, 0.018, 0.008, 1), matrix: place(0, -r - 0.05, 0.004), color: '#fffaf0' }),
    ]), rim = new THREE.CylinderGeometry(r + 0.032, r + 0.032, 0.008, 26).rotateX(Math.PI / 2);
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), stuff = back.material.clone(); stuff.onBeforeCompile = back.material.onBeforeCompile; stuff.customProgramCacheKey = () => 'puliya-card'; stuff.transparent = true; stuff.side = THREE.FrontSide; const board = quiet(new THREE.Mesh(back.geometry, stuff)), front = this.faceOn.clone(); front.transparent = true; board.renderOrder = 21.4;
      const face = quiet(new THREE.Mesh(new THREE.CircleGeometry(r, 32), front)), text = sheet(768, 240, 0.35, 0.1094, 23), glow = quiet(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }))), pale = quiet(new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: '#97a08a', transparent: true, opacity: 0, fog: false })));
      face.userData.uv = face.geometry.getAttribute('uv').clone(); text.mesh.position.set(0, -r - 0.05, 0.0145); glow.position.z = -0.028; pale.position.z = 0.003; face.renderOrder = 21.6; glow.renderOrder = 21.2; pale.renderOrder = 23; group.add(board, face, text.mesh, glow, pale); group.visible = false; group.rotation.order = 'YXZ'; group.traverse((o) => { o.frustumCulled = false; if (o.material) o.material.depthTest = false; }); this.root.add(group);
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

  /** Is a card that can be chosen under this ray? */
  under(ray) { return this.cards.some(({ i, hit }) => { if (!this.open(i)) return false; const { matrixWorld } = hit.object3D; RAY.copy(ray).applyMatrix4(INV.copy(matrixWorld).invert()); return RAY.intersectsBox(BOX); }); }

  see(number, step, t, lang) { super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? Infinity }, lang); }
  /** How far lily `n` is open: those won in the steps before are; this step's opens when the spark has come to it. */
  has(n, own, t) { return n < own ? 1 : n > own || !this.playing ? 0 : after(t, this.right + FLY + FLIGHT - 0.05, 1.1); }
  /** 0 to 1: a plate stands where the word is: the word waits until the last one is gone. */
  speaks(t) { return this.playing ? during(t, this.yours - 0.25, Math.min(this.right + 3.75, this.long), 0.3) : 0; }
  /** 0 to 1: a question stands, and its cards. */
  stands(t) { return this.playing ? during(t, this.yours, Math.min(this.right + 1.5, this.long), 0.35) : 0; }

  /** `at`: where the plate of the question is; `goal`: the lily that this step wins, in the room; `bar`: where the caption begins (a slope below the middle). */
  show(t, dt, { at, goal, bar }) {
    this.bar = bar; this.near = Boolean(this.el.sceneEl.renderer?.xr?.isPresenting) || Boolean(this.asIfWorn); this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours; if (this.playing && !this.cards.length) this.build(); this.level(t); this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, null, null, at);
    if (this.playing && t > W) {
      const big = !this.won?.alone, [cx, cy, cz] = this.at(this.step.game.right), k = clamp01((t - W - FLY) / FLIGHT); A.set(cx, cy + 0.03, cz + 0.06); B.copy(goal); this.burst(t - W - 0.05, A, big ? 56 : 40, 0.5 * (this.near ? 0.66 : 0.62));
      // The spark: up from the card and over to the stream, with a tail that fades.
      if (t > W + FLY && k < 1) { const e = k * k * (3 - 2 * k) * 0.6 + k * 0.4, p = (q) => { const n = 1 - q; return [n * n * A.x + 2 * n * q * M.x + q * q * B.x, n * n * A.y + 2 * n * q * M.y + q * q * B.y, n * n * A.z + 2 * n * q * M.z + q * q * B.z]; }; M.set(mix(A.x, B.x, 0.4), Math.max(A.y, B.y) + 0.42, mix(A.z, B.z, 0.4)); for (let i = 0; i < 12; i += 1) { const q = e - i * 0.03; if (q <= 0) break; const [x, y, z] = p(q), f = (1 - i / 12) ** 1.3, s = (i ? 0.1 : 0.17) * f * mix(0.8, 1.7, e); this.fire.add(x, y - 0.012 * i * (1 - k), z, s, s, i ? (i % 2 ? '#ffd76a' : '#ff9ac0') : '#fff6d8', i ? 0.85 * f : 1, i + k * 6); } const [x, y, z] = p(e); this.halo.add(x, y, z - 0.03, 0.55 * mix(0.6, 1.4, e), 0.55 * mix(0.6, 1.4, e), '#ffd070', 0.7); }
      this.burst(t - W - FLY - FLIGHT, B, 34, 0.42);
    } this.fire.end(); this.halo.end();
  }
  /** What is asked grows like the cards, from half its size in a soft light. */
  talk(t, from, answers, at) {
    super.talk(t, from, answers, at); const { mesh } = this.bubble, line = this.line(t); if (!mesh.visible || !line) return; const up = (mesh.position.y - at.y) / mesh.scale.x, s = grown(t, line.from, 0.42) * (at.size ?? 1); mesh.scale.setScalar(s); mesh.position.set(at.x, at.y + up * s, mesh.position.z); mesh.material.transparent = true; mesh.material.opacity = after(t, line.from, 0.24) * (1 - after(t, line.to - 0.2, 0.18));
  }
  /** Where card `i` stands: with more rows of words below, the row stands higher. */
  at(i) { return this.near ? [(i - 1) * LOW.x * CLOSE, this.low, 0.22 + (LOW.z - 0.22 + 0.05 * Math.abs(i - 1)) * CLOSE] : [(this.aside ?? 0) + 0.29 + 0.45 * this.wide + (i - 1) * CARD.x * this.wide, Math.max(CARD.y, 1.26 - this.bar * 1.08 + 0.235) + 0.207 * (this.wide - 1) + (this.lift ?? 0), CARD.z]; }
  /** How large the row may be on this screen: from beside the dog to the right edge, so that the words are as large as they can. */
  get wide() { return Math.max(0.9, Math.min(1.2, (0.891 * (innerWidth / Math.max(1, innerHeight)) - 0.36) / 0.9)); }
  /** In a headset the row lies in the middle below the players, whole in the round picture for small and for tall: its height goes with the eye, and stays while the cards are up. */
  level(t) {
    if (!this.near || (this.low !== undefined && t > this.yours + RISE)) return; const { camera, renderer } = this.el.sceneEl, eye = A.setFromMatrixPosition((renderer?.xr?.isPresenting ? renderer.xr.getCamera() : camera).matrixWorld).y - 1.2; const drop = 1.2 + eye - LOW.y - Math.max(-0.5, Math.min(0.6, eye)) * (eye < 0 ? 0.37 : 0.9); this.low = 1.2 + eye - drop * CLOSE; this.lean = -0.85 * Math.atan2(drop, -LOW.z);
  }

  card(card, t, dt) {
    const { i, group, glow, pale, face, text } = card, E = this.yours, W = this.right, game = this.step.game, mine = i === game?.right, f = game?.cards?.[i] ?? 0, own = this.near ? LOW.size * CLOSE : CARD.size * this.wide;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, from = E + RISE + i * 0.13, up = t ? after(t, from, 0.32) : 0, sink = after(t, miss, 0.55), gone = after(t, miss + 0.75, 0.5), leave = mine ? after(t, W + 1.0, 0.4) : after(t, W, 0.34), big = mine ? during(t, W, W + 1.4, 0.2) : 0, there = up * (1 - leave) * (1 - gone), size = grown(t, from, 0.5) * (1 + (mine ? 0.12 : -0.06) * leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = there > 0.01;
    const [cx, cy, cz] = this.at(i), y = cy + own * (-0.1 * (1 - up) - 0.055 * sink + 0.03 * big), z = cz - 0.07 * sink + 0.03 * big;
    group.position.set(cx, y, z); const lean = this.near ? this.lean : CARD.lean, turn = this.near ? -Math.atan2(cx, 0.22 - cz) : 0; group.rotation.set(lean, turn, sink > 0 ? 0.05 * Math.sin((t - miss) * 9) * Math.exp(-(t - miss) * 2) : 0); group.scale.setScalar(Math.max(0.001, own * size * (1 - 0.13 * sink) * (1 + 0.06 * card.warm + 0.07 * big)));
    if (card.hit.object3D) { card.hit.object3D.position.set(cx, y - 0.045 * own, z); card.hit.object3D.rotation.order = 'YXZ'; card.hit.object3D.rotation.set(lean, turn, 0); card.hit.object3D.scale.setScalar(own); }
    if (!group.visible) return; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * there; pale.visible = sink > 0.01; pale.material.opacity = 0.6 * sink * there; card.board.material.opacity = face.material.opacity = there; if (shine > 0.02) this.halo.add(cx, y, z - 0.05, 0.85 * own, 0.85 * own, '#ffb02e', 0.6 * shine * there);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((f % COLS) + was.getX(k)) / COLS, (ROWS - 1 - Math.floor(f / COLS) + was.getY(k)) / ROWS); uv.needsUpdate = true; }
    text.mesh.material.opacity = mix(1, 0.4, sink) * there; const word = this.game.names[i], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, /* each word as large as its plate lets it be */ set = fit(c, word, this.lang, canvas.width - 62, canvas.height * 1.05, ink ? 184 : 208, 1); c.clearRect(0, 0, canvas.width, canvas.height); if (set) { /* no sign above or below a letter is cut off by the edge */ c.font = set.font; const ink2 = c.measureText(word), base = canvas.height / 2 + set.size * (set.own ? 0.33 : 0.35), over = Math.max(0, 7 - (base - ink2.actualBoundingBoxAscent)), under = Math.max(0, base + ink2.actualBoundingBoxDescent - canvas.height + 5); write(c, set, canvas.width / 2, canvas.height / 2 + (over && under ? (over - under) / 2 : over - under), INK); } map.needsUpdate = true; card.says = says; }
  }

  /** Which line is up at second `t`. */
  line(t) { const E = this.yours, W = this.right, { game } = this; if (!game || !this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: Math.min(W + 3.4, this.long - 0.15) }; const X = this.wrong; return t >= X && t < X + 2.6 ? { text: game.wrong, from: X + 0.1, to: X + 2.6 } : { text: game.ask, from: t >= X ? X + 2.6 : E + 0.15, to: Infinity }; }
  remove() { super.remove(); this.faceOn.dispose(); this.map.dispose(); }
}
