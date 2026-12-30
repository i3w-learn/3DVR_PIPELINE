/**
 * The game of "Jack and Jill": "Fill the pail".
 *
 * After each line one of the two asks one small thing, and three round cards rise
 * in one straight row, each with a picture and a word, so a child who cannot read can
 * play. The right one throws a glittering splash into a glass jar, and one more flower
 * opens on the little tree at the foot of the hill: five of them, and in the golden
 * evening all are open. In step 7 a touched child hops and claps, in step 8 the touched
 * tree lets petals and gold fly.
 *
 * It is the game of the magic words (jadukhel.js: what is remembered, how a card is
 * chosen, the bubble, sparkles, bells), as in "Rain Rain" (sawan-khel.js). Nobody has to
 * play: the right card lights by itself. The pictures are photographs of the lesson's own
 * things and of real models, taken once in the light of the card (`portraits`).
 * Every sentence comes from GAME in tools/build/rhymejackjill.js.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { as, finished as made, picture, softBox, softDot, sprites, turned } from './finish-kit.js';
import { moonBall } from './chhatraat-sky.js';
import { feel, look, rest, settle } from './jadu-folk.js';
import { place } from './terrain.js';
import { Spray, crown } from './panghat-pail.js';
import { TREE, WELL, clamp01, land, mix, smooth, some } from './panghat-stuff.js';

const after = (t, from, over = 0.3) => smooth((t - from) / over);
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
const still = (m) => { m.userData.castShadow = false; m.userData.receiveShadow = false; return m; };

/** The row of cards: how far apart, how low, how near, how big; `side` is where its middle is, by step. The jar comes in the place of a card that has gone. */
const CARD = { x: 0.35, y: 0.83, z: -1.42, r: 0.137, lean: -0.25, side: { hill: -0.05, water: -0.05, fell: 0.54, tumble: 0.56, fine: 0.62 } }, JAR = { r: 0.12, high: 0.3 };
const RISE = 0.7, BY_ITSELF = 4.5, INK = '#4a2211', CELL = 384, COLS = 4;
/** The pictures, in the order of `names` in the tool. */
const PICTURES = ['hill', 'moon', 'bus', 'water', 'sand', 'books', 'crown', 'well', 'tree', 'jill', 'cat', 'elephant', 'happy', 'angry', 'sleepy'];
const MODELS = { bus: 'realbus', books: 'realbook', cat: 'realblackcat', elephant: 'realelephant' };
const A = new THREE.Vector3();

