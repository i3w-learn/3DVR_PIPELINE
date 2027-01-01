/**
 * GUESS WITH THE EARS in "Sounds around me" (goonj.js): after the sound three small pictures rise, photographs of the lesson's own things; which one was it? The right one shines,
 * rings and lets light fly; one that does not fit shakes its head kindly and grows pale. Nobody has to play: the next step answers anyway. What is remembered, how a card is chosen and
 * the bells are those of the magic words (jadukhel.js). (khel: game.) Registers nothing but the class.
 */
import { Khel } from './jadukhel.js';
import { after, clamp01, during, mix, quiet, smooth } from './goonj-stuff.js';

const SIZE = 1, CELL = 384, COLS = 5, ROWS = 2;
const round = (w, h, r, uv = null) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); const g = new THREE.ShapeGeometry(s, 8); if (uv) { const p = g.getAttribute('position'), q = g.getAttribute('uv'), [u, v, x, y] = uv; for (let i = 0; i < p.count; i += 1) q.setXY(i, u + (p.getX(i) / w + 0.5) * x, v + (p.getY(i) / h + 0.5) * y); } return g; };
const pop = (t, from, over = 0.45) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** How each thing stands before the small camera: from where it is taken, what it looks at, how wide the lens; `ready` puts it in its pose, `free`: it stays where and as it stands. */
const SHOTS = { doorbell: { at: [0.10, 0.02, 1.0], to: [0, 0, 0], lens: 30 }, cooker: { at: [0.30, 0.72, 1.55], to: [-0.13, 0.30, 0], lens: 27 }, phone: { at: [0.10, 0.22, 0.62], to: [0, 0.085, 0], lens: 27 }, bell: { at: [0.25, -0.34, 1.6], to: [0, -0.27, 0], lens: 24 }, clock: { at: [0.20, 0.06, 2.4], to: [0, 0.04, 0.05], lens: 27 } };
/** The pictures of the things, taken in the dark before step 1, one in each frame. `things`: { id: group }; `shots`: more of them, as SHOTS. */
export class Tasveer {
  constructor(ids) { this.ids = ids; this.target = new THREE.WebGLRenderTarget(CELL * COLS, CELL * ROWS, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.target.texture.anisotropy = 4; this.done = false; this.next = 0; }
  cell(id) { const i = this.ids.indexOf(id); return [(i % COLS) / COLS, Math.floor(i / COLS) / ROWS, 1 / COLS, 1 / ROWS]; }
  setup(env) {
    const scene = this.scene = new THREE.Scene(), key = new THREE.DirectionalLight('#ffe2b8', 3.4), fill = new THREE.HemisphereLight('#c8d4f4', '#8a6a4a', 1.3), back = this.back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, vertexShader: 'varying vec2 q; void main() { q = position.xy; gl_Position = vec4(position.xy, 0.999, 1.0); }', fragmentShader: 'varying vec2 q; void main() { float r = length(q - vec2(-0.1, 0.15)); gl_FragColor = vec4(mix(vec3(0.66, 0.44, 0.20), vec3(0.34, 0.19, 0.09), smoothstep(0.1, 1.3, r)), 1.0); }' })); this.cam = new THREE.PerspectiveCamera(30, 1, 0.05, 60); back.frustumCulled = false; back.renderOrder = -30; scene.environment = env; key.position.set(-1.2, 1.5, 1.6); scene.add(key, key.target, fill, back); this.key = key; this.fill = fill;
  }
  /** Asks for every shader the pictures will need, all together and without waiting: the browser builds them side by side. */
  warm(renderer, things, env, shots = {}) { if (this.done || this.next) return; for (const id of this.ids) this.#snap(id, renderer, things, env, shots, true); }
  /** Takes the next one; a thing of many materials in parts, `most` new ones in a frame, and whole at the end. */
  take(renderer, things, env, shots = {}, most = 4) {
    const id = this.ids[this.next]; this.known ??= new Set(); this.most = most; if (!this.#snap(id, renderer, things, env, shots, false)) return; this.next += 1;
    if (this.next >= this.ids.length) { this.back.geometry.dispose(); this.back.material.dispose(); this.key.dispose(); this.fill.dispose(); this.scene = null; this.done = true; }
  }
  #snap(id, renderer, things, env, shots, dry) {
    if (!this.scene) this.setup(env); const s = SHOTS[id] ?? shots[id], g = s?.of?.() ?? things[id]; if (!g || !s) return true;
    const { scene, cam } = this, tone = renderer.toneMapping, xr = renderer.xr.enabled, was = renderer.getRenderTarget(), auto = renderer.autoClear, shadow = renderer.shadowMap.autoUpdate; renderer.toneMapping = THREE.NoToneMapping; renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false; renderer.autoClear = true; this.target.scissorTest = true;
    const list = [g].flat(), seen = [], keep = list.map((o) => [o, o.parent, o.position.clone(), o.quaternion.clone(), o.scale.clone(), o.visible]); for (const o of list) { scene.add(o); o.visible = true; if (!s.free) { o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(1); } o.traverse((q) => { seen.push([q, q.frustumCulled, q.visible]); q.frustumCulled = false; }); } s.ready?.();
    const i = this.ids.indexOf(id); cam.fov = s.lens; cam.position.set(...s.at); cam.lookAt(...s.to); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.key.target.position.set(...s.to); this.key.position.set(...s.to).add(new THREE.Vector3(...(s.key ?? [-1.2, 1.5, 1.6]))); this.target.viewport.set((i % COLS) * CELL, Math.floor(i / COLS) * CELL, CELL, CELL); this.target.scissor.copy(this.target.viewport); renderer.setRenderTarget(this.target);
    let whole = true;
    if (dry) renderer.compile(scene, cam); else { const veil = [], took = new Set(); for (const o of list) o.traverseVisible((q) => { if (!q.isMesh) return; const own = [q.material].flat().filter((m) => !this.known.has(m) && !took.has(m)); if (own.length && took.size && took.size + own.length > this.most) { veil.push([q, q.layers.mask]); q.layers.mask = 0; whole = false; } else for (const m of own) took.add(m); }); renderer.render(scene, cam); for (const m of took) this.known.add(m); for (const [q, k] of veil) q.layers.mask = k; }
    for (const [q, f, v] of seen) { q.frustumCulled = f; q.visible = v; } for (const [o, up, p, t, k, v] of keep) { up.add(o); o.position.copy(p); o.quaternion.copy(t); o.scale.copy(k); o.visible = v; } s.after?.();
    renderer.setRenderTarget(was); renderer.toneMapping = tone; renderer.xr.enabled = xr; renderer.autoClear = auto; renderer.shadowMap.autoUpdate = shadow; return whole;
  }
  remove() { this.target.dispose(); }
}
export class GoonjKhel extends Khel {
  /** `place()`: where the cards stand: { at: [[x, y, z], three times], size: metres, turn }. */
  constructor({ el, root, place, pictures }) { super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.placed = place; this.pictures = pictures; this.paper.visible = false; this.bubble.mesh.visible = false; this.build(); }
  build() {
    const M = (color, o = {}) => new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false, transparent: true, depthTest: false, depthWrite: false, ...o }), glow = round(1.16, 1.16, 0.20), edge = round(1.04, 1.04, 0.15), paper = round(0.99, 0.99, 0.13), face = Object.fromEntries(this.pictures.ids.map((id) => [id, round(0.90, 0.90, 0.10, this.pictures.cell(id))])); this.shapes = [glow, edge, paper, ...Object.values(face)];
    for (let i = 0; i < 3; i += 1) { const group = new THREE.Group(), parts = { glow: quiet(new THREE.Mesh(glow, M('#ffb52e'))), edge: quiet(new THREE.Mesh(edge, M('#6b4424'))), paper: quiet(new THREE.Mesh(paper, M('#ead9b2'))), face: quiet(new THREE.Mesh(face[this.pictures.ids[0]], M('#ffffff', { map: this.pictures.target.texture }))) }; Object.values(parts).forEach((m, k) => { m.renderOrder = 30 + k; group.add(m); }); group.visible = false; this.root.add(group); const card = { i, group, parts, shapes: face, hands: [], warm: 0, over: new Set() }; card.hit = this.target(card); this.cards.push(card); }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'), open = () => this.open(card.i); box.setAttribute('geometry', { primitive: 'box', width: 1.04, height: 1.04, depth: 0.1 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) this.choose(card.i); }); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  /** Four and a half seconds after the cards have come the right one answers by itself. */
  see(number, step, t, lang) { super.see(number, { ...step, length: ((step.yours ?? 0) + 9) * 1000 }, t, { yours: step.yours ?? 0 }, lang); this.ends = step.length; }
  open(i) { const t = this.last; return this.playing && !this.won && t > this.yours + 0.55 && t < this.yours + 4.5 && t - Math.max(-9, ...this.picks.map((p) => p.at)) > 0.7; }
  mood(t) { if (!this.playing) return { glad: 0, no: 0, right: Infinity, to: null }; const W = this.right, X = this.wrong; return { right: W, glad: W < Infinity ? during(t, W + 0.1, this.ends + 1, 0.3) : 0, no: X < Infinity ? during(t, X + 0.1, X + 1.1, 0.2, 0.3) : 0 }; }
  show(t, dt) { const P = this.placed(), W = this.right, own = this.playing && t > this.yours - 0.1; this.fire.begin(); this.halo.begin(); this.cards.forEach((c) => this.card(c, P, own ? t : 0, dt)); if (this.playing && t > W) { const A = this.A ??= new THREE.Vector3(); A.set(...P.at[this.step.game.right]); A.z += 0.04; this.burst(t - W - 0.05, A, 34, 0.45 * P.size); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, !this.won.alone); } } this.fire.end(); this.halo.end(); }
  card(card, P, t, dt) {
    const { i, group, parts } = card, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, miss = this.picks.filter((p) => p.i === i && !p.right).at(-1)?.at ?? Infinity, up = t ? pop(t, E + i * 0.12) : 0, sink = after(t, miss, 0.3) * (1 - after(t, miss + 1.0, 0.5)), leave = mine ? 0 : after(t, W, 0.45), big = mine ? after(t, W, 0.25) : 0, clear = Math.min(1, up * 1.6) * (1 - leave) * mix(1, 0.72, sink); card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = clear > 0.01 && Boolean(game) && this.pictures.done; const [x, y, z] = P.at[i], size = P.size * (0.55 + 0.45 * up) * (1 + 0.06 * card.warm + 0.10 * big - 0.06 * sink);
    group.position.set(x, y - 0.20 * P.size * (1 - clamp01(up)) - 0.05 * P.size * sink, z); group.scale.setScalar(size); group.rotation.set(0, P.turn ?? 0, sink > 0 ? 0.11 * Math.sin((t - miss) * 11) * Math.exp(-(t - miss) * 2.2) : 0); if (card.hit.object3D) { card.hit.object3D.position.set(x, y, z); card.hit.object3D.scale.setScalar(P.size); } if (!group.visible) return; const id = game.cards[i]; if (card.shapes[id]) parts.face.geometry = card.shapes[id]; const shine = Math.max(0.75 * card.warm, big); for (const k of ['edge', 'paper', 'face']) parts[k].material.opacity = clear; parts.glow.visible = shine > 0.02; parts.glow.material.opacity = 0.9 * shine * clear; void smooth; void SIZE;
  }
  remove() { super.remove(); for (const g of this.shapes) g.dispose(); for (const c of this.cards) for (const m of Object.values(c.parts)) m.material.dispose(); }
}
