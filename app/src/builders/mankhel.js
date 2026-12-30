/**
 * The game of the feelings lesson: "How does she feel?"
 *
 * After each scene three round cards rise, each with HER face showing a
 * feeling and the word under it, so a child who cannot read can play. The
 * right one brings sparkles, and a balloon of that feeling's colour fills,
 * rises, and joins the bunch that is tied to the veranda's post. In the last
 * step the six balloons come down round her, and each may be chosen: how do
 * YOU feel today?
 *
 * It is the game of the magic words (jadukhel.js: what is remembered, how a
 * card is chosen, bubbles, sparkles, bells), with other cards and balloons
 * for lanterns. The faces are photographs of the girl herself: `portraits`
 * dresses her in each feeling once and draws her head on a sheet.
 *
 * Every sentence comes from GAME in tools/build/feelings.js. They are
 * written, never spoken.
 */

import { fit, Khel, letters, plate, sheet, write } from './jadukhel.js';
import { as, finished as made, softBox, turned } from './finish-kit.js';
import { place } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const after = (t, from, over = 0.3) => smooth((t - from) / over);
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };

/** The six feelings in the order of the steps, each with its colour (the word, the card, the balloon). */
export const FEELINGS = ['happy', 'sad', 'angry', 'scared', 'surprised', 'sleepy'];
export const COLOURS = { happy: '#ffb800', sad: '#3f8fe0', angry: '#ec4b3a', scared: '#8d62d6', surprised: '#17a673', sleepy: '#3c55b5' };

const CARD = { x: 0.52, y: 0.84, z: -1.42, r: 0.175, lean: -0.2, turn: 0.2 };
const RISE = 0.7, OPEN = 1.35, LATER = 6.4, INK = '#33223a';
/** A balloon: how wide its half is; its middle is the origin and its knot at the bottom. */
const SHAPE = [[0.0005, 1.12], [0.42, 1.05], [0.8, 0.72], [1, 0.2], [0.94, -0.32], [0.66, -0.84], [0.28, -1.17], [0.06, -1.26]];
const BIG = 0.185, KNOT = BIG * 1.3;
/** Where each balloon of the bunch floats, from the post: [x, y, z] of its middle. */
const BUNCH = [[-0.2, 1.02, 0.02], [-0.62, 0.86, 0.06], [-0.42, 1.32, -0.12], [-0.86, 1.2, -0.1], [-0.04, 0.68, 0.1], [-0.44, 0.58, 0.16]];
/** Where each floats round her in the last step: [x, y, z]. */
const ROUND = [[-0.78, 1.6, -1.86], [-0.98, 1.22, -1.78], [-0.78, 0.82, -1.68], [0.78, 1.6, -1.86], [0.98, 1.22, -1.78], [0.78, 0.82, -1.68]];

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(), E1 = new THREE.Euler();

/** The part of the sheet of faces that is one face, on a shape whose own picture is 0 to 1. */
function facing(geometry, i) { const uv = geometry.getAttribute('uv'); for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((i % 3) + uv.getX(k)) / 3, ((i < 3 ? 1 : 0) + uv.getY(k)) / 2); return geometry; }