export class HillKhel extends Khel {
  /** `parts`: { kids, hill, pail }: what is photographed for the cards. */
  constructor({ el, root, parts }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.parts = parts;
    this.sheet = new THREE.WebGLRenderTarget(CELL * COLS, CELL * 4, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, colorSpace: THREE.LinearSRGBColorSpace }); this.sheet.texture.anisotropy = 4;
    this.faceOn = new THREE.MeshBasicMaterial({ map: this.sheet.texture, fog: false, toneMapped: false }); this.touches = []; this.models = {}; this.waits = Object.keys(MODELS).length;
    const loader = new THREE.GLTFLoader(), draco = el.sceneEl.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco);
    for (const [key, id] of Object.entries(MODELS)) loader.load(`assets/models/${id}.glb`, ({ scene }) => { this.models[key] = scene; this.waits -= 1; }, undefined, (e) => { this.waits -= 1; console.error('[panghat-khel] could not load', id, e); });
    this.splash = new Spray(this.root); this.petals = sprites(140, picture(48, (x, y) => { const w = 0.62 * Math.sqrt(Math.max(0, 1 - ((y + 0.05) / 0.92) ** 2)) * (0.75 + 0.25 * y), d = Math.abs(x) - w; return [1, 1, 1, 1 - smooth((d + 0.06) / 0.1)]; }), { order: 6 }); this.root.add(this.petals.mesh); this.jar = this.glass(); this.root.add(this.jar.group);
    const free = () => this.last - (this.touches.at(-1)?.at ?? -9) > 0.7; this.kidHits = [0, 1].map((w) => this.target(() => this.plays && this.last > this.from && free(), new Set(), () => this.touch(w), 0.44, 1.1, ['child', w])); this.treeHit = this.target(() => this.waves && this.last > this.from && this.last < this.long - 0.4 && free(), new Set(), () => this.touch('tree'), 0.62, 0.95, ['tree', '1']);
  }

  /* ---- the photographs ---- */

  /** Fifteen pictures on one sheet, taken once when all that is in them has come. */
  portraits(scene, renderer) {
    if (this.done || this.waits > 0 || !scene.environment) return; const S = this.studio ??= this.things(); if (S.photos.some((m) => !m.image?.width)) return; this.done = true;
    const room = new THREE.Scene(), raw = new THREE.WebGLRenderTarget(CELL * COLS, CELL * 4, { type: THREE.HalfFloatType, samples: 4, colorSpace: THREE.LinearSRGBColorSpace }), cam = new THREE.PerspectiveCamera(16, 1, 0.1, 60), key = new THREE.DirectionalLight('#fff0dc', 2.7), fill = new THREE.HemisphereLight('#dbe6ff', '#c7a07c', 1.1), rim = new THREE.DirectionalLight('#ffe2b4', 1.4);
    key.position.set(-2.4, 3, 4); rim.position.set(3, 2, -2); room.add(key, fill, rim); room.environment = scene.environment; room.environmentIntensity = 0.45; cam.position.set(0, 0, 4); cam.updateMatrixWorld(true);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } }, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vUv; uniform vec3 a; uniform vec3 b;\nvoid main() { gl_FragColor = vec4(mix(a, b, smoothstep(0.0, 0.16, length(vUv - vec2(-0.02, 0.03)))), 1.0);\n#include <colorspace_fragment>\n}' })); back.position.z = -6; back.renderOrder = -30; room.add(back);
    const was = { target: renderer.getRenderTarget(), xr: renderer.xr.enabled, shadow: renderer.shadowMap.autoUpdate }; renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false;
    PICTURES.forEach((name, i) => {
      const { group, sky, light = 1, undo } = S[name](); room.add(group); group.updateMatrixWorld(true); back.material.uniforms.a.value.set(sky[0]); back.material.uniforms.b.value.set(sky[1]); key.intensity = 2.7 * light; fill.intensity = 1.1 * light;
      raw.viewport.set((i % COLS) * CELL, (3 - Math.floor(i / COLS)) * CELL, CELL, CELL); raw.scissor.copy(raw.viewport); raw.scissorTest = true; renderer.setRenderTarget(raw); renderer.render(room, cam); room.remove(group); undo?.();
    });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { map: { value: raw.texture } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D map; bool bad(vec3 c) { return any(isnan(c)) || any(isinf(c)); }\nvoid main() { ivec2 at = ivec2(gl_FragCoord.xy); vec3 c = texelFetch(map, at, 0).rgb; for (int i = 1; i < 9 && bad(c); i += 1) c = texelFetch(map, at + ivec2(i, -i), 0).rgb; gl_FragColor = vec4(bad(c) ? vec3(0.02) : clamp(c, 0.0, 1.0), 1.0); }' }));
    plate.frustumCulled = false; renderer.setRenderTarget(this.sheet); renderer.render(plate, cam); renderer.setRenderTarget(was.target); renderer.xr.enabled = was.xr; renderer.shadowMap.autoUpdate = was.shadow;
    plate.geometry.dispose(); plate.material.dispose(); back.geometry.dispose(); back.material.dispose(); raw.dispose(); key.dispose(); rim.dispose(); this.clearStudio();
  }

  /** What stands before the camera for each picture: { group, sky: [middle, edge], light }. The camera sees 1.1 m across at the origin. */
  things() {
    const { kids, hill, pail } = this.parts, group = (...list) => { const g = new THREE.Group(); g.add(...list.filter(Boolean)); return g; }, DAY = ['#dcecf8', '#8dbbe0'], WARM = ['#fbe7c6', '#e2b27a'], GREEN = ['#e6f2d6', '#a3cb8c'], loose = [], made1 = [];
    const real = (key, tall, turn, { x = 0, y = 0, z = 0, tip = 0, rz = 0, again = false } = {}) => { const m0 = this.models[key], o = m0 && again ? m0.clone(true) : m0; if (!o) return null; const g = new THREE.Group(), box = new THREE.Box3().setFromObject(o), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()), in1 = new THREE.Group(); o.position.sub(mid); in1.add(o); g.add(in1); g.scale.setScalar(tall / Math.max(size.x, size.y, size.z)); g.rotation.set(tip, turn, rz); g.position.set(x, y, z); o.traverse((m) => { if (m.isMesh) { m.frustumCulled = false; for (const k of [m.material].flat()) if (k.metalness !== undefined) k.metalness = Math.min(k.metalness, 0.1); } }); return g; };
    const soft = (n, pic, order, draw) => { const s = sprites(n, pic, { order }); s.begin(); draw(s); s.end(); loose.push(s); return s.mesh; };
    /** The lesson's own things, as they stand on the hill, brought before the camera. */
    const own = (meshes, scale, [x, y, z], tip = 0.12, turn = 0) => { const g = new THREE.Group(), h = new THREE.Group(); for (const m of meshes) { const c = m.clone(true); c.traverse((o) => { o.frustumCulled = false; }); h.add(c); } h.position.set(-x, -y, -z); const s = new THREE.Group(); s.add(h); s.scale.setScalar(scale); s.rotation.set(tip, turn, 0, 'XYZ'); g.add(s); return g; };
    const wood = [...hill.green.drawn].map((m) => { const c = m.clone(); c.position.copy(hill.green.tree.position); c.scale.copy(hill.green.tree.scale); return c; });
    /** One of the two before the camera with a face: taken out of the play for this one picture. */
    const child = (w, eyes, mouth, brow, sky, how = () => {}) => { const who = kids.both[w], g = new THREE.Group(), home = who.group.parent, s = new THREE.Group(), extra = w ? [] : [kids.tails.front.g, kids.tails.back.g], shown = extra.map((e) => e.visible), k = 1.5; rest(who); look(who, eyes, mouth, brow); Object.assign(who.face, {}); who.blink = 0; how(who); settle(who); feel(who, 1, 0); who.group.position.set(0, 0, 0); who.group.rotation.set(0, 0, 0); s.add(who.group); s.scale.setScalar(k); s.position.set(0, -(who.eyesHigh + 0.0) * k, 0); g.add(s); g.updateMatrixWorld(true); who.skinOf.sync(); return { group: g, sky, light: 1.05, undo: () => { home.add(who.group); extra.forEach((e, i) => { e.visible = shown[i]; }); } }; };
    const parts = crown(), half = (n, x, ry, rz) => { const h = parts.halves[n]; parts.group.remove(h); h.position.set(x, 0, 0); h.rotation.set(0.62, ry, rz); return h; }, wreath = new THREE.Group(); wreath.add(half(0, -0.32, 0, 0.32), half(1, 0.32, 0, -0.32)); wreath.scale.setScalar(0.33);
    const heap = new THREE.SphereGeometry(0.5, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), hp = heap.getAttribute('position'), sandy = new Float32Array(hp.count * 3); for (let i = 0; i < hp.count; i += 1) { const x = hp.getX(i) * 2, y = hp.getY(i) * 2, z = hp.getZ(i) * 2, r = Math.min(1, Math.hypot(x, z)), n = 0.5 + 0.5 * Math.sin(x * 9 + Math.sin(z * 11)); hp.setXYZ(i, x * 0.47, 0.44 * (1 - r) ** 1.05 * (1 + 0.05 * n) + 0.02 * n, z * 0.47); sandy.set([0.6 + 0.08 * n, 0.37 + 0.06 * n, 0.15 + 0.03 * n].map((v) => v * mix(0.62, 1.05, y)), i * 3); } heap.setAttribute('color', new THREE.BufferAttribute(sandy, 3)); heap.computeVertexNormals(); const sand = new THREE.Mesh(heap, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); sand.position.set(0, -0.22, 0); sand.rotation.x = 0.22; made1.push(sand);
    const moon = moonBall(0.34), sky = moon.material.uniforms.map.value, stars = () => soft(9, softDot(32), 1, (s) => { for (const [x, y, r] of [[-0.4, 0.3, 0.05], [0.36, 0.36, 0.06], [0.43, -0.2, 0.045], [-0.42, -0.28, 0.04], [0.1, 0.45, 0.035]]) s.add(x, y, -0.6, r, r, '#eef2ff', 1); });
    // The pail, full, its water jumping.
    const tin = pail.mesh.clone(), drop = picture(48, (x, y) => { const r = Math.hypot(x, y), sun = Math.exp(-(x * x * 9 + (y - 0.3) ** 2 * 7)); return [mix(0.45, 1, sun), mix(0.72, 1, sun), 1, clamp01(1 - smooth((r - 0.7) / 0.28))]; }), full = new THREE.Mesh(new THREE.CircleGeometry(0.139, 32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4d9fd6', roughness: 0.08, metalness: 0.2 })); full.position.y = -0.142; const bucket = new THREE.Group(); bucket.add(tin, full); bucket.scale.setScalar(1.75); bucket.rotation.set(0.5, 0.25, 0); bucket.position.set(0, 0.33, 0); made1.push(full);
    const jumps = soft(40, drop, 6, (s) => { for (let i = 0; i < 26; i += 1) { const a = (i / 26) * Math.PI, r = 0.12 + 0.2 * some(i, 3), w = 0.02 + 0.03 * some(i, 5); s.add(Math.cos(a) * (r + 0.1), 0.06 + Math.sin(a) * r * 1.35, 0.25, w, w * 1.35, '#ffffff', 1, -Math.cos(a) * 0.6); } });
    const views = this.hillView(hill), HILLTOP = [0.95, 1.55, -5.6];
    return {
      photos: [sky], keep: { loose, meshes: [moon, wreath, ...made1, ...views.made] },
      hill: () => ({ group: own(views.list, 0.2, HILLTOP, 0.1, 0), sky: DAY, light: 1.15 }), moon: () => ({ group: group(moon, stars()), sky: ['#3a50a8', '#131c56'] }), bus: () => ({ group: group(real('bus', 1.02, 0.85, { tip: 0.18 })), sky: WARM, light: 1.2 }),
      water: () => ({ group: group(bucket, jumps), sky: DAY, light: 1.2 }), sand: () => ({ group: group(sand), sky: DAY }), books: () => ({ group: group(real('books', 0.72, 0.5, { tip: 0.55, y: -0.16, again: true }), real('books', 0.7, 0.1, { tip: 0.55, y: 0.02, again: true }), real('books', 0.68, 0.8, { tip: 0.55, y: 0.19, again: true })), sky: GREEN, light: 1.2 }),
      crown: () => ({ group: group(wreath), sky: WARM, light: 1.15 }), well: () => ({ group: own(hill.well.drawn, 0.42, [WELL.x, 3.0, WELL.z], 0.2, 0), sky: DAY, light: 1.2 }), tree: () => ({ group: own(wood, 0.185, [TREE.x - 0.1, land(TREE.x, TREE.z) + 2.6, TREE.z], 0, 0), sky: DAY, light: 1.2 }),
      jill: () => child(1, 'open', 'laugh', 'laugh', DAY), cat: () => ({ group: group(real('cat', 0.95, 0.6, { tip: 0.12 })), sky: WARM, light: 1.7 }), elephant: () => ({ group: group(real('elephant', 0.98, 0.75, { y: -0.02 })), sky: GREEN, light: 1.35 }),
      happy: () => child(0, 'open', 'laugh', 'laugh', ['#fff2c4', '#ffc94f']), angry: () => child(0, 'cross', 'pout', 'pout', ['#ffd9c8', '#e8795a']), sleepy: () => child(0, 'shut', 'yawn', 'soft', ['#cfd6f4', '#7d8ccc'], (who) => { who.head.rotation.z = 0.22; }),
    };
  }
  /** The hill as a small thing to hold: its round green top, the path of stone steps, the well and the tree on it. */
  hillView(hill) {
    const made1 = [], N = 34, at = [], paint = [], index = []; for (let j = 0; j <= N; j += 1) for (let i = 0; i <= N; i += 1) { const x = -2.9 + 7.6 * (i / N), z = -9.4 + 7.2 * (j / N), y = land(x, z), d = Math.hypot((x - 0.95) / 3.9, (z + 5.8) / 3.7), k = 0.9 + 0.2 * some(i, j); at.push(x, mix(y, -0.2, smooth((d - 0.9) / 0.15)), z); paint.push(0.13 * k, 0.27 * k, 0.035 * k); } for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const a = j * (N + 1) + i, b = a + N + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3)); g.setIndex(index); g.computeVertexNormals(); const turf = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); made1.push(turf);
    const wood = hill.green.drawn.map((m) => { const c = m.clone(); c.position.copy(hill.green.tree.position); c.scale.copy(hill.green.tree.scale); return c; }); return { list: [turf, hill.land.stones, ...hill.well.drawn, ...wood], made: made1 };
  }
  clearStudio() {
    const k = this.studio?.keep; if (!k) return; const sky = this.studio.photos[0]; this.studio = null; for (const s of k.loose) s.dispose(); const drop = (o) => o.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); for (const s of [m.material].flat()) { for (const n of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) s[n]?.dispose?.(); s.dispose(); } } });
    for (const o of Object.values(this.models)) drop(o); this.models = {}; for (const o of k.meshes) o.traverse((m) => m.isMesh && m.geometry.dispose()); sky.dispose();
  }

  /* ---- the cards and the jar ---- */

  build() {
    const r = CARD.r, back = made([
      ...as('plain', { geometry: new THREE.CylinderGeometry(r + 0.012, r + 0.012, 0.02, 40), matrix: place(0, 0, -0.012, { rx: Math.PI / 2 }), color: '#fff2d2' }),
      ...as('wood', { geometry: softBox(0.336, 0.13, 0.024, 0.011), matrix: place(0, -r - 0.047, -0.006), color: '#b9793f' }), ...as('painted', { geometry: softBox(0.318, 0.111, 0.018, 0.008), matrix: place(0, -r - 0.047, 0.004), color: '#fff6e2' }),
    ]), rim = new THREE.CylinderGeometry(r + 0.03, r + 0.03, 0.008, 40).rotateX(Math.PI / 2);
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), board = i ? new THREE.Mesh(back.geometry, back.material) : back; Object.assign(board.userData, back.userData); board.userData.castShadow = false;
      const face = still(new THREE.Mesh(new THREE.CircleGeometry(r, 36), this.faceOn)), text = sheet(704, 240, 0.308, 0.105, 4), glow = still(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }))), pale = still(new THREE.Mesh(new THREE.CircleGeometry(r, 36), new THREE.MeshBasicMaterial({ color: '#8a98ac', transparent: true, opacity: 0, fog: false })));
      face.userData.uv = face.geometry.getAttribute('uv').clone(); text.mesh.position.set(0, -r - 0.047, 0.0145); glow.position.z = -0.028; pale.position.z = 0.003; group.add(board, face, text.mesh, glow, pale); group.visible = false; this.root.add(group);
      const card = { i, group, face, text, glow, pale, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(() => this.open(i), card.over, () => this.choose(i), 0.38, 0.5, ['card', i]); this.cards.push(card);
    }
  }
  /** A big glass jar with water in it: thick glass, bright at its edges, a cord round its neck. */
  glass() {
    const { r, high: h } = JAR, line = [[0.0005, 0.004], [r * 0.86, 0.004], [r * 0.98, 0.016], [r, 0.04], [r, h * 0.74], [r * 0.93, h * 0.83], [r * 0.76, h * 0.9], [r * 0.76, h * 0.95], [r * 0.84, h * 0.97], [r * 0.84, h]], group = new THREE.Group();
    const shell = still(new THREE.Mesh(turned(line, { across: 40, rows: 26 }), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, vertexShader: 'varying vec3 vN; varying vec3 vE; varying vec3 vP;\nvoid main() { vec4 w = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vE = normalize(-w.xyz); vP = position; gl_Position = projectionMatrix * w; }', fragmentShader: `varying vec3 vN; varying vec3 vE; varying vec3 vP;\nvoid main() { vec3 n = normalize(vN); float f = 1.0 - abs(dot(n, normalize(vE))), edge = pow(f, 2.6); float bar = smoothstep(0.055, 0.0, abs(n.x + 0.62)) * smoothstep(${(h * 0.1).toFixed(3)}, ${(h * 0.24).toFixed(3)}, vP.y) * smoothstep(${(h * 0.78).toFixed(3)}, ${(h * 0.66).toFixed(3)}, vP.y), bar2 = 0.5 * smoothstep(0.03, 0.0, abs(n.x - 0.72)) * step(${(h * 0.2).toFixed(3)}, vP.y);\n  vec3 c = mix(vec3(0.78, 0.92, 1.0), vec3(1.0), bar + 0.4 * edge); gl_FragColor = vec4(c, clamp(0.07 + 0.72 * edge + 0.85 * bar + bar2, 0.0, 0.96));\n#include <colorspace_fragment>\n}` }))); shell.renderOrder = 9;
    const u = { level: { value: 0.1 }, beat: { value: 0 } }, body = new THREE.CylinderGeometry(r * 0.93, r * 0.9, 1, 32, 1, true), top = new THREE.CircleGeometry(r * 0.93, 32).rotateX(-Math.PI / 2), wet = still(new THREE.Mesh(body, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vE;\nvoid main() { vUv = uv; vec4 w = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vE = normalize(-w.xyz); gl_Position = projectionMatrix * w; }', fragmentShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vE; uniform float beat;\nvoid main() { float f = abs(dot(normalize(vN), normalize(vE))), c1 = sin(vUv.x * 40.0 + beat * 1.3 + 3.0 * sin(vUv.y * 5.0 - beat)) * sin(vUv.y * 11.0 - beat * 1.7 + vUv.x * 19.0); vec3 c = mix(vec3(0.05, 0.3, 0.62), vec3(0.3, 0.72, 0.96), vUv.y * 0.75 + 0.25 * f); c += vec3(0.5, 0.75, 0.8) * smoothstep(0.55, 0.95, c1) * 0.55; gl_FragColor = vec4(c, 0.62 + 0.3 * (1.0 - f));\n#include <colorspace_fragment>\n}' }))), lid = still(new THREE.Mesh(top, new THREE.MeshBasicMaterial({ color: '#bfeaff', transparent: true, opacity: 0.85, fog: false, toneMapped: false }))); wet.renderOrder = 7; lid.renderOrder = 8;
    const cord = still(new THREE.Mesh(new THREE.TorusGeometry(r * 0.785, 0.007, 6, 30).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#c9302a' }))); cord.position.y = h * 0.885; group.add(shell, wet, lid, cord); group.visible = false; return { group, wet, lid, u };
  }
  /** A plain box nobody sees that the ray meets, there only while its thing can be chosen. */
  target(open, over, pick, w, h, name) {
    const box = document.createElement('a-entity'); box.setAttribute('geometry', { primitive: 'box', width: w, height: h, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset[name[0]] = name[1];
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) pick(); }); box.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0));
    this.el.appendChild(box); return box;
  }

  /* ---- what is remembered ---- */

  see(number, step, t, lang) {
    if (number !== this.number || t < this.last - 0.4) this.touches = []; super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 0 }, lang);
    this.plays = step.act === 'together'; this.waves = step.act === 'bye'; this.from = this.plays ? step.at.ends - 3.2 : 0.6;
  }
  /** A new touch; the last few are kept, so that what it began goes on to its end. */
  touch(what) { this.touches.push({ what, at: this.last, own: this.touches.length + 1 }); if (this.touches.length > 5) this.touches.shift(); }

  /* ---- each frame ---- */

  /** `from`: who asks, { x, y, z }; `at`: where the bubble is; `heads`: where the two stand; `tree`: where the little tree is; all as the child sees them. `won`: how many steps were won before. */
  show(t, dt, { from, at, heads, tree, won, clock, pail }) {
    this.fire.begin(); this.halo.begin(); this.splash.begin(); const W = this.right, own = this.playing && t > this.yours, side = CARD.side[this.step.act] ?? 0; this.side = side; if (this.playing && !this.cards.length) this.build(); this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, from, from, at);
    this.kidHits.forEach((h, w) => h.object3D.position.set(heads[w].x, heads[w].y - 0.35, heads[w].z + 0.2)); this.treeHit.object3D.position.set(tree.x, tree.y + 0.45, tree.z + 0.25);
    // The jar at the end of the row: it fills with the splash of the right card.
    const j = this.jar, right = this.step.game?.right ?? 1, up = own ? pop(t, W + 0.3, 0.45) * (1 - after(t, this.long - (this.step.act === 'water' ? 2.5 : 0.5), 0.4)) : 0, late = 0.35; j.group.visible = up > 0.01; if (j.group.visible) {
      const n = won + after(t, W + 0.62 + late, 0.9), level = 0.1 + 0.135 * n, h = JAR.high, x = side + ((right === 1 ? 2 : 1) - 1) * CARD.x, y = CARD.y - 0.235, tall = level * h * 0.98; j.group.position.set(x, y - 0.2 * (1 - clamp01(up)), CARD.z); j.group.rotation.set(-CARD.lean * 0.3, 0, 0); j.group.scale.setScalar(Math.max(0.001, up)); j.wet.scale.y = tall; j.wet.position.y = 0.014 + tall / 2; j.lid.position.y = 0.014 + tall; j.lid.rotation.set(0.05 * Math.sin(clock * 5) * during(t, W + 0.8, W + 2.8, 0.4), 0, 0.09 * Math.sin(clock * 7) * during(t, W + 0.8, W + 2.8, 0.4)); j.u.beat.value = clock % 100;
      if (t > W + late) { const s = t - W - late, c = side + (this.step.game.right - 1) * CARD.x, over = x - c; for (let i = 0; i < 110; i += 1) { const q = (s - 0.28 * some(i, 5) - 0.12) / 0.62; if (q <= 0 || q >= 1) continue; const w = 0.012 + 0.016 * some(i, 6) ** 2, a = some(i, 7) - 0.5, b = some(i, 8) - 0.5, wide = 0.1 * (1 - q) + 0.02; this.splash.drops.add(c + over * q + a * wide * 2, CARD.y + 0.04 + (y + h - CARD.y - 0.04) * q + 4 * (0.24 + 0.05 * b) * q * (1 - q) + b * wide, CARD.z + 0.07 + 0.04 * a, w, w * 1.5, i % 3 ? '#e9f7ff' : '#bfe4ff', 1, Math.atan2(1 - 2 * q, over)); if (i % 6 === 0) this.splash.sparks.add(c + over * q + a * wide, CARD.y + 0.05 + (y + h - CARD.y) * q + 0.96 * q * (1 - q), CARD.z + 0.1, 0.1, 0.1, '#fff3cf', Math.sin(Math.PI * q), i); }
        this.splash.burst(s - 0.66, [x, y + tall + 0.02, CARD.z], { many: 60, out: 0.5, up: 1.7, floor: y - 0.1, own: 3, sheet: 0, size: 0.7, round: 0.03 }); this.burst(s - 0.7, A.set(x, y + h * 0.6, CARD.z + 0.12), 34, 0.38); } }
    if (t > W) { const big = !this.won?.alone; A.set(side + (this.step.game.right - 1) * CARD.x, CARD.y + 0.05, CARD.z + 0.08); this.burst(t - W - 0.05, A, big ? 56 : 40, 0.5); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); } }
    if (this.step.act === 'together' && pail) this.pours(t, clock, pail, won); this.dust(t, clock, tree);
    const last = this.touches.at(-1); if (last && this.rangTouch !== last) { this.rangTouch = last; this.chime(last.what === 'tree' ? this.treeHit.object3D.position : this.kidHits[last.what].object3D.position, false); } for (const p of this.touches) if (p.what !== 'tree') this.burst(t - p.at - 0.05, A.set(heads[p.what].x, heads[p.what].y + 0.1, heads[p.what].z + 0.2), 26, 0.5); this.splash.end(); this.fire.end(); this.halo.end();
  }

  /** The glass of water the class has won is poured into the pail. `pail`: the middle of its mouth. */
  pours(t, clock, pail, won) {
    const j = this.jar, up = pop(t, 2.0, 0.4) * (1 - after(t, 3.72, 0.35)), tip = after(t, 2.5, 0.4) * (1 - after(t, 3.5, 0.3)), out = during(t, 2.72, 3.6, 0.18), left = 1 - 0.92 * after(t, 2.75, 0.75), h = JAR.high; if (up <= 0.01) return; j.group.visible = true; const x = pail.x + 0.2, y = pail.y + 0.34, z = pail.z + 0.1; j.group.position.set(x, y + 0.1 * (1 - clamp01(up)), z); j.group.rotation.set(0, 0, 1.75 * tip); j.group.scale.setScalar(Math.max(0.001, up * 0.86)); const tall = Math.max(0.02, (0.1 + 0.135 * won) * left * h * 0.98); j.wet.scale.y = tall; j.wet.position.y = 0.014 + tall / 2; j.lid.position.y = 0.014 + tall; j.lid.rotation.set(0, 0, -0.3 * tip); j.u.beat.value = clock % 100;
    if (out > 0) { const a = 1.75 * tip, mx = x - Math.sin(a) * h * 0.86, my = y + Math.cos(a) * h * 0.86; for (let i = 0; i < 90; i += 1) { const q = (clock * 2.6 + some(i, 11)) % 1, w = 0.012 + 0.012 * some(i, 12); this.splash.drops.add(mix(mx, pail.x, q ** 0.7) + 0.02 * (some(i, 13) - 0.5), mix(my, pail.y - 0.03, q * q), z - 0.08 * q + 0.02 * (some(i, 14) - 0.5), w * out, w * (1.4 + 2.2 * q) * out, i % 3 ? '#e9f7ff' : '#bfe4ff', 0.9, 0.5 * (1 - q)); } }
    this.splash.burst(t - 3.0, [pail.x, pail.y, pail.z], { many: 60, out: 0.5, up: 1.6, floor: pail.y - 0.3, own: 5, sheet: 0, size: 0.8, round: 0.05 }); this.burst(t - 3.05, A.set(pail.x, pail.y + 0.08, pail.z + 0.1), 40, 0.5);
  }
  /** Evening gold: small lights that wake over the grass and round the little tree; petals and gold when it is touched. */
  dust(t, clock, tree) {
    this.petals.begin(); if (this.waves) {
      for (let i = 0; i < 46; i += 1) { const k = after(t, 1.0 + 4 * some(i, 21), 1.5) * (0.35 + 0.65 * Math.max(0, Math.sin(clock * (0.9 + some(i, 22)) + i * 1.7)) ** 2), x = -1.7 + 3.6 * some(i, 23) + 0.14 * Math.sin(clock * 0.7 + i), y = 0.45 + 1.2 * some(i, 24) + 0.1 * Math.sin(clock * 0.9 + i * 2), z = -2.6 - 1.6 * some(i, 25), s = 0.05 + 0.05 * some(i, 26); this.halo.add(x, y, z, s * 2.2, s * 2.2, '#ffc94a', 0.42 * k); this.fire.add(x, y, z + 0.01, s * 0.8, s * 0.8, '#fff0b8', k, i); }
      for (const p of this.touches) if (p.what === 'tree') { const s = t - p.at; this.burst(s - 0.05, A.set(tree.x, tree.y + 0.72, tree.z + 0.2), 60, 0.85); for (let i = 0; i < 44; i += 1) { const l = 2.6 + some(i, 31), k = s / l; if (k <= 0 || k >= 1) continue; const a = i * 2.4, r = (0.1 + 0.75 * some(i, 32)) * (1 - (1 - k) ** 2.2), y = 0.65 + (0.55 + 0.65 * some(i, 33)) * (1 - (1 - Math.min(1, k * 2.4)) ** 2) - 1.1 * Math.max(0, k - 0.25) ** 1.3; this.petals.add(tree.x + Math.cos(a) * r + 0.06 * Math.sin(s * 4 + i), tree.y + y, tree.z + 0.2 + Math.sin(a) * r * 0.6, 0.075 * (0.45 + 0.55 * Math.abs(Math.cos(s * 5 + i))), 0.085, ['#ff8fb4', '#ffd23c', '#ffffff', '#ff7a5c', '#b78cf0'][i % 5], clamp01((1 - k) * 5), s * 2.4 + i); } }
    } this.petals.end();
  }

  card(card, t, dt) {
    const { i, group, glow, pale, face, text } = card, E = this.yours, W = this.right, game = this.step.game, mine = i === game?.right, f = game?.cards?.[i] ?? 0;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, up = t ? pop(t, E + RISE + i * 0.13, 0.55) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.15, 0.45) : after(t, W, 0.4), big = mine ? during(t, W, W + 1.5, 0.2) : 0, size = up * (1 - leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = size > 0.01;
    const x = (i - 1) * CARD.x + this.side, y = CARD.y - 0.3 * (1 - clamp01(up)) - 0.055 * sink - 0.1 * leave + 0.03 * big, z = CARD.z - 0.07 * sink + 0.03 * big;
    group.position.set(x, y, z); group.rotation.set(CARD.lean, 0, sink > 0 ? 0.05 * Math.sin((t - miss) * 9) * Math.exp(-(t - miss) * 2) : 0); group.scale.setScalar(Math.max(0.001, size * (1 - 0.13 * sink) * (1 + 0.08 * card.warm + 0.12 * big)));
    if (card.hit.object3D) { card.hit.object3D.position.set(x, y - 0.045, z); card.hit.object3D.rotation.copy(group.rotation); }
    if (!group.visible) return; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine; pale.visible = sink > 0.01; pale.material.opacity = 0.6 * sink; if (shine > 0.02) this.halo.add(x, y, z - 0.05, 0.78, 0.78, '#ffb02e', 0.6 * shine);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((f % COLS) + was.getX(k)) / COLS, (3 - Math.floor(f / COLS) + was.getY(k)) / 4); uv.needsUpdate = true; }
    text.mesh.material.opacity = mix(1, 0.4, sink); const word = this.game.names[f], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 40, canvas.height - 20, s, 1), least = Math.min(...game.cards.map((q) => (one(this.game.names[q], 178)?.step ?? 178) / (ink ? 1.34 : 1.16))), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }

  /** Which line is up at second `t`. */
  line(t) {
    const E = this.yours, W = this.right, game = this.game; if (!game) return null; const act = this.step.act;
    if (act === 'together') { const end = this.step.at.ends; return t > end - 3.4 ? { text: game.ask, from: end - 3.3, to: this.long - 0.15 } : null; }
    if (act === 'bye') { const p = this.touches.at(-1), from = Math.max(E + 0.15, 4.4); return p && t < p.at + 3.2 ? { text: game.yes, from: p.at + 0.2, to: p.at + 3.2 } : { text: game.ask, from, to: this.long - 0.2 }; }
    if (!this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: Math.min(W + 3.4, this.long - 0.15) }; const X = this.wrong; return t >= X && t < X + 3.2 ? { text: game.wrong, from: X + 0.1, to: X + 3.2 } : { text: game.ask, from: t >= X ? X + 3.2 : E + 0.15, to: Infinity };
  }

  remove() { super.remove(); this.kidHits.forEach((h) => h.remove()); this.treeHit.remove(); this.clearStudio(); this.sheet.dispose(); this.faceOn.dispose(); this.splash.remove(); this.petals.dispose(); }
}