export class FaceKhel extends Khel {
  /** `post`: where the strings are tied; `pose(i)`: make the girl show feeling i, for her portrait; `who`: the girl. */
  constructor({ el, root, set, post, who, pose }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } });
    this.set = set; this.post = new THREE.Vector3(...post); this.who = who; this.pose = pose;
    this.sheet = new THREE.WebGLRenderTarget(1536, 1024, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, colorSpace: THREE.LinearSRGBColorSpace });
    this.sheet.texture.anisotropy = 4;
    this.faceOn = new THREE.MeshBasicMaterial({ map: this.sheet.texture, fog: false });
    // The balloons: six bodies as one thing to draw, six faces, and their strings.
    const body = made([...as('plastic', { geometry: turned(SHAPE.map(([r, y]) => [r * BIG, y * BIG]), { across: 20, rows: 12 }), color: '#ffffff', shade: [0.8, 1.06] }, { geometry: turned([[0.008, -BIG * 1.24], [0.024, -BIG * 1.36], [0.004, -BIG * 1.34]], { across: 10, rows: 3 }), color: '#e8e8e8' })], { casts: false });
    this.bodies = new THREE.InstancedMesh(body.geometry, body.material, 6); this.bodies.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.bodies.frustumCulled = false; Object.assign(this.bodies.userData, { castShadow: false, receiveShadow: false });
    FEELINGS.forEach((f, i) => this.bodies.setColorAt(i, new THREE.Color(COLOURS[f]).multiplyScalar(1.05)));
    // The face lies on the round of the balloon, in a pale ring.
    const round = (y) => { const k = SHAPE.findIndex(([, h]) => h <= y / BIG), [a, b] = [SHAPE[Math.max(0, k - 1)], SHAPE[Math.max(0, k)]]; return BIG * mix(b[0], a[0], smooth((y / BIG - b[1]) / Math.max(0.001, a[1] - b[1])) * 0.5 + 0.5 * clamp01((y / BIG - b[1]) / Math.max(0.001, a[1] - b[1]))); };
    const patch = (r, off) => {
      const at = [], uv = [], index = []; for (let q = 0; q <= 6; q += 1) for (let k = 0; k <= 28; k += 1) { const a = (k / 28) * TAU, x = (Math.cos(a) * r * q) / 6, y = (Math.sin(a) * r * q) / 6, w = round(y); at.push(x, y, Math.sqrt(Math.max(0, w * w - x * x)) + off); uv.push(0.5 + (x / r) * 0.5, 0.5 + (y / r) * 0.5); }
      for (let q = 0; q < 6; q += 1) for (let k = 0; k < 28; k += 1) { const a = q * 29 + k, b = a + 29; index.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); return g;
    };
    this.badges = FEELINGS.map((_, i) => { const g = new THREE.Group(), face = new THREE.Mesh(facing(patch(BIG * 0.7, 0.013), i), this.faceOn), ring = new THREE.Mesh(patch(BIG * 0.77, 0.008), (this.cream ??= new THREE.MeshBasicMaterial({ color: '#fff3dc', fog: false }))); for (const m of [face, ring]) Object.assign(m.userData, { castShadow: false, receiveShadow: false }); g.add(ring, face); g.visible = false; this.root.add(g); return g; });
    this.lines = new THREE.BufferGeometry(); this.ends = new Float32Array(6 * 9 * 2 * 3); const index = []; for (let i = 0; i < 6; i += 1) for (let k = 0; k < 8; k += 1) { const a = (i * 9 + k) * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    this.lines.setAttribute('position', new THREE.BufferAttribute(this.ends, 3).setUsage(THREE.DynamicDrawUsage)); this.lines.setIndex(index);
    this.strings = new THREE.Mesh(this.lines, new THREE.MeshBasicMaterial({ color: '#f7efe0', side: THREE.DoubleSide, fog: false })); this.strings.frustumCulled = false; Object.assign(this.strings.userData, { castShadow: false, receiveShadow: false });
    this.root.add(this.bodies, this.strings);
    this.hits = FEELINGS.map((_, i) => this.ballHit(i)); this.warmth = FEELINGS.map(() => 0); this.overs = FEELINGS.map(() => new Set()); this.places = FEELINGS.map(() => ({ at: new THREE.Vector3(), size: 0 }));
  }

  /** Six photographs of the girl, one for each feeling, on one sheet: made once, as soon as the light of the sky has come. */
  portraits(scene, renderer) {
    if (this.done || !scene.environment) return;
    this.done = true;
    const { group } = this.who, home = group.parent, room = new THREE.Scene(), raw = new THREE.WebGLRenderTarget(1536, 1024, { type: THREE.HalfFloatType, samples: 4, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, colorSpace: THREE.LinearSRGBColorSpace }), cam = new THREE.PerspectiveCamera(14.2, 1, 0.1, 20), key = new THREE.DirectionalLight('#ffb974', 3.0), fill = new THREE.HemisphereLight('#aebfee', '#d9a878', 0.62), rim = new THREE.DirectionalLight('#ffd09a', 1.2); // the light she stands in
    key.position.set(-3, 2.2, 4.2); rim.position.set(2, 1.5, -2); room.add(key, fill, rim); room.environment = scene.environment; room.environmentIntensity = 0.36;
    const was = { target: renderer.getRenderTarget(), xr: renderer.xr.enabled, clear: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha(), shadow: renderer.shadowMap.autoUpdate, pos: group.position.clone(), turn: group.rotation.clone(), size: group.scale.x };
    renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false; room.add(group);
    FEELINGS.forEach((f, i) => {
      this.pose(i); group.position.set(0, 0, 0); group.rotation.set(0, 0, 0); group.scale.setScalar(1); group.visible = true; group.updateMatrixWorld(true); this.who.skinOf.sync();
      this.who.skull.getWorldPosition(A); cam.position.set(0, A.y + 0.02, 2.35); cam.lookAt(0, A.y - 0.025, 0); cam.updateMatrixWorld(true);
      room.background = new THREE.Color(COLOURS[f]).lerp(new THREE.Color('#ffffff'), 0.06).multiplyScalar(0.72);
      raw.viewport.set((i % 3) * 512, i < 3 ? 512 : 0, 512, 512); raw.scissor.copy(raw.viewport); raw.scissorTest = true;
      renderer.setRenderTarget(raw); renderer.render(room, cam);
    });
    // Copied once on to the sheet that is shown. A point whose sum has no answer (a hair with no width) takes the colour next to it: else it grows into a black speck in the small sizes.
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { map: { value: raw.texture } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D map; bool bad(vec3 c) { return any(isnan(c)) || any(isinf(c)); }
void main() { ivec2 at = ivec2(gl_FragCoord.xy); vec3 c = texelFetch(map, at, 0).rgb; for (int i = 1; i < 9 && bad(c); i += 1) c = texelFetch(map, at + ivec2(i, -i), 0).rgb; gl_FragColor = vec4(bad(c) ? vec3(0.05, 0.025, 0.015) : min(c, vec3(8.0)), 1.0); }`,
    }));
    plate.frustumCulled = false; renderer.setRenderTarget(this.sheet); renderer.render(plate, cam); plate.geometry.dispose(); plate.material.dispose(); raw.dispose();
    renderer.setRenderTarget(was.target); renderer.xr.enabled = was.xr; renderer.setClearColor(was.clear, was.alpha); renderer.shadowMap.autoUpdate = was.shadow;
    home.add(group); group.position.copy(was.pos); group.rotation.copy(was.turn); group.scale.setScalar(was.size); this.who.face.now = null;
    key.dispose(); rim.dispose();
  }

  /* ---- the cards ---- */

  build() {
    const r = CARD.r, back = made([
      ...as('plain', { geometry: new THREE.CylinderGeometry(r + 0.013, r + 0.013, 0.02, 40), matrix: place(0, 0, -0.012, { rx: Math.PI / 2 }), color: '#fff3dc' }),
      ...as('wood', { geometry: softBox(0.4, 0.138, 0.024, 0.011), matrix: place(0, -r - 0.05, -0.006), color: '#b9793f' }), ...as('painted', { geometry: softBox(0.38, 0.118, 0.018, 0.008), matrix: place(0, -r - 0.05, 0.004), color: '#fff6e2' }),
    ]);
    const rim = new THREE.CylinderGeometry(r + 0.032, r + 0.032, 0.008, 40); rim.rotateX(Math.PI / 2);
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), board = i ? new THREE.Mesh(back.geometry, back.material) : back, faces = FEELINGS.map((_, n) => { const m = new THREE.Mesh(facing(new THREE.CircleGeometry(r, 36), n), this.faceOn); Object.assign(m.userData, { castShadow: false, receiveShadow: false }); return m; });
      Object.assign(board.userData, back.userData); board.userData.castShadow = false;
      const text = sheet(768, 240, 0.365, 0.114, 4), glow = new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true })), pale = new THREE.Mesh(new THREE.CircleGeometry(r, 36), new THREE.MeshBasicMaterial({ color: '#e9e4e6', transparent: true, opacity: 0, fog: false }));
      text.mesh.position.set(0, -r - 0.05, 0.0145); glow.position.z = -0.028; pale.position.z = 0.003; for (const m of [glow, pale]) Object.assign(m.userData, { castShadow: false, receiveShadow: false });
      group.add(board, ...faces, text.mesh, glow, pale); group.visible = false; this.root.add(group);
      const card = { i, group, board, faces, text, glow, pale, hands: [], warm: 0, over: new Set(), says: '' };
      card.hit = this.hitBox(card); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card or balloon can be chosen. */
  target(open, over, pick, w, h, name) {
    const box = document.createElement('a-entity'); box.setAttribute('geometry', { primitive: 'box', width: w, height: h, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false });
    box.classList.add('clickable'); box.dataset[name[0]] = name[1];
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', pick);
    box.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0));
    this.el.appendChild(box); return box;
  }
  hitBox(card) { return this.target(() => this.open(card.i), card.over, () => this.choose(card.i), 0.42, 0.54, ['card', card.i]); }
  ballHit(i) { return this.target(() => this.free(i), (this.sets ??= FEELINGS.map(() => new Set()))[i], () => this.chooseBall(i), 0.38, 0.46, ['ball', i]); }

  see(number, step, t, T, lang) {
    if (number !== this.number || t < this.last - 0.4) this.sets?.forEach((s) => s.clear());
    super.see(number, step, t, T, lang);
    // This feeling has more to show afterwards, so nobody's choice comes a little sooner.
    if (step.act === 'surprised' && this.playing && !this.won && t >= this.long - LATER) this.picks.push({ i: step.game.right, at: this.long - LATER, right: true, alone: true });
    this.asks = step.act === 'ask'; this.names = T.names;
  }

  /* ---- the last step: any balloon ---- */

  free(i) { const t = this.last, p = this.picks.at(-1); return Boolean(this.asks) && t > this.yours + 0.6 && t < this.long - 5.2 && (!p || t - p.at > (p.i === i ? 3 : 1.2)); }
  chooseBall(i) { if (this.free(i)) { this.picks.push({ i, at: this.last }); this.rang = false; } }
  /** Which feeling she shows in the last step at second `t`, and since when: the child's, or the one the voice is naming. */
  shown(t) {
    const p = this.picks.at(-1); if (p && t < p.at + 5.2) return { i: p.i, at: p.at, mine: true };
    const n = this.names; for (let i = 5; i >= 0; i -= 1) if (t >= n[i] - 0.12) return t < (n[i + 1] ?? n[i] + 1.1) - 0.12 ? { i, at: n[i] - 0.12, mine: false } : null;
    return null;
  }

  /* ---- each frame ---- */

  show(t, dt, { from, at }) {
    this.fire.begin(); this.halo.begin();
    const E = this.yours, W = this.right, own = this.playing && t > E;
    if (this.playing && !this.cards.length) this.build();
    this.cards.forEach((card) => this.card(card, own ? t : 0, dt));
    this.float(t, dt, from);
    this.talk(t, null, null, at);
    if (this.playing && t > W) {
      const big = !this.won.alone; this.burst(t - W - 0.1, A.set(from.x, from.y - 0.12, from.z - 0.34), big ? 78 : 56, big ? 0.95 : 0.8);
      if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(from, big); }
    }
    if (this.asks) { const p = this.picks.at(-1); if (p && t > p.at) { const b = this.places[p.i].at; this.burst(t - p.at - 0.05, A.copy(b).setZ(b.z - 0.16), 54, 0.7); if (!this.rang) { this.rang = true; if (t - p.at < 0.5) this.chime(b, true); } } }
    this.fire.end(); this.halo.end();
  }

  card(card, t, dt) {
    const { i, group, glow, pale, faces, text } = card, E = this.yours, W = this.right, G = this.step.game, mine = i === G?.right, f = G?.cards?.[i] ?? 0;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, up = t ? pop(t, E + RISE + i * 0.13, 0.55) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 0.75, 0.4) : after(t, W, 0.4), big = mine ? during(t, W, W + 1.0, 0.2) : 0, size = up * (1 - leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9);
    group.visible = size > 0.01;
    const s = i - 1, x = s * CARD.x, y = CARD.y - 0.3 * (1 - clamp01(up)) - 0.055 * sink - 0.1 * leave + 0.03 * big, z = CARD.z + 0.05 * Math.abs(s) - 0.07 * sink + 0.03 * big;
    group.position.set(x, y, z); group.rotation.set(CARD.lean, -s * CARD.turn, sink > 0 ? 0.05 * Math.sin((t - miss) * 9) * Math.exp(-(t - miss) * 2) : 0); group.scale.setScalar(Math.max(0.001, size * (1 - 0.13 * sink) * (1 + 0.08 * card.warm + 0.12 * big)));
    if (card.hit.object3D) { card.hit.object3D.position.set(x, y - 0.045, z); card.hit.object3D.rotation.copy(group.rotation); }
    if (!group.visible) return;
    const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine; pale.visible = sink > 0.01; pale.material.opacity = 0.62 * sink;
    if (shine > 0.02) this.halo.add(x, y, z - 0.05, 0.85, 0.85, '#ffb02e', 0.7 * shine);
    faces.forEach((m, n) => { m.visible = n === f; }); text.mesh.material.opacity = mix(1, 0.4, sink);
    const word = this.game.names[f], says = `${this.lang}|${word}`, face = letters(this.lang);
    if (card.says !== says && (!face || face.ready)) { const { c, canvas, map } = text, set = fit(c, word, this.lang, canvas.width - 40, canvas.height - 20, 178, 1); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }

  /** How far balloon i is there: 0 not yet, 1 in the bunch; and in the last step all six come down round her, and go up at the end. */
  float(t, dt, from) {
    const n = this.number, T = t, W = this.right, tie = C.copy(this.post).add(this.set.position), asks = this.asks, beat = n * 7.3 + t;
    let any = false; const newest = this.playing ? n - 2 : -1, came = newest >= 0 ? t - (W + 2.75) : -1, down = asks ? smooth((t - 0.15) / 1.5) : 0, rise = asks ? Math.max(0, t - (this.long - 3.4)) : 0, shown = asks ? this.shown(t) : null;
    for (let i = 0; i < 6; i += 1) {
      const own = i === newest, k = asks || i < n - 2 ? 1 : own && T > W + 0.45 ? clamp01((T - W - 0.45) / 2.3) : 0, p = this.places[i], sway = beat * (0.75 + 0.1 * (i % 3)) + i * 1.9;
      this.warmth[i] += ((asks && this.free(i) && this.sets[i].size ? 1 : 0) - this.warmth[i]) * Math.min(1, dt * 9);
      p.size = 0; this.badges[i].visible = false;
      if (k <= 0) { this.bodies.setMatrixAt(i, M.makeScale(0.0001, 0.0001, 0.0001)); this.rope(i, null); if (this.hits[i].object3D) this.hits[i].object3D.position.y = -9; continue; }
      any = true;
      A.set(...BUNCH[i]).add(tie); A.x += 0.028 * Math.sin(sway); A.y += 0.018 * Math.sin(sway * 1.3 + 1); A.z += 0.02 * Math.cos(sway * 0.9);
      // The others are nudged when a new one comes among them, and settle.
      if (came > 0 && !own) { const d = B.set(...BUNCH[i]).sub(C.set(...BUNCH[newest])), far = d.length(), push = 0.11 * Math.exp(-came * 1.6) * Math.sin(came * 6) * Math.exp(-far * 1.5); A.addScaledVector(d, push / far); C.copy(this.post).add(this.set.position); }
      let size = 1, tilt = 0.06 * Math.sin(sway + 0.8), knot = tie.clone();
      if (own && k < 1) {
        // It fills beside her, with a wobble; then its own lightness carries it up and over, and the string follows.
        const fill = clamp01((T - W - 0.45) / 0.75), go = clamp01((T - W - 1.25) / 1.5), e = 1 - (1 - go) ** 2.4, [x, y] = from.fills;
        size = 0.12 + 0.88 * (1 - Math.exp(-fill * 4.5)) / (1 - Math.exp(-4.5)) + 0.05 * Math.sin(fill * 22) * (1 - fill); if (T < W + 0.45) size = 0;
        B.set(mix(x, A.x, go * go * (3 - 2 * go)) + 0.05 * Math.sin(T * 3.1) * (1 - go), mix(y, A.y, e) + 0.07 * Math.sin(Math.PI * go), mix(from.z + 0.16, A.z, go)); tilt += 0.22 * Math.sin(Math.PI * go); A.copy(B); knot.set(mix(A.x - 0.02, tie.x, go), mix(A.y - KNOT - 0.42, tie.y, go), mix(A.z, tie.z, go));
      }
      let lit = 0;
      if (asks) {
        const late = clamp01(down * 1.35 - 0.06 * i), e = smooth(late), r = B.set(...ROUND[i]); r.x += 0.022 * Math.sin(sway); r.y += 0.022 * Math.sin(sway * 1.2 + i) + rise * (0.55 + 0.05 * i) + 0.16 * rise * rise; r.x *= 1 + 0.05 * rise; A.lerp(r, e); A.y += 0.16 * Math.sin(Math.PI * e) * (i % 2 ? -1 : 1);
        knot.lerp(B.set(A.x - 0.03 * Math.sin(sway - 0.5), A.y - KNOT - 0.34, A.z), e);
        const s = shown?.i === i ? during(t, shown.at, shown.at + (shown.mine ? 5.2 : 1.05), 0.2) : 0; lit = s; if (shown?.mine && s > 0) { A.x *= 1 - 0.12 * s; A.z += 0.16 * s; }
        // While nobody has chosen, one after another swells a little: come, choose.
        const idle = t > this.yours + 1.2 && !this.picks.length && rise <= 0 ? Math.max(0, Math.sin(t * 2.2 - i * 1.05)) ** 8 * 0.07 : 0; size = 0.84 * (1 + 0.16 * s + idle + 0.1 * this.warmth[i]);
      }
      p.at.copy(A); p.size = size;
      Q.setFromEuler(E1.set(0.04 * Math.sin(sway * 0.7), asks ? -A.x * 0.35 : -0.42, tilt)); M.compose(A, Q, ONE.setScalar(Math.max(0.0001, size))); this.bodies.setMatrixAt(i, M);
      const badge = this.badges[i]; badge.visible = size > 0.05; badge.position.copy(A); badge.quaternion.copy(Q); badge.scale.setScalar(size);
      this.rope(i, A, knot, tilt, size, sway);
      const shine = Math.max(lit, this.warmth[i], own ? during(T, W + 0.5, W + 2.9, 0.4) * 0.7 : 0); if (shine > 0.02) this.halo.add(A.x, A.y, A.z - 0.1, 1.05 * size, 1.05 * size, '#ffd27a', 0.75 * shine);
      // A slow twinkle on its shiny skin.
      const wink = Math.max(0, Math.sin(beat * 0.9 + i * 2.4)) ** 14; if (wink > 0.05 && size > 0.5) this.fire.add(A.x - 0.085 * size, A.y + 0.125 * size, A.z + 0.14 * size, 0.1 * wink, 0.1 * wink, '#fff6dc', 0.8 * wink, beat * 0.3);
      const hit = this.hits[i].object3D; if (hit) hit.position.copy(A).setZ(A.z + 0.1);
    }
    this.bodies.visible = any; this.bodies.instanceMatrix.needsUpdate = true; this.strings.visible = any; this.lines.attributes.position.needsUpdate = true;
  }
  /** A string from a balloon's knot to where it is tied, hanging a little and swaying late. */
  rope(i, at, to, tilt = 0, size = 1, sway = 0) {
    const p = this.ends, b = i * 9 * 2 * 3; if (!at) { p.fill(0, b, b + 54); return; }
    const x0 = at.x + Math.sin(tilt) * KNOT * size, y0 = at.y - KNOT * size, z0 = at.z;
    for (let k = 0; k < 9; k += 1) { const u = k / 8, bow = Math.sin(Math.PI * u), x = mix(x0, to.x, u) + bow * 0.028 * Math.sin(sway - u * 3), y = mix(y0, to.y, u) - bow * 0.05, z = mix(z0, to.z, u); p.set([x - 0.0022, y, z, x + 0.0022, y, z], b + k * 6); }
  }

  /** Which line is up at second `t`. */
  line(t) {
    const E = this.yours, W = this.right, G = this.game;
    if (this.asks) {
      const p = this.picks.at(-1), last = this.long - 4.4; if (t < E) return null;
      if (p && t < Math.min(last, p.at + 5.2)) return { text: G.mine[p.i], from: p.at + 0.15, to: Math.min(last, p.at + 5.2) };
      return t < last ? { text: G.ask, from: p ? p.at + 5.2 : E + 0.05, to: last } : { text: G.end, from: last, to: this.long - 0.15 };
    }
    if (!this.playing) return G.ask ? { text: G.ask, from: E, to: this.long - 0.1 } : null;
    if (t >= W) { const turn = W + 1.35; if (this.step.act === 'surprised' && t > W + 3.0 && t < W + 4.5) return null; /* she has turned and runs */ return t < turn ? { text: G.yes, from: W + 0.12, to: turn } : { text: G.help, from: turn, to: this.long - 0.1 }; }
    const X = this.wrong; return t >= X && t < X + 3.2 ? { text: G.wrong, from: X + 0.1, to: X + 3.2 } : { text: G.ask, from: t >= X ? X + 3.2 : E + 0.15, to: Infinity };
  }

  remove() {
    super.remove();
    this.hits.forEach((h) => h.remove()); this.sheet.dispose(); this.faceOn.dispose(); this.cream.dispose(); this.bodies.dispose();
  }
}
